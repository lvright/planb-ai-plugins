/**
 * 凭证引擎：校验、编号、审核、过账、反过账与自动凭证。
 *
 * 所有业务单据生成的凭证统一从这里入库，保证借贷平衡、科目可用、
 * 会计期间未结账这三个硬约束只有一处实现。已过账凭证不提供修改，
 * 只能反过账后回到已审核状态再改，符合财务留痕习惯。
 */
import {
  all, get, nextVoucherNumber, nowStamp, periodOfDate, round2, run, text, transaction,
} from './common.js'

const VOUCHER_TYPES = {
  记: '记账凭证',
  收: '收款凭证',
  付: '付款凭证',
  转: '转账凭证',
}

export function voucherTypeName(code) {
  return VOUCHER_TYPES[text(code, '记')] || text(code)
}

export function accountOf(db, code) {
  return get(db, 'SELECT * FROM accounts WHERE code = ?', [text(code)])
}

export function periodRow(db, period) {
  return get(db, 'SELECT * FROM periods WHERE year = ? AND month = ?', [
    Number(text(period).slice(0, 4)), Number(text(period).slice(5, 7)),
  ])
}

export function assertPeriodOpen(db, period) {
  const row = periodRow(db, period)
  if (!row) throw new Error('会计期间不存在：' + period)
  if (row.status === 'closed') throw new Error(period + ' 已结账，请先反结账再操作。')
  return row
}

export function normalizeEntry(db, entry, lineNo) {
  const accountCode = text(entry.account_code || entry.accountCode)
  if (!accountCode) throw new Error('第 ' + lineNo + ' 行缺少会计科目。')
  const account = accountOf(db, accountCode)
  if (!account) throw new Error('第 ' + lineNo + ' 行科目不存在：' + accountCode)
  if (account.status !== 'active') throw new Error('第 ' + lineNo + ' 行科目已停用：' + accountCode)
  if (!account.is_leaf) throw new Error('第 ' + lineNo + ' 行科目「' + account.name + '」不是明细科目，不能直接记账。')
  const debit = round2(entry.debit)
  const credit = round2(entry.credit)
  if (debit < 0 || credit < 0) throw new Error('第 ' + lineNo + ' 行金额不能为负。')
  if (debit > 0 && credit > 0) throw new Error('第 ' + lineNo + ' 行借贷方不能同时有金额。')
  if (debit === 0 && credit === 0) throw new Error('第 ' + lineNo + ' 行借贷金额不能同时为零。')
  const currency = text(entry.currency, 'CNY')
  const rate = Number(entry.rate) > 0 ? Number(entry.rate) : 1
  const amountFc = round2(entry.amount_fc !== undefined ? entry.amount_fc : (debit || credit) / rate)
  return {
    line_no: lineNo,
    summary: text(entry.summary),
    account_code: accountCode,
    account_name: account.name,
    debit,
    credit,
    currency,
    rate,
    amount_fc: amountFc,
    aux: text(entry.aux),
    department_id: entry.department_id ? Number(entry.department_id) : null,
    employee_id: entry.employee_id ? Number(entry.employee_id) : null,
    customer_id: entry.customer_id ? Number(entry.customer_id) : null,
    supplier_id: entry.supplier_id ? Number(entry.supplier_id) : null,
    project_id: entry.project_id ? Number(entry.project_id) : null,
    cash_flow_item: text(entry.cash_flow_item),
    quantity: round2(entry.quantity),
  }
}

export function validateEntries(db, entries) {
  const list = Array.isArray(entries) ? entries : []
  if (list.length < 2) throw new Error('凭证至少需要两条分录。')
  const normalized = list.map((entry, index) => normalizeEntry(db, entry || {}, index + 1))
  let debit = 0
  let credit = 0
  for (const entry of normalized) {
    debit = round2(debit + entry.debit)
    credit = round2(credit + entry.credit)
  }
  if (Math.abs(debit - credit) > 0.004) {
    throw new Error('借贷不平衡：借方合计 ' + debit.toFixed(2) + '，贷方合计 ' + credit.toFixed(2) + '。')
  }
  if (debit === 0) throw new Error('凭证金额不能为零。')
  return normalized
}

