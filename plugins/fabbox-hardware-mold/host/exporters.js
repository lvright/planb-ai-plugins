/**
 * 3D 装配与 2D 图纸 PDF 导出。
 *
 * 几何建模、HLR 投影与栅格化都在 Python 侧完成（CADQuery/OCP、ezdxf/matplotlib），
 * 这里只负责拼请求、校验产物、把零件网格整理成前端能直接量化的明文数组。
 * Python 缺依赖或产物不全时返回可执行的中文错误，不抛异常。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePython, runPythonHelper } from './python.js'

const PREVIEW_MESH_SCHEMA = 'fabbox-hardware-mold/preview-meshes/v1'
const ASSEMBLY_MESH_SCHEMA = 'fabbox-hardware-mold/assembly-meshes/v1'
const ASSEMBLY_REPORT_SCHEMA = 'fabbox-hardware-mold/assembly-report/v1'
const PARTS_MANIFEST_SCHEMA = 'fabbox-hardware-mold/parts/v1'
const DEFAULT_ASSEMBLY_TIMEOUT_MS = 300000
const DEFAULT_DRAWINGS_TIMEOUT_MS = 240000
const MIN_PARTS_COUNT = 20

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clampNumber(value, low, high, fallback = low) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function pluginRootOf(env) {
  const configured = env && typeof env.pluginDir === 'string' ? env.pluginDir.trim() : ''
  if (configured) return path.resolve(configured)
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
}

function resolveWorkspace(env) {
  const value = env && typeof env.workspacePath === 'string' ? env.workspacePath.trim() : ''
  return value ? path.resolve(value) : ''
}

function resolveDirectory(env, value) {
  if (typeof value !== 'string' || value.trim() === '') return ''
  if (path.isAbsolute(value)) return path.resolve(value)
  const workspace = resolveWorkspace(env)
  return workspace ? path.resolve(workspace, value) : path.resolve(value)
}

function sanitizeName(value, fallback = 'hardware-mold') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, 64)
  return cleaned || fallback
}

function ensureDirectory(directory) {
  try {
    fs.mkdirSync(directory, { recursive: true })
    return true
  } catch {
    return false
  }
}

function fileExists(filePath, minBytes = 1) {
  try {
    const stat = fs.statSync(filePath)
    return stat.isFile() && stat.size >= minBytes
  } catch {
    return false
  }
}

function pythonCommandOf(env) {
  const detection = resolvePython({ pythonPath: env && env.pythonPath }, env && env.logger)
  return (detection && detection.command) || ''
}

function pythonModulesOf(env) {
  if (env && env.pythonModules && typeof env.pythonModules === 'object') return env.pythonModules
  const detection = resolvePython({ pythonPath: env && env.pythonPath }, env && env.logger)
  return (detection && detection.modules) || {}
}

function errorText(run, payload) {
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return payload.error.trim()
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return run.error.trim()
  const stderr = String((run && run.stderr) || '').trim().split('\n').slice(-4).join(' ')
  if (stderr) return stderr.slice(-500)
  return 'Python 辅助进程没有返回结果'
}

function collectWarnings(payload, warnings) {
  for (const warning of Array.isArray(payload && payload.warnings) ? payload.warnings : []) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
}

function normalizeParts(rawParts, warnings) {
  const parts = []
  if (!Array.isArray(rawParts)) return parts
  for (const raw of rawParts) {
    if (!raw || typeof raw !== 'object') continue
    const mesh = raw.mesh && typeof raw.mesh === 'object' ? raw.mesh : null
    if (!mesh || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.indices)) continue
    const vertices = []
    for (const vertex of mesh.vertices) {
      if (!Array.isArray(vertex) || vertex.length < 3) continue
      vertices.push([finiteNumber(vertex[0]), finiteNumber(vertex[1]), finiteNumber(vertex[2])])
    }
    const indices = []
    for (const index of mesh.indices) {
      const value = Math.round(finiteNumber(index, -1))
      if (value >= 0 && value < vertices.length) indices.push(value)
    }
    if (vertices.length < 3 || indices.length < 3) continue
    const explode = raw.explode && typeof raw.explode === 'object' ? raw.explode : {}
    parts.push({
      id: String(raw.id || 'part-' + (parts.length + 1)),
      name: String(raw.name || '零件'),
      category: String(raw.category || 'other'),
      color: /^#[0-9a-fA-F]{6}$/.test(String(raw.color || '')) ? String(raw.color) : '#7f8c9b',
      visible: raw.visible !== false,
      opacity: clampNumber(raw.opacity, 0, 1, 1),
      explode: {
        xMm: finiteNumber(explode.xMm),
        yMm: finiteNumber(explode.yMm),
        zMm: finiteNumber(explode.zMm),
      },
      mesh: { vertices, indices },
    })
  }
  if (!parts.length) warnings.push('装配零件网格为空，预览将退回纯 JavaScript 网格')
  return parts
}

function readJsonObject(filePath, label, warnings) {
  if (!filePath) return null
  try {
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      warnings.push(label + ' 不是 JSON 对象：' + path.basename(filePath))
      return null
    }
    return payload
  } catch (error) {
    warnings.push(label + ' 读取失败：' + (error instanceof Error ? error.message : String(error)))
    return null
  }
}

function normalizeDetail(value) {
  const text = String(value === undefined || value === null ? '' : value).trim().toLowerCase()
  return text === 'machining' ? 'machining' : 'schematic'
}

function requestBase(env, detail) {
  const analysis = env.analysis && typeof env.analysis === 'object' ? env.analysis : {}
  const design = env.design && typeof env.design === 'object' ? env.design : {}
  const options = env.options && typeof env.options === 'object' ? env.options : {}
  return {
    name: sanitizeName(env.name || (design.part && design.part.name) || (analysis.source && analysis.source.name), 'hardware-mold'),
    detail,
    design,
    analysis,
    options,
    outDir: resolveDirectory(env, env.outDir),
    productStepPath: analysis.productStepPath || env.productStepPath || null,
    productMeshPath: analysis.productMeshPath || env.productMeshPath || null,
  }
}

function resolveArtifact(env, value, minBytes, label, warnings) {
  const resolved = resolveDirectory(env, value)
  if (!resolved) return null
  if (!fileExists(resolved, minBytes)) {
    warnings.push(label + ' 未生成或为空：' + path.basename(resolved))
    return null
  }
  return resolved
}

async function runAssemblyHelper(env, detail, request, timeoutMs, warnings) {
  const outDir = request.outDir
  if (!outDir) {
    return { ok: false, error: '缺少 3D 输出目录（outDir），无法生成装配文件', warnings }
  }
  if (!ensureDirectory(outDir)) {
    return { ok: false, error: '无法创建 3D 输出目录：' + outDir, warnings }
  }
  const helperPath = path.join(pluginRootOf(env), 'host', 'python', 'hmold_assembly.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: '找不到 3D 装配 Python 脚本：' + helperPath, warnings }
  }
  const python = pythonCommandOf(env)
  if (!python) {
    return {
      ok: false,
      error: '缺少 Python 几何环境：需要 cadquery / OCP。请安装后在插件设置里填写 Python 解释器路径',
      warnings,
    }
  }
  const modules = pythonModulesOf(env)
  if (!modules.cadquery || !modules.OCP) {
    return { ok: false, error: '缺少 cadquery / OCP，无法生成模具 3D 装配；请安装 cadquery 后重试', warnings }
  }
  if (env.logger && typeof env.logger.info === 'function') {
    env.logger.info('开始生成五金模具 3D 装配', { detail, outDir, python })
  }
  const run = await runPythonHelper({ helperPath, request, pythonPath: python, timeoutMs, logger: env.logger })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true) {
    return { ok: false, error: '3D 装配生成失败：' + errorText(run, payload), warnings }
  }
  collectWarnings(payload, warnings)
  const rawFiles = payload.files && typeof payload.files === 'object' ? payload.files : {}
  if (detail === 'machining') {
    const files = {
      step: resolveArtifact(env, rawFiles.step, 500, '模具装配 STEP', warnings),
      stl: resolveArtifact(env, rawFiles.stl, 200, '模具装配 STL', warnings),
      isometricSvg: resolveArtifact(env, rawFiles.isometricSvg, 100, '等轴测 SVG', warnings),
      machiningPlan: resolveArtifact(env, rawFiles.machiningPlan, 200, '加工计划', warnings),
      partsManifest: resolveArtifact(env, rawFiles.partsManifest, 100, '逐件 STEP 明细', warnings),
      assemblyReport: resolveArtifact(env, rawFiles.assemblyReport, 100, '装配报告', warnings),
      previewMeshes: resolveArtifact(env, rawFiles.previewMeshes, 100, '预览网格', warnings),
      parts: [],
    }
    files.manifest = files.partsManifest
    const manifest = readJsonObject(files.partsManifest, '逐件 STEP 明细', warnings)
    if (manifest && manifest.schema !== PARTS_MANIFEST_SCHEMA) {
      warnings.push('逐件 STEP 明细 schema 不符（应为 ' + PARTS_MANIFEST_SCHEMA + '）')
    }
    const report = readJsonObject(files.assemblyReport, '装配报告', warnings)
    if (report && report.schema !== ASSEMBLY_REPORT_SCHEMA) {
      warnings.push('装配报告 schema 不符（应为 ' + ASSEMBLY_REPORT_SCHEMA + '）')
    }
    const interference = report && report.interference && typeof report.interference === 'object'
      ? report.interference : {}
    const needsReview = Array.isArray(interference.needsReview) ? interference.needsReview : []
    const unexpectedPairs = Array.isArray(interference.unexpected) ? interference.unexpected : []
    if (needsReview.length > 0) {
      warnings.push('干涉检查有 ' + String(needsReview.length) + ' 对需人工确认（needsReview）：'
        + needsReview.slice(0, 3).map((item) => String(item.aName || item.a) + '/' + String(item.bName || item.b)).join('、'))
    }
    if (unexpectedPairs.length > 0) {
      warnings.push('干涉检查发现 ' + String(unexpectedPairs.length) + ' 对非预期干涉（unexpected），装配几何需调整')
    }
    const previewPayload = readJsonObject(files.previewMeshes, '预览网格', warnings)
    if (previewPayload && previewPayload.schema !== PREVIEW_MESH_SCHEMA) {
      warnings.push('加工级预览网格 schema 不符（应为 ' + PREVIEW_MESH_SCHEMA + '）')
    }
    const parts = previewPayload ? normalizeParts(previewPayload.parts, warnings) : []
    for (const item of Array.isArray(rawFiles.parts) ? rawFiles.parts : []) {
      if (!item || typeof item !== 'object') continue
      const resolved = resolveDirectory(env, item.file)
      if (!resolved || !fileExists(resolved, 100)) {
        warnings.push('零件 ' + String(item.id || '') + ' 的逐件 STEP 未生成或为空')
        continue
      }
      files.parts.push({ id: String(item.id || path.basename(resolved, '.step')), name: String(item.name || '零件'), file: resolved })
    }
    if (manifest && Array.isArray(manifest.parts) && manifest.parts.length < MIN_PARTS_COUNT) {
      warnings.push('逐件 STEP 只有 ' + manifest.parts.length + ' 件，低于加工级装配的预期零件数')
    }
    if (!files.step) {
      return { ok: false, error: '加工级 3D 装配没有生成有效 STEP：' + (warnings.slice(-2).join('；') || '未知原因'), warnings }
    }
    if (!report) warnings.push('装配报告缺失，加工级 3D 响应只含文件与预览网格')
    if (!files.parts.length) warnings.push('逐件 STEP 列表为空，3D 预览仍可用')
    if (env.logger && typeof env.logger.info === 'function') {
      env.logger.info('加工级五金模具 3D 装配完成', {
        parts: parts.length,
        partFiles: files.parts.length,
        step: Boolean(files.step),
        triangles: parts.reduce((sum, part) => sum + Math.floor(part.mesh.indices.length / 3), 0),
      })
    }
    return {
      ok: true,
      detail: 'machining',
      files,
      parts,
      report: report || {},
      warnings,
      degraded: !files.step,
      error: null,
    }
  }
  const files = {
    step: resolveArtifact(env, rawFiles.step, 500, '模具装配 STEP', warnings),
    stl: resolveArtifact(env, rawFiles.stl, 200, '模具装配 STL', warnings),
    isometricSvg: resolveArtifact(env, rawFiles.isometricSvg, 100, '等轴测 SVG', warnings),
    parts: resolveArtifact(env, rawFiles.parts, 100, '示意装配零件网格', warnings),
  }
  if (!files.step && !files.stl) {
    return { ok: false, error: '3D 装配 STEP 与 STL 都未生成：' + (warnings.slice(-2).join('；') || '未知原因'), warnings }
  }
  const partsPayload = files.parts ? readJsonObject(files.parts, '示意装配零件网格', warnings) : null
  if (partsPayload && partsPayload.schema !== ASSEMBLY_MESH_SCHEMA) {
    warnings.push('示意装配网格 schema 不符（应为 ' + ASSEMBLY_MESH_SCHEMA + '）')
  }
  const parts = partsPayload ? normalizeParts(partsPayload.parts, warnings) : []
  return {
    ok: true,
    detail: 'schematic',
    files,
    parts,
    report: payload.layout && typeof payload.layout === 'object' ? payload.layout : {},
    warnings,
    degraded: Boolean(payload.degraded),
    error: null,
  }
}

/**
 * 由设计方案与产品实体生成模具 3D 装配（STEP/STL/等轴测 SVG/零件网格）
 * detail='machining' 走加工级装配；detail 缺省 / '' / 'schematic' 保持示意装配
 */
