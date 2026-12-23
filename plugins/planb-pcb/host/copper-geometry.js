// 把外形表示为点、线、圆弧或实心多边形向外等距扩张，保留圆角与线端的实际半径。
const EPS = 1e-9
const TAU = 2 * Math.PI
const valid = (n) => Number.isFinite(n) && Math.abs(n) <= 1e6
const positive = (n) => valid(n) && n > 0
const angle = (a) => ((a % TAU) + TAU) % TAU

function onArc(arc, x, y) {
  const delta = angle(Math.atan2(y - arc.y, x - arc.x) - arc.start)
  return delta <= arc.sweep + EPS || TAU - delta <= EPS
}

function arcThrough({ sx, sy, mx, my, ex, ey }) {
  if (![sx, sy, mx, my, ex, ey].every(valid)) return null
  const ax = mx - sx, ay = my - sy, bx = ex - sx, by = ey - sy
  const det = 2 * (ax * by - ay * bx)
  if (Math.abs(det) < 1e-12) return null
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by
  const x = sx + (a2 * by - b2 * ay) / det
  const y = sy + (b2 * ax - a2 * bx) / det
  const r = Math.hypot(x - sx, y - sy)
  if (!positive(r)) return null
  const start = Math.atan2(sy - y, sx - x)
  const end = Math.atan2(ey - y, ex - x)
  const sweep = angle(end - start)
  return angle(Math.atan2(my - y, mx - x) - start) <= sweep
    ? { x, y, r, start, sweep }
    : { x, y, r, start: end, sweep: TAU - sweep }
}

function padGeometry(item) {
  const { x, y, w, h, shape, angle = 0 } = item
  if (![x, y, angle].every(valid)) return null
  if (item.plated === false) return positive(item.drill) ? shapeOf([[x, y]], item.drill / 2) : null
  if (!positive(w) || !positive(h)) return null
  const limit = Math.min(w, h) / 2
  let radius = 0
  if (shape === 'circle') return Math.abs(w - h) < EPS ? shapeOf([[x, y]], limit) : null
  if (shape === 'oval') radius = limit
  else if (shape === 'roundrect') {
    if (!valid(item.rx) || item.rx < 0 || item.rx > limit + 0.0001) return null
    radius = Math.min(limit, item.rx)
  } else if (shape !== 'rect') return null

  const a = angle * Math.PI / 180
  const c = Math.cos(a), s = Math.sin(a)
  const point = (u, v) => [x + c * u - s * v, y + s * u + c * v]
  const dx = w / 2 - radius, dy = h / 2 - radius
  if (!dx && !dy) return shapeOf([[x, y]], radius)
  if (!dx || !dy) return shapeOf([point(-dx, -dy), point(dx, dy)], radius)
  return shapeOf([point(-dx, -dy), point(dx, -dy), point(dx, dy), point(-dx, dy)], radius, true)
}

function shapeOf(points, radius, closed = false, arc = null) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  function include(x, y) {
    minX = Math.min(minX, x - radius)
    minY = Math.min(minY, y - radius)
    maxX = Math.max(maxX, x + radius)
    maxY = Math.max(maxY, y + radius)
  }
  for (const [x, y] of points) include(x, y)
  if (arc) {
    const { x, y, r } = arc
    for (const [u, v] of [[x - r, y], [x + r, y], [x, y - r], [x, y + r]]) {
      if (onArc(arc, u, v)) include(u, v)
    }
  }
  return { points, radius, closed, arc, minX, minY, maxX, maxY }
}

// 保存的填充区用方向相反的重合边把窗口接入主轮廓。这些边不是真实的铜边。
function zoneGeometry(item) {
  if (!item.keepout && item.fill !== true) return null
  if (item.holes !== undefined && !Array.isArray(item.holes)) return null
  const rings = [item.points, ...(item.holes || [])]
  const boundary = new Map()
  for (const ring of rings) {
    if (!Array.isArray(ring) || ring.length < 3 || !ring.every((p) => Array.isArray(p) && valid(p[0]) && valid(p[1]))) return null
    let area = 0, prev = ring.at(-1)
    for (const p of ring) {
      if (prev[0] === p[0] && prev[1] === p[1]) continue
      area += prev[0] * p[1] - prev[1] * p[0]
      const key = prev + ':' + p
      if (boundary.has(key)) return null
      if (!boundary.delete(p + ':' + prev)) boundary.set(key, [prev, p])
      prev = p
    }
    if (Math.abs(area) <= EPS) return null
  }
  if (!boundary.size) return null
  const edges = [...boundary.values()]
  const points = edges.map(([p]) => p)
  return { ...shapeOf(points, 0, true), edges }
}

/** 线宽允许为零，供板框边界复用。未填充的铺铜轮廓不能用于电气连通判定。 */
export function copperGeometry(item) {
  if (item.customStack || item.drillSlot || item.drillOffset) return null
  if (item.t === 'pad') return padGeometry(item)
  if (item.t === 'via' && valid(item.x) && valid(item.y) && positive(item.size)) {
    return shapeOf([[item.x, item.y]], item.size / 2)
  }
  if (item.t === 'zone') return zoneGeometry(item)
  if (!valid(item.width) || item.width < 0) return null
  if (item.t === 'line' && [item.x1, item.y1, item.x2, item.y2].every(valid)) {
    return shapeOf([[item.x1, item.y1], [item.x2, item.y2]], item.width / 2)
  }
  if (item.t === 'arc') {
    const arc = arcThrough(item)
    if (arc) return shapeOf([[item.sx, item.sy], [item.ex, item.ey]], item.width / 2, false, arc)
  }
  return null
}

