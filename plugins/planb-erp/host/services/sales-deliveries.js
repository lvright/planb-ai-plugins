/**
 * 销售发货通知服务：销售订单确认后先登记发货与物流，发货时下推生成销售出库草稿。
 *
 * 发货通知是「销售订单 → 销售出库」之间的凭据：草稿可改单头与明细，发货后不允许再改；
 * 物流状态与单据状态分离，发货后仍可更新承运商、运单号与物流状态。明细金额由数量 × 单价
 * 在服务端重算，数量按销售订单行的「订单数量 - 已出库数量」校验。
 *
 * 发货调用销售出库服务生成出库草稿：出库服务自带事务，这里不能用外层 BEGIN 包住，
 * 因此在出库成功但回写发货通知失败时补偿删除刚生成的出库单，避免留下无来源的发货记录。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'
import { saveSalesOutbound } from './sales.js'

/** 发货通知单据状态与物流状态字典：服务端校验、客户端页签与徽标共用同一组取值。 */
export const DELIVERY_STATUSES = ['draft', 'shipped', 'cancelled']
export const LOGISTICS_STATUSES = ['pending', 'in_transit', 'delivered', 'exception']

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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('发货日期必须为 YYYY-MM-DD 格式。')
  return date
}

function lineInputs(value, label) {
  const list = Array.isArray(value) ? value : []
  if (!list.length) throw new Error(label + '至少需要一行明细。')
  return list
}

/** 表头与明细的公共查询：列表与详情都会带出订单 / 客户 / 仓库 / 出库单号。 */
const ROW_SQL = 'SELECT d.*, so.number AS order_number, so.status AS order_status, ' +
  'c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name, ' +
  'w.name AS warehouse_name, o.number AS outbound_number, o.status AS outbound_status ' +
  'FROM sales_deliveries d LEFT JOIN sales_orders so ON so.id = d.order_id ' +
  'LEFT JOIN customers c ON c.id = d.customer_id LEFT JOIN warehouses w ON w.id = d.warehouse_id ' +
  'LEFT JOIN sales_outbounds o ON o.id = d.outbound_id'

function rowOf(db, id) {
  const row = get(db, ROW_SQL + ' WHERE d.id = ?', [int(id)])
  if (!row) throw new Error('发货通知单不存在。')
  return row
}

/** 明细带物料名称与对应订单行可发数量，编辑草稿时页面据此回填可发数量。 */
function linesOf(db, deliveryId) {
  return all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit, ' +
    'ol.qty AS order_line_qty, ol.delivered_qty AS order_line_delivered_qty, ' +
    'ROUND(COALESCE(ol.qty, 0) - COALESCE(ol.delivered_qty, 0), 2) AS available_qty ' +
    'FROM sales_delivery_lines l LEFT JOIN materials m ON m.id = l.material_id ' +
    'LEFT JOIN sales_order_lines ol ON ol.id = l.order_line_id ' +
    'WHERE l.delivery_id = ? ORDER BY l.id', [int(deliveryId)])
}

function detailOf(db, id) {
  return { row: rowOf(db, id), lines: linesOf(db, id) }
}

export function getSalesDelivery(db, id) {
  return detailOf(db, id)
}

/**
 * 列表：状态 / 物流状态 / 客户 / 订单 / 日期 / 关键字过滤与分页。
 * summary 统计关键字与日期等基础过滤后的全量单据，不随状态页签变化。
 */
