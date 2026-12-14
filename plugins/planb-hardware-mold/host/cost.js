/**
 * 五金模具报价：把 BOM、工艺路线与费用参数拆成可核对明细，再叠加管理费、风险金、利润与税。
 *
 * 明细求和必须等于直接成本，分组求和必须等于含税总价；BOM 只读取 design 的板件/冲头/标准件，
 * 与 design.bomTotalCny 同一口径，不重复计价。区间、置信度、敏感性与询价包都由固定规则确定性推导，
 * 报价单号取输入内容哈希，同一输入可复现；报价是估算，不是厂商报价单。
 */
import crypto from 'node:crypto'

const SCHEMA = 'planb-hardware-mold/cost/v1'
const RFQ_SCHEMA = 'planb-hardware-mold/rfq/v1'
const CURRENCY = 'CNY'
const PRECISION_LABELS = { standard: '普通级', precision: '精密级', high: '高精度' }
const CONFIDENCE_LABELS = { low: '低', medium: '中', high: '高' }
const GROUP_DEFS = [
  { id: 'design', name: '设计费' },
  { id: 'material', name: '材料费' },
  { id: 'standard-parts', name: '标准件费' },
  { id: 'machining', name: '加工费' },
  { id: 'heat-treatment', name: '热处理费' },
  { id: 'tryout', name: '试模费' },
  { id: 'overhead', name: '管理费与风险金' },
  { id: 'profit', name: '利润' },
  { id: 'tax', name: '税金' },
]
const DIRECT_GROUP_IDS = ['design', 'material', 'standard-parts', 'machining', 'heat-treatment', 'tryout']
const STAGE_GROUP = {
  设计: 'design',
  备料: 'machining',
  加工: 'machining',
  装配: 'machining',
  检验: 'machining',
  表面处理: 'machining',
  热处理: 'heat-treatment',
  试模: 'tryout',
}
const FALLBACK_REGION = {
  id: 'other',
  name: '其他地区',
  machines: { heatTreatmentCnyPerKg: 14 },
  overheadPct: 11,
  profitPct: 16,
  taxPct: 13,
  riskPct: 4.5,
  matched: false,
}
const FALLBACK_QUOTE_ESTIMATE = {
  method: '规则区间',
  base: { lowPct: 8, highPct: 20 },
  limits: { lowPctMin: 2, lowPctMax: 30, highPctMin: 6, highPctMax: 50 },
  confidenceThresholds: { highMin: 7, mediumMin: 4 },
  confidenceLabels: { low: '低', medium: '中', high: '高' },
  factors: [
    { id: 'regionKnown', label: '地区费率已匹配', lowPct: 1, highPct: -1 },
    { id: 'quantityExplicit', label: '订单量已明确', lowPct: 1, highPct: -1 },
    { id: 'catalogDieBase', label: '标准模架目录价', lowPct: 2, highPct: -2 },
    { id: 'catalogParts', label: '标准件目录价齐全', lowPct: 1, highPct: -1 },
    { id: 'precisionStandard', label: '普通精度', lowPct: 2, highPct: -2 },
    { id: 'precisionMedium', label: '精密级精度', lowPct: 0, highPct: 4 },
    { id: 'precisionHigh', label: '高精度', lowPct: -2, highPct: 8 },
    { id: 'machiningFast', label: '加急加工模式', lowPct: 3, highPct: 0 },
    { id: 'quantitySmall', label: '小批量（<1 万件）', lowPct: -2, highPct: 4 },
    { id: 'quantityMid', label: '中大批量（1–10 万件）', lowPct: 1, highPct: -1 },
    { id: 'quantityLarge', label: '大批量（≥10 万件）', lowPct: 2, highPct: -2 },
    { id: 'progressiveMold', label: '连续模（级进模）', lowPct: -1, highPct: 3 },
    { id: 'thickSheet', label: '厚板（>2 mm）', lowPct: 0, highPct: 2 },
    { id: 'stainlessMaterial', label: '不锈钢/高强钢', lowPct: 0, highPct: 2 },
    { id: 'longLifeMold', label: '长寿命模具', lowPct: 0, highPct: 3 },
    { id: 'largeDie', label: '大模架（边长 ≥400 mm）', lowPct: 0, highPct: 2 },
    { id: 'tryoutMany', label: '试模轮次多（>2 轮）', lowPct: -1, highPct: 3 },
    { id: 'leadTimeTight', label: '交期紧', lowPct: -1, highPct: 5 },
    { id: 'missingRoute', label: '缺少工艺路线', lowPct: 0, highPct: 10 },
    { id: 'missingStandardParts', label: '缺少标准件清单', lowPct: 0, highPct: 3 },
  ],
  confidence: {
    factors: [
      { id: 'regionKnown', weight: 1 },
      { id: 'quantityExplicit', weight: 1 },
      { id: 'catalogDieBase', weight: 2 },
      { id: 'catalogParts', weight: 2 },
      { id: 'completeRoute', weight: 2 },
      { id: 'precisionStandard', weight: 1 },
      { id: 'noCostWarnings', weight: 1 },
    ],
  },
}

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : (fallback === undefined ? 0 : fallback)
}

function round2(value) {
  return Math.round(finite(value) * 100) / 100
}

