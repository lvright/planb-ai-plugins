/**
 * 2D 图纸 → 2.5D 水密实体网格。
 *
 * 实体由五部分组成：名义顶面（图纸环精确三角化）、侧壁（外轮廓/通孔/型腔）、
 * 型腔底面、零件底面、残料实体（结果高于名义顶面的未切净区域）。
 *
 * 图纸环直接作为顶面边界，孔与型腔真实开口；顶面是名义平面，实际偏差由场数据
 * 热力图表达，超过阈值的残料额外生成实体补片。这样既有 CAD 级锐边，又不会把
 * 高度场网格的锯齿与孔底误当成几何。
 */
import {
  toRing, orientRing, ringBounds, pointInRing, circleRing, triangulateRings, simplifyPolyline,
  triangleArea, orientTriangle, buildMaterialMask, maskBoundary, dilateMask, ringTurns, ringCentroid,
} from './geometry.js'

const EDGE_BAND_CELLS = 2
const CORNER_DEGREES = 25
const RESIDUAL_MIN = 0.15

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function pointKey(point) {
  return point.x.toFixed(4) + ',' + point.y.toFixed(4)
}

/**
 * 构建 2D 零件实体。
 * @param {{ target: object, stock: object, grid: object, faceDepth?: number }} options
 */