export function listSalesDeliveries(db, query = {}) {
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('d.status = ?'); params.push(text(query.status)) }
  if (text(query.logisticsStatus)) { clauses.push('d.logistics_status = ?'); params.push(text(query.logisticsStatus)) }
  if (int(query.customerId)) { clauses.push('d.customer_id = ?'); params.push(int(query.customerId)) }
  if (int(query.orderId)) { clauses.push('d.order_id = ?'); params.push(int(query.orderId)) }
  if (text(query.from)) { clauses.push('d.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('d.date <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(d.number LIKE ? OR so.number LIKE ? OR c.name LIKE ? OR c.short_name LIKE ? OR d.tracking_number LIKE ? OR d.remark LIKE ?)')
    params.push(like, like, like, like, like, like)
  }
  const from = ' FROM sales_deliveries d LEFT JOIN customers c ON c.id = d.customer_id ' +
    'LEFT JOIN sales_orders so ON so.id = d.order_id'
  const baseWhere = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  // summary 口径：基础过滤（客户 / 日期 / 关键字）后的全量，状态页签只影响列表 total。
  const summaryParams = []
  const summaryClauses = []
  for (let index = 0; index < clauses.length; index += 1) {
    const clause = clauses[index]
    if (clause === 'd.status = ?') continue
    summaryClauses.push(clause)
    summaryParams.push(params[index])
  }
  const summaryWhere = summaryClauses.length ? ' WHERE ' + summaryClauses.join(' AND ') : ''
  const summaryRow = get(db, 'SELECT COUNT(*) AS count, ' +
    "COALESCE(SUM(CASE WHEN d.status = 'draft' THEN 1 ELSE 0 END), 0) AS draft_count, " +
    "COALESCE(SUM(CASE WHEN d.status = 'shipped' THEN 1 ELSE 0 END), 0) AS shipped_count, " +
    "COALESCE(SUM(CASE WHEN d.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_count" +
    from + summaryWhere, summaryParams) || {}
  const lineTotals = get(db, 'SELECT COALESCE(ROUND(SUM(l.qty), 2), 0) AS qty, ' +
    'COALESCE(ROUND(SUM(l.amount), 2), 0) AS amount FROM sales_delivery_lines l ' +
    'JOIN sales_deliveries d ON d.id = l.delivery_id ' +
    'LEFT JOIN customers c ON c.id = d.customer_id LEFT JOIN sales_orders so ON so.id = d.order_id' + summaryWhere, summaryParams) || {}
  const where = baseWhere
  const { page, pageSize, offset } = pagingOf(query)
  const rows = all(db, ROW_SQL + where + ' ORDER BY d.date DESC, d.id DESC LIMIT ? OFFSET ?',
    [...params, pageSize, offset])
  const total = get(db, 'SELECT COUNT(*) AS count' + from + where, params)
  return {
    rows,
    total: int(total && total.count),
    page,
    pageSize,
    summary: {
      count: int(summaryRow.count),
      draft_count: int(summaryRow.draft_count),
      shipped_count: int(summaryRow.shipped_count),
      cancelled_count: int(summaryRow.cancelled_count),
      qty: round2(lineTotals.qty),
      amount: round2(lineTotals.amount),
    },
  }
}

/**
 * 校验发货明细：订单必须已确认，明细至少一行、数量大于零，
 * 并按订单行累计校验「订单数量 - 已出库数量」；单价可覆盖但不得为负，金额由服务端重算。
 */
function prepareLines(db, order, inputs) {
  const orderLines = all(db, 'SELECT * FROM sales_order_lines WHERE order_id = ? ORDER BY id', [order.id])
  const lineById = new Map(orderLines.map((line) => [Number(line.id), line]))
  const linesByMaterial = new Map()
  for (const line of orderLines) {
    const key = Number(line.material_id)
    if (!linesByMaterial.has(key)) linesByMaterial.set(key, [])
    linesByMaterial.get(key).push(line)
  }
  const demand = new Map()
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    let orderLine = null
    if (int(input.order_line_id)) {
      orderLine = lineById.get(int(input.order_line_id)) || null
      if (!orderLine) throw new Error('发货明细行不属于该销售订单。')
      if (Number(orderLine.material_id) !== Number(material.id)) {
        throw new Error('发货明细物料与销售订单行不一致：' + material.name + '。')
      }
    } else {
      const candidates = linesByMaterial.get(Number(material.id)) || []
      if (!candidates.length) throw new Error('发货明细物料不在销售订单中：' + material.name + '。')
      if (candidates.length > 1) throw new Error('销售订单存在多行同物料明细，请指定所属订单行：' + material.name + '。')
      orderLine = candidates[0]
    }
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('发货数量必须大于零。')
    const fallbackPrice = Number(orderLine.price) || 0
    const price = round2(input.price === undefined || input.price === null || input.price === '' ? fallbackPrice : input.price)
    if (price < 0) throw new Error('发货单价不能为负数。')
    const orderLineId = Number(orderLine.id)
    demand.set(orderLineId, round2((demand.get(orderLineId) || 0) + qty))
    return {
      order_line_id: orderLineId,
      material_id: Number(material.id),
      qty,
      price,
      amount: round2(qty * price),
      remark: text(input.remark),
    }
  })
  for (const [orderLineId, qty] of demand.entries()) {
    const orderLine = lineById.get(orderLineId)
    const available = round2(Number(orderLine.qty) - Number(orderLine.delivered_qty))
    if (qty > available + 0.004) {
      const material = get(db, 'SELECT name FROM materials WHERE id = ?', [orderLine.material_id])
      throw new Error('发货数量超过销售订单剩余可发数量：' + (material ? material.name : orderLine.material_id) +
        ' 剩余 ' + available + '，本次 ' + qty + '。')
    }
  }
  return lines
}

