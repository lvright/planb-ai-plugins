/**
 * 印刷工艺方案：印刷方式选择、版数与过版纸、印刷工时与油墨、表面整饰、
 * 工序路线、QC 与印前文件要求。
 *
 * 选择是确定性规则估算：先按盒型家族、纸板可承印范围与拼版用纸尺寸筛出
 * 可用方式，再按订单量、颜色数与版费摊薄给出理由。长度单位 mm、金额单位元。
 * 估算参数全部来自 data/*.json 与地区费率，不在代码里重复硬编码价格。
 */
import * as catalogModule from './catalog.js'

/** 满版印刷的每平方米墨量（g），用于按覆盖率折算油墨消耗。 */
const INK_GRAMS_PER_M2 = { offset: 2.5, digital: 9, flexo: 4 }
/** 数据目录里没有单独的覆盖率时，按印刷方式取默认覆盖比例。 */
const INK_COVERAGE_DEFAULT = { offset: 0.62, digital: 0.7, flexo: 0.28 }
/** 每多一个专色，放数比例上浮的百分点。 */
const SPOT_SPOILAGE_EXTRA_PCT = 0.2
const MAX_SPOILAGE_PCT = 6
/** 每块印版额外消耗的过版纸张数。 */
const EXTRA_SHEETS_PER_PLATE = 8
/**
 * 折叠纸盒自动切换数码/胶印的订单量阈值。
 * 依据 data/processes.json 中数字印刷定位（1–500 件打样/小批量）与胶印
 * 最低起订量 300 件，取 500 件作为批量经济性切换点。
 */
const DIGITAL_BATCH_MAX_QUANTITY = 500

const FINISHING_UNIT_TEXT = { m2: 'm²', piece: '件' }

