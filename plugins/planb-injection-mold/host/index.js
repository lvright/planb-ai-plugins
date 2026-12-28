/**
 * planb-injection-mold 宿主入口。
 *
 * 八个工具共用一条链路：产品分析 → 模具设计 → 工艺 → 报价 → 2D 图纸 → 3D 装配
 * → 报告 → .mold 交互方案；mold_cae 在已有方案上生成研究级 CAE 输入包与结果报告。
 * 所有产物写入当前会话工作区的 mold/<name>/，不写宿主目录。
 *
 * 口径：设计、工艺与报价都是参数化估算；工具结果里必须保留 warnings、
 * assumptions 与边界，禁止把估算包装成厂商报价或已审签图纸。
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import nodePath from 'node:path'
import * as catalog from './catalog.js'
import { loadVendorCatalog, enrichStandardParts as enrichVendorStandardParts, summarizeVendorCatalog } from './vendor-catalog.js'
import { analyzeInput } from './analyze.js'
import { DEFAULT_OPTIONS, PLASTIC_IDS, applyMechanismDimensions, buildScheme, normalizeOptions } from './scheme.js'
import { buildProcess } from './process.js'
import { buildCost, buildQuote } from './cost.js'
import { contactReview, equipmentChecks, machineLimits, requiresSolid } from './design-review.js'
import { buildReport } from './report.js'
import { buildDrawings } from './drawing.js'
import { MAX_PREVIEW_BYTES, packDrawings, alignmentOf, buildPreview, compactDrawing, costSlice, designSlice, quantizeMesh } from './preview.js'
import { buildPreviewMeshes } from './meshes.js'
import { build3dAssembly, renderDrawingsPdf } from './exporters.js'
import { buildManufacturingDrawings } from './manufacturing-drawings.js'
import { resolvePython } from './python.js'
import { evaluateProcessFit, formatProcessFitText, formatRefusal } from './process-fit.js'
import { validateAssembly } from './assembly-check.js'
import { buildDetailChecks, enrichStandardParts } from './detail-check.js'
import { validateMechanism } from './mechanism-check.js'
import { runCae, summarizeCae } from './cae.js'
import { MOLD_TOOL_DEFINITIONS, REFERENCE } from './tool-definitions.js'

const DEFAULT_SUBDIR = 'mold'
const SCENE_SCHEMA = 'planb-mold/scene/v1'
const REPORT_SCHEMA = 'planb-mold/report/v1'
const PLUGIN_VERSION = '2.6.1'
const DEFAULT_TIMEOUT_SECONDS = 240
const MAX_NAME_LENGTH = 64
const SCENE_FILE_NAME = '模具方案.mold'
const DELIVERABLE_FILES = {
  inputReport: '产品分析说明.md',
  scheme: '方案说明书.md',
  reportHtml: '方案报告.html',
  process: '工艺说明.md',
  quote: '报价单.md',
  rfq: '供应商询价包.md',
  bom: '物料清单.csv',
  standardParts: '标准件清单.csv',
  processCsv: '工艺路线.csv',
  quoteCsv: '报价明细.csv',
}
const PRECISION_TEXT = { standard: '标准级', precision: '精密级', high: '高精密级' }
const DETAIL_TEXT = { machining: '加工级', schematic: '示意级' }
const FORMAT_TEXT = { dxf: '二维图纸', svg: '矢量预览图', pdf: '打印版图纸', png: '图纸图片' }
const SEVERITY_TEXT = { high: '高', medium: '中', low: '低' }
const WALL_METHOD_TEXT = { 'ray-sample': '壁厚分布抽样', '2v/s': '体积/面积估算', extrusion: '按板厚拉伸' }
const STATUS_TEXT = { pass: '通过', warn: '警告', fail: '失败' }
const GATE_TEXT = { direct: '直浇口', side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }

const BOUNDARIES = [
  '只覆盖单色热塑性注塑模；压铸模、冲压模、吹塑/吸塑、双色/包胶与叠模不在范围内。',
  '分型、浇口、冷却与顶出是规则化启发式设计，没有模流/翘曲/冷却时间/结构强度仿真。',
  '二维图纸是参数化或加工级图纸，图框、标题栏、明细表与尺寸可读，但不是经审签的正式模具图，不能直接下发加工。',
  '三维装配是几何示意：产品实体可切出型腔/型芯，布尔失败会降级盒形凹腔；不含公差、配合与螺纹细节。',
  '报价是参数化估算（材料/标准件/工时/费率参考区间），不是厂商报价单，实际价格随地区、供应商与交期波动。',
  '没有试模与模流/翘曲/寿命校核；研究级 CAE 只提供简化温度场下的热弹性趋势与注塑流动分析计算包，不是专业模流签核，量产可行性与安全结论必须由用户/模具厂复核。',
  '加工级只把几何做到开框、孔系、冷却钻孔、浇注切除、标准件实体、干涉间隙与真实投影图纸；真实模流（填充/保压/冷却/翘曲）、真实接触/回弹、电极、CAM 刀路与 GD&T 公差分配未实现，需要专业 CAE 工程师与外部软件复核。',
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

function businessText(value) {
  return String(value == null ? '' : value)
    .replace(/Python/gi, '几何计算环境')
    .replace(/cadquery|OCP|ezdxf|matplotlib|numpy|gmsh|fitz|PyMuPDF/gi, '几何计算组件')
    .replace(/XCAF/gi, '命名装配')
    .replace(/HLR/gi, '真实投影')
    .replace(/\bJSON\b/gi, '数据')
    .replace(/\bschema\b/gi, '文件格式')
    .replace(/report\.json/g, '方案数据')
    .replace(/machining-plan\.json/g, '加工计划')
    .replace(/assembly-report\.json/g, '装配与干涉记录')
    .replace(/parts-manifest\.json/g, '逐件模型清单')
    .replace(/cae-report\.json/g, 'CAE 分析记录')
    .replace(/dataQuality=reference/g, '参考数据')
    .replace(/包围盒/g, '外形尺寸')
    .replace(/planb-injection-mold/g, '注塑模具方案')
}

function friendlyError(error, logger, fallback) {
  const raw = errorMessage(error).trim()
  if (logger && typeof logger.warn === 'function') logger.warn('模具工具执行失败详情', { detail: raw })
  if (!raw) return fallback || '操作未完成，请检查输入后重试。'
  if (/Traceback|File "[^"]+", line \d+|ModuleNotFoundError|ImportError|\bat\s+\S+:\d+:\d+|ENOENT|stderr|stdout/.test(raw)) {
    return fallback || '处理失败，请检查输入文件是否完整、几何计算环境是否可用后重试。'
  }
  return businessText(raw)
}

function fail(error, started, logger) {
  return { ok: false, output: '', error: friendlyError(error, logger), durationMs: Math.max(0, nowMs() - started) }
}

function sanitizeAnalysisText(analysis) {
  if (!analysis || typeof analysis !== 'object') return analysis
  if (Array.isArray(analysis.notes)) analysis.notes = analysis.notes.map((item) => businessText(item))
  if (analysis.source && Array.isArray(analysis.source.warnings)) {
    analysis.source.warnings = analysis.source.warnings.map((item) => businessText(item))
  }
  return analysis
}

function resolveWorkspace(runCtx) {
  const fromContext = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (!fromContext) throw new Error('缺少会话工作区：模具方案必须写入工作区。')
  return nodePath.resolve(fromContext)
}

function isInside(root, target) {
  const relative = nodePath.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !nodePath.isAbsolute(relative))
}

function requireWrite(runCtx) {
  if (runCtx && runCtx.permission === 'readonly') {
    throw new Error('当前是只读权限模式：模具方案需要写工作区，请切换到可写权限后重试。')
  }
}

function safeName(input, fallback) {
  const value = String(input || fallback || '模具方案')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_NAME_LENGTH)
  return value || '模具方案'
}

function fileStem(file) {
  return nodePath.basename(String(file || ''), nodePath.extname(String(file || ''))) || '模具方案'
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
  const fallback = DEFAULT_TIMEOUT_SECONDS
  const seconds = Number.isFinite(amount) && amount >= 30 ? amount : fallback
  return seconds * 1000
}

/** 加工级装配/HLR 出图比示意图慢得多，单独给更长预算，但不超过 15 分钟。 */
function detailTimeoutMs(settings, kind) {
  const base = timeoutMs(settings)
  if (kind === 'assembly') return Math.max(base, 420000)
  if (kind === 'drawings') return Math.max(base, 300000)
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

function summarizeMachining(assemblyReport, drawingsReport, validation, mechanismValidation, detailCheck) {
  const report = assemblyReport && typeof assemblyReport === 'object' ? assemblyReport : null
  if (!report) return null
  const features = report.machining && report.machining.plateFeatures ? report.machining.plateFeatures : {}
  let holes = 0
  let pockets = 0
  let counterbores = 0
  for (const plate of Object.values(features)) {
    if (!plate || typeof plate !== 'object') continue
    holes += Number(plate.holes) || 0
    pockets += Number(plate.pockets) || 0
    counterbores += Number(plate.counterbores) || 0
  }
  const interference = report.interference || {}
  const compensation = report.compensation && typeof report.compensation === 'object' ? report.compensation : null
  const expectedPairs = Array.isArray(interference.expectedContacts) ? interference.expectedContacts : []
  const unexpectedPairs = Array.isArray(interference.unexpected) ? interference.unexpected : []
  const pendingPairs = Array.isArray(interference.needsReview) ? interference.needsReview : []
  const degraded = Boolean(report.degraded || unexpectedPairs.length || pendingPairs.length || !interference.checkedPairs
    || sideCoreWarning(report, mechanismValidation))
  return {
    opening: report.opening || null,
    partsCount: Number(report.partsCount) || 0,
    solidCount: Number(report.solidCount) || 0,
    holes,
    pockets,
    counterbores,
    coolingBores: Number((report.machining && report.machining.coolingBores) || 0),
    gates: Number((report.machining && report.machining.gates) || 0),
    interferencePairs: Number(interference.checkedPairs) || 0,
    unexpectedInterference: unexpectedPairs.length,
    pendingInterference: pendingPairs.length,
    degraded,
    expectedContacts: expectedPairs.length,
    interference: {
      degraded,
      needsReview: pendingPairs,
      checkedPairs: Number(interference.checkedPairs) || 0,
      expectedContacts: expectedPairs,
      unexpected: unexpectedPairs,
      summary: interference.summary && typeof interference.summary === 'object' ? interference.summary : null,
      criterion: (interference.summary && interference.summary.criterion) || '',
    },
    compensation,
    validation: validation && typeof validation === 'object' ? validation : null,
    mechanismValidation: mechanismValidation && typeof mechanismValidation === 'object' ? mechanismValidation : null,
    detailCheck: detailCheck && typeof detailCheck === 'object' ? detailCheck : null,
    detailFeatureSummary: detailCheck && detailCheck.featureSummary ? detailCheck.featureSummary : null,
    drawingsMechanism: drawingsReport && drawingsReport.mechanism && typeof drawingsReport.mechanism === 'object'
      ? drawingsReport.mechanism
      : null,
    timings: {
      assembly: report.timings && typeof report.timings === 'object' ? report.timings : null,
      drawings: drawingsReport && drawingsReport.timings && typeof drawingsReport.timings === 'object' ? drawingsReport.timings : null,
    },
    summary: typeof interference.summary === 'string'
      ? interference.summary
      : (interference.summary && typeof interference.summary === 'object'
        ? '非预期 ' + unexpectedPairs.length + ' 对 / 待复核 ' + pendingPairs.length + ' 对 / 应配合 ' + expectedPairs.length + ' 对'
        : ''),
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
    throw new Error('读取' + label + '失败：' + errorMessage(error))
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(label + '内容无法读取（文件格式异常），请重新生成后再试。')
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
      id: 'mold-' + crypto.createHash('sha1').update(String(file) + stat.size + stat.mtimeMs).digest('hex').slice(0, 12),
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
  const scenePath = nodePath.join(folder, SCENE_FILE_NAME)
  if (!overwrite && (fs.existsSync(reportPath) || fs.existsSync(scenePath))) {
    throw new Error('方案目录已存在：' + nodePath.basename(folder) + '；需要重新生成请确认覆盖已有方案，或换一个方案名。')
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
  if (!summary.interferencePairs) return '· 干涉检查未完成，请复核装配报告'
  return '· 干涉检查：' + summary.interferencePairs + ' 对，非预期 ' + summary.unexpectedInterference
    + ' 对，待复核 ' + summary.pendingInterference + ' 对' + (summary.degraded ? '（装配结果需复核）' : '')
}

function sideCoreWarning(assembly, validation) {
  const engagement = validation?.checks?.find((item) => item.id === 'slider-engagement')
  if (engagement && engagement.status !== 'pass') return engagement.detail
  if (assembly?.machining?.mechanism?.motion?.some(item => item.releaseCheck?.note)) return ''
  const pending = assembly?.sideCoreReview
  return pending?.length ? pending.join('、') + ' 侧型芯行程或轴线待复核，禁止按当前方案开模' : ''
}

function markingSummary(assembly) {
  const marking = assembly?.marking
  if (!marking) return []
  const mark = marking.marks?.[0]
  if (!mark) return ['· 无合适的外露侧面，整套模具未刻字。']
  return ['· 仅在' + mark.name + '外侧刻一处「' + mark.text + '」，字高 ' + mark.heightMm + ' mm，深 ' + mark.depthMm + ' mm。']
}

function geometryReview(assembly, mechanismValidation, design, validation) {
  const messages = equipmentChecks(design, assembly)
    .filter(row => row.status === 'fail')
    .map(row => row.label + '不满足，' + row.detail + '。禁止按当前方案装机。')
  pushWarning(messages, sideCoreWarning(assembly, mechanismValidation))
  for (const check of mechanismValidation?.checks || []) {
    if (check.status === 'fail' && check.id !== 'slider-engagement') {
      messages.push(check.label + '未通过，' + check.detail + ' 禁止按当前方案开模。')
    }
  }
  if (design.parting?.profiled) messages.push('多层壳按实物分型，须复核外缘、筋柱、扣位的脱离方向和局部封胶。')
  else if (design.parting?.rim) messages.push('直壁壳按口沿分型，内外壁为零拔模，须确认拔模、留模侧和顶出条件后方可开模。')
  if (design.gating?.gate?.extensionMm) messages.push('型腔内延伸锥孔直进胶，须复核偏载、浇口痕与凝料脱出。')
  else if (design.gating?.type === 'direct') messages.push('直浇口位于制品外底中央，须确认外观面浇口痕、剪切修整、喷嘴和浇口套锥孔。')
  if (design.parting?.rim && !['direct', 'hot-runner'].includes(design.gating?.type)) {
    messages.push('须另行设计冷流道绕开凸起型芯，浇口连通性未经确认，禁止开模。')
  }
  for (const row of validation?.checks || []) {
    if (row.status === 'fail' || row.blocking) pushWarning(messages, row.label + '，' + row.detail)
  }
  if (!assembly) return messages
  if (assembly.lifterReview?.length) messages.push('斜顶扫掠待复核，禁止开模。' + assembly.lifterReview.join('、'))
  const unreachable = assembly.compensation?.ejectorPinTops?.unreachable
  if (unreachable) messages.push('有 ' + unreachable + ' 支顶针未验证端面接触，禁止按当前方案开模。')
  messages.push(...contactReview(assembly))
  if (assembly.cavityVerification?.status !== 'verified') {
    messages.push('产品型腔切除未验证，须补充有效的单实体三维模型并复核分型')
  }
  if (!assembly.stepVerification?.valid) messages.push('装配三维模型未通过回读校核')
  if (!assembly.interference?.checkedPairs) messages.push('干涉检查未完成，请复核装配报告')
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
  const base = String((analysis && analysis.source && analysis.source.base) || '') === '2d' ? '二维图纸' : '三维模型'
  const lines = [
    '# 产品分析 · ' + String((analysis && analysis.source && analysis.source.name) || '产品'),
    '',
    '- 来源：' + String((analysis && analysis.source && analysis.source.file) || '') + '（' + base + '）',
    '- 外形尺寸：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.z) + ' mm',
    '- 体积 / 重量：' + formatNumber(Number(product.volumeMm3) / 1000, 2) + ' cm³ / ' + formatNumber(product.weightG, 1) + ' g',
    '- 投影面积：' + formatNumber(Number(product.projectedAreaMm2) / 100, 1) + ' cm²',
    '- 等效壁厚：' + formatNumber(product.wallThicknessMm && product.wallThicknessMm.min, 2) + '–' + formatNumber(product.wallThicknessMm && product.wallThicknessMm.mean, 2) + ' mm（' + (WALL_METHOD_TEXT[String((product.wallThicknessMm && product.wallThicknessMm.method) || '')] || '采样估算') + '）',
    '- 拔模角：最小 ' + formatNumber(product.draftDeg && product.draftDeg.min, 1) + '°，平均 ' + formatNumber(product.draftDeg && product.draftDeg.mean, 1) + '°',
    '- 孔：' + ((product.holes && product.holes.length) || 0) + ' 个；倒扣候选：' + ((product.undercuts && product.undercuts.length) || 0) + ' 个',
    '',
    '## DFM 风险',
    '',
  ]
  const risks = Array.isArray(analysis && analysis.risks) ? analysis.risks : []
  if (risks.length === 0) lines.push('- 未发现高置信度 DFM 风险（不代表可以直接开模，仍需人工评审）。')
  for (const risk of risks) {
    lines.push('- [' + (SEVERITY_TEXT[String(risk.severity || 'medium')] || '中') + '] ' + String(risk.title || '') + '：' + String(risk.detail || '') + (risk.suggestion ? '；建议：' + risk.suggestion : ''))
  }
  const processFit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  if (processFit) {
    lines.push('', '## 工艺可行性', '')
    const verdictText = processFit.verdict === 'not-recommended' ? '不建议用注塑模' : (processFit.verdict === 'conditional' ? '有条件通过' : '常规适合')
    lines.push('- 判定：' + verdictText + '（' + String(processFit.summary || '') + '）')
    lines.push('- 材料：' + String((processFit.material && processFit.material.display) || '未提供') + '；产品类型：' + String(processFit.productTypeLabel || processFit.productType || '自动'))
    for (const item of Array.isArray(processFit.blockers) ? processFit.blockers : []) lines.push('- [硬性限制] ' + String(item.title || '') + '：' + String(item.detail || ''))
    for (const item of Array.isArray(processFit.cautions) ? processFit.cautions : []) lines.push('- [' + (SEVERITY_TEXT[String(item.severity || 'medium')] || '中') + '] ' + String(item.title || '') + '：' + String(item.detail || ''))
    const alternatives = Array.isArray(processFit.alternatives) ? processFit.alternatives : []
    if (alternatives.length > 0) lines.push('- 替代工艺建议：' + alternatives.join('；'))
  }
  lines.push('', '## 假设与警告', '')
  const allWarnings = [...(warnings || []), ...((analysis && analysis.source && analysis.source.warnings) || [])].map((item) => businessText(item))
  if (allWarnings.length === 0) lines.push('- 无')
  for (const warning of allWarnings) lines.push('- ' + String(warning))
  return lines.join('\n') + '\n'
}

function analysisSummaryText(analysis, warnings, folderRel) {
  const product = (analysis && analysis.product) || {}
  const lines = [
    '产品分析完成：' + folderRel,
    '· 分析说明：' + folderRel + '/input/' + DELIVERABLE_FILES.inputReport,
    '· 外形尺寸：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.z) + ' mm',
    '· 体积 / 重量：' + formatNumber(Number(product.volumeMm3) / 1000, 2) + ' cm³ / ' + formatNumber(product.weightG, 1) + ' g；投影面积 ' + formatNumber(Number(product.projectedAreaMm2) / 100, 1) + ' cm²',
    '· 等效壁厚：' + formatNumber(product.wallThicknessMm && product.wallThicknessMm.min, 2) + ' mm（最小）；拔模角：' + formatNumber(product.draftDeg && product.draftDeg.min, 1) + '°（最小）',
    '· 孔：' + ((product.holes && product.holes.length) || 0) + ' 个；倒扣候选：' + ((product.undercuts && product.undercuts.length) || 0) + ' 个',
    '· DFM 风险：' + ((analysis && analysis.risks && analysis.risks.length) || 0) + ' 项',
  ]
  const fit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  if (fit) {
    const verdictText = fit.verdict === 'not-recommended' ? '不建议用注塑模（后续不会再生成方案）' : (fit.verdict === 'conditional' ? '有条件通过（' + ((fit.cautions && fit.cautions.length) || 0) + ' 项注意）' : '常规适合')
    lines.push('· 工艺可行性：' + verdictText)
    if (fit.verdict === 'not-recommended') {
      lines.push('', formatProcessFitText(fit))
      lines.push('', '后续不会生成模具方案（未生成任何模具文件）；请按上面的替代工艺与用户确认。')
      return lines.join('\n')
    }
  }
  if (warnings && warnings.length) lines.push('· 警告：' + warnings.slice(0, 3).map((item) => businessText(item)).join('；'))
  lines.push('', '下一步：确认材料、订单数量、精度要求与厂区费率后，即可生成模具方案。')
  return lines.join('\n')
}

function writeDrawingsToDisk(folder, sheets, warnings) {
  const meta = []
  const drawingsDir = nodePath.join(folder, 'drawings')
  for (const sheet of Array.isArray(sheets) ? sheets : []) {
    const base = nodePath.join(drawingsDir, String(sheet.fileBase || sheet.id || 'drawing'))
    try {
      if (typeof sheet.dxf === 'string' && sheet.dxf.trim() !== '') {
        mkdirp(drawingsDir)
        fs.writeFileSync(base + '.dxf', sheet.dxf, 'utf8')
      }
      if (typeof sheet.svg === 'string' && sheet.svg.trim() !== '') {
        mkdirp(drawingsDir)
        fs.writeFileSync(base + '.svg', sheet.svg, 'utf8')
      }
    } catch (error) {
      pushWarning(warnings, '图纸写入失败：' + errorMessage(error))
      continue
    }
    meta.push({
      id: String(sheet.id || sheet.fileBase || ''),
      fileBase: String(sheet.fileBase || sheet.id || ''),
      title: String(sheet.title || ''),
      sheetSize: String(sheet.sheetSize || ''),
      widthMm: Number(sheet.widthMm) || 0,
      heightMm: Number(sheet.heightMm) || 0,
      dxf: sheet.dxf ? 'drawings/' + String(sheet.fileBase || sheet.id) + '.dxf' : '',
      svg: sheet.svg ? 'drawings/' + String(sheet.fileBase || sheet.id) + '.svg' : '',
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
      category: String(part.category || 'other'),
      role: String(part.role || ''),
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

function scenePathOf(folder) {
  return nodePath.join(folder, SCENE_FILE_NAME)
}

function loadReport(workspace, value) {
  const target = resolveWorkspacePath(workspace, value, '方案文件')
  if (!fs.existsSync(target)) throw new Error('方案文件不存在：' + toRel(workspace, target))
  const extension = nodePath.extname(target).toLowerCase()
  const folder = nodePath.dirname(target)
  let reportPath = ''
  let name = ''
  if (extension === '.mold') {
    name = nodePath.basename(folder) || '模具方案'
    reportPath = nodePath.join(folder, 'report.json')
    if (!fs.existsSync(reportPath)) {
      throw new Error('方案文件缺少同目录的方案数据，可能已被移动；请重新生成方案后再试。')
    }
  } else if (nodePath.basename(target).toLowerCase() === 'report.json') {
    reportPath = target
    name = nodePath.basename(folder) || '模具方案'
  } else {
    throw new Error('只接受模具方案文件或其同目录的方案数据：' + toRel(workspace, target))
  }
  const report = readJsonFile(reportPath, '方案报告')
  if (!report || report.schema !== REPORT_SCHEMA) {
    throw new Error('方案数据不是可用的注塑模具方案记录：' + toRel(workspace, reportPath))
  }
  return { report, reportPath, folder, name: safeName(report.name || name) }
}

function sceneSummaryPatch(scene, patch) {
  if (!scene || typeof scene !== 'object') return scene
  if (patch.parts) scene.parts = patch.parts
  if (patch.drawings) scene.drawings = patch.drawings
  if (patch.cost) scene.cost = patch.cost
  if (patch.process) scene.process = patch.process
  if (patch.artifacts) scene.artifacts = patch.artifacts
  if (patch.warnings) {
    scene.warnings = Array.isArray(scene.warnings) ? scene.warnings : []
    for (const warning of patch.warnings) pushWarning(scene.warnings, warning)
  }
  if (patch.summary && scene.summary) scene.summary = { ...scene.summary, ...patch.summary }
  return scene
}

function writeScene(folder, name, scene, warnings) {
  const file = scenePathOf(folder)
  const drawings = (scene.drawings || []).map((sheet) => ({ ...sheet, svg: compactDrawing(sheet.svg) }))
  const embedded = drawings.length > 5 ? packDrawings(drawings) : drawings
  const text = JSON.stringify({ ...scene, drawings: embedded }) + '\n'
  const bytes = Buffer.byteLength(text, 'utf8')
  fs.writeFileSync(file, text, 'utf8')
  if (bytes > MAX_PREVIEW_BYTES) {
    pushWarning(warnings, '方案预览超过 2 MB（' + Math.round(bytes / 1024) + ' KB），可能无法在预览中打开；可减少腔数或重新生成。')
  }
  return { file, bytes }
}

async function analyzeProduct(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const inputPath = resolveWorkspacePath(workspace, args.path, '产品图纸')
    if (!fs.existsSync(inputPath)) throw new Error('找不到产品图纸：' + toRel(workspace, inputPath))
    const name = safeName(args.name || fileStem(inputPath), '产品')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    prepareFolder(folder, false)
    const python = resolvePython(settings, logger)
    const result = await analyzeInput(
      { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, orientation: args.orientation, name },
      { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
    )
    if (!result || result.ok !== true) throw new Error((result && result.error) || '产品分析失败')
    const analysis = sanitizeAnalysisText(result.analysis)
    const fit = evaluateProcessFit({
      analysis,
      options: { material: args.material, quantity: args.quantity, precision: args.precision },
      rawMaterial: args.material,
      productType: args.productType,
      quantity: args.quantity,
      name: analysis && analysis.source ? analysis.source.name : name,
      warnings: result.warnings || [],
    })
    analysis.processFit = fit
    const inputDir = nodePath.join(folder, 'input')
    mkdirp(inputDir)
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    const reportFile = nodePath.join(inputDir, DELIVERABLE_FILES.inputReport)
    writeTextFile(reportFile, inputReportMarkdown(analysis, result.warnings))
    const deliverables = []
    const deliverable = deliverableOf(workspace, reportFile, '产品分析说明（尺寸、壁厚、DFM 风险与工艺可行性）')
    if (deliverable) deliverables.push(deliverable)
    return {
      ok: true,
      output: analysisSummaryText(analysis, [...(result.warnings || []), ...((analysis.source && analysis.source.warnings) || [])], toRel(workspace, folder)),
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    return fail(error, started, logger)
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
      if (['step', 'stp', 'iges', 'igs'].includes(analysis.source?.format) && !analysis.product?.geometry?.sourceFaceCount) {
        throw new Error('旧版分析缺少原始成型面与开口记录，请用产品实体重新分析，不能沿用旧分型。')
      }
      folder = nodePath.dirname(nodePath.dirname(analysisPath))
      if (nodePath.basename(folder) === 'input') folder = nodePath.dirname(folder)
      const folderName = nodePath.basename(folder)
      name = safeName(args.name || folderName, '模具方案')
      if (name !== folderName) {
        throw new Error('已有分析结果属于目录 ' + folderName + '，方案名必须与目录一致；或改用产品图纸重新分析生成新方案。')
      }
      ensureSchemeNotGenerated(folder, name, overwrite)
      if (overwrite && fs.existsSync(folder)) {
        throw new Error('分析结果位于方案目录内，不能覆盖重建；请改用产品图纸从头生成，或换一个方案名。')
      }
    } else if (args.path) {
      const inputPath = resolveWorkspacePath(workspace, args.path, '产品图纸')
      if (!fs.existsSync(inputPath)) throw new Error('找不到产品图纸：' + toRel(workspace, inputPath))
      name = safeName(args.name || fileStem(inputPath), '模具方案')
      folder = nodePath.join(workspace, subdir, name)
      folderExistedBefore = fs.existsSync(folder)
      ensureSchemeNotGenerated(folder, name, overwrite)
      prepareFolder(folder, overwrite)
      const python = resolvePython(settings, logger)
      const analyzed = await analyzeInput(
        { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, orientation: args.orientation, name },
        { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
      )
      if (!analyzed || analyzed.ok !== true) throw new Error((analyzed && analyzed.error) || '产品分析失败')
      analysis = sanitizeAnalysisText(analyzed.analysis)
      for (const warning of analyzed.warnings || []) pushWarning(warnings, warning)
    } else {
      throw new Error('需要提供产品图纸，或已有产品分析结果（二选一）。')
    }
    for (const warning of (analysis.source && analysis.source.warnings) || []) pushWarning(warnings, warning)
    const inputDir = nodePath.join(folder, 'input')
    mkdirp(inputDir)
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    writeTextFile(nodePath.join(inputDir, DELIVERABLE_FILES.inputReport), inputReportMarkdown(analysis, warnings))

    const options = normalizeOptions({
      material: args.material || settings.defaultMaterial,
      region: args.region || settings.region,
      detail: settings.detailLevel || 'machining',
      ...(args.options && typeof args.options === 'object' ? args.options : {}),
      ...optionsFromArgs(args),
    })

    const rawMaterial = args.material
      || (args.options && typeof args.options === 'object' ? args.options.material : '')
      || (analysis.processFit && analysis.processFit.material && analysis.processFit.material.input)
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
    writeTextFile(nodePath.join(inputDir, DELIVERABLE_FILES.inputReport), inputReportMarkdown(analysis, warnings))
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
    if (!schemeResult || !schemeResult.design) throw new Error('模具设计计算未返回有效方案，请检查产品分析与输入参数。')
    const design = schemeResult.design
    design.machineLimits = machineLimits(args.machineLimits ?? args.options?.machineLimits)
    let vendorCatalog = null
    let vendorCatalogSummary = null
    try {
      vendorCatalog = loadVendorCatalog(settings.vendorCatalogPath)
      for (const warning of vendorCatalog.warnings || []) pushWarning(warnings, warning)
      if (vendorCatalog.entries.length && Array.isArray(design.standardParts)) {
        const enriched = enrichVendorStandardParts(design.standardParts, vendorCatalog)
        if (enriched.matched > 0) {
          design.standardParts = enriched.rows
          pushWarning(warnings, '供应商目录匹配 ' + enriched.matched + ' 个标准件，已补充规格与来源信息')
        }
      }
      vendorCatalogSummary = summarizeVendorCatalog(vendorCatalog)
    } catch (error) {
      pushWarning(warnings, '供应商标准件目录读取失败：' + businessText(error instanceof Error ? error.message : String(error)))
    }
    for (const warning of schemeResult.warnings || []) pushWarning(warnings, warning)
    const processResult = buildProcess({ analysis, design, options, catalog })
    if (!processResult || !processResult.process) throw new Error('模具工艺计算未返回有效结果，请检查设计方案。')
    const processInfo = processResult.process
    for (const warning of processResult.warnings || []) pushWarning(warnings, warning)
    const costResult = buildCost({ analysis, design, process: processInfo, options, catalog })
    if (!costResult || !costResult.cost) throw new Error('模具报价计算未返回有效结果，请检查设计方案。')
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
          suggestion: Array.isArray(caution.alternatives) && caution.alternatives.length > 0 ? caution.alternatives.join('；') : '需要工艺/注塑模具工程师确认',
        })
      }
      pushWarning(warnings, '工艺可行性注意：' + (processFit.cautions || []).map((item) => item.title).join('；'))
    }
    const risks = dedupeRisks(riskItems)

    const detailRequested = effectiveDetail(options, settings)
    let detailEffective = 'schematic'
    const python = resolvePython(settings, logger)
    const threeDir = nodePath.join(folder, '3d')
    const partsDir = nodePath.join(threeDir, 'parts')

    // 实体输入不能因分型失败而悄悄改用示意装配，否则内部结构和加工图会同时失真。
    checkPartingMode(detailRequested, analysis)
    const requireSolid = detailRequested === 'machining' && requiresSolid(analysis)
    if (requireSolid && options.build3d === false && options.build2d !== false) {
      throw new Error('实体加工图需要逐件模型，请开启三维装配生成后重试。')
    }
    const meshFallback = requireSolid && options.build3d !== false ? null : buildPreviewMeshes({ analysis, design })
    for (const warning of (meshFallback && meshFallback.warnings) || []) pushWarning(warnings, warning)
    let parts = Array.isArray(meshFallback && meshFallback.parts) ? meshFallback.parts : []
    let threeFiles = {}
    let assemblyReport = null
    let schematicMarking = null
    let machiningPlanPath = ''
    if (options.build3d !== false) {
      if (python.command) {
        if (detailRequested === 'machining') {
          const three = await build3dAssembly({
            detail: 'machining',
            design,
            analysis,
            name,
            outDir: threeDir,
            workDir: folder,
            pythonPath: python.command,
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
            if (requireSolid) throw new Error(businessText(three?.error || '分型及镶件生成失败') + '。未改用示意装配，请核对开模方向、分型和抽芯。')
            pushWarning(warnings, '加工级三维装配生成失败，已回退示意装配：' + businessText((three && three.error) || '未知原因'))
          }
        }
        if (detailEffective !== 'machining') {
          const legacy = await build3dAssembly({
            design,
            analysis,
            name,
            outDir: threeDir,
            workDir: folder,
            pythonPath: python.command,
            timeoutMs: Math.max(timeoutMs(settings), 240000),
            logger,
          })
          if (legacy && legacy.ok) {
            if (Array.isArray(legacy.parts) && legacy.parts.length > 0) parts = legacy.parts
            threeFiles = legacy.files || {}
            schematicMarking = legacy.marking || null
            for (const warning of legacy.warnings || []) pushWarning(warnings, warning)
          } else {
            pushWarning(warnings, '三维装配导出降级为示意几何：' + businessText((legacy && legacy.error) || '没有可用的三维数据'))
          }
        }
      } else {
        if (requireSolid) throw new Error('无法校核产品实体，请配置三维几何计算环境后重试。')
        pushWarning(warnings, '未检测到可用的三维几何计算环境：三维预览使用示意几何，三维装配模型跳过；补齐几何环境后可重建。')
      }
    }

    let machiningPlan = null
    if (machiningPlanPath) {
      try {
        machiningPlan = readJsonFile(machiningPlanPath, '加工计划')
      } catch (error) {
        pushWarning(warnings, '加工计划读取失败，结构校核跳过：' + businessText(errorMessage(error)))
      }
    }
    if (machiningPlan) {
      applyMechanismDimensions(design, machiningPlan, catalog)
      Object.assign(cost, buildCost({ analysis, design, process: processInfo, options, catalog }).cost)
    }

    // 2D 图纸：加工级用 HLR 视图 + DXF DIMENSION；失败回退 JS 示意图纸
    let drawingSheets = []
    let drawingMeta = []
    let drawingsReport = null
    let drawingsForPreview = []
    if (options.build2d !== false) {
      let usedManufacturing = false
      if (detailEffective === 'machining' && machiningPlanPath && python.command) {
        const man = await buildManufacturingDrawings({
          name,
          design,
          analysis,
          options,
          machiningPlanPath,
          partsDir,
          assemblyStepPath: threeFiles.step || '',
          outDir: nodePath.join(folder, 'drawings'),
          pythonPath: python.command,
          timeoutMs: detailTimeoutMs(settings, 'drawings'),
          logger,
        })
        if (man && man.ok && Array.isArray(man.sheets) && man.sheets.length > 0) {
          usedManufacturing = true
          drawingSheets = man.sheets
          drawingsReport = man.report || null
          drawingMeta = l3SheetsToMeta(workspace, folder, man.sheets)
          for (const warning of man.warnings || []) pushWarning(warnings, warning)
        } else {
          if (requireSolid) throw new Error(businessText(man?.error || '实体加工图生成失败') + '。已停止出图，请核对逐件模型及绘图环境。')
          pushWarning(warnings, '加工级二维图纸生成失败，已回退示意图纸：' + businessText((man && man.error) || '未知原因'))
        }
      }
      if (!usedManufacturing && requireSolid) throw new Error('加工图需要有效的加工计划与逐件实体。')
      if (!usedManufacturing) {
        const drawingResult = buildDrawings({ name, options, analysis, design, process: processInfo, cost })
        const jsSheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
        for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
        if (jsSheets.length === 0) pushWarning(warnings, '二维图纸生成失败或为空，方案仍包含物料清单、工艺、报价与三维预览。')
        drawingMeta = writeDrawingsToDisk(folder, jsSheets, warnings)
        drawingSheets = jsSheets
      }
      drawingsForPreview = readPreviewDrawings(workspace, folder, drawingMeta)
    }

    // 2D DXF → PDF/PNG：加工图由 Python 直接出 PDF/PNG；只有示意图纸需要额外转换
    const pdfFiles = []
    if (drawingsReport) {
      for (const sheet of drawingMeta) {
        if (!sheet.pdf) continue
        pdfFiles.push({ id: sheet.id, pdf: drawingFileAbs(workspace, folder, sheet.pdf),
          png: sheet.png ? drawingFileAbs(workspace, folder, sheet.png) : '' })
      }
    } else if (options.buildPdf !== false && drawingMeta.length > 0 && python.command) {
      const pdf = await renderDrawingsPdf({
        drawings: drawingSheets,
        outDir: nodePath.join(folder, 'drawings'),
        pythonPath: python.command,
        timeoutMs: timeoutMs(settings),
        logger,
      })
      if (pdf && pdf.ok) {
        for (const file of pdf.files || []) pdfFiles.push(file)
      } else {
        pushWarning(warnings, '图纸打印版转换跳过：' + businessText((pdf && pdf.error) || '未知原因'))
      }
      for (const warning of (pdf && pdf.warnings) || []) pushWarning(warnings, warning)
    }

    const reportPath = nodePath.join(folder, 'report.json')
    const sceneFile = scenePathOf(folder)
    const inputReportFile = nodePath.join(folder, 'input', DELIVERABLE_FILES.inputReport)
    const schemeMd = nodePath.join(folder, DELIVERABLE_FILES.scheme)
    const reportHtml = nodePath.join(folder, DELIVERABLE_FILES.reportHtml)
    const processMd = nodePath.join(folder, DELIVERABLE_FILES.process)
    const quoteMd = nodePath.join(folder, DELIVERABLE_FILES.quote)
    const rfqMd = nodePath.join(folder, DELIVERABLE_FILES.rfq)
    const bomCsv = nodePath.join(folder, DELIVERABLE_FILES.bom)
    const standardCsv = nodePath.join(folder, DELIVERABLE_FILES.standardParts)
    const processCsv = nodePath.join(folder, DELIVERABLE_FILES.processCsv)
    const quoteCsv = nodePath.join(folder, DELIVERABLE_FILES.quoteCsv)

    const drawingArtifacts = []
    const drawingSeen = new Set()
    for (const sheet of drawingMeta) {
      for (const [format, relative] of [['dxf', sheet.dxf], ['svg', sheet.svg], ['pdf', sheet.pdf], ['png', sheet.png]]) {
        if (!relative) continue
        const file = drawingFileAbs(workspace, folder, relative)
        if (!file || drawingSeen.has(file)) continue
        drawingSeen.add(file)
        drawingArtifacts.push({ path: file, id: sheet.id + '-' + format, label: sheet.title + '（' + (FORMAT_TEXT[format] || '图纸') + '）', format })
      }
    }
    const artifacts = artifactList(workspace, [
      { path: sceneFile, id: 'scene', label: '注塑模具交互方案', format: 'mold' },
      { path: inputReportFile, id: 'input-report', label: '产品分析说明', format: 'md' },
      { path: schemeMd, id: 'scheme', label: '方案说明书', format: 'md' },
      { path: reportHtml, id: 'report-html', label: '方案报告', format: 'html' },
      { path: quoteMd, id: 'quote', label: '报价单', format: 'md' },
      { path: processMd, id: 'process-md', label: '工艺说明', format: 'md' },
      { path: rfqMd, id: 'rfq', label: '供应商询价包', format: 'md' },
      ...drawingArtifacts,
      ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' 打印版图纸', format: 'pdf' })),
      { path: threeFiles.step || nodePath.join(threeDir, '模具装配.step'), id: '3d-step', label: '模具装配三维模型', format: 'step' },
      { path: threeFiles.stl || nodePath.join(threeDir, '模具装配.stl'), id: '3d-stl', label: '模具装配轻量模型', format: 'stl' },
      { path: threeFiles.isometricSvg || nodePath.join(threeDir, '等轴测图.svg'), id: '3d-svg', label: '等轴测图', format: 'svg' },
      { path: bomCsv, id: 'bom', label: '物料清单', format: 'csv' },
      { path: standardCsv, id: 'standard-parts', label: '标准件清单', format: 'csv' },
      { path: processCsv, id: 'process', label: '工艺路线', format: 'csv' },
      { path: quoteCsv, id: 'quote-csv', label: '报价明细', format: 'csv' },
    ], { requireExisting: false })

    const assemblyValidation = assemblyReport && machiningPlan
      ? validateAssembly({ design, plan: machiningPlan, assemblyReport })
      : null
    if (assemblyValidation) {
      for (const warning of (assemblyValidation.checks || []).filter((item) => item.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '结构校核[' + (STATUS_TEXT[warning.status] || warning.status) + '] ' + String(warning.label) + '：' + String(warning.detail))
      }
    }
    // 机构校核在加工计划生成后执行：滑块/斜顶/热流道/冷却的行程、间隙与 BOM 一致性
    const mechanismValidation = machiningPlan
      ? validateMechanism({ design, plan: machiningPlan, assemblyReport, analysis })
      : null
    if (mechanismValidation) {
      for (const warning of (mechanismValidation.checks || []).filter((item) => item.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '机构校核[' + (STATUS_TEXT[warning.status] || warning.status) + '] ' + String(warning.label) + '：' + String(warning.detail))
      }
    }
    // P1 标准件元数据回填 + P2/P3 细节校核：只补字段与检查项，不改设计数量/单价/金额
    let detailCheck = null
    if (machiningPlan) {
      const enriched = enrichStandardParts(design, machiningPlan)
      if (enriched.enriched > 0) {
        pushWarning(warnings, '标准件信息已补充 ' + enriched.enriched + ' / ' + enriched.rows + ' 行（规格、标准号与配合为参考值）')
      }
      detailCheck = buildDetailChecks({ design, plan: machiningPlan, assemblyReport, mechanismValidation })
      for (const item of (detailCheck.checks || []).filter((entry) => entry.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '细节校核[' + (STATUS_TEXT[item.status] || item.status) + '] ' + String(item.label) + '：' + String(item.detail))
      }
    }
    const drawingDetail = options.build2d === false ? 'disabled' : !drawingMeta.length ? 'missing'
      : drawingsReport ? 'machining' : 'schematic'
    const review = geometryReview(assemblyReport, mechanismValidation, design, assemblyValidation)
    if (assemblyReport?.transfer?.review) {
      risks.unshift({ severity: 'high', code: 'parting-transfer', title: '成型面与开模干涉待处理',
        detail: contactReview(assemblyReport).join(' '),
        suggestion: '按坐标确认倒扣区域，分拆滑块与活动镶件，重新核对开模和顶出。' })
    }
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
      assemblyValidation,
      mechanismValidation,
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
        validation: assemblyValidation,
        mechanismValidation,
        detailCheck,
        detailFeatureSummary: detailCheck ? detailCheck.featureSummary : null,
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
      assemblyValidation,
      mechanismValidation,
      detailCheck,
      manufacturing: reportData.manufacturing,
      warnings,
    })
    if (!reportResult || typeof reportResult.markdown !== 'string') throw new Error('方案报告生成未返回有效内容，请稍后重试。')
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

    const previewMachiningSummary = summarizeMachining(assemblyReport, drawingsReport, assemblyValidation, mechanismValidation, detailCheck)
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
      manufacturing: previewMachiningSummary,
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
    pushDeliverable(sceneFile, '注塑模具交互方案（右侧预览：概览 / 三维 / 二维图纸 / 工艺 / 报价 / 风险）')
    pushDeliverable(inputReportFile, '产品分析说明')
    pushDeliverable(schemeMd, '方案说明书')
    pushDeliverable(reportHtml, '方案报告')
    if (drawingMeta[0] && drawingMeta[0].dxf) pushDeliverable(nodePath.join(folder, drawingMeta[0].dxf), '模具总装图')
    if (drawingMeta[1] && drawingMeta[1].dxf) pushDeliverable(nodePath.join(folder, drawingMeta[1].dxf), '型腔镶件图')
    if (drawingMeta.length > 5) {
      for (const sheet of drawingMeta.slice(5)) {
        for (const format of ['pdf', 'dxf']) {
          if (sheet[format]) pushDeliverable(drawingFileAbs(workspace, folder, sheet[format]), sheet.title)
        }
      }
    }
    pushDeliverable(threeFiles.step || nodePath.join(threeDir, '模具装配.step'), '模具装配三维模型')
    pushDeliverable(processMd, '工艺说明')
    pushDeliverable(processCsv, '工艺路线')
    pushDeliverable(bomCsv, '物料清单')
    pushDeliverable(standardCsv, '标准件清单')
    pushDeliverable(quoteMd, '报价单')
    pushDeliverable(quoteCsv, '报价明细')
    if (cost.rfq && cost.rfq.markdown) pushDeliverable(rfqMd, '供应商询价包（含物料清单与费用摘要、技术与交付要求）')

    const cavity = design.cavity || {}
    const moldBase = design.moldBase || {}
    const gating = design.gating || {}
    const cooling = design.cooling || {}
    const ejection = design.ejection || {}
    const machiningSummary = summarizeMachining(assemblyReport, drawingsReport, assemblyValidation, mechanismValidation, detailCheck)
    const lines = [
      '模具方案已生成：' + toRel(workspace, folder),
      ...review.map((note) => '· 复核：' + note),
      ...markingSummary(assemblyReport || { marking: schematicMarking }),
      '· 工艺可行性：' + (processFit.verdict === 'conditional' ? '有条件通过（' + (processFit.cautions || []).length + ' 项注意，需专项评审，不可直接开模）' : (processFit.verdict === 'suitable' ? '常规适合' : '不建议')),
      '· 产品：' + formatNumber(design.product && design.product.lengthMm) + ' × ' + formatNumber(design.product && design.product.widthMm) + ' × ' + formatNumber(design.product && design.product.heightMm) + ' mm，材料 ' + String((design.product && design.product.materialName) || options.material) + '，投影面积 ' + formatNumber((design.product && design.product.projectedAreaCm2) || 0) + ' cm²',
      '· 型腔：' + String(cavity.count || 0) + ' 腔（' + String(cavity.layout || '') + '），模架 ' + String(moldBase.brand || '') + ' ' + String(moldBase.code || '') + '（' + formatNumber(moldBase.wMm) + ' × ' + formatNumber(moldBase.lMm) + ' mm），A/B 板 ' + formatNumber(moldBase.plateStack && moldBase.plateStack.cavityPlateMm) + '/' + formatNumber(moldBase.plateStack && moldBase.plateStack.corePlateMm) + ' mm',
      '· 浇注：' + (GATE_TEXT[String(gating.type || '')] || String(gating.type || '')) + '（' + String(gating.gate && gating.gate.kind) + '）；冷却：' + String((cooling.circuits && cooling.circuits.length) || 0) + ' 回路 Φ' + formatNumber(cooling.diameterMm) + '；顶出：' + String((ejection.pinSummary && ejection.pinSummary.count) || 0) + ' 支 Φ' + formatNumber(ejection.pinSummary && ejection.pinSummary.diaMm) + ' 顶针',
      '· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日；报价：' + formatMoney(cost.totalCny) + '（含税，单腔摊销 ' + formatMoney(cost.perCavityCny) + '）',
      '· 几何：' + (options.build3d === false ? '未请求三维装配' :
        assemblyReport?.transfer?.review ? '精密分型评审模型，脱模或贴合待核，禁止直接开模' :
        detailEffective !== 'machining' ? '示意级' : assemblyReport?.stepVerification?.valid
          ? '加工级几何，回读校核通过' : '加工级几何，回读校核待复核'),
      ...(assemblyReport?.transfer?.cavities || []).map(row => '· ' + row.id.replace(/^product-/, '腔位 ') +
        ' 制品回读 ' + row.faces + ' 面、' + row.edges + ' 边，采样 ' + row.sampled + ' 面，型芯侧 ' +
        row.core + ' 处、型腔侧 ' + row.cavity + ' 处。'),
      '· 制图：' + ({ disabled: '未请求图纸', missing: '出图失败', forming: '成形参考图',
        machining: '加工图（真实投影尺寸标注）', schematic: '示意图纸' })[drawingDetail],
      '· 结构校核：' + (assemblyValidation ? ('通过 ' + assemblyValidation.summary.pass + ' / 警告 ' + assemblyValidation.summary.warn + ' / 失败 ' + assemblyValidation.summary.fail) : '未执行（无加工计划）'),
      '· 机构校核：' + (mechanismValidation
        ? ('滑块 ' + mechanismValidation.mechanism.sliderCount + ' / 斜顶 ' + mechanismValidation.mechanism.lifterCount
          + ' / 热喷嘴 ' + mechanismValidation.mechanism.nozzleCount + ' / 隔水片 ' + mechanismValidation.mechanism.baffleCount
          + ' / 集水块 ' + mechanismValidation.mechanism.junctionBlockCount
          + '；通过 ' + mechanismValidation.summary.pass + ' / 警告 ' + mechanismValidation.summary.warn + ' / 失败 ' + mechanismValidation.summary.fail
          + (mechanismValidation.mechanism.minSliderClearanceMm !== null ? '；全行程最小间隙 ' + mechanismValidation.mechanism.minSliderClearanceMm + ' mm' : ''))
        : '未执行（无加工计划）'),
      '· 二维图纸：' + String(drawingMeta.length) + ' 张；三维装配：' + (threeFiles.step ? '模具装配三维模型与轻量模型' : '示意网格（未启用三维计算环境）'),
      ...(machiningSummary ? [
        '· 加工特征：孔 ' + machiningSummary.holes + ' / 沉头 ' + machiningSummary.counterbores + ' / 沉台 ' + machiningSummary.pockets + ' / 冷却钻孔 ' + machiningSummary.coolingBores + ' / 浇口 ' + machiningSummary.gates,
        interferenceLine(machiningSummary),
      ] : []),
      '· 风险：' + risks.filter((item) => item.severity === 'high').length + ' 高 / ' + risks.filter((item) => item.severity === 'medium').length + ' 中；报价为估算，不是厂商报价单。',
    ]
    const warningList = [...warnings]
    if (warningList.length > 0) {
      lines.push('', '警告：')
      for (const warning of warningList.slice(0, 8)) lines.push('- ' + warning)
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
    return fail(error, started, logger)
  }
}

function refreshSchemeReport(folder, report) {
  const result = buildReport({ ...report, drawingsMeta: report.drawings || [] })
  writeJsonFile(nodePath.join(folder, 'report.json'), report)
  writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.scheme), result.markdown)
  writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.reportHtml), result.html)
  writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.quote), result.quoteMarkdown)
  writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.process), result.processMarkdown)
  if (report.cost?.rfq?.markdown) writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.rfq), report.cost.rfq.markdown)
  for (const key of ['bom', 'standardParts', 'quote']) {
    if (result.csv?.[key]) writeTextFile(nodePath.join(folder, DELIVERABLE_FILES[key === 'quote' ? 'quoteCsv' : key]), result.csv[key])
  }
  return result
}

