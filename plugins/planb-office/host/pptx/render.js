// 所有文字、表格、图形与图表保留为可编辑对象。
import {
  createPresentation, addSlide, findSlideLayoutByType, savePresentation, setCoreProperties,
  addSlideTextBox, addSlideShape, addSlideTable, addSlideChart, setSlideSize,
  setSlideBackground, setShapeFill, setShapeNoStroke,
  setShapeText, setShapeTextFormat, setShapeTextAnchor, setShapeTextMargins,
  setShapeTextAutoFit, setShapeAlignment, getTableCells,
  setTableCellFill, setTableCellTextFormat, setTableCellAlignment, setTableCellAnchor,
  setTableCellBorders, setTableStyleId, setTableCellMargins, appendSlideNotes, inches, asColor,
} from '@office-kit/pptx'
import {
  SLIDE_W, SLIDE_H, MARGIN, CONTENT_W, TOP, BOTTOM, serial, fitSize, normalizeItems, planSlides, textOf, tablePages, lineCount,
} from './layout.js'
import { chartSpec } from './chart.js'
import { compose, pageColors, pageSize } from './compose.js'
import { drawElement } from './elements.js'

const TABLE_NO_STYLE = '{2D5ABB26-0587-4C30-8999-92F81FD0307C}'
const RIGHT = SLIDE_W - MARGIN
const HEIGHT = BOTTOM - TOP

const THEMES = {
  consulting: {
    id: 'consulting',
    label: '蔚蓝战略',
    dark: '#0B1B33',
    darkAlt: '#12305A',
    darkSoft: '#0E2648',
    canvas: '#FFFFFF',
    surface: '#F4F6F9',
    ink: '#0F172A',
    muted: '#5B6B7F',
    line: '#DCE4EE',
    accent: '#0057B8',
    accentLight: '#8FB4E8',
    accentSoft: '#EAF1FB',
    onDark: '#FFFFFF',
    onDarkMuted: '#AFC6E4',
  },
  midnight: {
    id: 'midnight',
    label: '黑曜石路演',
    dark: '#090B10',
    darkAlt: '#11151F',
    darkSoft: '#0E1420',
    canvas: '#090B10',
    surface: '#11151F',
    ink: '#F3F6FC',
    muted: '#9AA8BD',
    line: '#1E2635',
    accent: '#5E81F4',
    accentLight: '#A7BCF8',
    accentSoft: '#141B2B',
    onDark: '#FFFFFF',
    onDarkMuted: '#A7B4C8',
  },
  academic: {
    id: 'academic',
    label: '清澄学术',
    dark: '#0B2B33',
    darkAlt: '#12424C',
    darkSoft: '#0E3540',
    canvas: '#FFFFFF',
    surface: '#F5F7FA',
    ink: '#111827',
    muted: '#5B6B7F',
    line: '#DDE5EA',
    accent: '#006980',
    accentLight: '#8CC3CE',
    accentSoft: '#E7F2F3',
    onDark: '#FFFFFF',
    onDarkMuted: '#B7D3D9',
  },
  industrial: {
    id: 'industrial', label: '工业评审',
    dark: '#102F36', darkAlt: '#23515B', darkSoft: '#19434B',
    canvas: '#FAFAF6', surface: '#EEF2EF', ink: '#14363C', muted: '#496368', line: '#CFDAD6',
    accent: '#B7430B', accentLight: '#FFA75B', accentSoft: '#FAEADA',
    onDark: '#FFFFFF', onDarkMuted: '#C0DAD8',
  },
}

function color(value) {
  const result = asColor(value)
  if (!result) throw new Error('无效颜色：' + value)
  return result
}

function bounds(x, y, w, h) {
  return { x: inches(x), y: inches(y), w: inches(w), h: inches(h) }
}

