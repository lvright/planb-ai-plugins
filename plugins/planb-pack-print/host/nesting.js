/**
 * 异形排样（irregular nesting）：按刀模的实际面板轮廓做栅格碰撞，而不是只看外接矩形。
 *
 * 对每个盒型计算 0°/90°/180°/270° 旋转下的材料掩码（含出血与间距膨胀），在纸面栅格上
 * 用「已放件边界角点 + 底部优先」启发式逐件放置；适用于插口翼、防尘翼、浅盘墙等异形轮廓
 * 的互锁排版。结果是启发式排样，不是全局最优解；纹向、咬口、最小间距与纸张边界先过滤。
 */
const DEFAULT_RES_MM = 2

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function rotatePoint(x, y, deg) {
  if (deg === 90) return [y, -x]
  if (deg === 180) return [-x, -y]
  if (deg === 270) return [-y, x]
  return [x, y]
}

function polygonArea(points) {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    area += current[0] * next[1] - next[0] * current[1]
  }
  return Math.abs(area) / 2
}

function transformPolygons(nodes, deg) {
  const polygons = []
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const node of nodes) {
    if (!Array.isArray(node.polygon)) continue
    const polygon = node.polygon.map((point) => rotatePoint(number(point[0]), number(point[1]), deg))
    polygons.push({ node, polygon })
    for (const point of polygon) {
      minX = Math.min(minX, point[0])
      minY = Math.min(minY, point[1])
      maxX = Math.max(maxX, point[0])
      maxY = Math.max(maxY, point[1])
    }
  }
  return { polygons, minX, minY, maxX, maxY }
}

function fillPolygon(mask, width, height, polygon, minX, minY, res) {
  const edges = []
  for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index]
    const b = polygon[(index + 1) % polygon.length]
    if (a[1] === b[1]) continue
    edges.push([a, b])
  }
  for (let row = 0; row < height; row += 1) {
    const y = minY + (row + 0.5) * res
    const intersections = []
    for (const [a, b] of edges) {
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1])
        intersections.push(a[0] + t * (b[0] - a[0]))
      }
    }
    intersections.sort((left, right) => left - right)
    for (let index = 0; index + 1 < intersections.length; index += 2) {
      const start = Math.max(0, Math.ceil((intersections[index] - minX) / res - 0.5))
      const end = Math.min(width - 1, Math.floor((intersections[index + 1] - minX) / res - 0.5))
      for (let col = start; col <= end; col += 1) mask[row * width + col] = 1
    }
  }
}

function dilate(mask, width, height, radius) {
  if (radius <= 0) return mask
  let current = mask
  for (let pass = 0; pass < radius; pass += 1) {
    const next = new Uint8Array(mask.length)
    for (let row = 0; row < height; row += 1) {
      for (let col = 0; col < width; col += 1) {
        const index = row * width + col
        if (!current[index]) continue
        for (let dy = -1; dy <= 1; dy += 1) {
          const y = row + dy
          if (y < 0 || y >= height) continue
          for (let dx = -1; dx <= 1; dx += 1) {
            const x = col + dx
            if (x < 0 || x >= width) continue
            next[y * width + x] = 1
          }
        }
      }
    }
    current = next
  }
  return current
}

/** 一种旋转下的材料掩码。paddingCells 把出血/间距膨胀进掩码，避免件与件贴死。 */
function buildPartRaster(nodes, rotationDeg, res, paddingMm) {
  const transformed = transformPolygons(nodes, rotationDeg)
  if (!Number.isFinite(transformed.minX)) return null
  const paddingCells = Math.max(0, Math.floor(paddingMm / res))
  const materialWidth = transformed.maxX - transformed.minX
  const materialHeight = transformed.maxY - transformed.minY
  const width = Math.max(1, Math.ceil(materialWidth / res) + 1 + paddingCells * 2)
  const height = Math.max(1, Math.ceil(materialHeight / res) + 1 + paddingCells * 2)
  const minX = transformed.minX - paddingCells * res - res * 0.5
  const minY = transformed.minY - paddingCells * res - res * 0.5
  let mask = new Uint8Array(width * height)
  for (const entry of transformed.polygons) fillPolygon(mask, width, height, entry.polygon, minX, minY, res)
  mask = dilate(mask, width, height, paddingCells)
  let materialArea = 0
  for (const entry of transformed.polygons) materialArea += polygonArea(entry.polygon)
  return {
    rotationDeg,
    width,
    height,
    paddingCells,
    minX: transformed.minX,
    minY: transformed.minY,
    materialWidth,
    materialHeight,
    mask,
    materialArea,
  }
}

