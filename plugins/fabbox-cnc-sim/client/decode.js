/**
 * CNC 加工报告作业解码：.cnc 现在是报告 JSON（schema cnc-report/3），不是 G 代码。
 *
 * v3 携带实体网格、场数据与成型轮廓，预览只做 JSON.parse 与 base64 解码，
 * 不解析程序文本；旧 v2 不再兼容。
 */

export const REPORT_SCHEMA = 'cnc-report/3'

/** 点列定点比例：int16 值 / scale 得 mm（0.02 mm 分辨率）。 */
const POINT_SCALE = 50
const GRID_UNIT = 0.02

/** 工序默认色，与报告 SVG 的工序配色一致；作业里的 color 优先。 */
const OP_COLORS = {
  face: '#4f7cf0',
  contour: '#16a085',
  pocket: '#7b6cf6',
  helical: '#2b9fbe',
  drill: '#e08a1e',
  program: '#7d8a99',
  default: '#5b8def',
}

const VERDICT_LABELS = {
  pass: '合格',
  deviation: '有偏差',
  fail: '超差',
  'no-reference': '无图纸参考',
}

/** 报告级错误：message 给用户，hint 给下一步动作。 */
export class ReportError extends Error {
  constructor(message, hint = '') {
    super(message)
    this.name = 'CncReportError'
    this.hint = hint
  }
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value : fallback
}

function base64ToBytes(source) {
  const text = String(source || '')
  if (!text) return new Uint8Array(0)
  if (typeof atob === 'function') {
    const binary = atob(text)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
    return bytes
  }
  // 非浏览器环境（构建期自检）走 Buffer 回退。
  const buffer = globalThis.Buffer
  if (buffer) return new Uint8Array(buffer.from(text, 'base64'))
  throw new ReportError('当前环境无法解码 base64 数据')
}

/** base64 → int16 little-endian 序列；长度不合法时返回空数组。 */
export function decodeInt16(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 2)
  const values = new Int16Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getInt16(index * 2, true)
  return values
}

/**
 * 读取一份点列编码，统一成 { values, scale, tuple }。
 * 支持 { data|pts, scale, count }、base64 字符串、纯数字数组与 [[x,y]] 数组。
 */
function readPointEncoding(encoded, preferredTuple) {
  if (Array.isArray(encoded)) {
    if (encoded.length === 0) return { values: [], scale: 1, tuple: preferredTuple }
    if (Array.isArray(encoded[0])) {
      const flat = []
      for (const item of encoded) {
        flat.push(number(item[0]), number(item[1]), number(item[2]))
      }
      return { values: flat, scale: 1, tuple: 3 }
    }
    if (typeof encoded[0] === 'object' && encoded[0] !== null) {
      const flat = []
      for (const item of encoded) {
        flat.push(number(item.x), number(item.y), number(item.z), number(item.r))
      }
      return { values: flat, scale: 1, tuple: 4 }
    }
    const tuple = encoded.length % preferredTuple === 0 ? preferredTuple : 2
    return { values: encoded.map((value) => number(value)), scale: 1, tuple }
  }
  if (typeof encoded === 'string') {
    const values = decodeInt16(encoded)
    return { values, scale: POINT_SCALE, tuple: preferredTuple }
  }
  if (encoded && typeof encoded === 'object') {
    const scale = number(encoded.scale, POINT_SCALE) || POINT_SCALE
    const count = Math.round(number(encoded.count, 0))
    let values
    if (Array.isArray(encoded.values)) {
      values = encoded.values.map((value) => number(value))
      const tuple = count > 0 && values.length === count * 3 ? 3 : preferredTuple
      return { values, scale: 1, tuple }
    }
    const raw = encoded.data || encoded.pts || encoded.points
    if (typeof raw === 'string') {
      const int16 = decodeInt16(raw)
      let tuple = preferredTuple
      if (count > 0) {
        if (int16.length === count * 3) tuple = 3
        else if (int16.length === count * 2) tuple = 2
      } else if (int16.length % 3 === 0 && int16.length % 2 !== 0) {
        tuple = 3
      }
      return { values: int16, scale, tuple }
    }
  }
  return { values: [], scale: 1, tuple: preferredTuple }
}

/** 解码刀路点列（x,y,z 三元组，mm）；返回 { count, points }。 */
export function decodePoints(encoded) {
  const { values, scale, tuple } = readPointEncoding(encoded, 3)
  const factor = scale || 1
  if (!values.length) return { count: 0, points: new Float32Array(0) }
  if (tuple === 2) {
    const count = Math.floor(values.length / 2)
    const points = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      points[index * 3] = values[index * 2] / factor
      points[index * 3 + 1] = values[index * 2 + 1] / factor
      points[index * 3 + 2] = 0
    }
    return { count, points }
  }
  if (tuple === 3) {
    const count = Math.floor(values.length / 3)
    const points = new Float32Array(count * 3)
    for (let index = 0; index < count * 3; index += 1) points[index] = values[index] / factor
    return { count, points }
  }
  // 四元组（x,y,z,r）只在异常输入里出现，按 xyz 取。
  const count = Math.floor(values.length / 4)
  const points = new Float32Array(count * 3)
  for (let index = 0; index < count; index += 1) {
    points[index * 3] = values[index * 4] / factor
    points[index * 3 + 1] = values[index * 4 + 1] / factor
    points[index * 3 + 2] = values[index * 4 + 2] / factor
  }
  return { count, points }
}

