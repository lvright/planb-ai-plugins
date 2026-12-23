/**
 * 销售单据服务：销售订单、销售出库、销售发票与销售退货。
 *
 * 金额、税额与库存成本全部由服务端按明细重算，不信任前端金额；所有写操作先校验
 * 会计期间与单据状态，过账先生成自动凭证再在事务里写业务表。这样安排是因为
 * postAutoVoucher 自带事务，嵌套进外层 BEGIN 会报错，业务写入失败时用
 * removeAutoVouchers 补偿删除刚生成的凭证。出库明细可带序列号：过账时逐条核销
 * 当前仓库在库序列号为已出库，作废时恢复在库。
 */
import {
  addDays, all, get, int, nextNumber, nowStamp, periodOfDate, round2, run, text, transaction,
} from './common.js'
import { assertPeriodOpen, postAutoVoucher, removeAutoVouchers } from './voucher.js'
import {
  assertSerialsInStock, assertSerialsRestorable, assertSerialQty, assertSerialUnique,
  consumeSerials, restoreSerials, serialNosOf,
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

/** 校验单据日期对应期间可写，返回期间 YYYY-MM。 */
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

/** 计算明细行金额：不含税金额、税额、价税合计均由数量和单价重算。 */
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

/** 按加权平均成本出库：扣减数量与成本金额并写流水，返回实际出库成本。 */
function stockOut(db, input) {
  const qty = round2(input.qty)
  const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [int(input.material_id), int(input.warehouse_id)])
  if (!stock || round2(Number(stock.qty) - qty) < -0.004) {
    const available = stock ? round2(stock.qty) : 0
    throw new Error('库存不足：' + input.material_name + ' 现有 ' + available + '，本次需要 ' + qty + '。')
  }
  const unitCost = Number(stock.qty) > 0 ? Number(stock.cost_amount) / Number(stock.qty) : 0
  const costAmount = round2(unitCost * qty)
  const newQty = round2(Number(stock.qty) - qty)
  const newCost = round2(Math.max(0, Number(stock.cost_amount) - costAmount))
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
    unit_cost: round2(unitCost),
    amount: -costAmount,
    source_type: input.source_type,
    source_id: input.source_id,
    batch: input.batch,
    remark: input.remark,
  })
  return { cost_price: round2(unitCost), cost_amount: costAmount }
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

/** 仓库优先级：显式指定 > 销售订单默认仓 > 明细物料默认仓 > 第一间仓库。 */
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

function salesOrderCapacity(db, orderId, lines, column) {
  const capacity = new Map()
  for (const line of all(db, 'SELECT material_id, qty, ' + column + ' FROM sales_order_lines WHERE order_id = ?', [orderId])) {
    const key = Number(line.material_id)
    capacity.set(key, round2((capacity.get(key) || 0) + Number(line.qty) - Number(line[column])))
  }
  const requested = new Map()
  for (const line of lines) {
    if (!int(line.material_id)) throw new Error('销售明细缺少物料，无法关联销售订单。')
    const key = Number(line.material_id)
    requested.set(key, round2((requested.get(key) || 0) + Number(line.qty)))
  }
  for (const [materialId, qty] of requested.entries()) {
    const available = capacity.get(materialId) || 0
    if (qty > available + 0.004) {
      const material = get(db, 'SELECT name FROM materials WHERE id = ?', [materialId])
      const action = column === 'delivered_qty' ? '出库' : '开票'
      throw new Error('销售订单剩余可' + action + '数量不足：' + (material ? material.name : materialId) + ' 剩余 ' + available + '，本次 ' + qty + '。')
    }
  }
}

/** 销售订单关联的销售合同：必须存在且为执行中，否则拒绝把订单挂到合同上。 */
function activeContractOf(db, contractId) {
  const contract = get(db, 'SELECT * FROM sales_contracts WHERE id = ?', [int(contractId)])
  if (!contract) throw new Error('销售合同不存在。')
  if (text(contract.status) !== 'active') throw new Error('销售合同不是执行中状态，不能关联销售订单。')
  return contract
}

/** 合同明细数量按物料汇总；合同服务已禁止同一物料重复，这里仍合并防御历史数据。 */
function contractQtyOf(db, contractId) {
  const map = new Map()
  for (const line of all(db, 'SELECT material_id, qty FROM sales_contract_lines WHERE contract_id = ?', [int(contractId)])) {
    const key = Number(line.material_id)
    map.set(key, round2((map.get(key) || 0) + Number(line.qty)))
  }
  return map
}

/** 合同累计下单数量：只统计未取消的销售订单，编辑订单时排除自身。 */
function contractOrderedQtyOf(db, contractId, excludeOrderId) {
  const map = new Map()
  const exclude = int(excludeOrderId)
  const rows = all(db, 'SELECT l.material_id, COALESCE(SUM(l.qty), 0) AS qty FROM sales_order_lines l ' +
    'JOIN sales_orders o ON o.id = l.order_id WHERE o.contract_id = ? AND o.status <> ?' +
    (exclude ? ' AND o.id <> ?' : '') + ' GROUP BY l.material_id',
  exclude ? [int(contractId), 'cancelled', exclude] : [int(contractId), 'cancelled'])
  for (const row of rows) map.set(Number(row.material_id), round2(row.qty))
  return map
}

/**
 * 校验订单与合同的执行约束：客户一致、明细物料都在合同内、按物料累计下单数量不超过合同数量。
 * 数量按非取消订单累计，编辑草稿时排除当前订单，避免自身数量被重复计算。
 */