function checkPartingMode(detail, analysis) {
  if (detail === 'schematic' && analysis?.product?.openShell?.method === 'profiled') {
    throw new Error('多层壳的筋柱、扣位和侧孔必须用原始成型面分型，请选择加工级重新生成。')
  }
}

function rebuildDetail(args, report) {
  const original = report.requestedDetail || report.options?.detail
  if (args.detail === 'schematic' && report.detail === 'schematic' && original === 'machining' && requiresSolid(report.analysis)) {
    throw new Error('旧版实体分型失败并退回示意，原记录不可靠。请按加工级从留存的产品实体重新生成。')
  }
  return effectiveDetail({ detail: args.detail || original || report.detail }, {})
}

function needsNewParting(report, requested) {
  if (requested !== 'machining' || !requiresSolid(report.analysis)) return false
  if (report.detail === 'schematic' && (report.requestedDetail || report.options?.detail) === 'machining') return true
  const { product, source } = report.analysis
  return ['step', 'stp', 'iges', 'igs'].includes(source?.format) && !product?.geometry?.sourceFaceCount
}

// 旧版可能把实体分型退回示意并丢失开口方向，复用原排位会再次错向。原方案保留供对照。
async function replanSolid(report, folder, name, runCtx, settings, logger, pluginDir) {
  const workspace = resolveWorkspace(runCtx)
  const root = fs.realpathSync(workspace)
  const input = resolveStoredPath(workspace, folder, report.analysis.productStepPath)
  if (!input || !isInside(root, fs.realpathSync(input)) || !fs.statSync(input).isFile()) {
    throw new Error('旧方案缺少可复核的产品实体，请从原始产品模型重新生成。旧装配和图纸已保留。')
  }
  const base = name.slice(0, MAX_NAME_LENGTH - 12) + '-实体复核'
  const parent = nodePath.join(workspace, outputSubdir(settings))
  let revision = base
  for (let n = 2; fs.existsSync(nodePath.join(parent, revision)); n++) revision = base + '-' + n
  const result = await generateScheme({
    path: input, name: revision, options: report.options, material: report.options?.material,
    detail: 'machining', build3d: true, build2d: true, machineLimits: report.design?.machineLimits,
  }, runCtx, settings, logger, pluginDir)
  if (result.ok) result.output = '旧方案分型记录不完整，已从留存产品实体重新分析并另存为「' + revision + '」，原方案保留。\n' + result.output
  return result
}

