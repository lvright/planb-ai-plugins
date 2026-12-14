/**
 * 账簿服务：科目余额、试算平衡、总账与明细账，以及损益发生额与结转分录。
 *
 * 余额口径只有一个来源：目标期间之前最新的期初快照（opening_balances）
 * 加快照之后、目标期间之前的已过账分录；期末余额再加本期已过账发生额。
 * 有效凭证只认 status='posted'，保证账簿、报表与凭证三者可互相勾稽。
 */
import {
  all, get, periodEnd, periodOfDate, periodStart, round2, text,
} from './common.js'

export const CASH_ACCOUNT_CODES = ['1001', '100201', '100202']

/** 校验并规范化会计期间，格式必须是 YYYY-MM。 */
export function normalizePeriod(value) {
  const period = text(value).slice(0, 7)
  if (!/^\d{4}-\d{2}$/.test(period) || Number(period.slice(5, 7)) < 1 || Number(period.slice(5, 7)) > 12) {
    throw new Error('会计期间格式应为 YYYY-MM。')
  }
  return period
}

export function isCashAccount(code) {
  return CASH_ACCOUNT_CODES.includes(text(code))
}

/** 目标期间所依据的期初快照期间：取不超过目标期间的最新一期。 */
function snapshotPeriodOf(db, period) {
  const row = get(db, 'SELECT MAX(period) AS period FROM opening_balances WHERE period <= ?', [period])
  return row && row.period ? text(row.period) : ''
}

function emptyBalance() {
  return { debit: 0, credit: 0 }
}

function accumulate(map, code, debit, credit) {
  const current = map.get(code) || emptyBalance()
  current.debit = round2(current.debit + debit)
  current.credit = round2(current.credit + credit)
  map.set(code, current)
}

function openingMapOf(db, period) {
  const map = new Map()
  const snapshot = snapshotPeriodOf(db, period)
  if (!snapshot) return map
  const rows = all(db, `SELECT account_code, SUM(debit) AS debit, SUM(credit) AS credit
    FROM opening_balances WHERE period = ? GROUP BY account_code`, [snapshot])
  for (const row of rows) accumulate(map, text(row.account_code), Number(row.debit) || 0, Number(row.credit) || 0)
  // 快照之后到目标期间之前（不含目标期间）的已过账发生额构成目标期间的期初
  const flows = all(db, `SELECT e.account_code, SUM(e.debit) AS debit, SUM(e.credit) AS credit
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period >= ? AND v.period < ? GROUP BY e.account_code`, [snapshot, period])
  for (const row of flows) accumulate(map, text(row.account_code), Number(row.debit) || 0, Number(row.credit) || 0)
  return map
}

function movementMapOf(db, period) {
  const map = new Map()
  const rows = all(db, `SELECT e.account_code, SUM(e.debit) AS debit, SUM(e.credit) AS credit
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? GROUP BY e.account_code`, [period])
  for (const row of rows) accumulate(map, text(row.account_code), Number(row.debit) || 0, Number(row.credit) || 0)
  return map
}

function withBalance(account, opening, movement) {
  const openingSigned = round2(opening.debit - opening.credit)
  const balance = round2(openingSigned + movement.debit - movement.credit)
  const row = {
    code: account.code,
    name: account.name,
    parent_code: account.parent_code,
    category: account.category,
    direction: account.direction,
    level: Number(account.level) || 1,
    is_leaf: Number(account.is_leaf) === 1,
    status: account.status,
    opening: openingSigned,
    opening_debit: openingSigned > 0 ? openingSigned : 0,
    opening_credit: openingSigned < 0 ? round2(-openingSigned) : 0,
    debit: round2(movement.debit),
    credit: round2(movement.credit),
    balance,
    end: balance,
    end_debit: balance > 0 ? balance : 0,
    end_credit: balance < 0 ? round2(-balance) : 0,
  }
  row.has_data = Math.abs(row.opening) > 0.004 || Math.abs(row.debit) > 0.004 || Math.abs(row.credit) > 0.004
  return row
}

