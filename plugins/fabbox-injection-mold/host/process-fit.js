/**
 * 工艺可行性闸门：在生成模具方案之前判定产品是否适合单色热塑性注塑模。
 *
 * 规则分三档：suitable / conditional / not-recommended。命中硬限制（材料、产品类型、
 * 尺寸、批量、多实体等）直接拒绝并不生成任何模具文件；命中注意项则继续生成但必须
 * 把风险写进方案与报告。阈值与替代工艺放在 data/process-fit-rules.json，便于工业侧维护。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SCHEMA = 'fabbox-mold/process-fit/v1'
const RULES_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'process-fit-rules.json')

const FALLBACK_RULES = {
  schema: 'fabbox-mold/process-fit-rules/v1',
  version: '1.0.0',
  supportedProcess: '单色热塑性注塑模',
  supportedPlastics: ['ABS', 'PP', 'PC', 'PA66', 'POM', 'PBT', 'PMMA', 'PE', 'PS', 'PVC', 'TPE', 'PA6-GF30'],
  disclaimer: '工艺可行性规则是通用工程经验阈值，不替代模具厂/工艺工程师评审。',
  limits: {
    maxBBoxMm: 600,
    microMaxBBoxMm: 4,
    microMinVolumeMm3: 40,
    microMinWeightG: 0.05,
    maxWeightG: 8000,
    minWallMm: 0.25,
    thinWallMm: 0.8,
    thickWallMm: 4,
    thickMeanWallMm: 15,
    maxMeanWallMm: 25,
    maxUndercuts: 6,
    moderateUndercuts: 3,
    minQuantity: 100,
    protoQuantity: 1000,
    draftToleranceDeg: 0.1,
    draftMinBBoxMm: 20,
    smallHoleMm: 0.5,
    deepHoleRatio: 10,
  },
  materialClasses: [
    { id: 'metal', label: '金属', keywords: ['钢', '铁', '铝', '铜', '合金', '不锈钢', '压铸', 'steel', 'aluminum', 'copper', 'brass', 'zinc', 'titanium', 'alloy', 'metal', 'iron'], alternatives: ['CNC 铣削/车削', '滚齿/插齿/磨齿（齿轮类）', '粉末冶金（大批量）', '精密锻造/压铸'] },
    { id: 'rubber', label: '橡胶/硅胶', keywords: ['橡胶', '硅胶', 'rubber', 'silicone'], alternatives: ['橡胶模压成型', 'LSR 液态硅胶注射', '冲切'] },
    { id: 'thermoset', label: '热固性塑料', keywords: ['环氧', '酚醛', '热固性', 'epoxy', 'phenolic'], alternatives: ['压缩模/传递模', '浇注/灌封'] },
    { id: 'ceramic-glass', label: '陶瓷/玻璃', keywords: ['陶瓷', '玻璃', 'ceramic', 'glass'], alternatives: ['陶瓷注射/干压成型', '玻璃模压/吹制'] },
    { id: 'composite-wood', label: '复合材料/木材/纸张', keywords: ['碳纤维', '复合材料', '石墨', '木', '纸', 'cfrp', 'carbon fiber', 'wood', 'paper'], alternatives: ['层压/模压', '机加工/木工', '冲压/纸浆模塑'] },
  ],
  productTypes: [
    { id: 'auto', label: '自动判定', verdict: 'ok' },
    { id: 'general', label: '一般塑料件', verdict: 'ok' },
    { id: 'gear', label: '齿轮/蜗轮/齿条', verdict: 'caution', code: 'precision-gear', severity: 'high', title: '精密传动件（齿轮类）', detail: '齿轮需要齿形非均匀收缩补偿与齿面精度专项设计，当前插件不做齿形修正，需齿轮模厂复核。', alternatives: ['精密齿轮注塑模厂专项设计', '金属齿轮改滚齿/插齿/磨齿或粉末冶金'] },
    { id: 'shaft', label: '轴/销/套', verdict: 'block', title: '回转机加工件', detail: '轴、销、套类通常用车削/磨削或粉末冶金，不是常规注塑模。', alternatives: ['车削/磨削/滚压', '粉末冶金', '挤出+机加工'] },
    { id: 'sheet-metal', label: '钣金/冲压件', verdict: 'block', title: '钣金/冲压件', detail: '钣金件是金属板材经冲压/折弯/激光切割成形，不是注塑件。', alternatives: ['冲压/折弯/激光切割', '焊接/铆接'] },
    { id: 'bottle', label: '瓶/桶/中空容器', verdict: 'block', title: '中空容器', detail: '瓶、桶等中空容器通常用吹塑或注塑拉伸吹塑，不是普通注塑模。', alternatives: ['挤出吹塑', '注塑拉伸吹塑'] },
    { id: 'tube', label: '管材/型材', verdict: 'block', title: '管材/型材', detail: '连续管材/型材用挤出成型，不是注塑模。', alternatives: ['挤出成型', '注塑管件（专用模具）'] },
    { id: 'film', label: '薄膜/片材', verdict: 'block', title: '薄膜/片材', detail: '薄膜与薄片用流延/吹膜/热成型，不是注塑模。', alternatives: ['吹膜/流延', '热成型/吸塑'] },
    { id: 'seal', label: '密封件/垫片/橡胶件', verdict: 'block', title: '密封/橡胶件', detail: '密封件通常用橡胶模压、LSR 注射或冲切，不属于热塑性注塑模。', alternatives: ['橡胶模压', 'LSR 注射', '冲切'] },
    { id: 'electronics', label: '电子件/PCB/嵌件组件', verdict: 'block', title: '电子组件', detail: 'PCB、线束、电子组件不是单一注塑件；嵌件注塑需专项评审。', alternatives: ['电子组装', '嵌件注塑专项评审'] },
    { id: 'assembly', label: '多零件装配体', verdict: 'block', title: '装配体', detail: '一副模具只对应一个零件，装配体需拆分后分别开模。', alternatives: ['拆分为单件分别开模', '评估装配工艺与公差链'] },
  ],
}

let cachedRules = null

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function loadRules() {
  if (cachedRules) return cachedRules
  try {
    const parsed = JSON.parse(fs.readFileSync(RULES_PATH, 'utf8'))
    if (parsed && Array.isArray(parsed.supportedPlastics) && Array.isArray(parsed.productTypes) && parsed.limits) {
      cachedRules = parsed
      return cachedRules
    }
  } catch {
    // 规则文件缺失或损坏时退回内置同值副本，保证闸门仍可用。
  }
  cachedRules = FALLBACK_RULES
  return cachedRules
}

export function listProcessFitRules() {
  return loadRules()
}

function normalizePlastic(value) {
  return String(value || '').trim().toUpperCase()
}

function classifyMaterial(rawMaterial, hintMaterial, rules) {
  const raw = text(rawMaterial)
  const hint = text(hintMaterial)
  const explicit = raw !== '' ? raw : hint
  const upper = normalizePlastic(explicit)
  const plastics = array(rules.supportedPlastics).map((item) => normalizePlastic(item))
  if (explicit === '') {
    return { input: '', resolved: 'ABS', thermoplastic: null, class: 'unknown', display: '未提供' }
  }
  if (plastics.includes(upper)) {
    return { input: explicit, resolved: upper, thermoplastic: true, class: 'thermoplastic', display: upper }
  }
  const lowered = explicit.toLowerCase()
  for (const group of array(rules.materialClasses)) {
    const keywords = array(group.keywords)
    for (const keyword of keywords) {
      if (lowered.includes(String(keyword).toLowerCase())) {
        return { input: explicit, resolved: explicit, thermoplastic: false, class: group.id, display: group.label + '（' + explicit + '）', group }
      }
    }
  }
  return { input: explicit, resolved: explicit, thermoplastic: false, class: 'unknown', display: explicit }
}

function normalizeProductType(value, rules) {
  const raw = text(value, 'auto').toLowerCase()
  const found = array(rules.productTypes).find((item) => item.id === raw)
  return found ? found : array(rules.productTypes).find((item) => item.id === 'auto')
}

function pushAlternative(list, values) {
  for (const value of array(values)) {
    const item = text(value)
    if (item !== '' && !list.includes(item)) list.push(item)
  }
}

function severityOf(code) {
  if (code === 'precision-gear' || code === 'material-missing') return 'high'
  if (code === 'low-volume-proto' || code === 'thickness-assumed') return 'medium'
  return 'medium'
}

function buildChecklist(evidence, material, typeRule, blockers, cautions) {
  const blocked = (code) => blockers.some((item) => item.code === code)
  const warned = (code) => cautions.some((item) => item.code === code)
  const statusOf = (...codes) => codes.some((code) => blocked(code)) ? 'block' : (codes.some((code) => warned(code)) ? 'warn' : 'ok')
  return [
    { item: '材料', status: statusOf('material-not-thermoplastic', 'material-missing', 'material-unconfirmed'), detail: material.display },
    { item: '产品类型', status: typeRule && typeRule.verdict === 'block' ? 'block' : (typeRule && typeRule.verdict === 'caution' ? 'warn' : 'ok'), detail: typeRule ? typeRule.label : '自动判定' },
    { item: '实体数量', status: blocked('multi-body-assembly') ? 'block' : 'ok', detail: String(evidence.solidCount || 1) + ' 个实体' },
    { item: '尺寸', status: blocked('size-exceeds-catalog') || blocked('micro-part') ? 'block' : 'ok', detail: evidence.maxDimMm + ' mm（最大边）' },
    { item: '重量', status: blocked('part-too-heavy') ? 'block' : 'ok', detail: evidence.weightG + ' g' },
    { item: '壁厚', status: statusOf('wall-too-thin', 'section-too-thick', 'thin-wall', 'thick-wall'), detail: '最小 ' + evidence.wallMinMm + ' / 平均 ' + evidence.wallMeanMm + ' mm' },
    { item: '倒扣', status: statusOf('undercuts-complex', 'undercuts-moderate'), detail: evidence.undercuts + ' 个' },
    { item: '孔特征', status: statusOf('small-holes', 'deep-narrow-holes'), detail: evidence.holes + ' 个孔' },
    { item: '订单量', status: statusOf('low-volume', 'low-volume-proto'), detail: evidence.quantity > 0 ? evidence.quantity + ' 件' : '未提供（按 50000 假设）' },
    { item: '精度等级', status: warned('high-precision') ? 'warn' : 'ok', detail: evidence.precision },
    { item: '拔模', status: 'warn', detail: '插件不做拔模补偿，需人工确认；最小拔模 ' + evidence.draftMinDeg + '°' },
  ]
}

/**
 * 评估产品是否适合注塑模。只读分析结果与选项，不写文件。
 */
