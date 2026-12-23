/**
 * 包装成本：BOM、工序计划与规则报价。
 *
 * 报价按「明细行 → 分类合计 → 总价」三层组织：每行金额保留 2 位小数，
 * 分类合计等于该组行金额之和，总价等于分类合计之和，保证报告、CSV 与
 * .pack 预览口径一致。含税价、不含税价与一次性工装摊销分别标注口径。
 */
import * as catalogModule from './catalog.js'
import { buildPrinting } from './printing.js'

const GROUP_ORDER = [
  { id: 'material', name: '材料费' },
  { id: 'printing', name: '印刷费' },
  { id: 'finishing', name: '表面整饰' },
  { id: 'tooling', name: '刀模与版费' },
  { id: 'labor', name: '后道工时' },
  { id: 'packaging', name: '包装材料' },
  { id: 'freight', name: '运费' },
  { id: 'management', name: '管理费' },
  { id: 'profit', name: '利润' },
  { id: 'tax', name: '增值税' },
]
const GROUP_NAMES = {
  material: '材料费',
  printing: '印刷费',
  finishing: '表面整饰',
  tooling: '刀模与版费',
  labor: '后道工时',
  packaging: '包装材料',
  freight: '运费',
  management: '管理费',
  profit: '利润',
  tax: '增值税',
}
const CATEGORY_NAMES = {
  board: '纸板',
  stock: '承印材料',
  ink: '油墨',
  plate: '印版',
  die: '刀模',
  finishing: '表面整饰',
  packaging: '包装材料',
  consumable: '辅料',
}
const CARTON_PIECES = { 'folding-carton': 500, corrugated: 20, flexible: 1000, label: 10000, commercial: 1000 }
const GLUE_GRAMS_PER_PIECE = { 'folding-carton': 0.5, corrugated: 2.5 }
const GLUE_PRICE_CNY_PER_KG = { 'folding-carton': 28, corrugated: 6 }
const CARTON_WEIGHT_KG = 0.85
const TOOLING_AMORTIZE_MIN_QUANTITY = 1000
const FREIGHT_MIN_CHARGE_CNY = 0

const LABOR_LINES = [
  { key: 'prepress', name: '印前与制版工时', ids: ['prepress', 'plate-making'] },
  { key: 'die-cutting', name: '模切开槽工时', ids: ['die-cutting'] },
  { key: 'gluing', name: '糊盒/粘箱工时', ids: ['gluing', 'bundling'] },
  { key: 'film', name: '复合与制袋工时', ids: ['laminating', 'bag-making'] },
  { key: 'slitting', name: '分切与复卷工时', ids: ['slitting', 'rewinding'] },
  { key: 'kiss-cut', name: '半穿模切与排废工时', ids: ['kiss-cut'] },
  { key: 'trimming', name: '裁切与折页工时', ids: ['trimming', 'rounding', 'folding'] },
  { key: 'packing', name: '检验包装工时', ids: ['packing'] },
  { key: 'other', name: '其他工时', ids: [] },
]

const STEP_HOURS = {
  prepressSetup: 0.2,
  prepressPerColor: 0.05,
  prepressRunBase: 0.3,
  plateSetup: 0.15,
  platePerPlate: 0.12,
  surfaceSetupPerFinishing: 0.2,
  surfaceAreaPerHour: 2500,
  surfacePiecesPerHour: 25000,
  dieCutSheetsPerHour: 3000,
  dieCutSetupHours: 0.8,
  corrugatedDieCutSheetsPerHour: 2500,
  corrugatedDieCutSetupHours: 1,
  gluePiecesPerHour: 6000,
  glueSetupHours: 0.6,
  bundleSheetsPerHour: 4000,
  bundleSetupHours: 0.5,
  packPiecesPerHour: 1500,
  packSetupHours: 0.3,
}

function resolveCatalog(catalog) {
  return catalog && typeof catalog.getBoard === 'function' ? catalog : catalogModule
}

function toNumber(value, fallback) {
  const parsed = Number(value)
  if (Number.isFinite(parsed)) return parsed
  return Number.isFinite(fallback) ? fallback : 0
}

function roundTo(value, digits) {
  const factor = 10 ** (Number.isFinite(digits) ? digits : 2)
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return 0
  return Math.round(parsed * factor) / factor
}

function round2(value) {
  return roundTo(value, 2)
}

function round3(value) {
  return roundTo(value, 3)
}

function round4(value) {
  return roundTo(value, 4)
}

function round6(value) {
  return roundTo(value, 6)
}

function sumBy(items, pick) {
  let total = 0
  for (const item of items) total += toNumber(pick(item), 0)
  return total
}

function textOf(value, fallback) {
  const text = String(value === undefined || value === null ? '' : value).trim()
  return text || (fallback === undefined ? '' : fallback)
}

function ensurePrinting({ box, spec, imposition, printing, catalog }) {
  if (printing && typeof printing === 'object' && printing.method) return printing
  return buildPrinting({ box, spec, imposition, catalog })
}

