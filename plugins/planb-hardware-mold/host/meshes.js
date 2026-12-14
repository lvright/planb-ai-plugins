/**
 * 预览网格（纯 JavaScript 示意路径）。
 *
 * Python 加工级装配不可用时，仍要能在预览里看到模架、凹模镶块、冲头、导向件、
 * 弹簧、紧固件与条料：这里只用盒体/圆柱/圆管拼装，坐标取设计方案里的真实毫米值，
 * 缺字段时按展开件包围盒给合理近似，并把降级原因写进 warnings。
 */
import fs from 'node:fs'

const PART_COLORS = {
  plate: '#7f8c9b',
  punch: '#c08a4a',
  die: '#5a7d8c',
  guide: '#9aa6b2',
  spring: '#a9b4bf',
  fastener: '#7d8794',
  strip: '#d9a441',
  other: '#8d7cc0',
}
const PLATE_ROLE_ORDER = ['lower-shoe', 'die-plate', 'stripper', 'punch-retainer', 'backing-plate', 'upper-shoe']
const PLATE_NAMES = {
  'lower-shoe': '下模座',
  'die-plate': '凹模板',
  stripper: '卸料板',
  'punch-retainer': '凸模固定板',
  'backing-plate': '垫板',
  'upper-shoe': '上模座',
}
const PLATE_DEFAULT_THICKNESS = {
  'lower-shoe': 35,
  'die-plate': 25,
  stripper: 14,
  'punch-retainer': 22,
  'backing-plate': 10,
  'upper-shoe': 30,
}
const ROLE_KEYWORDS = {
  'lower-shoe': ['lower-shoe', 'lower shoe', 'lowershoe', '下模座', '下座', '底座'],
  'die-plate': ['die-plate', 'die plate', 'dieplate', '凹模板', '凹模', '下模板'],
  stripper: ['stripper', '卸料板', '退料板'],
  'punch-retainer': ['punch-retainer', 'punchretainer', 'retainer', '凸模固定板', '冲头固定板', '固定板'],
  'backing-plate': ['backing-plate', 'backingplate', 'backing', '垫板', '支承板'],
  'upper-shoe': ['upper-shoe', 'upper shoe', 'uppershoe', '上模座', '上座'],
}
const MAX_PARTS = 64
const MAX_PRODUCT_TRIANGLES = 40000
const MESH_SCHEMA = 'planb-hardware-mold/mesh/v1'

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function roundNumber(value, digits = 3) {
  return Math.round(finiteNumber(value) * 10 ** digits) / 10 ** digits
}

function clampNumber(value, low, high, fallback = low) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function vector(x, y, z) {
  return [roundNumber(x, 3), roundNumber(y, 3), roundNumber(z, 3)]
}

function boxMesh({ cx = 0, cy = 0, z0 = 0, sx = 10, sy = 10, sz = 10 }) {
  const halfX = Math.max(0.1, sx) / 2
  const halfY = Math.max(0.1, sy) / 2
  const x0 = cx - halfX
  const x1 = cx + halfX
  const y0 = cy - halfY
  const y1 = cy + halfY
  const z1 = z0 + Math.max(0.05, sz)
  const vertices = [
    vector(x0, y0, z0), vector(x1, y0, z0), vector(x1, y1, z0), vector(x0, y1, z0),
    vector(x0, y0, z1), vector(x1, y0, z1), vector(x1, y1, z1), vector(x0, y1, z1),
  ]
  const indices = [
    0, 1, 2, 0, 2, 3,
    4, 6, 5, 4, 7, 6,
    0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 4, 3, 4, 0,
  ]
  return { vertices, indices }
}

function cylinderMesh({ cx = 0, cy = 0, z0 = 0, radius = 2, height = 10, segments = 20 }) {
  const safeRadius = Math.max(0.05, radius)
  const safeHeight = Math.max(0.05, height)
  const count = Math.max(8, Math.min(40, Math.round(segments)))
  const vertices = []
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * safeRadius, cy + Math.sin(angle) * safeRadius, z0))
  }
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * safeRadius, cy + Math.sin(angle) * safeRadius, z0 + safeHeight))
  }
  const bottomCenter = vertices.length
  vertices.push(vector(cx, cy, z0))
  const topCenter = vertices.length
  vertices.push(vector(cx, cy, z0 + safeHeight))
  const indices = []
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count
    indices.push(index, next, count + next, index, count + next, count + index)
    indices.push(bottomCenter, next, index)
    indices.push(topCenter, count + index, count + next)
  }
  return { vertices, indices }
}