function insertEntries(db, voucherId, entries) {
  for (const entry of entries) {
    run(db, `INSERT INTO voucher_entries
      (voucher_id, line_no, summary, account_code, account_name, debit, credit, currency, rate, amount_fc,
       aux, department_id, employee_id, customer_id, supplier_id, project_id, cash_flow_item, quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      voucherId, entry.line_no, entry.summary, entry.account_code, entry.account_name, entry.debit, entry.credit,
      entry.currency, entry.rate, entry.amount_fc, entry.aux, entry.department_id, entry.employee_id,
      entry.customer_id, entry.supplier_id, entry.project_id, entry.cash_flow_item, entry.quantity,
    ])
  }
}

function entryInputsOf(body) {
  return Array.isArray(body.entries) ? body.entries : (Array.isArray(body.lines) ? body.lines : [])
}

export function createVoucher(db, input = {}) {
  return transaction(db, () => {
    const date = text(input.date, new Date().toISOString().slice(0, 10))
    const period = text(input.period) || periodOfDate(date)
    assertPeriodOpen(db, period)
    const typeCode = text(input.type_code || input.type, '记')
    const voucherType = get(db, 'SELECT * FROM voucher_types WHERE code = ?', [typeCode])
    if (!voucherType) throw new Error('凭证字不存在：' + typeCode)
    const entries = validateEntries(db, entryInputsOf(input))
    const summary = text(input.summary) || (entries[0] ? entries[0].summary : '')
    if (!summary) throw new Error('请填写凭证摘要。')
    const status = input.status === 'audited' || input.status === 'posted' ? input.status : 'draft'
    if (status !== 'draft') throw new Error('新建凭证只能保存为草稿，审核与过账请走专用操作。')
    const now = nowStamp()
    const number = nextVoucherNumber(db, period, typeCode)
    const result = run(db, `INSERT INTO vouchers
      (number, period, date, type_code, summary, attachment_count, status, maker, auditor, audit_time, post_time, source, source_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      number, period, date, typeCode, summary, Number(input.attachment_count) || 0, status,
      text(input.maker, '财务'), '', null, null, text(input.source, 'manual'), text(input.source_id), now, now,
    ])
    insertEntries(db, Number(result.lastInsertRowid), entries)
    return getVoucher(db, Number(result.lastInsertRowid))
  })
}

export function updateVoucher(db, id, input = {}) {
  return transaction(db, () => {
    const current = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
    if (!current) throw new Error('凭证不存在。')
    if (current.status === 'posted') throw new Error('已过账凭证不能修改，请先反过账。')
    const date = text(input.date, current.date)
    const period = periodOfDate(date)
    if (period !== current.period && current.status !== 'draft') throw new Error('已审核凭证不能跨期修改。')
    assertPeriodOpen(db, period)
    const entries = validateEntries(db, entryInputsOf(input))
    const summary = text(input.summary) || current.summary
    const typeCode = text(input.type_code || input.type, current.type_code)
    const voucherType = get(db, 'SELECT * FROM voucher_types WHERE code = ?', [typeCode])
    if (!voucherType) throw new Error('凭证字不存在：' + typeCode)
    const number = period === current.period && typeCode === current.type_code
      ? current.number
      : nextVoucherNumber(db, period, typeCode)
    run(db, `UPDATE vouchers SET number = ?, period = ?, date = ?, type_code = ?, summary = ?, attachment_count = ?,
      status = 'draft', auditor = '', audit_time = NULL, updated_at = ? WHERE id = ?`, [
      number, period, date, typeCode, summary, Number(input.attachment_count) || 0, nowStamp(), Number(id),
    ])
    run(db, 'DELETE FROM voucher_entries WHERE voucher_id = ?', [Number(id)])
    insertEntries(db, Number(id), entries)
    return getVoucher(db, Number(id))
  })
}

export function auditVoucher(db, id, auditor) {
  return transaction(db, () => {
    const voucher = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
    if (!voucher) throw new Error('凭证不存在。')
    if (voucher.status !== 'draft') throw new Error('只有草稿凭证可以审核。')
    assertPeriodOpen(db, voucher.period)
    run(db, "UPDATE vouchers SET status = 'audited', auditor = ?, audit_time = ?, updated_at = ? WHERE id = ?", [
      text(auditor, '财务主管'), nowStamp(), nowStamp(), Number(id),
    ])
    return getVoucher(db, Number(id))
  })
}

export function unauditVoucher(db, id) {
  return transaction(db, () => {
    const voucher = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
    if (!voucher) throw new Error('凭证不存在。')
    if (voucher.status !== 'audited') throw new Error('只有已审核未过账的凭证可以取消审核。')
    assertPeriodOpen(db, voucher.period)
    run(db, "UPDATE vouchers SET status = 'draft', auditor = '', audit_time = NULL, updated_at = ? WHERE id = ?", [nowStamp(), Number(id)])
    return getVoucher(db, Number(id))
  })
}

export function postVoucher(db, id) {
  return transaction(db, () => {
    const voucher = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
    if (!voucher) throw new Error('凭证不存在。')
    if (voucher.status === 'posted') return getVoucher(db, Number(id))
    if (voucher.status !== 'audited') throw new Error('请先审核凭证再记账。')
    assertPeriodOpen(db, voucher.period)
    const entries = all(db, 'SELECT * FROM voucher_entries WHERE voucher_id = ?', [Number(id)])
    validateEntries(db, entries)
    run(db, "UPDATE vouchers SET status = 'posted', post_time = ?, updated_at = ? WHERE id = ?", [nowStamp(), nowStamp(), Number(id)])
    return getVoucher(db, Number(id))
  })
}

