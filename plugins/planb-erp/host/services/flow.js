/**
 * 订单流程服务：销售/采购订单的链路进度与金蝶式下推。
 *
 * 进度不单独存表：确认状态看订单本身，下游单据看 order_id 与 document_links，
 * 完成度看订单明细上由销售/采购 service 在过账时回写的 delivered_qty、invoiced_qty
 * 等数量字段。下推只生成下游草稿，库存流水、应收应付与凭证仍由各域 service 在
 * 草稿过账时统一处理，本模块不直接写库存、往来与凭证，避免把勾稽关系复制一份。
 */
import { all, get, int, nowStamp, round2, run, text, today } from './common.js'
import { createPayment, createReceipt } from './arap.js'
import { orderApprovalRequired } from './approval-flows.js'
import { flowPushPolicyOf } from './push-policy.js'
import { saveWorkOrder } from './production.js'
import {
  confirmSalesOrder, getSalesOrder, listSalesOrders, saveSalesInvoice, saveSalesOutbound,
} from './sales.js'
import { saveSalesDelivery } from './sales-deliveries.js'
import {
  confirmPurchaseOrder, getPurchaseOrder, listPurchaseOrders, savePurchaseInbound, savePurchaseInvoice,
} from './purchase.js'

const EPS = 0.004
const TYPES = ['sales', 'purchase']

const STEP_KEYS = {
  sales: ['confirm', 'work-order', 'delivery', 'outbound', 'invoice', 'receipt'],
  purchase: ['confirm', 'inbound', 'invoice', 'payment'],
}

const STEP_LABELS = {
  sales: {
    confirm: '订单确认', 'work-order': '生产/备货', delivery: '发货通知',
    outbound: '销售出库', invoice: '销售发票', receipt: '收款',
  },
  purchase: { confirm: '订单确认', inbound: '采购入库', invoice: '采购发票', payment: '付款' },
}

const PUSH_LABELS = {
  sales: {
    confirm: '确认销售订单', 'work-order': '生成生产工单', delivery: '生成发货通知单',
    outbound: '生成销售出库单', invoice: '生成销售发票', receipt: '登记收款单',
  },
  purchase: {
    confirm: '确认采购订单', inbound: '生成采购入库单', invoice: '生成采购发票', payment: '登记付款单',
  },
}

const DOC_LABELS = {
  work_order: '生产工单',
  sales_delivery: '发货通知单',
  sales_outbound: '销售出库单',
  sales_invoice: '销售发票',
  receivable: '应收单',
  receipt: '收款单',
  purchase_inbound: '采购入库单',
  purchase_invoice: '采购发票',
  payable: '应付单',
  payment: '付款单',
}

const ORDER_LABELS = { sales: '销售订单', purchase: '采购订单' }
const ORDER_TYPES = { sales: 'sales_order', purchase: 'purchase_order' }
const STATUS_LABELS = { draft: '草稿', confirmed: '已确认', closed: '已关闭' }

/** 校验订单类型，缺省按销售订单处理，避免前端漏传参数时直接报错。 */
function parseType(value) {
  const type = text(value, 'sales')
  if (!TYPES.includes(type)) throw new Error('订单类型必须是 sales 或 purchase。')
  return type
}

function parseOrderId(value) {
  const id = int(value)
  if (!id || id < 1) throw new Error('订单 id 不合法。')
  return id
}

function sumOf(rows, key) {
  return round2(rows.reduce((sum, row) => round2(sum + Number(row[key] || 0)), 0))
}

function placeholders(count) {
  return new Array(count).fill('?').join(', ')
}

/** 把业务表行转成契约里的单据摘要，金额统一 round2。 */
function docItems(type, rows, amountKey = 'amount') {
  return rows.map((row) => ({
    type,
    id: Number(row.id),
    number: row.number,
    status: row.status,
    date: row.date,
    amount: round2(row[amountKey]),
  }))
}

/** 按物料汇总订单明细数量：同一成品可能拆成多行。 */
function requiredByMaterial(lines) {
  const map = new Map()
  for (const line of lines) {
    const materialId = Number(line.material_id)
    map.set(materialId, round2((map.get(materialId) || 0) + Number(line.qty)))
  }
  return map
}

function partyNameOf(type, orderRow) {
  const name = text(type === 'sales' ? orderRow.customer_name : orderRow.supplier_name)
  if (name) return name
  const partnerId = Number(type === 'sales' ? orderRow.customer_id : orderRow.supplier_id)
  return (type === 'sales' ? '客户 #' : '供应商 #') + partnerId
}

function orderLinesOf(db, type, orderId) {
  const table = type === 'sales' ? 'sales_order_lines' : 'purchase_order_lines'
  return all(db, 'SELECT * FROM ' + table + ' WHERE order_id = ? ORDER BY id', [int(orderId)])
}

function linkTargetIds(db, sourceType, sourceId, targetType) {
  return all(db, 'SELECT target_id FROM document_links WHERE source_type = ? AND source_id = ? AND target_type = ? ORDER BY id',
    [sourceType, int(sourceId), targetType]).map((row) => Number(row.target_id))
}

/** 下推生成下游单据后登记来源，供链路查询与重复下推判断使用。 */
function linkDocument(db, sourceType, sourceId, targetType, targetId) {
  run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) '
    + 'VALUES (?, ?, ?, ?, ?, ?)',
  [sourceType, int(sourceId), targetType, int(targetId), 'push', nowStamp()])
}

/**
 * 下推数量输入：body.lines 传 [{ line_id, qty }] 时按指定数量生成，
 * 不传或空数组时按剩余数量全量下推，兼容旧接口；任一行超剩余直接拒绝。
 */
function selectedPushLines(body, lines, remainingField, label) {
  const input = body && Array.isArray(body.lines) ? body.lines : null
  if (!input || !input.length) {
    const onlyId = int(body && body.line_id)
    const full = []
    for (const line of lines) {
      if (onlyId && Number(line.id) !== onlyId) continue
      const remaining = round2(Number(line.qty) - Number(line[remainingField]))
      if (remaining > EPS) full.push({ line, qty: remaining })
    }
    return full
  }
  const byId = new Map(lines.map((line) => [Number(line.id), line]))
  const picked = new Map()
  for (const item of input) {
    const lineId = int(item && (item.line_id !== undefined ? item.line_id : item.lineId))
    const line = byId.get(lineId)
    if (!line) throw new Error(label + '第 ' + lineId + ' 行不存在。')
    const remaining = round2(Number(line.qty) - Number(line[remainingField]))
    const qty = round2(item && item.qty)
    if (qty <= EPS) continue
    if (qty - remaining > EPS) {
      throw new Error(label + '第 ' + (lines.indexOf(line) + 1) + ' 行下推数量 ' + qty + ' 超过剩余 ' + remaining + '。')
    }
    picked.set(lineId, round2((picked.get(lineId) || 0) + qty))
  }
  const result = []
  for (const [lineId, qty] of picked.entries()) result.push({ line: byId.get(lineId), qty })
  return result
}

/** 收付款下推金额：body.amount 可指定本次金额，不允许超过未核销合计。 */
function selectedPushAmount(body, open, balanceKey, label) {
  const total = round2(open.reduce((sum, row) => round2(sum + Number(row[balanceKey] || 0)), 0))
  const amount = body && body.amount !== undefined && body.amount !== '' ? round2(body.amount) : total
  if (amount <= EPS) throw new Error(label + '金额必须大于零。')
  if (amount - total > EPS) throw new Error(label + '金额 ' + amount + ' 超过未核销金额 ' + total + '。')
  return amount
}

/** 按到期日从早到晚分配本次收付款金额，支持分批核销。 */
function allocateOpenByAmount(open, amount, idKey, balanceKey) {
  const list = open.slice().sort((left, right) => String(left.due_date || '').localeCompare(String(right.due_date || '')) || Number(left.id) - Number(right.id))
  let left = round2(amount)
  const allocations = []
  for (const row of list) {
    if (left <= EPS) break
    const balance = round2(row[balanceKey])
    if (balance <= EPS) continue
    const used = round2(Math.min(balance, left))
    allocations.push({ [idKey]: Number(row.id), amount: used })
    left = round2(left - used)
  }
  return allocations
}

/** 下游单据明细表：分批下推台账需要把订单行映射到下游行，供逐行追溯。 */
const TARGET_LINE_TABLES = {
  sales_delivery: 'sales_delivery_lines',
  sales_outbound: 'sales_outbound_lines',
  sales_invoice: 'sales_invoice_lines',
  purchase_inbound: 'purchase_inbound_lines',
  purchase_invoice: 'purchase_invoice_lines',
}

