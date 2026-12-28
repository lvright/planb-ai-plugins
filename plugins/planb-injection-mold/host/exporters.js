/**
 * 3D 装配与 2D 图纸 PDF 导出。
 *
 * 几何建模与图纸栅格化都在 Python 侧完成（CADQuery/OCP、ezdxf/matplotlib），
 * 这里只负责拼请求、校验产物、把零件网格整理成前端能直接量化的明文数组。
 * Python 缺依赖或产物不全时返回可执行的中文错误，不抛异常。
 */
import fs from 'node:fs'
import { extractOpening } from './opening.js'
import { needsPrecisionSheets, requiresSolid } from './design-review.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePython, runPythonHelper } from './python.js'

const MESH_SCHEMA = 'planb-mold/assembly-meshes/v1'
const DEFAULT_ASSEMBLY_TIMEOUT_MS = 300000
const DEFAULT_DRAWINGS_TIMEOUT_MS = 240000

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

function sanitizeName(value, fallback = 'mold') {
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

function pythonCommandOf(env) {
  const detection = resolvePython({ pythonPath: env && env.pythonPath }, env && env.logger)
  return detection && detection.command ? detection.command : ''
}

function pythonModulesOf(env) {
  const detection = resolvePython({ pythonPath: env && env.pythonPath }, env && env.logger)
  return (detection && detection.modules) || {}
}

function errorText(run, payload) {
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return payload.error.trim()
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return run.error.trim()
  return '几何计算组件没有返回结果，请稍后重试。'
}

function normalizeParts(rawParts) {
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
      category: String(raw.category || 'plate'),
      role: String(raw.role || ''),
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
  return parts
}

function fileExists(filePath, minBytes = 1) {
  try {
    const stat = fs.statSync(filePath)
    return stat.isFile() && stat.size >= minBytes
  } catch {
    return false
  }
}

function readPartsFile(filePath, warnings) {
  if (!filePath) return []
  if (!fileExists(filePath, 10)) {
    warnings.push('没有生成三维装配零件网格，预览将使用示意几何')
    return []
  }
  try {
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    if (!payload || typeof payload !== 'object') {
      warnings.push('三维装配零件网格内容异常，预览将使用示意几何')
      return []
    }
    if (payload.schema && payload.schema !== MESH_SCHEMA) {
      warnings.push('三维装配零件网格版本不匹配，预览将使用示意几何')
    }
    const parts = normalizeParts(payload.parts)
    if (!parts.length) warnings.push('三维装配零件网格为空，预览将使用示意几何')
    return parts
  } catch (error) {
    warnings.push('三维装配零件网格读取失败，预览将使用示意几何')
    return []
  }
}

/**
 * 由设计方案与产品实体生成模具 3D 装配（STEP/STL/等轴测 SVG + 零件网格）
 */
async function buildSchematic3dAssembly(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  if (!options.design || typeof options.design !== 'object') {
    return { ok: false, error: '缺少模具设计方案，无法生成三维装配', warnings }
  }
  const outDir = resolveDirectory(options, options.outDir)
  if (!outDir) {
    return { ok: false, error: '缺少三维输出目录，无法生成装配文件', warnings }
  }
  if (!ensureDirectory(outDir)) {
    return { ok: false, error: '无法创建三维输出目录：' + outDir, warnings }
  }
  const pluginDir = pluginRootOf(options)
  const helperPath = path.join(pluginDir, 'host', 'python', 'mold_assembly.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: '找不到三维装配计算组件，请检查插件安装是否完整。', warnings }
  }
  const python = pythonCommandOf(options) || pythonCommandOf({ ...options, pythonPath: '' })
  if (!python) {
    return {
      ok: false,
      error: '缺少三维几何计算环境，请在插件设置中检查计算环境配置，或安装所需组件后重试。',
      warnings,
    }
  }
  const modules = pythonModulesOf(options)
  if (!modules.cadquery || !modules.OCP) {
    return {
      ok: false,
      error: '缺少三维建模组件，无法生成模具三维装配；请安装所需组件后重试。',
      warnings,
    }
  }
  const analysis = options.analysis && typeof options.analysis === 'object' ? options.analysis : {}
  const name = sanitizeName(options.name || (options.design.product && options.design.product.name) || 'mold')
  const request = {
    name,
    detail: 'schematic',
    explicitSchematic: true,
    design: options.design,
    productStepPath: analysis.productStepPath || options.productStepPath || null,
    productMeshPath: analysis.productMeshPath || options.productMeshPath || null,
    outDir,
    formats: ['step', 'stl', 'svg'],
  }
  const timeoutMs = clampNumber(options.timeoutMs, 20000, 600000, DEFAULT_ASSEMBLY_TIMEOUT_MS)
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始生成模具 3D 装配', { outDir, productStep: Boolean(request.productStepPath) })
  }
  const run = await runPythonHelper({ helperPath, request, pythonPath: python, timeoutMs, logger: options.logger })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true) {
    return { ok: false, error: '三维装配生成失败：' + errorText(run, payload), warnings }
  }
  for (const warning of Array.isArray(payload.warnings) ? payload.warnings : []) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
  const rawFiles = payload.files && typeof payload.files === 'object' ? payload.files : {}
  const resolveFile = (value, minBytes, label) => {
    const resolved = resolveDirectory(options, value)
    if (!resolved) return null
    if (!fileExists(resolved, minBytes)) {
      warnings.push(label + ' 未生成或为空：' + path.basename(resolved))
      return null
    }
    return resolved
  }
  const files = {
    step: resolveFile(rawFiles.step, 500, '模具装配三维模型'),
    stl: resolveFile(rawFiles.stl, 200, '模具装配轻量模型'),
    isometricSvg: resolveFile(rawFiles.isometricSvg, 100, '等轴测图'),
  }
  const parts = readPartsFile(resolveDirectory(options, rawFiles.parts), warnings)
  if (!files.step && !files.stl) {
    return { ok: false, error: '三维装配模型都未生成：' + (warnings.slice(-2).join('；') || '原因未知'), warnings }
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('模具 3D 装配完成', {
      parts: parts.length,
      step: Boolean(files.step),
      stl: Boolean(files.stl),
    })
  }
  return {
    ok: true,
    files,
    parts,
    marking: payload.marking || null,
    warnings,
    degraded: Boolean(payload.degraded),
    error: null,
  }
}

