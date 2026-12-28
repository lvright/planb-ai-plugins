/**
 * 模具方案设计：由产品分析、订单参数与标准件目录推导一套自洽的注射模结构。
 *
 * 只做工程估算：腔数、模架、镶件、浇注、冷却、顶出、标准件与注塑机互相校核；
 * 价格来自标准件目录，目录缺项时按参考价兜底并在 warnings 里标注。真实生产仍需
 * 模流分析、干涉检查与供应商报价复核，design.assumptions 会写清估算口径。
 */
import fs from 'node:fs'

const SCHEMA = 'planb-mold/design/v1'

export const DEFAULT_OPTIONS = Object.freeze({
  material: 'ABS',
  cavityCount: 0,
  gateType: 'auto',
  moldBaseSeries: 'auto',
  precision: 'standard',
  quantity: 50000,
  region: 'shenzhen',
  texture: 'none',
  thicknessMm: 0,
  machining: 'standard',
  trialShots: 200,
  toleranceGrade: 'normal',
  hotRunner: false,
  slider: 'auto',
  insertMode: 'auto',
  machineTonnageT: 0,
  productType: 'auto',
  draftCompensation: true,
  draftAngleDeg: 0,
  detail: 'machining',
  build2d: true,
  build3d: true,
  buildPdf: true,
  currency: 'CNY',
})

export const PLASTIC_IDS = ['ABS', 'PP', 'PC', 'PA66', 'POM', 'PBT', 'PMMA', 'PE', 'PS', 'PVC', 'TPE', 'PA6-GF30']

const OPTION_ENUMS = {
  gateType: ['auto', 'side', 'pin-point', 'hot-runner'],
  moldBaseSeries: ['auto', 'LKM-ACI', 'LKM-AII', 'LKM-DCI', 'FUTABA-SB', 'HASCO-A', 'DME-A'],
  precision: ['standard', 'precision', 'high'],
  texture: ['none', 'mt11010', 'vdi3400', 'etching'],
  machining: ['standard', 'fast'],
  toleranceGrade: ['normal', 'fine'],
  slider: ['auto', 'none', 'required'],
  insertMode: ['auto', 'integral', 'insert'],
  detail: ['machining', 'schematic'],
  productType: ['auto', 'general', 'gear', 'shaft', 'sheet-metal', 'bottle', 'tube', 'film', 'seal', 'electronics', 'assembly'],
}

const CAVITY_COUNT_CHOICES = [1, 2, 4, 8]

const SERIES_NAMES = {
  'LKM-ACI': '大水口 ACI',
  'LKM-AII': '细水口 AII',
  'LKM-DCI': '简化细水口 DCI',
  'FUTABA-SB': 'FUTABA 标准 SB',
  'HASCO-A': 'HASCO A 型',
  'DME-A': 'DME A 型',
}

const SERIES_BRANDS = {
  'LKM-ACI': '龙记 LKM',
  'LKM-AII': '龙记 LKM',
  'LKM-DCI': '龙记 LKM',
  'FUTABA-SB': '双叶 FUTABA',
  'HASCO-A': 'HASCO',
  'DME-A': 'DME',
}

const GATE_LABELS = { direct: '直浇口', side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }
const OPTION_LABELS = {
  material: '材料',
  cavityCount: '型腔数',
  gateType: '浇口类型',
  moldBaseSeries: '模架系列',
  precision: '精度等级',
  region: '地区',
  texture: '外观处理',
  machining: '加工方式',
  trialShots: '试模次数',
  thicknessMm: '板厚',
  toleranceGrade: '尺寸精度',
  hotRunner: '热流道',
  draftCompensation: '拔模补偿',
  draftAngleDeg: '拔模角',
  slider: '滑块策略',
  insertMode: '镶件方式',
  machineTonnageT: '注塑机吨位',
  productType: '产品类型',
  detail: '几何精细度',
  build2d: '二维图纸',
  build3d: '三维装配',
  buildPdf: '打印版图纸',
  quantity: '订单数量',
  currency: '币种',
}

const THREE_PLATE_SERIES = ['LKM-DCI']

/** 模架板叠固定顺序（自下而上），与 catalog 的 plateDetails、加工计划 plateId 对齐。 */
const BASE_PLATE_DEFS = [
  { key: 'bottomClampMm', id: 'bottom-clamp', name: '动模座板（底板）', role: 'clamp' },
  { key: 'ejectorRetainerMm', id: 'ejector-retainer', name: '顶针固定板', role: 'ejector' },
  { key: 'ejectorPlateMm', id: 'ejector-plate', name: '顶针推板', role: 'ejector' },
  { key: 'spacerMm', id: 'spacer', name: '方铁（垫块）', role: 'spacer' },
  { key: 'supportPlateMm', id: 'support-plate', name: '支承板', role: 'support' },
  { key: 'corePlateMm', id: 'core-plate', name: '动模板（B 板）', role: 'core' },
  { key: 'cavityPlateMm', id: 'cavity-plate', name: '定模板（A 板）', role: 'cavity' },
  { key: 'topClampMm', id: 'top-clamp', name: '定模座板（面板）', role: 'clamp' },
]
const BASE_PLATE_ROLE_TO_KEY = Object.fromEntries(BASE_PLATE_DEFS.map((item) => [item.id, item.key]))
const RETURN_PIN_SERIES_MM = [12, 16, 20, 25, 30]
const SCREW_HEAD_DIA_TABLE = { 6: 10, 8: 13, 10: 16, 12: 18, 16: 24, 20: 30, 24: 36 }
const SCREW_PITCH_TABLE = { 6: 1, 8: 1.25, 10: 1.5, 12: 1.75, 16: 2, 20: 2.5, 24: 3 }

const FALLBACK_PLASTIC = {
  id: 'ABS',
  name: 'ABS',
  shrinkagePct: { min: 0.4, max: 0.7, typical: 0.5 },
  densityGCm3: 1.05,
  minWallMm: 1.2,
  recommendedWallMm: 2.2,
  maxWallMm: 4.0,
  minDraftDeg: 1.0,
  cavityPressureMPa: 35,
  gateType: 'side',
  meltTempC: 230,
  moldTempC: 60,
  cycleSeconds: 25,
}

const FALLBACK_STEEL = {
  id: 'P20',
  name: 'P20（1.2311）',
  priceCnyPerKg: 18,
  hardnessHRC: '28-32',
  preHardened: true,
  heatTreatment: null,
  usage: '中批通用',
}

const RULES_FALLBACK = {
  cavityCountThresholds: [
    { minQuantity: 300000, preferred: [8, 4, 2, 1] },
    { minQuantity: 80000, preferred: [4, 2, 1] },
    { minQuantity: 0, preferred: [1] },
  ],
  layouts: {
    '1': { cols: 1, rows: 1, layout: '1x1' },
    '2': { cols: 2, rows: 1, layout: '2x1' },
    '4': { cols: 2, rows: 2, layout: '2x2' },
    '8': { cols: 4, rows: 2, layout: '4x2' },
  },
  machineTonnagesT: [30, 50, 80, 100, 125, 160, 200, 250, 300, 350, 400, 500, 630, 800, 1000, 1250, 1600, 2000],
  ejectorPinDiametersMm: [2.5, 3, 4, 5, 6, 8],
  coolingDiametersMm: [8, 10, 12, 14],
  insert: { minMarginMm: 20, maxMarginMm: 45, depthClearanceMm: 12, backingMm: 10, coreBackingMm: 5, plateEdgeMm: 30 },
  ejector: { minCount: 4, maxCount: 24, springCount: 4, koHoleDiaMm: 32, koHoleCount: 2 },
  cooling: { distanceFactor: 1.8, pitchFactor: 3.0, minPasses: 2 },
  venting: { depthMm: 0.03, widthMm: 6, minCount: 4, maxCount: 8 },
  gating: { minRunnerDiameterMm: 5, maxRunnerDiameterMm: 12, gateDepthFactor: 0.6, gateAngleDeg: 30 },
  requirements: { baseMarginMm: 55, sliderClearanceMm: 10 },
  steelDensityKgPerMm3: 0.00000785,
  plateSteelCnyPerKg: 14,
}

let cachedRules = null
let rulesWarning = ''

const categoryCache = new WeakMap()

function deepMerge(base, patch) {
  const result = Array.isArray(base) ? base.slice() : { ...base }
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return result
  for (const key of Object.keys(patch)) {
    const baseValue = result[key]
    const patchValue = patch[key]
    if (baseValue && typeof baseValue === 'object' && !Array.isArray(baseValue)
      && patchValue && typeof patchValue === 'object' && !Array.isArray(patchValue)) {
      result[key] = deepMerge(baseValue, patchValue)
    } else if (patchValue !== undefined) {
      result[key] = patchValue
    }
  }
  return result
}

/** 设计规则外置在 data/mold-rules.json，读不到时用内置副本，保证设计流程不中断。 */
function loadDesignRules() {
  if (cachedRules) return cachedRules
  let loaded = null
  try {
    const file = new URL('../data/mold-rules.json', import.meta.url)
    loaded = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    rulesWarning = '设计规则文件不可用（' + (error && error.message ? error.message : String(error)) + '），按内置规则估算'
  }
  cachedRules = loaded && typeof loaded === 'object' && !Array.isArray(loaded)
    ? deepMerge(RULES_FALLBACK, loaded)
    : RULES_FALLBACK
  return cachedRules
}

function finite(value, fallback) {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits) {
  const factor = Math.pow(10, Number.isFinite(digits) ? digits : 0)
  return Math.round(Number(value) * factor) / factor
}

function round1(value) {
  return round(finite(value, 0), 1)
}

function round2(value) {
  return round(finite(value, 0), 2)
}

function roundTo(value, step) {
  const unit = finite(step, 1)
  if (unit <= 0) return round2(value)
  return round2(Math.round(finite(value, 0) / unit) * unit)
}

function roundUp(value, step) {
  const unit = finite(step, 1)
  if (unit <= 0) return round2(value)
  return round2(Math.ceil(finite(value, 0) / unit) * unit)
}

function toText(value, fallback) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
}

function sumNumbers(list) {
  let total = 0
  for (const value of list) total += finite(value, 0)
  return total
}

function uniqueWarnings(list) {
  const seen = new Set()
  const result = []
  for (const item of list || []) {
    const value = toText(item, '')
    if (!value || seen.has(value)) continue
    seen.add(value)
    result.push(value)
  }
  return result
}

function nearestStandard(list, target) {
  let result = list[0]
  let best = Infinity
  for (const item of list) {
    const distance = Math.abs(item - target)
    if (distance < best) {
      best = distance
      result = item
    }
  }
  return result
}

function cornerBasePositions(wMm, lMm, inset) {
  const x = round1(wMm / 2 - inset)
  const y = round1(lMm / 2 - inset)
  return [
    { xMm: x, yMm: y },
    { xMm: -x, yMm: y },
    { xMm: x, yMm: -y },
    { xMm: -x, yMm: -y },
  ]
}

function midEdgeBasePositions(wMm, lMm, marginX, marginY) {
  return [
    { xMm: 0, yMm: round1(lMm / 2 - marginY) },
    { xMm: 0, yMm: round1(-lMm / 2 + marginY) },
    { xMm: round1(wMm / 2 - marginX), yMm: 0 },
    { xMm: round1(-wMm / 2 + marginX), yMm: 0 },
  ]
}

function screwThreadDia(spec) {
  const match = /M(\d+)/.exec(String(spec || 'M10'))
  return match ? Number(match[1]) : 10
}

function derivePlateDetails(plateStack, material) {
  return BASE_PLATE_DEFS.map((definition) => ({
    id: definition.id,
    role: definition.role,
    name: definition.name,
    thicknessMm: round1(finite(plateStack[definition.key], 0)),
    material: definition.role === 'cavity' || definition.role === 'core'
      ? toText(material, 'S50C')
      : 'S50C',
    hardnessHRC: definition.role === 'cavity' || definition.role === 'core' ? '预硬 28–32 HRC' : '调质 28–32 HRC',
    finish: definition.role === 'cavity' || definition.role === 'core' ? '铣削 + 磨削 + 开框' : '铣削 + 磨削',
  }))
}

/**
 * 由板叠与模架尺寸推导 v2 结构字段（公称尺寸参考口径）。
 * 只在目录条目缺 v2 字段或使用非标兜底模架时调用；有 data 字段时以 data 为准。
 */
function deriveBaseV2(input) {
  const plateStack = input.plateStack || {}
  const wMm = Math.max(1, finite(input.wMm, 200))
  const lMm = Math.max(1, finite(input.lMm, 250))
  const guidePinDiaMm = clamp(finite(input.guidePinDiaMm, wMm >= 350 ? 25 : 20), 12, 50)
  const guidePinCount = clamp(Math.round(finite(input.guidePinCount, 4)), 2, 4)
  const machineMinT = finite(input.machineMinT, 80)
  const machineMaxT = finite(input.machineMaxT, 1600)
  const screwSpec = toText(input.screwSpec, wMm >= 350 ? 'M12' : 'M10')
  const threadDia = screwThreadDia(screwSpec)
  const headDia = SCREW_HEAD_DIA_TABLE[threadDia] || round1(threadDia * 1.6)
  const headDepth = threadDia
  const threadLength = round1(threadDia * 1.5)
  const minHalf = Math.min(wMm, lMm) / 2
  const guideInset = clamp(round1(guidePinDiaMm * 1.5), 20, Math.max(20, minHalf - guidePinDiaMm * 2))
  const guidePinLength = roundUp(finite(plateStack.topClampMm, 0) + finite(plateStack.cavityPlateMm, 0) + finite(plateStack.corePlateMm, 0), 5)
  const bushingLength = roundUp(finite(plateStack.cavityPlateMm, 0), 5)
  const guide = {
    pinDiaMm: guidePinDiaMm,
    pinLengthMm: guidePinLength,
    pinHeadDiaMm: round1(guidePinDiaMm * 1.5),
    pinHeadThicknessMm: clamp(round1(guidePinDiaMm * 0.5), 8, 12),
    neckDiaMm: Math.max(8, guidePinDiaMm - 2),
    neckLengthMm: 8,
    bushingOuterDiaMm: guidePinDiaMm + 8,
    bushingLengthMm: bushingLength,
    bushingHeadDiaMm: guidePinDiaMm + 16,
    bushingHeadThicknessMm: clamp(round1(guidePinDiaMm * 0.4), 6, 10),
    bushingBoreDiaMm: guidePinDiaMm,
    count: guidePinCount,
    fitPin: 'H7/g6',
    fitBushing: 'H7/r6',
    positions: cornerBasePositions(wMm, lMm, guideInset),
    standard: 'GB/T 4169.4-2006 / GB/T 4169.3-2006',
  }
  const screwGroups = [
    { fromPlate: 'top-clamp', toPlate: 'cavity-plate', marginX: 25, marginY: 25 },
    { fromPlate: 'core-plate', toPlate: 'support-plate', marginX: 18, marginY: 20 },
    { fromPlate: 'ejector-retainer', toPlate: 'ejector-plate', marginX: 25, marginY: 25 },
  ]
  const screws = screwGroups.map((group, index) => {
    const fromKey = BASE_PLATE_ROLE_TO_KEY[group.fromPlate]
    const length = roundUp(finite(plateStack[fromKey], 0) + threadLength, 5)
    return {
      id: 'SC-' + (index + 1),
      fromPlate: group.fromPlate,
      toPlate: group.toPlate,
      spec: 'M' + threadDia + '×' + length,
      threadDiaMm: threadDia,
      headDiaMm: headDia,
      headDepthMm: headDepth,
      lengthMm: length,
      threadLengthMm: threadLength,
      count: 4,
      positions: midEdgeBasePositions(wMm, lMm, group.marginX, group.marginY),
      standard: 'GB/T 70.1-2008',
    }
  })
  const maxEdge = Math.max(wMm, lMm)
  const returnDia = nearestStandard(RETURN_PIN_SERIES_MM, Math.max(12, guidePinDiaMm - 6))
  const spread = Math.max(24, round1(Math.min(wMm, lMm) * 0.18))
  const returnInset = clamp(round1(returnDia * 1.5), 20, Math.max(20, minHalf - returnDia * 2))
  const rx = Math.max(returnDia * 2, round1(wMm / 2 - returnInset - spread))
  const ry = Math.max(returnDia * 2, round1(lMm / 2 - returnInset - spread))
  const returnPins = {
    diaMm: returnDia,
    lengthMm: roundUp(
      finite(plateStack.corePlateMm, 0) + finite(plateStack.supportPlateMm, 0) + finite(plateStack.spacerMm, 0)
        + finite(plateStack.ejectorPlateMm, 0) + finite(plateStack.ejectorRetainerMm, 0),
      5,
    ),
    count: 4,
    positions: [
      { xMm: rx, yMm: ry },
      { xMm: -rx, yMm: ry },
      { xMm: rx, yMm: -ry },
      { xMm: -rx, yMm: -ry },
    ],
    standard: 'GB/T 4169.13-2006',
  }
  const supportDia = maxEdge <= 250 ? 25 : maxEdge <= 350 ? 30 : maxEdge <= 450 ? 40 : 50
  const supportPositions = wMm < 200
    ? []
    : maxEdge >= 450
      ? [
          { xMm: round1(wMm / 2 - 70), yMm: 0 },
          { xMm: round1(-wMm / 2 + 70), yMm: 0 },
          { xMm: 0, yMm: round1(lMm / 2 - 70) },
          { xMm: 0, yMm: round1(-lMm / 2 + 70) },
        ]
      : [
          { xMm: 0, yMm: round1(lMm / 2 - 70) },
          { xMm: 0, yMm: round1(-lMm / 2 + 70) },
        ]
  const supportPillars = {
    diaMm: supportPositions.length > 0 ? supportDia : 0,
    lengthMm: roundUp(
      finite(plateStack.ejectorRetainerMm, 0) + finite(plateStack.ejectorPlateMm, 0) + finite(plateStack.spacerMm, 0),
      5,
    ),
    count: supportPositions.length,
    positions: supportPositions,
    standard: '厂标（参考）',
  }
  const ejectorPinDia = maxEdge <= 250 ? 4 : maxEdge <= 350 ? 5 : maxEdge <= 450 ? 6 : 8
  const springOuter = nearestStandard([16, 20, 25, 30, 40], clamp(ejectorPinDia * 6, 16, 40))
  const springFree = clamp(roundUp(finite(plateStack.spacerMm, 0), 5), 50, 125)
  const ejector = {
    ejectorPinStd: 'GB/T 4169.1-2006',
    ejectorPinDiaMm: ejectorPinDia,
    springOuterDiaMm: springOuter,
    springWireDiaMm: round1(springOuter * 0.16),
    springFreeLengthMm: springFree,
    springCompressedLengthMm: round1(springFree * 0.78),
    koHoleDiaMm: maxEdge <= 350 ? 32 : maxEdge <= 500 ? 40 : 50,
    koHoleCount: 2,
  }
  const minEdge = Math.min(wMm, lMm)
  const circuitDia = minEdge <= 200 ? 8 : minEdge <= 350 ? 10 : minEdge <= 500 ? 12 : 14
  const waterThread = circuitDia <= 10 ? '1/4 英寸' : circuitDia <= 12 ? '3/8 英寸' : '1/2 英寸'
  const water = { fittingThread: waterThread, plugThread: waterThread, circuitDiaMm: circuitDia }
  const ringOuter = minEdge <= 250 ? 100 : minEdge <= 400 ? 120 : 150
  const locatingRing = {
    outerDiaMm: ringOuter,
    innerDiaMm: ringOuter === 100 ? 40 : ringOuter === 120 ? 50 : 60,
    heightMm: ringOuter === 100 ? 12 : ringOuter === 120 ? 15 : 20,
    standard: '厂标（参考）',
  }
  const sprueOuter = minEdge <= 250 ? 50 : minEdge <= 400 ? 60 : 70
  const sprueSmall = minEdge <= 250 ? 16 : 20
  const sprueLength = roundUp(finite(plateStack.topClampMm, 0) + Math.min(finite(plateStack.cavityPlateMm, 0), 60), 5)
  const sprueBushing = {
    type: 'A 型浇口套',
    outerDiaMm: sprueOuter,
    flangeDiaMm: sprueOuter + 20,
    flangeThicknessMm: 10,
    lengthMm: sprueLength,
    smallDiaMm: sprueSmall,
    bigDiaMm: sprueSmall + 6,
    standard: '厂标（参考）',
  }
  return {
    plateDetails: derivePlateDetails(plateStack, input.material),
    guide,
    screws,
    returnPins,
    supportPillars,
    ejector,
    water,
    locatingRing,
    sprueBushing,
    machine: { minT: machineMinT, maxT: machineMaxT },
    source: toText(input.source, '公称尺寸规则推导（参考，需复核）'),
    dataQuality: toText(input.dataQuality, 'reference'),
  }
}

/** 合并目录条目与推导值：对象字段用条目覆盖推导值，数组字段优先用条目，空数组回退推导。 */
function mergeBaseSections(derived, entry) {
  const source = entry && typeof entry === 'object' ? entry : {}
  const objectKeys = ['ejector', 'water', 'locatingRing', 'sprueBushing']
  const result = {
    plateDetails: Array.isArray(source.plateDetails) && source.plateDetails.length > 0 ? source.plateDetails : derived.plateDetails,
    guide: { ...derived.guide, ...(source.guide && typeof source.guide === 'object' ? source.guide : {}) },
    screws: Array.isArray(source.screws) && source.screws.length > 0 ? source.screws : derived.screws,
    returnPins: { ...derived.returnPins, ...(source.returnPins && typeof source.returnPins === 'object' ? source.returnPins : {}) },
    supportPillars: { ...derived.supportPillars, ...(source.supportPillars && typeof source.supportPillars === 'object' ? source.supportPillars : {}) },
    machine: source.machine && typeof source.machine === 'object' ? source.machine : derived.machine,
    source: toText(source.source, derived.source),
    dataQuality: toText(source.dataQuality, derived.dataQuality),
  }
  for (const key of objectKeys) {
    result[key] = { ...derived[key], ...(source[key] && typeof source[key] === 'object' ? source[key] : {}) }
  }
  return result
}

/** 目录调用统一包一层：目录缺函数、抛异常都只降级不中断设计。 */
function invokeCatalog(catalog, method, args) {
  if (!catalog || typeof catalog !== 'object') return { ok: false, value: undefined, error: '目录对象缺失' }
  const fn = catalog[method]
  if (typeof fn !== 'function') return { ok: false, value: undefined, error: '目录缺少 ' + method + '()' }
  try {
    return { ok: true, value: fn.apply(catalog, args || []) }
  } catch (error) {
    return { ok: false, value: undefined, error: error && error.message ? error.message : String(error) }
  }
}

function catalogCategories(catalog) {
  if (!catalog || typeof catalog !== 'object') return []
  if (categoryCache.has(catalog)) return categoryCache.get(catalog)
  const result = invokeCatalog(catalog, 'listPartCategories', [])
  const list = result.ok && Array.isArray(result.value)
    ? result.value.filter((item) => item && typeof item === 'object')
    : []
  categoryCache.set(catalog, list)
  return list
}

function tryFindParts(catalog, category, query) {
  const result = invokeCatalog(catalog, 'findParts', [category, query || {}])
  return result.ok && Array.isArray(result.value) ? result.value : []
}

function partPrice(part) {
  if (!part || typeof part !== 'object') return NaN
  const raw = part.priceCny !== undefined && part.priceCny !== null ? part.priceCny : part.unitPriceCny
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : NaN
}

