/**
 * 模具材料、模架、标准件、费率与工艺模板目录。
 *
 * 目录只读：data/*.json 按模块加载一次后缓存，对外一律返回深拷贝，
 * 避免调用方改到缓存影响后续报价；未知 id 有明确回退并在条目上带 matched 标记。
 * 查询函数不抛异常（只有数据文件缺失/损坏时才抛中文错误），便于宿主工具做降级。
 */
import fs from 'node:fs'

/** 模架选型约定：调用方（scheme）负责把型腔排布外形加上单边余量再传入。 */
export const MOLD_BASE_EDGE_MARGIN_MM = 55

/** 模架数据版本：v2 字段为公称尺寸参考（dataQuality=reference），不代表厂商认证或订货数据。 */
export const MOLD_BASE_DATA_VERSION = 'p0-v2'

/** 模架板叠的固定顺序（自下而上），供 plateDetails/design.plates 与加工计划对齐。 */
const PLATE_STACK_KEYS = [
  'bottomClampMm',
  'ejectorRetainerMm',
  'ejectorPlateMm',
  'spacerMm',
  'supportPlateMm',
  'corePlateMm',
  'cavityPlateMm',
  'topClampMm',
]

const DATA_DIR = new URL('../data/', import.meta.url)
const FALLBACK_PLASTIC_ID = 'ABS'
const FALLBACK_STEEL_ID = 'P20'
const FALLBACK_REGION_ID = 'other'
const DEFAULT_PART_LIMIT = 20
const MAX_PART_LIMIT = 200

const DATA_FILES = {
  materials: 'materials.json',
  moldBases: 'mold-bases.json',
  standardParts: 'standard-parts.json',
  rates: 'rates.json',
  processes: 'processes.json'
}

let cache = null

function readJsonFile(name) {
  const file = new URL(name, DATA_DIR)
  let text
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch (error) {
    throw new Error('模具数据文件缺失：' + name + '（' + (error instanceof Error ? error.message : String(error)) + '）')
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error('模具数据文件解析失败：' + name + '（' + (error instanceof Error ? error.message : String(error)) + '）')
  }
}

function clone(value) {
  return structuredClone(value)
}

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 可空数值：null/空串表示该条目不参与对应尺寸的就近匹配。 */
function optionalNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function lower(value) {
  return text(value).toLowerCase()
}

function indexById(list, key = 'id') {
  const map = new Map()
  for (const item of list || []) {
    if (item && typeof item === 'object') map.set(lower(item[key]), item)
  }
  return map
}

function indexByName(list) {
  const map = new Map()
  for (const item of list || []) {
    if (item && typeof item === 'object' && item.name) map.set(lower(item.name), item)
  }
  return map
}

