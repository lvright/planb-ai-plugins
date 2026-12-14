/**
 * PPT 版式与主题层：在 @office-kit/pptx 之上生成有设计感的 16:9 演示文稿。
 *
 * 引擎只提供 DrawingML 原子能力（形状、文本、表格、备注），这里负责网格、
 * 主题令牌、页眉页脚与几套固定版式。刻意不做自由排版：模型给结构化内容，
 * 版式由代码保证，避免“每页都像临时拼的”。
 *
 * 构建产物：host/pptx/pptx.bundle.cjs（scripts/build-pptx.mjs 生成），
 * 运行时不解析 npm 依赖。
 */
import {
  createPresentation,
  addSlide,
  findSlideLayoutByType,
  addSlideTextBox,
  addSlideShape,
  addSlideLine,
  addSlideTable,
  savePresentation,
  setSlideBackground,
  setCoreProperties,
  setShapeFill,
  setShapeNoStroke,
  setShapeText,
  setShapeTextFormat,
  setShapeTextAnchor,
  setShapeTextMargins,
  setShapeTextAutoFit,
  setShapeAlignment,
  setShapeShadow,
  getTableCells,
  setTableCellFill,
  setTableCellTextFormat,
  setTableCellAlignment,
  setTableCellAnchor,
  setTableCellBorders,
  setTableStyleId,
  setParagraphLineSpacing,
  appendSlideNotes,
  inches,
  asColor,
} from '@office-kit/pptx'

const SLIDE_W = 13.333
const SLIDE_H = 7.5
const MARGIN = 0.75
const CONTENT_W = SLIDE_W - MARGIN * 2
const CONTENT_TOP = 2.02
const FOOTER_Y = 6.98
const TABLE_NO_STYLE = '{2D5ABB26-0587-4C30-8999-92F81FD0307C}'

const THEMES = {
  consulting: {
    id: 'consulting',
    label: '蔚蓝战略',
    dark: '#0B1B33',
    darkAlt: '#12305A',
    darkSoft: '#0E2648',
    canvas: '#FFFFFF',
    surface: '#F4F6F9',
    surfaceAlt: '#EAF1FB',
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
    surfaceAlt: '#141B2B',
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
    surfaceAlt: '#E7F2F3',
    ink: '#111827',
    muted: '#5B6B7F',
    line: '#DDE5EA',
    accent: '#006980',
    accentLight: '#8CC3CE',
    accentSoft: '#E7F2F3',
    onDark: '#FFFFFF',
    onDarkMuted: '#B7D3D9',
  },
}

function color(value) {
  const resolved = asColor(String(value || ''))
  if (!resolved) throw new Error('无效颜色：' + String(value))
  return resolved
}

function clamp(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, number))
}

function textOf(value) {
  return value === null || value === undefined ? '' : String(value)
}

function themeOf(spec, options) {
  const requested = String((options && options.theme) || spec.theme || 'consulting')
  return THEMES[requested] || THEMES.consulting
}

function titleSize(text, base) {
  const length = textOf(text).length
  if (length > 34) return base * 0.62
  if (length > 26) return base * 0.72
  if (length > 18) return base * 0.84
  return base
}

function addText(slide, theme, options) {
  const shape = addSlideTextBox(slide, {
    x: inches(options.x),
    y: inches(options.y),
    w: inches(options.w),
    h: inches(options.h),
    text: '',
    ...(options.name ? { name: options.name } : {}),
  })
  const value = textOf(options.text)
  setShapeText(shape, value)
  setShapeTextFormat(shape, {
    font: 'Arial',
    fontEastAsian: 'Microsoft YaHei',
    size: clamp(options.size, 6, 96, 14),
    bold: Boolean(options.bold),
    color: color(options.color || theme.ink),
    ...(options.spacing ? { spc: Number(options.spacing) } : {}),
  })
  setShapeAlignment(shape, options.align || 'left')
  setShapeTextAnchor(shape, options.anchor || 'top')
  setShapeTextMargins(shape, { left: 0, right: 0, top: 0, bottom: 0 })
  setShapeTextAutoFit(shape, 'none')
  setShapeNoStroke(shape)
  if (options.lineSpacing) {
    const count = value.split('\n').length
    for (let index = 0; index < count; index += 1) {
      try { setParagraphLineSpacing(shape, index, { kind: 'pct', value: Number(options.lineSpacing) }) } catch { /* 段落不存在时忽略 */ }
    }
  }
  return shape
}