const MACHINING_DETAIL = 'machining'
const PREVIEW_MESH_SCHEMA = 'planb-mold/preview-meshes/v1'
const ASSEMBLY_REPORT_SCHEMA = 'planb-mold/assembly-report/v1'
const PARTS_MANIFEST_SCHEMA = 'planb-mold/parts/v1'
const MIN_PARTS_COUNT = 25

function normalizeDetail(value) {
  const text = String(value === undefined || value === null ? '' : value).trim().toLowerCase()
  return text === MACHINING_DETAIL ? MACHINING_DETAIL : 'schematic'
}

function readJsonObject(filePath, label, warnings) {
  if (!filePath) return null
  try {
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      warnings.push(label + ' 内容异常：' + path.basename(filePath))
      return null
    }
    return payload
  } catch (error) {
    warnings.push(label + ' 读取失败')
    return null
  }
}

function normalizePreviewParts(payload, warnings) {
  if (!payload || typeof payload !== 'object') {
    warnings.push('加工级预览网格内容异常')
    return []
  }
  if (payload.schema !== PREVIEW_MESH_SCHEMA) {
    warnings.push('加工级预览网格版本不匹配')
  }
  const parts = normalizeParts(payload.parts)
  if (!parts.length) warnings.push('加工级预览网格为空，三维预览将使用示意几何')
  return parts
}