function collides(occupancy, sheetWidth, sheetHeight, part, x, y) {
  if (x < 0 || y < 0 || x + part.width > sheetWidth || y + part.height > sheetHeight) return true
  const { width, height, mask } = part
  for (let row = 0; row < height; row += 1) {
    const sheetRow = (y + row) * sheetWidth + x
    const partRow = row * width
    for (let col = 0; col < width; col += 1) {
      if (mask[partRow + col] && occupancy[sheetRow + col]) return true
    }
  }
  return false
}

function mark(occupancy, sheetWidth, part, x, y) {
  for (let row = 0; row < part.height; row += 1) {
    const sheetRow = (y + row) * sheetWidth + x
    const partRow = row * part.width
    for (let col = 0; col < part.width; col += 1) {
      if (part.mask[partRow + col]) occupancy[sheetRow + col] = 1
    }
  }
}

function candidatePositions(placed, part, sheetWidth, sheetHeight) {
  const positions = [[0, 0]]
  const push = (x, y) => {
    const cx = Math.max(0, Math.min(sheetWidth - part.width, Math.round(x)))
    const cy = Math.max(0, Math.min(sheetHeight - part.height, Math.round(y)))
    positions.push([cx, cy])
  }
  for (const item of placed) {
    push(item.x + item.width, item.y)
    push(item.x, item.y + item.height)
    push(item.x + item.width - part.width, item.y)
    push(item.x, item.y + item.height - part.height)
    push(item.x + item.width, item.y + item.height - part.height)
    push(item.x + item.width - part.width, item.y + item.height)
    push(item.x - part.width, item.y)
    push(item.x, item.y - part.height)
    push(item.x + item.width - part.width, item.y + item.height - part.height)
  }
  const seen = new Set()
  const unique = []
  for (const [x, y] of positions) {
    if (x < 0 || y < 0 || x + part.width > sheetWidth || y + part.height > sheetHeight) continue
    const key = x + ',' + y
    if (seen.has(key)) continue
    seen.add(key)
    unique.push([x, y])
  }
  unique.sort((left, right) => left[1] - right[1] || left[0] - right[0])
  return unique
}

function grainForRotation(grain, grainAxis, rotationDeg) {
  const rotated = rotationDeg % 180 !== 0
  if (grain === 'flatX') return rotated ? grainAxis === 'height' : grainAxis === 'width'
  if (grain === 'flatY') return rotated ? grainAxis === 'width' : grainAxis === 'height'
  return true
}

/**
 * 对一个纸面做异形排样。
 * @param {{nodes: object[], materialAreaMm2?: number}} shape
 * @param {{widthMm:number,heightMm:number,grainAxis:string}} sheet
 * @param {{quantity:number,bleedMm:number,gapMm:number,marginMm:number,gripMm:number,grain:string,allowRotate:boolean,maxPieces?:number,resolutionMm?:number,method?:object}} options
 */
