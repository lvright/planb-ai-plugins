/**
 * 预算服务：月度费用预算、执行率与部门归集分析。
 *
 * 预算按 年 + 期间 + 部门 + 科目 唯一；实际发生额从已过账凭证分录按
 * 科目前四位（如 6601、6602、6604、6403）和部门归集，部门为空表示
 * 全公司口径。执行率与剩余额度在返回时实时计算，不落库。
 */
import { all, get, int, round2, run, text } from './common.js'
import { assertPeriodOpen } from './voucher.js'

function param(query, name) {
  if (!query) return ''
  if (typeof query.get === 'function') {
    const value = query.get(name)
    return value === null || value === undefined ? '' : String(value)
  }
  const value = query[name]
  return value === null || value === undefined ? '' : String(value)
}

function currentYearOf(db) {
  const company = get(db, 'SELECT fiscal_year FROM company WHERE id = 1')
  return company && company.fiscal_year ? Number(company.fiscal_year) : new Date().getFullYear()
}

function yearOf(value, db) {
  const year = int(value, 0)
  if (year >= 2000 && year <= 2100) return year
  return currentYearOf(db)
}

function periodOf(value) {
  const period = text(value)
  if (!period) return ''
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('会计期间格式必须是 YYYY-MM。')
  return period
}

function departmentKey(value) {
  if (value === null || value === undefined || value === '') return ''
  return String(Number(value))
}

/** 汇总已过账凭证：按期间、科目、部门归集费用发生额。 */
function actualData(db, year, period) {
  const clause = period ? 'v.period = ?' : 'v.period LIKE ?'
  const params = period ? [period] : [year + '-%']
  const rows = all(db, `SELECT v.period, e.account_code, e.department_id,
      ROUND(SUM(e.debit - e.credit), 2) AS amount
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND ` + clause + `
    GROUP BY v.period, e.account_code, e.department_id`, params)
  const exactAll = new Map()
  const exactDept = new Map()
  const prefixAll = new Map()
  const prefixDept = new Map()
  for (const row of rows) {
    const periodKey = row.period
    const account = text(row.account_code)
    const dept = departmentKey(row.department_id)
    const prefix = account.slice(0, 4)
    const amount = round2(row.amount)
    exactAll.set(periodKey + '|' + account, round2((exactAll.get(periodKey + '|' + account) || 0) + amount))
    prefixAll.set(periodKey + '|' + prefix, round2((prefixAll.get(periodKey + '|' + prefix) || 0) + amount))
    if (dept) {
      exactDept.set(periodKey + '|' + account + '|' + dept, round2((exactDept.get(periodKey + '|' + account + '|' + dept) || 0) + amount))
      prefixDept.set(periodKey + '|' + prefix + '|' + dept, round2((prefixDept.get(periodKey + '|' + prefix + '|' + dept) || 0) + amount))
    }
  }
  return { exactAll, exactDept, prefixAll, prefixDept }
}

function actualOf(maps, budgetRow) {
  const periodKey = text(budgetRow.period)
  const account = text(budgetRow.account_code)
  const dept = departmentKey(budgetRow.department_id)
  if (account.length > 4) {
    if (dept) return maps.exactDept.get(periodKey + '|' + account + '|' + dept) || 0
    return maps.exactAll.get(periodKey + '|' + account) || 0
  }
  if (dept) {
    return maps.prefixDept.get(periodKey + '|' + account + '|' + dept)
      || maps.exactDept.get(periodKey + '|' + account + '|' + dept) || 0
  }
  return maps.prefixAll.get(periodKey + '|' + account) || 0
}

function decorate(row, actual) {
  const amount = round2(row.amount)
  const used = round2(actual)
  const ratio = amount > 0.004 ? round2(used / amount * 100) : 0
  return {
    ...row,
    amount,
    actual: used,
    rate: ratio,
    remaining: round2(amount - used),
    variance: round2(used - amount),
    over: used > amount + 0.004,
  }
}

function budgetWhere(query, db) {
  const year = yearOf(param(query, 'year'), db)
  const period = periodOf(param(query, 'period'))
  const departmentId = int(param(query, 'departmentId'))
  const clauses = ['b.year = ?']
  const params = [year]
  if (period) { clauses.push('b.period = ?'); params.push(period) }
  if (departmentId) { clauses.push('b.department_id = ?'); params.push(departmentId) }
  return { year, period, departmentId, where: ' WHERE ' + clauses.join(' AND '), params }
}

