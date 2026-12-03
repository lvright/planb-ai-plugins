/**
 * 预览场数据：把结果高度场降采样成 2D/播放用的固定尺寸场，并从结果里提取
 * 成型轮廓折线。
 *
 * 场数据只服务渲染，不参与报告判定；报告仍用全分辨率网格。高度单位 0.02 mm、
 * 偏差单位 0.005 mm、时间归一化到 0..1，客户端按这些单位解码。
 */
import { sampleGridBilinear } from '../grid.js'
import { simplifyPolyline, chainSegments } from './geometry.js'

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/**
 * @param {{ grid: object, timeGrid?: Float32Array|null, durationSec?: number, diff?: Float32Array|null, mask?: Uint8Array|null, maxDimension?: number }} options
 * timeGrid 记录逐格最后一次切削时的刀路累计长度（mm），durationSec 这里是该长度总和；
 * 编码后的 time 是 0..1 的刀路进度，客户端播放进度同口径。
 */
export function buildField(options) {
  const grid = options.grid
  if (!grid) throw new Error('缺少结果网格，无法构建预览场')
  const maxDimension = Math.max(48, Math.min(384, finite(options.maxDimension, 256)))
  const stride = Math.max(1, Math.ceil(Math.max(grid.cols, grid.rows) / maxDimension))
  const cols = Math.floor((grid.cols - 1) / stride) + 1
  const rows = Math.floor((grid.rows - 1) / stride) + 1
  const x0 = grid.x0
  const x1 = grid.x1
  const y0 = grid.y0
  const y1 = grid.y1
  const height = new Float32Array(cols * rows)
  const time = new Float32Array(cols * rows)
  const diff = new Float32Array(cols * rows)
  const mask = new Uint8Array(cols * rows)
  const boundary = new Uint8Array(cols * rows)
  const timeGrid = options.timeGrid || null
  const diffBoundary = options.diffBoundary || null
  const duration = Math.max(1e-6, finite(options.durationSec, 1))
  const diffGrid = options.diff ? { ...grid, values: options.diff } : null
  const dx = (x1 - x0) / Math.max(1, grid.cols - 1)
  const dy = (y1 - y0) / Math.max(1, grid.rows - 1)
  for (let iy = 0; iy < rows; iy += 1) {
    const y = y0 + iy * stride * dy
    for (let ix = 0; ix < cols; ix += 1) {
      const x = x0 + ix * stride * dx
      const index = ix + iy * cols
      const value = sampleGridBilinear(grid, x, y)
      height[index] = Number.isFinite(value) ? value : NaN
      if (timeGrid) {
        const cellX = Math.max(0, Math.min(grid.cols - 1, Math.round((x - x0) / dx)))
        const cellY = Math.max(0, Math.min(grid.rows - 1, Math.round((y - y0) / dy)))
        const stamp = timeGrid[cellX + cellY * grid.cols]
        time[index] = Number.isFinite(stamp) && stamp > 0 ? Math.min(1, stamp / duration) : 0
      }
      if (diffGrid) {
        const delta = sampleGridBilinear(diffGrid, x, y)
        diff[index] = Number.isFinite(delta) ? delta : NaN
      }
      if (diffBoundary) {
        const cellX = Math.max(0, Math.min(grid.cols - 1, Math.round((x - x0) / dx)))
        const cellY = Math.max(0, Math.min(grid.rows - 1, Math.round((y - y0) / dy)))
        boundary[index] = diffBoundary[cellX + cellY * grid.cols] ? 1 : 0
      }
      if (options.mask) {
        const cellX = Math.max(0, Math.min(grid.cols - 1, Math.round((x - x0) / dx)))
        const cellY = Math.max(0, Math.min(grid.rows - 1, Math.round((y - y0) / dy)))
        mask[index] = options.mask[cellX + cellY * grid.cols] ? 1 : 0
      } else {
        mask[index] = 1
      }
    }
  }
  return { cols, rows, x0, x1, y0, y1, height, time, diff, mask, boundary }
}

const EDGE_POINTS = [
  [0, 0], [1, 0], [1, 1], [0, 1],
]