function text(ctx, value, x, y, w, h, preferred, style = {}) {
  const content = textOf(value)
  if (!content) return
  const shape = addSlideTextBox(ctx.slide, { ...bounds(x, y, w, h), text: '', name: style.name })
  setShapeText(shape, content)
  setShapeTextFormat(shape, {
    font: 'Arial', fontEastAsian: ctx.font, size: fitSize(content, w, h, preferred),
    bold: Boolean(style.bold), color: color(style.color || ctx.theme.ink),
  })
  setShapeAlignment(shape, style.align || 'left')
  setShapeTextAnchor(shape, style.anchor || 'center')
  setShapeTextMargins(shape, { left: 0, right: 0, top: 0, bottom: 0 })
  setShapeTextAutoFit(shape, 'normal')
  setShapeNoStroke(shape)
}

function rect(ctx, x, y, w, h, fill, preset = 'rect') {
  const shape = addSlideShape(ctx.slide, { preset, ...bounds(x, y, w, h) })
  setShapeFill(shape, color(fill))
  setShapeNoStroke(shape)
}

function drawChrome(ctx, item) {
  const { theme: t, spec, index, count } = ctx
  const kicker = item.kicker || (item.type === 'agenda' ? '目录' : '')
  const title = item.title || (item.type === 'agenda' ? '内容概览' : '')
  text(ctx, kicker, MARGIN, 0.28, CONTENT_W - 2, 0.3, 12, { color: t.accent, bold: true, name: 'pb-kicker' })
  text(ctx, item.part, RIGHT - 1.8, 0.28, 1.8, 0.3, 12, { color: t.accent, align: 'right', name: 'pb-part' })
  const hasLabel = kicker || item.part
  text(ctx, title, MARGIN, hasLabel ? 0.6 : 0.32, CONTENT_W, hasLabel ? 0.88 : 1.14, 31, { bold: true, name: 'pb-title' })
  if (!spec.pageNumbers) return
  rect(ctx, MARGIN, 6.94, CONTENT_W, 0.012, t.line)
  rect(ctx, MARGIN, 6.94, CONTENT_W * (index + 1) / count, 0.018, t.accent)
  text(ctx, spec.title, MARGIN, 7.02, CONTENT_W - 2, 0.28, 10, { color: t.muted, name: 'pb-footer' })
  text(ctx, serial(index + 1) + '  /  ' + serial(count), RIGHT - 1.9, 7.02, 1.9, 0.28, 10,
    { align: 'right', color: t.muted, name: 'pb-page' })
}

function picture(ctx, item, x, y, w, h) {
  drawElement(ctx, { ...item, type: 'image', name: 'pb-image', alt: item.alt || item.caption || item.title || '插图' }, { x, y, w, h })
}

function drawDivider(ctx, item) {
  const { theme: t, spec, size } = ctx
  const cover = item.type === 'cover'
  const closing = item.type === 'closing'
  const title = item.title || (cover ? spec.title || '未命名演示文稿' : closing ? '谢谢' : '')
  const subtitle = item.subtitle || (cover ? spec.subtitle : '')
  const portrait = size.h > size.w
  const inset = Math.min(0.85, size.w * 0.075)
  const width = size.w * (item.image && !portrait ? 0.55 : 1) - 2 * inset
  const height = size.h * (item.image && portrait ? 0.55 : 1)
  const align = closing && !item.image ? 'center' : 'left'
  const heading = [item.number, item.kicker || item.eyebrow].filter(Boolean).join('    ')
  if (item.image) {
    if (portrait) picture(ctx, item, 0, height, size.w, size.h - height)
    else picture(ctx, item, size.w * 0.55, 0, size.w * 0.45, size.h)
  }
  text(ctx, heading, inset, height * 0.09, width, height * 0.09, 17, { bold: true, color: t.accent, align })
  text(ctx, title, inset, height * 0.21, width, height * 0.33, title.length <= 9 ? 70 : 54, {
    bold: true, name: 'pb-title', align, anchor: subtitle ? 'bottom' : 'center',
  })
  text(ctx, subtitle, inset, height * 0.59, width, height * 0.18, 22, { color: t.muted, align, anchor: 'top' })
  const meta = normalizeItems(item.meta).map((entry) => [entry.title, entry.note].filter(Boolean).join(' · '))
  const byline = meta.length ? meta : [spec.author, spec.date].filter(Boolean)
  text(ctx, cover ? byline.join('    /    ') : item.contact, inset, height * 0.8, width, height * 0.14, 14, { color: t.accent, align })
}

