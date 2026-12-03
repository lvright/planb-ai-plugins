/**
 * PCB 规则化报价。
 *
 * 口径：工程费 + 板材费 + 铜厚/表面处理/工艺系数 + 钻孔费 + 测试费 + 加急费 - 批量折扣。
 * 所有单价是工程估算用的内部基准（CNY），不是厂商牌价；产物必须标注估算口径。
 * 面积按板框外接矩形计（含拼板前的单片），数量不分摊工程费。
 */

export const SCHEMA = 'fabbox-pcb/quote@1'

/** 基准费率：全部为人民币内部估算基准，可按 config 覆盖。 */
export const DEFAULT_RATES = {
  engineeringFee: 80,
  engineeringFeePerExtraLayer: 30,
  materialPerM2PerLayer: 1200,
  copperOzMultiplier: { 1: 1, 2: 1.18, 3: 1.4 },
  surfaceMultiplier: { HASL: 1, 'LeadFree-HASL': 1.06, ENIG: 1.22, OSP: 1.1, 'Immersion-Silver': 1.25 },
  drillPerHole: 0.35,
  testFeePerBoard: 1.2,
  expediteMultiplier: { 2: 1.6, 3: 1.3, 5: 1, 7: 0.92, 10: 0.85 },
  quantityDiscount: [ { min: 500, rate: 0.7 }, { min: 100, rate: 0.8 }, { min: 50, rate: 0.88 }, { min: 20, rate: 0.94 }, { min: 10, rate: 1 }, { min: 1, rate: 1.05 } ],
  maxBoardMm: 600,
  currency: 'CNY',
  usdRate: 7.2,
}

const SURFACE_LABELS = {
  HASL: '有铅喷锡（HASL）',
  'LeadFree-HASL': '无铅喷锡',
  ENIG: '沉金（ENIG）',
  OSP: 'OSP',
  'Immersion-Silver': '沉银',
}

function num(value, fallback) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round2(value) {
  return Math.round(value * 100) / 100
}

function pickQuantityRate(qty, table) {
  const sorted = table.slice().sort((a, b) => b.min - a.min)
  for (const row of sorted) if (qty >= row.min) return row.rate
  return sorted[sorted.length - 1].rate
}

function pickExpedite(days, table) {
  const sorted = Object.keys(table).map(Number).sort((a, b) => a - b)
  for (const key of sorted) if (days <= key) return { days: key, multiplier: table[key] }
  return { days: sorted[sorted.length - 1], multiplier: table[sorted[sorted.length - 1]] }
}

/**
 * 由工程尺寸与工艺参数生成报价。
 * @param {Record<string, unknown>} input 覆盖参数（数量/层数/板厚/铜厚/表面处理/交期等）
 * @param {Record<string, unknown>} [options] { rates, currency }
 * @returns 报价对象（schema fabbox-pcb/quote@1）
 */