export function nestSheet(shape, sheet, options) {
  const nodes = Array.isArray(shape && shape.nodes) ? shape.nodes : []
  if (nodes.length === 0) return null
  const res = Math.max(1, number(options.resolutionMm, DEFAULT_RES_MM))
  const margin = Math.max(0, number(options.marginMm, 8))
  const grip = Math.max(0, number(options.gripMm, 10))
  const availableWidth = sheet.widthMm - margin * 2
  const availableHeight = sheet.heightMm - margin * 2 - grip
  if (availableWidth < res * 2 || availableHeight < res * 2) return null
  const sheetWidth = Math.max(1, Math.floor(availableWidth / res))
  const sheetHeight = Math.max(1, Math.floor(availableHeight / res))
  const paddingMm = Math.max(0, number(options.bleedMm, 3)) + Math.max(0, number(options.gapMm, 3)) / 2
  const grain = String(options.grain || 'auto')
  const allowRotate = options.allowRotate === true
  const allRotations = allowRotate ? [0, 180, 90, 270] : [0, 180]
  const grainRotations = grain === 'auto' ? allRotations : allRotations.filter((deg) => grainForRotation(grain, sheet.grainAxis, deg))
  // 纹向优先：有满足纹向的旋转时，不把错误纹向的件放进候选。
  const rotations = grainRotations.length > 0 ? grainRotations : allRotations
  const parts = rotations.map((deg) => buildPartRaster(nodes, deg, res, paddingMm)).filter(Boolean)
  if (parts.length === 0) return null
  const quantity = Math.max(1, Math.round(number(options.quantity, 1)))
  const maxPieces = Math.max(1, Math.min(80, Math.round(number(options.maxPieces, 80)), quantity))
  const occupancy = new Uint8Array(sheetWidth * sheetHeight)
  const placed = []
  const works = []
  const warnings = []
  for (let copy = 0; copy < maxPieces; copy += 1) {
    const choices = []
    for (const part of parts) {
      const grainOk = grain === 'auto' ? true : grainForRotation(grain, sheet.grainAxis, part.rotationDeg)
      const positions = copy === 0 ? [[0, 0]] : candidatePositions(placed, part, sheetWidth, sheetHeight)
      for (const [x, y] of positions) {
        if (collides(occupancy, sheetWidth, sheetHeight, part, x, y)) continue
        choices.push({ part, x, y, grainOk, score: y * 100000 + x * 100 + (grainOk ? 0 : 1000000) })
        break
      }
    }
    if (choices.length === 0) break
    choices.sort((left, right) => left.score - right.score)
    const best = choices[0]
    mark(occupancy, sheetWidth, best.part, best.x, best.y)
    placed.push({ x: best.x, y: best.y, width: best.part.width, height: best.part.height })
    works.push(best)
  }
  if (works.length === 0) return null
  const materialAreaMm2 = number(shape.materialAreaMm2, 0) || works[0].part.materialArea
  const sheetAreaM2 = (sheet.widthMm * sheet.heightMm) / 1_000_000
  const ups = works.length
  const placements = works.map((item, index) => {
    const xMm = margin + (item.x + item.part.paddingCells) * res
    const yMm = margin + grip + (item.y + item.part.paddingCells) * res
    return {
      index,
      row: 0,
      col: index,
      xMm: round(xMm, 2),
      yMm: round(yMm, 2),
      rotated: item.part.rotationDeg % 180 !== 0,
      rotationDeg: item.part.rotationDeg,
      localMinX: round(item.part.minX, 3),
      localMinY: round(item.part.minY, 3),
    }
  })
  const grainOk = works.every((item) => grain === 'auto' || grainForRotation(grain, sheet.grainAxis, item.part.rotationDeg))
  if (!grainOk) warnings.push('异形排样中有件旋转后不满足纹向/楞向，需确认。')
  if (works.some((item) => item.part.rotationDeg % 180 !== 0)) warnings.push('部分件旋转 90°/270° 排样；模切送料方向需复核。')
  const spoilagePct = Math.max(0, number(options.method && options.method.spoilagePct, 3))
  const sheetsRequired = Math.max(1, Math.ceil(quantity / ups))
  const grossSheets = Math.max(sheetsRequired, Math.ceil(sheetsRequired * (1 + spoilagePct / 100)))
  return {
    layout: 'nest',
    ups,
    placements,
    sheetWidth,
    sheetHeight,
    sheetAreaM2: round(sheetAreaM2, 6),
    materialAreaMm2,
    utilizationPct: round((ups * materialAreaMm2) / 1_000_000 / sheetAreaM2 * 100, 2),
    sheetsRequired,
    grossSheets,
    spoilagePct,
    grainOk,
    warnings,
    resolutionMm: res,
    pieceWidthMm: round(Math.max(...works.map((item) => item.part.materialWidth)), 2),
    pieceHeightMm: round(Math.max(...works.map((item) => item.part.materialHeight)), 2),
  }
}

export default { nestSheet }