function addShape(slide, theme, options) {
  const shape = addSlideShape(slide, {
    preset: options.preset || 'rect',
    x: inches(options.x),
    y: inches(options.y),
    w: inches(options.w),
    h: inches(options.h),
    ...(options.text ? { text: options.text } : {}),
    ...(options.textAnchor ? { textAnchor: options.textAnchor } : {}),
  })
  if (options.fill) setShapeFill(shape, color(options.fill))
  if (options.line) {
    setShapeNoStroke(shape)
  } else {
    setShapeNoStroke(shape)
  }
  if (options.shadow) {
    setShapeShadow(shape, {
      color: color(options.shadowColor || '#0F172A'),
      opacity: options.shadowOpacity ?? 0.12,
      blurEmu: options.shadowBlur ?? 120000,
      offsetEmu: options.shadowOffset ?? 26000,
    })
  }
  return shape
}

function addRule(slide, theme, options) {
  return addShape(slide, theme, { preset: 'rect', ...options, h: options.h || 0.05 })
}

function addCircle(slide, theme, options) {
  return addShape(slide, theme, { preset: 'ellipse', ...options })
}

function addChrome(slide, theme, input) {
  const kicker = textOf(input.kicker)
  if (kicker) {
    addText(slide, theme, {
      x: MARGIN, y: 0.5, w: CONTENT_W, h: 0.3,
      text: kicker, size: 10.5, bold: true, color: theme.accent, spacing: 120, name: 'pb-kicker',
    })
  }
  if (input.title) {
    addText(slide, theme, {
      x: MARGIN, y: 0.8, w: CONTENT_W, h: 0.82,
      text: input.title, size: titleSize(input.title, 30), bold: true, color: theme.ink, name: 'pb-title',
    })
  }
  addRule(slide, theme, { x: MARGIN, y: 1.62, w: 0.56, fill: theme.accent, h: 0.045 })
  addShape(slide, theme, { preset: 'rect', x: MARGIN, y: FOOTER_Y, w: CONTENT_W, h: 0.008, fill: theme.line })
  addText(slide, theme, {
    x: MARGIN, y: FOOTER_Y + 0.12, w: 8.4, h: 0.24,
    text: input.deckTitle, size: 9, color: theme.muted, name: 'pb-footer',
  })
  if (input.page) {
    addText(slide, theme, {
      x: 11.5, y: FOOTER_Y + 0.12, w: 1.08, h: 0.24,
      text: String(input.page).padStart(2, '0'), size: 9, color: theme.muted, align: 'right', name: 'pb-page',
    })
  }
}

function normalizeItems(value) {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (item && typeof item === 'object') {
      return {
        title: textOf(item.title ?? item.text ?? item.label),
        note: textOf(item.note ?? item.body ?? item.description),
        value: textOf(item.value),
      }
    }
    return { title: textOf(item), note: '', value: '' }
  }).filter((item) => item.title || item.value)
}

function normalizeSlides(spec) {
  const raw = Array.isArray(spec.slides) ? spec.slides : []
  const deckTitle = textOf(spec.title)
  if (!raw.length) return [{ type: 'cover', title: deckTitle || '未命名演示文稿', subtitle: textOf(spec.subtitle) }]
  return raw.map((slide, index) => {
    const item = slide && typeof slide === 'object' ? slide : { title: textOf(slide) }
    let type = textOf(item.type)
    if (!type) {
      const layout = textOf(item.layout)
      if (layout === 'cover' || layout === 'title') type = 'cover'
      else if (layout === 'content' || layout === 'obj') type = 'bullets'
      else type = index === 0 && !item.bullets ? 'cover' : 'bullets'
    }
    if (type === 'content') type = 'bullets'
    return { ...item, type }
  })
}