function loadData() {
  if (cache) return cache
  const materials = readJsonFile(DATA_FILES.materials)
  const moldBases = readJsonFile(DATA_FILES.moldBases)
  const standardParts = readJsonFile(DATA_FILES.standardParts)
  const rates = readJsonFile(DATA_FILES.rates)
  const processes = readJsonFile(DATA_FILES.processes)
  const parts = []
  for (const category of standardParts.categories || []) {
    for (const item of category.items || []) {
      parts.push({ categoryId: category.id, categoryName: category.name, item })
    }
  }
  // 模架在 data/mold-bases.json 中单独维护，但工具层把 mold-base 也当作可查询类别，这里建立虚拟类别
  const seriesById = indexById(moldBases.series)
  const moldBaseParts = (moldBases.entries || []).map((entry) => {
    const series = seriesById.get(lower(entry.seriesId)) || {}
    const library = {
      brand: text(series.brand),
      series: text(series.name || entry.seriesId),
      code: text(entry.code),
      source: text(entry.source || series.source),
      dataQuality: text(entry.dataQuality) || 'reference',
    }
    return {
      id: entry.id,
      name: '标准模架 ' + text(entry.code),
      spec: entry.wMm + '×' + entry.lMm + '×' + entry.heightMm + ' mm',
      standard: text(entry.standard) || '企业标准（' + text(series.name || entry.seriesId) + '）',
      material: text(entry.material),
      unit: '套',
      priceCny: entry.priceCny,
      diameterMm: null,
      lengthMm: null,
      // 模架条目也带数据来源与系列信息，供工具层展示与设计模块落 library
      seriesId: text(entry.seriesId),
      brand: library.brand,
      seriesName: library.series,
      source: library.source,
      dataQuality: library.dataQuality,
      library,
    }
  })
  const moldBaseCategory = { id: 'mold-base', name: '标准模架', items: moldBaseParts }
  const categoryById = new Map(indexById(standardParts.categories))
  categoryById.set('mold-base', moldBaseCategory)
  categoryById.set('mold-bases', moldBaseCategory)
  const categoryByName = new Map(indexByName(standardParts.categories))
  categoryByName.set(lower(moldBaseCategory.name), moldBaseCategory)
  cache = {
    materials,
    moldBases,
    standardParts,
    rates,
    processes,
    indexes: {
      plasticById: indexById(materials.plastics),
      plasticByName: indexByName(materials.plastics),
      steelById: indexById(materials.steels),
      seriesById: indexById(moldBases.series),
      moldBaseById: indexById(moldBases.entries),
      moldBaseByCode: new Map((moldBases.entries || [])
        .filter((entry) => entry && typeof entry === 'object')
        .map((entry) => [lower(entry.code), entry])),
      categoryById,
      categoryByName,
      partById: new Map([
        ...parts.map((entry) => [lower(entry.item.id), entry]),
        ...moldBaseParts.map((item) => [lower(item.id), { categoryId: 'mold-base', categoryName: '标准模架', item }])
      ]),
      parts,
      moldBaseCategory,
      regionById: indexById(rates.regions)
    }
  }
  return cache
}

/** 全部目录数据的深拷贝，供 mold_reference 工具与调试脚本使用。 */
export function loadCatalog() {
  const data = loadData()
  const partCount = data.indexes.parts.length
  let partsWithGeometry = 0
  for (const entry of data.indexes.parts) {
    if (entry.item && entry.item.geometry && typeof entry.item.geometry === 'object') partsWithGeometry += 1
  }
  return {
    schema: 'planb-mold/catalog/v1',
    dataVersion: text(data.moldBases.dataVersion),
    disclaimer: data.rates.disclaimer,
    materials: clone(data.materials),
    moldBases: clone(data.moldBases),
    moldBaseSeries: clone(data.moldBases.series),
    seriesRules: data.moldBases.seriesRules ? clone(data.moldBases.seriesRules) : null,
    standardParts: clone(data.standardParts),
    rates: clone(data.rates),
    processes: clone(data.processes),
    counts: {
      plastics: data.materials.plastics.length,
      steels: data.materials.steels.length,
      moldBaseSeries: data.moldBases.series.length,
      moldBaseEntries: data.moldBases.entries.length,
      partCategories: data.standardParts.categories.length,
      parts: partCount,
      partsWithGeometry,
      regions: data.rates.regions.length,
      processSteps: data.processes.steps.length
    }
  }
}

