/**
 * .hmold 方案预览解码：把宿主交付的五金模具 scene/v1 JSON 收敛成界面可直接消费的结构。
 *
 * 预览只读 document.content 文本，不请求宿主服务，也不执行方案里的任何代码；
 * 解析失败或 schema 不符时抛 HardwareSceneError，由页面渲染中文错误状态。
 * 网格是量化后的 base64：positions 为小端 int16 三连（mm × scale），
 * indices 为 uint16，顶点数超出 16 位范围时用 uint32（mesh.wide=true）。
 */

export const SCENE_SCHEMA = 'planb-hardware-mold/scene/v1'

/** 3D 零件类别中文名；契约固定这 8 类，颜色在无网格时用于兜底。 */
export const CATEGORY_LABELS = {
  plate: '模板',
  punch: '冲头',
  die: '凹模',
  guide: '导向',
  spring: '弹簧',
  fastener: '紧固件',
  strip: '条料',
  other: '其他',
}

/** 与宿主生成端的类别配色一致，保证同一零件在 2D/3D/列表里颜色稳定。 */
const CATEGORY_COLORS = {
  plate: '#7f8c9b',
  punch: '#c08a4a',
  die: '#5a7d8c',
  guide: '#9aa6b2',
  spring: '#a9b4bf',
  fastener: '#7d8794',
  strip: '#d9a441',
  other: '#8d7cc0',
}

/**
 * 3D 角色中文名。
 * 只按 category 上色会让上模座/下模座/垫板/凹模/凸模/压边圈全是同一种灰；
 * 角色名用于 3D 列表、图例与剖切/型腔视图的可见性分组。
 */
export const ROLE_LABELS = {
  'upper-shoe': '上模座',
  'lower-shoe': '下模座',
  'upper-backing': '上垫板',
  'lower-backing': '下垫板',
  'punch-holder': '凸模固定板',
  'die-holder': '凹模固定板',
  'die-insert': '凹模镶块',
  'die-plate': '凹模板',
  'backing-plate': '垫板',
  stripper: '卸料板',
  'punch-retainer': '凸模固定板',
  'blank-holder': '压边圈',
  ejector: '顶件块',
  'draw-punch': '拉深凸模',
  punch: '冲头',
  die: '凹模',
  'guide-post': '导柱',
  'guide-bushing': '导套',
  spring: '弹簧',
  screw: '螺钉',
  'dowel-pin': '圆柱销',
  dowel: '圆柱销',
  'stripper-bolt': '卸料螺钉',
  'ejector-pin': '顶杆',
  fastener: '紧固件',
  'limit-block': '限位柱',
  product: '产品',
  strip: '条料',
  plate: '模板',
  other: '其他',
}

/**
 * 角色配色：同类别不同角色给不同色相，保持工业灰蓝基调但让上/下模座、
 * 垫板、固定板、凹模、凸模、压边圈、顶件、导向、弹簧、紧固件与产品一眼可区分。
 * 颜色只用于 3D 与列表色块，不写进方案文件。
 */
export const ROLE_COLORS = {
  'upper-shoe': '#3f6d9c',
  'lower-shoe': '#6a8ea6',
  'upper-backing': '#4e7a8a',
  'lower-backing': '#7aa0ad',
  'punch-holder': '#6b6fa8',
  'die-holder': '#8a7fa3',
  'die-insert': '#4f8a84',
  'die-plate': '#4f7f8a',
  'backing-plate': '#5c7f8f',
  stripper: '#7f9a86',
  'punch-retainer': '#6b6fa8',
  'blank-holder': '#c08d4e',
  ejector: '#a67c52',
  'draw-punch': '#c2703d',
  punch: '#d19a45',
  die: '#4f7f8a',
  'guide-post': '#8e9aa8',
  'guide-bushing': '#b8c2cc',
  spring: '#8aa06b',
  screw: '#7d8794',
  'dowel-pin': '#9aa5b1',
  fastener: '#7d8794',
  'limit-block': '#8b8f96',
  product: '#d9a441',
  strip: '#d9a441',
  plate: '#7f8c9b',
  other: '#8d7cc0',
}

/** 型腔视图需要隐藏的上模/压边/凸模角色；产品与凹模保留，便于对照贴合。 */
export const CAVITY_HIDDEN_ROLES = ['upper-shoe', 'upper-backing', 'punch-holder', 'draw-punch', 'blank-holder']

const ROLE_PATTERNS = [
  ['product', ['product-ghost', 'product', '产品', 'ghost']],
  ['strip', ['strip', '条料', '带料', '工序件']],
  ['draw-punch', ['punch-draw', '拉深凸模', 'draw-punch']],
  ['ejector', ['ejector', '顶件块', '顶件', '推件块']],
  ['spring', ['spring', '弹簧']],
  ['blank-holder', ['blank-holder', 'blankholder', '压边圈', '压边']],
  ['die-insert', ['die-insert', 'die insert', '凹模镶块', '镶块']],
  ['die-holder', ['die-holder', '凹模固定板']],
  ['die-plate', ['die-plate', 'die plate', '凹模板']],
  ['backing-plate', ['backing-plate', 'backing plate']],
  ['stripper', ['stripper', '卸料板', '退料板']],
  ['upper-backing', ['upper-backing', '上垫板']],
  ['lower-backing', ['lower-backing', '下垫板']],
  ['punch-holder', ['punch-holder', 'punchretainer', 'punch-retainer', 'retainer', '凸模固定板', '冲头固定板', '上固定板', '固定板']],
  ['upper-shoe', ['upper-shoe', 'upper shoe', '上模座']],
  ['lower-shoe', ['lower-shoe', 'lower shoe', '下模座']],
  ['guide-post', ['guide-post', '导柱']],
  ['guide-bushing', ['guide-bushing', '导套']],
  ['dowel-pin', ['dowel', '销']],
  ['screw', ['screw', '螺钉', '螺栓']],
  ['limit-block', ['limit-block', '限位块', '限位柱']],
  ['die', ['die', '凹模']],
  ['punch', ['punch', '冲头', '凸模', '切断', '落料', '修边', '冲孔']],
]


const CATEGORY_ROLE = {
  strip: 'product',
  plate: 'plate',
  punch: 'punch',
  die: 'die',
  guide: 'guide',
  spring: 'spring',
  fastener: 'fastener',
  other: 'other',
}

/** 角色推断：优先用 scene.parts[].role，旧方案没有 role 时按 id/name 关键词回退。 */
export function roleOf(rawPart) {
  const part = rawPart && typeof rawPart === 'object' ? rawPart : {}
  const explicit = typeof part.role === 'string' ? part.role.trim().toLowerCase() : ''
  if (/^[a-z][a-z0-9-]{1,31}$/.test(explicit)) return explicit
  const haystack = (String(part.id || '') + ' ' + String(part.name || '')).toLowerCase()
  for (const [role, keywords] of ROLE_PATTERNS) {
    for (const keyword of keywords) {
      if (haystack.includes(keyword)) return role
    }
  }
  return CATEGORY_ROLE[String(part.category || 'other')] || 'other'
}

export function roleLabel(role) {
  return ROLE_LABELS[String(role || '')] || CATEGORY_LABELS[String(role || '')] || '零件'
}

export function roleColor(role) {
  return ROLE_COLORS[String(role || '')] || ''
}

/** 产品/条料角色：3D 定位、型腔视图与高亮都以它为准。 */
export function isProductPart(part) {
  if (!part || typeof part !== 'object') return false
  return part.role === 'product' || part.role === 'strip' || part.category === 'strip'
}

/** 3D 零件列表与渲染顺序：条料/产品在下、模板居中、冲头与凹模突出、小件最后。 */
export const PART_ORDER = ['strip', 'plate', 'die', 'punch', 'guide', 'spring', 'fastener', 'other']

export const SEVERITY_ORDER = ['high', 'medium', 'low']

export const SEVERITY_LABELS = { high: '高', medium: '中', low: '低' }

/** 工艺可行性判定 → 徽标文案与色调；verdict 取值与宿主 process-fit.js 对齐。 */
export const PROCESS_FIT_META = {
  suitable: { label: '常规适合', short: '工艺可行', tone: 'ok' },
  conditional: { label: '有条件通过', short: '有条件可行', tone: 'warn' },
  'not-recommended': { label: '不建议开模', short: '不建议开模', tone: 'bad' },
}

/** detail 取值的中文名；缺失时按示意级展示，不夸大几何精细度。 */
export const DETAIL_LABELS = { machining: '加工级', schematic: '示意级' }

/** 开口形状中文名：来自 product.openings[].shape（圆孔/矩形/长槽/异形）。 */
export const OPENING_SHAPE_LABELS = {
  circle: '圆孔',
  rect: '矩形开口',
  slot: '长槽开口',
  'rounded-rect': '圆角矩形开口',
  polygon: '异形开口',
}

