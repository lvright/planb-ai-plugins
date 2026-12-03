/**
 * 三轴 2.5D/3D 刀路规划：模板特征或图纸特征 → 中性 plan + 目标高度场。
 *
 * 只做三轴钻削与铣削：面铣、型腔清腔、轮廓/内孔切断、钻孔（必要时螺旋铣扩孔）、
 * STL 高度场粗精加工。所有圆弧在生成时离散为短直线，后处理只输出直线与固定循环。
 */
import { getTemplate, getToolBase, TOOLS, DRILL_KEYS } from './catalog.js'
import { createPlan, registerTool, addMoveOperation, addDrillOperation } from './plan.js'
import { stlHeightmap } from './drawing.js'
import { createGrid, encodeGrid } from './grid.js'
import { simplifyPolyline } from './mesh/geometry.js'

const SAFE_CLEARANCE = 10
const ARC_STEP = 1.0

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 4) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

function uniquePush(list, value) {
  if (!list.includes(value)) list.push(value)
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

function toCCW(points) {
  return loopArea(points) < 0 ? [...points].reverse() : points.map((point) => ({ ...point }))
}

function polygonBounds(points) {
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

function pointInPolygon(point, polygon) {
  let inside = false
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index]
    const b = polygon[previous]
    if ((a.y > point.y) !== (b.y > point.y) && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** 圆弧角点闭合轮廓（CCW）。 */
function roundedRectLoop(cx, cy, width, height, radius, segments = 8) {
  const halfW = width / 2
  const halfH = height / 2
  const r = clamp(radius, 0, Math.min(halfW, halfH))
  const points = []
  const corners = [
    { x: cx + halfW - r, y: cy - halfH + r, start: -Math.PI / 2 },
    { x: cx + halfW - r, y: cy + halfH - r, start: 0 },
    { x: cx - halfW + r, y: cy + halfH - r, start: Math.PI / 2 },
    { x: cx - halfW + r, y: cy - halfH + r, start: Math.PI },
  ]
  for (const corner of corners) {
    for (let index = 0; index <= segments; index += 1) {
      const angle = corner.start + (Math.PI / 2) * (index / segments)
      points.push({ x: corner.x + Math.cos(angle) * r, y: corner.y + Math.sin(angle) * r })
    }
  }
  // 去掉相邻重复点
  const result = []
  for (const point of points) {
    const previous = result[result.length - 1]
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 1e-6) continue
    result.push({ x: point.x, y: point.y })
  }
  return result
}

function circleLoop(cx, cy, radius) {
  const steps = Math.max(24, Math.min(96, Math.ceil((Math.PI * 2 * radius) / ARC_STEP)))
  const points = []
  for (let index = 0; index < steps; index += 1) {
    const angle = (index / steps) * Math.PI * 2
    points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius })
  }
  return points
}

/**
 * 多段线偏置：outer=true 沿 CCW 外侧偏置，outer=false 向内偏置。
 * 斜接距离过大时退化为平均法线点，避免尖角飞出；面积异常返回 null 由调用方降级。
 */
function offsetLoop(points, distance, outer = true) {
  const count = points.length
  if (count < 3) return null
  const offsetDistance = Math.abs(distance)
  // 不依赖环的方向：先用探针判断「右侧法线」是朝零件外还是朝里（DXF 轮廓可能因采样/自交让面积符号不可靠）。
  let outwardSign = 1
  for (let index = 0; index < count; index += 1) {
    const a = points[index]
    const b = points[(index + 1) % count]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    if (length < 1e-7) continue
    const probe = Math.max(0.01, offsetDistance * 0.5)
    const candidate = { x: a.x + (dy / length) * probe, y: a.y + (-dx / length) * probe }
    outwardSign = pointInPolygon(candidate, points) ? -1 : 1
    break
  }
  const signed = offsetDistance * outwardSign * (outer ? 1 : -1)
  const lines = []
  for (let index = 0; index < count; index += 1) {
    const a = points[index]
    const b = points[(index + 1) % count]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    if (length < 1e-7) continue
    const nx = (dy / length) * signed
    const ny = (-dx / length) * signed
    lines.push({ a: { x: a.x + nx, y: a.y + ny }, b: { x: b.x + nx, y: b.y + ny } })
  }
  if (lines.length < 3) return null
  const result = []
  for (let index = 0; index < lines.length; index += 1) {
    const previous = lines[(index + lines.length - 1) % lines.length]
    const current = lines[index]
    const rx = previous.b.x - previous.a.x
    const ry = previous.b.y - previous.a.y
    const sx = current.b.x - current.a.x
    const sy = current.b.y - current.a.y
    const cross = rx * sy - ry * sx
    const corner = points[index]
    if (Math.abs(cross) < 1e-7) {
      result.push({ x: (previous.b.x + current.a.x) / 2, y: (previous.b.y + current.a.y) / 2 })
      continue
    }
    const delta = ((current.a.x - previous.a.x) * sy - (current.a.y - previous.a.y) * sx) / cross
    const point = { x: previous.a.x + rx * delta, y: previous.a.y + ry * delta }
    const maxMiter = Math.abs(distance) * 6 + 0.5
    if (Math.hypot(point.x - corner.x, point.y - corner.y) > maxMiter) {
      result.push({ x: (previous.b.x + current.a.x) / 2, y: (previous.b.y + current.a.y) / 2 })
    } else {
      result.push(point)
    }
  }
  // 密集采样轮廓在尖点处容易出现偏置点塌缩到原轮廓上，
  // 这会直接导致刀具切进零件；把塌缩点校正到「最近边界点 ± 刀具半径」。
  const corrected = []
  for (const point of result) {
    let nearest = null
    let bestDistance = Infinity
    for (let index = 0; index < count; index += 1) {
      const a = points[index]
      const b = points[(index + 1) % count]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const lengthSq = dx * dx + dy * dy
      let ratio = 0
      if (lengthSq > 1e-12) ratio = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq, 0, 1)
      const qx = a.x + dx * ratio
      const qy = a.y + dy * ratio
      const distanceToEdge = Math.hypot(point.x - qx, point.y - qy)
      if (distanceToEdge >= bestDistance) continue
      const normalLength = Math.hypot(dx, dy) || 1
      nearest = { x: qx, y: qy, nx: dy / normalLength, ny: -dx / normalLength, distance: distanceToEdge }
      bestDistance = distanceToEdge
    }
    if (!nearest) {
      corrected.push(point)
      continue
    }
    const direction = offsetDistance * outwardSign * (outer ? 1 : -1)
    const targetPoint = {
      x: nearest.x + nearest.nx * direction,
      y: nearest.y + nearest.ny * direction,
    }
    const inside = pointInPolygon(point, points)
    const wrongSide = outer ? inside : !inside
    if (wrongSide || bestDistance < offsetDistance * 0.92 || bestDistance > offsetDistance * 2.4) {
      corrected.push(targetPoint)
    } else {
      corrected.push(point)
    }
  }
  const originalArea = Math.abs(loopArea(points))
  const offsetArea = Math.abs(loopArea(corrected))
  if (offsetArea < originalArea * 0.02 || offsetArea > originalArea * 40) return null
  return corrected
}