function tubeMesh({ cx = 0, cy = 0, z0 = 0, outerRadius = 15, innerRadius = 7, height = 20, segments = 20 }) {
  const safeOuter = Math.max(0.1, outerRadius)
  const safeInner = Math.max(0.05, Math.min(innerRadius, safeOuter - 0.1))
  const safeHeight = Math.max(0.05, height)
  const count = Math.max(8, Math.min(40, Math.round(segments)))
  const vertices = []
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * safeOuter, cy + Math.sin(angle) * safeOuter, z0))
    vertices.push(vector(cx + Math.cos(angle) * safeInner, cy + Math.sin(angle) * safeInner, z0))
    vertices.push(vector(cx + Math.cos(angle) * safeOuter, cy + Math.sin(angle) * safeOuter, z0 + safeHeight))
    vertices.push(vector(cx + Math.cos(angle) * safeInner, cy + Math.sin(angle) * safeInner, z0 + safeHeight))
  }
  const indices = []
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count
    const outer0 = index * 4
    const inner0 = index * 4 + 1
    const outer1 = index * 4 + 2
    const inner1 = index * 4 + 3
    const nOuter0 = next * 4
    const nInner0 = next * 4 + 1
    const nOuter1 = next * 4 + 2
    const nInner1 = next * 4 + 3
    // 外壁
    indices.push(outer0, nOuter0, nOuter1, outer0, nOuter1, outer1)
    // 内壁（反向）
    indices.push(inner0, inner1, nInner1, inner0, nInner1, nInner0)
    // 底环
    indices.push(outer0, inner0, nInner0, outer0, nInner0, nOuter0)
    // 顶环
    indices.push(outer1, nOuter1, nInner1, outer1, nInner1, inner1)
  }
  return { vertices, indices }
}

function readProductMesh(meshPath, warnings) {
  if (!meshPath || typeof meshPath !== 'string') return null
  try {
    if (!fs.existsSync(meshPath)) return null
    const payload = JSON.parse(fs.readFileSync(meshPath, 'utf8'))
    if (!payload || payload.schema !== MESH_SCHEMA || !Array.isArray(payload.vertices) || !Array.isArray(payload.indices)) {
      warnings.push('产品网格 schema 不符（应为 ' + MESH_SCHEMA + '），预览用展开轮廓盒体代替')
      return null
    }
    const vertices = []
    for (let index = 0; index + 2 < payload.vertices.length; index += 3) {
      vertices.push(vector(payload.vertices[index], payload.vertices[index + 1], payload.vertices[index + 2]))
    }
    const indices = payload.indices
      .map((item) => Math.round(finiteNumber(item)))
      .filter((item) => item >= 0 && item < vertices.length)
    if (vertices.length < 3 || indices.length < 3) return null
    if (indices.length / 3 > MAX_PRODUCT_TRIANGLES) {
      const step = Math.ceil(indices.length / 3 / MAX_PRODUCT_TRIANGLES)
      const nextVertices = []
      const nextIndices = []
      for (let triangle = 0; triangle < Math.floor(indices.length / 3); triangle += step) {
        for (let corner = 0; corner < 3; corner += 1) {
          nextIndices.push(nextVertices.length)
          nextVertices.push(vertices[indices[triangle * 3 + corner]])
        }
      }
      return { vertices: nextVertices, indices: nextIndices }
    }
    return { vertices, indices }
  } catch (error) {
    warnings.push('产品网格读取失败：' + (error instanceof Error ? error.message : String(error)))
    return null
  }
}

function designPart(design) {
  const part = design && typeof design.part === 'object' && design.part ? design.part : {}
  return part
}

function matchPlate(design, role) {
  const plates = design && Array.isArray(design.plates) ? design.plates : []
  for (const plate of plates) {
    if (!plate || typeof plate !== 'object') continue
    if (String(plate.id) === role || String(plate.role) === role) return plate
  }
  for (const plate of plates) {
    if (!plate || typeof plate !== 'object') continue
    const text = (String(plate.id || '') + ' ' + String(plate.role || '') + ' ' + String(plate.name || '')).toLowerCase()
    for (const keyword of ROLE_KEYWORDS[role] || []) {
      if (text.includes(keyword.toLowerCase())) return plate
    }
  }
  return null
}

/**
 * 板件叠装：下模座→凹模板→(材料)→卸料板→(弹簧空间)→凸模固定板→垫板→上模座
 * 与 Python 装配保持同一坐标系：下模座底面 Z=0，+Z 向上
 */
