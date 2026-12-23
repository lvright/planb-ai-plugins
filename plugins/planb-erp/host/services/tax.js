/**
 * 税务服务：增值税发票登记、增值税测算、申报表与缴税凭证。
 *
 * 销项/进项发票只做登记，不直接生成凭证（凭证由销售与采购业务产生）；
 * 增值税与附加税费按发票税额实时测算，缴税时按申报税种生成付款凭证，
 * 借方冲减应交税费明细，贷方为银行付款。
 */
import { all, get, int, nowStamp, periodOfDate, round2, run, text, today } from './common.js'
import { assertPeriodOpen, postAutoVoucher } from './voucher.js'

const TAX_LABELS = {
  vat: '增值税',
  surtax: '附加税费',
  city_tax: '城市维护建设税',
  education_surtax: '教育费附加',
  local_education_surtax: '地方教育附加',
  income_tax: '企业所得税',
}

const TAX_ACCOUNTS = {
  vat: '22210104',
  city_tax: '222102',
  education_surtax: '222103',
  local_education_surtax: '222104',
  income_tax: '222105',
}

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

function periodOf(value) {
  const period = text(value)
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('会计期间格式必须是 YYYY-MM。')
  return period
}

function currentPeriodOf(db) {
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  return company && company.current_period ? company.current_period : today().slice(0, 7)
}

function nextInvoiceNumber(db, period) {
  const head = 'FP-' + text(period).replace('-', '') + '-'
  const rows = all(db, 'SELECT number FROM tax_invoices WHERE number LIKE ?', [head + '%'])
  let max = 0
  for (const row of rows) {
    const value = int(String(row.number).slice(head.length), 0)
    if (value > max) max = value
  }
  return head + String(max + 1).padStart(4, '0')
}

function invoiceRow(db, id) {
  return get(db, `SELECT t.*,
    CASE WHEN t.partner_type = 'customer' THEN c.name ELSE s.name END AS partner_name,
    CASE WHEN t.partner_type = 'customer' THEN c.short_name ELSE s.short_name END AS partner_short_name
    FROM tax_invoices t
    LEFT JOIN customers c ON t.partner_type = 'customer' AND c.id = t.partner_id
    LEFT JOIN suppliers s ON t.partner_type = 'supplier' AND s.id = t.partner_id
    WHERE t.id = ?`, [int(id)])
}