/**
 * 一次加载目标期间全部科目的期初、本期发生与期末余额。
 * 报表与账簿共用这份口径，避免各处重复拼 SQL 造成口径漂移。
 */
export function loadLedger(db, periodInput) {
  const period = normalizePeriod(periodInput)
  const accounts = all(db, 'SELECT * FROM accounts ORDER BY code')
  const openingMap = openingMapOf(db, period)
  const movementMap = movementMapOf(db, period)
  const rows = accounts.map((account) => withBalance(
    account,
    openingMap.get(account.code) || emptyBalance(),
    movementMap.get(account.code) || emptyBalance(),
  ))
  const byCode = new Map(rows.map((row) => [row.code, row]))
  return { period, accounts, rows, byCode, snapshot: snapshotPeriodOf(db, period) }
}

/** 科目余额表：全部科目平铺，balance 为借方减贷方的累计期末余额。 */
export function accountsWithBalance(db, periodInput) {
  const ledger = loadLedger(db, periodInput)
  return {
    period: ledger.period,
    rows: ledger.rows,
    total: ledger.rows.length,
    snapshot: ledger.snapshot,
  }
}

/** 试算平衡：只列有期初、发生额或期末余额的明细科目，期初与期末按借贷方向拆分。 */
export function trialBalance(db, periodInput) {
  const ledger = loadLedger(db, periodInput)
  const rows = ledger.rows
    .filter((row) => row.is_leaf && row.has_data)
    .map((row) => ({
      account_code: row.code,
      account_name: row.name,
      category: row.category,
      direction: row.direction,
      opening_debit: row.opening_debit,
      opening_credit: row.opening_credit,
      debit: row.debit,
      credit: row.credit,
      end_debit: row.end_debit,
      end_credit: row.end_credit,
    }))
  const totals = {
    debit: 0, credit: 0, opening_debit: 0, opening_credit: 0, end_debit: 0, end_credit: 0,
  }
  for (const row of rows) {
    totals.debit = round2(totals.debit + row.debit)
    totals.credit = round2(totals.credit + row.credit)
    totals.opening_debit = round2(totals.opening_debit + row.opening_debit)
    totals.opening_credit = round2(totals.opening_credit + row.opening_credit)
    totals.end_debit = round2(totals.end_debit + row.end_debit)
    totals.end_credit = round2(totals.end_credit + row.end_credit)
  }
  return {
    period: ledger.period,
    rows,
    totals,
    balanced: Math.abs(totals.debit - totals.credit) < 0.01
      && Math.abs(totals.end_debit - totals.end_credit) < 0.01,
  }
}

/** 按科目编码前缀汇总科目及其下级的期初、发生额与期末余额。 */
function aggregateOf(ledger, codes) {
  let opening = 0
  let debit = 0
  let credit = 0
  for (const row of ledger.rows) {
    if (!codes.some((code) => row.code === code || row.code.startsWith(code))) continue
    opening = round2(opening + row.opening)
    debit = round2(debit + row.debit)
    credit = round2(credit + row.credit)
  }
  const end = round2(opening + debit - credit)
  return {
    opening,
    debit,
    credit,
    end,
    opening_debit: opening > 0 ? opening : 0,
    opening_credit: opening < 0 ? round2(-opening) : 0,
    end_debit: end > 0 ? end : 0,
    end_credit: end < 0 ? round2(-end) : 0,
  }
}

/**
 * 总账：按科目级别汇总本期发生额与期末余额。
 * 指定 account 时返回该科目及下级的明细科目；指定 level 时返回该级科目（含下级汇总）。
 */
