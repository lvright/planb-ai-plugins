/**
 * 采购申请单服务：草稿 → 提交 → 审批（通过/驳回）→ 转采购订单草稿。
 *
 * 只有草稿可以编辑删除，只有已提交可以审批，只有审批通过的申请单可以转单且只能转一次。
 * 明细金额与表头合计由服务端重算；单价留空时先按供应商价格政策带出（未指定供应商时取物料最近生效政策），
 * 再退回物料档案采购价。转单需要指定供应商，保留申请单价，不再按供应商重定价。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'
import { purchasePolicyOf } from './pricing.js'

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

/** 审批中的采购申请不允许改单、删除或手工审批，必须先撤销审批再操作。 */
function assertNoPendingApproval(db, docId) {
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = 'purchase_requisition' AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1", [int(docId)])
  if (pending) throw new Error('采购申请单正在审批中，请先撤销审批再操作。')
}

function documentDate(body) {
  const date = text(body && body.date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('单据日期必须为 YYYY-MM-DD 格式。')
  return date
}

function optionalDate(value, label) {
  const result = text(value)
  if (!result) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) throw new Error(label + '必须为 YYYY-MM-DD 格式。')
  return result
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

/** 明细单价：显式单价优先，其次价格政策（可按供应商），最后物料档案采购价。 */
function resolvePrice(db, supplierId, material, input, date) {
  const raw = input.price
  if (raw !== undefined && raw !== null && raw !== '') {
    const price = round2(raw)
    if (price < 0) throw new Error('明细单价不能为负数。')
    return price
  }
  const policy = purchasePolicyOf(db, supplierId, material.id, date)
  if (policy) return round2(policy.price)
  return round2(material.purchase_price)
}

function linesOf(db, requisitionId) {
  return all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_requisition_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.requisition_id = ? ORDER BY l.id',
  [int(requisitionId)])
}

function rowOf(db, id) {
  const row = get(db, 'SELECT r.*, d.code AS department_code, d.name AS department_name, ' +
    '(SELECT COUNT(*) FROM purchase_requisition_lines l WHERE l.requisition_id = r.id) AS line_count ' +
    'FROM purchase_requisitions r LEFT JOIN departments d ON d.id = r.department_id WHERE r.id = ?', [int(id)])
  if (!row) throw new Error('采购申请单不存在。')
  return row
}

function insertLines(db, requisitionId, lines) {
  for (const line of lines) {
    insertRow(db, 'purchase_requisition_lines', { requisition_id: requisitionId, ...line })
  }
}