function machiningTimeoutOf(options) {
  return clampNumber(options.timeoutMs, 20000, 600000, DEFAULT_ASSEMBLY_TIMEOUT_MS)
}

async function buildMachining3dAssembly(options) {
  const warnings = []
  if (!options.design || typeof options.design !== 'object') {
    return { ok: false, error: '缺少模具设计方案，无法生成加工级三维装配', warnings }
  }
  const outDir = resolveDirectory(options, options.outDir)
  if (!outDir) {
    return { ok: false, error: '缺少三维输出目录，无法生成加工级装配文件', warnings }
  }
  if (!ensureDirectory(outDir)) {
    return { ok: false, error: '无法创建三维输出目录：' + outDir, warnings }
  }
  const pluginDir = pluginRootOf(options)
  const helperPath = path.join(pluginDir, 'host', 'python', 'mold_assembly.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: '找不到三维装配计算组件，请检查插件安装是否完整。', warnings }
  }
  const python = pythonCommandOf(options) || pythonCommandOf({ ...options, pythonPath: '' })
  if (!python) {
    return {
      ok: false,
      error: '缺少三维几何计算环境，请在插件设置中检查计算环境配置，或安装所需组件后重试。',
      warnings,
    }
  }
  const modules = pythonModulesOf(options)
  if (!modules.cadquery || !modules.OCP) {
    return {
      ok: false,
      error: '缺少三维建模组件，无法生成加工级三维装配；请安装所需组件后重试。',
      warnings,
    }
  }
  const analysis = options.analysis && typeof options.analysis === 'object' ? options.analysis : {}
  const name = sanitizeName(options.name || (options.design.product && options.design.product.name) || 'mold')
  const previewConfig = options.preview && typeof options.preview === 'object' ? options.preview : {}
  const request = {
    name,
    detail: MACHINING_DETAIL,
    verifyTransfer: needsPrecisionSheets(analysis, options.design),
    design: options.design,
    productStepPath: analysis.productStepPath || options.productStepPath || null,
    productMeshPath: analysis.productMeshPath || options.productMeshPath || null,
    outDir,
    formats: ['step', 'stl', 'svg'],
    preview: {
      maxParts: Math.round(clampNumber(previewConfig.maxParts, 1, 200, 60)),
      maxTriangles: Math.round(clampNumber(previewConfig.maxTriangles, 2000, 400000, 60000)),
    },
  }
  const timeoutMs = machiningTimeoutOf(options)
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始生成加工级模具 3D 装配', {
      outDir,
      productStep: Boolean(request.productStepPath),
      timeoutMs,
    })
  }
  const run = await runPythonHelper({ helperPath, request, pythonPath: python, timeoutMs, logger: options.logger })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true) {
    return { ok: false, error: '加工级三维装配生成失败：' + errorText(run, payload), warnings }
  }
  for (const warning of Array.isArray(payload.warnings) ? payload.warnings : []) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
  const rawFiles = payload.files && typeof payload.files === 'object' ? payload.files : {}
  const resolveFile = (value, minBytes, label) => {
    const resolved = resolveDirectory(options, value)
    if (!resolved) return null
    if (!fileExists(resolved, minBytes)) {
      warnings.push(label + ' 未生成或为空：' + path.basename(resolved))
      return null
    }
    return resolved
  }
  const files = {
    step: resolveFile(rawFiles.step, 500, '模具装配三维模型'),
    stl: resolveFile(rawFiles.stl, 200, '模具装配轻量模型'),
    isometricSvg: resolveFile(rawFiles.isometricSvg, 100, '等轴测图'),
    machiningPlan: resolveFile(rawFiles.machiningPlan, 200, '加工计划'),
    partsManifest: resolveFile(rawFiles.partsManifest, 100, '逐件模型明细'),
    assemblyReport: resolveFile(rawFiles.assemblyReport, 100, '装配报告'),
    previewMeshes: resolveFile(rawFiles.previewMeshes, 100, '预览网格'),
    parts: [],
  }
  const manifest = readJsonObject(files.partsManifest, '逐件模型明细', warnings)
  if (manifest && manifest.schema !== PARTS_MANIFEST_SCHEMA) {
    warnings.push('逐件模型明细版本不匹配')
  }
  const report = readJsonObject(files.assemblyReport, '装配报告', warnings)
  if (report && report.schema !== ASSEMBLY_REPORT_SCHEMA) {
    warnings.push('装配报告版本不匹配')
  }
  const previewPayload = readJsonObject(files.previewMeshes, '预览网格', warnings)
  const parts = normalizePreviewParts(previewPayload, warnings)
  for (const item of Array.isArray(rawFiles.parts) ? rawFiles.parts : []) {
    if (!item || typeof item !== 'object') continue
    const resolved = resolveDirectory(options, item.file)
    if (!resolved || !fileExists(resolved, 100)) {
      warnings.push('零件 ' + String(item.id || '') + ' 的逐件模型未生成或为空')
      continue
    }
    files.parts.push({
      id: String(item.id || path.basename(resolved, '.step')),
      name: String(item.name || '零件'),
      file: resolved,
    })
  }
  if (manifest && Array.isArray(manifest.parts) && manifest.parts.length < MIN_PARTS_COUNT) {
    warnings.push('逐件模型只有 ' + manifest.parts.length + ' 件，低于加工级装配的预期零件数')
  }
  if (!files.step) {
    return {
      ok: false,
      error: '加工级三维装配没有生成有效模型：' + (warnings.slice(-2).join('；') || '原因未知'),
      warnings,
    }
  }
  if (requiresSolid(analysis) && (!report?.stepVerification?.valid || report.cavityVerification?.status !== 'verified' ||
      !files.machiningPlan || !files.parts.length || files.parts.length !== report.partsCount ||
      (request.verifyTransfer && (report.transfer?.cavities?.length !== report.cavityVerification.cavities ||
        !parts.some(part => part.id === 'insert-core') || !parts.some(part => part.id === 'insert-cavity'))))) {
    return { ok: false, error: '产品实体、逐件模型或成型面校核不完整，请检查输入实体与分型。', warnings }
  }
  if (!report) warnings.push('装配报告缺失，加工级三维结果只含文件与预览网格')
  const opening = extractOpening(readJsonObject(files.machiningPlan, '加工计划', warnings), report, manifest)
  const degraded = Boolean(payload.degraded || report?.degraded || report?.schema !== ASSEMBLY_REPORT_SCHEMA
    || !report?.interference?.checkedPairs || report.interference.unexpected?.length
    || report.interference.needsReview?.length || report.interference.summary?.status !== 'ok')
  if (!files.parts.length) warnings.push('逐件模型列表为空，三维预览仍可用')
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('加工级模具 3D 装配完成', {
      parts: parts.length,
      partFiles: files.parts.length,
      step: Boolean(files.step),
      triangles: parts.reduce((sum, part) => sum + Math.floor(part.mesh.indices.length / 3), 0),
    })
  }
  return {
    ok: true,
    detail: MACHINING_DETAIL,
    files,
    parts,
    report: { ...report, degraded, opening },
    warnings,
    degraded,
    error: null,
  }
}

