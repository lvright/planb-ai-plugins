/**
 * 销售合同执行与回款跟踪：按合同汇总已下单、已发货、已开票、已回款金额与执行率。
 *
 * 只读计算：不新增凭证、不修改单据，每次查询都按当前销售订单、出库、发票、应收与收款数据重算。
 * 口径：合同金额取 sales_contracts.total；已下单取合同下非 cancelled 销售订单的价税合计；
 * 已发货取这些订单已过账销售出库单的 amount（出库单不含税金额）；已开票取这些订单已过账
 * 销售发票的价税合计；已回款取这些发票对应应收单上、已过账收款单的核销金额合计。
 * 四项执行率统一以合同金额为分母（合同金额为 0 时返回 0）；明细另给按已开票口径的回款率。
 */
import { all, get, int, periodEnd, periodStart, round2, text } from './common.js'

const CONTRACT_STATUSES = ['draft', 'active', 'completed', 'terminated']
const EXECUTING_STATUSES = ['active', 'completed', 'terminated']

const ORDERED_AMOUNT = "(SELECT COALESCE(SUM(o.total), 0) FROM sales_orders o " +
  "WHERE o.contract_id = c.id AND o.status <> 'cancelled')"

const DELIVERED_AMOUNT = "(SELECT COALESCE(SUM(ob.amount), 0) FROM sales_outbounds ob " +
  "JOIN sales_orders o ON o.id = ob.order_id " +
  "WHERE o.contract_id = c.id AND o.status <> 'cancelled' AND ob.status = 'posted')"

const INVOICED_AMOUNT = "(SELECT COALESCE(SUM(iv.total), 0) FROM sales_invoices iv " +
  "JOIN sales_orders o ON o.id = iv.order_id " +
  "WHERE o.contract_id = c.id AND o.status <> 'cancelled' AND iv.status = 'posted')"

const RECEIVED_AMOUNT = "(SELECT COALESCE(SUM(a.amount), 0) FROM receipt_allocations a " +
  "JOIN receipts r ON r.id = a.receipt_id " +
  "JOIN receivables rc ON rc.id = a.receivable_id " +
  "JOIN sales_invoices iv ON iv.id = rc.source_id " +
  "JOIN sales_orders o ON o.id = iv.order_id " +
  "WHERE o.contract_id = c.id AND o.status <> 'cancelled' AND iv.status = 'posted' " +
  "AND rc.source_type = 'sales_invoice' AND r.status = 'posted')"

const LIST_COLUMNS = 'c.id AS contract_id, c.number, c.date, c.period, c.status, c.total, c.customer_id, ' +
  'cu.code AS customer_code, cu.name AS customer_name, cu.short_name AS customer_short_name, ' +
  ORDERED_AMOUNT + ' AS ordered_amount, ' + DELIVERED_AMOUNT + ' AS delivered_amount, ' +
  INVOICED_AMOUNT + ' AS invoiced_amount, ' + RECEIVED_AMOUNT + ' AS received_amount'

const CUSTOMER_FROM = ' FROM sales_contracts c LEFT JOIN customers cu ON cu.id = c.customer_id'

const ORDER_DELIVERED = "(SELECT COALESCE(SUM(ob.amount), 0) FROM sales_outbounds ob " +
  "WHERE ob.order_id = o.id AND ob.status = 'posted')"

const ORDER_INVOICED = "(SELECT COALESCE(SUM(iv.total), 0) FROM sales_invoices iv " +
  "WHERE iv.order_id = o.id AND iv.status = 'posted')"

const ORDER_RECEIVED = "(SELECT COALESCE(SUM(a.amount), 0) FROM receipt_allocations a " +
  "JOIN receipts r ON r.id = a.receipt_id " +
  "JOIN receivables rc ON rc.id = a.receivable_id " +
  "WHERE r.status = 'posted' AND rc.source_type = 'sales_invoice' " +
  "AND rc.source_id IN (SELECT iv.id FROM sales_invoices iv WHERE iv.order_id = o.id AND iv.status = 'posted'))"

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