function drawList(ctx, item, x = MARGIN, width = CONTENT_W, y = TOP, height = HEIGHT) {
  const { theme: t } = ctx
  const agenda = item.type === 'agenda'
  const narrow = item.type === 'image'
  const takeaway = item.type === 'bullets' ? item.takeaway : ''
  if (takeaway) {
    height -= 1.04
    rect(ctx, x, BOTTOM - 0.88, width, 0.88, t.accentSoft)
    rect(ctx, x, BOTTOM - 0.88, 0.055, 0.88, t.accent)
    text(ctx, takeaway, x + 0.26, BOTTOM - 0.84, width - 0.48, 0.8, 17, { bold: true })
  }
  const cols = agenda && item.entries.length >= 4 ? 2 : 1
  const rows = Math.ceil(item.entries.length / cols) || 1
  const colW = (width - (cols - 1) * 0.54) / cols
  const rowH = Math.min(1.68, height / rows)
  const inset = narrow ? 0.42 : 0.78
  const start = y + (height - rowH * rows) / 2
  item.entries.forEach((entry, i) => {
    const left = x + (i % cols) * (colW + 0.54)
    const top = start + Math.floor(i / cols) * rowH
    if (i >= cols) rect(ctx, left, top, colW, 0.01, t.line)
    const titleH = entry.note ? rowH * 0.46 : rowH - 0.09
    const titleY = top + (entry.note ? 0.04 : 0.045)
    text(ctx, serial(i + item.offset + 1), left, titleY, inset - 0.09, titleH,
      narrow ? 12 : 18, { color: t.accent, bold: true })
    text(ctx, entry.title, left + inset, titleY, colW - inset, titleH, narrow ? 16 : 21, { bold: Boolean(entry.note || agenda) })
    if (entry.note) text(ctx, entry.note, left + inset, titleY + titleH, colW - inset, rowH - titleH - 0.08, narrow ? 13 : 15,
      { color: t.muted, anchor: 'top' })
  })
}

function drawCards(ctx, item) {
  const t = ctx.theme
  const count = item.entries.length
  const cols = count === 4 ? 2 : count
  const gap = 0.25
  const width = (CONTENT_W + gap) / cols - gap
  const height = count === 4 ? (HEIGHT - gap) / 2 : 3.64
  item.entries.forEach((card, i) => {
    const x = MARGIN + i % cols * (width + gap)
    const y = TOP + (count === 4 ? Math.floor(i / cols) * (height + gap) : 0.46)
    rect(ctx, x, y, width, height, t.surface)
    rect(ctx, x, y, width, 0.045, t.accent)
    text(ctx, serial(item.offset + i + 1), x + 0.24, y + 0.18, width - 0.48, 0.41, 16, { bold: true, color: t.accent })
    text(ctx, card.title, x + 0.24, y + 0.62, width - 0.48, count === 4 ? 0.58 : 0.94, 23, { bold: true })
    const body = count === 4 ? 1.25 : 1.68
    text(ctx, card.note, x + 0.24, y + body, width - 0.48, height - body - 0.13, 16, { color: t.muted, anchor: 'top' })
  })
}

