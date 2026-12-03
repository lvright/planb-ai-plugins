/**
 * 目标与仿真结果对比：2D 图纸或 3D 高度场 → 目标高度场，逐格差异、体积、孔位与轮廓剖面。
 *
 * 对比域只覆盖有图纸定义的零件区域：2D 板件为外轮廓以内，3D 为 target.grid 有效格；
 * 外轮廓以外的余料、装夹区与空域不参与，避免把未切掉的余料算成残料。
 * 目标网格与结果网格的孔、型腔、切断线都按「格心取样」量化，量化误差写进 notes。
 */
import { createGrid, decodeGrid, gridCellSize, sampleGridBilinear } from './grid.js'

const THROUGH_CLEARANCE = 0.5
const HEIGHT_STEP_EPS = 0.02
const PROFILE_PROBE_CELLS = 2
const HOLE_SCAN_DIRECTIONS = 24
const HOLE_RING_SAMPLES = 24

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function roundTo(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

function median(values) {
  if (!values.length) return NaN
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function stockBox(stock) {
  const x = Math.max(1, finite(stock && stock.x, 100))
  const y = Math.max(1, finite(stock && stock.y, 80))
  const z = Math.max(0.1, finite(stock && stock.z, 20))
  return { x, y, z, x0: -x / 2, x1: x / 2, y0: -y / 2, y1: y / 2 }
}

/**
 * 轮廓点集归一化成 [[x,y], ...]。
 * 同时兼容契约里的扁平 [x,y,x,y,...] 与 cam.js 当前输出的 [{x,y}] 点对象。
 */
export function normalizeLoops(loops) {
  const result = []
  if (!Array.isArray(loops)) return result
  for (const loop of loops) {
    let points = null
    if (Array.isArray(loop)) {
      if (loop.length && typeof loop[0] === 'object' && loop[0] !== null) {
        points = loop.map((point) => [finite(point.x), finite(point.y)])
      } else {
        points = []
        for (let index = 0; index + 1 < loop.length; index += 2) {
          if (typeof loop[index] === 'number' && typeof loop[index + 1] === 'number') points.push([loop[index], loop[index + 1]])
        }
        if (points.length > 1) {
          const first = points[0]
          const last = points[points.length - 1]
          if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-9) points.pop()
        }
      }
    } else if (loop && Array.isArray(loop.points)) {
      points = loop.points.map((point) => [finite(point.x), finite(point.y)])
    }
    if (points && points.length >= 3) result.push(points)
  }
  return result
}

function pointInLoop(x, y, points) {
  let inside = false
  for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
    const a = points[index]
    const b = points[previous]
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}

function pointInLoops(x, y, loops) {
  for (const loop of loops) {
    if (pointInLoop(x, y, loop)) return true
  }
  return false
}

function asGrid(input) {
  if (!input) return null
  if (input.values && input.cols > 1 && input.rows > 1) return input
  if (input.data) return decodeGrid(input)
  if (input.grid) return asGrid(input.grid)
  return null
}

function sameGeometry(left, right) {
  return Boolean(left && right)
    && left.cols === right.cols
    && left.rows === right.rows
    && Math.abs(left.x0 - right.x0) < 1e-6
    && Math.abs(left.x1 - right.x1) < 1e-6
    && Math.abs(left.y0 - right.y0) < 1e-6
    && Math.abs(left.y1 - right.y1) < 1e-6
}

function targetGeometry(target, stock) {
  const box = stockBox(stock)
  const thickness = Math.max(0.1, finite(target && target.thickness, box.z))
  const faceDepth = Math.max(0, finite(target && target.faceDepth, 0))
  return {
    thickness,
    faceDepth,
    faceTop: -faceDepth,
    cutZ: -(thickness + THROUGH_CLEARANCE),
    stockZ: box.z,
  }
}

function holeRadius(hole) {
  return Math.max(0, finite(hole && hole.r, finite(hole && hole.diameter, 0) / 2))
}

function holeTargetZ(hole, geometry) {
  if (!hole || hole.through !== false) return geometry.cutZ
  const depth = finite(hole.depth, geometry.thickness * 0.7)
  const value = depth <= 0 ? depth : -depth
  return clamp(Math.min(value, geometry.faceTop), geometry.cutZ, geometry.faceTop)
}

/** 水平扫描线填充多边形；onCell 收到格点索引。 */
function rasterizeLoops(grid, loops, onCell) {
  if (!loops.length) return
  const { x: cellX, y: cellY } = gridCellSize(grid)
  let minY = Infinity
  let maxY = -Infinity
  for (const loop of loops) {
    for (const point of loop) {
      if (point[1] < minY) minY = point[1]
      if (point[1] > maxY) maxY = point[1]
    }
  }
  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) return
  const iy0 = clamp(Math.ceil((minY - grid.y0) / cellY), 0, grid.rows - 1)
  const iy1 = clamp(Math.floor((maxY - grid.y0) / cellY), 0, grid.rows - 1)
  const intersections = []
  for (let iy = iy0; iy <= iy1; iy += 1) {
    const py = grid.y0 + iy * cellY
    intersections.length = 0
    for (const loop of loops) {
      for (let index = 0; index < loop.length; index += 1) {
        const a = loop[index]
        const b = loop[(index + 1) % loop.length]
        if ((a[1] <= py && b[1] > py) || (b[1] <= py && a[1] > py)) {
          intersections.push(a[0] + ((py - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
        }
      }
    }
    if (intersections.length < 2) continue
    intersections.sort((left, right) => left - right)
    for (let index = 0; index + 1 < intersections.length; index += 2) {
      const from = clamp(Math.ceil((intersections[index] - grid.x0) / cellX), 0, grid.cols - 1)
      const to = clamp(Math.floor((intersections[index + 1] - grid.x0) / cellX), 0, grid.cols - 1)
      for (let ix = from; ix <= to; ix += 1) onCell(ix, iy)
    }
  }
}

/** 圆按格心取样填充（孔用）。 */
function rasterizeCircle(grid, cx, cy, radius, onCell) {
  if (!(radius > 0)) return
  const { x: cellX, y: cellY } = gridCellSize(grid)
  const iy0 = clamp(Math.ceil((cy - radius - grid.y0) / cellY), 0, grid.rows - 1)
  const iy1 = clamp(Math.floor((cy + radius - grid.y0) / cellY), 0, grid.rows - 1)
  const ix0 = clamp(Math.ceil((cx - radius - grid.x0) / cellX), 0, grid.cols - 1)
  const ix1 = clamp(Math.floor((cx + radius - grid.x0) / cellX), 0, grid.cols - 1)
  const radiusSq = radius * radius + 1e-9
  for (let iy = iy0; iy <= iy1; iy += 1) {
    const py = grid.y0 + iy * cellY
    for (let ix = ix0; ix <= ix1; ix += 1) {
      const px = grid.x0 + ix * cellX
      if ((px - cx) ** 2 + (py - cy) ** 2 <= radiusSq) onCell(ix, iy)
    }
  }
}

/** 2D 目标高度场：外轮廓外 NaN；外轮廓内 = 零件顶面；型腔、内轮廓、孔依次更深。 */
function paintTargetValues(target, grid, geometry, out) {
  out.fill(NaN)
  const cols = grid.cols
  rasterizeLoops(grid, normalizeLoops(target.outerLoops), (ix, iy) => {
    out[ix + iy * cols] = geometry.faceTop
  })
  for (const pocket of target.pockets || []) {
    const source = pocket && pocket.loop !== undefined ? pocket.loop : pocket
    const loops = normalizeLoops([source])
    if (!loops.length) continue
    const bottom = Math.min(geometry.faceTop, finite(pocket && pocket.bottomZ, geometry.faceTop - 2))
    rasterizeLoops(grid, loops, (ix, iy) => {
      const index = ix + iy * cols
      if (Number.isFinite(out[index])) out[index] = Math.min(out[index], bottom)
    })
  }
  rasterizeLoops(grid, normalizeLoops(target.innerLoops), (ix, iy) => {
    const index = ix + iy * cols
    if (Number.isFinite(out[index])) out[index] = Math.min(out[index], geometry.cutZ)
  })
  for (const hole of target.holes || []) {
    const radius = holeRadius(hole)
    if (!(radius > 0)) continue
    const depth = holeTargetZ(hole, geometry)
    rasterizeCircle(grid, finite(hole.x), finite(hole.y), radius, (ix, iy) => {
      const index = ix + iy * cols
      if (Number.isFinite(out[index])) out[index] = Math.min(out[index], depth)
    })
  }
  return out
}

/**
 * 目标网格：2D 用逐行扫描线填充到毛坯尺寸的格点，外轮廓以外为 NaN；
 * 3D 直接解码 target.grid。用于测试、报告与 maskResultGrid 复用同一套几何。
 */
export function buildTargetGrid(target, stock, options = {}) {
  if (!target) return null
  if (target.kind === '3d') return targetGridFor(target) || null
  const outer = normalizeLoops(target.outerLoops)
  if (!outer.length) return null
  const box = stockBox(stock)
  const defaultCell = clamp(Math.max(box.x, box.y) / 560, 0.2, 1)
  const cellSize = clamp(finite(options.cellSize, defaultCell), 0.05, 20)
  const cols = Math.max(2, Math.round(box.x / cellSize) + 1)
  const rows = Math.max(2, Math.round(box.y / cellSize) + 1)
  const grid = createGrid(box.x0, box.x1, box.y0, box.y1, cols, rows)
  paintTargetValues(target, grid, targetGeometry(target, stock), grid.values)
  return grid
}

const targetGridCache = new WeakMap()

function targetGridFor(target) {
  if (!target) return null
  if (target.kind === '3d') {
    const cached = targetGridCache.get(target)
    if (cached) return cached
    const grid = asGrid(target.grid) || asGrid(target)
    if (grid) targetGridCache.set(target, grid)
    return grid
  }
  return null
}

function detectTargetKind(target) {
  if (!target) return 'none'
  if (target.kind === '3d') return targetGridFor(target) || asGrid(target.grid) ? '3d' : 'none'
  if (normalizeLoops(target.outerLoops).length) return '2d'
  if ((target.holes || []).length || normalizeLoops(target.innerLoops).length) return '2d'
  return 'none'
}

/** 目标高度（解析几何）：点在目标域外返回 NaN。 */
export function targetHeightAt(target, x, y, stock) {
  if (!target) return NaN
  if (target.kind === '3d') {
    const grid = targetGridFor(target)
    return grid ? sampleGridBilinear(grid, x, y) : NaN
  }
  const outer = normalizeLoops(target.outerLoops)
  if (!outer.length || !pointInLoops(x, y, outer)) return NaN
  const geometry = targetGeometry(target, stock)
  let value = geometry.faceTop
  for (const pocket of target.pockets || []) {
    const source = pocket && pocket.loop !== undefined ? pocket.loop : pocket
    for (const loop of normalizeLoops([source])) {
      if (pointInLoop(x, y, loop)) value = Math.min(value, Math.min(geometry.faceTop, finite(pocket && pocket.bottomZ, geometry.faceTop - 2)))
    }
  }
  for (const loop of normalizeLoops(target.innerLoops)) {
    if (pointInLoop(x, y, loop)) value = Math.min(value, geometry.cutZ)
  }
  for (const hole of target.holes || []) {
    const radius = holeRadius(hole)
    if (!(radius > 0)) continue
    if ((x - finite(hole.x)) ** 2 + (y - finite(hole.y)) ** 2 <= radius * radius) value = Math.min(value, holeTargetZ(hole, geometry))
  }
  return value
}

/** 目标边界 1 格量化带：相邻格目标高度不同或无目标的格，判定时排除其离散边界效应。 */
function markBoundary(values, grid, threshold) {
  const cols = grid.cols
  const rows = grid.rows
  const boundary = new Uint8Array(values.length)
  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const index = ix + iy * cols
      const value = values[index]
      if (!Number.isFinite(value)) continue
      let edge = false
      for (let dy = -1; dy <= 1 && !edge; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue
          const nx = ix + dx
          const ny = iy + dy
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
          const neighbor = values[nx + ny * cols]
          if (!Number.isFinite(neighbor) || Math.abs(neighbor - value) > threshold) {
            edge = true
            break
          }
        }
      }
      if (edge) boundary[index] = 1
    }
  }
  // 仿真覆盖与格心取样在目标边界会多切约 1 格；判定带再向外扩 1 格，
  // 避免密集细轮廓/微径刀场景把离散化误差当成真实过切（报告 notes 写明 2 格量化带）。
  const widened = new Uint8Array(boundary.length)
  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      if (!boundary[ix + iy * cols]) continue
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = ix + dx
          const ny = iy + dy
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
          widened[nx + ny * cols] = 1
        }
      }
    }
  }
  return widened
}

