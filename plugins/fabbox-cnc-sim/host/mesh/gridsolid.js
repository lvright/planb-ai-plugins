/**
 * 高度场 → 水密实体网格（3D/STL 目标与无图纸报告）。
 *
 * 3D 目标本身只有顶面高度场，没有图纸环；这里按掩膜边界竖直下拉到毛坯底面，
 * 再补底面，得到可剖切、可测量、可阴影的闭合实体。边界是网格台阶，属于
 * 3D 输入本身的表示限制，报告与 2D 对比仍以高度场数值为准。
 */
function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/**
 * @param {{ grid: object, mask?: Uint8Array|null, stock: object, maxDimension?: number }} options
 */
export function buildGridSolid(options) {
  const grid = options.grid
  if (!grid) throw new Error('缺少结果网格，无法构建实体')
  const mask = options.mask || null
  const stock = options.stock || { x: 100, y: 100, z: 10 }
  const bottomZ = -Math.max(0.1, finite(stock.z, 10))
  const maxDimension = Math.max(40, Math.min(320, finite(options.maxDimension, 180)))
  const stride = Math.max(1, Math.ceil(Math.max(grid.cols, grid.rows) / maxDimension))
  const dx = (grid.x1 - grid.x0) / Math.max(1, grid.cols - 1)
  const dy = (grid.y1 - grid.y0) / Math.max(1, grid.rows - 1)

  const cells = []
  const included = (ix, iy) => {
    if (ix < 0 || iy < 0 || ix + 1 >= grid.cols || iy + 1 >= grid.rows) return false
    for (const [cx, cy] of [[ix, iy], [ix + 1, iy], [ix + 1, iy + 1], [ix, iy + 1]]) {
      const cell = cx + cy * grid.cols
      if (mask && !mask[cell]) return false
      if (!Number.isFinite(grid.values[cell])) return false
    }
    return true
  }
  const includeMask = new Uint8Array(grid.cols * grid.rows)
  for (let iy = 0; iy + 1 < grid.rows; iy += stride) {
    for (let ix = 0; ix + 1 < grid.cols; ix += stride) {
      const nx = Math.min(grid.cols - 1, ix + stride)
      const ny = Math.min(grid.rows - 1, iy + stride)
      if (!included(ix, iy) || !included(nx - 1, ny - 1)) continue
      cells.push({ ix, iy, nx, ny })
      for (let cy = iy; cy < ny; cy += 1) {
        for (let cx = ix; cx < nx; cx += 1) includeMask[cx + cy * grid.cols] = 1
      }
    }
  }
  if (!cells.length) throw new Error('结果网格没有可用高度，无法构建实体')

  const topIndex = new Map()
  const topPositions = []
  const topIndices = []
  function topVertex(ix, iy) {
    const key = ix + ':' + iy
    const existing = topIndex.get(key)
    if (existing !== undefined) return existing
    const index = topPositions.length / 3
    topPositions.push(
      grid.x0 + ix * dx,
      grid.y0 + iy * dy,
      Math.max(bottomZ, Math.min(0, finite(grid.values[ix + iy * grid.cols], 0))),
    )
    topIndex.set(key, index)
    return index
  }
  for (const cell of cells) {
    const a = topVertex(cell.ix, cell.iy)
    const b = topVertex(cell.nx, cell.iy)
    const c = topVertex(cell.nx, cell.ny)
    const d = topVertex(cell.ix, cell.ny)
    topIndices.push(a, b, c, a, c, d)
  }

  const wallPositions = []
  const wallIndices = []
  const cellIncluded = (ix, iy) => ix >= 0 && iy >= 0 && ix + 1 < grid.cols && iy + 1 < grid.rows && includeMask[ix + iy * grid.cols] === 1
  function addWall(ix0, iy0, ix1, iy1) {
    const base = wallPositions.length / 3
    const ax = grid.x0 + ix0 * dx
    const ay = grid.y0 + iy0 * dy
    const bx = grid.x0 + ix1 * dx
    const by = grid.y0 + iy1 * dy
    const az = Math.max(bottomZ, Math.min(0, finite(grid.values[ix0 + iy0 * grid.cols], 0)))
    const bz = Math.max(bottomZ, Math.min(0, finite(grid.values[ix1 + iy1 * grid.cols], 0)))
    wallPositions.push(ax, ay, az, bx, by, bz, bx, by, bottomZ, ax, ay, bottomZ)
    wallIndices.push(base, base + 2, base + 1, base, base + 3, base + 2)
  }
  for (const cell of cells) {
    if (!cellIncluded(cell.ix - stride, cell.iy)) addWall(cell.ix, cell.iy, cell.ix, cell.ny)
    if (!cellIncluded(cell.nx, cell.iy)) addWall(cell.nx, cell.iy, cell.nx, cell.ny)
    if (!cellIncluded(cell.ix, cell.iy - stride)) addWall(cell.ix, cell.iy, cell.nx, cell.iy)
    if (!cellIncluded(cell.ix, cell.ny)) addWall(cell.ix, cell.ny, cell.nx, cell.ny)
  }

  const bottomPositions = []
  const bottomIndices = []
  const bottomIndex = new Map()
  function bottomVertex(ix, iy) {
    const key = ix + ':' + iy
    const existing = bottomIndex.get(key)
    if (existing !== undefined) return existing
    const index = bottomPositions.length / 3
    bottomPositions.push(grid.x0 + ix * dx, grid.y0 + iy * dy, bottomZ)
    bottomIndex.set(key, index)
    return index
  }
  for (const cell of cells) {
    const a = bottomVertex(cell.ix, cell.iy)
    const b = bottomVertex(cell.nx, cell.iy)
    const c = bottomVertex(cell.nx, cell.ny)
    const d = bottomVertex(cell.ix, cell.ny)
    bottomIndices.push(a, c, b, a, d, c)
  }

  const groups = []
  const positions = []
  const indices = []
  function addGroup(name, groupPositions, groupIndices) {
    if (!groupIndices.length) return
    const base = positions.length / 3
    for (const value of groupPositions) positions.push(value)
    const start = indices.length / 3
    for (const index of groupIndices) indices.push(base + index)
    groups.push({ name, start, count: indices.length / 3 - start })
  }
  addGroup('top', topPositions, topIndices)
  addGroup('wall', wallPositions, wallIndices)
  addGroup('bottom', bottomPositions, bottomIndices)

  return {
    kind: 'grid',
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
    groups,
    edges: new Float32Array(0),
    bbox: {
      minX: grid.x0,
      maxX: grid.x1,
      minY: grid.y0,
      maxY: grid.y1,
      minZ: bottomZ,
      maxZ: 0,
    },
    stats: {
      vertices: positions.length / 3,
      triangles: indices.length / 3,
      edges: 0,
      groups: groups.map((group) => ({ name: group.name, triangles: group.count })),
    },
  }
}