/** 解码 2D 轮廓（x,y 二元组，mm，扁平数组）。 */
export function decodeLoop(encoded) {
  if (!encoded) return new Float32Array(0)
  if (Array.isArray(encoded)) {
    if (encoded.length === 0) return new Float32Array(0)
    if (Array.isArray(encoded[0])) {
      const flat = new Float32Array(encoded.length * 2)
      for (let index = 0; index < encoded.length; index += 1) {
        flat[index * 2] = number(encoded[index][0])
        flat[index * 2 + 1] = number(encoded[index][1])
      }
      return flat
    }
    if (typeof encoded[0] === 'object' && encoded[0] !== null) {
      const flat = new Float32Array(encoded.length * 2)
      for (let index = 0; index < encoded.length; index += 1) {
        flat[index * 2] = number(encoded[index].x)
        flat[index * 2 + 1] = number(encoded[index].y)
      }
      return flat
    }
    return Float32Array.from(encoded.map((value) => number(value)))
  }
  const { values, scale, tuple } = readPointEncoding(encoded, 2)
  const factor = scale || 1
  if (!values.length) return new Float32Array(0)
  if (tuple === 2) {
    const flat = new Float32Array(values.length)
    for (let index = 0; index < values.length; index += 1) flat[index] = values[index] / factor
    return flat
  }
  const count = Math.floor(values.length / tuple)
  const flat = new Float32Array(count * 2)
  for (let index = 0; index < count; index += 1) {
    flat[index * 2] = values[index * tuple] / factor
    flat[index * 2 + 1] = values[index * tuple + 1] / factor
  }
  return flat
}

/** 解码高度场网格；-32768 的格子为 NaN（无数据）。 */
export function decodeGrid(encoded) {
  if (!encoded || typeof encoded !== 'object') return null
  const cols = Math.round(number(encoded.cols, 0))
  const rows = Math.round(number(encoded.rows, 0))
  if (cols < 2 || rows < 2) return null
  const unit = number(encoded.unit, GRID_UNIT) || GRID_UNIT
  let values = null
  if (Array.isArray(encoded.values)) {
    const list = encoded.values
    if (list.length >= cols * rows) {
      values = new Float32Array(cols * rows)
      for (let index = 0; index < values.length; index += 1) {
        const value = Number(list[index])
        values[index] = Number.isFinite(value) ? value : NaN
      }
    }
  } else {
    const raw = encoded.data || encoded.pts
    if (typeof raw === 'string') {
      const int16 = decodeInt16(raw)
      values = new Float32Array(cols * rows)
      for (let index = 0; index < values.length; index += 1) {
        const value = index < int16.length ? int16[index] : -32768
        values[index] = value === -32768 ? NaN : value * unit
      }
    }
  }
  if (!values) return null
  return {
    cols,
    rows,
    x0: number(encoded.x0),
    x1: number(encoded.x1),
    y0: number(encoded.y0),
    y1: number(encoded.y1),
    values,
  }
}

/** 解码 v3 实体网格（int16 定点坐标 + uint32 索引 + 特征边点列）。 */
export function decodeMesh(raw) {
  if (!raw || typeof raw !== 'object') return null
  const scale = number(raw.scale, 100) || 100
  const position16 = decodeInt16(raw.positions)
  if (position16.length < 9) return null
  const positions = new Float32Array(position16.length)
  for (let index = 0; index < position16.length; index += 1) positions[index] = position16[index] / scale
  const indexBytes = base64ToBytes(raw.indices)
  const indexCount = Math.floor(indexBytes.byteLength / 4)
  if (!indexCount) return null
  const indices = new Uint32Array(indexCount)
  const indexView = new DataView(indexBytes.buffer, indexBytes.byteOffset, indexBytes.byteLength)
  const vertexCount = positions.length / 3
  for (let index = 0; index < indexCount; index += 1) {
    const value = indexView.getUint32(index * 4, true)
    if (value >= vertexCount) return null
    indices[index] = value
  }
  const edge16 = decodeInt16(raw.edges)
  const edges = new Float32Array(edge16.length)
  for (let index = 0; index < edge16.length; index += 1) edges[index] = edge16[index] / scale
  return {
    kind: text(raw.kind, 'solid'),
    positions,
    indices,
    edges,
    groups: array(raw.groups).map((group) => ({
      name: text(group && group.name, 'top'),
      start: Math.max(0, Math.round(number(group && group.start, 0))),
      count: Math.max(0, Math.round(number(group && group.count, 0))),
    })),
    bbox: raw.bbox && typeof raw.bbox === 'object' ? raw.bbox : null,
    stats: raw.stats && typeof raw.stats === 'object' ? raw.stats : null,
  }
}

/** 解码 v3 预览场：高度、归一化切削时间、偏差与零件掩膜。 */
export function decodeField(raw) {
  if (!raw || typeof raw !== 'object') return null
  const cols = Math.round(number(raw.cols, 0))
  const rows = Math.round(number(raw.rows, 0))
  if (cols < 2 || rows < 2) return null
  const count = cols * rows
  const heightUnit = number(raw.heightUnit, 0.02) || 0.02
  const height16 = decodeInt16(raw.height)
  const height = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    const value = index < height16.length ? height16[index] : -32768
    height[index] = value === -32768 ? NaN : value * heightUnit
  }
  const diffUnit = number(raw.diffUnit, 0.005) || 0.005
  const diff16 = decodeInt16(raw.diff)
  const diff = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    const value = index < diff16.length ? diff16[index] : -32768
    diff[index] = value === -32768 ? NaN : value * diffUnit
  }
  const timeBytes = base64ToBytes(raw.time)
  const timeView = new DataView(timeBytes.buffer, timeBytes.byteOffset, timeBytes.byteLength)
  const time = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    const offset = index * 2
    time[index] = offset + 1 < timeBytes.byteLength ? timeView.getUint16(offset, true) / 65535 : 0
  }
  const maskBytes = base64ToBytes(raw.mask)
  const mask = new Uint8Array(count)
  for (let index = 0; index < count; index += 1) {
    mask[index] = (maskBytes[index >> 3] >> (index & 7)) & 1
  }
  const boundaryBytes = base64ToBytes(raw.boundary)
  const boundary = new Uint8Array(count)
  for (let index = 0; index < count; index += 1) {
    boundary[index] = (boundaryBytes[index >> 3] >> (index & 7)) & 1
  }
  return {
    cols,
    rows,
    x0: number(raw.x0),
    x1: number(raw.x1),
    y0: number(raw.y0),
    y1: number(raw.y1),
    height,
    time,
    diff,
    mask,
    boundary,
  }
}

