/**
 * .hmold 交互方案组装。
 *
 * 宿主只读这个 JSON；客户端据此画 3D 网格、2D SVG、BOM/工艺/报价表。
 * 网格用 int16 量化 + base64 内联，尽量压到 2 MB 以内（宿主预览上限），
 * 超限时按重要性裁剪预览零件/图纸并在 warnings 中说明，不静默丢数据。
 */

export const PREVIEW_SCHEMA = 'planb-hardware-mold/scene/v1'
export const PREVIEW_VERSION = '1.0.0'
/** 宿主对 .hmold 的预览上限是 2 MB；留出 JSON 结构余量。 */
export const MAX_PREVIEW_BYTES = 1900 * 1024

const DEFAULT_SCALE = 50
const INT16_MAX = 32767

function encodeBase64(view) {
  return Buffer.from(view.buffer, view.byteOffset, view.byteLength).toString('base64')
}

/**
 * 明文网格 → int16/uint16(或 uint32) 量化网格。
 * 坐标按 scale 取整并 clamp；scale 会随模型尺寸收缩，避免大模架溢出 int16。
 */
export function quantizeMesh(raw) {
  const vertices = raw && Array.isArray(raw.vertices) ? raw.vertices : []
  const indices = raw && Array.isArray(raw.indices) ? raw.indices : []
  if (vertices.length === 0 || indices.length === 0) return null
  let maxAbs = 0
  for (const vertex of vertices) {
    if (!Array.isArray(vertex)) continue
    for (const value of vertex) {
      const number = Math.abs(Number(value))
      if (Number.isFinite(number) && number > maxAbs) maxAbs = number
    }
  }
  const scale = maxAbs > 0.5 ? Math.min(DEFAULT_SCALE, INT16_MAX / maxAbs) : DEFAULT_SCALE
  const positions = new Int16Array(vertices.length * 3)
  for (let index = 0; index < vertices.length; index += 1) {
    const vertex = vertices[index] || [0, 0, 0]
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(vertex[axis])
      positions[index * 3 + axis] = Math.max(-INT16_MAX, Math.min(INT16_MAX, Math.round((Number.isFinite(value) ? value : 0) * scale)))
    }
  }
  const vertexCount = vertices.length
  const wide = vertexCount > 65535
  const indexArray = wide ? new Uint32Array(indices.length) : new Uint16Array(indices.length)
  for (let index = 0; index < indices.length; index += 1) indexArray[index] = Number(indices[index]) || 0
  return {
    scale: Number(scale.toFixed(4)),
    wide,
    vertexCount,
    positions: encodeBase64(positions),
    indexCount: indices.length,
    indices: encodeBase64(indexArray),
  }
}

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

/** 角色优先取上游显式 role，否则按 id/name 关键词推断；只接受稳定的 kebab-case 角色名。 */
function inferPartRole(part) {
  const explicit = String(part && part.role || '').trim().toLowerCase()
  if (/^[a-z][a-z0-9-]{1,31}$/.test(explicit)) return explicit
  const haystack = (String(part && part.id || '') + ' ' + String(part && part.name || '')).toLowerCase()
  for (const [role, keywords] of ROLE_PATTERNS) {
    for (const keyword of keywords) {
      if (haystack.includes(keyword)) return role
    }
  }
  return CATEGORY_ROLE[String(part && part.category || 'other')] || 'other'
}

/** 开合模动画元数据：客户端据此做 合模→保压→开模 循环；数值只是节奏，不参与几何计算。 */
function normalizeAnimation(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const positive = (value, fallback, min, max) => {
    const number = Number(value)
    if (!Number.isFinite(number)) return fallback
    return Math.max(min, Math.min(max, number))
  }
  return {
    mode: source.mode === 'open-close' ? 'open-close' : 'open-close',
    loop: source.loop !== false,
    closeMs: positive(source.closeMs, 1500, 400, 6000),
    holdMs: positive(source.holdMs, 700, 0, 4000),
    openMs: positive(source.openMs, 1500, 400, 6000),
    restMs: positive(source.restMs, 400, 0, 4000),
    minExplode: positive(source.minExplode, 0, 0, 1),
    maxExplode: positive(source.maxExplode, 1, 0, 1),
    note: String(source.note || '按装配报告预览上模与卸料、压边机构的轴向行程，未计算材料变形或顶出。'),
  }
}