export function listTaxInvoices(store, query) {
  const db = store.requireDb()
  const pager = pagerOf(query)
  const clauses = []
  const params = []
  const period = text(param(query, 'period'))
  if (period) { clauses.push('t.period = ?'); params.push(period) }
  const type = text(param(query, 'type'))
  if (type) { clauses.push('t.type = ?'); params.push(type) }
  const q = text(param(query, 'q'))
  if (q) {
    clauses.push('(t.number LIKE ? OR t.invoice_no LIKE ? OR t.remark LIKE ? OR c.name LIKE ? OR s.name LIKE ?)')
    for (let index = 0; index < 5; index += 1) params.push('%' + q + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const fromSql = ` FROM tax_invoices t
    LEFT JOIN customers c ON t.partner_type = 'customer' AND c.id = t.partner_id
    LEFT JOIN suppliers s ON t.partner_type = 'supplier' AND s.id = t.partner_id`
  const rows = all(db, `SELECT t.*,
    CASE WHEN t.partner_type = 'customer' THEN c.name ELSE s.name END AS partner_name,
    CASE WHEN t.partner_type = 'customer' THEN c.short_name ELSE s.short_name END AS partner_short_name`
    + fromSql + where + ' ORDER BY t.date DESC, t.id DESC LIMIT ? OFFSET ?', [...params, pager.pageSize, pager.offset])
  const countRow = get(db, 'SELECT COUNT(*) AS n' + fromSql + where, params)
  const sumRow = get(db, `SELECT COALESCE(SUM(CASE WHEN t.type = 'output' THEN t.amount ELSE 0 END), 0) AS output_amount,
    COALESCE(SUM(CASE WHEN t.type = 'input' THEN t.amount ELSE 0 END), 0) AS input_amount,
    COALESCE(SUM(CASE WHEN t.type = 'output' THEN t.tax_amount ELSE 0 END), 0) AS output_tax,
    COALESCE(SUM(CASE WHEN t.type = 'input' THEN t.tax_amount ELSE 0 END), 0) AS input_tax` + fromSql + where, params)
  return {
    rows,
    total: countRow ? Number(countRow.n) : 0,
    page: pager.page,
    pageSize: pager.pageSize,
    summary: {
      outputAmount: round2(sumRow ? sumRow.output_amount : 0),
      inputAmount: round2(sumRow ? sumRow.input_amount : 0),
      outputTax: round2(sumRow ? sumRow.output_tax : 0),
      inputTax: round2(sumRow ? sumRow.input_tax : 0),
    },
  }
}

export function createTaxInvoice(store, input = {}) {
  const db = store.requireDb()
  const type = text(input.type, 'output')
  if (type !== 'output' && type !== 'input') throw new Error('发票类型只能是销项或进项。')
  const date = dateOf(input.date)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const amount = round2(input.amount)
  if (amount <= 0) throw new Error('发票金额必须大于 0。')
  const rate = input.tax_rate === undefined || input.tax_rate === '' ? 13 : Number(input.tax_rate)
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error('税率必须在 0 到 100 之间。')
  const taxAmount = input.tax_amount === undefined || input.tax_amount === ''
    ? round2(amount * rate / 100)
    : round2(input.tax_amount)
  if (taxAmount < 0) throw new Error('税额不能为负数。')
  const total = round2(amount + taxAmount)
  if (type === 'output') {
    const partnerId = int(input.partner_id)
    if (!partnerId) throw new Error('请选择开票客户。')
    const partner = get(db, 'SELECT * FROM customers WHERE id = ?', [partnerId])
    if (!partner) throw new Error('客户不存在。')
  } else {
    const partnerId = int(input.partner_id)
    if (!partnerId) throw new Error('请选择开票供应商。')
    const partner = get(db, 'SELECT * FROM suppliers WHERE id = ?', [partnerId])
    if (!partner) throw new Error('供应商不存在。')
  }
  const partnerType = type === 'output' ? 'customer' : 'supplier'
  const number = text(input.number) || nextInvoiceNumber(db, period)
  const result = run(db, `INSERT INTO tax_invoices
    (number, date, period, type, invoice_no, partner_type, partner_id, amount, tax_rate, tax_amount,
     total, status, source_type, source_id, remark, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?, ?)`, [
    number, date, period, type, text(input.invoice_no), partnerType, int(input.partner_id),
    amount, rate, taxAmount, total, text(input.source_type, 'manual'), int(input.source_id) || null,
    text(input.remark), nowStamp(),
  ])
  const id = Number(result.lastInsertRowid)
  store.audit('tax.invoice.create', 'tax_invoice', String(id), JSON.stringify({ number, type, amount, taxAmount }))
  return { row: invoiceRow(db, id) }
}

export function vatSummary(store, query) {
  const db = store.requireDb()
  const period = periodOf(text(param(query, 'period'), currentPeriodOf(db)))
  const rows = all(db, `SELECT type, COALESCE(SUM(amount), 0) AS amount, COALESCE(SUM(tax_amount), 0) AS tax
    FROM tax_invoices WHERE period = ? AND status = 'posted' GROUP BY type`, [period])
  let outputAmount = 0
  let inputAmount = 0
  let outputTax = 0
  let inputTax = 0
  for (const row of rows) {
    if (row.type === 'output') { outputAmount = round2(row.amount); outputTax = round2(row.tax) }
    if (row.type === 'input') { inputAmount = round2(row.amount); inputTax = round2(row.tax) }
  }
  const vatPayable = round2(Math.max(0, outputTax - inputTax))
  const cityTax = round2(vatPayable * 0.07)
  const educationSurtax = round2(vatPayable * 0.03)
  const localEducationSurtax = round2(vatPayable * 0.02)
  const surtax = round2(cityTax + educationSurtax + localEducationSurtax)
  return {
    period,
    output_amount: outputAmount,
    input_amount: inputAmount,
    output_tax: outputTax,
    input_tax: inputTax,
    vat_payable: vatPayable,
    surtax,
    city_tax: cityTax,
    education_surtax: educationSurtax,
    local_education_surtax: localEducationSurtax,
  }
}

export function listTaxFilings(store, query) {
  const db = store.requireDb()
  const currentYear = Number(today().slice(0, 4))
  const year = int(param(query, 'year'), currentYear) || currentYear
  const rows = all(db, 'SELECT * FROM tax_filings WHERE period LIKE ? ORDER BY period DESC, tax_type', [year + '-%'])
  return { year, rows }
}

export function saveTaxFiling(store, input = {}) {
  const db = store.requireDb()
  const period = periodOf(input.period)
  assertPeriodOpen(db, period)
  const taxType = text(input.tax_type)
  if (!taxType) throw new Error('请选择申报税种。')
  const taxable = round2(input.taxable)
  const taxAmount = round2(input.tax_amount)
  if (taxable < 0 || taxAmount < 0) throw new Error('计税金额与税额不能为负数。')
  const status = text(input.status, 'draft')
  if (!['draft', 'filed', 'paid'].includes(status)) throw new Error('申报状态只能是草稿、已申报或已缴纳。')
  const filedAt = text(input.filed_at) || (status === 'filed' || status === 'paid' ? today() : null)
  const remark = text(input.remark)
  const existing = get(db, 'SELECT * FROM tax_filings WHERE period = ? AND tax_type = ?', [period, taxType])
  // 已缴纳记录只能通过缴款流程产生凭证后变更，普通保存不得覆盖
  if (existing && existing.status === 'paid') {
    throw new Error('该申报已缴纳，不能修改或覆盖申报记录。')
  }
  let id = existing ? Number(existing.id) : 0
  if (existing) {
    run(db, 'UPDATE tax_filings SET taxable = ?, tax_amount = ?, status = ?, filed_at = ?, remark = ? WHERE id = ?', [
      taxable, taxAmount, status, filedAt, remark, id,
    ])
  } else {
    const inserted = run(db, `INSERT INTO tax_filings (period, tax_type, taxable, tax_amount, status, filed_at, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?)`, [period, taxType, taxable, taxAmount, status, filedAt, remark])
    id = Number(inserted.lastInsertRowid)
  }
  store.audit('tax.filing.save', 'tax_filing', String(id), JSON.stringify({ period, taxType, taxAmount, status }))
  return { row: get(db, 'SELECT * FROM tax_filings WHERE id = ?', [id]) }
}

function bankCodeOf(db, input) {
  const bankAccountId = int(input && input.bank_account_id)
  if (bankAccountId) {
    const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [bankAccountId])
    if (!bank) throw new Error('银行账户不存在。')
    return text(bank.account_code, '100201')
  }
  const bank = get(db, "SELECT * FROM bank_accounts WHERE status = 'active' ORDER BY id LIMIT 1")
  return bank ? text(bank.account_code, '100201') : '100201'
}

function taxEntriesOf(filing) {
  const amount = round2(filing.tax_amount)
  if (amount <= 0.004) throw new Error('申报税额为 0，无需缴款。')
  const taxType = text(filing.tax_type)
  const entries = []
  if (taxType === 'surtax') {
    const city = round2(amount * 7 / 12)
    const education = round2(amount * 3 / 12)
    const local = round2(amount - city - education)
    const parts = [['222102', city, '城市维护建设税'], ['222103', education, '教育费附加'], ['222104', local, '地方教育附加']]
    for (const [code, value, name] of parts) {
      if (value > 0.004) entries.push({ account_code: code, debit: value, summary: '缴纳' + name })
    }
    return entries
  }
  const code = TAX_ACCOUNTS[taxType]
  if (!code) throw new Error('暂不支持的申报税种：' + taxType)
  entries.push({ account_code: code, debit: amount, summary: '缴纳' + (TAX_LABELS[taxType] || taxType) })
  return entries
}

export function payTaxFiling(store, id, input = {}) {
  const db = store.requireDb()
  const filing = get(db, 'SELECT * FROM tax_filings WHERE id = ?', [int(id)])
  if (!filing) throw new Error('纳税申报记录不存在。')
  if (filing.status === 'paid') throw new Error('该笔税款已缴纳，请勿重复操作。')
  const period = periodOf(filing.period)
  assertPeriodOpen(db, period)
  const entries = taxEntriesOf(filing)
  if (!entries.length) throw new Error('申报税额为 0，无需缴款。')
  const cashCode = bankCodeOf(db, input)
  const total = round2(entries.reduce((sum, entry) => round2(sum + entry.debit), 0))
  entries.push({ account_code: cashCode, credit: total, summary: '银行缴税', cash_flow_item: 'CF06' })
  const payDate = text(input.pay_date) ? dateOf(input.pay_date) : today()
  const voucher = postAutoVoucher(db, {
    date: payDate, type_code: '付', summary: '缴纳' + period + ' ' + (TAX_LABELS[filing.tax_type] || filing.tax_type),
    source: 'tax', source_id: 'filing:' + filing.id, entries,
  })
  run(db, "UPDATE tax_filings SET status = 'paid', paid_at = ?, voucher_id = ? WHERE id = ?", [
    payDate, voucher.id, Number(filing.id),
  ])
  store.audit('tax.filing.pay', 'tax_filing', String(filing.id), JSON.stringify({ total, voucher: voucher.number }))
  return { row: get(db, 'SELECT * FROM tax_filings WHERE id = ?', [Number(filing.id)]), voucher }
}
