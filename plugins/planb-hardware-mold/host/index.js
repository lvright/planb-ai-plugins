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
import { buildReport } from './report.js'
import { buildDrawings } from './drawing.js'
import { MAX_PREVIEW_BYTES, buildPreview, quantizeMesh } from './preview.js'
import { buildPreviewMeshes } from './meshes.js'
import { build3dAssembly, renderDrawingsPdf } from './exporters.js'
import { buildManufacturingDrawings } from './manufacturing-drawings.js'
import { validateDetail } from './detail-check.js'
import { resolvePython, runPythonHelper } from './python.js'
import { evaluateProcessFit, formatProcessFitText, formatRefusal } from './process-fit.js'
import { HARDWARE_TOOL_DEFINITIONS, REFERENCE } from './tool-definitions.js'

const DEFAULT_SUBDIR = 'hardware-mold'
const REPORT_SCHEMA = 'planb-hardware-mold/report/v1'
const PLUGIN_VERSION = '0.1.0'
const DEFAULT_TIMEOUT_SECONDS = 600
const MAX_NAME_LENGTH = 64

const BOUNDARIES = [
  '只覆盖冷冲压模：冲裁、冲孔、折弯（单工序模 / 复合模 / 连续模）；深拉深、成形、翻边、精冲、热冲压、压铸与锻造模不在范围内。',
  '排样、冲裁间隙、冲裁/卸料/折弯力、模架与模板结构是规则化工程估算，没有冲压仿真、回弹补偿、成形极限与模具强度/疲劳分析。',
  '2D 图纸是参数化示意/加工参考图，图框、标题栏、明细表与尺寸可读，但不是经审签的正式模具图，不能直接下发加工。',
  '3D 装配是几何示意或加工级几何，不含螺纹、公差配合、热处理变形与实际装配顺序；布尔失败会降级为盒体示意并写警告。',
  '报价是参数化估算（板材/标准件/工时/费率参考区间），不是厂商报价单，实际价格随地区、供应商、精度与交期波动。',
  '没有试模数据、冲压仿真、回弹补偿、模具寿命与安全校核；量产可行性与安全结论必须由用户/模具厂复核。',
  'detail=machining 只把几何做到加工级（板件开孔/开框、冲头与凹模实体、导向/弹簧/紧固件、HLR 加工图与干涉检查）；回弹补偿、成形仿真、CAM 刀路与 GD&T 公差分配需外部专业软件，未实现。',
  '五金模具（冲压/钣金）与注塑模具是独立插件；本插件不生成注塑方案，也不处理塑料、橡胶、铸锻件与深拉深件。',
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
  if (!fromContext) throw new Error('缺少会话工作区：五金模具方案必须写入工作区。')
  return nodePath.resolve(fromContext)
}

function isInside(root, target) {
  const relative = nodePath.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !nodePath.isAbsolute(relative))
}

function requireWrite(runCtx) {
  if (runCtx && runCtx.permission === 'readonly') {
    throw new Error('当前是只读权限模式：五金模具方案需要写工作区，请切换到 workspace-write 或更高权限后重试。')
  }
}

function safeName(input, fallback) {
  const value = String(input || fallback || 'hardware-mold-scheme')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_NAME_LENGTH)
  return value || 'hardware-mold-scheme'
}