function drawKpi(ctx, item) {
  const [main, ...others] = item.entries
  if (!main) return
  const t = ctx.theme
  const width = !others.length ? CONTENT_W : others.length === 1 ? (CONTENT_W - 0.28) / 2 : 5.26
  const align = 'center'
  function featured(stat, x, primary) {
    rect(ctx, x, TOP, width, HEIGHT, primary ? t.darkAlt : t.surface)
    const left = x + 0.24
    const span = width - 0.48
    text(ctx, stat.value || stat.title, left, TOP + 0.74, span, 1.65, 68, { bold: true, align, color: primary ? t.onDark : t.accent })
    if (stat.value) text(ctx, stat.title, left, TOP + 2.46, span, 0.68, 22, { bold: true, align, color: primary ? t.accentLight : t.ink })
    text(ctx, stat.note, left, TOP + 3.24, span, 1.06, 15, { align, color: primary ? t.onDarkMuted : t.muted })
  }
  featured(main, MARGIN, true)
  if (!others.length) return
  if (others.length === 1) return featured(others[0], RIGHT - width, false)
  const h = HEIGHT / others.length
  const x = MARGIN + width + 0.53
  others.forEach((stat, i) => {
    const y = TOP + i * h
    if (i) rect(ctx, x, y, RIGHT - x, 0.01, t.line)
    text(ctx, stat.value || stat.title, x, y + 0.1, 2.64, h - 0.2, 34, { bold: true, color: t.accent })
    const mid = y + h / 2
    if (stat.value) text(ctx, stat.title, x + 2.82, mid - (stat.note ? 0.6 : 0.3), RIGHT - x - 2.82, 0.6, 18, { bold: true })
    text(ctx, stat.note, x + 2.82, mid, RIGHT - x - 2.82, 0.66, 14, { color: t.muted })
  })
}

function drawProcess(ctx, item) {
  const t = ctx.theme
  const gap = 0.28
  const width = (CONTENT_W + gap) / item.entries.length - gap
  const y = item.entries.some((step) => step.note) ? 2.3 : 3.02
  item.entries.forEach((step, i) => {
    const x = MARGIN + (width + gap) * i
    const nodeX = x + (width - 0.74) / 2
    if (i < item.entries.length - 1) rect(ctx, nodeX + 0.89, y + 0.26, width + gap - 1.04, 0.22, t.accent, 'rightArrow')
    rect(ctx, nodeX, y, 0.74, 0.74, t.accent, 'ellipse')
    text(ctx, serial(item.offset + i + 1), nodeX, y, 0.74, 0.74, 18, { align: 'center', bold: true, color: t.onDark })
    text(ctx, step.title, x, y + 1.06, width, 0.87, 20, { bold: true, align: 'center' })
    text(ctx, step.note, x, y + 2, width, 1.87, 15, { color: t.muted, anchor: 'top', align: 'center' })
  })
}

function drawTable(ctx, item, x = MARGIN, y = TOP, w = CONTENT_W) {
  const t = ctx.theme
  const { rows, size, heights, widths, hasHeader } = item.table
  const height = heights.reduce((sum, h) => sum + h, 0)
  const table = addSlideTable(ctx.slide, {
    ...bounds(x, y, w, height), rows,
    colWidths: widths.map((w) => inches(w)), rowHeights: heights.map((h) => inches(h)),
    firstRow: false, bandRow: false,
  })
  setTableStyleId(table, TABLE_NO_STYLE)
  getTableCells(table).forEach((cells, i) => {
    const header = hasHeader && i === 0
    cells.forEach((cell, col) => {
      setTableCellFill(cell, color(header ? t.darkAlt : i % 2 ? t.canvas : t.surface))
      setTableCellTextFormat(cell, {
        font: 'Arial', fontEastAsian: ctx.font, size, bold: header, color: color(header ? t.onDark : t.ink),
      })
      setTableCellMargins(cell, { left: inches(0.09), right: inches(0.09), top: inches(0.04), bottom: inches(0.04) })
      setTableCellAlignment(cell, col ? 'center' : 'left')
      setTableCellAnchor(cell, 'center')
      setTableCellBorders(cell, { bottom: { color: color(t.line), widthEmu: 6350 } })
    })
  })
  text(ctx, item.note, x, y + height + 0.1, w, 0.38, 12, { color: t.muted })
}

