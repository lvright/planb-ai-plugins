/**
 * 折合状态三角网格导出：OBJ 与二进制无关的 ASCII STL。
 *
 * mesh 来自 box.mesh，坐标单位为 mm；OBJ 带顶点法线近似分组，STL 每个
 * 三角面写 facet normal，便于通用查看器/切片器直接打开。
 */

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function format(value) {
  return String(Math.round(number(value) * 1e4) / 1e4)
}

function faceNormal(vertices, face) {
  const a = vertices[face[0]] || [0, 0, 0]
  const b = vertices[face[1]] || [0, 0, 0]
  const c = vertices[face[2]] || [0, 0, 0]
  const ux = b[0] - a[0]
  const uy = b[1] - a[1]
  const uz = b[2] - a[2]
  const vx = c[0] - a[0]
  const vy = c[1] - a[1]
  const vz = c[2] - a[2]
  let nx = uy * vz - uz * vy
  let ny = uz * vx - ux * vz
  let nz = ux * vy - uy * vx
  const length = Math.hypot(nx, ny, nz)
  if (length < 1e-9) return [0, 0, 1]
  nx /= length
  ny /= length
  nz /= length
  return [nx, ny, nz]
}

/** OBJ：保留顶点/面索引，写注释说明单位与生成边界。 */
export function meshToObj(mesh, name) {
  const vertices = Array.isArray(mesh && mesh.vertices) ? mesh.vertices : []
  const faces = Array.isArray(mesh && mesh.faces) ? mesh.faces : []
  const lines = [
    '# planb-pack-print 盒型 3D 模型',
    '# 单位：mm；折合状态；三角网格，不是 STEP/B-Rep',
    '# ' + String(name || 'box'),
    'o ' + String(name || 'box').replace(/\s+/g, '_'),
  ]
  for (const vertex of vertices) {
    lines.push('v ' + format(vertex[0]) + ' ' + format(vertex[1]) + ' ' + format(vertex[2]))
  }
  for (const face of faces) {
    lines.push('f ' + (Number(face[0]) + 1) + ' ' + (Number(face[1]) + 1) + ' ' + (Number(face[2]) + 1))
  }
  return lines.join('\n') + '\n'
}

/** ASCII STL：每个面写法线，便于查看器做明暗与切片。 */
export function meshToStl(mesh, name) {
  const vertices = Array.isArray(mesh && mesh.vertices) ? mesh.vertices : []
  const faces = Array.isArray(mesh && mesh.faces) ? mesh.faces : []
  const safeName = String(name || 'box').replace(/[^\w.-]+/g, '_')
  const lines = ['solid ' + safeName]
  for (const face of faces) {
    const a = vertices[face[0]] || [0, 0, 0]
    const b = vertices[face[1]] || [0, 0, 0]
    const c = vertices[face[2]] || [0, 0, 0]
    const normal = faceNormal(vertices, face)
    lines.push('  facet normal ' + format(normal[0]) + ' ' + format(normal[1]) + ' ' + format(normal[2]))
    lines.push('    outer loop')
    for (const point of [a, b, c]) lines.push('      vertex ' + format(point[0]) + ' ' + format(point[1]) + ' ' + format(point[2]))
    lines.push('    endloop')
    lines.push('  endfacet')
  }
  lines.push('endsolid ' + safeName)
  return lines.join('\n') + '\n'
}

export default { meshToObj, meshToStl }
