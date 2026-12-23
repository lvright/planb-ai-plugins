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

  function notesHeight(config = {}) {
    const width = Math.max(10, Number(config.width || 100))
    const baseSize = Math.max(1.6, Number(config.baseSize || 2.4))
    const minFont = Math.max(1.6, Number(config.minFontSize || 1.8))
    const bodySize = Math.max(baseSize, minFont)
    const padding = Math.max(0.6, Number(config.padding == null ? 2 : config.padding))
    const gap = Math.max(0, Number(config.gap == null ? 1.2 : config.gap))
    const heading = String(config.heading || '')
    const innerWidth = Math.max(2, width - padding * 2)
    let headingBlock = 0
    if (heading) {
      const headingMetric = measure(heading, bodySize + 0.4)
      headingBlock = headingMetric.ascent + headingMetric.descent + gap
    }
    const bodyMetric = measure('样本', bodySize)
    let count = 0
    for (const note of config.notes || []) {
      count += wrapText(String(note || ''), innerWidth, bodySize).length
    }
    const bodyBlock = count > 0
      ? bodyMetric.ascent + bodyMetric.descent + (count - 1) * bodyMetric.lineHeight
      : 0
    return Math.max(3, padding * 2 + headingBlock + bodyBlock + 0.4)
  }

  const PAPERS = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594], A0: [1189, 841] }
  const OUTER_MARGIN = 5
  const TITLE_WIDTH = 180
  const TITLE_HEIGHT = 56

  function roundTo(value, digits = 3) {
    const factor = 10 ** digits
    return Math.round(Number(value) * factor) / factor
  }

  function rectLinesY(x, y, width, height) {
    return rectLines(x, y, width, height)
  }

  function zoneCount(span) {
    const count = Math.max(2, Math.round(Number(span || 200) / 50))
    return count % 2 === 0 ? count : count + 1
  }

  function sheetTemplate(config = {}) {
    const paper = String(config.paper || 'A3').toUpperCase()
    const size = PAPERS[paper] || PAPERS.A3
    const portrait = String(config.orientation || 'landscape').toLowerCase() === 'portrait'
    const width = portrait ? size[1] : size[0]
    const height = portrait ? size[0] : size[1]
    const left = width - 25 - 10 >= TITLE_WIDTH + 4 ? 25 : 10
    const frame = { x: left, y: 10, w: width - left - 10, h: height - 20 }
    const outer = { x: OUTER_MARGIN, y: OUTER_MARGIN, w: width - OUTER_MARGIN * 2, h: height - OUTER_MARGIN * 2 }
    const titleW = Math.min(TITLE_WIDTH, frame.w)
    let titleH = Math.max(24, Number(config.titleHeight || TITLE_HEIGHT))
    if (titleW < TITLE_WIDTH) titleH = Math.max(24, titleH * titleW / TITLE_WIDTH)
    const title = { x: frame.x + frame.w - titleW, y: frame.y + frame.h - titleH, w: titleW, h: titleH }
    const gap = 4
    const heading = String(config.heading == null ? '技术要求 / NOTES' : config.heading)
    const baseSize = Number(config.notesBaseSize || 2.4)
    const notes = Array.isArray(config.notes) ? config.notes : []
    const sideWidth = Math.max(0, title.x - gap - frame.x)
    const sideNeed = notes.length && sideWidth >= 60
      ? notesHeight({ width: sideWidth, heading, notes, baseSize }) : Number(config.minNotesHeight || 0)
    const fullNeed = notes.length
      ? notesHeight({ width: frame.w, heading, notes, baseSize })
      : Number(config.minNotesHeight || 0)
    const maxBand = Math.max(titleH, frame.h * 0.5)
    const sideBand = Math.max(titleH, sideNeed)
    const aboveRaw = titleH + gap + Math.max(26, fullNeed)
    const useSide = sideWidth >= 60 && sideBand <= aboveRaw
    const maxAboveHeight = Math.max(26, maxBand - titleH - gap)
    const aboveHeight = Math.min(Math.max(26, fullNeed), maxAboveHeight)
    const aboveBand = titleH + gap + aboveHeight
    const bandHeight = Math.min(maxBand, useSide ? sideBand : aboveBand)
    let notesRect
    const warnings = []
    if (useSide) {
      const h = Math.max(titleH, bandHeight)
      notesRect = { x: frame.x, y: frame.y + frame.h - h, w: title.x - gap - frame.x, h }
      if (notes.length) {
        const need = notesHeight({ width: notesRect.w, heading, notes, baseSize })
        if (need > h + 0.05) warnings.push('说明栏高度不足：需要 ' + roundTo(need, 1) + ' mm，实际 ' + roundTo(h, 1) + ' mm')
      }
    } else {
      const h = Math.max(26, bandHeight - titleH - gap)
      notesRect = { x: frame.x, y: title.y - gap - h, w: frame.w, h }
      if (notes.length) {
        const need = notesHeight({ width: notesRect.w, heading, notes, baseSize })
        if (need > h + 0.05) warnings.push('说明栏高度不足：需要 ' + roundTo(need, 1) + ' mm，实际 ' + roundTo(h, 1) + ' mm')
      }
    }
    const content = {
      x: frame.x + 4,
      y: frame.y + 4,
      w: frame.w - 8,
      h: frame.h - bandHeight - 8,
    }
    if (content.h < 20) warnings.push('内容区高度不足：' + roundTo(content.h, 1) + ' mm')
    return {
      paper, orientation: portrait ? 'portrait' : 'landscape', width, height,
      outer, frame, title, notes: notesRect, content, bandHeight, notesAbove: !useSide,
      zoneColumns: zoneCount(frame.w), zoneRows: zoneCount(frame.h), warnings,
    }
  }

  function frameLayout(sheet, config = {}) {
    const lines = []
    const texts = []
    const zoneSize = Math.max(1.8, Number(config.zoneSize || 2.4))
    const metric = measure('8', zoneSize)
    const outer = sheet.outer
    const frame = sheet.frame
    lines.push(...rectLinesY(outer.x, outer.y, outer.w, outer.h))
    lines.push(...rectLinesY(frame.x, frame.y, frame.w, frame.h))
    const columns = Math.max(2, Number(sheet.zoneColumns || zoneCount(frame.w)))
    const rows = Math.max(2, Number(sheet.zoneRows || zoneCount(frame.h)))
    const topBand = Math.max(1, frame.y - outer.y)
    const bottomBand = Math.max(1, outer.y + outer.h - (frame.y + frame.h))
    const leftBand = Math.max(1, frame.x - outer.x)
    const rightBand = Math.max(1, outer.x + outer.w - (frame.x + frame.w))
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    for (let index = 1; index < columns; index += 1) {
      const x = frame.x + frame.w * index / columns
      const tickTop = Math.max(1, Math.min(4, topBand - 0.5))
      const tickBottom = Math.max(1, Math.min(4, bottomBand - 0.5))
      lines.push([x, frame.y, x, frame.y - tickTop])
      lines.push([x, frame.y + frame.h, x, frame.y + frame.h + tickBottom])
    }
    for (let index = 1; index < rows; index += 1) {
      const y = frame.y + frame.h * (rows - index) / rows
      const tickLeft = Math.max(1, Math.min(4, leftBand - 0.5))
      const tickRight = Math.max(1, Math.min(4, rightBand - 0.5))
      lines.push([frame.x, y, frame.x - tickLeft, y])
      lines.push([frame.x + frame.w, y, frame.x + frame.w + tickRight, y])
    }
    const baselineOf = (center) => center + (metric.ascent - metric.descent) / 2
    for (let index = 0; index < columns; index += 1) {
      const cx = frame.x + frame.w * (index + 0.5) / columns
      const label = String(index + 1)
      texts.push({ x: roundTo(cx), y: roundTo(baselineOf((frame.y + outer.y) / 2)), text: label, size: zoneSize, anchor: 'middle' })
      texts.push({ x: roundTo(cx), y: roundTo(baselineOf((frame.y + frame.h + outer.y + outer.h) / 2)), text: label, size: zoneSize, anchor: 'middle' })
    }
    for (let index = 0; index < rows; index += 1) {
      const cy = frame.y + frame.h * (index + 0.5) / rows
      const label = letters[index] || String(index + 1)
      const baseline = baselineOf(cy)
      texts.push({ x: roundTo((frame.x + outer.x) / 2), y: roundTo(baseline), text: label, size: zoneSize, anchor: 'middle' })
      texts.push({ x: roundTo((frame.x + frame.w + outer.x + outer.w) / 2), y: roundTo(baseline), text: label, size: zoneSize, anchor: 'middle' })
    }
    const midX = frame.x + frame.w / 2
    const midY = frame.y + frame.h / 2
    const mark = 3
    lines.push([midX, frame.y, midX, frame.y - Math.min(mark, topBand)])
    lines.push([midX, frame.y + frame.h, midX, frame.y + frame.h + Math.min(mark, bottomBand)])
    lines.push([frame.x, midY, frame.x - Math.min(mark, leftBand), midY])
    lines.push([frame.x + frame.w, midY, frame.x + frame.w + Math.min(mark, rightBand), midY])
    return { lines, texts, columns, rows }
  }

  function titleBlockLayout(config = {}) {
    const x = Number(config.x || 0)
    const y = Number(config.y || 0)
    const width = Math.max(40, Number(config.width || TITLE_WIDTH))
    const height = Math.max(20, Number(config.height || TITLE_HEIGHT))
    const meta = config.meta && typeof config.meta === 'object' ? config.meta : {}
    const minFont = Math.max(1.8, Number(config.minFontSize || 1.8))
    const padX = 1.4
    const padY = 0.8
    const rowHeight = height / 4
    const lines = rectLinesY(x, y, width, height)
    for (let index = 1; index < 4; index += 1) {
      lines.push([x, y + rowHeight * index, x + width, y + rowHeight * index])
    }
    const texts = []
    const labelSize = 2.1
    const rows = [
      [
        { fraction: 0.56, label: '名称 / TITLE', value: 'title', size: 5.0, bold: true },
        { fraction: 0.44, label: '图样代号 / DWG NO', value: 'drawingNo', size: 4.0 },
      ],
      [
        { fraction: 0.14, label: '设计 / DESIGN', value: 'designer', size: 2.9 },
        { fraction: 0.14, label: '审核 / CHECK', value: 'checker', size: 2.9 },
        { fraction: 0.14, label: '工艺 / PROCESS', value: 'process', size: 2.9 },
        { fraction: 0.14, label: '标准化 / STD', value: 'standardizer', size: 2.9 },
        { fraction: 0.14, label: '批准 / APPROVE', value: 'approver', size: 2.9 },
        { fraction: 0.30, label: '日期 / DATE', value: 'date', size: 2.9 },
      ],
      [
        { fraction: 0.24, label: '材料 / MATERIAL', value: 'material', size: 2.8 },
        { fraction: 0.13, label: '质量 / WEIGHT', value: 'weight', size: 2.8 },
        { fraction: 0.22, label: '硬度 / HARDNESS', value: 'hardness', size: 2.6 },
        { fraction: 0.14, label: '比例 / SCALE', value: 'scale', size: 3.1 },
        { fraction: 0.13, label: '修订 / REV', value: 'revision', size: 2.8 },
        { fraction: 0.07, label: '共张', value: 'sheetTotal', size: 2.6 },
        { fraction: 0.07, label: '第张', value: 'sheetIndex', size: 2.6 },
      ],
      [
        { fraction: 0.56, label: '单位名称 / COMPANY', value: 'company', size: 3.2 },
        { fraction: 0.24, label: '阶段标记 / STAGE', value: 'stage', size: 3.0 },
        { fraction: 0.20, label: '版本 / VERSION', value: 'version', size: 3.0 },
      ],
    ]
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const rowTop = y + rowHeight * rowIndex
      let cursor = x
      for (const item of rows[rowIndex]) {
        const cellW = width * item.fraction
        if (cursor > x + 0.01) lines.push([cursor, rowTop, cursor, rowTop + rowHeight])
        const innerWidth = Math.max(2, cellW - padX * 2)
        const label = clipText(String(item.label || ''), innerWidth, labelSize)
        texts.push({
          x: cursor + padX, y: rowTop + padY + measure(label, labelSize).ascent,
          text: label, size: labelSize, anchor: 'start', bold: false,
        })
        const raw = meta[item.value]
        const value = raw == null ? '' : String(raw)
        if (value) {
          let size = Math.max(minFont, Number(item.size || 2.9))
          while (size > minFont && textWidth(value, size) > innerWidth) {
            size = Math.max(minFont, Math.round((size - 0.1) * 10) / 10)
          }
          const shown = clipText(value, innerWidth, size)
          const metric = measure(shown, size)
          const valueBaseline = rowTop + rowHeight - padY - metric.descent
          texts.push({
            x: cursor + padX, y: valueBaseline, text: shown, size,
            anchor: 'start', bold: Boolean(item.bold),
          })
        }
        cursor += cellW
      }
    }
    return { x, y, width, height, lines, texts }
  }

  function stackBlocks(area, heights, gap = 4) {
    const step = Math.max(0, Number(gap || 0))
    let cursor = area.y
    const placements = []
    let overflow = 0
    for (const value of heights || []) {
      const height = Math.max(0, Number(value || 0))
      const bottom = cursor + height
      const limit = area.y + area.h
      let clipped = false
      let placedHeight = height
      if (bottom > limit + 1e-6) {
        overflow += bottom - limit
        placedHeight = Math.max(0, limit - cursor)
        clipped = true
      }
      placements.push({ y: cursor, height: placedHeight, requested: height, clipped })
      cursor += placedHeight + step
    }
    return { placements, overflow }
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

  // 两种示意图使用相反的纵轴方向，求解前统一换到纸面坐标。
  function placeSheetLabels(sheet, yUp = false) {
    const toY = (y) => yUp ? sheet.heightMm - y : y
    const occupancy = new Occupancy({ left: 25, right: sheet.widthMm - 10, top: 10, bottom: sheet.heightMm - 10 })
    const labels = []
    for (const item of sheet.entities) {
      if (item.type === 'text') {
        const entry = { ...item, baseline: toY(item.y) }
        if (item.movable || item.leaderEnd) labels.push({ item, entry })
        else occupancy.addBox(boxOf(item.text, item.x, entry.baseline, item.size, item.anchor))
      } else if (item.type === 'line') {
        occupancy.addSegment([item.x1, toY(item.y1), item.x2, toY(item.y2)], item.layer)
      } else if (item.type === 'polyline') {
        const points = item.points
        for (let i = item.closed ? 0 : 1; i < points.length; i += 1) {
          const [x1, y1] = points[(i + points.length - 1) % points.length]
          occupancy.addSegment([x1, toY(y1), points[i][0], toY(points[i][1])], item.layer)
        }
      } else if (item.type === 'circle' || item.type === 'arc') {
        let prev = [item.cx + item.r, toY(item.cy)]
        for (let i = 1; i <= 16; i += 1) {
          const angle = i * Math.PI / 8
          const end = [item.cx + item.r * Math.cos(angle), toY(item.cy) + item.r * Math.sin(angle)]
          occupancy.addSegment([...prev, ...end], item.layer)
          prev = end
        }
      }
    }
    for (const { item, entry } of labels) {
      resolveLabels([entry], occupancy, { maxShift: item.leaderEnd ? 10 : 6, step: 1.5 })
      if (item.leaderEnd) {
        item.leaderEnd.x2 += entry.x - item.x
        item.leaderEnd.y2 += toY(entry.baseline) - item.y
      }
      item.x = entry.x
      item.y = toY(entry.baseline)
    }
  }

  return {
    measure,
    placeSheetLabels,
    boxOf,
    rectLines,
    clipText,
    wrapText,
    tableLayout,
    infoBlockLayout,
    notesLayout,
    notesHeight,
    sheetTemplate,
    frameLayout,
    titleBlockLayout,
    stackBlocks,
    Occupancy,
    resolveLabels,
  }
}