/** 点到多段线轮廓的最短距离。 */
function distanceToLoop(point, loop) {
  let best = Infinity
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index]
    const b = loop[(index + 1) % loop.length]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const lengthSq = dx * dx + dy * dy
    let t = 0
    if (lengthSq > 1e-12) t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq, 0, 1)
    const distance = Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t))
    if (distance < best) best = distance
  }
  return best
}

/**
 * 向内偏置路径是否可信：每个顶点必须仍在轮廓内，且到轮廓距离接近刀具半径。
 * 型腔圆角半径小于偏置量时，多段线偏置会产生外翻尖点，必须降级为距离场行切。
 */
function offsetIsSafe(loop, offsetPath, toolRadius) {
  if (!offsetPath || offsetPath.length < 3) return false
  for (const point of offsetPath) {
    if (!pointInPolygon(point, loop)) return false
    const distance = distanceToLoop(point, loop)
    if (distance < toolRadius * 0.8 || distance > toolRadius * 1.8) return false
  }
  return true
}

/** 距离场行切兜底：只在「到边界距离 ≥ 刀具半径 + 余量」的格点下刀，保证不过切。 */
function buildDistancePocketMoves(loop, tool, options) {
  const { bottomZ, faceDepth, stepdown, safeZ } = options
  const bounds = polygonBounds(loop)
  const clearance = tool.diameter / 2 + Math.max(0.12, tool.diameter * 0.04)
  const rowStep = Math.max(1.5, tool.diameter * 0.55)
  const sampleStep = Math.max(0.2, Math.min(0.5, tool.diameter * 0.08))
  const moves = []
  const levels = []
  let level = -faceDepth - stepdown
  while (level > bottomZ + 0.001) {
    levels.push(round(level, 3))
    level -= stepdown
  }
  levels.push(round(bottomZ, 3))
  let row = 0
  for (const z of levels) {
    for (let y = bounds.minY + rowStep / 2; y <= bounds.maxY; y += rowStep) {
      const runs = []
      let runStart = null
      let lastInside = null
      for (let x = bounds.minX; x <= bounds.maxX; x += sampleStep) {
        const point = { x, y }
        const inside = pointInPolygon(point, loop)
        const allowed = inside && distanceToLoop(point, loop) >= clearance
        if (allowed && runStart === null) runStart = x
        if (allowed) lastInside = x
        if ((!allowed || x + sampleStep > bounds.maxX) && runStart !== null) {
          runs.push({ from: runStart, to: lastInside })
          runStart = null
          lastInside = null
        }
      }
      const ordered = row % 2 === 0 ? runs : [...runs].reverse()
      for (const run of ordered) {
        if (Math.abs(run.to - run.from) < 0.2) continue
        const fromX = row % 2 === 0 ? run.from : run.to
        const toX = row % 2 === 0 ? run.to : run.from
        moves.push({ type: 'rapid', x: fromX, y, z: safeZ })
        moves.push({ type: 'rapid', x: fromX, y, z: 2 })
        moves.push({ type: 'feed', x: fromX, y, z, feed: tool.plungeFeed })
        moves.push({ type: 'feed', x: toX, y, z, feed: tool.feed })
        moves.push({ type: 'rapid', x: toX, y, z: safeZ })
      }
      row += 1
    }
  }
  return moves
}

/** 水平扫描线与多边形求交，返回内部跨度；用于型腔行切。 */
function scanSpans(polygon, y) {
  const xs = []
  for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index]
    const b = polygon[(index + 1) % polygon.length]
    if ((a.y > y) === (b.y > y)) continue
    xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x))
  }
  xs.sort((left, right) => left - right)
  const spans = []
  for (let index = 0; index + 1 < xs.length; index += 2) spans.push({ from: xs[index], to: xs[index + 1] })
  return spans
}

function resolveFlatTool(diameter) {
  const requested = clamp(finite(diameter, 8), 3, 12)
  let best = null
  for (const tool of Object.values(TOOLS)) {
    if (tool.type !== 'flat') continue
    if (!best || Math.abs(tool.diameter - requested) < Math.abs(best.diameter - requested)) best = tool
  }
  return best
}

function resolveFaceTool() {
  return getToolBase('face50')
}

function drillByDiameter(diameter, tolerance = 0.06) {
  for (const key of DRILL_KEYS) {
    const tool = TOOLS[key]
    if (Math.abs(tool.diameter - diameter) <= tolerance) return tool
  }
  return null
}

function drillAtMost(diameter, margin = 0.4) {
  let best = null
  for (const key of DRILL_KEYS) {
    const tool = TOOLS[key]
    if (tool.diameter > diameter - margin) continue
    if (!best || tool.diameter > best.diameter) best = tool
  }
  return best
}

function flatAtMost(diameter, margin = 0.6) {
  let best = null
  for (const tool of Object.values(TOOLS)) {
    if (tool.type !== 'flat') continue
    if (tool.diameter > diameter - margin) continue
    if (!best || tool.diameter > best.diameter) best = tool
  }
  return best
}

function drillNearest(diameter) {
  let best = null
  for (const key of DRILL_KEYS) {
    const tool = TOOLS[key]
    if (!best || Math.abs(tool.diameter - diameter) < Math.abs(best.diameter - diameter)) best = tool
  }
  return best
}

