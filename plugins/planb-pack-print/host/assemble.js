/**
 * 方案组装：印刷工艺 → BOM → 工序 → 成本报价 → 风险/假设 → 摘要。
 *
 * 这里是宿主侧唯一的汇总入口；index.js 只负责 I/O，preview/report 只消费这里
 * 产出的数据，避免三个出口各算一套价格或风险。
 */
import * as catalogModule from './catalog.js'
import { buildPrinting } from './printing.js'
import { buildPreflight, stockText, sizeText } from './preflight.js'
import { buildBom, buildProcessPlan, buildCost } from './cost.js'

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function pushWarning(list, value) {
  const text = String(value || '').trim()
  if (text && !list.includes(text)) list.push(text)
}

function dedupeRisks(risks) {
  const seen = new Set()
  const out = []
  for (const risk of risks) {
    if (!risk) continue
    const key = String(risk.severity) + '|' + String(risk.code) + '|' + String(risk.title)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(risk)
  }
  const order = { high: 0, medium: 1, low: 2 }
  out.sort((left, right) => (order[left.severity] ?? 9) - (order[right.severity] ?? 9))
  return out
}

function risk(severity, code, title, detail, suggestion) {
  return { severity, code, title, detail, suggestion }
}

function buildRisks({ spec, box, imposition, printing, cost, process }) {
  const risks = []
  const flat = box.flat
  const dims = box.dimensions
  if (!imposition.grainOk) {
    risks.push(risk('high', 'grain-mismatch', '拼版纹向/楞向不满足', imposition.grainNote + '；折叠纸盒纹向应沿盒高方向，瓦楞楞向错误会显著降低堆码强度。', '调整盒型方向、开纸规格或与纸板供应商确认可用方向。'))
  }
  if (imposition.rotated) {
    risks.push(risk('medium', 'rotated-layout', '盒型旋转 90° 拼版', '旋转拼版提高了每张出数，但可能改变纹向/楞向与糊盒/模切送料方向。', '首批打样确认模切、糊盒与纹向；无必要时关闭旋转拼版。'))
  }
  if (printing.spoilagePct >= 5) {
    risks.push(risk('medium', 'high-spoilage', '印刷损耗偏高', '当前估算损耗 ' + printing.spoilagePct + '%，颜色数、专色与大幅面会增加放数。', '增加放数或与印刷厂确认损耗口径。'))
  }
  if (printing.finishing.length >= 2) {
    risks.push(risk('medium', 'multi-finishing', '多道表面整饰叠加', '同时使用 ' + printing.finishing.map((item) => item.name).join('、') + '，套准与附着力风险增加。', '做整饰首件签样，确认与刀模的套准及糊盒粘接。'))
  }
  if (spec.processColors > 4 || spec.spotColors.length > 2) {
    risks.push(risk('medium', 'many-colors', '颜色数较多', '工艺色 ' + spec.processColors + ' + 专色 ' + spec.spotColors.length + '，版费与调机时间高。', '合并相近专色或评估数字印刷/四色模拟。'))
  }
  if (Number(box.board.caliperMm) >= 0.6 && spec.family === 'folding-carton') {
    risks.push(risk('high', 'thick-board', '纸板偏厚', '纸板 ' + box.board.caliperMm + ' mm 对插口/压痕间隙敏感，直接折可能爆色或插舌过紧。', '放大插口间隙、先压痕打样；必要时换低克重材料。'))
  }
  if (!imposition.roll && Number(spec.depthMm) > 2 * Math.max(Number(spec.lengthMm), Number(spec.widthMm))) {
    risks.push(risk('medium', 'tall-box', '盒型细高', '盒高 ' + spec.depthMm + ' mm 明显大于长宽，堆码与成型稳定性风险较高。', '做堆码/跌落测试或增加内部支撑。'))
  }
  if (Number(flat.widthMm) > 1200 || Number(flat.heightMm) > 1200) {
    risks.push(risk('medium', 'large-dieline', '展开尺寸较大', '展开 ' + flat.widthMm + '×' + flat.heightMm + ' mm，可能需要大幅面模切/糊盒设备。', '确认设备行程与刀模尺寸；必要时拆分结构。'))
  }
  if (Number(imposition.utilizationPct) < 55) {
    risks.push(risk('medium', 'low-utilization', '拼版利用率偏低', '材料利用率 ' + round(imposition.utilizationPct, 1) + '%，边料浪费推高单件成本。', '换开纸规格/旋转拼版/调整盒型尺寸或合并订单。'))
  }
  if (Number(cost.toolingPerUnitCny) > 0.25 * Number(cost.unitCny) && Number(spec.quantity) < 2000) {
    risks.push(risk('medium', 'tooling-heavy', '小批量工装摊销高', '一次性刀模/版费摊销 ' + round(cost.toolingPerUnitCny, 4) + ' 元/件，占总单件成本 ' + round((cost.toolingPerUnitCny / Math.max(0.0001, cost.unitCny)) * 100, 1) + '%。', '提高订单量、简化整饰或改用数码/无版工艺。'))
  }
  if (Number(process.reduce((sum, row) => sum + number(row.hours, 0), 0)) > 40) {
    risks.push(risk('low', 'long-route', '工序工时较长', '总工时约 ' + round(process.reduce((sum, row) => sum + number(row.hours, 0), 0), 1) + ' h，交期与排产需提前锁定。', '与工厂确认排产窗口与分批交付。'))
  }
  for (const warning of printing.warnings || []) {
    if (risks.length > 12) break
    risks.push(risk('low', 'printing-warning', '印刷工艺提示', String(warning), '按供应商/工程复核。'))
  }
  for (const warning of imposition.warnings || []) {
    if (risks.length > 14) break
    risks.push(risk('medium', 'imposition-warning', '拼版提示', String(warning), '与拼版/印刷工程确认。'))
  }
  return dedupeRisks(risks)
}

