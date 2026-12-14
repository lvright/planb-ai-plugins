/**
 * SVG 刀版解析：把上传的 SVG 转成毫米坐标的刀线/压痕/特殊工艺图层，并做工艺预检。
 *
 * 只支持常规矢量刀版：path / polyline / polygon / line / rect / circle / ellipse，
 * 支持 group transform、内联样式、class/id/inkscape:label/data-layer 图层名。不执行脚本、
 * 不读取外部图片；<defs>/clipPath/mask/symbol/text/image 会被跳过并写入 warnings。
 * 单位优先使用 width/height 的物理单位与 viewBox；没有物理单位时按 96dpi px 处理，
 * 可用 unitScale 覆盖（mm/用户单位）。
 */
const UNIT_MM = { mm: 1, cm: 10, m: 1000, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96 }
const EPSILON = 1e-6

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

function parseAttributes(source) {
  const attrs = {}
  const text = String(source || '')
  const re = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
  let match = null
  while ((match = re.exec(text)) !== null) {
    attrs[match[1].toLowerCase()] = match[2] !== undefined ? match[2] : match[3] !== undefined ? match[3] : match[4]
  }
  return attrs
}

function parseLength(value) {
  const source = String(value == null ? '' : value).trim()
  if (!source || source === 'none' || source === 'auto') return { value: 0, unit: '', mm: 0 }
  const match = source.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)\s*([a-zA-Z%]*)$/)
  if (!match) return { value: 0, unit: '', mm: 0 }
  const amount = Number(match[1])
  const unit = match[2].toLowerCase()
  if (unit === '%') return { value: amount, unit, mm: 0 }
  if (unit in UNIT_MM) return { value: amount, unit, mm: amount * UNIT_MM[unit] }
  // 无单位：SVG 根宽高按 CSS px 处理；viewBox 内的坐标仍由 scale 处理。
  return { value: amount, unit: unit || 'px', mm: amount * UNIT_MM.px }
}

function parseViewBox(value) {
  const parts = String(value || '').trim().split(/[\s,]+/).map(Number).filter((item) => Number.isFinite(item))
  if (parts.length !== 4) return null
  return { x: parts[0], y: parts[1], width: Math.abs(parts[2]), height: Math.abs(parts[3]) }
}

function multiplyMatrix(left, right) {
  return [
    left[0] * right[0] + left[2] * right[1],
    left[1] * right[0] + left[3] * right[1],
    left[0] * right[2] + left[2] * right[3],
    left[1] * right[2] + left[3] * right[3],
    left[0] * right[4] + left[2] * right[5] + left[4],
    left[1] * right[4] + left[3] * right[5] + left[5],
  ]
}

function identityMatrix() {
  return [1, 0, 0, 1, 0, 0]
}

function parseTransform(value) {
  let matrix = identityMatrix()
  const text = String(value || '').trim()
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/gi
  let match = null
  while ((match = re.exec(text)) !== null) {
    const type = match[1]
    const args = match[2].split(/[\s,]+/).map(Number).filter((item) => Number.isFinite(item))
    let next = identityMatrix()
    if (type === 'matrix' && args.length >= 6) next = [args[0], args[1], args[2], args[3], args[4], args[5]]
    else if (type === 'translate' && args.length >= 1) next = [1, 0, 0, 1, args[0], args[1] || 0]
    else if (type === 'scale' && args.length >= 1) next = [args[0], 0, 0, args.length >= 2 ? args[1] : args[0], 0, 0]
    else if (type === 'rotate' && args.length >= 1) {
      const angle = (args[0] * Math.PI) / 180
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const rotation = [cos, sin, -sin, cos, 0, 0]
      if (args.length >= 3) {
        const cx = args[1]
        const cy = args[2]
        next = multiplyMatrix(multiplyMatrix([1, 0, 0, 1, cx, cy], rotation), [1, 0, 0, 1, -cx, -cy])
      } else next = rotation
    } else if (type === 'skewX' && args.length >= 1) next = [1, 0, Math.tan((args[0] * Math.PI) / 180), 1, 0, 0]
    else if (type === 'skewY' && args.length >= 1) next = [1, Math.tan((args[0] * Math.PI) / 180), 0, 1, 0, 0]
    matrix = multiplyMatrix(matrix, next)
  }
  return matrix
}

function transformPoint(matrix, x, y) {
  return [matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]]
}

function parseStyleDeclarations(text) {
  const style = {}
  for (const part of String(text || '').split(';')) {
    const index = part.indexOf(':')
    if (index < 0) continue
    const key = part.slice(0, index).trim().toLowerCase()
    const value = part.slice(index + 1).trim()
    if (key) style[key] = value
  }
  return style
}

