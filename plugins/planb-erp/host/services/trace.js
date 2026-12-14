/**
 * 条码与全链路追溯服务。
 *
 * 追溯只读：不写库存、凭证与审计，关联关系全部反查业务表已有字段（单据 order_id、
 * source_type/source_id 与 document_links），避免另维护一份链路表造成口径漂移。
 * 输出统一为实体摘要、正序时间线与关联单据；时间线最多 100 条、关联单据最多 30 条。
 */
import { all, get, int, round2, text } from './common.js'
import { movementTypeLabel } from './inventory.js'
import { voucherTypeName } from './voucher.js'

// 条码场景不需要全量数据，限制条数既保护回环接口响应体量，也让扫码结果更聚焦。
const MAX_MATCHES = 30
const MAX_TIMELINE = 100
const MAX_RELATED = 30
const SEARCH_LIMIT = 16

const TYPE_LABELS = {
  material: '物料',
  work_order: '生产工单',
  sales_order: '销售订单',
  purchase_order: '采购订单',
  sales_outbound: '销售出库',
  sales_invoice: '销售发票',
  purchase_inbound: '采购入库',
  purchase_invoice: '采购发票',
  receipt: '收款单',
  payment: '付款单',
  voucher: '记账凭证',
  bom: '物料清单',
  quality_inspection: '质量检验',
  inspection: '质量检验',
  mes_quality_event: 'MES 质量事件',
  quality_event: 'MES 质量事件',
  mes_shipment: 'MES 发货',
  shipment: 'MES 发货',
  mes_report: 'MES 报工',
  sales_return: '销售退货',
  purchase_return: '采购退货',
  receivable: '应收单',
  payable: '应付单',
  inventory_bill: '库存单据',
}

const TYPE_ORDER = [
  'material', 'work_order', 'sales_order', 'purchase_order', 'sales_outbound', 'purchase_inbound',
  'sales_invoice', 'purchase_invoice', 'receipt', 'payment', 'voucher',
]

const DISPOSITION_LABELS = { pending: '待处置', rework: '返工', scrap: '报废', concession: '让步接收' }
const INSPECTION_TYPE_LABELS = { incoming: '来料检验', process: '过程检验', final: '成品检验', outgoing: '出货检验' }
const INSPECTION_RESULT_LABELS = { pending: '待检', pass: '合格', fail: '不合格', conditional: '让步接收' }

function typeLabelOf(type) {
  return TYPE_LABELS[type] || text(type)
}

function typeOrderOf(type) {
  const index = TYPE_ORDER.indexOf(type)
  return index >= 0 ? index : TYPE_ORDER.length
}

/** 数量去掉无意义的尾零，最多保留两位小数。 */
function numText(value) {
  const number = round2(value)
  return number.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

function money(value) {
  const number = round2(value)
  return '¥' + number.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function qtyText(value, unit) {
  return numText(value) + (text(unit) ? ' ' + text(unit) : '')
}

function pctText(part, total) {
  const base = Number(total) || 0
  if (!(base > 0)) return '0%'
  return round2((Number(part) || 0) / base * 100) + '%'
}

function dayText(value) {
  return text(value).slice(0, 10)
}

function sumOf(db, sql, params = []) {
  const row = get(db, sql, params)
  if (!row) return 0
  const value = Object.values(row)[0]
  return round2(value)
}

function placeholdersOf(list) {
  return list.map(() => '?').join(', ')
}

/** 统一的单据引用结构，搜索、关联单据与实体头部共用。 */
function docRef(type, id, number, title, subtitle, status, meta) {
  return {
    type: text(type),
    type_label: typeLabelOf(type),
    id: Number(id) || 0,
    number: text(number),
    title: text(title),
    subtitle: text(subtitle),
    status: text(status),
    meta: meta && typeof meta === 'object' ? meta : {},
  }
}

/** 时间线条目：所有字段固定存在，界面不用再判断空值。 */
function step(at, kind, title, options = {}) {
  return {
    at: text(at).slice(0, 19),
    kind: text(kind),
    title: text(title),
    number: text(options.number),
    status: text(options.status),
    description: text(options.description),
    entity_type: text(options.entity_type),
    entity_id: options.entity_id === undefined || options.entity_id === null || options.entity_id === ''
      ? '' : (Number(options.entity_id) || 0),
  }
}

function timelineKey(item) {
  return [item.at, item.kind, item.title, item.number, item.entity_type, String(item.entity_id), item.description].join('|')
}

/** 时间线统一正序，并按内容去重，避免同一单据从多条关系被重复追加。 */
function finishTimeline(items) {
  const seen = new Set()
  const unique = []
  for (const item of Array.isArray(items) ? items : []) {
    const key = timelineKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(item)
  }
  const ordered = unique.map((item, index) => ({ item, index }))
  ordered.sort((a, b) => {
    if (a.item.at !== b.item.at) return a.item.at < b.item.at ? -1 : 1
    return a.index - b.index
  })
  return ordered.slice(0, MAX_TIMELINE).map((entry) => entry.item)
}

/** 关联单据按类型 + id 去重，最多 30 条；先出现的关系优先。 */
function finishRelated(items) {
  const seen = new Set()
  const result = []
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || !item.type) continue
    const key = item.type + ':' + item.id
    if (seen.has(key)) continue
    seen.add(key)
    result.push(item)
    if (result.length >= MAX_RELATED) break
  }
  return result
}

function traceResult(entity, summary, timeline, related) {
  return {
    entity,
    summary: summary && typeof summary === 'object' ? summary : {},
    timeline: finishTimeline(timeline),
    related: finishRelated(related),
  }
}

/**
 * 读取 document_links 中与某对象相关、且类型在允许清单内的另一端单据。
 * 下推关系可能以任意方向写入，所以两个方向都查。
 */
function linkedIdsOf(db, type, id, allowedTypes) {
  const allowed = new Set((allowedTypes || []).map((item) => text(item)))
  const result = []
  const seen = new Set()
  const rows = all(db, 'SELECT * FROM document_links '
    + 'WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?) ORDER BY id',
  [text(type), int(id), text(type), int(id)])
  for (const row of rows) {
    const sourceIsSelf = text(row.source_type) === text(type) && int(row.source_id) === int(id)
    const otherType = sourceIsSelf ? text(row.target_type) : text(row.source_type)
    const otherId = sourceIsSelf ? int(row.target_id) : int(row.source_id)
    if (!allowed.has(otherType) || !otherId) continue
    const key = otherType + ':' + otherId
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ type: otherType, id: otherId })
  }
  return result
}

function materialDocRef(db, materialId) {
  const row = get(db, 'SELECT * FROM materials WHERE id = ?', [int(materialId)])
  if (!row) return null
  return docRef('material', row.id, row.code, row.name,
    [text(row.spec), text(row.category), text(row.unit)].filter(Boolean).join(' · '), row.status, {
      物料编码: text(row.code),
      条形码: text(row.barcode, '—'),
    })
}

function workOrderDocRef(db, workOrderId) {
  const row = get(db, 'SELECT w.*, m.name AS material_name, m.unit AS material_unit FROM work_orders w '
    + 'LEFT JOIN materials m ON m.id = w.material_id WHERE w.id = ?', [int(workOrderId)])
  if (!row) return null
  return docRef('work_order', row.id, row.number, text(row.material_name, '生产工单'),
    '生产工单 · ' + dayText(row.date), row.status, {
      计划数量: qtyText(row.qty, row.material_unit),
    })
}

function salesOrderDocRef(db, orderId) {
  const row = get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
    + 'LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [int(orderId)])
  if (!row) return null
  return docRef('sales_order', row.id, row.number, text(row.customer_name, '销售订单'),
    '销售订单 · ' + dayText(row.date), row.status, {
      价税合计: money(row.total),
    })
}

/* ============================ 搜索 ============================ */

function searchMaterialRows(db, keyword) {
  return all(db, 'SELECT m.*, (SELECT COALESCE(SUM(s.qty), 0) FROM inventory_stock s WHERE s.material_id = m.id) AS stock_qty '
    + 'FROM materials m WHERE m.barcode = ? OR m.barcode LIKE ? OR m.code = ? OR m.code LIKE ? OR m.name LIKE ? LIMIT ?',
  [keyword, keyword + '%', keyword, keyword + '%', '%' + keyword + '%', SEARCH_LIMIT])
}