/** 执行率 = 金额 / 合同金额，百分比保留一位小数；合同金额为 0 时返回 0。 */
function rateOf(amount, base) {
  const denominator = Number(base) || 0
  if (!(denominator > 0)) return 0
  return Math.round((Number(amount) || 0) / denominator * 1000) / 10
}

function amountOf(value) {
  return round2(Number(value) || 0)
}

/**
 * 合同筛选：默认排除草稿，只统计执行中 / 已完成 / 已终止；
 * status 显式传入时按该状态过滤（含草稿），便于页面按状态页签查询。
 */
function filterOf(query = {}, withStatus = true) {
  const clauses = []
  const params = []
  const status = text(query.status)
  if (withStatus) {
    if (status) {
      if (!CONTRACT_STATUSES.includes(status)) throw new Error('销售合同状态只能是 draft、active、completed 或 terminated。')
      clauses.push('c.status = ?')
      params.push(status)
    } else {
      clauses.push("c.status IN ('" + EXECUTING_STATUSES.join("', '") + "')")
    }
  }
  const period = text(query.period)
  if (period) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('会计期间格式必须是 YYYY-MM。')
    clauses.push('c.date >= ? AND c.date <= ?')
    params.push(periodStart(period), periodEnd(period))
  }
  const customerId = int(query.customerId)
  if (customerId) {
    clauses.push('c.customer_id = ?')
    params.push(customerId)
  }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(c.number LIKE ? OR c.owner LIKE ? OR c.terms LIKE ? OR cu.name LIKE ? OR cu.short_name LIKE ?)')
    params.push(like, like, like, like, like)
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

function ratesOf(amounts) {
  return {
    order_rate: rateOf(amounts.ordered_amount, amounts.total),
    delivery_rate: rateOf(amounts.delivered_amount, amounts.total),
    invoice_rate: rateOf(amounts.invoiced_amount, amounts.total),
    collection_rate: rateOf(amounts.received_amount, amounts.total),
  }
}

function rowOf(raw) {
  const amounts = {
    total: amountOf(raw.total),
    ordered_amount: amountOf(raw.ordered_amount),
    delivered_amount: amountOf(raw.delivered_amount),
    invoiced_amount: amountOf(raw.invoiced_amount),
    received_amount: amountOf(raw.received_amount),
  }
  return {
    contract_id: Number(raw.contract_id || raw.id),
    number: text(raw.number),
    customer_id: Number(raw.customer_id),
    customer_code: text(raw.customer_code),
    customer_name: text(raw.customer_name),
    customer_short_name: text(raw.customer_short_name),
    date: text(raw.date),
    period: text(raw.period),
    status: text(raw.status),
    ...amounts,
    ...ratesOf(amounts),
  }
}

function totalsOf(row) {
  const amounts = {
    count: int(row.count),
    total: amountOf(row.total),
    ordered_amount: amountOf(row.ordered_amount),
    delivered_amount: amountOf(row.delivered_amount),
    invoiced_amount: amountOf(row.invoiced_amount),
    received_amount: amountOf(row.received_amount),
  }
  return {
    ...amounts,
    ...ratesOf(amounts),
    unreceived_amount: round2(amounts.invoiced_amount - amounts.received_amount),
    invoice_collection_rate: rateOf(amounts.received_amount, amounts.invoiced_amount),
  }
}

