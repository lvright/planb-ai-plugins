/**
 * 期末处理：结转损益、结账与反结账。
 *
 * 结账前必须满足三个硬条件：本期凭证全部过账、损益已经结转且与本期的损益一致、
 * 本期试算平衡；结账后期间只读，company.current_period 推进到下一期并自动建期。
 * 反结账只允许针对下一期尚未结账的最近一期，并回退当前期间，不自动删除结转凭证。
 */
import {
  addPeriod, get, nowStamp, round2, run, text, transaction,
} from './common.js'
import { ensureNextPeriod, periodOf } from './period.js'
import {
  assertPeriodOpen, periodRow, postAutoVoucher, removeAutoVouchers,
} from './voucher.js'
import {
  closingEntriesOf, normalizePeriod, profitLossOfPeriod,
} from './ledger.js'

export function periodLabelOf(year, month) {
  return Number(year) + ' 年第 ' + Number(month) + ' 期'
}

/** 期间行统一视图，供结账相关接口返回。 */
export function periodView(row) {
  if (!row) return null
  const period = String(row.year) + '-' + String(row.month).padStart(2, '0')
  return {
    id: Number(row.id),
    year: Number(row.year),
    month: Number(row.month),
    period,
    label: periodLabelOf(row.year, row.month),
    status: row.status,
    start_date: row.start_date,
    end_date: row.end_date,
    closed_at: row.closed_at || null,
    closed_by: row.closed_by || '',
  }
}

function periodOfPeriod(db, period) {
  const start = normalizePeriod(period)
  return get(db, 'SELECT * FROM periods WHERE year = ? AND month = ?', [
    Number(start.slice(0, 4)), Number(start.slice(5, 7)),
  ])
}

/** 凭证审核状态统计，用于结账检查。 */
export function voucherStatsOf(db, period) {
  const row = get(db, `SELECT COUNT(*) AS total,
      SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft,
      SUM(CASE WHEN status = 'audited' THEN 1 ELSE 0 END) AS audited,
      SUM(CASE WHEN status = 'posted' THEN 1 ELSE 0 END) AS posted
    FROM vouchers WHERE period = ?`, [period])
  return {
    total: row ? Number(row.total) || 0 : 0,
    draft: row ? Number(row.draft) || 0 : 0,
    audited: row ? Number(row.audited) || 0 : 0,
    posted: row ? Number(row.posted) || 0 : 0,
  }
}

/** 本期结转损益凭证及其记录的利润（4103 贷方减借方）。 */
export function closingVoucherOf(db, period) {
  const voucher = get(db, `SELECT * FROM vouchers WHERE period = ? AND source = 'closing'
    ORDER BY id DESC LIMIT 1`, [period])
  if (!voucher) return null
  const profitRow = get(db, `SELECT COALESCE(SUM(credit - debit), 0) AS n FROM voucher_entries
    WHERE voucher_id = ? AND account_code = '4103'`, [Number(voucher.id)])
  return { ...voucher, profit: round2(profitRow ? profitRow.n : 0) }
}

/** 本期已过账凭证的借贷合计与差额。 */
export function trialTotalsOf(db, period) {
  const row = get(db, `SELECT COALESCE(SUM(e.debit), 0) AS debit, COALESCE(SUM(e.credit), 0) AS credit
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ?`, [period])
  const debit = round2(row ? row.debit : 0)
  const credit = round2(row ? row.credit : 0)
  return { debit, credit, difference: round2(debit - credit), balanced: Math.abs(debit - credit) < 0.01 }
}

/**
 * 结账检查：返回逐项检查结果与能否结账。
 * 结转检查会比对结转凭证记入 4103 的利润与本期重算利润，防止结转后又改了凭证。
 */
