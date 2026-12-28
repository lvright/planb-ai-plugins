/**
 * planb-hardware-mold 宿主入口。
 *
 * 八个工具共用一条链路：板件分析 → 冲压/成形工艺判定 → 模具设计 → 制造工艺 → 报价
 * → 2D 模具图纸 → 3D 装配 → 仿真桥接 → 报告 → .hmold 交互方案。所有产物写入当前会话工作区的
 * hardware-mold/<name>/，不写宿主目录。
 *
 * 口径：设计、工艺与报价都是参数化估算；工具结果里必须保留 warnings、
 * assumptions 与边界，禁止把估算包装成厂商报价或已审签图纸。
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import nodePath from 'node:path'
import * as catalog from './catalog.js'
import { loadVendorCatalog, enrichStandardParts, summarizeVendorCatalog } from './vendor-catalog.js'
import { analyzeInput } from './analyze.js'
import { DEFAULT_OPTIONS, SHEET_MATERIAL_IDS, buildScheme, normalizeOptions } from './scheme.js'
import { buildProcess } from './process.js'
import { buildCost, buildQuote } from './cost.js'
import { equipmentChecks, machineLimits } from './design-review.js'
import { buildReport } from './report.js'
import { buildDrawings } from './drawing.js'
import { MAX_PREVIEW_BYTES, buildPreview, compactDrawing, quantizeMesh } from './preview.js'
import { buildPreviewMeshes } from './meshes.js'
import { build3dAssembly, renderDrawingsPdf } from './exporters.js'
import { buildManufacturingDrawings } from './manufacturing-drawings.js'
import { validateDetail } from './detail-check.js'
import { resolvePython, runPythonHelper } from './python.js'
import { evaluateProcessFit, formatProcessFitText, formatRefusal } from './process-fit.js'
import { HARDWARE_TOOL_DEFINITIONS, REFERENCE } from './tool-definitions.js'
import { businessText, businessError, thicknessSourceLabel, flatPatternModeLabel } from './wording.js'

const DEFAULT_SUBDIR = 'hardware-mold'
const REPORT_SCHEMA = 'planb-hardware-mold/report/v1'
const PLUGIN_VERSION = '0.3.1'
const DEFAULT_TIMEOUT_SECONDS = 600
const MAX_NAME_LENGTH = 64
const SCENE_FILE_NAME = '五金模具方案.hmold'
const FORMAT_LABELS = {
  dxf: '二维图纸', svg: '矢量图', pdf: '打印版', png: '图片',
  step: '三维模型', stl: '三维模型', csv: '表格', md: '文档', html: '报告', hmold: '交互方案',
}
const PRECISION_LABELS = { standard: '标准级', precision: '精密级', high: '高精密级' }

function formatLabel(format) {
  return FORMAT_LABELS[String(format || '').toLowerCase()] || '交付文件'
}

const BOUNDARIES = [
  '只覆盖冷冲压模：冲裁、冲孔、折弯（单工序模 / 复合模 / 连续模）；深拉深、成形、翻边、精冲、热冲压、压铸与锻造模不在范围内。',
  '排样、冲裁间隙、冲裁/卸料/折弯力、模架与模板结构是规则化工程估算，没有冲压仿真、回弹补偿、成形极限与模具强度/疲劳分析。',
  '二维图纸是参数化示意/加工参考图，图框、标题栏、明细表与尺寸可读，但不是经审签的正式模具图，不能直接下发加工。',
  '三维装配是几何示意或加工级几何，不含螺纹、公差配合、热处理变形与实际装配顺序；布尔失败会降级为盒体示意并写警告。',
  '报价是参数化估算（板材/标准件/工时/费率参考区间），不是厂商报价单，实际价格随地区、供应商、精度与交期波动。',
  '没有试模数据、冲压仿真、回弹补偿、模具寿命与安全校核；量产可行性与安全结论必须由用户/模具厂复核。',
  '加工级几何只做到板件开孔/开框、冲头与凹模实体、导向/弹簧/紧固件、加工图纸与干涉检查；回弹补偿、成形仿真、CAM 刀路与 GD&T 公差分配需外部专业软件，未实现。',
  '五金模具（冲压/钣金）与注塑模具是两套独立方案；本方案不生成注塑方案，也不处理塑料、橡胶、铸锻件与深拉深件。',
]

function pluginLogger(ctx) {
  return ctx && ctx.logger ? ctx.logger : { info: console.info, warn: console.warn, error: console.error }
}

function nowMs() {
  return Date.now()
}

function errorMessage(error) {
  return error && error.message ? error.message : String(error)
}

function fail(error, started) {
  return {
    ok: false,
    output: '',
    error: businessError(errorMessage(error), '五金模具方案处理未完成，请检查输入后重试。'),
    durationMs: Math.max(0, nowMs() - started),
  }
}

function resolveWorkspace(runCtx) {
  const fromContext = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (!fromContext) throw new Error('缺少会话工作区：五金模具方案必须写入工作区。')
  return nodePath.resolve(fromContext)
}

function isInside(root, target) {
  const relative = nodePath.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !nodePath.isAbsolute(relative))
}

function requireWrite(runCtx) {
  if (runCtx && runCtx.permission === 'readonly') {
    throw new Error('当前是只读权限模式：五金模具方案需要写工作区，请切换到可写权限后重试。')
  }
}

function safeName(input, fallback) {
  const value = String(input || fallback || '五金模具方案')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_NAME_LENGTH)
  return value || '五金模具方案'
}

function fileStem(file) {
  return nodePath.basename(String(file || ''), nodePath.extname(String(file || ''))) || '五金模具方案'
}

function toRel(workspace, file) {
  return nodePath.relative(workspace, file).split(nodePath.sep).join('/')
}

function resolveWorkspacePath(workspace, value, label) {
  const raw = String(value || '').trim()
  if (!raw) throw new Error('缺少' + label + '路径。')
  const target = nodePath.isAbsolute(raw) ? nodePath.resolve(raw) : nodePath.resolve(workspace, raw)
  if (!isInside(workspace, target)) throw new Error(label + '路径越出当前工作区，已拒绝读取。')
  return target
}

function outputSubdir(settings) {
  const raw = settings && typeof settings.outputSubdir === 'string' ? settings.outputSubdir.trim() : ''
  const cleaned = raw.replace(/^[./\\]+/, '').replace(/[./\\]+$/, '')
  if (!cleaned || cleaned.split(/[\\/]/).some((part) => part === '..')) return DEFAULT_SUBDIR
  return cleaned
}

function timeoutMs(settings) {
  const amount = Number(settings && settings.timeoutSeconds)
  const seconds = Number.isFinite(amount) && amount >= 60 ? amount : DEFAULT_TIMEOUT_SECONDS
  return seconds * 1000
}

/** 加工级装配/HLR 出图比示意图慢得多，单独给更长预算，但不超过 15 分钟。 */
function detailTimeoutMs(settings, kind) {
  const base = timeoutMs(settings)
  if (kind === 'assembly') return Math.max(base, 480000)
  if (kind === 'drawings') return Math.max(base, 360000)
  return base
}

function effectiveDetail(options, settings) {
  const requested = options && typeof options.detail === 'string' ? options.detail : ''
  if (requested === 'machining' || requested === 'schematic') return requested
  const configured = settings && typeof settings.detailLevel === 'string' ? settings.detailLevel : ''
  if (configured === 'machining' || configured === 'schematic') return configured
  return 'machining'
}

function resolveSheetPath(workspace, folder, value) {
  if (typeof value !== 'string' || value.trim() === '') return ''
  const raw = value.trim()
  if (raw.startsWith('<')) return ''
  if (nodePath.isAbsolute(raw)) return fs.existsSync(raw) ? raw : ''
  for (const base of [folder, workspace]) {
    const candidate = nodePath.resolve(base, raw)
    if (fs.existsSync(candidate)) return candidate
  }
  return ''
}

/** 加工图 Python 返回的路径可能是绝对/相对/内容，统一成相对工作区的文件路径。 */
function l3SheetsToMeta(workspace, folder, sheets) {
  const meta = []
  for (const sheet of Array.isArray(sheets) ? sheets : []) {
    if (!sheet || typeof sheet !== 'object') continue
    const dxf = resolveSheetPath(workspace, folder, sheet.dxf)
    const svg = resolveSheetPath(workspace, folder, sheet.svg)
    const pdf = resolveSheetPath(workspace, folder, sheet.pdf)
    const png = resolveSheetPath(workspace, folder, sheet.png)
    meta.push({
      id: String(sheet.id || sheet.fileBase || ''),
      fileBase: String(sheet.fileBase || sheet.id || ''),
      title: String(sheet.title || ''),
      sheetSize: String(sheet.sheetSize || ''),
      widthMm: Number(sheet.widthMm) || 0,
      heightMm: Number(sheet.heightMm) || 0,
      dxf: dxf ? toRel(workspace, dxf) : '',
      svg: svg ? toRel(workspace, svg) : '',
      pdf: pdf ? toRel(workspace, pdf) : '',
      png: png ? toRel(workspace, png) : '',
      dimCount: Number(sheet.dimCount) || 0,
      entityCount: Number(sheet.entityCount) || 0,
    })
  }
  return meta
}

function drawingFileAbs(workspace, folder, relative) {
  if (typeof relative !== 'string' || relative.trim() === '') return ''
  const existing = resolveSheetPath(workspace, folder, relative)
  if (existing) return existing
  return nodePath.isAbsolute(relative) ? relative : nodePath.resolve(folder, relative)
}

function readPreviewDrawings(workspace, folder, drawingMeta) {
  const drawings = []
  for (const sheet of Array.isArray(drawingMeta) ? drawingMeta : []) {
    const file = resolveSheetPath(workspace, folder, sheet.svg)
    if (!file) continue
    let svg = ''
    try {
      svg = fs.readFileSync(file, 'utf8')
    } catch {
      svg = ''
    }
    if (!svg.trim()) continue
    drawings.push({
      id: sheet.id,
      title: sheet.title,
      sheetSize: sheet.sheetSize,
      widthMm: sheet.widthMm,
      heightMm: sheet.heightMm,
      svg,
    })
  }
  return drawings
}