/** 展开模式中文名：弯曲件为按中面展开的毛坯，平板件为图纸主视图。 */
export const FLAT_PATTERN_MODE_LABELS = {
  'bent-flat-pattern': '弯曲展开（中面展开）',
  'flat-view': '平板视图',
}

/** 冲头类别中文名：profile 是矩形/长槽/端子口等异形冲头，不能按圆孔冲头丢弃。 */
export const PUNCH_KIND_LABELS = {
  hole: '圆孔冲头',
  profile: '异形冲头',
  blank: '落料凸模',
  'cut-off': '切断凸模',
  bend: '折弯凸模',
  insert: '凹模镶块',
}

/** BOM 三类固定分组：自制件 / 冲头 / 外购件，其余归入其他。 */
export const BOM_GROUP_ORDER = ['self-made', 'punch', 'purchased', 'other']

export const BOM_GROUP_LABELS = {
  'self-made': '自制件',
  punch: '冲头',
  purchased: '外购件',
  other: '其他',
}

/** 工序阶段按设计顺序展示；未知阶段按路线里首次出现的次序补在后面，不丢工序。 */
export const STAGE_ORDER = ['设计', '备料', '下料', '粗加工', '加工', '热处理', '精加工', '表面处理', '电火花', '装配', '试模', '检验', '验收']

const BOM_GROUP_ALIASES = {
  plate: 'self-made',
  plates: 'self-made',
  'self-made': 'self-made',
  selfmade: 'self-made',
  'self_made': 'self-made',
  die: 'self-made',
  dies: 'self-made',
  insert: 'self-made',
  'die-insert': 'self-made',
  punch: 'punch',
  punches: 'punch',
  standard: 'purchased',
  'standard-part': 'purchased',
  'standard-parts': 'purchased',
  standardparts: 'purchased',
  purchased: 'purchased',
  purchase: 'purchased',
  bought: 'purchased',
  outsource: 'purchased',
  guide: 'purchased',
  spring: 'purchased',
  fastener: 'purchased',
  自制件: 'self-made',
  自制: 'self-made',
  冲头: 'punch',
  凸模: 'punch',
  外购件: 'purchased',
  外购: 'purchased',
  标准件: 'purchased',
}

/** 方案级错误：message 给用户，hint 给下一步动作。 */
export class HardwareSceneError extends Error {
  constructor(message, hint = '', code = 'invalid') {
    super(message)
    this.name = 'HardwareSceneError'
    this.hint = hint
    this.code = code
  }
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function textList(value) {
  return array(value)
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item !== '')
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

/** 只接受数字或数字字符串；数组/对象交给调用方按长度或字段处理，避免被隐式转成 0/NaN。 */
function optionalNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** 校验 #rgb / #rrggbb；不合法时返回空串，交给类别兜底色。 */
function color(value) {
  const source = text(value)
  return /^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$/.test(source) ? source.toLowerCase() : ''
}

function base64ToBytes(source) {
  const encoded = typeof source === 'string' ? source.trim() : ''
  if (!encoded) return new Uint8Array(0)
  if (typeof atob === 'function') {
    const binary = atob(encoded)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
    return bytes
  }
  // 构建自检与无头环境没有 atob，用 Node 的 Buffer 兜底。
  const buffer = globalThis.Buffer
  if (buffer) {
    const decoded = buffer.from(encoded, 'base64')
    return new Uint8Array(decoded.buffer, decoded.byteOffset, decoded.byteLength)
  }
  throw new HardwareSceneError('当前环境无法解码网格数据', '请在浏览器或 Node 环境中打开方案文件。', 'decode')
}

/** base64 → 小端 int16 序列；奇数长度会截断一个字节。 */
export function decodeInt16(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 2)
  const values = new Int16Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getInt16(index * 2, true)
  return values
}

/** base64 → 小端 uint16 序列。 */
export function decodeUint16(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 2)
  const values = new Uint16Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getUint16(index * 2, true)
  return values
}

/** base64 → 小端 uint32 序列；顶点数超出 uint16 表达范围的宽网格使用。 */
export function decodeUint32(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 4)
  const values = new Uint32Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getUint32(index * 4, true)
  return values
}

/**
 * 把零件的量化网格还原成毫米坐标：返回 { ok, positions, indices, reason }。
 * 顶点数不足或索引越界时不抛异常，交给调用方显示为空网格并在界面提示原因。
 */