function partsWithMeshes(parts) {
  const out = []
  const warnings = []
  for (const part of Array.isArray(parts) ? parts : []) {
    if (!part || typeof part !== 'object') continue
    let mesh = null
    try {
      mesh = quantizeMesh(part.mesh)
    } catch {
      warnings.push('零件 ' + String(part.id || part.name) + ' 的网格无法量化，已从 3D 预览中跳过')
    }
    if (!mesh) continue
    out.push({
      id: String(part.id || ''),
      name: String(part.name || part.id || '零件'),
      role: inferPartRole(part),
      motionGroup: ['fixed', 'upper', 'stripper', 'spring'].includes(String(part.motionGroup))
        ? String(part.motionGroup)
        : '',
      category: String(part.category || 'other'),
      color: /^#[0-9a-fA-F]{6}$/.test(String(part.color || '')) ? part.color : '#7f8c9b',
      visible: part.visible !== false,
      opacity: Number.isFinite(Number(part.opacity)) ? Math.max(0.05, Math.min(1, Number(part.opacity))) : 1,
      explode: {
        xMm: Number((part.explode && part.explode.xMm) || 0),
        yMm: Number((part.explode && part.explode.yMm) || 0),
        zMm: Number((part.explode && part.explode.zMm) || 0),
      },
      mesh,
    })
  }
  return { parts: out, warnings }
}

function designSlice(design) {
  if (!design || typeof design !== 'object') return {}
  return {
    part: design.part || null,
    dieType: design.dieType || null,
    processPlan: design.processPlan || null,
    strip: design.strip || null,
    clearance: design.clearance || null,
    force: design.force || null,
    dieBase: design.dieBase || null,
    plates: Array.isArray(design.plates) ? design.plates : [],
    punches: Array.isArray(design.punches) ? design.punches : [],
    bends: Array.isArray(design.bends) ? design.bends : [],
    standardParts: Array.isArray(design.standardParts) ? design.standardParts : [],
    press: design.press || null,
    keySpecs: Array.isArray(design.keySpecs)
      ? design.keySpecs
      : (design.summary && Array.isArray(design.summary.keySpecs) ? design.summary.keySpecs : []),
    summary: design.summary || null,
    assumptions: Array.isArray(design.assumptions) ? design.assumptions : [],
    warnings: Array.isArray(design.warnings) ? design.warnings : [],
  }
}

/** 只保留预览需要的报价字段；规则估算区间/驱动/假设来自报价模块，旧方案没有时置空。 */
function costSlice(cost) {
  if (!cost || typeof cost !== 'object') return null
  const rfq = cost.rfq && typeof cost.rfq === 'object' ? cost.rfq : null
  return {
    currency: cost.currency || 'CNY',
    region: cost.region || '',
    regionName: cost.regionName || '',
    lines: Array.isArray(cost.lines) ? cost.lines : [],
    groups: Array.isArray(cost.groups) ? cost.groups : [],
    directCostCny: cost.directCostCny,
    managementCny: cost.managementCny,
    riskReserveCny: cost.riskReserveCny,
    profitCny: cost.profitCny,
    taxCny: cost.taxCny,
    totalCny: cost.totalCny,
    exTaxCny: cost.exTaxCny,
    perPartCny: cost.perPartCny,
    quantity: cost.quantity,
    sensitivity: Array.isArray(cost.sensitivity) ? cost.sensitivity : [],
    terms: cost.terms || null,
    quoteNo: cost.quoteNo || '',
    notes: Array.isArray(cost.notes) ? cost.notes : [],
    estimateRange: cost.estimateRange && typeof cost.estimateRange === 'object' ? cost.estimateRange : null,
    drivers: Array.isArray(cost.drivers) ? cost.drivers : [],
    assumptions: Array.isArray(cost.assumptions) ? cost.assumptions : [],
    rfq: rfq ? { schema: rfq.schema || '', title: rfq.title || '', markdown: typeof rfq.markdown === 'string' ? rfq.markdown : '' } : null,
  }
}