function parseCssRules(svgText) {
  const rules = []
  const blocks = svgText.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []
  for (const block of blocks) {
    const css = block.replace(/^<style[^>]*>/i, '').replace(/<\/style>$/i, '')
    const re = /([^{}]+)\{([^{}]*)\}/g
    let match = null
    while ((match = re.exec(css)) !== null) {
      const selectors = match[1].split(',').map((item) => item.trim()).filter(Boolean)
      const declarations = parseStyleDeclarations(match[2])
      for (const selector of selectors) rules.push({ selector: selector.toLowerCase(), declarations })
    }
  }
  return rules
}

function styleFromRules(attrs, cssRules) {
  const classes = String(attrs.class || '').split(/\s+/).filter(Boolean)
  const id = String(attrs.id || '').toLowerCase()
  const declarations = {}
  for (const rule of cssRules) {
    if (rule.selector.startsWith('.') && classes.includes(rule.selector.slice(1))) Object.assign(declarations, rule.declarations)
    else if (rule.selector.startsWith('#') && rule.selector.slice(1) === id) Object.assign(declarations, rule.declarations)
    else if (/^[a-z][\w-]*$/.test(rule.selector) && rule.selector === String(attrs._tag || '').toLowerCase()) Object.assign(declarations, rule.declarations)
  }
  return declarations
}

function parseColor(value) {
  const source = String(value == null ? '' : value).trim().toLowerCase()
  if (!source || source === 'none' || source === 'transparent' || source === 'currentcolor') return ''
  if (source.startsWith('#')) {
    if (source.length === 4) return '#' + source[1] + source[1] + source[2] + source[2] + source[3] + source[3]
    return source.slice(0, 7)
  }
  const rgb = source.match(/^rgba?\(([^)]+)\)$/)
  if (rgb) {
    const values = rgb[1].split(/[\s,]+/).map(Number)
    if (values.length >= 3) return '#' + values.slice(0, 3).map((item) => clamp(Math.round(item), 0, 255).toString(16).padStart(2, '0')).join('')
  }
  const named = {
    red: '#ff0000', green: '#00a651', lime: '#00ff00', blue: '#0000ff', cyan: '#00ffff', aqua: '#00ffff',
    magenta: '#ff00ff', fuchsia: '#ff00ff', yellow: '#ffff00', black: '#000000', white: '#ffffff',
    orange: '#ffa500', gold: '#d4af37', purple: '#800080', gray: '#808080', grey: '#808080',
  }
  return named[source] || ''
}

function isDash(value) {
  const text = String(value || '').trim()
  return text !== '' && text !== 'none' && text !== 'solid'
}

function parsePoints(value) {
  const nums = String(value || '').split(/[\s,]+/).map(Number).filter((item) => Number.isFinite(item))
  const points = []
  for (let index = 0; index + 1 < nums.length; index += 2) points.push([nums[index], nums[index + 1]])
  return points
}

function sampleCubic(p0, p1, p2, p3, steps = 10) {
  const out = []
  for (let index = 1; index <= steps; index += 1) {
    const t = index / steps
    const mt = 1 - t
    out.push([
      mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0],
      mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1],
    ])
  }
  return out
}

function sampleQuadratic(p0, p1, p2, steps = 8) {
  const out = []
  for (let index = 1; index <= steps; index += 1) {
    const t = index / steps
    const mt = 1 - t
    out.push([mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0], mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]])
  }
  return out
}

function sampleArc(start, end, rx, ry, phiDeg, largeArc, sweep, steps = 14) {
  let rxAbs = Math.abs(rx)
  let ryAbs = Math.abs(ry)
  if (rxAbs < EPSILON || ryAbs < EPSILON) return [end]
  const phi = (phiDeg * Math.PI) / 180
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  const dx = (start[0] - end[0]) / 2
  const dy = (start[1] - end[1]) / 2
  const x1p = cos * dx + sin * dy
  const y1p = -sin * dx + cos * dy
  const lambda = (x1p * x1p) / (rxAbs * rxAbs) + (y1p * y1p) / (ryAbs * ryAbs)
  if (lambda > 1) {
    const scale = Math.sqrt(lambda)
    rxAbs *= scale
    ryAbs *= scale
  }
  const sign = largeArc === sweep ? -1 : 1
  const numerator = Math.max(0, rxAbs * rxAbs * ryAbs * ryAbs - rxAbs * rxAbs * y1p * y1p - ryAbs * ryAbs * x1p * x1p)
  const denominator = rxAbs * rxAbs * y1p * y1p + ryAbs * ryAbs * x1p * x1p
  const coef = denominator > EPSILON ? sign * Math.sqrt(numerator / denominator) : 0
  const cxp = (coef * rxAbs * y1p) / ryAbs
  const cyp = (-coef * ryAbs * x1p) / rxAbs
  const cx = cos * cxp - sin * cyp + (start[0] + end[0]) / 2
  const cy = sin * cxp + cos * cyp + (start[1] + end[1]) / 2
  const angle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy
    const len = Math.max(EPSILON, Math.hypot(ux, uy) * Math.hypot(vx, vy))
    let value = Math.acos(clamp(dot / len, -1, 1))
    if (ux * vy - uy * vx < 0) value = -value
    return value
  }
  const ux = (x1p - cxp) / rxAbs
  const uy = (y1p - cyp) / ryAbs
  const vx = (-x1p - cxp) / rxAbs
  const vy = (-y1p - cyp) / ryAbs
  const theta1 = angle(1, 0, ux, uy)
  let delta = angle(ux, uy, vx, vy)
  if (sweep === 0 && delta > 0) delta -= Math.PI * 2
  if (sweep === 1 && delta < 0) delta += Math.PI * 2
  const out = []
  for (let index = 1; index <= steps; index += 1) {
    const theta = theta1 + (delta * index) / steps
    const x = cos * rxAbs * Math.cos(theta) - sin * ryAbs * Math.sin(theta) + cx
    const y = sin * rxAbs * Math.cos(theta) + cos * ryAbs * Math.sin(theta) + cy
    out.push([x, y])
  }
  return out
}