/** 三个入口共用的计费上下文：面积、张数、重量、工装面积与费率都只算一次。 */
function billingContext({ box, spec, imposition, printing, catalog }) {
  const cat = resolveCatalog(catalog)
  const input = spec && typeof spec === 'object' ? spec : {}
  const boxData = box && typeof box === 'object' ? box : {}
  const printData = ensurePrinting({ box, spec, imposition, printing, catalog: cat })
  const plan = printing && typeof printing === 'object' ? printing : printData
  const family = String(input.family || boxData.family || 'folding-carton')
  const quantity = Math.max(1, Math.round(toNumber(input.quantity, 1000)))
  const methodId = String(plan.method || 'offset')
  const method = cat.getPrintMethod(methodId) || (cat.PRINT_METHODS ? Object.values(cat.PRINT_METHODS)[0] : null)
  const region = cat.getRegion(input.region) || cat.getRegion(cat.RATE_DEFAULTS && cat.RATE_DEFAULTS.region) || {
    id: 'other',
    name: '其他地区',
    laborHourCny: 65,
    printHourCny: 620,
    dieBaseCny: 900,
    dieCnyPerM2: 4000,
    freightCnyPerKg: 1.5,
    packagingCnyPerCarton: 2.5,
    managementPct: 8,
    profitPct: 12,
    taxPct: 13,
    quoteValidityDays: 15,
  }
  const board = cat.getBoard(input.boardId) || null
  const sheet = imposition && imposition.printSheet ? imposition.printSheet : {}
  let sheetAreaM2 = toNumber(imposition && imposition.sheetAreaM2, 0)
  if (sheetAreaM2 <= 0) sheetAreaM2 = (toNumber(sheet.widthMm) * toNumber(sheet.heightMm)) / 1000000
  if (!(sheetAreaM2 > 0)) sheetAreaM2 = 0.5
  const ups = Math.max(1, Math.round(toNumber(imposition && imposition.ups, 1)))
  let printedSheets = Math.round(toNumber(plan.run && plan.run.sheets, 0))
  if (printedSheets <= 0) printedSheets = Math.round(toNumber(imposition && imposition.grossSheets, 0))
  if (printedSheets <= 0) printedSheets = Math.round(toNumber(imposition && imposition.sheetsRequired, 0))
  if (printedSheets <= 0) printedSheets = Math.ceil(quantity / ups)
  const makeReadySheets = Math.max(0, Math.round(toNumber(plan.makeReady && plan.makeReady.sheets, 0)))
  const totalSheets = printedSheets + makeReadySheets
  const boardPricePerM2 = cat.boardPricePerM2 ? toNumber(cat.boardPricePerM2(board), 0) : toNumber(board && board.priceCnyPerM2, 0)
  const boardWeightKgPerM2 = cat.boardWeightKgPerM2 ? toNumber(cat.boardWeightKgPerM2(board), 0) : toNumber(board && board.gsm, 0) / 1000
  const roll = imposition?.roll
  const boardAreaM2 = round3(printedSheets * sheetAreaM2)
  let dielineAreaM2 = (toNumber(imposition && imposition.dielineWidthMm, 0) * toNumber(imposition && imposition.dielineHeightMm, 0)) / 1000000
  if (!(dielineAreaM2 > 0)) dielineAreaM2 = toNumber(boxData.flat && boxData.flat.metrics && boxData.flat.metrics.dielineAreaMm2, 0) / 1000000
  if (!(dielineAreaM2 > 0)) dielineAreaM2 = toNumber(imposition && imposition.pieceAreaM2, 0)
  if (!(dielineAreaM2 > 0)) dielineAreaM2 = sheetAreaM2 / ups
  const pieceAreaM2 = toNumber(imposition && imposition.pieceAreaM2, 0) > 0 ? toNumber(imposition.pieceAreaM2, 0) : dielineAreaM2
  const colorTotal = Math.max(0, Math.round(toNumber(plan.colors && plan.colors.total, 0)))
  const plateCount = Math.max(0, Math.round(toNumber(plan.colors && plan.colors.plateCount, 0)))
  const finishings = Array.isArray(plan.finishing) ? plan.finishing : []
  const rules = cat.COST_RULES
  let dieCostCny = round2(toNumber(region.dieBaseCny, 900) + dielineAreaM2 * toNumber(region.dieCnyPerM2, 4000))
  if (family === 'label') dieCostCny = round2(rules.labelDieBaseCny + sheetAreaM2 * rules.labelDieCnyPerM2)
  if (family === 'flexible') dieCostCny = 0
  if (family === 'commercial') dieCostCny = input.style === 'card' && input.cornerRadiusMm > 0 ? rules.roundCornerToolCny : 0
  const piecesPerParent = Math.max(1, Math.round(toNumber(imposition && imposition.piecesPerParent, 1)))
  const parentSheets = Math.max(1, Math.ceil(totalSheets / piecesPerParent))
  const parent = imposition && imposition.parent ? imposition.parent : {}
  const parentAreaM2 = (toNumber(parent.widthMm, 0) * toNumber(parent.heightMm, 0)) / 1000000
  const piecesPerCarton = CARTON_PIECES[family] || 200
  const packagingLossPct = toNumber(cat.COST_RULES && cat.COST_RULES.packagingLossPct, 0.01) * 100
  const cartonCount = Math.max(1, Math.ceil((quantity / piecesPerCarton) * (1 + packagingLossPct / 100)))
  const linerAreaM2 = family === 'label' ? Math.max(0, roll.laneWidthMm * roll.pitchMm / 1e6 - pieceAreaM2) : 0
  const finishedWeightKg = round3(quantity * (pieceAreaM2 * boardWeightKgPerM2 + linerAreaM2 * (board?.linerGsm || 0) / 1000))
  const freightWeightKg = round3(finishedWeightKg + cartonCount * CARTON_WEIGHT_KG)
  const glueGrams = quantity * (GLUE_GRAMS_PER_PIECE[family] || 1)
  const gluePrice = GLUE_PRICE_CNY_PER_KG[family] || 20
  return {
    cat,
    roll,
    rules,
    family,
    input,
    plan,
    method,
    methodId,
    region,
    board,
    quantity,
    sheetAreaM2,
    ups,
    printedSheets,
    makeReadySheets,
    totalSheets,
    boardPricePerM2,
    boardWeightKgPerM2,
    boardAreaM2,
    dielineAreaM2,
    pieceAreaM2,
    colorTotal,
    plateCount,
    finishings,
    dieCostCny,
    piecesPerParent,
    parentSheets,
    parentAreaM2,
    piecesPerCarton,
    cartonCount,
    finishedWeightKg,
    freightWeightKg,
    glueGrams,
    gluePrice,
    toolingMinQuantity: toNumber(cat.COST_RULES && cat.COST_RULES.toolingAmortizeMinQty, TOOLING_AMORTIZE_MIN_QUANTITY),
    packagingLossPct,
    sheetText: toNumber(sheet.widthMm) > 0 ? toNumber(sheet.widthMm) + '×' + toNumber(sheet.heightMm) + ' mm' : '未指定纸张',
    parentText: toNumber(parent.widthMm) > 0 ? toNumber(parent.widthMm) + '×' + toNumber(parent.heightMm) + ' mm' : '未指定全张',
  }
}