export function generalLedger(db, periodInput, options = {}) {
  const ledger = loadLedger(db, periodInput)
  const account = text(options.account)
  const level = Number(options.level) || 0
  let scope = ledger.rows
  if (account) {
    if (!ledger.byCode.has(account)) throw new Error('会计科目不存在：' + account)
    scope = ledger.rows.filter((row) => row.code === account || row.code.startsWith(account))
  }
  let picked
  if (level > 0) picked = scope.filter((row) => row.level === level)
  else if (account) picked = scope.filter((row) => row.is_leaf)
  else picked = scope.filter((row) => row.is_leaf && row.has_data)
  const rows = picked.map((row) => {
    const totals = aggregateOf(ledger, [row.code])
    return {
      account_code: row.code,
      account_name: row.name,
      category: row.category,
      direction: row.direction,
      level: row.level,
      opening: totals.opening,
      opening_debit: totals.opening_debit,
      opening_credit: totals.opening_credit,
      debit: totals.debit,
      credit: totals.credit,
      end: totals.end,
      end_debit: totals.end_debit,
      end_credit: totals.end_credit,
      balance: totals.end,
    }
  })
  const totals = {
    opening: 0, debit: 0, credit: 0, end: 0, opening_debit: 0, opening_credit: 0, end_debit: 0, end_credit: 0,
  }
  for (const row of rows) {
    for (const key of Object.keys(totals)) totals[key] = round2(totals[key] + row[key])
  }
  return { period: ledger.period, account, level, rows, totals, total: rows.length }
}

