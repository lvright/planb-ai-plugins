import earcut from './vendor/earcut.js'

/**
 * 2D 图纸零件 → 平滑 STL。
 * 密集轮廓/孔/外轮廓直接使用目标几何的密度点，不再经过 Z-map 网格 mask，
 * 因此不会出现轮廓边缘阶梯和孔壁网格化；顶面按图纸顶面高度，底面到毛坯底。
 * 这不是仿真结果的逐点高度场，偏差数值仍以 2D 对比与 report.json 为准。
 */

function toPoints(loop) {
  if (!Array.isArray(loop)) return []
  const points = []
  for (const point of loop) {
    if (Array.isArray(point) && point.length >= 2) points.push([Number(point[0]), Number(point[1])])
    else if (point && typeof point === 'object') points.push([Number(point.x), Number(point.y)])
  }
  return points.filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]))
}

function signedArea(loop) {
  let area = 0
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index]
    const b = loop[(index + 1) % loop.length]
    area += a[0] * b[1] - b[0] * a[1]
  }
  return area / 2
}

function pointInLoop(x, y, loop) {
  let inside = false
  for (let index = 0, previous = loop.length - 1; index < loop.length; previous = index, index += 1) {
    const a = loop[index]
    const b = loop[previous]
    if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}

function circleLoop(hole, segments = 96) {
  const points = []
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2
    points.push([hole.x + Math.cos(angle) * hole.r, hole.y + Math.sin(angle) * hole.r])
  }
  return points
}

function triangleNormal(a, b, c) {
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

export function buildClean2dStl(target, stock, options = {}) {
  if (!target || target.kind !== '2d') return null
  const outerLoops = (target.outerLoops || []).map(toPoints).filter((loop) => loop.length >= 3)
  if (!outerLoops.length) return null
  const innerLoops = (target.innerLoops || []).map(toPoints).filter((loop) => loop.length >= 3)
  const holes = (target.holes || [])
    .map((hole) => ({ x: Number(hole.x), y: Number(hole.y), r: Math.max(0.001, Number(hole.r) || Number(hole.diameter) / 2 || 0) }))
    .filter((hole) => Number.isFinite(hole.x) && Number.isFinite(hole.y) && hole.r > 0)
  const topZ = -(Number(target.faceDepth) || 0)
  const bottomZ = -Math.max(0.1, Number(stock && stock.z) || 1)
  const triangles = []
  const pushedHoles = new Set()

  const emit = (a, b, c, outward) => {
    let normal = triangleNormal(a, b, c)
    if (outward && normal.x * outward.x + normal.y * outward.y + normal.z * outward.z < 0) {
      const swap = b
      b = c
      c = swap
      normal = triangleNormal(a, b, c)
    }
    triangles.push({ a, b, c, normal })
  }

  for (let outerIndex = 0; outerIndex < outerLoops.length; outerIndex += 1) {
    const outer = outerLoops[outerIndex]
    const holeRings = []
    for (let holeIndex = 0; holeIndex < holes.length; holeIndex += 1) {
      const hole = holes[holeIndex]
      if (pushedHoles.has(holeIndex) || !pointInLoop(hole.x, hole.y, outer)) continue
      pushedHoles.add(holeIndex)
      holeRings.push(circleLoop(hole))
    }
    for (const loop of innerLoops) {
      if (!loop.length || !pointInLoop(loop[0][0], loop[0][1], outer)) continue
      holeRings.push(loop)
    }
    const flat = []
    for (const point of outer) flat.push(point[0], point[1])
    const holeIndices = []
    for (const ring of holeRings) {
      holeIndices.push(flat.length / 2)
      for (const point of ring) flat.push(point[0], point[1])
    }
    const indices = earcut(flat, holeIndices.length ? holeIndices : null, 2)
    for (let index = 0; index + 2 < indices.length; index += 3) {
      const a = flat[indices[index] * 2]
      const b = flat[indices[index] * 2 + 1]
      const c = flat[indices[index + 1] * 2]
      const d = flat[indices[index + 1] * 2 + 1]
      const e = flat[indices[index + 2] * 2]
      const f = flat[indices[index + 2] * 2 + 1]
      emit({ x: a, y: b, z: topZ }, { x: c, y: d, z: topZ }, { x: e, y: f, z: topZ }, { x: 0, y: 0, z: 1 })
      emit({ x: a, y: b, z: bottomZ }, { x: c, y: d, z: bottomZ }, { x: e, y: f, z: bottomZ }, { x: 0, y: 0, z: -1 })
    }
    const addWall = (ring, outwardSign) => {
      const area = signedArea(ring)
      const ccw = area >= 0
      for (let index = 0; index < ring.length; index += 1) {
        const p = ring[index]
        const q = ring[(index + 1) % ring.length]
        const dx = q[0] - p[0]
        const dy = q[1] - p[1]
        let nx = dy
        let ny = -dx
        if (!ccw) { nx = -dy; ny = dx }
        nx *= outwardSign
        ny *= outwardSign
        const outward = { x: nx, y: ny, z: 0 }
        emit({ x: p[0], y: p[1], z: topZ }, { x: q[0], y: q[1], z: topZ }, { x: q[0], y: q[1], z: bottomZ }, outward)
        emit({ x: p[0], y: p[1], z: topZ }, { x: q[0], y: q[1], z: bottomZ }, { x: p[0], y: p[1], z: bottomZ }, outward)
      }
    }
    addWall(outer, 1)
    for (const ring of holeRings) addWall(ring, -1)
  }
  if (!triangles.length) return null
  const buffer = Buffer.alloc(84 + triangles.length * 50)
  buffer.write('Fabbox CNC target', 0, 'ascii')
  buffer.writeUInt32LE(triangles.length, 80)
  let offset = 84
  for (const triangle of triangles) {
    buffer.writeFloatLE(triangle.normal.x, offset)
    buffer.writeFloatLE(triangle.normal.y, offset + 4)
    buffer.writeFloatLE(triangle.normal.z, offset + 8)
    offset += 12
    for (const point of [triangle.a, triangle.b, triangle.c]) {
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