function sampleTargetInto(source, grid, out) {
  const { x: cellX, y: cellY } = gridCellSize(grid)
  for (let iy = 0; iy < grid.rows; iy += 1) {
    const y = grid.y0 + iy * cellY
    for (let ix = 0; ix < grid.cols; ix += 1) {
      const x = grid.x0 + ix * cellX
      out[ix + iy * grid.cols] = sampleGridBilinear(source, x, y)
    }
  }
}

function emptySummary() {
  return {
    comparedArea: 0,
    residualVolume: 0,
    overcutVolume: 0,
    maxResidual: 0,
    maxOvercut: 0,
    rms: 0,
    meanAbs: 0,
    outOfToleranceArea: 0,
    outOfTolerancePercent: 0,
  }
}

function unavailableField(reason) {
  return { available: false, reason, grid: null, values: null, mask: null, boundary: null, diff: null }
}

/**
 * 逐格对比场：目标值、对比域 mask、边界量化带、差值。
 * compareTarget 计算指标，report 画 2D 对比与截面时复用同一份结果。
 */
export function buildCompareField(options = {}) {
  const resultGrid = asGrid(options.resultGrid)
  if (!resultGrid) return unavailableField('缺少仿真结果网格，无法做图纸差异对比。')
  const target = options.target
  const targetKind = detectTargetKind(target)
  if (targetKind === 'none') return unavailableField('没有可用的图纸目标，未进行图纸差异对比。')
  const geometry = targetGeometry(target, options.stock)
  const cols = resultGrid.cols
  const rows = resultGrid.rows
  const values = new Float32Array(cols * rows)
  const cell = gridCellSize(resultGrid)
  let boundary = null
  let targetNote = ''
  if (targetKind === '2d') {
    const outer = normalizeLoops(target.outerLoops)
    if (!outer.length) return unavailableField('2D 图纸缺少外轮廓，无法建立对比域。')
    paintTargetValues(target, resultGrid, geometry, values)
    boundary = markBoundary(values, resultGrid, HEIGHT_STEP_EPS)
    targetNote = '对比域为外轮廓以内（零件本体）；外轮廓以外为余料，不参与逐点对比。'
  } else {
    const source = asGrid(options.targetGrid) || targetGridFor(target)
    if (!source) return unavailableField('3D 目标缺少高度场网格，无法做对比。')
    if (sameGeometry(source, resultGrid)) {
      values.set(source.values)
    } else {
      sampleTargetInto(source, resultGrid, values)
    }
    boundary = markBoundary(values, resultGrid, Math.max(0.8, Math.max(cell.x, cell.y) * 2))
    targetNote = '对比域为 3D 目标高度场有效格；倒扣、侧壁与内部空腔不参与对比。'
  }
  const mask = new Uint8Array(cols * rows)
  const diff = new Float32Array(cols * rows)
  diff.fill(NaN)
  for (let index = 0; index < values.length; index += 1) {
    if (!Number.isFinite(values[index])) continue
    mask[index] = 1
    const resultValue = resultGrid.values[index]
    if (Number.isFinite(resultValue)) diff[index] = resultValue - values[index]
  }
  return {
    available: true,
    reason: null,
    mode: targetKind === '2d' ? '2.5d-profile' : '3d-heightmap',
    targetKind,
    geometry,
    targetNote,
    grid: resultGrid,
    stock: options.stock,
    values,
    mask,
    boundary,
    diff,
    cell: { x: cell.x, y: cell.y },
    cellArea: cell.x * cell.y,
  }
}