/** 解码成型轮廓折线（x,y 扁平数组）。 */
export function decodeContours(raw) {
  return array(raw).map((entry) => {
    const scale = number(entry && entry.scale, 100) || 100
    const values = decodeInt16(entry && entry.data)
    const points = new Float32Array(values.length)
    for (let index = 0; index < values.length; index += 1) points[index] = values[index] / scale
    return { closed: !entry || entry.closed !== false, points }
  }).filter((entry) => entry.points.length >= 6)
}

/** 双线性采样（越界返回 NaN）。 */
export function sampleGrid(grid, x, y) {
  if (!grid || !(x >= grid.x0) || !(x <= grid.x1) || !(y >= grid.y0) || !(y <= grid.y1)) return NaN
  const fx = ((x - grid.x0) / Math.max(1e-9, grid.x1 - grid.x0)) * (grid.cols - 1)
  const fy = ((y - grid.y0) / Math.max(1e-9, grid.y1 - grid.y0)) * (grid.rows - 1)
  const x0 = Math.max(0, Math.min(grid.cols - 1, Math.floor(fx)))
  const y0 = Math.max(0, Math.min(grid.rows - 1, Math.floor(fy)))
  const x1 = Math.min(grid.cols - 1, x0 + 1)
  const y1 = Math.min(grid.rows - 1, y0 + 1)
  const tx = fx - x0
  const ty = fy - y0
  const v00 = grid.values[x0 + y0 * grid.cols]
  const v10 = grid.values[x1 + y0 * grid.cols]
  const v01 = grid.values[x0 + y1 * grid.cols]
  const v11 = grid.values[x1 + y1 * grid.cols]
  if (!Number.isFinite(v00) && !Number.isFinite(v10) && !Number.isFinite(v01) && !Number.isFinite(v11)) return NaN
  const safe = (value) => (Number.isFinite(value) ? value : NaN)
  const top = safe(v00) * (1 - tx) + safe(v10) * tx
  const bottom = safe(v01) * (1 - tx) + safe(v11) * tx
  if (!Number.isFinite(top) || !Number.isFinite(bottom)) return Number.isFinite(top) ? top : bottom
  return top * (1 - ty) + bottom * ty
}

/** 解码作业里的目标（2D 轮廓 / 3D 高度场）。 */
export function decodeTarget(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (raw.kind === '3d') {
    const grid = decodeGrid(raw.grid)
    if (!grid) return null
    return { kind: '3d', grid, notes: array(raw.notes).map((item) => String(item)) }
  }
  const outerLoops = array(raw.outerLoops).map(decodeLoop).filter((loop) => loop.length >= 6)
  const innerLoops = array(raw.innerLoops).map(decodeLoop).filter((loop) => loop.length >= 6)
  const pockets = []
  for (const pocket of array(raw.pockets)) {
    const loop = decodeLoop(pocket && pocket.loop)
    if (loop.length >= 6) pockets.push({ loop, bottomZ: number(pocket.bottomZ) })
  }
  const holes = []
  for (const hole of array(raw.holes)) {
    if (!hole || typeof hole !== 'object') continue
    holes.push({
      id: text(hole.id, 'H' + (holes.length + 1)),
      x: number(hole.x),
      y: number(hole.y),
      r: Math.max(0.01, number(hole.r, 0.5)),
      depth: Math.max(0, number(hole.depth)),
      through: hole.through !== false,
      tipAngle: number(hole.tipAngle, 118),
    })
  }
  if (raw.kind !== '2d' && !outerLoops.length && !holes.length) return null
  return {
    kind: '2d',
    thickness: number(raw.thickness, 12),
    faceDepth: number(raw.faceDepth, 1),
    outerLoops,
    innerLoops,
    pockets,
    holes,
    notes: array(raw.notes).map((item) => String(item)),
  }
}

function loopBox(loop) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let index = 0; index + 1 < loop.length; index += 2) {
    const x = loop[index]
    const y = loop[index + 1]
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  return { minX, minY, maxX, maxY }
}

/** 射线法判断点是否在闭合轮廓内；轮廓点列按 [x,y,x,y,...] 存。 */
export function pointInLoop(loop, x, y) {
  const count = loop.length / 2
  if (count < 3) return false
  let inside = false
  for (let index = 0, previous = count - 1; index < count; previous = index, index += 1) {
    const xi = loop[index * 2]
    const yi = loop[index * 2 + 1]
    const xj = loop[previous * 2]
    const yj = loop[previous * 2 + 1]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi) inside = !inside
  }
  return inside
}

