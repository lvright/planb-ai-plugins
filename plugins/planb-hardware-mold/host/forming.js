/**
 * 成形模（深拉深）方案设计。
 *
 * 由 P0 成形件分析（analysis.product.processType='deep-draw'）推导一套与 buildScheme 同结构的
 * design：展开毛坯、拉深比/拉深力/压边力、压力机、标准模架、成形模板与凸凹模、标准件 BOM。
 * 所有数值都是解析式工程估算，不是 FEA：拉深力/压边力公式与 P2 hmold_forming_process.py 同口径，
 * 展开毛坯沿用 P0 的面积/中性层估算并在 assumptions/warnings 标注置信度与非均匀壁厚风险。
 * 旧 flat 冲压路径不经过本模块。
 */
import { fitDieBase } from './base-sizing.js'
import { thicknessSourceLabel } from './wording.js'

const CONFIDENCE_TEXT = { low: '低', medium: '中', high: '高' }

function confidenceText(value) {
  return CONFIDENCE_TEXT[String(value || '').toLowerCase()] || '低'
}

function blankMethodText(value) {
  const text = String(value || '').trim()
  if (!text || text === 'surface-area/neutral-layer') return '表面积/中性层法'
  return text
}

const DESIGN_SCHEMA = 'planb-hardware-mold/design/v1'
const STEEL_DENSITY_KG_PER_MM3 = 0.00000785
const TONNAGE_KN_PER_T = 9.80665
const FORMING_DIE_TYPE_ID = 'draw-die'
const FORMING_DIE_TYPE_NAME = '拉深模（落料+拉深+修边/冲孔）'
const DEFAULT_FORMING_MARGIN_MM = 80
const MIN_PRESS_SHUT_RESERVE_MM = 5

/** 首次/后续极限拉深比（材料类别经验值，与 P2 hmold_forming_process.py 保持一致）。 */
const DRAW_RATIO_TABLE = {
  'carbon-steel': { first: 2.0, subsequent: 1.45, note: '碳钢首次拉深极限系数约 1.8–2.0' },
  galvanized: { first: 1.95, subsequent: 1.42, note: '镀锌板略保守，避免锌层开裂' },
  stainless: { first: 1.85, subsequent: 1.40, note: '不锈钢加工硬化快，需中间退火' },
  'high-strength-steel': { first: 1.70, subsequent: 1.30, note: '高强钢成形极限低，必要时改多工序' },
  aluminum: { first: 1.90, subsequent: 1.45, note: '铝合金延伸率低，圆角与润滑要求高' },
  copper: { first: 1.80, subsequent: 1.40, note: '铜合金塑性好但易粘模' },
}

/** 压边比压基准与区间（MPa），按材料类别取经验值。 */
const BLANK_HOLDER_PRESSURE_TABLE = {
  'carbon-steel': { base: 2.2, min: 1.2, max: 3.0 },
  galvanized: { base: 2.2, min: 1.2, max: 3.0 },
  stainless: { base: 2.8, min: 1.8, max: 3.5 },
  'high-strength-steel': { base: 2.8, min: 1.8, max: 3.5 },
  aluminum: { base: 1.5, min: 0.8, max: 2.0 },
  copper: { base: 1.8, min: 1.0, max: 2.4 },
}

/** 拉深间隙系数（单边，相对板厚）。 */
const DRAW_CLEARANCE_FACTOR = {
  'carbon-steel': 1.1,
  galvanized: 1.1,
  stainless: 1.15,
  'high-strength-steel': 1.15,
  aluminum: 1.05,
  copper: 1.08,
}

/** 拉深凹模/凸模圆角半径（相对板厚）。 */
const DIE_RADIUS_TABLE = {
  'carbon-steel': { dieMinT: 4.0, dieMaxT: 8.0, punchMinT: 3.0, punchMaxT: 6.0 },
  galvanized: { dieMinT: 4.0, dieMaxT: 8.0, punchMinT: 3.0, punchMaxT: 6.0 },
  stainless: { dieMinT: 5.0, dieMaxT: 9.0, punchMinT: 4.0, punchMaxT: 7.0 },
  'high-strength-steel': { dieMinT: 5.0, dieMaxT: 10.0, punchMinT: 4.0, punchMaxT: 8.0 },
  aluminum: { dieMinT: 3.0, dieMaxT: 6.0, punchMinT: 2.5, punchMaxT: 5.0 },
  copper: { dieMinT: 3.0, dieMaxT: 6.0, punchMinT: 2.5, punchMaxT: 5.0 },
}

const FALLBACK_PRESSES = [
  { tonnageT: 25, model: 'J23-25', shutHeightMm: 170, shutHeightRangeMm: [150, 190], strokeMm: 65, tableWMm: 370, tableLMm: 560 },
  { tonnageT: 40, model: 'J23-40', shutHeightMm: 220, shutHeightRangeMm: [190, 250], strokeMm: 80, tableWMm: 460, tableLMm: 700 },
  { tonnageT: 63, model: 'J23-63', shutHeightMm: 270, shutHeightRangeMm: [230, 310], strokeMm: 100, tableWMm: 560, tableLMm: 800 },
  { tonnageT: 80, model: 'J23-80', shutHeightMm: 300, shutHeightRangeMm: [260, 340], strokeMm: 110, tableWMm: 620, tableLMm: 900 },
  { tonnageT: 100, model: 'J23-100', shutHeightMm: 320, shutHeightRangeMm: [280, 360], strokeMm: 120, tableWMm: 700, tableLMm: 1000 },
  { tonnageT: 125, model: 'J21-125', shutHeightMm: 350, shutHeightRangeMm: [300, 400], strokeMm: 130, tableWMm: 760, tableLMm: 1100 },
  { tonnageT: 160, model: 'J21-160', shutHeightMm: 400, shutHeightRangeMm: [340, 460], strokeMm: 150, tableWMm: 850, tableLMm: 1250 },
  { tonnageT: 200, model: 'J21-200', shutHeightMm: 450, shutHeightRangeMm: [380, 520], strokeMm: 160, tableWMm: 950, tableLMm: 1400 },
  { tonnageT: 250, model: 'J21-250', shutHeightMm: 500, shutHeightRangeMm: [420, 580], strokeMm: 180, tableWMm: 1050, tableLMm: 1500 },
  { tonnageT: 315, model: 'J21-315', shutHeightMm: 550, shutHeightRangeMm: [460, 640], strokeMm: 200, tableWMm: 1150, tableLMm: 1650 },
  { tonnageT: 400, model: 'J21-400', shutHeightMm: 620, shutHeightRangeMm: [520, 720], strokeMm: 220, tableWMm: 1300, tableLMm: 1800 },
]

/** 目录不可用时的国标模架兜底档（尺寸/参考价与 data/die-bases.json 同量级）。 */
const FALLBACK_DIE_BASES = [
  { seriesId: 'GB-T2851-1', seriesName: '后侧导柱模架', brand: 'GB/T 2851-2008', code: '200×160', wMm: 200, lMm: 160, hMm: 200, upperShoeMm: 30, lowerShoeMm: 35, guidePostDiaMm: 25, guidePostCount: 2, material: 'Q235/45#', weightKg: 74, priceCny: 1440 },
  { seriesId: 'GB-T2851-1', seriesName: '后侧导柱模架', brand: 'GB/T 2851-2008', code: '250×200', wMm: 250, lMm: 200, hMm: 220, upperShoeMm: 32, lowerShoeMm: 38, guidePostDiaMm: 30, guidePostCount: 2, material: 'Q235/45#', weightKg: 102, priceCny: 1960 },
  { seriesId: 'GB-T2851-1', seriesName: '后侧导柱模架', brand: 'GB/T 2851-2008', code: '315×250', wMm: 315, lMm: 250, hMm: 240, upperShoeMm: 35, lowerShoeMm: 42, guidePostDiaMm: 30, guidePostCount: 2, material: 'Q235/45#', weightKg: 152, priceCny: 2900 },
  { seriesId: 'GB-T2851-1', seriesName: '后侧导柱模架', brand: 'GB/T 2851-2008', code: '400×315', wMm: 400, lMm: 315, hMm: 265, upperShoeMm: 40, lowerShoeMm: 48, guidePostDiaMm: 35, guidePostCount: 2, material: 'Q235/45#', weightKg: 250, priceCny: 4700 },
  { seriesId: 'GB-T2851-2', seriesName: '对角导柱模架', brand: 'GB/T 2851-2008', code: '315×250', wMm: 315, lMm: 250, hMm: 240, upperShoeMm: 35, lowerShoeMm: 42, guidePostDiaMm: 30, guidePostCount: 2, material: 'Q235/45#', weightKg: 155, priceCny: 3050 },
  { seriesId: 'GB-T2851-4', seriesName: '四导柱模架', brand: 'GB/T 2851-2008', code: '315×250', wMm: 315, lMm: 250, hMm: 250, upperShoeMm: 36, lowerShoeMm: 44, guidePostDiaMm: 30, guidePostCount: 4, material: 'Q235/45#', weightKg: 168, priceCny: 3560 },
]

