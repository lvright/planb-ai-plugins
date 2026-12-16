/**
 * 特殊工艺分图层图纸：每个工艺图层单独出 1:1 SVG/DXF，并附刀线/压痕浅色参考。
 *
 * 工艺图层来自 SVG 刀版的命名图层（foil/uv/emboss/window/varnish/white）或刀版图中的
 * 压痕/齿线；坐标与刀模图共用同一套毫米变换，避免分色图与刀模图错位。
 */

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function escapeXml(value) {
  return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function slug(value) {
  return String(value || 'process').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'process'
}

const KIND_LABELS = {
  foil: '烫金 / 烫印', uv: '局部 UV', emboss: '击凸 / 压纹', window: '开窗贴膜',
  varnish: '上光 / 过油', white: '白墨', perf: '齿线 / 打孔线', crease: '压痕 / 折线', cut: '刀线',
}
const KIND_COLORS = {
  foil: '#b88a1a', uv: '#7c3aed', emboss: '#c2410c', window: '#0e7490',
  varnish: '#2563eb', white: '#94a3b8', perf: '#d97706', crease: '#2f6fed', cut: '#c0392b',
}

function allPoints(paths) {
  const points = []
  for (const path of paths || []) for (const point of path.points || []) if (Array.isArray(point) && point.length >= 2) points.push(point)
  return points
}

function boundsOf(paths) {
  const points = allPoints(paths)
  if (points.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 }
  const minX = Math.min(...points.map((point) => number(point[0])))
  const minY = Math.min(...points.map((point) => number(point[1])))
  const maxX = Math.max(...points.map((point) => number(point[0])))
  const maxY = Math.max(...points.map((point) => number(point[1])))
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY }
}

function svgPath(points, closed) {
  if (!Array.isArray(points) || points.length < 2) return ''
  return points.map((point, index) => (index === 0 ? 'M' : 'L') + round(point[0], 3) + ' ' + round(point[1], 3)).join(' ') + (closed ? ' Z' : '')
}

function buildSheet(flat, process, spec) {
  const referencePaths = (flat.paths || []).filter((path) => path.kind === 'cut' || path.kind === 'crease')
  const bounds = boundsOf([...(flat.paths || []), ...process.paths])
  const margin = 18
  const titleHeight = 34
  const paperWidth = round(Math.max(160, bounds.width + margin * 2 + 20), 2)
  const paperHeight = round(Math.max(120, bounds.height + margin * 2 + titleHeight), 2)
  const originX = margin + 10
  // 工艺图层与刀线参考都让开底部标题带，标题/说明文字不再与轮廓重叠
  const originY = margin + titleHeight
  const fy = (y) => paperHeight - originY - (bounds.maxY - y) - 0
  const fx = (x) => originX + (x - bounds.minX)
  return { referencePaths, bounds, margin, titleHeight, paperWidth, paperHeight, originX, originY, fx, fy }
}

function renderSvg(flat, process, spec, sheet) {
  const paths = []
  paths.push('<?xml version="1.0" encoding="UTF-8"?>')
  paths.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + sheet.paperWidth + 'mm" height="' + sheet.paperHeight + 'mm" viewBox="0 0 ' + sheet.paperWidth + ' ' + sheet.paperHeight + '">')
  paths.push('<rect x="0" y="0" width="' + sheet.paperWidth + '" height="' + sheet.paperHeight + '" fill="#ffffff"/>')
  paths.push('<defs><style><![CDATA[')
  paths.push('.ref{fill:none;stroke:#cbd5e1;stroke-width:.22;stroke-dasharray:2 1.5}')
  paths.push('.cutref{fill:none;stroke:#c0392b;stroke-width:.25;stroke-dasharray:1.5 1.5;opacity:.45}')
  paths.push('.process{fill:none;stroke:' + (process.color || KIND_COLORS[process.kind] || '#111827') + ';stroke-width:.42;stroke-linejoin:round;stroke-linecap:round}')
  paths.push('.process-fill{fill:' + (process.color || KIND_COLORS[process.kind] || '#111827') + ';fill-opacity:.16;stroke:' + (process.color || KIND_COLORS[process.kind] || '#111827') + ';stroke-width:.32}')
  paths.push('.frame{fill:none;stroke:#24303d;stroke-width:.35}.title{font-family:Helvetica,Arial,sans-serif;fill:#0b1526}.sub{font-family:Helvetica,Arial,sans-serif;fill:#5f6f82;font-size:2.6px}.big{font-size:5px;font-weight:700}')
  paths.push(']]></style></defs>')
  paths.push('<rect class="frame" x="6" y="6" width="' + (sheet.paperWidth - 12) + '" height="' + (sheet.paperHeight - 12) + '"/>')
  for (const path of sheet.referencePaths) {
    const points = (path.points || []).map((point) => [sheet.fx(point[0]), sheet.fy(point[1])])
    paths.push('<path class="' + (path.kind === 'cut' ? 'cutref' : 'ref') + '" d="' + svgPath(points, path.closed) + '"/>')
  }
  for (const path of process.paths || []) {
    const points = (path.points || []).map((point) => [sheet.fx(point[0]), sheet.fy(point[1])])
    paths.push('<path class="' + (path.filled ? 'process-fill' : 'process') + '" d="' + svgPath(points, path.closed) + '"/>')
  }
  // 四角规矩线
  for (const [x, y] of [[0, 0], [sheet.paperWidth, 0], [0, sheet.paperHeight], [sheet.paperWidth, sheet.paperHeight]]) {
    paths.push('<path d="M' + (x - 7) + ' ' + y + 'h14M' + x + ' ' + (y - 7) + 'v14" stroke="#0b1526" stroke-width=".3" fill="none"/>')
  }
  const titleY = sheet.paperHeight - sheet.titleHeight + 6
  paths.push('<text class="title big" x="12" y="' + titleY + '">' + escapeXml(KIND_LABELS[process.kind] || process.name || process.kind) + ' · 工艺分色图</text>')
  paths.push('<text class="sub" x="12" y="' + (titleY + 8) + '">项目：' + escapeXml(spec.name || '包装印刷方案') + ' · 刀版尺寸 ' + round(sheet.bounds.width, 1) + ' × ' + round(sheet.bounds.height, 1) + ' mm · 1:1 / mm</text>')
  paths.push('<text class="sub" x="12" y="' + (titleY + 14.5) + '">工艺图层：' + escapeXml(process.name || process.kind) + ' · ' + (process.paths || []).length + ' 条路径 · 颜色 ' + (process.color || '') + '</text>')
  paths.push('<text class="sub" x="12" y="' + (titleY + 21) + '">浅灰虚线为压痕，浅红虚线为刀线参考；只用于工艺定位，不替代正式刀模图。</text>')
  paths.push('</svg>')
  return paths.join('\n')
}