export function unpostVoucher(db, id) {
  return transaction(db, () => {
    const voucher = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
    if (!voucher) throw new Error('凭证不存在。')
    if (voucher.status !== 'posted') throw new Error('凭证尚未过账。')
    assertPeriodOpen(db, voucher.period)
    if (voucher.source === 'closing') throw new Error('结转损益凭证不能直接反过账，请使用反结账。')
    run(db, "UPDATE vouchers SET status = 'audited', post_time = NULL, updated_at = ? WHERE id = ?", [nowStamp(), Number(id)])
    return getVoucher(db, Number(id))
  })
}

export function deleteVoucher(db, id) {
  return transaction(db, () => {
    const voucher = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
    if (!voucher) throw new Error('凭证不存在。')
    if (voucher.status !== 'draft') throw new Error('只有草稿凭证可以删除。')
    assertPeriodOpen(db, voucher.period)
    run(db, 'DELETE FROM voucher_entries WHERE voucher_id = ?', [Number(id)])
    run(db, 'DELETE FROM vouchers WHERE id = ?', [Number(id)])
    return { deleted: true, id: Number(id) }
  })
}

export function getVoucher(db, id) {
  const voucher = get(db, 'SELECT * FROM vouchers WHERE id = ?', [Number(id)])
  if (!voucher) return null
  voucher.type_name = voucherTypeName(voucher.type_code)
  voucher.entries = all(db, 'SELECT * FROM voucher_entries WHERE voucher_id = ? ORDER BY line_no', [Number(id)])
  return voucher
}

export function listVouchers(db, query = {}) {
  const clauses = []
  const params = []
  if (text(query.period)) { clauses.push('v.period = ?'); params.push(text(query.period)) }
  if (text(query.status)) { clauses.push('v.status = ?'); params.push(text(query.status)) }
  if (text(query.type)) { clauses.push('v.type_code = ?'); params.push(text(query.type)) }
  if (text(query.source)) { clauses.push('v.source = ?'); params.push(text(query.source)) }
  if (text(query.from)) { clauses.push('v.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('v.date <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    clauses.push('(v.summary LIKE ? OR v.number LIKE ? OR EXISTS (SELECT 1 FROM voucher_entries e WHERE e.voucher_id = v.id AND (e.account_name LIKE ? OR e.summary LIKE ?)))')
    const like = '%' + text(query.q) + '%'
    params.push(like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, Number(query.page) || 1)
  const pageSize = Math.min(500, Math.max(1, Number(query.pageSize) || 20))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM vouchers v' + where, params)
  const rows = all(db, `SELECT v.*, (SELECT COUNT(*) FROM voucher_entries e WHERE e.voucher_id = v.id) AS entry_count,
    (SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e WHERE e.voucher_id = v.id) AS amount
    FROM vouchers v` + where + ' ORDER BY v.date DESC, v.id DESC LIMIT ? OFFSET ?', [
    ...params, pageSize, (page - 1) * pageSize,
  ])
  return { rows, total: totalRow ? Number(totalRow.n) : 0, page, pageSize }
}

/** 业务单据生成系统凭证：跳过手工审核环节，直接写入已过账状态并留痕来源。 */
export function postAutoVoucher(db, input = {}) {
  return transaction(db, () => {
    const date = text(input.date)
    const period = text(input.period) || periodOfDate(date)
    assertPeriodOpen(db, period)
    const typeCode = text(input.type_code, '转')
    let entries
    try {
      entries = validateEntries(db, entryInputsOf(input))
    } catch (error) {
      throw new Error((text(input.summary) || '自动凭证') + '：' + (error && error.message ? error.message : error))
    }
    const summary = text(input.summary) || (entries[0] ? entries[0].summary : '')
    const now = nowStamp()
    const number = nextVoucherNumber(db, period, typeCode)
    const result = run(db, `INSERT INTO vouchers
      (number, period, date, type_code, summary, attachment_count, status, maker, auditor, audit_time, post_time, source, source_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 0, 'posted', ?, ?, ?, ?, ?, ?, ?, ?)`, [
      number, period, date, typeCode, summary, text(input.maker, '系统'), text(input.auditor, '系统'),
      now, now, text(input.source, 'system'), text(input.source_id), now, now,
    ])
    insertEntries(db, Number(result.lastInsertRowid), entries)
    return getVoucher(db, Number(result.lastInsertRowid))
  })
}

/** 删除某来源的自动凭证，用于单据反审核（只处理未结账期间）。 */
export function removeAutoVouchers(db, source, sourceId) {
  const rows = all(db, "SELECT id, period, status FROM vouchers WHERE source = ? AND source_id = ?", [text(source), text(sourceId)])
  for (const row of rows) {
    assertPeriodOpen(db, row.period)
    run(db, 'DELETE FROM voucher_entries WHERE voucher_id = ?', [Number(row.id)])
    run(db, 'DELETE FROM vouchers WHERE id = ?', [Number(row.id)])
  }
  return rows.length
}

export function voucherTotals(db, voucherId) {
  const row = get(db, 'SELECT COALESCE(SUM(debit), 0) AS debit, COALESCE(SUM(credit), 0) AS credit FROM voucher_entries WHERE voucher_id = ?', [Number(voucherId)])
  return { debit: round2(row ? row.debit : 0), credit: round2(row ? row.credit : 0) }
}
