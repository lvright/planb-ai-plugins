/**
 * 拼版几何自检：按实际面板/刀模轮廓检查页面边界与件与件重叠，专门防止预览层
 * 与 DXF/SVG 之间的旋转/平移错位造成「看起来没问题、实际叠在一起」。
 *
 * 采用多边形检测而不是只看外接矩形：异形排样的凸起/凹口可以互锁，外接矩形重叠
 * 不代表实际重叠；只有多边形真正相交或包含才判为重叠。
 */
function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function rotatePoint(x, y, deg) {
  if (deg === 90) return [y, -x]
  if (deg === 180) return [-x, -y]
  if (deg === 270) return [-y, x]
  return [x, y]
}

function transformPoint(point, placement) {
  const deg = Number.isFinite(Number(placement.rotationDeg)) ? Number(placement.rotationDeg) : (placement.rotated ? 90 : 0)
  const [x, y] = rotatePoint(number(point[0]), number(point[1]), deg)
  const minX = Number.isFinite(Number(placement.localMinX)) ? Number(placement.localMinX) : 0
  const minY = Number.isFinite(Number(placement.localMinY)) ? Number(placement.localMinY) : 0
  return [number(placement.xMm) + x - minX, number(placement.yMm) + y - minY]
}

function bounds(points) {
  const minX = Math.min(...points.map((point) => point[0]))
  const maxX = Math.max(...points.map((point) => point[0]))
  const minY = Math.min(...points.map((point) => point[1]))
  const maxY = Math.max(...points.map((point) => point[1]))
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY }
}

function bboxOverlap(left, right, tolerance = 0.01) {
  return left.minX < right.maxX - tolerance && left.maxX > right.minX + tolerance && left.minY < right.maxY - tolerance && left.maxY > right.minY + tolerance
}

function cross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

function segmentsProperlyCross(a, b, c, d) {
  const c1 = cross(a, b, c)
  const c2 = cross(a, b, d)
  const c3 = cross(c, d, a)
  const c4 = cross(c, d, b)
  return ((c1 > 1e-6 && c2 < -1e-6) || (c1 < -1e-6 && c2 > 1e-6)) && ((c3 > 1e-6 && c4 < -1e-6) || (c3 < -1e-6 && c4 > 1e-6))
}

function pointInPolygon(point, polygon, strict = true) {
  let inside = false
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[previous]
    const b = polygon[index]
    const onEdge = Math.abs(cross(a, b, point)) < 0.01 && point[0] >= Math.min(a[0], b[0]) - 0.01 && point[0] <= Math.max(a[0], b[0]) + 0.01 && point[1] >= Math.min(a[1], b[1]) - 0.01 && point[1] <= Math.max(a[1], b[1]) + 0.01
    if (onEdge && strict) return false
    if ((a[1] > point[1]) !== (b[1] > point[1])) {
      const x = ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1] + 1e-12) + a[0]
      if (point[0] < x) inside = !inside
    }
  }
  return inside
}

function polygonsOverlap(left, right) {
  const leftBounds = bounds(left.flat())
  const rightBounds = bounds(right.flat())
  if (!bboxOverlap(leftBounds, rightBounds)) return false
  for (const polygon of left) {
    for (let index = 0; index < polygon.length; index += 1) {
      const point = polygon[index]
      const next = polygon[(index + 1) % polygon.length]
      for (const other of right) {
        if (pointInPolygon(point, other)) return true
        if (pointInPolygon([(point[0] + next[0]) / 2, (point[1] + next[1]) / 2], other)) return true
      }
    }
  }
  for (const polygon of right) {
    for (let index = 0; index < polygon.length; index += 1) {
      const point = polygon[index]
      const next = polygon[(index + 1) % polygon.length]
      for (const other of left) {
        if (pointInPolygon(point, other)) return true
        if (pointInPolygon([(point[0] + next[0]) / 2, (point[1] + next[1]) / 2], other)) return true
      }
    }
  }
  for (const polygon of left) {
    for (let i = 0; i < polygon.length; i += 1) {
      const a = polygon[i]
      const b = polygon[(i + 1) % polygon.length]
      for (const other of right) {
        for (let j = 0; j < other.length; j += 1) {
          const c = other[j]
          const d = other[(j + 1) % other.length]
          if (segmentsProperlyCross(a, b, c, d)) return true
        }
      }
    }
  }
  return false
}

