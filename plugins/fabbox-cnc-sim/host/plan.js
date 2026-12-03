/**
 * 中性刀路计划：所有 CAM 结果先落到 plan，再由品牌后处理转成方言程序。
 *
 * plan 只描述三轴铣削与钻孔；后处理、仿真、报告、客户端刀路都从这一份数据派生，
 * 保证「程序 / 仿真 / 报告」看到的是同一条刀路。
 */
import { operationColor } from './catalog.js'

export const PLAN_SCHEMA = 'cnc-plan/2'
export const POINT_SCALE = 50

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 4) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

/** 取刀具库条目并编号成 plan 内刀具。 */
export function toolFromBase(base, number, key) {
  return {
    key: key || base.key,
    id: 'T' + number,
    number,
    name: base.name,
    type: base.type,
    diameter: finite(base.diameter, 6),
    cornerRadius: finite(base.cornerRadius, 0),
    flutes: finite(base.flutes, 2),
    rpm: finite(base.rpm, 6000),
    feed: finite(base.feed, 600),
    plungeFeed: finite(base.plungeFeed, 200),
    tipAngle: finite(base.tipAngle, 0),
    length: finite(base.length, 50),
    description: String(base.description || ''),
  }
}

export function createPlan(options = {}) {
  const stock = options.stock || { x: 100, y: 80, z: 20, material: '6061-T6 铝合金', margin: 10 }
  return {
    schema: PLAN_SCHEMA,
    name: String(options.name || 'cnc-part'),
    stock: {
      x: round(stock.x, 3),
      y: round(stock.y, 3),
      z: round(stock.z, 3),
      material: String(stock.material || '6061-T6 铝合金'),
      margin: round(stock.margin, 3),
    },
    setup: { workOffset: 'G54', datum: 'stock-top-center', units: 'mm' },
    faceDepth: round(finite(options.faceDepth, 1), 3),
    tools: [],
    operations: [],
    warnings: [],
  }
}

/** 向 plan 注册刀具；同 key 复用，避免重复换刀。 */
export function registerTool(plan, base) {
  const existing = plan.tools.find((tool) => tool.key === base.key)
  if (existing) return existing
  const tool = toolFromBase(base, plan.tools.length + 1, base.key)
  plan.tools.push(tool)
  return tool
}

function nextIndex(plan) {
  return plan.operations.length + 1
}

export function addMoveOperation(plan, options) {
  const operation = {
    index: nextIndex(plan),
    id: 'op-' + nextIndex(plan),
    label: String(options.label || '铣削工序'),
    kind: options.kind || 'pocket',
    tool: options.tool.id,
    moves: (options.moves || []).map((move) => ({
      type: move.type === 'rapid' ? 'rapid' : 'feed',
      x: round(move.x),
      y: round(move.y),
      z: round(move.z),
      ...(move.feed !== undefined ? { feed: round(move.feed, 2) } : {}),
    })),
  }
  plan.operations.push(operation)
  return operation
}

export function addDrillOperation(plan, options) {
  const operation = {
    index: nextIndex(plan),
    id: 'op-' + nextIndex(plan),
    label: String(options.label || '钻孔工序'),
    kind: 'drill',
    tool: options.tool.id,
    cycle: options.cycle === 'G83' ? 'G83' : 'G81',
    holes: (options.holes || []).map((hole) => ({
      x: round(hole.x),
      y: round(hole.y),
      r: round(finite(hole.r, 4), 4),
      depth: round(hole.depth),
      rPlane: round(finite(hole.rPlane, 2), 3),
      tipAngle: round(finite(hole.tipAngle, 118), 1),
      through: hole.through !== false,
    })),
  }
  plan.operations.push(operation)
  return operation
}

function moveLength(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
}

/** 估算刀路统计：切削/快移长度、每工序时长、换刀次数。 */
export function planStats(plan) {
  let cuttingMm = 0
  let rapidMm = 0
  let estimatedSeconds = 0
  let moves = 0
  let toolChanges = 0
  let lastTool = null
  let drills = 0
  for (const operation of plan.operations) {
    if (operation.tool !== lastTool) {
      if (lastTool) toolChanges += 1
      lastTool = operation.tool
      estimatedSeconds += 6
    }
    if (operation.kind === 'drill') {
      const tool = plan.tools.find((item) => item.id === operation.tool)
      for (const hole of operation.holes) {
        moves += 3
        drills += 1
        const travel = Math.abs(hole.rPlane - hole.depth)
        cuttingMm += travel
        estimatedSeconds += (travel / Math.max(1, tool ? tool.plungeFeed : 200)) * 60 + 1.2
      }
      continue
    }
    let previous = null
    for (const move of operation.moves) {
      moves += 1
      if (previous) {
        const length = moveLength(previous, move)
        if (move.type === 'rapid') {
          rapidMm += length
          estimatedSeconds += (length / 15000) * 60
        } else {
          cuttingMm += length
          const feed = finite(move.feed, finite(previous.feed, 600))
          estimatedSeconds += (length / Math.max(1, feed)) * 60
        }
      }
      previous = move
    }
  }
  return {
    cuttingMm: Math.round(cuttingMm * 10) / 10,
    rapidMm: Math.round(rapidMm * 10) / 10,
    estimatedSeconds: Math.round(estimatedSeconds),
    moves,
    drills,
    toolChanges,
    toolCount: plan.tools.length,
    operationCount: plan.operations.length,
  }
}

