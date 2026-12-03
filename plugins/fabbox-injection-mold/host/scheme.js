/**
 * 模具方案设计：由产品分析、订单参数与标准件目录推导一套自洽的注射模结构。
 *
 * 只做工程估算：腔数、模架、镶件、浇注、冷却、顶出、标准件与注塑机互相校核；
 * 价格来自标准件目录，目录缺项时按参考价兜底并在 warnings 里标注。真实生产仍需
 * 模流分析、干涉检查与供应商报价复核，design.assumptions 会写清估算口径。
 */
import fs from 'node:fs'

const SCHEMA = 'fabbox-mold/design/v1'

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
  moldBaseSeries: ['auto', 'LKM-ACI', 'LKM-AII', 'LKM-DCI', 'FUTABA-SB'],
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
}

const SERIES_BRANDS = {
  'LKM-ACI': '龙记 LKM',
  'LKM-AII': '龙记 LKM',
  'LKM-DCI': '龙记 LKM',
  'FUTABA-SB': '双叶 FUTABA',
}

const GATE_LABELS = { side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }

const THREE_PLATE_SERIES = ['LKM-DCI']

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
    spec.warnings.push('标准件目录缺少' + spec.label + '，按参考价 ' + price + ' CNY/' + toText(spec.unit, '件') + ' 估算')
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
    unit: toText(source.unit, '件'),
    priceCny: round2(Number.isFinite(partPrice(source)) ? partPrice(source) : 0),
    diameterMm: Number.isFinite(Number(source.diameterMm)) ? Number(source.diameterMm) : null,
    lengthMm: Number.isFinite(Number(source.lengthMm)) ? Number(source.lengthMm) : null,
  }
}

function enumOption(input, key, warnings) {
  const value = input[key]
  if (value === undefined || value === null || value === '') return DEFAULT_OPTIONS[key]
  const candidate = String(value).trim()
  if (OPTION_ENUMS[key].includes(candidate)) return candidate
  warnings.push('选项 ' + key + ' 的值 ' + candidate + ' 无效，已回退默认值 ' + DEFAULT_OPTIONS[key])
  return DEFAULT_OPTIONS[key]
}

