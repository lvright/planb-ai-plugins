import { buildPouch } from './pouches.js'
import { buildFlatProduct } from './flat-products.js'
/**
 * 盒型几何：从归一化 spec 生成平面刀模、折叠树与折合三角网格。
 *
 * 坐标约定：平面展开坐标 x 向右、y 向上，单位 mm；折叠树节点的 polygon 直接
 * 使用平面坐标，hinge 为平面坐标下的铰链线，客户端与宿主用同一组变换
 * T = parentT × R(hinge.origin, hinge.axis, targetDeg × progress) 计算 3D。
 * 纸板按标称厚度参与间隙与折合尺寸估算，不做纸张回弹与碰撞。
 */
import { PANEL_COLORS } from './contracts.js'
import { resolveStructure } from './structure-library.js'

const EPSILON = 1e-6
const DEG = Math.PI / 180

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function polygonArea(points) {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    area += current[0] * next[1] - next[0] * current[1]
  }
  return Math.abs(area) / 2
}

function centroid(points) {
  let x = 0
  let y = 0
  for (const point of points) {
    x += point[0]
    y += point[1]
  }
  return [x / points.length, y / points.length]
}

function rect(x0, y0, x1, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
}

function matrixIdentity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
}

function matrixMultiply(left, right) {
  const out = new Array(16)
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      out[row * 4 + col] =
        left[row * 4] * right[col] +
        left[row * 4 + 1] * right[4 + col] +
        left[row * 4 + 2] * right[8 + col] +
        left[row * 4 + 3] * right[12 + col]
    }
  }
  return out
}

function rotationMatrix(axis, deg) {
  const length = Math.hypot(axis[0], axis[1], axis[2]) || 1
  const x = axis[0] / length
  const y = axis[1] / length
  const z = axis[2] / length
  const angle = deg * DEG
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const one = 1 - c
  return [
    c + x * x * one, x * y * one - z * s, x * z * one + y * s, 0,
    y * x * one + z * s, c + y * y * one, y * z * one - x * s, 0,
    z * x * one - y * s, z * y * one + x * s, c + z * z * one, 0,
    0, 0, 0, 1,
  ]
}

function hingeMatrix(origin, axis, deg) {
  const rotation = rotationMatrix(axis, deg)
  const [x, y, z] = origin
  rotation[3] = x - (rotation[0] * x + rotation[1] * y + rotation[2] * z)
  rotation[7] = y - (rotation[4] * x + rotation[5] * y + rotation[6] * z)
  rotation[11] = z - (rotation[8] * x + rotation[9] * y + rotation[10] * z)
  return rotation
}

function transformPoint(matrix, point) {
  const x = number(point[0])
  const y = number(point[1])
  const z = number(point[2])
  return [
    round(matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3], 4),
    round(matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7], 4),
    round(matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11], 4),
  ]
}

function smoothStep(value) {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

function stageProgress(stage, t) {
  if (!stage) return smoothStep(t)
  const span = stage.end - stage.start
  if (span <= EPSILON) return t >= stage.start ? 1 : 0
  return smoothStep((t - stage.start) / span)
}

function nodeMatrices(nodes, progress, stages) {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const stageMap = new Map((stages || []).map((stage) => [stage.id, stage]))
  const matrices = new Map()
  for (const node of nodes) {
    const parent = node.parentId ? matrices.get(node.parentId) : matrixIdentity()
    const parentMatrix = parent || matrixIdentity()
    if (!node.hinge) {
      matrices.set(node.id, parentMatrix)
      continue
    }
    const stage = stageMap.get(node.stage)
    const angle = node.targetDeg * stageProgress(stage, progress)
    matrices.set(node.id, matrixMultiply(parentMatrix, hingeMatrix(node.hinge.origin, node.hinge.axis, angle)))
  }
  return matrices
}

function worldPolygon(node, matrix) {
  return node.polygon.map((point) => transformPoint(matrix, point))
}

function bboxOfPolygons(polygons) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const polygon of polygons) {
    for (const point of polygon) {
      for (let axis = 0; axis < 3; axis += 1) {
        if (point[axis] < min[axis]) min[axis] = point[axis]
        if (point[axis] > max[axis]) max[axis] = point[axis]
      }
    }
  }
  if (!Number.isFinite(min[0])) return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] }
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] }
}

function makeMesh(nodes, matrices) {
  const vertices = []
  const faces = []
  for (const node of nodes) {
    const matrix = matrices.get(node.id) || matrixIdentity()
    const points = worldPolygon(node, matrix)
    const base = vertices.length
    for (const point of points) vertices.push(point)
    for (let index = 1; index < points.length - 1; index += 1) {
      faces.push([base, base + index, base + index + 1])
    }
  }
  const bbox = bboxOfPolygons(nodes.map((node) => worldPolygon(node, matrices.get(node.id) || matrixIdentity())))
  return {
    vertices,
    faces,
    bbox: { min: bbox.min, max: bbox.max },
    triangleCount: faces.length,
    vertexCount: vertices.length,
  }
}

