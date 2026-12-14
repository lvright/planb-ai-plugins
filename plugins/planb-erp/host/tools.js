/**
 * ERP AI 工具：对话里可调用的 erp_query 与 erp_manage。
 *
 * 查询只读本地账套并输出 Markdown 摘要；写入全部转交 services 下既有业务服务，
 * 会计期间、库存勾稽与凭证生成仍由服务层校验。工具层只做参数整理、结果排版与
 * 中文错误包装，不直接改写业务表，也不提供删除、反结账等危险动作。
 * 写入动作与回环接口共用角色矩阵：viewer/cashier 不能执行业务写，错误与 403 文案一致。
 */
import { all, currentPeriod, get, int, round2, text } from './services/common.js'
import { listEntity } from './services/basedata.js'
import { listStock, movementTypeLabel } from './services/inventory.js'
import { listPayables, listReceivables } from './services/arap.js'
import {
  closeSalesOrder, confirmSalesOrder, getSalesOrder, listSalesOrders, postSalesOutbound,
  saveSalesOrder, saveSalesOutbound,
} from './services/sales.js'
import {
  closePurchaseOrder, confirmPurchaseOrder, getPurchaseOrder, listPurchaseOrders,
  postPurchaseInbound, savePurchaseInbound, savePurchaseOrder,
} from './services/purchase.js'
import {
  completeWorkOrder, getWorkOrder, listWorkOrders, releaseWorkOrder, saveWorkOrder,
} from './services/production.js'
import { mesDashboard, mesPayroll, mesQuality, mesSaveReport, mesSaveShipment } from './services/mes.js'
import { auditVoucher, createVoucher, getVoucher, listVouchers, postVoucher } from './services/voucher.js'
import { trialBalance } from './services/ledger.js'
import { balanceSheet, cashFlow, incomeStatement } from './services/statements.js'
import { buildDashboard } from './services/dashboard.js'

const OUTPUT_LIMIT = 8000
const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50
const MAX_REPORT_ROWS = 40

const STATUS_LABELS = {
  draft: '草稿',
  confirmed: '已确认',
  closed: '已关闭',
  audited: '已审核',
  posted: '已过账',
  void: '已作废',
  planned: '计划',
  released: '已下达',
  in_progress: '生产中',
  paused: '已暂停',
  completed: '已完工',
  open: '未结清',
  partial: '部分结算',
  settled: '已结清',
  overdue: '已逾期',
  pending: '待处理',
  pass: '合格',
  fail: '不合格',
  conditional: '让步接收',
  shipped: '已发货',
  active: '启用',
  inactive: '停用',
}

// 追溯里可定位的单据表与展示名；order_flow 也复用这张表解析下推目标。
const FLOW_STEP_LABELS = {
  confirm: '确认',
  'work-order': '生产/备货',
  outbound: '出库',
  invoice: '开票',
  receipt: '收款',
  inbound: '入库',
  payment: '付款',
}

const DOCUMENT_TABLES = {
  sales_order: { table: 'sales_orders', label: '销售订单' },
  purchase_order: { table: 'purchase_orders', label: '采购订单' },
  work_order: { table: 'work_orders', label: '生产工单' },
  sales_outbound: { table: 'sales_outbounds', label: '销售出库单' },
  purchase_inbound: { table: 'purchase_inbounds', label: '采购入库单' },
  sales_invoice: { table: 'sales_invoices', label: '销售发票' },
  purchase_invoice: { table: 'purchase_invoices', label: '采购发票' },
  receipt: { table: 'receipts', label: '收款单' },
  payment: { table: 'payments', label: '付款单' },
  voucher: { table: 'vouchers', label: '凭证' },
}

const TRACE_DOCUMENTS = {
  sales_outbound: {
    table: 'sales_outbounds', label: '销售出库单',
    lineTable: 'sales_outbound_lines', lineKey: 'outbound_id', lineColumns: ['qty', 'price', 'amount'],
  },
  purchase_inbound: {
    table: 'purchase_inbounds', label: '采购入库单',
    lineTable: 'purchase_inbound_lines', lineKey: 'inbound_id', lineColumns: ['qty', 'price', 'amount'],
  },
  sales_invoice: {
    table: 'sales_invoices', label: '销售发票',
    lineTable: 'sales_invoice_lines', lineKey: 'invoice_id', lineColumns: ['qty', 'price', 'amount', 'total'],
  },
  purchase_invoice: {
    table: 'purchase_invoices', label: '采购发票',
    lineTable: 'purchase_invoice_lines', lineKey: 'invoice_id', lineColumns: ['qty', 'price', 'amount', 'total'],
  },
  receipt: { table: 'receipts', label: '收款单', allocationTable: 'receipt_allocations', allocationKey: 'receipt_id', allocationJoinTable: 'receivables', allocationJoinKey: 'receivable_id' },
  payment: { table: 'payments', label: '付款单', allocationTable: 'payment_allocations', allocationKey: 'payment_id', allocationJoinTable: 'payables', allocationJoinKey: 'payable_id' },
  voucher: { table: 'vouchers', label: '凭证', entryTable: 'voucher_entries', entryKey: 'voucher_id' },
}

function loggerOf(value) {
  if (value && typeof value.info === 'function') return value
  return { info: () => undefined, warn: () => undefined, error: () => undefined }
}

function statusLabel(value) {
  const key = text(value)
  return STATUS_LABELS[key] || key || '-'
}

/** 数字转文本：整数不带小数，其余保留两位，用于数量与百分比。 */
function numberText(value) {
  const number = round2(value)
  if (Math.abs(number - Math.round(number)) < 0.0001) return String(Math.round(number))
  return number.toFixed(2)
}

/** 金额统一人民币符号与千分位，避免模型自行猜测单位。 */
function money(value) {
  const number = round2(value)
  const negative = number < 0
  const fixed = Math.abs(number).toFixed(2)
  const dot = fixed.indexOf('.')
  const integer = fixed.slice(0, dot)
  const decimal = fixed.slice(dot)
  let grouped = ''
  for (let index = 0; index < integer.length; index += 1) {
    if (index > 0 && (integer.length - index) % 3 === 0) grouped += ','
    grouped += integer[index]
  }
  return (negative ? '-¥' : '¥') + grouped + decimal
}

