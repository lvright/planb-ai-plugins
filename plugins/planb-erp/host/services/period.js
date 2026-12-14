/**
 * 会计期间辅助：建期、查期、下一期与当前期间。
 *
 * 结账/反结账的业务校验放在 closing 服务里；这里只处理期间本身。
 */
import { addPeriod, get, periodEnd, periodStart, run } from './common.js'

export function listPeriods(db) {
  return db.prepare('SELECT * FROM periods ORDER BY year, month').all().map((row) => ({
    ...row,
    period: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年第 ' + row.month + ' 期',
  }))
}

export function periodOf(db, year, month) {
  return get(db, 'SELECT * FROM periods WHERE year = ? AND month = ?', [Number(year), Number(month)])
}

export function ensurePeriod(db, year, month) {
  const existing = periodOf(db, year, month)
  if (existing) return existing
  const period = String(year) + '-' + String(month).padStart(2, '0')
  run(db, 'INSERT INTO periods (year, month, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)', [
    Number(year), Number(month), periodStart(period), periodEnd(period), 'open',
  ])
  return periodOf(db, year, month)
}

export function currentPeriodOf(db) {
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  return company ? company.current_period : ''
}

export function ensureNextPeriod(db, period) {
  const next = addPeriod(period, 1)
  return ensurePeriod(db, Number(next.slice(0, 4)), Number(next.slice(5, 7)))
}