/** 旧数据缺 v2 字段时的兜底：只补结构，不臆造具体尺寸；缺尺寸的字段保持 0/空数组并带 degraded 标记。 */
function ensureBaseV2(entry) {
  const sourcePlates = entry.plateStack && typeof entry.plateStack === 'object' ? entry.plateStack : (entry.plates || {})
  const plateStack = {}
  for (const key of PLATE_STACK_KEYS) plateStack[key] = finite(sourcePlates[key], 0)
  const guide = entry.guide && typeof entry.guide === 'object' ? entry.guide : {}
  const guidePinDia = finite(guide.pinDiaMm, finite(entry.guidePinDiaMm, 0))
  const guideCount = Math.round(finite(guide.count, finite(entry.guidePinCount, 4)))
  const returnPins = entry.returnPins && typeof entry.returnPins === 'object' ? entry.returnPins : {}
  const supportPillars = entry.supportPillars && typeof entry.supportPillars === 'object' ? entry.supportPillars : {}
  const ejector = entry.ejector && typeof entry.ejector === 'object' ? entry.ejector : {}
  const water = entry.water && typeof entry.water === 'object' ? entry.water : {}
  const locatingRing = entry.locatingRing && typeof entry.locatingRing === 'object' ? entry.locatingRing : {}
  const sprueBushing = entry.sprueBushing && typeof entry.sprueBushing === 'object' ? entry.sprueBushing : {}
  const machine = entry.machine && typeof entry.machine === 'object'
    ? entry.machine
    : { minT: finite(entry.machineMinT, 0), maxT: finite(entry.machineMaxT, 0) }
  const degraded = !Array.isArray(entry.screws) || !Array.isArray(entry.plateDetails) || !(entry.guide && typeof entry.guide === 'object')
  return {
    plateStack,
    plateDetails: Array.isArray(entry.plateDetails) ? entry.plateDetails : [],
    guide: {
      pinDiaMm: guidePinDia,
      pinLengthMm: finite(guide.pinLengthMm, 0),
      pinHeadDiaMm: finite(guide.pinHeadDiaMm, 0),
      pinHeadThicknessMm: finite(guide.pinHeadThicknessMm, 0),
      neckDiaMm: finite(guide.neckDiaMm, 0),
      neckLengthMm: finite(guide.neckLengthMm, 0),
      bushingOuterDiaMm: finite(guide.bushingOuterDiaMm, 0),
      bushingLengthMm: finite(guide.bushingLengthMm, 0),
      bushingHeadDiaMm: finite(guide.bushingHeadDiaMm, 0),
      bushingHeadThicknessMm: finite(guide.bushingHeadThicknessMm, 0),
      bushingBoreDiaMm: finite(guide.bushingBoreDiaMm, 0),
      count: guideCount,
      fitPin: text(guide.fitPin),
      fitBushing: text(guide.fitBushing),
      positions: Array.isArray(guide.positions) ? guide.positions : [],
      standard: text(guide.standard),
    },
    screws: Array.isArray(entry.screws) ? entry.screws : [],
    returnPins: {
      diaMm: finite(returnPins.diaMm, 0),
      lengthMm: finite(returnPins.lengthMm, 0),
      count: Math.round(finite(returnPins.count, 0)),
      positions: Array.isArray(returnPins.positions) ? returnPins.positions : [],
      standard: text(returnPins.standard),
    },
    supportPillars: {
      diaMm: finite(supportPillars.diaMm, 0),
      lengthMm: finite(supportPillars.lengthMm, 0),
      count: Math.round(finite(supportPillars.count, 0)),
      positions: Array.isArray(supportPillars.positions) ? supportPillars.positions : [],
      standard: text(supportPillars.standard),
    },
    ejector: {
      ejectorPinStd: text(ejector.ejectorPinStd),
      ejectorPinDiaMm: finite(ejector.ejectorPinDiaMm, 0),
      springOuterDiaMm: finite(ejector.springOuterDiaMm, 0),
      springWireDiaMm: finite(ejector.springWireDiaMm, 0),
      springFreeLengthMm: finite(ejector.springFreeLengthMm, 0),
      springCompressedLengthMm: finite(ejector.springCompressedLengthMm, 0),
      koHoleDiaMm: finite(ejector.koHoleDiaMm, 0),
      koHoleCount: Math.round(finite(ejector.koHoleCount, 0)),
    },
    water: {
      fittingThread: text(water.fittingThread),
      plugThread: text(water.plugThread),
      circuitDiaMm: finite(water.circuitDiaMm, 0),
    },
    locatingRing: {
      outerDiaMm: finite(locatingRing.outerDiaMm, 0),
      innerDiaMm: finite(locatingRing.innerDiaMm, 0),
      heightMm: finite(locatingRing.heightMm, 0),
      standard: text(locatingRing.standard),
    },
    sprueBushing: {
      type: text(sprueBushing.type),
      outerDiaMm: finite(sprueBushing.outerDiaMm, 0),
      flangeDiaMm: finite(sprueBushing.flangeDiaMm, 0),
      flangeThicknessMm: finite(sprueBushing.flangeThicknessMm, 0),
      lengthMm: finite(sprueBushing.lengthMm, 0),
      smallDiaMm: finite(sprueBushing.smallDiaMm, 0),
      bigDiaMm: finite(sprueBushing.bigDiaMm, 0),
      standard: text(sprueBushing.standard),
    },
    machine: {
      minT: finite(machine.minT, finite(entry.machineMinT, 0)),
      maxT: finite(machine.maxT, finite(entry.machineMaxT, 1600)),
    },
    dataQuality: text(entry.dataQuality) || 'reference',
    degraded,
  }
}

