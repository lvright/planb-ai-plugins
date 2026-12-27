// 走线质量只度量实铜。两端路径的直线距离用于筛选复核对象，不能代替障碍物与电气检查。
import { copperDistance, copperGeometry } from './copper-geometry.js'

const mm = (value) => Number(value.toFixed(3))
const length = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
const xy = (point) => point.x + ',' + point.y
const directionError = (a, b) => {
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y)
  return Math.min(dx, dy, Math.abs(dx - dy))
}

function byNetwork(model) {
  const nets = new Map()
  for (const item of model.pcb?.items || []) {
    if (!item?.net || item.plated === false) continue
    if (!nets.has(item.net)) nets.set(item.net, { pads: [], lines: [], vias: [], special: false })
    const group = nets.get(item.net)
    if (item.t === 'pad') group.pads.push(item)
    else if (item.t === 'line') group.lines.push(item)
    else if (item.t === 'via') group.vias.push(item)
    else if (item.t === 'arc' || item.t === 'zone') group.special = true
  }
  // 对于成对命名的信号，不能依据直线距离判断等长蛇形线有问题。
  for (const [net, group] of nets) {
    if (!/(?:[_./-][PN]|D[PM]|CAN\d*[_-]?[HL]|[+-])$/i.test(net)) continue
    const last = net.at(-1)
    const other = { '+': '-', '-': '+', P: /DP$/i.test(net) ? 'M' : 'N', N: 'P', M: 'P', H: 'L', L: 'H' }[last.toUpperCase()]
    const match = nets.get(net.slice(0, -1) + (last === last.toLowerCase() ? other.toLowerCase() : other))
    if (match) {
      group.special = true
      match.special = true
    }
  }
  return nets
}

export function hasProtectedNets(model) {
  return [...byNetwork(model).values()].some((group) => group.special)
}

export function measureRouting(model) {
  const detours = []
  let segments = 0, oblique = 0, shortSegments = 0, detourMm = 0, excessiveVias = 0
  let legs = 0, eligible = 0, short = 0, irregular = 0
  for (const [net, group] of byNetwork(model)) {
    const { pads, lines, vias } = group
    if (!lines.length) continue
    let lengthMm = 0, small = 0, angled = 0
    for (const line of lines) {
      const a = { x: line.x1, y: line.y1 }, b = { x: line.x2, y: line.y2 }
      const span = length(a, b)
      lengthMm += span
      if (span < line.width - 1e-7) small++
      if (directionError(a, b) > 0.001) angled++
    }
    segments += lines.length
    shortSegments += small
    oblique += angled
    if (group.special || pads.length < 2) continue
    eligible += lines.length
    short += small
    irregular += angled
    // 多端网按至少需要的连接数摊分，避免大扇出电源网仅因分支多而被判为碎段。
    legs += pads.length - 1
    if (pads.length !== 2) continue
    const directMm = length(...pads)
    if (directMm < 0.001) continue
    if (vias.length >= 4) excessiveVias++
    if (lengthMm <= 2 * directMm || lengthMm - directMm <= 8) continue
    detourMm += lengthMm - directMm
    detours.push({ net, lengthMm: mm(lengthMm), directMm: mm(directMm), viaCount: vias.length, segments: lines.length })
  }
  detours.sort((a, b) => (b.lengthMm - b.directMm) - (a.lengthMm - a.directMm))
  const fragmented = (eligible >= 24 && eligible > 12 * legs) || (short >= 8 && short > eligible * 0.25)
  return {
    segments, shortSegments, oblique, fragmented,
    detours: detours.length, detourMm: mm(detourMm), worstDetours: detours.slice(0, 5), excessiveVias,
    needsOptimization: fragmented || detours.length > 0 || excessiveVias > 0 || (irregular >= 8 && irregular > eligible * 0.2),
  }
}

// 原线路保留为其他网络的障碍，新线路同步加入。达到预算后停止选捷径，仍由完整板级检查决定可否采用。
function obstacleCheck(model) {
  const rules = model.checks.rules
  const clearance = Math.max(0.15, rules.minClearanceMm || 0)
  const padClearance = Math.max(clearance, rules.minTracePadClearanceMm || 0.2)
  const obstacles = []
  let budget = 12000000
  for (const item of model.pcb.items) {
    if (item.t !== 'via' && item.t !== 'pad' && !item.layer?.endsWith('.Cu')) continue
    const geometry = copperGeometry(item)
    if (!geometry) return null
    const layer = item.t === 'via' || item.through || item.plated === false ? null : item.layer
    obstacles.push({ layer, net: item.net, geometry, gap: item.t === 'pad' ? padClearance : clearance })
  }
  function clear(net, layer, width, points) {
    const additions = []
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      const shape = copperGeometry({ t: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, width })
      if (!shape) return false
      for (const other of obstacles) {
        if (--budget < 0) return false
        if (other.net === net || (other.layer && other.layer !== layer)) continue
        const { geometry: g, gap } = other
        if (g.minX > shape.maxX + gap || g.maxX < shape.minX - gap ||
          g.minY > shape.maxY + gap || g.maxY < shape.minY - gap) continue
        if (copperDistance(shape, g).gap < gap - 1e-7) return false
      }
      additions.push({ layer, net, geometry: shape, gap: clearance })
    }
    obstacles.push(...additions)
    return true
  }
  return { clear, exhausted: () => budget <= 0 }
}

