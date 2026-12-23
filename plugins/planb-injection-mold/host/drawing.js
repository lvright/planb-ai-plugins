/**
 * 二维模具图纸：同一份图元数据同时序列化成 R2010 ASCII DXF 与内嵌 SVG。
 *
 * 不依赖 ezdxf / Python / npm 包：图元限定为 LINE / CIRCLE / ARC / LWPOLYLINE / TEXT，
 * 坐标统一用图纸毫米、y 向下，写 DXF 时再翻转 y。图纸内容来自 design（模架、镶件、
 * 浇注、冷却、顶出、滑块），process/cost 只用于标题栏与明细摘要，缺失时自动降级。
 */
import { clipText, fitTextSize, textWidth, wrapText } from './layout-metrics.js'
import { createLayoutKernel } from './layout-kernel.js'

const LAYOUT = createLayoutKernel({ textWidth })

const STANDARD_SCALES = [2, 1, 0.5, 0.4, 0.25, 0.2, 0.1]

const LAYER_ORDER = ['FRAME', 'TITLE', 'OUTLINE', 'HIDDEN', 'CENTER', 'DIM', 'TEXT', 'HATCH', 'COOLING', 'EJECTOR', 'GATE', 'BOM']

const LAYERS = {
  FRAME: { aci: 7, svg: '#111827', width: 0.5, linetype: 'CONTINUOUS' },
  TITLE: { aci: 7, svg: '#111827', width: 0.35, linetype: 'CONTINUOUS' },
  OUTLINE: { aci: 7, svg: '#111827', width: 0.35, linetype: 'CONTINUOUS' },
  HIDDEN: { aci: 8, svg: '#6b7280', width: 0.2, linetype: 'DASHED' },
  CENTER: { aci: 1, svg: '#9a3412', width: 0.18, linetype: 'CENTER' },
  DIM: { aci: 3, svg: '#1d4ed8', width: 0.2, linetype: 'CONTINUOUS' },
  TEXT: { aci: 7, svg: '#111827', width: 0.2, linetype: 'CONTINUOUS' },
  HATCH: { aci: 9, svg: '#9ca3af', width: 0.13, linetype: 'CONTINUOUS' },
  COOLING: { aci: 5, svg: '#0f6fc5', width: 0.3, linetype: 'CONTINUOUS' },
  EJECTOR: { aci: 2, svg: '#15803d', width: 0.3, linetype: 'CONTINUOUS' },
  GATE: { aci: 1, svg: '#b91c1c', width: 0.35, linetype: 'CONTINUOUS' },
  BOM: { aci: 7, svg: '#111827', width: 0.3, linetype: 'CONTINUOUS' },
}

const LINETYPES = {
  CONTINUOUS: { description: 'Solid line', total: 0, dashes: [] },
  DASHED: { description: 'Dashed __ __ __', total: 5, dashes: [3, -2] },
  CENTER: { description: 'Center ____ _ ____', total: 10, dashes: [6.5, -1.5, 1, -1.5] },
}

const PLATE_LABELS = {
  topClampMm: '定模座板',
  cavityPlateMm: 'A 板（定模板）',
  corePlateMm: 'B 板（动模板）',
  supportPlateMm: '支承板',
  spacerMm: '方铁',
  ejectorRetainerMm: '顶针固定板',
  ejectorPlateMm: '顶针推板',
  bottomClampMm: '动模座板',
}

const PLATE_ORDER_BOTTOM_UP = ['bottomClampMm', 'ejectorRetainerMm', 'ejectorPlateMm', 'spacerMm', 'supportPlateMm', 'corePlateMm', 'cavityPlateMm', 'topClampMm']

function finite(value, fallback) {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits) {
  const factor = Math.pow(10, Number.isFinite(digits) ? digits : 0)
  return Math.round(Number(value) * factor) / factor
}

function round1(value) {
  return round(finite(value, 0), 1)
}

function round2(value) {
  return round(finite(value, 0), 2)
}

function toText(value, fallback) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
}

function formatMm(value, digits) {
  const number = round(finite(value, 0), digits === undefined ? 1 : digits)
  if (Math.abs(number - Math.round(number)) < 0.0001) return String(Math.round(number))
  return number.toFixed(digits === undefined ? 1 : digits).replace(/\.?0+$/, '')
}

function sumNumbers(list) {
  let total = 0
  for (const value of list) total += finite(value, 0)
  return total
}

function uniqueStrings(list) {
  const seen = new Set()
  const result = []
  for (const item of list || []) {
    const value = toText(item, '')
    if (!value || seen.has(value)) continue
    seen.add(value)
    result.push(value)
  }
  return result
}



function createSheet(definition) {
  const widthMm = definition.widthMm
  const heightMm = definition.heightMm
  const frame = { left: 25, top: 10, right: widthMm - 10, bottom: heightMm - 10 }
  const titleW = 180
  const titleH = 56
  const sheet = {
    id: definition.id,
    fileBase: definition.id,
    title: definition.title,
    sheetSize: definition.sheetSize,
    widthMm,
    heightMm,
    scaleLabel: definition.scaleLabel || '1:1',
    drawingNo: definition.drawingNo || '',
    frame,
    titleBlock: { x: frame.right - titleW, y: frame.bottom - titleH, w: titleW, h: titleH },
    entities: [],
    stats: { lines: 0, circles: 0, texts: 0, dims: 0 },
  }
  return sheet
}

/**
 * 按共享图纸模板重算图框、标题栏与说明栏区域：说明栏先量高度再占用底部带，
 * 内容区始终避开标题栏与说明栏，出图器不再手写固定坐标
 */
function prepareSheet(sheet, notes, heading, baseSize) {
  const template = LAYOUT.sheetTemplate({
    paper: sheet.sheetSize,
    orientation: 'landscape',
    notes: notes || [],
    heading: heading || '技术要求 / NOTES',
    notesBaseSize: baseSize || 2.5,
    minNotesHeight: 56,
    titleHeight: 56,
  })
  sheet.template = template
  sheet.frame = {
    left: template.frame.x,
    top: template.frame.y,
    right: template.frame.x + template.frame.w,
    bottom: template.frame.y + template.frame.h,
  }
  sheet.titleBlock = { x: template.title.x, y: template.title.y, w: template.title.w, h: template.title.h }
  sheet.notesBox = template.notes
  sheet.contentBox = template.content
  sheet.notesAbove = template.notesAbove
  sheet.layoutWarnings = template.warnings || []
  return template
}

function tableHeight(options) {
  const rowHeight = finite(options.rowHeight, 5.6)
  const headerHeight = finite(options.headerHeight, rowHeight)
  const rows = Array.isArray(options.rows) ? options.rows.length : 0
  const heading = toText(options.heading, '') !== ''
  return (heading ? headerHeight : 0) + headerHeight + rows * rowHeight
}

function drawTableBlock(sheet, options, maxHeight) {
  const fitted = { ...options, rows: Array.isArray(options.rows) ? options.rows.slice() : [] }
  if (maxHeight != null && maxHeight > 0) {
    let height = tableHeight(fitted)
    while (fitted.rows.length > 1 && height > maxHeight + 0.01) {
      fitted.rows.pop()
      height = tableHeight(fitted)
    }
    if (height > maxHeight + 0.01) {
      const rowHeight = finite(fitted.rowHeight, 5.6)
      const headerHeight = finite(fitted.headerHeight, rowHeight)
      const headingHeight = toText(fitted.heading, '') ? headerHeight : 0
      const room = Math.max(2, maxHeight - headingHeight - headerHeight)
      fitted.rowHeight = Math.max(2, room / Math.max(1, fitted.rows.length))
    }
  }
  return drawTable(sheet, fitted)
}

function drawNotesFromTemplate(sheet, notes, heading, baseSize) {
  const box = sheet.notesBox
  if (!box) return
  const layout = LAYOUT.notesLayout({
    x: box.x,
    yTop: box.y,
    width: box.w,
    height: box.h,
    heading: heading || '技术要求 / NOTES',
    notes: notes || [],
    baseSize: baseSize || 2.5,
    minFontSize: 1.9,
  })
  for (const segment of layout.lines) line(sheet, 'TITLE', segment[0], segment[1], segment[2], segment[3])
  for (const item of layout.texts) {
    text(sheet, item.bold ? 'TITLE' : 'TEXT', item.x, item.baseline, item.text, item.size,
      { anchor: item.anchor || 'start', bold: Boolean(item.bold) })
  }
}

function emit(sheet, entity) {
  sheet.entities.push(entity)
}

function line(sheet, layer, x1, y1, x2, y2) {
  if (![x1, y1, x2, y2].every((value) => Number.isFinite(value))) return
  sheet.stats.lines += 1
  emit(sheet, { type: 'line', layer, x1, y1, x2, y2 })
}

