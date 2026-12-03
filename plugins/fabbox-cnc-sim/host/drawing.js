/**
 * 图纸解析：DXF / SVG 二维轮廓与孔，STL 顶面高度场。
 *
 * 只服务三轴钻铣：2D 图纸拆成外轮廓、内轮廓与圆孔；STL 只取 Z 向顶面高度场，
 * 倒扣、深槽侧壁和内部空腔不参与后续刀路与对比。
 */
import fs from 'node:fs/promises'
import path from 'node:path'

const MAX_LOOP_POINTS = 4000
const CHAIN_TOLERANCE = 1e-3

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function uniquePush(list, value) {
  if (!list.includes(value)) list.push(value)
}

function pointsBounds(points) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of points) {
    if (point.x < minX) minX = point.x
    if (point.y < minY) minY = point.y
    if (point.x > maxX) maxX = point.x
    if (point.y > maxY) maxY = point.y
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
}

function dedupeLoop(points) {
  const result = []
  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue
    const previous = result[result.length - 1]
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 1e-5) continue
    result.push({ x: point.x, y: point.y })
    if (result.length >= MAX_LOOP_POINTS) break
  }
  if (result.length > 2) {
    const first = result[0]
    const last = result[result.length - 1]
    if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-5) result.pop()
  }
  return result
}

function loopArea(points) {
  let sum = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    sum += current.x * next.y - next.x * current.y
  }
  return sum / 2
}

function pointInLoop(point, loop) {
  let inside = false
  for (let index = 0, previous = loop.length - 1; index < loop.length; previous = index, index += 1) {
    const a = loop[index]
    const b = loop[previous]
    if ((a.y > point.y) !== (b.y > point.y) && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** 圆/圆弧采样；闭合圆返回整圆。 */
function sampleArc(cx, cy, radius, startAngle, sweep, maxStep = Math.PI / 24) {
  const steps = Math.max(6, Math.min(96, Math.ceil(Math.abs(sweep) / maxStep)))
  const points = []
  for (let index = 0; index < steps; index += 1) {
    const angle = startAngle + (sweep * index) / steps
    points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius })
  }
  return points
}

/** DXF 的 bulge 圆弧：把两个顶点之间的弧展开成短折线（不含首点）。 */
function bulgePoints(from, to, bulge) {
  if (!bulge || Math.abs(bulge) < 1e-9) return [to]
  const dx = to.x - from.x
  const dy = to.y - from.y
  const chord = Math.hypot(dx, dy)
  if (chord < 1e-9) return [to]
  const theta = 4 * Math.atan(bulge)
  const radius = chord / (2 * Math.sin(theta / 2))
  const h = radius * Math.cos(theta / 2)
  const ux = dx / chord
  const uy = dy / chord
  const cx = (from.x + to.x) / 2 - h * uy
  const cy = (from.y + to.y) / 2 + h * ux
  const startAngle = Math.atan2(from.y - cy, from.x - cx)
  const steps = Math.max(4, Math.min(64, Math.ceil(Math.abs(theta) / (Math.PI / 18))))
  const points = []
  for (let index = 1; index < steps; index += 1) {
    const angle = startAngle + (theta * index) / steps
    points.push({ x: cx + Math.cos(angle) * Math.abs(radius), y: cy + Math.sin(angle) * Math.abs(radius) })
  }
  points.push(to)
  return points
}

function verticesToLoop(vertices, closed) {
  const points = []
  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index]
    const next = vertices[(index + 1) % vertices.length]
    points.push({ x: current.x, y: current.y })
    if (current.bulge && next && index + 1 <= vertices.length - 1) {
      const arc = bulgePoints(current, next, current.bulge)
      for (const point of arc) points.push(point)
    } else if (current.bulge && next && index === vertices.length - 1 && closed) {
      for (const point of bulgePoints(current, next, current.bulge)) points.push(point)
    }
  }
  return points
}