async function build3dTool(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const python = resolvePython(settings, logger)
    if (!python.command) throw new Error('三维装配需要可用的三维几何计算环境，请在插件设置中检查计算环境配置。')
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const requested = rebuildDetail(args, report)
    checkPartingMode(requested, analysis)
    if (needsNewParting(report, requested)) {
      return await replanSolid(report, folder, name, runCtx, settings, logger, pluginDir)
    }
    const threeDir = nodePath.join(folder, '3d')
    let three = null
    let detailEffective = 'schematic'
    if (requested === 'machining') {
      three = await build3dAssembly({
        detail: 'machining',
        design: report.design,
        analysis,
        name,
        outDir: threeDir,
        workDir: folder,
        pythonPath: python.command,
        timeoutMs: detailTimeoutMs(settings, 'assembly'),
        preview: { maxParts: 200, maxTriangles: 90000 },
        logger,
      })
      if (three && three.ok) {
        detailEffective = 'machining'
      } else {
        if (requiresSolid(analysis)) throw new Error(businessText(three?.error || '实体装配重建失败') + '。未改用示意装配，请核对分型和抽芯。')
        pushWarning(warnings, '加工级三维装配重建失败，已回退示意装配：' + businessText((three && three.error) || '未知原因'))
      }
    }
    if (detailEffective !== 'machining') {
      three = await build3dAssembly({
        design: report.design,
        analysis,
        name,
        outDir: threeDir,
        workDir: folder,
        pythonPath: python.command,
        timeoutMs: Math.max(timeoutMs(settings), 240000),
        logger,
      })
    }
    for (const warning of (three && three.warnings) || []) pushWarning(warnings, warning)
    if (!three || three.ok !== true) throw new Error((three && three.error) || '三维装配导出失败')
    report.detail = detailEffective
    report.requestedDetail = requested
    report.version = PLUGIN_VERSION
    if (detailEffective === 'machining') {
      const previous = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
      report.manufacturing = {
        ...previous,
        detail: 'machining',
        machiningPlan: (three.files && three.files.machiningPlan) ? toRel(workspace, three.files.machiningPlan) : (previous.machiningPlan || ''),
        assembly: three.report || null,
        schematicMarking: null,
      }
    }
    let refreshPlan = null
    if (detailEffective === 'machining' && three.files && three.files.machiningPlan) {
      try {
        refreshPlan = readJsonFile(three.files.machiningPlan, '加工计划')
      } catch (error) {
        pushWarning(warnings, '加工计划读取失败，结构校核跳过：' + businessText(errorMessage(error)))
      }
    }
    if (refreshPlan) {
      applyMechanismDimensions(report.design, refreshPlan, catalog)
      report.cost = buildCost({ analysis, design: report.design, process: report.process, options: report.options, catalog }).cost
    }
    const refreshValidation = three.report && refreshPlan
      ? validateAssembly({ design: report.design, plan: refreshPlan, assemblyReport: three.report })
      : null
    report.assemblyValidation = refreshValidation
    const refreshMechanismValidation = refreshPlan
      ? validateMechanism({ design: report.design, plan: refreshPlan, assemblyReport: three.report, analysis })
      : null
    report.mechanismValidation = refreshMechanismValidation
    // 3D 重建同样重新执行 P1 元数据回填与 P3 细节校核，保证 .mold/report 在重建后仍保留 detailCheck 与 features 摘要
    let refreshDetailCheck = null
    if (refreshPlan) {
      enrichStandardParts(report.design, refreshPlan)
      refreshDetailCheck = buildDetailChecks({ design: report.design, plan: refreshPlan, assemblyReport: three.report, mechanismValidation: refreshMechanismValidation })
      report.detailCheck = refreshDetailCheck
      for (const item of (refreshDetailCheck.checks || []).filter((entry) => entry.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '细节校核[' + (STATUS_TEXT[item.status] || item.status) + '] ' + String(item.label) + '：' + String(item.detail))
      }
    }
    if (report.manufacturing && typeof report.manufacturing === 'object') {
      report.manufacturing.validation = refreshValidation
      report.manufacturing.mechanismValidation = refreshMechanismValidation
      report.manufacturing.detailCheck = refreshDetailCheck
      report.manufacturing.detailFeatureSummary = refreshDetailCheck ? refreshDetailCheck.featureSummary : null
    }
    if (detailEffective !== 'machining') {
      report.manufacturing = { detail: detailEffective, assembly: null, schematicMarking: three.marking || null, machiningPlan: '' }
    }
    const manufacturing = report.manufacturing
    manufacturing.assemblyDetail = manufacturing.assembly?.detail || detailEffective
    manufacturing.review = geometryReview(manufacturing.assembly, refreshMechanismValidation, report.design, refreshValidation)
    manufacturing.drawings = null
    manufacturing.drawingDetail = report.drawings?.length ? 'stale' : 'missing'
    if (manufacturing.drawingDetail === 'stale') pushWarning(warnings, '三维已重建，请更新二维图纸后核对')
    for (const note of manufacturing.review) pushWarning(warnings, note)
    refreshSchemeReport(folder, report)
    const parts = Array.isArray(three.parts) && three.parts.length > 0 ? three.parts : buildPreviewMeshes({ analysis, design: report.design }).parts
    const sceneFile = scenePathOf(folder)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.mold 方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        { path: (three.files && three.files.step) || '', id: '3d-step', label: '模具装配三维模型', format: 'step' },
        { path: (three.files && three.files.stl) || '', id: '3d-stl', label: '模具装配轻量模型', format: 'stl' },
        { path: (three.files && three.files.isometricSvg) || '', id: '3d-svg', label: '等轴测图', format: 'svg' },
      ])
      const merged = Array.isArray(scene.artifacts) ? scene.artifacts : []
      for (const item of artifacts) {
        if (!merged.some((entry) => entry.path === item.path)) merged.push(item)
      }
      scene.design = designSlice(report.design)
      scene.bom = scene.design.standardParts
      sceneSummaryPatch(scene, { parts: quantizeParts(parts), artifacts: merged, warnings,
        cost: costSlice(report.cost), summary: { totalCny: report.cost.totalCny } })
      scene.detail = detailEffective
      scene.processFit = report.processFit || scene.processFit || null
      // 重建 3D 时保留已有 CAE 摘要，避免覆盖后制造页 CAE 卡消失。
      const previousCae = scene.manufacturing && typeof scene.manufacturing === 'object' ? scene.manufacturing.cae : null
      const machiningSummary = summarizeMachining(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings, refreshValidation, refreshMechanismValidation, refreshDetailCheck)
      const sceneAlignment = alignmentOf(parts, report.design)
      const mergedManufacturing = machiningSummary ? { ...machiningSummary } : null
      if (sceneAlignment) {
        if (mergedManufacturing) mergedManufacturing.alignment = sceneAlignment
        else scene.manufacturing = { detail: detailEffective, alignment: sceneAlignment }
      }
      if (mergedManufacturing) scene.manufacturing = { ...mergedManufacturing, ...(previousCae ? { cae: previousCae } : {}) }
      writeScene(folder, name, scene, warnings)
    }
    const deliverableList = []
    for (const entry of [
      { path: (three.files && three.files.step) || '', description: '模具装配三维模型' },
      { path: (three.files && three.files.stl) || '', description: '模具装配轻量模型' },
      { path: (three.files && three.files.isometricSvg) || '', description: '等轴测图' },
    ]) {
      if (!entry.path) continue
      const deliverable = deliverableOf(workspace, entry.path, entry.description)
      if (deliverable) deliverableList.push(deliverable)
    }
    const machiningSummary = summarizeMachining(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings, refreshValidation, refreshMechanismValidation, refreshDetailCheck)
    const outputLines = [
      '模具三维装配已重建：' + toRel(workspace, folder) + ' 的三维模型目录',
      ...manufacturing.review.map((note) => '· 复核：' + note),
      ...markingSummary(manufacturing.assembly || { marking: manufacturing.schematicMarking }),
      '· 精细度：' + (detailEffective === 'machining' ? '加工级（模板开框、孔系、冷却钻孔、浇注切除、命名装配）' : '示意级'),
      '· 零件：' + parts.length + ' 个',
    ]
    if (refreshValidation) outputLines.push('· 结构校核：通过 ' + refreshValidation.summary.pass + ' / 警告 ' + refreshValidation.summary.warn + ' / 失败 ' + refreshValidation.summary.fail)
    if (refreshMechanismValidation) {
      const mechanism = refreshMechanismValidation.mechanism || {}
      outputLines.push('· 机构：滑块 ' + (mechanism.sliderCount || 0) + ' / 斜顶 ' + (mechanism.lifterCount || 0)
        + ' / 热喷嘴 ' + (mechanism.nozzleCount || 0) + ' / 隔水片 ' + (mechanism.baffleCount || 0)
        + ' / 集水块 ' + (mechanism.junctionBlockCount || 0)
        + '；校核通过 ' + refreshMechanismValidation.summary.pass + ' / 警告 ' + refreshMechanismValidation.summary.warn
        + ' / 失败 ' + refreshMechanismValidation.summary.fail)
    }
    if (machiningSummary) {
      outputLines.push('· 加工特征：孔 ' + machiningSummary.holes + ' / 沉头 ' + machiningSummary.counterbores + ' / 沉台 ' + machiningSummary.pockets + ' / 冷却钻孔 ' + machiningSummary.coolingBores + ' / 浇口 ' + machiningSummary.gates)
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
    return fail(error, started, logger)
  }
}