function polyline(sheet, layer, points, closed) {
  const clean = []
  for (const point of points || []) {
    if (!Array.isArray(point)) continue
    const x = finite(point[0], NaN)
    const y = finite(point[1], NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const previous = clean[clean.length - 1]
    if (previous && Math.abs(previous[0] - x) < 0.0001 && Math.abs(previous[1] - y) < 0.0001) continue
    clean.push([x, y])
  }
  if (clean.length < 2) return
  sheet.stats.lines += 1
  emit(sheet, { type: 'polyline', layer, points: clean, closed: closed === true })
}

function rect(sheet, layer, x, y, width, height) {
  polyline(sheet, layer, [[x, y], [x + width, y], [x + width, y + height], [x, y + height]], true)
}

function roundedRect(sheet, layer, x, y, width, height, radius) {
  const r = clamp(finite(radius, 0), 0, Math.min(width, height) / 2)
  if (r < 0.01) {
    rect(sheet, layer, x, y, width, height)
    return
  }
  line(sheet, layer, x + r, y, x + width - r, y)
  line(sheet, layer, x + width, y + r, x + width, y + height - r)
  line(sheet, layer, x + width - r, y + height, x + r, y + height)
  line(sheet, layer, x, y + height - r, x, y + r)
  arc(sheet, layer, x + width - r, y + r, r, 0, 90)
  arc(sheet, layer, x + width - r, y + height - r, r, 270, 360)
  arc(sheet, layer, x + r, y + height - r, r, 180, 270)
  arc(sheet, layer, x + r, y + r, r, 90, 180)
}

function circle(sheet, layer, cx, cy, r) {
  if (![cx, cy, r].every((value) => Number.isFinite(value)) || r <= 0) return
  sheet.stats.circles += 1
  emit(sheet, { type: 'circle', layer, cx, cy, r })
}

/** 角度按工程制图习惯：0° 为 +X，90° 为屏幕上方；从 start 逆时针到 end。 */
function arc(sheet, layer, cx, cy, r, startDeg, endDeg) {
  if (![cx, cy, r].every((value) => Number.isFinite(value)) || r <= 0) return
  const start = ((finite(startDeg, 0) % 360) + 360) % 360
  let end = ((finite(endDeg, 0) % 360) + 360) % 360
  if (end <= start + 0.0001) end += 360
  sheet.stats.circles += 1
  emit(sheet, { type: 'arc', layer, cx, cy, r, startDeg: start, endDeg: end })
}

function text(sheet, layer, x, y, value, size, options) {
  const content = String(value === undefined || value === null ? '' : value)
  if (content === '' || !Number.isFinite(x) || !Number.isFinite(y)) return
  sheet.stats.texts += 1
  emit(sheet, {
    type: 'text',
    layer,
    x,
    y,
    text: content,
    size: clamp(finite(size, 2.5), 1.2, 40),
    anchor: options && options.anchor ? options.anchor : 'start',
    bold: Boolean(options && options.bold),
    movable: Boolean(options?.movable),
    leaderEnd: options?.leaderEnd,
    rotate: finite(options && options.rotate, 0),
    color: options && options.color ? options.color : null,
  })
}

function arrowHead(sheet, x, y, dx, dy, size) {
  const length = finite(size, 1.6)
  const norm = Math.hypot(dx, dy)
  if (norm < 0.0001) return
  const ux = dx / norm
  const uy = dy / norm
  const px = -uy
  const py = ux
  line(sheet, 'DIM', x, y, x - ux * length + px * length * 0.35, y - uy * length + py * length * 0.35)
  line(sheet, 'DIM', x, y, x - ux * length - px * length * 0.35, y - uy * length - py * length * 0.35)
}

function dimensionH(sheet, x1, x2, y, label, refY) {
  const left = Math.min(x1, x2)
  const right = Math.max(x1, x2)
  const reference = finite(refY, y - 8)
  sheet.stats.dims += 1
  const gap = 1.4
  const direction = y >= reference ? 1 : -1
  const content = String(label)
  line(sheet, 'DIM', left, reference + direction * gap, left, y + direction * 1.6)
  line(sheet, 'DIM', right, reference + direction * gap, right, y + direction * 1.6)
  // 尺寸线在文字处断开，避免线从数字下方穿过
  const center = (left + right) / 2
  const halfGap = textWidth(content, 2.3) / 2 + 0.9
  if (right - left > halfGap * 2 + 2) {
    line(sheet, 'DIM', left, y, center - halfGap, y)
    line(sheet, 'DIM', center + halfGap, y, right, y)
  } else {
    line(sheet, 'DIM', left, y, right, y)
  }
  arrowHead(sheet, left, y, -1, 0, 1.5)
  arrowHead(sheet, right, y, 1, 0, 1.5)
  text(sheet, 'DIM', center, y - 1.2, content, 2.3, { anchor: 'middle' })
}

function dimensionV(sheet, y1, y2, x, label, refX) {
  const top = Math.min(y1, y2)
  const bottom = Math.max(y1, y2)
  const reference = finite(refX, x + 8)
  sheet.stats.dims += 1
  const gap = 1.4
  const direction = x >= reference ? 1 : -1
  const content = String(label)
  line(sheet, 'DIM', reference + direction * gap, top, x + direction * 1.6, top)
  line(sheet, 'DIM', reference + direction * gap, bottom, x + direction * 1.6, bottom)
  // 竖向尺寸线沿文字高度断开，文字偏移到线外
  const center = (top + bottom) / 2
  const halfGap = textWidth(content, 2.3) / 2 + 0.9
  if (bottom - top > halfGap * 2 + 2) {
    line(sheet, 'DIM', x, top, x, center - halfGap)
    line(sheet, 'DIM', x, center + halfGap, x, bottom)
  } else {
    line(sheet, 'DIM', x, top, x, bottom)
  }
  arrowHead(sheet, x, top, 0, -1, 1.5)
  arrowHead(sheet, x, bottom, 0, 1, 1.5)
  text(sheet, 'DIM', x - 2.4, center, content, 2.3, { anchor: 'middle', rotate: 90 })
}

function leader(sheet, fromX, fromY, elbowX, elbowY, toX, toY, label) {
  sheet.stats.dims += 1
  line(sheet, 'DIM', fromX, fromY, elbowX, elbowY)
  line(sheet, 'DIM', elbowX, elbowY, toX, toY)
  const leaderEnd = sheet.entities.at(-1)
  arrowHead(sheet, fromX, fromY, elbowX - fromX, elbowY - fromY, 1.5)
  const anchor = toX >= elbowX ? 'start' : 'end'
  text(sheet, 'DIM', toX + (anchor === 'start' ? 0.6 : -0.6), toY - 0.8, label, 2.2, { anchor, leaderEnd })
}

function drawFrame(sheet) {
  if (!sheet.template) prepareSheet(sheet, [], '技术要求 / NOTES', 2.4)
  const layout = LAYOUT.frameLayout(sheet.template)
  for (const item of layout.lines) line(sheet, 'FRAME', item[0], item[1], item[2], item[3])
  for (const item of layout.texts) text(sheet, 'FRAME', item.x, item.y, item.text, item.size, { anchor: item.anchor || 'middle' })
}

function drawTitleBlock(sheet, meta) {
  if (!sheet.template) prepareSheet(sheet, [], '技术要求 / NOTES', 2.4)
  const layout = LAYOUT.titleBlockLayout({
    x: sheet.titleBlock.x,
    y: sheet.titleBlock.y,
    width: sheet.titleBlock.w,
    height: sheet.titleBlock.h,
    meta: { ...meta, version: meta.version || meta.revision || '', hardness: meta.hardness || '' },
    minFontSize: 1.9,
  })
  for (const item of layout.lines) line(sheet, 'TITLE', item[0], item[1], item[2], item[3])
  for (const item of layout.texts) {
    text(sheet, 'TITLE', item.x, item.y, item.text, item.size,
      { anchor: item.anchor || 'start', bold: Boolean(item.bold) })
  }
}

function drawNotesBox(sheet, box, heading, notes, baseSize) {
  const size = finite(baseSize, 2.6)
  rect(sheet, 'TITLE', box.x, box.y, box.w, box.h)
  text(sheet, 'TEXT', box.x + 2, box.y + 5, heading, 3.1, { bold: true })
  let cursor = box.y + 10.6
  const maxWidth = box.w - 4
  const lines = []
  for (const note of notes || []) {
    const wrapped = wrapText(note, maxWidth, size)
    for (const item of wrapped) lines.push(item)
  }
  for (const item of lines) {
    if (cursor > box.y + box.h - 2) break
    text(sheet, 'TEXT', box.x + 2, cursor, item, size)
    cursor += size * 1.85
  }
}

/**
 * 通用表格：columns 给列标题与宽度（图纸毫米），rows 给单元格文本。
 * 行高固定，超出高度的行不画，返回表格实际高度。
 */
function drawTable(sheet, options) {
  const x = finite(options.x, 0)
  const y = finite(options.y, 0)
  const columns = Array.isArray(options.columns) ? options.columns : []
  const rows = Array.isArray(options.rows) ? options.rows : []
  const rowHeight = finite(options.rowHeight, 5.6)
  const headerHeight = finite(options.headerHeight, rowHeight)
  const layer = toText(options.layer, 'BOM')
  const fontSize = finite(options.fontSize, 2.2)
  const heading = toText(options.heading, '')
  let cursorY = y
  if (heading) {
    rect(sheet, layer, x, cursorY, sumNumbers(columns.map((column) => column.width)), headerHeight)
    text(sheet, layer, x + 2, cursorY + headerHeight - 1.8, heading, fontSize + 0.4, { bold: true })
    cursorY += headerHeight
  }
  const totalWidth = sumNumbers(columns.map((column) => column.width))
  rect(sheet, layer, x, cursorY, totalWidth, headerHeight + rows.length * rowHeight)
  let cursorX = x
  for (let index = 0; index < columns.length; index += 1) {
    const column = columns[index]
    const width = finite(column.width, 20)
    if (index > 0) line(sheet, layer, cursorX, cursorY, cursorX, cursorY + headerHeight + rows.length * rowHeight)
    text(sheet, layer, cursorX + width / 2, cursorY + headerHeight - 1.5, clipText(column.title, width - 1.4, fontSize), fontSize, { anchor: 'middle', bold: true })
    cursorX += width
  }
  line(sheet, layer, x, cursorY + headerHeight, x + totalWidth, cursorY + headerHeight)
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const rowY = cursorY + headerHeight + rowIndex * rowHeight
    line(sheet, layer, x, rowY + rowHeight, x + totalWidth, rowY + rowHeight)
    let cellX = x
    for (let columnIndex = 0; columnIndex < columns.length; columnIndex += 1) {
      const column = columns[columnIndex]
      const width = finite(column.width, 20)
      const value = rows[rowIndex] && rows[rowIndex][columnIndex] !== undefined ? String(rows[rowIndex][columnIndex]) : ''
      if (value !== '') {
        const align = toText(column.align, 'start')
        const anchor = align === 'middle' ? 'middle' : align === 'end' ? 'end' : 'start'
        const textX = anchor === 'middle' ? cellX + width / 2 : anchor === 'end' ? cellX + width - 1.2 : cellX + 1.2
        const fitted = fitTextSize(value, width - 2, fontSize)
        text(sheet, layer, textX, rowY + rowHeight - 1.7, clipText(value, width - 2, fitted), fitted, { anchor })
      }
      cellX += width
    }
  }
  return headerHeight + rows.length * rowHeight + (heading ? headerHeight : 0)
}

/** 45° 剖面线：按间距生成斜线并裁剪到矩形内。 */
function hatchRect(sheet, x, y, width, height, spacing, layerName) {
  const step = Math.max(0.6, finite(spacing, 2.5))
  const xmin = x
  const xmax = x + width
  const ymin = y
  const ymax = y + height
  const clip = (x1, y1, x2, y2) => {
    let t0 = 0
    let t1 = 1
    const dx = x2 - x1
    const dy = y2 - y1
    const checks = [[-dx, x1 - xmin], [dx, xmax - x1], [-dy, y1 - ymin], [dy, ymax - y1]]
    for (const check of checks) {
      const p = check[0]
      const q = check[1]
      if (Math.abs(p) < 1e-9) {
        if (q < 0) return null
        continue
      }
      const r = q / p
      if (p < 0) {
        if (r > t1) return null
        if (r > t0) t0 = r
      } else {
        if (r < t0) return null
        if (r < t1) t1 = r
      }
    }
    return [x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy]
  }
  for (let offset = -height; offset < width + height; offset += step) {
    const clipped = clip(x + offset, ymin, x + offset + height, ymax)
    if (!clipped) continue
    line(sheet, toText(layerName, 'HATCH'), clipped[0], clipped[1], clipped[2], clipped[3])
  }
}

function chooseScale(maxDesignMm, areaMm) {
  const target = Math.max(1, finite(areaMm, 100))
  for (const scale of STANDARD_SCALES) {
    if (maxDesignMm * scale <= target) return scale
  }
  return STANDARD_SCALES[STANDARD_SCALES.length - 1]
}

function scaleLabelOf(scale) {
  if (scale >= 1) return formatMm(scale, 2) + ':1'
  return '1:' + formatMm(round2(1 / scale), 2)
}

function productSize(design) {
  const product = design && design.product && typeof design.product === 'object' ? design.product : {}
  return {
    lengthMm: Math.max(1, finite(product.lengthMm, 100)),
    widthMm: Math.max(1, finite(product.widthMm, 80)),
    heightMm: Math.max(0.5, finite(product.heightMm, 20)),
  }
}

function moldSize(design) {
  const base = design && design.moldBase && typeof design.moldBase === 'object' ? design.moldBase : {}
  return {
    wMm: Math.max(100, finite(base.wMm, 250)),
    lMm: Math.max(100, finite(base.lMm, 300)),
    heightMm: Math.max(80, finite(base.heightMm, 250)),
  }
}

function plateStackOf(design) {
  const base = design && design.moldBase && typeof design.moldBase === 'object' ? design.moldBase : {}
  const stack = base.plateStack && typeof base.plateStack === 'object' ? base.plateStack : {}
  const result = {}
  for (const key of PLATE_ORDER_BOTTOM_UP) result[key] = Math.max(0, finite(stack[key], 0))
  const total = sumNumbers(Object.keys(result).map((key) => result[key]))
  if (total > 0) return result
  return { bottomClampMm: 25, ejectorRetainerMm: 20, ejectorPlateMm: 25, spacerMm: 70, supportPlateMm: 60, corePlateMm: 50, cavityPlateMm: 50, topClampMm: 25 }
}

function cavityInstances(design) {
  const cavity = design && design.cavity && typeof design.cavity === 'object' ? design.cavity : {}
  const instances = Array.isArray(cavity.instances) ? cavity.instances : []
  if (instances.length > 0) {
    return instances.map((item, index) => ({
      index: finite(item.index, index + 1),
      label: toText(item.label, 'C' + (index + 1)),
      cxMm: finite(item.cxMm, 0),
      cyMm: finite(item.cyMm, 0),
      rotationDeg: finite(item.rotationDeg, 0),
    }))
  }
  return [{ index: 1, label: 'C1', cxMm: 0, cyMm: 0, rotationDeg: 0 }]
}

function insertSizes(design) {
  const inserts = design && Array.isArray(design.inserts) ? design.inserts : []
  const cavity = inserts.find((item) => item && item.kind === 'cavity') || {}
  const core = inserts.find((item) => item && item.kind === 'core') || {}
  const sizeOf = (item) => ({
    xMm: Math.max(10, finite(item && item.size && item.size.xMm, 0)),
    yMm: Math.max(10, finite(item && item.size && item.size.yMm, 0)),
    zMm: Math.max(5, finite(item && item.size && item.size.zMm, 0)),
  })
  return { cavity: sizeOf(cavity), core: sizeOf(core), cavityRecord: cavity, coreRecord: core }
}

function ejectorPins(design) {
  const ejection = design && design.ejection && typeof design.ejection === 'object' ? design.ejection : {}
  const pins = Array.isArray(ejection.pins) ? ejection.pins : []
  return pins.map((item, index) => ({
    id: toText(item.id, 'EJ-' + (index + 1)),
    xMm: finite(item.xMm, 0),
    yMm: finite(item.yMm, 0),
    diaMm: Math.max(0.8, finite(item.diaMm, 4)),
  }))
}

function coolingInfo(design) {
  const cooling = design && design.cooling && typeof design.cooling === 'object' ? design.cooling : {}
  return {
    diameterMm: Math.max(1, finite(cooling.diameterMm, 8)),
    pitchMm: Math.max(2, finite(cooling.pitchMm, 25)),
    distanceMm: Math.max(1, finite(cooling.distanceToSurfaceMm, 15)),
    circuits: Array.isArray(cooling.circuits) ? cooling.circuits : [],
    totalLengthMm: finite(cooling.totalLengthMm, 0),
    pressureTest: toText(cooling.pressureTest, ''),
  }
}

function dxfNumber(value) {
  return String(round(finite(value, 0), 4))
}

function dxfTextValue(value) {
  return String(value === undefined || value === null ? '' : value).replace(/%/g, '%%%').replace(/[\r\n]+/g, ' ')
}

/**
 * R2010 ASCII DXF：HEADER/TABLES(LAYER/STYLE/LTYPE)/ENTITIES/EOF。
 * 实体不写下标的句柄与子类标记，ezdxf 与常见查看器都能读取；图层与线型按工程图习惯给色。
 */