/** 目录不可用时的标准件兜底（名称/规格/参考价取公开资料常见档）。 */
const FALLBACK_PARTS = {
  'guide-post': { name: '导柱', spec: 'Φ30×220', standard: 'GB/T 2861.1', material: '20 钢 渗碳淬火', unit: '件', unitPriceCny: 72 },
  'guide-bushing': { name: '导套', spec: 'Φ30×58', standard: 'GB/T 2861.3', material: '20 钢 渗碳淬火', unit: '件', unitPriceCny: 58 },
  'die-spring': { name: '模具弹簧', spec: 'Φ40×80', standard: 'JIS B 5012', material: '60Si2Mn', unit: '件', unitPriceCny: 38 },
  screw: { name: '内六角圆柱头螺钉', spec: 'M10×30', standard: 'GB/T 70.1', material: '40Cr 12.9 级', unit: '件', unitPriceCny: 2.6 },
  'dowel-pin': { name: '圆柱销', spec: 'Φ10×30', standard: 'GB/T 119.2-2000', material: '45# 淬硬', unit: '件', unitPriceCny: 3.5 },
  'stripper-bolt': { name: '卸料螺钉', spec: 'M12×65', standard: 'JB/T 7650.5', material: '45# 淬硬', unit: '件', unitPriceCny: 13 },
  'limit-block': { name: '限位柱', spec: 'Φ30×50', standard: '企业标准', material: '45# 淬硬', unit: '件', unitPriceCny: 45 },
}

/** 目录不可用时的模具钢兜底价。 */
const FALLBACK_STEELS = {
  Q235: { id: 'Q235', name: 'Q235 钢板', priceCnyPerKg: 4.8, hardnessHRC: '供货态 120–150 HB' },
  '45': { id: '45', name: '45# 优质碳素结构钢', priceCnyPerKg: 7.5, hardnessHRC: '调质 22-28 HRC' },
  Cr12MoV: { id: 'Cr12MoV', name: 'Cr12MoV 高碳高铬工具钢', priceCnyPerKg: 28, hardnessHRC: '淬火+回火 58-62 HRC' },
  SKD11: { id: 'SKD11', name: 'SKD11 高碳高铬冷作模具钢', priceCnyPerKg: 48, hardnessHRC: '淬火+回火 60-62 HRC' },
  DC53: { id: 'DC53', name: 'DC53 高韧性冷作模具钢', priceCnyPerKg: 58, hardnessHRC: '淬火+回火 60-62 HRC' },
}

const FORMING_ROLES = {
  'upper-shoe': { name: '上模座', steelId: 'Q235', workFactor: 1, memo: true },
  'backing-plate': { name: '垫板', steelId: '45', workFactor: 1.15 },
  'punch-holder': { name: '上固定板', steelId: '45', workFactor: 1.2 },
  'blank-holder': { name: '压边圈', steelId: 'Cr12MoV', workFactor: 1.3 },
  'die-plate': { name: '拉深凹模', steelId: 'Cr12MoV', workFactor: 1.35 },
  'draw-punch': { name: '拉深凸模', steelId: 'Cr12MoV', workFactor: 1.3 },
  'lower-shoe': { name: '下模座', steelId: 'Q235', workFactor: 1, memo: true },
  'ejector-plate': { name: '顶件块', steelId: 'Cr12MoV', workFactor: 1.2 },
}

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : (fallback === undefined ? 0 : fallback)
}

function round1(value) {
  return Math.round(finite(value) * 10) / 10
}

function round2(value) {
  return Math.round(finite(value) * 100) / 100
}

function round3(value) {
  return Math.round(finite(value) * 1000) / 1000
}

