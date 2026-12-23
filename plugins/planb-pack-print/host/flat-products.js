import { resolveStructure } from './structure-library.js'

const round = n => Math.round(n * 10000) / 10000

// 等距偏移沿椭圆法线，圆角与直边在切点相接，避免图层间隙随轴比变化。
function outline(x, w, h, radius, ellipse, offset) {
  const points = []
  const add = (a, b) => {
    const p = [round(a + x), round(b)]
    if (!points.length || p.some((value, i) => value !== points.at(-1)[i])) points.push(p)
  }
  if (ellipse) {
    const a = w / 2
    const b = h / 2
    for (let i = 0; i < 180; i++) {
      const c = Math.cos(i * Math.PI / 90)
      const s = Math.sin(i * Math.PI / 90)
      const norm = Math.hypot(c / a, s / b)
      add(a + c * (a + offset / (a * norm)), b + s * (b + offset / (b * norm)))
    }
  } else {
    const r = radius ? Math.max(0, radius + offset) : 0
    const lo = r - offset
    const centers = [[w - lo, h - lo], [lo, h - lo], [lo, lo], [w - lo, lo]]
    const count = r ? Math.max(8, Math.ceil(4 * Math.sqrt(r))) : 1
    centers.forEach(([cx, cy], corner) => {
      for (let i = 0; i <= count; i++) {
        const angle = (corner + i / count) * Math.PI / 2
        add(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
      }
    })
  }
  if (points[0].every((v, i) => v === points.at(-1)[i])) points.pop()
  return points
}

function area(points) {
  return round(Math.abs(points.reduce((sum, [x, y], i) => {
    const next = points[(i + 1) % points.length]
    return sum + x * next[1] - y * next[0]
  }, 0)) / 2)
}

export function buildFlatProduct(spec, catalog) {
  const structure = resolveStructure(spec, catalog)
  const { lengthMm: panel, widthMm: h, cornerRadiusMm: r = 0, safeMm, bleedMm } = spec
  const count = structure.features.panels
  const w = round(panel * count)
  const ellipse = spec.style === 'round-label'
  const label = spec.family === 'label'
  if (ellipse && safeMm >= Math.min(w, h) ** 2 / (2 * Math.max(w, h))) {
    throw new Error('椭圆短轴端部的安全线会自交，请减小安全边距或长短轴比。')
  }
  const outerContour = outline(0, w, h, r, ellipse, 0)
  const bleedOutline = outline(0, w, h, r, ellipse, bleedMm)
  const paths = [
    { kind: label ? 'kiss' : 'cut', points: outerContour, closed: true, label: label ? '面材半穿，保留底纸' : '裁切' },
    { kind: 'bleed', points: bleedOutline, closed: true, label: '出血 ' + bleedMm + ' mm' },
  ]
  const labels = []
  const dims = [
    { x1: 0, y1: 0, x2: w, y2: 0, offset: -12, orientation: 'h', text: '展开 ' + w },
    { x1: 0, y1: 0, x2: 0, y2: h, offset: -12, orientation: 'v', text: '高 ' + h },
  ]
  let printableAreaMm2 = 0
  for (let i = 0; i < count; i++) {
    const x = round(panel * i)
    const safe = outline(x, panel, h, r, ellipse, -safeMm)
    printableAreaMm2 += area(safe)
    paths.push({ kind: 'safe', points: safe, closed: true, label: '图文安全区' })
    const fold = i === 1 ? '谷折' : '山折'
    if (i) paths.push({ kind: 'crease', points: [[x, 0], [x, h]], label: fold })
    if (count > 1) dims.push({ x1: x, y1: h, x2: x + panel, y2: h, offset: 9, orientation: 'h', text: String(panel) })
    const text = count > 1 ? '第 ' + (i + 1) + ' 联' + (i ? ' · 左侧' + fold : '') : label ? '半穿' : r ? 'R' + r : '裁切'
    labels.push({ x: x + panel / 2, y: h / 2, size: 3, text })
  }
  const dielineAreaMm2 = area(outerContour)
  const metrics = { dielineAreaMm2, boardAreaMm2: round(w * h), printableAreaMm2: round(printableAreaMm2), panelCount: count, glueAreaMm2: 0 }
  const size = [w, h, 0]
  const bbox = { min: [0, 0, 0], max: size, size }
  structure.params = { panels: count, cornerRadiusMm: r, safeMm, bleedMm }
  return {
    style: spec.style, styleName: spec.styleName, styleCode: spec.styleCode, family: spec.family, closure: spec.closure, tuck: 'none',
    board: { id: spec.boardId, name: spec.boardName, family: spec.family, gsm: spec.boardGsm, caliperMm: spec.boardThicknessMm },
    dimensions: { lengthMm: panel, widthMm: h, depthMm: 0, boardThicknessMm: spec.boardThicknessMm },
    structure, flat: { widthMm: w, heightMm: h, minX: 0, minY: 0, paths, outerContour, labels, dims, bleedOutline, metrics },
    nestingPolygons: [outerContour], fold: { nodes: [], stages: [], foldedBBox: bbox, notes: ['平面印品，仅提供二维版面。'] },
    mesh: { vertices: [], faces: [], bbox, triangleCount: 0, vertexCount: 0 },
    metrics: { flatWidthMm: w, flatHeightMm: h, foldedSizeMm: [panel, h, 0], nodeCount: 0, cutSegments: outerContour.length, creaseSegments: count - 1, dielineAreaMm2 },
    warnings: [],
  }
}
