/**
 * 五金冲压模具材料、模架、标准件、工序、费率与规则目录。
 *
 * 目录只读：data/*.json 按模块加载一次后缓存，对外一律返回深拷贝，避免调用方改到缓存。
 * 数据文件缺失或损坏时退回内置最小兜底并在 loadCatalog().warnings 里说明，查询函数
 * 不抛异常（未知 id 给 matched:false 的兜底值），便于宿主工具在数据缺项时降级。
 */
import fs from 'node:fs'

const DATA_DIR = new URL('../data/', import.meta.url)
const FALLBACK_SHEET_ID = 'SECC'
const FALLBACK_STEEL_ID = 'Cr12MoV'
const FALLBACK_REGION_ID = 'other'
const DEFAULT_PART_LIMIT = 20
const MAX_PART_LIMIT = 200

/** 模具类型到模架系列的默认偏好：连续模导向要求最高，复合模次之。 */
const DIE_TYPE_SERIES = {
  single: 'GB-T2851-1',
  compound: 'GB-T2851-2',
  progressive: 'GB-T2851-4',
  auto: 'GB-T2851-1',
}

/** 模具钢选型规则全部不命中时的用途兜底（数据文件缺项时仍能给出可用钢号）。 */
const PURPOSE_STEEL_FALLBACK = {
  punch: 'Cr12MoV',
  die: 'Cr12MoV',
  bending: 'Cr12MoV',
  plate: '45',
  stripper: '45',
  guide: '45',
}

const FALLBACK_MATERIALS = {
  schema: 'fabbox-hardware-mold/materials/v1',
  disclaimer: '数据文件缺失，使用内置最小兜底材料数据。',
  materialClasses: [],
  sheets: [
    {
      id: 'SECC', name: 'SECC 电镀锌钢板', class: 'galvanized', classLabel: '镀锌钢',
      densityGCm3: 7.85, defaultThicknessMm: 1.5, thicknessRangeMm: { min: 0.3, max: 3.5 },
      tensileStrengthMPa: 350, yieldStrengthMPa: 220, shearStrengthMPa: 210, elongationPct: 34,
      minBendRadiusFactor: 0.9, springbackDeg: 2.2, clearancePct: 8.5, priceCnyPerKg: 6.8,
      surface: '电镀锌', usage: '一般冲压件', keywords: ['secc', '镀锌'],
    },
  ],
  dieSteels: [
    {
      id: 'Cr12MoV', name: 'Cr12MoV 高碳高铬工具钢', priceCnyPerKg: 28, hardnessHRC: '58-62',
      heatTreatment: { type: '淬火+回火', hardnessHRC: '58-62', priceCnyPerKg: 10 },
      usage: '冲裁与折弯工作件', purposes: ['punch', 'die', 'bending'],
      wearResistance: 1.45, toughness: 0.8, machinability: 1.15, note: '兜底工作件钢',
    },
  ],
}

const FALLBACK_DIE_BASES = {
  schema: 'fabbox-hardware-mold/die-bases/v1',
  disclaimer: '数据文件缺失，使用内置最小兜底模架数据。',
  series: [{ id: 'GB-T2851-1', name: '后侧导柱模架', brand: 'GB/T 2851.1', type: '后侧导柱', guidePostCount: 2, note: '' }],
  entries: [
    {
      id: 'GB-T2851-1-160x125', seriesId: 'GB-T2851-1', code: '160×125', wMm: 160, lMm: 125, hMm: 180,
      upperShoeMm: 30, lowerShoeMm: 35, guidePostDiaMm: 25, guidePostCount: 2,
      material: 'HT250/45#', weightKg: 41, priceCny: 860, note: '',
    },
  ],
}

const FALLBACK_STANDARD_PARTS = {
  schema: 'fabbox-hardware-mold/standard-parts/v1',
  disclaimer: '数据文件缺失，使用内置最小兜底标准件数据。',
  categories: [
    {
      id: 'guide-post', name: '导柱', note: '',
      items: [{ id: 'GP-25-180', name: '导柱', spec: 'Φ25×180', standard: 'GB/T 2861.1', material: '20 钢 渗碳淬火', hardnessHRC: '58-62', unit: '件', priceCny: 52, diameterMm: 25, lengthMm: 180 }],
    },
  ],
}

