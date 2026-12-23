import { lineCount, normalizeItems, serial, tablePages, textOf } from './layout.js'

export function pageSize(ratio = '16:9') {
  if (typeof ratio !== 'string' || !/^\d+(\.\d+)?:\d+(\.\d+)?$/.test(ratio)) throw new Error('请使用宽高比例，例如 16:9 或 3:4')
  const [w, h] = ratio.split(':').map(Number)
  const r = w / h
  if (!(r >= 0.4 && r <= 2.5)) throw new Error('页面宽高比需介于 2:5 与 5:2 之间')
  return { w: 7.5 * Math.max(1, r), h: 7.5 * Math.max(1, 1 / r) }
}

export function hex(value) {
  if (typeof value !== 'string' || !/^#?[a-fA-F0-9]{6}$/.test(value)) throw new Error('请使用六位十六进制颜色')
  return '#' + value.slice(-6)
}

export function pageColors(base, page, defaults = {}) {
  const canvas = hex(page.background ?? defaults.background ?? base.canvas)
  const channel = (offset) => parseInt(canvas.slice(offset, offset + 2), 16)
  const dark = 0.213 * channel(1) + 0.715 * channel(3) + 0.072 * channel(5) < 130
  const contrast = dark ? '#FFFFFF' : '#15212A'
  const ink = hex(page.color ?? defaults.color ?? (base.canvas === canvas ? base.ink : contrast))
  const accent = hex(page.accent ?? defaults.accent ?? (base.canvas !== canvas && dark ? '#8FDAD6' : base.accent))
  if (base.canvas === canvas && ink === base.ink && accent === base.accent) return base
  function tint(a, b, amount) {
    return '#' + [1, 3, 5].map((offset) => {
      const get = (s) => parseInt(s.slice(offset, offset + 2), 16)
      return Math.round(get(a) * (1 - amount) + get(b) * amount).toString(16).padStart(2, '0')
    }).join('')
  }
  return {
    ...base, canvas, ink, accent, muted: tint(ink, canvas, 0.26), line: tint(canvas, ink, 0.19),
    surface: tint(canvas, ink, 0.06), accentSoft: tint(canvas, accent, 0.13),
    darkAlt: tint('#12202F', accent, 0.32), accentLight: tint(accent, '#FFFFFF', 0.48),
  }
}

function contentBlocks(item) {
  if (item.blocks) {
    if (!Array.isArray(item.blocks) || !item.blocks.length) throw new Error('自动编排需要至少一项内容')
    return item.blocks.map((block) => typeof block === 'string' ? { type: 'text', text: block } : block)
  }
  const blocks = []
  if (item.image) blocks.push({ type: 'image', image: item.image, alt: item.alt, fit: item.fit })
  if (item.chart) blocks.push({ type: 'chart', chart: item.chart })
  if (item.rows || item.headers) blocks.push({ type: 'table', rows: item.rows, headers: item.headers, widths: item.widths })
  if (item.value != null) blocks.push({ type: 'metric', value: item.value, label: item.label })
  if (item.text) blocks.push({ type: 'text', text: item.text })
  const entries = normalizeItems(item.bullets || item.items || item.cards || item.steps)
  entries.forEach((entry, i) => {
    const title = item.steps ? serial(i + 1) + '    ' + entry.title : entry.title
    blocks.push(entry.value ? { type: 'metric', value: entry.value, label: title, text: entry.note }
      : { type: 'text', title: entry.note ? title : '', text: entry.note || title })
  })
  return blocks
}

function textHeight(value, width, size) {
  return value ? lineCount(String(value), width, size) * size * 1.46 / 72 : 0
}

function measure(block, width) {
  const title = textHeight(block.title, width, 22)
  switch (block.type) {
    case 'image': return 2.15
    case 'chart': return 2.75
    case 'table': return block.table.heights.reduce((sum, n) => sum + n, 0)
    case 'metric': return 1.18 + textHeight(block.label ?? block.title, width, 18) + textHeight(block.text ?? block.note, width, 15) + 0.24
    case 'text': return title + textHeight(block.text, width, block.size || 18) + (title ? 0.14 : 0)
    default: throw new Error('自动编排支持文字、指标、图片、图表或表格')
  }
}

function weight(block) {
  return ({ chart: 4, image: 4, metric: 2, text: 1, table: 0 })[block.type]
}

// 用同一行的最高内容决定行高，优先让对比项共享基线。
function candidate(blocks, area, columns, gap) {
  const width = (area.w - gap * (columns - 1)) / columns
  if (columns > 1 && (width < 2.95 || blocks.some((b) => b.type === 'table'))) return null
  const rows = []
  let cost = 0
  for (let i = 0; i < blocks.length; i += columns) {
    const row = blocks.slice(i, i + columns)
    const wide = row.some((b) => ['image', 'chart'].includes(b.type))
    const weights = row.map((block) => wide ? Math.max(2, weight(block)) : 1)
    const sum = weights.reduce((n, x) => n + x, 0)
    const cells = row.map((block, j) => {
      const w = (area.w - gap * (row.length - 1)) * weights[j] / sum
      const min = measure(block, w)
      if (block.type === 'text') cost += min * 0.55
      return { block, w, min }
    })
    if (cells.some((cell) => cell.w < 2.45 || (cell.block.type === 'chart' && cell.w < 4.1))) return null
    const h = Math.max(...cells.map((cell) => cell.min))
    rows.push({ cells, h, weight: Math.max(...row.map(weight)) })
    if (row.length < columns) cost += 0.9
  }
  const extra = area.h - rows.reduce((sum, row) => sum + row.h, 0) - gap * (rows.length - 1)
  if (extra < -0.0001) return null
  const grow = rows.reduce((sum, row) => sum + row.weight, 0)
  let y = area.y
  const boxes = []
  for (const row of rows) {
    const h = row.h + (grow ? extra * row.weight / grow : 0)
    let x = area.x
    for (const cell of row.cells) {
      const { block, w } = cell
      const ratio = w / h
      const preferred = { image: 1.45, chart: 1.8, metric: 1.5, text: 2.9, table: ratio }[block.type]
      cost += Math.abs(Math.log(ratio / preferred)) * (weight(block) || 1)
      boxes.push({ block, x, y, w, h })
      x += w + gap
    }
    y += h + gap
  }
  return { cost, boxes }
}

export function compose(item, size) {
  const blocks = contentBlocks(item)
  const inset = Math.min(0.72, size.w * 0.056)
  const width = size.w - 2 * inset
  const top = item.kicker ? 0.84 : 0.44
  const heading = item.title ? Math.min(1.7, Math.max(0.85, textHeight(item.title, width, 32))) : 0
  const subtitle = textHeight(item.subtitle, width, 17)
  const y = top + heading + subtitle + 0.24
  const caption = item.caption || item.note
  const foot = textHeight(caption, width, 12) + textHeight(item.takeaway, width, 17) + (item.takeaway ? 0.3 : 0)
  const area = { x: inset, y, w: width, h: size.h - y - foot - 0.65 }
  if (area.h < 1) throw new Error('标题或说明过长，请将部分说明移入正文或备注')
  if (!blocks.length && !item.title) throw new Error('幻灯片需要标题或正文')
  const flow = blocks.flatMap((block) => {
    if (!block || typeof block !== 'object') throw new Error('请提供有效的页面内容')
    const type = block.type || (block.chart ? 'chart' : block.image ? 'image' : block.rows ? 'table' : block.value != null ? 'metric' : 'text')
    if (block.size != null && !(Number.isFinite(block.size) && block.size >= 8 && block.size <= 120)) throw new Error('正文字号须在 8 至 120 磅之间')
    if (type === 'table') return tablePages({ ...block, type, note: '' }, width, area.h)
    if (type === 'metric' && !textOf(block.value)) throw new Error('指标缺少数值')
    if (type === 'text' && !block.text && !block.title) throw new Error('文字块需要标题或正文')
    return [{ ...block, type }]
  })
  const pages = []
  let offset = 0
  do {
    let best = null
    let n = Math.min(6, flow.length - offset)
    for (; n > 0 && !best; n--) {
      const group = flow.slice(offset, offset + n)
      for (let columns = 1; columns <= Math.min(3, n); columns++) {
        const option = candidate(group, area, columns, 0.34)
        if (option && (!best || option.cost < best.cost)) best = option
      }
    }
    if (!best && flow.length) throw new Error('第 ' + (offset + 1) + ' 项内容过高，请拆成较短的段落')
    const boxes = best?.boxes || []
    pages.push({ ...item, type: 'auto', composition: { area, boxes, heading, top, subtitle, caption, foot } })
    offset += boxes.length
  } while (offset < flow.length)
  return pages
}
