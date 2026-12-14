/**
 * 期初余额：账套启用期间的开账录入与只读查询。
 *
 * 期初数据只有一个来源：opening_balances 按期间保存的期初快照。启用期间允许整批
 * 替换期初以支持新账套开账；一旦该期间结账或出现已过账凭证即转只读，避免期初被
 * 事后改写。启用期间之后的期间不落快照，期初由最新快照加已过账凭证推导（ledger.js）。
 */
import {
  all, get, round2, run, text, transaction,
} from './common.js'
import { loadLedger, normalizePeriod } from './ledger.js'

/** 借贷差额容差，小于 0.01 视为平衡。 */
const BALANCE_EPSILON = 0.01

/** 公司账套启用期间；档案缺失或格式异常时回落到当前期间，保证接口始终可用。 */
export function startPeriodOf(db) {
  const company = get(db, 'SELECT start_period, current_period FROM company WHERE id = 1') || {}
  const start = text(company.start_period)
  if (/^\d{4}-\d{2}$/.test(start)) return start
  const current = text(company.current_period)
  return /^\d{4}-\d{2}$/.test(current) ? current : '2026-01'
}

function periodRowOf(db, period) {
  return get(db, 'SELECT * FROM periods WHERE year = ? AND month = ?', [
    Number(period.slice(0, 4)), Number(period.slice(5, 7)),
  ])
}

function postedVoucherCountOf(db, period) {
  const row = get(db, "SELECT COUNT(*) AS n FROM vouchers WHERE status = 'posted' AND period = ?", [period])
  return row ? Number(row.n) || 0 : 0
}

function postedVoucherCountBefore(db, period) {
  const row = get(db, "SELECT COUNT(*) AS n FROM vouchers WHERE status = 'posted' AND period < ?", [period])
  return row ? Number(row.n) || 0 : 0
}

/** 仍留有期初的非启用明细科目：整批替换会误删它们的余额，保存前先拦下来。 */
function blockedOpeningCodesOf(db, period) {
  return all(db, `SELECT ob.account_code FROM opening_balances ob
    JOIN accounts a ON a.code = ob.account_code
    WHERE ob.period = ? AND (ABS(ob.debit) > 0.004 OR ABS(ob.credit) > 0.004)
      AND (a.is_leaf <> 1 OR a.status <> 'active')
    ORDER BY ob.account_code`, [period]).map((row) => text(row.account_code))
}

/**
 * 启用期间可否修改期初：仅启用期间、未结账、无已过账凭证（含启用期间之前）时可编辑。
 * 有已过账凭证后再改期初会让试算平衡与已出报表口径漂移，因此一律转只读并给出原因。
 */
export function openingEditabilityOf(db, period, startPeriod) {
  if (period !== startPeriod) {
    return {
      editable: false,
      reason: '仅账套启用期间（' + startPeriod + '）可录入期初余额；'
        + period + ' 的期初由启用期间期初加已过账凭证自动推导，只能查看与打印。',
    }
  }
  const row = periodRowOf(db, period)
  if (row && row.status === 'closed') {
    return {
      editable: false,
      reason: '启用期间 ' + period + ' 已结账，期初余额只读；如需修改请先在「期末结账」反结账。',
    }
  }
  const posted = postedVoucherCountOf(db, period)
  if (posted > 0) {
    return {
      editable: false,
      reason: '启用期间已有 ' + posted + ' 张已过账凭证，期初余额只读；如需调整请先反过账相关凭证。',
    }
  }
  const before = postedVoucherCountBefore(db, period)
  if (before > 0) {
    return {
      editable: false,
      reason: '启用期间之前已存在 ' + before + ' 张已过账凭证，为避免账簿口径漂移，期初余额只读。',
    }
  }
  return { editable: true, reason: '' }
}

/**
 * 期初余额视图：覆盖全部启用的明细科目，没有期初的科目也返回 0，
 * 便于客户端整表编辑并一次性提交。金额按借贷方向拆成两列。
 */
export function openingBalancesOf(db, periodInput) {
  const startPeriod = startPeriodOf(db)
  const input = text(periodInput)
  const period = input ? normalizePeriod(input) : startPeriod
  const ledger = loadLedger(db, period)
  const rows = ledger.rows
    .filter((row) => row.is_leaf && text(row.status, 'active') === 'active')
    .map((row) => ({
      account_code: row.code,
      account_name: row.name,
      category: row.category,
      direction: row.direction,
      level: row.level,
      is_leaf: true,
      debit: round2(row.opening_debit),
      credit: round2(row.opening_credit),
    }))
  const totals = { debit: 0, credit: 0 }
  for (const row of rows) {
    totals.debit = round2(totals.debit + row.debit)
    totals.credit = round2(totals.credit + row.credit)
  }
  const edit = openingEditabilityOf(db, period, startPeriod)
  return {
    period,
    start_period: startPeriod,
    editable: edit.editable,
    editable_reason: edit.reason,
    rows,
    totals,
    balanced: Math.abs(totals.debit - totals.credit) < BALANCE_EPSILON,
    snapshot: text(ledger.snapshot),
  }
}