function parsePathData(data) {
  const tokens = String(data || '').match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []
  const subpaths = []
  let current = [0, 0]
  let start = [0, 0]
  let points = []
  let command = ''
  let index = 0
  let closed = false
  let previousCubic = null
  let previousQuadratic = null
  const pushSubpath = (forceClosed = false) => {
    if (points.length >= 2) subpaths.push({ points: points.slice(), closed: forceClosed || closed })
    points = []
    closed = false
  }
  const add = (point) => {
    if (points.length === 0 || Math.hypot(point[0] - points[points.length - 1][0], point[1] - points[points.length - 1][1]) > 0.00001) points.push(point)
  }
  while (index < tokens.length) {
    const token = tokens[index]
    if (/^[a-zA-Z]$/.test(token)) {
      if (/[zZ]/.test(token)) {
        closed = true
        if (points.length) add(start)
        pushSubpath(true)
        current = start
        previousCubic = previousQuadratic = null
        index += 1
        command = ''
        continue
      }
      command = token
      index += 1
      continue
    }
    if (!command) { index += 1; continue }
    const relative = command === command.toLowerCase()
    const upper = command.toUpperCase()
    const take = (count) => {
      const values = []
      for (let cursor = 0; cursor < count; cursor += 1) values.push(Number(tokens[index + cursor]))
      index += count
      return values
    }
    if (upper === 'M') {
      const [x, y] = take(2)
      const point = relative ? [current[0] + x, current[1] + y] : [x, y]
      if (points.length >= 2) pushSubpath(closed)
      points = [point]
      current = point
      start = point
      command = relative ? 'l' : 'L'
      previousCubic = previousQuadratic = null
    } else if (upper === 'L') {
      const [x, y] = take(2)
      current = relative ? [current[0] + x, current[1] + y] : [x, y]
      add(current)
      previousCubic = previousQuadratic = null
    } else if (upper === 'H') {
      const [x] = take(1)
      current = [relative ? current[0] + x : x, current[1]]
      add(current)
      previousCubic = previousQuadratic = null
    } else if (upper === 'V') {
      const [y] = take(1)
      current = [current[0], relative ? current[1] + y : y]
      add(current)
      previousCubic = previousQuadratic = null
    } else if (upper === 'C') {
      const [x1, y1, x2, y2, x, y] = take(6)
      const c1 = relative ? [current[0] + x1, current[1] + y1] : [x1, y1]
      const c2 = relative ? [current[0] + x2, current[1] + y2] : [x2, y2]
      const end = relative ? [current[0] + x, current[1] + y] : [x, y]
      for (const point of sampleCubic(current, c1, c2, end)) add(point)
      previousCubic = c2
      previousQuadratic = null
      current = end
    } else if (upper === 'S') {
      const [x2, y2, x, y] = take(4)
      const c1 = previousCubic ? [current[0] * 2 - previousCubic[0], current[1] * 2 - previousCubic[1]] : current
      const c2 = relative ? [current[0] + x2, current[1] + y2] : [x2, y2]
      const end = relative ? [current[0] + x, current[1] + y] : [x, y]
      for (const point of sampleCubic(current, c1, c2, end)) add(point)
      previousCubic = c2
      previousQuadratic = null
      current = end
    } else if (upper === 'Q') {
      const [x1, y1, x, y] = take(4)
      const control = relative ? [current[0] + x1, current[1] + y1] : [x1, y1]
      const end = relative ? [current[0] + x, current[1] + y] : [x, y]
      for (const point of sampleQuadratic(current, control, end)) add(point)
      previousQuadratic = control
      previousCubic = null
      current = end
    } else if (upper === 'T') {
      const [x, y] = take(2)
      const control = previousQuadratic ? [current[0] * 2 - previousQuadratic[0], current[1] * 2 - previousQuadratic[1]] : current
      const end = relative ? [current[0] + x, current[1] + y] : [x, y]
      for (const point of sampleQuadratic(current, control, end)) add(point)
      previousQuadratic = control
      previousCubic = null
      current = end
    } else if (upper === 'A') {
      const [rx, ry, rotation, largeArc, sweep, x, y] = take(7)
      const end = relative ? [current[0] + x, current[1] + y] : [x, y]
      for (const point of sampleArc(current, end, rx, ry, rotation, Number(largeArc) ? 1 : 0, Number(sweep) ? 1 : 0)) add(point)
      current = end
      previousCubic = previousQuadratic = null
    } else {
      index += 1
    }
  }
  if (points.length >= 2) pushSubpath(closed)
  return subpaths
}