/**
 * 由设计方案生成模具 3D 装配
 * detail='machining' 走加工级装配；detail 缺省 / '' / 'schematic' 保持 L1 示意装配
 */
export async function build3dAssembly(env) {
  const options = env && typeof env === 'object' ? env : {}
  const detail = normalizeDetail(options.detail)
  if (detail === MACHINING_DETAIL) return await buildMachining3dAssembly(options)
  return await buildSchematic3dAssembly(options)
}

function resolveDrawingsDir(options) {
  const candidates = []
  const explicit = resolveDirectory(options, options.drawingsDir)
  if (explicit) candidates.push(explicit)
  const outDir = resolveDirectory(options, options.outDir)
  if (outDir) {
    if (path.basename(outDir) === 'drawings') candidates.push(outDir)
    candidates.push(path.join(outDir, 'drawings'))
  }
  const workDir = resolveDirectory(options, options.workDir)
  if (workDir) candidates.push(path.join(workDir, 'drawings'))
  const workspace = resolveWorkspace(options)
  if (workspace) {
    const name = sanitizeName(options.name, 'mold')
    candidates.push(path.join(workspace, 'mold', name, 'drawings'))
  }
  const seen = new Set()
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue
    seen.add(candidate)
    try {
      if (!fs.statSync(candidate).isDirectory()) continue
      const entries = fs.readdirSync(candidate)
      if (entries.some((entry) => entry.toLowerCase().endsWith('.dxf'))) return candidate
    } catch {
      continue
    }
  }
  return ''
}