/** 加工级装配报告 → 预览用扁平摘要；字段缺失时给 0/空数组，不把 undefined 漏给前端。 */
function summarizeManufacturing(assemblyReport, drawingsReport) {
  if (!assemblyReport || typeof assemblyReport !== 'object') return null
  const machining = assemblyReport.machining && typeof assemblyReport.machining === 'object' ? assemblyReport.machining : {}
  const interference = assemblyReport.interference && typeof assemblyReport.interference === 'object' ? assemblyReport.interference : {}
  const expectedContacts = Array.isArray(interference.expectedContacts) ? interference.expectedContacts : []
  const unexpectedPairs = Array.isArray(interference.unexpected) ? interference.unexpected : []
  const pendingPairs = Array.isArray(interference.needsReview) ? interference.needsReview : []
  const degraded = Boolean(assemblyReport.degraded || assemblyReport.motion?.status === 'fail' || unexpectedPairs.length || pendingPairs.length || !interference.checkedPairs)
  const plateFeatures = machining.plateFeatures && typeof machining.plateFeatures === 'object' ? machining.plateFeatures : {}
  let holes = 0
  for (const plate of Object.values(plateFeatures)) {
    if (!plate || typeof plate !== 'object') continue
    holes += Number(plate.holes) || 0
  }
  const summaryValue = interference.summary
  const summaryText = typeof summaryValue === 'string'
    ? summaryValue
    : (summaryValue && typeof summaryValue === 'object'
      ? '非预期 ' + unexpectedPairs.length + ' 对 / 待复核 ' + pendingPairs.length + ' 对 / 应配合 ' + expectedContacts.length + ' 对'
      : '')
  return {
    motion: assemblyReport.motion || null,
    partsCount: Number(assemblyReport.partsCount) || 0,
    solidCount: Number(assemblyReport.solidCount) || 0,
    plateCount: Number(assemblyReport.plateCount) || (Array.isArray(assemblyReport.plates) ? assemblyReport.plates.length : 0),
    holes: Number(machining.holes) || holes,
    punches: Number(machining.punches) || 0,
    interferencePairs: Number(interference.checkedPairs) || 0,
    unexpectedInterference: unexpectedPairs.length,
    pendingInterference: pendingPairs.length,
    degraded,
    expectedContacts: expectedContacts.length,
    interference: {
      degraded,
      needsReview: pendingPairs,
      checkedPairs: Number(interference.checkedPairs) || 0,
      expectedContacts,
      unexpected: unexpectedPairs,
      summary: summaryValue && typeof summaryValue === 'object' ? summaryValue : null,
      criterion: (summaryValue && typeof summaryValue === 'object' && summaryValue.criterion) || '',
    },
    timings: {
      assembly: assemblyReport.timings && typeof assemblyReport.timings === 'object' ? assemblyReport.timings : null,
      drawings: drawingsReport && drawingsReport.timings && typeof drawingsReport.timings === 'object' ? drawingsReport.timings : null,
    },
    drawings: drawingsReport && drawingsReport.totals && typeof drawingsReport.totals === 'object' ? { totals: drawingsReport.totals } : undefined,
    summary: summaryText,
  }
}

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function readJsonFile(file, label) {
  let text = ''
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch (error) {
    throw new Error('读取' + label + '失败，请确认文件完整且可访问后重试。')
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(label + '内容格式不正确，请重新生成或确认文件完整。')
  }
}

function writeJsonFile(file, value) {
  mkdirp(nodePath.dirname(file))
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8')
}

function writeTextFile(file, text) {
  mkdirp(nodePath.dirname(file))
  fs.writeFileSync(file, String(text == null ? '' : text), 'utf8')
}

function deliverableOf(workspace, file, description) {
  try {
    const stat = fs.statSync(file)
    return {
      id: 'hardware-mold-' + crypto.createHash('sha1').update(String(file) + stat.size + stat.mtimeMs).digest('hex').slice(0, 12),
      name: nodePath.basename(file),
      path: file,
      kind: 'other',
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

function formatNumber(value, digits = 1) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')
}

function formatMoney(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  const rounded = Math.round(number)
  return '¥' + String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function prepareFolder(folder, overwrite) {
  if (fs.existsSync(folder)) {
    if (overwrite) {
      fs.rmSync(folder, { recursive: true, force: true })
    } else {
      return
    }
  }
  mkdirp(folder)
}

function ensureSchemeNotGenerated(folder, name, overwrite) {
  const reportPath = nodePath.join(folder, 'report.json')
  const scenePath = scenePathOf(folder)
  if (!overwrite && (fs.existsSync(reportPath) || fs.existsSync(scenePath))) {
    throw new Error('方案目录已存在：' + nodePath.basename(folder) + '；需要重新生成请选择覆盖，或换一个方案名。')
  }
}

/** 分析结果写盘时把绝对路径改成工作区相对路径，报告里不泄露本机绝对路径。 */
function analysisForReport(analysis, workspace) {
  const clone = JSON.parse(JSON.stringify(analysis || {}))
  for (const key of ['productMeshPath', 'productStepPath']) {
    const value = clone[key]
    if (typeof value === 'string' && value.trim() !== '') {
      clone[key] = isInside(workspace, nodePath.resolve(value)) ? toRel(workspace, nodePath.resolve(value)) : null
    }
  }
  return clone
}

function resolveStoredPath(workspace, baseDir, value) {
  if (typeof value !== 'string' || value.trim() === '') return null
  const raw = value.trim()
  const candidates = nodePath.isAbsolute(raw)
    ? [nodePath.resolve(raw)]
    : [nodePath.resolve(workspace, raw), nodePath.resolve(baseDir, raw)]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate
  }
  return null
}

function analysisWithAbsolutePaths(analysis, workspace, baseDir) {
  const clone = JSON.parse(JSON.stringify(analysis || {}))
  clone.productMeshPath = resolveStoredPath(workspace, baseDir, clone.productMeshPath)
  clone.productStepPath = resolveStoredPath(workspace, baseDir, clone.productStepPath)
  return clone
}

function dedupeRisks(risks) {
  const seen = new Set()
  const out = []
  for (const risk of Array.isArray(risks) ? risks : []) {
    if (!risk || typeof risk !== 'object') continue
    const key = String(risk.severity) + '|' + String(risk.code) + '|' + String(risk.title)
    if (seen.has(key)) continue
    seen.add(key)
    out.push({
      severity: ['high', 'medium', 'low'].includes(risk.severity) ? risk.severity : 'medium',
      code: String(risk.code || 'risk'),
      title: String(risk.title || '风险'),
      detail: String(risk.detail || ''),
      suggestion: String(risk.suggestion || ''),
    })
  }
  const order = { high: 0, medium: 1, low: 2 }
  out.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9))
  return out
}

function interferenceLine(summary) {
  if (!summary.interferencePairs) return '· 干涉检查未完成，请复核装配结果'
  return '· 干涉检查：' + summary.interferencePairs + ' 对，非预期 ' + summary.unexpectedInterference
    + ' 对，待复核 ' + summary.pendingInterference + ' 对' + (summary.degraded ? '（装配结果需复核）' : '')
}

function markingSummary(assembly) {
  const marking = assembly?.marking
  if (!marking) return []
  const mark = marking.marks?.[0]
  if (!mark) return ['· 无合适的外露侧面，整套模具未刻字。']
  return ['· 仅在' + mark.name + '外侧刻一处「' + mark.text + '」，字高 ' + mark.heightMm + ' mm，深 ' + mark.depthMm + ' mm。']
}

function geometryReview(assembly, design) {
  const messages = equipmentChecks(design, assembly)
    .filter(row => row.status === 'fail')
    .map(row => row.label + '不满足，' + row.detail + '。禁止按当前方案装机。')
  if (!assembly) return messages
  for (const check of assembly.motion?.checks || []) {
    if (check.status === 'fail') messages.push(check.label + '未通过，' + check.detail + ' 禁止按当前方案开模。')
  }
  if (assembly.detail === 'forming') messages.push('拉深装配为假设方案，板厚、成形与回弹须复核')
  if (assembly.cuttingEdges?.requiresReview) {
    messages.push('冲裁几何为单工位对置复合结构，需核对固定、顶件和排废，连续模及折弯工位未建模')
  }
  if (!assembly.stepVerification?.valid) messages.push('三维装配模型未通过回读校核')
  if (!assembly.interference?.checkedPairs) messages.push('干涉检查未完成，请复核装配结果')
  const unexpected = assembly.interference?.unexpected?.length || 0
  if (unexpected) messages.push('存在 ' + unexpected + ' 对非预期干涉')
  const pending = assembly.interference?.needsReview?.length || 0
  if (pending) messages.push('有 ' + pending + ' 对距离或干涉待复核')
  if (Object.keys(assembly.stepVerification?.multiSolidComponents || {}).length) messages.push('有多实体零件待复核')
  if (!assembly.guideFits?.length || assembly.guideFits.some((fit) => fit.needsReview)) {
    messages.push('导向副极限尺寸未全部验证')
  }
  return messages
}

function pushWarning(list, value) {
  const text = businessText(String(value || '').trim())
  if (text !== '' && !list.includes(text)) list.push(text)
}

function optionsFromArgs(args) {
  const flat = {}
  for (const key of Object.keys(DEFAULT_OPTIONS)) {
    if (args && args[key] !== undefined) flat[key] = args[key]
  }
  return flat
}

function inputReportMarkdown(analysis, warnings) {
  const product = (analysis && analysis.product) || {}
  const lines = [
    '# 板件分析报告 · ' + String((analysis && analysis.source && analysis.source.name) || '板件'),
    '',
    '- 来源：' + String((analysis && analysis.source && analysis.source.file) || ''),
    '- 输入类型：' + (((analysis && analysis.source && analysis.source.base) === '3d') ? '三维模型' : '二维图纸'),
    '- 外形：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.z) + ' mm',
    '- 板厚：' + formatNumber(product.thicknessMm, 2) + ' mm（来源：' + thicknessSourceLabel(product.thicknessSource) + '）',
    '- 展开：' + formatNumber(product.blankLengthMm) + ' × ' + formatNumber(product.blankWidthMm) + ' mm（' + flatPatternModeLabel(product.flatPattern && product.flatPattern.mode) + '）；面积 / 周长 ' + formatNumber(Number(product.flatAreaMm2) / 100, 1) + ' cm² / ' + formatNumber(product.flatPerimeterMm, 0) + ' mm',
    '- 体积 / 重量：' + formatNumber(Number(product.volumeMm3) / 1000, 2) + ' cm³ / ' + formatNumber(product.weightG, 1) + ' g',
    '- 开口：' + ((product.openings && product.openings.length) || 0) + ' 个（圆孔 ' + ((product.holes && product.holes.length) || 0) + ' / 异形 ' + Math.max(0, ((product.openings && product.openings.length) || 0) - ((product.holes && product.holes.length) || 0)) + '）；折弯：' + ((product.bends && product.bends.length) || 0) + ' 处',
    '',
    '## DFM 风险',
    '',
  ]
  const risks = Array.isArray(analysis && analysis.risks) ? analysis.risks : []
  if (risks.length === 0) lines.push('- 未发现高置信度 DFM 风险（不代表可以直接开模，仍需人工评审）。')
  for (const risk of risks) {
    const severityText = { high: '高', medium: '中', low: '低' }[String(risk.severity || 'medium')] || '中'
    lines.push('- [' + severityText + '] ' + String(risk.title || '') + '：' + String(risk.detail || '') + (risk.suggestion ? '；建议：' + risk.suggestion : ''))
  }
  const processFit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  if (processFit) {
    lines.push('', '## 工艺可行性', '')
    const verdictText = processFit.verdict === 'not-recommended' ? '不建议用冷冲压模' : (processFit.verdict === 'conditional' ? '有条件通过' : '常规适合')
    lines.push('- 判定：' + verdictText + '（' + String(processFit.summary || '') + '）')
    lines.push('- 材料：' + String(processFit.materialDisplay || processFit.material || '未提供') + '；产品类型：' + String(processFit.productTypeLabel || processFit.productType || '自动'))
    for (const item of Array.isArray(processFit.blockers) ? processFit.blockers : []) lines.push('- [硬性限制] ' + String(item.title || '') + '：' + String(item.detail || ''))
    for (const item of Array.isArray(processFit.cautions) ? processFit.cautions : []) lines.push('- [' + String(item.severity || 'medium') + '] ' + String(item.title || '') + '：' + String(item.detail || ''))
    const alternatives = Array.isArray(processFit.alternatives) ? processFit.alternatives : []
    if (alternatives.length > 0) lines.push('- 替代工艺建议：' + alternatives.join('；'))
  }
  lines.push('', '## 假设与警告', '')
  const allWarnings = [...(warnings || []), ...((analysis && analysis.source && analysis.source.warnings) || [])]
    .map((item) => businessText(item))
  if (allWarnings.length === 0) lines.push('- 无')
  for (const warning of allWarnings) lines.push('- ' + String(warning))
  return lines.join('\n') + '\n'
}