function shortcuts(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y
  const d = Math.min(Math.abs(dx), Math.abs(dy))
  if (dx === 0 && dy === 0) return []
  if (directionError(a, b) < 1e-7) return [[a, b]]
  const u = Math.sign(dx) * d, v = Math.sign(dy) * d
  const point = (x, y) => ({ x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) })
  return [[a, point(a.x + u, a.y + v), b], [a, point(b.x - u, b.y - v), b]]
}

function sharpTurn(a, b, c) {
  if (!a || !c) return false
  const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)
  return dot < -1e-7
}

// 仅连接同层、同线宽、无分支的连续线段。过孔、焊盘、变宽和分叉节点都必须保留。
function chains({ lines, vias, pads }) {
  const stops = new Set([...vias, ...pads].map(xy))
  const joints = new Map(), unused = new Set()
  for (const { layer, width, x1, y1, x2, y2 } of lines) {
    const edge = { width, layer, ends: [{ x: x1, y: y1 }, { x: x2, y: y2 }] }
    unused.add(edge)
    for (const p of edge.ends) {
      const key = layer + ':' + xy(p)
      if (!joints.has(key)) joints.set(key, [])
      joints.get(key).push(edge)
    }
  }
  const paths = []
  for (const start of unused) {
    unused.delete(start)
    const extend = (p) => {
      const result = [p]
      while (!stops.has(xy(p))) {
        const adjacent = joints.get(start.layer + ':' + xy(p))
        if (adjacent.length !== 2) break
        const next = adjacent.find((edge) => unused.has(edge))
        if (!next || next.width !== start.width) break
        unused.delete(next)
        p = xy(next.ends[0]) === xy(p) ? next.ends[1] : next.ends[0]
        result.push(p)
      }
      return result
    }
    const points = extend(start.ends[0]).reverse().concat(extend(start.ends[1]))
    paths.push({ width: start.width, layer: start.layer, points })
  }
  return paths
}

function shorten(net, { layer, width, points }, obstacles) {
  const result = [points[0]]
  let start = 0
  while (start < points.length - 1) {
    if (obstacles.exhausted()) return result.concat(points.slice(start + 1))
    const far = Math.min(start + 64, points.length - 1)
    let original = 0
    for (let i = start + 1; i <= far; i++) original += length(points[i - 1], points[i])
    let best = null
    for (let j = far; j > start + 1 && !best; j--) {
      const paths = shortcuts(points[start], points[j])
      // 原始曲折路径近似同一直线时，优先按 45° 整理。仅在原本已斜走时允许保留斜向直线。
      const oblique = directionError(points[start], points[start + 1]) > 0.001
      if (oblique && paths.length === 2 && original - length(points[start], points[j]) < 0.001) {
        paths.push([points[start], points[j]])
      }
      for (const path of paths) {
        const lengths = path.slice(1).map((b, i) => length(path[i], b))
        if (lengths.some((n) => n < width - 1e-7) || lengths.reduce((s, n) => s + n, 0) > original + 1e-6) continue
        if (sharpTurn(result.at(-2), path[0], path[1]) || sharpTurn(path.at(-2), path.at(-1), points[j + 1])) continue
        if (path.length === 3 && j === start + 2 && directionError(points[start], points[start + 1]) < 1e-7 &&
          directionError(points[start + 1], points[j]) < 1e-7) continue
        if (obstacles.clear(net, layer, width, path)) {
          best = { end: j, path }
          break
        }
      }
      original -= length(points[j - 1], points[j])
    }
    if (best) {
      result.push(...best.path.slice(1))
      start = best.end
    } else result.push(points[++start])
  }
  return result
}

export function simplifyGeneratedTracks(model, recommendedWidth) {
  const obstacles = obstacleCheck(model)
  if (!obstacles) return null
  const wires = [], vias = []
  for (const [netName, group] of byNetwork(model)) {
    if (group.special) return null
    const target = Math.max(model.checks.rules.minTraceWidthMm || 0, recommendedWidth(netName))
    for (const chain of chains(group)) {
      const points = shorten(netName, chain, obstacles)
      // 布线器可能在细引脚附近自动缩颈。只有整段仍满足铜间距与焊盘净距时才恢复建议线宽。
      const wider = target > chain.width && obstacles.clear(netName, chain.layer, target, points)
      wires.push({ netName, layer: chain.layer, width: wider ? target : chain.width, points })
    }
    for (const via of group.vias) vias.push({ ...via, netName })
  }
  return { wires, vias }
}
