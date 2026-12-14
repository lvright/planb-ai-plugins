/**
 * 经营报表服务：销售、采购、库存、生产、利润、现金与税务报表，以及综合概览。
 *
 * 报表只读取已过账凭证与业务事实表，不改账；期间口径统一用会计期间，
 * 日期区间口径用于销售/采购明细，避免两种口径混用。金额一律 round2。
 */
import {
  all, daysBetween, get, int, periodEnd, periodList, periodOfDate, periodStart,
  periodYear, round2, text, today,
} from './common.js'

function companyOf(db) {
  return get(db, 'SELECT * FROM company WHERE id = 1') || {}
}

function currentPeriodOf(db) {
  return text(companyOf(db).current_period, '2026-12')
}

function validMonth(value) {
  return /^\d{4}-\d{2}$/.test(text(value))
}

/** 报表日期区间：默认从公司启用期间到当前期间期末，兼容任意 from/to。 */
function rangeOf(db, query = {}) {
  const company = companyOf(db)
  const startPeriod = text(company.start_period, '2026-01')
  const current = text(company.current_period, startPeriod)
  const from = /^\d{4}-\d{2}-\d{2}$/.test(text(query.from)) ? text(query.from) : periodStart(startPeriod)
  const to = /^\d{4}-\d{2}-\d{2}$/.test(text(query.to)) ? text(query.to) : periodEnd(current)
  return { from, to, startPeriod, currentPeriod: current }
}

function monthSpan(db, query = {}) {
  const current = currentPeriodOf(db)
  const company = companyOf(db)
  const start = text(company.start_period, '2026-01')
  const input = validMonth(query.period) ? text(query.period) : current
  const requested = input < start ? start : input
  return { requested, months: periodList(start, requested).slice(-24) }
}

/** 单期损益：收入取收入类科目贷方净额，成本取 6401/6402，费用取其余费用类科目。 */
export function profitOfPeriod(db, period) {
  const row = get(db, `SELECT
      COALESCE(SUM(CASE WHEN a.category = '收入' THEN e.credit - e.debit ELSE 0 END), 0) AS revenue,
      COALESCE(SUM(CASE WHEN e.account_code IN ('6401', '6402') THEN e.debit - e.credit ELSE 0 END), 0) AS cost,
      COALESCE(SUM(CASE WHEN a.category = '费用' AND e.account_code NOT IN ('6401', '6402')
        THEN e.debit - e.credit ELSE 0 END), 0) AS expense
    FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    JOIN accounts a ON a.code = e.account_code
    WHERE v.status = 'posted' AND v.period = ? AND v.source <> 'closing'`, [text(period)])
  const revenue = round2(row ? row.revenue : 0)
  const cost = round2(row ? row.cost : 0)
  const expense = round2(row ? row.expense : 0)
  const profit = round2(revenue - cost - expense)
  return { revenue, cost, expense, profit, margin: revenue > 0 ? round2(profit / revenue * 100) : 0 }
}

function cashAccountsSql() {
  return "('1001', '100201', '100202')"
}