async function drawings2dTool(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const python = resolvePython(settings, logger)
    const requested = rebuildDetail(args, report)
    checkPartingMode(requested, analysis)
    if (needsNewParting(report, requested)) {
      return await replanSolid(report, folder, name, runCtx, settings, logger, pluginDir)
    }
    const manufacturing = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
    const machiningPlanPath = manufacturing.machiningPlan ? resolveStoredPath(workspace, folder, manufacturing.machiningPlan) : null
    const partsDir = nodePath.join(folder, '3d', 'parts')
    const assemblyStepPath = nodePath.join(folder, '3d', '模具装配.step')
    let sheets = []
    let drawingMeta = []
    let drawingsReport = null
    let detailEffective = 'schematic'
    let pdfFiles = []
    if (requested === 'machining') {
      if (!python.command || !machiningPlanPath || !fs.existsSync(partsDir)) {
        throw new Error('加工图重建需要可用的几何计算环境、加工计划和逐件三维模型，请先重建加工级装配。原图纸已保留。')
      }
      const man = await buildManufacturingDrawings({
        name,
        design: report.design,
        analysis,
        options: report.options || {},
        machiningPlanPath,
        partsDir,
        assemblyStepPath: fs.existsSync(assemblyStepPath) ? assemblyStepPath : '',
        outDir: nodePath.join(folder, 'drawings'),
        pythonPath: python.command,
        timeoutMs: detailTimeoutMs(settings, 'drawings'),
        logger,
      })
      for (const warning of (man && man.warnings) || []) pushWarning(warnings, warning)
      if (man && man.ok && Array.isArray(man.sheets) && man.sheets.length > 0) {
        detailEffective = 'machining'
        sheets = man.sheets
        drawingsReport = man.report || null
        drawingMeta = l3SheetsToMeta(workspace, folder, man.sheets)
        for (const sheet of drawingMeta) {
          if (!sheet.pdf) continue
          pdfFiles.push({ id: sheet.id, pdf: drawingFileAbs(workspace, folder, sheet.pdf),
            png: sheet.png ? drawingFileAbs(workspace, folder, sheet.png) : '' })
        }
      } else {
        throw new Error('加工图重建失败，请检查装配与绘图环境。' + businessText(man?.error || '未生成有效图纸'))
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
      sheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
      for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
      if (sheets.length === 0) throw new Error('二维图纸生成失败：未生成有效图纸。')
      drawingMeta = writeDrawingsToDisk(folder, sheets, warnings)
      if (python.command) {
        const pdf = await renderDrawingsPdf({
          drawings: sheets,
          outDir: nodePath.join(folder, 'drawings'),
          pythonPath: python.command,
          timeoutMs: timeoutMs(settings),
          logger,
        })
        if (pdf && pdf.ok) {
          for (const file of pdf.files || []) pdfFiles.push(file)
        } else {
          pushWarning(warnings, '图纸打印版转换跳过：' + businessText((pdf && pdf.error) || '未知原因'))
        }
      }
    }
    const previewDrawings = readPreviewDrawings(workspace, folder, drawingMeta)
    const sceneFile = scenePathOf(folder)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.mold 方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        ...drawingMeta.flatMap((sheet) => ['dxf', 'svg', 'pdf', 'png']
          .map((format) => {
            const relative = sheet[format]
            if (!relative) return null
            const abs = drawingFileAbs(workspace, folder, relative)
            if (!abs) return null
            return { path: abs, id: sheet.id + '-' + format, label: sheet.title + '（' + (FORMAT_TEXT[format] || '图纸') + '）', format }
          })
          .filter(Boolean)),
        ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' 打印版图纸', format: 'pdf' })),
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
      drawingDetail: !drawingMeta.length ? 'missing' : detailEffective,
      drawings: drawingsReport,
    }
    refreshSchemeReport(folder, report)
    const deliverableList = []
    for (const sheet of drawingMeta) {
      for (const relative of [sheet.dxf, sheet.svg, sheet.pdf]) {
        if (!relative) continue
        const file = drawingFileAbs(workspace, folder, relative)
        if (!file) continue
        const ext = nodePath.extname(relative).slice(1).toLowerCase()
        const deliverable = deliverableOf(workspace, file, sheet.title + '（' + (FORMAT_TEXT[ext] || '图纸') + '）')
        if (deliverable) deliverableList.push(deliverable)
      }
    }
    for (const file of pdfFiles) {
      if (!file.pdf || deliverableList.some((item) => item.path === file.pdf)) continue
      const deliverable = deliverableOf(workspace, file.pdf, '模具图纸打印版')
      if (deliverable) deliverableList.push(deliverable)
    }
    const dimCount = drawingMeta.reduce((sum, sheet) => sum + (Number(sheet.dimCount) || 0), 0)
    const sideCore = sideCoreWarning(report.manufacturing.assembly, report.mechanismValidation)
    return {
      ok: true,
      output: '模具二维图纸已重建：' + toRel(workspace, folder) + ' 的图纸目录'
        + (sideCore ? '\n· 复核：' + sideCore : '')
        + '\n· 精细度：' + (detailEffective === 'machining' ? '加工级（真实投影尺寸标注，尺寸 ' + dimCount + ' 处）' : '示意图纸')
        + '\n· 图纸：' + drawingMeta.length + ' 张（二维图纸与矢量预览' + (pdfFiles.length ? '，含打印版' : '') + '）'
        + (warnings.length ? '\n· 警告：' + warnings.slice(0, 4).join('；') : ''),
      durationMs: nowMs() - started,
      deliverables: deliverableList.slice(0, 12),
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started, logger)
  }
}

