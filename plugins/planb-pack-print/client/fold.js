/**
 * 折叠树解析与刚体折叠变换。
 *
 * 语义与 host/contracts.js 一致：每个 FoldNode.polygon 是平面展开坐标，根节点
 * transform = I；子节点 T = parentT × R(hinge.origin, hinge.axis, angle)，angle 由
 * targetDeg 按 stage 的 start/end 补间（smoothstep），右手定则、轴为平面坐标轴。
 * 只做矩运动学，不含纸张回弹、压痕恢复与碰撞检测，因此折叠进度可以任意取 t∈[0,1]。
 * 本模块是纯函数（不依赖 DOM），既给 viewer3d 每帧计算，也供 Node 自检脚本直接 import。
 */

export const EPSILON = 1e-6

/** 阶段 id 缺少 label 时的中文兜底；顺序与 host/contracts.js 的 STAGE 一致。 */
export const STAGE_LABELS = {
  body: '盒身成型',
  'bottom-minor': '底部小翼',
  'bottom-major': '底部主翼',
  'bottom-dust': '底部防尘翼',
  'bottom-tuck': '底部插舌',
  'bottom-lip': '底部锁扣',
  'top-minor': '顶部小翼',
  'top-major': '顶部主翼',
  'top-dust': '顶部防尘翼',
  'top-tuck': '顶部插舌',
  'top-lip': '顶部锁扣',
}

function finiteNumber(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value
}

function textValue(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function asVector(value) {
  if (!Array.isArray(value) || value.length < 3) return null
  const x = Number(value[0])
  const y = Number(value[1])
  const z = Number(value[2])
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null
  return [x, y, z]
}

function normalizeAxis(axis) {
  const vector = asVector(axis)
  if (!vector) return null
  const length = Math.hypot(vector[0], vector[1], vector[2])
  if (length < EPSILON) return null
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}

export function smoothStep(value) {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}

// 4×4 矩阵按行主序平铺：point 为列向量，v' = M · v。
export function identityMatrix() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
}