function chainSegments(segments, warnings) {
  const loops = []
  if (!segments.length) return loops
  const keyOf = (point) => round(point.x * 1000) + ':' + round(point.y * 1000)
  const map = new Map()
  segments.forEach((segment, index) => {
    for (const point of segment) {
      const key = keyOf(point)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(index)
    }
  })
  const used = new Set()
  for (let index = 0; index < segments.length; index += 1) {
    if (used.has(index)) continue
    used.add(index)
    const points = [segments[index][0], segments[index][1]]
    let current = segments[index][1]
    for (let guard = 0; guard < segments.length; guard += 1) {
      if (keyOf(current) === keyOf(points[0])) break
      const candidates = (map.get(keyOf(current)) || []).filter((candidate) => !used.has(candidate))
      if (!candidates.length) break
      const nextIndex = candidates[0]
      used.add(nextIndex)
      const next = segments[nextIndex]
      current = keyOf(next[0]) === keyOf(current) ? next[1] : next[0]
      points.push(current)
    }
    if (points.length >= 3 && keyOf(current) === keyOf(points[0])) loops.push(points)
    else uniquePush(warnings, '图纸有未闭合的直线/圆弧链，已跳过。')
  }
  return loops
}

function round(value) {
  return Math.round(value * 1000) / 1000
}

function parseDxf(text) {
  const warnings = []
  const lines = text.split(/\r?\n/)
  const pairs = []
  for (let index = 0; index + 1 < lines.length; index += 2) {
    const code = Number(lines[index].trim())
    if (!Number.isFinite(code)) continue
    pairs.push({ code, value: lines[index + 1].trim() })
  }
  let units = 0
  for (let index = 0; index < pairs.length - 1; index += 1) {
    if (pairs[index].code === 9 && pairs[index].value === '$INSUNITS') {
      units = finite(pairs[index + 1].value, 0)
      break
    }
  }
  const scale = units === 1 ? 25.4 : units === 2 ? 304.8 : units === 4 ? 1 : units === 5 ? 10 : units === 6 ? 1000 : 1
  if (![1, 2, 4, 5, 6].includes(units)) uniquePush(warnings, 'DXF 未声明可识别的单位，按毫米解析。')

  let inEntities = false
  let current = null
  const entities = []
  const flush = () => {
    if (current && current.type && current.type !== 'VERTEX' && current.type !== 'SEQEND') entities.push(current)
    current = null
  }
  for (let index = 0; index < pairs.length; index += 1) {
    const pair = pairs[index]
    if (pair.code === 0 && pair.value === 'SECTION') {
      const name = pairs[index + 1] && pairs[index + 1].code === 2 ? pairs[index + 1].value : ''
      inEntities = name === 'ENTITIES'
      index += 1
      continue
    }
    if (!inEntities) continue
    if (pair.code === 0 && pair.value === 'ENDSEC') break
    if (pair.code === 0) {
      flush()
      current = { type: pair.value, values: [] }
      if (pair.value === 'VERTEX') {
        const polyline = [...entities].reverse().find((entity) => entity.type === 'POLYLINE')
        current = { type: 'VERTEX', values: [], owner: polyline || null }
      }
      continue
    }
    if (!current) continue
    current.values.push({ code: pair.code, value: pair.value })
  }
  flush()

  const loops = []
  const circles = []
  const segments = []
  let ignored = 0
  const first = (entity, code, fallback = 0) => {
    const found = entity.values.find((item) => item.code === code)
    return found ? finite(found.value, fallback) : fallback
  }
  const verticesOf = (entity) => {
    const vertices = []
    for (const item of entity.values) {
      if (item.code === 10) vertices.push({ x: finite(item.value) * scale, y: 0, bulge: 0 })
      else if (item.code === 20 && vertices.length) vertices[vertices.length - 1].y = finite(item.value) * scale
      else if (item.code === 42 && vertices.length) vertices[vertices.length - 1].bulge = finite(item.value)
    }
    return vertices
  }

  for (const entity of entities) {
    if (entity.type === 'LWPOLYLINE' || entity.type === 'POLYLINE') {
      const vertices = verticesOf(entity)
      const closed = (first(entity, 70) & 1) === 1
      if (vertices.length < 2) continue
      const points = verticesToLoop(vertices, closed)
      if (points.length >= 3) loops.push(points)
      if (!closed) uniquePush(warnings, 'DXF 有未闭合的多段线，已按闭合轮廓处理。')
    } else if (entity.type === 'LINE') {
      segments.push([
        { x: first(entity, 10) * scale, y: first(entity, 20) * scale },
        { x: first(entity, 11) * scale, y: first(entity, 21) * scale },
      ])
    } else if (entity.type === 'CIRCLE') {
      const cx = first(entity, 10) * scale
      const cy = first(entity, 20) * scale
      const radius = Math.abs(first(entity, 40) * scale)
      if (radius > 0.01) circles.push({ x: cx, y: cy, r: radius })
    } else if (entity.type === 'ARC') {
      const cx = first(entity, 10) * scale
      const cy = first(entity, 20) * scale
      const radius = Math.abs(first(entity, 40) * scale)
      const start = (first(entity, 50) * Math.PI) / 180
      const end = (first(entity, 51) * Math.PI) / 180
      if (radius <= 0.01) continue
      let sweep = end - start
      while (sweep <= 0) sweep += Math.PI * 2
      const points = sampleArc(cx, cy, radius, start, sweep)
      for (let index = 1; index < points.length; index += 1) segments.push([points[index - 1], points[index]])
    } else if (entity.type === 'VERTEX' || entity.type === 'SEQEND') {
      // 顶点已并入 POLYLINE 的 values。
    } else if (['SPLINE', 'ELLIPSE', 'INSERT', 'MTEXT', 'TEXT', 'DIMENSION', 'HATCH'].includes(entity.type)) {
      ignored += 1
    }
  }
  for (const points of chainSegments(segments, warnings)) loops.push(points)
  if (ignored) uniquePush(warnings, 'DXF 中 ' + ignored + ' 个 SPLINE/文字/填充/块参照实体未解析，已跳过。')
  return { kind: '2d', loops, circles, warnings, units, scale }
}

