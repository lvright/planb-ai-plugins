/** 单膜制袋，按未充填平放尺寸作图。插底和侧风琴都以两半折的总长度计深度。 */
import { buildPouchMesh, pouchLayout, NOTCH_HALF_MM, ZIP_HALF_MM, POUCH_STAGES } from '../client/pouch-geometry.js'
import { resolveStructure } from './structure-library.js'

const mm = value => Number(value.toFixed(4))

const DIMENSION_LABELS = {
  widthMm: '折深',
  sealMm: '封边宽度',
  endSealMm: '袋口横封宽度',
  zipperOffsetMm: '拉链距袋口距离',
  tearNotchMm: '易撕口距袋口距离',
}

export function normalizePouch(raw, style) {
  const zipper = style.id === 'zipper-pouch'
  function dimension(key, fallback) {
    const value = raw[key] ?? raw.options?.[key] ?? fallback
    if (!Number.isFinite(value) || value < 0 || value > 5000) throw new Error((DIMENSION_LABELS[key] || '尺寸') + '必须为有效的非负毫米数。')
    return Number(value.toFixed(2))
  }
  const widthMm = dimension('widthMm', style.defaults.widthMm)
  return {
    widthMm, inputWidthMm: widthMm,
    sealMm: dimension('sealMm', 8),
    endSealMm: dimension('endSealMm', 10),
    zipperOffsetMm: dimension('zipperOffsetMm', zipper ? 30 : 0),
    tearNotchMm: dimension('tearNotchMm', zipper ? 16 : 0),
  }
}

function headAllowance(spec) {
  return Math.max(spec.endSealMm, spec.zipperOffsetMm ? spec.zipperOffsetMm + ZIP_HALF_MM : 0,
    spec.tearNotchMm ? spec.tearNotchMm + NOTCH_HALF_MM : 0)
}

export function validatePouch(spec) {
  const { lengthMm: w, depthMm: h, widthMm: d, sealMm: s, endSealMm: e, zipperOffsetMm: z, tearNotchMm: n, safeMm: margin } = spec
  const errors = []
  if (![w, h, d, s, e, z, n, margin].every(Number.isFinite)) return ['请提供有效的袋面宽、袋高、折深、封边和工艺定位尺寸。']
  const { fin } = pouchLayout(spec)
  if (s < 3 || s > 30 || e < 3 || e > 40) errors.push('单边侧封或背封须为 3–30 mm，袋口横封须为 3–40 mm。')
  if (spec.style === 'zipper-pouch') {
    if (z - ZIP_HALF_MM < e + 3) errors.push('拉链带与顶封之间须留出至少 3 mm，请增大拉链距袋口距离。')
  } else if (z !== 0) errors.push('只有拉链自立袋可设置拉链位置。')
  if (n !== 0) {
    if (fin) errors.push('背封袋无侧封带，不能套用侧封袋的易撕口。')
    if (n < e + 3 || (z && n + NOTCH_HALF_MM + 3 > z - ZIP_HALF_MM)) errors.push('易撕口中心须低于顶封内沿至少 3 mm，且 V 口边缘与拉链带至少相距 3 mm。')
    if (s - Math.min(3, s / 3) < 3) errors.push('易撕口切入后剩余封宽不足 3 mm，请增大封边宽度。')
  }
  if (fin) {
    if (w / 2 <= s + 2 * margin || h <= 2 * (e + margin)) errors.push('背封倒伏和上下横封后图文安全区不足，请加大袋面或调整封边。')
    if (d > 0 && d + 2 * (s + margin) >= w) errors.push('左右风琴内折会进入背封区域，请减小侧深或增加袋面宽。')
  } else {
    if (w <= 2 * (s + margin) || h <= headAllowance(spec) + d / 2 + 2 * margin) errors.push('封口、易撕口、拉链和底折之间没有足够的图文安全区。')
    if (d > 0 && d >= w - 2 * s) errors.push('插底总深须小于两条侧封之间的净宽。')
  }
  return errors
}

function rect(x0, y0, x1, y1) {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [mm(x), mm(y)])
}

