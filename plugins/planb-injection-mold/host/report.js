/**
 * 模具方案报告：把分析、设计、工艺与报价渲染成说明书、报价单、工艺卡与四张 CSV。
 *
 * 本模块只消费传入的数据，不读文件、不查目录，因此同一份输入必然得到同一份文本；
 * HTML 自包含（内联样式、无脚本、无外链），可直接在预览里打开或另存。
 */
import { geometryRows } from './analyze.js'
import { practiceRows, equipmentChecks, contactReview, complexPracticeReview } from './design-review.js'

const REPORT_TITLE = '注塑模具方案说明书'
const DISCLAIMER = '本报告中的价格、工时、交期与选型均为参考估算，不构成报价或交期承诺；正式报价需工厂核价与排产确认。'
const FONT_FAMILY = "'PingFang SC','Microsoft YaHei','Noto Sans SC','Helvetica Neue',Arial,sans-serif"
const SEVERITY_LABELS = { high: '高', medium: '中', low: '低' }
const CONFIDENCE_LABELS = { low: '低', medium: '中', high: '高' }
const WALL_METHOD_TEXT = { 'ray-sample': '壁厚分布抽样', '2v/s': '体积/面积估算', extrusion: '按板厚拉伸' }
const GATE_TEXT = { direct: '直浇口', side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }
const RUNNER_TEXT = { cold: '冷流道', 'hot-runner': '热流道' }
const COOLING_SIDE_TEXT = { cavity: '型腔侧', core: '型芯侧' }
const SLIDER_KIND_TEXT = { slider: '滑块', lifter: '斜顶' }
const EJECTION_TYPE_TEXT = { 'ejector-pins': '顶针顶出', sleeve: '司筒顶出' }
const UNDERCUT_KIND_TEXT = { 'side-hole': '侧向孔', boss: '横向凸台', 'side-opening': '侧向开口' }
const QUALITY_TEXT = { reference: '参考数据', vendor: '供应商数据' }
const COST_GROUP_TEXT = {
  material: '材料费',
  'standard-parts': '标准件费',
  machining: '加工与装配费',
  design: '设计费',
  trial: '试模费',
  surface: '表面处理费',
  overhead: '管理费与风险金',
  profit: '利润',
  tax: '税金',
}
const PLATE_ROLE_TEXT = {
  clamp: '座板（夹持）',
  ejector: '顶出板',
  spacer: '方铁（垫块）',
  support: '支承板',
  core: '型芯侧模板',
  cavity: '型腔侧模板',
}
const CAE_STATUS_TEXT = {
  completed: '已实际运行并解析结果',
  exported: '仅导出输入包（未实际运行）',
  'solver-missing': '未安装求解器（仅导出输入包）',
  'solver-failed': '求解失败（保留输入包）',
  skipped: '未请求该项分析',
  failed: '执行失败',
  error: '执行失败',
}
const CAE_FILE_KINDS = new Set([
  'cae-readme',
  'calculix-deck',
  'calculix-run-script',
  'calculix-dat',
  'calculix-frd',
  'openfoam-readme',
  'openfoam-run-script',
])
const CAE_FILE_LABELS = {
  'cae-readme': 'CAE 使用说明',
  'calculix-deck': '热弹性分析输入模型',
  'calculix-run-script': '热弹性分析运行脚本',
  'calculix-dat': '热弹性分析结果数据',
  'calculix-frd': '热弹性分析结果模型',
  'openfoam-readme': '注塑流动分析使用说明',
  'openfoam-run-script': '注塑流动分析运行脚本',
  'openfoam-case': '注塑流动分析计算案例',
}

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function roundTo(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

function num(value, digits = 2) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return roundTo(parsed, digits).toFixed(digits)
}

function amount(value) {
  return num(value, 2)
}

function dim(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return roundTo(parsed, 1).toFixed(1) + ' mm'
}

function blankSpec(insert) {
  const size = objectOf(insert.blankSize || insert.size)
  return [size.xMm, size.yMm, size.zMm].map(value => roundTo(value, 6)).join('×') + ' mm'
}

function pct(value) {
  return num(value, 2) + '%'
}

function integer(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return String(Math.round(parsed))
}

function textOf(value, fallback = '—') {
  const text = String(value === undefined || value === null ? '' : value).trim()
  return text || fallback
}

function arrayOf(value) {
  return Array.isArray(value) ? value : []
}