export function closingChecks(db, periodInput) {
  const period = normalizePeriod(periodInput)
  const row = periodRow(db, period)
  if (!row) throw new Error('会计期间不存在：' + period + '。')
  const previousPeriod = addPeriod(period, -1)
  const previousRow = periodOfPeriod(db, previousPeriod)
  const previousClosed = !previousRow || previousRow.status === 'closed'
  const nextPeriod = addPeriod(period, 1)
  const nextRow = periodOfPeriod(db, nextPeriod)
  const nextClosed = Boolean(nextRow && nextRow.status === 'closed')
  const stats = voucherStatsOf(db, period)
  const closingVoucher = closingVoucherOf(db, period)
  const pl = profitLossOfPeriod(db, period)
  const trial = trialTotalsOf(db, period)
  const closingOk = Boolean(closingVoucher && closingVoucher.status === 'posted')
    && Math.abs(closingVoucher.profit - pl.profit) < 0.01
  const checks = [
    {
      key: 'period',
      label: '会计期间状态',
      ok: row.status === 'open',
      detail: row.status === 'open' ? '本期为开放期间' : '本期已结账，不能重复结账',
    },
    {
      key: 'vouchers',
      label: '本期凭证全部审核过账',
      ok: stats.draft === 0 && stats.audited === 0,
      detail: '凭证共 ' + stats.total + ' 张，未审核 ' + stats.draft + ' 张，已审核未过账 ' + stats.audited + ' 张，已过账 ' + stats.posted + ' 张',
    },
    {
      key: 'closing',
      label: '损益已结转且金额一致',
      ok: closingOk,
      detail: closingVoucher
        ? '结转凭证 ' + closingVoucher.number + ' 记录利润 ' + closingVoucher.profit.toFixed(2) + '，本期重算利润 ' + pl.profit.toFixed(2)
        : '本期尚未执行结转损益，本期重算利润 ' + pl.profit.toFixed(2),
    },
    {
      key: 'trial',
      label: '本期试算平衡',
      ok: trial.balanced,
      detail: '已过账凭证借方 ' + trial.debit.toFixed(2) + '，贷方 ' + trial.credit.toFixed(2),
    },
  ]
  return {
    period,
    row,
    stats,
    closingVoucher,
    profitLoss: pl,
    trial,
    checks,
    // 检查项保持原有四项口径；上一期已结账作为结账前置资格单独参与 canClose
    canClose: previousClosed && checks.every((check) => check.ok),
    canReopen: row.status === 'closed' && !nextClosed,
    previousPeriod,
    nextPeriod,
    previousClosed,
    nextClosed,
  }
}

/** 单个期间的结账 / 反结账资格，供期间列表逐行判断动作可见性。 */
export function periodEligibility(db, row) {
  if (!row) return { previousClosed: false, nextClosed: false, canClose: false, canReopen: false }
  const period = String(row.year) + '-' + String(row.month).padStart(2, '0')
  const previousRow = periodOfPeriod(db, addPeriod(period, -1))
  const nextRow = periodOfPeriod(db, addPeriod(period, 1))
  const previousClosed = !previousRow || previousRow.status === 'closed'
  const nextClosed = Boolean(nextRow && nextRow.status === 'closed')
  if (String(row.status) !== 'open') {
    return { previousClosed, nextClosed, canClose: false, canReopen: row.status === 'closed' && !nextClosed }
  }
  let canClose = false
  try {
    canClose = closingChecks(db, period).canClose
  } catch {
    canClose = false
  }
  return { previousClosed, nextClosed, canClose, canReopen: false }
}

/** 结转损益预览：列出将要生成的结转分录与结账检查。 */
export function closingPreview(db, periodInput) {
  const result = closingChecks(db, periodInput)
  const closing = closingEntriesOf(db, result.period)
  return {
    period: result.period,
    label: result.period + ' 结转损益',
    profit: result.profitLoss.profit,
    income: result.profitLoss.income,
    expense: result.profitLoss.expense,
    entries: closing.entries,
    checks: result.checks,
    canClose: result.canClose,
    canReopen: result.canReopen,
    previousPeriod: result.previousPeriod,
    nextPeriod: result.nextPeriod,
    previousClosed: result.previousClosed,
    nextClosed: result.nextClosed,
    profitLossRows: result.profitLoss.rows,
    closingVoucher: result.closingVoucher,
    stats: result.stats,
  }
}

/** 生成或重建本期结转损益凭证，返回凭证与利润。 */
export function executeClosing(db, periodInput) {
  const period = normalizePeriod(periodInput)
  assertPeriodOpen(db, period)
  const pl = profitLossOfPeriod(db, period)
  if (!pl.rows.length) throw new Error('本期没有需要结转的损益类发生额。')
  const closing = closingEntriesOf(db, period)
  const removed = removeAutoVouchers(db, 'closing', period)
  const voucher = postAutoVoucher(db, {
    date: get(db, 'SELECT end_date FROM periods WHERE year = ? AND month = ?', [
      Number(period.slice(0, 4)), Number(period.slice(5, 7)),
    ]).end_date,
    period,
    type_code: '转',
    source: 'closing',
    source_id: period,
    summary: period + ' 结转损益',
    entries: closing.entries,
  })
  return { voucher, profit: pl.profit, income: pl.income, expense: pl.expense, regenerated: removed > 0 }
}

