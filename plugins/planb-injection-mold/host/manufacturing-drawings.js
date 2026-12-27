/**
 * 加工级 2D 图纸编排：5 张 HLR 加工图（DXF/SVG/PDF/PNG）。
 *
 * 真实投影与尺寸实体都在 Python 侧完成（OCP HLRBRep + ezdxf + matplotlib），
 * 这里只负责解析输入路径、调 Python 辅助进程、校验五张图各自的产物与体积，
 * 并把结果整理成冻结契约里的结构。Python 缺失、超时或渲染失败一律返回 ok:false + 中文错误。
 */
import fs from 'node:fs'
import { needsPrecisionSheets } from './design-review.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePython, runPythonHelper } from './python.js'

const REPORT_SCHEMA = 'planb-mold/drawings-report/v1'
const DEFAULT_TIMEOUT_MS = 180000
const MAX_TIMEOUT_MS = 600000

/** 五张加工图的固定顺序与图幅，与 Python 侧 SHEET 定义一致。 */
export const MANUFACTURING_SHEETS = [
  { id: '01-模具总装图', title: '模具总装图', sheetSize: 'A1', widthMm: 841, heightMm: 594 },
  { id: '02-型腔镶件图', title: '型腔镶件加工图', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
  { id: '03-型芯镶件图', title: '型芯镶件加工图', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
  { id: '04-顶针布置图', title: '顶针布置图', sheetSize: 'A3', widthMm: 420, heightMm: 297 },
  { id: '05-冷却水路图', title: '冷却水路图', sheetSize: 'A3', widthMm: 420, heightMm: 297 },
]

const PRECISION_IDS = ['06-制品精密结构图', '07-型芯精密结构图', '08-型腔精密结构图']

const SHEET_SIZES = { A1: 594, A2: 420, A3: 297 }
const PAGE_MM = { A1: [841, 594], A2: [594, 420], A3: [420, 297] }

/** 各图幅的最小文件体积，用来识别空文件或截断产物。 */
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

function sanitiseName(value, fallback = 'mold') {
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
  return detection && detection.command ? detection.command : ''
}

function pythonModulesOf(env) {
  const detection = resolvePython({ pythonPath: env && env.pythonPath }, env && env.logger)
  return (detection && detection.modules) || {}
}

function errorText(run, payload) {
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return payload.error.trim()
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return run.error.trim()
  return '加工图计算组件没有返回结果，请稍后重试。'
}

function collectWarnings(payload, warnings) {
  for (const warning of Array.isArray(payload && payload.warnings) ? payload.warnings : []) {
    const text = String(warning || '').trim()
    if (text && !warnings.includes(text)) warnings.push(text)
  }
}

/** 读取 SVG 判断是否含脚本或外链，产物来自 Python，仍然再做一次防线校验。 */
function inspectSvg(filePath) {
  try {
    const text = fs.readFileSync(filePath, 'utf8')
    const lowered = text.toLowerCase()
    return {
      ok: lowered.includes('<svg') && lowered.includes('</svg>'),
      hasScript: lowered.includes('<script') || lowered.includes('javascript:') || lowered.includes('onload='),
      hasExternalRef: lowered.includes('xlink:href') || lowered.includes('<?xml-stylesheet'),
      bytes: Buffer.byteLength(text, 'utf8'),
    }
  } catch {
    return { ok: false, hasScript: false, hasExternalRef: false, bytes: 0 }
  }
}

function inspectPdf(filePath) {
  try {
    const buffer = fs.readFileSync(filePath)
    const header = buffer.subarray(0, 5).toString('ascii')
    return { ok: header === '%PDF-', bytes: buffer.length }
  } catch {
    return { ok: false, bytes: 0 }
  }
}

function normalizeSheet(raw, env, warnings) {
  if (!raw || typeof raw !== 'object') return null
  const sheetSize = String(raw.sheetSize || '').toUpperCase()
  const spec = MANUFACTURING_SHEETS.find((item) => item.id === String(raw.id || ''))
  const expected = PAGE_MM[sheetSize] || (spec ? PAGE_MM[spec.sheetSize] : null)
  const size = expected || [0, 0]
  const id = String(raw.id || (spec ? spec.id : 'sheet'))
  const resolveArtifact = (key) => {
    const resolved = resolvePathValue(env, raw[key])
    if (!resolved || !fileExists(resolved, MIN_BYTES[key])) {
      if (raw[key]) warnings.push('图纸 ' + id + ' 的' + ({ dxf: '二维图纸', svg: '矢量预览图', pdf: '打印版图纸', png: '图纸图片' }[key] || '图纸文件') + '缺失或大小异常')
      return null
    }
    return resolved
  }
  const dxf = resolveArtifact('dxf')
  if (!dxf) return null
  const svg = resolveArtifact('svg')
  if (svg) {
    const svgInfo = inspectSvg(svg)
    if (!svgInfo.ok) warnings.push('图纸 ' + id + ' 的矢量预览文件结构异常')
    if (svgInfo.hasScript) warnings.push('图纸 ' + id + ' 的矢量预览文件含有可执行内容，已标记为不合规')
    if (svgInfo.hasExternalRef) warnings.push('图纸 ' + id + ' 的矢量预览文件含外部引用')
  }
  const pdf = resolveArtifact('pdf')
  if (pdf && !inspectPdf(pdf).ok) warnings.push('图纸 ' + id + ' 的打印版文件校验未通过')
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
 * 生成 5 张 HLR 加工图：总装（A1）、型腔/型芯镶件（A2）、顶针布置与冷却水路（A3）。
 * 失败一律返回 { ok:false, error, warnings }，不抛异常。
 */
async function renderSheets(env) {
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  if (!options.design || typeof options.design !== 'object') {
    return { ok: false, sheets: [], report: null, warnings, error: '缺少模具设计方案，无法生成加工图。' }
  }
  const outDir = resolvePathValue(options, options.outDir)
  if (!outDir) {
    return { ok: false, sheets: [], report: null, warnings, error: '缺少加工图输出目录。' }
  }
  if (!ensureDirectory(outDir)) {
    return { ok: false, sheets: [], report: null, warnings, error: '无法创建加工图输出目录：' + outDir }
  }
  const pluginDir = pluginRootOf(options)
  const helperPath = path.join(pluginDir, 'host', 'python', 'mold_drawings_l3.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, sheets: [], report: null, warnings, error: '找不到加工图计算组件，请检查插件安装是否完整。' }
  }
  const python = pythonCommandOf(options)
  if (!python) {
    return {
      ok: false,
      sheets: [],
      report: null,
      warnings,
      error: '缺少加工图计算环境，请在插件设置中检查计算环境配置，或安装所需组件后重试。',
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
      error: '缺少加工图所需的图形与制图组件，无法生成投影图纸；请安装后重试。',
    }
  }
  // 缺 matplotlib 时仍然产出 DXF/SVG，PDF/PNG 降级不生成并写警告
  const formats = modules.matplotlib ? ['dxf', 'svg', 'pdf', 'png'] : ['dxf', 'svg']
  if (!modules.matplotlib) {
    warnings.push('缺少打印版生成组件，只生成二维图纸与矢量预览图，打印版不生成')
  }
  const timeoutMs = clampNumber(options.timeoutMs, needsPrecisionSheets(options.analysis, options.design) ? 420000 : 30000,
    MAX_TIMEOUT_MS, DEFAULT_TIMEOUT_MS)
  const machiningPlanPath = resolvePathValue(options, options.machiningPlanPath)
  const partsDir = resolvePathValue(options, options.partsDir)
  const assemblyStepPath = resolvePathValue(options, options.assemblyStepPath)
  if (!machiningPlanPath) {
    warnings.push('没有可用的加工计划，图纸几何按设计参数推导（装配级数据不完整）')
  }
  if (!partsDir) {
    warnings.push('没有可用的逐件三维模型目录，图纸将用设计尺寸合成板件与镶件轮廓')
  }
  const request = {
    precisionSheets: needsPrecisionSheets(options.analysis, options.design),
    name: sanitiseName(options.name || (options.design.product && options.design.product.name) || 'mold'),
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
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始生成模具加工图', {
      outDir,
      plan: Boolean(machiningPlanPath),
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
    return { ok: false, sheets: [], report: null, warnings, error: '加工图生成失败：' + detail }
  }
  collectWarnings(payload, warnings)
  const rawSheets = Array.isArray(payload.sheets) ? payload.sheets : []
  const sheets = []
  for (const raw of rawSheets) {
    const sheet = normalizeSheet(raw, options, warnings)
    if (sheet) sheets.push(sheet)
  }
  if (!sheets.length) {
    return {
      ok: false,
      sheets: [],
      report: null,
      warnings,
      error: '加工图产物校验失败：' + (warnings.slice(-3).join('；') || '五张图都没有有效的图纸文件'),
    }
  }
  const presentIds = new Set(sheets.map((sheet) => sheet.id))
  for (const spec of MANUFACTURING_SHEETS) {
    if (!presentIds.has(spec.id)) warnings.push('缺少图幅 ' + spec.id + '（' + spec.title + '）')
  }
  if (sheets.length < MANUFACTURING_SHEETS.length) {
    warnings.push('只生成了 ' + sheets.length + ' / ' + MANUFACTURING_SHEETS.length + ' 张加工图')
  }
  const expectedIds = MANUFACTURING_SHEETS.map(spec => spec.id)
  if (request.precisionSheets) expectedIds.push(...PRECISION_IDS)
  if (expectedIds.some(id => !presentIds.has(id)) || sheets.length !== expectedIds.length ||
      sheets.some((sheet) => !sheet.svg || !sheet.dxf)) {
    return { ok: false, sheets: [], report: null, warnings, error: '加工图缺页或缺少图纸文件，请检查几何与绘图环境。' }
  }
  const totalDims = sheets.reduce((sum, sheet) => sum + sheet.dimCount, 0)
  if (totalDims < 20) warnings.push('全模尺寸标注只有 ' + totalDims + ' 处（要求 ≥ 20）')
  for (const sheet of sheets) {
    if (sheet.dimCount < 4) warnings.push('图纸 ' + sheet.id + ' 的尺寸标注只有 ' + sheet.dimCount + ' 处（要求 ≥ 4）')
  }
  let report = buildFallbackReport(sheets, warnings)
  if (payload.report && typeof payload.report === 'object' && !Array.isArray(payload.report)) {
    report = payload.report
    if (!report.schema) report.schema = REPORT_SCHEMA
    if (!Array.isArray(report.warnings)) report.warnings = warnings.slice()
  }
  const elapsedMs = Date.now() - started
  if (elapsedMs > DEFAULT_TIMEOUT_MS) warnings.push('加工图耗时 ' + Math.round(elapsedMs / 1000) + ' 秒，超过 180 秒建议时长')
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('模具加工图完成', {
      sheets: sheets.length,
      dims: totalDims,
      elapsedMs,
    })
  }
  return { ok: true, sheets, report, warnings, error: null }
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
      for (const format of ['dxf', 'svg', 'pdf', 'png']) {
        const source = sheet[format]
        const file = path.join(target, sheet.id + '.' + format)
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