/** 模架条目统一装饰：保留全部旧字段，合并 v2 字段（plateStack/guide/screws/...）与 library 数据来源。 */
function decorateMoldBase(entry, series) {
  const base = ensureBaseV2(entry)
  const source = text(entry.source) || text(series && series.source) || '公称尺寸参考（需复核）'
  const dataQuality = text(entry.dataQuality) || 'reference'
  const brand = text(series && series.brand) || text(entry.brand)
  const seriesName = text(series && series.name) || text(entry.seriesName)
  const out = {
    ...clone(entry),
    ...base,
    seriesName,
    brand,
    seriesType: text(series && series.type) || text(entry.seriesType),
    seriesSource: text(series && series.source),
    standard: text(entry.standard) || text(series && series.standard),
    source,
    dataQuality,
    library: {
      brand,
      series: seriesName,
      code: text(entry.code),
      source,
      dataQuality,
    },
  }
  return out
}

function withSeries(entry, data) {
  const series = data.indexes.seriesById.get(lower(entry.seriesId)) || null
  return decorateMoldBase(entry, series)
}

/** 塑料条目：id 大小写不敏感，也接受 name；未知回退 ABS 并带 matched:false。 */
export function getPlastic(idOrName) {
  const data = loadData()
  const key = lower(idOrName)
  const found = data.indexes.plasticById.get(key) || data.indexes.plasticByName.get(key)
  if (found) return { ...clone(found), matched: true }
  const fallback = data.indexes.plasticById.get(lower(FALLBACK_PLASTIC_ID)) || data.materials.plastics[0]
  return { ...clone(fallback), matched: false, requestedId: text(idOrName) || null }
}

/** 钢材条目：未知回退 P20 并带 matched:false。 */
export function getSteel(id) {
  const data = loadData()
  const found = data.indexes.steelById.get(lower(id))
  if (found) return { ...clone(found), matched: true }
  const fallback = data.indexes.steelById.get(lower(FALLBACK_STEEL_ID)) || data.materials.steels[0]
  return { ...clone(fallback), matched: false, requestedId: text(id) || null }
}

/** 标准模架条目（附系列名称、品牌与 v2 结构字段，供设计模块直接落 design.moldBase）。 */
export function listMoldBases() {
  const data = loadData()
  return data.moldBases.entries.map((entry) => withSeries(entry, data))
}

/** 模架系列目录（含结构与数据来源），供工具层展示 6 个系列的可用尺寸。 */
export function listMoldBaseSeries() {
  const data = loadData()
  return (data.moldBases.series || []).map((series) => {
    const sizes = (data.moldBases.entries || [])
      .filter((entry) => lower(entry.seriesId) === lower(series.id))
      .map((entry) => ({ id: entry.id, code: entry.code, wMm: entry.wMm, lMm: entry.lMm, heightMm: entry.heightMm }))
    return {
      ...clone(series),
      source: text(series.source) || '公称尺寸参考（需复核）',
      dataQuality: text(series.dataQuality) || 'reference',
      entryCount: sizes.length,
      entries: sizes,
    }
  })
}