/**
 * 由已生成的 drawings/*.dxf 输出 PDF 与 PNG
 */
export async function renderDrawingsPdf(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  const drawingsDir = resolveDrawingsDir(options)
  if (!drawingsDir) {
    return {
      ok: false,
      error: '还没有可转换的二维图纸，请先生成二维模具图纸后重试。',
      warnings,
    }
  }
  const pluginDir = pluginRootOf(options)
  const helperPath = path.join(pluginDir, 'host', 'python', 'mold_drawings_pdf.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: '找不到图纸打印版计算组件，请检查插件安装是否完整。', warnings }
  }
  const python = pythonCommandOf(options)
  if (!python) {
    return {
      ok: false,
      error: '缺少图纸打印环境，请在插件设置中检查计算环境配置，或安装所需组件后重试。',
      warnings,
    }
  }
  const modules = pythonModulesOf(options)
  if (!modules.ezdxf) {
    return { ok: false, error: '缺少二维图纸处理组件，无法读取图纸；请安装后重试。', warnings }
  }
  if (!modules.matplotlib) {
    return { ok: false, error: '缺少图纸打印组件，无法生成打印版图纸；请安装后重试。', warnings }
  }
  const name = sanitizeName(options.name || 'mold')
  const request = {
    name,
    drawingsDir,
    outDir: resolveDirectory(options, options.outDir) || drawingsDir,
    formats: ['pdf', 'png'],
  }
  const timeoutMs = clampNumber(options.timeoutMs, 20000, 600000, DEFAULT_DRAWINGS_TIMEOUT_MS)
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始转换 2D 图纸 PDF', { drawingsDir })
  }
  const run = await runPythonHelper({ helperPath, request, pythonPath: python, timeoutMs, logger: options.logger })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true) {
    return { ok: false, error: '图纸打印版生成失败：' + errorText(run, payload), warnings }
  }
  for (const warning of Array.isArray(payload.warnings) ? payload.warnings : []) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
  const files = []
  for (const item of Array.isArray(payload.files) ? payload.files : []) {
    if (!item || typeof item !== 'object') continue
    const pdf = resolveDirectory(options, item.pdf)
    if (!pdf || !fileExists(pdf, 200)) {
      warnings.push('图纸 ' + String(item.id || '') + ' 的打印版未生成或为空')
      continue
    }
    let pdfHeader = ''
    try {
      pdfHeader = fs.readFileSync(pdf).subarray(0, 4).toString('ascii')
    } catch {
      pdfHeader = ''
    }
    if (pdfHeader !== '%PDF') warnings.push('图纸 ' + String(item.id || '') + ' 的打印版文件校验未通过')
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
    return { ok: false, error: '所有图纸都没有生成有效打印版：' + (warnings.slice(-2).join('；') || '原因未知'), warnings }
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('2D 图纸 PDF 完成', { files: files.length })
  }
  return { ok: true, files, warnings, error: null }
}