export function multiplyMatrix(left, right) {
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

/** 绕 unitAxis 旋转 deg 度（右手定则）的旋转矩阵。 */
export function rotationMatrix(unitAxis, deg) {
  const angle = (finiteNumber(deg, 0) * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const one = 1 - cos
  const [x, y, z] = unitAxis
  return [
    cos + x * x * one, x * y * one - z * sin, x * z * one + y * sin, 0,
    y * x * one + z * sin, cos + y * y * one, y * z * one - x * sin, 0,
    z * x * one - y * sin, z * y * one + x * sin, cos + z * z * one, 0,
    0, 0, 0, 1,
  ]
}

/** 绕 hingePoint 旋转的局部门阵：T(point) × R(axis, deg) × T(-point)。 */
export function hingeMatrix(origin, unitAxis, deg) {
  if (!origin || !unitAxis) return identityMatrix()
  const rotation = rotationMatrix(unitAxis, deg)
  const [x, y, z] = origin
  // 展开成平移 × 旋转 × 反向平移，避免额外的矩阵乘法分配。
  rotation[3] = x - (rotation[0] * x + rotation[1] * y + rotation[2] * z)
  rotation[7] = y - (rotation[4] * x + rotation[5] * y + rotation[6] * z)
  rotation[11] = z - (rotation[8] * x + rotation[9] * y + rotation[10] * z)
  return rotation
}

export function transformPoint(matrix, point) {
  const x = Number(point[0]) || 0
  const y = Number(point[1]) || 0
  const z = Number(point[2]) || 0
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z + matrix[3],
    matrix[4] * x + matrix[5] * y + matrix[6] * z + matrix[7],
    matrix[8] * x + matrix[9] * y + matrix[10] * z + matrix[11],
  ]
}

/** 只旋转方向向量，忽略平移；用于法线与铰链轴。 */
export function transformDirection(matrix, vector) {
  const x = Number(vector[0]) || 0
  const y = Number(vector[1]) || 0
  const z = Number(vector[2]) || 0
  return [
    matrix[0] * x + matrix[1] * y + matrix[2] * z,
    matrix[4] * x + matrix[5] * y + matrix[6] * z,
    matrix[8] * x + matrix[9] * y + matrix[10] * z,
  ]
}

function normalizePolygon(polygon) {
  if (!Array.isArray(polygon)) return null
  const points = []
  for (const item of polygon) {
    if (!Array.isArray(item) || item.length < 2) continue
    const x = Number(item[0])
    const y = Number(item[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const z = Number(item[2])
    points.push([x, y, Number.isFinite(z) ? z : 0])
  }
  if (points.length < 3) return null
  return points
}

function normalizeNode(rawNode, index) {
  if (!rawNode || typeof rawNode !== 'object') return null
  const id = textValue(rawNode.id) || 'node-' + (index + 1)
  const polygon = normalizePolygon(rawNode.polygon)
  if (!polygon) return null
  const hinge = rawNode.hinge && typeof rawNode.hinge === 'object' ? rawNode.hinge : null
  const origin = hinge ? asVector(hinge.origin) : null
  const axis = hinge ? normalizeAxis(hinge.axis) : null
  return {
    id,
    name: textValue(rawNode.name) || id,
    parentId: rawNode.parentId == null ? null : textValue(rawNode.parentId) || null,
    kind: textValue(rawNode.kind) || 'panel',
    role: textValue(rawNode.role) || '',
    polygon,
    hinge: origin && axis ? { origin, axis } : null,
    targetDeg: finiteNumber(rawNode.targetDeg, 0),
    stage: textValue(rawNode.stage),
    color: textValue(rawNode.color),
    opacity: finiteNumber(rawNode.opacity, 1),
    parentIndex: -1,
    order: index,
    stageRef: null,
    stageName: '',
  }
}

function normalizeStages(rawStages) {
  const entries = []
  if (!Array.isArray(rawStages)) return entries
  let rawMax = 0
  for (const rawStage of rawStages) {
    if (!rawStage || typeof rawStage !== 'object') continue
    const rawStart = finiteNumber(rawStage.start, 0)
    const rawEnd = finiteNumber(rawStage.end, 1)
    entries.push({ rawStage, rawStart, rawEnd })
    rawMax = Math.max(rawMax, rawStart, rawEnd)
  }
  // 契约只约定 start/end 是数字；宿主可能用 0–1 或 0–100 两种刻度，这里按最大值自适应。
  const scale = rawMax > 1.0001 ? 100 : 1
  const stages = []
  for (const { rawStage, rawStart, rawEnd } of entries) {
    const start = clamp01(rawStart / scale)
    let end = clamp01(rawEnd / scale)
    if (end < start) end = start
    const id = textValue(rawStage.id) || 'stage-' + (stages.length + 1)
    stages.push({
      id,
      label: textValue(rawStage.label) || STAGE_LABELS[id] || id,
      start,
      end,
      description: textValue(rawStage.description),
      nodeIds: Array.isArray(rawStage.nodeIds) ? rawStage.nodeIds.map((item) => textValue(item)).filter(Boolean) : [],
    })
  }
  stages.sort((left, right) => left.start - right.start || left.end - right.end)
  return stages
}

/** 把契约里的 fold 对象收敛成可计算的折叠模型；节点不足或环引用时返回 null。 */
export function buildFoldModel(rawFold) {
  const fold = rawFold && typeof rawFold === 'object' ? rawFold : null
  if (!fold || !Array.isArray(fold.nodes)) return null
  const nodes = []
  for (let index = 0; index < fold.nodes.length; index += 1) {
    const node = normalizeNode(fold.nodes[index], index)
    if (node) nodes.push(node)
  }
  if (nodes.length === 0) return null
  const byId = new Map()
  for (const node of nodes) {
    if (!byId.has(node.id)) byId.set(node.id, node)
  }
  // 父节点必须先于子节点；契约要求如此，但坏数据下按深度重排而不是直接失败。
  for (const node of nodes) {
    if (node.parentId && byId.has(node.parentId) && byId.get(node.parentId) !== node) {
      node.parentIndex = nodes.indexOf(byId.get(node.parentId))
    }
  }
  const ordered = []
  const placed = new Set()
  const visiting = new Set()
  const visit = (node) => {
    if (!node || placed.has(node) || visiting.has(node)) return
    visiting.add(node)
    if (node.parentIndex >= 0) visit(nodes[node.parentIndex])
    visiting.delete(node)
    placed.add(node)
    ordered.push(node)
  }
  for (const node of nodes) visit(node)
  for (const node of nodes) {
    if (!placed.has(node)) ordered.push(node)
  }
  const stageList = normalizeStages(fold.stages)
  if (stageList.length === 0) {
    stageList.push({
      id: 'fold',
      label: '整体折合',
      start: 0,
      end: 1,
      description: '按目标角度同步折合。',
      nodeIds: ordered.map((node) => node.id),
    })
  }
  const orderedIndex = new Map(ordered.map((node, index) => [node, index]))
  for (let index = 0; index < ordered.length; index += 1) {
    const node = ordered[index]
    node.index = index
    node.parentIndex = node.parentId ? (orderedIndex.get(byId.get(node.parentId)) ?? -1) : -1
    let matched = stageList.find((stage) => stage.id === node.stage) || null
    if (!matched) matched = stageList.find((stage) => stage.nodeIds.includes(node.id)) || null
    node.stageRef = matched
    node.stageName = matched ? matched.label : '整体折合'
  }
  const flatBounds = boundsFromNodes(ordered, identityMatrix())
  const declared = fold.foldedBBox && typeof fold.foldedBBox === 'object' ? fold.foldedBBox : null
  const declaredMin = declared ? asVector(declared.min) : null
  const declaredMax = declared ? asVector(declared.max) : null
  return {
    nodes: ordered,
    stages: stageList,
    flatBounds,
    declaredFoldedBounds: declaredMin && declaredMax ? { min: declaredMin, max: declaredMax } : null,
    notes: Array.isArray(fold.notes) ? fold.notes.map((item) => textValue(item)).filter(Boolean) : [],
  }
}

/** 节点在给定 stage 进度下的局部角度（度）；stageRef 缺省时按整体进度补间。 */
export function nodeAngleAt(node, progress) {
  if (!node) return 0
  if (!node.stageRef) return node.targetDeg * smoothStep(progress)
  const stage = node.stageRef
  if (stage.end - stage.start < EPSILON) return progress >= stage.start ? node.targetDeg : 0
  return node.targetDeg * smoothStep((progress - stage.start) / (stage.end - stage.start))
}

/** 计算 t 时刻每个节点的世界矩阵，返回顺序与 model.nodes 一致。 */
export function computeNodeMatrices(model, progress) {
  const t = clamp01(finiteNumber(progress, 0))
  const matrices = new Array(model.nodes.length)
  for (let index = 0; index < model.nodes.length; index += 1) {
    const node = model.nodes[index]
    const parent = node.parentIndex >= 0 ? matrices[node.parentIndex] : identityMatrix()
    if (!node.hinge) {
      matrices[index] = parent
      continue
    }
    const local = hingeMatrix(node.hinge.origin, node.hinge.axis, nodeAngleAt(node, t))
    matrices[index] = multiplyMatrix(parent, local)
  }
  return matrices
}

export function nodeWorldPolygon(node, matrix) {
  const points = []
  for (const point of node.polygon) points.push(transformPoint(matrix, point))
  return points
}

function boundsFromNodes(nodes, matrix) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  let found = false
  for (const node of nodes) {
    for (const point of node.polygon) {
      const world = transformPoint(matrix, point)
      found = true
      for (let axis = 0; axis < 3; axis += 1) {
        if (world[axis] < min[axis]) min[axis] = world[axis]
        if (world[axis] > max[axis]) max[axis] = world[axis]
      }
    }
  }
  if (!found) return { min: [-1, -1, -1], max: [1, 1, 1] }
  return { min, max }
}

/** 对 t 采样求包围盒；折叠中途可能比展开/折合状态更宽，适配视图不能只看两端。 */
export function sceneBounds(model, steps = 8) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  if (!model || model.nodes.length === 0) return { min: [-1, -1, -1], max: [1, 1, 1], center: [0, 0, 0], size: [2, 2, 2], radius: 1 }
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps
    const matrices = computeNodeMatrices(model, t)
    for (let index = 0; index < model.nodes.length; index += 1) {
      const node = model.nodes[index]
      for (const point of node.polygon) {
        const world = transformPoint(matrices[index], point)
        for (let axis = 0; axis < 3; axis += 1) {
          if (world[axis] < min[axis]) min[axis] = world[axis]
          if (world[axis] > max[axis]) max[axis] = world[axis]
        }
      }
    }
  }
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]]
  const radius = Math.max(1, Math.hypot(size[0], size[1], size[2]) / 2)
  return { min, max, center, size, radius }
}

