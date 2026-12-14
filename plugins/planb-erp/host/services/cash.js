/**
 * 出纳服务：现金银行账户余额、现金日记账、银行对账单导入与余额调节表。
 *
 * 账面余额一律由总账期初加已过账凭证发生额实时计算，不单独维护余额表；
 * 对账单余额取本期流水的累计值。演示数据里的对账单余额列从本期 0 起算，
 * 因此期末对账单余额会加上账面期初对齐，导入真实余额时则直接采用。
 * 调节表按金额与方向把对账单流水与账面分录配对，剩余部分即两边的未达账项。
 */
import {
  all, get, int, nowStamp, periodEnd, periodOfDate, periodStart, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'

const CASH_ACCOUNTS = ['1001', '100201', '100202']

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

function openingBalanceOf(db, accountCode) {
  const row = get(db, 'SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances WHERE account_code = ?', [accountCode])
  return round2(row ? row.n : 0)
}

/** 指定期间之前（不含本期）的账面余额，用作日记账与对账单的期初。 */
function bookOpeningOf(db, accountCode, period) {
  const flows = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period < ? AND e.account_code = ?`, [period, accountCode])
  return round2(openingBalanceOf(db, accountCode) + Number(flows ? flows.n : 0))
}

function bookBalanceOf(db, accountCode, period) {
  const flows = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period <= ? AND e.account_code = ?`, [period, accountCode])
  return round2(openingBalanceOf(db, accountCode) + Number(flows ? flows.n : 0))
}