/** 小件面铣刀按毛坯短边选：Ø20 面铣刀对 5.58 mm 毛坯会大出三倍，3D 里像个大盘。 */
function faceToolForStock(shortSide) {
  const base = getToolBase('face20')
  const diameter = clamp(Number((shortSide * 0.6).toFixed(2)), 2, 20)
  return { ...base, key: 'face-' + diameter, name: 'Ø' + diameter + ' 面铣刀', diameter }
}

/** 面铣：横向行切整个毛坯顶面。 */
function addFaceOperation(plan, stock, faceDepth, safeZ) {
  const shortSide = Math.min(stock.x, stock.y)
  const tool = shortSide < 24
    ? faceToolForStock(shortSide)
    : shortSide < 60 ? getToolBase('face20') : resolveFaceTool()
  const toolInfo = registerTool(plan, tool)
  // 行距必须小于刀具直径，否则小毛坯中间会留一条未切带；不能再用 4 mm 下限。
  const step = Math.max(1, tool.diameter * 0.6)
  const rows = Math.max(1, Math.ceil(stock.y / step))
  const totalSpan = (rows - 1) * step
  const startY = -totalSpan / 2
  const moves = []
  let row = 0
  for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
    const y = startY + rowIndex * step
    const leftToRight = row % 2 === 0
    const fromX = leftToRight ? -stock.x / 2 + tool.diameter * 0.45 : stock.x / 2 - tool.diameter * 0.45
    const toX = -fromX
    moves.push({ type: 'rapid', x: fromX, y, z: safeZ })
    moves.push({ type: 'rapid', x: fromX, y, z: 2 })
    moves.push({ type: 'feed', x: fromX, y, z: -faceDepth, feed: toolInfo.plungeFeed })
    moves.push({ type: 'feed', x: toX, y, z: -faceDepth, feed: toolInfo.feed })
    moves.push({ type: 'rapid', x: toX, y, z: safeZ })
    row += 1
  }
  addMoveOperation(plan, { label: '面铣顶面 · 建立 Z 基准', kind: 'face', tool: toolInfo, moves })
}

/** 轮廓分层切断（外轮廓用外侧偏置，内轮廓用内侧偏置）。 */
function addContourOperation(plan, loop, tool, options) {
  const { faceDepth, bottomZ, stepdown, safeZ, outer, label } = options
  const rawOffset = offsetLoop(loop, tool.diameter / 2, outer)
  if (!rawOffset) {
    plan.warnings.push(label + '：轮廓偏置失败，已跳过该轮廓刀路，请在 CAM 中人工处理。')
    return false
  }
  // 密集采样轮廓直接偏置会留下高频折线，2D 对比和仿真轮廓会显示成波浪。
  // 用 RDP 平滑偏置线：0.02 mm 远小于对比容差 0.3 mm，不改变轮廓可加工性。
  const offset = simplifyPolyline(rawOffset, 0.02)
  if (offset.length < 3) {
    plan.warnings.push(label + '：轮廓偏置平滑后点数不足，已跳过该轮廓刀路。')
    return false
  }
  const path = toCCW(offset)
  const moves = []
  const levels = []
  let level = -Math.max(faceDepth, 0) - Math.min(stepdown, Math.abs(bottomZ));
  level = -stepdown
  while (level > bottomZ + 0.001) {
    levels.push(round(level, 3))
    level -= stepdown
  }
  levels.push(round(bottomZ, 3))
  for (const z of levels) {
    const start = path[0]
    moves.push({ type: 'rapid', x: start.x, y: start.y, z: safeZ })
    moves.push({ type: 'rapid', x: start.x, y: start.y, z: 2 })
    moves.push({ type: 'feed', x: start.x, y: start.y, z, feed: tool.plungeFeed })
    for (let index = 1; index < path.length; index += 1) {
      moves.push({ type: 'feed', x: path[index].x, y: path[index].y, z, feed: tool.feed })
    }
    moves.push({ type: 'feed', x: start.x, y: start.y, z, feed: tool.feed })
    moves.push({ type: 'rapid', x: start.x, y: start.y, z: safeZ })
  }
  addMoveOperation(plan, { label, kind: outer ? 'contour' : 'pocket', tool, moves })
  return true
}

/** 型腔行切清腔：逐层行切 + 最后沿壁光一刀；可传入解析偏置路径避免多段线偏置缺陷。 */
function addPocketOperation(plan, loop, tool, options) {
  const { bottomZ, faceDepth, stepdown, safeZ, label } = options
  const toolRadius = tool.diameter / 2
  let cleared = options.clearingLoop || offsetLoop(loop, toolRadius + 0.2, false)
  if (cleared && !options.clearingLoop && !offsetIsSafe(loop, cleared, toolRadius)) cleared = null
  if (!cleared) {
    const fallbackMoves = buildDistancePocketMoves(loop, tool, options)
    if (!fallbackMoves.length) {
      plan.warnings.push(label + '：型腔偏置失败，已改为轮廓切穿。')
      return addContourOperation(plan, loop, tool, { ...options, outer: false })
    }
    plan.warnings.push(label + '：圆角半径小于偏置量，已改用距离场行切（壁面留 0.1–0.2 mm 余量）。')
    addMoveOperation(plan, { label, kind: 'pocket', tool, moves: fallbackMoves })
    return true
  }
  const bounds = polygonBounds(cleared)
  const step = Math.max(2, tool.diameter * 0.55)
  const moves = []
  const levels = []
  let level = -faceDepth - stepdown
  while (level > bottomZ + 0.001) {
    levels.push(round(level, 3))
    level -= stepdown
  }
  levels.push(round(bottomZ, 3))
  let row = 0
  for (const z of levels) {
    row = 0
    for (let y = bounds.minY + step / 2; y <= bounds.maxY; y += step) {
      const spans = scanSpans(cleared, y)
      const ordered = row % 2 === 0 ? spans : [...spans].reverse()
      for (const span of ordered) {
        const fromX = row % 2 === 0 ? span.from : span.to
        const toX = row % 2 === 0 ? span.to : span.from
        if (Math.abs(toX - fromX) < 0.2) continue
        moves.push({ type: 'rapid', x: fromX, y, z: safeZ })
        moves.push({ type: 'rapid', x: fromX, y, z: 2 })
        moves.push({ type: 'feed', x: fromX, y, z, feed: tool.plungeFeed })
        moves.push({ type: 'feed', x: toX, y, z, feed: tool.feed })
        moves.push({ type: 'rapid', x: toX, y, z: safeZ })
      }
      row += 1
    }
    // 每层沿壁清根，避免行切留下台阶。
    const wall = options.wallLoop || offsetLoop(loop, toolRadius, false)
    if (wall && (options.wallLoop || offsetIsSafe(loop, wall, toolRadius))) {
      const path = toCCW(wall)
      const start = path[0]
      moves.push({ type: 'rapid', x: start.x, y: start.y, z: safeZ })
      moves.push({ type: 'rapid', x: start.x, y: start.y, z: 2 })
      moves.push({ type: 'feed', x: start.x, y: start.y, z, feed: tool.plungeFeed })
      for (let index = 1; index < path.length; index += 1) moves.push({ type: 'feed', x: path[index].x, y: path[index].y, z, feed: tool.feed })
      moves.push({ type: 'feed', x: start.x, y: start.y, z, feed: tool.feed })
      moves.push({ type: 'rapid', x: start.x, y: start.y, z: safeZ })
    }
  }
  addMoveOperation(plan, { label, kind: 'pocket', tool, moves })
  return true
}