function assertContractCapacity(db, contract, customerId, lines, excludeOrderId) {
  if (Number(contract.customer_id) !== Number(customerId)) throw new Error('销售订单客户与销售合同客户不一致。')
  const limit = contractQtyOf(db, contract.id)
  const requested = new Map()
  for (const line of lines) {
    const key = Number(line.material_id)
    if (!limit.has(key)) {
      const material = get(db, 'SELECT name FROM materials WHERE id = ?', [key])
      throw new Error('销售订单明细物料不在合同中：' + (material ? material.name : key) + '。')
    }
    requested.set(key, round2((requested.get(key) || 0) + Number(line.qty)))
  }
  const ordered = contractOrderedQtyOf(db, contract.id, excludeOrderId)
  for (const [materialId, qty] of requested.entries()) {
    const contractQty = limit.get(materialId) || 0
    const used = ordered.get(materialId) || 0
    const remaining = round2(contractQty - used)
    if (qty > remaining + 0.004) {
      const material = get(db, 'SELECT name FROM materials WHERE id = ?', [materialId])
      throw new Error('销售合同剩余可下单数量不足：' + (material ? material.name : materialId) +
        ' 合同 ' + contractQty + '，已下单 ' + used + '，剩余 ' + remaining + '，本次 ' + qty + '。')
    }
  }
}

function resetOrderDelivered(db, orderId) {
  run(db, 'UPDATE sales_order_lines SET delivered_qty = 0 WHERE order_id = ?', [orderId])
  const rows = all(db, 'SELECT l.material_id, SUM(l.qty) AS qty FROM sales_outbound_lines l ' +
    'JOIN sales_outbounds o ON o.id = l.outbound_id WHERE o.order_id = ? AND o.status = ? GROUP BY l.material_id', [orderId, 'posted'])
  const pending = new Map(rows.map((row) => [Number(row.material_id), round2(row.qty)]))
  for (const line of all(db, 'SELECT * FROM sales_order_lines WHERE order_id = ? ORDER BY id', [orderId])) {
    const left = pending.get(Number(line.material_id)) || 0
    if (left <= 0) continue
    const take = Math.min(left, Number(line.qty))
    run(db, 'UPDATE sales_order_lines SET delivered_qty = ? WHERE id = ?', [round2(take), line.id])
    pending.set(Number(line.material_id), round2(left - take))
  }
}

function resetOrderInvoiced(db, orderId) {
  run(db, 'UPDATE sales_order_lines SET invoiced_qty = 0 WHERE order_id = ?', [orderId])
  const rows = all(db, 'SELECT l.material_id, SUM(l.qty) AS qty FROM sales_invoice_lines l ' +
    'JOIN sales_invoices i ON i.id = l.invoice_id WHERE i.order_id = ? AND i.status = ? AND l.material_id IS NOT NULL GROUP BY l.material_id', [orderId, 'posted'])
  const pending = new Map(rows.map((row) => [Number(row.material_id), round2(row.qty)]))
  for (const line of all(db, 'SELECT * FROM sales_order_lines WHERE order_id = ? ORDER BY id', [orderId])) {
    const left = pending.get(Number(line.material_id)) || 0
    if (left <= 0) continue
    const take = Math.min(left, Number(line.qty))
    run(db, 'UPDATE sales_order_lines SET invoiced_qty = ? WHERE id = ?', [round2(take), line.id])
    pending.set(Number(line.material_id), round2(left - take))
  }
}

/** 同步税务发票台账：同一来源的发票行先删后插，保证过账与反审核幂等。 */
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
  if (int(query.customerId)) { clauses.push(alias + '.customer_id = ?'); params.push(int(query.customerId)) }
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
 * 销售订单列表。
 */
export function listSalesOrders(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'o',
    numberColumn: 'o.number',
    extraSearch: ' OR o.salesman LIKE ? OR c.name LIKE ? OR c.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(o.amount), 0) AS amount, COALESCE(SUM(o.total), 0) AS total' + from, params, ['amount', 'total'])
  const rows = all(db, 'SELECT o.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'w.name AS warehouse_name, sc.number AS contract_number, q.number AS quotation_number, ' +
    '(SELECT COUNT(*) FROM sales_order_lines l WHERE l.order_id = o.id) AS line_count ' +
    'FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN sales_contracts sc ON sc.id = o.contract_id LEFT JOIN sales_quotations q ON q.id = o.quotation_id' +
    where + ' ORDER BY o.date DESC, o.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, total: totals.total, count: totals.count } }
}