/** 写入批次下推台账：数量类记录订单行→下游行，收付款与生产工单记录单据级数量 / 金额。 */
function recordPushLines(db, sourceType, sourceId, targetType, targetId, picks, options = {}) {
  const sourceLines = Array.isArray(picks) ? picks : []
  const targetTable = TARGET_LINE_TABLES[targetType]
  const targetLines = targetTable
    ? all(db, 'SELECT * FROM ' + targetTable + ' WHERE ' + (targetType === 'sales_delivery' ? 'delivery_id' : targetType === 'sales_outbound' ? 'outbound_id' : targetType === 'sales_invoice' ? 'invoice_id' : targetType === 'purchase_inbound' ? 'inbound_id' : 'invoice_id') + ' = ? ORDER BY id', [int(targetId)])
    : []
  const targetByMaterial = new Map()
  for (const line of targetLines) {
    const materialId = Number(line.material_id)
    if (!targetByMaterial.has(materialId)) targetByMaterial.set(materialId, line)
  }
  if (sourceLines.length) {
    for (const pick of sourceLines) {
      const sourceLine = pick.line
      const targetLine = targetByMaterial.get(Number(sourceLine.material_id))
      run(db, 'INSERT INTO document_push_lines (source_type, source_id, source_line_id, target_type, target_id, target_line_id, qty, amount, created_at) '
        + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        text(sourceType), int(sourceId), int(sourceLine.id), text(targetType), int(targetId),
        targetLine ? int(targetLine.id) : null,
        round2(pick.qty),
        targetLine ? round2(targetLine.amount) : round2(Number(pick.qty) * Number(sourceLine.price || 0)),
        nowStamp(),
      ])
    }
    return
  }
  run(db, 'INSERT INTO document_push_lines (source_type, source_id, source_line_id, target_type, target_id, target_line_id, qty, amount, created_at) '
    + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    text(sourceType), int(sourceId), null, text(targetType), int(targetId), null, 0,
    round2(options.amount || 0), nowStamp(),
  ])
}

/** 读取一条单据关系上的分批下推台账，供上下查展示“这张下游单本次推了多少”。 */
function pushLedgerOf(db, link) {
  const rows = all(db, 'SELECT * FROM document_push_lines WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?',
    [text(link.source_type), int(link.source_id), text(link.target_type), int(link.target_id)])
  if (!rows.length) return {}
  return {
    push_qty: round2(rows.reduce((sum, row) => round2(sum + Number(row.qty || 0)), 0)),
    push_amount: round2(rows.reduce((sum, row) => round2(sum + Number(row.amount || 0)), 0)),
    push_line_count: rows.length,
    push_lines: rows.map((row) => ({
      source_line_id: row.source_line_id === null ? null : Number(row.source_line_id),
      target_line_id: row.target_line_id === null ? null : Number(row.target_line_id),
      qty: round2(row.qty),
      amount: round2(row.amount),
    })),
  }
}

/**
 * 下查关系允许出现的单据类型：与客户端可跳转的路由类型一致。
 * 宿主只返回稳定单据类型（客户端据此映射列表页），不把页面 id 写进业务层。
 */
const LINKED_DOC_TYPES = {
  // 上游来源类型（direction='up'）与下游单据一起登记，订单详情的「来源（父级）」据此返回
  sales_order: [
    'sales_quotation', 'sales_contract', 'work_order', 'sales_delivery', 'sales_outbound',
    'sales_invoice', 'receivable', 'receipt', 'sales_return',
  ],
  purchase_order: [
    'purchase_requisition', 'purchase_inbound', 'purchase_invoice', 'payable', 'payment', 'purchase_return',
  ],
}

const LINKED_DOC_LABELS = {
  sales_quotation: '销售报价单',
  sales_contract: '销售合同',
  purchase_requisition: '采购申请单',
  work_order: '生产工单',
  sales_delivery: '发货通知单',
  sales_outbound: '销售出库单',
  sales_invoice: '销售发票',
  receivable: '应收单',
  receipt: '收款单',
  purchase_inbound: '采购入库单',
  purchase_invoice: '采购发票',
  payable: '应付单',
  payment: '付款单',
  sales_return: '销售退货单',
  purchase_return: '采购退货单',
}

/** 按单据类型读取下查关系里的目标单据摘要；返回的 type 就是客户端路由类型。 */
const LINKED_DOC_QUERIES = {
  sales_quotation: 'SELECT id, number, status, date, total AS amount FROM sales_quotations WHERE id = ?',
  sales_contract: 'SELECT id, number, status, date, total AS amount FROM sales_contracts WHERE id = ?',
  purchase_requisition: 'SELECT id, number, status, date, amount FROM purchase_requisitions WHERE id = ?',
  work_order: 'SELECT id, number, status, date, COALESCE((SELECT SUM(wm.amount) FROM work_order_materials wm WHERE wm.work_order_id = work_orders.id), 0) AS amount FROM work_orders WHERE id = ?',
  sales_delivery: 'SELECT id, number, status, date, COALESCE((SELECT SUM(l.amount) FROM sales_delivery_lines l WHERE l.delivery_id = sales_deliveries.id), 0) AS amount FROM sales_deliveries WHERE id = ?',
  sales_outbound: 'SELECT id, number, status, date, amount FROM sales_outbounds WHERE id = ?',
  sales_invoice: 'SELECT id, number, status, date, total AS amount FROM sales_invoices WHERE id = ?',
  receivable: 'SELECT id, number, status, date, amount FROM receivables WHERE id = ?',
  receipt: 'SELECT id, number, status, date, amount FROM receipts WHERE id = ?',
  purchase_inbound: 'SELECT id, number, status, date, amount FROM purchase_inbounds WHERE id = ?',
  purchase_invoice: 'SELECT id, number, status, date, total AS amount FROM purchase_invoices WHERE id = ?',
  payable: 'SELECT id, number, status, date, amount FROM payables WHERE id = ?',
  payment: 'SELECT id, number, status, date, amount FROM payments WHERE id = ?',
  sales_return: 'SELECT id, number, status, date, total AS amount FROM sales_returns WHERE id = ?',
  purchase_return: 'SELECT id, number, status, date, total AS amount FROM purchase_returns WHERE id = ?',
}

/**
 * 订单的下查 / 上查关系：document_links 可能按任意方向写入，两个方向都查，
 * 再把另一端解析成「目标单据类型 + 主键 + 编号」，避免下查列表只有关系没有可跳转类型。
 * 已删除的目标单据直接跳过，不返回点不动的空行。
 */
function linkedDocsOf(db, orderDocType, orderId) {
  const allowed = new Set(LINKED_DOC_TYPES[orderDocType] || [])
  const orderIdValue = int(orderId)
  const rows = all(db, 'SELECT * FROM document_links '
    + 'WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?) ORDER BY id',
  [orderDocType, orderIdValue, orderDocType, orderIdValue])
  const seen = new Set()
  const result = []
  for (const link of rows) {
    const orderIsSource = text(link.source_type) === orderDocType && int(link.source_id) === orderIdValue
    const otherType = orderIsSource ? text(link.target_type) : text(link.source_type)
    const otherId = orderIsSource ? int(link.target_id) : int(link.source_id)
    if (!allowed.has(otherType) || !otherId) continue
    const key = otherType + ':' + otherId
    if (seen.has(key)) continue
    seen.add(key)
    const query = LINKED_DOC_QUERIES[otherType]
    const target = query ? get(db, query, [otherId]) : null
    if (!target) continue
    result.push({
      type: otherType,
      route_type: otherType,
      type_label: LINKED_DOC_LABELS[otherType] || otherType,
      id: Number(target.id),
      number: text(target.number),
      status: text(target.status),
      date: text(target.date),
      amount: round2(target.amount),
      direction: orderIsSource ? 'down' : 'up',
      relation: text(link.relation, 'push'),
      source_type: text(link.source_type),
      source_id: int(link.source_id),
      target_type: text(link.target_type),
      target_id: int(link.target_id),
      ...pushLedgerOf(db, link),
    })
  }
  return result
}

/**
 * 下推单据日期：显式传入优先；省略时沿用订单日期（演示账套期间固定，
 * 避免运行时间跨年后默认 today() 落在不存在的会计期间），订单期间已结账再退回当天。
 */
