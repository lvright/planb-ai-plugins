/**
 * 模具报价：先把直接成本拆成可核对的明细行，再叠加管理费、风险金、利润与税，
 * 最后核对「明细求和 = 直接成本」「分组求和 = 总价」，误差超过 0.01 元就写进 warnings。
 *
 * 在明细之外给出「规则区间」「置信度」「成本驱动项」「估算假设」与「供应商询价包」：
 * 区间因子与置信度权重放在 data/rates.json 的 quoteEstimate，按输入条件确定性叠加，
 * 不使用随机数与当前时间，因此同一份输入必然得到同一区间与同一个报价单号，便于复现与对账。
 * 区间只表示同类模具厂可能报价的范围，不构成厂商报价。
 */
import crypto from 'node:crypto'
import * as defaultCatalog from './catalog.js'

const SCHEMA = 'planb-mold/cost/v1'
const CURRENCY = 'CNY'
const GROUP_DEFS = [
  { id: 'material', name: '材料费' },
  { id: 'standard-parts', name: '标准件费' },
  { id: 'machining', name: '加工与装配费' },
  { id: 'design', name: '设计费' },
  { id: 'trial', name: '试模费' },
  { id: 'surface', name: '表面处理费' },
  { id: 'overhead', name: '管理费与风险金' },
  { id: 'profit', name: '利润' },
  { id: 'tax', name: '税金' }
]
const DIRECT_GROUP_IDS = ['material', 'standard-parts', 'machining', 'design', 'trial', 'surface']
const STAGE_GROUPS = {
  设计: 'design',
  备料: 'machining',
  加工: 'machining',
  热处理: 'machining',
  装配: 'machining',
  表面: 'surface',
  试模: 'trial',
  验收: 'trial'
}
const PRECISION_EXTRA = { standard: 0, precision: 0.12, high: 0.3 }
const PRECISION_LABELS = { standard: '普通级', precision: '精密级', high: '高精度' }
const CONFIDENCE_LABELS = { low: '低', medium: '中', high: '高' }
const GATE_LABELS = { side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round2(value) {
  return Math.round(finite(value) * 100) / 100
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function resolveCatalog(catalog) {
  return catalog && typeof catalog.getRates === 'function' ? catalog : defaultCatalog
}

function stableStringify(value) {
  if (value === undefined) return 'null'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map((item) => stableStringify(item)).join(',') + ']'
  const keys = Object.keys(value).sort()
  return '{' + keys.map((key) => JSON.stringify(key) + ':' + stableStringify(value[key])).join(',') + '}'
}

/** 报价单号：输入内容 sha1 前 8 位，大小写固定，保证同一输入可复现。 */
function deriveQuoteNo({ analysis, design, options }) {
  const payload = stableStringify({
    product: analysis && analysis.product ? analysis.product : null,
    design: design || null,
    options: options || null
  })
  return crypto.createHash('sha1').update(payload, 'utf8').digest('hex').slice(0, 8).toUpperCase()
}

/** 批量档调整：小批量利润与风险上浮、大批量让利，用于 mold_quote 按数量重算。 */
function quantityTier(quantity) {
  const value = Number(quantity)
  if (!Number.isFinite(value) || value <= 0) return { id: 'default', label: '默认批量', profitDelta: 0, riskDelta: 0 }
  if (value < 10000) return { id: 'small', label: '小批量（<1 万件）', profitDelta: 2, riskDelta: 1 }
  if (value < 100000) return { id: 'normal', label: '常规批量（1–10 万件）', profitDelta: 0, riskDelta: 0 }
  if (value < 300000) return { id: 'medium', label: '中大批量（10–30 万件）', profitDelta: -1.5, riskDelta: 0 }
  return { id: 'large', label: '大批量（≥30 万件）', profitDelta: -3, riskDelta: -0.5 }
}

function markupRates(rates, quantity) {
  const tier = quantityTier(quantity)
  return {
    ...rates,
    profitPct: Math.max(0, finite(rates.profitPct, 0) + tier.profitDelta),
    riskPct: Math.max(0, finite(rates.riskPct, 0) + tier.riskDelta),
    quantityTier: tier
  }
}

function markups(direct, rates) {
  const overheadPct = finite(rates.overheadPct, 0)
  const profitPct = finite(rates.profitPct, 0)
  const taxPct = finite(rates.taxPct, 0)
  const riskPct = finite(rates.riskPct, 0)
  const management = round2(direct * overheadPct / 100)
  const riskReserve = round2(direct * riskPct / 100)
  const overhead = round2(management + riskReserve)
  const profit = round2((direct + overhead) * profitPct / 100)
  const tax = round2((direct + overhead + profit) * taxPct / 100)
  const total = round2(direct + overhead + profit + tax)
  return {
    management,
    riskReserve,
    overhead,
    profit,
    tax,
    total,
    exTax: round2(total - tax),
    rates: { overheadPct, profitPct, taxPct, riskPct }
  }
}

function insertBlankWeight(insert) {
  const weight = finite(insert && insert.blankWeightKg, 0)
  if (weight > 0) return weight
  const size = insert?.blankSize || insert?.size || {}
  const volumeCm3 = Math.max(0, finite(size.xMm, 0)) * Math.max(0, finite(size.yMm, 0)) * Math.max(0, finite(size.zMm, 0)) / 1000
  return round2(volumeCm3 * 7.85 / 1000)
}

function insertFallbackPrice(insert, api) {
  const steel = api.getSteel(insert && insert.materialId)
  const weight = insertBlankWeight(insert)
  let price = weight * finite(steel.priceCnyPerKg, 0)
  const heat = (insert && insert.heatTreatment) || steel.heatTreatment
  if (heat && finite(heat.priceCnyPerKg, 0) > 0) price += weight * finite(heat.priceCnyPerKg, 0) * 1.1
  return round2(Math.max(0, price))
}

function resolveMoldBase({ design, api, warnings }) {
  const moldBase = design && design.moldBase ? design.moldBase : {}
  const price = finite(moldBase.priceCny, 0)
  const name = [text(moldBase.seriesName), text(moldBase.code)].filter(Boolean).join(' ')
  const spec = [finite(moldBase.wMm, 0) > 0 ? finite(moldBase.wMm, 0) + '×' + finite(moldBase.lMm, 0) + '×' + finite(moldBase.heightMm, 0) + ' mm' : '', text(moldBase.material)].filter(Boolean).join(' · ')
  if (price > 0) {
    return { price: round2(price), item: '标准模架', spec, note: (name ? name + ' · ' : '') + '按设计选定模架，含导柱导套成套件' }
  }
  const plateStack = moldBase.plateStack || {}
  const footprintX = finite(design && design.cavity && design.cavity.footprintXMm, 0) + 2 * defaultCatalog.MOLD_BASE_EDGE_MARGIN_MM
  const footprintY = finite(design && design.cavity && design.cavity.footprintYMm, 0) + 2 * defaultCatalog.MOLD_BASE_EDGE_MARGIN_MM
  const selection = api.selectMoldBase({
    footprintXMm: footprintX,
    footprintYMm: footprintY,
    requiredAMm: finite(plateStack.cavityPlateMm, 0),
    requiredBMm: finite(plateStack.corePlateMm, 0),
    seriesId: moldBase.seriesId
  })
  const entry = selection.entry
  if (!entry) {
    warnings.push('无法从目录选到模架，模架费按 0 计，请复核设计')
    return { price: 0, item: '标准模架', spec, note: '模架信息缺失' }
  }
  let priceCny = finite(entry.priceCny, 0)
  const extraA = Math.max(0, finite(plateStack.cavityPlateMm, 0) - finite(entry.plates.cavityPlateMm, 0))
  const extraB = Math.max(0, finite(plateStack.corePlateMm, 0) - finite(entry.plates.corePlateMm, 0))
  if (extraA > 0 || extraB > 0) {
    const ratio = Math.max(extraA / Math.max(1, entry.plates.cavityPlateMm), extraB / Math.max(1, entry.plates.corePlateMm))
    priceCny = round2(priceCny * (1 + 0.4 * ratio))
    warnings.push('设计 A/B 板厚超出标准模架，模架费已按加厚幅度上浮，需供应商核价')
  }
  for (const message of selection.warnings || []) warnings.push(message)
  return {
    price: round2(priceCny),
    item: '标准模架',
    spec: entry.code + ' · ' + entry.wMm + '×' + entry.lMm + '×' + entry.heightMm + ' mm · ' + text(entry.material || moldBase.material),
    note: (text(entry.seriesName) ? entry.seriesName + ' · ' : '') + '设计未填模架价格，按目录价估算'
  }
}

function buildMaterialLines({ design, api, warnings }) {
  const lines = []
  const moldBase = resolveMoldBase({ design, api, warnings })
  lines.push({
    group: 'material',
    item: moldBase.item,
    spec: moldBase.spec,
    qty: 1,
    unit: '套',
    unitPriceCny: moldBase.price,
    amountCny: moldBase.price,
    note: moldBase.note
  })
  const inserts = design && Array.isArray(design.inserts) ? design.inserts : []
  for (const insert of inserts) {
    const declared = finite(insert && insert.priceCny, 0)
    let price = declared
    let note = insert?.heatTreatment ? '钢料 + 热处理整体参考价' : '钢料参考价'
    if (insert?.blankSize) {
      note += '，按法兰外廓备料 ' + insert.blankWeightKg + ' kg'
      if (insert.projectionMm > 0) note += '，基体厚 ' + insert.baseThicknessMm + ' mm，凸高 ' + insert.projectionMm + ' mm'
    }
    if (declared <= 0) {
      price = insertFallbackPrice(insert, api)
      note = '设计未填价格，按钢料重量 × 单价 + 热处理费估算'
      if (insert?.blankSize) {
        note += '，按法兰外廓备料 ' + insert.blankWeightKg + ' kg'
        if (insert.projectionMm > 0) note += '，基体厚 ' + insert.baseThicknessMm + ' mm，凸高 ' + insert.projectionMm + ' mm'
      }
      warnings.push('镶件「' + text(insert && insert.name) + '」缺少价格，已按重量估算')
    }
    const size = insert?.blankSize || insert?.size || {}
    const spec = [finite(size.xMm, 0) + '×' + finite(size.yMm, 0) + '×' + finite(size.zMm, 0) + ' mm', text(insert && insert.materialName)].filter(Boolean).join(' · ')
    lines.push({
      group: 'material',
      item: text(insert && insert.name) || '镶件',
      spec,
      qty: 1,
      unit: '件',
      unitPriceCny: round2(price),
      amountCny: round2(price),
      note
    })
  }
  return lines
}

function buildStandardPartLines({ design, api, warnings }) {
  const lines = []
  const parts = design && Array.isArray(design.standardParts) ? design.standardParts : []
  for (const part of parts) {
    const qty = Math.max(0, finite(part && part.qty, 0)) || 1
    const unitPrice = Math.max(0, finite(part && part.unitPriceCny, 0))
    const note = [text(part && part.category), text(part && part.standard), text(part && part.material)].filter(Boolean).join(' · ')
    lines.push({
      group: 'standard-parts',
      item: text(part && part.name) || text(part && part.category) || '标准件',
      spec: text(part && part.spec),
      qty,
      unit: text(part && part.unit) || '件',
      unitPriceCny: round2(unitPrice),
      amountCny: round2(qty * unitPrice),
      note
    })
  }
  if (!parts.length) {
    warnings.push('设计未提供标准件明细，标准件费按冷却、顶出与浇注明细估算，可能与采购清单不一致')
    const cooling = design && design.cooling && Array.isArray(design.cooling.fittings) ? design.cooling.fittings : []
    for (const fitting of cooling) {
      const qty = Math.max(0, finite(fitting && fitting.qty, 0)) || 1
      const unitPrice = Math.max(0, finite(fitting && fitting.unitPriceCny, 0))
      lines.push({
        group: 'standard-parts',
        item: text(fitting && fitting.category) === 'water-plug' ? '水路堵头' : '水路接头',
        spec: text(fitting && fitting.spec),
        qty,
        unit: '件',
        unitPriceCny: round2(unitPrice),
        amountCny: round2(qty * unitPrice),
        note: '冷却水路明细'
      })
    }
    const ejection = design && design.ejection ? design.ejection : {}
    const pins = Array.isArray(ejection.pins) ? ejection.pins : []
    for (const pin of pins) {
      const qty = Math.max(0, finite(pin && pin.qty, 0)) || 1
      const unitPrice = Math.max(0, finite(pin && pin.unitPriceCny, 0))
      lines.push({
        group: 'standard-parts',
        item: '顶针',
        spec: text(pin && pin.spec),
        qty,
        unit: '件',
        unitPriceCny: round2(unitPrice),
        amountCny: round2(qty * unitPrice),
        note: '顶出系统明细'
      })
    }
    const springs = Array.isArray(ejection.springs) ? ejection.springs : []
    for (const spring of springs) {
      const qty = Math.max(0, finite(spring && spring.count, 0)) || 1
      const unitPrice = Math.max(0, finite(spring && spring.unitPriceCny, 0))
      lines.push({
        group: 'standard-parts',
        item: '复位弹簧',
        spec: text(spring && spring.spec),
        qty,
        unit: '件',
        unitPriceCny: round2(unitPrice),
        amountCny: round2(qty * unitPrice),
        note: '顶出系统明细'
      })
    }
    const gating = design && design.gating ? design.gating : {}
    if (gating.sprue && finite(gating.sprue.priceCny, 0) > 0) {
      lines.push({
        group: 'standard-parts',
        item: '浇口套',
        spec: text(gating.sprue.spec) || text(gating.sprue.type),
        qty: 1,
        unit: '件',
        unitPriceCny: round2(finite(gating.sprue.priceCny, 0)),
        amountCny: round2(finite(gating.sprue.priceCny, 0)),
        note: '浇注系统明细'
      })
    }
    if (gating.hotRunner && finite(gating.hotRunner.priceCny, 0) > 0) {
      lines.push({
        group: 'standard-parts',
        item: '热流道系统',
        spec: text(gating.hotRunner.type) + ' · ' + finite(gating.hotRunner.drops, 0) + ' 点',
        qty: 1,
        unit: '套',
        unitPriceCny: round2(finite(gating.hotRunner.priceCny, 0)),
        amountCny: round2(finite(gating.hotRunner.priceCny, 0)),
        note: '浇注系统明细'
      })
    }
  } else {
    const hotRunner = design && design.gating ? design.gating.hotRunner : null
    const declared = parts.some((part) => /热流道/.test(text(part && part.category) + text(part && part.name)))
    if (hotRunner && finite(hotRunner.priceCny, 0) > 0 && !declared) {
      lines.push({
        group: 'standard-parts',
        item: '热流道系统',
        spec: text(hotRunner.type) + ' · ' + finite(hotRunner.drops, 0) + ' 点',
        qty: 1,
        unit: '套',
        unitPriceCny: round2(finite(hotRunner.priceCny, 0)),
        amountCny: round2(finite(hotRunner.priceCny, 0)),
        note: '标准件清单未列热流道，按浇注明细补充'
      })
    warnings.push('标准件清单未列热流道，已按浇注系统明细补充一行，避免漏计')
    }
  }
  return lines
}

function buildProcessLines({ process, sliders, warnings }) {
  const route = process && Array.isArray(process.route) ? process.route : []
  const lines = []
  if (!route.length) {
    warnings.push('缺少工艺路线，加工/设计/试模/表面费用按 0 计，报价不完整')
  }
  for (const item of route) {
    const hours = round2(finite(item.setupHours, 0) + finite(item.runHours, 0))
    if (hours <= 0) continue
    const group = STAGE_GROUPS[text(item.stage)] || 'machining'
    const rate = round2(finite(item.rateCnyPerHour, 0))
    const amount = round2(finite(item.amountCny, hours * rate))
    const note = [text(item.workshop), finite(item.days, 0) > 0 ? finite(item.days, 0) + ' 天' : ''].filter(Boolean).join(' · ')
    lines.push({
      group,
      item: text(item.operation) || text(item.stage),
      spec: text(item.equipment),
      qty: hours,
      unit: '小时',
      unitPriceCny: rate,
      amountCny: amount,
      note
    })
  }
  const sliderList = Array.isArray(sliders) ? sliders : []
  if (sliderList.length) {
    const total = round2(sliderList.reduce((sum, slider) => sum + Math.max(0, finite(slider && slider.priceCny, 0)), 0))
    if (total > 0) {
      const qty = sliderList.length
      lines.push({
        group: 'machining',
        item: '滑块/斜顶组件',
        spec: sliderList.map((slider) => text(slider.kind) === 'lifter' ? '斜顶' : '滑块').join('、'),
        qty,
        unit: '套',
        unitPriceCny: round2(total / qty),
        amountCny: total,
        note: '按滑块/斜顶明细计入，配研调试工时另见工艺路线'
      })
    }
  }
  return lines
}

function buildTrialMaterialLine({ design, options, api }) {
  const trialShots = Math.max(0, Math.round(finite(options && options.trialShots, 200)))
  const shotWeight = finite(design && design.machine && design.machine.shotWeightG, 0)
  const materialId = (design && design.product && design.product.materialId) || (options && options.material) || 'ABS'
  const plastic = api.getPlastic(materialId)
  const pricePerKg = finite(plastic.priceCnyPerKg, 0)
  if (trialShots <= 0 || shotWeight <= 0 || pricePerKg <= 0) return null
  const kg = round2(trialShots * shotWeight / 1000)
  return {
    group: 'trial',
    item: '试模材料',
    spec: text(plastic.name) + ' · ' + trialShots + ' 模次 × ' + shotWeight + ' g',
    qty: kg,
    unit: 'kg',
    unitPriceCny: round2(pricePerKg),
    amountCny: round2(kg * pricePerKg),
    note: '按试模模次与单件重量估算，实际以试模记录为准'
  }
}

function sumGroup(lines, groupId) {
  return round2(lines.filter((line) => line.group === groupId).reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
}

/** 目录数据不可用时的最小区间策略：仅保留基础带宽，因子与置信度降级为空，避免报价直接失效。 */
const QUOTE_ESTIMATE_FALLBACK = Object.freeze({
  schema: 'planb-mold/quote-estimate/v1',
  method: '规则区间',
  base: { lowPct: 6, highPct: 22 },
  limits: { lowPctMin: 2, lowPctMax: 28, highPctMin: 5, highPctMax: 50 },
  confidenceLevels: ['low', 'medium', 'high'],
  confidenceLabels: { low: '低', medium: '中', high: '高' },
  confidenceThresholds: { highMin: 7, mediumMin: 4 },
  factors: [],
  confidence: { factors: [] }
})
const RFQ_SCHEMA = 'planb-mold/rfq/v1'
const RFQ_SCOPE_INCLUDES = [
  '模具设计与编程（结构、分型、浇注、冷却、顶出、滑块/斜顶）',
  '模架、镶件钢料与热处理',
  '全部标准件与热流道等外购件',
  '加工、装配、抛光与表面处理',
  '试模材料、试模机台与 T1 试模报告',
  '管理费、风险金、利润与增值税'
]
const RFQ_SCOPE_EXCLUDES = [
  '模具运输、包装与保险',
  '客户图纸变更、设变与改模超次费用',
  '试模差旅与驻厂验收费用',
  '产品后处理、组装与包装',
  '进口热流道/温控箱的汇率与关税波动',
  '第三方检测、认证与模流/CAE 分析'
]

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round1(value) {
  return Math.round(finite(value) * 10) / 10
}

function precisionOf(options) {
  const key = text(options && options.precision).toLowerCase()
  return PRECISION_LABELS[key] ? key : 'standard'
}

/** 区间与置信度规则放在 data/rates.json 的 quoteEstimate，目录不可用时退回内置最小策略。 */
function resolveQuotePolicy(api) {
  if (api && typeof api.loadCatalog === 'function') {
    try {
      const data = api.loadCatalog()
      const policy = data && data.rates ? data.rates.quoteEstimate : null
      if (policy && policy.base && Array.isArray(policy.factors)) return policy
    } catch (error) {
      return QUOTE_ESTIMATE_FALLBACK
    }
  }
  return QUOTE_ESTIMATE_FALLBACK
}

/**
 * 区间与置信度共用的确定性信号：每个信号只由输入数据（选项、设计、工艺、费率、警告）决定，
 * 不读时间与随机数，保证同一输入得到同一区间。
 */
function buildEstimateSignals({ analysis, design, process, options, rates, warnings, api, cavityCount, precision, trialShots, standardPartLines }) {
  const plasticId = text(design.product && design.product.materialId) || text(options.material) || 'ABS'
  const plastic = api.getPlastic(plasticId)
  const product = (analysis && analysis.product) || {}
  const bbox = product.bboxMm || {}
  const moldBase = design.moldBase || {}
  const route = process && Array.isArray(process.route) ? process.route : []
  const sliders = Array.isArray(design.sliders) ? design.sliders : []
  const gating = design.gating || {}
  const designWarnings = Array.isArray(design.warnings) ? design.warnings.map((item) => String(item)) : []
  const quantityRaw = Number(options.quantity)
  const quantity = Number.isFinite(quantityRaw) && quantityRaw > 0 ? quantityRaw : 50000
  const hasQuantity = options.quantity !== undefined && options.quantity !== null && options.quantity !== ''
  const standardParts = Array.isArray(design.standardParts) ? design.standardParts : []
  const partsPriced = standardParts.length > 0 && standardPartLines.length > 0 &&
    !designWarnings.some((item) => /目录缺少|参考价|按参考价/.test(item))
  const maxEdge = Math.max(finite(moldBase.wMm, 0), finite(moldBase.lMm, 0))
  const texture = text(options.texture).toLowerCase()
  const leadTimeDays = finite(process && process.leadTimeDays, 0)
  return {
    regionKnown: rates.matched !== false,
    regionUnknown: rates.matched === false,
    quantityExplicit: hasQuantity,
    matureMoldBase: finite(moldBase.priceCny, 0) > 0,
    nonStandardMoldBase: finite(moldBase.priceCny, 0) <= 0,
    catalogParts: partsPriced,
    precisionStandard: precision === 'standard',
    precisionMedium: precision === 'precision',
    precisionHigh: precision === 'high',
    machiningFast: text(options.machining).toLowerCase() === 'fast',
    quantitySmall: quantity < 10000,
    quantityMid: quantity >= 100000 && quantity < 300000,
    quantityLarge: quantity >= 300000,
    sliders: sliders.length > 0,
    hotRunner: Boolean(gating.hotRunner),
    trialMany: trialShots > 300,
    leadTimeTight: leadTimeDays >= 45,
    leadTimeVeryTight: leadTimeDays >= 55,
    cavityMany: cavityCount >= 4,
    cavitySingle: cavityCount <= 2,
    materialPremium: ['PC', 'PA66', 'PMMA', 'PA6-GF30'].includes(text(plastic.id).toUpperCase()),
    materialAbrasive: plastic.abrasive === true,
    materialMatched: plastic.matched !== false,
    texture: Boolean(texture && texture !== 'none'),
    largeMold: maxEdge >= 400,
    missingRoute: route.length === 0,
    routeIncomplete: route.length < 12,
    completeRoute: route.length >= 12,
    missingStandardParts: standardPartLines.length === 0,
    productEvidence: finite(bbox.x, 0) > 0 && finite(bbox.y, 0) > 0 && finite(bbox.z, 0) > 0,
    dataGaps: warnings.length > 0,
    noCostWarnings: warnings.length === 0
  }
}

/** 按固定规则叠加区间因子并给置信度评分；结果只依赖信号与策略数据。 */
function buildEstimateRange({ policy, signals, totalCny }) {
  const factors = []
  let lowPct = finite(policy.base && policy.base.lowPct, 6)
  let highPct = finite(policy.base && policy.base.highPct, 18)
  for (const factor of Array.isArray(policy.factors) ? policy.factors : []) {
    if (!factor || !signals[factor.id]) continue
    const lowDelta = finite(factor.lowPct, 0)
    const highDelta = finite(factor.highPct, 0)
    lowPct += lowDelta
    highPct += highDelta
    factors.push({
      id: text(factor.id),
      name: text(factor.label, text(factor.id)),
      lowPct: lowDelta,
      highPct: highDelta,
      note: text(factor.note)
    })
  }
  const limits = policy.limits || {}
  lowPct = round1(clamp(lowPct, finite(limits.lowPctMin, 2), finite(limits.lowPctMax, 28)))
  highPct = round1(clamp(highPct, finite(limits.highPctMin, 5), finite(limits.highPctMax, 50)))
  const typicalCny = round2(Math.max(0, finite(totalCny, 0)))
  const lowCny = typicalCny > 0 ? round2(typicalCny * (1 - lowPct / 100)) : 0
  const highCny = typicalCny > 0 ? round2(typicalCny * (1 + highPct / 100)) : 0

  const thresholds = policy.confidenceThresholds || {}
  const highMin = finite(thresholds.highMin, 7)
  const mediumMin = finite(thresholds.mediumMin, 4)
  const scored = []
  let score = 0
  const confidenceFactors = policy.confidence && Array.isArray(policy.confidence.factors) ? policy.confidence.factors : []
  for (const entry of confidenceFactors) {
    if (!entry || !signals[entry.id]) continue
    const weight = finite(entry.weight, 0)
    if (weight === 0) continue
    score += weight
    scored.push({ id: text(entry.id), weight, note: text(entry.note) })
  }
  const confidence = score >= highMin ? 'high' : (score >= mediumMin ? 'medium' : 'low')
  const labels = policy.confidenceLabels || {}
  const confidenceLabel = text(labels[confidence]) || CONFIDENCE_LABELS[confidence]

  const lowLabels = factors.filter((factor) => factor.lowPct > 0).map((factor) => factor.name)
  const highLabels = factors.filter((factor) => factor.highPct > 0).map((factor) => factor.name)
  const positiveNotes = scored.filter((entry) => entry.weight > 0 && entry.note).map((entry) => entry.note)
  const negativeNotes = scored.filter((entry) => entry.weight < 0 && entry.note).map((entry) => entry.note)
  const basis = []
  if (typicalCny > 0) {
    basis.push('区间口径：含税总价；典型值 ' + typicalCny + ' 元 × (1 - ' + lowPct + '%) ~ (1 + ' + highPct + '%)')
    basis.push('低价情形 -' + lowPct + '%：' + (lowLabels.length ? lowLabels.join('、') : '未叠加有利条件，按基准带宽下限'))
    basis.push('高价情形 +' + highPct + '%：' + (highLabels.length ? highLabels.join('、') : '未叠加不利条件，按基准带宽上限'))
    basis.push('置信度 ' + confidenceLabel + '（评分 ' + score + '，阈值：高 ≥' + highMin + '、中 ≥' + mediumMin + '）：' + (positiveNotes.length ? positiveNotes.join('；') : '可用证据不足'))
    if (negativeNotes.length) basis.push('拉低置信度：' + negativeNotes.join('；'))
    if (!signals.regionKnown) basis.push('地区费率未知，已按全国平均费率回退，区间按最宽档处理')
    if (signals.missingRoute) basis.push('缺少工艺路线，加工费缺项，高价端已放宽，需供应商补足')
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
    factors
  }
}

/** 成本驱动项：按金额降序，覆盖材料/标准件/加工/设计/试模/管理费与利润/税金；说明只陈述数据事实。 */
function buildDrivers({ groups, lines, rates, design, process, totalCny, trialShots, markup }) {
  const groupAmount = (id) => {
    const found = groups.find((group) => group.id === id)
    return found ? round2(found.amountCny) : 0
  }
  const linesOf = (id) => lines.filter((line) => line.group === id)
  const materialLines = linesOf('material')
  const moldBaseAmount = materialLines.length ? round2(finite(materialLines[0].amountCny, 0)) : 0
  const insertAmount = round2(materialLines.slice(1).reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
  const insertCount = Math.max(0, materialLines.length - 1)
  const partLines = linesOf('standard-parts')
  const hotRunnerLine = partLines.find((line) => /热流道/.test(text(line.item)))
  const machiningLines = linesOf('machining')
  const sliderLine = machiningLines.find((line) => /滑块/.test(text(line.item)))
  const machiningHours = round2(machiningLines.reduce((sum, line) => sum + finite(line.qty, 0), 0))
  const designLines = linesOf('design')
  const designHours = round2(designLines.reduce((sum, line) => sum + finite(line.qty, 0), 0))
  const trialLines = linesOf('trial')
  const trialMaterialAmount = round2(trialLines.filter((line) => /试模材料/.test(text(line.item))).reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
  const surfaceLines = linesOf('surface')
  const route = process && Array.isArray(process.route) ? process.route : []
  const moldBase = design.moldBase || {}
  const moldBaseLabel = [text(moldBase.seriesName), text(moldBase.code)].filter(Boolean).join(' ')
  const tierLabel = rates.quantityTier ? rates.quantityTier.label : '默认批量'
  const defs = [
    {
      id: 'material',
      name: '材料费（模架与镶件）',
      amount: groupAmount('material'),
      note: '标准模架 ' + moldBaseAmount + ' 元' + (moldBaseLabel ? '（' + moldBaseLabel + '）' : '') +
        (insertCount > 0 ? ' + 镶件 ' + insertCount + ' 件 ' + insertAmount + ' 元' : '')
    },
    {
      id: 'standard-parts',
      name: '标准件与外购件',
      amount: groupAmount('standard-parts'),
      note: partLines.length + ' 行外购件' + (hotRunnerLine ? '，含热流道系统' : '') + (partLines.length ? '，取目录参考价' : '，按冷却/顶出/浇注明细估算')
    },
    {
      id: 'machining',
      name: '加工与装配',
      amount: groupAmount('machining'),
      note: route.length + ' 道工序，合计 ' + machiningHours + ' 工时' + (sliderLine ? '，含滑块/斜顶组件 ' + round2(sliderLine.amountCny) + ' 元' : '')
    },
    {
      id: 'design',
      name: '设计与编程',
      amount: groupAmount('design'),
      note: designHours > 0 ? '设计/编程 ' + designHours + ' 工时，按区域设计费率计' : '按设计工时规则估算'
    },
    {
      id: 'trial',
      name: '试模',
      amount: groupAmount('trial'),
      note: '试模 ' + trialShots + ' 模次' + (trialMaterialAmount > 0 ? '，试模材料 ' + trialMaterialAmount + ' 元' : '')
    },
    {
      id: 'surface',
      name: '表面处理',
      amount: groupAmount('surface'),
      note: surfaceLines.length ? surfaceLines.length + ' 道热处理/表面工序，为外协参考价' : '本方案未单列表面处理费'
    },
    {
      id: 'overhead',
      name: '管理费与风险金',
      amount: groupAmount('overhead'),
      note: '管理费 ' + round2(markup.management) + ' + 风险金 ' + round2(markup.riskReserve) + '（按直接成本 ' +
        finite(markup.rates && markup.rates.overheadPct) + '% + ' + finite(markup.rates && markup.rates.riskPct) + '% 计提）'
    },
    {
      id: 'profit',
      name: '利润',
      amount: groupAmount('profit'),
      note: '利润率 ' + finite(markup.rates && markup.rates.profitPct) + '%（批量档：' + tierLabel + '）'
    },
    {
      id: 'tax',
      name: '税金',
      amount: groupAmount('tax'),
      note: '增值税 ' + finite(markup.rates && markup.rates.taxPct) + '%，按直接成本+管理费+利润计提'
    }
  ]
  const drivers = defs.map((entry) => ({
    id: entry.id,
    name: entry.name,
    amountCny: round2(entry.amount),
    sharePct: totalCny > 0 ? round2(entry.amount / totalCny * 100) : 0,
    note: entry.note
  }))
  drivers.sort((left, right) => (right.amountCny - left.amountCny) || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
  return drivers
}

/** 估算假设：地区费率、批量、精度、币种/税率、试模、交期与未含项，全部来自本次报价输入。 */
function buildCostAssumptions({ design, process, options, rates, precision, trialShots, api, estimateRange, warnings }) {
  const plastic = api.getPlastic((design.product && design.product.materialId) || options.material || 'ABS')
  const machines = rates.machines || {}
  const quantityRaw = Number(options.quantity)
  const quantity = Number.isFinite(quantityRaw) && quantityRaw > 0 ? Math.round(quantityRaw) : 50000
  const tierLabel = rates.quantityTier ? rates.quantityTier.label : '默认批量'
  const shotWeight = finite(design.machine && design.machine.shotWeightG, 0)
  const leadTimeDays = finite(process && process.leadTimeDays, 0)
  const regionName = text(rates.name) || '其他地区'
  const precisionLabel = PRECISION_LABELS[precision] || precision
  const list = [
    '地区费率：' + regionName + '（管理费 ' + finite(rates.overheadPct) + '%、风险金 ' + finite(rates.riskPct) + '%、利润 ' + finite(rates.profitPct) + '%、税率 ' + finite(rates.taxPct) + '%）；CNC ' + finite(machines.cncCnyPerHour) + ' 元/时、EDM ' + finite(machines.edmCnyPerHour) + ' 元/时、线割 ' + finite(machines.wedmCnyPerHour) + ' 元/时、设计 ' + finite(machines.designCnyPerHour) + ' 元/时、试模 ' + finite(machines.trialCnyPerHour) + ' 元/时；数据为 2024–2025 年国内模具行业参考区间',
    '批量与摊销：订单 ' + quantity + ' 件（' + tierLabel + '），报价按一套模具计；单腔摊销是模具成本分摊口径，不是产品单件报价',
    '精度等级：' + precisionLabel + '；加工与检测工时按该等级的规则系数调整，未包含全尺寸检测报告与 GD&T 公差分配',
    '材料与钢价：模架、镶件钢料与标准件均取数据目录参考价（2024–2025 年），未含当期钢价波动、进口件汇率与关税变化',
    '币种与税：人民币 CNY；材料、标准件与工时为不含税参考价，含税总价按 ' + finite(rates.taxPct) + '% 增值税计；未含进口热流道/温控箱的关税与汇兑差',
    '试模：' + trialShots + ' 模次；试模材料按 ' + text(plastic.name, 'ABS') + ' ' + finite(plastic.priceCnyPerKg) + ' 元/kg × 单模次射胶量 ' + round2(shotWeight) + ' g 估算，试模机台与人工按试模工序计',
    '交期：' + leadTimeDays + ' 个工作日为关键路径估算，不含客户确认、节假日、模具运输与试模差旅',
    '未含项：模具运输与包装、客户图纸变更与设变、改模/修模超次、产品后处理、第三方检测与认证',
    '报价口径：直接成本（材料/标准件/加工与装配/设计/试模/表面处理）+ 管理费与风险金（按直接成本计提）+ 利润 + 增值税 = 含税总价',
    '估算方式：规则区间法，按输入条件确定性推导低/典型/高三档，置信度按证据完整度评分，不做随机模拟'
  ]
  if (estimateRange && finite(estimateRange.typicalCny, 0) > 0) {
    list.push('估算区间：' + finite(estimateRange.lowCny) + ' – ' + finite(estimateRange.highCny) + ' 元（典型值 ' +
      finite(estimateRange.typicalCny) + '，置信度 ' + text(estimateRange.confidenceLabel, estimateRange.confidence) + '），为同类模具厂可能报价范围，不是厂商报价')
  }
  if (Array.isArray(warnings) && warnings.length > 0) {
    list.push('本报价有 ' + warnings.length + ' 条估算提示（见方案报告）：缺项已按回退值计入，需供应商核价时逐项确认')
  }
  return list
}

/** 标准件按类别汇总成询价行，避免把同一批件按顶针/弹簧明细重复计入。 */
function groupStandardParts(standardParts) {
  const map = new Map()
  for (const part of Array.isArray(standardParts) ? standardParts : []) {
    const category = text(part.category) || '标准件'
    const entry = map.get(category) || { category, items: [], qty: 0, amountCny: 0, unit: text(part.unit, '件') }
    entry.items.push(text(part.name))
    entry.qty += Math.max(0, finite(part.qty, 0)) || 1
    entry.amountCny = round2(entry.amountCny + (Math.max(0, finite(part.qty, 0)) || 1) * finite(part.unitPriceCny, 0))
    map.set(category, entry)
  }
  return Array.from(map.values())
}

/** 供应商询价包：产品参数、BOM 摘要行、核心技术要求、交期与报价口径，全部可 JSON 序列化。 */
function buildRfq({ analysis, design, process, options, rates, lines, groups, cavityCount, precision, trialShots, terms, estimateRange, api }) {
  const product = (analysis && analysis.product) || {}
  const designProduct = (design && design.product) || {}
  const plastic = api.getPlastic(designProduct.materialId || options.material || 'ABS')
  const cavity = design.cavity || {}
  const moldBase = design.moldBase || {}
  const gating = design.gating || {}
  const cooling = design.cooling || {}
  const ejection = design.ejection || {}
  const machine = design.machine || {}
  const sliders = Array.isArray(design.sliders) ? design.sliders : []
  const inserts = Array.isArray(design.inserts) ? design.inserts : []
  const standardParts = Array.isArray(design.standardParts) ? design.standardParts : []
  const route = process && Array.isArray(process.route) ? process.route : []
  const bbox = product.bboxMm || {}
  const name = text(designProduct.name) || text(product.name) || '产品'
  const groupAmount = (id) => {
    const found = groups.find((group) => group.id === id)
    return found ? round2(found.amountCny) : 0
  }

  const parts = []
  for (const line of lines.filter((item) => item.group === 'material')) {
    parts.push({
      key: 'material-' + line.no,
      category: '材料',
      item: text(line.item),
      spec: text(line.spec),
      qty: round2(line.qty),
      unit: text(line.unit, '件'),
      amountCny: round2(line.amountCny),
      note: text(line.note)
    })
  }
  const grouped = groupStandardParts(standardParts)
  grouped.forEach((entry, index) => {
    parts.push({
      key: 'standard-' + (index + 1),
      category: '标准件',
      item: entry.category,
      spec: entry.items.slice(0, 4).join('、'),
      qty: round2(entry.qty),
      unit: entry.unit,
      amountCny: round2(entry.amountCny),
      note: '标准件目录参考价'
    })
  })
  const hasHotRunnerRow = grouped.some((entry) => /热流道/.test(entry.category) || entry.items.some((item) => /热流道/.test(item)))
  if (gating.hotRunner && !hasHotRunnerRow) {
    parts.push({
      key: 'hot-runner',
      category: '标准件',
      item: '热流道系统',
      spec: text(gating.hotRunner.type) + ' · ' + Math.round(finite(gating.hotRunner.drops, 0)) + ' 点',
      qty: 1,
      unit: '套',
      amountCny: round2(finite(gating.hotRunner.priceCny, 0)),
      note: '外购件，按浇注明细补充'
    })
  }
  parts.push({
    key: 'machining',
    category: '制造',
    item: '加工与装配',
    spec: route.length + ' 道工序 / ' + round2(process && process.totalHours) + ' 小时',
    qty: round2(process && process.totalHours),
    unit: '小时',
    amountCny: groupAmount('machining'),
    note: '含 CNC/EDM/线割/磨/钳工/装配与滑块组件'
  })
  parts.push({
    key: 'design',
    category: '制造',
    item: '设计与编程',
    spec: '结构设计、2D/3D 出图与 CAM 编程',
    qty: 1,
    unit: '套',
    amountCny: groupAmount('design'),
    note: '按设计工时规则估算'
  })
  parts.push({
    key: 'trial',
    category: '制造',
    item: '试模',
    spec: trialShots + ' 模次',
    qty: 1,
    unit: '项',
    amountCny: groupAmount('trial'),
    note: '含试模材料、机台与人工'
  })
  if (groupAmount('surface') > 0) {
    parts.push({ key: 'surface', category: '制造', item: '表面处理/热处理', spec: '按方案工序', qty: 1, unit: '项', amountCny: groupAmount('surface'), note: '外协参考价' })
  }

  const moldBaseSize = finite(moldBase.wMm, 0) > 0
    ? ' ' + finite(moldBase.wMm) + '×' + finite(moldBase.lMm) + '×' + finite(moldBase.heightMm) + ' mm'
    : ''
  const moldBaseLabel = [text(moldBase.seriesName), text(moldBase.code)].filter(Boolean).join(' ') || '标准模架待定'
  const plateStack = moldBase.plateStack || {}
  const pins = ejection.pinSummary || {}
  const circuits = Array.isArray(cooling.circuits) ? cooling.circuits : []
  const gate = gating.gate || {}
  const pinCount = Math.round(finite(pins.count, 0))
  const keyRequirements = [
    '产品与型腔：' + name + '，材料 ' + (text(plastic.name) || 'ABS') + '，外形 ' + [round2(bbox.x), round2(bbox.y), round2(bbox.z)].join('×') + ' mm，' + cavityCount + ' 腔（' + text(cavity.layout, '1×1') + ' 排位）',
    '模架：' + moldBaseLabel + moldBaseSize +
      (finite(plateStack.cavityPlateMm, 0) > 0 ? '，A/B 板 ' + finite(plateStack.cavityPlateMm) + '/' + finite(plateStack.corePlateMm) + ' mm' : '') +
      (text(moldBase.material) ? '，材质 ' + text(moldBase.material) : ''),
    '钢料与热处理：' + (inserts.length
      ? inserts.map((insert) => text(insert.name) + ' ' + text(insert.materialName || insert.materialId) + (text(insert.hardnessHRC) ? '（HRC ' + text(insert.hardnessHRC).replace(/^HRC\s*/i, '') + '）' : '')).join('；')
      : '按型腔/型芯镶件选型，未指定钢号'),
    '浇注：' + (GATE_LABELS[text(gating.type)] || text(gating.type, '侧浇口')) +
      (gating.hotRunner
        ? '，热流道 ' + text(gating.hotRunner.type) + ' ' + Math.round(finite(gating.hotRunner.drops, 0)) + ' 点'
        : (gate.kind ? '，' + text(gate.kind) + ' 深 ' + finite(gate.depthMm) + ' × 宽 ' + finite(gate.widthMm) + ' mm，' + Math.round(finite(gate.count, 0)) + ' 处' : '，冷流道')),
    '冷却：' + (circuits.length ? circuits.length + ' 组回路，Φ' + finite(cooling.diameterMm) + ' mm，总长 ' + Math.round(finite(cooling.totalLengthMm, 0)) + ' mm' : '冷却水路按方案示意') + '。' + (cooling.pressureTest || '逐回路试压条件待确认'),
    '顶出：' + (pinCount > 0 ? (pins.finishedSpec || 'Φ' + finite(pins.diaMm)) + '，共 ' + pinCount + ' 支顶针，' + (Array.isArray(ejection.springs) ? ejection.springs.length : 0) + ' 组复位弹簧' : text(ejection.type, '顶针顶出')) + '，KO 孔 ' + Math.round(finite(ejection.koHole && ejection.koHole.count, 0)) + ' 个',
    '滑块/斜顶：' + (sliders.length
      ? sliders.map((slider) => (text(slider.kind) === 'lifter' ? '斜顶' : '滑块') + ' 行程 ' + finite(slider.strokeMm) + ' mm').join('；')
      : '无侧向抽芯，直接顶出脱模'),
    '精度与表面：' + (PRECISION_LABELS[precision] || precision) + '；型腔/型芯抛光按外观要求，分型面配合间隙 ≤0.02 mm，未含 GD&T 公差分配与全尺寸检测报告',
    '试模：' + trialShots + ' 模次，提供 T1 样品、试模报告与修模记录；建议试模机 ' + (finite(machine.tonnageT, 0) > 0 ? Math.round(finite(machine.tonnageT, 0)) + ' T' : '按锁模力选择'),
    '交付资料：三维模型 + 二维图纸（参考图，需厂内审图、公差确认与工艺会签后加工）',
    '交期：' + finite(process && process.leadTimeDays, 0) + ' 个工作日（含模架采购与热处理外协；不含客户确认、运输与试模差旅）'
  ]

  const part = {
    name,
    material: text(plastic.name) || text(plastic.id) || 'ABS',
    bboxMm: [round2(bbox.x), round2(bbox.y), round2(bbox.z)],
    weightG: round2(product.weightG || designProduct.weightG || 0),
    cavityCount,
    moldBase: moldBaseLabel + moldBaseSize
  }
  const delivery = {
    leadTimeDays: finite(process && process.leadTimeDays, 0),
    unit: '工作日',
    trialShots,
    milestones: (Array.isArray(process && process.milestones) ? process.milestones : []).map((milestone) => ({
      name: text(milestone.name),
      dayEnd: Math.round(finite(milestone.dayEnd, 0))
    }))
  }
  const quantityRaw = Number(options.quantity)
  const quantity = Number.isFinite(quantityRaw) && quantityRaw > 0 ? Math.round(quantityRaw) : 50000
  const quoteBasis = {
    currency: CURRENCY,
    quantity,
    cavityCount,
    precision: PRECISION_LABELS[precision] || precision,
    machining: text(options.machining).toLowerCase() === 'fast' ? '加急' : '常规',
    region: text(rates.id),
    regionName: text(rates.name),
    gateType: GATE_LABELS[text(gating.type)] || text(gating.type, '侧浇口'),
    taxPct: finite(rates.taxPct, 0),
    taxIncluded: true,
    validDays: finite(terms && terms.validDays, 30),
    payment: text(terms && terms.payment),
    warranty: text(terms && terms.warranty),
    estimateRange: {
      lowCny: estimateRange.lowCny,
      typicalCny: estimateRange.typicalCny,
      highCny: estimateRange.highCny,
      confidence: estimateRange.confidence,
      confidenceLabel: estimateRange.confidenceLabel
    },
    scopeIncludes: RFQ_SCOPE_INCLUDES.slice(),
    scopeExcludes: RFQ_SCOPE_EXCLUDES.slice(),
    note: '参考区间为规则估算，请供应商按询价包逐项报价'
  }
  const title = '模具询价包 · ' + name
  const markdown = buildRfqMarkdown({ title, part, parts, keyRequirements, delivery, quoteBasis })
  return { schema: RFQ_SCHEMA, title, part, parts, keyRequirements, delivery, quoteBasis, markdown }
}

/** 询价包 Markdown：可直接复制给供应商逐项报价，内容只来自本次输入数据。 */
function buildRfqMarkdown({ title, part, parts, keyRequirements, delivery, quoteBasis }) {
  const cell = (value) => String(value === undefined || value === null ? '' : value).replace(/\|/g, '\\|').replace(/\n/g, ' ')
  const lines = []
  lines.push('# ' + title)
  lines.push('')
  lines.push('> 本询价包按产品图纸与规则化模具方案生成，用于向模具供应商询价；技术参数、数量与交期需供需双方确认。')
  lines.push('')
  lines.push('## 1. 产品与模具基本参数')
  lines.push('')
  lines.push('| 项目 | 内容 |')
  lines.push('| --- | --- |')
  lines.push('| 产品名称 | ' + cell(part.name) + ' |')
  lines.push('| 塑料材料 | ' + cell(part.material) + ' |')
  lines.push('| 产品外形 | ' + cell(part.bboxMm.join(' × ')) + ' mm |')
  lines.push('| 单件重量 | ' + cell(part.weightG) + ' g |')
  lines.push('| 型腔数量 | ' + cell(part.cavityCount) + ' 腔 |')
  lines.push('| 模架 | ' + cell(part.moldBase) + ' |')
  lines.push('| 精度等级 | ' + cell(quoteBasis.precision) + ' |')
  lines.push('| 浇注方式 | ' + cell(quoteBasis.gateType) + ' |')
  lines.push('')
  lines.push('## 2. 核心技术要求')
  lines.push('')
  for (const item of keyRequirements) lines.push('- ' + item)
  lines.push('')
  lines.push('## 3. 物料清单与费用摘要')
  lines.push('')
  lines.push('| 序号 | 类别 | 项目 | 规格 | 数量 | 单位 | 参考金额（元） | 备注 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |')
  parts.forEach((row, index) => {
    lines.push('| ' + [index + 1, row.category, row.item, row.spec, row.qty, row.unit, row.amountCny, row.note].map(cell).join(' | ') + ' |')
  })
  lines.push('')
  lines.push('## 4. 交期与试模')
  lines.push('')
  lines.push('- 制造交期：' + delivery.leadTimeDays + ' 个工作日（自设计冻结起算）')
  lines.push('- 试模：' + delivery.trialShots + ' 模次，提供 T1 样品、试模报告与修模记录')
  for (const milestone of delivery.milestones) lines.push('- 里程碑 · ' + milestone.name + '：第 ' + milestone.dayEnd + ' 天')
  lines.push('')
  lines.push('## 5. 报价口径')
  lines.push('')
  lines.push('- 币种：' + quoteBasis.currency + '；含税：' + (quoteBasis.taxIncluded ? '是' : '否') + '（增值税 ' + quoteBasis.taxPct + '%）')
  lines.push('- 参考区间：' + quoteBasis.estimateRange.lowCny + ' – ' + quoteBasis.estimateRange.highCny + ' 元（典型值 ' +
    quoteBasis.estimateRange.typicalCny + '，置信度 ' + (quoteBasis.estimateRange.confidenceLabel || quoteBasis.estimateRange.confidence) + '）')
  lines.push('- 报价有效期：' + quoteBasis.validDays + ' 天；付款方式：' + quoteBasis.payment)
  lines.push('- 质保：' + quoteBasis.warranty)
  lines.push('- 报价范围包含：')
  for (const item of quoteBasis.scopeIncludes) lines.push('  - ' + item)
  lines.push('- 报价范围不含：')
  for (const item of quoteBasis.scopeExcludes) lines.push('  - ' + item)
  lines.push('')
  lines.push('## 6. 供应商报价表（请逐项填写）')
  lines.push('')
  lines.push('| 序号 | 项目 | 数量 | 单位 | 参考金额（元） | 供应商单价（元） | 供应商交期（天） | 备注 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |')
  parts.forEach((row, index) => {
    lines.push('| ' + [index + 1, row.item, row.qty, row.unit, row.amountCny, '', '', ''].map(cell).join(' | ') + ' |')
  })
  lines.push('')
  lines.push('## 7. 边界声明')
  lines.push('')
  lines.push('本询价包中的参考金额、交期与区间为规则估算，不是厂商报价；供应商须按自身工艺、钢价、外协与排产重新报价。')
  lines.push('')
  return lines.join('\n')
}

function emptyCost({ quoteNo, region, regionName }) {
  return {
    schema: SCHEMA,
    currency: CURRENCY,
    region,
    regionName,
    lines: [],
    groups: GROUP_DEFS.map((group) => ({ id: group.id, name: group.name, amountCny: 0, sharePct: 0 })),
    directCostCny: 0,
    managementCny: 0,
    riskReserveCny: 0,
    profitCny: 0,
    taxCny: 0,
    totalCny: 0,
    exTaxCny: 0,
    perCavityCny: 0,
    sensitivity: [],
    estimateRange: {
      lowCny: 0,
      typicalCny: 0,
      highCny: 0,
      confidence: 'low',
      confidenceLabel: '低',
      confidenceScore: 0,
      method: '规则区间',
      lowPct: 0,
      highPct: 0,
      basis: ['缺少设计或工艺数据，无法给出报价区间'],
      factors: []
    },
    drivers: [],
    assumptions: ['缺少报价数据，未生成估算假设；请先补齐产品分析与模具设计'],
    rfq: null,
    terms: { validDays: 30, payment: '预付 40%，T1 试模合格后付 50%，验收交付后付 10%', deliveryDays: 0, warranty: '验收后 12 个月，含一次非人为损坏的免费修模' },
    quoteNo,
    notes: ['缺少设计或工艺数据，未生成有效报价']
  }
}

/**
 * 由设计 + 工艺生成报价。
 * 返回 { cost, warnings }；明细与 totalCny 一致性误差超过 0.01 元时写入 warnings。
 */
export function buildCost({ analysis, design, process, options, catalog } = {}) {
  const api = resolveCatalog(catalog)
  const warnings = []
  const rawOptions = options && typeof options === 'object' ? options : {}
  const rates = markupRates(api.getRates(rawOptions.region), rawOptions.quantity)
  const region = text(rates.id) || 'other'
  const regionName = text(rates.name) || '其他地区'
  const quoteNo = deriveQuoteNo({ analysis, design, options: rawOptions })
  if (rates.matched === false) {
    warnings.push('未知区域 ' + text(rates.requestedRegion) + '，已按 ' + regionName + ' 费率估算')
  }
  if (!design || typeof design !== 'object') {
    warnings.push('缺少模具设计数据，无法生成有效报价')
    return { cost: emptyCost({ quoteNo, region, regionName, warnings }), warnings }
  }

  const materialLines = buildMaterialLines({ design, api, warnings })
  const standardPartLines = buildStandardPartLines({ design, api, warnings })
  const sliders = Array.isArray(design.sliders) ? design.sliders : []
  const processLines = buildProcessLines({ process, sliders, warnings })
  const moldBaseAmount = materialLines.length ? round2(finite(materialLines[0].amountCny, 0)) : 0
  const trialMaterialLine = buildTrialMaterialLine({ design, options: rawOptions, api })
  const lines = [...materialLines, ...standardPartLines, ...processLines]
  if (trialMaterialLine) lines.push(trialMaterialLine)
  lines.forEach((line, index) => { line.no = index + 1 })

  const groupAmounts = {}
  for (const group of GROUP_DEFS) groupAmounts[group.id] = sumGroup(lines, group.id)
  const directCostCny = round2(DIRECT_GROUP_IDS.reduce((sum, id) => sum + groupAmounts[id], 0))
  const detailSum = round2(lines.reduce((sum, line) => sum + finite(line.amountCny, 0), 0))
  if (Math.abs(detailSum - directCostCny) > 0.01) {
    warnings.push('报价明细合计 ' + detailSum + ' 元与直接成本 ' + directCostCny + ' 元不一致，请复核费用归类')
  }

  const markup = markups(directCostCny, rates)
  groupAmounts.overhead = markup.overhead
  groupAmounts.profit = markup.profit
  groupAmounts.tax = markup.tax
  const totalCny = markup.total
  const groups = GROUP_DEFS.map((group) => {
    const amountCny = round2(groupAmounts[group.id] || 0)
    return {
      id: group.id,
      name: group.name,
      amountCny,
      sharePct: totalCny > 0 ? round2(amountCny / totalCny * 100) : 0
    }
  })
  const groupSum = round2(groups.reduce((sum, group) => sum + group.amountCny, 0))
  if (Math.abs(groupSum - totalCny) > 0.01) {
    warnings.push('分组合计 ' + groupSum + ' 元与总价 ' + totalCny + ' 元不一致，请复核报价汇总')
  }

  const cavityCount = Math.max(1, Math.round(finite(design.cavity && design.cavity.count, 1)))
  const directParts = {
    material: groupAmounts.material,
    standardParts: groupAmounts['standard-parts'],
    machining: groupAmounts.machining,
    design: groupAmounts.design,
    surface: groupAmounts.surface,
    trial: groupAmounts.trial
  }
  const sensitivity = buildSensitivity({
    directParts,
    rates,
    baseCavity: cavityCount,
    basePrecision: (text(rawOptions.precision) || 'standard').toLowerCase(),
    moldBaseAmount
  })
  if (sensitivity.length < 3) warnings.push('敏感性分析组数不足 3 组，报价弹性参考意义有限')

  const terms = {
    validDays: 30,
    payment: '预付 40%，T1 试模合格后付 50%，验收交付后付 10%',
    deliveryDays: finite(process && process.leadTimeDays, 0),
    warranty: '验收后 12 个月，含一次非人为损坏的免费修模'
  }
  const precision = precisionOf(rawOptions)
  const trialShots = Math.max(0, Math.round(finite(rawOptions.trialShots, 200)))
  const policy = resolveQuotePolicy(api)
  const signals = buildEstimateSignals({
    analysis,
    design,
    process,
    options: rawOptions,
    rates,
    warnings,
    api,
    cavityCount,
    precision,
    trialShots,
    standardPartLines
  })
  const estimateRange = buildEstimateRange({ policy, signals, totalCny })
  const drivers = buildDrivers({ groups, lines, rates, design, process, totalCny, trialShots, markup })
  const assumptions = buildCostAssumptions({ design, process, options: rawOptions, rates, precision, trialShots, api, estimateRange, warnings })
  const rfq = buildRfq({
    analysis,
    design,
    process,
    options: rawOptions,
    rates,
    lines,
    groups,
    cavityCount,
    precision,
    trialShots,
    terms,
    estimateRange,
    api
  })

  const cost = {
    schema: SCHEMA,
    currency: CURRENCY,
    region,
    regionName,
    lines,
    groups,
    directCostCny,
    managementCny: markup.management,
    riskReserveCny: markup.riskReserve,
    profitCny: markup.profit,
    taxCny: markup.tax,
    totalCny,
    exTaxCny: markup.exTax,
    perCavityCny: round2(totalCny / cavityCount),
    sensitivity,
    estimateRange,
    drivers,
    assumptions,
    rfq,
    terms,
    quoteNo,
    notes: [
      '价格为参考估算，不构成报价；含增值税 ' + finite(rates.taxPct, 0) + '%',
      '口径：直接成本（材料/标准件/加工与装配/设计/试模/表面处理）+ 管理费与风险金 + 利润 + 税金 = 总价（管理费与风险金 ' + markup.overhead + ' 元 = 管理费 ' + markup.management + ' + 风险金 ' + markup.riskReserve + '）',
      '费率区域：' + regionName + '（管理费 ' + finite(rates.overheadPct, 0) + '%、风险金 ' + finite(rates.riskPct, 0) + '%、利润 ' + finite(rates.profitPct, 0) + '%、税率 ' + finite(rates.taxPct, 0) + '%）',
      '批量档：' + (rates.quantityTier ? rates.quantityTier.label : '默认批量') + '，利润与风险金已按批量档调整，调整订单数量会重新计算总价',
      '敏感性为单因素估算：其余条件不变，仅按工时/材料系数缩放，用于判断价格弹性，不作为报价依据',
      '试模材料按试模模次 × 单件重量估算；模具运输、客户图纸变更、试模差旅与产品后处理未计入',
      '报价单号由产品分析、设计与报价条件生成，同一输入可复现',
      '估算区间 ' + estimateRange.lowCny + ' – ' + estimateRange.highCny + ' 元（典型值 ' + estimateRange.typicalCny + '，置信度 ' + estimateRange.confidenceLabel + '）按 ' + estimateRange.lowPct + '% / +' + estimateRange.highPct + '% 规则浮动确定性推导，不是厂商报价；实际价格以供应商按询价包核价为准',
      '供应商询价包（物料清单摘要、技术要求、交期与报价口径）随方案一同提供；成本驱动项与估算假设同在此章节'
    ]
  }
  return { cost, warnings }
}

function buildSensitivity({ directParts, rates, baseCavity, basePrecision, moldBaseAmount }) {
  const machiningBase = round2(directParts.machining + directParts.design + directParts.surface)
  const materialInsertBase = round2(Math.max(0, directParts.material - Math.max(0, moldBaseAmount)))
  const variant = ({ machiningMul = 1, insertMul = 1, trialMul = 1, ratesOverride = null }) => {
    const direct = round2(
      directParts.material + (insertMul - 1) * materialInsertBase +
      directParts.standardParts +
      machiningBase * machiningMul +
      directParts.trial * trialMul
    )
    return markups(direct, ratesOverride || rates).total
  }
  const cavityRatio = (count) => (0.6 + 0.4 * Math.sqrt(Math.max(1, count))) / (0.6 + 0.4 * Math.sqrt(Math.max(1, baseCavity)))
  const precisionValue = (id) => {
    const key = String(id || 'standard').toLowerCase()
    return PRECISION_EXTRA[key] === undefined ? 0 : PRECISION_EXTRA[key]
  }
  const basePrecisionExtra = precisionValue(basePrecision)
  const precisionRatio = (id) => (1 + precisionValue(id)) / (1 + basePrecisionExtra)
  const quantityFactors = (quantity) => {
    if (quantity <= 10000) return { insertMul: 0.92, machiningMul: 1.0 }
    if (quantity <= 100000) return { insertMul: 1.0, machiningMul: 1.0 }
    if (quantity <= 300000) return { insertMul: 1.35, machiningMul: 1.06 }
    return { insertMul: 1.8, machiningMul: 1.12 }
  }
  const plasticFactors = (id) => {
    const key = String(id || 'ABS').toUpperCase()
    if (key === 'PC') return { insertMul: 1.8, machiningMul: 1.05, trialMul: 1.6 }
    if (key === 'PA6-GF30' || key === 'PA66') return { insertMul: 2.4, machiningMul: 1.15, trialMul: 1.8 }
    if (key === 'PMMA') return { insertMul: 1.4, machiningMul: 1.08, trialMul: 1.4 }
    return { insertMul: 1, machiningMul: 1, trialMul: 1 }
  }
  const cavityOptions = [1, 2, 4, 8].map((count) => ({
    label: count + ' 腔',
    totalCny: variant({ machiningMul: cavityRatio(count) })
  }))
  const precisionOptions = ['standard', 'precision', 'high'].map((id) => ({
    label: PRECISION_LABELS[id] || id,
    totalCny: variant({ machiningMul: precisionRatio(id) })
  }))
  const quantityOptions = [10000, 50000, 200000, 500000].map((quantity) => {
    const factors = quantityFactors(quantity)
    return {
      label: (quantity >= 10000 ? quantity / 10000 : quantity) + ' 万件',
      totalCny: variant({
        insertMul: factors.insertMul,
        machiningMul: factors.machiningMul,
        ratesOverride: markupRates(rates, quantity)
      })
    }
  })
  const plasticOptions = ['ABS', 'PC', 'PA6-GF30'].map((id) => {
    const factors = plasticFactors(id)
    return { label: id === 'PA6-GF30' ? 'PA66+30%GF' : id, totalCny: variant({ insertMul: factors.insertMul, machiningMul: factors.machiningMul, trialMul: factors.trialMul }) }
  })
  return [
    { factor: 'cavity', label: '腔数', options: cavityOptions },
    { factor: 'precision', label: '精度等级', options: precisionOptions },
    { factor: 'quantity', label: '订单数量', options: quantityOptions },
    { factor: 'material', label: '塑料材料', options: plasticOptions }
  ]
}

/** mold_quote 工具的重报价入口：当前与 buildCost 同一口径，可直接替换实现。 */
export function buildQuote(input = {}) {
  return buildCost(input)
}