function contains({ points, edges }, [x, y]) {
  let inside = false
  let prev = points.at(-1)
  for (let i = 0; i < points.length; i++) {
    const point = points[i]
    if (edges) prev = edges[i][1]
    const [u, v] = point
    if ((v > y) !== (prev[1] > y) && x < u + (prev[0] - u) * (y - v) / (prev[1] - v)) inside = !inside
    prev = point
  }
  return inside
}

function nearer(best, x, y, u, v) {
  const d2 = (x - u) ** 2 + (y - v) ** 2
  if (d2 < best.d2) {
    best.d2 = d2
    best.x = (x + u) / 2
    best.y = (y + v) / 2
  }
}

function project(best, [x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay
  const length2 = dx * dx + dy * dy
  const t = length2 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length2)) : 0
  nearer(best, x, y, ax + dx * t, ay + dy * t)
}

function segments(best, a, b, c, d) {
  const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1]
  const det = ux * vy - uy * vx
  if (det !== 0) {
    const dx = c[0] - a[0], dy = c[1] - a[1]
    const t = (dx * vy - dy * vx) / det
    const s = (dx * uy - dy * ux) / det
    if (t >= 0 && t <= 1 && s >= 0 && s <= 1) {
      const x = a[0] + t * ux, y = a[1] + t * uy
      nearer(best, x, y, x, y)
      return
    }
  }
  project(best, a, c, d)
  project(best, b, c, d)
  project(best, c, a, b)
  project(best, d, a, b)
}

function projectArc(best, [x, y], arc) {
  const d = Math.hypot(x - arc.x, y - arc.y)
  if (d && onArc(arc, x, y)) {
    nearer(best, x, y, arc.x + (x - arc.x) * arc.r / d, arc.y + (y - arc.y) * arc.r / d)
  }
}

// 最近点只可能在端点、交点或公法线上。按弧段筛选，避免弦近似在间距阈值附近误报。
function arcSegment(best, shape, a, b) {
  const { arc, points } = shape
  project(best, points[0], a, b)
  project(best, points[1], a, b)
  projectArc(best, a, arc)
  projectArc(best, b, arc)
  const dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy
  if (!len2) return
  const t = ((arc.x - a[0]) * dx + (arc.y - a[1]) * dy) / len2
  const x = a[0] + t * dx, y = a[1] + t * dy
  if (t >= 0 && t <= 1) projectArc(best, [x, y], arc)
  const root = arc.r ** 2 - (x - arc.x) ** 2 - (y - arc.y) ** 2
  if (root < -EPS) return
  const shift = Math.sqrt(Math.max(0, root) / len2)
  for (const k of [t - shift, t + shift]) {
    if (k < 0 || k > 1) continue
    const u = a[0] + k * dx, v = a[1] + k * dy
    if (onArc(arc, u, v)) nearer(best, u, v, u, v)
  }
}

function arcs(best, first, second) {
  const a = first.arc, b = second.arc
  for (const p of first.points) {
    projectArc(best, p, b)
    for (const q of second.points) nearer(best, p[0], p[1], q[0], q[1])
  }
  for (const q of second.points) projectArc(best, q, a)
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  if (!d) return
  const dx = (b.x - a.x) / d, dy = (b.y - a.y) / d
  for (const ra of [a.r, -a.r]) {
    const x = a.x + ra * dx, y = a.y + ra * dy
    if (!onArc(a, x, y)) continue
    for (const rb of [b.r, -b.r]) {
      const u = b.x + rb * dx, v = b.y + rb * dy
      if (onArc(b, u, v)) nearer(best, x, y, u, v)
    }
  }
  const t = (a.r ** 2 - b.r ** 2 + d ** 2) / (2 * d)
  const root = a.r ** 2 - t ** 2
  if (root < -EPS) return
  const h = Math.sqrt(Math.max(0, root))
  for (const offset of [h, -h]) {
    const x = a.x + t * dx - offset * dy, y = a.y + t * dy + offset * dx
    if (onArc(a, x, y) && onArc(b, x, y)) nearer(best, x, y, x, y)
  }
}

/** 返回外缘净距与最近处的中心线中点。净距为负表示相交，绝对值不代表穿透深度。 */
export function copperDistance(first, second) {
  if (!first.arc && second.arc) return copperDistance(second, first)
  const a = first.points, b = second.points
  const radius = first.radius + second.radius
  if (first.closed && contains(first, b[0])) return { gap: -radius, x: b[0][0], y: b[0][1] }
  if (second.closed && contains(second, a[0])) return { gap: -radius, x: a[0][0], y: a[0][1] }
  const best = { d2: Infinity, x: 0, y: 0 }
  if (first.arc && second.arc) arcs(best, first, second)
  else {
    const n = first.closed ? a.length : 1, m = second.closed ? b.length : 1
    for (let i = 0; i < n && best.d2; i++) {
      for (let j = 0; j < m && best.d2; j++) {
        const end = second.edges ? second.edges[j][1] : b[(j + 1) % b.length]
        if (first.arc) arcSegment(best, first, b[j], end)
        else segments(best, a[i], first.edges ? first.edges[i][1] : a[(i + 1) % a.length], b[j], end)
      }
    }
  }
  return { gap: Math.sqrt(best.d2) - radius, x: best.x, y: best.y }
}