function shapeSubpaths(tag, attrs) {
  if (tag === 'path') return parsePathData(attrs.d)
  if (tag === 'polyline' || tag === 'polygon') {
    const points = parsePoints(attrs.points)
    return points.length >= 2 ? [{ points, closed: tag === 'polygon' }] : []
  }
  if (tag === 'line') {
    const points = [[number(attrs.x1), number(attrs.y1)], [number(attrs.x2), number(attrs.y2)]]
    return [{ points, closed: false }]
  }
  if (tag === 'rect') {
    const x = number(attrs.x)
    const y = number(attrs.y)
    const width = number(attrs.width)
    const height = number(attrs.height)
    if (width <= 0 || height <= 0) return []
    return [{ points: [[x, y], [x + width, y], [x + width, y + height], [x, y + height]], closed: true }]
  }
  if (tag === 'circle' || tag === 'ellipse') {
    const cx = number(attrs.cx)
    const cy = number(attrs.cy)
    const rx = tag === 'circle' ? number(attrs.r) : number(attrs.rx)
    const ry = tag === 'circle' ? number(attrs.r) : number(attrs.ry)
    if (rx <= 0 || ry <= 0) return []
    const points = []
    for (let index = 0; index < 40; index += 1) {
      const theta = (index / 40) * Math.PI * 2
      points.push([cx + Math.cos(theta) * rx, cy + Math.sin(theta) * ry])
    }
    return [{ points, closed: true }]
  }
  return []
}

function matrixPoint(matrix, point, project) {
  const transformed = transformPoint(matrix, point[0], point[1])
  return project(transformed[0], transformed[1])
}

function polygonArea(points) {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const a = points[index]
    const b = points[(index + 1) % points.length]
    area += a[0] * b[1] - b[0] * a[1]
  }
  return Math.abs(area) / 2
}

function pointInPolygon(point, polygon) {
  let inside = false
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const xi = polygon[index][0]
    const yi = polygon[index][1]
    const xj = polygon[previous][0]
    const yj = polygon[previous][1]
    const intersect = yi > point[1] !== yj > point[1] && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi + EPSILON) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function segmentLength(points, closed) {
  let length = 0
  for (let index = 1; index < points.length; index += 1) length += Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1])
  if (closed && points.length > 1) length += Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1])
  return length
}

/** 把离散的 cut 线段按端点缝合为闭合轮廓；这样上传我们自己的刀模图也能识别外轮廓。 */
function stitchCutShapes(shapes) {
  if (!Array.isArray(shapes) || shapes.length === 0) return []
  const edges = []
  for (const shape of shapes) {
    const points = shape.points
    if (!Array.isArray(points) || points.length < 2) continue
    const closed = shape.closed
    const limit = closed ? points.length : points.length - 1
    for (let index = 0; index < limit; index += 1) {
      const a = points[index]
      const b = points[(index + 1) % points.length]
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02) continue
      edges.push({ a, b, used: false })
    }
  }
  if (edges.length === 0) return shapes
  const tolerance = 0.18
  const keyOf = (point) => Math.round(point[0] / tolerance) + ',' + Math.round(point[1] / tolerance)
  const adjacency = new Map()
  edges.forEach((edge, index) => {
    for (const key of [keyOf(edge.a), keyOf(edge.b)]) {
      if (!adjacency.has(key)) adjacency.set(key, [])
      adjacency.get(key).push(index)
    }
  })
  const result = []
  for (let startIndex = 0; startIndex < edges.length; startIndex += 1) {
    if (edges[startIndex].used) continue
    const first = edges[startIndex]
    first.used = true
    const points = [first.a, first.b]
    let current = first.b
    let guard = 0
    while (guard < edges.length + 2) {
      guard += 1
      const candidates = (adjacency.get(keyOf(current)) || []).filter((index) => !edges[index].used)
      if (candidates.length === 0) break
      let chosen = candidates.find((index) => Math.hypot(edges[index].a[0] - current[0], edges[index].a[1] - current[1]) < tolerance * 2)
      if (chosen === undefined) chosen = candidates[0]
      const edge = edges[chosen]
      edge.used = true
      const next = Math.hypot(edge.a[0] - current[0], edge.a[1] - current[1]) < tolerance * 2 ? edge.b : edge.a
      points.push(next)
      current = next
      if (Math.hypot(current[0] - points[0][0], current[1] - points[0][1]) < tolerance * 2) break
    }
    const closed = points.length >= 4 && Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < tolerance * 2
    if (closed) points[points.length - 1] = points[0]
    if (points.length >= 2) result.push({ kind: 'cut', points, closed, filled: false, color: first.color || '#c0392b', layerText: first.layerText || 'cut', strokeWidth: first.strokeWidth || 1 })
  }
  return result
}