function partScore(part, spec) {
  let score = 0
  if (Number.isFinite(spec.diameterMm)) {
    const diameter = Number(part.diameterMm)
    score += Number.isFinite(diameter) ? Math.abs(diameter - spec.diameterMm) * 10 : 60
  }
  if (Number.isFinite(spec.lengthMm)) {
    const length = Number(part.lengthMm)
    if (Number.isFinite(length)) {
      if (spec.lengthMode === 'min') {
        score += length < spec.lengthMm ? (spec.lengthMm - length) * 2 + 80 : (length - spec.lengthMm) * 0.2
      } else {
        score += Math.abs(length - spec.lengthMm) * 0.5
      }
    } else {
      score += 30
    }
  }
  if (!Number.isFinite(partPrice(part))) score += 100
  return score
}

/**
 * 按类别 id、类别中文名、关键字逐级兜底挑选标准件；返回 null 表示目录里确实没有。
 * 排序规则：直径差优先，长度按 nearest 或 min 两种口径。
 */
function pickPart(catalog, spec) {
  const ids = Array.isArray(spec.ids) ? spec.ids.filter(Boolean) : []
  const names = Array.isArray(spec.names) ? spec.names.filter(Boolean) : []
  const categories = catalogCategories(catalog)
  const candidates = []
  for (const id of ids) {
    if (categories.length === 0 || categories.some((item) => String(item.id) === id)) candidates.push(id)
  }
  if (candidates.length === 0) {
    for (const item of categories) {
      const name = String(item.name || '')
      if (names.some((keyword) => name.includes(keyword))) candidates.push(String(item.id))
    }
  }
  for (const id of ids) if (!candidates.includes(id)) candidates.push(id)
  const baseQuery = {}
  if (Number.isFinite(spec.diameterMm)) baseQuery.diameterMm = spec.diameterMm
  if (Number.isFinite(spec.lengthMm)) baseQuery.lengthMm = spec.lengthMm
  if (spec.keyword) baseQuery.keyword = spec.keyword
  if (spec.limit) baseQuery.limit = spec.limit
  const queries = [baseQuery, { limit: spec.limit || 20 }]
  for (const category of candidates) {
    for (const query of queries) {
      const parts = tryFindParts(catalog, category, query).filter((part) => part && typeof part === 'object')
      const priced = parts.filter((part) => Number.isFinite(partPrice(part)))
      if (priced.length === 0) continue
      let pool = priced
      if (Number.isFinite(spec.diameterMm)) {
        const exact = pool.filter((part) => Number.isFinite(Number(part.diameterMm)) && Math.abs(Number(part.diameterMm) - spec.diameterMm) <= 0.051)
        if (exact.length > 0) pool = exact
      }
      if (Number.isFinite(spec.lengthMm) && spec.lengthMode === 'min') {
        const longEnough = pool.filter((part) => !Number.isFinite(Number(part.lengthMm)) || Number(part.lengthMm) + 0.01 >= spec.lengthMm)
        if (longEnough.length > 0) {
          pool = longEnough
        } else {
          const fallback = priced.filter((part) => !Number.isFinite(Number(part.lengthMm)) || Number(part.lengthMm) + 0.01 >= spec.lengthMm)
          if (fallback.length === 0) continue
          pool = fallback
        }
      }
      pool.sort((a, b) => partScore(a, spec) - partScore(b, spec))
      return pool[0]
    }
  }
  if (spec.keyword) {
    const parts = tryFindParts(catalog, 'all', { keyword: spec.keyword, limit: spec.limit || 20 })
    const priced = parts.filter((part) => part && Number.isFinite(partPrice(part)))
    if (priced.length > 0) return priced[0]
  }
  return null
}

/** 目录缺项时生成参考条目，价格口径由调用方给，warning 里明确标注是估算。 */
function estimatedPart(spec) {
  const price = round2(finite(spec.priceCny, 0))
  if (Array.isArray(spec.warnings)) {
    spec.warnings.push('标准件目录缺少' + spec.label + '，按参考价 ' + price + ' 元/' + toText(spec.unit, '件') + ' 估算')
  }
  return {
    id: 'estimate-' + String(spec.id || spec.name),
    name: spec.name,
    spec: toText(spec.spec, ''),
    standard: toText(spec.standard, ''),
    material: toText(spec.material, ''),
    unit: toText(spec.unit, '件'),
    priceCny: price,
    diameterMm: Number.isFinite(spec.diameterMm) ? spec.diameterMm : null,
    lengthMm: Number.isFinite(spec.lengthMm) ? spec.lengthMm : null,
    categoryId: toText(spec.categoryId, ''),
    source: toText(spec.source, ''),
    dataQuality: 'reference',
    estimated: true,
  }
}

function normalizePart(part, fallbackName) {
  const source = part || {}
  return {
    id: toText(source.id, ''),
    name: toText(source.name, fallbackName),
    spec: toText(source.spec, ''),
    standard: toText(source.standard, ''),
    material: toText(source.material, ''),
    hardnessHRC: toText(source.hardnessHRC, ''),
    unit: toText(source.unit, '件'),
    priceCny: round2(Number.isFinite(partPrice(source)) ? partPrice(source) : 0),
    diameterMm: Number.isFinite(Number(source.diameterMm)) ? Number(source.diameterMm) : null,
    lengthMm: Number.isFinite(Number(source.lengthMm)) ? Number(source.lengthMm) : null,
    categoryId: toText(source.categoryId, ''),
    categoryName: toText(source.categoryName, ''),
    source: toText(source.source, ''),
    dataQuality: toText(source.dataQuality, 'reference'),
    geometry: source.geometry && typeof source.geometry === 'object' ? JSON.parse(JSON.stringify(source.geometry)) : null,
    estimated: source.estimated === true,
  }
}

/**
 * 目录缺几何时的兜底几何：只给能确认的公称尺寸，调用方（P0-B 几何）必须按缺字段安全降级。
 * 正常路径都走 data/standard-parts.json 的 geometry，这里只保证 BOM 行结构统一。
 */
function fallbackPartGeometry(categoryId, part) {
  const diameter = Number.isFinite(Number(part && part.diameterMm)) ? Number(part.diameterMm) : null
  const length = Number.isFinite(Number(part && part.lengthMm)) ? Number(part.lengthMm) : null
  const geometry = {}
  if (diameter !== null) geometry.diaMm = round1(diameter)
  if (length !== null) geometry.lengthMm = round1(length)
  if (geometry.diaMm === undefined && geometry.lengthMm === undefined) return null
  return { categoryId: toText(categoryId), ...geometry, estimated: true }
}

function enumOption(input, key, warnings) {
  const value = input[key]
  if (value === undefined || value === null || value === '') return DEFAULT_OPTIONS[key]
  const candidate = String(value).trim()
  if (OPTION_ENUMS[key].includes(candidate)) return candidate
  warnings.push('「' + (OPTION_LABELS[key] || key) + '」设置值无效，已回退默认设置')
  return DEFAULT_OPTIONS[key]
}

function booleanOption(input, key, warnings) {
  const value = input[key]
  if (value === undefined || value === null || value === '') return DEFAULT_OPTIONS[key]
  if (typeof value === 'boolean') return value
  warnings.push('「' + (OPTION_LABELS[key] || key) + '」设置值无效，已回退默认设置')
  return DEFAULT_OPTIONS[key]
}

function normalizeOptionsDetailed(partial) {
  const input = partial && typeof partial === 'object' && !Array.isArray(partial) ? partial : {}
  const warnings = []
  const options = { ...DEFAULT_OPTIONS }

  if (input.material !== undefined && input.material !== null && input.material !== '') {
    const candidate = String(input.material).trim().toUpperCase()
    if (PLASTIC_IDS.includes(candidate)) options.material = candidate
    else warnings.push('未知材料 ' + String(input.material) + '，已回退默认材料 ABS')
  }

  if (input.cavityCount !== undefined && input.cavityCount !== null && input.cavityCount !== '') {
    const count = Math.round(finite(input.cavityCount, NaN))
    if (CAVITY_COUNT_CHOICES.includes(count) || count === 0) options.cavityCount = count
    else warnings.push('腔数只支持 0 / 1 / 2 / 4 / 8，已回退自动腔数')
  }

  for (const key of ['gateType', 'moldBaseSeries', 'precision', 'texture', 'machining', 'toleranceGrade', 'slider', 'insertMode', 'detail', 'productType']) {
    options[key] = enumOption(input, key, warnings)
  }

  if (input.quantity !== undefined && input.quantity !== null && input.quantity !== '') {
    const quantity = Math.round(finite(input.quantity, NaN))
    if (Number.isFinite(quantity) && quantity > 0) options.quantity = clamp(quantity, 1, 100000000)
    else warnings.push('订单数量无效，已回退 ' + DEFAULT_OPTIONS.quantity + ' 件')
  }

  if (input.region !== undefined && input.region !== null && input.region !== '') {
    const region = String(input.region).trim()
    if (region !== '') options.region = region
  }

  if (input.thicknessMm !== undefined && input.thicknessMm !== null && input.thicknessMm !== '') {
    const thickness = finite(input.thicknessMm, NaN)
    if (Number.isFinite(thickness) && thickness >= 0) options.thicknessMm = round2(thickness)
    else warnings.push('厚度参数无效，已按 0（自动）处理')
  }

  if (input.trialShots !== undefined && input.trialShots !== null && input.trialShots !== '') {
    const shots = Math.round(finite(input.trialShots, NaN))
    if (Number.isFinite(shots) && shots >= 0) options.trialShots = clamp(shots, 0, 100000)
    else warnings.push('试模模次无效，已回退 ' + DEFAULT_OPTIONS.trialShots)
  }

  if (input.machineTonnageT !== undefined && input.machineTonnageT !== null && input.machineTonnageT !== '') {
    const tonnage = finite(input.machineTonnageT, NaN)
    if (Number.isFinite(tonnage) && tonnage >= 0) options.machineTonnageT = tonnage === 0 ? 0 : clamp(Math.round(tonnage), 25, 4000)
    else warnings.push('注塑机吨位无效，已回退自动选机')
  }

  for (const key of ['hotRunner', 'draftCompensation']) options[key] = booleanOption(input, key, warnings)
  for (const key of ['build2d', 'build3d', 'buildPdf']) options[key] = booleanOption(input, key, warnings)

  if (input.draftAngleDeg !== undefined && input.draftAngleDeg !== null && input.draftAngleDeg !== '') {
    const draftAngle = finite(input.draftAngleDeg, NaN)
    if (Number.isFinite(draftAngle) && draftAngle >= 0) options.draftAngleDeg = clamp(round2(draftAngle), 0, 5)
    else warnings.push('拔模角覆盖值无效，已按材料最小拔模角处理')
  }

  if (input.currency !== undefined && input.currency !== null && input.currency !== '') {
    const currency = String(input.currency).trim().toUpperCase()
    if (currency === 'CNY') options.currency = 'CNY'
    else warnings.push('只支持人民币计价，已忽略币种 ' + currency)
  }

  return { options, warnings }
}

export function normalizeOptions(partial) {
  return normalizeOptionsDetailed(partial).options
}

/** 收缩率既可能是数字，也可能是 { min, max, typical }，统一取典型值。 */
function shrinkageOf(value) {
  if (typeof value === 'number') return finite(value, 0.5)
  if (value && typeof value === 'object') {
    const typical = finite(value.typical, NaN)
    if (Number.isFinite(typical)) return typical
    const min = finite(value.min, NaN)
    const max = finite(value.max, NaN)
    if (Number.isFinite(min) && Number.isFinite(max)) return round2((min + max) / 2)
    if (Number.isFinite(typical)) return typical
  }
  return 0.5
}

function resolveMaterial(catalog, options, warnings) {
  const result = invokeCatalog(catalog, 'getPlastic', [options.material])
  let material = result.ok && result.value && typeof result.value === 'object' ? result.value : null
  if (!material) {
    warnings.push('标准材料目录不可用，' + options.material + ' 按内置 ABS 参考值估算')
    material = { ...FALLBACK_PLASTIC, id: options.material, name: options.material }
  }
  if (material.matched === false) {
    warnings.push('材料 ' + options.material + ' 不在目录中，目录已回退 ABS 参数，方案按 ABS 估算')
  }
  const id = toText(material.id, options.material)
  const name = toText(material.name, id)
  const abrasive = material.abrasive === true || /GF|玻纤/i.test(id)
  const transparent = material.transparent === true || ['PC', 'PMMA', 'PS', 'PVC'].includes(id)
  return {
    id,
    name,
    shrinkagePct: clamp(shrinkageOf(material.shrinkagePct), 0, 3),
    densityGCm3: finite(material.densityGCm3, 1.05),
    minWallMm: finite(material.minWallMm, 1.2),
    recommendedWallMm: finite(material.recommendedWallMm, 2.2),
    maxWallMm: finite(material.maxWallMm, 4),
    minDraftDeg: finite(material.minDraftDeg, 1),
    cavityPressureMPa: clamp(finite(material.cavityPressureMPa, 35), 10, 120),
    gateType: toText(material.gateType, 'side'),
    meltTempC: finite(material.meltTempC, 230),
    moldTempC: finite(material.moldTempC, 60),
    cycleSeconds: finite(material.cycleSeconds, 25),
    abrasive,
    transparent,
    matched: material.matched !== false,
  }
}

function resolveSteel(catalog, query, warnings) {
  const result = invokeCatalog(catalog, 'selectMoldSteel', [query])
  let steel = result.ok && result.value && typeof result.value === 'object' ? result.value : null
  if (!steel) {
    warnings.push('钢料目录不可用，镶件按 P20 参考价估算')
    steel = { ...FALLBACK_STEEL }
  }
  const rawHeat = steel.heatTreatment && typeof steel.heatTreatment === 'object' ? steel.heatTreatment : null
  return {
    id: toText(steel.id, FALLBACK_STEEL.id),
    name: toText(steel.name, FALLBACK_STEEL.name),
    priceCnyPerKg: clamp(finite(steel.priceCnyPerKg, FALLBACK_STEEL.priceCnyPerKg), 1, 500),
    hardnessHRC: toText(steel.hardnessHRC, FALLBACK_STEEL.hardnessHRC),
    preHardened: steel.preHardened === true,
    heatTreatment: rawHeat
      ? {
        type: toText(rawHeat.type, '淬火+回火'),
        hardnessHRC: toText(rawHeat.hardnessHRC, '48-52'),
        priceCnyPerKg: clamp(finite(rawHeat.priceCnyPerKg, 12), 1, 200),
      }
      : null,
    usage: toText(steel.usage, ''),
    polishability: toText(steel.polishability, ''),
  }
}

function outlineBounds(outline) {
  if (!Array.isArray(outline) || outline.length < 3) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of outline) {
    if (!Array.isArray(point)) continue
    const x = finite(point[0], NaN)
    const y = finite(point[1], NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  if (!(maxX > minX && maxY > minY)) return null
  return { width: maxX - minX, height: maxY - minY }
}

/**
 * 汇总产品几何：3D 取包围盒，2D 取图纸轮廓并解析厚度。
 * 产品长边放在模架长度方向（Y），短边放在宽度方向（X），分型方向固定 +Z。
 */
function resolveProductGeometry(analysis, options, material, warnings) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const source = analysis && analysis.source && typeof analysis.source === 'object' ? analysis.source : {}
  const drawing = analysis && analysis.drawing && typeof analysis.drawing === 'object' ? analysis.drawing : null
  const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
  let sizeX = finite(bbox.x, 0)
  let sizeY = finite(bbox.y, 0)
  let sizeZ = finite(bbox.z, 0)
  const bounds = drawing ? outlineBounds(drawing.outline) : null
  if ((sizeX <= 0 || sizeY <= 0) && bounds) {
    if (sizeX <= 0) sizeX = bounds.width
    if (sizeY <= 0) sizeY = bounds.height
  }
  let thicknessAssumed = false
  if (sizeZ <= 0) {
    const drawingThickness = drawing ? finite(drawing.thicknessMm, 0) : 0
    if (options.thicknessMm > 0) sizeZ = options.thicknessMm
    else if (drawingThickness > 0) sizeZ = drawingThickness
    else {
      sizeZ = material.recommendedWallMm
      thicknessAssumed = true
      warnings.push('产品厚度未从输入解析，按材料推荐壁厚 ' + round2(sizeZ) + ' mm 假设')
    }
  }
  if (sizeX <= 0 || sizeY <= 0) {
    warnings.push('产品平面尺寸缺失，按 100 × 80 mm 假设')
    if (sizeX <= 0) sizeX = 100
    if (sizeY <= 0) sizeY = 80
  }
  const base = toText(source.base, '') === '2d' ? '2d' : '3d'
  const lengthMm = round2(Math.max(sizeX, sizeY))
  const widthMm = round2(Math.min(sizeX, sizeY))
  const heightMm = round2(Math.max(sizeZ, 0.5))
  let volumeCm3 = finite(product.volumeMm3, 0) / 1000
  let weightG = finite(product.weightG, 0)
  const density = material.densityGCm3
  if (weightG <= 0 && volumeCm3 > 0) weightG = round2(volumeCm3 * density)
  if (volumeCm3 <= 0 && weightG > 0 && density > 0) volumeCm3 = round2(weightG / density)
  if (volumeCm3 <= 0 || weightG <= 0) {
    warnings.push('产品体积/重量缺失，按外形实体的 60% 估算')
    if (volumeCm3 <= 0) volumeCm3 = round2((sizeX * sizeY * sizeZ) / 1000 * 0.6)
    if (weightG <= 0) weightG = round2(volumeCm3 * density)
  }
  let projectedAreaMm2 = finite(product.projectedAreaMm2, 0)
  if (projectedAreaMm2 <= 0) projectedAreaMm2 = sizeX * sizeY
  const rawWall = product.wallThicknessMm && typeof product.wallThicknessMm === 'object'
    ? finite(product.wallThicknessMm.mean, 0)
    : 0
  let wallThicknessMm = rawWall > 0 ? round2(rawWall) : round2(material.recommendedWallMm)
  const wallAssumed = rawWall <= 0
  if (wallAssumed) warnings.push('产品壁厚未分析，按材料推荐壁厚 ' + wallThicknessMm + ' mm 假设')
  const draft = product.draftDeg && typeof product.draftDeg === 'object' ? product.draftDeg : {}
  const rawDraftMin = finite(draft.min, 0)
  const rawDraftMean = finite(draft.mean, 0)
  const draftMinDeg = product.openShell || rawDraftMin > 0 ? round2(rawDraftMin) : round2(material.minDraftDeg)
  const draftMeanDeg = product.openShell || rawDraftMean > 0 ? round2(rawDraftMean) : round2(material.minDraftDeg + 0.5)
  const draftAssumed = !product.openShell && rawDraftMin <= 0
  if (draftAssumed) warnings.push('产品拔模角未分析，按材料最小拔模角 ' + draftMinDeg + '° 假设')
  return {
    name: toText(source.name, '产品'),
    base,
    lengthMm,
    widthMm,
    heightMm,
    volumeCm3: round2(volumeCm3),
    weightG: round2(weightG),
    projectedAreaMm2: round2(projectedAreaMm2),
    wallThicknessMm,
    wallAssumed,
    draftMinDeg,
    draftMeanDeg,
    draftAssumed,
    openShell: product.openShell,
    thicknessAssumed,
  }
}

function baseLimits(catalog, rules) {
  const result = invokeCatalog(catalog, 'listMoldBases', [])
  const entries = result.ok && Array.isArray(result.value) ? result.value.filter((item) => item && typeof item === 'object') : []
  const fallbackTonnages = Array.isArray(rules.machineTonnagesT) ? rules.machineTonnagesT : []
  let maxW = 0
  let maxL = 0
  let maxT = 0
  for (const entry of entries) {
    maxW = Math.max(maxW, finite(entry.wMm, 0))
    maxL = Math.max(maxL, finite(entry.lMm, 0))
    maxT = Math.max(maxT, finite(entry.machineMaxT, 0))
  }
  return {
    maxW: maxW > 0 ? maxW : 500,
    maxL: maxL > 0 ? maxL : 600,
    maxT: maxT > 0 ? maxT : (fallbackTonnages.length > 0 ? fallbackTonnages[fallbackTonnages.length - 1] : 1600),
    catalogAvailable: entries.length > 0,
  }
}

function cavityLayout(count, widthMm, lengthMm, rules) {
  const layoutTable = rules.layouts && typeof rules.layouts === 'object' ? rules.layouts : RULES_FALLBACK.layouts
  const shape = layoutTable[String(count)] || layoutTable['1'] || { cols: 1, rows: 1, layout: '1x1' }
  const gapX = clamp(roundTo(0.12 * widthMm, 5), 10, 40)
  const gapY = clamp(roundTo(0.12 * lengthMm, 5), 10, 40)
  const pitchX = round1(widthMm + gapX)
  const pitchY = round1(lengthMm + gapY)
  const footprintX = round1(shape.rows * widthMm + (shape.rows - 1) * gapX)
  const footprintY = round1(shape.cols * lengthMm + (shape.cols - 1) * gapY)
  const instances = []
  let index = 1
  for (let row = 0; row < shape.rows; row += 1) {
    for (let col = 0; col < shape.cols; col += 1) {
      instances.push({
        index,
        label: 'C' + index,
        cxMm: round1((row - (shape.rows - 1) / 2) * pitchX),
        cyMm: round1((col - (shape.cols - 1) / 2) * pitchY),
        rotationDeg: 0,
      })
      index += 1
    }
  }
  return {
    count,
    rows: shape.rows,
    cols: shape.cols,
    layout: shape.layout,
    pitchXMm: pitchX,
    pitchYMm: pitchY,
    gapX,
    gapY,
    footprintXMm: footprintX,
    footprintYMm: footprintY,
    instances,
  }
}

function clampForceFor(projectedAreaCm2, count, pressureMPa) {
  return projectedAreaCm2 * count * 1.08 * pressureMPa * 0.0102 * 1.2
}

function chooseCavityCount({ options, quantity, projectedAreaCm2, pressureMPa, widthMm, lengthMm, rules, catalog, warnings }) {
  const limits = baseLimits(catalog, rules)
  const margin = finite(rules.requirements && rules.requirements.baseMarginMm, 55)
  const marginTotal = margin * 2
  const tonnageCap = options.machineTonnageT > 0 ? Math.min(options.machineTonnageT, limits.maxT) : limits.maxT
  const feasible = (count) => {
    const layout = cavityLayout(count, widthMm, lengthMm, rules)
    if (layout.footprintXMm + marginTotal > limits.maxW + 0.01) return false
    if (layout.footprintYMm + marginTotal > limits.maxL + 0.01) return false
    if (clampForceFor(projectedAreaCm2, count, pressureMPa) > tonnageCap * 0.98) return false
    return true
  }
  if (options.cavityCount > 0) {
    const count = options.cavityCount
    if (!feasible(count)) warnings.push('指定 ' + count + ' 腔超出目录模架 ' + limits.maxW + '×' + limits.maxL + ' mm 或锁模力范围，按非标模架估算')
    return { count, layout: cavityLayout(count, widthMm, lengthMm, rules), limits, nonstandard: !feasible(count) }
  }
  const tiers = Array.isArray(rules.cavityCountThresholds) ? rules.cavityCountThresholds : []
  const sorted = tiers.slice().sort((a, b) => finite(b.minQuantity, 0) - finite(a.minQuantity, 0))
  const preferred = []
  for (const tier of sorted) {
    if (quantity >= finite(tier.minQuantity, 0)) {
      for (const item of tier.preferred || []) preferred.push(Math.round(finite(item, 0)))
      break
    }
  }
  for (const count of CAVITY_COUNT_CHOICES.slice().reverse()) if (!preferred.includes(count)) preferred.push(count)
  for (const count of preferred) {
    if (!CAVITY_COUNT_CHOICES.includes(count)) continue
    if (feasible(count)) return { count, layout: cavityLayout(count, widthMm, lengthMm, rules), limits, nonstandard: false }
  }
  warnings.push('1 腔也超出目录模架/锁模力范围，按非标模架估算')
  return { count: 1, layout: cavityLayout(1, widthMm, lengthMm, rules), limits, nonstandard: true }
}