function pushDate(db, value, order) {
  const date = text(value)
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('下推日期必须为 YYYY-MM-DD 格式。')
    return date
  }
  const orderDate = text(order && order.date)
  if (orderDate) {
    const probe = get(db, 'SELECT status FROM periods WHERE year = ? AND month = ?',
      [Number(orderDate.slice(0, 4)), Number(orderDate.slice(5, 7))])
    if (probe && probe.status !== 'closed') return orderDate
  }
  return today()
}

/**
 * 销售链路单据：生产工单来自 document_links，发货通知 / 出库 / 发票按 order_id 关联，
 * 应收来自已过账销售发票，收款按核销明细反查。
 */
function salesDocsOf(db, order) {
  const workOrderIds = linkTargetIds(db, 'sales_order', order.id, 'work_order')
  const workOrders = workOrderIds.length
    ? all(db, `SELECT w.id, w.number, w.status, w.date, w.qty, w.completed_qty, w.material_id,
        COALESCE((SELECT SUM(wm.amount) FROM work_order_materials wm WHERE wm.work_order_id = w.id), 0) AS amount
      FROM work_orders w WHERE w.id IN (${placeholders(workOrderIds.length)}) ORDER BY w.id`, workOrderIds)
    : []
  const deliveries = all(db, 'SELECT d.id, d.number, d.status, d.date, '
    + 'COALESCE((SELECT SUM(l.amount) FROM sales_delivery_lines l WHERE l.delivery_id = d.id), 0) AS amount '
    + 'FROM sales_deliveries d WHERE d.order_id = ? ORDER BY d.id', [int(order.id)])
  const outbounds = all(db, 'SELECT id, number, status, date, amount FROM sales_outbounds WHERE order_id = ? ORDER BY id', [int(order.id)])
  const invoices = all(db, 'SELECT id, number, status, date, total AS amount FROM sales_invoices WHERE order_id = ? ORDER BY id', [int(order.id)])
  const invoiceIds = invoices.map((row) => Number(row.id))
  const receivables = invoiceIds.length
    ? all(db, 'SELECT id, number, status, date, amount, balance, due_date FROM receivables '
      + 'WHERE source_type = ? AND source_id IN (' + placeholders(invoiceIds.length) + ') ORDER BY id',
    ['sales_invoice', ...invoiceIds])
    : []
  const receivableIds = receivables.map((row) => Number(row.id))
  const receipts = receivableIds.length
    ? all(db, 'SELECT DISTINCT r.id, r.number, r.status, r.date, r.amount FROM receipts r '
      + 'JOIN receipt_allocations a ON a.receipt_id = r.id '
      + 'WHERE a.receivable_id IN (' + placeholders(receivableIds.length) + ') ORDER BY r.id', receivableIds)
    : []
  return { workOrders, deliveries, outbounds, invoices, receivables, receipts }
}

/** 采购链路单据：入库与发票按 order_id 关联，应付来自已过账采购发票，付款按核销明细反查。 */
function purchaseDocsOf(db, order) {
  const inbounds = all(db, 'SELECT id, number, status, date, amount FROM purchase_inbounds WHERE order_id = ? ORDER BY id', [int(order.id)])
  const invoices = all(db, 'SELECT id, number, status, date, total AS amount FROM purchase_invoices WHERE order_id = ? ORDER BY id', [int(order.id)])
  const invoiceIds = invoices.map((row) => Number(row.id))
  const payables = invoiceIds.length
    ? all(db, 'SELECT id, number, status, date, amount, balance, due_date FROM payables '
      + 'WHERE source_type = ? AND source_id IN (' + placeholders(invoiceIds.length) + ') ORDER BY id',
    ['purchase_invoice', ...invoiceIds])
    : []
  const payableIds = payables.map((row) => Number(row.id))
  const payments = payableIds.length
    ? all(db, 'SELECT DISTINCT p.id, p.number, p.status, p.date, p.amount FROM payments p '
      + 'JOIN payment_allocations a ON a.payment_id = p.id '
      + 'WHERE a.payable_id IN (' + placeholders(payableIds.length) + ') ORDER BY p.id', payableIds)
    : []
  return { inbounds, invoices, payables, payments }
}

function salesContext(store, order, lines) {
  const db = store.requireDb()
  const docs = salesDocsOf(db, order)
  const bomLines = []
  for (const line of lines) {
    const bom = get(db, "SELECT * FROM boms WHERE material_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1",
      [Number(line.material_id)])
    if (bom) bomLines.push({ line, bom, materialId: Number(line.material_id) })
  }
  const planned = new Map()
  for (const row of all(db, `SELECT w.material_id, COALESCE(SUM(w.qty), 0) AS qty FROM document_links l
      JOIN work_orders w ON w.id = l.target_id
      WHERE l.source_type = 'sales_order' AND l.source_id = ? AND l.target_type = 'work_order'
      GROUP BY w.material_id`, [int(order.id)])) {
    planned.set(Number(row.material_id), round2(row.qty))
  }
  const openReceivables = docs.receivables.filter((row) => round2(row.balance) > EPS)
  return {
    type: 'sales',
    db,
    order,
    lines,
    docs,
    bomLines,
    planned,
    openReceivables,
    receivableBalance: sumOf(openReceivables, 'balance'),
    totalQty: sumOf(lines, 'qty'),
    deliveredQty: sumOf(lines, 'delivered_qty'),
    invoicedQty: sumOf(lines, 'invoiced_qty'),
  }
}

function purchaseContext(store, order, lines) {
  const db = store.requireDb()
  const docs = purchaseDocsOf(db, order)
  const openPayables = docs.payables.filter((row) => round2(row.balance) > EPS)
  return {
    type: 'purchase',
    db,
    order,
    lines,
    docs,
    openPayables,
    payableBalance: sumOf(openPayables, 'balance'),
    totalQty: sumOf(lines, 'qty'),
    receivedQty: sumOf(lines, 'received_qty'),
    invoicedQty: sumOf(lines, 'invoiced_qty'),
  }
}

/** 销售单步状态：完成看数量回写，草稿或部分过账算 warning，其余留待后续激活。 */
function salesSteps(ctx) {
  const { order, lines, docs, bomLines, planned } = ctx
  const required = requiredByMaterial(lines)
  const bomMaterialIds = new Set(bomLines.map((item) => item.materialId))
  let productionDone = true
  for (const [materialId, qty] of required.entries()) {
    if (!bomMaterialIds.has(materialId)) continue
    if ((planned.get(materialId) || 0) + EPS < qty) {
      productionDone = false
      break
    }
  }
  const outboundDone = ctx.totalQty <= EPS || ctx.deliveredQty + EPS >= ctx.totalQty
  const invoiceDone = ctx.totalQty <= EPS || ctx.invoicedQty + EPS >= ctx.totalQty
  const receiptDone = docs.receivables.length > 0 && ctx.receivableBalance <= EPS
  // 发货通知：存在未发货草稿需关注；已发货或订单已全部出库都视为完成，兼容不经发货通知直接出库的旧口径
  const deliveryDraft = docs.deliveries.some((row) => row.status === 'draft')
  const deliveryShipped = docs.deliveries.some((row) => row.status === 'shipped')
  const deliveryDone = deliveryShipped || outboundDone
  const draftOf = (rows) => rows.some((row) => row.status === 'draft')
  const outboundWarn = draftOf(docs.outbounds) || ctx.deliveredQty > EPS
  const invoiceWarn = draftOf(docs.invoices) || ctx.invoicedQty > EPS
  const receiptWarn = draftOf(docs.receipts) || docs.receipts.length > 0
  return [
    {
      key: 'confirm',
      label: STEP_LABELS.sales.confirm,
      state: order.status === 'draft' ? 'pending' : 'done',
      docs: [],
    },
    {
      key: 'work-order',
      label: STEP_LABELS.sales['work-order'],
      state: productionDone ? 'done' : (docs.workOrders.length ? 'warning' : 'pending'),
      docs: docItems('work_order', docs.workOrders),
    },
    {
      key: 'delivery',
      label: STEP_LABELS.sales.delivery,
      state: deliveryDone ? 'done' : (deliveryDraft ? 'warning' : 'pending'),
      docs: docItems('sales_delivery', docs.deliveries),
    },
    {
      key: 'outbound',
      label: STEP_LABELS.sales.outbound,
      state: outboundDone ? 'done' : (outboundWarn ? 'warning' : 'pending'),
      docs: docItems('sales_outbound', docs.outbounds),
    },
    {
      key: 'invoice',
      label: STEP_LABELS.sales.invoice,
      state: invoiceDone ? 'done' : (invoiceWarn ? 'warning' : 'pending'),
      docs: docItems('sales_invoice', docs.invoices),
    },
    {
      key: 'receipt',
      label: STEP_LABELS.sales.receipt,
      state: receiptDone ? 'done' : (receiptWarn ? 'warning' : 'pending'),
      docs: [...docItems('receivable', docs.receivables), ...docItems('receipt', docs.receipts)],
    },
  ]
}

