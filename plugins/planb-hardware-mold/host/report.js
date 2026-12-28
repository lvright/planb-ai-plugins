/**
 * 五金模具方案报告：把分析、设计、工艺与报价渲染成说明书、报价单、工艺卡与四张 CSV。
 *
 * 本模块只消费传入数据，不读文件、不查目录，因此同一输入必然得到同一份文本；
 * HTML 自包含（内联样式、无脚本、无外链），可直接在预览里打开或打印。
 */
import { businessText, thicknessSourceLabel, flatPatternModeLabel, flatPatternSourceLabel } from './wording.js'

import { practiceRows, equipmentChecks } from './design-review.js'

const REPORT_TITLE = '五金模具方案说明书'
const DISCLAIMER = '本报告中的价格、工时、交期与选型均为参考估算，不构成报价或交期承诺；正式报价需工厂核价与排产确认，图纸需经审签。'
const FONT_FAMILY = "'PingFang SC','Microsoft YaHei','Noto Sans SC','Helvetica Neue',Arial,sans-serif"
const SEVERITY_LABELS = { high: '高', medium: '中', low: '低' }
const CONFIDENCE_LABELS = { low: '低', medium: '中', high: '高' }
const VERDICT_LABELS = { suitable: '常规适合', conditional: '有条件通过', 'not-recommended': '不建议' }
const FALLBACK_BOUNDARIES = [
  '设计/工艺/报价是参数化工程估算，不是经审签的模具图或厂商报价单',
  '没有冲压仿真（材料流动、回弹补偿、成形极限、模具应力/疲劳），没有真实试模数据，没有 CAM 刀路与 GD&T 公差分配',
  '折弯回弹只给经验补偿建议，不做回弹仿真；连续模排样为规则排样，不替代工艺工程师评审',
  '二维图纸的尺寸标注为参考尺寸，不是经审签正式图',
  '深拉深/复杂成形等应由拉深模/专业厂完成，本方案只覆盖冷冲压（冲裁/冲孔/折弯）',
]
const DETAIL_LABELS = { machining: '加工级', schematic: '示意级' }
const STATUS_LABELS = { pass: '通过', warn: '注意', fail: '未通过' }
const ARTIFACT_FORMAT_LABELS = {
  hmold: '交互方案', md: '文档', html: '报告', csv: '表格', pdf: '打印版', png: '图片',
  dxf: '二维图纸', svg: '矢量图', step: '三维模型', stl: '三维模型',
}

function detailLabel(value) {
  return DETAIL_LABELS[String(value || '').toLowerCase()] || '示意级'
}

function artifactFormatLabel(value) {
  return ARTIFACT_FORMAT_LABELS[String(value || '').toLowerCase()] || '文件'
}

function blankMethodLabel(value) {
  const text = String(value || '').trim()
  if (!text || text === 'surface-area/neutral-layer') return '表面积/中性层法'
  return text
}

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : (fallback === undefined ? 0 : fallback)
}

function roundTo(value, digits) {
  const factor = 10 ** (digits === undefined ? 2 : digits)
  return Math.round(finite(value) * factor) / factor
}

function num(value, digits) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return roundTo(parsed, digits === undefined ? 2 : digits).toFixed(digits === undefined ? 2 : digits)
}

function amount(value) {
  return num(value, 2)
}

function dim(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return roundTo(parsed, 1).toFixed(1)
}

function integer(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return String(Math.round(parsed))
}

function pct(value) {
  return num(value, 1) + '%'
}

function textOf(value, fallback) {
  const result = String(value === undefined || value === null ? '' : value).trim()
  return result || (fallback === undefined ? '—' : fallback)
}

function arrayOf(value) {
  return Array.isArray(value) ? value : []
}