function layoutFromDesign(design, analysis, warnings) {
  const dieBase = design && typeof design.dieBase === 'object' && design.dieBase ? design.dieBase : {}
  const part = designPart(design)
  const product = (analysis && analysis.product) || {}
  const bbox = product.bboxMm || {}
  const blankLength = Math.max(10, finiteNumber(part.blankLengthMm || bbox.x, 180))
  const blankWidth = Math.max(10, finiteNumber(part.blankWidthMm || bbox.y, 95))
  const materialThickness = Math.max(0.2, finiteNumber(part.thicknessMm || bbox.z, 1.5))
  let width = finiteNumber(dieBase.wMm, 0)
  let length = finiteNumber(dieBase.lMm, 0)
  if (width <= 0 || length <= 0) {
    width = blankLength + 130
    length = blankWidth + 110
    warnings.push('缺少模架外形尺寸，预览按展开件四周留余量取 ' + roundNumber(width, 1) + ' × ' + roundNumber(length, 1) + ' mm')
  }
  const plates = []
  let z = 0
  const heights = {}
  for (const role of PLATE_ROLE_ORDER) {
    const source = matchPlate(design, role)
    const thickness = finiteNumber(source && source.thicknessMm, 0) > 0
      ? finiteNumber(source.thicknessMm)
      : PLATE_DEFAULT_THICKNESS[role]
    heights[role] = thickness
    if (role === 'stripper') z += materialThickness
    if (role === 'punch-retainer') z += 0
    plates.push({
      id: role,
      name: PLATE_NAMES[role],
      thickness,
      z0: z,
      z1: z + thickness,
      w: finiteNumber(source && source.wMm, 0) > 0 ? finiteNumber(source.wMm) : width,
      l: finiteNumber(source && source.lMm, 0) > 0 ? finiteNumber(source.lMm) : length,
      material: String((source && source.materialId) || 'Q235'),
    })
    z += thickness
  }
  const plateSum = Object.values(heights).reduce((sum, value) => sum + value, 0)
  const targetHeight = finiteNumber(dieBase.hMm, 0)
  let springGap = 15
  if (targetHeight > plateSum + materialThickness + 10) {
    springGap = clampNumber(targetHeight - plateSum - materialThickness, 10, 100)
  }
  // 重新排布：卸料板与固定板之间插入弹簧空间
  let cursor = 0
  for (const plate of plates) {
    if (plate.id === 'stripper') cursor += materialThickness
    if (plate.id === 'punch-retainer') cursor += springGap
    plate.z0 = cursor
    plate.z1 = cursor + plate.thickness
    cursor += plate.thickness
  }
  const diePlate = plates.find((plate) => plate.id === 'die-plate')
  const layout = {
    widthMm: width,
    lengthMm: length,
    heightMm: cursor,
    materialThicknessMm: materialThickness,
    springGapMm: springGap,
    dieTopZmm: diePlate ? diePlate.z1 : 0,
    plates,
  }
  return layout
}

function buildPlateParts(layout, warnings) {
  const parts = []
  const halfHeight = layout.heightMm / 2
  for (const plate of layout.plates) {
    parts.push({
      id: 'plate-' + plate.id,
      name: plate.name,
      category: 'plate',
      color: PART_COLORS.plate,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: roundNumber(((plate.z0 + plate.z1) / 2 - halfHeight) * 0.3, 2) },
      mesh: boxMesh({ cx: 0, cy: 0, z0: plate.z0, sx: plate.w, sy: plate.l, sz: plate.thickness }),
    })
  }
  return parts
}

function productOutlineOf(analysis, part) {
  const product = (analysis && analysis.product) || {}
  const outline = Array.isArray(product.outline) ? product.outline : []
  if (outline.length >= 3) {
    return outline.map((point) => [finiteNumber(point[0]), finiteNumber(point[1])])
  }
  const blankLength = Math.max(5, finiteNumber(part.blankLengthMm, 180))
  const blankWidth = Math.max(5, finiteNumber(part.blankWidthMm, 95))
  return [
    [-blankLength / 2, -blankWidth / 2], [blankLength / 2, -blankWidth / 2],
    [blankLength / 2, blankWidth / 2], [-blankLength / 2, blankWidth / 2],
  ]
}