/** 采购单步状态：口径与销售一致，单独写是因为入库、付款的表与字段不同。 */
function purchaseSteps(ctx) {
  const { order, docs } = ctx
  const inboundDone = ctx.totalQty <= EPS || ctx.receivedQty + EPS >= ctx.totalQty
  const invoiceDone = ctx.totalQty <= EPS || ctx.invoicedQty + EPS >= ctx.totalQty
  const paymentDone = docs.payables.length > 0 && ctx.payableBalance <= EPS
  const draftOf = (rows) => rows.some((row) => row.status === 'draft')
  const inboundWarn = draftOf(docs.inbounds) || ctx.receivedQty > EPS
  const invoiceWarn = draftOf(docs.invoices) || ctx.invoicedQty > EPS
  const paymentWarn = draftOf(docs.payments) || docs.payments.length > 0
  return [
    {
      key: 'confirm',
      label: STEP_LABELS.purchase.confirm,
      state: order.status === 'draft' ? 'pending' : 'done',
      docs: [],
    },
    {
      key: 'inbound',
      label: STEP_LABELS.purchase.inbound,
      state: inboundDone ? 'done' : (inboundWarn ? 'warning' : 'pending'),
      docs: docItems('purchase_inbound', docs.inbounds),
    },
    {
      key: 'invoice',
      label: STEP_LABELS.purchase.invoice,
      state: invoiceDone ? 'done' : (invoiceWarn ? 'warning' : 'pending'),
      docs: docItems('purchase_invoice', docs.invoices),
    },
    {
      key: 'payment',
      label: STEP_LABELS.purchase.payment,
      state: paymentDone ? 'done' : (paymentWarn ? 'warning' : 'pending'),
      docs: [...docItems('payable', docs.payables), ...docItems('payment', docs.payments)],
    },
  ]
}

/**
 * 给步骤补当前阶段：第一个未完成步骤在订单可继续时标 active，
 * 已关闭订单不再提示推进，整条链路完成时给出“全链完成”。
 */
function finalizeSteps(steps, orderStatus) {
  const total = steps.length
  // 无需下推的阶段（skipped）按已完成处理：进度、全链完成与当前阶段都统一口径
  const finished = (step) => step.state === 'done' || step.state === 'skipped'
  const doneCount = steps.filter(finished).length
  const progress = total ? Math.round(doneCount / total * 100) : 0
  const current = steps.find((step) => !finished(step)) || null
  if (!current) {
    return { steps, complete: true, progress: 100, step: '', stepLabel: '全链完成', nextStep: '', nextLabel: '' }
  }
  if (orderStatus === 'closed') {
    return { steps, complete: false, progress, step: '', stepLabel: '订单已关闭', nextStep: '', nextLabel: '' }
  }
  if (current.state === 'pending') current.state = 'active'
  return {
    steps,
    complete: false,
    progress,
    step: current.key,
    stepLabel: current.label,
    nextStep: current.key,
    nextLabel: current.label,
  }
}

const PUSH_STATUS_LABELS = {
  ready: '可下推',
  done: '已完成',
  skipped: '无需下推',
  waiting: '待前置',
  draft: '存在草稿',
  blocked: '已关闭',
}

/**
 * 可下推动作：enabled 供按钮直接判断是否可点，status 描述业务状态；
 * 数量类动作附带可下推 / 已下推 / 合计，收付款类动作用金额三件套，
 * 页面据此展示“还能推多少、已经推了多少”，不再只靠一句不可用原因。
 */
function pushItem(step, label, status, reason, metrics = {}) {
  return {
    step,
    label,
    enabled: status === 'ready',
    status,
    status_label: PUSH_STATUS_LABELS[status] || status,
    reason: status === 'ready' ? '' : reason,
    ...metrics,
  }
}

/** 数量三件套：可下推数量、已下推数量、订单合计数量。 */
function qtyMetrics(available, pushed, total) {
  return {
    available_qty: round2(available),
    pushed_qty: round2(pushed),
    total_qty: round2(total),
  }
}

/** 金额三件套：可下推金额、已下推金额、应收 / 应付合计金额。 */
function amountMetrics(available, pushed, total) {
  return {
    available_amount: round2(available),
    pushed_amount: round2(pushed),
    total_amount: round2(total),
  }
}

/** 应收 / 应付合计与未核销金额：收付款下推用金额而不是数量。 */
function settlementOf(rows, balanceKey) {
  let total = 0
  let open = 0
  for (const row of rows) {
    total = round2(total + Number(row.amount || 0))
    open = round2(open + Number(row[balanceKey] || 0))
  }
  return { total, open, settled: round2(total - open) }
}

/** 销售可下推动作：按钮文案、业务状态与可下推数量一起给页面，reason 说明为什么不可下推。 */
function salesPushes(ctx) {
  const { order, docs, bomLines, planned, openReceivables } = ctx
  const closed = order.status === 'closed'
  const draftOrder = order.status === 'draft'
  const blocked = '订单已关闭，不能再下推。'
  const confirmFirst = '请先确认销售订单。'
  const required = requiredByMaterial(ctx.lines)
  const bomMaterialIds = new Set(bomLines.map((item) => item.materialId))
  let requiredWithBom = 0
  let plannedQty = 0
  for (const [materialId, qty] of required.entries()) {
    if (!bomMaterialIds.has(materialId)) continue
    requiredWithBom = round2(requiredWithBom + qty)
    plannedQty = round2(plannedQty + Math.min(qty, planned.get(materialId) || 0))
  }
  const productionRemaining = round2(requiredWithBom - plannedQty)
  const noBom = requiredWithBom <= EPS
  const totalQty = ctx.totalQty
  const remainingOutbound = round2(totalQty - ctx.deliveredQty)
  const remainingInvoice = round2(totalQty - ctx.invoicedQty)
  const draftDelivery = docs.deliveries.find((row) => row.status === 'draft')
  const draftOutbound = docs.outbounds.find((row) => row.status === 'draft')
  const draftInvoice = docs.invoices.find((row) => row.status === 'draft')
  const draftReceipt = docs.receipts.find((row) => row.status === 'draft')
  const receivable = settlementOf(docs.receivables, 'balance')
  const workOrderStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : productionRemaining > EPS ? 'ready' : noBom ? 'skipped' : 'done'
  const deliveryStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftDelivery ? 'draft' : remainingOutbound > EPS ? 'ready'
      : docs.deliveries.length ? 'done' : 'skipped'
  const outboundStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftDelivery ? 'draft' : draftOutbound ? 'draft' : remainingOutbound > EPS ? 'ready' : 'done'
  const invoiceStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftInvoice ? 'draft' : remainingInvoice > EPS ? 'ready' : 'done'
  const receiptStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftReceipt ? 'draft' : openReceivables.length ? 'ready' : docs.receivables.length ? 'done' : 'waiting'
  return [
    pushItem('confirm', PUSH_LABELS.sales.confirm, closed ? 'blocked' : draftOrder ? 'ready' : 'done',
      closed ? blocked : '该订单已确认。'),
    pushItem('work-order', PUSH_LABELS.sales['work-order'], workOrderStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : productionRemaining > EPS ? ''
            : noBom ? '订单明细中没有启用的 BOM，无需生成生产工单。' : '订单成品已全部下达生产工单。',
      qtyMetrics(productionRemaining, plannedQty, requiredWithBom)),
    pushItem('delivery', PUSH_LABELS.sales.delivery, deliveryStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftDelivery ? '存在未发货的发货通知单草稿：' + draftDelivery.number + '，请先在发货通知页发货或删除草稿。'
            : remainingOutbound > EPS ? '' : '订单已全部出库，无需生成发货通知单。',
      qtyMetrics(remainingOutbound, ctx.deliveredQty, totalQty)),
    pushItem('outbound', PUSH_LABELS.sales.outbound, outboundStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftDelivery ? '存在未发货的发货通知单草稿：' + draftDelivery.number + '，请先在发货通知页发货生成销售出库单，或删除草稿后再直接出库。'
            : draftOutbound ? '存在未过账的销售出库单草稿：' + draftOutbound.number + '，请先过账或删除。'
              : remainingOutbound > EPS ? '' : '订单已全部出库。',
      qtyMetrics(remainingOutbound, ctx.deliveredQty, totalQty)),
    pushItem('invoice', PUSH_LABELS.sales.invoice, invoiceStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftInvoice ? '存在未过账的销售发票草稿：' + draftInvoice.number + '，请先过账或删除。'
            : remainingInvoice > EPS ? '' : '订单已全部开票。',
      qtyMetrics(remainingInvoice, ctx.invoicedQty, totalQty)),
    pushItem('receipt', PUSH_LABELS.sales.receipt, receiptStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftReceipt ? '存在未过账的收款单草稿：' + draftReceipt.number + '，请先过账。'
            : openReceivables.length ? '' : docs.receivables.length ? '应收单已全部收款。' : '暂无未核销应收单，请先过账销售发票。',
      amountMetrics(receivable.open, receivable.settled, receivable.total)),
  ]
}

