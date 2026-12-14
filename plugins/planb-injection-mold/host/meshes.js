/**
 * 预览网格（纯 JavaScript 降级路径）。
 *
 * Python 3D 装配不可用时，仍要能在预览里看到模架、镶件、产品、顶针与水路：
 * 这里只用盒体/圆柱和产品网格拼装，坐标取设计数据里的真实毫米值，缺字段时按
 * 产品包围盒给合理近似，并把降级原因写进 warnings。
 */
import fs from 'node:fs'

const PART_COLORS = {
  plate: '#7f8c9b',
  insert: '#5a7d8c',
  product: '#d9a441',
  pin: '#b9c2cc',
  screw: '#8f9aa6',
  cooling: '#3f9ed8',
  slider: '#b06a3b',
  sprue: '#a9b4bf',
}
const MESH_SCHEMA = 'planb-mold/mesh/v1'
const MAX_PARTS = 48
const MAX_PRODUCT_TRIANGLES = 40000
const PLATE_NAMES = {
  topClamp: '面板',
  cavityPlate: 'A 板（型腔板）',
  corePlate: 'B 板（型芯板）',
  supportPlate: '支承板',
  spacer: '方铁',
  ejectorRetainer: '顶针固定板',
  ejectorPlate: '顶针板',
  bottomClamp: '底板',
}
const PLATE_ORDER = ['bottomClamp', 'ejectorPlate', 'ejectorRetainer', 'spacer', 'supportPlate', 'corePlate', 'cavityPlate', 'topClamp']
const PLATE_DEFAULT_THICKNESS = {
  topClamp: 25,
  cavityPlate: 50,
  corePlate: 50,
  supportPlate: 60,
  spacer: 70,
  ejectorRetainer: 20,
  ejectorPlate: 25,
  bottomClamp: 25,
}

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function roundNumber(value, digits = 3) {
  return Math.round(finiteNumber(value) * 10 ** digits) / 10 ** digits
}

function clampNumber(value, low, high, fallback = low) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function vector(x, y, z) {
  return [roundNumber(x, 3), roundNumber(y, 3), roundNumber(z, 3)]
}

function boxMesh({ cx = 0, cy = 0, cz = 0, sx = 10, sy = 10, sz = 10 }) {
  const halfX = Math.max(0.1, sx) / 2
  const halfY = Math.max(0.1, sy) / 2
  const halfZ = Math.max(0.1, sz) / 2
  const x0 = cx - halfX
  const x1 = cx + halfX
  const y0 = cy - halfY
  const y1 = cy + halfY
  const z0 = cz - halfZ
  const z1 = cz + halfZ
  const vertices = [
    vector(x0, y0, z0), vector(x1, y0, z0), vector(x1, y1, z0), vector(x0, y1, z0),
    vector(x0, y0, z1), vector(x1, y0, z1), vector(x1, y1, z1), vector(x0, y1, z1),
  ]
  const indices = [
    0, 1, 2, 0, 2, 3,
    4, 6, 5, 4, 7, 6,
    0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 4, 3, 4, 0,
  ]
  return { vertices, indices }
}

function cylinderMesh({ cx = 0, cy = 0, z0 = 0, radius = 2, height = 10, segments = 16 }) {
  const safeRadius = Math.max(0.05, radius)
  const safeHeight = Math.max(0.05, height)
  const count = Math.max(6, Math.min(48, Math.round(segments)))
  const vertices = []
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * safeRadius, cy + Math.sin(angle) * safeRadius, z0))
  }
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * safeRadius, cy + Math.sin(angle) * safeRadius, z0 + safeHeight))
  }
  const bottomCenter = vertices.length
  vertices.push(vector(cx, cy, z0))
  const topCenter = vertices.length
  vertices.push(vector(cx, cy, z0 + safeHeight))
  const indices = []
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count
    indices.push(index, next, count + next, index, count + next, count + index)
    indices.push(bottomCenter, next, index)
    indices.push(topCenter, count + index, count + next)
  }
  return { vertices, indices }
}