/**
 * 按 id 或 code 取单个模架条目；未命中返回 null（调用方按缺失处理）。
 * 返回值保留旧字段并合并 v2 字段，设计模块可据此落 design.moldBase。
 */
export function getMoldBase(idOrCode) {
  const data = loadData()
  const key = lower(idOrCode)
  if (!key) return null
  const entry = data.indexes.moldBaseById.get(key) || data.indexes.moldBaseByCode.get(key)
  if (!entry) return null
  return withSeries(entry, data)
}

/**
 * 选标准模架。
 * footprintXMm/footprintYMm 约定为「型腔排布外形 + 单边余量」后的所需外形，本函数不再加余量；
 * requiredAMm/requiredBMm 为 A/B 板最小厚度，分别对 plates.cavityPlateMm / plates.corePlateMm。
 */
export function selectMoldBase(input = {}) {
  const data = loadData()
  const warnings = []
  const options = input && typeof input === 'object' ? input : {}
  const footprintX = Math.max(0, finite(options.footprintXMm, 0))
  const footprintY = Math.max(0, finite(options.footprintYMm, 0))
  const requiredA = Math.max(0, finite(options.requiredAMm, 0))
  const requiredB = Math.max(0, finite(options.requiredBMm, 0))
  const seriesId = lower(options.seriesId)

  let candidates = data.moldBases.entries.map((entry) => withSeries(entry, data))
  if (seriesId && seriesId !== 'auto') {
    const series = data.indexes.seriesById.get(seriesId)
    if (series) {
      candidates = candidates.filter((entry) => lower(entry.seriesId) === seriesId)
    } else {
      warnings.push('未知模架系列 ' + text(options.seriesId) + '，已在全部系列中选型')
    }
  }
  if (!candidates.length) {
    warnings.push('模架目录中没有可用条目，请检查 data/mold-bases.json')
    return { entry: null, alternatives: [], warnings }
  }

  const fitsSize = (entry) => {
    if (footprintX <= 0 || footprintY <= 0) return true
    const direct = entry.wMm >= footprintX && entry.lMm >= footprintY
    const swapped = entry.wMm >= footprintY && entry.lMm >= footprintX
    return direct || swapped
  }
  const fitsThickness = (entry) => {
    const a = finite(entry.plates && entry.plates.cavityPlateMm, 0)
    const b = finite(entry.plates && entry.plates.corePlateMm, 0)
    return a >= requiredA && b >= requiredB
  }
  const ascending = (left, right) => left.wMm * left.lMm * left.heightMm - right.wMm * right.lMm * right.heightMm

  // 选型以型腔排布外形为主（契约要求最小标准模架），板厚不足时提示由设计侧按非标加厚
  const sized = candidates.filter((entry) => fitsSize(entry)).sort(ascending)
  if (!sized.length) {
    const descending = candidates.slice().sort((left, right) => ascending(right, left))
    warnings.push('型腔排布超出标准模架范围，已返回最大标准模架，需非标定制')
    return { entry: descending[0], alternatives: descending.slice(1, 4), warnings }
  }
  if (footprintX <= 0 || footprintY <= 0) warnings.push('未提供有效型腔排布外形，按最小标准模架返回，请复核选型')
  const entry = sized[0]
  if (!fitsThickness(entry)) {
    const plateA = finite(entry.plates && entry.plates.cavityPlateMm, 0)
    const plateB = finite(entry.plates && entry.plates.corePlateMm, 0)
    const shortages = []
    if (plateA < requiredA) shortages.push('A 板 ' + plateA + ' mm < 需求 ' + requiredA + ' mm')
    if (plateB < requiredB) shortages.push('B 板 ' + plateB + ' mm < 需求 ' + requiredB + ' mm')
    warnings.push('所选模架 ' + text(entry.code) + ' 标准板厚不足：' + shortages.join('、') + '，需按非标板厚加厚')
  }
  const alternatives = sized.slice(1, 4)
  return { entry, alternatives, warnings }
}