export function cashBalanceOf(db) {
  const opening = get(db, `SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances
    WHERE account_code IN ` + cashAccountsSql())
  const flow = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND e.account_code IN ` + cashAccountsSql())
  return round2((opening ? opening.n : 0) + (flow ? flow.n : 0))
}

function fillMonths(months, rows, emptyRow) {
  const map = new Map(rows.map((row) => [row.period, row]))
  return months.map((period) => (map.get(period) ? map.get(period) : { period, ...emptyRow() }))
}

export function salesReport(store, query = {}) {
  const db = store.requireDb()
  const range = rangeOf(db, query)
  const summaryRow = get(db, `SELECT COALESCE(SUM(amount), 0) AS amount, COALESCE(SUM(tax_amount), 0) AS tax,
      COALESCE(SUM(total), 0) AS total, COUNT(*) AS orders, COUNT(DISTINCT customer_id) AS customers
    FROM sales_invoices WHERE status = 'posted' AND date BETWEEN ? AND ?`, [range.from, range.to])
  const months = periodList(periodOfDate(range.from), periodOfDate(range.to)).slice(-36)
  const byMonth = fillMonths(months, all(db, `SELECT substr(date, 1, 7) AS period, COALESCE(SUM(amount), 0) AS amount,
      COALESCE(SUM(tax_amount), 0) AS tax, COALESCE(SUM(total), 0) AS total, COUNT(*) AS orders
    FROM sales_invoices WHERE status = 'posted' AND date BETWEEN ? AND ?
    GROUP BY substr(date, 1, 7) ORDER BY period`, [range.from, range.to]), () => ({ amount: 0, tax: 0, total: 0, orders: 0 }))
  const byCustomer = all(db, `SELECT c.id AS customer_id, c.code, c.short_name AS name,
      COALESCE(SUM(i.amount), 0) AS amount, COALESCE(SUM(i.tax_amount), 0) AS tax,
      COALESCE(SUM(i.total), 0) AS total, COUNT(*) AS orders
    FROM sales_invoices i JOIN customers c ON c.id = i.customer_id
    WHERE i.status = 'posted' AND i.date BETWEEN ? AND ?
    GROUP BY c.id ORDER BY total DESC`, [range.from, range.to])
  const byProduct = all(db, `SELECT COALESCE(m.id, 0) AS material_id, COALESCE(m.code, '') AS code,
      COALESCE(m.name, l.name) AS name, COALESCE(SUM(l.qty), 0) AS qty, COALESCE(SUM(l.amount), 0) AS amount
    FROM sales_invoice_lines l JOIN sales_invoices i ON i.id = l.invoice_id
    LEFT JOIN materials m ON m.id = l.material_id
    WHERE i.status = 'posted' AND i.date BETWEEN ? AND ?
    GROUP BY l.material_id, l.name ORDER BY amount DESC`, [range.from, range.to])
  const bySalesman = all(db, `SELECT c.salesman AS salesman, COALESCE(SUM(i.amount), 0) AS amount,
      COALESCE(SUM(i.total), 0) AS total, COUNT(*) AS orders
    FROM sales_invoices i JOIN customers c ON c.id = i.customer_id
    WHERE i.status = 'posted' AND i.date BETWEEN ? AND ?
    GROUP BY c.salesman ORDER BY total DESC`, [range.from, range.to])
  const round = (rows) => rows.map((row) => ({
    ...row,
    amount: round2(row.amount), tax: round2(row.tax), total: round2(row.total),
    qty: round2(row.qty), orders: Number(row.orders),
  }))
  return {
    from: range.from,
    to: range.to,
    summary: {
      amount: round2(summaryRow ? summaryRow.amount : 0),
      tax: round2(summaryRow ? summaryRow.tax : 0),
      total: round2(summaryRow ? summaryRow.total : 0),
      orders: summaryRow ? Number(summaryRow.orders) : 0,
      customers: summaryRow ? Number(summaryRow.customers) : 0,
    },
    byMonth: round(byMonth),
    byCustomer: round(byCustomer),
    byProduct: round(byProduct),
    bySalesman: round(bySalesman),
  }
}

export function purchaseReport(store, query = {}) {
  const db = store.requireDb()
  const range = rangeOf(db, query)
  const summaryRow = get(db, `SELECT COALESCE(SUM(amount), 0) AS amount, COALESCE(SUM(tax_amount), 0) AS tax,
      COALESCE(SUM(total), 0) AS total, COUNT(*) AS orders, COUNT(DISTINCT supplier_id) AS suppliers
    FROM purchase_invoices WHERE status = 'posted' AND date BETWEEN ? AND ?`, [range.from, range.to])
  const months = periodList(periodOfDate(range.from), periodOfDate(range.to)).slice(-36)
  const byMonth = fillMonths(months, all(db, `SELECT substr(date, 1, 7) AS period, COALESCE(SUM(amount), 0) AS amount,
      COALESCE(SUM(tax_amount), 0) AS tax, COALESCE(SUM(total), 0) AS total, COUNT(*) AS orders
    FROM purchase_invoices WHERE status = 'posted' AND date BETWEEN ? AND ?
    GROUP BY substr(date, 1, 7) ORDER BY period`, [range.from, range.to]), () => ({ amount: 0, tax: 0, total: 0, orders: 0 }))
  const bySupplier = all(db, `SELECT s.id AS supplier_id, s.code, s.short_name AS name,
      COALESCE(SUM(i.amount), 0) AS amount, COALESCE(SUM(i.tax_amount), 0) AS tax,
      COALESCE(SUM(i.total), 0) AS total, COUNT(*) AS orders
    FROM purchase_invoices i JOIN suppliers s ON s.id = i.supplier_id
    WHERE i.status = 'posted' AND i.date BETWEEN ? AND ?
    GROUP BY s.id ORDER BY total DESC`, [range.from, range.to])
  const byMaterial = all(db, `SELECT COALESCE(m.id, 0) AS material_id, COALESCE(m.code, '') AS code,
      COALESCE(m.name, l.name) AS name, COALESCE(SUM(l.qty), 0) AS qty, COALESCE(SUM(l.amount), 0) AS amount
    FROM purchase_invoice_lines l JOIN purchase_invoices i ON i.id = l.invoice_id
    LEFT JOIN materials m ON m.id = l.material_id
    WHERE i.status = 'posted' AND i.date BETWEEN ? AND ?
    GROUP BY l.material_id, l.name ORDER BY amount DESC`, [range.from, range.to])
  const round = (rows) => rows.map((row) => ({
    ...row,
    amount: round2(row.amount), tax: round2(row.tax), total: round2(row.total),
    qty: round2(row.qty), orders: Number(row.orders),
  }))
  return {
    from: range.from,
    to: range.to,
    summary: {
      amount: round2(summaryRow ? summaryRow.amount : 0),
      tax: round2(summaryRow ? summaryRow.tax : 0),
      total: round2(summaryRow ? summaryRow.total : 0),
      orders: summaryRow ? Number(summaryRow.orders) : 0,
      suppliers: summaryRow ? Number(summaryRow.suppliers) : 0,
    },
    byMonth: round(byMonth),
    bySupplier: round(bySupplier),
    byMaterial: round(byMaterial),
  }
}

export function inventoryReport(store, query = {}) {
  const db = store.requireDb()
  const asOf = /^\d{4}-\d{2}-\d{2}$/.test(text(query.asOf)) ? text(query.asOf) : today()
  const rows = all(db, `SELECT m.id AS material_id, m.code, m.name, m.category, m.unit, m.safety_stock,
      COALESCE(SUM(v.qty), 0) AS qty, COALESCE(SUM(v.amount), 0) AS amount,
      (SELECT MAX(x.date) FROM inventory_movements x WHERE x.material_id = m.id AND x.date <= ?) AS last_date
    FROM materials m
    LEFT JOIN inventory_movements v ON v.material_id = m.id AND v.date <= ?
    GROUP BY m.id ORDER BY m.code`, [asOf, asOf])
  const valued = rows.map((row) => ({
    material_id: Number(row.material_id), code: row.code, name: row.name, category: row.category,
    unit: row.unit, safety_stock: round2(row.safety_stock), qty: round2(row.qty),
    amount: round2(row.amount), avg_cost: Number(row.qty) > 0 ? round2(Number(row.amount) / Number(row.qty)) : 0,
    last_date: text(row.last_date),
  })).filter((row) => Math.abs(row.qty) > 0.004 || Math.abs(row.amount) > 0.004)
  const byWarehouse = all(db, `SELECT w.id AS warehouse_id, w.name AS warehouse_name,
      COALESCE(SUM(v.qty), 0) AS qty, COALESCE(SUM(v.amount), 0) AS amount,
      COUNT(DISTINCT CASE WHEN ABS(v.qty) > 0.004 OR ABS(v.amount) > 0.004 THEN v.material_id END) AS skus
    FROM warehouses w LEFT JOIN inventory_movements v ON v.warehouse_id = w.id AND v.date <= ?
    GROUP BY w.id ORDER BY w.id`, [asOf]).map((row) => ({
    warehouse_id: Number(row.warehouse_id), warehouse_name: row.warehouse_name,
    qty: round2(row.qty), amount: round2(row.amount), skus: Number(row.skus),
  }))
  const byCategory = all(db, `SELECT m.category, COALESCE(SUM(v.qty), 0) AS qty,
      COALESCE(SUM(v.amount), 0) AS amount, COUNT(DISTINCT m.id) AS skus
    FROM materials m LEFT JOIN inventory_movements v ON v.material_id = m.id AND v.date <= ?
    GROUP BY m.category ORDER BY amount DESC`, [asOf]).map((row) => ({
    category: row.category, qty: round2(row.qty), amount: round2(row.amount), skus: Number(row.skus),
  }))
  const slowMoving = valued
    .map((row) => {
      const days = row.last_date ? daysBetween(row.last_date, asOf) : 999
      return { ...row, days }
    })
    .filter((row) => row.qty > 0.004 && row.days >= 90)
    .sort((a, b) => b.days - a.days)
  const lowStockRow = get(db, `SELECT COUNT(*) AS n FROM materials m
    WHERE m.safety_stock > 0 AND (SELECT COALESCE(SUM(v.qty), 0) FROM inventory_movements v
      WHERE v.material_id = m.id AND v.date <= ?) < m.safety_stock`, [asOf])
  const lowStock = lowStockRow ? Number(lowStockRow.n) : 0
  const totalAmount = round2(valued.reduce((sum, row) => round2(sum + row.amount), 0))
  return {
    asOf,
    summary: {
      amount: totalAmount,
      skus: valued.length,
      lowStock,
      warehouses: byWarehouse.filter((row) => Math.abs(row.amount) > 0.004 || Math.abs(row.qty) > 0.004).length,
    },
    byWarehouse,
    byCategory,
    slowMoving,
  }
}

export function productionReport(store, query = {}) {
  const db = store.requireDb()
  const current = currentPeriodOf(db)
  const period = validMonth(query.period) ? text(query.period) : current
  const rows = all(db, `SELECT w.*, m.code AS material_code, m.name AS material_name, m.unit AS material_unit
    FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id
    WHERE w.period = ? ORDER BY w.id`, [period])
  const plannedQty = round2(rows.reduce((sum, row) => round2(sum + Number(row.qty)), 0))
  const completedQty = round2(rows.reduce((sum, row) => round2(sum + Number(row.completed_qty)), 0))
  const byWorkshopMap = new Map()
  const byProductMap = new Map()
  for (const row of rows) {
    const workshop = text(row.workshop, '未指定')
    const workshopItem = byWorkshopMap.get(workshop) || { workshop, orders: 0, qty: 0, completed_qty: 0 }
    workshopItem.orders += 1
    workshopItem.qty = round2(workshopItem.qty + Number(row.qty))
    workshopItem.completed_qty = round2(workshopItem.completed_qty + Number(row.completed_qty))
    byWorkshopMap.set(workshop, workshopItem)
    const productItem = byProductMap.get(Number(row.material_id)) || {
      material_id: Number(row.material_id), code: text(row.material_code), name: text(row.material_name),
      unit: text(row.material_unit), orders: 0, qty: 0, completed_qty: 0,
    }
    productItem.orders += 1
    productItem.qty = round2(productItem.qty + Number(row.qty))
    productItem.completed_qty = round2(productItem.completed_qty + Number(row.completed_qty))
    byProductMap.set(Number(row.material_id), productItem)
  }
  const summary = {
    orders: rows.length,
    planned_qty: plannedQty,
    completed_qty: completedQty,
    in_progress: rows.filter((row) => ['released', 'in_progress'].includes(row.status)).length,
    completed_orders: rows.filter((row) => row.status === 'completed' || Number(row.completed_qty) >= Number(row.qty) - 0.004).length,
  }
  return {
    period,
    summary,
    byWorkshop: [...byWorkshopMap.values()].sort((a, b) => b.qty - a.qty),
    byProduct: [...byProductMap.values()].sort((a, b) => b.qty - a.qty),
    completionRate: plannedQty > 0 ? round2(completedQty / plannedQty * 100) : 0,
  }
}

export function profitReport(store, query = {}) {
  const db = store.requireDb()
  const span = monthSpan(db, query)
  const trend = span.months.map((period) => ({ period, ...profitOfPeriod(db, period) }))
  const current = profitOfPeriod(db, span.requested)
  return { period: span.requested, trend, summary: current }
}

export function cashReport(store, query = {}) {
  const db = store.requireDb()
  const span = monthSpan(db, query)
  const opening = get(db, `SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances
    WHERE account_code IN ` + cashAccountsSql())
  let balance = round2(opening ? opening.n : 0)
  const flowRows = all(db, `SELECT v.period AS period, COALESCE(SUM(e.debit), 0) AS income,
      COALESCE(SUM(e.credit), 0) AS expense
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND e.account_code IN ` + cashAccountsSql() + `
      AND v.period BETWEEN ? AND ?
    GROUP BY v.period ORDER BY v.period`, [span.months[0] || span.requested, span.requested])
  const flowMap = new Map(flowRows.map((row) => [row.period, row]))
  const trend = span.months.map((period) => {
    const row = flowMap.get(period)
    const income = round2(row ? row.income : 0)
    const expense = round2(row ? row.expense : 0)
    const net = round2(income - expense)
    balance = round2(balance + net)
    return { period, income, expense, net, balance }
  })
  const receivable = agingOf(db, 'receivables')
  const payable = agingOf(db, 'payables')
  return { period: span.requested, trend, receivable, payable }
}

/** 应收应付账龄：按到期日与今天比较分桶，报表页可直接展示结构。 */
function agingOf(db, table) {
  const rows = all(db, 'SELECT balance, due_date FROM ' + table + ' WHERE balance > 0.004')
  const now = today()
  const buckets = [
    { label: '未到期', min: -100000, max: 0, amount: 0, count: 0 },
    { label: '逾期 1-30 天', min: 1, max: 30, amount: 0, count: 0 },
    { label: '逾期 31-90 天', min: 31, max: 90, amount: 0, count: 0 },
    { label: '逾期 90 天以上', min: 91, max: 100000, amount: 0, count: 0 },
  ]
  let total = 0
  let overdue = 0
  let current = 0
  for (const row of rows) {
    const amount = round2(row.balance)
    total = round2(total + amount)
    const days = text(row.due_date) ? Math.max(0, daysBetween(row.due_date, now)) : 0
    if (days > 0) overdue = round2(overdue + amount)
    else current = round2(current + amount)
    for (const bucket of buckets) {
      if (days >= bucket.min && days <= bucket.max) {
        bucket.amount = round2(bucket.amount + amount)
        bucket.count += 1
        break
      }
    }
  }
  return {
    total,
    overdue,
    current,
    count: rows.length,
    aging: buckets.map((bucket) => ({ label: bucket.label, amount: bucket.amount, count: bucket.count })),
  }
}

export function taxReport(store, query = {}) {
  const db = store.requireDb()
  const current = currentPeriodOf(db)
  const year = int(query.year) || periodYear(current)
  const months = []
  let outputTotal = 0
  let inputTotal = 0
  let payableTotal = 0
  for (let month = 1; month <= 12; month += 1) {
    const period = year + '-' + String(month).padStart(2, '0')
    const row = get(db, `SELECT
        COALESCE(SUM(CASE WHEN e.account_code = '22210102' THEN e.credit - e.debit ELSE 0 END), 0) AS output_tax,
        COALESCE(SUM(CASE WHEN e.account_code = '22210101' THEN e.debit - e.credit ELSE 0 END), 0) AS input_tax
      FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
      WHERE v.status = 'posted' AND v.period = ? AND v.source <> 'closing'`, [period])
    const outputTax = round2(row ? row.output_tax : 0)
    const inputTax = round2(row ? row.input_tax : 0)
    const vatPayable = Math.max(0, round2(outputTax - inputTax))
    outputTotal = round2(outputTotal + outputTax)
    inputTotal = round2(inputTotal + inputTax)
    payableTotal = round2(payableTotal + vatPayable)
    months.push({ period, output_tax: outputTax, input_tax: inputTax, vat_payable: vatPayable })
  }
  return {
    year,
    months,
    summary: { output_tax: outputTotal, input_tax: inputTotal, vat_payable: payableTotal },
  }
}

export function overviewReport(store, query = {}) {
  const db = store.requireDb()
  const current = currentPeriodOf(db)
  const period = validMonth(query.period) ? text(query.period) : current
  const profit = profitOfPeriod(db, period)
  const inventoryRow = get(db, 'SELECT COALESCE(SUM(cost_amount), 0) AS n FROM inventory_stock')
  const arRow = get(db, 'SELECT COALESCE(SUM(balance), 0) AS n FROM receivables')
  const apRow = get(db, 'SELECT COALESCE(SUM(balance), 0) AS n FROM payables')
  const orderRow = get(db, 'SELECT COUNT(*) AS n FROM sales_orders WHERE period = ?', [period])
  const customerRow = get(db, `SELECT COUNT(DISTINCT customer_id) AS n FROM sales_invoices
    WHERE status = 'posted' AND period = ?`, [period])
  const kpi = {
    revenue: profit.revenue,
    cost: profit.cost,
    expense: profit.expense,
    profit: profit.profit,
    margin: profit.margin,
    orders: orderRow ? Number(orderRow.n) : 0,
    customers: customerRow ? Number(customerRow.n) : 0,
    inventory: round2(inventoryRow ? inventoryRow.n : 0),
    receivable: round2(arRow ? arRow.n : 0),
    payable: round2(apRow ? apRow.n : 0),
    cash: cashBalanceOf(db),
  }
  const span = monthSpan(db, { period })
  const trends = span.months.map((item) => {
    const row = profitOfPeriod(db, item)
    return { period: item, revenue: row.revenue, profit: row.profit }
  })
  const todos = [
    {
      type: 'voucher_draft',
      label: '待审核凭证',
      count: countOf(db, 'SELECT COUNT(*) AS n FROM vouchers WHERE status = ?', ['draft']),
      route: 'voucher-audit',
    },
    {
      type: 'sales_order_draft',
      label: '待确认销售订单',
      count: countOf(db, 'SELECT COUNT(*) AS n FROM sales_orders WHERE status = ?', ['draft']),
      route: 'sales-orders',
    },
    {
      type: 'purchase_order_draft',
      label: '待确认采购订单',
      count: countOf(db, 'SELECT COUNT(*) AS n FROM purchase_orders WHERE status = ?', ['draft']),
      route: 'purchase-orders',
    },
    {
      type: 'inventory_bill_draft',
      label: '待处理库存单据',
      count: countOf(db, 'SELECT COUNT(*) AS n FROM inventory_bills WHERE status = ?', ['draft']),
      route: 'inventory-in',
    },
    {
      type: 'work_order_planned',
      label: '待下达生产工单',
      count: countOf(db, 'SELECT COUNT(*) AS n FROM work_orders WHERE status = ?', ['planned']),
      route: 'work-orders',
    },
    {
      type: 'inspection_draft',
      label: '待检验质检单',
      count: countOf(db, 'SELECT COUNT(*) AS n FROM quality_inspections WHERE status = ?', ['draft']),
      route: 'inspections',
    },
  ]
  const recent = {
    vouchers: all(db, `SELECT v.id, v.number, v.date, v.summary, v.status,
        (SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e WHERE e.voucher_id = v.id) AS amount
      FROM vouchers v ORDER BY v.id DESC LIMIT 6`),
    orders: all(db, `SELECT o.id, o.number, o.date, o.total, o.status, c.short_name AS customer_name
      FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id ORDER BY o.id DESC LIMIT 6`),
    inspections: all(db, `SELECT i.id, i.number, i.date, i.type, i.result, i.status, m.name AS material_name
      FROM quality_inspections i LEFT JOIN materials m ON m.id = i.material_id ORDER BY i.id DESC LIMIT 6`),
  }
  const alerts = []
  const lowStock = get(db, `SELECT COUNT(*) AS n FROM inventory_stock s JOIN materials m ON m.id = s.material_id
    WHERE s.qty < m.safety_stock`)
  if (lowStock && Number(lowStock.n) > 0) {
    alerts.push({ label: '低于安全库存的物料', count: Number(lowStock.n), route: 'inventory-warnings', tone: 'amber' })
  }
  const overdue = get(db, "SELECT COUNT(*) AS n FROM receivables WHERE balance > 0.004 AND due_date < ?", [today()])
  if (overdue && Number(overdue.n) > 0) {
    alerts.push({ label: '逾期应收账款', count: Number(overdue.n), route: 'ar-aging', tone: 'danger' })
  }
  const pendingAudit = get(db, "SELECT COUNT(*) AS n FROM vouchers WHERE status = 'audited'")
  if (pendingAudit && Number(pendingAudit.n) > 0) {
    alerts.push({ label: '已审核待记账凭证', count: Number(pendingAudit.n), route: 'voucher-audit', tone: 'amber' })
  }
  return { period, kpi, trends, todos, recent, alerts }
}

function countOf(db, sql, params = []) {
  const row = get(db, sql, params)
  if (!row) return 0
  return Number(Object.values(row)[0]) || 0
}