function coneMesh({ cx = 0, cy = 0, z0 = 0, bottomRadius = 4, topRadius = 2, height = 20, segments = 20 }) {
  const safeHeight = Math.max(0.05, height)
  const count = Math.max(8, Math.min(48, Math.round(segments)))
  const bottom = Math.max(0.05, bottomRadius)
  const top = Math.max(0.05, topRadius)
  const vertices = []
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * bottom, cy + Math.sin(angle) * bottom, z0))
  }
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2
    vertices.push(vector(cx + Math.cos(angle) * top, cy + Math.sin(angle) * top, z0 + safeHeight))
  }
  const bottomCenter = vertices.length
  vertices.push(vector(cx, cy, z0))
  const topCenter = vertices.length
  vertices.push(vector(cx, cy, z0 + safeHeight))
  const indices = []
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count
    indices.push(index, next, count + next, index, count + next, count + index)
    indices.push(bottomCenter, next, index)
    indices.push(topCenter, count + index, count + next)
  }
  return { vertices, indices }
}

function boundsOfMesh(mesh) {
  const vertices = mesh && Array.isArray(mesh.vertices) ? mesh.vertices : []
  let minX = Infinity
  let minY = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxZ = -Infinity
  for (const vertex of vertices) {
    if (!Array.isArray(vertex) || vertex.length < 3) continue
    const x = finiteNumber(vertex[0])
    const y = finiteNumber(vertex[1])
    const z = finiteNumber(vertex[2])
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (z < minZ) minZ = z
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
    if (z > maxZ) maxZ = z
  }
  if (!Number.isFinite(minX)) return null
  return {
    minX, minY, minZ, maxX, maxY, maxZ,
    sizeX: maxX - minX,
    sizeY: maxY - minY,
    sizeZ: maxZ - minZ,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    centerZ: (minZ + maxZ) / 2,
  }
}

function translateMesh(mesh, dx, dy, dz) {
  return {
    vertices: mesh.vertices.map((vertex) => vector(vertex[0] + dx, vertex[1] + dy, vertex[2] + dz)),
    indices: mesh.indices.slice(),
  }
}

function rotateMeshY(mesh, degrees) {
  const angle = (finiteNumber(degrees) * Math.PI) / 180
  if (!angle) return mesh
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return {
    vertices: mesh.vertices.map((vertex) => vector(vertex[0] * cos + vertex[2] * sin, vertex[1], -vertex[0] * sin + vertex[2] * cos)),
    indices: mesh.indices.slice(),
  }
}

function rotateMeshZ(mesh, degrees) {
  const angle = (finiteNumber(degrees) * Math.PI) / 180
  if (!angle) return mesh
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return {
    vertices: mesh.vertices.map((vertex) => vector(vertex[0] * cos - vertex[1] * sin, vertex[0] * sin + vertex[1] * cos, vertex[2])),
    indices: mesh.indices.slice(),
  }
}

function decimateMesh(vertices, indices, maxTriangles) {
  const triangleCount = Math.floor(indices.length / 3)
  if (triangleCount <= maxTriangles) return { vertices, indices }
  const step = Math.ceil(triangleCount / maxTriangles)
  const resultVertices = []
  const resultIndices = []
  for (let triangle = 0; triangle < triangleCount; triangle += step) {
    for (let corner = 0; corner < 3; corner += 1) {
      const source = indices[triangle * 3 + corner]
      const vertex = vertices[source]
      if (!vertex) continue
      resultIndices.push(resultVertices.length)
      resultVertices.push(vertex)
    }
  }
  return { vertices: resultVertices, indices: resultIndices }
}

function readProductMesh(meshPath, warnings) {
  if (!meshPath || typeof meshPath !== 'string') return null
  try {
    if (!fs.existsSync(meshPath)) {
      warnings.push('产品网格文件不存在，预览用产品包围盒代替')
      return null
    }
    const payload = JSON.parse(fs.readFileSync(meshPath, 'utf8'))
    if (!payload || payload.schema !== MESH_SCHEMA || !Array.isArray(payload.vertices) || !Array.isArray(payload.indices)) {
      warnings.push('产品网格 schema 不符，预览用产品包围盒代替')
      return null
    }
    const vertices = []
    for (let index = 0; index + 2 < payload.vertices.length; index += 3) {
      vertices.push(vector(payload.vertices[index], payload.vertices[index + 1], payload.vertices[index + 2]))
    }
    const indices = payload.indices.map((item) => Math.round(finiteNumber(item))).filter((item) => item >= 0 && item < vertices.length)
    if (vertices.length < 3 || indices.length < 3) {
      warnings.push('产品网格为空，预览用产品包围盒代替')
      return null
    }
    return decimateMesh(vertices, indices, MAX_PRODUCT_TRIANGLES)
  } catch (error) {
    warnings.push('产品网格读取失败：' + (error instanceof Error ? error.message : String(error)))
    return null
  }
}