function parseSvgPath(data, warnings) {
  const tokens = String(data).match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []
  const subpaths = []
  let points = []
  let index = 0
  let command = 'M'
  let x = 0
  let y = 0
  let startX = 0
  let startY = 0
  const take = () => Number(tokens[index++])
  const flush = () => {
    if (points.length >= 2) subpaths.push(points)
    points = []
  }
  while (index < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[index])) {
      command = tokens[index++]
      if (command === 'Z' || command === 'z') {
        x = startX
        y = startY
        if (points.length) points.push({ x, y })
        flush()
        continue
      }
    }
    const relative = command === command.toLowerCase()
    const upper = command.toUpperCase()
    if (upper === 'M' || upper === 'L') {
      const nx = take()
      const ny = take()
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) break
      x = relative ? x + nx : nx
      y = relative ? y + ny : ny
      if (upper === 'M') {
        flush()
        startX = x
        startY = y
        command = relative ? 'l' : 'L'
      }
      points.push({ x, y })
    } else if (upper === 'H') {
      const nx = take()
      x = relative ? x + nx : nx
      points.push({ x, y })
    } else if (upper === 'V') {
      const ny = take()
      y = relative ? y + ny : ny
      points.push({ x, y })
    } else if (upper === 'C' || upper === 'Q') {
      const count = upper === 'C' ? 3 : 2
      const args = []
      for (let item = 0; item < count * 2; item += 1) args.push(take())
      const baseX = relative ? x : 0
      const baseY = relative ? y : 0
      const endX = baseX + args[args.length - 2]
      const endY = baseY + args[args.length - 1]
      const start = { x, y }
      for (let step = 1; step <= 12; step += 1) {
        const t = step / 12
        if (upper === 'C') {
          const p1 = { x: baseX + args[0], y: baseY + args[1] }
          const p2 = { x: baseX + args[2], y: baseY + args[3] }
          const p3 = { x: endX, y: endY }
          const u = 1 - t
          points.push({
            x: u * u * u * start.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
            y: u * u * u * start.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
          })
        } else {
          const p1 = { x: baseX + args[0], y: baseY + args[1] }
          const u = 1 - t
          points.push({
            x: u * u * start.x + 2 * u * t * p1.x + t * t * endX,
            y: u * u * start.y + 2 * u * t * p1.y + t * t * endY,
          })
        }
      }
      x = endX
      y = endY
    } else if (upper === 'A') {
      const rx = take()
      const ry = take()
      take()
      take()
      take()
      const nx = take()
      const ny = take()
      const endX = relative ? x + nx : nx
      const endY = relative ? y + ny : ny
      // 圆弧按若干短直线近似；弧半径很小时等价于倒角。
      const radius = Math.max(Math.abs(rx), Math.abs(ry))
      const chord = Math.hypot(endX - x, endY - y)
      const steps = radius > 0.2 ? Math.max(3, Math.min(24, Math.ceil(chord / Math.max(0.5, radius / 4)))) : 1
      for (let step = 1; step <= steps; step += 1) {
        const t = step / steps
        points.push({ x: x + (endX - x) * t, y: y + (endY - y) * t })
      }
      uniquePush(warnings, 'SVG 的圆弧 A 命令按折线近似；需要精确圆弧请用 DXF。')
      x = endX
      y = endY
    } else {
      index += 1
    }
  }
  flush()
  return subpaths
}