function bomRow(row) {
  return {
    seq: 0,
    id: String(row.id || ''),
    category: String(row.category || 'material'),
    categoryName: CATEGORY_NAMES[String(row.category || '')] || '物料',
    name: String(row.name || ''),
    spec: String(row.spec || ''),
    unit: String(row.unit || '项'),
    quantity: round3(toNumber(row.quantity, 0)),
    unitPriceCny: round4(toNumber(row.unitPriceCny, 0)),
    amountCny: round2(toNumber(row.amountCny, 0)),
    note: String(row.note || ''),
  }
}

/** BOM：纸板、油墨、印版、刀模、表面整饰、包装与糊盒辅料。 */
export function buildBom({ box, spec, imposition, printing, catalog } = {}) {
  const context = billingContext({ box, spec, imposition, printing, catalog })
  const { roll, rules, family } = context
  const stock = roll || family === 'commercial' ? 'stock' : 'board'
  const rows = []
  const boardName = String((context.board && context.board.name) || context.input.boardName || '纸板')
  if (context.boardAreaM2 > 0 && context.boardPricePerM2 > 0) {
    rows.push(bomRow({
      id: 'board-main',
      category: stock,
      name: boardName,
      spec: roll ? roll.webWidthMm + ' mm × ' + roll.runLengthM + ' m' : context.sheetText + ' / ' + context.parentText,
      unit: 'm²',
      quantity: context.boardAreaM2,
      unitPriceCny: context.boardPricePerM2,
      amountCny: round2(context.boardAreaM2 * context.boardPricePerM2),
      note: roll ? '按运行米数计，含损耗和修边，调机另列。' : '含放数损耗的印刷用纸 ' + context.printedSheets + ' 张 × ' + round4(context.sheetAreaM2) + ' m²，含调机约需全张 ' + context.parentSheets + ' 张。',
    }))
    if (context.makeReadySheets > 0) {
      const area = round3(context.makeReadySheets * context.sheetAreaM2)
      rows.push(bomRow({
        id: 'board-makeready',
        category: stock,
        name: boardName + (roll ? '（调机料）' : '（过版纸）'),
        spec: context.sheetText,
        unit: 'm²',
        quantity: area,
        unitPriceCny: context.boardPricePerM2,
        amountCny: round2(area * context.boardPricePerM2),
        note: roll ? '调机与套准用料 ' + roll.setupLengthM + ' m。' : '调机与套准用纸 ' + context.makeReadySheets + ' 张，计入一次性损耗。',
      }))
    }
  }
  const ink = context.plan.ink || {}
  if (toNumber(ink.grams, 0) > 0) {
    const grams = round3(toNumber(ink.grams, 0))
    rows.push(bomRow({
      id: 'ink',
      category: 'ink',
      name: '油墨 / 墨粉',
      spec: '平均覆盖率 ' + roundTo(toNumber(ink.coveragePct, 0), 1) + '%',
      unit: 'kg',
      quantity: round3(grams / 1000),
      unitPriceCny: toNumber(context.method && context.method.inkCostCnyPerKg, 0),
      amountCny: round2(toNumber(ink.costCny, 0)),
      note: textOf(ink.note, '按印刷面积与覆盖率估算。'),
    }))
  }
  if (context.plateCount > 0) {
    const plateCost = toNumber(context.method && context.method.plateCostCny, 0)
    rows.push(bomRow({
      id: 'plate',
      category: 'plate',
      name: context.methodId === 'gravure' ? '凹印版辊' : context.methodId === 'offset' ? '胶印版' : '柔性印版',
      spec: String(context.plan.methodName || context.methodId),
      unit: context.methodId === 'gravure' ? '支' : '块',
      quantity: context.plateCount,
      unitPriceCny: plateCost,
      amountCny: round2(context.plateCount * plateCost),
      note: '按 ' + context.colorTotal + ' 色、' + (context.plan.passes || 1) + ' 面计算；一次性工装，计入本单。',
    }))
  }
  if (family === 'label') {
    const cores = Math.ceil(context.quantity / rules.labelsPerRoll)
    rows.push(bomRow({
      id: 'core', category: 'packaging', name: '复卷卷芯', spec: '每卷 ' + rules.labelsPerRoll + ' 枚',
      unit: '个', quantity: cores, unitPriceCny: rules.labelCoreCny, amountCny: cores * rules.labelCoreCny,
      note: '按参考枚数估算，卷芯内径、最大卷径及尾卷数量需与贴标机确认。',
    }))
  }
  if (family === 'flexible') {
    const layers = context.board.plies - 1
    const area = round3(context.totalSheets * context.sheetAreaM2 * layers)
    rows.push(bomRow({
      id: 'lamination', category: 'consumable', name: '复合胶黏剂', spec: layers + ' 道复合',
      unit: 'm²', quantity: area, unitPriceCny: rules.laminationCnyPerM2, amountCny: area * rules.laminationCnyPerM2,
      note: '按含损耗膜面积及复合道数估算，胶量及熟化条件需确认。',
    }))
    if (spec.style === 'zipper-pouch') {
      const lengthM = round3(roll.runLengthM * roll.lanes)
      rows.push(bomRow({
        id: 'zipper', category: 'consumable', name: '自封拉链', spec: '热封层 ' + context.board.sealLayer,
        unit: 'm', quantity: lengthM, unitPriceCny: rules.zipperCnyPerM, amountCny: lengthM * rules.zipperCnyPerM,
        note: '按各道连续走料长度估算，核对链条与热封层兼容性。',
      }))
    }
  } else if (context.dieCostCny > 0 && (family === 'commercial' || family === 'label')) {
    rows.push(bomRow({
      id: 'die', category: 'die', name: roll ? '标签半穿刀模' : '圆角刀具',
      spec: roll ? '单版周 ' + round4(context.sheetAreaM2) + ' m²' : '半径 ' + spec.cornerRadiusMm + ' mm',
      unit: '套', quantity: 1, unitPriceCny: context.dieCostCny, amountCny: context.dieCostCny,
      note: roll ? '按单版周面积估算，底纸需保留。' : '参考刀具费，已有刀具可复核减免。',
    }))
  } else if (context.dieCostCny > 0) rows.push(bomRow({
    id: 'die',
    category: 'die',
    name: '刀模（含压痕线）',
    spec: '刀模面积 ' + round3(context.dielineAreaM2) + ' m²',
    unit: '套',
    quantity: 1,
    unitPriceCny: context.dieCostCny,
    amountCny: context.dieCostCny,
    note: '按 ' + textOf(context.region.name, '地区') + ' 地区刀模基价 ' + toNumber(context.region.dieBaseCny, 0) + ' 元 + 面积 × ' + toNumber(context.region.dieCnyPerM2, 0) + ' 元/m² 估算，不含桥位与弹片设计。',
  }))
  for (const finishing of context.finishings) {
    const quantity = Math.max(0.001, toNumber(finishing.quantity, 0))
    rows.push(bomRow({
      id: 'finishing-' + String(finishing.id || ''),
      category: 'finishing',
      name: String(finishing.name || finishing.id || '表面整饰'),
      spec: String(context.plan.methodName || '') + ' · ' + (textOf(finishing.unit, '') || '项'),
      unit: textOf(finishing.unit, '项'),
      quantity,
      unitPriceCny: round4(toNumber(finishing.amountCny, 0) / quantity),
      amountCny: round2(toNumber(finishing.amountCny, 0)),
      note: textOf(finishing.note, '') + '；一次性版费 ' + round2(toNumber(finishing.setupCny, 0)) + ' 元另计。',
    }))
  }
  rows.push(bomRow({
    id: 'carton',
    category: 'packaging',
    name: '外箱 / 包装袋',
    spec: '每箱约 ' + context.piecesPerCarton + ' 件',
    unit: '个',
    quantity: context.cartonCount,
    unitPriceCny: toNumber(context.region.packagingCnyPerCarton, 2.5),
    amountCny: round2(context.cartonCount * toNumber(context.region.packagingCnyPerCarton, 2.5)),
    note: '含 ' + round2(context.packagingLossPct) + '% 包装损耗。',
  }))
  const glueKg = context.glueGrams / 1000
  if (GLUE_GRAMS_PER_PIECE[context.family]) rows.push(bomRow({
    id: 'glue',
    category: 'consumable',
    name: context.family === 'corrugated' ? '淀粉胶 / 打包带' : '糊盒胶',
    spec: '按每件 ' + (GLUE_GRAMS_PER_PIECE[context.family] || 1) + ' g 估算',
    unit: 'kg',
    quantity: round3(glueKg),
    unitPriceCny: context.gluePrice,
    amountCny: round2(glueKg * context.gluePrice),
    note: '辅料按经验耗量估算，未含洗机溶剂。',
  }))
  let seq = 0
  for (const row of rows) {
    seq += 1
    row.seq = seq
  }
  return rows
}