function signedArea(points) {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    area += current[0] * next[1] - next[0] * current[1]
  }
  return area / 2
}

function pointInTriangle(point, a, b, c) {
  const sign = (first, second, third) => (first[0] - third[0]) * (second[1] - third[1]) - (second[0] - third[0]) * (first[1] - third[1])
  const d1 = sign(point, a, b)
  const d2 = sign(point, b, c)
  const d3 = sign(point, c, a)
  const hasNegative = d1 < -1e-9 || d2 < -1e-9 || d3 < -1e-9
  const hasPositive = d1 > 1e-9 || d2 > 1e-9 || d3 > 1e-9
  return !(hasNegative && hasPositive)
}

function triangulatePolygon(rawPoints) {
  const points = []
  for (const point of rawPoints || []) {
    if (!Array.isArray(point) || point.length < 2) continue
    const x = finiteNumber(point[0])
    const y = finiteNumber(point[1])
    const previous = points[points.length - 1]
    if (previous && Math.hypot(previous[0] - x, previous[1] - y) < 1e-6) continue
    points.push([x, y])
  }
  if (points.length > 3) {
    const first = points[0]
    const last = points[points.length - 1]
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6) points.pop()
  }
  if (points.length < 3) return []
  if (signedArea(points) < 0) points.reverse()
  const remaining = points.map((point, index) => index)
  const triangles = []
  let guard = 0
  while (remaining.length > 3 && guard < points.length * points.length) {
    guard += 1
    let clipped = false
    for (let index = 0; index < remaining.length; index += 1) {
      const previous = remaining[(index - 1 + remaining.length) % remaining.length]
      const current = remaining[index]
      const next = remaining[(index + 1) % remaining.length]
      const a = points[previous]
      const b = points[current]
      const c = points[next]
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (cross <= 1e-9) continue
      let blocked = false
      for (const otherIndex of remaining) {
        if (otherIndex === previous || otherIndex === current || otherIndex === next) continue
        if (pointInTriangle(points[otherIndex], a, b, c)) {
          blocked = true
          break
        }
      }
      if (blocked) continue
      triangles.push([previous, current, next])
      remaining.splice(index, 1)
      clipped = true
      break
    }
    if (!clipped) break
  }
  if (remaining.length === 3) triangles.push([remaining[0], remaining[1], remaining[2]])
  if (triangles.length * 3 < (points.length - 2) * 3) {
    const fan = []
    for (let index = 1; index + 1 < points.length; index += 1) fan.push([0, index, index + 1])
    return { points, triangles: fan }
  }
  return { points, triangles }
}

function extrudePolygon(outline, thickness) {
  const polygon = triangulatePolygon(outline)
  if (!polygon.points || polygon.triangles.length === 0) return null
  const points = polygon.points
  const half = Math.max(0.05, thickness) / 2
  const vertices = []
  for (const point of points) vertices.push(vector(point[0], point[1], -half))
  for (const point of points) vertices.push(vector(point[0], point[1], half))
  const count = points.length
  const indices = []
  for (const triangle of polygon.triangles) {
    indices.push(triangle[0], triangle[2], triangle[1])
    indices.push(count + triangle[0], count + triangle[1], count + triangle[2])
  }
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count
    indices.push(index, next, count + next, index, count + next, count + index)
  }
  return { vertices, indices }
}