function drawCover(slide, theme, item, spec) {
  setSlideBackground(slide, color(theme.dark))
  addCircle(slide, theme, { x: 9.3, y: -1.5, w: 5.6, h: 5.6, fill: theme.darkAlt })
  addCircle(slide, theme, { x: 11.2, y: 4.7, w: 3.9, h: 3.9, fill: theme.darkSoft })
  addShape(slide, theme, { x: MARGIN, y: 0.7, w: 0.9, h: 0.09, fill: theme.accent })
  const kicker = textOf(item.kicker || item.eyebrow || '')
  if (kicker) {
    addText(slide, theme, {
      x: MARGIN, y: 1.02, w: 10.2, h: 0.32,
      text: kicker, size: 11, bold: true, color: theme.accentLight, spacing: 180,
    })
  }
  const title = textOf(item.title || spec.title || '未命名演示文稿')
  addText(slide, theme, {
    x: MARGIN, y: 2.0, w: 10.6, h: 1.75,
    text: title, size: titleSize(title, 50), bold: true, color: theme.onDark, name: 'pb-title',
  })
  const subtitle = textOf(item.subtitle || spec.subtitle || '')
  if (subtitle) {
    addText(slide, theme, {
      x: MARGIN + 0.03, y: 3.5, w: 10.2, h: 0.8,
      text: subtitle, size: 22, color: theme.onDarkMuted,
    })
  }
  addRule(slide, theme, { x: MARGIN + 0.03, y: 4.72, w: 7.2, h: 0.02, fill: theme.darkAlt })
  const meta = normalizeItems(item.meta)
  if (meta.length) {
    meta.slice(0, 3).forEach((entry, index) => {
      addText(slide, theme, {
        x: MARGIN + 0.03, y: 4.95 + index * 0.34, w: 7, h: 0.3,
        text: entry.note ? entry.title + ' · ' + entry.note : entry.title,
        size: 12, color: theme.onDarkMuted,
      })
    })
  } else {
    const byline = textOf(spec.author || 'iuniva')
    addText(slide, theme, { x: MARGIN + 0.03, y: 4.95, w: 6, h: 0.3, text: byline, size: 12, color: theme.onDarkMuted })
    if (spec.date) {
      addText(slide, theme, { x: MARGIN + 0.03, y: 5.29, w: 6, h: 0.3, text: textOf(spec.date), size: 12, color: theme.onDarkMuted })
    }
  }
}

function drawSection(slide, theme, item, spec, index) {
  setSlideBackground(slide, color(theme.dark))
  addCircle(slide, theme, { x: 9.9, y: 0.6, w: 3.2, h: 3.2, fill: theme.darkSoft })
  const number = textOf(item.number || String(index).padStart(2, '0'))
  addText(slide, theme, {
    x: 9.0, y: 1.05, w: 3.5, h: 1.2, text: number, size: 96, bold: true,
    color: theme.darkSoft, align: 'right',
  })
  addText(slide, theme, {
    x: MARGIN, y: 2.24, w: 6, h: 0.3, text: 'PART ' + number, size: 10.5, bold: true,
    color: theme.accentLight, spacing: 200,
  })
  if (item.kicker) {
    addText(slide, theme, {
      x: MARGIN, y: 2.5, w: 8, h: 0.3, text: textOf(item.kicker), size: 11, bold: true,
      color: theme.accentLight, spacing: 160,
    })
  }
  addRule(slide, theme, { x: MARGIN, y: 2.62, w: 0.9, h: 0.07, fill: theme.accent })
  addText(slide, theme, {
    x: MARGIN, y: 2.86, w: 8.4, h: 1.2, text: textOf(item.title), size: titleSize(item.title, 40),
    bold: true, color: theme.onDark, name: 'pb-title',
  })
  if (item.subtitle) {
    addText(slide, theme, {
      x: MARGIN, y: 4.12, w: 7.8, h: 0.8, text: textOf(item.subtitle), size: 16, color: theme.onDarkMuted,
    })
  }
}

function drawAgenda(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || '目录', title: item.title || '内容概览', deckTitle, page: index + 1 })
  const items = normalizeItems(item.items).slice(0, 6)
  const columns = items.length >= 3 ? 2 : 1
  const rows = Math.ceil(items.length / columns) || 1
  const columnWidth = columns === 2 ? (CONTENT_W - 0.6) / 2 : CONTENT_W
  const rowHeight = clamp(4.35 / Math.max(rows, 1), 1.05, 1.8, 1.2)
  items.forEach((entry, itemIndex) => {
    const column = itemIndex % columns
    const row = Math.floor(itemIndex / columns)
    const x = MARGIN + column * (columnWidth + 0.6)
    const y = CONTENT_TOP + row * rowHeight
    addText(slide, theme, {
      x, y: y + 0.06, w: 0.62, h: 0.34, text: String(itemIndex + 1).padStart(2, '0'),
      size: 14, bold: true, color: theme.accent, spacing: 80,
    })
    addText(slide, theme, {
      x: x + 0.62, y: y + 0.02, w: columnWidth - 0.7, h: 0.4,
      text: entry.title, size: 17, bold: true, color: theme.ink,
    })
    if (entry.note) {
      addText(slide, theme, {
        x: x + 0.62, y: y + 0.42, w: columnWidth - 0.7, h: 0.3,
        text: entry.note, size: 10.5, color: theme.muted,
      })
    }
    addShape(slide, theme, {
      x: x, y: y + rowHeight - 0.12, w: columnWidth, h: 0.008, fill: theme.line,
    })
  })
}

