/**
 * 加工级 2D 图纸编排：4 张 HLR 加工图（DXF/SVG/PDF/PNG）。
 *
 * 真实投影与尺寸实体都在 Python 侧完成（OCP HLRBRep + ezdxf + matplotlib），
 * 这里只负责解析输入路径、调 Python 辅助进程、校验每张图的产物与体积，
 * 并把结果整理成契约里的结构。Python 缺失、超时或渲染失败一律返回 ok:false + 中文错误。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePython, runPythonHelper } from './python.js'
import { businessText } from './wording.js'

const REPORT_SCHEMA = 'planb-hardware-mold/drawings-report/v1'
const DEFAULT_TIMEOUT_MS = 300000
const MAX_TIMEOUT_MS = 900000

/** 四张加工图的固定顺序与图幅，与 Python 侧 SHEET_DEFS 一致。 */
export const MANUFACTURING_SHEETS = [
  { id: '01-die-assembly', title: '模具总装图', sheetSize: 'A1', widthMm: 841, heightMm: 594 },
  { id: '02-strip-layout', title: '排样图', sheetSize: 'A3', widthMm: 420, heightMm: 297 },
  { id: '03-punch-die-plate', title: '凸模固定板 / 凹模板', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
  { id: '04-parts-detail', title: '零件明细与技术要求', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
]
/** 成形模（deep-draw）四张图：编号/标题与 hmold_forming_drawings.py 的 SHEET_DEFS 一致。 */
export const FORMING_SHEETS = [
  { id: '01-die-assembly', title: '成形模总装图', sheetSize: 'A1', widthMm: 841, heightMm: 594 },
  { id: '02-process-layout', title: '成形工序与排样图', sheetSize: 'A3', widthMm: 420, heightMm: 297 },
  { id: '03-working-parts', title: '工作零件图（拉深凸模/凹模/压边圈）', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
  { id: '04-parts-detail', title: '零件明细与技术条件', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
]
const SHEET_SIZES = { A1: 594, A2: 420, A3: 297 }
const PAGE_MM = { A1: [841, 594], A2: [594, 420], A3: [420, 297] }
const MIN_BYTES = { dxf: 4096, svg: 512, pdf: 1024, png: 1024 }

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

function resolvePathValue(env, value) {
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

function fileSize(filePath) {
  try {
    const stat = fs.statSync(filePath)
    return stat.isFile() ? stat.size : 0
  } catch {
    return 0
  }
}

function fileExists(filePath, minBytes = 1) {
  return typeof filePath === 'string' && filePath !== '' && fileSize(filePath) >= minBytes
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
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return businessText(payload.error.trim())
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return businessText(run.error.trim())
  return '二维图纸计算没有返回结果'
}

function collectWarnings(payload, warnings) {
  for (const warning of Array.isArray(payload && payload.warnings) ? payload.warnings : []) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
}

function inspectSvg(filePath) {
  try {
    const text = fs.readFileSync(filePath, 'utf8')
    const lowered = text.toLowerCase()
    return {
      ok: lowered.includes('<svg') && lowered.includes('</svg>'),
      hasScript: lowered.includes('<script') || lowered.includes('javascript:') || lowered.includes('onload='),
      hasExternalRef: lowered.includes('xlink:href') || lowered.includes('<?xml-stylesheet'),
    }
  } catch {
    return { ok: false, hasScript: false, hasExternalRef: false }
  }
}

function inspectPdf(filePath) {
  try {
    const header = fs.readFileSync(filePath).subarray(0, 5).toString('ascii')
    return header === '%PDF-'
  } catch {
    return false
  }
}

function normalizeSheet(raw, env, warnings, expectedSheets) {
  if (!raw || typeof raw !== 'object') return null
  const specList = Array.isArray(expectedSheets) && expectedSheets.length ? expectedSheets : MANUFACTURING_SHEETS
  const sheetSize = String(raw.sheetSize || '').toUpperCase()
  const spec = specList.find((item) => item.id === String(raw.id || ''))
  const expected = PAGE_MM[sheetSize] || (spec ? PAGE_MM[spec.sheetSize] : null)
  const size = expected || [0, 0]
  const id = String(raw.id || (spec ? spec.id : 'sheet'))
  const resolveArtifact = (key) => {
    const resolved = resolvePathValue(env, raw[key])
    if (!resolved || !fileExists(resolved, MIN_BYTES[key])) {
      if (raw[key]) warnings.push('图纸 ' + id + ' 的 ' + key.toUpperCase() + ' 产物缺失或体积异常')
      return null
    }
    return resolved
  }
  const dxf = resolveArtifact('dxf')
  if (!dxf) return null
  const svg = resolveArtifact('svg')
  if (svg) {
    const svgInfo = inspectSvg(svg)
    if (!svgInfo.ok) warnings.push('图纸 ' + id + ' 的 SVG 结构异常')
    if (svgInfo.hasScript) warnings.push('图纸 ' + id + ' 的 SVG 含脚本，已标记为不合规')
    if (svgInfo.hasExternalRef) warnings.push('图纸 ' + id + ' 的 SVG 含外链引用')
  }
  const pdf = resolveArtifact('pdf')
  if (pdf && !inspectPdf(pdf)) warnings.push('图纸 ' + id + ' 的 PDF 文件头异常')
  const png = resolveArtifact('png')
  const widthMm = finiteNumber(raw.widthMm, size[0])
  const heightMm = finiteNumber(raw.heightMm, size[1])
  if (!SHEET_SIZES[sheetSize]) warnings.push('图纸 ' + id + ' 的图幅 ' + (sheetSize || '未知') + ' 不是 A1/A2/A3')
  return {
    id,
    fileBase: String(raw.fileBase || id),
    title: String(raw.title || (spec ? spec.title : id)),
    sheetSize,
    widthMm,
    heightMm,
    dxf,
    svg,
    pdf,
    png,
    viewCount: Math.max(0, Math.round(finiteNumber(raw.viewCount))),
    dimCount: Math.max(0, Math.round(finiteNumber(raw.dimCount))),
    entityCount: Math.max(0, Math.round(finiteNumber(raw.entityCount))),
  }
}

function buildFallbackReport(sheets, warnings) {
  return {
    schema: REPORT_SCHEMA,
    detail: 'machining',
    sheets: sheets.map((sheet) => ({
      id: sheet.id,
      title: sheet.title,
      sheetSize: sheet.sheetSize,
      widthMm: sheet.widthMm,
      heightMm: sheet.heightMm,
      viewCount: sheet.viewCount,
      dimCount: sheet.dimCount,
      entityCount: sheet.entityCount,
    })),
    totals: {
      sheets: sheets.length,
      dimensionEntities: sheets.reduce((sum, sheet) => sum + sheet.dimCount, 0),
      entities: sheets.reduce((sum, sheet) => sum + sheet.entityCount, 0),
    },
    warnings: warnings.slice(),
    boundaries: [],
  }
}

/**
 * 生成 4 张 HLR 加工图：总装（A1）、排样（A3）、凸模固定板/凹模板（A2）、零件明细（A2）。
 * 失败一律返回 { ok:false, error, warnings }，不抛异常。
 */
async function renderSheets(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  if (!options.design || typeof options.design !== 'object') {
    return { ok: false, sheets: [], report: null, warnings, error: '缺少模具设计方案，无法生成二维图纸' }
  }
  const analysis = options.analysis && typeof options.analysis === 'object' ? options.analysis : {}
  const product = analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const formPlanPathRaw = typeof options.formingPlanPath === 'string' ? options.formingPlanPath.trim() : ''
  const formingMode = options.forming === true
    || String(product.processType || '') === 'deep-draw'
    || (options.design && options.design.dieBase && String(options.design.dieBase.structureType || '') === 'forming')
    || (options.design && options.design.forming && String(options.design.forming.structureType || '') === 'forming')
    || formPlanPathRaw !== ''
  const expectedSheets = formingMode ? FORMING_SHEETS : MANUFACTURING_SHEETS
  const outDir = resolvePathValue(options, options.outDir)
  if (!outDir) {
    return { ok: false, sheets: [], report: null, warnings, error: '缺少图纸输出目录，无法生成二维图纸' }
  }
  if (!ensureDirectory(outDir)) {
    return { ok: false, sheets: [], report: null, warnings, error: '无法创建图纸输出目录，请检查写入权限后重试' }
  }
  const helperName = formingMode ? 'hmold_forming_drawings.py' : 'hmold_drawings.py'
  const helperPath = path.join(pluginRootOf(options), 'host', 'python', helperName)
  if (!fs.existsSync(helperPath)) {
    return { ok: false, sheets: [], report: null, warnings, error: '二维图纸组件不完整，请重新安装插件后再试' }
  }
  const python = pythonCommandOf(options)
  if (!python) {
    return {
      ok: false,
      sheets: [],
      report: null,
      warnings,
      error: '缺少几何与出图环境，无法生成二维图纸；请在插件设置中完成环境配置后重试',
    }
  }
  const modules = pythonModulesOf(options)
  const missing = []
  if (!modules.OCP) missing.push('OCP')
  if (!modules.ezdxf) missing.push('ezdxf')
  if (missing.length) {
    return {
      ok: false,
      sheets: [],
      report: null,
      warnings,
      error: '缺少二维出图组件（投影与图纸生成），无法生成加工图；请安装完整后重试',
    }
  }
  // 缺 matplotlib 时仍然产出 DXF/SVG，PDF/PNG 降级不生成并写警告
  const formats = modules.matplotlib ? ['dxf', 'svg', 'pdf', 'png'] : ['dxf', 'svg']
  if (!modules.matplotlib) warnings.push('缺少图纸渲染组件，本次只生成二维图纸文件，打印版与图片不生成')
  const timeoutMs = clampNumber(options.timeoutMs, 30000, MAX_TIMEOUT_MS, DEFAULT_TIMEOUT_MS)
  const machiningPlanPath = resolvePathValue(options, options.machiningPlanPath)
  const partsDir = resolvePathValue(options, options.partsDir)
  const assemblyStepPath = resolvePathValue(options, options.assemblyStepPath)
  if (!machiningPlanPath && !formingMode) warnings.push('未取得加工计划，图纸几何按设计参数推导（孔位与镶块轮廓为近似）')
  if (!partsDir) warnings.push('未取得逐件三维零件，总装图与明细图按参数化轮廓绘制')
  const request = {
    name: sanitizeName(options.name || (options.design.part && options.design.part.name), 'hardware-mold'),
    design: options.design,
    analysis: options.analysis && typeof options.analysis === 'object' ? options.analysis : {},
    options: options.options && typeof options.options === 'object' ? options.options : {},
    machiningPlanPath: machiningPlanPath || null,
    partsDir: partsDir || null,
    assemblyStepPath: assemblyStepPath || null,
    workspacePath: resolveWorkspace(options) || null,
    outDir,
    formats,
    timeoutMs,
  }
  if (formingMode) {
    const planCandidate = resolvePathValue(options, formPlanPathRaw) || machiningPlanPath
    const planPayload = planCandidate ? readPlanFile(planCandidate, warnings) : null
    request.plan = planPayload || null
    request.formingPlanPath = planCandidate || null
    request.design = options.design
    if (!planPayload) warnings.push('成形计划读取失败或缺失，2D 图纸按 analysis/design 推导')
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info(formingMode ? '开始生成成形模 4 张图纸' : '开始生成五金模具加工图', {
      outDir,
      plan: formingMode ? Boolean(formPlanPathRaw || machiningPlanPath) : Boolean(machiningPlanPath),
      forming: formingMode,
      parts: Boolean(partsDir),
    })
  }
  const started = Date.now()
  const run = await runPythonHelper({ helperPath, request, pythonPath: python, timeoutMs, logger: options.logger })
  const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
  if (!run.ok || !payload || payload.ok !== true) {
    const detail = errorText(run, payload)
    if (run && run.code === -2) {
      warnings.push('加工图生成超时（' + Math.round(timeoutMs / 1000) + ' 秒），未替换原图纸')
    }
    return { ok: false, sheets: [], report: null, warnings, error: '加工图生成未完成：' + detail + '；请检查模型内容与出图环境后重试' }
  }
  collectWarnings(payload, warnings)
  const rawSheets = Array.isArray(payload.sheets) ? payload.sheets : []
  const sheets = []
  for (const raw of rawSheets) {
    const sheet = normalizeSheet(raw, options, warnings, expectedSheets)
    if (sheet) sheets.push(sheet)
  }
  if (!sheets.length) {
    return {
      ok: false,
      sheets: [],
      report: null,
      warnings,
      error: '加工图产物校验失败：' + (warnings.slice(-3).join('；') || '四张图都没有有效的 DXF/PDF 产物'),
    }
  }
  const presentIds = new Set(sheets.map((sheet) => sheet.id))
  for (const spec of expectedSheets) {
    if (!presentIds.has(spec.id)) warnings.push('缺少图幅 ' + spec.id + '（' + spec.title + '）')
  }
  if (sheets.length < expectedSheets.length) {
    warnings.push('只生成了 ' + sheets.length + ' / ' + expectedSheets.length + ' 张加工图')
  }
  if (expectedSheets.some((spec) => !presentIds.has(spec.id)) || sheets.length !== expectedSheets.length ||
      sheets.some((sheet) => !sheet.svg || !sheet.dxf)) {
    return { ok: false, sheets: [], report: null, warnings, error: '加工图不完整或缺少必要图纸文件，请检查几何与出图环境' }
  }
  const totalDims = sheets.reduce((sum, sheet) => sum + sheet.dimCount, 0)
  if (totalDims < 20) warnings.push('全模真实 DIMENSION 实体只有 ' + totalDims + ' 个（要求 ≥ 20）')
  for (const sheet of sheets) {
    if (sheet.dimCount < 4) warnings.push('图纸 ' + sheet.id + ' 的真实 DIMENSION 实体只有 ' + sheet.dimCount + ' 个（要求 ≥ 4）')
  }
  let report = buildFallbackReport(sheets, warnings)
  if (payload.report && typeof payload.report === 'object' && !Array.isArray(payload.report)) {
    const rawReport = payload.report
    const rawTotals = rawReport.totals && typeof rawReport.totals === 'object' ? rawReport.totals : {}
    const rawSheetsById = new Map(
      (Array.isArray(rawReport.sheets) ? rawReport.sheets : []).map((item) => [String(item && item.id), item]),
    )
    const sheetRows = sheets.map((sheet) => ({
      id: sheet.id,
      title: sheet.title,
      sheetSize: sheet.sheetSize,
      widthMm: sheet.widthMm,
      heightMm: sheet.heightMm,
      viewCount: sheet.viewCount,
      dimCount: sheet.dimCount,
      entityCount: sheet.entityCount,
      // P1 排版诊断：容器告警/裁切/保留区重叠随图纸报告透出，供验收脚本断言
      layout: (rawSheetsById.get(String(sheet.id)) || {}).layout || null,
    }))
    report = {
      schema: REPORT_SCHEMA,
      detail: formingMode ? 'forming' : 'machining',
      sheets: sheetRows,
      totals: {
        ...rawTotals,
        sheets: sheets.length,
        dimensionEntities: finiteNumber(rawTotals.dimensionEntities,
          sheets.reduce((sum, sheet) => sum + sheet.dimCount, 0)),
        entities: finiteNumber(rawTotals.entities,
          sheets.reduce((sum, sheet) => sum + sheet.entityCount, 0)),
        dxfBytes: finiteNumber(rawTotals.dxfBytes, 0),
        pdfBytes: finiteNumber(rawTotals.pdfBytes, 0),
      },
      timings: rawReport.timings && typeof rawReport.timings === 'object' ? rawReport.timings : null,
      checks: rawReport.checks && typeof rawReport.checks === 'object' ? rawReport.checks : null,
      mode: rawReport.mode || (formingMode ? 'plan' : 'machining'),
      formingTarget: rawReport.target && typeof rawReport.target === 'object' ? rawReport.target : null,
      warnings: Array.isArray(rawReport.warnings) ? rawReport.warnings.slice() : warnings.slice(),
      boundaries: Array.isArray(rawReport.boundaries) ? rawReport.boundaries : [],
    }
  }
  const elapsedMs = Date.now() - started
  if (elapsedMs > DEFAULT_TIMEOUT_MS) {
    warnings.push('加工图耗时 ' + Math.round(elapsedMs / 1000) + ' 秒，超过 300 秒预算')
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('五金模具加工图完成', { sheets: sheets.length, dims: totalDims, elapsedMs })
  }
  return { ok: true, sheets, report, warnings, error: null, mode: formingMode ? 'forming' : 'machining' }
}

// 临时目录与成图目录在同一文件系统，避免失败的重绘把不同版次的图纸混在一起。
export async function buildManufacturingDrawings(env) {
  const target = env && resolvePathValue(env, env.outDir)
  if (!target || !env.design) return renderSheets(env)
  let stage
  const restored = []
  try {
    if (!ensureDirectory(target)) {
      return { ok: false, sheets: [], report: null, warnings: [], error: '无法创建加工图输出目录，请检查同名文件和写入权限。' + target }
    }
    stage = fs.mkdtempSync(path.join(path.dirname(target), '.drawing-'))
    const result = await renderSheets({ ...env, outDir: stage })
    if (!result.ok) return result
    const writes = []
    for (const sheet of result.sheets) {
      const fileBase = String(sheet.fileBase || sheet.id || '')
      for (const format of ['dxf', 'svg', 'pdf', 'png']) {
        const source = sheet[format]
        const file = path.join(target, fileBase + '.' + format)
        if (!source) {
          if (fs.existsSync(file)) throw new Error('新版本缺少 ' + path.basename(file) + '，原图纸已保留')
          continue
        }
        if (path.dirname(source) !== stage || path.basename(source) !== path.basename(file)) {
          throw new Error('图纸路径与预期不符。' + sheet.id)
        }
        writes.push({ source, file })
        sheet[format] = file
      }
    }
    for (const { source, file } of writes) {
      const backup = fs.existsSync(file) ? source + '.previous' : ''
      if (backup) fs.copyFileSync(file, backup)
      fs.renameSync(source, file)
      restored.push({ file, backup })
    }
    return result
  } catch (error) {
    const warnings = []
    for (const { file, backup } of restored.reverse()) {
      try {
        if (backup) fs.renameSync(backup, file)
        else fs.unlinkSync(file)
      } catch {
        warnings.push('原图纸恢复失败，请检查 ' + (backup || file))
      }
    }
    if (warnings.length) stage = null
    const reason = error instanceof Error ? error.message : String(error)
    return { ok: false, sheets: [], report: null, warnings, error: ['加工图写入失败，' + reason, ...warnings].join('；') }
  } finally {
    if (stage) fs.rmSync(stage, { recursive: true, force: true })
  }
}

/** 读取成形计划 JSON（失败只写 warning，不阻断开图）。 */
function readPlanFile(filePath, warnings) {
  try {
    const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      warnings.push('成形计划不是 JSON 对象：' + path.basename(filePath))
      return null
    }
    return payload
  } catch (error) {
    warnings.push('成形计划读取失败：' + (error instanceof Error ? error.message : String(error)))
    return null
  }
}
