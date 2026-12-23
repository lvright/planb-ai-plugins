/** 袋型的材料坐标和曲面成形共用同一片膜，走料方向为 +Y。 */
export const ZIP_HALF_MM = 2
export const NOTCH_HALF_MM = 1.5
export const POUCH_STAGES = [0, 0.5, 0.7, 0.9, 1]

function clamp(value, maximum = 1) {
  return Math.max(0, Math.min(value, maximum))
}

function ease(value) {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

export function pouchLayout(spec) {
  const { lengthMm: width, depthMm: height, widthMm: depth, sealMm: seal } = spec
  const fin = spec.style === 'pillow' || spec.style === 'side-gusset'
  const strips = []
  let x = 0
  function strip(id, name, length, kind = 'panel') {
    strips.push({ id, name, x0: x, x1: x + length, kind })
    x += length
  }
  function pleat(id, name) {
    if (depth > 0) {
      strip(id + '-a', name + '外折', depth / 2, 'gusset')
      strip(id + '-b', name + '内折', depth / 2, 'gusset')
    }
  }
  if (fin) {
    strip('fin-left', '背封左翼', seal, 'seal')
    strip('back-left', '背面左半', width / 2)
    pleat('left', '左侧')
    strip('front', '正面', width)
    pleat('right', '右侧')
    strip('back-right', '背面右半', width / 2)
    strip('fin-right', '背封右翼', seal, 'seal')
  } else {
    strip('front', '正面', height)
    pleat('bottom', '底部')
    strip('back', '背面', height)
  }
  return { fin, strips, web: x, pitch: fin ? height : width, notchDepth: Math.min(3, seal / 3) }
}

function linspace(start, end, count) {
  return Array.from({ length: count + 1 }, (_, i) => start + (end - start) * i / count)
}

// 拉链、V 口和封口边界必须落到网格线上，避免采样间距改变其位置。
function sampleLines(features, samples) {
  return [...features, ...samples.filter(v => features.every(f => Math.abs(v - f) > 0.15))]
    .sort((a, b) => a - b)
    .filter((v, i, lines) => !i || v - lines[i - 1] > 1e-6)
}

// 给定半幅弧长和充填弓高，反解圆弧角以限制横向拉伸。
function arcAngle(halfWidth, rise) {
  if (rise < 1e-7) return 0
  let low = 0
  let high = Math.PI / 2
  for (let i = 0; i < 20; i++) {
    const angle = (low + high) / 2
    if (halfWidth * (1 - Math.cos(angle)) < rise * angle) low = angle
    else high = angle
  }
  return (low + high) / 2
}

function arcPoint(halfWidth, angle, offset) {
  if (angle === 0) return [offset, 0]
  const radius = halfWidth / angle
  const a = offset / radius
  return [radius * Math.sin(a), radius * (Math.cos(a) - Math.cos(angle))]
}

/** 底折袋的前后片共用侧封基准，W 底的两段半折保持等长。 */
function bottomFoldedRows(spec, layout, motion, addRow) {
  const { lengthMm: w, depthMm: h, widthMm: d, sealMm: s, endSealMm: e, zipperOffsetMm: zip, tearNotchMm: notch } = spec
  const { fold, seal, fill, close } = motion
  const g = d / 2
  const half = w / 2 - s
  const top = h - (zip ? zip + ZIP_HALF_MM : e)
  const film = spec.boardThicknessMm * fold
  const gap = (1 - seal) * fold * Math.min(3, h * 0.02)
  const profile = [0, h - e, h]
  if (zip) profile.push(h - zip - ZIP_HALF_MM, h - zip, h - zip + ZIP_HALF_MM)
  if (notch) profile.push(h - notch - NOTCH_HALF_MM, h - notch, h - notch + NOTCH_HALF_MM)
  const heights = sampleLines(profile, linspace(0, top, 22))
  const across = [0, ...linspace(s, w - s, 24), w]
  const theta = Math.PI * fold
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const yaw = (1 - fold) * Math.PI / 2
  const cx = Math.cos(yaw)
  const sx = Math.sin(yaw)
  const world = (x, y, z) => [x * cx + (h - y) * sx, x * sx + y * cx, z]
  const charge = 0.13 * fold + 0.87 * fill
  const baseRise = Math.min(g * 0.993, half * 0.61, top * 0.28) * charge
  const bodyRise = g ? baseRise : Math.min(half * 0.4, top * 0.19) * charge
  const rows = heights.map(v => {
    const neck = ease((top - v) / (top * 0.45))
    const shoulder = g ? 1 - 0.25 * ease(v / top) : ease(v / (top * 0.42))
    const mouth = (1 - close) * fold * Math.min(w, h) * 0.06 * (1 - neck)
    const angle = arcAngle(half, bodyRise * neck * shoulder + mouth)
    const ridge = zip ? Math.max(0, 1 - Math.abs(h - zip - v) / ZIP_HALF_MM) * 0.9 * fold : 0
    const bite = notch ? Math.max(0, 1 - Math.abs(h - notch - v) / NOTCH_HALF_MM) * layout.notchDepth * close : 0
    return across.map(u => {
      const pos = clamp(u - s, 2 * half) - half
      const [x, z] = arcPoint(half, angle, pos)
      const edge = u < s ? bite - s : u > w - s ? s - bite : 0
      const layer = (film * (g ? 1.5 : 0.5) + gap) * (g ? 1 : ease(v / 2))
      return [w / 2 + x + edge, z + layer + ridge * ease((half - Math.abs(pos)) / 4)]
    })
  })
  // 底片中折线始终位于两侧外折线的等距面，封边处仍保留四层叠膜。
  const bases = rows[0].map(([x, z]) => {
    const length = Math.sqrt(Math.max(0, g * g - z * z))
    return { x, z, length, dy: -length * (1 + cos), dz: -length * sin }
  })
  function side(i, front) {
    const v = heights[i]
    return rows[i].map(([x, z], j) => {
      const { dy, dz } = bases[j]
      return front ? world(x, v, z) : world(x, dy - v * cos, dz - v * sin - z)
    })
  }
  const kinds = (v, bottom = false) => across.slice(1).map((u, j) => {
    if (u <= s || across[j] >= w - s || v >= h - e) return 'seal'
    if (bottom) return 'gusset'
    if (zip && Math.abs(v - h + zip) <= ZIP_HALF_MM) return 'zipper'
    return 'panel'
  })
  for (let i = heights.length - 1; i >= 0; i--) {
    addRow(side(i, true), kinds((heights[i] + heights[i + 1]) / 2))
  }
  if (g) {
    addRow(bases.map(({ x, length }) => world(x, -length * cos, -length * sin)), kinds(0, true))
    addRow(side(0, false), kinds(0, true))
  }
  for (let i = 1; i < heights.length; i++) addRow(side(i, false), kinds((heights[i] + heights[i - 1]) / 2))
}

/** 背封袋按材料弧长积分，左右两半从正面中心包到背缝，风琴段沿中折线内收。 */
function finRows(spec, layout, motion, addRow) {
  const { lengthMm: w, depthMm: h, widthMm: d, sealMm: s, endSealMm: e } = spec
  const { fold, seal, fill, close } = motion
  const g = d / 2
  const half = w / 2
  const center = layout.web / 2
  const rows = [0, ...linspace(e, h - e, 24), h]
  const film = spec.boardThicknessMm * fold
  const charge = 0.12 * fold + 0.88 * fill
  const shoulder = (h - 2 * e) * 0.38
  const segments = 12
  for (let row = 0; row < rows.length; row++) {
    const v = rows[row]
    const base = ease((v - e) / shoulder)
    const neck = ease((h - e - v) / shoulder)
    const pressure = charge * base * neck + (1 - close) * fold * (1 - neck) * 0.26
    const edge = g ? Math.min(g * 0.98, shoulder * 0.5) * pressure + film * 1.5 : 0
    const rise = Math.min(half * (g ? 0.1 : 0.56), shoulder * (g ? 0.1 : 0.5)) * pressure
    const angle = arcAngle(half, rise + (g ? 0 : film * 0.5))
    const pleat = g ? Math.asin(clamp(edge / g)) : 0
    const labels = []
    const path = [[0, edge + rise]]
    function advance(distance, turn, kind) {
      const [x, z] = path[path.length - 1]
      path.push([x + distance * Math.cos(turn * fold), z - distance * Math.sin(turn * fold)])
      labels.push(kind)
    }
    for (let i = 0; i < segments; i++) advance(half / segments, angle * (i + 0.5) / segments, 'panel')
    if (g) {
      advance(g, Math.PI - pleat, 'gusset')
      advance(g, pleat, 'gusset')
    }
    for (let i = 0; i < segments; i++) advance(half / segments, Math.PI - angle * (1 - (i + 0.5) / segments), 'panel')
    // 鳍式封边先对齐热封，随后向左倒伏，给两层膜保留厚度。
    const pair = sign => {
      const points = path.map(([x, z]) => [center + sign * x, v, z])
      const root = points[points.length - 1]
      root[0] += sign * film / 2
      const tilt = Math.PI / 2 * fold + sign * seal * (Math.PI / 2 - 0.06)
      points.push([root[0] + sign * s * Math.cos(tilt), v, root[2] - s * Math.sin(tilt) - sign * film * seal / 2])
      return points
    }
    const kinds = ['seal', ...labels.slice().reverse(), ...labels, 'seal']
    addRow([...pair(-1).reverse(), ...pair(1).slice(1)], row === 1 || row === rows.length - 1 ? kinds.fill('seal') : kinds, true)
  }
}

/** 同一组材料网格用于逐帧显示和成形态导出。网格为膜面，未封闭膜厚侧壁。 */
export function buildPouchMesh(spec, progress = 1) {
  const t = Number.isFinite(progress) ? clamp(progress) : 1
  const [fold, seal, fill, close] = POUCH_STAGES.slice(1).map((end, i) => ease((t - POUCH_STAGES[i]) / (end - POUCH_STAGES[i])))
  const layout = pouchLayout(spec)
  const vertices = []
  const faces = []
  const faceKinds = []
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  function addRow(points, kinds, reverse = false) {
    const start = vertices.length
    for (const point of points) {
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], point[i])
        max[i] = Math.max(max[i], point[i])
      }
      vertices.push(point)
    }
    if (start === 0) return
    for (let i = 0; i < kinds.length; i++) {
      const a = start + i - points.length
      const b = start + i
      if (reverse) faces.push([a, a + 1, b], [b, a + 1, b + 1])
      else faces.push([a, b, a + 1], [b, b + 1, a + 1])
      faceKinds.push(kinds[i], kinds[i])
    }
  }
  const makeRows = layout.fin ? finRows : bottomFoldedRows
  makeRows(spec, layout, { fold, seal, fill, close }, addRow)
  const bbox = { min, max, size: max.map((value, i) => value - min[i]) }
  return { vertices, faces, faceKinds, bbox, triangleCount: faces.length, vertexCount: vertices.length }
}
