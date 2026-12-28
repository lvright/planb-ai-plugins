import fs from 'node:fs'

// 参照文件按部件和适用工况选取，未取得的供应商数据保留为待核项。
const REFERENCE_PRACTICES_FILE = new URL('../data/reference-practices.json', import.meta.url)
let referencePracticesCache = null

function readReferencePractices() {
  if (referencePracticesCache) return referencePracticesCache
  try {
    const payload = JSON.parse(fs.readFileSync(REFERENCE_PRACTICES_FILE, 'utf8'))
    referencePracticesCache = payload && typeof payload === 'object' ? payload : { practices: [] }
  } catch {
    referencePracticesCache = {
      schema: 'planb-mold/reference-practices/v1',
      disclosure: '复杂模具参考数据读取失败，所有项目待人工复核',
      practices: [],
    }
  }
  return referencePracticesCache
}

function record(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function list(value) {
  return Array.isArray(value) ? value : []
}

function textList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean).join('、')
  return value === undefined || value === null ? '' : String(value)
}

function hasObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
}

function number(value) {
  return Number.isFinite(Number(value)) ? Number(value) : null
}

function gateLabel(value) {
  return ({ direct: '直浇口', side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' })[String(value || '')]
    || String(value || '未记录')
}

function complexPracticeStatus(id, design, manufacturing, drawings) {
  const moldBase = record(design.moldBase)
  const cavity = record(design.cavity)
  const gating = record(design.gating)
  const hotRunner = record(gating.hotRunner)
  const ejection = record(design.ejection)
  const cooling = record(design.cooling)
  const venting = record(design.venting)
  const assembly = record(manufacturing.assembly)
  const mechanism = record(manufacturing.mechanismValidation)
  const plateStack = record(moldBase.plateStack)
  const drawingList = list(drawings).length > 0 ? list(drawings) : list(manufacturing.drawings)
  if (id === 'three-plate-two-cavity') {
    const count = number(cavity.count)
    const stack = Object.keys(plateStack).length > 0
    if (count === null || !moldBase.code || !gating.type || !stack) return {
      status: '待复核', evidence: '缺少型腔数、模架、浇口或板叠字段'
    }
    const series = [moldBase.seriesId, moldBase.seriesName, moldBase.series, moldBase.code].filter(Boolean).join(' ')
    const isThreePlate = /DCI|三板/.test(series)
    const plateType = isThreePlate ? '三板系列' : '两板系列'
    const status = count === 2 && isThreePlate ? '已记录' : '部分记录'
    return {
      status, evidence: plateType + '；当前型腔 ' + count + ' 腔；浇口类型已记录为 ' + gateLabel(gating.type)
    }
  }
  if (id === 'hot-runner') {
    if (gating.type !== 'hot-runner') return { status: '不适用', evidence: '当前浇口类型为 ' + gateLabel(gating.type) + '，按冷流道路径' }
    if (!Object.keys(hotRunner).length) return { status: '待复核', evidence: '热流道已选择，但缺少热流道组件记录' }
    return { status: '已记录', evidence: '热流道 ' + String(hotRunner.type || '未注明类型') + '；热点数 ' + String(hotRunner.drops || 0) }
  }
  if (id === 'slider-lifter') {
    const mechanisms = list(design.sliders)
    const sliders = mechanisms.filter((item) => record(item).kind !== 'lifter')
    const lifterRecords = list(design.lifters)
    const lifters = lifterRecords.length ? lifterRecords : mechanisms.filter((item) => record(item).kind === 'lifter')
    if (!sliders.length && !lifters.length) return { status: '待复核', evidence: '当前方案未生成滑块/斜顶记录，不能据此排除复杂倒扣' }
    const failed = list(mechanism.checks).some((item) => ['fail', 'blocked'].includes(String(record(item).status)))
    return { status: failed ? '阻断' : Object.keys(mechanism).length ? '已记录' : '待复核', evidence: '滑块 ' + sliders.length + ' 组；斜顶 ' + lifters.length + ' 组；' + (failed ? '机构校核有失败项' : Object.keys(mechanism).length ? '已有机构校核记录' : '缺少机构校核记录') }
  }
  if (id === 'ejector-return') {
    const pins = list(ejection.pins)
    const springs = list(ejection.springs)
    if (!pins.length || !springs.length || !hasObject(ejection.koHole)) return { status: '待复核', evidence: '顶针、复位弹簧或 KO 孔字段不完整' }
    return { status: '已记录', evidence: '顶针 ' + pins.length + ' 支；复位弹簧 ' + springs.length + ' 组；KO 孔 ' + String(ejection.koHole.count || 0) + ' 个' }
  }
  if (id === 'cooling-venting') {
    const circuits = list(cooling.circuits)
    if (!circuits.length || !Object.keys(venting).length) return { status: '待复核', evidence: '冷却回路或排气字段不完整' }
    return { status: '已记录', evidence: '冷却 ' + circuits.length + ' 回路；隔水片 ' + list(cooling.baffles).length + '；喷泉管 ' + list(cooling.bubblers).length + '；排气规则已记录' }
  }
  if (id === 'plates-support') {
    const required = ['corePlateMm', 'cavityPlateMm', 'supportPlateMm', 'spacerMm']
    const missing = required.filter((key) => number(plateStack[key]) === null)
    if (missing.length || !moldBase.wMm || !moldBase.lMm) return { status: '待复核', evidence: '板叠或模架外形字段不完整' }
    return { status: '已记录', evidence: 'A/B 板、支承板和方铁板厚已记录；模架 ' + moldBase.wMm + ' × ' + moldBase.lMm + ' mm' }
  }
  if (id === 'motion-sequence') {
    const machining = record(assembly.machining)
    const motion = list(record(machining.mechanism).motion)
    const interference = record(assembly.interference)
    const blocked = assembly.transfer?.review === true || assembly.degraded === true
      || list(interference.unexpected).length > 0 || list(interference.needsReview).length > 0
      || motion.some((item) => record(item).status && record(item).status !== 'clear'
        || record(item).driveInsufficient === true || record(item).strokeInsufficient === true)
      || list(mechanism.checks).some((item) => String(record(item).status) === 'fail')
    if (blocked) return { status: '阻断', evidence: '检测到干涉、支承转移、驱动/行程不足或机构失败项，必须先处理后审查时序' }
    if (!motion.length && !Object.keys(mechanism).length) return { status: '待复核', evidence: '没有开模、抽芯、顶出和复位运动记录' }
    return { status: '部分记录', evidence: '运动记录 ' + motion.length + ' 条；机构校核 ' + list(mechanism.checks).length + ' 项；完整时序仍需人工审查' }
  }
  if (id === 'drawings-2d-3d') {
    const has3d = Boolean(assembly.detail || assembly.stepVerification || manufacturing.assemblyDetail)
    if (!drawingList.length && !has3d) return { status: '待复核', evidence: '没有二维图纸元数据或三维装配记录' }
    return { status: drawingList.length && has3d ? '已记录' : '部分记录', evidence: '二维图纸 ' + drawingList.length + ' 张；三维装配 ' + (has3d ? '有记录' : '未记录') }
  }
  if (id === 'hydraulic-rotary-ejection') {
    const rotary = design.rotaryEjection || design.rotaryCore || design.screwEjection
    if (!rotary || typeof rotary !== 'object' || !Object.keys(rotary).length) return { status: '待复核', evidence: '方案未记录液压马达、链轮传动或旋退驱动，不能宣称已生成' }
    return { status: '已记录', evidence: '方案记录了旋转脱模驱动，液压接口、扭矩和限位仍需复核' }
  }
  if (id === 'front-ejection-interlock') {
    const front = design.frontEjection || design.frontMoldEjection
    if (!front || typeof front !== 'object' || !Object.keys(front).length) return { status: '待复核', evidence: '方案未记录前模顶出与互锁条件，不能宣称已生成' }
    return { status: '已记录', evidence: '方案记录了前模顶出与互锁，限位、复位和误动作防护仍需复核' }
  }
  return { status: '待复核', evidence: '没有对应的规则适配器' }
}

export function complexPracticeReview(design = {}, manufacturing = {}, drawings = []) {
  const payload = readReferencePractices()
  const rows = list(payload.practices).map((practice) => {
    const item = record(practice)
    const result = complexPracticeStatus(item.id, record(design), record(manufacturing), drawings)
    return {
      id: String(item.id || ''),
      title: String(item.title || item.id || '复杂结构实践'),
      scope: String(item.scope || ''),
      verification: String(item.verification || ''),
      sources: textList(item.sources),
      status: result.status,
      evidence: result.evidence,
    }
  })
  return {
    schema: String(payload.schema || 'planb-mold/reference-practices/v1'),
    basis: '本次方案的模架、浇注、机构、顶出、冷却、装配和图纸记录',
    disclosure: String(payload.disclosure || '未取得的供应商参数、热态数据和试模数据保留为待复核'),
    rows,
  }
}

const practices = [
  ['分型及镶件', '批准产品图、材料收缩率与试模记录', '核对每腔切除量、剩余相交量、封胶接触带、镶件止转及薄钢位。纹面拔模和纤维取向须另核。'],
  ['导向及复位', 'GB/T 4169.3、4169.4、4169.13 与 GB/T 1800.2', '区分滑动段和压入段，核对最小间隙、压入长度、防反装和复位先后。导柱须先于型芯接触。'],
  ['顶出', 'GB/T 4169.1、4169.17 与机台顶杆图', '检查顶出受力分布、薄壁支承、顶针端面贴合、回程限位及弹簧压并。'],
  ['水路及排气', '材料商工艺窗口与批准的试压规程', '逐路核对通断、堵头、密封槽、螺孔和最薄隔壁。末端困气、熔接区及排气深度由试模确认。'],
  ['滑块及斜顶', '侧孔有效长度、机构图与开模时序', '核对脱扣余量、斜导柱驱动长度、锁紧楔、滑座支承和限位。抽芯退出后方可顶出，合模前确认回位。', 'side'],
  ['热流道', '供应商热流道总图及热膨胀数据', '核对喷嘴同轴度、预紧量、热伸长、分区接线、冷态和热态密封。', 'hot'],
  ['浇口套', 'GB/T 4169.19 与机台喷嘴图', '核对球面半径、入口孔径、定位圈止口、拉料及流道脱出。', 'cold'],
  ['装机与起吊', '设备总图、吊装方案及实测重量', '核对拉杆净距、容模高度、开距、取件空间、重心和吊点。钢当量估重不得作为起吊依据。'],
  ['图纸签审', 'GB/T 4458.4、1804、1182', '单独标注型面、精配孔和定位基准，按批准图分配位置度与形位公差，普通公差不替代配合极限。'],
]

export function practiceRows(design) {
  const hot = design.gating?.type === 'hot-runner'
  const side = design.sliders?.length || design.lifters?.length
  return practices.filter(([, , , tag]) => !tag || (tag === 'side' ? side : tag === 'hot' ? hot : !hot))
}
// 机台参数只接受现场净值，目录值与客户设备不能拼成一台机器。
export const machineLimitsSchema = {
  type: 'object',
  description: '可选，按装模方向填写同一台设备的可用净尺寸和能力，已扣除装夹及安全余量。未知项留空，禁止臆估。',
  properties: {
    widthMm: { type: 'number', description: '装模方向 X 可用净宽，mm' },
    lengthMm: { type: 'number', description: '装模方向 Y 可用净长，mm' },
    minHeightMm: { type: 'number', description: '最小容模高度，mm' },
    maxHeightMm: { type: 'number', description: '最大容模高度，mm' },
    tonnageT: { type: 'number', description: '可用额定吨位，t' },
    strokeMm: { type: 'number', description: '可用开模行程，mm' },
    shotWeightG: { type: 'number', description: '按本次树脂折算后的可用单次射胶质量，g' },
  },
  additionalProperties: false,
}

export function machineLimits(input) {
  if (input === undefined) return null
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('请按同一台设备的参数表填写机台能力。')
  const values = {}
  for (const [key, value] of Object.entries(input)) {
    if (!Object.hasOwn(machineLimitsSchema.properties, key) || !Number.isFinite(value) || value <= 0) {
      throw new Error('机台能力须填写正数，未知参数请留空。')
    }
    values[key] = value
  }
  if (values.minHeightMm > values.maxHeightMm) throw new Error('最小容模高度不能大于最大容模高度。')
  return Object.keys(values).length ? values : null
}

function capacity(label, demand, available, unit) {
  if (!(demand > 0 && available > 0 && Number.isFinite(demand) && Number.isFinite(available))) {
    return { label, status: 'warn', detail: '缺少需求值或机台净值，需核对设备图样' }
  }
  const margin = available - demand
  return {
    label, status: margin >= 0 ? 'pass' : 'fail', demand, available, margin,
    detail: '需要 ' + demand.toFixed(2) + ' ' + unit + '，可用 ' + available.toFixed(2) + ' ' + unit +
      (margin >= 0 ? '，余量 ' : '，不足 ') + Math.abs(margin).toFixed(2) + ' ' + unit,
  }
}

function heightRange(height, min, max) {
  const label = '闭合高度'
  const outside = height > 0 && (height < min || height > max)
  const known = height > 0 && min > 0 && max >= min
  return { label, status: outside ? 'fail' : known ? 'pass' : 'warn',
    detail: '设计闭高 ' + (height || '待核') + ' mm，设备范围 ' + (min || '待核') + ' 至 ' + (max || '待核') +
      ' mm' + (outside ? '，须换机或重新设计并校核垫板' : '') }
}

export function equipmentChecks(design, assembly) {
  const machine = design.machine || {}
  const limits = design.machineLimits || {}
  const base = design.moldBase || {}
  const envelope = assembly?.bbox
  // 取件时制品底面必须越过动模型芯。口沿分型的壳件还要让出凸起型芯高度。
  const height = design.product?.heightMm
  const boss = design.parting?.rim ? design.parting.bossHeightMm : 0
  const opening = height > 0 && (!design.parting?.rim || boss > 0) ? height + boss : null
  const checks = [
    capacity('锁模力', machine.clampForceT, design.machineLimits ? limits.tonnageT : machine.tonnageT, 't'),
    capacity('单次射胶', machine.shotWeightG, limits.shotWeightG, 'g'),
    capacity('拉杆内净宽与闭模外廓', envelope?.xMm, limits.widthMm, 'mm'),
    capacity('拉杆内净长与闭模外廓', envelope?.yMm, limits.lengthMm, 'mm'),
    heightRange(base.heightMm, limits.minHeightMm, limits.maxHeightMm),
    capacity('制品脱件最低开距（未含料把和取件工具）', opening, limits.strokeMm, 'mm'),
  ]
  const drives = assembly?.machining?.mechanism?.motion || []
  for (const slide of design.sliders || []) {
    if (slide.kind === 'lifter') continue
    const travel = drives.find(item => item.id === slide.id)?.releaseMm
    checks.push(capacity(slide.id + ' 斜导柱脱离开距（未含取件）', travel, limits.strokeMm, 'mm'))
  }
  return checks
}

export const reviewGuide = [
  '## 设计复核要点',
  '按合同指定的标准版本、批准图样及供应商数据复核。以下为适用性提示，不能作为标准全文或审签证明。',
  ...practices.map(([label, source, action]) => '- ' + label + '（' + source + '）' + action),
  '机台数据可用 machineLimits 填入同一台设备的净值，未知项留空。机台越限、行程不足、装配干涉或回读异常时须列明具体问题，不得建议直接开模。',
  '整套模具仅选一块自制模板，在安全外露侧面刻一处「iUniva模具设计」，字高 4 mm、深 0.15 mm。无合适位置时不刻字并说明原因。示意模型和简化预览不能作为加工依据。',
].join('\n')

// 对复杂模仁增加逐面贴合与双向脱离复核。普通直壁壳保留现有图组。
export function needsPrecisionSheets(analysis, design) {
  const product = analysis?.product
  return Boolean(design?.inserts?.length && (product?.openShell?.method === 'profiled'
    || Math.max(Number(product?.geometry?.sourceFaceCount) || 0, Number(product?.faceCount) || 0) >= 120))
}

export function requiresSolid(analysis) {
  return ['step', 'stp', 'iges', 'igs'].includes(String(analysis?.source?.format || '').toLowerCase())
    || !!analysis?.productStepPath
}

export function contactReview(assembly) {
  const messages = []
  for (const row of assembly?.transfer?.cavities || []) {
    const label = '腔位 ' + row.id.replace(/^product-/, '') + ' '
    if (row.trapped) messages.push(label + '沿开模方向有 ' + row.trapped + ' 个采样点进入钢料，须复核倒扣分组和抽芯，禁止直接开模。')
    if (row.intrusion) messages.push(label + '制品内部 ' + row.intrusion + ' 个采样点与镶件干涉，禁止开模。')
    if (row.unbacked || row.unresolved) messages.push(label + '未检出镶件支承 ' + row.unbacked +
      ' 处、未能采样 ' + row.unresolved + ' 面，请对照浇口、顶针、侧型芯及薄钢位逐项复核。')
  }
  return messages
}