function round4(value) {
  return Math.round(finite(value) * 10000) / 10000
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function pickNumber(source, keys, fallback) {
  const target = source && typeof source === 'object' ? source : {}
  for (const key of keys) {
    const value = Number(target[key])
    if (Number.isFinite(value)) return value
  }
  return fallback
}

function uniqueWarnings(list) {
  const seen = new Set()
  const out = []
  for (const item of Array.isArray(list) ? list : []) {
    const value = text(item)
    if (!value || seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out
}

/** 判断分析结果是否走成形模路径；旧 flat 分析没有 processType/formed，不受影响。 */
export function isFormingAnalysis(analysis) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  if (text(product.processType) === 'deep-draw') return true
  if (product.formed !== true) return false
  const shell = product.shell && typeof product.shell === 'object' ? product.shell : {}
  const thickness = finite(product.thicknessMm, 1)
  const drawDepth = finite(shell.drawDepthMm, 0)
  return drawDepth > 0 && drawDepth >= Math.max(3 * thickness, 3)
}

function materialClassOf(material) {
  const value = text(material && (material.materialClass || material.class))
  return value || 'carbon-steel'
}

function resolveRules(api) {
  let raw = null
  try {
    raw = api && typeof api.getStampRules === 'function' ? api.getStampRules() : null
  } catch {
    raw = null
  }
  const base = raw && typeof raw === 'object' ? raw : {}
  const presses = Array.isArray(base.presses) && base.presses.length ? base.presses : FALLBACK_PRESSES
  return {
    force: base.force && typeof base.force === 'object' ? base.force : {},
    base: base.base && typeof base.base === 'object' ? base.base : {},
    plates: base.plates && typeof base.plates === 'object' ? base.plates : {},
    presses: presses.map((item) => {
      const range = Array.isArray(item.shutHeightRangeMm) ? item.shutHeightRangeMm : []
      const shutHeightMm = pickNumber(item, ['shutHeightMm', 'shutHeight', 'closedHeightMm'], 0)
      return {
        tonnageT: pickNumber(item, ['tonnageT', 'tonnage', 't'], 0),
        model: text(item.model || item.code || ('J23-' + pickNumber(item, ['tonnageT'], 0))),
        shutHeightMm,
        shutHeightMinMm: Number.isFinite(Number(range[0])) ? Number(range[0]) : shutHeightMm,
        shutHeightMaxMm: Number.isFinite(Number(range[1])) ? Number(range[1]) : shutHeightMm,
        strokeMm: pickNumber(item, ['strokeMm', 'stroke'], 0),
        tableWMm: pickNumber(item, ['tableWMm', 'tableW', 'tableWidthMm'], 0),
        tableLMm: pickNumber(item, ['tableLMm', 'tableL', 'tableLengthMm'], 0),
      }
    }).filter((item) => item.tonnageT > 0),
    pressSelection: base.pressSelection && typeof base.pressSelection === 'object' ? base.pressSelection : {},
    dieLife: base.dieLife && typeof base.dieLife === 'object' ? base.dieLife : {},
    tryout: base.tryout && typeof base.tryout === 'object' ? base.tryout : {},
  }
}

function resolveDieBases(api, warnings) {
  let entries = []
  try {
    entries = api && typeof api.listDieBases === 'function' ? api.listDieBases() : []
  } catch {
    entries = []
  }
  entries = Array.isArray(entries) ? entries.filter((entry) => entry && finite(entry.wMm) > 0 && finite(entry.lMm) > 0) : []
  if (!entries.length) {
    warnings.push('模架目录不可用，已按内置国标模架尺寸估算')
    entries = FALLBACK_DIE_BASES.map((entry) => ({ ...entry }))
  } else {
    // 目录条目没有 id 时补一个稳定 id，供 BOM/报告引用
    entries = entries.map((entry) => ({
      ...entry,
      id: text(entry.id) || (text(entry.seriesId) + '-' + finite(entry.wMm) + 'x' + finite(entry.lMm)),
    }))
  }
  return entries
}

function resolveSteel(api, steelId, warnings) {
  let steel = null
  try {
    steel = api && typeof api.getDieSteel === 'function' ? api.getDieSteel(steelId) : null
  } catch {
    steel = null
  }
  if (!steel || typeof steel !== 'object' || finite(steel.priceCnyPerKg, 0) <= 0) {
    if (warnings) warnings.push('模具钢目录未匹配 ' + steelId + '，已按内置参考价估算')
    steel = FALLBACK_STEELS[steelId] || FALLBACK_STEELS.Cr12MoV
    return { ...steel, matched: false }
  }
  return {
    id: text(steel.id) || steelId,
    name: text(steel.name) || steelId,
    priceCnyPerKg: finite(steel.priceCnyPerKg, 28),
    hardnessHRC: text(steel.hardnessHRC),
    matched: steel.matched !== false,
  }
}

function resolveWorkingSteel(api, options, material, warnings) {
  const precision = text(options.precision) || 'standard'
  let steel = null
  try {
    steel = api && typeof api.selectDieSteel === 'function'
      ? api.selectDieSteel({ purpose: 'die', quantity: finite(options.quantity, 20000), precision, materialId: material.id, thicknessMm: 0, dieLife: text(options.dieLife) || 'standard' })
      : null
  } catch {
    steel = null
  }
  if (!steel || typeof steel !== 'object') {
    const id = precision === 'high' ? 'DC53' : (finite(options.dieLife === 'long' ? 1 : 0) > 0 || materialClassOf(material) === 'stainless' ? 'SKD11' : 'Cr12MoV')
    return resolveSteel(api, id, warnings)
  }
  return {
    id: text(steel.id) || 'Cr12MoV',
    name: text(steel.name) || text(steel.id) || 'Cr12MoV',
    priceCnyPerKg: finite(steel.priceCnyPerKg, 28),
    hardnessHRC: text(steel.hardnessHRC),
    matched: steel.matched !== false,
  }
}

function findPart(api, category, query, fallbackId, warnings) {
  let list = []
  try {
    list = api && typeof api.findParts === 'function' ? api.findParts(category, query) : []
  } catch {
    list = []
  }
  if (Array.isArray(list) && list.length > 0) {
    const first = list[0]
    return {
      id: text(first.id) || fallbackId || category,
      name: text(first.name) || (FALLBACK_PARTS[category] && FALLBACK_PARTS[category].name) || category,
      spec: text(first.spec),
      standard: text(first.standard),
      material: text(first.material),
      unit: text(first.unit) || '件',
      unitPriceCny: pickNumber(first, ['unitPriceCny', 'priceCny', 'unitPrice', 'price'], 0),
      matched: first.matched !== false,
    }
  }
  const fallback = FALLBACK_PARTS[category]
  if (!fallback) {
    if (warnings) warnings.push('标准件类别 ' + category + ' 目录缺失，已跳过')
    return null
  }
  if (warnings) warnings.push('标准件 ' + category + ' 目录未匹配，已按内置参考规格与单价估算')
  return {
    id: fallbackId || category,
    name: fallback.name,
    spec: fallback.spec,
    standard: fallback.standard,
    material: fallback.material,
    unit: fallback.unit,
    unitPriceCny: fallback.unitPriceCny,
    matched: false,
  }
}

function plateThicknessEntry(maxSideMm, rules) {
  const table = Array.isArray(rules.plates && rules.plates.thicknessByBlank) ? rules.plates.thicknessByBlank : []
  const sorted = table.slice().sort((a, b) => finite(a.maxBlankDimMm) - finite(b.maxBlankDimMm))
  const found = sorted.find((item) => maxSideMm <= finite(item.maxBlankDimMm, 0) + 0.001) || sorted[sorted.length - 1]
  return {
    diePlateMm: finite(found && found.diePlateMm, 25),
    punchHolderMm: finite(found && found.punchHolderMm, 25),
    backingPlateMm: finite(found && found.backingPlateMm, 20),
    stripperPlateMm: finite(found && found.stripperPlateMm, 16),
  }
}

function makePlate({ id, name, role, wMm, lMm, thicknessMm, steel, quantity, workFactor, note, memo }) {
  const qty = Math.max(1, Math.round(finite(quantity, 1)))
  const weightKg = round2(wMm * lMm * thicknessMm * STEEL_DENSITY_KG_PER_MM3 * qty)
  const unitPriceCny = memo ? 0 : round2(weightKg * finite(steel.priceCnyPerKg, 28) * finite(workFactor, 1.15) + (role === 'die-plate' ? 80 : 0))
  return {
    id,
    name,
    role,
    thicknessMm: round2(thicknessMm),
    materialId: steel.id,
    materialName: steel.name,
    hardnessHRC: steel.hardnessHRC || '',
    wMm: round1(wMm),
    lMm: round1(lMm),
    quantity: qty,
    unit: '件',
    weightKg,
    unitPriceCny,
    priceCny: round2(unitPriceCny * qty),
    note: note || '',
    memo: memo === true,
  }
}

function pickPress({ requiredTonnageT, entry, closedHeightMm, override, rules, warnings }) {
  const series = rules.presses.length ? rules.presses : FALLBACK_PRESSES
  const sorted = series.slice().sort((left, right) => left.tonnageT - right.tonnageT)
  const loadRatio = clamp(finite(rules.force && rules.force.pressLoadRatio, 0.8), 0.5, 1)
  const tableClearance = finite(rules.pressSelection && rules.pressSelection.tableClearanceMm, 40)
  const requested = Math.max(0, finite(override, 0))
  const requiredWithLoadT = round2(requiredTonnageT / loadRatio)
  const minTonnage = Math.max(requiredWithLoadT, requested)
  const fitsForce = sorted.filter((item) => item.tonnageT + 0.01 >= minTonnage)
  const pool = fitsForce.length ? fitsForce : [sorted[sorted.length - 1]]
  const tableFits = (press) => {
    const margin = tableClearance
    return (entry.wMm + margin <= press.tableWMm && entry.lMm + margin <= press.tableLMm)
      || (entry.lMm + margin <= press.tableWMm && entry.wMm + margin <= press.tableLMm)
  }
  const shutFits = (press) => closedHeightMm + MIN_PRESS_SHUT_RESERVE_MM <= press.shutHeightMaxMm
  const both = pool.filter((press) => tableFits(press) && shutFits(press))
  let chosen = both[0] || pool.find((press) => shutFits(press)) || sorted.find((press) => shutFits(press) && tableFits(press))
  if (!chosen) {
    chosen = sorted[sorted.length - 1]
    warnings.push('标准压力机系列无法同时满足吨位、台面 ' + round1(entry.wMm) + '×' + round1(entry.lMm) + ' mm 与闭合高度 ' + round1(closedHeightMm) + ' mm，需选非标/大台面设备')
  } else if (!fitsForce.length) {
    warnings.push('校核所需吨位 ' + requiredWithLoadT + ' T 超出目录压力机最大档，已按最大档 ' + chosen.tonnageT + ' T 估算')
  } else if (!fitsForce.some((press) => press.tonnageT === chosen.tonnageT)) {
    warnings.push('压力机按吨位 ' + requiredWithLoadT + ' T 选 ' + chosen.tonnageT + ' T 后装模高度/台面不满足，已选大一级 ' + chosen.model)
  }
  if (requested > 0 && Math.abs(requested - chosen.tonnageT) > 0.01) {
    warnings.push('指定压力机 ' + requested + ' T 与校核结果 ' + chosen.tonnageT + ' T 不一致，实际按 ' + chosen.tonnageT + ' T 估算')
  }
  const tableOk = tableFits(chosen)
  if (!tableOk) warnings.push('压力机 ' + chosen.model + ' 台面 ' + chosen.tableWMm + '×' + chosen.tableLMm + ' mm 无法容纳模架并留出装夹空间（' + tableClearance + ' mm）')
  const shutMin = finite(chosen.shutHeightMinMm, chosen.shutHeightMm)
  const shutMax = finite(chosen.shutHeightMaxMm, chosen.shutHeightMm)
  const padMm = closedHeightMm < shutMin ? round2(shutMin - closedHeightMm + MIN_PRESS_SHUT_RESERVE_MM) : 0
  if (padMm > 0) warnings.push('模具闭合高度 ' + round1(closedHeightMm) + ' mm 低于压力机 ' + chosen.model + ' 最小装模高度 ' + shutMin + ' mm，需加装约 ' + padMm + ' mm 垫板')
  const loadRatioActual = chosen.tonnageT > 0 ? round3(requiredTonnageT / loadRatio / chosen.tonnageT) : 0
  return {
    tonnageT: chosen.tonnageT,
    model: chosen.model,
    strokeMm: chosen.strokeMm,
    shutHeightMm: shutMax,
    shutHeightMinMm: shutMin,
    tableWMm: chosen.tableWMm,
    tableLMm: chosen.tableLMm,
    requiredTonnageT: round2(requiredTonnageT),
    requiredWithLoadT,
    loadRatio: round2(loadRatio),
    closingHeightMm: round2(closedHeightMm),
    shutHeightMarginMm: round2(shutMax - closedHeightMm),
    padMm,
    tableFit: tableOk,
    tableClearanceMm: tableClearance,
    rotateForTable: tableOk && (entry.wMm + tableClearance > chosen.tableWMm || entry.lMm + tableClearance > chosen.tableLMm),
    safetyFactor: finite(rules.force && rules.force.safetyFactor, 1.3),
    checkNote: '总力 × ' + finite(rules.force && rules.force.safetyFactor, 1.3) + ' 安全系数后，按公称力利用率 ≤'
      + round2(loadRatio * 100) + '%、台面与装模高度校核；成形模常由装模高度决定档位',
  }
}

function shellStats(shell, fallbackThickness) {
  const samples = Array.isArray(shell && shell.thicknessSamples) ? shell.thicknessSamples : []
  const distances = samples
    .map((item) => finite(item && item.distanceMm, 0))
    .filter((value) => value > 0.05 && value <= 5)
    .sort((left, right) => left - right)
  const min = distances.length ? distances[0] : finite(shell && shell.nominalThicknessMm, fallbackThickness)
  const max = distances.length ? distances[distances.length - 1] : finite(shell && shell.measuredThicknessMm, fallbackThickness)
  const median = distances.length
    ? (distances.length % 2 === 1 ? distances[(distances.length - 1) / 2] : (distances[distances.length / 2 - 1] + distances[distances.length / 2]) / 2)
    : finite(shell && shell.nominalThicknessMm, fallbackThickness)
  return { min: round2(min), median: round2(median), max: round2(max), sampleCount: distances.length }
}

/**
 * 成形模方案设计。
 * 返回与 buildScheme 相同的 { design, risks, warnings }；design 为 planb-hardware-mold/design/v1。
 */
export function buildFormingScheme(analysis, options, catalog, material, warnings) {
  const warningList = Array.isArray(warnings) ? warnings : []
  const api = catalog && typeof catalog === 'object' ? catalog : {}
  const opts = options && typeof options === 'object' ? options : {}
  const optsSafe = { ...opts }
  const source = analysis && analysis.source && typeof analysis.source === 'object' ? analysis.source : {}
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const shell = product.shell && typeof product.shell === 'object' ? product.shell : {}
  const formingInfo = analysis && analysis.forming && typeof analysis.forming === 'object' ? analysis.forming : {}
  const rules = resolveRules(api)
  const materialInfo = material && typeof material === 'object' ? material : {
    id: 'AL5052', name: 'AL5052 铝合金板', displayName: 'AL5052 铝合金板', materialClass: 'aluminum',
    densityGCm3: 2.68, shearStrengthMPa: 130, tensileStrengthMPa: 215, clearancePct: 6,
    priceCnyPerKg: 23, defaultThicknessMm: 2, minBendRadiusFactor: 0.8, springbackDeg: 3,
  }
  const materialClass = materialClassOf(materialInfo)

  // 优先采用指定料厚或制品底部配对平面的间距，缺失时采用等效料厚。
  const inputThickness = finite(optsSafe.thicknessMm, 0)
  const productThickness = finite(product.thicknessMm, 0)
  const shellThickness = finite(shell.nominalThicknessMm, 0)
  const effectiveThicknessMm = shellThickness > 0
    ? shellThickness
    : (finite(shell.effectiveThicknessMm, 0) > 0 ? finite(shell.effectiveThicknessMm, 0) : (productThickness > 0 ? productThickness : finite(materialInfo.defaultThicknessMm, 1.5)))
  const thicknessMm = round4(inputThickness > 0 ? inputThickness : effectiveThicknessMm)
  const thicknessSource = inputThickness > 0
    ? 'input'
    : (['input', 'drawing', 'material-default', '3d', '3d-floor'].includes(text(product.thicknessSource)) ? text(product.thicknessSource) : '3d')
  const nominalThicknessMm = round4(shellThickness > 0 ? shellThickness : thicknessMm)
  const measuredThicknessMm = round3(finite(shell.measuredThicknessMm, 0))
  const effectiveThicknessFromVolume = round3(2 * finite(shell.volumeMm3, finite(product.volumeMm3, 0)) / Math.max(1, finite(shell.surfaceAreaMm2, finite(product.surfaceAreaMm2, 0))))
  const uniform = shell.uniform !== false && Math.abs(measuredThicknessMm - nominalThicknessMm) <= 0.35
  const wall = shellStats(shell, thicknessMm)

  // 毛坯：优先 P0 blankEstimate；缺项时按表面积/中性层 × 1.05 修边系数估算
  const blankRaw = product.blankEstimate && typeof product.blankEstimate === 'object' ? product.blankEstimate : {}
  const surfaceAreaMm2 = finite(product.surfaceAreaMm2, finite(shell.surfaceAreaMm2, 0))
  const volumeMm3 = finite(product.volumeMm3, finite(shell.volumeMm3, 0))
  const density = finite(materialInfo.densityGCm3, 7.85)
  let blankAreaMm2 = finite(blankRaw.areaMm2, 0)
  let blankMethod = text(blankRaw.method)
  let blankConfidence = text(blankRaw.confidence)
  let blankAllowanceMm = finite(blankRaw.allowanceMm, 0)
  if (!(blankAreaMm2 > 0)) {
    blankAreaMm2 = surfaceAreaMm2 / 2 * 1.05
    blankMethod = 'surface-area/neutral-layer'
    blankConfidence = 'low'
    blankAllowanceMm = 4
    warningList.push('缺少前期毛坯估算，已按表面积/中性层估算毛坯，置信度低')
  }
  const shellBboxRaw = shell.bboxMm && typeof shell.bboxMm === 'object' ? shell.bboxMm : product.bboxMm
  const shellBbox = Array.isArray(shellBboxRaw)
    ? { x: finite(shellBboxRaw[0]), y: finite(shellBboxRaw[1]), z: finite(shellBboxRaw[2]) }
    : { x: finite(shellBboxRaw && shellBboxRaw.x), y: finite(shellBboxRaw && shellBboxRaw.y), z: finite(shellBboxRaw && shellBboxRaw.z) }
  const shellAspect = shellBbox.y > 0 ? shellBbox.x / shellBbox.y : 1
  const blankLengthMm = round2(finite(blankRaw.lengthMm, 0) > 0 ? finite(blankRaw.lengthMm, 0) : Math.sqrt(blankAreaMm2 * shellAspect))
  const blankWidthMm = round2(finite(blankRaw.widthMm, 0) > 0 ? finite(blankRaw.widthMm, 0) : (blankLengthMm > 0 ? blankAreaMm2 / blankLengthMm : 0))
  const blankEquivalentDiameterMm = round2(2 * Math.sqrt(blankAreaMm2 / Math.PI))
  const blankPerimeterMm = round2(2 * (blankLengthMm + blankWidthMm))
  const drawDepthMm = round4(finite(shell.drawDepthMm, finite(formingInfo.drawDepthMm, finite(shellBbox.z, 0))) || 0)
  const weightG = volumeMm3 > 0 ? round1(volumeMm3 / 1000 * density) : round1(finite(product.weightG, 0))

  // 拉深比：毛坯等效圆直径 / 冲头等效圆直径（冲头按外壳 bbox 内缩 2t 的投影面积换算）
  const punchX = Math.max(0, shellBbox.x - 2 * thicknessMm)
  const punchY = Math.max(0, shellBbox.y - 2 * thicknessMm)
  const punchAreaMm2 = punchX > 0 && punchY > 0 ? punchX * punchY : finite(blankRaw.projectedAreaMm2, blankAreaMm2)
  const punchEquivalentDiameterMm = round2(2 * Math.sqrt(Math.max(0, punchAreaMm2) / Math.PI))
  const drawRatio = punchEquivalentDiameterMm > 0 ? round3(blankEquivalentDiameterMm / punchEquivalentDiameterMm) : 0
  const drawLimit = DRAW_RATIO_TABLE[materialClass] || DRAW_RATIO_TABLE['carbon-steel']
  const limitingDrawRatio = round2(drawLimit.first)
  const drawCount = drawRatio > limitingDrawRatio ? Math.max(2, Math.ceil(Math.log(drawRatio) / Math.log(limitingDrawRatio)) + 1) : 1

  // 力（与 P2 hmold_forming_process.py 同口径）
  const tensileStrengthMPa = finite(materialInfo.tensileStrengthMPa, 215)
  const shearStrengthMPa = finite(materialInfo.shearStrengthMPa, 130)
  const safetyFactor = finite(rules.force && rules.force.safetyFactor, 1.3)
  const pressLoadRatio = clamp(finite(rules.force && rules.force.pressLoadRatio, 0.8), 0.5, 1)
  const strippingFactor = finite(rules.force && (rules.force.strippingFactor || (rules.force.stripping && rules.force.stripping.typicalFactor)), 0.06)
  const punchPerimeterMm = round2(2 * (Math.max(0, shellBbox.x - 2 * thicknessMm) + Math.max(0, shellBbox.y - 2 * thicknessMm)))
  const cylindricalDrawKn = Math.PI * punchEquivalentDiameterMm * thicknessMm * tensileStrengthMPa * Math.max(0, drawRatio - 0.7) / 1000
  const perimeterDrawKn = punchPerimeterMm * thicknessMm * tensileStrengthMPa * 0.8 / 1000
  const drawingKn = round2(Math.max(cylindricalDrawKn, perimeterDrawKn))
  const holderPressureTable = BLANK_HOLDER_PRESSURE_TABLE[materialClass] || BLANK_HOLDER_PRESSURE_TABLE['carbon-steel']
  const holderPressureRaw = finite(holderPressureTable.base, 2.2) * (1 + 0.15 * (1.5 - thicknessMm))
  const blankHolderPressureMPa = round3(clamp(holderPressureRaw, holderPressureTable.min, holderPressureTable.max))
  const holderAreaMm2 = round2(Math.max(0, blankAreaMm2 - punchAreaMm2))
  const blankHolderKn = round2(holderAreaMm2 * blankHolderPressureMPa / 1000)
  const blankingKn = round2(blankPerimeterMm * thicknessMm * shearStrengthMPa / 1000)
  const blankStrippingKn = round2(blankingKn * strippingFactor)
  const drawStrippingKn = round2(drawingKn * strippingFactor)
  const totalKn = round2(blankingKn + blankStrippingKn + drawingKn + blankHolderKn + drawStrippingKn)
  const pressTonnageT = round2(totalKn * safetyFactor / TONNAGE_KN_PER_T)
  const requiredLoadTonnageT = round2(totalKn / pressLoadRatio / TONNAGE_KN_PER_T)
  const dieRadiusTable = DIE_RADIUS_TABLE[materialClass] || DIE_RADIUS_TABLE['carbon-steel']
  const dieRadiusMm = round2(Math.min(dieRadiusTable.dieMaxT * thicknessMm, Math.max(dieRadiusTable.dieMinT * thicknessMm, 4 * thicknessMm)))
  const punchRadiusMm = round2(Math.min(dieRadiusTable.punchMaxT * thicknessMm, Math.max(dieRadiusTable.punchMinT * thicknessMm, 3 * thicknessMm)))
  const drawClearanceFactor = finite(DRAW_CLEARANCE_FACTOR[materialClass], 1.1)
  const drawClearanceMm = round4(thicknessMm * drawClearanceFactor)
  const clearancePct = finite(materialInfo.clearancePct, finite(rules.force && rules.force.clearancePct, 6))
  const blankingClearanceMm = round3(thicknessMm * clearancePct / 100)
  const energyJ = round1(totalKn * 1000 * drawDepthMm / 1000)

  // 模架：展开毛坯 + 单边余量；超标准档按最大档估算并写 warnings
  const marginMm = Math.max(DEFAULT_FORMING_MARGIN_MM, finite(rules.base && rules.base.marginMm, DEFAULT_FORMING_MARGIN_MM))
  const requiredWMm = round2(Math.max(250, blankLengthMm + 2 * marginMm, shellBbox.x + 200))
  const requiredLMm = round2(Math.max(250, blankWidthMm + 2 * marginMm, shellBbox.y + 200))
  const dieBases = resolveDieBases(api, warningList)
  const baseSelection = fitDieBase(dieBases, requiredWMm, requiredLMm, (item) => item.guidePostCount >= 4 ? 0 : 1)
  const entry = baseSelection.entry
  if (baseSelection.oversized) warningList.push('展开毛坯与成形结构超出标准模架最大档，已按 ' + text(entry.code) + ' 面积折算参考价，需供应商核价')
  const holderTravelMm = round3(drawDepthMm + thicknessMm + 1.5)
  const upperShoeMm = round2(Math.max(finite(entry.upperShoeMm, 35), Math.ceil(holderTravelMm + 12)))
  if (upperShoeMm > entry.upperShoeMm) warningList.push('上模座按压边限位行程配作至 ' + upperShoeMm + ' mm，须复核模架及价格')
  const lowerShoeMm = round2(finite(entry.lowerShoeMm, 42))
  const minSide = Math.min(finite(entry.wMm, 250), finite(entry.lMm, 200))
  const innerInset = clamp(round1(minSide * 0.06), 8, 30)
  const innerWMm = round1(finite(entry.wMm, 250) - 2 * innerInset)
  const innerLMm = round1(finite(entry.lMm, 200) - 2 * innerInset)
  const plateTable = plateThicknessEntry(Math.max(blankLengthMm, blankWidthMm), rules)
  const diePlateMm = round2(Math.max(plateTable.diePlateMm, 30, Math.ceil(drawDepthMm + thicknessMm + 20)))
  const punchHolderMm = round2(Math.max(plateTable.punchHolderMm, 25))
  const backingPlateMm = round2(Math.max(plateTable.backingPlateMm, 20))
  const blankHolderMm = round2(Math.max(plateTable.stripperPlateMm, 20))
  const ejectorPlateMm = 16
  const punchStockMm = round2(Math.max(20, diePlateMm * 0.7))
  const springGapMm = 60
  const closedHeightMm = round4(
    upperShoeMm + backingPlateMm + punchHolderMm + blankHolderMm
    + diePlateMm + backingPlateMm + lowerShoeMm + springGapMm + thicknessMm,
  )

  const shoeSteel = resolveSteel(api, 'Q235', warningList)
  const plateSteel = resolveSteel(api, '45', warningList)
  const workingSteel = resolveWorkingSteel(api, optsSafe, materialInfo, warningList)

  const plates = [
    makePlate({ id: 'upper-shoe', name: '上模座', role: 'upper-shoe', wMm: entry.wMm, lMm: entry.lMm, thicknessMm: upperShoeMm, steel: shoeSteel, quantity: 1, workFactor: 1, memo: true, note: '随标准模架成套采购，费用计入标准件「标准模架」行，避免重复计价' }),
    makePlate({ id: 'upper-backing', name: '上垫板', role: 'backing-plate', wMm: innerWMm, lMm: innerLMm, thicknessMm: backingPlateMm, steel: plateSteel, quantity: 1, workFactor: 1.15, note: '承受拉深凸模背压，硬度略低于工作件' }),
    makePlate({ id: 'punch-holder', name: '上固定板', role: 'punch-holder', wMm: innerWMm, lMm: innerLMm, thicknessMm: punchHolderMm, steel: plateSteel, quantity: 1, workFactor: 1.2, note: '拉深凸模安装孔按 H7 配合，精加工工时见工艺' }),
    makePlate({ id: 'blank-holder', name: '压边圈', role: 'blank-holder', wMm: innerWMm, lMm: innerLMm, thicknessMm: blankHolderMm, steel: workingSteel, quantity: 1, workFactor: 1.3, note: '压边防起皱，压边力 ' + blankHolderKn + ' kN / 比压 ' + blankHolderPressureMPa + ' MPa；弹簧与卸料螺钉布置见标准件' }),
    makePlate({ id: 'draw-die', name: '拉深凹模', role: 'die-plate', wMm: innerWMm, lMm: innerLMm, thicknessMm: diePlateMm, steel: workingSteel, quantity: 1, workFactor: 1.35, note: '凹模圆角 R' + dieRadiusMm + ' mm、单边拉深间隙 ' + drawClearanceMm + ' mm，表面抛光' }),
    makePlate({ id: 'lower-backing', name: '下垫板', role: 'backing-plate', wMm: innerWMm, lMm: innerLMm, thicknessMm: backingPlateMm, steel: plateSteel, quantity: 1, workFactor: 1.15, note: '落料/拉深让位与承压' }),
    makePlate({ id: 'ejector-plate', name: '顶件块', role: 'ejector-plate', wMm: round1(Math.min(innerWMm, blankLengthMm + 40)), lMm: round1(Math.min(innerLMm, blankWidthMm + 40)), thicknessMm: ejectorPlateMm, steel: workingSteel, quantity: 1, workFactor: 1.2, note: '拉深后顶件，顶出力按总力 5% 估算，顶杆/弹簧见标准件' }),
    makePlate({ id: 'lower-shoe', name: '下模座', role: 'lower-shoe', wMm: entry.wMm, lMm: entry.lMm, thicknessMm: lowerShoeMm, steel: shoeSteel, quantity: 1, workFactor: 1, memo: true, note: '随标准模架成套采购，费用计入标准件「标准模架」行，避免重复计价' }),
  ]

  // 工作件（凸模/落料/修边）：拉深凹模、压边圈、顶件块已在 plates 计价，此处只列凸模类，避免 BOM 重复
  const piercings = Array.isArray(product.openings) ? product.openings : []
  const piercingCount = piercings.length
  const circleCount = piercings.filter(row => row.shape === 'circle').length
  const openingShapes = [...new Set(piercings.map(row => row.shape))].map(shape => {
    const rows = piercings.filter(row => row.shape === shape)
    return {
      shape, count: rows.length, name: rows[0].name,
      perimeterMm: round4(rows.reduce((total, row) => total + finite(row.perimeterMm), 0)),
      areaMm2: round4(rows.reduce((total, row) => total + finite(row.areaMm2), 0)),
      minWidthMm: Math.min(...rows.map(row => finite(row.widthMm))),
      minHeightMm: Math.min(...rows.map(row => finite(row.heightMm))),
    }
  })
  const piercingNote = piercingCount
    ? '成形后冲 ' + piercingCount + ' 处开口，拉深工位封料，后冲模须另行设计'
    : '底部未检出配对贯通开口，后冲工位预留'
  const punches = []
  const blankPunchWeightKg = round2((blankLengthMm + 20) * (blankWidthMm + 20) * punchStockMm * STEEL_DENSITY_KG_PER_MM3)
  const blankPunchPrice = round2(blankPunchWeightKg * workingSteel.priceCnyPerKg * 1.5 + 180)
  punches.push({
    id: 'P1', name: '落料凸模', kind: 'blank', diameterMm: 0,
    widthMm: blankLengthMm, heightMm: blankWidthMm,
    lengthMm: round2(punchStockMm + punchHolderMm), quantity: 1,
    materialId: workingSteel.id, materialName: workingSteel.name, hardnessHRC: workingSteel.hardnessHRC,
    unit: '件', unitPriceCny: blankPunchPrice, priceCny: blankPunchPrice, station: 1,
    weightKg: round2(blankPunchWeightKg * 1.35),
    note: '落料刃口按展开毛坯 ' + blankLengthMm + '×' + blankWidthMm + ' mm 加工，材料 + 粗加工参考价',
  })
  const drawPunchWeightKg = round2(Math.max(0.2, (shellBbox.x + 15) * (shellBbox.y + 15) * (drawDepthMm + 40) * STEEL_DENSITY_KG_PER_MM3 * 0.65))
  const drawPunchPrice = round2(drawPunchWeightKg * workingSteel.priceCnyPerKg * 1.5 + 180)
  punches.push({
    id: 'P2', name: '拉深凸模', kind: 'draw', diameterMm: 0,
    widthMm: round4(shellBbox.x - 2 * drawClearanceMm), heightMm: round4(shellBbox.y - 2 * drawClearanceMm),
    lengthMm: round4(drawDepthMm + thicknessMm + blankHolderMm + springGapMm + punchHolderMm), quantity: 1,
    materialId: workingSteel.id, materialName: workingSteel.name, hardnessHRC: workingSteel.hardnessHRC,
    unit: '件', unitPriceCny: drawPunchPrice, priceCny: drawPunchPrice, station: 2,
    weightKg: round2(drawPunchWeightKg * 1.35),
    note: '拉深深度 ' + drawDepthMm + ' mm，直壁按口沿等距偏置，局部型面按产品配作，平底直壁件建议凸模圆角 R' + punchRadiusMm + ' mm',
  })
  const trimPunchPrice = round2(40 + blankPerimeterMm * 0.8 + blankAreaMm2 * 0.02)
  punches.push({
    id: 'P3', name: '修边凸模', kind: 'trim', diameterMm: 0,
    widthMm: blankLengthMm, heightMm: blankWidthMm,
    lengthMm: round2(punchStockMm + punchHolderMm), quantity: 1,
    materialId: workingSteel.id, materialName: workingSteel.name, hardnessHRC: workingSteel.hardnessHRC,
    unit: '件', unitPriceCny: trimPunchPrice, priceCny: trimPunchPrice, station: 2,
    weightKg: round2(blankPunchWeightKg),
    note: '修边余量 ' + (blankAllowanceMm || 4) + ' mm，' + piercingNote,
  })

  // 标准件：模架成套 + 导柱导套 + 压边/顶件弹簧 + 紧固销钉
  const standardParts = []
  const dieBaseBrand = text(entry.brand) || 'GB/T 2851-2008'
  standardParts.push({
    id: 'die-base', no: 1, category: 'die-base', name: '标准模架（上下模座 + 导柱导套）',
    spec: [dieBaseBrand, text(entry.code)].filter(Boolean).join(' ') + ' · ' + round1(finite(entry.hMm, 0)) + ' mm',
    standard: dieBaseBrand, material: text(entry.material) || 'Q235/45#',
    quantity: 1, unit: '套', unitPriceCny: round2(finite(entry.priceCny, 0)), priceCny: round2(finite(entry.priceCny, 0)),
    matched: entry.seriesId !== 'custom', note: '模架成套采购价（含上下模座与导柱导套）；工作板与凸模另计',
  })
  const pushPart = (category, query, quantity, fallbackId) => {
    const part = findPart(api, category, query, fallbackId, warningList)
    if (!part) return
    const qty = Math.max(1, Math.round(finite(quantity, 1)))
    const unitPrice = round2(part.unitPriceCny)
    standardParts.push({
      id: (part.id || category) + '-' + (standardParts.length + 1),
      no: standardParts.length + 1,
      category,
      name: part.name,
      spec: part.spec,
      standard: part.standard,
      material: part.material,
      quantity: qty,
      unit: part.unit || '件',
      unitPriceCny: unitPrice,
      priceCny: round2(unitPrice * qty),
      matched: part.matched !== false,
      note: '',
    })
  }
  const guideDia = round2(finite(entry.guidePostDiaMm, 25))
  const guideCount = Math.max(2, Math.round(finite(entry.guidePostCount, 2)))
  pushPart('guide-post', { diameterMm: guideDia, limit: 6 }, guideCount, 'GP-30-200')
  pushPart('guide-bushing', { diameterMm: guideDia, limit: 6 }, guideCount, 'GB-30-58')
  // 压边圈弹簧按压边力选：单支约 0.8 kN 工作载荷，至少 4 支
  const springCount = clamp(Math.ceil(blankHolderKn / 0.8), 4, 12)
  pushPart('die-spring', { diameterMm: holderTravelMm < 18 ? 30 : 40, limit: 10 }, springCount, 'DS-30-80')
  const screwCount = clamp(Math.round((finite(entry.wMm, 315) + finite(entry.lMm, 250)) / 45), 8, 24)
  pushPart('screw', { diameterMm: 12, limit: 8 }, screwCount, 'SC-M12-40')
  const dowelCount = clamp(Math.round((finite(entry.wMm, 315) + finite(entry.lMm, 250)) / 110), 4, 10)
  pushPart('dowel-pin', { diameterMm: 8, limit: 8 }, dowelCount, 'DP-8')
  pushPart('stripper-bolt', { diameterMm: 10, limit: 6 }, 4, 'SB-M10')
  pushPart('limit-block', { limit: 6 }, 2, 'LB-30-50')

  const press = pickPress({
    requiredTonnageT: pressTonnageT,
    entry,
    closedHeightMm,
    override: finite(optsSafe.pressTonnageT, 0),
    rules,
    warnings: warningList,
  })

  const lifeTable = rules.dieLife && Object.keys(rules.dieLife).length ? rules.dieLife : {
    standard: { id: 'standard', label: '标准寿命（约 30 万冲次）', shots: 300000 },
    long: { id: 'long', label: '长寿命（约 100 万冲次）', shots: 1000000 },
  }
  const life = lifeTable[text(optsSafe.dieLife)] || lifeTable.standard || { id: 'standard', label: '标准寿命（约 30 万冲次）', shots: 300000 }
  const lifeShots = finite(life.shots || life.strokes, 300000)
  const platesCny = round2(plates.reduce((sum, plate) => sum + finite(plate.priceCny, 0), 0))
  const punchesCny = round2(punches.reduce((sum, punch) => sum + finite(punch.priceCny, 0), 0))
  const standardPartsCny = round2(standardParts.reduce((sum, part) => sum + finite(part.priceCny, 0), 0))
  const bomTotalCny = round2(platesCny + punchesCny + standardPartsCny)

  const processPlan = {
    operations: [
      { seq: 1, id: 'blank', name: '落料', station: 1, note: '毛坯 ' + blankLengthMm + '×' + blankWidthMm + ' mm（' + blankMethodText(blankMethod) + '，置信度 ' + confidenceText(blankConfidence) + '）' },
      { seq: 2, id: 'draw', name: '拉深', station: 2, note: '拉深深度 ' + drawDepthMm + ' mm、拉深比 ' + drawRatio + '（极限 ' + limitingDrawRatio + '，' + drawCount + ' 次），压边力 ' + blankHolderKn + ' kN' },
      { seq: 3, id: 'trim', name: '修边', station: 2, note: '修边余量 ' + (blankAllowanceMm || 4) + ' mm，修边凸模与凹模配作' },
      { seq: 4, id: 'pierce', name: '冲孔', station: 2, note: piercingNote },
      { seq: 5, id: 'inspect', name: '检验', station: 2, note: '首件拉深高度、壁厚减薄、圆角与外观检查' },
    ],
    companionOperations: [],
    stationCount: 2,
  }

  const risks = []
  const pushRisk = (severity, code, title, detail, suggestion) => risks.push({ severity, code, title, detail, suggestion })
  if (!uniform) pushRisk('high', 'non-uniform-wall', '壁厚非均匀，不能直接当等料厚钣金',
    '外壳壁厚采样 ' + wall.min + '–' + wall.max + ' mm（面积加权中位 ' + round2(finite(shell.measuredThicknessMm, wall.median))
    + ' mm，样本 ' + wall.sampleCount + '），名义料厚按 ' + thicknessSourceLabel(thicknessSource) + ' ' + thicknessMm + ' mm 取用；该三维模型可能是热仿真/装配简化实体，非真实料厚。',
    '提供实际料厚/展开图；模具结构、拉深力与间隙只按名义板厚 ' + thicknessMm + ' mm 估算，正式开模前必须复核或改用压铸/机加/注塑工艺')
  pushRisk('medium', 'blank-estimate-low', '展开毛坯为面积/中性层估算',
    '毛坯 ' + blankLengthMm + '×' + blankWidthMm + ' mm、面积 ' + blankAreaMm2 + ' mm²，方法 ' + blankMethodText(blankMethod)
    + '、置信度 ' + confidenceText(blankConfidence) + '、修边余量 ' + (blankAllowanceMm || 4) + ' mm；矩形近似未逐段还原法兰与让位。',
    '按工艺展开图或 DIN 6935 复核毛坯尺寸与修边余量，首件试模后修正')
  pushRisk('medium', 'formed-shell-assumption', '三维成形件按深拉深假设',
    '输入为「' + (text(product.componentName) || text(formingInfo.targetComponent) || '下盖') + '」外壳，按深拉深/冲压路线估算；'
    + '拉深深度 ' + drawDepthMm + ' mm、拉深比 ' + drawRatio + '、极限 ' + limitingDrawRatio + '，' + (drawCount === 1 ? '单次拉深可行' : '需 ' + drawCount + ' 次拉深') + '。',
    '确认成形工序、料厚与展开图；若实际是压铸/机加/塑料件，请改用对应工艺重新分析')
  if (piercingCount) pushRisk('medium', 'forming-piercings', '后冲工位需要独立设计', piercingNote, '核对成形件定位基准与后冲间隙')
  else pushRisk('low', 'forming-no-holes', '外壳未识别到轴向通孔',
    '外壳实体上没有整圆轴向通孔，冲孔工位只预留、本方案不生成冲孔凸模；内部实体的孔/缺口未纳入。',
    '需要冲孔时提供带孔单件三维模型或二维工序图，并在分析后人工补充孔位与冲孔凸模')
  pushRisk('low', 'press-shut-height', '压力机档位由装模高度决定',
    '按总力只需 ' + round2(requiredLoadTonnageT) + ' T 档，但成形模闭合高度 ' + closedHeightMm + ' mm 需要 ' + press.tonnageT + ' T 档（' + press.model
    + '，装模高度 ' + press.shutHeightMinMm + '–' + press.shutHeightMm + ' mm）；公称力利用率约 ' + round2(press.tonnageT > 0 ? totalKn / (press.tonnageT * TONNAGE_KN_PER_T) * 100 : 0) + '%。',
    '投产前核对工厂压力机装模高度与台面，必要时加垫板或改选闭式压力机')

  const assumptions = [
    '目标组件：' + (text(product.componentName) || text(formingInfo.targetComponent) || '下盖') + ' 外壳实体（已按最大面域选外壳、忽略 '
      + finite(formingInfo.ignoredSolids, shell.ignoredSolidCount) + ' 个内部实体）；成形件按深拉深/冲压假设',
    '板厚 ' + thicknessMm + ' mm 来源 ' + thicknessSourceLabel(thicknessSource) + '，外壳壁厚采样 ' + wall.min + '–' + wall.max
      + ' mm、面积加权中位 ' + wall.median + ' mm' + (uniform ? '（判定均匀）' : '（判定非均匀）')
      + '；拉深力/间隙/模板厚度按名义料厚计算，非均匀壁厚只作风险标注',
    '毛坯 ' + blankLengthMm + '×' + blankWidthMm + ' mm、面积 ' + blankAreaMm2 + ' mm²、等效圆直径 ' + blankEquivalentDiameterMm
      + ' mm；方法 ' + blankMethodText(blankMethod) + '、置信度 ' + confidenceText(blankConfidence) + '、修边余量 ' + (blankAllowanceMm || 4) + ' mm',
    '工艺判定：非平面壳体且拉深深度 ' + drawDepthMm + ' mm > max(3t, 3 mm)，按深拉深成形模处理；拉深比 ' + drawRatio
      + '（毛坯/冲头等效圆直径 ' + blankEquivalentDiameterMm + '/' + punchEquivalentDiameterMm + ' mm），极限首次拉深比 ' + limitingDrawRatio + '，估算 ' + drawCount + ' 次拉深',
    '拉深力取圆筒公式与冲头周长公式较大值：' + drawingKn + ' kN；压边比压 ' + blankHolderPressureMPa + ' MPa（' + materialClass
      + ' 经验区间 ' + holderPressureTable.min + '–' + holderPressureTable.max + ' MPa）× 压边面积 ' + holderAreaMm2 + ' mm² = ' + blankHolderKn + ' kN',
    '冲裁力 ' + blankingKn + ' kN（落料/修边周长 ' + blankPerimeterMm + ' mm × 板厚 × 抗剪强度 ' + shearStrengthMPa
      + ' MPa / 1000）；卸料力按冲裁/拉深力 ' + round2(strippingFactor * 100) + '%；总力 ' + totalKn
      + ' kN 按落料工位 + 拉深工位保守叠加（两工位同行程），× 安全系数 ' + safetyFactor + ' 得 ' + pressTonnageT + ' T',
    '压力机按总力 × 安全系数与公称力利用率 ' + round2(pressLoadRatio * 100) + '% 校核，再按模架台面与闭合高度 ' + closedHeightMm
      + ' mm 选 ' + press.tonnageT + ' T ' + press.model + '；实际以工厂设备参数为准',
    '模架 ' + [dieBaseBrand, text(entry.code)].filter(Boolean).join(' ') + ' 按展开毛坯 + 单边余量 ' + marginMm
      + ' mm 选标准档（成套采购，费用计入标准件）；工作板与凸模按料费 + 备料粗加工估算，精加工/热处理工时在报价单列',
    '拉深凹模圆角 R' + dieRadiusMm + ' mm、凸模圆角 R' + punchRadiusMm + ' mm、单边拉深间隙 ' + drawClearanceMm + ' mm（' + drawClearanceFactor
      + '×t）；落料单边间隙 ' + blankingClearanceMm + ' mm（材料系数 ' + clearancePct + '%）；回弹/起皱/拉裂只做经验校核',
    '订单量 ' + Math.max(1, Math.round(finite(optsSafe.quantity, 20000))) + ' 件，模具费按整套报价，单件摊销仅供报价参考；报价是参数化估算，不是厂商报价单',
    '本方案为解析式工程估算，未做有限元仿真、材料流动/回弹补偿、成形极限、模具应力与疲劳分析，也未取得真实试模数据；二维图纸与三维模型为参考图',
  ]

  const keySpecs = [
    '目标件 ' + (text(product.componentName) || '下盖') + ' 外壳，成形件 / 深拉深',
    '外壳轮廓尺寸 ' + round4(shellBbox.x) + '×' + round4(shellBbox.y) + '×' + round4(shellBbox.z) + ' mm，拉深深度 ' + drawDepthMm
      + ' mm，表面积 ' + round1(surfaceAreaMm2) + ' mm²，体积 ' + round1(volumeMm3) + ' mm³',
    '板厚 ' + thicknessMm + ' mm（来源 ' + thicknessSourceLabel(thicknessSource) + '）；壁厚采样 ' + wall.min + '–' + wall.max
      + ' mm（中位 ' + wall.median + ' mm）' + (uniform ? '' : '，非等料厚'),
    '毛坯 ' + blankLengthMm + '×' + blankWidthMm + ' mm（面积 ' + blankAreaMm2 + ' mm²，' + blankMethodText(blankMethod) + '，置信度 ' + confidenceText(blankConfidence) + '）',
    '材料 ' + (materialInfo.displayName || materialInfo.name || materialInfo.id) + '：抗拉 ' + tensileStrengthMPa + ' MPa / 抗剪 ' + shearStrengthMPa + ' MPa',
    '拉深比 ' + drawRatio + ' < 极限 ' + limitingDrawRatio + ' → ' + drawCount + ' 次拉深；拉深力 ' + drawingKn + ' kN、压边力 ' + blankHolderKn + ' kN',
    '落料/修边冲裁力 ' + blankingKn + ' kN、卸料 ' + round2(blankStrippingKn + drawStrippingKn) + ' kN，总力 ' + totalKn + ' kN（保守叠加）',
    '压力机 ' + press.tonnageT + ' T ' + press.model + '（力只需 ' + round2(requiredLoadTonnageT) + ' T 档，档位由闭合高度 ' + closedHeightMm + ' mm 决定）',
    '模架 ' + [dieBaseBrand, text(entry.code)].filter(Boolean).join(' ') + '，' + round1(finite(entry.wMm)) + '×' + round1(finite(entry.lMm)) + ' mm；' + plates.length + ' 块模板 / ' + punches.length + ' 个工作凸模',
    'BOM：板件 ' + plates.length + ' 项、凸模 ' + punches.length + ' 项、标准件 ' + standardParts.length + ' 项，合计 ' + bomTotalCny + ' 元',
  ]

  const design = {
    schema: DESIGN_SCHEMA,
    part: {
      name: text(product.name) || text(source.name) || '成形件',
      processType: 'deep-draw',
      formed: true,
      componentName: text(product.componentName) || text(formingInfo.targetComponent) || '下盖',
      materialId: materialInfo.id,
      materialName: materialInfo.displayName || materialInfo.name || materialInfo.id,
      materialClass,
      materialClassLabel: text(materialInfo.materialClassLabel) || materialClass,
      thicknessMm,
      thicknessSource,
      thicknessMethod: thicknessSourceLabel(thicknessSource),
      nominalThicknessMm,
      measuredThicknessMm,
      effectiveThicknessMm: thicknessMm,
      uniform,
      nonUniformWall: !uniform,
      wallThicknessRangeMm: wall,
      drawDepthMm,
      shellBboxMm: [round4(shellBbox.x), round4(shellBbox.y), round4(shellBbox.z)],
      shellVolumeMm3: round1(volumeMm3),
      shellSurfaceAreaMm2: round1(surfaceAreaMm2),
      blankLengthMm,
      blankWidthMm,
      blankAreaMm2: round2(blankAreaMm2),
      blankEquivalentDiameterMm,
      blankEstimate: {
        areaMm2: round2(blankAreaMm2),
        lengthMm: blankLengthMm,
        widthMm: blankWidthMm,
        equivalentDiameterMm: blankEquivalentDiameterMm,
        method: blankMethod || 'surface-area/neutral-layer',
        confidence: blankConfidence || 'low',
        allowanceMm: blankAllowanceMm || 4,
      },
      weightG,
      volumeMm3: round1(volumeMm3),
      flatAreaMm2: round2(blankAreaMm2),
      flatPerimeterMm: blankPerimeterMm,
      holeCount: circleCount,
      circleCount,
      openingCount: piercingCount,
      profileCount: piercingCount - circleCount,
      openingShapes,
      openingPerimeterMm: round4(openingShapes.reduce((total, row) => total + row.perimeterMm, 0)),
      minProfileWidthMm: 0,
      flatPattern: {
        source: 'step-forming',
        mode: 'formed-shell-blank',
        developed: true,
        lengthMm: blankLengthMm,
        widthMm: blankWidthMm,
        thicknessMm,
        measuredThicknessMm,
        webWidthMm: 0,
        flangeBottomMm: 0,
        flangeTopMm: 0,
        bendCount: 0,
        note: '成形件毛坯按表面积/中性层估算（' + blankMethodText(blankMethod) + '，置信度 ' + confidenceText(blankConfidence)
          + '），含修边余量 ' + (blankAllowanceMm || 4) + ' mm；不是真实展开图，需工艺复核',
      },
      developed: true,
      bendCount: 0,
      bboxMm: { x: round4(shellBbox.x), y: round4(shellBbox.y), z: round4(shellBbox.z) },
      outline: [[-round2(blankLengthMm / 2), -round2(blankWidthMm / 2)], [round2(blankLengthMm / 2), -round2(blankWidthMm / 2)],
        [round2(blankLengthMm / 2), round2(blankWidthMm / 2)], [-round2(blankLengthMm / 2), round2(blankWidthMm / 2)]],
      features: { hole: circleCount, slot: 0, notch: 0, pocket: 0, opening: piercingCount },
      shell: {
        componentName: text(product.componentName) || text(formingInfo.targetComponent) || '下盖',
        bboxMm: [round4(shellBbox.x), round4(shellBbox.y), round4(shellBbox.z)],
        volumeMm3: round1(volumeMm3),
        surfaceAreaMm2: round1(surfaceAreaMm2),
        drawDepthMm,
        nominalThicknessMm,
        measuredThicknessMm,
        effectiveThicknessMm: thicknessMm,
        effectiveThicknessFromVolumeMm: effectiveThicknessFromVolume,
        thicknessSamples: Array.isArray(shell.thicknessSamples) ? shell.thicknessSamples.slice() : [],
        uniform,
        wallThicknessRangeMm: wall,
        volumeAreaRatio: round3(finite(shell.volumeAreaRatio, volumeMm3 / Math.max(1, surfaceAreaMm2))),
      },
    },
    dieType: {
      id: FORMING_DIE_TYPE_ID,
      name: FORMING_DIE_TYPE_NAME,
      label: FORMING_DIE_TYPE_NAME,
      reason: '成形件判定 deep-draw：非平面壳体、拉深深度 ' + drawDepthMm + ' mm > max(3t, 3 mm)，按两工位拉深模估算落料 + 拉深 + 修边/冲孔',
      stationCount: 2,
      category: 'forming',
    },
    processPlan,
    strip: {
      mode: 'none',
      widthMm: 0,
      pitchMm: 0,
      bridgeMm: 0,
      edgeMm: 0,
      rowCount: 1,
      utilizationPct: 0,
      materialWeightPer1000Kg: 0,
      coilWidthMm: 0,
      stages: [],
      note: '成形模按单张毛坯落料 + 拉深，不使用条料排样',
    },
    clearance: {
      punchingMm: blankingClearanceMm,
      factorPct: clearancePct,
      bendingMm: drawClearanceMm,
      bendingFactor: drawClearanceFactor,
      drawingMm: drawClearanceMm,
      drawClearanceFactor,
      dieRadiusMm,
      punchRadiusMm,
      basis: '落料单边间隙 = t × 材料系数 ' + clearancePct + '%；拉深单边间隙 = t × ' + drawClearanceFactor,
      note: '拉深间隙按单边计，凹模圆角 R' + dieRadiusMm + ' mm、凸模圆角 R' + punchRadiusMm + ' mm；回弹与起皱需试模修正',
    },
    force: {
      shearingKn: blankingKn,
      blankingKn,
      shearPerimeterMm: blankPerimeterMm,
      shearStrengthMPa,
      strippingKn: round2(blankStrippingKn + drawStrippingKn),
      strippingFactor,
      bendingKn: 0,
      drawingKn,
      drawForceCylindricalKn: round2(cylindricalDrawKn),
      drawForcePerimeterKn: round2(perimeterDrawKn),
      blankHolderKn,
      blankHolderPressureMPa,
      holderAreaMm2,
      drawRatio,
      limitingDrawRatio,
      drawCount,
      drawDepthMm,
      punchEquivalentDiameterMm,
      blankEquivalentDiameterMm,
      pressLoadRatio,
      totalKn,
      requiredLoadTonnageT,
      pressTonnageT,
      safetyFactor,
      energyJ,
      method: '拉深力取圆筒公式与周长公式较大值；压边力 = 压边面积 × 比压；总力按落料 + 拉深两工位保守叠加 × 安全系数选压力机',
      calculation: [
        '拉深力（圆筒）F = π × d_punch × t × σb × (D_blank/d_punch − 0.7) / 1000 = ' + round2(cylindricalDrawKn) + ' kN',
        '拉深力（周长）F = L_punch × t × σb × 0.8 / 1000 = ' + round2(perimeterDrawKn) + ' kN，取较大值 ' + drawingKn + ' kN',
        '压边力 F_BH = (A_blank − A_punch) × p / 1000 = ' + holderAreaMm2 + ' × ' + blankHolderPressureMPa + ' / 1000 = ' + blankHolderKn + ' kN',
        '冲裁力 F_blank = L_blank × t × τ / 1000 = ' + blankPerimeterMm + ' × ' + thicknessMm + ' × ' + shearStrengthMPa + ' / 1000 = ' + blankingKn + ' kN',
        '总力 = 冲裁 + 卸料 + 拉深 + 压边 = ' + totalKn + ' kN（落料与拉深两工位同行程保守叠加）',
      ],
    },
    dieBase: {
      seriesId: text(entry.seriesId) || 'GB-T2851-1',
      seriesName: text(entry.seriesName) || '后侧导柱模架',
      brand: dieBaseBrand,
      code: text(entry.code) || (finite(entry.wMm) + '×' + finite(entry.lMm)),
      wMm: round1(finite(entry.wMm)),
      lMm: round1(finite(entry.lMm)),
      hMm: round1(finite(entry.hMm)),
      upperShoeMm,
      lowerShoeMm,
      guidePostDiaMm: round2(finite(entry.guidePostDiaMm, 25)),
      guidePostCount: Math.round(finite(entry.guidePostCount, 2)),
      material: text(entry.material) || 'Q235/45#',
      weightKg: round1(finite(entry.weightKg)),
      priceCny: round2(finite(entry.priceCny)),
      closingHeightMm: closedHeightMm,
      springGapMm, rotationDeg: entry.rotated ? 90 : 0,
      requiredWMm,
      requiredLMm,
      marginMm,
      oversized: baseSelection.oversized === true,
      dieType: FORMING_DIE_TYPE_ID,
      structureType: 'forming',
      purchase: true,
      standardClosingHeightMm: round1(finite(entry.hMm, 0)),
      note: '成形模按展开毛坯 + 单边余量 ' + marginMm + ' mm 选标准模架（目录标准闭合高度 ' + round1(finite(entry.hMm, 0))
        + ' mm，本方案板叠闭合高度 ' + closedHeightMm + ' mm）；上下模座与导柱导套随模架供货，不重复计板件料费',
    },
    plates,
    punches,
    bends: [],
    standardParts,
    press,
    dieLife: { id: text(life.id) || text(optsSafe.dieLife) || 'standard', label: text(life.label) || '标准寿命（约 30 万冲次）', shots: lifeShots },
    precision: {
      id: text(optsSafe.precision) || 'standard',
      label: text(optsSafe.precision) === 'high' ? '高精度' : (text(optsSafe.precision) === 'precision' ? '精密级' : '普通级'),
      toleranceGrade: text(optsSafe.toleranceGrade) || 'normal',
      toleranceBand: text(optsSafe.toleranceGrade) === 'fine' ? 'IT6–IT8' : 'IT8–IT10',
    },
    material: {
      id: materialInfo.id,
      name: materialInfo.name,
      displayName: materialInfo.displayName || materialInfo.name,
      materialClass,
      materialClassLabel: text(materialInfo.materialClassLabel) || materialClass,
      densityGCm3: density,
      shearStrengthMPa,
      tensileStrengthMPa,
      clearancePct,
      priceCnyPerKg: finite(materialInfo.priceCnyPerKg, 23),
      matched: materialInfo.matched !== false,
    },
    bom: {
      platesCny,
      punchesCny,
      standardPartsCny,
      totalCny: bomTotalCny,
      plateCount: plates.length,
      punchCount: punches.length,
      standardPartCount: standardParts.length,
    },
    bomTotalCny,
    keySpecs,
    summary: {
      oneLiner: (materialInfo.id || 'AL5052') + ' ' + thicknessMm + ' mm ' + (text(product.componentName) || '下盖') + ' 深拉深件 · 拉深深度 '
        + drawDepthMm + ' mm · 毛坯 ' + blankLengthMm + '×' + blankWidthMm + ' mm · ' + FORMING_DIE_TYPE_NAME + ' · ' + press.tonnageT + ' T',
      keySpecs,
    },
    assumptions,
    warnings: [],
    forming: {
      processType: 'deep-draw',
      drawDepthMm,
      drawRatio,
      limitingDrawRatio,
      drawCount,
      blankMethod: blankMethod || 'surface-area/neutral-layer',
      blankConfidence: blankConfidence || 'low',
      uniform,
      measuredThicknessMm,
      wallThicknessRangeMm: wall,
      structureType: 'forming',
    },
  }
  const finalWarnings = uniqueWarnings([...warningList, ...uniqueWarnings(warningList)].filter(Boolean))
  design.warnings = finalWarnings
  return { design, risks, warnings: finalWarnings }
}