export function decodePartGeometry(part) {
  const mesh = object(part && part.mesh)
  if (!mesh.positions) return { ok: false, reason: '网格缺少顶点数据' }
  const scale = number(mesh.scale, 0)
  if (!(scale > 0)) return { ok: false, reason: '网格缩放比例无效' }
  try {
    const raw = decodeInt16(mesh.positions)
    if (raw.length < 9 || raw.length % 3 !== 0) return { ok: false, reason: '顶点数量不合法' }
    const vertexCount = raw.length / 3
    const positions = new Float32Array(raw.length)
    for (let index = 0; index < raw.length; index += 1) positions[index] = raw[index] / scale
    const source = mesh.wide ? decodeUint32(mesh.indices) : decodeUint16(mesh.indices)
    if (source.length < 3) return { ok: false, reason: '三角面索引缺失' }
    const indices = new Uint32Array(source.length)
    let used = 0
    for (let index = 0; index + 2 < source.length; index += 3) {
      const a = source[index]
      const b = source[index + 1]
      const c = source[index + 2]
      if (a >= vertexCount || b >= vertexCount || c >= vertexCount) continue
      indices[used] = a
      indices[used + 1] = b
      indices[used + 2] = c
      used += 3
    }
    if (used === 0) return { ok: false, reason: '三角面索引全部越界' }
    return { ok: true, positions, indices: indices.subarray(0, used), vertexCount }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

function normalizePart(rawPart, index) {
  const part = object(rawPart)
  const category = text(part.category, 'plate')
  const geometry = decodePartGeometry(part)
  const explode = object(part.explode)
  const known = Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, category)
  const role = roleOf(part)
  const motionGroup = ['fixed', 'upper', 'stripper', 'spring'].includes(String(part.motionGroup))
    ? String(part.motionGroup)
    : ''
  return {
    id: text(part.id, 'part-' + (index + 1)),
    name: text(part.name, (known ? CATEGORY_LABELS[category] : '零件') + ' ' + (index + 1)),
    role,
    motionGroup,
    caseRole: roleLabel(role),
    category: known ? category : 'other',
    color: roleColor(role) || color(part.color) || CATEGORY_COLORS[category] || CATEGORY_COLORS.other,
    visible: part.visible !== false,
    opacity: clamp(number(part.opacity, 1), 0.05, 1),
    explode: { xMm: number(explode.xMm), yMm: number(explode.yMm), zMm: number(explode.zMm) },
    positions: geometry.ok ? geometry.positions : null,
    indices: geometry.ok ? geometry.indices : null,
    vertexCount: geometry.ok ? geometry.vertexCount : 0,
    triangleCount: geometry.ok ? geometry.indices.length / 3 : 0,
    meshError: geometry.ok ? '' : geometry.reason,
  }
}

function normalizeFitItem(rawItem, index) {
  const item = object(rawItem)
  return {
    code: text(item.code, 'fit-' + (index + 1)),
    title: text(item.title, '工艺可行性注意'),
    detail: text(item.detail),
    severity: SEVERITY_ORDER.includes(text(item.severity)) ? text(item.severity) : 'medium',
  }
}

/** 工艺可行性：只保留可验证判定与注意项；verdict 不合法时返回 null，界面不展示该卡。 */
function normalizeProcessFit(rawFit) {
  const fit = object(rawFit)
  const verdict = text(fit.verdict)
  if (!PROCESS_FIT_META[verdict]) return null
  const evidence = object(fit.evidence)
  return {
    verdict,
    label: PROCESS_FIT_META[verdict].label,
    summary: text(fit.summary),
    confidence: text(fit.confidence),
    material: text(fit.material),
    materialDisplay: text(fit.materialDisplay, text(fit.material)),
    productType: text(fit.productType),
    productTypeLabel: text(fit.productTypeLabel, text(fit.productType)),
    supportedProcess: text(fit.supportedProcess),
    evidence: {
      thicknessMm: optionalNumber(evidence.thicknessMm),
      blankAreaCm2: optionalNumber(evidence.blankAreaCm2),
      holeCount: optionalNumber(evidence.holeCount),
      openingCount: optionalNumber(evidence.openingCount),
      minHoleDiameterMm: optionalNumber(evidence.minHoleDiameterMm),
      minHoleToEdgeMm: optionalNumber(evidence.minHoleToEdgeMm),
      bendCount: optionalNumber(evidence.bendCount),
      quantity: optionalNumber(evidence.quantity),
      precision: text(evidence.precision),
      sourceBase: text(evidence.sourceBase),
    },
    checks: array(fit.checks)
      .map((rawCheck) => {
        const check = object(rawCheck)
        return {
          code: text(check.code, 'check'),
          level: text(check.level, 'ok'),
          title: text(check.title, '判定项'),
          detail: text(check.detail),
        }
      })
      .filter((check) => check.title !== ''),
    blockers: array(fit.blockers).map(normalizeFitItem).filter((item) => item.title !== ''),
    cautions: array(fit.cautions).map(normalizeFitItem).filter((item) => item.title !== ''),
    alternatives: textList(fit.alternatives),
    assumptions: textList(fit.assumptions),
  }
}

/** 产品摘要：holes / bends 在 scene 里是数量，在 analysis 里是数组，两种都接受。 */
function countOf(value) {
  if (Array.isArray(value)) return value.length
  const parsed = optionalNumber(value)
  return parsed !== null ? parsed : 0
}

function normalizeOpening(rawOpening, index) {
  const opening = object(rawOpening)
  const shape = text(opening.shape, 'polygon')
  const shapeLabel = OPENING_SHAPE_LABELS[shape] || '开口'
  const points = array(opening.pointsMm)
    .map((point) => (Array.isArray(point) ? point.map((value) => number(value)).slice(0, 2) : null))
    .filter((point) => Array.isArray(point) && point.length === 2)
  return {
    id: text(opening.id, 'O' + (index + 1)),
    shape,
    shapeLabel,
    name: text(opening.name, shapeLabel),
    stage: text(opening.stage),
    through: opening.through !== false,
    diameterMm: number(opening.diameterMm),
    widthMm: number(opening.widthMm),
    heightMm: number(opening.heightMm),
    areaMm2: round(number(opening.areaMm2), 2),
    perimeterMm: round(number(opening.perimeterMm), 2),
    xMm: number(opening.xMm),
    yMm: number(opening.yMm),
    pointsMm: points,
    profile: shape !== 'circle',
  }
}

/** 展开毛坯：优先 scene.product.flatPattern；宿主未内联时从 design.part 的展开尺寸推定并标注。 */
function normalizeFlatPattern(rawFlat, part, bendCount) {
  const flat = object(rawFlat)
  const lengthMm = number(flat.lengthMm, number(part.blankLengthMm))
  const widthMm = number(flat.widthMm, number(part.blankWidthMm))
  const hasFlat = lengthMm > 0 && widthMm > 0
  const mode = text(flat.mode)
  const inferred = !text(flat.mode) && hasFlat
  const effectiveMode = mode || (inferred ? (bendCount > 0 ? 'bent-flat-pattern' : 'flat-view') : '')
  return {
    source: text(flat.source, inferred ? 'design.part' : ''),
    mode: effectiveMode,
    modeLabel: FLAT_PATTERN_MODE_LABELS[effectiveMode] || (effectiveMode || '未标注'),
    developed: hasFlat ? (flat.developed === undefined ? true : flat.developed === true) : false,
    lengthMm: round(lengthMm, 2),
    widthMm: round(widthMm, 2),
    thicknessMm: round(number(flat.thicknessMm, number(part.thicknessMm)), 3),
    measuredThicknessMm: round(number(flat.measuredThicknessMm), 3),
    webWidthMm: round(number(flat.webWidthMm), 2),
    flangeBottomMm: round(number(flat.flangeBottomMm), 2),
    flangeTopMm: round(number(flat.flangeTopMm), 2),
    bendCount: number(flat.bendCount, bendCount),
    note: text(flat.note, inferred ? '宿主 scene 未内联 flatPattern，展开尺寸取自 design.part 的展开毛坯字段' : ''),
    inferred,
  }
}

function openingStatsOf(openings, holeCount, openingCount) {
  const circle = openings.filter((opening) => opening.shape === 'circle').length || (openings.length === 0 ? holeCount : 0)
  const total = openings.length || openingCount || circle
  const byShape = {}
  for (const opening of openings) byShape[opening.shape] = (byShape[opening.shape] || 0) + 1
  return {
    total,
    circle: Math.min(circle, total || circle),
    profile: Math.max(0, total - Math.min(circle, total || circle)),
    byShape,
  }
}

function normalizeProduct(rawProduct, design) {
  const product = object(rawProduct)
  const part = object(design.part)
  const bbox = array(product.bboxMm).map((value) => number(value))
  while (bbox.length < 3) bbox.push(0)
  const thickness = optionalNumber(product.thicknessMm) !== null
    ? number(product.thicknessMm)
    : number(part.thicknessMm)
  const flatAreaCm2 = optionalNumber(product.flatAreaCm2) !== null
    ? number(product.flatAreaCm2)
    : round(number(part.flatAreaMm2) / 100, 2)
  const bendCount = countOf(product.bends) || number(part.bendCount)
  const holes = countOf(product.holes) || number(part.holeCount)
  const openings = array(product.openings).map(normalizeOpening)
  const openingCount = openings.length || number(product.openingCount, number(part.openingCount))
  const flatPattern = normalizeFlatPattern(product.flatPattern || part.flatPattern, part, bendCount)
  const openingStats = openingStatsOf(openings, holes, openingCount)
  return {
    bboxMm: [bbox[0], bbox[1], thickness > 0 ? thickness : bbox[2]],
    flatAreaCm2: round(flatAreaCm2, 2),
    weightG: number(product.weightG, number(part.weightG)),
    thicknessMm: thickness,
    material: text(product.material, text(part.materialName, text(part.materialId))),
    holeCount: holes,
    bendCount,
    openings,
    openingCount: openingStats.total,
    openingPerimeterMm: round(number(product.openingPerimeterMm, number(part.openingPerimeterMm)), 2),
    openingStats,
    flatPattern,
  }
}

function normalizePlate(rawPlate) {
  const plate = object(rawPlate)
  return {
    id: text(plate.id),
    name: text(plate.name, '模板'),
    role: text(plate.role),
    thicknessMm: number(plate.thicknessMm),
    wMm: number(plate.wMm),
    lMm: number(plate.lMm),
    materialId: text(plate.materialId),
    materialName: text(plate.materialName, text(plate.materialId)),
    hardnessHRC: text(plate.hardnessHRC),
    weightKg: number(plate.weightKg),
    priceCny: round(number(plate.priceCny)),
  }
}

function normalizePunch(rawPunch) {
  const punch = object(rawPunch)
  const kind = text(punch.kind, 'hole')
  const shape = text(punch.shape)
  return {
    id: text(punch.id),
    name: text(punch.name, '冲头'),
    kind,
    kindLabel: PUNCH_KIND_LABELS[kind] || '冲头',
    shape,
    shapeLabel: shape ? (OPENING_SHAPE_LABELS[shape] || shape) : '',
    profile: kind === 'profile',
    diameterMm: number(punch.diameterMm),
    widthMm: number(punch.widthMm),
    heightMm: number(punch.heightMm),
    areaMm2: round(number(punch.areaMm2), 2),
    perimeterMm: round(number(punch.perimeterMm), 2),
    pointsMm: array(punch.pointsMm).length,
    lengthMm: number(punch.lengthMm),
    quantity: number(punch.quantity, 1),
    materialId: text(punch.materialId),
    materialName: text(punch.materialName, text(punch.materialId)),
    hardnessHRC: text(punch.hardnessHRC),
    priceCny: round(number(punch.priceCny)),
  }
}

function normalizeStandardPart(rawPart) {
  const part = object(rawPart)
  const quantity = number(part.quantity, number(part.qty, 1))
  const unitPriceCny = optionalNumber(part.unitPriceCny)
  const priceCny = optionalNumber(part.priceCny) !== null
    ? number(part.priceCny)
    : round(quantity * (unitPriceCny !== null ? unitPriceCny : 0))
  return {
    id: text(part.id),
    category: text(part.category, 'other'),
    name: text(part.name, '标准件'),
    spec: text(part.spec),
    standard: text(part.standard),
    material: text(part.material, text(part.materialId)),
    quantity,
    unit: text(part.unit, '件'),
    unitPriceCny: round(unitPriceCny !== null ? unitPriceCny : (quantity > 0 ? priceCny / quantity : 0)),
    priceCny: round(priceCny),
  }
}

function normalizeDesign(rawDesign) {
  const design = object(rawDesign)
  const part = object(design.part)
  const dieType = object(design.dieType)
  const processPlan = object(design.processPlan)
  const strip = object(design.strip)
  const clearance = object(design.clearance)
  const force = object(design.force)
  const dieBase = object(design.dieBase)
  const press = object(design.press)
  const summary = object(design.summary)
  // 契约 §4 把 keySpecs 放在 design 顶层，§9.4 的 designSummary 又放进 summary；两处都读。
  const keySpecs = textList(design.keySpecs)
  const summarySpecs = textList(summary.keySpecs)
  const operations = array(processPlan.operations).map((rawOperation, index) => {
    const operation = object(rawOperation)
    return {
      seq: number(operation.seq, index + 1),
      id: text(operation.id, 'operation-' + (index + 1)),
      name: text(operation.name, '工序 ' + (index + 1)),
      station: number(operation.station, 1),
      note: text(operation.note),
    }
  })
  return {
    part: {
      name: text(part.name),
      materialId: text(part.materialId),
      materialName: text(part.materialName, text(part.materialId)),
      thicknessMm: number(part.thicknessMm),
      blankLengthMm: number(part.blankLengthMm),
      blankWidthMm: number(part.blankWidthMm),
      flatAreaMm2: number(part.flatAreaMm2),
      weightG: number(part.weightG),
      holeCount: number(part.holeCount),
      openingCount: number(part.openingCount),
      bendCount: number(part.bendCount),
      flatPerimeterMm: number(part.flatPerimeterMm),
      openingPerimeterMm: number(part.openingPerimeterMm),
      features: object(part.features),
      outline: array(part.outline).length,
    },
    dieType: {
      id: text(dieType.id),
      name: text(dieType.name, '模具类型待定'),
      reason: text(dieType.reason),
      stationCount: number(dieType.stationCount),
    },
    processPlan: {
      operations,
      stationCount: number(processPlan.stationCount, operations.length > 0 ? Math.max(...operations.map((item) => item.station)) : 1),
    },
    strip: {
      mode: text(strip.mode, 'none'),
      widthMm: number(strip.widthMm),
      pitchMm: number(strip.pitchMm),
      bridgeMm: number(strip.bridgeMm),
      edgeMm: number(strip.edgeMm),
      rowCount: number(strip.rowCount, 1),
      utilizationPct: number(strip.utilizationPct),
      materialWeightPer1000Kg: number(strip.materialWeightPer1000Kg),
      coilWidthMm: number(strip.coilWidthMm),
      stages: array(strip.stages),
    },
    clearance: {
      punchingMm: number(clearance.punchingMm),
      bendingMm: number(clearance.bendingMm),
      factorPct: number(clearance.factorPct),
      basis: text(clearance.basis),
    },
    force: {
      shearingKn: number(force.shearingKn),
      strippingKn: number(force.strippingKn),
      bendingKn: number(force.bendingKn),
      totalKn: number(force.totalKn),
      pressTonnageT: number(force.pressTonnageT),
      pressSeriesT: number(force.pressSeriesT),
      safetyFactor: number(force.safetyFactor),
    },
    dieBase: {
      seriesId: text(dieBase.seriesId),
      seriesName: text(dieBase.seriesName, '模架'),
      brand: text(dieBase.brand),
      code: text(dieBase.code),
      wMm: number(dieBase.wMm),
      lMm: number(dieBase.lMm),
      hMm: number(dieBase.closingHeightMm, number(dieBase.hMm)),
      upperShoeMm: number(dieBase.upperShoeMm),
      lowerShoeMm: number(dieBase.lowerShoeMm),
      guidePostDiaMm: number(dieBase.guidePostDiaMm),
      guidePostCount: number(dieBase.guidePostCount),
      material: text(dieBase.material),
      weightKg: number(dieBase.weightKg),
      priceCny: round(number(dieBase.priceCny)),
    },
    plates: array(design.plates).map(normalizePlate),
    punches: array(design.punches).map(normalizePunch),
    bends: array(design.bends).map((rawBend, index) => {
      const bend = object(rawBend)
      return {
        id: text(bend.id, 'B' + (index + 1)),
        angleDeg: number(bend.angleDeg),
        radiusMm: number(bend.radiusMm),
        lengthMm: number(bend.lengthMm),
        direction: text(bend.direction),
        note: text(bend.note),
      }
    }),
    standardParts: array(design.standardParts).map(normalizeStandardPart),
    press: {
      tonnageT: number(press.tonnageT),
      model: text(press.model),
      shutHeightMm: number(press.shutHeightMm),
      strokeMm: number(press.strokeMm),
      tableWMm: number(press.tableWMm),
      tableLMm: number(press.tableLMm),
    },
    keySpecs: keySpecs.length > 0 ? keySpecs : summarySpecs,
    summary: { oneLiner: text(summary.oneLiner) },
    assumptions: textList(design.assumptions),
    warnings: textList(design.warnings),
  }
}

function groupOfBomRow(row, fallback = '') {
  const candidates = [row.group, row.bomGroup, row.kind, row.source, row.type, row.category, row.partType]
  for (const candidate of candidates) {
    const source = text(candidate).toLowerCase()
    if (!source) continue
    if (BOM_GROUP_ALIASES[source]) return BOM_GROUP_ALIASES[source]
    if (BOM_GROUP_ALIASES[text(candidate)]) return BOM_GROUP_ALIASES[text(candidate)]
  }
  if (fallback) return fallback
  return 'other'
}

function normalizeBomRow(rawRow, index, fallbackGroup = '') {
  const row = object(rawRow)
  const qty = number(row.qty, number(row.quantity, 1))
  const unitPriceCny = round(number(row.unitPriceCny, number(row.unitPrice)))
  // 宿主行用 priceCny 表示行金额（与 design.plates/punches 同名），缺失时才退回 数量 × 单价。
  const amountRaw = optionalNumber(row.amountCny)
  const priceRaw = optionalNumber(row.priceCny)
  const amountCny = amountRaw !== null ? round(amountRaw) : (priceRaw !== null ? round(priceRaw) : round(qty * unitPriceCny))
  const effectiveUnitPrice = unitPriceCny > 0 ? unitPriceCny : (qty > 0 ? round(amountCny / qty) : 0)
  return {
    no: number(row.no, index + 1),
    id: text(row.id, text(row.punchId, text(row.partId, ''))),
    group: groupOfBomRow(row, fallbackGroup),
    name: text(row.name, text(row.item, '明细 ' + (index + 1))),
    spec: text(row.spec, text(row.specification)),
    standard: text(row.standard, text(row.standardCode)),
    material: text(row.material, text(row.materialName, text(row.materialId))),
    qty,
    unit: text(row.unit, '件'),
    unitPriceCny: effectiveUnitPrice,
    amountCny,
    note: text(row.note),
    kind: text(row.kind, text(row.punchKind, '')),
    shape: text(row.shape, ''),
    profile: row.profile === true,
    kindLabel: '',
    shapeLabel: '',
  }
}

function specOfPlate(plate) {
  const parts = [plate.wMm, plate.lMm, plate.thicknessMm].filter((value) => value > 0)
  return parts.length > 0 ? parts.join(' × ') + ' mm' : ''
}

function specOfPunch(punch) {
  const parts = []
  if (punch.diameterMm > 0) parts.push('Φ' + formatNumber(punch.diameterMm, 1))
  if (punch.lengthMm > 0) parts.push('× ' + formatNumber(punch.lengthMm, 0) + ' mm')
  return parts.join(' ')
}

/**
 * scene.bom 缺省时从 design.plates / punches / standardParts 合成 BOM 行。
 * 这样即使宿主只内联了设计结构，BOM 页签仍能按三类展示并给出合计；
 * 宿主显式给出 bom 时以 bom 为准，避免同一零件被两种口径重复计价。
 */
function bomRowsFromDesign(design) {
  const rows = []
  for (const plate of design.plates) {
    rows.push({
      group: 'self-made',
      name: plate.name,
      spec: specOfPlate(plate),
      standard: '自制',
      material: plate.materialName,
      qty: 1,
      unit: '件',
      unitPriceCny: plate.priceCny,
      amountCny: plate.priceCny,
      note: plate.role ? '工作板 ' + plate.hardnessHRC : '',
    })
  }
  for (const punch of design.punches) {
    const qty = punch.quantity > 0 ? punch.quantity : 1
    rows.push({
      group: 'punch',
      name: punch.name,
      spec: specOfPunch(punch),
      standard: '自制',
      material: punch.hardnessHRC ? punch.materialName + ' ' + punch.hardnessHRC : punch.materialName,
      qty,
      unit: '件',
      unitPriceCny: qty > 0 ? round(punch.priceCny / qty) : punch.priceCny,
      amountCny: punch.priceCny,
      note: punch.kind,
      kind: punch.kind,
      shape: punch.shape,
      widthMm: punch.widthMm,
      heightMm: punch.heightMm,
    })
  }
  for (const part of design.standardParts) {
    rows.push({
      group: 'purchased',
      name: part.name,
      spec: part.spec,
      standard: part.standard,
      material: part.material,
      qty: part.quantity > 0 ? part.quantity : 1,
      unit: part.unit,
      unitPriceCny: part.unitPriceCny,
      amountCny: part.priceCny,
      note: part.category,
    })
  }
  return rows
}

function normalizeBom(rawBom, design) {
  const source = array(rawBom)
  const rows = source.length > 0 ? source : bomRowsFromDesign(design)
  const punchById = new Map()
  for (const punch of design.punches) {
    if (punch.id) punchById.set(punch.id, punch)
  }
  return rows
    .map((row, index) => {
      const normalized = normalizeBomRow(row, index)
      if (normalized.group !== 'punch') return normalized
      // 宿主 BOM 行不带 kind 时用 design.punches 补齐：异形冲头（profile）必须保留并显示形状。
      const punch = punchById.get(normalized.id)
        || design.punches.find((item) => item.name === normalized.name)
        || null
      const kind = punch ? punch.kind : (normalized.kind || (/异形/.test(normalized.name) ? 'profile' : 'hole'))
      const shape = punch ? punch.shape : normalized.shape
      const widthMm = punch ? punch.widthMm : number(row.widthMm)
      const heightMm = punch ? punch.heightMm : number(row.heightMm)
      const profile = kind === 'profile' || /异形/.test(normalized.name) || /异形/.test(normalized.note)
      if (profile && normalized.spec === '' && widthMm > 0 && heightMm > 0) {
        normalized.spec = (OPENING_SHAPE_LABELS[shape] || '异形开口') + ' ' + formatNumber(widthMm, 1) + '×' + formatNumber(heightMm, 1) + ' mm'
      }
      return {
        ...normalized,
        kind,
        shape,
        profile,
        kindLabel: PUNCH_KIND_LABELS[kind] || '冲头',
        shapeLabel: shape ? (OPENING_SHAPE_LABELS[shape] || shape) : '',
      }
    })
    .filter((row) => row.name !== '')
}

function normalizeDrawings(rawDrawings) {
  return array(rawDrawings)
    .map((rawSheet, index) => {
      const sheet = object(rawSheet)
      return {
        id: text(sheet.id, 'sheet-' + (index + 1)),
        title: text(sheet.title, '图纸 ' + (index + 1)),
        sheetSize: text(sheet.sheetSize),
        widthMm: number(sheet.widthMm),
        heightMm: number(sheet.heightMm),
        svg: typeof sheet.svg === 'string' ? sheet.svg : '',
      }
    })
    .filter((sheet) => sheet.id !== '')
}

function normalizeRisks(rawRisks) {
  return array(rawRisks)
    .map((rawRisk, index) => {
      const risk = object(rawRisk)
      const severity = text(risk.severity, 'medium')
      return {
        severity: SEVERITY_ORDER.includes(severity) ? severity : 'medium',
        code: text(risk.code, text(risk.id, 'risk-' + (index + 1))),
        title: text(risk.title, text(risk.name, '未命名风险')),
        detail: text(risk.detail, text(risk.description)),
        suggestion: text(risk.suggestion, text(risk.recommendation)),
      }
    })
    .filter((risk) => risk.title !== '')
}

function normalizeProcessRow(rawRow, index) {
  const row = object(rawRow)
  const setupHours = number(row.setupHours)
  const runHours = number(row.runHours)
  const hoursValue = optionalNumber(row.hours)
  const hours = hoursValue !== null ? hoursValue : setupHours + runHours
  const rate = number(row.rateCnyPerHour)
  const amountValue = optionalNumber(row.amountCny)
  return {
    seq: number(row.seq, index + 1),
    stage: text(row.stage, text(row.group, '加工')),
    id: text(row.id, 'op-' + (index + 1)),
    name: text(row.name, text(row.operation, text(row.title, '工序 ' + (index + 1)))),
    workshop: text(row.workshop, text(row.equipment, '')),
    hours: round(hours, 1),
    setupHours,
    runHours,
    rateCnyPerHour: round(rate),
    amountCny: amountValue !== null ? round(amountValue) : round(hours * rate),
    note: text(row.note),
  }
}

/** 工序路线：契约 §5 是扁平 route；scene.process 未内联 route 时退到设计工序计划。 */
function normalizeProcess(rawProcess, design) {
  const source = array(rawProcess)
  if (source.length > 0) {
    return source.map((row, index) => normalizeProcessRow(row, index)).sort((left, right) => left.seq - right.seq)
  }
  return design.processPlan.operations.map((operation) => ({
    seq: operation.seq,
    stage: '加工',
    id: operation.id,
    name: operation.name,
    workshop: '',
    hours: 0,
    setupHours: 0,
    runHours: 0,
    rateCnyPerHour: 0,
    amountCny: 0,
    note: operation.note,
  }))
}

const COST_BREAKDOWN_FIELDS = [
  { id: 'direct', label: '直接成本', field: 'directCostCny' },
  { id: 'design', label: '设计', field: 'designCny' },
  { id: 'material', label: '材料', field: 'materialCny' },
  { id: 'standard-parts', label: '标准件', field: 'standardPartsCny' },
  { id: 'machining', label: '加工', field: 'machiningCny' },
  { id: 'heat-treatment', label: '热处理', field: 'heatTreatmentCny' },
  { id: 'tryout', label: '试模', field: 'tryoutCny' },
  { id: 'management', label: '管理费', field: 'managementCny' },
  { id: 'risk-reserve', label: '风险储备', field: 'riskReserveCny' },
  { id: 'profit', label: '利润', field: 'profitCny' },
  { id: 'tax', label: '税金', field: 'taxCny' },
]

function normalizeEstimateRange(rawRange) {
  const range = object(rawRange)
  if (Object.keys(range).length === 0) return null
  const lowCny = optionalNumber(range.lowCny) !== null ? optionalNumber(range.lowCny) : optionalNumber(range.low)
  const highCny = optionalNumber(range.highCny) !== null ? optionalNumber(range.highCny) : optionalNumber(range.high)
  const typicalCny = optionalNumber(range.typicalCny) !== null ? optionalNumber(range.typicalCny) : optionalNumber(range.totalCny)
  if (lowCny === null && highCny === null && typicalCny === null) return null
  return {
    lowCny: lowCny === null ? null : round(lowCny),
    typicalCny: typicalCny === null ? null : round(typicalCny),
    highCny: highCny === null ? null : round(highCny),
    lowPct: optionalNumber(range.lowPct),
    highPct: optionalNumber(range.highPct),
    confidence: text(range.confidence),
    method: text(range.method),
    basis: textList(range.basis),
  }
}

function normalizeCostDrivers(rawDrivers) {
  const drivers = array(rawDrivers)
    .map((rawDriver, index) => {
      const driver = object(rawDriver)
      return {
        id: text(driver.id, 'driver-' + (index + 1)),
        name: text(driver.name, text(driver.label, text(driver.id, '成本项'))),
        impact: text(driver.impact),
        amountCny: optionalNumber(driver.amountCny) !== null ? round(number(driver.amountCny)) : null,
        note: text(driver.note),
      }
    })
    .filter((driver) => driver.name !== '')
  return drivers
}

/**
 * 敏感性：契约 §6 是扁平行 { id, label, deltaPct, totalCny }；
 * 也兼容矩阵式 { factor, label, options: [{ label, totalCny }] } 的旧写法。
 * 两种都收敛成 { rows, matrix }，报价页优先画矩阵、没有矩阵时画百分比行。
 */
function normalizeSensitivity(rawSensitivity) {
  const rows = []
  const matrix = []
  for (const rawItem of array(rawSensitivity)) {
    const item = object(rawItem)
    const options = array(item.options)
      .map((rawOption) => {
        const option = object(rawOption)
        return { label: text(option.label, '方案'), totalCny: round(number(option.totalCny)) }
      })
      .filter((option) => option.label !== '')
    if (options.length > 0) {
      matrix.push({
        factor: text(item.factor, text(item.id, 'factor')),
        label: text(item.label, text(item.factor, '敏感性')),
        options,
      })
      continue
    }
    const label = text(item.label, text(item.factor, text(item.id, '敏感性')))
    if (!label) continue
    const deltaPct = optionalNumber(item.deltaPct)
    rows.push({
      id: text(item.id, 'sensitivity-' + (rows.length + 1)),
      label,
      deltaPct: deltaPct === null ? null : round(deltaPct, 1),
      totalCny: optionalNumber(item.totalCny) !== null ? round(number(item.totalCny)) : null,
      note: text(item.note),
    })
  }
  return { rows, matrix }
}

function normalizeCost(rawCost) {
  const cost = object(rawCost)
  const lines = array(cost.lines)
    .map((rawLine, index) => {
      const line = object(rawLine)
      const qty = number(line.qty, 1)
      const unitPriceCny = round(number(line.unitPriceCny))
      const amountCny = optionalNumber(line.amountCny) !== null
        ? round(number(line.amountCny))
        : round(qty * unitPriceCny)
      return {
        no: number(line.no, index + 1),
        id: text(line.id, 'line-' + (index + 1)),
        group: text(line.group, 'other'),
        item: text(line.item, text(line.name, '明细 ' + (index + 1))),
        spec: text(line.spec),
        qty,
        unit: text(line.unit, '项'),
        unitPriceCny,
        amountCny,
        note: text(line.note),
      }
    })
    .filter((line) => line.item !== '')
  const totalCny = round(number(cost.totalCny, lines.reduce((sum, line) => sum + line.amountCny, 0)))
  let groups = array(cost.groups)
    .map((rawGroup) => {
      const group = object(rawGroup)
      return {
        id: text(group.id, 'other'),
        name: text(group.name, text(group.id, '其他')),
        amountCny: round(number(group.amountCny)),
        sharePct: number(group.pct, number(group.sharePct)),
      }
    })
    .filter((group) => group.amountCny !== 0 || group.sharePct !== 0)
  if (groups.length === 0 && lines.length > 0) {
    // 宿主没给分组时按明细的 group 字段聚合，仍能画占比条。
    const buckets = new Map()
    for (const line of lines) {
      const current = buckets.get(line.group) || { id: line.group, name: line.group, amountCny: 0, sharePct: 0 }
      current.amountCny = round(current.amountCny + line.amountCny)
      buckets.set(line.group, current)
    }
    groups = Array.from(buckets.values())
  }
  // sharePct 可能是 0–100 的百分数，也可能是 0–1 的比例；统一成百分数。
  const shareSum = groups.reduce((sum, group) => sum + group.sharePct, 0)
  const fractional = shareSum > 0 && shareSum <= 1.5 && groups.every((group) => group.sharePct <= 1.0001)
  for (const group of groups) {
    if (fractional) group.sharePct = round(group.sharePct * 100, 1)
    if (group.sharePct === 0 && totalCny > 0) group.sharePct = round((group.amountCny / totalCny) * 100, 1)
  }
  const breakdown = COST_BREAKDOWN_FIELDS
    .map((item) => ({ id: item.id, label: item.label, amountCny: round(number(cost[item.field])) }))
    .filter((item) => item.amountCny > 0)
  const terms = object(cost.terms)
  const rfq = object(cost.rfq)
  const sensitivity = normalizeSensitivity(cost.sensitivity)
  return {
    currency: text(cost.currency, 'CNY'),
    region: text(cost.region),
    regionName: text(cost.regionName),
    lines,
    groups,
    breakdown,
    totalCny,
    exTaxCny: round(number(cost.exTaxCny)),
    perPartCny: round(number(cost.perPartCny)),
    quoteNo: text(cost.quoteNo),
    terms: {
      payment: text(terms.payment),
      leadTimeDays: number(terms.leadTimeDays),
      validityDays: number(terms.validityDays, 30),
      note: text(terms.note),
    },
    estimate: normalizeEstimateRange(cost.estimateRange),
    drivers: normalizeCostDrivers(cost.drivers),
    sensitivity: sensitivity.rows,
    sensitivityMatrix: sensitivity.matrix,
    notes: textList(cost.notes),
    assumptions: textList(cost.assumptions),
    disclaimer: text(cost.disclaimer),
    hasRfq: Object.keys(rfq).length > 0,
    rfqTitle: text(rfq.title),
  }
}

/** 制造摘要：detail=machining 时宿主可选内联，概览与 3D 页用作加工级证据。 */
function normalizeManufacturing(rawManufacturing, sceneDetail) {
  const manufacturing = object(rawManufacturing)
  if (Object.keys(manufacturing).length === 0) return null
  const interference = object(manufacturing.interference)
  const summary = object(interference.summary)
  const timings = object(manufacturing.timings)
  const hasInterference = Object.keys(interference).length > 0
  // 装配报告里 unexpected / expectedContacts 可能是数组，也可能只给计数；两种都收敛成数量。
  const unexpectedList = array(interference.unexpected)
  const expectedList = array(interference.expectedContacts)
  const checkedRaw = optionalNumber(interference.checkedPairs)
  const checkedSummary = optionalNumber(summary.checkedPairs)
  const unexpectedRaw = optionalNumber(interference.unexpectedPairs)
  const unexpectedSummary = optionalNumber(summary.unexpectedPairs)
  const expectedRaw = optionalNumber(interference.expectedContacts)
  const expectedSummary = optionalNumber(summary.expectedContacts)
  const normalized = {
    detail: text(manufacturing.detail, sceneDetail),
    motion: object(manufacturing.motion),
    degraded: manufacturing.degraded === true || interference.degraded === true || array(interference.needsReview).length > 0,
    platesCount: number(manufacturing.platesCount, number(manufacturing.plateCount)),
    holes: number(manufacturing.holes),
    punches: number(manufacturing.punches),
    partsCount: number(manufacturing.partsCount),
    solidCount: number(manufacturing.solidCount),
    interference: hasInterference
      ? {
          checkedPairs: checkedRaw !== null ? checkedRaw : (checkedSummary !== null ? checkedSummary : expectedList.length + unexpectedList.length),
          unexpectedPairs: unexpectedRaw !== null ? unexpectedRaw : (unexpectedSummary !== null ? unexpectedSummary : unexpectedList.length),
          expectedContacts: expectedRaw !== null ? expectedRaw : (expectedSummary !== null ? expectedSummary : expectedList.length),
          summary: text(summary.text, text(interference.text, text(manufacturing.summary))),
        }
      : null,
    timings: Object.keys(timings).length > 0 ? timings : null,
    detailCheck: Object.keys(object(manufacturing.detailCheck)).length > 0 ? object(manufacturing.detailCheck) : null,
    detailFeatureSummary: Object.keys(object(manufacturing.detailFeatureSummary)).length > 0 ? object(manufacturing.detailFeatureSummary) : null,
  }
  const hasData = normalized.platesCount > 0 || normalized.holes > 0 || normalized.punches > 0
    || normalized.partsCount > 0 || normalized.solidCount > 0 || normalized.interference !== null
    || normalized.detailCheck !== null || normalized.detailFeatureSummary !== null
  return hasData ? normalized : null
}

function normalizeSummary(rawSummary, scene) {
  const summary = object(rawSummary)
  const design = scene.design
  const cost = scene.cost
  const dieTypeText = text(summary.dieType, design.dieType.name)
  const dieBaseText = text(summary.dieBase, (design.dieBase.seriesName + (design.dieBase.code ? ' ' + design.dieBase.code : '')).trim())
  const stations = number(summary.stations)
    || design.dieType.stationCount
    || design.processPlan.stationCount
  return {
    partName: text(summary.partName, text(design.part.name, scene.name)),
    material: text(summary.material, text(scene.product.material, design.part.materialName)),
    thicknessMm: number(summary.thicknessMm, scene.product.thicknessMm),
    dieType: dieTypeText,
    dieBase: dieBaseText,
    stations: stations > 0 ? stations : 0,
    pressTonnageT: number(summary.pressTonnageT, design.press.tonnageT || design.force.pressTonnageT),
    leadTimeDays: number(summary.leadTimeDays, cost.terms.leadTimeDays),
    totalCny: round(number(summary.totalCny, cost.totalCny)),
    currency: text(summary.currency, cost.currency || 'CNY'),
    headline: text(summary.headline, design.summary.oneLiner),
  }
}

function normalizeArtifacts(rawArtifacts) {
  return array(rawArtifacts)
    .map((rawArtifact, index) => {
      const artifact = object(rawArtifact)
      return {
        id: text(artifact.id, 'artifact-' + (index + 1)),
        label: text(artifact.label, '交付文件'),
        path: text(artifact.path),
        format: text(artifact.format),
      }
    })
    .filter((artifact) => artifact.path !== '')
}

/**
 * 解析 .hmold 文本（或已解析对象）→ 预览场景。
 * 失败抛 HardwareSceneError：code 为 empty / not-json / not-object / schema。
 */
/**
 * 3D 零件里的异形冲头：宿主零件 id/name 与设计冲头 id 不完全一致（如 punch-O1 对 P4），
 * 用 design.punches 的 profile kind 与「异形」命名交叉标注，列表与统计不把异形冲头当普通小件。
 */
function markProfilePunches(scene) {
  const profilePunches = scene.design.punches.filter((punch) => punch.kind === 'profile')
  for (const part of scene.parts) {
    if (part.category !== 'punch') {
      part.profilePunch = false
      continue
    }
    const matched = profilePunches.some((punch) => (punch.id && part.id === punch.id)
      || (punch.id && part.id.endsWith('-' + punch.id))
      || (punch.name && part.name === punch.name)
      || (punch.name && part.name.includes(punch.name.replace(/^异形冲头\s*/, ''))))
    part.profilePunch = matched || /异形/.test(part.name)
  }
}

export function decodeScene(input) {
  if (input === null || input === undefined) {
    throw new HardwareSceneError('方案文件内容为空', '请确认五金模具方案文件已生成并被正确打开。', 'empty')
  }
  let data = input
  if (typeof input === 'string') {
    const source = input.trim()
    if (!source) throw new HardwareSceneError('方案文件内容为空', '请重新生成五金模具方案后再打开。', 'empty')
    try {
      data = JSON.parse(source)
    } catch {
      throw new HardwareSceneError(
        '方案文件内容格式不正确',
        '文件可能不完整或已损坏，请重新生成五金模具方案后再打开。',
        'not-json',
      )
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HardwareSceneError('方案文件结构不完整', '请重新生成五金模具方案后再打开。', 'not-object')
  }
  if (data.schema !== SCENE_SCHEMA) {
    throw new HardwareSceneError(
      '不是有效的五金模具方案文件',
      '方案文件版本不兼容，请重新生成五金模具方案后再打开。',
      'schema',
    )
  }
  const rawDetail = text(data.detail)
  const manufacturing = normalizeManufacturing(data.manufacturing, rawDetail)
  const detail = rawDetail === 'machining' || rawDetail === 'schematic'
    ? rawDetail
    : (manufacturing && manufacturing.detail === 'machining' ? 'machining' : 'schematic')
  const scene = {
    schema: SCENE_SCHEMA,
    version: text(data.version, '1.0.0'),
    id: text(data.id),
    detail,
    detailLabel: DETAIL_LABELS[detail] || DETAIL_LABELS.schematic,
    name: text(data.name, text(object(data.summary).partName, '五金模具方案') + ' 五金模具方案'),
    generatedAt: text(data.generatedAt),
    animation: object(data.animation),
    design: normalizeDesign(data.design),
    drawings: normalizeDrawings(data.drawings),
    parts: array(data.parts).map(normalizePart),
    cost: normalizeCost(data.cost),
    processFit: normalizeProcessFit(data.processFit),
    risks: normalizeRisks(data.risks),
    assumptions: textList(data.assumptions),
    boundaries: textList(data.boundaries),
    warnings: textList(data.warnings),
    artifacts: normalizeArtifacts(data.artifacts),
    manufacturing,
  }
  scene.product = normalizeProduct(data.product, scene.design)
  scene.bom = normalizeBom(data.bom, scene.design)
  markProfilePunches(scene)
  // 宿主 process-fit 尚未写 evidence.openingCount 时用 product 开口数兜底，保证判定卡证据可读。
  if (scene.processFit && scene.processFit.evidence.openingCount === null && scene.product.openingStats.total > 0) {
    scene.processFit.evidence.openingCount = scene.product.openingStats.total
  }
  scene.process = normalizeProcess(data.process, scene.design)
  // 宿主没有内联制造工艺路线时，工艺页展示设计方案工序并明确标注来源，不伪造工时。
  scene.processFromPlan = array(data.process).length === 0 && scene.design.processPlan.operations.length > 0
  scene.summary = normalizeSummary(data.summary, scene)
  scene.stats = sceneStats(scene)
  return scene
}

/** 概览卡与页签角标使用的派生统计；全部由解码后的数组直接算出，不写假数据。 */
export function sceneStats(scene) {
  const high = scene.risks.filter((risk) => risk.severity === 'high').length
  const medium = scene.risks.filter((risk) => risk.severity === 'medium').length
  const low = scene.risks.filter((risk) => risk.severity === 'low').length
  const renderableParts = scene.parts.filter((part) => part.positions && part.indices)
  const bomByGroup = BOM_GROUP_ORDER.map((group) => {
    const rows = scene.bom.filter((row) => row.group === group)
    return {
      id: group,
      label: BOM_GROUP_LABELS[group],
      count: rows.length,
      qty: rows.reduce((sum, row) => sum + row.qty, 0),
      amountCny: round(rows.reduce((sum, row) => sum + row.amountCny, 0)),
    }
  }).filter((bucket) => bucket.count > 0)
  return {
    riskCount: scene.risks.length,
    riskHigh: high,
    riskMedium: medium,
    riskLow: low,
    renderableParts: renderableParts.length,
    meshErrors: scene.parts.length - renderableParts.length,
    triangleCount: renderableParts.reduce((sum, part) => sum + part.triangleCount, 0),
    bomCount: scene.bom.length,
    bomByGroup,
    bomAmountCny: round(scene.bom.reduce((sum, row) => sum + row.amountCny, 0)),
    processCount: scene.process.length,
    totalHours: round(scene.process.reduce((sum, row) => sum + row.hours, 0), 1),
    processAmountCny: round(scene.process.reduce((sum, row) => sum + row.amountCny, 0)),
    stageCount: new Set(scene.process.map((row) => row.stage)).size,
    drawingCount: scene.drawings.length,
    partsCount: scene.parts.length,
    openingCount: scene.product.openingStats.total,
    openingCircleCount: scene.product.openingStats.circle,
    openingProfileCount: scene.product.openingStats.profile,
    openingPerimeterMm: scene.product.openingPerimeterMm,
    flatPatternLengthMm: scene.product.flatPattern.lengthMm,
    flatPatternWidthMm: scene.product.flatPattern.widthMm,
    flatPatternMode: scene.product.flatPattern.mode,
    bendCount: scene.product.bendCount,
    profilePunchCount: scene.design.punches.filter((punch) => punch.kind === 'profile').length,
    bomProfilePunchCount: scene.bom.filter((row) => row.profile).length,
    partProfilePunchCount: scene.parts.filter((part) => part.profilePunch).length,
    detail: scene.detail,
    processFitVerdict: scene.processFit ? scene.processFit.verdict : '',
    manufacturing: Boolean(scene.manufacturing),
    stations: scene.summary ? scene.summary.stations : 0,
    bounds: boundsFromParts(renderableParts),
  }
}

/** 从零件毫米坐标算包围盒；没有可渲染零件时返回 null。 */
/**
 * 轻量装配校验：只检查可解释的几何关系，不替代模具厂审图。
 * 返回 { summary: { pass, warn, fail }, checks: [{id,label,status,detail}] }。
 */
export function alignmentOf(parts) {
  const list = Array.isArray(parts) ? parts.filter((part) => part && part.positions) : []
  const boundsOf = (part) => {
    const a = part.positions
    let min = [Infinity, Infinity, Infinity]
    let max = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < a.length; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        if (a[i + k] < min[k]) min[k] = a[i + k]
        if (a[i + k] > max[k]) max[k] = a[i + k]
      }
    }
    return { min, max, center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] }
  }
  const checks = []
  const push = (id, label, ok, detail) => checks.push({ id, label, status: ok ? 'pass' : 'warn', detail })
  const entries = list.map((part) => ({ part, bounds: boundsOf(part) }))
  // 板叠包含模板 + 凹模镶块/压边圈这类与模板同宽的工作板；冲头/产品等不计
  const plates = entries.filter((entry) => (entry.part.category === 'plate' || entry.part.category === 'die')
    && entry.bounds.size[0] > 50 && entry.bounds.size[1] > 50)
  if (plates.length) {
    const off = Math.max(...plates.map((entry) => Math.max(Math.abs(entry.bounds.center[0]), Math.abs(entry.bounds.center[1]))))
    push('plate-center', '模板中心', off <= 1.0, '模板 ' + plates.length + ' 块，最大中心偏心 ' + off.toFixed(2) + ' mm（要求 ≤1.0）')
    const sorted = plates.slice().sort((a, b) => a.bounds.min[2] - b.bounds.min[2])
    let maxGap = 0
    for (let i = 1; i < sorted.length; i += 1) maxGap = Math.max(maxGap, Math.abs(sorted[i].bounds.min[2] - sorted[i - 1].bounds.max[2]))
    push('plate-stack', '模板叠装', maxGap <= 1.0, '相邻模板最大间隙 ' + maxGap.toFixed(2) + ' mm（要求 ≤1.0）')
  }
  const guides = entries.filter((entry) => entry.part.category === 'guide')
  if (guides.length >= 4) {
    const posts = guides.filter((entry) => /导柱/.test(entry.part.name))
    const bushings = guides.filter((entry) => /导套/.test(entry.part.name))
    const count = Math.min(posts.length, bushings.length)
    let maxOffset = 0
    for (let i = 0; i < count; i += 1) {
      maxOffset = Math.max(maxOffset,
        Math.hypot(posts[i].bounds.center[0] - bushings[i].bounds.center[0], posts[i].bounds.center[1] - bushings[i].bounds.center[1]))
    }
    push('guide-coaxial', '导柱/导套同轴', count > 0 && maxOffset <= 0.5, '配对数 ' + count + '，最大偏心 ' + maxOffset.toFixed(2) + ' mm（要求 ≤0.5）')
  }
  const product = entries.find((entry) => entry.part.role === 'product' || entry.part.category === 'product' || entry.part.role === 'product-ghost')
  const die = entries.find((entry) => entry.part.category === 'die')
  if (product && die) {
    const offset = Math.hypot(product.bounds.center[0] - die.bounds.center[0], product.bounds.center[1] - die.bounds.center[1])
    push('product-cavity', '产品/型腔中心', offset <= 1.0, '产品与凹模中心偏差 ' + offset.toFixed(2) + ' mm（要求 ≤1.0）')
  }
  const fasteners = entries.filter((entry) => entry.part.category === 'fastener')
  if (fasteners.length && plates.length) {
    const outer = plates.reduce((acc, entry) => ({
      minX: Math.min(acc.minX, entry.bounds.min[0]), maxX: Math.max(acc.maxX, entry.bounds.max[0]),
      minY: Math.min(acc.minY, entry.bounds.min[1]), maxY: Math.max(acc.maxY, entry.bounds.max[1]),
    }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity })
    const outside = fasteners.filter((entry) => entry.bounds.center[0] < outer.minX - 1 || entry.bounds.center[0] > outer.maxX + 1
      || entry.bounds.center[1] < outer.minY - 1 || entry.bounds.center[1] > outer.maxY + 1).length
    push('fastener-inside', '紧固件范围', outside === 0, '紧固件 ' + fasteners.length + ' 件，超出板叠外框 ' + outside + ' 件')
  }
  const summary = { pass: checks.filter((item) => item.status === 'pass').length, warn: checks.filter((item) => item.status !== 'pass').length, fail: 0 }
  return { summary, checks }
}