async function quoteTool(args, runCtx, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const overrides = {}
    for (const key of ['quantity', 'region', 'precision', 'machining', 'trialShots']) {
      if (args[key] !== undefined) overrides[key] = args[key]
    }
    const options = normalizeOptions({ ...(report.options || {}), ...overrides })
    const processResult = buildProcess({ analysis, design: report.design, options, catalog })
    const processInfo = processResult.process
    const costResult = buildQuote({ analysis, design: report.design, process: processInfo, options, catalog })
    const cost = costResult.cost
    for (const warning of [...(processResult.warnings || []), ...(costResult.warnings || [])]) pushWarning(warnings, warning)
    report.options = options
    report.process = processInfo
    report.cost = cost
    report.warnings = [...(report.warnings || []), ...warnings]
    const reportResult = refreshSchemeReport(folder, report)
    writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.rfq), cost.rfq && typeof cost.rfq.markdown === 'string' ? cost.rfq.markdown : '')
    writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.quoteCsv), (reportResult.csv && reportResult.csv.quote) || '')
    const sceneFile = scenePathOf(folder)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.mold 方案') : null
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
      { path: nodePath.join(folder, DELIVERABLE_FILES.quote), label: '报价单' },
      { path: nodePath.join(folder, DELIVERABLE_FILES.rfq), label: '供应商询价包' },
      { path: nodePath.join(folder, DELIVERABLE_FILES.quoteCsv), label: '报价明细' },
      { path: sceneFile, label: '注塑模具交互方案' },
    ]) {
      const deliverable = deliverableOf(workspace, entry.path, entry.label)
      if (deliverable) deliverableList.push(deliverable)
    }
    const sideCore = sideCoreWarning(report.manufacturing?.assembly, report.mechanismValidation)
    return {
      ok: true,
      output: '模具报价已重算：' + toRel(workspace, folder)
        + (sideCore ? '\n· 复核：' + sideCore : '')
        + '\n· 订单：' + String(options.quantity) + ' 件；地区：' + String(cost.regionName || options.region) + '；精度：' + (PRECISION_TEXT[String(options.precision)] || String(options.precision))
        + '\n· 总价：' + formatMoney(cost.totalCny) + '（含税，单腔摊销 ' + formatMoney(cost.perCavityCny) + '）\n· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日' + (args.note ? '\n· 备注：' + String(args.note) : ''),
      durationMs: nowMs() - started,
      deliverables: deliverableList,
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started, logger)
  }
}

