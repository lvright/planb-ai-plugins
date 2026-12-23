/**
 * 财务核算路由：会计期间、凭证、账簿、三大报表、期末结转与结账、财务分析。
 *
 * 所有金额与借贷平衡校验都在服务层完成，这里只做参数解析、期间默认值与响应组装，
 * 错误信息直接抛中文原因，由路由器转成 400 {ok:false,error}。
 */
import { get, int, round2, text } from '../services/common.js'
import { currentPeriodOf, ensurePeriod, listPeriods, periodOf } from '../services/period.js'
import {
  auditVoucher, createVoucher, deleteVoucher, getVoucher, listVouchers,
  postVoucher, unauditVoucher, unpostVoucher, updateVoucher, voucherTypeName,
} from '../services/voucher.js'
import {
  accountsWithBalance, generalLedger, normalizePeriod, trialBalance, detailLedger,
} from '../services/ledger.js'
import { openingBalancesOf, saveOpeningBalances } from '../services/opening-balances.js'
import {
  balanceSheet, cashFlow, cashFlowItems, financialAnalysis, incomeStatement,
} from '../services/statements.js'
import {
  closePeriod, closingPreview, executeClosing, periodEligibility, periodView, reopenPeriod,
} from '../services/closing.js'
import { queryText, requireId } from './helpers.js'

/** 解析期间：优先 query / body 的 period，缺省用公司当前期间。 */
function periodOfRequest(api) {
  const value = queryText(api.query, 'period') || text(api.body && api.body.period)
  if (value) return normalizePeriod(value)
  const current = currentPeriodOf(api.db)
  if (!current) throw new Error('公司当前会计期间未设置，请先在系统设置中维护。')
  return normalizePeriod(current)
}

/** 读取整数查询参数；空值或非法值回落到默认值。 */
function intQuery(query, name, fallback) {
  const raw = queryText(query, name)
  if (raw === '') return fallback
  const value = Number(raw)
  return Number.isFinite(value) ? Math.trunc(value) : fallback
}

/** 分页参数：默认每页 20 条，上限 500 条。 */
function pageOf(query, defaultPageSize = 20) {
  return {
    page: Math.max(1, intQuery(query, 'page', 1)),
    pageSize: Math.min(500, Math.max(1, intQuery(query, 'pageSize', defaultPageSize))),
  }
}