function cell(value) {
  return String(value === null || value === undefined ? '' : value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

function table(headers, rows) {
  const lines = [
    '| ' + headers.map(cell).join(' | ') + ' |',
    '| ' + headers.map(() => '---').join(' | ') + ' |',
  ]
  for (const row of rows) lines.push('| ' + row.map(cell).join(' | ') + ' |')
  return lines.join('\n')
}

function appendSection(lines, title, headers, rows) {
  if (!rows.length) return
  lines.push('', '### ' + title, '', table(headers, rows))
}

function truncate(markdown) {
  const source = String(markdown === null || markdown === undefined ? '' : markdown)
  if (source.length <= OUTPUT_LIMIT) return source
  return source.slice(0, OUTPUT_LIMIT - 42) + '\n\n……（输出过长已截断，请缩小查询范围）'
}

function noMatch(label, keyword) {
  const name = text(keyword)
  return name ? '没有找到与「' + name + '」匹配的' + label + '。' : '没有找到' + label + '数据。'
}

function requireDb(store) {
  if (!store || typeof store.requireDb !== 'function') throw new Error('ERP 数据库尚未打开，无法执行工具。')
  return store.requireDb()
}

function companyOf(db) {
  return get(db, 'SELECT * FROM company WHERE id = 1') || {}
}

function currentPeriodOf(db) {
  const company = companyOf(db)
  return /^\d{4}-\d{2}$/.test(text(company.current_period)) ? text(company.current_period) : currentPeriod()
}

function resolvePeriod(db, value) {
  const raw = text(value)
  return /^\d{4}-\d{2}$/.test(raw) ? raw : currentPeriodOf(db)
}

function resolveLimit(value) {
  const number = int(value, DEFAULT_LIMIT)
  return Math.max(1, Math.min(MAX_LIMIT, number))
}

function likeOf(value) {
  return '%' + text(value) + '%'
}

function periodStatusOf(db, period) {
  const row = get(db, 'SELECT status FROM periods WHERE year = ? AND month = ?', [
    Number(period.slice(0, 4)), Number(period.slice(5, 7)),
  ])
  return row ? text(row.status) : ''
}

function documentNumberOf(db, type, id) {
  const config = DOCUMENT_TABLES[type]
  if (!config) return ''
  const row = get(db, 'SELECT number FROM ' + config.table + ' WHERE id = ?', [int(id)])
  return row ? text(row.number) : ''
}

function queryOverview(context) {
  const { store, db, period } = context
  const company = companyOf(db)
  const dashboard = buildDashboard(store, { period })
  const status = periodStatusOf(db, period)
  const kpi = dashboard.kpi || {}
  const counts = dashboard.counts || {}
  const lines = [
    '## ' + text(company.name, 'ERP 账套') + ' · 经营概览',
    '',
    '- 会计期间：' + period + (status ? '（' + (status === 'closed' ? '已结账' : '未结账') + '）' : '（未建期间）'),
    '- 启用期间：' + text(company.start_period, '-') + '；本位币：' + text(company.base_currency, 'CNY'),
    '- 行业：' + text(company.industry, '-') + '；纳税人识别号：' + text(company.tax_no, '-'),
    '',
    '### 本期关键 KPI',
    '',
    table(['指标', '数值'], [
      ['营业收入', money(kpi.revenue)],
      ['营业成本', money(kpi.cost)],
      ['期间费用', money(kpi.expense)],
      ['利润', money(kpi.profit) + '（利润率 ' + numberText(kpi.margin) + '%）'],
      ['应收账款余额', money(kpi.receivable)],
      ['应付账款余额', money(kpi.payable)],
      ['现金及银行存款', money(kpi.cash)],
      ['存货金额', money(kpi.inventory)],
      ['本期销售订单', String(numberText(kpi.orders)) + ' 张'],
    ]),
  ]
  if (Array.isArray(dashboard.todos) && dashboard.todos.length) {
    appendSection(lines, '待办事项', ['事项', '数量'], dashboard.todos.map((item) => [item.label, numberText(item.count)]))
  }
  if (Array.isArray(dashboard.alerts) && dashboard.alerts.length) {
    appendSection(lines, '风险提醒', ['提醒', '数量'], dashboard.alerts.map((item) => [item.label, numberText(item.count)]))
  }
  if (Object.keys(counts).length) {
    appendSection(lines, '基础数据量', ['数据', '条数'], [
      ['客户', numberText(counts.customers)],
      ['供应商', numberText(counts.suppliers)],
      ['物料', numberText(counts.materials)],
      ['凭证', numberText(counts.vouchers)],
      ['应收单', numberText(counts.receivables)],
      ['应付单', numberText(counts.payables)],
      ['销售订单', numberText(counts.sales_orders)],
      ['采购订单', numberText(counts.purchase_orders)],
      ['生产工单', numberText(counts.work_orders)],
      ['固定资产', numberText(counts.assets)],
    ])
  }
  return lines.join('\n')
}

function queryCustomers(context) {
  const { store, keyword, limit } = context
  const data = listEntity(store, 'customers', { q: keyword, pageSize: limit })
  if (!data.rows.length) return noMatch('客户', keyword)
  return [
    '## 客户（共 ' + data.total + ' 个）',
    '',
    table(['编码', '名称', '简称', '联系人', '电话', '信用额度', '状态'], data.rows.map((row) => [
      row.code, row.name, row.short_name, row.contact, row.phone, money(row.credit_limit), statusLabel(row.status),
    ])),
  ].join('\n')
}

function querySuppliers(context) {
  const { store, keyword, limit } = context
  const data = listEntity(store, 'suppliers', { q: keyword, pageSize: limit })
  if (!data.rows.length) return noMatch('供应商', keyword)
  return [
    '## 供应商（共 ' + data.total + ' 个）',
    '',
    table(['编码', '名称', '简称', '联系人', '电话', '采购员', '账期(天)', '状态'], data.rows.map((row) => [
      row.code, row.name, row.short_name, row.contact, row.phone, row.buyer, row.payment_days, statusLabel(row.status),
    ])),
  ].join('\n')
}

function queryMaterials(context) {
  const { store, keyword, limit } = context
  const data = listEntity(store, 'materials', { q: keyword, pageSize: limit })
  if (!data.rows.length) return noMatch('物料', keyword)
  return [
    '## 物料（共 ' + data.total + ' 个）',
    '',
    table(['编码', '名称', '规格', '单位', '类别', '条码', '采购价', '销售价', '安全库存', '状态'], data.rows.map((row) => [
      row.code, row.name, row.spec, row.unit, row.category, row.barcode, money(row.purchase_price),
      money(row.sale_price), numberText(row.safety_stock), statusLabel(row.status),
    ])),
  ].join('\n')
}

function queryStock(context) {
  const { store, keyword, limit } = context
  const data = listStock(store, { q: keyword, pageSize: limit, page: 1 })
  if (!data.rows.length) return noMatch('库存记录', keyword)
  const summary = data.summary || {}
  return [
    '## 库存（' + data.total + ' 条，' + numberText(summary.skus) + ' 个物料，金额 ' + money(summary.qtyValue) + '；低于安全库存 ' + numberText(summary.lowStockCount) + ' 条）',
    '',
    table(['物料编码', '名称', '规格', '仓库', '数量', '单位', '单位成本', '金额'], data.rows.map((row) => [
      row.code, row.name, row.spec, row.warehouse_name, numberText(row.qty), row.unit,
      money(row.avg_cost), money(row.cost_amount),
    ])),
  ].join('\n')
}

function queryReceivables(context) {
  const { store, keyword, limit } = context
  const data = listReceivables(store, { q: keyword, pageSize: limit })
  if (!data.rows.length) return noMatch('应收单', keyword)
  const summary = data.summary || {}
  const lines = [
    '## 应收（共 ' + data.total + ' 单，应收 ' + money(summary.amount) + '，已收 ' + money(summary.received) + '，未收 ' + money(summary.balance) + '，逾期 ' + money(summary.overdue) + '）',
    '',
    table(['单号', '客户', '日期', '到期日', '金额', '已收', '未收余额', '逾期天数', '状态'], data.rows.map((row) => [
      row.number, text(row.customer_short_name, text(row.customer_name)), row.date, row.due_date,
      money(row.amount), money(row.received_amount), money(row.balance), numberText(row.overdue_days), statusLabel(row.status),
    ])),
  ]
  return lines.join('\n')
}

function queryPayables(context) {
  const { store, keyword, limit } = context
  const data = listPayables(store, { q: keyword, pageSize: limit })
  if (!data.rows.length) return noMatch('应付单', keyword)
  const summary = data.summary || {}
  const lines = [
    '## 应付（共 ' + data.total + ' 单，应付 ' + money(summary.amount) + '，已付 ' + money(summary.paid) + '，未付 ' + money(summary.balance) + '，逾期 ' + money(summary.overdue) + '）',
    '',
    table(['单号', '供应商', '日期', '到期日', '金额', '已付', '未付余额', '逾期天数', '状态'], data.rows.map((row) => [
      row.number, text(row.supplier_short_name, text(row.supplier_name)), row.date, row.due_date,
      money(row.amount), money(row.paid_amount), money(row.balance), numberText(row.overdue_days), statusLabel(row.status),
    ])),
  ]
  return lines.join('\n')
}

function querySalesOrders(context) {
  const { db, keyword, period, limit, id, args } = context
  if (id) {
    const detail = getSalesOrder(db, id)
    const row = detail.row
    const lines = [
      '## 销售订单 ' + row.number,
      '',
      '- 客户：' + text(row.customer_name) + '（' + text(row.customer_code) + '）',
      '- 日期：' + row.date + '；期间：' + row.period + '；状态：' + statusLabel(row.status),
      '- 业务员：' + text(row.salesman, '-') + '；仓库：' + text(row.warehouse_name, '-') + '；交货日期：' + text(row.delivery_date, '-'),
      '- 金额：' + money(row.amount) + '；税额：' + money(row.tax_amount) + '；价税合计：' + money(row.total),
      '- 备注：' + text(row.remark, '-'),
    ]
    appendSection(lines, '明细', ['物料编码', '名称', '规格', '数量', '单价', '税率%', '金额', '已出库', '已开票'], detail.lines.map((line) => [
      line.material_code, line.material_name, line.material_spec, numberText(line.qty), money(line.price),
      numberText(line.tax_rate), money(line.amount), numberText(line.delivered_qty), numberText(line.invoiced_qty),
    ]))
    return lines.join('\n')
  }
  const filterPeriod = text(args.period) ? period : ''
  const data = listSalesOrders(db, { q: keyword, period: filterPeriod, page: 1, pageSize: limit })
  if (!data.rows.length) return noMatch('销售订单', keyword)
  const summary = data.summary || {}
  return [
    '## 销售订单（共 ' + data.total + ' 张，金额合计 ' + money(summary.amount) + '，价税合计 ' + money(summary.total) + '）',
    '',
    table(['单号', '日期', '客户', '金额', '价税合计', '状态', '交货日期'], data.rows.map((row) => [
      row.number, row.date, text(row.customer_short_name, text(row.customer_name)), money(row.amount),
      money(row.total), statusLabel(row.status), text(row.delivery_date, '-'),
    ])),
  ].join('\n')
}

function queryPurchaseOrders(context) {
  const { db, keyword, period, limit, id, args } = context
  if (id) {
    const detail = getPurchaseOrder(db, id)
    const row = detail.row
    const lines = [
      '## 采购订单 ' + row.number,
      '',
      '- 供应商：' + text(row.supplier_name) + '（' + text(row.supplier_code) + '）',
      '- 日期：' + row.date + '；期间：' + row.period + '；状态：' + statusLabel(row.status),
      '- 采购员：' + text(row.buyer, '-') + '；仓库：' + text(row.warehouse_name, '-') + '；到货日期：' + text(row.arrival_date, '-'),
      '- 金额：' + money(row.amount) + '；税额：' + money(row.tax_amount) + '；价税合计：' + money(row.total),
      '- 备注：' + text(row.remark, '-'),
    ]
    appendSection(lines, '明细', ['物料编码', '名称', '规格', '数量', '单价', '税率%', '金额', '已入库', '已开票'], detail.lines.map((line) => [
      line.material_code, line.material_name, line.material_spec, numberText(line.qty), money(line.price),
      numberText(line.tax_rate), money(line.amount), numberText(line.received_qty), numberText(line.invoiced_qty),
    ]))
    return lines.join('\n')
  }
  const filterPeriod = text(args.period) ? period : ''
  const data = listPurchaseOrders(db, { q: keyword, period: filterPeriod, page: 1, pageSize: limit })
  if (!data.rows.length) return noMatch('采购订单', keyword)
  const summary = data.summary || {}
  return [
    '## 采购订单（共 ' + data.total + ' 张，金额合计 ' + money(summary.amount) + '，价税合计 ' + money(summary.total) + '）',
    '',
    table(['单号', '日期', '供应商', '金额', '价税合计', '状态', '到货日期'], data.rows.map((row) => [
      row.number, row.date, text(row.supplier_short_name, text(row.supplier_name)), money(row.amount),
      money(row.total), statusLabel(row.status), text(row.arrival_date, '-'),
    ])),
  ].join('\n')
}

function queryWorkOrders(context) {
  const { store, db, keyword, limit, id } = context
  if (id) {
    const detail = getWorkOrder(store, id)
    const row = detail.row
    const lines = [
      '## 生产工单 ' + row.number,
      '',
      '- 产品：' + text(row.material_code) + ' ' + text(row.material_name) + '；BOM：' + text(row.bom_code, '-'),
      '- 日期：' + row.date + '；状态：' + statusLabel(row.status) + '；车间：' + text(row.workshop, '-'),
      '- 数量：' + numberText(row.qty) + '；已完工：' + numberText(row.completed_qty) + '；完工进度：' + numberText(row.progress) + '%',
      '- 计划：' + text(row.plan_start, '-') + ' ~ ' + text(row.plan_end, '-') + '；实际：' + text(row.actual_start, '-') + ' ~ ' + text(row.actual_end, '-'),
    ]
    appendSection(lines, '用料明细', ['物料编码', '名称', '需求数量', '已领数量', '单位成本', '金额'], detail.materials.map((line) => [
      line.code, line.name, numberText(line.required_qty), numberText(line.issued_qty), money(line.unit_cost), money(line.amount),
    ]))
    appendSection(lines, '工序', ['序号', '工序', '工作中心', '计划工时', '实际工时', '状态'], detail.operations.map((operation) => [
      operation.seq, operation.name, operation.work_center, numberText(operation.plan_hours),
      numberText(operation.actual_hours), statusLabel(operation.status),
    ]))
    return lines.join('\n')
  }
  const data = listWorkOrders(store, { q: keyword, page: 1, pageSize: limit })
  if (!data.rows.length) return noMatch('生产工单', keyword)
  return [
    '## 生产工单（共 ' + data.total + ' 张，计划数量 ' + numberText(data.summary.planned_qty) + '，已完工 ' + numberText(data.summary.completed_qty) + '）',
    '',
    table(['单号', '日期', '产品', '数量', '已完工', '状态', '进度', '车间'], data.rows.map((row) => [
      row.number, row.date, text(row.material_name), numberText(row.qty), numberText(row.completed_qty),
      statusLabel(row.status), numberText(row.progress) + '%', text(row.workshop, '-'),
    ])),
  ].join('\n')
}

function queryVouchers(context) {
  const { db, keyword, period, limit, id, args } = context
  if (id) {
    const voucher = getVoucher(db, id)
    if (!voucher) throw new Error('凭证不存在。')
    const lines = [
      '## 凭证 ' + voucher.number,
      '',
      '- 期间：' + voucher.period + '；日期：' + voucher.date + '；凭证字：' + text(voucher.type_name, voucher.type_code) + '；状态：' + statusLabel(voucher.status),
      '- 摘要：' + text(voucher.summary) + '；制单人：' + text(voucher.maker, '-') + '；审核人：' + text(voucher.auditor, '-'),
      '- 来源：' + text(voucher.source, '-'),
    ]
    appendSection(lines, '分录', ['行', '摘要', '科目编码', '科目名称', '借方', '贷方'], voucher.entries.map((entry) => [
      entry.line_no, entry.summary, entry.account_code, entry.account_name, money(entry.debit), money(entry.credit),
    ]))
    return lines.join('\n')
  }
  const filterPeriod = text(args.period) ? period : ''
  const data = listVouchers(db, { q: keyword, period: filterPeriod, page: 1, pageSize: limit })
  if (!data.rows.length) return noMatch('凭证', keyword)
  const where = filterPeriod ? ' WHERE period = ?' : ''
  const params = filterPeriod ? [filterPeriod] : []
  const statusRows = all(db, 'SELECT status, COUNT(*) AS n FROM vouchers' + where + ' GROUP BY status', params)
  const statusText = statusRows.map((row) => statusLabel(row.status) + ' ' + numberText(row.n)).join('、')
  return [
    '## 凭证（共 ' + data.total + ' 张' + (statusText ? '；' + statusText : '') + '）',
    '',
    table(['单号', '日期', '摘要', '状态', '金额', '分录数'], data.rows.map((row) => [
      row.number, row.date, row.summary, statusLabel(row.status), money(row.amount), numberText(row.entry_count),
    ])),
  ].join('\n')
}

function queryTrialBalance(context) {
  const { db, period, limit } = context
  const data = trialBalance(db, period)
  if (!data.rows.length) return period + ' 没有期初、发生额或余额，试算平衡为空。'
  const rows = data.rows.slice(0, Math.max(MAX_REPORT_ROWS, limit))
  const totals = data.totals || {}
  const lines = [
    '## 试算平衡表 · ' + period,
    '',
    '- 明细科目：' + data.rows.length + ' 个；借贷发生额：' + money(totals.debit) + ' / ' + money(totals.credit) + '；' + (data.balanced ? '试算平衡' : '试算不平衡，请检查凭证'),
    '',
    table(['科目编码', '科目名称', '类别', '期初借方', '期初贷方', '本期借方', '本期贷方', '期末借方', '期末贷方'], rows.map((row) => [
      row.account_code, row.account_name, row.category, money(row.opening_debit), money(row.opening_credit),
      money(row.debit), money(row.credit), money(row.end_debit), money(row.end_credit),
    ])),
  ]
  if (data.rows.length > rows.length) lines.push('', '仅显示前 ' + rows.length + ' 个科目，共 ' + data.rows.length + ' 个。')
  return lines.join('\n')
}

function queryBalanceSheet(context) {
  const { db, period } = context
  const data = balanceSheet(db, period)
  const rows = data.rows.slice(0, Math.max(MAX_REPORT_ROWS, 30))
  const totals = data.totals || {}
  const lines = [
    '## 资产负债表 · ' + period,
    '',
    '- 资产总计：' + money(totals.assets) + '；负债合计：' + money(totals.liabilities) + '；所有者权益合计：' + money(totals.equity),
    '- 负债和所有者权益总计：' + money(totals.liabilities_equity) + '；差额：' + money(totals.difference) + '；' + (data.balanced ? '报表平衡' : '报表不平衡，请检查凭证'),
    '',
    table(['项目', '金额'], rows.map((row) => [
      (row.level === 1 ? '**' + row.label + '**' : row.label), money(row.amount),
    ])),
  ]
  return lines.join('\n')
}

function queryIncomeStatement(context) {
  const { db, period } = context
  const data = incomeStatement(db, period)
  const totals = data.totals || {}
  const ytd = totals.yearToDate || {}
  return [
    '## 利润表 · ' + period,
    '',
    '- 本期：营业收入 ' + money(totals.revenue) + '，营业成本 ' + money(totals.cost) + '，期间费用 ' + money(totals.expense) + '，利润总额 ' + money(totals.profit) + '，净利润 ' + money(totals.netProfit),
    '- 本年累计：营业收入 ' + money(ytd.revenue) + '，营业成本 ' + money(ytd.cost) + '，利润总额 ' + money(ytd.profit) + '，净利润 ' + money(ytd.netProfit),
    '',
    table(['项目', '本期', '本年累计'], data.rows.map((row) => [row.label, money(row.current), money(row.yearToDate)])),
  ].join('\n')
}

function queryCashFlow(context) {
  const { db, period } = context
  const data = cashFlow(db, period)
  const sectionTotals = data.sectionTotals || {}
  const sectionRows = ['operating', 'investing', 'financing'].map((key) => {
    const item = sectionTotals[key] || {}
    return [text(item.label, key), money(item.inflow), money(item.outflow), money(item.net)]
  })
  const lines = [
    '## 现金流量表 · ' + period,
    '',
    '- 期初现金：' + money(data.beginning) + '；期末现金：' + money(data.ending) + '；现金净增加：' + money(data.increase),
    '- 净流量勾稽：' + (data.consistent ? '一致' : '不一致，请检查现金类凭证的现金流量项目'),
    '',
    '### 分类合计',
    '',
    table(['类别', '流入', '流出', '净额'], sectionRows),
  ]
  appendSection(lines, '明细项目', ['项目', '流入', '流出', '净额'], (data.rows || []).map((row) => [
    row.label, money(row.inflow), money(row.outflow), money(row.net),
  ]))
  return lines.join('\n')
}

function queryMesDashboard(context) {
  const { store, period } = context
  const data = mesDashboard(store, { period })
  const kpi = data.kpi || {}
  const lines = [
    '## MES 车间看板 · ' + data.period,
    '',
    '### 当期 KPI',
    '',
    table(['指标', '数值'], [
      ['今日良品', numberText(kpi.todayGood)],
      ['今日不良', numberText(kpi.todayDefect)],
      ['在制工单', numberText(kpi.wipOrders)],
      ['一次良品率', numberText(kpi.firstPassYield) + '%'],
      ['待处置质量事件', numberText(kpi.pendingQuality)],
      ['计件工资', money(kpi.pieceWages)],
      ['报工单数', numberText(kpi.reportCount)],
    ]),
  ]
  appendSection(lines, '工单状态', ['状态', '数量'], (data.statusCounts || []).map((item) => [item.label, numberText(item.count)]))
  appendSection(lines, '工作中心负荷', ['工作中心', '任务数', '待办', '负荷工时', '周产能'], (data.centers || []).map((center) => [
    center.name, numberText(center.taskCount), numberText(center.pendingTasks), numberText(center.loadHours), numberText(center.capacity),
  ]))
  appendSection(lines, '近 7 天产出', ['日期', '良品', '不良'], (data.trend || []).map((item) => [item.date, numberText(item.good), numberText(item.defect)]))
  if (Array.isArray(data.alerts) && data.alerts.length) {
    appendSection(lines, '提醒', ['提醒', '数量'], data.alerts.map((item) => [item.label, numberText(item.count)]))
  }
  return lines.join('\n')
}

function queryMesQuality(context) {
  const { store, keyword, period, limit } = context
  const data = mesQuality(store, { period, q: keyword, page: 1, pageSize: limit })
  const summary = data.summary || {}
  const lines = [
    '## MES 质量事件 · ' + period,
    '',
    '- 合计 ' + numberText(data.total) + ' 起；待处置 ' + numberText(summary.open) + ' 起；待定性 ' + numberText(summary.pending) +
      '；返工 ' + numberText(summary.rework) + '；报废 ' + numberText(summary.scrap) + '；让步接收 ' + numberText(summary.concession) + '；不良数量 ' + numberText(summary.defectQty),
  ]
  appendSection(lines, '不良帕累托', ['不良类型', '事件数', '数量'], (data.pareto || []).map((item) => [item.type, numberText(item.count), numberText(item.qty)]))
  appendSection(lines, '最近质量事件', ['工单', '不良类型', '数量', '处置', '状态', '日期'], (data.rows || []).map((row) => [
    text(row.work_order_number, '-'), text(row.defect_type, '-'), numberText(row.qty), text(row.disposition_label, '-'),
    text(row.status_label, '-'), text(row.report_date, text(row.created_at).slice(0, 10)),
  ]))
  return lines.join('\n')
}

function queryMesPayroll(context) {
  const { store, keyword, period } = context
  const data = mesPayroll(store, { period, q: keyword })
  const summary = data.summary || {}
  const lines = [
    '## MES 计件工资 · ' + data.period,
    '',
    '- 工人 ' + numberText(summary.workers) + ' 人；计件工资合计 ' + money(summary.totalWage) +
      '；良品 ' + numberText(summary.goodQty) + '；不良 ' + numberText(summary.defectQty) + '；报工 ' + numberText(summary.reportCount) + ' 单',
  ]
  appendSection(lines, '按工人汇总', ['工号', '姓名', '良品', '不良', '工时', '计件工资', '报工数'], (data.rows || []).map((row) => [
    text(row.code, '-'), row.name, numberText(row.good_qty), numberText(row.defect_qty), numberText(row.hours),
    money(row.wage), numberText(row.report_count),
  ]))
  return lines.join('\n')
}

function salesFlowRows(db, filterPeriod, keyword) {
  const clauses = []
  const params = []
  if (filterPeriod) { clauses.push('o.period = ?'); params.push(filterPeriod) }
  const name = likeOf(keyword)
  if (name !== '%%') { clauses.push('(o.number LIKE ? OR c.name LIKE ? OR c.short_name LIKE ?)'); params.push(name, name, name) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  return all(db, 'SELECT o.id, o.number, o.date, o.status, o.total, COALESCE(c.short_name, c.name, \'\') AS party, ' +
    "(SELECT COUNT(*) FROM document_links l WHERE l.source_type = 'sales_order' AND l.source_id = o.id AND l.target_type = 'work_order') AS work_orders, " +
    "(SELECT COUNT(*) FROM sales_outbounds b WHERE b.order_id = o.id AND b.status = 'posted') AS outbounds, " +
    '(SELECT COUNT(*) FROM sales_outbounds b WHERE b.order_id = o.id) AS outbound_docs, ' +
    "(SELECT COUNT(*) FROM sales_invoices i WHERE i.order_id = o.id AND i.status = 'posted') AS invoices, " +
    "(SELECT COUNT(*) FROM sales_invoices i JOIN receivables r ON r.id = i.receivable_id WHERE i.order_id = o.id AND r.balance <= 0.004) AS receipts " +
    'FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id' + where + ' ORDER BY o.date DESC, o.id DESC', params)
}

function purchaseFlowRows(db, filterPeriod, keyword) {
  const clauses = []
  const params = []
  if (filterPeriod) { clauses.push('o.period = ?'); params.push(filterPeriod) }
  const name = likeOf(keyword)
  if (name !== '%%') { clauses.push('(o.number LIKE ? OR s.name LIKE ? OR s.short_name LIKE ?)'); params.push(name, name, name) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  return all(db, 'SELECT o.id, o.number, o.date, o.status, o.total, COALESCE(s.short_name, s.name, \'\') AS party, ' +
    "(SELECT COUNT(*) FROM purchase_inbounds b WHERE b.order_id = o.id AND b.status = 'posted') AS inbounds, " +
    "(SELECT COUNT(*) FROM purchase_invoices i WHERE i.order_id = o.id AND i.status = 'posted') AS invoices, " +
    "(SELECT COUNT(*) FROM purchase_invoices i JOIN payables p ON p.id = i.payable_id WHERE i.order_id = o.id AND p.balance <= 0.004) AS payments " +
    'FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id' + where + ' ORDER BY o.date DESC, o.id DESC', params)
}

function salesStepsOf(row) {
  return [
    { label: '确认', done: text(row.status) !== 'draft' },
    { label: '生产/备货', done: Number(row.work_orders) > 0 || Number(row.outbound_docs) > 0 || Number(row.invoices) > 0 },
    { label: '出库', done: Number(row.outbounds) > 0 },
    { label: '开票', done: Number(row.invoices) > 0 },
    { label: '收款', done: Number(row.receipts) > 0 },
  ]
}

function purchaseStepsOf(row) {
  return [
    { label: '确认', done: text(row.status) !== 'draft' },
    { label: '入库', done: Number(row.inbounds) > 0 },
    { label: '开票', done: Number(row.invoices) > 0 },
    { label: '付款', done: Number(row.payments) > 0 },
  ]
}

function flowStageOf(steps, status) {
  if (text(status) === 'closed') return '已关闭'
  const pending = steps.find((step) => !step.done)
  return pending ? pending.label : '已完成'
}

function flowProgressOf(steps) {
  return steps.map((step) => step.label + (step.done ? '✓' : '·')).join(' ')
}

function flowStageCounts(rows, stepFn) {
  const map = new Map()
  for (const row of rows) {
    const stage = flowStageOf(stepFn(row), row.status)
    map.set(stage, (map.get(stage) || 0) + 1)
  }
  return [...map.entries()].map(([stage, count]) => [stage, numberText(count)])
}

async function queryOrderFlow(context) {
  const { store, db, keyword, period, limit, args } = context
  const filterPeriod = text(args.period) ? period : ''
  // 页面接口的订单流程服务已经实现完整链路与步骤状态，优先复用它，使 AI 输出与页面一致；
  // 服务尚未就绪或加载失败时退回内置只读汇总，保证工具在任何安装态都可用。
  try {
    const flow = await import('./services/flow.js')
    if (flow && typeof flow.listFlowOrders === 'function' && typeof flow.flowOrderSummary === 'function') {
      return renderFlowOrders(store, flow, keyword, filterPeriod, limit)
    }
  } catch {
    // 静默退回内置汇总
  }
  const sales = salesFlowRows(db, filterPeriod, keyword)
  const purchase = purchaseFlowRows(db, filterPeriod, keyword)
  if (!sales.length && !purchase.length) return noMatch('订单流程', keyword)
  const lines = ['## 订单流程' + (filterPeriod ? ' · ' + filterPeriod : '')]
  if (sales.length) {
    lines.push('', '### 销售履约（' + sales.length + ' 张）', '', '**阶段分布**', '', table(['阶段', '订单数'], flowStageCounts(sales, salesStepsOf)))
    lines.push('', '**最近订单**', '', table(['单号', '日期', '客户', '价税合计', '状态', '当前阶段', '进度'], sales.slice(0, limit).map((row) => {
      const steps = salesStepsOf(row)
      return [row.number, row.date, text(row.party, '-'), money(row.total), statusLabel(row.status), flowStageOf(steps, row.status), flowProgressOf(steps)]
    })))
  } else {
    lines.push('', '销售履约：没有匹配的销售订单。')
  }
  if (purchase.length) {
    lines.push('', '### 采购履约（' + purchase.length + ' 张）', '', '**阶段分布**', '', table(['阶段', '订单数'], flowStageCounts(purchase, purchaseStepsOf)))
    lines.push('', '**最近订单**', '', table(['单号', '日期', '供应商', '价税合计', '状态', '当前阶段', '进度'], purchase.slice(0, limit).map((row) => {
      const steps = purchaseStepsOf(row)
      return [row.number, row.date, text(row.party, '-'), money(row.total), statusLabel(row.status), flowStageOf(steps, row.status), flowProgressOf(steps)]
    })))
  } else {
    lines.push('', '采购履约：没有匹配的采购订单。')
  }
  return lines.join('\n')
}

function flowStepsText(steps) {
  return (Array.isArray(steps) ? steps : []).map((step) => {
    const mark = step.state === 'done' ? '✓' : step.state === 'warning' ? '!' : step.state === 'active' ? '▶' : '·'
    return text(step.label) + mark
  }).join(' ')
}

function renderFlowType(flow, store, type, keyword, filterPeriod, limit, partyLabel, summaryAll) {
  const data = flow.listFlowOrders(store, { type, q: keyword, period: filterPeriod, page: 1, pageSize: limit })
  const rows = Array.isArray(data.rows) ? data.rows : []
  const title = type === 'sales' ? '销售履约' : '采购履约'
  if (!rows.length) {
    return { text: '### ' + title + '\n\n没有匹配的' + (type === 'sales' ? '销售' : '采购') + '订单。', total: Number(data.total) || 0 }
  }
  const lines = []
  if (keyword) {
    lines.push('### ' + title + '（匹配 ' + numberText(data.total) + ' 张）')
    const stageMap = new Map()
    for (const row of rows) {
      const label = text(row.step_label, '全链完成')
      stageMap.set(label, (stageMap.get(label) || 0) + 1)
    }
    lines.push('', '**阶段分布**', '', table(['阶段', '订单数'], [...stageMap.entries()].map(([label, count]) => [label, numberText(count)])))
  } else {
    const summary = (summaryAll && summaryAll[type]) || {}
    lines.push('### ' + title + '（共 ' + numberText(summary.total) + ' 张：待处理 ' + numberText(summary.pending) + '、全链完成 ' + numberText(summary.complete) + '、已关闭 ' + numberText(summary.closed) + '）')
    const stageRows = Object.entries(summary.steps || {}).map(([key, count]) => [FLOW_STEP_LABELS[key] || key, numberText(count)])
    if (stageRows.length) lines.push('', '**阶段待处理**', '', table(['阶段', '待处理'], stageRows))
  }
  lines.push('', '**订单进度**', '', table(['单号', '日期', partyLabel, '价税合计', '状态', '当前阶段', '进度'], rows.map((row) => [
    row.number, row.date, text(row.party_name, '-'), money(row.total), statusLabel(row.status),
    text(row.step_label, '-'), flowStepsText(row.steps),
  ])))
  return { text: lines.join('\n'), total: Number(data.total) || 0 }
}

function renderFlowOrders(store, flow, keyword, filterPeriod, limit) {
  let summaryAll = null
  if (!text(keyword)) {
    try {
      summaryAll = flow.flowOrderSummary(store)
    } catch {
      summaryAll = null
    }
  }
  const sales = renderFlowType(flow, store, 'sales', keyword, filterPeriod, limit, '客户', summaryAll)
  const purchase = renderFlowType(flow, store, 'purchase', keyword, filterPeriod, limit, '供应商', summaryAll)
  if (!sales.total && !purchase.total) return noMatch('订单流程', keyword)
  return ['## 订单流程' + (filterPeriod ? ' · ' + filterPeriod : ''), '', sales.text, '', purchase.text].join('\n')
}

function traceMatchesOf(db, keyword) {
  const name = text(keyword)
  const like = likeOf(name)
  const matches = []
  const seen = new Set()
  const add = (item) => {
    const key = item.type + ':' + item.id
    if (seen.has(key)) return
    seen.add(key)
    matches.push(item)
  }
  const exact = get(db, 'SELECT * FROM materials WHERE barcode = ? OR code = ? ORDER BY CASE WHEN barcode = ? THEN 0 ELSE 1 END LIMIT 1', [name, name, name])
  if (exact) {
    add({ type: 'material', typeLabel: '物料', id: Number(exact.id), number: text(exact.barcode) || text(exact.code), title: text(exact.name), status: text(exact.status) })
  }
  for (const row of all(db, 'SELECT * FROM materials WHERE barcode LIKE ? OR code LIKE ? OR name LIKE ? ORDER BY code LIMIT 6', [like, like, like])) {
    add({ type: 'material', typeLabel: '物料', id: Number(row.id), number: text(row.barcode) || text(row.code), title: text(row.name), status: text(row.status) })
  }
  for (const row of all(db, 'SELECT w.id, w.number, w.status, m.name AS material_name FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id WHERE w.number LIKE ? ORDER BY w.id DESC LIMIT 5', [like])) {
    add({ type: 'work_order', typeLabel: '生产工单', id: Number(row.id), number: text(row.number), title: text(row.material_name), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(c.short_name, c.name, '') AS party FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'sales_order', typeLabel: '销售订单', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(s.short_name, s.name, '') AS party FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'purchase_order', typeLabel: '采购订单', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(c.short_name, c.name, '') AS party FROM sales_outbounds o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'sales_outbound', typeLabel: '销售出库单', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(s.short_name, s.name, '') AS party FROM purchase_inbounds o LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'purchase_inbound', typeLabel: '采购入库单', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(c.short_name, c.name, '') AS party FROM sales_invoices o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'sales_invoice', typeLabel: '销售发票', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(s.short_name, s.name, '') AS party FROM purchase_invoices o LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'purchase_invoice', typeLabel: '采购发票', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(c.short_name, c.name, '') AS party FROM receipts o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'receipt', typeLabel: '收款单', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, "SELECT o.id, o.number, o.status, COALESCE(s.short_name, s.name, '') AS party FROM payments o LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.number LIKE ? ORDER BY o.id DESC LIMIT 5", [like])) {
    add({ type: 'payment', typeLabel: '付款单', id: Number(row.id), number: text(row.number), title: text(row.party), status: text(row.status) })
  }
  for (const row of all(db, 'SELECT id, number, status, summary FROM vouchers WHERE number LIKE ? ORDER BY id DESC LIMIT 5', [like])) {
    add({ type: 'voucher', typeLabel: '凭证', id: Number(row.id), number: text(row.number), title: text(row.summary), status: text(row.status) })
  }
  return matches
}

function traceMaterialOf(context, id) {
  const { db } = context
  const material = get(db, 'SELECT * FROM materials WHERE id = ?', [id])
  if (!material) return ''
  const lines = [
    '',
    '#### 物料 ' + text(material.code) + ' · ' + text(material.name),
    '',
    '- 规格：' + text(material.spec, '-') + '；单位：' + text(material.unit, '-') + '；类别：' + text(material.category, '-'),
    '- 条码：' + text(material.barcode, '-') + '；状态：' + statusLabel(material.status) + '；安全库存：' + numberText(material.safety_stock),
  ]
  const stock = all(db, 'SELECT s.qty, s.avg_cost, s.cost_amount, w.name AS warehouse_name FROM inventory_stock s LEFT JOIN warehouses w ON w.id = s.warehouse_id WHERE s.material_id = ? ORDER BY s.id', [id])
  appendSection(lines, '库存', ['仓库', '数量', '单位成本', '金额'], stock.map((row) => [
    text(row.warehouse_name, '-'), numberText(row.qty), money(row.avg_cost), money(row.cost_amount),
  ]))
  const movements = all(db, 'SELECT m.date, m.type, m.number, m.qty, m.unit_cost, m.amount, w.name AS warehouse_name FROM inventory_movements m LEFT JOIN warehouses w ON w.id = m.warehouse_id WHERE m.material_id = ? ORDER BY m.date DESC, m.id DESC LIMIT 8', [id])
  appendSection(lines, '最近库存流水（8 条）', ['日期', '类型', '单号', '数量', '单位成本', '金额', '仓库'], movements.map((row) => [
    row.date, movementTypeLabel(row.type), text(row.number, '-'), numberText(row.qty), money(row.unit_cost), money(row.amount), text(row.warehouse_name, '-'),
  ]))
  const boms = all(db, 'SELECT code, name, qty, status FROM boms WHERE material_id = ? ORDER BY id DESC LIMIT 5', [id])
  appendSection(lines, '作为成品的 BOM', ['编码', '名称', '产出数量', '状态'], boms.map((row) => [
    row.code, row.name, numberText(row.qty), statusLabel(row.status),
  ]))
  const usedIn = all(db, 'SELECT DISTINCT b.code, b.name FROM bom_lines l JOIN boms b ON b.id = l.bom_id WHERE l.material_id = ? ORDER BY b.code LIMIT 6', [id])
  appendSection(lines, '作为用料的 BOM', ['编码', '名称'], usedIn.map((row) => [row.code, row.name]))
  const workOrders = all(db, 'SELECT number, date, status, qty, completed_qty FROM work_orders WHERE material_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '生产工单', ['工单号', '日期', '状态', '数量', '已完工'], workOrders.map((row) => [
    row.number, row.date, statusLabel(row.status), numberText(row.qty), numberText(row.completed_qty),
  ]))
  const inbounds = all(db, 'SELECT i.number, i.date, i.status, l.qty, l.price FROM purchase_inbound_lines l JOIN purchase_inbounds i ON i.id = l.inbound_id WHERE l.material_id = ? ORDER BY i.id DESC LIMIT 6', [id])
  appendSection(lines, '最近采购入库', ['入库单号', '日期', '状态', '数量', '单价'], inbounds.map((row) => [
    row.number, row.date, statusLabel(row.status), numberText(row.qty), money(row.price),
  ]))
  return lines.join('\n')
}

function traceWorkOrderOf(context, id) {
  const { store, db } = context
  const detail = getWorkOrder(store, id)
  const row = detail.row
  const lines = [
    '',
    '#### 生产工单 ' + row.number,
    '',
    '- 产品：' + text(row.material_code) + ' ' + text(row.material_name) + '；数量 ' + numberText(row.qty) + '；已完工 ' + numberText(row.completed_qty) + '；状态 ' + statusLabel(row.status),
    '- 车间：' + text(row.workshop, '-') + '；BOM：' + text(row.bom_code, '-') + '；计划 ' + text(row.plan_start, '-') + ' ~ ' + text(row.plan_end, '-'),
  ]
  appendSection(lines, '用料', ['物料编码', '名称', '需求数量', '已领数量', '单位成本', '金额'], detail.materials.map((line) => [
    line.code, line.name, numberText(line.required_qty), numberText(line.issued_qty), money(line.unit_cost), money(line.amount),
  ]))
  appendSection(lines, '工序', ['序号', '工序', '工作中心', '计划工时', '实际工时', '状态'], detail.operations.map((operation) => [
    operation.seq, operation.name, operation.work_center, numberText(operation.plan_hours), numberText(operation.actual_hours), statusLabel(operation.status),
  ]))
  const reports = all(db, 'SELECT number, date, good_qty, defect_qty, hours, status FROM mes_reports WHERE work_order_id = ? ORDER BY id DESC LIMIT 8', [id])
  appendSection(lines, 'MES 报工（最近 8 条）', ['报工单号', '日期', '良品', '不良', '工时', '状态'], reports.map((item) => [
    item.number, item.date, numberText(item.good_qty), numberText(item.defect_qty), numberText(item.hours), statusLabel(item.status),
  ]))
  const quality = all(db, 'SELECT defect_type, qty, disposition, status, created_at FROM mes_quality_events WHERE work_order_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '质量事件（最近 6 条）', ['不良类型', '数量', '处置', '状态', '时间'], quality.map((item) => [
    text(item.defect_type, '-'), numberText(item.qty), statusLabel(item.disposition), statusLabel(item.status), text(item.created_at, '-'),
  ]))
  const sources = all(db, "SELECT so.number, so.date, so.status FROM document_links l JOIN sales_orders so ON so.id = l.source_id WHERE l.source_type = 'sales_order' AND l.target_type = 'work_order' AND l.target_id = ?", [id])
  appendSection(lines, '来源销售订单', ['单号', '日期', '状态'], sources.map((item) => [item.number, item.date, statusLabel(item.status)]))
  return lines.join('\n')
}

function traceSalesOrderOf(context, id) {
  const { db } = context
  const detail = getSalesOrder(db, id)
  const row = detail.row
  const lines = [
    '',
    '#### 销售订单 ' + row.number,
    '',
    '- 客户：' + text(row.customer_name) + '；日期：' + row.date + '；状态：' + statusLabel(row.status),
    '- 金额：' + money(row.amount) + '；税额：' + money(row.tax_amount) + '；价税合计：' + money(row.total),
  ]
  appendSection(lines, '订单明细', ['物料编码', '名称', '数量', '单价', '金额', '已出库', '已开票'], detail.lines.map((line) => [
    line.material_code, line.material_name, numberText(line.qty), money(line.price), money(line.amount),
    numberText(line.delivered_qty), numberText(line.invoiced_qty),
  ]))
  const workOrders = all(db, "SELECT w.number, w.date, w.status, w.qty, w.completed_qty FROM document_links l JOIN work_orders w ON w.id = l.target_id WHERE l.source_type = 'sales_order' AND l.source_id = ? AND l.target_type = 'work_order' ORDER BY w.id DESC LIMIT 6", [id])
  appendSection(lines, '下推生产工单', ['工单号', '日期', '状态', '数量', '已完工'], workOrders.map((item) => [
    item.number, item.date, statusLabel(item.status), numberText(item.qty), numberText(item.completed_qty),
  ]))
  const outbounds = all(db, 'SELECT number, date, status, amount FROM sales_outbounds WHERE order_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '销售出库', ['单号', '日期', '状态', '金额'], outbounds.map((item) => [item.number, item.date, statusLabel(item.status), money(item.amount)]))
  const invoices = all(db, 'SELECT number, date, status, total FROM sales_invoices WHERE order_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '销售发票', ['单号', '日期', '状态', '价税合计'], invoices.map((item) => [item.number, item.date, statusLabel(item.status), money(item.total)]))
  const receivables = all(db, 'SELECT r.number, r.date, r.amount, r.balance, r.status FROM receivables r JOIN sales_invoices i ON i.receivable_id = r.id WHERE i.order_id = ? ORDER BY r.id DESC LIMIT 6', [id])
  appendSection(lines, '应收账款', ['单号', '日期', '金额', '未收余额', '状态'], receivables.map((item) => [
    item.number, item.date, money(item.amount), money(item.balance), statusLabel(item.status),
  ]))
  const shipments = all(db, 'SELECT number, date, status, qty, amount, carrier FROM mes_shipments WHERE sales_order_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '发货记录', ['发货单号', '日期', '状态', '数量', '金额', '承运商'], shipments.map((item) => [
    item.number, item.date, statusLabel(item.status), numberText(item.qty), money(item.amount), text(item.carrier, '-'),
  ]))
  return lines.join('\n')
}

function tracePurchaseOrderOf(context, id) {
  const { db } = context
  const detail = getPurchaseOrder(db, id)
  const row = detail.row
  const lines = [
    '',
    '#### 采购订单 ' + row.number,
    '',
    '- 供应商：' + text(row.supplier_name) + '；日期：' + row.date + '；状态：' + statusLabel(row.status),
    '- 金额：' + money(row.amount) + '；税额：' + money(row.tax_amount) + '；价税合计：' + money(row.total),
  ]
  appendSection(lines, '订单明细', ['物料编码', '名称', '数量', '单价', '金额', '已入库', '已开票'], detail.lines.map((line) => [
    line.material_code, line.material_name, numberText(line.qty), money(line.price), money(line.amount),
    numberText(line.received_qty), numberText(line.invoiced_qty),
  ]))
  const inbounds = all(db, 'SELECT number, date, status, amount FROM purchase_inbounds WHERE order_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '采购入库', ['单号', '日期', '状态', '金额'], inbounds.map((item) => [item.number, item.date, statusLabel(item.status), money(item.amount)]))
  const invoices = all(db, 'SELECT number, date, status, total FROM purchase_invoices WHERE order_id = ? ORDER BY id DESC LIMIT 6', [id])
  appendSection(lines, '采购发票', ['单号', '日期', '状态', '价税合计'], invoices.map((item) => [item.number, item.date, statusLabel(item.status), money(item.total)]))
  const payables = all(db, 'SELECT p.number, p.date, p.amount, p.balance, p.status FROM payables p JOIN purchase_invoices i ON i.payable_id = p.id WHERE i.order_id = ? ORDER BY p.id DESC LIMIT 6', [id])
  appendSection(lines, '应付账款', ['单号', '日期', '金额', '未付余额', '状态'], payables.map((item) => [
    item.number, item.date, money(item.amount), money(item.balance), statusLabel(item.status),
  ]))
  return lines.join('\n')
}

function traceDocumentOf(context, type, id) {
  const { db } = context
  const config = TRACE_DOCUMENTS[type]
  if (!config) return ''
  const row = get(db, 'SELECT * FROM ' + config.table + ' WHERE id = ?', [id])
  if (!row) return ''
  const lines = [
    '',
    '#### ' + config.label + ' ' + text(row.number),
    '',
    '- 日期：' + text(row.date, '-') + '；期间：' + text(row.period, '-') + '；状态：' + statusLabel(row.status),
  ]
  if (row.amount !== undefined) lines.push('- 金额：' + money(row.amount))
  if (row.total !== undefined) lines.push('- 价税合计：' + money(row.total))
  if (row.customer_id) {
    const customer = get(db, 'SELECT name FROM customers WHERE id = ?', [Number(row.customer_id)])
    if (customer) lines.push('- 客户：' + text(customer.name))
  }
  if (row.supplier_id) {
    const supplier = get(db, 'SELECT name FROM suppliers WHERE id = ?', [Number(row.supplier_id)])
    if (supplier) lines.push('- 供应商：' + text(supplier.name))
  }
  if (config.lineTable) {
    const lineRows = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name FROM ' + config.lineTable + ' l LEFT JOIN materials m ON m.id = l.material_id WHERE l.' + config.lineKey + ' = ? ORDER BY l.id', [id])
    appendSection(lines, '明细', ['物料编码', '名称', '数量', '单价', '金额'], lineRows.map((item) => [
      text(item.material_code, '-'), text(item.material_name, text(item.name, '-')), numberText(item.qty), money(item.price), money(item.amount),
    ]))
  }
  if (config.allocationTable) {
    const allocationRows = all(db, 'SELECT a.amount, n.number AS target_number FROM ' + config.allocationTable + ' a LEFT JOIN ' + config.allocationJoinTable + ' n ON n.id = a.' + config.allocationJoinKey + ' WHERE a.' + config.allocationKey + ' = ?', [id])
    appendSection(lines, '核销明细', ['核销单据', '核销金额'], allocationRows.map((item) => [
      text(item.target_number, '-'), money(item.amount),
    ]))
  }
  if (config.entryTable) {
    const entries = all(db, 'SELECT * FROM ' + config.entryTable + ' WHERE ' + config.entryKey + ' = ? ORDER BY line_no', [id])
    appendSection(lines, '分录', ['行', '摘要', '科目编码', '科目名称', '借方', '贷方'], entries.map((item) => [
      item.line_no, item.summary, item.account_code, item.account_name, money(item.debit), money(item.credit),
    ]))
  }
  const links = all(db, 'SELECT source_type, source_id, target_type, target_id FROM document_links WHERE (source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?) ORDER BY id', [type, id, type, id])
  const linkRows = links.map((link) => {
    const isSource = text(link.source_type) === type && Number(link.source_id) === id
    const otherType = isSource ? text(link.target_type) : text(link.source_type)
    const otherId = isSource ? Number(link.target_id) : Number(link.source_id)
    const otherLabel = DOCUMENT_TABLES[otherType] ? DOCUMENT_TABLES[otherType].label : otherType
    return [isSource ? '下推至' : '由…生成', otherLabel, documentNumberOf(db, otherType, otherId)]
  })
  appendSection(lines, '单据关联', ['方向', '单据类型', '单号'], linkRows)
  return lines.join('\n')
}

function traceEntityOf(context, match) {
  if (match.type === 'material') return traceMaterialOf(context, match.id)
  if (match.type === 'work_order') return traceWorkOrderOf(context, match.id)
  if (match.type === 'sales_order') return traceSalesOrderOf(context, match.id)
  if (match.type === 'purchase_order') return tracePurchaseOrderOf(context, match.id)
  return traceDocumentOf(context, match.type, match.id)
}

const TRACE_TIMELINE_LIMIT = 24
const TRACE_RELATED_LIMIT = 14

function renderTraceService(db, trace, keyword) {
  const found = trace.traceSearch(db, keyword)
  const matches = Array.isArray(found && found.matches) ? found.matches : []
  if (!matches.length) return '没有找到与「' + keyword + '」匹配的条码、物料或单据号。'
  const lines = [
    '## 追溯 · ' + keyword,
    '',
    '匹配到 ' + matches.length + ' 条记录：',
    '',
    table(['类型', '单号/编码', '名称', '副标题', '状态'], matches.slice(0, 10).map((match) => [
      text(match.type_label, text(match.type)), text(match.number), text(match.title), text(match.subtitle), statusLabel(match.status),
    ])),
  ]
  const primary = matches[0]
  const detail = trace.traceEntity(db, primary.type, primary.id)
  const entity = (detail && detail.entity) || primary
  lines.push('', '### 主记录：' + text(entity.type_label, primary.type) + ' ' + text(entity.number))
  const meta = entity.meta && typeof entity.meta === 'object' ? entity.meta : {}
  const metaLines = []
  if (text(entity.subtitle)) metaLines.push('- 摘要：' + text(entity.subtitle))
  for (const [key, value] of Object.entries(meta)) metaLines.push('- ' + key + '：' + String(value))
  if (metaLines.length) lines.push('', ...metaLines)
  const summary = (detail && detail.summary) || {}
  if (Object.keys(summary).length) {
    lines.push('', '#### 汇总', '', table(['指标', '数值'], Object.entries(summary).map(([key, value]) => [key, String(value)])))
  }
  const timeline = Array.isArray(detail && detail.timeline) ? detail.timeline : []
  if (timeline.length) {
    appendSection(lines, '时间线（共 ' + timeline.length + ' 条）', ['时间', '事项', '单号', '状态', '说明'], timeline.slice(0, TRACE_TIMELINE_LIMIT).map((item) => [
      text(item.at), text(item.title), text(item.number, '-'), statusLabel(item.status), text(item.description, '-'),
    ]))
  }
  const related = Array.isArray(detail && detail.related) ? detail.related : []
  if (related.length) {
    appendSection(lines, '关联单据（共 ' + related.length + ' 条）', ['类型', '单号', '名称', '副标题', '状态'], related.slice(0, TRACE_RELATED_LIMIT).map((item) => [
      text(item.type_label, text(item.type)), text(item.number), text(item.title), text(item.subtitle, '-'), statusLabel(item.status),
    ]))
  }
  return lines.join('\n')
}

async function queryTrace(context) {
  const { db, keyword } = context
  const name = text(keyword)
  if (!name) throw new Error('trace 追溯需要提供 keyword（物料条码、物料编码或单据号）。')
  // 轨迹服务覆盖物料/工单/订单/单据/凭证全链路，优先复用；不可用时退回内置追溯。
  try {
    const trace = await import('./services/trace.js')
    if (trace && typeof trace.traceSearch === 'function' && typeof trace.traceEntity === 'function') {
      return renderTraceService(db, trace, name)
    }
  } catch {
    // 静默退回内置追溯
  }
  const matches = traceMatchesOf(db, name)
  if (!matches.length) return '没有找到与「' + name + '」匹配的条码、物料或单据号。'
  const lines = [
    '## 追溯 · ' + name,
    '',
    '匹配到 ' + matches.length + ' 条记录：',
    '',
    table(['类型', '单号/编码', '名称', '状态'], matches.slice(0, 10).map((match) => [
      match.typeLabel, match.number, match.title, statusLabel(match.status),
    ])),
    '',
    '### 主记录：' + matches[0].typeLabel + ' ' + matches[0].number,
    traceEntityOf(context, matches[0]),
  ]
  return lines.join('\n')
}

function requirePayloadId(payload, label) {
  const id = int(payload && payload.id)
  if (!id || id < 1) throw new Error('缺少' + label + ' ID（payload.id）。')
  return id
}

function doneText(label, number, status, extra) {
  const parts = ['已完成：' + label + ' ' + text(number), '状态：' + statusLabel(status)]
  if (text(extra)) parts.push(text(extra))
  return parts.join('；')
}

const MANAGE_HANDLERS = {
  create_sales_order: {
    label: '创建销售订单',
    permission: 'business.write',
    run({ db, payload }) {
      const detail = saveSalesOrder(db, payload)
      const row = detail.row
      return doneText('销售订单', row.number, row.status, '客户 ' + text(row.customer_name) + '，价税合计 ' + money(row.total) + '，ID ' + row.id)
    },
  },
  confirm_sales_order: {
    label: '确认销售订单',
    permission: 'business.write',
    run({ db, payload }) {
      const result = confirmSalesOrder(db, requirePayloadId(payload, '销售订单'))
      const row = result.row
      return doneText('销售订单确认', row.number, row.status, '客户 ' + text(row.customer_name) + '，价税合计 ' + money(row.total))
    },
  },
  close_sales_order: {
    label: '关闭销售订单',
    permission: 'business.write',
    run({ db, payload }) {
      const result = closeSalesOrder(db, requirePayloadId(payload, '销售订单'))
      const row = result.row
      return doneText('销售订单关闭', row.number, row.status)
    },
  },
  create_purchase_order: {
    label: '创建采购订单',
    permission: 'business.write',
    run({ db, payload }) {
      const detail = savePurchaseOrder(db, payload)
      const row = detail.row
      return doneText('采购订单', row.number, row.status, '供应商 ' + text(row.supplier_name) + '，价税合计 ' + money(row.total) + '，ID ' + row.id)
    },
  },
  confirm_purchase_order: {
    label: '确认采购订单',
    permission: 'business.write',
    run({ db, payload }) {
      const result = confirmPurchaseOrder(db, requirePayloadId(payload, '采购订单'))
      const row = result.row
      return doneText('采购订单确认', row.number, row.status, '供应商 ' + text(row.supplier_name) + '，价税合计 ' + money(row.total))
    },
  },
  close_purchase_order: {
    label: '关闭采购订单',
    permission: 'business.write',
    run({ db, payload }) {
      const result = closePurchaseOrder(db, requirePayloadId(payload, '采购订单'))
      const row = result.row
      return doneText('采购订单关闭', row.number, row.status)
    },
  },
  create_work_order: {
    label: '创建生产工单',
    permission: 'business.write',
    run({ store, payload }) {
      const detail = saveWorkOrder(store, payload)
      const row = detail.row
      return doneText('生产工单', row.number, row.status, '产品 ' + text(row.material_name) + '，数量 ' + numberText(row.qty) + '，ID ' + row.id)
    },
  },
  release_work_order: {
    label: '下达生产工单',
    permission: 'business.write',
    run({ store, payload }) {
      const detail = releaseWorkOrder(store, requirePayloadId(payload, '生产工单'), payload)
      const row = detail.row
      return doneText('生产工单下达', row.number, row.status, '产品 ' + text(row.material_name) + '，数量 ' + numberText(row.qty))
    },
  },
  complete_work_order: {
    label: '生产工单完工',
    permission: 'business.write',
    run({ store, db, payload }) {
      const id = requirePayloadId(payload, '生产工单')
      const current = get(db, 'SELECT qty, completed_qty FROM work_orders WHERE id = ?', [id])
      if (!current) throw new Error('生产工单不存在。')
      const body = { ...payload }
      if (body.qty === undefined || body.qty === null || body.qty === '') {
        body.qty = round2(Number(current.qty) - Number(current.completed_qty))
      }
      const detail = completeWorkOrder(store, id, body)
      const row = detail.row
      return doneText('生产工单完工', row.number, row.status, '本次完工 ' + numberText(detail.completion.qty) + '，完工入库金额 ' + money(detail.completion.amount) + '，ID ' + row.id)
    },
  },
  mes_report: {
    label: 'MES 报工',
    permission: 'business.write',
    run({ store, db, payload }) {
      const body = { ...payload }
      const workOrderId = int(body.work_order_id)
      if (!workOrderId) throw new Error('缺少工单 ID（payload.work_order_id）。')
      if (!int(body.operation_id)) {
        const operation = get(db, "SELECT id FROM work_order_operations WHERE work_order_id = ? AND status <> 'done' ORDER BY seq, id LIMIT 1", [workOrderId])
        if (!operation) throw new Error('该工单没有待报工工序。')
        body.operation_id = Number(operation.id)
      }
      const result = mesSaveReport(store, body)
      const report = result.report || {}
      return doneText('MES 报工', report.number, report.status, '工单 ' + text(report.work_order_number) + '，良品 ' + numberText(report.good_qty) + '，不良 ' + numberText(report.defect_qty) + '，材料成本 ' + money(result.materialCost) + (result.voucher_id ? '，材料凭证 ID ' + result.voucher_id : ''))
    },
  },
  audit_voucher: {
    label: '审核凭证',
    permission: 'accounting.write',
    run({ db, payload }) {
      const voucher = auditVoucher(db, requirePayloadId(payload, '凭证'), text(payload.auditor))
      return doneText('凭证审核', voucher.number, voucher.status, '摘要 ' + text(voucher.summary) + '，ID ' + voucher.id)
    },
  },
  post_voucher: {
    label: '凭证记账',
    permission: 'accounting.write',
    run({ db, payload }) {
      const voucher = postVoucher(db, requirePayloadId(payload, '凭证'))
      return doneText('凭证记账', voucher.number, voucher.status, '摘要 ' + text(voucher.summary) + '，ID ' + voucher.id)
    },
  },
  create_sales_outbound: {
    label: '创建销售出库单',
    permission: 'business.write',
    run({ db, payload }) {
      const detail = saveSalesOutbound(db, payload)
      const row = detail.row
      return doneText('销售出库单', row.number, row.status, '客户 ' + text(row.customer_name) + '，金额 ' + money(row.amount) + '，ID ' + row.id)
    },
  },
  post_sales_outbound: {
    label: '销售出库过账',
    permission: 'business.write',
    run({ db, payload }) {
      const detail = postSalesOutbound(db, requirePayloadId(payload, '销售出库单'))
      const row = detail.row
      return doneText('销售出库过账', row.number, row.status, '成本 ' + money(row.cost_amount) + (detail.voucher ? '，凭证 ' + detail.voucher.number : ''))
    },
  },
  create_purchase_inbound: {
    label: '创建采购入库单',
    permission: 'business.write',
    run({ db, payload }) {
      const detail = savePurchaseInbound(db, payload)
      const row = detail.row
      return doneText('采购入库单', row.number, row.status, '供应商 ' + text(row.supplier_name) + '，金额 ' + money(row.amount) + '，ID ' + row.id)
    },
  },
  post_purchase_inbound: {
    label: '采购入库过账',
    permission: 'business.write',
    run({ db, payload }) {
      const detail = postPurchaseInbound(db, requirePayloadId(payload, '采购入库单'))
      const row = detail.row
      return doneText('采购入库过账', row.number, row.status, '金额 ' + money(row.amount) + (detail.voucher ? '，凭证 ' + detail.voucher.number : ''))
    },
  },
  create_shipment: {
    label: '登记发货',
    permission: 'business.write',
    run({ store, payload }) {
      const result = mesSaveShipment(store, payload)
      const row = result.row
      return doneText('发货单', row.number, row.status, '客户 ' + text(row.customer_name) + '，数量 ' + numberText(row.qty) + '，金额 ' + money(row.amount))
    },
  },
  create_journal_voucher: {
    label: '创建记账凭证',
    permission: 'accounting.write',
    run({ db, payload }) {
      const voucher = createVoucher(db, payload)
      return doneText('记账凭证', voucher.number, voucher.status, '摘要 ' + text(voucher.summary) + '，ID ' + voucher.id)
    },
  },
}

const QUERY_HANDLERS = {
  overview: queryOverview,
  customers: queryCustomers,
  suppliers: querySuppliers,
  materials: queryMaterials,
  stock: queryStock,
  receivables: queryReceivables,
  payables: queryPayables,
  sales_orders: querySalesOrders,
  purchase_orders: queryPurchaseOrders,
  work_orders: queryWorkOrders,
  vouchers: queryVouchers,
  trial_balance: queryTrialBalance,
  balance_sheet: queryBalanceSheet,
  income_statement: queryIncomeStatement,
  cash_flow: queryCashFlow,
  mes_dashboard: queryMesDashboard,
  mes_quality: queryMesQuality,
  mes_payroll: queryMesPayroll,
  order_flow: queryOrderFlow,
  trace: queryTrace,
}

const QUERY_DEFINITION = {
  name: 'erp_query',
  description: '查询本地 ERP 账套（金蝶风格：财务会计、供应链、生产制造与 MES）并返回 Markdown 摘要，只读不写。resource 决定查询对象：先用 overview 了解公司经营概况，再按需查具体单据、报表或追溯链路；金额已格式化，查无数据会明确说明。',
  parameters: {
    type: 'object',
    properties: {
      resource: {
        type: 'string',
        enum: Object.keys(QUERY_HANDLERS),
        description: '查询资源：overview 经营概览、customers 客户、suppliers 供应商、materials 物料、stock 库存、receivables 应收、payables 应付、sales_orders 销售订单、purchase_orders 采购订单、work_orders 生产工单、vouchers 凭证、trial_balance 试算平衡、balance_sheet 资产负债表、income_statement 利润表、cash_flow 现金流量表、mes_dashboard 车间看板、mes_quality 质量事件、mes_payroll 计件工资、order_flow 订单流程、trace 条码/单据追溯。',
      },
      keyword: { type: 'string', description: '关键字：单号、物料编码/条码、客户或供应商名称等；trace 资源必填，其余资源可选。' },
      id: { type: 'number', description: '单据 ID；sales_orders / purchase_orders / work_orders / vouchers 传入时返回单据详情与明细。' },
      period: { type: 'string', description: '会计期间 YYYY-MM，缺省取公司当前期间；订单类资源不传则不过滤期间。' },
      limit: { type: 'number', description: '返回条数上限，默认 10，最大 50。' },
    },
    required: ['resource'],
    additionalProperties: false,
  },
}

const MANAGE_DEFINITION = {
  name: 'erp_manage',
  description: '执行 ERP 写入动作并返回单号与状态：创建/确认/关闭销售与采购订单、下达与完工生产工单、MES 报工、审核与记账凭证、销售出库、采购入库、登记发货、创建手工凭证。写入由既有业务服务校验会计期间、库存与勾稽关系；不提供删除、反结账等危险操作。失败抛中文原因。',
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: Object.keys(MANAGE_HANDLERS),
        description: '写入动作。',
      },
      payload: {
        type: 'object',
        description: '动作参数对象。常用字段：id（确认/关闭/过账类动作必填）、date（YYYY-MM-DD）、customer_id、supplier_id、material_id、warehouse_id、sales_order_id、work_order_id、operation_id、qty、good_qty、defect_qty、price、tax_rate、lines（明细数组）、entries（凭证分录数组，含 account_code/summary/debit/credit）。字段与对应业务单据接口一致。',
      },
    },
    required: ['action', 'payload'],
    additionalProperties: false,
  },
}

