/**
 * 高度场网格（Z-map）：三轴仿真、对比、STL 导出与作业预览共用。
 *
 * values 为毫米高度，毛坯顶面是 0；-32768 是编码侧的「无数据」哨兵。
 */

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function createGrid(x0, x1, y0, y1, cols, rows, fill = 0) {
  const width = Math.max(1, Math.round(cols))
  const height = Math.max(1, Math.round(rows))
  const values = new Float32Array(width * height)
  if (fill !== 0) values.fill(fill)
  return { cols: width, rows: height, x0, x1, y0, y1, values }
}

export function gridCellSize(grid) {
  return {
    x: (grid.x1 - grid.x0) / Math.max(1, grid.cols - 1),
    y: (grid.y1 - grid.y0) / Math.max(1, grid.rows - 1),
  }
}

export function gridArea(grid) {
  const { x, y } = gridCellSize(grid)
  return x * y
}

export function sampleGrid(grid, x, y) {
  if (!grid || x < grid.x0 || x > grid.x1 || y < grid.y0 || y > grid.y1) return NaN
  const fx = ((x - grid.x0) / Math.max(1e-9, grid.x1 - grid.x0)) * (grid.cols - 1)
  const fy = ((y - grid.y0) / Math.max(1e-9, grid.y1 - grid.y0)) * (grid.rows - 1)
  const ix = Math.max(0, Math.min(grid.cols - 1, Math.round(fx)))
  const iy = Math.max(0, Math.min(grid.rows - 1, Math.round(fy)))
  return grid.values[ix + iy * grid.cols]
}

/** 双线性采样：报告截面与客户端着色用，比最近邻平滑。 */
export function sampleGridBilinear(grid, x, y) {
  if (!grid || x < grid.x0 || x > grid.x1 || y < grid.y0 || y > grid.y1) return NaN
  const fx = ((x - grid.x0) / Math.max(1e-9, grid.x1 - grid.x0)) * (grid.cols - 1)
  const fy = ((y - grid.y0) / Math.max(1e-9, grid.y1 - grid.y0)) * (grid.rows - 1)
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const x1 = Math.min(grid.cols - 1, x0 + 1)
  const y1 = Math.min(grid.rows - 1, y0 + 1)
  const tx = fx - x0
  const ty = fy - y0
  const v00 = grid.values[x0 + y0 * grid.cols]
  const v10 = grid.values[x1 + y0 * grid.cols]
  const v01 = grid.values[x0 + y1 * grid.cols]
  const v11 = grid.values[x1 + y1 * grid.cols]
  return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty
}

const GRID_UNIT = 0.02

/** 编码成作业 JSON 用的紧凑网格（int16，单位 0.02 mm）。 */
export function encodeGrid(grid, unit = GRID_UNIT) {
  const buffer = Buffer.alloc(grid.values.length * 2)
  for (let index = 0; index < grid.values.length; index += 1) {
    const value = grid.values[index]
    const scaled = Number.isFinite(value) ? Math.round(value / unit) : -32768
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, scaled)), index * 2)
  }
  return {
    cols: grid.cols,
    rows: grid.rows,
    x0: grid.x0,
    x1: grid.x1,
    y0: grid.y0,
    y1: grid.y1,
    unit,
    data: buffer.toString('base64'),
  }
}

export function decodeGrid(encoded) {
  if (!encoded || !encoded.data) return null
  const cols = Math.round(finite(encoded.cols, 0))
  const rows = Math.round(finite(encoded.rows, 0))
  if (cols < 2 || rows < 2) return null
  const unit = finite(encoded.unit, GRID_UNIT) || GRID_UNIT
  const buffer = Buffer.from(String(encoded.data), 'base64')
  const values = new Float32Array(cols * rows)
  for (let index = 0; index < values.length; index += 1) {
    const raw = index * 2 + 1 < buffer.length ? buffer.readInt16LE(index * 2) : -32768
    values[index] = raw === -32768 ? NaN : raw * unit
  }
  return {
    cols,
    rows,
    x0: finite(encoded.x0, 0),
    x1: finite(encoded.x1, 1),
    y0: finite(encoded.y0, 0),
    y1: finite(encoded.y1, 1),
    values,
  }
}