function outlineBounds(outline) {
  const xs = outline.map((point) => finiteNumber(point[0]))
  const ys = outline.map((point) => finiteNumber(point[1]))
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

function buildInsertPart(layout, analysis, part, warnings) {
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  if (!diePlate) return null
  const outline = productOutlineOf(analysis, part)
  const bounds = outlineBounds(outline)
  const blankLength = bounds.maxX - bounds.minX
  const blankWidth = bounds.maxY - bounds.minY
  const insertWidth = Math.max(blankLength + 20, Math.min(blankLength + 50, layout.widthMm - 50))
  const insertLength = Math.max(blankWidth + 20, Math.min(blankWidth + 50, layout.lengthMm - 50))
  return {
    id: 'die-insert',
    name: '凹模镶块（示意）',
    category: 'die',
    color: PART_COLORS.die,
    visible: true,
    opacity: 1,
    explode: { xMm: 0, yMm: 0, zMm: -18 },
    mesh: boxMesh({ cx: 0, cy: 0, z0: diePlate.z0, sx: insertWidth, sy: insertLength, sz: diePlate.thickness }),
  }
}

function normalizeOpeningList(analysis) {
  const product = (analysis && analysis.product) || {}
  const openings = []
  for (const [index, item] of (Array.isArray(product.openings) ? product.openings : []).entries()) {
    if (!item || typeof item !== 'object') continue
    const shape = String(item.shape || 'polygon')
    const points = []
    for (const point of (Array.isArray(item.pointsMm) ? item.pointsMm : [])) {
      if (Array.isArray(point) && point.length >= 2) points.push([finiteNumber(point[0]), finiteNumber(point[1])])
    }
    const diameter = finiteNumber(item.diameterMm, 0)
    if (shape === 'circle' && diameter > 0.2) {
      openings.push({ id: String(item.id || 'O' + (index + 1)), shape, name: String(item.name || '圆孔'),
        diameterMm: diameter, xMm: finiteNumber(item.xMm), yMm: finiteNumber(item.yMm), points })
    } else if (shape !== 'circle' && points.length >= 3) {
      openings.push({ id: String(item.id || 'O' + (index + 1)), shape, name: String(item.name || '异形开口'),
        diameterMm: 0, xMm: finiteNumber(item.xMm), yMm: finiteNumber(item.yMm), points })
    }
  }
  return openings
}

/**
 * 多边形棱柱（用于异形冲头示意）：只对凸多边形做扇形三角化，凹多边形退回包围盒
 */
function prismMesh(points, z0, z1) {
  const cleaned = []
  for (const point of points || []) {
    if (!Array.isArray(point) || point.length < 2) continue
    const x = finiteNumber(point[0])
    const y = finiteNumber(point[1])
    if (cleaned.length && Math.abs(cleaned[cleaned.length - 1][0] - x) < 1e-6
      && Math.abs(cleaned[cleaned.length - 1][1] - y) < 1e-6) continue
    cleaned.push([x, y])
  }
  if (cleaned.length > 3) {
    const first = cleaned[0]
    const last = cleaned[cleaned.length - 1]
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6) cleaned.pop()
  }
  if (cleaned.length < 3) return null
  let area = 0
  for (let index = 0; index < cleaned.length; index += 1) {
    const current = cleaned[index]
    const next = cleaned[(index + 1) % cleaned.length]
    area += current[0] * next[1] - next[0] * current[1]
  }
  if (area < 0) cleaned.reverse()
  let sign = 0
  for (let index = 0; index < cleaned.length; index += 1) {
    const a = cleaned[index]
    const b = cleaned[(index + 1) % cleaned.length]
    const c = cleaned[(index + 2) % cleaned.length]
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    if (Math.abs(cross) < 1e-9) continue
    if (sign === 0) sign = cross > 0 ? 1 : -1
    else if ((cross > 0 ? 1 : -1) !== sign) return null
  }
  const height = Math.max(0.05, z1 - z0)
  const count = cleaned.length
  const vertices = []
  for (const point of cleaned) vertices.push(vector(point[0], point[1], z0))
  for (const point of cleaned) vertices.push(vector(point[0], point[1], z0 + height))
  const indices = []
  for (let index = 1; index + 1 < count; index += 1) {
    indices.push(0, index + 1, index)
    indices.push(count, count + index, count + index + 1)
  }
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count
    indices.push(index, next, count + next, index, count + next, count + index)
  }
  return { vertices, indices }
}