export function boundsFromParts(parts) {
  let minX = Infinity
  let minY = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxZ = -Infinity
  let found = false
  for (const part of parts) {
    const positions = part && part.positions
    if (!positions || positions.length < 3) continue
    for (let index = 0; index + 2 < positions.length; index += 3) {
      found = true
      const x = positions[index]
      const y = positions[index + 1]
      const z = positions[index + 2]
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (z < minZ) minZ = z
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
      if (z > maxZ) maxZ = z
    }
  }
  if (!found) return null
  const size = { x: maxX - minX, y: maxY - minY, z: maxZ - minZ }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: (minZ + maxZ) / 2 },
    size,
    radius: Math.max(1, Math.hypot(size.x, size.y, size.z) / 2),
  }
}

/**
 * 工艺按阶段分组：以路线 seq 为准保持工艺顺序，未知阶段不会被塞到末尾。
 * 返回 [{ stage, rows, hours, amountCny }]。
 */
export function groupProcessByStage(route) {
  const buckets = new Map()
  let order = 0
  for (const row of array(route)) {
    const stage = text(row.stage, '加工')
    const bucket = buckets.get(stage) || { stage, rows: [], hours: 0, amountCny: 0, firstSeq: number(row.seq, order + 1) }
    bucket.rows.push(row)
    bucket.hours += number(row.hours)
    bucket.amountCny += number(row.amountCny)
    bucket.firstSeq = Math.min(bucket.firstSeq, number(row.seq, order + 1))
    buckets.set(stage, bucket)
    order += 1
  }
  const ordered = Array.from(buckets.values())
  ordered.sort((left, right) => {
    if (left.firstSeq !== right.firstSeq) return left.firstSeq - right.firstSeq
    const leftKnown = STAGE_ORDER.indexOf(left.stage)
    const rightKnown = STAGE_ORDER.indexOf(right.stage)
    return (leftKnown === -1 ? STAGE_ORDER.length : leftKnown) - (rightKnown === -1 ? STAGE_ORDER.length : rightKnown)
  })
  return ordered.map((bucket) => ({ stage: bucket.stage, rows: bucket.rows, hours: round(bucket.hours, 1), amountCny: round(bucket.amountCny) }))
}