function saveDelivery(db, body, existingId) {
  const date = documentDate(body)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const order = mustRow(db, 'sales_orders', body.order_id, '销售订单')
  if (text(order.status) !== 'confirmed') throw new Error('只有已确认的销售订单可以登记发货通知。')
  if (int(body.customer_id) && int(body.customer_id) !== int(order.customer_id)) {
    throw new Error('发货客户与销售订单客户不一致。')
  }
  const customer = mustRow(db, 'customers', order.customer_id, '客户')
  const warehouseId = int(body.warehouse_id) || int(order.warehouse_id)
  if (!warehouseId) throw new Error('请选择发货仓库。')
  mustRow(db, 'warehouses', warehouseId, '仓库')
  const lines = prepareLines(db, order, lineInputs(body.lines, '发货通知单'))
  const header = {
    date,
    period,
    order_id: Number(order.id),
    customer_id: Number(customer.id),
    warehouse_id: Number(warehouseId),
    carrier: text(body.carrier),
    tracking_number: text(body.tracking_number),
    address: text(body.address),
    contact: text(body.contact),
    phone: text(body.phone),
    remark: text(body.remark),
  }
  if (existingId) {
    const current = mustRow(db, 'sales_deliveries', existingId, '发货通知单')
    if (text(current.status) !== 'draft') throw new Error('只有草稿状态的发货通知单可以修改。')
    assertPeriodOpen(db, current.period)
    transaction(db, () => {
      run(db, 'UPDATE sales_deliveries SET date = ?, period = ?, order_id = ?, customer_id = ?, warehouse_id = ?, ' +
        'carrier = ?, tracking_number = ?, address = ?, contact = ?, phone = ?, remark = ? WHERE id = ?', [
        header.date, header.period, header.order_id, header.customer_id, header.warehouse_id,
        header.carrier, header.tracking_number, header.address, header.contact, header.phone, header.remark, current.id,
      ])
      run(db, 'DELETE FROM sales_delivery_lines WHERE delivery_id = ?', [current.id])
      for (const line of lines) insertRow(db, 'sales_delivery_lines', { delivery_id: current.id, ...line })
    })
    return detailOf(db, current.id)
  }
  const deliveryId = transaction(db, () => {
    const id = insertRow(db, 'sales_deliveries', {
      number: nextDocumentNumber(db, 'sales_deliveries', 'FH', period),
      ...header,
      status: 'draft',
      logistics_status: 'pending',
      outbound_id: null,
      shipped_at: null,
      created_by: text(body.created_by, '系统'),
      created_at: nowStamp(),
    })
    for (const line of lines) insertRow(db, 'sales_delivery_lines', { delivery_id: id, ...line })
    return id
  })
  return detailOf(db, deliveryId)
}

export function saveSalesDelivery(db, body = {}) {
  return saveDelivery(db, body, int(body.id))
}

/**
 * 发货：按本单明细生成一张销售出库草稿并回写出库单号、发货时间与状态。
 * 出库服务自带事务且会再次校验订单状态与剩余可出库数量；回写失败时补偿删除出库草稿。
 */
