import referencePractices from "../data/reference-practices.json" with { type: "json" }
const practices = [
  ['模架及导向', 'GB/T 2851、2861.1、2861.3 与 GB/T 1800.2', '区分滑动和压入段，核对最小工作间隙、压入长度、导入先后、止转和防反装。'],
  ['冲裁刃口', '批准展开图与材料剪切数据', '落料以凹模定尺寸，冲孔以凸模定尺寸。按单边间隙偏置，另核磨损方向、最窄冲头、刃口直壁及漏料斜度。', 'cut'],
  ['卸料及排废', '弹簧载荷曲线、卸料螺钉图与冲次要求', '核对卸料板先压料、冲头进入量、螺钉头避空、弹簧预压与压并高度。回程验证整圈卸料及废料下落。', 'cut'],
  ['连续送料', '批准的工位排样与送料机时序', '逐站核对切边、载体强度、导正销先导、空步及误送检测。单工位几何不能验证全带。', 'progressive'],
  ['折弯', '材料方向、折弯试片与回弹数据', '核对中性层、内圆角、孔边距、让位槽、成形顺序与退件空间。', 'bend'],
  ['拉深', '实测厚度、材料成形极限图与试模记录', '逐次核对拉深比、圆角、压边力曲线、润滑及顶件行程。复核减薄、拉裂和起皱。', 'draw'],
  ['定位及紧固', 'GB/T 119.2、70.1 与供应商图', '检查销孔定位、螺钉有效啮合和沉头余厚。螺钉不得代替定位销。'],
  ['装机与起吊', '压力机能力曲线、设备总图和实测重量', '复核下死点前工作区允许力、能量、压力中心与偏载、台面开孔、装模高度和吊点。钢当量估重不得作为起吊依据。'],
  ['图纸签审', 'GB/T 4458.4、1804、1182', '单独标注刃口、导向孔及定位基准，按批准图分配平行度、垂直度与位置度，普通公差不替代配合极限。'],
]

const referenceRows = Array.isArray(referencePractices.items)
  ? referencePractices.items.map((item) => [
    String(item.label || item.id || '参考实践'),
    String(item.reference || '批准图样与供应商数据'),
    String(item.check || ''),
    Array.isArray(item.tags) ? item.tags : [],
  ])
  : []
const allPractices = [...practices, ...referenceRows]

export function practiceRows(design) {
  const draw = design.dieType?.id === 'draw-die' || design.structureType === 'forming'
  const enabled = {
    draw,
    cut: !draw,
    progressive: design.dieType?.id === 'progressive',
    bend: design.part?.bendCount > 0,
    forming: draw,
  }
  return allPractices.filter(([, , , tags]) => {
    if (!tags || (Array.isArray(tags) && tags.length === 0)) return true
    const values = Array.isArray(tags) ? tags : [tags]
    return values.some((tag) => enabled[tag])
  })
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
  const press = design.press || {}
  const base = design.dieBase || {}
  const supplied = design.machineLimits
  const limits = supplied || { widthMm: press.tableWMm, lengthMm: press.tableLMm,
    tonnageT: press.tonnageT, strokeMm: press.strokeMm, minHeightMm: press.shutHeightMinMm, maxHeightMm: press.shutHeightMm }
  const height = assembly?.motion?.closedHeightMm || base.closingHeightMm || press.closingHeightMm
  const pad = supplied ? 0 : press.padMm || 0
  const rotate = !supplied && press.rotateForTable
  const allowance = supplied ? 0 : press.tableClearanceMm || 0
  const prefix = supplied ? '按现场装模方向的模座' : (rotate ? '转向 90° 后' : '') + '模座及装夹'
  const opening = capacity('随动前最低开距（未含取件空间）', assembly?.motion?.releaseMm, limits.strokeMm, 'mm')
  // 刚触及限位时，卸料板或压边圈仍压在料面上。
  if (opening.margin === 0) {
    opening.status = 'fail'
    opening.detail = '行程仅达到随动起点 ' + opening.demand + ' mm，卸料板或压边圈无抬升空间'
  }
  const checks = [
    capacity('压力机额定吨位（含利用率）', press.requiredWithLoadT, limits.tonnageT, 't'),
    capacity(prefix + '宽度', (rotate ? base.lMm : base.wMm) + allowance, limits.widthMm, 'mm'),
    capacity(prefix + '长度', (rotate ? base.wMm : base.lMm) + allowance, limits.lengthMm, 'mm'),
    heightRange(height > 0 ? height + pad : null, limits.minHeightMm, limits.maxHeightMm),
    opening,
  ]
  if (rotate) checks.push({ label: '安装方向', status: 'warn', detail: '目录工作台需转向 90° 装模，须核对送料、排废与夹紧方向。' })
  if (pad) checks.push({ label: '装模垫板', status: 'warn', detail: '目录闭高计入建议垫板 ' + pad + ' mm，需校核支承、固定与排废。' })
  return checks
}

export const reviewGuide = [
  '## 设计复核要点',
  '参考实践数据说明：' + String(referencePractices.sourceNote || '仅作工程复核清单，不替代批准图样、标准全文和试模验证。'),
  '按合同指定的标准版本、批准图样及供应商数据复核。以下为适用性提示，不能作为标准全文或审签证明。',
  ...allPractices.map(([label, source, action]) => '- ' + label + '（' + source + '）' + action),
  '机台数据可用 machineLimits 填入同一台设备的净值，未知项留空。机台越限、行程不足、装配干涉或回读异常时须列明具体问题，不得建议直接开模。',
  '整套模具仅选一块自制模板，在安全外露侧面刻一处「iUniva模具设计」，字高 4 mm、深 0.15 mm。无合适位置时不刻字并说明原因。示意模型和简化预览不能作为加工依据。',
].join('\n')