/** 当前 t 所处阶段与各阶段状态，供进度条、阶段跳转与步骤说明使用。 */
export function stageStates(model, progress) {
  const t = clamp01(finiteNumber(progress, 0))
  const stages = model.stages
  let activeIndex = -1
  for (let index = 0; index < stages.length; index += 1) {
    const stage = stages[index]
    if (t >= stage.start && t < stage.end) {
      activeIndex = index
      break
    }
  }
  const rows = stages.map((stage, index) => {
    const local = stage.end - stage.start < EPSILON ? (t >= stage.start ? 1 : 0) : (t - stage.start) / (stage.end - stage.start)
    const state = index === activeIndex ? 'active' : t >= stage.end ? 'done' : 'pending'
    return {
      id: stage.id,
      label: stage.label,
      description: stage.description,
      start: stage.start,
      end: stage.end,
      progress: clamp01(local),
      state,
      nodeCount: stage.nodeIds.length,
    }
  })
  return { rows, activeIndex }
}

/** 阶段跳转的落点：跳到该阶段结束，看到这一步折完的状态；最后一段取 1。 */
export function stageJumpTarget(model, stageId) {
  const stage = model.stages.find((item) => item.id === stageId)
  if (!stage) return 1
  return stage.end
}

// 多边形三角化：刀模面片多为矩形/梯形，但仍用耳切法兼容凹多边形；只在平面坐标上算一次。
function signedArea2d(points) {
  let sum = 0
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]
    const next = points[(index + 1) % points.length]
    sum += point[0] * next[1] - next[0] * point[1]
  }
  return sum / 2
}