function buildPunchParts(layout, design, analysis, part, warnings) {
  const parts = []
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  const retainer = layout.plates.find((plate) => plate.id === 'punch-retainer')
  if (!diePlate || !retainer) return parts
  const outline = productOutlineOf(analysis, part)
  const bounds = outlineBounds(outline)
  const blankLength = bounds.maxX - bounds.minX
  const blankWidth = bounds.maxY - bounds.minY
  parts.push({
    id: 'punch-blank',
    name: '落料凸模（示意）',
    category: 'punch',
    color: PART_COLORS.punch,
    visible: true,
    opacity: 1,
    explode: { xMm: 0, yMm: 0, zMm: 22 },
    mesh: boxMesh({ cx: 0, cy: 0, z0: diePlate.z1, sx: blankLength, sy: blankWidth, sz: retainer.z1 - diePlate.z1 }),
  })
  const product = (analysis && analysis.product) || {}
  const openings = normalizeOpeningList(analysis)
  if (openings.length > 0) {
    let profileFallback = 0
    for (const opening of openings) {
      if (opening.shape === 'circle') {
        const diameter = Math.max(0.5, opening.diameterMm)
        parts.push({
          id: 'punch-' + opening.id,
          name: '冲孔凸模 Φ' + roundNumber(diameter, 1),
          category: 'punch',
          color: PART_COLORS.punch,
          visible: true,
          opacity: 1,
          explode: { xMm: 0, yMm: 0, zMm: 22 },
          mesh: cylinderMesh({
            cx: finiteNumber(opening.xMm),
            cy: finiteNumber(opening.yMm),
            z0: diePlate.z1,
            radius: diameter / 2,
            height: retainer.z1 - diePlate.z1,
            segments: 14,
          }),
        })
        continue
      }
      const prism = prismMesh(opening.points, diePlate.z1, retainer.z1)
      if (prism) {
        parts.push({
          id: 'punch-' + opening.id,
          name: '异形冲头 ' + String(opening.name),
          category: 'punch',
          color: PART_COLORS.punch,
          visible: true,
          opacity: 1,
          explode: { xMm: 0, yMm: 0, zMm: 22 },
          mesh: prism,
        })
      } else {
        profileFallback += 1
        const bounds = outlineBounds(opening.points)
        parts.push({
          id: 'punch-' + opening.id,
          name: '异形冲头 ' + String(opening.name) + '（包围盒示意）',
          category: 'punch',
          color: PART_COLORS.punch,
          visible: true,
          opacity: 1,
          explode: { xMm: 0, yMm: 0, zMm: 22 },
          mesh: boxMesh({
            cx: (bounds.minX + bounds.maxX) / 2,
            cy: (bounds.minY + bounds.maxY) / 2,
            z0: diePlate.z1,
            sx: Math.max(1, bounds.maxX - bounds.minX),
            sy: Math.max(1, bounds.maxY - bounds.minY),
            sz: retainer.z1 - diePlate.z1,
          }),
        })
      }
    }
    if (profileFallback > 0) {
      warnings.push('纯 JavaScript 示意网格有 ' + String(profileFallback)
        + ' 个凹多边形异形冲头按包围盒近似；加工级 Python 装配为真实轮廓')
    }
    warnings.push('纯 JavaScript 示意预览不做异形开口布尔开孔，异形冲头按 product.openings 轮廓拉伸示意')
    return parts
  }
  const holes = Array.isArray(product.holes) ? product.holes.filter((hole) => finiteNumber(hole.diameterMm, 0) > 0.2) : []
  if (holes.length > 0) {
    for (const [index, hole] of holes.entries()) {
      const diameter = Math.max(1, finiteNumber(hole.diameterMm))
      parts.push({
        id: 'punch-p' + (index + 1),
        name: '冲孔凸模 Φ' + roundNumber(diameter, 1),
        category: 'punch',
        color: PART_COLORS.punch,
        visible: true,
        opacity: 1,
        explode: { xMm: 0, yMm: 0, zMm: 22 },
        mesh: cylinderMesh({
          cx: finiteNumber(hole.xMm),
          cy: finiteNumber(hole.yMm),
          z0: diePlate.z1,
          radius: diameter / 2,
          height: retainer.z1 - diePlate.z1,
        }),
      })
    }
    return parts
  }
  const designPunches = design && Array.isArray(design.punches) ? design.punches : []
  // 冲头位置优先取方案 punches 的 positionsMm（scheme 按分析孔位生成），缺位置时才回退到规格数量
  const positionedSpecs = []
  for (const punch of designPunches) {
    if (!punch || typeof punch !== 'object') continue
    const kind = String(punch.kind || 'hole')
    if (kind !== 'hole') continue
    const positions = Array.isArray(punch.positionsMm) ? punch.positionsMm : []
    const diameter = Math.max(1, finiteNumber(punch.diameterMm, 8))
    for (const position of positions) {
      if (position && typeof position === 'object') {
        positionedSpecs.push({ diameter, xMm: finiteNumber(position.xMm), yMm: finiteNumber(position.yMm) })
      }
    }
  }
  if (positionedSpecs.length > 0) {
    for (const [index, spec] of positionedSpecs.entries()) {
      parts.push({
        id: 'punch-p' + (index + 1),
        name: '冲孔凸模 Φ' + roundNumber(spec.diameter, 1) + '（示意）',
        category: 'punch',
        color: PART_COLORS.punch,
        visible: true,
        opacity: 1,
        explode: { xMm: 0, yMm: 0, zMm: 22 },
        mesh: cylinderMesh({
          cx: spec.xMm,
          cy: spec.yMm,
          z0: diePlate.z1,
          radius: spec.diameter / 2,
          height: retainer.z1 - diePlate.z1,
        }),
      })
    }
    return parts
  }
  const holePunch = designPunches.find((punch) => punch && String(punch.kind) === 'hole')
  if (holePunch) {
    const quantity = Math.max(1, Math.min(12, Math.round(finiteNumber(holePunch.quantity, 1))))
    const diameter = Math.max(1, finiteNumber(holePunch.diameterMm, 8))
    for (let index = 0; index < quantity; index += 1) {
      const x = (-(quantity - 1) / 2 + index) * Math.max(blankLength / 3, 20)
      parts.push({
        id: 'punch-p' + (index + 1),
        name: '冲孔凸模 Φ' + roundNumber(diameter, 1) + '（示意）',
        category: 'punch',
        color: PART_COLORS.punch,
        visible: true,
        opacity: 1,
        explode: { xMm: 0, yMm: 0, zMm: 22 },
        mesh: cylinderMesh({ cx: x, cy: 0, z0: diePlate.z1, radius: diameter / 2, height: retainer.z1 - diePlate.z1 }),
      })
    }
  } else {
    warnings.push('产品分析没有孔清单，冲孔凸模按示意省略')
  }
  return parts
}

function guidePositions(layout, design) {
  const dieBase = design && typeof design.dieBase === 'object' && design.dieBase ? design.dieBase : {}
  const diameter = finiteNumber(dieBase.guidePostDiaMm, 25)
  let count = Math.round(finiteNumber(dieBase.guidePostCount, 2))
  if (count !== 2 && count !== 4) count = 2
  const inset = diameter / 2 + 10
  const positions = []
  positions.push([-(layout.widthMm / 2 - inset), -(layout.lengthMm / 2 - inset)])
  positions.push([layout.widthMm / 2 - inset, -(layout.lengthMm / 2 - inset)])
  if (count === 4) {
    positions.push([-(layout.widthMm / 2 - inset), layout.lengthMm / 2 - inset])
    positions.push([layout.widthMm / 2 - inset, layout.lengthMm / 2 - inset])
  }
  return { diameter, positions }
}

