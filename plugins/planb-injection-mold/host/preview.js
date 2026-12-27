/**
 * .mold 交互方案组装。
 *
 * 宿主只读这个 JSON；客户端据此画 3D 网格、2D SVG、BOM/工艺/报价表。
 * 网格用 int16 量化 + base64 内联，尽量压到 2 MB 以内（宿主预览上限），
 * 超限时按重要性裁剪预览零件/图纸并在 warnings 中说明，不静默丢数据。
 */

import { deflateRawSync } from 'node:zlib'

export const PREVIEW_SCHEMA = 'planb-mold/scene/v1'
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
      warnings.push('零件 ' + String(part.id || part.name) + ' 的三维数据异常，已从三维预览中跳过')
    }
    if (!mesh) continue
    out.push({
      id: String(part.id || ''),
      name: String(part.name || part.id || '零件'),
      category: String(part.category || 'other'),
      role: String(part.role || ''),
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

export function designSlice(design) {
  if (!design || typeof design !== 'object') return {}
  return {
    parting: design.parting || null,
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
export function costSlice(cost) {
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

// 只移除路径指令两侧的空格，保留独立面法线、全部坐标和原始图纸文件。
export function compactDrawing(svg) {
  return String(svg || '').replace(/ d="([^"]*)"/g, (attr, path) =>
    ' d="' + path.replace(/\s*([MLHVZ])\s*/g, '$1') + '"')
}

// 精密图纸保留完整矢量路径，压缩只影响内嵌预览。单张和总量与解码端使用同一上限。
export function packDrawings(sheets) {
  let remaining = 24 * 1024 * 1024
  return sheets.map(sheet => {
    if (!sheet.svg || sheet.svgDeflate) return sheet
    const bytes = Buffer.byteLength(sheet.svg)
    if (bytes > Math.min(remaining, 6 * 1024 * 1024)) return sheet
    remaining -= bytes
    const deflated = deflateRawSync(sheet.svg, { level: 9 }).toString('base64')
    return { ...sheet, svg: '', svgDeflate: deflated, svgBytes: bytes }
  })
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
      svg: compactDrawing(sheet.svg),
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

function finiteOrNull(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

/**
 * CAE 摘要：只下传制造页 CAE 卡与报告必需的字段，限制数组长度，
 * 避免把完整 cae-report（含逐节点/逐单元明细）塞进 2 MB 上限的 .mold。
 */
function caeSlice(cae) {
  if (!cae || typeof cae !== 'object' || Array.isArray(cae)) return null
  const summary = cae.summary && typeof cae.summary === 'object' ? cae.summary : cae
  const calculix = cae.calculix && typeof cae.calculix === 'object' ? cae.calculix : {}
  const openfoam = cae.openfoam && typeof cae.openfoam === 'object' ? cae.openfoam : {}
  const results = calculix.results && typeof calculix.results === 'object' ? calculix.results : {}
  const temperature = summary.temperatureRangeC && typeof summary.temperatureRangeC === 'object'
    ? summary.temperatureRangeC
    : (cae.temperatureRangeC && typeof cae.temperatureRangeC === 'object' ? cae.temperatureRangeC : {})
  const material = cae.material && typeof cae.material === 'object' ? cae.material : {}
  const process = cae.process && typeof cae.process === 'object' ? cae.process : {}
  const files = []
  const fileSource = cae.files
  if (Array.isArray(fileSource)) {
    for (const item of fileSource) {
      if (typeof item === 'string' && item.trim()) files.push(item.trim())
      else if (item && typeof item === 'object' && typeof item.path === 'string' && item.path.trim()) files.push(item.path.trim())
    }
  } else if (fileSource && typeof fileSource === 'object') {
    for (const value of Object.values(fileSource)) {
      if (typeof value === 'string' && value.trim()) files.push(value.trim())
      else if (value && typeof value === 'object' && typeof value.path === 'string' && value.path.trim()) files.push(value.path.trim())
    }
  }
  const warnings = Array.isArray(summary.warnings)
    ? summary.warnings
    : (Array.isArray(cae.warnings) ? cae.warnings : [])
  const limits = Array.isArray(cae.limits) ? cae.limits : []
  const pick = (...values) => {
    for (const value of values) {
      const parsed = finiteOrNull(value)
      if (parsed !== null) return parsed
    }
    return null
  }
  return {
    schema: String(summary.schema || cae.schema || 'planb-mold/cae/v1'),
    status: String(summary.status || cae.status || ''),
    calculixStatus: String(summary.calculixStatus || calculix.status || ''),
    openfoamStatus: String(summary.openfoamStatus || openfoam.status || ''),
    solverFound: summary.solverFound === true || Boolean(calculix.solver && calculix.solver.found === true),
    solverPath: String(summary.solverPath || (calculix.solver && calculix.solver.path) || ''),
    solverVersion: String(summary.solverVersion || (calculix.solver && calculix.solver.version) || ''),
    runExecuted: summary.runExecuted === true || calculix.runExecuted === true,
    durationMs: Math.max(0, pick(summary.durationMs, calculix.run && calculix.run.durationMs) || 0),
    maxDisplacementMm: pick(summary.maxDisplacementMm, results.maxDisplacementMm),
    maxVonMisesMPa: pick(summary.maxVonMisesMPa, results.maxVonMisesMPa),
    nodeCount: Math.round(pick(summary.nodeCount, cae.mesh && cae.mesh.nodeCount) || 0),
    elementCount: Math.round(pick(summary.elementCount, cae.mesh && cae.mesh.elementCount) || 0),
    elementType: String(summary.elementType || (cae.mesh && cae.mesh.elementType) || ''),
    meshSizeMm: pick(summary.meshSizeMm, cae.mesh && cae.mesh.meshSizeMm),
    temperatureRangeC: { min: pick(temperature.min, results.temperatureMinC), max: pick(temperature.max, results.temperatureMaxC) },
    openfoamSolverFound: summary.openfoamSolverFound === true || Boolean(openfoam.solver && openfoam.solver.found === true),
    caseDir: String(summary.caseDir || openfoam.caseDir || ''),
    materialId: String(summary.materialId || material.id || material.materialId || 'ABS'),
    material: {
      materialId: String(material.id || material.materialId || summary.materialId || 'ABS'),
      youngMPa: pick(material.youngMPa),
      poisson: pick(material.poisson),
      alphaPerK: pick(material.alphaPerK),
      densityTPerMm3: pick(material.densityTPerMm3),
    },
    process: {
      meltTempC: pick(process.meltTempC),
      moldTempC: pick(process.moldTempC),
      gradientK: pick(process.gradientK),
      temperatureDropK: pick(process.temperatureDropK),
      injectionTimeS: pick(process.injectionTimeS),
      packingPressureMPa: pick(process.packingPressureMPa),
      coolingTimeS: pick(process.coolingTimeS),
      shotWeightG: pick(process.shotWeightG),
    },
    resultsSource: String((results.source && results.source) || summary.resultsSource || 'none'),
    files: files.slice(0, 24),
    warnings: warnings.slice(0, 8).map((item) => String(item)),
    limits: limits.slice(0, 6).map((item) => String(item)),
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
    'partsCount', 'solidCount', 'holes', 'pockets', 'counterbores', 'coolingBores', 'gates',
    'interferencePairs', 'unexpectedInterference', 'expectedContacts', 'summary', 'timings',
    'interference', 'machiningPlan', 'validation', 'mechanismValidation', 'drawingsMechanism',
    'detailCheck', 'detailFeatureSummary', 'opening', 'degraded',
  ]) {
    if (raw[key] !== undefined && raw[key] !== null) out[key] = raw[key]
  }
  out.detail = textOr(raw.detail, detail === 'machining' ? 'machining' : 'schematic')
  const cae = caeSlice(raw.cae)
  if (cae) out.cae = cae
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
/**
 * 由原始零件网格计算装配对齐摘要：模板中心、导柱导套同轴、镶件与产品中心、
 * 回针与弹簧、顶针分布。只读取网格包围盒，不修改几何。
 */
function rawPartBox(part) {
  const mesh = part && part.mesh && typeof part.mesh === 'object' ? part.mesh : {}
  const vertices = Array.isArray(mesh.vertices) ? mesh.vertices : []
  let xMin = Infinity
  let yMin = Infinity
  let zMin = Infinity
  let xMax = -Infinity
  let yMax = -Infinity
  let zMax = -Infinity
  for (const vertex of vertices) {
    if (!Array.isArray(vertex) || vertex.length < 3) continue
    const x = Number(vertex[0])
    const y = Number(vertex[1])
    const z = Number(vertex[2])
    if (!Number.isFinite(x + y + z)) continue
    if (x < xMin) xMin = x
    if (y < yMin) yMin = y
    if (z < zMin) zMin = z
    if (x > xMax) xMax = x
    if (y > yMax) yMax = y
    if (z > zMax) zMax = z
  }
  if (!Number.isFinite(xMin)) return null
  return {
    cx: (xMin + xMax) / 2,
    cy: (yMin + yMax) / 2,
    cz: (zMin + zMax) / 2,
    xMm: xMax - xMin,
    yMm: yMax - yMin,
    zMm: zMax - zMin,
    minZ: zMin,
    maxZ: zMax,
  }
}

function roleOfRawPart(part) {
  return String((part && part.role) || '')
}

export function alignmentOf(inputParts, design) {
  const entries = []
  for (const part of Array.isArray(inputParts) ? inputParts : []) {
    const box = rawPartBox(part)
    if (!box) continue
    entries.push({ id: String(part.id || ''), name: String(part.name || ''), category: String(part.category || ''), role: roleOfRawPart(part), box })
  }
  const checks = []
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail })
  if (entries.length === 0) return null
  const byRole = (role) => entries.filter((item) => item.role === role)
  const byPrefix = (prefix) => entries.filter((item) => item.id.startsWith(prefix))
  const plates = entries.filter((item) => item.category === 'plate')
  const offCenter = plates.filter((item) => Math.abs(item.box.cx) > 0.6 || Math.abs(item.box.cy) > 0.6)
  add('plate-center', '模板中心', offCenter.length === 0 ? 'pass' : 'warn',
    offCenter.length === 0 ? plates.length + ' 块模板 X/Y 中心偏差 ≤ 0.6 mm'
      : '模板中心偏移：' + offCenter.slice(0, 3).map((item) => item.name + ' (' + item.box.cx.toFixed(2) + ', ' + item.box.cy.toFixed(2) + ')').join('；'))
  const guidePins = byPrefix('guide-pin')
  const guideBushings = byPrefix('guide-bushing')
  let guideWorst = 0
  let guideBad = 0
  for (let index = 0; index < Math.min(guidePins.length, guideBushings.length); index += 1) {
    const dx = Math.abs(guidePins[index].box.cx - guideBushings[index].box.cx)
    const dy = Math.abs(guidePins[index].box.cy - guideBushings[index].box.cy)
    guideWorst = Math.max(guideWorst, dx, dy)
    if (dx > 0.2 || dy > 0.2) guideBad += 1
  }
  add('guide-coaxial', '导柱导套同轴', guideBad === 0 ? 'pass' : 'warn',
    guideBad === 0 ? '导柱/导套 ' + Math.min(guidePins.length, guideBushings.length) + ' 对，最大偏心 ' + guideWorst.toFixed(3) + ' mm'
      : guideBad + ' 对导柱/导套偏心 > 0.2 mm，最大 ' + guideWorst.toFixed(3) + ' mm')
  const products = entries.filter((item) => item.category === 'product' || item.role === 'product')
  const cavityInsert = byRole('cavity-insert')[0] || null
  const coreInsert = byRole('core-insert')[0] || null
  if (products.length && cavityInsert && coreInsert) {
    const product = products[0]
    const origin = design?.cavity?.instances?.find(item => 'product-' + item.label === product.id)
    const dx = Math.abs(product.box.cx - (origin?.cxMm ?? (cavityInsert.box.cx + coreInsert.box.cx) / 2))
    const dy = Math.abs(product.box.cy - (origin?.cyMm ?? (cavityInsert.box.cy + coreInsert.box.cy) / 2))
    const inside = product.box.minZ >= Math.min(cavityInsert.box.minZ, coreInsert.box.minZ) - 0.6
      && product.box.maxZ <= Math.max(cavityInsert.box.maxZ, coreInsert.box.maxZ) + 0.6
    add('product-in-inserts', '产品与设计腔位中心', dx <= 0.5 && dy <= 0.5 && inside ? 'pass' : 'warn',
      '产品中心偏差 X ' + dx.toFixed(2) + ' / Y ' + dy.toFixed(2) + ' mm，Z 范围 '
      + (inside ? '落在镶件之间' : '超出镶件范围'))
  }
  const returnPins = byPrefix('return-pin')
  const springs = byPrefix('spring-')
  if (returnPins.length && springs.length) {
    const count = Math.min(returnPins.length, springs.length)
    let worst = 0
    for (let index = 0; index < count; index += 1) {
      worst = Math.max(worst, Math.abs(returnPins[index].box.cx - springs[index].box.cx),
        Math.abs(returnPins[index].box.cy - springs[index].box.cy))
    }
    add('return-pin-spring', '回针与复位弹簧', worst <= 0.5 ? 'pass' : 'warn',
      count + ' 组回针/弹簧最大中心偏差 ' + worst.toFixed(2) + ' mm')
  }
  const ejectorPins = byPrefix('ejector-pin')
  if (ejectorPins.length >= 2) {
    const meanX = ejectorPins.reduce((sum, item) => sum + item.box.cx, 0) / ejectorPins.length
    const meanY = ejectorPins.reduce((sum, item) => sum + item.box.cy, 0) / ejectorPins.length
    const centroid = Math.max(Math.abs(meanX), Math.abs(meanY))
    add('ejector-pins', '顶针分布', centroid <= 0.6 ? 'pass' : 'warn',
      ejectorPins.length + ' 支顶针，分布中心 (' + meanX.toFixed(2) + ', ' + meanY.toFixed(2) + ') mm')
  }
  const summary = { pass: 0, warn: 0, fail: 0 }
  for (const check of checks) summary[check.status] = (summary[check.status] || 0) + 1
  return {
    schema: 'planb-mold/alignment/v1',
    ok: summary.warn === 0 && summary.fail === 0,
    summary,
    checks,
    toleranceMm: 0.5,
  }
}

const SCENE_ANIMATION = {
  mode: 'open-close',
  durationMs: 5200,
  holdMs: 600,
  label: '开合模动画（按零件分解方向循环）',
  explodeMax: 1,
}

export function buildPreview(input) {
  const warnings = []
  for (const item of input.warnings || []) warnings.push(String(item))
  const { parts, warnings: meshWarnings } = partsWithMeshes(input.parts)
  warnings.push(...meshWarnings)
  const design = designSlice(input.design)
  const cost = costSlice(input.cost)
  const drawings = drawingsSlice(input.drawings)

  const detail = input.detail === 'machining' ? 'machining' : 'schematic'
  const alignment = alignmentOf(input.parts, design)
  let manufacturing = manufacturingSlice(input.manufacturing, detail)
  if (alignment) {
    manufacturing = manufacturing && typeof manufacturing === 'object'
      ? { ...manufacturing, alignment }
      : { detail, alignment }
  }
  const base = {
    schema: PREVIEW_SCHEMA,
    version: PREVIEW_VERSION,
    id: String(input.id || ''),
    detail,
    manufacturing,
    animation: SCENE_ANIMATION,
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

  if (drawings.length > 5) {
    preview = { ...preview, drawings: packDrawings(drawings) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
    if (bytes <= MAX_PREVIEW_BYTES) return { preview, bytes, warnings }
  }

  // 1) 先丢 3D 预览里的小件（螺钉/销/水路），板件、镶件与产品保留
  const dropCategories = new Set(['screw', 'pin', 'cooling'])
  const keepParts = preview.parts.filter((part) => !dropCategories.has(part.category))
  if (keepParts.length > 0 && keepParts.length < preview.parts.length) {
    warnings.push('预览体积超过 2 MB：已从三维预览中省略螺钉、销与水路小件，完整几何以三维装配模型为准')
    preview = { ...preview, parts: keepParts }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  // 2) 图纸只保留总装图
  if (bytes > MAX_PREVIEW_BYTES && preview.drawings.length > 1) {
    warnings.push('预览体积超过 2 MB：二维预览只显示总装图，其余图纸见图纸目录中的二维图纸与矢量预览')
    preview = { ...preview, drawings: preview.drawings.slice(0, 1) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  // 3) 丢掉产品网格（产品本身不是模具零件，3D 里只剩模架/镶件）
  if (bytes > MAX_PREVIEW_BYTES) {
    const withoutProduct = preview.parts.filter((part) => part.category !== 'product')
    if (withoutProduct.length !== preview.parts.length) {
      warnings.push('预览体积超过 2 MB：三维预览不内嵌产品网格，产品几何见三维装配模型')
      preview = { ...preview, parts: withoutProduct }
      bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
    }
  }

  // 4) 表格是主信息，最后才裁工艺明细
  if (bytes > MAX_PREVIEW_BYTES && preview.process.length > 30) {
    warnings.push('预览体积超过 2 MB：工艺表只显示前 30 道工序，完整工艺见工艺路线')
    preview = { ...preview, process: preview.process.slice(0, 30) }
    bytes = Buffer.byteLength(JSON.stringify(preview), 'utf8')
  }

  return { preview, bytes, warnings }
}