/** 螺旋铣孔：先钻底孔，再按每层一圈螺旋扩到目标直径。 */
function addHelicalBoreOperation(plan, holes, tool, options) {
  const { bottomZ, safeZ } = options
  const moves = []
  for (const hole of holes) {
    const toolRadius = tool.diameter / 2
    const centerRadius = hole.holeRadius - toolRadius
    if (centerRadius < 0.2) continue
    const steps = Math.max(16, Math.min(64, Math.ceil((Math.PI * 2 * centerRadius) / ARC_STEP)))
    const levels = []
    let level = -options.stepdown
    while (level > bottomZ + 0.001) {
      levels.push(round(level, 3))
      level -= options.stepdown
    }
    levels.push(round(bottomZ, 3))
    const startX = hole.x + centerRadius
    moves.push({ type: 'rapid', x: startX, y: hole.y, z: safeZ })
    moves.push({ type: 'rapid', x: startX, y: hole.y, z: 2 })
    moves.push({ type: 'feed', x: startX, y: hole.y, z: levels[0], feed: tool.plungeFeed })
    for (let levelIndex = 1; levelIndex < levels.length; levelIndex += 1) {
      const z0 = levels[levelIndex - 1]
      const z1 = levels[levelIndex]
      for (let step = 1; step <= steps; step += 1) {
        const angle = (step / steps) * Math.PI * 2
        moves.push({
          type: 'feed',
          x: hole.x + Math.cos(angle) * centerRadius,
          y: hole.y + Math.sin(angle) * centerRadius,
          z: z0 + (z1 - z0) * (step / steps),
          feed: tool.feed * 0.8,
        })
      }
    }
    const finalZ = levels[levels.length - 1]
    for (let step = 1; step <= steps; step += 1) {
      const angle = (step / steps) * Math.PI * 2
      moves.push({ type: 'feed', x: hole.x + Math.cos(angle) * centerRadius, y: hole.y + Math.sin(angle) * centerRadius, z: finalZ, feed: tool.feed * 0.8 })
    }
    moves.push({ type: 'rapid', x: startX, y: hole.y, z: safeZ })
  }
  if (!moves.length) return
  addMoveOperation(plan, { label: '螺旋铣孔 · Φ' + round(holes[0].targetDiameter, 2) + ' mm', kind: 'helical', tool, moves })
}

/**
 * 钻孔与螺旋铣扩孔：按直径分组，优先选标准钻头；没有对应钻头时钻底孔 + 螺旋铣。
 * 返回孔加工统计供报告使用。
 */
function planHoleMachining(plan, holes, options) {
  const { bottomZ, safeZ, thickness } = options
  const drillGroups = new Map()
  const boreGroups = new Map()
  const strategies = []
  for (const hole of holes) {
    const diameter = hole.diameter
    const exact = drillByDiameter(diameter)
    const depth = bottomZ
    if (exact) {
      const group = drillGroups.get(exact.key) || { tool: exact, holes: [] }
      group.holes.push({ x: hole.x, y: hole.y, radius: hole.r, depth })
      drillGroups.set(exact.key, group)
      strategies.push({ hole, mode: 'drill', tool: exact.diameter })
      continue
    }
    const pilot = drillAtMost(diameter, 0.4)
    const boreTool = flatAtMost(diameter, 0.6)
    const centerRadius = boreTool ? diameter / 2 - boreTool.diameter / 2 : 0
    if (boreTool && centerRadius >= 0.2) {
      if (pilot) {
        const group = drillGroups.get(pilot.key) || { tool: pilot, holes: [] }
        group.holes.push({ x: hole.x, y: hole.y, radius: hole.r, depth })
        drillGroups.set(pilot.key, group)
      }
      const group = boreGroups.get(boreTool.key + ':' + round(diameter, 3)) || { tool: boreTool, targetDiameter: diameter, holes: [] }
      group.holes.push({ x: hole.x, y: hole.y, holeRadius: diameter / 2, targetDiameter: diameter })
      boreGroups.set(group.tool.key + ':' + round(diameter, 3), group)
      strategies.push({ hole, mode: 'drill-bore', tool: boreTool.diameter, pilot: pilot ? pilot.diameter : 0 })
      continue
    }
    const nearest = drillNearest(diameter)
    if (nearest) {
      const group = drillGroups.get(nearest.key) || { tool: nearest, holes: [] }
      group.holes.push({ x: hole.x, y: hole.y, radius: hole.r, depth })
      drillGroups.set(nearest.key, group)
      strategies.push({ hole, mode: 'drill', tool: nearest.diameter, mismatch: round(nearest.diameter - diameter, 3) })
    }
  }
  for (const group of drillGroups.values()) {
    const toolInfo = registerTool(plan, group.tool)
    const travel = Math.abs(group.holes[0].depth)
    const cycle = travel > group.tool.diameter * 3 ? 'G83' : 'G81'
    addDrillOperation(plan, {
      label: '钻孔 Ø' + group.tool.diameter + ' · ' + group.holes.length + ' 孔',
      tool: toolInfo,
      cycle,
      holes: group.holes.map((hole) => ({
        x: hole.x,
        y: hole.y,
        r: hole.radius,
        depth: hole.depth,
        rPlane: 2,
        tipAngle: 118,
        through: hole.depth <= -thickness,
      })),
    })
  }
  for (const group of boreGroups.values()) {
    const toolInfo = registerTool(plan, group.tool)
    addHelicalBoreOperation(plan, group.holes, toolInfo, { bottomZ, safeZ, stepdown: options.stepdown })
  }
  return strategies
}