function edgePoint(ix, iy, edge, cornerValues, iso) {
  // edge 0=top, 1=right, 2=bottom, 3=left；在角点之间线性插值。
  const [ax, ay] = EDGE_POINTS[edge]
  const [bx, by] = EDGE_POINTS[(edge + 1) % 4]
  const va = cornerValues[edge]
  const vb = cornerValues[(edge + 1) % 4]
  const span = vb - va
  const t = Math.abs(span) < 1e-9 ? 0.5 : Math.max(0, Math.min(1, (iso - va) / span))
  return { x: ix + ax + (bx - ax) * t, y: iy + ay + (by - ay) * t }
}

const CASE_SEGMENTS = {
  1: [[3, 0]],
  2: [[0, 1]],
  3: [[3, 1]],
  4: [[1, 2]],
  5: [[3, 0], [1, 2]],
  6: [[0, 2]],
  7: [[3, 2]],
  8: [[2, 3]],
  9: [[2, 0]],
  10: [[2, 3], [0, 1]],
  11: [[2, 1]],
  12: [[1, 3]],
  13: [[1, 0]],
  14: [[0, 3]],
  15: [],
}

/**
 * 从结果高度场提取成型轮廓（材料与切穿的分界）。
 * iso 取毛坯底面之上 0.5 mm：切穿格远低于 iso，未切格在顶面，交线贴近真实切边。
 */
export function buildContours(options) {
  const grid = options.grid
  if (!grid) return []
  const stock = options.stock || { x: 100, y: 100, z: 10 }
  const bottomZ = -Math.max(0.1, finite(stock.z, 10))
  const iso = bottomZ + 0.5
  const cols = grid.cols
  const rows = grid.rows
  const dx = (grid.x1 - grid.x0) / Math.max(1, cols - 1)
  const dy = (grid.y1 - grid.y0) / Math.max(1, rows - 1)
  const mask = options.mask || null
  const segments = []
  if (cols < 2 || rows < 2) return []
  for (let iy = 0; iy + 1 < rows; iy += 1) {
    for (let ix = 0; ix + 1 < cols; ix += 1) {
      if (mask) {
        // 只提取零件域内的轮廓，毛坯余料环不进入成型边界。
        const inside = mask[ix + iy * cols] || mask[ix + 1 + iy * cols] || mask[ix + 1 + (iy + 1) * cols] || mask[ix + (iy + 1) * cols]
        if (!inside) continue
      }
      const v00 = grid.values[ix + iy * cols]
      const v10 = grid.values[ix + 1 + iy * cols]
      const v11 = grid.values[ix + 1 + (iy + 1) * cols]
      const v01 = grid.values[ix + (iy + 1) * cols]
      if (![v00, v10, v11, v01].every(Number.isFinite)) continue
      let code = 0
      if (v00 > iso) code |= 1
      if (v10 > iso) code |= 2
      if (v11 > iso) code |= 4
      if (v01 > iso) code |= 8
      const edges = CASE_SEGMENTS[code]
      if (!edges || !edges.length) continue
      const values = [v00, v10, v11, v01]
      for (const [a, b] of edges) {
        const p = edgePoint(ix, iy, a, values, iso)
        const q = edgePoint(ix, iy, b, values, iso)
        segments.push([
          { x: grid.x0 + p.x * dx, y: grid.y0 + p.y * dy },
          { x: grid.x0 + q.x * dx, y: grid.y0 + q.y * dy },
        ])
      }
    }
  }
  if (!segments.length) return []
  const chains = chainSegments(segments, Math.max(1e-5, Math.min(dx, dy) * 0.05))
  const loops = []
  for (const chain of chains) {
    if (chain.length < 3) continue
    const simplified = simplifyPolyline(chain, 0.02)
    if (simplified.length < 3) continue
    const first = simplified[0]
    const last = simplified[simplified.length - 1]
    const closed = Math.hypot(first.x - last.x, first.y - last.y) < 0.05
    loops.push({ closed, points: closed ? simplified.slice(0, -1) : simplified })
  }
  return loops
}
