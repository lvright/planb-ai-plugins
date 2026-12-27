/**
 * 二维示意图纸（纯 JavaScript SVG + 最小 R2010 DXF）。
 *
 * 加工级 HLR 图纸不可用时仍要交付四张可读图纸：总装（A1）、排样（A3）、
 * 凸模固定板/凹模板（A2）、零件明细与技术要求（A2）。实体线条用设计参数换算成
 * 图纸毫米坐标，SVG 自绘无脚本无外链，DXF 只含 LINE/CIRCLE/TEXT 供后续转 PDF。
 */
import { clipText, fitTextSize as fitSize, textWidth, wrapText } from './layout-metrics.js'
import { createLayoutKernel } from './layout-kernel.js'
import { layoutFromDesign } from './meshes.js'

const LAYOUT = createLayoutKernel({ textWidth })

const SHEET_DEFS = [
  { id: '01-die-assembly', fileBase: '01-模具总装图', title: '模具总装图', sheetSize: 'A1', widthMm: 841, heightMm: 594 },
  { id: '02-strip-layout', fileBase: '02-排样图', title: '排样图', sheetSize: 'A3', widthMm: 420, heightMm: 297 },
  { id: '03-punch-die-plate', fileBase: '03-凸模固定板与凹模板', title: '凸模固定板 / 凹模板', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
  { id: '04-parts-detail', fileBase: '04-零件明细与技术要求', title: '零件明细与技术要求', sheetSize: 'A2', widthMm: 594, heightMm: 420 },
]
const LAYER_COLORS = {
  FRAME: '#111827',
  TITLE: '#111827',
  OUTLINE: '#111827',
  HIDDEN: '#6b7280',
  CENTER: '#9a3412',
  DIM: '#1d4ed8',
  TEXT: '#111827',
  HATCH: '#9ca3af',
  BOM: '#111827',
  STRIP: '#15803d',
  PUNCH: '#0f6fc5',
}
const TOLERANCE_BANDS = {
  standard: { label: '标准级（GB/T 1804-m）', linear: '±0.10', hole: 'H7', fit: 'H7/h6', roughness: 'Ra1.6', working: 'Ra0.8' },
  precision: { label: '精密级（GB/T 1804-f）', linear: '±0.05', hole: 'H6', fit: 'H6/h5', roughness: 'Ra0.8', working: 'Ra0.4' },
  high: { label: '高精密级', linear: '±0.02', hole: 'H5', fit: 'H5/h4', roughness: 'Ra0.4', working: 'Ra0.2' },
}
const PLATE_ORDER = ['lower-shoe', 'die-plate', 'stripper', 'punch-retainer', 'backing-plate', 'upper-shoe']
const PLATE_NAMES = {
  'lower-shoe': '下模座',
  'die-plate': '凹模板',
  stripper: '卸料板',
  'punch-retainer': '凸模固定板',
  'backing-plate': '垫板',
  'upper-shoe': '上模座',
}

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function roundNumber(value, digits = 2) {
  return Math.round(finiteNumber(value) * 10 ** digits) / 10 ** digits
}

function clampNumber(value, low, high, fallback = low) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function positive(value, fallback) {
  const parsed = finiteNumber(value, 0)
  return parsed > 0 ? parsed : fallback
}

function formatMm(value, digits = 1) {
  const number = roundNumber(value, digits)
  if (Math.abs(number - Math.round(number)) < 1e-9) return String(Math.round(number))
  return number.toFixed(digits).replace(/0+$/, '').replace(/\.$/, '')
}

function escapeXml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}



function rotatePoint(point, degrees) {
  const angle = (degrees * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return [point[0] * cos - point[1] * sin, point[0] * sin + point[1] * cos]
}

function hatchSegments(loops, spacing = 3, angleDeg = 45) {
  if (!loops || loops.length === 0) return []
  const rotated = []
  for (const loop of loops) {
    if (!loop || loop.length < 3) continue
    rotated.push(loop.map((point) => rotatePoint([finiteNumber(point[0]), finiteNumber(point[1])], -angleDeg)))
  }
  const segments = []
  for (const loop of rotated) {
    const ys = loop.map((point) => point[1])
    let y = Math.ceil(Math.min(...ys) / spacing) * spacing
    while (y < Math.max(...ys)) {
      const crossings = []
      for (let index = 0; index < loop.length; index += 1) {
        const first = loop[index]
        const second = loop[(index + 1) % loop.length]
        if ((first[1] <= y && y < second[1]) || (second[1] <= y && y < first[1])) {
          if (Math.abs(second[1] - first[1]) < 1e-12) continue
          const ratio = (y - first[1]) / (second[1] - first[1])
          crossings.push(first[0] + ratio * (second[0] - first[0]))
        }
      }
      crossings.sort((a, b) => a - b)
      for (let index = 0; index + 1 < crossings.length; index += 2) {
        const start = rotatePoint([crossings[index], y], angleDeg)
        const end = rotatePoint([crossings[index + 1], y], angleDeg)
        segments.push([start[0], start[1], end[0], end[1]])
      }
      y += spacing
    }
  }
  return segments
}

function polygonArea(points) {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    area += finiteNumber(current[0]) * finiteNumber(next[1]) - finiteNumber(next[0]) * finiteNumber(current[1])
  }
  return Math.abs(area / 2)
}