/** CAE 选项收敛：solver 枚举、meshSize 2–10、温降/梯度/超时给安全区间，避免非法参数传给 Python。 */
function normalizeCaeOptions(args) {
  const solver = args && (args.solver === 'calculix' || args.solver === 'openfoam') ? args.solver : 'both'
  const meshRaw = Number(args && args.meshSizeMm)
  const meshSizeMm = Number.isFinite(meshRaw) ? Math.max(2, Math.min(10, meshRaw)) : 4
  const dropRaw = Number(args && args.temperatureDropK)
  const temperatureDropK = Number.isFinite(dropRaw) && dropRaw > 0 ? Math.min(500, dropRaw) : 180
  const gradientRaw = Number(args && args.gradientK)
  const gradientK = Number.isFinite(gradientRaw) && gradientRaw >= 0 ? Math.min(120, gradientRaw) : 20
  const timeoutRaw = Number(args && args.timeoutSeconds)
  const timeoutSeconds = Number.isFinite(timeoutRaw) && timeoutRaw >= 30 ? Math.min(1800, timeoutRaw) : 300
  return {
    solver,
    run: Boolean(args && args.run === true),
    meshSizeMm,
    temperatureDropK,
    gradientK,
    timeoutSeconds,
    overwrite: !(args && args.overwrite === false),
  }
}