function buildGuideParts(layout, design, warnings) {
  const parts = []
  const info = guidePositions(layout, design)
  const lower = layout.plates.find((plate) => plate.id === 'lower-shoe')
  const upper = layout.plates.find((plate) => plate.id === 'upper-shoe')
  if (!lower || !upper) return parts
  for (const [index, point] of info.positions.entries()) {
    parts.push({
      id: 'guide-post-' + (index + 1),
      name: '导柱 Φ' + roundNumber(info.diameter, 1),
      category: 'guide',
      color: PART_COLORS.guide,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 26 },
      mesh: cylinderMesh({ cx: point[0], cy: point[1], z0: lower.z0 + 5, radius: info.diameter / 2, height: upper.z1 - 8 - (lower.z0 + 5) }),
    })
    parts.push({
      id: 'guide-bushing-' + (index + 1),
      name: '导套 Φ' + roundNumber(info.diameter + 12, 1),
      category: 'guide',
      color: PART_COLORS.guide,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 34 },
      mesh: tubeMesh({
        cx: point[0],
        cy: point[1],
        z0: upper.z0,
        outerRadius: (info.diameter + 12) / 2,
        innerRadius: (info.diameter + 0.24) / 2,
        height: upper.thickness,
      }),
    })
  }
  return parts
}

function screwPositions(layout) {
  const inset = 20
  const width = layout.widthMm
  const length = layout.lengthMm
  return [
    [-(width / 2 - inset), length / 2 - inset],
    [width / 2 - inset, length / 2 - inset],
    [-width / 4, -(length / 2 - inset)],
    [width / 4, -(length / 2 - inset)],
  ]
}

function buildFastenerParts(layout, part, analysis, warnings) {
  const parts = []
  const stripper = layout.plates.find((plate) => plate.id === 'stripper')
  const retainer = layout.plates.find((plate) => plate.id === 'punch-retainer')
  const backing = layout.plates.find((plate) => plate.id === 'backing-plate')
  const upper = layout.plates.find((plate) => plate.id === 'upper-shoe')
  const lower = layout.plates.find((plate) => plate.id === 'lower-shoe')
  if (!lower || !upper) return parts
  const screws = screwPositions(layout)
  for (const [index, point] of screws.entries()) {
    parts.push({
      id: 'screw-lower-' + (index + 1),
      name: '内六角螺钉 M10',
      category: 'fastener',
      color: PART_COLORS.fastener,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: -14 },
      mesh: cylinderMesh({ cx: point[0], cy: point[1], z0: 0, radius: 5, height: lower.z1 + 18 }),
    })
    parts.push({
      id: 'screw-upper-' + (index + 1),
      name: '内六角螺钉 M10',
      category: 'fastener',
      color: PART_COLORS.fastener,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 16 },
      mesh: cylinderMesh({ cx: point[0], cy: point[1], z0: upper.z1 - (upper.thickness + (backing ? backing.thickness : 0) + 16), radius: 5, height: upper.thickness + (backing ? backing.thickness : 0) + 16 }),
    })
  }
  if (stripper && retainer) {
    const boltX = Math.min(layout.widthMm / 2 - 28, (finiteNumber(part.blankLengthMm, 180) / 2) + 26)
    const boltY = Math.min(layout.lengthMm / 2 - 32, Math.max(30, (finiteNumber(part.blankWidthMm, 95) / 2) + 24))
    for (const [index, [x, y]] of [[0, [-boltX, boltY]], [1, [boltX, boltY]], [2, [-boltX, -boltY]], [3, [boltX, -boltY]]].entries()) {
      parts.push({
        id: 'stripper-bolt-' + (index + 1),
        name: '卸料螺钉 M12',
        category: 'fastener',
        color: PART_COLORS.fastener,
        visible: true,
        opacity: 1,
        explode: { xMm: 0, yMm: 0, zMm: 18 },
        mesh: cylinderMesh({ cx: x, cy: y, z0: stripper.z1 - 16, radius: 6, height: upper.z1 - 12 - (stripper.z1 - 16) }),
      })
      parts.push({
        id: 'spring-' + (index + 1),
        name: '模具弹簧 Φ30',
        category: 'spring',
        color: PART_COLORS.spring,
        visible: true,
        opacity: 0.9,
        explode: { xMm: 0, yMm: 0, zMm: 24 },
        mesh: tubeMesh({ cx: x, cy: y, z0: stripper.z1, outerRadius: 15, innerRadius: 7.1, height: Math.max(6, retainer.z0 - stripper.z1) }),
      })
    }
  }
  return parts
}