export function evaluateProcessFit(input = {}) {
  const rules = loadRules()
  const limits = rules.limits || FALLBACK_RULES.limits
  const analysis = input.analysis && typeof input.analysis === 'object' ? input.analysis : {}
  const options = input.options && typeof input.options === 'object' ? input.options : {}
  const product = analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const source = analysis.source && typeof analysis.source === 'object' ? analysis.source : {}
  const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
  const maxDim = Math.max(finite(bbox.x), finite(bbox.y), finite(bbox.z))
  const wall = product.wallThicknessMm && typeof product.wallThicknessMm === 'object' ? product.wallThicknessMm : {}
  const draft = product.draftDeg && typeof product.draftDeg === 'object' ? product.draftDeg : {}
  const holes = array(product.holes)
  const undercuts = array(product.undercuts)
  const quantityRaw = input.quantity !== undefined ? input.quantity : options.quantity
  const quantity = finite(quantityRaw, 0)
  const precision = text(input.precision !== undefined ? input.precision : options.precision, 'standard')
  const productName = text(input.name || source.name || product.name, '产品')
  const warnings = array(input.warnings)
  const material = classifyMaterial(input.rawMaterial !== undefined ? input.rawMaterial : options.material, product.materialHint, rules)
  const typeValue = input.productType !== undefined ? input.productType : options.productType
  const typeRule = normalizeProductType(typeValue, rules)
  const blockers = []
  const cautions = []
  const alternatives = []

  const addBlocker = (code, title, detail, extraAlternatives) => {
    const item = { code, title, detail, alternatives: [] }
    pushAlternative(item.alternatives, extraAlternatives)
    pushAlternative(alternatives, item.alternatives)
    blockers.push(item)
  }
  const addCaution = (code, title, detail, extraAlternatives, severity) => {
    const item = { code, title, detail, severity: severity || severityOf(code), alternatives: [] }
    pushAlternative(item.alternatives, extraAlternatives)
    pushAlternative(alternatives, item.alternatives)
    cautions.push(item)
  }

  // 材料
  if (material.thermoplastic === null) {
    addCaution('material-missing', '材料未提供', '未提供塑料材料，方案会按 ABS 假设；必须由用户确认实际材料（ABS/PP/PC/PA66/…），否则收缩率、DFM 与报价都不可靠。', [])
  } else if (material.thermoplastic !== true) {
    if (material.class === 'unknown') {
      addCaution('material-unconfirmed', '材料未确认', '材料「' + material.input + '」不在支持的 12 种热塑性塑料列表中，也未识别为已知非塑料；请确认材料或改用 ABS/PP/PC/PA66 等。', [])
    } else {
      const groupAlternatives = material.group ? material.group.alternatives : []
      addBlocker(
        'material-not-thermoplastic',
        (material.group ? material.group.label : '非热塑性材料') + '不适合注塑模',
        '材料「' + material.input + '」属于' + (material.group ? material.group.label : '非热塑性材料') + '；本插件只做单色热塑性注塑模，收缩率、浇注与冷却规则都不适用。',
        groupAlternatives,
      )
    }
  }

  // 产品类型
  if (typeRule && typeRule.verdict === 'block') {
    addBlocker('product-type-unsuitable', typeRule.title || typeRule.label, typeRule.detail || '该产品类型不适合注塑模。', typeRule.alternatives)
  } else if (typeRule && typeRule.verdict === 'caution') {
    addCaution(typeRule.code || 'type-caution', typeRule.title || typeRule.label, typeRule.detail || '该产品类型需要专项校核。', typeRule.alternatives, typeRule.severity)
  }

  // 多实体
  const solidCount = Math.max(1, Math.round(finite(product.solidCount, 1)))
  if (solidCount > 1) {
    addBlocker('multi-body-assembly', '多实体/装配体', '分析到 ' + solidCount + ' 个实体：一副模具只对应一个零件，装配体/多体需要拆分后分别开模。', ['拆分为单件分别开模', '评估装配工艺与公差链'])
  }

  // 尺寸与重量
  if (maxDim > limits.maxBBoxMm) {
    addBlocker('size-exceeds-catalog', '尺寸超出标准模架范围', '最大边 ' + Number(maxDim.toFixed(1)) + ' mm 超过内置标准模架/机台数据（' + limits.maxBBoxMm + ' mm）；需要定制大模。', ['定制大模/专业模厂', '分件拼装后再注塑'])
  }
  const volume = finite(product.volumeMm3, 0)
  const weight = finite(product.weightG, 0)
  if (maxDim > 0 && (maxDim < limits.microMaxBBoxMm || (volume > 0 && volume < limits.microMinVolumeMm3) || (weight > 0 && weight < limits.microMinWeightG))) {
    addBlocker('micro-part', '微型件超出当前模具能力', '最大边 ' + Number(maxDim.toFixed(2)) + ' mm / 体积 ' + Number(volume.toFixed(1)) + ' mm³ / 重量 ' + Number(weight.toFixed(3)) + ' g，低于插件微注塑数据范围（< ' + limits.microMaxBBoxMm + ' mm 或 < ' + limits.microMinVolumeMm3 + ' mm³）。', ['微注塑专业厂', '精密机加工', '3D 打印手板'])
  }
  if (weight > limits.maxWeightG) {
    addBlocker('part-too-heavy', '单件重量过大', '单件 ' + Number(weight.toFixed(0)) + ' g 超过常规注塑机/模架数据（' + limits.maxWeightG + ' g）。', ['分件后注塑', '专用注塑机/专业模厂'])
  }

  // 壁厚
  const wallMin = finite(wall.min, 0)
  const wallMean = finite(wall.mean, 0)
  if (wallMin > 0 && wallMin < limits.minWallMm) {
    addBlocker('wall-too-thin', '壁厚过薄', '最小壁厚 ' + wallMin + ' mm 低于常规注塑下限（' + limits.minWallMm + ' mm），需要薄壁/微注塑专项。', ['薄壁/微注塑专项', '改用高流动材料并做模流校核'])
  } else if (wallMin > 0 && wallMin < limits.thinWallMm) {
    addCaution('thin-wall', '薄壁件', '最小壁厚 ' + wallMin + ' mm，填充与变形风险较高，需模流校核。', [])
  }
  if (wallMean > limits.maxMeanWallMm) {
    addBlocker('section-too-thick', '壁厚过厚', '平均壁厚 ' + wallMean + ' mm 超过 ' + limits.maxMeanWallMm + ' mm，缩痕与冷却时间不可接受。', ['掏空/加筋减胶', '改吹塑/滚塑'])
  } else if (wallMean > limits.thickMeanWallMm && wallMin > limits.thickWallMm) {
    addCaution('thick-wall', '厚壁区域', '平均壁厚 ' + wallMean + ' mm，厚壁处易缩痕、冷却不均，建议掏空或加筋。', [])
  }

  // 倒扣
  if (undercuts.length > limits.maxUndercuts) {
    addBlocker('undercuts-complex', '倒扣过多', '检测到 ' + undercuts.length + ' 处倒扣，超过规则化滑块/斜顶能力（' + limits.maxUndercuts + ' 处）。', ['多向抽芯/滑块模专项设计', '改结构避免倒扣'])
  } else if (undercuts.length >= limits.moderateUndercuts) {
    addCaution('undercuts-moderate', '倒扣较多', '检测到 ' + undercuts.length + ' 处倒扣，需要滑块/斜顶，模具复杂度与成本上升。', [])
  }

  // 孔
  let smallHoles = 0
  let deepHoles = 0
  for (const hole of holes) {
    const diameter = finite(hole && hole.diameterMm, 0)
    const depth = finite(hole && hole.depthMm, 0)
    if (diameter > 0 && diameter < limits.smallHoleMm) smallHoles += 1
    if (diameter > 0 && depth > 0 && depth / diameter > limits.deepHoleRatio) deepHoles += 1
  }
  if (smallHoles > 0) addCaution('small-holes', '细孔', '存在 ' + smallHoles + ' 个直径 < ' + limits.smallHoleMm + ' mm 的孔，细孔加工与排气风险高。', [])
  if (deepHoles > 0) addCaution('deep-narrow-holes', '深窄孔', '存在 ' + deepHoles + ' 个深径比 > ' + limits.deepHoleRatio + ' 的孔，需要专用钻削/EDM 与冷却方案。', [])

  // 订单量
  if (quantity > 0 && quantity < limits.minQuantity) {
    addBlocker('low-volume', '订单量过低', '订单 ' + quantity + ' 件低于注塑模经济批量（' + limits.minQuantity + ' 件），开模不经济。', ['CNC/3D 打印手板', '快速模/铝模', '真空复模'])
  } else if (quantity >= limits.minQuantity && quantity < limits.protoQuantity) {
    addCaution('low-volume-proto', '小批量', '订单 ' + quantity + ' 件，开模经济性较差，请确认是否手板/快速模更合适。', [])
  }

  // 精度
  if (precision === 'high') {
    addCaution('high-precision', '高精度模具', '精度等级 high 需要更严的加工、检测与钢料方案，本插件只给参考估算。', [])
  }

  // 2D 厚度假设
  const thicknessAssumed = source.base === '2d' && (Math.abs(finite(analysis.drawing && analysis.drawing.thicknessMm, 0) - 2.5) < 1e-6 || warnings.some((item) => String(item).includes('2.5')))
  if (thicknessAssumed) {
    addCaution('thickness-assumed', '厚度为假设值', '2D 图纸没有解析到厚度，按 2.5 mm 假设；必须让用户确认板厚。', [])
  }

  const verdict = blockers.length > 0 ? 'not-recommended' : (cautions.length > 0 ? 'conditional' : 'suitable')
  const confidence = verdict === 'not-recommended' ? 'high' : (verdict === 'conditional' ? 'medium' : 'high')
  const summary = verdict === 'suitable'
    ? '常规单色热塑性注塑件，可按标准流程生成模具方案。'
    : (verdict === 'conditional'
      ? '可以做注塑模，但有 ' + cautions.length + ' 项需要专项确认/评审，方案中会标注风险且不可直接开模。'
      : '不建议用单色热塑性注塑模，已停止生成模具方案。')
  const evidence = {
    bboxMm: { x: finite(bbox.x), y: finite(bbox.y), z: finite(bbox.z) },
    maxDimMm: Number(maxDim.toFixed(2)),
    weightG: Number(weight.toFixed(3)),
    volumeMm3: Number(volume.toFixed(1)),
    projectedAreaCm2: Number((finite(product.projectedAreaMm2) / 100).toFixed(2)),
    wallMinMm: Number(wallMin.toFixed(3)),
    wallMeanMm: Number(wallMean.toFixed(3)),
    draftMinDeg: Number(finite(draft.min).toFixed(2)),
    holes: holes.length,
    undercuts: undercuts.length,
    solidCount,
    quantity,
    precision,
    sourceBase: text(source.base, '3d'),
    productType: typeRule ? typeRule.id : 'auto',
    productName,
  }
  return {
    schema: SCHEMA,
    verdict,
    confidence,
    process: 'injection-molding',
    supportedProcess: rules.supportedProcess || '单色热塑性注塑模',
    summary,
    material: { input: material.input, resolved: material.resolved, thermoplastic: material.thermoplastic === true || material.class === 'thermoplastic', class: material.class, display: material.display },
    productType: typeRule ? typeRule.id : 'auto',
    productTypeLabel: typeRule ? typeRule.label : '自动判定',
    blockers,
    cautions,
    alternatives,
    evidence,
    checklist: buildChecklist(evidence, material, typeRule, blockers, cautions),
    rulesVersion: text(rules.version, '1.0.0'),
    disclaimer: text(rules.disclaimer),
  }
}