/**
 * 按订单量、精度、塑料种类与用途选型腔钢。
 * use 取 cavity / core / slider（其他字符串按 cavity 处理）。
 */
export function selectMoldSteel(input = {}) {
  const options = input && typeof input === 'object' ? input : {}
  const plastic = getPlastic(options.plasticId)
  const rawQuantity = Number(options.quantity)
  const quantity = Number.isFinite(rawQuantity) && rawQuantity > 0 ? rawQuantity : 50000
  const precision = lower(options.precision)
  const use = lower(options.use)
  const grade = precision === 'high' ? 2 : precision === 'precision' ? 1 : 0
  let id = 'P20'
  let reason = '普通批量，预硬钢经济适用'
  if (use === 'slider' || use === 'lifter') {
    id = 'SKD61'
    reason = '滑块/斜顶为运动件，选高耐磨淬硬钢'
  } else if (plastic.abrasive) {
    id = quantity >= 100000 ? 'H13' : '2316'
    reason = '玻纤增强塑料磨蚀性强，选耐磨钢'
  } else if (plastic.transparent) {
    id = quantity >= 200000 ? 'S136' : 'NAK80'
    reason = '透明件需镜面抛光，选高光洁度钢'
  } else if (grade >= 2) {
    id = quantity >= 100000 ? 'S136' : 'NAK80'
    reason = '高精度要求，选镜面钢并淬硬'
  } else if (grade === 1) {
    id = quantity >= 200000 ? '2738' : '718H'
    reason = '精密级要求，预硬镜面钢兼顾精度与成本'
  } else if (quantity >= 300000) {
    id = 'H13'
    reason = '超长寿命订单，选淬硬耐磨钢'
  } else if (quantity >= 100000) {
    id = '718H'
    reason = '中大批量，预硬钢兼顾寿命与成本'
  }
  if (plastic.id === 'PVC') {
    id = '2316'
    reason = 'PVC 释放腐蚀性气体，选耐腐蚀钢'
  }
  const steel = getSteel(id)
  return { ...steel, matched: true, reason }
}

/** 标准件类别列表。 */
export function listPartCategories() {
  const data = loadData()
  const categories = data.standardParts.categories.map((category) => ({
    id: category.id,
    name: category.name,
    count: (category.items || []).length
  }))
  categories.push({ id: data.indexes.moldBaseCategory.id, name: data.indexes.moldBaseCategory.name, count: data.indexes.moldBaseCategory.items.length })
  return categories
}

/**
 * 查询标准件。
 * category 支持类别 id、中文名称或 'all'；diameterMm/lengthMm 按就近尺寸排序，keyword 匹配名称/规格/标准号。
 * 未知类别返回空数组，不抛异常。
 */
