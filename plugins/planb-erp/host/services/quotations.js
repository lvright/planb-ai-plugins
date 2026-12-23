/**
 * 销售报价单服务：草稿 → 确认 → 转销售订单草稿，已确认或已转单后不可编辑删除。
 *
 * 明细金额与表头合计由服务端按数量、单价、税率重算；单价留空时按客户价格政策带出，
 * 没有政策则退回物料档案销售价。转单在同一事务里创建销售订单草稿并回写报价单。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'
import { assertDocApprovalBefore } from './approval-flows.js'
import { salesPolicyOf } from './pricing.js'

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function insertRow(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function mustRow(db, table, id, label) {
  const row = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [int(id)])
  if (!row) throw new Error(label + '不存在。')
  return row
}

function documentDate(body) {
  const date = text(body && body.date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('单据日期必须为 YYYY-MM-DD 格式。')
  return date
}

/** 审批中的单据不允许改单、删除或确认，必须先撤销审批再操作。 */
function assertNoPendingApproval(db, docType, docId, label) {
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = ? AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1", [docType, int(docId)])
  if (pending) throw new Error(label + '正在审批中，请先撤销审批再操作。')
}

function lineInputs(value, label) {
  const list = Array.isArray(value) ? value : []
  if (!list.length) throw new Error(label + '至少需要一行明细。')
  return list
}

function taxRateOf(value, fallback) {
  const source = value === undefined || value === null || value === '' ? fallback : value
  const rate = round2(source)
  if (!(rate >= 0 && rate <= 100)) throw new Error('税率应在 0 到 100 之间。')
  return rate
}

function sumBy(list, key) {
  return round2(list.reduce((sum, item) => round2(sum + Number(item[key] || 0)), 0))
}

/** 明细单价：显式单价优先，其次客户价格政策，最后物料档案销售价。 */
function resolvePrice(db, customerId, material, input, date) {
  const raw = input.price
  if (raw !== undefined && raw !== null && raw !== '') {
    const price = round2(raw)
    if (price < 0) throw new Error('明细单价不能为负数。')
    return price
  }
  const policy = salesPolicyOf(db, customerId, material.id, date)
  if (policy) return round2(policy.price)
  return round2(material.sale_price)
}

function linesOf(db, quotationId) {
  return all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM sales_quotation_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.quotation_id = ? ORDER BY l.id', [int(quotationId)])
}

function rowOf(db, id) {
  const row = get(db, 'SELECT q.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'c.salesman AS customer_salesman, w.name AS warehouse_name, ' +
    '(SELECT COUNT(*) FROM sales_quotation_lines l WHERE l.quotation_id = q.id) AS line_count ' +
    'FROM sales_quotations q LEFT JOIN customers c ON c.id = q.customer_id ' +
    'LEFT JOIN warehouses w ON w.id = q.warehouse_id WHERE q.id = ?', [int(id)])
  if (!row) throw new Error('销售报价单不存在。')
  return row
}

function insertLines(db, quotationId, lines) {
  for (const line of lines) {
    insertRow(db, 'sales_quotation_lines', { quotation_id: quotationId, ...line })
  }
}