function analysisSummaryText(analysis, warnings, folderRel) {
  const product = (analysis && analysis.product) || {}
  const fit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  const lines = [
    '板件分析完成：' + folderRel,
    '· 外形：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' mm，板厚 ' + formatNumber(product.thicknessMm, 2) + ' mm（' + thicknessSourceLabel(product.thicknessSource) + '）',
    '· 材料：' + String(product.materialHint || '未指定') + '；展开面积 ' + formatNumber(Number(product.flatAreaMm2) / 100, 1) + ' cm²；重量 ' + formatNumber(product.weightG, 1) + ' g',
    '· 孔：' + ((product.holes && product.holes.length) || 0) + ' 个；折弯：' + ((product.bends && product.bends.length) || 0) + ' 处',
    '· DFM 风险：' + ((analysis && analysis.risks && analysis.risks.length) || 0) + ' 项',
  ]
  if (fit) {
    const verdictText = fit.verdict === 'not-recommended' ? '不建议用冷冲压模（后续不会再生成方案）' : (fit.verdict === 'conditional' ? '有条件通过（' + ((fit.cautions && fit.cautions.length) || 0) + ' 项注意）' : '常规适合')
    lines.push('· 工艺可行性：' + verdictText)
    if (fit.verdict === 'not-recommended') {
      lines.push('', formatProcessFitText(fit))
      lines.push('', '后续生成方案会拒绝输出模具方案（未生成任何模具文件）；请按上面的替代工艺与用户确认。')
      return lines.join('\n')
    }
  }
  if (warnings && warnings.length) lines.push('· 警告：' + warnings.slice(0, 3).map((item) => businessText(item)).join('；'))
  lines.push('', '下一步：确认板材、板厚、订单量、精度与地区后生成模具方案。')
  return lines.join('\n')
}

function writeDrawingsToDisk(folder, sheets, warnings) {
  const meta = []
  const drawingsDir = nodePath.join(folder, 'drawings')
  for (const sheet of Array.isArray(sheets) ? sheets : []) {
    const baseName = String(sheet.fileBase || sheet.id || 'drawing')
    const base = nodePath.join(drawingsDir, baseName)
    let wrote = false
    try {
      if (typeof sheet.dxf === 'string' && sheet.dxf.trim() !== '') {
        mkdirp(drawingsDir)
        fs.writeFileSync(base + '.dxf', sheet.dxf, 'utf8')
        wrote = true
      }
      if (typeof sheet.svg === 'string' && sheet.svg.trim() !== '') {
        mkdirp(drawingsDir)
        fs.writeFileSync(base + '.svg', sheet.svg, 'utf8')
        wrote = true
      }
    } catch (error) {
      pushWarning(warnings, '图纸写入失败：' + errorMessage(error))
      continue
    }
    if (!wrote) continue
    meta.push({
      id: String(sheet.id || baseName),
      fileBase: baseName,
      title: String(sheet.title || ''),
      sheetSize: String(sheet.sheetSize || ''),
      widthMm: Number(sheet.widthMm) || 0,
      heightMm: Number(sheet.heightMm) || 0,
      dxf: sheet.dxf ? 'drawings/' + baseName + '.dxf' : '',
      svg: sheet.svg ? 'drawings/' + baseName + '.svg' : '',
      dimCount: Number(sheet.dimCount) || 0,
      entityCount: Number(sheet.entityCount) || 0,
    })
  }
  return meta
}

function quantizeParts(parts) {
  const out = []
  for (const part of Array.isArray(parts) ? parts : []) {
    if (!part) continue
    const mesh = quantizeMesh(part.mesh)
    if (!mesh) continue
    out.push({
      id: String(part.id || ''),
      name: String(part.name || part.id || '零件'),
      role: String(part.role || ''),
      motionGroup: part.motionGroup || '',
      category: String(part.category || 'other'),
      color: /^#[0-9a-fA-F]{6}$/.test(String(part.color || '')) ? part.color : '#7f8c9b',
      visible: part.visible !== false,
      opacity: Number.isFinite(Number(part.opacity)) ? Math.max(0.05, Math.min(1, Number(part.opacity))) : 1,
      explode: {
        xMm: Number((part.explode && part.explode.xMm) || 0),
        yMm: Number((part.explode && part.explode.yMm) || 0),
        zMm: Number((part.explode && part.explode.zMm) || 0),
      },
      mesh,
    })
  }
  return out
}

function artifactList(workspace, entries, options = {}) {
  const requireExisting = options.requireExisting !== false
  const out = []
  const seen = new Set()
  for (const entry of entries) {
    if (!entry || !entry.path) continue
    if (requireExisting && !fs.existsSync(entry.path)) continue
    const relative = toRel(workspace, entry.path)
    if (seen.has(relative)) continue
    seen.add(relative)
    out.push({
      id: String(entry.id || relative),
      label: String(entry.label || nodePath.basename(entry.path)),
      path: relative,
      format: String(entry.format || nodePath.extname(entry.path).replace('.', '').toLowerCase()),
    })
  }
  return out
}

function scenePathOf(folder, name) {
  return nodePath.join(folder, SCENE_FILE_NAME)
}

function loadReport(workspace, value) {
  const target = resolveWorkspacePath(workspace, value, '方案文件')
  if (!fs.existsSync(target)) throw new Error('方案文件不存在：' + toRel(workspace, target))
  const extension = nodePath.extname(target).toLowerCase()
  const folder = nodePath.dirname(target)
  let reportPath = ''
  let name = ''
  if (extension === '.hmold') {
    reportPath = nodePath.join(folder, 'report.json')
    if (!fs.existsSync(reportPath)) {
      throw new Error('方案文件缺少配套的方案报告（可能被移动过）；请重新生成方案。')
    }
  } else if (nodePath.basename(target).toLowerCase() === 'report.json') {
    reportPath = target
    name = nodePath.basename(folder) || '五金模具方案'
  } else {
    throw new Error('只接受五金模具交互方案文件（.hmold）：' + toRel(workspace, target))
  }
  const report = readJsonFile(reportPath, '方案报告')
  if (!report || report.schema !== REPORT_SCHEMA) {
    throw new Error('不是有效的五金模具方案报告，请重新生成方案：' + toRel(workspace, reportPath))
  }
  return { report, reportPath, folder, name: safeName(report.name || name || nodePath.basename(folder)) }
}

function sceneSummaryPatch(scene, patch) {
  if (!scene || typeof scene !== 'object') return scene
  if (patch.parts) scene.parts = patch.parts
  if (patch.drawings) scene.drawings = patch.drawings
  if (patch.cost) scene.cost = patch.cost
  if (patch.process) scene.process = patch.process
  if (patch.artifacts) scene.artifacts = patch.artifacts
  if (patch.manufacturing !== undefined) scene.manufacturing = patch.manufacturing
  if (patch.warnings) {
    scene.warnings = Array.isArray(scene.warnings) ? scene.warnings : []
    for (const warning of patch.warnings) pushWarning(scene.warnings, warning)
  }
  if (patch.summary && scene.summary) scene.summary = { ...scene.summary, ...patch.summary }
  return scene
}

function writeScene(folder, name, scene, warnings) {
  const file = scenePathOf(folder, name)
  const drawings = (scene.drawings || []).map((sheet) => ({ ...sheet, svg: compactDrawing(sheet.svg) }))
  const text = JSON.stringify({ ...scene, drawings }) + '\n'
  const bytes = Buffer.byteLength(text, 'utf8')
  fs.writeFileSync(file, text, 'utf8')
  if (bytes > MAX_PREVIEW_BYTES) {
    pushWarning(warnings, '交互方案文件超过 2 MB（' + Math.round(bytes / 1024) + ' KB），右侧预览可能无法打开；可减少预览网格或重新生成。')
  }
  return { file, bytes }
}