/** BOM 按三类聚合；返回顺序固定为自制件、冲头、外购件、其他。 */
export function groupBomByGroup(rows) {
  const buckets = new Map()
  for (const row of array(rows)) {
    const group = BOM_GROUP_LABELS[row.group] ? row.group : 'other'
    const bucket = buckets.get(group) || { id: group, label: BOM_GROUP_LABELS[group], rows: [], qty: 0, amountCny: 0 }
    bucket.rows.push(row)
    bucket.qty += number(row.qty)
    bucket.amountCny += number(row.amountCny)
    buckets.set(group, bucket)
  }
  return BOM_GROUP_ORDER.filter((group) => buckets.has(group)).map((group) => {
    const bucket = buckets.get(group)
    // count 供 BOM 分组卡与筛选 chip 显示分组项数，与 sceneStats.bomByGroup 口径一致。
    return { ...bucket, count: bucket.rows.length, amountCny: round(bucket.amountCny) }
  })
}

export function sortParts(parts) {
  return [...array(parts)].sort((left, right) => {
    const leftIndex = PART_ORDER.indexOf(left.category)
    const rightIndex = PART_ORDER.indexOf(right.category)
    const leftRank = leftIndex === -1 ? PART_ORDER.length : leftIndex
    const rightRank = rightIndex === -1 ? PART_ORDER.length : rightIndex
    return leftRank - rightRank
  })
}

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] || text(category, '零件')
}