function templateList(context) {
  const templates = context.cat.getProcessTemplate ? context.cat.getProcessTemplate(context.family) : []
  if (Array.isArray(templates) && templates.length > 0) return templates
  return [
    { id: 'prepress', name: '文件检查与拼版', department: '印前', description: '检查印刷文件并输出拼版。' },
    { id: 'printing', name: '印刷', department: '印刷', description: '按印刷方式上机。' },
    { id: 'die-cutting', name: '模切压痕', department: '模切', description: '模切外形与压痕线。' },
    { id: 'gluing', name: '糊盒', department: '糊盒', description: '粘口涂胶折合成型。' },
    { id: 'packing', name: '检验包装', department: '包装', description: '抽检计数装箱。' },
  ]
}

function processRow({ seq, template, setupHours, runHours, quantity, rateCnyPerHour, amountCny, costKind, note }) {
  const setup = round2(Math.max(0, setupHours))
  const run = round2(Math.max(0, runHours))
  return {
    seq,
    id: String(template.id || 'step-' + seq),
    name: String(template.name || template.id || '工序'),
    department: String(template.department || '车间'),
    description: String(template.description || ''),
    setupHours: setup,
    runHours: run,
    hours: round2(setup + run),
    quantity: String(quantity || ''),
    rateCnyPerHour: round2(toNumber(rateCnyPerHour, 0)),
    amountCny: round2(amountCny),
    costKind: String(costKind || 'labor'),
    note: String(note || ''),
  }
}