export function formatProcessFitText(fit) {
  const data = fit && typeof fit === 'object' ? fit : {}
  const lines = []
  const verdict = data.verdict === 'not-recommended' ? '不建议用注塑模' : (data.verdict === 'conditional' ? '有条件通过' : '常规适合')
  lines.push('工艺可行性：' + verdict + '（' + text(data.summary) + '）')
  if (data.productType && data.productType !== 'auto') lines.push('· 产品类型：' + text(data.productTypeLabel, data.productType))
  lines.push('· 材料：' + text(data.material && data.material.display, '未提供') + '；订单量：' + (data.evidence && data.evidence.quantity > 0 ? data.evidence.quantity + ' 件' : '未提供'))
  if (array(data.cautions).length > 0) {
    lines.push('注意：')
    for (const item of array(data.cautions)) lines.push('- [' + text(item.severity, 'medium') + '] ' + text(item.title) + '：' + text(item.detail))
  }
  if (array(data.blockers).length > 0) {
    lines.push('硬性限制：')
    for (const item of array(data.blockers)) lines.push('- ' + text(item.title) + '：' + text(item.detail))
  }
  if (array(data.alternatives).length > 0) {
    lines.push('替代工艺：')
    for (const item of array(data.alternatives)) lines.push('- ' + text(item))
  }
  if (data.disclaimer) lines.push('说明：' + data.disclaimer)
  return lines.join('\n')
}

export function formatRefusal(fit) {
  const data = fit && typeof fit === 'object' ? fit : {}
  const blockers = array(data.blockers)
  const name = text(data.evidence && data.evidence.productName, '产品')
  const lines = [
    '⛔ 不建议生成注塑模方案：' + name,
    '判定：不适合用' + text(data.supportedProcess, '单色热塑性注塑模') + '（' + blockers.length + ' 项硬性限制）',
    '原因：',
  ]
  blockers.forEach((item, index) => {
    lines.push((index + 1) + '. ' + text(item.title) + '：' + text(item.detail))
  })
  const alternatives = array(data.alternatives)
  if (alternatives.length > 0) {
    lines.push('建议工艺：')
    for (const item of alternatives) lines.push('- ' + text(item))
  }
  lines.push('如何重试：确认是热塑性塑料件并提供材料（ABS/PP/PC/PA66/POM/…）、订单量、产品类型后重新调用；如只是做可行性探讨，请不要生成模具方案。')
  lines.push('未生成任何模具方案文件。')
  return lines.join('\n')
}

export { SCHEMA as PROCESS_FIT_SCHEMA }