/** 轮廓最小特征间隙：非相邻顶点对的最短距离；用于选择能进入窄槽/细缝的刀具。 */
function estimateMinClearance(points) {
  const count = points ? points.length : 0
  if (count < 8) return Infinity
  const window = Math.max(8, Math.min(48, Math.round(count / 40)))
  let best = Infinity
  for (let i = 0; i < count; i += 2) {
    const a = points[i]
    for (let j = i + window; j < count; j += 2) {
      if (Math.min(j - i, count - (j - i)) < window) continue
      const b = points[j]
      const dx = a.x - b.x
      const dy = a.y - b.y
      const distance = dx * dx + dy * dy
      if (distance < best) best = distance
    }
  }
  return Number.isFinite(best) ? Math.sqrt(best) : Infinity
}

/**
 * 轮廓刀选择：从大到小尝试标准平底刀，用实际偏置结果验证刀具能否进入所有轮廓特征。
 * 偏置路径必须全部在零件外侧，且相邻刀位点的连线也不能切入零件（狭窄槽会卡住大刀）。
 */
/** 外轮廓凹角的最小曲率半径；凹角半径小于刀具半径时，大刀无法沿轮廓走完整圈。 */
function minConcaveCurvatureRadius(loop) {
  if (!loop || loop.length < 5) return Infinity
  let signedArea = 0
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index]
    const b = loop[(index + 1) % loop.length]
    signedArea += a.x * b.y - b.x * a.y
  }
  const ccw = signedArea > 0
  let minimum = Infinity
  for (let index = 0; index < loop.length; index += 1) {
    const previous = loop[(index + loop.length - 1) % loop.length]
    const current = loop[index]
    const next = loop[(index + 1) % loop.length]
    const ax = current.x - previous.x
    const ay = current.y - previous.y
    const bx = next.x - current.x
    const by = next.y - current.y
    const lengthA = Math.hypot(ax, ay)
    const lengthB = Math.hypot(bx, by)
    if (lengthA < 1e-7 || lengthB < 1e-7) continue
    const cross = ax * by - ay * bx
    const concave = ccw ? cross < 0 : cross > 0
    if (!concave) continue
    const cosine = clamp((ax * bx + ay * by) / (lengthA * lengthB), -1, 1)
    const turn = Math.acos(cosine)
    if (turn < 1e-6) continue
    const radius = ((lengthA + lengthB) / 2) / (2 * Math.sin(turn / 2))
    if (radius < minimum) minimum = radius
  }
  return minimum
}

function pickProfileTool(target, requestedDiameter, plan) {
  const requested = clamp(finite(requestedDiameter, 8), 0.1, 20)
  const candidates = Object.values(TOOLS)
    .filter((tool) => tool.type === 'flat')
    .sort((left, right) => right.diameter - left.diameter)
    .filter((tool) => tool.diameter <= requested + 1e-6)
  const loops = [...(target.outerLoops || []), ...(target.innerLoops || [])]
  const minConcaveRadius = Math.min(...(target.outerLoops || []).map((loop) => minConcaveCurvatureRadius(loop)))
  for (const tool of candidates) {
    const radius = tool.diameter / 2
    if (radius > minConcaveRadius * 0.95) continue
    let valid = true
    for (const loop of loops) {
      const offset = offsetLoop(loop, radius, true)
      if (!offset || offset.length < 3) { valid = false; break }
      for (let index = 0; index < offset.length && valid; index += 1) {
        const point = offset[index]
        if (pointInPolygon(point, loop)) { valid = false; break }
        const next = offset[(index + 1) % offset.length]
        for (const ratio of [0.25, 0.5, 0.75]) {
          const sample = { x: point.x + (next.x - point.x) * ratio, y: point.y + (next.y - point.y) * ratio }
          if (pointInPolygon(sample, loop)) { valid = false; break }
        }
      }
      if (!valid) break
    }
    if (valid) {
      // 大刀虽然不会切入零件，但可能进不了窄槽/凹角，导致图纸边界留有残料；
      // 要求轮廓上每个采样点都能被该刀具切到（到偏置路径距离不超过刀具半径 + 余量）。
      const reachLimit = radius * 1.03 + 0.02
      for (const loop of target.outerLoops || []) {
        const offset = offsetLoop(loop, radius, true)
        if (!offset) { valid = false; break }
        const stride = Math.max(1, Math.ceil(loop.length / 220))
        const pathStride = Math.max(1, Math.ceil(offset.length / 220))
        for (let index = 0; index < loop.length && valid; index += stride) {
          const boundaryPoint = loop[index]
          let nearest = Infinity
          for (let pathIndex = 0; pathIndex < offset.length; pathIndex += pathStride) {
            const a = offset[pathIndex]
            const b = offset[(pathIndex + pathStride) % offset.length]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const lengthSq = dx * dx + dy * dy
            let ratio = 0
            if (lengthSq > 1e-12) ratio = clamp(((boundaryPoint.x - a.x) * dx + (boundaryPoint.y - a.y) * dy) / lengthSq, 0, 1)
            const distance = Math.hypot(boundaryPoint.x - (a.x + dx * ratio), boundaryPoint.y - (a.y + dy * ratio))
            if (distance < nearest) nearest = distance
            if (nearest <= reachLimit) break
          }
          if (nearest > reachLimit) { valid = false; break }
        }
        if (!valid) break
      }
    }
    if (!valid) continue
    if (tool.diameter < requested - 1e-6) {
      plan.warnings.push('图纸轮廓的最小可加工特征放不下 Ø' + requested + ' 刀具，已自动改用 Ø' + tool.diameter + ' 平底刀；实机必须按微径刀转速/进给与机床刚性重新校核。')
    }
    return tool
  }
  const smallest = [...candidates].sort((left, right) => left.diameter - right.diameter)[0] || getToolBase('flat01')
  plan.warnings.push('图纸轮廓小于最小可用刀具 Ø' + smallest.diameter + ' 的可加工范围，已按最小刀具生成；该轮廓无法完整成型，请复核图纸或改用更小刀具/其它工艺（如线切割）。')
  return smallest
}