/** 把 plan 展开成连续折线（用于仿真、SVG、客户端预览）。 */
export function planPolylines(plan) {
  const polylines = []
  for (const operation of plan.operations) {
    if (operation.kind === 'drill') continue
    let current = null
    let previous = null
    for (const move of operation.moves) {
      const point = { x: move.x, y: move.y, z: move.z }
      if (!previous) {
        previous = point
        continue
      }
      const type = move.type
      const feed = finite(move.feed, 0)
      if (!current || current.rapid !== (type === 'rapid') || current.feed !== feed) {
        if (current) current = null
        current = { op: operation.index - 1, tool: operation.tool, rapid: type === 'rapid', feed, points: [previous, point] }
        polylines.push(current)
      } else {
        current.points.push(point)
      }
      previous = point
    }
  }
  return polylines
}

/** 工序在预览里的颜色与说明。 */
export function operationSummary(plan) {
  return plan.operations.map((operation) => ({
    index: operation.index,
    label: operation.label,
    kind: operation.kind,
    tool: operation.tool,
    toolName: (plan.tools.find((tool) => tool.id === operation.tool) || {}).name || operation.tool,
    color: operationColor(operation.kind),
    moves: operation.kind === 'drill' ? operation.holes.length * 3 : operation.moves.length,
    holes: operation.kind === 'drill' ? operation.holes.length : 0,
  }))
}

function clampInt16(value) {
  return Math.max(-32768, Math.min(32767, Math.round(value)))
}

function encodeInt16(values) {
  const buffer = Buffer.alloc(values.length * 2)
  for (let index = 0; index < values.length; index += 1) buffer.writeInt16LE(clampInt16(values[index]), index * 2)
  return buffer.toString('base64')
}

function decodeInt16(base64) {
  const buffer = Buffer.from(String(base64 || ''), 'base64')
  const values = new Int16Array(Math.floor(buffer.length / 2))
  for (let index = 0; index < values.length; index += 1) values[index] = buffer.readInt16LE(index * 2)
  return values
}

/** 编码刀路点列为 base64(int16)，scale=50 → 0.02 mm。 */
export function encodePoints(points) {
  const values = []
  for (const point of points) {
    values.push(point.x * POINT_SCALE, point.y * POINT_SCALE, point.z * POINT_SCALE)
  }
  return {
    scale: POINT_SCALE,
    count: points.length,
    data: encodeInt16(values),
  }
}

export function decodePoints(encoded) {
  if (!encoded || !encoded.data) return []
  const scale = finite(encoded.scale, POINT_SCALE) || POINT_SCALE
  const values = decodeInt16(encoded.data)
  const points = []
  for (let index = 0; index + 2 < values.length; index += 3) {
    points.push({ x: values[index] / scale, y: values[index + 1] / scale, z: values[index + 2] / scale })
  }
  return points
}

/** 作业 JSON 里的 plan 载荷（客户端不解析 G 代码，直接渲染这份数据）。 */
export function encodePlanForJob(plan) {
  const polylines = planPolylines(plan).map((line) => ({
    op: line.op,
    tool: line.tool,
    rapid: line.rapid ? 1 : 0,
    feed: round(line.feed, 1),
    ...encodePoints(line.points),
  }))
  const drills = []
  for (const operation of plan.operations) {
    if (operation.kind !== 'drill') continue
    for (const hole of operation.holes) {
      drills.push({
        op: operation.index - 1,
        tool: operation.tool,
        x: hole.x,
        y: hole.y,
        r: hole.r,
        depth: hole.depth,
        rPlane: hole.rPlane,
      })
    }
  }
  return {
    ops: operationSummary(plan),
    tools: plan.tools.map((tool) => ({ ...tool })),
    polylines,
    drills,
    stats: planStats(plan),
  }
}
