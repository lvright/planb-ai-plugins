/**
 * 渲染网格的二维几何工具：环规范化、扫描线掩膜、三角化、折线简化与转向角。
 *
 * 只服务预览实体化，不参与刀路规划；所有坐标为工件坐标系毫米。
 */
import earcut from '../vendor/earcut.js'

/** 图纸环的多种写法统一成 [{x,y}]，并去掉首尾重复点。 */
export function toRing(loop) {
  if (!Array.isArray(loop)) return []
  const points = []
  for (const point of loop) {
    let x = NaN
    let y = NaN
    if (Array.isArray(point)) {
      x = Number(point[0])
      y = Number(point[1])
    } else if (point && typeof point === 'object') {
      x = Number(point.x)
      y = Number(point.y)
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const previous = points[points.length - 1]
    if (previous && Math.hypot(previous.x - x, previous.y - y) < 1e-6) continue
    points.push({ x, y })
  }
  while (points.length > 1) {
    const first = points[0]
    const last = points[points.length - 1]
    if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-6) points.pop()
    else break
  }
  return points
}

export function ringArea(ring) {
  let area = 0
  for (let index = 0; index < ring.length; index += 1) {
    const a = ring[index]
    const b = ring[(index + 1) % ring.length]
    area += a.x * b.y - b.x * a.y
  }
  return area / 2
}

export function ringCentroid(ring) {
  let x = 0
  let y = 0
  for (const point of ring) {
    x += point.x
    y += point.y
  }
  return { x: x / Math.max(1, ring.length), y: y / Math.max(1, ring.length) }
}

/** 外轮廓统一逆时针、孔/型腔统一顺时针，侧壁法线就能统一取边的右侧。 */
export function orientRing(ring, counterClockwise) {
  const area = ringArea(ring)
  const ccw = area >= 0
  if (ccw === counterClockwise) return ring.map((point) => ({ x: point.x, y: point.y }))
  return ring.slice().reverse().map((point) => ({ x: point.x, y: point.y }))
}

export function ringBounds(rings) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const ring of rings) {
    for (const point of ring) {
      if (point.x < minX) minX = point.x
      if (point.x > maxX) maxX = point.x
      if (point.y < minY) minY = point.y
      if (point.y > maxY) maxY = point.y
    }
  }
  if (!Number.isFinite(minX)) return null
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
}

export function pointInRing(x, y, ring) {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const a = ring[index]
    const b = ring[previous]
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** 圆孔离散成环；弦高按 0.02 mm 控制，最多 96 段。 */
export function circleRing(hole, maxSegments = 96) {
  const radius = Math.max(0.01, Number(hole.r) || Number(hole.diameter) / 2 || 0)
  const segments = Math.max(24, Math.min(maxSegments, Math.ceil((Math.PI * 2 * radius) / 0.12)))
  const ring = []
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2
    ring.push({ x: Number(hole.x) + Math.cos(angle) * radius, y: Number(hole.y) + Math.sin(angle) * radius })
  }
  return ring
}

/**
 * 带孔多边形三角化：外环逆时针、孔环顺时针，返回 [{a,b,c}] 的二维三角形。
 * earcut 只负责平面三角化，高度与细分由调用方处理。
 */
export function triangulateRings(outer, holes = []) {
  if (!outer || outer.length < 3) return []
  const flat = []
  for (const point of outer) flat.push(point.x, point.y)
  const holeIndices = []
  for (const hole of holes) {
    if (!hole || hole.length < 3) continue
    holeIndices.push(flat.length / 2)
    for (const point of hole) flat.push(point.x, point.y)
  }
  const indices = earcut(flat, holeIndices.length ? holeIndices : null, 2)
  const triangles = []
  for (let index = 0; index + 2 < indices.length; index += 3) {
    const ia = indices[index]
    const ib = indices[index + 1]
    const ic = indices[index + 2]
    const a = { x: flat[ia * 2], y: flat[ia * 2 + 1] }
    const b = { x: flat[ib * 2], y: flat[ib * 2 + 1] }
    const c = { x: flat[ic * 2], y: flat[ic * 2 + 1] }
    if (triangleArea(a, b, c) < 1e-9) continue
    triangles.push({ a, b, c })
  }
  return triangles
}

export function triangleArea(a, b, c) {
  return ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2
}

/** 把三角形绕向统一为指定符号（正=逆时针，负=顺时针）。 */
export function orientTriangle(triangle, sign) {
  if (triangleArea(triangle.a, triangle.b, triangle.c) * sign >= 0) return triangle
  return { a: triangle.a, b: triangle.c, c: triangle.b }
}

/**
 * 材料掩膜：外环并集减去孔与型腔（奇偶填充），按网格格心采样。
 * 用于渲染实体近边界的量化带、场数据的有效域与 3D 播放网格。
 */
