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
import { DEFAULT_OPTIONS, PLASTIC_IDS, buildScheme, normalizeOptions } from './scheme.js'
import { buildProcess } from './process.js'
import { buildCost, buildQuote } from './cost.js'
import { buildReport } from './report.js'
import { buildDrawings } from './drawing.js'
import { MAX_PREVIEW_BYTES, alignmentOf, buildPreview, quantizeMesh } from './preview.js'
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
const PLUGIN_VERSION = '2.4.0'
const DEFAULT_TIMEOUT_SECONDS = 240
const MAX_NAME_LENGTH = 64

const BOUNDARIES = [
  '只覆盖单色热塑性注塑模；压铸模、冲压模、吹塑/吸塑、双色/包胶与叠模不在范围内。',
  '分型、浇口、冷却与顶出是规则化启发式设计，没有模流/翘曲/冷却时间/结构强度仿真。',
  '2D 图纸是参数化示意装配图，图框/标题栏/明细表/尺寸可读，但不是经审签的正式模具图，不能直接下发加工。',
  '3D 装配是几何示意：产品实体可切出型腔/型芯，布尔失败会降级盒形凹腔；不含公差、配合与螺纹细节。',
  '报价是参数化估算（材料/标准件/工时/费率参考区间），不是厂商报价单，实际价格随地区、供应商与交期波动。',
  '没有试模与模流/翘曲/寿命校核；mold_cae 只提供研究级 CalculiX 热-弹性趋势与 openInjMoldSim/OpenFOAM case 骨架，不是 Moldflow/Moldex3D 签核，量产可行性与安全结论必须由用户/模具厂复核。',
  'detail=machining 只把几何做到加工级（开框/孔系/冷却钻孔/浇注切除/标准件实体/干涉间隙/HLR 图纸）；真实模流（填充/保压/冷却/翘曲）、真实接触/回弹、电极、CAM 刀路与 GD&T 公差分配未实现，需要专业 CAE 工程师与外部软件复核。',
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
  return { ok: false, output: '', error: errorMessage(error), durationMs: Math.max(0, nowMs() - started) }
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
    throw new Error('当前是只读权限模式：模具方案需要写工作区，请切换到 workspace-write 或更高权限后重试。')
  }
}

function safeName(input, fallback) {
  const value = String(input || fallback || 'mold-scheme')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_NAME_LENGTH)
  return value || 'mold-scheme'
}