function drawVisual(ctx, item) {
  const t = ctx.theme
  const chart = item.type === 'chart'
  const aside = !chart && item.entries.length
  const w = aside ? 7.08 : CONTENT_W
  const caption = item.caption || item.note
  const h = HEIGHT - (caption ? 0.48 : 0) - (item.takeaway ? 0.9 : 0)
  if (chart) {
    addSlideChart(ctx.slide, { ...bounds(MARGIN, TOP, w, h), spec: chartSpec(item.chart, t, ctx.font), name: 'pb-chart' })
  } else {
    picture(ctx, item, MARGIN, TOP, w, h)
    if (aside) drawList(ctx, item, MARGIN + w + 0.48, CONTENT_W - w - 0.48, TOP, h)
  }
  text(ctx, caption, MARGIN, TOP + h + 0.04, CONTENT_W, 0.4, 12, { color: t.muted })
  if (item.takeaway) {
    rect(ctx, MARGIN, BOTTOM - 0.77, CONTENT_W, 0.77, t.accentSoft)
    text(ctx, item.takeaway, MARGIN + 0.2, BOTTOM - 0.77, CONTENT_W - 0.4, 0.77, 16, { bold: true })
  }
}

function drawBlock(ctx, block, box) {
  const { x, y, w, h } = box
  const t = ctx.theme
  if (block.type === 'chart') {
    const chart = chartSpec(block.chart, t, ctx.font)
    addSlideChart(ctx.slide, { ...bounds(x, y, w, h), spec: chart, name: block.name || 'pb-chart' })
  } else if (block.type === 'table') {
    if (!block.table) {
      const pages = tablePages({ ...block, note: '' }, w, h)
      if (pages.length !== 1) throw new Error('表格放不下，请扩大区域或使用自动分页')
      block = pages[0]
    }
    drawTable(ctx, block, x, y, w)
  } else drawElement(ctx, block, box)
}

function drawCanvas(ctx, item) {
  if (!Array.isArray(item.elements) || !item.elements.length) throw new Error('自由画布需要至少一个元素')
  const textBoxes = []
  item.elements.forEach((el, i) => {
    try {
      const { x, y, w, h } = el
      if (![x, y, w, h].every((v) => Number.isFinite(v) && v >= 0) ||
          x + w > 100.00001 || y + h > 100.00001 || (el.type !== 'line' && (!w || !h))) {
        throw new Error('元素超出页面或缺少位置尺寸，请按页面宽高的百分比调整')
      }
      if (el.type === 'text') {
        const other = textBoxes.find((b) => Math.min(b.x + b.w, x + w) - Math.max(b.x, x) > 0.5 &&
          Math.min(b.y + b.h, y + h) - Math.max(b.y, y) > 0.5)
        if (other) ctx.warnings.push('第 ' + (ctx.index + 1) + ' 页第 ' + other.ordinal + ' 和第 ' + (i + 1) + ' 个文本框有交叠，请核对文字位置')
        textBoxes.push({ x, y, w, h, ordinal: i + 1 })
      }
      drawBlock(ctx, el, { x: x * ctx.size.w / 100, y: y * ctx.size.h / 100, w: w * ctx.size.w / 100, h: h * ctx.size.h / 100 })
    } catch (error) {
      throw new Error('第 ' + (i + 1) + ' 个元素，' + error.message)
    }
  })
}