function buildProductMesh(analysis, design, warnings) {
  const product = (analysis && analysis.product) || {}
  const bbox = product.bboxMm || {}
  const sizeX = Math.max(1, finiteNumber(bbox.x, 60))
  const sizeY = Math.max(1, finiteNumber(bbox.y, 40))
  const sizeZ = Math.max(0.5, finiteNumber(bbox.z, 2.5))
  let mesh = readProductMesh(analysis && analysis.productMeshPath, warnings)
  let source = 'analysis-mesh'
  if (!mesh && analysis && analysis.drawing && Array.isArray(analysis.drawing.outline) && analysis.drawing.outline.length >= 3) {
    const outline = analysis.drawing.outline
    const bounds = boundsOfMesh({ vertices: outline.map((point) => vector(point[0], point[1], 0)), indices: [] })
    const centerX = bounds ? bounds.centerX : 0
    const centerY = bounds ? bounds.centerY : 0
    const thickness = finiteNumber(analysis.drawing.thicknessMm, finiteNumber(product.thicknessHintMm, sizeZ))
    const extruded = extrudePolygon(outline.map((point) => [point[0] - centerX, point[1] - centerY]), thickness)
    if (extruded) {
      mesh = extruded
      source = 'drawing-outline'
      if (Array.isArray(analysis.drawing.holes) && analysis.drawing.holes.length) {
        warnings.push('纯 JavaScript 预览按实心板近似，2D 图纸的 ' + analysis.drawing.holes.length + ' 个圆孔未在预览网格中挖出')
      }
    }
  }
  if (!mesh) {
    mesh = boxMesh({ sx: sizeX, sy: sizeY, sz: sizeZ })
    source = 'bbox-box'
    warnings.push('没有产品网格与图纸轮廓，预览用产品包围盒盒体代替')
  }
  const bounds = boundsOfMesh(mesh)
  if (bounds) {
    mesh = translateMesh(mesh, -bounds.centerX, -bounds.centerY, -bounds.centerZ)
  }
  return { mesh, source }
}

function plateThickness(plates, plateStack, id) {
  const fromList = Array.isArray(plates) ? plates.find((item) => item && item.id === id) : null
  if (fromList && finiteNumber(fromList.thicknessMm, 0) > 0) return finiteNumber(fromList.thicknessMm)
  if (plateStack && finiteNumber(plateStack[id + 'Mm'], 0) > 0) return finiteNumber(plateStack[id + 'Mm'])
  const suffix = id.replace(/Plate$/, '').replace(/Clamp$/, '').replace(/Retainer$/, '')
  const key = id + 'Mm'
  if (plateStack && finiteNumber(plateStack[key], 0) > 0) return finiteNumber(plateStack[key])
  if (suffix && plateStack && finiteNumber(plateStack[id + 'Mm'], 0) > 0) return finiteNumber(plateStack[id + 'Mm'])
  return PLATE_DEFAULT_THICKNESS[id] || 25
}

function buildPlateParts(design, productSize, warnings) {
  const moldBase = (design && design.moldBase) || {}
  const platesMeta = Array.isArray(moldBase.plates) ? moldBase.plates : []
  const plateStack = moldBase.plateStack || {}
  const width = Math.max(80, finiteNumber(moldBase.wMm, productSize.x + 120))
  const length = Math.max(80, finiteNumber(moldBase.lMm, productSize.y + 120))
  const parts = []
  let cursor = 0
  const stack = []
  for (const id of PLATE_ORDER) {
    const thickness = plateThickness(platesMeta, plateStack, id)
    stack.push({ id, thickness, z0: cursor, z1: cursor + thickness, center: cursor + thickness / 2 })
    cursor += thickness
  }
  const corePlate = stack.find((item) => item.id === 'corePlate')
  const cavityPlate = stack.find((item) => item.id === 'cavityPlate')
  const partingZ = corePlate ? corePlate.z1 : cursor / 2
  for (const plate of stack) {
    const mesh = boxMesh({ cx: 0, cy: 0, cz: plate.center, sx: width, sy: length, sz: plate.thickness })
    parts.push({
      id: 'plate-' + plate.id,
      name: PLATE_NAMES[plate.id] || plate.id,
      category: 'plate',
      color: PART_COLORS.plate,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: roundNumber((plate.center - partingZ) * 0.45, 2) },
      mesh,
    })
  }
  const cavityCenterZ = cavityPlate ? cavityPlate.center : partingZ + 25
  const coreCenterZ = corePlate ? corePlate.center : partingZ - 25
  return { parts, width, length, cursor, partingZ, cavityCenterZ, coreCenterZ }
}