// 只移除路径指令两侧的空格，保留独立面法线、全部坐标和原始图纸文件。
export function compactDrawing(svg) {
  return String(svg || '').replace(/ d="([^"]*)"/g, (attr, path) =>
    ' d="' + path.replace(/\s*([MLHVZ])\s*/g, '$1') + '"')
}

function drawingsSlice(drawings) {
  const out = []
  for (const sheet of Array.isArray(drawings) ? drawings : []) {
    if (!sheet || typeof sheet.svg !== 'string' || sheet.svg.trim() === '') continue
    out.push({
      id: String(sheet.id || sheet.fileBase || ''),
      title: String(sheet.title || sheet.id || '图纸'),
      sheetSize: String(sheet.sheetSize || 'A2'),
      widthMm: Number(sheet.widthMm) || 594,
      heightMm: Number(sheet.heightMm) || 420,
      svg: compactDrawing(sheet.svg),
    })
  }
  return out
}

/** 板件/冲头没有显式 spec 时用尺寸合成规格文本，避免预览 BOM 规格列全是“—”。 */
function synthesizedSpec(key, item) {
  const pick = (value) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0)
  if (key === 'plates') {
    const w = pick(item.wMm)
    const l = pick(item.lMm)
    const t = pick(item.thicknessMm)
    if (w > 0 && l > 0 && t > 0) return w + '×' + l + '×' + t
    if (t > 0) return '厚 ' + t + ' mm'
    return ''
  }
  if (key === 'punches') {
    const diameter = pick(item.diameterMm)
    const length = pick(item.lengthMm)
    if (diameter > 0 && length > 0) return 'Φ' + diameter + '×' + length
    if (diameter > 0) return 'Φ' + diameter
  }
  return ''
}

const BOM_GROUPS = [
  { key: 'plates', group: 'plate', groupName: '自制件' },
  { key: 'punches', group: 'punch', groupName: '冲头/冲裁件' },
  { key: 'standardParts', group: 'standard', groupName: '外购标准件' },
]

/** BOM 行由设计对象的三类零件合成：自制件、冲头/凹模、外购标准件。 */
function bomRows(design) {
  const out = []
  const seen = new Set()
  for (const spec of BOM_GROUPS) {
    for (const item of Array.isArray(design && design[spec.key]) ? design[spec.key] : []) {
      if (!item || typeof item !== 'object') continue
      const id = String(item.id || '')
      const key = spec.group + '|' + id + '|' + String(item.name || '')
      if (!id || seen.has(key)) continue
      seen.add(key)
      const quantity = Number(item.quantity) || 1
      const unitPrice = Number(item.unitPriceCny) || 0
      out.push({
        id,
        group: spec.group,
        groupName: spec.groupName,
        category: String(item.category || spec.group),
        name: String(item.name || id),
        spec: String(item.spec || synthesizedSpec(spec.key, item)),
        standard: String(item.standard || ''),
        material: String(item.materialName || item.material || ''),
        quantity,
        unit: String(item.unit || '件'),
        unitPriceCny: unitPrice,
        priceCny: Number(item.priceCny) || quantity * unitPrice,
        note: String(item.note || ''),
      })
    }
  }
  return out
}

function summaryOf({ analysis, design, process, cost }) {
  const product = (analysis && analysis.product) || {}
  const part = (design && design.part) || {}
  const dieType = (design && design.dieType) || {}
  const base = (design && design.dieBase) || {}
  const press = (design && design.press) || {}
  const dieBaseLabel = [base.brand, base.code].filter(Boolean).join(' ') || '待选模架'
  return {
    partName: part.name || (analysis && analysis.source && analysis.source.name) || '板件',
    material: part.materialName || part.materialId || product.materialHint || '未指定',
    thicknessMm: Number(part.thicknessMm) || Number(product.thicknessMm) || 0,
    dieType: dieType.name || '待定',
    dieBase: dieBaseLabel,
    stations: Number(dieType.stationCount) || 0,
    pressTonnageT: Number(press.tonnageT) || 0,
    leadTimeDays: Number(process && process.leadTimeDays) || 0,
    totalCny: Number(cost && cost.totalCny) || 0,
    currency: (cost && cost.currency) || 'CNY',
    headline: (design && design.summary && design.summary.oneLiner) || (analysis && analysis.source && analysis.source.name) || '',
  }
}