function fileStem(file) {
  return nodePath.basename(String(file || ''), nodePath.extname(String(file || ''))) || 'mold-scheme'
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
  return {
    partsCount: Number(report.partsCount) || 0,
    solidCount: Number(report.solidCount) || 0,
    holes,
    pockets,
    counterbores,
    coolingBores: Number((report.machining && report.machining.coolingBores) || 0),
    gates: Number((report.machining && report.machining.gates) || 0),
    interferencePairs: Number(interference.checkedPairs) || 0,
    unexpectedInterference: unexpectedPairs.length,
    expectedContacts: expectedPairs.length,
    interference: {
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
        ? '非预期 ' + (Number(interference.summary.unexpected) || 0) + ' 对 / 应配合 ' + (Number(interference.summary.expectedContacts) || 0) + ' 对'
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
    throw new Error(label + '不是合法 JSON：' + errorMessage(error))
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
  const scenePath = nodePath.join(folder, name + '.mold')
  if (!overwrite && (fs.existsSync(reportPath) || fs.existsSync(scenePath))) {
    throw new Error('方案目录已存在：' + nodePath.basename(folder) + '；需要重新生成请传 overwrite: true，或换一个 name。')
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

function pushWarning(list, value) {
  const text = String(value || '').trim()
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
    '# 产品分析 · ' + String((analysis && analysis.source && analysis.source.name) || '产品'),
    '',
    '- 来源：' + String((analysis && analysis.source && analysis.source.file) || '') + '（' + String((analysis && analysis.source && analysis.source.format) || '') + '）',
    '- 基础：' + String((analysis && analysis.source && analysis.source.base) || '') + '；Python：' + ((analysis && analysis.source && analysis.source.pythonUsed) ? '已使用' : '未使用'),
    '- 包围盒：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.z) + ' mm',
    '- 体积 / 重量：' + formatNumber(Number(product.volumeMm3) / 1000, 2) + ' cm³ / ' + formatNumber(product.weightG, 1) + ' g',
    '- 投影面积：' + formatNumber(Number(product.projectedAreaMm2) / 100, 1) + ' cm²',
    '- 等效壁厚：' + formatNumber(product.wallThicknessMm && product.wallThicknessMm.min, 2) + '–' + formatNumber(product.wallThicknessMm && product.wallThicknessMm.mean, 2) + ' mm（' + String((product.wallThicknessMm && product.wallThicknessMm.method) || '') + '）',
    '- 拔模角：最小 ' + formatNumber(product.draftDeg && product.draftDeg.min, 1) + '°，平均 ' + formatNumber(product.draftDeg && product.draftDeg.mean, 1) + '°',
    '- 孔：' + ((product.holes && product.holes.length) || 0) + ' 个；倒扣候选：' + ((product.undercuts && product.undercuts.length) || 0) + ' 个',
    '',
    '## DFM 风险',
    '',
  ]
  const risks = Array.isArray(analysis && analysis.risks) ? analysis.risks : []
  if (risks.length === 0) lines.push('- 未发现高置信度 DFM 风险（不代表可以直接开模，仍需人工评审）。')
  for (const risk of risks) {
    lines.push('- [' + String(risk.severity || 'medium') + '] ' + String(risk.title || '') + '：' + String(risk.detail || '') + (risk.suggestion ? '；建议：' + risk.suggestion : ''))
  }
  const processFit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  if (processFit) {
    lines.push('', '## 工艺可行性', '')
    const verdictText = processFit.verdict === 'not-recommended' ? '不建议用注塑模' : (processFit.verdict === 'conditional' ? '有条件通过' : '常规适合')
    lines.push('- 判定：' + verdictText + '（' + String(processFit.summary || '') + '）')
    lines.push('- 材料：' + String((processFit.material && processFit.material.display) || '未提供') + '；产品类型：' + String(processFit.productTypeLabel || processFit.productType || '自动'))
    for (const item of Array.isArray(processFit.blockers) ? processFit.blockers : []) lines.push('- [硬性限制] ' + String(item.title || '') + '：' + String(item.detail || ''))
    for (const item of Array.isArray(processFit.cautions) ? processFit.cautions : []) lines.push('- [' + String(item.severity || 'medium') + '] ' + String(item.title || '') + '：' + String(item.detail || ''))
    const alternatives = Array.isArray(processFit.alternatives) ? processFit.alternatives : []
    if (alternatives.length > 0) lines.push('- 替代工艺建议：' + alternatives.join('；'))
  }
  lines.push('', '## 假设与警告', '')
  const allWarnings = [...(warnings || []), ...((analysis && analysis.source && analysis.source.warnings) || [])]
  if (allWarnings.length === 0) lines.push('- 无')
  for (const warning of allWarnings) lines.push('- ' + String(warning))
  return lines.join('\n') + '\n'
}

function analysisSummaryText(analysis, warnings, folderRel) {
  const product = (analysis && analysis.product) || {}
  const lines = [
    '产品分析完成：' + folderRel,
    '· 包围盒：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.z) + ' mm',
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
      lines.push('', '后续 mold_scheme_generate 会拒绝生成模具方案（未生成任何模具文件）；请按上面的替代工艺与用户确认。')
      return lines.join('\n')
    }
  }
  if (warnings && warnings.length) lines.push('· 警告：' + warnings.slice(0, 3).join('；'))
  lines.push('', '下一步：确认材料/订单量/精度/地区后调用 mold_scheme_generate 生成模具方案。')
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

function scenePathOf(folder, name) {
  return nodePath.join(folder, name + '.mold')
}

function loadReport(workspace, value) {
  const target = resolveWorkspacePath(workspace, value, '方案文件')
  if (!fs.existsSync(target)) throw new Error('方案文件不存在：' + toRel(workspace, target))
  const extension = nodePath.extname(target).toLowerCase()
  const folder = nodePath.dirname(target)
  let reportPath = ''
  let name = ''
  if (extension === '.mold') {
    name = nodePath.basename(target, '.mold')
    reportPath = nodePath.join(folder, 'report.json')
    if (!fs.existsSync(reportPath)) {
      throw new Error('.mold 缺少同目录 report.json（可能被移动过）；请重新生成方案或传 report.json。')
    }
  } else if (nodePath.basename(target).toLowerCase() === 'report.json') {
    reportPath = target
    name = nodePath.basename(folder) || 'mold-scheme'
  } else {
    throw new Error('只接受 .mold 方案文件或 report.json：' + toRel(workspace, target))
  }
  const report = readJsonFile(reportPath, '方案报告')
  if (!report || report.schema !== REPORT_SCHEMA) {
    throw new Error('不是 planb-injection-mold 方案报告（schema 应为 ' + REPORT_SCHEMA + '）：' + toRel(workspace, reportPath))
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
  const file = scenePathOf(folder, name)
  const text = JSON.stringify(scene, null, 2) + '\n'
  const bytes = Buffer.byteLength(text, 'utf8')
  fs.writeFileSync(file, text, 'utf8')
  if (bytes > MAX_PREVIEW_BYTES) {
    pushWarning(warnings, '预览文件超过 2 MB（' + Math.round(bytes / 1024) + ' KB），宿主预览可能跳过；可减少腔数或重新生成。')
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
    const name = safeName(args.name || fileStem(inputPath), 'product')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    prepareFolder(folder, false)
    const python = resolvePython(settings, logger)
    const result = await analyzeInput(
      { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, name },
      { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
    )
    if (!result || result.ok !== true) throw new Error((result && result.error) || '产品分析失败')
    const analysis = result.analysis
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
    writeTextFile(nodePath.join(inputDir, 'input-report.md'), inputReportMarkdown(analysis, result.warnings))
    const deliverables = []
    const analysisFile = nodePath.join(inputDir, 'analysis.json')
    const reportFile = nodePath.join(inputDir, 'input-report.md')
    for (const entry of [analysisFile, reportFile]) {
      const deliverable = deliverableOf(workspace, entry, toRel(workspace, entry))
      if (deliverable) deliverables.push(deliverable)
    }
    return {
      ok: true,
      output: analysisSummaryText(analysis, [...(result.warnings || []), ...((analysis.source && analysis.source.warnings) || [])], toRel(workspace, folder)),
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
      name = safeName(args.name || folderName, 'mold-scheme')
      if (name !== folderName) {
        throw new Error('analysis 属于目录 ' + folderName + '，name 必须与目录一致；或改用 path 重新分析生成新方案。')
      }
      ensureSchemeNotGenerated(folder, name, overwrite)
      if (overwrite && fs.existsSync(folder)) {
        throw new Error('analysis 位于输出目录内，不能覆盖重建；请改用 path 从头生成，或换 name。')
      }
    } else if (args.path) {
      const inputPath = resolveWorkspacePath(workspace, args.path, '产品图纸')
      if (!fs.existsSync(inputPath)) throw new Error('找不到产品图纸：' + toRel(workspace, inputPath))
      name = safeName(args.name || fileStem(inputPath), 'mold-scheme')
      folder = nodePath.join(workspace, subdir, name)
      folderExistedBefore = fs.existsSync(folder)
      ensureSchemeNotGenerated(folder, name, overwrite)
      prepareFolder(folder, overwrite)
      const python = resolvePython(settings, logger)
      const analyzed = await analyzeInput(
        { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, name },
        { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
      )
      if (!analyzed || analyzed.ok !== true) throw new Error((analyzed && analyzed.error) || '产品分析失败')
      analysis = analyzed.analysis
      for (const warning of analyzed.warnings || []) pushWarning(warnings, warning)
    } else {
      throw new Error('需要提供 path（产品图纸）或 analysis（已分析结果）之一。')
    }
    for (const warning of (analysis.source && analysis.source.warnings) || []) pushWarning(warnings, warning)
    const inputDir = nodePath.join(folder, 'input')
    mkdirp(inputDir)
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    writeTextFile(nodePath.join(inputDir, 'input-report.md'), inputReportMarkdown(analysis, warnings))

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
    writeTextFile(nodePath.join(inputDir, 'input-report.md'), inputReportMarkdown(analysis, warnings))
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
    if (!schemeResult || !schemeResult.design) throw new Error('模具设计计算失败：scheme.js 没有返回 design')
    const design = schemeResult.design
    let vendorCatalog = null
    let vendorCatalogSummary = null
    try {
      vendorCatalog = loadVendorCatalog(settings.vendorCatalogPath)
      for (const warning of vendorCatalog.warnings || []) pushWarning(warnings, warning)
      if (vendorCatalog.entries.length && Array.isArray(design.standardParts)) {
        const enriched = enrichVendorStandardParts(design.standardParts, vendorCatalog)
        if (enriched.matched > 0) {
          design.standardParts = enriched.rows
          pushWarning(warnings, '供应商目录匹配 ' + enriched.matched + ' 个标准件，STEP 元数据已写入 BOM 行')
        }
      }
      vendorCatalogSummary = summarizeVendorCatalog(vendorCatalog)
    } catch (error) {
      pushWarning(warnings, '供应商 STEP 目录读取失败：' + (error instanceof Error ? error.message : String(error)))
    }
    for (const warning of schemeResult.warnings || []) pushWarning(warnings, warning)
    const processResult = buildProcess({ analysis, design, options, catalog })
    if (!processResult || !processResult.process) throw new Error('模具工艺计算失败：process.js 没有返回 process')
    const processInfo = processResult.process
    for (const warning of processResult.warnings || []) pushWarning(warnings, warning)
    const costResult = buildCost({ analysis, design, process: processInfo, options, catalog })
    if (!costResult || !costResult.cost) throw new Error('模具报价计算失败：cost.js 没有返回 cost')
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

    // 3D 装配与预览网格：加工级优先，失败或要求示意时回退 L1 示意装配
    const meshFallback = buildPreviewMeshes({ analysis, design })
    for (const warning of (meshFallback && meshFallback.warnings) || []) pushWarning(warnings, warning)
    let parts = Array.isArray(meshFallback && meshFallback.parts) ? meshFallback.parts : []
    let threeFiles = {}
    let assemblyReport = null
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
            preview: { maxParts: 80, maxTriangles: 90000 },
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
            pushWarning(warnings, '加工级 3D 生成失败，已回退示意装配：' + String((three && three.error) || '未知原因'))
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
            for (const warning of legacy.warnings || []) pushWarning(warnings, warning)
          } else {
            pushWarning(warnings, '3D 装配导出降级为示意几何：' + String((legacy && legacy.error) || '没有可用的 3D 数据'))
          }
        }
      } else {
        pushWarning(warnings, '未找到 cadquery/OCP 的 Python 环境：3D 预览使用示意几何，STEP/STL 跳过；安装 Python 依赖后可重建。')
      }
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
          pushWarning(warnings, '加工级 2D 图纸失败，已回退示意图纸：' + String((man && man.error) || '未知原因'))
        }
      }
      if (!usedManufacturing) {
        const drawingResult = buildDrawings({ name, options, analysis, design, process: processInfo, cost })
        const jsSheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
        for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
        if (jsSheets.length === 0) pushWarning(warnings, '2D 图纸生成失败或为空，方案仍包含 BOM/工艺/报价与 3D 预览。')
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
        pdfFiles.push({ id: sheet.id, pdf: nodePath.join(folder, sheet.pdf), png: sheet.png ? nodePath.join(folder, sheet.png) : '' })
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
        pushWarning(warnings, '图纸 PDF/PNG 转换跳过：' + String((pdf && pdf.error) || '未知原因'))
      }
      for (const warning of (pdf && pdf.warnings) || []) pushWarning(warnings, warning)
    }

    const reportPath = nodePath.join(folder, 'report.json')
    const sceneFile = scenePathOf(folder, name)
    const schemeMd = nodePath.join(folder, 'scheme.md')
    const reportHtml = nodePath.join(folder, 'report.html')
    const processMd = nodePath.join(folder, 'process.md')
    const quoteMd = nodePath.join(folder, 'quote.md')
    const rfqMd = nodePath.join(folder, 'rfq.md')
    const bomCsv = nodePath.join(folder, 'bom.csv')
    const standardCsv = nodePath.join(folder, 'standard-parts.csv')
    const processCsv = nodePath.join(folder, 'process.csv')
    const quoteCsv = nodePath.join(folder, 'quote.csv')

    const drawingArtifacts = []
    const drawingSeen = new Set()
    for (const sheet of drawingMeta) {
      for (const [format, relative] of [['dxf', sheet.dxf], ['svg', sheet.svg], ['pdf', sheet.pdf], ['png', sheet.png]]) {
        if (!relative) continue
        const file = drawingFileAbs(workspace, folder, relative)
        if (!file || drawingSeen.has(file)) continue
        drawingSeen.add(file)
        drawingArtifacts.push({ path: file, id: sheet.id + '-' + format, label: sheet.title + ' ' + format.toUpperCase(), format })
      }
    }
    const artifacts = artifactList(workspace, [
      { path: sceneFile, id: 'scene', label: '交互方案', format: 'mold' },
      { path: schemeMd, id: 'scheme', label: '方案说明书', format: 'md' },
      { path: reportHtml, id: 'report-html', label: '自包含报告', format: 'html' },
      { path: quoteMd, id: 'quote', label: '报价单', format: 'md' },
      { path: rfqMd, id: 'rfq', label: '供应商询价包', format: 'md' },
      { path: reportPath, id: 'report', label: '结构化报告', format: 'json' },
      ...drawingArtifacts,
      ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' PDF', format: 'pdf' })),
      { path: threeFiles.step || nodePath.join(threeDir, 'mold-assembly.step'), id: '3d-step', label: '模具 3D 装配（STEP）', format: 'step' },
      { path: threeFiles.stl || nodePath.join(threeDir, 'mold-assembly.stl'), id: '3d-stl', label: '模具 3D 装配（STL）', format: 'stl' },
      { path: threeFiles.isometricSvg || nodePath.join(threeDir, 'isometric.svg'), id: '3d-svg', label: '3D 等轴测图', format: 'svg' },
      { path: threeFiles.machiningPlan || '', id: 'machining-plan', label: '加工计划（开框/孔/水路/浇注）', format: 'json' },
      { path: threeFiles.assemblyReport || '', id: 'assembly-report', label: '装配与干涉报告', format: 'json' },
      { path: threeFiles.partsManifest || '', id: 'parts-manifest', label: '逐件 STEP 清单', format: 'json' },
      { path: bomCsv, id: 'bom', label: 'BOM', format: 'csv' },
      { path: standardCsv, id: 'standard-parts', label: '标准件清单', format: 'csv' },
      { path: processCsv, id: 'process', label: '工艺卡', format: 'csv' },
      { path: quoteCsv, id: 'quote-csv', label: '报价明细', format: 'csv' },
    ], { requireExisting: false })

    let machiningPlan = null
    if (machiningPlanPath) {
      try {
        machiningPlan = readJsonFile(machiningPlanPath, '加工计划')
      } catch (error) {
        pushWarning(warnings, '加工计划读取失败，结构校核跳过：' + errorMessage(error))
      }
    }
    const assemblyValidation = assemblyReport && machiningPlan
      ? validateAssembly({ design, plan: machiningPlan, assemblyReport })
      : null
    if (assemblyValidation) {
      for (const warning of (assemblyValidation.checks || []).filter((item) => item.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '结构校核[' + String(warning.status) + '] ' + String(warning.label) + '：' + String(warning.detail))
      }
    }
    // 机构校核在加工计划生成后执行：滑块/斜顶/热流道/冷却的行程、间隙与 BOM 一致性
    const mechanismValidation = machiningPlan
      ? validateMechanism({ design, plan: machiningPlan, assemblyReport, analysis })
      : null
    if (mechanismValidation) {
      for (const warning of (mechanismValidation.checks || []).filter((item) => item.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '机构校核[' + String(warning.status) + '] ' + String(warning.label) + '：' + String(warning.detail))
      }
    }
    // P1 标准件元数据回填 + P2/P3 细节校核：只补字段与检查项，不改设计数量/单价/金额
    let detailCheck = null
    if (machiningPlan) {
      const enriched = enrichStandardParts(design, machiningPlan)
      if (enriched.enriched > 0) {
        pushWarning(warnings, '标准件元数据已回填 ' + enriched.enriched + ' / ' + enriched.rows + ' 行（code/spec/standard/fit/dataQuality，dataQuality=reference）')
      }
      detailCheck = buildDetailChecks({ design, plan: machiningPlan, assemblyReport, mechanismValidation })
      for (const item of (detailCheck.checks || []).filter((entry) => entry.status !== 'pass').slice(0, 4)) {
        pushWarning(warnings, '细节校核[' + String(item.status) + '] ' + String(item.label) + '：' + String(item.detail))
      }
    }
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
        machiningPlan: machiningPlanPath ? toRel(workspace, machiningPlanPath) : '',
        assembly: assemblyReport,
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
    if (!reportResult || typeof reportResult.markdown !== 'string') throw new Error('报告生成失败：report.js 没有返回 markdown')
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
    pushDeliverable(sceneFile, '注塑模具方案（右侧预览：概览 / 3D / 2D / BOM / 工艺 / 报价 / 风险）')
    pushDeliverable(schemeMd, '模具方案说明书（Markdown）')
    pushDeliverable(reportHtml, '自包含方案报告（HTML）')
    if (drawingMeta[0] && drawingMeta[0].dxf) pushDeliverable(nodePath.join(folder, drawingMeta[0].dxf), '模具总装图（DXF）')
    if (drawingMeta[1] && drawingMeta[1].dxf) pushDeliverable(nodePath.join(folder, drawingMeta[1].dxf), '型腔镶件图（DXF）')
    pushDeliverable(threeFiles.step || nodePath.join(threeDir, 'mold-assembly.step'), '模具 3D 装配（STEP）')
    if (threeFiles.machiningPlan) pushDeliverable(threeFiles.machiningPlan, '加工计划（开框/孔/水路/浇注）')
    if (threeFiles.assemblyReport) pushDeliverable(threeFiles.assemblyReport, '装配与干涉/间隙报告')
    pushDeliverable(bomCsv, '标准件 BOM（CSV）')
    pushDeliverable(quoteMd, '模具报价单（Markdown）')
    if (cost.rfq && cost.rfq.markdown) pushDeliverable(rfqMd, '供应商询价包（含 BOM/费用摘要、技术与交付要求）')
    pushDeliverable(processCsv, '模具工艺卡（CSV）')

    const cavity = design.cavity || {}
    const moldBase = design.moldBase || {}
    const gating = design.gating || {}
    const cooling = design.cooling || {}
    const ejection = design.ejection || {}
    const machiningSummary = summarizeMachining(assemblyReport, drawingsReport, assemblyValidation, mechanismValidation, detailCheck)
    const lines = [
      '模具方案已生成：' + toRel(workspace, folder),
      '· 工艺可行性：' + (processFit.verdict === 'conditional' ? '有条件通过（' + (processFit.cautions || []).length + ' 项注意，需专项评审，不可直接开模）' : (processFit.verdict === 'suitable' ? '常规适合' : '不建议')),
      '· 产品：' + formatNumber(design.product && design.product.lengthMm) + ' × ' + formatNumber(design.product && design.product.widthMm) + ' × ' + formatNumber(design.product && design.product.heightMm) + ' mm，材料 ' + String((design.product && design.product.materialName) || options.material) + '，投影面积 ' + formatNumber((design.product && design.product.projectedAreaCm2) || 0) + ' cm²',
      '· 型腔：' + String(cavity.count || 0) + ' 腔（' + String(cavity.layout || '') + '），模架 ' + String(moldBase.brand || '') + ' ' + String(moldBase.code || '') + '（' + formatNumber(moldBase.wMm) + ' × ' + formatNumber(moldBase.lMm) + ' mm），A/B 板 ' + formatNumber(moldBase.plateStack && moldBase.plateStack.cavityPlateMm) + '/' + formatNumber(moldBase.plateStack && moldBase.plateStack.corePlateMm) + ' mm',
      '· 浇注：' + String(gating.type || '') + '（' + String(gating.gate && gating.gate.kind) + '）；冷却：' + String((cooling.circuits && cooling.circuits.length) || 0) + ' 回路 Φ' + formatNumber(cooling.diameterMm) + '；顶出：' + String((ejection.pinSummary && ejection.pinSummary.count) || 0) + ' 支 Φ' + formatNumber(ejection.pinSummary && ejection.pinSummary.diaMm) + ' 顶针',
      '· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日；报价：' + formatMoney(cost.totalCny) + '（含税，单腔摊销 ' + formatMoney(cost.perCavityCny) + '）',
      '· 几何：' + (detailEffective === 'machining' ? '加工级（模板开框/孔系/冷却钻孔/浇注切除、标准件实体、XCAF 装配、HLR 加工图、干涉检查）' : '示意级（快速装配与示意图纸；detail=schematic）'),
      '· 结构校核：' + (assemblyValidation ? ('通过 ' + assemblyValidation.summary.pass + ' / 警告 ' + assemblyValidation.summary.warn + ' / 失败 ' + assemblyValidation.summary.fail) : '未执行（无加工计划）'),
      '· 机构校核：' + (mechanismValidation
        ? ('滑块 ' + mechanismValidation.mechanism.sliderCount + ' / 斜顶 ' + mechanismValidation.mechanism.lifterCount
          + ' / 热喷嘴 ' + mechanismValidation.mechanism.nozzleCount + ' / 隔水片 ' + mechanismValidation.mechanism.baffleCount
          + ' / 集水块 ' + mechanismValidation.mechanism.junctionBlockCount
          + '；通过 ' + mechanismValidation.summary.pass + ' / 警告 ' + mechanismValidation.summary.warn + ' / 失败 ' + mechanismValidation.summary.fail
          + (mechanismValidation.mechanism.minSliderClearanceMm !== null ? '；全行程最小间隙 ' + mechanismValidation.mechanism.minSliderClearanceMm + ' mm' : ''))
        : '未执行（无加工计划）'),
      '· 2D：' + String(drawingMeta.length) + ' 张图纸（DXF/SVG' + (pdfFiles.length ? '/PDF' : '') + '）；3D：' + (threeFiles.step ? 'STEP + STL' : '示意网格（无 Python）'),
      ...(machiningSummary ? [
        '· 加工特征：孔 ' + machiningSummary.holes + ' / 沉头 ' + machiningSummary.counterbores + ' / 沉台 ' + machiningSummary.pockets + ' / 冷却钻孔 ' + machiningSummary.coolingBores + ' / 浇口 ' + machiningSummary.gates,
        '· 干涉检查：' + machiningSummary.interferencePairs + ' 对，非预期 ' + machiningSummary.unexpectedInterference + ' 对；逐件 STEP 与加工计划已写入 3d/',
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
    return fail(error, started)
  }
}

async function build3dTool(args, runCtx, settings, logger) {
  const started = nowMs()
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const { report, folder, name } = loadReport(workspace, args.scheme)
    const python = resolvePython(settings, logger)
    if (!python.command) throw new Error('3D 装配需要 Python（cadquery/OCP）。请在插件设置里填 Python 解释器，或安装 CADQuery 依赖。')
    const warnings = []
    const analysis = analysisWithAbsolutePaths(report.analysis, workspace, folder)
    const requested = args.detail === 'machining' || args.detail === 'schematic'
      ? args.detail
      : (report.detail === 'schematic' ? 'schematic' : 'machining')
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
        preview: { maxParts: 80, maxTriangles: 90000 },
        logger,
      })
      if (three && three.ok) {
        detailEffective = 'machining'
      } else {
        pushWarning(warnings, '加工级 3D 重建失败，已回退示意装配：' + String((three && three.error) || '未知原因'))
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
    if (!three || three.ok !== true) throw new Error((three && three.error) || '3D 装配导出失败')
    report.detail = detailEffective
    report.requestedDetail = requested
    if (detailEffective === 'machining') {
      const previous = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
      report.manufacturing = {
        ...previous,
        detail: 'machining',
        machiningPlan: (three.files && three.files.machiningPlan) ? toRel(workspace, three.files.machiningPlan) : (previous.machiningPlan || ''),
        assembly: three.report || null,
      }
    }
    let refreshPlan = null
    if (detailEffective === 'machining' && three.files && three.files.machiningPlan) {
      try {
        refreshPlan = readJsonFile(three.files.machiningPlan, '加工计划')
      } catch (error) {
        pushWarning(warnings, '加工计划读取失败，结构校核跳过：' + errorMessage(error))
      }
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
        pushWarning(warnings, '细节校核[' + String(item.status) + '] ' + String(item.label) + '：' + String(item.detail))
      }
    }
    if (report.manufacturing && typeof report.manufacturing === 'object') {
      report.manufacturing.validation = refreshValidation
      report.manufacturing.mechanismValidation = refreshMechanismValidation
      report.manufacturing.detailCheck = refreshDetailCheck
      report.manufacturing.detailFeatureSummary = refreshDetailCheck ? refreshDetailCheck.featureSummary : null
    }
    writeJsonFile(nodePath.join(folder, 'report.json'), report)
    const parts = Array.isArray(three.parts) && three.parts.length > 0 ? three.parts : buildPreviewMeshes({ analysis, design: report.design }).parts
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.mold 方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        { path: (three.files && three.files.step) || '', id: '3d-step', label: '模具 3D 装配（STEP）', format: 'step' },
        { path: (three.files && three.files.stl) || '', id: '3d-stl', label: '模具 3D 装配（STL）', format: 'stl' },
        { path: (three.files && three.files.isometricSvg) || '', id: '3d-svg', label: '3D 等轴测图', format: 'svg' },
        { path: (three.files && three.files.machiningPlan) || '', id: 'machining-plan', label: '加工计划（开框/孔/水路/浇注）', format: 'json' },
        { path: (three.files && three.files.assemblyReport) || '', id: 'assembly-report', label: '装配与干涉报告', format: 'json' },
        { path: (three.files && three.files.partsManifest) || '', id: 'parts-manifest', label: '逐件 STEP 清单', format: 'json' },
      ])
      const merged = Array.isArray(scene.artifacts) ? scene.artifacts : []
      for (const item of artifacts) {
        if (!merged.some((entry) => entry.path === item.path)) merged.push(item)
      }
      sceneSummaryPatch(scene, { parts: quantizeParts(parts), artifacts: merged, warnings })
      scene.detail = detailEffective
      scene.processFit = report.processFit || scene.processFit || null
      // 重建 3D 时保留已有 CAE 摘要，避免覆盖后制造页 CAE 卡消失。
      const previousCae = scene.manufacturing && typeof scene.manufacturing === 'object' ? scene.manufacturing.cae : null
      const machiningSummary = summarizeMachining(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings, refreshValidation, refreshMechanismValidation, refreshDetailCheck)
      const sceneAlignment = alignmentOf(parts)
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
      { path: (three.files && three.files.step) || '', description: '模具 3D 装配（STEP）' },
      { path: (three.files && three.files.stl) || '', description: '模具 3D 装配（STL）' },
      { path: (three.files && three.files.isometricSvg) || '', description: '3D 等轴测图（SVG）' },
      { path: (three.files && three.files.machiningPlan) || '', description: '加工计划（开框/孔/水路/浇注）' },
      { path: (three.files && three.files.assemblyReport) || '', description: '装配与干涉/间隙报告' },
    ]) {
      if (!entry.path) continue
      const deliverable = deliverableOf(workspace, entry.path, entry.description)
      if (deliverable) deliverableList.push(deliverable)
    }
    const machiningSummary = summarizeMachining(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings, refreshValidation, refreshMechanismValidation, refreshDetailCheck)
    const outputLines = [
      '模具 3D 装配已重建：' + toRel(workspace, folder) + '/3d',
      '· 精细度：' + (detailEffective === 'machining' ? '加工级（开框/孔系/冷却钻孔/浇注切除、XCAF 命名装配）' : '示意级（detail=schematic）'),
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
      outputLines.push('· 干涉检查：' + machiningSummary.interferencePairs + ' 对，非预期 ' + machiningSummary.unexpectedInterference + ' 对')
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
    const requested = args.detail === 'machining' || args.detail === 'schematic'
      ? args.detail
      : (report.detail === 'schematic' ? 'schematic' : 'machining')
    const manufacturing = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
    const machiningPlanPath = manufacturing.machiningPlan ? resolveStoredPath(workspace, folder, manufacturing.machiningPlan) : null
    const partsDir = nodePath.join(folder, '3d', 'parts')
    const assemblyStepPath = nodePath.join(folder, '3d', 'mold-assembly.step')
    let sheets = []
    let drawingMeta = []
    let drawingsReport = null
    let detailEffective = 'schematic'
    let pdfFiles = []
    if (requested === 'machining' && python.command && machiningPlanPath && fs.existsSync(partsDir)) {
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
          pdfFiles.push({ id: sheet.id, pdf: nodePath.join(folder, sheet.pdf), png: sheet.png ? nodePath.join(folder, sheet.png) : '' })
        }
      } else {
        pushWarning(warnings, '加工级 2D 图纸重建失败，已回退示意图纸：' + String((man && man.error) || '未知原因'))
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
      if (sheets.length === 0) throw new Error('2D 图纸生成失败：drawing.js 没有返回图纸。')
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
          pushWarning(warnings, '图纸 PDF/PNG 转换跳过：' + String((pdf && pdf.error) || '未知原因'))
        }
      }
    }
    const previewDrawings = readPreviewDrawings(workspace, folder, drawingMeta)
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.mold 方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        ...drawingMeta.flatMap((sheet) => ['dxf', 'svg', 'pdf', 'png']
          .map((format) => {
            const relative = sheet[format]
            if (!relative) return null
            const abs = drawingFileAbs(workspace, folder, relative)
            if (!abs) return null
            return { path: abs, id: sheet.id + '-' + format, label: sheet.title + ' ' + format.toUpperCase(), format }
          })
          .filter(Boolean)),
        ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' PDF', format: 'pdf' })),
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
    report.detail = detailEffective
    report.manufacturing = {
      ...(report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}),
      detail: detailEffective,
      drawings: drawingsReport,
    }
    writeJsonFile(nodePath.join(folder, 'report.json'), report)
    const deliverableList = []
    for (const sheet of drawingMeta) {
      for (const relative of [sheet.dxf, sheet.svg, sheet.pdf]) {
        if (!relative) continue
        const deliverable = deliverableOf(workspace, nodePath.join(folder, relative), sheet.title + '（' + nodePath.extname(relative).slice(1).toUpperCase() + '）')
        if (deliverable) deliverableList.push(deliverable)
      }
    }
    for (const file of pdfFiles) {
      if (!file.pdf) continue
      const deliverable = deliverableOf(workspace, file.pdf, '模具图纸 PDF')
      if (deliverable) deliverableList.push(deliverable)
    }
    const dimCount = drawingMeta.reduce((sum, sheet) => sum + (Number(sheet.dimCount) || 0), 0)
    return {
      ok: true,
      output: '模具 2D 图纸已重建：' + toRel(workspace, folder) + '/drawings\n· 精细度：' + (detailEffective === 'machining' ? '加工级（HLR 真实投影 + DXF DIMENSION，尺寸实体 ' + dimCount + ' 个）' : '示意图纸（detail=schematic）') + '\n· 图纸：' + drawingMeta.length + ' 张（DXF/SVG' + (pdfFiles.length ? '/PDF' : '') + '）' + (warnings.length ? '\n· 警告：' + warnings.slice(0, 4).join('；') : ''),
      durationMs: nowMs() - started,
      deliverables: deliverableList.slice(0, 12),
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started)
  }
}