function pointInTriangle(point, a, b, c) {
  const d1 = (point[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (point[1] - b[1])
  const d2 = (point[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (point[1] - c[1])
  const d3 = (point[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (point[1] - a[1])
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0
  return !(hasNeg && hasPos)
}

/** 返回三角面索引数组（每项 [i,j,k]）；顶点数不足或退化时返回空数组。 */
export function triangulatePolygon(points) {
  const cleaned = []
  for (const point of points) {
    const x = Number(point[0]) || 0
    const y = Number(point[1]) || 0
    const last = cleaned[cleaned.length - 1]
    if (last && Math.abs(last[0] - x) < EPSILON && Math.abs(last[1] - y) < EPSILON) continue
    cleaned.push([x, y])
  }
  if (cleaned.length > 2) {
    const first = cleaned[0]
    const last = cleaned[cleaned.length - 1]
    if (Math.abs(first[0] - last[0]) < EPSILON && Math.abs(first[1] - last[1]) < EPSILON) cleaned.pop()
  }
  const count = cleaned.length
  if (count < 3) return []
  if (count === 3) return [[0, 1, 2]]
  const ccw = signedArea2d(cleaned) >= 0
  const indices = []
  for (let index = 0; index < count; index += 1) indices.push(ccw ? index : count - 1 - index)
  const triangles = []
  let guard = count * count
  while (indices.length > 3 && guard > 0) {
    guard -= 1
    let clipped = false
    for (let cursor = 0; cursor < indices.length; cursor += 1) {
      const prev = indices[(cursor + indices.length - 1) % indices.length]
      const current = indices[cursor]
      const next = indices[(cursor + 1) % indices.length]
      const a = cleaned[prev]
      const b = cleaned[current]
      const c = cleaned[next]
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (cross <= EPSILON) continue
      let contains = false
      for (const other of indices) {
        if (other === prev || other === current || other === next) continue
        if (pointInTriangle(cleaned[other], a, b, c)) {
          contains = true
          break
        }
      }
      if (contains) continue
      triangles.push([prev, current, next])
      indices.splice(cursor, 1)
      clipped = true
      break
    }
    if (!clipped) break
  }
  if (indices.length === 3) triangles.push([indices[0], indices[1], indices[2]])
  return triangles
}

/** 当前 t 的节点世界顶点包围盒；viewer 每帧用它自动适配视图。 */
export function boundsAtProgress(model, matrices) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let index = 0; index < model.nodes.length; index += 1) {
    const node = model.nodes[index]
    for (const point of node.polygon) {
      const world = transformPoint(matrices[index], point)
      for (let axis = 0; axis < 3; axis += 1) {
        if (world[axis] < min[axis]) min[axis] = world[axis]
        if (world[axis] > max[axis]) max[axis] = world[axis]
      }
    }
  }
  if (min[0] === Infinity) return { min: [-1, -1, -1], max: [1, 1, 1] }
  return { min, max }
}

/** 取节点颜色；缺色时按 kind 给一组克制的工业色板（非品牌色）。 */
export const NODE_COLORS = {
  panel: '#c9d7e8',
  glue: '#e4cfa8',
  dust: '#b7d3c4',
  tuck: '#b9c9e8',
  lip: '#d7c3e2',
  major: '#b9c9e8',
  minor: '#c8dccf',
}

// 曲面各区按材料部位分色，硬件与软件渲染共用同一套物料颜色。
export const FILM_COLORS = { panel: NODE_COLORS.panel, seal: NODE_COLORS.glue, zipper: NODE_COLORS.lip, gusset: NODE_COLORS.dust }

export function nodeColor(node, palette) {
  if (node && node.color && /^#[0-9a-fA-F]{3,8}$/.test(node.color)) return node.color
  const colors = palette || NODE_COLORS
  return colors[node && node.kind] || colors.panel
}

export default {
  buildFoldModel,
  computeNodeMatrices,
  nodeAngleAt,
  sceneBounds,
  stageStates,
  stageJumpTarget,
}
