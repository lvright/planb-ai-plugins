/**
 * 采购单据服务：采购订单、采购入库、采购发票与采购退货。
 *
 * 与销售侧同构：金额与税额由明细重算，过账先生成自动凭证再在事务里写业务表；
 * 入库过账只按到货价暂估入账（不生成正式应付），发票过账时冲回同一订单的暂估，
 * 避免 1403 与 2202 重复计入。入库明细可带序列号：过账时与库存同事务创建在库记录，
 * 作废时删除本单仍在本单在库的序列号，已出库/报废则整单拒绝。
 */
import {
  addDays, all, get, int, nextNumber, nowStamp, periodOfDate, round2, run, text, transaction,
} from './common.js'
import { assertPeriodOpen, postAutoVoucher, removeAutoVouchers } from './voucher.js'
import {
  assertSerialsNew, assertSerialsReversibleInbound, assertSerialQty, assertSerialUnique,
  deleteSerialsOfSource, insertSerials, serialNosOf,
} from './inventory.js'
import { assertOrderConfirmApproval } from './approval-flows.js'
import { assertDocSourcePolicy } from './doc-policy.js'

const DEFAULT_TAX_RATE = 13
const ACTIVE_ORDER_STATUS = ['confirmed']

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

function writablePeriod(db, date) {
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  return period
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

function calcLine(line, defaultTaxRate) {
  const qty = round2(line.qty)
  if (!(qty > 0)) throw new Error('明细数量必须大于零。')
  const price = round2(line.price)
  if (price < 0) throw new Error('明细单价不能为负数。')
  const taxRate = taxRateOf(line.tax_rate, defaultTaxRate)
  const amount = round2(qty * price)
  const taxAmount = round2(amount * taxRate / 100)
  return { qty, price, tax_rate: taxRate, amount, tax_amount: taxAmount, total: round2(amount + taxAmount) }
}

function sumBy(list, key) {
  return round2(list.reduce((sum, item) => round2(sum + Number(item[key] || 0)), 0))
}

/**
 * 生成业务单号：前缀-期间-四位流水。
 * 演示数据里的单据号是预置的、没有登记 doc_sequences，首次取号时先按现有最大流水对齐，
 * 避免新单号与演示单据重号。
 */
function nextDocNumber(db, table, prefix, period) {
  const key = prefix + ':' + period
  const sequence = get(db, 'SELECT period, value FROM doc_sequences WHERE prefix = ?', [key])
  if (!sequence || sequence.period !== period) {
    const stem = prefix + '-' + period.replace('-', '') + '-'
    let max = 0
    for (const row of all(db, 'SELECT number FROM ' + table + ' WHERE number LIKE ?', [stem + '%'])) {
      const suffix = String(row.number).slice(stem.length)
      if (/^\d+$/.test(suffix)) max = Math.max(max, Number(suffix))
    }
    if (max > 0) {
      run(db, 'INSERT INTO doc_sequences (prefix, period, value) VALUES (?, ?, ?) ON CONFLICT(prefix) DO UPDATE SET period = excluded.period, value = excluded.value', [key, period, max])
    }
  }
  return nextNumber(db, prefix, period)
}

function writeMovement(db, input) {
  insertRow(db, 'inventory_movements', {
    number: text(input.number),
    date: input.date,
    period: periodOfDate(input.date),
    type: text(input.type),
    material_id: int(input.material_id),
    warehouse_id: int(input.warehouse_id),
    qty: round2(input.qty),
    unit_cost: round2(input.unit_cost),
    amount: round2(input.amount),
    source_type: text(input.source_type),
    source_id: input.source_id ? int(input.source_id) : null,
    batch: text(input.batch),
    remark: text(input.remark),
    created_at: nowStamp(),
  })
}

/** 按加权平均成本入库：合并库存行后重算平均成本并写流水。 */
function stockIn(db, input) {
  const qty = round2(input.qty)
  const amount = round2(input.amount)
  const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [int(input.material_id), int(input.warehouse_id)])
  if (!stock) {
    insertRow(db, 'inventory_stock', {
      material_id: int(input.material_id),
      warehouse_id: int(input.warehouse_id),
      qty,
      cost_amount: amount,
      avg_cost: qty > 0 ? round2(amount / qty) : 0,
      updated_at: nowStamp(),
    })
  } else {
    const totalQty = round2(Number(stock.qty) + qty)
    const totalCost = round2(Number(stock.cost_amount) + amount)
    run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
      totalQty, totalCost, totalQty > 0 ? round2(totalCost / totalQty) : 0, nowStamp(), stock.id,
    ])
  }
  writeMovement(db, {
    number: input.number,
    date: input.date,
    type: input.type,
    material_id: input.material_id,
    warehouse_id: input.warehouse_id,
    qty,
    unit_cost: qty > 0 ? round2(amount / qty) : 0,
    amount,
    source_type: input.source_type,
    source_id: input.source_id,
    batch: input.batch,
    remark: input.remark,
  })
  return { cost_price: qty > 0 ? round2(amount / qty) : 0, cost_amount: amount }
}

/**
 * 按指定成本价出库（采购退货与入库回滚用）：成本金额与库存减少额保持同额，
 * 库存成本不足时拒绝操作，避免出现负成本库存。
 */
function stockOutAtCost(db, input) {
  const qty = round2(input.qty)
  const unitCost = round2(input.unit_cost)
  const amount = round2(unitCost * qty)
  const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [int(input.material_id), int(input.warehouse_id)])
  const available = stock ? round2(stock.qty) : 0
  if (!stock || available + 0.004 < qty) {
    throw new Error('库存不足：' + input.material_name + ' 现有 ' + available + '，本次需要 ' + qty + '。')
  }
  if (round2(stock.cost_amount) + 0.004 < amount) {
    throw new Error('库存成本不足：' + input.material_name + ' 当前成本 ' + round2(stock.cost_amount) + '，本次需冲减 ' + amount + '，请先处理后续出入库。')
  }
  const newQty = round2(Number(stock.qty) - qty)
  const newCost = round2(Number(stock.cost_amount) - amount)
  run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
    newQty, newCost, newQty > 0 ? round2(newCost / newQty) : 0, nowStamp(), stock.id,
  ])
  writeMovement(db, {
    number: input.number,
    date: input.date,
    type: input.type,
    material_id: input.material_id,
    warehouse_id: input.warehouse_id,
    qty: -qty,
    unit_cost: unitCost,
    amount: -amount,
    source_type: input.source_type,
    source_id: input.source_id,
    batch: input.batch,
    remark: input.remark,
  })
  return { cost_price: unitCost, cost_amount: amount }
}