function buildInsertParts(design, layout, warnings) {
  const parts = []
  const inserts = Array.isArray(design && design.inserts) ? design.inserts : []
  const seen = new Set()
  for (const insert of inserts) {
    const size = (insert && insert.size) || {}
    const sx = Math.max(5, finiteNumber(size.xMm, layout.width * 0.52))
    const sy = Math.max(5, finiteNumber(size.yMm, layout.length * 0.52))
    const sz = Math.max(5, finiteNumber(size.zMm, 40))
    const id = String((insert && insert.id) || ('insert-' + (seen.size + 1)))
    if (seen.has(id)) continue
    seen.add(id)
    const kind = insert && insert.kind === 'slider' ? 'slider' : 'insert'
    let cx = 0
    let cy = 0
    let cz = layout.partingZ + Math.min(sz, 60) / 2
    let explode = { xMm: 0, yMm: 0, zMm: 0 }
    if (kind === 'slider') {
      const direction = String(insert.direction || '+X')
      const stroke = Math.max(10, finiteNumber(insert.strokeMm, 20))
      if (direction.includes('X')) cx = (direction.startsWith('-') ? -1 : 1) * (layout.width / 2)
      else cy = (direction.includes('-') ? -1 : 1) * (layout.length / 2)
      cz = layout.partingZ
      explode = { xMm: cx * 0.4, yMm: cy * 0.4, zMm: 0 }
    } else if (id === 'core' || id.includes('core')) {
      cz = layout.partingZ - Math.min(sz, 60) / 2
    }
    parts.push({
      id: 'insert-' + id,
      name: (insert && insert.name) || (kind === 'slider' ? '滑块' : (id === 'cavity' ? '型腔镶件' : '型芯镶件')),
      category: kind === 'slider' ? 'slider' : 'insert',
      color: kind === 'slider' ? PART_COLORS.slider : PART_COLORS.insert,
      visible: true,
      opacity: 1,
      explode,
      mesh: boxMesh({ cx, cy, cz, sx, sy, sz }),
    })
  }
  return parts
}

function buildProductParts(design, productMesh, warnings) {
  const parts = []
  const cavity = (design && design.cavity) || {}
  const instances = Array.isArray(cavity.instances) && cavity.instances.length ? cavity.instances : [{ label: '1', cxMm: 0, cyMm: 0, rotationDeg: 0 }]
  if (!Array.isArray(cavity.instances) || !cavity.instances.length) {
    warnings.push('设计方案缺少型腔排位，预览按单腔居中显示')
  }
  for (const instance of instances.slice(0, 8)) {
    const cx = finiteNumber(instance && instance.cxMm, 0)
    const cy = finiteNumber(instance && instance.cyMm, 0)
    const rotation = finiteNumber(instance && instance.rotationDeg, 0)
    const placed = translateMesh(rotateMeshZ(productMesh, rotation), cx, cy, 0)
    const label = String((instance && instance.label) || (instance && instance.index) || (parts.length + 1))
    parts.push({
      id: 'product-' + label,
      name: '产品 · 腔位 ' + label,
      category: 'product',
      color: PART_COLORS.product,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 0 },
      mesh: placed,
    })
  }
  return parts
}