export function findParts(category, filters = {}) {
  const data = loadData()
  const options = filters && typeof filters === 'object' ? filters : {}
  const key = lower(category)
  let categories
  if (!key || key === 'all' || key === '*') {
    categories = data.standardParts.categories
  } else {
    const byId = data.indexes.categoryById.get(key)
    const byName = data.indexes.categoryByName.get(key)
    categories = byId ? [byId] : byName ? [byName] : []
    if (!categories.length) {
      const pool = data.standardParts.categories.concat([data.indexes.moldBaseCategory])
      categories = pool.filter((item) => lower(item.name).includes(key) || lower(item.id).includes(key))
    }
  }
  if (!categories.length) return []

  const targetDiameter = Number(options.diameterMm)
  const hasDiameter = Number.isFinite(targetDiameter) && targetDiameter > 0
  const targetLength = Number(options.lengthMm)
  const hasLength = Number.isFinite(targetLength) && targetLength > 0
  const keyword = lower(options.keyword)
  const limit = Math.min(MAX_PART_LIMIT, Math.max(1, Math.round(finite(options.limit, DEFAULT_PART_LIMIT))))

  const collected = []
  let order = 0
  for (const item of categories) {
    for (const part of item.items || []) {
      order += 1
      const diameter = optionalNumber(part.diameterMm)
      const length = optionalNumber(part.lengthMm)
      const haystack = lower([part.id, part.name, part.spec, part.standard, part.material, item.name].join(' '))
      if (keyword && !haystack.includes(keyword)) continue
      const diameterDistance = hasDiameter ? (diameter === null ? Infinity : Math.abs(diameter - targetDiameter)) : 0
      const lengthDistance = hasLength ? (length === null ? Infinity : Math.abs(length - targetLength)) : 0
      collected.push({ part, category: item, order, diameterDistance, lengthDistance })
    }
  }
  collected.sort((left, right) => {
    if (left.diameterDistance !== right.diameterDistance) return left.diameterDistance - right.diameterDistance
    if (left.lengthDistance !== right.lengthDistance) return left.lengthDistance - right.lengthDistance
    return left.order - right.order
  })
  return collected.slice(0, limit).map((entry) => ({
    ...clone(entry.part),
    categoryId: entry.category.id,
    categoryName: entry.category.name
  }))
}

/** 按 id 取标准件；未知 id 返回 null（调用方按缺失处理）。返回旧字段 + geometry/source/dataQuality。 */
export function getPart(id) {
  const data = loadData()
  const entry = data.indexes.partById.get(lower(id))
  if (!entry) return null
  return { ...clone(entry.item), categoryId: entry.categoryId, categoryName: entry.categoryName }
}

/**
 * 取标准件几何：接受 id 字符串或已取出的 item 对象。
 * 返回 { id, name, categoryId, standard, material, hardnessHRC, source, dataQuality, geometry }；
 * 目录缺该件或该件没有 geometry 时返回 null，调用方必须安全降级（不能假设几何一定存在）。
 */
export function getPartGeometry(input) {
  let part = null
  if (typeof input === 'string') {
    part = getPart(input)
  } else if (input && typeof input === 'object' && !Array.isArray(input)) {
    part = (input.item && typeof input.item === 'object') ? input.item : input
  }
  if (!part || typeof part !== 'object') return null
  const geometry = part.geometry && typeof part.geometry === 'object' ? clone(part.geometry) : null
  if (!geometry) return null
  return {
    id: text(part.id),
    name: text(part.name),
    categoryId: text(part.categoryId),
    standard: text(part.standard),
    material: text(part.material),
    hardnessHRC: text(part.hardnessHRC),
    source: text(part.source),
    dataQuality: text(part.dataQuality) || 'reference',
    geometry,
  }
}

/** 区域费率条目：未知区域回退 other 并带 matched:false。 */
export function getRates(region) {
  const data = loadData()
  const key = lower(region)
  const fallbackId = lower(data.rates.defaultRegion || FALLBACK_REGION_ID)
  const found = data.indexes.regionById.get(key) || data.indexes.regionById.get(fallbackId)
  const fallback = found || data.rates.regions[0]
  const entry = { ...clone(fallback), currency: data.rates.currency || 'CNY' }
  if (key && data.indexes.regionById.has(key)) return { ...entry, matched: true }
  if (key) return { ...entry, matched: false, requestedRegion: text(region) }
  return { ...entry, matched: true }
}

/** 费率区域列表，顺序与 rates.json 一致。 */
export function listRegions() {
  const data = loadData()
  return data.rates.regions.map((region) => ({ id: region.id, name: region.name }))
}

/** 工艺模板（阶段、设备、基础工时、系数与前置关系），process.js 据此生成工艺路线。 */
export function getProcessTemplate() {
  const data = loadData()
  return clone(data.processes)
}

/** 工艺模板中的单个工序模板，未知 id 返回 null。 */
export function getProcessStep(id) {
  const data = loadData()
  const key = lower(id)
  const found = (data.processes.steps || []).find((step) => lower(step.id) === key)
  return found ? clone(found) : null
}
