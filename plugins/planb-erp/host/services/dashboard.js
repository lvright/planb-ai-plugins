/**
 * 经营看板数据：本期 KPI、收入利润趋势、待办提醒与近期单据。
 *
 * 口径与报表服务保持一致：收入/成本/费用取自已过账且非结转的凭证，应收应付取
 * 未结清余额，现金为现金与银行存款期初加收付流水，存货取移动加权平均库存金额。
 */
import { all, get, periodList, round2, text, today } from './common.js'
import { cashBalanceOf, profitOfPeriod } from './reports.js'

function countOf(db, sql, params = []) {
  const row = get(db, sql, params)
  if (!row) return 0
  return Number(Object.values(row)[0]) || 0
}

export function buildDashboard(store, query = {}) {
  const db = store.requireDb()
  const company = get(db, 'SELECT * FROM company WHERE id = 1') || {}
  const currentPeriod = text(company.current_period, '2026-12')
  const requested = text(query.period)
  const period = /^\d{4}-\d{2}$/.test(requested) ? requested : currentPeriod

  const profit = profitOfPeriod(db, period)
  const receivableRow = get(db, 'SELECT COALESCE(SUM(balance), 0) AS n FROM receivables')
  const payableRow = get(db, 'SELECT COALESCE(SUM(balance), 0) AS n FROM payables')
  const inventoryRow = get(db, 'SELECT COALESCE(SUM(cost_amount), 0) AS n FROM inventory_stock')
  const orderRow = get(db, 'SELECT COUNT(*) AS n FROM sales_orders WHERE period = ?', [period])
  const kpi = {
    revenue: profit.revenue,
    cost: profit.cost,
    expense: profit.expense,
    profit: profit.profit,
    margin: profit.margin,
    receivable: round2(receivableRow ? receivableRow.n : 0),
    payable: round2(payableRow ? payableRow.n : 0),
    cash: cashBalanceOf(db),
    inventory: round2(inventoryRow ? inventoryRow.n : 0),
    orders: orderRow ? Number(orderRow.n) : 0,
  }

  const start = text(company.start_period, '2026-01')
  const months = periodList(start, period).slice(-12)
  const trends = months.map((item) => {
    const row = profitOfPeriod(db, item)
    return { period: item, revenue: row.revenue, profit: row.profit }
  })

  const todos = [
    {
      type: 'voucher_draft',
      label: '待审核凭证',
      count: countOf(db, "SELECT COUNT(*) AS n FROM vouchers WHERE status = 'draft'"),
      route: 'voucher-audit',
      tone: 'accent',
    },
    {
      type: 'voucher_audited',
      label: '已审核待记账凭证',
      count: countOf(db, "SELECT COUNT(*) AS n FROM vouchers WHERE status = 'audited'"),
      route: 'voucher-audit',
      tone: 'amber',
    },
    {
      type: 'sales_order_draft',
      label: '待确认销售订单',
      count: countOf(db, "SELECT COUNT(*) AS n FROM sales_orders WHERE status = 'draft'"),
      route: 'sales-orders',
    },
    {
      type: 'purchase_order_draft',
      label: '待确认采购订单',
      count: countOf(db, "SELECT COUNT(*) AS n FROM purchase_orders WHERE status = 'draft'"),
      route: 'purchase-orders',
    },
    {
      type: 'inventory_bill_draft',
      label: '待处理库存单据',
      count: countOf(db, "SELECT COUNT(*) AS n FROM inventory_bills WHERE status = 'draft'"),
      route: 'inventory-in',
    },
    {
      type: 'work_order_planned',
      label: '待下达生产工单',
      count: countOf(db, "SELECT COUNT(*) AS n FROM work_orders WHERE status = 'planned'"),
      route: 'work-orders',
    },
    {
      type: 'inspection_draft',
      label: '待检验质检单',
      count: countOf(db, "SELECT COUNT(*) AS n FROM quality_inspections WHERE status = 'draft'"),
      route: 'inspections',
    },
  ].filter((item) => item.count > 0)

  const lowStock = countOf(db, `SELECT COUNT(*) AS n FROM inventory_stock s
    JOIN materials m ON m.id = s.material_id WHERE s.qty < m.safety_stock`)
  const overdue = countOf(db, "SELECT COUNT(*) AS n FROM receivables WHERE balance > 0.004 AND due_date < ?", [today()])
  const alerts = []
  if (lowStock > 0) alerts.push({ label: '低于安全库存的物料', count: lowStock, route: 'inventory-warnings', tone: 'amber' })
  if (overdue > 0) alerts.push({ label: '逾期应收账款', count: overdue, route: 'ar-aging', tone: 'danger' })

  let approvals = { pending_count: 0, pending_amount: 0, rows: [] }
  try {
    const pendingRow = get(db, "SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS amount FROM approval_requests WHERE status = 'pending'")
    approvals = {
      pending_count: pendingRow ? Number(pendingRow.n) || 0 : 0,
      pending_amount: round2(pendingRow ? Number(pendingRow.amount) || 0 : 0),
      rows: all(db, `SELECT id, number, doc_type, doc_number, title, amount, applicant, approver_role, status, created_at
        FROM approval_requests WHERE status = 'pending' ORDER BY id DESC LIMIT 6`),
    }
  } catch (error) {
    approvals = { pending_count: 0, pending_amount: 0, rows: [] }
  }

  const recent = {
    vouchers: all(db, `SELECT v.id, v.number, v.date, v.type_code, v.summary, v.status,
        (SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e WHERE e.voucher_id = v.id) AS amount
      FROM vouchers v ORDER BY v.id DESC LIMIT 6`),
    dueReceivables: all(db, `SELECT r.id, r.number, r.due_date, r.balance, r.status, c.short_name AS customer_name
      FROM receivables r LEFT JOIN customers c ON c.id = r.customer_id
      WHERE r.balance > 0.004 ORDER BY r.due_date, r.id LIMIT 6`),
    orders: all(db, `SELECT o.id, o.number, o.date, o.total, o.status, c.short_name AS customer_name
      FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id
      ORDER BY o.id DESC LIMIT 6`),
  }

  return {
    period,
    kpi,
    trends,
    todos,
    approvals,
    recent,
    alerts,
    counts: store.counts(),
  }
}

export default { buildDashboard }
