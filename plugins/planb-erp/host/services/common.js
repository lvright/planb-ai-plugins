/**
 * 通用工具：金额、日期、会计期间、单号与 SQL 辅助。
 *
 * 金额在写入与汇总边界统一 round2；日期用本地时区 YYYY-MM-DD，
 * 期间用 YYYY-MM，避免跨时区导致"本月"漂移。
 */
const statementCache = new WeakMap()

export function round2(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.round((number + Number.EPSILON) * 100) / 100
}

export function num(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

export function int(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback
  const number = Number(value)
  return Number.isFinite(number) ? Math.trunc(number) : fallback
}

export function text(value, fallback = '') {
  if (value === null || value === undefined) return fallback
  const result = String(value).trim()
  return result || fallback
}

export function bool(value, fallback = false) {
  if (value === true || value === 1 || value === '1' || value === 'true') return true
  if (value === false || value === 0 || value === '0' || value === 'false') return false
  return fallback
}

export function pad(value, length = 2) {
  let result = String(Math.trunc(Math.abs(num(value))))
  while (result.length < length) result = '0' + result
  return result
}

export function nowStamp() {
  const date = new Date()
  return fmtDateTime(date)
}

export function fmtDateTime(date) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
}

export function today() {
  const d = new Date()
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

export function currentPeriod() {
  const d = new Date()
  return d.getFullYear() + '-' + pad(d.getMonth() + 1)
}

export function periodOfDate(value) {
  const date = text(value)
  if (/^\d{4}-\d{2}/.test(date)) return date.slice(0, 7)
  return currentPeriod()
}

export function periodStart(period) {
  return text(period).slice(0, 7) + '-01'
}

export function periodEnd(period) {
  const p = text(period).slice(0, 7)
  const year = Number(p.slice(0, 4))
  const month = Number(p.slice(5, 7))
  if (!year || !month) return periodStart(p)
  const last = new Date(year, month, 0)
  return year + '-' + pad(month) + '-' + pad(last.getDate())
}

export function addDays(date, days) {
  const d = new Date(text(date) + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return text(date)
  d.setDate(d.getDate() + int(days))
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

export function daysBetween(from, to) {
  const a = new Date(text(from) + 'T00:00:00')
  const b = new Date(text(to) + 'T00:00:00')
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

export function addPeriod(period, delta) {
  const p = text(period).slice(0, 7)
  let year = Number(p.slice(0, 4))
  let month = Number(p.slice(5, 7))
  if (!year || !month) return currentPeriod()
  month += int(delta)
  while (month > 12) { month -= 12; year += 1 }
  while (month < 1) { month += 12; year -= 1 }
  return year + '-' + pad(month)
}

export function periodList(start, end) {
  const result = []
  let cursor = text(start).slice(0, 7)
  const stop = text(end).slice(0, 7)
  for (let guard = 0; guard < 240; guard += 1) {
    result.push(cursor)
    if (!stop || cursor >= stop) break
    cursor = addPeriod(cursor, 1)
  }
  return result
}

export function periodLabel(period) {
  const p = text(period).slice(0, 7)
  if (!/^\d{4}-\d{2}$/.test(p)) return p
  return p.slice(0, 4) + ' 年 ' + Number(p.slice(5, 7)) + ' 期'
}

export function periodYear(period) {
  const p = text(period).slice(0, 7)
  return Number(p.slice(0, 4)) || new Date().getFullYear()
}

/** 生成业务单号：前缀-期间-四位流水，按前缀与期间独立递增。 */
export function nextNumber(db, prefix, period) {
  const key = text(prefix, 'DOC') + ':' + text(period)
  const row = get(db, 'SELECT period, value FROM doc_sequences WHERE prefix = ?', [key])
  const value = row && row.period === text(period) ? int(row.value) + 1 : 1
  run(db, 'INSERT INTO doc_sequences (prefix, period, value) VALUES (?, ?, ?) ON CONFLICT(prefix) DO UPDATE SET period = excluded.period, value = excluded.value', [key, text(period), value])
  return text(prefix, 'DOC') + '-' + text(period).replace('-', '') + '-' + pad(value, 4)
}

/**
 * 生成业务单号：前缀-期间-四位流水。
 * 演示数据里的单据号是预置的、没有登记 doc_sequences，首次取号时先按现有最大流水对齐，
 * 避免新单号与演示单据重号。
 */
export function nextDocumentNumber(db, table, prefix, period) {
  const key = text(prefix, 'DOC') + ':' + text(period)
  const sequence = get(db, 'SELECT period, value FROM doc_sequences WHERE prefix = ?', [key])
  if (!sequence || sequence.period !== text(period)) {
    const stem = text(prefix, 'DOC') + '-' + text(period).replace('-', '') + '-'
    let max = 0
    for (const row of all(db, 'SELECT number FROM ' + table + ' WHERE number LIKE ?', [stem + '%'])) {
      const suffix = String(row.number).slice(stem.length)
      if (/^\d+$/.test(suffix)) max = Math.max(max, Number(suffix))
    }
    if (max > 0) {
      run(db, 'INSERT INTO doc_sequences (prefix, period, value) VALUES (?, ?, ?) ON CONFLICT(prefix) DO UPDATE SET period = excluded.period, value = excluded.value', [key, text(period), max])
    }
  }
  return nextNumber(db, prefix, period)
}

/** 凭证号按期间 + 凭证字独立编号，例如 记-0001。 */
export function nextVoucherNumber(db, period, typeCode) {
  const code = text(typeCode, '记')
  const key = 'voucher:' + text(period) + ':' + code
  const row = get(db, 'SELECT period, value FROM doc_sequences WHERE prefix = ?', [key])
  let value = row && row.period === text(period) ? int(row.value) + 1 : 1
  let number = code + '-' + pad(value, 4)
  // 演示数据或历史导入可能绕过流水表写入凭证号，这里向前找空号，避免唯一键冲突。
  for (let guard = 0; guard < 1000; guard += 1) {
    const exists = get(db, 'SELECT id FROM vouchers WHERE period = ? AND number = ?', [text(period), number])
    if (!exists) break
    value += 1
    number = code + '-' + pad(value, 4)
  }
  run(db, 'INSERT INTO doc_sequences (prefix, period, value) VALUES (?, ?, ?) ON CONFLICT(prefix) DO UPDATE SET period = excluded.period, value = excluded.value', [key, text(period), value])
  return number
}

export function parseJson(value, fallback) {
  try {
    const parsed = JSON.parse(String(value ?? ''))
    return parsed === null || parsed === undefined ? fallback : parsed
  } catch {
    return fallback
  }
}

export function paged(rows, total, page, pageSize) {
  return {
    rows: Array.isArray(rows) ? rows : [],
    total: int(total),
    page: Math.max(1, int(page, 1)),
    pageSize: Math.max(1, int(pageSize, 20)),
  }
}

export function pagerOf(query) {
  const page = Math.max(1, int(query.get('page'), 1))
  const pageSize = Math.min(500, Math.max(1, int(query.get('pageSize'), 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

export function likeOf(value) {
  return '%' + String(value || '') + '%'
}

function statementsOf(db) {
  let cache = statementCache.get(db)
  if (!cache) {
    cache = new Map()
    statementCache.set(db, cache)
  }
  return cache
}

function prepare(db, sql) {
  const cache = statementsOf(db)
  let statement = cache.get(sql)
  if (!statement) {
    statement = db.prepare(sql)
    if (cache.size > 400) cache.clear()
    cache.set(sql, statement)
  }
  return statement
}

export function all(db, sql, params = []) {
  return prepare(db, sql).all(...params)
}

export function get(db, sql, params = []) {
  return prepare(db, sql).get(...params) || null
}

export function run(db, sql, params = []) {
  return prepare(db, sql).run(...params)
}

export function exec(db, sql) {
  db.exec(sql)
}

export function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    try { db.exec('ROLLBACK') } catch { /* 回滚失败时保留原始错误 */ }
    throw error
  }
}

export function countOf(db, sql, params = []) {
  const row = get(db, sql, params)
  if (!row) return 0
  const value = Object.values(row)[0]
  return int(value)
}

export function uniqList(list, key) {
  const seen = new Set()
  const result = []
  for (const item of Array.isArray(list) ? list : []) {
    const id = key ? item && item[key] : item
    if (id === undefined || id === null || seen.has(id)) continue
    seen.add(id)
    result.push(item)
  }
  return result
}

export function clamp(value, min, max) {
  const number = num(value, min)
  return number < min ? min : number > max ? max : number
}