const STEP_SPEED = {
  prepressBaseHours: 0.4,
  prepressHoursPerColor: 0.08,
  plateHoursPerPlate: 0.15,
  surfaceSetupHours: 0.3,
  surfaceHoursPerFinishing: 0.1,
  surfaceAreaPerHour: 3000,
  surfacePiecesPerHour: 20000,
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
  return catalog && typeof catalog.getPrintMethod === 'function' ? catalog : catalogModule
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

function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function printSheetOf(imposition) {
  const sheet = imposition && imposition.printSheet ? imposition.printSheet : {}
  return {
    id: String(sheet.id || ''),
    name: String(sheet.name || '印刷用纸'),
    widthMm: toNumber(sheet.widthMm, 0),
    heightMm: toNumber(sheet.heightMm, 0),
  }
}

function sheetAreaM2Of(imposition) {
  const direct = toNumber(imposition && imposition.sheetAreaM2, 0)
  if (direct > 0) return direct
  const sheet = printSheetOf(imposition)
  const area = (sheet.widthMm * sheet.heightMm) / 1000000
  return area > 0 ? roundTo(area, 4) : 0
}

function sheetFitsPress(sheet, maxSheetMm) {
  if (!sheet || !maxSheetMm) return false
  const widthMm = toNumber(sheet.widthMm, 0)
  const heightMm = toNumber(sheet.heightMm, 0)
  const maxWidth = toNumber(maxSheetMm.width, 0)
  const maxHeight = toNumber(maxSheetMm.height, 0)
  if (widthMm <= 0 || heightMm <= 0 || maxWidth <= 0 || maxHeight <= 0) return false
  const direct = widthMm <= maxWidth + 0.01 && heightMm <= maxHeight + 0.01
  const rotated = heightMm <= maxWidth + 0.01 && widthMm <= maxHeight + 0.01
  return direct || rotated
}

function pressLimitText(maxSheetMm) {
  if (!maxSheetMm) return '未提供'
  return toNumber(maxSheetMm.width) + '×' + toNumber(maxSheetMm.height) + ' mm'
}

function methodCandidates(cat, board, family) {
  const all = cat && cat.PRINT_METHODS ? Object.values(cat.PRINT_METHODS) : []
  const supported = new Set(Array.isArray(board && board.printMethods) ? board.printMethods : [])
  return all.filter((method) => {
    if (!method || !method.id) return false
    if (method.family !== family && !method.families?.includes(family)) return false
    if (supported.size > 0 && !supported.has(method.id)) return false
    return true
  })
}

function passesFor(method, printSides) {
  if (!method) return 1
  if (method.id === 'flexo') return 1
  return printSides === 2 ? 2 : 1
}

/** 单种印刷方式的固定投入与单张运行成本估算，用于选择与报价口径对齐。 */
function estimateMethod(method, context) {
  const passes = passesFor(method, context.printSides)
  const plateLife = toNumber(method.plateLife, 0)
  const extraSets = plateLife > 0 && context.sheetCount > plateLife ? Math.ceil(context.sheetCount / plateLife) : 1
  const plateCount = method.id === 'digital' ? 0 : context.colorTotal * passes * extraSets
  const plateCostCny = plateCount * toNumber(method.plateCostCny, 0)
  const makeReadySheets = Math.round(toNumber(method.makeReadySheets) * passes + plateCount * EXTRA_SHEETS_PER_PLATE)
  const makeReadyHours = toNumber(method.makeReadyHours) * passes + toNumber(method.plateSetupHours) * Math.max(1, plateCount)
  const paperFixedCny = makeReadySheets * context.sheetAreaM2 * context.boardPricePerM2
  const fixedCny = plateCostCny + toNumber(method.setupCny) + makeReadyHours * context.printHourCny + paperFixedCny
  const coverage = INK_COVERAGE_DEFAULT[method.id] || 0.5
  const inkPerSheetCny = (context.sheetAreaM2 * passes * coverage * (INK_GRAMS_PER_M2[method.id] || 2) / 1000) * toNumber(method.inkCostCnyPerKg)
  const runPerSheetCny = (passes / Math.max(1, toNumber(method.speedSheetsPerHour, 1))) * context.printHourCny + inkPerSheetCny
  const totalCny = fixedCny + runPerSheetCny * context.sheetCount
  return {
    plateCount,
    extraSets,
    plateCostCny: roundTo(plateCostCny, 2),
    makeReadySheets,
    makeReadyHours: roundTo(makeReadyHours, 2),
    fixedCny: roundTo(fixedCny, 2),
    runPerSheetCny: roundTo(runPerSheetCny, 4),
    totalCny: roundTo(totalCny, 2),
    perUnitCny: context.quantity > 0 ? roundTo(totalCny / context.quantity, 4) : roundTo(totalCny, 2),
  }
}

function decorateCandidates(cat, board, context, sheet, warnings) {
  const methods = methodCandidates(cat, board, context.family)
  const decorated = methods.map((method) => {
    const fit = sheetFitsPress(sheet, method.maxSheetMm)
    const colorOk = context.colorTotal <= toNumber(method.maxColors, 8)
    const cost = estimateMethod(method, context)
    return { method, fit, colorOk, cost }
  })
  if (decorated.length === 0) warnings.push('纸板 ' + context.boardName + ' 没有与当前产品类型匹配的印刷方式，已按默认规则估算。')
  return decorated
}

function usableCandidates(decorated) {
  return decorated.filter((item) => item.fit && item.colorOk)
}

/** 自动选择：瓦楞箱按柔印优先；折叠纸盒按数码/胶印经济批量切换。 */
function autoPick(usable, context, warnings) {
  const find = (id) => usable.find((item) => item.method.id === id) || null
  if (context.family === 'corrugated') {
    const flexo = find('flexo')
    const offset = find('offset')
    const digital = find('digital')
    if (flexo && context.quantity >= toNumber(flexo.method.minQuantity, 0) && context.colorTotal <= toNumber(flexo.method.maxColors, 8)) {
      return flexo
    }
    if (offset && context.quantity >= toNumber(offset.method.minQuantity, 0)) {
      warnings.push('瓦楞箱未采用柔性版（订单量低于柔印起订量或颜色数超出柔印色组），改按胶印估算，需确认瓦楞纸板走胶印的可行性。')
      return offset
    }
    if (digital) {
      warnings.push('瓦楞箱订单量较小，按数字印刷估算；瓦楞纸板上数码印刷需确认机台可承印厚度。')
      return digital
    }
    return null
  }
  const offset = find('offset')
  const digital = find('digital')
  if (digital && context.quantity <= DIGITAL_BATCH_MAX_QUANTITY) return digital
  if (digital && offset && context.quantity < toNumber(offset.method.minQuantity, 0)) return digital
  if (offset) {
    if (digital && context.colorTotal > toNumber(digital.method.maxColors, 4)) return offset
    return offset
  }
  return digital
}

function selectionReason(chosen, context, decorated, auto) {
  const method = chosen.method
  const cost = chosen.cost
  const parts = []
  if (auto) {
    if (context.family === 'corrugated') {
      parts.push('瓦楞箱优先联线柔性版：水性墨、可联线开槽/模切，适合运输包装')
    } else if (method.id === 'digital') {
      parts.push('订单 ' + context.quantity + ' 件，数字印刷符合当前开纸及幅宽条件，无版费、调机短')
    } else if (context.quantity <= DIGITAL_BATCH_MAX_QUANTITY) {
      parts.push('订单 ' + context.quantity + ' 件虽在数码经济批量内，但拼版用纸/尺寸或颜色数更适合单张胶印，版费按订单量摊薄')
    } else {
      parts.push('订单 ' + context.quantity + ' 件超过数码经济批量 ' + DIGITAL_BATCH_MAX_QUANTITY + ' 件，单张胶印网点和成本更优')
    }
  } else {
    parts.push('按参数指定 ' + method.name)
  }
  parts.push('共 ' + context.colorTotal + ' 色，' + passesFor(method, context.printSides) + ' 面印刷')
  if (cost.plateCostCny > 0) {
    parts.push('版费 ' + roundTo(cost.plateCostCny, 0) + ' 元按订单量摊薄约 ' + roundTo(cost.plateCostCny / Math.max(1, context.quantity), 3) + ' 元/件')
  } else {
    parts.push('无版费、无制版工序')
  }
  parts.push('拼版用纸 ' + context.sheetText + '，在' + method.name + '最大纸张 ' + pressLimitText(method.maxSheetMm) + ' 内')
  const others = decorated.filter((item) => item.method.id !== method.id && item.fit && item.colorOk)
  if (others.length > 0 && auto) {
    parts.push('其他可用方式：' + others.map((item) => item.method.name + ' 估算 ' + roundTo(item.cost.perUnitCny, 3) + ' 元/件').join('；'))
  }
  return parts.join('；') + '。'
}

function selectPrintingMethod({ spec, cat, board, imposition, context }) {
  const warnings = []
  const requested = String(spec.printMethod || 'auto')
  if (imposition.roll) {
    const method = cat.getPrintMethod(imposition.methodId)
    const roll = imposition.roll
    const extraSets = method.plateLife ? Math.ceil(roll.grossRepeats / method.plateLife) : 0
    const makeReadyHours = method.makeReadyHours + context.colorTotal * extraSets * method.plateSetupHours
    const surface = spec.printSurface === 'reverse' ? '里印' : '表印'
    const selection = requested === 'auto' ? '按订单量、幅宽、版周及色组选用' : '按指定工艺选用'
    return {
      method, auto: requested === 'auto', warnings,
      reason: selection + method.name + '，' + surface + ' ' + context.colorTotal + ' 色。幅宽 ' + roll.webWidthMm + ' mm，版周 ' + roll.repeatMm + ' mm，' + roll.lanes + ' 道。' + (extraSets ? '按 ' + extraSets + ' 套版估算。' : '无版费。'),
      entry: { cost: { extraSets, makeReadyHours, makeReadySheets: roll.setupRepeats } },
    }
  }
  const sheet = printSheetOf(imposition)
  const decorated = decorateCandidates(cat, board, context, sheet, warnings)
  const usable = usableCandidates(decorated)
  const requestedEntry = requested !== 'auto' ? decorated.find((item) => item.method.id === requested) : null

  if (requested !== 'auto' && !requestedEntry) {
    warnings.push('纸板 ' + context.boardName + ' 不支持 ' + requested + ' 印刷，已改为自动选择。')
  }
  let chosen = requestedEntry || null
  let auto = false
  if (chosen) {
    if (!chosen.fit) {
      warnings.push('拼版用纸 ' + context.sheetText + ' 超出 ' + chosen.method.name + ' 最大纸张 ' + pressLimitText(chosen.method.maxSheetMm) + '，需重算拼版或更换印刷方式。')
    }
    if (!chosen.colorOk) {
      warnings.push(chosen.method.name + ' 最多 ' + chosen.method.maxColors + ' 色，当前 ' + context.colorTotal + ' 色，需改胶印或拆色。')
    }
    if (context.quantity < toNumber(chosen.method.minQuantity, 0)) {
      warnings.push('订单量 ' + context.quantity + ' 件低于 ' + chosen.method.name + ' 建议起订量 ' + chosen.method.minQuantity + ' 件，版费/调机摊销偏高。')
    }
  } else {
    auto = true
    chosen = usable.find((item) => item.method.id === imposition.methodId) || autoPick(usable, context, warnings)
    if (!chosen) {
      const fallback = decorated.slice().sort((a, b) => a.cost.totalCny - b.cost.totalCny || String(a.method.id).localeCompare(String(b.method.id)))[0]
      chosen = fallback || null
      if (chosen) warnings.push('没有完全满足尺寸与色数约束的印刷方式，已按成本最低的 ' + chosen.method.name + ' 估算，需工艺复核。')
    }
    if (!chosen) {
      const error = new Error('没有可用于盒型 ' + context.styleName + ' 的印刷方式数据。')
      error.code = 'PRINTING_METHOD_MISSING'
      throw error
    }
    if (!chosen.fit) warnings.push('自动选择 ' + chosen.method.name + ' 但拼版用纸 ' + context.sheetText + ' 超出其最大纸张 ' + pressLimitText(chosen.method.maxSheetMm) + '，需调整开纸。')
    if (!chosen.colorOk) warnings.push(chosen.method.name + ' 色组不足：当前 ' + context.colorTotal + ' 色，超过其 ' + chosen.method.maxColors + ' 色上限。')
    if (context.quantity < toNumber(chosen.method.minQuantity, 0)) warnings.push('订单量 ' + context.quantity + ' 件低于 ' + chosen.method.name + ' 建议起订量 ' + chosen.method.minQuantity + ' 件。')
  }
  return {
    method: chosen.method,
    entry: chosen,
    auto,
    reason: selectionReason(chosen, context, decorated, auto),
    warnings,
  }
}

function buildColors(spec, method, passes, plateSets) {
  const process = Math.max(0, Math.round(toNumber(spec.processColors, 4)))
  const spots = Array.isArray(spec.spotColors) ? spec.spotColors.filter((item) => String(item || '').trim()).map((item) => String(item).trim()) : []
  const total = process + spots.length
  const digital = method.id === 'digital' || method.id === 'web-digital'
  const plateCount = digital ? 0 : total * passes * Math.max(1, plateSets)
  const parts = []
  if (digital) {
    parts.push(process + ' 色数码直印（CMYK，无印版）')
    if (spots.length > 0) parts.push(spots.length + ' 个专色需四色模拟，签样确认色差')
  } else {
    parts.push(process + ' 色工艺')
    if (spots.length > 0) parts.push(spots.length + ' 个专色（' + spots.join('、') + '）')
    parts.push('共 ' + plateCount + (method.id === 'gravure' ? ' 支版辊' : ' 块印版') + '（' + total + ' 色 × ' + passes + ' 面' + (plateSets > 1 ? ' × ' + plateSets + ' 套' : '') + '）')
  }
  return {
    process,
    spots,
    total,
    plateCount,
    description: parts.join('；'),
  }
}

function buildInk({ spec, method, sheetCount, sheetAreaM2, passes }) {
  const requestedCoverage = toNumber(spec.inkCoveragePct, 0)
  const defaultCoverage = (method.inkCoverageDefault || INK_COVERAGE_DEFAULT[method.id] || 0.5) * 100
  const coveragePct = clampNumber(requestedCoverage > 0 ? requestedCoverage : defaultCoverage, 5, 100)
  const coverage = coveragePct / 100
  const gramsPerM2 = method.inkGramsPerM2 || INK_GRAMS_PER_M2[method.id] || 2
  const printedAreaM2 = sheetCount * sheetAreaM2 * passes
  const grams = Math.round(printedAreaM2 * coverage * gramsPerM2)
  const costCny = roundTo((grams / 1000) * toNumber(method.inkCostCnyPerKg, 0), 2)
  const coverageSource = requestedCoverage > 0 ? '用户指定' : '印刷方式默认'
  return {
    coveragePct: roundTo(coveragePct, 1),
    grams,
    costCny,
    note: '按' + coverageSource + '平均覆盖率 ' + roundTo(coveragePct, 1) + '%、满版墨量 ' + gramsPerM2 + ' g/m² 估算；不含专色墨调配与洗车墨。',
  }
}

function finishingQuantity(finishing, context) {
  if (finishing.unit === 'm2') return roundTo(context.sheetCount * context.sheetAreaM2, 3)
  const finished = Math.max(context.quantity, Math.ceil(context.quantity * (1 + context.spoilagePct / 100)))
  return Math.max(1, Math.round(finished))
}

function buildFinishing(spec, cat, context) {
  const out = []
  for (const id of Array.isArray(spec.finishings) ? spec.finishings : []) {
    const finishing = cat.getFinishing(id)
    if (!finishing) continue
    const quantity = finishingQuantity(finishing, context)
    const rateCny = toNumber(finishing.rateCny, 0)
    const minChargeCny = toNumber(finishing.minChargeCny, 0)
    const runCny = roundTo(quantity * rateCny, 2)
    const amountCny = Math.max(runCny, minChargeCny)
    const notes = [String(finishing.description || '').trim()]
    notes.push('按' + (finishing.unit === 'm2' ? '面积 m²' : '件') + '计费')
    if (amountCny > runCny) notes.push('触发最低收费 ' + minChargeCny + ' 元')
    out.push({
      id: finishing.id,
      name: finishing.name,
      unit: FINISHING_UNIT_TEXT[finishing.unit] || finishing.unit,
      quantity,
      amountCny,
      setupCny: roundTo(toNumber(finishing.setupCny, 0), 2),
      note: notes.filter(Boolean).join('；'),
    })
  }
  return out
}

function stepQuantityText(id, context, plateCount) {
  if (id === 'prepress') return '1 套'
  if (id === 'plate-making') return plateCount + ' 块'
  if (id === 'printing') return context.sheetCount + ' 张'
  if (id === 'surface') return context.finishingCount + ' 项'
  if (id === 'die-cutting' || id === 'bundling') return context.sheetCount + ' 张'
  return context.quantity + ' 件'
}

function stepHours(id, context) {
  const family = context.family
  if (id === 'prepress') return STEP_SPEED.prepressBaseHours + STEP_SPEED.prepressHoursPerColor * context.colorTotal + (context.methodId === 'digital' ? 0.2 : 0)
  if (id === 'plate-making') return context.methodId === 'digital' ? 0 : STEP_SPEED.plateHoursPerPlate * context.plateCount + 0.2
  if (id === 'printing') return context.makeReadyHours + context.runHours
  if (id === 'surface') {
    if (context.finishingCount <= 0) return 0
    return STEP_SPEED.surfaceSetupHours + STEP_SPEED.surfaceHoursPerFinishing * context.finishingCount + (context.sheetCount * context.sheetAreaM2) / STEP_SPEED.surfaceAreaPerHour + context.quantity / STEP_SPEED.surfacePiecesPerHour
  }
  if (id === 'die-cutting') {
    if (family === 'corrugated') return STEP_SPEED.corrugatedDieCutSetupHours + context.sheetCount / STEP_SPEED.corrugatedDieCutSheetsPerHour
    return STEP_SPEED.dieCutSetupHours + context.sheetCount / STEP_SPEED.dieCutSheetsPerHour
  }
  if (id === 'gluing') return STEP_SPEED.glueSetupHours + context.quantity / STEP_SPEED.gluePiecesPerHour
  if (id === 'bundling') return STEP_SPEED.bundleSetupHours + context.sheetCount / STEP_SPEED.bundleSheetsPerHour
  if (id === 'packing') return STEP_SPEED.packSetupHours + context.quantity / STEP_SPEED.packPiecesPerHour
  return 0.5
}

function stepNote(id, context) {
  if (id === 'plate-making' && context.methodId === 'digital') return '数字印刷无需 CTP 制版，本工序跳过。'
  if (id === 'surface' && context.finishingCount <= 0) return '未选择表面整饰，本工序跳过。'
  if (id === 'printing') return '含调机过版 ' + context.makeReadyHours + ' 小时、运行 ' + context.runHours + ' 小时。'
  if (id === 'die-cutting') return '模切压痕/开槽，按每小时 ' + (context.family === 'corrugated' ? STEP_SPEED.corrugatedDieCutSheetsPerHour : STEP_SPEED.dieCutSheetsPerHour) + ' 张估算。'
  if (id === 'gluing') return '粘口涂胶与折合成型，按每小时 ' + STEP_SPEED.gluePiecesPerHour + ' 件估算。'
  if (id === 'bundling') return '粘箱/钉箱后按运输要求打捆。'
  if (id === 'packing') return '按 AQL 抽检后计数装袋/装箱。'
  if (id === 'prepress') return '检查出血、安全线、颜色、字体并输出拼版与刀模文件。'
  return ''
}

function buildSteps(cat, context) {
  const templates = cat.getProcessTemplate ? cat.getProcessTemplate(context.family) : []
  if (context.roll || context.family === 'commercial') return printProductSteps(templates, context)
  const list = Array.isArray(templates) && templates.length > 0 ? templates : [
    { id: 'prepress', name: '文件检查与拼版', department: '印前', description: '检查印刷文件并输出拼版。' },
    { id: 'printing', name: '印刷', department: '印刷', description: '按印刷方式上机。' },
    { id: 'die-cutting', name: '模切压痕', department: '模切', description: '模切外形与压痕线。' },
    { id: 'gluing', name: '糊盒', department: '糊盒', description: '粘口涂胶折合成型。' },
    { id: 'packing', name: '检验包装', department: '包装', description: '抽检计数装箱。' },
  ]
  return list.filter(({ id }) => context.colorTotal || !['plate-making', 'printing'].includes(id)).map((template, index) => {
    const id = String(template.id || 'step-' + (index + 1))
    const hours = roundTo(Math.max(0, stepHours(id, context)), 2)
    return {
      seq: index + 1,
      id,
      name: String(template.name || id),
      department: String(template.department || '车间'),
      description: String(template.description || ''),
      hours,
      quantity: stepQuantityText(id, context, context.plateCount),
      note: stepNote(id, context),
    }
  })
}

function printProductSteps(templates, context) {
  const { spec, roll, board } = context
  const route = templates.filter(({ id }) => {
    if (id === 'printing') return context.colorTotal > 0
    if (id === 'plate-making') return context.plateCount > 0
    if (id === 'surface') return context.finishingCount > 0
    if (id === 'rounding') return spec.style === 'card' && spec.cornerRadiusMm > 0
    if (id === 'folding') return spec.style === 'bifold' || spec.style === 'z-fold'
    return true
  })
  if (context.colorTotal && spec.family === 'flexible' && spec.printSurface === 'surface') {
    const index = route.findIndex((item) => item.id === 'laminating')
    route.splice(route.findIndex((item) => item.id === 'printing'), 0, route.splice(index, 1)[0])
  }
  return route.map(({ id, name, department, description, setupHours, speedPerHour, unit }, index) => {
    let quantity = stepQuantityText(id, context, context.plateCount)
    let hours = stepHours(id, context)
    let note = description
    if (speedPerHour) {
      const runs = id === 'laminating' ? board.plies - 1 : 1
      const count = unit === 'm' ? roll.grossLengthM : unit === '张' ? context.sheetCount : context.quantity
      const passes = id === 'folding' && spec.style === 'z-fold' ? 2 : runs
      hours = setupHours * runs + count * passes / speedPerHour
      quantity = roundTo(count * passes, 3) + ' ' + unit
      if (id === 'laminating') note = runs + ' 道复合，熟化等待时间另排，按胶黏剂技术单确认。'
      if (id === 'bag-making') note = spec.styleName + '，纵封 ' + spec.sealMm + ' mm，横封 ' + spec.endSealMm + ' mm。' + (spec.style === 'zipper-pouch' ? '拉链中心距袋口 ' + spec.zipperOffsetMm + ' mm。' : '')
      if (id === 'folding') note = (passes === 2 ? '两折风琴页' : '对折页') + '，顺纹试折，核对正反版序及爆线。'
      if (id === 'rounding') note = '四角半径 ' + spec.cornerRadiusMm + ' mm。'
    }
    if (roll && id === 'printing') {
      quantity = roll.runLengthM + ' m'
      note = (spec.printSurface === 'reverse' ? '里印，核对镜像与印色顺序。' : '表印，核对耐磨及附着力。') + '调机另用 ' + roll.setupLengthM + ' m。'
    }
    if (id === 'plate-making' && context.methodId === 'gravure') quantity = context.plateCount + ' 支'
    return { seq: index + 1, id, name, department, description, quantity, hours: roundTo(hours, 3), setupHours: setupHours || 0, note }
  })
}

function qcCriterion(check, method) {
  const id = String(check.id || '')
  const criterion = String(check.criterion || '')
  if (id === 'color' && method.id === 'digital') return 'ΔE00 ≤ 3.0（数码签样对比），同批目视无明显色差；' + criterion
  if (id === 'register' && method.id === 'digital') return '套印误差 ≤ 0.2 mm（数码机走纸稳定性），' + criterion
  return criterion
}

function buildQc(cat, spec, method, finishings) {
  const checks = Array.isArray(cat.QC_CHECKS) ? cat.QC_CHECKS : []
  const ids = new Set(spec.processColors + spec.spotColors.length > 0 ? ['color', 'register'] : [])
  if (spec.family === 'flexible') {
    ids.add('lamination').add('seal')
    if (spec.style === 'zipper-pouch') ids.add('zipper')
  } else if (spec.family === 'label') ids.add('liner').add('rewind')
  else if (spec.family === 'commercial') {
    ids.add('trim')
    if (spec.style === 'bifold' || spec.style === 'z-fold') ids.add('folding')
  } else {
    ids.add('die-cut').add('glue')
    if (spec.family === 'corrugated') ids.add('board')
  }
  if (finishings.length > 0) ids.add('surface')
  return checks
    .filter((check) => ids.has(String(check.id || '')))
    .map((check) => ({
      id: String(check.id || ''),
      name: String(check.name || ''),
      criterion: qcCriterion(check, method),
      method: String(check.method || ''),
      stage: String(check.stage || ''),
    }))
}

function buildArtwork(spec, method, context) {
  const guidelines = Array.isArray(context.cat.ARTWORK_GUIDELINES)
    ? context.cat.ARTWORK_GUIDELINES.filter((line) => !line.includes('瓦楞') && !line.startsWith('刀线/')) : []
  const extra = []
  extra.push('出血 ' + toNumber(spec.bleedMm, 3) + ' mm、安全线距刀线 ' + toNumber(spec.safeMm, 5) + ' mm。刀线、折线、工艺层与印刷图层分开。')
  if (spec.family === 'flexible') {
    extra.push(spec.printSurface === 'reverse' ? '按读图方向确认图文，里印制版镜像，隔膜核样，核对色序、打底白墨与复合粘接。' : '表印按正读方向确认，检查电晕、附着、耐磨和墨层耐热。')
    extra.push('袋面图文避开热封、折入、拉链及易撕口。核对纵向走料和光标，检查背面倒向与底褶套位。')
  } else if (spec.family === 'label') extra.push('核对标签出标方向、卷芯、底纸宽度和排废间距，实机验证传感器与剥标。')
  else if (spec.family === 'commercial') extra.push('核对正反面翻版方式、页码及裁切方向，折页以白样检查折向与跨页图文。')
  if (Array.isArray(spec.spotColors) && spec.spotColors.length > 0) {
    extra.push('专色按 ' + spec.spotColors.join('、') + ' 单独命名（PANTONE C/U），并与印刷厂确认色号。')
  }
  if (method.id === 'digital' && Array.isArray(spec.spotColors) && spec.spotColors.length > 0) {
    extra.push('数字印刷以四色模拟专色，大面积实地需签样确认。')
  }
  if (context.family === 'corrugated') {
    extra.push('瓦楞楞向与箱高方向关系在拼版文件中标注，楞向错误会降低堆码强度。')
  }
  return {
    bleedMm: roundTo(toNumber(spec.bleedMm, context.family === 'corrugated' ? 5 : 3), 1),
    safeMm: roundTo(toNumber(spec.safeMm, 5), 1),
    guidelines: extra.concat(guidelines),
    minLinePt: 0.25,
    barcodeQuietZoneMm: 3.5,
  }
}

/**
 * 生成印刷工艺方案。
 * @returns {{method:string,methodName:string,reason:string,colors:object,printSides:number,passes:number,press:object,ink:object,makeReady:object,run:object,spoilagePct:number,finishing:Array<object>,steps:Array<object>,qc:Array<object>,artwork:object,warnings:string[]}}
 */
export function buildPrinting({ box, spec, imposition, catalog } = {}) {
  const cat = resolveCatalog(catalog)
  const input = spec && typeof spec === 'object' ? spec : {}
  const boxData = box && typeof box === 'object' ? box : {}
  const family = String(input.family || boxData.family || 'folding-carton')
  const styleName = String(input.styleName || boxData.styleName || input.style || '包装盒')
  const quantity = Math.max(1, Math.round(toNumber(input.quantity, 1000)))
  const printSides = family === 'corrugated' ? 1 : (toNumber(input.printSides, 1) === 2 ? 2 : 1)
  const board = cat.getBoard(input.boardId) || (cat.defaultBoardForStyle ? cat.defaultBoardForStyle(cat.getStyle(input.style)) : null)
  const region = cat.getRegion(input.region) || cat.getRegion(cat.RATE_DEFAULTS && cat.RATE_DEFAULTS.region) || {
    id: 'other',
    name: '其他地区',
    laborHourCny: 65,
    printHourCny: 620,
    showName: '',
  }
  const sheet = printSheetOf(imposition)
  const sheetAreaM2 = sheetAreaM2Of(imposition) || 0.5
  const ups = Math.max(1, Math.round(toNumber(imposition && imposition.ups, 1)))
  const spoilageGuesses = toNumber(input.sheetCount, 0)
  const roll = imposition?.roll
  let sheetCount = Math.round(toNumber(roll ? roll.runRepeats : imposition?.grossSheets, 0))
  if (sheetCount <= 0) sheetCount = Math.round(toNumber(imposition && imposition.sheetsRequired, 0))
  if (sheetCount <= 0) sheetCount = Math.max(1, Math.ceil((quantity / ups) * 1.05) + (spoilageGuesses > 0 ? spoilageGuesses : 0))
  const boardPricePerM2 = cat.boardPricePerM2 ? toNumber(cat.boardPricePerM2(board), 0) : toNumber(board && board.priceCnyPerM2, 0)
  const colorTotal = Math.max(0, Math.round(toNumber(input.processColors, 4))) + (Array.isArray(input.spotColors) ? input.spotColors.filter((item) => String(item || '').trim()).length : 0)

  const context = {
    family,
    styleName,
    quantity,
    printSides,
    colorTotal,
    sheetCount,
    sheetAreaM2,
    boardPricePerM2,
    boardName: String((board && board.name) || input.boardName || '纸板'),
    printHourCny: toNumber(region.printHourCny, 620),
    laborHourCny: toNumber(region.laborHourCny, 65),
    sheetText: sheet.widthMm > 0 ? sheet.widthMm + '×' + sheet.heightMm + ' mm' : '未指定尺寸',
  }

  const selection = selectPrintingMethod({ spec: input, cat, board, imposition, context })
  const method = selection.method
  const blank = colorTotal === 0
  const passes = blank ? 0 : passesFor(method, printSides)
  const plateSets = method.plateLife ? selection.entry.cost.extraSets : 0
  const colorInfo = buildColors(input, method, passes, plateSets)
  if (blank) colorInfo.description = '白样，无工艺色和专色。'
  const ink = blank ? { grams: 0, coveragePct: 0, costCny: 0, note: '白样无需油墨。' } : buildInk({ spec: input, method, sheetCount, sheetAreaM2, passes })
  const makeReadyHours = blank ? 0 : roundTo(selection.entry.cost.makeReadyHours, 2)
  const makeReadySheets = blank ? 0 : Math.round(selection.entry.cost.makeReadySheets)
  const runHours = blank ? 0 : roundTo(roll ? roll.runLengthM / (60 * method.speedMPerMinute) : sheetCount * passes / method.speedSheetsPerHour, 4)
  const methodSpoilage = toNumber(method.spoilagePct, 2)
  const spoilagePct = roll?.spoilagePct ?? roundTo(clampNumber(methodSpoilage + colorInfo.spots.length * SPOT_SPOILAGE_EXTRA_PCT, methodSpoilage, MAX_SPOILAGE_PCT), 2)
  const finishContext = {
    quantity,
    sheetCount,
    sheetAreaM2,
    spoilagePct,
  }
  const finishing = buildFinishing(input, cat, finishContext)
  const planContext = {
    spec: input,
    roll,
    board,
    family,
    quantity,
    colorTotal,
    sheetCount,
    sheetAreaM2,
    plateCount: colorInfo.plateCount,
    finishingCount: finishing.length,
    methodId: method.id,
    makeReadyHours,
    runHours,
  }
  const warnings = blank ? [] : selection.warnings.slice()
  if (!blank && printSides === 2) warnings.push('双面印刷按 2 次过纸计算印版与调机，套印与交期风险高于单面。')
  if (method.id === 'digital' && colorInfo.spots.length > 0) warnings.push('数字印刷无专色墨，专色（' + colorInfo.spots.join('、') + '）按四色模拟，需签样确认。')
  if (family === 'corrugated' && ink.coveragePct > 85) warnings.push('瓦楞大面积实地（覆盖率 ' + ink.coveragePct + '%）易露白或塌楞，建议降覆盖或改浅网。')
  if (!blank && !roll && method.id !== 'digital' && toNumber(method.plateLife, 0) > 0 && sheetCount > toNumber(method.plateLife, 0)) {
    warnings.push('印刷张数 ' + sheetCount + ' 超过单套印版寿命 ' + method.plateLife + ' 张，需备 ' + Math.ceil(sheetCount / toNumber(method.plateLife, 1)) + ' 套印版。')
  }
  const heavyFinishings = finishing.filter((item) => item.id === 'foil-stamp' || item.id === 'uv-spot' || item.id === 'emboss').length
  if (heavyFinishings >= 2) warnings.push('同时使用烫金/局部 UV/击凸共 ' + heavyFinishings + ' 道，需与刀模套准并预留返工。')

  const pres = {
    name: method.name + '机',
    speedSheetsPerHour: toNumber(method.speedSheetsPerHour, 0),
    hourRateCny: toNumber(region.printHourCny, 0),
    maxSheetMm: {
      width: toNumber(method.maxSheetMm && method.maxSheetMm.width, 0),
      height: toNumber(method.maxSheetMm && method.maxSheetMm.height, 0),
    },
  }
  if (roll) {
    pres.speedMPerMinute = method.speedMPerMinute
    pres.speedSheetsPerHour = roundTo(60000 * method.speedMPerMinute / roll.repeatMm, 1)
    pres.maxSheetMm = { width: method.maxWebMm, height: method.maxRepeatMm }
    if (!blank && plateSets > 1) warnings.push('超过单套印版使用寿命，本单预计需要 ' + plateSets + ' 套版。')
  }

  return {
    method: String(method.id),
    blank,
    methodName: blank ? '白样免印' : String(method.name),
    reason: blank ? '零工艺色且无专色，仅沿用参考幅面和加工放数。制版、印刷调机与运行均不计费。' : selection.reason,
    colors: colorInfo,
    printSides,
    passes,
    press: pres,
    ink,
    makeReady: {
      ...(roll ? { lengthM: roll.setupLengthM } : {}),
      sheets: makeReadySheets,
      hours: makeReadyHours,
      costCny: roundTo(makeReadyHours * pres.hourRateCny, 2),
    },
    run: {
      ...(roll ? { lengthM: roll.runLengthM } : {}),
      sheets: sheetCount,
      hours: runHours,
      costCny: roundTo(runHours * pres.hourRateCny, 2),
    },
    spoilagePct,
    finishing,
    steps: buildSteps(cat, planContext),
    qc: buildQc(cat, input, method, finishing),
    artwork: blank ? { bleedMm: input.bleedMm, safeMm: input.safeMm, guidelines: ['核对成品结构、裁切和后道加工尺寸。'] } : buildArtwork(input, method, { family, cat, colorTotal: colorInfo.total }),
    warnings,
  }
}
