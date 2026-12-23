/**
 * 2D 图纸输出：刀模展开图、拼版图与开纸图（SVG + DXF R12 ASCII）。
 *
 * SVG 使用毫米坐标与 1:1 viewBox，供预览/浏览器直接查看；DXF 只写 LINE/TEXT，
 * 不依赖 ezdxf 或 CAD 库。图纸是参数化工程示意，不是经审签的正式刀模图。
 */

import { clipText, textWidth } from './layout-metrics.js'
import { createLayoutKernel } from './layout-kernel.js'

const LAYOUT = createLayoutKernel({ textWidth })

const COLORS = {
  cut: '#c0392b',
  crease: '#2f6fed',
  bleed: '#9aa7b8',
  perf: '#d97706',
  glue: '#b8860b',
  dim: '#5f6f82',
  text: '#0b1526',
  frame: '#2b3a4d',
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function escapeXml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function pathPoints(points) {
  return (Array.isArray(points) ? points : [])
    .filter((point) => Array.isArray(point) && point.length >= 2)
    .map((point) => [number(point[0]), number(point[1])])
}

const layers = ['cut', 'kiss', 'crease', 'bleed', 'perf', 'glue', 'seal', 'zipper', 'notch', 'safe', 'slit', 'reference']
const layerFor = path => layers.includes(path.kind) ? path.kind : 'reference'

function styleFor(path) {
  return 'class="' + layerFor(path) + '" data-layer="' + layerFor(path) + '"'
}

function closedPath(path, points) {
  return points.length > 2 && (path.closed || path.kind === 'bleed' || points[0].every((n, i) => n === points.at(-1)[i]))
}

function svgStyles() {
  return [
    '.cut{fill:none;stroke:' + COLORS.cut + ';stroke-width:.35;stroke-linejoin:round;stroke-linecap:round}',
    '.crease{fill:none;stroke:' + COLORS.crease + ';stroke-width:.28;stroke-dasharray:3 1.6;stroke-linecap:round}',
    '.bleed{fill:none;stroke:' + COLORS.bleed + ';stroke-width:.25;stroke-dasharray:1.5 1.5 5 1.5}',
    '.perf{fill:none;stroke:' + COLORS.perf + ';stroke-width:.3;stroke-dasharray:1 1.2}',
    '.glue{fill:none;stroke:' + COLORS.glue + ';stroke-width:.3;stroke-dasharray:4 1.5}',
    '.kiss,.seal,.zipper,.safe,.notch,.slit,.reference{fill:none;stroke-width:.32;stroke:#657080}',
    '.kiss{stroke:#ae1974}.seal{stroke:#ce720f;stroke-dasharray:5 1}.zipper{stroke:#633bb6;stroke-width:.55}',
    '.safe{stroke:#038369;stroke-dasharray:1 1}.notch{stroke:#992c1b}.slit{stroke:#037680;stroke-dasharray:6 2}',
    '.dim{stroke:' + COLORS.dim + ';stroke-width:.22;fill:none}',
    '.dimtext,.label,.title,.sub{fill:' + COLORS.text + ';font-family:Helvetica,Arial,sans-serif}',
    '.dimtext{font-size:3.2px}',
    '.label{font-size:3.1px;font-weight:600}',
    '.title{font-size:5px;font-weight:700}',
    '.sub{font-size:2.6px;fill:#5f6f82}',
    '.frame{fill:none;stroke:' + COLORS.frame + ';stroke-width:.4}',
    '.hair{fill:none;stroke:#c8d2de;stroke-width:.18}',
    '.mark{stroke:#0b1526;stroke-width:.25;fill:none}',
  ].join('\n')
}

function svgOpen(width, height) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + 'mm" height="' + height + 'mm" viewBox="0 0 ' + width + ' ' + height + '">\n' +
    '<style><![CDATA[\n' + svgStyles() + '\n]]></style>\n' +
    '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#ffffff"/>\n'
}

function flip(point, height, offsetY, offsetX) {
  return [round(offsetX + point[0], 3), round(height - offsetY - point[1], 3)]
}