function drawBullets(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, {
    kicker: item.kicker || '', title: item.title || '', deckTitle, page: index + 1,
  })
  const bullets = normalizeItems(item.bullets || item.items)
  const takeaway = textOf(item.takeaway)
  const available = takeaway ? 3.15 : 4.5
  const rowHeight = bullets.length ? Math.min(1.12, available / bullets.length) : 0.9
  bullets.slice(0, 6).forEach((entry, bulletIndex) => {
    const y = CONTENT_TOP + bulletIndex * rowHeight
    addShape(slide, theme, {
      x: MARGIN + 0.02, y: y + 0.14, w: 0.13, h: 0.13, fill: theme.accent,
    })
    addText(slide, theme, {
      x: MARGIN + 0.34, y, w: CONTENT_W - 0.4, h: 0.5,
      text: entry.title, size: entry.title.length > 34 ? 14 : rowHeight < 0.85 ? 15 : 16.5, bold: false, color: theme.ink,
    })
    if (entry.note) {
      addText(slide, theme, {
        x: MARGIN + 0.34, y: y + 0.44, w: CONTENT_W - 0.4, h: 0.3,
        text: entry.note, size: 10.5, color: theme.muted,
      })
    }
  })
  if (takeaway) {
    addShape(slide, theme, { x: MARGIN, y: 5.42, w: CONTENT_W, h: 1.12, fill: theme.accentSoft })
    addText(slide, theme, {
      x: MARGIN + 0.3, y: 5.6, w: 2.6, h: 0.3, text: 'KEY TAKEAWAY', size: 9.5, bold: true,
      color: theme.accent, spacing: 160,
    })
    addText(slide, theme, {
      x: MARGIN + 0.3, y: 5.88, w: CONTENT_W - 0.6, h: 0.5, text: takeaway, size: 13.5, bold: true,
      color: theme.ink,
    })
  }
}

function drawCards(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || '', title: item.title || '', deckTitle, page: index + 1 })
  const cards = normalizeItems(item.cards).slice(0, 4)
  const count = Math.max(1, cards.length)
  const columns = count <= 4 ? count : 2
  const rows = Math.ceil(count / columns)
  const gap = 0.26
  const width = (CONTENT_W - gap * (columns - 1)) / columns
  const height = Math.min(3.1, (4.5 - gap * (rows - 1)) / rows)
  cards.slice(0, 8).forEach((card, cardIndex) => {
    const column = cardIndex % columns
    const row = Math.floor(cardIndex / columns)
    const x = MARGIN + column * (width + gap)
    const y = CONTENT_TOP + row * (height + gap)
    addShape(slide, theme, { x, y, w: width, h: height, fill: theme.surface, shadow: true })
    addShape(slide, theme, { x, y, w: width, h: 0.06, fill: theme.accent })
    addText(slide, theme, {
      x: x + 0.28, y: y + 0.3, w: width - 0.5, h: 0.3,
      text: String(cardIndex + 1).padStart(2, '0'), size: 11, bold: true, color: theme.accent, spacing: 100,
    })
    addText(slide, theme, {
      x: x + 0.28, y: y + 0.64, w: width - 0.5, h: 0.46,
      text: card.title, size: 18, bold: true, color: theme.ink,
    })
    if (card.note) {
      addText(slide, theme, {
        x: x + 0.28, y: y + 1.16, w: width - 0.5, h: height - 1.3,
        text: card.note, size: 11.5, color: theme.muted, lineSpacing: 1.2,
      })
    }
  })
}

function drawKpi(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || '', title: item.title || '', deckTitle, page: index + 1 })
  const stats = normalizeItems(item.items).slice(0, 4)
  const count = Math.max(1, stats.length)
  const gap = 0.26
  const width = (CONTENT_W - gap * (count - 1)) / count
  stats.forEach((stat, statIndex) => {
    const x = MARGIN + statIndex * (width + gap)
    addShape(slide, theme, { x, y: 2.15, w: width, h: 3.0, fill: theme.surface, shadow: true })
    addShape(slide, theme, { x: x + 0.28, y: 2.42, w: 0.4, h: 0.05, fill: theme.accent })
    addText(slide, theme, {
      x: x + 0.28, y: 2.62, w: width - 0.5, h: 0.95,
      text: stat.value || stat.title, size: 44, bold: true, color: theme.accent,
    })
    addText(slide, theme, {
      x: x + 0.28, y: 3.92, w: width - 0.5, h: 0.36,
      text: stat.value ? stat.title : '', size: 13, bold: true, color: theme.ink,
    })
    if (stat.note) {
      addText(slide, theme, {
        x: x + 0.28, y: 4.32, w: width - 0.5, h: 0.6,
        text: stat.note, size: 10, color: theme.muted, lineSpacing: 1.15,
      })
    }
  })
}