export function listSalesQuotations(db, query = {}) {
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('q.status = ?'); params.push(text(query.status)) }
  if (int(query.customerId)) { clauses.push('q.customer_id = ?'); params.push(int(query.customerId)) }
  if (text(query.from)) { clauses.push('q.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('q.date <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(q.number LIKE ? OR q.remark LIKE ? OR q.salesman LIKE ? OR c.name LIKE ? OR c.short_name LIKE ?)')
    params.push(like, like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM sales_quotations q LEFT JOIN customers c ON c.id = q.customer_id' + where
  const totals = get(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(q.amount), 0) AS amount, COALESCE(SUM(q.total), 0) AS total' + from, params) || {}
  const rows = all(db, 'SELECT q.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'w.name AS warehouse_name, (SELECT COUNT(*) FROM sales_quotation_lines l WHERE l.quotation_id = q.id) AS line_count ' +
    'FROM sales_quotations q LEFT JOIN customers c ON c.id = q.customer_id LEFT JOIN warehouses w ON w.id = q.warehouse_id' +
    where + ' ORDER BY q.date DESC, q.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return {
    rows,
    total: int(totals.count),
    page,
    pageSize,
    summary: { count: int(totals.count), amount: round2(totals.amount), total: round2(totals.total) },
  }
}

export function getSalesQuotation(db, id) {
  const row = rowOf(db, id)
  return { row, lines: linesOf(db, row.id) }
}

function saveQuotation(db, body, existingId) {
  const date = documentDate(body)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const customer = mustRow(db, 'customers', body.customer_id, '客户')
  const warehouseId = int(body.warehouse_id) ? Number(mustRow(db, 'warehouses', body.warehouse_id, '仓库').id) : null
  const inputs = lineInputs(body.lines, '销售报价单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('明细数量必须大于零。')
    const price = resolvePrice(db, customer.id, material, input, date)
    const taxRate = taxRateOf(input.tax_rate, material.tax_rate)
    const amount = round2(qty * price)
    const taxAmount = round2(amount * taxRate / 100)
    return {
      material_id: material.id,
      qty,
      price,
      tax_rate: taxRate,
      amount,
      tax_amount: taxAmount,
      total: round2(amount + taxAmount),
      remark: text(input.remark),
    }
  })
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  const payload = {
    date,
    period,
    customer_id: customer.id,
    salesman: text(body.salesman, customer.salesman),
    warehouse_id: warehouseId,
    amount,
    tax_amount: taxAmount,
    total,
    remark: text(body.remark),
  }
  if (existingId) {
    const keys = Object.keys(payload)
    transaction(db, () => {
      run(db, 'UPDATE sales_quotations SET ' + keys.map((key) => key + ' = ?').join(', ') + ', updated_at = ? WHERE id = ?',
        [...keys.map((key) => payload[key]), nowStamp(), existingId])
      run(db, 'DELETE FROM sales_quotation_lines WHERE quotation_id = ?', [existingId])
      insertLines(db, existingId, lines)
    })
    return getSalesQuotation(db, existingId)
  }
  const quotationId = transaction(db, () => {
    const id = insertRow(db, 'sales_quotations', {
      number: nextDocumentNumber(db, 'sales_quotations', 'BJ', period),
      ...payload,
      status: 'draft',
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    insertLines(db, id, lines)
    return id
  })
  return getSalesQuotation(db, quotationId)
}

export function createSalesQuotation(db, body = {}) {
  if (int(body && body.id)) throw new Error('新建销售报价单不能携带 id。')
  return saveQuotation(db, body, 0)
}

export function updateSalesQuotation(db, id, body = {}) {
  const current = mustRow(db, 'sales_quotations', id, '销售报价单')
  if (current.status === 'converted') throw new Error('报价单已转销售订单，不能修改。')
  if (current.status !== 'draft') throw new Error('只有草稿状态的销售报价单可以修改。')
  assertNoPendingApproval(db, 'sales_quotation', current.id, '销售报价单')
  return saveQuotation(db, { ...body, id: current.id }, Number(current.id))
}

export function confirmSalesQuotation(db, id) {
  const quotation = mustRow(db, 'sales_quotations', id, '销售报价单')
  if (quotation.status === 'confirmed') throw new Error('销售报价单已确认。')
  if (quotation.status !== 'draft') throw new Error('只有草稿状态的销售报价单可以确认。')
  if (!linesOf(db, quotation.id).length) throw new Error('销售报价单没有明细，不能确认。')
  assertPeriodOpen(db, quotation.period)
  assertNoPendingApproval(db, 'sales_quotation', quotation.id, '销售报价单')
  // 与审批流配置对齐：启用并要求审核时，报价单必须审批通过后才能确认
  assertDocApprovalBefore(db, 'sales_quotation', quotation, '确认报价')
  run(db, 'UPDATE sales_quotations SET status = ?, confirmed_at = ?, updated_at = ? WHERE id = ?',
    ['confirmed', nowStamp(), nowStamp(), quotation.id])
  return { row: getSalesQuotation(db, quotation.id).row }
}

export function cancelSalesQuotation(db, id) {
  const quotation = mustRow(db, 'sales_quotations', id, '销售报价单')
  // 审批中的报价先撤销审批再作废，避免审批结论回写到已作废单据
  const pending = get(db, "SELECT id FROM approval_requests WHERE doc_type = 'sales_quotation' AND doc_id = ? AND status = 'pending'", [Number(quotation.id)])
  if (pending) throw new Error('销售报价单正在审批中，请先撤销审批再作废。')
  assertPeriodOpen(db, quotation.period)
  if (quotation.status === 'converted') throw new Error('报价单已转销售订单，不能作废。')
  if (quotation.status === 'cancelled') throw new Error('销售报价单已作废。')
  run(db, 'UPDATE sales_quotations SET status = ?, cancelled_at = ?, updated_at = ? WHERE id = ?',
    ['cancelled', nowStamp(), nowStamp(), quotation.id])
  return { row: getSalesQuotation(db, quotation.id).row }
}

export function deleteSalesQuotation(db, id) {
  const quotation = mustRow(db, 'sales_quotations', id, '销售报价单')
  if (quotation.status === 'converted') throw new Error('报价单已转销售订单，不能删除。')
  if (quotation.status !== 'draft') throw new Error('只有草稿状态的销售报价单可以删除。')
  assertPeriodOpen(db, quotation.period)
  assertNoPendingApproval(db, 'sales_quotation', quotation.id, '销售报价单')
  transaction(db, () => {
    run(db, 'DELETE FROM sales_quotation_lines WHERE quotation_id = ?', [quotation.id])
    run(db, 'DELETE FROM sales_quotations WHERE id = ?', [quotation.id])
  })
  return { deleted: true, id: quotation.id }
}

/**
 * 转销售订单草稿：只有已确认的报价单可以转，且只能转一次。
 * 订单日期默认转为当天（也可用 body.date 指定），单价与金额沿用报价单，不回写订单确认状态。
 */
export function convertSalesQuotation(db, id, body = {}) {
  const quotation = mustRow(db, 'sales_quotations', id, '销售报价单')
  if (int(quotation.order_id) || quotation.status === 'converted') throw new Error('报价单已转销售订单，不能重复转单。')
  if (quotation.status === 'cancelled') throw new Error('已作废的销售报价单不能转销售订单。')
  if (quotation.status !== 'confirmed') throw new Error('只有已确认的销售报价单可以转销售订单。')
  const lines = linesOf(db, quotation.id)
  if (!lines.length) throw new Error('销售报价单没有明细，不能转销售订单。')
  const date = body && body.date ? documentDate(body) : today()
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const customer = mustRow(db, 'customers', quotation.customer_id, '客户')
  const warehouseId = int(body && body.warehouse_id) || int(quotation.warehouse_id) || null
  const orderNumber = nextDocumentNumber(db, 'sales_orders', 'XS', period)
  const orderId = transaction(db, () => {
    const id = insertRow(db, 'sales_orders', {
      number: orderNumber,
      date,
      period,
      customer_id: customer.id,
      salesman: text(body && body.salesman, quotation.salesman),
      warehouse_id: warehouseId,
      currency: 'CNY',
      amount: round2(quotation.amount),
      tax_amount: round2(quotation.tax_amount),
      total: round2(quotation.total),
      status: 'draft',
      delivery_date: text(body && body.delivery_date),
      remark: text(body && body.remark, '由销售报价单 ' + quotation.number + ' 转入'),
      quotation_id: quotation.id,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'sales_order_lines', {
        order_id: id,
        material_id: line.material_id,
        qty: line.qty,
        price: line.price,
        tax_rate: line.tax_rate,
        amount: line.amount,
        tax_amount: line.tax_amount,
        total: line.total,
        delivered_qty: 0,
        invoiced_qty: 0,
        remark: line.remark,
      })
    }
    run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) ' +
      'VALUES (?, ?, ?, ?, ?, ?)', ['sales_quotation', quotation.id, 'sales_order', id, 'convert', nowStamp()])
    run(db, 'UPDATE sales_quotations SET status = ?, order_id = ?, order_number = ?, converted_at = ?, updated_at = ? WHERE id = ?',
      ['converted', id, orderNumber, nowStamp(), nowStamp(), quotation.id])
    return id
  })
  return { order_id: orderId, order_number: orderNumber, row: getSalesQuotation(db, quotation.id).row }
}