/**
 * 报告用遮罩：把 2D 外轮廓以外 / 3D 目标域以外的结果格置为 NaN，
 * 成型 3D 图与 STL 只保留按切断线分离后的零件本体；无目标时原样返回。
 */
export function maskResultGrid(target, resultGrid, stock, options = {}) {
  const grid = asGrid(resultGrid)
  if (!grid) return null
  if (!target) return grid
  const masked = { cols: grid.cols, rows: grid.rows, x0: grid.x0, x1: grid.x1, y0: grid.y0, y1: grid.y1, values: new Float32Array(grid.values) }
  if (target.kind === '3d') {
    const source = targetGridFor(target) || asGrid(options.targetGrid)
    if (!source) return masked
    for (let iy = 0; iy < masked.rows; iy += 1) {
      const { x: cellX, y: cellY } = gridCellSize(masked)
      const y = masked.y0 + iy * cellY
      for (let ix = 0; ix < masked.cols; ix += 1) {
        const x = masked.x0 + ix * cellX
        const targetValue = sampleGridBilinear(source, x, y)
        if (!Number.isFinite(targetValue)) masked.values[ix + iy * masked.cols] = NaN
      }
    }
    return masked
  }
  const outer = normalizeLoops(target.outerLoops)
  if (!outer.length) return masked
  const mask = new Uint8Array(masked.cols * masked.rows)
  rasterizeLoops(masked, outer, (ix, iy) => {
    mask[ix + iy * masked.cols] = 1
  })
  for (let index = 0; index < mask.length; index += 1) {
    if (!mask[index]) masked.values[index] = NaN
  }
  return masked
}