function amountOf(value, accountCode, label) {
  if (value === undefined || value === null || text(value) === '') return 0
  const number = Number(value)
  if (!Number.isFinite(number)) throw new Error('科目 ' + accountCode + ' 的' + label + '金额不是有效数字。')
  if (number < 0) throw new Error('科目 ' + accountCode + ' 的' + label + '金额不能为负数。')
  return round2(number)
}

function moneyText(value) {
  return round2(value).toFixed(2)
}

/**
 * 保存启用期间期初余额：先完成科目、金额与借贷平衡校验，再在事务内按期间
 * 删旧插新（只存非零行）。审计回调放在同一事务里，保证改账与留痕同时成功。
 */
export function saveOpeningBalances(db, payload = {}, options = {}) {
  const body = payload && typeof payload === 'object' ? payload : {}
  const startPeriod = startPeriodOf(db)
  const period = normalizePeriod(text(body.period) || startPeriod)
  const edit = openingEditabilityOf(db, period, startPeriod)
  if (!edit.editable) throw new Error(edit.reason)
  if (!Array.isArray(body.rows)) throw new Error('请提交期初余额明细（rows 数组）。')
  const blocked = blockedOpeningCodesOf(db, period)
  if (blocked.length) {
    throw new Error('科目 ' + blocked.join('、') + ' 已停用或不是明细科目，但仍留有期初余额；'
      + '请先恢复启用或在科目表中清理后再保存，避免整批替换时丢失余额。')
  }
  const activeLeaves = new Map(all(db, "SELECT * FROM accounts WHERE is_leaf = 1 AND status = 'active'")
    .map((row) => [text(row.code), row]))
  const seen = new Set()
  const records = []
  let debitTotal = 0
  let creditTotal = 0
  for (const input of body.rows) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new Error('期初余额明细格式不正确，应为 { account_code, debit, credit }。')
    }
    const code = text(input.account_code)
    if (!code) throw new Error('期初余额明细缺少科目编码。')
    if (seen.has(code)) throw new Error('科目 ' + code + ' 重复提交，请合并后保存。')
    seen.add(code)
    if (!activeLeaves.has(code)) {
      const existing = get(db, 'SELECT * FROM accounts WHERE code = ?', [code])
      if (!existing) throw new Error('会计科目不存在：' + code + '。')
      if (Number(existing.is_leaf) !== 1) throw new Error('会计科目 ' + code + ' 不是明细科目，期初余额只能录入明细科目。')
      throw new Error('会计科目 ' + code + ' 已停用，不能录入期初余额。')
    }
    const debit = amountOf(input.debit, code, '借方')
    const credit = amountOf(input.credit, code, '贷方')
    if (debit > 0 && credit > 0) throw new Error('科目 ' + code + ' 不能同时录入借方和贷方期初。')
    if (debit < 0.005 && credit < 0.005) continue
    records.push({ account_code: code, debit, credit })
    debitTotal = round2(debitTotal + debit)
    creditTotal = round2(creditTotal + credit)
  }
  const difference = round2(debitTotal - creditTotal)
  if (Math.abs(difference) >= BALANCE_EPSILON) {
    throw new Error('期初余额借贷不平衡：借方合计 ' + moneyText(debitTotal)
      + '，贷方合计 ' + moneyText(creditTotal) + '，差额 ' + moneyText(Math.abs(difference))
      + '；请调整后重新保存。')
  }
  records.sort((left, right) => left.account_code.localeCompare(right.account_code))
  transaction(db, () => {
    // 整批替换：先清空本期间快照，再写入非零行，避免残留已被清空的科目
    run(db, 'DELETE FROM opening_balances WHERE period = ?', [period])
    for (const record of records) {
      run(db, 'INSERT INTO opening_balances (period, account_code, debit, credit, aux) VALUES (?, ?, ?, ?, ?)',
        [period, record.account_code, record.debit, record.credit, ''])
    }
    if (typeof options.audit === 'function') {
      options.audit({ period, rows: records.length, debit: debitTotal, credit: creditTotal })
    }
  })
  return { ...openingBalancesOf(db, period), saved_rows: records.length }
}