/** 仓库优先级：显式指定 > 采购订单默认仓 > 明细物料默认仓 > 第一间仓库。 */
function resolveWarehouseId(db, warehouseId, lines, order) {
  if (int(warehouseId)) return Number(mustRow(db, 'warehouses', warehouseId, '仓库').id)
  if (order && order.warehouse_id) return Number(order.warehouse_id)
  for (const line of lines) {
    const materialId = int(line.material_id) || (line.material ? int(line.material.id) : 0)
    if (!materialId) continue
    const material = get(db, 'SELECT default_warehouse_id FROM materials WHERE id = ?', [materialId])
    if (material && material.default_warehouse_id) return Number(material.default_warehouse_id)
  }
  const fallback = get(db, 'SELECT id FROM warehouses ORDER BY id LIMIT 1')
  if (!fallback) throw new Error('缺少仓库资料，无法确定出入库仓库。')
  return Number(fallback.id)
}

function purchaseOrderCapacity(db, orderId, lines, column) {
  const capacity = new Map()
  for (const line of all(db, 'SELECT material_id, qty, ' + column + ' FROM purchase_order_lines WHERE order_id = ?', [orderId])) {
    const key = Number(line.material_id)
    capacity.set(key, round2((capacity.get(key) || 0) + Number(line.qty) - Number(line[column])))
  }
  const requested = new Map()
  for (const line of lines) {
    if (!int(line.material_id)) throw new Error('采购明细缺少物料，无法关联采购订单。')
    const key = Number(line.material_id)
    requested.set(key, round2((requested.get(key) || 0) + Number(line.qty)))
  }
  for (const [materialId, qty] of requested.entries()) {
    const available = capacity.get(materialId) || 0
    if (qty > available + 0.004) {
      const material = get(db, 'SELECT name FROM materials WHERE id = ?', [materialId])
      const action = column === 'received_qty' ? '入库' : '开票'
      throw new Error('采购订单剩余可' + action + '数量不足：' + (material ? material.name : materialId) + ' 剩余 ' + available + '，本次 ' + qty + '。')
    }
  }
}

function resetOrderReceived(db, orderId) {
  run(db, 'UPDATE purchase_order_lines SET received_qty = 0 WHERE order_id = ?', [orderId])
  const rows = all(db, 'SELECT l.material_id, SUM(l.qty) AS qty FROM purchase_inbound_lines l ' +
    'JOIN purchase_inbounds i ON i.id = l.inbound_id WHERE i.order_id = ? AND i.status = ? GROUP BY l.material_id', [orderId, 'posted'])
  const pending = new Map(rows.map((row) => [Number(row.material_id), round2(row.qty)]))
  for (const line of all(db, 'SELECT * FROM purchase_order_lines WHERE order_id = ? ORDER BY id', [orderId])) {
    const left = pending.get(Number(line.material_id)) || 0
    if (left <= 0) continue
    const take = Math.min(left, Number(line.qty))
    run(db, 'UPDATE purchase_order_lines SET received_qty = ? WHERE id = ?', [round2(take), line.id])
    pending.set(Number(line.material_id), round2(left - take))
  }
}

function resetOrderInvoiced(db, orderId) {
  run(db, 'UPDATE purchase_order_lines SET invoiced_qty = 0 WHERE order_id = ?', [orderId])
  const rows = all(db, 'SELECT l.material_id, SUM(l.qty) AS qty FROM purchase_invoice_lines l ' +
    'JOIN purchase_invoices i ON i.id = l.invoice_id WHERE i.order_id = ? AND i.status = ? AND l.material_id IS NOT NULL GROUP BY l.material_id', [orderId, 'posted'])
  const pending = new Map(rows.map((row) => [Number(row.material_id), round2(row.qty)]))
  for (const line of all(db, 'SELECT * FROM purchase_order_lines WHERE order_id = ? ORDER BY id', [orderId])) {
    const left = pending.get(Number(line.material_id)) || 0
    if (left <= 0) continue
    const take = Math.min(left, Number(line.qty))
    run(db, 'UPDATE purchase_order_lines SET invoiced_qty = ? WHERE id = ?', [round2(take), line.id])
    pending.set(Number(line.material_id), round2(left - take))
  }
}

function syncTaxInvoice(db, input) {
  run(db, 'DELETE FROM tax_invoices WHERE source_type = ? AND source_id = ?', [input.source_type, int(input.source_id)])
  if (round2(input.total) <= 0) return
  const taxRate = Number(input.amount) > 0 ? round2(Number(input.tax_amount) / Number(input.amount) * 100) : DEFAULT_TAX_RATE
  insertRow(db, 'tax_invoices', {
    number: input.number,
    date: input.date,
    period: input.period,
    type: input.type,
    invoice_no: '',
    partner_type: input.partner_type,
    partner_id: int(input.partner_id),
    amount: round2(input.amount),
    tax_rate: taxRate,
    tax_amount: round2(input.tax_amount),
    total: round2(input.total),
    status: 'posted',
    source_type: input.source_type,
    source_id: int(input.source_id),
    remark: text(input.remark),
    created_at: nowStamp(),
  })
}

function writeDocumentVoucher(db, input) {
  const entries = input.entries.filter((entry) => round2(entry.debit) > 0 || round2(entry.credit) > 0)
  if (!entries.length) return null
  return postAutoVoucher(db, {
    date: input.date,
    type_code: text(input.type_code, '转'),
    source: input.source,
    source_id: String(input.source_id),
    summary: input.summary,
    entries,
  })
}