/** 内轮廓最小内角/** 内轮廓最小内角（度）；没有尖角时返回 null。 */
function innerLoopSharpCorner(loop, threshold = 150) {
  if (!loop || loop.length < 3) return null
  let minAngle = 180
  for (let index = 0; index < loop.length; index += 1) {
    const previous = loop[(index + loop.length - 1) % loop.length]
    const current = loop[index]
    const next = loop[(index + 1) % loop.length]
    const ax = previous.x - current.x
    const ay = previous.y - current.y
    const bx = next.x - current.x
    const by = next.y - current.y
    const lengthA = Math.hypot(ax, ay)
    const lengthB = Math.hypot(bx, by)
    if (lengthA < 1e-6 || lengthB < 1e-6) continue
    const cosine = clamp((ax * bx + ay * by) / (lengthA * lengthB), -1, 1)
    const angle = (Math.acos(cosine) * 180) / Math.PI
    if (angle < minAngle) minAngle = angle
  }
  return minAngle < threshold ? minAngle : null
}

/**
 * 整张图纸 / 多视图防呆。
 * 三轴 2.5D 只有一个投影面，把多个独立轮廓当成一个零件会生成互不相连的“岛”，
 * 3D 成型看起来就是悬空环、圆柱和梳齿。这里默认只接受单件轮廓，
 * 多件同板加工必须显式声明，避免把整张图纸静默做成不可判读的结果。
 */
function assertSinglePartDrawing(inspected, options = {}) {
  const outer = (inspected.outerLoops || []).length
  if (outer <= 1 || options.multipleParts === true) return
  const bounds = inspected.bounds
  const size = bounds ? round(bounds.width, 2) + ' × ' + round(bounds.height, 2) + ' mm' : '尺寸未知'
  throw new Error(
    '图纸含 ' + outer + ' 个独立外轮廓（' + size + '），不是单件轮廓；'
    + '三轴 2.5D 只按一个投影面去料，继续生成会把每个视图/零件当成独立“岛”，'
    + '3D 成型会出现悬空环、圆柱、梳齿，无法判读。'
    + '请先用图纸提取只保留一个主视图（PDF/DWG 入口或 drawing_dxf_extract）；'
    + '多件同板加工需显式传 multipleParts: true；'
    + '回转体、轴类应走车削，精细齿槽或镶件应走慢走丝，三轴 2.5D 不能完整成型。'
  )
}

/** 2D 图纸 → target（外轮廓/内轮廓/孔/板厚）。 */
export function targetFromDrawing(inspected, options = {}) {
  if (!inspected || inspected.kind !== '2d') throw new Error('targetFromDrawing 只接受 2D 图纸')
  assertSinglePartDrawing(inspected, options)
  const faceDepth = clamp(finite(options.faceDepth, 1), 0, 5)
  const thickness = clamp(finite(options.thickness, 12), 1, 300)
  const margin = clamp(finite(options.margin, 10), 0, 100)
  const bottom = round(-(thickness + 0.5), 3)
  const outerLoops = inspected.outerLoops.map((loop) => loop.points.map((point) => ({ x: round(point.x, 3), y: round(point.y, 3) })))
  const innerLoops = inspected.innerLoops.map((loop) => loop.points.map((point) => ({ x: round(point.x, 3), y: round(point.y, 3) })))
  const holes = inspected.holes.map((hole) => ({
    id: hole.id,
    x: round(hole.x, 3),
    y: round(hole.y, 3),
    r: round(hole.r, 3),
    diameter: round(hole.r * 2, 3),
    depth: bottom,
    through: true,
  }))
  const bounds = inspected.bounds
  const stock = {
    x: round(bounds.width + margin * 2, 2),
    y: round(bounds.height + margin * 2, 2),
    z: round(thickness, 2),
    material: String(options.material || '6061-T6 铝合金'),
    margin,
  }
  const centerX = (bounds.minX + bounds.maxX) / 2
  const centerY = (bounds.minY + bounds.maxY) / 2
  const shift = (points) => points.map((point) => ({ x: round(point.x - centerX, 3), y: round(point.y - centerY, 3) }))
  if (Math.abs(centerX) > 1e-6 || Math.abs(centerY) > 1e-6) {
    inspected.warnings.push('图纸原点不在图形中心，已把几何平移到毛坯中心（X' + round(-centerX, 3) + ' / Y' + round(-centerY, 3) + ' mm）。')
  }
  return {
    stock,
    faceDepth,
    target: {
      kind: '2d',
      thickness,
      faceDepth,
      outerLoops: outerLoops.map(shift),
      innerLoops: innerLoops.map(shift),
      pockets: [],
      holes: holes.map((hole) => ({ ...hole, x: round(hole.x - centerX, 3), y: round(hole.y - centerY, 3) })),
      notes: ['2D 板件按给定板厚切穿；图纸未注明的型腔深度不参与对比。'],
    },
    center: { x: centerX, y: centerY },
  }
}