function buildPinParts(design, layout, productSize, warnings) {
  const parts = []
  const ejection = (design && design.ejection) || {}
  const pins = Array.isArray(ejection.pins) ? ejection.pins : []
  const topZ = layout.partingZ - 2
  const bottomZ = layout.partingZ - Math.max(25, productSize.z + 20)
  const usable = pins.filter((pin) => pin && (finiteNumber(pin.xMm, 0) !== 0 || finiteNumber(pin.yMm, 0) !== 0))
  const source = usable.length ? usable : []
  if (!source.length) {
    const radiusX = Math.max(10, productSize.x / 3)
    const radiusY = Math.max(10, productSize.y / 3)
    for (const [index, [x, y]] of [[0, [-radiusX, -radiusY]], [1, [radiusX, -radiusY]], [2, [-radiusX, radiusY]], [3, [radiusX, radiusY]]]) {
      source.push({ id: 'P' + (index + 1), xMm: x, yMm: y, diaMm: 4, lengthMm: layout.partingZ })
    }
    warnings.push('设计方案缺少顶针布置，预览按 4 支示意顶针显示')
  }
  for (const pin of source.slice(0, 24)) {
    const diameter = Math.max(1.5, finiteNumber(pin.diaMm, 4))
    const length = Math.max(10, Math.min(finiteNumber(pin.lengthMm, layout.partingZ), layout.partingZ + 80))
    const cz = layout.partingZ - length / 2 - 2
    parts.push({
      id: 'pin-' + String(pin.id || parts.length + 1),
      name: '顶针 ' + String(pin.spec || ('Φ' + diameter)),
      category: 'pin',
      color: PART_COLORS.pin,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: -Math.max(10, topZ - bottomZ) * 0.4 },
      mesh: cylinderMesh({ cx: finiteNumber(pin.xMm, 0), cy: finiteNumber(pin.yMm, 0), z0: cz - length / 2, radius: diameter / 2, height: length }),
    })
  }
  return parts
}

function buildCoolingParts(design, layout, warnings) {
  const parts = []
  const cooling = (design && design.cooling) || {}
  const circuits = Array.isArray(cooling.circuits) ? cooling.circuits : []
  const diameter = Math.max(4, finiteNumber(cooling.diameterMm, 10))
  if (!circuits.length) {
    warnings.push('设计方案缺少冷却水路，预览按 2 条示意水路显示')
    const zCavity = layout.cavityCenterZ
    const zCore = layout.coreCenterZ
    for (const [index, z] of [[0, zCavity], [1, zCore]]) {
      const cy = index === 0 ? layout.length * 0.28 : -layout.length * 0.28
      const mesh = cylinderMesh({ cx: 0, cy, z0: z - diameter / 2, radius: diameter / 2, height: layout.width * 0.8, segments: 12 })
      const rotated = rotateMeshY(mesh, 90)
      parts.push({
        id: 'cooling-' + (index + 1),
        name: '冷却水路 ' + (index + 1),
        category: 'cooling',
        color: PART_COLORS.cooling,
        visible: true,
        opacity: 0.85,
        explode: { xMm: 0, yMm: 0, zMm: 0 },
        mesh: rotated,
      })
    }
    return parts
  }
  for (const circuit of circuits.slice(0, 6)) {
    const loops = Math.max(1, Math.min(4, Math.round(finiteNumber(circuit && circuit.loops, 1))))
    const side = circuit && circuit.side === 'core' ? 'core' : 'cavity'
    const baseZ = side === 'cavity' ? layout.cavityCenterZ : layout.coreCenterZ
    for (let index = 0; index < loops; index += 1) {
      const cy = -layout.length * 0.28 + (index - (loops - 1) / 2) * Math.max(20, layout.length * 0.16)
      const mesh = cylinderMesh({ cx: 0, cy, z0: baseZ - diameter / 2, radius: diameter / 2, height: layout.width * 0.78, segments: 12 })
      const rotated = rotateMeshY(mesh, 90)
      parts.push({
        id: 'cooling-' + String((circuit && circuit.id) || parts.length + 1) + '-' + index,
        name: '水路 · ' + (side === 'cavity' ? '型腔侧' : '型芯侧'),
        category: 'cooling',
        color: PART_COLORS.cooling,
        visible: true,
        opacity: 0.85,
        explode: { xMm: 0, yMm: 0, zMm: 0 },
        mesh: rotated,
      })
    }
  }
  return parts
}