export function listPurchaseRequisitions(db, query = {}) {
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('r.status = ?'); params.push(text(query.status)) }
  if (int(query.departmentId)) { clauses.push('r.department_id = ?'); params.push(int(query.departmentId)) }
  if (text(query.applicant)) { clauses.push('r.applicant = ?'); params.push(text(query.applicant)) }
  if (text(query.from)) { clauses.push('r.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('r.date <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(r.number LIKE ? OR r.remark LIKE ? OR r.applicant LIKE ? OR d.name LIKE ?)')
    params.push(like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM purchase_requisitions r LEFT JOIN departments d ON d.id = r.department_id' + where
  const totals = get(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(r.amount), 0) AS amount, COALESCE(SUM(r.total), 0) AS total' + from, params) || {}
  const rows = all(db, 'SELECT r.*, d.code AS department_code, d.name AS department_name, ' +
    '(SELECT COUNT(*) FROM purchase_requisition_lines l WHERE l.requisition_id = r.id) AS line_count ' +
    'FROM purchase_requisitions r LEFT JOIN departments d ON d.id = r.department_id' + where +
    ' ORDER BY r.date DESC, r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return {
    rows,
    total: int(totals.count),
    page,
    pageSize,
    summary: { count: int(totals.count), amount: round2(totals.amount), total: round2(totals.total) },
  }
}

export function getPurchaseRequisition(db, id) {
  const row = rowOf(db, id)
  return { row, lines: linesOf(db, row.id) }
}

function saveRequisition(db, body, existingId) {
  const date = documentDate(body)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const applicant = text(body.applicant, '系统')
  const departmentId = int(body.department_id) ? Number(mustRow(db, 'departments', body.department_id, '申请部门').id) : null
  const requiredDate = optionalDate(body.required_date, '需求日期')
  const supplierId = int(body.supplier_id) ? Number(mustRow(db, 'suppliers', body.supplier_id, '供应商').id) : 0
  const inputs = lineInputs(body.lines, '采购申请单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('明细数量必须大于零。')
    const price = resolvePrice(db, supplierId, material, input, date)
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
    applicant,
    department_id: departmentId,
    required_date: requiredDate,
    amount,
    tax_amount: taxAmount,
    total,
    remark: text(body.remark),
  }
  if (existingId) {
    const keys = Object.keys(payload)
    transaction(db, () => {
      run(db, 'UPDATE purchase_requisitions SET ' + keys.map((key) => key + ' = ?').join(', ') + ', updated_at = ? WHERE id = ?',
        [...keys.map((key) => payload[key]), nowStamp(), existingId])
      run(db, 'DELETE FROM purchase_requisition_lines WHERE requisition_id = ?', [existingId])
      insertLines(db, existingId, lines)
    })
    return getPurchaseRequisition(db, existingId)
  }
  const requisitionId = transaction(db, () => {
    const id = insertRow(db, 'purchase_requisitions', {
      number: nextDocumentNumber(db, 'purchase_requisitions', 'SQ', period),
      ...payload,
      status: 'draft',
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    insertLines(db, id, lines)
    return id
  })
  return getPurchaseRequisition(db, requisitionId)
}

export function createPurchaseRequisition(db, body = {}) {
  if (int(body && body.id)) throw new Error('新建采购申请单不能携带 id。')
  return saveRequisition(db, body, 0)
}

export function updatePurchaseRequisition(db, id, body = {}) {
  const current = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  if (current.status === 'converted') throw new Error('采购申请单已转采购订单，不能修改。')
  if (current.status !== 'draft') throw new Error('只有草稿状态的采购申请单可以修改。')
  assertNoPendingApproval(db, current.id)
  return saveRequisition(db, { ...body, id: current.id }, Number(current.id))
}

export function submitPurchaseRequisition(db, id) {
  const requisition = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  if (requisition.status === 'submitted') throw new Error('采购申请单已提交。')
  if (requisition.status !== 'draft') throw new Error('只有草稿状态的采购申请单可以提交。')
  if (!linesOf(db, requisition.id).length) throw new Error('采购申请单没有明细，不能提交。')
  assertPeriodOpen(db, requisition.period)
  assertNoPendingApproval(db, requisition.id)
  run(db, 'UPDATE purchase_requisitions SET status = ?, submitted_at = ?, updated_at = ? WHERE id = ?',
    ['submitted', nowStamp(), nowStamp(), requisition.id])
  return { row: getPurchaseRequisition(db, requisition.id).row }
}

export function approvePurchaseRequisition(db, id, body = {}) {
  const requisition = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  if (requisition.status === 'approved') throw new Error('采购申请单已审批通过。')
  if (requisition.status !== 'submitted') throw new Error('只有已提交的采购申请单可以审批。')
  assertPeriodOpen(db, requisition.period)
  assertNoPendingApproval(db, requisition.id)
  run(db, 'UPDATE purchase_requisitions SET status = ?, approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ?',
    ['approved', text(body.approver, text(body.approved_by, '系统')), nowStamp(), nowStamp(), requisition.id])
  return { row: getPurchaseRequisition(db, requisition.id).row }
}

export function rejectPurchaseRequisition(db, id, body = {}) {
  const requisition = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  if (requisition.status === 'rejected') throw new Error('采购申请单已驳回。')
  if (requisition.status !== 'submitted') throw new Error('只有已提交的采购申请单可以驳回。')
  assertPeriodOpen(db, requisition.period)
  assertNoPendingApproval(db, requisition.id)
  const reason = text(body.reason) || text(body.rejected_reason)
  if (!reason) throw new Error('请填写驳回原因。')
  run(db, 'UPDATE purchase_requisitions SET status = ?, rejected_reason = ?, approved_by = ?, updated_at = ? WHERE id = ?',
    ['rejected', reason, text(body.approver, text(body.approved_by, '系统')), nowStamp(), requisition.id])
  return { row: getPurchaseRequisition(db, requisition.id).row }
}

export function cancelPurchaseRequisition(db, id) {
  const requisition = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  // 审批中的申请先撤销审批再作废，避免审批结论回写到已作废单据
  const pending = get(db, "SELECT id FROM approval_requests WHERE doc_type = 'purchase_requisition' AND doc_id = ? AND status = 'pending'", [Number(requisition.id)])
  if (pending) throw new Error('采购申请单正在审批中，请先撤销审批再作废。')
  assertPeriodOpen(db, requisition.period)
  if (requisition.status === 'converted') throw new Error('采购申请单已转采购订单，不能作废。')
  if (requisition.status === 'cancelled') throw new Error('采购申请单已作废。')
  if (requisition.status === 'rejected') throw new Error('已驳回的采购申请单不能作废。')
  run(db, 'UPDATE purchase_requisitions SET status = ?, cancelled_at = ?, updated_at = ? WHERE id = ?',
    ['cancelled', nowStamp(), nowStamp(), requisition.id])
  return { row: getPurchaseRequisition(db, requisition.id).row }
}

export function deletePurchaseRequisition(db, id) {
  const requisition = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  if (requisition.status === 'converted') throw new Error('采购申请单已转采购订单，不能删除。')
  if (requisition.status !== 'draft') throw new Error('只有草稿状态的采购申请单可以删除。')
  assertPeriodOpen(db, requisition.period)
  assertNoPendingApproval(db, requisition.id)
  transaction(db, () => {
    run(db, 'DELETE FROM purchase_requisition_lines WHERE requisition_id = ?', [requisition.id])
    run(db, 'DELETE FROM purchase_requisitions WHERE id = ?', [requisition.id])
  })
  return { deleted: true, id: requisition.id }
}

/**
 * 转采购订单草稿：只有审批通过且未转过单的申请单可以转，必须指定供应商。
 * 订单日期默认转为当天（也可用 body.date 指定），单价与金额沿用申请单。
 */
export function convertPurchaseRequisition(db, id, body = {}) {
  const requisition = mustRow(db, 'purchase_requisitions', id, '采购申请单')
  if (int(requisition.order_id) || requisition.status === 'converted') throw new Error('采购申请单已转采购订单，不能重复转单。')
  if (requisition.status === 'cancelled') throw new Error('已作废的采购申请单不能转采购订单。')
  if (requisition.status === 'rejected') throw new Error('已驳回的采购申请单不能转采购订单。')
  if (requisition.status !== 'approved') throw new Error('只有审批通过的采购申请单可以转采购订单。')
  const supplierId = int(body && body.supplier_id)
  if (!supplierId) throw new Error('转采购订单需要指定供应商。')
  const supplier = mustRow(db, 'suppliers', supplierId, '供应商')
  const lines = linesOf(db, requisition.id)
  if (!lines.length) throw new Error('采购申请单没有明细，不能转采购订单。')
  const date = body && body.date ? documentDate(body) : today()
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const warehouseId = int(body && body.warehouse_id) || null
  const orderNumber = nextDocumentNumber(db, 'purchase_orders', 'CG', period)
  const orderId = transaction(db, () => {
    const id = insertRow(db, 'purchase_orders', {
      number: orderNumber,
      date,
      period,
      supplier_id: supplier.id,
      buyer: text(body && body.buyer, supplier.buyer),
      warehouse_id: warehouseId,
      currency: 'CNY',
      amount: round2(requisition.amount),
      tax_amount: round2(requisition.tax_amount),
      total: round2(requisition.total),
      status: 'draft',
      arrival_date: text(body && body.arrival_date),
      remark: text(body && body.remark, '由采购申请单 ' + requisition.number + ' 转入'),
      requisition_id: requisition.id,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'purchase_order_lines', {
        order_id: id,
        material_id: line.material_id,
        qty: line.qty,
        price: line.price,
        tax_rate: line.tax_rate,
        amount: line.amount,
        tax_amount: line.tax_amount,
        total: line.total,
        received_qty: 0,
        invoiced_qty: 0,
        remark: line.remark,
      })
    }
    run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) ' +
      'VALUES (?, ?, ?, ?, ?, ?)', ['purchase_requisition', requisition.id, 'purchase_order', id, 'convert', nowStamp()])
    run(db, 'UPDATE purchase_requisitions SET status = ?, order_id = ?, order_number = ?, converted_at = ?, updated_at = ? WHERE id = ?',
      ['converted', id, orderNumber, nowStamp(), nowStamp(), requisition.id])
    return id
  })
  return { order_id: orderId, order_number: orderNumber, row: getPurchaseRequisition(db, requisition.id).row }
}