function parseSvg(text) {
  const warnings = []
  const loops = []
  const circles = []
  const segments = []
  const attribute = (tag, name) => {
    const match = new RegExp(name + '\\s*=\\s*"([^"]+)"', 'i').exec(tag)
    return match ? match[1] : ''
  }
  const numberList = (value) => (String(value).match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []).map(Number)
  if (/transform\s*=\s*"/i.test(text)) uniquePush(warnings, 'SVG 的 transform 属性未应用；请先把图纸烘焙到同一坐标系。')
  for (const tag of text.match(/<[^>]+>/g) || []) {
    const type = /^<\s*([a-zA-Z]+)/.exec(tag)
    if (!type) continue
    const name = type[1].toLowerCase()
    if (name === 'path') {
      const data = attribute(tag, 'd')
      if (!data) continue
      for (const points of parseSvgPath(data, warnings)) loops.push(points)
    } else if (name === 'rect') {
      const x = finite(attribute(tag, 'x'), 0)
      const y = finite(attribute(tag, 'y'), 0)
      const width = finite(attribute(tag, 'width'), 0)
      const height = finite(attribute(tag, 'height'), 0)
      if (width > 0 && height > 0) loops.push([{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }])
    } else if (name === 'circle' || name === 'ellipse') {
      const cx = finite(attribute(tag, 'cx'), 0)
      const cy = finite(attribute(tag, 'cy'), 0)
      const radius = name === 'circle' ? finite(attribute(tag, 'r'), 0) : Math.max(finite(attribute(tag, 'rx'), 0), finite(attribute(tag, 'ry'), 0))
      if (radius > 0.01) circles.push({ x: cx, y: cy, r: radius })
    } else if (name === 'line') {
      segments.push([
        { x: finite(attribute(tag, 'x1'), 0), y: finite(attribute(tag, 'y1'), 0) },
        { x: finite(attribute(tag, 'x2'), 0), y: finite(attribute(tag, 'y2'), 0) },
      ])
    } else if (name === 'polygon' || name === 'polyline') {
      const values = numberList(attribute(tag, 'points'))
      const points = []
      for (let index = 0; index + 1 < values.length; index += 2) points.push({ x: values[index], y: values[index + 1] })
      if (points.length >= 3) loops.push(points)
    }
  }
  for (const points of chainSegments(segments, warnings)) loops.push(points)
  if (/width\s*=\s*"\s*[\d.]+px/i.test(text)) uniquePush(warnings, 'SVG 使用 px 尺寸，按 1 px = 1 mm 解析。')
  // SVG 的 Y 轴向下，统一翻成机床坐标的 Y 向上。
  const flip = (points) => points.map((point) => ({ x: point.x, y: -point.y }))
  return {
    kind: '2d',
    loops: loops.map(flip),
    circles: circles.map((circle) => ({ x: circle.x, y: -circle.y, r: circle.r })),
    warnings,
    units: 1,
    scale: 1,
  }
}

function parseStl(buffer) {
  const warnings = []
  const positions = []
  if (buffer.length >= 84) {
    const count = buffer.readUInt32LE(80)
    if (count > 0 && buffer.length >= 84 + count * 50) {
      for (let index = 0; index < count; index += 1) {
        const offset = 84 + index * 50 + 12
        for (let vertex = 0; vertex < 3; vertex += 1) {
          positions.push(buffer.readFloatLE(offset + vertex * 12), buffer.readFloatLE(offset + vertex * 12 + 4), buffer.readFloatLE(offset + vertex * 12 + 8))
        }
      }
      return { kind: '3d', positions, warnings, units: 1 }
    }
  }
  const text = buffer.toString('utf8')
  const vertexPattern = /vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g
  let match
  while ((match = vertexPattern.exec(text))) positions.push(Number(match[1]), Number(match[2]), Number(match[3]))
  if (!positions.length) throw new Error('STL 中没有可读的三角面片')
  if (positions.length % 9 !== 0) uniquePush(warnings, 'STL 顶点数不是 3 的倍数，末尾面片可能被忽略。')
  return { kind: '3d', positions, warnings, units: 1 }
}

function positionsBounds(positions) {
  let minX = Infinity
  let minY = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxZ = -Infinity
  for (let index = 0; index + 2 < positions.length; index += 3) {
    const x = positions[index]
    const y = positions[index + 1]
    const z = positions[index + 2]
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (z < minZ) minZ = z
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
    if (z > maxZ) maxZ = z
  }
  return { minX, minY, minZ, maxX, maxY, maxZ, width: maxX - minX, depth: maxY - minY, height: maxZ - minZ }
}

/** 把二维闭环分成外轮廓、内轮廓与圆孔；圆孔不再生成轮廓刀路。 */
function classifyLoops(rawLoops, circles, warnings) {
  const loops = []
  for (const raw of rawLoops) {
    const points = dedupeLoop(raw)
    if (points.length < 3) continue
    const area = loopArea(points)
    if (Math.abs(area) < 0.01) continue
    loops.push({ points, area })
  }
  loops.sort((a, b) => Math.abs(b.area) - Math.abs(a.area))
  const outerLoops = []
  const innerLoops = []
  for (const loop of loops) {
    let level = 0
    for (const other of loops) {
      if (other === loop || Math.abs(other.area) <= Math.abs(loop.area)) continue
      if (pointInLoop(loop.points[0], other.points)) level += 1
    }
    loop.level = level
    loop.kind = level % 2 === 0 ? 'outer' : 'inner'
  }
  const holes = []
  for (const circle of circles) {
    const point = { x: circle.x, y: circle.y }
    let insideLevel = -1
    let insideLoop = null
    for (const loop of loops) {
      if (Math.abs(loop.area) < 0.01) continue
      if (pointInLoop(point, loop.points)) {
        if (!insideLoop || Math.abs(loop.area) < Math.abs(insideLoop.area)) {
          insideLoop = loop
          insideLevel = loop.level
        }
      }
    }
    if (insideLoop && insideLevel >= 0) {
      holes.push({ id: '', x: circle.x, y: circle.y, r: circle.r, level: insideLevel })
    } else {
      // 独立圆形零件：按外轮廓处理。
      const points = []
      const steps = Math.max(24, Math.min(96, Math.ceil((Math.PI * 2 * circle.r) / 1.2)))
      for (let index = 0; index < steps; index += 1) {
        const angle = (index / steps) * Math.PI * 2
        points.push({ x: circle.x + Math.cos(angle) * circle.r, y: circle.y + Math.sin(angle) * circle.r })
      }
      loops.push({ points, area: Math.PI * circle.r * circle.r, level: 0, kind: 'outer' })
    }
  }
  for (const loop of loops) {
    if (loop.kind === 'outer') outerLoops.push(loop)
    else innerLoops.push(loop)
  }
  holes.forEach((hole, index) => { hole.id = 'H' + (index + 1) })
  if (outerLoops.length > 1) uniquePush(warnings, '图纸有 ' + outerLoops.length + ' 个独立外轮廓，按多件同板加工。')
  if (innerLoops.length) uniquePush(warnings, '图纸有 ' + innerLoops.length + ' 个非圆内轮廓，按穿槽/穿孔刀路处理。')
  return { outerLoops, innerLoops, holes }
}

export async function inspectDrawing(filePath) {
  const extension = path.extname(filePath).toLowerCase()
  if (extension === '.dxf') {
    const text = await fs.readFile(filePath, 'utf8')
    const parsed = parseDxf(text)
    const classified = classifyLoops(parsed.loops, parsed.circles, parsed.warnings)
    const all = classified.outerLoops.flatMap((loop) => loop.points)
    if (!all.length) throw new Error('DXF 中没有可用的闭合轮廓')
    return {
      kind: '2d',
      extension,
      units: parsed.units === 1 ? 'inch' : 'mm',
      warnings: parsed.warnings,
      ...classified,
      bounds: pointsBounds(all),
      counts: { outer: classified.outerLoops.length, inner: classified.innerLoops.length, holes: classified.holes.length },
    }
  }
  if (extension === '.svg') {
    const text = await fs.readFile(filePath, 'utf8')
    const parsed = parseSvg(text)
    const classified = classifyLoops(parsed.loops, parsed.circles, parsed.warnings)
    const all = classified.outerLoops.flatMap((loop) => loop.points)
    if (!all.length) throw new Error('SVG 中没有可用的闭合轮廓')
    return {
      kind: '2d',
      extension,
      units: 'mm',
      warnings: parsed.warnings,
      ...classified,
      bounds: pointsBounds(all),
      counts: { outer: classified.outerLoops.length, inner: classified.innerLoops.length, holes: classified.holes.length },
    }
  }
  if (extension === '.stl') {
    const buffer = await fs.readFile(filePath)
    const parsed = parseStl(buffer)
    const bounds = positionsBounds(parsed.positions)
    if (!(bounds.width > 0) || !(bounds.depth > 0)) throw new Error('STL 包围盒无效，无法作为三轴加工目标')
    return {
      kind: '3d',
      extension,
      units: 'mm',
      warnings: parsed.warnings,
      positions: parsed.positions,
      bounds,
      counts: { triangles: Math.floor(parsed.positions.length / 9) },
    }
  }
  throw new Error('图纸只支持 DXF、SVG、STL；DWG/PDF/STEP 请先用 CAD 插件转换成 DXF/SVG/STL。')
}

/**
 * STL 顶面高度场：按三角面片光栅化取每格最高 Z，空洞用最近邻补齐。
 * 只取顶面，侧壁与倒扣不进入比较。
 */
export function stlHeightmap(inspected, options = {}) {
  const bounds = inspected.bounds
  const targetCells = Math.max(40, Math.min(320, Math.round(finite(options.resolution, 200))))
  const margin = Math.max(0, finite(options.margin, 4))
  const x0 = bounds.minX - margin
  const x1 = bounds.maxX + margin
  const y0 = bounds.minY - margin
  const y1 = bounds.maxY + margin
  const aspect = (x1 - x0) / Math.max(1e-6, y1 - y0)
  const cols = aspect >= 1 ? targetCells : Math.max(40, Math.round(targetCells * aspect))
  const rows = aspect >= 1 ? Math.max(40, Math.round(targetCells / aspect)) : targetCells
  const values = new Float32Array(cols * rows)
  values.fill(NaN)
  const positions = inspected.positions
  for (let index = 0; index + 8 < positions.length; index += 9) {
    const ax = positions[index]; const ay = positions[index + 1]; const az = positions[index + 2]
    const bx = positions[index + 3]; const by = positions[index + 4]; const bz = positions[index + 5]
    const cx = positions[index + 6]; const cy = positions[index + 7]; const cz = positions[index + 8]
    const minX = Math.min(ax, bx, cx)
    const maxX = Math.max(ax, bx, cx)
    const minY = Math.min(ay, by, cy)
    const maxY = Math.max(ay, by, cy)
    const ix0 = Math.max(0, Math.floor(((minX - x0) / (x1 - x0)) * (cols - 1)))
    const ix1 = Math.min(cols - 1, Math.ceil(((maxX - x0) / (x1 - x0)) * (cols - 1)))
    const iy0 = Math.max(0, Math.floor(((minY - y0) / (y1 - y0)) * (rows - 1)))
    const iy1 = Math.min(rows - 1, Math.ceil(((maxY - y0) / (y1 - y0)) * (rows - 1)))
    const denominator = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(denominator) < 1e-9) continue
    for (let iy = iy0; iy <= iy1; iy += 1) {
      const py = y0 + (iy / (rows - 1)) * (y1 - y0)
      for (let ix = ix0; ix <= ix1; ix += 1) {
        const px = x0 + (ix / (cols - 1)) * (x1 - x0)
        const wa = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / denominator
        const wb = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / denominator
        const wc = 1 - wa - wb
        if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue
        const z = wa * az + wb * bz + wc * cz
        const cell = ix + iy * cols
        if (!Number.isFinite(values[cell]) || z > values[cell]) values[cell] = z
      }
    }
  }
  const missing = []
  for (let index = 0; index < values.length; index += 1) if (!Number.isFinite(values[index])) missing.push(index)
  let filled = 0
  for (const index of missing) {
    const x = index % cols
    const y = Math.floor(index / cols)
    let nearest = NaN
    for (let offset = 1; offset < Math.max(cols, rows); offset += 1) {
      for (const [dx, dy] of [[offset, 0], [-offset, 0], [0, offset], [0, -offset]]) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
        const value = values[nx + ny * cols]
        if (!Number.isFinite(value)) continue
        if (!Number.isFinite(nearest) || Math.abs(value) < Math.abs(nearest)) nearest = value
      }
      if (Number.isFinite(nearest)) break
    }
    if (Number.isFinite(nearest)) {
      values[index] = nearest
      filled += 1
    } else {
      values[index] = bounds.minZ
    }
  }
  if (missing.length) inspected.warnings.push('STL 高度场有 ' + missing.length + ' 个空格，按最近邻补齐 ' + filled + ' 个；零件投影边界存在近似。')
  return { cols, rows, x0, x1, y0, y1, values, bounds }
}

/** 图纸概述，用于报告与工具输出。 */
export function drawingSummary(inspected) {
  if (!inspected) return null
  if (inspected.kind === '2d') {
    return {
      kind: '2d',
      format: inspected.extension.replace('.', '').toUpperCase(),
      unit: inspected.units === 'inch' ? 'inch' : 'mm',
      outer: inspected.counts.outer,
      inner: inspected.counts.inner,
      holes: inspected.counts.holes,
      bounds: {
        width: Math.round(inspected.bounds.width * 100) / 100,
        height: Math.round(inspected.bounds.height * 100) / 100,
        minX: Math.round(inspected.bounds.minX * 100) / 100,
        minY: Math.round(inspected.bounds.minY * 100) / 100,
      },
      warnings: [...inspected.warnings],
    }
  }
  return {
    kind: '3d',
    format: inspected.extension.replace('.', '').toUpperCase(),
    triangles: inspected.counts.triangles,
    bounds: {
      width: Math.round(inspected.bounds.width * 100) / 100,
      depth: Math.round(inspected.bounds.depth * 100) / 100,
      height: Math.round(inspected.bounds.height * 100) / 100,
    },
    warnings: [...inspected.warnings],
  }
}