async function analyzeProduct(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const inputPath = resolveWorkspacePath(workspace, args.path, '板件图纸')
    if (!fs.existsSync(inputPath)) throw new Error('找不到板件图纸：' + toRel(workspace, inputPath))
    const name = safeName(args.name || fileStem(inputPath), '板件')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    prepareFolder(folder, false)
    const python = resolvePython(settings, logger)
    const result = await analyzeInput(
      { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, productType: args.productType, quantity: args.quantity, componentName: args.componentName, name },
      { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
    )
    if (!result || result.ok !== true) throw new Error((result && result.error) || '板件分析未完成，请检查图纸内容后重试。')
    const analysis = result.analysis
    const resultWarnings = (result.warnings || []).map((item) => businessText(item))
    const fit = evaluateProcessFit({
      analysis,
      options: { material: args.material, quantity: args.quantity, precision: args.precision, thicknessMm: args.thicknessMm },
      rawMaterial: args.material,
      productType: args.productType,
      quantity: args.quantity,
      name: analysis && analysis.source ? analysis.source.name : name,
      warnings: resultWarnings,
    })
    analysis.processFit = fit
    const inputDir = nodePath.join(folder, 'input')
    mkdirp(inputDir)
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    writeTextFile(nodePath.join(inputDir, '板件分析报告.md'), inputReportMarkdown(analysis, resultWarnings))
    const deliverables = []
    const reportFile = nodePath.join(inputDir, '板件分析报告.md')
    const deliverable = deliverableOf(workspace, reportFile, '板件分析报告')
    if (deliverable) deliverables.push(deliverable)
    return {
      ok: true,
      output: analysisSummaryText(analysis, [...resultWarnings, ...((analysis.source && analysis.source.warnings) || []).map((item) => businessText(item))], toRel(workspace, folder)),
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    return fail(error, started)
  }
}

async function generateScheme(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const subdir = outputSubdir(settings)
    const overwrite = args.overwrite === true
    const warnings = []
    let folderExistedBefore = true
    let folder = ''
    let name = ''
    let analysis = null
    if (args.analysis) {
      const analysisPath = resolveWorkspacePath(workspace, args.analysis, '分析结果')
      if (!fs.existsSync(analysisPath)) throw new Error('找不到分析结果：' + toRel(workspace, analysisPath))
      analysis = analysisWithAbsolutePaths(readJsonFile(analysisPath, '分析结果'), workspace, nodePath.dirname(analysisPath))
      folder = nodePath.dirname(nodePath.dirname(analysisPath))
      if (nodePath.basename(folder) === 'input') folder = nodePath.dirname(folder)
      const folderName = nodePath.basename(folder)
      name = safeName(args.name || folderName, '五金模具方案')
      if (name !== folderName) {
        throw new Error('分析结果属于目录 ' + folderName + '，方案名需与目录一致；或重新提供板件图纸生成新方案。')
      }
      ensureSchemeNotGenerated(folder, name, overwrite)
      if (overwrite && fs.existsSync(folder)) {
        throw new Error('分析结果位于输出目录内，不能覆盖重建；请重新提供板件图纸从头生成，或换一个方案名。')
      }
    } else if (args.path) {
      const inputPath = resolveWorkspacePath(workspace, args.path, '板件图纸')
      if (!fs.existsSync(inputPath)) throw new Error('找不到板件图纸：' + toRel(workspace, inputPath))
      name = safeName(args.name || fileStem(inputPath), '五金模具方案')
      folder = nodePath.join(workspace, subdir, name)
      folderExistedBefore = fs.existsSync(folder)
      ensureSchemeNotGenerated(folder, name, overwrite)
      prepareFolder(folder, overwrite)
      const python = resolvePython(settings, logger)
      const analyzed = await analyzeInput(
        { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, productType: args.productType, quantity: args.quantity, name },
        { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
      )
      if (!analyzed || analyzed.ok !== true) throw new Error((analyzed && analyzed.error) || '板件分析未完成，请检查图纸内容后重试。')
      analysis = analyzed.analysis
      for (const warning of analyzed.warnings || []) pushWarning(warnings, warning)
    } else {
      throw new Error('需要提供板件图纸路径或已有分析结果之一。')
    }
    for (const warning of (analysis.source && analysis.source.warnings) || []) pushWarning(warnings, warning)
    const inputDir = nodePath.join(folder, 'input')
    mkdirp(inputDir)
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    writeTextFile(nodePath.join(inputDir, '板件分析报告.md'), inputReportMarkdown(analysis, warnings))

    const options = normalizeOptions({
      material: args.material || settings.defaultMaterial,
      region: args.region || settings.region,
      dieType: args.dieType || settings.defaultDieType,
      detail: settings.detailLevel || 'machining',
      ...(args.options && typeof args.options === 'object' ? args.options : {}),
      ...optionsFromArgs(args),
    })

    const rawMaterial = args.material
      || (args.options && typeof args.options === 'object' ? args.options.material : '')
      || (analysis.processFit && (analysis.processFit.materialDisplay || (analysis.processFit.materialInfo && analysis.processFit.materialInfo.input) || (typeof analysis.processFit.material === 'string' ? analysis.processFit.material : '')))
      || ''
    const requestedProductType = args.productType
      || (args.options && typeof args.options === 'object' ? args.options.productType : '')
      || (analysis.processFit && analysis.processFit.productType)
      || 'auto'
    const processFit = evaluateProcessFit({
      analysis,
      options,
      rawMaterial,
      productType: requestedProductType,
      quantity: options.quantity,
      precision: options.precision,
      name,
      warnings,
    })
    analysis.processFit = processFit
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    writeTextFile(nodePath.join(inputDir, '板件分析报告.md'), inputReportMarkdown(analysis, warnings))
    if (processFit.verdict === 'not-recommended') {
      if (!args.analysis && !folderExistedBefore) {
        try { fs.rmSync(folder, { recursive: true, force: true }) } catch { /* 清理失败不影响拒绝结果 */ }
      }
      return {
        ok: false,
        output: '',
        error: formatRefusal(processFit),
        durationMs: nowMs() - started,
        deliverables: [],
        processFit,
      }
    }

    const schemeResult = buildScheme({ analysis, options, catalog })
    if (!schemeResult || !schemeResult.design) throw new Error('模具设计计算失败：未得到有效设计方案，请检查输入参数后重试。')
    const design = schemeResult.design
    design.machineLimits = machineLimits(args.machineLimits ?? args.options?.machineLimits)
    let vendorCatalog = null
    let vendorCatalogSummary = null
    try {
      vendorCatalog = loadVendorCatalog(settings.vendorCatalogPath)
      for (const warning of vendorCatalog.warnings || []) pushWarning(warnings, warning)
      if (vendorCatalog.entries.length && Array.isArray(design.standardParts)) {
        const enriched = enrichStandardParts(design.standardParts, vendorCatalog)
        if (enriched.matched > 0) {
          design.standardParts = enriched.rows
          pushWarning(warnings, '供应商目录匹配 ' + enriched.matched + ' 个标准件，已补充到物料清单')
        }
      }
      vendorCatalogSummary = summarizeVendorCatalog(vendorCatalog)
    } catch (error) {
      pushWarning(warnings, '供应商目录读取失败：' + businessError(error, '请检查目录索引后重试'))
    }
    for (const warning of schemeResult.warnings || []) pushWarning(warnings, warning)
    const processResult = buildProcess({ analysis, design, options, catalog })
    if (!processResult || !processResult.process) throw new Error('模具工艺计算失败：未得到有效工艺路线，请重试。')
    const processInfo = processResult.process
    for (const warning of processResult.warnings || []) pushWarning(warnings, warning)
    const costResult = buildCost({ analysis, design, process: processInfo, options, catalog })
    if (!costResult || !costResult.cost) throw new Error('模具报价计算失败：未得到有效报价，请重试。')
    const cost = costResult.cost
    for (const warning of costResult.warnings || []) pushWarning(warnings, warning)
    const riskItems = [...(analysis.risks || []), ...(schemeResult.risks || []), ...(processResult.risks || []), ...(costResult.risks || [])]
    if (processFit.verdict === 'conditional') {
      for (const caution of processFit.cautions || []) {
        riskItems.push({
          severity: ['high', 'medium', 'low'].includes(caution.severity) ? caution.severity : 'medium',
          code: 'process-fit-' + String(caution.code || 'caution'),
          title: String(caution.title || '工艺可行性注意'),
          detail: String(caution.detail || ''),
          suggestion: Array.isArray(caution.alternatives) && caution.alternatives.length > 0 ? caution.alternatives.join('；') : '需要冲压工艺/模具工程师确认',
        })
      }
      pushWarning(warnings, '工艺可行性注意：' + (processFit.cautions || []).map((item) => item.title).join('；'))
    }
    const risks = dedupeRisks(riskItems)

    const formed = analysis.product?.processType === 'deep-draw'
    const detailRequested = formed ? 'machining' : effectiveDetail(options, settings)
    let detailEffective = 'schematic'
    const python = resolvePython(settings, logger)
    const threeDir = nodePath.join(folder, '3d')
    const partsDir = nodePath.join(threeDir, 'parts')

    const meshFallback = formed ? null : buildPreviewMeshes({ analysis, design })
    for (const warning of (meshFallback && meshFallback.warnings) || []) pushWarning(warnings, warning)
    let parts = Array.isArray(meshFallback && meshFallback.parts) ? meshFallback.parts : []
    let threeFiles = {}
    let assemblyReport = null
    let schematicMarking = null
    let machiningPlanPath = ''
    // 成形二维图依赖真实工作件投影，即使只选二维，也需要中间实体。
    if (options.build3d !== false || (formed && options.build2d !== false)) {
      if (formed && !python.command) throw new Error('拉深工作面需要实体建模环境，请完成几何环境配置后重试。')
      if (python.command) {
        if (detailRequested === 'machining') {
          const three = await build3dAssembly({
            detail: 'machining',
            design,
            analysis,
            options,
            name,
            outDir: threeDir,
            workDir: folder,
            pythonPath: python.command,
            pythonModules: python.modules,
            timeoutMs: detailTimeoutMs(settings, 'assembly'),
            preview: { maxParts: 200, maxTriangles: 90000 },
            logger,
          })
          if (three && three.ok) {
            detailEffective = 'machining'
            threeFiles = three.files || {}
            assemblyReport = three.report || null
            machiningPlanPath = threeFiles.machiningPlan || ''
            if (Array.isArray(three.parts) && three.parts.length > 0) parts = three.parts
            for (const warning of three.warnings || []) pushWarning(warnings, warning)
          } else {
            if (formed) throw new Error('成形工作面未生成，请核对制品、料厚和拉深方向。' + (three?.error || ''))
            pushWarning(warnings, '加工级 3D 生成失败，已回退示意装配：' + String((three && three.error) || '未知原因'))
          }
        }
        if (detailEffective !== 'machining') {
          const schematic = await build3dAssembly({
            detail: 'schematic',
            design,
            analysis,
            options,
            name,
            outDir: threeDir,
            workDir: folder,
            pythonPath: python.command,
            pythonModules: python.modules,
            timeoutMs: Math.max(timeoutMs(settings), 240000),
            logger,
          })
          if (schematic && schematic.ok) {
            if (Array.isArray(schematic.parts) && schematic.parts.length > 0) parts = schematic.parts
            threeFiles = schematic.files || {}
            schematicMarking = schematic.marking || null
            for (const warning of schematic.warnings || []) pushWarning(warnings, warning)
          } else {
            pushWarning(warnings, '三维装配导出降级为示意几何：' + String((schematic && schematic.error) || '没有可用的三维数据'))
          }
        }
      } else {
        pushWarning(warnings, '未找到可用的几何分析环境：本次三维预览使用示意几何，三维装配模型跳过；完成几何环境配置后可重新生成。')
      }
    }

    let drawingMeta = []
    let drawingsReport = null
    let drawingsForPreview = []
    if (options.build2d !== false) {
      let usedManufacturing = false
      const productInfo = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
      const assemblyDetailText = assemblyReport && typeof assemblyReport === 'object' ? String(assemblyReport.detail || '') : ''
      const formingMode = String(productInfo.processType || '') === 'deep-draw' || assemblyDetailText === 'forming'
      const formingPlanPath = formingMode
        ? ((threeFiles && threeFiles.formingPlan) || (threeFiles && threeFiles.machiningPlan) || '')
        : ''
      if (detailEffective === 'machining' && machiningPlanPath && python.command) {
        const man = await buildManufacturingDrawings({
          name,
          design,
          analysis,
          options,
          machiningPlanPath,
          forming: formingMode,
          formingPlanPath,
          partsDir,
          assemblyStepPath: threeFiles.step || '',
          outDir: nodePath.join(folder, 'drawings'),
          pythonPath: python.command,
          pythonModules: python.modules,
          timeoutMs: detailTimeoutMs(settings, 'drawings'),
          logger,
        })
        if (man && man.ok && Array.isArray(man.sheets) && man.sheets.length > 0) {
          usedManufacturing = true
          drawingsReport = man.report || null
          drawingMeta = l3SheetsToMeta(workspace, folder, man.sheets)
          for (const warning of man.warnings || []) pushWarning(warnings, warning)
        } else {
          if (formingMode) throw new Error('成形工作面出图失败。' + (man?.error || '请检查逐件实体。'))
          pushWarning(warnings, '加工级 2D 图纸失败，已回退示意图纸：' + String((man && man.error) || '未知原因'))
        }
      }
      if (!usedManufacturing && formingMode) throw new Error('缺少拉深工作面数据，无法生成成形图纸。')
      if (!usedManufacturing) {
        const drawingResult = buildDrawings({ name, options, analysis, design, process: processInfo, cost })
        const jsSheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
        for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
        if (jsSheets.length === 0) pushWarning(warnings, '二维图纸生成失败或为空，方案仍包含物料清单、工艺、报价与三维预览。')
        drawingMeta = writeDrawingsToDisk(folder, jsSheets, warnings)
      }
      drawingsForPreview = readPreviewDrawings(workspace, folder, drawingMeta)
    }

    const pdfFiles = []
    if (drawingsReport) {
      for (const sheet of drawingMeta) {
        if (!sheet.pdf) continue
        pdfFiles.push({ id: sheet.id, pdf: drawingFileAbs(workspace, folder, sheet.pdf),
          png: sheet.png ? drawingFileAbs(workspace, folder, sheet.png) : '' })
      }
    } else if (options.buildPdf !== false && drawingMeta.length > 0 && python.command) {
      const pdf = await renderDrawingsPdf({
        name,
        drawingsDir: nodePath.join(folder, 'drawings'),
        outDir: nodePath.join(folder, 'drawings'),
        pythonPath: python.command,
        pythonModules: python.modules,
        timeoutMs: timeoutMs(settings),
        logger,
      })
      if (pdf && pdf.ok) {
        for (const file of pdf.files || []) pdfFiles.push(file)
      } else {
        pushWarning(warnings, '图纸打印版与图片转换跳过：' + String((pdf && pdf.error) || '未知原因'))
      }
      for (const warning of (pdf && pdf.warnings) || []) pushWarning(warnings, warning)
    }

    const reportPath = nodePath.join(folder, 'report.json')
    const sceneFile = scenePathOf(folder, name)
    const schemeMd = nodePath.join(folder, '方案说明书.md')
    const reportHtml = nodePath.join(folder, '方案报告.html')
    const processMd = nodePath.join(folder, '工艺说明.md')
    const quoteMd = nodePath.join(folder, '报价单.md')
    const rfqMd = nodePath.join(folder, '供应商询价包.md')
    const bomCsv = nodePath.join(folder, '物料清单.csv')
    const standardCsv = nodePath.join(folder, '标准件清单.csv')
    const processCsv = nodePath.join(folder, '工艺路线.csv')
    const quoteCsv = nodePath.join(folder, '报价明细.csv')

    const drawingArtifacts = []
    const drawingSeen = new Set()
    for (const sheet of drawingMeta) {
      for (const [format, relative] of [['dxf', sheet.dxf], ['svg', sheet.svg], ['pdf', sheet.pdf], ['png', sheet.png]]) {
        if (!relative) continue
        const file = drawingFileAbs(workspace, folder, relative)
        if (!file || drawingSeen.has(file)) continue
        drawingSeen.add(file)
        drawingArtifacts.push({ path: file, id: sheet.id + '-' + format, label: sheet.title + ' · ' + formatLabel(format), format })
      }
    }
    const artifacts = artifactList(workspace, [
      { path: sceneFile, id: 'scene', label: '交互方案', format: 'hmold' },
      { path: schemeMd, id: 'scheme', label: '方案说明书', format: 'md' },
      { path: reportHtml, id: 'report-html', label: '方案报告', format: 'html' },
      { path: quoteMd, id: 'quote', label: '报价单', format: 'md' },
      { path: rfqMd, id: 'rfq', label: '供应商询价包', format: 'md' },
      { path: processMd, id: 'process-md', label: '工艺说明', format: 'md' },
      ...drawingArtifacts,
      ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' · 打印版', format: 'pdf' })),
      ...(threeFiles.formedReference && options.build3d !== false ? [{ path: threeFiles.formedReference, id: 'formed-reference', label: '成形制品参考', format: 'step' }] : []),
      ...(options.build3d !== false ? [
        { path: threeFiles.step || nodePath.join(threeDir, '模具装配.step'), id: '3d-step', label: '模具三维装配模型', format: 'step' },
        { path: threeFiles.stl || nodePath.join(threeDir, '模具装配.stl'), id: '3d-stl', label: '模具三维网格模型', format: 'stl' },
        { path: threeFiles.isometricSvg || nodePath.join(threeDir, '等轴测图.svg'), id: '3d-svg', label: '三维等轴测图', format: 'svg' },
      ] : []),
      { path: bomCsv, id: 'bom', label: '物料清单', format: 'csv' },
      { path: standardCsv, id: 'standard-parts', label: '标准件清单', format: 'csv' },
      { path: processCsv, id: 'process', label: '工艺路线', format: 'csv' },
      { path: quoteCsv, id: 'quote-csv', label: '报价明细', format: 'csv' },
    ], { requireExisting: false })

    let detailCheck = null
    let detailFeatureSummary = null
    if (machiningPlanPath) {
      try {
        const planPayload = readJsonFile(machiningPlanPath, '加工计划/成形计划')
        detailFeatureSummary = planPayload && planPayload.detailFeatureSummary
          ? planPayload.detailFeatureSummary
          : null
        detailCheck = validateDetail({ design, analysis, plan: planPayload, assemblyReport })
        for (const check of (detailCheck.checks || []).filter((item) => item.status !== 'pass').slice(0, 4)) {
          const statusText = check.status === 'fail' ? '未通过' : '注意'
          pushWarning(warnings, '细节校核（' + statusText + '）' + String(check.label) + '：' + String(check.detail))
        }
      } catch (error) {
        pushWarning(warnings, '细节校核读取加工数据失败：' + businessError(error, '请重新生成方案后重试'))
      }
    }
    const drawingDetail = options.build2d === false ? 'disabled' : !drawingMeta.length ? 'missing'
      : drawingsReport ? (assemblyReport?.detail === 'forming' ? 'forming' : 'machining') : 'schematic'
    const review = geometryReview(assemblyReport, design)
    for (const note of review) pushWarning(warnings, note)
    const reportData = {
      schema: REPORT_SCHEMA,
      version: PLUGIN_VERSION,
      name,
      generatedAt: new Date().toISOString(),
      options,
      analysis: analysisForReport(analysis, workspace),
      design,
      process: processInfo,
      cost,
      risks,
      drawings: drawingMeta,
      detail: detailEffective,
      requestedDetail: detailRequested,
      processFit,
      detailCheck,
      manufacturing: {
        detail: detailEffective,
        drawingDetail,
        assemblyDetail: options.build3d === false ? 'disabled' : assemblyReport?.detail || detailEffective,
        review,
        machiningPlan: machiningPlanPath ? toRel(workspace, machiningPlanPath) : '',
        assembly: assemblyReport,
        schematicMarking,
        drawings: drawingsReport,
        detailCheck,
        detailFeatureSummary,
      },
      artifacts,
      warnings,
      boundaries: BOUNDARIES,
    }
    const reportResult = buildReport({
      name,
      options,
      analysis: reportData.analysis,
      design,
      process: processInfo,
      cost,
      risks,
      drawingsMeta: drawingMeta,
      artifacts,
      detail: detailEffective,
      processFit,
      manufacturing: reportData.manufacturing,
      warnings,
    })
    if (!reportResult || typeof reportResult.markdown !== 'string') throw new Error('报告生成失败：未得到方案说明书内容，请重试。')
    writeJsonFile(reportPath, reportData)
    writeTextFile(schemeMd, reportResult.markdown)
    writeTextFile(reportHtml, reportResult.html || '')
    writeTextFile(processMd, reportResult.processMarkdown || '')
    writeTextFile(quoteMd, reportResult.quoteMarkdown || '')
    writeTextFile(rfqMd, cost.rfq && typeof cost.rfq.markdown === 'string' ? cost.rfq.markdown : '')
    writeTextFile(bomCsv, (reportResult.csv && reportResult.csv.bom) || '')
    writeTextFile(standardCsv, (reportResult.csv && reportResult.csv.standardParts) || '')
    writeTextFile(processCsv, (reportResult.csv && reportResult.csv.process) || '')
    writeTextFile(quoteCsv, (reportResult.csv && reportResult.csv.quote) || '')

    const previewResult = buildPreview({
      id: reportData.name,
      name,
      options,
      analysis,
      design,
      process: processInfo,
      cost,
      risks,
      drawings: drawingsForPreview,
      parts,
      artifacts,
      detail: detailEffective,
      processFit,
      manufacturing: {
        ...(summarizeManufacturing(assemblyReport, drawingsReport) || { detail: detailEffective }),
        ...(detailCheck ? { detailCheck } : {}),
        ...(detailFeatureSummary ? { detailFeatureSummary } : {}),
      },
      warnings,
      boundaries: BOUNDARIES,
    })
    for (const warning of previewResult.warnings || []) pushWarning(warnings, warning)
    writeScene(folder, name, previewResult.preview, warnings)

    const deliverables = []
    const pushDeliverable = (file, description) => {
      const deliverable = deliverableOf(workspace, file, description)
      if (deliverable) deliverables.push(deliverable)
    }
    pushDeliverable(sceneFile, '五金模具方案交互预览（概览、三维、二维图纸、物料清单、工艺、报价与风险）')
    pushDeliverable(schemeMd, '五金模具方案说明书')
    pushDeliverable(reportHtml, '五金模具方案报告')
    if (drawingMeta[0] && drawingMeta[0].dxf) {
      const file = drawingFileAbs(workspace, folder, drawingMeta[0].dxf)
      if (file) pushDeliverable(file, '模具总装图')
    }
    if (drawingMeta[1] && drawingMeta[1].dxf) {
      const file = drawingFileAbs(workspace, folder, drawingMeta[1].dxf)
      if (file) pushDeliverable(file, assemblyReport?.workingFaces ? '成形工序与型面剖视图' : '排样图')
    }
    if (options.build3d !== false) {
      pushDeliverable(threeFiles.step || nodePath.join(threeDir, '模具装配.step'), '模具三维装配模型')
      if (threeFiles.formedReference) pushDeliverable(threeFiles.formedReference, '成形制品参考')
    }
    pushDeliverable(bomCsv, '物料清单')
    pushDeliverable(quoteMd, '模具报价单')
    if (cost.rfq && cost.rfq.markdown) pushDeliverable(rfqMd, '供应商询价包（含 BOM/费用摘要、技术与交付要求）')
    pushDeliverable(processCsv, '模具工艺路线')

    const part = design.part || {}
    const dieType = design.dieType || {}
    const dieBase = design.dieBase || {}
    const press = design.press || {}
    const force = design.force || {}
    const machiningSummary = summarizeManufacturing(assemblyReport, drawingsReport)
    const lines = [
      '五金模具方案已生成：' + toRel(workspace, folder),
      '· 工艺可行性：' + (processFit.verdict === 'conditional' ? '有条件通过（' + (processFit.cautions || []).length + ' 项注意，需专项评审，不可直接开模）' : (processFit.verdict === 'suitable' ? '常规适合' : '不建议')),
      '· 板件：' + formatNumber(part.blankLengthMm) + ' × ' + formatNumber(part.blankWidthMm) + ' × ' + formatNumber(part.thicknessMm, 2) + ' mm，材料 ' + String(part.materialName || options.material) + '，展开面积 ' + formatNumber(Number(part.flatAreaMm2) / 100, 1) + ' cm²',
      '· 展开方式：' + flatPatternModeLabel(part.flatPattern && part.flatPattern.mode) + '，开口 ' + formatNumber(part.openingCount || (part.features && part.features.opening) || 0, 0) + ' 个（圆孔 ' + formatNumber(part.holeCount, 0) + ' / 异形 ' + formatNumber(part.profileCount || Math.max(0, (part.openingCount || 0) - (part.holeCount || 0)), 0) + '），折弯 ' + formatNumber(part.bendCount, 0) + ' 处',
      '· 模具：' + String(dieType.name || '') + '，模架 ' + String(dieBase.brand || '') + ' ' + String(dieBase.code || '') + '（' + formatNumber(dieBase.wMm) + ' × ' + formatNumber(dieBase.lMm) + ' mm）；压力机 ' + formatNumber(press.tonnageT) + ' T ' + String(press.model || ''),
      formed ? '· 拉深力 ' + formatNumber(force.drawingKn) + ' kN，单边拉深间隙 ' + formatNumber(design.clearance?.drawingMm, 4) + ' mm'
        : '· 冲裁力：' + formatNumber(force.shearingKn) + ' kN，总力 ' + formatNumber(force.totalKn) + ' kN；间隙 ' + formatNumber(design.clearance && design.clearance.punchingMm, 3) + ' mm',
      '· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日；报价：' + formatMoney(cost.totalCny) + '（含税，单件摊销 ' + formatMoney(cost.perPartCny) + '）',
      ...(assemblyReport?.workingFaces ? ['· 工作型面取自制品内外表面，凸模 ' + assemblyReport.workingFaces.punchFaces
        + ' 面，顶件块 ' + assemblyReport.workingFaces.ejectorFaces + ' 面，后冲 ' + assemblyReport.workingFaces.piercings.length + ' 处'] : []),
      '· 几何：' + (options.build3d === false ? '未请求三维装配' : assemblyReport?.detail === 'forming' ? '成形参考装配' :
        detailEffective !== 'machining' ? '示意级' : assemblyReport?.stepVerification?.valid
          ? '加工级几何，模型回读通过' : '加工级几何，模型待复核'),
      '· 制图：' + ({ disabled: '未请求图纸', missing: '出图失败', forming: '成形参考图',
        machining: '加工图（实体投影）', schematic: '示意图纸' })[drawingDetail],
      ...review.map((note) => '· 复核：' + note),
      ...markingSummary(assemblyReport || { marking: schematicMarking }),
      '· 二维图纸：' + String(drawingMeta.length) + ' 张；三维装配：' + (options.build3d === false ? '未请求' : threeFiles.step ? '已生成装配模型' : '示意网格'),
      ...(machiningSummary ? [
        '· 加工特征：零件 ' + machiningSummary.partsCount + ' / 实体 ' + machiningSummary.solidCount + ' / 孔 ' + machiningSummary.holes + ' / 冲头 ' + machiningSummary.punches,
        interferenceLine(machiningSummary),
      ] : []),
      '· 风险：' + risks.filter((item) => item.severity === 'high').length + ' 高 / ' + risks.filter((item) => item.severity === 'medium').length + ' 中；报价为估算，不是厂商报价单。',
    ]
    if (warnings.length > 0) {
      lines.push('', '警告：')
      for (const warning of warnings.slice(0, 8)) lines.push('- ' + warning)
    }
    lines.push('', '主要交付：' + deliverables.slice(0, 6).map((item) => item.name).join('、'))
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    return fail(error, started)
  }
}