export function openingShapeLabel(shape) {
  return OPENING_SHAPE_LABELS[shape] || text(shape, '开口')
}

export function punchKindLabel(kind) {
  return PUNCH_KIND_LABELS[kind] || text(kind, '冲头')
}

export function flatPatternModeLabel(mode) {
  return FLAT_PATTERN_MODE_LABELS[mode] || text(mode, '未标注')
}

/** 概览/判定卡共用：开口统计一行文案，例如「共 22 个（圆孔 16 / 异形 6）」。 */
export function openingSummaryText(stats) {
  const value = stats && typeof stats === 'object' ? stats : { total: 0, circle: 0, profile: 0 }
  if (!value.total) return '—'
  return '共 ' + formatNumber(value.total, 0) + ' 个（圆孔 ' + formatNumber(value.circle, 0) + ' / 异形 ' + formatNumber(value.profile, 0) + '）'
}

export function severityLabel(severity) {
  return SEVERITY_LABELS[severity] || '中'
}

export function bomGroupLabel(group) {
  return BOM_GROUP_LABELS[group] || '其他'
}

/** 模具类型 id 或中文名 → 展示文案；已经是中文时原样返回。 */
export function dieTypeLabel(value) {
  const source = typeof value === 'string' ? value : text(object(value).name)
  const labels = { auto: '自动选型', single: '单工序模', compound: '复合模', progressive: '连续模' }
  return labels[source] || text(source, '—')
}