function insideAny(loops, boxes, x, y) {
  for (let index = 0; index < loops.length; index += 1) {
    const box = boxes[index]
    if (x < box.minX || x > box.maxX || y < box.minY || y > box.maxY) continue
    if (pointInLoop(loops[index], x, y)) return true
  }
  return false
}

/**
 * 把目标换算成与结果网格同一套格点的高度场，用于 3D 偏差着色。
 * 2D 目标按 2.5D 语义重建：外轮廓内是零件顶面，切穿区域到毛坯底，
 * 盲孔到孔底，型腔到 bottomZ；3D 目标直接按格点采样。
 */
export function buildTargetGrid(target, resultGrid) {
  if (!target || !resultGrid) return null
  const { cols, rows, x0, x1, y0, y1 } = resultGrid
  const out = new Float32Array(cols * rows)
  if (target.kind === '3d') {
    const grid = target.grid
    for (let iy = 0; iy < rows; iy += 1) {
      const y = y0 + (rows === 1 ? 0 : (iy / (rows - 1)) * (y1 - y0))
      for (let ix = 0; ix < cols; ix += 1) {
        const x = x0 + (cols === 1 ? 0 : (ix / (cols - 1)) * (x1 - x0))
        out[ix + iy * cols] = sampleGrid(grid, x, y)
      }
    }
    return out
  }
  const bottom = -(target.thickness + 0.5)
  const outerLoops = target.outerLoops
  const outerBoxes = outerLoops.map(loopBox)
  const innerLoops = target.innerLoops
  const innerBoxes = innerLoops.map(loopBox)
  const pockets = target.pockets.map((pocket) => ({ loop: pocket.loop, box: loopBox(pocket.loop), bottomZ: pocket.bottomZ }))
  const holes = target.holes
  for (let iy = 0; iy < rows; iy += 1) {
    const y = y0 + (rows === 1 ? 0 : (iy / (rows - 1)) * (y1 - y0))
    for (let ix = 0; ix < cols; ix += 1) {
      const x = x0 + (cols === 1 ? 0 : (ix / (cols - 1)) * (x1 - x0))
      let z = bottom
      if (!outerLoops.length || insideAny(outerLoops, outerBoxes, x, y)) z = -target.faceDepth
      if (innerLoops.length && insideAny(innerLoops, innerBoxes, x, y)) z = bottom
      for (const pocket of pockets) {
        if (x < pocket.box.minX || x > pocket.box.maxX || y < pocket.box.minY || y > pocket.box.maxY) continue
        if (pointInLoop(pocket.loop, x, y)) z = pocket.bottomZ
      }
      for (const hole of holes) {
        const dx = x - hole.x
        const dy = y - hole.y
        if (dx * dx + dy * dy <= hole.r * hole.r) z = hole.through ? bottom : -Math.max(0.01, hole.depth)
      }
      out[ix + iy * cols] = z
    }
  }
  return out
}

/**
 * 零件投影掩膜：成品视图只保留零件范围内的结果面。
 * 2D 目标取外轮廓并集；3D 目标取有数据的格子；无目标返回 null（由视图按毛坯余量回退）。
 */
export function buildPartMask(target, resultGrid) {
  if (!target || !resultGrid) return null
  const { cols, rows, x0, x1, y0, y1 } = resultGrid
  const mask = new Uint8Array(cols * rows)
  if (target.kind === '3d') {
    const grid = target.grid
    for (let iy = 0; iy < rows; iy += 1) {
      const y = y0 + (rows === 1 ? 0 : (iy / (rows - 1)) * (y1 - y0))
      for (let ix = 0; ix < cols; ix += 1) {
        const x = x0 + (cols === 1 ? 0 : (ix / (cols - 1)) * (x1 - x0))
        mask[ix + iy * cols] = Number.isFinite(sampleGrid(grid, x, y)) ? 1 : 0
      }
    }
    return mask
  }
  const loops = target.outerLoops
  if (!loops.length) return null
  const boxes = loops.map(loopBox)
  for (let iy = 0; iy < rows; iy += 1) {
    const y = y0 + (rows === 1 ? 0 : (iy / (rows - 1)) * (y1 - y0))
    for (let ix = 0; ix < cols; ix += 1) {
      const x = x0 + (cols === 1 ? 0 : (ix / (cols - 1)) * (x1 - x0))
      mask[ix + iy * cols] = insideAny(loops, boxes, x, y) ? 1 : 0
    }
  }
  return mask
}

function opColor(kind, color) {
  if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) return color
  return OP_COLORS[kind] || OP_COLORS.default
}