/** 模板 → plan + target。 */
export function planFromTemplate(templateId, options = {}) {
  const template = getTemplate(templateId)
  if (!template) throw new Error('未知 CNC 模板：' + templateId + '。可用模板：' + 'mounting-plate、pocket-plate')
  const stock = {
    x: clamp(finite(options.stock && options.stock.x, template.stock.x), 20, 400),
    y: clamp(finite(options.stock && options.stock.y, template.stock.y), 20, 400),
    z: clamp(finite(options.stock && options.stock.z, template.stock.z), 8, 250),
    material: String(options.material || template.material),
    margin: 0,
  }
  const faceDepth = clamp(finite(options.faceDepth, template.faceDepth), 0.2, 10)
  const stepdown = clamp(finite(options.stepdown, 2.5), 0.5, 20)
  const profileTool = resolveFlatTool(options.toolDiameter || 8)
  const safeZ = round(stock.z + SAFE_CLEARANCE, 2)
  const thickness = stock.z
  const bottom = round(-(thickness + 0.5), 3)
  const plan = createPlan({ name: options.name || template.id, stock, faceDepth })
  const warnings = []
  const outerLoops = template.features.outer.map((feature) => roundedRectLoop(0, 0, feature.width, feature.height, feature.radius, 8))
  const pocketLoops = template.features.pockets.map((feature) => ({
    feature,
    loop: roundedRectLoop(feature.cx, feature.cy, feature.width, feature.height, feature.radius, 8),
    bottomZ: round(feature.bottomZ, 3),
  }))
  const holes = template.features.holes.map((hole) => ({
    id: hole.id,
    x: round(hole.x, 3),
    y: round(hole.y, 3),
    r: round(hole.diameter / 2, 3),
    diameter: hole.diameter,
    depth: bottom,
    through: hole.through !== false,
  }))
  addFaceOperation(plan, stock, faceDepth, safeZ)
  planHoleMachining(plan, holes, { bottomZ: bottom, safeZ, thickness, stepdown })
  // 型腔刀具直径不能大于最小圆角半径的 2 倍，否则圆角处必然残留或过切。
  const minPocketRadius = Math.min(...template.features.pockets.map((feature) => feature.radius))
  const pocketTool = flatAtMost(Math.max(3, minPocketRadius * 2 - 0.3), 0.1) || getToolBase('flat3')
  const pocketToolInfo = registerTool(plan, pocketTool)
  for (const pocket of pocketLoops) {
    // 模板型腔用解析偏置：圆角半径小于刀具半径时直接生成直角偏置，避免多段线偏置外翻。
    const toolRadius = pocketTool.diameter / 2
    const inset = toolRadius + 0.2
    const feature = pocket.feature
    const clearingLoop = roundedRectLoop(
      feature.cx,
      feature.cy,
      Math.max(1, feature.width - inset * 2),
      Math.max(1, feature.height - inset * 2),
      Math.max(0.05, feature.radius - inset),
      6,
    )
    const wallLoop = roundedRectLoop(
      feature.cx,
      feature.cy,
      Math.max(1, feature.width - toolRadius * 2),
      Math.max(1, feature.height - toolRadius * 2),
      Math.max(0.05, feature.radius - toolRadius),
      6,
    )
    addPocketOperation(plan, pocket.loop, pocketToolInfo, {
      bottomZ: pocket.bottomZ,
      faceDepth,
      stepdown,
      safeZ,
      label: '型腔清腔 · ' + round(feature.width, 0) + '×' + round(feature.height, 0) + ' mm',
      clearingLoop,
      wallLoop,
    })
  }
  const profileToolInfo = registerTool(plan, profileTool)
  for (let index = 0; index < outerLoops.length; index += 1) {
    addContourOperation(plan, outerLoops[index], profileToolInfo, {
      faceDepth,
      bottomZ: bottom,
      stepdown,
      safeZ,
      outer: true,
      label: '外轮廓切断 · Ø' + profileTool.diameter + ' 刀',
    })
  }
  const target = {
    kind: '2d',
    thickness,
    faceDepth,
    outerLoops,
    innerLoops: [],
    pockets: pocketLoops,
    holes,
    notes: ['模板目标按名义几何构造；槽底圆角由刀具半径决定。'],
  }
  return { plan, target, stock, faceDepth, warnings }
}

/** 2D 图纸 → plan + target。 */
export function planFrom2dDrawing(inspected, options = {}) {
  const built = targetFromDrawing(inspected, options)
  const { stock, target, faceDepth } = built
  const stepdown = clamp(finite(options.stepdown, 2.5), 0.5, 20)
  const safeZ = round(stock.z + SAFE_CLEARANCE, 2)
  const thickness = target.thickness
  const bottom = round(-(thickness + 0.5), 3)
  const plan = createPlan({ name: options.name || 'drawing-part', stock, faceDepth })
  const profileTool = pickProfileTool(target, options.toolDiameter || 8, plan)
  addFaceOperation(plan, stock, faceDepth, safeZ)
  planHoleMachining(plan, target.holes, { bottomZ: bottom, safeZ, thickness, stepdown })
  const innerTool = registerTool(plan, resolveFlatTool(Math.min(profileTool.diameter, 6)))
  for (let index = 0; index < target.innerLoops.length; index += 1) {
    const sharp = innerLoopSharpCorner(target.innerLoops[index], 150)
    if (sharp !== null) {
      plan.warnings.push('内轮廓 #' + (index + 1) + ' 有 ' + Math.round(sharp) + '° 尖角，Ø' + innerTool.diameter + ' 刀具无法清到尖角，会残留约 R' + (innerTool.diameter / 2) + ' 的工艺圆角；图纸若要求清角需增加小刀具清角或改圆角。')
    }
    const pocketLoop = target.innerLoops[index]
    // 内轮廓按穿槽清腔处理：整块余料切穿掉落，避免孔内残留「芯料」影响成型结果。
    addPocketOperation(plan, pocketLoop, innerTool, {
      bottomZ: bottom,
      faceDepth,
      stepdown,
      safeZ,
      label: '内轮廓穿槽清腔 · #' + (index + 1),
    })
  }
  const profileToolInfo = registerTool(plan, profileTool)
  for (let index = 0; index < target.outerLoops.length; index += 1) {
    addContourOperation(plan, target.outerLoops[index], profileToolInfo, {
      faceDepth,
      bottomZ: bottom,
      stepdown,
      safeZ,
      outer: true,
      label: '外轮廓切断 · #' + (index + 1),
    })
  }
  return { plan, target, stock, faceDepth, warnings: [...inspected.warnings, ...plan.warnings] }
}

