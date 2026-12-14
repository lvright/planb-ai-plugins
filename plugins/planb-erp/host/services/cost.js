/**
 * 成本服务：生产成本归集、成本汇总与月度成本计算。
 *
 * 材料、人工、制造费用都从已过账凭证与工资表归集：
 * 材料 = 本期 5001 借方发生额扣除人工与制造费用结转后的余额；
 * 人工 = 工资表中生产成本科目的应发工资加单位承担的社保分摊；
 * 制造费用 = 本期 5101 结转到 5001 的金额；
 * 完工成本 = 本期 5001 贷方发生额，差额为期末在产品。
 */
import { all, get, nowStamp, round2, run, text, today, transaction } from './common.js'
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

function periodOf(value) {
  const period = text(value)
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('会计期间格式必须是 YYYY-MM。')
  return period
}

function currentPeriodOf(db) {
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  return company && company.current_period ? company.current_period : today().slice(0, 7)
}

function totalOf(db, sql, params) {
  const row = get(db, sql, params)
  return round2(row && row.n !== null && row.n !== undefined ? row.n : 0)
}

function payrollCostOf(db, period) {
  const row = get(db, `SELECT COALESCE(SUM(base_salary + bonus + allowance + overtime), 0) AS gross,
      COALESCE(SUM(CASE WHEN account_code = '5001' THEN base_salary + bonus + allowance + overtime ELSE 0 END), 0) AS production
    FROM payroll_lines WHERE period = ?`, [period])
  const gross = round2(row ? row.gross : 0)
  const production = round2(row ? row.production : 0)
  const employerSocial = round2(gross * 0.16)
  const productionSocial = gross > 0.004 ? round2(employerSocial * production / gross) : 0
  return { production, productionSocial, labor: round2(production + productionSocial) }
}

function costRow(db, period) {
  return get(db, 'SELECT * FROM cost_allocations WHERE period = ?', [period])
}

export function costSummary(store, query) {
  const db = store.requireDb()
  const period = periodOf(text(param(query, 'period'), currentPeriodOf(db)))
  const row = costRow(db, period)
  const base = {
    material_cost: round2(row ? row.material_cost : 0),
    labor_cost: round2(row ? row.labor_cost : 0),
    overhead_cost: round2(row ? row.overhead_cost : 0),
    total_cost: round2(row ? row.total_cost : 0),
    finished_cost: round2(row ? row.finished_cost : 0),
  }
  const wip = round2(Math.max(0, base.total_cost - base.finished_cost))
  const workOrders = all(db, `SELECT w.id, w.number, w.qty, w.completed_qty, w.status, w.workshop,
      m.code AS material_code, m.name AS material_name
    FROM work_orders w JOIN materials m ON m.id = w.material_id
    WHERE w.period = ? ORDER BY w.id`, [period])
  return {
    period,
    status: row ? row.status : 'empty',
    material_cost: base.material_cost,
    labor_cost: base.labor_cost,
    overhead_cost: base.overhead_cost,
    total_cost: base.total_cost,
    finished_cost: base.finished_cost,
    wip,
    work_orders: workOrders,
  }
}

export function costCollection(store, query) {
  const db = store.requireDb()
  const period = periodOf(text(param(query, 'period'), currentPeriodOf(db)))
  const rows = all(db, `SELECT v.id AS voucher_id, v.number, v.date, v.source, v.summary,
      ROUND(SUM(e.debit) - SUM(e.credit), 2) AS amount
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND e.account_code = '5001'
    GROUP BY v.id HAVING ABS(SUM(e.debit) - SUM(e.credit)) > 0.004
    ORDER BY v.date, v.id`, [period])
  const result = []
  let total = 0
  for (const row of rows) {
    const amount = round2(row.amount)
    total = round2(total + amount)
    result.push({
      source: text(row.summary) || text(row.source),
      account_code: '5001',
      account_name: '生产成本',
      amount,
      voucher_id: Number(row.voucher_id),
      number: row.number,
      date: row.date,
      voucher_source: row.source,
    })
  }
  return { period, rows: result, total }
}

export function calculateCost(store, input = {}) {
  const db = store.requireDb()
  const period = periodOf(input.period || currentPeriodOf(db))
  assertPeriodOpen(db, period)
  const debit = totalOf(db, `SELECT COALESCE(SUM(e.debit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND e.account_code = '5001'`, [period])
  const credit = totalOf(db, `SELECT COALESCE(SUM(e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND e.account_code = '5001'`, [period])
  const overhead = totalOf(db, `SELECT COALESCE(SUM(e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND e.account_code = '5101'`, [period])
  const payroll = payrollCostOf(db, period)
  const laborCost = payroll.labor
  const materialCost = round2(Math.max(0, debit - laborCost - overhead))
  const totalCost = round2(materialCost + laborCost + overhead)
  const finishedCost = round2(Math.min(credit, totalCost))
  const existing = costRow(db, period)
  transaction(db, () => {
    if (existing) {
      run(db, `UPDATE cost_allocations SET material_cost = ?, labor_cost = ?, overhead_cost = ?,
        total_cost = ?, finished_cost = ?, status = 'calculated' WHERE period = ?`, [
        materialCost, laborCost, overhead, totalCost, finishedCost, period,
      ])
    } else {
      run(db, `INSERT INTO cost_allocations
        (period, material_cost, labor_cost, overhead_cost, total_cost, finished_cost, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'calculated', ?)`, [
        period, materialCost, laborCost, overhead, totalCost, finishedCost, nowStamp(),
      ])
    }
  })
  store.audit('cost.calculate', 'cost', period, JSON.stringify({ materialCost, laborCost, overhead, totalCost, finishedCost }))
  return { row: costRow(db, period) }
}
