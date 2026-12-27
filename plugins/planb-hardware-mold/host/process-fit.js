/**
 * 冲压工艺可行性闸门：在生成五金模具方案之前判定板件是否适合冷冲压模。
 *
 * 规则分三档：suitable / conditional / not-recommended。命中硬限制（非金属、块料、
 * 多实体、超厚/超薄、微型/超大、深拉深、订单过低）直接拒绝，宿主不会生成任何方案文件；
 * 命中注意项继续生成但把风险写进方案与报告。阈值与替代工艺放在
 * data/process-fit-rules.json，规则文件缺失时用内置兜底副本，保证闸门仍可用。
 */
import { getProcessFitRules, getSheetMaterial } from './catalog.js'
import { flatPatternSourceLabel } from './wording.js'

export const PROCESS_FIT_SCHEMA = 'planb-hardware-mold/process-fit/v1'

/** 规则文件缺失/损坏时的兜底副本：阈值与 data/process-fit-rules.json 保持一致。 */
const FALLBACK_RULES = {
  schema: 'planb-hardware-mold/process-fit-rules/v1',
  version: '0.0.0-fallback',
  supportedProcess: '冷冲压模（冲裁/冲孔/折弯）',
  disclaimer: '工艺可行性规则是通用工程经验阈值，不替代模具厂/工艺工程师评审。',
  limits: {
    minThicknessMm: 0.1,
    maxSuitableThicknessMm: 4,
    conditionalMaxThicknessMm: 6,
    maxSuitableBlankDimMm: 1000,
    maxHardBlankDimMm: 1500,
    microMaxDimMm: 5,
    minQuantitySuitable: 2000,
    minQuantityHard: 500,
    maxBendsSuitable: 3,
    maxProgressiveBends: 3,
    minHoleDiameterToThickness: 1,
    minHoleToEdgeToThickness: 1.2,
    conditionalHoleToEdgeToThickness: 1,
    minHoleDiameterMm: 0.5,
    minBendRadiusToThickness: 1,
    minSuitableThicknessMm: 0.2,
    defaultThicknessMm: 1.5,
  },
  sheetMaterialClasses: [
    { id: 'carbon-steel', label: '碳钢', keywords: ['碳钢', '冷轧', '热轧', 'spcc', 'dc01', 'q235', 'steel'] },
    { id: 'galvanized', label: '镀锌钢', keywords: ['镀锌', 'secc', 'sgcc', 'galvanized'] },
    { id: 'stainless', label: '不锈钢', keywords: ['不锈钢', 'sus', 'stainless', '304', '430', '301'] },
    { id: 'high-strength-steel', label: '高强度钢', keywords: ['高强钢', '弹簧钢', '65mn', 'ahss'] },
    { id: 'aluminum', label: '铝合金', keywords: ['铝', 'aluminum', 'aluminium', '5052', '6061'] },
    { id: 'copper', label: '铜合金', keywords: ['铜', '黄铜', '紫铜', 'brass', 'copper', 'h62'] },
  ],
  nonSheetMaterialClasses: [
    {
      id: 'plastic', label: '塑料',
      keywords: ['塑料', 'abs', 'pp', 'pc', 'pa66', 'pom', 'pbt', 'pmma', 'pvc', 'tpe', '尼龙', '树脂', 'plastic', 'nylon', 'acrylic'],
      alternatives: ['注塑模（改用注塑模具方案）', '3D 打印手板', 'CNC 机加工'],
    },
    {
      id: 'rubber', label: '橡胶/硅胶',
      keywords: ['橡胶', '硅胶', 'rubber', 'silicone', 'epdm', 'nbr', 'fkm'],
      alternatives: ['橡胶模压成型', 'LSR 液态硅胶注射', '冲切垫片'],
    },
    {
      id: 'wood-paper', label: '木材/纸张',
      keywords: ['木', '纸', '密度板', '胶合板', 'wood', 'paper', 'mdf', 'plywood'],
      alternatives: ['木工机加工', '激光切割/模切', '纸浆模塑'],
    },
    {
      id: 'glass-ceramic', label: '玻璃/陶瓷',
      keywords: ['玻璃', '陶瓷', '石英', 'glass', 'ceramic'],
      alternatives: ['玻璃切割/钢化', '陶瓷干压/注射成型', '激光切割'],
    },
    {
      id: 'composite', label: '复合材料',
      keywords: ['碳纤维', '玻纤', '复合材料', '石墨', 'cfrp', 'carbon fiber', 'composite'],
      alternatives: ['预浸料模压/热压罐', '水刀/激光切割', 'CNC 机加工'],
    },
    {
      id: 'cast-forged', label: '铸锻件/块料',
      keywords: ['铸件', '铸铝', '铸铁', '锻件', '压铸', '圆棒', '方料', '棒料', '块料', 'forging', 'casting', 'billet'],
      alternatives: ['CNC 铣削/车削', '精密铸造/锻造 + 机加工', '粉末冶金（大批量）'],
    },
  ],
  productTypes: [
    { id: 'auto', label: '自动判定', verdict: 'ok' },
    { id: 'flat', label: '平板冲裁件', verdict: 'ok' },
    { id: 'bracket', label: '支架/连接件', verdict: 'ok' },
    { id: 'enclosure', label: '机箱/外壳/盖板', verdict: 'ok' },
    { id: 'contact', label: '接触片/端子/弹片', verdict: 'ok' },
    {
      id: 'spring', label: '弹簧/簧片', verdict: 'caution', code: 'spring-part', severity: 'medium',
      title: '弹簧/簧片类',
      detail: '弹簧件材料多为 65Mn/SUS301，回弹与热处理要求高，冲压后需淬火回火与定型；本流程只给规则化估算。',
      alternatives: ['弹簧专业厂（卷簧/片簧）', '调整材料与热处理后由冲压厂评审'],
    },
    {
      id: 'shaft', label: '轴/销/套回转件', verdict: 'block',
      title: '回转机加工件',
      detail: '轴、销、套类零件通常用棒料车削/磨削、冷镦或粉末冶金成形，不是薄板冷冲压件。',
      alternatives: ['车削/磨削', '冷镦/温镦', '粉末冶金'],
    },
    {
      id: 'deep-draw', label: '深拉深/成形件', verdict: 'block',
      title: '深拉深/复杂成形件',
      detail: '深拉深、翻边、胀形与复杂成形超出本流程冷冲压范围（冲裁/冲孔/折弯）。',
      alternatives: ['拉深模/专业冲压厂', '多工位深拉深模', '液压成形'],
    },
    {
      id: 'machined', label: '机加工块/铸锻件', verdict: 'block',
      title: '机加工块/铸锻件',
      detail: '厚块料、铸锻件与机加工块不是薄板冲压件；冲压只适用于板厚 0.1–6 mm 的金属薄板。',
      alternatives: ['CNC 铣削/车削', '铸造+机加工', '锻造+机加工'],
    },
    {
      id: 'plastic', label: '塑料/非金属件', verdict: 'block',
      title: '塑料/非金属件',
      detail: '塑料、橡胶、木材、玻璃与复合材料不能用冷冲压成形。',
      alternatives: ['注塑模', '3D 打印手板', 'CNC 机加工'],
    },
    {
      id: 'assembly', label: '多零件装配体', verdict: 'block',
      title: '多零件装配体',
      detail: '一副冲压模具对应一个冲压件；多实体装配体需要拆分后分别开模。',
      alternatives: ['拆分为单件分别开模', '焊接/铆接/装配工艺评估'],
    },
  ],
  alternatives: {
    genericNonMetal: ['注塑模', '3D 打印手板', 'CNC 机加工'],
    genericSmallBatch: ['激光切割 + 折弯（小批量）', 'CNC 机加工', '3D 打印手板'],
    genericTooThick: ['CNC 铣削/车削', '铸造/锻造 + 机加工', '专业冲压厂厚板模具'],
    genericMultiBody: ['拆分为单件分别开模', '焊接/铆接后加工'],
    genericMicro: ['精密冲压/蚀刻', '激光切割', 'CNC 精加工'],
    genericOversize: ['定制大模/专业冲压厂', '分件冲压后拼装'],
    genericDeepDraw: ['拉深模/专业冲压厂', '多工位深拉深模', '液压成形'],
    genericSpring: ['弹簧专业厂', '热处理后定型'],
  },
  messages: {
    refusalTitle: '不建议生成五金模具方案',
    retryHint: '确认是金属薄板冲压件并提供材料（SPCC/SECC/SUS304/AL5052/…）、板厚、展开尺寸、订单量与产品类型后重新生成。',
    noFilesNote: '未生成任何模具方案文件。',
  },
}