async function runQuery(store, args) {
  const input = args && typeof args === 'object' ? args : {}
  const resource = text(input.resource).toLowerCase()
  const handler = QUERY_HANDLERS[resource]
  if (!handler) {
    throw new Error('不支持的查询资源：' + (resource || '（空）') + '。可用资源：' + Object.keys(QUERY_HANDLERS).join('、') + '。')
  }
  const db = requireDb(store)
  const context = {
    store,
    db,
    args: input,
    resource,
    keyword: text(input.keyword),
    id: int(input.id),
    period: resolvePeriod(db, input.period),
    limit: resolveLimit(input.limit),
  }
  return truncate(await handler(context))
}

function runManage(store, args, logger) {
  const input = args && typeof args === 'object' ? args : {}
  const action = text(input.action)
  const item = MANAGE_HANDLERS[action]
  if (!item) {
    throw new Error('不支持的写入动作：' + (action || '（空）') + '。可用动作：' + Object.keys(MANAGE_HANDLERS).join('、') + '。')
  }
  const db = requireDb(store)
  const payload = input.payload && typeof input.payload === 'object' ? input.payload : {}
  const permission = text(item.permission, 'business.write')
  if (!store.hasPermission(permission)) {
    throw new Error('当前操作员无「' + store.permissionLabel(permission) + '」权限')
  }
  try {
    const output = item.run({ store, db, payload })
    try {
      const operator = store.currentUser()
      // 审计默认 actor 取当前操作员；detail 保留动作与来源，便于和手工写入区分
      store.audit('ai.manage', 'erp_manage', '', JSON.stringify({ action, label: item.label, operator: operator.display_name, via: 'ai' }))
    } catch {
      // 审计写入失败不阻塞工具返回
    }
    if (logger && typeof logger.info === 'function') logger.info('ERP AI 工具写入：' + action + ' · ' + output)
    return output
  } catch (error) {
    const message = error && error.message ? String(error.message) : String(error)
    throw new Error(item.label + '失败：' + message)
  }
}