const FALLBACK_STAMP_RULES = {
  schema: 'fabbox-hardware-mold/stamp-rules/v1',
  version: '0.0.0-fallback',
  disclaimer: '数据文件缺失，使用内置兜底冲压规则。',
  notes: [],
  thickness: { defaultMm: 1.5, hardRangeMm: { min: 0.1, max: 6 }, suitableRangeMm: { min: 0.2, max: 4 } },
  clearance: { defaultFactorPct: 8, byMaterial: {}, byMaterialClass: {}, bendingFactor: { min: 1.05, max: 1.1 } },
  force: { strippingFactor: 0.06, bendingFactor: 0.6, safetyFactor: 1.3, pressLoadRatio: 0.8 },
  presses: [],
  pressSelection: { tonnageSeriesT: [25, 40, 63, 80, 100, 125, 160, 200, 250, 315, 400] },
  strip: { bridgeFactor: 1.5, edgeFactor: 2, minBridgeMm: 1, minEdgeMm: 1.2, coilWidthsMm: [125, 150, 180, 200, 250, 300, 350, 400, 500, 600, 800, 1000] },
  base: { marginMm: 80, compoundMarginMm: 90, progressiveMarginMm: 100, complexMarginMm: 120 },
  plates: { nonWorkingMaterials: ['Q235', '45'], workingMaterials: ['Cr12MoV', 'SKD11'], thicknessByBlank: [], hardness: {}, roles: [] },
  bend: { minRadiusFactorByClass: {}, kFactorByClass: {}, clearanceFactor: { min: 1.05, max: 1.1 } },
  dieLife: {
    standard: { strokes: 300000, label: '约 30 万冲次', steelBias: 'Cr12MoV', note: '' },
    long: { strokes: 1000000, label: '约 100 万冲次', steelBias: 'SKD11', note: '' },
  },
  dieSteelSelection: [],
  tryout: { firstRunHours: 6, extraRunHours: 3 },
  punch: { minHoleDiameterToThickness: 1, minHoleEdgeToThickness: 1.2 },
  dieType: { types: [], selection: [], stationRule: '' },
}