export function buildQuote(input, options = {}) {
  const rates = { ...DEFAULT_RATES, ...(options.rates || {}) }
  const warnings = []
  const widthMm = num(input.widthMm, 0)
  const heightMm = num(input.heightMm, 0)
  const layers = Math.max(1, Math.round(num(input.layers, 2)))
  const qty = Math.max(1, Math.round(num(input.qty, 10)))
  const thicknessMm = num(input.thicknessMm, 1.6)
  const copperOz = num(input.copperOz, 1)
  const holes = Math.max(0, Math.round(num(input.holes, 0)))
  const smtPads = Math.max(0, Math.round(num(input.smtPads, 0)))
  const leadTimeDays = Math.max(1, Math.round(num(input.leadTimeDays, 5)))
  const surface = SURFACE_LABELS[input.surface] ? input.surface : 'HASL'

  if (!(widthMm > 0) || !(heightMm > 0)) throw new Error('报价缺少有效的板宽/板高（mm）')
  if (widthMm > rates.maxBoardMm || heightMm > rates.maxBoardMm) {
    warnings.push('板尺寸超过 ' + rates.maxBoardMm + ' mm：常规快板产线可能拒单，需按大板/特殊工艺询价。')
  }
  if (layers > 32) warnings.push('层数 ' + layers + ' 超过常规多层板范围，报价仅作量级参考。')

  const areaM2 = (widthMm * heightMm) / 1e6
  const copperKey = copperOz <= 1 ? 1 : copperOz <= 2 ? 2 : 3
  const copperMultiplier = (rates.copperOzMultiplier || {})[copperKey] ?? 1.2
  const surfaceMultiplier = (rates.surfaceMultiplier || {})[surface] ?? 1.1
  const expedite = pickExpedite(leadTimeDays, rates.expediteMultiplier || { 5: 1 })
  const quantityRate = pickQuantityRate(qty, rates.quantityDiscount || [{ min: 1, rate: 1 }])

  const engineering = rates.engineeringFee + Math.max(0, layers - 2) * rates.engineeringFeePerExtraLayer
  const material = areaM2 * layers * rates.materialPerM2PerLayer * copperMultiplier * surfaceMultiplier
  const drill = holes * rates.drillPerHole
  const test = qty * rates.testFeePerBoard + (smtPads > 0 ? smtPads * 0.06 : 0)
  const subtotal = (engineering + material + drill + test) * expedite.multiplier
  const total = round2(subtotal * quantityRate)
  const unitPrice = round2(total / qty)
  const currency = String(options.currency || rates.currency || 'CNY').toUpperCase()
  const rate = currency === 'USD' ? 1 / rates.usdRate : 1

  const lines = [
    { key: 'engineering', label: '工程费', amount: round2(engineering * rate), detail: '一次性工程费，' + layers + ' 层' },
    { key: 'material', label: '板材与开料', amount: round2(material * rate), detail: areaM2.toFixed(4) + ' m² × ' + layers + ' 层' },
    { key: 'drill', label: '钻孔', amount: round2(drill * rate), detail: holes + ' 孔' },
    { key: 'test', label: '测试与检测', amount: round2(test * rate), detail: '飞针/测试架按 ' + qty + ' 片' + (smtPads > 0 ? '，贴片点 ' + smtPads : '') },
  ]
  if (expedite.multiplier !== 1) {
    lines.push({ key: 'expedite', label: '交期系数', amount: round2((engineering + material + drill + test) * (expedite.multiplier - 1) * rate), detail: expedite.days + ' 天档 × ' + expedite.multiplier })
  }
  if (quantityRate !== 1) {
    lines.push({ key: 'discount', label: quantityRate < 1 ? '批量折扣' : '小批量加价', amount: round2((subtotal - subtotal * quantityRate) * rate), detail: '数量折扣系数 × ' + quantityRate })
  }

  return {
    schema: SCHEMA,
    inputs: {
      widthMm: round2(widthMm), heightMm: round2(heightMm), layers, qty, thicknessMm,
      copperOz, surface, surfaceLabel: SURFACE_LABELS[surface], leadTimeDays, holes, smtPads,
    },
    lines,
    total: round2(total * rate),
    unitPrice: round2(unitPrice * rate),
    currency,
    assumptions: [
      '按板框外接矩形 ' + round2(widthMm) + ' × ' + round2(heightMm) + ' mm、' + layers + ' 层、' + qty + ' 片估算',
      '板材 FR-4、板厚 ' + thicknessMm + ' mm、铜厚 ' + copperOz + ' oz、表面处理 ' + SURFACE_LABELS[surface],
      currency === 'USD' ? '美元按 1 USD = ' + rates.usdRate + ' CNY 折算' : '人民币计价',
    ],
    notes: ['规则化工程估算，不构成厂商正式报价；打样/批量以实际询价与工艺评审为准。'],
    warnings,
  }
}

/**
 * 从工程模型推导报价默认参数（尺寸、层数、孔数、贴片点数）。
 * @param {Record<string, unknown>} model PcbProjectModel
 * @returns 报价输入默认值
 */
export function quoteInputsFromModel(model) {
  const board = (model && model.board) || {}
  const bbox = board.bbox || {}
  const stats = board.stats || {}
  const pcb = (model && model.pcb) || {}
  const pins = Array.isArray(pcb.pins) ? pcb.pins : []
  const smtPads = pins.filter((pin) => pin && pin.drill === 0).length
  return {
    widthMm: round2(num(bbox.w, 0)),
    heightMm: round2(num(bbox.h, 0)),
    layers: Math.round(num(board.copperLayerCount, 2)),
    thicknessMm: num(board.thicknessMm, 1.6),
    holes: Math.round(num(stats.drillCount, 0)),
    smtPads,
  }
}