/** STL → 目标高度场 + 粗精加工 plan（3 轴高度场近似）。 */
export function planFromStl(inspected, options = {}) {
  const bounds = inspected.bounds
  const margin = clamp(finite(options.margin, 8), 2, 50)
  const faceDepth = clamp(finite(options.faceDepth, 1), 0, 5)
  const heightmap = stlHeightmap(inspected, { resolution: options.resolution || 220, margin })
  const zMax = bounds.maxZ
  const zMin = bounds.minZ
  const stockZ = clamp(round(zMax - zMin + faceDepth + 8, 2), 8, 250)
  const stock = {
    x: round(heightmap.x1 - heightmap.x0, 2),
    y: round(heightmap.y1 - heightmap.y0, 2),
    z: stockZ,
    material: String(options.material || '6061-T6 铝合金'),
    margin,
  }
  const grid = createGrid(heightmap.x0, heightmap.x1, heightmap.y0, heightmap.y1, heightmap.cols, heightmap.rows)
  for (let index = 0; index < grid.values.length; index += 1) {
    const value = heightmap.values[index]
    grid.values[index] = Number.isFinite(value) ? round(value - zMax - faceDepth, 4) : NaN
  }
  // 毛坯坐标系平移到中心。
  const offsetX = (heightmap.x0 + heightmap.x1) / 2
  const offsetY = (heightmap.y0 + heightmap.y1) / 2
  const shiftGrid = createGrid(-stock.x / 2, stock.x / 2, -stock.y / 2, stock.y / 2, grid.cols, grid.rows)
  shiftGrid.values.set(grid.values)
  const target = {
    kind: '3d',
    grid: encodeGrid(shiftGrid),
    notes: ['STL 目标只取顶面高度场；倒扣、侧壁与内部空腔不在对比范围内。'],
  }
  const safeZ = round(stockZ + SAFE_CLEARANCE, 2)
  const plan = createPlan({ name: options.name || 'stl-part', stock, faceDepth })
  const warnings = [...inspected.warnings]
  addFaceOperation(plan, stock, faceDepth, safeZ)
  const rough = registerTool(plan, resolveFlatTool(8))
  const finish = registerTool(plan, getToolBase('ball6'))
  const sampleTarget = (x, y) => {
    const gx = ((x - shiftGrid.x0) / (shiftGrid.x1 - shiftGrid.x0)) * (shiftGrid.cols - 1)
    const gy = ((y - shiftGrid.y0) / (shiftGrid.y1 - shiftGrid.y0)) * (shiftGrid.rows - 1)
    const ix = clamp(Math.round(gx), 0, shiftGrid.cols - 1)
    const iy = clamp(Math.round(gy), 0, shiftGrid.rows - 1)
    return shiftGrid.values[ix + iy * shiftGrid.cols]
  }
  // 粗加工：按层行切，只在目标低于当前层的区域下刀。
  const roughLevels = []
  for (let level = -faceDepth - 2; level > -stockZ + 2; level -= 2) roughLevels.push(round(level, 3))
  const roughMoves = []
  const levelStep = 2
  for (const level of roughLevels) {
    let row = 0
    for (let y = -stock.y / 2 + 4; y <= stock.y / 2 - 4; y += 6) {
      let runStart = null
      let lastGood = null
      const fromLeft = row % 2 === 0
      const startX = fromLeft ? -stock.x / 2 + 4 : stock.x / 2 - 4
      const endX = -startX
      const stepX = fromLeft ? 1.5 : -1.5
      for (let x = startX; fromLeft ? x <= endX : x >= endX; x += stepX) {
        const targetZ = sampleTarget(x, y)
        const allowed = Number.isFinite(targetZ) && targetZ < level - 0.4
        if (allowed && runStart === null) runStart = x
        if (allowed) lastGood = x
        if ((!allowed || (fromLeft ? x + stepX > endX : x + stepX < endX)) && runStart !== null) {
          const finishX = lastGood !== null ? lastGood : x
          roughMoves.push({ type: 'rapid', x: runStart, y, z: safeZ })
          roughMoves.push({ type: 'rapid', x: runStart, y, z: 2 })
          roughMoves.push({ type: 'feed', x: runStart, y, z: level, feed: rough.plungeFeed })
          roughMoves.push({ type: 'feed', x: finishX, y, z: level, feed: rough.feed })
          roughMoves.push({ type: 'rapid', x: finishX, y, z: safeZ })
          runStart = null
          lastGood = null
        }
      }
      row += 1
    }
  }
  if (roughMoves.length) addMoveOperation(plan, { label: 'STL 高度场粗加工 · 分层行切', kind: 'pocket', tool: rough, moves: roughMoves })
  else warnings.push('STL 目标低于刀路层范围，未生成粗加工刀路。')
  // 精加工：球头刀沿 X 逐行跟随目标高度。
  const finishStep = clamp(finite(options.finishStepover, 1.6), 0.6, 5)
  const finishMoves = []
  for (let y = -stock.y / 2 + 4; y <= stock.y / 2 - 4; y += finishStep) {
    let started = false
    for (let x = -stock.x / 2 + 4; x <= stock.x / 2 - 4; x += 1.2) {
      const targetZ = sampleTarget(x, y)
      if (!Number.isFinite(targetZ)) continue
      if (!started) {
        finishMoves.push({ type: 'rapid', x, y, z: safeZ })
        finishMoves.push({ type: 'rapid', x, y, z: 2 })
        finishMoves.push({ type: 'feed', x, y, z: targetZ + 0.2, feed: finish.plungeFeed })
        started = true
      } else {
        finishMoves.push({ type: 'feed', x, y, z: targetZ + 0.2, feed: finish.feed })
      }
    }
    if (started) {
      const last = finishMoves[finishMoves.length - 1]
      finishMoves.push({ type: 'rapid', x: last.x, y: last.y, z: safeZ })
    }
  }
  if (finishMoves.length) addMoveOperation(plan, { label: 'STL 高度场精加工 · 球头刀跟随顶面', kind: 'contour', tool: finish, moves: finishMoves })
  warnings.push('STL 反演只做高度场粗/精加工，不做零件轮廓侧壁与倒扣；报告只对比零件投影范围内的顶面。')
  return { plan, target, stock, faceDepth, grid: shiftGrid, warnings }
}

/** 统一入口：图纸（2D/3D）或模板。 */
export function buildCamPlan(input, options = {}) {
  if (input.template) return planFromTemplate(input.template, options)
  if (input.drawing && input.drawing.kind === '2d') return planFrom2dDrawing(input.drawing, options)
  if (input.drawing && input.drawing.kind === '3d') return planFromStl(input.drawing, options)
  throw new Error('缺少可加工的图纸或模板')
}