function buildSliderParts(design, layout) {
  const parts = []
  const sliders = Array.isArray(design && design.sliders) ? design.sliders : []
  for (const slider of sliders.slice(0, 6)) {
    const size = (slider && slider.size) || {}
    const sx = Math.max(8, finiteNumber(size.xMm, 30))
    const sy = Math.max(8, finiteNumber(size.yMm, 30))
    const sz = Math.max(8, finiteNumber(size.zMm, 30))
    const direction = String((slider && slider.direction) || '+X')
    const cx = direction.includes('X') ? (direction.startsWith('-') ? -1 : 1) * (layout.width / 2 + sx / 2) : 0
    const cy = direction.includes('Y') ? (direction.includes('-') ? -1 : 1) * (layout.length / 2 + sy / 2) : 0
    parts.push({
      id: 'slider-' + String((slider && slider.id) || parts.length + 1),
      name: '滑块 ' + String((slider && slider.id) || ''),
      category: 'slider',
      color: PART_COLORS.slider,
      visible: true,
      opacity: 1,
      explode: { xMm: cx * 0.6, yMm: cy * 0.6, zMm: 0 },
      mesh: boxMesh({ cx, cy, cz: layout.partingZ, sx, sy, sz }),
    })
  }
  return parts
}

function buildSprueParts(design, layout) {
  const parts = []
  const gating = (design && design.gating) || {}
  const sprue = gating.sprue && typeof gating.sprue === 'object' ? gating.sprue : null
  const gate = gating.gate && typeof gating.gate === 'object' ? gating.gate : {}
  const topZ = layout.cursor
  const bottomZ = layout.partingZ
  const height = Math.max(10, topZ - bottomZ)
  const mesh = coneMesh({ cx: 0, cy: 0, z0: bottomZ, bottomRadius: Math.max(1.5, finiteNumber(gate.depthMm, 2) / 2), topRadius: 4.5, height, segments: 18 })
  parts.push({
    id: 'sprue-1',
    name: sprue ? String(sprue.spec || '浇口套') : '浇口套 / 主流道',
    category: 'sprue',
    color: PART_COLORS.sprue,
    visible: true,
    opacity: 1,
    explode: { xMm: 0, yMm: 0, zMm: 0 },
    mesh,
  })
  return parts
}

function buildScrewParts(design, layout) {
  const parts = []
  const standardParts = Array.isArray(design && design.standardParts) ? design.standardParts : []
  const screwEntries = standardParts.filter((part) => part && (String(part.category || '') === 'screw' || /螺钉|螺栓/.test(String(part.name || ''))))
  const count = 4
  const height = Math.max(20, layout.cursor * 0.9)
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + Math.PI / 4
    const cx = Math.cos(angle) * layout.width * 0.4
    const cy = Math.sin(angle) * layout.length * 0.4
    parts.push({
      id: 'screw-' + (index + 1),
      name: '内六角螺钉',
      category: 'screw',
      color: PART_COLORS.screw,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: layout.cursor * 0.35 },
      mesh: cylinderMesh({ cx, cy, z0: layout.cursor - height, radius: 5, height, segments: 10 }),
    })
  }
  return parts
}

/**
 * 生成预览网格零件：设计数据齐全时按真实尺寸拼装，缺数据时按产品包围盒给简化模架
 */