/** 判断点是否在无限直线上，用于把折痕从刀线中扣除。 */
function pointOnLine(point, line) {
  const a = line[0]
  const b = line[1]
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length = Math.hypot(dx, dy)
  if (length < EPSILON) return false
  const distance = Math.abs((point[0] - a[0]) * dy - (point[1] - a[1]) * dx) / length
  return distance < 0.01
}

function pointProjection(point, line) {
  const a = line[0]
  const b = line[1]
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const lengthSq = dx * dx + dy * dy
  if (lengthSq < EPSILON) return 0
  return ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / Math.sqrt(lengthSq)
}

function subtractCreases(edge, creases) {
  const a = edge[0]
  const b = edge[1]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (length < EPSILON) return []
  const intervals = []
  for (const crease of creases) {
    if (!pointOnLine(a, crease) || !pointOnLine(b, crease)) continue
    const start = Math.max(0, Math.min(length, pointProjection(crease[0], edge)))
    const end = Math.max(0, Math.min(length, pointProjection(crease[1], edge)))
    if (Math.abs(end - start) < 0.01) continue
    intervals.push([Math.min(start, end), Math.max(start, end)])
  }
  if (intervals.length === 0) return [edge]
  intervals.sort((left, right) => left[0] - right[0])
  const merged = []
  for (const interval of intervals) {
    const last = merged[merged.length - 1]
    if (!last || interval[0] > last[1] + 0.01) merged.push(interval.slice())
    else last[1] = Math.max(last[1], interval[1])
  }
  const out = []
  let cursor = 0
  const direction = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  for (const [start, end] of merged) {
    if (start > cursor + 0.01) {
      out.push([
        [round(a[0] + direction[0] * cursor, 3), round(a[1] + direction[1] * cursor, 3)],
        [round(a[0] + direction[0] * start, 3), round(a[1] + direction[1] * start, 3)],
      ])
    }
    cursor = Math.max(cursor, end)
  }
  if (cursor < length - 0.01) {
    out.push([
      [round(a[0] + direction[0] * cursor, 3), round(a[1] + direction[1] * cursor, 3)],
      [round(b[0], 3), round(b[1], 3)],
    ])
  }
  return out
}

function styleSetup(spec) {
  const style = String(spec.style || 'rte')
  const family = spec.family === 'corrugated' || style === 'rsc' ? 'corrugated' : 'folding-carton'
  const corrugated = family === 'corrugated'
  const glueMm = corrugated ? clamp(spec.widthMm * 0.08, 25, 40) : clamp(spec.widthMm * 0.24, 11, 16)
  const tuckDepth = Math.max(8, spec.widthMm - 2 * spec.boardThicknessMm - 1.5)
  const lipDepth = corrugated ? 0 : clamp(spec.widthMm * 0.18, 8, 14)
  const dustDepth = corrugated ? spec.widthMm / 2 : spec.widthMm * 0.8
  const majorDepth = corrugated ? spec.widthMm / 2 : tuckDepth
  const minorDepth = spec.widthMm / 2
  return {
    style,
    family,
    corrugated,
    glueMm: round(glueMm, 2),
    tuckDepth: round(tuckDepth, 2),
    lipDepth: round(lipDepth, 2),
    dustDepth: round(dustDepth, 2),
    majorDepth: round(majorDepth, 2),
    minorDepth: round(minorDepth, 2),
    tuckTopPanel: style === 'rte' ? 'back' : 'front',
    tuckBottomPanel: 'front',
  }
}


/** 用结构库解析出的毫米参数覆盖 styleSetup 的兜底值。 */
function applyStructureParams(setup, params, spec) {
  if (!params || typeof params !== 'object') return setup
  if (Number.isFinite(params.glueWidthMm) && params.glueWidthMm > 0) setup.glueMm = round(params.glueWidthMm, 2)
  if (Number.isFinite(params.tuckDepthMm) && params.tuckDepthMm > 0) setup.tuckDepth = round(params.tuckDepthMm, 2)
  if (Number.isFinite(params.lipDepthMm) && params.lipDepthMm > 0) setup.lipDepth = round(params.lipDepthMm, 2)
  if (Number.isFinite(params.dustDepthMm) && params.dustDepthMm > 0) setup.dustDepth = round(params.dustDepthMm, 2)
  if (Number.isFinite(params.majorDepthMm) && params.majorDepthMm > 0) setup.majorDepth = round(params.majorDepthMm, 2)
  if (Number.isFinite(params.minorDepthMm) && params.minorDepthMm > 0) setup.minorDepth = round(params.minorDepthMm, 2)
  setup.glueCornerCut = round(params.glueCornerCutMm || 0, 2)
  setup.majorChamfer = round(params.majorChamferMm || 0, 2)
  setup.majorShoulderInset = round(params.majorShoulderInsetMm || 0, 2)
  setup.dustInset = round(params.dustInsetMm || 0, 2)
  setup.dustChamfer = round(params.dustChamferMm || 0, 2)
  setup.dustClearance = round(params.dustClearanceMm || 0, 2)
  setup.lipWidth = round(params.lipWidthMm || 0, 2)
  setup.lipCorner = round(params.lipCornerMm || 0, 2)
  setup.lipFoldDeg = Number(params.lipFoldDeg) || 90
  setup.minorInset = round(params.minorInsetMm || 0, 2)
  setup.flapGap = round(params.flapGapMm || 0, 2)
  setup.wallCornerRelief = round(params.wallCornerReliefMm || 0, 2)
  return setup
}