function normalizeOps(plan) {
  const tools = array(plan && plan.tools).filter((tool) => tool && typeof tool === 'object')
  const byId = new Map(tools.map((tool) => [String(tool.id || ''), tool]))
  const raw = array(plan && plan.ops)
  const ops = raw.map((entry, index) => {
    const item = entry && typeof entry === 'object' ? entry : {}
    const kind = text(item.kind, 'pocket')
    const toolId = text(item.tool, '')
    const tool = byId.get(toolId) || null
    return {
      index: Math.round(number(item.index, index + 1)),
      order: index,
      label: text(item.label, '工序 ' + (index + 1)),
      kind,
      tool: toolId,
      toolName: text(item.toolName, tool ? text(tool.name, toolId) : toolId || '—'),
      cycle: text(item.cycle, ''),
      color: opColor(kind, item.color),
      moves: Math.round(number(item.moves, 0)),
      holes: Math.round(number(item.holes, 0)),
      pathMm: 0,
      startFraction: 0,
      endFraction: 0,
    }
  })
  if (!ops.length) {
    // 缺 ops 摘要时按刀路与钻孔反推，保证工序面板与跳转仍可用。
    const seen = new Map()
    for (const line of array(plan && plan.polylines)) {
      const op = Math.round(number(line && line.op, 0))
      if (!seen.has(op)) seen.set(op, { op, tool: text(line && line.tool, ''), kind: 'program' })
    }
    for (const drill of array(plan && plan.drills)) {
      const op = Math.round(number(drill && drill.op, 0))
      if (!seen.has(op)) seen.set(op, { op, tool: text(drill && drill.tool, ''), kind: 'drill' })
      else seen.get(op).kind = 'drill'
    }
    for (const entry of [...seen.values()].sort((a, b) => a.op - b.op)) {
      const tool = byId.get(entry.tool) || null
      ops.push({
        index: entry.op + 1,
        order: entry.op,
        label: entry.kind === 'drill' ? '钻孔' : '工序 ' + (entry.op + 1),
        kind: entry.kind,
        tool: entry.tool,
        toolName: tool ? text(tool.name, entry.tool) : entry.tool || '—',
        cycle: '',
        color: opColor(entry.kind),
        moves: 0,
        holes: 0,
        pathMm: 0,
        startFraction: 0,
        endFraction: 0,
      })
    }
  }
  return { ops, tools }
}

/**
 * 把 plan.polylines 解成线段序列，供 3D 刀路与 2D 叠加共用。
 * 每条折线内部按 x,y,z 连续点建段，记录累计长度与工序占比用于播放定位。
 */
export function decodeToolpath(plan) {
  const { ops, tools } = normalizeOps(plan)
  const opByOrder = new Map(ops.map((op) => [op.order, op]))
  const opByIndex = new Map(ops.map((op) => [op.index, op]))
  const lines = []
  for (const raw of array(plan && plan.polylines)) {
    if (!raw || typeof raw !== 'object') continue
    const decoded = decodePoints(raw)
    if (decoded.count < 2) continue
    const opOrder = Math.round(number(raw.op, 0))
    const op = opByOrder.get(opOrder) || opByIndex.get(opOrder) || null
    lines.push({
      op: op ? op.order : opOrder,
      tool: text(raw.tool, op ? op.tool : ''),
      rapid: raw.rapid === true || raw.rapid === 1 || raw.rapid === '1',
      feed: number(raw.feed, 0),
      points: decoded.points,
      count: decoded.count,
    })
  }
  // 钻孔循环没有折线载荷：按孔位合成「快移到 R 平面 → 下钻 → 退回」，
  // 让播放 / 刀具标记覆盖钻孔工序；已有钻孔折线时不重复合成。
  const opsWithLines = new Set(lines.map((line) => line.op))
  const drillLines = new Map()
  for (const drill of array(plan && plan.drills)) {
    if (!drill || typeof drill !== 'object') continue
    const opOrder = Math.round(number(drill.op, 0))
    const op = opByOrder.get(opOrder) || opByIndex.get(opOrder) || null
    if (!op || opsWithLines.has(op.order)) continue
    const x = number(drill.x)
    const y = number(drill.y)
    const rPlane = number(drill.rPlane, 3)
    const depth = number(drill.depth, 0)
    const tool = tools.find((item) => String(item.id) === String(op.tool))
    const plunge = number(tool && tool.plungeFeed, 0) || 200
    const safeZ = rPlane + 10
    const rapidColor = { op: op.order, tool: op.tool, rapid: true, feed: 0 }
    if (!drillLines.has(op.order)) drillLines.set(op.order, [])
    drillLines.get(op.order).push(
      { ...rapidColor, points: Float32Array.from([x, y, safeZ, x, y, rPlane]), count: 2 },
      { op: op.order, tool: op.tool, rapid: false, feed: plunge, points: Float32Array.from([x, y, rPlane, x, y, depth]), count: 2 },
      { ...rapidColor, points: Float32Array.from([x, y, depth, x, y, rPlane]), count: 2 },
    )
  }
  for (const group of drillLines.values()) lines.push(...group)
  lines.sort((a, b) => a.op - b.op)

  const segments = []
  let total = 0
  for (const line of lines) {
    const { points, count } = line
    const feed = line.feed > 0 ? line.feed : 0
    for (let index = 0; index + 1 < count; index += 1) {
      const x0 = points[index * 3]
      const y0 = points[index * 3 + 1]
      const z0 = points[index * 3 + 2]
      const x1 = points[index * 3 + 3]
      const y1 = points[index * 3 + 4]
      const z1 = points[index * 3 + 5]
      const length = Math.hypot(x1 - x0, y1 - y0, z1 - z0)
      if (!(length > 0)) continue
      segments.push({ x0, y0, z0, x1, y1, z1, op: line.op, rapid: line.rapid, feed, length, start: total })
      total += length
      segments[segments.length - 1].end = total
    }
  }
  const opRange = new Map()
  for (const segment of segments) {
    const current = opRange.get(segment.op)
    if (!current) opRange.set(segment.op, { start: segment.start, end: segment.end, pathMm: segment.length })
    else {
      current.start = Math.min(current.start, segment.start)
      current.end = Math.max(current.end, segment.end)
      if (!segment.rapid) current.pathMm += segment.length
    }
  }
  const length = total
  for (const op of ops) {
    const range = opRange.get(op.order)
    op.startFraction = length > 0 && range ? range.start / length : 0
    op.endFraction = length > 0 && range ? range.end / length : 0
    op.pathMm = range ? range.pathMm : 0
    op.isEmpty = !range && op.kind !== 'drill'
  }
  // 钻孔没有折线时，把工序顺序均匀铺开，保证跳转可用。
  const stub = ops.filter((op) => !opRange.has(op.order))
  if (stub.length && ops.length) {
    const step = 1 / Math.max(1, ops.length)
    for (const op of stub) {
      op.startFraction = Math.min(1, (op.order + 1) * step)
      op.endFraction = op.startFraction
    }
  }
  return { ops, tools, lines, segments, length, opRange }
}