let cachedRules = null

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function clone(value) {
  return structuredClone(value)
}

/** 规则文件与内置兜底合并：文件缺字段时逐段回退，避免闸门整体失效。 */
function normalizeRules(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const limits = { ...FALLBACK_RULES.limits, ...(source.limits && typeof source.limits === 'object' ? source.limits : {}) }
  const mergeList = (key) => array(source[key]).length ? array(source[key]) : clone(FALLBACK_RULES[key])
  return {
    schema: text(source.schema, FALLBACK_RULES.schema),
    version: text(source.version, FALLBACK_RULES.version),
    supportedProcess: text(source.supportedProcess, FALLBACK_RULES.supportedProcess),
    disclaimer: text(source.disclaimer, FALLBACK_RULES.disclaimer),
    limits,
    sheetMaterialClasses: mergeList('sheetMaterialClasses'),
    nonSheetMaterialClasses: mergeList('nonSheetMaterialClasses'),
    productTypes: mergeList('productTypes'),
    alternatives: source.alternatives && typeof source.alternatives === 'object' ? source.alternatives : FALLBACK_RULES.alternatives,
    messages: { ...FALLBACK_RULES.messages, ...(source.messages && typeof source.messages === 'object' ? source.messages : {}) },
    tiers: source.tiers && typeof source.tiers === 'object' ? source.tiers : {},
  }
}

function loadRules() {
  if (cachedRules) return cachedRules
  let raw = null
  try {
    raw = getProcessFitRules()
  } catch {
    raw = null
  }
  cachedRules = normalizeRules(raw)
  return cachedRules
}

/** 规则全文（阈值、材料类别、产品类型、替代工艺、三档规则文本）。 */
export function listProcessFitRules() {
  return clone(loadRules())
}

function normalizeKey(value) {
  return text(value).toUpperCase().replace(/\s+/g, '')
}

/**
 * 材料归类：先按目录板材 id/名称/关键词匹配，再按非金属类别关键词拒绝，
 * 最后按金属板材类别关键词给出“未在目录”的警告。返回结构供判定与报告共用。
 */
function classifyMaterial(rawMaterial, hintMaterial, rules) {
  const explicit = text(rawMaterial) || text(hintMaterial)
  if (explicit === '') {
    return { input: '', resolved: '', class: 'unknown', sheetClass: '', display: '未提供', matched: false, metal: false, empty: true }
  }
  const sheet = getSheetMaterial(explicit)
  if (sheet && sheet.matched === true) {
    return {
      input: explicit,
      resolved: sheet.id,
      class: 'metal-sheet',
      sheetClass: text(sheet.class),
      display: text(sheet.name, sheet.id),
      matched: true,
      metal: true,
      empty: false,
      sheet,
    }
  }
  const lowered = normalizeKey(explicit).toLowerCase()
  for (const group of array(rules.nonSheetMaterialClasses)) {
    for (const keyword of array(group.keywords)) {
      if (lowered.includes(normalizeKey(keyword).toLowerCase())) {
        return {
          input: explicit,
          resolved: explicit,
          class: text(group.id, 'unknown'),
          sheetClass: '',
          display: text(group.label) + '（' + explicit + '）',
          matched: false,
          metal: false,
          empty: false,
          group,
        }
      }
    }
  }
  for (const group of array(rules.sheetMaterialClasses)) {
    for (const keyword of array(group.keywords)) {
      if (lowered.includes(String(keyword).toLowerCase())) {
        return {
          input: explicit,
          resolved: explicit,
          class: 'metal-sheet',
          sheetClass: text(group.id),
          display: explicit + '（' + text(group.label) + '，未在板材目录）',
          matched: false,
          metal: true,
          empty: false,
        }
      }
    }
  }
  return { input: explicit, resolved: explicit, class: 'unknown', sheetClass: '', display: explicit, matched: false, metal: false, empty: false }
}

function normalizeProductType(value, rules) {
  const raw = text(value, 'auto').toLowerCase()
  const list = array(rules.productTypes)
  return list.find((item) => item && text(item.id) === raw)
    || list.find((item) => item && text(item.id) === 'auto')
    || { id: 'auto', label: '自动判定', verdict: 'ok' }
}