function objectOf(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function escapeXml(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function escapeHtml(value) {
  return escapeXml(value)
}

function escapeCsv(value) {
  const result = String(value === undefined || value === null ? '' : value)
  if (/[",\n]/.test(result)) return '"' + result.replace(/"/g, '""') + '"'
  return result
}

function markdownCell(value) {
  return String(value === undefined || value === null ? '' : value).replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function table(head, rows) {
  return { type: 'table', head, rows }
}

function kv(rows) {
  return table(['项目', '内容'], rows)
}

function list(items) {
  return { type: 'ul', items: arrayOf(items).map((item) => String(item)) }
}

function para(text) {
  return { type: 'p', text: String(text) }
}

function note(text) {
  return { type: 'note', text: String(text) }
}

function subhead(text) {
  return { type: 'h3', text: String(text) }
}

const OPENING_SHAPE_LABELS = {
  circle: '圆孔',
  rect: '矩形开口',
  slot: '长槽开口',
  'rounded-rect': '圆角矩形开口',
  polygon: '异形开口',
}

function openingShapeLabel(shape) {
  return OPENING_SHAPE_LABELS[String(shape || '').toLowerCase()] || textOf(shape, '开口')
}

function openingSizeText(opening) {
  const diameter = finite(opening && opening.diameterMm, 0)
  if (diameter > 0) return 'Φ' + num(diameter, 2)
  return dim(opening && opening.widthMm) + ' × ' + dim(opening && opening.heightMm)
}

function punchShapeText(punch) {
  const kind = textOf(punch && punch.kind)
  if (kind === 'profile') return '异形冲头（' + openingShapeLabel(punch && punch.shape) + '）'
  if (finite(punch && punch.diameterMm) > 0) return '圆孔冲头'
  if (kind === 'blank') return '落料凸模'
  if (kind === 'cut-off') return '切断凸模'
  if (kind === 'bend') return '折弯凸模'
  return kind || '冲头'
}

function punchSizeText(punch) {
  const kind = textOf(punch && punch.kind)
  const length = finite(punch && punch.lengthMm, 0)
  if (kind === 'profile') return dim(punch && punch.widthMm) + ' × ' + dim(punch && punch.heightMm) + ' × ' + dim(length)
  if (finite(punch && punch.diameterMm) > 0) return 'Φ' + dim(punch && punch.diameterMm) + ' × ' + dim(length)
  return dim(length)
}

function collectReportOpenings(analysis) {
  const product = objectOf(objectOf(analysis).product)
  const openings = arrayOf(product.openings)
  if (openings.length) {
    return openings.map((opening) => ({
      id: textOf(opening.id),
      shape: textOf(opening.shape, 'circle'),
      name: textOf(opening.name, openingShapeLabel(opening.shape)),
      stage: textOf(opening.stage, 'web'),
      diameterMm: finite(opening.diameterMm, 0),
      widthMm: finite(opening.widthMm, 0),
      heightMm: finite(opening.heightMm, 0),
      areaMm2: finite(opening.areaMm2, 0),
      perimeterMm: finite(opening.perimeterMm, 0),
      xMm: finite(opening.xMm, 0),
      yMm: finite(opening.yMm, 0),
    }))
  }
  return arrayOf(product.holes).map((hole, index) => ({
    id: textOf(hole.id, 'H' + (index + 1)),
    shape: 'circle',
    name: '圆孔',
    stage: 'web',
    diameterMm: finite(hole.diameterMm, 0),
    widthMm: finite(hole.diameterMm, 0),
    heightMm: finite(hole.diameterMm, 0),
    areaMm2: 0,
    perimeterMm: 0,
    xMm: finite(hole.xMm, 0),
    yMm: finite(hole.yMm, 0),
  }))
}

function severityLabel(value) {
  return SEVERITY_LABELS[String(value || '').toLowerCase()] || textOf(value, '低')
}

function confidenceLabel(value) {
  return CONFIDENCE_LABELS[String(value || '').toLowerCase()] || textOf(value, '低')
}

function verdictLabel(value) {
  return VERDICT_LABELS[String(value || '').toLowerCase()] || textOf(value, '未评估')
}

function sectionTitle(index, title) {
  return index + '. ' + title
}

function sourceWarnings(analysis) {
  const source = objectOf(objectOf(analysis).source)
  return arrayOf(source.warnings).map((item) => businessText(item))
}

function overviewSection(data) {
  const analysis = objectOf(data.analysis)
  const design = objectOf(data.design)
  const part = objectOf(design.part)
  const dieType = objectOf(design.dieType)
  const dieBase = objectOf(design.dieBase)
  const press = objectOf(design.press)
  const cost = objectOf(data.cost)
  const process = objectOf(data.process)
  const fit = objectOf(data.processFit)
  const source = objectOf(analysis.source)
  const blocks = []
  blocks.push(kv([
    ['方案名称', textOf(data.name)],
    ['零件名称', textOf(part.name, textOf(data.name))],
    ['输入来源', textOf(source.file, '—') + (source.format ? '（' + String(source.format).toUpperCase() + '）' : '')],
    ['工艺可行性', verdictLabel(fit.verdict) + (fit.summary ? '：' + textOf(fit.summary) : '')],
    ['板材/板厚', textOf(part.materialName || part.materialId) + ' · ' + dim(part.thicknessMm) + ' mm'],
    ['展开尺寸', dim(part.blankLengthMm) + ' × ' + dim(part.blankWidthMm) + ' mm'],
    ['孔/折弯', integer(part.holeCount) + ' 孔 · ' + integer(part.bendCount) + ' 折弯'],
    ['模具类型', textOf(dieType.name) + '（' + integer(dieType.stationCount) + ' 工位）'],
    ['模架', textOf(dieBase.brand) + ' ' + textOf(dieBase.code, '—') + '（' + dim(dieBase.wMm) + '×' + dim(dieBase.lMm) + ' mm）'],
    ['压力机', integer(press.tonnageT) + ' T（' + textOf(press.model) + '）'],
    ['交期', integer(process.leadTimeDays) + ' 个工作日'],
    ['模具总价', amount(cost.totalCny) + ' 元（含税，单件摊销 ' + amount(cost.perPartCny) + ' 元）'],
    ['报价单号', textOf(cost.quoteNo)],
  ]))
  blocks.push(note('本报告为参数化工程估算：价格为规则区间典型值，不是供应商报价单；图纸为参考图，开模前需工艺评审与图纸审签。'))
  return { id: 'overview', title: '输入摘要与结论', blocks }
}

function productSection(data) {
  const design = objectOf(data.design)
  const part = objectOf(design.part)
  const analysis = objectOf(data.analysis)
  const product = objectOf(analysis.product)
  const features = objectOf(part.features)
  const blocks = []
  blocks.push(kv([
    ['材料', textOf(part.materialName || design.material && design.material.displayName, part.materialId)],
    ['材料类别', textOf(part.materialClassLabel, textOf(design.material && design.material.materialClass))],
    ['板厚', dim(part.thicknessMm) + ' mm（来源：' + thicknessSourceLabel(part.thicknessSource) + '）'],
    ['展开尺寸', dim(part.blankLengthMm) + ' × ' + dim(part.blankWidthMm) + ' mm'],
    ['展开模式', flatPatternModeLabel(part.flatPattern && part.flatPattern.mode, part.developed ? 'bent-flat-pattern' : 'flat-view')],
    ['展开面积', num(part.flatAreaMm2, 1) + ' mm²'],
    ['展开周长', num(part.flatPerimeterMm, 1) + ' mm'],
    ['单件重量', num(part.weightG, 1) + ' g'],
    ['圆孔 / 异形开口', integer(part.circleCount || part.holeCount) + ' / ' + integer(part.profileCount) + '（开口合计 ' + integer(part.openingCount || part.holeCount) + '）'],
    ['折弯数', integer(part.bendCount)],
    ['特征统计', '孔 ' + integer(features.hole) + '、槽 ' + integer(features.slot) + '、缺口 ' + integer(features.notch) + '、凹坑 ' + integer(features.pocket)],
    ['实体数 / 面数', integer(product.solidCount) + ' / ' + integer(product.faceCount)],
  ]))
  if (textOf(part.processType) === 'deep-draw') {
    const wall = objectOf(part.wallThicknessRangeMm)
    blocks.push(note('成形件：目标组件 ' + textOf(part.componentName, '—') + '，拉深深度 ' + dim(part.drawDepthMm) + ' mm；板厚 '
      + dim(part.thicknessMm) + ' mm（来源 ' + thicknessSourceLabel(part.thicknessSource) + '），壁厚采样 ' + dim(wall.min) + '–' + dim(wall.max) + ' mm'
      + (part.uniform === false ? '，非等料厚' : '') + '。成形方案按深拉深假设，展开毛坯为面积/中性层估算，正式开模前需工艺复核。'))
  }
  const holes = arrayOf(product.holes)
  if (holes.length) {
    blocks.push(subhead('孔位清单'))
    blocks.push(table(['编号', '直径（mm）', 'X（mm）', 'Y（mm）', '贯通', '方向'], holes.map((hole) => [
      textOf(hole.id), num(hole.diameterMm, 4), num(hole.xMm, 4), num(hole.yMm, 4), hole.through === false ? '否' : '是', hole.mode === 'side' ? '侧向' : '轴向',
    ])))
  }
  const bends = arrayOf(design.bends)
  if (bends.length) {
    blocks.push(subhead('折弯清单与回弹补偿建议'))
    blocks.push(table(['编号', '角度（°）', '内 R（mm）', '折弯线长（mm）', '方向', '最小 R（mm）', '回弹补偿（°）', '说明'], bends.map((bend) => [
      textOf(bend.id), num(bend.angleDeg, 1), num(bend.radiusMm, 2), num(bend.lengthMm, 1), textOf(bend.direction, '—'),
      num(bend.minRadiusMm, 2), num(bend.compensationDeg, 1), textOf(bend.note, ''),
    ])))
    blocks.push(note('折弯回弹按材料经验值给补偿建议，未做回弹仿真；实际补偿以试模修正为准。'))
  }
  const analysisRisks = arrayOf(analysis.risks)
  if (analysisRisks.length) {
    blocks.push(subhead('输入 DFM 风险'))
    blocks.push(table(['等级', '风险'], analysisRisks.map((risk) => [severityLabel(risk.severity), textOf(risk.title) + '：' + textOf(risk.detail)])))
  }
  return { id: 'product', title: '产品与展开', blocks }
}

function flatPatternSection(data) {
  const design = objectOf(data.design)
  const part = objectOf(design.part)
  const flat = objectOf(part.flatPattern)
  const punches = arrayOf(design.punches)
  const openings = collectReportOpenings(data.analysis)
  const openingCount = openings.length || finite(part.openingCount, 0)
  const circleCount = openings.length ? openings.filter((item) => item.shape === 'circle').length : finite(part.circleCount, 0)
  const profileCount = openings.length ? openingCount - circleCount : finite(part.profileCount, 0)
  const blocks = []
  blocks.push(kv([
    ['展开模式', flatPatternModeLabel(flat.mode, part.developed ? 'bent-flat-pattern' : 'flat-view')],
    ['展开来源', flatPatternSourceLabel(flat.source, '图纸解析')],
    ['展开毛坯（长 × 宽 × 厚）', dim(flat.lengthMm || part.blankLengthMm) + ' × ' + dim(flat.widthMm || part.blankWidthMm) + ' × ' + dim(part.thicknessMm) + ' mm'],
    ['展开面积 / 周长', num(part.flatAreaMm2, 1) + ' mm² / ' + num(part.flatPerimeterMm, 1) + ' mm'],
    ['开口总数', integer(openingCount) + '（圆孔 ' + integer(circleCount) + ' / 异形 ' + integer(profileCount) + '）'],
    ['开口周长合计', num(part.openingPerimeterMm, 1) + ' mm'],
    ['折弯数', integer(part.bendCount) + ' 处'],
    ['单件重量', num(part.weightG, 1) + ' g'],
  ]))
  if (finite(flat.webWidthMm) > 0 || finite(flat.flangeBottomMm) > 0 || finite(flat.flangeTopMm) > 0) {
    blocks.push(kv([
      ['弯曲截面（中面）', '腹板 ' + dim(flat.webWidthMm) + ' mm，下翼缘 ' + dim(flat.flangeBottomMm) + ' mm，上翼缘 ' + dim(flat.flangeTopMm) + ' mm'],
      ['展开前板厚', dim(flat.thicknessMm) + ' mm' + (finite(flat.measuredThicknessMm) > 0 && Math.abs(finite(flat.measuredThicknessMm) - finite(flat.thicknessMm)) > 0.001 ? '，实测 ' + dim(flat.measuredThicknessMm) + ' mm' : '')],
    ]))
  }
  if (textOf(flat.note, '')) blocks.push(note('展开说明：' + textOf(flat.note)))
  const shapeMap = new Map()
  for (const opening of openings) {
    const width = opening.widthMm > 0 ? opening.widthMm : opening.diameterMm
    const height = opening.heightMm > 0 ? opening.heightMm : opening.diameterMm
    const found = shapeMap.get(opening.shape)
    if (found) {
      found.count += 1
      found.areaMm2 += opening.areaMm2
      found.perimeterMm += opening.perimeterMm
      found.widths.push(width)
      found.heights.push(height)
    } else {
      shapeMap.set(opening.shape, { shape: opening.shape, count: 1, areaMm2: opening.areaMm2, perimeterMm: opening.perimeterMm, widths: [width], heights: [height] })
    }
  }
  const shapes = Array.from(shapeMap.values())
  if (shapes.length) {
    blocks.push(subhead('开口类型统计'))
    blocks.push(table(['开口类型', '数量', '最小宽（mm）', '最小高（mm）', '面积合计（mm²）', '周长合计（mm）'], shapes.map((shape) => [
      openingShapeLabel(shape.shape), integer(shape.count),
      num(Math.min(...shape.widths.filter((value) => value > 0)), 2), num(Math.min(...shape.heights.filter((value) => value > 0)), 2),
      num(shape.areaMm2, 1), num(shape.perimeterMm, 1),
    ])))
  }
  if (openings.length) {
    blocks.push(subhead('开口明细（展开坐标）'))
    blocks.push(table(['编号', '类型', '名称', '中心 X / Y（mm）', '尺寸（mm）', '面积（mm²）', '周长（mm）', '区域'], openings.map((opening) => [
      textOf(opening.id), openingShapeLabel(opening.shape), textOf(opening.name),
      num(opening.xMm, 2) + ' / ' + num(opening.yMm, 2), openingSizeText(opening),
      num(opening.areaMm2, 1), num(opening.perimeterMm, 1), textOf(opening.stage, 'web'),
    ])))
  }
  const profilePunches = punches.filter((punch) => textOf(punch.kind) === 'profile')
  if (profilePunches.length) {
    blocks.push(subhead('异形冲头'))
    blocks.push(table(['编号', '名称', '开口类型', '轮廓（宽 × 高 × 长，mm）', '数量', '材料', '单价（元）', '金额（元）'], profilePunches.map((punch) => [
      textOf(punch.id), textOf(punch.name), openingShapeLabel(punch.shape),
      dim(punch.widthMm) + ' × ' + dim(punch.heightMm) + ' × ' + dim(punch.lengthMm),
      integer(punch.quantity), textOf(punch.materialName), amount(punch.unitPriceCny), amount(punch.priceCny),
    ])))
    blocks.push(note('异形开口由异形冲头与凹模镶块线割/电火花加工，BOM 与报价已计异形冲头料费；刃口强度、废料排出与防跳屑需工艺评审。'))
  } else if (openingCount > 0) {
    blocks.push(note('本方案未生成异形冲头：当前模具类型只覆盖部分工序，异形开口需在其余模具中补足（见工序章节与风险与假设）。'))
  }
  blocks.push(note('展开毛坯不替代工艺展开图：弯曲件按中面规则化展开，翼缘孔按法兰带中心映射，端部缺口与折弯让位未逐段还原；矩形近似轮廓仅用于落料/模架估算。'))
  return { id: 'flat-pattern', title: '展开毛坯与开口', blocks }
}

function formingSection(data) {
  const design = objectOf(data.design)
  const part = objectOf(design.part)
  const forming = objectOf(design.forming)
  const force = objectOf(design.force)
  const clearance = objectOf(design.clearance)
  const press = objectOf(design.press)
  const shell = objectOf(part.shell)
  const wall = objectOf(part.wallThicknessRangeMm)
  const risks = arrayOf(data.risks).filter((risk) => ['non-uniform-wall', 'blank-estimate-low', 'formed-shell-assumption', 'forming-no-holes'].includes(textOf(risk.code)))
  const blocks = []
  blocks.push(kv([
    ['成形类型', '深拉深成形 · 落料 + 拉深 + 修边/冲孔'],
    ['目标组件', textOf(part.componentName, '—') + (forming.selectedSolidIndex !== undefined && forming.selectedSolidIndex !== null ? '（外壳实体 #' + integer(forming.selectedSolidIndex) + '）' : '')],
    ['外壳外形尺寸', num(shell.bboxMm && shell.bboxMm[0], 2) + ' × ' + num(shell.bboxMm && shell.bboxMm[1], 2) + ' × ' + num(shell.bboxMm && shell.bboxMm[2], 2) + ' mm'],
    ['拉深深度', num(part.drawDepthMm, 3) + ' mm'],
    ['拉深比 / 极限 / 次数', num(force.drawRatio, 3) + ' / ' + num(force.limitingDrawRatio, 2) + ' / ' + integer(force.drawCount) + ' 次'],
    ['毛坯（长 × 宽 × 厚）', num(part.blankLengthMm, 2) + ' × ' + num(part.blankWidthMm, 2) + ' × ' + num(part.thicknessMm, 4) + ' mm'],
    ['毛坯估算', blankMethodLabel(part.blankEstimate && part.blankEstimate.method) + '，置信度 ' + confidenceLabel(part.blankEstimate && part.blankEstimate.confidence) + '，修边余量 ' + dim(part.blankEstimate && part.blankEstimate.allowanceMm) + ' mm'],
    ['板厚 / 壁厚采样', num(part.thicknessMm, 4) + ' mm（' + thicknessSourceLabel(part.thicknessSource) + '）· ' + num(wall.min, 2) + '–' + num(wall.max, 2) + ' mm ' + (part.uniform === false ? '非等料厚' : '')],
    ['拉深间隙 / 建议圆角', dim(clearance.drawClearanceFactor) + '×t（' + dim(clearance.drawingMm) + ' mm）· 凹模 R' + dim(clearance.dieRadiusMm) + ' / 凸模 R' + dim(clearance.punchRadiusMm) + ' mm'],
  ]))
  blocks.push(table(['力 / 校核项', '计算值', '说明'], [
    ['落料/修边冲裁力', num(force.blankingKn) + ' kN', '落料周长 × 板厚 × 抗剪强度 / 1000'],
    ['拉深力', num(force.drawingKn) + ' kN', '圆筒公式 ' + num(force.drawForceCylindricalKn) + ' kN 与周长公式 ' + num(force.drawForcePerimeterKn) + ' kN 取大值'],
    ['压边力', num(force.blankHolderKn) + ' kN', '压边面积 ' + num(force.holderAreaMm2, 1) + ' mm² × 比压 ' + num(force.blankHolderPressureMPa, 3) + ' MPa'],
    ['卸料力', num(force.strippingKn) + ' kN', '冲裁/拉深力 × ' + num(force.strippingFactor, 2)],
    ['合计（保守叠加）', num(force.totalKn) + ' kN', '落料工位 + 拉深工位同行程保守叠加'],
    ['所需吨位', num(force.pressTonnageT) + ' T', '合计 × 安全系数 ' + num(force.safetyFactor, 2) + ' / 9.80665'],
    ['含公称力利用率', num(force.requiredLoadTonnageT) + ' T', '按压力机公称力利用率 ≤' + pct(finite(force.pressLoadRatio, 0.8) * 100) + ' 折算'],
    ['选用压力机', integer(press.tonnageT) + ' T · ' + textOf(press.model), '闭合高度 ' + dim(press.closingHeightMm) + ' mm，装模高度 ' + dim(press.shutHeightMinMm) + '–' + dim(press.shutHeightMm) + ' mm'],
  ]))
  if (textOf(force.method, '')) blocks.push(note('计算方法：' + textOf(force.method)))
  if (risks.length) {
    blocks.push(subhead('成形风险'))
    blocks.push(table(['等级', '风险', '说明'], risks.map((risk) => [severityLabel(risk.severity), textOf(risk.title), textOf(risk.detail)])))
  }
  blocks.push(note('以上为解析式工艺校核，不是有限元仿真：没有材料流动/回弹/起皱/拉裂仿真与真实试模数据；成形件非等料厚时按名义板厚估算，正式开模前必须由工艺工程师复核。'))
  return { id: 'forming', title: '成形（深拉深）工艺', blocks }
}

function feasibilitySection(data) {
  const fit = objectOf(data.processFit)
  const blocks = []
  if (!Object.keys(fit).length) {
    blocks.push(para('未获得工艺可行性判定，本方案按常规冷冲压件估算；请在生成前先完成板件分析。'))
    return { id: 'feasibility', title: '工艺可行性', blocks }
  }
  blocks.push(kv([
    ['判定', verdictLabel(fit.verdict)],
    ['置信度', confidenceLabel(fit.confidence)],
    ['材料', textOf(fit.materialDisplay, fit.material)],
    ['产品类型', textOf(fit.productTypeLabel, fit.productType)],
    ['适用工艺', textOf(fit.supportedProcess)],
    ['摘要', textOf(fit.summary)],
  ]))
  const checks = arrayOf(fit.checks)
  if (checks.length) {
    blocks.push(table(['检查项', '结论', '说明'], checks.map((check) => [
      textOf(check.title, check.code), check.level === 'block' ? '阻断' : (check.level === 'warn' ? '注意' : '通过'), textOf(check.detail),
    ])))
  }
  const cautions = arrayOf(fit.cautions)
  if (cautions.length) {
    blocks.push(subhead('工艺注意项'))
    blocks.push(list(cautions.map((item) => textOf(item.title) + '：' + textOf(item.detail) + (item.suggestion ? '；建议：' + textOf(item.suggestion) : ''))))
  }
  const blockers = arrayOf(fit.blockers)
  if (blockers.length) {
    blocks.push(subhead('阻断项'))
    blocks.push(list(blockers.map((item) => textOf(item.title) + '：' + textOf(item.detail))))
  }
  const alternatives = arrayOf(fit.alternatives)
  if (alternatives.length) {
    blocks.push(subhead('替代工艺'))
    blocks.push(list(alternatives))
  }
  if (fit.verdict === 'conditional') blocks.push(note('判定为有条件通过：本方案假设注意项可在开模前通过评审关闭，未关闭前不可直接开模。'))
  return { id: 'feasibility', title: '工艺可行性', blocks }
}

function dieTypeSection(data) {
  const design = objectOf(data.design)
  const dieType = objectOf(design.dieType)
  const plan = objectOf(design.processPlan)
  const blocks = []
  blocks.push(kv([
    ['模具类型', textOf(dieType.name)],
    ['工位数', integer(dieType.stationCount)],
    ['选择依据', textOf(dieType.reason)],
  ]))
  const operations = arrayOf(plan.operations)
  if (operations.length) {
    blocks.push(subhead('本模工序'))
    blocks.push(table(['序号', '工位', '工序', '说明'], operations.map((item) => [integer(item.seq), integer(item.station), textOf(item.name), textOf(item.note, '')])))
  }
  const companion = arrayOf(plan.companionOperations)
  if (companion.length) {
    blocks.push(subhead('另需模具/工序（未计入本报价）'))
    blocks.push(table(['工序', '说明'], companion.map((item) => [textOf(item.name), textOf(item.note, '')])))
    blocks.push(note('本方案主模不覆盖上述工序，报价与交期只针对主模；其余模具需另行核价。'))
  }
  return { id: 'die-type', title: '模具类型与工序', blocks }
}

function stripSection(data) {
  const design = objectOf(data.design)
  const strip = objectOf(design.strip)
  const part = objectOf(design.part)
  const blocks = []
  if (textOf(objectOf(design.dieType).id) === 'draw-die') {
    blocks.push(para('成形模按单张毛坯落料 + 拉深，不使用条料排样；毛坯为面积/中性层估算，需按工艺展开图复核。'))
    blocks.push(kv([
      ['下料方式', '单张毛坯落料'],
      ['毛坯尺寸', dim(part.blankLengthMm) + ' × ' + dim(part.blankWidthMm) + ' × ' + dim(part.thicknessMm) + ' mm'],
      ['毛坯面积', num(part.blankAreaMm2, 1) + ' mm²'],
      ['修边余量', dim(part.blankEstimate && part.blankEstimate.allowanceMm) + ' mm'],
      ['估算置信度', confidenceLabel(part.blankEstimate && part.blankEstimate.confidence)],
    ]))
    return { id: 'strip', title: '下料与毛坯', blocks }
  }
  if (textOf(strip.mode, 'none') === 'none' || finite(strip.widthMm) <= 0) {
    blocks.push(para('单工序模/复合模为整体落料，不使用条料排样；板料按展开外形下料。'))
    blocks.push(kv([
      ['排样方式', '无（整体落料）'],
      ['模具类型', textOf(objectOf(design.dieType).name)],
    ]))
    return { id: 'strip', title: '排样', blocks }
  }
  blocks.push(kv([
    ['排样方式', textOf(strip.mode) === 'double-row' ? '双排排样' : '单排排样'],
    ['送料方向', textOf(strip.feedDirection)],
    ['条宽（标准卷宽）', dim(strip.widthMm) + ' mm' + (finite(strip.requiredWidthMm) > 0 ? '（所需 ' + dim(strip.requiredWidthMm) + ' mm）' : '')],
    ['步距', dim(strip.pitchMm) + ' mm'],
    ['搭边 / 边距', dim(strip.bridgeMm) + ' / ' + dim(strip.edgeMm) + ' mm'],
    ['排数', integer(strip.rowCount)],
    ['材料利用率', pct(strip.utilizationPct)],
    ['每千件条料重量', num(strip.materialWeightPer1000Kg, 1) + ' kg'],
    ['工位数', integer(strip.stationCount)],
  ]))
  const stages = arrayOf(strip.stages)
  if (stages.length) {
    blocks.push(table(['工位', '名称', '进给（mm）', '说明'], stages.map((stage) => [integer(stage.station), textOf(stage.name), num(stage.advanceMm, 1), textOf(stage.note, '')])))
  }
  blocks.push(note('规则排样：条宽取标准卷宽最近档，搭边按板厚与连续模规则确定；实际排样与送料机构需工艺评审。'))
  return { id: 'strip', title: '排样', blocks }
}

function dieBaseSection(data) {
  const design = objectOf(data.design)
  const dieBase = objectOf(design.dieBase)
  const press = objectOf(design.press)
  const plates = arrayOf(design.plates)
  const blocks = []
  blocks.push(kv([
    ['模架系列', textOf(dieBase.brand) + ' · ' + textOf(dieBase.seriesName)],
    ['规格', textOf(dieBase.code) + '（W ' + dim(dieBase.wMm) + ' × L ' + dim(dieBase.lMm) + ' × H ' + dim(dieBase.hMm) + ' mm）'],
    ['导柱', 'Φ' + dim(dieBase.guidePostDiaMm) + ' × ' + integer(dieBase.guidePostCount) + ' 根'],
    ['上下模座厚度', dim(dieBase.upperShoeMm) + ' / ' + dim(dieBase.lowerShoeMm) + ' mm'],
    ['闭合高度', dim(dieBase.closingHeightMm) + ' mm'],
    ['装模高度余量', dim(press.shutHeightMarginMm) + ' mm' + (finite(press.padMm) > 0 ? '（需加垫板约 ' + dim(press.padMm) + ' mm）' : '')],
    ['模架参考价', amount(dieBase.priceCny) + ' 元（成套采购，计入标准件）'],
    ['选型余量', dim(dieBase.marginMm) + ' mm/边'],
    ['是否超标准档', dieBase.oversized ? '是，按非标模架估算' : '否'],
  ]))
  if (plates.length) {
    blocks.push(subhead('模板结构'))
    blocks.push(table(['编号', '名称', '角色', '尺寸（mm）', '板厚（mm）', '数量', '材料', '重量（kg）', '金额（元）', '备注'], plates.map((plate) => [
      textOf(plate.id), textOf(plate.name), textOf(plate.role),
      dim(plate.wMm) + '×' + dim(plate.lMm), dim(plate.thicknessMm), integer(plate.quantity || 1),
      textOf(plate.materialName), num(plate.weightKg, 1), amount(plate.priceCny), textOf(plate.note, ''),
    ])))
    blocks.push(note('上/下模座随标准模架成套采购，板件行金额为 0（已含在标准件「标准模架」行）；工作板按料费 + 备料粗加工估算，精加工与热处理工时见报价。'))
  }
  return { id: 'die-base', title: '模架与板件结构', blocks }
}

function punchSection(data) {
  const design = objectOf(data.design)
  const punches = arrayOf(design.punches)
  const blocks = []
  if (!punches.length) {
    blocks.push(para('未生成冲头明细（当前模具类型不含冲裁/折弯凸模）。'))
    return { id: 'punches', title: '冲头与凹模', blocks }
  }
  const kindMap = new Map()
  for (const punch of punches) {
    const kind = textOf(punch.kind, 'other')
    const found = kindMap.get(kind)
    if (found) {
      found.count += 1
      found.pieces += Math.max(1, finite(punch.quantity, 1))
      found.amountCny += finite(punch.priceCny, 0)
    } else {
      kindMap.set(kind, { kind, count: 1, pieces: Math.max(1, finite(punch.quantity, 1)), amountCny: finite(punch.priceCny, 0) })
    }
  }
  blocks.push(table(['冲头分组', '项目数', '件数', '金额（元）'], Array.from(kindMap.values()).map((group) => [
    punchShapeText({ kind: group.kind }), integer(group.count), integer(group.pieces), amount(group.amountCny),
  ])))
  blocks.push(table(['编号', '名称', '类型', '轮廓 / 尺寸（mm）', '数量', '材料', '硬度', '工位', '单价（元）', '金额（元）', '备注'], punches.map((punch) => [
    textOf(punch.id), textOf(punch.name), punchShapeText(punch), punchSizeText(punch),
    integer(punch.quantity), textOf(punch.materialName), textOf(punch.hardnessHRC, '—'), integer(punch.station),
    amount(punch.unitPriceCny), amount(punch.priceCny), textOf(punch.note, ''),
  ])))
  blocks.push(note('凹模板为刃口工作板，圆孔与异形开口的刃口均按展开轮廓配作；异形冲头数量与金额已计入物料清单和报价材料费。'))
  return { id: 'punches', title: '冲头与凹模', blocks }
}

function forceSection(data) {
  const design = objectOf(data.design)
  const force = objectOf(design.force)
  const clearance = objectOf(design.clearance)
  const press = objectOf(design.press)
  const blocks = []
  if (textOf(objectOf(design.dieType).id) === 'draw-die') {
    blocks.push(kv([
      ['落料单边间隙', dim(clearance.punchingMm) + ' mm（材料系数 ' + pct(clearance.factorPct) + '）'],
      ['拉深单边间隙', dim(clearance.drawingMm) + ' mm（板厚 × ' + num(clearance.drawClearanceFactor, 2) + '）'],
      ['凹模 / 凸模圆角', 'R' + dim(clearance.dieRadiusMm) + ' / R' + dim(clearance.punchRadiusMm) + ' mm'],
      ['落料周长 / 抗剪强度', num(force.shearPerimeterMm, 1) + ' mm / ' + num(force.shearStrengthMPa, 0) + ' MPa'],
    ]))
    blocks.push(table(['力', '计算值（kN）', '说明'], [
      ['落料 / 修边冲裁力', num(force.blankingKn), '落料周长 × 板厚 × 抗剪强度 / 1000'],
      ['拉深力', num(force.drawingKn), '圆筒公式 ' + num(force.drawForceCylindricalKn) + ' 与周长公式 ' + num(force.drawForcePerimeterKn) + ' 取大值'],
      ['压边力', num(force.blankHolderKn), '压边面积 ' + num(force.holderAreaMm2, 1) + ' mm² × 比压 ' + num(force.blankHolderPressureMPa, 3) + ' MPa'],
      ['卸料力', num(force.strippingKn), '冲裁/拉深力 × ' + num(force.strippingFactor, 2)],
      ['合计（保守叠加）', num(force.totalKn), '落料工位 + 拉深工位同行程保守叠加'],
      ['所需吨位', num(force.pressTonnageT), '合计 × 安全系数 ' + num(force.safetyFactor, 2) + ' / 9.80665'],
      ['含公称力利用率', num(force.requiredLoadTonnageT), '按压力机公称力利用率 ≤' + pct(finite(force.pressLoadRatio, 0.8) * 100) + ' 折算'],
    ]))
    blocks.push(table(['压力机校核', '结果'], [
      ['选用压力机', integer(press.tonnageT) + ' T · ' + textOf(press.model)],
      ['台面尺寸', dim(press.tableWMm) + ' × ' + dim(press.tableLMm) + ' mm（模架 ' + dim(objectOf(design.dieBase).wMm) + ' × ' + dim(objectOf(design.dieBase).lMm) + ' mm）'],
      ['台面装夹校核', press.tableFit === false ? '不满足，需换大台面或确认装夹' : '满足'],
      ['模具闭合高度', dim(press.closingHeightMm) + ' mm'],
      ['压力机装模高度', dim(press.shutHeightMinMm) + ' – ' + dim(press.shutHeightMm) + ' mm'],
      ['垫板需求', finite(press.padMm) > 0 ? '需加垫板约 ' + dim(press.padMm) + ' mm' : '无需垫板'],
      ['校核说明', textOf(press.checkNote)],
    ]))
    blocks.push(note('成形力为解析式估算（拉深力取圆筒/周长公式较大值，压边力按比压，总力按落料+拉深两工位保守叠加），不是有限元仿真；回弹、起皱与拉裂需试模验证。'))
    return { id: 'force', title: '成形力与压力机', blocks }
  }
  blocks.push(kv([
    ['冲裁单边间隙', dim(clearance.punchingMm) + ' mm（材料系数 ' + pct(clearance.factorPct) + '）'],
    ['折弯间隙', dim(clearance.bendingMm) + ' mm（板厚 × ' + num(clearance.bendingFactor, 2) + '）'],
    ['冲裁周长', num(force.shearPerimeterMm, 1) + ' mm（含孔）'],
    ['抗剪强度', num(force.shearStrengthMPa, 0) + ' MPa'],
  ]))
  blocks.push(table(['力', '计算值（kN）', '说明'], [
    ['冲裁力', num(force.shearingKn), '冲裁周长 × 板厚 × 抗剪强度 / 1000'],
    ['卸料力', num(force.strippingKn), '冲裁力 × ' + num(force.strippingFactor, 2)],
    ['折弯力', num(force.bendingKn), '折弯线长 × 板厚² × 抗拉强度 × 系数 / (R + t)'],
    ['合计', num(force.totalKn), '冲裁 + 卸料 + 折弯'],
    ['所需吨位', num(force.pressTonnageT), '合计 × 安全系数 ' + num(force.safetyFactor, 2) + ' / 9.80665'],
    ['含公称力利用率', num(force.requiredLoadTonnageT), '按压力机公称力利用率 ' + pct(force.pressLoadRatio * 100 || 80) + ' 折算'],
  ]))
  blocks.push(table(['压力机校核', '结果'], [
    ['选用压力机', integer(press.tonnageT) + ' T · ' + textOf(press.model)],
    ['台面尺寸', dim(press.tableWMm) + ' × ' + dim(press.tableLMm) + ' mm（模架 ' + dim(objectOf(design.dieBase).wMm) + ' × ' + dim(objectOf(design.dieBase).lMm) + ' mm）'],
    ['台面装夹校核', press.tableFit === false ? '不满足，需换大台面或确认装夹' : '满足'],
    ['模具闭合高度', dim(press.closingHeightMm) + ' mm'],
    ['压力机装模高度', dim(press.shutHeightMinMm) + ' – ' + dim(press.shutHeightMm) + ' mm'],
    ['垫板需求', finite(press.padMm) > 0 ? '需加垫板约 ' + dim(press.padMm) + ' mm' : '无需垫板'],
    ['校核说明', textOf(press.checkNote)],
  ]))
  const bendDetails = arrayOf(force.bendDetails)
  if (bendDetails.length) {
    blocks.push(subhead('折弯力明细'))
    blocks.push(table(['折弯', '折弯线长（mm）', '内 R（mm）', '折弯力（kN）'], bendDetails.map((item) => [textOf(item.id), dim(item.lengthMm), dim(item.radiusMm), num(item.forceKn)])))
  }
  return { id: 'force', title: '冲裁/折弯力与压力机', blocks }
}

function bomSection(data) {
  const design = objectOf(data.design)
  const plates = arrayOf(design.plates)
  const punches = arrayOf(design.punches)
  const parts = arrayOf(design.standardParts)
  const bom = objectOf(design.bom)
  const blocks = []
  blocks.push(table(['类别', '项目数', '金额（元）'], [
    ['板件（自制，含随模架采购的模座结构行）', integer(plates.length), amount(bom.platesCny)],
    ['冲头（自制）', integer(punches.length), amount(bom.punchesCny)],
    ['标准件（外购，含标准模架）', integer(parts.length), amount(bom.standardPartsCny)],
    ['BOM 合计', integer(plates.length + punches.length + parts.length), amount(bom.totalCny)],
  ]))
  blocks.push(note('BOM 合计与报价材料费 + 标准件费同口径（物料合计 ' + amount(design.bomTotalCny) + ' 元）；详细清单见物料清单与标准件清单。'))
  const punchKindMap = new Map()
  for (const punch of punches) {
    const kind = punchShapeText(punch)
    const found = punchKindMap.get(kind)
    if (found) {
      found.count += 1
      found.amountCny += finite(punch.priceCny, 0)
    } else {
      punchKindMap.set(kind, { kind, count: 1, amountCny: finite(punch.priceCny, 0) })
    }
  }
  if (punches.length) {
    blocks.push(subhead('冲头分组（含异形冲头）'))
    blocks.push(table(['冲头类型', '项目数', '金额（元）'], Array.from(punchKindMap.values()).map((group) => [group.kind, integer(group.count), amount(group.amountCny)])))
  }
  const groups = Array.from(new Set(parts.map((part) => textOf(part.category))))
  if (parts.length) {
    blocks.push(subhead('标准件分组'))
    blocks.push(table(['类别', '项目'], groups.map((category) => [category, parts.filter((part) => textOf(part.category) === category).map((part) => textOf(part.name) + ' ×' + integer(part.quantity)).join('、')])))
  }
  return { id: 'bom', title: 'BOM 摘要', blocks }
}

function standardPartsSection(data) {
  const parts = arrayOf(objectOf(data.design).standardParts)
  const blocks = []
  if (!parts.length) {
    blocks.push(para('未提供标准件清单；报价按缺项警告处理。'))
    return { id: 'standard-parts', title: '标准件清单', blocks }
  }
  blocks.push(table(['序号', '类别', '名称', '规格', '标准', '材料', '数量', '单位', '单价（元）', '金额（元）'], parts.map((part, index) => [
    integer(part.no || index + 1), textOf(part.category), textOf(part.name), textOf(part.spec, '—'), textOf(part.standard, '—'),
    textOf(part.material, '—'), integer(part.quantity), textOf(part.unit, '件'), amount(part.unitPriceCny), amount(part.priceCny),
  ])))
  return { id: 'standard-parts', title: '标准件清单', blocks }
}

function processSection(data) {
  const process = objectOf(data.process)
  const route = arrayOf(process.route)
  const blocks = []
  blocks.push(kv([
    ['总工时', num(process.totalHours, 2) + ' 小时'],
    ['工艺金额', amount(process.totalAmountCny) + ' 元（工序工时 × 区域费率）'],
    ['交期', integer(process.leadTimeDays) + ' 个工作日'],
    ['每日工时', num(process.workingHoursPerDay, 1) + ' 小时'],
    ['工序数', integer(route.length)],
  ]))
  if (route.length) {
    blocks.push(table(['序号', '阶段', '工序', '车间', '准备（h）', '加工（h）', '合计（h）', '费率（元/h）', '金额（元）', '天数'], route.map((item) => [
      integer(item.seq), textOf(item.stage), textOf(item.name), textOf(item.workshop),
      num(item.setupHours, 2), num(item.runHours, 2), num(item.hours, 2), num(item.rateCnyPerHour, 2), amount(item.amountCny), integer(item.days),
    ])))
  } else {
    blocks.push(para('缺少工艺路线数据，工艺与交期为占位说明。'))
  }
  const milestones = arrayOf(process.milestones)
  if (milestones.length) {
    blocks.push(subhead('里程碑'))
    blocks.push(table(['里程碑', '第几天'], milestones.map((item) => [textOf(item.name), integer(item.day)])))
  }
  const notes = arrayOf(process.notes)
  if (notes.length) {
    blocks.push(subhead('工艺说明'))
    blocks.push(list(notes))
  }
  return { id: 'process', title: '制造工艺与交期', blocks }
}

function costSection(data) {
  const cost = objectOf(data.cost)
  const blocks = []
  blocks.push(kv([
    ['报价单号', textOf(cost.quoteNo)],
    ['币种/地区', textOf(cost.currency, 'CNY') + ' / ' + textOf(cost.regionName)],
    ['材料费', amount(cost.materialCny) + ' 元'],
    ['标准件费', amount(cost.standardPartsCny) + ' 元'],
    ['加工费', amount(cost.machiningCny) + ' 元'],
    ['设计费', amount(cost.designCny) + ' 元'],
    ['热处理费', amount(cost.heatTreatmentCny) + ' 元'],
    ['试模费', amount(cost.tryoutCny) + ' 元'],
    ['管理费与风险金', amount(finite(cost.managementCny) + finite(cost.riskReserveCny)) + ' 元'],
    ['利润', amount(cost.profitCny) + ' 元'],
    ['税金', amount(cost.taxCny) + ' 元'],
    ['含税总价', amount(cost.totalCny) + ' 元'],
    ['不含税价', amount(cost.exTaxCny) + ' 元'],
    ['单件摊销', amount(cost.perPartCny) + ' 元'],
  ]))
  const groups = arrayOf(cost.groups)
  if (groups.length) {
    blocks.push(subhead('费用分组'))
    blocks.push(table(['费用组', '金额（元）', '占比'], groups.map((group) => [textOf(group.name), amount(group.amountCny), pct(group.pct)])))
  }
  const sensitivity = arrayOf(cost.sensitivity)
  if (sensitivity.length) {
    blocks.push(subhead('敏感性分析（单因素）'))
    blocks.push(table(['情景', '总价（元）', '变化', '说明'], sensitivity.map((item) => [
      textOf(item.label), amount(item.totalCny), (finite(item.deltaPct) >= 0 ? '+' : '') + num(item.deltaPct, 1) + '%', textOf(item.note, ''),
    ])))
  }
  const estimateRange = objectOf(cost.estimateRange)
  if (finite(estimateRange.lowCny) > 0 || finite(estimateRange.highCny) > 0) {
    blocks.push(subhead('估算区间与置信度'))
    blocks.push(table(['情形', '金额（元）'], [
      ['低价情形', amount(estimateRange.lowCny)],
      ['典型估算', amount(estimateRange.typicalCny)],
      ['高价情形', amount(estimateRange.highCny)],
    ]))
    blocks.push(para('区间浮动：-' + num(estimateRange.lowPct, 1) + '% ~ +' + num(estimateRange.highPct, 1) + '%；置信度 ' + confidenceLabel(estimateRange.confidence) + '；方法 ' + textOf(estimateRange.method, '规则区间')))
    const basis = arrayOf(estimateRange.basis)
    if (basis.length) blocks.push(list(basis))
  }
  const drivers = arrayOf(cost.drivers)
  if (drivers.length) {
    blocks.push(subhead('成本驱动项'))
    blocks.push(table(['驱动项', '金额（元）', '占比', '影响'], drivers.map((driver) => [
      textOf(driver.label), amount(driver.amountCny), pct(driver.sharePct), driver.impact === 'high' ? '高' : (driver.impact === 'medium' ? '中' : '低') + '：' + textOf(driver.note, ''),
    ])))
  }
  const terms = objectOf(cost.terms)
  blocks.push(subhead('报价条款'))
  blocks.push(list([
    '报价有效期：' + integer(terms.validityDays) + ' 天',
    '付款方式：' + textOf(terms.payment),
    '交货期：' + integer(terms.leadTimeDays) + ' 个工作日',
    '备注：' + textOf(terms.note),
  ]))
  blocks.push(note('报价为估算，不是厂商报价单；供应商询价包已随方案一并生成。'))
  return { id: 'cost', title: '报价摘要', blocks }
}

function riskSection(data) {
  const risks = arrayOf(data.risks)
  const design = objectOf(data.design)
  const cost = objectOf(data.cost)
  const process = objectOf(data.process)
  const blocks = []
  if (risks.length) {
    blocks.push(table(['等级', '风险', '说明', '建议'], risks.map((risk) => [
      severityLabel(risk.severity), textOf(risk.title), textOf(risk.detail), textOf(risk.suggestion, '—'),
    ])))
  } else {
    blocks.push(para('未发现高置信度风险（不代表可以直接开模，仍需工艺评审与图纸审签）。'))
  }
  const assumptions = [...arrayOf(design.assumptions), ...arrayOf(cost.assumptions)]
  const uniqueAssumptions = Array.from(new Set(assumptions.map((item) => String(item)).filter(Boolean)))
  if (uniqueAssumptions.length) {
    blocks.push(subhead('估算假设'))
    blocks.push(list(uniqueAssumptions))
  }
  const warnings = Array.from(new Set([...arrayOf(data.warnings), ...sourceWarnings(data.analysis), ...arrayOf(design.warnings), ...arrayOf(cost.notes)].filter(Boolean))).map((item) => businessText(item))
  if (warnings.length) {
    blocks.push(subhead('生成警告'))
    blocks.push(list(warnings.slice(0, 30)))
  }
  void process
  return { id: 'risks', title: '风险与假设', blocks }
}

function boundarySection(data) {
  const blocks = []
  const boundaries = arrayOf(data.boundaries)
  blocks.push(list(boundaries.length ? boundaries : FALLBACK_BOUNDARIES))
  const detail = textOf(data.detail, 'schematic')
  blocks.push(kv([
    ['几何精细度', detail === 'machining' ? '加工级（真实板件开孔、加工图纸、装配与干涉检查）' : '示意级（快速装配与示意图纸）'],
    ['二维图纸', integer(arrayOf(data.drawingsMeta).length) + ' 张'],
    ['交付物', integer(arrayOf(data.artifacts).length) + ' 项'],
  ]))
  if (detail !== 'machining') blocks.push(note('当前为示意级几何；需要加工级图纸与装配时，请重新生成加工级方案。'))
  return { id: 'boundaries', title: '能力边界', blocks }
}

function artifactSection(data) {
  const artifacts = arrayOf(data.artifacts)
  const drawings = arrayOf(data.drawingsMeta)
  const blocks = []
  if (drawings.length) {
    blocks.push(table(['图纸', '图幅', '二维图纸', '矢量图', '打印版'], drawings.map((sheet) => [
      textOf(sheet.title || sheet.id), textOf(sheet.sheetSize, '—'), textOf(sheet.dxf, '—'), textOf(sheet.svg, '—'), textOf(sheet.pdf, '—'),
    ])))
  }
  if (artifacts.length) {
    blocks.push(subhead('交付物清单'))
    blocks.push(table(['名称', '类型', '路径'], artifacts.slice(0, 60).map((item) => [textOf(item.label || item.id), artifactFormatLabel(item.format), textOf(item.path)])))
  }
  if (!drawings.length && !artifacts.length) blocks.push(para('本次未生成图纸与附加交付物。'))
  return { id: 'artifacts', title: '交付物', blocks }
}


function detailSection(data) {
  const manufacturing = objectOf(data.manufacturing)
  const detailCheck = objectOf(manufacturing.detailCheck)
  const featureSummary = objectOf(manufacturing.detailFeatureSummary)
  const blocks = []
  if (arrayOf(detailCheck.checks).length) {
    const summary = objectOf(detailCheck.summary)
    blocks.push(kv([
      ['细节校核', '通过 ' + integer(summary.pass) + ' / 警告 ' + integer(summary.warn) + ' / 失败 ' + integer(summary.fail)],
      ['标准件覆盖', '标准件 ' + integer(objectOf(detailCheck.standardsCoverage).standardParts)
        + ' 项，含代号 ' + integer(objectOf(detailCheck.standardsCoverage).withCode)
        + ' / 含标准号 ' + integer(objectOf(detailCheck.standardsCoverage).withStandard)],
    ]))
    blocks.push(table(['校核项', '状态', '说明'], arrayOf(detailCheck.checks).map((check) => [
      textOf(check.label), STATUS_LABELS[String(check.status || '')] || textOf(check.status), textOf(check.detail),
    ])))
  } else {
    blocks.push(note('本次没有细节校核数据（未生成加工级装配计划）。'))
  }
  const byKind = objectOf(featureSummary.byKind)
  const kinds = Object.keys(byKind)
  if (kinds.length) {
    blocks.push(subhead('板件特征摘要'))
    blocks.push(table(['特征', '数量'], kinds.sort().map((kind) => [kind, integer(byKind[kind])])))
  }
  return { id: 'detail', title: '细节工程校核', blocks }
}

function designReviewSection(data) {
  const design = data.design || {}
  const manufacturing = data.manufacturing || {}
  const assembly = manufacturing.assembly
  const checks = equipmentChecks(design, assembly)
  const labels = { pass: '符合所列条件', warn: '待核对', fail: '不满足' }
  const blocks = [
    { type: 'h3', text: design.machineLimits ? '现场机台净值核对' : '目录机台初筛，待核实实际设备' },
    table(['项目', '结果', '依据及余量'], checks.map(row => [row.label, labels[row.status], row.detail])),
  ]
  if (checks.some(row => row.status === 'fail')) {
    blocks.push({ type: 'note', text: '机台条件不满足，须调整模具或改选设备并复核，禁止按当前方案装机。' })
  }
  if (manufacturing.drawingDetail === 'stale') {
    blocks.push({ type: 'note', text: '装配已更新，原图纸已过期，请重新出图。' })
  }
  const faces = assembly?.workingFaces
  if (faces) {
    blocks.push(subhead('拉深工作面与轴向脱离'))
    blocks.push(note('制品 ' + faces.sourceFaces + ' 面，实面分离得到凸模 ' + faces.punchFaces + ' 面、顶件块 '
      + faces.ejectorFaces + ' 面。直壁间隙 ' + num(faces.measuredSideMm, 4) + ' mm，最小型面间隙 '
      + num(faces.measuredBottomMm, 4) + ' mm。按刚体抽查轴向脱离位置，局部圆角、回弹和减薄需试模确认。'))
    blocks.push(table(['抬升量（mm）', '最大相交体积（mm³）'], faces.releaseChecks.map(row => [row.liftMm, row.maxOverlapMm3])))
    if (faces.piercings.length) {
      blocks.push(note('底部贯通孔按后冲处理。以下坐标以制品外包络中心为原点，异形孔列外包尺寸，后冲模另行设计。'))
      blocks.push(table(['孔号', 'X（mm）', 'Y（mm）', '尺寸（mm）'], faces.piercings.map(row =>
        [row.id, row.xMm, row.yMm, row.diameterMm ? 'Φ' + row.diameterMm : row.widthMm + ' × ' + row.heightMm])))
    }
  }
  const motion = assembly?.motion
  if (motion) {
    blocks.push({ type: 'h3', text: '开模与卸料' })
    if (motion.stages?.length) {
      blocks.push(table(['动作位置', '上模抬升（mm）', '卸料或压边件抬升（mm）', '导向重合（mm）'],
        motion.stages.map(row => [row.label, row.upperLiftMm, row.stripperLiftMm, row.guideEngagementMm ?? '待核'])))
    }
    if (motion.checks?.length) {
      blocks.push(table(['校核项', '状态', '说明'], motion.checks.map(row => [row.label, labels[row.status], row.detail])))
    }
    blocks.push({ type: 'note', text: motion.note })
  }
  const marking = assembly?.marking || manufacturing.schematicMarking
  if (marking) {
    blocks.push({ type: 'h3', text: marking.marks?.length
      ? '整套模具刻字「' + marking.text + '」共 ' + marking.marks.length + ' 处'
      : '无可用的安全侧面，整套模具未刻字' })
    if (!assembly) blocks.push({ type: 'note', text: '下列位置取自示意装配，仅供复核，不得据此加工。' })
    if (marking.marks?.length) {
      blocks.push(table(['板件', '外侧面', '装配中心 X / Y / Z（mm）', '宽 × 高 × 深（mm）'],
        marking.marks.map(row => [row.name, row.face, row.centerMm.join(' / '),
          [row.widthMm, row.heightMm, row.depthMm].join(' × ')])))
    }
    if (marking.skipped?.length) blocks.push(table(['保留原面', '原因'], marking.skipped.map(row => [row.name, row.reason])))
    blocks.push({ type: 'note', text: '按装配坐标定位，面向外侧面正读，字顶朝上。以零件实体核对字形，简化投影省略笔画。加工前复核装夹、铭牌、油路及表面处理要求。' })
  }
  blocks.push({ type: 'h3', text: '分部件审图清单' },
    table(['部件或工序', '参照资料', '需由设计与工艺人员复核'], practiceRows(design).map(row => row.slice(0, 3))),
    { type: 'note', text: '按合同约定的版本和批准图样复核，表内资料仅供选型与审图。' })
  return { id: 'design-review', title: '装机与部件设计复核', blocks }
}

function buildSections(data) {
  const sections = [
    overviewSection(data),
    designReviewSection(data),
    productSection(data),
    flatPatternSection(data),
    feasibilitySection(data),
    dieTypeSection(data),
    stripSection(data),
    dieBaseSection(data),
    punchSection(data),
    forceSection(data),
    bomSection(data),
    standardPartsSection(data),
    processSection(data),
    costSection(data),
    riskSection(data),
    detailSection(data),
    boundarySection(data),
    artifactSection(data),
  ]
  // 成形模（draw-die）在展开毛坯之后插入深拉深工艺章节，旧 flat 报告章节顺序不变
  if (textOf(objectOf(objectOf(data.design).dieType).id) === 'draw-die') sections.splice(4, 0, formingSection(data))
  return sections.map((section, index) => ({ ...section, index: index + 1 }))
}

function renderMarkdownBlock(block) {
  if (!block) return []
  if (block.type === 'p') return [String(block.text || ''), '']
  if (block.type === 'h3') return ['### ' + String(block.text || ''), '']
  if (block.type === 'note') return ['> ' + String(block.text || '').replace(/\n/g, ' '), '']
  if (block.type === 'ul') return [...arrayOf(block.items).map((item) => '- ' + String(item)), '']
  if (block.type === 'table') {
    const head = arrayOf(block.head).map(markdownCell)
    const lines = ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |']
    for (const row of arrayOf(block.rows)) lines.push('| ' + arrayOf(row).map(markdownCell).join(' | ') + ' |')
    lines.push('')
    return lines
  }
  return []
}

function renderMarkdown(data, sections) {
  const lines = []
  const design = objectOf(data.design)
  const cost = objectOf(data.cost)
  const process = objectOf(data.process)
  lines.push('# ' + REPORT_TITLE + ' · ' + textOf(data.name))
  lines.push('')
  lines.push('> 零件：' + textOf(objectOf(design.part).name, textOf(data.name))
    + ' · 报价单号：' + textOf(cost.quoteNo)
    + ' · 模具总价：' + amount(cost.totalCny) + ' 元'
    + ' · 交期：' + integer(process.leadTimeDays) + ' 个工作日'
    + ' · 生成口径：' + detailLabel(data.detail))
  lines.push('')
  for (const section of sections) {
    lines.push('## ' + sectionTitle(section.index, section.title))
    lines.push('')
    for (const block of section.blocks) {
      for (const line of renderMarkdownBlock(block)) lines.push(line)
    }
  }
  lines.push('---')
  lines.push('')
  lines.push(DISCLAIMER)
  lines.push('')
  return lines.join('\n')
}

const REPORT_CSS = [
  ':root { color-scheme: light; }',
  '* { box-sizing: border-box; }',
  'body { margin: 0; background: #f4f6fa; color: #0b1526; font-family: ' + FONT_FAMILY + '; font-size: 14px; line-height: 1.7; }',
  '.report { max-width: 1120px; margin: 0 auto; padding: 36px 28px 56px; background: #ffffff; }',
  '.report-head { border-bottom: 2px solid #0b1526; padding-bottom: 14px; margin-bottom: 6px; }',
  '.report-head h1 { font-size: 26px; line-height: 1.3; margin: 0 0 8px; font-weight: 650; }',
  '.report-head .meta { margin: 0; color: #5b6b7f; font-size: 13px; }',
  '.report h2 { font-size: 19px; margin: 34px 0 12px; padding-bottom: 6px; border-bottom: 1px solid #e4e9f1; font-weight: 600; }',
  '.report h3 { font-size: 15px; margin: 22px 0 8px; font-weight: 650; }',
  '.report p { margin: 10px 0; }',
  '.report ul { margin: 10px 0; padding-left: 22px; }',
  '.report li { margin: 4px 0; }',
  '.table-wrap { overflow-x: auto; margin: 12px 0; }',
  'table { border-collapse: collapse; width: 100%; font-size: 13px; }',
  'th, td { border: 1px solid #e4e9f1; padding: 6px 10px; text-align: left; vertical-align: top; }',
  'th { background: #f4f6fa; font-weight: 600; white-space: nowrap; }',
  'td { word-break: break-word; }',
  '.callout { margin: 14px 0; padding: 12px 16px; border-left: 3px solid #1f74e0; background: #f2f7ff; border-radius: 0 6px 6px 0; }',
  '.footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #e4e9f1; color: #5b6b7f; font-size: 12px; }',
  '@page { size: A4; margin: 14mm; }',
  '@media print { body { background: #ffffff; } .report { max-width: none; padding: 0; } .table-wrap { overflow: visible; } table { break-inside: avoid; page-break-inside: avoid; } h2 { break-after: avoid; page-break-after: avoid; } }',
].join('\n')

function renderHtmlBlock(block) {
  if (!block) return ''
  if (block.type === 'p') return '<p>' + escapeHtml(block.text) + '</p>'
  if (block.type === 'h3') return '<h3>' + escapeHtml(block.text) + '</h3>'
  if (block.type === 'note') return '<div class="callout">' + escapeHtml(block.text) + '</div>'
  if (block.type === 'ul') return '<ul>' + arrayOf(block.items).map((item) => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>'
  if (block.type === 'table') {
    const head = arrayOf(block.head).map((cell) => '<th scope="col">' + escapeHtml(cell) + '</th>').join('')
    const rows = arrayOf(block.rows).map((row) => '<tr>' + arrayOf(row).map((cell) => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>').join('')
    return '<div class="table-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
  }
  return ''
}

function renderHtml(data, sections) {
  const design = objectOf(data.design)
  const cost = objectOf(data.cost)
  const process = objectOf(data.process)
  const parts = []
  parts.push('<!DOCTYPE html>')
  parts.push('<html lang="zh-CN">')
  parts.push('<head>')
  parts.push('<meta charset="utf-8">')
  parts.push('<meta name="viewport" content="width=device-width, initial-scale=1">')
  parts.push('<title>' + escapeHtml(REPORT_TITLE + ' · ' + textOf(data.name)) + '</title>')
  parts.push('<style>' + REPORT_CSS + '</style>')
  parts.push('</head>')
  parts.push('<body>')
  parts.push('<main class="report">')
  parts.push('<header class="report-head">')
  parts.push('<h1>' + escapeHtml(REPORT_TITLE + ' · ' + textOf(data.name)) + '</h1>')
  parts.push('<p class="meta">零件 ' + escapeHtml(textOf(objectOf(design.part).name, textOf(data.name)))
    + ' · 报价单号 ' + escapeHtml(textOf(cost.quoteNo))
    + ' · 模具总价 ' + escapeHtml(amount(cost.totalCny)) + ' 元'
    + ' · 交期 ' + escapeHtml(integer(process.leadTimeDays)) + ' 个工作日</p>')
  parts.push('</header>')
  for (const section of sections) {
    parts.push('<section id="' + escapeHtml(section.id) + '">')
    parts.push('<h2>' + escapeHtml(sectionTitle(section.index, section.title)) + '</h2>')
    for (const block of section.blocks) parts.push(renderHtmlBlock(block))
    parts.push('</section>')
  }
  parts.push('<footer class="footer">' + escapeHtml(DISCLAIMER) + '</footer>')
  parts.push('</main>')
  parts.push('</body>')
  parts.push('</html>')
  return parts.join('\n') + '\n'
}

function detailCsvCells(item = {}) {
  return [
    escapeCsv(textOf(item.fit, '—')),
    escapeCsv(textOf(item.tolerance, '—')),
    escapeCsv(textOf(item.standardCode, item.standard || '—')),
    escapeCsv(textOf(item.dataQuality, '—')),
  ]
}

function buildBomCsv(data) {
  const design = objectOf(data.design)
  const rows = ['序号,类别,名称,规格,材料,数量,单位,单价（元）,金额（元）,备注,配合,公差,标准号,数据质量']
  let index = 0
  for (const plate of arrayOf(design.plates)) {
    index += 1
    rows.push([index, escapeCsv('板件'), escapeCsv(textOf(plate.name)), escapeCsv(dim(plate.wMm) + '×' + dim(plate.lMm) + '×' + dim(plate.thicknessMm)), escapeCsv(textOf(plate.materialName)), integer(plate.quantity || 1), escapeCsv(textOf(plate.unit, '件')), amount(plate.unitPriceCny), amount(plate.priceCny), escapeCsv(textOf(plate.note, '')), ...detailCsvCells(plate)].join(','))
  }
  for (const punch of arrayOf(design.punches)) {
    index += 1
    const category = textOf(punch.kind) === 'profile' ? '异形冲头' : '冲头'
    const spec = punchSizeText(punch) + ' · ' + punchShapeText(punch)
    rows.push([index, escapeCsv(category), escapeCsv(textOf(punch.name)), escapeCsv(spec), escapeCsv(textOf(punch.materialName)), integer(punch.quantity), escapeCsv(textOf(punch.unit, '件')), amount(punch.unitPriceCny), amount(punch.priceCny), escapeCsv(textOf(punch.note, '')), ...detailCsvCells(punch)].join(','))
  }
  for (const part of arrayOf(design.standardParts)) {
    index += 1
    rows.push([index, escapeCsv('标准件'), escapeCsv(textOf(part.name)), escapeCsv(textOf(part.spec)), escapeCsv(textOf(part.material)), integer(part.quantity), escapeCsv(textOf(part.unit, '件')), amount(part.unitPriceCny), amount(part.priceCny), escapeCsv(textOf(part.note, '')), ...detailCsvCells(part)].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildStandardPartsCsv(data) {
  const rows = ['序号,类别,名称,规格,标准,材料,数量,单位,单价（元）,金额（元）,配合,公差,标准号,数据质量']
  for (const part of arrayOf(objectOf(data.design).standardParts)) {
    rows.push([integer(part.no), escapeCsv(textOf(part.category)), escapeCsv(textOf(part.name)), escapeCsv(textOf(part.spec)), escapeCsv(textOf(part.standard)), escapeCsv(textOf(part.material)), integer(part.quantity), escapeCsv(textOf(part.unit, '件')), amount(part.unitPriceCny), amount(part.priceCny), ...detailCsvCells(part)].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildProcessCsv(data) {
  const rows = ['序号,阶段,工序,车间,设备,工时,费率（元/小时）,金额（元）,天数,备注']
  for (const item of arrayOf(objectOf(data.process).route)) {
    rows.push([integer(item.seq), escapeCsv(textOf(item.stage)), escapeCsv(textOf(item.name)), escapeCsv(textOf(item.workshop)), escapeCsv(textOf(item.equipment)), num(item.hours, 2), num(item.rateCnyPerHour, 2), amount(item.amountCny), integer(item.days), escapeCsv(textOf(item.note, ''))].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildQuoteCsv(data) {
  const rows = ['序号,费用组,项目,规格,数量,单位,单价（元）,金额（元）,备注']
  for (const line of arrayOf(objectOf(data.cost).lines)) {
    rows.push([integer(line.no), escapeCsv(textOf(line.group)), escapeCsv(textOf(line.name, textOf(line.item))), escapeCsv(textOf(line.spec)), num(line.qty, 2), escapeCsv(textOf(line.unit)), amount(line.unitPriceCny), amount(line.amountCny), escapeCsv(textOf(line.note, ''))].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildQuoteMarkdown(data) {
  const cost = objectOf(data.cost)
  const design = objectOf(data.design)
  const lines = []
  lines.push('# 五金冲压模具报价单')
  lines.push('')
  lines.push('> 报价单号：' + textOf(cost.quoteNo) + ' · 零件：' + textOf(objectOf(design.part).name, textOf(data.name)) + ' · 币种：' + textOf(cost.currency, 'CNY') + ' · 地区：' + textOf(cost.regionName))
  lines.push('')
  lines.push('## 报价明细')
  lines.push('')
  lines.push('| 序号 | 费用组 | 项目 | 规格 | 数量 | 单位 | 单价（元） | 金额（元） | 备注 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const line of arrayOf(cost.lines)) {
    lines.push('| ' + [integer(line.no), textOf(line.group), textOf(line.name, textOf(line.item)), textOf(line.spec), num(line.qty, 2), textOf(line.unit), amount(line.unitPriceCny), amount(line.amountCny), textOf(line.note, '')].map(markdownCell).join(' | ') + ' |')
  }
  lines.push('')
  lines.push('## 报价汇总')
  lines.push('')
  lines.push('| 费用组 | 金额（元） | 占比 |')
  lines.push('| --- | --- | --- |')
  for (const group of arrayOf(cost.groups)) lines.push('| ' + [textOf(group.name), amount(group.amountCny), pct(group.pct)].map(markdownCell).join(' | ') + ' |')
  lines.push('| **含税总价** | **' + amount(cost.totalCny) + '** | 100.0% |')
  lines.push('| 不含税价 | ' + amount(cost.exTaxCny) + ' | — |')
  lines.push('| 单件摊销 | ' + amount(cost.perPartCny) + ' | — |')
  lines.push('')
  const estimateRange = objectOf(cost.estimateRange)
  if (finite(estimateRange.typicalCny) > 0) {
    lines.push('## 估算区间与置信度')
    lines.push('')
    lines.push('| 情形 | 金额（元） |')
    lines.push('| --- | --- |')
    lines.push('| 低价情形 | ' + amount(estimateRange.lowCny) + ' |')
    lines.push('| 典型估算 | ' + amount(estimateRange.typicalCny) + ' |')
    lines.push('| 高价情形 | ' + amount(estimateRange.highCny) + ' |')
    lines.push('')
    lines.push('- 区间浮动：-' + num(estimateRange.lowPct, 1) + '% ~ +' + num(estimateRange.highPct, 1) + '%')
    lines.push('- 区间方法：' + textOf(estimateRange.method, '规则区间') + '（确定性规则，同一输入结果一致）')
    lines.push('- 置信度：' + confidenceLabel(estimateRange.confidence) + (Number.isFinite(Number(estimateRange.confidenceScore)) ? '（评分 ' + integer(estimateRange.confidenceScore) + '）' : ''))
    for (const item of arrayOf(estimateRange.basis)) if (textOf(item, '')) lines.push('- ' + item)
    lines.push('')
  }
  const sensitivity = arrayOf(cost.sensitivity)
  if (sensitivity.length) {
    lines.push('## 敏感性分析')
    lines.push('')
    lines.push('| 情景 | 总价（元） | 变化 | 说明 |')
    lines.push('| --- | --- | --- | --- |')
    for (const item of sensitivity) lines.push('| ' + [textOf(item.label), amount(item.totalCny), (finite(item.deltaPct) >= 0 ? '+' : '') + num(item.deltaPct, 1) + '%', textOf(item.note, '')].map(markdownCell).join(' | ') + ' |')
    lines.push('')
  }
  const drivers = arrayOf(cost.drivers)
  if (drivers.length) {
    lines.push('## 成本驱动项')
    lines.push('')
    lines.push('| 驱动项 | 金额（元） | 占比 | 说明 |')
    lines.push('| --- | --- | --- | --- |')
    for (const driver of drivers) lines.push('| ' + [textOf(driver.label), amount(driver.amountCny), pct(driver.sharePct), textOf(driver.note, '')].map(markdownCell).join(' | ') + ' |')
    lines.push('')
  }
  const assumptions = arrayOf(cost.assumptions)
  if (assumptions.length) {
    lines.push('## 估算假设')
    lines.push('')
    for (const item of assumptions) lines.push('- ' + item)
    lines.push('')
  }
  const terms = objectOf(cost.terms)
  lines.push('## 条款')
  lines.push('')
  lines.push('- 报价有效期：' + integer(terms.validityDays) + ' 天')
  lines.push('- 付款方式：' + textOf(terms.payment))
  lines.push('- 交货期：' + integer(terms.leadTimeDays) + ' 个工作日')
  lines.push('- 备注：' + textOf(terms.note))
  lines.push('')
  const rfq = objectOf(cost.rfq)
  if (rfq.schema) {
    lines.push('## 供应商询价包')
    lines.push('')
    lines.push('- 询价包：' + textOf(rfq.title, '五金冲压模具询价包'))
    lines.push('- 询价包包含 BOM 摘要、技术要求、交期与供应商填写表，可直接发送供应商')
    lines.push('')
  }
  const notes = arrayOf(cost.notes)
  if (notes.length) {
    lines.push('## 说明')
    lines.push('')
    for (const item of notes) lines.push('- ' + item)
    lines.push('')
  }
  lines.push('---')
  lines.push('')
  lines.push(DISCLAIMER)
  lines.push('')
  return lines.join('\n')
}

function buildProcessMarkdown(data) {
  const process = objectOf(data.process)
  const design = objectOf(data.design)
  const lines = []
  lines.push('# 五金冲压模具工艺卡')
  lines.push('')
  lines.push('> 零件：' + textOf(objectOf(design.part).name, textOf(data.name)) + ' · 模具类型：' + textOf(objectOf(design.dieType).name) + ' · 交期：' + integer(process.leadTimeDays) + ' 个工作日 · 合计工时：' + num(process.totalHours, 2) + ' 小时 · 工艺金额：' + amount(process.totalAmountCny) + ' 元')
  lines.push('')
  lines.push('## 工序路线')
  lines.push('')
  lines.push('| 序号 | 阶段 | 工序 | 车间 | 设备 | 准备（h） | 加工（h） | 合计（h） | 费率（元/h） | 金额（元） | 天数 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const item of arrayOf(process.route)) {
    lines.push('| ' + [integer(item.seq), textOf(item.stage), textOf(item.name), textOf(item.workshop), textOf(item.equipment), num(item.setupHours, 2), num(item.runHours, 2), num(item.hours, 2), num(item.rateCnyPerHour, 2), amount(item.amountCny), integer(item.days)].map(markdownCell).join(' | ') + ' |')
  }
  lines.push('')
  const milestones = arrayOf(process.milestones)
  if (milestones.length) {
    lines.push('## 里程碑')
    lines.push('')
    lines.push('| 里程碑 | 第几天 |')
    lines.push('| --- | --- |')
    for (const item of milestones) lines.push('| ' + markdownCell(textOf(item.name)) + ' | ' + integer(item.day) + ' |')
    lines.push('')
  }
  const notes = arrayOf(process.notes)
  if (notes.length) {
    lines.push('## 说明')
    lines.push('')
    for (const item of notes) lines.push('- ' + item)
    lines.push('')
  }
  lines.push('---')
  lines.push('')
  lines.push('本工艺卡为规则估算，不是经审签工艺文件；实际以工厂排产与设备能力为准。')
  lines.push('')
  return lines.join('\n')
}

export function buildReport(context = {}) {
  const data = context && typeof context === 'object' ? context : {}
  const warnings = []
  const sections = buildSections(data)
  const markdown = renderMarkdown(data, sections)
  const html = renderHtml(data, sections)
  const quoteMarkdown = buildQuoteMarkdown(data)
  const processMarkdown = buildProcessMarkdown(data)
  const csv = {
    bom: buildBomCsv(data),
    standardParts: buildStandardPartsCsv(data),
    process: buildProcessCsv(data),
    quote: buildQuoteCsv(data),
  }
  if (!arrayOf(objectOf(data.process).route).length) warnings.push('报告缺少工艺路线数据，工艺与交期章节为占位说明')
  if (!arrayOf(objectOf(data.cost).lines).length) warnings.push('报告缺少报价明细，报价章节为占位说明')
  if (!arrayOf(objectOf(data.design).plates).length) warnings.push('报告缺少板件数据，模架与板件章节为占位说明')
  return { markdown, html, quoteMarkdown, processMarkdown, csv, warnings }
}