function makeFilm(spec, layout) {
  const { web, pitch, fin, strips, notchDepth } = layout
  const { lengthMm: w, depthMm: h, widthMm: d, sealMm: s, endSealMm: e, safeMm: margin, bleedMm: bleed, zipperOffsetMm: z, tearNotchMm: n } = spec
  const paths = []
  const labels = []
  const dims = []
  const outerContour = rect(0, 0, web, pitch)
  const bleedOutline = rect(-bleed, -bleed, web + bleed, pitch + bleed)
  let printableAreaMm2 = 0
  function path(kind, label, points, closed = false) {
    const lines = closed ? [...points, points[0]] : points
    paths.push({ kind, label, points: lines.map(([x, y]) => [mm(x), mm(y)]), closed })
  }
  function hdim(x1, x2, y, offset, text) {
    dims.push({ x1: mm(x1), x2: mm(x2), y1: y, y2: y, offset, text, orientation: 'h' })
  }
  function vdim(x, y1, y2, offset, text) {
    dims.push({ x1: mm(x), x2: mm(x), y1: mm(y1), y2: mm(y2), offset, text, orientation: 'v' })
  }
  function safe(x0, y0, x1, y1, text) {
    path('safe', text + '图文安全区', rect(x0, y0, x1, y1), true)
    printableAreaMm2 += (x1 - x0) * (y1 - y0)
    labels.push({ x: mm((x0 + x1) / 2), y: mm((y0 + y1) / 2), text, size: 3, weight: 500 })
  }
  path('cut', '膜料裁切边', outerContour, true)
  path('bleed', '出血 ' + bleed + ' mm', bleedOutline, true)
  hdim(0, web, 0, -16, '单袋展开宽 ' + mm(web))
  vdim(0, 0, pitch, -14, '节距 ' + mm(pitch))
  for (const [i, strip] of strips.entries()) {
    if (!i || strip.kind === 'seal' || strips[i - 1].kind === 'seal') continue
    const center = strip.kind === 'gusset' && strips[i - 1].kind === 'gusset'
    const name = center ? '内折' : d ? '外折' : fin ? '袋侧折位' : '底部对折'
    path('crease', name + ' ' + mm(strip.x0), [[strip.x0, 0], [strip.x0, pitch]])
  }
  // 热封的共同边只在同层出现一次，横封连接两条纵封的内沿。
  const longitudinal = fin ? s : e
  const transverse = fin ? e : s
  path('seal', fin ? '左背封' : '正面顶封', rect(0, 0, longitudinal, pitch), true)
  path('seal', fin ? '右背封' : '背面顶封', rect(web - longitudinal, 0, web, pitch), true)
  for (const [outer, inner, name] of [[0, transverse, fin ? '底封' : '左侧封'], [pitch, pitch - transverse, fin ? '顶封' : '右侧封']]) {
    for (const y of [outer, inner]) path('seal', name, [[longitudinal, y], [web - longitudinal, y]])
  }
  vdim(web, 0, transverse, 12, String(transverse))
  hdim(0, longitudinal, pitch, 10, String(longitudinal))
  if (fin) {
    for (const strip of strips) {
      const { id, x0, x1 } = strip
      if (strip.kind === 'panel') {
        // 背封朝左倒，左半背面还须避开倒伏覆盖区。
        safe(x0 + margin + (id === 'back-left' ? s : 0), e + margin, x1 - margin, h - e - margin, strip.name)
        if (id === 'front') hdim(x0, x1, pitch, 10, '袋宽 ' + w)
      }
      if (id === 'left-a' || id === 'right-a') hdim(x0, x0 + d, pitch, 10, '侧深 ' + d)
    }
  } else {
    const keep = headAllowance(spec) + margin
    const tail = h - d / 2 - margin
    safe(keep, s + margin, tail, w - s - margin, '正面 ← 袋口')
    safe(web - tail, s + margin, web - keep, w - s - margin, '背面 → 袋口')
    hdim(web - h, web, pitch, 10, '袋高 ' + h)
    if (d) hdim(h, h + d, pitch, 10, '底深 ' + d)
    if (z) {
      for (const center of [z, web - z]) {
        path('zipper', '拉链带宽 ' + ZIP_HALF_MM * 2 + ' mm', rect(center - ZIP_HALF_MM, s, center + ZIP_HALF_MM, w - s), true)
        path('zipper', '拉链中心距 ' + z + ' mm', [[center, s], [center, w - s]])
      }
      hdim(0, z, 0, -9, '拉链 ' + z)
    }
    if (n) {
      for (const x of [n, web - n]) {
        for (const y of [0, w]) {
          const tip = y === 0 ? notchDepth : w - notchDepth
          path('notch', '易撕口距袋口 ' + n + ' mm', [[x - NOTCH_HALF_MM, y], [x, tip], [x + NOTCH_HALF_MM, y]])
        }
      }
      hdim(web - n, web, 0, -9, 'V ' + n)
    }
  }
  const area = mm(web * pitch)
  return {
    widthMm: mm(web), heightMm: mm(pitch), minX: 0, minY: 0, outerContour, bleedOutline,
    paths, labels, dims,
    metrics: {
      dielineAreaMm2: area, boardAreaMm2: area, printableAreaMm2: mm(printableAreaMm2),
      glueAreaMm2: 0, panelCount: strips.length,
      sealAreaMm2: mm(area - (web - 2 * longitudinal) * (pitch - 2 * transverse)),
    },
  }
}