/** 销售订单详情，明细带物料名称与单位。 */
export function getSalesOrder(db, id) {
  const row = get(db, 'SELECT o.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'c.salesman AS customer_salesman, w.name AS warehouse_name, sc.number AS contract_number, ' +
    'q.number AS quotation_number FROM sales_orders o ' +
    'LEFT JOIN customers c ON c.id = o.customer_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN sales_contracts sc ON sc.id = o.contract_id LEFT JOIN sales_quotations q ON q.id = o.quotation_id WHERE o.id = ?', [int(id)])
  if (!row) throw new Error('销售订单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM sales_order_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.order_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

function insertSalesOrderLines(db, orderId, lines) {
  for (const line of lines) {
    insertRow(db, 'sales_order_lines', {
      order_id: orderId,
      material_id: line.material.id,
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
}

/**
 * 新建或修改销售订单草稿；明细金额与表头合计都在服务端重算。
 */
export function saveSalesOrder(db, body = {}) {
  const existingId = int(body.id)
  if (!existingId) assertDocSourcePolicy(db, 'sales_order', body)
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const customer = mustRow(db, 'customers', body.customer_id, '客户')
  const warehouseId = int(body.warehouse_id) ? Number(mustRow(db, 'warehouses', body.warehouse_id, '仓库').id) : null
  const contract = int(body.contract_id) ? activeContractOf(db, body.contract_id) : null
  // 报价单来源：新建时校验报价单存在并持久化，更新草稿保留原来源不覆盖
  const quotation = !existingId && int(body.quotation_id)
    ? mustRow(db, 'sales_quotations', body.quotation_id, '销售报价单')
    : null
  const inputs = lineInputs(body.lines, '销售订单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    return { material, ...calcLine(input, material.tax_rate), remark: text(input.remark) }
  })
  if (contract) assertContractCapacity(db, contract, customer.id, lines.map((line) => ({ material_id: line.material.id, qty: line.qty })), existingId)
  const contractId = contract ? Number(contract.id) : null
  const quotationId = quotation ? Number(quotation.id) : null
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  if (existingId) {
    const current = mustRow(db, 'sales_orders', existingId, '销售订单')
    if (current.status !== 'draft') throw new Error('只有草稿状态的销售订单可以修改。')
    assertPeriodOpen(db, current.period)
    transaction(db, () => {
      run(db, 'UPDATE sales_orders SET date = ?, period = ?, customer_id = ?, salesman = ?, warehouse_id = ?, ' +
        'contract_id = ?, amount = ?, tax_amount = ?, total = ?, delivery_date = ?, remark = ?, updated_at = ? WHERE id = ?', [
        date, period, customer.id, text(body.salesman, customer.salesman), warehouseId, contractId,
        amount, taxAmount, total, text(body.delivery_date), text(body.remark), nowStamp(), existingId,
      ])
      run(db, 'DELETE FROM sales_order_lines WHERE order_id = ?', [existingId])
      insertSalesOrderLines(db, existingId, lines)
    })
    return getSalesOrder(db, existingId)
  }
  let orderId = 0
  transaction(db, () => {
    orderId = insertRow(db, 'sales_orders', {
      number: nextDocNumber(db, 'sales_orders', 'XS', period),
      date,
      period,
      customer_id: customer.id,
      salesman: text(body.salesman, customer.salesman),
      warehouse_id: warehouseId,
      currency: 'CNY',
      contract_id: contractId,
      quotation_id: quotationId,
      amount,
      tax_amount: taxAmount,
      total,
      status: 'draft',
      delivery_date: text(body.delivery_date),
      remark: text(body.remark),
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    insertSalesOrderLines(db, orderId, lines)
  })
  return getSalesOrder(db, orderId)
}

export function confirmSalesOrder(db, id) {
  const order = mustRow(db, 'sales_orders', id, '销售订单')
  if (order.status !== 'draft') throw new Error('只有草稿状态的销售订单可以确认。')
  assertPeriodOpen(db, order.period)
  assertOrderConfirmApproval(db, 'sales_order', order)
  run(db, 'UPDATE sales_orders SET status = ?, updated_at = ? WHERE id = ?', ['confirmed', nowStamp(), order.id])
  return { row: getSalesOrder(db, order.id).row }
}

export function closeSalesOrder(db, id) {
  const order = mustRow(db, 'sales_orders', id, '销售订单')
  if (order.status === 'closed') throw new Error('销售订单已关闭。')
  if (order.status !== 'confirmed') throw new Error('只有已确认的销售订单可以关闭。')
  assertPeriodOpen(db, order.period)
  run(db, 'UPDATE sales_orders SET status = ?, updated_at = ? WHERE id = ?', ['closed', nowStamp(), order.id])
  return { row: getSalesOrder(db, order.id).row }
}

export function deleteSalesOrder(db, id) {
  const order = mustRow(db, 'sales_orders', id, '销售订单')
  if (order.status !== 'draft') throw new Error('只有草稿状态的销售订单可以删除。')
  assertPeriodOpen(db, order.period)
  transaction(db, () => {
    run(db, 'DELETE FROM sales_order_lines WHERE order_id = ?', [order.id])
    run(db, 'DELETE FROM sales_orders WHERE id = ?', [order.id])
  })
  return { deleted: true, id: order.id }
}

/**
 * 销售出库单列表。
 */
export function listSalesOutbounds(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'o',
    numberColumn: 'o.number',
    extraSearch: ' OR c.name LIKE ? OR c.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM sales_outbounds o LEFT JOIN customers c ON c.id = o.customer_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(o.amount), 0) AS amount, COALESCE(SUM(o.cost_amount), 0) AS cost_amount' + from, params, ['amount', 'cost_amount'])
  const rows = all(db, 'SELECT o.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'w.name AS warehouse_name, so.number AS order_number, so.status AS order_status FROM sales_outbounds o ' +
    'LEFT JOIN customers c ON c.id = o.customer_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN sales_orders so ON so.id = o.order_id' + where + ' ORDER BY o.date DESC, o.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, cost_amount: totals.cost_amount, count: totals.count } }
}

export function getSalesOutbound(db, id) {
  const row = get(db, 'SELECT o.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'w.name AS warehouse_name, so.number AS order_number, so.status AS order_status FROM sales_outbounds o ' +
    'LEFT JOIN customers c ON c.id = o.customer_id LEFT JOIN warehouses w ON w.id = o.warehouse_id ' +
    'LEFT JOIN sales_orders so ON so.id = o.order_id WHERE o.id = ?', [int(id)])
  if (!row) throw new Error('销售出库单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM sales_outbound_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.outbound_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

/**
 * 新建销售出库单草稿：校验订单客户与剩余可出库数量，成本待过账时按加权平均计算。
 */
export function saveSalesOutbound(db, body = {}) {
  assertDocSourcePolicy(db, 'sales_outbound', body)
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const order = int(body.order_id) ? mustRow(db, 'sales_orders', body.order_id, '销售订单') : null
  const customerId = int(body.customer_id) || (order ? Number(order.customer_id) : 0)
  const customer = mustRow(db, 'customers', customerId, '客户')
  if (order) {
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('销售订单尚未确认，不能出库。')
    if (Number(order.customer_id) !== Number(customer.id)) throw new Error('出库客户与销售订单客户不一致。')
  }
  const inputs = lineInputs(body.lines, '销售出库单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('出库数量必须大于零。')
    const price = round2(input.price)
    if (price < 0) throw new Error('出库单价不能为负数。')
    return {
      material, material_id: Number(material.id), qty, price, amount: round2(qty * price), batch: text(input.batch),
      serial_nos: serialNosOf(input.serial_nos).join(','), remark: text(input.remark),
    }
  })
  if (order) salesOrderCapacity(db, order.id, lines.map((line) => ({ material_id: line.material.id, qty: line.qty })), 'delivered_qty')
  const warehouseId = resolveWarehouseId(db, body.warehouse_id, lines, order)
  // 草稿只保存序列号文本：本单内跨行唯一、个数等于出库数量，并校验序列号在该仓库在库
  const serialEntries = assertSerialUnique(lines)
  assertSerialQty(serialEntries, '销售出库单')
  assertSerialsInStock(db, serialEntries, { label: '销售出库单', warehouseId: Number(warehouseId) })
  const amount = sumBy(lines, 'amount')
  const outboundId = transaction(db, () => {
    const id = insertRow(db, 'sales_outbounds', {
      number: nextDocNumber(db, 'sales_outbounds', 'CK', period),
      date,
      period,
      order_id: order ? order.id : null,
      customer_id: customer.id,
      warehouse_id: warehouseId,
      amount,
      cost_amount: 0,
      status: 'draft',
      remark: text(body.remark),
      created_by: text(body.created_by, '系统'),
      created_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'sales_outbound_lines', {
        outbound_id: id,
        material_id: line.material.id,
        qty: line.qty,
        price: line.price,
        amount: line.amount,
        cost_price: 0,
        cost_amount: 0,
        batch: line.batch,
        serial_nos: line.serial_nos,
        remark: line.remark,
      })
    }
    return id
  })
  return getSalesOutbound(db, outboundId)
}

/**
 * 销售出库过账：校验库存与订单剩余数量，按加权平均成本扣减库存并写流水，
 * 生成主营业务成本凭证，最后回写订单已出库数量。
 */
export function postSalesOutbound(db, id) {
  const outbound = mustRow(db, 'sales_outbounds', id, '销售出库单')
  if (outbound.status !== 'draft') throw new Error('只有草稿状态的销售出库单可以过账。')
  assertPeriodOpen(db, outbound.period)
  const lines = all(db, 'SELECT l.*, m.name AS material_name FROM sales_outbound_lines l ' +
    'LEFT JOIN materials m ON m.id = l.material_id WHERE l.outbound_id = ? ORDER BY l.id', [outbound.id])
  if (!lines.length) throw new Error('销售出库单没有明细，不能过账。')
  // 序列号先整体校验：数量必须等于出库数量、本单内唯一，且逐条在该仓库同物料在库
  const serialEntries = assertSerialUnique(lines)
  assertSerialQty(serialEntries, '销售出库单')
  assertSerialsInStock(db, serialEntries, { label: '销售出库单', warehouseId: Number(outbound.warehouse_id) })
  let order = null
  if (outbound.order_id) {
    order = mustRow(db, 'sales_orders', outbound.order_id, '销售订单')
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('销售订单尚未确认，不能出库。')
    if (Number(order.customer_id) !== Number(outbound.customer_id)) throw new Error('出库客户与销售订单客户不一致。')
    salesOrderCapacity(db, order.id, lines.map((line) => ({ material_id: line.material_id, qty: line.qty })), 'delivered_qty')
  }
  const amount = sumBy(lines, 'amount')
  const prepared = lines.map((line) => {
    const qty = round2(line.qty)
    if (!(qty > 0)) throw new Error('销售出库明细数量必须大于零。')
    const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [line.material_id, outbound.warehouse_id])
    const available = stock ? round2(stock.qty) : 0
    if (!stock || available + 0.004 < qty) {
      throw new Error('库存不足：' + text(line.material_name, '物料 ' + line.material_id) + ' 现有 ' + available + '，本次出库 ' + qty + '。')
    }
    const unitCost = Number(stock.qty) > 0 ? Number(stock.cost_amount) / Number(stock.qty) : 0
    return { line, qty, costPrice: round2(unitCost), costAmount: round2(unitCost * qty) }
  })
  const costTotal = round2(prepared.reduce((sum, item) => round2(sum + item.costAmount), 0))
  const voucher = writeDocumentVoucher(db, {
    date: outbound.date,
    source: 'sales_outbound',
    source_id: outbound.id,
    summary: '销售出库成本结转 ' + outbound.number,
    entries: [
      { account_code: '6401', debit: costTotal, summary: '主营业务成本' },
      { account_code: '1405', credit: costTotal, summary: '库存商品出库' },
    ],
  })
  try {
    transaction(db, () => {
      for (const item of prepared) {
        const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [item.line.material_id, outbound.warehouse_id])
        if (!stock) throw new Error('库存记录缺失：物料 ' + item.line.material_id)
        const newQty = round2(Number(stock.qty) - item.qty)
        const newCost = round2(Math.max(0, Number(stock.cost_amount) - item.costAmount))
        run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
          newQty, newCost, newQty > 0 ? round2(newCost / newQty) : 0, nowStamp(), stock.id,
        ])
        writeMovement(db, {
          number: outbound.number,
          date: outbound.date,
          type: 'sales_out',
          material_id: item.line.material_id,
          warehouse_id: outbound.warehouse_id,
          qty: -item.qty,
          unit_cost: item.costPrice,
          amount: -item.costAmount,
          source_type: 'sales_outbound',
          source_id: outbound.id,
          batch: item.line.batch,
          remark: item.line.remark,
        })
        run(db, 'UPDATE sales_outbound_lines SET cost_price = ?, cost_amount = ? WHERE id = ?', [item.costPrice, item.costAmount, item.line.id])
      }
      // 序列号与库存写入同事务：核销为已出库并写出库日期，作废时按本单序列号恢复在库
      if (serialEntries.length) consumeSerials(db, serialEntries, outbound.date)
      run(db, 'UPDATE sales_outbounds SET amount = ?, cost_amount = ?, status = ?, posted_at = ?, voucher_id = ? WHERE id = ?', [
        amount, costTotal, 'posted', nowStamp(), voucher ? voucher.id : null, outbound.id,
      ])
      if (order) resetOrderDelivered(db, order.id)
    })
  } catch (error) {
    if (voucher) {
      try { removeAutoVouchers(db, 'sales_outbound', String(outbound.id)) } catch { /* 补偿失败时保留原始错误 */ }
    }
    throw new Error('销售出库过账失败：' + (error && error.message ? error.message : error))
  }
  return { ...getSalesOutbound(db, outbound.id), voucher }
}

/**
 * 销售出库反审核：仅未结账期间，回滚库存与订单已出库数量，删除成本凭证。
 */
export function voidSalesOutbound(db, id) {
  const outbound = mustRow(db, 'sales_outbounds', id, '销售出库单')
  if (outbound.status !== 'posted') throw new Error('只有已过账的销售出库单可以反审核。')
  assertPeriodOpen(db, outbound.period)
  const lines = all(db, 'SELECT * FROM sales_outbound_lines WHERE outbound_id = ? ORDER BY id', [outbound.id])
  // 序列号必须仍处于本单出库且物料/仓库一致，任一不满足整单拒绝，避免事务内回滚库存
  const serialEntries = assertSerialUnique(lines)
  assertSerialQty(serialEntries, '销售出库单')
  assertSerialsRestorable(db, serialEntries, { warehouseId: Number(outbound.warehouse_id) })
  transaction(db, () => {
    for (const line of lines) {
      const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [line.material_id, outbound.warehouse_id])
      if (!stock) throw new Error('出库成本回滚失败：物料 ' + line.material_id + ' 库存记录缺失。')
      const newQty = round2(Number(stock.qty) + Number(line.qty))
      const newCost = round2(Number(stock.cost_amount) + Number(line.cost_amount))
      run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
        newQty, newCost, newQty > 0 ? round2(newCost / newQty) : 0, nowStamp(), stock.id,
      ])
      run(db, 'UPDATE sales_outbound_lines SET cost_price = 0, cost_amount = 0 WHERE id = ?', [line.id])
    }
    if (serialEntries.length) restoreSerials(db, serialEntries)
    run(db, "DELETE FROM inventory_movements WHERE source_type = 'sales_outbound' AND source_id = ?", [outbound.id])
    removeAutoVouchers(db, 'sales_outbound', String(outbound.id))
    run(db, 'UPDATE sales_outbounds SET cost_amount = 0, status = ?, posted_at = NULL, voucher_id = NULL WHERE id = ?', ['draft', outbound.id])
    if (outbound.order_id) resetOrderDelivered(db, outbound.order_id)
  })
  return getSalesOutbound(db, outbound.id)
}