const FALLBACK_PROCESSES = {
  schema: 'fabbox-hardware-mold/processes/v1',
  disclaimer: '数据文件缺失，使用内置兜底工序模板。',
  workingHoursPerDay: 8,
  calendar: { weekdaysPerWeek: 6, shiftsPerDay: 2, note: '' },
  reference: { areaRefMm2: 20000, holeRef: 4, stationRef: 1, trialRef: 200 },
  coefficients: {},
  stages: [
    { id: 'design', name: '设计', workshop: '工程部', note: '' },
    { id: 'machining', name: '加工', workshop: '机加工车间', note: '' },
    { id: 'assembly', name: '装配', workshop: '装配车间', note: '' },
    { id: 'trial', name: '试模', workshop: '试模车间', note: '' },
    { id: 'inspect', name: '检验', workshop: '质检部', note: '' },
  ],
  steps: [
    { id: 'design-dfm', stage: '设计', name: 'DFM 与工艺分析', workshop: '工程部', setupHours: 0, runHours: 4, rateKey: 'designCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.2, plateWeight: 0, holeWeight: 0.1, stationWeight: 0.1, precisionWeight: 0.1, materialWeight: 0.1, shotWeight: 0, predecessors: [], condition: null, note: '' },
    { id: 'assembly-final', stage: '装配', name: '总装与配模', workshop: '装配车间', setupHours: 1, runHours: 12, rateKey: 'fitterCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.3, plateWeight: 0.3, holeWeight: 0, stationWeight: 0.3, precisionWeight: 0.2, materialWeight: 0, shotWeight: 0, predecessors: [], condition: null, note: '' },
    { id: 'tryout-t1', stage: '试模', name: 'T1 试模', workshop: '试模车间', setupHours: 1, runHours: 6, rateKey: 'tryoutCnyPerHour', machines: 1, waitDays: 1, sizeWeight: 0.2, plateWeight: 0, holeWeight: 0, stationWeight: 0.3, precisionWeight: 0, materialWeight: 0, shotWeight: 1, predecessors: [], condition: null, note: '' },
    { id: 'inspect-accept', stage: '检验', name: '终检与资料', workshop: '质检部', setupHours: 0, runHours: 4, rateKey: 'inspectionCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.2, plateWeight: 0.2, holeWeight: 0, stationWeight: 0, precisionWeight: 0.2, materialWeight: 0, shotWeight: 0, predecessors: [], condition: null, note: '' },
  ],
  milestones: [],
  notes: [],
}

const FALLBACK_RATES = {
  schema: 'fabbox-hardware-mold/rates/v1',
  currency: 'CNY',
  disclaimer: '数据文件缺失，使用内置全国平均兜底费率。',
  defaultRegion: 'other',
  terms: { payment: '预付 50%，发货前付清', validityDays: 30, note: '' },
  quoteEstimate: { base: { lowPct: 8, highPct: 20 }, factors: [], confidence: { factors: [] } },
  regions: [
    {
      id: 'other', name: '其他地区（全国平均）', laborCnyPerHour: 98,
      machines: {
        designCnyPerHour: 122, camCnyPerHour: 100, cncCnyPerHour: 88, millCnyPerHour: 74,
        grinderCnyPerHour: 66, wireCutCnyPerHour: 69, edmCnyPerHour: 78, drillCnyPerHour: 57,
        latheCnyPerHour: 74, fitterCnyPerHour: 88, tryoutCnyPerHour: 200, inspectionCnyPerHour: 82,
        polishCnyPerHour: 68, heatTreatmentCnyPerKg: 15,
      },
      overheadPct: 11, profitPct: 16, taxPct: 13, riskPct: 4, note: '',
    },
  ],
}

let cache = null

function readDataFile(name, fallback, warnings) {
  const file = new URL(name, DATA_DIR)
  let text = ''
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch (error) {
    warnings.push('数据文件缺失：' + name + '（' + (error instanceof Error ? error.message : String(error)) + '），已使用内置兜底值')
    return fallback
  }
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object') throw new Error('内容不是 JSON 对象')
    return parsed
  } catch (error) {
    warnings.push('数据文件解析失败：' + name + '（' + (error instanceof Error ? error.message : String(error)) + '），已使用内置兜底值')
    return fallback
  }
}

function clone(value) {
  return structuredClone(value)
}

function array(value) {
  return Array.isArray(value) ? value : []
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

function indexById(list) {
  const map = new Map()
  for (const item of array(list)) {
    if (item && typeof item === 'object' && item.id) map.set(lower(item.id), item)
  }
  return map
}

function indexByName(list) {
  const map = new Map()
  for (const item of array(list)) {
    if (item && typeof item === 'object' && item.name) map.set(lower(item.name), item)
  }
  return map
}

function withSeries(entry, seriesById) {
  const series = seriesById.get(lower(entry.seriesId)) || null
  return {
    ...clone(entry),
    seriesName: series ? text(series.name) : '',
    brand: series ? text(series.brand) : '',
    seriesType: series ? text(series.type) : '',
  }
}

/** 标准件类别、模架、板材与模具钢并成统一可查询的部件池。 */
function buildPartPool(data) {
  const pool = []
  for (const category of array(data.standardParts.categories)) {
    const items = array(category.items).map((item) => ({
      item,
      categoryId: text(category.id),
      categoryName: text(category.name),
    }))
    pool.push(...items)
  }
  for (const entry of array(data.dieBases.entries)) {
    const withInfo = withSeries(entry, data.indexes.seriesById)
    const item = {
      id: entry.id,
      name: '标准模架 ' + withInfo.code,
      spec: withInfo.wMm + '×' + withInfo.lMm + '×' + withInfo.hMm + ' mm',
      standard: withInfo.brand || 'GB/T 2851',
      material: withInfo.material,
      unit: '套',
      priceCny: withInfo.priceCny,
      diameterMm: null,
      lengthMm: null,
      seriesId: withInfo.seriesId,
      seriesName: withInfo.seriesName,
      code: withInfo.code,
      wMm: withInfo.wMm,
      lMm: withInfo.lMm,
      hMm: withInfo.hMm,
    }
    pool.push({ item, categoryId: 'die-base', categoryName: '标准模架' })
  }
  for (const sheet of array(data.materials.sheets)) {
    pool.push({
      item: {
        id: sheet.id,
        name: sheet.name,
        spec: '板厚 ' + finite(sheet.thicknessRangeMm && sheet.thicknessRangeMm.min, 0) + '–' + finite(sheet.thicknessRangeMm && sheet.thicknessRangeMm.max, 0) + ' mm',
        standard: '板材',
        material: sheet.classLabel || sheet.class,
        unit: 'kg',
        priceCny: sheet.priceCnyPerKg,
        priceCnyPerKg: sheet.priceCnyPerKg,
        diameterMm: null,
        lengthMm: null,
        densityGCm3: sheet.densityGCm3,
        class: sheet.class,
      },
      categoryId: 'sheet-material',
      categoryName: '板材',
    })
  }
  for (const steel of array(data.materials.dieSteels)) {
    pool.push({
      item: {
        id: steel.id,
        name: steel.name,
        spec: '硬度 ' + text(steel.hardnessHRC),
        standard: '模具钢',
        material: steel.name,
        unit: 'kg',
        priceCny: steel.priceCnyPerKg,
        priceCnyPerKg: steel.priceCnyPerKg,
        hardnessHRC: steel.hardnessHRC,
        diameterMm: null,
        lengthMm: null,
      },
      categoryId: 'die-steel',
      categoryName: '模具钢',
    })
  }
  return pool
}

function loadData() {
  if (cache) return cache
  const warnings = []
  const materials = readDataFile('materials.json', FALLBACK_MATERIALS, warnings)
  const dieBases = readDataFile('die-bases.json', FALLBACK_DIE_BASES, warnings)
  const standardParts = readDataFile('standard-parts.json', FALLBACK_STANDARD_PARTS, warnings)
  const stampRules = readDataFile('stamp-rules.json', FALLBACK_STAMP_RULES, warnings)
  const processes = readDataFile('processes.json', FALLBACK_PROCESSES, warnings)
  const rates = readDataFile('rates.json', FALLBACK_RATES, warnings)
  const processFitRules = readDataFile('process-fit-rules.json', null, warnings)
  if (!array(materials.sheets).length) {
    warnings.push('materials.json 没有 sheets，已使用内置兜底板材')
    materials.sheets = FALLBACK_MATERIALS.sheets
  }
  if (!array(materials.dieSteels).length) {
    warnings.push('materials.json 没有 dieSteels，已使用内置兜底模具钢')
    materials.dieSteels = FALLBACK_MATERIALS.dieSteels
  }
  if (!array(dieBases.entries).length) {
    warnings.push('die-bases.json 没有 entries，已使用内置兜底模架')
    dieBases.entries = FALLBACK_DIE_BASES.entries
    dieBases.series = FALLBACK_DIE_BASES.series
  }
  if (!array(standardParts.categories).length) {
    warnings.push('standard-parts.json 没有 categories，已使用内置兜底标准件')
    standardParts.categories = FALLBACK_STANDARD_PARTS.categories
  }
  if (!array(rates.regions).length) {
    warnings.push('rates.json 没有 regions，已使用内置兜底费率')
    rates.regions = FALLBACK_RATES.regions
  }
  const sheetById = indexById(materials.sheets)
  const sheetByName = indexByName(materials.sheets)
  const sheetByKeyword = new Map()
  for (const sheet of materials.sheets) {
    for (const keyword of array(sheet.keywords)) {
      const key = lower(keyword)
      if (key && !sheetByKeyword.has(key)) sheetByKeyword.set(key, sheet)
    }
  }
  const steelById = indexById(materials.dieSteels)
  const steelByName = indexByName(materials.dieSteels)
  const seriesById = indexById(dieBases.series)
  const categoryById = indexById(standardParts.categories)
  const categoryByName = indexByName(standardParts.categories)
  const virtualCategories = [
    {
      id: 'die-base', name: '标准模架', note: '模架系列与尺寸档，价格按套计',
      items: array(dieBases.entries).map((entry) => {
        const info = withSeries(entry, seriesById)
        return {
          id: entry.id, name: '标准模架 ' + info.code, spec: info.wMm + '×' + info.lMm + '×' + info.hMm + ' mm',
          standard: info.brand, material: info.material, unit: '套', priceCny: entry.priceCny,
          diameterMm: null, lengthMm: null, seriesId: info.seriesId, seriesName: info.seriesName,
        }
      }),
    },
    {
      id: 'sheet-material', name: '板材', note: '冲压板材，价格按 kg 计',
      items: array(materials.sheets).map((sheet) => ({
        id: sheet.id, name: sheet.name, spec: '板厚 ' + finite(sheet.thicknessRangeMm && sheet.thicknessRangeMm.min, 0) + '–' + finite(sheet.thicknessRangeMm && sheet.thicknessRangeMm.max, 0) + ' mm',
        standard: '板材', material: sheet.classLabel || sheet.class, unit: 'kg', priceCny: sheet.priceCnyPerKg,
        priceCnyPerKg: sheet.priceCnyPerKg, diameterMm: null, lengthMm: null, class: sheet.class,
      })),
    },
    {
      id: 'die-steel', name: '模具钢', note: '模板与工作件钢料，价格按 kg 计',
      items: array(materials.dieSteels).map((steel) => ({
        id: steel.id, name: steel.name, spec: '硬度 ' + text(steel.hardnessHRC), standard: '模具钢',
        material: steel.name, unit: 'kg', priceCny: steel.priceCnyPerKg, priceCnyPerKg: steel.priceCnyPerKg,
        hardnessHRC: steel.hardnessHRC, diameterMm: null, lengthMm: null,
      })),
    },
  ]
  for (const category of virtualCategories) {
    categoryById.set(lower(category.id), category)
    categoryByName.set(lower(category.name), category)
  }
  const allCategories = [...array(standardParts.categories), ...virtualCategories]
  const parts = buildPartPool({ standardParts, dieBases, materials, indexes: { seriesById } })
  cache = {
    materials,
    dieBases,
    standardParts,
    stampRules,
    processes,
    rates,
    processFitRules,
    warnings,
    indexes: {
      sheetById,
      sheetByName,
      sheetByKeyword,
      steelById,
      steelByName,
      seriesById,
      dieBaseById: indexById(dieBases.entries),
      categoryById,
      categoryByName,
      allCategories,
      parts,
      partById: new Map(parts.map((entry) => [lower(entry.item.id), entry])),
      regionById: indexById(rates.regions),
      processStepById: indexById(processes.steps),
    },
  }
  return cache
}

/**
 * 全部目录数据的深拷贝，供 hardware_reference 工具、process-fit 与调试脚本使用。
 * warnings 汇总数据文件缺项，上层应并入方案 warnings。
 */
export function loadCatalog() {
  const data = loadData()
  return {
    schema: 'fabbox-hardware-mold/catalog/v1',
    disclaimer: data.rates.disclaimer || data.materials.disclaimer || '',
    warnings: [...data.warnings],
    materials: clone(data.materials),
    dieBases: clone(data.dieBases),
    standardParts: clone(data.standardParts),
    stampRules: clone(data.stampRules),
    processes: clone(data.processes),
    rates: clone(data.rates),
    processFitRules: data.processFitRules ? clone(data.processFitRules) : null,
    counts: {
      sheets: array(data.materials.sheets).length,
      dieSteels: array(data.materials.dieSteels).length,
      dieBaseSeries: array(data.dieBases.series).length,
      dieBaseEntries: array(data.dieBases.entries).length,
      partCategories: array(data.standardParts.categories).length,
      partItems: data.indexes.parts.filter((entry) => !['die-base', 'sheet-material', 'die-steel'].includes(entry.categoryId)).length,
      regions: array(data.rates.regions).length,
      processSteps: array(data.processes.steps).length,
      presses: array(data.stampRules.presses).length,
    },
  }
}

/** 数据文件缺项警告；没有缺项时返回空数组。 */
export function dataWarnings() {
  return [...loadData().warnings]
}

/** 板材条目：id/名称/关键词大小写不敏感；未命中回退 SECC 并带 matched:false。 */
export function getSheetMaterial(idOrName) {
  const data = loadData()
  const key = lower(idOrName)
  const byId = data.indexes.sheetById.get(key)
  const byName = data.indexes.sheetByName.get(key)
  const byKeyword = data.indexes.sheetByKeyword.get(key)
  let found = byId || byName || byKeyword || null
  if (!found && key.length >= 2) {
    found = array(data.materials.sheets).find((sheet) => lower(sheet.name).includes(key) || lower(sheet.id) === key) || null
  }
  if (found) {
    return { ...clone(found), displayName: text(found.name), materialClass: text(found.class), matched: true }
  }
  const fallback = data.indexes.sheetById.get(lower(FALLBACK_SHEET_ID)) || array(data.materials.sheets)[0]
  return {
    ...clone(fallback),
    displayName: text(fallback.name),
    materialClass: text(fallback.class),
    matched: false,
    requestedId: text(idOrName) || null,
  }
}

/** 全部板材条目，顺序与 materials.json 一致。 */
export function listSheetMaterials() {
  return array(loadData().materials.sheets).map((sheet) => ({ ...clone(sheet), displayName: sheet.name, materialClass: sheet.class }))
}

/** 全部模具钢条目（含硬度、热处理、参考价与用途），供 hardware_standard_parts 列表展示。 */
export function listDieSteels() {
  return array(loadData().materials.dieSteels).map((steel) => clone(steel))
}

/** 模具钢条目：未知 id 回退 Cr12MoV 并带 matched:false。 */
export function getDieSteel(id) {
  const data = loadData()
  const key = lower(id)
  const found = data.indexes.steelById.get(key) || data.indexes.steelByName.get(key) || null
  if (found) return { ...clone(found), matched: true }
  const fallback = data.indexes.steelById.get(lower(FALLBACK_STEEL_ID)) || array(data.materials.dieSteels)[0]
  return { ...clone(fallback), matched: false, requestedId: text(id) || null }
}

/**
 * 按用途、订单量、精度与板材类别选模具钢。
 * 选型规则来自 stamp-rules.dieSteelSelection，按文件顺序取第一条命中，便于工业侧维护。
 */
export function selectDieSteel(input = {}) {
  const data = loadData()
  const options = input && typeof input === 'object' ? input : {}
  const purpose = lower(options.purpose) || 'punch'
  const quantity = Math.max(0, finite(options.quantity, 0))
  const precision = lower(options.precision) || 'standard'
  const sheet = options.materialId ? getSheetMaterial(options.materialId) : null
  const materialClass = sheet ? text(sheet.class) : ''
  const rules = array(data.stampRules.dieSteelSelection)
  for (const rule of rules) {
    if (!rule || lower(rule.purpose) !== purpose) continue
    if (rule.minQuantity !== undefined && quantity < finite(rule.minQuantity, 0)) continue
    if (array(rule.precision).length && !array(rule.precision).map(lower).includes(precision)) continue
    if (array(rule.materialClasses).length && !array(rule.materialClasses).map(lower).includes(materialClass)) continue
    const steel = getDieSteel(rule.steelId)
    return { ...steel, matched: steel.matched !== false, reason: text(rule.reason) || '按用途与批量选型' }
  }
  const fallbackId = PURPOSE_STEEL_FALLBACK[purpose] || PURPOSE_STEEL_FALLBACK.punch
  const steel = getDieSteel(fallbackId)
  return { ...steel, reason: '模具钢选型规则未命中，按用途兜底 ' + fallbackId }
}

/** 全部模架条目（附系列名称、品牌与系列类型），供设计模块直接落 design.dieBase。 */
export function listDieBases() {
  const data = loadData()
  return array(data.dieBases.entries).map((entry) => withSeries(entry, data.indexes.seriesById))
}

/**
 * 选标准模架。
 * blankWMm/blankLMm 为展开件外形，本函数按模具类型加单边余量后取满足条件的最小标准档；
 * 超出标准目录时返回最大档并写警告，由设计侧按非标处理。
 */
export function selectDieBase(input = {}) {
  const data = loadData()
  const options = input && typeof input === 'object' ? input : {}
  const warnings = []
  const dieType = lower(options.dieType) || 'auto'
  const seriesId = DIE_TYPE_SERIES[dieType] || DIE_TYPE_SERIES.auto
  const blankW = Math.max(0, finite(options.blankWMm, 0))
  const blankL = Math.max(0, finite(options.blankLMm, 0))
  const thickness = Math.max(0, finite(options.thicknessMm, 0))
  const baseRules = data.stampRules.base && typeof data.stampRules.base === 'object' ? data.stampRules.base : {}
  let margin = finite(baseRules.marginMm, 80)
  if (dieType === 'compound') margin = finite(baseRules.compoundMarginMm, margin)
  if (dieType === 'progressive') margin = finite(baseRules.progressiveMarginMm, margin)
  if (Math.max(blankW, blankL) > 500) margin = Math.max(margin, finite(baseRules.complexMarginMm, margin))

  const all = listDieBases()
  if (!all.length) {
    warnings.push('模架目录为空，无法选型')
    return { entry: null, alternatives: [], warnings }
  }
  const preferred = seriesId && seriesId !== 'auto'
    ? all.filter((entry) => lower(entry.seriesId) === lower(seriesId))
    : all
  const candidates = preferred.length ? preferred : all
  const ascending = (left, right) => left.wMm * left.lMm * left.hMm - right.wMm * right.lMm * right.hMm
  if (blankW <= 0 || blankL <= 0) {
    warnings.push('未提供有效展开件外形，模架按系列最小档返回，需复核选型')
    const smallest = candidates.slice().sort(ascending)[0]
    return { entry: smallest, alternatives: candidates.slice().sort(ascending).slice(1, 4), marginMm: margin, warnings }
  }
  const requiredW = blankW + 2 * margin
  const requiredL = blankL + 2 * margin
  const fits = (entry) => {
    const direct = entry.wMm >= requiredW && entry.lMm >= requiredL
    const swapped = entry.wMm >= requiredL && entry.lMm >= requiredW
    return direct || swapped
  }
  const sized = candidates.filter(fits).sort(ascending)
  if (!sized.length) {
    const largest = candidates.slice().sort((left, right) => ascending(right, left))[0]
    warnings.push('展开件 ' + round(blankW) + '×' + round(blankL) + ' mm 加单边余量 ' + round(margin) + ' mm 后超出标准模架系列 ' + text(largest.seriesName) + ' 范围，已返回最大档 ' + text(largest.code) + '，需非标定制')
    return { entry: largest, alternatives: [], marginMm: margin, requiredWMm: round(requiredW), requiredLMm: round(requiredL), warnings }
  }
  const entry = sized[0]
  if (thickness > 3) {
    warnings.push('板厚 ' + round(thickness) + ' mm 偏厚，模架板厚、压力机吨位与结构需按厚板模具专项校核')
  }
  return {
    entry,
    alternatives: sized.slice(1, 4),
    marginMm: margin,
    requiredWMm: round(requiredW),
    requiredLMm: round(requiredL),
    warnings,
  }
}

/** 标准件类别列表（含模架、板材、模具钢三个目录虚拟类别）。 */
export function listPartCategories() {
  const data = loadData()
  return data.indexes.allCategories.map((category) => ({
    id: text(category.id),
    name: text(category.name),
    count: array(category.items).length,
  }))
}

/**
 * 查询标准件。
 * category 支持类别 id、中文名称、'all'；diameterMm/lengthMm 按就近尺寸排序；
 * keyword 匹配名称/规格/标准号/材料；未知类别返回空数组，不抛异常。
 */
export function findParts(category, filters = {}) {
  const data = loadData()
  const options = filters && typeof filters === 'object' ? filters : {}
  const key = lower(category)
  let categories
  if (!key || key === 'all' || key === '*') {
    categories = data.indexes.allCategories
  } else {
    categories = data.indexes.allCategories.filter((item) => lower(item.id) === key || lower(item.name) === key)
    if (!categories.length) {
      categories = data.indexes.allCategories.filter((item) => lower(item.id).includes(key) || lower(item.name).includes(key))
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
    for (const part of array(item.items)) {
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
    category: entry.category.id,
    categoryId: entry.category.id,
    categoryName: entry.category.name,
    unitPriceCny: entry.part.priceCny,
  }))
}

/** 按 id 取标准件/模架/板材/模具钢；未知 id 返回 null（调用方按缺失处理并写 warning）。 */
export function getPart(id) {
  const data = loadData()
  const entry = data.indexes.partById.get(lower(id))
  if (!entry) return null
  return {
    ...clone(entry.item),
    category: entry.categoryId,
    categoryId: entry.categoryId,
    categoryName: entry.categoryName,
    unitPriceCny: entry.item.priceCny,
  }
}

/** 区域费率条目：未知区域回退 other 并带 matched:false。 */
export function getRates(region) {
  const data = loadData()
  const key = lower(region)
  const fallbackId = lower(data.rates.defaultRegion || FALLBACK_REGION_ID)
  const fallback = data.indexes.regionById.get(key) || data.indexes.regionById.get(fallbackId) || array(data.rates.regions)[0]
  const entry = { ...clone(fallback), currency: data.rates.currency || 'CNY', terms: clone(data.rates.terms || {}) }
  if (key && data.indexes.regionById.has(key)) return { ...entry, matched: true }
  if (key) return { ...entry, matched: false, requestedRegion: text(region) }
  return { ...entry, matched: true }
}

/** 费率区域列表，顺序与 rates.json 一致。 */
export function listRegions() {
  return array(loadData().rates.regions).map((region) => ({ id: region.id, name: region.name }))
}

/** 报价区间规则与地区费率全部数据；cost.js 用它做区间、敏感性与置信度。 */
export function getRateRules() {
  const data = loadData()
  return clone({
    currency: data.rates.currency,
    defaultRegion: data.rates.defaultRegion,
    terms: data.rates.terms || {},
    quoteEstimate: data.rates.quoteEstimate || {},
    unitNotes: data.rates.unitNotes || {},
  })
}

/** 工艺模板（阶段、工序、系数、日历、交期基准），process.js 据此生成工艺路线。 */
export function getProcessTemplate() {
  return clone(loadData().processes)
}

/** 工艺模板中的单个工序，未知 id 返回 null。 */
export function getProcessStep(id) {
  const data = loadData()
  const key = lower(id)
  const found = data.indexes.processStepById.get(key)
  return found ? clone(found) : null
}

/** 冲压工艺规则（间隙/力/排样/模架余量/板厚/压机/寿命/选钢），scheme.js 与 process-fit 共用。 */
export function getStampRules() {
  return clone(loadData().stampRules)
}

/** 工艺可行性规则全文；数据文件缺失时返回 null，由 process-fit.js 用内置兜底规则。 */
export function getProcessFitRules() {
  const rules = loadData().processFitRules
  return rules ? clone(rules) : null
}

function round(value) {
  return Math.round(finite(value) * 10) / 10
}