function dxfBuild(sheet) {
  const out = []
  const w = (code, value) => {
    out.push(String(code))
    out.push(String(value))
  }
  const num = dxfNumber
  const heightMm = sheet.heightMm

  w(0, 'SECTION')
  w(2, 'HEADER')
  w(9, '$ACADVER')
  w(1, 'AC1024')
  w(9, '$INSUNITS')
  w(70, 4)
  w(9, '$MEASUREMENT')
  w(70, 1)
  w(9, '$LTSCALE')
  w(40, '1.0')
  w(9, '$EXTMIN')
  w(10, '0.0')
  w(20, '0.0')
  w(30, '0.0')
  w(9, '$EXTMAX')
  w(10, num(sheet.widthMm))
  w(20, num(sheet.heightMm))
  w(30, '0.0')
  w(0, 'ENDSEC')

  w(0, 'SECTION')
  w(2, 'TABLES')

  w(0, 'TABLE')
  w(2, 'LTYPE')
  w(70, Object.keys(LINETYPES).length)
  for (const name of Object.keys(LINETYPES)) {
    const linetype = LINETYPES[name]
    w(0, 'LTYPE')
    w(2, name)
    w(70, 0)
    w(3, linetype.description)
    w(72, 65)
    w(73, linetype.dashes.length)
    w(40, num(linetype.total))
    for (const dash of linetype.dashes) {
      w(49, num(dash))
      w(74, 0)
    }
  }
  w(0, 'ENDTAB')

  w(0, 'TABLE')
  w(2, 'LAYER')
  w(70, LAYER_ORDER.length)
  for (const name of LAYER_ORDER) {
    const layer = LAYERS[name]
    w(0, 'LAYER')
    w(2, name)
    w(70, 0)
    w(62, layer.aci)
    w(6, layer.linetype)
    w(370, 25)
  }
  w(0, 'ENDTAB')

  w(0, 'TABLE')
  w(2, 'STYLE')
  w(70, 2)
  for (const style of [{ name: 'STANDARD', font: 'txt' }, { name: 'CN', font: 'simsun.ttc' }]) {
    w(0, 'STYLE')
    w(2, style.name)
    w(70, 0)
    w(40, '0.0')
    w(41, '1.0')
    w(50, '0.0')
    w(71, 0)
    w(42, '2.5')
    w(3, style.font)
    w(4, '')
  }
  w(0, 'ENDTAB')
  w(0, 'ENDSEC')

  w(0, 'SECTION')
  w(2, 'ENTITIES')
  for (const entity of sheet.entities) {
    if (entity.type === 'line') {
      w(0, 'LINE')
      w(8, entity.layer)
      w(10, num(entity.x1))
      w(20, num(heightMm - entity.y1))
      w(30, '0.0')
      w(11, num(entity.x2))
      w(21, num(heightMm - entity.y2))
      w(31, '0.0')
      continue
    }
    if (entity.type === 'circle') {
      w(0, 'CIRCLE')
      w(8, entity.layer)
      w(10, num(entity.cx))
      w(20, num(heightMm - entity.cy))
      w(30, '0.0')
      w(40, num(entity.r))
      continue
    }
    if (entity.type === 'arc') {
      w(0, 'ARC')
      w(8, entity.layer)
      w(10, num(entity.cx))
      w(20, num(heightMm - entity.cy))
      w(30, '0.0')
      w(40, num(entity.r))
      w(50, num(entity.startDeg))
      w(51, num(entity.endDeg))
      continue
    }
    if (entity.type === 'polyline') {
      w(0, 'LWPOLYLINE')
      w(100, 'AcDbEntity')
      w(8, entity.layer)
      w(100, 'AcDbPolyline')
      w(90, entity.points.length)
      w(70, entity.closed ? 1 : 0)
      for (const point of entity.points) {
        w(10, num(point[0]))
        w(20, num(heightMm - point[1]))
      }
      continue
    }
    if (entity.type === 'text') {
      w(0, 'TEXT')
      w(8, entity.layer)
      w(10, num(entity.x))
      w(20, num(heightMm - entity.y))
      w(30, '0.0')
      w(40, num(entity.size))
      w(1, dxfTextValue(entity.text))
      w(50, num(entity.rotate))
      w(7, 'CN')
      w(72, entity.anchor === 'middle' ? 1 : entity.anchor === 'end' ? 2 : 0)
      w(11, num(entity.x))
      w(21, num(heightMm - entity.y))
      w(31, '0.0')
      w(73, 0)
    }
  }
  w(0, 'ENDSEC')
  w(0, 'EOF')
  return out.join('\n') + '\n'
}