function decideGateType({ options, count, quantity, widthMm, lengthMm }) {
  if (options.gateType !== 'auto') return options.gateType
  if (options.hotRunner) return 'hot-runner'
  if (options.moldBaseSeries !== 'auto' && !THREE_PLATE_SERIES.includes(options.moldBaseSeries)) {
    return quantity > 300000 ? 'hot-runner' : 'side'
  }
  if (quantity > 300000) return 'hot-runner'
  if (count >= 4 && widthMm <= 150 && lengthMm <= 200) return 'pin-point'
  return 'side'
}

function resolveSeriesId(options, gateType, warnings) {
  const explicit = options.moldBaseSeries
  if (gateType === 'pin-point') {
    if (explicit !== 'auto' && !THREE_PLATE_SERIES.includes(explicit)) {
      warnings.push('点浇口需要三板模架，模架系列由 ' + explicit + ' 调整为 LKM-DCI')
      return 'LKM-DCI'
    }
    return explicit === 'auto' ? 'LKM-DCI' : explicit
  }
  return explicit === 'auto' ? 'auto' : explicit
}

function buildFallbackBase({ layout, requiredAMm, requiredBMm, rules }) {
  const margin = finite(rules.requirements && rules.requirements.baseMarginMm, 55)
  const wMm = roundTo(Math.max(200, layout.footprintXMm + margin * 2), 50)
  const lMm = roundTo(Math.max(200, layout.footprintYMm + margin * 2), 50)
  const plates = {
    topClampMm: 25,
    cavityPlateMm: Math.max(roundUp(requiredAMm, 5), 40),
    corePlateMm: Math.max(roundUp(requiredBMm, 5), 40),
    supportPlateMm: 60,
    spacerMm: 70,
    ejectorRetainerMm: 20,
    ejectorPlateMm: 25,
    bottomClampMm: 25,
  }
  const heightMm = round1(sumNumbers(Object.values(plates)))
  const weightKg = round1(wMm * lMm * heightMm * 0.00000785 * 0.55)
  const guidePinDiaMm = wMm >= 350 ? 25 : 20
  const derived = deriveBaseV2({
    plateStack: plates,
    wMm,
    lMm,
    material: 'S50C',
    guidePinDiaMm,
    guidePinCount: 4,
    screwSpec: wMm >= 350 ? 'M12' : 'M10',
    machineMinT: 80,
    machineMaxT: 1600,
    source: '非标模架公称尺寸推导（参考，需复核）',
  })
  return {
    id: 'NONSTD-' + wMm + 'x' + lMm,
    seriesId: 'NONSTD',
    code: 'NONSTD-' + wMm + 'x' + lMm,
    wMm,
    lMm,
    heightMm,
    plates,
    material: 'S50C',
    weightKg,
    priceCny: round2(weightKg * 48),
    guidePinDiaMm,
    guidePinCount: 4,
    screwSpec: wMm >= 350 ? 'M12' : 'M10',
    machineMinT: 80,
    machineMaxT: 1600,
    defaultAMm: plates.cavityPlateMm,
    defaultBMm: plates.corePlateMm,
    ...derived,
    plateStack: { ...plates },
    guide: {
      ...derived.guide,
      pinCount: 4,
      bushingType: '直导套（带头）',
      spec: 'Φ' + guidePinDiaMm + '×' + derived.guide.pinLengthMm,
    },
    library: {
      brand: '非标',
      series: '非标模架',
      code: 'NONSTD-' + wMm + 'x' + lMm,
      source: '非标模架公称尺寸推导（参考，需复核）',
      dataQuality: 'reference',
    },
    standard: '厂标（非标推导）',
  }
}

function sliderBaseEnvelope({ analysis, layout, options, depths, rules, warnings }) {
  if (options.slider === 'none') return layout
  const margin = finite(rules.requirements?.baseMarginMm, 55)
  const footprint = { ...layout }
  const rotation = productLayoutRotationDeg(analysis)
  const undercuts = analysis.product?.undercuts
  for (const feature of Array.isArray(undercuts) ? undercuts : []) {
    if (!feature || feature.kind === 'boss' || /内部倒扣|内部抽芯/.test(toText(feature.note, ''))) continue
    const direction = directionFromAxis(rotateAxisForLayout(feature.axis, rotation))
    const key = direction.includes('Y') ? 'footprintYMm' : 'footprintXMm'
    const stroke = clamp(Math.ceil((finite(feature.sizeMm, 10) + 4) / 5) * 5, 10, 150)
    // 按最大板厚投影预留斜导柱安装空间。两侧等量扩展，维持型腔与浇口的中心基准。
    const angle = (stroke >= 80 ? 18 : 15) * Math.PI / 180
    const projection = (Math.max(depths.requiredAMm + 25, depths.requiredBMm)) * Math.tan(angle)
    const insertEdge = Math.max(30, 0.08 * Math.max(layout.footprintXMm, layout.footprintYMm) + 10)
    // 小件深腔还受定位圈止口约束，侧向口袋也要给斜导柱帽留出钢位。
    const reserved = Math.max(insertEdge, 50 - layout[key] / 2)
    const required = roundUp(reserved + projection + stroke + (stroke > 25 ? 38 : 28), 5)
    footprint[key] = Math.max(footprint[key], layout[key] + 2 * (required - margin))
  }
  if (footprint.footprintXMm !== layout.footprintXMm || footprint.footprintYMm !== layout.footprintYMm) {
    warnings.push('滑块行程、斜导柱投影和镶件边距已计入模架初选，请按实际布置复核支承和安装空间')
  }
  return footprint
}

function selectBase({ catalog, seriesId, layout, requiredAMm, requiredBMm, rules, warnings }) {
  const margin = finite(rules.requirements && rules.requirements.baseMarginMm, 55)
  const request = {
    footprintXMm: round1(layout.footprintXMm + margin * 2),
    footprintYMm: round1(layout.footprintYMm + margin * 2),
    requiredAMm: round1(requiredAMm),
    requiredBMm: round1(requiredBMm),
    seriesId: seriesId === 'auto' ? undefined : seriesId,
  }
  const result = invokeCatalog(catalog, 'selectMoldBase', [request])
  if (!result.ok) warnings.push('模架目录不可用，按非标模架估算')
  const selected = result.ok && result.value && typeof result.value === 'object' ? result.value : null
  if (selected && Array.isArray(selected.warnings)) {
    for (const item of selected.warnings) {
      const text = toText(item, '')
      if (text) warnings.push(text)
    }
  }
  const entry = selected && selected.entry && typeof selected.entry === 'object' ? selected.entry : null
  if (entry) return { entry, request, fallback: false }
  if (!result.ok) {
    return { entry: buildFallbackBase({ layout, requiredAMm, requiredBMm, rules }), request, fallback: true }
  }
  warnings.push('模架目录没有匹配条目，按型腔外形构造非标模架估算')
  return { entry: buildFallbackBase({ layout, requiredAMm, requiredBMm, rules }), request, fallback: true }
}

const PLATE_DEFINITIONS = [
  { key: 'bottomClampMm', id: 'bottom-clamp', name: '动模座板', role: 'clamp' },
  { key: 'ejectorRetainerMm', id: 'ejector-retainer', name: '顶针固定板', role: 'ejector' },
  { key: 'ejectorPlateMm', id: 'ejector-plate', name: '顶针推板', role: 'ejector' },
  { key: 'spacerMm', id: 'spacer', name: '方铁（垫块）', role: 'spacer' },
  { key: 'supportPlateMm', id: 'support-plate', name: '支承板', role: 'support' },
  { key: 'corePlateMm', id: 'core-plate', name: '动模板（B 板）', role: 'core' },
  { key: 'cavityPlateMm', id: 'cavity-plate', name: '定模板（A 板）', role: 'cavity' },
  { key: 'topClampMm', id: 'top-clamp', name: '定模座板（面板）', role: 'clamp' },
]

function buildMoldBase({ entry, layout, requiredAMm, requiredBMm, seriesId, rules, warnings }) {
  const defaults = {
    topClampMm: 25,
    cavityPlateMm: 50,
    corePlateMm: 50,
    supportPlateMm: 60,
    spacerMm: 70,
    ejectorRetainerMm: 20,
    ejectorPlateMm: 25,
    bottomClampMm: 25,
  }
  const sourcePlates = entry.plates && typeof entry.plates === 'object' ? entry.plates : {}
  const plateStack = {}
  for (const key of Object.keys(defaults)) plateStack[key] = round1(Math.max(0, finite(sourcePlates[key], defaults[key])))
  const catalogPlateSum = round1(sumNumbers(Object.values(plateStack)))
  const catalogA = plateStack.cavityPlateMm
  const catalogB = plateStack.corePlateMm
  let bumpedTotal = 0
  if (plateStack.cavityPlateMm + 0.01 < requiredAMm) {
    plateStack.cavityPlateMm = roundUp(requiredAMm, 5)
    bumpedTotal += plateStack.cavityPlateMm - catalogA
    warnings.push('模架 A 板 ' + catalogA + ' mm 小于镶件需求 ' + round1(requiredAMm) + ' mm，已按 ' + plateStack.cavityPlateMm + ' mm 加厚估算')
  }
  if (plateStack.corePlateMm + 0.01 < requiredBMm) {
    plateStack.corePlateMm = roundUp(requiredBMm, 5)
    bumpedTotal += plateStack.corePlateMm - catalogB
    warnings.push('模架 B 板 ' + catalogB + ' mm 小于镶件需求 ' + round1(requiredBMm) + ' mm，已按 ' + plateStack.corePlateMm + ' mm 加厚估算')
  }
  const margin = finite(rules.requirements && rules.requirements.baseMarginMm, 55)
  let wMm = finite(entry.wMm, 0)
  let lMm = finite(entry.lMm, 0)
  let sizeAdjusted = false
  const minW = roundUp(layout.footprintXMm + margin * 2, 10)
  const minL = roundUp(layout.footprintYMm + margin * 2, 10)
  if (wMm < minW) {
    wMm = Math.max(wMm, minW)
    sizeAdjusted = true
  }
  if (lMm < minL) {
    lMm = Math.max(lMm, minL)
    sizeAdjusted = true
  }
  if (sizeAdjusted) warnings.push('模架目录条目尺寸小于型腔外形所需，已按 ' + wMm + '×' + lMm + ' mm 非标加大估算')
  const heightMm = round1(sumNumbers(Object.values(plateStack)))
  const catalogHeight = finite(entry.heightMm, 0)
  if (catalogHeight > 0 && Math.abs(catalogHeight - catalogPlateSum) > 1) {
    warnings.push('模架目录高度 ' + catalogHeight + ' mm 与板厚合计 ' + catalogPlateSum + ' mm 不一致，按板厚合计采用')
  }
  let weightKg = finite(entry.weightKg, 0)
  let priceCny = finite(entry.priceCny, 0)
  if (sizeAdjusted || weightKg <= 0) weightKg = round1(wMm * lMm * heightMm * 0.00000785 * 0.55)
  if (sizeAdjusted || priceCny <= 0) priceCny = round2(weightKg * 48)
  if (bumpedTotal > 0) {
    const addedWeight = round1(wMm * lMm * bumpedTotal * 0.00000785)
    weightKg = round1(weightKg + addedWeight)
    priceCny = round2(priceCny + addedWeight * finite(rules.plateSteelCnyPerKg, 14))
  }
  const resolvedSeries = toText(entry.seriesId, seriesId === 'auto' ? 'LKM-ACI' : seriesId)
  const plateMaterial = toText(entry.material, 'S50C')
  const plates = PLATE_DEFINITIONS.map((definition) => ({
    id: definition.id,
    name: definition.name,
    thicknessMm: plateStack[definition.key],
    wMm,
    lMm,
    material: plateMaterial,
    role: definition.role,
  }))
  const sourceGuide = entry.guide && typeof entry.guide === 'object' ? entry.guide : {}
  const guidePinDiaMm = clamp(finite(entry.guidePinDiaMm, finite(sourceGuide.pinDiaMm, wMm >= 350 ? 25 : 20)), 12, 50)
  const guidePinCount = clamp(Math.round(finite(entry.guidePinCount, finite(sourceGuide.count, 4))), 2, 4)
  const nominalGuideLength = finite(sourceGuide.pinLengthMm, 0)
  const guidePinLengthMm = nominalGuideLength > 0
    ? roundUp(nominalGuideLength + bumpedTotal, 5)
    : roundUp(plateStack.cavityPlateMm + plateStack.corePlateMm + 40, 5)
  const screwSpec = toText(entry.screwSpec, wMm >= 350 ? 'M12' : 'M10')
  const machineMinT = finite(entry.machineMinT, 80)
  const machineMaxT = finite(entry.machineMaxT, 1600)
  // 目录条目的 v2 结构字段（plateStack/plateDetails/guide/screws/...）来自 data/mold-bases.json；
  // 缺字段或非标兜底时由 deriveBaseV2 按公称尺寸推导，保证 design 字段永远完整可消费。
  const derived = deriveBaseV2({
    plateStack,
    wMm,
    lMm,
    material: plateMaterial,
    guidePinDiaMm,
    guidePinCount,
    screwSpec,
    machineMinT,
    machineMaxT,
    source: toText(entry.source, '公称尺寸参考（需复核）'),
    dataQuality: toText(entry.dataQuality, 'reference'),
  })
  const merged = mergeBaseSections(derived, entry)
  // 板厚可能因镶件深度加厚，plateDetails 厚度必须回写为最终板叠值（材料/硬度/加工说明沿用目录）
  const plateDetails = BASE_PLATE_DEFS.map((definition) => {
    const source = (Array.isArray(entry.plateDetails) ? entry.plateDetails : []).find((item) => item && item.id === definition.id) || {}
    const isMoldPlate = definition.role === 'cavity' || definition.role === 'core'
    return {
      id: definition.id,
      role: definition.role,
      name: toText(source.name, definition.name),
      thicknessMm: round1(finite(plateStack[definition.key], 0)),
      material: toText(source.material, isMoldPlate ? plateMaterial : 'S50C'),
      hardnessHRC: toText(source.hardnessHRC, isMoldPlate ? '预硬 28–32 HRC' : '调质 28–32 HRC'),
      finish: toText(source.finish, isMoldPlate ? '铣削 + 磨削 + 开框' : '铣削 + 磨削'),
    }
  })
  const guide = {
    ...merged.guide,
    pinDiaMm: guidePinDiaMm,
    count: guidePinCount,
    // pinCount/bushingType/spec 是旧字段，report/drawing 与旧调用仍在用，保留兼容
    pinCount: guidePinCount,
    pinLengthMm: guidePinLengthMm,
    bushingBoreDiaMm: guidePinDiaMm,
    bushingLengthMm: roundUp(plateStack.cavityPlateMm, 5),
    bushingType: '直导套（带头）',
    spec: 'Φ' + guidePinDiaMm + '×' + guidePinLengthMm,
  }
  if (!Array.isArray(guide.positions) || guide.positions.length === 0) guide.positions = derived.guide.positions
  if (toText(guide.standard) === '') guide.standard = derived.guide.standard
  if (toText(guide.fitPin) === '') guide.fitPin = derived.guide.fitPin
  if (toText(guide.fitBushing) === '') guide.fitBushing = derived.guide.fitBushing
  // 螺钉长度随 A/B 板加厚同步加长，保证螺纹啮合长度不被板厚吃掉
  const screws = (merged.screws || []).map((screw) => {
    const copy = JSON.parse(JSON.stringify(screw))
    const fromKey = BASE_PLATE_ROLE_TO_KEY[copy.fromPlate]
    const toKey = BASE_PLATE_ROLE_TO_KEY[copy.toPlate]
    if (!fromKey || !toKey) return copy
    const nominalFrom = finite(entry.plates && entry.plates[fromKey], plateStack[fromKey])
    const nominalTo = finite(entry.plates && entry.plates[toKey], plateStack[toKey])
    const delta = round1((plateStack[fromKey] - nominalFrom) + (plateStack[toKey] - nominalTo))
    if (Math.abs(delta) >= 0.5 && finite(copy.lengthMm, 0) > 0) {
      copy.lengthMm = roundUp(finite(copy.lengthMm, 0) + delta, 5)
      copy.spec = String(copy.spec || '').replace(/×.*$/, '×' + copy.lengthMm)
    }
    return copy
  })
  const returnPins = {
    ...merged.returnPins,
    positions: Array.isArray(merged.returnPins.positions) && merged.returnPins.positions.length > 0
      ? merged.returnPins.positions
      : derived.returnPins.positions,
  }
  const supportPillars = {
    ...merged.supportPillars,
    positions: Array.isArray(merged.supportPillars.positions) && merged.supportPillars.positions.length > 0
      ? merged.supportPillars.positions
      : derived.supportPillars.positions,
  }
  const ejector = { ...merged.ejector }
  const water = { ...merged.water }
  const locatingRing = { ...merged.locatingRing }
  const sprueBushing = { ...merged.sprueBushing }
  const machine = {
    minT: finite(merged.machine && merged.machine.minT, machineMinT),
    maxT: finite(merged.machine && merged.machine.maxT, machineMaxT),
  }
  const seriesName = SERIES_NAMES[resolvedSeries] || toText(entry.seriesName, resolvedSeries)
  const brand = SERIES_BRANDS[resolvedSeries] || toText(entry.brand, '通用模架')
  const code = toText(entry.code, toText(entry.id, resolvedSeries))
  const source = toText(merged.source, '公称尺寸参考（需复核）')
  const dataQuality = toText(merged.dataQuality, 'reference')
  return {
    seriesId: resolvedSeries,
    seriesName,
    brand,
    code,
    wMm: round1(wMm),
    lMm: round1(lMm),
    heightMm,
    plates,
    plateStack,
    plateDetails,
    material: plateMaterial,
    weightKg: round1(weightKg),
    priceCny: round2(priceCny),
    guide,
    screws,
    returnPins,
    supportPillars,
    ejector,
    water,
    locatingRing,
    sprueBushing,
    machine,
    screwSpec,
    source,
    dataQuality,
    standard: toText(entry.standard),
    // library 是 dataQuality=reference 的数据来源说明，报告/UI 必须原样展示，不能改写成“原厂认证”
    library: { brand, series: seriesName, code, source, dataQuality },
    machineMinT,
    machineMaxT,
    bumpedPlateTotalMm: round1(bumpedTotal),
    guidePinLengthMm,
  }
}

function insertDepths(cavityDepthMm, coreHeightMm, rules) {
  const clearance = finite(rules.insert && rules.insert.depthClearanceMm, 12)
  const backing = finite(rules.insert && rules.insert.backingMm, 10)
  const coreBacking = finite(rules.insert && rules.insert.coreBackingMm, 5)
  const cavityZ = roundUp(cavityDepthMm + clearance, 5)
  const coreZ = roundUp(coreHeightMm + clearance, 5)
  return { cavityZ, coreZ, requiredAMm: cavityZ + backing, requiredBMm: coreZ + coreBacking }
}

function needsHeatTreatment(steel, options, material) {
  if (!steel.heatTreatment) return false
  if (steel.preHardened !== true) return true
  if (material.abrasive) return true
  if (options.precision === 'high') return true
  if (options.precision === 'precision' && options.toleranceGrade === 'fine') return true
  return false
}

function priceInsert(size, steelRate, heatTreatment, rules) {
  const density = finite(rules.steelDensityKgPerMm3, 0.00000785)
  const blankWeightKg = round2(size.xMm * size.yMm * size.zMm * density)
  const materialPriceCny = round2(blankWeightKg * steelRate)
  const treatment = heatTreatment ? {
    ...heatTreatment,
    priceCny: round2(blankWeightKg * heatTreatment.priceCnyPerKg),
  } : null
  return {
    blankWeightKg,
    materialPriceCny,
    materialPriceCnyPerKg: steelRate,
    priceCny: round2(materialPriceCny + (treatment?.priceCny || 0)),
    heatTreatment: treatment,
  }
}

function makeInsert({ id, kind, name, steel, size, cavities, options, material, rules }) {
  const heatTreatment = needsHeatTreatment(steel, options, material) ? steel.heatTreatment : null
  return {
    id,
    kind,
    name,
    materialId: steel.id,
    materialName: steel.name,
    hardnessHRC: heatTreatment ? heatTreatment.hardnessHRC : steel.hardnessHRC,
    size,
    ...priceInsert(size, steel.priceCnyPerKg, heatTreatment, rules),
    cavities,
  }
}

function shouldUseIntegral({ options, quantity, precision, lengthMm, widthMm, undercutCount }) {
  if (options.insertMode === 'integral') return true
  if (options.insertMode === 'insert') return false
  return quantity <= 5000 && precision === 'standard' && undercutCount === 0 && Math.max(lengthMm, widthMm) <= 150
}

function buildInserts({ options, material, steelCavity, steelCore, layout, moldBase, cavityDepthMm, coreHeightMm, quantity, precision, undercutCount, rules, warnings }) {
  const insertRule = rules.insert || RULES_FALLBACK.insert
  const margin = clamp(
    roundTo(Math.max(finite(insertRule.minMarginMm, 20), 0.08 * Math.max(layout.footprintXMm, layout.footprintYMm)), 5),
    finite(insertRule.minMarginMm, 20),
    finite(insertRule.maxMarginMm, 45),
  )
  const plateEdge = finite(insertRule.plateEdgeMm, 30)
  const maxX = moldBase.wMm - plateEdge * 2
  const maxY = moldBase.lMm - plateEdge * 2
  let sizeX = roundTo(layout.footprintXMm + margin * 2, 5)
  let sizeY = roundTo(layout.footprintYMm + margin * 2, 5)
  if (sizeX > maxX) {
    sizeX = roundTo(maxX, 5)
    warnings.push('型腔镶件宽度受模架限制，按 ' + sizeX + ' mm 估算')
  }
  if (sizeY > maxY) {
    sizeY = roundTo(maxY, 5)
    warnings.push('型腔镶件长度受模架限制，按 ' + sizeY + ' mm 估算')
  }
  const depths = insertDepths(cavityDepthMm, coreHeightMm, rules)
  const integral = shouldUseIntegral({
    options,
    quantity,
    precision,
    lengthMm: layout.footprintYMm,
    widthMm: layout.footprintXMm,
    undercutCount,
  })
  if (integral) {
    const plateMaterial = moldBase.material
    const cavityPlate = moldBase.plateStack.cavityPlateMm
    const corePlate = moldBase.plateStack.corePlateMm
    return {
      integral: true,
      inserts: [
        {
          id: 'cavity',
          kind: 'cavity',
          name: '型腔（A 板直接加工）',
          materialId: plateMaterial,
          materialName: plateMaterial + '（模板钢）',
          hardnessHRC: '28-32',
          size: { xMm: round1(moldBase.wMm - plateEdge * 2), yMm: round1(moldBase.lMm - plateEdge * 2), zMm: cavityPlate },
          blankWeightKg: 0,
          priceCny: 0,
          heatTreatment: null,
          cavities: layout.count,
        },
        {
          id: 'core',
          kind: 'core',
          name: '型芯（B 板直接加工）',
          materialId: plateMaterial,
          materialName: plateMaterial + '（模板钢）',
          hardnessHRC: '28-32',
          size: { xMm: round1(moldBase.wMm - plateEdge * 2), yMm: round1(moldBase.lMm - plateEdge * 2), zMm: corePlate },
          blankWeightKg: 0,
          priceCny: 0,
          heatTreatment: null,
          cavities: layout.count,
        },
      ],
      depths,
    }
  }
  const cavityInsert = makeInsert({
    id: 'cavity',
    kind: 'cavity',
    name: '型腔镶件',
    steel: steelCavity,
    size: { xMm: sizeX, yMm: sizeY, zMm: depths.cavityZ },
    cavities: layout.count,
    options,
    material,
    rules,
  })
  const coreInsert = makeInsert({
    id: 'core',
    kind: 'core',
    name: '型芯镶件',
    steel: steelCore,
    size: { xMm: sizeX, yMm: sizeY, zMm: depths.coreZ },
    cavities: layout.count,
    options,
    material,
    rules,
  })
  return { integral: false, inserts: [cavityInsert, coreInsert], depths }
}