/** 采购可下推动作，口径与销售一致。 */
function purchasePushes(ctx) {
  const { order, docs, openPayables } = ctx
  const closed = order.status === 'closed'
  const draftOrder = order.status === 'draft'
  const blocked = '订单已关闭，不能再下推。'
  const confirmFirst = '请先确认采购订单。'
  const totalQty = ctx.totalQty
  const remainingInbound = round2(totalQty - ctx.receivedQty)
  const remainingInvoice = round2(totalQty - ctx.invoicedQty)
  const draftInbound = docs.inbounds.find((row) => row.status === 'draft')
  const draftInvoice = docs.invoices.find((row) => row.status === 'draft')
  const draftPayment = docs.payments.find((row) => row.status === 'draft')
  const payable = settlementOf(docs.payables, 'balance')
  const inboundStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftInbound ? 'draft' : remainingInbound > EPS ? 'ready' : 'done'
  const invoiceStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftInvoice ? 'draft' : remainingInvoice > EPS ? 'ready' : 'done'
  const paymentStatus = closed ? 'blocked' : draftOrder ? 'waiting'
    : draftPayment ? 'draft' : openPayables.length ? 'ready' : docs.payables.length ? 'done' : 'waiting'
  return [
    pushItem('confirm', PUSH_LABELS.purchase.confirm, closed ? 'blocked' : draftOrder ? 'ready' : 'done',
      closed ? blocked : '该订单已确认。'),
    pushItem('inbound', PUSH_LABELS.purchase.inbound, inboundStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftInbound ? '存在未过账的采购入库单草稿：' + draftInbound.number + '，请先过账或删除。'
            : remainingInbound > EPS ? '' : '订单已全部入库。',
      qtyMetrics(remainingInbound, ctx.receivedQty, totalQty)),
    pushItem('invoice', PUSH_LABELS.purchase.invoice, invoiceStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftInvoice ? '存在未过账的采购发票草稿：' + draftInvoice.number + '，请先过账或删除。'
            : remainingInvoice > EPS ? '' : '订单已全部开票。',
      qtyMetrics(remainingInvoice, ctx.invoicedQty, totalQty)),
    pushItem('payment', PUSH_LABELS.purchase.payment, paymentStatus,
      closed ? blocked
        : draftOrder ? confirmFirst
          : draftPayment ? '存在未过账的付款单草稿：' + draftPayment.number + '，请先过账。'
            : openPayables.length ? '' : docs.payables.length ? '应付单已全部付款。' : '暂无未核销应付单，请先过账采购发票。',
      amountMetrics(payable.open, payable.settled, payable.total)),
  ]
}

/** 订单所属期间是否已结账：结账期间只读，下推动作必须隐藏并拒绝。 */
function periodClosedOf(db, period) {
  const target = text(period)
  if (!/^\d{4}-\d{2}/.test(target)) return false
  const row = get(db, 'SELECT status FROM periods WHERE year = ? AND month = ?',
    [Number(target.slice(0, 4)), Number(target.slice(5, 7))])
  return Boolean(row && row.status === 'closed')
}

/** 订单确认的审批闸门：流程要求审核时，未通过的订单不允许在流程入口直接确认。 */
function orderApprovalGateOf(db, type, orderRow) {
  const docType = type === 'sales' ? 'sales_order' : 'purchase_order'
  const required = orderApprovalRequired(db, docType)
  const approvalStatus = String((orderRow && orderRow.approval_status) || 'none')
  const blocked = Boolean(required && orderRow && orderRow.status === 'draft' && approvalStatus !== 'approved')
  let reason = ''
  if (blocked) {
    if (approvalStatus === 'pending') reason = '订单审批中（待审批），审批通过后才能确认订单。'
    else if (approvalStatus === 'rejected') reason = '订单审批已驳回，请重新提交审核并在审批通过后确认订单。'
    else if (approvalStatus === 'cancelled') reason = '订单审批已撤销，请重新提交审核并在审批通过后确认订单。'
    else reason = '订单尚未提交审批，请先提交审核并在审批通过后确认订单。'
  }
  return { required, approvalStatus, blocked, reason }
}

/** 行级下推状态：列表与详情共用，页面据此判断能否批量下推、展示推进入度。 */
function pushStateOf(pushes, orderStatus) {
  const actions = pushes.filter((item) => item.step !== 'confirm')
  const countOf = (status) => actions.filter((item) => item.status === status).length
  const ready = countOf('ready')
  const done = countOf('done')
  const skipped = countOf('skipped')
  let status = 'waiting'
  if (orderStatus === 'closed') status = 'blocked'
  else if (orderStatus === 'draft') status = 'waiting'
  else if (ready > 0) status = done > 0 ? 'partial' : 'ready'
  else if (countOf('draft') > 0) status = 'draft'
  else if (done + skipped >= actions.length) status = 'done'
  return {
    push_status: status,
    push_available_count: ready,
    push_done_count: done,
    push_total_count: actions.length,
    push_draft_count: countOf('draft'),
    push_waiting_count: countOf('waiting'),
  }
}

function timelineOf(type, order) {
  const orderType = ORDER_TYPES[type]
  return {
    at: text(order.created_at, order.date),
    kind: orderType,
    title: ORDER_LABELS[type],
    number: order.number,
    status: order.status,
    description: (type === 'sales' ? '客户 ' : '供应商 ') + partyNameOf(type, order)
      + '，价税合计 ' + round2(order.total).toFixed(2) + ' 元',
    entity_type: orderType,
    entity_id: int(order.id),
  }
}

/** 时间线按发生时间正序，单据日期为业务日期，订单本身用创建时间。 */
function buildTimeline(type, order, docs) {
  const items = [timelineOf(type, order)]
  const append = (docType, rows) => {
    for (const row of rows) {
      items.push({
        at: text(row.date, order.date),
        kind: docType,
        title: DOC_LABELS[docType],
        number: row.number,
        status: row.status,
        description: '金额 ' + round2(row.amount).toFixed(2) + ' 元',
        entity_type: docType,
        entity_id: Number(row.id),
      })
    }
  }
  if (type === 'sales') {
    append('work_order', docs.workOrders)
    append('sales_delivery', docs.deliveries)
    append('sales_outbound', docs.outbounds)
    append('sales_invoice', docs.invoices)
    append('receivable', docs.receivables)
    append('receipt', docs.receipts)
  } else {
    append('purchase_inbound', docs.inbounds)
    append('purchase_invoice', docs.invoices)
    append('payable', docs.payables)
    append('payment', docs.payments)
  }
  items.sort((a, b) => String(a.at).localeCompare(String(b.at)))
  return items.slice(0, 100)
}

/** 明细行补充累计下推与剩余数量，页面直接展示“已出库/待出库、已开票/待开票”等进度。 */
function detailLinesOf(type, lines, ctx = {}) {
  const plannedLeft = new Map(ctx && ctx.planned ? ctx.planned : [])
  return lines.map((line, index) => {
    const result = { ...line, line_no: index + 1 }
    if (type === 'sales') {
      result.pushed_out_qty = round2(line.delivered_qty)
      result.remaining_out_qty = Math.max(0, round2(Number(line.qty) - Number(line.delivered_qty)))
      result.pushed_inv_qty = round2(line.invoiced_qty)
      result.remaining_inv_qty = Math.max(0, round2(Number(line.qty) - Number(line.invoiced_qty)))
      const materialId = Number(line.material_id)
      const planned = round2(Math.min(Number(line.qty), plannedLeft.get(materialId) || 0))
      plannedLeft.set(materialId, round2(Math.max(0, (plannedLeft.get(materialId) || 0) - planned)))
      result.pushed_work_qty = planned
      result.remaining_work_qty = Math.max(0, round2(Number(line.qty) - planned))
    } else {
      result.pushed_in_qty = round2(line.received_qty)
      result.remaining_in_qty = Math.max(0, round2(Number(line.qty) - Number(line.received_qty)))
      result.pushed_inv_qty = round2(line.invoiced_qty)
      result.remaining_inv_qty = Math.max(0, round2(Number(line.qty) - Number(line.invoiced_qty)))
    }
    return result
  })
}