function bookBalancesBeforeDate(db, accountCode, date) {
  const flows = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.date < ? AND e.account_code = ?`, [date, accountCode])
  return round2(openingBalanceOf(db, accountCode) + Number(flows ? flows.n : 0))
}

function periodStatements(db, bankAccountId, period) {
  return all(db, 'SELECT * FROM bank_statements WHERE bank_account_id = ? AND period = ? ORDER BY date, id', [bankAccountId, period])
}

/**
 * 期末对账单余额：本期流水从 0 累计时（演示数据口径）用账面期初还原，
 * 否则直接采用最后一条余额，兼容导入真实银行对账单的场景。
 */
function statementEndingOf(db, bankAccountId, accountCode, period) {
  const rows = periodStatements(db, bankAccountId, period)
  if (!rows.length) {
    const previous = get(db, `SELECT balance FROM bank_statements WHERE bank_account_id = ? AND period < ?
      ORDER BY period DESC, date DESC, id DESC LIMIT 1`, [bankAccountId, period])
    return previous ? round2(previous.balance) : bookOpeningOf(db, accountCode, period)
  }
  const first = rows[0]
  const last = rows[rows.length - 1]
  const impliedOpening = round2(Number(first.balance) - (Number(first.income) - Number(first.expense)))
  if (Math.abs(impliedOpening) <= 0.004) {
    return round2(bookOpeningOf(db, accountCode, period) + Number(last.balance))
  }
  return round2(Number(last.balance))
}

function bankAccountOf(db, id) {
  const account = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [int(id)])
  if (!account) throw new Error('银行账户不存在。')
  return account
}

function defaultBankAccount(db) {
  const account = get(db, "SELECT * FROM bank_accounts WHERE status = 'active' ORDER BY id LIMIT 1")
  if (!account) throw new Error('还没有可用的银行账户，请先在基础资料里维护。')
  return account
}

export function listCashAccounts(store, query) {
  const db = store.requireDb()
  const period = periodOf(text(param(query, 'period'), currentPeriodOf(db)))
  const rows = []
  for (const account of all(db, 'SELECT * FROM bank_accounts ORDER BY code')) {
    const accountCode = text(account.account_code, '100201')
    const unreconciledRow = get(db, `SELECT COUNT(*) AS n FROM bank_statements
      WHERE bank_account_id = ? AND period = ? AND reconciled = 0`, [Number(account.id), period])
    rows.push({
      id: Number(account.id),
      code: account.code,
      name: account.name,
      bank_name: account.bank_name,
      account_no: account.account_no,
      account_code: accountCode,
      book_balance: bookBalanceOf(db, accountCode, period),
      statement_balance: statementEndingOf(db, Number(account.id), accountCode, period),
      unreconciled: unreconciledRow ? Number(unreconciledRow.n) : 0,
    })
  }
  const summary = {
    book_balance: round2(rows.reduce((sum, row) => round2(sum + Number(row.book_balance)), 0)),
    statement_balance: round2(rows.reduce((sum, row) => round2(sum + Number(row.statement_balance)), 0)),
    count: rows.length,
  }
  return { period, rows, summary }
}

export function cashJournal(store, query) {
  const db = store.requireDb()
  const accountCode = text(param(query, 'accountCode'), '100201')
  if (!CASH_ACCOUNTS.includes(accountCode)) {
    throw new Error('现金日记账只支持 1001、100201、100202 三个货币资金科目。')
  }
  const account = get(db, 'SELECT * FROM accounts WHERE code = ?', [accountCode])
  if (!account) throw new Error('会计科目不存在：' + accountCode)
  const pager = pagerOf(query)
  const period = text(param(query, 'period'))
  const from = text(param(query, 'from'))
  const to = text(param(query, 'to'))
  const startDate = from || (period ? periodStart(periodOf(period)) : periodStart(currentPeriodOf(db)))
  const endDate = to || (period ? periodEnd(periodOf(period)) : periodEnd(currentPeriodOf(db)))
  if (startDate > endDate) throw new Error('开始日期不能晚于结束日期。')
  const opening = bookBalancesBeforeDate(db, accountCode, startDate)
  const entries = all(db, `SELECT v.id AS voucher_id, v.number, v.date, v.summary AS voucher_summary,
      e.summary, e.line_no, e.debit, e.credit, e.customer_id, e.supplier_id
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND e.account_code = ? AND v.date >= ? AND v.date <= ?
    ORDER BY v.date, v.id, e.line_no`, [accountCode, startDate, endDate])
  let balance = opening
  const rows = []
  for (const entry of entries) {
    const income = round2(entry.debit)
    const expense = round2(entry.credit)
    balance = round2(balance + income - expense)
    rows.push({
      voucher_id: Number(entry.voucher_id),
      date: entry.date,
      number: entry.number,
      summary: text(entry.summary) || text(entry.voucher_summary),
      income,
      expense,
      balance,
    })
  }
  const total = rows.length
  return {
    account: { code: accountCode, name: account.name },
    period: period || '',
    from: startDate,
    to: endDate,
    opening,
    closing: balance,
    rows: rows.slice(pager.offset, pager.offset + pager.pageSize),
    total,
    page: pager.page,
    pageSize: pager.pageSize,
  }
}

export function listBankStatements(store, query) {
  const db = store.requireDb()
  const pager = pagerOf(query)
  const clauses = []
  const params = []
  const bankAccountId = int(param(query, 'bankAccountId'))
  if (bankAccountId) { clauses.push('s.bank_account_id = ?'); params.push(bankAccountId) }
  const period = text(param(query, 'period'))
  if (period) { clauses.push('s.period = ?'); params.push(period) }
  const from = text(param(query, 'from'))
  if (from) { clauses.push('s.date >= ?'); params.push(from) }
  const to = text(param(query, 'to'))
  if (to) { clauses.push('s.date <= ?'); params.push(to) }
  const reconciled = text(param(query, 'reconciled'))
  if (reconciled === '0' || reconciled === '1') { clauses.push('s.reconciled = ?'); params.push(Number(reconciled)) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const rows = all(db, `SELECT s.*, b.name AS bank_account_name, b.bank_name, b.account_no
    FROM bank_statements s LEFT JOIN bank_accounts b ON b.id = s.bank_account_id` + where
    + ' ORDER BY s.date DESC, s.id DESC LIMIT ? OFFSET ?', [...params, pager.pageSize, pager.offset])
  const countRow = get(db, 'SELECT COUNT(*) AS n FROM bank_statements s' + where, params)
  const sumRow = get(db, `SELECT COALESCE(SUM(s.income), 0) AS income, COALESCE(SUM(s.expense), 0) AS expense,
    COALESCE(SUM(CASE WHEN s.reconciled = 0 THEN 1 ELSE 0 END), 0) AS unreconciled
    FROM bank_statements s` + where, params)
  return {
    rows,
    total: countRow ? Number(countRow.n) : 0,
    page: pager.page,
    pageSize: pager.pageSize,
    summary: {
      income: round2(sumRow ? sumRow.income : 0),
      expense: round2(sumRow ? sumRow.expense : 0),
      unreconciled: sumRow ? Number(sumRow.unreconciled) : 0,
    },
  }
}

export function importBankStatements(store, input = {}) {
  const db = store.requireDb()
  const account = bankAccountOf(db, input.bank_account_id)
  const list = Array.isArray(input.rows) ? input.rows : []
  if (!list.length) throw new Error('请提供要导入的银行流水明细。')
  const prepared = []
  for (const raw of list) {
    const item = raw && typeof raw === 'object' ? raw : {}
    const date = dateOf(item.date)
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const income = round2(item.income)
    const expense = round2(item.expense)
    if (income < 0 || expense < 0) throw new Error('银行流水的收入与支出金额不能为负数。')
    if (income > 0.004 && expense > 0.004) throw new Error('同一行银行流水不能同时填写收入与支出。')
    if (income <= 0.004 && expense <= 0.004) throw new Error('同一行银行流水的收入或支出必须填写一项。')
    prepared.push({
      date, period, income, expense,
      summary: text(item.summary, '银行流水'),
      counterparty: text(item.counterparty),
      refNo: text(item.ref_no),
      balance: item.balance === undefined || item.balance === null || String(item.balance).trim() === ''
        ? null : round2(item.balance),
    })
  }
  const latest = get(db, `SELECT balance FROM bank_statements WHERE bank_account_id = ?
    ORDER BY date DESC, id DESC LIMIT 1`, [Number(account.id)])
  let running = latest ? Number(latest.balance) : 0
  const insertedRows = transaction(db, () => {
    const result = []
    for (const item of prepared) {
      const balance = item.balance === null ? round2(running + item.income - item.expense) : item.balance
      running = balance
      const inserted = run(db, `INSERT INTO bank_statements
        (bank_account_id, date, period, summary, income, expense, balance, counterparty, ref_no,
         reconciled, matched_voucher_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)`, [
        Number(account.id), item.date, item.period, item.summary, item.income, item.expense,
        balance, item.counterparty, item.refNo, nowStamp(),
      ])
      result.push(get(db, 'SELECT * FROM bank_statements WHERE id = ?', [Number(inserted.lastInsertRowid)]))
    }
    return result
  })
  store.audit('cash.statement.import', 'bank_statement', String(account.id), JSON.stringify({ count: insertedRows.length }))
  return { inserted: insertedRows.length, rows: insertedRows }
}

export function reconcileStatement(store, id, input = {}) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM bank_statements WHERE id = ?', [int(id)])
  if (!row) throw new Error('银行流水不存在。')
  const reconciled = input.reconciled === false || input.reconciled === 'false' ? 0 : 1
  const voucherId = int(input.voucherId) || null
  run(db, 'UPDATE bank_statements SET reconciled = ?, matched_voucher_id = ? WHERE id = ?', [reconciled, voucherId, Number(row.id)])
  store.audit('cash.statement.reconcile', 'bank_statement', String(row.id), JSON.stringify({ reconciled, voucherId }))
  return { row: get(db, 'SELECT * FROM bank_statements WHERE id = ?', [Number(row.id)]) }
}

function reconciliationOf(db, account, period) {
  const code = text(account.account_code, '100201')
  const bookBalance = bookBalanceOf(db, code, period)
  const bankBalance = statementEndingOf(db, Number(account.id), code, period)
  const statements = periodStatements(db, Number(account.id), period)
  let statementIncome = 0
  let statementExpense = 0
  for (const row of statements) {
    statementIncome = round2(statementIncome + Number(row.income))
    statementExpense = round2(statementExpense + Number(row.expense))
  }
  const bookEntries = all(db, `SELECT e.id, e.debit, e.credit, e.summary, v.number, v.date, v.id AS voucher_id
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND e.account_code = ? AND v.date >= ? AND v.date <= ?
    ORDER BY v.date, v.id, e.line_no`, [code, periodStart(period), periodEnd(period)])
  let bookIncome = 0
  let bookExpense = 0
  for (const entry of bookEntries) {
    bookIncome = round2(bookIncome + Number(entry.debit))
    bookExpense = round2(bookExpense + Number(entry.credit))
  }
  const pools = new Map()
  for (const entry of bookEntries) {
    const key = Number(entry.debit) > 0.004
      ? 'in:' + round2(entry.debit).toFixed(2)
      : 'out:' + round2(entry.credit).toFixed(2)
    const list = pools.get(key) || []
    list.push(Number(entry.id))
    pools.set(key, list)
  }
  const matchedBook = new Set()
  const unreconciledStatement = []
  for (const row of statements) {
    const key = Number(row.income) > 0.004
      ? 'in:' + round2(row.income).toFixed(2)
      : 'out:' + round2(row.expense).toFixed(2)
    const list = pools.get(key) || []
    let matched = 0
    while (list.length) {
      const candidate = list.shift()
      if (!matchedBook.has(candidate)) { matched = candidate; break }
    }
    if (matched) {
      matchedBook.add(matched)
    } else {
      unreconciledStatement.push(row)
    }
  }
  const unreconciledBook = bookEntries.filter((entry) => !matchedBook.has(Number(entry.id)))
  let adjustIn = 0
  let adjustOut = 0
  for (const row of unreconciledStatement) {
    adjustIn = round2(adjustIn + Number(row.income))
    adjustOut = round2(adjustOut + Number(row.expense))
  }
  let bookAdjustIn = 0
  let bookAdjustOut = 0
  for (const entry of unreconciledBook) {
    bookAdjustIn = round2(bookAdjustIn + Number(entry.debit))
    bookAdjustOut = round2(bookAdjustOut + Number(entry.credit))
  }
  const adjustedBook = round2(bookBalance + adjustIn - adjustOut)
  const adjustedBank = round2(bankBalance + bookAdjustIn - bookAdjustOut)
  return {
    book_balance: bookBalance,
    bank_balance: bankBalance,
    statement_income: statementIncome,
    statement_expense: statementExpense,
    book_income: bookIncome,
    book_expense: bookExpense,
    statement_count: statements.length,
    book_count: bookEntries.length,
    unreconciled_statement: unreconciledStatement,
    unreconciled_book: unreconciledBook,
    adjust_in: adjustIn,
    adjust_out: adjustOut,
    book_adjust_in: bookAdjustIn,
    book_adjust_out: bookAdjustOut,
    adjusted_book: adjustedBook,
    adjusted_bank: adjustedBank,
    difference: round2(adjustedBook - adjustedBank),
  }
}

export function getReconciliation(store, query) {
  const db = store.requireDb()
  const bankAccountId = int(param(query, 'bankAccountId'))
  const account = bankAccountId ? bankAccountOf(db, bankAccountId) : defaultBankAccount(db)
  const period = periodOf(text(param(query, 'period'), currentPeriodOf(db)))
  const saved = get(db, 'SELECT * FROM bank_reconciliations WHERE period = ? AND bank_account_id = ?', [period, Number(account.id)])
  return {
    account: {
      id: Number(account.id), code: account.code, name: account.name,
      bank_name: account.bank_name, account_no: account.account_no,
    },
    period,
    ...reconciliationOf(db, account, period),
    saved: saved || null,
  }
}

export function saveReconciliation(store, input = {}) {
  const db = store.requireDb()
  const bankAccountId = int(input.bank_account_id)
  if (!bankAccountId) throw new Error('请选择银行账户。')
  const account = bankAccountOf(db, bankAccountId)
  const period = periodOf(input.period)
  assertPeriodOpen(db, period)
  const computed = reconciliationOf(db, account, period)
  const adjustIn = input.adjust_in === undefined || input.adjust_in === '' ? computed.adjust_in : round2(input.adjust_in)
  const adjustOut = input.adjust_out === undefined || input.adjust_out === '' ? computed.adjust_out : round2(input.adjust_out)
  const status = text(input.status, 'confirmed')
  const remark = text(input.remark)
  const existing = get(db, 'SELECT * FROM bank_reconciliations WHERE period = ? AND bank_account_id = ?', [period, Number(account.id)])
  if (existing) {
    run(db, `UPDATE bank_reconciliations SET book_balance = ?, bank_balance = ?, adjust_in = ?, adjust_out = ?,
      status = ?, remark = ? WHERE id = ?`, [
      computed.book_balance, computed.bank_balance, adjustIn, adjustOut, status, remark, Number(existing.id),
    ])
  } else {
    run(db, `INSERT INTO bank_reconciliations
      (period, bank_account_id, book_balance, bank_balance, adjust_in, adjust_out, status, remark, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      period, Number(account.id), computed.book_balance, computed.bank_balance, adjustIn, adjustOut,
      status, remark, nowStamp(),
    ])
  }
  store.audit('cash.reconciliation.save', 'bank_reconciliation', String(account.id), JSON.stringify({ period, status }))
  const saved = get(db, 'SELECT * FROM bank_reconciliations WHERE period = ? AND bank_account_id = ?', [period, Number(account.id)])
  return { saved }
}
