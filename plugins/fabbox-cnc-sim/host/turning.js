/**
 * 车削仿真内核：回转体 (r,z) 轴对称轮廓 + 车刀扫掠 → 旋成实体网格。
 *
 * 与三轴 Z-map 不同，这里用「径向半径轮廓 r(z)」表达回转体：每个轴向位置 z
 * 只保留一个外圆半径。外圆/端面车削是对该轮廓做降半径/截断，结果绕 Z 轴
 * 扫掠成实体网格。适用台阶轴、退刀槽、外圆、端面；键槽等非轴对称
 * 特征不在本层表达，由报告如实标注。
 */

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 轴对称毛坯：半径 radius、长度 length，沿 Z 从 0 到 length。 */
export function createTurningStock(options = {}) {
  const radius = Math.max(0.1, finite(options.radius, 10))
  const length = Math.max(0.1, finite(options.length, 50))
  const cell = Math.max(0.02, finite(options.cell, Math.min(radius, length) / 200))
  const cols = Math.max(8, Math.min(4096, Math.round(length / cell) + 1))
  // profile[i] 为轴向第 i 格处的外圆半径；初值为毛坯半径
  const profile = new Float32Array(cols).fill(radius)
  return { radius, length, cell, cols, profile, material: String(options.material || '工件') }
}

function axialIndex(stock, z) {
  return Math.max(0, Math.min(stock.cols - 1, Math.round((finite(z, 0) / stock.length) * (stock.cols - 1))))
}

/** 外圆车削：把 [z0,z1] 区间的半径降到 targetRadius（仅在更小时生效）。 */
export function turnOuterDiameter(stock, z0, z1, targetRadius) {
  const a = axialIndex(stock, Math.min(z0, z1))
  const b = axialIndex(stock, Math.max(z0, z1))
  const target = Math.max(0, finite(targetRadius, stock.radius))
  let removed = 0
  for (let i = a; i <= b; i += 1) {
    if (stock.profile[i] > target) {
      removed += (stock.profile[i] - target)
      stock.profile[i] = target
    }
  }
  return { removed }
}

/** 端面车削：从某一端截断，把 [zFace, end] 段半径清零（表达切断/车端面）。 */
export function turnFacing(stock, zFace, fromStart = false) {
  const idx = axialIndex(stock, zFace)
  let removed = 0
  if (fromStart) {
    for (let i = 0; i <= idx; i += 1) { removed += stock.profile[i]; stock.profile[i] = 0 }
  } else {
    for (let i = idx; i < stock.cols; i += 1) { removed += stock.profile[i]; stock.profile[i] = 0 }
  }
  return { removed }
}

/** 切槽：在 [z0,z1] 区间降到 grooveRadius（退刀槽/窄槽）。 */
export function turnGroove(stock, z0, z1, grooveRadius) {
  return turnOuterDiameter(stock, z0, z1, grooveRadius)
}

/** 轮廓统计：最大半径、有效长度、去除体积（圆台积分近似）。 */
export function turningStats(stock) {
  let maxRadius = 0
  let minZ = Infinity
  let maxZ = -Infinity
  let removed = 0
  const dz = stock.length / Math.max(1, stock.cols - 1)
  for (let i = 0; i < stock.cols; i += 1) {
    const r = stock.profile[i]
    if (r > 1e-4) {
      const z = (i / Math.max(1, stock.cols - 1)) * stock.length
      if (z < minZ) minZ = z
      if (z > maxZ) maxZ = z
      if (r > maxRadius) maxRadius = r
    }
    removed += Math.PI * (stock.radius * stock.radius - r * r) * dz
  }
  return {
    maxRadius,
    stockRadius: stock.radius,
    length: stock.length,
    minZ: Number.isFinite(minZ) ? minZ : 0,
    maxZ: Number.isFinite(maxZ) ? maxZ : 0,
    removedVolume: Math.max(0, removed),
    stockVolume: Math.PI * stock.radius * stock.radius * stock.length,
  }
}

/**
 * (r,z) 轮廓 → 旋成实体网格（绕 Z 轴）。
 * 返回 { positions, normals, indices }，可直接喂 three.js BufferGeometry。
 * 半径<=1e-4 的段被跳过（切断区），形成开口。
 */
export function turningProfileToMesh(stock, options = {}) {
  const segments = Math.max(12, Math.min(128, Math.round(finite(options.segments, 48))))
  const stride = Math.max(1, Math.round(finite(options.stride, 1)))
  const axial = []
  for (let i = 0; i < stock.cols; i += stride) axial.push(i)
  if (axial[axial.length - 1] !== stock.cols - 1) axial.push(stock.cols - 1)

  const positions = []
  const normals = []
  const indices = []
  // 侧表面：每个有效轴向点生成一圈顶点
  const ringStart = []
  for (const i of axial) {
    const r = stock.profile[i]
    if (r <= 1e-4) { ringStart.push(-1); continue }
    const z = (i / Math.max(1, stock.cols - 1)) * stock.length
    ringStart.push(positions.length / 3)
    for (let s = 0; s <= segments; s += 1) {
      const theta = (s / segments) * Math.PI * 2
      const cx = Math.cos(theta)
      const sy = Math.sin(theta)
      positions.push(z, r * cx, r * sy)
      normals.push(0, cx, sy)
    }
  }
  const ringSize = segments + 1
  for (let k = 0; k + 1 < axial.length; k += 1) {
    const a0 = ringStart[k]
    const b0 = ringStart[k + 1]
    if (a0 < 0 || b0 < 0) continue
    for (let s = 0; s < segments; s += 1) {
      const a = a0 + s
      const b = a0 + s + 1
      const c = b0 + s + 1
      const d = b0 + s
      indices.push(a, b, d, b, c, d)
    }
  }
  // 端面封口（左/右第一个有效环 → 圆心扇形）
  const capRing = (ringIndex, zPos, flip) => {
    if (ringIndex < 0) return
    const center = positions.length / 3
    positions.push(zPos, 0, 0)
    normals.push(flip ? 1 : -1, 0, 0)
    for (let s = 0; s < segments; s += 1) {
      const a = ringIndex + s
      const b = ringIndex + s + 1
      if (flip) indices.push(center, b, a)
      else indices.push(center, a, b)
    }
  }
  let firstValid = -1
  let lastValid = -1
  for (let k = 0; k < axial.length; k += 1) {
    if (ringStart[k] >= 0) { if (firstValid < 0) firstValid = k; lastValid = k }
  }
  if (firstValid >= 0) {
    const z0 = (axial[firstValid] / Math.max(1, stock.cols - 1)) * stock.length
    const z1 = (axial[lastValid] / Math.max(1, stock.cols - 1)) * stock.length
    capRing(ringStart[firstValid], z0, false)
    capRing(ringStart[lastValid], z1, true)
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: stock.cols * segments > 65535 ? new Uint32Array(indices) : new Uint16Array(indices),
    segments,
  }
}

/** 从图纸外轮廓推断车削毛坯：细长闭合环 → 直径×长度。 */
export function turningStockFromOutline(outline, options = {}) {
  if (!outline || !Array.isArray(outline.points) || outline.points.length < 2) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of outline.points) {
    const x = finite(p.x, NaN)
    const y = finite(p.y, NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  if (!Number.isFinite(minX)) return null
  const width = maxX - minX
  const height = maxY - minY
  if (width <= 0 || height <= 0) return null
  // 回转体横放：长边为轴向长度，短边为直径
  const length = Math.max(width, height)
  const diameter = Math.min(width, height)
  return createTurningStock({
    radius: diameter / 2,
    length,
    material: options.material,
    cell: options.cell,
  })
}