function colorFor(kind) {
  return PANEL_COLORS[kind] || PANEL_COLORS.panel
}

/** 浅盘 / 托盘：底板 + 四片墙，一体成型，用于展示托盘、抽屉内衬或天地盖地盒。 */
function buildTrayBox(spec, catalog, warnings, structure) {
  const L = round(spec.lengthMm, 3)
  const W = round(spec.widthMm, 3)
  const D = round(spec.depthMm, 3)
  const t = number(spec.boardThicknessMm, 0.4)
  const nodes = []
  const labels = []
  labels.push({ x: round(L / 2, 2), y: round(W / 2, 2), text: '底板 ' + L + '×' + W, size: 3.2, weight: 600, anchor: 'middle' })
  nodes.push({
    id: 'base', name: '底板', parentId: null, kind: 'panel', role: 'base',
    polygon: rect(0, 0, L, W), hinge: null, targetDeg: 0, stage: 'base',
    color: PANEL_COLORS.panel, opacity: 1,
  })
  const wallDefinitions = [
    { id: 'front-wall', name: '前墙', role: 'front-wall', polygon: rect(0, -D, L, 0), hinge: { origin: [0, 0, 0], axis: [1, 0, 0] }, targetDeg: -90, stage: 'walls-front-back', color: PANEL_COLORS.panel },
    { id: 'back-wall', name: '后墙', role: 'back-wall', polygon: rect(0, W, L, W + D), hinge: { origin: [0, W, 0], axis: [1, 0, 0] }, targetDeg: 90, stage: 'walls-front-back', color: PANEL_COLORS.panel },
    { id: 'left-wall', name: '左墙', role: 'left-wall', polygon: rect(-D, 0, 0, W), hinge: { origin: [0, 0, 0], axis: [0, 1, 0] }, targetDeg: 90, stage: 'walls-left-right', color: PANEL_COLORS.panel },
    { id: 'right-wall', name: '右墙', role: 'right-wall', polygon: rect(L, 0, L + D, W), hinge: { origin: [L, 0, 0], axis: [0, 1, 0] }, targetDeg: -90, stage: 'walls-left-right', color: PANEL_COLORS.panel },
  ]
  const creaseLines = []
  for (const wall of wallDefinitions) {
    const crease = wall.role === 'front-wall' || wall.role === 'back-wall'
      ? [[0, wall.role === 'front-wall' ? 0 : W], [L, wall.role === 'front-wall' ? 0 : W]]
      : [[wall.role === 'left-wall' ? 0 : L, 0], [wall.role === 'left-wall' ? 0 : L, W]]
    creaseLines.push(crease)
    nodes.push({
      id: wall.id, name: wall.name, parentId: 'base', kind: 'panel', role: wall.role,
      polygon: wall.polygon, hinge: { origin: wall.hinge.origin, axis: wall.hinge.axis },
      targetDeg: wall.targetDeg, stage: wall.stage, color: wall.color, opacity: 1, creaseLine: crease,
    })
    const center = centroid(wall.polygon)
    labels.push({ x: round(center[0], 2), y: round(center[1], 2), text: wall.name, size: 3, weight: 600, anchor: 'middle' })
  }
  const stageDefinitions = [
    { id: 'walls-front-back', label: '前后墙折起', start: 0, end: 0.55, description: '前后墙沿底部压痕折起 90°，形成托盘的长边。', nodeIds: ['front-wall', 'back-wall'] },
    { id: 'walls-left-right', label: '左右墙折起', start: 0.55, end: 1, description: '左右墙折起 90°，与前后墙围成开口浅盘。', nodeIds: ['left-wall', 'right-wall'] },
  ]
  // base 不参与折叠；保留 stage 名方便预览降级。
  const finalMatrices = nodeMatrices(nodes, 1, stageDefinitions)
  const finalPolygons = nodes.map((node) => worldPolygon(node, finalMatrices.get(node.id) || matrixIdentity()))
  const foldedBBox = bboxOfPolygons(finalPolygons)
  const mesh = makeMesh(nodes, finalMatrices)
  const cuts = []
  const creases = creaseLines.slice()
  for (const node of nodes) {
    const polygon = node.polygon
    for (let index = 0; index < polygon.length; index += 1) {
      const edge = [polygon[index], polygon[(index + 1) % polygon.length]]
      const remaining = subtractCreases(edge, creases)
      for (const segment of remaining) {
        if (Math.hypot(segment[1][0] - segment[0][0], segment[1][1] - segment[0][1]) > 0.05) cuts.push({ points: segment, kind: 'cut' })
      }
    }
  }
  const flatMinX = -D
  const flatMinY = -D
  const flatWidth = L + 2 * D
  const flatHeight = W + 2 * D
  const bleed = number(spec.bleedMm, 3)
  const paths = [
    ...cuts.map((cut, index) => ({ points: cut.points, kind: 'cut', label: index === 0 ? '刀线' : '' })),
    ...creases.map((crease, index) => ({ points: crease, kind: 'crease', label: '压痕 ' + (index + 1) })),
    { points: rect(flatMinX - bleed, flatMinY - bleed, L + D + bleed, W + D + bleed), kind: 'bleed', closed: true, label: '出血线 ' + bleed + ' mm' },
  ]
  const baseArea = L * W
  const wallArea = 2 * L * D + 2 * W * D
  const dielineArea = baseArea + wallArea
  const flat = {
    widthMm: round(flatWidth, 2), heightMm: round(flatHeight, 2), minX: flatMinX, minY: flatMinY,
    paths, labels,
    dims: [
      { x1: flatMinX, y1: flatMinY, x2: L + D, y2: flatMinY, offset: -10, text: '展开宽 ' + round(flatWidth, 1), orientation: 'h' },
      { x1: flatMinX, y1: flatMinY, x2: flatMinX, y2: W + D, offset: -12, text: '展开高 ' + round(flatHeight, 1), orientation: 'v' },
      { x1: 0, y1: 0, x2: L, y2: 0, offset: 6, text: 'L ' + L, orientation: 'h' },
      { x1: 0, y1: 0, x2: 0, y2: W, offset: 6, text: 'W ' + W, orientation: 'v' },
    ],
    bleedOutline: rect(flatMinX - bleed, flatMinY - bleed, L + D + bleed, W + D + bleed),
    metrics: { dielineAreaMm2: round(dielineArea, 2), boardAreaMm2: round(flatWidth * flatHeight, 2), printableAreaMm2: round(dielineArea, 2), glueAreaMm2: 0, panelCount: 5 },
  }
  return {
    style: 'tray', styleName: '浅盘 / 托盘', styleCode: 'TRAY', family: 'folding-carton', closure: 'open', tuck: 'none', structure,
    dimensions: { lengthMm: L, widthMm: W, depthMm: D, boardThicknessMm: t, innerLengthMm: round(L - 2 * t, 2), innerWidthMm: round(W - 2 * t, 2), innerDepthMm: round(D - t, 2), sizeBasis: spec.sizeBasis || 'outside', inputLengthMm: spec.inputLengthMm || L, inputWidthMm: spec.inputWidthMm || W, inputDepthMm: spec.inputDepthMm || D, outerEnvelopeMm: { lengthMm: round(foldedBBox.size[0] + t, 2), depthMm: round(foldedBBox.size[1] + t, 2), widthMm: round(foldedBBox.size[2] + t, 2) } },
    board: { id: spec.boardId, name: spec.boardName, family: spec.family, gsm: spec.boardGsm, caliperMm: t },
    flat,
    fold: {
      nodes, stages: stageDefinitions,
      foldedBBox: { min: foldedBBox.min, max: foldedBBox.max, size: foldedBBox.size },
      notes: ['浅盘为开口结构，四墙折起后无顶盖；适合展示托盘、抽屉内衬或天地盖地盒。', '折合为刚体运动学示意；墙角间隙与纸厚相关，批量前需首件试折。'],
    },
    mesh,
    nestingPolygons: nodes.map((node) => node.polygon),
    metrics: { flatWidthMm: flatWidth, flatHeightMm: flatHeight, foldedSizeMm: foldedBBox.size, nodeCount: nodes.length, cutSegments: cuts.length, creaseSegments: creases.length, dielineAreaMm2: dielineArea },
    warnings,
  }
}

