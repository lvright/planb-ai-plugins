// 由 scripts/sync-layout-kernel.mjs 从 planb-cadquery 同步，请勿手改
/**
 * 共享排版容器与标注求解（JS 版，供 JS 出图插件复用）
 *
 * 与 Python 内核同一套字段与策略：表格/信息块/注释框只输出线 + 文本，
 * 标注求解用占用索引避让。坐标与 SVG 一致：x 向右、y 向下、baseline 是文字基线。
 * 文本度量由调用方注入（插件通过 layout-metrics.js 读同一份 widths.json）。
 */

export function createLayoutKernel(options = {}) {
  const fallbackWidth = (text, size) => Array.from(String(text || '')).reduce((sum, ch) => {
    if (ch === ' ') return sum + 0.28
    const code = ch.codePointAt(0) || 0
    if (code > 0x2e80) return sum + 1.0
    if (ch >= 'A' && ch <= 'Z') return sum + 0.68
    if (ch >= 'a' && ch <= 'z') return sum + 0.56
    return sum + 0.52
  }, 0) * Number(size)
  const textWidth = typeof options.textWidth === 'function' ? options.textWidth : fallbackWidth

  function measure(text, size) {
    const width = textWidth(String(text || ''), size)
    return { width, ascent: size * 0.86, descent: size * 0.18, lineHeight: size * 1.6 }
  }

  function boxOf(text, x, baseline, size, anchor = 'start') {
    const metric = measure(text, size)
    const left = anchor === 'middle' ? x - metric.width / 2 : (anchor === 'end' ? x - metric.width : x)
    return {
      text: String(text || ''),
      x,
      baseline,
      size,
      anchor,
      left,
      right: left + metric.width,
      top: baseline - metric.ascent,
      bottom: baseline + metric.descent,
      width: metric.width,
    }
  }

  function rectLines(x, y, width, height) {
    return [
      [x, y, x + width, y],
      [x + width, y, x + width, y + height],
      [x + width, y + height, x, y + height],
      [x, y + height, x, y],
    ]
  }

  function clipText(text, maxWidth, size, ellipsis = '…') {
    const value = String(text || '')
    if (!value || textWidth(value, size) <= maxWidth) return value
    let low = 0
    let high = value.length
    while (low < high) {
      const mid = Math.floor((low + high + 1) / 2)
      if (textWidth(value.slice(0, mid) + ellipsis, size) <= maxWidth) low = mid
      else high = mid - 1
    }
    return low > 0 ? value.slice(0, low) + ellipsis : ellipsis
  }

  function wrapText(text, maxWidth, size) {
    const value = String(text || '')
    const tokens = value.match(/[A-Za-z0-9_.:/+\-]+|[\u4e00-\u9fff]|\s+|./g) || []
    const lines = []
    let current = ''
    for (const token of tokens) {
      if (!token) continue
      if (/\s/.test(token)) {
        if (current.trim()) current += ' '
        continue
      }
      const candidate = current + token
      if (current.trim() && textWidth(candidate.trim(), size) > maxWidth) {
        lines.push(current.trim())
        current = token
      } else {
        current = candidate
      }
    }
    if (current.trim()) lines.push(current.trim())
    return lines.length ? lines : ['']
  }

  function cellText(rect, text, size, bold, align, padX, padY, minFont) {
    let fontSize = size
    let content = String(text || '')
    while (fontSize >= minFont && textWidth(content, fontSize) > Math.max(2, rect.width - padX * 2)) {
      fontSize = Math.max(minFont, Math.round((fontSize - 0.1) * 10) / 10)
      if (fontSize === minFont) break
    }
    const maxWidth = Math.max(2, rect.width - padX * 2)
    const lines = wrapText(content, maxWidth, fontSize)
    const outputs = []
    const metric = measure('样本', fontSize)
    let baseline = rect.y + padY + metric.ascent
    for (const line of lines) {
      if (baseline + metric.descent > rect.y + rect.height - padY * 0.4) break
      const text = clipText(line, maxWidth, fontSize)
      const anchor = align === 'middle' ? 'middle' : (align === 'end' ? 'end' : 'start')
      const x = anchor === 'middle' ? rect.x + rect.width / 2
        : (anchor === 'end' ? rect.x + rect.width - padX : rect.x + padX)
      outputs.push({ text, x, baseline, size: fontSize, anchor, bold })
      baseline += metric.lineHeight
    }
    return outputs
  }

  function tableLayout(config = {}) {
    const x = Number(config.x || 0)
    const yTop = Number(config.yTop || 0)
    const columns = Array.isArray(config.columns) ? config.columns : []
    const rows = Array.isArray(config.rows) ? config.rows : []
    const totalWidth = Number(config.width || 0) || columns.reduce((sum, column) => sum + Number(column.width || 20), 0)
    const nativeWidth = columns.reduce((sum, column) => sum + Number(column.width || 20), 0) || totalWidth
    const widths = columns.map((column) => (Number(column.width || 20) / nativeWidth) * totalWidth)
    const rowHeight = Math.max(2, Number(config.rowHeight || 5))
    const headerHeight = config.header ? Math.max(2, Number(config.headerHeight || 6)) : 0
    const fontSize = Math.max(1.8, Number(config.fontSize || 2.4))
    const minFont = Math.max(1.4, Number(config.minFontSize || 1.8))
    const padX = Number(config.padX || 1.1)
    const padY = Number(config.padY || 0.5)
    const lines = []
    const texts = []
    const height = headerHeight + rows.length * rowHeight
    lines.push(...rectLines(x, yTop, totalWidth, height))
    let cursorX = x
    const edges = [x]
    for (const width of widths) {
      cursorX += width
      edges.push(cursorX)
    }
    for (const edge of edges.slice(1, -1)) lines.push([edge, yTop, edge, yTop + height])
    if (headerHeight > 0) {
      lines.push([x, yTop + headerHeight, x + totalWidth, yTop + headerHeight])
      const headerRect = { x, y: yTop, width: totalWidth, height: headerHeight }
      texts.push(...cellText(headerRect, String(config.header || ''), fontSize + 0.4, true, 'start', padX, padY, minFont))
    }
    for (let index = 0; index < rows.length; index += 1) {
      const rowTop = yTop + headerHeight + index * rowHeight
      if (index > 0) lines.push([x, rowTop, x + totalWidth, rowTop])
      const row = Array.isArray(rows[index]) ? rows[index] : []
      for (let column = 0; column < columns.length; column += 1) {
        const rect = {
          x: edges[column],
          y: rowTop,
          width: widths[column],
          height: rowHeight,
        }
        const value = row[column] == null ? '' : String(row[column])
        if (!value) continue
        const align = columns[column].align || 'start'
        texts.push(...cellText(rect, value, fontSize, Boolean(columns[column].bold), align,
          padX, padY, minFont))
      }
    }
    return { lines, texts, height, width: totalWidth }
  }

  function infoBlockLayout(config = {}) {
    return tableLayout({
      x: config.x,
      yTop: config.yTop,
      width: config.width,
      columns: [{ width: Number(config.labelWidth || 24) }, { width: 100 }],
      rows: config.rows || [],
      rowHeight: config.rowHeight || 4.8,
      fontSize: config.fontSize || 2.6,
      minFontSize: config.minFontSize || 1.9,
      padX: config.padX || 1.2,
      padY: config.padY || 0.5,
    })
  }

  function notesLayout(config = {}) {
    const x = Number(config.x || 0)
    const yTop = Number(config.yTop || 0)
    const width = Math.max(10, Number(config.width || 100))
    const height = Math.max(6, Number(config.height || 20))
    const baseSize = Math.max(1.8, Number(config.baseSize || 2.4))
    const minFont = Math.max(1.6, Number(config.minFontSize || 1.8))
    const heading = String(config.heading || '')
    const lines = rectLines(x, yTop, width, height)
    const texts = []
    let cursor = yTop + 2.0
    const metric = measure('样本', baseSize)
    if (heading) {
      const headingMetric = measure(heading, baseSize + 0.4)
      texts.push({ text: clipText(heading, width - 4, baseSize + 0.4), x: x + 2, baseline: cursor + headingMetric.ascent, size: baseSize + 0.4, anchor: 'start', bold: true })
      cursor += headingMetric.lineHeight + 1.0
    }
    for (const note of config.notes || []) {
      for (const line of wrapText(String(note || ''), width - 4, baseSize)) {
        if (cursor + metric.ascent + metric.descent > yTop + height - 1.6) break
        texts.push({ text: clipText(line, width - 4, baseSize), x: x + 2, baseline: cursor + metric.ascent, size: baseSize, anchor: 'start', bold: false })
        cursor += metric.lineHeight
      }
    }
    return { lines, texts, height }
  }

  class Occupancy {
    constructor(frame) {
      this.frame = frame
      this.boxes = []
      this.segments = []
    }

    addBox(box, label = '') {
      this.boxes.push({ left: box.left, top: box.top, right: box.right, bottom: box.bottom, label })
    }

    addSegment(segment, layer = '') {
      this.segments.push({ segment, layer })
    }

    insideFrame(box) {
      if (!this.frame) return true
      return box.left >= this.frame.left - 0.5 && box.top >= this.frame.top - 0.5
        && box.right <= this.frame.right + 0.5 && box.bottom <= this.frame.bottom + 0.5
    }

    boxConflicts(box) {
      return this.boxes.filter((item) => box.left < item.right - 0.1 && item.left < box.right - 0.1
        && box.top < item.bottom - 0.1 && item.top < box.bottom - 0.1)
    }

    segmentConflicts(box, layers = null) {
      const hits = []
      for (const item of this.segments) {
        if (layers && !layers.includes(item.layer)) continue
        const [x1, y1, x2, y2] = item.segment
        const left = Math.min(x1, x2)
        const right = Math.max(x1, x2)
        const top = Math.min(y1, y2)
        const bottom = Math.max(y1, y2)
        if (left < box.right - 0.05 && right > box.left + 0.05
          && top < box.bottom - 0.05 && bottom > box.top + 0.05) {
          hits.push(item)
        }
      }
      return hits
    }
  }

  function resolveLabels(entries, occupancy, config = {}) {
    const maxShift = Number(config.maxShift || 24)
    const step = Number(config.step || 2)
    let moves = 0
    for (const entry of entries) {
      const size = entry.size || 2.4
      const anchor = entry.anchor || 'start'
      let box = boxOf(entry.text, entry.x, entry.baseline, size, anchor)
      if (occupancy.boxConflicts(box).length || occupancy.segmentConflicts(box, config.avoidLayers || null).length) {
        let placed = null
        for (let radius = step; radius <= maxShift && !placed; radius += step) {
          for (let index = 0; index < 8; index += 1) {
            const angle = Math.PI * 2 * index / 8
            const x = entry.x + Math.cos(angle) * radius
            const baseline = entry.baseline + Math.sin(angle) * radius
            const candidate = boxOf(entry.text, x, baseline, size, anchor)
            if (!occupancy.insideFrame(candidate)) continue
            if (occupancy.boxConflicts(candidate).length) continue
            if (occupancy.segmentConflicts(candidate, config.avoidLayers || null).length) continue
            placed = candidate
            break
          }
        }
        if (placed) {
          entry.x = placed.x
          entry.baseline = placed.baseline
          box = placed
          moves += 1
        }
      }
      occupancy.addBox(box, entry.text)
    }
    return moves
  }

  return {
    measure,
    boxOf,
    rectLines,
    clipText,
    wrapText,
    tableLayout,
    infoBlockLayout,
    notesLayout,
    Occupancy,
    resolveLabels,
  }
}