export async function build3dAssembly(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  if (!options.design || typeof options.design !== 'object') {
    return { ok: false, error: '缺少模具设计方案，无法生成 3D 装配', warnings }
  }
  const detail = normalizeDetail(options.detail)
  const request = requestBase(options, detail)
  const timeoutMs = clampNumber(options.timeoutMs, 20000, 900000, DEFAULT_ASSEMBLY_TIMEOUT_MS)
  if (detail === 'machining') {
    const preview = options.preview && typeof options.preview === 'object' ? options.preview : {}
    request.preview = {
      maxParts: Math.round(clampNumber(preview.maxParts, 1, 200, 80)),
      maxTriangles: Math.round(clampNumber(preview.maxTriangles, 2000, 60000, 60000)),
    }
  }
  request.timeoutMs = timeoutMs
  request.workspacePath = resolveWorkspace(options) || null
  return await runAssemblyHelper(options, detail, request, timeoutMs, warnings)
}

function looksLikeDxfContent(value) {
  return typeof value === 'string' && (value.includes('SECTION') && value.includes('ENTITIES'))
}

function collectDrawingSheets(env, warnings) {
  const drawings = Array.isArray(env.drawings) ? env.drawings : []
  const declared = []
  const contentSheets = []
  for (const sheet of drawings) {
    if (!sheet || typeof sheet !== 'object') continue
    const record = { id: String(sheet.id || sheet.fileBase || '') }
    if (sheet.sheetSize) record.sheetSize = String(sheet.sheetSize)
    if (sheet.widthMm) record.widthMm = finiteNumber(sheet.widthMm)
    if (sheet.heightMm) record.heightMm = finiteNumber(sheet.heightMm)
    declared.push(record)
    const dxf = sheet.dxf
    if (looksLikeDxfContent(dxf)) {
      contentSheets.push({ id: String(sheet.fileBase || sheet.id || ('sheet-' + contentSheets.length)), content: dxf })
    } else if (typeof dxf === 'string' && dxf.trim() !== '' && fs.existsSync(dxf)) {
      const existing = resolveDirectory(env, dxf)
      if (existing) declared[declared.length - 1].dir = path.dirname(existing)
    }
  }
  return { sheets: declared, contentSheets }
}