function measureHoles(target, field, tolerance) {
  const geometry = field.geometry
  const grid = field.grid
  const maxCell = Math.max(field.cell.x, field.cell.y)
  const diameterLimit = Math.max(tolerance, maxCell * 1.6)
  const positionLimit = Math.max(tolerance, maxCell * 0.75)
  const holes = []
  for (const hole of target.holes || []) {
    const targetRadius = holeRadius(hole)
    if (!(targetRadius > 0)) continue
    const targetX = finite(hole.x)
    const targetY = finite(hole.y)
    const targetZ = holeTargetZ(hole, geometry)
    const targetDiameter = hole.diameter !== undefined ? Math.max(0, finite(hole.diameter)) : targetRadius * 2
    const ringRadius = targetRadius + maxCell * 2.2
    const ringSamples = []
    for (let index = 0; index < HOLE_RING_SAMPLES; index += 1) {
      const angle = (index / HOLE_RING_SAMPLES) * Math.PI * 2
      const sample = sampleGridBilinear(grid, targetX + Math.cos(angle) * ringRadius, targetY + Math.sin(angle) * ringRadius)
      if (Number.isFinite(sample)) ringSamples.push(sample)
    }
    const ringZ = median(ringSamples)
    const centerZ = sampleGridBilinear(grid, targetX, targetY)
    const targetRing = targetHeightAt(target, targetX + ringRadius, targetY, field.stock) 
    const targetBaseline = Number.isFinite(targetRing) ? targetRing : geometry.faceTop
    const targetDepth = Math.max(0, targetBaseline - targetZ)
    const headroom = ringZ - centerZ
    const drilled = Number.isFinite(centerZ) && Number.isFinite(ringZ) && headroom > Math.max(0.3, maxCell * 0.8)
    let actualDiameter = 0
    let actualDepth = 0
    let actualX = targetX
    let actualY = targetY
    const statuses = { ok: 0, warn: 1, fail: 2 }
    let severity = 2
    if (drilled) {
      const threshold = centerZ + headroom * 0.5
      const step = Math.max(0.02, maxCell * 0.2)
      const maxScan = targetRadius * 2 + maxCell * 8 + 4
      let crossings = 0
      let sumRadius = 0
      let minRadius = Infinity
      let maxRadius = 0
      let sumX = 0
      let sumY = 0
      for (let index = 0; index < HOLE_SCAN_DIRECTIONS; index += 1) {
        const angle = (index / HOLE_SCAN_DIRECTIONS) * Math.PI * 2
        const dx = Math.cos(angle)
        const dy = Math.sin(angle)
        let previousT = 0
        let previousH = centerZ
        let found = 0
        for (let t = step; t <= maxScan; t += step) {
          const height = sampleGridBilinear(grid, targetX + dx * t, targetY + dy * t)
          if (!Number.isFinite(height)) break
          if (height >= threshold) {
            const span = height - previousH
            const ratio = span > 1e-9 ? clamp((threshold - previousH) / span, 0, 1) : 1
            found = previousT + (t - previousT) * ratio
            break
          }
          previousT = t
          previousH = height
        }
        if (found > 0) {
          crossings += 1
          sumRadius += found
          if (found < minRadius) minRadius = found
          if (found > maxRadius) maxRadius = found
          sumX += targetX + dx * found
          sumY += targetY + dy * found
        }
      }
      if (crossings >= HOLE_SCAN_DIRECTIONS / 2) {
        actualDiameter = maxRadius + minRadius
        actualDepth = headroom
        actualX = sumX / crossings
        actualY = sumY / crossings
      }
    }
    const diameterDeviation = actualDiameter > 0 ? actualDiameter - targetDiameter : -targetDiameter
    const positionDeviation = Math.hypot(actualX - targetX, actualY - targetY)
    const depthDeviation = actualDepth - targetDepth
    const blindAllowance = hole.through === false ? Math.max(0, targetRadius * 0.6) : 0
    const depthLimit = Math.max(tolerance, maxCell) + blindAllowance
    const classify = (value, limit) => (Math.abs(value) > limit * 2 ? 2 : Math.abs(value) > limit ? 1 : 0)
    if (actualDiameter > 0 && actualDiameter < targetDiameter * 0.5) {
      severity = 2
    } else if (actualDiameter > 0) {
      severity = Math.max(
        classify(diameterDeviation, diameterLimit),
        classify(positionDeviation, positionLimit),
        classify(depthDeviation, depthLimit),
      )
    }
    const status = actualDiameter <= 0 ? 'fail' : severity >= statuses.fail ? 'fail' : severity === statuses.warn ? 'warn' : 'ok'
    holes.push({
      id: String(hole.id || 'H' + (holes.length + 1)),
      x: roundTo(actualX, 3),
      y: roundTo(actualY, 3),
      targetDiameter: roundTo(targetDiameter, 3),
      actualDiameter: roundTo(actualDiameter, 3),
      diameterDeviation: roundTo(diameterDeviation, 3),
      targetX: roundTo(targetX, 3),
      targetY: roundTo(targetY, 3),
      positionDeviation: roundTo(positionDeviation, 3),
      targetDepth: roundTo(targetDepth, 3),
      actualDepth: roundTo(actualDepth, 3),
      depthDeviation: roundTo(depthDeviation, 3),
      status,
    })
  }
  return holes
}