function round1(value) {
  return Math.round(finite(value) * 10) / 10
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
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

function stableStringify(value) {
  if (value === undefined) return 'null'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map((item) => stableStringify(item)).join(',') + ']'
  const keys = Object.keys(value).sort()
  return '{' + keys.map((key) => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}'
}

function deriveQuoteNo({ analysis, design, options }) {
  const payload = stableStringify({
    product: analysis && analysis.product ? analysis.product : null,
    design,
    options,
  })
  const hash = crypto.createHash('sha1').update(payload, 'utf8').digest('hex').slice(0, 8).toUpperCase()
  return 'HM-' + hash
}

function resolveCatalog(catalog) {
  if (catalog && typeof catalog === 'object' && (typeof catalog.getRates === 'function' || typeof catalog.loadCatalog === 'function')) return catalog
  return {
    fallback: true,
    getRates(region) {
      return { ...FALLBACK_REGION, requestedRegion: text(region) }
    },
    loadCatalog() {
      return { rates: { regions: [] } }
    },
  }
}

function loadCatalogData(api) {
  try {
    if (typeof api.loadCatalog === 'function') {
      const data = api.loadCatalog()
      if (data && typeof data === 'object') return data
    }
  } catch (error) {
    return null
  }
  return null
}

function resolveRates(api, options, warnings) {
  let rates = null
  try {
    rates = typeof api.getRates === 'function' ? api.getRates(text(options.region)) : null
  } catch (error) {
    rates = null
  }
  if (!rates || typeof rates !== 'object') {
    warnings.push('地区费率目录不可用，已按全国平均费率估算')
    rates = { ...FALLBACK_REGION, requestedRegion: text(options.region) }
  }
  if (rates.matched === false) warnings.push('未知地区 ' + text(rates.requestedRegion || options.region) + '，已按 ' + text(rates.name || '其他地区') + ' 费率估算')
  const data = loadCatalogData(api)
  const catalogRates = data && data.rates && typeof data.rates === 'object' ? data.rates : null
  return {
    rates,
    terms: catalogRates && catalogRates.terms && typeof catalogRates.terms === 'object' ? catalogRates.terms : null,
    quoteEstimate: catalogRates && catalogRates.quoteEstimate && typeof catalogRates.quoteEstimate === 'object' ? catalogRates.quoteEstimate : FALLBACK_QUOTE_ESTIMATE,
    regions: catalogRates && Array.isArray(catalogRates.regions) ? catalogRates.regions : [],
  }
}

function hourRate(rates, key) {
  const machines = rates && rates.machines && typeof rates.machines === 'object' ? rates.machines : {}
  const direct = Number(machines[key])
  if (Number.isFinite(direct) && direct > 0) return direct
  const flat = Number(rates && rates[key])
  if (Number.isFinite(flat) && flat > 0) return flat
  return 100
}

function quantityTier(quantity) {
  const value = Number(quantity)
  if (!Number.isFinite(value) || value <= 0) return { id: 'default', label: '默认批量', profitDelta: 0, riskDelta: 0 }
  if (value < 10000) return { id: 'small', label: '小批量（<1 万件）', profitDelta: 2, riskDelta: 1 }
  if (value < 100000) return { id: 'normal', label: '常规批量（1–10 万件）', profitDelta: 0, riskDelta: 0 }
  if (value < 300000) return { id: 'medium', label: '中大批量（10–30 万件）', profitDelta: -1.5, riskDelta: 0 }
  return { id: 'large', label: '大批量（≥30 万件）', profitDelta: -3, riskDelta: -0.5 }
}

function markups(directCost, rates, tier) {
  const overheadPct = finite(rates.overheadPct, 0)
  const riskPct = Math.max(0, finite(rates.riskPct, 0) + finite(tier && tier.riskDelta, 0))
  const profitPct = Math.max(0, finite(rates.profitPct, 0) + finite(tier && tier.profitDelta, 0))
  const taxPct = finite(rates.taxPct, 0)
  const management = round2(directCost * overheadPct / 100)
  const riskReserve = round2(directCost * riskPct / 100)
  const overhead = round2(management + riskReserve)
  const profit = round2((directCost + overhead) * profitPct / 100)
  const tax = round2((directCost + overhead + profit) * taxPct / 100)
  const total = round2(directCost + overhead + profit + tax)
  return { management, riskReserve, overhead, profit, tax, total, exTax: round2(total - tax), rates: { overheadPct, profitPct, taxPct, riskPct } }
}

function summarizePlates(design) {
  const plates = Array.isArray(design.plates) ? design.plates : []
  return plates.filter((plate) => finite(plate.priceCny, 0) > 0)
}

function plateSpec(plate) {
  const size = finite(plate.wMm, 0) > 0 ? finite(plate.wMm, 0) + '×' + finite(plate.lMm, 0) + '×' + finite(plate.thicknessMm, 0) + ' mm' : ''
  return [size, text(plate.materialName)].filter(Boolean).join(' · ')
}

const PUNCH_SHAPE_LABELS = {
  circle: '圆孔',
  rect: '矩形开口',
  slot: '长槽开口',
  'rounded-rect': '圆角矩形开口',
  polygon: '异形开口',
}

function punchShapeName(shape) {
  return PUNCH_SHAPE_LABELS[String(shape || '').toLowerCase()] || '异形开口'
}

function punchSpec(punch) {
  const kind = text(punch && punch.kind)
  const material = text(punch && punch.materialName)
  if (kind === 'profile') {
    const size = finite(punch.widthMm, 0) + ' × ' + finite(punch.heightMm, 0) + ' mm'
    const perimeter = finite(punch.perimeterMm, 0) > 0 ? '，轮廓周长 ' + round2(punch.perimeterMm) + ' mm' : ''
    return 'profile 异形冲头（' + punchShapeName(punch.shape) + '）· ' + size + perimeter + (material ? ' · ' + material : '')
  }
  if (finite(punch.diameterMm, 0) > 0) return 'Φ' + finite(punch.diameterMm, 0) + ' × ' + finite(punch.lengthMm, 0) + ' mm · ' + material
  return [finite(punch.lengthMm, 0) > 0 ? finite(punch.lengthMm, 0) + ' mm' : '', material].filter(Boolean).join(' · ')
}

function buildMaterialLines(design, warnings) {
  const lines = []
  const plates = summarizePlates(design)
  const memoPlates = (Array.isArray(design.plates) ? design.plates : []).filter((plate) => finite(plate.priceCny, 0) <= 0)
  for (const plate of plates) {
    lines.push({
      group: 'material',
      item: text(plate.name) || text(plate.id) || '板件',
      spec: plateSpec(plate),
      qty: Math.max(1, finite(plate.quantity, 1)),
      unit: text(plate.unit) || '件',
      unitPriceCny: round2(finite(plate.unitPriceCny, 0)),
      amountCny: round2(finite(plate.priceCny, 0)),
      note: text(plate.note),
    })
  }
  void memoPlates
  void warnings
  for (const punch of Array.isArray(design.punches) ? design.punches : []) {
    const quantity = Math.max(1, finite(punch.quantity, 1))
    const unitPrice = round2(finite(punch.unitPriceCny, finite(punch.priceCny, 0) / quantity))
    lines.push({
      group: 'material',
      item: text(punch.name) || '冲头',
      spec: punchSpec(punch),
      qty: quantity,
      unit: text(punch.unit) || '件',
      unitPriceCny: unitPrice,
      amountCny: round2(finite(punch.priceCny, unitPrice * quantity)),
      note: text(punch.note),
    })
  }
  return lines
}

function buildStandardPartLines(design) {
  const lines = []
  for (const part of Array.isArray(design.standardParts) ? design.standardParts : []) {
    const quantity = Math.max(0, finite(part.quantity, 0)) || 1
    const unitPrice = Math.max(0, finite(part.unitPriceCny, 0))
    lines.push({
      group: 'standard-parts',
      item: text(part.name) || text(part.category) || '标准件',
      spec: text(part.spec),
      qty: quantity,
      unit: text(part.unit) || '件',
      unitPriceCny: round2(unitPrice),
      amountCny: round2(quantity * unitPrice),
      note: [text(part.category), text(part.standard), text(part.note)].filter(Boolean).join(' · '),
    })
  }
  return lines
}

function buildRouteLines(process, warnings) {
  const groups = { design: [], machining: [], 'heat-treatment': [], tryout: [] }
  const route = process && Array.isArray(process.route) ? process.route : []
  if (route.length === 0) warnings.push('缺少工艺路线，设计/加工/热处理/试模费用按 0 计，报价不完整')
  for (const item of route) {
    const hours = round2(finite(item.hours, finite(item.setupHours, 0) + finite(item.runHours, 0)))
    if (hours <= 0) continue
    const stage = text(item.stage)
    const groupId = STAGE_GROUP[stage] || 'machining'
    const rate = round2(finite(item.rateCnyPerHour, 0))
    const note = [text(item.workshop), finite(item.days, 0) > 0 ? finite(item.days, 0) + ' 天' : '', text(item.equipment)].filter(Boolean).join(' · ')
    groups[groupId].push({
      group: groupId,
      item: text(item.name) || stage,
      spec: text(item.equipment),
      qty: hours,
      unit: '小时',
      unitPriceCny: rate,
      amountCny: round2(finite(item.amountCny, hours * rate)),
      note,
    })
  }
  return groups
}

function workingWeightKg(design) {
  const plates = Array.isArray(design.plates) ? design.plates : []
  const working = plates.filter((plate) => ['die-plate', 'stripper-plate', 'punch-holder', 'side-cutter', 'blank-holder', 'ejector-plate'].includes(text(plate.role)))
  let weight = working.reduce((sum, plate) => sum + finite(plate.weightKg, 0), 0)
  for (const punch of Array.isArray(design.punches) ? design.punches : []) {
    const explicitWeight = finite(punch.weightKg, 0)
    if (explicitWeight > 0) { weight += explicitWeight; continue }
    const diameter = finite(punch.diameterMm, 0)
    const length = finite(punch.lengthMm, 0)
    const quantity = Math.max(1, finite(punch.quantity, 1))
    if (diameter > 0) weight += Math.PI * diameter * diameter / 4 * length * 0.00000785 * quantity
    else weight += 0.3 * quantity
  }
  return round2(weight)
}

function buildHeatTreatmentLine({ design, process, rates, routeGroups }) {
  const weightKg = workingWeightKg(design)
  const pricePerKg = round2(hourRate(rates, 'heatTreatmentCnyPerKg'))
  const external = weightKg > 0 && pricePerKg > 0 ? round2(weightKg * pricePerKg) : 0
  if (external <= 0) return null
  return {
    group: 'heat-treatment',
    item: '外协热处理（淬火+回火）',
    spec: round1(weightKg) + ' kg × ' + pricePerKg + ' 元/kg',
    qty: round1(weightKg),
    unit: 'kg',
    unitPriceCny: pricePerKg,
    amountCny: external,
    note: '工作件（凹模板/卸料板/冲头等）按重量计价；装炉与校直工时另见工艺路线',
  }
}

function buildTrialMaterialLine({ design, options, warnings }) {
  const runs = clamp(Math.round(finite(options.tryoutRuns, 2)), 0, 10)
  if (runs <= 0) return null
  const material = design.material && typeof design.material === 'object' ? design.material : {}
  const pricePerKg = finite(material.priceCnyPerKg, 0)
  const partWeightG = finite(design.part && design.part.weightG, 0)
  if (pricePerKg <= 0 || partWeightG <= 0) {
    warnings.push('缺少板材单价或单件重量，试模材料费按 0 计')
    return null
  }
  const pieces = 200 * runs
  const kg = round2(pieces * partWeightG / 1000)
  const amount = round2(kg * pricePerKg)
  return {
    group: 'tryout',
    item: '试模材料',
    spec: text(material.displayName || material.name) + ' · ' + runs + ' 轮 × 200 件',
    qty: kg,
    unit: 'kg',
    unitPriceCny: round2(pricePerKg),
    amountCny: amount,
    note: '按每轮 200 件试模料估算，实际以试模记录为准',
  }
}

function sumGroup(lines, groupId) {
  return round2(lines.filter((line) => line.group === groupId).reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
}

function precisionOf(options) {
  const key = text(options && options.precision).toLowerCase()
  return PRECISION_LABELS[key] ? key : 'standard'
}

function buildEstimateSignals({ analysis, design, process, options, rates, routeLines, standardPartLines, warnings }) {
  const part = design.part && typeof design.part === 'object' ? design.part : {}
  const dieBase = design.dieBase && typeof design.dieBase === 'object' ? design.dieBase : {}
  const route = process && Array.isArray(process.route) ? process.route : []
  const precision = precisionOf(options)
  const quantity = finite(options.quantity, 0)
  const hasQuantity = options.quantity !== undefined && options.quantity !== null && options.quantity !== ''
  const standardParts = Array.isArray(design.standardParts) ? design.standardParts : []
  const materialClass = text(design.material && design.material.materialClass)
  const dieTypeId = text(design.dieType && design.dieType.id)
  const maxEdge = Math.max(finite(part.blankLengthMm, 0), finite(part.blankWidthMm, 0))
  return {
    regionKnown: rates.matched !== false,
    regionUnknown: rates.matched === false,
    quantityExplicit: hasQuantity,
    catalogDieBase: finite(dieBase.priceCny, 0) > 0 && text(dieBase.brand) !== '',
    catalogParts: standardParts.length > 0 && standardParts.filter((partItem) => partItem.matched !== false).length >= Math.max(1, Math.ceil(standardParts.length * 0.8)),
    precisionStandard: precision === 'standard',
    precisionMedium: precision === 'precision',
    precisionHigh: precision === 'high',
    machiningFast: text(options.machining) === 'fast',
    quantitySmall: quantity < 10000,
    quantityMid: quantity >= 10000 && quantity < 100000,
    quantityLarge: quantity >= 100000,
    progressiveMold: dieTypeId === 'progressive',
    thickSheet: finite(part.thicknessMm, 0) > 2,
    stainlessMaterial: materialClass === 'stainless' || materialClass === 'high-strength-steel',
    longLifeMold: text(design.dieLife && design.dieLife.id) === 'long' || finite(design.dieLife && design.dieLife.shots, 0) > 500000,
    largeDie: Math.max(finite(dieBase.wMm, 0), finite(dieBase.lMm, 0)) >= 400,
    tryoutMany: finite(options.tryoutRuns, 2) > 2,
    leadTimeTight: finite(process && process.leadTimeDays, 0) >= 25,
    missingRoute: route.length === 0,
    routeIncomplete: route.length > 0 && route.length < 9,
    completeRoute: route.length >= 9,
    missingStandardParts: standardPartLines.length === 0,
    missingBom: !(Array.isArray(design.plates) && design.plates.length > 0),
    dataGaps: warnings.length > 0,
    noCostWarnings: warnings.length === 0,
  }
}

function buildEstimateRange({ policy, signals, totalCny }) {
  const base = policy.base && typeof policy.base === 'object' ? policy.base : FALLBACK_QUOTE_ESTIMATE.base
  const limits = policy.limits && typeof policy.limits === 'object' ? policy.limits : FALLBACK_QUOTE_ESTIMATE.limits
  let lowPct = finite(base.lowPct, 8)
  let highPct = finite(base.highPct, 20)
  const factors = []
  for (const factor of Array.isArray(policy.factors) ? policy.factors : []) {
    if (!factor || !signals[text(factor.id)]) continue
    lowPct += finite(factor.lowPct, 0)
    highPct += finite(factor.highPct, 0)
    factors.push({ id: text(factor.id), label: text(factor.label) || text(factor.id), lowPct: finite(factor.lowPct, 0), highPct: finite(factor.highPct, 0), note: text(factor.note) })
  }
  lowPct = round1(clamp(lowPct, finite(limits.lowPctMin, 2), finite(limits.lowPctMax, 30)))
  highPct = round1(clamp(highPct, finite(limits.highPctMin, 6), finite(limits.highPctMax, 50)))
  const typicalCny = round2(finite(totalCny, 0))
  const lowCny = typicalCny > 0 ? round2(typicalCny * (1 - lowPct / 100)) : 0
  const highCny = typicalCny > 0 ? round2(typicalCny * (1 + highPct / 100)) : 0
  const thresholds = policy.confidenceThresholds && typeof policy.confidenceThresholds === 'object' ? policy.confidenceThresholds : FALLBACK_QUOTE_ESTIMATE.confidenceThresholds
  const highMin = finite(thresholds.highMin, 7)
  const mediumMin = finite(thresholds.mediumMin, 4)
  let score = 0
  const scored = []
  const confidenceFactors = policy.confidence && Array.isArray(policy.confidence.factors) ? policy.confidence.factors : []
  for (const entry of confidenceFactors) {
    if (!entry || !signals[text(entry.id)]) continue
    const weight = finite(entry.weight, 0)
    if (weight === 0) continue
    score += weight
    scored.push({ id: text(entry.id), weight })
  }
  const confidence = score >= highMin ? 'high' : (score >= mediumMin ? 'medium' : 'low')
  const labels = policy.confidenceLabels && typeof policy.confidenceLabels === 'object' ? policy.confidenceLabels : FALLBACK_QUOTE_ESTIMATE.confidenceLabels
  const confidenceLabel = text(labels[confidence]) || CONFIDENCE_LABELS[confidence]
  const lowLabels = factors.filter((factor) => factor.lowPct > 0).map((factor) => factor.label)
  const highLabels = factors.filter((factor) => factor.highPct > 0).map((factor) => factor.label)
  const basis = []
  if (typicalCny > 0) {
    basis.push('区间口径：含税总价；典型值 ' + typicalCny + ' 元 × (1 - ' + lowPct + '%) ~ (1 + ' + highPct + '%)')
    basis.push('低价情形 -' + lowPct + '%：' + (lowLabels.length ? lowLabels.join('、') : '未叠加有利条件，按基准带宽下限'))
    basis.push('高价情形 +' + highPct + '%：' + (highLabels.length ? highLabels.join('、') : '未叠加不利条件，按基准带宽上限'))
    basis.push('置信度 ' + confidenceLabel + '（评分 ' + score + '，阈值：高 ≥' + highMin + '、中 ≥' + mediumMin + '）')
  } else {
    basis.push('缺少有效总价，无法给出区间')
  }
  basis.push('区间由固定规则确定性推导，不是随机模拟，也不是厂商报价；实际价格以供应商按询价包核价为准')
  return {
    lowCny,
    typicalCny,
    highCny,
    confidence,
    confidenceLabel,
    confidenceScore: score,
    method: text(policy.method) || '规则区间',
    lowPct,
    highPct,
    basis,
    factors,
  }
}

function buildDrivers({ groups, lines, design, process, totalCny }) {
  const groupAmount = (id) => {
    const found = groups.find((group) => group.id === id)
    return found ? round2(found.amountCny) : 0
  }
  const drivers = []
  const push = (id, label, amount, note) => {
    const sharePct = totalCny > 0 ? round2(amount / totalCny * 100) : 0
    const impact = sharePct >= 25 ? 'high' : (sharePct >= 10 ? 'medium' : 'low')
    drivers.push({ id, label, impact, amountCny: round2(amount), sharePct, note: note || ('金额 ' + round2(amount) + ' 元，占 ' + sharePct + '%') })
  }
  push('material', '材料费', groupAmount('material'), '板件与冲头料费，受材料单价与板件重量影响')
  push('standard-parts', '标准件费', groupAmount('standard-parts'), '标准模架、导柱导套、弹簧、螺钉等外购件')
  push('machining', '加工费', groupAmount('machining'), '工序工时 × 地区费率，受精度、工位数与设备影响')
  push('design', '设计费', groupAmount('design'), 'DFM、结构设计与出图工时')
  push('heat-treatment', '热处理费', groupAmount('heat-treatment'), '工作件按重量计价的外协淬火回火')
  push('tryout', '试模费', groupAmount('tryout'), '试模上机工时与试模材料')
  push('overhead', '管理费与风险金', groupAmount('overhead'), '按直接成本百分比计取的管理费与风险预留')
  push('profit', '利润', groupAmount('profit'), '按成本 + 管理费计提')
  push('tax', '税金', groupAmount('tax'), '按含税前金额计提的增值税')
  void lines
  void design
  void process
  return drivers.sort((a, b) => b.amountCny - a.amountCny)
}

function buildSensitivity({ directParts, rates, tier, baseQuantity, basePrecision, dieTypeId, materialClass }) {
  const directOf = (overrides) => {
    const parts = { ...directParts, ...overrides }
    return round2(DIRECT_GROUP_IDS.reduce((sum, id) => sum + finite(parts[id], 0), 0))
  }
  const totalOf = (overrides, tierOverride) => {
    const direct = directOf(overrides)
    return markups(direct, rates, tierOverride || tier).total
  }
  const baseTotal = totalOf({})
  const entries = []
  const pushEntry = (id, label, totalCny, note) => {
    const deltaPct = baseTotal > 0 ? round1((totalCny - baseTotal) / baseTotal * 100) : 0
    entries.push({ id, label, deltaPct, totalCny: round2(totalCny), note })
  }
  pushEntry('quantity', '订单量 ×2', totalOf({
    material: round2(directParts.material * 1.05),
    machining: round2(directParts.machining * 1.03),
    'standard-parts': round2(directParts['standard-parts'] * 1.02),
  }, { ...tier, profitDelta: finite(tier.profitDelta, 0) }), '订单翻倍按提高寿命档与备件估算模具费小幅上浮，单件摊销明显下降；需按实际寿命档复核')
  pushEntry('precision', '精度提升到精密级', totalOf({
    design: round2(directParts.design * 1.12),
    machining: round2(directParts.machining * 1.15),
    material: round2(directParts.material * 1.03),
    'heat-treatment': round2(directParts['heat-treatment'] * 1.05),
    tryout: round2(directParts.tryout * 1.08),
  }), '精密级需精加工、慢走丝与三次元检测，工时与刃口材料同步上浮')
  pushEntry('expedite', '交期加急（machining=fast）', totalOf({
    design: round2(directParts.design * 1.08),
    machining: round2(directParts.machining * 1.12),
    tryout: round2(directParts.tryout * 1.15),
  }), '加急压缩工时但需加班或外协，综合成本上浮；交期压缩幅度受设备与外包档期限制')
  const progressiveFactor = dieTypeId === 'progressive' ? 1 : (dieTypeId === 'single' ? 1.55 : 1.38)
  if (dieTypeId === 'draw-die') {
    pushEntry('dieType', '模具类型：拉深模（成形路线）', baseTotal, '当前为落料+拉深+修边/冲孔两工位成形模；改连续拉深/多工序需按工艺重新评估，未做改型报价对比')
  } else {
    pushEntry('dieType', dieTypeId === 'progressive' ? '模具类型：已是连续模' : '模具类型：单工序/复合→连续模', dieTypeId === 'progressive' ? baseTotal : totalOf({
      design: round2(directParts.design * 1.2),
      material: round2(directParts.material * 1.25),
      'standard-parts': round2(directParts['standard-parts'] * 1.35),
      machining: round2(directParts.machining * 1.45),
    }), dieTypeId === 'progressive' ? '当前方案已是连续模，改型收益有限；可作为报价对比基线' : '连续模工位与模架更大、标准件更多，模具费按 +' + round1((progressiveFactor - 1) * 100) + '% 量级估算；单件成本需另行核算')
  }
  const hardMaterial = materialClass === 'stainless' || materialClass === 'high-strength-steel'
  pushEntry('material', hardMaterial ? '材料：已是不锈钢/高强钢' : '材料升级到不锈钢', hardMaterial ? baseTotal : totalOf({
    material: round2(directParts.material * 1.08),
    machining: round2(directParts.machining * 1.1),
    'heat-treatment': round2(directParts['heat-treatment'] * 1.12),
  }), hardMaterial ? '当前已按不锈钢/高强钢估算' : '不锈钢/高强钢刃口磨损快、回弹大，模具钢与加工要求提高')
  void baseQuantity
  void basePrecision
  return entries
}

function buildCostAssumptions({ design, process, options, rates, precision, estimateRange, memoPlateDetected, warnings }) {
  const list = []
  const part = design.part && typeof design.part === 'object' ? design.part : {}
  const dieBase = design.dieBase && typeof design.dieBase === 'object' ? design.dieBase : {}
  list.push('价格口径：人民币含税价，税率 ' + finite(rates.taxPct, 0) + '%；管理费 ' + finite(rates.overheadPct, 0) + '%、风险金 ' + finite(rates.riskPct, 0) + '%、利润 ' + finite(rates.profitPct, 0) + '% 按直接成本计取')
  list.push('区域费率：' + text(rates.name || rates.id || options.region) + '；工时按 8 小时/班折算，报价按订单量 ' + options.quantity + ' 件批量档调整利润与风险金')
  list.push('BOM 口径：板件与冲头按料费估算，标准件（含标准模架）按目录参考价；精加工、装配、热处理与试模工时在对应费用组单列，不重复计价')
  if (text(part.processType) === 'deep-draw') {
    list.push('成形模（拉深）：设计含落料/拉深/修边/冲孔两工位，拉深力/压边力/压力机均为解析式估算；未做拉深仿真、回弹补偿与成形极限校核，成形件非均匀壁厚风险见 design.assumptions 与 report 风险章节')
  }
  const profilePunches = (Array.isArray(design.punches) ? design.punches : []).filter((punch) => text(punch.kind) === 'profile')
  if (profilePunches.length > 0) list.push('材料费含 ' + profilePunches.length + ' 项 profile 异形冲头（矩形/长槽/异形开口，按轮廓周长与面积计价），与 BOM 冲头分组一致；异形凹模镶块加工工时在加工费中')
  if (memoPlateDetected) list.push('上/下模座随标准模架成套采购，BOM 中以 0 元结构行记录，费用已计入标准件「标准模架」行')
  list.push('精度等级 ' + (PRECISION_LABELS[precision] || precision) + '；高精度需三次元检测、慢走丝与恒温条件，价差已在区间中体现')
  list.push('试模材料按每轮 200 件、单件重量 ' + finite(part.weightG, 0) + ' g 估算；实际试模用料以试模记录为准')
  list.push('估算区间 -' + estimateRange.lowPct + '%% / +' + estimateRange.highPct + '%%（典型值 ' + estimateRange.typicalCny + ' 元，置信度 ' + estimateRange.confidenceLabel + '）由固定规则确定性推导，不是厂商报价')
  list.push('敏感性为单因素估算：其余条件不变时仅按系数缩放，用于判断价格弹性，不作为报价依据')
  list.push('未计入：模具运输与包装（超重件另计）、客户图纸变更、试模差旅、产品后处理与量产调试、模具保险与税费以外的杂费')
  list.push('模具设计寿命 ' + text(design.dieLife && design.dieLife.label, '标准寿命') + '；超出寿命后的修模、备件与保养费用另计')
  list.push('报价单号由产品分析、设计与选项内容哈希派生，同一输入可复现；换数量/地区/精度会用 hardware_quote 重新核价')
  if (process && finite(process.leadTimeDays, 0) > 0) list.push('交期 ' + process.leadTimeDays + ' 个工作日为排产估算，不含客户确认、节假日与模具运输时间')
  if (warnings.length) list.push('存在 ' + warnings.length + ' 条报价警告，按警告内容补齐数据后报价可能变化')
  return list
}

function buildRfq({ analysis, design, process, options, rates, lines, groups, estimateRange }) {
  const part = design.part && typeof design.part === 'object' ? design.part : {}
  const dieBase = design.dieBase && typeof design.dieBase === 'object' ? design.dieBase : {}
  const dieType = design.dieType && typeof design.dieType === 'object' ? design.dieType : {}
  const press = design.press && typeof design.press === 'object' ? design.press : {}
  const force = design.force && typeof design.force === 'object' ? design.force : {}
  const clearance = design.clearance && typeof design.clearance === 'object' ? design.clearance : {}
  const productName = text(part.name) || text(analysis && analysis.product && analysis.product.name) || '板件'
  const linesOut = []
  const push = (line) => linesOut.push(line)
  push('# 五金冲压模具询价包（RFQ）')
  push('')
  push('> 询价包由五金模具工程插件按参数化规则生成，价格与交期为估算，供供应商核价参考；正式合同以双方确认的图纸、BOM 与报价单为准。')
  push('')
  push('## 1. 项目与产品')
  push('')
  push('- 项目/零件：' + productName)
  push('- 材料：' + text(design.material && design.material.displayName, text(part.materialId)) + '，板厚 ' + finite(part.thicknessMm, 0) + ' mm')
  push('- 展开尺寸：' + finite(part.blankLengthMm, 0) + ' × ' + finite(part.blankWidthMm, 0) + ' mm，展开面积 ' + finite(part.flatAreaMm2, 0) + ' mm²，单件重量 ' + finite(part.weightG, 0) + ' g')
  push('- 孔数：' + finite(part.holeCount, 0) + '，折弯数：' + finite(part.bendCount, 0) + (analysis && analysis.source && analysis.source.file ? '；来源图纸：' + text(analysis.source.file) : ''))
  push('- 订单量：' + options.quantity + ' 件；模具类型：' + text(dieType.name) + '（' + finite(dieType.stationCount, 1) + ' 工位）')
  push('')
  push('## 2. 工艺与技术要求')
  push('')
  push('- 冲裁单边间隙：' + finite(clearance.punchingMm, 0) + ' mm（材料系数 ' + finite(clearance.factorPct, 0) + '%）；折弯间隙 ' + finite(clearance.bendingMm, 0) + ' mm')
  push('- 冲裁力 ' + finite(force.shearingKn, 0) + ' kN、卸料力 ' + finite(force.strippingKn, 0) + ' kN、折弯力 ' + finite(force.bendingKn, 0) + ' kN；总力 ' + finite(force.totalKn, 0) + ' kN × 安全系数 ' + finite(force.safetyFactor, 1.3))
  push('- 压力机：' + finite(press.tonnageT, 0) + ' T（' + text(press.model) + '），台面 ' + finite(press.tableWMm, 0) + ' × ' + finite(press.tableLMm, 0) + ' mm，闭合高度 ' + finite(press.closingHeightMm, 0) + ' mm；供应商需复核装模高度与垫板')
  push('- 模架：' + text(dieBase.brand) + ' ' + text(dieBase.code) + '（' + finite(dieBase.wMm, 0) + ' × ' + finite(dieBase.lMm, 0) + ' mm，导柱 Φ' + finite(dieBase.guidePostDiaMm, 0) + ' × ' + finite(dieBase.guidePostCount, 0) + '）；替代模架需报差异')
  push('- 精度：' + text(design.precision && design.precision.label) + '，尺寸公差带 ' + text(design.precision && design.precision.toleranceBand) + '；模具寿命 ' + text(design.dieLife && design.dieLife.label))
  push('- 试模：' + clamp(Math.round(finite(options.tryoutRuns, 2)), 0, 10) + ' 轮，供应商需提供试模报告与首件检测记录')
  if (process && Array.isArray(process.milestones) && process.milestones.length) push('- 里程碑：' + process.milestones.map((item) => text(item.name) + '（D' + finite(item.day, 0) + '）').join('；'))
  push('')
  push('## 3. 报价范围')
  push('')
  push('- 包含：模具设计、模架与标准件、板件与冲头料费、加工与装配工时、热处理、试模 ' + clamp(Math.round(finite(options.tryoutRuns, 2)), 0, 10) + ' 轮、装箱与出厂检验')
  push('- 不包含：模具运输、客户图纸变更、超出约定轮次的试模与修模、量产调试与产品后处理、模具保险')
  push('- 报价口径：人民币含税价；付款 ' + (rates && rates.terms && rates.terms.payment ? text(rates.terms.payment) : '预付 50%、试模合格后 40%、验收后 10%') + '；有效期 ' + finite(rates && rates.terms && rates.terms.validityDays, 30) + ' 天')
  push('- 交期：' + finite(process && process.leadTimeDays, 0) + ' 个工作日（不含客户确认与运输），以合同排产为准')
  push('')
  push('## 4. BOM 摘要')
  push('')
  push('| 分组 | 项目 | 规格 | 数量 | 单位 | 参考单价（元） | 参考金额（元） |')
  push('| --- | --- | --- | --- | --- | --- | --- |')
  for (const line of lines) {
    push('| ' + [groupName(line.group), line.item, line.spec, line.qty, line.unit, line.unitPriceCny, line.amountCny].map((cell) => String(cell === undefined || cell === null ? '' : cell).replace(/\|/g, '\\|')).join(' | ') + ' |')
  }
  push('')
  push('## 5. 报价汇总（供供应商逐项填写）')
  push('')
  push('| 费用组 | 参考金额（元） | 供应商报价（元） | 备注 |')
  push('| --- | --- | --- | --- |')
  for (const group of groups) push('| ' + group.name + ' | ' + group.amountCny + ' |  |  |')
  push('| 含税总价 | ' + estimateRange.typicalCny + ' |  | 参考区间 ' + estimateRange.lowCny + ' – ' + estimateRange.highCny + ' 元 |')
  push('')
  push('## 6. 供应商需回复')
  push('')
  push('1. 按上表逐项报价，并注明材料牌号、标准件品牌与热处理外协厂')
  push('2. 明确模具寿命承诺、易损件清单与备件价格')
  push('3. 明确交期、试模轮次与验收标准（首件检测报告、模具尺寸报告）')
  push('4. 说明报价有效期、付款条件与质保期')
  push('')
  push('> 本询价包为参考估算，不构成采购承诺；供应商报价与图纸确认后，以签订合同为准。')
  return {
    schema: RFQ_SCHEMA,
    title: productName + ' 五金冲压模具询价包',
    markdown: linesOut.join('\n'),
  }
}

function groupName(groupId) {
  const found = GROUP_DEFS.find((group) => group.id === groupId)
  return found ? found.name : groupId
}

function emptyCost({ quoteNo, region, regionName, warnings }) {
  return {
    schema: SCHEMA,
    currency: CURRENCY,
    region,
    regionName,
    lines: [],
    groups: GROUP_DEFS.map((group) => ({ id: group.id, name: group.name, amountCny: 0, pct: 0 })),
    materialCny: 0,
    standardPartsCny: 0,
    machiningCny: 0,
    heatTreatmentCny: 0,
    tryoutCny: 0,
    designCny: 0,
    managementCny: 0,
    riskReserveCny: 0,
    profitCny: 0,
    taxCny: 0,
    totalCny: 0,
    exTaxCny: 0,
    perPartCny: 0,
    quoteNo,
    terms: { payment: '', leadTimeDays: 0, validityDays: 0, note: '' },
    sensitivity: [],
    notes: warnings.slice(),
    estimateRange: { lowCny: 0, highCny: 0, confidence: 'low', method: '规则区间' },
    drivers: [],
    assumptions: [],
    rfq: { schema: RFQ_SCHEMA, title: '', markdown: '' },
  }
}

export function buildCost({ analysis, design, process, options, catalog } = {}) {
  const api = resolveCatalog(catalog)
  const warnings = []
  const risks = []
  const rawOptions = options && typeof options === 'object' ? options : {}
  const resolved = resolveRates(api, rawOptions, warnings)
  const rates = resolved.rates
  const tier = quantityTier(rawOptions.quantity)
  const quoteNo = deriveQuoteNo({ analysis, design, options: rawOptions })
  if (api.fallback) warnings.push('费率与区间规则目录不可用，已按内置参考规则估算')
  if (!design || typeof design !== 'object' || !design.part) {
    warnings.push('缺少模具设计数据，无法生成有效报价')
    return { cost: emptyCost({ quoteNo, region: text(rates.id) || 'other', regionName: text(rates.name) || '其他地区', warnings }), risks, warnings }
  }

  const routeGroups = buildRouteLines(process, warnings)
  const materialLines = buildMaterialLines(design, warnings)
  const standardPartLines = buildStandardPartLines(design)
  const heatExternal = buildHeatTreatmentLine({ design, process, rates, routeGroups })
  const trialMaterial = buildTrialMaterialLine({ design, options: rawOptions, warnings })
  const lines = [
    ...routeGroups.design,
    ...materialLines,
    ...standardPartLines,
    ...routeGroups.machining,
    ...routeGroups['heat-treatment'],
    ...(heatExternal ? [heatExternal] : []),
    ...routeGroups.tryout,
    ...(trialMaterial ? [trialMaterial] : []),
  ]
  lines.forEach((line, index) => {
    line.no = index + 1
    const groupDef = GROUP_DEFS.find((group) => group.name === line.group)
    line.groupId = groupDef ? groupDef.id : line.group
    line.groupName = groupName(line.groupId)
    line.group = line.groupName
    line.name = text(line.item)
    line.id = String(line.groupId) + '-' + (index + 1)
  })

  const groupAmounts = {}
  for (const group of GROUP_DEFS) groupAmounts[group.id] = sumGroup(lines.filter((line) => line.groupId === group.id), '')
  const recompute = (groupId) => round2(lines.filter((line) => line.groupId === groupId).reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
  for (const group of GROUP_DEFS) groupAmounts[group.id] = recompute(group.id)
  const directCostCny = round2(DIRECT_GROUP_IDS.reduce((sum, id) => sum + groupAmounts[id], 0))
  const detailSum = round2(lines.reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
  if (Math.abs(detailSum - directCostCny) > 0.01) warnings.push('明细求和 ' + detailSum + ' 元与直接成本 ' + directCostCny + ' 元不一致，请检查费用组映射')
  const bomTotalCny = round2(groupAmounts.material + groupAmounts['standard-parts'])
  if (Math.abs(bomTotalCny - finite(design.bomTotalCny, 0)) > 0.01) warnings.push('BOM 合计 ' + round2(finite(design.bomTotalCny, 0)) + ' 元与报价材料+标准件 ' + bomTotalCny + ' 元不一致，请检查 design.plates/punches/standardParts 计价')

  const markup = markups(directCostCny, rates, tier)
  groupAmounts.overhead = markup.overhead
  groupAmounts.profit = markup.profit
  groupAmounts.tax = markup.tax
  const totalCny = markup.total
  const groups = GROUP_DEFS.map((group) => {
    const amountCny = round2(groupAmounts[group.id] || 0)
    return { id: group.id, name: group.name, amountCny, pct: totalCny > 0 ? round2(amountCny / totalCny * 100) : 0 }
  })
  const groupSum = round2(groups.reduce((sum, group) => sum + group.amountCny, 0))
  if (Math.abs(groupSum - totalCny) > 0.01) warnings.push('分组求和 ' + groupSum + ' 元与总价 ' + totalCny + ' 元不一致，请检查报价公式')
  const quantity = Math.max(1, Math.round(finite(rawOptions.quantity, 1)))
  const perPartCny = round2(totalCny / quantity)

  const directParts = {}
  for (const id of DIRECT_GROUP_IDS) directParts[id] = groupAmounts[id]
  const sensitivity = buildSensitivity({
    directParts,
    rates,
    tier,
    baseQuantity: quantity,
    basePrecision: precisionOf(rawOptions),
    dieTypeId: text(design.dieType && design.dieType.id),
    materialClass: text(design.material && design.material.materialClass),
  })
  if (sensitivity.length < 4) warnings.push('敏感性分析少于 4 项，报价弹性参考意义有限')

  const signals = buildEstimateSignals({ analysis, design, process, options: rawOptions, rates, routeLines: routeGroups, standardPartLines, warnings })
  const estimateRange = buildEstimateRange({ policy: resolved.quoteEstimate, signals, totalCny })
  const drivers = buildDrivers({ groups, lines, design, process, totalCny })
  const memoPlateDetected = (Array.isArray(design.plates) ? design.plates : []).some((plate) => finite(plate.priceCny, 0) <= 0)
  const assumptions = buildCostAssumptions({ design, process, options: rawOptions, rates, precision: precisionOf(rawOptions), estimateRange, memoPlateDetected, warnings })
  const terms = {
    payment: text(resolved.terms && resolved.terms.payment) || '预付 50%，T1 试模合格后付 40%，验收交付后付 10%',
    leadTimeDays: finite(process && process.leadTimeDays, 0),
    validityDays: Math.round(finite(resolved.terms && resolved.terms.validityDays, 30)),
    note: text(resolved.terms && resolved.terms.note) || '报价有效期内含一次免费试模；超出试模轮次与设计变更另计',
  }
  const rfq = buildRfq({ analysis, design, process, options: rawOptions, rates: { ...rates, terms: resolved.terms }, lines, groups, estimateRange })

  const cost = {
    schema: SCHEMA,
    currency: CURRENCY,
    region: text(rates.id) || 'other',
    regionName: text(rates.name) || '其他地区',
    lines,
    groups,
    materialCny: groupAmounts.material,
    standardPartsCny: groupAmounts['standard-parts'],
    machiningCny: groupAmounts.machining,
    heatTreatmentCny: groupAmounts['heat-treatment'],
    tryoutCny: groupAmounts.tryout,
    designCny: groupAmounts.design,
    managementCny: markup.management,
    riskReserveCny: markup.riskReserve,
    profitCny: markup.profit,
    taxCny: markup.tax,
    totalCny,
    exTaxCny: markup.exTax,
    perPartCny,
    directCostCny,
    bomTotalCny,
    quantity,
    quoteNo,
    terms,
    sensitivity,
    notes: [
      '价格为参考估算，不构成报价；含增值税 ' + finite(rates.taxPct, 0) + '%，报价单号 ' + quoteNo,
      '口径：直接成本（设计/材料/标准件/加工/热处理/试模）+ 管理费与风险金 + 利润 + 税金 = 含税总价；管理费与风险金合计 ' + markup.overhead + ' 元（管理费 ' + markup.management + ' + 风险金 ' + markup.riskReserve + '）',
      '费率区域：' + text(rates.name) + '（管理费 ' + finite(rates.overheadPct, 0) + '%、风险金 ' + finite(markup.rates.riskPct, 0) + '%、利润 ' + finite(markup.rates.profitPct, 0) + '%、税率 ' + finite(rates.taxPct, 0) + '%）',
      '批量档：' + tier.label + '，利润与风险金已按批量档调整；hardware_quote 换数量/地区/精度会重算',
      'BOM 口径与 design.bomTotalCny 一致：材料费（板件+冲头料费）' + groupAmounts.material + ' 元 + 标准件费 ' + groupAmounts['standard-parts'] + ' 元 = BOM 合计 ' + bomTotalCny + ' 元；模架为成套外购件',
      '热处理费 = 外协按重量计费 + 装炉/校直工时；试模费 = 试模上机工时 + 试模材料',
      '单件摊销 ' + perPartCny + ' 元 = 含税总价 / ' + quantity + ' 件，仅用于比价，不含材料与冲压生产成本',
      '敏感性为单因素估算，用于判断价格弹性，不作为报价依据',
      '估算区间 ' + estimateRange.lowCny + ' – ' + estimateRange.highCny + ' 元（典型值 ' + estimateRange.typicalCny + '，置信度 ' + estimateRange.confidenceLabel + '）由固定规则确定性推导，不是厂商报价',
      '供应商询价包（BOM 摘要、技术要求、交期与报价填写表）在 cost.rfq，可导出 rfq.md 发送供应商',
    ],
    estimateRange,
    drivers,
    assumptions,
    rfq,
  }

  if (rates.matched === false) risks.push({ severity: 'medium', code: 'region-unknown', title: '地区费率未匹配', detail: '地区 ' + text(rates.requestedRegion || rawOptions.region) + ' 不在费率目录，已按 ' + text(rates.name) + ' 费率估算', suggestion: '补充地区费率或按供应商所在地重新核价' })
  if (groupAmounts.material + groupAmounts['standard-parts'] <= 0) risks.push({ severity: 'high', code: 'bom-empty', title: 'BOM 金额为空', detail: '材料与标准件费为 0，报价不完整', suggestion: '检查设计 BOM 与标准件目录后再报价' })
  if (finite(process && process.leadTimeDays, 0) >= 25) risks.push({ severity: 'medium', code: 'lead-time', title: '交期偏紧', detail: '排产交期 ' + finite(process.leadTimeDays, 0) + ' 个工作日', suggestion: '锁定模架与热处理外协档期，拆分试模与交付节点' })
  return { cost, risks, warnings: uniqueWarnings(warnings) }
}

export function buildQuote(input = {}) {
  return buildCost(input)
}