export function deleteSalesOutbound(db, id) {
  const outbound = mustRow(db, 'sales_outbounds', id, '销售出库单')
  if (outbound.status !== 'draft') throw new Error('只有草稿状态的销售出库单可以删除，已过账请先反审核。')
  assertPeriodOpen(db, outbound.period)
  transaction(db, () => {
    run(db, 'DELETE FROM sales_outbound_lines WHERE outbound_id = ?', [outbound.id])
    run(db, 'DELETE FROM sales_outbounds WHERE id = ?', [outbound.id])
  })
  return { deleted: true, id: outbound.id }
}

/**
 * 销售发票列表。
 */
export function listSalesInvoices(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'i',
    numberColumn: 'i.number',
    extraSearch: ' OR c.name LIKE ? OR c.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM sales_invoices i LEFT JOIN customers c ON c.id = i.customer_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(i.amount), 0) AS amount, ' +
    'COALESCE(SUM(i.tax_amount), 0) AS tax_amount, COALESCE(SUM(i.total), 0) AS total' + from, params, ['amount', 'tax_amount', 'total'])
  const rows = all(db, 'SELECT i.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'so.number AS order_number, so.status AS order_status, r.number AS receivable_number, ' +
    'CASE WHEN i.status = \'posted\' AND COALESCE(r.received_amount, 0) <= 0.004 THEN 1 ELSE 0 END AS voidable FROM sales_invoices i ' +
    'LEFT JOIN customers c ON c.id = i.customer_id LEFT JOIN sales_orders so ON so.id = i.order_id ' +
    'LEFT JOIN receivables r ON r.id = i.receivable_id' + where + ' ORDER BY i.date DESC, i.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, tax_amount: totals.tax_amount, total: totals.total, count: totals.count } }
}

