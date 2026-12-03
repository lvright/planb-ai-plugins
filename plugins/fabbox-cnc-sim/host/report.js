/**
 * CNC 加工报告：文字报告、自带样式的 HTML、刀路 SVG、成型 3D PNG、2D 对比 SVG、
 * 截面 SVG、结果 STL、刀路/孔位 CSV 与指标 JSON。
 *
 * 图形全部在本模块内生成：SVG 手写字符串，3D 图软件光栅化并用 node:zlib 自写 PNG 编码；
 * 报告内联 data URI 图片，report.html 自包含、打印友好、不发起外部请求。
 * 成型 3D 图与 STL 只渲染遮罩后的零件域：外轮廓以外按切断线分离，不显示余料；通孔底部为高度场近似。
 */
import zlib from 'node:zlib'
import { createGrid, decodeGrid, gridCellSize, gridStats, sampleGridBilinear } from './grid.js'
import { operationColor } from './catalog.js'
import { planPolylines, planStats } from './plan.js'
import { buildCompareField, maskResultGrid, normalizeLoops, targetHeightAt } from './compare.js'
import { buildClean2dStl } from './stl_clean.js'

const DEFAULT_ARTIFACTS = {
  report: 'report.md',
  html: 'report.html',
  toolpathSvg: 'artifacts/toolpath.svg',
  result3d: 'artifacts/result-3d.png',
  compareSvg: 'artifacts/compare-2d.svg',
  sectionSvg: 'artifacts/section.svg',
  stl: 'artifacts/result.stl',
  toolpathCsv: 'artifacts/toolpath.csv',
  holesCsv: 'artifacts/holes.csv',
  reportJson: 'artifacts/report.json',
}

const ARTIFACT_ROWS = [
  ['report', 'Markdown 报告', '本报告正文，图片以 data URI 内联'],
  ['html', 'HTML 报告', '自包含、可打印、无外部请求'],
  ['toolpathSvg', '刀路图 SVG', '3D 等轴测刀路 + 俯视小图，按工序着色'],
  ['result3d', '成型 3D 图 PNG', '零件域高度场软件光栅化结果'],
  ['compareSvg', '2D 对比 SVG', '图纸轮廓 vs 成型边界、超差色块、孔位标注'],
  ['sectionSvg', '截面 SVG', '过件中线目标与实际高度偏差'],
  ['stl', '结果 STL', '2D 图纸零件按目标轮廓/孔的平滑三角网格；3D 目标为顶面高度场近似'],
  ['toolpathCsv', '刀路 CSV', '逐段坐标、进给与长度'],
  ['holesCsv', '孔位 CSV', '孔位、直径、深度对比'],
  ['reportJson', '指标 JSON', '机器可读的指标与检查汇总'],
]

const OPERATION_KIND_LABELS = {
  face: '面铣',
  contour: '轮廓切断',
  pocket: '型腔/轮廓',
  helical: '螺旋铣孔',
  drill: '钻孔',
  program: '导入程序',
}

const TOOL_TYPE_LABELS = {
  face: '面铣刀',
  flat: '平底立铣刀',
  ball: '球头铣刀',
  drill: '麻花钻',
}

const COMPARE_STATUS_LABELS = { ok: '合格', warn: '警告', fail: '超差' }

const FONT_FAMILY = "'PingFang SC','Microsoft YaHei','Noto Sans SC','Helvetica Neue',Arial,sans-serif"
const PNG_BACKGROUND = [244, 246, 250]
const HEIGHT_PALETTE = ['#eef2f7', '#e0e7ef', '#ccd6e2', '#b4c3d2', '#99abbd', '#7e93a8', '#647c93']
const HEIGHT_RGB = HEIGHT_PALETTE.map((hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
])
const COMPARE_COLORS = {
  residual: '#c93b2f',
  overcut: '#2f6fed',
  target: '#2f6fed',
  boundary: '#16a085',
  ok: '#1f7a55',
  warn: '#d97706',
  fail: '#c93b2f',
  ink: '#0b1526',
  ink2: '#5b6b7f',
  line: '#d2dae6',
  surface: '#f8fafc',
}

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function roundTo(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(Number(value))) return '—'
  const factor = 10 ** digits
  return String(Math.round(Number(value) * factor) / factor)
}

function formatMm(value, digits = 2) {
  return Number.isFinite(Number(value)) ? formatNumber(value, digits) + ' mm' : '—'
}

function formatArea(value) {
  return Number.isFinite(Number(value)) ? formatNumber(value, 2) + ' mm²' : '—'
}

function formatVolume(value) {
  return Number.isFinite(Number(value)) ? formatNumber(value, 2) + ' mm³' : '—'
}

function formatPercent(value) {
  return Number.isFinite(Number(value)) ? formatNumber(value, 2) + '%' : '—'
}

function formatBytes(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value <= 0) return '—'
  if (value < 1024) return value + ' B'
  if (value < 1024 * 1024) return formatNumber(value / 1024, 1) + ' KB'
  return formatNumber(value / (1024 * 1024), 2) + ' MB'
}

function escapeXml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function escapeHtml(value) {
  return escapeXml(value)
}

function escapeCsv(value) {
  const text = String(value === undefined || value === null ? '' : value)
  if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"'
  return text
}

function dataUriSvg(svg) {
  return 'data:image/svg+xml;base64,' + Buffer.from(String(svg), 'utf8').toString('base64')
}

function dataUriPng(buffer) {
  return 'data:image/png;base64,' + Buffer.from(buffer).toString('base64')
}