function mergeArtifactEntries(original, additions) {
  const out = Array.isArray(original) ? original.slice() : []
  for (const item of Array.isArray(additions) ? additions : []) {
    if (!item || typeof item.path !== 'string' || item.path === '') continue
    if (out.some((entry) => entry && entry.path === item.path)) continue
    out.push(item)
  }
  return out
}

const CAE_ARTIFACT_KINDS = new Set([
  'cae-readme',
  'calculix-deck',
  'calculix-run-script',
  'calculix-dat',
  'calculix-frd',
  'openfoam-readme',
  'openfoam-run-script',
])

/** cae.js 的 artifacts 是 { kind, path, label }；这里转成 .mold/report 统一的 { id, label, path, format }。 */
function caeArtifacts(workspace, files) {
  const entries = []
  for (const item of (files && Array.isArray(files.artifacts) ? files.artifacts : [])) {
    if (!item || typeof item.path !== 'string' || item.path.trim() === '') continue
    if (!CAE_ARTIFACT_KINDS.has(String(item.kind || ''))) continue
    const format = nodePath.extname(item.path).replace('.', '').toLowerCase() || 'file'
    entries.push({
      path: item.path,
      id: String(item.kind || format),
      label: String(CAE_ARTIFACT_LABELS[item.kind] || item.label || nodePath.basename(item.path)),
      format,
    })
  }
  return artifactList(workspace, entries)
}

const CAE_ARTIFACT_LABELS = {
  'cae-report': 'CAE 分析记录',
  'cae-readme': 'CAE 使用说明',
  'calculix-deck': '热弹性分析输入模型',
  'calculix-run-script': '热弹性分析运行脚本',
  'calculix-log': '热弹性分析运行日志',
  'calculix-dat': '热弹性分析结果数据',
  'calculix-frd': '热弹性分析结果模型',
  'openfoam-case': '注塑流动分析计算案例',
  'openfoam-run-script': '注塑流动分析运行脚本',
  'openfoam-process': '注塑流动分析工艺参数',
  'openfoam-stl': '注塑流动分析产品表面模型',
  'openfoam-readme': '注塑流动分析使用说明',
  'cae-mesh': 'CAE 体网格',
}

function caeStatusText(cae) {
  const status = String((cae && cae.status) || '')
  if (status === 'completed') return '已实际运行并解析结果'
  if (status === 'solver-missing') return '未安装求解器（仅导出输入包）'
  if (status === 'solver-failed') return '求解失败（仅保留输入包）'
  if (status === 'exported') return '仅导出输入包（未实际运行）'
  if (status === 'skipped') return '未请求该项分析'
  if (status === 'failed') return '执行失败'
  return '状态未知'
}

function formatCaeNumber(value, digits = 3) {
  const number = Number(value)
  return Number.isFinite(number) ? number.toFixed(digits) : '—'
}