/** 排样方式 id → 中文。 */
export function stripModeLabel(mode) {
  const labels = { none: '无排样', 'single-row': '单排', 'double-row': '双排' }
  return labels[text(mode)] || text(mode, '—')
}

/** 金额 / 尺寸 / 工时统一格式化；非数字统一显示破折号，避免界面出现 NaN。 */
export function formatNumber(value, digits = 0) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return parsed.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function formatMm(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + ' mm'
}

export function formatCny(value, digits = 2) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return '¥ ' + formatNumber(parsed, digits)
}

export function formatPercent(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + '%'
}

export function formatDays(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 0) + ' 天'
}

export function formatHours(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, 1) + ' h'
}

export function formatKn(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 1) + ' kN'
}

export function formatTonnage(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 0) + ' T'
}

export function formatWeightKg(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 1) + ' kg'
}

export function formatWeightG(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 1) + ' g'
}

/** 毫秒耗时：<1 s 用 ms，<60 s 用 s，再长用 min；界面不显示裸毫秒长串。 */
export function formatDurationMs(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) return '—'
  if (parsed < 1000) return formatNumber(parsed, 0) + ' ms'
  if (parsed < 60000) return formatNumber(parsed / 1000, 1) + ' s'
  return formatNumber(parsed / 60000, 1) + ' min'
}

