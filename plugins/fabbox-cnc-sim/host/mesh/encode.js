/**
 * cnc-report/3 预览载荷编码：实体网格、场数据、轮廓全部量化为 int16/uint16/base64，
 * 单个作业 JSON 控制在宿主 2 MB 预览上限内。
 */
const POSITION_SCALE = 100
const HEIGHT_UNIT = 0.02
const DIFF_UNIT = 0.005
const NO_DATA = -32768

function clampInt16(value) {
  return Math.max(-32768, Math.min(32767, Math.round(value)))
}

function toBase64(buffer) {
  return Buffer.from(buffer).toString('base64')
}

function encodeInt16(values, scale) {
  const buffer = Buffer.alloc(values.length * 2)
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index]
    buffer.writeInt16LE(Number.isFinite(value) ? clampInt16(value * scale) : NO_DATA, index * 2)
  }
  return toBase64(buffer)
}

function encodeUint32(values) {
  const buffer = Buffer.alloc(values.length * 4)
  for (let index = 0; index < values.length; index += 1) buffer.writeUInt32LE(values[index] >>> 0, index * 4)
  return toBase64(buffer)
}

function encodeUint16(values) {
  const buffer = Buffer.alloc(values.length * 2)
  for (let index = 0; index < values.length; index += 1) {
    buffer.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(values[index]))), index * 2)
  }
  return toBase64(buffer)
}

function encodeMask(mask) {
  const bytes = Buffer.alloc(Math.ceil(mask.length / 8))
  for (let index = 0; index < mask.length; index += 1) {
    if (mask[index]) bytes[index >> 3] |= 1 << (index & 7)
  }
  return toBase64(bytes)
}

export function encodeMesh(mesh) {
  if (!mesh) return null
  return {
    kind: mesh.kind || 'solid',
    scale: POSITION_SCALE,
    count: mesh.positions.length / 3,
    positions: encodeInt16(mesh.positions, POSITION_SCALE),
    indices: encodeUint32(mesh.indices),
    groups: mesh.groups,
    edges: mesh.edges && mesh.edges.length ? encodeInt16(mesh.edges, POSITION_SCALE) : '',
    edgeCount: mesh.edges ? mesh.edges.length / 6 : 0,
    bbox: mesh.bbox,
    stats: mesh.stats,
  }
}

export function encodeField(field) {
  if (!field) return null
  return {
    cols: field.cols,
    rows: field.rows,
    x0: field.x0,
    x1: field.x1,
    y0: field.y0,
    y1: field.y1,
    heightUnit: HEIGHT_UNIT,
    height: encodeInt16(field.height, 1 / HEIGHT_UNIT),
    time: encodeUint16(field.time.map((value) => (Number.isFinite(value) ? value * 65535 : 0))),
    diffUnit: DIFF_UNIT,
    diff: encodeInt16(field.diff, 1 / DIFF_UNIT),
    mask: encodeMask(field.mask),
    boundary: encodeMask(field.boundary),
  }
}

export function encodeContours(loops) {
  return (loops || []).map((loop) => {
    const points = loop.points || []
    const data = []
    for (const point of points) data.push(point.x, point.y)
    return {
      closed: loop.closed !== false,
      count: points.length,
      scale: POSITION_SCALE,
      data: encodeInt16(data, POSITION_SCALE),
    }
  })
}

export { POSITION_SCALE, HEIGHT_UNIT, DIFF_UNIT }