function normalizeHoles(compare) {
  const holes = []
  for (const hole of array(compare && compare.holes)) {
    if (!hole || typeof hole !== 'object') continue
    const status = ['ok', 'warn', 'fail'].includes(hole.status) ? hole.status : 'warn'
    holes.push({
      id: text(hole.id, 'H' + (holes.length + 1)),
      x: number(hole.x),
      y: number(hole.y),
      targetX: number(hole.targetX, number(hole.x)),
      targetY: number(hole.targetY, number(hole.y)),
      actualX: number(hole.actualX, number(hole.x)),
      actualY: number(hole.actualY, number(hole.y)),
      targetDiameter: number(hole.targetDiameter),
      actualDiameter: number(hole.actualDiameter),
      diameterDeviation: number(hole.diameterDeviation),
      positionDeviation: number(hole.positionDeviation),
      targetDepth: number(hole.targetDepth),
      actualDepth: number(hole.actualDepth),
      depthDeviation: number(hole.depthDeviation),
      status,
    })
  }
  return holes
}

function normalizeCompare(raw) {
  const empty = {
    available: false,
    mode: 'none',
    tolerance: 0.3,
    verdict: 'no-reference',
    verdictLabel: VERDICT_LABELS['no-reference'],
    summary: null,
    holes: [],
    profiles: [],
    notes: [],
  }
  if (!raw || typeof raw !== 'object') return empty
  const verdict = ['pass', 'deviation', 'fail', 'no-reference'].includes(raw.verdict) ? raw.verdict : 'no-reference'
  const available = raw.available === true || (raw.mode && raw.mode !== 'none')
  if (!available) return empty
  const summaryRaw = raw.summary && typeof raw.summary === 'object' ? raw.summary : {}
  const summary = {
    comparedArea: number(summaryRaw.comparedArea),
    residualVolume: number(summaryRaw.residualVolume),
    overcutVolume: number(summaryRaw.overcutVolume),
    maxResidual: number(summaryRaw.maxResidual),
    maxOvercut: number(summaryRaw.maxOvercut),
    rms: number(summaryRaw.rms),
    meanAbs: number(summaryRaw.meanAbs),
    outOfToleranceArea: number(summaryRaw.outOfToleranceArea),
    outOfTolerancePercent: number(summaryRaw.outOfTolerancePercent),
  }
  return {
    available: true,
    mode: text(raw.mode, '2.5d-profile'),
    tolerance: number(raw.tolerance, 0.3),
    verdict,
    verdictLabel: text(raw.verdictLabel, VERDICT_LABELS[verdict]),
    summary,
    holes: normalizeHoles(raw),
    profiles: array(raw.profiles).map((profile) => ({
      id: text(profile && profile.id, ''),
      label: text(profile && profile.label, '轮廓'),
      maxDeviation: number(profile && profile.maxDeviation),
      rms: number(profile && profile.rms),
      mismatchArea: number(profile && profile.mismatchArea),
      status: ['ok', 'warn', 'fail'].includes(profile && profile.status) ? profile.status : 'warn',
    })),
    notes: array(raw.notes).map((note) => String(note)),
  }
}

function normalizeSource(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    kind: text(source.kind, ''),
    drawing: text(source.drawing, ''),
    format: text(source.format, ''),
    units: text(source.units, 'mm'),
    notes: array(source.notes).map((note) => String(note)),
  }
}

function normalizeBrand(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: text(raw.id, ''),
    label: text(raw.label, text(raw.id, '')),
    manufacturer: text(raw.manufacturer, ''),
    family: text(raw.family, 'iso'),
    extension: text(raw.extension, ''),
    programNumber: text(raw.programNumber, ''),
    workOffset: text(raw.workOffset, ''),
    cannedCycles: array(raw.cannedCycles).map((item) => String(item)),
    toolLengthComp: text(raw.toolLengthComp, ''),
    notes: array(raw.notes).map((item) => String(item)),
  }
}

function normalizeStock(raw, target) {
  const stock = raw && typeof raw === 'object' ? raw : {}
  const z = Math.max(0.1, number(stock.z, target && target.thickness ? target.thickness : 12))
  return {
    x: Math.max(0.1, number(stock.x, 100)),
    y: Math.max(0.1, number(stock.y, 80)),
    z,
    material: text(stock.material, '未标注材料'),
    margin: number(stock.margin, 0),
    topZ: number(stock.topZ, 0),
    bottomZ: number(stock.bottomZ, -z),
  }
}

function normalizeSetup(raw) {
  const setup = raw && typeof raw === 'object' ? raw : {}
  return {
    workOffset: text(setup.workOffset, 'G54'),
    datum: text(setup.datum, 'stock-top-center'),
    units: text(setup.units, 'mm'),
  }
}

/** 钻孔清单（plan.drills，op 为 plan.ops 的 0 基下标）。 */
function normalizeDrills(plan) {
  const drills = []
  for (const drill of array(plan && plan.drills)) {
    if (!drill || typeof drill !== 'object') continue
    drills.push({
      op: Math.round(number(drill.op, 0)),
      tool: text(drill.tool, ''),
      x: number(drill.x),
      y: number(drill.y),
      r: Math.max(0.01, number(drill.r, 0.5)),
      depth: number(drill.depth),
      rPlane: number(drill.rPlane, 3),
    })
  }
  return drills
}