/**
 * 结账：按顺序校验上一期已结账、本期凭证全部过账、损益结转一致、试算平衡，
 * 然后把期间置为已结账并推进公司当前期间（下一期不存在时自动创建）。
 */
export function closePeriod(db, yearInput, monthInput, actor) {
  const year = Number(yearInput)
  const month = Number(monthInput)
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('请填写正确的结账年份与月份。')
  }
  const period = year + '-' + String(month).padStart(2, '0')
  const row = periodOf(db, year, month)
  if (!row) throw new Error('会计期间不存在：' + period + '。')
  if (row.status === 'closed') throw new Error(period + ' 已结账，不能重复结账。')
  const previousPeriod = addPeriod(period, -1)
  const previous = periodOfPeriod(db, previousPeriod)
  if (previous && previous.status !== 'closed') {
    throw new Error('上一期 ' + previousPeriod + ' 尚未结账，请按顺序结账。')
  }
  const stats = voucherStatsOf(db, period)
  if (stats.draft > 0) throw new Error('本期还有 ' + stats.draft + ' 张凭证未审核，请先审核并过账。')
  if (stats.audited > 0) throw new Error('本期还有 ' + stats.audited + ' 张凭证已审核未过账，请先过账。')
  const closingVoucher = closingVoucherOf(db, period)
  if (!closingVoucher || closingVoucher.status !== 'posted') {
    throw new Error('本期损益尚未结转，请先执行结转损益。')
  }
  const pl = profitLossOfPeriod(db, period)
  if (Math.abs(closingVoucher.profit - pl.profit) > 0.01) {
    throw new Error('结转损益凭证与本期损益不一致（凭证 ' + closingVoucher.profit.toFixed(2) + '，重算 ' + pl.profit.toFixed(2) + '），请重新执行结转损益。')
  }
  const trial = trialTotalsOf(db, period)
  if (!trial.balanced) throw new Error('本期试算不平衡（借方 ' + trial.debit.toFixed(2) + '，贷方 ' + trial.credit.toFixed(2) + '），不能结账。')
  const next = ensureNextPeriod(db, period)
  transaction(db, () => {
    run(db, 'UPDATE periods SET status = ?, closed_at = ?, closed_by = ? WHERE id = ?', [
      'closed', nowStamp(), text(actor, '财务主管'), Number(row.id),
    ])
    const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
    const nextPeriod = String(next.year) + '-' + String(next.month).padStart(2, '0')
    // 只有当前期间尚未越过本期时才推进，避免结旧账把当前期间回退
    if (!company || company.current_period <= period) {
      run(db, 'UPDATE company SET current_period = ?, updated_at = ? WHERE id = 1', [nextPeriod, nowStamp()])
    }
  })
  return { period: periodView(periodOf(db, year, month)), nextPeriod: periodView(periodOf(db, next.year, next.month)) }
}

/**
 * 反结账：只允许下一期尚未结账的最近一期，回退公司当前期间。
 * 已生成的结转损益凭证保留不动，用户可再次执行结转损益重建。
 */
export function reopenPeriod(db, yearInput, monthInput, actor) {
  const year = Number(yearInput)
  const month = Number(monthInput)
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('请填写正确的反结账年份与月份。')
  }
  const period = year + '-' + String(month).padStart(2, '0')
  const row = periodOf(db, year, month)
  if (!row) throw new Error('会计期间不存在：' + period + '。')
  if (row.status !== 'closed') throw new Error(period + ' 未结账，无需反结账。')
  const nextPeriod = addPeriod(period, 1)
  const next = periodOfPeriod(db, nextPeriod)
  if (next && next.status === 'closed') {
    throw new Error('下一期 ' + nextPeriod + ' 已结账，请先反结账下一期。')
  }
  transaction(db, () => {
    run(db, 'UPDATE periods SET status = ?, closed_at = NULL, closed_by = ? WHERE id = ?', ['open', '', Number(row.id)])
    const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
    if (!company || company.current_period > period) {
      run(db, 'UPDATE company SET current_period = ?, updated_at = ? WHERE id = 1', [period, nowStamp()])
    }
  })
  return { period: periodView(periodOf(db, year, month)), reopenedBy: text(actor, '财务主管') }
}