/** 外轮廓最小线段距离：用于估算孔边距，不依赖第三方几何库。 */
function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return Math.hypot(px - ax, py - ay)
  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSq
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function normalizeOutline(product, drawing) {
  const source = array(product.outline).length ? product.outline : array(drawing.outline)
  const points = []
  for (const point of source) {
    if (Array.isArray(point) && point.length >= 2) points.push([finite(point[0]), finite(point[1])])
  }
  return points.length >= 3 ? points : []
}

/**
 * 孔边距：孔壁到外轮廓的最小距离；没有展开轮廓时返回 null（未知，不参与判定），
 * 不能用包围盒近似，否则会把轮廓内凹处的危险孔位误判为安全。
 */
function computeMinHoleToEdge(holes, outline) {
  if (!holes.length || outline.length < 3) return null
  let minimum = null
  for (const hole of holes) {
    const x = finite(hole && hole.xMm, NaN)
    const y = finite(hole && hole.yMm, NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const radius = Math.max(0, finite(hole && hole.diameterMm, 0) / 2)
    let nearest = Infinity
    for (let index = 0; index < outline.length; index += 1) {
      const current = outline[index]
      const next = outline[(index + 1) % outline.length]
      const distance = distanceToSegment(x, y, current[0], current[1], next[0], next[1])
      if (distance < nearest) nearest = distance
    }
    const edgeDistance = nearest - radius
    if (minimum === null || edgeDistance < minimum) minimum = edgeDistance
  }
  if (minimum === null || !Number.isFinite(minimum)) return null
  return Math.max(0, round(minimum, 2))
}

/**
 * 归一化展开开口：product.openings 是全部开口（圆孔/矩形/长槽/异形），
 * 旧分析结果没有 openings 时退回 product.holes，保证既有夹具判定不倒退。
 */
function normalizeFitOpenings(product, holes) {
  const openings = []
  for (const item of array(product.openings)) {
    if (!item || typeof item !== 'object') continue
    const shape = text(item.shape || item.kind, 'circle')
    const diameter = finite(item.diameterMm, 0)
    const width = finite(item.widthMm, diameter)
    const height = finite(item.heightMm, diameter)
    const points = array(item.pointsMm)
      .filter((point) => Array.isArray(point) && point.length >= 2)
      .map((point) => [finite(point[0]), finite(point[1])])
    if (shape === 'circle' && diameter <= 0) continue
    if (shape !== 'circle' && points.length < 3 && !(width > 0 && height > 0)) continue
    openings.push({
      id: text(item.id),
      shape,
      diameterMm: diameter,
      widthMm: width,
      heightMm: height,
      areaMm2: finite(item.areaMm2, 0),
      perimeterMm: finite(item.perimeterMm, 0),
      xMm: finite(item.xMm, 0),
      yMm: finite(item.yMm, 0),
      points,
    })
  }
  if (openings.length === 0) {
    for (const hole of holes) {
      openings.push({ id: text(hole.id), shape: 'circle', diameterMm: finite(hole.diameterMm, 0), widthMm: finite(hole.diameterMm, 0), heightMm: finite(hole.diameterMm, 0), areaMm2: 0, perimeterMm: 0, xMm: finite(hole.xMm, 0), yMm: finite(hole.yMm, 0), points: [] })
    }
  }
  return openings
}

/** 异形开口的外形尺寸：优先用图纸宽高，缺省时按轮廓点包围盒。 */
function openingFootprintOf(opening) {
  const width = finite(opening && opening.widthMm, 0)
  const height = finite(opening && opening.heightMm, 0)
  if (width > 0 && height > 0) return { widthMm: width, heightMm: height, points: [] }
  const points = array(opening && opening.pointsMm)
  if (points.length < 3) return { widthMm: 0, heightMm: 0, points: [] }
  const xs = points.map((point) => finite(point[0], 0))
  const ys = points.map((point) => finite(point[1], 0))
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  return {
    widthMm: round(maxX - minX, 2),
    heightMm: round(maxY - minY, 2),
    points: [[minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY]],
  }
}

/**
 * 异形开口边距：开口轮廓点到外轮廓的最小距离。
 * 与圆孔（圆心距 - 半径）不同，异形开口用轮廓点直接算到外轮廓的距离，不依赖第三方几何库。
 */
function computeMinProfileEdge(profileOpenings, outline) {
  if (!profileOpenings.length || outline.length < 3) return null
  let minimum = null
  for (const opening of profileOpenings) {
    const footprint = openingFootprintOf(opening)
    const points = footprint.points.length >= 3 ? footprint.points : []
    if (points.length === 0) continue
    for (const point of points) {
      let nearest = Infinity
      for (let index = 0; index < outline.length; index += 1) {
        const current = outline[index]
        const next = outline[(index + 1) % outline.length]
        const distance = distanceToSegment(point[0], point[1], current[0], current[1], next[0], next[1])
        if (distance < nearest) nearest = distance
      }
      if (!Number.isFinite(nearest)) continue
      if (minimum === null || nearest < minimum) minimum = nearest
    }
  }
  return minimum === null ? null : Math.max(0, round(minimum, 2))
}

function dedupeAlternatives(list) {
  const out = []
  for (const value of list) {
    const item = text(value)
    if (item !== '' && !out.includes(item)) out.push(item)
  }
  return out
}

/** 供 summary 用的建议模具类型：只作文字建议，最终选型由 scheme.js 决定。 */
function recommendDieType(evidence) {
  if (evidence.bendCount > 0 && evidence.quantity >= 20000) return '连续模（级进模）'
  if (evidence.holeCount >= 1 && evidence.quantity >= 5000 && evidence.bendCount === 0) return '复合冲裁模'
  return '单工序模'
}

/**
 * 评估板件是否适合冷冲压模。只读分析结果与选项，不写文件。
 * 兼容宿主两种调用：{ analysis, options } 以及扁平参数 { rawMaterial, productType, quantity, precision, name }。
 */
export function evaluateProcessFit(input = {}) {
  const rules = loadRules()
  const limits = rules.limits
  const source = input && typeof input === 'object' ? input : {}
  const analysis = source.analysis && typeof source.analysis === 'object' ? source.analysis : {}
  const options = source.options && typeof source.options === 'object' ? source.options : {}
  const product = analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const drawing = analysis.drawing && typeof analysis.drawing === 'object' ? analysis.drawing : null
  const sourceInfo = analysis.source && typeof analysis.source === 'object' ? analysis.source : {}
  const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
  const warnings = array(source.warnings)
  const blockers = []
  const cautions = []
  const alternatives = []
  const assumptions = []

  const rawMaterial = source.rawMaterial !== undefined ? source.rawMaterial : options.material
  const material = classifyMaterial(rawMaterial, product.materialHint, rules)
  const productTypeValue = source.productType !== undefined ? source.productType : options.productType
  const requestedRule = normalizeProductType(productTypeValue, rules)
  const forming = product.processType === 'deep-draw' && product.formed && product.shell?.floorThicknessMm > 0
    && sourceInfo.base === '3d' && ['step', 'stp'].includes(text(sourceInfo.format).toLowerCase())
    && ['auto', 'deep-draw', 'enclosure'].includes(requestedRule.id)
  const typeRule = forming
    ? { id: 'deep-draw', label: '单口拉深件', verdict: 'caution', code: 'forming-review', alternatives: [],
      title: '拉深工作面须试模复核', detail: '仅评估直壁拉深工位，制品两侧须能分离工作钢料。后冲、回弹、局部减薄和极限拉深比需另行校核。' }
    : requestedRule
  const quantityRaw = source.quantity !== undefined ? source.quantity : options.quantity
  const quantity = Math.max(0, Math.round(finite(quantityRaw, 0)))
  const precision = text(source.precision !== undefined ? source.precision : options.precision, 'standard').toLowerCase()
  const name = text(source.name) || text(sourceInfo.name) || text(product.name) || '产品'
  const sourceBase = text(sourceInfo.base, '2d')

  const addBlocker = (code, title, detail, extraAlternatives) => {
    const itemAlternatives = dedupeAlternatives(extraAlternatives)
    alternatives.push(...itemAlternatives)
    blockers.push({ code, title, detail, alternatives: itemAlternatives })
  }
  const addCaution = (code, title, detail, extraAlternatives, severity) => {
    const itemAlternatives = dedupeAlternatives(extraAlternatives)
    alternatives.push(...itemAlternatives)
    cautions.push({ code, title, detail, severity: text(severity, 'medium'), alternatives: itemAlternatives })
  }
  const hasBlocker = (code) => blockers.some((item) => item.code === code)
  const hasCaution = (code) => cautions.some((item) => item.code === code)
  const levelOf = (...codes) => codes.some((code) => hasBlocker(code)) ? 'block' : (codes.some((code) => hasCaution(code)) ? 'warn' : 'ok')

  // 材料
  if (material.empty) {
    addCaution('material-missing', '材料未提供', '未提供板材材料，方案会按 SECC 电镀锌钢板假设；间隙、抗剪强度、折弯半径与报价都依赖实际材料，必须由用户确认。', [])
    assumptions.push('材料未提供，按 SECC 电镀锌钢板（板厚 1.5 mm）评估')
  } else if (material.class === 'metal-sheet') {
    if (!material.matched) {
      addCaution('material-unconfirmed', '材料未确认', '材料「' + material.input + '」不在板材目录（SPCC/SECC/SGCC/SUS304/SUS430/AL5052/AL6061/C2680/C1100/Q235/65Mn 等），间隙、折弯与报价按同类材料近似，需用户确认牌号与状态。', [])
      assumptions.push('材料「' + material.input + '」按同类金属板材的参考系数估算')
    }
    if (material.sheetClass === 'stainless' || material.sheetClass === 'high-strength-steel') {
      addCaution(
        'stainless-springback',
        material.sheetClass === 'stainless' ? '不锈钢冲压' : '高强钢冲压',
        '材料 ' + material.display + ' 加工硬化明显、回弹大（约 ' + (material.sheet ? finite(material.sheet.springbackDeg, 4) : 4) + '°），刃口磨损快；间隙需取大值并做回弹补偿，模具钢建议 SKD11/DC53，本流程不做回弹仿真。',
        [],
        'medium',
      )
    }
  } else {
    const groupLabel = material.group ? text(material.group.label) : '非金属材料'
    if (material.class === 'cast-forged') {
      addBlocker(
        'material-block',
        '铸锻件/块料不适合冷冲压',
        '材料「' + material.input + '」属于' + groupLabel + '，不是金属薄板冲压件；冲压只适用于板厚 0.1–6 mm 的板材。',
        material.group ? material.group.alternatives : rules.alternatives.genericTooThick,
      )
    } else {
      addBlocker(
        'material-not-sheet-metal',
        groupLabel + '不适合冷冲压模',
        '材料「' + material.input + '」属于' + groupLabel + '；本流程只做金属薄板冷冲压，塑料/橡胶/木材/玻璃/陶瓷/复合材料请改用对应工艺。',
        material.group ? material.group.alternatives : rules.alternatives.genericNonMetal,
      )
    }
  }

  // 产品类型
  if (typeRule.verdict === 'block') {
    addBlocker('product-type-unsuitable', text(typeRule.title, typeRule.label), text(typeRule.detail, '该产品类型不适合冷冲压模。'), typeRule.alternatives)
  } else if (typeRule.verdict === 'caution') {
    addCaution(text(typeRule.code, 'type-caution'), text(typeRule.title, typeRule.label), text(typeRule.detail, '该产品类型需要专项校核。'), typeRule.alternatives, typeRule.severity)
  }

  // 实体数量
  const solidCount = Math.max(1, Math.round(finite(product.solidCount, 1)))
  if (solidCount > 1) {
    addBlocker('multi-body-assembly', '多实体/装配体', '分析到 ' + solidCount + ' 个实体：一副冲压模具只对应一个冲压件，装配体需要拆分后分别开模。', rules.alternatives.genericMultiBody)
  }

  // 板厚
  const thicknessKnown = finite(product.thicknessMm, 0) > 0 ? finite(product.thicknessMm, 0) : finite(drawing && drawing.thicknessMm, 0)
  let effectiveThickness = thicknessKnown
  if (!(effectiveThickness > 0)) {
    const fallbackSheet = material.sheet ? material.sheet : (material.resolved ? getSheetMaterial(material.resolved) : null)
    effectiveThickness = fallbackSheet && finite(fallbackSheet.defaultThicknessMm, 0) > 0
      ? finite(fallbackSheet.defaultThicknessMm, 0)
      : finite(limits.defaultThicknessMm, 1.5)
    addCaution('thickness-unknown', '板厚未解析', '分析结果没有板厚，按材料默认板厚 ' + effectiveThickness + ' mm 假设；模具间隙、力与压力机吨位都依赖真实板厚，必须由用户确认。', [])
    assumptions.push('板厚未解析，按默认 ' + effectiveThickness + ' mm 假设')
  } else if (finite(product.thicknessMm, 0) <= 0 && finite(drawing && drawing.thicknessMm, 0) > 0) {
    assumptions.push('板厚取自二维图纸解析结果 ' + round(effectiveThickness, 3) + ' mm')
  }
  if (effectiveThickness < finite(limits.minThicknessMm, 0.1)) {
    addBlocker('thickness-too-thin', '板厚过薄', '板厚 ' + round(effectiveThickness, 3) + ' mm 低于常规冷冲压下限（' + limits.minThicknessMm + ' mm），需要精密冲压/蚀刻等专项工艺。', rules.alternatives.genericMicro)
  } else if (effectiveThickness > finite(limits.conditionalMaxThicknessMm, 6)) {
    addBlocker('thickness-too-thick', '板厚过厚', '板厚 ' + round(effectiveThickness, 3) + ' mm 超过常规冷冲压上限（' + limits.conditionalMaxThicknessMm + ' mm），属于厚板/块料，普通冲压模具与设备不适用。', rules.alternatives.genericTooThick)
  } else if (effectiveThickness < finite(limits.minSuitableThicknessMm, 0.2)) {
    addCaution('thin-sheet', '薄板冲压', '板厚 ' + round(effectiveThickness, 3) + ' mm 低于常规冲压推荐下限（' + limits.minSuitableThicknessMm + ' mm），送料、压料与模具刚度需专项校核。', rules.alternatives.genericMicro, 'medium')
  } else if (effectiveThickness > finite(limits.maxSuitableThicknessMm, 4)) {
    addCaution('thick-sheet', '厚板冲压', '板厚 ' + round(effectiveThickness, 3) + ' mm 处于 4–6 mm 厚板区间，冲裁力、模具强度与压力机吨位需专项校核。', [], 'medium')
  }
  if (sourceBase === '3d' && !thicknessKnown && finite(bbox.z, 0) > 8) {
    addCaution('non-thin-3d', '三维件非薄板', '三维输入未识别到板厚且外形高度 Z=' + round(finite(bbox.z, 0), 1) + ' mm，可能不是薄板冲压件；请确认模型为板金件。', rules.alternatives.genericTooThick, 'medium')
  }

  // 展开尺寸 / 微型 / 超大
  const blankX = Math.max(0, finite(bbox.x, 0))
  const blankY = Math.max(0, finite(bbox.y, 0))
  const maxBlankDim = Math.max(blankX, blankY)
  if (!(maxBlankDim > 0)) {
    addCaution('size-unknown', '展开尺寸缺失', '分析结果没有有效外形尺寸，无法校核模架与压力机选型；请确认图纸外轮廓与比例。', [], 'medium')
  } else if (maxBlankDim < finite(limits.microMaxDimMm, 5)) {
    addBlocker('micro-part', '微型件超出常规冲压能力', '展开最大边 ' + round(maxBlankDim, 2) + ' mm，小于 ' + limits.microMaxDimMm + ' mm，普通冲压模架、凸模与送料机构难以稳定生产。', rules.alternatives.genericMicro)
  } else if (maxBlankDim > finite(limits.maxHardBlankDimMm, 1500)) {
    addBlocker('oversize-part', '超大件超出标准模架范围', '展开最大边 ' + round(maxBlankDim, 1) + ' mm，超过内置标准模架与压力机数据（' + limits.maxHardBlankDimMm + ' mm）；需要定制大模与大型压力机。', rules.alternatives.genericOversize)
  } else if (maxBlankDim > finite(limits.maxSuitableBlankDimMm, 1000)) {
    addCaution('large-blank', '大件冲压', '展开最大边 ' + round(maxBlankDim, 1) + ' mm 超过 1000 mm，模架、压力机台面与吊装需专项校核。', rules.alternatives.genericOversize, 'medium')
  }

  // 订单量
  if (quantity <= 0) {
    addCaution('quantity-unknown', '订单量未提供', '未提供订单量，无法确认开模经济性；方案会按 20000 件假设并影响模具类型、摊销与报价。', [])
    assumptions.push('订单量未提供，按 20000 件评估')
  } else if (quantity < finite(limits.minQuantityHard, 500)) {
    addBlocker('low-volume', '订单量过低', '订单 ' + quantity + ' 件低于开模经济批量（' + limits.minQuantityHard + ' 件），模具摊销过高，开模不经济。', rules.alternatives.genericSmallBatch)
  } else if (quantity < finite(limits.minQuantitySuitable, 2000)) {
    addCaution('small-batch', '小批量', '订单 ' + quantity + ' 件处于 500–2000 件小批量区间，开模经济性较差；请确认是否用激光切割+折弯或快速模更合适，方案将按摊销说明。', rules.alternatives.genericSmallBatch, 'medium')
  }

  // 孔与展开开口：product.openings 是全部开口（圆孔/矩形/长槽/异形），product.holes 只保留圆孔
  const holes = array(product.holes)
  const openings = normalizeFitOpenings(product, holes)
  const openingCount = openings.length
  const circleOpenings = openings.filter((opening) => opening.shape === 'circle')
  const profileOpenings = openings.filter((opening) => opening.shape !== 'circle')
  const circleCount = circleOpenings.length
  const profileOpeningCount = profileOpenings.length
  const holeCount = circleCount
  let minHoleDiameter = 0
  for (const hole of holes) {
    const diameter = finite(hole && hole.diameterMm, 0)
    if (diameter > 0 && (minHoleDiameter === 0 || diameter < minHoleDiameter)) minHoleDiameter = diameter
  }
  let minProfileWidth = 0
  for (const opening of profileOpenings) {
    const footprint = openingFootprintOf(opening)
    const width = Math.min(
      footprint.widthMm > 0 ? footprint.widthMm : Infinity,
      footprint.heightMm > 0 ? footprint.heightMm : Infinity,
    )
    if (!Number.isFinite(width) || width <= 0) continue
    minProfileWidth = minProfileWidth === 0 ? width : Math.min(minProfileWidth, width)
  }
  if (openingCount === 0) {
    addCaution('no-holes', '无冲孔/开口特征', '未识别到孔或开口特征，按纯落料模评估；如有圆孔、矩形/长槽或异形开口，请在图纸上标注或改用可解析的 DXF/STEP。', [], 'low')
  } else {
    if (minHoleDiameter > 0 && minHoleDiameter < finite(limits.minHoleDiameterMm, 0.5)) {
      addCaution('micro-hole', '微孔冲裁', '最小孔径 ' + round(minHoleDiameter, 2) + ' mm 小于 ' + limits.minHoleDiameterMm + ' mm，冲头易断、需要精密冲压/蚀刻等专项工艺。', rules.alternatives.genericMicro, 'high')
    } else if (minHoleDiameter > 0 && minHoleDiameter < effectiveThickness * finite(limits.minHoleDiameterToThickness, 1)) {
      addCaution('small-hole-diameter', '孔径小于板厚', '最小孔径 ' + round(minHoleDiameter, 2) + ' mm 小于板厚 ' + round(effectiveThickness, 2) + ' mm，冲头强度与凸模固定需专项校核（建议孔径 ≥ 板厚）。', [], 'medium')
    }
    if (profileOpeningCount > 0 && minProfileWidth > 0) {
      if (minProfileWidth < finite(limits.minHoleDiameterMm, 0.5)) {
        addCaution('profile-opening-micro', '异形开口过窄', '异形开口最小宽度 ' + round(minProfileWidth, 2) + ' mm 小于 ' + limits.minHoleDiameterMm + ' mm，异形冲头易断、需要精密冲压/蚀刻等专项工艺。', rules.alternatives.genericMicro, 'high')
      } else if (minProfileWidth < effectiveThickness * finite(limits.minHoleDiameterToThickness, 1)) {
        addCaution('profile-opening-narrow', '异形开口宽度小于板厚', '异形开口最小宽度 ' + round(minProfileWidth, 2) + ' mm 小于板厚 ' + round(effectiveThickness, 2) + ' mm，异形冲头与凹模镶块强度、废料排出需专项校核（建议开口宽度 ≥ 板厚）。', [], 'medium')
      }
    }
  }

  // 孔边距 / 异形开口边距
  const outline = normalizeOutline(product, drawing)
  const minHoleToEdgeRaw = computeMinHoleToEdge(holes, outline)
  const minHoleToEdge = minHoleToEdgeRaw === null ? 0 : minHoleToEdgeRaw
  const holeEdgeRatio = minHoleToEdgeRaw === null || effectiveThickness <= 0 ? null : minHoleToEdgeRaw / effectiveThickness
  if (holeEdgeRatio !== null) {
    if (holeEdgeRatio < finite(limits.conditionalHoleToEdgeToThickness, 1)) {
      addCaution('hole-edge-too-small', '孔边距过小', '最小孔边距 ' + round(minHoleToEdgeRaw, 2) + ' mm = ' + round(holeEdgeRatio, 2) + ' × 板厚，低于 ' + limits.conditionalHoleToEdgeToThickness + ' × 板厚，孔口易胀裂、废料易带出。', [], 'high')
    } else if (holeEdgeRatio < finite(limits.minHoleToEdgeToThickness, 1.2)) {
      addCaution('hole-edge-narrow', '孔边距偏小', '最小孔边距 ' + round(minHoleToEdgeRaw, 2) + ' mm = ' + round(holeEdgeRatio, 2) + ' × 板厚，低于推荐 ' + limits.minHoleToEdgeToThickness + ' × 板厚，需要调整孔位或加整修工序。', [], 'medium')
    }
  } else if (holeCount > 0) {
    assumptions.push('未提供展开轮廓，圆孔边距未校核（需人工确认）')
  }
  const minProfileEdgeRaw = computeMinProfileEdge(profileOpenings, outline)
  const profileEdgeRatio = minProfileEdgeRaw === null || effectiveThickness <= 0 ? null : minProfileEdgeRaw / effectiveThickness
  if (profileEdgeRatio !== null) {
    if (profileEdgeRatio < finite(limits.conditionalHoleToEdgeToThickness, 1)) {
      addCaution('profile-opening-edge-small', '异形开口边距过小', '异形开口轮廓到外轮廓最小距离 ' + round(minProfileEdgeRaw, 2) + ' mm = ' + round(profileEdgeRatio, 2) + ' × 板厚，低于 ' + limits.conditionalHoleToEdgeToThickness + ' × 板厚，开口边缘易胀裂、镶块强度不足。', [], 'high')
    } else if (profileEdgeRatio < finite(limits.minHoleToEdgeToThickness, 1.2)) {
      addCaution('profile-opening-edge-narrow', '异形开口边距偏小', '异形开口轮廓到外轮廓最小距离 ' + round(minProfileEdgeRaw, 2) + ' mm = ' + round(profileEdgeRatio, 2) + ' × 板厚，低于推荐 ' + limits.minHoleToEdgeToThickness + ' × 板厚，需要调整开口位置或加整修工序。', [], 'medium')
    }
  } else if (profileOpeningCount > 0) {
    assumptions.push('异形开口缺少轮廓点或展开外轮廓，边距未校核（需人工确认）')
  }

  // 折弯
  const bends = array(product.bends)
  const bendCount = bends.length
  if (bendCount > finite(limits.maxBendsSuitable, 3)) {
    addCaution('multi-bends', '折弯道次多', '识别到 ' + bendCount + ' 道折弯，超过单副模具常规 3 道折弯；需要多工位连续模或拆分工序，且回弹累积难控制。', [], 'medium')
  }
  let smallRadiusCount = 0
  for (const bend of bends) {
    const radius = finite(bend && bend.radiusMm, 0)
    if (radius > 0 && effectiveThickness > 0 && radius < effectiveThickness * finite(limits.minBendRadiusToThickness, 1)) smallRadiusCount += 1
  }
  if (smallRadiusCount > 0) {
    addCaution('small-bend-radius', '折弯半径偏小', '有 ' + smallRadiusCount + ' 道折弯内半径小于 1 倍板厚，折弯外侧易开裂；建议加大 R 或改用更软材料/退火状态。', [], 'medium')
  }
  const progressive = text(options.dieType).toLowerCase() === 'progressive'
  if (progressive && bendCount > finite(limits.maxProgressiveBends, 3)) {
    addCaution('progressive-bends', '连续模折弯站过多', '连续模中折弯站 ' + bendCount + ' 个超过 ' + limits.maxProgressiveBends + ' 个，模具长度、调试与回弹补偿难度显著上升。', [], 'medium')
  }

  // 精度
  if (precision === 'high') {
    addCaution('high-precision', '高精度模具', '高精度等级需要更严的加工、检测与钢料方案（慢走丝、光学曲线磨、三次元），本流程只给参考估算。', [], 'medium')
  }

  // 板厚假设与输入可信度
  const thicknessSource = text(product.thicknessSource)
  if (thicknessSource === 'material-default') {
    addCaution('thickness-assumed', '板厚为假设值', '二维图纸没有解析到板厚，已按材料默认板厚 ' + round(effectiveThickness, 2) + ' mm 假设；必须让用户确认板厚后重算。', [], 'medium')
  }
  const format = text(sourceInfo.format).toLowerCase()
  if (format === 'stl') {
    addCaution('stl-mesh-input', '三维网格输入', '三维网格只能提供外形几何：孔、板厚与折弯不可靠，分析结果按网格近似，建议改用三维实体模型或二维图纸。', [], 'medium')
  }
  const approximateUnfold = warnings.some((item) => {
    const value = String(item || '')
    return value.includes('近似展开') && (value.includes('成形') || value.includes('正投影'))
  })
  if (approximateUnfold) {
    addCaution('unfold-approximation', '展开轮廓为近似值', '图纸为成形件正投影，展开轮廓按外轮廓近似，折弯展开长度与料厚补偿需要工艺工程师复核。', [], 'medium')
  }
  if (sourceBase === '2d' && bendCount > 0 && !approximateUnfold) {
    assumptions.push('二维图纸只提供展开轮廓与折弯线注记，折弯角度/方向按注记与默认值补全')
  }
  const flatPattern = product.flatPattern && typeof product.flatPattern === 'object' ? product.flatPattern : null
  const flatMode = text(flatPattern && flatPattern.mode)
  if (flatPattern && flatPattern.developed === true && bendCount > 0) {
    addCaution('developed-flat-pattern', '弯曲件规则化展开', '图纸为弯曲件，已按中面规则化展开为 ' + round(finite(flatPattern.lengthMm, blankX), 2) + ' × ' + round(finite(flatPattern.widthMm, blankY), 2) + ' mm 平板毛坯；翼缘孔按法兰带中心映射，端部缺口与折弯让位未逐段还原，展开长度需工艺复核。', [], 'medium')
    assumptions.push('弯曲件展开来源：' + flatPatternSourceLabel(flatPattern.source, 'sheetmetal-core/reconstruct') + '；展开长度为规则化结果，需工艺工程师复核')
  }

  // 结论
  const verdict = blockers.length > 0 ? 'not-recommended' : (cautions.length > 0 ? 'conditional' : 'suitable')
  const confidence = verdict === 'suitable'
    ? (thicknessSource === 'drawing' || thicknessSource === 'input' || thicknessSource === '3d' ? 'high' : 'medium')
    : (verdict === 'not-recommended' ? 'high' : 'medium')
  const blankAreaMm2 = finite(product.flatAreaMm2, 0) > 0
    ? finite(product.flatAreaMm2, 0)
    : (blankX > 0 && blankY > 0 ? blankX * blankY : 0)
  const evidence = {
    bboxMm: [round(blankX, 2), round(blankY, 2), round(finite(bbox.z, 0), 2)],
    thicknessMm: round(effectiveThickness, 3),
    blankAreaCm2: round(blankAreaMm2 / 100, 1),
    holeCount,
    openingCount,
    circleOpeningCount: circleCount,
    profileOpeningCount,
    minHoleDiameterMm: round(minHoleDiameter, 2),
    minHoleToEdgeMm: round(minHoleToEdge, 2),
    minProfileWidthMm: round(minProfileWidth, 2),
    minProfileEdgeMm: minProfileEdgeRaw === null ? null : round(minProfileEdgeRaw, 2),
    flattenMode: flatMode,
    developed: Boolean(flatPattern && flatPattern.developed === true),
    bendCount,
    quantity,
    precision,
    solidCount,
    sourceBase,
    productName: name,
  }
  const dieTypeAdvice = forming ? '拉深模' : recommendDieType(evidence)
  const materialShort = material.matched ? text(material.sheet && material.sheet.id, material.resolved) : (material.input || '材料未确认')
  const productShort = forming ? '拉深件' : bendCount > 0 ? '折弯件' : '平板件'
  const openingShort = openingCount > 0
    ? openingCount + ' 个开口（圆孔 ' + circleCount + '、异形 ' + profileOpeningCount + '）'
    : '无开口'
  const summary = verdict === 'suitable'
    ? materialShort + ' ' + round(effectiveThickness, 2) + ' mm ' + productShort + '，' + openingShort + '，适合' + dieTypeAdvice + '。'
    : verdict === 'conditional'
      ? materialShort + ' ' + round(effectiveThickness, 2) + ' mm ' + productShort + '，' + openingShort + '；可以做冷冲压模，但有 ' + cautions.length + ' 项需专项确认，方案中会标注风险且不可直接开模。'
      : '板件不适合冷冲压模（' + blockers.length + ' 项硬性限制），已停止生成模具方案。'

  const materialDisplay = material.display
  const checks = [
    { code: 'material', level: levelOf('material-missing', 'material-unconfirmed', 'material-not-sheet-metal', 'material-block', 'stainless-springback'), title: '材料匹配', detail: materialDisplay },
    { code: 'productType', level: typeRule.verdict === 'block' ? 'block' : (typeRule.verdict === 'caution' ? 'warn' : 'ok'), title: '产品类型', detail: text(typeRule.label, '自动判定') },
    { code: 'solidCount', level: hasBlocker('multi-body-assembly') ? 'block' : 'ok', title: '实体数量', detail: solidCount + ' 个实体' },
    { code: 'thickness', level: levelOf('thickness-unknown', 'thickness-too-thin', 'thickness-too-thick', 'thin-sheet', 'thick-sheet', 'thickness-assumed', 'non-thin-3d'), title: '板厚', detail: round(effectiveThickness, 3) + ' mm' + (thicknessSource ? '（' + thicknessSource + '）' : '') },
    { code: 'size', level: levelOf('micro-part', 'oversize-part', 'large-blank', 'size-unknown'), title: '展开尺寸', detail: maxBlankDim > 0 ? round(blankX, 1) + ' × ' + round(blankY, 1) + ' mm' : '未提供' },
    { code: 'quantity', level: levelOf('low-volume', 'small-batch', 'quantity-unknown'), title: '订单量', detail: quantity > 0 ? quantity + ' 件' : '未提供（按 20000 件假设）' },
    { code: 'holes', level: levelOf('no-holes', 'micro-hole', 'small-hole-diameter'), title: '圆孔特征', detail: holeCount + ' 个圆孔' + (minHoleDiameter > 0 ? '，最小 Φ' + round(minHoleDiameter, 2) + ' mm' : '') },
    { code: 'openings', level: levelOf('no-holes', 'micro-hole', 'small-hole-diameter', 'profile-opening-micro', 'profile-opening-narrow'), title: '展开开口', detail: openingCount + ' 个开口（圆孔 ' + circleCount + ' / 异形 ' + profileOpeningCount + '）' + (profileOpeningCount > 0 && minProfileWidth > 0 ? '，最小异形宽 ' + round(minProfileWidth, 2) + ' mm' : '') },
    { code: 'holeEdge', level: levelOf('hole-edge-too-small', 'hole-edge-narrow'), title: '圆孔边距', detail: minHoleToEdgeRaw === null ? '未提供展开轮廓，未校核' : round(minHoleToEdgeRaw, 2) + ' mm' + (holeEdgeRatio !== null ? '（' + round(holeEdgeRatio, 2) + 't）' : '') },
    { code: 'openingEdge', level: levelOf('profile-opening-edge-small', 'profile-opening-edge-narrow'), title: '异形开口边距', detail: minProfileEdgeRaw === null ? (profileOpeningCount > 0 ? '缺少轮廓点，未校核' : '无') : round(minProfileEdgeRaw, 2) + ' mm' + (profileEdgeRatio !== null ? '（' + round(profileEdgeRatio, 2) + 't）' : '') },
    { code: 'bends', level: levelOf('multi-bends', 'small-bend-radius', 'progressive-bends'), title: '折弯', detail: bendCount + ' 道折弯' + (smallRadiusCount > 0 ? '，' + smallRadiusCount + ' 道半径 < 1t' : '') },
    { code: 'precision', level: levelOf('high-precision'), title: '精度等级', detail: precision },
    { code: 'source', level: levelOf('stl-mesh-input', 'unfold-approximation'), title: '输入可信度', detail: sourceBase === '3d' ? '三维输入（' + (format || 'step') + '）' : '二维图纸（' + (format || 'dxf') + '）' },
  ]

  return {
    schema: PROCESS_FIT_SCHEMA,
    verdict,
    summary,
    confidence,
    material: material.matched ? text(material.sheet && material.sheet.id, material.resolved) : material.resolved,
    materialClass: material.class,
    materialDisplay,
    materialInfo: {
      input: material.input,
      resolved: material.resolved,
      class: material.class,
      sheetClass: material.sheetClass,
      display: materialDisplay,
      matched: material.matched,
    },
    productType: text(typeRule.id, 'auto'),
    productTypeLabel: text(typeRule.label, '自动判定'),
    supportedProcess: rules.supportedProcess,
    evidence,
    checks,
    blockers,
    cautions,
    alternatives: dedupeAlternatives(alternatives),
    assumptions: [...new Set(assumptions)],
    limits: {
      ...limits,
      rulesVersion: rules.version,
      dieTypeAdvice,
    },
    disclaimer: rules.disclaimer,
  }
}

/** 文本摘要，供工具输出与报告引用。 */
export function formatProcessFitText(fit) {
  const data = fit && typeof fit === 'object' ? fit : {}
  const verdictText = data.verdict === 'not-recommended'
    ? '不建议用冷冲压模'
    : (data.verdict === 'conditional' ? '有条件通过（需专项确认）' : '常规适合')
  const lines = ['工艺可行性：' + verdictText]
  if (data.summary) lines.push('· 结论：' + String(data.summary))
  lines.push('· 材料：' + text(data.materialDisplay, '未提供') + '；板厚：' + round(finite(data.evidence && data.evidence.thicknessMm, 0), 3)
    + ' mm；订单量：' + (finite(data.evidence && data.evidence.quantity, 0) > 0 ? String(data.evidence.quantity) + ' 件' : '未提供')
    + '；产品类型：' + text(data.productTypeLabel, '自动判定'))
  lines.push('· 建议模具类型：' + text(data.limits && data.limits.dieTypeAdvice, '由方案设计确定') + '（最终以方案设计为准）')
  if (array(data.cautions).length > 0) {
    lines.push('注意：')
    const severityText = { high: '高', medium: '中', low: '低' }
    for (const item of array(data.cautions)) lines.push('- [' + (severityText[text(item.severity)] || '中') + '] ' + text(item.title) + '：' + text(item.detail))
  }
  if (array(data.blockers).length > 0) {
    lines.push('硬性限制：')
    for (const item of array(data.blockers)) lines.push('- ' + text(item.title) + '：' + text(item.detail))
  }
  if (array(data.alternatives).length > 0) {
    lines.push('替代工艺：')
    for (const item of array(data.alternatives)) lines.push('- ' + text(item))
  }
  if (array(data.assumptions).length > 0) {
    lines.push('假设：')
    for (const item of array(data.assumptions)) lines.push('- ' + text(item))
  }
  if (data.disclaimer) lines.push('说明：' + text(data.disclaimer))
  return lines.join('\n')
}

/** 拒绝文本：宿主把它作为 ok:false 的 error 返回，必须在文本里说明未生成任何方案文件。 */
export function formatRefusal(fit) {
  const data = fit && typeof fit === 'object' ? fit : {}
  const blockers = array(data.blockers)
  const name = text(data.evidence && data.evidence.productName) || '板件'
  const rules = loadRules()
  const messages = rules.messages || {}
  const lines = [
    '⛔ ' + text(messages.refusalTitle, '不建议生成五金模具方案') + '：' + name,
    '判定：不适合用' + text(data.supportedProcess, '冷冲压模（冲裁/冲孔/折弯）') + '（' + blockers.length + ' 项硬性限制）',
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
  lines.push('如何重试：' + text(messages.retryHint, '确认是金属薄板冲压件并提供材料、板厚、展开尺寸与订单量后重新生成。'))
  lines.push(text(messages.noFilesNote, '未生成任何模具方案文件。'))
  return lines.join('\n')
}