/**
 * 成形仿真：准备成形计算模型，按需实算，结果与说明文档以业务口径返回
 */
async function simulationTool(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  const warnings = []
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const analysisPath = resolveWorkspacePath(workspace, args.analysis, '分析结果')
    const analysis = readJsonFile(analysisPath, '分析结果')
    const name = safeName(args.name || (analysis.source && analysis.source.name) || '成形件', '成形件')
    const inputDir = nodePath.dirname(analysisPath)
    const outputDir = nodePath.join(workspace, DEFAULT_SUBDIR, name, 'simulation')
    mkdirp(outputDir)
    let productStepPath = analysis.productStepPath || ''
    if (productStepPath && !nodePath.isAbsolute(productStepPath)) {
      const fromWorkspace = nodePath.resolve(workspace, productStepPath)
      const fromInput = nodePath.resolve(inputDir, nodePath.basename(productStepPath))
      productStepPath = fs.existsSync(fromWorkspace) ? fromWorkspace : fromInput
    }
    if (!productStepPath || !fs.existsSync(productStepPath)) {
      return { ok: false, error: '分析结果缺少成形件立体模型，无法准备成形仿真；请先完成板件分析并确认包含三维模型后重试。', warnings }
    }
    const python = resolvePython(settings, logger)
    if (!python.command) {
      return { ok: false, error: '缺少成形计算环境，无法准备成形仿真；请在插件设置中配置可用的计算环境后重试。', warnings }
    }
    const helperPath = nodePath.join(pluginDir, 'host', 'python', 'hmold_simulation.py')
    if (!fs.existsSync(helperPath)) {
      return { ok: false, error: '成形仿真组件不完整，请重新安装插件后再试。', warnings }
    }
    const request = {
      analysis,
      productStepPath,
      name,
      outDir: outputDir,
      material: args.material || (analysis.product && analysis.product.materialHint) || '',
      quantity: Math.max(0, Math.round(Number(args.quantity) || 0)),
      run: args.run === true,
      options: { run: args.run === true },
      detectPath: args.detectPath || '',
    }
    const runTimeoutMs = Math.min(600000, Math.max(120000, timeoutMs(settings) * 2))
    const run = await runPythonHelper({ helperPath, request, pythonPath: python.command, timeoutMs: runTimeoutMs, logger })
    const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
    if (!run.ok || !payload || payload.ok !== true || !payload.simulation) {
      if (logger && typeof logger.warn === 'function') {
        logger.warn('成形仿真子进程输出', { stderr: String((run && run.stderr) || '').slice(-800), error: (run && run.error) || '' })
      }
      const reason = businessError((payload && payload.error) || (run && run.error), '成形计算环境没有返回有效结果')
      return { ok: false, error: '成形仿真未完成：' + reason + '；请检查材料、板厚与计算环境后重试。', warnings }
    }
    for (const warning of payload.warnings || []) {
      const text = businessText(String(warning || '').trim())
      if (text && !warnings.includes(text)) warnings.push(text)
    }
    const simulation = payload.simulation
    const files = []
    for (const item of Array.isArray(simulation.files) ? simulation.files : []) {
      if (!item || !nodePath.isAbsolute(String(item.path || '')) || !fs.existsSync(item.path)) continue
      // 只把中文说明文档作为可展示文件，求解输入与脚本属于内部工作文件
      if (String(item.kind || '') !== 'readme') continue
      files.push({ path: toRel(workspace, item.path), kind: '说明文档', bytes: Number(item.bytes) || undefined })
    }
    const results = simulation.results || {}
    const analytical = simulation.analytical && typeof simulation.analytical === 'object' ? simulation.analytical : {}
    const statusText = {
      completed: '已计算完成',
      ready: '计算模型已就绪，尚未运行求解',
      'solver-missing': '未检测到可用的成形求解器，仅完成计算准备',
      'solver-failed': '求解未完成，请复核计算条件后重试',
    }[String(simulation.status || '')] || '状态待确认'
    const lines = []
    lines.push('成形仿真' + (simulation.status === 'completed' ? '已完成' : '已准备') + '：' + name)
    lines.push('· 结果状态：' + statusText)
    if (results.source === 'fea' && simulation.status === 'completed') {
      lines.push('· 仿真结果：最大位移 ' + String(results.maxDisplacementMm ?? '—') + ' mm；最大应力 ' + String(results.maxVonMisesMPa ?? '—') + ' MPa；最大减薄 ' + String(results.maxThinningPct ?? '—') + ' %')
    } else {
      lines.push('· 仿真结果：本次未完成求解，不提供仿真数值（不用估算值冒充计算结果）')
    }
    if (results.maxSpringbackMm === null) lines.push('· 回弹：单步计算未包含卸载阶段，未给出回弹数值')
    if (analytical.available) {
      const parts = []
      if (analytical.drawForceKn !== undefined) parts.push('拉深力 ' + String(analytical.drawForceKn) + ' kN')
      if (analytical.blankHolderForceKn !== undefined) parts.push('压边力 ' + String(analytical.blankHolderForceKn) + ' kN')
      if (analytical.totalForceKn !== undefined) parts.push('总力 ' + String(analytical.totalForceKn) + ' kN')
      if (analytical.pressTonnageT !== undefined) parts.push('建议压力机 ' + String(analytical.pressTonnageT) + ' T')
      if (parts.length) lines.push('· 解析校核（不是仿真）：' + parts.join('、'))
    }
    if (files.length) lines.push('· 说明文档：' + files.map((item) => item.path).join('；'))
    if (warnings.length) lines.push('· 提示：' + warnings.slice(0, 4).join('；'))
    const deliverables = []
    for (const item of files) {
      const deliverable = deliverableOf(workspace, nodePath.resolve(workspace, item.path), '成形仿真说明')
      if (deliverable) deliverables.push(deliverable)
    }
    return {
      ok: true,
      output: lines.join('\n'),
      files,
      warnings,
      simulation,
      deliverables,
      deliverable: deliverables[0],
      durationMs: nowMs() - started,
    }
  } catch (error) {
    return { ok: false, error: '成形仿真未完成：' + businessError(error, '请检查输入与计算环境后重试。'), warnings }
  }
}

