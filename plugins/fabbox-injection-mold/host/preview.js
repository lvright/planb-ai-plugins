/**
 * .mold 交互方案组装。
 *
 * 宿主只读这个 JSON；客户端据此画 3D 网格、2D SVG、BOM/工艺/报价表。
 * 网格用 int16 量化 + base64 内联，尽量压到 2 MB 以内（宿主预览上限），
 * 超限时按重要性裁剪预览零件/图纸并在 warnings 中说明，不静默丢数据。
 */

export const PREVIEW_SCHEMA = 'fabbox-mold/scene/v1'
export const PREVIEW_VERSION = '1.0.0'
/** 宿主对 .mold 的预览上限是 2 MB；留出 JSON 结构余量。 */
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

function partsWithMeshes(parts) {
  const out = []
  const warnings = []
  for (const part of Array.isArray(parts) ? parts : []) {
    if (!part || typeof part !== 'object') continue
    let mesh = null
    try {
      mesh = quantizeMesh(part.mesh)
    } catch (error) {
      warnings.push('零件 ' + String(part.id || part.name) + ' 的网格无法量化，已从 3D 预览中跳过')
    }
    if (!mesh) continue
    out.push({
      id: String(part.id || ''),
      name: String(part.name || part.id || '零件'),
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
    cavity: design.cavity || null,
    moldBase: design.moldBase || null,
    inserts: Array.isArray(design.inserts) ? design.inserts : [],
    gating: design.gating || null,
    cooling: design.cooling || null,
    ejection: design.ejection || null,
    sliders: Array.isArray(design.sliders) ? design.sliders : [],
    venting: design.venting || null,
    standardParts: Array.isArray(design.standardParts) ? design.standardParts : [],
    machine: design.machine || null,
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
    perCavityCny: cost.perCavityCny,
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

function drawingsSlice(drawings) {
  const out = []
  for (const sheet of Array.isArray(drawings) ? drawings : []) {
    if (!sheet || typeof sheet.svg !== 'string' || sheet.svg.trim() === '') continue
    out.push({
      id: String(sheet.id || sheet.fileBase || ''),
      title: String(sheet.title || sheet.id || '图纸'),
      sheetSize: String(sheet.sheetSize || 'A3'),
      widthMm: Number(sheet.widthMm) || 420,
      heightMm: Number(sheet.heightMm) || 297,
      svg: sheet.svg,
    })
  }
  return out
}

function summaryOf({ analysis, design, process, cost }) {
  const product = (analysis && analysis.product) || {}
  const base = (design && design.moldBase) || {}
  const cavity = (design && design.cavity) || {}
  const gating = (design && design.gating) || {}
  const moldBaseLabel = [base.brand, base.code].filter(Boolean).join(' ') || '待选模架'
  const material = design && design.product ? design.product.materialName : (product.materialHint || '')
  return {
    productName: (analysis && analysis.source && analysis.source.name) || '产品',
    material: material || '未指定',
    cavityCount: Number(cavity.count) || 0,
    moldBase: moldBaseLabel,
    gateType: gating.type || '',
    leadTimeDays: Number(process && process.leadTimeDays) || 0,
    totalCny: Number(cost && cost.totalCny) || 0,
    currency: (cost && cost.currency) || 'CNY',
    headline: (design && design.summary && design.summary.oneLiner) || (analysis && analysis.source && analysis.source.name) || '',
  }
}

function textOr(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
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
    'partsCount', 'solidCount', 'holes', 'pockets', 'counterbores', 'coolingBores', 'gates',
    'interferencePairs', 'unexpectedInterference', 'expectedContacts', 'summary', 'timings',
    'interference', 'machiningPlan',
  ]) {
    if (raw[key] !== undefined && raw[key] !== null) out[key] = raw[key]
  }
  out.detail = textOr(raw.detail, detail === 'machining' ? 'machining' : 'schematic')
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
 * 组装 .mold 预览对象。优先保留完整数据；超过宿主 2 MB 预览上限时按
 * 「非关键小件 → 图纸 → 产品网格」顺序裁剪，并在 warnings 里写明。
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
  const base = {
    schema: PREVIEW_SCHEMA,
    version: PREVIEW_VERSION,
    id: String(input.id || ''),
    detail,
    manufacturing: manufacturingSlice(input.manufacturing, detail),
    processFit: input.processFit && typeof input.processFit === 'object' && !Array.isArray(input.processFit)
      ? input.processFit
      : null,
    name: String(input.name || '模具方案'),
    generatedAt: new Date().toISOString(),
    summary: summaryOf(input),
    product: {
      bboxMm: [
        Number(input.analysis && input.analysis.product && input.analysis.product.bboxMm && input.analysis.product.bboxMm.x) || 0,
        Number(input.analysis && input.analysis.product && input.analysis.product.bboxMm && input.analysis.product.bboxMm.y) || 0,
        Number(input.analysis && input.analysis.product && input.analysis.product.bboxMm && input.analysis.product.bboxMm.z) || 0,
      ],
      volumeCm3: Number(input.analysis && input.analysis.product && input.analysis.product.volumeMm3) / 1000 || 0,
      weightG: Number(input.analysis && input.analysis.product && input.analysis.product.weightG) || 0,
      projectedAreaCm2: Number(input.analysis && input.analysis.product && input.analysis.product.projectedAreaMm2) / 100 || 0,
      wallThicknessMm: Number(input.analysis && input.analysis.product && input.analysis.product.wallThicknessMm && input.analysis.product.wallThicknessMm.mean) || 0,
      draftMinDeg: Number(input.analysis && input.analysis.product && input.analysis.product.draftDeg && input.analysis.product.draftDeg.min) || 0,
      material: (design.product && design.product.materialId) || (input.analysis && input.analysis.product && input.analysis.product.materialHint) || '',
    },
    design,
    parts,
    drawings,
    bom: Array.isArray(design.standardParts) ? design.standardParts : [],
    process: Array.isArray(input.process && input.process.route) ? input.process.route : [],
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

  // 1) 先丢 3D 预览里的小件（螺钉/销/水路），板件、镶件与产品保留
  const dropCategories = new Set(['screw', 'pin', 'cooling'])
  const keepParts = preview.parts.filter((part) => !dropCategories.has(part.category))
  if (keepParts.length > 0 && keepParts.length < preview.parts.length) {
    warnings.push('预览体积超过 2 MB：已从 3D 预览中省略螺钉/销/水路小件，完整几何以 STEP 为准')
    preview = { ...preview, parts: keepParts }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  // 2) 图纸只保留总装图
  if (bytes > MAX_PREVIEW_BYTES && preview.drawings.length > 1) {
    warnings.push('预览体积超过 2 MB：2D 预览只内嵌总装图，其余图纸以 drawings/ 下的 DXF/SVG 文件为准')
    preview = { ...preview, drawings: preview.drawings.slice(0, 1) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  // 3) 丢掉产品网格（产品本身不是模具零件，3D 里只剩模架/镶件）
  if (bytes > MAX_PREVIEW_BYTES) {
    const withoutProduct = preview.parts.filter((part) => part.category !== 'product')
    if (withoutProduct.length !== preview.parts.length) {
      warnings.push('预览体积超过 2 MB：3D 预览不内嵌产品网格，产品几何见 3D/STEP')
      preview = { ...preview, parts: withoutProduct }
      bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
    }
  }

  // 4) 表格是主信息，最后才裁工艺明细
  if (bytes > MAX_PREVIEW_BYTES && preview.process.length > 30) {
    warnings.push('预览体积超过 2 MB：工艺表只内嵌前 30 道工序，完整工艺见 process.csv')
    preview = { ...preview, process: preview.process.slice(0, 30) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  return { preview, bytes, warnings }
}
