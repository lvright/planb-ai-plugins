/**
 * 内置参考库的只读索引与检索实现。
 *
 * 页面画廊走这里的 JSON 检索，避免每次输入都启动子进程；模型侧 logo_library 的
 * search/summary 仍调用技能自带脚本，保留原文的模糊纠正与统计口径。
 */
import fs from 'node:fs'
import path from 'node:path'
import { InputError, LIBRARY_DIR, LIBRARY_SVG_DIR, isSafeBaseName } from './runner.js'

let catalogCache = null
let statsCache = null
const MAX_READ_SVG_BYTES = 180 * 1024

export function loadCatalog() {
  if (catalogCache) return catalogCache
  const file = path.join(LIBRARY_DIR, 'catalog.json')
  const raw = fs.readFileSync(file, 'utf8')
  const list = JSON.parse(raw)
  if (!Array.isArray(list)) throw new Error('参考库 catalog.json 格式无效')
  catalogCache = list
  return catalogCache
}

export function loadStats() {
  if (statsCache) return statsCache
  try {
    statsCache = JSON.parse(fs.readFileSync(path.join(LIBRARY_DIR, 'stats.json'), 'utf8'))
  } catch {
    statsCache = null
  }
  return statsCache
}

function countBy(list, pick) {
  const counts = new Map()
  for (const item of list) {
    for (const value of pick(item)) {
      if (!value) continue
      counts.set(value, (counts.get(value) || 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || String(a.value).localeCompare(String(b.value)))
}

export function listOptions() {
  const catalog = loadCatalog()
  return {
    count: catalog.length,
    stats: loadStats(),
    markTypes: countBy(catalog, (item) => [item.mark_type]),
    symbolTypes: countBy(catalog, (item) => [item.symbol_type]),
    industries: countBy(catalog, (item) => [item.industry]),
    colorFamilies: countBy(catalog, (item) => item.color_families || []),
    primaryFamilies: countBy(catalog, (item) => [item.primary_family]),
    aspects: countBy(catalog, (item) => [item.aspect_class]),
    typeStyles: countBy(catalog, (item) => [item.type_style]),
    cases: countBy(catalog, (item) => [item.case]),
    techniques: countBy(catalog, (item) => item.techniques || []),
    geometries: countBy(catalog, (item) => item.geometry || []),
    moods: countBy(catalog, (item) => (item.mood || []).map((mood) => String(mood).toLowerCase())).slice(0, 36),
  }
}

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function numberOrNull(value) {
  if (value === undefined || value === null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function normalizeFilters(input = {}) {
  return {
    query: text(input.query ?? input.q),
    type: text(input.type),
    symbolType: text(input.symbolType ?? input.symbol_type),
    technique: text(input.technique),
    geometry: text(input.geometry),
    industry: text(input.industry),
    color: text(input.color),
    primaryColor: text(input.primaryColor ?? input.primary_color),
    maxColors: numberOrNull(input.maxColors ?? input.max_colors),
    minColors: numberOrNull(input.minColors ?? input.min_colors),
    aspect: text(input.aspect),
    variant: text(input.variant),
    typeStyle: text(input.typeStyle ?? input.type_style),
    case: text(input.case),
    mood: text(input.mood).toLowerCase(),
    subject: text(input.subject).toLowerCase(),
    exemplary: input.exemplary === true || input.exemplary === 'true' || input.exemplary === 1,
    noGradient: input.noGradient === true || input.no_gradient === 'true' || input.noGradient === 1,
  }
}

function allTokens(value) {
  return text(value).split(',').map((part) => part.trim()).filter(Boolean)
}

export function matchesCatalog(item, filters) {
  if (filters.type && item.mark_type !== filters.type) return false
  if (filters.symbolType && item.symbol_type !== filters.symbolType) return false
  if (filters.technique && !allTokens(filters.technique).every((token) => (item.techniques || []).includes(token))) return false
  if (filters.geometry && !allTokens(filters.geometry).every((token) => (item.geometry || []).includes(token))) return false
  if (filters.industry && item.industry !== filters.industry) return false
  if (filters.color && !(item.color_families || []).includes(filters.color) && item.primary_family !== filters.color) return false
  if (filters.primaryColor && item.primary_family !== filters.primaryColor) return false
  if (filters.maxColors !== null && Number(item.n_colors ?? 99) > filters.maxColors) return false
  if (filters.minColors !== null && Number(item.n_colors ?? 0) < filters.minColors) return false
  if (filters.aspect && item.aspect_class !== filters.aspect) return false
  if (filters.variant && item.variant !== filters.variant) return false
  if (filters.typeStyle && item.type_style !== filters.typeStyle) return false
  if (filters.case && item.case !== filters.case) return false
  if (filters.mood && !(item.mood || []).map((value) => String(value).toLowerCase()).includes(filters.mood)) return false
  if (filters.exemplary && !item.exemplary) return false
  if (filters.noGradient && Number(item.gradients || 0) > 0) return false
  if (filters.subject && !String(item.subject || '').toLowerCase().includes(filters.subject)) return false
  if (filters.query) {
    const hay = [item.file, item.subject, item.note, ...(item.mood || [])].join(' ').toLowerCase()
    if (!filters.query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => hay.includes(word))) return false
  }
  return true
}

export function searchCatalog(input = {}) {
  const filters = normalizeFilters(input)
  const pageSize = Math.max(1, Math.min(48, Math.floor(Number(input.pageSize) || 24)))
  const page = Math.max(0, Math.floor(Number(input.page) || 0))
  const rows = loadCatalog().filter((item) => matchesCatalog(item, filters))
  rows.sort((a, b) => (Number(Boolean(a.exemplary)) === Number(Boolean(b.exemplary)) ? 0 : a.exemplary ? -1 : 1) || Number(a.anchors || 0) - Number(b.anchors || 0))
  const total = rows.length
  const start = page * pageSize
  return {
    total,
    page,
    pageSize,
    rows: rows.slice(start, start + pageSize),
    filters,
  }
}

export function findEntry(file) {
  const name = String(file || '').trim()
  if (!isSafeBaseName(name)) return null
  const catalog = loadCatalog()
  return catalog.find((item) => item.file === name) || null
}

export function readSvgFile(file) {
  const name = String(file || '').trim()
  if (!isSafeBaseName(name) || !name.toLowerCase().endsWith('.svg')) return null
  const entry = findEntry(name)
  if (!entry) return null
  const target = path.join(LIBRARY_SVG_DIR, name)
  if (!fs.existsSync(target)) return null
  const buffer = fs.readFileSync(target)
  return {
    file: name,
    entry,
    buffer,
    contentType: 'image/svg+xml; charset=utf-8',
  }
}

export function readEntry(file, includeSvg = true) {
  const entry = findEntry(file)
  if (!entry) throw new InputError('参考库中不存在该文件：' + String(file || '') + '。请先用 logo_library 搜索确认文件名。')
  const target = path.join(LIBRARY_SVG_DIR, entry.file)
  const result = { meta: entry, svg: '', truncated: false, bytes: entry.bytes || null }
  if (!includeSvg) return result
  try {
    const buffer = fs.readFileSync(target)
    result.bytes = buffer.length
    if (buffer.length > MAX_READ_SVG_BYTES) {
      result.svg = buffer.subarray(0, MAX_READ_SVG_BYTES).toString('utf8')
      result.truncated = true
    } else {
      result.svg = buffer.toString('utf8')
    }
  } catch {
    throw new InputError('读取参考 SVG 失败：' + entry.file)
  }
  return result
}