function drawTable(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || '', title: item.title || '', deckTitle, page: index + 1 })
  const headers = Array.isArray(item.headers) ? item.headers.map(textOf) : []
  const rows = Array.isArray(item.rows) ? item.rows.map((row) => (Array.isArray(row) ? row.map(textOf) : [textOf(row)])) : []
  const all = headers.length ? [headers, ...rows] : rows
  if (!all.length) {
    addText(slide, theme, { x: MARGIN, y: 2.3, w: 8, h: 0.4, text: '（无表格数据）', size: 13, color: theme.muted })
    return
  }
  const columns = all.reduce((max, row) => Math.max(max, row.length), 0)
  const rowCount = all.length
  const rowHeight = rowCount > 8 ? 0.4 : rowCount > 5 ? 0.46 : 0.52
  const height = rowHeight * rowCount
  const ratios = Array.isArray(item.widths) && item.widths.length === columns
    ? item.widths.map((value) => Math.max(0.5, Number(value) || 1))
    : new Array(columns).fill(1)
  const ratioSum = ratios.reduce((sum, value) => sum + value, 0)
  const widths = ratios.map((value) => Math.floor((CONTENT_W * value) / ratioSum))
  widths[widths.length - 1] = CONTENT_W - widths.slice(0, -1).reduce((sum, value) => sum + value, 0)
  const table = addSlideTable(slide, {
    x: inches(MARGIN), y: inches(CONTENT_TOP), w: inches(CONTENT_W), h: inches(height),
    rows: all,
    colWidths: widths.map((value) => inches(value)),
    rowHeights: new Array(rowCount).fill(inches(rowHeight)),
    firstRow: false, bandRow: false,
  })
  try { setTableStyleId(table, TABLE_NO_STYLE) } catch { /* 引擎版本差异时退回默认样式 */ }
  const cells = getTableCells(table)
  const headerSize = columns > 6 ? 10 : 11.5
  const bodySize = rowCount > 8 ? 9.5 : columns > 6 ? 10 : 11
  for (let row = 0; row < cells.length; row += 1) {
    const isHeader = headers.length > 0 && row === 0
    for (let column = 0; column < cells[row].length; column += 1) {
      const cell = cells[row][column]
      setTableCellFill(cell, color(isHeader ? theme.dark : row % 2 === 0 ? theme.surface : theme.canvas))
      setTableCellTextFormat(cell, {
        font: 'Arial',
        fontEastAsian: 'Microsoft YaHei',
        size: isHeader ? headerSize : bodySize,
        bold: isHeader,
        color: color(isHeader ? '#FFFFFF' : theme.ink),
      })
      setTableCellAlignment(cell, isHeader || column > 0 ? 'center' : 'left')
      setTableCellAnchor(cell, 'center')
      if (!isHeader) {
        try {
          setTableCellBorders(cell, { bottom: { color: theme.line, widthEmu: 6350 } })
        } catch { /* 边框失败不影响可读性 */ }
      }
    }
  }
  if (item.note) {
    addText(slide, theme, {
      x: MARGIN, y: Math.min(CONTENT_TOP + height + 0.18, 6.5), w: CONTENT_W, h: 0.3,
      text: textOf(item.note), size: 9.5, color: theme.muted,
    })
  }
}