function runnerDiameter(weightG, count, rules) {
  const gating = rules.gating || RULES_FALLBACK.gating
  const target = finite(gating.minRunnerDiameterMm, 5) + Math.sqrt(Math.max(weightG, 1)) * 0.35 + count * 0.4
  return roundTo(clamp(target, finite(gating.minRunnerDiameterMm, 5), finite(gating.maxRunnerDiameterMm, 12)), 0.5)
}

function buildGating({ gateType, entry, options, material, layout, count, weightG, cavityDepthMm, wallThicknessMm, moldBase, catalog, rules, warnings }) {
  const gatingRules = rules.gating || RULES_FALLBACK.gating
  const depthMm = round2(clamp(wallThicknessMm * finite(gatingRules.gateDepthFactor, 0.6), 0.6, 2.5))
  const widthMm = round2(clamp(depthMm * (gateType === 'side' ? 2.5 : 3), 1.5, 8))
  const gate = {
    kind: gateType === 'side' ? '矩形侧浇口' : gateType === 'pin-point' ? '针点浇口' : '针阀热嘴',
    depthMm,
    widthMm,
    landMm: gateType === 'side' ? 1.5 : 1,
    count,
    angleDeg: gateType === 'side' ? finite(gatingRules.gateAngleDeg, 30) : 60,
    location: gateType === 'side' ? '产品长边、分型面处' : gateType === 'pin-point' ? '型腔顶面中心' : '热嘴对位产品中心',
  }
  const diameterMm = gateType === 'hot-runner' ? 8 : runnerDiameter(weightG, count, rules)
  let lengthMm = 0
  if (gateType === 'hot-runner') lengthMm = roundTo(count * 60, 5)
  else if (gateType === 'pin-point') lengthMm = roundTo(moldBase.heightMm * 0.5 + (layout.cols - 1) * layout.pitchYMm + 40, 5)
  else lengthMm = roundTo((layout.cols - 1) * layout.pitchYMm + (layout.rows - 1) * layout.pitchXMm + 60, 5)
  const sectionAreaMm2 = round1(Math.PI * Math.pow(diameterMm / 2, 2))
  const runnerLayout = count === 1
    ? '单腔直进'
    : gateType === 'hot-runner'
      ? '热流道板分流'
      : layout.rows === 1
        ? '一字形平衡流道'
        : 'H 形平衡流道'
  const runner = { type: gateType === 'hot-runner' ? 'hot-runner' : 'cold', diameterMm, lengthMm, sectionAreaMm2, layout: runnerLayout }
  let sprue = { type: '无（热流道直接进胶）', spec: '热流道系统自带主浇口', priceCny: 0 }
  let spruePart = null
  if (gateType !== 'hot-runner') {
    const shotWeightG = weightG * count * 1.08
    const targetDia = shotWeightG > 500 ? 20 : 16
    const part = pickPart(catalog, { ids: ['sprue-bushing'], names: ['浇口套'], diameterMm: targetDia, limit: 10, keyword: 'A 型' })
    spruePart = normalizePart(part || estimatedPart({
      name: '浇口套',
      spec: 'A 型 Φ' + targetDia,
      standard: 'GB/T 4169.19-2006',
      material: 'SKD61',
      unit: '件',
      priceCny: targetDia >= 20 ? 220 : 180,
      diameterMm: targetDia,
      warnings,
      label: 'A 型浇口套',
    }), '浇口套')
    sprue = {
      type: 'A 型浇口套',
      spec: spruePart.spec || 'A 型 Φ' + targetDia,
      priceCny: spruePart.priceCny,
    }
  }
  let hotRunner = null
  let hotRunnerPart = null
  if (gateType === 'hot-runner') {
    const drops = count
    const part = pickPart(catalog, { ids: ['hot-runner'], names: ['热流道'], keyword: String(drops) + ' 点', limit: 10 })
    hotRunnerPart = normalizePart(part || estimatedPart({
      name: '针阀式热流道系统',
      spec: String(drops) + ' 点针阀式',
      standard: '',
      material: 'H13',
      unit: '套',
      priceCny: 6000 + 2400 * drops,
      warnings,
      label: drops + ' 点热流道系统',
    }), '热流道系统')
    // 针阀热嘴浇口直径按壁厚推导；分流板/热喷嘴/热浇口套/热电偶/接线盒均为公称几何口径，
    // 供加工计划切模板、装配建实体与 BOM 引用，实际以热流道供应商规格为准
    const hotGateDiaMm = round2(clamp(wallThicknessMm * 0.45, 0.8, 2.5))
    hotRunner = {
      type: '针阀式热流道',
      drops,
      priceCny: hotRunnerPart.priceCny,
      controller: '热流道温控箱 ' + Math.max(2, Math.ceil(drops / 2)) + ' 区',
      note: '热流道方案省去冷流道回料，适合 ' + options.quantity + ' 件以上的大批量订单',
      thermocouple: {
        spec: 'J 型 M6×30',
        thread: 'M6',
        diaMm: 6,
        headDiaMm: 10,
        lengthMm: 30,
        standard: '供应商标准（J 型热电偶）',
        source: '供应商目录公称尺寸参考，需复核',
      },
      connectorBox: {
        spec: Math.max(8, drops * 2 + 4) + ' 位接线盒',
        widthMm: clamp(round1(layout.footprintXMm * 0.5), 80, 160),
        lengthMm: 80,
        heightMm: 40,
        pins: Math.max(8, drops * 2 + 4),
        standard: '供应商标准（接线盒）',
        source: '供应商目录公称尺寸参考，需复核',
      },
      geometry: {
        manifold: {
          widthMm: round1(layout.footprintXMm + 60),
          lengthMm: round1(layout.footprintYMm + 60),
          thicknessMm: 35,
        },
        nozzle: { diaMm: 12, valvePinDiaMm: 3, tipDiaMm: 8, gateDiaMm: hotGateDiaMm, lengthMm: 60 },
        sprueBushing: { outerDiaMm: 60, boreDiaMm: 24 },
      },
    }
  }
  const notes = []
  if (gateType === 'direct') {
    // 直壁壳的动模凸台占满内腔，中心主流道不能沿分型面横穿凸台。
    const upper = cavityDepthMm - 2
    const length = moldBase.plateStack.topClampMm + moldBase.plateStack.cavityPlateMm - (entry ? upper + 5 : upper)
    const inlet = round2(clamp(3 + Math.sqrt(weightG) / 10, 3, 5))
    const angle = entry ? 1.2 : 2
    const outlet = round(inlet + 2 * length * Math.tan(angle * Math.PI / 180), entry ? 5 : 2)
    Object.assign(gate, { kind: '圆锥主流道直接进胶', location: '外底面中央', angleDeg: 2,
      inletMm: inlet, depthMm: outlet, widthMm: outlet, landMm: 0, lengthMm: round(length, 5) })
    Object.assign(runner, { lengthMm: 0, diameterMm: 0, sectionAreaMm2: 0, layout: '单腔直进，无分流道' })
    // 目录成品孔可能大于设计入口，必须改用未钻孔毛坯，不能靠截短原浇口套缩孔。
    if (entry) {
      const feedLength = upper + 5 - entry.zMm
      const opening = round(outlet + 2 * feedLength * Math.tan(angle * Math.PI / 180), 5)
      if (opening / 2 + 0.12 > entry.radiusMm) throw new Error('进胶直径超出制品平面可用区域，请重新选择进胶方式。')
      Object.assign(gate, { heightMm: entry.zMm, location: '避开孔窗的外壁平面，模架中心进胶', angleDeg: angle,
        bushingOutletMm: outlet, widthMm: opening, depthMm: opening, extensionMm: round(feedLength, 6) })
    }
    sprue.spec = '定制锥孔 Φ' + inlet + '→Φ' + outlet + '，成品长 ' + gate.lengthMm + ' mm'
    if (spruePart) {
      spruePart.spec = sprue.spec
      spruePart.source = '按设计锥孔定制，价格参照同类目录件，须另询价'
      spruePart.standard = '定制，待核'
      spruePart.estimated = true
      spruePart.dataQuality = 'estimated'
      spruePart.geometry = { ...spruePart.geometry, smallDiaMm: inlet, bigDiaMm: outlet, finishedLengthMm: gate.lengthMm }
      if (entry) {
        // 滑块加厚 A 板后重算未钻孔毛坯，不能沿用目录成品的长度。
        spruePart.geometry.lengthMm = roundUp(gate.lengthMm + 2, 5)
        spruePart.spec = sprue.spec += '，未钻孔毛坯长 ' + spruePart.geometry.lengthMm + ' mm'
      }
    }
    notes.push('按单侧 ' + angle + '° 估算锥孔。' + (entry ? '镶件内延伸 ' + gate.extensionMm + ' mm 至进胶平面，复核接缝台阶与凝料脱出。' : '') + '采用未钻孔毛坯配作，须复核喷嘴内径、外观面浇口痕与凝料脱出，浇口套需单独询价。')
  }
  if (gateType === 'side') notes.push('侧浇口从产品长边进胶，浇口凝料需要人工修剪')
  if (gateType === 'pin-point') notes.push('点浇口需要三板模架，开模时自动拉断点浇口')
  if (gateType === 'hot-runner') notes.push('热流道需要模温机与温控箱，换色和停机需清理流道')
  return {
    gating: { type: gateType, gate, runner, sprue, hotRunner, notes },
    spruePart,
    hotRunnerPart,
  }
}

function selectCoolingDiameter({ footprintX, footprintY, rules }) {
  const big = Math.max(footprintX, footprintY)
  const list = Array.isArray(rules.coolingDiametersMm) && rules.coolingDiametersMm.length > 0
    ? rules.coolingDiametersMm
    : [8, 10, 12, 14]
  if (big < 180) return list[0]
  if (big < 350) return list[Math.min(1, list.length - 1)]
  if (big < 600) return list[Math.min(2, list.length - 1)]
  return list[list.length - 1]
}

function buildCooling({ material, insertSize, cavityHeightMm, rules, catalog, warnings, layout }) {
  const diameterMm = selectCoolingDiameter({ footprintX: insertSize.xMm, footprintY: insertSize.yMm, rules })
  const distanceMm = round1(diameterMm * finite(rules.cooling && rules.cooling.distanceFactor, 1.8))
  const pitchMm = round1(diameterMm * finite(rules.cooling && rules.cooling.pitchFactor, 3))
  const passesFor = (spanMm) => clamp(Math.ceil(spanMm / pitchMm) + 1, finite(rules.cooling && rules.cooling.minPasses, 2), 12)
  const circuitLength = (passes, runMm) => round1(passes * runMm + Math.max(0, passes - 1) * pitchMm)
  const circuits = []
  const sideSpecs = [
    { side: 'cavity', prefix: 'CV', span: insertSize.xMm, run: insertSize.yMm, baffle: null },
    { side: 'core', prefix: 'CR', span: insertSize.xMm, run: insertSize.yMm, baffle: cavityHeightMm > 80 ? '隔水片 2 片' : null },
  ]
  for (const spec of sideSpecs) {
    const split = spec.span > 320 ? 2 : 1
    const totalPasses = passesFor(spec.span)
    const passes = Math.max(2, Math.ceil(totalPasses / split))
    for (let index = 0; index < split; index += 1) {
      circuits.push({
        id: spec.prefix + (index + 1),
        side: spec.side,
        loops: passes,
        lengthMm: circuitLength(passes, spec.run),
        inlets: '进水 ' + (index + 1) + ' 路（1/4 英寸水嘴）',
        outlet: '出水 ' + (index + 1) + ' 路',
        baffle: spec.baffle,
        notes: spec.side === 'cavity' ? '沿型腔长边蛇形排布' : '沿型芯长边蛇形排布',
      })
    }
  }
  // P1 机构级冷却：深型芯/深型腔按高度增加隔水片（baffle）或喷泉管（bubbler），
  // 位置按型腔排位实例回填，z 向深度由加工计划按镶件与模板厚度解析，避免设计/计划两处口径漂移
  const coolingType = cavityHeightMm >= 120 ? 'bubbler' : (cavityHeightMm >= 60 ? 'baffle' : '')
  const baffles = []
  const bubblers = []
  if (coolingType) {
    const instanceList = layout && Array.isArray(layout.instances) && layout.instances.length > 0
      ? layout.instances
      : [{ label: 'C1', cxMm: 0, cyMm: 0 }]
    for (const instance of instanceList) {
      const item = {
        id: (coolingType === 'bubbler' ? 'BUB-' : 'BAF-') + toText(instance.label, 'C1'),
        xMm: round1(finite(instance.cxMm, 0)),
        yMm: round1(finite(instance.cyMm, 0)),
        type: coolingType,
        diaMm: diameterMm,
        depthMm: round1(clamp(cavityHeightMm * 0.7, 25, 120)),
      }
      if (coolingType === 'bubbler') bubblers.push(item)
      else baffles.push(item)
    }
    const coreCircuit = circuits.find((item) => item.side === 'core')
    if (coreCircuit) {
      coreCircuit.baffles = baffles
      coreCircuit.bubblers = bubblers
    }
  }
  for (const circuit of circuits) {
    if (!Array.isArray(circuit.baffles)) circuit.baffles = []
    if (!Array.isArray(circuit.bubblers)) circuit.bubblers = []
  }
  const fittingSize = diameterMm <= 10 ? '1/4' : '3/8'
  const fittingQty = circuits.length * 2
  const fittingPart = normalizePart(
    pickPart(catalog, { ids: ['water-fitting'], names: ['水嘴'], keyword: fittingSize + ' 英寸', limit: 10 })
      || estimatedPart({
        name: '快插水嘴',
        spec: fittingSize + ' 英寸',
        standard: '',
        material: '黄铜',
        unit: '件',
        priceCny: fittingSize === '1/4' ? 18 : 26,
        warnings,
        label: fittingSize + ' 英寸快插水嘴',
      }),
    '快插水嘴',
  )
  const plugPart = normalizePart(
    pickPart(catalog, { ids: ['water-plug'], names: ['堵头'], keyword: '1/4 英寸', limit: 10 })
      || estimatedPart({
        name: '水路堵头',
        spec: '1/4 英寸',
        standard: '',
        material: '黄铜',
        unit: '件',
        priceCny: 8,
        warnings,
        label: '1/4 英寸水路堵头',
      }),
    '水路堵头',
  )
  const plugQty = circuits.length + 2
  const totalLengthMm = round1(sumNumbers(circuits.map((item) => item.lengthMm)))
  const junctionBlock = {
    type: '集水块/水排',
    widthMm: round1(clamp(60 + circuits.length * 24, 100, 240)),
    lengthMm: 45,
    heightMm: 30,
    ports: circuits.length * 2,
    fittingThread: fittingSize + ' 英寸',
    standard: '厂标（参考）',
    source: '厂标集水块公称尺寸参考，需复核',
    baffleType: coolingType || 'none',
  }
  const cooling = {
    medium: '常温水',
    diameterMm,
    distanceToSurfaceMm: distanceMm,
    pitchMm,
    circuits,
    baffles,
    bubblers,
    junctionBlock,
    totalLengthMm,
    fittings: [
      { category: 'water-fitting', spec: fittingPart.spec || fittingSize + ' 英寸', qty: fittingQty, unitPriceCny: fittingPart.priceCny },
      { category: 'water-plug', spec: plugPart.spec || '1/4 英寸', qty: plugQty, unitPriceCny: plugPart.priceCny },
    ],
    pressureTest: '按批准规程逐回路试压，记录压力、保压时间和渗漏情况',
    notes: [
      '冷却介质为常温水，模温约 ' + round1(material.moldTempC) + ' °C',
      '水路距型面 ' + distanceMm + ' mm（约 1.8 倍水路直径），间距 ' + pitchMm + ' mm（约 3 倍水路直径）',
      coolingType === 'baffle'
        ? '型芯较深，增加隔水片 ' + baffles.length + ' 片强化芯部冷却，隔水片与镶件/顶针/螺钉间距需按加工计划复核'
        : coolingType === 'bubbler'
          ? '型芯很深，增加喷泉管 ' + bubblers.length + ' 支强化芯部冷却，喷泉管与镶件/顶针/螺钉间距需按加工计划复核'
          : '型芯深度未达隔水片/喷泉管阈值，按常规直通水路布置',
      '集水块/水排按 ' + circuits.length * 2 + ' 路接口配置，接软管到各回路侧面水嘴',
      '水路按经验规则布置，未做模流分析，实际需按模流结果调整',
    ],
  }
  return { cooling, fittingPart, plugPart, fittingQty, plugQty }
}

const PIN_PATTERNS = {
  2: [[-0.3, 0], [0.3, 0]],
  3: [[-0.3, -0.28], [0.3, -0.28], [0, 0.3]],
  4: [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]],
  5: [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3], [0, 0]],
  6: [[-0.3, -0.3], [0, -0.3], [0.3, -0.3], [-0.3, 0.3], [0, 0.3], [0.3, 0.3]],
  8: [[-0.3, -0.3], [0, -0.3], [0.3, -0.3], [-0.3, 0], [0.3, 0], [-0.3, 0.3], [0, 0.3], [0.3, 0.3]],
}

function pinFractions(count) {
  if (PIN_PATTERNS[count]) return PIN_PATTERNS[count]
  const points = []
  const cols = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)
  for (let row = 0; row < rows && points.length < count; row += 1) {
    for (let col = 0; col < cols && points.length < count; col += 1) {
      const fx = cols === 1 ? 0 : -0.3 + (0.6 * col) / (cols - 1)
      const fy = rows === 1 ? 0 : -0.3 + (0.6 * row) / (rows - 1)
      points.push([fx, fy])
    }
  }
  return points
}

function choosePinDiameter({ areaPerCavityCm2, widthMm, lengthMm, rules }) {
  const list = Array.isArray(rules.ejectorPinDiametersMm) && rules.ejectorPinDiametersMm.length > 0
    ? rules.ejectorPinDiametersMm.slice().sort((a, b) => a - b)
    : [2.5, 3, 4, 5, 6, 8]
  let target = areaPerCavityCm2 < 30 ? 2.5 : areaPerCavityCm2 < 80 ? 3 : areaPerCavityCm2 < 200 ? 4 : areaPerCavityCm2 < 400 ? 5 : areaPerCavityCm2 < 800 ? 6 : 8
  const limit = Math.min(widthMm, lengthMm) / 10
  const allowed = list.filter((item) => item <= limit + 0.01)
  if (allowed.length > 0) target = Math.min(target, allowed[allowed.length - 1])
  return clamp(target, list[0], list[list.length - 1])
}

function buildEjection({ layout, widthMm, lengthMm, weightG, projectedAreaCm2, material, moldBase, rules, catalog, warnings }) {
  const areaPerCavity = Math.max(projectedAreaCm2, 1)
  let perCavity = clamp(Math.round(4 + areaPerCavity / 45), 4, 12)
  const maxCount = finite(rules.ejector && rules.ejector.maxCount, 24)
  if (perCavity * layout.count > maxCount) perCavity = Math.max(2, Math.floor(maxCount / layout.count))
  const fractionList = pinFractions(perCavity)
  const targetDia = choosePinDiameter({ areaPerCavityCm2: areaPerCavity, widthMm, lengthMm, rules })
  const rawLength = moldBase.plateStack.spacerMm + moldBase.plateStack.supportPlateMm + moldBase.plateStack.corePlateMm + 2
  const targetLength = roundUp(rawLength, 5)
  const pinRecord = normalizePart(
    pickPart(catalog, { ids: ['ejector-pin'], names: ['顶针'], diameterMm: targetDia, lengthMm: targetLength, lengthMode: 'min', limit: 30 })
      || estimatedPart({
        name: '顶针',
        spec: 'Φ' + targetDia + '×' + targetLength,
        standard: 'GB/T 4169.1-2006',
        material: 'SKD61',
        unit: '件',
        priceCny: 6 + targetDia * 2,
        diameterMm: targetDia,
        lengthMm: targetLength,
        warnings,
        label: '顶针 Φ' + targetDia + '×' + targetLength,
      }),
    '顶针',
  )
  const pinDiaMm = finite(pinRecord.diameterMm, targetDia)
  const pinLengthMm = finite(pinRecord.lengthMm, targetLength)
  const pins = []
  let index = 1
  for (const instance of layout.instances) {
    for (const fraction of fractionList) {
      pins.push({
        id: 'EJ-' + String(index).padStart(2, '0'),
        xMm: round1(instance.cxMm + fraction[0] * widthMm),
        yMm: round1(instance.cyMm + fraction[1] * lengthMm),
        diaMm: pinDiaMm,
        lengthMm: pinLengthMm,
        spec: pinRecord.spec || 'Φ' + pinDiaMm + '×' + pinLengthMm,
        qty: 1,
        unitPriceCny: pinRecord.priceCny,
      })
      index += 1
    }
  }
  const springTarget = clamp(Math.round(pinDiaMm * 6), 25, 50)
  const springRecord = normalizePart(
    pickPart(catalog, { ids: ['spring'], names: ['弹簧'], diameterMm: springTarget, lengthMm: pinLengthMm, lengthMode: 'nearest', limit: 20 })
      || estimatedPart({
        name: '复位弹簧',
        spec: 'Φ' + springTarget + '×' + pinLengthMm,
        standard: 'GB/T 2089-2009（弹簧类型待核）',
        material: '60Si2Mn',
        unit: '件',
        priceCny: 18 + springTarget * 0.2,
        diameterMm: springTarget,
        lengthMm: pinLengthMm,
        warnings,
        label: '复位弹簧',
      }),
    '复位弹簧',
  )
  const springCount = Math.round(finite(rules.ejector && rules.ejector.springCount, 4))
  const koDiaMm = clamp(Math.round(finite(rules.ejector && rules.ejector.koHoleDiaMm, 32)), 20, 60)
  const koCount = Math.round(finite(rules.ejector && rules.ejector.koHoleCount, 2))
  const ejection = {
    type: 'ejector-pins',
    pins,
    pinSummary: {
      diaMm: pinDiaMm,
      count: pins.length,
      lengthMm: pinLengthMm,
      totalLengthMm: round1(pins.length * pinLengthMm),
    },
    springs: [{ spec: springRecord.spec || 'Φ' + springTarget + '×' + pinLengthMm, count: springCount, unitPriceCny: springRecord.priceCny }],
    koHole: { diaMm: koDiaMm, count: koCount },
    notes: [
      '顶针长度按方铁 + 支承板 + B 板厚度并圆整到标准长度',
      '顶针按投影面积经验布点 ' + pins.length + ' 支，未避让产品孔位与滑块，详细设计需核对',
      '顶出行程与顶针板复位由注塑机顶棍 + 复位弹簧保证',
    ],
  }
  return { ejection, pinRecord, springRecord, springCount }
}

function normalizeAxisVector(axis) {
  const values = Array.isArray(axis) ? axis.map((item) => finite(item, 0)) : [0, 0, 0]
  const length = Math.sqrt(values[0] * values[0] + values[1] * values[1] + values[2] * values[2])
  if (length <= 1e-9) return [0, 0, 0]
  return [round2(values[0] / length), round2(values[1] / length), round2(values[2] / length)]
}

function directionFromAxis(axis) {
  const values = normalizeAxisVector(axis)
  const absolute = values.map((item) => Math.abs(item))
  if (absolute[0] >= absolute[1] && absolute[0] >= absolute[2]) return values[0] >= 0 ? '+X' : '-X'
  if (absolute[1] >= absolute[2]) return values[1] >= 0 ? '+Y' : '-Y'
  return '+X'
}

