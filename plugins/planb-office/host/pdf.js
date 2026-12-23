'use strict'

const { deflateSync } = require('node:zlib')
const { pageGeometry } = require('./docx')

const INK = '172E48'
const MUTED = '4B6075'
const ACCENT = '145C95'
const RULE = 'CEDCE7'
const TINT = 'ECF4FB'
const WHITE = 'FFFFFF'

const pt = (value) => Number(value.toFixed(3))
const hex = (text) => Buffer.from(String(text), 'utf16le').swap16().toString('hex')
const clean = (value) => String(value ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, '')
const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback

function rgb(value) {
  const code = String(value).replace(/^#/, '')
  const n = Number.parseInt(/^[a-f\d]{6}$/i.test(code) ? code : INK, 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => pt(v / 255)).join(' ')
}

// 西文使用标准字体的千分之一字宽，避免料号和小数按等宽排版。
const LATIN = /[ -~\u00a0-\u00ff]/
const WIDTHS = new Map()
for (const [width, chars] of [
  [191, "'"], [222, 'ijl'], [260, '|'], [278, ' !,./:;I[\\]ft·'], [333, '()-\x60r'],
  [355, '"'], [389, '*'], [469, '^'], [500, 'Jcksvxyz'], [556, '#$0123456789?L_abdeghnopqu'],
  [584, '+<=>~±×÷'], [611, 'FTZ'], [667, '&ABEKPSVXY'], [722, 'CDHNRUw'], [778, 'GOQØ'],
  [833, 'Mm'], [889, '%'], [944, 'W'], [1015, '@'], [400, '°'], [350, '²³'],
]) {
  for (const char of chars) WIDTHS.set(char, width / 1000)
}
const advance = (char) => LATIN.test(char) ? (WIDTHS.get(char) ?? 0.65) : 1

function measure(text, size) {
  let width = 0
  for (const char of text) width += advance(char)
  return width * size
}

// 从国标区位码恢复简体中文的 CID，离线预览不必另行下载字符映射表。
function gbCharacters() {
  const decoder = new TextDecoder('gb18030')
  const ids = new Map([['–', 9910], ['㎜', 10004], ['㎡', 10007], ['€', 22353]])
  function zone(start, end, cid) {
    for (let code = start; code <= end; code++) {
      const char = decoder.decode(Uint8Array.of(code >> 8, code & 255))
      ids.set(char, cid++)
    }
  }
  zone(0xa1a1, 0xa1fe, 96)
  zone(0xa2b1, 0xa2e2, 190)
  zone(0xa2e5, 0xa2ee, 240)
  zone(0xa2f1, 0xa2fc, 250)
  zone(0xa3a1, 0xa3fe, 262)
  zone(0xa4a1, 0xa4f3, 356)
  zone(0xa5a1, 0xa5f6, 439)
  zone(0xa6a1, 0xa6b8, 525)
  zone(0xa6c1, 0xa6d8, 549)
  for (let row = 0xb0; row <= 0xf7; row++) {
    const cid = 940 + (row - 0xb0) * 94 - (row >= 0xd8 ? 5 : 0)
    zone(row * 256 + 161, row * 256 + (row === 0xd7 ? 249 : 254), cid)
  }
  return ids
}
const GB_IDS = gbCharacters()

function charMap(chars, unicode) {
  const op = unicode ? 'bfchar' : 'cidchar'
  const code = unicode ? 'UCS' : 'GB1'
  const lines = [
    '/CIDInit /ProcSet findresource begin', '12 dict begin', 'begincmap',
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (' + code + ') /Supplement 0 >> def',
    '/CMapName /Planb-' + code + ' def', '/CMapType ' + (unicode ? 2 : 1) + ' def',
    '1 begincodespacerange', '<0000> <ffff>', 'endcodespacerange',
  ]
  const entries = Array.from(chars, (char) => {
    const glyph = '<' + hex(char) + '>'
    return glyph + ' ' + (unicode ? glyph : GB_IDS.get(char))
  })
  for (let i = 0; i < entries.length; i += 100) {
    const chunk = entries.slice(i, i + 100)
    lines.push(chunk.length + ' begin' + op, ...chunk, 'end' + op)
  }
  lines.push('endcmap', 'CMapName currentdict /CMap defineresource pop', 'end', 'end')
  return lines.join('\n')
}

// 每个对象只用单字节编码保存，交叉引用按压缩后的实际字节数定位。
function serialize(pages, width, height, title, author, chars) {
  const objects = []
  const add = (object) => objects.push(object) + ' 0 R'
  function stream(data, dictionary = '') {
    const raw = deflateSync(Buffer.from(data, 'ascii'))
    return add('<< /Length ' + raw.length + ' /Filter /FlateDecode ' + dictionary + ' >>\nstream\n'
      + raw.toString('latin1') + '\nendstream')
  }
  const catalog = add('<< /Type /Catalog /Pages 2 0 R /Lang (zh-CN) >>')
  add(null)
  const info = add('<< /Producer (iuniva) /Title <feff' + hex(title) + '> /Author <feff' + hex(author) + '> >>')
  const latin = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  const system = '/CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >>'
  const descriptor = add('<< /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [-25 -254 1000 880] '
    + '/Ascent 880 /Descent -120 /ItalicAngle 0 /CapHeight 700 /StemV 58 >>')
  const descendant = add('<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light ' + system
    + ' /FontDescriptor ' + descriptor + ' /DW 1000 >>')
  const encoding = stream(charMap([...chars].filter((char) => GB_IDS.has(char)), false),
    '/Type /CMap /CMapName /Planb-GB1 /UseCMap /UniGB-UCS2-H ' + system)
  const unicode = stream(charMap(chars, true))
  const cjk = add('<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding ' + encoding
    + ' /DescendantFonts [' + descendant + '] /ToUnicode ' + unicode + ' >>')
  const kids = pages.map((commands) => add('<< /Type /Page /Parent 2 0 R /Contents ' + stream(commands.join('\n')) + ' >>'))
  objects[1] = '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + kids.join(' ') + ']'
    + ' /MediaBox [0 0 ' + pt(width) + ' ' + pt(height) + '] /Resources << /Font << /F1 ' + latin + ' /F2 ' + cjk + ' >> >> >>'

  let pdf = '%PDF-1.7\n%\xE2\xE3\xCF\xD3\n'
  const offsets = ['0000000000 65535 f \n']
  for (const [index, object] of objects.entries()) {
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n \n')
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n'
  }
  const start = pdf.length
  pdf += 'xref\n0 ' + offsets.length + '\n' + offsets.join('') + 'trailer\n<< /Size ' + offsets.length
    + ' /Root ' + catalog + ' /Info ' + info + ' >>\nstartxref\n' + start + '\n%%EOF\n'
  return Buffer.from(pdf, 'latin1')
}