export function buildMaterialMask(grid, outerRings, cutRings) {
  const mask = new Uint8Array(grid.cols * grid.rows)
  const dx = (grid.x1 - grid.x0) / Math.max(1, grid.cols - 1)
  const dy = (grid.y1 - grid.y0) / Math.max(1, grid.rows - 1)
  const rings = [...outerRings, ...cutRings]
  const edges = []
  for (const ring of rings) {
    for (let index = 0; index < ring.length; index += 1) {
      const a = ring[index]
      const b = ring[(index + 1) % ring.length]
      if (a.y === b.y) continue
      edges.push([a.x, a.y, b.x, b.y])
    }
  }
  const crossings = []
  for (let iy = 0; iy < grid.rows; iy += 1) {
    const y = grid.y0 + iy * dy
    crossings.length = 0
    for (const [ax, ay, bx, by] of edges) {
      if ((ay > y) === (by > y)) continue
      crossings.push(ax + ((y - ay) / (by - ay)) * (bx - ax))
    }
    if (!crossings.length) continue
    crossings.sort((left, right) => left - right)
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      const from = Math.max(grid.x0, crossings[index])
      const to = Math.min(grid.x1, crossings[index + 1])
      if (!(to > from)) continue
      const start = Math.max(0, Math.ceil((from - grid.x0) / dx - 0.5))
      const end = Math.min(grid.cols - 1, Math.floor((to - grid.x0) / dx + 0.5))
      for (let ix = start; ix <= end; ix += 1) mask[ix + iy * grid.cols] = 1
    }
  }
  return mask
}

/** 4 邻域膨胀，用于把目标边界外扩成量化带。 */
export function dilateMask(mask, cols, rows, passes = 1) {
  let current = mask
  for (let pass = 0; pass < passes; pass += 1) {
    const next = new Uint8Array(current.length)
    for (let iy = 0; iy < rows; iy += 1) {
      for (let ix = 0; ix < cols; ix += 1) {
        const index = ix + iy * cols
        if (!current[index]) continue
        next[index] = 1
        if (ix > 0) next[index - 1] = 1
        if (ix + 1 < cols) next[index + 1] = 1
        if (iy > 0) next[index - cols] = 1
        if (iy + 1 < rows) next[index + cols] = 1
      }
    }
    current = next
  }
  return current
}

/** 掩膜边界（有邻居不在掩膜内或贴网格边）。 */
export function maskBoundary(mask, cols, rows) {
  const boundary = new Uint8Array(mask.length)
  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const index = ix + iy * cols
      if (!mask[index]) continue
      if (ix === 0 || iy === 0 || ix + 1 >= cols || iy + 1 >= rows
        || !mask[index - 1] || !mask[index + 1] || !mask[index - cols] || !mask[index + cols]) boundary[index] = 1
    }
  }
  return boundary
}

/** 环上每个顶点的转向角（度），用于只给真正的硬角补竖边。 */
export function ringTurns(ring) {
  const turns = new Array(ring.length).fill(0)
  for (let index = 0; index < ring.length; index += 1) {
    const previous = ring[(index + ring.length - 1) % ring.length]
    const current = ring[index]
    const next = ring[(index + 1) % ring.length]
    const ax = current.x - previous.x
    const ay = current.y - previous.y
    const bx = next.x - current.x
    const by = next.y - current.y
    const lengthA = Math.hypot(ax, ay)
    const lengthB = Math.hypot(bx, by)
    if (lengthA < 1e-9 || lengthB < 1e-9) continue
    const cosine = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (lengthA * lengthB)))
    turns[index] = (Math.acos(cosine) * 180) / Math.PI
  }
  return turns
}

/** Ramer–Douglas–Peucker：2D 轮廓简化，保持端点。 */
export function simplifyPolyline(points, tolerance = 0.02) {
  if (!Array.isArray(points) || points.length < 3) return points || []
  const sq = tolerance * tolerance
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [first, last] = stack.pop()
    let maxDistance = 0
    let index = -1
    const a = points[first]
    const b = points[last]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const lengthSq = dx * dx + dy * dy
    for (let cursor = first + 1; cursor < last; cursor += 1) {
      const point = points[cursor]
      let t = 0
      if (lengthSq > 1e-12) t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq))
      const distance = Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t))
      const squared = distance * distance
      if (squared > maxDistance) {
        maxDistance = squared
        index = cursor
      }
    }
    if (index >= 0 && maxDistance > sq) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  const result = []
  for (let index = 0; index < points.length; index += 1) if (keep[index]) result.push(points[index])
  return result
}

/** 把零散线段按端点配对成闭合折线；用于等值线/轮廓提取。 */
export function chainSegments(segments, tolerance = 1e-4) {
  const keyOf = (point) => Math.round(point.x / tolerance) + ',' + Math.round(point.y / tolerance)
  const lookup = new Map()
  const used = new Uint8Array(segments.length)
  for (let index = 0; index < segments.length; index += 1) {
    const [a, b] = segments[index]
    for (const [point, other] of [[a, b], [b, a]]) {
      const key = keyOf(point)
      const list = lookup.get(key)
      if (list) list.push({ index, from: point, to: other })
      else lookup.set(key, [{ index, from: point, to: other }])
    }
  }
  const chains = []
  for (let index = 0; index < segments.length; index += 1) {
    if (used[index]) continue
    used[index] = 1
    const [start, second] = segments[index]
    const points = [start, second]
    let tail = second
    let guard = 0
    while (guard < segments.length) {
      guard += 1
      let next = null
      for (const candidate of lookup.get(keyOf(tail)) || []) {
        if (used[candidate.index]) continue
        next = candidate
        break
      }
      if (!next) break
      used[next.index] = 1
      points.push(next.to)
      tail = next.to
      if (Math.hypot(tail.x - start.x, tail.y - start.y) < tolerance * 2) break
    }
    if (points.length > 2) chains.push(points)
  }
  return chains
}