/** 工序计划：模板来自 data/processes.json，工时与金额按印刷方案与费率换算。 */
export function buildProcessPlan({ box, spec, imposition, printing, catalog } = {}) {
  const context = billingContext({ box, spec, imposition, printing, catalog })
  const plan = context.plan
  const laborRate = toNumber(context.region.laborHourCny, 65)
  const pressRate = toNumber(context.region.printHourCny, 620)
  if (context.roll || context.family === 'commercial') {
    return plan.steps.map((step) => {
      const setupHours = step.setupHours
      let values = { setupHours, runHours: step.hours - setupHours, rateCnyPerHour: laborRate, amountCny: step.hours * laborRate, costKind: 'labor' }
      if (step.id === 'printing') {
        values = { setupHours: plan.makeReady.hours, runHours: plan.run.hours, rateCnyPerHour: pressRate, amountCny: plan.makeReady.costCny + plan.run.costCny, costKind: 'press' }
      } else if (step.id === 'surface') {
        values = { ...values, rateCnyPerHour: 0, amountCny: sumBy(context.finishings, (item) => item.amountCny + item.setupCny), costKind: 'finishing' }
      }
      return processRow({ seq: step.seq, template: step, quantity: step.quantity, note: step.note, ...values })
    })
  }
  const templates = templateList(context)
  const rows = []
  let seq = 0
  for (const template of templates) {
    if (plan.blank && ['plate-making', 'printing'].includes(template.id)) continue
    seq += 1
    const id = String(template.id || 'step-' + seq)
    if (id === 'prepress') {
      const setupHours = STEP_HOURS.prepressSetup
      const runHours = STEP_HOURS.prepressRunBase + STEP_HOURS.prepressPerColor * context.colorTotal
      const hours = setupHours + runHours
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: '1 套',
        rateCnyPerHour: laborRate,
        amountCny: hours * laborRate,
        costKind: 'labor',
        note: '检查出血/安全线/颜色/字体并输出拼版与刀模文件。',
      }))
      continue
    }
    if (id === 'plate-making') {
      const isDigital = context.methodId === 'digital'
      const setupHours = isDigital ? 0 : STEP_HOURS.plateSetup
      const runHours = isDigital ? 0 : STEP_HOURS.platePerPlate * context.plateCount
      const hours = setupHours + runHours
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: isDigital ? '0 块' : context.plateCount + ' 块',
        rateCnyPerHour: laborRate,
        amountCny: hours * laborRate,
        costKind: 'labor',
        note: isDigital ? '数字印刷无需 CTP 制版，本工序跳过。' : 'CTP 出版与专色版，含上机装版前的版材检查。',
      }))
      continue
    }
    if (id === 'printing') {
      const setupHours = toNumber(plan.makeReady && plan.makeReady.hours, 0)
      const runHours = toNumber(plan.run && plan.run.hours, 0)
      const amount = toNumber(plan.makeReady && plan.makeReady.costCny, 0) + toNumber(plan.run && plan.run.costCny, 0)
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: context.printedSheets + ' 张',
        rateCnyPerHour: pressRate,
        amountCny: amount,
        costKind: 'press',
        note: '含调机过版与运行；印刷方式' + String(plan.methodName || context.methodId) + '。',
      }))
      continue
    }
    if (id === 'surface') {
      const count = context.finishings.length
      const setupHours = count > 0 ? STEP_HOURS.surfaceSetupPerFinishing * count : 0
      const runHours = count > 0 ? (context.printedSheets * context.sheetAreaM2) / STEP_HOURS.surfaceAreaPerHour + context.quantity / STEP_HOURS.surfacePiecesPerHour : 0
      const amount = count > 0 ? sumBy(context.finishings, (item) => toNumber(item.amountCny, 0) + toNumber(item.setupCny, 0)) : 0
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: count + ' 项',
        rateCnyPerHour: 0,
        amountCny: amount,
        costKind: 'finishing',
        note: count > 0 ? '运行费与一次性版费按表面整饰明细计价，本行工时仅用于排产。' : '未选择表面整饰，本工序跳过。',
      }))
      continue
    }
    if (id === 'die-cutting') {
      const corrugated = context.family === 'corrugated'
      const setupHours = corrugated ? STEP_HOURS.corrugatedDieCutSetupHours : STEP_HOURS.dieCutSetupHours
      const runHours = context.printedSheets / (corrugated ? STEP_HOURS.corrugatedDieCutSheetsPerHour : STEP_HOURS.dieCutSheetsPerHour)
      const hours = setupHours + runHours
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: context.printedSheets + ' 张',
        rateCnyPerHour: laborRate,
        amountCny: hours * laborRate,
        costKind: 'labor',
        note: '模切外形、压痕线、插口与清废；按每小时 ' + (corrugated ? STEP_HOURS.corrugatedDieCutSheetsPerHour : STEP_HOURS.dieCutSheetsPerHour) + ' 张估算。',
      }))
      continue
    }
    if (id === 'gluing' || id === 'bundling') {
      const isBundle = id === 'bundling'
      const setupHours = isBundle ? STEP_HOURS.bundleSetupHours : STEP_HOURS.glueSetupHours
      const runHours = isBundle ? context.printedSheets / STEP_HOURS.bundleSheetsPerHour : context.quantity / STEP_HOURS.gluePiecesPerHour
      const hours = setupHours + runHours
      const amount = hours * laborRate
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: isBundle ? context.printedSheets + ' 张' : context.quantity + ' 件',
        rateCnyPerHour: laborRate,
        amountCny: amount,
        costKind: 'labor',
        note: isBundle ? '粘箱/钉箱后按运输要求打捆。' : '粘口涂胶、折叠成型，检查粘接强度与方正度。',
      }))
      continue
    }
    if (id === 'packing') {
      const setupHours = STEP_HOURS.packSetupHours
      const runHours = context.quantity / STEP_HOURS.packPiecesPerHour
      const hours = setupHours + runHours
      rows.push(processRow({
        seq, template, setupHours, runHours,
        quantity: context.quantity + ' 件',
        rateCnyPerHour: laborRate,
        amountCny: hours * laborRate,
        costKind: 'labor',
        note: '按 AQL 抽检，计数装袋/装箱，贴标入库。',
      }))
      continue
    }
    const setupHours = 0.2
    const runHours = 0.3
    rows.push(processRow({
      seq, template, setupHours, runHours,
      quantity: '1 批',
      rateCnyPerHour: laborRate,
      amountCny: (setupHours + runHours) * laborRate,
      costKind: 'labor',
      note: '通用工序，按经验工时估算。',
    }))
  }
  return rows
}

function costLine({ id, group, name, quantity, unit, unitPriceCny, amountCny, note }) {
  return {
    id: String(id),
    group: String(group),
    groupName: GROUP_NAMES[String(group)] || String(group),
    name: String(name),
    quantity: round4(toNumber(quantity, 0)),
    unit: String(unit || '项'),
    unitPriceCny: round4(toNumber(unitPriceCny, 0)),
    amountCny: round2(toNumber(amountCny, 0)),
    note: String(note || ''),
  }
}