/** 凭证列表筛选条件，列表与汇总共用同一套，避免两处口径漂移。 */
function voucherFilterOf(api) {
  const { page, pageSize } = pageOf(api.query, 20)
  return {
    period: queryText(api.query, 'period'),
    status: queryText(api.query, 'status'),
    type: queryText(api.query, 'type'),
    source: queryText(api.query, 'source'),
    q: queryText(api.query, 'q'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page,
    pageSize,
  }
}

function voucherWhereOf(filter) {
  const clauses = []
  const params = []
  if (text(filter.period)) { clauses.push('v.period = ?'); params.push(text(filter.period)) }
  if (text(filter.status)) { clauses.push('v.status = ?'); params.push(text(filter.status)) }
  if (text(filter.type)) { clauses.push('v.type_code = ?'); params.push(text(filter.type)) }
  if (text(filter.source)) { clauses.push('v.source = ?'); params.push(text(filter.source)) }
  if (text(filter.from)) { clauses.push('v.date >= ?'); params.push(text(filter.from)) }
  if (text(filter.to)) { clauses.push('v.date <= ?'); params.push(text(filter.to)) }
  if (text(filter.q)) {
    clauses.push('(v.summary LIKE ? OR v.number LIKE ? OR EXISTS (SELECT 1 FROM voucher_entries e WHERE e.voucher_id = v.id AND (e.account_name LIKE ? OR e.summary LIKE ?)))')
    const like = '%' + text(filter.q) + '%'
    params.push(like, like, like, like)
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

function voucherSummaryOf(db, filter) {
  const { where, params } = voucherWhereOf(filter)
  const row = get(db, 'SELECT COUNT(*) AS count,' +
    " SUM(CASE WHEN v.status = 'draft' THEN 1 ELSE 0 END) AS draft," +
    " SUM(CASE WHEN v.status = 'audited' THEN 1 ELSE 0 END) AS audited," +
    " SUM(CASE WHEN v.status = 'posted' THEN 1 ELSE 0 END) AS posted," +
    ' COALESCE(SUM((SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e WHERE e.voucher_id = v.id)), 0) AS amount' +
    ' FROM vouchers v' + where, params)
  return {
    count: row ? Number(row.count) || 0 : 0,
    draft: row ? Number(row.draft) || 0 : 0,
    audited: row ? Number(row.audited) || 0 : 0,
    posted: row ? Number(row.posted) || 0 : 0,
    amount: row ? round2(row.amount) : 0,
  }
}

function batchOf(api, action) {
  const ids = Array.isArray(api.body && api.body.ids) ? api.body.ids : []
  if (!ids.length) throw new Error('请选择要处理的凭证。')
  let processed = 0
  const failed = []
  for (const raw of ids) {
    const id = Number(raw)
    try {
      if (!id || id < 1) throw new Error('凭证 ID 不合法。')
      const voucher = action(id)
      if (!voucher) throw new Error('凭证不存在。')
      processed += 1
    } catch (error) {
      failed.push({ id: Number.isFinite(id) ? id : raw, error: error && error.message ? error.message : String(error) })
    }
  }
  api.audit('voucher.batch', 'voucher', '', JSON.stringify({ processed, failed: failed.length }))
  return { processed, failed }
}

export const routes = [
  ['GET', '/accounting/periods', (api) => {
    // 逐行附带结账 / 反结账资格，页面据此直接隐藏不可执行的动作，不依赖点击后报错
    const rows = listPeriods(api.db).map((row) => ({
      ...periodView(row),
      ...periodEligibility(api.db, row),
    }))
    const company = get(api.db, 'SELECT current_period FROM company WHERE id = 1')
    return { rows, total: rows.length, currentPeriod: company ? company.current_period : '' }
  }],
  ['POST', '/accounting/periods', (api) => {
    const year = int(api.body.year)
    const month = int(api.body.month)
    if (!year || year < 2000 || year > 2100) throw new Error('请填写正确的会计年度（2000-2100）。')
    if (!month || month < 1 || month > 12) throw new Error('请填写正确的会计月份（1-12）。')
    if (periodOf(api.db, year, month)) throw new Error('会计期间已存在：' + year + '-' + String(month).padStart(2, '0') + '。')
    const row = ensurePeriod(api.db, year, month)
    api.audit('period.create', 'period', String(year) + '-' + String(month).padStart(2, '0'), '')
    return { row: periodView(row) }
  }],
  ['POST', '/accounting/periods/:year/:month/close', (api) => {
    const result = closePeriod(api.db, api.params.year, api.params.month, api.body.closed_by || api.body.actor)
    api.audit('period.close', 'period', result.period.period, JSON.stringify({ nextPeriod: result.nextPeriod.period }))
    return result
  }],
  ['POST', '/accounting/periods/:year/:month/reopen', (api) => {
    const result = reopenPeriod(api.db, api.params.year, api.params.month, api.body.actor)
    api.audit('period.reopen', 'period', result.period.period, '')
    return result
  }],
  ['GET', '/accounting/accounts', (api) => accountsWithBalance(api.db, periodOfRequest(api))],
  ['GET', '/accounting/opening-balances', (api) => openingBalancesOf(api.db, queryText(api.query, 'period'))],
  ['PUT', '/accounting/opening-balances', (api) => saveOpeningBalances(api.db, api.body, {
    // 审计与期初替换在同一事务内写入，改账和留痕不会只成功一半
    audit: (info) => api.audit('opening.save', 'opening_balance', info.period, JSON.stringify({
      rows: info.rows, debit: info.debit, credit: info.credit,
    })),
  })],
  ['GET', '/accounting/vouchers', (api) => {
    const filter = voucherFilterOf(api)
    const data = listVouchers(api.db, filter)
    return {
      rows: data.rows.map((row) => ({ ...row, type_name: voucherTypeName(row.type_code) })),
      total: data.total,
      page: data.page,
      pageSize: data.pageSize,
      summary: voucherSummaryOf(api.db, filter),
    }
  }],
  ['POST', '/accounting/vouchers', (api) => {
    const body = api.body || {}
    if (body.id) {
      const voucher = updateVoucher(api.db, body.id, body)
      api.audit('voucher.update', 'voucher', String(voucher.id), voucher.number)
      return { voucher }
    }
    const voucher = createVoucher(api.db, body)
    api.audit('voucher.create', 'voucher', String(voucher.id), voucher.number)
    return { voucher }
  }],
  ['POST', '/accounting/vouchers/batch-audit', (api) => batchOf(api, (id) => auditVoucher(api.db, id, api.body.auditor))],
  ['POST', '/accounting/vouchers/batch-post', (api) => batchOf(api, (id) => postVoucher(api.db, id))],
  ['GET', '/accounting/vouchers/:id', (api) => {
    const voucher = getVoucher(api.db, requireId(api.params.id, '凭证 ID 不合法。'))
    if (!voucher) throw new Error('凭证不存在。')
    return { voucher }
  }],
  ['DELETE', '/accounting/vouchers/:id', (api) => {
    const id = requireId(api.params.id, '凭证 ID 不合法。')
    const result = deleteVoucher(api.db, id)
    api.audit('voucher.delete', 'voucher', String(id), '')
    return result
  }],
  ['POST', '/accounting/vouchers/:id/audit', (api) => {
    const id = requireId(api.params.id, '凭证 ID 不合法。')
    const voucher = auditVoucher(api.db, id, api.body.auditor)
    api.audit('voucher.audit', 'voucher', String(id), voucher.number)
    return { voucher }
  }],
  ['POST', '/accounting/vouchers/:id/unaudit', (api) => {
    const id = requireId(api.params.id, '凭证 ID 不合法。')
    const voucher = unauditVoucher(api.db, id)
    api.audit('voucher.unaudit', 'voucher', String(id), voucher.number)
    return { voucher }
  }],
  ['POST', '/accounting/vouchers/:id/post', (api) => {
    const id = requireId(api.params.id, '凭证 ID 不合法。')
    const voucher = postVoucher(api.db, id)
    api.audit('voucher.post', 'voucher', String(id), voucher.number)
    return { voucher }
  }],
  ['POST', '/accounting/vouchers/:id/unpost', (api) => {
    const id = requireId(api.params.id, '凭证 ID 不合法。')
    const voucher = unpostVoucher(api.db, id)
    api.audit('voucher.unpost', 'voucher', String(id), voucher.number)
    return { voucher }
  }],
  ['GET', '/accounting/trial-balance', (api) => trialBalance(api.db, periodOfRequest(api))],
  ['GET', '/accounting/general-ledger', (api) => generalLedger(api.db, periodOfRequest(api), {
    account: queryText(api.query, 'account'),
    level: intQuery(api.query, 'level', 0),
  })],
  ['GET', '/accounting/detail-ledger', (api) => detailLedger(api.db, {
    account: queryText(api.query, 'account'),
    period: periodOfRequest(api),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: intQuery(api.query, 'page', 1),
    pageSize: intQuery(api.query, 'pageSize', 50),
  })],
  ['GET', '/accounting/balance-sheet', (api) => balanceSheet(api.db, periodOfRequest(api))],
  ['GET', '/accounting/income-statement', (api) => incomeStatement(api.db, periodOfRequest(api))],
  ['GET', '/accounting/cash-flow', (api) => cashFlow(api.db, periodOfRequest(api))],
  ['GET', '/accounting/cash-flow-items', (api) => cashFlowItems(api.db)],
  ['GET', '/accounting/closing/preview', (api) => closingPreview(api.db, periodOfRequest(api))],
  ['POST', '/accounting/closing/execute', (api) => {
    const period = periodOfRequest(api)
    const result = executeClosing(api.db, period)
    api.audit('closing.execute', 'period', period, JSON.stringify({ voucherId: result.voucher.id, profit: result.profit }))
    return result
  }],
  ['GET', '/accounting/financial-analysis', (api) => financialAnalysis(api.db, periodOfRequest(api))],
]
