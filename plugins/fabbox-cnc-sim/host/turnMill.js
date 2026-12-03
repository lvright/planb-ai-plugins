/**
 * 车铣复合：在旋成实体 mesh 上做动力刀座加工，破坏轴对称。
 *
 * 不改 (r,z) 轮廓主路径。车削通道生成回转体 mesh 后，把顶点 (z,θ) 落入
 * 特征作用域的点压到目标几何。特征通过 generate 工具入参 liveTooling
 * 显式给出（图纸 2D 视图不携带这些非轴对称尺寸，自动识别不可靠）。
 *
 * 支持特征：
 *   flat    在 [z0,z1] 区间把 y > planeOffset 的点压到 y = planeOffset（铣扁方）
 *   keyway  在 [z0,z1] 区间、角度 θCenter ± width/2/radius 内，沿径向内凹 depth（铣键槽）
 */

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 顶点 (z, x, y) 压到 y <= planeOffset：扁方。 */
export function applyFlat(mesh, options = {}) {
  const z0 = Math.min(finite(options.z0, 0), finite(options.z1, 0))
  const z1 = Math.max(finite(options.z0, 0), finite(options.z1, 0))
  const planeOffset = finite(options.planeOffset, 0)
  const positions = mesh.positions
  let touched = 0
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i]
    if (z < z0 || z > z1) continue
    const y = positions[i + 2]
    if (y > planeOffset) {
      positions[i + 2] = planeOffset
      touched += 1
    }
  }
  if (touched > 0) recomputeNormals(mesh)
  return { touched, kind: 'flat', z0, z1, planeOffset }
}

/** 顶点 (z,θ) 落入槽宽内 → 沿径向内凹 depth：键槽。 */
export function applyKeyway(mesh, options = {}) {
  const z0 = Math.min(finite(options.z0, 0), finite(options.z1, 0))
  const z1 = Math.max(finite(options.z0, 0), finite(options.z1, 0))
  const thetaCenter = finite(options.theta, 0)
  const width = Math.max(0.1, finite(options.width, 2))
  const depth = Math.max(0.05, finite(options.depth, 1))
  const positions = mesh.positions
  let touched = 0
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i]
    if (z < z0 || z > z1) continue
    const x = positions[i + 1]
    const y = positions[i + 2]
    const radius = Math.hypot(x, y)
    if (radius < 1e-4) continue
    // 角度差，规范到 [-π, π]
    let dTheta = Math.atan2(y, x) - thetaCenter
    while (dTheta > Math.PI) dTheta -= Math.PI * 2
    while (dTheta < -Math.PI) dTheta += Math.PI * 2
    const halfAngle = width / 2 / radius
    if (Math.abs(dTheta) > halfAngle) continue
    const nextRadius = Math.max(0, radius - depth)
    const scale = nextRadius / radius
    positions[i + 1] = x * scale
    positions[i + 2] = y * scale
    touched += 1
  }
  if (touched > 0) recomputeNormals(mesh)
  return { touched, kind: 'keyway', z0, z1, thetaCenter, width, depth }
}

/** 顶点位移后逐面累加重算法线。 */
export function recomputeNormals(mesh) {
  const positions = mesh.positions
  const normals = mesh.normals
  const indices = mesh.indices
  normals.fill(0)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3
    const b = indices[i + 1] * 3
    const c = indices[i + 2] * 3
    const abx = positions[b] - positions[a]
    const aby = positions[b + 1] - positions[a + 1]
    const abz = positions[b + 2] - positions[a + 2]
    const acx = positions[c] - positions[a]
    const acy = positions[c + 1] - positions[a + 1]
    const acz = positions[c + 2] - positions[a + 2]
    const nx = aby * acz - abz * acy
    const ny = abz * acx - abx * acz
    const nz = abx * acy - aby * acx
    for (const vi of [indices[i], indices[i + 1], indices[i + 2]]) {
      normals[vi * 3] += nx
      normals[vi * 3 + 1] += ny
      normals[vi * 3 + 2] += nz
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2])
    if (length > 1e-9) {
      normals[i] /= length
      normals[i + 1] /= length
      normals[i + 2] /= length
    }
  }
}

/** 按规格清单依次应用特征。返回每个特征的作用摘要。 */
export function applyLiveTooling(mesh, specs) {
  if (!Array.isArray(specs) || !specs.length) return []
  const applied = []
  for (const spec of specs) {
    if (!spec || typeof spec !== 'object') continue
    const type = String(spec.type || '').toLowerCase()
    if (type === 'flat') {
      const result = applyFlat(mesh, spec)
      if (result.touched > 0) applied.push(result)
    } else if (type === 'keyway') {
      const result = applyKeyway(mesh, spec)
      if (result.touched > 0) applied.push(result)
    }
  }
  return applied
}