function buildFlowRow(store, type, orderRow, options = {}) {
  const db = store.requireDb()
  const lines = Array.isArray(options.lines) ? options.lines : orderLinesOf(db, type, orderRow.id)
  const ctx = type === 'sales' ? salesContext(store, orderRow, lines) : purchaseContext(store, orderRow, lines)
  const steps = type === 'sales' ? salesSteps(ctx) : purchaseSteps(ctx)
  const info = finalizeSteps(steps, orderRow.status)
  const pushes = type === 'sales' ? salesPushes(ctx) : purchasePushes(ctx)
  // 确认动作同样受审批闸门约束：否则草稿订单会渲染出可点但必然被宿主拒绝的确认按钮
  const approvalGate = orderApprovalGateOf(db, type, orderRow)
  const periodClosed = periodClosedOf(db, orderRow.period)
  if (periodClosed && orderRow.status !== 'closed') {
    const reason = '订单所属期间 ' + orderRow.period + ' 已结账，不能下推。'
    for (const item of pushes) {
      if (!item || item.status === 'done' || item.status === 'skipped') continue
      item.status = 'waiting'
      item.status_label = PUSH_STATUS_LABELS.waiting
      item.enabled = false
      item.reason = reason
    }
  } else if (approvalGate.blocked) {
    const confirmPush = pushes.find((item) => item && item.step === 'confirm')
    if (confirmPush) {
      confirmPush.status = 'waiting'
      confirmPush.status_label = PUSH_STATUS_LABELS.waiting
      confirmPush.enabled = false
      confirmPush.reason = approvalGate.reason
    }
  }
  const pushState = pushStateOf(pushes, orderRow.status)
  const nextPush = pushes.find((item) => item && item.step === info.nextStep) || null
  const row = {
    type,
    id: Number(orderRow.id),
    number: orderRow.number,
    date: orderRow.date,
    period: orderRow.period,
    party_id: Number(type === 'sales' ? orderRow.customer_id : orderRow.supplier_id),
    party_name: partyNameOf(type, orderRow),
    amount: round2(orderRow.total),
    net_amount: round2(orderRow.amount),
    tax_amount: round2(orderRow.tax_amount),
    total: round2(orderRow.total),
    status: orderRow.status,
    status_label: STATUS_LABELS[orderRow.status] || orderRow.status,
    line_count: Number(orderRow.line_count || lines.length),
    step: info.step,
    step_label: info.stepLabel,
    next_step: info.nextStep,
    next_label: info.nextLabel,
    next_enabled: Boolean(nextPush && nextPush.enabled && orderRow.status !== 'closed'),
    next_reason: nextPush ? (nextPush.reason || '') : (orderRow.status === 'closed' ? '订单已关闭，不能再推进。' : ''),
    approval_required: approvalGate.required,
    approval_status: approvalGate.approvalStatus,
    period_closed: periodClosed,
    progress: info.progress,
    complete: info.complete,
    steps: info.steps,
    ...pushState,
  }
  if (options.detail) {
    row.lines = detailLinesOf(type, lines, ctx)
    row.timeline = buildTimeline(type, orderRow, ctx.docs)
    row.available_pushes = pushes
    // 下查关系：document_links 两端都查，返回目标单据类型（客户端路由类型）供列表页跳转
    row.links = linkedDocsOf(db, ORDER_TYPES[type], orderRow.id)
  } else if (options.pushes) {
    row.available_pushes = pushes
  }
  return row
}

/** 订单列表与详情补下推摘要：页面据此只在存在可下推动作时展示「下推」入口。 */
export function orderPushSummaryOf(store, docType, orderRow) {
  const closed = Boolean(orderRow && orderRow.status === 'closed')
  const empty = {
    push_status: closed ? 'blocked' : 'waiting', push_available_count: 0, push_done_count: 0,
    push_total_count: 0, push_draft_count: 0, push_waiting_count: 0, push_available_steps: [],
  }
  if (!orderRow || orderRow.status !== 'confirmed') return empty
  const type = docType === 'purchase_order' ? 'purchase' : 'sales'
  const row = buildFlowRow(store, type, orderRow, { pushes: true })
  return {
    push_status: row.push_status,
    push_available_count: row.push_available_count,
    push_done_count: row.push_done_count,
    push_total_count: row.push_total_count,
    push_draft_count: row.push_draft_count,
    push_waiting_count: row.push_waiting_count,
    push_available_steps: (row.available_pushes || []).filter((item) => item && item.enabled && item.step !== 'confirm').map((item) => item.step),
  }
}

/** 下推前统一拦截已关闭与未确认订单，避免把 service 的中文校验绕过去。 */
function assertPushing(type, order) {
  if (order.status === 'closed') throw new Error('订单已关闭，不能再下推。')
  if (order.status === 'draft') throw new Error('请先确认' + (type === 'sales' ? '销售订单' : '采购订单') + '。')
}

function pushSalesWorkOrders(store, ctx, body, date) {
  const { db, order, lines } = ctx
  assertPushing('sales', order)
  const lineId = int(body.line_id)
  const targets = lineId ? lines.filter((line) => Number(line.id) === lineId) : lines
  if (lineId && !targets.length) throw new Error('订单明细不存在：' + lineId)
  const planned = new Map(ctx.planned)
  const remainingByMaterial = new Map()
  for (const line of lines) {
    const materialId = Number(line.material_id)
    remainingByMaterial.set(materialId, round2((remainingByMaterial.get(materialId) || 0) + Number(line.qty)))
  }
  for (const [materialId, plannedQty] of planned.entries()) {
    remainingByMaterial.set(materialId, round2(Math.max(0, (remainingByMaterial.get(materialId) || 0) - plannedQty)))
  }
  const required = new Map()
  if (Array.isArray(body.lines) && body.lines.length) {
    for (const item of body.lines) {
      const line = targets.find((row) => Number(row.id) === int(item && (item.line_id !== undefined ? item.line_id : item.lineId)))
      if (!line) throw new Error('生产工单下推明细不存在。')
      const qty = round2(item && item.qty)
      if (qty <= EPS) continue
      const materialId = Number(line.material_id)
      required.set(materialId, round2((required.get(materialId) || 0) + qty))
    }
    for (const [materialId, qty] of required.entries()) {
      const remaining = remainingByMaterial.get(materialId) || 0
      if (qty - remaining > EPS) throw new Error('生产工单下推数量 ' + qty + ' 超过该成品剩余可下达 ' + remaining + '。')
    }
  } else if (lineId) {
    // 兼容旧接口 body.line_id：只推这一行，数量按该物料剩余可下达量
    const plannedLeft = new Map(planned)
    for (const line of targets) {
      const materialId = Number(line.material_id)
      const remaining = round2(Math.max(0, Number(line.qty) - (plannedLeft.get(materialId) || 0)))
      if (remaining > EPS) required.set(materialId, round2((required.get(materialId) || 0) + remaining))
      plannedLeft.set(materialId, round2((plannedLeft.get(materialId) || 0) + remaining))
    }
  } else {
    for (const [materialId, qty] of remainingByMaterial.entries()) {
      if (qty > EPS) required.set(materialId, qty)
    }
  }
  const created = []
  let withoutBom = 0
  for (const [materialId, qty] of required.entries()) {
    const bom = get(db, "SELECT * FROM boms WHERE material_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1", [materialId])
    if (!bom) {
      withoutBom += 1
      continue
    }
    const remaining = round2(qty)
    if (remaining <= EPS) continue
    const workOrder = saveWorkOrder(store, {
      date,
      material_id: materialId,
      bom_id: Number(bom.id),
      qty: remaining,
      plan_start: date,
      plan_end: text(order.delivery_date, date),
      workshop: '',
      priority: 'normal',
      sales_order_id: Number(order.id),
      remark: '销售订单 ' + order.number + ' 下推',
    })
    linkDocument(db, 'sales_order', order.id, 'work_order', workOrder.row.id)
    const sourceLine = targets.find((line) => Number(line.material_id) === Number(materialId)) || targets[0]
    if (sourceLine) recordPushLines(db, 'sales_order', order.id, 'work_order', workOrder.row.id, [{ line: sourceLine, qty: remaining }])
    planned.set(materialId, round2((planned.get(materialId) || 0) + remaining))
    created.push({ type: 'work_order', id: Number(workOrder.row.id), number: workOrder.row.number })
  }
  if (created.length) return created
  if (lineId && withoutBom) throw new Error('该订单明细的物料没有启用 BOM，不能生成生产工单。')
  if (withoutBom === required.size) throw new Error('订单明细中没有启用的 BOM，无法生成生产工单。')
  throw new Error('订单成品已全部下达生产工单，无需重复下推。')
}