function loopPerimeter(loop) {
  let total = 0
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index]
    const b = loop[(index + 1) % loop.length]
    total += Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  return total
}

function pointAtDistance(loop, distance) {
  let remaining = distance
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index]
    const b = loop[(index + 1) % loop.length]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < 1e-9) continue
    if (remaining <= length) {
      const ratio = remaining / length
      return {
        x: a[0] + (b[0] - a[0]) * ratio,
        y: a[1] + (b[1] - a[1]) * ratio,
        tx: (b[0] - a[0]) / length,
        ty: (b[1] - a[1]) / length,
      }
    }
    remaining -= length
  }
  const a = loop[0]
  const b = loop[1 % loop.length]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return { x: a[0], y: a[1], tx: (b[0] - a[0]) / length, ty: (b[1] - a[1]) / length }
}

function measureLoopProfile(target, loop, group, field, tolerance, stock) {
  const perimeter = loopPerimeter(loop)
  if (!(perimeter > 0)) return null
  const maxCell = Math.max(field.cell.x, field.cell.y)
  const probe = maxCell * PROFILE_PROBE_CELLS
  const spacing = Math.max(probe, maxCell)
  const count = clamp(Math.round(perimeter / spacing), 8, 4000)
  const actualSpacing = perimeter / count
  let probes = 0
  let mismatchProbes = 0
  let maxDeviation = 0
  let sumSq = 0
  for (let index = 0; index < count; index += 1) {
    const point = pointAtDistance(loop, (index / count) * perimeter)
    const nx = -point.ty
    const ny = point.tx
    for (const side of [-1, 1]) {
      const qx = point.x + nx * probe * side
      const qy = point.y + ny * probe * side
      const targetValue = targetHeightAt(target, qx, qy, stock)
      if (!Number.isFinite(targetValue)) continue
      const actualValue = sampleGridBilinear(field.grid, qx, qy)
      if (!Number.isFinite(actualValue)) continue
      probes += 1
      const deviation = actualValue - targetValue
      const abs = Math.abs(deviation)
      if (abs > maxDeviation) maxDeviation = abs
      sumSq += deviation * deviation
      if (abs > tolerance + maxCell * 0.5) mismatchProbes += 1
    }
  }
  if (!probes) return null
  const rms = Math.sqrt(sumSq / probes)
  const allowance = tolerance + maxCell * 0.5
  const status = maxDeviation <= allowance ? 'ok' : maxDeviation <= allowance * 2 ? 'warn' : 'fail'
  return {
    maxDeviation: roundTo(maxDeviation, 3),
    rms: roundTo(rms, 4),
    mismatchArea: roundTo(mismatchProbes * actualSpacing * probe, 2),
    status,
    label: group.label,
  }
}