export function buildPartSolid(options) {
  const target = options.target || {}
  const stock = options.stock || { x: 100, y: 100, z: 10 }
  const grid = options.grid
  if (!grid) throw new Error('缺少结果网格，无法构建实体')
  const diff = options.diff || null
  const diffBoundary = options.diffBoundary || null
  const regionMask = options.regionMask || null
  const topZ = -Math.max(0, finite(options.faceDepth, finite(target.faceDepth, 0)))
  const bottomZ = -Math.max(0.1, finite(stock.z, 10))

  // earcut 会丢掉近共线的环点，侧壁仍用完整环时顶/底边界和侧壁就对不上；
  // 先对顶/底/侧壁共用同一个简化环，保证三角化边界与侧壁完全共边。
  const cleanRing = (ring) => {
    if (!ring || ring.length < 4) return ring
    const simplified = simplifyPolyline(ring, 0.005)
    return simplified.length >= 3 ? simplified : ring
  }
  const outerRings = (target.outerLoops || []).map((loop) => cleanRing(orientRing(toRing(loop), true))).filter((ring) => ring.length >= 3)
  if (!outerRings.length) throw new Error('图纸没有可用的外轮廓，无法构建实体')
  const throughRings = []
  for (const loop of target.innerLoops || []) {
    const ring = cleanRing(orientRing(toRing(loop), false))
    if (ring.length >= 3) throughRings.push(ring)
  }
  for (const hole of target.holes || []) {
    if (!hole || finite(hole.r, 0) <= 0 || hole.through === false) continue
    throughRings.push(orientRing(circleRing(hole), false))
  }
  const pocketRings = []
  for (const pocket of target.pockets || []) {
    const source = pocket && pocket.loop !== undefined ? pocket.loop : pocket
    const ring = cleanRing(orientRing(toRing(source), false))
    if (ring.length < 3) continue
    const floorZ = clamp(finite(pocket && pocket.bottomZ, -2), bottomZ, topZ)
    pocketRings.push({ ring, floorZ })
  }

  const cutRings = [...throughRings, ...pocketRings.map((pocket) => pocket.ring)]
  const materialMask = buildMaterialMask(grid, outerRings, cutRings)
  const bandMask = dilateMask(maskBoundary(materialMask, grid.cols, grid.rows), grid.cols, grid.rows, EDGE_BAND_CELLS - 1)
  const cellX = (grid.x1 - grid.x0) / Math.max(1, grid.cols - 1)
  const cellY = (grid.y1 - grid.y0) / Math.max(1, grid.rows - 1)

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

  // 名义顶面：图纸环精确三角化，孔与型腔作为内环挖掉。
  const topPositions = []
  const topIndices = []
  const topMap = new Map()
  function topVertex(x, y) {
    const key = x.toFixed(4) + ',' + y.toFixed(4)
    const existing = topMap.get(key)
    if (existing !== undefined) return existing
    const index = topPositions.length / 3
    topPositions.push(x, y, topZ)
    topMap.set(key, index)
    return index
  }
  function pushTopTriangle(a, b, c) {
    if (triangleArea(a, b, c) < 1e-9) return
    const triangle = orientTriangle({ a, b, c }, 1)
    topIndices.push(topVertex(triangle.a.x, triangle.a.y), topVertex(triangle.b.x, triangle.b.y), topVertex(triangle.c.x, triangle.c.y))
  }
  for (const outer of outerRings) {
    const holes = throughRings.filter((ring) => {
      const centroid = ringCentroid(ring)
      return pointInRing(centroid.x, centroid.y, outer)
    })
    const pockets = pocketRings.filter((pocket) => {
      const centroid = ringCentroid(pocket.ring)
      return pointInRing(centroid.x, centroid.y, outer)
    })
    for (const triangle of triangulateRings(outer, [...holes, ...pockets.map((pocket) => pocket.ring)])) {
      pushTopTriangle(triangle.a, triangle.b, triangle.c)
    }
  }
  addGroup('top', topPositions, topIndices)

  // 型腔底面。
  const floorPositions = []
  const floorIndices = []
  for (const pocket of pocketRings) {
    for (const triangle of triangulateRings(pocket.ring, [])) {
      const oriented = orientTriangle(triangle, 1)
      const base = floorPositions.length / 3
      floorPositions.push(
        oriented.a.x, oriented.a.y, pocket.floorZ,
        oriented.b.x, oriented.b.y, pocket.floorZ,
        oriented.c.x, oriented.c.y, pocket.floorZ,
      )
      floorIndices.push(base, base + 1, base + 2)
    }
  }
  addGroup('floor', floorPositions, floorIndices)

  // 侧壁：外轮廓/通孔/型腔环统一为「边右侧朝外」。
  const wallPositions = []
  const wallIndices = []
  function addWall(ring, top, bottom) {
    const count = ring.length
    if (count < 3) return
    const base = wallPositions.length / 3
    for (const point of ring) wallPositions.push(point.x, point.y, top, point.x, point.y, bottom)
    for (let index = 0; index < count; index += 1) {
      const next = (index + 1) % count
      const a = base + index * 2
      const b = base + next * 2
      const d = a + 1
      const c = b + 1
      wallIndices.push(a, d, c, a, c, b)
    }
  }
  for (const outer of outerRings) addWall(outer, topZ, bottomZ)
  for (const ring of throughRings) addWall(ring, topZ, bottomZ)
  for (const pocket of pocketRings) addWall(pocket.ring, topZ, pocket.floorZ)
  addGroup('wall', wallPositions, wallIndices)

  // 底面：外轮廓减通孔，型腔下方仍是实体。
  const bottomPositions = []
  const bottomIndices = []
  for (const outer of outerRings) {
    const holes = throughRings.filter((ring) => {
      const centroid = ringCentroid(ring)
      return pointInRing(centroid.x, centroid.y, outer)
    })
    for (const triangle of triangulateRings(outer, holes)) {
      const oriented = orientTriangle(triangle, -1)
      const base = bottomPositions.length / 3
      bottomPositions.push(
        oriented.a.x, oriented.a.y, bottomZ,
        oriented.b.x, oriented.b.y, bottomZ,
        oriented.c.x, oriented.c.y, bottomZ,
      )
      bottomIndices.push(base, base + 1, base + 2)
    }
  }
  addGroup('bottom', bottomPositions, bottomIndices)

  // 残料实体：结果高于目标（图纸/型腔底/孔底）的未切净区域，做成闭合补片。
  // 这类残料常常正好落在孔的边缘或型腔角落，名义实体里是空的，必须单独补几何。
  const residualPositions = []
  const residualIndices = []
  const residualTopIndex = new Map()
  const residualBottomIndex = new Map()
  function resultHeight(ix, iy) {
    const value = grid.values[ix + iy * grid.cols]
    return Number.isFinite(value) ? clamp(value, bottomZ, 0) : NaN
  }
  function targetHeight(ix, iy) {
    if (!diff) return NaN
    const value = grid.values[ix + iy * grid.cols]
    const delta = diff[ix + iy * grid.cols]
    if (!Number.isFinite(value) || !Number.isFinite(delta)) return NaN
    return clamp(value - delta, bottomZ, topZ)
  }
  function residualTop(ix, iy) {
    const key = ix + ':' + iy
    const existing = residualTopIndex.get(key)
    if (existing !== undefined) return existing
    const index = residualPositions.length / 3
    residualPositions.push(grid.x0 + ix * cellX, grid.y0 + iy * cellY, resultHeight(ix, iy))
    residualTopIndex.set(key, index)
    return index
  }
  function residualBottom(ix, iy) {
    const key = ix + ':' + iy
    const existing = residualBottomIndex.get(key)
    if (existing !== undefined) return existing
    const index = residualPositions.length / 3
    residualPositions.push(grid.x0 + ix * cellX, grid.y0 + iy * cellY, targetHeight(ix, iy))
    residualBottomIndex.set(key, index)
    return index
  }
  const residualCells = new Set()
  if (diff && regionMask) {
    for (let iy = 0; iy + 1 < grid.rows; iy += 1) {
      for (let ix = 0; ix + 1 < grid.cols; ix += 1) {
        const cell = ix + iy * grid.cols
        if (!regionMask[cell]) continue
        // 目标边界 2 格量化带是格心采样造成的假残料，按报告判定口径不进入成型面。
        if (diffBoundary && diffBoundary[cell]) continue
        const delta = diff[cell]
        if (!Number.isFinite(delta) || delta <= RESIDUAL_MIN) continue
        let valid = true
        for (const [cx, cy] of [[ix, iy], [ix + 1, iy], [ix + 1, iy + 1], [ix, iy + 1]]) {
          if (!Number.isFinite(resultHeight(cx, cy)) || !Number.isFinite(targetHeight(cx, cy))) { valid = false; break }
        }
        if (valid) residualCells.add(ix + ':' + iy)
      }
    }
  }
  for (const key of residualCells) {
    const [ix, iy] = key.split(':').map(Number)
    const topA = residualTop(ix, iy)
    const topB = residualTop(ix + 1, iy)
    const topC = residualTop(ix + 1, iy + 1)
    const topD = residualTop(ix, iy + 1)
    residualIndices.push(topA, topB, topC, topA, topC, topD)
    const bottomA = residualBottom(ix, iy)
    const bottomB = residualBottom(ix + 1, iy)
    const bottomC = residualBottom(ix + 1, iy + 1)
    const bottomD = residualBottom(ix, iy + 1)
    residualIndices.push(bottomA, bottomC, bottomB, bottomA, bottomD, bottomC)
    const sides = [
      { neighbor: [ix - 1, iy], a: topD, b: topA, ad: bottomD, bd: bottomA },
      { neighbor: [ix, iy - 1], a: topA, b: topB, ad: bottomA, bd: bottomB },
      { neighbor: [ix + 1, iy], a: topB, b: topC, ad: bottomB, bd: bottomC },
      { neighbor: [ix, iy + 1], a: topC, b: topD, ad: bottomC, bd: bottomD },
    ]
    for (const side of sides) {
      if (residualCells.has(side.neighbor[0] + ':' + side.neighbor[1])) continue
      residualIndices.push(side.a, side.ad, side.bd, side.a, side.bd, side.b)
    }
  }
  addGroup('residual', residualPositions, residualIndices)

  // 特征边：顶/底/型腔口环 + 真正硬角的竖边。
  const edgePositions = []
  function addEdge(x0, y0, z0, x1, y1, z1) {
    if (Math.hypot(x1 - x0, y1 - y0, z1 - z0) < 1e-5) return
    edgePositions.push(x0, y0, z0, x1, y1, z1)
  }
  function addRingEdges(ring, z) {
    for (let index = 0; index < ring.length; index += 1) {
      const a = ring[index]
      const b = ring[(index + 1) % ring.length]
      addEdge(a.x, a.y, z, b.x, b.y, z)
    }
  }
  function addRingCorners(ring, top, bottom) {
    const turns = ringTurns(ring)
    for (let index = 0; index < ring.length; index += 1) {
      if (turns[index] < CORNER_DEGREES) continue
      const point = ring[index]
      addEdge(point.x, point.y, top, point.x, point.y, bottom)
    }
  }
  for (const outer of outerRings) {
    addRingEdges(outer, topZ)
    addRingEdges(outer, bottomZ)
    addRingCorners(outer, topZ, bottomZ)
  }
  for (const ring of throughRings) {
    addRingEdges(ring, topZ)
    addRingEdges(ring, bottomZ)
    addRingCorners(ring, topZ, bottomZ)
  }
  for (const pocket of pocketRings) {
    addRingEdges(pocket.ring, topZ)
    addRingEdges(pocket.ring, pocket.floorZ)
    addRingCorners(pocket.ring, topZ, pocket.floorZ)
  }

  const bounds = ringBounds(outerRings)
  return {
    kind: 'solid',
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
    groups,
    edges: new Float32Array(edgePositions),
    bbox: {
      minX: bounds ? bounds.minX : -stock.x / 2,
      maxX: bounds ? bounds.maxX : stock.x / 2,
      minY: bounds ? bounds.minY : -stock.y / 2,
      maxY: bounds ? bounds.maxY : stock.y / 2,
      minZ: bottomZ,
      maxZ: Math.max(topZ, 0),
    },
    stats: {
      vertices: positions.length / 3,
      triangles: indices.length / 3,
      edges: edgePositions.length / 6,
      groups: groups.map((group) => ({ name: group.name, triangles: group.count })),
    },
  }
}