function dxfLine(lines, layer, x1, y1, x2, y2) {
  lines.push('0', 'LINE', '8', layer, '10', String(round(x1, 3)), '20', String(round(y1, 3)), '30', '0', '11', String(round(x2, 3)), '21', String(round(y2, 3)), '31', '0')
}

function dxfText(lines, layer, x, y, height, value) {
  lines.push('0', 'TEXT', '8', layer, '10', String(round(x, 3)), '20', String(round(y, 3)), '30', '0', '40', String(round(height, 2)), '1', String(value).replace(/[\r\n]/g, ' ').slice(0, 160))
}

function renderDxf(flat, process, spec, sheet) {
  const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC']
  lines.push('0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', '3')
  for (const layer of ['CUT_REF', 'CREASE_REF', 'PROCESS', 'FRAME', 'TEXT']) lines.push('0', 'LAYER', '2', layer, '70', '0', '62', '7', '6', 'CONTINUOUS')
  lines.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES')
  let count = 0
  const drawPaths = (paths, layer) => {
    for (const path of paths || []) {
      const points = path.points || []
      for (let index = 1; index < points.length; index += 1) {
        dxfLine(lines, layer, sheet.fx(points[index - 1][0]), sheet.fy(points[index - 1][1]), sheet.fx(points[index][0]), sheet.fy(points[index][1]))
        count += 1
      }
      if (path.closed && points.length > 2) {
        dxfLine(lines, layer, sheet.fx(points[points.length - 1][0]), sheet.fy(points[points.length - 1][1]), sheet.fx(points[0][0]), sheet.fy(points[0][1]))
        count += 1
      }
    }
  }
  drawPaths(sheet.referencePaths.filter((path) => path.kind === 'cut'), 'CUT_REF')
  drawPaths(sheet.referencePaths.filter((path) => path.kind === 'crease'), 'CREASE_REF')
  drawPaths(process.paths, 'PROCESS')
  dxfLine(lines, 'FRAME', 6, 6, sheet.paperWidth - 6, 6); count += 1
  dxfLine(lines, 'FRAME', sheet.paperWidth - 6, 6, sheet.paperWidth - 6, sheet.paperHeight - 6); count += 1
  dxfLine(lines, 'FRAME', sheet.paperWidth - 6, sheet.paperHeight - 6, 6, sheet.paperHeight - 6); count += 1
  dxfLine(lines, 'FRAME', 6, sheet.paperHeight - 6, 6, 6); count += 1
  dxfText(lines, 'TEXT', 12, sheet.paperHeight - 10, 4, (KIND_LABELS[process.kind] || process.name || process.kind) + ' 工艺分色图')
  dxfText(lines, 'TEXT', 12, sheet.paperHeight - 18, 2.6, '1:1 mm · ' + (spec.name || '') + ' · ' + (process.name || ''))
  lines.push('0', 'ENDSEC', '0', 'EOF')
  return { text: lines.join('\n') + '\n', entityCount: count }
}

/** 生成所有特殊工艺分色图；没有工艺图层时返回空数组。 */
export function buildProcessDrawings(flat, spec, analysis) {
  const processes = []
  for (const layer of flat.processLayers || []) {
    processes.push({
      id: 'process-' + slug(layer.kind) + '-' + slug(layer.name),
      kind: layer.kind,
      name: layer.name || KIND_LABELS[layer.kind] || layer.kind,
      color: layer.color || KIND_COLORS[layer.kind] || '#111827',
      paths: layer.paths || [],
    })
  }
  // 把压痕也单独出一张，便于刀模/压痕工序定位。
  const creasePaths = (flat.paths || []).filter((path) => path.kind === 'crease')
  if (creasePaths.length > 0) {
    processes.push({ id: 'process-crease', kind: 'crease', name: '压痕 / 折线', color: KIND_COLORS.crease, paths: creasePaths })
  }
  const out = []
  for (const process of processes) {
    const sheet = buildSheet(flat, process, spec)
    const svg = renderSvg(flat, process, spec, sheet)
    const dxf = renderDxf(flat, process, spec, sheet)
    out.push({
      id: process.id,
      kind: process.kind,
      name: process.name,
      color: process.color,
      pathCount: process.paths.length,
      svg,
      dxf: dxf.text,
      entityCount: dxf.entityCount,
      widthMm: sheet.paperWidth,
      heightMm: sheet.paperHeight,
      bounds: sheet.bounds,
      label: KIND_LABELS[process.kind] || process.name || process.kind,
    })
  }
  return out
}

export default { buildProcessDrawings }