function buildProfiles(target, field, tolerance, stock) {
  if (field.targetKind !== '2d') return []
  const profiles = []
  const groups = [
    { prefix: 'outer', label: '外轮廓', loops: normalizeLoops(target.outerLoops) },
    { prefix: 'inner', label: '内轮廓', loops: normalizeLoops(target.innerLoops) },
  ]
  for (const group of groups) {
    group.loops.forEach((loop, loopIndex) => {
      const measured = measureLoopProfile(target, loop, group, field, tolerance, stock)
      if (!measured) return
      profiles.push({
        id: group.prefix + '-' + (loopIndex + 1),
        label: measured.label + ' #' + (loopIndex + 1),
        maxDeviation: measured.maxDeviation,
        rms: measured.rms,
        mismatchArea: measured.mismatchArea,
        status: measured.status,
      })
    })
  }
  return profiles
}

const VERDICT_LABELS = {
  pass: '合格 · 在对比容差内',
  deviation: '偏差 · 超出容差但在 2× 容差内',
  fail: '不合格 · 残料或过切超出 2× 容差',
  'no-reference': '无图纸基准',
}

/**
 * 目标与结果对比。target 为空或结果缺失时返回 available:false，绝不抛错。
 */
export function compareTarget(options = {}) {
  const tolerance = clamp(finite(options.tolerance, 0.3), 0.01, 10)
  const field = buildCompareField(options)
  if (!field.available) {
    return {
      available: false,
      mode: 'none',
      tolerance,
      verdict: 'no-reference',
      verdictLabel: VERDICT_LABELS['no-reference'],
      summary: emptySummary(),
      holes: [],
      profiles: [],
      notes: [field.reason, '报告只包含刀路、成型结果与程序检查，未做图纸尺寸对比。'],
    }
  }
  const grid = field.grid
  const cellArea = field.cellArea
  const maxCell = Math.max(field.cell.x, field.cell.y)
  const mask = field.mask
  const values = field.values
  const boundary = field.boundary
  const diffField = field.diff
  let comparedCells = 0
  let interiorCells = 0
  let missingCells = 0
  let residualVolume = 0
  let overcutVolume = 0
  let bandCells = 0
  let bandResidualVolume = 0
  let bandOvercutVolume = 0
  let sumSqAll = 0
  let sumAbsAll = 0
  let maxResidualAll = 0
  let maxOvercutAll = 0
  let outCellsAll = 0
  let sumSq = 0
  let sumAbs = 0
  let maxResidual = 0
  let maxOvercut = 0
  let outCells = 0
  for (let index = 0; index < mask.length; index += 1) {
    if (!mask[index]) continue
    const diff = diffField[index]
    const resultValue = grid.values[index]
    if (!Number.isFinite(resultValue)) {
      missingCells += 1
      continue
    }
    if (!Number.isFinite(diff)) continue
    comparedCells += 1
    const abs = Math.abs(diff)
    sumSqAll += diff * diff
    sumAbsAll += abs
    if (diff > 0) {
      residualVolume += diff * cellArea
      if (diff > maxResidualAll) maxResidualAll = diff
    } else if (diff < 0) {
      overcutVolume += -diff * cellArea
      if (-diff > maxOvercutAll) maxOvercutAll = -diff
    }
    if (abs > tolerance) outCellsAll += 1
    if (boundary[index]) {
      bandCells += 1
      if (diff > 0) bandResidualVolume += diff * cellArea
      else if (diff < 0) bandOvercutVolume += -diff * cellArea
      continue
    }
    interiorCells += 1
    sumSq += diff * diff
    sumAbs += abs
    if (diff > maxResidual) maxResidual = diff
    if (-diff > maxOvercut) maxOvercut = -diff
    if (abs > tolerance) outCells += 1
  }
  const useInterior = interiorCells > 0
  const comparedArea = comparedCells * cellArea
  const bandArea = bandCells * cellArea
  const outsideArea = useInterior ? interiorCells * cellArea : comparedArea
  const outArea = (useInterior ? outCells : outCellsAll) * cellArea
  const outPercent = outsideArea > 0 ? (outArea / outsideArea) * 100 : 0
  const rms = useInterior ? Math.sqrt(sumSq / interiorCells) : Math.sqrt(sumSqAll / Math.max(1, comparedCells))
  const meanAbs = useInterior ? sumAbs / interiorCells : sumAbsAll / Math.max(1, comparedCells)
  const effectiveResidual = useInterior ? maxResidual : maxResidualAll
  const effectiveOvercut = useInterior ? maxOvercut : maxOvercutAll
  const strictArea = outCellsAll * cellArea
  const strictPercent = comparedArea > 0 ? (strictArea / comparedArea) * 100 : 0
  const withinTolerance = effectiveResidual <= tolerance + 1e-6 && effectiveOvercut <= tolerance + 1e-6 && outPercent < 0.5
  const withinDouble = effectiveResidual <= tolerance * 2 + 1e-6 && effectiveOvercut <= tolerance * 2 + 1e-6
  const verdict = withinTolerance ? 'pass' : withinDouble ? 'deviation' : 'fail'
  const summary = {
    comparedArea: roundTo(comparedArea, 2),
    residualVolume: roundTo(residualVolume, 2),
    overcutVolume: roundTo(overcutVolume, 2),
    maxResidual: roundTo(effectiveResidual, 3),
    maxOvercut: roundTo(effectiveOvercut, 3),
    rms: roundTo(rms, 4),
    meanAbs: roundTo(meanAbs, 4),
    outOfToleranceArea: roundTo(outArea, 2),
    outOfTolerancePercent: roundTo(outPercent, 2),
    bandArea: roundTo(bandArea, 2),
    outsideCompareArea: roundTo(outsideArea, 2),
    bandResidualVolume: roundTo(bandResidualVolume, 2),
    bandOvercutVolume: roundTo(bandOvercutVolume, 2),
    outsideResidualVolume: roundTo(residualVolume - bandResidualVolume, 2),
    outsideOvercutVolume: roundTo(overcutVolume - bandOvercutVolume, 2),
  }
  const strict = {
    maxResidual: roundTo(maxResidualAll, 3),
    maxOvercut: roundTo(maxOvercutAll, 3),
    rms: roundTo(Math.sqrt(sumSqAll / Math.max(1, comparedCells)), 4),
    meanAbs: roundTo(sumAbsAll / Math.max(1, comparedCells), 4),
    outOfToleranceArea: roundTo(strictArea, 2),
    outOfTolerancePercent: roundTo(strictPercent, 2),
  }
  const holes = measureHoles(options.target, field, tolerance)
  const profiles = buildProfiles(options.target, field, tolerance, options.stock)
  const notes = []
  notes.push(field.targetNote)
  notes.push('图纸轮廓与成型边界都按格心取样量化：结果网格 ' + roundTo(field.cell.x, 3) + ' × ' + roundTo(field.cell.y, 3) + ' mm，按格面积累加体积。')
  notes.push('孔直径反测的量化误差约 ±' + roundTo(maxCell * 1.6, 2) + ' mm（含仿真离散覆盖展宽），孔位约 ±' + roundTo(maxCell * 0.75, 2) + ' mm，孔深约 ±' + roundTo(maxCell, 2) + ' mm。')
  if (bandCells > 0) {
    notes.push('网格量化带不计入最大偏差与超差面积，体积统计包含该带：目标边界 2 格量化带 ' + bandCells + ' 格（约 ' + roundTo(bandArea, 2) + ' mm²），带内残料 ' + roundTo(bandResidualVolume, 2) + ' mm³、带内过切 ' + roundTo(bandOvercutVolume, 2) + ' mm³，带外残料 ' + roundTo(residualVolume - bandResidualVolume, 2) + ' mm³、带外过切 ' + roundTo(overcutVolume - bandOvercutVolume, 2) + ' mm³。')
  }
  if (missingCells > 0) notes.push('结果网格有 ' + missingCells + ' 个对比格无有效高度，已跳过（仿真网格覆盖不足）。')
  notes.push('容差 ±' + roundTo(tolerance, 2) + ' mm；判定口径：最大残料/过切 ≤ 容差且超差面积 < 0.5% 为合格，2× 容差内为偏差，否则不合格。')
  notes.push('本次判定（带外指标）：最大残料 ' + roundTo(effectiveResidual, 3) + ' mm、最大过切 ' + roundTo(effectiveOvercut, 3) + ' mm，超差面积 ' + roundTo(outArea, 2) + ' mm²（占带外对比面积 ' + roundTo(outPercent, 2) + '%），带外对比面积 ' + roundTo(outsideArea, 2) + ' mm²。')
  if (verdict !== 'pass') {
    notes.push('建议按孔位表与轮廓剖面核对刀具补偿、工件坐标系与刀具直径，必要时重跑刀路后再比较。')
  }
  if (options.plan && Array.isArray(options.plan.operations)) {
    const operations = options.plan.operations.length
    const tools = (options.plan.tools || []).length
    if (operations) notes.push('本次仿真覆盖 ' + operations + ' 个工序、' + tools + ' 把刀具；对比只反映几何结果，不代表实机测量。')
  }
  return {
    available: true,
    mode: field.mode,
    tolerance,
    verdict,
    verdictLabel: VERDICT_LABELS[verdict],
    summary,
    strict,
    holes,
    profiles,
    notes,
  }
}
