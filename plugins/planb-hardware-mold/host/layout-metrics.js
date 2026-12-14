/**
 * 图纸文本度量：读取 planb-cadquery 导出的共享字宽表（P1）
 *
 * 各插件不再各自用 0.56/0.95 估算字宽：同一份 widths.json、同一套换行/裁切/缩字号下限。
 * 找不到共享表时退回保守估算并标记 estimated，保证插件单独安装仍能出图。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const MIN_FONT_MM = 1.8
const FALLBACK = {
  cjk: 1.0,
  fallback: 0.56,
  lineSpacing: 1.6,
  boldFactor: 1.04,
  ascii: {},
}

let cached = null

function findWidthsFile() {
  let cursor = HERE
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = path.join(cursor, 'planb-cadquery', 'host', 'drawing', 'layout', 'widths.json')
    if (fs.existsSync(candidate)) return candidate
    const parent = path.dirname(cursor)
    if (parent === cursor) break
    cursor = parent
  }
  return ''
}

export function loadLayoutWidths() {
  if (cached) return cached
  const file = findWidthsFile()
  if (!file) {
    cached = { ...FALLBACK, ascii: {}, file: '', estimated: true }
    return cached
  }
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    cached = {
      ...FALLBACK,
      ...data,
      ascii: data.ascii && typeof data.ascii === 'object' ? data.ascii : {},
      file,
      estimated: Boolean(data.estimated),
    }
  } catch {
    cached = { ...FALLBACK, ascii: {}, file: '', estimated: true }
  }
  return cached
}

/** 供验收脚本读取：共享表路径、字体、是否退回估算、ASCII 字符数 */
export function layoutMetricsInfo() {
  const table = loadLayoutWidths()
  return {
    file: table.file,
    font: table.font || 'fallback',
    estimated: Boolean(table.estimated),
    asciiChars: Object.keys(table.ascii).length,
    cjk: Number(table.cjk),
    lineSpacing: Number(table.lineSpacing),
  }
}

function advanceOf(char) {
  const table = loadLayoutWidths()
  const code = char.codePointAt(0)
  if (code < 128) {
    const value = table.ascii[String(code)]
    if (Number.isFinite(Number(value))) return Number(value)
    return Number(table.fallback)
  }
  return Number(table.cjk)
}

export function textWidth(value, size) {
  const text = String(value == null ? '' : value)
  const height = Number.isFinite(Number(size)) ? Number(size) : 2.5
  let units = 0
  for (const char of text) units += advanceOf(char)
  return units * height
}

export function fitTextSize(value, maxWidth, baseSize, minSize = MIN_FONT_MM) {
  const base = Number.isFinite(Number(baseSize)) ? Number(baseSize) : 2.5
  const width = textWidth(value, base)
  if (!(width > 0) || !(Number(maxWidth) > 0)) return base
  const fitted = base * Number(maxWidth) / width
  return Math.max(minSize, Math.min(base, fitted))
}

export function clipText(value, maxWidth, size, ellipsis = '…') {
  const text = String(value == null ? '' : value)
  const limit = Number(maxWidth)
  if (!(limit > 0)) return ''
  if (textWidth(text, size) <= limit) return text
  if (textWidth(ellipsis, size) > limit) return ''
  let result = ''
  for (const char of text) {
    if (textWidth(result + char + ellipsis, size) > limit) break
    result += char
  }
  return result ? result + ellipsis : ''
}

export function wrapText(value, maxWidth, size) {
  const text = String(value == null ? '' : value)
  const limit = Number(maxWidth)
  const lines = []
  let current = ''
  let width = 0
  for (const char of text) {
    if (char === '\n') {
      lines.push(current)
      current = ''
      width = 0
      continue
    }
    const charWidth = advanceOf(char) * Number(size)
    if (current && width + charWidth > limit) {
      lines.push(current)
      current = ''
      width = 0
    }
    current += char
    width += charWidth
  }
  if (current || lines.length === 0) lines.push(current)
  return lines
}

/** 供出图器在诊断信息里说明当前宽度来源 */
export function layoutMetricsNote() {
  const info = layoutMetricsInfo()
  return info.estimated
    ? '文本宽度退回保守估算（未找到 planb-cadquery 共享字宽表）'
    : '文本宽度来自共享字宽表（' + (info.font || 'unknown') + '）'
}