function buildStripPart(layout, design, analysis, part, productMesh, warnings) {
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  if (!diePlate) return null
  const strip = design && typeof design.strip === 'object' && design.strip ? design.strip : {}
  const mode = String(strip.mode || 'none')
  const z0 = diePlate.z1
  const height = layout.materialThicknessMm
  if (mode !== 'none') {
    const width = finiteNumber(strip.widthMm, 0) > 0 ? finiteNumber(strip.widthMm) : finiteNumber(part.blankWidthMm, 95) + 30
    const pitch = finiteNumber(strip.pitchMm, 0) > 0 ? finiteNumber(strip.pitchMm) : finiteNumber(part.blankLengthMm, 180) + 8
    return {
      id: 'strip-1',
      name: '条料（示意）',
      category: 'strip',
      color: PART_COLORS.strip,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 0 },
      mesh: boxMesh({ cx: 0, cy: 0, z0, sx: Math.max(pitch * 3, 60), sy: Math.max(width, 20), sz: height }),
    }
  }
  if (productMesh) {
    const mesh = {
      vertices: productMesh.vertices.map((vertex) => vector(vertex[0], vertex[1], vertex[2] + z0 + height / 2)),
      indices: productMesh.indices.slice(),
    }
    return {
      id: 'strip-1',
      name: '落料件 / 工件',
      category: 'strip',
      color: PART_COLORS.strip,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 0 },
      mesh,
    }
  }
  const outline = productOutlineOf(analysis, part)
  const bounds = outlineBounds(outline)
  return {
    id: 'strip-1',
    name: '落料件 / 工件（示意）',
    category: 'strip',
    color: PART_COLORS.strip,
    visible: true,
    opacity: 1,
    explode: { xMm: 0, yMm: 0, zMm: 0 },
    mesh: boxMesh({
      cx: (bounds.minX + bounds.maxX) / 2,
      cy: (bounds.minY + bounds.maxY) / 2,
      z0,
      sx: bounds.maxX - bounds.minX,
      sy: bounds.maxY - bounds.minY,
      sz: height,
    }),
  }
}

const MESH_ROLE_PATTERNS = [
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


const MESH_CATEGORY_ROLE = {
  strip: 'strip', plate: 'plate', punch: 'punch', die: 'die', guide: 'guide', spring: 'spring', fastener: 'fastener', other: 'other',
}

function inferMeshRole(part) {
  const explicit = part && typeof part.role === 'string' ? part.role.trim().toLowerCase() : ''
  if (/^[a-z][a-z0-9-]{1,31}$/.test(explicit)) return explicit
  const haystack = (String(part && part.id || '') + ' ' + String(part && part.name || '')).toLowerCase()
  for (const [role, keywords] of MESH_ROLE_PATTERNS) {
    for (const keyword of keywords) {
      if (haystack.includes(keyword)) return role
    }
  }
  return MESH_CATEGORY_ROLE[String(part && part.category || 'other')] || 'other'
}

function assignPartRoles(parts) {
  return (Array.isArray(parts) ? parts : []).map((part) => ({ ...part, role: inferMeshRole(part) }))
}

function isFormingDesign(design) {
  if (!design || typeof design !== 'object') return false
  const part = design.part && typeof design.part === 'object' ? design.part : {}
  const dieType = design.dieType && typeof design.dieType === 'object' ? design.dieType : {}
  return String(part.processType || '') === 'deep-draw' || String(dieType.id || '') === 'draw-die'
}

function meshBoundsOf(mesh) {
  const vertices = mesh && Array.isArray(mesh.vertices) ? mesh.vertices : []
  if (!vertices.length) return null
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const vertex of vertices) {
    if (!Array.isArray(vertex)) continue
    const x = finiteNumber(vertex[0])
    const y = finiteNumber(vertex[1])
    const z = finiteNumber(vertex[2])
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    if (z < minZ) minZ = z
    if (z > maxZ) maxZ = z
  }
  if (!Number.isFinite(minX)) return null
  return { minX, maxX, minY, maxY, minZ, maxZ, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 }
}

/** 成形件型腔里的产品 ghost：居中、放在凹模板顶面，金色半透明，默认隐藏，型腔视图才显示。 */
function buildFormingGhostPart(layout, analysis, part, productMesh) {
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  const z0 = diePlate ? diePlate.z1 : layout.heightMm * 0.5
  const anchor = (mesh) => {
    const bounds = meshBoundsOf(mesh)
    if (!bounds) return mesh
    const dx = -bounds.cx
    const dy = -bounds.cy
    const dz = z0 - bounds.minZ
    return {
      vertices: mesh.vertices.map((vertex) => vector(finiteNumber(vertex[0]) + dx, finiteNumber(vertex[1]) + dy, finiteNumber(vertex[2]) + dz)),
      indices: mesh.indices.slice(),
    }
  }
  let mesh = productMesh ? anchor(productMesh) : null
  if (!mesh) {
    const product = (analysis && analysis.product) || {}
    const bbox = product.bboxMm && typeof product.bboxMm === 'object' ? product.bboxMm : {}
    const width = Math.max(5, finiteNumber(bbox.x, finiteNumber(part.blankLengthMm, 50)))
    const length = Math.max(5, finiteNumber(bbox.y, finiteNumber(part.blankWidthMm, 40)))
    const height = Math.max(1, finiteNumber(bbox.z, finiteNumber(part.thicknessMm, 1.5)))
    mesh = boxMesh({ cx: 0, cy: 0, z0, sx: width, sy: length, sz: height })
  }
  return {
    id: 'product-ghost',
    name: '产品实体（参考）',
    role: 'product',
    category: 'strip',
    color: PART_COLORS.strip,
    visible: false,
    opacity: 0.45,
    explode: { xMm: 0, yMm: 0, zMm: 0 },
    mesh,
  }
}