function polygonBounds(points) {
  const xs = points.map((point) => finiteNumber(point[0]))
  const ys = points.map((point) => finiteNumber(point[1]))
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

/** 单张图纸：图元用图纸毫米、y 向上坐标；SVG / DXF 都由这里序列化。 */
class Sheet {
  constructor(sheetDef, drawingNo, sheetIndex) {
    this.id = sheetDef.id
    this.fileBase = sheetDef.fileBase || sheetDef.id
    this.title = sheetDef.title
    this.sheetSize = sheetDef.sheetSize
    this.widthMm = sheetDef.widthMm
    this.heightMm = sheetDef.heightMm
    this.drawingNo = drawingNo
    this.sheetIndex = sheetIndex
    this.total = SHEET_DEFS.length
    this.scaleLabel = '见视图'
    this.entities = []
    this.dimCount = 0
    this.frame = { left: 25, bottom: 10, right: this.widthMm - 10, top: this.heightMm - 10 }
    this.titleBlock = { x: this.frame.right - 180, y: this.frame.bottom, w: 180, h: 56 }
  }

  /**
   * 按共享图纸模板重算图框、标题栏与说明栏区域（内部用 y 向下算，再翻回 y 向上）
   */
  prepareTemplate(notes, heading, baseSize) {
    const height = this.heightMm
    const template = LAYOUT.sheetTemplate({
      paper: this.sheetSize,
      orientation: 'landscape',
      notes: notes || [],
      heading: heading || '技术要求',
      notesBaseSize: baseSize || 2.2,
      minNotesHeight: 56,
      titleHeight: 56,
    })
    this.template = template
    this.frame = {
      left: template.frame.x,
      bottom: height - (template.frame.y + template.frame.h),
      right: template.frame.x + template.frame.w,
      top: height - template.frame.y,
    }
    this.titleBlock = {
      x: template.title.x,
      y: height - (template.title.y + template.title.h),
      w: template.title.w,
      h: template.title.h,
    }
    this.notesRect = {
      x: template.notes.x,
      y: height - (template.notes.y + template.notes.h),
      w: template.notes.w,
      h: template.notes.h,
    }
    const contentBottom = height - (template.content.y + template.content.h)
    this.content = {
      x: template.content.x,
      y: contentBottom,
      bottom: contentBottom,
      top: contentBottom + template.content.h,
      left: template.content.x,
      right: template.content.x + template.content.w,
      w: template.content.w,
      h: template.content.h,
    }
    this.layoutWarnings = template.warnings || []
    return template
  }

  drawTemplateNotes(notes, heading, baseSize) {
    const box = this.notesRect
    if (!box) return
    const layout = LAYOUT.notesLayout({
      x: box.x,
      yTop: this.heightMm - (box.y + box.h),
      width: box.w,
      height: box.h,
      heading: heading || '技术要求',
      notes: notes || [],
      baseSize: baseSize || 2.2,
      minFontSize: 1.8,
    })
    for (const segment of layout.lines) this.line('TITLE', segment[0], this.heightMm - segment[1], segment[2], this.heightMm - segment[3])
    for (const item of layout.texts) {
      this.text(item.bold ? 'TITLE' : 'TEXT', item.x, this.heightMm - item.baseline, item.text, item.size, item.anchor || 'start', Boolean(item.bold))
    }
  }

  line(layer, x1, y1, x2, y2) {
    if (![x1, y1, x2, y2].every(Number.isFinite)) return
    this.entities.push({ type: 'line', layer, x1, y1, x2, y2 })
  }

  polyline(layer, points, closed = false) {
    const clean = []
    for (const point of points || []) {
      if (!point || point.length < 2) continue
      const x = finiteNumber(point[0])
      const y = finiteNumber(point[1])
      if (clean.length && Math.abs(clean[clean.length - 1][0] - x) < 1e-4
        && Math.abs(clean[clean.length - 1][1] - y) < 1e-4) continue
      clean.push([x, y])
    }
    if (clean.length < 2) return
    this.entities.push({ type: 'polyline', layer, points: clean, closed: Boolean(closed) })
  }

  rect(layer, x, y, width, height) {
    this.polyline(layer, [[x, y], [x + width, y], [x + width, y + height], [x, y + height]], true)
  }

  circle(layer, cx, cy, radius) {
    if (![cx, cy, radius].every(Number.isFinite) || radius <= 0) return
    this.entities.push({ type: 'circle', layer, cx, cy, r: radius })
  }

  text(layer, x, y, value, size = 2.5, anchor = 'start', bold = false, rotate = 0) {
    const content = String(value == null ? '' : value)
    if (!content || !Number.isFinite(x) || !Number.isFinite(y)) return
    this.entities.push({ type: 'text', layer, x, y, text: content, size: clampNumber(size, 1.2, 40, 2.5), anchor, bold, rotate })
  }

  arrow(x, y, dx, dy, size = 1.4) {
    const norm = Math.hypot(dx, dy)
    if (norm < 1e-6) return
    const ux = dx / norm
    const uy = dy / norm
    this.line('DIM', x, y, x - ux * size + -uy * size * 0.32, y - uy * size + ux * size * 0.32)
    this.line('DIM', x, y, x - ux * size - -uy * size * 0.32, y - uy * size - ux * size * 0.32)
  }

  dimH(x1, x2, baseY, refY, value, label) {
    const left = Math.min(x1, x2)
    const right = Math.max(x1, x2)
    const direction = baseY >= refY ? 1 : -1
    const content = label == null ? formatMm(value) : label
    this.line('DIM', left, refY + direction * 1, left, baseY + direction * 1.8)
    this.line('DIM', right, refY + direction * 1, right, baseY + direction * 1.8)
    // 尺寸线在文字处断开，避免线从数字下方穿过
    const center = (left + right) / 2
    const halfGap = textWidth(content, 3.2) / 2 + 0.9
    const longEnough = right - left > halfGap * 2 + 2
    if (longEnough) {
      this.line('DIM', left, baseY, center - halfGap, baseY)
      this.line('DIM', center + halfGap, baseY, right, baseY)
    } else {
      // 短尺寸线不足以断开时，文字移到线外，避免数字被线穿过
      this.line('DIM', left, baseY, right, baseY)
    }
    this.arrow(left, baseY, -1, 0)
    this.arrow(right, baseY, 1, 0)
    this.text('DIM', center, baseY + direction * (longEnough ? 1.8 : 4.8), content, 3.2, 'middle')
    this.dimCount += 1
  }

  dimV(y1, y2, baseX, refX, value, label) {
    const bottom = Math.min(y1, y2)
    const top = Math.max(y1, y2)
    const direction = baseX >= refX ? 1 : -1
    const content = label == null ? formatMm(value) : label
    this.line('DIM', refX + direction * 1, bottom, baseX + direction * 1.8, bottom)
    this.line('DIM', refX + direction * 1, top, baseX + direction * 1.8, top)
    // 竖向尺寸线沿文字高度断开，文字偏移到线外
    const center = (bottom + top) / 2
    const halfGap = textWidth(content, 3.2) / 2 + 0.9
    const longEnough = top - bottom > halfGap * 2 + 2
    if (longEnough) {
      this.line('DIM', baseX, bottom, baseX, center - halfGap)
      this.line('DIM', baseX, center + halfGap, baseX, top)
    } else {
      // 短尺寸线不足以断开时，文字移到线外，避免数字被线穿过
      this.line('DIM', baseX, bottom, baseX, top)
    }
    this.arrow(baseX, bottom, 0, -1)
    this.arrow(baseX, top, 0, 1)
    this.text('DIM', baseX + direction * (longEnough ? 2.4 : 5.6), center, content, 3.2, 'middle', false, 90)
    this.dimCount += 1
  }

  leader(fromPoint, elbow, toPoint, label, size = 2.3) {
    this.line('DIM', fromPoint[0], fromPoint[1], elbow[0], elbow[1])
    this.line('DIM', elbow[0], elbow[1], toPoint[0], toPoint[1])
    const leaderEnd = this.entities.at(-1)
    this.arrow(fromPoint[0], fromPoint[1], elbow[0] - fromPoint[0], elbow[1] - fromPoint[1])
    const anchor = toPoint[0] >= elbow[0] ? 'start' : 'end'
    this.text('DIM', toPoint[0] + (anchor === 'start' ? 0.6 : -0.6), toPoint[1] - 1, label, size, anchor)
    this.entities.at(-1).leaderEnd = leaderEnd
    this.dimCount += 1
  }

  hatch(loops, spacing = 3, angle = 45) {
    for (const segment of hatchSegments(loops, spacing, angle)) {
      this.line('HATCH', segment[0], segment[1], segment[2], segment[3])
    }
  }

  drawFrame() {
    if (!this.template) this.prepareTemplate([], '技术要求', 2.2)
    const layout = LAYOUT.frameLayout(this.template)
    for (const segment of layout.lines) {
      this.line('FRAME', segment[0], this.heightMm - segment[1], segment[2], this.heightMm - segment[3])
    }
    for (const item of layout.texts) {
      this.text('FRAME', item.x, this.heightMm - item.y, item.text, item.size, item.anchor || 'middle')
    }
  }

  drawTitleBlock(meta) {
    if (!this.template) this.prepareTemplate([], '技术要求', 2.2)
    const block = this.template.title
    const layout = LAYOUT.titleBlockLayout({
      x: block.x,
      y: block.y,
      width: block.w,
      height: block.h,
      meta: {
        ...meta,
        version: meta.version || meta.revision || 'A',
        hardness: meta.hardness || '',
        stage: meta.stage || '设计',
      },
      minFontSize: 1.8,
    })
    for (const segment of layout.lines) {
      this.line('TITLE', segment[0], this.heightMm - segment[1], segment[2], this.heightMm - segment[3])
    }
    for (const item of layout.texts) {
      this.text('TITLE', item.x, this.heightMm - item.y, item.text, item.size, item.anchor || 'start', Boolean(item.bold))
    }
  }

  notesBox(x, yTop, width, height, heading, notes, baseSize = 2.4) {
    this.rect('TITLE', x, yTop - height, width, height)
    this.text('TEXT', x + 2, yTop - 5, heading, 3.1, 'start', true)
    let cursor = yTop - 11
    const size = finiteNumber(baseSize, 2.4)
    for (const note of notes || []) {
      for (const line of wrapText(note, width - 4, size)) {
        if (cursor < yTop - height + 2.4) return
        this.text('TEXT', x + 2, cursor, line, size)
        cursor -= size * 1.85
      }
    }
  }

  table(x, yTop, columns, rows, rowHeight = 5, headerHeight = 6, heading = '', fontSize = 2.3) {
    const totalWidth = columns.reduce((sum, column) => sum + finiteNumber(column.width, 20), 0)
    let cursor = yTop
    if (heading) {
      this.rect('BOM', x, cursor - headerHeight, totalWidth, headerHeight)
      this.text('BOM', x + 2, cursor - headerHeight + 1.6, heading, fontSize + 0.5, 'start', true)
      cursor -= headerHeight
    }
    const bodyHeight = headerHeight + rows.length * rowHeight
    this.rect('BOM', x, cursor - bodyHeight, totalWidth, bodyHeight)
    let cellX = x
    for (const [index, column] of columns.entries()) {
      const width = finiteNumber(column.width, 20)
      if (index > 0) this.line('BOM', cellX, cursor, cellX, cursor - bodyHeight)
      const title = clipText(column.title || '', width - 1.4, fontSize)
      this.text('BOM', cellX + width / 2, cursor - headerHeight + 1.7, title, fontSize, 'middle', true)
      cellX += width
    }
    this.line('BOM', x, cursor - headerHeight, x + totalWidth, cursor - headerHeight)
    for (const [rowIndex, row] of rows.entries()) {
      const rowTop = cursor - headerHeight - rowIndex * rowHeight
      this.line('BOM', x, rowTop - rowHeight, x + totalWidth, rowTop - rowHeight)
      cellX = x
      for (const [columnIndex, column] of columns.entries()) {
        const width = finiteNumber(column.width, 20)
        const value = row[columnIndex]
        if (value != null && value !== '') {
          const align = column.align || 'start'
          const anchor = align === 'middle' ? 'middle' : (align === 'end' ? 'end' : 'start')
          const textX = anchor === 'middle' ? cellX + width / 2 : (anchor === 'end' ? cellX + width - 1.2 : cellX + 1.2)
          const fitted = fitSize(value, width - 2, fontSize)
          this.text('BOM', textX, rowTop - rowHeight + 1.7, clipText(value, width - 2, fitted), fitted, anchor)
        }
        cellX += width
      }
    }
    return bodyHeight
  }

  renderSvg() {
    const width = this.widthMm
    const height = this.heightMm
    const parts = ['<?xml version="1.0" encoding="UTF-8"?>']
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + 'mm" height="' + height + 'mm" viewBox="0 0 '
      + width + ' ' + height + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">')
    parts.push('<title>' + escapeXml(this.title + ' ' + this.drawingNo) + '</title>')
    parts.push('<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#ffffff"/>')
    for (const layer of Object.keys(LAYER_COLORS)) {
      const paths = []
      const circles = []
      for (const entity of this.entities) {
        if (entity.layer !== layer || entity.type === 'text') continue
        if (entity.type === 'line') {
          paths.push('M ' + roundNumber(entity.x1) + ' ' + roundNumber(height - entity.y1)
            + ' L ' + roundNumber(entity.x2) + ' ' + roundNumber(height - entity.y2))
        } else if (entity.type === 'polyline') {
          const first = entity.points[0]
          paths.push('M ' + roundNumber(first[0]) + ' ' + roundNumber(height - first[1]))
          for (const point of entity.points.slice(1)) {
            paths.push('L ' + roundNumber(point[0]) + ' ' + roundNumber(height - point[1]))
          }
          if (entity.closed) paths.push('Z')
        } else if (entity.type === 'circle') {
          circles.push(entity)
        }
      }
      if (paths.length === 0 && circles.length === 0) continue
      const color = LAYER_COLORS[layer]
      const dash = layer === 'HIDDEN' ? ' stroke-dasharray="3 2"' : (layer === 'CENTER' ? ' stroke-dasharray="6.5 1.5 1 1.5"' : '')
      const lineWidth = layer === 'FRAME' || layer === 'OUTLINE' ? 0.35 : (layer === 'HATCH' ? 0.13 : 0.2)
      parts.push('<g data-layer="' + layer + '" fill="none" stroke="' + color + '" stroke-width="' + lineWidth
        + '" stroke-linecap="round" stroke-linejoin="round"' + dash + '>')
      if (paths.length) parts.push('<path d="' + paths.join(' ') + '"/>')
      for (const circle of circles) {
        parts.push('<circle cx="' + roundNumber(circle.cx) + '" cy="' + roundNumber(height - circle.cy)
          + '" r="' + roundNumber(circle.r) + '"/>')
      }
      parts.push('</g>')
    }
    const texts = this.entities.filter((entity) => entity.type === 'text')
    if (texts.length) {
      parts.push('<g data-layer="TEXT" stroke="none">')
      for (const entity of texts) {
        const color = LAYER_COLORS[entity.layer] || LAYER_COLORS.TEXT
        const weight = entity.bold ? ' font-weight="600"' : ''
        const rotate = Math.abs(finiteNumber(entity.rotate)) > 0.0001
          ? ' transform="rotate(' + roundNumber(-entity.rotate) + ' ' + roundNumber(entity.x) + ' '
            + roundNumber(height - entity.y) + ')"'
          : ''
        parts.push('<text x="' + roundNumber(entity.x) + '" y="' + roundNumber(height - entity.y)
          + '" font-size="' + roundNumber(entity.size) + '" fill="' + color + '" text-anchor="'
          + entity.anchor + '"' + weight + rotate + '>' + escapeXml(entity.text) + '</text>')
      }
      parts.push('</g>')
    }
    parts.push('</svg>')
    return parts.join('\n') + '\n'
  }

  /**
   * 最小 R2010 DXF：HEADER + LAYER 表 + ENTITIES，UTF-8 中文文字
   * 只输出 LINE/CIRCLE/TEXT，供 hmold_drawings_pdf.py 用 ezdxf 转 PDF/PNG
   */
  renderDxf() {
    const lines = []
    const push = (...values) => lines.push(...values)
    push('0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1024', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC')
    push('0', 'SECTION', '2', 'TABLES')
    push('0', 'TABLE', '2', 'LAYER', '70', String(Object.keys(LAYER_COLORS).length))
    for (const [layer, color] of Object.entries(LAYER_COLORS)) {
      push('0', 'LAYER', '2', layer, '70', '0', '62', String(layer === 'HIDDEN' ? 8 : 7), '6', 'CONTINUOUS')
      if (layer === 'DIM') push('420', '16711680')
      void color
    }
    push('0', 'ENDTAB', '0', 'ENDSEC')
    push('0', 'SECTION', '2', 'ENTITIES')
    for (const entity of this.entities) {
      if (entity.type === 'line') {
        push('0', 'LINE', '8', entity.layer,
          '10', roundNumber(entity.x1).toString(), '20', roundNumber(entity.y1).toString(), '30', '0',
          '11', roundNumber(entity.x2).toString(), '21', roundNumber(entity.y2).toString(), '31', '0')
      } else if (entity.type === 'polyline') {
        const points = entity.closed ? entity.points.concat([entity.points[0]]) : entity.points
        for (let index = 0; index + 1 < points.length; index += 1) {
          push('0', 'LINE', '8', entity.layer,
            '10', roundNumber(points[index][0]).toString(), '20', roundNumber(points[index][1]).toString(), '30', '0',
            '11', roundNumber(points[index + 1][0]).toString(), '21', roundNumber(points[index + 1][1]).toString(), '31', '0')
        }
      } else if (entity.type === 'circle') {
        push('0', 'CIRCLE', '8', entity.layer,
          '10', roundNumber(entity.cx).toString(), '20', roundNumber(entity.cy).toString(), '30', '0',
          '40', roundNumber(entity.r).toString())
      } else if (entity.type === 'text') {
        const horizontal = entity.anchor === 'middle' ? '1' : (entity.anchor === 'end' ? '2' : '0')
        push('0', 'TEXT', '8', entity.layer,
          '10', roundNumber(entity.x).toString(), '20', roundNumber(entity.y).toString(), '30', '0',
          '40', roundNumber(entity.size).toString(), '1', String(entity.text).replace(/\n/g, ' '),
          '50', roundNumber(entity.rotate).toString(), '72', horizontal)
        // 非左对齐文字必须给第二对齐点，否则 ezdxf 的绘图后端拿不到插入点
        if (horizontal !== '0') {
          push('11', roundNumber(entity.x).toString(), '21', roundNumber(entity.y).toString(), '31', '0')
        }
      }
    }
    push('0', 'ENDSEC', '0', 'EOF')
    return lines.join('\n') + '\n'
  }
}

function normalizeOpenings(product, holes) {
  const source = product && Array.isArray(product.openings) ? product.openings : []
  const openings = []
  for (const [index, item] of source.entries()) {
    if (!item || typeof item !== 'object') continue
    const shape = String(item.shape || 'polygon')
    const points = []
    for (const point of Array.isArray(item.pointsMm) ? item.pointsMm : []) {
      if (Array.isArray(point) && point.length >= 2) points.push([finiteNumber(point[0]), finiteNumber(point[1])])
    }
    const diameter = finiteNumber(item.diameterMm, 0)
    if (shape === 'circle') {
      if (diameter <= 0.2) continue
    } else if (points.length < 3) {
      continue
    }
    openings.push({
      id: String(item.id || 'O' + (index + 1)),
      shape,
      name: String(item.name || (shape === 'circle' ? '圆孔' : '异形开口')),
      points,
      diameterMm: diameter,
      widthMm: finiteNumber(item.widthMm, 0),
      heightMm: finiteNumber(item.heightMm, 0),
      xMm: finiteNumber(item.xMm, 0),
      yMm: finiteNumber(item.yMm, 0),
      areaMm2: finiteNumber(item.areaMm2, 0),
    })
  }
  if (openings.length) return openings
  for (const hole of holes || []) {
    const diameter = finiteNumber(hole.diameterMm, 0)
    if (diameter <= 0.2) continue
    openings.push({
      id: String(hole.id || 'H' + (openings.length + 1)), shape: 'circle', name: '圆孔',
      points: [], diameterMm: diameter, widthMm: diameter, heightMm: diameter,
      xMm: finiteNumber(hole.xMm, 0), yMm: finiteNumber(hole.yMm, 0),
      areaMm2: Math.PI * (diameter / 2) ** 2,
    })
  }
  return openings
}

function openingSizeLabel(opening) {
  if (opening.shape === 'circle') return 'Φ' + formatMm(opening.diameterMm, 2)
  if (opening.widthMm > 0 && opening.heightMm > 0) {
    return formatMm(opening.widthMm, 1) + '×' + formatMm(opening.heightMm, 1)
  }
  const xs = opening.points.map((point) => point[0])
  const ys = opening.points.map((point) => point[1])
  return formatMm(Math.max(...xs) - Math.min(...xs), 1) + '×' + formatMm(Math.max(...ys) - Math.min(...ys), 1)
}

function mapOpeningPoints(mapper, points, rotate = false, feedOffset = 0) {
  return (points || []).map(([x, y]) => mapOpeningCenter(mapper, x, y, rotate, feedOffset))
}

function mapOpeningCenter(mapper, xMm, yMm, rotate = false, feedOffset = 0) {
  let x = finiteNumber(xMm)
  let y = finiteNumber(yMm)
  return rotate ? mapPoint(mapper, -y + feedOffset, x) : mapPoint(mapper, x + feedOffset, y)
}

function drawOpeningsJs(sheet, mapper, openings, rotate = false, feedOffset = 0, leaders = 0) {
  let drawn = 0
  const counts = new Map()
  for (const opening of openings || []) {
    if (opening.shape === 'circle') counts.set(opening.diameterMm, (counts.get(opening.diameterMm) || 0) + 1)
  }
  for (const opening of openings || []) {
    if (opening.shape === 'circle') {
      const center = mapOpeningCenter(mapper, opening.xMm, opening.yMm, rotate, feedOffset)
      const radius = Math.max(0.3, opening.diameterMm / 2 * mapper.scale)
      sheet.circle('PUNCH', center[0], center[1], radius)
      const count = counts.get(opening.diameterMm)
      if (leaders > 0 && count) {
        counts.delete(opening.diameterMm)
        leaders -= 1
        sheet.leader([center[0] + radius * 0.6, center[1] + radius * 0.6],
          [center[0] + 9, center[1] + 9], [center[0] + 20, center[1] + 14],
          (count > 1 ? count + '×' : '') + openingSizeLabel(opening))
      }
    } else {
      const mapped = mapOpeningPoints(mapper, opening.points, rotate, feedOffset)
      if (mapped.length >= 3) {
        sheet.polyline('PUNCH', mapped, true)
        if (leaders > 0) {
          leaders -= 1
          const centerX = mapped.reduce((sum, point) => sum + point[0], 0) / mapped.length
          const centerY = mapped.reduce((sum, point) => sum + point[1], 0) / mapped.length
          sheet.leader([centerX, centerY], [centerX + 7, centerY + 6],
            [centerX + 15, centerY + 7], String(opening.name) + ' ' + openingSizeLabel(opening))
        }
      }
    }
    drawn += 1
  }
  return drawn
}

function buildContext(input, warnings) {
  const design = input.design && typeof input.design === 'object' ? input.design : {}
  const analysis = input.analysis && typeof input.analysis === 'object' ? input.analysis : {}
  const options = input.options && typeof input.options === 'object' ? input.options : {}
  const part = design.part && typeof design.part === 'object' ? design.part : {}
  const product = analysis.product && typeof analysis.product === 'object' ? analysis.product : {}
  const layout = layoutFromDesign(design, analysis, warnings)
  const precision = TOLERANCE_BANDS[options.precision] ? options.precision : 'standard'
  const tolerance = TOLERANCE_BANDS[precision]
  const outline = Array.isArray(product.outline) && product.outline.length >= 3
    ? product.outline.map((point) => [finiteNumber(point[0]), finiteNumber(point[1])])
    : [[-finiteNumber(part.blankLengthMm, 180) / 2, -finiteNumber(part.blankWidthMm, 95) / 2],
      [finiteNumber(part.blankLengthMm, 180) / 2, -finiteNumber(part.blankWidthMm, 95) / 2],
      [finiteNumber(part.blankLengthMm, 180) / 2, finiteNumber(part.blankWidthMm, 95) / 2],
      [-finiteNumber(part.blankLengthMm, 180) / 2, finiteNumber(part.blankWidthMm, 95) / 2]]
  const bounds = polygonBounds(outline)
  const blankLength = bounds.maxX - bounds.minX
  const blankWidth = bounds.maxY - bounds.minY
  const holes = Array.isArray(product.holes) ? product.holes.filter((hole) => finiteNumber(hole.diameterMm, 0) > 0.2) : []
  const punches = Array.isArray(design.punches) ? design.punches : []
  const standardParts = Array.isArray(design.standardParts) ? design.standardParts : []
  const strip = design.strip && typeof design.strip === 'object' ? design.strip : {}
  const thickness = Math.max(0.2, finiteNumber(part.thicknessMm, finiteNumber(product.thicknessMm, 1.5)))
  const edge = positive(strip.edgeMm, Math.max(3, roundNumber(thickness * 2, 1)))
  const bridge = positive(strip.bridgeMm, Math.max(3, roundNumber(thickness * 2, 1)))
  const mode = ['none', 'single-row', 'double-row'].includes(String(strip.mode)) ? String(strip.mode) : 'none'
  const stripWidth = positive(strip.widthMm, blankWidth + 2 * edge)
  const pitch = positive(strip.pitchMm, blankLength + bridge)
  const stripStages = Array.isArray(strip.stages) ? strip.stages.length : 0
  const stationCount = Math.round(finiteNumber(
    stripStages || (design.processPlan && design.processPlan.stationCount) || 0, 0))
  const stages = mode === 'none' ? 1 : Math.max(1, Math.min(6, stationCount || 3))
  // 细长件长边横跨条宽、短边沿送料方向步进
  const rotate = strip.rotationDeg == null ? Math.abs(pitch - bridge - blankWidth) < Math.abs(pitch - bridge - blankLength)
    : strip.rotationDeg === 90
  const feedSize = rotate ? blankWidth : blankLength
  const crossSize = rotate ? blankLength : blankWidth
  const openings = normalizeOpenings(product, holes)
  const profileOpenings = openings.filter((item) => item.shape !== 'circle')
  const profilePunches = punches.filter((punch) => String(punch.kind) === 'profile')
  let utilization = finiteNumber(strip.utilizationPct, 0)
  if (utilization <= 0) utilization = roundNumber(polygonArea(outline) / Math.max(1, stripWidth * pitch) * 100, 1)
  const dieBase = design.dieBase && typeof design.dieBase === 'object' ? design.dieBase : {}
  const guideDiameter = positive(dieBase.guidePostDiaMm, 25)
  let guideCount = Math.round(finiteNumber(dieBase.guidePostCount, 2))
  if (guideCount !== 2 && guideCount !== 4) guideCount = 2
  const guideInset = guideDiameter / 2 + 10
  const guides = [[-(layout.widthMm / 2 - guideInset), -(layout.lengthMm / 2 - guideInset)],
    [layout.widthMm / 2 - guideInset, -(layout.lengthMm / 2 - guideInset)]]
  if (guideCount === 4) {
    guides.push([-(layout.widthMm / 2 - guideInset), layout.lengthMm / 2 - guideInset])
    guides.push([layout.widthMm / 2 - guideInset, layout.lengthMm / 2 - guideInset])
  }
  const screwInset = 20
  const screws = [[-(layout.widthMm / 2 - screwInset), layout.lengthMm / 2 - screwInset],
    [layout.widthMm / 2 - screwInset, layout.lengthMm / 2 - screwInset],
    [-layout.widthMm / 4, -(layout.lengthMm / 2 - screwInset)],
    [layout.widthMm / 4, -(layout.lengthMm / 2 - screwInset)]]
  const dowels = [[0, layout.lengthMm / 2 - screwInset], [0, -(layout.lengthMm / 2 - screwInset)]]
  const blankX = blankLength
  const blankY = blankWidth
  const insertWidth = Math.max(blankX + 20, Math.min(blankX + 50, layout.widthMm - 50))
  const insertLength = Math.max(blankY + 20, Math.min(blankY + 50, layout.lengthMm - 50))
  const force = design.force && typeof design.force === 'object' ? design.force : {}
  const press = design.press && typeof design.press === 'object' ? design.press : {}
  return {
    name: String(input.name || part.name || '五金模具方案'),
    design, analysis, options, part, product, layout, tolerance, precision,
    outline, bounds, blankLength, blankWidth, holes, punches, standardParts, strip,
    thickness, edge, bridge, mode, stripWidth, pitch, stages, utilization,
    openings, profileOpenings, profilePunches, rotate, feedSize, crossSize,
    dieBase, guideDiameter, guides, screws, dowels, insertWidth, insertLength, force, press,
    material: String(part.materialName || part.materialId || product.materialHint || 'SPCC 冷轧钢板'),
    drawingNo: 'HM-' + String(input.name || part.name || 'DIE').toUpperCase().replace(/[^0-9A-Z\u4e00-\u9fa5-]+/g, '-').slice(0, 20),
  }
}

function sheetMeta(ctx, sheet) {
  return {
    title: sheet.title,
    drawingNo: ctx.drawingNo + '-' + String(sheet.sheetIndex).padStart(2, '0'),
    company: 'iuniva 五金模具工程',
    designer: 'iuniva',
    checker: '待审',
    process: '待审',
    approver: '待批',
    date: new Date().toISOString().slice(0, 10),
    material: ctx.material,
    weight: formatMm(finiteNumber(ctx.part.weightG, 0) / 1000, 3) + ' kg',
    scale: sheet.scaleLabel,
    sheetTotal: SHEET_DEFS.length,
    sheetIndex: sheet.sheetIndex,
  }
}

function tableHeightOf(columns, rows, rowHeight, headerHeight, heading) {
  const columnsWidth = (columns || []).reduce((sum, column) => sum + finiteNumber(column.width, 20), 0)
  void columnsWidth
  return (heading ? headerHeight : 0) + headerHeight + (rows || []).length * rowHeight
}

function drawTableFitted(sheet, x, yTop, columns, rows, rowHeight, headerHeight, heading, fontSize, maxHeight) {
  let fittedRows = Array.isArray(rows) ? rows.slice() : []
  const totalRowCount = fittedRows.length
  let height = tableHeightOf(columns, fittedRows, rowHeight, headerHeight, heading)
  while (fittedRows.length > 1 && maxHeight != null && height > maxHeight + 0.01) {
    fittedRows.pop()
    height = tableHeightOf(columns, fittedRows, rowHeight, headerHeight, heading)
  }
  if (maxHeight != null && height > maxHeight + 0.01) {
    const headingHeight = heading ? headerHeight : 0
    const room = Math.max(2, maxHeight - headingHeight - headerHeight)
    rowHeight = Math.max(2, room / Math.max(1, fittedRows.length))
    height = tableHeightOf(columns, fittedRows, rowHeight, headerHeight, heading)
  }
  sheet.table(x, yTop, columns, fittedRows, rowHeight, headerHeight, heading, fontSize)
  if (fittedRows.length < totalRowCount) {
    sheet.layoutWarnings = sheet.layoutWarnings || []
    sheet.layoutWarnings.push('表格行数 ' + totalRowCount + ' 超出可用高度，仅绘制前 ' + fittedRows.length + ' 行')
  }
  return height
}

function mapPoint(mapper, x, y) {
  return [mapper.x + (x - mapper.minX) * mapper.scale, mapper.y + (y - mapper.minY) * mapper.scale]
}

function makeMapper(bounds, box, scale) {
  return {
    minX: bounds.minX,
    minY: bounds.minY,
    scale,
    x: box.x + (box.w - (bounds.maxX - bounds.minX) * scale) / 2,
    y: box.y + (box.h - (bounds.maxY - bounds.minY) * scale) / 2,
  }
}

function fitScale(modelWidth, modelHeight, boxWidth, boxHeight) {
  for (const scale of [1, 0.5, 0.4, 0.25, 0.2, 0.1]) {
    if (modelWidth * scale <= boxWidth && modelHeight * scale <= boxHeight) return scale
  }
  return 0.1
}

function buildSheetAssembly(ctx, sheetIndex) {
  const sheet = new Sheet(SHEET_DEFS[0], ctx.drawingNo, sheetIndex)
  const layout = ctx.layout
  const height = layout.heightMm
  const width = layout.widthMm
  const notes = [
    '1. 未注公差参考 ' + ctx.tolerance.label + '，刃口与圆角按零件图复核。',
    '2. 工作件（凹模镶块/凸模）淬火 HRC58-62，刃口粗糙度 ' + ctx.tolerance.working + '。',
    '3. 本模 ' + String(ctx.openings.length) + ' 个开口（' + String(ctx.openings.filter((i) => i.shape === 'circle').length)
      + ' 圆孔 + ' + String(ctx.profileOpenings.length) + ' 异形）在凹模面/排样图/镶块放大图中全部画出。',
    '4. 上下模座、固定板、垫板配作销孔与螺纹孔，装配后导柱导套滑动无卡滞。',
    '5. 落料间隙单边 ' + formatMm(ctx.design.clearance && ctx.design.clearance.punchingMm, 3) + ' mm，试模后按断面质量微调。',
    '6. 装配后总装高度 ' + formatMm(height, 1) + ' mm，压力机装模高度校核通过前不得试冲。',
    '7. 示意图纸为参数化估算，需另行审签。',
  ]
  sheet.prepareTemplate(notes, '技术要求', 2.1)
  sheet.drawFrame()
  const content = sheet.content
  const gap = 8
  const rightWidth = Math.min(230, Math.max(160, content.w * 0.35))
  const rightX = content.x + content.w - rightWidth
  const leftWidth = content.w - rightWidth - gap
  const rows = []
  for (const plate of layout.plates) {
    rows.push([String(rows.length + 1), plate.name, formatMm(plate.thickness) + ' mm', '1', plate.material])
  }
  for (const punch of ctx.punches) {
    const kind = String(punch.kind)
    const spec = kind === 'blank' ? '按展开轮廓'
      : (kind === 'profile' ? openingSizeLabel({
        shape: punch.shape || 'polygon', diameterMm: 0,
        widthMm: finiteNumber(punch.widthMm, 0), heightMm: finiteNumber(punch.heightMm, 0),
        points: Array.isArray(punch.pointsMm) ? punch.pointsMm : [],
      }) : 'Φ' + formatMm(punch.diameterMm, 1))
    const name = kind === 'profile'
      ? '异形冲头 ' + String(punch.shape || '') : (punch.name || '冲头')
    rows.push([String(rows.length + 1), name, spec,
      String(finiteNumber(punch.quantity, 1)), String(punch.materialId || 'Cr12MoV')])
  }
  for (const part of ctx.standardParts.slice(0, 8)) {
    rows.push([String(rows.length + 1), part.name || '标准件', part.spec || '', String(finiteNumber(part.quantity, 1)), '外购'])
  }
  const bomColumns = [
    { title: '序号', width: 10, align: 'middle' },
    { title: '名称', width: 42 },
    { title: '规格', width: 40 },
    { title: '数量', width: 12, align: 'middle' },
    { title: '材料', width: 28 },
  ]
  const bomRows = rows.slice(0, 16)
  const forceRows = [
    ['冲裁力', formatMm(ctx.force.shearingKn, 1) + ' kN'],
    ['卸料力', formatMm(ctx.force.strippingKn, 1) + ' kN'],
    ['总冲压力', formatMm(ctx.force.totalKn, 1) + ' kN'],
    ['压力机', String(ctx.press.model || '') + ' / ' + formatMm(ctx.press.tonnageT, 0) + ' T'],
    ['闭合高度', formatMm(height, 1) + ' mm'],
  ]
  const forceColumns = [{ title: '项目', width: 58 }, { title: '数值', width: 66, align: 'middle' }]
  const bomHeight = tableHeightOf(bomColumns, bomRows, 4.6, 6, '明细表 / BOM')
  const forceHeight = tableHeightOf(forceColumns, forceRows, 5, 6, '冲压力与设备')
  const topBoxHeight = Math.max(120, content.h - 14 - bomHeight - forceHeight - gap * 2)
  const topBox = { x: rightX, y: content.top - topBoxHeight, w: rightWidth, h: topBoxHeight }
  const frontBox = { x: content.x + 16, y: content.bottom + 16, w: Math.max(160, leftWidth - 24), h: Math.max(120, content.h - 20) }
  const scale = fitScale(width, height, frontBox.w - 40, frontBox.h - 40)
  const offsetX = frontBox.x + (frontBox.w - width * scale) / 2
  const offsetY = frontBox.y + 20
  const front = { minX: -width / 2, minY: 0, scale, x: offsetX, y: offsetY }
  // 剖视：每块板矩形 + 45° 剖面线
  for (const plate of layout.plates) {
    const corner = mapPoint(front, -plate.w / 2, plate.z0)
    sheet.rect('OUTLINE', corner[0], corner[1], plate.w * scale, plate.thickness * scale)
    sheet.hatch([[[corner[0], corner[1]], [corner[0] + plate.w * scale, corner[1]],
      [corner[0] + plate.w * scale, corner[1] + plate.thickness * scale],
      [corner[0], corner[1] + plate.thickness * scale]]], plate.id === 'die-plate' ? 2.6 : 3.2)
  }
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  if (diePlate) {
    const stripCorner = mapPoint(front, -width / 2 + 30, diePlate.z1)
    sheet.rect('STRIP', stripCorner[0], stripCorner[1], (width - 60) * scale, layout.materialThicknessMm * scale)
    const edge = stripCorner[0] + (width - 60) * scale
    const above = offsetY + height * scale + 10
    sheet.leader([edge, stripCorner[1] + layout.materialThicknessMm * scale / 2],
      [edge - 8, above], [edge - 14, above], '条料 t=' + formatMm(layout.materialThicknessMm, 2), 2.5)
  }
  // 冲头与导向件
  for (const [index, point] of ctx.guides.entries()) {
    const bottom = mapPoint(front, point[0], 5)
    const top = mapPoint(front, point[0], height - 8)
    sheet.line('CENTER', bottom[0], bottom[1], top[0], top[1])
    if (index === 0) {
      const above = offsetY + height * scale + 5
      sheet.leader(top, [top[0] - 4, above], [top[0] - 8, above], '导柱', 2.5)
    }
  }
  for (const punch of ctx.punches) {
    if (String(punch.kind) === 'blank') {
      const corner = mapPoint(front, -ctx.blankLength / 2, diePlate ? diePlate.z1 : 0)
      const retainer = layout.plates.find((plate) => plate.id === 'punch-retainer')
      const topZ = retainer ? retainer.z1 : height
      sheet.rect('PUNCH', corner[0], corner[1], ctx.blankLength * scale, (topZ - (diePlate ? diePlate.z1 : 0)) * scale)
      const above = offsetY + height * scale + 10
      sheet.leader([corner[0], offsetY + topZ * scale],
        [corner[0] - 8, above], [corner[0] - 14, above], '落料凸模', 2.5)
    } else {
      const diameter = finiteNumber(punch.diameterMm, 8)
      const z0 = diePlate ? diePlate.z1 : 0
      const retainer = layout.plates.find((plate) => plate.id === 'punch-retainer')
      const z1 = retainer ? retainer.z1 : height
      const bottom = mapPoint(front, finiteNumber(punch.xMm), z0)
      const top = mapPoint(front, finiteNumber(punch.xMm), z1)
      sheet.line('PUNCH', bottom[0], bottom[1], top[0], top[1])
      void diameter
    }
  }
  sheet.dimV(mapPoint(front, 0, 0)[1], mapPoint(front, 0, height)[1], frontBox.x - 6, frontBox.x + 2, height, '闭合高度 ' + formatMm(height, 1))
  for (const plate of layout.plates) {
    const bottom = mapPoint(front, -width / 2, plate.z0)
    const top = mapPoint(front, -width / 2, plate.z1)
    sheet.dimV(bottom[1], top[1], frontBox.x + 2, frontBox.x + 8, plate.thickness)
  }
  sheet.dimH(mapPoint(front, -width / 2, 0)[0], mapPoint(front, width / 2, 0)[0],
    frontBox.y + 4, frontBox.y + 10, width, '模架宽 ' + formatMm(width, 1))
  sheet.text('TEXT', frontBox.x + frontBox.w / 2, frontBox.y - 4, 'A-A 剖视', 3.4, 'middle', true)
  sheet.text('TEXT', frontBox.x + frontBox.w / 2, frontBox.y - 9, '剖切位置：模具中心，向右看', 2.2, 'middle')
  sheet.text('TEXT', frontBox.x - 2, frontBox.y + 6, '下模座底面 Z=0', 2.2)

  // 俯视
  const topScale = fitScale(width, layout.lengthMm, topBox.w - 20, topBox.h - 36)
  const top = makeMapper({ minX: -width / 2, minY: -layout.lengthMm / 2, maxX: width / 2, maxY: layout.lengthMm / 2 },
    { x: topBox.x, y: topBox.y + 19, w: topBox.w, h: topBox.h - 31 }, topScale)
  const topCorner = mapPoint(top, -width / 2, -layout.lengthMm / 2)
  sheet.rect('OUTLINE', topCorner[0], topCorner[1], width * topScale, layout.lengthMm * topScale)
  const insertCorner = mapPoint(top, -ctx.insertWidth / 2, -ctx.insertLength / 2)
  sheet.rect('OUTLINE', insertCorner[0], insertCorner[1], ctx.insertWidth * topScale, ctx.insertLength * topScale)
  const openingPoints = ctx.outline.map((point) => mapPoint(top, point[0], point[1]))
  sheet.polyline('PUNCH', openingPoints, true)
  for (const point of ctx.guides) {
    const center = mapPoint(top, point[0], point[1])
    sheet.circle('OUTLINE', center[0], center[1], Math.max(0.6, ctx.guideDiameter / 2 * topScale))
    sheet.line('CENTER', center[0] - 3, center[1], center[0] + 3, center[1])
    sheet.line('CENTER', center[0], center[1] - 3, center[0], center[1] + 3)
  }
  drawOpeningsJs(sheet, top, ctx.openings, false, 0, 2)
  sheet.dimH(topCorner[0], topCorner[0] + width * topScale, topBox.y + 4, topBox.y + 8, width, '模架宽 ' + formatMm(width, 1))
  sheet.dimV(topCorner[1], topCorner[1] + layout.lengthMm * topScale, topBox.x + topBox.w - 4,
    topBox.x + topBox.w - 10, layout.lengthMm, '模架长 ' + formatMm(layout.lengthMm, 1))
  if (ctx.guides.length >= 2) {
    const first = mapPoint(top, ctx.guides[0][0], ctx.guides[0][1])
    const second = mapPoint(top, ctx.guides[1][0], ctx.guides[1][1])
    sheet.dimH(first[0], second[0], topCorner[1] - 6, first[1] - 3,
      Math.abs(ctx.guides[1][0] - ctx.guides[0][0]), '导柱距 ' + formatMm(Math.abs(ctx.guides[1][0] - ctx.guides[0][0]), 1))
  }
  sheet.text('TEXT', topBox.x + topBox.w / 2, topBox.y - 4, '俯视图', 3.4, 'middle', true)
  sheet.text('TEXT', topBox.x + topBox.w / 2, topBox.y - 9,
    '凹模面：镶件框 / 落料口 / ' + String(ctx.openings.length) + ' 处开口（圆孔 + 异形）/ 导柱', 2.2, 'middle')

  const bomYTop = topBox.y - 14 - gap
  const bomDrawn = drawTableFitted(sheet, rightX, bomYTop, bomColumns, bomRows, 4.6, 6, '明细表 / BOM', 2.2,
    Math.max(40, bomYTop - content.bottom - forceHeight - gap))
  const forceYTop = bomYTop - bomDrawn - gap
  drawTableFitted(sheet, rightX, forceYTop, forceColumns, forceRows, 5, 6, '冲压力与设备', 2.2,
    Math.max(20, forceYTop - content.bottom))
  sheet.drawTemplateNotes(notes, '技术要求', 2.1)
  sheet.drawTitleBlock(sheetMeta(ctx, sheet))
  return sheet
}


function buildSheetStrip(ctx, sheetIndex) {
  const sheet = new Sheet(SHEET_DEFS[1], ctx.drawingNo, sheetIndex)
  const layout = ctx.layout
  const circleCount = ctx.openings.filter((item) => item.shape === 'circle').length
  const profileCount = ctx.openings.length - circleCount
  const notes = [
    ctx.mode === 'none' ? '1. 单件备料按毛坯外形加经验余量估算，按工艺卡复核。' : '1. 复核可用卷宽、轧制纹向和送料方向。图中各工位仅供排布核对。',
    '2. 搭边与边距按板厚 ' + formatMm(ctx.thickness, 2) + ' mm 取经验值。',
    '3. 每件共 ' + String(ctx.openings.length) + ' 个开口，'
      + String(circleCount) + ' 个圆孔 + ' + String(profileCount) + ' 个异形/长槽/矩形端子口。',
    ctx.mode === 'none' ? '4. 本图不指定连续模步距。' : '4. 导正销孔、侧刃及各工位冲裁顺序另行设计。',
    '5. 材料利用率为几何估算，不含头尾料与废料带。',
  ]
  sheet.prepareTemplate(notes, '排样说明', 2)
  sheet.drawFrame()
  const content = sheet.content
  const rowCount = ctx.mode === 'double-row' ? 2 : 1
  const spacing = ctx.crossSize + ctx.bridge
  const rowCenters = rowCount === 2 ? [-spacing / 2, spacing / 2] : [0]
  const density = positive(ctx.design.material?.densityGCm3, positive(ctx.product.densityGCm3, 7.85))
  const per1000 = positive(ctx.design.strip?.materialWeightPer1000Kg, ctx.stripWidth * ctx.pitch * ctx.thickness * density / (1000 * rowCount))
  const rows = [
    ['排样方式', ctx.mode === 'none' ? '单件排样' : (ctx.mode === 'double-row' ? '双排' : '单排')],
    [ctx.mode === 'none' ? '备料宽度' : '条料宽度', formatMm(ctx.stripWidth, 1) + ' mm'],
    [ctx.mode === 'none' ? '备料长度' : '步距', formatMm(ctx.pitch, 1) + ' mm'],
    ['搭边 / 边距', formatMm(ctx.bridge, 2) + ' / ' + formatMm(ctx.edge, 2) + ' mm'],
    ['材料利用率', formatMm(ctx.utilization, 1) + ' %'],
    ['每千件条料重量', formatMm(per1000, 1) + ' kg'],
    ['开口总数（圆 / 异形）', String(circleCount) + ' / ' + String(profileCount)
      + '（共 ' + String(ctx.openings.length) + '）'],
    ['工位数', String(ctx.stages)],
    ['模具类型', String((ctx.design.dieType && ctx.design.dieType.name) || '复合模')],
  ]
  const tableColumns = [{ title: '项目', width: 68 }, { title: '数值', width: 62, align: 'middle' }]
  const tableH = tableHeightOf(tableColumns, rows, 5, 6, '排样参数')
  const tableTopY = content.y + tableH
  const box = {
    x: content.x + 10,
    y: tableTopY + 16,
    w: Math.max(120, content.w - 20),
    h: Math.max(60, content.top - (tableTopY + 16) - 4),
  }
  const stripLeft = -ctx.pitch / 2
  const stripRight = ctx.pitch * (ctx.stages - 1) + ctx.pitch / 2
  const bounds = { minX: stripLeft - 8, maxX: stripRight + 8, minY: -ctx.stripWidth / 2 - 8, maxY: ctx.stripWidth / 2 + 8 }
  const scale = fitScale(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY, box.w - 40, box.h - 30)
  const mapper = makeMapper(bounds, box, scale)
  const corner = mapPoint(mapper, stripLeft, -ctx.stripWidth / 2)
  sheet.rect('STRIP', corner[0], corner[1], (stripRight - stripLeft) * scale, ctx.stripWidth * scale)
  for (let stage = 0; stage < ctx.stages; stage += 1) {
    const centerX = stage * ctx.pitch
    for (const offset of rowCenters) {
      const row = { ...mapper, y: mapper.y + offset * scale }
      sheet.polyline('OUTLINE', mapOpeningPoints(row, ctx.outline, ctx.rotate, centerX), true)
      drawOpeningsJs(sheet, row, ctx.openings, ctx.rotate, centerX, stage === 0 && offset === rowCenters[0] ? 2 : 0)
      const center = mapPoint(row, centerX, 0)
      sheet.line('CENTER', center[0] - 4, center[1], center[0] + 4, center[1])
      sheet.line('CENTER', center[0], center[1] - 4, center[0], center[1] + 4)
    }
    sheet.text('TEXT', mapPoint(mapper, centerX, ctx.stripWidth / 2)[0],
      mapPoint(mapper, centerX, ctx.stripWidth / 2)[1] + 3, ctx.mode === 'none' ? '单件' : '工位 ' + (stage + 1), 2.1, 'middle', true)
  }
  for (let stage = 0; stage + 1 < ctx.stages; stage += 1) {
    const x = ctx.pitch * (stage + 1) - ctx.pitch / 2
    const bottom = mapPoint(mapper, x, -ctx.stripWidth / 2)
    const top = mapPoint(mapper, x, ctx.stripWidth / 2)
    sheet.line('HIDDEN', bottom[0], bottom[1], top[0], top[1])
  }
  sheet.dimH(mapPoint(mapper, stripLeft, 0)[0], mapPoint(mapper, stripLeft + ctx.pitch, 0)[0],
    mapPoint(mapper, 0, -ctx.stripWidth / 2)[1] - 12, mapPoint(mapper, 0, -ctx.stripWidth / 2)[1] - 3,
    ctx.pitch, (ctx.mode === 'none' ? '备料长 ' : '步距 ') + formatMm(ctx.pitch, 1))
  sheet.dimH(mapPoint(mapper, -ctx.feedSize / 2, 0)[0], mapPoint(mapper, ctx.feedSize / 2, 0)[0],
    mapPoint(mapper, 0, ctx.stripWidth / 2)[1] + 10, mapPoint(mapper, 0, ctx.stripWidth / 2)[1] + 3,
    ctx.feedSize, '毛坯 X ' + formatMm(ctx.feedSize, 1))
  sheet.dimV(mapPoint(mapper, 0, rowCenters[0] - ctx.crossSize / 2)[1], mapPoint(mapper, 0, rowCenters[0] + ctx.crossSize / 2)[1],
    mapPoint(mapper, stripLeft, 0)[0] - 6, mapPoint(mapper, stripLeft, 0)[0],
    ctx.crossSize, '毛坯 Y ' + formatMm(ctx.crossSize, 1))
  sheet.dimV(mapPoint(mapper, stripLeft, -ctx.stripWidth / 2)[1], mapPoint(mapper, stripLeft, ctx.stripWidth / 2)[1],
    corner[0] - 18, corner[0], ctx.stripWidth, (ctx.mode === 'none' ? '备料宽 ' : '条宽 ') + formatMm(ctx.stripWidth, 1))
  sheet.dimV(mapPoint(mapper, stripLeft, -ctx.stripWidth / 2)[1],
    mapPoint(mapper, stripLeft, -ctx.stripWidth / 2 + ctx.edge)[1], corner[0] - 30, corner[0],
    ctx.edge, '边距 ' + formatMm(ctx.edge, 2))
  sheet.text('TEXT', box.x + box.w / 2, box.y - 4, '排样图 1:' + formatMm(1 / scale, 2), 3.4, 'middle', true)
  sheet.text('TEXT', box.x + box.w / 2, box.y - 9,
    (ctx.mode === 'none' ? '单件备料估算' : (ctx.mode === 'double-row' ? '双排' : '单排'))
    + ' · ' + String(ctx.stages) + ' 工位 · 开口 ' + String(circleCount) + ' 圆 + '
    + String(profileCount) + ' 异形' + (ctx.rotate ? ' · 逆时针 90°' : ''), 2.2, 'middle')
  drawTableFitted(sheet, content.x, tableTopY, tableColumns, rows, 5, 6, '排样参数', 2.4, tableH)
  sheet.drawTemplateNotes(notes, '排样说明', 2)
  sheet.drawTitleBlock(sheetMeta(ctx, sheet))
  return sheet
}


function buildSheetPunchDiePlate(ctx, sheetIndex) {
  const sheet = new Sheet(SHEET_DEFS[2], ctx.drawingNo, sheetIndex)
  const notes = [
    '1. 固定板与凹模板的销孔、螺纹孔配作，装配后同钻铰。',
    '2. 冲孔凸模与固定板配合 ' + ctx.tolerance.fit + '；凹模镶块与凹模板框配合 H7/m6。',
    '3. 凹模刃口与落料凸模单边间隙 ' + formatMm(ctx.design.clearance && ctx.design.clearance.punchingMm, 3) + ' mm。',
    '4. 孔位坐标以模具中心为原点，X 向右、Y 向上（俯视）。',
  ]
  sheet.prepareTemplate(notes, '加工与配作要求', 2)
  sheet.drawFrame()
  const content = sheet.content
  const layout = ctx.layout
  const retainer = layout.plates.find((plate) => plate.id === 'punch-retainer')
  const diePlate = layout.plates.find((plate) => plate.id === 'die-plate')
  const width = layout.widthMm
  const length = layout.lengthMm
  const gap = 8
  const rightW = Math.min(190, Math.max(150, content.w * 0.34))
  const rightX = content.x + content.w - rightW
  const leftW = content.w - rightW - 10
  const innerX = content.x + 8
  const colW = Math.max(100, (leftW - 24) / 2)
  const topBoxY = content.top - 2 - 140
  const leftBox = { x: innerX, y: topBoxY, w: colW, h: 140 }
  const rightBox = { x: innerX + colW + 8, y: topBoxY, w: colW, h: 140 }
  const leftScale = fitScale(width, length, leftBox.w - 20, leftBox.h - 30)
  const left = makeMapper({ minX: -width / 2, minY: -length / 2, maxX: width / 2, maxY: length / 2 },
    { x: leftBox.x, y: leftBox.y + 8, w: leftBox.w, h: leftBox.h - 24 }, leftScale)
  // 凸模固定板：外形 + 落料凸模让位框 + 冲孔位置 + 导柱/螺钉/销钉
  const leftCorner = mapPoint(left, -width / 2, -length / 2)
  sheet.rect('OUTLINE', leftCorner[0], leftCorner[1], width * leftScale, length * leftScale)
  const pocketCorner = mapPoint(left, -ctx.blankLength / 2, -ctx.blankWidth / 2)
  sheet.rect('PUNCH', pocketCorner[0], pocketCorner[1], ctx.blankLength * leftScale, ctx.blankWidth * leftScale)
  for (const point of ctx.guides) {
    const center = mapPoint(left, point[0], point[1])
    sheet.circle('OUTLINE', center[0], center[1], Math.max(0.6, ctx.guideDiameter / 2 * leftScale))
    sheet.line('CENTER', center[0] - 3, center[1], center[0] + 3, center[1])
    sheet.line('CENTER', center[0], center[1] - 3, center[0], center[1] + 3)
  }
  for (const point of ctx.screws) {
    const center = mapPoint(left, point[0], point[1])
    sheet.circle('HIDDEN', center[0], center[1], Math.max(0.5, 9 * leftScale))
  }
  for (const point of ctx.dowels) {
    const center = mapPoint(left, point[0], point[1])
    sheet.circle('CENTER', center[0], center[1], Math.max(0.4, 4 * leftScale))
  }
  for (const hole of ctx.holes) {
    const center = mapPoint(left, finiteNumber(hole.xMm), finiteNumber(hole.yMm))
    sheet.circle('PUNCH', center[0], center[1], Math.max(0.4, finiteNumber(hole.diameterMm) / 2 * leftScale))
    sheet.line('CENTER', center[0] - 2.4, center[1], center[0] + 2.4, center[1])
    sheet.line('CENTER', center[0], center[1] - 2.4, center[0], center[1] + 2.4)
    // 孔径引线朝板件内侧引出，避免压到外侧板宽/板长尺寸线
    const holeDx = center[0] > (leftBox.x + leftBox.w / 2) ? -1 : 1
    const holeDy = center[1] > (leftBox.y + leftBox.h / 2) ? -1 : 1
    sheet.leader([center[0] + 2.4 * holeDx, center[1] + 2.4 * holeDy],
      [center[0] + 10 * holeDx, center[1] + 10 * holeDy],
      [center[0] + 18 * holeDx, center[1] + 14 * holeDy], 'Φ' + formatMm(hole.diameterMm, 1))
  }
  drawOpeningsJs(sheet, left, ctx.profileOpenings, false, 0, 0)
  sheet.dimH(leftCorner[0], leftCorner[0] + width * leftScale, leftBox.y + 6, leftBox.y + 12, width, '板宽 ' + formatMm(width, 1))
  sheet.dimV(leftCorner[1], leftCorner[1] + length * leftScale, leftBox.x - 6, leftBox.x, length, '板长 ' + formatMm(length, 1))
  sheet.text('TEXT', leftBox.x, leftBox.y + leftBox.h - 4, '凸模固定板 t=' + formatMm(retainer ? retainer.thickness : 22, 1) + ' mm', 2.2)
  // 凹模板：外形 + 镶件框 + 落料口 + 冲孔 + 导柱
  const rightScale = fitScale(width, length, rightBox.w - 20, rightBox.h - 30)
  const right = makeMapper({ minX: -width / 2, minY: -length / 2, maxX: width / 2, maxY: length / 2 },
    { x: rightBox.x, y: rightBox.y + 8, w: rightBox.w, h: rightBox.h - 24 }, rightScale)
  const rightCorner = mapPoint(right, -width / 2, -length / 2)
  sheet.rect('OUTLINE', rightCorner[0], rightCorner[1], width * rightScale, length * rightScale)
  const insertCorner = mapPoint(right, -ctx.insertWidth / 2, -ctx.insertLength / 2)
  sheet.rect('OUTLINE', insertCorner[0], insertCorner[1], ctx.insertWidth * rightScale, ctx.insertLength * rightScale)
  const opening = ctx.outline.map((point) => mapPoint(right, point[0], point[1]))
  sheet.polyline('PUNCH', opening, true)
  drawOpeningsJs(sheet, right, ctx.openings, false, 0, 0)
  for (const point of ctx.guides) {
    const center = mapPoint(right, point[0], point[1])
    sheet.circle('OUTLINE', center[0], center[1], Math.max(0.6, ctx.guideDiameter / 2 * rightScale))
  }
  sheet.dimH(rightCorner[0], rightCorner[0] + width * rightScale, rightBox.y + 6, rightBox.y + 12, width, '板宽 ' + formatMm(width, 1))
  sheet.dimH(insertCorner[0], insertCorner[0] + ctx.insertWidth * rightScale,
    insertCorner[1] - 8, insertCorner[1] - 3, ctx.insertWidth, '镶件宽 ' + formatMm(ctx.insertWidth, 1))
  // 视图缩小时将镶件尺寸移到模板外，避免文字压住外框。
  const insertLengthX = insertCorner[0] - rightCorner[0] >= 16 ? insertCorner[0] - 8 : rightCorner[0] - 8
  sheet.dimV(insertCorner[1], insertCorner[1] + ctx.insertLength * rightScale,
    insertLengthX, insertCorner[0], ctx.insertLength, '镶件长 ' + formatMm(ctx.insertLength, 1))
  sheet.text('TEXT', rightBox.x, rightBox.y + rightBox.h - 4, '凹模板 t=' + formatMm(diePlate ? diePlate.thickness : 25, 1) + ' mm', 2.2)
  // 凹模镶块放大视图：全部开口（落料口 + 圆孔 + 异形）
  const insertBox = {
    x: innerX,
    y: content.bottom + 12,
    w: Math.max(140, leftW - 8),
    h: Math.max(80, topBoxY - gap - (content.bottom + 12)),
  }
  const insertScale = fitScale(ctx.insertWidth, ctx.insertLength, insertBox.w - 24, insertBox.h - 26)
  const insertMapper = makeMapper({ minX: -ctx.insertWidth / 2, minY: -ctx.insertLength / 2,
    maxX: ctx.insertWidth / 2, maxY: ctx.insertLength / 2 },
  { x: insertBox.x, y: insertBox.y + 6, w: insertBox.w, h: insertBox.h - 12 }, insertScale)
  const insertCorner2 = mapPoint(insertMapper, -ctx.insertWidth / 2, -ctx.insertLength / 2)
  sheet.rect('OUTLINE', insertCorner2[0], insertCorner2[1],
    ctx.insertWidth * insertScale, ctx.insertLength * insertScale)
  const blankOpening = ctx.outline.map((point) => mapPoint(insertMapper, point[0], point[1]))
  sheet.polyline('PUNCH', blankOpening, true)
  drawOpeningsJs(sheet, insertMapper, ctx.openings, false, 0, 2)
  sheet.dimH(insertCorner2[0], insertCorner2[0] + ctx.insertWidth * insertScale,
    insertBox.y + insertBox.h - 2, insertBox.y + insertBox.h - 7, ctx.insertWidth,
    '镶件宽 ' + formatMm(ctx.insertWidth, 1))
  sheet.dimV(insertCorner2[1], insertCorner2[1] + ctx.insertLength * insertScale,
    insertBox.x - 6, insertBox.x, ctx.insertLength, '镶件长 ' + formatMm(ctx.insertLength, 1))
  sheet.text('TEXT', insertBox.x + insertBox.w / 2, insertBox.y - 4,
    '凹模镶块顶面全部开口（' + String(ctx.openings.length) + ' 处）', 2.9, 'middle', true)
  // 开口明细表（圆孔分组 + 全部异形）
  const openingRows = []
  const circleGroups = {}
  for (const item of ctx.openings) {
    if (item.shape !== 'circle') continue
    const key = roundNumber(item.diameterMm, 2)
    circleGroups[key] = (circleGroups[key] || 0) + 1
  }
  for (const diameter of Object.keys(circleGroups).map(Number).sort((a, b) => a - b)) {
    openingRows.push(['圆孔', 'Φ' + formatMm(diameter, 2), String(circleGroups[diameter]), '冲孔'])
  }
  for (const item of ctx.profileOpenings) {
    openingRows.push([String(item.name), openingSizeLabel(item), '1', String(item.shape)])
  }
  let tableY = content.top
  if (openingRows.length) {
    const openingColumns = [
      { title: '类型', width: 52 },
      { title: '尺寸 mm', width: 56, align: 'middle' },
      { title: '数量', width: 18, align: 'middle' },
      { title: '工序', width: 40, align: 'middle' },
    ]
    const rows = openingRows.slice(0, 10)
    const openingHeight = drawTableFitted(sheet, rightX, tableY, openingColumns, rows, 4.8, 6, '镶块开口明细', 2.1,
      Math.max(30, content.h * 0.55))
    tableY -= openingHeight + gap
  }
  const fitColumns = [{ title: '配合 / 项目', width: 46 }, { title: '规格', width: 48 }, { title: '公差 / 要求', width: 54 }]
  drawTableFitted(sheet, rightX, tableY, fitColumns, [
    ['导柱 / 导套', 'Φ' + formatMm(ctx.guideDiameter, 1), ctx.tolerance.fit],
    ['销钉 / 销孔', 'Φ8', 'H7/m6（过渡）'],
    ['冲头 / 固定板', 'Φ' + formatMm(ctx.holes.length ? ctx.holes[0].diameterMm : 8, 1), 'H7/h6'],
    ['落料间隙', '单边 ' + formatMm(ctx.design.clearance && ctx.design.clearance.punchingMm, 3), '试模修正'],
    ['刃口粗糙度', '—', ctx.tolerance.working],
  ], 5, 6, '配合与公差', 2.2, Math.max(24, tableY - content.bottom))
  sheet.drawTemplateNotes(notes, '加工与配作要求', 2)
  sheet.drawTitleBlock(sheetMeta(ctx, sheet))
  return sheet
}


function buildSheetPartsDetail(ctx, sheetIndex) {
  const sheet = new Sheet(SHEET_DEFS[3], ctx.drawingNo, sheetIndex)
  const notes = [
    '1. 未注公差按 ' + ctx.tolerance.label + '；未注表面粗糙度 ' + ctx.tolerance.roughness + '。',
    '2. 工作件（凸模、凹模镶块）淬火 HRC58-62；垫板 HRC28-32；上下模座正火。',
    '3. 装配后导柱导套滑动配合无卡滞，卸料板高出凹模面 ' + formatMm(ctx.layout.materialThicknessMm, 2) + ' mm。',
    '4. 试模 ' + String(finiteNumber(ctx.options.tryoutRuns, 2)) + ' 轮，首件检查毛刺、断面质量与孔位。',
    '5. 本图为参数化工程图，尺寸为参考尺寸，不是经审签的正式模具图纸。',
    '6. 能力边界：无冲压仿真、无真实试模数据、无 GD&T 公差分配与 CAM 刀路。',
  ]
  sheet.prepareTemplate(notes, '技术要求与能力边界', 2.2)
  sheet.drawFrame()
  const content = sheet.content
  const gap = 8
  const leftW = Math.min(250, Math.max(200, content.w * 0.45))
  const rightX = content.x + leftW + gap
  const rightW = content.w - leftW - gap
  const plateRows = ctx.layout.plates.map((plate, index) => [String(index + 1), plate.name,
    formatMm(plate.thickness, 1), formatMm(plate.w, 0) + '×' + formatMm(plate.l, 0), plate.material, '—'])
  const plateColumns = [
    { title: '序号', width: 12, align: 'middle' }, { title: '名称', width: 46 },
    { title: '厚度', width: 22, align: 'middle' }, { title: '外形', width: 56, align: 'middle' },
    { title: '材料', width: 32, align: 'middle' }, { title: '硬度 HRC', width: 30, align: 'middle' },
  ]
  const plateHeight = drawTableFitted(sheet, content.x, content.top, plateColumns, plateRows, 5.2, 6, '模板明细', 2.2,
    Math.max(30, content.h * 0.4))
  const detailRows = []
  const blankPunch = ctx.punches.find((punch) => String(punch.kind) === 'blank')
  if (blankPunch) {
    detailRows.push(['落料凸模', '按展开轮廓', 'L' + formatMm(blankPunch.lengthMm, 1), '1',
      String(blankPunch.materialId || 'Cr12MoV'), String(blankPunch.hardnessHRC || '58-62')])
  }
  const holeGroups = {}
  for (const punch of ctx.punches) {
    if (String(punch.kind) !== 'hole') continue
    const diameter = roundNumber(punch.diameterMm, 2)
    if (diameter <= 0) continue
    const group = holeGroups[diameter] || { count: 0, length: finiteNumber(punch.lengthMm, 0), material: punch.materialId || 'SKD11' }
    group.count += Math.max(1, Math.round(finiteNumber(punch.quantity, 1)))
    holeGroups[diameter] = group
  }
  for (const diameter of Object.keys(holeGroups).map(Number).sort((a, b) => a - b)) {
    const group = holeGroups[diameter]
    detailRows.push(['冲孔凸模', 'Φ' + formatMm(diameter, 2), 'L' + formatMm(group.length, 1),
      String(group.count), String(group.material), '58-62'])
  }
  for (const punch of ctx.profilePunches) {
    detailRows.push(['异形冲头 ' + String(punch.shape || ''), openingSizeLabel({
      shape: punch.shape || 'polygon', diameterMm: finiteNumber(punch.diameterMm, 0),
      widthMm: finiteNumber(punch.widthMm, 0), heightMm: finiteNumber(punch.heightMm, 0),
      points: Array.isArray(punch.pointsMm) ? punch.pointsMm : [],
    }), 'L' + formatMm(punch.lengthMm, 1), '1', String(punch.materialId || 'SKD11'),
    String(punch.hardnessHRC || '58-62')])
  }
  for (const part of ctx.standardParts.slice(0, 4)) {
    detailRows.push([part.name || '标准件', part.spec || '', '—',
      String(Math.max(1, Math.round(finiteNumber(part.quantity, 1)))), part.standard || '外购', '—'])
  }
  const displayDetailRows = detailRows.slice(0, 16)
  const detailColumns = [
    { title: '名称', width: 46 }, { title: '规格', width: 56, align: 'middle' },
    { title: '尺寸', width: 30, align: 'middle' }, { title: '数量', width: 16, align: 'middle' },
    { title: '材料', width: 30, align: 'middle' }, { title: '硬度', width: 26, align: 'middle' },
  ]
  const detailTop = content.top - plateHeight - gap
  drawTableFitted(sheet, content.x, detailTop, detailColumns, displayDetailRows, 4.6, 6,
    '冲头 / 标准件明细（共 ' + String(detailRows.length) + ' 行，异形 ' + String(ctx.profilePunches.length) + ' 件全列）',
    2.1, Math.max(30, detailTop - content.bottom))
  // 冲头小图：优先画异形冲头（profile），否则退回圆孔冲头
  const punch = ctx.profilePunches[0] || ctx.punches.find((item) => String(item.kind) === 'hole') || ctx.punches[0]
  const forceRows = [
    ['冲裁力', formatMm(ctx.force.shearingKn, 1) + ' kN'],
    ['卸料力', formatMm(ctx.force.strippingKn, 1) + ' kN'],
    ['总冲压力', formatMm(ctx.force.totalKn, 1) + ' kN'],
    ['压力机吨位', formatMm(ctx.force.pressTonnageT || ctx.press.tonnageT, 0) + ' T'],
    ['模架闭合高度', formatMm(ctx.layout.heightMm, 1) + ' mm'],
  ]
  const forceColumns = [{ title: '项目', width: 60 }, { title: '数值', width: 54, align: 'middle' }]
  const forceHeight = tableHeightOf(forceColumns, forceRows, 5, 6, '冲压力与设备')
  const forceTop = content.bottom + forceHeight
  drawTableFitted(sheet, rightX, forceTop, forceColumns, forceRows, 5, 6, '冲压力与设备', 2.2, forceHeight)
  const detailBox = {
    x: rightX,
    y: forceTop + 14 + gap,
    w: rightW,
    h: Math.max(100, content.top - (forceTop + 14 + gap)),
  }
  if (punch && String(punch.kind) === 'profile') {
    const length = positive(punch.lengthMm, 60)
    const widthValue = positive(punch.widthMm, 30)
    const heightValue = positive(punch.heightMm, 12)
    const frontScale = fitScale(widthValue, length, detailBox.w - 40, detailBox.h - 40)
    const front = makeMapper({ minX: -widthValue / 2, minY: 0, maxX: widthValue / 2, maxY: length },
      { x: detailBox.x, y: detailBox.y + 10, w: detailBox.w / 2, h: detailBox.h - 20 }, frontScale)
    const frontCorner = mapPoint(front, -widthValue / 2, 0)
    sheet.rect('PUNCH', frontCorner[0], frontCorner[1], widthValue * frontScale, length * frontScale)
    sheet.dimV(mapPoint(front, 0, 0)[1], mapPoint(front, 0, length)[1],
      mapPoint(front, 0, 0)[0] + 24, mapPoint(front, 0, 0)[0] + 3, length, 'L' + formatMm(length, 1))
    sheet.dimH(frontCorner[0], frontCorner[0] + widthValue * frontScale,
      mapPoint(front, 0, 0)[1] - 8, mapPoint(front, 0, 0)[1] - 2, widthValue, 'W' + formatMm(widthValue, 1))
    const top = makeMapper({ minX: -widthValue / 2, minY: -heightValue / 2,
      maxX: widthValue / 2, maxY: heightValue / 2 },
    { x: detailBox.x + detailBox.w / 2, y: detailBox.y + 10, w: detailBox.w / 2, h: detailBox.h - 20 },
    fitScale(widthValue, heightValue, detailBox.w / 2 - 20, detailBox.h - 30))
    const points = Array.isArray(punch.pointsMm) ? punch.pointsMm : []
    if (points.length >= 3) sheet.polyline('PUNCH', mapOpeningPoints(top, points), true)
    sheet.text('TEXT', detailBox.x + detailBox.w / 2, detailBox.y - 4,
      '异形冲头（正视 + 俯视轮廓）', 3.0, 'middle', true)
    sheet.text('TEXT', detailBox.x + detailBox.w / 2, detailBox.y - 9,
      String(punch.name || ''), 2.1, 'middle')
  }
  if (punch && String(punch.kind) !== 'profile') {
    const diameter = finiteNumber(punch.diameterMm, 8)
    const headDiameter = positive(punch.headDiameterMm, diameter + 6)
    const length = positive(punch.lengthMm, 60)
    const headHeight = positive(punch.headHeightMm, 6)
    const modelWidth = headDiameter
    const scale = fitScale(modelWidth, length, detailBox.w - 40, detailBox.h - 40)
    const mapper = makeMapper({ minX: -headDiameter / 2, minY: 0, maxX: headDiameter / 2, maxY: length },
      { x: detailBox.x, y: detailBox.y + 10, w: detailBox.w, h: detailBox.h - 20 }, scale)
    const shaftBottom = mapPoint(mapper, -diameter / 2, 0)
    const shaftTop = mapPoint(mapper, diameter / 2, length - headHeight)
    sheet.rect('PUNCH', shaftBottom[0], shaftBottom[1], shaftTop[0] - shaftBottom[0], shaftTop[1] - shaftBottom[1])
    const headBottom = mapPoint(mapper, -headDiameter / 2, length - headHeight)
    const headTop = mapPoint(mapper, headDiameter / 2, length)
    sheet.rect('PUNCH', headBottom[0], headBottom[1], headTop[0] - headBottom[0], headTop[1] - headBottom[1])
    const bottom = mapPoint(mapper, 0, 0)
    const top = mapPoint(mapper, 0, length)
    sheet.line('CENTER', bottom[0], bottom[1] - 4, top[0], top[1] + 4)
    sheet.dimV(bottom[1], top[1], top[0] + 32, top[0] + 4, length, 'L' + formatMm(length, 1))
    sheet.dimH(mapPoint(mapper, -diameter / 2, 0)[0], mapPoint(mapper, diameter / 2, 0)[0],
      bottom[1] - 10, bottom[1] - 3, diameter, 'Φ' + formatMm(diameter, 1))
    sheet.dimH(mapPoint(mapper, -headDiameter / 2, length)[0], mapPoint(mapper, headDiameter / 2, length)[0],
      top[1] + 10, top[1] + 3, headDiameter, 'Φ' + formatMm(headDiameter, 1))
    const headBottomPoint = mapPoint(mapper, 0, length - headHeight)
    sheet.dimV(headBottomPoint[1], top[1], top[0] + 20, top[0] + 4, headHeight, 'h' + formatMm(headHeight, 1))
    sheet.text('TEXT', detailBox.x + detailBox.w / 2, detailBox.y - 4, '冲孔凸模（示意）', 3.2, 'middle', true)
    sheet.text('TEXT', detailBox.x + detailBox.w / 2, detailBox.y - 9, '头部与刃部尺寸', 2.1, 'middle')
  }
  sheet.drawTemplateNotes(notes, '技术要求与能力边界', 2.2)
  sheet.drawTitleBlock(sheetMeta(ctx, sheet))
  return sheet
}


/**
 * 由设计方案生成 4 张示意图纸；SVG 与最小 R2010 DXF 同时返回
 */
export function buildDrawings(input) {
  const warnings = []
  const source = input && typeof input === 'object' ? input : {}
  if (!source.design || typeof source.design !== 'object') {
    warnings.push('缺少模具设计方案，示意图纸按空方案生成')
  }
  const ctx = buildContext(source, warnings)
  const builders = [buildSheetAssembly, buildSheetStrip, buildSheetPunchDiePlate, buildSheetPartsDetail]
  const sheets = []
  for (const [index, builder] of builders.entries()) {
    try {
      const sheet = builder(ctx, index + 1)
      LAYOUT.placeSheetLabels(sheet, true)
      sheets.push({
        id: sheet.id,
        fileBase: sheet.fileBase,
        title: sheet.title,
        sheetSize: sheet.sheetSize,
        widthMm: sheet.widthMm,
        heightMm: sheet.heightMm,
        dimCount: sheet.dimCount,
        svg: sheet.renderSvg(),
        dxf: sheet.renderDxf(),
      })
    } catch (error) {
      warnings.push('示意图纸 ' + SHEET_DEFS[index].id + ' 生成失败：'
        + (error instanceof Error ? error.message : String(error)))
    }
  }
  if (sheets.length < SHEET_DEFS.length) {
    warnings.push('只生成了 ' + sheets.length + ' / ' + SHEET_DEFS.length + ' 张示意图纸')
  }
  const totalDims = sheets.reduce((sum, sheet) => sum + sheet.dimCount, 0)
  if (totalDims < 20) warnings.push('示意图纸参考尺寸共 ' + totalDims + ' 个（加工级目标 ≥20）')
  return { sheets, warnings }
}

export { SHEET_DEFS }