/** 合同执行列表：分页行按期间/客户/状态/关键字筛选，totals 与 summary 为筛选范围合计。 */
export function listSalesContractExecution(db, query = {}) {
  const { page, pageSize, offset } = pagingOf(query)
  const filtered = filterOf(query, true)
  const base = filterOf(query, false)
  const totalRow = get(db, 'SELECT COUNT(*) AS count' + CUSTOMER_FROM + filtered.where, filtered.params) || {}
  const sumRow = get(db, 'SELECT COALESCE(SUM(c.total), 0) AS total, ' +
    'COALESCE(SUM(' + ORDERED_AMOUNT + '), 0) AS ordered_amount, ' +
    'COALESCE(SUM(' + DELIVERED_AMOUNT + '), 0) AS delivered_amount, ' +
    'COALESCE(SUM(' + INVOICED_AMOUNT + '), 0) AS invoiced_amount, ' +
    'COALESCE(SUM(' + RECEIVED_AMOUNT + '), 0) AS received_amount' +
    CUSTOMER_FROM + filtered.where, filtered.params) || {}
  const rows = all(db, 'SELECT ' + LIST_COLUMNS + CUSTOMER_FROM + filtered.where +
    ' ORDER BY c.date DESC, c.id DESC LIMIT ? OFFSET ?', [...filtered.params, pageSize, offset])
    .map(rowOf)
  const totals = totalsOf({ ...sumRow, count: totalRow.count })
  const statusRows = all(db, 'SELECT c.status, COUNT(*) AS count' + CUSTOMER_FROM + base.where +
    ' GROUP BY c.status', base.params)
  const statusCounts = { draft: 0, active: 0, completed: 0, terminated: 0 }
  for (const row of statusRows) {
    const status = text(row.status)
    if (statusCounts[status] === undefined) continue
    statusCounts[status] = int(row.count)
  }
  const summary = {
    ...totals,
    active_count: statusCounts.active,
    completed_count: statusCounts.completed,
    terminated_count: statusCounts.terminated,
    draft_count: statusCounts.draft,
  }
  return { rows, totals, summary, page, pageSize, total: totals.count }
}

/** 单张合同的执行明细：合同行 + 关联订单（已过账口径）与汇总。 */
export function getSalesContractExecution(db, id) {
  const contractId = int(id)
  const raw = get(db, 'SELECT c.*, cu.code AS customer_code, cu.name AS customer_name, ' +
    'cu.short_name AS customer_short_name, ' +
    ORDERED_AMOUNT + ' AS ordered_amount, ' + DELIVERED_AMOUNT + ' AS delivered_amount, ' +
    INVOICED_AMOUNT + ' AS invoiced_amount, ' + RECEIVED_AMOUNT + ' AS received_amount' +
    CUSTOMER_FROM + ' WHERE c.id = ?', [contractId])
  if (!raw) throw new Error('销售合同不存在。')
  const executed = rowOf(raw)
  const row = {
    ...executed,
    amount: amountOf(raw.amount),
    tax_amount: amountOf(raw.tax_amount),
    owner: text(raw.owner),
    start_date: text(raw.start_date),
    end_date: text(raw.end_date),
    terms: text(raw.terms),
    remark: text(raw.remark),
    activated_at: raw.activated_at ? text(raw.activated_at) : null,
    completed_at: raw.completed_at ? text(raw.completed_at) : null,
    terminated_at: raw.terminated_at ? text(raw.terminated_at) : null,
    terminated_reason: text(raw.terminated_reason),
  }
  const orders = all(db, 'SELECT o.id, o.number, o.date, o.period, o.status, o.total, ' +
    ORDER_DELIVERED + ' AS delivered_amount, ' + ORDER_INVOICED + ' AS invoiced_amount, ' +
    ORDER_RECEIVED + ' AS received_amount ' +
    "FROM sales_orders o WHERE o.contract_id = ? AND o.status <> 'cancelled' " +
    'ORDER BY o.date DESC, o.id DESC', [contractId]).map((order) => ({
    id: Number(order.id),
    number: text(order.number),
    date: text(order.date),
    status: text(order.status),
    total: amountOf(order.total),
    delivered_amount: amountOf(order.delivered_amount),
    invoiced_amount: amountOf(order.invoiced_amount),
    received_amount: amountOf(order.received_amount),
  }))
  const amounts = {
    total: executed.total,
    ordered_amount: executed.ordered_amount,
    delivered_amount: executed.delivered_amount,
    invoiced_amount: executed.invoiced_amount,
    received_amount: executed.received_amount,
  }
  return {
    row,
    orders,
    summary: {
      ...amounts,
      ...ratesOf(amounts),
      order_count: orders.length,
      unreceived_amount: round2(amounts.invoiced_amount - amounts.received_amount),
      invoice_collection_rate: rateOf(amounts.received_amount, amounts.invoiced_amount),
      unreceived_contract_amount: round2(amounts.total - amounts.received_amount),
    },
  }
}