function listWhere(query, definition) {
  const clauses = []
  const params = []
  const alias = definition.alias
  const remarkColumn = definition.remarkColumn || alias + '.remark'
  if (text(query.status)) { clauses.push(alias + '.status = ?'); params.push(text(query.status)) }
  if (text(query.period)) { clauses.push(alias + '.period = ?'); params.push(text(query.period)) }
  if (int(query.supplierId)) { clauses.push(alias + '.supplier_id = ?'); params.push(int(query.supplierId)) }
  if (int(query.orderId)) { clauses.push(alias + '.order_id = ?'); params.push(int(query.orderId)) }
  if (int(query.warehouseId)) { clauses.push(alias + '.warehouse_id = ?'); params.push(int(query.warehouseId)) }
  if (text(query.from)) { clauses.push(alias + '.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push(alias + '.date <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(' + definition.numberColumn + ' LIKE ? OR ' + remarkColumn + ' LIKE ?' + (definition.extraSearch || '') + ')')
    params.push(like, like)
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

function countAndSum(db, sql, params, fields) {
  const row = get(db, sql, params) || {}
  const result = { count: int(row.count) }
  for (const field of fields) result[field] = round2(row[field])
  return result
}

/**
 * 采购订单列表。
 */
export function listPurchaseOrders(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'o',
    numberColumn: 'o.number',
    extraSearch: ' OR o.buyer LIKE ? OR s.name LIKE ? OR s.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(o.amount), 0) AS amount, COALESCE(SUM(o.total), 0) AS total' + from, params, ['amount', 'total'])
  const rows = all(db, 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'w.name AS warehouse_name, (SELECT COUNT(*) FROM purchase_order_lines l WHERE l.order_id = o.id) AS line_count ' +
    'FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id LEFT JOIN warehouses w ON w.id = o.warehouse_id' +
    where + ' ORDER BY o.date DESC, o.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, total: totals.total, count: totals.count } }
}

export function getPurchaseOrder(db, id) {
  // 详情补来源采购申请单号与含税合计，供订单页展示引入来源；旧账套没有来源时关联为空
  const row = get(db, 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    's.buyer AS supplier_buyer, w.name AS warehouse_name, q.number AS requisition_number, q.total AS requisition_total FROM purchase_orders o ' +
    'LEFT JOIN suppliers s ON s.id = o.supplier_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN purchase_requisitions q ON q.id = o.requisition_id WHERE o.id = ?', [int(id)])
  if (!row) throw new Error('采购订单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_order_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.order_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

function insertPurchaseOrderLines(db, orderId, lines) {
  for (const line of lines) {
    insertRow(db, 'purchase_order_lines', {
      order_id: orderId,
      material_id: line.material.id,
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
}

const REQUISITION_STATUS_LABELS = {
  draft: '草稿', submitted: '已提交', approved: '已审批', rejected: '已驳回',
  converted: '已转单', cancelled: '已作废',
}

/** 引入采购申请：只有审批通过且未转单的申请单可以作为采购订单来源，错误均为中文原因。 */
function usableRequisition(db, requisitionId) {
  const id = int(requisitionId)
  const requisition = id ? get(db, 'SELECT * FROM purchase_requisitions WHERE id = ?', [id]) : null
  if (!requisition) throw new Error('采购申请单不存在：' + (id || '（空）'))
  const number = text(requisition.number)
  if (int(requisition.order_id) || text(requisition.status) === 'converted') {
    throw new Error('采购申请单「' + number + '」已转采购订单，不能重复引入。')
  }
  if (text(requisition.status) !== 'approved') {
    const status = text(requisition.status)
    throw new Error('采购申请单「' + number + '」当前状态为「' +
      (REQUISITION_STATUS_LABELS[status] || status || '未知') + '」，只有审批通过的采购申请单才能引入采购订单。')
  }
  return requisition
}

/** 引入来源登记：document_links 记录采购申请 → 采购订单，并把申请单置为已转单、回写订单号。 */
function linkRequisitionOrder(db, requisition, orderId, orderNumber) {
  run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) '
    + 'VALUES (?, ?, ?, ?, ?, ?)',
  ['purchase_requisition', int(requisition.id), 'purchase_order', int(orderId), 'import', nowStamp()])
  run(db, 'UPDATE purchase_requisitions SET status = ?, order_id = ?, order_number = ?, converted_at = ?, updated_at = ? WHERE id = ?',
    ['converted', int(orderId), text(orderNumber), nowStamp(), nowStamp(), int(requisition.id)])
}

/**
 * 新建或修改采购订单草稿；明细金额与表头合计都在服务端重算。
 * 新建时按单据来源管控校验来源；带 requisition_id 表示从采购申请引入，来源登记与转单状态在同一事务内完成。
 */
export function savePurchaseOrder(db, body = {}) {
  const existingId = int(body.id)
  if (!existingId) assertDocSourcePolicy(db, 'purchase_order', body)
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const supplier = mustRow(db, 'suppliers', body.supplier_id, '供应商')
  const warehouseId = int(body.warehouse_id) ? Number(mustRow(db, 'warehouses', body.warehouse_id, '仓库').id) : null
  const inputs = lineInputs(body.lines, '采购订单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    return { material, ...calcLine(input, material.tax_rate), remark: text(input.remark) }
  })
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  if (existingId) {
    const current = mustRow(db, 'purchase_orders', existingId, '采购订单')
    if (current.status !== 'draft') throw new Error('只有草稿状态的采购订单可以修改。')
    assertPeriodOpen(db, current.period)
    // 更新草稿保留原来源：只有显式传入不同的申请单时才重新校验并改绑，不传则不改
    const currentRequisitionId = int(current.requisition_id)
    const requestedRequisitionId = int(body.requisition_id)
    const requisition = requestedRequisitionId && requestedRequisitionId !== currentRequisitionId
      ? usableRequisition(db, requestedRequisitionId)
      : null
    const requisitionId = requisition ? Number(requisition.id) : (currentRequisitionId || null)
    transaction(db, () => {
      run(db, 'UPDATE purchase_orders SET date = ?, period = ?, supplier_id = ?, buyer = ?, warehouse_id = ?, ' +
        'amount = ?, tax_amount = ?, total = ?, arrival_date = ?, remark = ?, requisition_id = ?, updated_at = ? WHERE id = ?', [
        date, period, supplier.id, text(body.buyer, supplier.buyer), warehouseId,
        amount, taxAmount, total, text(body.arrival_date), text(body.remark), requisitionId, nowStamp(), existingId,
      ])
      run(db, 'DELETE FROM purchase_order_lines WHERE order_id = ?', [existingId])
      insertPurchaseOrderLines(db, existingId, lines)
      if (requisition) linkRequisitionOrder(db, requisition, existingId, text(current.number))
    })
    return getPurchaseOrder(db, existingId)
  }
  let orderId = 0
  transaction(db, () => {
    const requisition = int(body.requisition_id) ? usableRequisition(db, body.requisition_id) : null
    const number = nextDocNumber(db, 'purchase_orders', 'CG', period)
    orderId = insertRow(db, 'purchase_orders', {
      number,
      date,
      period,
      supplier_id: supplier.id,
      buyer: text(body.buyer, supplier.buyer),
      warehouse_id: warehouseId,
      currency: 'CNY',
      amount,
      tax_amount: taxAmount,
      total,
      status: 'draft',
      arrival_date: text(body.arrival_date),
      remark: text(body.remark),
      requisition_id: requisition ? Number(requisition.id) : null,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    insertPurchaseOrderLines(db, orderId, lines)
    if (requisition) linkRequisitionOrder(db, requisition, orderId, number)
  })
  return getPurchaseOrder(db, orderId)
}

export function confirmPurchaseOrder(db, id) {
  const order = mustRow(db, 'purchase_orders', id, '采购订单')
  if (order.status !== 'draft') throw new Error('只有草稿状态的采购订单可以确认。')
  assertPeriodOpen(db, order.period)
  assertOrderConfirmApproval(db, 'purchase_order', order)
  run(db, 'UPDATE purchase_orders SET status = ?, updated_at = ? WHERE id = ?', ['confirmed', nowStamp(), order.id])
  return { row: getPurchaseOrder(db, order.id).row }
}

export function closePurchaseOrder(db, id) {
  const order = mustRow(db, 'purchase_orders', id, '采购订单')
  if (order.status === 'closed') throw new Error('采购订单已关闭。')
  if (order.status !== 'confirmed') throw new Error('只有已确认的采购订单可以关闭。')
  assertPeriodOpen(db, order.period)
  run(db, 'UPDATE purchase_orders SET status = ?, updated_at = ? WHERE id = ?', ['closed', nowStamp(), order.id])
  return { row: getPurchaseOrder(db, order.id).row }
}

export function deletePurchaseOrder(db, id) {
  const order = mustRow(db, 'purchase_orders', id, '采购订单')
  if (order.status !== 'draft') throw new Error('只有草稿状态的采购订单可以删除。')
  assertPeriodOpen(db, order.period)
  transaction(db, () => {
    run(db, 'DELETE FROM purchase_order_lines WHERE order_id = ?', [order.id])
    run(db, 'DELETE FROM purchase_orders WHERE id = ?', [order.id])
  })
  return { deleted: true, id: order.id }
}

/**
 * 采购入库单列表。
 */
export function listPurchaseInbounds(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'o',
    numberColumn: 'o.number',
    extraSearch: ' OR s.name LIKE ? OR s.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM purchase_inbounds o LEFT JOIN suppliers s ON s.id = o.supplier_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(o.amount), 0) AS amount' + from, params, ['amount'])
  const rows = all(db, 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'w.name AS warehouse_name, po.number AS order_number, po.status AS order_status, ' +
    'CASE WHEN o.status = \'posted\' AND (v.source IS NULL OR v.source = \'purchase_inbound\') THEN 1 ELSE 0 END AS voidable FROM purchase_inbounds o ' +
    'LEFT JOIN suppliers s ON s.id = o.supplier_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN purchase_orders po ON po.id = o.order_id LEFT JOIN vouchers v ON v.id = o.voucher_id' + where + ' ORDER BY o.date DESC, o.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, count: totals.count } }
}

export function getPurchaseInbound(db, id) {
  const row = get(db, 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'w.name AS warehouse_name, po.number AS order_number, po.status AS order_status, ' +
    'CASE WHEN o.status = \'posted\' AND (v.source IS NULL OR v.source = \'purchase_inbound\') THEN 1 ELSE 0 END AS voidable FROM purchase_inbounds o ' +
    'LEFT JOIN suppliers s ON s.id = o.supplier_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN purchase_orders po ON po.id = o.order_id LEFT JOIN vouchers v ON v.id = o.voucher_id WHERE o.id = ?', [int(id)])
  if (!row) throw new Error('采购入库单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_inbound_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.inbound_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

/**
 * 新建采购入库单草稿：按到货价登记，成本待过账时按加权平均并入库存。
 */
export function savePurchaseInbound(db, body = {}) {
  assertDocSourcePolicy(db, 'purchase_inbound', body)
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const order = int(body.order_id) ? mustRow(db, 'purchase_orders', body.order_id, '采购订单') : null
  const supplierId = int(body.supplier_id) || (order ? Number(order.supplier_id) : 0)
  const supplier = mustRow(db, 'suppliers', supplierId, '供应商')
  if (order) {
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('采购订单尚未确认，不能入库。')
    if (Number(order.supplier_id) !== Number(supplier.id)) throw new Error('入库供应商与采购订单供应商不一致。')
  }
  const inputs = lineInputs(body.lines, '采购入库单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('入库数量必须大于零。')
    const price = round2(input.price)
    if (price < 0) throw new Error('入库单价不能为负数。')
    return {
      material, qty, price, amount: round2(qty * price), batch: text(input.batch),
      serial_nos: serialNosOf(input.serial_nos).join(','), remark: text(input.remark),
    }
  })
  // 草稿只保存序列号文本：本单内跨行唯一、个数等于入库数量，全局唯一与台账创建留到过账
  assertSerialQty(assertSerialUnique(lines), '采购入库单')
  if (order) purchaseOrderCapacity(db, order.id, lines.map((line) => ({ material_id: line.material.id, qty: line.qty })), 'received_qty')
  const warehouseId = resolveWarehouseId(db, body.warehouse_id, lines, order)
  const amount = sumBy(lines, 'amount')
  const inboundId = transaction(db, () => {
    const id = insertRow(db, 'purchase_inbounds', {
      number: nextDocNumber(db, 'purchase_inbounds', 'RK', period),
      date,
      period,
      order_id: order ? order.id : null,
      supplier_id: supplier.id,
      warehouse_id: warehouseId,
      amount,
      status: 'draft',
      remark: text(body.remark),
      created_by: text(body.created_by, '系统'),
      created_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'purchase_inbound_lines', {
        inbound_id: id,
        material_id: line.material.id,
        qty: line.qty,
        price: line.price,
        amount: line.amount,
        batch: line.batch,
        serial_nos: line.serial_nos,
        remark: line.remark,
      })
    }
    return id
  })
  return getPurchaseInbound(db, inboundId)
}

/**
 * 采购入库过账：库存按到货价加权入库，生成暂估凭证（借 1403 贷 2202），
 * 不生成正式应付单，等采购发票到票后再由发票过账冲回暂估并确认应付。
 */
export function postPurchaseInbound(db, id) {
  const inbound = mustRow(db, 'purchase_inbounds', id, '采购入库单')
  if (inbound.status !== 'draft') throw new Error('只有草稿状态的采购入库单可以过账。')
  assertPeriodOpen(db, inbound.period)
  const lines = all(db, 'SELECT l.*, m.name AS material_name FROM purchase_inbound_lines l ' +
    'LEFT JOIN materials m ON m.id = l.material_id WHERE l.inbound_id = ? ORDER BY l.id', [inbound.id])
  if (!lines.length) throw new Error('采购入库单没有明细，不能过账。')
  // 序列号先整体校验：数量必须等于入库数量、本单内唯一、全局唯一，任一不满足整单拒绝
  const serialEntries = assertSerialUnique(lines)
  assertSerialQty(serialEntries, '采购入库单')
  assertSerialsNew(db, serialEntries, { label: '采购入库单' })
  let order = null
  if (inbound.order_id) {
    order = mustRow(db, 'purchase_orders', inbound.order_id, '采购订单')
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('采购订单尚未确认，不能入库。')
    if (Number(order.supplier_id) !== Number(inbound.supplier_id)) throw new Error('入库供应商与采购订单供应商不一致。')
    purchaseOrderCapacity(db, order.id, lines.map((line) => ({ material_id: line.material_id, qty: line.qty })), 'received_qty')
  }
  const amount = sumBy(lines, 'amount')
  const voucher = writeDocumentVoucher(db, {
    date: inbound.date,
    source: 'purchase_inbound',
    source_id: inbound.id,
    summary: '采购入库暂估 ' + inbound.number,
    entries: [
      { account_code: '1403', debit: amount, summary: '原材料暂估入库' },
      { account_code: '2202', credit: amount, summary: '暂估应付材料款', supplier_id: Number(inbound.supplier_id) },
    ],
  })
  try {
    transaction(db, () => {
      for (const line of lines) {
        stockIn(db, {
          number: inbound.number,
          date: inbound.date,
          type: 'purchase_in',
          material_id: line.material_id,
          warehouse_id: inbound.warehouse_id,
          qty: line.qty,
          amount: line.amount,
          source_type: 'purchase_inbound',
          source_id: inbound.id,
          batch: line.batch,
          remark: line.remark,
        })
        run(db, 'UPDATE purchase_inbound_lines SET price = ?, amount = ? WHERE id = ?', [round2(line.price), round2(line.amount), line.id])
      }
      // 序列号与库存写入同事务：按行创建在库记录，来源记到本入库单，后续出库/作废以来源校验归属
      if (serialEntries.length) {
        insertSerials(db, serialEntries, {
          sourceType: 'purchase_inbound',
          sourceId: Number(inbound.id),
          warehouseId: Number(inbound.warehouse_id),
          date: inbound.date,
        })
      }
      run(db, 'UPDATE purchase_inbounds SET amount = ?, status = ?, posted_at = ?, voucher_id = ? WHERE id = ?', [
        amount, 'posted', nowStamp(), voucher ? voucher.id : null, inbound.id,
      ])
      if (order) resetOrderReceived(db, order.id)
    })
  } catch (error) {
    if (voucher) {
      try { removeAutoVouchers(db, 'purchase_inbound', String(inbound.id)) } catch { /* 补偿失败时保留原始错误 */ }
    }
    throw new Error('采购入库过账失败：' + (error && error.message ? error.message : error))
  }
  return { ...getPurchaseInbound(db, inbound.id), voucher }
}

/**
 * 采购入库反审核：仅未结账且尚未被发票冲暂估时可用，按原到货价回滚库存与暂估凭证。
 */
export function voidPurchaseInbound(db, id) {
  const inbound = mustRow(db, 'purchase_inbounds', id, '采购入库单')
  if (inbound.status !== 'posted') throw new Error('只有已过账的采购入库单可以反审核。')
  assertPeriodOpen(db, inbound.period)
  const voucher = inbound.voucher_id ? get(db, 'SELECT * FROM vouchers WHERE id = ?', [inbound.voucher_id]) : null
  if (voucher && voucher.source !== 'purchase_inbound') throw new Error('采购入库单已被发票冲暂估，请先反审核对应采购发票。')
  const lines = all(db, 'SELECT l.*, m.name AS material_name FROM purchase_inbound_lines l ' +
    'LEFT JOIN materials m ON m.id = l.material_id WHERE l.inbound_id = ? ORDER BY l.id', [inbound.id])
  // 序列号已出库/报废时整单拒绝，提示先作废引用它的出库单；历史缺失的序列号只逆回库存数量
  const serialEntries = assertSerialUnique(lines)
  assertSerialQty(serialEntries, '采购入库单')
  assertSerialsReversibleInbound(db, serialEntries, { sourceType: 'purchase_inbound', sourceId: Number(inbound.id) })
  transaction(db, () => {
    for (const line of lines) {
      stockOutAtCost(db, {
        number: inbound.number,
        date: inbound.date,
        type: 'purchase_in_void',
        material_id: line.material_id,
        material_name: text(line.material_name, '物料 ' + line.material_id),
        warehouse_id: inbound.warehouse_id,
        qty: line.qty,
        unit_cost: line.price,
        source_type: 'purchase_inbound',
        source_id: inbound.id,
        batch: line.batch,
        remark: '入库反审核',
      })
    }
    if (serialEntries.length) {
      deleteSerialsOfSource(db, serialEntries, { sourceType: 'purchase_inbound', sourceId: Number(inbound.id) })
    }
    run(db, "DELETE FROM inventory_movements WHERE source_type = 'purchase_inbound' AND source_id = ?", [inbound.id])
    removeAutoVouchers(db, 'purchase_inbound', String(inbound.id))
    run(db, 'UPDATE purchase_inbounds SET status = ?, posted_at = NULL, voucher_id = NULL WHERE id = ?', ['draft', inbound.id])
    if (inbound.order_id) resetOrderReceived(db, inbound.order_id)
  })
  return getPurchaseInbound(db, inbound.id)
}

export function deletePurchaseInbound(db, id) {
  const inbound = mustRow(db, 'purchase_inbounds', id, '采购入库单')
  if (inbound.status !== 'draft') throw new Error('只有草稿状态的采购入库单可以删除，已过账请先反审核。')
  assertPeriodOpen(db, inbound.period)
  transaction(db, () => {
    run(db, 'DELETE FROM purchase_inbound_lines WHERE inbound_id = ?', [inbound.id])
    run(db, 'DELETE FROM purchase_inbounds WHERE id = ?', [inbound.id])
  })
  return { deleted: true, id: inbound.id }
}

/**
 * 找出同一采购订单下已过账、但仍挂着暂估凭证的入库单。
 * 发票到票时用这些暂估金额生成冲回分录，避免 1403 与 2202 被重复计入。
 */
function provisionalInbounds(db, orderId) {
  const result = []
  for (const inbound of all(db, "SELECT * FROM purchase_inbounds WHERE order_id = ? AND status = 'posted' AND voucher_id IS NOT NULL ORDER BY id", [orderId])) {
    const voucher = get(db, 'SELECT id, source FROM vouchers WHERE id = ?', [inbound.voucher_id])
    if (voucher && voucher.source === 'purchase_inbound') result.push({ inbound, voucher })
  }
  return result
}

/**
 * 采购发票列表。
 */
export function listPurchaseInvoices(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'i',
    numberColumn: 'i.number',
    extraSearch: ' OR s.name LIKE ? OR s.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM purchase_invoices i LEFT JOIN suppliers s ON s.id = i.supplier_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(i.amount), 0) AS amount, ' +
    'COALESCE(SUM(i.tax_amount), 0) AS tax_amount, COALESCE(SUM(i.total), 0) AS total' + from, params, ['amount', 'tax_amount', 'total'])
  const rows = all(db, 'SELECT i.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'po.number AS order_number, po.status AS order_status, p.number AS payable_number, ' +
    'CASE WHEN i.status = \'posted\' AND COALESCE(p.paid_amount, 0) <= 0.004 THEN 1 ELSE 0 END AS voidable FROM purchase_invoices i ' +
    'LEFT JOIN suppliers s ON s.id = i.supplier_id LEFT JOIN purchase_orders po ON po.id = i.order_id ' +
    'LEFT JOIN payables p ON p.id = i.payable_id' + where + ' ORDER BY i.date DESC, i.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, tax_amount: totals.tax_amount, total: totals.total, count: totals.count } }
}

export function getPurchaseInvoice(db, id) {
  const row = get(db, 'SELECT i.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'po.number AS order_number, po.status AS order_status, p.number AS payable_number, ' +
    'CASE WHEN i.status = \'posted\' AND COALESCE(p.paid_amount, 0) <= 0.004 THEN 1 ELSE 0 END AS voidable FROM purchase_invoices i ' +
    'LEFT JOIN suppliers s ON s.id = i.supplier_id LEFT JOIN purchase_orders po ON po.id = i.order_id ' +
    'LEFT JOIN payables p ON p.id = i.payable_id WHERE i.id = ?', [int(id)])
  if (!row) throw new Error('采购发票不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_invoice_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.invoice_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

/**
 * 新建采购发票草稿：行金额按数量、单价与税率重算，允许无物料的名称行。
 */
export function savePurchaseInvoice(db, body = {}) {
  assertDocSourcePolicy(db, 'purchase_invoice', body)
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const order = int(body.order_id) ? mustRow(db, 'purchase_orders', body.order_id, '采购订单') : null
  const supplierId = int(body.supplier_id) || (order ? Number(order.supplier_id) : 0)
  const supplier = mustRow(db, 'suppliers', supplierId, '供应商')
  if (order) {
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('采购订单尚未确认，不能开票。')
    if (Number(order.supplier_id) !== Number(supplier.id)) throw new Error('开票供应商与采购订单供应商不一致。')
  }
  const inputs = lineInputs(body.lines, '采购发票')
  const lines = inputs.map((input) => {
    const material = int(input.material_id) ? mustRow(db, 'materials', input.material_id, '物料') : null
    const name = text(input.name) || (material ? material.name : '')
    if (!name) throw new Error('采购发票明细需要物料或商品名称。')
    return { material, name, ...calcLine(input, material ? material.tax_rate : DEFAULT_TAX_RATE) }
  })
  if (order) {
    if (!lines.every((line) => line.material)) throw new Error('关联采购订单的发票明细必须选择物料。')
    purchaseOrderCapacity(db, order.id, lines.map((line) => ({ material_id: line.material.id, qty: line.qty })), 'invoiced_qty')
  }
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  if (total <= 0) throw new Error('采购发票金额不能为零。')
  const invoiceId = transaction(db, () => {
    const id = insertRow(db, 'purchase_invoices', {
      number: nextDocNumber(db, 'purchase_invoices', 'FP-CG', period),
      date,
      period,
      order_id: order ? order.id : null,
      supplier_id: supplier.id,
      amount,
      tax_amount: taxAmount,
      total,
      status: 'draft',
      payable_id: null,
      remark: text(body.remark),
      created_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'purchase_invoice_lines', {
        invoice_id: id,
        material_id: line.material ? line.material.id : null,
        name: line.name,
        qty: line.qty,
        price: line.price,
        tax_rate: line.tax_rate,
        amount: line.amount,
        tax_amount: line.tax_amount,
        total: line.total,
      })
    }
    return id
  })
  return getPurchaseInvoice(db, invoiceId)
}

/**
 * 采购发票过账：确认应付单与进项税凭证；若同一订单已有暂估入库，
 * 在同一张凭证里按暂估金额冲回（借 2202 贷 1403）后再按发票金额入账，
 * 净效果等于「以发票为准」，且入库单仍可追溯暂估凭证。
 */
export function postPurchaseInvoice(db, id) {
  const invoice = mustRow(db, 'purchase_invoices', id, '采购发票')
  if (invoice.status !== 'draft') throw new Error('只有草稿状态的采购发票可以过账。')
  assertPeriodOpen(db, invoice.period)
  const lines = all(db, 'SELECT l.*, m.name AS material_name FROM purchase_invoice_lines l ' +
    'LEFT JOIN materials m ON m.id = l.material_id WHERE l.invoice_id = ? ORDER BY l.id', [invoice.id])
  if (!lines.length) throw new Error('采购发票没有明细，不能过账。')
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  if (total <= 0) throw new Error('采购发票金额不能为零，不能过账。')
  const supplier = mustRow(db, 'suppliers', invoice.supplier_id, '供应商')
  let order = null
  let reversed = []
  if (invoice.order_id) {
    order = mustRow(db, 'purchase_orders', invoice.order_id, '采购订单')
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('采购订单尚未确认，不能开票。')
    if (!lines.every((line) => line.material_id)) throw new Error('关联采购订单的发票明细必须选择物料。')
    purchaseOrderCapacity(db, order.id, lines, 'invoiced_qty')
    reversed = provisionalInbounds(db, order.id)
    const reverseTotal = round2(reversed.reduce((sum, item) => round2(sum + Number(item.inbound.amount)), 0))
    // 部分开票时暂不冲暂估，等发票覆盖全部入库金额后再一次性冲回，避免把未到票部分提前冲掉。
    if (reverseTotal > amount + 0.004) reversed = []
  }
  const entries = []
  for (const item of reversed) {
    const reverseAmount = round2(item.inbound.amount)
    if (reverseAmount <= 0) continue
    entries.push({ account_code: '2202', debit: reverseAmount, summary: '冲回暂估应付 ' + item.inbound.number, supplier_id: Number(supplier.id) })
    entries.push({ account_code: '1403', credit: reverseAmount, summary: '冲回暂估原材料 ' + item.inbound.number })
  }
  entries.push({ account_code: '1403', debit: amount, summary: '采购原材料' })
  entries.push({ account_code: '22210101', debit: taxAmount, summary: '进项税额' })
  entries.push({ account_code: '2202', credit: total, summary: '应付材料款', supplier_id: Number(supplier.id) })
  const voucher = writeDocumentVoucher(db, {
    date: invoice.date,
    source: 'purchase_invoice',
    source_id: invoice.id,
    summary: '采购发票 ' + supplier.name + (reversed.length ? '（含冲暂估）' : ''),
    entries,
  })
  try {
    transaction(db, () => {
      const payableId = insertRow(db, 'payables', {
        number: nextDocNumber(db, 'payables', 'AP', invoice.period),
        date: invoice.date,
        period: invoice.period,
        supplier_id: supplier.id,
        source_type: 'purchase_invoice',
        source_id: invoice.id,
        currency: 'CNY',
        amount: total,
        tax_amount: taxAmount,
        paid_amount: 0,
        balance: total,
        due_date: addDays(invoice.date, Number(supplier.payment_days) || 30),
        status: 'open',
        buyer: text(supplier.buyer),
        remark: text(invoice.remark),
        created_at: nowStamp(),
      })
      run(db, 'UPDATE purchase_invoices SET amount = ?, tax_amount = ?, total = ?, status = ?, payable_id = ?, ' +
        'posted_at = ?, voucher_id = ? WHERE id = ?', [
        amount, taxAmount, total, 'posted', payableId, nowStamp(), voucher ? voucher.id : null, invoice.id,
      ])
      if (voucher) {
        // 入库单的 voucher_id 改指向发票凭证，表示暂估已被冲回；反审核发票时再还原。
        for (const item of reversed) run(db, 'UPDATE purchase_inbounds SET voucher_id = ? WHERE id = ?', [voucher.id, item.inbound.id])
      }
      syncTaxInvoice(db, {
        number: invoice.number,
        date: invoice.date,
        period: invoice.period,
        type: 'input',
        partner_type: 'supplier',
        partner_id: supplier.id,
        amount,
        tax_amount: taxAmount,
        total,
        source_type: 'purchase_invoice',
        source_id: invoice.id,
        remark: '采购发票',
      })
      if (order) resetOrderInvoiced(db, order.id)
    })
  } catch (error) {
    if (voucher) {
      try { removeAutoVouchers(db, 'purchase_invoice', String(invoice.id)) } catch { /* 补偿失败时保留原始错误 */ }
    }
    throw new Error('采购发票过账失败：' + (error && error.message ? error.message : error))
  }
  return { ...getPurchaseInvoice(db, invoice.id), voucher, reversedInbounds: reversed.length }
}

/**
 * 采购发票反审核：仅未结账且未付款核销时可用，回滚应付单、税务台账与订单数量，
 * 还原被冲回暂估入库单的凭证关联后删除发票凭证。
 */
export function voidPurchaseInvoice(db, id) {
  const invoice = mustRow(db, 'purchase_invoices', id, '采购发票')
  if (invoice.status !== 'posted') throw new Error('只有已过账的采购发票可以反审核。')
  assertPeriodOpen(db, invoice.period)
  const payable = invoice.payable_id ? get(db, 'SELECT * FROM payables WHERE id = ?', [invoice.payable_id]) : null
  if (payable && round2(payable.paid_amount) > 0.004) {
    throw new Error('采购发票已付款核销，不能反审核，请先取消对应付款单。')
  }
  transaction(db, () => {
    if (invoice.voucher_id) {
      for (const inbound of all(db, 'SELECT * FROM purchase_inbounds WHERE voucher_id = ?', [invoice.voucher_id])) {
        const provisional = get(db, "SELECT id FROM vouchers WHERE source = 'purchase_inbound' AND source_id = ? ORDER BY id DESC LIMIT 1", [String(inbound.id)])
        run(db, 'UPDATE purchase_inbounds SET voucher_id = ? WHERE id = ?', [provisional ? provisional.id : null, inbound.id])
      }
    }
    if (payable) {
      run(db, 'DELETE FROM payment_allocations WHERE payable_id = ?', [payable.id])
      run(db, 'DELETE FROM payables WHERE id = ?', [payable.id])
    }
    run(db, "DELETE FROM tax_invoices WHERE source_type = 'purchase_invoice' AND source_id = ?", [invoice.id])
    removeAutoVouchers(db, 'purchase_invoice', String(invoice.id))
    run(db, 'UPDATE purchase_invoices SET status = ?, payable_id = NULL, posted_at = NULL, voucher_id = NULL WHERE id = ?', ['draft', invoice.id])
    if (invoice.order_id) resetOrderInvoiced(db, invoice.order_id)
  })
  return getPurchaseInvoice(db, invoice.id)
}

export function deletePurchaseInvoice(db, id) {
  const invoice = mustRow(db, 'purchase_invoices', id, '采购发票')
  if (invoice.status !== 'draft') throw new Error('只有草稿状态的采购发票可以删除，已过账请先反审核。')
  assertPeriodOpen(db, invoice.period)
  transaction(db, () => {
    run(db, 'DELETE FROM purchase_invoice_lines WHERE invoice_id = ?', [invoice.id])
    run(db, 'DELETE FROM purchase_invoices WHERE id = ?', [invoice.id])
  })
  return { deleted: true, id: invoice.id }
}

/**
 * 采购退货列表。
 */
export function listPurchaseReturns(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'r',
    numberColumn: 'r.number',
    remarkColumn: 'r.reason',
    extraSearch: ' OR s.name LIKE ? OR s.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM purchase_returns r LEFT JOIN suppliers s ON s.id = r.supplier_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(r.amount), 0) AS amount, ' +
    'COALESCE(SUM(r.tax_amount), 0) AS tax_amount, COALESCE(SUM(r.total), 0) AS total' + from, params, ['amount', 'tax_amount', 'total'])
  const rows = all(db, 'SELECT r.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'w.name AS warehouse_name FROM purchase_returns r ' +
    'LEFT JOIN suppliers s ON s.id = r.supplier_id LEFT JOIN warehouses w ON w.id = r.warehouse_id' +
    where + ' ORDER BY r.date DESC, r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, tax_amount: totals.tax_amount, total: totals.total, count: totals.count } }
}

export function getPurchaseReturn(db, id) {
  const row = get(db, 'SELECT r.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'w.name AS warehouse_name FROM purchase_returns r ' +
    'LEFT JOIN suppliers s ON s.id = r.supplier_id LEFT JOIN warehouses w ON w.id = r.warehouse_id WHERE r.id = ?', [int(id)])
  if (!row) throw new Error('采购退货单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_return_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.return_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

/**
 * 新建采购退货单草稿：按原采购价登记，退货金额与税额由服务端重算。
 */
export function savePurchaseReturn(db, body = {}) {
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const order = int(body.order_id) ? mustRow(db, 'purchase_orders', body.order_id, '采购订单') : null
  const supplierId = int(body.supplier_id) || (order ? Number(order.supplier_id) : 0)
  const supplier = mustRow(db, 'suppliers', supplierId, '供应商')
  if (order && Number(order.supplier_id) !== Number(supplier.id)) throw new Error('退货供应商与采购订单供应商不一致。')
  const inputs = lineInputs(body.lines, '采购退货单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    return { material, ...calcLine(input, material.tax_rate) }
  })
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  const warehouseId = resolveWarehouseId(db, body.warehouse_id, lines, order)
  const returnId = transaction(db, () => {
    const id = insertRow(db, 'purchase_returns', {
      number: nextDocNumber(db, 'purchase_returns', 'CT', period),
      date,
      period,
      supplier_id: supplier.id,
      warehouse_id: warehouseId,
      amount,
      tax_amount: taxAmount,
      total,
      status: 'draft',
      reason: text(body.reason),
      created_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'purchase_return_lines', {
        return_id: id,
        material_id: line.material.id,
        qty: line.qty,
        price: line.price,
        amount: line.amount,
      })
    }
    return id
  })
  return getPurchaseReturn(db, returnId)
}

/**
 * 采购退货过账：按原采购价出库（与退货明细金额一致，保证库存与 1403 勾稽），
 * 生成红字应付与进项税冲回凭证（借 2202 贷 1403 与 22210101）。
 */
export function postPurchaseReturn(db, id) {
  const doc = mustRow(db, 'purchase_returns', id, '采购退货单')
  if (doc.status !== 'draft') throw new Error('只有草稿状态的采购退货单可以过账。')
  assertPeriodOpen(db, doc.period)
  const lines = all(db, 'SELECT l.*, m.name AS material_name FROM purchase_return_lines l ' +
    'LEFT JOIN materials m ON m.id = l.material_id WHERE l.return_id = ? ORDER BY l.id', [doc.id])
  if (!lines.length) throw new Error('采购退货单没有明细，不能过账。')
  const warehouseId = Number(doc.warehouse_id) || resolveWarehouseId(db, null, lines, null)
  const amount = sumBy(lines, 'amount')
  const taxAmount = round2(doc.tax_amount)
  const total = round2(amount + taxAmount)
  const voucher = writeDocumentVoucher(db, {
    date: doc.date,
    source: 'purchase_return',
    source_id: doc.id,
    summary: '采购退货 ' + doc.number,
    entries: [
      { account_code: '2202', debit: total, summary: '应付材料款冲回', supplier_id: Number(doc.supplier_id) },
      { account_code: '1403', credit: amount, summary: '原材料退货出库' },
      { account_code: '22210101', credit: taxAmount, summary: '进项税额转出' },
    ],
  })
  try {
    transaction(db, () => {
      for (const line of lines) {
        stockOutAtCost(db, {
          number: doc.number,
          date: doc.date,
          type: 'purchase_return',
          material_id: line.material_id,
          material_name: text(line.material_name, '物料 ' + line.material_id),
          warehouse_id: warehouseId,
          qty: line.qty,
          unit_cost: line.price,
          source_type: 'purchase_return',
          source_id: doc.id,
          batch: '',
          remark: '采购退货出库',
        })
      }
      run(db, 'UPDATE purchase_returns SET warehouse_id = ?, amount = ?, tax_amount = ?, total = ?, status = ?, ' +
        'posted_at = ?, voucher_id = ? WHERE id = ?', [
        warehouseId, amount, taxAmount, total, 'posted', nowStamp(), voucher ? voucher.id : null, doc.id,
      ])
    })
  } catch (error) {
    if (voucher) {
      try { removeAutoVouchers(db, 'purchase_return', String(doc.id)) } catch { /* 补偿失败时保留原始错误 */ }
    }
    throw new Error('采购退货过账失败：' + (error && error.message ? error.message : error))
  }
  return { ...getPurchaseReturn(db, doc.id), voucher }
}

/**
 * 采购退货反审核：回滚退货出库数量与成本，删除红字凭证（仅未结账期间）。
 */
export function voidPurchaseReturn(db, id) {
  const doc = mustRow(db, 'purchase_returns', id, '采购退货单')
  if (doc.status !== 'posted') throw new Error('只有已过账的采购退货单可以反审核。')
  assertPeriodOpen(db, doc.period)
  const lines = all(db, 'SELECT * FROM purchase_return_lines WHERE return_id = ? ORDER BY id', [doc.id])
  transaction(db, () => {
    for (const line of lines) {
      stockIn(db, {
        number: doc.number,
        date: doc.date,
        type: 'purchase_return_void',
        material_id: line.material_id,
        warehouse_id: doc.warehouse_id,
        qty: line.qty,
        amount: round2(Number(line.price) * Number(line.qty)),
        source_type: 'purchase_return',
        source_id: doc.id,
        batch: '',
        remark: '采购退货反审核',
      })
    }
    run(db, "DELETE FROM inventory_movements WHERE source_type = 'purchase_return' AND source_id = ?", [doc.id])
    removeAutoVouchers(db, 'purchase_return', String(doc.id))
    run(db, 'UPDATE purchase_returns SET status = ?, posted_at = NULL, voucher_id = NULL WHERE id = ?', ['draft', doc.id])
  })
  return getPurchaseReturn(db, doc.id)
}

export function deletePurchaseReturn(db, id) {
  const doc = mustRow(db, 'purchase_returns', id, '采购退货单')
  if (doc.status !== 'draft') throw new Error('只有草稿状态的采购退货单可以删除，已过账请先反审核。')
  assertPeriodOpen(db, doc.period)
  transaction(db, () => {
    run(db, 'DELETE FROM purchase_return_lines WHERE return_id = ?', [doc.id])
    run(db, 'DELETE FROM purchase_returns WHERE id = ?', [doc.id])
  })
  return { deleted: true, id: doc.id }
}