function quoteNumber(context) {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const stamp = String(now.getFullYear()) + month + day
  const seed = [context.input.style, context.input.boardId, context.quantity, context.colorTotal, context.methodId, context.input.region].join('|')
  let hash = 5381
  for (let index = 0; index < seed.length; index += 1) {
    hash = ((hash * 33) ^ seed.charCodeAt(index)) >>> 0
  }
  return 'PK-' + stamp + '-' + String(hash % 10000).padStart(4, '0')
}

function laborRateForRow(row, rate) {
  return toNumber(row.rateCnyPerHour, 0) > 0 ? toNumber(row.rateCnyPerHour, 0) : rate
}

function resolveRowKind(row) {
  if (row && row.costKind) return String(row.costKind)
  if (row && row.id === 'printing') return 'press'
  if (row && row.id === 'surface') return 'finishing'
  return 'labor'
}

function groupFor(row) {
  for (const item of LABOR_LINES) {
    if (item.ids.includes(String(row.id))) return item.key
  }
  return 'other'
}

function buildLaborLines(context, processRows, laborRate) {
  const buckets = new Map()
  for (const item of LABOR_LINES) buckets.set(item.key, { id: item.key, name: item.name, hours: 0, amountCny: 0, rows: [] })
  for (const row of processRows) {
    if (resolveRowKind(row) !== 'labor') continue
    const key = groupFor(row)
    if (!buckets.has(key)) buckets.set(key, { id: key, name: '其他工时', hours: 0, amountCny: 0, rows: [] })
    const bucket = buckets.get(key)
    const hours = toNumber(row.hours, toNumber(row.setupHours, 0) + toNumber(row.runHours, 0))
    const amount = toNumber(row.amountCny, 0) > 0 ? toNumber(row.amountCny, 0) : hours * laborRateForRow(row, laborRate)
    bucket.hours += hours
    bucket.amountCny += amount
    bucket.rows.push(String(row.name || row.id || ''))
  }
  const lines = []
  for (const item of LABOR_LINES) {
    const bucket = buckets.get(item.key)
    if (!bucket || (bucket.hours <= 0 && bucket.amountCny <= 0)) continue
    const hours = round2(bucket.hours)
    const amount = round2(bucket.amountCny)
    lines.push(costLine({
      id: 'labor-' + item.key,
      group: 'labor',
      name: item.name,
      quantity: hours,
      unit: 'h',
      unitPriceCny: hours > 0 ? amount / hours : 0,
      amountCny: amount,
      note: '按' + textOf(context.region.name, '地区') + '人工费率 ' + laborRate + ' 元/小时估算；' + bucket.rows.filter(Boolean).join('、'),
    }))
  }
  return lines
}

/**
 * 规则报价：材料/印刷/整饰/刀模/版费/工时/包装/运费/管理/利润/税。
 * 所有分类合计都由明细行相加得到，总价为分类合计之和，保证金额自洽。
 */