function partRoleOf(partId, name, category) {
  const id = String(partId || '')
  const text = String(name || '')
  const categoryText = String(category || '')
  const prefixMap = [
    ['plate-bottom-clamp', 'bottom-clamp'], ['plate-top-clamp', 'top-clamp'],
    ['plate-cavity-plate', 'cavity-plate'], ['plate-core-plate', 'core-plate'],
    ['plate-support-plate', 'support-plate'], ['plate-spacer', 'spacer'],
    ['plate-ejector-retainer', 'ejector-retainer'], ['plate-ejector-plate', 'ejector-plate'],
    ['insert-cavity', 'cavity-insert'], ['insert-core', 'core-insert'],
    ['guide-pin', 'guide-pin'], ['guide-bushing', 'guide-bushing'],
    ['return-pin', 'return-pin'], ['ejector-pin', 'ejector-pin'],
    ['spring-', 'spring'], ['support-pillar', 'support-pillar'],
    ['dowel-pin', 'dowel-pin'], ['locating-ring', 'locating-ring'],
    ['sprue-bushing', 'sprue-bushing'], ['water-fitting', 'water-fitting'],
    ['water-plug', 'water-plug'], ['eye-bolt', 'eye-bolt'], ['screw-', 'screw'],
    ['slider', 'slider'], ['lifter', 'lifter'], ['product', 'product'],
  ]
  for (const [prefix, role] of prefixMap) {
    if (id.startsWith(prefix)) return role
  }
  const nameMap = [
    ['动模座板', 'bottom-clamp'], ['底板', 'bottom-clamp'], ['定模座板', 'top-clamp'], ['面板', 'top-clamp'],
    ['顶针固定板', 'ejector-retainer'], ['顶针推板', 'ejector-plate'], ['方铁', 'spacer'],
    ['支承板', 'support-plate'], ['动模板', 'core-plate'], ['定模板', 'cavity-plate'],
    ['型腔镶件', 'cavity-insert'], ['型芯镶件', 'core-insert'], ['导柱', 'guide-pin'],
    ['导套', 'guide-bushing'], ['回针', 'return-pin'], ['顶针', 'ejector-pin'],
    ['弹簧', 'spring'], ['支撑柱', 'support-pillar'], ['圆柱销', 'dowel-pin'],
    ['定位圈', 'locating-ring'], ['浇口套', 'sprue-bushing'], ['水嘴', 'water-fitting'],
    ['堵头', 'water-plug'], ['吊环', 'eye-bolt'], ['螺钉', 'screw'], ['滑块', 'slider'],
    ['斜顶', 'lifter'], ['产品', 'product'],
  ]
  for (const [keyword, role] of nameMap) {
    if (text.includes(keyword)) return role
  }
  return categoryText
}

export function buildPreviewMeshes({ analysis, design } = {}) {
  const warnings = []
  const product = (analysis && analysis.product) || {}
  const bbox = product.bboxMm || {}
  const productSize = {
    x: Math.max(10, finiteNumber(bbox.x, 100)),
    y: Math.max(10, finiteNumber(bbox.y, 80)),
    z: Math.max(1, finiteNumber(bbox.z, 3)),
  }
  const hasDesign = design && typeof design === 'object' && design.moldBase && typeof design.moldBase === 'object'
  if (!hasDesign) {
    warnings.push('缺少完整模具设计数据，预览按产品包围盒生成简化模架')
  }
  const productMeshInfo = buildProductMesh(analysis, design, warnings)
  const layout = buildPlateParts(hasDesign ? design : null, productSize, warnings)
  const parts = []
  if (hasDesign) {
    parts.push(...buildInsertParts(design, layout, warnings))
    parts.push(...buildProductParts(design, productMeshInfo.mesh, warnings))
    parts.push(...buildPinParts(design, layout, productSize, warnings))
    parts.push(...buildSliderParts(design, layout))
    parts.push(...buildCoolingParts(design, layout, warnings))
    parts.push(...buildSprueParts(design, layout))
    parts.push(...buildScrewParts(design, layout))
    parts.push(...layout.parts)
  } else {
    parts.push({
      id: 'product-1',
      name: '产品',
      category: 'product',
      color: PART_COLORS.product,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 0 },
      mesh: productMeshInfo.mesh,
    })
    parts.push({
      id: 'insert-cavity',
      name: '型腔镶件（示意）',
      category: 'insert',
      color: PART_COLORS.insert,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: 30 },
      mesh: boxMesh({ cx: 0, cy: 0, cz: layout.partingZ + 20, sx: productSize.x + 40, sy: productSize.y + 40, sz: 40 }),
    })
    parts.push({
      id: 'insert-core',
      name: '型芯镶件（示意）',
      category: 'insert',
      color: PART_COLORS.insert,
      visible: true,
      opacity: 1,
      explode: { xMm: 0, yMm: 0, zMm: -30 },
      mesh: boxMesh({ cx: 0, cy: 0, cz: layout.partingZ - 20, sx: productSize.x + 40, sy: productSize.y + 40, sz: 40 }),
    })
    parts.push(...layout.parts)
  }
  if (parts.length > MAX_PARTS) {
    warnings.push('预览零件数超过 ' + MAX_PARTS + ' 个，已截断')
    parts.length = MAX_PARTS
  }
  const withRoles = parts.map((part) => ({
    ...part,
    role: part.role || partRoleOf(part.id, part.name, part.category),
  }))
  return { parts: withRoles, warnings }
}