function xmlEscape(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function svgNumber(value) {
  return String(round(finite(value, 0), 3))
}

function svgLayerDash(layerName) {
  if (layerName === 'HIDDEN') return ' stroke-dasharray="3 2"'
  if (layerName === 'CENTER') return ' stroke-dasharray="6.5 1.5 1 1.5"'
  return ''
}

/** SVG 纯字符串：viewBox 用图纸毫米，中文用系统字体栈，无 script、无外链。 */
function svgBuild(sheet) {
  const out = []
  out.push('<?xml version="1.0" encoding="UTF-8"?>')
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + svgNumber(sheet.widthMm) + 'mm" height="' + svgNumber(sheet.heightMm) + 'mm" viewBox="0 0 ' + svgNumber(sheet.widthMm) + ' ' + svgNumber(sheet.heightMm) + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">')
  out.push('<title>' + xmlEscape(sheet.title + ' ' + sheet.drawingNo) + '</title>')
  out.push('<desc>' + xmlEscape('iuniva 注塑注塑模具工程图纸，图纸毫米坐标，图层：' + LAYER_ORDER.join('/')) + '</desc>')
  out.push('<rect x="0" y="0" width="' + svgNumber(sheet.widthMm) + '" height="' + svgNumber(sheet.heightMm) + '" fill="#ffffff"/>')
  for (const layerName of LAYER_ORDER) {
    const entities = sheet.entities.filter((entity) => entity.layer === layerName)
    if (entities.length === 0) continue
    const layer = LAYERS[layerName]
    out.push('<g data-layer="' + layerName + '" fill="none" stroke="' + layer.svg + '" stroke-width="' + svgNumber(layer.width) + '" stroke-linecap="round" stroke-linejoin="round"' + svgLayerDash(layerName) + '>')
    for (const entity of entities) {
      if (entity.type === 'line') {
        out.push('<line x1="' + svgNumber(entity.x1) + '" y1="' + svgNumber(entity.y1) + '" x2="' + svgNumber(entity.x2) + '" y2="' + svgNumber(entity.y2) + '"/>')
      } else if (entity.type === 'circle') {
        out.push('<circle cx="' + svgNumber(entity.cx) + '" cy="' + svgNumber(entity.cy) + '" r="' + svgNumber(entity.r) + '"/>')
      } else if (entity.type === 'arc') {
        const start = (entity.startDeg * Math.PI) / 180
        const end = (entity.endDeg * Math.PI) / 180
        const sx = entity.cx + entity.r * Math.cos(start)
        const sy = entity.cy - entity.r * Math.sin(start)
        const ex = entity.cx + entity.r * Math.cos(end)
        const ey = entity.cy - entity.r * Math.sin(end)
        const large = entity.endDeg - entity.startDeg > 180 ? 1 : 0
        out.push('<path d="M ' + svgNumber(sx) + ' ' + svgNumber(sy) + ' A ' + svgNumber(entity.r) + ' ' + svgNumber(entity.r) + ' 0 ' + large + ' 0 ' + svgNumber(ex) + ' ' + svgNumber(ey) + '"/>')
      } else if (entity.type === 'polyline') {
        let path = 'M ' + svgNumber(entity.points[0][0]) + ' ' + svgNumber(entity.points[0][1])
        for (let index = 1; index < entity.points.length; index += 1) {
          path += ' L ' + svgNumber(entity.points[index][0]) + ' ' + svgNumber(entity.points[index][1])
        }
        if (entity.closed) path += ' Z'
        out.push('<path d="' + path + '"/>')
      }
    }
    out.push('</g>')
  }
  const texts = sheet.entities.filter((entity) => entity.type === 'text')
  if (texts.length > 0) {
    out.push('<g data-layer="TEXT" fill="#111827" stroke="none">')
    for (const entity of texts) {
      const layer = LAYERS[entity.layer] || LAYERS.TEXT
      const anchor = entity.anchor === 'middle' ? 'middle' : entity.anchor === 'end' ? 'end' : 'start'
      const color = entity.color || layer.svg
      const weight = entity.bold ? ' font-weight="600"' : ''
      const rotate = Math.abs(entity.rotate) > 0.0001 ? ' transform="rotate(' + svgNumber(-entity.rotate) + ' ' + svgNumber(entity.x) + ' ' + svgNumber(entity.y) + ')"' : ''
      out.push('<text x="' + svgNumber(entity.x) + '" y="' + svgNumber(entity.y) + '" font-size="' + svgNumber(entity.size) + '" fill="' + color + '" text-anchor="' + anchor + '"' + weight + rotate + '>' + xmlEscape(entity.text) + '</text>')
    }
    out.push('</g>')
  }
  out.push('</svg>')
  return out.join('\n') + '\n'
}

const SCALE_CHOICES = [5, 4, 2.5, 2, 1.5, 1, 0.5, 0.4, 1 / 3, 0.25, 0.2, 1 / 6, 0.1]

function fitScale(designWidth, designHeight, boxWidth, boxHeight) {
  for (const scale of SCALE_CHOICES) {
    if (designWidth * scale <= boxWidth && designHeight * scale <= boxHeight) return scale
  }
  return 0.1
}

function makeTopMapper(box, scale) {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const map = (dx, dy) => [cx + dy * scale, cy - dx * scale]
  return {
    scale,
    cx,
    cy,
    map,
    rectFor(dx, dy, sizeXMm, sizeYMm) {
      const point = map(dx, dy)
      return {
        x: point[0] - (sizeYMm * scale) / 2,
        y: point[1] - (sizeXMm * scale) / 2,
        w: sizeYMm * scale,
        h: sizeXMm * scale,
      }
    },
  }
}

function moldBaseOf(design) {
  return design && design.moldBase && typeof design.moldBase === 'object' ? design.moldBase : {}
}

function gatingOf(design) {
  return design && design.gating && typeof design.gating === 'object' ? design.gating : {}
}

function drawGuidePinsTop(sheet, design, mapper) {
  const mold = moldSize(design)
  const base = moldBaseOf(design)
  const guide = base.guide && typeof base.guide === 'object' ? base.guide : {}
  const dia = Math.max(8, finite(guide.pinDiaMm, 20))
  const offsetX = Math.max(10, mold.wMm / 2 - 25)
  const offsetY = Math.max(10, mold.lMm / 2 - 25)
  const radius = Math.max(1.2, (dia / 2) * mapper.scale)
  for (const signX of [-1, 1]) {
    for (const signY of [-1, 1]) {
      const point = mapper.map(signX * offsetX, signY * offsetY)
      circle(sheet, 'OUTLINE', point[0], point[1], radius)
      line(sheet, 'CENTER', point[0] - radius * 1.7, point[1], point[0] + radius * 1.7, point[1])
      line(sheet, 'CENTER', point[0], point[1] - radius * 1.7, point[0], point[1] + radius * 1.7)
    }
  }
}

function drawMoldFootprintTop(sheet, design, mapper) {
  const mold = moldSize(design)
  const inserts = insertSizes(design)
  const product = productSize(design)
  const instances = cavityInstances(design)
  const baseRect = mapper.rectFor(0, 0, mold.wMm, mold.lMm)
  rect(sheet, 'OUTLINE', baseRect.x, baseRect.y, baseRect.w, baseRect.h)
  const insertRect = mapper.rectFor(0, 0, inserts.cavity.xMm, inserts.cavity.yMm)
  roundedRect(sheet, 'OUTLINE', insertRect.x, insertRect.y, insertRect.w, insertRect.h, 2.5)
  for (const instance of instances) {
    const r = mapper.rectFor(instance.cxMm, instance.cyMm, product.widthMm, product.lengthMm)
    roundedRect(sheet, 'OUTLINE', r.x, r.y, r.w, r.h, Math.min(3, Math.min(r.w, r.h) / 5))
    line(sheet, 'CENTER', r.x - 4, r.y + r.h / 2, r.x + r.w + 4, r.y + r.h / 2)
    line(sheet, 'CENTER', r.x + r.w / 2, r.y - 4, r.x + r.w / 2, r.y + r.h + 4)
    text(sheet, 'OUTLINE', r.x + r.w / 2 - 5, r.y + r.h / 2 - 3, instance.label, 2.2, { anchor: 'middle', movable: true })
  }
  return { baseRect, insertRect }
}

function drawSprueTop(sheet, design, mapper) {
  const gating = gatingOf(design)
  const center = mapper.map(0, 0)
  const hot = toText(gating.type, '') === 'hot-runner'
  circle(sheet, 'OUTLINE', center[0], center[1], hot ? 3.5 : 2.2)
  line(sheet, 'CENTER', center[0] - 5, center[1], center[0] + 5, center[1])
  line(sheet, 'CENTER', center[0], center[1] - 5, center[0], center[1] + 5)
  if (hot) {
    const ringRadius = Math.max(4, 50 * mapper.scale)
    circle(sheet, 'CENTER', center[0], center[1], ringRadius)
    text(sheet, 'TEXT', center[0], center[1] - ringRadius - 2, '热流道 / 定位圈', 2.2, { anchor: 'middle' })
  } else {
    text(sheet, 'TEXT', center[0] + 3, center[1] + 5, '主浇口', 2.2, { movable: true })
  }
}

function drawGatingTop(sheet, design, mapper) {
  const gating = gatingOf(design)
  const product = productSize(design)
  const instances = cavityInstances(design)
  const center = mapper.map(0, 0)
  const type = toText(gating.type, 'side')
  if (type === 'hot-runner') {
    for (const instance of instances) {
      const point = mapper.map(instance.cxMm, instance.cyMm)
      line(sheet, 'GATE', center[0], center[1], point[0], point[1])
      circle(sheet, 'GATE', point[0], point[1], 1.7)
    }
    return
  }
  for (const instance of instances) {
    if (type === 'pin-point') {
      const gate = mapper.map(instance.cxMm, instance.cyMm)
      line(sheet, 'GATE', center[0], center[1], gate[0], gate[1])
      circle(sheet, 'GATE', gate[0], gate[1], 1.2)
      text(sheet, 'GATE', gate[0] + 2, gate[1] - 1.5, '点浇口', 1.9)
      continue
    }
    const sign = instance.cxMm > 0.1 ? 1 : instance.cxMm < -0.1 ? -1 : 1
    const gateXMm = instance.cxMm + (sign * product.widthMm) / 2
    const gateYMm = instance.cyMm
    const branch = mapper.map(0, instance.cyMm)
    const gate = mapper.map(gateXMm, gateYMm)
    polyline(sheet, 'GATE', [[center[0], center[1]], [branch[0], branch[1]], [gate[0], gate[1]]], false)
    const sideA = mapper.map(gateXMm - sign * 4, gateYMm + 1.3)
    const sideB = mapper.map(gateXMm - sign * 4, gateYMm - 1.3)
    polyline(sheet, 'GATE', [[gate[0], gate[1]], [sideA[0], sideA[1]], [sideB[0], sideB[1]]], true)
    text(sheet, 'GATE', gate[0] + 2.5, gate[1] - 2.2, 'G', 1.9, { anchor: 'middle', movable: true })
  }
}

function drawEjectorPinsTop(sheet, design, mapper) {
  const pins = ejectorPins(design)
  for (const pin of pins) {
    const point = mapper.map(pin.xMm, pin.yMm)
    circle(sheet, 'EJECTOR', point[0], point[1], Math.max(0.8, (pin.diaMm / 2) * mapper.scale))
  }
  const mold = moldSize(design)
  const offsetX = Math.max(10, mold.wMm / 2 - 65)
  const offsetY = Math.max(10, mold.lMm / 2 - 65)
  for (const signX of [-1, 1]) {
    for (const signY of [-1, 1]) {
      const point = mapper.map(signX * offsetX, signY * offsetY)
      circle(sheet, 'CENTER', point[0], point[1], 1.5)
    }
  }
  return pins
}

function drawSlidersTop(sheet, design, mapper) {
  const sliders = design && Array.isArray(design.sliders) ? design.sliders : []
  const inserts = insertSizes(design)
  for (const slider of sliders) {
    const direction = toText(slider.direction, '+X')
    const size = slider.size && typeof slider.size === 'object' ? slider.size : {}
    const sizeX = Math.max(20, finite(size.xMm, 60))
    const sizeY = Math.max(20, finite(size.yMm, 50))
    const sign = direction.charAt(0) === '-' ? -1 : 1
    const horizontal = direction.endsWith('X')
    const dx = horizontal ? sign * (inserts.cavity.xMm / 2 + sizeX / 2) : 0
    const dy = horizontal ? 0 : sign * (inserts.cavity.yMm / 2 + sizeY / 2)
    const r = mapper.rectFor(dx, dy, sizeX, sizeY)
    rect(sheet, 'OUTLINE', r.x, r.y, r.w, r.h)
    const label = toText(slider.kind, 'slider') === 'lifter' ? '斜顶' : '滑块'
    text(sheet, 'TEXT', r.x + r.w / 2, r.y + r.h / 2 + 1, label, 2.1, { anchor: 'middle' })
  }
}

function drawTopDimensions(sheet, design, mapper, baseRect) {
  const mold = moldSize(design)
  const cavity = design && design.cavity && typeof design.cavity === 'object' ? design.cavity : {}
  const bottom = baseRect.y + baseRect.h
  dimensionH(sheet, baseRect.x, baseRect.x + baseRect.w, bottom + 10, formatMm(mold.lMm) + ' mm', bottom)
  dimensionV(sheet, baseRect.y, baseRect.y + baseRect.h, baseRect.x - 12, formatMm(mold.wMm) + ' mm', baseRect.x)
  const instances = cavityInstances(design)
  if (finite(cavity.count, instances.length) > 1) {
    const pitchX = finite(cavity.pitchXMm, 0)
    const pitchY = finite(cavity.pitchYMm, 0)
    const top = baseRect.y
    if (pitchY > 0) {
      const center = mapper.map(0, 0)
      dimensionH(sheet, center[0] - (pitchY * mapper.scale) / 2, center[0] + (pitchY * mapper.scale) / 2, top - 9, 'P' + formatMm(pitchY), top)
    }
    if (pitchX > 0) {
      const center = mapper.map(0, 0)
      dimensionV(sheet, center[1] - (pitchX * mapper.scale) / 2, center[1] + (pitchX * mapper.scale) / 2, baseRect.x + baseRect.w + 10, 'P' + formatMm(pitchX), baseRect.x + baseRect.w)
    }
  }
  const cooling = coolingInfo(design)
  leader(sheet, baseRect.x + baseRect.w - 8, baseRect.y + 8, baseRect.x + baseRect.w + 4, baseRect.y - 4, baseRect.x + baseRect.w + 12, baseRect.y - 6, '冷却 Φ' + formatMm(cooling.diameterMm))
}

function drawSerpentineTop(sheet, mapper, config) {
  const count = clamp(Math.round(finite(config.passes, 4)), 2, 14)
  const widthMm = Math.max(20, finite(config.widthMm, 100))
  const lengthMm = Math.max(20, finite(config.lengthMm, 100))
  const halfWidth = Math.max(4, widthMm / 2 - 12)
  const halfLength = Math.max(4, lengthMm / 2 - 12)
  const pitch = Math.max(4, finite(config.pitchMm, 25))
  const step = Math.min(pitch, (halfWidth * 2) / Math.max(1, count - 1))
  const baseOffset = finite(config.offsetMm, 60)
  const start = -halfWidth + (baseOffset % Math.max(1, step))
  const points = []
  for (let index = 0; index < count; index += 1) {
    const x = clamp(start + index * step, -halfWidth, halfWidth)
    const forward = index % 2 === 0
    points.push([finite(config.centerXMm, 0) + x, finite(config.centerYMm, 0) + (forward ? -halfLength : halfLength)])
    points.push([finite(config.centerXMm, 0) + x, finite(config.centerYMm, 0) + (forward ? halfLength : -halfLength)])
  }
  const paper = points.map((point) => mapper.map(point[0], point[1]))
  polyline(sheet, 'COOLING', paper, false)
  circle(sheet, 'COOLING', paper[0][0], paper[0][1], 1.2)
  circle(sheet, 'COOLING', paper[paper.length - 1][0], paper[paper.length - 1][1], 1.2)
  const label = toText(config.label, '')
  if (label) text(sheet, 'COOLING', paper[0][0] - 2.2, paper[0][1] - 1.6, label, 2.1, { anchor: 'end', movable: true })
}

/** 总装图俯视：模架外形、镶件、型腔排布、流道/浇口、水路、顶针、滑块与关键尺寸。 */
function drawAssemblyTopView(sheet, design, box) {
  const mold = moldSize(design)
  const scale = fitScale(mold.lMm + 60, mold.wMm + 60, box.w, box.h)
  const mapper = makeTopMapper(box, scale)
  const footprint = drawMoldFootprintTop(sheet, design, mapper)
  drawGuidePinsTop(sheet, design, mapper)
  drawSlidersTop(sheet, design, mapper)
  const cooling = coolingInfo(design)
  const inserts = insertSizes(design)
  const cavityCircuits = cooling.circuits.filter((circuit) => circuit && circuit.side === 'cavity')
  cavityCircuits.forEach((circuit, index) => {
    drawSerpentineTop(sheet, mapper, {
      widthMm: inserts.cavity.xMm,
      lengthMm: inserts.cavity.yMm,
      passes: finite(circuit.loops, 4),
      pitchMm: cooling.pitchMm,
      offsetMm: index * (cooling.pitchMm / 2),
      label: circuit.id,
    })
  })
  drawSprueTop(sheet, design, mapper)
  drawGatingTop(sheet, design, mapper)
  drawEjectorPinsTop(sheet, design, mapper)
  drawTopDimensions(sheet, design, mapper, footprint.baseRect)
  const labelY = Math.min(box.y + box.h, footprint.baseRect.y + footprint.baseRect.h + 22)
  text(sheet, 'TEXT', box.x + box.w / 2, labelY, '俯视图（动模侧：型腔排布 / 流道 / 水路 / 顶针）', 3, { anchor: 'middle', bold: true })
  text(sheet, 'TEXT', box.x + box.w / 2, labelY + 5, '比例 ' + scaleLabelOf(scale), 2.4, { anchor: 'middle' })
  return scale
}

/** 总装图主剖视：沿模架长度方向剖开，画板厚、镶件、产品型腔、导柱、顶针、浇口套。 */
function drawSectionView(sheet, design, box) {
  const mold = moldSize(design)
  const product = productSize(design)
  const stack = plateStackOf(design)
  const inserts = insertSizes(design)
  const totalHeight = sumNumbers(Object.keys(stack).map((key) => stack[key]))
  const scale = fitScale(mold.lMm + 90, totalHeight + 40, box.w, box.h - 12)
  const paperWidth = mold.lMm * scale
  const cx = box.x + box.w / 2
  const paperHeight = totalHeight * scale
  const bottomY = box.y + (box.h - 34 + paperHeight) / 2
  const half = paperWidth / 2
  const plates = []
  let cursor = bottomY
  for (const key of PLATE_ORDER_BOTTOM_UP) {
    const thickness = finite(stack[key], 0)
    if (thickness <= 0) continue
    plates.push({ key, thickness, yBottom: cursor, yTop: cursor - thickness * scale })
    cursor -= thickness * scale
  }
  const stackTop = cursor
  const byKey = {}
  for (const plate of plates) byKey[plate.key] = plate
  const cavityPlate = byKey.cavityPlateMm || plates[plates.length - 1]
  const corePlate = byKey.corePlateMm || cavityPlate
  const partingY = corePlate.yTop
  const plateEdge = 6

  for (const plate of plates) {
    rect(sheet, 'OUTLINE', cx - half, plate.yTop, paperWidth, plate.thickness * scale)
    const inner = plate.key === 'cavityPlateMm' || plate.key === 'corePlateMm'
    if (inner) {
      const pocketHalf = (inserts.cavity.yMm * scale) / 2
      const band = half - pocketHalf - plateEdge * 2
      if (band > 2) {
        hatchRect(sheet, cx - half + plateEdge, plate.yTop + 1, band, plate.thickness * scale - 2, 3, 'HATCH')
        hatchRect(sheet, cx + pocketHalf + plateEdge, plate.yTop + 1, band, plate.thickness * scale - 2, 3, 'HATCH')
      }
    } else {
      hatchRect(sheet, cx - half + plateEdge, plate.yTop + 1, paperWidth - plateEdge * 2, Math.max(0.5, plate.thickness * scale - 2), 3, 'HATCH')
    }
  }

  const cavityInsertZ = Math.max(2, inserts.cavity.zMm * scale)
  const coreInsertZ = Math.max(2, inserts.core.zMm * scale)
  const pocketWidth = Math.min(paperWidth - plateEdge * 4, inserts.cavity.yMm * scale)
  rect(sheet, 'OUTLINE', cx - pocketWidth / 2, Math.max(cavityPlate.yTop + 1, partingY - cavityInsertZ), pocketWidth, Math.min(cavityInsertZ, cavityPlate.thickness * scale - 2))
  rect(sheet, 'OUTLINE', cx - pocketWidth / 2, partingY, pocketWidth, Math.min(coreInsertZ, corePlate.thickness * scale - 2))

  const partingPosition = finite(design.product && design.product.partingPositionMm, product.heightMm / 2)
  const productTopY = partingY - (product.heightMm - partingPosition) * scale
  const productBottomY = partingY + partingPosition * scale
  const productWidth = Math.min(paperWidth - 20, product.lengthMm * scale)
  rect(sheet, 'OUTLINE', cx - productWidth / 2, productTopY, productWidth, productBottomY - productTopY)
  line(sheet, 'CENTER', cx - half - 6, partingY, cx + half + 6, partingY)
  text(sheet, 'CENTER', cx + half + 8, partingY + 1, 'PL 分型面', 2.2)

  const sprueHalf = 3
  line(sheet, 'GATE', cx - sprueHalf, stackTop, cx - 1, productTopY)
  line(sheet, 'GATE', cx + sprueHalf, stackTop, cx + 1, productTopY)
  leader(sheet, cx + sprueHalf, stackTop + 1, cx + 9, stackTop - 6, cx + 17, stackTop - 6, '浇口套')

  const base = moldBaseOf(design)
  const guide = base.guide && typeof base.guide === 'object' ? base.guide : {}
  const guideDia = Math.max(8, finite(guide.pinDiaMm, 20))
  const guideOffset = Math.max(10, (mold.lMm / 2 - 30) * scale)
  for (const sign of [-1, 1]) {
    const x = cx + sign * guideOffset
    rect(sheet, 'OUTLINE', x - (guideDia * scale) / 2, stackTop, guideDia * scale, corePlate.yBottom - stackTop)
    line(sheet, 'CENTER', x, stackTop - 3, x, corePlate.yBottom + 3)
  }

  const firstEjectorPlate = byKey.ejectorPlateMm || plates[0]
  const pinStartY = firstEjectorPlate.yTop
  const pinEndY = partingY + partingPosition * scale
  const pins = ejectorPins(design)
  for (const pin of pins) {
    if (Math.abs(pin.yMm) > mold.lMm / 2) continue
    const x = cx + pin.yMm * scale
    const width = Math.max(0.8, pin.diaMm * scale)
    line(sheet, 'EJECTOR', x - width / 2, pinStartY, x - width / 2, pinEndY)
    line(sheet, 'EJECTOR', x + width / 2, pinStartY, x + width / 2, pinEndY)
  }

  const koHole = design.ejection && design.ejection.koHole ? design.ejection.koHole : {}
  const koDia = Math.max(15, finite(koHole.diaMm, 32))
  const koY = byKey.bottomClampMm ? byKey.bottomClampMm.yTop : bottomY - 25 * scale
  const koPaper = Math.max(2, koDia * scale)
  rect(sheet, 'OUTLINE', cx - koPaper / 2, koY, koPaper, (byKey.bottomClampMm ? byKey.bottomClampMm.thickness * scale : 20))
  text(sheet, 'TEXT', cx, bottomY + 6, 'KO 孔', 2.1, { anchor: 'middle' })

  for (const plate of plates) {
    const midY = (plate.yTop + plate.yBottom) / 2 + 1
    const label = PLATE_LABELS[plate.key] || plate.key
    text(sheet, 'TEXT', cx + half + 8, midY, label + ' ' + formatMm(plate.thickness), 2.1)
    line(sheet, 'TEXT', cx + half + 2, midY - 1, cx + half + 7, midY - 1)
  }

  const dimX = cx - half - 16
  dimensionV(sheet, stackTop, bottomY, dimX, 'H' + formatMm(totalHeight), cx - half)
  dimensionV(sheet, cavityPlate.yTop, cavityPlate.yBottom, dimX - 12, 'A' + formatMm(cavityPlate.thickness), cx - half)
  if (corePlate !== cavityPlate) {
    dimensionV(sheet, corePlate.yTop, corePlate.yBottom, dimX - 24, 'B' + formatMm(corePlate.thickness), cx - half)
  }

  const arrows = [
    [cx - half - 4, stackTop - 8, cx - half + 8, stackTop - 16],
    [cx + half + 4, stackTop - 8, cx + half - 8, stackTop - 16],
  ]
  for (const arrow of arrows) {
    line(sheet, 'FRAME', arrow[0], arrow[1], arrow[2], arrow[3])
    line(sheet, 'FRAME', arrow[2], arrow[3], arrow[2] + (arrow[0] > cx ? -2.5 : 2.5), arrow[3] + 1.5)
  }
  text(sheet, 'TEXT', cx - half - 2, stackTop - 18, 'A', 3.2, { anchor: 'middle', bold: true })
  text(sheet, 'TEXT', cx + half + 2, stackTop - 18, 'A', 3.2, { anchor: 'middle', bold: true })
  const labelY = bottomY + 20
  text(sheet, 'TEXT', box.x + box.w / 2, labelY, 'A—A 剖视（沿模架长度方向）', 3, { anchor: 'middle', bold: true })
  text(sheet, 'TEXT', box.x + box.w / 2, labelY + 5, '比例 ' + scaleLabelOf(scale), 2.4, { anchor: 'middle' })
  return { scale, plates, partingY }
}

/** 型腔 / 型芯镶件图：轮廓、产品投影、螺钉沉孔、冷却孔、浇口/顶针、侧视厚度与参数表。 */
function drawInsertDetailSheet(sheet, design, kind, layout) {
  const inserts = insertSizes(design)
  const insert = kind === 'cavity' ? inserts.cavity : inserts.core
  const record = kind === 'cavity' ? inserts.cavityRecord : inserts.coreRecord
  const product = productSize(design)
  const instances = cavityInstances(design)
  const cooling = coolingInfo(design)
  const isCavity = kind === 'cavity'
  const box = layout.main
  const scale = fitScale(Math.max(insert.xMm, insert.yMm) + 80, Math.max(insert.xMm, insert.yMm) + 80, box.w, box.h)
  const mapper = makeTopMapper(box, scale)
  const outline = mapper.rectFor(0, 0, insert.xMm, insert.yMm)
  roundedRect(sheet, 'OUTLINE', outline.x, outline.y, outline.w, outline.h, 3)
  text(sheet, 'TEXT', outline.x + 2, outline.y - 2, isCavity ? '型腔镶件（俯视，分型面侧）' : '型芯镶件（俯视，分型面侧）', 2.2)
  for (const instance of instances) {
    const r = mapper.rectFor(instance.cxMm, instance.cyMm, product.widthMm, product.lengthMm)
    roundedRect(sheet, isCavity ? 'OUTLINE' : 'HIDDEN', r.x, r.y, r.w, r.h, Math.min(2.5, Math.min(r.w, r.h) / 6))
    if (isCavity) {
      const sign = instance.cxMm > 0.1 ? 1 : instance.cxMm < -0.1 ? -1 : 1
      const gateXMm = instance.cxMm + (sign * product.widthMm) / 2
      const gate = mapper.map(gateXMm, instance.cyMm)
      const back = mapper.map(gateXMm - sign * 5, instance.cyMm + 1.4)
      const back2 = mapper.map(gateXMm - sign * 5, instance.cyMm - 1.4)
      polyline(sheet, 'GATE', [[gate[0], gate[1]], [back[0], back[1]], [back2[0], back2[1]]], true)
      text(sheet, 'GATE', gate[0], gate[1] - 2, '浇口', 1.9, { anchor: 'middle' })
    }
  }
  const pocketOffsetX = Math.max(8, insert.xMm / 2 - 16)
  const pocketOffsetY = Math.max(8, insert.yMm / 2 - 16)
  for (const signX of [-1, 1]) {
    for (const signY of [-1, 1]) {
      const point = mapper.map(signX * pocketOffsetX, signY * pocketOffsetY)
      circle(sheet, 'OUTLINE', point[0], point[1], Math.max(1, 5 * scale))
      line(sheet, 'CENTER', point[0] - 3, point[1], point[0] + 3, point[1])
      line(sheet, 'CENTER', point[0], point[1] - 3, point[0], point[1] + 3)
    }
  }
  const coolingRadius = Math.max(0.8, (cooling.diameterMm / 2) * scale)
  const halfWidth = Math.max(10, insert.xMm / 2 - 10)
  const halfLength = Math.max(10, insert.yMm / 2 - 10)
  const step = Math.max(8, cooling.pitchMm)
  const channelOffsets = []
  for (let offset = -halfWidth; offset <= halfWidth + 0.01; offset += step) channelOffsets.push(offset)
  if (channelOffsets.length < 2) channelOffsets.push(0, halfWidth)
  for (const offset of channelOffsets) {
    const pointA = mapper.map(offset, -halfLength)
    const pointB = mapper.map(offset, halfLength)
    line(sheet, 'COOLING', pointA[0], pointA[1], pointB[0], pointB[1])
    circle(sheet, 'COOLING', pointA[0], pointA[1], coolingRadius)
    circle(sheet, 'COOLING', pointB[0], pointB[1], coolingRadius)
  }
  if (!isCavity) {
    const pins = ejectorPins(design)
    for (const pin of pins) {
      const point = mapper.map(pin.xMm, pin.yMm)
      circle(sheet, 'EJECTOR', point[0], point[1], Math.max(0.8, (pin.diaMm / 2) * scale))
    }
  }
  dimensionH(sheet, outline.x, outline.x + outline.w, outline.y + outline.h + 10, formatMm(insert.yMm), outline.y + outline.h)
  dimensionV(sheet, outline.y, outline.y + outline.h, outline.x - 12, formatMm(insert.xMm), outline.x)
  const pitchY = finite(design.cavity && design.cavity.pitchYMm, 0)
  if (instances.length > 1 && pitchY > 0) {
    const center = mapper.map(0, 0)
    dimensionH(sheet, center[0] - (pitchY * scale) / 2, center[0] + (pitchY * scale) / 2, outline.y - 8, 'P' + formatMm(pitchY), outline.y)
  }
  leader(sheet, mapper.map(0, insert.yMm / 2 - 10)[0], mapper.map(0, insert.yMm / 2 - 10)[1], outline.x + outline.w + 3, outline.y + outline.h - 8, outline.x + outline.w + 12, outline.y + outline.h - 10, '冷却 Φ' + formatMm(cooling.diameterMm) + '，距型面 ' + formatMm(cooling.distanceMm))
  const depth = isCavity ? finite(design.product && design.product.cavityDepthMm, 0) : finite(design.product && design.product.coreHeightMm, 0)
  const side = layout.side
  drawInsertSideSection(sheet, side, insert, depth, scale, isCavity)
  const boxLabelY = Math.min(box.y + box.h + 8, sheet.heightMm - 60)
  text(sheet, 'TEXT', box.x + box.w / 2, boxLabelY, isCavity ? '型腔镶件主视图' : '型芯镶件主视图', 2.8, { anchor: 'middle', bold: true })
  text(sheet, 'TEXT', box.x + box.w / 2, boxLabelY + 4.6, '比例 ' + scaleLabelOf(scale), 2.2, { anchor: 'middle' })
  return { scale, record, insert }
}

function drawInsertSideSection(sheet, box, insert, depth, scale, isCavity) {
  const height = Math.max(1, insert.zMm * scale)
  const width = Math.min(box.w, Math.max(30, insert.xMm * scale))
  const x = box.x + (box.w - width) / 2
  const y = box.y + Math.max(6, (box.h - height) / 2)
  rect(sheet, 'OUTLINE', x, y, width, height)
  hatchRect(sheet, x + 3, y + 3, width - 6, height - 6, 2.6, 'HATCH')
  const cavityDepth = Math.max(2, Math.min(depth, insert.zMm - 4) * scale)
  line(sheet, 'OUTLINE', x + 4, y + height - cavityDepth, x + width - 4, y + height - cavityDepth)
  dimensionV(sheet, y, y + height, x - 8, formatMm(insert.zMm), x)
  dimensionV(sheet, y + height - cavityDepth, y + height, x + width + 8, (isCavity ? '腔深 ' : '芯高 ') + formatMm(depth), x + width)
  text(sheet, 'TEXT', box.x + box.w / 2, Math.max(box.y + 4, y - 4), (isCavity ? '型腔' : '型芯') + '镶件侧视（厚度 ' + formatMm(insert.zMm) + ' mm）', 2.2, { anchor: 'middle' })
}

/** 顶针布置图：模架/镶件/产品轮廓 + 顶针、回针、导柱、KO 孔与间距尺寸。 */
function drawEjectorLayoutView(sheet, design, box) {
  const mold = moldSize(design)
  const product = productSize(design)
  const inserts = insertSizes(design)
  const instances = cavityInstances(design)
  const pins = ejectorPins(design)
  const ejection = design.ejection && typeof design.ejection === 'object' ? design.ejection : {}
  const scale = fitScale(mold.lMm + 60, mold.wMm + 60, box.w, box.h)
  const mapper = makeTopMapper(box, scale)
  const baseRect = mapper.rectFor(0, 0, mold.wMm, mold.lMm)
  rect(sheet, 'OUTLINE', baseRect.x, baseRect.y, baseRect.w, baseRect.h)
  const insertRect = mapper.rectFor(0, 0, inserts.core.xMm, inserts.cavity.yMm)
  rect(sheet, 'HIDDEN', insertRect.x, insertRect.y, insertRect.w, insertRect.h)
  for (const instance of instances) {
    const r = mapper.rectFor(instance.cxMm, instance.cyMm, product.widthMm, product.lengthMm)
    roundedRect(sheet, 'OUTLINE', r.x, r.y, r.w, r.h, Math.min(2.5, Math.min(r.w, r.h) / 6))
  }
  drawGuidePinsTop(sheet, design, mapper)
  pins.forEach((pin, index) => {
    const point = mapper.map(pin.xMm, pin.yMm)
    circle(sheet, 'EJECTOR', point[0], point[1], Math.max(0.8, (pin.diaMm / 2) * scale))
    text(sheet, 'EJECTOR', point[0] + 1.6, point[1] - 1.4, 'EJ' + String(index + 1), 1.9, { movable: true })
  })
  const springRadius = 2.1
  const base = moldBaseOf(design)
  const guide = base.guide && typeof base.guide === 'object' ? base.guide : {}
  const guideDia = Math.max(8, finite(guide.pinDiaMm, 20))
  const returnX = Math.max(10, mold.wMm / 2 - guideDia - 32)
  const returnY = Math.max(10, mold.lMm / 2 - guideDia - 32)
  for (const signX of [-1, 1]) {
    for (const signY of [-1, 1]) {
      const point = mapper.map(signX * returnX, signY * returnY)
      circle(sheet, 'EJECTOR', point[0], point[1], 1.6)
      circle(sheet, 'CENTER', point[0], point[1], springRadius)
    }
  }
  const koHole = ejection.koHole && typeof ejection.koHole === 'object' ? ejection.koHole : {}
  const koDia = Math.max(15, finite(koHole.diaMm, 32))
  const koCount = Math.max(1, Math.round(finite(koHole.count, 2)))
  const koOffset = Math.max(30, Math.min(90, mold.lMm / 5))
  for (let index = 0; index < koCount; index += 1) {
    const offset = koCount === 1 ? 0 : (index === 0 ? -1 : 1) * koOffset
    const point = mapper.map(0, offset)
    circle(sheet, 'CENTER', point[0], point[1], Math.max(1.5, (koDia / 2) * scale))
    text(sheet, 'TEXT', point[0], point[1] + 1, 'KO' + (index + 1), 2, { anchor: 'middle', movable: true })
  }
  const ejectorPlate = design.ejection && design.ejection.pins && design.ejection.pins.length > 0
    ? { x: baseRect.x + 18, y: baseRect.y + 18, w: baseRect.w - 36, h: baseRect.h - 36 }
    : null
  if (ejectorPlate && ejectorPlate.w > 10 && ejectorPlate.h > 10) {
    rect(sheet, 'HIDDEN', ejectorPlate.x, ejectorPlate.y, ejectorPlate.w, ejectorPlate.h)
    text(sheet, 'HIDDEN', ejectorPlate.x + 2, ejectorPlate.y + 4, '顶针板轮廓', 1.9, { movable: true })
  }
  const pinXs = pins.map((pin) => pin.xMm)
  const pinYs = pins.map((pin) => pin.yMm)
  if (pinYs.length > 1) {
    const minY = Math.min.apply(null, pinYs)
    const maxY = Math.max.apply(null, pinYs)
    if (maxY - minY > 1) {
      const leftPoint = mapper.map(0, minY)
      const rightPoint = mapper.map(0, maxY)
      dimensionH(sheet, leftPoint[0], rightPoint[0], baseRect.y - 8, 'Pn' + formatMm(maxY - minY), baseRect.y)
    }
  }
  if (pinXs.length > 1) {
    const minX = Math.min.apply(null, pinXs)
    const maxX = Math.max.apply(null, pinXs)
    if (maxX - minX > 1) {
      const topPoint = mapper.map(maxX, 0)
      const bottomPoint = mapper.map(minX, 0)
      dimensionV(sheet, topPoint[1], bottomPoint[1], baseRect.x + baseRect.w + 12, 'Pm' + formatMm(maxX - minX), baseRect.x + baseRect.w)
    }
  }
  if (koCount > 1) {
    const pointA = mapper.map(0, -koOffset)
    const pointB = mapper.map(0, koOffset)
    dimensionH(sheet, pointA[0], pointB[0], baseRect.y + baseRect.h + 20, 'KO 中心距 ' + formatMm(koOffset * 2), baseRect.y + baseRect.h + 10)
  }
  dimensionH(sheet, baseRect.x, baseRect.x + baseRect.w, baseRect.y + baseRect.h + 10, formatMm(mold.lMm) + ' mm', baseRect.y + baseRect.h)
  dimensionV(sheet, baseRect.y, baseRect.y + baseRect.h, baseRect.x - 12, formatMm(mold.wMm) + ' mm', baseRect.x)
  const summary = ejection.pinSummary && typeof ejection.pinSummary === 'object' ? ejection.pinSummary : {}
  const labelY = Math.min(box.y + box.h + 16, baseRect.y + baseRect.h + 36)
  text(sheet, 'TEXT', box.x + box.w / 2, labelY, '顶针布置图（顶针 ' + formatMm(summary.count || pins.length) + ' 支）', 2.8, { anchor: 'middle', bold: true })
  text(sheet, 'TEXT', box.x + box.w / 2, labelY + 4.6, '比例 ' + scaleLabelOf(scale), 2.2, { anchor: 'middle' })
  return { scale, baseRect }
}

/** 冷却水路图：模架/镶件/产品轮廓 + 型腔与型芯回路、进出水、口径与间距。 */
function drawCoolingLayoutView(sheet, design, box) {
  const mold = moldSize(design)
  const inserts = insertSizes(design)
  const cooling = coolingInfo(design)
  const scale = fitScale(mold.lMm + 60, mold.wMm + 60, box.w, box.h)
  const mapper = makeTopMapper(box, scale)
  const baseRect = mapper.rectFor(0, 0, mold.wMm, mold.lMm)
  rect(sheet, 'OUTLINE', baseRect.x, baseRect.y, baseRect.w, baseRect.h)
  const insertRect = mapper.rectFor(0, 0, inserts.cavity.xMm, inserts.cavity.yMm)
  rect(sheet, 'HIDDEN', insertRect.x, insertRect.y, insertRect.w, insertRect.h)
  const product = productSize(design)
  for (const instance of cavityInstances(design)) {
    const r = mapper.rectFor(instance.cxMm, instance.cyMm, product.widthMm, product.lengthMm)
    roundedRect(sheet, 'OUTLINE', r.x, r.y, r.w, r.h, Math.min(2.5, Math.min(r.w, r.h) / 6))
  }
  drawGuidePinsTop(sheet, design, mapper)
  const circuits = cooling.circuits
  circuits.forEach((circuit, index) => {
    if (!circuit || typeof circuit !== 'object') return
    const passes = Math.max(2, finite(circuit.loops, 4))
    drawSerpentineTop(sheet, mapper, {
      widthMm: inserts.cavity.xMm,
      lengthMm: inserts.cavity.yMm,
      passes,
      pitchMm: cooling.pitchMm,
      offsetMm: index * (cooling.pitchMm / 2),
      label: '',
    })
  })
  const circuitLabelY = Math.min(box.y + 22 + circuits.length * 6, box.y + box.h - 6)
  circuits.forEach((circuit, index) => {
    if (!circuit || typeof circuit !== 'object') return
    text(sheet, 'COOLING', insertRect.x + 3, circuitLabelY - index * 6,
      toText(circuit.id, 'C' + (index + 1)), 2.1, { anchor: 'start' })
  })
  const firstPoint = mapper.map(-inserts.cavity.xMm / 2 + 10, -inserts.cavity.yMm / 2 + 8)
  leader(sheet, firstPoint[0], firstPoint[1], insertRect.x - 8, insertRect.y - 8, insertRect.x - 16, insertRect.y - 12, '总长 ' + formatMm(cooling.totalLengthMm) + ' mm')
  leader(sheet, insertRect.x + insertRect.w, insertRect.y + insertRect.h / 2, insertRect.x + insertRect.w + 8, insertRect.y + insertRect.h / 2 - 4, insertRect.x + insertRect.w + 14, insertRect.y + insertRect.h / 2 - 6, 'Φ' + formatMm(cooling.diameterMm) + ' 水路')
  circuits.forEach((circuit, index) => {
    if (!circuit || typeof circuit !== 'object') return
    const inlet = mapper.map(-inserts.cavity.xMm / 2 + 12, -inserts.cavity.yMm / 2 + 14 + index * 3)
    const outlet = mapper.map(inserts.cavity.xMm / 2 - 12, inserts.cavity.yMm / 2 - 14 - index * 3)
    // 进出水标签放到回路外形左右两列，按序号错开，避免与回路编号、尺寸线互压
    text(sheet, 'COOLING', insertRect.x - 4, insertRect.y + 14 + index * 6,
      'IN-' + toText(circuit.id, 'C'), 1.8, { anchor: 'end' })
    text(sheet, 'COOLING', insertRect.x + insertRect.w + 4,
      insertRect.y + insertRect.h - 14 - index * 6,
      'OUT-' + toText(circuit.id, 'C'), 1.8, { anchor: 'start' })
    const arrow = mapper.map(0, -inserts.cavity.yMm / 2 + 18 + index * 4)
    arrowHead(sheet, arrow[0], arrow[1], 0, 1, 1.6)
  })
  if (cooling.circuits.length > 0) {
    const channelA = mapper.map(-inserts.cavity.xMm / 2 + 20, inserts.cavity.yMm / 2 - 12)
    const channelB = mapper.map(-inserts.cavity.xMm / 2 + 20, inserts.cavity.yMm / 2 - 12 - cooling.pitchMm)
    dimensionV(sheet, channelA[1], channelB[1], insertRect.x - 8, 'S' + formatMm(cooling.pitchMm), insertRect.x)
    // 距型面数值已写入视图副标题，这里不再重复引线，避免引线与尺寸线互压
  }
  dimensionH(sheet, baseRect.x, baseRect.x + baseRect.w, baseRect.y + baseRect.h + 10, formatMm(mold.lMm) + ' mm', baseRect.y + baseRect.h)
  dimensionV(sheet, baseRect.y, baseRect.y + baseRect.h, baseRect.x - 12, formatMm(mold.wMm) + ' mm', baseRect.x)
  const labelY = Math.min(box.y + box.h, baseRect.y + baseRect.h + 22)
  text(sheet, 'TEXT', box.x + box.w / 2, labelY, '冷却水路图（' + circuits.length + ' 回路，Φ' + formatMm(cooling.diameterMm) + ' mm）', 2.8, { anchor: 'middle', bold: true })
  text(sheet, 'TEXT', box.x + box.w / 2, labelY + 4.6, '比例 ' + scaleLabelOf(scale) + '；距型面 ' + formatMm(cooling.distanceMm) + ' mm，间距 ' + formatMm(cooling.pitchMm) + ' mm', 2.2, { anchor: 'middle' })
  return { scale, baseRect }
}

function asciiSlug(value) {
  const ascii = String(value === undefined || value === null ? '' : value)
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toUpperCase()
  return ascii === '' ? 'MOLD' : ascii.slice(0, 24)
}

function designMaterialLabel(design) {
  const base = moldBaseOf(design)
  const inserts = design && Array.isArray(design.inserts) ? design.inserts : []
  const insertIds = []
  for (const insert of inserts) {
    const id = toText(insert && insert.materialId, '')
    if (id && !insertIds.includes(id)) insertIds.push(id)
  }
  const baseMaterial = toText(base.material, 'S50C')
  return insertIds.length > 0 ? baseMaterial + ' + ' + insertIds.join(' / ') : baseMaterial
}

function designWeight(design) {
  const base = moldBaseOf(design)
  const inserts = design && Array.isArray(design.inserts) ? design.inserts : []
  const insertWeight = sumNumbers(inserts.map((insert) => finite(insert && insert.blankWeightKg, 0)))
  return round1(Math.max(0, finite(base.weightKg, 0) + insertWeight))
}

function moneyText(value, fallback) {
  const number = finite(value, NaN)
  if (!Number.isFinite(number) || number <= 0) return toText(fallback, '见报价单')
  return formatMm(round2(number), 2) + ' CNY'
}

function designParameterRows(design, options, process, cost) {
  const cavity = design && design.cavity && typeof design.cavity === 'object' ? design.cavity : {}
  const base = moldBaseOf(design)
  const gating = gatingOf(design)
  const cooling = coolingInfo(design)
  const ejection = design && design.ejection && typeof design.ejection === 'object' ? design.ejection : {}
  const pinSummary = ejection.pinSummary && typeof ejection.pinSummary === 'object' ? ejection.pinSummary : {}
  const machine = design && design.machine && typeof design.machine === 'object' ? design.machine : {}
  const stack = plateStackOf(design)
  const qualityLabel = options && options.precision ? String(options.precision) : 'standard'
  const leadDays = process && Number.isFinite(Number(process.leadTimeDays)) ? formatMm(process.leadTimeDays, 0) + ' 个工作日' : '见工艺卡'
  return [
    ['产品 / 材料', toText(design.product && design.product.name, '产品') + ' / ' + toText(design.product && design.product.materialName, '-')],
    ['腔数 / 排位', formatMm(cavity.count, 0) + ' 腔（' + toText(cavity.layout, '1x1') + '）'],
    ['模架型号', toText(base.seriesName, '') + ' ' + toText(base.code, '')],
    ['模架外形', formatMm(base.wMm) + ' × ' + formatMm(base.lMm) + ' × ' + formatMm(base.heightMm) + ' mm'],
    ['A / B 板厚', formatMm(stack.cavityPlateMm) + ' / ' + formatMm(stack.corePlateMm) + ' mm'],
    ['镶件材料', designMaterialLabel(design)],
    ['浇注系统', toText(GATE_LABELS[toText(gating.type, '')], '侧浇口') + '，流道 Φ' + formatMm(gating.runner && gating.runner.diameterMm) + ' mm'],
    ['冷却系统', 'Φ' + formatMm(cooling.diameterMm) + ' mm × ' + cooling.circuits.length + ' 回路，总长 ' + formatMm(cooling.totalLengthMm) + ' mm'],
    ['顶出系统', 'Φ' + formatMm(pinSummary.diaMm) + ' × ' + formatMm(pinSummary.lengthMm) + ' mm 顶针 ' + formatMm(pinSummary.count, 0) + ' 支'],
    ['注塑机', formatMm(machine.tonnageT, 0) + ' T（估算锁模力 ' + formatMm(machine.clampForceT, 1) + ' T）'],
    ['精度 / 交期', qualityLabel + ' / ' + leadDays],
    ['参考报价', moneyText(cost && cost.totalCny, '见报价单')],
  ]
}

const GATE_LABELS = { side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }

function bomRowsOf(design) {
  const parts = design && Array.isArray(design.standardParts) ? design.standardParts : []
  return parts.slice(0, 15).map((line, index) => [
    String(finite(line.no, index + 1)),
    toText(line.category, ''),
    toText(line.name, ''),
    toText(line.spec, ''),
    toText(line.material, ''),
    formatMm(line.qty, 0),
    toText(line.unit, '件'),
    formatMm(round2(line.unitPriceCny), 2),
    formatMm(round2(line.amountCny), 2),
    '',
  ])
}

function assemblyNotes(design, options, process, cost) {
  const base = moldBaseOf(design)
  const cavity = design && design.cavity && typeof design.cavity === 'object' ? design.cavity : {}
  const gating = gatingOf(design)
  const cooling = coolingInfo(design)
  const ejection = design && design.ejection && typeof design.ejection === 'object' ? design.ejection : {}
  const pinSummary = ejection.pinSummary && typeof ejection.pinSummary === 'object' ? ejection.pinSummary : {}
  const stack = plateStackOf(design)
  const notes = [
    '模架 ' + toText(base.code, '') + '，外形 ' + formatMm(base.wMm) + '×' + formatMm(base.lMm) + '×' + formatMm(base.heightMm) + ' mm；A/B 板厚 ' + formatMm(stack.cavityPlateMm) + '/' + formatMm(stack.corePlateMm) + ' mm。',
    formatMm(cavity.count, 0) + ' 腔（' + toText(cavity.layout, '1x1') + '）' + toText(GATE_LABELS[toText(gating.type, '')], '侧浇口') + '进胶，流道直径 Φ' + formatMm(gating.runner && gating.runner.diameterMm) + ' mm。',
    '冷却水路 Φ' + formatMm(cooling.diameterMm) + ' mm，共 ' + cooling.circuits.length + ' 回路、总长 ' + formatMm(cooling.totalLengthMm) + ' mm，距型面约 ' + formatMm(cooling.distanceMm) + ' mm。',
    '顶针 Φ' + formatMm(pinSummary.diaMm) + '×' + formatMm(pinSummary.lengthMm) + ' mm 共 ' + formatMm(pinSummary.count, 0) + ' 支，复位弹簧 4 支，KO 孔 ' + formatMm(ejection.koHole && ejection.koHole.count, 0) + ' 个。',
    '模具总重约 ' + formatMm(designWeight(design)) + ' kg，吊装按吊环位置受力，禁止单点起吊。',
    '未注尺寸公差按 GB/T 1804-m，未注圆角 R1、未注倒角 C0.5；分型面与镶件拼合面贴合，装配后手动开合模 3 次无卡滞。',
    '水路装配后按批准规程试压。试模 ' + formatMm(options && options.trialShots ? options.trialShots : 200, 0) + ' 模次，样件确认后按修模记录调整。',
    '所有价格为参考估算，正式报价以供应商核价为准；模具编号、日期与版本见图框标题栏。',
  ]
  if (process && Number.isFinite(Number(process.leadTimeDays))) {
    notes.splice(5, 0, '预计制造周期 ' + formatMm(process.leadTimeDays, 0) + ' 个工作日（含试模与修模），详细工序见工艺卡。')
  }
  if (cost && Number.isFinite(Number(cost.totalCny)) && Number(cost.totalCny) > 0) {
    notes.splice(6, 0, '参考报价 ' + moneyText(cost.totalCny, '') + '（' + toText(cost.regionName, toText(cost.region, '')) + '，含税口径见报价单）。')
  }
  return notes
}

function insertParameterRows(design, record, kind) {
  const material = toText(record && record.materialName, '-')
  const heat = record && record.heatTreatment
    ? toText(record.heatTreatment.type, '淬火+回火') + ' ' + toText(record.heatTreatment.hardnessHRC, '')
    : '预硬状态，不另热处理'
  const size = record && record.size ? record.size : {}
  const product = design && design.product ? design.product : {}
  return [
    ['零件名称', toText(record && record.name, kind === 'cavity' ? '型腔镶件' : '型芯镶件')],
    ['材料 / 硬度', toText(record && record.materialId, '-') + ' / ' + toText(record && record.hardnessHRC, '-')],
    ['热处理', heat],
    ['外形尺寸', formatMm(size.xMm) + ' × ' + formatMm(size.yMm) + ' × ' + formatMm(size.zMm) + ' mm'],
    ['型腔数量', formatMm(record && record.cavities, 0) + ' 腔'],
    ['毛坯重量', formatMm(record && record.blankWeightKg, 2) + ' kg'],
    ['参考价', moneyText(record && record.priceCny, '')],
    ['适用产品', toText(product.name, '产品') + ' / ' + toText(product.materialId, '-')],
  ]
}

function insertNotes(design, kind, options) {
  const insert = kind === 'cavity' ? insertSizes(design).cavityRecord : insertSizes(design).coreRecord
  const product = productSize(design)
  const cooling = coolingInfo(design)
  const notes = [
    '镶件材料 ' + toText(insert && insert.materialId, '-') + '（' + toText(insert && insert.materialName, '-') + '），硬度 ' + toText(insert && insert.hardnessHRC, '-') + '。',
    '镶件外形按产品尺寸每边放大 ' + formatMm((Math.max(0, finite(insert && insert.size && insert.size.xMm, product.widthMm) - product.widthMm)) / 2) + ' mm 以上，满足水路与螺钉沉孔布置。',
    '冷却水道距型面约 ' + formatMm(cooling.distanceMm) + ' mm（约 1.5–2 倍水路直径），水道间距约 ' + formatMm(cooling.pitchMm) + ' mm（约 2.5–3 倍直径），水嘴按 1/4 或 3/8 英寸配置。',
    '所有锐边倒钝，型面抛光按产品外观要求执行；热处理后精加工，防止变形。',
    '与模架配合面贴合，镶件装入后分型面等高，允许误差 ≤ 0.02 mm。',
    '未注尺寸公差按 GB/T 1804-m；型腔深度与产品壁厚相关，试模后按样件修正。',
  ]
  if (kind === 'core') notes.push('顶针孔与顶针按 H7/g6 配合，顶针端面与型芯面平齐，允许凸出 0.05 mm。')
  if (options && options.texture && options.texture !== 'none') notes.push('型面纹理 ' + String(options.texture) + ' 蚀纹前确认拔模角与抛光等级，蚀纹深度按纹理标准执行。')
  return notes
}

function ejectorNotes(design) {
  const ejection = design && design.ejection && typeof design.ejection === 'object' ? design.ejection : {}
  const pinSummary = ejection.pinSummary && typeof ejection.pinSummary === 'object' ? ejection.pinSummary : {}
  const springs = Array.isArray(ejection.springs) ? ejection.springs : []
  const notes = [
    '顶针规格 Φ' + formatMm(pinSummary.diaMm) + '×' + formatMm(pinSummary.lengthMm) + ' mm 共 ' + formatMm(pinSummary.count, 0) + ' 支，顶针板与顶针固定板配作。',
    '顶针端面与型芯面平齐，装配后手动顶出 3 次检查是否卡滞，顶出行程由注塑机顶棍调整。',
    '复位弹簧 ' + (springs.length > 0 ? springs.map((item) => toText(item.spec, '') + '×' + formatMm(item.count, 0)).join('；') : '4 支') + '，弹簧预压量约为自由长度的 15%。',
    'KO 孔 ' + formatMm(ejection.koHole && ejection.koHole.count, 0) + ' 个，中心距与注塑机顶棍匹配，试模前核对机台顶出参数。',
    '顶针布置未避让产品孔位与滑块，量产前需核对顶白、顶凸风险。',
    '顶针板导柱与导套配作，保证顶针板平行度 ≤ 0.02 mm。',
  ]
  const sliders = design && Array.isArray(design.sliders) ? design.sliders : []
  if (sliders.length > 0) notes.push('滑块/斜顶 ' + sliders.length + ' 处，抽芯行程与限位块按装配图，试模时检查抽芯与复位顺序。')
  return notes
}

function coolingNotes(design) {
  const cooling = coolingInfo(design)
  const notes = [
    '冷却水路共 ' + cooling.circuits.length + ' 回路，口径 Φ' + formatMm(cooling.diameterMm) + ' mm，总长约 ' + formatMm(cooling.totalLengthMm) + ' mm。',
    '水路距型面 ' + formatMm(cooling.distanceMm) + ' mm，水道间距 ' + formatMm(cooling.pitchMm) + ' mm；实际以模流分析结果为准。',
    '进出水嘴与接口螺纹按供应商图样核实。' + toText(cooling.pressureTest, '按批准规程逐回路试压') + '。',
    '型芯深腔采用隔水片/喷管结构时，需保证流量与排气，避免局部过热。',
    '水路标识与回路号一一对应，模具交付时附水路图与试压记录。',
  ]
  return notes
}

function drawingMetaBase(design, options, prefix) {
  return {
    company: 'iuniva 注塑模具工程',
    designer: 'iuniva 方案',
    checker: '待审',
    process: '待编',
    standardizer: 'iuniva',
    approver: '待批',
    date: '',
    stage: 'A/0',
    revision: 'A',
    material: designMaterialLabel(design),
    weight: formatMm(designWeight(design)) + ' kg',
    sheetTotal: 5,
    prefix,
  }
}

function buildSheetOne(design, options, process, cost, metaBase) {
  const sheet = createSheet({ id: '01-模具总装图', title: '模具总装图', sheetSize: 'A1', widthMm: 841, heightMm: 594 })
  const notes = assemblyNotes(design, options, process, cost)
  prepareSheet(sheet, notes, '技术要求 / NOTES', 2.5)
  drawFrame(sheet)
  const content = sheet.contentBox
  const gap = 10
  const bomRows = bomRowsOf(design)
  const bomTotal = bomRows.reduce((total, row) => total + finite(String(row[8]).replace(/[^0-9.-]/g, ''), 0), 0)
  if (bomRows.length > 0) {
    bomRows.push(['', '', '合计', '', '', '', '', '', formatMm(round2(bomTotal), 2), ''])
  }
  const bomColumns = [
    { title: '序号', width: 12, align: 'middle' },
    { title: '类别', width: 20, align: 'middle' },
    { title: '名称', width: 34 },
    { title: '规格', width: 96 },
    { title: '材料', width: 40 },
    { title: '数量', width: 14, align: 'middle' },
    { title: '单位', width: 12, align: 'middle' },
    { title: '单价', width: 22, align: 'end' },
    { title: '金额', width: 24, align: 'end' },
    { title: '备注', width: 60 },
  ]
  const bomOptions = {
    x: content.x,
    heading: '明细表 / BOM（外购标准件前 15 行）',
    columns: bomColumns,
    rows: bomRows,
    rowHeight: 6,
    headerHeight: 8,
    fontSize: 1.9,
    layer: 'BOM',
  }
  const bomHeight = tableHeight(bomOptions)
  const bomY = content.y + content.h - bomHeight
  const sectionBox = {
    x: content.x,
    y: content.y + 4,
    w: Math.max(200, content.w - 258),
    h: Math.max(120, bomY - gap - content.y - 4),
  }
  const section = drawSectionView(sheet, design, sectionBox)
  const rightWidth = Math.min(248, content.w - sectionBox.w - gap)
  const rightX = content.x + content.w - rightWidth
  const designOptions = {
    x: rightX,
    heading: '设计参数 / DESIGN DATA',
    columns: [{ title: '项目', width: 45 }, { title: '参数', width: Math.max(40, rightWidth - 45) }],
    rows: designParameterRows(design, options, process, cost),
    rowHeight: 7,
    headerHeight: 9,
    fontSize: 2.3,
    layer: 'BOM',
  }
  const designHeight = tableHeight(designOptions)
  const topBox = {
    x: rightX,
    y: content.y + 4,
    w: rightWidth,
    h: Math.max(100, content.h - designHeight - gap - 18),
  }
  const topScale = drawAssemblyTopView(sheet, design, topBox)
  const designY = content.y + content.h - designHeight
  drawTableBlock(sheet, { ...designOptions, y: designY }, content.h)
  drawTableBlock(sheet, { ...bomOptions, y: bomY }, Math.max(30, content.h - 160))
  drawNotesFromTemplate(sheet, notes, '技术要求 / NOTES', 2.5)
  const meta = {
    ...metaBase,
    title: '模具总装图',
    drawingNo: metaBase.prefix + '-01',
    scale: scaleLabelOf(section.scale),
    sheetIndex: 1,
  }
  sheet.drawingNo = meta.drawingNo
  sheet.scaleLabel = meta.scale
  drawTitleBlock(sheet, meta)
  void topScale
  return sheet
}

function buildSheetTwo(design, options, metaBase) {
  const sheet = createSheet({ id: '02-型腔镶件图', title: '型腔镶件图', sheetSize: 'A2', widthMm: 594, heightMm: 420 })
  const notes = insertNotes(design, 'cavity', options)
  prepareSheet(sheet, notes, '技术要求 / NOTES', 2.2)
  drawFrame(sheet)
  const content = sheet.contentBox
  const gap = 10
  const rightWidth = Math.min(210, Math.max(120, content.w * 0.4))
  const mainWidth = Math.max(140, content.w - rightWidth - gap)
  const mainBox = { x: content.x, y: content.y + 4, w: mainWidth, h: Math.max(120, content.h - 24) }
  const sideBox = { x: content.x + content.w - rightWidth, y: content.y + 8, w: 70, h: Math.min(150, Math.max(60, content.h * 0.45)) }
  const detail = drawInsertDetailSheet(sheet, design, 'cavity', { main: mainBox, side: sideBox })
  const tableOptions = {
    x: content.x + content.w - rightWidth,
    heading: '参数表 / INSERT DATA',
    columns: [{ title: '项目', width: 40 }, { title: '参数', width: Math.max(40, rightWidth - 40) }],
    rows: insertParameterRows(design, detail.record, 'cavity'),
    rowHeight: 6.6,
    headerHeight: 8,
    fontSize: 2.1,
    layer: 'BOM',
  }
  const tableH = tableHeight(tableOptions)
  const tableY = Math.max(sideBox.y + sideBox.h + gap, content.y + content.h - tableH)
  drawTableBlock(sheet, { ...tableOptions, y: tableY }, Math.max(30, content.y + content.h - tableY))
  drawNotesFromTemplate(sheet, notes, '技术要求 / NOTES', 2.2)
  const meta = {
    ...metaBase,
    title: '型腔镶件图',
    drawingNo: metaBase.prefix + '-02',
    scale: scaleLabelOf(detail.scale),
    sheetIndex: 2,
  }
  sheet.drawingNo = meta.drawingNo
  sheet.scaleLabel = meta.scale
  drawTitleBlock(sheet, meta)
  return sheet
}

function buildSheetThree(design, options, metaBase) {
  const sheet = createSheet({ id: '03-型芯镶件图', title: '型芯镶件图', sheetSize: 'A2', widthMm: 594, heightMm: 420 })
  const notes = insertNotes(design, 'core', options)
  prepareSheet(sheet, notes, '技术要求 / NOTES', 2.2)
  drawFrame(sheet)
  const content = sheet.contentBox
  const gap = 10
  const rightWidth = Math.min(210, Math.max(120, content.w * 0.4))
  const mainWidth = Math.max(140, content.w - rightWidth - gap)
  const mainBox = { x: content.x, y: content.y + 4, w: mainWidth, h: Math.max(120, content.h - 24) }
  const sideBox = { x: content.x + content.w - rightWidth, y: content.y + 8, w: 70, h: Math.min(150, Math.max(60, content.h * 0.45)) }
  const detail = drawInsertDetailSheet(sheet, design, 'core', { main: mainBox, side: sideBox })
  const tableOptions = {
    x: content.x + content.w - rightWidth,
    heading: '参数表 / INSERT DATA',
    columns: [{ title: '项目', width: 40 }, { title: '参数', width: Math.max(40, rightWidth - 40) }],
    rows: insertParameterRows(design, detail.record, 'core'),
    rowHeight: 6.6,
    headerHeight: 8,
    fontSize: 2.1,
    layer: 'BOM',
  }
  const tableH = tableHeight(tableOptions)
  const tableY = Math.max(sideBox.y + sideBox.h + gap, content.y + content.h - tableH)
  drawTableBlock(sheet, { ...tableOptions, y: tableY }, Math.max(30, content.y + content.h - tableY))
  drawNotesFromTemplate(sheet, notes, '技术要求 / NOTES', 2.2)
  const meta = {
    ...metaBase,
    title: '型芯镶件图',
    drawingNo: metaBase.prefix + '-03',
    scale: scaleLabelOf(detail.scale),
    sheetIndex: 3,
  }
  sheet.drawingNo = meta.drawingNo
  sheet.scaleLabel = meta.scale
  drawTitleBlock(sheet, meta)
  return sheet
}

function buildSheetFour(design, options, metaBase) {
  const sheet = createSheet({ id: '04-顶针布置图', title: '顶针布置图', sheetSize: 'A3', widthMm: 420, heightMm: 297 })
  const notes = ejectorNotes(design)
  prepareSheet(sheet, notes, '技术要求 / NOTES', 2.2)
  drawFrame(sheet)
  const content = sheet.contentBox
  const gap = 10
  const viewWidth = Math.max(150, Math.min(content.w * 0.48, content.w - 164))
  const viewBox = { x: content.x, y: content.y + 8, w: viewWidth, h: Math.max(100, content.h - 28) }
  const view = drawEjectorLayoutView(sheet, design, viewBox)
  const ejection = design && design.ejection && typeof design.ejection === 'object' ? design.ejection : {}
  const pinSummary = ejection.pinSummary && typeof ejection.pinSummary === 'object' ? ejection.pinSummary : {}
  const springs = Array.isArray(ejection.springs) ? ejection.springs : []
  const pinRows = [
    ['顶针', 'Φ' + formatMm(pinSummary.diaMm) + '×' + formatMm(pinSummary.lengthMm), formatMm(pinSummary.count, 0), 'SKD61', formatMm(round2(ejection.pins && ejection.pins[0] ? ejection.pins[0].unitPriceCny : 0), 2)],
    ['回针', 'Φ' + formatMm(Math.max(12, finite(moldBaseOf(design).guide && moldBaseOf(design).guide.pinDiaMm, 20) - 6)) + '×' + formatMm(pinSummary.lengthMm), '4', '45#', '—'],
    ['复位弹簧', springs.length > 0 ? toText(springs[0].spec, '—') : '—', '4', '60Si2Mn', springs.length > 0 ? formatMm(round2(springs[0].unitPriceCny), 2) : '—'],
    ['KO 孔', 'Φ' + formatMm(ejection.koHole && ejection.koHole.diaMm, 0), formatMm(ejection.koHole && ejection.koHole.count, 0), '—', '—'],
  ]
  const tableOptions = {
    x: content.x + viewWidth + gap,
    y: content.y,
    heading: '顶出明细 / EJECTOR DATA',
    columns: [
      { title: '零件', width: 24 },
      { title: '规格', width: 60 },
      { title: '数量', width: 18, align: 'middle' },
      { title: '材料', width: 30 },
      { title: '单价', width: 26, align: 'end' },
    ],
    rows: pinRows,
    rowHeight: 7,
    headerHeight: 9,
    fontSize: 2.1,
    layer: 'BOM',
  }
  drawTableBlock(sheet, tableOptions, content.h)
  drawNotesFromTemplate(sheet, notes, '技术要求 / NOTES', 2.2)
  const meta = {
    ...metaBase,
    title: '顶针布置图',
    drawingNo: metaBase.prefix + '-04',
    scale: scaleLabelOf(view.scale),
    sheetIndex: 4,
  }
  sheet.drawingNo = meta.drawingNo
  sheet.scaleLabel = meta.scale
  drawTitleBlock(sheet, meta)
  return sheet
}

function buildSheetFive(design, options, metaBase) {
  const sheet = createSheet({ id: '05-冷却水路图', title: '冷却水路图', sheetSize: 'A3', widthMm: 420, heightMm: 297 })
  const notes = coolingNotes(design)
  prepareSheet(sheet, notes, '技术要求 / NOTES', 2.1)
  drawFrame(sheet)
  const content = sheet.contentBox
  const gap = 10
  const viewWidth = Math.max(150, Math.min(content.w * 0.48, content.w - 164))
  const viewBox = { x: content.x, y: content.y + 8, w: viewWidth, h: Math.max(100, content.h - 28) }
  const view = drawCoolingLayoutView(sheet, design, viewBox)
  const cooling = coolingInfo(design)
  const circuitRows = cooling.circuits.map((circuit, index) => [
    toText(circuit.id, 'C' + (index + 1)),
    circuit.side === 'cavity' ? '型腔侧' : '型芯侧',
    formatMm(circuit.loops, 0),
    formatMm(circuit.lengthMm),
    toText(circuit.baffle, '—'),
  ])
  const rightX = content.x + viewWidth + gap
  const coolingTable = {
    x: rightX,
    y: content.y,
    heading: '冷却参数 / COOLING DATA',
    columns: [
      { title: '回路', width: 24, align: 'middle' },
      { title: '侧别', width: 30 },
      { title: '圈数', width: 20, align: 'middle' },
      { title: '长度', width: 30, align: 'end' },
      { title: '隔水片', width: 40 },
    ],
    rows: circuitRows,
    rowHeight: 7,
    headerHeight: 9,
    fontSize: 2.1,
    layer: 'BOM',
  }
  const coolingHeight = drawTableBlock(sheet, coolingTable, Math.max(40, content.h * 0.55))
  const summaryRows = [
    ['水路口径', 'Φ' + formatMm(cooling.diameterMm) + ' mm'],
    ['回路总数', formatMm(cooling.circuits.length, 0) + ' 组'],
    ['冷却总长', formatMm(cooling.totalLengthMm) + ' mm'],
    ['距型面 / 间距', formatMm(cooling.distanceMm) + ' / ' + formatMm(cooling.pitchMm) + ' mm'],
    ['试压要求', toText(cooling.pressureTest, '按批准规程逐回路试压')],
  ]
  const summaryY = content.y + coolingHeight + gap
  const summaryOptions = {
    x: rightX,
    y: summaryY,
    columns: [{ title: '项目', width: 32 }, { title: '参数', width: 112 }],
    rows: summaryRows,
    rowHeight: 6.4,
    headerHeight: 8,
    fontSize: 2,
    layer: 'BOM',
  }
  drawTableBlock(sheet, summaryOptions, Math.max(20, content.y + content.h - summaryY))
  drawNotesFromTemplate(sheet, notes, '技术要求 / NOTES', 2.1)
  const meta = {
    ...metaBase,
    title: '冷却水路图',
    drawingNo: metaBase.prefix + '-05',
    scale: scaleLabelOf(view.scale),
    sheetIndex: 5,
  }
  sheet.drawingNo = meta.drawingNo
  sheet.scaleLabel = meta.scale
  drawTitleBlock(sheet, meta)
  return sheet
}


/**
 * 生成 5 张模具图纸。design 缺失或字段不全时按默认参数降级绘制并写 warnings，
 * 不抛异常，保证 .mold 预览与图纸导出始终有内容。
 */
export function buildDrawings(input) {
  const params = input && typeof input === 'object' ? input : {}
  const design = params.design && typeof params.design === 'object' ? params.design : {}
  const options = params.options && typeof params.options === 'object' ? params.options : {}
  const analysis = params.analysis && typeof params.analysis === 'object' ? params.analysis : {}
  const processInfo = params.process && typeof params.process === 'object' ? params.process : null
  const cost = params.cost && typeof params.cost === 'object' ? params.cost : null
  const warnings = []
  if (!design.moldBase || !Array.isArray(design.inserts)) {
    warnings.push('缺少完整模具设计数据，图纸按默认模架参数绘制，尺寸需以设计结果为准')
  }
  if (!analysis.drawing && !analysis.product) {
    warnings.push('缺少产品分析数据，图纸中的产品轮廓按设计尺寸绘制')
  }
  const productName = toText(params.name, toText(analysis.source && analysis.source.name, toText(design.product && design.product.name, '产品')))
  const prefix = 'FB-MOLD-' + asciiSlug(productName)
  const metaBase = drawingMetaBase(design, options, prefix)
  const builders = [
    () => buildSheetOne(design, options, processInfo, cost, metaBase),
    () => buildSheetTwo(design, options, metaBase),
    () => buildSheetThree(design, options, metaBase),
    () => buildSheetFour(design, options, metaBase),
    () => buildSheetFive(design, options, metaBase),
  ]
  const sheets = []
  for (let index = 0; index < builders.length; index += 1) {
    let sheet = null
    try {
      sheet = builders[index]()
    } catch (error) {
      warnings.push('第 ' + (index + 1) + ' 张图纸生成失败：' + (error && error.message ? error.message : String(error)))
      const fallback = createSheet({
        id: ['01-模具总装图', '02-型腔镶件图', '03-型芯镶件图', '04-顶针布置图', '05-冷却水路图'][index],
        title: ['模具总装图', '型腔镶件图', '型芯镶件图', '顶针布置图', '冷却水路图'][index],
        sheetSize: ['A1', 'A2', 'A2', 'A3', 'A3'][index],
        widthMm: [841, 594, 594, 420, 420][index],
        heightMm: [594, 420, 420, 297, 297][index],
        scaleLabel: '1:1',
        drawingNo: prefix + '-0' + (index + 1),
      })
      drawFrame(fallback)
      text(fallback, 'TEXT', fallback.frame.left + 10, fallback.frame.top + 20, '本张图纸生成失败，请检查设计数据', 3)
      sheet = fallback
    }
    LAYOUT.placeSheetLabels(sheet)
    const dxf = dxfBuild(sheet)
    const svg = svgBuild(sheet)
    if (dxf.indexOf('EOF') < 0 || svg.indexOf('<svg') < 0) {
      warnings.push('第 ' + (index + 1) + ' 张图纸序列化结果不完整')
    }
    sheets.push({
      id: sheet.id,
      fileBase: sheet.fileBase,
      title: sheet.title,
      sheetSize: sheet.sheetSize,
      widthMm: sheet.widthMm,
      heightMm: sheet.heightMm,
      scaleLabel: sheet.scaleLabel,
      drawingNo: sheet.drawingNo,
      dxf,
      svg,
      stats: {
        lines: sheet.stats.lines,
        circles: sheet.stats.circles,
        texts: sheet.stats.texts,
        dims: sheet.stats.dims,
      },
    })
  }
  return { sheets, warnings: uniqueStrings(warnings) }
}