/** 生成一个盒型的盒身 + 上下闭合结构。 */
export function buildBox(spec, catalog) {
  if (spec.family === 'flexible') return buildPouch(spec)
  if (['commercial', 'label'].includes(spec.family)) return buildFlatProduct(spec, catalog)
  const warnings = []
  const structure = resolveStructure(spec, catalog)
  for (const warning of structure.warnings || []) warnings.push(warning)
  const setup = styleSetup(spec)
  applyStructureParams(setup, structure.params || {}, spec)
  if (setup.style === 'tray') return buildTrayBox(spec, catalog, warnings, structure)
  const L = round(spec.lengthMm, 3)
  const W = round(spec.widthMm, 3)
  const D = round(spec.depthMm, 3)
  const boardThickness = number(spec.boardThicknessMm, 0.4)
  const totalWidth = round(2 * L + 2 * W + setup.glueMm, 3)
  const nodes = []
  const cuts = []
  const creases = []
  const labels = []
  const dims = []

  const bodyDefinitions = [
    { id: 'front', name: '正面', role: 'front', width: L, x0: 0, parentId: null },
    { id: 'right', name: '右侧面', role: 'right', width: W, x0: L, parentId: 'front' },
    { id: 'back', name: '背面', role: 'back', width: L, x0: L + W, parentId: 'right' },
    { id: 'left', name: '左侧面', role: 'left', width: W, x0: 2 * L + W, parentId: 'back' },
    { id: 'glue', name: '粘口', role: 'glue', width: setup.glueMm, x0: 2 * L + 2 * W, parentId: 'left' },
  ]

  for (const def of bodyDefinitions) {
    const polygon = def.role === 'glue' && setup.glueCornerCut > 0
      ? [[def.x0, 0], [def.x0 + def.width - setup.glueCornerCut, 0], [def.x0 + def.width, setup.glueCornerCut], [def.x0 + def.width, D - setup.glueCornerCut], [def.x0 + def.width - setup.glueCornerCut, D], [def.x0, D]]
      : rect(def.x0, 0, def.x0 + def.width, D)
    const node = {
      id: def.id,
      name: def.name,
      parentId: def.parentId,
      kind: def.role === 'glue' ? 'glue' : 'panel',
      role: def.role,
      polygon,
      hinge: def.parentId ? { origin: [round(def.x0, 3), 0, 0], axis: [0, 1, 0] } : null,
      targetDeg: def.parentId ? -90 : 0,
      stage: 'body',
      color: colorFor(def.role === 'glue' ? 'glue' : 'panel'),
      opacity: 1,
    }
    if (def.parentId) node.creaseLine = [[def.x0, 0], [def.x0, D]]
    nodes.push(node)
    const center = centroid(polygon)
    labels.push({ x: round(center[0], 2), y: round(center[1], 2), text: def.name, size: 3.2, weight: 600, anchor: 'middle' })
  }

  const addFlap = (definition) => {
    const { id, name, parentId, role, kind, polygon, targetDeg, stage, creaseLine } = definition
    const node = {
      id,
      name,
      parentId,
      kind,
      role,
      polygon,
      hinge: { origin: [round(creaseLine[0][0], 3), round(creaseLine[0][1], 3), 0], axis: [1, 0, 0] },
      targetDeg,
      stage,
      color: colorFor(kind === 'panel' ? 'panel' : kind),
      opacity: 1,
      creaseLine,
    }
    nodes.push(node)
    const center = centroid(polygon)
    labels.push({ x: round(center[0], 2), y: round(kind === 'lip' ? creaseLine[0][1] + (role.startsWith('top') ? 1 : -2) * setup.lipDepth / 4 : center[1], 2), text: name, size: 2.8, weight: 500, anchor: 'middle' })
    return node
  }

  const addDust = (panel, side) => {
    const parent = bodyDefinitions.find((def) => def.id === panel)
    if (!parent) return
    const inset = setup.dustInset > 0 ? Math.min(setup.dustInset, parent.width * 0.16) : parent.width * 0.06
    const isTop = side === 'top'
    const yBase = isTop ? D : 0
    const yFar = isTop ? D + setup.dustDepth : -setup.dustDepth
    const x0 = parent.x0 + inset
    const x1 = parent.x0 + parent.width - inset
    const chamfer = setup.dustChamfer > 0 ? Math.min(setup.dustChamfer, parent.width * 0.1) : Math.min(4, parent.width * 0.08)
    const polygon = isTop
      ? [[x0, yBase], [x1, yBase], [x1 - chamfer, yFar], [x0 + chamfer, yFar]]
      : [[x0 + chamfer, yFar], [x1 - chamfer, yFar], [x1, yBase], [x0, yBase]]
    addFlap({
      id: side + '-dust-' + panel,
      name: (isTop ? '上' : '下') + '防尘翼',
      parentId: panel,
      role: side + '-dust',
      kind: 'dust',
      polygon,
      targetDeg: isTop ? 90 : -90,
      stage: side + '-dust',
      creaseLine: [[x0, yBase], [x1, yBase]],
    })
  }

  const addMajor = (panel, side, options = {}) => {
    const parent = bodyDefinitions.find((def) => def.id === panel)
    if (!parent) return null
    const isTop = side === 'top'
    const yBase = isTop ? D : 0
    const depth = options.depth ?? setup.tuckDepth
    const chamfer = setup.corrugated ? Math.min(2, depth * 0.08) : Math.min(setup.majorChamfer || 3, depth * 0.12)
    const shoulder = setup.majorShoulderInset > 0 ? Math.min(setup.majorShoulderInset, parent.width * 0.1) : 0
    const x0 = parent.x0 + shoulder
    const x1 = parent.x0 + parent.width - shoulder
    const yFar = isTop ? yBase + depth : yBase - depth
    const polygon = isTop
      ? [[x0, yBase], [x1, yBase], [x1 - chamfer, yFar], [x0 + chamfer, yFar]]
      : [[x0 + chamfer, yFar], [x1 - chamfer, yFar], [x1, yBase], [x0, yBase]]
    const node = addFlap({
      id: side + '-major-' + panel,
      name: (isTop ? '上' : '下') + (setup.corrugated ? '主摇盖' : '插口主翼'),
      parentId: panel,
      role: side + '-major',
      kind: 'major',
      polygon,
      targetDeg: isTop ? 90 : -90,
      stage: side + (setup.style === 'fol' && panel === 'front' ? '-outer' : '-major'),
      creaseLine: [[x0, yBase], [x1, yBase]],
    })
    return { node, x0: x0 + chamfer, x1: x1 - chamfer, yBase, yFar, isTop, depth }
  }

  const addMinor = (panel, side) => {
    const parent = bodyDefinitions.find((def) => def.id === panel)
    if (!parent) return
    const isTop = side === 'top'
    const yBase = isTop ? D : 0
    const depth = Math.min(setup.minorDepth, W * 0.5)
    const yFar = isTop ? yBase + depth : yBase - depth
    const inset = setup.minorInset > 0 ? Math.min(setup.minorInset, parent.width * 0.12) : parent.width * 0.04
    const chamfer = Math.min(2, depth * 0.08)
    const x0 = parent.x0 + inset
    const x1 = parent.x0 + parent.width - inset
    const shoulder = isTop ? yFar - chamfer : yFar + chamfer
    const polygon = [[x0, yBase], [x1, yBase], [x1, shoulder], [x1 - chamfer, yFar], [x0 + chamfer, yFar], [x0, shoulder]]
    addFlap({
      id: side + '-minor-' + panel,
      name: (isTop ? '上' : '下') + '短摇盖',
      parentId: panel,
      role: side + '-minor',
      kind: 'minor',
      polygon,
      targetDeg: isTop ? 90 : -90,
      stage: side + '-minor',
      creaseLine: [[parent.x0 + inset, yBase], [parent.x0 + parent.width - inset, yBase]],
    })
  }

  const addLip = (major, side) => {
    if (!major || setup.corrugated) return
    const isTop = side === 'top'
    const maxWidth = Math.max(1, (major.x1 - major.x0) - 2 * setup.lipCorner)
    const width = Math.max(1, Math.min(setup.lipWidth > 0 ? setup.lipWidth : (major.x1 - major.x0) * 0.72, maxWidth))
    const center = (major.x0 + major.x1) / 2
    const x0 = center - width / 2
    const x1 = center + width / 2
    const yBase = major.yFar
    const yFar = isTop ? yBase + setup.lipDepth : yBase - setup.lipDepth
    const corner = Math.min(setup.lipCorner, width * 0.12, setup.lipDepth * 0.35)
    const notchWidth = Math.min(8, width * 0.18)
    const notchDepth = Math.min(2.4, setup.lipDepth * 0.22)
    const xn0 = center - notchWidth / 2
    const xn1 = center + notchWidth / 2
    const polygon = isTop
      ? [[x0, yBase], [x1, yBase], [x1, yFar + (isTop ? -corner : corner)], [x1 - corner, yFar], [xn1, yFar], [xn1, yFar - notchDepth], [xn0, yFar - notchDepth], [xn0, yFar], [x0 + corner, yFar], [x0, yFar + (isTop ? -corner : corner)]]
      : [[x0, yBase], [x1, yBase], [x1, yFar + (isTop ? -corner : corner)], [x1 - corner, yFar], [xn1, yFar], [xn1, yFar + notchDepth], [xn0, yFar + notchDepth], [xn0, yFar], [x0 + corner, yFar], [x0, yFar + (isTop ? -corner : corner)]]
    addFlap({
      id: side + '-lip',
      name: isTop ? '上插舌' : '下插舌',
      parentId: major.node.id,
      role: side + '-lip',
      kind: 'lip',
      polygon,
      targetDeg: isTop ? setup.lipFoldDeg : -setup.lipFoldDeg,
      stage: side + '-lip',
      creaseLine: [[x0, yBase], [x1, yBase]],
    })
  }

  if (setup.corrugated) {
    for (const side of setup.style === 'hsc' ? ['bottom'] : ['bottom', 'top']) {
      addMajor('back', side, { depth: setup.majorDepth })
      addMajor('front', side, { depth: setup.majorDepth })
      addMinor('left', side)
      addMinor('right', side)
    }
  } else if (setup.style !== 'sleeve') {
    const topMajor = addMajor(setup.tuckTopPanel, 'top')
    addLip(topMajor, 'top')
    const bottomMajor = addMajor(setup.tuckBottomPanel, 'bottom')
    addLip(bottomMajor, 'bottom')
    addDust('left', 'top')
    addDust('right', 'top')
    addDust('left', 'bottom')
    addDust('right', 'bottom')
  }

  const stageDefinitions = []
  if (setup.style === 'sleeve') {
    stageDefinitions.push({ id: 'body', label: '盒身成型', start: 0, end: 1, description: '四片盒身沿竖向压痕折起，粘口内折贴合，形成上下开口的封套。' })
  } else if (setup.corrugated) {
    stageDefinitions.push({ id: 'body', label: '箱身成型', start: 0, end: 0.32, description: '四片箱身沿竖向压痕折起，接舌贴合，形成开口箱体。' })
    const ends = setup.style === 'hsc' ? ['bottom'] : ['bottom', 'top']
    const overlap = setup.style === 'fol'
    const interval = 0.68 / ends.length / (overlap ? 3 : 2)
    let start = 0.32
    for (const side of ends) {
      const end = side === 'bottom' ? '底部' : '顶部'
      const stages = [['minor', '短摇盖'], ['major', overlap ? '内主摇盖' : '主摇盖']]
      if (overlap) stages.push(['outer', '外主摇盖'])
      for (const [key, title] of stages) {
        stageDefinitions.push({ id: side + '-' + key, label: end + title, start, end: round(start + interval, 6), description: end + title + '向内折 90°。' })
        start = round(start + interval, 6)
      }
    }
    stageDefinitions.at(-1).end = 1
  } else {
    stageDefinitions.push({ id: 'body', label: '盒身折合', start: 0, end: 0.3, description: '四片盒身沿竖向压痕依次折起，粘口内折贴合正面，形成开口盒体。' })
    stageDefinitions.push({ id: 'bottom-dust', label: '底部防尘翼', start: 0.3, end: 0.42, description: '左右防尘翼向内折 90°，先封住底部两侧。' })
    stageDefinitions.push({ id: 'bottom-lip', label: '预折下插舌', start: 0.42, end: 0.48, description: '下插舌相对主翼内折 90°。' })
    stageDefinitions.push({ id: 'bottom-major', label: '底部主翼', start: 0.48, end: 0.62, description: '主翼带动已预折的插舌进入盒内。' })
    stageDefinitions.push({ id: 'top-dust', label: '顶部防尘翼', start: 0.62, end: 0.74, description: '左右防尘翼向内折。' })
    stageDefinitions.push({ id: 'top-lip', label: '预折上插舌', start: 0.74, end: 0.82, description: '上插舌相对主翼内折 90°。' })
    stageDefinitions.push({ id: 'top-major', label: '顶部主翼', start: 0.82, end: 1, description: '主翼带动插舌封合盒顶。' })
  }

  const stageIds = new Set(stageDefinitions.map((stage) => stage.id))
  for (const node of nodes) {
    if (!stageIds.has(node.stage)) {
      node.stage = setup.style === 'sleeve' ? 'body' : 'body'
    }
  }
  for (const stage of stageDefinitions) {
    stage.nodeIds = nodes.filter((node) => node.stage === stage.id).map((node) => node.id)
  }

  // 折合状态：t=1 用于包围盒校验与三角网格导出。
  const finalMatrices = nodeMatrices(nodes, 1, stageDefinitions)
  const finalPolygons = nodes.map((node) => worldPolygon(node, finalMatrices.get(node.id) || matrixIdentity()))
  const foldedBBox = bboxOfPolygons(finalPolygons)
  const mesh = makeMesh(nodes, finalMatrices)

  // 折痕：每个子节点的 creaseLine；刀线：所有非折痕边。
  for (const node of nodes) {
    if (node.creaseLine) creases.push(node.creaseLine)
  }
  for (const node of nodes) {
    const polygon = node.polygon
    for (let index = 0; index < polygon.length; index += 1) {
      const edge = [polygon[index], polygon[(index + 1) % polygon.length]]
      const remaining = subtractCreases(edge, creases)
      for (const segment of remaining) {
        if (Math.hypot(segment[1][0] - segment[0][0], segment[1][1] - segment[0][1]) > 0.05) cuts.push({ points: segment, kind: 'cut' })
      }
    }
  }

  const minX = 0
  const maxX = totalWidth
  const heights = nodes.flatMap(node => node.polygon.map(point => point[1]))
  const minY = Math.min(...heights)
  const maxY = Math.max(...heights)
  const flatWidth = maxX - minX
  const flatHeight = maxY - minY
  const bleed = number(spec.bleedMm, 3)
  const paths = [
    ...cuts.map((cut, index) => ({ points: cut.points, kind: 'cut', label: index === 0 ? '刀线' : '' })),
    ...creases.map((crease, index) => ({ points: crease, kind: 'crease', label: '压痕 ' + (index + 1) })),
    { points: rect(minX - bleed, minY - bleed, maxX + bleed, maxY + bleed), kind: 'bleed', closed: true, label: '出血线 ' + bleed + ' mm' },
  ]
  const dielineAreaMm2 = round(nodes.reduce((sum, node) => sum + polygonArea(node.polygon), 0), 2)
  const glueAreaMm2 = round(polygonArea(nodes.find((node) => node.id === 'glue').polygon), 2)
  const flat = {
    widthMm: round(flatWidth, 2),
    heightMm: round(flatHeight, 2),
    minX,
    minY,
    paths,
    labels,
    dims: [
      { x1: minX, y1: minY, x2: maxX, y2: minY, offset: -10, text: '展开宽 ' + round(flatWidth, 1), orientation: 'h' },
      { x1: minX, y1: minY, x2: minX, y2: maxY, offset: -12, text: '展开高 ' + round(flatHeight, 1), orientation: 'v' },
      { x1: 0, y1: 0, x2: L, y2: 0, offset: 6, text: 'L ' + L, orientation: 'h' },
      { x1: 0, y1: 0, x2: 0, y2: D, offset: 6, text: 'D ' + D, orientation: 'v' },
      { x1: L, y1: 0, x2: L + W, y2: 0, offset: 6, text: 'W ' + W, orientation: 'h' },
      { x1: 2 * L + 2 * W, y1: D, x2: maxX, y2: D, offset: 12, text: String(setup.glueMm), orientation: 'h' },
      ...(setup.style === 'sleeve' ? [] : [{
        x1: 0, y1: 0, x2: 0, y2: -(setup.corrugated ? setup.majorDepth : setup.tuckDepth),
        offset: -22, text: String(setup.corrugated ? setup.majorDepth : setup.tuckDepth), orientation: 'v',
      }]),
    ],
    bleedOutline: rect(minX - bleed, minY - bleed, maxX + bleed, maxY + bleed),
    metrics: {
      dielineAreaMm2,
      boardAreaMm2: round(flatWidth * flatHeight, 2),
      printableAreaMm2: round(dielineAreaMm2 - glueAreaMm2, 2),
      glueAreaMm2,
      panelCount: bodyDefinitions.length,
    },
  }

  const styleNames = { rte: '反向插口盒', ste: '正向插口盒', sleeve: '封套 / 套筒', rsc: '瓦楞开槽箱（RSC）' }
  const styleCodes = { rte: 'RTE', ste: 'STE', sleeve: 'SLEEVE', rsc: 'RSC' }
  return {
    style: setup.style,
    styleName: styleNames[setup.style] || spec.styleName || setup.style,
    styleCode: styleCodes[setup.style] || spec.styleCode || setup.style.toUpperCase(),
    family: setup.family,
    closure: setup.style === 'sleeve' ? 'open' : (setup.corrugated ? 'slotted' : 'tuck'),
    tuck: setup.style === 'rte' ? 'reverse' : (setup.style === 'ste' ? 'straight' : 'none'),
    structure,
    dimensions: {
      lengthMm: L,
      widthMm: W,
      depthMm: D,
      boardThicknessMm: boardThickness,
      innerLengthMm: round(L - 2 * boardThickness, 2),
      innerWidthMm: round(W - 2 * boardThickness, 2),
      innerDepthMm: round(D - 2 * boardThickness, 2),
      sizeBasis: spec.sizeBasis || 'outside',
      inputLengthMm: spec.inputLengthMm || L,
      inputWidthMm: spec.inputWidthMm || W,
      inputDepthMm: spec.inputDepthMm || D,
      outerEnvelopeMm: {
        lengthMm: round(foldedBBox.size[0] + boardThickness, 2),
        depthMm: round(foldedBBox.size[1] + boardThickness, 2),
        widthMm: round(foldedBBox.size[2] + boardThickness, 2),
      },
    },
    board: {
      id: spec.boardId,
      name: spec.boardName,
      family: setup.family,
      gsm: spec.boardGsm,
      caliperMm: boardThickness,
    },
    flat,
    fold: {
      nodes,
      stages: stageDefinitions,
      foldedBBox: { min: foldedBBox.min, max: foldedBBox.max, size: foldedBBox.size },
      notes: [
        '折叠为刚体运动学示意，含纸厚间隙近似；不含纸张回弹、压痕恢复与粘胶固化。',
        '插舌/防尘翼与纸厚、压痕位置相关，批量前需首件试折。',
      ],
    },
    mesh,
    nestingPolygons: nodes.map((node) => node.polygon),
    metrics: {
      flatWidthMm: flatWidth,
      flatHeightMm: flatHeight,
      foldedSizeMm: foldedBBox.size,
      nodeCount: nodes.length,
      cutSegments: cuts.length,
      creaseSegments: creases.length,
      dielineAreaMm2,
    },
    warnings,
  }
}

export default { buildBox }