function searchWorkOrderRows(db, keyword) {
  return all(db, 'SELECT w.*, m.code AS material_code, m.name AS material_name, m.unit AS material_unit '
    + 'FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id '
    + 'WHERE w.number = ? OR w.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchSalesOrderRows(db, keyword) {
  return all(db, 'SELECT o.*, c.code AS customer_code, c.name AS customer_name, c.short_name AS customer_short_name '
    + 'FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id '
    + 'WHERE o.number = ? OR o.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchPurchaseOrderRows(db, keyword) {
  return all(db, 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name '
    + 'FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id '
    + 'WHERE o.number = ? OR o.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchSalesOutboundRows(db, keyword) {
  return all(db, 'SELECT b.*, c.name AS customer_name, c.short_name AS customer_short_name, so.number AS order_number '
    + 'FROM sales_outbounds b LEFT JOIN customers c ON c.id = b.customer_id '
    + 'LEFT JOIN sales_orders so ON so.id = b.order_id '
    + 'WHERE b.number = ? OR b.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchPurchaseInboundRows(db, keyword) {
  return all(db, 'SELECT b.*, s.name AS supplier_name, s.short_name AS supplier_short_name, po.number AS order_number '
    + 'FROM purchase_inbounds b LEFT JOIN suppliers s ON s.id = b.supplier_id '
    + 'LEFT JOIN purchase_orders po ON po.id = b.order_id '
    + 'WHERE b.number = ? OR b.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchSalesInvoiceRows(db, keyword) {
  return all(db, 'SELECT i.*, c.name AS customer_name, c.short_name AS customer_short_name, so.number AS order_number '
    + 'FROM sales_invoices i LEFT JOIN customers c ON c.id = i.customer_id '
    + 'LEFT JOIN sales_orders so ON so.id = i.order_id '
    + 'WHERE i.number = ? OR i.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchPurchaseInvoiceRows(db, keyword) {
  return all(db, 'SELECT i.*, s.name AS supplier_name, s.short_name AS supplier_short_name, po.number AS order_number '
    + 'FROM purchase_invoices i LEFT JOIN suppliers s ON s.id = i.supplier_id '
    + 'LEFT JOIN purchase_orders po ON po.id = i.order_id '
    + 'WHERE i.number = ? OR i.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchReceiptRows(db, keyword) {
  return all(db, 'SELECT r.*, c.name AS customer_name, c.short_name AS customer_short_name '
    + 'FROM receipts r LEFT JOIN customers c ON c.id = r.customer_id '
    + 'WHERE r.number = ? OR r.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchPaymentRows(db, keyword) {
  return all(db, 'SELECT p.*, s.name AS supplier_name, s.short_name AS supplier_short_name '
    + 'FROM payments p LEFT JOIN suppliers s ON s.id = p.supplier_id '
    + 'WHERE p.number = ? OR p.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function searchVoucherRows(db, keyword) {
  return all(db, 'SELECT v.*, (SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e WHERE e.voucher_id = v.id) AS amount '
    + 'FROM vouchers v WHERE v.number = ? OR v.number LIKE ? LIMIT ?', [keyword, '%' + keyword + '%', SEARCH_LIMIT])
}

function materialMatch(row) {
  const unit = text(row.unit)
  return docRef('material', row.id, row.code, row.name,
    [text(row.spec), text(row.category), unit].filter(Boolean).join(' · '), row.status, {
      物料编码: text(row.code),
      条形码: text(row.barcode, '—'),
      规格: text(row.spec, '—'),
      当前库存: qtyText(row.stock_qty, unit),
    })
}

function workOrderMatch(row) {
  return docRef('work_order', row.id, row.number, text(row.material_name, '生产工单'),
    '生产工单 · ' + dayText(row.date) + (text(row.workshop) ? ' · ' + text(row.workshop) : ''), row.status, {
      成品编码: text(row.material_code, '—'),
      计划数量: qtyText(row.qty, row.material_unit),
    })
}

function salesOrderMatch(row) {
  return docRef('sales_order', row.id, row.number,
    text(row.customer_short_name) || text(row.customer_name, '销售订单'),
    '销售订单 · ' + dayText(row.date) + ' · ' + money(row.total), row.status, {
      客户编码: text(row.customer_code, '—'),
      业务员: text(row.salesman, '—'),
      价税合计: money(row.total),
    })
}

function purchaseOrderMatch(row) {
  return docRef('purchase_order', row.id, row.number,
    text(row.supplier_short_name) || text(row.supplier_name, '采购订单'),
    '采购订单 · ' + dayText(row.date) + ' · ' + money(row.total), row.status, {
      供应商编码: text(row.supplier_code, '—'),
      采购员: text(row.buyer, '—'),
      价税合计: money(row.total),
    })
}

function salesOutboundMatch(row) {
  return docRef('sales_outbound', row.id, row.number, text(row.customer_name, '销售出库'),
    '销售出库 · ' + dayText(row.date) + (text(row.order_number) ? ' · 订单 ' + text(row.order_number) : ''), row.status, {
      客户: text(row.customer_name, '—'),
      订单号: text(row.order_number, '—'),
      金额: money(row.amount),
    })
}

function purchaseInboundMatch(row) {
  return docRef('purchase_inbound', row.id, row.number, text(row.supplier_name, '采购入库'),
    '采购入库 · ' + dayText(row.date) + (text(row.order_number) ? ' · 订单 ' + text(row.order_number) : ''), row.status, {
      供应商: text(row.supplier_name, '—'),
      订单号: text(row.order_number, '—'),
      金额: money(row.amount),
    })
}

function salesInvoiceMatch(row) {
  return docRef('sales_invoice', row.id, row.number, text(row.customer_name, '销售发票'),
    '销售发票 · ' + dayText(row.date) + ' · ' + money(row.total), row.status, {
      客户: text(row.customer_name, '—'),
      订单号: text(row.order_number, '—'),
      价税合计: money(row.total),
    })
}

function purchaseInvoiceMatch(row) {
  return docRef('purchase_invoice', row.id, row.number, text(row.supplier_name, '采购发票'),
    '采购发票 · ' + dayText(row.date) + ' · ' + money(row.total), row.status, {
      供应商: text(row.supplier_name, '—'),
      订单号: text(row.order_number, '—'),
      价税合计: money(row.total),
    })
}

function receiptMatch(row) {
  return docRef('receipt', row.id, row.number, text(row.customer_name, '收款单'),
    '收款单 · ' + dayText(row.date) + ' · ' + money(row.amount), row.status, {
      客户: text(row.customer_name, '—'),
      结算方式: text(row.settlement_method, '—'),
      核销金额: money(row.allocated_amount),
    })
}

function paymentMatch(row) {
  return docRef('payment', row.id, row.number, text(row.supplier_name, '付款单'),
    '付款单 · ' + dayText(row.date) + ' · ' + money(row.amount), row.status, {
      供应商: text(row.supplier_name, '—'),
      结算方式: text(row.settlement_method, '—'),
      核销金额: money(row.allocated_amount),
    })
}

function voucherMatch(row) {
  return docRef('voucher', row.id, row.number,
    text(row.summary, voucherTypeName(row.type_code) + ' ' + text(row.number)),
    voucherTypeName(row.type_code) + ' · ' + dayText(row.date) + ' · ' + money(row.amount), row.status, {
      会计期间: text(row.period),
      制单: text(row.maker, '—'),
      审核: text(row.auditor, '—'),
    })
}

function materialScore(row, keyword) {
  const barcode = text(row.barcode)
  const code = text(row.code)
  if (barcode && barcode === keyword) return 0
  if (code === keyword) return 1
  if (barcode && barcode.startsWith(keyword)) return 2
  if (code.startsWith(keyword)) return 3
  return 4
}

function numberScore(number, keyword) {
  const value = text(number)
  if (value === keyword) return 1
  if (value.startsWith(keyword)) return 2
  return 4
}

/**
 * 条码/单号搜索：条码精确匹配优先，其后是单据号精确、前缀与包含匹配。
 * 结果只含引用信息，选中后再调 /trace/entity 取完整链路。
 */
export function traceSearch(db, value) {
  const keyword = text(value)
  if (!keyword) return { matches: [] }
  const entries = []
  const add = (match, score, date) => {
    if (!match) return
    entries.push({ match, score, date: text(date), index: entries.length })
  }
  for (const row of searchMaterialRows(db, keyword)) add(materialMatch(row), materialScore(row, keyword), '')
  for (const row of searchWorkOrderRows(db, keyword)) add(workOrderMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchSalesOrderRows(db, keyword)) add(salesOrderMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchPurchaseOrderRows(db, keyword)) add(purchaseOrderMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchSalesOutboundRows(db, keyword)) add(salesOutboundMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchPurchaseInboundRows(db, keyword)) add(purchaseInboundMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchSalesInvoiceRows(db, keyword)) add(salesInvoiceMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchPurchaseInvoiceRows(db, keyword)) add(purchaseInvoiceMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchReceiptRows(db, keyword)) add(receiptMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchPaymentRows(db, keyword)) add(paymentMatch(row), numberScore(row.number, keyword), row.date)
  for (const row of searchVoucherRows(db, keyword)) add(voucherMatch(row), numberScore(row.number, keyword), row.date)
  entries.sort((a, b) => a.score - b.score
    || typeOrderOf(a.match.type) - typeOrderOf(b.match.type)
    || b.date.localeCompare(a.date)
    || a.index - b.index)
  return { matches: entries.slice(0, MAX_MATCHES).map((entry) => entry.match) }
}

/* ============================ 物料 ============================ */

function materialTrace(db, id) {
  const row = get(db, 'SELECT m.*, w.name AS warehouse_name FROM materials m '
    + 'LEFT JOIN warehouses w ON w.id = m.default_warehouse_id WHERE m.id = ?', [id])
  if (!row) throw new Error('物料不存在。')
  const unit = text(row.unit)
  const unitSuffix = unit ? ' ' + unit : ''
  const stocks = all(db, 'SELECT s.qty, s.cost_amount, w.name AS warehouse_name FROM inventory_stock s '
    + 'LEFT JOIN warehouses w ON w.id = s.warehouse_id WHERE s.material_id = ? ORDER BY s.warehouse_id', [row.id])
  const stockQty = round2(stocks.reduce((sum, item) => round2(sum + Number(item.qty || 0)), 0))
  const stockAmount = round2(stocks.reduce((sum, item) => round2(sum + Number(item.cost_amount || 0)), 0))
  const stockText = stocks.length
    ? stocks.map((item) => text(item.warehouse_name, '仓库') + ' ' + numText(item.qty) + unitSuffix).join('；')
    : '—'

  const inboundTotals = get(db, 'SELECT COUNT(DISTINCT i.id) AS docs, COALESCE(SUM(l.qty), 0) AS qty '
    + 'FROM purchase_inbound_lines l JOIN purchase_inbounds i ON i.id = l.inbound_id '
    + "WHERE l.material_id = ? AND i.status = 'posted'", [row.id])
  const issueTotals = get(db, 'SELECT COUNT(*) AS times, COALESCE(SUM(-mv.qty), 0) AS qty '
    + "FROM inventory_movements mv WHERE mv.material_id = ? AND mv.type = 'production_out'", [row.id])
  const outboundTotals = get(db, 'SELECT COUNT(DISTINCT b.id) AS docs, COALESCE(SUM(l.qty), 0) AS qty '
    + 'FROM sales_outbound_lines l JOIN sales_outbounds b ON b.id = l.outbound_id '
    + "WHERE l.material_id = ? AND b.status = 'posted'", [row.id])
  const produceCount = get(db, 'SELECT COUNT(*) AS n FROM work_orders WHERE material_id = ?', [row.id])
  const consumeCount = get(db, 'SELECT COUNT(DISTINCT wm.work_order_id) AS n FROM work_order_materials wm WHERE wm.material_id = ?', [row.id])
  const reportCount = get(db, 'SELECT COUNT(*) AS n FROM mes_reports r '
    + 'JOIN work_orders w ON w.id = r.work_order_id WHERE w.material_id = ?', [row.id])
  const qualityCount = get(db, 'SELECT COUNT(*) AS n FROM mes_quality_events q '
    + 'LEFT JOIN work_orders w ON w.id = q.work_order_id WHERE q.material_id = ? OR w.material_id = ?', [row.id, row.id])

  const entity = docRef('material', row.id, row.code, row.name,
    [text(row.spec), text(row.category), unit].filter(Boolean).join(' · '), row.status, {
      物料编码: text(row.code),
      条形码: text(row.barcode, '—'),
      规格型号: text(row.spec, '—'),
      物料类别: text(row.category, '—'),
      计量单位: text(row.unit, '—'),
      默认仓库: text(row.warehouse_name, '—'),
      安全库存: qtyText(row.safety_stock, unit),
      参考进价: money(row.purchase_price),
      参考售价: money(row.sale_price),
      库存分布: stockText,
    })

  const summary = {
    当前库存: numText(stockQty) + unitSuffix,
    库存金额: money(stockAmount),
    采购入库: int(inboundTotals ? inboundTotals.docs : 0) + ' 张 · ' + numText(inboundTotals ? inboundTotals.qty : 0) + unitSuffix,
    生产领用: int(issueTotals ? issueTotals.times : 0) + ' 次 · ' + numText(issueTotals ? issueTotals.qty : 0) + unitSuffix,
    销售出库: int(outboundTotals ? outboundTotals.docs : 0) + ' 张 · ' + numText(outboundTotals ? outboundTotals.qty : 0) + unitSuffix,
    生产工单: int(produceCount ? produceCount.n : 0) + ' 张产出 / ' + int(consumeCount ? consumeCount.n : 0) + ' 张用料',
    'MES 报工': int(reportCount ? reportCount.n : 0) + ' 次',
    质量事件: int(qualityCount ? qualityCount.n : 0) + ' 条',
  }

  const timeline = []
  const related = []

  const inboundDocs = all(db, 'SELECT i.id, i.number, i.date, i.status, i.amount, '
    + 'COALESCE(SUM(l.qty), 0) AS qty, COALESCE(SUM(l.amount), 0) AS line_amount, s.name AS supplier_name '
    + 'FROM purchase_inbound_lines l JOIN purchase_inbounds i ON i.id = l.inbound_id '
    + 'LEFT JOIN suppliers s ON s.id = i.supplier_id '
    + 'WHERE l.material_id = ? GROUP BY i.id ORDER BY i.date, i.id', [row.id])
  for (const doc of inboundDocs) {
    const supplier = text(doc.supplier_name, '供应商')
    timeline.push(step(doc.date, 'purchase_inbound', '采购入库 · ' + supplier, {
      number: doc.number,
      status: doc.status,
      description: '数量 ' + numText(doc.qty) + unitSuffix + ' · 金额 ' + money(doc.line_amount),
      entity_type: 'purchase_inbound',
      entity_id: doc.id,
    }))
    related.push(docRef('purchase_inbound', doc.id, doc.number, supplier,
      '采购入库 · ' + dayText(doc.date), doc.status, {
        数量: numText(doc.qty) + unitSuffix,
        金额: money(doc.line_amount),
      }))
  }

  const purchaseOrders = all(db, 'SELECT o.id, o.number, o.date, o.status, o.total, '
    + 'COALESCE(SUM(l.qty), 0) AS qty, s.name AS supplier_name '
    + 'FROM purchase_order_lines l JOIN purchase_orders o ON o.id = l.order_id '
    + 'LEFT JOIN suppliers s ON s.id = o.supplier_id '
    + 'WHERE l.material_id = ? GROUP BY o.id ORDER BY o.date, o.id', [row.id])
  for (const doc of purchaseOrders) {
    const supplier = text(doc.supplier_name, '供应商')
    timeline.push(step(doc.date, 'purchase_order', '采购订单 · ' + supplier, {
      number: doc.number,
      status: doc.status,
      description: '采购数量 ' + numText(doc.qty) + unitSuffix + ' · 价税合计 ' + money(doc.total),
      entity_type: 'purchase_order',
      entity_id: doc.id,
    }))
    related.push(docRef('purchase_order', doc.id, doc.number, supplier,
      '采购订单 · ' + dayText(doc.date), doc.status, { 价税合计: money(doc.total) }))
  }

  const movements = all(db, 'SELECT mv.*, w.name AS warehouse_name FROM inventory_movements mv '
    + 'LEFT JOIN warehouses w ON w.id = mv.warehouse_id '
    + 'WHERE mv.material_id = ? ORDER BY mv.date DESC, mv.id DESC LIMIT 80', [row.id])
  for (const movement of movements.slice().reverse()) {
    const qtyValue = Number(movement.qty) || 0
    timeline.push(step(movement.date, 'inventory',
      movementTypeLabel(movement.type) + ' · ' + text(movement.warehouse_name, '仓库'), {
        number: movement.number,
        description: (qtyValue >= 0 ? '+' : '') + numText(qtyValue) + unitSuffix + ' · 金额 ' + money(movement.amount),
      }))
  }

  const bomsAsProduct = all(db, 'SELECT * FROM boms WHERE material_id = ? ORDER BY code', [row.id])
  for (const bom of bomsAsProduct) {
    timeline.push(step('', 'bom', 'BOM 产出 · ' + text(bom.code), {
      status: bom.status,
      description: text(bom.name) + ' · 版本 ' + text(bom.version, 'A'),
      entity_type: 'bom',
      entity_id: bom.id,
    }))
    related.push(docRef('bom', bom.id, bom.code, bom.name, '物料清单 · 产出本物料', bom.status, {
      版本: text(bom.version, 'A'),
    }))
  }
  const bomsAsComponent = all(db, 'SELECT DISTINCT b.* FROM bom_lines l '
    + 'JOIN boms b ON b.id = l.bom_id WHERE l.material_id = ? ORDER BY b.code', [row.id])
  for (const bom of bomsAsComponent) {
    timeline.push(step('', 'bom', 'BOM 用料 · ' + text(bom.code), {
      status: bom.status,
      description: text(bom.name) + ' · 本物料为组成件',
      entity_type: 'bom',
      entity_id: bom.id,
    }))
    related.push(docRef('bom', bom.id, bom.code, bom.name, '物料清单 · 耗用本物料', bom.status, {
      版本: text(bom.version, 'A'),
    }))
  }

  const productWorkOrders = all(db, 'SELECT * FROM work_orders WHERE material_id = ? ORDER BY date, id', [row.id])
  for (const workOrder of productWorkOrders) {
    timeline.push(step(workOrder.date, 'work_order', '生产工单 · ' + text(workOrder.number), {
      number: workOrder.number,
      status: workOrder.status,
      description: '计划 ' + qtyText(workOrder.qty, unit) + (text(workOrder.workshop) ? ' · ' + text(workOrder.workshop) : ''),
      entity_type: 'work_order',
      entity_id: workOrder.id,
    }))
    related.push(workOrderDocRef(db, workOrder.id))
  }

  const materialWorkOrders = all(db, 'SELECT w.id, w.number, w.date, w.status, wm.required_qty, wm.issued_qty '
    + 'FROM work_order_materials wm JOIN work_orders w ON w.id = wm.work_order_id '
    + 'WHERE wm.material_id = ? ORDER BY w.date, w.id', [row.id])
  for (const workOrder of materialWorkOrders) {
    const required = Number(workOrder.required_qty) || 0
    const issued = Number(workOrder.issued_qty) || 0
    timeline.push(step(workOrder.date, 'work_order', '工单用料 · ' + text(workOrder.number), {
      number: workOrder.number,
      status: issued >= required - 0.004 ? 'done' : issued > 0 ? 'doing' : 'pending',
      description: '需求 ' + numText(required) + unitSuffix + ' · 已领 ' + numText(issued) + unitSuffix,
      entity_type: 'work_order',
      entity_id: workOrder.id,
    }))
    related.push(workOrderDocRef(db, workOrder.id))
  }

  const reports = all(db, 'SELECT r.*, w.number AS work_order_number, o.name AS operation_name, '
    + 'o.seq AS operation_seq, e.name AS operator_name '
    + 'FROM mes_reports r JOIN work_orders w ON w.id = r.work_order_id '
    + 'LEFT JOIN work_order_operations o ON o.id = r.operation_id '
    + 'LEFT JOIN employees e ON e.id = r.operator_id '
    + 'WHERE w.material_id = ? ORDER BY r.date, r.id', [row.id])
  for (const report of reports) {
    timeline.push(step(text(report.created_at) || report.date, 'mes_report',
      'MES 报工 · ' + text(report.operation_name, '工序 ' + text(report.operation_seq)), {
        number: report.number,
        status: report.status,
        description: '良品 ' + numText(report.good_qty) + ' · 不良 ' + numText(report.defect_qty)
          + ' · 工时 ' + numText(report.hours) + (text(report.operator_name) ? ' · 操作工 ' + text(report.operator_name) : ''),
        entity_type: 'mes_report',
        entity_id: report.id,
      }))
  }

  const qualityEvents = all(db, 'SELECT q.*, w.number AS work_order_number FROM mes_quality_events q '
    + 'LEFT JOIN work_orders w ON w.id = q.work_order_id '
    + 'WHERE q.material_id = ? OR w.material_id = ? ORDER BY q.created_at, q.id', [row.id, row.id])
  for (const event of qualityEvents) {
    timeline.push(step(text(event.created_at) || text(event.handled_at), 'quality_event',
      '质量事件 · ' + text(event.defect_type, '不良'), {
        status: event.status,
        description: '数量 ' + numText(event.qty)
          + (text(event.reason) ? ' · ' + text(event.reason) : '')
          + ' · 处置 ' + text(DISPOSITION_LABELS[event.disposition], text(event.disposition))
          + (text(event.work_order_number) ? ' · 工单 ' + text(event.work_order_number) : ''),
        entity_type: 'quality_event',
        entity_id: event.id,
      }))
    related.push(docRef('quality_event', event.id, text(event.work_order_number), text(event.defect_type, '质量事件'),
      '质量事件 · ' + dayText(event.created_at), event.status, {
        数量: numText(event.qty),
        处置: text(DISPOSITION_LABELS[event.disposition], text(event.disposition)),
      }))
  }

  const inspections = all(db, 'SELECT * FROM quality_inspections WHERE material_id = ? ORDER BY date, id', [row.id])
  for (const inspection of inspections) {
    timeline.push(step(inspection.date, 'inspection',
      text(INSPECTION_TYPE_LABELS[inspection.type], '质量检验') + ' · ' + text(inspection.number), {
        number: inspection.number,
        status: inspection.status,
        description: '检验 ' + numText(inspection.qty) + unitSuffix
          + ' · 合格 ' + numText(inspection.qualified_qty)
          + ' · 结论 ' + text(INSPECTION_RESULT_LABELS[inspection.result], text(inspection.result)),
        entity_type: 'inspection',
        entity_id: inspection.id,
      }))
    related.push(docRef('inspection', inspection.id, inspection.number,
      text(INSPECTION_TYPE_LABELS[inspection.type], '质量检验'),
      '质量检验 · ' + dayText(inspection.date), inspection.status, {
        检验数量: numText(inspection.qty) + unitSuffix,
        结论: text(INSPECTION_RESULT_LABELS[inspection.result], text(inspection.result)),
      }))
  }

  const outbounds = all(db, 'SELECT b.id, b.number, b.date, b.status, b.amount, '
    + 'COALESCE(SUM(l.qty), 0) AS qty, c.name AS customer_name '
    + 'FROM sales_outbound_lines l JOIN sales_outbounds b ON b.id = l.outbound_id '
    + 'LEFT JOIN customers c ON c.id = b.customer_id '
    + 'WHERE l.material_id = ? GROUP BY b.id ORDER BY b.date, b.id', [row.id])
  for (const doc of outbounds) {
    const customer = text(doc.customer_name, '客户')
    timeline.push(step(doc.date, 'sales_outbound', '销售出库 · ' + customer, {
      number: doc.number,
      status: doc.status,
      description: '数量 ' + numText(doc.qty) + unitSuffix + ' · 金额 ' + money(doc.amount),
      entity_type: 'sales_outbound',
      entity_id: doc.id,
    }))
    related.push(docRef('sales_outbound', doc.id, doc.number, customer,
      '销售出库 · ' + dayText(doc.date), doc.status, { 金额: money(doc.amount) }))
  }

  const salesOrders = all(db, 'SELECT o.id, o.number, o.date, o.status, o.total, '
    + 'COALESCE(SUM(l.qty), 0) AS qty, c.name AS customer_name '
    + 'FROM sales_order_lines l JOIN sales_orders o ON o.id = l.order_id '
    + 'LEFT JOIN customers c ON c.id = o.customer_id '
    + 'WHERE l.material_id = ? GROUP BY o.id ORDER BY o.date, o.id', [row.id])
  for (const doc of salesOrders) {
    const customer = text(doc.customer_name, '客户')
    timeline.push(step(doc.date, 'sales_order', '销售订单 · ' + customer, {
      number: doc.number,
      status: doc.status,
      description: '订单数量 ' + numText(doc.qty) + unitSuffix + ' · 价税合计 ' + money(doc.total),
      entity_type: 'sales_order',
      entity_id: doc.id,
    }))
    related.push(docRef('sales_order', doc.id, doc.number, customer,
      '销售订单 · ' + dayText(doc.date), doc.status, { 价税合计: money(doc.total) }))
  }

  const salesInvoices = all(db, 'SELECT i.id, i.number, i.date, i.status, i.total, '
    + 'COALESCE(SUM(l.qty), 0) AS qty, c.name AS customer_name '
    + 'FROM sales_invoice_lines l JOIN sales_invoices i ON i.id = l.invoice_id '
    + 'LEFT JOIN customers c ON c.id = i.customer_id '
    + 'WHERE l.material_id = ? GROUP BY i.id ORDER BY i.date, i.id', [row.id])
  for (const doc of salesInvoices) {
    const customer = text(doc.customer_name, '客户')
    timeline.push(step(doc.date, 'sales_invoice', '销售发票 · ' + customer, {
      number: doc.number,
      status: doc.status,
      description: '开票数量 ' + numText(doc.qty) + unitSuffix + ' · 价税合计 ' + money(doc.total),
      entity_type: 'sales_invoice',
      entity_id: doc.id,
    }))
    related.push(docRef('sales_invoice', doc.id, doc.number, customer,
      '销售发票 · ' + dayText(doc.date), doc.status, { 价税合计: money(doc.total) }))
  }

  return traceResult(entity, summary, timeline, related)
}

/* ============================ 生产工单 ============================ */

function workOrderTrace(db, id) {
  const row = get(db, 'SELECT w.*, m.code AS material_code, m.name AS material_name, '
    + 'm.spec AS material_spec, m.unit AS material_unit, b.code AS bom_code, b.name AS bom_name '
    + 'FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id '
    + 'LEFT JOIN boms b ON b.id = w.bom_id WHERE w.id = ?', [id])
  if (!row) throw new Error('生产工单不存在。')
  const unit = text(row.material_unit)
  const materialLines = all(db, 'SELECT wm.*, m.code, m.name AS material_name, m.spec, m.unit, '
    + 'ROUND(wm.required_qty - wm.issued_qty, 2) AS remaining_qty '
    + 'FROM work_order_materials wm JOIN materials m ON m.id = wm.material_id '
    + 'WHERE wm.work_order_id = ? ORDER BY wm.id', [row.id])
  const reports = all(db, 'SELECT r.*, o.name AS operation_name, e.name AS operator_name '
    + 'FROM mes_reports r LEFT JOIN work_order_operations o ON o.id = r.operation_id '
    + 'LEFT JOIN employees e ON e.id = r.operator_id '
    + 'WHERE r.work_order_id = ? ORDER BY r.date, r.id', [row.id])
  const qualityEvents = all(db, 'SELECT * FROM mes_quality_events WHERE work_order_id = ? ORDER BY created_at, id', [row.id])
  const movements = all(db, 'SELECT mv.*, w.name AS warehouse_name FROM inventory_movements mv '
    + 'LEFT JOIN warehouses w ON w.id = mv.warehouse_id '
    + "WHERE mv.source_type = 'work_order' AND mv.source_id = ? ORDER BY mv.date, mv.id", [row.id])
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source IN ('production_issue', 'production_complete') "
    + 'AND source_id = ? ORDER BY date, id', [String(row.id)])
  const linkedSalesOrderIds = linkedIdsOf(db, 'work_order', row.id, ['sales_order'])
  const orderIds = linkedSalesOrderIds.map((item) => item.id)
  const salesOrders = orderIds.length
    ? all(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
      + 'LEFT JOIN customers c ON c.id = o.customer_id '
      + 'WHERE o.id IN (' + placeholdersOf(orderIds) + ') ORDER BY o.date, o.id', orderIds)
    : []

  const issuedAmount = round2(materialLines.reduce((sum, line) => round2(sum + round2(Number(line.issued_qty) * Number(line.unit_cost))), 0))
  const goodQty = round2(reports.reduce((sum, report) => round2(sum + Number(report.good_qty || 0)), 0))
  const defectQty = round2(reports.reduce((sum, report) => round2(sum + Number(report.defect_qty || 0)), 0))

  const entity = docRef('work_order', row.id, row.number, text(row.material_name, '生产工单'),
    '生产工单 · 计划 ' + qtyText(row.qty, unit) + (text(row.workshop) ? ' · ' + text(row.workshop) : ''), row.status, {
      成品编码: text(row.material_code, '—'),
      成品名称: text(row.material_name, '—'),
      规格型号: text(row.material_spec, '—'),
      BOM: text(row.bom_code, '—'),
      计划数量: qtyText(row.qty, unit),
      已完工数量: qtyText(row.completed_qty, unit),
      计划开工: text(row.plan_start, '—'),
      计划完工: text(row.plan_end, '—'),
      实际开工: text(row.actual_start, '—'),
      实际完工: text(row.actual_end, '—'),
      生产车间: text(row.workshop, '—'),
      优先级: text(row.priority, '—'),
    })

  const summary = {
    计划数量: qtyText(row.qty, unit),
    已完工数量: qtyText(row.completed_qty, unit),
    完工进度: pctText(row.completed_qty, row.qty),
    用料行数: materialLines.length + ' 行',
    已领料金额: money(issuedAmount),
    'MES 报工': reports.length + ' 次 · 良品 ' + numText(goodQty) + ' / 不良 ' + numText(defectQty),
    质量事件: qualityEvents.length + ' 条',
    关联销售订单: salesOrders.length ? salesOrders.map((order) => text(order.number)).join('、') : '—',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'work_order', '生产工单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: '计划 ' + qtyText(row.qty, unit) + (text(row.workshop) ? ' · ' + text(row.workshop) : ''),
    entity_type: 'work_order',
    entity_id: row.id,
  }))
  if (text(row.actual_start)) {
    timeline.push(step(row.actual_start, 'work_order', '生产开工 · ' + text(row.number), {
      number: row.number,
      status: 'in_progress',
      description: '工单实际开工',
      entity_type: 'work_order',
      entity_id: row.id,
    }))
  }
  if (text(row.actual_end)) {
    timeline.push(step(row.actual_end, 'work_order', '生产完工 · ' + text(row.number), {
      number: row.number,
      status: 'completed',
      description: '累计完工 ' + qtyText(row.completed_qty, unit),
      entity_type: 'work_order',
      entity_id: row.id,
    }))
  }
  for (const line of materialLines) {
    const required = Number(line.required_qty) || 0
    const issued = Number(line.issued_qty) || 0
    timeline.push(step(row.date, 'work_order_material', '工单用料 · ' + text(line.code) + ' ' + text(line.material_name), {
      status: issued >= required - 0.004 ? 'done' : issued > 0 ? 'doing' : 'pending',
      description: '需求 ' + qtyText(line.required_qty, line.unit) + ' · 已领 ' + qtyText(line.issued_qty, line.unit)
        + ' · 待领 ' + qtyText(line.remaining_qty, line.unit),
      entity_type: 'material',
      entity_id: line.material_id,
    }))
    related.push(materialDocRef(db, line.material_id))
  }
  for (const movement of movements) {
    const qtyValue = Number(movement.qty) || 0
    timeline.push(step(movement.date, movement.type === 'production_in' ? 'production_in' : 'production_out',
      movementTypeLabel(movement.type) + ' · ' + text(movement.warehouse_name, '仓库'), {
        number: movement.number,
        description: '数量 ' + numText(qtyValue) + (unit ? ' ' + unit : '') + ' · 金额 ' + money(movement.amount),
      }))
  }
  for (const report of reports) {
    timeline.push(step(report.date, 'mes_report', 'MES 报工 · ' + text(report.operation_name, '工序'), {
      number: report.number,
      status: report.status,
      description: '良品 ' + numText(report.good_qty) + ' · 不良 ' + numText(report.defect_qty)
        + ' · 工时 ' + numText(report.hours)
        + (text(report.operator_name) ? ' · 操作工 ' + text(report.operator_name) : ''),
      entity_type: 'mes_report',
      entity_id: report.id,
    }))
  }
  for (const event of qualityEvents) {
    timeline.push(step(text(event.created_at) || text(event.handled_at), 'quality_event',
      '质量事件 · ' + text(event.defect_type, '不良'), {
        status: event.status,
        description: '数量 ' + numText(event.qty)
          + (text(event.reason) ? ' · ' + text(event.reason) : '')
          + ' · 处置 ' + text(DISPOSITION_LABELS[event.disposition], text(event.disposition)),
        entity_type: 'quality_event',
        entity_id: event.id,
      }))
    related.push(docRef('quality_event', event.id, text(entity.number), text(event.defect_type, '质量事件'),
      '质量事件 · ' + dayText(event.created_at), event.status, { 数量: numText(event.qty) }))
  }
  for (const order of salesOrders) {
    timeline.push(step(order.date, 'sales_order', '销售订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.customer_name, '客户') + ' · 价税合计 ' + money(order.total),
      entity_type: 'sales_order',
      entity_id: order.id,
    }))
    related.push(salesOrderDocRef(db, order.id))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '生产凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {
        会计期间: text(voucher.period),
      }))
  }
  related.push(materialDocRef(db, row.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 销售订单 ============================ */

function salesOrderTrace(db, id) {
  const row = get(db, 'SELECT o.*, c.code AS customer_code, c.name AS customer_name, '
    + 'c.short_name AS customer_short_name, c.salesman AS customer_salesman, w.name AS warehouse_name '
    + 'FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id '
    + 'LEFT JOIN warehouses w ON w.id = o.warehouse_id WHERE o.id = ?', [id])
  if (!row) throw new Error('销售订单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, '
    + 'm.spec AS material_spec, m.unit FROM sales_order_lines l '
    + 'LEFT JOIN materials m ON m.id = l.material_id WHERE l.order_id = ? ORDER BY l.id', [row.id])
  const orderQty = round2(lines.reduce((sum, line) => round2(sum + Number(line.qty || 0)), 0))
  const deliveredQty = round2(lines.reduce((sum, line) => round2(sum + Number(line.delivered_qty || 0)), 0))
  const invoicedQty = round2(lines.reduce((sum, line) => round2(sum + Number(line.invoiced_qty || 0)), 0))

  const linkedWorkOrderIds = linkedIdsOf(db, 'sales_order', row.id, ['work_order'])
  const linkedIds = linkedWorkOrderIds.map((item) => item.id)
  let workOrders = linkedIds.length
    ? all(db, 'SELECT w.*, m.name AS material_name, m.unit AS material_unit FROM work_orders w '
      + 'LEFT JOIN materials m ON m.id = w.material_id '
      + 'WHERE w.id IN (' + placeholdersOf(linkedIds) + ') ORDER BY w.date, w.id', linkedIds)
    : []
  const workOrderFromLink = workOrders.length > 0
  if (!workOrders.length) {
    const materialIds = lines.map((line) => int(line.material_id)).filter(Boolean)
    if (materialIds.length) {
      workOrders = all(db, 'SELECT w.*, m.name AS material_name, m.unit AS material_unit FROM work_orders w '
        + 'LEFT JOIN materials m ON m.id = w.material_id '
        + 'WHERE w.material_id IN (' + placeholdersOf(materialIds) + ') '
        + 'ORDER BY w.date DESC, w.id DESC LIMIT 10', materialIds)
    }
  }

  const outbounds = all(db, 'SELECT b.*, w.name AS warehouse_name FROM sales_outbounds b '
    + 'LEFT JOIN warehouses w ON w.id = b.warehouse_id '
    + 'WHERE b.order_id = ? ORDER BY b.date, b.id', [row.id])
  const invoices = all(db, 'SELECT * FROM sales_invoices WHERE order_id = ? ORDER BY date, id', [row.id])
  const invoiceIds = invoices.map((invoice) => Number(invoice.id))
  let receivables = invoiceIds.length
    ? all(db, "SELECT * FROM receivables WHERE source_type = 'sales_invoice' "
      + 'AND source_id IN (' + placeholdersOf(invoiceIds) + ') ORDER BY date, id', invoiceIds)
    : []
  const extraReceivableIds = invoices.map((invoice) => int(invoice.receivable_id)).filter(Boolean)
    .filter((receivableId) => !receivables.some((item) => Number(item.id) === receivableId))
  if (extraReceivableIds.length) {
    receivables = receivables.concat(all(db, 'SELECT * FROM receivables '
      + 'WHERE id IN (' + placeholdersOf(extraReceivableIds) + ') ORDER BY date, id', extraReceivableIds))
  }
  const receivableIds = receivables.map((receivable) => Number(receivable.id))
  const receipts = receivableIds.length
    ? all(db, 'SELECT r.*, c.name AS customer_name, a.amount AS allocated_amount '
      + 'FROM receipt_allocations a JOIN receipts r ON r.id = a.receipt_id '
      + 'LEFT JOIN customers c ON c.id = r.customer_id '
      + 'WHERE a.receivable_id IN (' + placeholdersOf(receivableIds) + ') '
      + 'GROUP BY r.id ORDER BY r.date, r.id', receivableIds)
    : []
  const shipments = all(db, 'SELECT * FROM mes_shipments WHERE sales_order_id = ? ORDER BY date, id', [row.id])
  const returns = all(db, 'SELECT * FROM sales_returns WHERE order_id = ? ORDER BY date, id', [row.id])

  const receivedAmount = round2(receivables.reduce((sum, item) => round2(sum + Number(item.received_amount || 0)), 0))
  const unpaidAmount = round2(receivables.reduce((sum, item) => round2(sum + Number(item.balance || 0)), 0))
  const shippedQty = round2(shipments.reduce((sum, item) => round2(sum + Number(item.qty || 0)), 0))

  const entity = docRef('sales_order', row.id, row.number, text(row.customer_name, '销售订单'),
    '销售订单 · ' + dayText(row.date) + ' · 价税合计 ' + money(row.total), row.status, {
      客户编码: text(row.customer_code, '—'),
      客户名称: text(row.customer_name, '—'),
      业务员: text(row.salesman, '—'),
      订单日期: text(row.date, '—'),
      交货日期: text(row.delivery_date, '—'),
      会计期间: text(row.period, '—'),
      不含税金额: money(row.amount),
      税额: money(row.tax_amount),
      价税合计: money(row.total),
      发货仓库: text(row.warehouse_name, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    订单数量: numText(orderQty),
    已出库数量: numText(deliveredQty),
    已开票数量: numText(invoicedQty),
    不含税金额: money(row.amount),
    税额: money(row.tax_amount),
    价税合计: money(row.total),
    已收款: money(receivedAmount),
    未收款: money(unpaidAmount),
    出库与发票: outbounds.length + ' 张出库 / ' + invoices.length + ' 张发票',
    生产工单: workOrders.length + ' 张',
    发货数量: numText(shippedQty),
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'sales_order', '销售订单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.customer_name, '客户') + ' · 价税合计 ' + money(row.total),
    entity_type: 'sales_order',
    entity_id: row.id,
  }))
  for (const workOrder of workOrders) {
    timeline.push(step(workOrder.date, 'work_order',
      (workOrderFromLink ? '下推生产工单 · ' : '同产品生产工单 · ') + text(workOrder.number), {
        number: workOrder.number,
        status: workOrder.status,
        description: '计划 ' + qtyText(workOrder.qty, workOrder.material_unit)
          + (text(workOrder.workshop) ? ' · ' + text(workOrder.workshop) : ''),
        entity_type: 'work_order',
        entity_id: workOrder.id,
      }))
    related.push(workOrderDocRef(db, workOrder.id))
  }
  for (const outbound of outbounds) {
    timeline.push(step(outbound.date, 'sales_outbound', '销售出库 · ' + text(outbound.number), {
      number: outbound.number,
      status: outbound.status,
      description: text(outbound.warehouse_name, '仓库') + ' · 金额 ' + money(outbound.amount)
        + (Number(outbound.cost_amount) > 0 ? ' · 成本 ' + money(outbound.cost_amount) : ''),
      entity_type: 'sales_outbound',
      entity_id: outbound.id,
    }))
    related.push(docRef('sales_outbound', outbound.id, outbound.number, text(row.customer_name, '销售出库'),
      '销售出库 · ' + dayText(outbound.date), outbound.status, { 金额: money(outbound.amount) }))
  }
  for (const shipment of shipments) {
    timeline.push(step(shipment.date, 'shipment', 'MES 发货 · ' + text(shipment.number), {
      number: shipment.number,
      status: shipment.status,
      description: '数量 ' + numText(shipment.qty) + ' · 金额 ' + money(shipment.amount)
        + (text(shipment.carrier) ? ' · ' + text(shipment.carrier) : '')
        + (text(shipment.tracking_no) ? ' · 运单 ' + text(shipment.tracking_no) : ''),
      entity_type: 'shipment',
      entity_id: shipment.id,
    }))
    related.push(docRef('shipment', shipment.id, shipment.number, text(row.customer_name, 'MES 发货'),
      'MES 发货 · ' + dayText(shipment.date), shipment.status, {
        数量: numText(shipment.qty),
        运单号: text(shipment.tracking_no, '—'),
      }))
  }
  for (const invoice of invoices) {
    timeline.push(step(invoice.date, 'sales_invoice', '销售发票 · ' + text(invoice.number), {
      number: invoice.number,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      entity_type: 'sales_invoice',
      entity_id: invoice.id,
    }))
    related.push(docRef('sales_invoice', invoice.id, invoice.number, text(row.customer_name, '销售发票'),
      '销售发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
  }
  for (const receivable of receivables) {
    timeline.push(step(receivable.date, 'receivable', '应收单 · ' + text(receivable.number), {
      number: receivable.number,
      status: receivable.status,
      description: '金额 ' + money(receivable.amount) + ' · 余额 ' + money(receivable.balance),
      entity_type: 'receivable',
      entity_id: receivable.id,
    }))
    related.push(docRef('receivable', receivable.id, receivable.number, text(row.customer_name, '应收单'),
      '应收单 · ' + dayText(receivable.date), receivable.status, {
        金额: money(receivable.amount),
        余额: money(receivable.balance),
      }))
  }
  for (const receipt of receipts) {
    timeline.push(step(receipt.date, 'receipt', '收款单 · ' + text(receipt.number), {
      number: receipt.number,
      status: receipt.status,
      description: '收款 ' + money(receipt.amount)
        + (Number(receipt.allocated_amount) > 0 ? ' · 本次核销 ' + money(receipt.allocated_amount) : ''),
      entity_type: 'receipt',
      entity_id: receipt.id,
    }))
    related.push(docRef('receipt', receipt.id, receipt.number, text(row.customer_name, '收款单'),
      '收款单 · ' + dayText(receipt.date), receipt.status, { 金额: money(receipt.amount) }))
  }
  for (const salesReturn of returns) {
    timeline.push(step(salesReturn.date, 'sales_return', '销售退货 · ' + text(salesReturn.number), {
      number: salesReturn.number,
      status: salesReturn.status,
      description: '价税合计 ' + money(salesReturn.total),
      entity_type: 'sales_return',
      entity_id: salesReturn.id,
    }))
  }
  for (const line of lines) related.push(materialDocRef(db, line.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 采购订单 ============================ */

function purchaseOrderTrace(db, id) {
  const row = get(db, 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name, '
    + 's.short_name AS supplier_short_name, s.buyer AS supplier_buyer, w.name AS warehouse_name '
    + 'FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id '
    + 'LEFT JOIN warehouses w ON w.id = o.warehouse_id WHERE o.id = ?', [id])
  if (!row) throw new Error('采购订单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, '
    + 'm.spec AS material_spec, m.unit FROM purchase_order_lines l '
    + 'LEFT JOIN materials m ON m.id = l.material_id WHERE l.order_id = ? ORDER BY l.id', [row.id])
  const orderQty = round2(lines.reduce((sum, line) => round2(sum + Number(line.qty || 0)), 0))
  const receivedQty = round2(lines.reduce((sum, line) => round2(sum + Number(line.received_qty || 0)), 0))
  const invoicedQty = round2(lines.reduce((sum, line) => round2(sum + Number(line.invoiced_qty || 0)), 0))

  const inbounds = all(db, 'SELECT b.*, w.name AS warehouse_name FROM purchase_inbounds b '
    + 'LEFT JOIN warehouses w ON w.id = b.warehouse_id '
    + 'WHERE b.order_id = ? ORDER BY b.date, b.id', [row.id])
  const inboundIds = inbounds.map((inbound) => Number(inbound.id))
  const inspections = inboundIds.length
    ? all(db, "SELECT * FROM quality_inspections WHERE source_type = 'purchase_inbound' "
      + 'AND source_id IN (' + placeholdersOf(inboundIds) + ') ORDER BY date, id', inboundIds)
    : []
  const invoices = all(db, 'SELECT * FROM purchase_invoices WHERE order_id = ? ORDER BY date, id', [row.id])
  const invoiceIds = invoices.map((invoice) => Number(invoice.id))
  let payables = invoiceIds.length
    ? all(db, "SELECT * FROM payables WHERE source_type = 'purchase_invoice' "
      + 'AND source_id IN (' + placeholdersOf(invoiceIds) + ') ORDER BY date, id', invoiceIds)
    : []
  const extraPayableIds = invoices.map((invoice) => int(invoice.payable_id)).filter(Boolean)
    .filter((payableId) => !payables.some((item) => Number(item.id) === payableId))
  if (extraPayableIds.length) {
    payables = payables.concat(all(db, 'SELECT * FROM payables '
      + 'WHERE id IN (' + placeholdersOf(extraPayableIds) + ') ORDER BY date, id', extraPayableIds))
  }
  const payableIds = payables.map((payable) => Number(payable.id))
  const payments = payableIds.length
    ? all(db, 'SELECT p.*, a.amount AS allocated_amount FROM payment_allocations a '
      + 'JOIN payments p ON p.id = a.payment_id '
      + 'WHERE a.payable_id IN (' + placeholdersOf(payableIds) + ') '
      + 'GROUP BY p.id ORDER BY p.date, p.id', payableIds)
    : []

  const paidAmount = round2(payables.reduce((sum, item) => round2(sum + Number(item.paid_amount || 0)), 0))
  const unpaidAmount = round2(payables.reduce((sum, item) => round2(sum + Number(item.balance || 0)), 0))

  const entity = docRef('purchase_order', row.id, row.number, text(row.supplier_name, '采购订单'),
    '采购订单 · ' + dayText(row.date) + ' · 价税合计 ' + money(row.total), row.status, {
      供应商编码: text(row.supplier_code, '—'),
      供应商名称: text(row.supplier_name, '—'),
      采购员: text(row.buyer, '—'),
      订单日期: text(row.date, '—'),
      到货日期: text(row.arrival_date, '—'),
      会计期间: text(row.period, '—'),
      不含税金额: money(row.amount),
      税额: money(row.tax_amount),
      价税合计: money(row.total),
      收货仓库: text(row.warehouse_name, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    采购数量: numText(orderQty),
    已入库数量: numText(receivedQty),
    已开票数量: numText(invoicedQty),
    不含税金额: money(row.amount),
    税额: money(row.tax_amount),
    价税合计: money(row.total),
    已付款: money(paidAmount),
    未付款: money(unpaidAmount),
    入库与发票: inbounds.length + ' 张入库 / ' + invoices.length + ' 张发票',
    质检单: inspections.length + ' 张',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'purchase_order', '采购订单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.supplier_name, '供应商') + ' · 价税合计 ' + money(row.total),
    entity_type: 'purchase_order',
    entity_id: row.id,
  }))
  for (const inbound of inbounds) {
    timeline.push(step(inbound.date, 'purchase_inbound', '采购入库 · ' + text(inbound.number), {
      number: inbound.number,
      status: inbound.status,
      description: text(inbound.warehouse_name, '仓库') + ' · 金额 ' + money(inbound.amount),
      entity_type: 'purchase_inbound',
      entity_id: inbound.id,
    }))
    related.push(docRef('purchase_inbound', inbound.id, inbound.number, text(row.supplier_name, '采购入库'),
      '采购入库 · ' + dayText(inbound.date), inbound.status, { 金额: money(inbound.amount) }))
  }
  for (const inspection of inspections) {
    timeline.push(step(inspection.date, 'inspection',
      text(INSPECTION_TYPE_LABELS[inspection.type], '质量检验') + ' · ' + text(inspection.number), {
        number: inspection.number,
        status: inspection.status,
        description: '检验 ' + numText(inspection.qty)
          + ' · 合格 ' + numText(inspection.qualified_qty)
          + ' · 结论 ' + text(INSPECTION_RESULT_LABELS[inspection.result], text(inspection.result)),
        entity_type: 'inspection',
        entity_id: inspection.id,
      }))
    related.push(docRef('inspection', inspection.id, inspection.number,
      text(INSPECTION_TYPE_LABELS[inspection.type], '质量检验'),
      '质量检验 · ' + dayText(inspection.date), inspection.status, {
        结论: text(INSPECTION_RESULT_LABELS[inspection.result], text(inspection.result)),
      }))
  }
  for (const invoice of invoices) {
    timeline.push(step(invoice.date, 'purchase_invoice', '采购发票 · ' + text(invoice.number), {
      number: invoice.number,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      entity_type: 'purchase_invoice',
      entity_id: invoice.id,
    }))
    related.push(docRef('purchase_invoice', invoice.id, invoice.number, text(row.supplier_name, '采购发票'),
      '采购发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
  }
  for (const payable of payables) {
    timeline.push(step(payable.date, 'payable', '应付单 · ' + text(payable.number), {
      number: payable.number,
      status: payable.status,
      description: '金额 ' + money(payable.amount) + ' · 余额 ' + money(payable.balance),
      entity_type: 'payable',
      entity_id: payable.id,
    }))
    related.push(docRef('payable', payable.id, payable.number, text(row.supplier_name, '应付单'),
      '应付单 · ' + dayText(payable.date), payable.status, {
        金额: money(payable.amount),
        余额: money(payable.balance),
      }))
  }
  for (const payment of payments) {
    timeline.push(step(payment.date, 'payment', '付款单 · ' + text(payment.number), {
      number: payment.number,
      status: payment.status,
      description: '付款 ' + money(payment.amount)
        + (Number(payment.allocated_amount) > 0 ? ' · 本次核销 ' + money(payment.allocated_amount) : ''),
      entity_type: 'payment',
      entity_id: payment.id,
    }))
    related.push(docRef('payment', payment.id, payment.number, text(row.supplier_name, '付款单'),
      '付款单 · ' + dayText(payment.date), payment.status, { 金额: money(payment.amount) }))
  }
  for (const line of lines) related.push(materialDocRef(db, line.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 销售出库 ============================ */

function salesOutboundTrace(db, id) {
  const row = get(db, 'SELECT b.*, c.code AS customer_code, c.name AS customer_name, '
    + 'w.name AS warehouse_name, o.number AS order_number FROM sales_outbounds b '
    + 'LEFT JOIN customers c ON c.id = b.customer_id '
    + 'LEFT JOIN warehouses w ON w.id = b.warehouse_id '
    + 'LEFT JOIN sales_orders o ON o.id = b.order_id WHERE b.id = ?', [id])
  if (!row) throw new Error('销售出库单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit '
    + 'FROM sales_outbound_lines l LEFT JOIN materials m ON m.id = l.material_id '
    + 'WHERE l.outbound_id = ? ORDER BY l.id', [row.id])
  const qty = round2(lines.reduce((sum, line) => round2(sum + Number(line.qty || 0)), 0))
  const movements = all(db, 'SELECT mv.*, w.name AS warehouse_name FROM inventory_movements mv '
    + 'LEFT JOIN warehouses w ON w.id = mv.warehouse_id '
    + "WHERE mv.source_type = 'sales_outbound' AND mv.source_id = ? ORDER BY mv.date, mv.id", [row.id])
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source = 'sales_outbound' AND source_id = ? ORDER BY date, id", [String(row.id)])
  const order = row.order_id
    ? get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
      + 'LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [row.order_id])
    : null
  const invoices = row.order_id
    ? all(db, 'SELECT * FROM sales_invoices WHERE order_id = ? ORDER BY date, id', [row.order_id])
    : []
  const invoiceIds = invoices.map((invoice) => Number(invoice.id))
  const receivables = invoiceIds.length
    ? all(db, "SELECT * FROM receivables WHERE source_type = 'sales_invoice' "
      + 'AND source_id IN (' + placeholdersOf(invoiceIds) + ') ORDER BY date, id', invoiceIds)
    : []

  const entity = docRef('sales_outbound', row.id, row.number, text(row.customer_name, '销售出库'),
    '销售出库 · ' + dayText(row.date) + ' · 金额 ' + money(row.amount), row.status, {
      客户编码: text(row.customer_code, '—'),
      客户名称: text(row.customer_name, '—'),
      发货仓库: text(row.warehouse_name, '—'),
      关联订单: text(row.order_number, '—'),
      会计期间: text(row.period, '—'),
      不含税金额: money(row.amount),
      出库成本: money(row.cost_amount),
      过账时间: text(row.posted_at, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    明细行数: lines.length + ' 行',
    出库数量: numText(qty),
    不含税金额: money(row.amount),
    出库成本: money(row.cost_amount),
    毛利: money(round2(Number(row.amount) - Number(row.cost_amount))),
    客户: text(row.customer_name, '—'),
    关联订单: text(row.order_number, '—'),
    凭证: vouchers.length ? vouchers.map((voucher) => text(voucher.number)).join('、') : '—',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'sales_outbound', '销售出库 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.customer_name, '客户') + ' · 金额 ' + money(row.amount),
    entity_type: 'sales_outbound',
    entity_id: row.id,
  }))
  if (order) {
    timeline.push(step(order.date, 'sales_order', '销售订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.customer_name, '客户') + ' · 价税合计 ' + money(order.total),
      entity_type: 'sales_order',
      entity_id: order.id,
    }))
    related.push(salesOrderDocRef(db, order.id))
  }
  for (const movement of movements) {
    timeline.push(step(movement.date, 'inventory', movementTypeLabel(movement.type)
      + ' · ' + text(movement.warehouse_name, '仓库'), {
      number: movement.number,
      description: '数量 ' + numText(movement.qty) + ' · 成本 ' + money(movement.amount),
    }))
  }
  for (const invoice of invoices) {
    timeline.push(step(invoice.date, 'sales_invoice', '销售发票 · ' + text(invoice.number), {
      number: invoice.number,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      entity_type: 'sales_invoice',
      entity_id: invoice.id,
    }))
    related.push(docRef('sales_invoice', invoice.id, invoice.number, text(row.customer_name, '销售发票'),
      '销售发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
  }
  for (const receivable of receivables) {
    timeline.push(step(receivable.date, 'receivable', '应收单 · ' + text(receivable.number), {
      number: receivable.number,
      status: receivable.status,
      description: '金额 ' + money(receivable.amount) + ' · 余额 ' + money(receivable.balance),
      entity_type: 'receivable',
      entity_id: receivable.id,
    }))
    related.push(docRef('receivable', receivable.id, receivable.number, text(row.customer_name, '应收单'),
      '应收单 · ' + dayText(receivable.date), receivable.status, { 余额: money(receivable.balance) }))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '出库成本凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  for (const line of lines) related.push(materialDocRef(db, line.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 采购入库 ============================ */

function purchaseInboundTrace(db, id) {
  const row = get(db, 'SELECT b.*, s.code AS supplier_code, s.name AS supplier_name, '
    + 'w.name AS warehouse_name, o.number AS order_number FROM purchase_inbounds b '
    + 'LEFT JOIN suppliers s ON s.id = b.supplier_id '
    + 'LEFT JOIN warehouses w ON w.id = b.warehouse_id '
    + 'LEFT JOIN purchase_orders o ON o.id = b.order_id WHERE b.id = ?', [id])
  if (!row) throw new Error('采购入库单不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit '
    + 'FROM purchase_inbound_lines l LEFT JOIN materials m ON m.id = l.material_id '
    + 'WHERE l.inbound_id = ? ORDER BY l.id', [row.id])
  const qty = round2(lines.reduce((sum, line) => round2(sum + Number(line.qty || 0)), 0))
  const movements = all(db, 'SELECT mv.*, w.name AS warehouse_name FROM inventory_movements mv '
    + 'LEFT JOIN warehouses w ON w.id = mv.warehouse_id '
    + "WHERE mv.source_type = 'purchase_inbound' AND mv.source_id = ? ORDER BY mv.date, mv.id", [row.id])
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source = 'purchase_inbound' AND source_id = ? ORDER BY date, id", [String(row.id)])
  const inspections = all(db, "SELECT * FROM quality_inspections WHERE source_type = 'purchase_inbound' "
    + 'AND source_id = ? ORDER BY date, id', [row.id])
  const order = row.order_id
    ? get(db, 'SELECT o.*, s.name AS supplier_name FROM purchase_orders o '
      + 'LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = ?', [row.order_id])
    : null
  const invoices = row.order_id
    ? all(db, 'SELECT * FROM purchase_invoices WHERE order_id = ? ORDER BY date, id', [row.order_id])
    : []
  const invoiceIds = invoices.map((invoice) => Number(invoice.id))
  const payables = invoiceIds.length
    ? all(db, "SELECT * FROM payables WHERE source_type = 'purchase_invoice' "
      + 'AND source_id IN (' + placeholdersOf(invoiceIds) + ') ORDER BY date, id', invoiceIds)
    : []

  const entity = docRef('purchase_inbound', row.id, row.number, text(row.supplier_name, '采购入库'),
    '采购入库 · ' + dayText(row.date) + ' · 金额 ' + money(row.amount), row.status, {
      供应商编码: text(row.supplier_code, '—'),
      供应商名称: text(row.supplier_name, '—'),
      收货仓库: text(row.warehouse_name, '—'),
      关联订单: text(row.order_number, '—'),
      会计期间: text(row.period, '—'),
      不含税金额: money(row.amount),
      过账时间: text(row.posted_at, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    明细行数: lines.length + ' 行',
    入库数量: numText(qty),
    不含税金额: money(row.amount),
    供应商: text(row.supplier_name, '—'),
    关联订单: text(row.order_number, '—'),
    质检单: inspections.length + ' 张',
    凭证: vouchers.length ? vouchers.map((voucher) => text(voucher.number)).join('、') : '—',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'purchase_inbound', '采购入库 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.supplier_name, '供应商') + ' · 金额 ' + money(row.amount),
    entity_type: 'purchase_inbound',
    entity_id: row.id,
  }))
  if (order) {
    timeline.push(step(order.date, 'purchase_order', '采购订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.supplier_name, '供应商') + ' · 价税合计 ' + money(order.total),
      entity_type: 'purchase_order',
      entity_id: order.id,
    }))
    related.push(docRef('purchase_order', order.id, order.number, text(order.supplier_name, '采购订单'),
      '采购订单 · ' + dayText(order.date), order.status, { 价税合计: money(order.total) }))
  }
  for (const movement of movements) {
    timeline.push(step(movement.date, 'inventory', movementTypeLabel(movement.type)
      + ' · ' + text(movement.warehouse_name, '仓库'), {
      number: movement.number,
      description: '数量 ' + numText(movement.qty) + ' · 金额 ' + money(movement.amount),
    }))
  }
  for (const inspection of inspections) {
    timeline.push(step(inspection.date, 'inspection',
      text(INSPECTION_TYPE_LABELS[inspection.type], '质量检验') + ' · ' + text(inspection.number), {
        number: inspection.number,
        status: inspection.status,
        description: '检验 ' + numText(inspection.qty)
          + ' · 结论 ' + text(INSPECTION_RESULT_LABELS[inspection.result], text(inspection.result)),
        entity_type: 'inspection',
        entity_id: inspection.id,
      }))
    related.push(docRef('inspection', inspection.id, inspection.number,
      text(INSPECTION_TYPE_LABELS[inspection.type], '质量检验'),
      '质量检验 · ' + dayText(inspection.date), inspection.status, {}))
  }
  for (const invoice of invoices) {
    timeline.push(step(invoice.date, 'purchase_invoice', '采购发票 · ' + text(invoice.number), {
      number: invoice.number,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      entity_type: 'purchase_invoice',
      entity_id: invoice.id,
    }))
    related.push(docRef('purchase_invoice', invoice.id, invoice.number, text(row.supplier_name, '采购发票'),
      '采购发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
  }
  for (const payable of payables) {
    timeline.push(step(payable.date, 'payable', '应付单 · ' + text(payable.number), {
      number: payable.number,
      status: payable.status,
      description: '金额 ' + money(payable.amount) + ' · 余额 ' + money(payable.balance),
      entity_type: 'payable',
      entity_id: payable.id,
    }))
    related.push(docRef('payable', payable.id, payable.number, text(row.supplier_name, '应付单'),
      '应付单 · ' + dayText(payable.date), payable.status, { 余额: money(payable.balance) }))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '入库暂估凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  for (const line of lines) related.push(materialDocRef(db, line.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 销售发票 ============================ */

function salesInvoiceTrace(db, id) {
  const row = get(db, 'SELECT i.*, c.code AS customer_code, c.name AS customer_name, '
    + 'so.number AS order_number, r.number AS receivable_number FROM sales_invoices i '
    + 'LEFT JOIN customers c ON c.id = i.customer_id '
    + 'LEFT JOIN sales_orders so ON so.id = i.order_id '
    + 'LEFT JOIN receivables r ON r.id = i.receivable_id WHERE i.id = ?', [id])
  if (!row) throw new Error('销售发票不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit '
    + 'FROM sales_invoice_lines l LEFT JOIN materials m ON m.id = l.material_id '
    + 'WHERE l.invoice_id = ? ORDER BY l.id', [row.id])
  const qty = round2(lines.reduce((sum, line) => round2(sum + Number(line.qty || 0)), 0))
  const order = row.order_id
    ? get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
      + 'LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [row.order_id])
    : null
  const outbounds = row.order_id
    ? all(db, 'SELECT * FROM sales_outbounds WHERE order_id = ? ORDER BY date, id', [row.order_id])
    : []
  const receivable = row.receivable_id
    ? get(db, 'SELECT * FROM receivables WHERE id = ?', [row.receivable_id])
    : get(db, "SELECT * FROM receivables WHERE source_type = 'sales_invoice' AND source_id = ? ORDER BY id LIMIT 1", [row.id])
  const receipts = receivable
    ? all(db, 'SELECT r.*, a.amount AS allocated_amount FROM receipt_allocations a '
      + 'JOIN receipts r ON r.id = a.receipt_id WHERE a.receivable_id = ? ORDER BY r.date, r.id', [receivable.id])
    : []
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source_id = ? AND source IN ('sales_invoice', 'sales') ORDER BY date, id", [String(row.id)])

  const entity = docRef('sales_invoice', row.id, row.number, text(row.customer_name, '销售发票'),
    '销售发票 · ' + dayText(row.date) + ' · 价税合计 ' + money(row.total), row.status, {
      客户编码: text(row.customer_code, '—'),
      客户名称: text(row.customer_name, '—'),
      关联订单: text(row.order_number, '—'),
      应收单号: text(row.receivable_number, '—'),
      会计期间: text(row.period, '—'),
      不含税金额: money(row.amount),
      税额: money(row.tax_amount),
      价税合计: money(row.total),
      过账时间: text(row.posted_at, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    明细行数: lines.length + ' 行',
    开票数量: numText(qty),
    不含税金额: money(row.amount),
    税额: money(row.tax_amount),
    价税合计: money(row.total),
    应收余额: receivable ? money(receivable.balance) : '—',
    已收款: receivable ? money(receivable.received_amount) : '—',
    关联订单: text(row.order_number, '—'),
    关联出库: outbounds.length + ' 张',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'sales_invoice', '销售发票 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.customer_name, '客户') + ' · 价税合计 ' + money(row.total),
    entity_type: 'sales_invoice',
    entity_id: row.id,
  }))
  if (order) {
    timeline.push(step(order.date, 'sales_order', '销售订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.customer_name, '客户') + ' · 价税合计 ' + money(order.total),
      entity_type: 'sales_order',
      entity_id: order.id,
    }))
    related.push(salesOrderDocRef(db, order.id))
  }
  for (const outbound of outbounds) {
    timeline.push(step(outbound.date, 'sales_outbound', '销售出库 · ' + text(outbound.number), {
      number: outbound.number,
      status: outbound.status,
      description: '金额 ' + money(outbound.amount)
        + (Number(outbound.cost_amount) > 0 ? ' · 成本 ' + money(outbound.cost_amount) : ''),
      entity_type: 'sales_outbound',
      entity_id: outbound.id,
    }))
    related.push(docRef('sales_outbound', outbound.id, outbound.number, text(row.customer_name, '销售出库'),
      '销售出库 · ' + dayText(outbound.date), outbound.status, { 金额: money(outbound.amount) }))
  }
  if (receivable) {
    timeline.push(step(receivable.date, 'receivable', '应收单 · ' + text(receivable.number), {
      number: receivable.number,
      status: receivable.status,
      description: '金额 ' + money(receivable.amount) + ' · 余额 ' + money(receivable.balance),
      entity_type: 'receivable',
      entity_id: receivable.id,
    }))
    related.push(docRef('receivable', receivable.id, receivable.number, text(row.customer_name, '应收单'),
      '应收单 · ' + dayText(receivable.date), receivable.status, {
        金额: money(receivable.amount),
        余额: money(receivable.balance),
      }))
  }
  for (const receipt of receipts) {
    timeline.push(step(receipt.date, 'receipt', '收款单 · ' + text(receipt.number), {
      number: receipt.number,
      status: receipt.status,
      description: '收款 ' + money(receipt.amount)
        + (Number(receipt.allocated_amount) > 0 ? ' · 本次核销 ' + money(receipt.allocated_amount) : ''),
      entity_type: 'receipt',
      entity_id: receipt.id,
    }))
    related.push(docRef('receipt', receipt.id, receipt.number, text(row.customer_name, '收款单'),
      '收款单 · ' + dayText(receipt.date), receipt.status, { 金额: money(receipt.amount) }))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '销售凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  for (const line of lines) related.push(materialDocRef(db, line.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 采购发票 ============================ */

function purchaseInvoiceTrace(db, id) {
  const row = get(db, 'SELECT i.*, s.code AS supplier_code, s.name AS supplier_name, '
    + 'po.number AS order_number, p.number AS payable_number FROM purchase_invoices i '
    + 'LEFT JOIN suppliers s ON s.id = i.supplier_id '
    + 'LEFT JOIN purchase_orders po ON po.id = i.order_id '
    + 'LEFT JOIN payables p ON p.id = i.payable_id WHERE i.id = ?', [id])
  if (!row) throw new Error('采购发票不存在。')
  const lines = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit '
    + 'FROM purchase_invoice_lines l LEFT JOIN materials m ON m.id = l.material_id '
    + 'WHERE l.invoice_id = ? ORDER BY l.id', [row.id])
  const qty = round2(lines.reduce((sum, line) => round2(sum + Number(line.qty || 0)), 0))
  const order = row.order_id
    ? get(db, 'SELECT o.*, s.name AS supplier_name FROM purchase_orders o '
      + 'LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = ?', [row.order_id])
    : null
  const inbounds = row.order_id
    ? all(db, 'SELECT * FROM purchase_inbounds WHERE order_id = ? ORDER BY date, id', [row.order_id])
    : []
  const payable = row.payable_id
    ? get(db, 'SELECT * FROM payables WHERE id = ?', [row.payable_id])
    : get(db, "SELECT * FROM payables WHERE source_type = 'purchase_invoice' AND source_id = ? ORDER BY id LIMIT 1", [row.id])
  const payments = payable
    ? all(db, 'SELECT p.*, a.amount AS allocated_amount FROM payment_allocations a '
      + 'JOIN payments p ON p.id = a.payment_id WHERE a.payable_id = ? ORDER BY p.date, p.id', [payable.id])
    : []
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source_id = ? AND source IN ('purchase_invoice', 'purchase') ORDER BY date, id", [String(row.id)])

  const entity = docRef('purchase_invoice', row.id, row.number, text(row.supplier_name, '采购发票'),
    '采购发票 · ' + dayText(row.date) + ' · 价税合计 ' + money(row.total), row.status, {
      供应商编码: text(row.supplier_code, '—'),
      供应商名称: text(row.supplier_name, '—'),
      关联订单: text(row.order_number, '—'),
      应付单号: text(row.payable_number, '—'),
      会计期间: text(row.period, '—'),
      不含税金额: money(row.amount),
      税额: money(row.tax_amount),
      价税合计: money(row.total),
      过账时间: text(row.posted_at, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    明细行数: lines.length + ' 行',
    开票数量: numText(qty),
    不含税金额: money(row.amount),
    税额: money(row.tax_amount),
    价税合计: money(row.total),
    应付余额: payable ? money(payable.balance) : '—',
    已付款: payable ? money(payable.paid_amount) : '—',
    关联订单: text(row.order_number, '—'),
    关联入库: inbounds.length + ' 张',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'purchase_invoice', '采购发票 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.supplier_name, '供应商') + ' · 价税合计 ' + money(row.total),
    entity_type: 'purchase_invoice',
    entity_id: row.id,
  }))
  if (order) {
    timeline.push(step(order.date, 'purchase_order', '采购订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.supplier_name, '供应商') + ' · 价税合计 ' + money(order.total),
      entity_type: 'purchase_order',
      entity_id: order.id,
    }))
    related.push(docRef('purchase_order', order.id, order.number, text(order.supplier_name, '采购订单'),
      '采购订单 · ' + dayText(order.date), order.status, { 价税合计: money(order.total) }))
  }
  for (const inbound of inbounds) {
    timeline.push(step(inbound.date, 'purchase_inbound', '采购入库 · ' + text(inbound.number), {
      number: inbound.number,
      status: inbound.status,
      description: '金额 ' + money(inbound.amount),
      entity_type: 'purchase_inbound',
      entity_id: inbound.id,
    }))
    related.push(docRef('purchase_inbound', inbound.id, inbound.number, text(row.supplier_name, '采购入库'),
      '采购入库 · ' + dayText(inbound.date), inbound.status, { 金额: money(inbound.amount) }))
  }
  if (payable) {
    timeline.push(step(payable.date, 'payable', '应付单 · ' + text(payable.number), {
      number: payable.number,
      status: payable.status,
      description: '金额 ' + money(payable.amount) + ' · 余额 ' + money(payable.balance),
      entity_type: 'payable',
      entity_id: payable.id,
    }))
    related.push(docRef('payable', payable.id, payable.number, text(row.supplier_name, '应付单'),
      '应付单 · ' + dayText(payable.date), payable.status, {
        金额: money(payable.amount),
        余额: money(payable.balance),
      }))
  }
  for (const payment of payments) {
    timeline.push(step(payment.date, 'payment', '付款单 · ' + text(payment.number), {
      number: payment.number,
      status: payment.status,
      description: '付款 ' + money(payment.amount)
        + (Number(payment.allocated_amount) > 0 ? ' · 本次核销 ' + money(payment.allocated_amount) : ''),
      entity_type: 'payment',
      entity_id: payment.id,
    }))
    related.push(docRef('payment', payment.id, payment.number, text(row.supplier_name, '付款单'),
      '付款单 · ' + dayText(payment.date), payment.status, { 金额: money(payment.amount) }))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '采购凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  for (const line of lines) related.push(materialDocRef(db, line.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 收款单与付款单 ============================ */

function receiptTrace(db, id) {
  const row = get(db, 'SELECT r.*, c.code AS customer_code, c.name AS customer_name, b.name AS bank_account_name '
    + 'FROM receipts r LEFT JOIN customers c ON c.id = r.customer_id '
    + 'LEFT JOIN bank_accounts b ON b.id = r.bank_account_id WHERE r.id = ?', [id])
  if (!row) throw new Error('收款单不存在。')
  const allocations = all(db, 'SELECT a.*, rc.number AS receivable_number, rc.date AS receivable_date, '
    + 'rc.status AS receivable_status, rc.source_type AS receivable_source_type, rc.source_id AS receivable_source_id '
    + 'FROM receipt_allocations a JOIN receivables rc ON rc.id = a.receivable_id '
    + 'WHERE a.receipt_id = ? ORDER BY a.id', [row.id])
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source = 'cash' AND source_id = ? ORDER BY date, id",
    ['receipt:' + String(row.id)])

  const entity = docRef('receipt', row.id, row.number, text(row.customer_name, '收款单'),
    '收款单 · ' + dayText(row.date) + ' · 金额 ' + money(row.amount), row.status, {
      客户编码: text(row.customer_code, '—'),
      客户名称: text(row.customer_name, '—'),
      结算方式: text(row.settlement_method, '—'),
      收款账户: text(row.bank_account_name, '—'),
      会计期间: text(row.period, '—'),
      收款金额: money(row.amount),
      核销金额: money(row.allocated_amount),
      制单: text(row.maker, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    收款金额: money(row.amount),
    核销金额: money(row.allocated_amount),
    未核销金额: money(round2(Number(row.amount) - Number(row.allocated_amount))),
    结算方式: text(row.settlement_method, '—'),
    核销单数: allocations.length + ' 张',
    凭证: vouchers.length ? vouchers.map((voucher) => text(voucher.number)).join('、') : '—',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'receipt', '收款单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.customer_name, '客户') + ' · 收款金额 ' + money(row.amount),
    entity_type: 'receipt',
    entity_id: row.id,
  }))
  for (const allocation of allocations) {
    timeline.push(step(row.date, 'receipt_allocation', '核销应收 · ' + text(allocation.receivable_number), {
      number: allocation.receivable_number,
      status: allocation.receivable_status,
      description: '本次核销 ' + money(allocation.amount),
      entity_type: 'receivable',
      entity_id: allocation.receivable_id,
    }))
    timeline.push(step(allocation.receivable_date, 'receivable', '应收单 · ' + text(allocation.receivable_number), {
      number: allocation.receivable_number,
      status: allocation.receivable_status,
      description: '来源 ' + typeLabelOf(text(allocation.receivable_source_type)),
      entity_type: 'receivable',
      entity_id: allocation.receivable_id,
    }))
    related.push(docRef('receivable', allocation.receivable_id, allocation.receivable_number,
      text(row.customer_name, '应收单'), '应收单 · ' + dayText(allocation.receivable_date),
      allocation.receivable_status, { 本次核销: money(allocation.amount) }))
    if (text(allocation.receivable_source_type) === 'sales_invoice') {
      const invoice = get(db, 'SELECT * FROM sales_invoices WHERE id = ?', [int(allocation.receivable_source_id)])
      if (invoice) {
        timeline.push(step(invoice.date, 'sales_invoice', '销售发票 · ' + text(invoice.number), {
          number: invoice.number,
          status: invoice.status,
          description: '价税合计 ' + money(invoice.total),
          entity_type: 'sales_invoice',
          entity_id: invoice.id,
        }))
        related.push(docRef('sales_invoice', invoice.id, invoice.number, text(row.customer_name, '销售发票'),
          '销售发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
        const order = invoice.order_id ? salesOrderDocRef(db, invoice.order_id) : null
        if (order) {
          timeline.push(step('', 'sales_order', '销售订单 · ' + order.number, {
            number: order.number,
            status: order.status,
            description: order.title + ' · ' + order.subtitle,
            entity_type: 'sales_order',
            entity_id: order.id,
          }))
          related.push(order)
        }
      }
    }
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '收款凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  return traceResult(entity, summary, timeline, related)
}

function paymentTrace(db, id) {
  const row = get(db, 'SELECT p.*, s.code AS supplier_code, s.name AS supplier_name, b.name AS bank_account_name '
    + 'FROM payments p LEFT JOIN suppliers s ON s.id = p.supplier_id '
    + 'LEFT JOIN bank_accounts b ON b.id = p.bank_account_id WHERE p.id = ?', [id])
  if (!row) throw new Error('付款单不存在。')
  const allocations = all(db, 'SELECT a.*, pa.number AS payable_number, pa.date AS payable_date, '
    + 'pa.status AS payable_status, pa.source_type AS payable_source_type, pa.source_id AS payable_source_id '
    + 'FROM payment_allocations a JOIN payables pa ON pa.id = a.payable_id '
    + 'WHERE a.payment_id = ? ORDER BY a.id', [row.id])
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source = 'cash' AND source_id = ? ORDER BY date, id",
    ['payment:' + String(row.id)])

  const entity = docRef('payment', row.id, row.number, text(row.supplier_name, '付款单'),
    '付款单 · ' + dayText(row.date) + ' · 金额 ' + money(row.amount), row.status, {
      供应商编码: text(row.supplier_code, '—'),
      供应商名称: text(row.supplier_name, '—'),
      结算方式: text(row.settlement_method, '—'),
      付款账户: text(row.bank_account_name, '—'),
      会计期间: text(row.period, '—'),
      付款金额: money(row.amount),
      核销金额: money(row.allocated_amount),
      制单: text(row.maker, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    付款金额: money(row.amount),
    核销金额: money(row.allocated_amount),
    未核销金额: money(round2(Number(row.amount) - Number(row.allocated_amount))),
    结算方式: text(row.settlement_method, '—'),
    核销单数: allocations.length + ' 张',
    凭证: vouchers.length ? vouchers.map((voucher) => text(voucher.number)).join('、') : '—',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'payment', '付款单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.supplier_name, '供应商') + ' · 付款金额 ' + money(row.amount),
    entity_type: 'payment',
    entity_id: row.id,
  }))
  for (const allocation of allocations) {
    timeline.push(step(row.date, 'payment_allocation', '核销应付 · ' + text(allocation.payable_number), {
      number: allocation.payable_number,
      status: allocation.payable_status,
      description: '本次核销 ' + money(allocation.amount),
      entity_type: 'payable',
      entity_id: allocation.payable_id,
    }))
    timeline.push(step(allocation.payable_date, 'payable', '应付单 · ' + text(allocation.payable_number), {
      number: allocation.payable_number,
      status: allocation.payable_status,
      description: '来源 ' + typeLabelOf(text(allocation.payable_source_type)),
      entity_type: 'payable',
      entity_id: allocation.payable_id,
    }))
    related.push(docRef('payable', allocation.payable_id, allocation.payable_number,
      text(row.supplier_name, '应付单'), '应付单 · ' + dayText(allocation.payable_date),
      allocation.payable_status, { 本次核销: money(allocation.amount) }))
    if (text(allocation.payable_source_type) === 'purchase_invoice') {
      const invoice = get(db, 'SELECT * FROM purchase_invoices WHERE id = ?', [int(allocation.payable_source_id)])
      if (invoice) {
        timeline.push(step(invoice.date, 'purchase_invoice', '采购发票 · ' + text(invoice.number), {
          number: invoice.number,
          status: invoice.status,
          description: '价税合计 ' + money(invoice.total),
          entity_type: 'purchase_invoice',
          entity_id: invoice.id,
        }))
        related.push(docRef('purchase_invoice', invoice.id, invoice.number, text(row.supplier_name, '采购发票'),
          '采购发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
        if (invoice.order_id) {
          const order = get(db, 'SELECT o.*, s.name AS supplier_name FROM purchase_orders o '
            + 'LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = ?', [invoice.order_id])
          if (order) {
            timeline.push(step(order.date, 'purchase_order', '采购订单 · ' + text(order.number), {
              number: order.number,
              status: order.status,
              description: text(order.supplier_name, '供应商') + ' · 价税合计 ' + money(order.total),
              entity_type: 'purchase_order',
              entity_id: order.id,
            }))
            related.push(docRef('purchase_order', order.id, order.number, text(order.supplier_name, '采购订单'),
              '采购订单 · ' + dayText(order.date), order.status, { 价税合计: money(order.total) }))
          }
        }
      }
    }
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '付款凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 应收与应付 ============================ */

function receivableTrace(db, id) {
  const row = get(db, 'SELECT r.*, c.code AS customer_code, c.name AS customer_name FROM receivables r '
    + 'LEFT JOIN customers c ON c.id = r.customer_id WHERE r.id = ?', [id])
  if (!row) throw new Error('应收单不存在。')
  const receipts = all(db, 'SELECT r.*, a.amount AS allocated_amount FROM receipt_allocations a '
    + 'JOIN receipts r ON r.id = a.receipt_id WHERE a.receivable_id = ? ORDER BY r.date, r.id', [row.id])
  const invoice = text(row.source_type) === 'sales_invoice' && int(row.source_id)
    ? get(db, 'SELECT * FROM sales_invoices WHERE id = ?', [int(row.source_id)]) : null
  const order = invoice && invoice.order_id
    ? get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
      + 'LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [invoice.order_id]) : null
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source = 'sales' AND source_id = ? ORDER BY id",
    ['receivable:' + String(row.id)])

  const entity = docRef('receivable', row.id, row.number, text(row.customer_name, '应收单'),
    '应收单 · ' + dayText(row.date) + ' · 金额 ' + money(row.amount), row.status, {
      客户编码: text(row.customer_code, '—'),
      客户名称: text(row.customer_name, '—'),
      单据日期: text(row.date, '—'),
      到期日期: text(row.due_date, '—'),
      会计期间: text(row.period, '—'),
      应收金额: money(row.amount),
      已收款: money(row.received_amount),
      未收款: money(row.balance),
      业务员: text(row.salesman, '—'),
      来源单据: text(row.source_type, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    应收金额: money(row.amount),
    已收款: money(row.received_amount),
    未收款: money(row.balance),
    到期日期: text(row.due_date, '—'),
    收款单: receipts.length + ' 张',
    客户: text(row.customer_name, '—'),
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'receivable', '应收单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.customer_name, '客户') + ' · 应收 ' + money(row.amount) + ' · 余额 ' + money(row.balance),
    entity_type: 'receivable',
    entity_id: row.id,
  }))
  if (invoice) {
    timeline.push(step(invoice.date, 'sales_invoice', '销售发票 · ' + text(invoice.number), {
      number: invoice.number,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      entity_type: 'sales_invoice',
      entity_id: invoice.id,
    }))
    related.push(docRef('sales_invoice', invoice.id, invoice.number, text(row.customer_name, '销售发票'),
      '销售发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
  }
  if (order) {
    timeline.push(step(order.date, 'sales_order', '销售订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.customer_name, '客户') + ' · 价税合计 ' + money(order.total),
      entity_type: 'sales_order',
      entity_id: order.id,
    }))
    related.push(salesOrderDocRef(db, order.id))
  }
  for (const receipt of receipts) {
    timeline.push(step(receipt.date, 'receipt', '收款单 · ' + text(receipt.number), {
      number: receipt.number,
      status: receipt.status,
      description: '本次核销 ' + money(receipt.allocated_amount),
      entity_type: 'receipt',
      entity_id: receipt.id,
    }))
    related.push(docRef('receipt', receipt.id, receipt.number, text(row.customer_name, '收款单'),
      '收款单 · ' + dayText(receipt.date), receipt.status, { 本次核销: money(receipt.allocated_amount) }))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '应收凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  return traceResult(entity, summary, timeline, related)
}

function payableTrace(db, id) {
  const row = get(db, 'SELECT p.*, s.code AS supplier_code, s.name AS supplier_name FROM payables p '
    + 'LEFT JOIN suppliers s ON s.id = p.supplier_id WHERE p.id = ?', [id])
  if (!row) throw new Error('应付单不存在。')
  const payments = all(db, 'SELECT p.*, a.amount AS allocated_amount FROM payment_allocations a '
    + 'JOIN payments p ON p.id = a.payment_id WHERE a.payable_id = ? ORDER BY p.date, p.id', [row.id])
  const invoice = text(row.source_type) === 'purchase_invoice' && int(row.source_id)
    ? get(db, 'SELECT * FROM purchase_invoices WHERE id = ?', [int(row.source_id)]) : null
  const order = invoice && invoice.order_id
    ? get(db, 'SELECT o.*, s.name AS supplier_name FROM purchase_orders o '
      + 'LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = ?', [invoice.order_id]) : null
  const vouchers = all(db, "SELECT * FROM vouchers WHERE source = 'purchase' AND source_id = ? ORDER BY id",
    ['payable:' + String(row.id)])

  const entity = docRef('payable', row.id, row.number, text(row.supplier_name, '应付单'),
    '应付单 · ' + dayText(row.date) + ' · 金额 ' + money(row.amount), row.status, {
      供应商编码: text(row.supplier_code, '—'),
      供应商名称: text(row.supplier_name, '—'),
      单据日期: text(row.date, '—'),
      到期日期: text(row.due_date, '—'),
      会计期间: text(row.period, '—'),
      应付金额: money(row.amount),
      已付款: money(row.paid_amount),
      未付款: money(row.balance),
      采购员: text(row.buyer, '—'),
      来源单据: text(row.source_type, '—'),
      备注: text(row.remark, '—'),
    })

  const summary = {
    应付金额: money(row.amount),
    已付款: money(row.paid_amount),
    未付款: money(row.balance),
    到期日期: text(row.due_date, '—'),
    付款单: payments.length + ' 张',
    供应商: text(row.supplier_name, '—'),
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'payable', '应付单 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.supplier_name, '供应商') + ' · 应付 ' + money(row.amount) + ' · 余额 ' + money(row.balance),
    entity_type: 'payable',
    entity_id: row.id,
  }))
  if (invoice) {
    timeline.push(step(invoice.date, 'purchase_invoice', '采购发票 · ' + text(invoice.number), {
      number: invoice.number,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      entity_type: 'purchase_invoice',
      entity_id: invoice.id,
    }))
    related.push(docRef('purchase_invoice', invoice.id, invoice.number, text(row.supplier_name, '采购发票'),
      '采购发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }))
  }
  if (order) {
    timeline.push(step(order.date, 'purchase_order', '采购订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.supplier_name, '供应商') + ' · 价税合计 ' + money(order.total),
      entity_type: 'purchase_order',
      entity_id: order.id,
    }))
    related.push(docRef('purchase_order', order.id, order.number, text(order.supplier_name, '采购订单'),
      '采购订单 · ' + dayText(order.date), order.status, { 价税合计: money(order.total) }))
  }
  for (const payment of payments) {
    timeline.push(step(payment.date, 'payment', '付款单 · ' + text(payment.number), {
      number: payment.number,
      status: payment.status,
      description: '本次核销 ' + money(payment.allocated_amount),
      entity_type: 'payment',
      entity_id: payment.id,
    }))
    related.push(docRef('payment', payment.id, payment.number, text(row.supplier_name, '付款单'),
      '付款单 · ' + dayText(payment.date), payment.status, { 本次核销: money(payment.allocated_amount) }))
  }
  for (const voucher of vouchers) {
    timeline.push(step(voucher.date, 'voucher', '应付凭证 · ' + voucherTypeName(voucher.type_code), {
      number: voucher.number,
      status: voucher.status,
      description: text(voucher.summary),
      entity_type: 'voucher',
      entity_id: voucher.id,
    }))
    related.push(docRef('voucher', voucher.id, voucher.number, text(voucher.summary),
      voucherTypeName(voucher.type_code) + ' · ' + dayText(voucher.date), voucher.status, {}))
  }
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 物料清单 ============================ */

function bomTrace(db, id) {
  const row = get(db, 'SELECT b.*, m.code AS material_code, m.name AS material_name, '
    + 'm.spec AS material_spec, m.unit AS material_unit FROM boms b '
    + 'LEFT JOIN materials m ON m.id = b.material_id WHERE b.id = ?', [id])
  if (!row) throw new Error('物料清单不存在。')
  const lines = all(db, 'SELECT l.*, m.code, m.name AS material_name, m.spec, m.unit FROM bom_lines l '
    + 'LEFT JOIN materials m ON m.id = l.material_id WHERE l.bom_id = ? ORDER BY l.id', [row.id])
  const workOrders = all(db, 'SELECT * FROM work_orders WHERE bom_id = ? ORDER BY date, id', [row.id])
  const unitCost = Number(row.qty) > 0 ? round2(Number(row.cost) / Number(row.qty)) : 0

  const entity = docRef('bom', row.id, row.code, text(row.name, '物料清单'),
    '物料清单 · 产出 ' + text(row.material_name, '—') + ' · 版本 ' + text(row.version, 'A'), row.status, {
      BOM编码: text(row.code),
      BOM名称: text(row.name, '—'),
      产出物料: text(row.material_code, '') + ' ' + text(row.material_name, ''),
      版本: text(row.version, 'A'),
      产出数量: qtyText(row.qty, row.material_unit),
      标准成本: money(row.cost),
      单位成本: money(unitCost),
      备注: text(row.remark, '—'),
    })

  const summary = {
    用料行数: lines.length + ' 行',
    产出物料: text(row.material_name, '—'),
    标准成本: money(row.cost),
    单位成本: money(unitCost),
    生产工单: workOrders.length + ' 张',
  }

  const timeline = []
  const related = []
  timeline.push(step(row.created_at, 'bom', '物料清单 · ' + text(row.code), {
    number: row.code,
    status: row.status,
    description: text(row.name, '') + ' · 产出 ' + text(row.material_name, ''),
    entity_type: 'bom',
    entity_id: row.id,
  }))
  for (const line of lines) {
    timeline.push(step('', 'bom_material', 'BOM 用料 · ' + text(line.code) + ' ' + text(line.material_name), {
      description: '单耗 ' + qtyText(line.qty, line.unit) + ' · 损耗率 ' + round2(Number(line.scrap_rate) * 100) + '%'
        + ' · 单价 ' + money(line.unit_cost),
      entity_type: 'material',
      entity_id: line.material_id,
    }))
    related.push(materialDocRef(db, line.material_id))
  }
  for (const workOrder of workOrders) {
    timeline.push(step(workOrder.date, 'work_order', '生产工单 · ' + text(workOrder.number), {
      number: workOrder.number,
      status: workOrder.status,
      description: '计划 ' + qtyText(workOrder.qty, row.material_unit)
        + (text(workOrder.workshop) ? ' · ' + text(workOrder.workshop) : ''),
      entity_type: 'work_order',
      entity_id: workOrder.id,
    }))
    related.push(workOrderDocRef(db, workOrder.id))
  }
  related.unshift(materialDocRef(db, row.material_id))
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 质量检验与质量事件 ============================ */

function sourceDocumentRefOf(db, sourceType, sourceId) {
  const type = text(sourceType)
  const id = int(sourceId)
  if (!id) return null
  if (type === 'purchase_inbound') {
    const row = get(db, 'SELECT * FROM purchase_inbounds WHERE id = ?', [id])
    return row ? {
      type: 'purchase_inbound', type_label: '采购入库', id: row.id, number: row.number, at: row.date,
      status: row.status, description: '金额 ' + money(row.amount),
      ref: docRef('purchase_inbound', row.id, row.number, '采购入库', '采购入库 · ' + dayText(row.date),
        row.status, { 金额: money(row.amount) }),
    } : null
  }
  if (type === 'work_order') {
    const row = get(db, 'SELECT * FROM work_orders WHERE id = ?', [id])
    return row ? {
      type: 'work_order', type_label: '生产工单', id: row.id, number: row.number, at: row.date,
      status: row.status, description: '生产工单',
      ref: workOrderDocRef(db, row.id),
    } : null
  }
  if (type === 'sales_outbound') {
    const row = get(db, 'SELECT * FROM sales_outbounds WHERE id = ?', [id])
    return row ? {
      type: 'sales_outbound', type_label: '销售出库', id: row.id, number: row.number, at: row.date,
      status: row.status, description: '金额 ' + money(row.amount),
      ref: docRef('sales_outbound', row.id, row.number, '销售出库', '销售出库 · ' + dayText(row.date),
        row.status, { 金额: money(row.amount) }),
    } : null
  }
  return null
}

function inspectionTrace(db, id) {
  const row = get(db, 'SELECT i.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit '
    + 'FROM quality_inspections i LEFT JOIN materials m ON m.id = i.material_id WHERE i.id = ?', [id])
  if (!row) throw new Error('质量检验单不存在。')
  const source = sourceDocumentRefOf(db, row.source_type, row.source_id)
  const unit = text(row.unit)
  const entity = docRef('inspection', row.id, row.number,
    text(INSPECTION_TYPE_LABELS[row.type], '质量检验'),
    text(INSPECTION_TYPE_LABELS[row.type], '质量检验') + ' · ' + dayText(row.date)
      + (text(row.material_name) ? ' · ' + text(row.material_name) : ''), row.status, {
      检验单号: text(row.number),
      检验类型: text(INSPECTION_TYPE_LABELS[row.type], text(row.type)),
      检验日期: text(row.date, '—'),
      物料: text(row.material_code, '') + ' ' + text(row.material_name, ''),
      检验数量: qtyText(row.qty, unit),
      合格数量: qtyText(row.qualified_qty, unit),
      不合格数量: qtyText(row.unqualified_qty, unit),
      检验结论: text(INSPECTION_RESULT_LABELS[row.result], text(row.result)),
      检验员: text(row.inspector, '—'),
      备注: text(row.remark, '—'),
    })
  const summary = {
    检验数量: qtyText(row.qty, unit),
    合格数量: qtyText(row.qualified_qty, unit),
    不合格数量: qtyText(row.unqualified_qty, unit),
    检验结论: text(INSPECTION_RESULT_LABELS[row.result], text(row.result)),
    检验员: text(row.inspector, '—'),
  }
  const timeline = []
  const related = []
  timeline.push(step(row.date, 'inspection', '质量检验 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: '检验 ' + qtyText(row.qty, unit) + ' · 结论 '
      + text(INSPECTION_RESULT_LABELS[row.result], text(row.result)),
    entity_type: 'inspection',
    entity_id: row.id,
  }))
  if (source) {
    timeline.push(step(source.at, source.type, source.type_label + ' · ' + source.number, {
      number: source.number,
      status: source.status,
      description: source.description,
      entity_type: source.type,
      entity_id: source.id,
    }))
    related.push(source.ref)
  }
  const material = materialDocRef(db, row.material_id)
  if (material) related.push(material)
  return traceResult(entity, summary, timeline, related)
}

function qualityEventTrace(db, id) {
  const row = get(db, 'SELECT q.*, w.number AS work_order_number, w.material_id AS work_order_material_id, '
    + 'o.name AS operation_name, r.number AS report_number FROM mes_quality_events q '
    + 'LEFT JOIN work_orders w ON w.id = q.work_order_id '
    + 'LEFT JOIN work_order_operations o ON o.id = q.operation_id '
    + 'LEFT JOIN mes_reports r ON r.id = q.report_id WHERE q.id = ?', [id])
  if (!row) throw new Error('质量事件不存在。')
  const disposition = text(DISPOSITION_LABELS[row.disposition], text(row.disposition))
  const entity = docRef('quality_event', row.id, text(row.report_number, ''), text(row.defect_type, '质量事件'),
    '质量事件 · 数量 ' + numText(row.qty) + ' · 处置 ' + disposition, row.status, {
      不良类型: text(row.defect_type, '—'),
      不良数量: numText(row.qty),
      不良原因: text(row.reason, '—'),
      处置方式: disposition,
      处理人: text(row.handler, '—'),
      处理时间: text(row.handled_at, '—'),
      工单号: text(row.work_order_number, '—'),
      工序: text(row.operation_name, '—'),
      报工单: text(row.report_number, '—'),
    })
  const summary = {
    不良数量: numText(row.qty),
    不良类型: text(row.defect_type, '—'),
    处置方式: disposition,
    处理人: text(row.handler, '—'),
    工单号: text(row.work_order_number, '—'),
  }
  const timeline = []
  const related = []
  timeline.push(step(text(row.created_at) || text(row.handled_at), 'quality_event', '质量事件 · ' + text(row.defect_type, '不良'), {
    status: row.status,
    description: '数量 ' + numText(row.qty) + (text(row.reason) ? ' · ' + text(row.reason) : '') + ' · 处置 ' + disposition,
    entity_type: 'quality_event',
    entity_id: row.id,
  }))
  if (row.report_id) {
    const report = get(db, 'SELECT * FROM mes_reports WHERE id = ?', [int(row.report_id)])
    if (report) {
      timeline.push(step(report.date, 'mes_report', 'MES 报工 · ' + text(report.number), {
        number: report.number,
        status: report.status,
        description: '良品 ' + numText(report.good_qty) + ' · 不良 ' + numText(report.defect_qty),
        entity_type: 'mes_report',
        entity_id: report.id,
      }))
      related.push(docRef('mes_report', report.id, report.number, 'MES 报工', 'MES 报工 · ' + dayText(report.date),
        report.status, { 不良数量: numText(report.defect_qty) }))
    }
  }
  if (row.work_order_id) {
    const workOrder = workOrderDocRef(db, row.work_order_id)
    if (workOrder) {
      timeline.push(step('', 'work_order', '生产工单 · ' + workOrder.number, {
        number: workOrder.number,
        status: workOrder.status,
        description: workOrder.subtitle,
        entity_type: 'work_order',
        entity_id: workOrder.id,
      }))
      related.push(workOrder)
    }
  }
  const material = materialDocRef(db, row.material_id)
  if (material) related.push(material)
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 发货与报工 ============================ */

function shipmentTrace(db, id) {
  const row = get(db, 'SELECT s.*, o.number AS order_number, c.code AS customer_code, c.name AS customer_name '
    + 'FROM mes_shipments s LEFT JOIN sales_orders o ON o.id = s.sales_order_id '
    + 'LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ?', [id])
  if (!row) throw new Error('发货单不存在。')
  const order = row.sales_order_id
    ? get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
      + 'LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [row.sales_order_id]) : null
  const entity = docRef('shipment', row.id, row.number, text(row.customer_name, 'MES 发货'),
    'MES 发货 · ' + dayText(row.date) + ' · 数量 ' + numText(row.qty), row.status, {
      发货单号: text(row.number),
      销售订单: text(row.order_number, '—'),
      客户: text(row.customer_name, '—'),
      发货日期: text(row.date, '—'),
      发货数量: numText(row.qty),
      发货金额: money(row.amount),
      承运商: text(row.carrier, '—'),
      运单号: text(row.tracking_no, '—'),
      备注: text(row.remark, '—'),
    })
  const summary = {
    发货数量: numText(row.qty),
    发货金额: money(row.amount),
    承运商: text(row.carrier, '—'),
    运单号: text(row.tracking_no, '—'),
    销售订单: text(row.order_number, '—'),
  }
  const timeline = []
  const related = []
  timeline.push(step(row.date, 'shipment', 'MES 发货 · ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: '数量 ' + numText(row.qty) + ' · 金额 ' + money(row.amount)
      + (text(row.carrier) ? ' · ' + text(row.carrier) : ''),
    entity_type: 'shipment',
    entity_id: row.id,
  }))
  if (order) {
    timeline.push(step(order.date, 'sales_order', '销售订单 · ' + text(order.number), {
      number: order.number,
      status: order.status,
      description: text(order.customer_name, '客户') + ' · 价税合计 ' + money(order.total),
      entity_type: 'sales_order',
      entity_id: order.id,
    }))
    related.push(salesOrderDocRef(db, order.id))
  }
  return traceResult(entity, summary, timeline, related)
}

function mesReportTrace(db, id) {
  const row = get(db, 'SELECT r.*, w.number AS work_order_number, w.material_id AS work_order_material_id, '
    + 'm.code AS material_code, m.name AS material_name, m.unit AS material_unit, '
    + 'o.name AS operation_name, o.seq AS operation_seq, e.name AS operator_name, wc.name AS work_center_name '
    + 'FROM mes_reports r LEFT JOIN work_orders w ON w.id = r.work_order_id '
    + 'LEFT JOIN materials m ON m.id = w.material_id '
    + 'LEFT JOIN work_order_operations o ON o.id = r.operation_id '
    + 'LEFT JOIN employees e ON e.id = r.operator_id '
    + 'LEFT JOIN mes_work_centers wc ON wc.id = r.work_center_id WHERE r.id = ?', [id])
  if (!row) throw new Error('报工单不存在。')
  const entity = docRef('mes_report', row.id, row.number, text(row.material_name, 'MES 报工'),
    'MES 报工 · ' + text(row.operation_name, '工序') + ' · ' + dayText(row.date), row.status, {
      报工单号: text(row.number),
      工单号: text(row.work_order_number, '—'),
      成品: text(row.material_code, '') + ' ' + text(row.material_name, ''),
      工序: text(row.operation_name, '—'),
      操作工: text(row.operator_name, '—'),
      工作中心: text(row.work_center_name, '—'),
      良品数量: numText(row.good_qty),
      不良数量: numText(row.defect_qty),
      缺陷类型: text(row.defect_type, '—'),
      工时: numText(row.hours),
      计件工资: money(row.piece_wage),
      材料成本: money(row.material_cost),
      报工日期: text(row.date, '—'),
    })
  const summary = {
    良品数量: numText(row.good_qty),
    不良数量: numText(row.defect_qty),
    操作工时: numText(row.hours),
    计件工资: money(row.piece_wage),
    工单号: text(row.work_order_number, '—'),
    操作工: text(row.operator_name, '—'),
  }
  const timeline = []
  const related = []
  timeline.push(step(row.date, 'mes_report', 'MES 报工 · ' + text(row.operation_name, '工序'), {
    number: row.number,
    status: row.status,
    description: '良品 ' + numText(row.good_qty) + ' · 不良 ' + numText(row.defect_qty) + ' · 工时 ' + numText(row.hours),
    entity_type: 'mes_report',
    entity_id: row.id,
  }))
  if (row.work_order_id) {
    const workOrder = workOrderDocRef(db, row.work_order_id)
    if (workOrder) {
      timeline.push(step('', 'work_order', '生产工单 · ' + workOrder.number, {
        number: workOrder.number,
        status: workOrder.status,
        description: workOrder.subtitle,
        entity_type: 'work_order',
        entity_id: workOrder.id,
      }))
      related.push(workOrder)
    }
  }
  const material = materialDocRef(db, row.work_order_material_id)
  if (material) related.push(material)
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 记账凭证 ============================ */

/** 把凭证来源还原成可追溯单据；只覆盖业务服务实际使用的 source 约定。 */
function sourceDocumentOf(db, voucher) {
  const source = text(voucher.source)
  const sourceId = int(voucher.source_id)
  if (source === 'sales_invoice' || source === 'sales') {
    const invoice = sourceId ? get(db, 'SELECT * FROM sales_invoices WHERE id = ?', [sourceId]) : null
    if (!invoice) return null
    return {
      type: 'sales_invoice',
      type_label: '销售发票',
      id: invoice.id,
      number: invoice.number,
      at: invoice.date,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      ref: docRef('sales_invoice', invoice.id, invoice.number, '销售发票',
        '销售发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }),
    }
  }
  if (source === 'purchase_invoice' || source === 'purchase') {
    const invoice = sourceId ? get(db, 'SELECT * FROM purchase_invoices WHERE id = ?', [sourceId]) : null
    if (!invoice) return null
    return {
      type: 'purchase_invoice',
      type_label: '采购发票',
      id: invoice.id,
      number: invoice.number,
      at: invoice.date,
      status: invoice.status,
      description: '价税合计 ' + money(invoice.total),
      ref: docRef('purchase_invoice', invoice.id, invoice.number, '采购发票',
        '采购发票 · ' + dayText(invoice.date), invoice.status, { 价税合计: money(invoice.total) }),
    }
  }
  if (source === 'sales_outbound') {
    const outbound = get(db, 'SELECT * FROM sales_outbounds WHERE id = ?', [sourceId])
    if (!outbound) return null
    return {
      type: 'sales_outbound',
      type_label: '销售出库',
      id: outbound.id,
      number: outbound.number,
      at: outbound.date,
      status: outbound.status,
      description: '金额 ' + money(outbound.amount),
      ref: docRef('sales_outbound', outbound.id, outbound.number, '销售出库',
        '销售出库 · ' + dayText(outbound.date), outbound.status, { 金额: money(outbound.amount) }),
    }
  }
  if (source === 'purchase_inbound') {
    const inbound = get(db, 'SELECT * FROM purchase_inbounds WHERE id = ?', [sourceId])
    if (!inbound) return null
    return {
      type: 'purchase_inbound',
      type_label: '采购入库',
      id: inbound.id,
      number: inbound.number,
      at: inbound.date,
      status: inbound.status,
      description: '金额 ' + money(inbound.amount),
      ref: docRef('purchase_inbound', inbound.id, inbound.number, '采购入库',
        '采购入库 · ' + dayText(inbound.date), inbound.status, { 金额: money(inbound.amount) }),
    }
  }
  if (source === 'production_issue' || source === 'production_complete') {
    const workOrder = get(db, 'SELECT * FROM work_orders WHERE id = ?', [sourceId])
    if (!workOrder) return null
    return {
      type: 'work_order',
      type_label: '生产工单',
      id: workOrder.id,
      number: workOrder.number,
      at: workOrder.date,
      status: workOrder.status,
      description: text(voucher.summary),
      ref: workOrderDocRef(db, workOrder.id),
    }
  }
  if (source === 'cash') {
    const match = /^(receipt|payment):(\d+)$/.exec(text(voucher.source_id))
    if (!match) return null
    const receipt = match[1] === 'receipt' ? get(db, 'SELECT * FROM receipts WHERE id = ?', [Number(match[2])]) : null
    if (receipt) {
      return {
        type: 'receipt',
        type_label: '收款单',
        id: receipt.id,
        number: receipt.number,
        at: receipt.date,
        status: receipt.status,
        description: '金额 ' + money(receipt.amount),
        ref: docRef('receipt', receipt.id, receipt.number, '收款单',
          '收款单 · ' + dayText(receipt.date), receipt.status, { 金额: money(receipt.amount) }),
      }
    }
    const payment = match[1] === 'payment' ? get(db, 'SELECT * FROM payments WHERE id = ?', [Number(match[2])]) : null
    if (payment) {
      return {
        type: 'payment',
        type_label: '付款单',
        id: payment.id,
        number: payment.number,
        at: payment.date,
        status: payment.status,
        description: '金额 ' + money(payment.amount),
        ref: docRef('payment', payment.id, payment.number, '付款单',
          '付款单 · ' + dayText(payment.date), payment.status, { 金额: money(payment.amount) }),
      }
    }
  }
  return null
}

function voucherTrace(db, id) {
  const row = get(db, 'SELECT * FROM vouchers WHERE id = ?', [id])
  if (!row) throw new Error('凭证不存在。')
  const entries = all(db, 'SELECT * FROM voucher_entries WHERE voucher_id = ? ORDER BY line_no, id', [row.id])
  const debitTotal = round2(entries.reduce((sum, entry) => round2(sum + Number(entry.debit || 0)), 0))
  const creditTotal = round2(entries.reduce((sum, entry) => round2(sum + Number(entry.credit || 0)), 0))
  const source = sourceDocumentOf(db, row)

  const entity = docRef('voucher', row.id, row.number, text(row.summary, '记账凭证'),
    voucherTypeName(row.type_code) + ' · ' + dayText(row.date) + ' · ' + money(debitTotal), row.status, {
      凭证字号: voucherTypeName(row.type_code) + ' ' + text(row.number),
      会计期间: text(row.period, '—'),
      凭证日期: text(row.date, '—'),
      借方合计: money(debitTotal),
      贷方合计: money(creditTotal),
      分录数: entries.length + ' 行',
      来源: source ? source.type_label + ' ' + source.number : text(row.source, '—'),
      制单: text(row.maker, '—'),
      审核: text(row.auditor, '—'),
    })

  const summary = {
    借方合计: money(debitTotal),
    贷方合计: money(creditTotal),
    分录数: entries.length + ' 行',
    会计期间: text(row.period, '—'),
    凭证状态: text(row.status),
    来源单据: source ? source.type_label + ' ' + source.number : text(row.source, '—'),
  }

  const timeline = []
  const related = []
  timeline.push(step(row.date, 'voucher', voucherTypeName(row.type_code) + ' ' + text(row.number), {
    number: row.number,
    status: row.status,
    description: text(row.summary) + ' · 借方 ' + money(debitTotal) + ' / 贷方 ' + money(creditTotal),
    entity_type: 'voucher',
    entity_id: row.id,
  }))
  if (source) {
    timeline.push(step(source.at, source.type, source.type_label + ' · ' + source.number, {
      number: source.number,
      status: source.status,
      description: source.description,
      entity_type: source.type,
      entity_id: source.id,
    }))
    related.push(source.ref)
  }
  return traceResult(entity, summary, timeline, related)
}

/* ============================ 实体分发 ============================ */

const TRACEABLE_TYPES = [
  'material', 'work_order', 'sales_order', 'purchase_order',
  'sales_outbound', 'purchase_inbound', 'sales_invoice', 'purchase_invoice',
  'receipt', 'payment', 'voucher',
  'receivable', 'payable', 'bom', 'inspection', 'quality_inspection',
  'quality_event', 'mes_quality_event', 'shipment', 'mes_shipment', 'mes_report',
]

/**
 * 追溯单实体的全链路。
 * type 支持物料、生产工单、销售/采购订单、出库/入库、发票、收付款与凭证。
 */
function enrichRelatedPushMeta(db, entityType, entityId, result) {
  const related = result && Array.isArray(result.related) ? result.related : []
  for (const item of related) {
    if (!item || !item.type || !item.id) continue
    const rows = all(db, 'SELECT * FROM document_push_lines WHERE (source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?) '
      + 'OR (source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?)',
    [text(entityType), int(entityId), text(item.type), int(item.id), text(item.type), int(item.id), text(entityType), int(entityId)])
    if (!rows.length) continue
    const qtyValue = round2(rows.reduce((sum, row) => round2(sum + Number(row.qty || 0)), 0))
    const amountValue = round2(rows.reduce((sum, row) => round2(sum + Number(row.amount || 0)), 0))
    item.push_qty = qtyValue
    item.push_amount = amountValue
    item.push_line_count = rows.length
    item.meta = item.meta && typeof item.meta === 'object' ? item.meta : {}
    if (qtyValue > 0) item.meta['关联下推数量'] = qtyText(qtyValue, '')
    if (amountValue > 0) item.meta['关联下推金额'] = money(amountValue)
  }
  return result
}

/**
 * 追溯单实体的全链路。
 * type 支持物料、生产工单、销售/采购订单、出库/入库、发票、收付款与凭证。
 */
export function traceEntity(db, type, id) {
  const entityType = text(type).toLowerCase()
  const entityId = int(id)
  if (!entityType) throw new Error('缺少追溯对象类型。')
  if (!entityId || entityId < 1) throw new Error('追溯对象 id 不合法。')
  if (TRACEABLE_TYPES.indexOf(entityType) === -1) {
    throw new Error('暂不支持追溯该类型：' + entityType)
  }
  let result
  if (entityType === 'material') result = materialTrace(db, entityId)
  else if (entityType === 'work_order') result = workOrderTrace(db, entityId)
  else if (entityType === 'sales_order') result = salesOrderTrace(db, entityId)
  else if (entityType === 'purchase_order') result = purchaseOrderTrace(db, entityId)
  else if (entityType === 'sales_outbound') result = salesOutboundTrace(db, entityId)
  else if (entityType === 'purchase_inbound') result = purchaseInboundTrace(db, entityId)
  else if (entityType === 'sales_invoice') result = salesInvoiceTrace(db, entityId)
  else if (entityType === 'purchase_invoice') result = purchaseInvoiceTrace(db, entityId)
  else if (entityType === 'receipt') result = receiptTrace(db, entityId)
  else if (entityType === 'payment') result = paymentTrace(db, entityId)
  else if (entityType === 'receivable') result = receivableTrace(db, entityId)
  else if (entityType === 'payable') result = payableTrace(db, entityId)
  else if (entityType === 'bom') result = bomTrace(db, entityId)
  else if (entityType === 'inspection' || entityType === 'quality_inspection') result = inspectionTrace(db, entityId)
  else if (entityType === 'quality_event' || entityType === 'mes_quality_event') result = qualityEventTrace(db, entityId)
  else if (entityType === 'shipment' || entityType === 'mes_shipment') result = shipmentTrace(db, entityId)
  else if (entityType === 'mes_report') result = mesReportTrace(db, entityId)
  else result = voucherTrace(db, entityId)
  return enrichRelatedPushMeta(db, entityType, entityId, result)
}

/* ============================ 单据拓扑 ============================ */

const GRAPH_MAX_DEPTH = 8
const GRAPH_MAX_NODES = 80

/**
 * 单据上下游拓扑：以 document_links 的方向建立上游/下游图。
 * 返回当前节点、源头节点、所有节点与边；当前节点、源头节点和上下游客服端一次取齐。
 */
export function traceGraph(db, typeInput, idInput) {
  const type = text(typeInput).toLowerCase()
  const id = int(idInput)
  if (!type) throw new Error('缺少追溯对象类型。')
  if (!id || id < 1) throw new Error('追溯对象 id 不合法。')
  if (TRACEABLE_TYPES.indexOf(type) === -1) throw new Error('暂不支持追溯该类型：' + type)
  const rootKey = type + ':' + id
  const links = all(db, 'SELECT * FROM document_links ORDER BY id')
  const nodes = new Map()
  const edges = new Map()
  const cache = new Map()

  const detailOf = (nodeType, nodeId) => {
    const key = nodeType + ':' + nodeId
    if (cache.has(key)) return cache.get(key)
    let detail = null
    try { detail = traceEntity(db, nodeType, nodeId) } catch (error) { detail = null }
    cache.set(key, detail)
    return detail
  }
  const nodeOf = (nodeType, nodeId, role, depth) => {
    const detail = detailOf(nodeType, nodeId)
    const entity = detail && detail.entity ? detail.entity : {}
    return {
      key: nodeType + ':' + nodeId,
      type: nodeType,
      type_label: text(entity.type_label) || typeLabelOf(nodeType),
      id: Number(nodeId),
      number: text(entity.number),
      title: text(entity.title),
      status: text(entity.status),
      date: text(entity.date || entity.order_date || ''),
      role,
      depth: Number(depth) || 0,
      meta: detail && detail.summary && typeof detail.summary === 'object' ? detail.summary : {},
    }
  }
  const addNode = (nodeType, nodeId, role, depth) => {
    const key = nodeType + ':' + nodeId
    if (!nodes.has(key) && nodes.size < GRAPH_MAX_NODES) nodes.set(key, nodeOf(nodeType, nodeId, role, depth))
    return nodes.get(key)
  }
  const addEdge = (fromKey, toKey, relation) => {
    if (!fromKey || !toKey || fromKey === toKey) return
    const key = fromKey + '>' + toKey
    if (!edges.has(key)) edges.set(key, { from: fromKey, to: toKey, relation: text(relation, 'push') })
  }
  const normalized = links.map((row) => ({
    source: text(row.source_type) + ':' + int(row.source_id),
    target: text(row.target_type) + ':' + int(row.target_id),
    relation: text(row.relation, 'push'),
  })).filter((row) => row.source !== ':' && row.target !== ':')

  addNode(type, id, 'current', 0)
  const walk = (startKey, direction) => {
    const seen = new Set([startKey])
    const queue = [{ key: startKey, depth: 0 }]
    while (queue.length && nodes.size < GRAPH_MAX_NODES) {
      const current = queue.shift()
      if (!current || current.depth >= GRAPH_MAX_DEPTH) continue
      for (const link of normalized) {
        let other = ''
        if (direction === 'up' && link.target === current.key) other = link.source
        if (direction === 'down' && link.source === current.key) other = link.target
        if (!other || seen.has(other)) continue
        const parts = other.split(':')
        const otherType = parts[0]
        const otherId = int(parts[1])
        if (!otherType || !otherId) continue
        const node = addNode(otherType, otherId, direction === 'up' ? 'upstream' : 'downstream', current.depth + 1)
        if (direction === 'up') addEdge(other, current.key, link.relation)
        else addEdge(current.key, other, link.relation)
        seen.add(other)
        queue.push({ key: other, depth: current.depth + 1 })
        if (nodes.size >= GRAPH_MAX_NODES) break
      }
    }
  }
  walk(rootKey, 'up')
  walk(rootKey, 'down')

  // 无 document_links 时按业务链路方向整理 related，保证仍能看出上游/下游/源头
  if (nodes.size <= 1) {
    const detail = detailOf(type, id)
    const related = detail && Array.isArray(detail.related) ? detail.related : []
    const pipelineRank = {
      sales_quotation: 0, sales_contract: 0, sales_order: 1, sales_delivery: 2, work_order: 2, sales_outbound: 3, shipment: 3, mes_shipment: 3,
      inspection: 3, quality_inspection: 3, sales_invoice: 4, receivable: 5, receipt: 6,
      purchase_requisition: 0, purchase_order: 1, purchase_inbound: 2, purchase_invoice: 3, payable: 4, payment: 5,
    }
    const currentRank = Object.prototype.hasOwnProperty.call(pipelineRank, type) ? pipelineRank[type] : 1
    for (const item of related.slice(0, 24)) {
      if (!item || !item.type || !item.id) continue
      const key = item.type + ':' + item.id
      const itemRank = Object.prototype.hasOwnProperty.call(pipelineRank, item.type) ? pipelineRank[item.type] : null
      let role = 'related'
      if (itemRank !== null) {
        if (item.type === 'sales_order' && type !== 'sales_order') role = 'source'
        else if (itemRank < currentRank) role = 'upstream'
        else if (itemRank > currentRank) role = 'downstream'
        else role = 'related'
      }
      if (!nodes.has(key)) nodes.set(key, {
        key, type: item.type, type_label: text(item.type_label) || typeLabelOf(item.type), id: Number(item.id),
        number: text(item.number), title: text(item.title), status: text(item.status), date: '', role, depth: role === 'related' ? 1 : 1,
        meta: item.meta && typeof item.meta === 'object' ? item.meta : {},
      })
      if (role === 'upstream' || role === 'source') addEdge(key, rootKey, 'related')
      else addEdge(rootKey, key, 'related')
    }
  }

  // 源头：上游中没有入边的最远节点，优先销售订单；当前本身是销售订单时作为源头
  let sourceKey = ''
  if (type === 'sales_order') sourceKey = rootKey
  if (!sourceKey) {
    const upstream = Array.from(nodes.values()).filter((node) => node.role === 'upstream')
    const candidate = upstream
      .filter((node) => !Array.from(edges.values()).some((edge) => edge.to === node.key))
      .sort((left, right) => (right.depth - left.depth) || (left.type === 'sales_order' ? -1 : 1))[0]
      || upstream.sort((left, right) => right.depth - left.depth)[0]
    if (candidate) sourceKey = candidate.key
  }
  if (sourceKey && nodes.has(sourceKey)) {
    const source = nodes.get(sourceKey)
    if (source.role !== 'current') source.role = 'source'
    else source.is_source = true
  }
  const current = nodes.get(rootKey) || nodeOf(type, id, 'current', 0)
  return {
    query: { type, id },
    current,
    source: sourceKey ? nodes.get(sourceKey) || null : null,
    nodes: Array.from(nodes.values()),
    edges: Array.from(edges.values()),
    summary: detailOf(type, id) && detailOf(type, id).summary ? detailOf(type, id).summary : {},
  }
}

/* ============================ 条码 ============================ */

const BARCODE_TYPES = ['material', 'work_order', 'sales_order', 'purchase_order']

/**
 * 条码数据：只返回 CODE128 标签需要的值，不对条码做任何写库处理。
 * 物料优先用档案条形码，缺省回退物料编码；单据直接用单号。
 */
export function traceBarcode(db, type, id) {
  const entityType = text(type).toLowerCase()
  const entityId = int(id)
  if (!entityId || entityId < 1) throw new Error('条码对应的单据 id 不合法。')
  if (BARCODE_TYPES.indexOf(entityType) === -1) {
    throw new Error('条码类型仅支持物料、生产工单、销售订单与采购订单。')
  }
  if (entityType === 'material') {
    const row = get(db, 'SELECT * FROM materials WHERE id = ?', [entityId])
    if (!row) throw new Error('物料不存在，无法生成条码。')
    const stock = get(db, 'SELECT COALESCE(SUM(qty), 0) AS qty FROM inventory_stock WHERE material_id = ?', [row.id])
    return {
      type: 'material',
      type_label: '物料',
      id: Number(row.id),
      value: text(row.barcode) || text(row.code),
      format: 'CODE128',
      label: text(row.code) + ' · ' + text(row.name),
      meta: {
        name: text(row.name),
        spec: text(row.spec),
        unit: text(row.unit),
        qty: round2(stock ? stock.qty : 0),
        code: text(row.code),
        date: '',
      },
    }
  }
  if (entityType === 'work_order') {
    const row = get(db, 'SELECT w.*, m.code AS material_code, m.name AS material_name, '
      + 'm.spec AS material_spec, m.unit AS material_unit FROM work_orders w '
      + 'LEFT JOIN materials m ON m.id = w.material_id WHERE w.id = ?', [entityId])
    if (!row) throw new Error('生产工单不存在，无法生成条码。')
    return {
      type: 'work_order',
      type_label: '生产工单',
      id: Number(row.id),
      value: text(row.number),
      format: 'CODE128',
      label: '生产工单 · ' + text(row.material_name, ''),
      meta: {
        name: text(row.material_name),
        spec: text(row.material_spec),
        unit: text(row.material_unit),
        qty: round2(row.qty),
        code: text(row.number),
        date: text(row.date),
      },
    }
  }
  if (entityType === 'sales_order') {
    const row = get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o '
      + 'LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [entityId])
    if (!row) throw new Error('销售订单不存在，无法生成条码。')
    const qty = sumOf(db, 'SELECT COALESCE(SUM(qty), 0) AS qty FROM sales_order_lines WHERE order_id = ?', [row.id])
    return {
      type: 'sales_order',
      type_label: '销售订单',
      id: Number(row.id),
      value: text(row.number),
      format: 'CODE128',
      label: '销售订单 · ' + text(row.customer_name, ''),
      meta: {
        name: text(row.customer_name),
        spec: '',
        unit: '',
        qty,
        code: text(row.number),
        date: text(row.date),
      },
    }
  }
  const row = get(db, 'SELECT o.*, s.name AS supplier_name FROM purchase_orders o '
    + 'LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = ?', [entityId])
  if (!row) throw new Error('采购订单不存在，无法生成条码。')
  const qty = sumOf(db, 'SELECT COALESCE(SUM(qty), 0) AS qty FROM purchase_order_lines WHERE order_id = ?', [row.id])
  return {
    type: 'purchase_order',
    type_label: '采购订单',
    id: Number(row.id),
    value: text(row.number),
    format: 'CODE128',
    label: '采购订单 · ' + text(row.supplier_name, ''),
    meta: {
      name: text(row.supplier_name),
      spec: '',
      unit: '',
      qty,
      code: text(row.number),
      date: text(row.date),
    },
  }
}

/* ============================ 精确查找 ============================ */

/**
 * 扫码/输入单号后的精确查找：取搜索结果第一条并直接返回完整链路。
 * 展开 entity/summary/timeline/related，方便页面一次调用完成渲染。
 */
export function traceLookup(db, value) {
  const keyword = text(value)
  if (!keyword) throw new Error('请输入条码或单号。')
  const matches = traceSearch(db, keyword).matches || []
  if (!matches.length) {
    return {
      found: false, query: keyword, match: null, matches: [],
      entity: null, summary: {}, timeline: [], related: [],
    }
  }
  const first = matches[0]
  let detail = null
  try {
    detail = traceEntity(db, first.type, first.id)
  } catch (error) {
    detail = null
  }
  if (!detail) {
    return {
      found: false, query: keyword, match: first, matches,
      entity: null, summary: {}, timeline: [], related: [],
    }
  }
  return { found: true, query: keyword, match: first, matches, ...detail }
}