export function getSalesInvoice(db, id) {
  const row = get(db, 'SELECT i.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'so.number AS order_number, so.status AS order_status, r.number AS receivable_number, ' +
    'CASE WHEN i.status = \'posted\' AND COALESCE(r.received_amount, 0) <= 0.004 THEN 1 ELSE 0 END AS voidable FROM sales_invoices i ' +
    'LEFT JOIN customers c ON c.id = i.customer_id LEFT JOIN sales_orders so ON so.id = i.order_id ' +
    'LEFT JOIN receivables r ON r.id = i.receivable_id WHERE i.id = ?', [int(id)])
  if (!row) throw new Error('销售发票不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM sales_invoice_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.invoice_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

/**
 * 新建销售发票草稿：行金额按数量、单价与税率重算，允许无物料的名称行。
 */
export function saveSalesInvoice(db, body = {}) {
  assertDocSourcePolicy(db, 'sales_invoice', body)
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const order = int(body.order_id) ? mustRow(db, 'sales_orders', body.order_id, '销售订单') : null
  const customerId = int(body.customer_id) || (order ? Number(order.customer_id) : 0)
  const customer = mustRow(db, 'customers', customerId, '客户')
  if (order) {
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('销售订单尚未确认，不能开票。')
    if (Number(order.customer_id) !== Number(customer.id)) throw new Error('开票客户与销售订单客户不一致。')
  }
  const inputs = lineInputs(body.lines, '销售发票')
  const lines = inputs.map((input) => {
    const material = int(input.material_id) ? mustRow(db, 'materials', input.material_id, '物料') : null
    const name = text(input.name) || (material ? material.name : '')
    if (!name) throw new Error('销售发票明细需要物料或商品名称。')
    return { material, name, ...calcLine(input, material ? material.tax_rate : DEFAULT_TAX_RATE) }
  })
  if (order) {
    if (!lines.every((line) => line.material)) throw new Error('关联销售订单的发票明细必须选择物料。')
    salesOrderCapacity(db, order.id, lines.map((line) => ({ material_id: line.material.id, qty: line.qty })), 'invoiced_qty')
  }
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  if (total <= 0) throw new Error('销售发票金额不能为零。')
  const invoiceId = transaction(db, () => {
    const id = insertRow(db, 'sales_invoices', {
      number: nextDocNumber(db, 'sales_invoices', 'FP-XS', period),
      date,
      period,
      order_id: order ? order.id : null,
      customer_id: customer.id,
      amount,
      tax_amount: taxAmount,
      total,
      status: 'draft',
      receivable_id: null,
      remark: text(body.remark),
      created_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'sales_invoice_lines', {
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
  return getSalesInvoice(db, invoiceId)
}

/**
 * 销售发票过账：生成应收单、收入凭证（借应收 贷收入与销项税额）、同步税务发票台账，
 * 并回写订单已开票数量。
 */
export function postSalesInvoice(db, id) {
  const invoice = mustRow(db, 'sales_invoices', id, '销售发票')
  if (invoice.status !== 'draft') throw new Error('只有草稿状态的销售发票可以过账。')
  assertPeriodOpen(db, invoice.period)
  const lines = all(db, 'SELECT l.*, m.name AS material_name FROM sales_invoice_lines l ' +
    'LEFT JOIN materials m ON m.id = l.material_id WHERE l.invoice_id = ? ORDER BY l.id', [invoice.id])
  if (!lines.length) throw new Error('销售发票没有明细，不能过账。')
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  if (total <= 0) throw new Error('销售发票金额不能为零，不能过账。')
  const customer = mustRow(db, 'customers', invoice.customer_id, '客户')
  let order = null
  if (invoice.order_id) {
    order = mustRow(db, 'sales_orders', invoice.order_id, '销售订单')
    if (!ACTIVE_ORDER_STATUS.includes(order.status)) throw new Error('销售订单尚未确认，不能开票。')
    if (!lines.every((line) => line.material_id)) throw new Error('关联销售订单的发票明细必须选择物料。')
    salesOrderCapacity(db, order.id, lines, 'invoiced_qty')
  }
  const voucher = writeDocumentVoucher(db, {
    date: invoice.date,
    source: 'sales_invoice',
    source_id: invoice.id,
    summary: '销售开票 ' + customer.name,
    entries: [
      { account_code: '1122', debit: total, summary: '应收货款', customer_id: Number(customer.id) },
      { account_code: '6001', credit: amount, summary: '主营业务收入' },
      { account_code: '22210102', credit: taxAmount, summary: '销项税额' },
    ],
  })
  try {
    transaction(db, () => {
      const receivableId = insertRow(db, 'receivables', {
        number: nextDocNumber(db, 'receivables', 'AR', invoice.period),
        date: invoice.date,
        period: invoice.period,
        customer_id: customer.id,
        source_type: 'sales_invoice',
        source_id: invoice.id,
        currency: 'CNY',
        amount: total,
        tax_amount: taxAmount,
        received_amount: 0,
        balance: total,
        due_date: addDays(invoice.date, Number(customer.credit_days) || 30),
        status: 'open',
        salesman: text(customer.salesman),
        remark: text(invoice.remark),
        created_at: nowStamp(),
      })
      run(db, 'UPDATE sales_invoices SET amount = ?, tax_amount = ?, total = ?, status = ?, receivable_id = ?, ' +
        'posted_at = ?, voucher_id = ? WHERE id = ?', [
        amount, taxAmount, total, 'posted', receivableId, nowStamp(), voucher ? voucher.id : null, invoice.id,
      ])
      syncTaxInvoice(db, {
        number: invoice.number,
        date: invoice.date,
        period: invoice.period,
        type: 'output',
        partner_type: 'customer',
        partner_id: customer.id,
        amount,
        tax_amount: taxAmount,
        total,
        source_type: 'sales_invoice',
        source_id: invoice.id,
        remark: '销售开票',
      })
      if (order) resetOrderInvoiced(db, order.id)
    })
  } catch (error) {
    if (voucher) {
      try { removeAutoVouchers(db, 'sales_invoice', String(invoice.id)) } catch { /* 补偿失败时保留原始错误 */ }
    }
    throw new Error('销售发票过账失败：' + (error && error.message ? error.message : error))
  }
  return { ...getSalesInvoice(db, invoice.id), voucher }
}

/**
 * 销售发票反审核：仅未结账且未收款核销时可用，回滚应收单、税务台账与订单数量并删除凭证。
 */
export function voidSalesInvoice(db, id) {
  const invoice = mustRow(db, 'sales_invoices', id, '销售发票')
  if (invoice.status !== 'posted') throw new Error('只有已过账的销售发票可以反审核。')
  assertPeriodOpen(db, invoice.period)
  const receivable = invoice.receivable_id ? get(db, 'SELECT * FROM receivables WHERE id = ?', [invoice.receivable_id]) : null
  if (receivable && round2(receivable.received_amount) > 0.004) {
    throw new Error('销售发票已收款核销，不能反审核，请先取消对应收款单。')
  }
  transaction(db, () => {
    if (receivable) {
      run(db, 'DELETE FROM receipt_allocations WHERE receivable_id = ?', [receivable.id])
      run(db, 'DELETE FROM receivables WHERE id = ?', [receivable.id])
    }
    run(db, "DELETE FROM tax_invoices WHERE source_type = 'sales_invoice' AND source_id = ?", [invoice.id])
    removeAutoVouchers(db, 'sales_invoice', String(invoice.id))
    run(db, 'UPDATE sales_invoices SET status = ?, receivable_id = NULL, posted_at = NULL, voucher_id = NULL WHERE id = ?', ['draft', invoice.id])
    if (invoice.order_id) resetOrderInvoiced(db, invoice.order_id)
  })
  return getSalesInvoice(db, invoice.id)
}

export function deleteSalesInvoice(db, id) {
  const invoice = mustRow(db, 'sales_invoices', id, '销售发票')
  if (invoice.status !== 'draft') throw new Error('只有草稿状态的销售发票可以删除，已过账请先反审核。')
  assertPeriodOpen(db, invoice.period)
  transaction(db, () => {
    run(db, 'DELETE FROM sales_invoice_lines WHERE invoice_id = ?', [invoice.id])
    run(db, 'DELETE FROM sales_invoices WHERE id = ?', [invoice.id])
  })
  return { deleted: true, id: invoice.id }
}

/**
 * 销售退货列表。
 */
export function listSalesReturns(db, query = {}) {
  const { where, params } = listWhere(query, {
    alias: 'r',
    numberColumn: 'r.number',
    remarkColumn: 'r.reason',
    extraSearch: ' OR c.name LIKE ? OR c.short_name LIKE ?',
  })
  if (text(query.q)) params.push('%' + text(query.q) + '%', '%' + text(query.q) + '%')
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM sales_returns r LEFT JOIN customers c ON c.id = r.customer_id' + where
  const totals = countAndSum(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(r.amount), 0) AS amount, ' +
    'COALESCE(SUM(r.tax_amount), 0) AS tax_amount, COALESCE(SUM(r.total), 0) AS total' + from, params, ['amount', 'tax_amount', 'total'])
  const rows = all(db, 'SELECT r.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'w.name AS warehouse_name, so.number AS order_number FROM sales_returns r ' +
    'LEFT JOIN customers c ON c.id = r.customer_id LEFT JOIN warehouses w ON w.id = r.warehouse_id ' +
    'LEFT JOIN sales_orders so ON so.id = r.order_id' + where + ' ORDER BY r.date DESC, r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total: totals.count, page, pageSize, summary: { amount: totals.amount, tax_amount: totals.tax_amount, total: totals.total, count: totals.count } }
}

export function getSalesReturn(db, id) {
  const row = get(db, 'SELECT r.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
    'w.name AS warehouse_name, so.number AS order_number FROM sales_returns r ' +
    'LEFT JOIN customers c ON c.id = r.customer_id LEFT JOIN warehouses w ON w.id = r.warehouse_id ' +
    'LEFT JOIN sales_orders so ON so.id = r.order_id WHERE r.id = ?', [int(id)])
  if (!row) throw new Error('销售退货单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM sales_return_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.return_id = ? ORDER BY l.id', [int(id)])
  return { row, lines }
}

/**
 * 新建销售退货单草稿：行金额按数量、单价与税率重算，成本价可指定，未指定时过账按库存均价。
 */
export function saveSalesReturn(db, body = {}) {
  const date = documentDate(body)
  const period = writablePeriod(db, date)
  const order = int(body.order_id) ? mustRow(db, 'sales_orders', body.order_id, '销售订单') : null
  const customerId = int(body.customer_id) || (order ? Number(order.customer_id) : 0)
  const customer = mustRow(db, 'customers', customerId, '客户')
  if (order && Number(order.customer_id) !== Number(customer.id)) throw new Error('退货客户与销售订单客户不一致。')
  const inputs = lineInputs(body.lines, '销售退货单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    return { material, ...calcLine(input, material.tax_rate), cost_price: Math.max(0, round2(input.cost_price)) }
  })
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  const warehouseId = resolveWarehouseId(db, body.warehouse_id, lines, order)
  const returnId = transaction(db, () => {
    const id = insertRow(db, 'sales_returns', {
      number: nextDocNumber(db, 'sales_returns', 'XT', period),
      date,
      period,
      order_id: order ? order.id : null,
      customer_id: customer.id,
      warehouse_id: warehouseId,
      amount,
      tax_amount: taxAmount,
      total,
      status: 'draft',
      reason: text(body.reason),
      created_at: nowStamp(),
    })
    for (const line of lines) {
      insertRow(db, 'sales_return_lines', {
        return_id: id,
        material_id: line.material.id,
        qty: line.qty,
        price: line.price,
        cost_price: line.cost_price,
        amount: line.amount,
      })
    }
    return id
  })
  return getSalesReturn(db, returnId)
}

/**
 * 销售退货过账：商品退回指定仓库（成本价优先取明细指定值，否则取库存均价），
 * 生成红字收入与成本凭证。红字用相反方向的正数分录表示冲销。
 */
export function postSalesReturn(db, id) {
  const doc = mustRow(db, 'sales_returns', id, '销售退货单')
  if (doc.status !== 'draft') throw new Error('只有草稿状态的销售退货单可以过账。')
  assertPeriodOpen(db, doc.period)
  const lines = all(db, 'SELECT l.*, m.name AS material_name, m.purchase_price AS material_purchase_price ' +
    'FROM sales_return_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.return_id = ? ORDER BY l.id', [doc.id])
  if (!lines.length) throw new Error('销售退货单没有明细，不能过账。')
  const warehouseId = Number(doc.warehouse_id) || resolveWarehouseId(db, null, lines, null)
  const amount = sumBy(lines, 'amount')
  const taxAmount = round2(doc.tax_amount)
  const total = round2(amount + taxAmount)
  const prepared = lines.map((line) => {
    const qty = round2(line.qty)
    if (!(qty > 0)) throw new Error('销售退货明细数量必须大于零。')
    let costPrice = round2(line.cost_price)
    if (!(costPrice > 0)) {
      const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [line.material_id, warehouseId])
      costPrice = stock && Number(stock.qty) > 0 ? round2(Number(stock.cost_amount) / Number(stock.qty)) : round2(line.material_purchase_price)
    }
    return { line, qty, costPrice, costAmount: round2(costPrice * qty) }
  })
  const costTotal = round2(prepared.reduce((sum, item) => round2(sum + item.costAmount), 0))
  const voucher = writeDocumentVoucher(db, {
    date: doc.date,
    source: 'sales_return',
    source_id: doc.id,
    summary: '销售退货 ' + doc.number,
    entries: [
      { account_code: '6001', debit: amount, summary: '主营业务收入冲回' },
      { account_code: '22210102', debit: taxAmount, summary: '销项税额冲回' },
      { account_code: '1122', credit: total, summary: '应收货款冲回' },
    ],
  })
  const costVoucher = writeDocumentVoucher(db, {
    date: doc.date,
    source: 'sales_return:cost',
    source_id: doc.id + ':cost',
    summary: '销售退货成本 ' + doc.number,
    entries: [
      { account_code: '1405', debit: costTotal, summary: '库存商品退回' },
      { account_code: '6401', credit: costTotal, summary: '主营业务成本冲回' },
    ],
  })
  try {
    transaction(db, () => {
      for (const item of prepared) {
        stockIn(db, {
          number: doc.number,
          date: doc.date,
          type: 'sales_return',
          material_id: item.line.material_id,
          warehouse_id: warehouseId,
          qty: item.qty,
          amount: item.costAmount,
          source_type: 'sales_return',
          source_id: doc.id,
          batch: '',
          remark: '销售退货入库',
        })
        run(db, 'UPDATE sales_return_lines SET cost_price = ? WHERE id = ?', [item.costPrice, item.line.id])
      }
      run(db, 'UPDATE sales_returns SET warehouse_id = ?, amount = ?, tax_amount = ?, total = ?, status = ?, ' +
        'posted_at = ?, voucher_id = ? WHERE id = ?', [
        warehouseId, amount, taxAmount, total, 'posted', nowStamp(), voucher ? voucher.id : (costVoucher ? costVoucher.id : null), doc.id,
      ])
    })
  } catch (error) {
    try { removeAutoVouchers(db, 'sales_return', String(doc.id)) } catch { /* 补偿失败时保留原始错误 */ }
    try { removeAutoVouchers(db, 'sales_return:cost', doc.id + ':cost') } catch { /* 补偿失败时保留原始错误 */ }
    throw new Error('销售退货过账失败：' + (error && error.message ? error.message : error))
  }
  return { ...getSalesReturn(db, doc.id), voucher, costVoucher }
}

/**
 * 销售退货反审核：回滚入库数量与成本，删除红字凭证（仅未结账期间）。
 */
export function voidSalesReturn(db, id) {
  const doc = mustRow(db, 'sales_returns', id, '销售退货单')
  if (doc.status !== 'posted') throw new Error('只有已过账的销售退货单可以反审核。')
  assertPeriodOpen(db, doc.period)
  const lines = all(db, 'SELECT * FROM sales_return_lines WHERE return_id = ? ORDER BY id', [doc.id])
  transaction(db, () => {
    for (const line of lines) {
      const qty = round2(line.qty)
      const costAmount = round2(Number(line.cost_price) * qty)
      const stock = get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [line.material_id, doc.warehouse_id])
      if (!stock) throw new Error('退货入库回滚失败：物料 ' + line.material_id + ' 库存记录缺失。')
      if (round2(Number(stock.qty) - qty) < -0.004) throw new Error('退货商品已出库，不能反审核退货单。')
      const newQty = round2(Number(stock.qty) - qty)
      const newCost = round2(Math.max(0, Number(stock.cost_amount) - costAmount))
      run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
        newQty, newCost, newQty > 0 ? round2(newCost / newQty) : 0, nowStamp(), stock.id,
      ])
    }
    run(db, "DELETE FROM inventory_movements WHERE source_type = 'sales_return' AND source_id = ?", [doc.id])
    removeAutoVouchers(db, 'sales_return', String(doc.id))
    removeAutoVouchers(db, 'sales_return:cost', doc.id + ':cost')
    run(db, 'UPDATE sales_returns SET status = ?, posted_at = NULL, voucher_id = NULL WHERE id = ?', ['draft', doc.id])
  })
  return getSalesReturn(db, doc.id)
}

export function deleteSalesReturn(db, id) {
  const doc = mustRow(db, 'sales_returns', id, '销售退货单')
  if (doc.status !== 'draft') throw new Error('只有草稿状态的销售退货单可以删除，已过账请先反审核。')
  assertPeriodOpen(db, doc.period)
  transaction(db, () => {
    run(db, 'DELETE FROM sales_return_lines WHERE return_id = ?', [doc.id])
    run(db, 'DELETE FROM sales_returns WHERE id = ?', [doc.id])
  })
  return { deleted: true, id: doc.id }
}