/** 成形示意级补压边圈与顶件块：优先取设计板厚，缺项用 18/14 mm 近似。 */
function buildFormingExtraParts(layout, design, part) {
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  if (!diePlate) return []
  const plates = Array.isArray(design.plates) ? design.plates : []
  const byRole = (role) => plates.find((plate) => String(plate.role || plate.id || '') === role)
  const blankLength = Math.max(20, finiteNumber(part.blankLengthMm, 60))
  const blankWidth = Math.max(20, finiteNumber(part.blankWidthMm, 50))
  const width = Math.min(layout.widthMm - 60, blankLength + 70)
  const length = Math.min(layout.lengthMm - 60, blankWidth + 70)
  const blankHolderPlate = byRole('blank-holder')
  const ejectorPlate = byRole('ejector-plate') || byRole('ejector')
  const blankHolderThickness = Math.max(12, finiteNumber(blankHolderPlate && blankHolderPlate.thicknessMm, 18))
  const ejectorThickness = Math.max(10, finiteNumber(ejectorPlate && ejectorPlate.thicknessMm, 14))
  return [
    {
      id: 'blank-holder',
      name: '压边圈',
      role: 'blank-holder',
      category: 'die',
      color: PART_COLORS.die,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 10 },
      mesh: boxMesh({ cx: 0, cy: 0, z0: diePlate.z1, sx: width, sy: length, sz: blankHolderThickness }),
    },
    {
      id: 'ejector',
      name: '顶件块',
      role: 'ejector',
      category: 'die',
      color: PART_COLORS.die,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: -16 },
      mesh: boxMesh({ cx: 0, cy: 0, z0: Math.max(1, diePlate.z0 + 2), sx: Math.max(20, width - 40), sy: Math.max(20, length - 40), sz: ejectorThickness }),
    },
  ]
}

/**
 * 生成预览网格：设计数据齐全时按真实板厚/模架尺寸拼装，缺数据时按展开件包围盒给简化模架
 */
export function buildPreviewMeshes({ analysis, design } = {}) {
  const warnings = []
  const part = designPart(design || {})
  const hasDesign = Boolean(design && typeof design === 'object' && design.dieBase && typeof design.dieBase === 'object')
  if (!hasDesign) warnings.push('缺少完整模具设计数据，预览按展开件包围盒生成简化模架')
  const layout = layoutFromDesign(design || {}, analysis || {}, warnings)
  const parts = []
  parts.push(...buildPlateParts(layout, warnings))
  const insert = buildInsertPart(layout, analysis || {}, part, warnings)
  if (insert) parts.push(insert)
  parts.push(...buildPunchParts(layout, design || {}, analysis || {}, part, warnings))
  parts.push(...buildGuideParts(layout, design || {}, warnings))
  parts.push(...buildFastenerParts(layout, part, analysis || {}, warnings))
  const product = (analysis && analysis.product) || {}
  let productMeshPath = analysis && typeof analysis.productMeshPath === 'string' ? analysis.productMeshPath : ''
  if (productMeshPath) {
    const payload = readProductMesh(productMeshPath, warnings)
    if (payload) productMeshPath = payload
  }
  const productMesh = productMeshPath && typeof productMeshPath === 'object' ? productMeshPath : null
  if (!productMesh && product.holes && product.holes.length > 0) {
    warnings.push('纯 JavaScript 预览不做布尔开孔，产品孔位在冲孔凸模与后续加工级 3D 中体现')
  }
  const strip = buildStripPart(layout, design || {}, analysis || {}, part, productMesh, warnings)
  if (strip) parts.push(strip)
  if (isFormingDesign(design || {})) {
    parts.push(...buildFormingExtraParts(layout, design || {}, part))
    const ghost = buildFormingGhostPart(layout, analysis || {}, part, productMesh)
    if (ghost) parts.push(ghost)
  }
  const roleParts = assignPartRoles(parts)
  if (roleParts.length > MAX_PARTS) {
    warnings.push('预览零件数超过 ' + MAX_PARTS + ' 个，已截断')
    roleParts.length = MAX_PARTS
  }
  return { parts: roleParts, warnings, layout }
}

export { PART_COLORS, PLATE_ROLE_ORDER, PLATE_NAMES, layoutFromDesign }