/** 产品长边在 3D 排位中沿模架 Y 布置（mold_assembly 对 xlen > ylen 的产品旋转 90°），倒扣轴需同步旋转。 */
function productLayoutRotationDeg(analysis) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
  const x = finite(bbox.x, 0)
  const y = finite(bbox.y, 0)
  if (x > 0 && y > 0 && x > y + 1e-6) return 90
  return 0
}

function rotateAxisForLayout(axis, rotationDeg) {
  const values = normalizeAxisVector(axis)
  if (rotationDeg === 90) return [round2(-values[1]), round2(values[0]), round2(values[2])]
  if (rotationDeg === -90) return [round2(values[1]), round2(-values[0]), round2(values[2])]
  return values
}

/**
 * 侧向倒扣的孔位从产品孔表回填到模具坐标（模架中心 + 分型面 z=0）。
 * 产品在 3D 排位中按包围盒中心平移到原点、长边转 90°，分析坐标按模型包围盒中心近似；
 * 中心缺失时返回 null，由加工计划退回镶件边缘对齐，不臆造位置。
 */
function undercutCenterInMold({ analysis, undercut, scaleFactor, partingPositionMm, rotationDeg }) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const holes = Array.isArray(product.holes) ? product.holes : []
  const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
  const axis = normalizeAxisVector(undercut.axis)
  const sizeMm = finite(undercut.sizeMm, 0)
  if (String(undercut.kind || '') !== 'side-hole' || sizeMm <= 0) return null
  const match = holes.find((hole) => {
    if (!hole || typeof hole !== 'object' || hole.mode !== 'side') return false
    if (undercut.holeId && hole.id !== undercut.holeId) return false
    if (Math.abs(finite(hole.diameterMm, 0) - sizeMm) > 0.5) return false
    const holeAxis = normalizeAxisVector(hole.axis)
    return Math.abs(Math.abs(holeAxis[0] * axis[0] + holeAxis[1] * axis[1] + holeAxis[2] * axis[2]) - 1) < 1e-3
  })
  if (!match) return null
  const scale = finite(scaleFactor, 1)
  const origin = product.geometry?.originMm || [0, 0, 0]
  const rawX = (finite(match.xMm, 0) - origin[0]) * scale
  const rawY = (finite(match.yMm, 0) - origin[1]) * scale
  const rawZ = (finite(match.zMm, 0) - origin[2]) * scale
  const rotated = rotationDeg === 90
    ? { xMm: round2(-rawY), yMm: round2(rawX) }
    : { xMm: round2(rawX), yMm: round2(rawY) }
  const zBase = finite(bbox.z, 0) * scale
  return {
    xMm: rotated.xMm,
    yMm: rotated.yMm,
    zMm: round2(rawZ - finite(partingPositionMm, zBase * 0.6)),
    quality: product.geometry?.originMm ? '按产品包围盒中心和底面定位，已计收缩率与排位转角' : '按产品中心与底面原点假设换算，需按实际排位复核',
  }
}

/**
 * 滑块/斜顶机构：每个倒扣映射为一套机构，输出真实抽芯参数（方向/行程/角度/斜导柱/耐磨板/滑座/限位）。
 * 滑块行程 = 倒扣尺寸 + 3~5 mm，斜导柱 12–20°（默认 15°）；斜顶 3–8°、行程取顶出行程并带导滑槽。
 */
function buildSliders({ analysis, options, steelSlider, rules, heightMm, catalog, warnings, moldBase, layout, insertSize, coreHeightMm, scaleFactor, partingPositionMm }) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const undercuts = Array.isArray(product.undercuts) ? product.undercuts.filter((item) => item && typeof item === 'object') : []
  const mechanisms = []
  const lifters = []
  if (options.slider === 'none') {
    if (undercuts.length > 0) warnings.push('分析发现 ' + undercuts.length + ' 处倒扣，但 slider=none 已关闭滑块/斜顶，需要人工确认脱模方案')
    return { sliders: mechanisms, lifters, undercuts }
  }
  const clearance = finite(rules.requirements && rules.requirements.sliderClearanceMm, 10)
  const rotationDeg = productLayoutRotationDeg(analysis)
  const stack = moldBase && moldBase.plateStack ? moldBase.plateStack : {}
  const ejectionStrokeMm = clamp(roundTo(finite(stack.spacerMm, 60), 5), 20, 150)
  const footprintX = finite(layout && layout.footprintXMm, finite(insertSize && insertSize.xMm, 160))
  const footprintY = finite(layout && layout.footprintYMm, finite(insertSize && insertSize.yMm, 120))
  for (let index = 0; index < undercuts.length; index += 1) {
    const undercut = undercuts[index]
    const kind = toText(undercut.kind, 'side-hole')
    const isLifter = kind === 'boss' || /内部倒扣|内部抽芯/.test(toText(undercut.note, ''))
    const sizeMm = clamp(finite(undercut.sizeMm, 10), 2, 200)
    const axisPlan = rotateAxisForLayout(undercut.axis, rotationDeg)
    const direction = directionFromAxis(axisPlan)
    let center = undercutCenterInMold({ analysis, undercut, scaleFactor, partingPositionMm, rotationDeg })
    if (center && layout.instances?.length === 1) {
      center.xMm = round2(center.xMm + layout.instances[0].cxMm)
      center.yMm = round2(center.yMm + layout.instances[0].cyMm)
    }
    if (!center && isLifter) {
      // 横向凸台/内部倒扣没有孔位可回填时，按抽芯方向在镶件半幅内偏置推定斜顶位置，跨镶件中心仍可顶出
      const halfX = finite(insertSize && insertSize.xMm, 160) / 2
      const halfY = finite(insertSize && insertSize.yMm, 120) / 2
      const signX = direction === '-X' ? -1 : direction === '+X' ? 1 : 0
      const signY = direction === '-Y' ? -1 : direction === '+Y' ? 1 : 0
      center = {
        xMm: round1(signX * halfX * 0.45),
        yMm: round1(signY * halfY * 0.45),
        zMm: round1(-finite(partingPositionMm, heightMm * 0.6) * 0.5),
        quality: '无倒扣孔位数据，按抽芯方向与镶件半幅推定，需人工确认',
      }
    }
    const angleDeg = isLifter
      ? clamp(round1(4 + sizeMm / 20), 3, 8)
      : (sizeMm >= 80 ? 18 : 15)
    // 滑块行程按契约取倒扣尺寸 + 3~5 mm；斜顶行程取顶出行程，保证顶出时脱开倒扣
    // 行程必须 ≥ 倒扣尺寸 + 3 mm（P1 校核硬性下限），再按 5 mm 档向上取整，避免向最近取整落到下限以下
    const sliderStrokeMm = clamp(Math.ceil((sizeMm + 4) / 5) * 5, Math.max(10, sizeMm + 3), 150)
    const strokeMm = isLifter ? ejectionStrokeMm : sliderStrokeMm
    const bodySize = isLifter
      ? {
        xMm: roundTo(clamp(sizeMm + 24, 30, 120), 5),
        yMm: roundTo(clamp(sizeMm + 24, 30, 120), 5),
        zMm: roundTo(clamp(coreHeightMm * 0.5, 20, 60), 5),
      }
      : {
        xMm: roundTo(clamp(strokeMm + 40, 40, Math.max(40, footprintX * 0.6)), 5),
        yMm: roundTo(clamp(sizeMm + 60, 50, Math.max(50, footprintY * 0.6)), 5),
        zMm: roundTo(clamp(heightMm * 0.4, 40, 120), 5),
      }
    const pinDiaMm = isLifter
      ? clamp(roundTo(Math.max(8, sizeMm * 0.8), 1), 8, 20)
      : (strokeMm <= 25 ? 12 : strokeMm <= 60 ? 16 : 20)
    const angleRad = (angleDeg * Math.PI) / 180
    // 斜导柱长度按行程反算：所需开模垂直行程 = 行程 / tanθ，导柱长度 = 垂直行程 / cosθ + 导向余量
    const verticalTravelMm = isLifter
      ? finite(coreHeightMm, 40) + finite(stack.supportPlateMm, 0) * 0.5
      : strokeMm / Math.max(0.05, Math.tan(angleRad))
    const pinLengthMm = roundTo(verticalTravelMm / Math.max(0.2, Math.cos(angleRad)) + (isLifter ? 20 : 16), 5)
    const ids = isLifter ? ['lifter'] : ['slider']
    const names = isLifter ? ['斜顶'] : ['滑块']
    const part = pickPart(catalog, { ids, names, keyword: isLifter ? '斜顶组件' : '滑块组件', limit: 10 })
    const fallbackPrice = isLifter ? 900 + strokeMm * 25 : 1600 + strokeMm * 18 + sizeMm * 25
    const record = normalizePart(part || estimatedPart({
      name: isLifter ? '斜顶组件' : '滑块组件',
      spec: (isLifter ? '斜顶 ' : '滑块 ') + '行程 ' + strokeMm + ' mm / ' + angleDeg + '°',
      standard: '厂标（参考）',
      material: steelSlider.name,
      unit: '套',
      priceCny: fallbackPrice,
      warnings,
      label: isLifter ? '斜顶组件' : '滑块组件',
    }), isLifter ? '斜顶组件' : '滑块组件')
    const mechanism = {
      id: (isLifter ? 'LIFT-' : 'SLD-') + (index + 1),
      kind: isLifter ? 'lifter' : 'slider',
      direction,
      undercut: {
        axis: normalizeAxisVector(undercut.axis),
        axisInMold: axisPlan,
        sizeMm,
        kind,
        note: toText(undercut.note, ''),
        centerMm: center,
      },
      strokeMm,
      angleDeg,
      size: bodySize,
      bodySize,
      insert: isLifter
        ? { xMm: round1(pinDiaMm), yMm: round1(pinDiaMm), zMm: roundTo(clamp(coreHeightMm * 0.8, 20, 80), 5) }
        : { xMm: roundTo(clamp(sizeMm + 10, 16, 60), 5), yMm: roundTo(clamp(sizeMm + 10, 16, 60), 5), zMm: roundTo(clamp(bodySize.zMm * 0.6, 20, 70), 5) },
      anglePin: isLifter ? null : {
        diaMm: pinDiaMm,
        angleDeg,
        lengthMm: roundTo(clamp(pinLengthMm, 40, 220), 5),
        headDiaMm: round1(pinDiaMm * 1.6),
        headThicknessMm: round1(clamp(pinDiaMm * 0.5, 6, 12)),
      },
      lifterPin: isLifter ? { diaMm: pinDiaMm, lengthMm: pinLengthMm } : null,
      wearPlateCount: isLifter ? 1 : 2,
      materialId: steelSlider.id,
      priceCny: record.priceCny,
      standard: toText(record.standard, '厂标（参考）'),
      source: toText(record.source, '标准件目录公称尺寸参考，需复核'),
      note: (isLifter ? '斜顶抽芯：' : '滑块抽芯：') + toText(undercut.note, kind)
        + '；倒扣 ' + sizeMm + ' mm，行程 ' + strokeMm + ' mm，角度 ' + angleDeg + '°'
        + (center ? '，孔位按分析回填' : '，孔位需人工确认'),
    }
    mechanisms.push(mechanism)
    if (isLifter) lifters.push(mechanism)
  }
  return { sliders: mechanisms, lifters, undercuts }
}

/**
 * 机构摘要：滑块/斜顶/热流道/冷却回路与隔水片数量，供报告、预览与 P1 校核直接读取。
 * 数值全部来自本次设计结果，缺项为 0，不写占位猜测值。
 */
function buildMechanismSummary({ sliders, lifters, gating, cooling }) {
  const sliderList = Array.isArray(sliders) ? sliders.filter((item) => item && item.kind !== 'lifter') : []
  const lifterList = Array.isArray(lifters) ? lifters.filter((item) => item && typeof item === 'object') : []
  const hotRunner = gating && gating.hotRunner && typeof gating.hotRunner === 'object' ? gating.hotRunner : null
  const circuits = cooling && Array.isArray(cooling.circuits) ? cooling.circuits : []
  const baffles = cooling && Array.isArray(cooling.baffles) ? cooling.baffles : []
  const bubblers = cooling && Array.isArray(cooling.bubblers) ? cooling.bubblers : []
  return {
    sliderCount: sliderList.length,
    lifterCount: lifterList.length,
    hotRunner: hotRunner
      ? {
        enabled: true,
        drops: Math.round(finite(hotRunner.drops, 0)),
        nozzleCount: Math.round(finite(hotRunner.drops, 0)),
        thermocoupleCount: Math.round(finite(hotRunner.drops, 0)) + 1,
        type: toText(hotRunner.type, '针阀式热流道'),
      }
      : { enabled: false, drops: 0, nozzleCount: 0, thermocoupleCount: 0, type: '' },
    circuits: circuits.length,
    baffles: baffles.length + bubblers.length,
    strokes: {
      sliders: sliderList.map((item) => ({ id: item.id, strokeMm: round1(item.strokeMm), angleDeg: round1(item.angleDeg) })),
      lifters: lifterList.map((item) => ({ id: item.id, strokeMm: round1(item.strokeMm), angleDeg: round1(item.angleDeg) })),
    },
    note: '滑块/斜顶为规则化机构参考：行程按倒扣尺寸/顶出行程推导，斜导柱角度 12–20°、斜顶 3–8°；抽芯顺序、限位与强度需模具厂复核，未做运动学求解',
  }
}

/**
 * 机构与模架紧固件的让位：滑块槽/斜导柱孔会占用 B 板与 A/面板的螺钉位置，
 * 这里在生成设计时把冲突的螺钉坐标沿板面平移到空位，保证加工计划与装配孔系一致。
 * 只改模架数据里的螺钉坐标，不改数量/规格；移动失败写 warning 交人工处理。
 */
function nudgeScrewsClearOfMechanisms({ moldBase, sliders, warnings }) {
  const sliderList = Array.isArray(sliders) ? sliders.filter((item) => item && item.kind === 'slider') : []
  if (sliderList.length === 0 || !moldBase || !Array.isArray(moldBase.screws)) return
  const stack = moldBase.plateStack && typeof moldBase.plateStack === 'object' ? moldBase.plateStack : {}
  const halfWidth = finite(moldBase.wMm, 200) / 2
  const halfLength = finite(moldBase.lMm, 250) / 2
  const topZ = finite(stack.cavityPlateMm, 40) + finite(stack.topClampMm, 25)
  const mechanisms = sliderList.map((slider) => {
    const size = slider.size && typeof slider.size === 'object' ? slider.size : {}
    const undercut = slider.undercut && typeof slider.undercut === 'object' ? slider.undercut : {}
    const centerSource = undercut.centerMm && typeof undercut.centerMm === 'object' ? undercut.centerMm : {}
    const direction = String(slider.direction || '+Y')
    const sign = direction.startsWith('-') ? -1 : 1
    const isY = direction.includes('Y')
    const bodyX = finite(size.xMm, 50)
    const bodyY = finite(size.yMm, 70)
    const bodyZ = finite(size.zMm, 40)
    const cx = isY ? finite(centerSource.xMm, 0) : sign * (halfWidth - 6 - bodyX / 2)
    const cy = isY ? sign * (halfLength - 6 - bodyY / 2) : finite(centerSource.yMm, 0)
    const cavitySide = finite(centerSource.zMm, -1) > 0
    const undercutSize = finite(undercut.sizeMm, 10)
    const alongHalf = isY ? bodyY / 2 : bodyX / 2
    const perpHalf = (isY ? bodyX : bodyY) / 2 + 10
    const innerAlong = (isY ? cy : cx) - sign * alongHalf
    const outerAlong = (isY ? cy : cx) + sign * (alongHalf + undercutSize / 2 + 12)
    const angle = finite(slider.angleDeg, 15)
    const entryOffset = Math.tan((angle * Math.PI) / 180) * (topZ + 1)
    const entryX = isY ? cx : cx + sign * entryOffset
    const entryY = isY ? cy + sign * entryOffset : cy
    return { cx, cy, isY, sign, bodyZ, innerAlong, outerAlong, perpHalf, entryX, entryY, cavitySide }
  })
  const groupPositions = []
  for (const group of moldBase.screws) {
    if (!group || !Array.isArray(group.positions)) continue
    for (const position of group.positions) groupPositions.push({ group, position })
  }
  const guidePositions = moldBase.guide && Array.isArray(moldBase.guide.positions) ? moldBase.guide.positions : []
  const guideClearance = (moldBase.guide && finite(moldBase.guide.pinHeadDiaMm, 30) / 2 + 6) || 20
  const segmentDistance = (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1
    const dy = y2 - y1
    const lengthSq = dx * dx + dy * dy
    const t = lengthSq > 1e-9 ? clamp(((px - x1) * dx + (py - y1) * dy) / lengthSq, 0, 1) : 0
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
  }
  const conflictOf = (plateId, xMm, yMm, ignorePosition) => {
    for (const mechanism of mechanisms) {
      if (plateId === (mechanism.cavitySide ? 'cavity-plate' : 'core-plate')) {
        const along = mechanism.isY ? yMm : xMm
        const perp = mechanism.isY ? xMm : yMm
        const low = Math.min(mechanism.innerAlong, mechanism.outerAlong) - 2
        const high = Math.max(mechanism.innerAlong, mechanism.outerAlong) + 2
        if (along >= low && along <= high && Math.abs(perp - (mechanism.isY ? mechanism.cx : mechanism.cy)) <= mechanism.perpHalf + 2) {
          return '滑块槽'
        }
      }
      if (plateId === 'top-clamp' || plateId === 'cavity-plate') {
        const distance = segmentDistance(xMm, yMm, mechanism.cx, mechanism.cy, mechanism.entryX, mechanism.entryY)
        if (distance < 11.0) return '斜导柱孔'
      }
    }
    for (const item of groupPositions) {
      if (item === ignorePosition || !item.position || item.position === ignorePosition) continue
      if (Math.abs(finite(item.position.xMm) - xMm) < 16 && Math.abs(finite(item.position.yMm) - yMm) < 16) return '其他螺钉'
    }
    for (const position of guidePositions) {
      if (Math.hypot(finite(position.xMm) - xMm, finite(position.yMm) - yMm) < guideClearance + 8) return '导柱'
    }
    return ''
  }
  for (const item of groupPositions) {
    const group = item.group
    const position = item.position
    if (!position || typeof position !== 'object') continue
    const plates = [group.fromPlate, group.toPlate].filter(Boolean)
    let xMm = finite(position.xMm, 0)
    let yMm = finite(position.yMm, 0)
    let conflict = ''
    for (const plateId of plates) {
      conflict = conflictOf(plateId, xMm, yMm, item)
      if (conflict) break
    }
    if (!conflict) continue
    const candidates = []
    for (let radius = 10; radius <= 140; radius += 10) {
      candidates.push([radius, 0], [-radius, 0], [0, radius], [0, -radius], [radius, radius], [-radius, radius], [radius, -radius], [-radius, -radius])
    }
    let resolved = null
    for (const pair of candidates) {
      const nextX = round1(xMm + pair[0])
      const nextY = round1(yMm + pair[1])
      if (Math.abs(nextX) > halfWidth - 12 || Math.abs(nextY) > halfLength - 12) continue
      let candidateConflict = ''
      for (const plateId of plates) {
        candidateConflict = conflictOf(plateId, nextX, nextY, item)
        if (candidateConflict) break
      }
      if (!candidateConflict) {
        resolved = { xMm: nextX, yMm: nextY }
        break
      }
    }
    if (resolved) {
      position.xMm = resolved.xMm
      position.yMm = resolved.yMm
      warnings.push('模架螺钉 ' + toText(group.id, 'SC') + ' 与' + conflict + '冲突，已从 ('
        + round1(xMm) + ', ' + round1(yMm) + ') 让位到 (' + resolved.xMm + ', ' + resolved.yMm + ') mm')
    } else {
      warnings.push('模架螺钉 ' + toText(group.id, 'SC') + ' 与' + conflict + '冲突且找不到让位空位，需人工调整模架螺钉或机构位置')
    }
  }
}

function buildVenting({ material, count, rules }) {
  const ventingRules = rules.venting || RULES_FALLBACK.venting
  const deepVent = /PP|PE|PA|POM/i.test(material.id)
  const depthMm = deepVent ? finite(ventingRules.depthMm, 0.03) : Math.min(finite(ventingRules.depthMm, 0.03), 0.02)
  const widthMm = finite(ventingRules.widthMm, 6)
  const ventCount = clamp(count + 3, finite(ventingRules.minCount, 4), finite(ventingRules.maxCount, 8))
  return {
    depthMm: round2(depthMm),
    widthMm: round1(widthMm),
    count: Math.round(ventCount),
    notes: [
      '沿分型面周边均布排气槽，' + material.id + ' 排气深度取 ' + round2(depthMm) + ' mm',
      '熔接痕与困气位置在试模后按需补开排气',
    ],
  }
}

function buildMachine({ options, rules, moldBase, projectedAreaCm2, count, weightG, material, gating, warnings }) {
  const projectedTotalCm2 = round2(projectedAreaCm2 * count * (gating.type === 'hot-runner' ? 1.03 : 1.08))
  const clampForceT = round1(projectedTotalCm2 * material.cavityPressureMPa * 0.0102 * 1.2)
  const tonnages = Array.isArray(rules.machineTonnagesT) && rules.machineTonnagesT.length > 0
    ? rules.machineTonnagesT.slice().sort((a, b) => a - b)
    : RULES_FALLBACK.machineTonnagesT
  const notes = []
  let tonnageT = 0
  if (options.machineTonnageT > 0) {
    tonnageT = options.machineTonnageT
    if (tonnageT + 0.01 < clampForceT) {
      warnings.push('指定注塑机 ' + tonnageT + ' T 小于估算锁模力 ' + clampForceT + ' T，存在飞边风险，需要更大机台')
    }
  } else {
    const rangeMin = finite(moldBase.machineMinT, 80)
    const rangeMax = finite(moldBase.machineMaxT, 1600)
    const inRange = tonnages.filter((item) => item >= clampForceT && item >= rangeMin && item <= rangeMax)
    if (inRange.length > 0) {
      tonnageT = inRange[0]
    } else {
      const above = tonnages.filter((item) => item >= clampForceT)
      if (above.length > 0) {
        tonnageT = above[0]
        notes.push('标准吨位 ' + tonnageT + ' T 超出模架推荐机台范围 ' + rangeMin + '–' + rangeMax + ' T，需核对机台模板尺寸')
      } else {
        tonnageT = tonnages[tonnages.length - 1]
        warnings.push('估算锁模力 ' + clampForceT + ' T 超过内置最大标准吨位 ' + tonnageT + ' T，需要非标机台')
      }
    }
  }
  let runnerWeightG = 0
  if (gating.type === 'hot-runner') {
    runnerWeightG = round2(Math.max(4, count * 2))
  } else {
    const runnerVolume = Math.PI * Math.pow(gating.runner.diameterMm / 2, 2) * gating.runner.lengthMm
    const { inletMm, widthMm, lengthMm } = gating.gate
    const sprueVolume = gating.type === 'direct'
      ? Math.PI * lengthMm * (inletMm ** 2 + inletMm * widthMm + widthMm ** 2) / 12
      : Math.PI * Math.pow(8, 2) * 60
    runnerWeightG = round2(((runnerVolume + sprueVolume) * material.densityGCm3) / 1000)
  }
  const shotWeightG = round2(weightG * count + runnerWeightG)
  return {
    tonnageT,
    modelHint: tonnageT + ' T 标准注塑机',
    shotWeightG,
    clampForceT,
    projectedAreaCm2: projectedTotalCm2,
    safetyFactor: 1.2,
    notes,
  }
}