async function quoteTool(args, runCtx) {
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
      cae: report.cae,
      warnings,
    })
    report.options = options
    report.process = processInfo
    report.cost = cost
    report.warnings = [...(report.warnings || []), ...warnings]
    writeJsonFile(nodePath.join(folder, 'report.json'), report)
    writeTextFile(nodePath.join(folder, 'quote.md'), reportResult.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, 'rfq.md'), cost.rfq && typeof cost.rfq.markdown === 'string' ? cost.rfq.markdown : '')
    writeTextFile(nodePath.join(folder, 'quote.csv'), (reportResult.csv && reportResult.csv.quote) || '')
    writeTextFile(nodePath.join(folder, 'scheme.md'), reportResult.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), reportResult.html || '')
    const sceneFile = scenePathOf(folder, name)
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
      { path: nodePath.join(folder, 'quote.md'), label: '模具报价单（Markdown）' },
      { path: nodePath.join(folder, 'rfq.md'), label: '供应商询价包（Markdown）' },
      { path: nodePath.join(folder, 'quote.csv'), label: '报价明细（CSV）' },
      { path: nodePath.join(folder, 'report.json'), label: '结构化报告（JSON）' },
      { path: sceneFile, label: '注塑模具方案（.mold）' },
    ]) {
      const deliverable = deliverableOf(workspace, entry.path, entry.label)
      if (deliverable) deliverableList.push(deliverable)
    }
    return {
      ok: true,
      output: '模具报价已重算：' + toRel(workspace, folder) + '\n· 订单：' + String(options.quantity) + ' 件；地区：' + String(cost.regionName || options.region) + '；精度：' + String(options.precision) + '\n· 总价：' + formatMoney(cost.totalCny) + '（含税，单腔摊销 ' + formatMoney(cost.perCavityCny) + '）\n· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日' + (args.note ? '\n· 备注：' + String(args.note) : ''),
      durationMs: nowMs() - started,
      deliverables: deliverableList,
      deliverable: deliverableList[0],
    }
  } catch (error) {
    return fail(error, started)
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

/** cae.js 的 artifacts 是 { kind, path, label }；这里转成 .mold/report 统一的 { id, label, path, format }。 */
function caeArtifacts(workspace, files) {
  const entries = []
  for (const item of (files && Array.isArray(files.artifacts) ? files.artifacts : [])) {
    if (!item || typeof item.path !== 'string' || item.path.trim() === '') continue
    const format = nodePath.extname(item.path).replace('.', '').toLowerCase() || 'file'
    entries.push({
      path: item.path,
      id: String(item.kind || format),
      label: String(item.label || nodePath.basename(item.path)),
      format,
    })
  }
  return artifactList(workspace, entries)
}

const CAE_ARTIFACT_LABELS = {
  'cae-report': 'CAE 结果报告（JSON）',
  'cae-readme': 'CAE 使用说明（Markdown）',
  'calculix-deck': 'CalculiX 输入 deck（INP）',
  'calculix-run-script': 'CalculiX 运行脚本',
  'calculix-log': 'CalculiX 求解日志',
  'calculix-dat': 'CalculiX DAT 结果',
  'calculix-frd': 'CalculiX FRD 结果',
  'openfoam-case': 'OpenFOAM/openInjMoldSim case',
  'openfoam-run-script': 'openInjMoldSim 运行脚本',
  'openfoam-stl': 'OpenFOAM 产品 STL',
  'cae-mesh': 'CAE 体网格',
}

function caeStatusText(cae) {
  const status = String((cae && cae.status) || '')
  if (status === 'completed') return '已实跑并解析结果'
  if (status === 'solver-missing') return '未安装求解器（仅导出输入包）'
  if (status === 'solver-failed') return '求解失败（仅保留输入包）'
  if (status === 'exported') return '仅导出输入包（未实跑）'
  return status || '未知'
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
      throw new Error('CAE 需要 Python（gmsh）生成体网格与 CalculiX deck；请在插件设置里填 Python 解释器，并确认已安装 gmsh。')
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
    if (!cae || typeof cae !== 'object') throw new Error('CAE 模块没有返回 cae 对象')
    for (const warning of result.warnings || []) pushWarning(warnings, warning)
    for (const warning of cae.warnings || []) pushWarning(warnings, warning)
    const files = result.files && typeof result.files === 'object' ? result.files : {}
    const caeArtifactList = caeArtifacts(workspace, files)
    let caeSummary = null
    try {
      caeSummary = cae.summary && typeof cae.summary === 'object' ? cae.summary : summarizeCae(cae)
    } catch (error) {
      pushWarning(warnings, 'CAE 摘要生成失败：' + errorMessage(error))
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
    writeTextFile(nodePath.join(folder, 'scheme.md'), reportResult.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), reportResult.html || '')

    const sceneFile = scenePathOf(folder, name)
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
      pushWarning(warnings, '没有找到 .mold 方案文件：CAE 摘要只写入 report.json，预览页不会显示 CAE 卡。')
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
    const caeReportFile = files.report && fs.existsSync(files.report)
      ? files.report
      : (fs.existsSync(nodePath.join(caeDir, 'cae-report.json')) ? nodePath.join(caeDir, 'cae-report.json') : '')
    pushDeliverable(caeReportFile, 'CAE 结果报告（JSON，schema planb-mold/cae/v1）')
    pushDeliverable(files.readme, 'CAE 使用说明（Markdown）')
    pushDeliverable(files.calculix && files.calculix.deck, 'CalculiX 输入 deck（INP）')
    pushDeliverable(files.calculix && files.calculix.dat, 'CalculiX DAT 结果')
    pushDeliverable(files.calculix && files.calculix.frd, 'CalculiX FRD 结果')
    pushDeliverable(files.openfoam && files.openfoam.runScript, 'openInjMoldSim 运行脚本')
    pushDeliverable(files.openfoam && files.openfoam.processJson, 'openInjMoldSim 工艺参数（JSON）')
    if (sceneUpdated) pushDeliverable(sceneFile, '注塑模具方案（.mold，含 CAE 摘要）')

    const summary = caeSummary || {}
    const calc = cae.calculix && typeof cae.calculix === 'object' ? cae.calculix : {}
    const foam = cae.openfoam && typeof cae.openfoam === 'object' ? cae.openfoam : {}
    const processInfo = cae.process && typeof cae.process === 'object' ? cae.process : {}
    const temperatureRange = summary.temperatureRangeC && typeof summary.temperatureRangeC === 'object'
      ? summary.temperatureRangeC
      : {}
    const lines = [
      'CAE 输入包已生成：' + toRel(workspace, caeDir),
      '· 范围：' + String(options.solver) + '；run=' + String(options.run) + '；总体状态：' + caeStatusText(cae),
      '· CalculiX：' + String(calc.status || summary.calculixStatus || '—')
        + (summary.solverFound === true ? '（' + String(summary.solverPath || 'ccx') + (summary.solverVersion ? ' ' + String(summary.solverVersion) : '') + '）' : '（未探测到 ccx）')
        + '；节点 ' + formatNumber(summary.nodeCount, 0) + ' / 单元 ' + formatNumber(summary.elementCount, 0)
        + (summary.elementType ? ' ' + String(summary.elementType) : '')
        + '；网格 ' + formatNumber(summary.meshSizeMm, 1) + ' mm',
      '· 结果：' + (summary.runExecuted === true
        ? ('最大位移 ' + formatCaeNumber(summary.maxDisplacementMm) + ' mm · 最大 von Mises ' + formatCaeNumber(summary.maxVonMisesMPa, 2) + ' MPa · 温度 ' + formatCaeNumber(temperatureRange.min, 1) + '–' + formatCaeNumber(temperatureRange.max, 1) + ' °C')
        : '未实跑或未解析到结果（不提供仿真数值）'),
      '· OpenFOAM/openInjMoldSim：' + String(foam.status || summary.openfoamStatus || '—')
        + (summary.openfoamSolverFound === true ? '（已探测到求解器）' : '（未安装，仅导出 case 骨架，未实跑）')
        + (summary.caseDir ? '；case ' + String(summary.caseDir) : ''),
      '· 材料：' + String(summary.materialId || (cae.material && (cae.material.id || cae.material.materialId)) || 'ABS')
        + (cae.material && Number.isFinite(Number(cae.material.youngMPa)) ? '（E=' + formatNumber(cae.material.youngMPa, 0) + ' MPa，ν=' + formatNumber(cae.material.poisson, 2) + '）' : '')
        + '；熔温 ' + formatNumber(processInfo.meltTempC, 0) + ' °C / 模温 ' + formatNumber(processInfo.moldTempC, 0) + ' °C'
        + '；温降 ' + formatNumber(options.temperatureDropK, 0) + ' K / Z 梯度 ' + formatNumber(options.gradientK, 0) + ' K',
      '· 产物：cae/cae-report.json、cae/README.md、cae/calculix/' + (files.calculix && files.calculix.deck ? nodePath.basename(files.calculix.deck) : 'job.inp')
        + '、cae/openfoam/' + (summary.caseDir ? nodePath.basename(String(summary.caseDir)) : '<case>'),
      '· 边界：研究/筛选级，不是 Moldflow/Moldex3D 签核；材料参数为目录参考值，网格/边界/接触需专业 CAE 工程师复核。',
    ]
    if (warnings.length) lines.push('· 警告：' + warnings.slice(0, 5).join('；'))
    lines.push('', '下一步：在 .mold 制造页查看「CAE 分析（研究级）」卡；需正式模流/结构签核时把 case/deck 交给专业软件与 CAE 工程师复核。')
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

function standardPartsTool(args) {
  const started = nowMs()
  try {
    const limit = Math.max(1, Math.min(80, Number(args.limit) || 30))
    const category = String(args.category || '').trim()
    if (!category) {
      const categories = catalog.listPartCategories()
      const regions = catalog.listRegions()
      const lines = ['# 模具标准件目录', '', '类别：']
      for (const entry of categories) lines.push('- ' + entry.id + '（' + entry.name + '，' + entry.count + ' 项）')
      lines.push('', '地区费率：' + regions.map((entry) => entry.id + '（' + entry.name + '）').join('、'))
      lines.push('', '按类别查询示例：category="ejector-pin"、diameterMm=4；产品塑料：category="plastic"；')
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
      const categories = catalog.listPartCategories().map((entry) => entry.id)
      throw new Error('没有匹配的标准件：category=' + category + '；可用类别：' + categories.join('、'))
    }
    const lines = ['# 标准件 · ' + category, '', '| id | 名称 | 规格 | 标准 | 材料 | 参考单价 |', '| --- | --- | --- | --- | --- | --- |']
    for (const part of parts) {
      lines.push('| ' + part.id + ' | ' + part.name + ' | ' + (part.spec || '') + ' | ' + (part.standard || '') + ' | ' + (part.material || '') + ' | ' + formatMoney(part.priceCny) + '/' + (part.unit || '件') + ' |')
    }
    if (args.region) {
      const rates = catalog.getRates(args.region)
      lines.push('', '地区费率（' + rates.name + '）：设计 ' + formatMoney(rates.machines && rates.machines.designCnyPerHour) + '/h，CNC ' + formatMoney(rates.machines && rates.machines.cncCnyPerHour) + '/h，EDM ' + formatMoney(rates.machines && rates.machines.edmCnyPerHour) + '/h，试模 ' + formatMoney(rates.machines && rates.machines.trialCnyPerHour) + '/h。')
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
    const map = { inputs: 1, options: 2, outputs: 3, data: 4, workflow: 5, boundaries: 6, 'process-fit': 8, cae: 9 }
    const index = map[section]
    if (!index) throw new Error('未知章节：' + section + '；可用：overview/inputs/options/outputs/data/workflow/boundaries/process-fit/cae')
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
    return fail(error, nowMs() - started)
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
  register(MOLD_TOOL_DEFINITIONS.standardParts, (args) => standardPartsTool(args))
  register(MOLD_TOOL_DEFINITIONS.scheme, (args, runCtx) => generateScheme(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.build3d, (args, runCtx) => build3dTool(args, runCtx, settings, logger))
  register(MOLD_TOOL_DEFINITIONS.drawings2d, (args, runCtx) => drawings2dTool(args, runCtx, settings, logger))
  register(MOLD_TOOL_DEFINITIONS.quote, (args, runCtx) => quoteTool(args, runCtx))
  register(MOLD_TOOL_DEFINITIONS.cae, (args, runCtx) => caeTool(args, runCtx, settings, logger, pluginDir))
  register(MOLD_TOOL_DEFINITIONS.reference, (args) => referenceTool(args))
  logger.info('planb-injection-mold 已激活（注塑模具工程：产品分析 / 方案 / 2D 图纸 / 3D 装配 / 工艺 / 报价 / CAE）', { tools: 8 })
  return () => {
    for (const dispose of disposers) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch (error) {
        logger.warn('planb-injection-mold 工具释放失败', error)
      }
    }
  }
}

export default { apply }