export function shipSalesDelivery(db, id, body = {}) {
  const delivery = mustRow(db, 'sales_deliveries', id, '发货通知单')
  if (text(delivery.status) === 'shipped') throw new Error('发货通知单已发货，不能重复发货。')
  if (text(delivery.status) !== 'draft') throw new Error('只有草稿状态的发货通知单可以发货。')
  assertPeriodOpen(db, delivery.period)
  const lines = all(db, 'SELECT * FROM sales_delivery_lines WHERE delivery_id = ? ORDER BY id', [delivery.id])
  if (!lines.length) throw new Error('发货通知单没有明细，不能发货。')
  const date = text(body.date, delivery.date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('发货日期必须为 YYYY-MM-DD 格式。')
  let outbound = null
  try {
    outbound = saveSalesOutbound(db, {
      date,
      order_id: Number(delivery.order_id),
      customer_id: Number(delivery.customer_id),
      warehouse_id: Number(delivery.warehouse_id),
      remark: text(body.remark, '发货通知 ' + delivery.number),
      created_by: text(body.created_by),
      lines: lines.map((line) => ({
        material_id: Number(line.material_id),
        qty: Number(line.qty),
        price: Number(line.price),
        remark: text(line.remark),
      })),
    })
  } catch (error) {
    throw new Error('生成销售出库草稿失败：' + (error && error.message ? error.message : '未知错误'))
  }
  try {
    transaction(db, () => {
      const result = run(db, 'UPDATE sales_deliveries SET status = ?, outbound_id = ?, shipped_at = ? ' +
        'WHERE id = ? AND status = ?', ['shipped', Number(outbound.row.id), nowStamp(), delivery.id, 'draft'])
      if (!Number(result.changes)) throw new Error('发货通知单状态已变化，请刷新后重试。')
      // 发货即产生销售出库来源：登记发货通知 → 出库，以及销售订单 → 出库，保证单据联查与追溯完整
      const outboundId = Number(outbound.row.id)
      run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?)',
      ['sales_delivery', int(delivery.id), 'sales_outbound', outboundId, 'push', nowStamp()])
      run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?)',
      ['sales_order', int(delivery.order_id), 'sales_outbound', outboundId, 'push', nowStamp()])
    })
  } catch (error) {
    try {
      transaction(db, () => {
        run(db, 'DELETE FROM sales_outbound_lines WHERE outbound_id = ?', [Number(outbound.row.id)])
        run(db, 'DELETE FROM sales_outbounds WHERE id = ?', [Number(outbound.row.id)])
      })
    } catch {
      // 补偿失败保留原始错误：出库草稿仍可在销售出库页手工删除
    }
    throw error
  }
  return detailOf(db, delivery.id)
}

/** 作废：只有草稿可以作废，已发货单据的物流与出库草稿不会被回滚。 */
export function cancelSalesDelivery(db, id) {
  const delivery = mustRow(db, 'sales_deliveries', id, '发货通知单')
  if (text(delivery.status) !== 'draft') throw new Error('只有草稿状态的发货通知单可以作废。')
  assertPeriodOpen(db, delivery.period)
  const result = run(db, 'UPDATE sales_deliveries SET status = ? WHERE id = ? AND status = ?', ['cancelled', delivery.id, 'draft'])
  if (!Number(result.changes)) throw new Error('发货通知单状态已变化，请刷新后重试。')
  return detailOf(db, delivery.id)
}

/** 物流跟踪：已发货后更新承运商 / 运单号 / 物流状态 / 地址与联系人，物流状态取值受字典约束。 */
export function updateSalesDeliveryLogistics(db, id, body = {}) {
  const delivery = mustRow(db, 'sales_deliveries', id, '发货通知单')
  if (text(delivery.status) !== 'shipped') throw new Error('只有已发货的发货通知单可以更新物流信息。')
  const updates = {}
  if (body.carrier !== undefined) updates.carrier = text(body.carrier)
  if (body.tracking_number !== undefined) updates.tracking_number = text(body.tracking_number)
  if (body.address !== undefined) updates.address = text(body.address)
  if (body.contact !== undefined) updates.contact = text(body.contact)
  if (body.phone !== undefined) updates.phone = text(body.phone)
  if (body.logistics_status !== undefined) {
    const status = text(body.logistics_status)
    if (!LOGISTICS_STATUSES.includes(status)) {
      throw new Error('物流状态不合法：' + (status || '空') + '，可选 ' + LOGISTICS_STATUSES.join(' / ') + '。')
    }
    updates.logistics_status = status
  }
  const fields = Object.keys(updates)
  if (!fields.length) throw new Error('没有需要更新的物流信息。')
  run(db, 'UPDATE sales_deliveries SET ' + fields.map((field) => field + ' = ?').join(', ') + ' WHERE id = ?',
    [...fields.map((field) => updates[field]), delivery.id])
  return detailOf(db, delivery.id)
}