/**
 * 制造摘要：保留扁平计数与干涉明细（interference 逐对数组、timings 耗时），
 * 若上游把完整 assembly / drawings 报告塞进来，只取干涉、耗时与图纸总量，避免预览超 2 MB。
 */
function manufacturingSlice(manufacturing, detail) {
  if (!manufacturing || typeof manufacturing !== 'object' || Array.isArray(manufacturing)) return null
  const raw = manufacturing
  const assembly = raw.assembly && typeof raw.assembly === 'object' ? raw.assembly : {}
  const out = {}
  for (const key of [
    'partsCount', 'solidCount', 'plateCount', 'holes', 'punches',
    'interferencePairs', 'unexpectedInterference', 'expectedContacts', 'summary', 'timings',
    'interference', 'machiningPlan', 'detailCheck', 'detailFeatureSummary', 'motion', 'degraded',
  ]) {
    if (raw[key] !== undefined && raw[key] !== null) out[key] = raw[key]
  }
  out.detail = typeof raw.detail === 'string' && raw.detail.trim() ? raw.detail : (detail === 'machining' ? 'machining' : 'schematic')
  if (!out.interference && assembly.interference && typeof assembly.interference === 'object') {
    out.interference = assembly.interference
  }
  if (!out.timings) {
    const timings = {}
    if (assembly.timings && typeof assembly.timings === 'object') timings.assembly = assembly.timings
    const drawingsReport = raw.drawings && typeof raw.drawings === 'object' ? raw.drawings : null
    if (drawingsReport && drawingsReport.timings && typeof drawingsReport.timings === 'object') timings.drawings = drawingsReport.timings
    if (timings.assembly || timings.drawings) out.timings = timings
  }
  if (raw.drawings && typeof raw.drawings === 'object') {
    const drawingsReport = raw.drawings
    if (drawingsReport.totals && typeof drawingsReport.totals === 'object') out.drawings = { totals: drawingsReport.totals }
  }
  return out
}

/**
 * 组装 .hmold 预览对象。优先保留完整数据；超过宿主 2 MB 预览上限时按
 * 「小件 → 图纸 → 条料网格 → 工艺明细」顺序裁剪，并在 warnings 里写明。
 */