function pickOrEstimate(catalog, spec, fallback, warnings) {
  const picked = pickPart(catalog, spec)
  if (picked) return normalizePart(picked, fallback.name)
  return normalizePart(estimatedPart({ ...fallback, warnings, label: spec.label || fallback.name }), fallback.name)
}

function screwDiameter(specText) {
  const match = /M(\d+)/.exec(String(specText || ''))
  return match ? Number(match[1]) : 10
}

function buildStandardParts({ catalog, moldBase, ejectionResult, coolingResult, gatingResult, machine, options, sliders, warnings }) {
  const lines = []
  const add = (category, part, qty, fallbackName) => {
    if (!part) return
    const categoryId = toText(part.categoryId, '')
    const geometry = part.geometry && typeof part.geometry === 'object'
      ? JSON.parse(JSON.stringify(part.geometry))
      : fallbackPartGeometry(categoryId, part)
    lines.push({
      category,
      name: toText(part.name, fallbackName),
      spec: toText(part.spec, ''),
      standard: toText(part.standard, ''),
      material: toText(part.material, ''),
      hardnessHRC: toText(part.hardnessHRC, ''),
      // P0-B 加工计划与 P0-C 明细表都读 geometry；目录缺几何时给 null，不允许臆造完整尺寸
      geometry: geometry && typeof geometry === 'object' ? geometry : null,
      source: toText(part.source, ''),
      dataQuality: toText(part.dataQuality, 'reference'),
      categoryId,
      qty: Math.max(0, Math.round(finite(qty, 1))),
      unit: toText(part.unit, '件'),
      unitPriceCny: round2(part.priceCny),
      amountCny: 0,
    })
  }
  const guideDia = moldBase.guide.pinDiaMm
  const guideLength = moldBase.guidePinLengthMm
  const guidePin = pickOrEstimate(
    catalog,
    { ids: ['guide-pin'], names: ['导柱'], diameterMm: guideDia, lengthMm: guideLength, lengthMode: 'min', limit: 20, label: '导柱' },
    {
      name: '导柱',
      spec: 'Φ' + guideDia + '×' + guideLength,
      standard: 'GB/T 4169.4-2006',
      material: 'SUJ2',
      unit: '件',
      priceCny: 8 + guideDia * 1.8,
      diameterMm: guideDia,
      lengthMm: guideLength,
    },
    warnings,
  )
  add('模架件', guidePin, moldBase.guide.pinCount, '导柱')
  const bushingLength = roundUp(moldBase.plateStack.cavityPlateMm + 20, 5)
  const guideBushing = pickOrEstimate(
    catalog,
    { ids: ['guide-bushing'], names: ['导套'], diameterMm: guideDia, lengthMm: bushingLength, lengthMode: 'min', limit: 20, label: '导套' },
    {
      name: '导套',
      spec: 'Φ' + guideDia + '×' + bushingLength,
      standard: '',
      material: 'GCr15',
      unit: '件',
      priceCny: 6 + guideDia * 1.2,
      diameterMm: guideDia,
      lengthMm: bushingLength,
    },
    warnings,
  )
  add('模架件', guideBushing, moldBase.guide.pinCount, '导套')
  const returnDia = Math.max(12, guideDia - 6)
  const returnLength = roundUp(moldBase.plateStack.cavityPlateMm + moldBase.plateStack.corePlateMm + 40, 5)
  const returnPin = pickOrEstimate(
    catalog,
    { ids: ['return-pin'], names: ['回针', '复位杆'], diameterMm: returnDia, lengthMm: returnLength, lengthMode: 'min', limit: 20, label: '回针' },
    {
      name: '回针',
      spec: 'Φ' + returnDia + '×' + returnLength,
      standard: '',
      material: 'S45C',
      unit: '件',
      priceCny: 18 + returnDia,
      diameterMm: returnDia,
      lengthMm: returnLength,
    },
    warnings,
  )
  add('模架件', returnPin, 4, '回针')

  const pinRecord = ejectionResult.pinRecord
  add('顶出件', pinRecord, ejectionResult.ejection.pins.length, '顶针')
  const springRecord = ejectionResult.springRecord
  add('顶出件', springRecord, ejectionResult.springCount, '复位弹簧')

  const screwSpec = toText(moldBase.screwSpec, moldBase.wMm >= 350 ? 'M12' : 'M10')
  const screwNeeded = moldBase.wMm >= 350 ? 'M12' : 'M10'
  // BOM 螺钉按 design.moldBase.screws 的板叠分组逐条列出：数量与几何必须和加工计划一致，
  // 价格取目录中同规格螺钉的参考价（目录没有对应长度时按公称连接尺寸标注并从参考价估算）。
  const designScrews = Array.isArray(moldBase.screws) ? moldBase.screws.filter((item) => item && typeof item === 'object') : []
  if (designScrews.length > 0) {
    for (const group of designScrews) {
      const threadDia = round1(finite(group.threadDiaMm, screwDiameter(screwSpec)))
      const catalogScrew = pickPart(catalog, { ids: ['screw'], names: ['螺钉'], diameterMm: threadDia, limit: 20 })
      const base = catalogScrew
        ? normalizePart(catalogScrew, '内六角螺钉')
        : normalizePart(estimatedPart({
          name: '内六角螺钉',
          spec: toText(group.spec, 'M' + threadDia + '×' + finite(group.lengthMm, 80)),
          standard: 'GB/T 70.1-2008',
          material: 'SCM435',
          unit: '件',
          priceCny: { 8: 2.5, 10: 4, 12: 6, 16: 12 }[threadDia] || 4,
          diameterMm: threadDia,
          lengthMm: finite(group.lengthMm, 80),
          warnings,
          label: '内六角螺钉',
        }), '内六角螺钉')
      base.spec = toText(group.spec, base.spec)
      base.standard = toText(group.standard, toText(base.standard, 'GB/T 70.1-2008'))
      base.source = 'design.moldBase.screws 公称连接尺寸 + GB/T 70.1（参考，需复核）'
      base.geometry = {
        threadDiaMm: threadDia,
        headDiaMm: round1(finite(group.headDiaMm, SCREW_HEAD_DIA_TABLE[threadDia] || threadDia * 1.6)),
        headHeightMm: round1(finite(group.headDepthMm, threadDia)),
        threadLengthMm: round1(finite(group.threadLengthMm, threadDia * 1.5)),
        pitchMm: SCREW_PITCH_TABLE[threadDia] || 1.5,
        lengthMm: round1(finite(group.lengthMm, 0)),
        fromPlate: toText(group.fromPlate),
        toPlate: toText(group.toPlate),
      }
      add('紧固件', base, finite(group.count, 4), '内六角螺钉')
    }
  } else {
    const screwQty = clamp(8 + sliders.length * 2 + (moldBase.wMm >= 350 ? 4 : 0), 8, 24)
    const screw = pickOrEstimate(
      catalog,
      { ids: ['screw'], names: ['螺钉'], keyword: '内六角 ' + (screwSpec || screwNeeded), diameterMm: screwDiameter(screwSpec), limit: 20, label: '内六角螺钉' },
      {
        name: '内六角螺钉',
        spec: (screwSpec || screwNeeded) + '×80',
        standard: 'GB/T 70.1',
        material: 'SCM435',
        unit: '件',
        priceCny: { 8: 2.5, 10: 4, 12: 6, 16: 12 }[screwDiameter(screwSpec)] || 4,
        diameterMm: screwDiameter(screwSpec),
        lengthMm: 80,
      },
      warnings,
    )
    add('紧固件', screw, screwQty, '内六角螺钉')
  }

  const dowelDia = moldBase.wMm >= 350 ? 12 : 8
  const dowelQty = clamp(4 + sliders.length * 2, 4, 12)
  const dowel = pickOrEstimate(
    catalog,
    { ids: ['dowel-pin'], names: ['销钉'], diameterMm: dowelDia, lengthMm: 40, lengthMode: 'min', limit: 20, label: '销钉' },
    {
      name: '圆柱销',
      spec: 'Φ' + dowelDia + '×40',
      standard: 'GB/T 119.2-2000',
      material: 'GCr15',
      unit: '件',
      priceCny: 6 + dowelDia * 0.5,
      diameterMm: dowelDia,
      lengthMm: 40,
    },
    warnings,
  )
  add('紧固件', dowel, dowelQty, '销钉')

  const eyeSpec = moldBase.weightKg > 300 ? 'M20' : 'M16'
  const eyeBolt = pickOrEstimate(
    catalog,
    { ids: ['eye-bolt'], names: ['吊环'], keyword: eyeSpec, limit: 20, label: '吊环' },
    {
      name: '吊环螺钉',
      spec: eyeSpec,
      standard: 'GB/T 825',
      material: '20 钢',
      unit: '件',
      priceCny: eyeSpec === 'M20' ? 38 : 26,
    },
    warnings,
  )
  add('模架件', eyeBolt, 4, '吊环')

  const ringDia = machine.tonnageT >= 250 || moldBase.wMm >= 400 ? 120 : 100
  const locatingRing = pickOrEstimate(
    catalog,
    { ids: ['locating-ring'], names: ['定位圈'], diameterMm: ringDia, limit: 20, label: '定位圈' },
    {
      name: '定位圈',
      spec: 'Φ' + ringDia,
      standard: '',
      material: 'S50C',
      unit: '件',
      priceCny: ringDia >= 120 ? 110 : 85,
      diameterMm: ringDia,
    },
    warnings,
  )
  add('浇注件', locatingRing, 1, '定位圈')

  if (gatingResult.spruePart) add('浇注件', gatingResult.spruePart, 1, '浇口套')
  if (gatingResult.hotRunnerPart) add('热流道', gatingResult.hotRunnerPart, 1, '热流道系统')

  add('水路件', coolingResult.fittingPart, coolingResult.fittingQty, '快插水嘴')
  add('水路件', coolingResult.plugPart, coolingResult.plugQty, '水路堵头')

  const ejectorGuide = pickOrEstimate(
    catalog,
    { ids: ['ejector-guide-pin'], names: ['顶针板导柱', '中托司'], diameterMm: Math.max(12, guideDia - 4), lengthMm: 100, lengthMode: 'min', limit: 20, label: '顶针板导柱' },
    {
      name: '顶针板导柱',
      spec: 'Φ16×100',
      standard: '',
      material: 'SUJ2',
      unit: '件',
      priceCny: 52 + guideDia,
      diameterMm: 16,
      lengthMm: 100,
    },
    warnings,
  )
  add('模架件', ejectorGuide, 2, '顶针板导柱')

  // 支撑柱数量/几何与 design.moldBase.supportPillars 一致，BOM 与加工计划可直接对照
  const supportInfo = moldBase.supportPillars && typeof moldBase.supportPillars === 'object' ? moldBase.supportPillars : {}
  const supportCount = Math.round(finite(supportInfo.count, 0))
  const supportDia = finite(supportInfo.diaMm, 0)
  const supportLength = finite(supportInfo.lengthMm, 0)
  if (supportCount > 0 && supportDia > 0) {
    const supportPillar = pickOrEstimate(
      catalog,
      { ids: ['support-pillar'], names: ['支撑柱'], diameterMm: supportDia, limit: 10, label: '支撑柱' },
      {
        name: '支撑柱',
        spec: 'Φ' + supportDia,
        standard: '厂标（参考）',
        material: 'S45C',
        unit: '件',
        priceCny: 18 + supportDia * 1.2 + Math.max(0, supportLength - 60) * 0.35,
        diameterMm: supportDia,
        lengthMm: supportLength,
      },
      warnings,
    )
    supportPillar.spec = 'Φ' + supportDia + (supportLength > 0 ? '×' + round1(supportLength) : '')
    supportPillar.geometry = {
      diaMm: round1(supportDia),
      lengthMm: round1(supportLength),
      seatDiaMm: round1(supportDia + 6),
      seatDepthMm: 5,
    }
    supportPillar.source = 'design.moldBase.supportPillars 公称尺寸 + 厂标（参考）'
    add('模架件', supportPillar, supportCount, '支撑柱')
  }

  const stopPin = pickOrEstimate(
    catalog,
    { ids: ['stop-pin'], names: ['限位钉', '垃圾钉'], keyword: 'M10', limit: 20, label: '限位钉' },
    {
      name: '限位钉',
      spec: 'M10',
      standard: '',
      material: 'S45C',
      unit: '件',
      priceCny: 6,
    },
    warnings,
  )
  add('紧固件', stopPin, 4, '限位钉')

  const oRingSpec = coolingResult.cooling.diameterMm <= 10 ? '1/4 英寸' : '3/8 英寸'
  const oRing = pickOrEstimate(
    catalog,
    { ids: ['o-ring'], names: ['O 形密封圈', 'O形密封圈', '密封圈'], keyword: oRingSpec, limit: 20, label: 'O 形密封圈' },
    {
      name: 'O 形密封圈',
      spec: oRingSpec,
      standard: '',
      material: '丁腈橡胶 NBR',
      unit: '件',
      priceCny: oRingSpec === '1/4 英寸' ? 1.5 : 2,
    },
    warnings,
  )
  add('水路件', oRing, coolingResult.cooling.circuits.length * 2, 'O 形密封圈')

  // P1 机构件 BOM：滑块/斜顶组件、斜导柱/斜顶杆、耐磨板、滑座、限位块、热流道附件与冷却附件。
  // 名称含「滑块」「斜顶」「分流板」「热喷嘴」「集水块」关键字，机构校核按关键字核对 BOM 数量；
  // geometry 全部给出公称尺寸，缺目录项时按估算件登记并保留 warnings，不编造厂商数据
  const mechanismList = Array.isArray(sliders) ? sliders.filter((item) => item && typeof item === 'object') : []
  const sliderList = mechanismList.filter((item) => item.kind !== 'lifter')
  const lifterList = mechanismList.filter((item) => item.kind === 'lifter')
  const registerMechanismRow = (part, fallbackName, spec, geometry, qty, priceCny) => {
    const record = normalizePart(part || estimatedPart({
      name: fallbackName,
      spec,
      standard: '厂标（参考）',
      material: 'SKD61 + 45#',
      unit: '件',
      priceCny,
      warnings,
      label: fallbackName,
    }), fallbackName)
    record.spec = spec
    record.standard = toText(record.standard, '厂标（参考）')
    record.source = toText(record.source, '标准件目录公称尺寸参考，需复核')
    record.geometry = { ...(record.geometry && typeof record.geometry === 'object' ? record.geometry : {}), ...geometry }
    add('机构件', record, qty, fallbackName)
    return record
  }
  if (sliderList.length > 0) {
    const strokes = sliderList.map((item) => finite(item.strokeMm, 0))
    const anglePins = sliderList.map((item) => item.anglePin && typeof item.anglePin === 'object' ? item.anglePin : {})
    const maxStroke = Math.max(...strokes)
    const maxAngle = Math.max(...sliderList.map((item) => finite(item.angleDeg, 15)))
    const pinDia = Math.max(...anglePins.map((item) => finite(item.diaMm, 16)))
    const pinLength = Math.max(...anglePins.map((item) => finite(item.lengthMm, 80)))
    const sliderPart = pickPart(catalog, { ids: ['slider'], names: ['滑块'], keyword: '滑块组件', limit: 10 })
    registerMechanismRow(sliderPart, '滑块组件',
      '滑块 ' + sliderList.length + ' 套，行程 ' + strokes.join('/') + ' mm，斜导柱 ' + maxAngle + '°',
      {
        componentType: 'slider',
        count: sliderList.length,
        strokeMm: round1(maxStroke),
        angleDeg: round1(maxAngle),
        anglePinDiaMm: round1(pinDia),
        wearPlateCount: 2,
        hasSeat: true,
        hasStopBlock: true,
      },
      sliderList.length,
      1600 + maxStroke * 18)
    const anglePinPart = pickPart(catalog, { ids: ['slider-component', 'slider'], names: ['滑块斜顶零件'], keyword: '斜导柱', diameterMm: pinDia, limit: 10 })
    registerMechanismRow(anglePinPart, '滑块斜导销',
      'Φ' + formatNumber(pinDia) + '×' + formatNumber(pinLength) + '，' + maxAngle + '°',
      { componentType: 'angle-pin', diaMm: round1(pinDia), lengthMm: round1(pinLength), angleDeg: round1(maxAngle), headDiaMm: round1(pinDia * 1.6), headThicknessMm: round1(clamp(pinDia * 0.5, 6, 12)) },
      sliderList.length,
      80 + pinDia * 2)
    const wearPart = pickPart(catalog, { ids: ['slider-component'], names: ['滑块斜顶零件'], keyword: '耐磨板', limit: 10 })
    registerMechanismRow(wearPart, '滑块耐磨板',
      (maxStroke >= 60 ? '150×24×6' : '100×24×6'),
      { componentType: 'wear-plate', lengthMm: maxStroke >= 60 ? 150 : 100, widthMm: 24, thicknessMm: 6 },
      sliderList.length * 2,
      26)
    const seatPart = pickPart(catalog, { ids: ['slider-component'], names: ['滑块斜顶零件'], keyword: '滑座', limit: 10 })
    registerMechanismRow(seatPart, '滑块滑座',
      '120×90×25',
      { componentType: 'slide-seat', lengthMm: 120, widthMm: 90, heightMm: 25 },
      sliderList.length,
      130)
    const stopPart = pickPart(catalog, { ids: ['slider-component'], names: ['滑块斜顶零件'], keyword: '限位块', limit: 10 })
    registerMechanismRow(stopPart, '滑块限位块',
      '40×30×20',
      { componentType: 'stop-block', lengthMm: 40, widthMm: 30, heightMm: 20 },
      sliderList.length,
      22)
  }
  if (lifterList.length > 0) {
    const lifterPart = pickPart(catalog, { ids: ['lifter'], names: ['斜顶'], keyword: '斜顶组件', limit: 10 })
    const strokes = lifterList.map((item) => finite(item.strokeMm, 0))
    const angles = lifterList.map((item) => finite(item.angleDeg, 5))
    const rodDia = Math.max(...lifterList.map((item) => finite(item.lifterPin && item.lifterPin.diaMm, 12)))
    registerMechanismRow(lifterPart, '斜顶组件',
      '斜顶 ' + lifterList.length + ' 套，行程 ' + strokes.join('/') + ' mm，角度 ' + angles.join('/') + '°',
      {
        componentType: 'lifter',
        count: lifterList.length,
        strokeMm: round1(Math.max(...strokes)),
        angleDeg: round1(Math.max(...angles)),
        rodDiaMm: round1(rodDia),
        hasGuideSlot: true,
        wearPlateCount: 1,
      },
      lifterList.length,
      900 + Math.max(...strokes) * 25)
    const rodPart = pickPart(catalog, { ids: ['slider-component'], names: ['滑块斜顶零件'], keyword: '斜顶杆', diameterMm: rodDia, limit: 10 })
    registerMechanismRow(rodPart, '斜顶杆',
      'Φ' + formatNumber(rodDia) + '×' + formatNumber(Math.max(...lifterList.map((item) => finite(item.lifterPin && item.lifterPin.lengthMm, 120)))),
      { componentType: 'lifter-rod', diaMm: round1(rodDia), lengthMm: round1(Math.max(...lifterList.map((item) => finite(item.lifterPin && item.lifterPin.lengthMm, 120)))), headDiaMm: round1(rodDia + 6), headThicknessMm: 6 },
      lifterList.length,
      68)
    const guidePart = pickPart(catalog, { ids: ['slider-component'], names: ['滑块斜顶零件'], keyword: '斜顶导滑块', limit: 10 })
    registerMechanismRow(guidePart, '斜顶导滑块',
      '70×50×20',
      { componentType: 'lifter-guide', widthMm: 70, heightMm: 50, thicknessMm: 20 },
      lifterList.length,
      58)
    registerMechanismRow(null, '斜顶耐磨板',
      '60×20×6',
      { componentType: 'lifter-wear-plate', lengthMm: 60, widthMm: 20, thicknessMm: 6 },
      lifterList.length,
      22)
  }
  const hotRunner = gatingResult.gating && gatingResult.gating.hotRunner && typeof gatingResult.gating.hotRunner === 'object'
    ? gatingResult.gating.hotRunner
    : null
  if (hotRunner) {
    const drops = Math.max(1, Math.round(finite(hotRunner.drops, 1)))
    const manifoldPart = pickPart(catalog, { ids: ['hot-runner-accessory'], names: ['热流道附件'], keyword: '分流板', limit: 10 })
    registerMechanismRow(manifoldPart, '热流道分流板',
      drops + ' 点，厚 35',
      { componentType: 'hot-runner-manifold', drops, thicknessMm: 35 },
      1,
      4200)
    const nozzlePart = pickPart(catalog, { ids: ['hot-runner-accessory'], names: ['热流道附件'], keyword: '热喷嘴', limit: 10 })
    registerMechanismRow(nozzlePart, '热喷嘴',
      'Φ12 针阀式，浇口 Φ' + formatNumber(finite(hotRunner.geometry && hotRunner.geometry.nozzle && hotRunner.geometry.nozzle.gateDiaMm, 2)),
      {
        componentType: 'hot-runner-nozzle',
        diaMm: 12,
        tipDiaMm: round1(finite(hotRunner.geometry && hotRunner.geometry.nozzle && hotRunner.geometry.nozzle.tipDiaMm, 8)),
        gateDiaMm: round2(finite(hotRunner.geometry && hotRunner.geometry.nozzle && hotRunner.geometry.nozzle.gateDiaMm, 2)),
        count: drops,
      },
      drops,
      680)
    const thermocouple = hotRunner.thermocouple && typeof hotRunner.thermocouple === 'object' ? hotRunner.thermocouple : {}
    const thermocouplePart = pickPart(catalog, { ids: ['hot-runner-accessory'], names: ['热流道附件'], keyword: '热电偶', limit: 10 })
    registerMechanismRow(thermocouplePart, '热电偶',
      toText(thermocouple.spec, 'J 型 M6×30'),
      {
        componentType: 'thermocouple',
        diaMm: round1(finite(thermocouple.diaMm, 6)),
        lengthMm: round1(finite(thermocouple.lengthMm, 30)),
        headDiaMm: round1(finite(thermocouple.headDiaMm, 10)),
        count: drops + 1,
      },
      drops + 1,
      85)
    const connectorBox = hotRunner.connectorBox && typeof hotRunner.connectorBox === 'object' ? hotRunner.connectorBox : {}
    const connectorPart = pickPart(catalog, { ids: ['hot-runner-accessory'], names: ['热流道附件'], keyword: '接线盒', limit: 10 })
    registerMechanismRow(connectorPart, '热流道接线盒',
      toText(connectorBox.spec, Math.max(8, drops * 2 + 4) + ' 位接线盒'),
      {
        componentType: 'connector-box',
        widthMm: round1(finite(connectorBox.widthMm, 120)),
        lengthMm: round1(finite(connectorBox.lengthMm, 80)),
        heightMm: round1(finite(connectorBox.heightMm, 40)),
        pins: Math.max(8, drops * 2 + 4),
      },
      1,
      260)
  }
  const cooling = coolingResult && coolingResult.cooling ? coolingResult.cooling : {}
  const baffleList = Array.isArray(cooling.baffles) ? cooling.baffles : []
  const bubblerList = Array.isArray(cooling.bubblers) ? cooling.bubblers : []
  if (baffleList.length > 0 || bubblerList.length > 0) {
    const isBubbler = bubblerList.length > 0
    const accessoryPart = pickPart(catalog, { ids: ['cooling-accessory'], names: ['冷却附件'], keyword: isBubbler ? '喷泉管' : '隔水片', limit: 10 })
    registerMechanismRow(accessoryPart, isBubbler ? '喷泉管' : '隔水片',
      'Φ' + formatNumber(finite(cooling.diameterMm, 10)) + (isBubbler ? '，内管 Φ6' : '，片宽 20'),
      {
        componentType: isBubbler ? 'bubbler' : 'baffle',
        diaMm: round1(finite(cooling.diameterMm, 10)),
        count: isBubbler ? bubblerList.length : baffleList.length,
        depthMm: round1(finite((isBubbler ? bubblerList[0] : baffleList[0]).depthMm, 60)),
      },
      isBubbler ? bubblerList.length : baffleList.length,
      isBubbler ? 42 : 24)
  }
  if (cooling.junctionBlock && typeof cooling.junctionBlock === 'object') {
    const block = cooling.junctionBlock
    const blockPart = pickPart(catalog, { ids: ['cooling-accessory'], names: ['冷却附件'], keyword: '集水块', limit: 10 })
    registerMechanismRow(blockPart, '集水块/水排',
      'Φ' + formatNumber(finite(cooling.diameterMm, 10)) + '，' + Math.round(finite(block.ports, 4)) + ' 路 ' + toText(block.fittingThread, '1/4 英寸'),
      {
        componentType: 'junction-block',
        widthMm: round1(finite(block.widthMm, 140)),
        lengthMm: round1(finite(block.lengthMm, 45)),
        heightMm: round1(finite(block.heightMm, 30)),
        ports: Math.round(finite(block.ports, 4)),
      },
      1,
      320)
  }

  return lines
}