function loadBudgetRows(store, query) {
  const db = store.requireDb()
  const filter = budgetWhere(query, db)
  const rows = all(db, `SELECT b.*, d.name AS department_name, a.name AS account_name
    FROM budgets b LEFT JOIN departments d ON d.id = b.department_id
    LEFT JOIN accounts a ON a.code = b.account_code` + filter.where
    + ' ORDER BY b.period, b.department_id, b.account_code', filter.params)
  const maps = actualData(db, filter.year, filter.period)
  const result = rows.map((row) => decorate(row, actualOf(maps, row)))
  return { year: filter.year, period: filter.period, rows: result }
}

function summarize(rows) {
  const summary = { amount: 0, actual: 0, remaining: 0, rate: 0, count: rows.length, over: 0 }
  for (const row of rows) {
    summary.amount = round2(summary.amount + Number(row.amount))
    summary.actual = round2(summary.actual + Number(row.actual))
    summary.remaining = round2(summary.remaining + Number(row.remaining))
    if (row.over) summary.over += 1
  }
  summary.rate = summary.amount > 0.004 ? round2(summary.actual / summary.amount * 100) : 0
  return summary
}

export function listBudgets(store, query) {
  const loaded = loadBudgetRows(store, query)
  return { year: loaded.year, period: loaded.period, rows: loaded.rows, summary: summarize(loaded.rows) }
}

export function budgetExecution(store, query) {
  const loaded = loadBudgetRows(store, query)
  return {
    year: loaded.year,
    period: loaded.period,
    rows: loaded.rows,
    summary: { ...summarize(loaded.rows), variance: round2(loaded.rows.reduce((sum, row) => round2(sum + Number(row.variance)), 0)) },
  }
}

function budgetRowOf(store, id) {
  const db = store.requireDb()
  const row = get(db, `SELECT b.*, d.name AS department_name, a.name AS account_name
    FROM budgets b LEFT JOIN departments d ON d.id = b.department_id
    LEFT JOIN accounts a ON a.code = b.account_code WHERE b.id = ?`, [Number(id)])
  if (!row) throw new Error('预算记录不存在。')
  return decorate(row, actualOf(actualData(db, Number(row.year), text(row.period)), row))
}

export function saveBudget(store, input = {}) {
  const db = store.requireDb()
  const period = periodOf(input.period)
  if (!period) throw new Error('请选择预算期间。')
  assertPeriodOpen(db, period)
  const year = int(input.year, 0) || Number(period.slice(0, 4))
  if (year !== Number(period.slice(0, 4))) throw new Error('预算年度与期间不一致。')
  const accountCode = text(input.account_code)
  if (!accountCode) throw new Error('请选择预算科目。')
  const account = get(db, 'SELECT * FROM accounts WHERE code = ?', [accountCode])
  if (!account) throw new Error('预算科目不存在：' + accountCode)
  const departmentId = int(input.department_id) || null
  if (departmentId && !get(db, 'SELECT id FROM departments WHERE id = ?', [departmentId])) {
    throw new Error('预算部门不存在。')
  }
  const amount = round2(input.amount)
  if (amount < 0) throw new Error('预算金额不能为负数。')
  const control = text(input.control, 'warn')
  if (!['warn', 'stop', 'none'].includes(control)) throw new Error('预算控制方式只能是提示、控制或不管控。')
  const remark = text(input.remark)
  const existing = get(db, `SELECT * FROM budgets WHERE year = ? AND period = ? AND account_code = ?
    AND department_id IS ?`, [year, period, accountCode, departmentId])
  let id = existing ? Number(existing.id) : 0
  if (existing) {
    run(db, 'UPDATE budgets SET amount = ?, control = ?, remark = ? WHERE id = ?', [amount, control, remark, id])
  } else {
    const inserted = run(db, `INSERT INTO budgets (year, period, department_id, account_code, amount, control, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?)`, [year, period, departmentId, accountCode, amount, control, remark])
    id = Number(inserted.lastInsertRowid)
  }
  store.audit('budget.save', 'budget', String(id), JSON.stringify({ period, accountCode, amount, control }))
  return { row: budgetRowOf(store, id) }
}

export function deleteBudget(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM budgets WHERE id = ?', [Number(id)])
  if (!row) throw new Error('预算记录不存在。')
  assertPeriodOpen(db, text(row.period))
  run(db, 'DELETE FROM budgets WHERE id = ?', [Number(id)])
  store.audit('budget.delete', 'budget', String(id), '')
  return { deleted: true, id: Number(id) }
}