async function caeTool(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const warnings = []
    const options = normalizeCaeOptions(args)
    const python = resolvePython(settings, logger)
    if (!python.command) {
      throw new Error('CAE 分析需要可用的网格与计算环境，请在插件设置中检查计算环境配置后重试。')
    }
    const analysis = report.analysis && typeof report.analysis === 'object' ? report.analysis : {}
    const productStepPath = resolveStoredPath(workspace, folder, analysis.productStepPath)
      || (fs.existsSync(nodePath.join(folder, 'input', 'product.step')) ? nodePath.join(folder, 'input', 'product.step') : '')
    const caeDir = nodePath.join(folder, 'cae')
    const result = await runCae({
      report,
      analysis,
      design: report.design,
      schemeDir: folder,
      reportPath: nodePath.join(folder, 'report.json'),
      productStepPath,
      outDir: caeDir,
      name,
      pythonPath: python.command,
      pluginDir,
      workspacePath: workspace,
      logger,
      options,
      timeoutMs: options.timeoutSeconds * 1000 + 120000,
    })
    if (!result || result.ok !== true) throw new Error((result && result.error) || 'CAE 输入包生成失败')
    const cae = result.cae
    if (!cae || typeof cae !== 'object') throw new Error('CAE 分析未返回有效结果，请稍后重试。')
    for (const warning of result.warnings || []) pushWarning(warnings, warning)
    for (const warning of cae.warnings || []) pushWarning(warnings, warning)
    const files = result.files && typeof result.files === 'object' ? result.files : {}
    const caeArtifactList = caeArtifacts(workspace, files)
    let caeSummary = null
    try {
      caeSummary = cae.summary && typeof cae.summary === 'object' ? cae.summary : summarizeCae(cae)
    } catch (error) {
      pushWarning(warnings, 'CAE 摘要生成失败：' + businessText(errorMessage(error)))
    }

    report.cae = cae
    report.artifacts = mergeArtifactEntries(report.artifacts, caeArtifactList)
    report.warnings = [...(report.warnings || []), ...warnings]
    writeJsonFile(nodePath.join(folder, 'report.json'), report)

    // 已生成的报告/说明书重渲染，补「CAE 分析（研究级）」章节；不重跑设计/工艺/报价。
    const reportResult = buildReport({
      name,
      options: report.options,
      analysis: report.analysis,
      design: report.design,
      process: report.process,
      cost: report.cost,
      risks: report.risks,
      drawingsMeta: report.drawings || [],
      artifacts: report.artifacts,
      detail: report.detail,
      processFit: report.processFit,
      assemblyValidation: report.assemblyValidation,
      mechanismValidation: report.mechanismValidation,
      manufacturing: report.manufacturing,
      cae: report.cae,
      warnings: report.warnings,
    })
    writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.scheme), reportResult.markdown || '')
    writeTextFile(nodePath.join(folder, DELIVERABLE_FILES.reportHtml), reportResult.html || '')

    const sceneFile = scenePathOf(folder)
    let sceneUpdated = false
    if (fs.existsSync(sceneFile)) {
      const scene = readJsonFile(sceneFile, '.mold 方案')
      const previousManufacturing = scene.manufacturing && typeof scene.manufacturing === 'object' ? scene.manufacturing : {}
      // .mold 里只留工作区相对路径，避免把本机绝对路径写进交付物。
      const sceneCae = caeSummary && typeof caeSummary === 'object' ? { ...caeSummary } : { schema: 'planb-mold/cae/v1', status: String(cae.status || '') }
      sceneCae.files = caeArtifactList.map((item) => item.path)
      if (typeof sceneCae.caseDir === 'string' && sceneCae.caseDir && nodePath.isAbsolute(sceneCae.caseDir) && isInside(workspace, nodePath.resolve(sceneCae.caseDir))) {
        sceneCae.caseDir = toRel(workspace, nodePath.resolve(sceneCae.caseDir))
      }
      scene.artifacts = mergeArtifactEntries(scene.artifacts, caeArtifactList)
      scene.manufacturing = {
        ...previousManufacturing,
        detail: previousManufacturing.detail || scene.detail || 'schematic',
        cae: sceneCae,
      }
      sceneSummaryPatch(scene, { warnings })
      writeScene(folder, name, scene, warnings)
      sceneUpdated = true
    } else {
      pushWarning(warnings, '没有找到模具方案文件：CAE 摘要无法写入预览页，方案报告已更新。')
    }

    const deliverables = []
    const pushDeliverable = (file, description) => {
      if (!file) return
      try {
        if (!fs.statSync(file).isFile()) return
      } catch {
        return
      }
      const deliverable = deliverableOf(workspace, file, description)
      if (deliverable) deliverables.push(deliverable)
    }
    pushDeliverable(files.readme, 'CAE 使用说明')
    pushDeliverable(files.calculix && files.calculix.deck, '热弹性分析输入模型')
    pushDeliverable(files.calculix && files.calculix.runScript, '热弹性分析运行脚本')
    pushDeliverable(files.calculix && files.calculix.dat, '热弹性分析结果数据')
    pushDeliverable(files.calculix && files.calculix.frd, '热弹性分析结果模型')
    pushDeliverable(files.openfoam && files.openfoam.runScript, '注塑流动分析运行脚本')
    pushDeliverable(files.openfoam && files.openfoam.readme, '注塑流动分析使用说明')
    if (sceneUpdated) pushDeliverable(sceneFile, '注塑模具交互方案（含 CAE 摘要）')

    const summary = caeSummary || {}
    const calc = cae.calculix && typeof cae.calculix === 'object' ? cae.calculix : {}
    const foam = cae.openfoam && typeof cae.openfoam === 'object' ? cae.openfoam : {}
    const processInfo = cae.process && typeof cae.process === 'object' ? cae.process : {}
    const temperatureRange = summary.temperatureRangeC && typeof summary.temperatureRangeC === 'object'
      ? summary.temperatureRangeC
      : {}
    const lines = [
      'CAE 分析已完成：' + toRel(workspace, caeDir),
      '· 分析范围：' + (options.solver === 'calculix' ? '仅热弹性分析' : options.solver === 'openfoam' ? '仅注塑流动分析' : '热弹性分析与注塑流动分析')
        + '；总体状态：' + caeStatusText(cae),
      '· 热弹性分析：' + caeStatusText({ status: calc.status || summary.calculixStatus })
        + (summary.solverFound === true ? '（已检测到求解器）' : '（未检测到求解器）')
        + '；网格节点 ' + formatNumber(summary.nodeCount, 0) + ' / 单元 ' + formatNumber(summary.elementCount, 0)
        + '；网格 ' + formatNumber(summary.meshSizeMm, 1) + ' mm',
      '· 结果：' + (summary.runExecuted === true
        ? ('最大位移 ' + formatCaeNumber(summary.maxDisplacementMm) + ' mm · 最大 von Mises 应力 ' + formatCaeNumber(summary.maxVonMisesMPa, 2) + ' MPa · 温度 ' + formatCaeNumber(temperatureRange.min, 1) + '–' + formatCaeNumber(temperatureRange.max, 1) + ' °C')
        : '未实际运行或未解析到结果（不提供仿真数值）'),
      '· 注塑流动分析：' + caeStatusText({ status: foam.status || summary.openfoamStatus })
        + (summary.openfoamSolverFound === true ? '（已检测到求解器）' : '（未检测到求解器，仅导出计算包，未实际运行）'),
      '· 材料：' + String(summary.materialId || (cae.material && (cae.material.id || cae.material.materialId)) || 'ABS')
        + (cae.material && Number.isFinite(Number(cae.material.youngMPa)) ? '（弹性模量 ' + formatNumber(cae.material.youngMPa, 0) + ' MPa，泊松比 ' + formatNumber(cae.material.poisson, 2) + '）' : '')
        + '；熔温 ' + formatNumber(processInfo.meltTempC, 0) + ' °C / 模温 ' + formatNumber(processInfo.moldTempC, 0) + ' °C'
        + '；温降 ' + formatNumber(options.temperatureDropK, 0) + ' K / Z 梯度 ' + formatNumber(options.gradientK, 0) + ' K',
      '· 产物：方案报告、方案说明书与交互方案已更新；CAE 使用说明、计算输入与结果保存在方案目录的 CAE 文件夹。',
      '· 边界：研究/筛选级，不是专业模流或有限元签核；材料参数为目录参考值，网格、边界与接触设置需专业 CAE 工程师复核。',
    ]
    if (warnings.length) lines.push('· 警告：' + warnings.slice(0, 5).join('；'))
    lines.push('', '下一步：在模具方案预览的制造页查看「CAE 分析（研究级）」卡；如需正式模流或结构签核，请把计算包交给专业 CAE 工程师复核。')
    return {
      ok: true,
      output: lines.join('\n'),
      durationMs: nowMs() - started,
      deliverables,
      deliverable: deliverables[0],
    }
  } catch (error) {
    return fail(error, started, logger)
  }
}

function standardPartsTool(args, logger) {
  const started = nowMs()
  try {
    const limit = Math.max(1, Math.min(80, Number(args.limit) || 30))
    const category = String(args.category || '').trim()
    if (!category) {
      const categories = catalog.listPartCategories()
      const regions = catalog.listRegions()
      const lines = ['# 模具标准件目录', '', '类别：']
      for (const entry of categories) lines.push('- ' + entry.name + '（' + entry.count + ' 项）')
      lines.push('', '地区费率：' + regions.map((entry) => entry.name).join('、'))
      lines.push('', '可按类别、直径、长度或关键词筛选；产品塑料可单独查询。')
      return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
    }
    if (category === 'plastic' || category === 'plastics') {
      const lines = ['# 产品塑料']
      for (const id of PLASTIC_IDS) {
        const plastic = catalog.getPlastic(id)
        lines.push('- ' + plastic.id + '：收缩 ' + formatNumber(plastic.shrinkagePct && plastic.shrinkagePct.typical, 2) + '%，密度 ' + formatNumber(plastic.densityGCm3, 2) + ' g/cm³，推荐壁厚 ' + formatNumber(plastic.recommendedWallMm, 1) + ' mm，推荐拔模 ≥' + formatNumber(plastic.minDraftDeg, 1) + '°，型腔压力 ' + formatNumber(plastic.cavityPressureMPa, 0) + ' MPa' + (plastic.matched === false ? '（回退默认）' : ''))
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
      throw new Error('没有匹配的标准件；请调整类别、直径、长度或关键词后重试。')
    }
    const lines = ['# 标准件查询结果', '', '| 编号 | 名称 | 规格 | 标准 | 材料 | 参考单价 |', '| --- | --- | --- | --- | --- | --- |']
    for (const part of parts) {
      lines.push('| ' + part.id + ' | ' + part.name + ' | ' + (part.spec || '') + ' | ' + (part.standard || '') + ' | ' + (part.material || '') + ' | ' + formatMoney(part.priceCny) + '/' + (part.unit || '件') + ' |')
    }
    if (args.region) {
      const rates = catalog.getRates(args.region)
      lines.push('', '地区费率（' + rates.name + '）：设计 ' + formatMoney(rates.machines && rates.machines.designCnyPerHour) + ' 元/小时，CNC ' + formatMoney(rates.machines && rates.machines.cncCnyPerHour) + ' 元/小时，EDM ' + formatMoney(rates.machines && rates.machines.edmCnyPerHour) + ' 元/小时，试模 ' + formatMoney(rates.machines && rates.machines.trialCnyPerHour) + ' 元/小时。')
    }
    return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
  } catch (error) {
    return fail(error, nowMs() - started, logger)
  }
}

function referenceTool(args, logger) {
  const started = nowMs()
  try {
    const section = String(args.section || '').trim()
    if (!section || section === 'overview') {
      return { ok: true, output: REFERENCE, durationMs: nowMs() - started }
    }
    const map = { inputs: 1, options: 2, outputs: 3, data: 4, workflow: 5, boundaries: 6, 'process-fit': 8, cae: 9 }
    const index = map[section]
    if (!index) throw new Error('没有找到该说明章节，请选择可用的说明章节后重试。')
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
    return fail(error, nowMs() - started, logger)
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
  register(MOLD_TOOL_DEFINITIONS.analyze, (args, runCtx) => analyzeProduct(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.standardParts, (args) => standardPartsTool(args, logger))
  register(MOLD_TOOL_DEFINITIONS.scheme, (args, runCtx) => generateScheme(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.build3d, (args, runCtx) => build3dTool(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.drawings2d, (args, runCtx) => drawings2dTool(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.quote, (args, runCtx) => quoteTool(args, runCtx, logger))
  register(MOLD_TOOL_DEFINITIONS.cae, (args, runCtx) => caeTool(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.reference, (args) => referenceTool(args, logger))
  logger.info('注塑模具工程工具已启用：产品分析 / 方案 / 二维图纸 / 三维装配 / 工艺 / 报价 / CAE', { tools: 8 })
  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch (error) {
        logger.warn('注塑模具工程工具释放失败', error)
      }
    }
  }
}

export default { apply }