/**
 * 由已生成的图纸 DXF 输出 PDF 与 PNG
 *
 * 优先使用 env.drawings 里的内联 DXF 内容（示意图纸），其次扫描 drawingsDir / outDir/drawings；
 * Python 侧只做 DXF → PDF/PNG，不重画图纸。
 */
export async function renderDrawingsPdf(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  let drawingsDir = resolveDirectory(options, options.drawingsDir)
  const outDir = resolveDirectory(options, options.outDir) || drawingsDir
  if (!outDir) {
    return { ok: false, files: [], warnings, error: '缺少图纸输出目录（outDir）' }
  }
  if (!ensureDirectory(outDir)) {
    return { ok: false, files: [], warnings, error: '无法创建图纸输出目录：' + outDir }
  }
  const collected = collectDrawingSheets(options, warnings)
  if (!drawingsDir) drawingsDir = outDir
  for (const sheet of collected.contentSheets) {
    try {
      fs.writeFileSync(path.join(drawingsDir, sheet.id + '.dxf'), sheet.content, 'utf8')
    } catch (error) {
      warnings.push('示意图纸 ' + sheet.id + ' 的 DXF 写入失败：' + (error instanceof Error ? error.message : String(error)))
    }
  }
  if (!drawingsDir && collected.contentSheets.length === 0) {
    return { ok: false, files: [], warnings, error: '还没有可转换的 2D 图纸 DXF：请先生成 2D 模具图纸后重试' }
  }
  const helperPath = path.join(pluginRootOf(options), 'host', 'python', 'hmold_drawings_pdf.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, files: [], warnings, error: '找不到图纸转 PDF 的 Python 脚本：' + helperPath }
  }
  const python = pythonCommandOf(options)
  if (!python) {
    return {
      ok: false,
      files: [],
      warnings,
      error: '缺少 Python 环境：需要 ezdxf / matplotlib。请安装后在插件设置里填写 Python 解释器路径',
    }
  }
  const modules = pythonModulesOf(options)
  if (!modules.ezdxf) {
    return { ok: false, files: [], warnings, error: '缺少 ezdxf，无法读取 DXF 图纸；请安装 ezdxf 后重试' }
  }
  if (!modules.matplotlib) {
    return { ok: false, files: [], warnings, error: '缺少 matplotlib，无法把 DXF 渲染成 PDF；请安装 matplotlib 后重试' }
  }
  const request = {
    name: sanitizeName(options.name || 'hardware-mold'),
    drawingsDir,
    outDir,
    formats: ['pdf', 'png'],
    sheets: collected.sheets,
  }
  const timeoutMs = clampNumber(options.timeoutMs, 20000, 600000, DEFAULT_DRAWINGS_TIMEOUT_MS)
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始转换 2D 图纸 PDF', { drawingsDir })
  }
  const run = await runPythonHelper({ helperPath, request, pythonPath: python, timeoutMs, logger: options.logger })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true) {
    return { ok: false, files: [], warnings, error: '图纸转 PDF 失败：' + errorText(run, payload) }
  }
  collectWarnings(payload, warnings)
  const files = []
  for (const item of Array.isArray(payload.files) ? payload.files : []) {
    if (!item || typeof item !== 'object') continue
    const pdf = resolveDirectory(options, item.pdf)
    if (!pdf || !fileExists(pdf, 200)) {
      warnings.push('图纸 ' + String(item.id || '') + ' 的 PDF 未生成或为空')
      continue
    }
    let pdfHeader = ''
    try {
      pdfHeader = fs.readFileSync(pdf).subarray(0, 4).toString('ascii')
    } catch {
      pdfHeader = ''
    }
    if (pdfHeader !== '%PDF') warnings.push('图纸 ' + String(item.id || '') + ' 的 PDF 文件头异常')
    const png = resolveDirectory(options, item.png)
    files.push({
      id: String(item.id || path.basename(pdf, '.pdf')),
      pdf,
      png: png && fileExists(png, 100) ? png : null,
      sheetSize: String(item.sheetSize || ''),
      widthMm: finiteNumber(item.widthMm),
      heightMm: finiteNumber(item.heightMm),
    })
  }
  if (!files.length) {
    return { ok: false, files: [], warnings, error: '所有 DXF 图纸都没有生成有效 PDF：' + (warnings.slice(-2).join('；') || '未知原因') }
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('2D 图纸 PDF 完成', { files: files.length })
  }
  return { ok: true, files, warnings, error: null }
}
