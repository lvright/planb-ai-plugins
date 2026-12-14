/**
 * 报表扩展服务：收发存汇总与辅助核算余额表。
 *
 * 两个报表都只读：收发存汇总从 inventory_movements 复算物料 + 仓库的期初、
 * 本期收发与期末，辅助核算余额表只统计已过账凭证分录并 join 主数据名称。
 * 金额与数量统一 round2；期间缺省取公司当前期间，格式非法时抛中文原因。
 */
import { all, int, round2, text } from './common.js'
import { currentPeriodOf } from './period.js'
import { normalizePeriod } from './ledger.js'

/** 辅助核算维度：entry 字段、主数据表与名称列一一对应。 */
const DIMENSION_SPECS = {
  department: { field: 'department_id', table: 'departments', label: '部门' },
  customer: { field: 'customer_id', table: 'customers', label: '客户' },
  supplier: { field: 'supplier_id', table: 'suppliers', label: '供应商' },
  project: { field: 'project_id', table: 'projects', label: '项目' },
  employee: { field: 'employee_id', table: 'employees', label: '员工' },
}

const DIMENSION_LABELS = Object.keys(DIMENSION_SPECS).map((key) => DIMENSION_SPECS[key].label).join('、')

function periodOfRequest(db, value) {
  const input = text(value)
  const period = input || text(currentPeriodOf(db))
  if (!period) throw new Error('公司当前会计期间未设置，请先在系统设置中维护。')
  return normalizePeriod(period)
}

function metricSumsOf(rows) {
  const totals = {
    opening_qty: 0, opening_amount: 0, in_qty: 0, in_amount: 0,
    out_qty: 0, out_amount: 0, closing_qty: 0, closing_amount: 0,
  }
  for (const row of rows) {
    for (const key of Object.keys(totals)) totals[key] = round2(totals[key] + row[key])
  }
  // 合计期末由合计期初 + 本期入 - 本期出重算，保证总计行与列公式一致
  totals.closing_qty = round2(totals.opening_qty + totals.in_qty - totals.out_qty)
  totals.closing_amount = round2(totals.opening_amount + totals.in_amount - totals.out_amount)
  return totals
}

/**
 * 收发存汇总：按物料 + 仓库汇总期初数量/金额、本期入库、本期出库与期末。
 *
 * 期初取目标期间之前的库存流水正负合计，本期入库取 qty>0 的流水、出库取
 * qty<0 的绝对数量与金额；期末 = 期初 + 入 - 出。只返回目标期间及之前存在
 * 流水的物料 + 仓库组合，查询期间在全部流水之前时返回空行与零合计。
 */
export function inventorySummary(store, query = {}) {
  const db = store.requireDb()
  const period = periodOfRequest(db, query.period)
  const warehouseId = int(query.warehouseId)
  const category = text(query.category)
  const keyword = text(query.q)
  const clauses = ['mv.period <= ?']
  const params = [
    period, period, period, period, period, period,
    period,
  ]
  if (warehouseId > 0) {
    clauses.push('mv.warehouse_id = ?')
    params.push(warehouseId)
  }
  if (category) {
    clauses.push('m.category = ?')
    params.push(category)
  }
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(m.code LIKE ? OR m.name LIKE ? OR m.spec LIKE ?)')
    params.push(like, like, like)
  }
  const rows = all(db, `SELECT m.id AS material_id, m.code, m.name, m.spec, m.unit, m.category,
      w.id AS warehouse_id, w.name AS warehouse_name,
      COALESCE(SUM(CASE WHEN mv.period < ? THEN mv.qty ELSE 0 END), 0) AS opening_qty,
      COALESCE(SUM(CASE WHEN mv.period < ? THEN mv.amount ELSE 0 END), 0) AS opening_amount,
      COALESCE(SUM(CASE WHEN mv.period = ? AND mv.qty > 0 THEN mv.qty ELSE 0 END), 0) AS in_qty,
      COALESCE(SUM(CASE WHEN mv.period = ? AND mv.qty > 0 THEN mv.amount ELSE 0 END), 0) AS in_amount,
      COALESCE(SUM(CASE WHEN mv.period = ? AND mv.qty < 0 THEN -mv.qty ELSE 0 END), 0) AS out_qty,
      COALESCE(SUM(CASE WHEN mv.period = ? AND mv.qty < 0 THEN -mv.amount ELSE 0 END), 0) AS out_amount
    FROM inventory_movements mv
    JOIN materials m ON m.id = mv.material_id
    JOIN warehouses w ON w.id = mv.warehouse_id
    WHERE ${clauses.join(' AND ')}
    GROUP BY mv.material_id, mv.warehouse_id
    ORDER BY m.code, mv.warehouse_id`, params)
  const result = rows.map((row) => {
    const openingQty = round2(row.opening_qty)
    const openingAmount = round2(row.opening_amount)
    const inQty = round2(row.in_qty)
    const inAmount = round2(row.in_amount)
    const outQty = round2(row.out_qty)
    const outAmount = round2(row.out_amount)
    return {
      material_id: Number(row.material_id),
      code: text(row.code),
      name: text(row.name),
      spec: text(row.spec),
      unit: text(row.unit),
      category: text(row.category),
      warehouse_id: Number(row.warehouse_id),
      warehouse_name: text(row.warehouse_name),
      opening_qty: openingQty,
      opening_amount: openingAmount,
      in_qty: inQty,
      in_amount: inAmount,
      out_qty: outQty,
      out_amount: outAmount,
      closing_qty: round2(openingQty + inQty - outQty),
      closing_amount: round2(openingAmount + inAmount - outAmount),
    }
  })
  return { period, rows: result, totals: metricSumsOf(result) }
}