function refreshSchemeReport(folder, report) {
  const result = buildReport({ ...report, drawingsMeta: report.drawings || [] })
  writeJsonFile(nodePath.join(folder, 'report.json'), report)
  writeTextFile(nodePath.join(folder, '方案说明书.md'), result.markdown)
  writeTextFile(nodePath.join(folder, '方案报告.html'), result.html)
}

async function build3dTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const python = resolvePython(settings, logger)
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const requested = analysis.product?.processType === 'deep-draw' ? 'machining'
      : args.detail === 'machining' || args.detail === 'schematic'
      ? args.detail
      : (report.detail === 'machining' ? 'machining' : 'schematic')
    const threeDir = nodePath.join(folder, '3d')
    let three = null
    let detailEffective = 'schematic'
    if (!python.command && analysis.product?.processType === 'deep-draw') throw new Error('成形模重建需要实体建模环境，请完成配置后重试。')
    if (python.command) {
      if (requested === 'machining') {
        three = await build3dAssembly({
          detail: 'machining',
          design: report.design,
          analysis,
          options: report.options || {},
          name,
          outDir: threeDir,
          workDir: folder,
          pythonPath: python.command,
          pythonModules: python.modules,
          timeoutMs: detailTimeoutMs(settings, 'assembly'),
          preview: { maxParts: 200, maxTriangles: 90000 },
          logger,
        })
        if (three && three.ok) {
          detailEffective = 'machining'
        } else {
          if (analysis.product?.processType === 'deep-draw') throw new Error('成形工作面重建失败。' + (three?.error || '请核对原制品。'))
          pushWarning(warnings, '加工级 3D 重建失败，已回退示意装配：' + String((three && three.error) || '未知原因'))
        }
      }
      if (detailEffective !== 'machining') {
        three = await build3dAssembly({
          detail: 'schematic',
          design: report.design,
          analysis,
          options: report.options || {},
          name,
          outDir: threeDir,
          workDir: folder,
          pythonPath: python.command,
          pythonModules: python.modules,
          timeoutMs: Math.max(timeoutMs(settings), 240000),
          logger,
        })
      }
    } else {
      pushWarning(warnings, '未找到可用的几何分析环境：本次只更新示意预览，三维装配模型跳过。')
    }
    for (const warning of (three && three.warnings) || []) pushWarning(warnings, warning)
    if (python.command && (!three || three.ok !== true)) {
      pushWarning(warnings, '3D 装配导出失败：' + String((three && three.error) || '未知原因'))
    }
    report.detail = detailEffective
    report.requestedDetail = requested
    if (detailEffective === 'machining' && three) {
      const previous = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
      report.manufacturing = {
        ...previous,
        detail: 'machining',
        machiningPlan: (three.files && three.files.machiningPlan) ? toRel(workspace, three.files.machiningPlan) : (previous.machiningPlan || ''),
        assembly: three.report || null,
        schematicMarking: null,
      }
    }
    if (detailEffective !== 'machining') {
      report.manufacturing = { detail: detailEffective, assembly: null, schematicMarking: three.marking || null, machiningPlan: '' }
    }
    const manufacturing = report.manufacturing
    if (manufacturing.assembly && three?.files?.machiningPlan) {
      const plan = readJsonFile(three.files.machiningPlan, '加工计划')
      manufacturing.detailCheck = validateDetail({ design: report.design, analysis, plan, assemblyReport: manufacturing.assembly })
      manufacturing.detailFeatureSummary = plan.detailFeatureSummary || null
    }
    manufacturing.assemblyDetail = manufacturing.assembly?.detail || detailEffective
    manufacturing.review = geometryReview(manufacturing.assembly, report.design)
    manufacturing.drawings = null
    manufacturing.drawingDetail = report.drawings?.length ? 'stale' : 'missing'
    if (manufacturing.drawingDetail === 'stale') pushWarning(warnings, '三维已重建，请更新二维图纸后核对')
    for (const note of manufacturing.review) pushWarning(warnings, note)
    refreshSchemeReport(folder, report)
    const fallback = buildPreviewMeshes({ analysis, design: report.design })
    const parts = Array.isArray(three && three.parts) && three.parts.length > 0
      ? three.parts
      : (Array.isArray(fallback && fallback.parts) ? fallback.parts : [])
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '交互方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        { path: (three && three.files && three.files.step) || '', id: '3d-step', label: '模具三维装配模型', format: 'step' },
        { path: (three && three.files && three.files.stl) || '', id: '3d-stl', label: '模具三维网格模型', format: 'stl' },
        { path: (three && three.files && three.files.isometricSvg) || '', id: '3d-svg', label: '三维等轴测图', format: 'svg' },
      ])
      const merged = Array.isArray(scene.artifacts) ? scene.artifacts : []
      for (const item of artifacts) {
        if (!merged.some((entry) => entry.path === item.path)) merged.push(item)
      }
      sceneSummaryPatch(scene, { parts: quantizeParts(parts), artifacts: merged, warnings })
      scene.detail = detailEffective
      scene.processFit = report.processFit || scene.processFit || null
      const rebuiltManufacturing = summarizeManufacturing(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings)
      const reportManufacturing = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
      scene.manufacturing = rebuiltManufacturing
        ? {
          ...rebuiltManufacturing,
          ...(reportManufacturing.detailCheck ? { detailCheck: reportManufacturing.detailCheck } : {}),
          ...(reportManufacturing.detailFeatureSummary ? { detailFeatureSummary: reportManufacturing.detailFeatureSummary } : {}),
        }
        : null
      writeScene(folder, name, scene, warnings)
    }
    const deliverableList = []
    for (const entry of [
      { path: (three && three.files && three.files.step) || '', description: '模具三维装配模型' },
      { path: three?.files?.formedReference || '', description: '成形制品参考' },
      { path: (three && three.files && three.files.stl) || '', description: '模具三维网格模型' },
      { path: (three && three.files && three.files.isometricSvg) || '', description: '三维等轴测图' },
    ]) {
      if (!entry.path) continue
      const deliverable = deliverableOf(workspace, entry.path, entry.description)
      if (deliverable) deliverableList.push(deliverable)
    }
    const machiningSummary = summarizeManufacturing(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings)
    const outputLines = [
      '模具 3D 装配已重建：' + toRel(workspace, folder),
      ...manufacturing.review.map(note => '· 复核：' + note),
      ...markingSummary(manufacturing.assembly || { marking: manufacturing.schematicMarking }),
      '· 精细度：' + (detailEffective === 'machining' ? '加工级（板件开孔/开框、冲头与凹模实体、带名称与颜色的装配）' : '示意级'),
      '· 零件：' + parts.length + ' 个',
    ]
    if (machiningSummary) {
      outputLines.push('· 加工特征：零件 ' + machiningSummary.partsCount + ' / 实体 ' + machiningSummary.solidCount + ' / 孔 ' + machiningSummary.holes + ' / 冲头 ' + machiningSummary.punches)
      outputLines.push(interferenceLine(machiningSummary))
    }
    if (warnings.length) outputLines.push('· 警告：' + warnings.slice(0, 4).join('；'))
    return {
      ok: true,
      output: outputLines.join('\n'),
      durationMs: nowMs() - started,
      deliverables: deliverableList,
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started)
  }
}