function drawProcess(slide, theme, item, spec, index, deckTitle) {
  addChrome(slide, theme, { kicker: item.kicker || '', title: item.title || '', deckTitle, page: index + 1 })
  const steps = normalizeItems(item.steps).slice(0, 5)
  const count = Math.max(1, steps.length)
  const gap = 0.3
  const width = (CONTENT_W - gap * (count - 1)) / count
  if (count > 1) {
    addSlideLine(slide, {
      from: { x: inches(MARGIN + 0.4), y: inches(2.62) },
      to: { x: inches(MARGIN + CONTENT_W - 0.4), y: inches(2.62) },
      color: color(theme.line),
      widthEmu: 19050,
    })
  }
  steps.forEach((step, stepIndex) => {
    const x = MARGIN + stepIndex * (width + gap)
    addCircle(slide, theme, { x: x + 0.16, y: 2.34, w: 0.56, h: 0.56, fill: theme.accent })
    addText(slide, theme, {
      x: x + 0.16, y: 2.34, w: 0.56, h: 0.56, text: String(stepIndex + 1),
      size: 14, bold: true, color: '#FFFFFF', align: 'center', anchor: 'center',
    })
    addText(slide, theme, {
      x, y: 3.12, w: width, h: 0.4, text: step.title, size: 15, bold: true, color: theme.ink,
    })
    if (step.note) {
      addText(slide, theme, {
        x, y: 3.56, w: width, h: 1.5, text: step.note, size: 10.5, color: theme.muted, lineSpacing: 1.18,
      })
    }
  })
}

function drawClosing(slide, theme, item, spec) {
  setSlideBackground(slide, color(theme.dark))
  addCircle(slide, theme, { x: -1.2, y: 4.6, w: 4.2, h: 4.2, fill: theme.darkSoft })
  addCircle(slide, theme, { x: 10.4, y: -1.4, w: 4.6, h: 4.6, fill: theme.darkAlt })
  addRule(slide, theme, { x: MARGIN, y: 1.05, w: 0.9, h: 0.08, fill: theme.accent })
  addText(slide, theme, {
    x: MARGIN, y: 2.55, w: 10.4, h: 1.2, text: item.title || '谢谢', size: titleSize(item.title || '谢谢', 46),
    bold: true, color: theme.onDark, name: 'pb-title',
  })
  if (item.subtitle) {
    addText(slide, theme, {
      x: MARGIN, y: 3.95, w: 10.4, h: 0.8, text: textOf(item.subtitle), size: 18, color: theme.onDarkMuted,
    })
  }
  if (item.contact) {
    addText(slide, theme, {
      x: MARGIN, y: 5.35, w: 10.4, h: 0.35, text: textOf(item.contact), size: 12, color: theme.onDarkMuted,
    })
  }
}

/**
 * 构建演示文稿。返回 Uint8Array（PPTX 字节）。
 * @param {object} spec
 * @param {object} options
 */
export async function renderDeck(spec, options = {}) {
  const source = spec && typeof spec === 'object' ? spec : {}
  const theme = themeOf(source, options)
  const deckTitle = textOf(source.title || '演示文稿')
  const slides = normalizeSlides(source)
  if (source.autoCover !== false && source.title && slides[0] && slides[0].type !== 'cover' && slides[0].type !== 'section') {
    slides.unshift({ type: 'cover', title: textOf(source.title), subtitle: textOf(source.subtitle) })
  }
  const presentation = createPresentation({ size: '16:9' })
  const stamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
  try {
    setCoreProperties(presentation, {
      title: deckTitle,
      subject: source.subtitle ? String(source.subtitle) : null,
      creator: source.author ? String(source.author) : (options.author || 'iuniva'),
      lastModifiedBy: source.author ? String(source.author) : (options.author || 'iuniva'),
      created: stamp,
      modified: stamp,
    })
  } catch { /* 元数据失败不影响正文 */ }
  const blank = findSlideLayoutByType(presentation, 'blank')
  slides.forEach((item, index) => {
    const slide = addSlide(presentation, { layout: blank })
    setSlideBackground(slide, color(theme.canvas))
    if (item.type === 'cover') drawCover(slide, theme, item, source)
    else if (item.type === 'section') drawSection(slide, theme, item, source, index)
    else if (item.type === 'agenda') drawAgenda(slide, theme, item, source, index, deckTitle)
    else if (item.type === 'cards') drawCards(slide, theme, item, source, index, deckTitle)
    else if (item.type === 'kpi') drawKpi(slide, theme, item, source, index, deckTitle)
    else if (item.type === 'table') drawTable(slide, theme, item, source, index, deckTitle)
    else if (item.type === 'process') drawProcess(slide, theme, item, source, index, deckTitle)
    else if (item.type === 'closing') drawClosing(slide, theme, item, source)
    else drawBullets(slide, theme, item, source, index, deckTitle)
    if (item.notes) {
      try { appendSlideNotes(slide, textOf(item.notes)) } catch { /* 备注写入失败不阻断生成 */ }
    }
  })
  return savePresentation(presentation)
}

export { THEMES, SLIDE_W, SLIDE_H }
