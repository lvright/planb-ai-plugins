/**
 * 应收应付服务：往来单据、收付款核销、账龄分析与往来对账单。
 *
 * 单据金额一律按价税合计入账，税额从含税金额中拆出；应收余额 balance 与
 * received_amount、应付余额 balance 与 paid_amount 由核销动作维护。
 * 过账统一通过 postAutoVoucher 生成凭证，保证往来余额与总账 1122/2202 同步；
 * 反审核先回滚业务余额，再删除自动凭证，且只允许在未结账期间操作。
 */
import {
  addDays, all, daysBetween, get, int, nowStamp, periodOfDate, periodStart,
  round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen, postAutoVoucher, removeAutoVouchers } from './voucher.js'

function param(query, name) {
  if (!query) return ''
  if (typeof query.get === 'function') {
    const value = query.get(name)
    return value === null || value === undefined ? '' : String(value)
  }
  const value = query[name]
  return value === null || value === undefined ? '' : String(value)
}

/** 读取整数参数：空串视为未传，避免 Number('') = 0 把默认分页压成每页 1 条。 */
function intParam(query, name, fallback) {
  const raw = param(query, name)
  return raw === '' ? fallback : int(raw, fallback)
}

function pagerOf(query) {
  const page = Math.max(1, intParam(query, 'page', 1))
  const pageSize = Math.min(500, Math.max(1, intParam(query, 'pageSize', 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function dateOf(value, fallback) {
  const date = text(value, fallback || today())
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('日期格式必须是 YYYY-MM-DD。')
  const probe = new Date(date + 'T00:00:00')
  if (Number.isNaN(probe.getTime())) throw new Error('日期不合法：' + date)
  return date
}

/** 从含税金额中拆出税额：优先用前端传入的税额，否则按税率换算。 */
function taxOf(amount, taxRate, taxAmount) {
  const total = round2(amount)
  if (taxAmount !== undefined && taxAmount !== null && String(taxAmount).trim() !== '') {
    const value = round2(taxAmount)
    if (value < 0 || value >= total) throw new Error('税额必须大于等于 0 且小于价税合计金额。')
    return value
  }
  const rate = taxRate === undefined || taxRate === null || taxRate === '' ? 13 : Number(taxRate)
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error('税率必须在 0 到 100 之间。')
  return round2(total * rate / (100 + rate))
}

/** 按表和期间生成业务单号，避免与演示数据里已有的单号冲突。 */
function nextDocNumber(db, table, prefix, period) {
  const head = prefix + '-' + text(period).replace('-', '') + '-'
  const rows = all(db, 'SELECT number FROM ' + table + ' WHERE number LIKE ?', [head + '%'])
  let max = 0
  for (const row of rows) {
    const value = int(String(row.number).slice(head.length), 0)
    if (value > max) max = value
  }
  return head + String(max + 1).padStart(4, '0')
}

function docStatus(paid, balance) {
  if (balance <= 0.004) return 'settled'
  if (paid > 0.004) return 'partial'
  return 'open'
}

function cashAccountOf(db, bankAccountId, settlementMethod) {
  if (/现金/.test(text(settlementMethod))) return '1001'
  const id = int(bankAccountId)
  if (id) {
    const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [id])
    if (bank && text(bank.account_code)) return text(bank.account_code)
  }
  return '100201'
}

const AR_DOC = {
  table: 'receivables',
  partnerTable: 'customers',
  partnerColumn: 'customer_id',
  partnerKey: 'customer',
  partnerNameField: 'customer_name',
  partnerShortField: 'customer_short_name',
  partnerCodeField: 'customer_code',
  paidColumn: 'received_amount',
  paidKey: 'received',
  label: '应收单',
  kind: 'ar',
  search: ['x.number', 'p.name', 'p.short_name', 'x.remark'],
}

const AP_DOC = {
  table: 'payables',
  partnerTable: 'suppliers',
  partnerColumn: 'supplier_id',
  partnerKey: 'supplier',
  partnerNameField: 'supplier_name',
  partnerShortField: 'supplier_short_name',
  partnerCodeField: 'supplier_code',
  paidColumn: 'paid_amount',
  paidKey: 'paid',
  label: '应付单',
  kind: 'ap',
  search: ['x.number', 'p.name', 'p.short_name', 'x.remark'],
}

function docWhere(query, config) {
  const clauses = []
  const params = []
  const q = text(param(query, 'q'))
  if (q) {
    clauses.push('(' + config.search.map((column) => column + ' LIKE ?').join(' OR ') + ')')
    for (let index = 0; index < config.search.length; index += 1) params.push('%' + q + '%')
  }
  const partnerId = int(param(query, 'customerId') || param(query, 'supplierId'))
  if (partnerId) {
    clauses.push('x.' + config.partnerColumn + ' = ?')
    params.push(partnerId)
  }
  const status = text(param(query, 'status'))
  if (status === 'overdue') {
    clauses.push("x.balance > 0.004 AND x.due_date <> '' AND x.due_date < ?")
    params.push(today())
  } else if (status) {
    clauses.push('x.status = ?')
    params.push(status)
  }
  const from = text(param(query, 'from'))
  if (from) { clauses.push('x.date >= ?'); params.push(from) }
  const to = text(param(query, 'to'))
  if (to) { clauses.push('x.date <= ?'); params.push(to) }
  const period = text(param(query, 'period'))
  if (period) { clauses.push('x.period = ?'); params.push(period) }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

function listDocs(store, query, config) {
  const db = store.requireDb()
  const pager = pagerOf(query)
  const { where, params } = docWhere(query, config)
  const join = ' LEFT JOIN ' + config.partnerTable + ' p ON p.id = x.' + config.partnerColumn
  const rows = all(db, 'SELECT x.*, p.name AS ' + config.partnerNameField + ', p.short_name AS '
    + config.partnerShortField + ', p.code AS ' + config.partnerCodeField
    + ' FROM ' + config.table + ' x' + join + where
    + ' ORDER BY x.date DESC, x.id DESC LIMIT ? OFFSET ?', [...params, pager.pageSize, pager.offset])
  const day = today()
  for (const row of rows) {
    row.overdue_days = row.balance > 0.004 && text(row.due_date) ? Math.max(0, daysBetween(row.due_date, day)) : 0
    row.is_overdue = row.overdue_days > 0
  }
  const countRow = get(db, 'SELECT COUNT(*) AS n FROM ' + config.table + ' x' + join + where, params)
  const sumRow = get(db, 'SELECT COALESCE(SUM(x.amount), 0) AS amount, COALESCE(SUM(x.' + config.paidColumn
    + '), 0) AS paid, COALESCE(SUM(x.balance), 0) AS balance, COALESCE(SUM(CASE WHEN x.balance > 0.004'
    + " AND x.due_date <> '' AND x.due_date < ? THEN x.balance ELSE 0 END), 0) AS overdue"
    + ' FROM ' + config.table + ' x' + join + where, [day, ...params])
  const summary = {
    amount: round2(sumRow ? sumRow.amount : 0),
    balance: round2(sumRow ? sumRow.balance : 0),
    overdue: round2(sumRow ? sumRow.overdue : 0),
  }
  summary[config.paidKey] = round2(sumRow ? sumRow.paid : 0)
  return {
    rows,
    total: countRow ? Number(countRow.n) : 0,
    page: pager.page,
    pageSize: pager.pageSize,
    summary,
  }
}

function getDoc(store, id, config) {
  const db = store.requireDb()
  const row = get(db, 'SELECT x.*, p.name AS ' + config.partnerNameField + ', p.short_name AS '
    + config.partnerShortField + ', p.code AS ' + config.partnerCodeField
    + ' FROM ' + config.table + ' x LEFT JOIN ' + config.partnerTable + ' p ON p.id = x.' + config.partnerColumn
    + ' WHERE x.id = ?', [int(id)])
  if (!row) throw new Error(config.label + '不存在。')
  const partner = get(db, 'SELECT * FROM ' + config.partnerTable + ' WHERE id = ?', [row[config.partnerColumn]])
  return { row, [config.partnerKey]: partner }
}

export function listReceivables(store, query) {
  return listDocs(store, query, AR_DOC)
}

export function getReceivable(store, id) {
  const detail = getDoc(store, id, AR_DOC)
  const db = store.requireDb()
  // 附带未过账收款草稿的占用金额，页面据此隐藏重复的登记收款入口
  const draft = get(db, `SELECT COUNT(*) AS n, COALESCE(SUM(a.amount), 0) AS amount
    FROM receipt_allocations a JOIN receipts r ON r.id = a.receipt_id
    WHERE a.receivable_id = ? AND r.status = 'draft'`, [Number(detail.row.id)])
  return {
    ...detail,
    open_draft_count: draft ? Number(draft.n) || 0 : 0,
    open_draft_amount: round2(draft ? draft.amount : 0),
  }
}

export function listPayables(store, query) {
  return listDocs(store, query, AP_DOC)
}

export function getPayable(store, id) {
  const detail = getDoc(store, id, AP_DOC)
  const db = store.requireDb()
  // 附带未过账付款草稿的占用金额，页面据此隐藏重复的登记付款入口
  const draft = get(db, `SELECT COUNT(*) AS n, COALESCE(SUM(a.amount), 0) AS amount
    FROM payment_allocations a JOIN payments p ON p.id = a.payment_id
    WHERE a.payable_id = ? AND p.status = 'draft'`, [Number(detail.row.id)])
  return {
    ...detail,
    open_draft_count: draft ? Number(draft.n) || 0 : 0,
    open_draft_amount: round2(draft ? draft.amount : 0),
  }
}

/** 手工应收单：按价税合计入账，同时确认收入与销项税。 */
export function createReceivable(store, input = {}) {
  const db = store.requireDb()
  const customerId = int(input.customer_id)
  if (!customerId) throw new Error('请选择客户。')
  const customer = get(db, 'SELECT * FROM customers WHERE id = ?', [customerId])
  if (!customer) throw new Error('客户不存在。')
  if (customer.status !== 'active') throw new Error('客户已停用，请先启用后再开单。')
  const date = dateOf(input.date)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const amount = round2(input.amount)
  if (amount <= 0) throw new Error('应收金额必须大于 0。')
  const taxAmount = taxOf(amount, input.tax_rate, input.tax_amount)
  const net = round2(amount - taxAmount)
  const dueDate = text(input.due_date) ? dateOf(input.due_date) : addDays(date, int(customer.credit_days, 30) || 30)
  if (dueDate < date) throw new Error('到期日不能早于单据日期。')
  const number = nextDocNumber(db, 'receivables', 'AR', period)
  const result = run(db, `INSERT INTO receivables
    (number, date, period, customer_id, source_type, source_id, currency, amount, tax_amount,
     received_amount, balance, due_date, status, salesman, remark, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    number, date, period, customerId, 'manual', null, 'CNY', amount, taxAmount,
    0, amount, dueDate, 'open', text(input.salesman, customer.salesman), text(input.remark), nowStamp(),
  ])
  const id = Number(result.lastInsertRowid)
  const entries = [{ account_code: '1122', debit: amount, summary: '应收 ' + (customer.short_name || customer.name), customer_id: customerId }]
  if (net > 0.004) entries.push({ account_code: '6001', credit: net, summary: '销售收入' })
  if (taxAmount > 0.004) entries.push({ account_code: '22210102', credit: taxAmount, summary: '销项税额' })
  try {
    postAutoVoucher(db, {
      date, type_code: '转', summary: '手工应收单 ' + number,
      source: 'sales', source_id: 'receivable:' + id, entries,
    })
  } catch (error) {
    run(db, 'DELETE FROM receivables WHERE id = ?', [id])
    throw error
  }
  store.audit('ar.create', 'receivable', String(id), JSON.stringify({ number, amount, taxAmount }))
  return getDoc(store, id, AR_DOC)
}

/** 手工应付单：按价税合计入账，借方为存货或费用科目。 */
export function createPayable(store, input = {}) {
  const db = store.requireDb()
  const supplierId = int(input.supplier_id)
  if (!supplierId) throw new Error('请选择供应商。')
  const supplier = get(db, 'SELECT * FROM suppliers WHERE id = ?', [supplierId])
  if (!supplier) throw new Error('供应商不存在。')
  if (supplier.status !== 'active') throw new Error('供应商已停用，请先启用后再开单。')
  const date = dateOf(input.date)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const amount = round2(input.amount)
  if (amount <= 0) throw new Error('应付金额必须大于 0。')
  const taxAmount = taxOf(amount, input.tax_rate, input.tax_amount)
  const net = round2(amount - taxAmount)
  const dueDate = text(input.due_date) ? dateOf(input.due_date) : addDays(date, int(supplier.payment_days, 30) || 30)
  if (dueDate < date) throw new Error('到期日不能早于单据日期。')
  const debitAccount = text(input.account_code, '1403')
  const number = nextDocNumber(db, 'payables', 'AP', period)
  const result = run(db, `INSERT INTO payables
    (number, date, period, supplier_id, source_type, source_id, currency, amount, tax_amount,
     paid_amount, balance, due_date, status, buyer, remark, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    number, date, period, supplierId, 'manual', null, 'CNY', amount, taxAmount,
    0, amount, dueDate, 'open', text(input.buyer, supplier.buyer), text(input.remark), nowStamp(),
  ])
  const id = Number(result.lastInsertRowid)
  const entries = []
  if (net > 0.004) entries.push({ account_code: debitAccount, debit: net, summary: '采购 ' + (supplier.short_name || supplier.name) })
  if (taxAmount > 0.004) entries.push({ account_code: '22210101', debit: taxAmount, summary: '进项税额' })
  entries.push({ account_code: '2202', credit: amount, summary: '应付 ' + (supplier.short_name || supplier.name) })
  try {
    postAutoVoucher(db, {
      date, type_code: '转', summary: '手工应付单 ' + number,
      source: 'purchase', source_id: 'payable:' + id, entries,
    })
  } catch (error) {
    run(db, 'DELETE FROM payables WHERE id = ?', [id])
    throw error
  }
  store.audit('ap.create', 'payable', String(id), JSON.stringify({ number, amount, taxAmount }))
  return getDoc(store, id, AP_DOC)
}

function normalizeAllocations(db, list, options) {
  const items = Array.isArray(list) ? list : []
  const merged = new Map()
  for (const raw of items) {
    const source = raw && typeof raw === 'object' ? raw : {}
    const docId = int(source.receivable_id !== undefined ? source.receivable_id : (source.payable_id !== undefined ? source.payable_id : source.id))
    const value = round2(source.amount)
    if (!docId) throw new Error('核销单据不能为空。')
    if (value <= 0) throw new Error('核销金额必须大于 0。')
    merged.set(docId, round2((merged.get(docId) || 0) + value))
  }
  const result = []
  let total = 0
  for (const [docId, value] of merged.entries()) {
    const doc = get(db, 'SELECT * FROM ' + options.table + ' WHERE id = ?', [docId])
    if (!doc) throw new Error('核销的' + options.label + '不存在。')
    if (Number(doc[options.partnerColumn]) !== Number(options.partnerId)) throw new Error('核销单据与往来单位不一致。')
    if (value > round2(doc.balance) + 0.004) throw new Error('核销金额超过' + options.label + '余额：' + doc.number)
    total = round2(total + value)
    result.push({ id: docId, amount: value, number: doc.number })
  }
  if (total > round2(options.amount) + 0.004) throw new Error('核销金额合计不能大于本次' + options.action + '金额。')
  return result
}

function receiptRow(db, id) {
  return get(db, `SELECT r.*, c.name AS customer_name, c.short_name AS customer_short_name, c.code AS customer_code,
    b.name AS bank_account_name, b.account_no AS bank_account_no
    FROM receipts r LEFT JOIN customers c ON c.id = r.customer_id
    LEFT JOIN bank_accounts b ON b.id = r.bank_account_id WHERE r.id = ?`, [int(id)])
}

function paymentRow(db, id) {
  return get(db, `SELECT p.*, s.name AS supplier_name, s.short_name AS supplier_short_name, s.code AS supplier_code,
    b.name AS bank_account_name, b.account_no AS bank_account_no
    FROM payments p LEFT JOIN suppliers s ON s.id = p.supplier_id
    LEFT JOIN bank_accounts b ON b.id = p.bank_account_id WHERE p.id = ?`, [int(id)])
}

function listVouchers(store, query, options) {
  const db = store.requireDb()
  const pager = pagerOf(query)
  const clauses = []
  const params = []
  const q = text(param(query, 'q'))
  if (q) {
    clauses.push('(' + options.search.map((column) => column + ' LIKE ?').join(' OR ') + ')')
    for (let index = 0; index < options.search.length; index += 1) params.push('%' + q + '%')
  }
  const partnerId = int(param(query, 'customerId') || param(query, 'supplierId'))
  if (partnerId) { clauses.push('d.' + options.partnerColumn + ' = ?'); params.push(partnerId) }
  const status = text(param(query, 'status'))
  if (status) { clauses.push('d.status = ?'); params.push(status) }
  const from = text(param(query, 'from'))
  if (from) { clauses.push('d.date >= ?'); params.push(from) }
  const to = text(param(query, 'to'))
  if (to) { clauses.push('d.date <= ?'); params.push(to) }
  const period = text(param(query, 'period'))
  if (period) { clauses.push('d.period = ?'); params.push(period) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const fromSql = ' FROM ' + options.table + ' d LEFT JOIN ' + options.partnerTable + ' p ON p.id = d.' + options.partnerColumn
  const rows = all(db, 'SELECT d.*, p.name AS ' + options.partnerNameField + ', p.short_name AS ' + options.partnerShortField
    + fromSql + where + ' ORDER BY d.date DESC, d.id DESC LIMIT ? OFFSET ?', [...params, pager.pageSize, pager.offset])
  const countRow = get(db, 'SELECT COUNT(*) AS n' + fromSql + where, params)
  const sumRow = get(db, 'SELECT COALESCE(SUM(d.amount), 0) AS amount, COALESCE(SUM(d.allocated_amount), 0) AS allocated'
    + fromSql + where, params)
  return {
    rows,
    total: countRow ? Number(countRow.n) : 0,
    page: pager.page,
    pageSize: pager.pageSize,
    summary: { amount: round2(sumRow ? sumRow.amount : 0), allocated: round2(sumRow ? sumRow.allocated : 0) },
  }
}

const RECEIPT_OPTIONS = {
  table: 'receipts',
  partnerTable: 'customers',
  partnerColumn: 'customer_id',
  partnerNameField: 'customer_name',
  partnerShortField: 'customer_short_name',
  search: ['d.number', 'p.name', 'p.short_name', 'd.remark'],
}

const PAYMENT_OPTIONS = {
  table: 'payments',
  partnerTable: 'suppliers',
  partnerColumn: 'supplier_id',
  partnerNameField: 'supplier_name',
  partnerShortField: 'supplier_short_name',
  search: ['d.number', 'p.name', 'p.short_name', 'd.remark'],
}

export function listReceipts(store, query) {
  return listVouchers(store, query, RECEIPT_OPTIONS)
}

export function listPayments(store, query) {
  return listVouchers(store, query, PAYMENT_OPTIONS)
}

export function getReceipt(store, id) {
  const db = store.requireDb()
  const row = receiptRow(db, id)
  if (!row) throw new Error('收款单不存在。')
  const allocations = all(db, `SELECT a.id, a.receivable_id, a.amount, r.number AS receivable_number,
    r.date AS receivable_date, r.balance AS receivable_balance, r.status AS receivable_status
    FROM receipt_allocations a JOIN receivables r ON r.id = a.receivable_id
    WHERE a.receipt_id = ? ORDER BY a.id`, [Number(row.id)])
  return { row, allocations }
}

export function getPayment(store, id) {
  const db = store.requireDb()
  const row = paymentRow(db, id)
  if (!row) throw new Error('付款单不存在。')
  const allocations = all(db, `SELECT a.id, a.payable_id, a.amount, p.number AS payable_number,
    p.date AS payable_date, p.balance AS payable_balance, p.status AS payable_status
    FROM payment_allocations a JOIN payables p ON p.id = a.payable_id
    WHERE a.payment_id = ? ORDER BY a.id`, [Number(row.id)])
  return { row, allocations }
}

export function createReceipt(store, input = {}) {
  const db = store.requireDb()
  const customerId = int(input.customer_id)
  if (!customerId) throw new Error('请选择客户。')
  const customer = get(db, 'SELECT * FROM customers WHERE id = ?', [customerId])
  if (!customer) throw new Error('客户不存在。')
  const date = dateOf(input.date)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const amount = round2(input.amount)
  if (amount <= 0) throw new Error('收款金额必须大于 0。')
  const bankAccountId = int(input.bank_account_id) || null
  if (bankAccountId) {
    const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [bankAccountId])
    if (!bank) throw new Error('银行账户不存在。')
  }
  const allocations = normalizeAllocations(db, input.allocations, {
    table: 'receivables', partnerColumn: 'customer_id', partnerId: customerId,
    label: '应收单', amount, action: '收款',
  })
  const allocated = round2(allocations.reduce((sum, item) => round2(sum + item.amount), 0))
  const number = nextDocNumber(db, 'receipts', 'SK', period)
  const id = transaction(db, () => {
    const result = run(db, `INSERT INTO receipts
      (number, date, period, customer_id, bank_account_id, settlement_method, amount, allocated_amount,
       status, remark, maker, voucher_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      number, date, period, customerId, bankAccountId, text(input.settlement_method, '银行转账'),
      amount, allocated, 'draft', text(input.remark), text(input.maker, '刘洋'), null, nowStamp(),
    ])
    const receiptId = Number(result.lastInsertRowid)
    for (const item of allocations) {
      run(db, 'INSERT INTO receipt_allocations (receipt_id, receivable_id, amount) VALUES (?, ?, ?)', [receiptId, item.id, item.amount])
    }
    return receiptId
  })
  store.audit('ar.receipt.create', 'receipt', String(id), JSON.stringify({ number, amount, allocated }))
  return getReceipt(store, id)
}

export function createPayment(store, input = {}) {
  const db = store.requireDb()
  const supplierId = int(input.supplier_id)
  if (!supplierId) throw new Error('请选择供应商。')
  const supplier = get(db, 'SELECT * FROM suppliers WHERE id = ?', [supplierId])
  if (!supplier) throw new Error('供应商不存在。')
  const date = dateOf(input.date)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const amount = round2(input.amount)
  if (amount <= 0) throw new Error('付款金额必须大于 0。')
  const bankAccountId = int(input.bank_account_id) || null
  if (bankAccountId) {
    const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [bankAccountId])
    if (!bank) throw new Error('银行账户不存在。')
  }
  const allocations = normalizeAllocations(db, input.allocations, {
    table: 'payables', partnerColumn: 'supplier_id', partnerId: supplierId,
    label: '应付单', amount, action: '付款',
  })
  const allocated = round2(allocations.reduce((sum, item) => round2(sum + item.amount), 0))
  const number = nextDocNumber(db, 'payments', 'FK', period)
  const id = transaction(db, () => {
    const result = run(db, `INSERT INTO payments
      (number, date, period, supplier_id, bank_account_id, settlement_method, amount, allocated_amount,
       status, remark, maker, voucher_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      number, date, period, supplierId, bankAccountId, text(input.settlement_method, '电汇'),
      amount, allocated, 'draft', text(input.remark), text(input.maker, '刘洋'), null, nowStamp(),
    ])
    const paymentId = Number(result.lastInsertRowid)
    for (const item of allocations) {
      run(db, 'INSERT INTO payment_allocations (payment_id, payable_id, amount) VALUES (?, ?, ?)', [paymentId, item.id, item.amount])
    }
    return paymentId
  })
  store.audit('ap.payment.create', 'payment', String(id), JSON.stringify({ number, amount, allocated }))
  return getPayment(store, id)
}

export function postReceipt(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM receipts WHERE id = ?', [int(id)])
  if (!row) throw new Error('收款单不存在。')
  if (row.status === 'posted') throw new Error('收款单已过账，请勿重复操作。')
  if (row.status !== 'draft') throw new Error('只有草稿状态的收款单可以过账。')
  assertPeriodOpen(db, row.period || periodOfDate(row.date))
  const customer = get(db, 'SELECT * FROM customers WHERE id = ?', [row.customer_id])
  if (!customer) throw new Error('收款单客户不存在。')
  const allocations = all(db, `SELECT a.id, a.receivable_id, a.amount, r.number AS receivable_number, r.balance
    FROM receipt_allocations a JOIN receivables r ON r.id = a.receivable_id WHERE a.receipt_id = ?`, [Number(row.id)])
  const allocated = round2(allocations.reduce((sum, item) => round2(sum + Number(item.amount)), 0))
  if (allocated > round2(row.amount) + 0.004) throw new Error('核销金额合计超过收款金额，请先修改单据。')
  for (const item of allocations) {
    if (Number(item.balance) + 0.004 < Number(item.amount)) {
      throw new Error('应收单 ' + item.receivable_number + ' 余额不足，请刷新后重试。')
    }
  }
  const cashCode = cashAccountOf(db, row.bank_account_id, row.settlement_method)
  const entries = [{
    account_code: cashCode, debit: round2(row.amount),
    summary: '收款 ' + (customer.short_name || customer.name), cash_flow_item: 'CF01',
  }]
  if (allocated > 0.004) entries.push({ account_code: '1122', credit: allocated, summary: '核销应收账款', customer_id: Number(row.customer_id) })
  const remainder = round2(Number(row.amount) - allocated)
  if (remainder > 0.004) entries.push({ account_code: '2203', credit: remainder, summary: '预收账款', customer_id: Number(row.customer_id) })
  const voucher = postAutoVoucher(db, {
    date: row.date, type_code: '收', summary: '收款单 ' + row.number,
    source: 'cash', source_id: 'receipt:' + row.id, entries,
  })
  try {
    transaction(db, () => {
      for (const item of allocations) {
        const doc = get(db, 'SELECT * FROM receivables WHERE id = ?', [Number(item.receivable_id)])
        if (!doc) throw new Error('应收单不存在，无法核销。')
        const received = round2(Number(doc.received_amount) + Number(item.amount))
        const balance = round2(Number(doc.balance) - Number(item.amount))
        run(db, 'UPDATE receivables SET received_amount = ?, balance = ?, status = ? WHERE id = ?', [
          received, balance, docStatus(received, balance), doc.id,
        ])
      }
      run(db, "UPDATE receipts SET status = 'posted', voucher_id = ?, allocated_amount = ? WHERE id = ?", [
        voucher.id, allocated, row.id,
      ])
    })
  } catch (error) {
    try { removeAutoVouchers(db, 'cash', 'receipt:' + row.id) } catch { /* 凭证回滚失败时保留原始错误 */ }
    throw error
  }
  store.audit('ar.receipt.post', 'receipt', String(row.id), JSON.stringify({ number: row.number, amount: row.amount, voucher: voucher.number }))
  const detail = getReceipt(store, row.id)
  return { receipt: { ...detail.row, allocations: detail.allocations }, voucher }
}

export function voidReceipt(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM receipts WHERE id = ?', [int(id)])
  if (!row) throw new Error('收款单不存在。')
  if (row.status !== 'posted') throw new Error('只有已过账的收款单可以反审核。')
  assertPeriodOpen(db, row.period || periodOfDate(row.date))
  const allocations = all(db, 'SELECT * FROM receipt_allocations WHERE receipt_id = ?', [Number(row.id)])
  transaction(db, () => {
    for (const item of allocations) {
      const doc = get(db, 'SELECT * FROM receivables WHERE id = ?', [Number(item.receivable_id)])
      if (!doc) continue
      const received = round2(Number(doc.received_amount) - Number(item.amount))
      const balance = round2(Number(doc.balance) + Number(item.amount))
      run(db, 'UPDATE receivables SET received_amount = ?, balance = ?, status = ? WHERE id = ?', [
        Math.max(0, received), balance, docStatus(Math.max(0, received), balance), doc.id,
      ])
    }
    run(db, "UPDATE receipts SET status = 'void', voucher_id = NULL WHERE id = ?", [row.id])
  })
  removeAutoVouchers(db, 'cash', 'receipt:' + row.id)
  store.audit('ar.receipt.void', 'receipt', String(row.id), JSON.stringify({ number: row.number }))
  return getReceipt(store, row.id)
}

export function postPayment(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM payments WHERE id = ?', [int(id)])
  if (!row) throw new Error('付款单不存在。')
  if (row.status === 'posted') throw new Error('付款单已过账，请勿重复操作。')
  if (row.status !== 'draft') throw new Error('只有草稿状态的付款单可以过账。')
  assertPeriodOpen(db, row.period || periodOfDate(row.date))
  const supplier = get(db, 'SELECT * FROM suppliers WHERE id = ?', [row.supplier_id])
  if (!supplier) throw new Error('付款单供应商不存在。')
  const allocations = all(db, `SELECT a.id, a.payable_id, a.amount, p.number AS payable_number, p.balance
    FROM payment_allocations a JOIN payables p ON p.id = a.payable_id WHERE a.payment_id = ?`, [Number(row.id)])
  const allocated = round2(allocations.reduce((sum, item) => round2(sum + Number(item.amount)), 0))
  if (allocated > round2(row.amount) + 0.004) throw new Error('核销金额合计超过付款金额，请先修改单据。')
  for (const item of allocations) {
    if (Number(item.balance) + 0.004 < Number(item.amount)) {
      throw new Error('应付单 ' + item.payable_number + ' 余额不足，请刷新后重试。')
    }
  }
  const cashCode = cashAccountOf(db, row.bank_account_id, row.settlement_method)
  const entries = []
  if (allocated > 0.004) entries.push({ account_code: '2202', debit: allocated, summary: '核销应付账款', supplier_id: Number(row.supplier_id) })
  const remainder = round2(Number(row.amount) - allocated)
  if (remainder > 0.004) entries.push({ account_code: '1123', debit: remainder, summary: '预付账款', supplier_id: Number(row.supplier_id) })
  entries.push({
    account_code: cashCode, credit: round2(row.amount),
    summary: '付款 ' + (supplier.short_name || supplier.name), cash_flow_item: 'CF04',
  })
  const voucher = postAutoVoucher(db, {
    date: row.date, type_code: '付', summary: '付款单 ' + row.number,
    source: 'cash', source_id: 'payment:' + row.id, entries,
  })
  try {
    transaction(db, () => {
      for (const item of allocations) {
        const doc = get(db, 'SELECT * FROM payables WHERE id = ?', [Number(item.payable_id)])
        if (!doc) throw new Error('应付单不存在，无法核销。')
        const paid = round2(Number(doc.paid_amount) + Number(item.amount))
        const balance = round2(Number(doc.balance) - Number(item.amount))
        run(db, 'UPDATE payables SET paid_amount = ?, balance = ?, status = ? WHERE id = ?', [
          paid, balance, docStatus(paid, balance), doc.id,
        ])
      }
      run(db, "UPDATE payments SET status = 'posted', voucher_id = ?, allocated_amount = ? WHERE id = ?", [
        voucher.id, allocated, row.id,
      ])
    })
  } catch (error) {
    try { removeAutoVouchers(db, 'cash', 'payment:' + row.id) } catch { /* 凭证回滚失败时保留原始错误 */ }
    throw error
  }
  store.audit('ap.payment.post', 'payment', String(row.id), JSON.stringify({ number: row.number, amount: row.amount, voucher: voucher.number }))
  const detail = getPayment(store, row.id)
  return { payment: { ...detail.row, allocations: detail.allocations }, voucher }
}

export function voidPayment(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM payments WHERE id = ?', [int(id)])
  if (!row) throw new Error('付款单不存在。')
  if (row.status !== 'posted') throw new Error('只有已过账的付款单可以反审核。')
  assertPeriodOpen(db, row.period || periodOfDate(row.date))
  const allocations = all(db, 'SELECT * FROM payment_allocations WHERE payment_id = ?', [Number(row.id)])
  transaction(db, () => {
    for (const item of allocations) {
      const doc = get(db, 'SELECT * FROM payables WHERE id = ?', [Number(item.payable_id)])
      if (!doc) continue
      const paid = round2(Number(doc.paid_amount) - Number(item.amount))
      const balance = round2(Number(doc.balance) + Number(item.amount))
      run(db, 'UPDATE payables SET paid_amount = ?, balance = ?, status = ? WHERE id = ?', [
        Math.max(0, paid), balance, docStatus(Math.max(0, paid), balance), doc.id,
      ])
    }
    run(db, "UPDATE payments SET status = 'void', voucher_id = NULL WHERE id = ?", [row.id])
  })
  removeAutoVouchers(db, 'cash', 'payment:' + row.id)
  store.audit('ap.payment.void', 'payment', String(row.id), JSON.stringify({ number: row.number }))
  return getPayment(store, row.id)
}

/** 账龄分析：按到期日把未结清余额落入未到期与 30/60/90 天以上四档。 */
export function agingReport(store, query, kind) {
  const db = store.requireDb()
  const asOf = dateOf(param(query, 'asOf'), today())
  const ar = kind !== 'ap'
  const table = ar ? 'receivables' : 'payables'
  const partnerTable = ar ? 'customers' : 'suppliers'
  const partnerColumn = ar ? 'customer_id' : 'supplier_id'
  const nameField = ar ? 'customer_name' : 'supplier_name'
  const docs = all(db, `SELECT x.${partnerColumn} AS partner_id, p.name AS partner_name, x.balance, x.due_date, x.date
    FROM ${table} x JOIN ${partnerTable} p ON p.id = x.${partnerColumn}
    WHERE x.balance > 0.004 AND x.date <= ? ORDER BY x.date, x.id`, [asOf])
  const bucketKeys = ['current', 'd30', 'd60', 'd90', 'over90']
  const bucketLabels = ['未到期', '1-30 天', '31-60 天', '61-90 天', '90 天以上']
  const bucketDays = [0, 30, 60, 90, 999]
  const buckets = bucketKeys.map((key, index) => ({ key, label: bucketLabels[index], days: bucketDays[index], amount: 0, count: 0 }))
  const partners = new Map()
  let total = 0
  for (const doc of docs) {
    const due = text(doc.due_date) || text(doc.date)
    const days = daysBetween(due, asOf)
    const index = days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4
    const amount = round2(doc.balance)
    total = round2(total + amount)
    const current = partners.get(Number(doc.partner_id)) || {
      partner_id: Number(doc.partner_id), partner_name: doc.partner_name,
      total: 0, current: 0, d30: 0, d60: 0, d90: 0, over90: 0,
    }
    current.total = round2(current.total + amount)
    current[bucketKeys[index]] = round2(current[bucketKeys[index]] + amount)
    partners.set(Number(doc.partner_id), current)
    buckets[index].amount = round2(buckets[index].amount + amount)
    buckets[index].count += 1
  }
  const rows = Array.from(partners.values()).sort((left, right) => right.total - left.total)
  const idField = ar ? 'customer_id' : 'supplier_id'
  for (const row of rows) {
    row[idField] = row.partner_id
    row[nameField] = row.partner_name
  }
  return { asOf, buckets, rows, total }
}

/** 往来对账单：期初余额 + 本期往来流水，逐行计算余额。 */
export function accountStatement(store, query, kind) {
  const db = store.requireDb()
  const ar = kind !== 'ap'
  const partnerId = ar ? int(param(query, 'customerId')) : int(param(query, 'supplierId'))
  if (!partnerId) throw new Error(ar ? '请选择客户。' : '请选择供应商。')
  const company = get(db, 'SELECT * FROM company WHERE id = 1')
  const startPeriod = company && company.start_period ? company.start_period : '2026-01'
  const from = text(param(query, 'from'), periodStart(startPeriod))
  const to = text(param(query, 'to'), today())
  if (from > to) throw new Error('开始日期不能晚于结束日期。')
  const partnerTable = ar ? 'customers' : 'suppliers'
  const partner = get(db, 'SELECT * FROM ' + partnerTable + ' WHERE id = ?', [partnerId])
  if (!partner) throw new Error(ar ? '客户不存在。' : '供应商不存在。')
  const partnerColumn = ar ? 'customer_id' : 'supplier_id'
  let opening = 0
  const rows = []
  if (ar) {
    const openRow = get(db, 'SELECT COALESCE(SUM(amount), 0) AS n FROM receivables WHERE customer_id = ? AND date < ?', [partnerId, from])
    const payRow = get(db, "SELECT COALESCE(SUM(amount), 0) AS n FROM receipts WHERE customer_id = ? AND status = 'posted' AND date < ?", [partnerId, from])
    opening = round2((openRow ? Number(openRow.n) : 0) - (payRow ? Number(payRow.n) : 0))
    const docs = all(db, `SELECT date, number, '应收单' AS type, amount, remark FROM receivables
      WHERE customer_id = ? AND date >= ? AND date <= ?
      UNION ALL
      SELECT date, number, '收款单' AS type, -amount, remark FROM receipts
      WHERE customer_id = ? AND status = 'posted' AND date >= ? AND date <= ?
      ORDER BY date, number`, [partnerId, from, to, partnerId, from, to])
    for (const doc of docs) {
      const amount = round2(doc.amount)
      rows.push({
        date: doc.date, number: doc.number, type: doc.type, summary: text(doc.remark) || doc.type,
        debit: amount > 0 ? amount : 0, credit: amount < 0 ? -amount : 0,
      })
    }
  } else {
    const openRow = get(db, 'SELECT COALESCE(SUM(amount), 0) AS n FROM payables WHERE supplier_id = ? AND date < ?', [partnerId, from])
    const payRow = get(db, "SELECT COALESCE(SUM(amount), 0) AS n FROM payments WHERE supplier_id = ? AND status = 'posted' AND date < ?", [partnerId, from])
    opening = round2((openRow ? Number(openRow.n) : 0) - (payRow ? Number(payRow.n) : 0))
    const docs = all(db, `SELECT date, number, '应付单' AS type, amount, remark FROM payables
      WHERE supplier_id = ? AND date >= ? AND date <= ?
      UNION ALL
      SELECT date, number, '付款单' AS type, -amount, remark FROM payments
      WHERE supplier_id = ? AND status = 'posted' AND date >= ? AND date <= ?
      ORDER BY date, number`, [partnerId, from, to, partnerId, from, to])
    for (const doc of docs) {
      const amount = round2(doc.amount)
      rows.push({
        date: doc.date, number: doc.number, type: doc.type, summary: text(doc.remark) || doc.type,
        debit: amount < 0 ? -amount : 0, credit: amount > 0 ? amount : 0,
      })
    }
  }
  let balance = opening
  for (const row of rows) {
    balance = round2(balance + row.debit - row.credit)
    row.balance = balance
  }
  const result = {
    partner: { id: Number(partner.id), code: partner.code, name: partner.name, short_name: partner.short_name },
    opening,
    rows,
    closing: balance,
    from,
    to,
  }
  result[ar ? 'customer' : 'supplier'] = result.partner
  return result
}