/** 明细账：某科目在日期区间内的逐笔分录与余额，opening 为区间开始前的余额。 */
export function detailLedger(db, options = {}) {
  const account = text(options.account)
  if (!account) throw new Error('请选择要查询的会计科目。')
  const period = normalizePeriod(options.period || periodOfDate(options.from || options.to))
  const accountRow = get(db, 'SELECT * FROM accounts WHERE code = ?', [account])
  if (!accountRow) throw new Error('会计科目不存在：' + account)
  const from = text(options.from) || periodStart(period)
  const to = text(options.to) || periodEnd(period)
  if (from > to) throw new Error('开始日期不能晚于结束日期。')
  const prefix = account + '%'
  const openingPeriod = periodOfDate(from)
  const snapshot = snapshotPeriodOf(db, openingPeriod)
  let opening = 0
  if (snapshot) {
    const base = get(db, `SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances
      WHERE period = ? AND (account_code = ? OR account_code LIKE ?)`, [snapshot, account, prefix])
    opening = round2(opening + (base ? Number(base.n) : 0))
    const flows = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
      JOIN vouchers v ON v.id = e.voucher_id
      WHERE v.status = 'posted' AND v.period >= ? AND v.date < ? AND (e.account_code = ? OR e.account_code LIKE ?)`, [
      snapshot, from, account, prefix,
    ])
    opening = round2(opening + (flows ? Number(flows.n) : 0))
  }
  const entries = all(db, `SELECT e.id, e.line_no, e.account_code, e.account_name, e.summary,
      e.debit, e.credit, v.id AS voucher_id, v.number, v.date, v.type_code
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.date >= ? AND v.date <= ? AND (e.account_code = ? OR e.account_code LIKE ?)
    ORDER BY v.date, v.id, e.line_no, e.id`, [from, to, account, prefix])
  const page = Math.max(1, Number(options.page) || 1)
  const pageSize = Math.min(500, Math.max(1, Number(options.pageSize) || 50))
  const allRows = []
  let running = opening
  let debitTotal = 0
  let creditTotal = 0
  for (const entry of entries) {
    const debit = round2(entry.debit)
    const credit = round2(entry.credit)
    debitTotal = round2(debitTotal + debit)
    creditTotal = round2(creditTotal + credit)
    running = round2(running + debit - credit)
    allRows.push({
      id: Number(entry.id),
      date: entry.date,
      number: entry.number,
      type_code: entry.type_code,
      summary: entry.summary || entry.account_name,
      account_code: entry.account_code,
      debit,
      credit,
      balance: running,
      voucher_id: Number(entry.voucher_id),
    })
  }
  const offset = (page - 1) * pageSize
  return {
    period,
    account,
    account_name: accountRow.name,
    direction: accountRow.direction,
    from,
    to,
    opening,
    rows: allRows.slice(offset, offset + pageSize),
    total: allRows.length,
    page,
    pageSize,
    totals: { debit: debitTotal, credit: creditTotal, balance: round2(opening + debitTotal - creditTotal) },
  }
}

/**
 * 损益发生额：统计指定期间区间内收入、费用类科目的已过账发生额，不含结转凭证。
 * 收入按贷方净额、费用按借方净额返回正数，负数为红字冲回。
 */
export function profitLossOfRange(db, fromInput, toInput) {
  const start = normalizePeriod(fromInput)
  const end = normalizePeriod(toInput)
  const rows = all(db, `SELECT e.account_code, a.name, a.category, a.direction,
      SUM(e.debit) AS debit, SUM(e.credit) AS credit
    FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    JOIN accounts a ON a.code = e.account_code
    WHERE v.status = 'posted' AND v.source <> 'closing' AND v.period >= ? AND v.period <= ?
      AND a.category IN ('收入', '费用')
    GROUP BY e.account_code, a.name, a.category, a.direction
    ORDER BY e.account_code`, [start, end])
  const result = []
  let income = 0
  let expense = 0
  for (const row of rows) {
    const debit = Number(row.debit) || 0
    const credit = Number(row.credit) || 0
    const amount = round2(row.direction === 'credit' ? credit - debit : debit - credit)
    if (Math.abs(amount) < 0.004) continue
    if (row.category === '收入') income = round2(income + amount)
    else expense = round2(expense + amount)
    result.push({
      account_code: text(row.account_code),
      account_name: row.name,
      category: row.category,
      direction: row.direction,
      amount,
    })
  }
  return { from: start, to: end, rows: result, income, expense, profit: round2(income - expense) }
}

export function profitLossOfPeriod(db, periodInput) {
  const period = normalizePeriod(periodInput)
  return profitLossOfRange(db, period, period)
}

/**
 * 结转损益分录：收入科目转出（借方），费用科目转出（贷方），差额转入 4103 本年利润。
 * 返回的 debit / credit 已按分录方向填好，可直接交给 postAutoVoucher。
 */
export function closingEntriesOf(db, periodInput) {
  const pl = profitLossOfPeriod(db, periodInput)
  const entries = []
  for (const row of pl.rows) {
    const amount = Math.abs(row.amount)
    if (row.category === '收入') {
      entries.push({
        account_code: row.account_code,
        account_name: row.account_name,
        summary: '结转' + (row.account_name || row.account_code),
        debit: row.amount > 0 ? amount : 0,
        credit: row.amount > 0 ? 0 : amount,
      })
    } else {
      entries.push({
        account_code: row.account_code,
        account_name: row.account_name,
        summary: '结转' + (row.account_name || row.account_code),
        debit: row.amount > 0 ? 0 : amount,
        credit: row.amount > 0 ? amount : 0,
      })
    }
  }
  const profit = pl.profit
  if (Math.abs(profit) > 0.004) {
    entries.push({
      account_code: '4103',
      account_name: '本年利润',
      summary: '结转本年利润',
      debit: profit < 0 ? round2(-profit) : 0,
      credit: profit > 0 ? profit : 0,
    })
  }
  return { entries, profit, income: pl.income, expense: pl.expense, rows: pl.rows }
}

/** 现金类科目的期末余额合计，用于现金流量表的期初与期末现金。 */
export function cashBalanceOf(db, periodInput) {
  const ledger = loadLedger(db, periodInput)
  if (!ledger.snapshot) {
    // 期间早于最早的期初快照时，期初现金余额即快照期的现金期初
    const first = get(db, 'SELECT MIN(period) AS period FROM opening_balances')
    if (!first || !first.period) return 0
    const row = get(db, `SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances
      WHERE period = ? AND account_code IN ('1001', '100201', '100202')`, [first.period])
    return round2(row ? row.n : 0)
  }
  let total = 0
  for (const row of ledger.rows) {
    if (isCashAccount(row.code) && row.has_data) total = round2(total + row.balance)
  }
  return total
}