export const CONFIDENCE_LABELS = { high: '高', medium: '中', low: '低' }

/** 置信度既可能是 high/medium/low，也可能是 0–1 或 0–100 的数字。 */
export function confidenceLabel(value) {
  const source = text(value).toLowerCase()
  if (CONFIDENCE_LABELS[source]) return CONFIDENCE_LABELS[source]
  const parsed = Number(value)
  if (Number.isFinite(parsed)) return formatPercent(parsed <= 1 ? parsed * 100 : parsed, 0)
  return ''
}

/** 生成时间显示到分钟；解析失败原样返回，不伪造时间。 */
export function formatDate(value) {
  const source = text(value)
  if (!source) return '—'
  const parsed = new Date(source)
  if (Number.isNaN(parsed.getTime())) return source
  const pad = (item) => String(item).padStart(2, '0')
  return parsed.getFullYear() + '-' + pad(parsed.getMonth() + 1) + '-' + pad(parsed.getDate()) + ' ' + pad(parsed.getHours()) + ':' + pad(parsed.getMinutes())
}

/** 交付文件路径只展示末两级，完整路径放 title 属性。 */
export function shortPath(value, fallback = '—') {
  const source = typeof value === 'string' ? value.replace(/\\/g, '/') : ''
  if (!source) return fallback
  const parts = source.split('/').filter(Boolean)
  return parts.slice(-2).join('/') || source
}