async function drawings2dTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const python = resolvePython(settings, logger)
    const requested = analysis.product?.processType === 'deep-draw' ? 'machining'
      : args.detail === 'machining' || args.detail === 'schematic'
      ? args.detail
      : (report.detail === 'machining' ? 'machining' : 'schematic')
    const manufacturing = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
    const machiningPlanPath = manufacturing.machiningPlan ? resolveStoredPath(workspace, folder, manufacturing.machiningPlan) : null
    const partsDir = nodePath.join(folder, '3d', 'parts')
    const assemblyStepPath = nodePath.join(folder, '3d', '模具装配.step')
    let drawingMeta = []
    let drawingsReport = null
    let detailEffective = 'schematic'
    let pdfFiles = []
    const assemblyDetailText = manufacturing.assembly && typeof manufacturing.assembly === 'object'
      ? String(manufacturing.assembly.detail || '') : ''
    const formingMode = String(((analysis.product) || {}).processType || '') === 'deep-draw'
      || assemblyDetailText === 'forming'
      || Boolean(report.design && report.design.dieBase && report.design.dieBase.structureType === 'forming')
    if (requested === 'machining') {
      if (!python.command || !machiningPlanPath || !fs.existsSync(partsDir)) {
        throw new Error('加工图重建需要完整的加工级装配（含加工数据与逐件三维零件），请先生成或重建加工级装配。原图纸已保留。')
      }
      const man = await buildManufacturingDrawings({
        name,
        design: report.design,
        analysis,
        options: report.options || {},
        machiningPlanPath,
        forming: formingMode,
        formingPlanPath: formingMode ? machiningPlanPath : '',
        partsDir,
        assemblyStepPath: fs.existsSync(assemblyStepPath) ? assemblyStepPath : '',
        outDir: nodePath.join(folder, 'drawings'),
        pythonPath: python.command,
        pythonModules: python.modules,
        timeoutMs: detailTimeoutMs(settings, 'drawings'),
        logger,
      })
      for (const warning of (man && man.warnings) || []) pushWarning(warnings, warning)
      if (man && man.ok && Array.isArray(man.sheets) && man.sheets.length > 0) {
        detailEffective = 'machining'
        drawingsReport = man.report || null
        drawingMeta = l3SheetsToMeta(workspace, folder, man.sheets)
        for (const sheet of drawingMeta) {
          if (!sheet.pdf) continue
          pdfFiles.push({ id: sheet.id, pdf: drawingFileAbs(workspace, folder, sheet.pdf),
            png: sheet.png ? drawingFileAbs(workspace, folder, sheet.png) : '' })
        }
      } else {
        throw new Error('加工图重建失败，请检查装配与出图环境后重试。' + String(man?.error || '未生成有效图纸'))
      }
    }
    if (detailEffective !== 'machining') {
      const drawingResult = buildDrawings({
        name,
        options: report.options || {},
        analysis,
        design: report.design,
        process: report.process,
        cost: report.cost,
      })
      const jsSheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
      for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
      if (jsSheets.length === 0) throw new Error('二维图纸生成失败：没有生成有效图纸，请检查输入后重试。')
      drawingMeta = writeDrawingsToDisk(folder, jsSheets, warnings)
      if (python.command) {
        const pdf = await renderDrawingsPdf({
          name,
          drawingsDir: nodePath.join(folder, 'drawings'),
          outDir: nodePath.join(folder, 'drawings'),
          pythonPath: python.command,
          pythonModules: python.modules,
          timeoutMs: timeoutMs(settings),
          logger,
        })
        if (pdf && pdf.ok) {
          for (const file of pdf.files || []) pdfFiles.push(file)
        } else {
          pushWarning(warnings, '图纸打印版与图片转换跳过：' + String((pdf && pdf.error) || '未知原因'))
        }
      }
    }
    const previewDrawings = readPreviewDrawings(workspace, folder, drawingMeta)
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '交互方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        ...drawingMeta.flatMap((sheet) => ['dxf', 'svg', 'pdf', 'png']
          .map((format) => {
            const relative = sheet[format]
            if (!relative) return null
            const abs = drawingFileAbs(workspace, folder, relative)
            if (!abs) return null
            return { path: abs, id: sheet.id + '-' + format, label: sheet.title + ' · ' + formatLabel(format), format }
          })
          .filter(Boolean)),
        ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' · 打印版', format: 'pdf' })),
      ])
      const merged = Array.isArray(scene.artifacts) ? scene.artifacts : []
      for (const item of artifacts) {
        if (!merged.some((entry) => entry.path === item.path)) merged.push(item)
      }
      sceneSummaryPatch(scene, {
        drawings: previewDrawings,
        artifacts: merged,
        warnings,
        summary: {
          dimCount: drawingMeta.reduce((sum, sheet) => sum + (Number(sheet.dimCount) || 0), 0),
        },
      })
      writeScene(folder, name, scene, warnings)
    }
    report.drawings = drawingMeta
    report.manufacturing = {
      ...(report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}),
      drawingDetail: !drawingMeta.length ? 'missing' : formingMode && drawingsReport ? 'forming' : detailEffective,
      drawings: drawingsReport,
    }
    refreshSchemeReport(folder, report)
    const deliverableList = []
    for (const sheet of drawingMeta) {
      for (const relative of [sheet.dxf, sheet.svg, sheet.pdf]) {
        if (!relative) continue
        const file = drawingFileAbs(workspace, folder, relative)
        if (!file) continue
        const deliverable = deliverableOf(workspace, file, sheet.title + '（' + formatLabel(nodePath.extname(relative).slice(1)) + '）')
        if (deliverable) deliverableList.push(deliverable)
      }
    }
    for (const file of pdfFiles) {
      if (!file.pdf || deliverableList.some((item) => item.path === file.pdf)) continue
      const deliverable = deliverableOf(workspace, file.pdf, '二维图纸打印版')
      if (deliverable) deliverableList.push(deliverable)
    }
    const dimCount = drawingMeta.reduce((sum, sheet) => sum + (Number(sheet.dimCount) || 0), 0)
    return {
      ok: true,
      output: '模具 2D 图纸已重建：' + toRel(workspace, folder) + '\n· 精细度：' + (detailEffective === 'machining' ? '加工级（实体投影出图，标注尺寸 ' + dimCount + ' 个）' : '示意图纸') + '\n· 图纸：' + drawingMeta.length + ' 张' + (warnings.length ? '\n· 警告：' + warnings.slice(0, 4).join('；') : ''),
      durationMs: nowMs() - started,
      deliverables: deliverableList.slice(0, 12),
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started)
  }
}