function drawComposition(ctx, item) {
  const { area, boxes, heading, top, subtitle, caption, foot } = item.composition
  const t = ctx.theme
  const { x: left, w: width } = area
  text(ctx, item.kicker, left, 0.29, width, 0.39, 13, { bold: true, color: t.accent, name: 'pb-kicker' })
  text(ctx, item.title, left, top, width, heading, 32, { bold: true, name: 'pb-title' })
  text(ctx, item.subtitle, left, top + heading, width, subtitle, 17, { color: t.muted })
  for (const box of boxes) {
    const { block, x, y, w, h } = box
    if (block.type === 'metric') {
      const label = block.label ?? block.title
      const note = block.text ?? block.note
      const labelH = label ? lineCount(String(label), w, 18) * 0.365 : 0
      const noteH = note ? lineCount(String(note), w, 15) * 0.305 : 0
      const valueH = Math.min(2.2, h - labelH - noteH - 0.18)
      const start = y + (h - valueH - labelH - noteH - 0.18) / 2
      text(ctx, block.value, x, start, w, valueH, 78, { bold: true, color: block.color || t.accent })
      text(ctx, label, x, start + valueH + 0.09, w, labelH, 18, { bold: true })
      text(ctx, note, x, start + valueH + labelH + 0.18, w, noteH, 15, { color: t.muted })
    } else if (block.type === 'text') {
      const titleH = block.title ? lineCount(String(block.title), w, 22) * 0.45 : 0
      const bodySize = block.size || (boxes.length === 1 ? 34 : 18)
      const bodyH = block.text ? Math.min(h - titleH - (titleH ? 0.14 : 0), lineCount(block.text, w, bodySize) * bodySize * 1.46 / 72) : 0
      const start = y + Math.max(0, (h - titleH - bodyH - 0.14) / 2)
      text(ctx, block.title, x, start, w, titleH, 22, { bold: true, color: block.color || t.accent })
      text(ctx, block.text, x, start + titleH + (titleH ? 0.14 : 0), w, bodyH, bodySize, { bold: block.bold, color: block.color, align: block.align })
    } else drawBlock(ctx, block, box)
  }
  const captionH = caption ? lineCount(String(caption), width, 12) * 12 * 1.46 / 72 : 0
  const base = area.y + area.h + 0.13
  text(ctx, caption, left, base, width, captionH, 12, { color: t.muted })
  if (item.takeaway) {
    rect(ctx, left, base + captionH + 0.08, width, 0.015, t.line)
    text(ctx, item.takeaway, left, base + captionH + 0.18, width, foot - captionH - 0.18, 17, { bold: true })
  }
  const page = ctx.spec.pageNumbers ? (ctx.index + 1) + ' / ' + ctx.count : item.part
  text(ctx, page, left, ctx.size.h - 0.47, width, 0.27, 11, { color: t.muted, align: 'right', name: 'pb-page' })
}

const drawers = {
  agenda: drawList, bullets: drawList, cards: drawCards, kpi: drawKpi, process: drawProcess,
  table: drawTable, image: drawVisual, chart: drawVisual,
}

export async function renderDeck(spec, options = {}) {
  const requested = options.theme || spec.theme || 'consulting'
  if (!Object.hasOwn(THEMES, requested)) throw new Error('未知 PPT 主题：' + requested)
  const base = THEMES[requested]
  const size = pageSize(spec.ratio)
  const warnings = []
  const author = textOf(spec.author || options.author || 'iuniva')
  const wide = Math.abs(size.w - SLIDE_W) < 0.0001
  const slides = planSlides(spec, (item) => compose(item, size), !wide)
  const presentation = createPresentation({ size: '16:9' })
  if (!wide) setSlideSize(presentation, { width: inches(size.w), height: inches(size.h) })
  const stamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
  setCoreProperties(presentation, {
    title: textOf(spec.title || '演示文稿'), subject: spec.subtitle ? textOf(spec.subtitle) : null,
    creator: author, lastModifiedBy: author, created: stamp, modified: stamp,
  })
  const layout = findSlideLayoutByType(presentation, 'blank')
  slides.forEach((item, index) => {
    const slide = addSlide(presentation, { layout })
    const theme = pageColors(base, item, spec)
    const ctx = {
      slide, theme, index, count: slides.length, spec, author, size, warnings,
      readImage: options.readImage, font: item.font || spec.font || options.font || 'Microsoft YaHei',
    }
    try {
      setSlideBackground(slide, color(theme.canvas))
      if (item.type === 'canvas') drawCanvas(ctx, item)
      else if (item.type === 'auto') drawComposition(ctx, item)
      else if (['cover', 'section', 'closing'].includes(item.type)) drawDivider(ctx, item)
      else {
        if (!Object.hasOwn(drawers, item.type)) throw new Error('未知版式：' + item.type)
        drawChrome(ctx, item)
        drawers[item.type](ctx, item)
      }
      if (item.notes) appendSlideNotes(slide, textOf(item.notes))
    } catch (error) {
      throw new Error('幻灯片第 ' + (index + 1) + ' 页：' + error.message)
    }
  })
  options.onPlan?.({ slides: slides.length, notes: slides.filter((page) => page.notes).length, warnings })
  return savePresentation(presentation)
}

export { THEMES, SLIDE_W, SLIDE_H }