function formatTime(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return String(value || '—')
  const pad = (number) => String(number).padStart(2, '0')
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

function asGrid(input) {
  if (!input) return null
  if (input.values && input.cols > 1 && input.rows > 1) return input
  if (input.data) return decodeGrid(input)
  if (input.grid) return asGrid(input.grid)
  return null
}

function normalizeStock(input) {
  const source = input && typeof input === 'object' ? input : {}
  return {
    x: Math.max(1, finite(source.x, 100)),
    y: Math.max(1, finite(source.y, 80)),
    z: Math.max(0.1, finite(source.z, 20)),
    material: String(source.material || '6061-T6 铝合金'),
    margin: Math.max(0, finite(source.margin, 0)),
  }
}

function clampDisplayZ(value, stock) {
  if (!Number.isFinite(value)) return NaN
  return clamp(value, -stock.z, 0)
}

function normalizeCompare(input) {
  const zeros = {
    comparedArea: 0,
    residualVolume: 0,
    overcutVolume: 0,
    maxResidual: 0,
    maxOvercut: 0,
    rms: 0,
    meanAbs: 0,
    outOfToleranceArea: 0,
    outOfTolerancePercent: 0,
    bandArea: 0,
    outsideCompareArea: 0,
    bandResidualVolume: 0,
    bandOvercutVolume: 0,
    outsideResidualVolume: 0,
    outsideOvercutVolume: 0,
  }
  const fallback = {
    available: false,
    mode: 'none',
    tolerance: 0,
    verdict: 'no-reference',
    verdictLabel: '无图纸基准',
    summary: zeros,
    strict: { maxResidual: 0, maxOvercut: 0, rms: 0, meanAbs: 0, outOfToleranceArea: 0, outOfTolerancePercent: 0 },
    holes: [],
    profiles: [],
    notes: [],
  }
  if (!input || typeof input !== 'object') return fallback
  return {
    available: input.available === true,
    mode: String(input.mode || 'none'),
    tolerance: finite(input.tolerance, 0),
    verdict: String(input.verdict || 'no-reference'),
    verdictLabel: String(input.verdictLabel || fallback.verdictLabel),
    summary: { ...zeros, ...(input.summary && typeof input.summary === 'object' ? input.summary : {}) },
    strict: { ...fallback.strict, ...(input.strict && typeof input.strict === 'object' ? input.strict : {}) },
    holes: Array.isArray(input.holes) ? input.holes : [],
    profiles: Array.isArray(input.profiles) ? input.profiles : [],
    notes: Array.isArray(input.notes) ? input.notes : [],
  }
}

function normalizeInspection(input) {
  const source = input && typeof input === 'object' ? input : {}
  const items = Array.isArray(source.items) ? source.items : []
  const countOf = (value) => (Array.isArray(value) ? value.length : Math.max(0, Math.round(finite(value, 0))))
  return {
    errors: countOf(source.errors),
    warnings: countOf(source.warnings),
    items,
  }
}

function normalizePrograms(context) {
  const list = Array.isArray(context.programs) ? context.programs : []
  if (list.length) {
    return list.map((program) => ({
      brand: String(program.brand || ''),
      label: String(program.label || ''),
      file: String(program.file || ''),
      lines: Math.round(finite(program.lines, 0)),
    }))
  }
  const brands = Array.isArray(context.brands) ? context.brands : []
  return brands.map((brand) => ({
    brand: String(brand.id || brand.brand || ''),
    label: String(brand.label || ''),
    file: String(brand.file || ''),
    lines: Math.round(finite(brand.lines, 0)),
  }))
}

function normalizeContext(context) {
  const source = context && typeof context === 'object' ? context : {}
  const planInput = source.plan && typeof source.plan === 'object' ? source.plan : {}
  const plan = {
    schema: planInput.schema || 'cnc-plan/2',
    name: String(planInput.name || source.name || 'cnc-part'),
    stock: planInput.stock || source.stock || {},
    setup: planInput.setup || source.setup || {},
    faceDepth: finite(planInput.faceDepth, 0),
    tools: Array.isArray(planInput.tools) ? planInput.tools : [],
    operations: Array.isArray(planInput.operations) ? planInput.operations : [],
    warnings: Array.isArray(planInput.warnings) ? planInput.warnings : [],
  }
  const stock = normalizeStock(source.stock || plan.stock)
  const setup = {
    workOffset: String((source.setup && source.setup.workOffset) || plan.setup.workOffset || 'G54'),
    datum: String((source.setup && source.setup.datum) || plan.setup.datum || 'stock-top-center'),
    units: String((source.setup && source.setup.units) || plan.setup.units || 'mm'),
  }
  const simulationInput = source.simulation && typeof source.simulation === 'object' ? source.simulation : {}
  const fullGrid = asGrid(simulationInput.grid)
    || asGrid(source.result && source.result.grid)
    || asGrid(source.resultGrid)
    || createGrid(-stock.x / 2, stock.x / 2, -stock.y / 2, stock.y / 2, 80, 60, 0)
  const target = source.target || null
  const maskedGrid = maskResultGrid(target, fullGrid, stock) || fullGrid
  const compare = normalizeCompare(source.compare)
  let field = null
  if (target) {
    try {
      field = buildCompareField({ target, targetGrid: source.targetGrid, resultGrid: fullGrid, stock, tolerance: compare.tolerance || 0.3, plan })
      if (!field.available) field = null
    } catch (error) {
      field = null
    }
  }
  const stats = simulationInput.stats && typeof simulationInput.stats === 'object' ? simulationInput.stats : planStats(plan)
  const warnings = []
  for (const item of Array.isArray(source.warnings) ? source.warnings : []) warnings.push(String(item))
  for (const item of plan.warnings) if (!warnings.includes(String(item))) warnings.push(String(item))
  return {
    name: String(source.name || plan.name || 'cnc-part'),
    generatedAt: source.generatedAt || new Date().toISOString(),
    source: {
      kind: String((source.source && source.source.kind) || 'template'),
      drawing: String((source.source && source.source.drawing) || ''),
      template: String((source.source && source.source.template) || ''),
      format: String((source.source && source.source.format) || ''),
      units: String((source.source && source.source.units) || 'mm'),
      detail: String((source.source && source.source.detail) || ''),
      notes: Array.isArray(source.source && source.source.notes) ? source.source.notes.map(String) : [],
    },
    brand: source.brand && typeof source.brand === 'object' ? source.brand : null,
    programs: normalizePrograms(source),
    stock,
    setup,
    faceDepth: finite(plan.faceDepth, 0),
    plan,
    simulation: { stats, diagnostics: Array.isArray(simulationInput.diagnostics) ? simulationInput.diagnostics : [] },
    stats,
    target,
    compare,
    field,
    inspection: normalizeInspection(source.inspection),
    fullGrid,
    maskedGrid,
    artifacts: { ...DEFAULT_ARTIFACTS, ...(source.artifacts && typeof source.artifacts === 'object' ? source.artifacts : {}) },
    warnings,
    limits: (Array.isArray(source.limits) ? source.limits : []).map(String),
    errors: [],
    sizes: {},
    figureCount: 0,
  }
}

function attempt(data, label, builder, fallback) {
  try {
    return builder()
  } catch (error) {
    data.errors.push(label + '：' + (error && error.message ? error.message : String(error)))
    return fallback
  }
}

function sourceKindLabel(kind) {
  if (kind === 'drawing') return '图纸'
  if (kind === 'program') return '已有程序'
  if (kind === 'template') return '内置模板'
  return kind ? String(kind) : '—'
}

function operationKindLabel(kind) {
  return OPERATION_KIND_LABELS[kind] || kind || '—'
}

function toolTypeLabel(type) {
  return TOOL_TYPE_LABELS[type] || type || '—'
}

function statusLabel(status) {
  return COMPARE_STATUS_LABELS[status] || status || '—'
}

function verdictLabel(compare) {
  return compare && compare.verdictLabel ? compare.verdictLabel : '无图纸基准'
}

function modeLabel(mode) {
  if (mode === '2.5d-profile') return '2.5D 轮廓对比'
  if (mode === '3d-heightmap') return '3D 高度场对比'
  return '无对比基准'
}

function figure(data, uri, caption) {
  data.figureCount += 1
  return { type: 'image', number: data.figureCount, uri, caption }
}

function toolById(plan, id) {
  return (plan.tools || []).find((tool) => tool.id === id) || {}
}

function operationMoveCount(operation) {
  if (!operation) return 0
  if (operation.kind === 'drill') return (operation.holes || []).length * 3
  return (operation.moves || []).length
}

function buildSections(data) {
  return [
    { index: 1, id: 'conclusion', title: '结论', blocks: conclusionBlocks(data) },
    { index: 2, id: 'mission', title: '任务与程序', blocks: missionBlocks(data) },
    { index: 3, id: 'process', title: '工艺与刀路', blocks: processBlocks(data) },
    { index: 4, id: 'result', title: '成型结果', blocks: resultBlocks(data) },
    { index: 5, id: 'compare', title: '与图纸差异', blocks: compareBlocks(data) },
    { index: 6, id: 'inspection', title: '程序检查', blocks: inspectionBlocks(data) },
    { index: 7, id: 'setup', title: '装夹与坐标系', blocks: setupBlocks(data) },
    { index: 8, id: 'limits', title: '边界与假设', blocks: limitsBlocks(data) },
    { index: 9, id: 'artifacts', title: '产物清单', blocks: artifactsBlocks(data) },
  ]
}

function verdictParagraph(data) {
  const compare = data.compare
  const summary = compare.summary
  if (!compare.available) return '未提供图纸基准，无法做尺寸对比；本次只完成刀路、仿真成型与程序检查。需与图纸对比时，请用 cnc_program_report 传入 DXF/SVG/STL 后重新生成报告。'
  const head = '仿真结果与图纸对比判定为「' + verdictLabel(compare) + '」：'
  const metrics = '最大残料 ' + formatMm(summary.maxResidual, 3) + '、最大过切 ' + formatMm(summary.maxOvercut, 3) + '、超差面积 ' + formatArea(summary.outOfToleranceArea) + '（占带外对比面积 ' + formatPercent(summary.outOfTolerancePercent) + '），对比容差 ±' + formatMm(compare.tolerance, 2) + '。'
  if (compare.verdict === 'pass') return head + metrics + '结果在容差内，可进入下道工序；首件仍需实机测量复核。'
  if (compare.verdict === 'deviation') return head + metrics + '偏差未超出 2× 容差，建议核对刀具补偿、工件坐标系与刀具直径后确认。'
  return head + metrics + '残料或过切超出 2× 容差，需检查刀路、刀具与坐标系后重新生成程序。'
}

function summaryRows(data) {
  const compare = data.compare
  const summary = compare.summary
  const strict = compare.strict
  if (!compare.available) {
    return [
      ['对比结论', verdictLabel(compare)],
      ['对比模式', '无对比基准'],
      ['对比容差', '—'],
      ['对比面积', '—'],
      ['残料体积 / 过切体积', '—'],
    ]
  }
  return [
    ['对比结论', verdictLabel(compare)],
    ['对比模式', modeLabel(compare.mode)],
    ['对比容差', '±' + formatMm(compare.tolerance, 2)],
    ['对比面积（全）', formatArea(summary.comparedArea)],
    ['带外对比面积', formatArea(summary.outsideCompareArea)],
    ['量化带面积（不计入判定）', formatArea(summary.bandArea)],
    ['残料体积（全）', formatVolume(summary.residualVolume) + '（带内 ' + formatNumber(summary.bandResidualVolume, 2) + ' / 带外 ' + formatNumber(summary.outsideResidualVolume, 2) + ' mm³）'],
    ['过切体积（全）', formatVolume(summary.overcutVolume) + '（带内 ' + formatNumber(summary.bandOvercutVolume, 2) + ' / 带外 ' + formatNumber(summary.outsideOvercutVolume, 2) + ' mm³）'],
    ['最大残料（带外）', formatMm(summary.maxResidual, 3)],
    ['最大过切（带外）', formatMm(summary.maxOvercut, 3)],
    ['RMS（带外）', formatMm(summary.rms, 3)],
    ['平均绝对偏差（带外）', formatMm(summary.meanAbs, 3)],
    ['超差面积（带外）', formatArea(summary.outOfToleranceArea)],
    ['超差占比（带外）', formatPercent(summary.outOfTolerancePercent)],
    ['严格最大残料（含量化带，不参与判定）', formatMm(strict.maxResidual, 3)],
    ['严格最大过切（含量化带，不参与判定）', formatMm(strict.maxOvercut, 3)],
    ['严格超差面积（含量化带，不参与判定）', formatArea(strict.outOfToleranceArea)],
  ]
}

function conclusionBlocks(data) {
  const blocks = []
  blocks.push({ type: 'note', text: verdictParagraph(data) })
  blocks.push({ type: 'table', head: ['指标', '数值'], rows: summaryRows(data) })
  const holes = data.compare.holes
  if (holes.length) {
    const ok = holes.filter((hole) => hole.status === 'ok').length
    const warn = holes.filter((hole) => hole.status === 'warn').length
    const fail = holes.filter((hole) => hole.status === 'fail').length
    blocks.push({ type: 'p', text: '孔位：共 ' + holes.length + ' 个，合格 ' + ok + ' 个、警告 ' + warn + ' 个、超差 ' + fail + ' 个；明细见「与图纸差异」。' })
  }
  if (data.errors.length) blocks.push({ type: 'p', text: '报告生成告警：' + data.errors.join('；') + '。' })
  return blocks
}

function missionBlocks(data) {
  const blocks = []
  blocks.push({
    type: 'table',
    head: ['项目', '内容'],
    rows: [
      ['任务名称', data.name],
      ['生成时间', formatTime(data.generatedAt)],
      ['来源类型', sourceKindLabel(data.source.kind)],
      ['输入文件', data.source.drawing || data.source.template || '—'],
      ['图纸格式', data.source.format || (data.source.kind === 'template' ? '内置模板' : '—')],
      ['来源说明', data.source.detail || '—'],
      ['单位', data.source.units || 'mm'],
    ],
  })
  if (data.source.notes.length) blocks.push({ type: 'ul', items: data.source.notes })
  const programs = data.programs
  if (programs.length) {
    blocks.push({
      type: 'table',
      head: ['品牌', '说明', '程序文件', '行数'],
      rows: programs.map((program) => [program.brand || '—', program.label || '—', program.file || '—', program.lines ? String(program.lines) : '—']),
    })
  } else {
    blocks.push({ type: 'p', text: '未记录后处理程序文件。' })
  }
  const brand = data.brand
  if (brand) {
    blocks.push({
      type: 'table',
      head: ['品牌信息', '内容'],
      rows: [
        ['品牌', String(brand.label || brand.id || '—')],
        ['厂商', String(brand.manufacturer || '—')],
        ['系统族', String(brand.family || '—')],
        ['程序号', String(brand.programNumber || '—')],
        ['工件坐标系', String(brand.workOffset || '—')],
        ['固定循环', Array.isArray(brand.cannedCycles) && brand.cannedCycles.length ? brand.cannedCycles.join('、') : '无（展开为 G0/G1）'],
        ['刀长补偿', String(brand.toolLengthComp || '—')],
      ],
    })
    if (Array.isArray(brand.notes) && brand.notes.length) blocks.push({ type: 'ul', items: brand.notes.map(String) })
  }
  return blocks
}

function processBlocks(data) {
  const blocks = []
  const plan = data.plan
  const operations = plan.operations
  if (!operations.length) {
    blocks.push({ type: 'p', text: '刀路计划中没有工序；刀路图输出为空白画布。' })
    return blocks
  }
  blocks.push({
    type: 'table',
    head: ['序号', '工序', '类型', '刀具', '移动/孔'],
    rows: operations.map((operation) => [
      String(operation.index || '—'),
      String(operation.label || '—'),
      operationKindLabel(operation.kind),
      String(operation.tool || '—'),
      String(operationMoveCount(operation)),
    ]),
  })
  if (plan.tools.length) {
    blocks.push({
      type: 'table',
      head: ['刀号', '名称', '类型', '直径', '刃数', '转速', '进给', '下刀进给'],
      rows: plan.tools.map((tool) => [
        String(tool.id || '—'),
        String(tool.name || '—'),
        toolTypeLabel(tool.type),
        formatMm(tool.diameter, 1),
        String(tool.flutes || '—'),
        String(Math.round(finite(tool.rpm, 0))) + ' r/min',
        String(Math.round(finite(tool.feed, 0))) + ' mm/min',
        String(Math.round(finite(tool.plungeFeed, 0))) + ' mm/min',
      ]),
    })
  }
  const stats = data.stats || {}
  blocks.push({
    type: 'table',
    head: ['刀路统计', '数值'],
    rows: [
      ['工序数 / 刀具数', String(stats.operationCount || operations.length) + ' / ' + String(stats.toolCount || plan.tools.length)],
      ['切削长度', formatMm(stats.cuttingMm, 1)],
      ['快移长度', formatMm(stats.rapidMm, 1)],
      ['预计时间', Number.isFinite(Number(stats.estimatedSeconds)) ? formatNumber(Number(stats.estimatedSeconds) / 60, 1) + ' min' : '—'],
      ['换刀次数', String(stats.toolChanges === undefined ? '—' : stats.toolChanges)],
      ['移动段数', String(stats.moves === undefined ? '—' : stats.moves)],
      ['去除体积 / 剩余体积', formatVolume(stats.removedVolume) + ' / ' + formatVolume(stats.remainingVolume)],
      ['材料去除率', formatPercent(stats.removalPercent)],
    ],
  })
  blocks.push(figure(data, dataUriSvg(data.images.toolpathSvg), '3D 等轴测刀路与俯视刀路（按工序着色，快移淡色）'))
  return blocks
}

function resultBlocks(data) {
  const blocks = []
  blocks.push(figure(data, dataUriPng(data.images.result3dPng), '成型结果 3D 等轴测着色图（零件域，软件光栅化）'))
  blocks.push(figure(data, dataUriPng(data.images.resultTopPng), '成型结果 2D 俯视高度图（浅色高、深色低）'))
  const grid = data.maskedGrid || data.fullGrid
  const cell = gridCellSize(grid)
  const stats = gridStats(grid)
  const simStats = data.stats || {}
  blocks.push({
    type: 'table',
    head: ['成型指标', '数值'],
    rows: [
      ['结果网格', grid.cols + ' × ' + grid.rows + ' 格'],
      ['网格步距', formatMm(cell.x, 3) + ' × ' + formatMm(cell.y, 3)],
      ['成型高度范围', formatMm(stats.min, 3) + ' ~ ' + formatMm(stats.max, 3)],
      ['去除体积 / 剩余体积', formatVolume(simStats.removedVolume) + ' / ' + formatVolume(simStats.remainingVolume)],
      ['材料去除率', formatPercent(simStats.removalPercent)],
    ],
  })
  if (data.target) {
    blocks.push({ type: 'p', text: '注：外轮廓以外按切断线分离，不显示余料；3D 图按图纸外轮廓重建零件域，近边缘 0.6 mm 内的网格量化切除按顶面平滑显示，实际差异以 2D 对比与指标为准；通孔底部为高度场近似。' })
  } else {
    blocks.push({ type: 'p', text: '无图纸基准：成型 3D 与 2D 图显示整个毛坯高度场，未做零件域遮罩。' })
  }
  return blocks
}

function compareBlocks(data) {
  const blocks = []
  const compare = data.compare
  if (!compare.available) {
    blocks.push({ type: 'note', text: '无图纸基准：未做图纸轮廓对比，报告仅包含刀路、成型结果与程序检查。' })
    blocks.push(figure(data, dataUriSvg(data.images.sectionSvg), '成型高度截面（无图纸目标）'))
    blocks.push(figure(data, dataUriSvg(data.images.compare2dSvg), '成型结果俯视（无图纸对比）'))
    if (compare.notes.length) blocks.push({ type: 'ul', items: compare.notes.map(String) })
    return blocks
  }
  blocks.push(figure(data, dataUriSvg(data.images.compare2dSvg), '图纸轮廓（虚线）、成型切除轮廓（青色）与超差区域（彩色）2D 对比'))
  blocks.push(figure(data, dataUriSvg(data.images.sectionSvg), '过件中线截面：目标高度 vs 实际高度（浅灰为余料区）'))
  blocks.push({ type: 'table', head: ['指标', '数值'], rows: summaryRows(data) })
  const holes = compare.holes
  if (holes.length) {
    blocks.push({
      type: 'table',
      head: ['孔号', '图纸直径', '实测直径', '直径偏差', '位置偏差', '目标深', '实测深', '深度偏差', '状态'],
      rows: holes.map((hole) => [
        String(hole.id),
        formatMm(hole.targetDiameter, 2),
        formatMm(hole.actualDiameter, 2),
        formatMm(hole.diameterDeviation, 3),
        formatMm(hole.positionDeviation, 3),
        formatMm(hole.targetDepth, 2),
        formatMm(hole.actualDepth, 2),
        formatMm(hole.depthDeviation, 3),
        statusLabel(hole.status),
      ]),
    })
  }
  const profiles = compare.profiles
  if (profiles.length) {
    blocks.push({
      type: 'table',
      head: ['轮廓', '最大偏差', 'RMS', '不匹配面积', '状态'],
      rows: profiles.map((profile) => [
        String(profile.id) + ' · ' + String(profile.label || ''),
        formatMm(profile.maxDeviation, 3),
        formatMm(profile.rms, 3),
        formatArea(profile.mismatchArea),
        statusLabel(profile.status),
      ]),
    })
  }
  if (compare.notes.length) blocks.push({ type: 'ul', items: compare.notes.map(String) })
  return blocks
}

function inspectionBlocks(data) {
  const blocks = []
  const inspection = data.inspection
  const items = inspection.items
  blocks.push({ type: 'p', text: '程序检查：错误 ' + inspection.errors + ' 条、警告 ' + inspection.warnings + ' 条。' })
  if (!items.length) {
    blocks.push({ type: 'p', text: '未记录程序检查项；若为导入程序，可能尚未执行结构检查。' })
  } else {
    const shown = items.slice(0, 80)
    blocks.push({
      type: 'table',
      head: ['级别', '代码', '行', '说明'],
      rows: shown.map((item) => [
        item.severity === 'error' ? '错误' : item.severity === 'warning' ? '警告' : '提示',
        String(item.code || '—'),
        item.line === undefined || item.line === null ? '—' : String(item.line),
        String(item.message || '—'),
      ]),
    })
    if (items.length > shown.length) blocks.push({ type: 'p', text: '其余 ' + (items.length - shown.length) + ' 条检查项从略，完整列表见程序检查输出。' })
  }
  blocks.push({ type: 'p', text: '程序检查为结构关键词检查，不替代机床控制器的语法校验；正式加工前请用机床仿真软件与首件试切确认。' })
  return blocks
}

function setupBlocks(data) {
  const blocks = []
  blocks.push({
    type: 'table',
    head: ['项目', '内容'],
    rows: [
      ['工件坐标系', data.setup.workOffset || 'G54'],
      ['编程基准', data.setup.datum || 'stock-top-center'],
      ['单位', data.setup.units || 'mm'],
      ['轴数', '3 轴（X / Y / Z）'],
      ['毛坯尺寸', formatMm(data.stock.x, 1) + ' × ' + formatMm(data.stock.y, 1) + ' × ' + formatMm(data.stock.z, 1)],
      ['毛坯材料', data.stock.material],
      ['毛坯单边余量', formatMm(data.stock.margin, 1)],
      ['顶面 Z', '0 mm（面铣基准面 ' + formatMm(-data.faceDepth, 2) + '）'],
      ['底面 Z', formatMm(-data.stock.z, 1)],
    ],
  })
  if (data.target && data.target.kind !== '3d') {
    blocks.push({ type: 'p', text: '装夹建议：板件以底面垫块定位、在余料区夹紧；外轮廓切断前确认零件与余料已分离，避免夹持干涉或弹刀。' })
  } else {
    blocks.push({ type: 'p', text: '装夹建议：毛坯夹持在余量区，3D 精加工前确认夹具与刀柄不进入刀路包络。' })
  }
  blocks.push({ type: 'p', text: '报告不包含夹具、刀柄与机床碰撞仿真；实际装夹方式与夹紧力需按现场工艺确定。' })
  return blocks
}

function limitsBlocks(data) {
  const blocks = []
  blocks.push({
    type: 'ul',
    items: [
      '三轴 Z-map 高度场仿真：只模拟钻削与铣削的材料去除，不含机床运动学、夹具/刀柄碰撞、切削力、让刀、振动、热变形与表面粗糙度。',
      '高度场步距 ' + formatMm(gridCellSize(data.maskedGrid || data.fullGrid).x, 3) + '：小于一格的几何细节不可辨识；孔、型腔与轮廓边界有 1 格量化带，量化带不计入最大偏差与超差面积，体积统计包含该带。',
      '程序为示例后处理方言，量产后处理与机床仿真软件核对；程序检查是结构关键词检查，不是控制器语法验证。',
      '对比判定只反映仿真几何结果，不替代首件测量；图纸公差、表面处理与材料状态需按实际工艺确认。',
    ],
  })
  if (data.limits.length) {
    blocks.push({ type: 'p', text: '任务声明的边界与限制：' })
    blocks.push({ type: 'ul', items: data.limits })
  }
  if (data.warnings.length) {
    blocks.push({ type: 'p', text: '警告（' + data.warnings.length + ' 条）：' })
    blocks.push({ type: 'ul', items: data.warnings })
  }
  return blocks
}

function artifactsBlocks(data) {
  const rows = ARTIFACT_ROWS.map(([key, label, description]) => {
    const path = data.artifacts[key]
    return [label, path || '—', description, data.sizes[path] ? formatBytes(data.sizes[path]) : '—']
  })
  return [
    { type: 'table', head: ['产物', '相对路径', '说明', '大小'], rows },
    { type: 'p', text: '报告内图片以 data URI 内联；report.html 自带样式，可直接打印或归档；所有产物与报告同目录下的 artifacts/ 中。' },
  ]
}

function renderMarkdown(data, sections) {
  const lines = []
  lines.push('# CNC 加工报告：' + data.name)
  lines.push('')
  lines.push('> 生成时间：' + formatTime(data.generatedAt)
    + ' · 来源：' + sourceKindLabel(data.source.kind)
    + (data.source.drawing ? '（' + data.source.drawing + '）' : '')
    + ' · 主程序品牌：' + (data.brand && data.brand.label ? data.brand.label : '—')
    + ' · 结论：' + verdictLabel(data.compare))
  lines.push('')
  for (const section of sections) {
    lines.push('## ' + section.index + '. ' + section.title)
    lines.push('')
    for (const block of section.blocks) {
      for (const line of renderMarkdownBlock(block)) lines.push(line)
    }
    lines.push('')
  }
  lines.push('---')
  lines.push('')
  lines.push('本报告由 fabbox CNC 编程与仿真报告生成；仿真与对比结论仅用于程序核对，不替代实机首件测量。')
  lines.push('')
  return lines.join('\n')
}

function markdownCell(value) {
  return String(value === undefined || value === null ? '' : value).replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function renderMarkdownBlock(block) {
  if (!block) return []
  if (block.type === 'p') return [String(block.text || ''), '']
  if (block.type === 'note') return ['> ' + String(block.text || '').replace(/\n/g, ' '), '']
  if (block.type === 'ul') {
    const items = Array.isArray(block.items) ? block.items : []
    return [...items.map((item) => '- ' + String(item)), '']
  }
  if (block.type === 'table') {
    const head = (block.head || []).map(markdownCell)
    const lines = ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |']
    for (const row of block.rows || []) lines.push('| ' + row.map(markdownCell).join(' | ') + ' |')
    lines.push('')
    return lines
  }
  if (block.type === 'image') {
    return ['![图 ' + block.number + ' · ' + String(block.caption || '').replace(/[\[\]]/g, '') + '](' + block.uri + ')', '']
  }
  if (block.type === 'code') {
    return ['\u0060\u0060\u0060' + (block.language || ''), String(block.text || ''), '\u0060\u0060\u0060', '']
  }
  return []
}

const REPORT_CSS = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
body { margin: 0; background: #ffffff; color: #0b1526; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif; font-size: 14px; line-height: 1.7; }
.report { max-width: 1040px; margin: 0 auto; padding: 40px 32px 56px; }
.report-head { border-bottom: 2px solid #0b1526; padding-bottom: 14px; margin-bottom: 8px; }
.report-head h1 { font-size: 26px; line-height: 1.3; margin: 0 0 10px; font-weight: 650; }
.report-head .meta { margin: 0; color: #5b6b7f; font-size: 13px; }
.report h2 { font-size: 18px; margin: 34px 0 12px; padding-bottom: 6px; border-bottom: 1px solid #e4e9f1; font-weight: 600; }
.report p { margin: 10px 0; }
.report ul { margin: 10px 0; padding-left: 22px; }
.report li { margin: 4px 0; }
.table-wrap { overflow-x: auto; margin: 12px 0; }
table { border-collapse: collapse; width: 100%; font-size: 13px; }
th, td { border: 1px solid #e4e9f1; padding: 6px 10px; text-align: left; vertical-align: top; }
th { background: #f4f6fa; font-weight: 600; white-space: nowrap; }
td { word-break: break-word; }
figure { margin: 18px 0; padding: 10px; border: 1px solid #e4e9f1; border-radius: 8px; background: #f8fafc; }
figure img { display: block; width: 100%; height: auto; background: #ffffff; border-radius: 4px; }
figcaption { margin-top: 8px; color: #5b6b7f; font-size: 12px; text-align: center; }
.callout { margin: 14px 0; padding: 12px 16px; border-left: 3px solid #2f6fed; background: #f4f8ff; border-radius: 0 6px 6px 0; }
.footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #e4e9f1; color: #5b6b7f; font-size: 12px; }
@page { size: A4; margin: 14mm; }
@media print {
  body { background: #ffffff; }
  .report { max-width: none; padding: 0; }
  .table-wrap { overflow: visible; }
  figure, table { break-inside: avoid; page-break-inside: avoid; }
  h2 { break-after: avoid; page-break-after: avoid; }
}
`

function renderHtml(data, sections) {
  const parts = []
  parts.push('<!DOCTYPE html>')
  parts.push('<html lang="zh-CN">')
  parts.push('<head>')
  parts.push('<meta charset="utf-8">')
  parts.push('<meta name="viewport" content="width=device-width, initial-scale=1">')
  parts.push('<title>CNC 加工报告 · ' + escapeHtml(data.name) + '</title>')
  parts.push('<style>' + REPORT_CSS + '</style>')
  parts.push('</head>')
  parts.push('<body>')
  parts.push('<main class="report">')
  parts.push('<header class="report-head">')
  parts.push('<h1>CNC 加工报告 · ' + escapeHtml(data.name) + '</h1>')
  parts.push('<p class="meta">生成时间 ' + escapeHtml(formatTime(data.generatedAt))
    + ' · 来源 ' + escapeHtml(sourceKindLabel(data.source.kind))
    + (data.source.drawing ? '（' + escapeHtml(data.source.drawing) + '）' : '')
    + ' · 主程序品牌 ' + escapeHtml(data.brand && data.brand.label ? data.brand.label : '—')
    + ' · 结论 ' + escapeHtml(verdictLabel(data.compare)) + '</p>')
  parts.push('</header>')
  for (const section of sections) {
    parts.push('<section id="' + escapeHtml(section.id) + '">')
    parts.push('<h2>' + section.index + '. ' + escapeHtml(section.title) + '</h2>')
    for (const block of section.blocks) parts.push(renderHtmlBlock(block))
    parts.push('</section>')
  }
  parts.push('<footer class="footer">本报告由 fabbox CNC 编程与仿真报告生成；仿真与对比结论仅用于程序核对，不替代实机首件测量。</footer>')
  parts.push('</main>')
  parts.push('</body>')
  parts.push('</html>')
  return parts.join('\n') + '\n'
}

function renderHtmlBlock(block) {
  if (!block) return ''
  if (block.type === 'p') return '<p>' + escapeHtml(block.text) + '</p>'
  if (block.type === 'note') return '<div class="callout">' + escapeHtml(block.text) + '</div>'
  if (block.type === 'ul') {
    const items = (block.items || []).map((item) => '<li>' + escapeHtml(item) + '</li>').join('')
    return '<ul>' + items + '</ul>'
  }
  if (block.type === 'table') {
    const head = (block.head || []).map((cell) => '<th scope="col">' + escapeHtml(cell) + '</th>').join('')
    const rows = (block.rows || []).map((row) => '<tr>' + row.map((cell) => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>').join('')
    return '<div class="table-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
  }
  if (block.type === 'image') {
    const caption = '图 ' + block.number + ' · ' + String(block.caption || '')
    return '<figure><img src="' + block.uri + '" alt="' + escapeHtml(caption) + '"><figcaption>' + escapeHtml(caption) + '</figcaption></figure>'
  }
  if (block.type === 'code') return '<pre><code>' + escapeHtml(block.text) + '</code></pre>'
  return ''
}

function buildToolpathCsv(data) {
  const rows = ['op,kind,tool,type,x0,y0,z0,x1,y1,z1,feed,length']
  const plan = data.plan
  for (const operation of plan.operations || []) {
    const tool = toolById(plan, operation.tool)
    if (operation.kind === 'drill') {
      for (const hole of operation.holes || []) {
        const feed = finite(tool.plungeFeed, 0)
        const length = Math.abs(finite(hole.rPlane) - finite(hole.depth))
        rows.push([
          operation.index,
          'drill',
          operation.tool,
          'drill',
          roundTo(hole.x, 3), roundTo(hole.y, 3), roundTo(hole.rPlane, 3),
          roundTo(hole.x, 3), roundTo(hole.y, 3), roundTo(hole.depth, 3),
          roundTo(feed, 1), roundTo(length, 3),
        ].join(','))
      }
      continue
    }
    let previous = null
    for (const move of operation.moves || []) {
      const point = { x: finite(move.x), y: finite(move.y), z: finite(move.z), type: move.type === 'rapid' ? 'rapid' : 'feed', feed: finite(move.feed, NaN) }
      if (previous) {
        const length = Math.hypot(point.x - previous.x, point.y - previous.y, point.z - previous.z)
        const feed = Number.isFinite(point.feed) ? point.feed : Number.isFinite(previous.feed) ? previous.feed : finite(tool.feed, 0)
        rows.push([
          operation.index,
          operation.kind || '',
          operation.tool || '',
          point.type,
          roundTo(previous.x, 3), roundTo(previous.y, 3), roundTo(previous.z, 3),
          roundTo(point.x, 3), roundTo(point.y, 3), roundTo(point.z, 3),
          roundTo(feed, 1), roundTo(length, 3),
        ].join(','))
      }
      previous = point
    }
  }
  return rows.join('\n') + '\n'
}

function buildHolesCsv(data) {
  const rows = ['id,x,y,target_diameter,actual_diameter,diameter_deviation,position_deviation,target_depth,actual_depth,depth_deviation,status']
  for (const hole of data.compare.holes || []) {
    rows.push([
      escapeCsv(hole.id),
      roundTo(hole.x, 3), roundTo(hole.y, 3),
      roundTo(hole.targetDiameter, 3), roundTo(hole.actualDiameter, 3), roundTo(hole.diameterDeviation, 3),
      roundTo(hole.positionDeviation, 3),
      roundTo(hole.targetDepth, 3), roundTo(hole.actualDepth, 3), roundTo(hole.depthDeviation, 3),
      escapeCsv(hole.status),
    ].join(','))
  }
  return rows.join('\n') + '\n'
}

function summarizeTarget(target) {
  if (!target) return null
  if (target.kind === '3d') {
    const grid = asGrid(target.grid)
    return {
      kind: '3d',
      gridCols: grid ? grid.cols : 0,
      gridRows: grid ? grid.rows : 0,
      notes: Array.isArray(target.notes) ? target.notes : [],
    }
  }
  return {
    kind: '2d',
    thickness: finite(target.thickness, 0),
    faceDepth: finite(target.faceDepth, 0),
    outerLoops: normalizeLoops(target.outerLoops).length,
    innerLoops: normalizeLoops(target.innerLoops).length,
    pockets: Array.isArray(target.pockets) ? target.pockets.length : 0,
    holes: Array.isArray(target.holes) ? target.holes.length : 0,
    notes: Array.isArray(target.notes) ? target.notes : [],
  }
}

function buildMetrics(data, artifactSizes) {
  const compare = data.compare
  const artifacts = []
  const knownKeys = ['toolpathSvg', 'result3d', 'compareSvg', 'sectionSvg', 'stl', 'toolpathCsv', 'holesCsv', 'reportJson']
  for (const key of knownKeys) {
    const path = data.artifacts[key]
    if (!path) continue
    artifacts.push({ name: path, bytes: key === 'reportJson' ? 0 : (artifactSizes[path] || 0) })
  }
  return {
    schema: 'cnc-report-metrics/2',
    name: data.name,
    generatedAt: data.generatedAt,
    source: data.source,
    brand: data.brand,
    programs: data.programs,
    axes: 3,
    stock: data.stock,
    setup: data.setup,
    plan: {
      schema: data.plan.schema,
      faceDepth: data.faceDepth,
      operationCount: data.plan.operations.length,
      toolCount: data.plan.tools.length,
      operations: data.plan.operations.map((operation) => ({
        index: operation.index,
        id: operation.id,
        label: operation.label,
        kind: operation.kind,
        tool: operation.tool,
        moves: operationMoveCount(operation),
        holes: operation.kind === 'drill' ? (operation.holes || []).length : 0,
      })),
      tools: data.plan.tools,
    },
    simulation: data.stats,
    target: summarizeTarget(data.target),
    compare: {
      available: compare.available,
      mode: compare.mode,
      tolerance: compare.tolerance,
      verdict: compare.verdict,
      verdictLabel: compare.verdictLabel,
      summary: compare.summary,
      strict: compare.strict,
      holes: compare.holes,
      profiles: compare.profiles,
      notes: compare.notes,
    },
    inspection: {
      errors: data.inspection.errors,
      warnings: data.inspection.warnings,
      items: data.inspection.items,
    },
    artifacts,
    warnings: data.warnings,
    limits: data.limits,
    reportErrors: data.errors,
  }
}

function fallbackSvg(width, height, title) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">'
    + '<rect width="' + width + '" height="' + height + '" fill="#ffffff"/>'
    + '<text x="24" y="' + Math.round(height / 2) + '" font-size="16" font-family="sans-serif" fill="#5b6b7f">' + escapeXml(title) + '</text></svg>'
}

function emptyStl() {
  const buffer = Buffer.alloc(84)
  buffer.write('Fabbox CNC result', 0, 'ascii')
  buffer.writeUInt32LE(0, 80)
  return buffer
}

/**
 * 生成报告：markdown/html 与 8 个 artifacts 资源。
 * 无图纸、无仿真网格等缺失数据都走降级分支，不抛异常。
 */
export function buildReport(context = {}) {
  const data = normalizeContext(context)
  data.images = {
    toolpathSvg: attempt(data, '刀路 SVG', () => buildToolpathSvg(data), fallbackSvg(1000, 800, '刀路图缺失')),
    resultTopPng: attempt(data, '成型俯视 PNG', () => renderResultTopPng(data), backgroundPng(640, 340)),
    result3dPng: attempt(data, '成型 3D PNG', () => renderPartPng(data), backgroundPng(1600, 1120)),
    compare2dSvg: attempt(data, '2D 对比 SVG', () => buildCompareSvgDrawing(data), fallbackSvg(1000, 800, '2D 对比图缺失')),
    sectionSvg: attempt(data, '截面 SVG', () => buildSectionSvgSmooth(data), fallbackSvg(1000, 440, '截面图缺失')),
  }
  data.stl = attempt(data, '结果 STL', () => buildResultStl(data), emptyStl())
  data.toolpathCsv = attempt(data, '刀路 CSV', () => buildToolpathCsv(data), 'op,kind,tool,type,x0,y0,z0,x1,y1,z1,feed,length\n')
  data.holesCsv = attempt(data, '孔位 CSV', () => buildHolesCsv(data), 'id,x,y,target_diameter,actual_diameter,diameter_deviation,position_deviation,target_depth,actual_depth,depth_deviation,status\n')
  const sizes = {}
  sizes[data.artifacts.toolpathSvg] = Buffer.byteLength(data.images.toolpathSvg, 'utf8')
  sizes[data.artifacts.compareSvg] = Buffer.byteLength(data.images.compare2dSvg, 'utf8')
  sizes[data.artifacts.sectionSvg] = Buffer.byteLength(data.images.sectionSvg, 'utf8')
  sizes[data.artifacts.result3d] = data.images.result3dPng.length
  sizes[data.artifacts.stl] = data.stl.length
  sizes[data.artifacts.toolpathCsv] = Buffer.byteLength(data.toolpathCsv, 'utf8')
  sizes[data.artifacts.holesCsv] = Buffer.byteLength(data.holesCsv, 'utf8')
  data.sizes = sizes
  const metrics = buildMetrics(data, sizes)
  const reportJsonPath = data.artifacts.reportJson
  let reportJsonText = JSON.stringify(metrics, null, 2)
  for (let pass = 0; pass < 5; pass += 1) {
    const bytes = Buffer.byteLength(reportJsonText, 'utf8')
    const entry = metrics.artifacts.find((item) => item.name === reportJsonPath)
    if (entry && entry.bytes === bytes) break
    if (entry) entry.bytes = bytes
    reportJsonText = JSON.stringify(metrics, null, 2)
  }
  data.sizes[reportJsonPath] = Buffer.byteLength(reportJsonText, 'utf8')
  const sections = buildSections(data)
  const markdown = renderMarkdown(data, sections)
  const html = renderHtml(data, sections)
  const assets = [
    { name: data.artifacts.toolpathSvg, content: data.images.toolpathSvg },
    { name: data.artifacts.result3d, content: data.images.result3dPng },
    { name: data.artifacts.compareSvg, content: data.images.compare2dSvg },
    { name: data.artifacts.sectionSvg, content: data.images.sectionSvg },
    { name: data.artifacts.stl, content: data.stl },
    { name: data.artifacts.toolpathCsv, content: data.toolpathCsv },
    { name: data.artifacts.holesCsv, content: data.holesCsv },
    { name: data.artifacts.reportJson, content: reportJsonText },
  ]
  return { markdown, html, assets }
}

function svgNumber(value) {
  if (!Number.isFinite(value)) return '0'
  return String(Math.round(value * 10) / 10)
}

function svgText(x, y, text, options = {}) {
  const size = options.size || 12
  const fill = options.fill || COMPARE_COLORS.ink2
  const anchor = options.anchor || 'start'
  const weight = options.weight || '400'
  const rotate = options.rotate ? ' transform="rotate(' + options.rotate + ' ' + svgNumber(x) + ' ' + svgNumber(y) + ')"' : ''
  return '<text x="' + svgNumber(x) + '" y="' + svgNumber(y) + '" font-size="' + size + '" fill="' + fill
    + '" text-anchor="' + anchor + '" font-weight="' + weight + '" font-family="' + FONT_FAMILY + '"' + rotate + '>'
    + escapeXml(text) + '</text>'
}

function svgPath(d, options = {}) {
  if (!d) return ''
  const stroke = options.stroke || COMPARE_COLORS.boundary
  const width = options.width || 1.2
  const fill = options.fill || 'none'
  const dash = options.dash ? ' stroke-dasharray="' + options.dash + '"' : ''
  const opacity = options.opacity === undefined ? 1 : options.opacity
  const linecap = options.linecap || 'round'
  return '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '"'
    + ' stroke-linecap="' + linecap + '" stroke-linejoin="round"' + dash + ' opacity="' + opacity + '"/>'
}

function svgCircle(cx, cy, radius, options = {}) {
  const fill = options.fill || 'none'
  const stroke = options.stroke || COMPARE_COLORS.target
  const width = options.width || 1.2
  const dash = options.dash ? ' stroke-dasharray="' + options.dash + '"' : ''
  return '<circle cx="' + svgNumber(cx) + '" cy="' + svgNumber(cy) + '" r="' + svgNumber(radius) + '" fill="' + fill
    + '" stroke="' + stroke + '" stroke-width="' + width + '"' + dash + '/>'
}

function svgRect(x, y, width, height, options = {}) {
  const fill = options.fill || 'none'
  const stroke = options.stroke || 'none'
  const strokeWidth = options.strokeWidth === undefined ? 0 : options.strokeWidth
  const opacity = options.opacity === undefined ? 1 : options.opacity
  const dash = options.dash ? ' stroke-dasharray="' + options.dash + '"' : ''
  return '<rect x="' + svgNumber(x) + '" y="' + svgNumber(y) + '" width="' + Math.max(0, svgNumber(width))
    + '" height="' + Math.max(0, svgNumber(height)) + '" fill="' + fill + '" stroke="' + stroke
    + '" stroke-width="' + strokeWidth + '"' + dash + ' opacity="' + opacity + '"/>'
}

function svgLine(x1, y1, x2, y2, options = {}) {
  return '<line x1="' + svgNumber(x1) + '" y1="' + svgNumber(y1) + '" x2="' + svgNumber(x2) + '" y2="' + svgNumber(y2)
    + '" stroke="' + (options.stroke || COMPARE_COLORS.line) + '" stroke-width="' + (options.width || 1)
    + '"' + (options.dash ? ' stroke-dasharray="' + options.dash + '"' : '') + '/>'
}

function makeFit(rawPoints, area, padding = 10) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of rawPoints) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue
    if (point.x < minX) minX = point.x
    if (point.x > maxX) maxX = point.x
    if (point.y < minY) minY = point.y
    if (point.y > maxY) maxY = point.y
  }
  if (!Number.isFinite(minX)) {
    minX = 0; maxX = 1; minY = 0; maxY = 1
  }
  const rangeX = Math.max(1e-6, maxX - minX)
  const rangeY = Math.max(1e-6, maxY - minY)
  const scale = Math.max(1e-6, Math.min((area.w - padding * 2) / rangeX, (area.h - padding * 2) / rangeY))
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2
  const centerX = area.x + area.w / 2
  const centerY = area.y + area.h / 2
  const map = (point) => ({ x: centerX + (point.x - midX) * scale, y: centerY + (point.y - midY) * scale })
  map.scale = scale
  return map
}

function estimateTextWidth(text, size) {
  let width = 0
  for (const char of String(text)) {
    width += /[\u3000-\u9fff]/.test(char) ? size : size * 0.56
  }
  return width
}

function appendLegendLine(parts, x, y, color, dash, label, options = {}) {
  const size = options.size || 11
  parts.push(svgLine(x, y - 4, x + 24, y - 4, { stroke: color, width: options.width || 2, dash }))
  parts.push(svgText(x + 30, y, label, { size, fill: COMPARE_COLORS.ink2 }))
  return x + 30 + estimateTextWidth(label, size) + 22
}

function appendLegendRect(parts, x, y, fill, label, options = {}) {
  const size = options.size || 11
  parts.push(svgRect(x, y - 12, 18, 11, { fill, stroke: options.stroke || 'none', strokeWidth: options.stroke ? 1 : 0 }))
  parts.push(svgText(x + 24, y, label, { size, fill: COMPARE_COLORS.ink2 }))
  return x + 24 + estimateTextWidth(label, size) + 20
}

function appendLegendCircle(parts, x, y, color, label, options = {}) {
  const size = options.size || 11
  parts.push(svgCircle(x + 8, y - 4, 5.5, { stroke: color, width: 1.8 }))
  parts.push(svgText(x + 20, y, label, { size, fill: COMPARE_COLORS.ink2 }))
  return x + 20 + estimateTextWidth(label, size) + 20
}

function appendScaleBar(parts, right, y, scale, options = {}) {
  const candidates = [1, 2, 5, 10, 20, 50, 100, 200, 500]
  let mm = 1
  for (const candidate of candidates) if (candidate * scale <= 170) mm = candidate
  const pixels = mm * scale
  const x0 = right - pixels - 12
  parts.push(svgLine(x0, y, x0 + pixels, y, { stroke: COMPARE_COLORS.ink2, width: 1.4 }))
  parts.push(svgLine(x0, y - 4, x0, y + 4, { stroke: COMPARE_COLORS.ink2, width: 1.4 }))
  parts.push(svgLine(x0 + pixels, y - 4, x0 + pixels, y + 4, { stroke: COMPARE_COLORS.ink2, width: 1.4 }))
  parts.push(svgText(x0 + pixels / 2, y - 7, mm + ' mm', { size: 11, fill: COMPARE_COLORS.ink2, anchor: 'middle' }))
}

function targetLoopPath(loop, mapPoint) {
  let d = ''
  for (let index = 0; index < loop.length; index += 1) {
    const mapped = mapPoint(loop[index][0], loop[index][1])
    d += (index === 0 ? 'M' : 'L') + svgNumber(mapped.x) + ',' + svgNumber(mapped.y)
  }
  return d + 'Z'
}

function buildToolpathSvg(data) {
  const width = 1000
  const height = 800
  const stock = data.stock
  const plan = data.plan
  const operations = plan.operations || []
  const polylines = planPolylines(plan)
  const halfX = stock.x / 2
  const halfY = stock.y / 2
  const cos30 = Math.cos(Math.PI / 6)
  const sin30 = Math.sin(Math.PI / 6)
  const projectIso = (x, y, z) => ({ x: (x - y) * cos30, y: (x + y) * sin30 - z })
  const isoArea = { x: 40, y: 58, w: 920, h: 468 }
  const topArea = { x: 40, y: 570, w: 920, h: 142 }
  const axisLength = Math.max(stock.x, stock.y, stock.z * 2) * 0.28
  const isoRaw = []
  for (const x of [-halfX, halfX]) {
    for (const y of [-halfY, halfY]) {
      for (const z of [0, -stock.z]) isoRaw.push(projectIso(x, y, z))
    }
  }
  isoRaw.push(projectIso(axisLength, 0, 0), projectIso(0, axisLength, 0), projectIso(0, 0, axisLength))
  for (const line of polylines) for (const point of line.points) isoRaw.push(projectIso(point.x, point.y, point.z))
  for (const operation of operations) {
    if (operation.kind !== 'drill') continue
    for (const hole of operation.holes || []) {
      isoRaw.push(projectIso(hole.x, hole.y, 0), projectIso(hole.x, hole.y, finite(hole.depth)))
    }
  }
  const isoFit = makeFit(isoRaw, isoArea, 26)
  const mapIso = (x, y, z) => isoFit(projectIso(x, y, z))
  const topFit = makeFit([
    { x: -halfX, y: halfY }, { x: halfX, y: -halfY },
    { x: halfX, y: halfY }, { x: -halfX, y: -halfY },
  ], topArea, 18)
  const mapTop = (x, y) => topFit({ x, y: -y })
  const parts = []
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">')
  parts.push(svgRect(0, 0, width, height, { fill: '#ffffff' }))
  parts.push(svgText(40, 30, '3D 等轴测刀路', { size: 17, fill: COMPARE_COLORS.ink, weight: '600' }))
  parts.push(svgText(40, 48, '毛坯线框 · 坐标轴 X/Y/Z · 工序着色 · 快移淡色', { size: 11 }))
  const topPoint = (x, y) => mapIso(x, y, 0)
  const bottomPoint = (x, y) => mapIso(x, y, -stock.z)
  const corners = [
    { top: topPoint(-halfX, -halfY), bottom: bottomPoint(-halfX, -halfY) },
    { top: topPoint(halfX, -halfY), bottom: bottomPoint(halfX, -halfY) },
    { top: topPoint(halfX, halfY), bottom: bottomPoint(halfX, halfY) },
    { top: topPoint(-halfX, halfY), bottom: bottomPoint(-halfX, halfY) },
  ]
  parts.push('<polygon points="' + corners.map((corner) => svgNumber(corner.top.x) + ',' + svgNumber(corner.top.y)).join(' ') + '" fill="#f5f8fb" stroke="#b9c4d2" stroke-width="1"/>')
  let boxPath = ''
  for (let index = 0; index < 4; index += 1) {
    const current = corners[index]
    const next = corners[(index + 1) % 4]
    boxPath += 'M' + svgNumber(current.top.x) + ',' + svgNumber(current.top.y) + 'L' + svgNumber(next.top.x) + ',' + svgNumber(next.top.y)
    boxPath += 'M' + svgNumber(current.bottom.x) + ',' + svgNumber(current.bottom.y) + 'L' + svgNumber(next.bottom.x) + ',' + svgNumber(next.bottom.y)
    boxPath += 'M' + svgNumber(current.top.x) + ',' + svgNumber(current.top.y) + 'L' + svgNumber(current.bottom.x) + ',' + svgNumber(current.bottom.y)
  }
  parts.push(svgPath(boxPath, { stroke: COMPARE_COLORS.line, width: 0.9 }))
  const origin = mapIso(0, 0, 0)
  const axisX = mapIso(axisLength, 0, 0)
  const axisY = mapIso(0, axisLength, 0)
  const axisZ = mapIso(0, 0, axisLength)
  parts.push(svgLine(origin.x, origin.y, axisX.x, axisX.y, { stroke: '#c93b2f', width: 1.6 }))
  parts.push(svgLine(origin.x, origin.y, axisY.x, axisY.y, { stroke: '#1f7a55', width: 1.6 }))
  parts.push(svgLine(origin.x, origin.y, axisZ.x, axisZ.y, { stroke: '#2f6fed', width: 1.6 }))
  parts.push(svgText(axisX.x + 5, axisX.y + 4, 'X', { size: 12, fill: '#c93b2f', weight: '600' }))
  parts.push(svgText(axisY.x + 5, axisY.y + 4, 'Y', { size: 12, fill: '#1f7a55', weight: '600' }))
  parts.push(svgText(axisZ.x + 5, axisZ.y + 4, 'Z', { size: 12, fill: '#2f6fed', weight: '600' }))
  let rapidIso = ''
  let rapidTop = ''
  for (const line of polylines) {
    if (!line.rapid) continue
    rapidIso += polylineD(line.points, mapIso)
    rapidTop += polylineD(line.points, (point) => mapTop(point.x, point.y))
  }
  if (rapidIso) parts.push(svgPath(rapidIso, { stroke: '#c3ccd6', width: 0.55, opacity: 0.9 }))
  const feedByOperation = new Map()
  for (const line of polylines) {
    if (line.rapid) continue
    const current = feedByOperation.get(line.op) || { iso: '', top: '' }
    current.iso += polylineD(line.points, mapIso)
    current.top += polylineD(line.points, (point) => mapTop(point.x, point.y))
    feedByOperation.set(line.op, current)
  }
  for (const [opIndex, paths] of feedByOperation) {
    const operation = operations[opIndex]
    const color = operationColor(operation ? operation.kind : 'default')
    parts.push(svgPath(paths.iso, { stroke: color, width: 1.15 }))
  }
  for (const operation of operations) {
    if (operation.kind !== 'drill') continue
    const color = operationColor('drill')
    for (const hole of operation.holes || []) {
      const top = mapIso(hole.x, hole.y, 0)
      const deep = mapIso(hole.x, hole.y, finite(hole.depth))
      parts.push(svgLine(top.x, top.y, deep.x, deep.y, { stroke: color, width: 0.9, dash: '2 1.5' }))
      parts.push(svgCircle(top.x, top.y, 2.4, { fill: color, stroke: 'none' }))
    }
  }
  parts.push(svgText(40, 556, '俯视刀路（X-Y）', { size: 14, fill: COMPARE_COLORS.ink, weight: '600' }))
  const topCorners = [
    mapTop(-halfX, halfY), mapTop(halfX, halfY), mapTop(halfX, -halfY), mapTop(-halfX, -halfY),
  ]
  parts.push('<polygon points="' + topCorners.map((corner) => svgNumber(corner.x) + ',' + svgNumber(corner.y)).join(' ') + '" fill="#f8fafc" stroke="' + COMPARE_COLORS.line + '" stroke-width="1"/>')
  if (rapidTop) parts.push(svgPath(rapidTop, { stroke: '#c3ccd6', width: 0.5, opacity: 0.9 }))
  for (const [opIndex, paths] of feedByOperation) {
    const operation = operations[opIndex]
    const color = operationColor(operation ? operation.kind : 'default')
    parts.push(svgPath(paths.top, { stroke: color, width: 1 }))
  }
  for (const operation of operations) {
    if (operation.kind !== 'drill') continue
    const color = operationColor('drill')
    for (const hole of operation.holes || []) {
      const point = mapTop(hole.x, hole.y)
      parts.push(svgCircle(point.x, point.y, 1.9, { fill: color, stroke: 'none' }))
    }
  }
  const topOrigin = mapTop(0, 0)
  parts.push(svgText(topOrigin.x + 6, topOrigin.y - 8, 'X', { size: 11, fill: '#c93b2f' }))
  parts.push(svgText(topOrigin.x + 6, topOrigin.y + 14, 'Y', { size: 11, fill: '#1f7a55' }))
  let cursorX = 40
  let cursorY = 752
  parts.push(svgText(cursorX, cursorY, '工序配色', { size: 12, fill: COMPARE_COLORS.ink, weight: '600' }))
  cursorX += 66
  for (const operation of operations) {
    const color = operationColor(operation.kind)
    const label = 'OP' + operation.index + ' ' + String(operation.label || operationKindLabel(operation.kind)).slice(0, 18)
    const itemWidth = 18 + estimateTextWidth(label, 11) + 18
    if (cursorX + itemWidth > 960) {
      cursorX = 40
      cursorY += 22
    }
    parts.push(svgRect(cursorX, cursorY - 9, 11, 11, { fill: color }))
    parts.push(svgText(cursorX + 16, cursorY, label, { size: 11 }))
    cursorX += itemWidth
  }
  if (operations.length) {
    const label = '快移'
    if (cursorX + 92 > 960) { cursorX = 40; cursorY += 22 }
    parts.push(svgLine(cursorX, cursorY - 4, cursorX + 22, cursorY - 4, { stroke: '#c3ccd6', width: 1 }))
    parts.push(svgText(cursorX + 28, cursorY, label, { size: 11 }))
  }
  parts.push('</svg>')
  return parts.join('\n')
}

function polylineD(points, mapPoint) {
  let d = ''
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]
    const mapped = mapPoint(point.x, point.y, point.z)
    d += (index === 0 ? 'M' : 'L') + svgNumber(mapped.x) + ',' + svgNumber(mapped.y)
  }
  return d
}

function niceStep(value) {
  const raw = Math.max(1e-6, value)
  const power = Math.pow(10, Math.floor(Math.log10(raw)))
  const normalized = raw / power
  if (normalized <= 1) return power
  if (normalized <= 2) return 2 * power
  if (normalized <= 5) return 5 * power
  return 10 * power
}

const GLYPHS = {
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00010', '00100', '01000', '10000', '10000', '11111'],
}

const AXIS_RGB = { x: [201, 59, 47], y: [31, 122, 85], z: [47, 111, 237], ink: [11, 21, 38] }

function sampleDisplayMesh(grid, stock, stride) {
  const ixs = []
  for (let ix = 0; ix < grid.cols; ix += stride) ixs.push(ix)
  if (ixs[ixs.length - 1] !== grid.cols - 1) ixs.push(grid.cols - 1)
  const iys = []
  for (let iy = 0; iy < grid.rows; iy += stride) iys.push(iy)
  if (iys[iys.length - 1] !== grid.rows - 1) iys.push(grid.rows - 1)
  const nx = ixs.length
  const ny = iys.length
  const xs = new Float64Array(nx)
  const ys = new Float64Array(ny)
  const xStep = (grid.x1 - grid.x0) / Math.max(1, grid.cols - 1)
  const yStep = (grid.y1 - grid.y0) / Math.max(1, grid.rows - 1)
  for (let index = 0; index < nx; index += 1) xs[index] = grid.x0 + ixs[index] * xStep
  for (let index = 0; index < ny; index += 1) ys[index] = grid.y0 + iys[index] * yStep
  const z = new Float64Array(nx * ny)
  const valid = new Uint8Array(nx * ny)
  let validCount = 0
  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const value = grid.values[ixs[i] + iys[j] * grid.cols]
      const index = i + j * nx
      if (!Number.isFinite(value)) continue
      z[index] = clampDisplayZ(value, stock)
      valid[index] = 1
      validCount += 1
    }
  }
  return { nx, ny, xs, ys, z, valid, validCount }
}

function meshCellValid(mesh, i, j) {
  if (i < 0 || j < 0 || i + 1 >= mesh.nx || j + 1 >= mesh.ny) return false
  const a = i + j * mesh.nx
  const b = i + 1 + j * mesh.nx
  const c = i + (j + 1) * mesh.nx
  const d = i + 1 + (j + 1) * mesh.nx
  return mesh.valid[a] === 1 && mesh.valid[b] === 1 && mesh.valid[c] === 1 && mesh.valid[d] === 1
}

function lerpColor(from, to, ratio) {
  const t = clamp(ratio, 0, 1)
  return [
    Math.round(from[0] + (to[0] - from[0]) * t),
    Math.round(from[1] + (to[1] - from[1]) * t),
    Math.round(from[2] + (to[2] - from[2]) * t),
  ]
}

function triangleNormal(a, b, c) {
  const ux = b.x - a.x
  const uy = b.y - a.y
  const uz = b.z - a.z
  const vx = c.x - a.x
  const vy = c.y - a.y
  const vz = c.z - a.z
  let nx = uy * vz - uz * vy
  let ny = uz * vx - ux * vz
  let nz = ux * vy - uy * vx
  const length = Math.hypot(nx, ny, nz) || 1
  nx /= length
  ny /= length
  nz /= length
  return { x: nx, y: ny, z: nz }
}

/** 成型结果 2D 俯视高度图（光栅 PNG，内联在报告里比矢量色块小一个量级）。 */
function renderResultTopPng(data, options = {}) {
  const width = Math.round(finite(options.width, 640))
  const height = Math.round(finite(options.height, 340))
  const stock = data.stock
  const grid = data.maskedGrid || data.fullGrid
  const pixels = Buffer.alloc(width * height * 3)
  for (let index = 0; index < pixels.length; index += 3) {
    pixels[index] = 255
    pixels[index + 1] = 255
    pixels[index + 2] = 255
  }
  const scale = Math.min((width - 14) / stock.x, (height - 14) / stock.y)
  const centerX = width / 2
  const centerY = height / 2
  const miniSupersample = 2
  const offscreenWidth = width * miniSupersample
  const offscreenHeight = height * miniSupersample
  const offscreen = Buffer.alloc(offscreenWidth * offscreenHeight * 3)
  for (let py = 0; py < offscreenHeight; py += 1) {
    const y = (centerY - py / miniSupersample) / scale
    const inY = Math.abs(y) <= stock.y / 2
    for (let px = 0; px < offscreenWidth; px += 1) {
      let color = null
      if (inY) {
        const x = (px / miniSupersample - centerX) / scale
        if (Math.abs(x) <= stock.x / 2) {
          const value = sampleGridBilinear(grid, x, y)
          if (Number.isFinite(value)) {
            const ratio = clamp((0 - clampDisplayZ(value, stock)) / Math.max(0.001, stock.z), 0, 1)
            const rawRatio = ratio * (HEIGHT_RGB.length - 1)
            const lowBin = clamp(Math.floor(rawRatio), 0, HEIGHT_RGB.length - 1)
            const highBin = clamp(lowBin + 1, 0, HEIGHT_RGB.length - 1)
            color = lerpColor(HEIGHT_RGB[lowBin], HEIGHT_RGB[highBin], rawRatio - lowBin)
          }
        }
      }
      const target = (py * offscreenWidth + px) * 3
      if (color) {
        offscreen[target] = color[0]
        offscreen[target + 1] = color[1]
        offscreen[target + 2] = color[2]
      } else {
        offscreen[target] = 238
        offscreen[target + 1] = 242
        offscreen[target + 2] = 247
      }
    }
  }
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      let red = 0
      let green = 0
      let blue = 0
      for (let dy = 0; dy < miniSupersample; dy += 1) {
        for (let dx = 0; dx < miniSupersample; dx += 1) {
          const source = ((py * miniSupersample + dy) * offscreenWidth + (px * miniSupersample + dx)) * 3
          red += offscreen[source]
          green += offscreen[source + 1]
          blue += offscreen[source + 2]
        }
      }
      const samples = miniSupersample * miniSupersample
      const index = (py * width + px) * 3
      pixels[index] = Math.round(red / samples)
      pixels[index + 1] = Math.round(green / samples)
      pixels[index + 2] = Math.round(blue / samples)
    }
  }
  const halfWidth = (stock.x / 2) * scale
  const halfHeight = (stock.y / 2) * scale
  const border = [190, 201, 214]
  drawLineRgb(pixels, width, height, centerX - halfWidth, centerY - halfHeight, centerX + halfWidth, centerY - halfHeight, border, 1)
  drawLineRgb(pixels, width, height, centerX - halfWidth, centerY + halfHeight, centerX + halfWidth, centerY + halfHeight, border, 1)
  drawLineRgb(pixels, width, height, centerX - halfWidth, centerY - halfHeight, centerX - halfWidth, centerY + halfHeight, border, 1)
  drawLineRgb(pixels, width, height, centerX + halfWidth, centerY - halfHeight, centerX + halfWidth, centerY + halfHeight, border, 1)
  const barWidth = 13
  const barHeight = 9
  const barX = width - HEIGHT_RGB.length * barWidth - 12
  const barY = height - barHeight - 10
  for (let index = 0; index < HEIGHT_RGB.length; index += 1) {
    const color = HEIGHT_RGB[HEIGHT_RGB.length - 1 - index]
    for (let dy = 0; dy < barHeight; dy += 1) {
      for (let dx = 0; dx < barWidth; dx += 1) {
        drawPixelRgb(pixels, width, height, barX + index * barWidth + dx, barY + dy, color)
      }
    }
  }
  for (let dx = -1; dx <= HEIGHT_RGB.length * barWidth; dx += 1) {
    drawPixelRgb(pixels, width, height, barX + dx, barY - 1, [120, 134, 150])
    drawPixelRgb(pixels, width, height, barX + dx, barY + barHeight, [120, 134, 150])
  }
  return encodePng(width, height, pixels)
}

function drawPixelRgb(buffer, width, height, x, y, color) {
  const px = Math.round(x)
  const py = Math.round(y)
  if (px < 0 || py < 0 || px >= width || py >= height) return
  const index = (py * width + px) * 3
  buffer[index] = color[0]
  buffer[index + 1] = color[1]
  buffer[index + 2] = color[2]
}

function drawLineRgb(buffer, width, height, x0, y0, x1, y1, color, thickness = 1) {
  let fromX = Math.round(x0)
  let fromY = Math.round(y0)
  const toX = Math.round(x1)
  const toY = Math.round(y1)
  const dx = Math.abs(toX - fromX)
  const dy = Math.abs(toY - fromY)
  const stepX = fromX < toX ? 1 : -1
  const stepY = fromY < toY ? 1 : -1
  let error = dx - dy
  const radius = Math.max(0, Math.floor(thickness / 2))
  while (true) {
    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
        if (offsetX * offsetX + offsetY * offsetY <= radius * radius + radius) {
          drawPixelRgb(buffer, width, height, fromX + offsetX, fromY + offsetY, color)
        }
      }
    }
    if (fromX === toX && fromY === toY) break
    const doubleError = error * 2
    if (doubleError > -dy) { error -= dy; fromX += stepX }
    if (doubleError < dx) { error += dx; fromY += stepY }
  }
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (let index = 0; index < buffer.length; index += 1) {
    crc = CRC_TABLE[(crc ^ buffer[index]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let value = n
    for (let k = 0; k < 8; k += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[n] = value >>> 0
  }
  return table
})()

function pngChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBuffer, data])
  const chunk = Buffer.alloc(8 + data.length + 4)
  chunk.writeUInt32BE(data.length, 0)
  typeBuffer.copy(chunk, 4)
  data.copy(chunk, 8)
  chunk.writeUInt32BE(crc32(body), 8 + data.length)
  return chunk
}

function encodePng(width, height, rgb, options = {}) {
  const channels = options.channels === 4 ? 4 : 3
  const stride = width * channels
  if (rgb.length < stride * height) throw new Error('PNG 像素缓冲长度不足')
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (stride + 1)
    raw[rowOffset] = 2
    for (let x = 0; x < stride; x += 1) {
      const current = rgb[y * stride + x]
      const previous = y > 0 ? rgb[(y - 1) * stride + x] : 0
      raw[rowOffset + 1 + x] = (current - previous) & 0xff
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = channels === 4 ? 6 : 2
  header[10] = 0
  header[11] = 0
  header[12] = 0
  const idat = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function backgroundPng(width, height) {
  const rgb = Buffer.alloc(width * height * 3)
  for (let index = 0; index < rgb.length; index += 3) {
    rgb[index] = PNG_BACKGROUND[0]
    rgb[index + 1] = PNG_BACKGROUND[1]
    rgb[index + 2] = PNG_BACKGROUND[2]
  }
  return encodePng(width, height, rgb)
}

function buildResultStl(data) {
  // 2D 图纸零件：直接按目标轮廓/孔生成平滑网格，避免高度场 mask 的轮廓边缘/孔壁阶梯。
  if (data.target && data.target.kind === '2d') {
    try {
      const clean = buildClean2dStl(data.target, data.stock)
      if (clean) return clean
    } catch (error) {
      // 三角化失败时退回高度场 STL，保证报告仍能生成。
    }
  }
  const stock = data.stock
  const grid = data.maskedGrid || data.fullGrid
  const stride = Math.max(1, Math.ceil(Math.max(grid.cols, grid.rows) / 130))
  const mesh = sampleDisplayMesh(grid, stock, stride)
  const bottomZ = -stock.z
  const vertex = (i, j) => ({ x: mesh.xs[i], y: mesh.ys[j], z: mesh.z[i + j * mesh.nx] })
  const bottomVertex = (i, j) => ({ x: mesh.xs[i], y: mesh.ys[j], z: bottomZ })
  let triangleCount = 0
  for (let j = 0; j + 1 < mesh.ny; j += 1) {
    for (let i = 0; i + 1 < mesh.nx; i += 1) {
      if (!meshCellValid(mesh, i, j)) continue
      triangleCount += 4
      if (!meshCellValid(mesh, i - 1, j)) triangleCount += 2
      if (!meshCellValid(mesh, i + 1, j)) triangleCount += 2
      if (!meshCellValid(mesh, i, j - 1)) triangleCount += 2
      if (!meshCellValid(mesh, i, j + 1)) triangleCount += 2
    }
  }
  const buffer = Buffer.alloc(84 + triangleCount * 50)
  buffer.write('Fabbox CNC result', 0, 'ascii')
  buffer.writeUInt32LE(triangleCount, 80)
  let offset = 84
  const writeTriangle = (a, b, c, outward) => {
    let normal = triangleNormal(a, b, c)
    if (normal.x * outward.x + normal.y * outward.y + normal.z * outward.z < 0) {
      const swapped = b
      b = c
      c = swapped
      normal = triangleNormal(a, b, c)
    }
    buffer.writeFloatLE(normal.x, offset)
    buffer.writeFloatLE(normal.y, offset + 4)
    buffer.writeFloatLE(normal.z, offset + 8)
    offset += 12
    for (const point of [a, b, c]) {
      buffer.writeFloatLE(point.x, offset)
      buffer.writeFloatLE(point.y, offset + 4)
      buffer.writeFloatLE(point.z, offset + 8)
      offset += 12
    }
    buffer.writeUInt16LE(0, offset)
    offset += 2
  }
  const up = { x: 0, y: 0, z: 1 }
  const down = { x: 0, y: 0, z: -1 }
  const west = { x: -1, y: 0, z: 0 }
  const east = { x: 1, y: 0, z: 0 }
  const south = { x: 0, y: -1, z: 0 }
  const north = { x: 0, y: 1, z: 0 }
  for (let j = 0; j + 1 < mesh.ny; j += 1) {
    for (let i = 0; i + 1 < mesh.nx; i += 1) {
      if (!meshCellValid(mesh, i, j)) continue
      const a = vertex(i, j)
      const b = vertex(i + 1, j)
      const c = vertex(i + 1, j + 1)
      const d = vertex(i, j + 1)
      writeTriangle(a, b, c, up)
      writeTriangle(a, c, d, up)
      const ba = bottomVertex(i, j)
      const bb = bottomVertex(i + 1, j)
      const bc = bottomVertex(i + 1, j + 1)
      const bd = bottomVertex(i, j + 1)
      writeTriangle(ba, bc, bb, down)
      writeTriangle(ba, bd, bc, down)
      if (!meshCellValid(mesh, i - 1, j)) {
        writeTriangle(vertex(i, j), bottomVertex(i, j + 1), vertex(i, j + 1), west)
        writeTriangle(vertex(i, j), bottomVertex(i, j), bottomVertex(i, j + 1), west)
      }
      if (!meshCellValid(mesh, i + 1, j)) {
        writeTriangle(vertex(i + 1, j), vertex(i + 1, j + 1), bottomVertex(i + 1, j + 1), east)
        writeTriangle(vertex(i + 1, j), bottomVertex(i + 1, j + 1), bottomVertex(i + 1, j), east)
      }
      if (!meshCellValid(mesh, i, j - 1)) {
        writeTriangle(vertex(i, j), vertex(i + 1, j), bottomVertex(i + 1, j), south)
        writeTriangle(vertex(i, j), bottomVertex(i + 1, j), bottomVertex(i, j), south)
      }
      if (!meshCellValid(mesh, i, j + 1)) {
        writeTriangle(vertex(i, j + 1), bottomVertex(i + 1, j + 1), vertex(i + 1, j + 1), north)
        writeTriangle(vertex(i, j + 1), bottomVertex(i, j + 1), bottomVertex(i + 1, j + 1), north)
      }
    }
  }
  return buffer
}

// ---------------- 报告图片 v2：零件域、几何工具与软件光栅化 ----------------

function pointInPolygonLoop(x, y, loop) {
  let inside = false
  for (let index = 0, previous = loop.length - 1; index < loop.length; previous = index, index += 1) {
    const a = loop[index]
    const b = loop[previous]
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}

function pointInLoops(x, y, loops) {
  for (const loop of loops) if (pointInPolygonLoop(x, y, loop)) return true
  return false
}

function loopSignedArea(loop) {
  let sum = 0
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index]
    const b = loop[(index + 1) % loop.length]
    sum += a[0] * b[1] - b[0] * a[1]
  }
  return sum / 2
}

function loopsBounds(loops) {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const loop of loops) {
    for (const point of loop) {
      if (point[0] < x0) x0 = point[0]
      if (point[0] > x1) x1 = point[0]
      if (point[1] < y0) y0 = point[1]
      if (point[1] > y1) y1 = point[1]
    }
  }
  if (!Number.isFinite(x0)) return { x0: 0, x1: 1, y0: 0, y1: 1 }
  return { x0, x1, y0, y1 }
}

/** 零件域：2D 图纸用外轮廓/内轮廓/孔/型腔，3D 或缺失时退回结果网格有效域。 */
function normalizePartDomain(data) {
  const target = data.target
  if (target && target.kind !== '3d') {
    const holes = (target.holes || [])
      .map((hole) => ({
        id: String(hole.id || ''),
        x: finite(hole.x),
        y: finite(hole.y),
        r: Math.max(0, finite(hole.r, finite(hole.diameter, 0) / 2)),
        depth: finite(hole.depth),
        through: hole.through !== false,
      }))
      .filter((hole) => hole.r > 1e-6)
    return {
      kind: 'drawing',
      outerLoops: normalizeLoops(target.outerLoops),
      innerLoops: normalizeLoops(target.innerLoops),
      pockets: (target.pockets || [])
        .map((pocket) => normalizeLoops([pocket && pocket.loop !== undefined ? pocket.loop : pocket])[0])
        .filter(Boolean),
      holes,
      faceTop: -Math.max(0, finite(target.faceDepth, 0)),
    }
  }
  return { kind: 'grid', outerLoops: [], innerLoops: [], pockets: [], holes: [], faceTop: 0 }
}

/** 扫描线填充零件域到细网格（比结果网格细 5 倍），用于像素级轮廓与边界细采样。 */
function buildDomainMask(domain, bounds, step) {
  const cols = Math.max(2, Math.ceil((bounds.x1 - bounds.x0) / step) + 1)
  const rows = Math.max(2, Math.ceil((bounds.y1 - bounds.y0) / step) + 1)
  const mask = new Uint8Array(cols * rows)
  const fillLoops = (loops, value) => {
    if (!loops.length) return
    const intersections = []
    for (let iy = 0; iy < rows; iy += 1) {
      const y = bounds.y0 + iy * step
      intersections.length = 0
      for (const loop of loops) {
        for (let index = 0; index < loop.length; index += 1) {
          const a = loop[index]
          const b = loop[(index + 1) % loop.length]
          if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
            intersections.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
          }
        }
      }
      if (intersections.length < 2) continue
      intersections.sort((left, right) => left - right)
      for (let index = 0; index + 1 < intersections.length; index += 2) {
        const from = clamp(Math.round((intersections[index] - bounds.x0) / step), 0, cols - 1)
        const to = clamp(Math.round((intersections[index + 1] - bounds.x0) / step), 0, cols - 1)
        if (to < from) continue
        const rowStart = iy * cols
        if (value === 0) mask.fill(0, rowStart + from, rowStart + to + 1)
        else mask.fill(1, rowStart + from, rowStart + to + 1)
      }
    }
  }
  fillLoops(domain.outerLoops, 1)
  fillLoops(domain.innerLoops, 0)
  for (const hole of domain.holes) {
    const ix0 = clamp(Math.floor((hole.x - hole.r - bounds.x0) / step), 0, cols - 1)
    const ix1 = clamp(Math.ceil((hole.x + hole.r - bounds.x0) / step), 0, cols - 1)
    const iy0 = clamp(Math.floor((hole.y - hole.r - bounds.y0) / step), 0, rows - 1)
    const iy1 = clamp(Math.ceil((hole.y + hole.r - bounds.y0) / step), 0, rows - 1)
    const radiusSq = hole.r * hole.r
    for (let iy = iy0; iy <= iy1; iy += 1) {
      const y = bounds.y0 + iy * step
      for (let ix = ix0; ix <= ix1; ix += 1) {
        const x = bounds.x0 + ix * step
        if ((x - hole.x) ** 2 + (y - hole.y) ** 2 <= radiusSq) mask[ix + iy * cols] = 0
      }
    }
  }
  return { mask, cols, rows, x0: bounds.x0, y0: bounds.y0, step }
}

function nearMaskBoundary(maskInfo, x, y, band) {
  if (!maskInfo) return false
  const probes = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]]
  for (const probe of probes) {
    if (!sampleMaskAt(maskInfo, x + probe[0] * band, y + probe[1] * band)) return true
  }
  return false
}

function sampleMaskAt(maskInfo, x, y) {
  if (!maskInfo) return false
  const ix = Math.round((x - maskInfo.x0) / maskInfo.step)
  const iy = Math.round((y - maskInfo.y0) / maskInfo.step)
  if (ix < 0 || iy < 0 || ix >= maskInfo.cols || iy >= maskInfo.rows) return false
  return maskInfo.mask[ix + iy * maskInfo.cols] === 1
}

function sampleScalarBilinear(values, grid, x, y) {
  if (!grid || x < grid.x0 || x > grid.x1 || y < grid.y0 || y > grid.y1) return NaN
  const fx = ((x - grid.x0) / Math.max(1e-9, grid.x1 - grid.x0)) * (grid.cols - 1)
  const fy = ((y - grid.y0) / Math.max(1e-9, grid.y1 - grid.y0)) * (grid.rows - 1)
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const x1 = Math.min(grid.cols - 1, x0 + 1)
  const y1 = Math.min(grid.rows - 1, y0 + 1)
  const tx = fx - x0
  const ty = fy - y0
  const v00 = values[x0 + y0 * grid.cols]
  const v10 = values[x1 + y0 * grid.cols]
  const v01 = values[x0 + y1 * grid.cols]
  const v11 = values[x1 + y1 * grid.cols]
  if (!Number.isFinite(v00) || !Number.isFinite(v10) || !Number.isFinite(v01) || !Number.isFinite(v11)) return NaN
  return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty
}

function sampleDisplayHeight(grid, stock, x, y) {
  const value = sampleGridBilinear(grid, x, y)
  return Number.isFinite(value) ? clampDisplayZ(value, stock) : NaN
}

function heightNormalAt(grid, stock, x, y) {
  const cell = gridCellSize(grid)
  const dx = Math.max(1e-4, cell.x * 0.75)
  const dy = Math.max(1e-4, cell.y * 0.75)
  const left = sampleDisplayHeight(grid, stock, x - dx, y)
  const right = sampleDisplayHeight(grid, stock, x + dx, y)
  const down = sampleDisplayHeight(grid, stock, x, y - dy)
  const up = sampleDisplayHeight(grid, stock, x, y + dy)
  if (!Number.isFinite(left) || !Number.isFinite(right) || !Number.isFinite(down) || !Number.isFinite(up)) {
    const center = sampleDisplayHeight(grid, stock, x, y)
    return Number.isFinite(center) ? { x: 0, y: 0, z: 1 } : null
  }
  const dzdx = (right - left) / (2 * dx)
  const dzdy = (up - down) / (2 * dy)
  const length = Math.hypot(dzdx, dzdy, 1)
  return { x: -dzdx / length, y: -dzdy / length, z: 1 / length }
}

function heightSurfaceColor(displayZ, stock) {
  const ratio = clamp(-displayZ / Math.max(0.001, stock.z), 0, 1)
  if (ratio < 0.5) return lerpColor([204, 213, 222], [162, 178, 194], ratio / 0.5)
  return lerpColor([162, 178, 194], [98, 120, 142], (ratio - 0.5) / 0.5)
}

const RENDER_LIGHT_A = (() => {
  const x = -0.52
  const y = -0.36
  const z = 0.78
  const length = Math.hypot(x, y, z)
  return { x: x / length, y: y / length, z: z / length }
})()

const RENDER_LIGHT_B = (() => {
  const x = 0.5
  const y = 0.4
  const z = 0.32
  const length = Math.hypot(x, y, z)
  return { x: x / length, y: y / length, z: z / length }
})()

const RENDER_VIEW = (() => {
  const length = Math.sqrt(3)
  return { x: 1 / length, y: 1 / length, z: 1 / length }
})()

const RENDER_GLYPHS = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  'm': ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  'X': GLYPHS.X,
  'Y': GLYPHS.Y,
  'Z': GLYPHS.Z,
}

function drawGlyphTextRgb(buffer, width, height, x, y, text, color, scale = 2) {
  let cursor = x
  for (const char of String(text)) {
    const glyph = RENDER_GLYPHS[char]
    if (!glyph) {
      cursor += 4 * scale
      continue
    }
    for (let row = 0; row < glyph.length; row += 1) {
      for (let column = 0; column < glyph[row].length; column += 1) {
        if (glyph[row][column] !== '1') continue
        for (let dy = 0; dy < scale; dy += 1) {
          for (let dx = 0; dx < scale; dx += 1) {
            drawPixelRgb(buffer, width, height, cursor + column * scale + dx, y + row * scale + dy, color)
          }
        }
      }
    }
    cursor += (glyph[0].length + 1) * scale
  }
}

/** 屏幕空间扫描线填充多边形（偶奇规则，非凸多边形可用），用于地面投影阴影。 */
function fillScreenPolygon(pixels, width, height, points, color, alpha) {
  if (!points.length) return
  let minY = Infinity
  let maxY = -Infinity
  for (const point of points) {
    if (point.y < minY) minY = point.y
    if (point.y > maxY) maxY = point.y
  }
  const fromY = Math.max(0, Math.floor(minY))
  const toY = Math.min(height - 1, Math.ceil(maxY))
  const intersections = []
  for (let py = fromY; py <= toY; py += 1) {
    const fy = py + 0.5
    intersections.length = 0
    for (let index = 0; index < points.length; index += 1) {
      const a = points[index]
      const b = points[(index + 1) % points.length]
      if ((a.y <= fy && b.y > fy) || (b.y <= fy && a.y > fy)) {
        intersections.push(a.x + ((fy - a.y) / (b.y - a.y)) * (b.x - a.x))
      }
    }
    if (intersections.length < 2) continue
    intersections.sort((left, right) => left - right)
    for (let index = 0; index + 1 < intersections.length; index += 2) {
      const fromX = Math.max(0, Math.floor(intersections[index]))
      const toX = Math.min(width - 1, Math.ceil(intersections[index + 1]))
      for (let px = fromX; px <= toX; px += 1) {
        const offset = (py * width + px) * 3
        pixels[offset] = Math.round(pixels[offset] * (1 - alpha) + color[0] * alpha)
        pixels[offset + 1] = Math.round(pixels[offset + 1] * (1 - alpha) + color[1] * alpha)
        pixels[offset + 2] = Math.round(pixels[offset + 2] * (1 - alpha) + color[2] * alpha)
      }
    }
  }
}

/**
 *  marching squares 提取二值 mask 等值线，返回折线数组（可用于结果切除轮廓与 3D 边界）。
 */
function extractMaskContours(present, cols, rows, xAt, yAt) {
  const segments = []
  const edgePoint = (ax, ay, bx, by) => ({ x: (ax + bx) / 2, y: (ay + by) / 2 })
  for (let iy = 0; iy + 1 < rows; iy += 1) {
    for (let ix = 0; ix + 1 < cols; ix += 1) {
      const s0 = present(ix, iy) ? 1 : 0
      const s1 = present(ix + 1, iy) ? 1 : 0
      const s2 = present(ix + 1, iy + 1) ? 1 : 0
      const s3 = present(ix, iy + 1) ? 1 : 0
      const code = s0 | (s1 << 1) | (s2 << 2) | (s3 << 3)
      if (code === 0 || code === 15) continue
      const x0 = xAt(ix)
      const x1 = xAt(ix + 1)
      const y0 = yAt(iy)
      const y1 = yAt(iy + 1)
      const bottom = edgePoint(x0, y0, x1, y0)
      const right = edgePoint(x1, y0, x1, y1)
      const top = edgePoint(x0, y1, x1, y1)
      const left = edgePoint(x0, y0, x0, y1)
      const push = (a, b) => segments.push([a, b])
      if (code === 1 || code === 14) push(left, bottom)
      else if (code === 2 || code === 13) push(bottom, right)
      else if (code === 3 || code === 12) push(left, right)
      else if (code === 4 || code === 11) push(right, top)
      else if (code === 6 || code === 9) push(bottom, top)
      else if (code === 7 || code === 8) push(left, top)
      else if (code === 5) { push(left, bottom); push(right, top) }
      else if (code === 10) { push(bottom, right); push(left, top) }
    }
  }
  if (!segments.length) return []
  const keyOf = (point) => Math.round(point.x * 1e5) / 1e5 + '|' + Math.round(point.y * 1e5) / 1e5
  const byKey = new Map()
  for (const segment of segments) {
    for (const point of segment) {
      const key = keyOf(point)
      if (!byKey.has(key)) byKey.set(key, point)
    }
  }
  const used = new Uint8Array(segments.length)
  const neighbors = new Map()
  segments.forEach((segment, index) => {
    for (const point of segment) {
      const key = keyOf(point)
      const list = neighbors.get(key) || []
      list.push(index)
      neighbors.set(key, list)
    }
  })
  const contours = []
  for (let index = 0; index < segments.length; index += 1) {
    if (used[index]) continue
    used[index] = 1
    const points = [segments[index][0], segments[index][1]]
    let headKey = keyOf(segments[index][1])
    let guard = 0
    while (guard < segments.length + 4) {
      guard += 1
      const candidates = (neighbors.get(headKey) || []).filter((candidate) => !used[candidate])
      if (!candidates.length) break
      const next = candidates[0]
      used[next] = 1
      const segment = segments[next]
      const nextPoint = keyOf(segment[0]) === headKey ? segment[1] : segment[0]
      points.push(nextPoint)
      headKey = keyOf(nextPoint)
    }
    if (points.length >= 3) contours.push(points)
  }
  return contours
}

/**
 * 高度场等值线按格心连线会带 1–3 格阶梯；对比图里只用于显示切割边界，
 * 用滑动平均去掉阶梯，同时保留轮廓与孔位的大体尺寸（不参与 compare 数值）。
 */
function smoothResultContour(points, cellSize) {
  if (!Array.isArray(points) || points.length < 7) return points
  const first = points[0]
  const last = points[points.length - 1]
  const closed = Math.hypot(first.x - last.x, first.y - last.y) <= Math.max(cellSize * 2.5, 1e-3)
  let source = closed ? points.slice(0, -1) : points.slice()
  const window = 5
  const half = Math.floor(window / 2)
  for (let pass = 0; pass < 2; pass += 1) {
    const smoothed = source.map((point, index) => {
      let sumX = 0
      let sumY = 0
      let weight = 0
      for (let offset = -half; offset <= half; offset += 1) {
        let target = index + offset
        if (closed) target = (target + source.length) % source.length
        else if (target < 0 || target >= source.length) continue
        const neighbor = source[target]
        const factor = half + 1 - Math.abs(offset)
        sumX += neighbor.x * factor
        sumY += neighbor.y * factor
        weight += factor
      }
      return { x: sumX / weight, y: sumY / weight }
    })
    source = smoothed
  }
  if (closed) source.push({ x: source[0].x, y: source[0].y })
  return source
}

/** 结果零件域（2D 图纸多边形或 3D 有效格）等值线，用于 2D 对比图与 3D 边界。 */
function resultCutContours(data, domain, threshold) {
  const grid = data.fullGrid
  const cellSize = Math.min(
    (grid.x1 - grid.x0) / Math.max(1, grid.cols - 1),
    (grid.y1 - grid.y0) / Math.max(1, grid.rows - 1),
  )
  return extractMaskContours(
    (ix, iy) => {
      const value = grid.values[ix + iy * grid.cols]
      return Number.isFinite(value) && value <= threshold
    },
    grid.cols,
    grid.rows,
    (ix) => grid.x0 + (ix / Math.max(1, grid.cols - 1)) * (grid.x1 - grid.x0),
    (iy) => grid.y0 + (iy / Math.max(1, grid.rows - 1)) * (grid.y1 - grid.y0),
  ).map((contour) => smoothResultContour(contour, cellSize))
}

/**
 * 成型件 3D 等轴测图：1600×1120、2x 超采样，纯 Node 软件光栅化。
 * 2D 图纸按外轮廓多边形做零件域（细网格 mask），外缘与孔壁按真实多边形挤出光滑侧壁；
 * 顶面用双线性高度 + 顶点法线 Gouraud 着色，边缘靠超采样抗锯齿。
 */
function renderPartPng(data) {
  const outWidth = 1600
  const outHeight = 1120
  const supersample = 2
  const width = outWidth * supersample
  const height = outHeight * supersample
  const stock = data.stock
  const grid = data.fullGrid
  const domain = normalizePartDomain(data)
  const cell = gridCellSize(grid)
  const cols = grid.cols
  const rows = grid.rows
  const bounds = domain.kind === 'drawing' && domain.outerLoops.length
    ? loopsBounds(domain.outerLoops)
    : { x0: -stock.x / 2, x1: stock.x / 2, y0: -stock.y / 2, y1: stock.y / 2 }
  const padX = Math.max(0.2, (bounds.x1 - bounds.x0) * 0.08)
  const padY = Math.max(0.2, (bounds.y1 - bounds.y0) * 0.08)
  const frame = { x0: bounds.x0 - padX, x1: bounds.x1 + padX, y0: bounds.y0 - padY, y1: bounds.y1 + padY }
  const maskInfo = domain.kind === 'drawing' ? buildDomainMask(domain, frame, Math.min(cell.x, cell.y) / 5) : null
  const cos30 = Math.cos(Math.PI / 6)
  const sin30 = 0.5
  const rawPoints = []
  for (const x of [frame.x0, frame.x1]) {
    for (const y of [frame.y0, frame.y1]) {
      for (const z of [0, -stock.z]) rawPoints.push({ x: (x - y) * cos30, y: (x + y) * sin30 - z })
    }
  }
  const fit = makeFit(rawPoints, { x: 0, y: 0, w: width, h: height }, 64 * supersample)
  const scale = fit.scale
  const project = (x, y, z) => fit({ x: (x - y) * cos30, y: (x + y) * sin30 - z })

  const pixels = new Uint8Array(width * height * 3)
  for (let py = 0; py < height; py += 1) {
    const color = lerpColor([250, 252, 254], [234, 239, 246], py / Math.max(1, height - 1))
    for (let px = 0; px < width; px += 1) {
      const offset = (py * width + px) * 3
      pixels[offset] = color[0]
      pixels[offset + 1] = color[1]
      pixels[offset + 2] = color[2]
    }
  }
  const depthBuffer = new Float32Array(width * height)
  depthBuffer.fill(-Infinity)
  if (domain.kind === 'drawing') {
    const shadowPoints = []
    for (const loop of domain.outerLoops) {
      for (const point of loop) shadowPoints.push(project(point[0], point[1], -stock.z - 0.5))
    }
    fillScreenPolygon(pixels, width, height, shadowPoints, [202, 211, 222], 0.55)
  }

  const drawTriangle = (
    ax, ay, ad, anx, any, anz, ar, ag, ab,
    bx, by, bd, bnx, bny, bnz, br, bg, bb,
    cx, cy, cd, cnx, cny, cnz, cr, cg, cb,
  ) => {
    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx)))
    const maxX = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)))
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cy)))
    const maxY = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)))
    if (minX > maxX || minY > maxY) return
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 1e-9) return
    const inverse = 1 / area
    for (let py = minY; py <= maxY; py += 1) {
      const fy = py + 0.5
      for (let px = minX; px <= maxX; px += 1) {
        const fx = px + 0.5
        const w0 = ((bx - fx) * (cy - fy) - (cx - fx) * (by - fy)) * inverse
        if (w0 < -1e-5) continue
        const w1 = ((cx - fx) * (ay - fy) - (ax - fx) * (cy - fy)) * inverse
        if (w1 < -1e-5) continue
        const w2 = 1 - w0 - w1
        if (w2 < -1e-5) continue
        const depth = w0 * ad + w1 * bd + w2 * cd
        const index = px + py * width
        if (depth <= depthBuffer[index]) continue
        let nx = w0 * anx + w1 * bnx + w2 * cnx
        let ny = w0 * any + w1 * bny + w2 * cny
        let nz = w0 * anz + w1 * bnz + w2 * cnz
        if (nx * RENDER_VIEW.x + ny * RENDER_VIEW.y + nz * RENDER_VIEW.z < 0) {
          nx = -nx
          ny = -ny
          nz = -nz
        }
        const length = Math.hypot(nx, ny, nz) || 1
        nx /= length
        ny /= length
        nz /= length
        let diffuse = nx * RENDER_LIGHT_A.x + ny * RENDER_LIGHT_A.y + nz * RENDER_LIGHT_A.z
        if (diffuse < 0) diffuse = 0
        let fillLight = nx * RENDER_LIGHT_B.x + ny * RENDER_LIGHT_B.y + nz * RENDER_LIGHT_B.z
        if (fillLight < 0) fillLight = 0
        const shade = 0.42 + 0.52 * diffuse + 0.13 * fillLight
        const red = (w0 * ar + w1 * br + w2 * cr) * shade
        const green = (w0 * ag + w1 * bg + w2 * cg) * shade
        const blue = (w0 * ab + w1 * bb + w2 * cb) * shade
        depthBuffer[index] = depth
        const offset = index * 3
        pixels[offset] = red > 255 ? 255 : red
        pixels[offset + 1] = green > 255 ? 255 : green
        pixels[offset + 2] = blue > 255 ? 255 : blue
      }
    }
  }

  const nodeCount = cols * rows
  const nodeHeight = new Float32Array(nodeCount)
  const nodeInside = new Uint8Array(nodeCount)
  const nodeSX = new Float64Array(nodeCount)
  const nodeSY = new Float64Array(nodeCount)
  const nodeDepth = new Float64Array(nodeCount)
  const nodeNX = new Float32Array(nodeCount)
  const nodeNY = new Float32Array(nodeCount)
  const nodeNZ = new Float32Array(nodeCount)
  const nodeR = new Uint8Array(nodeCount)
  const nodeG = new Uint8Array(nodeCount)
  const nodeB = new Uint8Array(nodeCount)
  const boundaryBand = Math.max(0.6, Math.max(cell.x, cell.y) * 14)
  const stepX = (grid.x1 - grid.x0) / Math.max(1, cols - 1)
  const stepY = (grid.y1 - grid.y0) / Math.max(1, rows - 1)
  const nodeXAt = (ix) => grid.x0 + ix * stepX
  const nodeYAt = (iy) => grid.y0 + iy * stepY
  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const index = ix + iy * cols
      const value = grid.values[index]
      if (!Number.isFinite(value)) continue
      nodeHeight[index] = clampDisplayZ(value, stock)
      if (maskInfo) {
        const worldX = nodeXAt(ix)
        const worldY = nodeYAt(iy)
        if (!sampleMaskAt(maskInfo, worldX, worldY)) continue
        if (nearMaskBoundary(maskInfo, worldX, worldY, boundaryBand)) nodeHeight[index] = domain.faceTop
      }
      nodeInside[index] = 1
    }
  }
  for (let iy = 0; iy < rows; iy += 1) {
    const worldY = nodeYAt(iy)
    for (let ix = 0; ix < cols; ix += 1) {
      const index = ix + iy * cols
      if (!nodeInside[index]) continue
      const worldX = nodeXAt(ix)
      const z = nodeHeight[index]
      const mapped = project(worldX, worldY, z)
      nodeSX[index] = mapped.x
      nodeSY[index] = mapped.y
      nodeDepth[index] = worldX + worldY + z
      const left = ix > 0 ? nodeHeight[index - 1] : NaN
      const right = ix + 1 < cols ? nodeHeight[index + 1] : NaN
      const down = iy > 0 ? nodeHeight[index - cols] : NaN
      const up = iy + 1 < rows ? nodeHeight[index + cols] : NaN
      let dzdx = 0
      let dzdy = 0
      if (Number.isFinite(left) && Number.isFinite(right)) dzdx = (right - left) / (2 * stepX)
      else if (Number.isFinite(right)) dzdx = (right - z) / stepX
      else if (Number.isFinite(left)) dzdx = (z - left) / stepX
      if (Number.isFinite(down) && Number.isFinite(up)) dzdy = (up - down) / (2 * stepY)
      else if (Number.isFinite(up)) dzdy = (up - z) / stepY
      else if (Number.isFinite(down)) dzdy = (z - down) / stepY
      const normalLength = Math.hypot(dzdx, dzdy, 1)
      nodeNX[index] = -dzdx / normalLength
      nodeNY[index] = -dzdy / normalLength
      nodeNZ[index] = 1 / normalLength
      const color = heightSurfaceColor(z, stock)
      nodeR[index] = color[0]
      nodeG[index] = color[1]
      nodeB[index] = color[2]
    }
  }

  const medianOf = (list) => {
    if (!list.length) return 0
    const sorted = [...list].sort((left, right) => left - right)
    return sorted[Math.floor(sorted.length / 2)]
  }
  const subdivide = 5
  const boundaryVertex = (x, y) => {
    let z = sampleDisplayHeight(grid, stock, x, y)
    if (maskInfo) {
      if (!sampleMaskAt(maskInfo, x, y)) return null
      z = domain.faceTop
    }
    if (!Number.isFinite(z)) return null
    const mapped = project(x, y, z)
    const normal = heightNormalAt(grid, stock, x, y)
    if (!normal) return null
    const color = heightSurfaceColor(z, stock)
    return {
      sx: mapped.x,
      sy: mapped.y,
      depth: x + y + z,
      nx: normal.x,
      ny: normal.y,
      nz: normal.z,
      r: color[0],
      g: color[1],
      b: color[2],
    }
  }
  const emitVertexTriangles = (v0, v1, v2, v3) => {
    drawTriangle(v0.sx, v0.sy, v0.depth, v0.nx, v0.ny, v0.nz, v0.r, v0.g, v0.b, v1.sx, v1.sy, v1.depth, v1.nx, v1.ny, v1.nz, v1.r, v1.g, v1.b, v2.sx, v2.sy, v2.depth, v2.nx, v2.ny, v2.nz, v2.r, v2.g, v2.b)
    drawTriangle(v0.sx, v0.sy, v0.depth, v0.nx, v0.ny, v0.nz, v0.r, v0.g, v0.b, v2.sx, v2.sy, v2.depth, v2.nx, v2.ny, v2.nz, v2.r, v2.g, v2.b, v3.sx, v3.sy, v3.depth, v3.nx, v3.ny, v3.nz, v3.r, v3.g, v3.b)
  }
  for (let iy = 0; iy + 1 < rows; iy += 1) {
    const worldY = nodeYAt(iy)
    for (let ix = 0; ix + 1 < cols; ix += 1) {
      const i00 = ix + iy * cols
      const i10 = i00 + 1
      const i01 = i00 + cols
      const i11 = i01 + 1
      const insideCount = nodeInside[i00] + nodeInside[i10] + nodeInside[i01] + nodeInside[i11]
      if (insideCount === 0) continue
      if (insideCount === 4) {
        drawTriangle(
          nodeSX[i00], nodeSY[i00], nodeDepth[i00], nodeNX[i00], nodeNY[i00], nodeNZ[i00], nodeR[i00], nodeG[i00], nodeB[i00],
          nodeSX[i10], nodeSY[i10], nodeDepth[i10], nodeNX[i10], nodeNY[i10], nodeNZ[i10], nodeR[i10], nodeG[i10], nodeB[i10],
          nodeSX[i11], nodeSY[i11], nodeDepth[i11], nodeNX[i11], nodeNY[i11], nodeNZ[i11], nodeR[i11], nodeG[i11], nodeB[i11],
        )
        drawTriangle(
          nodeSX[i00], nodeSY[i00], nodeDepth[i00], nodeNX[i00], nodeNY[i00], nodeNZ[i00], nodeR[i00], nodeG[i00], nodeB[i00],
          nodeSX[i11], nodeSY[i11], nodeDepth[i11], nodeNX[i11], nodeNY[i11], nodeNZ[i11], nodeR[i11], nodeG[i11], nodeB[i11],
          nodeSX[i01], nodeSY[i01], nodeDepth[i01], nodeNX[i01], nodeNY[i01], nodeNZ[i01], nodeR[i01], nodeG[i01], nodeB[i01],
        )
        continue
      }
      const worldX = nodeXAt(ix)
      const samples = []
      for (let a = 0; a <= subdivide; a += 1) {
        const row = []
        const sampleX = worldX + (cell.x * a) / subdivide
        for (let b = 0; b <= subdivide; b += 1) {
          const sampleY = worldY + (cell.y * b) / subdivide
          row.push(boundaryVertex(sampleX, sampleY))
        }
        samples.push(row)
      }
      for (let a = 0; a < subdivide; a += 1) {
        for (let b = 0; b < subdivide; b += 1) {
          const v00 = samples[a][b]
          const v10 = samples[a + 1][b]
          const v11 = samples[a + 1][b + 1]
          const v01 = samples[a][b + 1]
          if (!v00 || !v10 || !v11 || !v01) continue
          emitVertexTriangles(v00, v10, v11, v01)
        }
      }
    }
  }

  const wallColor = [150, 163, 176]
  const darkWallColor = [126, 140, 155]
  const bottomZ = -stock.z
  const pushWall = (x0, y0, z0, nx0, ny0, x1, y1, z1, nx1, ny1, wallBottom, color) => {
    const topA = project(x0, y0, z0)
    const topB = project(x1, y1, z1)
    const lowerA = project(x0, y0, wallBottom)
    const lowerB = project(x1, y1, wallBottom)
    const tangentX = topB.x - topA.x
    const tangentY = topB.y - topA.y
    const tangentLength = Math.hypot(tangentX, tangentY) || 1
    const expand = 1.4
    const offsetX = (tangentX / tangentLength) * expand
    const offsetY = (tangentY / tangentLength) * expand
    topA.x -= offsetX
    topA.y -= offsetY - 0.8
    topB.x += offsetX
    topB.y += offsetY - 0.8
    lowerA.x -= offsetX
    lowerA.y -= offsetY
    lowerB.x += offsetX
    lowerB.y += offsetY
    const centerX = (topA.x + topB.x + lowerA.x + lowerB.x) / 4
    const centerY = (topA.y + topB.y + lowerA.y + lowerB.y) / 4
    const inflate = 0.9
    for (const point of [topA, topB, lowerA, lowerB]) {
      const dx = point.x - centerX
      const dy = point.y - centerY
      const length = Math.hypot(dx, dy)
      if (length < 1e-6) continue
      point.x += (dx / length) * inflate
      point.y += (dy / length) * inflate
    }
    const depthBoost = 0.06
    drawTriangle(
      topA.x, topA.y, x0 + y0 + z0 + depthBoost, nx0, ny0, 0, color[0], color[1], color[2],
      topB.x, topB.y, x1 + y1 + z1 + depthBoost, nx1, ny1, 0, color[0], color[1], color[2],
      lowerB.x, lowerB.y, x1 + y1 + wallBottom + depthBoost, nx1, ny1, 0, color[0], color[1], color[2],
    )
    drawTriangle(
      topA.x, topA.y, x0 + y0 + z0 + depthBoost, nx0, ny0, 0, color[0], color[1], color[2],
      lowerB.x, lowerB.y, x1 + y1 + wallBottom + depthBoost, nx1, ny1, 0, color[0], color[1], color[2],
      lowerA.x, lowerA.y, x0 + y0 + wallBottom + depthBoost, nx0, ny0, 0, color[0], color[1], color[2],
    )
  }
  const insideAt = (x, y) => {
    if (maskInfo) return sampleMaskAt(maskInfo, x, y)
    const value = sampleGridBilinear(grid, x, y)
    return Number.isFinite(value)
  }
  const wallHeightAt = (x, y) => {
    const z = sampleDisplayHeight(grid, stock, x, y)
    return Number.isFinite(z) ? z : domain.faceTop
  }
  if (domain.kind === 'drawing') {
    for (const loop of domain.outerLoops) {
      const ccw = loopSignedArea(loop) >= 0
      const count = loop.length
      const segmentNormals = []
      for (let index = 0; index < count; index += 1) {
        const a = loop[index]
        const b = loop[(index + 1) % count]
        const dhx = b[0] - a[0]
        const dhy = b[1] - a[1]
        const segmentLength = Math.hypot(dhx, dhy)
        if (segmentLength < 1e-9) {
          segmentNormals.push({ x: 0, y: 0 })
          continue
        }
        let normalX = dhy / segmentLength
        let normalY = -dhx / segmentLength
        if (!ccw) {
          normalX = -normalX
          normalY = -normalY
        }
        segmentNormals.push({ x: normalX, y: normalY })
      }
      const vertexNormals = []
      const vertexHeights = []
      for (let index = 0; index < count; index += 1) {
        const previous = segmentNormals[(index - 1 + count) % count]
        const next = segmentNormals[index]
        const normalX = previous.x + next.x
        const normalY = previous.y + next.y
        const normalLength = Math.hypot(normalX, normalY) || 1
        const vertexNormal = { x: normalX / normalLength, y: normalY / normalLength }
        vertexNormals.push(vertexNormal)
        vertexHeights.push(domain.faceTop)
      }
      for (let index = 0; index < count; index += 1) {
        const a = loop[index]
        const b = loop[(index + 1) % count]
        if (segmentNormals[index].x === 0 && segmentNormals[index].y === 0) continue
        const normalA = vertexNormals[index]
        const normalB = vertexNormals[(index + 1) % count]
        pushWall(a[0], a[1], vertexHeights[index], normalA.x, normalA.y, b[0], b[1], vertexHeights[(index + 1) % count], normalB.x, normalB.y, bottomZ, wallColor)
      }
    }
    const ringSegments = (radius) => clamp(Math.ceil((Math.PI * 2 * radius) / Math.max(1e-4, Math.min(cell.x, cell.y) * 0.5)), 48, 192)
    for (const hole of domain.holes) {
      const rimZ = domain.faceTop
      const centerZ = sampleDisplayHeight(grid, stock, hole.x, hole.y)
      const floorZ = clamp(Number.isFinite(centerZ) ? centerZ : bottomZ, bottomZ, rimZ)
      const segments = ringSegments(hole.r)
      for (let index = 0; index < segments; index += 1) {
        const angleA = (index / segments) * Math.PI * 2
        const angleB = ((index + 1) / segments) * Math.PI * 2
        const ax = hole.x + Math.cos(angleA) * hole.r
        const ay = hole.y + Math.sin(angleA) * hole.r
        const bx = hole.x + Math.cos(angleB) * hole.r
        const by = hole.y + Math.sin(angleB) * hole.r
        const normalX = -Math.cos((angleA + angleB) / 2)
        const normalY = -Math.sin((angleA + angleB) / 2)
        pushWall(ax, ay, rimZ, normalX, normalY, bx, by, rimZ, normalX, normalY, floorZ, darkWallColor)
      }
      const floorColor = [92, 108, 124]
      for (let index = 0; index < segments; index += 1) {
        const angleA = (index / segments) * Math.PI * 2
        const angleB = ((index + 1) / segments) * Math.PI * 2
        const ax = hole.x + Math.cos(angleA) * hole.r
        const ay = hole.y + Math.sin(angleA) * hole.r
        const bx = hole.x + Math.cos(angleB) * hole.r
        const by = hole.y + Math.sin(angleB) * hole.r
        const center = project(hole.x, hole.y, floorZ)
        const pa = project(ax, ay, floorZ)
        const pb = project(bx, by, floorZ)
        drawTriangle(
          center.x, center.y, hole.x + hole.y + floorZ, 0, 0, 1, floorColor[0], floorColor[1], floorColor[2],
          pa.x, pa.y, ax + ay + floorZ, 0, 0, 1, floorColor[0], floorColor[1], floorColor[2],
          pb.x, pb.y, bx + by + floorZ, 0, 0, 1, floorColor[0], floorColor[1], floorColor[2],
        )
      }
    }
    for (const loop of domain.innerLoops) {
      const ccw = loopSignedArea(loop) >= 0
      let sumX = 0
      let sumY = 0
      for (const point of loop) {
        sumX += point[0]
        sumY += point[1]
      }
      const centerX = sumX / loop.length
      const centerY = sumY / loop.length
      const centerZ = sampleDisplayHeight(grid, stock, centerX, centerY)
      const floorZ = clamp(Number.isFinite(centerZ) ? centerZ : bottomZ, bottomZ, domain.faceTop)
      for (let index = 0; index < loop.length; index += 1) {
        const a = loop[index]
        const b = loop[(index + 1) % loop.length]
        const dhx = b[0] - a[0]
        const dhy = b[1] - a[1]
        const segmentLength = Math.hypot(dhx, dhy)
        if (segmentLength < 1e-9) continue
        let normalX = -dhy / segmentLength
        let normalY = dhx / segmentLength
        if (!ccw) {
          normalX = -normalX
          normalY = -normalY
        }
        pushWall(a[0], a[1], domain.faceTop, normalX, normalY, b[0], b[1], domain.faceTop, normalX, normalY, floorZ, darkWallColor)
      }
    }
  } else {
    const contours = extractMaskContours(
      (ix, iy) => nodeInside[ix + iy * cols] === 1,
      cols,
      rows,
      (ix) => grid.x0 + (ix / Math.max(1, cols - 1)) * (grid.x1 - grid.x0),
      (iy) => grid.y0 + (iy / Math.max(1, rows - 1)) * (grid.y1 - grid.y0),
    )
    for (const contour of contours) {
      for (let index = 0; index < contour.length; index += 1) {
        const a = contour[index]
        const b = contour[(index + 1) % contour.length]
        const dhx = b.x - a.x
        const dhy = b.y - a.y
        const segmentLength = Math.hypot(dhx, dhy)
        if (segmentLength < 1e-9) continue
        let normalX = dhy / segmentLength
        let normalY = -dhx / segmentLength
        const midX = (a.x + b.x) / 2
        const midY = (a.y + b.y) / 2
        const probe = Math.max(cell.x, cell.y) * 2
        if (insideAt(midX + normalX * probe, midY + normalY * probe)) {
          normalX = -normalX
          normalY = -normalY
        }
        pushWall(a.x, a.y, wallHeightAt(a.x, a.y), normalX, normalY, b.x, b.y, wallHeightAt(b.x, b.y), normalX, normalY, bottomZ, wallColor)
      }
    }
  }

  const output = Buffer.alloc(outWidth * outHeight * 3)
  for (let oy = 0; oy < outHeight; oy += 1) {
    for (let ox = 0; ox < outWidth; ox += 1) {
      let red = 0
      let green = 0
      let blue = 0
      for (let dy = 0; dy < supersample; dy += 1) {
        for (let dx = 0; dx < supersample; dx += 1) {
          const source = ((oy * supersample + dy) * width + (ox * supersample + dx)) * 3
          red += pixels[source]
          green += pixels[source + 1]
          blue += pixels[source + 2]
        }
      }
      const samples = supersample * supersample
      const target = (oy * outWidth + ox) * 3
      output[target] = Math.round(red / samples)
      output[target + 1] = Math.round(green / samples)
      output[target + 2] = Math.round(blue / samples)
    }
  }
  const projectToImage = (x, y, z) => {
    const mapped = project(x, y, z)
    return { x: mapped.x / supersample, y: mapped.y / supersample }
  }
  const axisLength = Math.max(frame.x1 - frame.x0, frame.y1 - frame.y0) * 0.26
  const origin = projectToImage(0, 0, 0)
  const axisX = projectToImage(axisLength, 0, 0)
  const axisY = projectToImage(0, axisLength, 0)
  const axisZ = projectToImage(0, 0, axisLength)
  drawLineRgb(output, outWidth, outHeight, origin.x, origin.y, axisX.x, axisX.y, AXIS_RGB.x, 2)
  drawLineRgb(output, outWidth, outHeight, origin.x, origin.y, axisY.x, axisY.y, AXIS_RGB.y, 2)
  drawLineRgb(output, outWidth, outHeight, origin.x, origin.y, axisZ.x, axisZ.y, AXIS_RGB.z, 2)
  drawGlyphTextRgb(output, outWidth, outHeight, axisX.x + 6, axisX.y - 4, 'X', AXIS_RGB.x, 2)
  drawGlyphTextRgb(output, outWidth, outHeight, axisY.x + 6, axisY.y - 4, 'Y', AXIS_RGB.y, 2)
  drawGlyphTextRgb(output, outWidth, outHeight, axisZ.x + 6, axisZ.y - 4, 'Z', AXIS_RGB.z, 2)
  const pixelsPerMm = scale / supersample
  let barMm = 1
  for (const candidate of [1, 2, 5, 10, 20, 50]) if (candidate * pixelsPerMm <= 210) barMm = candidate
  const barPixels = barMm * pixelsPerMm
  const barX = outWidth - barPixels - 48
  const barY = outHeight - 44
  drawLineRgb(output, outWidth, outHeight, barX, barY, barX + barPixels, barY, AXIS_RGB.ink, 2)
  drawLineRgb(output, outWidth, outHeight, barX, barY - 6, barX, barY + 6, AXIS_RGB.ink, 2)
  drawLineRgb(output, outWidth, outHeight, barX + barPixels, barY - 6, barX + barPixels, barY + 6, AXIS_RGB.ink, 2)
  drawGlyphTextRgb(output, outWidth, outHeight, barX + barPixels / 2 - 18, barY - 20, barMm + ' mm', AXIS_RGB.ink, 2)
  return encodePng(outWidth, outHeight, output)
}

/** 偏差贴图：把带外残料/过切按结果网格双线性采样成半透明 RGBA PNG，供 2D 对比图裁剪嵌入。 */
function buildDeviationOverlayPng(data) {
  const field = data.field
  const domain = normalizePartDomain(data)
  const compare = data.compare
  if (!field || !field.available || domain.kind !== 'drawing' || !domain.outerLoops.length) return null
  const bounds = loopsBounds(domain.outerLoops)
  const padding = Math.max(0.15, (bounds.x1 - bounds.x0) * 0.02)
  const box = { x0: bounds.x0 - padding, x1: bounds.x1 + padding, y0: bounds.y0 - padding, y1: bounds.y1 + padding }
  const spanX = box.x1 - box.x0
  const spanY = box.y1 - box.y0
  const maxDimension = 720
  const pixelScale = maxDimension / Math.max(spanX, spanY)
  const width = Math.max(8, Math.round(spanX * pixelScale))
  const height = Math.max(8, Math.round(spanY * pixelScale))
  const maskInfo = buildDomainMask(domain, box, Math.min(spanX, spanY) / 900)
  const boundaryValues = new Float32Array(field.boundary.length)
  for (let index = 0; index < field.boundary.length; index += 1) boundaryValues[index] = field.boundary[index] ? 1 : 0
  const tolerance = finite(compare.tolerance, 0.3)
  const rgba = Buffer.alloc(width * height * 4)
  const stepX = spanX / width
  const stepY = spanY / height
  for (let py = 0; py < height; py += 1) {
    const y = box.y1 - (py + 0.5) * stepY
    for (let px = 0; px < width; px += 1) {
      const x = box.x0 + (px + 0.5) * stepX
      if (!sampleMaskAt(maskInfo, x, y)) continue
      const diff = sampleScalarBilinear(field.diff, field.grid, x, y)
      if (!Number.isFinite(diff)) continue
      if (sampleScalarBilinear(boundaryValues, field.grid, x, y) > 0.5) continue
      const absolute = Math.abs(diff)
      if (absolute <= tolerance) continue
      const strength = clamp((absolute - tolerance) / Math.max(0.25, tolerance * 3), 0, 1)
      const alpha = Math.round(64 + 150 * strength)
      const offset = (py * width + px) * 4
      if (diff > 0) {
        rgba[offset] = 201
        rgba[offset + 1] = 59
        rgba[offset + 2] = 47
      } else {
        rgba[offset] = 47
        rgba[offset + 1] = 111
        rgba[offset + 2] = 237
      }
      rgba[offset + 3] = alpha
    }
  }
  return { buffer: encodePng(width, height, rgba, { channels: 4 }), width, height, box }
}

/** 把点列画成 Catmull-Rom 三次贝塞尔曲线，避免 0.02–0.1 mm 级折线在放大时露锯齿。 */
function smoothLoopsToPath(loops, mapPoint) {
  let path = ''
  for (const loop of loops) {
    const points = loop.map((point) => mapPoint(point[0], point[1]))
    if (points.length < 3) continue
    const count = points.length
    path += 'M' + svgNumber(points[0].x) + ',' + svgNumber(points[0].y)
    for (let index = 0; index < count; index += 1) {
      const p0 = points[(index + count - 1) % count]
      const p1 = points[index]
      const p2 = points[(index + 1) % count]
      const p3 = points[(index + 2) % count]
      const c1x = p1.x + (p2.x - p0.x) / 6
      const c1y = p1.y + (p2.y - p0.y) / 6
      const c2x = p2.x - (p3.x - p1.x) / 6
      const c2y = p2.y - (p3.y - p1.y) / 6
      path += 'C' + svgNumber(c1x) + ',' + svgNumber(c1y) + ' ' + svgNumber(c2x) + ',' + svgNumber(c2y) + ' ' + svgNumber(p2.x) + ',' + svgNumber(p2.y)
    }
    path += 'Z'
  }
  return path
}

function loopsToPath(loops, mapPoint) {
  // 兼容旧调用：统一走平滑曲线。
  return smoothLoopsToPath(loops, mapPoint)
}

/** 图纸级 2D 对比图：图纸虚线 + 零件域填充 + 平滑偏差贴图 + 结果切除等值线 + 孔位标注。 */
function buildCompareSvgDrawing(data) {
  const width = 1000
  const height = 880
  const domain = normalizePartDomain(data)
  const field = data.field
  const target = data.target
  const compare = data.compare
  if (domain.kind !== 'drawing' || !domain.outerLoops.length || !field || !field.available) {
    return buildCompareFallbackSvg(data)
  }
  const stock = data.stock
  const tolerance = finite(compare.tolerance, 0.3)
  const partBounds = loopsBounds(domain.outerLoops)
  const area = { x: 60, y: 70, w: 880, h: 620 }
  const scale = Math.min(
    (area.w - 24) / Math.max(1e-6, partBounds.x1 - partBounds.x0),
    (area.h - 24) / Math.max(1e-6, partBounds.y1 - partBounds.y0),
  )
  const centerX = (partBounds.x0 + partBounds.x1) / 2
  const centerY = (partBounds.y0 + partBounds.y1) / 2
  const originX = area.x + area.w / 2
  const originY = area.y + area.h / 2
  const mapPoint = (x, y) => ({ x: originX + (x - centerX) * scale, y: originY - (y - centerY) * scale })
  const parts = []
  const clipId = 'cnc-part-clip'
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">')
  parts.push(svgRect(0, 0, width, height, { fill: '#ffffff' }))
  parts.push(svgText(60, 32, '图纸轮廓 vs 成型切除轮廓', { size: 17, fill: COMPARE_COLORS.ink, weight: '600' }))
  parts.push(svgText(60, 50, '虚线 = 图纸目标；青色实线 = 结果高度场切除等值线；红/蓝 = 带外超差区域（按零件域裁剪）；容差 ±' + formatNumber(tolerance, 2) + ' mm', { size: 11 }))
  const partPath = loopsToPath(domain.outerLoops, mapPoint)
  parts.push('<defs><clipPath id="' + clipId + '"><path d="' + partPath + '" clip-rule="evenodd"/></clipPath></defs>')
  const stockTopLeft = mapPoint(-stock.x / 2, stock.y / 2)
  const stockBottomRight = mapPoint(stock.x / 2, -stock.y / 2)
  const stockX = Math.min(stockTopLeft.x, stockBottomRight.x)
  const stockY = Math.min(stockTopLeft.y, stockBottomRight.y)
  const stockW = Math.abs(stockBottomRight.x - stockTopLeft.x)
  const stockH = Math.abs(stockBottomRight.y - stockTopLeft.y)
  const stockFits = stockW <= area.w - 8 && stockH <= area.h - 8
  if (stockFits) parts.push(svgRect(stockX, stockY, stockW, stockH, { fill: 'none', stroke: '#c9d3df', strokeWidth: 1, dash: '6 4' }))
  parts.push(svgText(area.x + 6, area.y + area.h - 8, '毛坯 ' + formatNumber(stock.x, 2) + ' × ' + formatNumber(stock.y, 2) + ' mm', { size: 10 }))
  parts.push(svgPath(partPath, { fill: '#f5f8fb', stroke: '#b9c7d7', width: 1 }))
  const overlay = buildDeviationOverlayPng(data)
  if (overlay) {
    const topLeft = mapPoint(overlay.box.x0, overlay.box.y1)
    const bottomRight = mapPoint(overlay.box.x1, overlay.box.y0)
    parts.push('<image x="' + svgNumber(Math.min(topLeft.x, bottomRight.x)) + '" y="' + svgNumber(Math.min(topLeft.y, bottomRight.y))
      + '" width="' + svgNumber(Math.abs(bottomRight.x - topLeft.x)) + '" height="' + svgNumber(Math.abs(bottomRight.y - topLeft.y))
      + '" preserveAspectRatio="none" clip-path="url(#' + clipId + ')" href="data:image/png;base64,' + overlay.buffer.toString('base64') + '"/>')
  }
  const cutThreshold = domain.faceTop - Math.max(0.5, tolerance * 4)
  const cutContours = resultCutContours(data, domain, cutThreshold)
  parts.push('<g clip-path="url(#' + clipId + ')">')
  for (const contour of cutContours) {
    const points = contour.map((point) => ({ x: mapPoint(point.x, point.y).x, y: mapPoint(point.x, point.y).y }))
    if (points.length < 3) continue
    let path = 'M' + svgNumber(points[0].x) + ',' + svgNumber(points[0].y)
    for (let index = 0; index < points.length; index += 1) {
      const p0 = points[(index + points.length - 1) % points.length]
      const p1 = points[index]
      const p2 = points[(index + 1) % points.length]
      const p3 = points[(index + 2) % points.length]
      const c1x = p1.x + (p2.x - p0.x) / 6
      const c1y = p1.y + (p2.y - p0.y) / 6
      const c2x = p2.x - (p3.x - p1.x) / 6
      const c2y = p2.y - (p3.y - p1.y) / 6
      path += 'C' + svgNumber(c1x) + ',' + svgNumber(c1y) + ' ' + svgNumber(c2x) + ',' + svgNumber(c2y) + ' ' + svgNumber(p2.x) + ',' + svgNumber(p2.y)
    }
    path += 'Z'
    parts.push(svgPath(path, { stroke: COMPARE_COLORS.boundary, width: 0.9, opacity: 0.9 }))
  }
  parts.push('</g>')
  const targetDash = '6 4'
  for (const loop of domain.outerLoops) {
    parts.push(svgPath(loopsToPath([loop], mapPoint), { stroke: COMPARE_COLORS.target, width: 1.25, dash: targetDash }))
  }
  for (const loop of domain.innerLoops) {
    parts.push(svgPath(loopsToPath([loop], mapPoint), { stroke: COMPARE_COLORS.target, width: 1.1, dash: targetDash }))
  }
  for (const loop of domain.pockets) {
    parts.push(svgPath(loopsToPath([loop], mapPoint), { stroke: COMPARE_COLORS.target, width: 1, dash: '3 3' }))
  }
  for (const hole of domain.holes) {
    const center = mapPoint(hole.x, hole.y)
    parts.push(svgCircle(center.x, center.y, Math.max(1.6, hole.r * scale), { stroke: COMPARE_COLORS.target, width: 1, dash: '3 2' }))
  }
  const compareHoles = compare.holes || []
  compareHoles.forEach((hole, index) => {
    const actualCenter = mapPoint(finite(hole.x), finite(hole.y))
    if (finite(hole.actualDiameter, 0) > 0) {
      const color = COMPARE_COLORS[hole.status] || COMPARE_COLORS.ok
      parts.push(svgCircle(actualCenter.x, actualCenter.y, Math.max(1.6, (finite(hole.actualDiameter, 0) / 2) * scale), { stroke: color, width: 1.8 }))
    }
    const targetCenter = mapPoint(finite(hole.targetX, hole.x), finite(hole.targetY, hole.y))
    parts.push(svgCircle(targetCenter.x, targetCenter.y, Math.max(1.4, (finite(hole.targetDiameter, 0) / 2) * scale), { stroke: COMPARE_COLORS.target, width: 1, dash: '3 2' }))
    const labelY = actualCenter.y - Math.max(10, (finite(hole.actualDiameter, 0) / 2) * scale + 8)
    parts.push(svgText(actualCenter.x, labelY, String(hole.id || 'H') + ' Φ' + formatNumber(hole.actualDiameter, 2) + ' ΔP' + formatNumber(hole.positionDeviation, 2), { size: 9.5, anchor: 'middle' }))
  })
  let cursorX = 60
  let cursorY = 748
  cursorX = appendLegendLine(parts, cursorX, cursorY, COMPARE_COLORS.target, targetDash, '图纸轮廓')
  cursorX = appendLegendLine(parts, cursorX, cursorY, COMPARE_COLORS.boundary, '', '成型切除轮廓')
  cursorX = appendLegendRect(parts, cursorX, cursorY, COMPARE_COLORS.residual, '残料超差', { stroke: COMPARE_COLORS.residual })
  cursorX = appendLegendRect(parts, cursorX, cursorY, COMPARE_COLORS.overcut, '过切超差', { stroke: COMPARE_COLORS.overcut })
  cursorX = 60
  cursorY = 776
  cursorX = appendLegendCircle(parts, cursorX, cursorY, COMPARE_COLORS.ok, '孔合格')
  cursorX = appendLegendCircle(parts, cursorX, cursorY, COMPARE_COLORS.warn, '孔警告')
  cursorX = appendLegendCircle(parts, cursorX, cursorY, COMPARE_COLORS.fail, '孔超差')
  parts.push(svgText(cursorX, cursorY, '偏差贴图已按零件域裁剪，量化带内偏差不上色（不计入判定）', { size: 10.5, fill: COMPARE_COLORS.ink2 }))
  const summary = compare.summary
  parts.push(svgText(60, 806, '超差面积 ' + formatArea(summary.outOfToleranceArea) + '（' + formatPercent(summary.outOfTolerancePercent) + '）· 残料 ' + formatVolume(summary.residualVolume) + ' · 过切 ' + formatVolume(summary.overcutVolume) + ' · 量化带 ' + formatArea(summary.bandArea), { size: 10.5 }))
  parts.push(svgText(60, 826, '对比面积 ' + formatArea(summary.comparedArea) + ' · 结果网格 ' + formatMm(field.cell.x, 3) + ' × ' + formatMm(field.cell.y, 3) + ' · 外轮廓以外为余料，不参与对比', { size: 10.5 }))
  parts.push(svgText(60, 846, '青色等值线由结果高度场按切除阈值 ' + formatMm(cutThreshold, 2) + ' 提取；红/蓝区域为带外超差，不替代首件测量。', { size: 10 }))
  appendScaleBar(parts, 940, 858, scale)
  parts.push('</svg>')
  return parts.join('\n')
}

/** 过件中线截面：1200 点双线性采样，区分余料区，目标/实际与超差带平滑绘制。 */
function buildSectionSvgSmooth(data) {
  const width = 1000
  const height = 440
  const stock = data.stock
  const grid = data.fullGrid
  const target = data.target
  const yLine = 0
  const sampleCount = 1200
  const xs = new Float64Array(sampleCount)
  const actual = new Float64Array(sampleCount)
  const planned = new Float64Array(sampleCount)
  const inPart = new Uint8Array(sampleCount)
  for (let index = 0; index < sampleCount; index += 1) {
    const x = -stock.x / 2 + (index / (sampleCount - 1)) * stock.x
    xs[index] = x
    const resultValue = sampleGridBilinear(grid, x, yLine)
    actual[index] = Number.isFinite(resultValue) ? clampDisplayZ(resultValue, stock) : NaN
    if (target) {
      const targetValue = targetHeightAt(target, x, yLine, stock)
      planned[index] = Number.isFinite(targetValue) ? clampDisplayZ(targetValue, stock) : NaN
      inPart[index] = Number.isFinite(targetValue) ? 1 : 0
    } else {
      planned[index] = NaN
      inPart[index] = 1
    }
  }
  let zMin = -stock.z
  let zMax = 0.5
  for (const value of actual) if (Number.isFinite(value) && value < zMin) zMin = value
  for (const value of planned) if (Number.isFinite(value) && value < zMin) zMin = value
  zMin = Math.max(-stock.z, zMin - 0.5)
  const area = { x: 84, y: 58, w: 872, h: 292 }
  const mapX = (x) => area.x + ((x + stock.x / 2) / stock.x) * area.w
  const mapZ = (z) => area.y + ((zMax - z) / Math.max(0.001, zMax - zMin)) * area.h
  const parts = []
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">')
  parts.push(svgRect(0, 0, width, height, { fill: '#ffffff' }))
  parts.push(svgText(40, 30, '过中线截面：Y = 0 mm', { size: 16, fill: COMPARE_COLORS.ink, weight: '600' }))
  parts.push(svgText(820, 30, target ? '虚线 = 目标 · 实线 = 实际' : '无图纸目标，仅显示实际高度', { size: 11 }))
  let runStart = -1
  for (let index = 0; index <= sampleCount; index += 1) {
    const isScrap = index < sampleCount && inPart[index] === 0
    if (isScrap && runStart < 0) runStart = index
    if (!isScrap && runStart >= 0) {
      const fromX = mapX(xs[runStart])
      const toX = mapX(xs[index - 1])
      parts.push(svgRect(Math.min(fromX, toX), area.y, Math.abs(toX - fromX), area.h, { fill: '#f2f5f9' }))
      parts.push(svgText((fromX + toX) / 2, area.y + 16, '余料', { size: 9.5, anchor: 'middle' }))
      runStart = -1
    }
  }
  const tickStep = niceStep((zMax - zMin) / 5)
  for (let value = Math.ceil(zMin / tickStep) * tickStep; value <= zMax + 1e-9; value += tickStep) {
    const y = mapZ(value)
    parts.push(svgLine(area.x, y, area.x + area.w, y, { stroke: '#eef2f8', width: 0.8 }))
    parts.push(svgText(area.x - 10, y + 4, formatNumber(value, 1), { size: 10.5, anchor: 'end' }))
  }
  parts.push(svgLine(area.x, mapZ(0), area.x + area.w, mapZ(0), { stroke: COMPARE_COLORS.line, width: 1, dash: '5 4' }))
  parts.push(svgText(area.x + area.w - 4, mapZ(0) - 5, '毛坯顶面 Z=0', { size: 10, anchor: 'end' }))
  parts.push(svgLine(area.x, mapZ(-stock.z), area.x + area.w, mapZ(-stock.z), { stroke: COMPARE_COLORS.line, width: 1, dash: '2 3' }))
  const xStep = niceStep(stock.x / 8)
  for (let value = Math.ceil((-stock.x / 2) / xStep) * xStep; value <= stock.x / 2 + 1e-9; value += xStep) {
    const x = mapX(value)
    parts.push(svgLine(x, area.y, x, area.y + area.h, { stroke: '#f3f6fa', width: 0.8 }))
    parts.push(svgLine(x, area.y + area.h, x, area.y + area.h + 4, { stroke: COMPARE_COLORS.ink2, width: 1 }))
    parts.push(svgText(x, area.y + area.h + 18, formatNumber(value, 0), { size: 10.5, anchor: 'middle' }))
  }
  parts.push(svgText(area.x + area.w - 34, area.y + area.h + 34, 'X (mm)', { size: 10 }))
  parts.push(svgText(area.x - 64, area.y + 2, 'Z (mm)', { size: 11 }))
  const tolerance = finite(data.compare.tolerance, 0.3)
  const residualPaths = []
  const overcutPaths = []
  for (let index = 0; index + 1 < sampleCount; index += 1) {
    const a0 = actual[index]
    const a1 = actual[index + 1]
    const t0 = planned[index]
    const t1 = planned[index + 1]
    if (!Number.isFinite(a0) || !Number.isFinite(a1) || !Number.isFinite(t0) || !Number.isFinite(t1)) continue
    const middle = (a0 + a1) / 2 - (t0 + t1) / 2
    if (Math.abs(middle) <= tolerance) continue
    const path = 'M' + svgNumber(mapX(xs[index])) + ',' + svgNumber(mapZ(a0))
      + 'L' + svgNumber(mapX(xs[index + 1])) + ',' + svgNumber(mapZ(a1))
      + 'L' + svgNumber(mapX(xs[index + 1])) + ',' + svgNumber(mapZ(t1))
      + 'L' + svgNumber(mapX(xs[index])) + ',' + svgNumber(mapZ(t0)) + 'Z'
    if (middle > 0) residualPaths.push(path)
    else overcutPaths.push(path)
  }
  if (residualPaths.length) parts.push(svgPath(residualPaths.join(''), { fill: COMPARE_COLORS.residual, stroke: 'none', opacity: 0.3 }))
  if (overcutPaths.length) parts.push(svgPath(overcutPaths.join(''), { fill: COMPARE_COLORS.overcut, stroke: 'none', opacity: 0.26 }))
  const actualPath = segmentedSampledPath(xs, actual, mapX, mapZ)
  if (actualPath) parts.push(svgPath(actualPath, { stroke: COMPARE_COLORS.boundary, width: 1.8 }))
  const plannedPath = segmentedSampledPath(xs, planned, mapX, mapZ)
  if (plannedPath) parts.push(svgPath(plannedPath, { stroke: COMPARE_COLORS.target, width: 1.3, dash: '6 4' }))
  let cursorX = 84
  const cursorY = 404
  cursorX = appendLegendLine(parts, cursorX, cursorY, COMPARE_COLORS.target, '6 4', '目标高度')
  cursorX = appendLegendLine(parts, cursorX, cursorY, COMPARE_COLORS.boundary, '', '实际高度')
  cursorX = appendLegendRect(parts, cursorX, cursorY, COMPARE_COLORS.residual, '残料', { stroke: COMPARE_COLORS.residual })
  cursorX = appendLegendRect(parts, cursorX, cursorY, COMPARE_COLORS.overcut, '过切', { stroke: COMPARE_COLORS.overcut })
  parts.push(svgText(84, 428, '截面沿 X 方向双线性取样 1200 点，显示高度按毛坯底面裁剪；浅灰区域为外轮廓以外余料，不参与对比。', { size: 10.5 }))
  parts.push('</svg>')
  return parts.join('\n')
}

function segmentedSampledPath(xs, values, mapX, mapZ) {
  let path = ''
  let current = false
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index]
    if (!Number.isFinite(value)) {
      current = false
      continue
    }
    path += (current ? 'L' : 'M') + svgNumber(mapX(xs[index])) + ',' + svgNumber(mapZ(value))
    current = true
  }
  return path
}

/** 无图纸或 3D 高度场目标时的降级对比图：平滑俯视高度图 + 说明。 */
function buildCompareFallbackSvg(data) {
  const width = 1000
  const height = 880
  const topPng = renderResultTopPng(data, { width: 860, height: 620 })
  const parts = []
  parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">')
  parts.push(svgRect(0, 0, width, height, { fill: '#ffffff' }))
  parts.push(svgText(60, 32, '成型结果俯视（无图纸对比）', { size: 17, fill: COMPARE_COLORS.ink, weight: '600' }))
  parts.push(svgText(60, 50, '没有 2D 图纸轮廓（或目标为 3D 高度场）：不做图纸级叠加，仅显示成型结果俯视高度图。', { size: 11 }))
  parts.push('<image x="70" y="68" width="860" height="620" preserveAspectRatio="none" href="data:image/png;base64,' + topPng.toString('base64') + '"/>')
  parts.push(svgText(60, 724, '高度着色：浅色为高处，深色为切深区域；网格 ' + (data.maskedGrid || data.fullGrid).cols + ' × ' + (data.maskedGrid || data.fullGrid).rows + ' 格。', { size: 10.5 }))
  parts.push(svgText(60, 746, '如需逐点图纸差异，请用 cnc_program_generate 传入 DXF/SVG 图纸后重新生成报告。', { size: 10.5 }))
  parts.push(svgText(60, 768, '报告其余章节仍包含刀路、成型 3D、截面与程序检查；指标以 report.json 为准。', { size: 10.5 }))
  parts.push('</svg>')
  return parts.join('\n')
}