function makeFold(spec, layout, mesh) {
  const { fin, strips, pitch } = layout
  const nodes = strips.map(({ id, name, kind, x0, x1 }) => ({
    id, name, role: id, kind, stage: 'wrap', polygon: rect(x0, 0, x1, pitch),
    parentId: null, hinge: null, targetDeg: 0, opacity: 1,
  }))
  const stages = [
    ['wrap', fin ? '卷膜成筒' : '前后片对折', spec.widthMm ? (fin ? '沿两侧中折线向内收拢风琴褶。' : '沿两外折一内折形成 W 形底褶。') : (fin ? '正面两侧绕向背面，对齐鳍封。' : '沿袋底中线折合前后片。')],
    ['weld', fin ? '纵封与底封' : '两侧封合', fin ? '背面鳍封向左倒伏，底部横封。' : '左右封边对合，袋口留作充填。'],
    ['fill', spec.widthMm ? '充填展褶' : '充填撑袋', '按膜宽与封位估算撑开曲面，实际外形取决于内容物和充填量。'],
    ['close', spec.zipperOffsetMm ? '合链与顶封' : '袋口横封', '收拢袋口，压合顶封带。'],
  ].map(([id, label, description], i) => ({
    id, label, description, start: POUCH_STAGES[i], end: POUCH_STAGES[i + 1], nodeIds: nodes.map(node => node.id),
  }))
  return {
    nodes, stages, foldedBBox: mesh.bbox,
    notes: ['单片膜曲面按封边、折位及估计充填轮廓成形，未模拟膜材受力、热收缩和物料流动。导出网格仅描述膜面。'],
  }
}

export function buildPouch(spec) {
  const errors = validatePouch(spec)
  if (errors.length) throw new Error(errors.join(' '))
  const layout = pouchLayout(spec)
  const flat = makeFilm(spec, layout)
  const mesh = buildPouchMesh(spec, 1)
  const fold = makeFold(spec, layout, mesh)
  const { style, styleName, styleCode, family, closure, tuck, lengthMm, widthMm, depthMm, boardThicknessMm, sealMm, endSealMm, zipperOffsetMm, tearNotchMm } = spec
  const structure = resolveStructure(spec)
  structure.panelSequence = fold.nodes.map(node => node.id)
  structure.params = {
    boardThicknessMm, sealMm, endSealMm, zipperOffsetMm, tearNotchMm, gussetHalfMm: widthMm / 2,
    webMm: flat.widthMm, pitchMm: flat.heightMm, notchDepthMm: tearNotchMm ? mm(layout.notchDepth) : 0,
    zipperBandMm: zipperOffsetMm ? ZIP_HALF_MM * 2 : 0, sealAreaMm2: flat.metrics.sealAreaMm2,
  }
  structure.notes = [
    layout.fin ? '单片卷膜，背面双翼鳍封向左倒伏。' : '单片底折，正背袋口分别向左、向右。',
    '膜料沿 +Y 走料，尺寸均为充填前平放值。易撕定位属后道工序，材料面积按完整毛坯计。',
  ]
  const [length, height, depth] = mesh.bbox.size.map(mm)
  return {
    style, styleName, styleCode, family, closure, tuck, structure, flat, fold, mesh,
    dimensions: {
      lengthMm, widthMm, depthMm, boardThicknessMm, sizeBasis: 'lay-flat',
      inputLengthMm: lengthMm, inputWidthMm: widthMm, inputDepthMm: depthMm,
      innerLengthMm: mm(lengthMm - (layout.fin ? 0 : 2 * sealMm)),
      innerWidthMm: widthMm,
      innerDepthMm: mm(depthMm - headAllowance(spec) - (layout.fin ? endSealMm : 0)),
      outerEnvelopeMm: { lengthMm: length, depthMm: height, widthMm: depth },
    },
    board: { id: spec.boardId, name: spec.boardName, family, gsm: spec.boardGsm, caliperMm: boardThicknessMm },
    nestingPolygons: [flat.outerContour],
    metrics: {
      flatWidthMm: flat.widthMm, flatHeightMm: flat.heightMm, foldedSizeMm: mesh.bbox.size,
      nodeCount: fold.nodes.length, cutSegments: 4, creaseSegments: flat.paths.filter(p => p.kind === 'crease').length,
      dielineAreaMm2: flat.metrics.dielineAreaMm2,
    },
    warnings: [
      '按单膜制袋估算，试机确认热封层朝向、走料方向、封刀宽度、温压时间和密封性。',
      ...(widthMm ? ['折褶处须验证多层热封和漏封，按实机制样确认折深与充填外形。'] : []),
      ...(zipperOffsetMm ? ['拉链带按 4 mm 参考宽度定位，需按实物复核链条熔接宽度与封端。'] : []),
    ],
  }
}