function wrap(value, size, width) {
  const lines = []
  for (const paragraph of clean(value).split('\n')) {
    const tokens = paragraph.match(/[A-Za-z0-9_./%+±-]+|./gu) || []
    let line = ''
    let used = 0
    for (const token of tokens) {
      const length = measure(token, size)
      if (used + length > width && line) {
        lines.push(line.trimEnd())
        line = ''
        used = 0
      }
      if (!line && token === ' ') continue
      if (length <= width) {
        line += token
        used += length
      } else {
        for (const char of token) {
          if (used + advance(char) * size > width && line) {
            lines.push(line)
            line = ''
            used = 0
          }
          line += char
          used += advance(char) * size
        }
      }
    }
    lines.push(line.trimEnd())
  }
  return lines
}

function ellipsis(value, width) {
  const text = clean(value).replace(/\n/g, ' ')
  if (measure(text, 9) <= width) return text
  return wrap(text, 9, width - 10)[0] + '…'
}

function buildPdf(spec, options = {}) {
  const geometry = pageGeometry(spec.page || {})
  const width = geometry.width / 20
  const height = geometry.height / 20
  const { margins } = geometry
  const left = Math.max(12, margins.left / 20)
  const top = Math.max(36, margins.top / 20)
  const bottom = height - Math.max(36, margins.bottom / 20)
  const span = width - left - Math.max(12, margins.right / 20)
  const available = bottom - top
  if (!Number.isFinite(span + available) || span < 120 || available < 120) {
    throw new Error('PDF 正文区域过小，请减小页边距或增大纸张')
  }
  const title = clean(spec.title)
  const author = clean(spec.author || options.author || 'iuniva')
  const pages = [[]]
  const chars = new Set()
  let commands = pages[0]
  let y = top

  function newPage() {
    if (pages.length >= 1000) throw new Error('PDF 超出 1000 页，请拆分报告')
    commands = []
    pages.push(commands)
    y = top
  }
  function ensure(space) {
    if (y > top && y + space > bottom) newPage()
  }
  function rect(x, start, w, h, color) {
    commands.push([rgb(color), 'rg', pt(x), pt(height - start - h), pt(w), pt(h), 're f'].join(' '))
  }
  function text(line, x, baseline, size, style = {}) {
    if (!line) return
    const color = rgb(style.color)
    const diff = (style.width || span) - measure(line, size)
    if (style.align === 'right') x += diff
    if (style.align === 'center') x += diff / 2
    const bold = style.bold ? color + ' RG ' + pt(size * 0.032) + ' w 2 Tr' : ''
    const spacing = style.align === 'justify' && diff > 0 && line.length > 1
      ? pt(Math.min(size * 0.2, diff / (line.length - 1))) : 0
    const body = ['q', color, 'rg BT', bold, spacing, 'Tc 1 0', style.italic ? 0.16 : 0, 1, pt(x), pt(height - baseline), 'Tm']
    for (const run of line.match(/[ -~\u00a0-\u00ff]+|[^ -~\u00a0-\u00ff]+/gu)) {
      const latin = LATIN.test(run)
      if (!latin) {
        for (const char of run) {
          if (char.length > 1 || /[\ud800-\udfff]/.test(char)) throw new Error('PDF 不支持扩展字符「' + char + '」，请改用常用中文字或符号')
          chars.add(char)
        }
      }
      const encoded = latin ? Buffer.from(run, 'latin1').toString('hex') : hex(run)
      body.push(latin ? '/F1' : '/F2', pt(size), 'Tf <' + encoded + '> Tj')
    }
    commands.push(body.join(' ') + ' ET Q')
  }

  function paragraph(value, style = {}) {
    const size = clamp(style.size, 8, 48, 11)
    const indent = style.indent || 0
    const width = span - indent - (style.italic ? size * 0.18 : 0)
    const lines = wrap(value, size, width)
    const step = size * (size >= 16 ? 1.4 : 1.65)
    const before = style.before || 0
    const after = style.after ?? 6
    const reserve = style.keepNext ? lines.length * step + after + style.keepNext : step * Math.min(lines.length, 2)
    ensure(Math.min(reserve + before, available))
    if (y !== top) y += before
    for (const [i, line] of lines.entries()) {
      if (i === lines.length - 2 && y + 2 * step > bottom && i >= 2) newPage()
      ensure(step)
      const baseline = y + step * 0.5 + size * 0.35
      if (!i && style.marker) {
        if (style.marker === 'bullet') rect(left + indent - 13, baseline - 6, 4, 4, ACCENT)
        else text(style.marker, left, baseline, size, { align: 'right', width: indent - 7, color: ACCENT, bold: true })
      }
      if (!i && style.bar) rect(left, y + 4, 3, step - 8, ACCENT)
      const align = style.align === 'justify' && i === lines.length - 1 ? 'left' : style.align
      text(line, left + indent, baseline, size, { ...style, align, width })
      y += step
    }
    y += after
  }

  function callout(block) {
    const caption = block.title ? wrap(block.title, 11, span - 28) : []
    const lines = block.text ? wrap(block.text, 10.5, span - 28) : []
    const all = caption.concat(lines)
    const full = all.length * 18 + 18
    ensure(full <= available ? full : 54)
    for (let offset = 0; offset < all.length;) {
      const n = Math.min(Math.floor((bottom - y - 18) / 18), all.length - offset)
      const h = n * 18 + 18
      rect(left, y, span, h, TINT)
      rect(left, y, 3, h, ACCENT)
      for (let i = 0; i < n; i++) {
        const bold = i + offset < caption.length
        text(all[offset + i], left + 14, y + 21 + i * 18, bold ? 11 : 10.5, { color: bold ? ACCENT : INK, bold })
      }
      y += h + 10
      offset += n
      if (offset < all.length) newPage()
    }
  }

  function table(block) {
    const rows = Array.isArray(block.rows) ? block.rows : []
    if (rows.some((row) => !Array.isArray(row))) throw new Error('PDF 表格的每个数据行都要使用数组')
    const headers = Array.isArray(block.headers) && block.headers.length ? block.headers : null
    const count = rows.reduce((n, row) => Math.max(n, row.length), headers?.length || 0)
    if (!count) return
    const size = count <= 6 ? 10 : 9
    const pad = count <= 6 ? 7 : 5
    const minWidth = size * 1.1 + 2 * pad
    if (count * minWidth > span) throw new Error('PDF 表格列数过多，请改用横向纸张、A3 或拆表')
    const numbers = new Set(Array.isArray(block.numericColumns) ? block.numericColumns.map(Number) : [])
    const manual = Array.isArray(block.widths) && block.widths.length === count
    const weights = Array.from({ length: count }, (_, col) => {
      if (manual) return clamp(block.widths[col], 0.05, 10000, 1)
      let width = Math.max(24, measure(clean(headers?.[col]), size))
      for (const row of rows) width = Math.max(width, measure(clean(row[col]), size))
      return Math.min(width, 160) + 2 * pad + 2
    })
    const sum = weights.reduce((total, w) => total + w, 0)
    const min = Math.min(...weights) * span / sum < minWidth ? minWidth : 0
    const widths = weights.map((weight) => min + weight / sum * (span - min * count))
    const step = size * 1.5
    const rowHeight = (n) => n * step + 10
    function layout(row) {
      const cells = widths.map((w, index) => wrap(row[index], size, w - pad * 2))
      return { cells, lines: Math.max(...cells.map((cell) => cell.length)) }
    }
    function rowPart(row, index, offset = 0, lines = row.lines) {
      const head = index === -1
      const h = rowHeight(lines)
      rect(left, y, span, h, head ? INK : index % 2 ? 'F2F6FA' : WHITE)
      let x = left
      row.cells.forEach((cell, col) => {
        const style = { width: widths[col] - 2 * pad, align: numbers.has(col) ? 'right' : 'left', bold: head, color: head ? WHITE : INK }
        const visible = cell.slice(offset, offset + lines)
        const start = y + 5 + ((lines - visible.length + 1) * step) / 2 + size * 0.35
        visible.forEach((line, i) => text(line, x + pad, start + i * step, size, style))
        x += widths[col]
      })
      y += h
      rect(left, y - 0.5, span, 0.5, RULE)
    }

    const head = headers ? layout(headers) : null
    const headHeight = head ? rowHeight(head.lines) : 0
    const caption = block.caption ? wrap(block.caption, 10, span) : []
    const startHeight = (caption.length ? caption.length * 16 + 5 : 0) + headHeight
    if (startHeight + (rows.length ? rowHeight(1) : 0) > available) {
      throw new Error('PDF 表格标题或表头过长，请缩短文字或增大纸张')
    }
    const first = rows.length ? rowHeight(layout(rows[0]).lines) : 0
    ensure(startHeight + (first > available - startHeight ? rowHeight(1) : first))
    for (const line of caption) {
      text(line, left, y + 11, 10, { color: MUTED, bold: true })
      y += 16
    }
    if (caption.length) y += 5
    if (head) rowPart(head, -1)
    function continuation() {
      newPage()
      if (head) rowPart(head, -1)
    }
    for (const [index, values] of rows.entries()) {
      const row = layout(values)
      const full = rowHeight(row.lines)
      if (index && y + full > bottom && full <= available - headHeight) continuation()
      for (let offset = 0; offset < row.lines;) {
        if (y + rowHeight(1) > bottom) continuation()
        const n = Math.min(Math.floor((bottom - y - 10) / step), row.lines - offset)
        rowPart(row, index, offset, n)
        offset += n
      }
    }
    y += 12
  }

  if (title) paragraph(title, { size: 24, bold: true, after: 5, keepNext: 22 })
  if (spec.subtitle) paragraph(spec.subtitle, { size: 12, color: MUTED, after: 13 })
  for (const raw of Array.isArray(spec.blocks) ? spec.blocks : []) {
    if (!raw) continue
    const block = typeof raw === 'string' ? { text: raw } : raw
    const type = block.type || 'paragraph'
    if (type === 'heading') {
      const level = Math.round(clamp(block.level, 1, 3, 1))
      paragraph(block.text, {
        size: [16, 14, 12][level - 1], bold: true, color: level === 1 ? INK : ACCENT,
        bar: level === 1, indent: level === 1 ? 11 : 0, before: 10, keepNext: 38,
      })
    } else if (type === 'paragraph' || type === 'text') {
      const { align, color, size, bold, italic } = block
      paragraph(block.text, { align, color, size, bold, italic })
    } else if (type === 'numbers' || type === 'bullets') {
      const levels = [0, 0, 0]
      for (const item of Array.isArray(block.items) ? block.items : []) {
        const level = Math.round(clamp(item?.level, 0, 2, 0))
        const value = typeof item === 'object' ? item?.text : item
        if (!clean(value).trim()) continue
        levels.fill(0, level + 1)
        const marker = type === 'numbers' ? ++levels[level] + '.' : 'bullet'
        const indent = level * 17 + Math.max(18, marker === 'bullet' ? 18 : measure(marker, 11) + 7)
        paragraph(value, { indent, marker, after: 3 })
      }
      y += 4
    } else if (type === 'callout') callout(block)
    else if (type === 'table') table(block)
    else if (type === 'pageBreak') newPage()
    else if (type === 'spacer') y += clamp(block.size, 0, 720, 120) / 20
    else throw new Error('PDF 不支持内容块「' + type + '」')
  }
  if (!pages.some((page) => page.length)) throw new Error('请提供 PDF 标题或正文内容')
  const header = spec.header ? ellipsis(spec.header, span) : ''
  const footer = spec.footer ? ellipsis(spec.footer, span - (spec.pageNumbers === false ? 0 : 70)) : ''
  pages.forEach((page, index) => {
    commands = page
    if (header) {
      text(header, left, top - 19, 9, { color: ACCENT, bold: true })
      rect(left, top - 11, span, 0.7, RULE)
    }
    if (footer || spec.pageNumbers !== false) rect(left, bottom + 9, span, 0.7, RULE)
    if (footer) text(footer, left, bottom + 24, 9, { color: MUTED })
    if (spec.pageNumbers !== false) {
      text((index + 1) + ' / ' + pages.length, left, bottom + 24, 9, { align: 'right', color: ACCENT, bold: true })
    }
  })
  return serialize(pages, width, height, title, author, chars)
}

module.exports = { buildPdf }