function weightGrams(spec, box) {
  const areaM2 = number(box.flat && box.flat.metrics && box.flat.metrics.dielineAreaMm2, 0) / 1_000_000
  const gsm = number(spec.boardGsm, 0)
  return round(areaM2 * gsm * number(spec.quantity, 0), 2)
}

/** 生成 summary / assumptions / exportGuide / risks，并把四块数据交给预览与报告。 */
export function assemblePlan({ box, spec, imposition, catalog }) {
  const cat = catalog && typeof catalog.getBoard === 'function' ? catalog : catalogModule
  const printing = buildPrinting({ box, spec, imposition, catalog: cat })
  const bom = buildBom({ box, spec, imposition, printing, catalog: cat })
  const process = buildProcessPlan({ box, spec, imposition, printing, catalog: cat })
  const preflight = buildPreflight(spec, box, imposition, printing)
  const cost = buildCost({ box, spec, imposition, printing, bom, process, catalog: cat })
  const warnings = []
  for (const warning of printing.warnings || []) pushWarning(warnings, warning)
  for (const warning of spec.warnings || []) pushWarning(warnings, warning)
  for (const warning of box.warnings || []) pushWarning(warnings, warning)
  for (const warning of imposition.warnings || []) pushWarning(warnings, warning)
  const risks = buildRisks({ spec, box, imposition, printing, cost, process })
  for (const item of preflight.checks.filter(c => c.level === 'block')) {
    risks.unshift(risk('high', item.code, item.title, item.detail, '修正后重新预检，禁止直接投产。'))
    pushWarning(warnings, '预检阻断 · ' + item.title + ' · ' + item.detail)
  }
  const structure = box.structure || null
  const assumptions = [
    sizeText(spec) + '，材料标称厚度 ' + spec.boardThicknessMm + ' mm。' + (spec.sizeBasis === 'inside' ? '已从内尺寸加回两侧纸厚。' : ''),
    stockText(imposition) + '。出血 ' + spec.bleedMm + ' mm，间距 ' + spec.gapMm + ' mm。',
    '印刷方式为 ' + printing.methodName + '，颜色 ' + spec.colorSummary + '；价格为规则估算，不是供应商报价。',
    ...(Array.isArray(cost.assumptions) ? cost.assumptions : []),
  ]
  const summary = {
    headline: spec.styleName + ' · ' + sizeText(spec) + ' · ' + spec.boardName + ' · ' + spec.quantity + ' 件',
    styleName: spec.styleName,
    styleCode: spec.styleCode,
    family: spec.family,
    boardName: spec.boardName,
    quantity: spec.quantity,
    colorSummary: spec.colorSummary,
    printMethod: printing.method,
    printMethodName: printing.methodName,
    methodReason: printing.reason,
    regionName: spec.regionName,
    totalCny: cost.totalCny,
    unitCny: cost.unitCny,
    ups: imposition.ups,
    utilizationPct: imposition.utilizationPct,
    sheets: imposition.grossSheets,
    leadTimeDays: Number(cost.terms && cost.terms.deliveryDays) || 10,
    lengthMm: spec.lengthMm,
    widthMm: spec.widthMm,
    depthMm: spec.depthMm,
    foldedSizeMm: box.fold.foldedBBox.size,
    roll: imposition.roll,
    outerEnvelopeMm: box.dimensions && box.dimensions.outerEnvelopeMm || null,
    structureStandard: structure ? structure.standard : '',
    structureSource: structure ? structure.source : '',
    sheetName: imposition.printSheet.name,
    sheetParentName: imposition.parent.name,
    dieSizeMm: [box.flat.widthMm, box.flat.heightMm],
    finishings: printing.finishing.map((item) => item.name),
    weightG: weightGrams(spec, box),
    quoteNo: cost.quoteNo || '',
    grainOk: imposition.grainOk,
  }
  const exportGuide = {
    scene: '点击方案预览文件可在右侧查看包装印刷方案；结构、拼版、工艺与报价都集中在同一份方案中。',
    dieline: '刀模展开图.dxf 为 1:1 图纸，交给刀模厂前需结构工程师复核。',
    imposition: '拼版图.svg 与 拼版图.dxf 为拼版与标记示意；印刷机咬口、色标需按厂内标准调整。',
    cutting: imposition.roll ? '开纸图.svg 为卷材分切位置，需核对卷向。' : '开纸图.svg 为全张切纸示意，切纸刀数与顺序需按开料设备复核。',
    model: !box.mesh.triangleCount ? '平面方案仅提供二维图纸。' : '包装盒.obj 与 包装盒.stl 是折合状态三维模型，不含装配约束。',
    quote: '报价单.md 与 报价明细.csv 为规则估算，正式报价需供应商确认。',
  }
  return {
    printing,
    preflight,
    bom,
    process,
    cost,
    risks,
    assumptions,
    warnings,
    summary,
    exportGuide,
  }
}

export default { assemblePlan }