function fileStem(file) {
  return nodePath.basename(String(file || ''), nodePath.extname(String(file || ''))) || 'hardware-mold-scheme'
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
  return 'schematic'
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
      ? '非预期 ' + (Number(summaryValue.unexpected) || 0) + ' 对 / 应配合 ' + (Number(summaryValue.expectedContacts) || 0) + ' 对'
      : '')
  return {
    partsCount: Number(assemblyReport.partsCount) || 0,
    solidCount: Number(assemblyReport.solidCount) || 0,
    plateCount: Number(assemblyReport.plateCount) || (Array.isArray(assemblyReport.plates) ? assemblyReport.plates.length : 0),
    holes: Number(machining.holes) || holes,
    punches: Number(machining.punches) || 0,
    interferencePairs: Number(interference.checkedPairs) || 0,
    unexpectedInterference: unexpectedPairs.length,
    expectedContacts: expectedContacts.length,
    interference: {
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
  const scenePath = nodePath.join(folder, name + '.hmold')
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
    '# 板件分析 · ' + String((analysis && analysis.source && analysis.source.name) || '板件'),
    '',
    '- 来源：' + String((analysis && analysis.source && analysis.source.file) || '') + '（' + String((analysis && analysis.source && analysis.source.format) || '') + '）',
    '- 基础：' + String((analysis && analysis.source && analysis.source.base) || '') + '；Python：' + ((analysis && analysis.source && analysis.source.pythonUsed) ? '已使用' : '未使用'),
    '- 外形：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.z) + ' mm',
    '- 板厚：' + formatNumber(product.thicknessMm, 2) + ' mm（来源：' + String(product.thicknessSource || '未标注') + '）',
    '- 展开：' + formatNumber(product.blankLengthMm) + ' × ' + formatNumber(product.blankWidthMm) + ' mm（' + String((product.flatPattern && product.flatPattern.mode) || 'flat-view') + '）；面积 / 周长 ' + formatNumber(Number(product.flatAreaMm2) / 100, 1) + ' cm² / ' + formatNumber(product.flatPerimeterMm, 0) + ' mm',
    '- 体积 / 重量：' + formatNumber(Number(product.volumeMm3) / 1000, 2) + ' cm³ / ' + formatNumber(product.weightG, 1) + ' g',
    '- 开口：' + ((product.openings && product.openings.length) || 0) + ' 个（圆孔 ' + ((product.holes && product.holes.length) || 0) + ' / 异形 ' + Math.max(0, ((product.openings && product.openings.length) || 0) - ((product.holes && product.holes.length) || 0)) + '）；折弯：' + ((product.bends && product.bends.length) || 0) + ' 处',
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
  if (allWarnings.length === 0) lines.push('- 无')
  for (const warning of allWarnings) lines.push('- ' + String(warning))
  return lines.join('\n') + '\n'
}

function analysisSummaryText(analysis, warnings, folderRel) {
  const product = (analysis && analysis.product) || {}
  const fit = analysis && analysis.processFit && typeof analysis.processFit === 'object' ? analysis.processFit : null
  const lines = [
    '板件分析完成：' + folderRel,
    '· 外形：' + formatNumber(product.bboxMm && product.bboxMm.x) + ' × ' + formatNumber(product.bboxMm && product.bboxMm.y) + ' mm，板厚 ' + formatNumber(product.thicknessMm, 2) + ' mm（' + String(product.thicknessSource || '') + '）',
    '· 材料：' + String(product.materialHint || '未指定') + '；展开面积 ' + formatNumber(Number(product.flatAreaMm2) / 100, 1) + ' cm²；重量 ' + formatNumber(product.weightG, 1) + ' g',
    '· 孔：' + ((product.holes && product.holes.length) || 0) + ' 个；折弯：' + ((product.bends && product.bends.length) || 0) + ' 处',
    '· DFM 风险：' + ((analysis && analysis.risks && analysis.risks.length) || 0) + ' 项',
  ]
  if (fit) {
    const verdictText = fit.verdict === 'not-recommended' ? '不建议用冷冲压模（后续不会再生成方案）' : (fit.verdict === 'conditional' ? '有条件通过（' + ((fit.cautions && fit.cautions.length) || 0) + ' 项注意）' : '常规适合')
    lines.push('· 工艺可行性：' + verdictText)
    if (fit.verdict === 'not-recommended') {
      lines.push('', formatProcessFitText(fit))
      lines.push('', '后续 hardware_scheme_generate 会拒绝生成模具方案（未生成任何模具文件）；请按上面的替代工艺与用户确认。')
      return lines.join('\n')
    }
  }
  if (warnings && warnings.length) lines.push('· 警告：' + warnings.slice(0, 3).join('；'))
  lines.push('', '下一步：确认板材/板厚/订单量/精度/地区后调用 hardware_scheme_generate 生成模具方案。')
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
  return nodePath.join(folder, name + '.hmold')
}

function loadReport(workspace, value) {
  const target = resolveWorkspacePath(workspace, value, '方案文件')
  if (!fs.existsSync(target)) throw new Error('方案文件不存在：' + toRel(workspace, target))
  const extension = nodePath.extname(target).toLowerCase()
  const folder = nodePath.dirname(target)
  let reportPath = ''
  let name = ''
  if (extension === '.hmold') {
    name = nodePath.basename(target, '.hmold')
    reportPath = nodePath.join(folder, 'report.json')
    if (!fs.existsSync(reportPath)) {
      throw new Error('.hmold 缺少同目录 report.json（可能被移动过）；请重新生成方案或传 report.json。')
    }
  } else if (nodePath.basename(target).toLowerCase() === 'report.json') {
    reportPath = target
    name = nodePath.basename(folder) || 'hardware-mold-scheme'
  } else {
    throw new Error('只接受 .hmold 方案文件或 report.json：' + toRel(workspace, target))
  }
  const report = readJsonFile(reportPath, '方案报告')
  if (!report || report.schema !== REPORT_SCHEMA) {
    throw new Error('不是 planb-hardware-mold 方案报告（schema 应为 ' + REPORT_SCHEMA + '）：' + toRel(workspace, reportPath))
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
  const text = JSON.stringify(scene, null, 2) + '\n'
  const bytes = Buffer.byteLength(text, 'utf8')
  fs.writeFileSync(file, text, 'utf8')
  if (bytes > MAX_PREVIEW_BYTES) {
    pushWarning(warnings, '预览文件超过 2 MB（' + Math.round(bytes / 1024) + ' KB），宿主预览可能跳过；可减少预览网格或重新生成。')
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
    const name = safeName(args.name || fileStem(inputPath), 'part')
    const folder = nodePath.join(workspace, outputSubdir(settings), name)
    prepareFolder(folder, false)
    const python = resolvePython(settings, logger)
    const result = await analyzeInput(
      { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, productType: args.productType, quantity: args.quantity, componentName: args.componentName, name },
      { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
    )
    if (!result || result.ok !== true) throw new Error((result && result.error) || '板件分析失败')
    const analysis = result.analysis
    const fit = evaluateProcessFit({
      analysis,
      options: { material: args.material, quantity: args.quantity, precision: args.precision, thicknessMm: args.thicknessMm },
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
      name = safeName(args.name || folderName, 'hardware-mold-scheme')
      if (name !== folderName) {
        throw new Error('analysis 属于目录 ' + folderName + '，name 必须与目录一致；或改用 path 重新分析生成新方案。')
      }
      ensureSchemeNotGenerated(folder, name, overwrite)
      if (overwrite && fs.existsSync(folder)) {
        throw new Error('analysis 位于输出目录内，不能覆盖重建；请改用 path 从头生成，或换 name。')
      }
    } else if (args.path) {
      const inputPath = resolveWorkspacePath(workspace, args.path, '板件图纸')
      if (!fs.existsSync(inputPath)) throw new Error('找不到板件图纸：' + toRel(workspace, inputPath))
      name = safeName(args.name || fileStem(inputPath), 'hardware-mold-scheme')
      folder = nodePath.join(workspace, subdir, name)
      folderExistedBefore = fs.existsSync(folder)
      ensureSchemeNotGenerated(folder, name, overwrite)
      prepareFolder(folder, overwrite)
      const python = resolvePython(settings, logger)
      const analyzed = await analyzeInput(
        { path: inputPath, material: args.material, thicknessMm: args.thicknessMm, productType: args.productType, quantity: args.quantity, name },
        { workspacePath: workspace, pluginDir, pythonPath: python.command || '', timeoutMs: timeoutMs(settings), logger, workDir: folder },
      )
      if (!analyzed || analyzed.ok !== true) throw new Error((analyzed && analyzed.error) || '板件分析失败')
      analysis = analyzed.analysis
      for (const warning of analyzed.warnings || []) pushWarning(warnings, warning)
    } else {
      throw new Error('需要提供 path（板件图纸）或 analysis（已分析结果）之一。')
    }
    for (const warning of (analysis.source && analysis.source.warnings) || []) pushWarning(warnings, warning)
    const inputDir = nodePath.join(folder, 'input')
    mkdirp(inputDir)
    writeJsonFile(nodePath.join(inputDir, 'analysis.json'), analysisForReport(analysis, workspace))
    writeTextFile(nodePath.join(inputDir, 'input-report.md'), inputReportMarkdown(analysis, warnings))

    const options = normalizeOptions({
      material: args.material || settings.defaultMaterial,
      region: args.region || settings.region,
      dieType: args.dieType || settings.defaultDieType,
      detail: settings.detailLevel || 'schematic',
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
        const enriched = enrichStandardParts(design.standardParts, vendorCatalog)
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
          suggestion: Array.isArray(caution.alternatives) && caution.alternatives.length > 0 ? caution.alternatives.join('；') : '需要冲压工艺/模具工程师确认',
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
            options,
            name,
            outDir: threeDir,
            workDir: folder,
            pythonPath: python.command,
            pythonModules: python.modules,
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
            for (const warning of schematic.warnings || []) pushWarning(warnings, warning)
          } else {
            pushWarning(warnings, '3D 装配导出降级为示意几何：' + String((schematic && schematic.error) || '没有可用的 3D 数据'))
          }
        }
      } else {
        pushWarning(warnings, '未找到 cadquery/OCP 的 Python 环境：3D 预览使用示意几何，STEP/STL 跳过；安装 Python 依赖后可重建。')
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
          pushWarning(warnings, '加工级 2D 图纸失败，已回退示意图纸：' + String((man && man.error) || '未知原因'))
        }
      }
      if (!usedManufacturing) {
        const drawingResult = buildDrawings({ name, options, analysis, design, process: processInfo, cost })
        const jsSheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
        for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
        if (jsSheets.length === 0) pushWarning(warnings, '2D 图纸生成失败或为空，方案仍包含 BOM/工艺/报价与 3D 预览。')
        drawingMeta = writeDrawingsToDisk(folder, jsSheets, warnings)
      }
      drawingsForPreview = readPreviewDrawings(workspace, folder, drawingMeta)
    }

    const pdfFiles = []
    if (drawingsReport) {
      for (const sheet of drawingMeta) {
        if (!sheet.pdf) continue
        pdfFiles.push({ id: sheet.id, pdf: nodePath.join(folder, sheet.pdf), png: sheet.png ? nodePath.join(folder, sheet.png) : '' })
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
      { path: sceneFile, id: 'scene', label: '交互方案', format: 'hmold' },
      { path: schemeMd, id: 'scheme', label: '方案说明书', format: 'md' },
      { path: reportHtml, id: 'report-html', label: '自包含报告', format: 'html' },
      { path: quoteMd, id: 'quote', label: '报价单', format: 'md' },
      { path: rfqMd, id: 'rfq', label: '供应商询价包', format: 'md' },
      { path: reportPath, id: 'report', label: '结构化报告', format: 'json' },
      ...drawingArtifacts,
      ...pdfFiles.filter((file) => !drawingMeta.some((sheet) => sheet.pdf && drawingFileAbs(workspace, folder, sheet.pdf) === file.pdf)).map((file) => ({ path: file.pdf, id: String(file.id || '') + '-pdf', label: String(file.id || '') + ' PDF', format: 'pdf' })),
      { path: threeFiles.step || nodePath.join(threeDir, 'die-assembly.step'), id: '3d-step', label: '模具 3D 装配（STEP）', format: 'step' },
      { path: threeFiles.stl || nodePath.join(threeDir, 'die-assembly.stl'), id: '3d-stl', label: '模具 3D 装配（STL）', format: 'stl' },
      { path: threeFiles.isometricSvg || nodePath.join(threeDir, 'isometric.svg'), id: '3d-svg', label: '3D 等轴测图', format: 'svg' },
      { path: threeFiles.machiningPlan || '', id: 'machining-plan', label: '加工计划（板件开孔/冲头/凹模）', format: 'json' },
      { path: threeFiles.assemblyReport || '', id: 'assembly-report', label: '装配与干涉报告', format: 'json' },
      { path: threeFiles.partsManifest || '', id: 'parts-manifest', label: '逐件 STEP 清单', format: 'json' },
      { path: bomCsv, id: 'bom', label: 'BOM', format: 'csv' },
      { path: standardCsv, id: 'standard-parts', label: '标准件清单', format: 'csv' },
      { path: processCsv, id: 'process', label: '工艺卡', format: 'csv' },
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
          pushWarning(warnings, '细节校核[' + String(check.status) + '] ' + String(check.label) + '：' + String(check.detail))
        }
      } catch (error) {
        pushWarning(warnings, '细节校核读取加工计划失败：' + errorMessage(error))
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
      detailCheck,
      manufacturing: {
        detail: detailEffective,
        machiningPlan: machiningPlanPath ? toRel(workspace, machiningPlanPath) : '',
        assembly: assemblyReport,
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
    pushDeliverable(sceneFile, '五金模具方案（右侧预览：概览 / 3D / 2D / BOM / 工艺 / 报价 / 风险）')
    pushDeliverable(schemeMd, '五金模具方案说明书（Markdown）')
    pushDeliverable(reportHtml, '自包含方案报告（HTML）')
    if (drawingMeta[0] && drawingMeta[0].dxf) {
      const file = drawingFileAbs(workspace, folder, drawingMeta[0].dxf)
      if (file) pushDeliverable(file, '模具总装图（DXF）')
    }
    if (drawingMeta[1] && drawingMeta[1].dxf) {
      const file = drawingFileAbs(workspace, folder, drawingMeta[1].dxf)
      if (file) pushDeliverable(file, '排样图（DXF）')
    }
    pushDeliverable(threeFiles.step || nodePath.join(threeDir, 'die-assembly.step'), '模具 3D 装配（STEP）')
    if (threeFiles.machiningPlan) pushDeliverable(threeFiles.machiningPlan, '加工计划（板件开孔/冲头/凹模）')
    if (threeFiles.assemblyReport) pushDeliverable(threeFiles.assemblyReport, '装配与干涉/间隙报告')
    pushDeliverable(bomCsv, '五金模具 BOM（CSV）')
    pushDeliverable(quoteMd, '模具报价单（Markdown）')
    if (cost.rfq && cost.rfq.markdown) pushDeliverable(rfqMd, '供应商询价包（含 BOM/费用摘要、技术与交付要求）')
    pushDeliverable(processCsv, '模具工艺卡（CSV）')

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
      '· 展开/开口：' + String((part.flatPattern && part.flatPattern.mode) || 'flat-view') + '，开口 ' + formatNumber(part.openingCount || (part.features && part.features.opening) || 0, 0) + ' 个（圆孔 ' + formatNumber(part.holeCount, 0) + ' / 异形 ' + formatNumber(part.profileCount || Math.max(0, (part.openingCount || 0) - (part.holeCount || 0)), 0) + '），折弯 ' + formatNumber(part.bendCount, 0) + ' 处',
      '· 模具：' + String(dieType.name || '') + '，模架 ' + String(dieBase.brand || '') + ' ' + String(dieBase.code || '') + '（' + formatNumber(dieBase.wMm) + ' × ' + formatNumber(dieBase.lMm) + ' mm）；压力机 ' + formatNumber(press.tonnageT) + ' T ' + String(press.model || ''),
      '· 冲裁力：' + formatNumber(force.shearingKn) + ' kN，总力 ' + formatNumber(force.totalKn) + ' kN；间隙 ' + formatNumber(design.clearance && design.clearance.punchingMm, 3) + ' mm',
      '· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日；报价：' + formatMoney(cost.totalCny) + '（含税，单件摊销 ' + formatMoney(cost.perPartCny) + '）',
      '· 几何：' + (detailEffective === 'machining' ? '加工级（板件开孔/开框、冲头与凹模实体、XCAF 装配、HLR 加工图、干涉检查）' : '示意级（快速装配与示意图纸；detail=schematic）'),
      '· 2D：' + String(drawingMeta.length) + ' 张图纸（DXF/SVG' + (pdfFiles.length ? '/PDF' : '') + '）；3D：' + (threeFiles.step ? 'STEP + STL' : '示意网格（无 Python）'),
      ...(machiningSummary ? [
        '· 加工特征：零件 ' + machiningSummary.partsCount + ' / 实体 ' + machiningSummary.solidCount + ' / 孔 ' + machiningSummary.holes + ' / 冲头 ' + machiningSummary.punches,
        '· 干涉检查：' + machiningSummary.interferencePairs + ' 对，非预期 ' + machiningSummary.unexpectedInterference + ' 对；逐件 STEP 与加工计划已写入 3d/',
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
 * P3 仿真桥接：调用 hmold_simulation.py 生成 CalculiX deck，可按 run 真实求解
 */
async function simulationTool(args, runCtx, settings, logger, pluginDir) {
  const started = nowMs()
  const warnings = []
  try {
    requireWrite(runCtx)
    const workspace = resolveWorkspace(runCtx)
    const analysisPath = resolveWorkspacePath(workspace, args.analysis, '分析 JSON')
    const analysis = readJsonFile(analysisPath, '分析 JSON')
    const name = safeName(args.name || (analysis.source && analysis.source.name) || 'formed-part')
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
      return { ok: false, error: 'analysis 缺少可用的 productStepPath，无法生成成形仿真 deck', warnings }
    }
    const python = resolvePython(settings, logger)
    if (!python.command) {
      return { ok: false, error: '缺少 Python 环境，无法生成仿真 deck；请安装 Python 后在插件设置里填写解释器路径', warnings }
    }
    const helperPath = nodePath.join(pluginDir, 'host', 'python', 'hmold_simulation.py')
    if (!fs.existsSync(helperPath)) {
      return { ok: false, error: '找不到 hmold_simulation.py：插件安装不完整', warnings }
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
      return { ok: false, error: '仿真桥接失败：' + String((payload && payload.error) || (run && run.error) || 'Python 未返回结果'), warnings }
    }
    for (const warning of payload.warnings || []) {
      const text = String(warning || '').trim()
      if (text && !warnings.includes(text)) warnings.push(text)
    }
    const simulation = payload.simulation
    const files = []
    for (const item of Array.isArray(simulation.files) ? simulation.files : []) {
      if (!item || !nodePath.isAbsolute(String(item.path || '')) || !fs.existsSync(item.path)) continue
      files.push({ path: toRel(workspace, item.path), kind: String(item.kind || 'artifact'), bytes: Number(item.bytes) || undefined })
    }
    const results = simulation.results || {}
    const lines = []
    lines.push('成形仿真桥接完成：' + name)
    const solverSelected = simulation.solver && simulation.solver.selected && typeof simulation.solver.selected === 'object'
      ? simulation.solver.selected
      : {}
    lines.push('· 状态：' + String(simulation.status || 'unknown') + '（' + String(solverSelected.path || solverSelected.command || '无求解器') + '）')
    lines.push('· deck：' + String((simulation.deck && simulation.deck.name) || 'forming.inp') + '，验证：' + String(Boolean(simulation.deck && simulation.deck.verified)))
    lines.push('· 结果来源：' + String(results.source || 'none') + '；最大位移 ' + String(results.maxDisplacementMm ?? '—') + ' mm；von Mises ' + String(results.maxVonMisesMPa ?? '—') + ' MPa；减薄 ' + String(results.maxThinningPct ?? '—') + ' %')
    if (results.maxSpringbackMm === null) lines.push('· 回弹：单步 deck 未做卸载步，未提供 FEA 回弹值')
    lines.push('· 文件：' + (files.slice(0, 6).map((item) => item.path).join('；') || '无'))
    if (warnings.length) lines.push('· 警告：' + warnings.slice(0, 4).join('；'))
    return {
      ok: true,
      output: lines.join('\n'),
      files,
      warnings,
      simulation,
      durationMs: nowMs() - started,
    }
  } catch (error) {
    return { ok: false, error: '仿真桥接失败：' + (error instanceof Error ? error.message : String(error)), warnings }
  }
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
    const requested = args.detail === 'machining' || args.detail === 'schematic'
      ? args.detail
      : (report.detail === 'machining' ? 'machining' : 'schematic')
    const threeDir = nodePath.join(folder, '3d')
    let three = null
    let detailEffective = 'schematic'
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
      pushWarning(warnings, '未找到 cadquery/OCP 的 Python 环境：只更新示意预览网格，STEP/STL 跳过。')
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
      }
    }
    writeJsonFile(nodePath.join(folder, 'report.json'), report)
    const fallback = buildPreviewMeshes({ analysis, design: report.design })
    const parts = Array.isArray(three && three.parts) && three.parts.length > 0
      ? three.parts
      : (Array.isArray(fallback && fallback.parts) ? fallback.parts : [])
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.hmold 方案') : null
    if (scene) {
      const artifacts = artifactList(workspace, [
        { path: (three && three.files && three.files.step) || '', id: '3d-step', label: '模具 3D 装配（STEP）', format: 'step' },
        { path: (three && three.files && three.files.stl) || '', id: '3d-stl', label: '模具 3D 装配（STL）', format: 'stl' },
        { path: (three && three.files && three.files.isometricSvg) || '', id: '3d-svg', label: '3D 等轴测图', format: 'svg' },
        { path: (three && three.files && three.files.machiningPlan) || '', id: 'machining-plan', label: '加工计划（板件开孔/冲头/凹模）', format: 'json' },
        { path: (three && three.files && three.files.assemblyReport) || '', id: 'assembly-report', label: '装配与干涉报告', format: 'json' },
        { path: (three && three.files && three.files.partsManifest) || '', id: 'parts-manifest', label: '逐件 STEP 清单', format: 'json' },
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
      { path: (three && three.files && three.files.step) || '', description: '模具 3D 装配（STEP）' },
      { path: (three && three.files && three.files.stl) || '', description: '模具 3D 装配（STL）' },
      { path: (three && three.files && three.files.isometricSvg) || '', description: '3D 等轴测图（SVG）' },
      { path: (three && three.files && three.files.machiningPlan) || '', description: '加工计划（板件开孔/冲头/凹模）' },
      { path: (three && three.files && three.files.assemblyReport) || '', description: '装配与干涉/间隙报告' },
    ]) {
      if (!entry.path) continue
      const deliverable = deliverableOf(workspace, entry.path, entry.description)
      if (deliverable) deliverableList.push(deliverable)
    }
    const machiningSummary = summarizeManufacturing(report.manufacturing && report.manufacturing.assembly, report.manufacturing && report.manufacturing.drawings)
    const outputLines = [
      '模具 3D 装配已重建：' + toRel(workspace, folder) + '/3d',
      '· 精细度：' + (detailEffective === 'machining' ? '加工级（板件开孔/开框、冲头与凹模实体、XCAF 命名装配）' : '示意级（detail=schematic）'),
      '· 零件：' + parts.length + ' 个',
    ]
    if (machiningSummary) {
      outputLines.push('· 加工特征：零件 ' + machiningSummary.partsCount + ' / 实体 ' + machiningSummary.solidCount + ' / 孔 ' + machiningSummary.holes + ' / 冲头 ' + machiningSummary.punches)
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
      : (report.detail === 'machining' ? 'machining' : 'schematic')
    const manufacturing = report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
    const machiningPlanPath = manufacturing.machiningPlan ? resolveStoredPath(workspace, folder, manufacturing.machiningPlan) : null
    const partsDir = nodePath.join(folder, '3d', 'parts')
    const assemblyStepPath = nodePath.join(folder, '3d', 'die-assembly.step')
    let drawingMeta = []
    let drawingsReport = null
    let detailEffective = 'schematic'
    let pdfFiles = []
    const assemblyDetailText = manufacturing.assembly && typeof manufacturing.assembly === 'object'
      ? String(manufacturing.assembly.detail || '') : ''
    const formingMode = String(((analysis.product) || {}).processType || '') === 'deep-draw'
      || assemblyDetailText === 'forming'
      || Boolean(report.design && report.design.dieBase && report.design.dieBase.structureType === 'forming')
    if (requested === 'machining' && python.command && machiningPlanPath && fs.existsSync(partsDir)) {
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
      const jsSheets = Array.isArray(drawingResult && drawingResult.sheets) ? drawingResult.sheets : []
      for (const warning of (drawingResult && drawingResult.warnings) || []) pushWarning(warnings, warning)
      if (jsSheets.length === 0) throw new Error('2D 图纸生成失败：drawing.js 没有返回图纸。')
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
          pushWarning(warnings, '图纸 PDF/PNG 转换跳过：' + String((pdf && pdf.error) || '未知原因'))
        }
      }
    }
    const previewDrawings = readPreviewDrawings(workspace, folder, drawingMeta)
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.hmold 方案') : null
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
        const file = drawingFileAbs(workspace, folder, relative)
        if (!file) continue
        const deliverable = deliverableOf(workspace, file, sheet.title + '（' + nodePath.extname(relative).slice(1).toUpperCase() + '）')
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
    writeTextFile(nodePath.join(folder, 'quote.md'), reportResult.quoteMarkdown || '')
    writeTextFile(nodePath.join(folder, 'rfq.md'), cost.rfq && typeof cost.rfq.markdown === 'string' ? cost.rfq.markdown : '')
    writeTextFile(nodePath.join(folder, 'quote.csv'), (reportResult.csv && reportResult.csv.quote) || '')
    writeTextFile(nodePath.join(folder, 'scheme.md'), reportResult.markdown || '')
    writeTextFile(nodePath.join(folder, 'report.html'), reportResult.html || '')
    const sceneFile = scenePathOf(folder, name)
    const scene = fs.existsSync(sceneFile) ? readJsonFile(sceneFile, '.hmold 方案') : null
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
      { path: nodePath.join(folder, 'quote.md'), label: '五金模具报价单（Markdown）' },
      { path: nodePath.join(folder, 'rfq.md'), label: '供应商询价包（Markdown）' },
      { path: nodePath.join(folder, 'quote.csv'), label: '报价明细（CSV）' },
      { path: nodePath.join(folder, 'report.json'), label: '结构化报告（JSON）' },
      { path: sceneFile, label: '五金模具方案（.hmold）' },
    ]) {
      const deliverable = deliverableOf(workspace, entry.path, entry.label)
      if (deliverable) deliverableList.push(deliverable)
    }
    return {
      ok: true,
      output: '五金模具报价已重算：' + toRel(workspace, folder) + '\n· 订单：' + String(options.quantity) + ' 件；地区：' + String(cost.regionName || options.region) + '；精度：' + String(options.precision) + '\n· 总价：' + formatMoney(cost.totalCny) + '（含税，单件摊销 ' + formatMoney(cost.perPartCny) + '）\n· 交期：' + String(processInfo.leadTimeDays || 0) + ' 个工作日' + (args.note ? '\n· 备注：' + String(args.note) : ''),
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
      lines.push('', '按类别查询示例：category="guide-post"、diameterMm=25；板材：category="sheet-material"；模具钢：category="die-steel"。')
      return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
    }
    if (category === 'sheet-material' || category === 'sheet') {
      const lines = ['# 板材目录', '', '| id | 名称 | 密度 g/cm³ | 抗剪强度 MPa | 最小折弯半径 | 参考单价 |', '| --- | --- | --- | --- | --- | --- |']
      const materials = typeof catalog.listSheetMaterials === 'function' ? catalog.listSheetMaterials() : []
      for (const material of materials) {
        lines.push('| ' + material.id + ' | ' + material.name + ' | ' + formatNumber(material.densityGCm3, 2) + ' | ' + formatNumber(material.shearStrengthMPa, 0) + ' | ' + formatNumber(material.minBendRadiusFactor, 2) + ' t | ' + formatMoney(material.priceCnyPerKg) + '/kg |')
      }
      return { ok: true, output: lines.join('\n'), durationMs: nowMs() - started }
    }
    if (category === 'die-steel') {
      const lines = ['# 模具钢目录', '', '| id | 名称 | 硬度 HRC | 参考单价 | 用途 |', '| --- | --- | --- | --- | --- |']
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
      throw new Error('没有匹配的标准件：category=' + category + '；可用类别：' + categories.join('、'))
    }
    const lines = ['# 标准件 · ' + category, '', '| id | 名称 | 规格 | 标准 | 材料 | 参考单价 |', '| --- | --- | --- | --- | --- | --- |']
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