function totalsOfAuxiliary(rows) {
  const totals = {
    opening_debit: 0, opening_credit: 0, debit: 0, credit: 0, closing_debit: 0, closing_credit: 0,
  }
  for (const row of rows) {
    for (const key of Object.keys(totals)) totals[key] = round2(totals[key] + row[key])
  }
  return totals
}

/**
 * 辅助核算余额表：按部门/客户/供应商/项目/员工汇总已过账凭证分录。
 *
 * 期初取目标期间之前分录的借贷净额并按方向拆成借方或贷方，本期借/贷为
 * 目标期间发生额；期末 = 期初 + 本期借 - 本期贷，同样按方向拆分展示，
 * 即正数记期末借方、负数记期末贷方。维度为空的分录归入「未指定」。
 */
export function auxiliaryBalances(store, query = {}) {
  const db = store.requireDb()
  const period = periodOfRequest(db, query.period)
  const dimension = text(query.dimension, 'department')
  const spec = DIMENSION_SPECS[dimension]
  if (!spec) throw new Error('辅助核算维度只能是 ' + DIMENSION_LABELS + '。')
  const account = text(query.account)
  const keyword = text(query.q).toLowerCase()
  const clauses = ["v.status = 'posted'", 'v.period <= ?']
  const params = [period, period, period, period, period]
  if (account) {
    clauses.push('(e.account_code = ? OR e.account_code LIKE ?)')
    params.push(account, account + '%')
  }
  const rows = all(db, `SELECT e.${spec.field} AS dimension_id, t.name AS dimension_name,
      COALESCE(SUM(CASE WHEN v.period < ? THEN e.debit ELSE 0 END), 0) AS opening_debit,
      COALESCE(SUM(CASE WHEN v.period < ? THEN e.credit ELSE 0 END), 0) AS opening_credit,
      COALESCE(SUM(CASE WHEN v.period = ? THEN e.debit ELSE 0 END), 0) AS debit,
      COALESCE(SUM(CASE WHEN v.period = ? THEN e.credit ELSE 0 END), 0) AS credit
    FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    LEFT JOIN ${spec.table} t ON t.id = e.${spec.field}
    WHERE ${clauses.join(' AND ')}
    GROUP BY e.${spec.field}, t.name
    ORDER BY t.name`, params)
  const result = []
  for (const row of rows) {
    const opening = round2(Number(row.opening_debit) - Number(row.opening_credit))
    const debit = round2(row.debit)
    const credit = round2(row.credit)
    const closing = round2(opening + debit - credit)
    const name = text(row.dimension_name, '未指定')
    if (keyword && !name.toLowerCase().includes(keyword)) continue
    result.push({
      key: row.dimension_id === null || row.dimension_id === undefined ? '' : Number(row.dimension_id),
      name,
      opening_debit: opening > 0 ? opening : 0,
      opening_credit: opening < 0 ? round2(-opening) : 0,
      debit,
      credit,
      closing_debit: closing > 0 ? closing : 0,
      closing_credit: closing < 0 ? round2(-closing) : 0,
    })
  }
  result.sort((a, b) => {
    if (a.name === '未指定' && b.name !== '未指定') return 1
    if (b.name === '未指定' && a.name !== '未指定') return -1
    return a.name.localeCompare(b.name, 'zh')
  })
  return { period, dimension, account, rows: result, totals: totalsOfAuxiliary(result) }
}