/** 结果网格统计：有效高度范围与体积（用于报告概览）。 */
export function gridStats(grid) {
  let min = Infinity
  let max = -Infinity
  let valid = 0
  for (const value of grid.values) {
    if (!Number.isFinite(value)) continue
    valid += 1
    if (value < min) min = value
    if (value > max) max = value
  }
  return { min: valid ? min : 0, max: valid ? max : 0, validCells: valid, totalCells: grid.values.length }
}

function normalOf(a, b, c) {
  const ux = b.x - a.x
  const uy = b.y - a.y
  const uz = b.z - a.z
  const vx = c.x - a.x
  const vy = c.y - a.y
  const vz = c.z - a.z
  const nx = uy * vz - uz * vy
  const ny = uz * vx - ux * vz
  const nz = ux * vy - uy * vx
  const length = Math.hypot(nx, ny, nz) || 1
  return { x: nx / length, y: ny / length, z: nz / length }
}

/**
 * 结果网格 → binary STL。顶面按 stride 抽稀，周边裙边与底面补齐；
 * 只用于报告里查看成型 3D 模型，不做制造级曲面。
 */
export function gridToStl(grid, options = {}) {
  const stride = Math.max(1, Math.round(finite(options.stride, 1)))
  const bottomZ = finite(options.bottomZ, gridStats(grid).min - 0.5)
  const cols = []
  for (let ix = 0; ix < grid.cols; ix += stride) cols.push(ix)
  if (cols[cols.length - 1] !== grid.cols - 1) cols.push(grid.cols - 1)
  const rows = []
  for (let iy = 0; iy < grid.rows; iy += stride) rows.push(iy)
  if (rows[rows.length - 1] !== grid.rows - 1) rows.push(grid.rows - 1)
  const pointAt = (ix, iy) => ({
    x: grid.x0 + (ix / Math.max(1, grid.cols - 1)) * (grid.x1 - grid.x0),
    y: grid.y0 + (iy / Math.max(1, grid.rows - 1)) * (grid.y1 - grid.y0),
    z: Number.isFinite(grid.values[ix + iy * grid.cols]) ? grid.values[ix + iy * grid.cols] : bottomZ,
  })
  const triangles = []
  for (let ry = 0; ry + 1 < rows.length; ry += 1) {
    for (let rx = 0; rx + 1 < cols.length; rx += 1) {
      const a = pointAt(cols[rx], rows[ry])
      const b = pointAt(cols[rx + 1], rows[ry])
      const c = pointAt(cols[rx + 1], rows[ry + 1])
      const d = pointAt(cols[rx], rows[ry + 1])
      triangles.push([a, b, c], [a, c, d])
    }
  }
  const bottom = (point) => ({ x: point.x, y: point.y, z: bottomZ })
  const corners = [
    pointAt(0, 0), pointAt(cols[cols.length - 1], 0),
    pointAt(cols[cols.length - 1], rows[rows.length - 1]), pointAt(0, rows[rows.length - 1]),
  ]
  for (let index = 0; index < 4; index += 1) {
    const a = corners[index]
    const b = corners[(index + 1) % 4]
    triangles.push([a, b, bottom(b)], [a, bottom(b), bottom(a)])
  }
  triangles.push(
    [bottom(corners[0]), bottom(corners[2]), bottom(corners[1])],
    [bottom(corners[0]), bottom(corners[3]), bottom(corners[2])],
  )
  const buffer = Buffer.alloc(84 + triangles.length * 50)
  buffer.write('Fabbox CNC result', 0, 'ascii')
  buffer.writeUInt32LE(triangles.length, 80)
  let offset = 84
  for (const [a, b, c] of triangles) {
    const normal = normalOf(a, b, c)
    buffer.writeFloatLE(normal.x, offset)
    buffer.writeFloatLE(normal.y, offset + 4)
    buffer.writeFloatLE(normal.z, offset + 8)
    offset += 12
    for (const point of [a, b, c]) {
      buffer.writeFloatLE(point.x, offset)
      buffer.writeFloatLE(point.y, offset + 4)
      buffer.writeFloatLE(point.z, offset + 8)
      offset += 12
    }
    buffer.writeUInt16LE(0, offset)
    offset += 2
  }
  return buffer
}