function pointList(points, flatHeight, paperHeight, offsetX, offsetY) {
  return points.map((point) => {
    const [x, y] = flip(point, flatHeight, offsetY, offsetX)
    return round(x, 3) + ',' + round(paperHeight - y, 3)
  }).join(' ')
}

/** 刀模展开图。 */
export function buildDielineFiles(box, spec) {
  const flat = box.flat
  const margin = 24
  const titleHeight = 32
  const paperWidth = round(Math.max(220, flat.widthMm + margin * 2 + 40), 2)
  const paperHeight = round(flat.heightMm + margin * 2 + titleHeight, 2)
  const originX = (paperWidth - flat.widthMm) / 2
  // 展开几何底边要让开底部标题栏带（标题/副标题/底注/信息块），否则展开线会穿到文字上
  const originY = margin + titleHeight
  const svg = [svgOpen(paperWidth, paperHeight)]
  const height = paperHeight
  const fy = (y) => height - (originY + (y - flat.minY)) - 0
  const fx = (x) => originX + (x - flat.minX)
  // 外框、标题栏与放样区
  svg.push('<rect class="frame" x="6" y="6" width="' + (paperWidth - 12) + '" height="' + (paperHeight - 12) + '"/>')
  // 标题/副标题按共享字宽表裁到可用宽度；标题还要让开底部面板标签，避免长名称压标签
  const titleLimit = paperWidth - 110
  const titleText = clipText(spec.styleName + ' · 刀模展开图', titleLimit, 5)
  svg.push('<text class="title" x="12" y="' + (paperHeight - 22) + '">' + escapeXml(titleText) + '</text>')
  // 副标题只占标题栏左侧，不能伸到右侧项目/材料表格下方。
  const subtitleText = clipText('展开 ' + flat.widthMm + ' × ' + flat.heightMm + ' mm · ' + spec.boardName + ' · 1:1 · 单位 mm', Math.max(60, paperWidth - 108), 2.6)
  svg.push('<text class="sub" x="12" y="' + (paperHeight - 14) + '">' + escapeXml(subtitleText) + '</text>')
  const titleX = paperWidth - 80
  const titleLines = [
    ['项目 / 结构', clipText(spec.styleName + ' ' + spec.styleCode, 55, 2.6)],
    ['尺寸', [spec.lengthMm, spec.widthMm, spec.depthMm].filter(Boolean).join(' × ') + ' mm'],
    ['材料', clipText(spec.boardName + ' / ' + spec.boardThicknessMm + ' mm', 55, 2.6)],
    ['数量', String(spec.quantity) + ' 件'],
    ['比例 / 单位', '1:1 / mm'],
    ['日期 / 版本', new Date().toISOString().slice(0, 10) + ' / v1'],
  ]
  // 标题栏信息块交给共享容器：行线、列线、文字裁切由内核统一计算
  const infoBlock = LAYOUT.infoBlockLayout({
    x: titleX - 2,
    yTop: paperHeight - titleHeight + 2,
    width: 76,
    labelWidth: 20,
    rows: titleLines,
    rowHeight: (titleHeight - 8) / 6,
    fontSize: 2.6,
    minFontSize: 1.9,
  })
  for (const [x1, y1, x2, y2] of infoBlock.lines) {
    svg.push('<line class="hair" x1="' + round(x1, 2) + '" y1="' + round(y1, 2) + '" x2="' + round(x2, 2) + '" y2="' + round(y2, 2) + '"/>')
  }
  for (const item of infoBlock.texts) {
    // 内联 style 覆盖 .sub 的 CSS 字号，否则长文本裁切后仍按 2.6 mm 渲染而越框
    svg.push('<text class="sub" x="' + round(item.x, 2) + '" y="' + round(item.baseline, 2)
      + '" style="font-size:' + round(item.size, 2) + 'px" text-anchor="' + escapeXml(item.anchor) + '">'
      + escapeXml(item.text) + '</text>')
  }
  // 刀模路径
  for (const path of flat.paths) {
    const points = pathPoints(path.points)
    if (points.length < 2) continue
    const poly = points.map((point) => {
      const x = fx(point[0])
      const y = fy(point[1])
      return round(x, 3) + ',' + round(y, 3)
    }).join(' ')
    const closed = closedPath(path, points)
    svg.push(closed ? '<polygon ' + styleFor(path) + ' points="' + poly + '"/>' : '<polyline ' + styleFor(path) + ' points="' + poly + '"/>')
  }
  // 尺寸线：简化为延伸线 + 箭头短线 + 文本
  const dimSegments = []
  for (const dim of flat.dims || []) {
    const x1 = fx(dim.x1)
    const y1 = fy(dim.y1)
    const x2 = fx(dim.x2)
    const y2 = fy(dim.y2)
    const offset = number(dim.offset, 6)
    if (dim.orientation === 'h') {
      // 水平尺寸线与延伸线不得进入底部标题栏带，避免尺寸线与标题文字互压
      const yLimit = paperHeight - titleHeight - 3
      const y = Math.min(y1 - offset, yLimit)
      const yA = Math.min(y1, yLimit)
      const yB = Math.min(y2, yLimit)
      svg.push('<line class="dim" x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '"/>')
      svg.push('<line class="dim" x1="' + x1 + '" y1="' + yA + '" x2="' + x1 + '" y2="' + y + '"/>')
      svg.push('<line class="dim" x1="' + x2 + '" y1="' + yB + '" x2="' + x2 + '" y2="' + y + '"/>')
      dimSegments.push([x1, y, x2, y], [x1, yA, x1, y], [x2, yB, x2, y])
      const labelText = clipText(dim.text, Math.max(8, Math.abs(x2 - x1) + 6), 3.2)
      svg.push('<text class="dimtext" x="' + round((x1 + x2) / 2, 2) + '" y="' + round(y - 3.4, 2) + '" text-anchor="middle">' + escapeXml(labelText) + '</text>')
    } else {
      const x = x1 + offset
      // 竖向尺寸线及其延伸线同样限制在标题栏带以上
      const yLimit = paperHeight - titleHeight - 3
      const ya = Math.min(y1, yLimit)
      const yb = Math.min(y2, yLimit)
      svg.push('<line class="dim" x1="' + x + '" y1="' + ya + '" x2="' + x + '" y2="' + yb + '"/>')
      svg.push('<line class="dim" x1="' + x1 + '" y1="' + ya + '" x2="' + x + '" y2="' + ya + '"/>')
      svg.push('<line class="dim" x1="' + x2 + '" y1="' + yb + '" x2="' + x + '" y2="' + yb + '"/>')
      dimSegments.push([x, ya, x, yb], [x1, ya, x, ya], [x2, yb, x, yb])
      const labelText = clipText(dim.text, Math.max(8, Math.abs(yb - ya) + 6), 3.2)
      svg.push('<text class="dimtext" x="' + round(x + 3.4, 2) + '" y="' + round((ya + yb) / 2, 2) + '" transform="rotate(-90 ' + round(x + 3.4, 2) + ' ' + round((ya + yb) / 2, 2) + ')" text-anchor="middle">' + escapeXml(labelText) + '</text>')
    }
  }
  // 面板标签：交给共享占用索引与标注求解器，避开尺寸线、标题栏和其他标签
  const layoutFrame = { left: 6, top: 6, right: paperWidth - 6, bottom: paperHeight - 6 }
  const occupancy = new LAYOUT.Occupancy(layoutFrame)
  for (const segment of dimSegments) occupancy.addSegment(segment, 'DIM')
  occupancy.addBox({
    left: titleX - 2,
    top: paperHeight - titleHeight,
    right: paperWidth - 6,
    bottom: paperHeight - 6,
    label: '标题栏',
  })
  const labelEntries = []
  for (const label of flat.labels || []) {
    const y = fy(label.y)
    if (y > paperHeight - titleHeight - 8) continue
    labelEntries.push({
      text: String(label.text || ''),
      x: fx(label.x),
      baseline: y,
      size: 3.1,
      anchor: label.anchor || 'middle',
    })
  }
  LAYOUT.resolveLabels(labelEntries, occupancy, { maxShift: 26, step: 2, avoidLayers: ['DIM'] })
  for (const entry of labelEntries) {
    svg.push('<text class="label" x="' + round(entry.x, 2) + '" y="' + round(entry.baseline, 2) + '" text-anchor="' + escapeXml(entry.anchor) + '">' + escapeXml(entry.text) + '</text>')
  }
  // 底注：共享内核换行，最多两行，仍保持在图框内
  const note = spec.family === 'flexible' ? '橙色热封 · 绿色安全区 · 紫色拉链 · 易撕口独立定位。先试封确认。'
    : spec.family === 'label' ? '紫红线半穿面材，保留底纸。排废与剥离力需试切。'
      : '刀线、折线与出血分层。模切与后道加工需首件复核。'
  const noteLines = LAYOUT.wrapText(note, paperWidth - 110, 2.6)
  noteLines.slice(0, 2).forEach((line, index) => {
    const baseline = paperHeight - 9.5 - index * 3.2
    if (baseline < 10) return
    svg.push('<text class="sub" x="12" y="' + round(baseline, 2) + '">' + escapeXml(line) + '</text>')
  })
  svg.push('</svg>')
  const dxf = buildDxf(flat, spec, { paperWidth, paperHeight, originX, originY, titleHeight, mode: 'dieline' })
  return {
    svg: svg.join('\n'),
    dxf: dxf.text,
    metrics: { widthMm: paperWidth, heightMm: paperHeight, entityCount: dxf.entityCount },
    warnings: [],
  }
}

function rotatePlacementPoint(x, y, deg) {
  if (deg === 90) return [y, -x]
  if (deg === 180) return [-x, -y]
  if (deg === 270) return [-y, x]
  return [x, y]
}

function transformPlacement(point, placement, box) {
  const flat = box.flat
  const deg = Number.isFinite(Number(placement.rotationDeg)) ? Number(placement.rotationDeg) : (placement.rotated ? 90 : 0)
  const [x, y] = rotatePlacementPoint(Number(point[0]) || 0, Number(point[1]) || 0, deg)
  const minX = Number.isFinite(Number(placement.localMinX)) ? Number(placement.localMinX) : 0
  const minY = Number.isFinite(Number(placement.localMinY)) ? Number(placement.localMinY) : 0
  return [placement.xMm + x - minX, placement.yMm + y - minY]
}

/** 拼版图与开纸图。 */
export function buildImpositionFiles(box, spec, imposition) {
  const sheet = imposition.printSheet
  const parent = imposition.parent
  const margin = 20
  const titleHeight = 34
  const paperWidth = round(Math.max(sheet.widthMm, 420) + margin * 2, 2)
  const paperHeight = round(Math.max(sheet.heightMm, 300) + margin * 2 + titleHeight, 2)
  const originX = margin
  const originY = margin + titleHeight
  const svg = [svgOpen(paperWidth, paperHeight)]
  const titleY = paperHeight - titleHeight
  const px = (x) => round(originX + x, 2)
  const py = (y) => round(paperHeight - originY - y, 2)
  svg.push('<rect class="frame" x="6" y="6" width="' + (paperWidth - 12) + '" height="' + (paperHeight - 12) + '"/>')
  svg.push('<rect class="frame" x="' + px(0) + '" y="' + py(sheet.heightMm) + '" width="' + sheet.widthMm + '" height="' + sheet.heightMm + '"/>')
  const roll = imposition.roll
  if (roll) {
    for (const x of roll.slitPositionsMm) svg.push('<path class="slit" d="M' + px(x) + ' ' + py(0) + 'v-' + sheet.heightMm + '"/>')
    svg.push('<text class="sub" x="' + px(0) + '" y="' + (py(sheet.heightMm) - 8) + '">↑ 走料 Y · 分切线 SLIT · ' + roll.lanes + ' 列 · 步距 ' + roll.pitchMm + ' mm</text>')
  } else {
    svg.push('<rect class="hair" x="' + px(0) + '" y="' + py(imposition.margins.gripMm) + '" width="' + sheet.widthMm + '" height="' + imposition.margins.gripMm + '"/>')
    svg.push('<text class="sub" x="' + px(2) + '" y="' + py(imposition.margins.gripMm / 2) + '">咬口区</text>')
  }
  const flat = box.flat
  for (const placement of imposition.placements) {
    const cellX = px(placement.xMm)
    const cellY = py(placement.yMm + imposition.pieceHeightMm)
    for (const path of flat.paths) {
      if (path.kind === 'bleed') continue
      const pts = pathPoints(path.points)
      if (pts.length < 2) continue
      const screen = pts.map((point) => {
        const [x, y] = transformPlacement(point, placement, box)
        return round(originX + x, 3) + ',' + round(paperHeight - (originY + y), 3)
      }).join(' ')
      const closed = closedPath(path, pts)
      const cls = layerFor(path)
      svg.push(closed ? '<polygon class="' + cls + '" points="' + screen + '"/>' : '<polyline class="' + cls + '" points="' + screen + '"/>')
    }
    svg.push('<text class="sub" x="' + (cellX + 2) + '" y="' + (cellY + 4) + '">#' + (placement.index + 1) + '</text>')
  }
  // 四角规矩线
  for (const [x, y] of [[0, 0], [sheet.widthMm, 0], [0, sheet.heightMm], [sheet.widthMm, sheet.heightMm]]) {
    const px0 = px(x)
    const py0 = py(y)
    svg.push('<path class="mark" d="M' + (px0 - 6) + ' ' + py0 + 'h12M' + px0 + ' ' + (py0 - 6) + 'v12"/>')
  }
  // 色标条
  const barY = py(-8)
  for (let index = 0; index < 8; index += 1) {
    const colors = ['#00a0df', '#e5007d', '#ffe600', '#111111', '#00a651', '#f28c00', '#7b2d8e', '#8dc63f']
    svg.push('<rect x="' + px(sheet.widthMm - 70 + index * 6) + '" y="' + (barY - 4) + '" width="6" height="4" fill="' + colors[index] + '"/>')
  }
  svg.push('<text class="title" x="12" y="' + (paperHeight - 24) + '">' + escapeXml('拼版图 · ' + sheet.name + ' · ' + imposition.ups + ' ups') + '</text>')
  svg.push('<text class="sub" x="12" y="' + (paperHeight - 16) + '">' + escapeXml(roll ? '卷宽 ' + roll.webWidthMm + ' mm · 版周 ' + roll.repeatMm + ' mm · 利用率 ' + imposition.utilizationPct + '%' : '全张 ' + parent.name + ' ' + parent.widthMm + '×' + parent.heightMm + ' mm → ' + sheet.name + ' · 利用率 ' + imposition.utilizationPct + '% · 纹向 ' + (imposition.grainOk ? '满足' : '不满足')) + '</text>')
  svg.push('<text class="sub" x="12" y="' + (paperHeight - 8) + '">' + escapeXml(roll ? '净长 ' + roll.netLengthM + ' m · 含损耗 ' + roll.grossLengthM + ' m · 印刷标记仅供定位。' : '咬口 ' + imposition.margins.gripMm + ' mm；净 ' + imposition.sheetsRequired + ' 张 / 含放数 ' + imposition.grossSheets + ' 张；印刷标记为示意。') + '</text>')
  svg.push('</svg>')
  const dxf = buildDxf(flat, spec, { paperWidth, paperHeight, originX, originY, titleHeight, mode: 'imposition', imposition, box })
  const cuttingSvg = buildCuttingPlanSvg(box, spec, imposition)
  return {
    svg: svg.join('\n'),
    dxf: dxf.text,
    cuttingSvg,
    metrics: { widthMm: paperWidth, heightMm: paperHeight, entityCount: dxf.entityCount },
    warnings: [],
  }
}

export function buildCuttingPlanSvg(box, spec, imposition) {
  if (imposition.roll) {
    const roll = imposition.roll
    const width = roll.webWidthMm
    const height = roll.repeatMm
    const svg = [svgOpen(Math.max(width, 180) + 40, height + 60)]
    svg.push('<text class="title" x="20" y="12">分切定位 · 卷宽 ' + width + ' mm · 走料 ↑</text>')
    svg.push('<rect class="frame" x="20" y="20" width="' + width + '" height="' + height + '"/>')
    for (const x of roll.slitPositionsMm) {
      svg.push('<path class="slit" d="M' + (20 + x) + ' 20v' + height + '"/>')
      svg.push('<text class="sub" x="' + (20 + x) + '" y="' + (height + 26) + '" text-anchor="middle">' + x + '</text>')
    }
    svg.push('<text class="sub" x="20" y="' + (height + 37) + '">左边为零位 · 分切 ' + roll.lanes + ' 列 · 版周 ' + height + ' mm · 步距 ' + roll.pitchMm + ' mm</text>')
    svg.push('<text class="sub" x="20" y="' + (height + 46) + '">含损耗 ' + roll.grossLengthM + ' m · 开机前核对放卷方向与边料。</text></svg>')
    return svg.join('\n')
  }
  const parent = imposition.parent
  const sheet = imposition.printSheet
  const margin = 18
  const titleHeight = 32
  const paperWidth = round(Math.max(parent.widthMm, 420) + margin * 2, 2)
  const paperHeight = round(Math.max(parent.heightMm, 300) + margin * 2 + titleHeight, 2)
  const originX = margin
  // 开纸图几何区域落在底部标题栏带上方，避免全张/印刷纸框进入标题与说明文字区
  const originY = margin + titleHeight
  const svg = [svgOpen(paperWidth, paperHeight)]
  const px = (x) => round(originX + x, 2)
  const py = (y) => round(paperHeight - originY - y, 2)
  svg.push('<rect class="frame" x="6" y="6" width="' + (paperWidth - 12) + '" height="' + (paperHeight - 12) + '"/>')
  svg.push('<rect class="cut" x="' + px(0) + '" y="' + py(parent.heightMm) + '" width="' + parent.widthMm + '" height="' + parent.heightMm + '"/>')
  for (let row = 0; row < sheet.rows; row += 1) {
    for (let col = 0; col < sheet.cols; col += 1) {
      const x = col * sheet.widthMm
      const y = row * sheet.heightMm
      svg.push('<rect class="cut" x="' + px(x) + '" y="' + py(y + sheet.heightMm) + '" width="' + sheet.widthMm + '" height="' + sheet.heightMm + '"/>')
      svg.push('<text class="sub" x="' + (px(x) + 4) + '" y="' + (py(y + sheet.heightMm) + 8) + '">' + escapeXml(sheet.name + ' ' + (row + 1) + '-' + (col + 1)) + '</text>')
    }
  }
  svg.push('<text class="title" x="12" y="' + (paperHeight - 22) + '">' + escapeXml('开纸图 · ' + parent.name + ' → ' + sheet.name) + '</text>')
  svg.push('<text class="sub" x="12" y="' + (paperHeight - 14) + '">' + escapeXml('全张 ' + parent.widthMm + '×' + parent.heightMm + ' mm，开 ' + sheet.cols + '×' + sheet.rows + '，每全张出 ' + imposition.piecesPerParent + ' 张印刷纸。') + '</text>')
  svg.push('<text class="sub" x="12" y="' + (paperHeight - 7) + '">' + escapeXml('开纸刀数 ' + (sheet.cuts || 0) + '；切纸顺序与咬口方向需按设备复核。') + '</text>')
  svg.push('</svg>')
  return svg.join('\n')
}

function dxfHeader() {
  const names = [...layers.map(name => name.toUpperCase()), 'DIM', 'TEXT', 'FRAME', 'SHEET']
  const table = ['0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(names.length)]
  for (const layer of names) {
    table.push('0', 'LAYER', '2', layer, '70', '0', '62', '7', '6', 'CONTINUOUS')
  }
  table.push('0', 'ENDTAB', '0', 'ENDSEC')
  return ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC', ...table, '0', 'SECTION', '2', 'ENTITIES']
}

function dxfFooter() {
  return ['0', 'ENDSEC', '0', 'EOF']
}

function dxfLine(lines, layer, x1, y1, x2, y2) {
  lines.push('0', 'LINE', '8', layer, '10', String(round(x1, 3)), '20', String(round(y1, 3)), '30', '0', '11', String(round(x2, 3)), '21', String(round(y2, 3)), '31', '0')
}

function dxfText(lines, layer, x, y, height, text) {
  lines.push('0', 'TEXT', '8', layer, '10', String(round(x, 3)), '20', String(round(y, 3)), '30', '0', '40', String(round(height, 2)), '1', String(text).replace(/[\r\n]/g, ' ').slice(0, 120))
}

function buildDxf(flat, spec, options) {
  const lines = dxfHeader()
  const { paperHeight, originX, originY, titleHeight, mode, imposition, box } = options
  let entityCount = 0
  const drawPath = (path, layer, mapPoint) => {
    const pts = pathPoints(path.points)
    if (pts.length < 2) return
    if (closedPath(path, pts) && pts[0].some((v, i) => v !== pts.at(-1)[i])) pts.push(pts[0])
    let previous = mapPoint(pts[0])
    for (let index = 1; index < pts.length; index += 1) {
      const current = mapPoint(pts[index])
      dxfLine(lines, layer, previous[0], previous[1], current[0], current[1])
      entityCount += 1
      previous = current
    }
  }
  if (mode === 'dieline') {
    const map = (point) => [originX + point[0] - flat.minX, originY + point[1] - flat.minY]
    for (const path of flat.paths) {
      const layer = layerFor(path).toUpperCase()
      drawPath(path, layer, map)
    }
    for (const label of flat.labels || []) dxfText(lines, 'TEXT', map([label.x, label.y])[0], map([label.x, label.y])[1], 3, label.text)
    for (const dim of flat.dims || []) {
      const a = map([dim.x1, dim.y1])
      const b = map([dim.x2, dim.y2])
      const offset = number(dim.offset, 6)
      if (dim.orientation === 'h') {
        dxfLine(lines, 'DIM', a[0], a[1] + offset, b[0], b[1] + offset); entityCount += 1
        dxfText(lines, 'DIM', (a[0] + b[0]) / 2, a[1] + offset + 1.2, 3, dim.text)
      } else {
        dxfLine(lines, 'DIM', a[0] + offset, a[1], b[0] + offset, b[1]); entityCount += 1
        dxfText(lines, 'DIM', a[0] + offset + 1.2, (a[1] + b[1]) / 2, 3, dim.text)
      }
    }
    dxfText(lines, 'TEXT', 10, 10, 4, spec.styleName + ' 刀模展开图')
    dxfText(lines, 'TEXT', 10, 5, 2.6, '1:1 mm · ' + spec.boardName + ' · 需结构复核')
  } else {
    const sheet = imposition.printSheet
    drawPath({ points: [[0, 0], [sheet.widthMm, 0], [sheet.widthMm, sheet.heightMm], [0, sheet.heightMm]], closed: true }, 'SHEET', ([x, y]) => [originX + x, originY + y])
    for (const x of imposition.roll?.slitPositionsMm || []) {
      dxfLine(lines, 'SLIT', originX + x, originY, originX + x, originY + sheet.heightMm)
      entityCount++
    }
    for (const placement of imposition.placements) {
      for (const path of flat.paths) {
        if (path.kind === 'bleed') continue
        drawPath(path, layerFor(path).toUpperCase(), point => {
          const [x, y] = transformPlacement(point, placement, box)
          return [originX + x, originY + y]
        })
      }
    }
    dxfText(lines, 'TEXT', 10, 10, 4, '拼版图 ' + sheet.name + ' ' + imposition.ups + ' ups')
  }
  // 图框与标题栏
  dxfLine(lines, 'FRAME', 6, 6, options.paperWidth - 6, 6); entityCount += 1
  dxfLine(lines, 'FRAME', options.paperWidth - 6, 6, options.paperWidth - 6, options.paperHeight - 6); entityCount += 1
  dxfLine(lines, 'FRAME', options.paperWidth - 6, options.paperHeight - 6, 6, options.paperHeight - 6); entityCount += 1
  dxfLine(lines, 'FRAME', 6, options.paperHeight - 6, 6, 6); entityCount += 1
  dxfText(lines, 'TEXT', options.paperWidth - 84, titleHeight - 4, 3.5, spec.styleName + ' / ' + spec.styleCode)
  dxfText(lines, 'TEXT', options.paperWidth - 84, titleHeight - 9, 2.4, '参数化工程示意 · 需复核')
  return { text: lines.concat(dxfFooter()).join('\n') + '\n', entityCount }
}

export default { buildDielineFiles, buildImpositionFiles, buildCuttingPlanSvg }