function objectOf(value) {
  return value && typeof value === 'object' ? value : {}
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
  const text = String(value === undefined || value === null ? '' : value)
  if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"'
  return text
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

function severityLabel(value) {
  const key = String(value || '').toLowerCase()
  return SEVERITY_LABELS[key] || textOf(value, '低')
}

function confidenceLabel(value) {
  const key = String(value || '').toLowerCase()
  return CONFIDENCE_LABELS[key] || '低'
}

function labelOf(map, value, fallback = '—') {
  const key = String(value === undefined || value === null ? '' : value)
  return map[key] || textOf(value, fallback)
}

function sectionTitle(index, title) {
  return index + '. ' + title
}

/** 概览：一眼能读到的关键结论。 */
function overviewSection(data) {
  const { name, analysis, design, process, cost } = data
  const options = objectOf(data.options)
  const product = objectOf(objectOf(design).product)
  const moldBase = objectOf(objectOf(design).moldBase)
  const cavity = objectOf(objectOf(design).cavity)
  const gating = objectOf(objectOf(design).gating)
  const machine = objectOf(objectOf(design).machine)
  const source = objectOf(objectOf(analysis).source)
  const costData = objectOf(cost)
  const processData = objectOf(process)
  const gateType = labelOf(GATE_TEXT, gating.type)
  const hotRunner = gating.hotRunner ? '热流道 ' + integer(objectOf(gating.hotRunner).drops) + ' 点' : '冷流道'
  const rows = [
    ['产品名称', textOf(product.name, textOf(name))],
    ['输入来源', textOf(source.base, '3d') === '2d' ? '二维图纸' : '三维模型'],
    ['塑料材料', textOf(product.materialName || product.materialId, textOf(options.material, '—'))],
    ['型腔数量', integer(cavity.count) + ' 腔（' + textOf(cavity.layout, '—') + '）'],
    ['模架', [textOf(moldBase.seriesName), textOf(moldBase.code)].filter(Boolean).join(' ') || '—'],
    ['模具外形', dim(moldBase.wMm) + ' × ' + dim(moldBase.lMm) + ' × ' + dim(moldBase.heightMm)],
    ['浇注方式', gateType + ' · ' + hotRunner],
    ['注塑机吨位', integer(machine.tonnageT) + ' T'],
    ['制造交期', integer(processData.leadTimeDays) + ' 个工作日'],
    ['模具总价', amount(costData.totalCny) + ' 元（含税）'],
    ['单腔成本', amount(costData.perCavityCny) + ' 元 / 腔'],
    ['报价单号', textOf(costData.quoteNo)]
  ]
  const estimateRange = objectOf(costData.estimateRange)
  if (finite(estimateRange.typicalCny) > 0) {
    const insertAt = rows.findIndex((row) => row[0] === '模具总价')
    rows.splice(insertAt + 1, 0, ['估算区间', amount(estimateRange.lowCny) + ' – ' + amount(estimateRange.highCny) + ' 元（置信度 ' + confidenceLabel(estimateRange.confidence) + '，规则区间）'])
  }
  const blocks = [
    ...arrayOf(data.manufacturing?.review).map((message) => ({ type: 'note', text: textOf(message) })),
    { type: 'p', text: '本报告供「' + textOf(product.name, textOf(name)) + '」' + integer(cavity.count) + ' 腔注塑模具方案评审使用，涵盖产品分析、分型与排位、模架与镶件、浇注、冷却、顶出、标准件 BOM、制造工艺、报价与 DFM 风险。' },
    kv(rows),
    { type: 'note', text: DISCLAIMER }
  ]
  return { id: 'overview', title: '概览', blocks }
}

/** 产品分析：几何、壁厚、拔模、孔与特征。 */
function productSection(data) {
  const analysis = objectOf(data.analysis)
  const product = objectOf(analysis.product)
  const source = objectOf(analysis.source)
  const wall = objectOf(product.wallThicknessMm)
  const draft = objectOf(product.draftDeg)
  const features = objectOf(product.features)
  const bbox = objectOf(product.bboxMm)
  const rows = [
    ['外形尺寸', dim(bbox.x) + ' × ' + dim(bbox.y) + ' × ' + dim(bbox.z)],
    ['体积 / 重量', num(product.volumeMm3 / 1000, 2) + ' cm³ / ' + num(product.weightG, 1) + ' g'],
    ['表面积', num(product.surfaceAreaMm2, 2) + ' mm²'],
    ['投影面积', num(product.projectedAreaMm2 / 100, 2) + ' cm²'],
    ['实体 / 面数', integer(product.solidCount) + ' 个 / ' + integer(product.faceCount) + ' 面'],
    ...geometryRows(product.geometry),
    ['壁厚（最小 / 平均）', dim(wall.min) + ' / ' + dim(wall.mean) + '（' + labelOf(WALL_METHOD_TEXT, wall.method) + '）'],
    ['拔模角（最小 / 平均 / 加权）', num(draft.min, 2) + '° / ' + num(draft.mean, 2) + '° / ' + num(draft.weightedMean, 2) + '°'],
    ['特征数量', ['hole', 'pocket', 'step', 'passage', 'chamfer', 'fillet'].map((key) => textOf({ hole: '孔', pocket: '型腔', step: '台阶', passage: '通孔', chamfer: '倒角', fillet: '圆角' }[key]) + ' ' + integer(features[key])).join(' · ')],
    ['孔 / 倒扣', integer(arrayOf(product.holes).length) + ' 个 / ' + integer(arrayOf(product.undercuts).length) + ' 处'],
    ['材料提示', textOf(product.materialHint, '—') + ' · 厚度提示 ' + (product.thicknessHintMm === null || product.thicknessHintMm === undefined ? '—' : dim(product.thicknessHintMm))]
  ]
  const blocks = [
    { type: 'p', text: '输入文件：' + textOf(source.file) + '（' + (textOf(source.base, '3d') === '2d' ? '二维图纸，按主视图轮廓拉伸近似' : '三维模型，按实体几何分析') + '）。' },
    kv(rows)
  ]
  const holes = arrayOf(product.holes)
  if (holes.length) {
    blocks.push({ type: 'h3', text: '孔位清单' })
    blocks.push(table(['编号', '直径', '深度', '通孔', '位置'], holes.map((hole) => [
      textOf(hole.id),
      dim(hole.diameterMm),
      dim(hole.depthMm),
      hole.through ? '是' : '否',
      '(' + dim(hole.xMm) + ', ' + dim(hole.yMm) + ', ' + dim(hole.zMm) + ')'
    ])))
  }
  const undercuts = arrayOf(product.undercuts).slice(0, 12)
  if (undercuts.length) {
    blocks.push({ type: 'h3', text: '倒扣清单（前 12 处）' })
    blocks.push(table(['编号', '类型', '尺寸', '说明'], undercuts.map((undercut) => [
      textOf(undercut.id),
      labelOf(UNDERCUT_KIND_TEXT, undercut.kind),
      dim(undercut.sizeMm),
      textOf(undercut.note)
    ])))
  }
  const drawing = objectOf(analysis.drawing)
  if (drawing.sheet) {
    const sheet = objectOf(drawing.sheet)
    blocks.push({ type: 'h3', text: '图纸信息' })
    blocks.push(kv([
      ['图幅', dim(sheet.widthMm) + ' × ' + dim(sheet.heightMm)],
      ['比例', num(sheet.scale, 2) + ':1'],
      ['标题', textOf(drawing.title)],
      ['轮廓点 / 孔', integer(arrayOf(drawing.outline).length) + ' 点 / ' + integer(arrayOf(drawing.holes).length) + ' 孔'],
      ['图纸厚度', drawing.thicknessMm === null || drawing.thicknessMm === undefined ? '—' : dim(drawing.thicknessMm)]
    ]))
  }
  const notes = [...arrayOf(source.warnings), ...arrayOf(analysis.notes)].filter((item) => textOf(item, ''))
  if (notes.length) {
    blocks.push({ type: 'h3', text: '解析说明' })
    blocks.push({ type: 'ul', items: notes })
  }
  return { id: 'product', title: '产品分析', blocks }
}

/** 分型与排位：分型方向、平面、腔数排布。 */
function cavitySection(data) {
  const design = objectOf(data.design)
  const product = objectOf(design.product)
  const parting = objectOf(design.parting)
  const cavity = objectOf(design.cavity)
  const blocks = [
    { type: 'p', text: '分型方向 ' + textOf(parting.direction, '+Z') + '，分型面位于 Z = ' + dim(parting.planeMm) + '；' + textOf(parting.reason, '按最大投影面分型') + '。' },
    kv([
      ['腔数 / 排位', integer(cavity.count) + ' 腔 · ' + textOf(cavity.layout) + '（' + integer(cavity.rows) + ' 行 × ' + integer(cavity.cols) + ' 列）'],
      ['型腔间距', 'X ' + dim(cavity.pitchXMm) + ' / Y ' + dim(cavity.pitchYMm)],
      ['单边余量', dim(cavity.marginMm)],
      ['收缩缩放', '×' + num(cavity.scaleFactor, 4) + '（' + num(product.shrinkagePct, 2) + '% 收缩率中值）'],
      ['型腔排布外形', dim(cavity.footprintXMm) + ' × ' + dim(cavity.footprintYMm)],
      ['型腔深 / 型芯高', dim(product.cavityDepthMm) + ' / ' + dim(product.coreHeightMm)]
    ])
  ]
  const instances = arrayOf(cavity.instances).slice(0, 12)
  if (instances.length) {
    blocks.push({ type: 'h3', text: '型腔坐标' })
    blocks.push(table(['序号', '编号', '中心 X', '中心 Y', '旋转'], instances.map((instance) => [
      integer(instance.index),
      textOf(instance.label),
      dim(instance.cxMm),
      dim(instance.cyMm),
      num(instance.rotationDeg, 1) + '°'
    ])))
  }
  const notes = arrayOf(parting.notes).filter((item) => textOf(item, ''))
  if (notes.length) blocks.push({ type: 'ul', items: notes })
  return { id: 'parting', title: '分型与排位', blocks }
}

/** 模架与镶件。 */
function moldBaseSection(data) {
  const design = objectOf(data.design)
  const moldBase = objectOf(design.moldBase)
  const guide = objectOf(moldBase.guide)
  const blocks = [
    kv([
      ['模架系列', [textOf(moldBase.seriesName), textOf(moldBase.brand)].filter(Boolean).join(' · ') || '—'],
      ['模架代号', textOf(moldBase.code)],
      ['外形 / 高度', dim(moldBase.wMm) + ' × ' + dim(moldBase.lMm) + ' × ' + dim(moldBase.heightMm)],
      ['模板材料 / 重量', textOf(moldBase.material) + ' · ' + num(moldBase.weightKg, 1) + ' kg'],
      ['模架价格', amount(moldBase.priceCny) + ' 元'],
      ['导柱', 'Φ' + num(guide.pinDiaMm, 1) + ' × ' + integer(guide.pinCount) + ' 支 · ' + textOf(guide.bushingType)],
      ['适用注塑机', integer(moldBase.machineMinT) + '–' + integer(moldBase.machineMaxT) + ' T']
    ])
  ]
  const plates = arrayOf(moldBase.finishedPlates || moldBase.plates)
  if (plates.length) {
    blocks.push({ type: 'h3', text: '模板清单' })
    if (plates.some(row => row.nestedIn)) {
      blocks.push({ type: 'note', text: '顶针推板与固定板嵌在开口式方铁内，闭模高度不重复计入这两块板。方铁承压、底板紧固、复位弹簧与导向须复核。' })
    }
    blocks.push(table(['序号', '名称', '厚度', '宽 × 长', '材料', '作用'], plates.map((plate, index) => [
      String(index + 1),
      textOf(plate.name),
      dim(plate.thicknessMm),
      dim(plate.wMm) + ' × ' + dim(plate.lMm),
      textOf(plate.material),
      labelOf(PLATE_ROLE_TEXT, plate.role)
    ])))
  }
  const inserts = arrayOf(design.inserts)
  if (inserts.length) {
    blocks.push({ type: 'h3', text: '镶件清单' })
    blocks.push(table(['序号', '名称', '材料', '硬度', '毛坯尺寸', '毛坯重量', '热处理', '价格（元）'], inserts.map((insert, index) => {
      const heat = objectOf(insert.heatTreatment)
      return [
        String(index + 1),
        textOf(insert.name),
        textOf(insert.materialName || insert.materialId),
        textOf(insert.hardnessHRC),
        blankSpec(insert),
        num(insert.blankWeightKg, 2) + ' kg',
        heat.type ? textOf(heat.type) + ' ' + textOf(heat.hardnessHRC) : '—',
        amount(insert.priceCny)
      ]
    })))
    if (inserts.some(item => item.blankSize)) {
      const items = ['毛坯按法兰外廓的最小矩形包络估算，未加锯切和磨削余量。']
      for (const insert of inserts.filter(item => item.projectionMm > 0)) {
        items.push(textOf(insert.name) + '基体厚 ' + insert.baseThicknessMm + ' mm，凸高 ' + insert.projectionMm + ' mm，毛坯总高 ' + insert.blankSize.zMm + ' mm。')
      }
      blocks.push({ type: 'ul', items })
    }
  }
  return { id: 'mold-base', title: '模架与镶件', blocks }
}

/** 浇注系统。 */
function gatingSection(data) {
  const design = objectOf(data.design)
  const gating = objectOf(design.gating)
  const gate = objectOf(gating.gate)
  const runner = objectOf(gating.runner)
  const sprue = objectOf(gating.sprue)
  const hotRunner = gating.hotRunner ? objectOf(gating.hotRunner) : null
  const rows = [
      ['浇注类型', labelOf(GATE_TEXT, gating.type)],
    ['浇口', gating.type === 'direct'
      ? '外底中央，入口 Φ' + num(gate.inletMm, 2) + ' mm，出口 Φ' + num(gate.widthMm, 2) + ' mm，单侧锥角 2°'
      : textOf(gate.kind) + ' · 深 ' + dim(gate.depthMm) + ' × 宽 ' + dim(gate.widthMm) + ' · 浇口长度 ' + dim(gate.landMm) + ' · ' + integer(gate.count) + ' 处 · ' + dim(gate.angleDeg) + '° · ' + textOf(gate.location)],
    ['流道', gating.type === 'direct' ? '无分流道，主流道长 ' + num(gate.lengthMm, 4) + ' mm' : labelOf(RUNNER_TEXT, runner.type) + ' · Φ' + dim(runner.diameterMm) + ' · 长 ' + dim(runner.lengthMm) + ' · 截面 ' + num(runner.sectionAreaMm2, 2) + ' mm² · ' + textOf(runner.layout)],
    ['浇口套', textOf(sprue.type) + ' · ' + textOf(sprue.spec) + ' · ' + amount(sprue.priceCny) + ' 元']
  ]
  if (hotRunner) {
    rows.push(['热流道', textOf(hotRunner.type) + ' · ' + integer(hotRunner.drops) + ' 点 · ' + textOf(hotRunner.controller) + ' · ' + amount(hotRunner.priceCny) + ' 元'])
  } else {
    rows.push(['热流道', '未采用（冷流道）'])
  }
  const blocks = [kv(rows)]
  const notes = arrayOf(gating.notes).filter((item) => textOf(item, ''))
  if (hotRunner && textOf(hotRunner.note, '')) notes.push(textOf(hotRunner.note))
  if (notes.length) blocks.push({ type: 'ul', items: notes })
  return { id: 'gating', title: '浇注系统', blocks }
}

/** 冷却系统。 */
function coolingSection(data) {
  const design = objectOf(data.design)
  const cooling = objectOf(design.cooling)
  const blocks = [
    kv([
      ['冷却介质', textOf(cooling.medium)],
      ['水路直径 / 距型面 / 间距', 'Φ' + dim(cooling.diameterMm) + ' / ' + dim(cooling.distanceToSurfaceMm) + ' / ' + dim(cooling.pitchMm)],
      ['水路总长', dim(cooling.totalLengthMm)],
      ['试压要求', textOf(cooling.pressureTest)]
    ])
  ]
  const circuits = arrayOf(cooling.circuits)
  if (circuits.length) {
    blocks.push({ type: 'h3', text: '冷却回路' })
    blocks.push(table(['编号', '侧别', '回路数', '长度', '进水 / 出水', '隔水片', '说明'], circuits.map((circuit) => [
      textOf(circuit.id),
      labelOf(COOLING_SIDE_TEXT, circuit.side),
      integer(circuit.loops),
      dim(circuit.lengthMm),
      integer(circuit.inlets) + ' / ' + integer(circuit.outlet),
      circuit.baffle ? '是' : '否',
      textOf(circuit.notes)
    ])))
  }
  const fittings = arrayOf(cooling.fittings)
  if (fittings.length) {
    blocks.push({ type: 'h3', text: '水路配件' })
    blocks.push(table(['类别', '规格', '数量', '单价（元）', '金额（元）'], fittings.map((fitting) => [
      textOf(fitting.category),
      textOf(fitting.spec),
      integer(fitting.qty),
      amount(fitting.unitPriceCny),
      amount(finite(fitting.qty) * finite(fitting.unitPriceCny))
    ])))
  }
  const notes = arrayOf(cooling.notes).filter((item) => textOf(item, ''))
  if (notes.length) blocks.push({ type: 'ul', items: notes })
  return { id: 'cooling', title: '冷却系统', blocks }
}

/** 顶出系统。 */
function ejectionSection(data) {
  const design = objectOf(data.design)
  const ejection = objectOf(design.ejection)
  const summary = objectOf(ejection.pinSummary)
  const koHole = objectOf(ejection.koHole)
  const blocks = [
    kv([
      ['顶出类型', labelOf(EJECTION_TYPE_TEXT, ejection.type)],
      ['顶针规格', (summary.finishedSpec || 'Φ' + dim(summary.diaMm) + ' × ' + dim(summary.lengthMm))
        + '，共 ' + integer(summary.count) + ' 支，合计 ' + summary.totalLengthMm + ' mm'
        + (summary.unverified ? '，其中 ' + summary.unverified + ' 支型面待核' : '')],
      ['复位弹簧', arrayOf(ejection.springs).map((spring) => textOf(spring.spec) + ' × ' + integer(spring.count)).join('；') || '—'],
      ['KO 孔', 'Φ' + dim(koHole.diaMm) + ' × ' + integer(koHole.count) + ' 个']
    ])
  ]
  const pins = arrayOf(ejection.pins).slice(0, 16)
  if (pins.length) {
    blocks.push({ type: 'h3', text: '顶针布置（前 16 支）' })
    blocks.push(table(['编号', 'X', 'Y', '直径', '长度', '规格', '数量', '单价（元）'], pins.map((pin) => [
      textOf(pin.id),
      dim(pin.machinedXmm ?? pin.xMm),
      dim(pin.machinedYmm ?? pin.yMm),
      dim(pin.diaMm),
      roundTo(pin.lengthMm, 6) + ' mm',
      textOf(pin.spec) + (pin.surfaceVerified === false ? '（型面待核）' : ''),
      integer(pin.qty),
      amount(pin.unitPriceCny)
    ])))
  }
  const notes = arrayOf(ejection.notes).filter((item) => textOf(item, ''))
  if (notes.length) blocks.push({ type: 'ul', items: notes })
  return { id: 'ejection', title: '顶出系统', blocks }
}

/** 滑块与斜顶；没有倒扣时如实说明。 */
function sliderSection(data) {
  const design = objectOf(data.design)
  const analysis = objectOf(data.analysis)
  const sliders = arrayOf(design.sliders)
  const undercuts = arrayOf(objectOf(analysis.product).undercuts)
  const blocks = []
  if (sliders.length) {
    blocks.push(table(['序号', '类型', '方向', '行程', '尺寸', '材料', '参考价（元）', '说明'], sliders.map((slider, index) => {
      const size = objectOf(slider.size)
      return [
        String(index + 1),
        labelOf(SLIDER_KIND_TEXT, slider.kind),
        textOf(slider.direction),
        dim(slider.strokeMm),
        dim(size.xMm) + ' × ' + dim(size.yMm) + ' × ' + dim(size.zMm),
        textOf(slider.materialId),
        amount(slider.priceCny),
        textOf(slider.note)
      ]
    })))
  } else {
    blocks.push({ type: 'p', text: undercuts.length ? '产品分析有 ' + undercuts.length + ' 处倒扣，但设计未配置滑块/斜顶，请复核脱模方案。' : '产品无侧向倒扣，模具不配置滑块与斜顶，直接顶出脱模。' })
  }
  return { id: 'sliders', title: '滑块与斜顶', blocks }
}

/** 标准件摘要。 */
function standardPartsSection(data) {
  const design = objectOf(data.design)
  const parts = arrayOf(design.standardParts)
  const blocks = []
  if (!parts.length) {
    blocks.push({ type: 'p', text: '设计未输出标准件明细；报价中的标准件费用按浇注、顶出与冷却明细估算，请复核。' })
    return { id: 'standard-parts', title: '标准件摘要', blocks }
  }
  const total = parts.reduce((sum, part) => sum + finite(part.amountCny), 0)
  const shown = parts.slice(0, 20)
  blocks.push(table(['序号', '类别', '名称', '规格', '标准', '数量', '单价（元）', '金额（元）'], shown.map((part) => [
    integer(part.no),
    textOf(part.category),
    textOf(part.name),
    textOf(part.spec),
    textOf(part.standard),
    integer(part.qty) + ' ' + textOf(part.unit, '件'),
    amount(part.unitPriceCny),
    amount(part.amountCny)
  ])))
  blocks.push({ type: 'p', text: '共 ' + parts.length + ' 项标准件，合计 ' + amount(total) + ' 元；完整明细见标准件清单与物料清单。' })
  return { id: 'standard-parts', title: '标准件摘要', blocks }
}

/** 制造工艺：工序路线与里程碑。 */
function processSection(data) {
  const process = objectOf(data.process)
  const route = arrayOf(process.route)
  const milestones = arrayOf(process.milestones)
  const blocks = []
  if (!route.length) {
    blocks.push({ type: 'p', text: '缺少工艺路线数据，无法输出工序表。' })
    return { id: 'process', title: '模具工艺', blocks }
  }
  blocks.push(table(['序号', '阶段', '工序', '设备', '准备工时', '加工工时', '费率（元/时）', '金额（元）', '天数'], route.map((item) => [
    integer(item.seq),
    textOf(item.stage),
    textOf(item.operation),
    textOf(item.equipment),
    num(item.setupHours, 2),
    num(item.runHours, 2),
    num(item.rateCnyPerHour, 2),
    amount(item.amountCny),
    integer(item.days)
  ])))
  blocks.push({ type: 'p', text: '合计工时 ' + num(process.totalHours, 2) + ' 小时，加工费 ' + amount(process.totalAmountCny) + ' 元，制造交期 ' + integer(process.leadTimeDays) + ' 个工作日。' })
  if (milestones.length) {
    blocks.push({ type: 'h3', text: '里程碑' })
    blocks.push(table(['里程碑', '第几天'], milestones.map((milestone) => [textOf(milestone.name), integer(milestone.dayEnd)])))
  }
  const notes = arrayOf(process.notes).filter((item) => textOf(item, ''))
  if (notes.length) {
    blocks.push({ type: 'h3', text: '工艺说明' })
    blocks.push({ type: 'ul', items: notes })
  }
  return { id: 'process', title: '模具工艺', blocks }
}

/** 报价：分组、明细、敏感性与条款。 */
function costSection(data) {
  const cost = objectOf(data.cost)
  const groups = arrayOf(cost.groups)
  const lines = arrayOf(cost.lines)
  const sensitivity = arrayOf(cost.sensitivity)
  const terms = objectOf(cost.terms)
  const blocks = []
  if (!groups.length) {
    blocks.push({ type: 'p', text: '缺少报价数据，无法输出价格。' })
    return { id: 'cost', title: '报价', blocks }
  }
  blocks.push(table(['分组', '金额（元）', '占比'], groups.map((group) => [
    textOf(group.name),
    amount(group.amountCny),
    pct(group.sharePct)
  ])))
  blocks.push(kv([
    ['直接成本', amount(cost.directCostCny) + ' 元'],
    ['管理费 / 风险金', amount(cost.managementCny) + ' / ' + amount(cost.riskReserveCny) + ' 元'],
    ['利润 / 税金', amount(cost.profitCny) + ' / ' + amount(cost.taxCny) + ' 元'],
    ['含税总价', amount(cost.totalCny) + ' 元'],
    ['不含税价', amount(cost.exTaxCny) + ' 元'],
    ['单腔成本', amount(cost.perCavityCny) + ' 元 / 腔']
  ]))
  const estimateRange = objectOf(cost.estimateRange)
  if (finite(estimateRange.typicalCny) > 0) {
    blocks.push({ type: 'h3', text: '估算区间与置信度' })
    blocks.push(kv([
      ['低价情形（高效率 / 低风险）', amount(estimateRange.lowCny) + ' 元'],
      ['典型估算', amount(estimateRange.typicalCny) + ' 元'],
      ['高价情形（高精度 / 复杂 / 交期紧）', amount(estimateRange.highCny) + ' 元'],
      ['区间浮动', '-' + num(estimateRange.lowPct, 1) + '% ~ +' + num(estimateRange.highPct, 1) + '%'],
      ['区间方法', textOf(estimateRange.method, '规则区间') + '（确定性规则，同一输入结果一致）'],
      ['置信度', confidenceLabel(estimateRange.confidence) + (Number.isFinite(Number(estimateRange.confidenceScore)) ? '（评分 ' + integer(estimateRange.confidenceScore) + '）' : '')]
    ]))
    const rangeBasis = arrayOf(estimateRange.basis).filter((item) => textOf(item, ''))
    if (rangeBasis.length) blocks.push({ type: 'ul', items: rangeBasis })
    blocks.push({ type: 'note', text: '这是规则估算，不是厂商报价：低价与高价分别对应同类供应商在有利 / 不利条件下的可能报价，实际价格须以供应商按询价包核价为准。' })
  }
  const drivers = arrayOf(cost.drivers).filter((item) => textOf(objectOf(item).name, ''))
  if (drivers.length) {
    blocks.push({ type: 'h3', text: '成本驱动项' })
    blocks.push(table(['驱动项', '金额（元）', '占比', '说明'], drivers.map((driver) => [
      textOf(objectOf(driver).name),
      amount(objectOf(driver).amountCny),
      pct(objectOf(driver).sharePct),
      textOf(objectOf(driver).note)
    ])))
  }
  if (lines.length) {
    blocks.push({ type: 'h3', text: '直接成本明细' })
    blocks.push(table(['序号', '分组', '项目', '规格', '数量', '单位', '单价（元）', '金额（元）'], lines.map((line) => [
      integer(line.no),
      labelOf(COST_GROUP_TEXT, line.group),
      textOf(line.item),
      textOf(line.spec),
      num(line.qty, 2),
      textOf(line.unit),
      amount(line.unitPriceCny),
      amount(line.amountCny)
    ])))
  }
  if (sensitivity.length) {
    blocks.push({ type: 'h3', text: '敏感性分析' })
    const head = ['因素'].concat(sensitivity[0].options.map((option) => textOf(option.label)))
    const rows = sensitivity.map((factor) => [textOf(factor.label)].concat(factor.options.map((option) => amount(option.totalCny))))
    blocks.push(table(head, rows))
    blocks.push({ type: 'note', text: '敏感性为单因素估算：其余条件不变，仅按工时与材料系数缩放，用于判断价格弹性，不作为报价依据。' })
  }
  const assumptions = arrayOf(cost.assumptions).filter((item) => textOf(item, ''))
  if (assumptions.length) {
    blocks.push({ type: 'h3', text: '估算假设' })
    blocks.push({ type: 'ul', items: assumptions })
  }
  const rfq = objectOf(cost.rfq)
  if (Object.keys(rfq).length) {
    const quoteBasis = objectOf(rfq.quoteBasis)
    blocks.push({ type: 'h3', text: '供应商询价包' })
    blocks.push(kv([
      ['物料清单摘要 / 技术要求', integer(arrayOf(rfq.parts).length) + ' 行 / ' + integer(arrayOf(rfq.keyRequirements).length) + ' 条'],
      ['交期 / 试模', integer(objectOf(rfq.delivery).leadTimeDays) + ' 个工作日 / ' + integer(objectOf(rfq.delivery).trialShots) + ' 模次'],
      ['报价口径', textOf(quoteBasis.currency, 'CNY') + ' · ' + (quoteBasis.taxIncluded === true ? '含' : '不含') + ' ' + num(quoteBasis.taxPct, 0) + '% 增值税 · 有效期 ' + integer(quoteBasis.validDays) + ' 天']
    ]))
    blocks.push({ type: 'note', text: '供应商询价包（物料清单摘要、技术要求、交期、报价表与含 / 不含项）随方案提供，可另存为供应商询价包；报价单末尾附询价口径摘要。' })
  }
  blocks.push({ type: 'h3', text: '报价条款' })
  blocks.push(kv([
    ['报价单号', textOf(cost.quoteNo)],
    ['有效期', integer(terms.validDays) + ' 天'],
    ['付款方式', textOf(terms.payment)],
    ['交货期', integer(terms.deliveryDays) + ' 个工作日'],
    ['质保', textOf(terms.warranty)]
  ]))
  const notes = arrayOf(cost.notes).filter((item) => textOf(item, ''))
  if (notes.length) blocks.push({ type: 'ul', items: notes })
  return { id: 'cost', title: '报价', blocks }
}

/** 工艺可行性：闸门判定、硬性限制、注意项与替代工艺。 */
function feasibilitySection(data) {
  const fit = objectOf(data.processFit)
  const blocks = []
  if (!Object.keys(fit).length) {
    blocks.push({ type: 'p', text: '本方案没有记录工艺可行性判定（可能由旧版本生成）；如需确认该产品是否适合注塑模，请重新运行产品分析。' })
    return { id: 'feasibility', title: '工艺可行性', blocks }
  }
  const verdict = String(fit.verdict || 'suitable')
  const verdictText = verdict === 'not-recommended' ? '不建议用注塑模' : (verdict === 'conditional' ? '有条件通过' : '常规适合')
  blocks.push({ type: 'p', text: '判定：' + verdictText + '（' + textOf(fit.summary, '') + '）。产品范围：' + textOf(fit.supportedProcess, '单色热塑性注塑模') + '。' })
  const evidence = objectOf(fit.evidence)
  const material = objectOf(fit.material)
  blocks.push(kv([
    ['产品类型', textOf(fit.productTypeLabel, textOf(fit.productType, '自动判定'))],
    ['材料', textOf(material.display, '未提供') + (material.class === 'thermoplastic' ? '（热塑性塑料）' : '')],
    ['订单量', evidence.quantity > 0 ? integer(evidence.quantity) + ' 件' : '未提供（按 50000 估算）'],
    ['最大边 / 重量', dim(evidence.maxDimMm) + ' / ' + num(evidence.weightG, 2) + ' g'],
    ['壁厚（最小/平均）', num(evidence.wallMinMm, 2) + ' / ' + num(evidence.wallMeanMm, 2) + ' mm'],
    ['倒扣 / 孔', integer(evidence.undercuts) + ' / ' + integer(evidence.holes)],
    ['规则版本', textOf(fit.rulesVersion, '—')],
  ]))
  const blockers = arrayOf(fit.blockers)
  if (blockers.length > 0) {
    blocks.push({ type: 'h3', text: '硬性限制' })
    blocks.push(table(['序号', '问题', '说明'], blockers.map((item, index) => [String(index + 1), textOf(objectOf(item).title), textOf(objectOf(item).detail)])))
  }
  const cautions = arrayOf(fit.cautions)
  if (cautions.length > 0) {
    blocks.push({ type: 'h3', text: '需要注意（有条件通过）' })
    blocks.push(table(['等级', '问题', '说明'], cautions.map((item) => [severityLabel(objectOf(item).severity), textOf(objectOf(item).title), textOf(objectOf(item).detail)])))
  }
  const alternatives = arrayOf(fit.alternatives)
  if (alternatives.length > 0) {
    blocks.push({ type: 'h3', text: '替代工艺建议' })
    blocks.push({ type: 'ul', items: alternatives.map((item) => textOf(item)).filter(Boolean) })
  }
  blocks.push({ type: 'note', text: textOf(fit.disclaimer, '工艺可行性规则是通用工程经验阈值，不替代模具厂/工艺工程师评审。') })
  return { id: 'feasibility', title: '工艺可行性', blocks }
}

/** 制造级几何与干涉检查：detail=machining 时展示开框/孔/冷却/浇注与干涉结论。 */
function manufacturingSection(data) {
  const manufacturing = objectOf(data.manufacturing)
  const assembly = objectOf(manufacturing.assembly)
  const drawings = objectOf(manufacturing.drawings)
  const detail = data.detail === 'machining' || Number(assembly.partsCount) > 0 ? 'machining' : 'schematic'
  const blocks = []
  if (detail !== 'machining') {
    blocks.push({ type: 'p', text: '本方案使用示意级几何：三维装配为盒体示意，二维图纸为参数化示意图纸。需要模板开框、孔系、冷却钻孔、浇注切除、命名装配、真实投影加工图与干涉/间隙检查时，可按加工级重新生成。' })
    return { id: 'manufacturing', title: '制造级几何与干涉检查', blocks }
  }
  const machining = objectOf(assembly.machining)
  const plateFeatures = objectOf(machining.plateFeatures)
  let holes = 0
  let counterbores = 0
  let pockets = 0
  for (const key of Object.keys(plateFeatures)) {
    const plate = objectOf(plateFeatures[key])
    holes += Number(plate.holes) || 0
    counterbores += Number(plate.counterbores) || 0
    pockets += Number(plate.pockets) || 0
  }
  const interference = objectOf(assembly.interference)
  const unexpected = arrayOf(interference.unexpected).length
  const expected = arrayOf(interference.expectedContacts).length
  const timings = objectOf(assembly.timings)
  const interferenceSummary = objectOf(interference.summary)
  const interferenceText = typeof interference.summary === 'string'
    ? textOf(interference.summary, '')
    : (textOf(interferenceSummary.text, '') || (textOf(interference.criterion, '') ? '判据：' + textOf(interference.criterion) : ''))
  const compensation = objectOf(assembly.compensation)
  const draftText = compensation.draft?.mode === 'rim' ? compensation.draft.note : compensation.draft
    ? ('拔模 ' + num(objectOf(compensation.draft).appliedDeg, 1) + '° / ' + integer(objectOf(compensation.draft).faces) + ' 面' + (objectOf(compensation.draft).mode === 'fallback' ? '（回退：' + textOf(objectOf(compensation.draft).reason, '不适合几何') + '）' : ''))
    : '未记录'
  const rows = [
    ['几何精细度', '加工级（模板开框 + 孔系 + 冷却钻孔 + 浇注切除 + 标准件实体）'],
    ['装配零件 / 实体', integer(assembly.partsCount) + ' 件 / ' + integer(assembly.solidCount) + ' 个实体'],
    ['板件加工特征', '孔 ' + integer(holes) + ' / 沉头 ' + integer(counterbores) + ' / 沉台 ' + integer(pockets)],
    ['加工特征明细', (() => {
      const featureSummary = objectOf(data.detailCheck || objectOf(data.manufacturing).detailCheck).featureSummary
      return Number(featureSummary.featureCount) > 0 ? (integer(featureSummary.featureCount) + ' 条 / ' + integer(featureSummary.plateCount) + ' 块板，计数' + (featureSummary.countsMatch === true ? '一致' : '有差异')) : '未生成加工特征明细'
    })()],
    ['冷却与浇注', '冷却钻孔 ' + integer(machining.coolingBores) + ' 条 / 浇口 ' + integer(machining.gates) + ' 个 / 流道 ' + num(machining.runnerLengthMm, 1) + ' mm'],
    ['收缩 / 拔模补偿', textOf(compensation.mode, '未记录') + (compensation.scaleFactor ? '（×' + num(compensation.scaleFactor, 4) + '）' : '') + ' · ' + draftText],
    ['干涉 / 间隙检查', integer(interference.checkedPairs) + ' 对；非预期干涉 ' + integer(unexpected) + ' 对；应接触/配合 ' + integer(expected) + ' 对' + (interferenceText ? '（' + interferenceText + '）' : '')],
    ['加工模型', '加工级装配模型与逐件模型'],
    ['加工图', integer(arrayOf(drawings.sheets).length || data.drawingsMeta && arrayOf(data.drawingsMeta).length) + ' 张（真实投影与尺寸标注）' + (drawings.hlrEdges ? ' · 投影边 ' + integer(drawings.hlrEdges) : '')],
    ['耗时', num(finite(timings.totalMs) / 1000, 1) + ' 秒（装配）'],
  ]
  blocks.push(kv(rows))
  const transfer = assembly.transfer
  if (transfer?.cavities?.length) {
    blocks.push({ type: 'h3', text: '成型面贴合与脱模检查' })
    blocks.push({ type: 'p', text: '基准制品 ' + transfer.referenceFaces + ' 面、' + transfer.referenceEdges +
      ' 边。模内制品按 ' + transfer.scale + ' 倍计入收缩。回读型芯 ' + transfer.steelFaces.core +
      ' 面、型腔 ' + transfer.steelFaces.cavity + ' 面。总面数包含安装孔、水路等结构。' })
    blocks.push(table(['腔位', '回读面 / 边', '已采样面', '型芯接触', '型腔接触', '未见支承', '钢料侵入', '轴向受阻'],
      transfer.cavities.map(row => [row.id.replace(/^product-/, ''), row.faces + ' / ' + row.edges, row.sampled,
        row.core, row.cavity, row.unbacked, row.intrusion, row.trapped])))
    for (const row of transfer.cavities) {
      blocks.push({ type: 'p', text: row.id.replace(/^product-/, '腔位 ') + ' 另有 ' + row.seam + ' 处位于两镶件交界、' +
        row.slide + ' 处由侧型芯支承。水平候选方向仅表示局部点沿该方向未碰到制品，须另核整块钢料、抽芯余量和锁紧。' })
    }
    for (const note of contactReview(assembly)) blocks.push({ type: 'note', text: note })
    blocks.push({ type: 'p', text: '每面取一个有效点，沿法线内外各偏移 0.02 mm。检查型腔沿 +Z 开模和制品沿 +Z 顶出时采样点是否进入对侧钢料。受阻点数不代表机构数量，仍须校核全行程、锁紧和让位。坐标以分型面中心为原点，单位 mm。' })
    for (const row of transfer.cavities) {
      if (!row.issues?.length) continue
      const positions = row.issues.map(issue => [
        issue.face, issue.pointMm?.join(' / ') || '未定位', issue.coreTravelMm ?? '—', issue.cavityTravelMm ?? '—',
        issue.directions?.join(' / ') || '—', issue.unresolved ? '无法采样' : issue.intrusion ? '钢料侵入' : issue.unbacked ? '支承待核' : '轴向受阻',
      ])
      blocks.push({ type: 'h3', text: row.id.replace(/^product-/, '腔位 ') + ' 局部复核清单' })
      blocks.push(table(['制品面序', 'X / Y / Z', '顶出首次受阻行程', '开模首次受阻行程', '水平候选方向', '复核项'], positions))
    }
  }
  if (unexpected > 0) {
    blocks.push({ type: 'table', head: ['A 零件', 'B 零件', '类型', '原因', '最小距离 mm', '重叠体积 mm³', '允许偏差'], rows: arrayOf(interference.unexpected).slice(0, 12).map((item) => {
      const pair = objectOf(item)
      return [textOf(pair.aName || pair.a), textOf(pair.bName || pair.b), textOf(pair.kindLabel || pair.kind), textOf(pair.reasonText || pair.reason), num(pair.minDistMm, 2), num(pair.overlapMm3, 3), textOf(pair.tolerance)]
    }) })
  }
  blocks.push({ type: 'note', text: '加工级几何由规则自动生成：公差带、热处理变形、电极、CAM 刀路与模流/CAE 未做；二维图纸尺寸需工艺与注塑模具工程师复核后才能下发加工。' })
  return { id: 'manufacturing', title: '制造级几何与干涉检查', blocks }
}

/** P0 结构校核：板叠/配合/啮合/行程/弹簧/BOM 一致性。 */
function assemblyValidationSection(data) {
  const validation = objectOf(data.assemblyValidation)
  const checks = arrayOf(validation.checks)
  const summary = objectOf(validation.summary)
  const blocks = []
  if (checks.length === 0) {
    blocks.push({ type: 'p', text: '本方案没有结构校核记录（可能由旧版本生成或未生成加工级装配）。需要时可按加工级重新生成。' })
    return { id: 'assembly-validation', title: '结构校核', blocks }
  }
  blocks.push({ type: 'p', text: '结果：通过 ' + integer(summary.pass) + ' 项 / 警告 ' + integer(summary.warn) + ' 项 / 失败 ' + integer(summary.fail) + ' 项。规则级校核不替代模具厂审图。' })
  const statusLabel = { pass: '通过', warn: '警告', fail: '失败' }
  blocks.push({ type: 'table', head: ['检查项', '状态', '结果 / 依据'], rows: checks.map((item) => {
    const check = objectOf(item)
    return [textOf(check.label), statusLabel[textOf(check.status)] || textOf(check.status), textOf(check.detail)]
  }) })
  if (textOf(validation.note)) blocks.push({ type: 'note', text: textOf(validation.note) })
  return { id: 'assembly-validation', title: '结构校核', blocks }
}

/** P1–P3 细节校核：标准件元数据、模板加工特征汇总、配合与闭合高度链。 */
function detailCheckSection(data) {
  const detail = objectOf(data.detailCheck || objectOf(data.manufacturing).detailCheck)
  const checks = arrayOf(detail.checks)
  const summary = objectOf(detail.summary)
  const features = objectOf(detail.featureSummary || objectOf(data.manufacturing).detailFeatureSummary)
  const blocks = []
  if (checks.length === 0) {
    blocks.push({ type: 'p', text: '本方案没有细节校核记录（可能由旧版本生成或未生成加工级装配）。需要时可按加工级重新生成。' })
    return { id: 'detail-check', title: '细节配合与公差链校核', blocks }
  }
  blocks.push({ type: 'p', text: '结果：通过 ' + integer(summary.pass) + ' 项 / 警告 ' + integer(summary.warn) + ' 项 / 失败 ' + integer(summary.fail) + ' 项。配合按 GB/T 1801 公差带与加工计划公称尺寸推导，数据为参考值，需模具厂复核。' })
  const statusLabel = { pass: '通过', warn: '警告', fail: '失败' }
  blocks.push({ type: 'table', head: ['检查项', '状态', '配合 / 依据', '结果'], rows: checks.map((item) => {
    const check = objectOf(item)
    return [textOf(check.label), statusLabel[textOf(check.status)] || textOf(check.status), textOf(check.fit) || '—', textOf(check.detail)]
  }) })
  const byKind = objectOf(features.byKind)
  if (Object.keys(byKind).length > 0) {
    blocks.push({ type: 'h3', text: '模板加工特征汇总' })
    blocks.push({ type: 'p', text: '加工级模板共 ' + integer(features.plateCount) + ' 块板、' + integer(features.featureCount) + ' 条加工特征；与 holes/counterbores/pockets 计数' + (features.countsMatch === true ? '一致。' : '存在差异，需复核：' + arrayOf(features.mismatches).join('；')) })
    blocks.push({ type: 'table', head: ['特征类型', '数量'], rows: Object.entries(byKind).map(([key, value]) => [textOf(objectOf(value).label, key), integer(objectOf(value).count)]) })
  }
  const chain = objectOf(objectOf(detail.fitChain).closingHeight)
  if (arrayOf(chain.nodes).length > 0) {
    blocks.push({ type: 'h3', text: '闭合高度链' })
    blocks.push({ type: 'table', head: ['模板', '厚度 mm', '容差 mm'], rows: arrayOf(chain.nodes).map((node) => {
      const item = objectOf(node)
      return [textOf(item.label, textOf(item.id)), num(item.valueMm, 2), num(item.toleranceMm, 2)]
    }) })
    blocks.push({ type: 'p', text: '板叠合计 ' + num(chain.stackMm, 2) + ' mm；模架公称 ' + num(chain.moldHeightMm, 2) + ' mm；差 ' + num(chain.deltaMm, 2) + ' mm（容差 ' + num(chain.toleranceMm, 2) + ' mm），' + (chain.status === 'pass' ? '链闭合。' : '需用垫片/避空复核。') })
  }
  if (textOf(detail.note)) blocks.push({ type: 'note', text: textOf(detail.note) })
  return { id: 'detail-check', title: '细节配合与公差链校核', blocks }
}

/** P1 机构校核：滑块/斜顶/热流道/冷却的行程、角度、间隙与机构 BOM 一致性。 */
function mechanismValidationSection(data) {
  const validation = objectOf(data.mechanismValidation || data.manufacturing?.mechanismValidation)
  const checks = arrayOf(validation.checks)
  const summary = objectOf(validation.summary)
  const mechanism = objectOf(validation.mechanism)
  const blocks = []
  if (checks.length === 0) {
    blocks.push({ type: 'p', text: '本方案没有机构校核记录（示意级、旧版本或加工计划未包含机构信息）。需要滑块、斜顶、热流道、冷却与全行程间隙校核时，可按加工级重新生成。' })
    return { id: 'mechanism-validation', title: '机构校核（滑块 / 斜顶 / 热流道 / 冷却）', blocks }
  }
  blocks.push({ type: 'p', text: '结果：通过 ' + integer(summary.pass) + ' 项 / 警告 ' + integer(summary.warn) + ' 项 / 失败 ' + integer(summary.fail) + ' 项。规则级机构校核（行程/角度/同轴/间隙/BOM），不做运动学、热态间隙与机构强度仿真，不替代模具厂审图。' })
  const rows = [
    ['滑块 / 斜顶', integer(mechanism.sliderCount) + ' 组 / ' + integer(mechanism.lifterCount) + ' 组'
      + (arrayOf(mechanism.sliderStrokeMm).length ? '（滑块行程 ' + arrayOf(mechanism.sliderStrokeMm).join(' / ') + ' mm）' : '')
      + (arrayOf(mechanism.lifterStrokeMm).length ? '（斜顶行程 ' + arrayOf(mechanism.lifterStrokeMm).join(' / ') + ' mm）' : '')],
    ['斜导柱', integer(mechanism.anglePinCount) + ' 支（角度 12–20° 区间校核）'],
    ['热流道', (mechanism.hotRunner ? '有' : '无（冷流道）') + ' · 热喷嘴 ' + integer(mechanism.nozzleCount) + ' 支 / 阀针 ' + integer(mechanism.valvePinCount) + ' 支'
      + (mechanism.minNozzleCoaxialMm === null || mechanism.minNozzleCoaxialMm === undefined ? '' : ' · 最大偏心 ' + num(mechanism.minNozzleCoaxialMm, 3) + ' mm')],
    ['冷却机构', integer(mechanism.circuitCount) + ' 回路 / 隔水片 ' + integer(mechanism.baffleCount) + ' / 喷泉管 ' + integer(mechanism.bubblerCount) + ' / 集水块 ' + integer(mechanism.junctionBlockCount)],
    ['全行程最小间隙', mechanism.minSliderClearanceMm === null || mechanism.minSliderClearanceMm === undefined ? '未提供' : num(mechanism.minSliderClearanceMm, 3) + ' mm（要求 ≥0.5 mm）'],
    ['顶出行程基准', mechanism.ejectorTravelMm === null || mechanism.ejectorTravelMm === undefined ? '未提供' : num(mechanism.ejectorTravelMm, 1) + ' mm'],
    ['倒扣候选', integer(mechanism.undercutCount) + ' 处'],
  ]
  blocks.push(kv(rows))
  const statusLabel = { pass: '通过', warn: '警告', fail: '失败' }
  blocks.push({ type: 'table', head: ['检查项', '状态', '结果 / 依据'], rows: checks.map((item) => {
    const check = objectOf(item)
    return [textOf(check.label), statusLabel[textOf(check.status)] || textOf(check.status), textOf(check.detail)]
  }) })
  if (textOf(validation.note)) blocks.push({ type: 'note', text: textOf(validation.note) })
  return { id: 'mechanism-validation', title: '机构校核（滑块 / 斜顶 / 热流道 / 冷却）', blocks }
}

/** CAE（研究级）：CalculiX 热-弹性结果与 openInjMoldSim/OpenFOAM case 状态；无数据时说明如何生成。 */
function caeSection(data) {
  const cae = objectOf(data.cae)
  const blocks = []
  if (!Object.keys(cae).length) {
    blocks.push({ type: 'p', text: '本方案没有 CAE 数据（旧版本方案或尚未进行 CAE 分析）。需要研究级热弹性趋势或注塑流动分析计算包时，可在方案上执行 CAE 分析；默认只导出计算输入，实际运行求解后才有结果数值。' })
    return { id: 'cae', title: 'CAE 分析（研究级）', blocks }
  }
  const calculix = objectOf(cae.calculix)
  const openfoam = objectOf(cae.openfoam)
  const mesh = objectOf(cae.mesh)
  const material = objectOf(cae.material)
  const process = objectOf(cae.process)
  const results = objectOf(calculix.results)
  const solver = objectOf(calculix.solver)
  const foamSolver = objectOf(openfoam.solver)
  const temperatureRange = objectOf(cae.temperatureRangeC)
  const run = objectOf(calculix.run)
  const statusOf = (value, fallback) => CAE_STATUS_TEXT[textOf(value, '')] || (fallback || '状态未知')
  const statusText = statusOf(cae.status)
  const calcStatus = statusOf(calculix.status, statusOf(cae.status))
  const foamStatus = statusOf(openfoam.status)
  const runExecuted = calculix.runExecuted === true || run.executed === true
  const maxDisp = Number(results.maxDisplacementMm)
  const maxVon = Number(results.maxVonMisesMPa)
  const tempMin = Number.isFinite(Number(temperatureRange.min)) ? Number(temperatureRange.min) : Number(results.temperatureMinC)
  const tempMax = Number.isFinite(Number(temperatureRange.max)) ? Number(temperatureRange.max) : Number(results.temperatureMaxC)
  blocks.push({ type: 'p', text: '总体状态：' + statusText + '。热弹性分析' + calcStatus + '，注塑流动分析' + foamStatus + '。本节数值只来自实际运行求解的结果，未实际运行或解析失败时不提供仿真数值。' })
  const materialLine = [
    textOf(material.id, textOf(material.materialId, 'ABS')),
    Number.isFinite(Number(material.youngMPa)) ? '弹性模量 ' + num(material.youngMPa, 0) + ' MPa' : '',
    Number.isFinite(Number(material.poisson)) ? '泊松比 ' + num(material.poisson, 2) : '',
    Number.isFinite(Number(material.alphaPerK)) ? '热膨胀系数 ' + String(material.alphaPerK) + '/K' : '',
    '目录参考值，需供应商复核',
  ].filter(Boolean).join(' · ')
  const temperatureLine = [
    Number.isFinite(Number(process.meltTempC)) ? '熔温 ' + num(process.meltTempC, 0) + ' °C' : '',
    Number.isFinite(Number(process.moldTempC)) ? '模温 ' + num(process.moldTempC, 0) + ' °C' : '',
    Number.isFinite(Number(process.gradientK)) ? 'Z 向梯度 ' + num(process.gradientK, 0) + ' K' : '',
    Number.isFinite(Number(process.temperatureDropK)) ? '温降 ' + num(process.temperatureDropK, 0) + ' K' : '',
  ].filter(Boolean).join(' · ') || '未记录'
  const rows = [
    ['热弹性分析求解器', calcStatus + (solver.found === true ? '（已检测到求解器' + (textOf(solver.version) ? '，版本 ' + textOf(solver.version) : '') + '）' : '（未检测到求解器）')],
    ['热弹性分析网格', '节点 ' + integer(mesh.nodeCount) + ' / 单元 ' + integer(mesh.elementCount)
      + '（' + (textOf(mesh.elementType) === 'C3D4' ? '四面体单元' : textOf(mesh.elementType, '网格单元')) + '） · 网格尺寸 ' + num(mesh.meshSizeMm, 1) + ' mm'],
    ['材料', materialLine],
    ['温度场', temperatureLine],
    ['结果', runExecuted && Number.isFinite(maxDisp) && Number.isFinite(maxVon)
      ? '最大位移 ' + num(maxDisp, 4) + ' mm · 最大 von Mises 应力 ' + num(maxVon, 2) + ' MPa' + (Number.isFinite(tempMin) && Number.isFinite(tempMax) ? ' · 节点温度 ' + num(tempMin, 1) + '–' + num(tempMax, 1) + ' °C' : '')
      : '未实际运行或未解析到有效结果，不提供仿真数值'],
    ['结果状态', runExecuted && Number.isFinite(maxDisp) && Number.isFinite(maxVon) ? '已解析实际求解结果' : '没有可用的实际求解结果'],
    ['注塑流动分析', foamStatus + (foamSolver.found === true ? '（已检测到求解器）' : '（本机未安装求解器，仅导出计算包）')],
    ['流动分析计算包', foamStatus === '已实际运行并解析结果' ? '已生成并运行' : '已生成，待专业 CAE 工程师复核后运行'],
  ]
  if (Number(run.durationMs) > 0) rows.push(['求解耗时', num(finite(run.durationMs) / 1000, 1) + ' 秒'])
  blocks.push(kv(rows))
  const fileLabels = []
  for (const item of arrayOf(cae.files)) {
    const entry = objectOf(item)
    const kind = textOf(entry.kind, '')
    if (kind && !CAE_FILE_KINDS.has(kind)) continue
    if (kind && CAE_FILE_KINDS.has(kind)) fileLabels.push(CAE_FILE_LABELS[kind] || textOf(entry.label, ''))
    else if (typeof item === 'string' && item.trim()) fileLabels.push(item.trim())
  }
  if (fileLabels.length) {
    blocks.push({ type: 'h3', text: 'CAE 相关文件' })
    blocks.push({ type: 'ul', items: Array.from(new Set(fileLabels.filter(Boolean))) })
  }
  const caeWarnings = arrayOf(cae.warnings).filter((item) => textOf(item, ''))
  if (caeWarnings.length) {
    blocks.push({ type: 'h3', text: 'CAE 警告' })
    blocks.push({ type: 'ul', items: caeWarnings })
  }
  const limits = arrayOf(cae.limits).concat(arrayOf(cae.assumptions)).filter((item) => textOf(item, ''))
  if (limits.length) {
    blocks.push({ type: 'h3', text: '边界与假设' })
    blocks.push({ type: 'ul', items: limits })
  }
  blocks.push({ type: 'note', text: '研究级 / 非产线签核：热弹性分析只做简化温度场下的应力趋势（三点约束、无真实接触与材料非线性），注塑流动分析计算包是待复核的骨架；材料、网格、边界与接触设置需专业 CAE 工程师复核，不能替代专业模流分析或产线签核。' })
  return { id: 'cae', title: 'CAE 分析（研究级）', blocks }
}

/** 风险：合并分析期与设计期风险。 */
function riskSection(data) {
  const analysis = objectOf(data.analysis)
  const risks = arrayOf(analysis.risks).concat(arrayOf(data.risks))
  const blocks = []
  if (!risks.length) {
    blocks.push({ type: 'p', text: '本次分析未发现需要特别提示的 DFM 或设计风险。' })
    return { id: 'risks', title: 'DFM 风险与设计风险', blocks }
  }
  const order = { high: 0, medium: 1, low: 2 }
  const sorted = risks.slice().sort((left, right) => (order[String(left && left.severity)] ?? 3) - (order[String(right && right.severity)] ?? 3))
  blocks.push(table(['序号', '等级', '问题', '说明', '建议'], sorted.map((risk, index) => [
    String(index + 1),
    severityLabel(objectOf(risk).severity),
    textOf(objectOf(risk).title),
    textOf(objectOf(risk).detail),
    textOf(objectOf(risk).suggestion)
  ])))
  return { id: 'risks', title: 'DFM 风险与设计风险', blocks }
}

/** 假设、边界与交付物。 */
function boundarySection(data) {
  const design = objectOf(data.design)
  const process = objectOf(data.process)
  const assumptions = arrayOf(design.assumptions).filter((item) => textOf(item, ''))
  const warnings = arrayOf(data.warnings).filter((item) => textOf(item, ''))
  const blocks = []
  const base = assumptions.length ? assumptions : ['材料收缩率取目录中值，实际以试模实测为准']
  blocks.push({ type: 'h3', text: '设计假设' })
  blocks.push({ type: 'ul', items: base })
  blocks.push({ type: 'h3', text: '能力与边界' })
  blocks.push({ type: 'ul', items: [
    '价格为参考估算，不构成报价；正式价格需工厂按当期钢价、外协与产能核价。',
    '工时与交期为参考估算，不含客户确认、节假日、模具运输与试模差旅。',
    '二维图纸输入的厚度与特征依赖图纸标注，解析不到时按假设值并在警告中标注。',
    '滑块、热流道、蚀纹等外购件的实际交期需供应商确认。'
  ] })
  if (warnings.length) {
    blocks.push({ type: 'h3', text: '生成警告' })
    blocks.push({ type: 'ul', items: warnings })
  }
  const artifacts = arrayOf(data.artifacts)
  const drawings = arrayOf(data.drawingsMeta)
  if (artifacts.length || drawings.length) {
    blocks.push({ type: 'h3', text: '交付物清单' })
    const rows = []
    for (const artifact of artifacts) {
      rows.push([textOf(artifact.label || artifact.id), textOf(artifact.path)])
    }
    for (const drawing of drawings) {
      rows.push([textOf(drawing.title || drawing.id), textOf(drawing.dxf || drawing.svg || drawing.fileBase)])
    }
    blocks.push(table(['交付物', '文件'], rows))
  }
  return { id: 'boundary', title: '假设与边界', blocks }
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
  const drives = assembly?.machining?.mechanism?.motion?.filter(item => Number.isFinite(item.releaseMm))
  if (drives?.length) {
    blocks.push({ type: 'h3', text: '斜导柱驱动与脱离' },
      table(['机构', '空程（mm）', '驱动至行程末端的开距（mm）', '完全脱离开距（mm）', '驱动横移（mm）'],
        drives.map(item => [item.id, item.deadTravelMm, item.openingMm, item.releaseMm, item.driveStrokeMm])),
      { type: 'note', text: '斜导柱脱离不代表侧型芯已退出产品。须分别复核侧孔有效长度、滑块限位和顶出顺序。' })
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
  const complex = complexPracticeReview(design, manufacturing, data.drawingsMeta)
  blocks.push({ type: 'h3', text: '复杂注塑模具参考实践（结构化规则）' })
  blocks.push({ type: 'p', text: '规则依据：' + textOf(complex.basis, '本插件可回读的设计与加工字段') + '。状态只表示本次方案字段是否有记录，不代表已经试模、供应商确认或正式审签。' })
  blocks.push(table(['主题', '覆盖状态', '本次方案可回读依据', '规则范围', '选型依据', '参考来源'], complex.rows.map((row) => [
    row.title,
    row.status,
    row.evidence,
    row.scope,
    row.verification,
    row.sources,
  ])))
  blocks.push({ type: 'note', text: complex.disclosure + '尤其是运动时序、热态密封、冷却试压、排气深度和二维/三维图纸签审，仍需按最终实体、供应商资料和试模记录复核。' })
  return { id: 'design-review', title: '装机与部件设计复核', blocks }
}

function buildSections(data) {
  return [
    overviewSection(data),
    designReviewSection(data),
    productSection(data),
    cavitySection(data),
    moldBaseSection(data),
    gatingSection(data),
    coolingSection(data),
    ejectionSection(data),
    sliderSection(data),
    standardPartsSection(data),
    processSection(data),
    costSection(data),
    feasibilitySection(data),
    manufacturingSection(data),
    assemblyValidationSection(data),
    detailCheckSection(data),
    mechanismValidationSection(data),
    caeSection(data),
    riskSection(data),
    boundarySection(data)
  ].map((section, index) => ({ ...section, index: index + 1 }))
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
  lines.push('# ' + REPORT_TITLE + ' · ' + textOf(data.name))
  lines.push('')
  lines.push('> 产品：' + textOf(objectOf(objectOf(data.design).product).name, textOf(data.name))
    + ' · 报价单号：' + textOf(objectOf(data.cost).quoteNo)
    + ' · 模具总价：' + amount(objectOf(data.cost).totalCny) + ' 元'
    + ' · 交期：' + integer(objectOf(data.process).leadTimeDays) + ' 个工作日')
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
  '@media print { body { background: #ffffff; } .report { max-width: none; padding: 0; } .table-wrap { overflow: visible; } table { break-inside: avoid; page-break-inside: avoid; } h2 { break-after: avoid; page-break-after: avoid; } }'
].join('\n')

function renderHtmlBlock(block) {
  if (!block) return ''
  if (block.type === 'p') return '<p>' + escapeHtml(block.text) + '</p>'
  if (block.type === 'h3') return '<h3>' + escapeHtml(block.text) + '</h3>'
  if (block.type === 'note') return '<div class="callout">' + escapeHtml(block.text) + '</div>'
  if (block.type === 'ul') {
    return '<ul>' + arrayOf(block.items).map((item) => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>'
  }
  if (block.type === 'table') {
    const head = arrayOf(block.head).map((cell) => '<th scope="col">' + escapeHtml(cell) + '</th>').join('')
    const rows = arrayOf(block.rows).map((row) => '<tr>' + arrayOf(row).map((cell) => '<td>' + escapeHtml(cell) + '</td>').join('') + '</tr>').join('')
    return '<div class="table-wrap"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
  }
  return ''
}

function renderHtml(data, sections) {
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
  parts.push('<p class="meta">产品 ' + escapeHtml(textOf(objectOf(objectOf(data.design).product).name, textOf(data.name)))
    + ' · 报价单号 ' + escapeHtml(textOf(objectOf(data.cost).quoteNo))
    + ' · 模具总价 ' + escapeHtml(amount(objectOf(data.cost).totalCny)) + ' 元'
    + ' · 交期 ' + escapeHtml(integer(objectOf(data.process).leadTimeDays)) + ' 个工作日</p>')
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
    escapeCsv(labelOf(QUALITY_TEXT, item.dataQuality, '参考数据')),
  ]
}

function buildBomCsv(data) {
  const design = objectOf(data.design)
  const moldBase = objectOf(design.moldBase)
  const rows = ['序号,类别,名称,规格,标准,材料,数量,单位,单价（元）,金额（元）,配合,公差,标准代号,数据来源']
  let index = 0
  if (moldBase.code || finite(moldBase.priceCny) > 0) {
    index += 1
    rows.push([
      index,
      escapeCsv('模架'),
      escapeCsv('标准模架'),
      escapeCsv(textOf(moldBase.code, '—') + ' ' + dim(moldBase.wMm) + '×' + dim(moldBase.lMm) + '×' + dim(moldBase.heightMm)),
      escapeCsv('—'),
      escapeCsv(textOf(moldBase.material)),
      1,
      '套',
      amount(moldBase.priceCny),
      amount(moldBase.priceCny),
      ...detailCsvCells(moldBase)
    ].join(','))
  }
  for (const insert of arrayOf(design.inserts)) {
    index += 1
    rows.push([
      index,
      escapeCsv('镶件'),
      escapeCsv(textOf(insert.name)),
      escapeCsv(blankSpec(insert)),
      escapeCsv('—'),
      escapeCsv(textOf(insert.materialName || insert.materialId)),
      1,
      '件',
      amount(insert.priceCny),
      amount(insert.priceCny),
      ...detailCsvCells(insert)
    ].join(','))
  }
  for (const part of arrayOf(design.standardParts)) {
    index += 1
    rows.push([
      index,
      escapeCsv(textOf(part.category)),
      escapeCsv(textOf(part.name)),
      escapeCsv(textOf(part.spec)),
      escapeCsv(textOf(part.standard)),
      escapeCsv(textOf(part.material)),
      integer(part.qty),
      escapeCsv(textOf(part.unit, '件')),
      amount(part.unitPriceCny),
      amount(part.amountCny),
      ...detailCsvCells(part)
    ].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildStandardPartsCsv(data) {
  const rows = ['序号,类别,名称,规格,标准,材料,数量,单位,单价（元）,金额（元）,配合,公差,标准代号,数据来源']
  for (const part of arrayOf(objectOf(data.design).standardParts)) {
    rows.push([
      integer(part.no),
      escapeCsv(textOf(part.category)),
      escapeCsv(textOf(part.name)),
      escapeCsv(textOf(part.spec)),
      escapeCsv(textOf(part.standard)),
      escapeCsv(textOf(part.material)),
      integer(part.qty),
      escapeCsv(textOf(part.unit, '件')),
      amount(part.unitPriceCny),
      amount(part.amountCny),
      ...detailCsvCells(part)
    ].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildProcessCsv(data) {
  const rows = ['序号,阶段,工序,设备,车间,准备工时,加工工时,数量,费率（元/小时）,金额（元）,天数,备注']
  for (const item of arrayOf(objectOf(data.process).route)) {
    rows.push([
      integer(item.seq),
      escapeCsv(textOf(item.stage)),
      escapeCsv(textOf(item.operation)),
      escapeCsv(textOf(item.equipment)),
      escapeCsv(textOf(item.workshop)),
      num(item.setupHours, 2),
      num(item.runHours, 2),
      integer(item.qty),
      num(item.rateCnyPerHour, 2),
      amount(item.amountCny),
      integer(item.days),
      escapeCsv(textOf(item.note, ''))
    ].join(','))
  }
  return rows.join('\n') + '\n'
}

function buildQuoteCsv(data) {
  const rows = ['序号,分组,项目,规格,数量,单位,单价（元）,金额（元）,备注']
  for (const line of arrayOf(objectOf(data.cost).lines)) {
    rows.push([
      integer(line.no),
      escapeCsv(labelOf(COST_GROUP_TEXT, line.group)),
      escapeCsv(textOf(line.item)),
      escapeCsv(textOf(line.spec)),
      num(line.qty, 2),
      escapeCsv(textOf(line.unit)),
      amount(line.unitPriceCny),
      amount(line.amountCny),
      escapeCsv(textOf(line.note, ''))
    ].join(','))
  }
  return rows.join('\n') + '\n'
}

function sideCoreNotes(data) {
  const validation = data.mechanismValidation || data.manufacturing?.mechanismValidation
  const check = arrayOf(validation?.checks).find((item) => item.id === 'slider-engagement')
  return check && check.status !== 'pass' ? ['> ' + textOf(check.detail), ''] : []
}

function buildQuoteMarkdown(data) {
  const cost = objectOf(data.cost)
  const lines = []
  lines.push('# 模具报价单')
  lines.push('')
  lines.push(...sideCoreNotes(data))
  lines.push('> 报价单号：' + textOf(cost.quoteNo) + ' · 产品：' + textOf(objectOf(objectOf(data.design).product).name, textOf(data.name)) + ' · 币种：' + textOf(cost.currency, 'CNY'))
  lines.push('')
  lines.push('## 报价明细')
  lines.push('')
  lines.push('| 序号 | 分组 | 项目 | 规格 | 数量 | 单位 | 单价（元） | 金额（元） | 备注 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const line of arrayOf(cost.lines)) {
    lines.push('| ' + [
      integer(line.no), labelOf(COST_GROUP_TEXT, line.group), textOf(line.item), textOf(line.spec),
      num(line.qty, 2), textOf(line.unit), amount(line.unitPriceCny), amount(line.amountCny), textOf(line.note, '')
    ].map(markdownCell).join(' | ') + ' |')
  }
  lines.push('')
  lines.push('## 报价汇总')
  lines.push('')
  lines.push('| 项目 | 金额（元） |')
  lines.push('| --- | --- |')
  for (const group of arrayOf(cost.groups)) lines.push('| ' + markdownCell(textOf(group.name)) + ' | ' + amount(group.amountCny) + ' |')
  lines.push('| 直接成本 | ' + amount(cost.directCostCny) + ' |')
  lines.push('| 含税总价 | ' + amount(cost.totalCny) + ' |')
  lines.push('| 不含税价 | ' + amount(cost.exTaxCny) + ' |')
  lines.push('| 单腔成本 | ' + amount(cost.perCavityCny) + ' |')
  lines.push('')
  const estimateRange = objectOf(cost.estimateRange)
  if (finite(estimateRange.typicalCny) > 0) {
    lines.push('## 估算区间与置信度')
    lines.push('')
    lines.push('| 情形 | 金额（元） |')
    lines.push('| --- | --- |')
    lines.push('| 低价情形（高效率 / 低风险） | ' + amount(estimateRange.lowCny) + ' |')
    lines.push('| 典型估算 | ' + amount(estimateRange.typicalCny) + ' |')
    lines.push('| 高价情形（高精度 / 复杂 / 交期紧） | ' + amount(estimateRange.highCny) + ' |')
    lines.push('')
    lines.push('- 区间浮动：-' + num(estimateRange.lowPct, 1) + '% ~ +' + num(estimateRange.highPct, 1) + '%')
    lines.push('- 区间方法：' + textOf(estimateRange.method, '规则区间') + '（确定性规则，同一输入结果一致）')
    lines.push('- 置信度：' + confidenceLabel(estimateRange.confidence) + (Number.isFinite(Number(estimateRange.confidenceScore)) ? '（评分 ' + integer(estimateRange.confidenceScore) + '）' : ''))
    for (const item of arrayOf(estimateRange.basis)) if (textOf(item, '')) lines.push('- ' + item)
    lines.push('')
    lines.push('> 区间与典型值均为规则估算，不是厂商报价；实际价格以供应商核价为准。')
    lines.push('')
  }
  const drivers = arrayOf(cost.drivers).filter((item) => textOf(objectOf(item).name, ''))
  if (drivers.length) {
    lines.push('## 成本驱动项')
    lines.push('')
    lines.push('| 驱动项 | 金额（元） | 占比 | 说明 |')
    lines.push('| --- | --- | --- | --- |')
    for (const driver of drivers) {
      lines.push('| ' + [
        textOf(objectOf(driver).name),
        amount(objectOf(driver).amountCny),
        pct(objectOf(driver).sharePct),
        textOf(objectOf(driver).note)
      ].map(markdownCell).join(' | ') + ' |')
    }
    lines.push('')
  }
  const assumptions = arrayOf(cost.assumptions).filter((item) => textOf(item, ''))
  if (assumptions.length) {
    lines.push('## 估算假设')
    lines.push('')
    for (const item of assumptions) lines.push('- ' + item)
    lines.push('')
  }
  lines.push('## 条款')
  lines.push('')
  const terms = objectOf(cost.terms)
  lines.push('- 报价有效期：' + integer(terms.validDays) + ' 天')
  lines.push('- 付款方式：' + textOf(terms.payment))
  lines.push('- 交货期：' + integer(terms.deliveryDays) + ' 个工作日')
  lines.push('- 质保：' + textOf(terms.warranty))
  lines.push('')
  const rfq = objectOf(cost.rfq)
  if (Object.keys(rfq).length) {
    const quoteBasis = objectOf(rfq.quoteBasis)
    lines.push('## 供应商询价口径')
    lines.push('')
    lines.push('- 供应商询价包：已生成，含物料清单摘要 ' + integer(arrayOf(rfq.parts).length) + ' 行、技术要求 ' + integer(arrayOf(rfq.keyRequirements).length) + ' 条与供应商报价填写表')
    lines.push('- 报价范围包含：' + arrayOf(quoteBasis.scopeIncludes).map((item) => textOf(item)).filter(Boolean).join('；'))
    lines.push('- 报价范围不含：' + arrayOf(quoteBasis.scopeExcludes).map((item) => textOf(item)).filter(Boolean).join('；'))
    lines.push('')
  }
  const notes = arrayOf(cost.notes).filter((item) => textOf(item, ''))
  if (notes.length) {
    lines.push('## 说明')
    lines.push('')
    for (const note of notes) lines.push('- ' + note)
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
  const lines = []
  lines.push('# 模具工艺卡')
  lines.push('')
  lines.push(...sideCoreNotes(data))
  lines.push('> 产品：' + textOf(objectOf(objectOf(data.design).product).name, textOf(data.name)) + ' · 交期：' + integer(process.leadTimeDays) + ' 个工作日 · 合计工时：' + num(process.totalHours, 2) + ' 小时 · 加工费：' + amount(process.totalAmountCny) + ' 元')
  lines.push('')
  lines.push('## 工序路线')
  lines.push('')
  lines.push('| 序号 | 阶段 | 工序 | 设备 | 准备工时 | 加工工时 | 费率（元/时） | 金额（元） | 天数 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const item of arrayOf(process.route)) {
    lines.push('| ' + [
      integer(item.seq), textOf(item.stage), textOf(item.operation), textOf(item.equipment),
      num(item.setupHours, 2), num(item.runHours, 2), num(item.rateCnyPerHour, 2), amount(item.amountCny), integer(item.days)
    ].map(markdownCell).join(' | ') + ' |')
  }
  lines.push('')
  const milestones = arrayOf(process.milestones)
  if (milestones.length) {
    lines.push('## 里程碑')
    lines.push('')
    lines.push('| 里程碑 | 第几天 |')
    lines.push('| --- | --- |')
    for (const milestone of milestones) lines.push('| ' + markdownCell(textOf(milestone.name)) + ' | ' + integer(milestone.dayEnd) + ' |')
    lines.push('')
  }
  const notes = arrayOf(process.notes).filter((item) => textOf(item, ''))
  if (notes.length) {
    lines.push('## 说明')
    lines.push('')
    for (const note of notes) lines.push('- ' + note)
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * 生成方案说明书、报价单、工艺卡与四张 CSV。
 * 返回 { markdown, html, quoteMarkdown, processMarkdown, csv: { bom, standardParts, process, quote }, warnings }。
 */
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
    quote: buildQuoteCsv(data)
  }
  if (!arrayOf(objectOf(data.process).route).length) warnings.push('报告缺少工艺路线数据，工艺与交期章节为占位说明')
  if (!arrayOf(objectOf(data.cost).lines).length) warnings.push('报告缺少报价明细，报价章节为占位说明')
  return { markdown, html, quoteMarkdown, processMarkdown, csv, warnings }
}