function normalizeInspection(raw) {
  const inspection = raw && typeof raw === 'object' ? raw : {}
  const items = []
  for (const item of array(inspection.items)) {
    if (!item || typeof item !== 'object') continue
    items.push({
      severity: ['error', 'warning', 'info'].includes(item.severity) ? item.severity : 'info',
      code: text(item.code, ''),
      message: text(item.message, ''),
      line: Number.isFinite(Number(item.line)) ? Math.round(Number(item.line)) : null,
    })
  }
  return {
    errors: Math.round(number(inspection.errors, items.filter((item) => item.severity === 'error').length)),
    warnings: Math.round(number(inspection.warnings, items.filter((item) => item.severity === 'warning').length)),
    items,
  }
}

function normalizeProgram(raw, brand) {
  const program = raw && typeof raw === 'object' ? raw : {}
  const content = typeof program.text === 'string' ? program.text : ''
  return {
    brand: text(program.brand, brand ? brand.id : ''),
    label: text(program.label, brand ? brand.label : ''),
    file: text(program.file, ''),
    text: content,
    lines: content ? content.replace(/\r\n/g, '\n').split('\n').length : 0,
  }
}

function normalizeStats(plan, toolpath, tools) {
  const stats = plan && plan.stats && typeof plan.stats === 'object' ? plan.stats : {}
  const cuttingMm = number(stats.cuttingMm, toolpath.segments.filter((segment) => !segment.rapid).reduce((sum, segment) => sum + segment.length, 0))
  const rapidMm = number(stats.rapidMm, toolpath.segments.filter((segment) => segment.rapid).reduce((sum, segment) => sum + segment.length, 0))
  let durationSec = number(stats.durationSec, number(stats.estimatedSeconds, 0))
  if (!(durationSec > 0) && toolpath.length > 0) {
    for (const segment of toolpath.segments) {
      if (segment.rapid) durationSec += (segment.length / 15000) * 60
      else durationSec += (segment.length / Math.max(1, segment.feed || 600)) * 60
    }
  }
  return {
    cuttingMm,
    rapidMm,
    durationSec,
    moves: Math.round(number(stats.moves, toolpath.segments.length)),
    drills: Math.round(number(stats.drills, array(plan && plan.drills).length)),
    toolChanges: Math.round(number(stats.toolChanges, Math.max(0, tools.length - 1))),
    toolCount: Math.round(number(stats.toolCount, tools.length)),
    operationCount: Math.round(number(stats.operationCount, toolpath.ops.length)),
  }
}

function normalizeArtifacts(raw) {
  const artifacts = raw && typeof raw === 'object' ? raw : {}
  return Object.entries(artifacts)
    .filter(([, value]) => typeof value === 'string' && value)
    .map(([key, value]) => ({ key, path: value }))
}

/** 解码车削回转体网格（Float32 positions/normals + Uint32/Uint16 indices，base64）。 */
export function decodeTurningMesh(raw) {
  if (!raw || typeof raw !== 'object') return null
  const decodeFloat32 = (source) => {
    const bytes = base64ToBytes(source)
    const count = Math.floor(bytes.byteLength / 4)
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const values = new Float32Array(count)
    for (let index = 0; index < count; index += 1) values[index] = view.getFloat32(index * 4, true)
    return values
  }
  const decodeIndices = (source, indexType) => {
    const bytes = base64ToBytes(source)
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    if (indexType === 'u16') {
      const count = Math.floor(bytes.byteLength / 2)
      const values = new Uint16Array(count)
      for (let index = 0; index < count; index += 1) values[index] = view.getUint16(index * 2, true)
      return values
    }
    const count = Math.floor(bytes.byteLength / 4)
    const values = new Uint32Array(count)
    for (let index = 0; index < count; index += 1) values[index] = view.getUint32(index * 4, true)
    return values
  }
  const positions = decodeFloat32(raw.positions)
  const normals = decodeFloat32(raw.normals)
  const indices = decodeIndices(raw.indices, raw.indexType)
  if (!positions.length || !indices.length) return null
  return {
    positions,
    normals,
    indices,
    vertexCount: Math.round(number(raw.vertexCount, positions.length / 3)),
    triangleCount: Math.round(number(raw.triangleCount, indices.length / 3)),
    segments: Math.round(number(raw.segments, 0)),
    cols: Math.round(number(raw.cols, 0)),
  }
}

/**
 * 解析 .cnc 作业 JSON。
 * 失败时抛 ReportError（旧格式 / 缺网格 / schema 不符），预览据此渲染错误态。
 */