/** 从 box 取用于碰撞检测的材料轮廓；参数化盒型用全部面板，SVG 用外轮廓。 */
function materialPolygons(box) {
  const flat = box && box.flat
  const polygons = []
  if (box && Array.isArray(box.nestingPolygons)) {
    for (const polygon of box.nestingPolygons) {
      if (Array.isArray(polygon) && polygon.length >= 3) polygons.push(polygon.map((point) => [number(point[0]), number(point[1])]))
    }
  }
  if (polygons.length === 0 && box && box.fold && Array.isArray(box.fold.nodes)) {
    for (const node of box.fold.nodes) if (Array.isArray(node.polygon) && node.polygon.length >= 3) polygons.push(node.polygon.map((point) => [number(point[0]), number(point[1])]))
  }
  if (polygons.length === 0 && flat) {
    polygons.push([[number(flat.minX), number(flat.minY)], [number(flat.minX) + number(flat.widthMm), number(flat.minY)], [number(flat.minX) + number(flat.widthMm), number(flat.minY) + number(flat.heightMm)], [number(flat.minX), number(flat.minY) + number(flat.heightMm)]])
  }
  return polygons
}

/** @returns {{ok:boolean,checked:number,overlaps:Array,outOfBounds:Array,bounds:Array}} */
export function validateImposition(box, plan) {
  const flat = box && box.flat
  const polygons = materialPolygons(box)
  if (!plan || !Array.isArray(plan.placements) || polygons.length === 0) return { ok: true, checked: 0, overlaps: [], outOfBounds: [], bounds: [] }
  const sheetWidth = number(plan.printSheet && plan.printSheet.widthMm)
  const sheetHeight = number(plan.printSheet && plan.printSheet.heightMm)
  const margins = plan.margins || {}
  const left = number(margins.leftMm)
  const right = number(margins.rightMm, left)
  const bottom = number(margins.bottomMm, number(margins.gripMm))
  const top = number(margins.topMm, left)
  const transformed = plan.placements.map((placement, index) => {
    const transformedPolygons = polygons.map((polygon) => polygon.map((point) => transformPoint(point, placement)))
    const points = transformedPolygons.flat()
    return { index, placement, polygons: transformedPolygons, bounds: bounds(points) }
  })
  const outOfBounds = []
  for (const item of transformed) {
    const b = item.bounds
    if (b.minX < left - 0.02 || b.maxX > sheetWidth - right + 0.02 || b.minY < bottom - 0.02 || b.maxY > sheetHeight - top + 0.02) {
      outOfBounds.push({ index: item.index, minX: Number(b.minX.toFixed(2)), maxX: Number(b.maxX.toFixed(2)), minY: Number(b.minY.toFixed(2)), maxY: Number(b.maxY.toFixed(2)) })
    }
  }
  const overlaps = []
  for (let left = 0; left < transformed.length; left += 1) {
    for (let right = left + 1; right < transformed.length; right += 1) {
      if (!bboxOverlap(transformed[left].bounds, transformed[right].bounds)) continue
      if (polygonsOverlap(transformed[left].polygons, transformed[right].polygons)) {
        overlaps.push({ a: transformed[left].index, b: transformed[right].index, aBounds: transformed[left].bounds, bBounds: transformed[right].bounds })
      }
    }
  }
  return {
    ok: outOfBounds.length === 0 && overlaps.length === 0,
    checked: transformed.length,
    overlaps,
    outOfBounds,
    bounds: transformed.map((item) => ({ index: item.index, ...item.bounds })),
  }
}

export default { validateImposition }