/**
 * 下推发货通知：按订单行未出库数量生成发货通知草稿并登记来源。
 * 发货通知页发货时再下推销售出库草稿，保证「订单 → 发货通知 → 销售出库」的金蝶流程顺序。
 */
function pushSalesDelivery(store, ctx, body, date) {
  const { db, order, lines } = ctx
  assertPushing('sales', order)
  const draft = get(db, "SELECT id, number FROM sales_deliveries WHERE order_id = ? AND status = 'draft' ORDER BY id DESC LIMIT 1", [order.id])
  if (draft) throw new Error('已存在未发货的发货通知单草稿（' + draft.number + '），请先发货或删除后再下推。')
  const picked = selectedPushLines(body, lines, 'delivered_qty', '发货通知')
  if (!picked.length) throw new Error('销售订单没有待发货数量。')
  const inputs = picked.map(({ line, qty }) => ({
    order_line_id: Number(line.id),
    material_id: Number(line.material_id),
    qty,
    price: round2(line.price),
    remark: text(line.remark),
  }))
  const result = saveSalesDelivery(db, {
    date,
    order_id: Number(order.id),
    customer_id: Number(order.customer_id),
    warehouse_id: order.warehouse_id || null,
    lines: inputs,
    remark: '销售订单 ' + order.number + ' 下推',
    created_by: '订单流程',
  })
  linkDocument(db, 'sales_order', order.id, 'sales_delivery', result.row.id)
  recordPushLines(db, 'sales_order', order.id, 'sales_delivery', result.row.id, picked)
  return [{ type: 'sales_delivery', id: Number(result.row.id), number: result.row.number }]
}

function pushSalesOutbound(store, ctx, body, date) {
  const { db, order, lines } = ctx
  assertPushing('sales', order)
  // 来源管控：存在未发货的发货通知草稿时必须先在发货通知页发货，避免订单被直接出库绕过发货环节
  const pendingDelivery = get(db, "SELECT id, number FROM sales_deliveries WHERE order_id = ? AND status = 'draft' ORDER BY id DESC LIMIT 1", [order.id])
  if (pendingDelivery) {
    throw new Error('存在未发货的发货通知单草稿（' + pendingDelivery.number + '），请先在发货通知页发货生成销售出库单，或删除草稿后再直接出库。')
  }
  const draft = get(db, "SELECT id, number FROM sales_outbounds WHERE order_id = ? AND status = 'draft' ORDER BY id DESC LIMIT 1", [order.id])
  if (draft) throw new Error('已存在未过账的销售出库单草稿（' + draft.number + '），请先过账或删除后再下推。')
  const picked = selectedPushLines(body, lines, 'delivered_qty', '销售出库')
  if (!picked.length) throw new Error('销售订单没有待出库数量。')
  const inputs = picked.map(({ line, qty }) => ({
    material_id: Number(line.material_id), qty, price: round2(line.price), batch: '', remark: text(line.remark),
  }))
  const result = saveSalesOutbound(db, {
    date,
    order_id: Number(order.id),
    customer_id: Number(order.customer_id),
    warehouse_id: order.warehouse_id || null,
    lines: inputs,
    remark: '销售订单 ' + order.number + ' 下推',
    created_by: '订单流程',
  })
  linkDocument(db, 'sales_order', order.id, 'sales_outbound', result.row.id)
  recordPushLines(db, 'sales_order', order.id, 'sales_outbound', result.row.id, picked)
  return [{ type: 'sales_outbound', id: Number(result.row.id), number: result.row.number }]
}

function pushSalesInvoice(store, ctx, body, date) {
  const { db, order, lines } = ctx
  assertPushing('sales', order)
  const draft = get(db, "SELECT id, number FROM sales_invoices WHERE order_id = ? AND status = 'draft' ORDER BY id DESC LIMIT 1", [order.id])
  if (draft) throw new Error('已存在未过账的销售发票草稿（' + draft.number + '），请先过账或删除后再下推。')
  const picked = selectedPushLines(body, lines, 'invoiced_qty', '销售发票')
  if (!picked.length) throw new Error('销售订单没有待开票数量。')
  const inputs = picked.map(({ line, qty }) => ({
    material_id: Number(line.material_id),
    qty,
    price: round2(line.price),
    tax_rate: round2(line.tax_rate),
    remark: text(line.remark),
  }))
  const result = saveSalesInvoice(db, {
    date,
    order_id: Number(order.id),
    customer_id: Number(order.customer_id),
    lines: inputs,
    remark: '销售订单 ' + order.number + ' 下推',
  })
  linkDocument(db, 'sales_order', order.id, 'sales_invoice', result.row.id)
  recordPushLines(db, 'sales_order', order.id, 'sales_invoice', result.row.id, picked)
  return [{ type: 'sales_invoice', id: Number(result.row.id), number: result.row.number }]
}

function pushSalesReceipt(store, ctx, body, date) {
  const { db, order } = ctx
  assertPushing('sales', order)
  const open = ctx.openReceivables
  if (!open.length) {
    throw new Error(ctx.docs.receivables.length ? '该订单的应收单已全部收款。' : '该订单没有未核销的应收单，请先过账销售发票。')
  }
  const receivableIds = ctx.docs.receivables.map((row) => Number(row.id))
  const draft = get(db, 'SELECT DISTINCT r.id, r.number FROM receipts r '
    + 'JOIN receipt_allocations a ON a.receipt_id = r.id '
    + "WHERE r.status = 'draft' AND a.receivable_id IN (" + placeholders(receivableIds.length) + ') ORDER BY r.id LIMIT 1',
  receivableIds)
  if (draft) throw new Error('已存在未过账的收款单草稿（' + draft.number + '），请先过账。')
  const amount = selectedPushAmount(body, open, 'balance', '收款')
  const allocations = allocateOpenByAmount(open, amount, 'receivable_id', 'balance')
  const result = createReceipt(store, {
    customer_id: Number(order.customer_id),
    date,
    amount,
    allocations,
    remark: '销售订单 ' + order.number + ' 下推',
    maker: '订单流程',
  })
  linkDocument(db, 'sales_order', order.id, 'receipt', result.row.id)
  recordPushLines(db, 'sales_order', order.id, 'receipt', result.row.id, [], { amount })
  return [{ type: 'receipt', id: Number(result.row.id), number: result.row.number }]
}

function pushPurchaseInbound(store, ctx, body, date) {
  const { db, order, lines } = ctx
  assertPushing('purchase', order)
  const draft = get(db, "SELECT id, number FROM purchase_inbounds WHERE order_id = ? AND status = 'draft' ORDER BY id DESC LIMIT 1", [order.id])
  if (draft) throw new Error('已存在未过账的采购入库单草稿（' + draft.number + '），请先过账或删除后再下推。')
  const picked = selectedPushLines(body, lines, 'received_qty', '采购入库')
  if (!picked.length) throw new Error('采购订单没有待入库数量。')
  const inputs = picked.map(({ line, qty }) => ({
    material_id: Number(line.material_id), qty, price: round2(line.price), batch: '', remark: text(line.remark),
  }))
  const result = savePurchaseInbound(db, {
    date,
    order_id: Number(order.id),
    supplier_id: Number(order.supplier_id),
    warehouse_id: order.warehouse_id || null,
    lines: inputs,
    remark: '采购订单 ' + order.number + ' 下推',
    created_by: '订单流程',
  })
  linkDocument(db, 'purchase_order', order.id, 'purchase_inbound', result.row.id)
  recordPushLines(db, 'purchase_order', order.id, 'purchase_inbound', result.row.id, picked)
  return [{ type: 'purchase_inbound', id: Number(result.row.id), number: result.row.number }]
}