function booleanOption(input, key, warnings) {
  const value = input[key]
  if (value === undefined || value === null || value === '') return DEFAULT_OPTIONS[key]
  if (typeof value === 'boolean') return value
  warnings.push('选项 ' + key + ' 需要布尔值，已回退默认值 ' + String(DEFAULT_OPTIONS[key]))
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
    else warnings.push('只支持 CNY 计价，已忽略币种 ' + currency)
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
    warnings.push('标准材料目录不可用（' + (result.error || 'getPlastic 返回空') + '），' + options.material + ' 按内置 ABS 参考值估算')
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
    warnings.push('钢料目录不可用（' + (result.error || 'selectMoldSteel 返回空') + '），镶件按 P20 参考价估算')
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
  const draftMinDeg = rawDraftMin > 0 ? round2(rawDraftMin) : round2(material.minDraftDeg)
  const draftMeanDeg = rawDraftMean > 0 ? round2(rawDraftMean) : round2(material.minDraftDeg + 0.5)
  const draftAssumed = rawDraftMin <= 0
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
    guidePinDiaMm: wMm >= 350 ? 25 : 20,
    guidePinCount: 4,
    screwSpec: wMm >= 350 ? 'M12' : 'M10',
    machineMinT: 80,
    machineMaxT: 1600,
    defaultAMm: plates.cavityPlateMm,
    defaultBMm: plates.corePlateMm,
  }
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
  if (!result.ok) warnings.push('模架目录不可用（' + (result.error || 'selectMoldBase 失败') + '），按非标模架估算')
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
  const minW = roundTo(layout.footprintXMm + margin * 2, 10)
  const minL = roundTo(layout.footprintYMm + margin * 2, 10)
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
  const guidePinDiaMm = clamp(finite(entry.guidePinDiaMm, wMm >= 350 ? 25 : 20), 12, 40)
  const guidePinCount = clamp(Math.round(finite(entry.guidePinCount, 4)), 4, 4)
  const guidePinLengthMm = roundUp(plateStack.cavityPlateMm + plateStack.corePlateMm + 40, 5)
  return {
    seriesId: resolvedSeries,
    seriesName: SERIES_NAMES[resolvedSeries] || toText(entry.seriesName, resolvedSeries),
    brand: SERIES_BRANDS[resolvedSeries] || toText(entry.brand, '通用模架'),
    code: toText(entry.code, toText(entry.id, resolvedSeries)),
    wMm: round1(wMm),
    lMm: round1(lMm),
    heightMm,
    plates,
    plateStack,
    material: plateMaterial,
    weightKg: round1(weightKg),
    priceCny: round2(priceCny),
    guide: {
      pinDiaMm: guidePinDiaMm,
      pinCount: guidePinCount,
      bushingType: '直导套（带头）',
      spec: 'Φ' + guidePinDiaMm + '×' + guidePinLengthMm,
    },
    machineMinT: finite(entry.machineMinT, 80),
    machineMaxT: finite(entry.machineMaxT, 1600),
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

function makeInsert({ id, kind, name, steel, size, cavities, options, material, rules }) {
  const density = finite(rules.steelDensityKgPerMm3, 0.00000785)
  const blankWeightKg = round2(size.xMm * size.yMm * size.zMm * density)
  let heatTreatment = null
  if (needsHeatTreatment(steel, options, material)) {
    heatTreatment = {
      type: steel.heatTreatment.type,
      hardnessHRC: steel.heatTreatment.hardnessHRC,
      priceCny: round2(blankWeightKg * steel.heatTreatment.priceCnyPerKg),
    }
  }
  const materialPrice = round2(blankWeightKg * steel.priceCnyPerKg)
  const priceCny = round2(materialPrice + (heatTreatment ? heatTreatment.priceCny : 0))
  return {
    id,
    kind,
    name,
    materialId: steel.id,
    materialName: steel.name,
    hardnessHRC: heatTreatment ? heatTreatment.hardnessHRC : steel.hardnessHRC,
    size,
    blankWeightKg,
    priceCny,
    heatTreatment,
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

function buildGating({ gateType, options, material, layout, count, weightG, cavityDepthMm, wallThicknessMm, moldBase, catalog, rules, warnings }) {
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
      standard: 'GB/T 4169.19',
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
    hotRunner = {
      type: '针阀式热流道',
      drops,
      priceCny: hotRunnerPart.priceCny,
      controller: '热流道温控箱 ' + Math.max(2, Math.ceil(drops / 2)) + ' 区',
      note: '热流道方案省去冷流道回料，适合 ' + options.quantity + ' 件以上的大批量订单',
      // 最小几何口径供加工计划生成分流板/热喷嘴/热浇口套实体，实际以热流道供应商规格为准
      geometry: {
        manifold: {
          widthMm: round1(layout.footprintXMm + 60),
          lengthMm: round1(layout.footprintYMm + 60),
          thicknessMm: 35,
        },
        nozzle: { diaMm: 12, valvePinDiaMm: 3 },
        sprueBushing: { outerDiaMm: 60, boreDiaMm: 24 },
      },
    }
  }
  const notes = []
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

function buildCooling({ material, insertSize, cavityHeightMm, rules, catalog, warnings }) {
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
  const cooling = {
    medium: '常温水',
    diameterMm,
    distanceToSurfaceMm: distanceMm,
    pitchMm,
    circuits,
    totalLengthMm,
    fittings: [
      { category: 'water-fitting', spec: fittingPart.spec || fittingSize + ' 英寸', qty: fittingQty, unitPriceCny: fittingPart.priceCny },
      { category: 'water-plug', spec: plugPart.spec || '1/4 英寸', qty: plugQty, unitPriceCny: plugPart.priceCny },
    ],
    pressureTest: '1.0 MPa 保压 30 分钟，无渗漏',
    notes: [
      '冷却介质为常温水，模温约 ' + round1(material.moldTempC) + ' °C',
      '水路距型面 ' + distanceMm + ' mm（约 1.8D），间距 ' + pitchMm + ' mm（约 3D）',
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
        standard: 'GB/T 4169.8',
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
        standard: 'GB/T 4169.22',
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

function directionFromAxis(axis) {
  const values = Array.isArray(axis) ? axis.map((item) => finite(item, 0)) : [0, 0, 0]
  const absolute = values.map((item) => Math.abs(item))
  if (absolute[0] >= absolute[1] && absolute[0] >= absolute[2]) return values[0] >= 0 ? '+X' : '-X'
  if (absolute[1] >= absolute[2]) return values[1] >= 0 ? '+Y' : '-Y'
  return '+X'
}

function buildSliders({ analysis, options, steelSlider, rules, heightMm, catalog, warnings }) {
  const product = analysis && analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const undercuts = Array.isArray(product.undercuts) ? product.undercuts.filter((item) => item && typeof item === 'object').slice(0, 4) : []
  const sliders = []
  if (options.slider === 'none') {
    if (undercuts.length > 0) warnings.push('分析发现 ' + undercuts.length + ' 处倒扣，但 slider=none 已关闭滑块/斜顶，需要人工确认脱模方案')
    return { sliders, undercuts }
  }
  const clearance = finite(rules.requirements && rules.requirements.sliderClearanceMm, 10)
  for (let index = 0; index < undercuts.length; index += 1) {
    const undercut = undercuts[index]
    const isLifter = String(undercut.kind || '') === 'boss'
    const sizeMm = clamp(finite(undercut.sizeMm, 10), 2, 200)
    const strokeMm = clamp(roundTo(sizeMm + clearance, 5), 15, 150)
    const size = {
      xMm: roundTo(strokeMm + 40, 5),
      yMm: roundTo(sizeMm + 60, 5),
      zMm: roundTo(clamp(heightMm * 0.4, 40, 120), 5),
    }
    const ids = isLifter ? ['lifter'] : ['slider']
    const names = isLifter ? ['斜顶'] : ['滑块']
    const part = pickPart(catalog, { ids, names, keyword: isLifter ? '斜顶组件' : '滑块组件', limit: 10 })
    const fallbackPrice = isLifter ? 900 + strokeMm * 25 : 1600 + strokeMm * 18 + sizeMm * 25
    const record = normalizePart(part || estimatedPart({
      name: isLifter ? '斜顶组件' : '滑块组件',
      spec: (isLifter ? '斜顶 ' : '滑块 ') + '行程 ' + strokeMm + ' mm',
      standard: '',
      material: steelSlider.name,
      unit: '套',
      priceCny: fallbackPrice,
      warnings,
      label: isLifter ? '斜顶组件' : '滑块组件',
    }), isLifter ? '斜顶组件' : '滑块组件')
    sliders.push({
      id: (isLifter ? 'LIFT-' : 'SLD-') + (index + 1),
      kind: isLifter ? 'lifter' : 'slider',
      direction: directionFromAxis(undercut.axis),
      strokeMm,
      size,
      materialId: steelSlider.id,
      priceCny: record.priceCny,
      note: (isLifter ? '斜顶抽芯：' : '滑块抽芯：') + toText(undercut.note, toText(undercut.kind, '倒扣')) + '，抽芯行程 ' + strokeMm + ' mm',
    })
  }
  return { sliders, undercuts }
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
    const sprueVolume = Math.PI * Math.pow(8, 2) * 60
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
    lines.push({
      category,
      name: toText(part.name, fallbackName),
      spec: toText(part.spec, ''),
      standard: toText(part.standard, ''),
      material: toText(part.material, ''),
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
      standard: 'GB/T 4169.4-2011',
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
  const screwQty = clamp(8 + sliders.length * 2 + (moldBase.wMm >= 350 ? 4 : 0), 8, 24)
  const screwNeeded = moldBase.wMm >= 350 ? 'M12' : 'M10'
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

  const dowelDia = moldBase.wMm >= 350 ? 12 : 8
  const dowelQty = clamp(4 + sliders.length * 2, 4, 12)
  const dowel = pickOrEstimate(
    catalog,
    { ids: ['dowel-pin'], names: ['销钉'], diameterMm: dowelDia, lengthMm: 40, lengthMode: 'min', limit: 20, label: '销钉' },
    {
      name: '圆柱销',
      spec: 'Φ' + dowelDia + '×40',
      standard: 'GB/T 119.1',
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

  return lines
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
    push('medium', 'thickness-assumed', '2D 图纸厚度未解析',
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
  list.push('收缩补偿方式 uniform：收缩率取材料目录典型值 ' + round2(material.shrinkagePct) + '%，型腔/型芯按 '
    + round(1 + material.shrinkagePct / 100, 4) + ' 倍整体放大，产品体积/重量仍为单件原始值；齿轮、异形件与玻纤取向件需要非均匀收缩专项，不能只靠整体放大')
  const draftAngleForNote = finite(options.draftAngleDeg, 0) > 0
    ? round2(options.draftAngleDeg)
    : round2(finite(material.minDraftDeg, finite(geometry.draftMinDeg, 1)))
  list.push('拔模补偿：按材料最小拔模角 ' + draftAngleForNote + '° 对分型面上/下半侧壁加拔模（中性面=分型面，方向 ±Z）；'
    + '实际应用角度、失败面数与回退情况由 3D 加工级装配回写 machining-plan.json 与 assembly-report.json')
  list.push('缺少产品三维朝向信息，分型位置按产品高度 60% 假设，型芯侧包胶较深以便产品留在型芯侧')
  if (geometry.base === '2d') {
    list.push('2D 输入按图纸轮廓拉伸建模，厚度取 ' + round2(geometry.heightMm) + ' mm；型腔/型芯按平板类产品估算')
  }
  list.push('模架按型腔排布外形 + 单边 ' + finite(rules.requirements && rules.requirements.baseMarginMm, 55) + ' mm 余量选择标准系列；A/B 板厚由镶件深度与背衬反推，必要时按 S50C 钢料 ' + plateSteel + ' CNY/kg 估算加价')
  if (insertResult.integral) {
    list.push('型腔/型芯直接在 A/B 板上加工（integral 模式），镶件行不计钢料；钢料成本已包含在模架价格内，加工工时由工艺/报价模块计算')
  } else {
    list.push('镶件钢料按毛坯实体重量 × 目录钢价计算，含热处理时另计热处理费；不含加工余量损耗与热处理变形修磨')
  }
  list.push('浇口与流道尺寸按壁厚和件重经验公式估算；冷流道重量按流道体积 × 材料密度估算，热流道按每点 2 g 残料估算')
  list.push('顶针按投影面积经验布点 ' + ejection.pinSummary.count + ' 支，未避让产品孔位、滑块与镶件拼缝，详细设计需核对')
  list.push('冷却水路由距型面约 1.8D、间距约 3D 的经验规则生成，未做模流分析；实际流量、压降与模温需按模流结果校核')
  list.push('注塑机吨位按估算锁模力就近选择标准吨位，未校核机台模板尺寸、射胶量与开模行程')
  list.push('standardParts 已汇总全部外购标准件（含顶针/弹簧/水路件/浇口套/热流道）；ejection.pins、cooling.fittings、gating.sprue/hotRunner 中的单价是同一批件的明细，汇总报价时不能重复计入')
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
    keySpecs.push('尺寸补偿 ' + toText(compensation.mode, 'uniform') + '：×' + formatNumber(compensation.scaleFactor)
      + ' 收缩 + ' + formatNumber(compensation.draftAngleDeg) + '° 拔模（' + (compensation.draftEnabled === false ? '未启用' : '加工级 3D 执行') + '）')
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
    keySpecs.push('顶出 Φ' + formatNumber(pin.diaMm) + '×' + formatNumber(pin.lengthMm) + ' mm 顶针 ' + finite(pin.count, 0) + ' 支，KO 孔 ' + finite(ejection.koHole && ejection.koHole.count, 0) + ' 个')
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
  const heightMm = round1(geometry.heightMm * scaleFactor)
  const projectedAreaCm2 = round2((geometry.projectedAreaMm2 * scaleFactor * scaleFactor) / 100)
  const partingPositionMm = round1(heightMm * 0.6)
  const cavityDepthMm = round1(heightMm - partingPositionMm + 2)
  const coreHeightMm = round1(partingPositionMm + 2)
  // 拔模角：优先用调用方覆盖值，否则取材料最小拔模角；实际应用结果由 3D 加工级装配回写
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
  const gateType = decideGateType({ options, count: countChoice.count, quantity: options.quantity, widthMm, lengthMm })
  const seriesId = resolveSeriesId(options, gateType, warnings)
  const depths = insertDepths(cavityDepthMm, coreHeightMm, rules)
  const baseSelection = selectBase({
    catalog,
    seriesId,
    layout,
    requiredAMm: depths.requiredAMm,
    requiredBMm: depths.requiredBMm,
    rules,
    warnings,
  })
  const moldBase = buildMoldBase({
    entry: baseSelection.entry,
    layout,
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
  const sliderResult = buildSliders({ analysis, options, steelSlider, rules, heightMm, catalog, warnings })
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
      reason: '按产品包络高度 60% 分型，型芯侧包胶较深，开模后产品留在型芯侧便于顶出',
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
      draftEnabled: options.draftCompensation !== false,
      note: '型腔/型芯按 1 + 收缩率整体放大（uniform）；齿轮、异形件与玻纤取向件还需非均匀收缩专项补偿，不能只靠整体放大',
      draftNote: '按材料最小拔模角对分型面上/下半侧壁加拔模（中性面=分型面，方向 ±Z）；实体拔模由 3D 加工级装配执行，失败会回退未拔模并写警告',
    },
    moldBase,
    inserts: insertResult.inserts,
    gating: gatingResult.gating,
    cooling: coolingResult.cooling,
    ejection: ejectionResult.ejection,
    sliders: sliderResult.sliders,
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