const NAME_RULES = [
  ['foil', /foil|hot.?stamp|hot.?foil|烫金|烫印|电化铝|stamp/],
  ['uv', /spot.?uv|局部\s*uv|uv\s*光油|uv|ultraviolet/],
  ['emboss', /emboss|deboss|击凸|压凸|凹凸|压纹|浮雕/],
  ['window', /window|开窗|贴窗|开口/],
  ['varnish', /varnish|上光|光油|过油/],
  ['white', /white.?ink|白墨|涂白/],
  ['perf', /perf|齿线|打孔线|易撕/],
  ['bleed', /bleed|出血/],
  ['glue', /glue|粘口|糊口|糊盒/],
  ['crease', /crease|score|fold|压痕|折线|折痕/],
  ['cut', /cut|die|knife|刀线|模切|裁切|切/],
]

function classifyKind(layerText, color, dash) {
  const text = String(layerText || '').toLowerCase()
  for (const [kind, rule] of NAME_RULES) if (rule.test(text)) return kind
  if (color) {
    const hex = color.toLowerCase()
    if (/^#(f{2}|e[0-9a-f]|d[0-9a-f])0{4}$/.test(hex)) return 'cut'
    if (/^#(0{2}|1[0-9a-f]|2[0-9a-f])(00|0[0-9a-f])f{2}$/.test(hex)) return 'crease'
    if (/^#00f{2}f{2}$/.test(hex)) return 'perf'
    if (/^#f{2}00f{2}$/.test(hex)) return 'bleed'
    if (/^#(d4af37|ffa500|f{2}c000)$/.test(hex)) return 'foil'
  }
  if (dash) return 'crease'
  return 'cut'
}

function layerColor(kind) {
  return {
    cut: '#c0392b', crease: '#2f6fed', bleed: '#9aa7b8', perf: '#d97706', glue: '#b8860b',
    foil: '#b88a1a', uv: '#7c3aed', emboss: '#c2410c', window: '#0e7490', varnish: '#2563eb', white: '#94a3b8',
  }[kind] || '#5f6f82'
}

function normalizeColor(value) {
  return parseColor(value) || ''
}

export function analyzeSvg(svgText, options = {}) {
  const text = String(svgText || '').replace(/^\uFEFF/, '')
  const warnings = []
  const findings = []
  const unsupported = []
  const rootMatch = text.match(/<svg\b([^>]*)>/i)
  if (!rootMatch) throw new Error('文件不是有效的 SVG：缺少 <svg> 根元素。')
  const rootAttrs = parseAttributes(rootMatch[1])
  const viewBox = parseViewBox(rootAttrs.viewbox)
  const rootWidth = parseLength(rootAttrs.width)
  const rootHeight = parseLength(rootAttrs.height)
  let scale = number(options.unitScale, 0)
  let unit = 'mm'
  if (!(scale > 0)) {
    if (viewBox && rootWidth.mm > 0) {
      scale = rootWidth.mm / Math.max(EPSILON, viewBox.width)
      unit = rootWidth.unit
    } else if (viewBox && rootHeight.mm > 0) {
      scale = rootHeight.mm / Math.max(EPSILON, viewBox.height)
      unit = rootHeight.unit
    } else if (viewBox) {
      scale = 1
      unit = 'user'
      warnings.push('SVG 没有物理宽高单位，按 1 用户单位 = 1 mm 解析；请用 unitScale 或 mm 宽高修正。')
    } else if (rootWidth.mm > 0) {
      scale = UNIT_MM[rootWidth.unit] || UNIT_MM.px
      unit = rootWidth.unit
    } else {
      scale = UNIT_MM.px
      unit = 'px'
      warnings.push('SVG 缺少 viewBox/width/height，按 96dpi px 估算，可能无法保证 1:1 尺寸。')
    }
  }
  const viewWidth = viewBox ? viewBox.width : (rootWidth.value || 100)
  const viewHeight = viewBox ? viewBox.height : (rootHeight.value || 100)
  const offsetX = viewBox ? viewBox.x : 0
  const offsetY = viewBox ? viewBox.y : 0
  const project = (x, y) => [round((x - offsetX) * scale, 3), round((viewHeight - (y - offsetY)) * scale, 3)]
  const cssRules = parseCssRules(text)
  const cleanText = text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<defs\b[\s\S]*?<\/defs>/gi, '')
    .replace(/<clipPath\b[\s\S]*?<\/clipPath>/gi, '')
    .replace(/<mask\b[\s\S]*?<\/mask>/gi, '')
    .replace(/<symbol\b[\s\S]*?<\/symbol>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
  const shapes = []
  const stack = []
  let rootMatrix = identityMatrix()
  const rootStyle = { stroke: '', fill: '', strokeWidth: '', dash: '', layerText: '', classes: [] }
  const tagRe = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g
  let tagMatch = null
  while ((tagMatch = tagRe.exec(cleanText)) !== null) {
    const closing = tagMatch[1] === '/'
    const tag = tagMatch[2].toLowerCase()
    const attrs = parseAttributes(tagMatch[3])
    const selfClosing = tagMatch[4] === '/'
    if (closing) {
      if (tag === 'g' && stack.length > 0) stack.pop()
      continue
    }
    if (tag !== 'g' && tag !== 'svg' && !/^(path|polyline|polygon|line|rect|circle|ellipse)$/.test(tag)) {
      if (tag === 'text' || tag === 'image' || tag === 'use') unsupported.push(tag)
      continue
    }
    const parent = stack.length > 0 ? stack[stack.length - 1] : { matrix: rootMatrix, style: rootStyle }
    const transform = parseTransform(attrs.transform)
    const matrix = multiplyMatrix(parent.matrix, transform)
    const css = styleFromRules(attrs, cssRules)
    const inline = parseStyleDeclarations(attrs.style)
    const own = { ...css, ...inline }
    const style = {
      stroke: own.stroke || attrs.stroke || parent.style.stroke || '',
      fill: own.fill || attrs.fill || parent.style.fill || '',
      strokeWidth: own['stroke-width'] || attrs['stroke-width'] || parent.style.strokeWidth || '',
      dash: own['stroke-dasharray'] || attrs['stroke-dasharray'] || parent.style.dash || '',
      layerText: [parent.style.layerText, attrs.id, attrs.class, attrs['inkscape:label'], attrs['data-name'], attrs['data-layer']].filter(Boolean).join(' ').trim(),
      classes: String(attrs.class || '').split(/\s+/).filter(Boolean),
    }
    if (tag === 'g') {
      if (!selfClosing) stack.push({ matrix, style })
      continue
    }
    if (tag === 'svg') {
      rootMatrix = matrix
      continue
    }
    const annotation = /(^|\s)(frame|border|hair|hairline|dim|dimension|title|note|annotation|legend)(\s|$)/i.test(style.layerText) || /图框|标题|尺寸标注|注释|图例/.test(style.layerText)
    if (annotation) continue
    const color = normalizeColor(style.stroke) || normalizeColor(style.fill)
    const kind = annotation ? 'other' : classifyKind(style.layerText, color, isDash(style.dash))
    if (kind === 'other') {
      unsupported.push(tag)
      continue
    }
    for (const subpath of shapeSubpaths(tag, attrs)) {
      const points = subpath.points.map((point) => matrixPoint(matrix, point, project))
      if (points.length >= 2) {
        shapes.push({
          tag,
          kind,
          points,
          closed: Boolean(subpath.closed),
          filled: Boolean(style.fill && style.fill !== 'none' && (!style.stroke || style.stroke === 'none')),
          strokeWidth: number(style.strokeWidth, 1),
          color: color || layerColor(kind),
          layerText: style.layerText || kind,
        })
      }
    }
  }
  if (shapes.length === 0) throw new Error('SVG 中没有可解析的刀线/压痕/工艺路径；请检查 path/polyline 图层。')
  const stitchedCuts = stitchCutShapes(shapes.filter((shape) => shape.kind === 'cut'))
  const cutShapes = stitchedCuts.length > 0 ? stitchedCuts : shapes.filter((shape) => shape.kind === 'cut')
  const designShapes = shapes.filter((shape) => shape.kind !== 'bleed')
  const bboxShapes = cutShapes.length > 0 ? cutShapes : designShapes
  const allPoints = bboxShapes.flatMap((shape) => shape.points)
  const minX = Math.min(...allPoints.map((point) => point[0]))
  const minY = Math.min(...allPoints.map((point) => point[1]))
  const maxX = Math.max(...allPoints.map((point) => point[0]))
  const maxY = Math.max(...allPoints.map((point) => point[1]))
  const widthMm = round(maxX - minX, 2)
  const heightMm = round(maxY - minY, 2)
  const closedCuts = cutShapes.filter((shape) => shape.closed && shape.points.length >= 3)
  const outer = closedCuts.slice().sort((left, right) => polygonArea(right.points) - polygonArea(left.points))[0] || null
  const holes = outer ? closedCuts.filter((shape) => shape !== outer && polygonArea(shape.points) < polygonArea(outer.points) && pointInPolygon(shape.points[0], outer.points)) : []
  const extraOutlines = outer ? closedCuts.filter((shape) => shape !== outer && !holes.includes(shape)) : []
  if (extraOutlines.length > 0) findings.push({ severity: 'medium', code: 'multiple-disconnected-outlines', title: '存在多个互不包含的闭合刀线', detail: '除最大外轮廓外还有 ' + extraOutlines.length + ' 个闭合轮廓，当前只把最大轮廓作为排样材料边界。', suggestion: '确认是否应合并为同一刀版；多件套方案请拆成多个 SVG 或补充多件排样数据。' })
  if (!outer) findings.push({ severity: 'high', code: 'no-closed-cut', title: '没有闭合刀线外轮廓', detail: '未找到闭合 cut 图层，无法建立材料边界与拼版单元。', suggestion: '在 SVG 中用闭合 path/polygon 或标记 cut/刀线图层绘制外轮廓。' })
  const openCuts = cutShapes.filter((shape) => !shape.closed)
  if (openCuts.length > 0) findings.push({ severity: 'medium', code: 'open-cut-lines', title: '存在开放刀线', detail: '有 ' + openCuts.length + ' 条 cut 路径未闭合；可能是半切/虚线或漏闭合。', suggestion: '确认开放线是否为半切/压痕；外轮廓必须闭合。' })
  if (!shapes.some((shape) => shape.kind === 'crease')) findings.push({ severity: 'medium', code: 'no-crease', title: '没有压痕/折线图层', detail: '未识别到 crease/压痕路径，无法判断折叠结构。', suggestion: '把折线放到 crease/压痕图层，或命名包含 fold/crease。' })
  if (unsupported.length > 0) findings.push({ severity: 'low', code: 'unsupported-elements', title: '部分 SVG 元素未解析', detail: '跳过：' + Array.from(new Set(unsupported)).join('、'), suggestion: '刀版请使用 path/polyline 等矢量几何，文字需转曲，图片需转为矢量。' })
  const tiny = shapes.flatMap((shape) => {
    const segments = []
    for (let index = 1; index < shape.points.length; index += 1) segments.push([shape.points[index - 1], shape.points[index]])
    return segments.filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5)
  })
  if (tiny.length > 0) findings.push({ severity: 'medium', code: 'tiny-segments', title: '存在极短线段', detail: '检测到 ' + tiny.length + ' 条小于 0.5 mm 的线段，可能造成刀模/压痕不可制造。', suggestion: '合并短线段或放大特征；与刀模厂确认最小特征。' })
  const materialAreaMm2 = outer ? Math.max(0, polygonArea(outer.points) - holes.reduce((sum, hole) => sum + polygonArea(hole.points), 0)) : widthMm * heightMm
  const processShapes = shapes.filter((shape) => ['foil', 'uv', 'emboss', 'window', 'varnish', 'white', 'perf'].includes(shape.kind))
  const processMap = new Map()
  for (const shape of processShapes) {
    const key = shape.kind + '|' + shape.layerText
    if (!processMap.has(key)) processMap.set(key, {
      id: 'process-' + (processMap.size + 1),
      kind: shape.kind,
      name: shape.layerText || shape.kind,
      color: shape.color || layerColor(shape.kind),
      paths: [],
      filled: shape.filled,
      strokeWidth: shape.strokeWidth,
    })
    processMap.get(key).paths.push(shape)
  }
  const processes = Array.from(processMap.values())
  for (const process of processes) {
    if (outer && process.paths.some((shape) => shape.points.some((point) => !pointInPolygon(point, outer.points)))) {
      findings.push({ severity: 'medium', code: 'process-outside-die', title: '工艺图层超出刀线', detail: process.name + ' 有元素在外轮廓之外。', suggestion: '把烫金/UV/击凸等工艺限制在刀线内并留安全距离。' })
    }
  }
  if (processes.length === 0) findings.push({ severity: 'low', code: 'no-process-layer', title: '未发现特殊工艺图层', detail: '没有 foil/uv/emboss/window 等命名图层；如有多工艺，请按图层命名。', suggestion: '用独立图层命名烫金/UV/击凸/开窗等，或使用独立颜色/class。' })
  const unitText = unit === 'user' ? '用户单位（按 mm 假设）' : unit.toUpperCase()
  const cutLengthMm = cutShapes.reduce((sum, shape) => sum + segmentLength(shape.points, shape.closed), 0)
  const creaseLengthMm = shapes.filter((shape) => shape.kind === 'crease').reduce((sum, shape) => sum + segmentLength(shape.points, shape.closed), 0)
  const layers = []
  const layerKeys = new Set()
  for (const shape of cutShapes.concat(shapes.filter((item) => item.kind !== 'cut'))) {
    const key = shape.kind + '|' + shape.layerText
    if (layerKeys.has(key)) continue
    layerKeys.add(key)
    const source = shape.kind === 'cut' ? cutShapes : shapes.filter((item) => item.kind !== 'cut')
    const count = source.filter((item) => item.kind === shape.kind && item.layerText === shape.layerText).length
    layers.push({ kind: shape.kind, name: shape.layerText || shape.kind, color: shape.color || layerColor(shape.kind), pathCount: count })
  }
  const bleedMm = Math.max(0, number(options.bleedMm, 3))
  const flatPaths = [
    ...cutShapes.map((shape) => ({ points: shape.points, kind: 'cut', label: shape.layerText, closed: shape.closed })),
    ...shapes.filter((shape) => ['crease', 'perf', 'bleed', 'glue'].includes(shape.kind)).map((shape) => ({ points: shape.points, kind: shape.kind, label: shape.layerText, closed: shape.closed })),
  ]
  const pathsByKind = {}
  for (const kind of ['cut', 'crease', 'perf', 'bleed', 'glue']) pathsByKind[kind] = flatPaths.filter((path) => path.kind === kind).map((path) => path.points)
  const flat = {
    widthMm, heightMm, minX: round(minX, 3), minY: round(minY, 3),
    paths: flatPaths,
    pathsByKind,
    processLayers: processes.map((process) => ({
      id: process.id, kind: process.kind, name: process.name, color: process.color,
      paths: process.paths.map((shape) => ({ points: shape.points, closed: shape.closed, filled: shape.filled })),
    })),
    labels: [], dims: [
      { x1: minX, y1: minY, x2: maxX, y2: minY, offset: -10, text: '展开宽 ' + widthMm, orientation: 'h' },
      { x1: minX, y1: minY, x2: minX, y2: maxY, offset: -12, text: '展开高 ' + heightMm, orientation: 'v' },
    ],
    bleedOutline: [[minX - bleedMm, minY - bleedMm], [maxX + bleedMm, minY - bleedMm], [maxX + bleedMm, maxY + bleedMm], [minX - bleedMm, maxY + bleedMm]],
    metrics: {
      dielineAreaMm2: round(materialAreaMm2, 2),
      boardAreaMm2: round(widthMm * heightMm, 2),
      printableAreaMm2: round(Math.max(0, materialAreaMm2), 2),
      glueAreaMm2: 0,
      panelCount: closedCuts.length,
    },
    outerContour: outer ? outer.points : null,
    holes: holes.map((hole) => hole.points),
    unit,
    unitScale: round(scale, 6),
    viewBox,
    sourceWidth: rootWidth,
    sourceHeight: rootHeight,
  }
  const analysis = {
    schema: 'planb-pack/svg-analysis/v1',
    filename: String(options.filename || ''),
    units: { unit, unitScale: round(scale, 6), viewBox, widthAttr: rootAttrs.width || '', heightAttr: rootAttrs.height || '' },
    bbox: { minX: round(minX, 2), minY: round(minY, 2), maxX: round(maxX, 2), maxY: round(maxY, 2), widthMm, heightMm },
    materialAreaMm2: round(materialAreaMm2, 2),
    cutLengthMm: round(cutLengthMm, 2),
    creaseLengthMm: round(creaseLengthMm, 2),
    pathCount: cutShapes.length + shapes.filter((shape) => shape.kind !== 'cut').length,
    layers,
    processes: processes.map((process) => ({ id: process.id, kind: process.kind, name: process.name, color: process.color, pathCount: process.paths.length, filled: process.filled })),
    holes: holes.length,
    outerClosed: Boolean(outer),
    findings,
    warnings,
    verdict: findings.some((item) => item.severity === 'high') ? 'fail' : findings.some((item) => item.severity === 'medium') ? 'conditional' : 'ok',
    unitText,
  }
  return { flat, analysis, outerContour: outer ? outer.points : null, holes: holes.map((hole) => hole.points) }
}

export default { analyzeSvg }