function pushPurchaseInvoice(store, ctx, body, date) {
  const { db, order, lines } = ctx
  assertPushing('purchase', order)
  const draft = get(db, "SELECT id, number FROM purchase_invoices WHERE order_id = ? AND status = 'draft' ORDER BY id DESC LIMIT 1", [order.id])
  if (draft) throw new Error('已存在未过账的采购发票草稿（' + draft.number + '），请先过账或删除后再下推。')
  const picked = selectedPushLines(body, lines, 'invoiced_qty', '采购发票')
  if (!picked.length) throw new Error('采购订单没有待开票数量。')
  const inputs = picked.map(({ line, qty }) => ({
    material_id: Number(line.material_id),
    qty,
    price: round2(line.price),
    tax_rate: round2(line.tax_rate),
    remark: text(line.remark),
  }))
  const result = savePurchaseInvoice(db, {
    date,
    order_id: Number(order.id),
    supplier_id: Number(order.supplier_id),
    lines: inputs,
    remark: '采购订单 ' + order.number + ' 下推',
  })
  linkDocument(db, 'purchase_order', order.id, 'purchase_invoice', result.row.id)
  recordPushLines(db, 'purchase_order', order.id, 'purchase_invoice', result.row.id, picked)
  return [{ type: 'purchase_invoice', id: Number(result.row.id), number: result.row.number }]
}

function pushPurchasePayment(store, ctx, body, date) {
  const { db, order } = ctx
  assertPushing('purchase', order)
  const open = ctx.openPayables
  if (!open.length) {
    throw new Error(ctx.docs.payables.length ? '该订单的应付单已全部付款。' : '该订单没有未核销的应付单，请先过账采购发票。')
  }
  const payableIds = ctx.docs.payables.map((row) => Number(row.id))
  const draft = get(db, 'SELECT DISTINCT p.id, p.number FROM payments p '
    + 'JOIN payment_allocations a ON a.payment_id = p.id '
    + "WHERE p.status = 'draft' AND a.payable_id IN (" + placeholders(payableIds.length) + ') ORDER BY p.id LIMIT 1',
  payableIds)
  if (draft) throw new Error('已存在未过账的付款单草稿（' + draft.number + '），请先过账。')
  const amount = selectedPushAmount(body, open, 'balance', '付款')
  const allocations = allocateOpenByAmount(open, amount, 'payable_id', 'balance')
  const result = createPayment(store, {
    supplier_id: Number(order.supplier_id),
    date,
    amount,
    allocations,
    remark: '采购订单 ' + order.number + ' 下推',
    maker: '订单流程',
  })
  linkDocument(db, 'purchase_order', order.id, 'payment', result.row.id)
  recordPushLines(db, 'purchase_order', order.id, 'payment', result.row.id, [], { amount })
  return [{ type: 'payment', id: Number(result.row.id), number: result.row.number }]
}

/** 订单流程列表：分页返回链路进度，列表不返回时间线与可下推动作。 */
export function listFlowOrders(store, query = {}) {
  const db = store.requireDb()
  const type = parseType(query.type)
  const listQuery = {
    q: text(query.q),
    status: text(query.status),
    period: text(query.period),
    page: query.page === undefined || query.page === null || query.page === '' ? 1 : int(query.page, 1),
    pageSize: query.pageSize === undefined || query.pageSize === null || query.pageSize === '' ? 20 : int(query.pageSize, 20),
  }
  const result = type === 'sales' ? listSalesOrders(db, listQuery) : listPurchaseOrders(db, listQuery)
  const rows = result.rows.map((orderRow) => buildFlowRow(store, type, orderRow))
  const summary = result.summary || {}
  return {
    rows,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    summary: {
      count: Number(summary.count || result.total || 0),
      amount: round2(summary.total),
      net_amount: round2(summary.amount),
    },
  }
}

/** 订单流程详情：单行进度 + 明细 + 时间线 + 可下推动作 + 上下查关系。 */
export function getFlowOrder(store, typeValue, idValue) {
  const db = store.requireDb()
  const type = parseType(typeValue)
  const id = parseOrderId(idValue)
  const detail = type === 'sales' ? getSalesOrder(db, id) : getPurchaseOrder(db, id)
  const row = buildFlowRow(store, type, detail.row, { lines: detail.lines, detail: true })
  return {
    row,
    lines: row.lines,
    timeline: row.timeline,
    available_pushes: row.available_pushes,
    links: row.links || [],
  }
}

/**
 * 执行下推：确认只改订单状态，其余步骤调用各域 service 生成草稿，
 * 再把来源写进 document_links；返回创建的单据与刷新后的详情行。
 */
export function pushFlowOrder(store, typeValue, idValue, body = {}) {
  const db = store.requireDb()
  const type = parseType(typeValue)
  const id = parseOrderId(idValue)
  const step = text(body && body.step)
  if (!STEP_KEYS[type].includes(step)) throw new Error('不支持下推步骤：' + (step || '（空）'))
  if (step !== 'confirm' && !flowPushPolicyOf(type, step)) throw new Error('该步骤不在下推规则内：' + step)
  const detail = type === 'sales' ? getSalesOrder(db, id) : getPurchaseOrder(db, id)
  if (periodClosedOf(db, detail.row.period)) throw new Error('订单所属期间 ' + detail.row.period + ' 已结账，不能再下推。')
  const date = pushDate(db, body && body.date, detail.row)
  const ctx = type === 'sales' ? salesContext(store, detail.row, detail.lines) : purchaseContext(store, detail.row, detail.lines)
  let created = []
  if (type === 'sales') {
    if (step === 'confirm') confirmSalesOrder(db, id)
    else if (step === 'work-order') created = pushSalesWorkOrders(store, ctx, body, date)
    else if (step === 'delivery') created = pushSalesDelivery(store, ctx, body, date)
    else if (step === 'outbound') created = pushSalesOutbound(store, ctx, body, date)
    else if (step === 'invoice') created = pushSalesInvoice(store, ctx, body, date)
    else if (step === 'receipt') created = pushSalesReceipt(store, ctx, body, date)
  } else {
    if (step === 'confirm') confirmPurchaseOrder(db, id)
    else if (step === 'inbound') created = pushPurchaseInbound(store, ctx, body, date)
    else if (step === 'invoice') created = pushPurchaseInvoice(store, ctx, body, date)
    else if (step === 'payment') created = pushPurchasePayment(store, ctx, body, date)
  }
  const refreshed = type === 'sales' ? getSalesOrder(db, id) : getPurchaseOrder(db, id)
  const row = buildFlowRow(store, type, refreshed.row, { lines: refreshed.lines, detail: true })
  return { created, row }
}

/** 汇总要按全部订单统计，列表接口单页上限 500，这里按页取完并限制最多 10 页。 */
function allOrderRowsOf(db, type) {
  const rows = []
  const pageSize = 500
  for (let page = 1; page <= 10; page += 1) {
    const chunk = type === 'sales'
      ? listSalesOrders(db, { page, pageSize })
      : listPurchaseOrders(db, { page, pageSize })
    rows.push(...chunk.rows)
    if (rows.length >= Number(chunk.total) || chunk.rows.length < pageSize) break
  }
  return rows
}

function summaryOfType(store, type) {
  const db = store.requireDb()
  const orderRows = allOrderRowsOf(db, type)
  const steps = {}
  for (const key of STEP_KEYS[type]) steps[key] = 0
  let total = 0
  let complete = 0
  let pending = 0
  let closed = 0
  for (const orderRow of orderRows) {
    total += 1
    if (orderRow.status === 'closed') {
      closed += 1
      continue
    }
    const row = buildFlowRow(store, type, orderRow)
    if (row.complete) {
      complete += 1
      continue
    }
    pending += 1
    if (row.next_step && steps[row.next_step] !== undefined) steps[row.next_step] += 1
  }
  const summary = { total, complete, pending, closed, steps }
  for (const key of STEP_KEYS[type]) summary[key.replace('-', '_')] = steps[key]
  return summary
}

/** 各阶段待处理数量：pending 按每单当前未完成阶段计数，供 KPI 直接使用。 */
export function flowOrderSummary(store, typeValue) {
  const filter = text(typeValue)
  if (filter) parseType(filter)
  return {
    sales: summaryOfType(store, 'sales'),
    purchase: summaryOfType(store, 'purchase'),
  }
}