export function buildPreview(input) {
  const warnings = []
  for (const item of input.warnings || []) warnings.push(String(item))
  const { parts, warnings: meshWarnings } = partsWithMeshes(input.parts)
  warnings.push(...meshWarnings)
  const design = designSlice(input.design)
  const cost = costSlice(input.cost)
  const drawings = drawingsSlice(input.drawings)
  const detail = input.detail === 'machining' ? 'machining' : 'schematic'
  const processRows = Array.isArray(input.process && input.process.route) ? input.process.route : []
  const analysisProduct = input.analysis && input.analysis.product && typeof input.analysis.product === 'object'
    ? input.analysis.product
    : {}
  const analysisOpenings = Array.isArray(analysisProduct.openings) ? analysisProduct.openings : []
  const compactOpenings = analysisOpenings.map((opening) => ({
    id: String(opening && opening.id || ''),
    shape: String(opening && opening.shape || opening && opening.kind || 'polygon'),
    name: String(opening && opening.name || '开口'),
    stage: String(opening && opening.stage || 'web'),
    diameterMm: Number(opening && opening.diameterMm) || 0,
    widthMm: Number(opening && opening.widthMm) || 0,
    heightMm: Number(opening && opening.heightMm) || 0,
    areaMm2: Number(opening && opening.areaMm2) || 0,
    perimeterMm: Number(opening && opening.perimeterMm) || 0,
    xMm: Number(opening && opening.xMm) || 0,
    yMm: Number(opening && opening.yMm) || 0,
  }))
  const flatPattern = analysisProduct.flatPattern && typeof analysisProduct.flatPattern === 'object'
    ? {
      source: String(analysisProduct.flatPattern.source || ''),
      mode: String(analysisProduct.flatPattern.mode || 'flat-view'),
      developed: analysisProduct.flatPattern.developed === true,
      lengthMm: Number(analysisProduct.flatPattern.lengthMm) || 0,
      widthMm: Number(analysisProduct.flatPattern.widthMm) || 0,
      thicknessMm: Number(analysisProduct.flatPattern.thicknessMm) || 0,
      measuredThicknessMm: Number(analysisProduct.flatPattern.measuredThicknessMm) || 0,
      webWidthMm: Number(analysisProduct.flatPattern.webWidthMm) || 0,
      flangeBottomMm: Number(analysisProduct.flatPattern.flangeBottomMm) || 0,
      flangeTopMm: Number(analysisProduct.flatPattern.flangeTopMm) || 0,
      bendCount: Number(analysisProduct.flatPattern.bendCount) || 0,
      note: String(analysisProduct.flatPattern.note || ''),
    }
    : null
  const base = {
    schema: PREVIEW_SCHEMA,
    version: PREVIEW_VERSION,
    id: String(input.id || ''),
    detail,
    animation: normalizeAnimation(input.animation),
    manufacturing: manufacturingSlice(input.manufacturing, detail),
    processFit: input.processFit && typeof input.processFit === 'object' && !Array.isArray(input.processFit)
      ? input.processFit
      : null,
    name: String(input.name || '五金模具方案'),
    generatedAt: new Date().toISOString(),
    summary: summaryOf(input),
    product: {
      bboxMm: [
        Number(analysisProduct.bboxMm && analysisProduct.bboxMm.x) || 0,
        Number(analysisProduct.bboxMm && analysisProduct.bboxMm.y) || 0,
        Number(analysisProduct.bboxMm && analysisProduct.bboxMm.z) || 0,
      ],
      flatAreaCm2: Number(analysisProduct.flatAreaMm2) / 100 || 0,
      weightG: Number(analysisProduct.weightG) || 0,
      thicknessMm: Number(analysisProduct.thicknessMm) || 0,
      material: (design.part && (design.part.materialId || design.part.materialName)) || '',
      holes: Array.isArray(analysisProduct.holes) ? analysisProduct.holes.length : 0,
      bends: Array.isArray(analysisProduct.bends) ? analysisProduct.bends.length : 0,
      openingCount: analysisOpenings.length,
      openingPerimeterMm: Number(analysisProduct.openingPerimeterMm) || 0,
      openings: compactOpenings,
      flatPattern,
    },
    design,
    parts,
    drawings,
    bom: bomRows(design),
    process: processRows,
    cost,
    risks: Array.isArray(input.risks) ? input.risks : [],
    assumptions: Array.isArray(design.assumptions) ? design.assumptions : [],
    boundaries: Array.isArray(input.boundaries) ? input.boundaries : [],
    warnings,
    artifacts: Array.isArray(input.artifacts) ? input.artifacts : [],
  }

  let preview = base
  let bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  if (bytes <= MAX_PREVIEW_BYTES) return { preview, bytes, warnings }

  const dropCategories = new Set(['fastener', 'spring', 'guide'])
  const keepParts = preview.parts.filter((part) => !dropCategories.has(part.category))
  if (keepParts.length > 0 && keepParts.length < preview.parts.length) {
    warnings.push('预览体积超过 2 MB：已从 3D 预览中省略螺钉/销/弹簧/导向小件，完整几何以 STEP 为准')
    preview = { ...preview, parts: keepParts }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  if (bytes > MAX_PREVIEW_BYTES && preview.drawings.length > 1) {
    warnings.push('预览体积超过 2 MB：二维预览只内嵌总装图，其余图纸以图纸目录下的二维图纸文件为准')
    preview = { ...preview, drawings: preview.drawings.slice(0, 1) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  if (bytes > MAX_PREVIEW_BYTES) {
    const withoutStrip = preview.parts.filter((part) => part.category !== 'strip')
    if (withoutStrip.length !== preview.parts.length) {
      warnings.push('预览体积超过 2 MB：3D 预览不内嵌条料/工件网格，工件轮廓见 2D 排样图')
      preview = { ...preview, parts: withoutStrip }
      bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
    }
  }

  if (bytes > MAX_PREVIEW_BYTES && preview.process.length > 30) {
    warnings.push('预览体积超过 2 MB：工艺表只内嵌前 30 道工序，完整工艺见工艺路线')
    preview = { ...preview, process: preview.process.slice(0, 30) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  return { preview, bytes, warnings }
}