function quoteTool(args, runCtx) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const overrides = {}
    for (const key of ['quantity', 'region', 'precision', 'machining', 'tryoutRuns']) {
      if (args[key] !== undefined) overrides[key] = args[key]
    }
    const options = normalizeOptions({ ...(report.options || {}), ...overrides })
    const processResult = buildProcess({ analysis, design: report.design, options, catalog })
    const processInfo = processResult.process
    const costResult = buildQuote({ analysis, design: report.design, process: processInfo, options, catalog })
    const cost = costResult.cost
    for (const warning of [...(processResult.warnings || []), ...(costResult.warnings || [])]) pushWarning(warnings, warning)
    const risks = dedupeRisks(report.risks || [])
    const reportResult = buildReport({
      name,
      options,
      analysis: report.analysis,
      design: report.design,
      process: processInfo,
      cost,
      risks,
      drawingsMeta: report.drawings || [],
      artifacts: report.artifacts || [],
      detail: report.detail,
      processFit: report.processFit,
      manufacturing: report.manufacturing,
      warnings,
    })
    report.options = options
    report.process = processInfo
    report.cost = cost
    report.warnings = [...(report.warnings || []), ...warnings]
    writeJsonFile(nodePath.join(folder, 'report.json'), report)
    writeTextFile(nodePath.join(folder, '报价单.md'), reportResult.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, '供应商询价包.md'), cost.rfq && typeof cost.rfq.markdown === 'string' ? cost.rfq.markdown : '')
    writeTextFile(nodePath.join(folder, '报价明细.csv'), (reportResult.csv && reportResult.csv.quote) || '')
    writeTextFile(nodePath.join(folder, '方案说明书.md'), reportResult.markdown || '')
    writeTextFile(nodePath.join(folder, '方案报告.html'), reportResult.html || '')
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '交互方案') : null
    if (scene) {
      sceneSummaryPatch(scene, {
        cost,
        process: Array.isArray(processInfo.route) ? processInfo.route : [],
        warnings,
        summary: { totalCny: cost.totalCny, leadTimeDays: processInfo.leadTimeDays },
      })
      writeScene(folder, name, scene, warnings)
    }
    const deliverableList = []
    for (const entry of [
      { path: nodePath.join(folder, '报价单.md'), label: '模具报价单' },
      { path: nodePath.join(folder, '供应商询价包.md'), label: '供应商询价包' },
      { path: nodePath.join(folder, '报价明细.csv'), label: '报价明细' },
      { path: sceneFile, label: '五金模具方案交互预览' },
    ]) {
      const deliverable = deliverableOf(workspace, entry.path, entry.label)
      if (deliverable) deliverableList.push(deliverable)
    }
    return {
      ok: true,
      output: '五金模具报价已重算：' + toRel(workspace, folder) + '\n· 订单：' + String(options.quantity) + ' 件；地区：' + String(cost.regionName || options.region) + '；精度：' + String(PRECISION_LABELS[options.precision] || options.precision) + '\n· 总价：' + formatMoney(cost.totalCny) + '（含税，单件摊销 ' + formatMoney(cost.perPartCny) + '）\n· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日' + (args.note ? '\n· 备注：' + String(args.note) : ''),
      durationMs: nowMs() - started,
      deliverables: deliverableList,
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started)
  }
}

function standardPartsTool(args) {
  const started = nowMs()
  try {
    const limit = Math.max(1, Math.min(80, Number(args.limit) || 30))
    const category = String(args.category || '').trim()
    if (!category) {
      const categories = catalog.listPartCategories()
      const regions = catalog.listRegions()
      const lines = ['# 五金模具标准件目录', '', '类别：']
      for (const entry of categories) lines.push('- ' + entry.id + '（' + entry.name + '，' + entry.count + ' 项）')
      lines.push('', '地区费率：' + regions.map((entry) => entry.id + '（' + entry.name + '）').join('、'))
      lines.push('', '板材：' + SHEET_MATERIAL_IDS.join('、'))
      lines.push('', '可按类别编号查询标准件，也可按直径、长度或关键词筛选；板材与模具钢可分别查询参数和参考单价。')
      return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
    }
    if (category === 'sheet-material' || category === 'sheet') {
      const lines = ['# 板材目录', '', '| 牌号 | 名称 | 密度 g/cm³ | 抗剪强度 MPa | 最小折弯半径 | 参考单价 |', '| --- | --- | --- | --- | --- | --- |']
      const materials = typeof catalog.listSheetMaterials === 'function' ? catalog.listSheetMaterials() : []
      for (const material of materials) {
        lines.push('| ' + material.id + ' | ' + material.name + ' | ' + formatNumber(material.densityGCm3, 2) + ' | ' + formatNumber(material.shearStrengthMPa, 0) + ' | ' + formatNumber(material.minBendRadiusFactor, 2) + ' t | ' + formatMoney(material.priceCnyPerKg) + '/kg |')
      }
      return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
    }
    if (category === 'die-steel') {
      const lines = ['# 模具钢目录', '', '| 牌号 | 名称 | 硬度 HRC | 参考单价 | 用途 |', '| --- | --- | --- | --- | --- |']
      const steels = typeof catalog.listDieSteels === 'function' ? catalog.listDieSteels() : []
      for (const steel of steels) {
        lines.push('| ' + steel.id + ' | ' + steel.name + ' | ' + String(steel.hardnessHRC || '') + ' | ' + formatMoney(steel.priceCnyPerKg) + '/kg | ' + String(steel.usage || '') + ' |')
      }
      return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
    }
    const parts = catalog.findParts(category, {
      diameterMm: args.diameterMm,
      lengthMm: args.lengthMm,
      keyword: args.keyword,
      limit,
    })
    if (!Array.isArray(parts) || parts.length === 0) {
      const categories = catalog.listPartCategories().map((entry) => entry.id)
      throw new Error('没有匹配的标准件（类别：' + category + '）；可用类别：' + categories.join('、'))
    }
    const lines = ['# 标准件 · ' + category, '', '| 编号 | 名称 | 规格 | 标准 | 材料 | 参考单价 |', '| --- | --- | --- | --- | --- | --- |']
    for (const part of parts) {
      lines.push('| ' + part.id + ' | ' + part.name + ' | ' + (part.spec || '') + ' | ' + (part.standard || '') + ' | ' + (part.material || '') + ' | ' + formatMoney(part.priceCny) + '/' + (part.unit || '件') + ' |')
    }
    if (args.region) {
      const rates = catalog.getRates(args.region)
      lines.push('', '地区费率（' + rates.name + '）：设计 ' + formatMoney(rates.machines && rates.machines.designCnyPerHour) + '/h，CNC ' + formatMoney(rates.machines && rates.machines.cncCnyPerHour) + '/h，线割 ' + formatMoney(rates.machines && rates.machines.wireCutCnyPerHour) + '/h，试模 ' + formatMoney(rates.machines && rates.machines.tryoutCnyPerHour) + '/h。')
    }
    return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
  } catch (error) {
    return fail(error, nowMs() - started)
  }
}

function referenceTool(args) {
  const started = nowMs()
  try {
    const section = String(args.section || '').trim()
    if (!section || section === 'overview') {
      return { ok: true, output: REFERENCE, durationMs: nowMs() - started }
    }
    const map = { inputs: 1, options: 2, outputs: 3, data: 4, workflow: 5, boundaries: 6, 'process-fit': 8 }
    const index = map[section]
    if (!index) throw new Error('未知章节：' + section + '；可用：overview/inputs/options/outputs/data/workflow/boundaries/process-fit')
    const lines = REFERENCE.split('\n')
    const start = lines.findIndex((line) => line.startsWith('## ' + index + '. '))
    if (start < 0) return { ok: true, output: REFERENCE, durationMs: nowMs() - started }
    let end = lines.length
    for (let cursor = start + 1; cursor < lines.length; cursor += 1) {
      if (lines[cursor].startsWith('## ')) {
        end = cursor
        break
      }
    }
    return { ok: true, output: lines.slice(start, end).join('\n').trim(), durationMs: nowMs() - started }
  } catch (error) {
    return fail(error, started)
  }
}

function wrap(handler) {
  return (args, runCtx) => handler(args || {}, runCtx || {})
}

export function apply(ctx, config) {
  const settings = config && typeof config === 'object' ? config : {}
  const logger = pluginLogger(ctx)
  const pluginDir = ctx && typeof ctx.dir === 'string' ? ctx.dir : ''
  const disposers = []
  const register = (definition, handler) => {
    disposers.push(ctx.tools.register({
      definition,
      run: wrap(handler),
    }))
  }
  register(HARDWARE_TOOL_DEFINITIONS.analyze, (args, runCtx) => analyzeProduct(args, runCtx, settings, logger, pluginDir))
  register(HARDWARE_TOOL_DEFINITIONS.standardParts, (args) => standardPartsTool(args))
  register(HARDWARE_TOOL_DEFINITIONS.scheme, (args, runCtx) => generateScheme(args, runCtx, settings, logger, pluginDir))
  register(HARDWARE_TOOL_DEFINITIONS.build3d, (args, runCtx) => build3dTool(args, runCtx, settings, logger))
  register(HARDWARE_TOOL_DEFINITIONS.drawings2d, (args, runCtx) => drawings2dTool(args, runCtx, settings, logger))
  register(HARDWARE_TOOL_DEFINITIONS.quote, (args, runCtx) => quoteTool(args, runCtx))
  register(HARDWARE_TOOL_DEFINITIONS.simulation, (args, runCtx) => simulationTool(args, runCtx, settings, logger, pluginDir))
  register(HARDWARE_TOOL_DEFINITIONS.reference, (args) => referenceTool(args))
  logger.info('planb-hardware-mold 已激活（五金模具工程：板件分析 / 方案 / 2D 图纸 / 3D 装配 / 仿真 / 工艺 / 报价）', { tools: 8 })
  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch (error) {
        logger.warn('planb-hardware-mold 工具释放失败', error)
      }
    }
  }
}

export default { apply }
