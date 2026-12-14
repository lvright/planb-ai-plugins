/**
 * 注塑模具 P5 供应商标准件 STEP 目录读取与匹配
 *
 * 目录由企业/供应商维护为 index.json + STEP 文件；本模块只读索引、校验路径与元数据，
 * 不做几何重建。解析结果供 BOM/报告引用，STEP 几何由装配端按 vendorStep 导入。
 */
import fs from 'node:fs'
import path from 'node:path'

const SCHEMA = 'planb-injection-mold/vendor-catalog/v1'
const MAX_STEP_BYTES = 80 * 1024 * 1024

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function normalizeEntry(raw, baseDir, index) {
  const entry = object(raw)
  const step = text(entry.step)
  const normalized = {
    code: text(entry.code, 'VC-' + String(index + 1).padStart(3, '0')),
    name: text(entry.name),
    category: text(entry.category, 'other'),
    supplier: text(entry.supplier),
    standard: text(entry.standard),
    spec: text(entry.spec),
    material: text(entry.material),
    hardness: text(entry.hardness),
    fit: text(entry.fit),
    tolerance: text(entry.tolerance),
    dataQuality: 'vendor',
    stepPath: '',
    stepBytes: 0,
  }
  for (const key of ['diameterMm', 'lengthMm', 'widthMm', 'heightMm', 'thicknessMm']) {
    if (entry[key] !== undefined) normalized[key] = number(entry[key])
  }
  if (step) {
    const absolute = path.resolve(baseDir, step)
    if (absolute !== baseDir && !absolute.startsWith(baseDir + path.sep)) {
      throw new Error('目录条目 ' + normalized.code + ' 的 STEP 路径越出目录：' + step)
    }
    if (!/\.(step|stp)$/i.test(absolute)) {
      throw new Error('目录条目 ' + normalized.code + ' 的 STEP 不是 .step/.stp：' + step)
    }
    if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) {
      throw new Error('目录条目 ' + normalized.code + ' 的 STEP 不存在：' + step)
    }
    const bytes = fs.statSync(absolute).size
    if (bytes > MAX_STEP_BYTES) {
      throw new Error('目录条目 ' + normalized.code + ' 的 STEP 超过 80 MB：' + step)
    }
    normalized.stepPath = absolute
    normalized.stepBytes = bytes
  }
  return normalized
}

export function loadVendorCatalog(indexPath, options = {}) {
  const configured = text(indexPath)
  if (!configured) {
    return { schema: SCHEMA, loaded: false, entries: [], warnings: [] }
  }
  const indexFile = path.resolve(configured)
  if (!fs.existsSync(indexFile) || !fs.statSync(indexFile).isFile()) {
    return { schema: SCHEMA, loaded: false, entries: [], warnings: ['供应商目录索引不存在：' + indexFile] }
  }
  const raw = JSON.parse(fs.readFileSync(indexFile, 'utf8'))
  if (text(raw.schema) !== SCHEMA) {
    throw new Error('供应商目录 schema 不匹配，期望 ' + SCHEMA + '，实际 ' + text(raw.schema, '空'))
  }
  const baseDir = path.dirname(indexFile)
  const entries = []
  const warnings = []
  for (const [index, item] of array(raw.entries).entries()) {
    try {
      entries.push(normalizeEntry(item, baseDir, index))
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : String(error))
    }
  }
  return {
    schema: SCHEMA,
    loaded: true,
    indexFile,
    supplier: text(raw.supplier),
    entries,
    warnings,
    catalogName: text(raw.name, path.basename(baseDir)),
    maxStepBytes: MAX_STEP_BYTES,
  }
}

function scoreEntry(entry, query) {
  let score = 0
  const code = text(query.code)
  const spec = text(query.spec)
  const category = text(query.category)
  if (category && entry.category !== category) return Infinity
  if (code && entry.code === code) score -= 1000
  if (spec && entry.spec === spec) score -= 500
  if (entry.stepPath) score -= 20
  for (const key of ['diameterMm', 'lengthMm', 'widthMm', 'heightMm', 'thicknessMm']) {
    const target = query[key]
    if (target === undefined || entry[key] === undefined) continue
    score += Math.abs(number(target) - number(entry[key]))
  }
  return score
}

export function findVendorPart(catalog, query = {}) {
  if (!catalog || !array(catalog.entries).length) return null
  let best = null
  let bestScore = Infinity
  for (const entry of catalog.entries) {
    const score = scoreEntry(entry, query)
    if (score < bestScore) {
      bestScore = score
      best = entry
    }
  }
  return Number.isFinite(bestScore) && bestScore < 1e6 ? best : null
}

export function enrichStandardParts(parts, catalog) {
  const rows = array(parts)
  if (!catalog || !array(catalog.entries).length) return { rows, matched: 0, unmatched: rows.length }
  let matched = 0
  const result = rows.map((raw) => {
    const part = { ...object(raw) }
    const vendor = findVendorPart(catalog, {
      code: text(part.code, text(part.standardCode)),
      spec: text(part.spec),
      category: text(part.category),
      diameterMm: part.diameterMm,
      lengthMm: part.lengthMm,
    })
    if (!vendor) return part
    matched += 1
    return {
      ...part,
      vendor: vendor.supplier,
      vendorCode: vendor.code,
      vendorStep: vendor.stepPath,
      vendorStandard: vendor.standard,
      dataQuality: 'vendor',
      source: 'vendor-step',
      vendorStepBytes: vendor.stepBytes,
    }
  })
  return { rows: result, matched, unmatched: rows.length - matched }
}

export function summarizeVendorCatalog(catalog) {
  if (!catalog || !catalog.loaded) {
    return { loaded: false, entries: 0, withStep: 0, warnings: array(catalog && catalog.warnings).length }
  }
  return {
    loaded: true,
    catalogName: catalog.catalogName,
    supplier: catalog.supplier,
    entries: array(catalog.entries).length,
    withStep: array(catalog.entries).filter((entry) => entry.stepPath).length,
    warnings: array(catalog.warnings).length,
  }
}