export function buildCost({ box, spec, imposition, printing, bom, process, catalog } = {}) {
  const context = billingContext({ box, spec, imposition, printing, catalog })
  const cat = context.cat
  const plan = context.plan
  const bomRows = Array.isArray(bom) && bom.length > 0 ? bom : buildBom({ box, spec, imposition, printing: plan, catalog: cat })
  const processRows = Array.isArray(process) && process.length > 0 ? process : buildProcessPlan({ box, spec, imposition, printing: plan, catalog: cat })
  const laborRate = toNumber(context.region.laborHourCny, 65)
  const lines = []

  const materialRows = bomRows.filter((row) => row && ['board', 'stock', 'consumable'].includes(row.category))
  for (const row of materialRows) {
    lines.push(costLine({
      id: 'material-' + String(row.id || ''),
      group: 'material',
      name: String(row.name || ''),
      quantity: toNumber(row.quantity, 0),
      unit: String(row.unit || ''),
      unitPriceCny: toNumber(row.unitPriceCny, 0),
      amountCny: toNumber(row.amountCny, 0),
      note: String(row.note || ''),
    }))
  }
  if (materialRows.length === 0 && context.boardAreaM2 > 0 && context.boardPricePerM2 > 0) {
    const amount = round2(context.boardAreaM2 * context.boardPricePerM2)
    lines.push(costLine({
      id: 'material-board',
      group: 'material',
      name: String((context.board && context.board.name) || '纸板'),
      quantity: context.boardAreaM2,
      unit: 'm²',
      unitPriceCny: context.boardPricePerM2,
      amountCny: amount,
      note: '按印刷用纸面积 ' + round4(context.sheetAreaM2) + ' m² × ' + context.totalSheets + ' 张（含放数与过版纸）估算。',
    }))
  }

  const makeReady = plan.makeReady || {}
  const run = plan.run || {}
  if (!plan.blank) lines.push(costLine({
    id: 'printing-makeready',
    group: 'printing',
    name: '印刷调机与过版',
    quantity: toNumber(makeReady.hours, 0),
    unit: 'h',
    unitPriceCny: toNumber(plan.press && plan.press.hourRateCny, toNumber(context.region.printHourCny, 620)),
    amountCny: toNumber(makeReady.costCny, 0),
    note: (context.roll ? '调机卷材 ' + context.roll.setupLengthM + ' m' : '过版纸 ' + Math.round(toNumber(makeReady.sheets, 0)) + ' 张') + '已计入材料费。' + textOf(plan.reason, ''),
  }))
  if (!plan.blank) lines.push(costLine({
    id: 'printing-run',
    group: 'printing',
    name: '印刷运行',
    quantity: toNumber(run.hours, 0),
    unit: 'h',
    unitPriceCny: toNumber(plan.press && plan.press.hourRateCny, toNumber(context.region.printHourCny, 620)),
    amountCny: toNumber(run.costCny, 0),
    note: context.roll ? '按 ' + context.roll.runLengthM + ' m、' + plan.press.speedMPerMinute + ' m/min 估算。' : '按 ' + context.printedSheets + ' 张 × ' + (plan.passes || 1) + ' 面估算。',
  }))
  const inkRow = bomRows.find((row) => row && row.category === 'ink')
  if (inkRow) {
    lines.push(costLine({
      id: 'printing-ink',
      group: 'printing',
      name: '油墨 / 墨粉',
      quantity: toNumber(inkRow.quantity, 0),
      unit: String(inkRow.unit || 'kg'),
      unitPriceCny: toNumber(inkRow.unitPriceCny, 0),
      amountCny: toNumber(inkRow.amountCny, 0),
      note: String(inkRow.note || ''),
    }))
  }

  for (const finishing of context.finishings) {
    const quantity = Math.max(0.001, toNumber(finishing.quantity, 0))
    const amount = round2(toNumber(finishing.amountCny, 0))
    lines.push(costLine({
      id: 'finishing-' + String(finishing.id || ''),
      group: 'finishing',
      name: String(finishing.name || finishing.id || '表面整饰'),
      quantity,
      unit: String(finishing.unit || '项'),
      unitPriceCny: amount / quantity,
      amountCny: amount,
      note: String(finishing.note || '') + '；一次性版费另计入刀模与版费。',
    }))
  }

  const plateRows = bomRows.filter((row) => row && row.category === 'plate')
  if (plateRows.length > 0) {
    for (const row of plateRows) {
      lines.push(costLine({
        id: 'tooling-' + String(row.id || 'plate'),
        group: 'tooling',
        name: String(row.name || '印版'),
        quantity: toNumber(row.quantity, 0),
        unit: String(row.unit || '块'),
        unitPriceCny: toNumber(row.unitPriceCny, 0),
        amountCny: toNumber(row.amountCny, 0),
        note: String(row.note || ''),
      }))
    }
  }
  const dieRows = bomRows.filter((row) => row && row.category === 'die')
  if (dieRows.length > 0) {
    for (const row of dieRows) {
      lines.push(costLine({
        id: 'tooling-' + String(row.id || 'die'),
        group: 'tooling',
        name: String(row.name || '刀模'),
        quantity: toNumber(row.quantity, 1),
        unit: String(row.unit || '套'),
        unitPriceCny: toNumber(row.unitPriceCny, context.dieCostCny),
        amountCny: toNumber(row.amountCny, context.dieCostCny),
        note: String(row.note || ''),
      }))
    }
  }
  const finishingSetupCny = round2(sumBy(context.finishings, (item) => toNumber(item.setupCny, 0)))
  if (finishingSetupCny > 0) {
    lines.push(costLine({
      id: 'tooling-finishing-setup',
      group: 'tooling',
      name: '表面整饰一次性版费',
      quantity: 1,
      unit: '项',
      unitPriceCny: finishingSetupCny,
      amountCny: finishingSetupCny,
      note: '烫金版/UV 网版/凹凸版等一次性工装：' + context.finishings.map((item) => String(item.name || item.id)).join('、') + '。',
    }))
  }

  lines.push(...buildLaborLines(context, processRows, laborRate))

  const packagingRows = bomRows.filter((row) => row && row.category === 'packaging')
  for (const row of packagingRows) {
    lines.push(costLine({
      id: 'packaging-' + String(row.id || 'pack'),
      group: 'packaging',
      name: String(row.name || '包装材料'),
      quantity: toNumber(row.quantity, 0),
      unit: String(row.unit || '个'),
      unitPriceCny: toNumber(row.unitPriceCny, 0),
      amountCny: toNumber(row.amountCny, 0),
      note: String(row.note || ''),
    }))
  }

  const freightRate = toNumber(context.region.freightCnyPerKg, 1.2)
  const freightAmount = Math.max(FREIGHT_MIN_CHARGE_CNY, round2(context.freightWeightKg * freightRate))
  lines.push(costLine({
    id: 'freight',
    group: 'freight',
    name: '运费',
    quantity: context.freightWeightKg,
    unit: 'kg',
    unitPriceCny: freightRate,
    amountCny: freightAmount,
    note: '按成品重 ' + context.finishedWeightKg + ' kg + 包装物 ' + round3(context.cartonCount * CARTON_WEIGHT_KG) + ' kg 估算，不含运输保险。',
  }))

  const directGroupIds = ['material', 'printing', 'finishing', 'tooling', 'labor', 'packaging', 'freight']
  const directTotal = round2(sumBy(lines.filter((line) => directGroupIds.includes(line.group)), (line) => toNumber(line.amountCny, 0)))
  const managementPct = toNumber(context.region.managementPct, 8)
  const profitPct = toNumber(context.region.profitPct, 12)
  const taxPct = toNumber(context.region.taxPct, 13)
  const managementCny = round2(directTotal * (managementPct / 100))
  const profitCny = round2((directTotal + managementCny) * (profitPct / 100))
  const exTaxCny = round2(directTotal + managementCny + profitCny)
  const taxCny = round2(exTaxCny * (taxPct / 100))
  lines.push(costLine({
    id: 'management',
    group: 'management',
    name: '管理费',
    quantity: 1,
    unit: '项',
    unitPriceCny: managementCny,
    amountCny: managementCny,
    note: '直接成本 ' + directTotal.toFixed(2) + ' 元 × ' + managementPct + '%。',
  }))
  lines.push(costLine({
    id: 'profit',
    group: 'profit',
    name: '利润',
    quantity: 1,
    unit: '项',
    unitPriceCny: profitCny,
    amountCny: profitCny,
    note: '（直接成本 + 管理费）' + round2(directTotal + managementCny).toFixed(2) + ' 元 × ' + profitPct + '%。',
  }))
  lines.push(costLine({
    id: 'tax',
    group: 'tax',
    name: '增值税',
    quantity: 1,
    unit: '项',
    unitPriceCny: taxCny,
    amountCny: taxCny,
    note: '不含税价 ' + exTaxCny.toFixed(2) + ' 元 × ' + taxPct + '%。',
  }))

  const groups = []
  for (const group of GROUP_ORDER) {
    const amount = round2(sumBy(lines.filter((line) => line.group === group.id), (line) => toNumber(line.amountCny, 0)))
    groups.push({ id: group.id, name: group.name, amountCny: amount, pct: 0 })
  }
  const totalCny = round2(sumBy(groups, (group) => toNumber(group.amountCny, 0)))
  for (const group of groups) {
    group.pct = totalCny > 0 ? round2((toNumber(group.amountCny, 0) / totalCny) * 100) : 0
  }
  const groupAmount = (id) => toNumber((groups.find((group) => group.id === id) || {}).amountCny, 0)
  const quantity = context.quantity

  const driverLines = lines
    .filter((line) => toNumber(line.amountCny, 0) > 0)
    .slice()
    .sort((a, b) => toNumber(b.amountCny, 0) - toNumber(a.amountCny, 0) || String(a.id).localeCompare(String(b.id)))
    .slice(0, 6)
  const drivers = driverLines.map((line) => line.name + ' ' + toNumber(line.amountCny, 0).toFixed(2) + ' 元，占 ' + (totalCny > 0 ? round2((toNumber(line.amountCny, 0) / totalCny) * 100) : 0) + '%（' + (GROUP_NAMES[line.group] || line.group) + '）')

  const deliveryDays = Math.max(3, Math.ceil((sumBy(processRows, (row) => toNumber(row.hours, 0)) / 8) * 1.1) + 2)
  const termDays = toNumber(context.region.quoteValidityDays, 15)
  const toolingCny = groupAmount('tooling')
  const toolingPerUnitCny = quantity > 0 ? round6(toolingCny / quantity) : 0
  const assumptions = [
    '报价按' + textOf(context.region.name, '地区') + '地区费率与 2026 年参考价格规则估算，不是供应商正式报价。',
    ...(context.roll ? [
      '卷材按母卷 ' + context.roll.webWidthMm + ' mm × ' + context.roll.grossLengthM + ' m 估算，已含调机、运行损耗和边料，未含最小采购量。',
      context.family === 'flexible' ? '基材按整套膜层计价，复合胶与制袋工时单列。交期需另加材料熟化、性能验证及试装时间。' : '不干胶基材含底纸，按每卷 ' + context.rules.labelsPerRoll + ' 枚估算卷芯，复核实际卷径及交付卷数。',
    ] : [
      '承印纸张按标称克重与每平方米采购价估算。含放数与过版纸，未含最小起订量与回潮波动。',
      '拼版按每张 ' + context.ups + ' 件、印刷用纸 ' + context.sheetText + '（全张 ' + context.parentText + '）计算，含出血与间距，未含切纸边料。',
    ]),
    '一次性工装总额 ' + toolingCny.toFixed(2) + ' 元，全部计入本单。印版与刀具复用需自行核减。',
    '管理费 ' + managementPct + '% 按直接成本计提，利润 ' + profitPct + '% 按（直接成本 + 管理费）计提，增值税 ' + taxPct + '%；含税总价 = 不含税价 × ' + round2(1 + taxPct / 100) + '。',
    '表面整饰按面积/件计价并含最低收费；烫金/击凸/贴窗等版费已单列，不含专色墨费与打样费。',
    '报价不含加急费、工装修改费、运输保险与废料回收收益。交期不含打样与排产等待。',
  ]
  const quote = quoteNumber(context)
  const bomSummary = {
    itemCount: bomRows.length,
    amountCny: round2(sumBy(bomRows, (row) => toNumber(row.amountCny, 0))),
    categories: Object.keys(CATEGORY_NAMES)
      .map((category) => ({
        category,
        name: CATEGORY_NAMES[category],
        itemCount: bomRows.filter((row) => row.category === category).length,
        amountCny: round2(sumBy(bomRows.filter((row) => row.category === category), (row) => toNumber(row.amountCny, 0))),
      }))
      .filter((item) => item.itemCount > 0),
    note: 'BOM 金额为物料/工装清单口径，与报价明细按分类对应；表面整饰运行费同时出现在 BOM 与报价整饰行。',
  }

  return {
    currency: 'CNY',
    region: String(context.region.id || context.input.region || 'other'),
    regionName: String(context.region.name || '其他地区'),
    quantity,
    lines,
    groups,
    materialCny: groupAmount('material'),
    printingCny: groupAmount('printing'),
    finishingCny: groupAmount('finishing'),
    toolingCny,
    laborCny: groupAmount('labor'),
    packagingCny: groupAmount('packaging'),
    freightCny: groupAmount('freight'),
    managementCny: groupAmount('management'),
    profitCny: groupAmount('profit'),
    taxCny: groupAmount('tax'),
    totalCny,
    exTaxCny,
    unitCny: quantity > 0 ? round6(totalCny / quantity) : 0,
    unitExTaxCny: quantity > 0 ? round6(exTaxCny / quantity) : 0,
    toolingPerUnitCny,
    estimateRange: {
      low: round2(totalCny * 0.9),
      high: round2(totalCny * 1.12),
      confidence: 'medium',
      note: '规则区间：低价情形按材料与工时下浮 10%，高价情形按打样、损耗与加急上浮 12%；用于预算，不构成报价承诺。',
    },
    terms: {
      validDays: Math.max(1, Math.round(termDays)),
      payment: '预付 30%，出货前付清 70%（参考条款）',
      deliveryDays,
      incoterm: '含税出厂 / 含运费送货（不含运输保险）',
      currency: 'CNY',
      taxRatePct: taxPct,
      taxNote: '报价为含 ' + taxPct + '% 增值税价；不含税价 = 含税价 ÷ ' + round2(1 + taxPct / 100) + '，仅用于成本核算。',
      toolingNote: '一次性工装 ' + toolingCny.toFixed(2) + ' 元，按订单量 ' + quantity + ' 件摊薄约 ' + toolingPerUnitCny.toFixed(4) + ' 元/件。',
      quoteValidityDays: Math.max(1, Math.round(termDays)),
    },
    quoteNo: quote,
    assumptions,
    drivers,
    bom: bomSummary,
  }
}