async function runTool(work) {
  const started = Date.now()
  const output = await work()
  return { ok: true, output: String(output === null || output === undefined ? '' : output), durationMs: Date.now() - started }
}

/**
 * 注册 ERP 对话工具；宿主未提供 ctx.tools 时安全跳过。
 * 返回注销函数数组，交给 host/index.js 统一清理。
 */
export function registerErpTools({ store, ctx, logger } = {}) {
  const disposers = []
  const log = loggerOf(logger)
  if (!ctx || !ctx.tools || typeof ctx.tools.register !== 'function') {
    log.warn('宿主未提供工具注册接口，ERP AI 工具未注册。')
    return disposers
  }
  const items = [
    { definition: QUERY_DEFINITION, run: async (args) => runTool(() => runQuery(store, args)) },
    { definition: MANAGE_DEFINITION, run: async (args) => runTool(() => runManage(store, args, log)) },
  ]
  for (const item of items) {
    try {
      const dispose = ctx.tools.register({ definition: item.definition, run: item.run })
      disposers.push(typeof dispose === 'function' ? dispose : () => undefined)
      log.info('ERP AI 工具已注册：' + item.definition.name)
    } catch (error) {
      log.warn('ERP AI 工具注册失败：' + item.definition.name + ' ' + String(error))
    }
  }
  return disposers
}

export default { registerErpTools }