export function decodeReport(content) {
  const source = typeof content === 'string' ? content : ''
  if (!source.trim()) {
    throw new ReportError('报告内容为空', '重新生成 CNC 报告后再打开。')
  }
  let raw
  try {
    raw = JSON.parse(source.replace(/^\uFEFF/, ''))
  } catch {
    throw new ReportError(
      '报告文件无效：不是 CNC 加工报告作业 JSON（schema cnc-report/3）。',
      '请用 cnc_program_generate 或 cnc_program_report 重新生成报告后再打开。',
    )
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ReportError('报告 JSON 结构不正确', '重新生成报告后再打开。')
  }
  const schema = text(raw.schema, '')
  if (schema !== REPORT_SCHEMA) {
    throw new ReportError(
      '报告版本不受支持：' + (schema || '缺少 schema') + '（当前预览需要 ' + REPORT_SCHEMA + '）。',
      '请重新生成报告；当前预览只支持 cnc-report/3 作业 JSON。',
    )
  }
  const resultRaw = raw.result && typeof raw.result === 'object' ? raw.result : {}
  const process = text(raw.process, '')
  // 车削作业：结果是回转体网格而不是高度场，走独立分支，grid 给空占位。
  if (process === 'turning' || (resultRaw.kind === 'turning' && resultRaw.turning)) {
    const turning = decodeTurningMesh(resultRaw.turning)
    if (!turning) {
      throw new ReportError(
        '报告缺少车削回转体网格（result.turning）。',
        '作业 JSON 可能不完整或已损坏，请重新生成报告。',
      )
    }
    const turningStock = raw.stock && raw.stock.turning && typeof raw.stock.turning === 'object' ? raw.stock.turning : {}
    const turningRadius = Math.max(0.01, number(turningStock.radius, number(raw.stock && raw.stock.x, 10) / 2))
    const turningLength = Math.max(0.01, number(turningStock.length, number(raw.stock && raw.stock.z, 10)))
    const stock = normalizeStock(raw.stock, null)
    const toolpath = { ops: [], tools: [], lines: [], segments: [], length: 0, opRange: new Map() }
    const stats = normalizeStats(raw.plan, toolpath, [])
    return {
      schema,
      name: text(raw.name, 'CNC 车削报告'),
      generatedAt: text(raw.generatedAt, ''),
      axes: Math.round(number(raw.axes, 2)) || 2,
      process: 'turning',
      source: normalizeSource(raw.source),
      brand: normalizeBrand(raw.brand),
      brands: [],
      stock: { ...stock, turning: { radius: turningRadius, length: turningLength } },
      setup: normalizeSetup(raw.setup),
      target: null,
      mesh: null,
      field: null,
      contours: [],
      targetGrid: null,
      partMask: null,
      grid: null,
      gridStats: { minZ: 0, maxZ: 0, validCells: 0, totalCells: 0 },
      turning,
      result: {
        kind: 'turning',
        removedVolume: number(resultRaw.removedVolume),
        remainingVolume: number(resultRaw.remainingVolume),
        stockVolume: number(resultRaw.stockVolume),
        maxRadius: number(resultRaw.maxRadius, turningRadius),
        minZ: number(resultRaw.minZ, 0),
        maxZ: number(resultRaw.maxZ, turningLength),
      },
      compare: normalizeCompare(null),
      ops: [],
      tools: [],
      drills: [],
      polylines: [],
      segments: [],
      pathLength: 0,
      stats,
      program: normalizeProgram(raw.program, null),
      inspection: normalizeInspection(raw.inspection),
      artifacts: normalizeArtifacts(raw.artifacts),
      warnings: array(raw.warnings).map((item) => String(item)),
      limits: array(raw.limits).map((item) => String(item)),
    }
  }
  const mesh = decodeMesh(resultRaw.mesh)
  if (!mesh) {
    throw new ReportError(
      '报告缺少实体网格（result.mesh）。',
      '作业 JSON 可能不完整或已损坏，请用 cnc_program_generate 重新生成 v3 报告。',
    )
  }
  const field = decodeField(resultRaw.field)
  const contours = decodeContours(resultRaw.contours)
  let minZ = Infinity
  let maxZ = -Infinity
  let validCells = 0
  if (field) {
    for (const value of field.height) {
      if (!Number.isFinite(value)) continue
      validCells += 1
      if (value < minZ) minZ = value
      if (value > maxZ) maxZ = value
    }
  }
  const target = decodeTarget(raw.target)
  const toolpath = decodeToolpath(raw.plan)
  const brand = normalizeBrand(raw.brand)
  const stock = normalizeStock(raw.stock, target)
  const stats = normalizeStats(raw.plan, toolpath, toolpath.tools)
  return {
    schema,
    name: text(raw.name, 'CNC 加工报告'),
    generatedAt: text(raw.generatedAt, ''),
    axes: 3,
    process: 'milling',
    source: normalizeSource(raw.source),
    brand,
    brands: array(raw.brands).map((entry) => ({
      id: text(entry && entry.id, ''),
      label: text(entry && entry.label, ''),
      file: text(entry && entry.file, ''),
      lines: Math.round(number(entry && entry.lines, 0)),
    })),
    stock,
    setup: normalizeSetup(raw.setup),
    target,
    mesh,
    field,
    contours,
    targetGrid: null,
    partMask: field ? field.mask : null,
    grid: field ? { cols: field.cols, rows: field.rows, x0: field.x0, x1: field.x1, y0: field.y0, y1: field.y1, values: field.height } : null,
    gridStats: { minZ: validCells ? minZ : 0, maxZ: validCells ? maxZ : 0, validCells, totalCells: field ? field.height.length : 0 },
    result: {
      removedVolume: number(resultRaw.removedVolume),
      remainingVolume: number(resultRaw.remainingVolume),
      durationSec: number(resultRaw.durationSec, 0),
      bbox: resultRaw.bbox || null,
    },
    compare: normalizeCompare(raw.compare),
    ops: toolpath.ops,
    tools: toolpath.tools,
    drills: normalizeDrills(raw.plan),
    polylines: toolpath.lines,
    segments: toolpath.segments,
    pathLength: toolpath.length,
    stats,
    program: normalizeProgram(raw.program, brand),
    inspection: normalizeInspection(raw.inspection),
    artifacts: normalizeArtifacts(raw.artifacts),
    warnings: array(raw.warnings).map((item) => String(item)),
    limits: array(raw.limits).map((item) => String(item)),
  }
}
