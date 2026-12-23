// 版面尺寸用英寸，字号用磅。分页和绘制共享正文边界。
export const SLIDE_W = 40 / 3
export const SLIDE_H = 7.5
export const MARGIN = 0.72
export const CONTENT_W = SLIDE_W - 2 * MARGIN
export const TOP = 1.74
export const BOTTOM = 6.64
export const textOf = (value) => value == null ? '' : String(value)
export const serial = (number) => String(number).padStart(2, '0')

function glyphWidth(char) {
  if (/[ilI1.,:;\s]/.test(char)) return 0.35
  if (/[MW@%]/.test(char)) return 0.96
  return char.charCodeAt(0) < 128 ? 0.63 : 1.04
}

export function lineCount(text, width, size) {
  const capacity = width * 70 / size
  let lines = 1
  let used = 0
  for (const char of text) {
    if (char === '\n') {
      used = 0
      lines++
      continue
    }
    const units = glyphWidth(char)
    if (used + units > capacity) {
      lines++
      used = 0
    }
    used += units
  }
  return lines
}

// 字体回退会影响字宽，先保守估算，再交给阅读器按需缩小。
export function fitSize(text, w, h, preferred) {
  let size = preferred
  while (size > 10 && lineCount(text, w, size) * size * 1.37 > h * 72) size -= 0.5
  if (lineCount(text, w, size) * size * 1.32 > h * 72 + 1) {
    throw new Error('单个文本框内容太长，请拆成多条或移入备注（' + text.slice(0, 24) + '…）')
  }
  return size
}

export function normalizeItems(items) {
  if (!Array.isArray(items)) return []
  return items.map((entry) => {
    if (!entry || typeof entry !== 'object') return { title: textOf(entry), note: '', value: '' }
    return {
      title: textOf(entry.title ?? entry.text ?? entry.label),
      note: textOf(entry.note ?? entry.body ?? entry.description),
      value: textOf(entry.value),
    }
  }).filter((entry) => entry.title || entry.value || entry.note)
}

export function tablePages(item, width = CONTENT_W, height = BOTTOM - TOP) {
  const headers = Array.isArray(item.headers) ? item.headers.map(textOf) : []
  const rows = (item.rows || []).map((row) => Array.isArray(row) ? row.map(textOf) : [textOf(row)])
  const columns = rows.reduce((count, row) => Math.max(count, row.length), headers.length)
  if (!columns) throw new Error('表格页需要表头或数据行')
  const hasHeader = Boolean(headers.length)
  const all = hasHeader ? [headers, ...rows] : rows
  const sizes = Array(columns).fill(3)
  for (const row of all) {
    while (row.length < columns) row.push('')
    row.forEach((value, col) => {
      const width = Array.from(value).reduce((sum, ch) => sum + glyphWidth(ch), 0)
      sizes[col] = Math.min(22, Math.max(sizes[col], width + 1))
    })
  }
  const ratios = item.widths?.length === columns ? item.widths.map(Number) : sizes
  const total = ratios.reduce((sum, value) => sum + value, 0)
  const widths = ratios.map((value) => width * value / total)
  if (widths.some((w) => !Number.isFinite(w) || w < 0.45) || ratios.some((n) => n <= 0)) {
    throw new Error('表格列宽过窄，请调整列宽比例或拆分表格')
  }
  const size = item.size ?? (columns > 7 ? 11 : columns <= 5 && all.length <= 5 ? 16 : 13)
  if (!Number.isFinite(size) || size < 8 || size > 72) throw new Error('表格字号应在 8 至 72 磅之间')
  const heights = all.map((row) => {
    const lines = row.reduce((max, value, col) => Math.max(max, lineCount(value, widths[col] - 0.2, size)), 1)
    return Math.max(0.48, lines * size * 1.48 / 72 + 0.17)
  })
  const available = height - (item.note ? 0.5 : 0)
  const headCount = hasHeader ? 1 : 0
  const headHeight = hasHeader ? heights[0] : 0
  if (headHeight > available) throw new Error('表头过高，请缩短列标题')
  const pages = []
  let start = headCount
  do {
    let end = start
    let used = headHeight
    while (end < all.length && used + heights[end] <= available) used += heights[end++]
    if (end === start && start < all.length) {
      throw new Error('表格第 ' + (start + 1) + ' 行过高，请拆行或调整列宽')
    }
    const group = (values) => values.slice(0, headCount).concat(values.slice(start, end))
    const rowHeights = group(heights)
    const extra = Math.min(0.23, (available - used) / rowHeights.length)
    pages.push({ ...item, table: { rows: group(all), widths, size, hasHeader, heights: rowHeights.map((h) => h + extra) } })
    start = end
  } while (start < all.length)
  return pages
}

function splitSlide(item) {
  if (item.type === 'table') return tablePages(item)
  const limits = { agenda: 6, kpi: 4, cards: 4, process: 5, bullets: item.takeaway ? 5 : 6, image: 4 }
  if (!Object.hasOwn(limits, item.type)) return [item]
  const key = { cards: 'cards', process: 'steps', bullets: 'bullets', image: 'bullets' }[item.type]
  const entries = normalizeItems((key && item[key]) || item.items)
  if (!entries.length) return [{ ...item, entries, offset: 0 }]
  // 尽量均分，避免最后一页只剩一个步骤或一张卡片。
  const count = Math.ceil(entries.length / limits[item.type])
  let offset = 0
  return Array.from({ length: count }, (_, i) => {
    const end = offset + Math.ceil((entries.length - offset) / (count - i))
    const page = { ...item, offset, entries: entries.slice(offset, end) }
    offset = end
    return page
  })
}

export function planSlides(spec, compose, reflow = false) {
  const raw = spec.slides?.length ? spec.slides : [{ type: 'cover' }]
  const slides = raw.map((entry, i) => {
    const item = entry && typeof entry === 'object' ? entry : { title: textOf(entry) }
    let type = item.type || item.layout || (item.elements ? 'canvas' : item.blocks ? 'auto' : '')
    if (item.elements && type !== 'canvas' || item.blocks && type !== 'auto') {
      throw new Error('自由摆放和自动编排需分别使用，不能与其他版式混用')
    }
    if (type === 'title') type = 'cover'
    if (type === 'obj' || type === 'content') type = 'bullets'
    if (!type) {
      if (item.chart || item.image || item.rows || item.text || item.value != null) type = 'auto'
      else if (item.steps) type = 'process'
      else if (item.cards) type = 'cards'
      else if (item.items?.some((entry) => entry?.value != null)) type = 'kpi'
      else type = !i && !item.bullets && !item.items ? 'cover' : 'bullets'
    }
    return { ...item, type }
  })
  const autoCover = spec.autoCover ?? !['canvas', 'auto'].includes(slides[0].type)
  if (autoCover && spec.title && !['cover', 'section'].includes(slides[0].type)) {
    slides.unshift({ type: 'cover' })
  }
  let section = 0
  return slides.flatMap((item) => {
    if (item.type === 'section') {
      section++
      item.number = textOf(item.number || serial(section))
    }
    const adaptive = reflow && ['bullets', 'table', 'agenda', 'process', 'kpi', 'cards', 'chart', 'image'].includes(item.type)
    const pages = item.type === 'auto' || adaptive ? compose(item) : splitSlide(item)
    return pages.map((page, index) => ({
      ...page, part: pages.length > 1 ? (index + 1) + ' / ' + pages.length : '',
      notes: index ? '' : item.notes,
    }))
  })
}