function findBomLine(standardParts, keyword) {
  return (Array.isArray(standardParts) ? standardParts : []).find((item) => item && String(item.name || '').includes(keyword)) || null
}

/**
 * 把实际选中的标准件/顶出/水路参数回写 design.moldBase，保证 P0-B 读到的 design 数据
 * 与 BOM/顶出/冷却明细一致；缺失时保留目录推导值，不覆盖成 0。
 */
function applyActualsToMoldBase({ moldBase, ejectionResult, coolingResult, standardParts }) {
  if (!moldBase || typeof moldBase !== 'object') return
  const ejector = moldBase.ejector && typeof moldBase.ejector === 'object' ? moldBase.ejector : {}
  const ejection = ejectionResult && ejectionResult.ejection ? ejectionResult.ejection : null
  const pinSummary = ejection && ejection.pinSummary ? ejection.pinSummary : null
  if (pinSummary) {
    const dia = finite(pinSummary.diaMm, 0)
    if (dia > 0) ejector.ejectorPinDiaMm = round1(dia)
  }
  if (ejection && ejection.koHole) {
    const koDia = finite(ejection.koHole.diaMm, 0)
    const koCount = Math.round(finite(ejection.koHole.count, 0))
    if (koDia > 0) ejector.koHoleDiaMm = round1(koDia)
    if (koCount > 0) ejector.koHoleCount = koCount
  }
  const pinLine = findBomLine(standardParts, '顶针')
  if (pinLine) {
    if (pinLine.standard) ejector.ejectorPinStd = pinLine.standard
    const geometry = pinLine.geometry && typeof pinLine.geometry === 'object' ? pinLine.geometry : null
    if (geometry && finite(geometry.diaMm, 0) > 0) ejector.ejectorPinDiaMm = round1(finite(geometry.diaMm, 0))
  }
  const springLine = findBomLine(standardParts, '弹簧')
  if (springLine) {
    const geometry = springLine.geometry && typeof springLine.geometry === 'object' ? springLine.geometry : null
    if (geometry) {
      if (finite(geometry.outerDiaMm, 0) > 0) ejector.springOuterDiaMm = round1(finite(geometry.outerDiaMm, 0))
      if (finite(geometry.wireDiaMm, 0) > 0) ejector.springWireDiaMm = round1(finite(geometry.wireDiaMm, 0))
      if (finite(geometry.freeLengthMm, 0) > 0) {
        const free = round1(finite(geometry.freeLengthMm, 0))
        ejector.springFreeLengthMm = free
        ejector.springCompressedLengthMm = round1(free * 0.78)
      }
    }
  }
  moldBase.ejector = ejector
  if (coolingResult && coolingResult.cooling) {
    const cooling = coolingResult.cooling
    const water = moldBase.water && typeof moldBase.water === 'object' ? moldBase.water : {}
    if (finite(cooling.diameterMm, 0) > 0) water.circuitDiaMm = round1(finite(cooling.diameterMm, 0))
    if (!toText(water.fittingThread)) {
      const fittingLine = findBomLine(standardParts, '水嘴')
      if (fittingLine) water.fittingThread = toText(fittingLine.spec)
    }
    if (!toText(water.plugThread)) {
      const plugLine = findBomLine(standardParts, '堵头')
      if (plugLine) water.plugThread = toText(plugLine.spec)
    }
    moldBase.water = water
  }
  const ringLine = findBomLine(standardParts, '定位圈')
  if (ringLine) {
    const ring = moldBase.locatingRing && typeof moldBase.locatingRing === 'object' ? moldBase.locatingRing : {}
    const geometry = ringLine.geometry && typeof ringLine.geometry === 'object' ? ringLine.geometry : null
    if (geometry && finite(geometry.outerDiaMm, 0) > 0) {
      ring.outerDiaMm = round1(finite(geometry.outerDiaMm, 0))
      if (finite(geometry.innerDiaMm, 0) > 0) ring.innerDiaMm = round1(finite(geometry.innerDiaMm, 0))
      if (finite(geometry.heightMm, 0) > 0) ring.heightMm = round1(finite(geometry.heightMm, 0))
    } else {
      const match = /Φ\s*(\d+(?:\.\d+)?)/.exec(toText(ringLine.spec))
      if (match) ring.outerDiaMm = round1(Number(match[1]))
    }
    if (ringLine.standard) ring.standard = ringLine.standard
    moldBase.locatingRing = ring
  }
  const sprueLine = findBomLine(standardParts, '浇口套')
  if (sprueLine) {
    const bushing = moldBase.sprueBushing && typeof moldBase.sprueBushing === 'object' ? moldBase.sprueBushing : {}
    const geometry = sprueLine.geometry && typeof sprueLine.geometry === 'object' ? sprueLine.geometry : null
    if (geometry) {
      for (const key of ['outerDiaMm', 'flangeDiaMm', 'flangeThicknessMm', 'lengthMm', 'smallDiaMm', 'bigDiaMm']) {
        if (finite(geometry[key], 0) > 0) bushing[key] = round(finite(geometry[key], 0), 5)
      }
      if (toText(geometry.type)) bushing.type = toText(geometry.type, bushing.type)
    }
    if (sprueLine.standard) bushing.standard = sprueLine.standard
    moldBase.sprueBushing = bushing
  }
  const guidePinLine = findBomLine(standardParts, '导柱')
  if (guidePinLine && guidePinLine.standard && moldBase.guide && typeof moldBase.guide === 'object') {
    moldBase.guide.standard = toText(moldBase.guide.standard) || guidePinLine.standard
  }
}

function buildDesignRisks(context) {
  const { geometry, material, options, countChoice, moldBase, insertResult, gating, cooling, ejection, machine, sliders, detectedUndercuts, baseSelection, bumpedPlateTotalMm } = context
  const risks = []
  const push = (severity, code, title, detail, suggestion) => {
    risks.push({ severity, code, title, detail, suggestion })
  }
  const wall = geometry.wallThicknessMm
  if (!geometry.wallAssumed && wall + 0.01 < material.minWallMm) {
    push('high', 'wall-thin', '产品壁厚低于材料下限',
      '壁厚 ' + round2(wall) + ' mm 小于 ' + material.id + ' 推荐下限 ' + round2(material.minWallMm) + ' mm，充填与强度风险高',
      '减薄到下限以上或改用更高流动性的材料，必要时做模流分析')
  }
  if (!geometry.wallAssumed && wall > material.maxWallMm + 0.01) {
    push('medium', 'wall-thick', '产品壁厚超过材料上限',
      '壁厚 ' + round2(wall) + ' mm 大于 ' + material.id + ' 推荐上限 ' + round2(material.maxWallMm) + ' mm，易缩痕、冷却时间长',
      '加筋减薄或延长冷却时间，冷却水路按厚壁区域加强')
  }
  if (geometry.wallAssumed) {
    push('low', 'wall-unverified', '产品壁厚为假设值',
      '输入没有可用的壁厚分析结果，方案按材料推荐壁厚 ' + round2(wall) + ' mm 估算',
      '补充实体或图纸壁厚信息后重新分析')
  }
  if (!geometry.draftAssumed && geometry.draftMinDeg + 0.05 < material.minDraftDeg) {
    push('medium', 'draft-low', '产品拔模角小于材料建议值',
      '最小拔模角 ' + round2(geometry.draftMinDeg) + '° 小于 ' + material.id + ' 建议值 ' + round2(material.minDraftDeg) + '°',
      '加大拔模斜度或提高型面抛光等级，避免拉伤')
  }
  if (geometry.draftAssumed) {
    push('low', 'draft-unverified', '产品拔模角为假设值',
      '输入没有可用的拔模角分析结果，方案按材料最小拔模角 ' + round2(geometry.draftMinDeg) + '° 估算',
      '补充实体分析或图纸拔模要求后重新校核')
  }
  if (detectedUndercuts.length > 0 && options.slider === 'none') {
    push('high', 'undercut-unsupported', '倒扣未安排抽芯机构',
      '分析发现 ' + detectedUndercuts.length + ' 处倒扣，但选项已关闭滑块/斜顶',
      '开启滑块/斜顶或修改产品结构消除倒扣')
  } else if (detectedUndercuts.length > 0 && sliders.length === 0) {
    push('high', 'undercut-missing', '倒扣未生成抽芯机构',
      '分析发现 ' + detectedUndercuts.length + ' 处倒扣，但没有生成滑块或斜顶',
      '检查倒扣分析结果，手工补充抽芯方案')
  }
  if (machine.clampForceT > machine.tonnageT + 0.01) {
    push('high', 'clamp-overload', '注塑机锁模力不足',
      '估算锁模力 ' + round1(machine.clampForceT) + ' T 大于所选机台 ' + round1(machine.tonnageT) + ' T',
      '换更大吨位机台或减少腔数')
  }
  const cavitySpan = Math.max(1, Math.min(geometry.widthMm, geometry.lengthMm))
  if (Math.max(geometry.cavityDepthMm, geometry.coreHeightMm) / cavitySpan > 3) {
    push('medium', 'deep-cavity', '型腔过深',
      '型腔深度约 ' + round1(Math.max(geometry.cavityDepthMm, geometry.coreHeightMm)) + ' mm，相对产品短边 ' + round1(cavitySpan) + ' mm 偏深',
      '镶件分体、增加排气与抛光工序，必要时用 EDM 加工深腔')
  }
  if (options.quantity > 200000 && countChoice.count < 4) {
    push('medium', 'capacity-low', '腔数偏低',
      '订单 ' + options.quantity + ' 件而腔数只有 ' + countChoice.count + '，单件成本与交期压力大',
      '核对模架与锁模力后增加腔数，或分批投产')
  }
  if (gating.type === 'hot-runner' && options.quantity < 30000) {
    push('low', 'hot-runner-cost', '热流道与订单量不匹配',
      '订单 ' + options.quantity + ' 件使用热流道，分摊到单件的流道系统成本偏高',
      '小批量改用冷流道细水口方案')
  }
  if (options.texture !== 'none' && options.precision === 'standard') {
    push('medium', 'texture-polish', '纹理要求与精度等级不匹配',
      '要求纹理 ' + options.texture + '，但精度等级为 standard，蚀纹前抛光与钢材抛光性需要确认',
      '提高镶件钢材抛光等级，蚀纹前确认纹理深度与拔模角')
  }
  if (insertResult.integral && options.precision !== 'standard') {
    push('medium', 'integral-precision', '整体式型腔与精度等级不匹配',
      '选择模板直接加工型腔，但精度等级为 ' + options.precision + '，修模与换镶件困难',
      '改用镶件式型腔或提高模板加工精度')
  }
  if (baseSelection.fallback) {
    push('high', 'nonstandard-base', '使用非标模架估算',
      '标准模架目录没有满足尺寸/板厚的条目，方案按非标模架估算',
      '向模架供应商询非标模架价格，或调整产品排位')
  }
  if (bumpedPlateTotalMm > 0) {
    push('medium', 'plate-thickened', 'A/B 板按镶件深度加厚',
      '标准模架 A/B 板厚不足，已加厚 ' + round1(bumpedPlateTotalMm) + ' mm，价格按钢料参考价估算',
      '向供应商确认加厚板的加工周期与价格')
  }
  if (geometry.thicknessAssumed) {
    push('medium', 'thickness-assumed', '二维图纸厚度未解析',
      '图纸没有解析出板厚，方案按 ' + round2(geometry.heightMm) + ' mm 假设',
      '在图纸标注板厚或显式传入 thicknessMm')
  }
  if (cooling.totalLengthMm > 9000) {
    push('low', 'cooling-long', '冷却总长偏大',
      '冷却水路总长 ' + round1(cooling.totalLengthMm) + ' mm，压降与流量需要校核',
      '增加并联回路或加大水路直径')
  }
  for (const slider of sliders) {
    if (slider.kind === 'slider' && slider.strokeMm >= 100) {
      push('medium', 'slider-stroke', '滑块行程偏大',
        '滑块 ' + slider.id + ' 抽芯行程 ' + slider.strokeMm + ' mm，需要核算滑块座强度与限位',
        '缩短抽芯行程或加大滑块座尺寸')
    }
  }
  if (ejection.pinSummary.count > 20) {
    push('low', 'eject-pin-count', '顶针数量较多',
      '顶针 ' + ejection.pinSummary.count + ' 支，顶出力分配与顶针板强度需要校核',
      '核对顶针布置，避免顶在白线/薄壁区域')
  }
  return risks
}

function buildAssumptions(context) {
  const { options, material, geometry, moldBase, baseSelection, insertResult, gating, cooling, ejection, machine, rules } = context
  const plateSteel = finite(rules.plateSteelCnyPerKg, 14)
  const list = []
  list.push('所有价格为国内 2024–2025 年参考估算（标准件取目录价），不含税费、包装运输、试模料费与改模费用，最终以供应商报价为准')
  list.push('模架与标准件数据为公称尺寸参考库，不是厂商认证模型或原厂订货数据，加工前必须按供应商最新样本复核')
  list.push('收缩补偿采用整体放大：收缩率取材料目录典型值 ' + round2(material.shrinkagePct) + '%，型腔/型芯按 '
    + round(1 + material.shrinkagePct / 100, 4) + ' 倍整体放大，产品体积/重量仍为单件原始值；齿轮、异形件与玻纤取向件需要非均匀收缩专项，不能只靠整体放大')
  const draftAngleForNote = finite(options.draftAngleDeg, 0) > 0
    ? round2(options.draftAngleDeg)
    : round2(finite(material.minDraftDeg, finite(geometry.draftMinDeg, 1)))
  if (geometry.openShell) {
    list.push('按口沿分型，保留原始型面。需根据树脂、皮纹及外观面要求确认内外壁拔模后再开模。')
  } else {
    list.push('拔模补偿：按材料最小拔模角 ' + draftAngleForNote + '° 对分型面上/下半侧壁加拔模（中性面=分型面，方向 ±Z）；'
      + '实际应用角度、失败面数与回退情况记录在加工级装配的加工计划与装配记录中')
    list.push('缺少产品三维朝向信息，分型位置按产品高度 60% 假设，型芯侧包胶较深以便产品留在型芯侧')
  }
  if (geometry.base === '2d') {
    list.push('二维图纸按主视图轮廓拉伸建模，厚度取 ' + round2(geometry.heightMm) + ' mm；型腔/型芯按平板类产品估算')
  }
  list.push('模架按型腔排布外形 + 单边 ' + finite(rules.requirements && rules.requirements.baseMarginMm, 55) + ' mm 余量选择标准系列；A/B 板厚由镶件深度与背衬反推，必要时按 S50C 钢料 ' + plateSteel + ' 元/kg 估算加价')
  if (insertResult.integral) {
    list.push('型腔/型芯直接在 A/B 板上加工（整体式），镶件行不计钢料；钢料成本已包含在模架价格内，加工工时由工艺与报价环节计算')
  } else {
    list.push('镶件钢料按毛坯实体重量 × 目录钢价计算，含热处理时另计热处理费；不含加工余量损耗与热处理变形修磨')
  }
  list.push('浇口与流道尺寸按壁厚和件重经验公式估算；冷流道重量按流道体积 × 材料密度估算，热流道按每点 2 g 残料估算')
  list.push('顶针按投影面积经验布点 ' + ejection.pinSummary.count + ' 支，未避让产品孔位、滑块与镶件拼缝，详细设计需核对')
  list.push('冷却水路按距型面约 1.8 倍水路直径、间距约 3 倍直径的经验规则生成，未做模流分析；实际流量、压降与模温需按模流结果校核')
  list.push('注塑机吨位按估算锁模力就近选择标准吨位，未校核机台模板尺寸、射胶量与开模行程')
  list.push('标准件清单已汇总全部外购标准件（含顶针、弹簧、水路件、浇口套与热流道）；顶针、水路配件、浇口套与热流道明细中的单价属于同一批件，汇总报价时不能重复计入')
  list.push('未包含模流分析、模具强度校核、干涉检查，以及热流道温控箱以外的辅机费用')
  if (gating.type === 'hot-runner') {
    list.push('热流道系统按 ' + gating.hotRunner.drops + ' 点针阀式估算，温控箱按 ' + gating.hotRunner.controller + ' 配置，接线与调试费用不算在内')
  }
  return list
}

function verifyDesign(design, warnings) {
  const base = design.moldBase && typeof design.moldBase === 'object' ? design.moldBase : null
  if (base && base.plateStack && typeof base.plateStack === 'object') {
    const plateTotal = round1(sumNumbers(Object.keys(base.plateStack).map((key) => base.plateStack[key])))
    if (Math.abs(round1(base.heightMm) - plateTotal) > 0.05) {
      base.heightMm = plateTotal
      warnings.push('模架高度与板厚合计不一致，已按板厚合计修正为 ' + plateTotal + ' mm')
    }
  }
  if (Array.isArray(design.standardParts)) {
    design.standardParts.forEach((line, index) => {
      line.no = index + 1
      line.amountCny = round2(finite(line.qty, 0) * finite(line.unitPriceCny, 0))
    })
  }
  const cooling = design.cooling
  if (cooling && Array.isArray(cooling.circuits)) {
    cooling.totalLengthMm = round1(sumNumbers(cooling.circuits.map((item) => item.lengthMm)))
  }
  const ejection = design.ejection
  if (ejection && Array.isArray(ejection.pins)) {
    const total = round1(sumNumbers(ejection.pins.map((item) => finite(item.lengthMm, 0) * finite(item.qty, 1))))
    ejection.pinSummary.count = ejection.pins.length
    ejection.pinSummary.totalLengthMm = total
    const first = ejection.pins[0]
    if (first) {
      ejection.pinSummary.diaMm = finite(first.diaMm, ejection.pinSummary.diaMm)
      ejection.pinSummary.lengthMm = finite(first.lengthMm, ejection.pinSummary.lengthMm)
    }
  }
  const cavity = design.cavity
  if (cavity && Array.isArray(cavity.instances) && cavity.instances.length !== cavity.count) {
    warnings.push('腔数与排位实例数量不一致，请检查腔数选项')
  }
  return design
}

function sanitizeDesign(input, warnings) {
  const state = { replaced: false }
  const walk = (value, path) => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        state.replaced = true
        return 0
      }
      return value
    }
    if (Array.isArray(value)) return value.map((item, index) => walk(item, path + '[' + index + ']'))
    if (value && typeof value === 'object') {
      const result = {}
      for (const key of Object.keys(value)) result[key] = walk(value[key], path ? path + '.' + key : key)
      return result
    }
    return value
  }
  const result = walk(input, '')
  if (state.replaced) warnings.push('设计结果中出现非有限数值，已按 0 处理')
  return result
}

function formatNumber(value) {
  const number = round2(value)
  if (Number.isInteger(number)) return String(number)
  return String(round1(number))
}

// 用法兰外廓备料。多腔同一块钢上只取最高凸台，不把型芯凸高累加进下次建模的基体厚度。
function applyInsertBlanks(design, plan, catalog) {
  if (!Array.isArray(plan.inserts) || !Array.isArray(design.inserts)) return
  const checks = Array.isArray(plan.cavityVerification?.checks) ? plan.cavityVerification.checks : []
  for (const insert of design.inserts) {
    const part = plan.inserts.find(item => item?.id === insert?.id)
    if (!part?.size || !part.flange) continue
    const rim = part.kind === 'core' && plan.rimParting && design.parting?.rim
    const projectionMm = rim ? Math.max(0, ...checks
      .filter(row => row?.partId === 'insert-' + part.id && row.addedMm3 > 0)
      .map(row => finite(row.depthMm, 0))) : 0
    const blankSize = {
      xMm: Math.max(part.size.xMm, part.flange.xMm),
      yMm: Math.max(part.size.yMm, part.flange.yMm),
      zMm: round(part.size.zMm + projectionMm, 6),
    }
    if (Object.values(blankSize).some(value => !Number.isFinite(value) || value <= 0)) continue
    const steel = catalog?.getSteel?.(insert.materialId)
    const steelRate = insert.materialPriceCnyPerKg ?? (steel?.matched !== false ? steel?.priceCnyPerKg : null)
    const heat = insert.heatTreatment
    const heatRate = heat?.priceCnyPerKg ?? steel?.heatTreatment?.priceCnyPerKg
    if (!(steelRate > 0) || (heat && !(heatRate > 0))) continue
    insert.blankSize = blankSize
    insert.baseThicknessMm = part.size.zMm
    insert.projectionMm = projectionMm
    Object.assign(insert, priceInsert(blankSize, steelRate, heat ? { ...heat, priceCnyPerKg: heatRate } : null, loadDesignRules()))
  }
}

function applyEjectorDimensions(design, plan) {
  const ejection = design.ejection
  if (!Array.isArray(ejection?.pins) || !Array.isArray(plan.ejectorPins) || !plan.ejectorPins.length) return
  const byId = new Map(plan.ejectorPins.filter(pin => pin?.id && pin.lengthMm > 0).map(pin => [pin.id, pin]))
  if (byId.size !== ejection.pins.length || !ejection.pins.every(pin => byId.has(pin?.id))) return
  const lengths = []
  const counts = new Map()
  for (const pin of ejection.pins) {
    const actual = byId.get(pin.id)
    pin.stockLengthMm ??= pin.lengthMm
    pin.lengthMm = actual.lengthMm
    pin.spec = 'Φ' + actual.diaMm + '×' + pin.lengthMm + ' mm'
    pin.surfaceVerified = actual.topSource === 'product-surface'
    // 让位后的坐标只供出图和清单使用，重建仍以原布点作为起点。
    pin.machinedXmm = actual.xMm
    pin.machinedYmm = actual.yMm
    lengths.push(pin.lengthMm)
    counts.set(pin.spec, (counts.get(pin.spec) || 0) + 1)
  }
  const spec = [...counts].map(([value, qty]) => counts.size === 1 ? value : value + ' × ' + qty + ' 支').join('、')
  const summary = ejection.pinSummary ??= {}
  summary.lengthMm = Math.max(...lengths)
  summary.minLengthMm = Math.min(...lengths)
  summary.totalLengthMm = round(sumNumbers(lengths), 6)
  summary.finishedSpec = spec
  summary.unverified = ejection.pins.filter(pin => !pin.surfaceVerified).length
  ejection.notes = [
    '顶针成品总长从头部座面量至顶出端面。顶面按各针位的产品型面核对，备料长度单列。',
    '顶针坐标已计入加工计划中的让位，仍需复核顶出受力、薄壁支承和复位余量。',
  ]
  const row = Array.isArray(design.standardParts)
    ? design.standardParts.find(part => part?.categoryId === 'ejector-pin' || part?.name === '顶针') : null
  if (!row || row.dataQuality === 'vendor' || row.qty !== lengths.length) return
  row.geometry ??= {}
  row.geometry.stockLengthMm ??= row.geometry.lengthMm || ejection.pins[0].stockLengthMm
  row.geometry.lengthMm = summary.lengthMm
  row.geometry.minLengthMm = summary.minLengthMm
  row.spec = '成品 ' + spec + (summary.unverified ? '（' + summary.unverified + ' 支型面待核）' : '')
    + (row.geometry.stockLengthMm >= summary.lengthMm
      ? '，备料长 ' + row.geometry.stockLengthMm + ' mm' : '，原料长度不足，须重选')
}

// 机构尺寸在模板厚度、支承位置和行程确定后才能定稿。目录价格仍按询价初估，供应商件保留原规格。
export function applyMechanismDimensions(design, plan, catalog) {
  if (!design || !plan) return
  applyInsertBlanks(design, plan, catalog)
  applyEjectorDimensions(design, plan)
  const pillar = plan.supportPillars?.[0]
  const row = design.standardParts?.find(part => part.categoryId === 'support-pillar')
  if (pillar && row && row.dataQuality !== 'vendor') {
    row.geometry = { ...row.geometry, lengthMm: pillar.lengthMm }
    row.spec = 'Φ' + pillar.diaMm + '×' + pillar.lengthMm
    if (design.moldBase?.supportPillars) design.moldBase.supportPillars.lengthMm = pillar.lengthMm
  }
  // 原板叠用于重建，实际开口式方铁跨过顶出板组，成品尺寸单独记录以免下次叠加。
  if (plan.layout?.plates?.some(row => row.nestedIn)) {
    design.moldBase.finishedPlates = plan.layout.plates.map(row => ({
      id: row.id, role: row.role, name: row.name, material: row.material, thicknessMm: row.thicknessMm,
      wMm: row.widthMm, lMm: row.lengthMm, nestedIn: row.nestedIn,
    }))
    const spring = plan.springs?.[0]
    if (spring?.selectionRequired) {
      const spec = 'Φ' + spring.outerDiaMm + '×' + spring.freeLengthMm + '（暂拟，须选型）'
      const part = design.standardParts?.find(row => row.categoryId === 'spring')
      if (part && part.dataQuality !== 'vendor') {
        part.spec = spec
        part.standard = '待选型'
        part.source = spring.source
        if (design.ejection?.springs?.length) design.ejection.springs[0].spec = spec
      }
    }
  }
  design.summary = designSummary(design)
  const list = (items) => Array.isArray(items) ? items.filter(Boolean) : []
  const byId = new Map()
  const parts = new Map()
  const add = (type, spec, geometry) => {
    if (!parts.has(type)) parts.set(type, new Map())
    const variants = parts.get(type)
    if (!variants.has(spec)) variants.set(spec, { spec, geometry, qty: 0 })
    variants.get(spec).qty++
  }
  const positive = (value) => Number.isFinite(value) && value > 0
  const block = (type, body, suffix = '', extra = {}) => {
    if (!body || ![body.xMm, body.yMm, body.zMm].every(positive)) return
    let [lengthMm, widthMm] = [body.xMm, body.yMm].sort((a, b) => b - a)
    let heightMm = body.zMm
    const wear = type.endsWith('wear-plate')
    if (wear) {
      const thickness = body.thicknessMm
      if (lengthMm !== thickness && widthMm !== thickness) return
      if (lengthMm === thickness) lengthMm = widthMm
      widthMm = body.zMm
      heightMm = thickness
    }
    const spec = [lengthMm, widthMm, heightMm].join('×') + ' mm' + suffix
    add(type, spec, { lengthMm, widthMm, ...(wear ? { thicknessMm: heightMm } : { heightMm }), ...extra })
  }
  const rod = (type, pin) => {
    if (!positive(pin?.diaMm) || !positive(pin.lengthMm)) return
    const geometry = {}
    for (const key of ['diaMm', 'lengthMm', 'totalLengthMm', 'headDiaMm', 'headThicknessMm', 'angleDeg']) {
      if (positive(pin[key])) geometry[key] = pin[key]
    }
    const spec = 'Φ' + pin.diaMm + (type === 'lifter-rod' ? '，沿轴总长 ' : '，杆长 ') + pin.lengthMm + ' mm'
      + (geometry.totalLengthMm ? '，总长 ' + geometry.totalLengthMm + ' mm' : '')
      + (geometry.angleDeg ? '，' + geometry.angleDeg + '°' : '')
    add(type, spec, geometry)
    return geometry
  }
  for (const item of [...list(plan.sliders), ...list(plan.lifters)]) {
    if (!item.id) continue
    const motion = { strokeMm: item.strokeMm, angleDeg: item.angleDeg }
    const suffix = '，行程 ' + item.strokeMm + ' mm，' + item.angleDeg + '°'
    if (item.lifterPin) {
      block('lifter', item.body, suffix, { ...motion, rodDiaMm: item.lifterPin.diaMm, wearPlateCount: 1 })
      block('lifter-wear-plate', item.wearPlate)
      block('lifter-guide', item.guideSlot?.body, '（导滑槽包络，导滑块需复核）')
      byId.set(item.id, { lifterPin: rod('lifter-rod', item.lifterPin) })
    } else {
      block('slider', item.bodySize, suffix, { ...motion, anglePinDiaMm: item.anglePin?.diaMm, wearPlateCount: list(item.wearPlates).length })
      block('slide-seat', item.seat)
      block('stop-block', item.stopBlock)
      for (const body of list(item.wearPlates)) block('wear-plate', body)
      byId.set(item.id, { anglePin: rod('angle-pin', item.anglePin) })
    }
  }
  for (const item of [...list(design.sliders), ...list(design.lifters)]) {
    const actual = byId.get(item.id)
    if (actual?.anglePin) Object.assign(item.anglePin ??= {}, actual.anglePin)
    if (actual?.lifterPin) Object.assign(item.lifterPin ??= {}, actual.lifterPin)
  }
  for (const row of list(design.standardParts)) {
    const type = row.geometry?.componentType
    if (!parts.has(type) || row.dataQuality === 'vendor') continue
    const variants = [...parts.get(type).values()]
    if (variants.reduce((sum, variant) => sum + variant.qty, 0) !== row.qty) continue
    row.spec = variants.length === 1 ? variants[0].spec : variants.map(v => v.spec + ' × ' + v.qty + row.unit).join('、')
    row.geometry = { componentType: type, ...(variants.length === 1 ? variants[0].geometry : { variants }) }
  }
}

export function designSummary(design) {
  const source = design && typeof design === 'object' ? design : {}
  const product = source.product && typeof source.product === 'object' ? source.product : {}
  const cavity = source.cavity && typeof source.cavity === 'object' ? source.cavity : {}
  const base = source.moldBase && typeof source.moldBase === 'object' ? source.moldBase : {}
  const gating = source.gating && typeof source.gating === 'object' ? source.gating : {}
  const cooling = source.cooling && typeof source.cooling === 'object' ? source.cooling : {}
  const ejection = source.ejection && typeof source.ejection === 'object' ? source.ejection : {}
  const machine = source.machine && typeof source.machine === 'object' ? source.machine : {}
  const gateLabel = GATE_LABELS[toText(gating.type, '')] || '浇注方案待定'
  const parts = []
  if (toText(product.materialName, '') !== '') parts.push(toText(product.materialName, ''))
  if (toText(product.name, '') !== '') parts.push(toText(product.name, ''))
  if (finite(cavity.count, 0) > 0) parts.push('1 模 ' + finite(cavity.count, 0) + ' 腔（' + toText(cavity.layout, '1x1') + '）')
  if (finite(base.wMm, 0) > 0) parts.push(toText(base.seriesName, toText(base.seriesId, '模架')) + ' ' + formatNumber(base.wMm) + '×' + formatNumber(base.lMm) + ' mm')
  parts.push(gateLabel)
  const oneLiner = parts.filter(Boolean).join(' · ')
  const keySpecs = []
  if (finite(product.lengthMm, 0) > 0) {
    keySpecs.push('产品尺寸 ' + formatNumber(product.lengthMm) + ' × ' + formatNumber(product.widthMm) + ' × ' + formatNumber(product.heightMm) + ' mm（含收缩）')
  }
  if (finite(cavity.count, 0) > 0) {
    keySpecs.push('腔数 ' + finite(cavity.count, 0) + '（' + toText(cavity.layout, '1x1') + '），收缩率 ' + formatNumber(product.shrinkagePct) + '%')
  }
  const compensation = source.compensation && typeof source.compensation === 'object' ? source.compensation : {}
  if (finite(compensation.scaleFactor, 0) > 0) {
    keySpecs.push('尺寸补偿 整体放大：×' + compensation.scaleFactor
      + ' 收缩 + ' + formatNumber(compensation.draftAngleDeg) + '° 拔模（' + (compensation.draftEnabled === false ? '未启用' : '加工级装配执行') + '）')
  }
  if (finite(base.wMm, 0) > 0) {
    const stack = base.plateStack && typeof base.plateStack === 'object' ? base.plateStack : {}
    keySpecs.push('模架 ' + toText(base.code, toText(base.seriesId, '')) + ' ' + formatNumber(base.wMm) + '×' + formatNumber(base.lMm) + '×' + formatNumber(base.heightMm) + ' mm，A/B 板 ' + formatNumber(stack.cavityPlateMm) + '/' + formatNumber(stack.corePlateMm) + ' mm')
  }
  keySpecs.push('浇注 ' + gateLabel + (finite(gating.hotRunner && gating.hotRunner.drops, 0) > 0 ? ' ' + gating.hotRunner.drops + ' 点' : '') + (finite(gating.runner && gating.runner.diameterMm, 0) > 0 ? '，流道 Φ' + formatNumber(gating.runner.diameterMm) + ' mm' : ''))
  if (finite(cooling.diameterMm, 0) > 0) {
    keySpecs.push('冷却 Φ' + formatNumber(cooling.diameterMm) + ' mm × ' + (Array.isArray(cooling.circuits) ? cooling.circuits.length : 0) + ' 回路，总长 ' + formatNumber(cooling.totalLengthMm) + ' mm')
  }
  const pin = ejection.pinSummary && typeof ejection.pinSummary === 'object' ? ejection.pinSummary : {}
  if (finite(pin.count, 0) > 0) {
    const spec = pin.finishedSpec || 'Φ' + formatNumber(pin.diaMm) + '×' + formatNumber(pin.lengthMm) + ' mm'
    keySpecs.push('顶出 ' + spec + '，顶针共 ' + finite(pin.count, 0) + ' 支，KO 孔 ' + finite(ejection.koHole && ejection.koHole.count, 0) + ' 个')
  }
  if (finite(machine.tonnageT, 0) > 0) {
    keySpecs.push('注塑机 ' + formatNumber(machine.tonnageT) + ' T，估算锁模力 ' + formatNumber(machine.clampForceT) + ' T，单次射胶 ' + formatNumber(machine.shotWeightG) + ' g')
  }
  return { oneLiner, keySpecs }
}

export function buildScheme(input) {
  const params = input && typeof input === 'object' ? input : {}
  const analysis = params.analysis && typeof params.analysis === 'object' ? params.analysis : {}
  const catalog = params.catalog && typeof params.catalog === 'object' ? params.catalog : {}
  const rules = loadDesignRules()
  const warnings = []
  if (rulesWarning) warnings.push(rulesWarning)
  const normalized = normalizeOptionsDetailed(params.options)
  for (const item of normalized.warnings) warnings.push(item)
  const options = normalized.options

  const material = resolveMaterial(catalog, options, warnings)
  const geometry = resolveProductGeometry(analysis, options, material, warnings)
  const scaleFactor = round(1 + material.shrinkagePct / 100, 4)
  const lengthMm = round1(geometry.lengthMm * scaleFactor)
  const widthMm = round1(geometry.widthMm * scaleFactor)
  const heightMm = analysis.product?.openShell ? round(geometry.heightMm * scaleFactor, 6) : round1(geometry.heightMm * scaleFactor)
  const projectedAreaCm2 = round2((geometry.projectedAreaMm2 * scaleFactor * scaleFactor) / 100)
  const shell = analysis.product?.openShell
  const partingPositionMm = shell ? round(finite(shell.partingPositionMm, 0) * scaleFactor, 6) : round1(heightMm * 0.6)
  const cavityDepthMm = shell ? heightMm - partingPositionMm + 2 : round1(heightMm - partingPositionMm + 2)
  const coreHeightMm = round1(Math.max((shell?.steelHeightMm || shell?.depthMm || 0) * scaleFactor, partingPositionMm) + 2)
  // 拔模角：优先用调用方覆盖值，否则取材料最小拔模角；实际应用结果由加工级装配记录
  const draftAngleSource = options.draftAngleDeg > 0 ? 'options' : 'material'
  const draftAngleDeg = round2(options.draftAngleDeg > 0
    ? options.draftAngleDeg
    : finite(material.minDraftDeg, finite(geometry.draftMinDeg, 1)))

  const countChoice = chooseCavityCount({
    options,
    quantity: options.quantity,
    projectedAreaCm2,
    pressureMPa: material.cavityPressureMPa,
    widthMm,
    lengthMm,
    rules,
    catalog,
    warnings,
  })
  const layout = countChoice.layout
  const selectedGate = decideGateType({ options, count: countChoice.count, quantity: options.quantity, widthMm, lengthMm })
  const gateType = shell && options.gateType === 'auto' && selectedGate === 'side' && countChoice.count === 1
    ? 'direct' : selectedGate
  const seat = shell?.method === 'profiled' && gateType === 'direct' ? shell.gateSeat : null
  if (gateType === 'direct' && shell?.method === 'profiled') {
    if (!seat) throw new Error('多层壳体没有足够平整的直进胶区域，请另选进胶方式。')
    const origin = layout.instances[0]
    origin.cxMm = round(-seat.xMm * scaleFactor, 5)
    origin.cyMm = round(-seat.yMm * scaleFactor, 5)
    layout.footprintXMm = round(layout.footprintXMm + Math.abs(origin.cxMm) * 2, 4)
    layout.footprintYMm = round(layout.footprintYMm + Math.abs(origin.cyMm) * 2, 4)
    warnings.push('避让窗口和台阶，腔位相对模架偏置 X ' + origin.cxMm + ' mm、Y ' + origin.cyMm + ' mm。须校核偏载及进胶痕。')
  }
  const seriesId = resolveSeriesId(options, gateType, warnings)
  const depths = insertDepths(cavityDepthMm, coreHeightMm, rules)
  if (shell?.method === 'profiled' && options.slider !== 'none') {
    for (const feature of analysis.product.undercuts || []) {
      if (feature.kind !== 'side-hole') continue
      const hole = analysis.product.holes.find(h => h.id === feature.holeId)
      if (!hole) continue
      const stroke = clamp(Math.ceil((feature.sizeMm + 4) / 5) * 5, 10, 150)
      const height = stroke / Math.tan(15 * Math.PI / 180) + 8
      const key = (hole.zMm - analysis.product.geometry.originMm[2]) * scaleFactor > partingPositionMm
        ? 'requiredAMm' : 'requiredBMm'
      depths[key] = Math.max(depths[key], roundUp(Math.max(height + 15, 1.35 * height + 5), 5))
    }
  }
  const baseLayout = sliderBaseEnvelope({ analysis, layout, options, depths, rules, warnings })
  const baseSelection = selectBase({
    catalog,
    seriesId,
    layout: baseLayout,
    requiredAMm: depths.requiredAMm,
    requiredBMm: depths.requiredBMm,
    rules,
    warnings,
  })
  const moldBase = buildMoldBase({
    entry: baseSelection.entry,
    layout: baseLayout,
    requiredAMm: depths.requiredAMm,
    requiredBMm: depths.requiredBMm,
    seriesId,
    rules,
    warnings,
  })
  const bumpedPlateTotalMm = moldBase.bumpedPlateTotalMm
  const guidePinLengthMm = moldBase.guidePinLengthMm
  delete moldBase.bumpedPlateTotalMm

  const steelCavity = resolveSteel(catalog, { quantity: options.quantity, precision: options.precision, plasticId: material.id, use: 'cavity' }, warnings)
  const steelCore = resolveSteel(catalog, { quantity: options.quantity, precision: options.precision, plasticId: material.id, use: 'core' }, warnings)
  const steelSlider = resolveSteel(catalog, { quantity: options.quantity, precision: options.precision, plasticId: material.id, use: 'slider' }, warnings)
  const productInfo = analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const detectedUndercuts = Array.isArray(productInfo.undercuts) ? productInfo.undercuts.filter((item) => item && typeof item === 'object') : []

  const insertResult = buildInserts({
    options,
    material,
    steelCavity,
    steelCore,
    layout,
    moldBase,
    cavityDepthMm,
    coreHeightMm,
    quantity: options.quantity,
    precision: options.precision,
    undercutCount: detectedUndercuts.length,
    rules,
    warnings,
  })
  const insertSize = {
    xMm: finite(insertResult.inserts[0] && insertResult.inserts[0].size && insertResult.inserts[0].size.xMm, layout.footprintXMm),
    yMm: finite(insertResult.inserts[0] && insertResult.inserts[0].size && insertResult.inserts[0].size.yMm, layout.footprintYMm),
  }
  const gatingResult = buildGating({
    gateType,
    entry: seat ? { zMm: round(seat.zMm * scaleFactor, 6), radiusMm: seat.radiusMm * scaleFactor } : null,
    options,
    material,
    layout,
    count: countChoice.count,
    weightG: geometry.weightG,
    cavityDepthMm,
    wallThicknessMm: geometry.wallThicknessMm,
    moldBase,
    catalog,
    rules,
    warnings,
  })
  const coolingResult = buildCooling({
    material,
    insertSize,
    cavityHeightMm: coreHeightMm,
    rules,
    catalog,
    warnings,
    layout,
  })
  const ejectionResult = buildEjection({
    layout,
    widthMm,
    lengthMm,
    weightG: geometry.weightG,
    projectedAreaCm2,
    material,
    moldBase,
    rules,
    catalog,
    warnings,
  })
  const sliderResult = buildSliders({
    analysis,
    options,
    steelSlider,
    rules,
    heightMm,
    catalog,
    warnings,
    moldBase,
    layout,
    insertSize,
    coreHeightMm,
    scaleFactor,
    partingPositionMm,
  })
  nudgeScrewsClearOfMechanisms({ moldBase, sliders: sliderResult.sliders, warnings })
  const venting = buildVenting({ material, count: countChoice.count, rules })
  const machine = buildMachine({
    options,
    rules,
    moldBase,
    projectedAreaCm2,
    count: countChoice.count,
    weightG: geometry.weightG,
    material,
    gating: gatingResult.gating,
    warnings,
  })
  const standardParts = buildStandardParts({
    catalog,
    moldBase,
    ejectionResult,
    coolingResult,
    gatingResult,
    machine,
    options,
    sliders: sliderResult.sliders,
    warnings,
  })
  applyActualsToMoldBase({ moldBase, ejectionResult, coolingResult, standardParts })
  delete moldBase.guidePinLengthMm

  const marginMm = round1(Math.max(0, Math.min(
    (moldBase.wMm - layout.footprintXMm) / 2,
    (moldBase.lMm - layout.footprintYMm) / 2,
  )))
  if (moldBase.wMm + 0.01 < layout.footprintXMm || moldBase.lMm + 0.01 < layout.footprintYMm) {
    warnings.push('型腔排布超出模架板面，按非标模架估算')
  }

  const design = {
    schema: SCHEMA,
    product: {
      name: geometry.name,
      base: geometry.base,
      materialId: material.id,
      materialName: material.name,
      shrinkagePct: round2(material.shrinkagePct),
      densityGCm3: round2(material.densityGCm3),
      lengthMm,
      widthMm,
      heightMm,
      volumeCm3: geometry.volumeCm3,
      weightG: geometry.weightG,
      projectedAreaCm2,
      wallThicknessMm: geometry.wallThicknessMm,
      draftMinDeg: geometry.draftMinDeg,
      draftMeanDeg: geometry.draftMeanDeg,
      partingPositionMm,
      cavityDepthMm,
      coreHeightMm,
    },
    parting: {
      direction: '+Z',
      planeMm: partingPositionMm,
      rim: Boolean(shell),
      profiled: shell?.method === 'profiled',
      bossHeightMm: shell ? round((shell.steelHeightMm || shell.depthMm) * scaleFactor, 6) : 0,
      reason: shell?.method === 'profiled'
        ? '原开口 ' + shell.sourceOpening + ' 对准动模侧 −Z，以最宽环带分型。分型面距产品最低面 ' + partingPositionMm + ' mm（收缩后），内筋、孔口与台阶由原始实体成型。'
        : shell ? '原开口 ' + shell.sourceOpening + ' 对准动模侧 −Z，以口沿分型，型芯伸入内腔，内腔深度（收缩前）' + shell.depthMm + ' mm' : '按产品包络高度 60% 分型，型芯侧包胶较深，开模后产品留在型芯侧便于顶出',
      notes: ['分型面位置以实体分析与模流校核为准'],
    },
    cavity: {
      count: countChoice.count,
      rows: layout.rows,
      cols: layout.cols,
      layout: layout.layout,
      pitchXMm: layout.pitchXMm,
      pitchYMm: layout.pitchYMm,
      marginMm,
      instances: layout.instances,
      scaleFactor,
      footprintXMm: layout.footprintXMm,
      footprintYMm: layout.footprintYMm,
    },
    compensation: {
      mode: 'uniform',
      shrinkagePct: round2(material.shrinkagePct),
      scaleFactor,
      draftAngleDeg: round2(draftAngleDeg),
      draftSource: draftAngleSource,
      draftEnabled: !shell && options.draftCompensation !== false,
      note: '型腔/型芯按 1 + 收缩率整体放大；齿轮、异形件与玻纤取向件还需非均匀收缩专项补偿，不能只靠整体放大',
      draftNote: shell ? '按口沿分型，保留原始型面，须确认内外侧拔模后再开模' : '按材料最小拔模角对分型面上/下半侧壁加拔模（中性面=分型面，方向 ±Z）；实体拔模由加工级装配执行，失败会回退未拔模并写入警告',
    },
    moldBase,
    inserts: insertResult.inserts,
    gating: gatingResult.gating,
    cooling: coolingResult.cooling,
    ejection: ejectionResult.ejection,
    sliders: sliderResult.sliders,
    lifters: sliderResult.lifters,
    mechanismSummary: buildMechanismSummary({
      sliders: sliderResult.sliders,
      lifters: sliderResult.lifters,
      gating: gatingResult.gating,
      cooling: coolingResult.cooling,
    }),
    venting,
    standardParts,
    machine,
    summary: { oneLiner: '', keySpecs: [] },
    assumptions: buildAssumptions({
      options,
      material,
      geometry,
      moldBase,
      baseSelection,
      insertResult,
      gating: gatingResult.gating,
      cooling: coolingResult.cooling,
      ejection: ejectionResult.ejection,
      machine,
      rules,
    }),
    warnings: [],
  }
  const sanitized = sanitizeDesign(design, warnings)
  verifyDesign(sanitized, warnings)
  sanitized.summary = designSummary(sanitized)
  sanitized.warnings = uniqueWarnings(warnings)
  const risks = buildDesignRisks({
    geometry,
    material,
    options,
    countChoice,
    moldBase,
    insertResult,
    gating: gatingResult.gating,
    cooling: coolingResult.cooling,
    ejection: ejectionResult.ejection,
    machine,
    sliders: sliderResult.sliders,
    detectedUndercuts,
    baseSelection,
    bumpedPlateTotalMm,
  })
  return { design: sanitized, risks, warnings: sanitized.warnings }
}
