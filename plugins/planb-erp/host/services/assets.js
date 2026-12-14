/**
 * 固定资产服务：资产卡片、月度折旧与处置。
 *
 * 资产表的 accumulated_dep / net_value 是写入侧的当前值；读取时再与
 * asset_depreciations 中已过账记录的最大累计折旧取较大值，这样既能兼容
 * 期初导入的存量资产，也能保证折旧累计与总账 1602 一致。
 * 购入、折旧、处置三类业务都通过 postAutoVoucher 生成凭证。
 */
import {
  all, get, int, nowStamp, num, periodOfDate, periodStart, periodEnd,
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

function periodOf(value) {
  const period = text(value)
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('会计期间格式必须是 YYYY-MM。')
  return period
}

function currentPeriodOf(db) {
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  return company && company.current_period ? company.current_period : today().slice(0, 7)
}

function latestAccumulatedMap(db) {
  const map = new Map()
  const rows = all(db, `SELECT asset_id, MAX(accumulated_after) AS acc FROM asset_depreciations
    WHERE status = 'posted' GROUP BY asset_id`)
  for (const row of rows) {
    if (row.acc !== null && row.acc !== undefined) map.set(Number(row.asset_id), Number(row.acc))
  }
  return map
}

/** 计算资产的当前累计折旧与净值：写入值与已过账折旧记录取较大者。 */
function effectiveOf(asset, accumulatedMap) {
  const original = round2(asset.original_value)
  const latest = accumulatedMap ? (accumulatedMap.get(Number(asset.id)) || 0) : 0
  const accumulated = round2(Math.max(Number(asset.accumulated_dep) || 0, latest))
  const net = asset.status === 'disposed' ? 0 : round2(Math.max(0, original - accumulated))
  return { accumulated, net }
}

function enrich(db, rows) {
  const map = latestAccumulatedMap(db)
  for (const row of rows) {
    const effective = effectiveOf(row, map)
    row.accumulated_dep = effective.accumulated
    row.net_value = effective.net
  }
  return rows
}

function nextAssetCode(db, startDate) {
  const year = Number(text(startDate).slice(0, 4)) || new Date().getFullYear()
  const prefix = 'FA-' + year + '-'
  const rows = all(db, 'SELECT code FROM assets WHERE code LIKE ?', [prefix + '%'])
  let max = 0
  for (const row of rows) {
    const value = int(String(row.code).slice(prefix.length), 0)
    if (value > max) max = value
  }
  return prefix + String(max + 1).padStart(3, '0')
}

function accountLevelOf(db, code, label) {
  const account = get(db, 'SELECT * FROM accounts WHERE code = ?', [text(code)])
  if (!account) throw new Error(label + '不存在：' + text(code))
  if (!account.is_leaf) throw new Error(label + '必须是明细科目：' + account.name)
  return account.code
}

function monthlyDepOf(originalValue, salvageRate, usefulLifeMonths) {
  const original = round2(originalValue)
  const rate = num(salvageRate, 5)
  const life = int(usefulLifeMonths, 60)
  if (original <= 0) throw new Error('资产原值必须大于 0。')
  if (rate < 0 || rate >= 100) throw new Error('残值率必须在 0 到 100 之间。')
  if (life < 1) throw new Error('使用年限必须大于 0。')
  return round2(original * (1 - rate / 100) / life)
}

export function listAssets(store, query) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const q = text(param(query, 'q'))
  if (q) {
    clauses.push('(a.code LIKE ? OR a.name LIKE ? OR a.location LIKE ? OR a.remark LIKE ?)')
    for (let index = 0; index < 4; index += 1) params.push('%' + q + '%')
  }
  const category = text(param(query, 'category'))
  if (category) { clauses.push('a.category = ?'); params.push(category) }
  const status = text(param(query, 'status'))
  if (status) { clauses.push('a.status = ?'); params.push(status) }
  const departmentId = int(param(query, 'departmentId'))
  if (departmentId) { clauses.push('a.department_id = ?'); params.push(departmentId) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const rows = all(db, `SELECT a.*, d.name AS department_name FROM assets a
    LEFT JOIN departments d ON d.id = a.department_id` + where + ' ORDER BY a.code', params)
  enrich(db, rows)
  const pager = pagerOf(query)
  const summary = {
    original: 0, accumulated: 0, net: 0, count: rows.length,
  }
  for (const row of rows) {
    summary.original = round2(summary.original + Number(row.original_value))
    summary.accumulated = round2(summary.accumulated + Number(row.accumulated_dep))
    summary.net = round2(summary.net + Number(row.net_value))
  }
  return {
    rows: rows.slice(pager.offset, pager.offset + pager.pageSize),
    total: rows.length,
    page: pager.page,
    pageSize: pager.pageSize,
    summary,
  }
}

export function getAsset(store, id) {
  const db = store.requireDb()
  const row = get(db, `SELECT a.*, d.name AS department_name FROM assets a
    LEFT JOIN departments d ON d.id = a.department_id WHERE a.id = ?`, [int(id)])
  if (!row) throw new Error('固定资产卡片不存在。')
  enrich(db, [row])
  const depreciations = all(db, `SELECT * FROM asset_depreciations WHERE asset_id = ?
    ORDER BY period DESC, id DESC`, [Number(row.id)])
  const changes = all(db, `SELECT * FROM asset_changes WHERE asset_id = ? ORDER BY date DESC, id DESC`, [Number(row.id)])
  return { row, depreciations, changes }
}

export function createAsset(store, input = {}) {
  const db = store.requireDb()
  const name = text(input.name)
  if (!name) throw new Error('请填写资产名称。')
  const startDate = dateOf(input.start_date)
  const originalValue = round2(input.original_value)
  if (originalValue <= 0) throw new Error('资产原值必须大于 0。')
  const salvageRate = input.salvage_rate === undefined || input.salvage_rate === '' ? 5 : num(input.salvage_rate, 5)
  const usefulLife = input.useful_life_months === undefined || input.useful_life_months === ''
    ? 60 : int(input.useful_life_months, 60)
  const method = text(input.method, 'straight')
  if (method !== 'straight') throw new Error('折旧方法暂只支持直线法。')
  const monthlyDep = monthlyDepOf(originalValue, salvageRate, usefulLife)
  const departmentId = int(input.department_id) || null
  if (departmentId && !get(db, 'SELECT id FROM departments WHERE id = ?', [departmentId])) {
    throw new Error('使用部门不存在。')
  }
  const accountCode = accountLevelOf(db, text(input.account_code, '1601'), '固定资产科目')
  const depAccountCode = accountLevelOf(db, text(input.dep_account_code, '1602'), '累计折旧科目')
  const expenseAccountCode = accountLevelOf(db, text(input.expense_account_code, '660203'), '折旧费用科目')
  const code = text(input.code) || nextAssetCode(db, startDate)
  if (get(db, 'SELECT id FROM assets WHERE code = ?', [code])) throw new Error('资产编码已存在：' + code)
  const result = run(db, `INSERT INTO assets
    (code, name, category, department_id, location, start_date, original_value, salvage_rate,
     useful_life_months, method, accumulated_dep, net_value, monthly_dep, account_code,
     dep_account_code, expense_account_code, status, remark, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    code, name, text(input.category, '机器设备'), departmentId, text(input.location), startDate,
    originalValue, salvageRate, usefulLife, method, 0, originalValue, monthlyDep, accountCode,
    depAccountCode, expenseAccountCode, 'in_use', text(input.remark), nowStamp(),
  ])
  const id = Number(result.lastInsertRowid)
  const createVoucher = input.create_voucher !== false && input.create_voucher !== 'false' && input.create_voucher !== 0
  let voucher = null
  if (createVoucher) {
    assertPeriodOpen(db, periodOfDate(startDate))
    const bankAccountId = int(input.bank_account_id)
    let cashCode = text(input.cash_account_code, '100201')
    if (bankAccountId) {
      const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [bankAccountId])
      if (!bank) {
        run(db, 'DELETE FROM assets WHERE id = ?', [id])
        throw new Error('银行账户不存在。')
      }
      cashCode = text(bank.account_code, cashCode)
    }
    const entries = [
      { account_code: accountCode, debit: originalValue, summary: '购入固定资产 ' + name },
      { account_code: cashCode, credit: originalValue, summary: '银行付款', cash_flow_item: 'CF08' },
    ]
    try {
      voucher = postAutoVoucher(db, {
        date: startDate, type_code: '付', summary: '购入固定资产 ' + name,
        source: 'asset', source_id: 'asset:' + id, entries,
      })
    } catch (error) {
      run(db, 'DELETE FROM assets WHERE id = ?', [id])
      throw error
    }
    run(db, 'UPDATE assets SET voucher_id = ? WHERE id = ?', [voucher.id, id])
    run(db, `INSERT INTO asset_changes (asset_id, type, date, amount, department_id, remark, voucher_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [id, 'purchase', startDate, originalValue, departmentId, '购入固定资产', voucher.id, nowStamp()])
  }
  store.audit('asset.create', 'asset', String(id), JSON.stringify({ code, originalValue, voucher: voucher ? voucher.number : '' }))
  return getAsset(store, id).row
}

export function updateAsset(store, id, input = {}) {
  const db = store.requireDb()
  const asset = get(db, 'SELECT * FROM assets WHERE id = ?', [int(id)])
  if (!asset) throw new Error('固定资产卡片不存在。')
  if (asset.status === 'disposed') throw new Error('已处置资产不能修改。')
  const patch = {}
  if (input.name !== undefined) {
    const name = text(input.name)
    if (!name) throw new Error('资产名称不能为空。')
    patch.name = name
  }
  if (input.category !== undefined) patch.category = text(input.category, '机器设备')
  if (input.location !== undefined) patch.location = text(input.location)
  if (input.remark !== undefined) patch.remark = text(input.remark)
  if (input.department_id !== undefined) {
    const departmentId = int(input.department_id) || null
    if (departmentId && !get(db, 'SELECT id FROM departments WHERE id = ?', [departmentId])) {
      throw new Error('使用部门不存在。')
    }
    patch.department_id = departmentId
  }
  if (input.start_date !== undefined) patch.start_date = dateOf(input.start_date)
  if (input.status !== undefined) {
    const status = text(input.status)
    if (!['in_use', 'idle'].includes(status)) throw new Error('资产状态只能是使用中或闲置。')
    patch.status = status
  }
  if (input.account_code !== undefined) patch.account_code = accountLevelOf(db, input.account_code, '固定资产科目')
  if (input.dep_account_code !== undefined) patch.dep_account_code = accountLevelOf(db, input.dep_account_code, '累计折旧科目')
  if (input.expense_account_code !== undefined) patch.expense_account_code = accountLevelOf(db, input.expense_account_code, '折旧费用科目')
  let originalValue = round2(asset.original_value)
  if (input.original_value !== undefined) {
    originalValue = round2(input.original_value)
    if (originalValue <= 0) throw new Error('资产原值必须大于 0。')
    patch.original_value = originalValue
  }
  let salvageRate = num(asset.salvage_rate, 5)
  if (input.salvage_rate !== undefined) {
    salvageRate = num(input.salvage_rate, 5)
    if (salvageRate < 0 || salvageRate >= 100) throw new Error('残值率必须在 0 到 100 之间。')
    patch.salvage_rate = salvageRate
  }
  let usefulLife = int(asset.useful_life_months, 60)
  if (input.useful_life_months !== undefined) {
    usefulLife = int(input.useful_life_months, 60)
    if (usefulLife < 1) throw new Error('使用年限必须大于 0。')
    patch.useful_life_months = usefulLife
  }
  if (input.method !== undefined) {
    const method = text(input.method, 'straight')
    if (method !== 'straight') throw new Error('折旧方法暂只支持直线法。')
    patch.method = method
  }
  const map = latestAccumulatedMap(db)
  const effective = effectiveOf(asset, map)
  if (originalValue + 0.004 < effective.accumulated) throw new Error('原值不能小于已计提的累计折旧。')
  if (input.original_value !== undefined || input.salvage_rate !== undefined || input.useful_life_months !== undefined) {
    patch.monthly_dep = monthlyDepOf(originalValue, salvageRate, usefulLife)
    patch.accumulated_dep = effective.accumulated
    patch.net_value = round2(originalValue - effective.accumulated)
  }
  const keys = Object.keys(patch)
  if (!keys.length) return getAsset(store, id).row
  run(db, 'UPDATE assets SET ' + keys.map((key) => key + ' = ?').join(', ') + ' WHERE id = ?', [
    ...keys.map((key) => patch[key]), Number(id),
  ])
  store.audit('asset.update', 'asset', String(id), JSON.stringify(patch))
  return getAsset(store, id).row
}

export function disposeAsset(store, id, input = {}) {
  const db = store.requireDb()
  const asset = get(db, 'SELECT * FROM assets WHERE id = ?', [int(id)])
  if (!asset) throw new Error('固定资产卡片不存在。')
  if (asset.status === 'disposed') throw new Error('该资产已处置，请勿重复操作。')
  const date = dateOf(input.date)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const amount = round2(input.amount)
  if (amount < 0) throw new Error('处置收入不能为负数。')
  const map = latestAccumulatedMap(db)
  const effective = effectiveOf(asset, map)
  const original = round2(asset.original_value)
  const accumulated = effective.accumulated
  const net = effective.net
  if (original <= 0.004) throw new Error('资产原值为 0，无法处置。')
  const entries = []
  if (accumulated > 0.004) entries.push({ account_code: text(asset.dep_account_code, '1602'), debit: accumulated, summary: '转出累计折旧' })
  if (net > 0.004) entries.push({ account_code: '1606', debit: net, summary: '固定资产清理' })
  entries.push({ account_code: text(asset.account_code, '1601'), credit: original, summary: '转出固定资产原值' })
  let cashCode = text(input.cash_account_code, '100201')
  const bankAccountId = int(input.bank_account_id)
  if (bankAccountId) {
    const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [bankAccountId])
    if (!bank) throw new Error('银行账户不存在。')
    cashCode = text(bank.account_code, cashCode)
  }
  if (amount > 0.004) {
    entries.push({ account_code: cashCode, debit: amount, summary: '处置收款', cash_flow_item: 'CF09' })
    entries.push({ account_code: '1606', credit: amount, summary: '固定资产清理' })
  }
  const diff = round2(amount - net)
  if (diff > 0.004) {
    entries.push({ account_code: '1606', debit: diff, summary: '结转处置损益' })
    entries.push({ account_code: '6301', credit: diff, summary: '处置固定资产收益' })
  } else if (diff < -0.004) {
    entries.push({ account_code: '6711', debit: -diff, summary: '处置固定资产损失' })
    entries.push({ account_code: '1606', credit: -diff, summary: '结转处置损益' })
  }
  const voucher = postAutoVoucher(db, {
    date, type_code: '转', summary: '处置固定资产 ' + asset.name,
    source: 'asset', source_id: 'dispose:' + asset.id, entries,
  })
  try {
    transaction(db, () => {
      run(db, `UPDATE assets SET status = 'disposed', disposed_date = ?, disposed_amount = ?,
        accumulated_dep = ?, net_value = 0 WHERE id = ?`, [date, amount, accumulated, Number(asset.id)])
      run(db, `INSERT INTO asset_changes (asset_id, type, date, amount, department_id, remark, voucher_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
        Number(asset.id), 'dispose', date, amount, asset.department_id || null, '处置收入', voucher.id, nowStamp(),
      ])
    })
  } catch (error) {
    try { removeAutoVouchers(db, 'asset', 'dispose:' + asset.id) } catch { /* 凭证回滚失败时保留原始错误 */ }
    throw error
  }
  store.audit('asset.dispose', 'asset', String(asset.id), JSON.stringify({ amount, net, voucher: voucher.number }))
  const detail = getAsset(store, id)
  return { row: detail.row, voucher }
}

function preparableAssets(db, period) {
  const first = periodStart(period)
  return all(db, `SELECT a.*, d.name AS department_name FROM assets a
    LEFT JOIN departments d ON d.id = a.department_id
    WHERE a.status = 'in_use' AND a.start_date < ? ORDER BY a.code`, [first])
}

function planOf(db, asset, period) {
  const existing = get(db, 'SELECT * FROM asset_depreciations WHERE period = ? AND asset_id = ?', [period, Number(asset.id)])
  if (existing) {
    return {
      asset_id: Number(asset.id), code: asset.code, name: asset.name, category: asset.category,
      department_id: asset.department_id, department_name: asset.department_name,
      amount: round2(existing.amount), accumulated_after: round2(existing.accumulated_after),
      net_after: round2(existing.net_after), posted: existing.status === 'posted',
    }
  }
  const map = latestAccumulatedMap(db)
  const effective = effectiveOf(asset, map)
  const original = round2(asset.original_value)
  const depreciable = round2(original * (1 - num(asset.salvage_rate, 5) / 100))
  const remaining = round2(depreciable - effective.accumulated)
  const amount = round2(Math.min(Number(asset.monthly_dep) || 0, Math.max(0, remaining)))
  const accumulatedAfter = round2(effective.accumulated + amount)
  return {
    asset_id: Number(asset.id), code: asset.code, name: asset.name, category: asset.category,
    department_id: asset.department_id, department_name: asset.department_name,
    amount, accumulated_after: accumulatedAfter, net_after: round2(original - accumulatedAfter), posted: false,
  }
}

export function previewDepreciation(store, query) {
  const db = store.requireDb()
  const period = periodOf(text(param(query, 'period'), currentPeriodOf(db)))
  const rows = []
  let total = 0
  for (const asset of preparableAssets(db, period)) {
    const plan = planOf(db, asset, period)
    if (plan.amount <= 0.004) continue
    rows.push(plan)
    total = round2(total + plan.amount)
  }
  return { period, rows, total }
}

export function runDepreciation(store, input = {}) {
  const db = store.requireDb()
  const period = periodOf(input.period || currentPeriodOf(db))
  assertPeriodOpen(db, period)
  const prepared = []
  for (const asset of preparableAssets(db, period)) {
    if (get(db, 'SELECT id FROM asset_depreciations WHERE period = ? AND asset_id = ?', [period, Number(asset.id)])) continue
    const plan = planOf(db, asset, period)
    if (plan.amount <= 0.004) continue
    prepared.push({ asset, plan })
  }
  if (!prepared.length) {
    return { period, voucher: null, total: 0, count: 0 }
  }
  const debitMap = new Map()
  const creditMap = new Map()
  let total = 0
  for (const item of prepared) {
    const debitCode = text(item.asset.expense_account_code, '660203')
    const creditCode = text(item.asset.dep_account_code, '1602')
    debitMap.set(debitCode, round2((debitMap.get(debitCode) || 0) + item.plan.amount))
    creditMap.set(creditCode, round2((creditMap.get(creditCode) || 0) + item.plan.amount))
    total = round2(total + item.plan.amount)
  }
  const entries = []
  for (const [accountCode, amount] of debitMap.entries()) {
    if (amount > 0.004) entries.push({ account_code: accountCode, debit: amount, summary: '计提固定资产折旧' })
  }
  for (const [accountCode, amount] of creditMap.entries()) {
    if (amount > 0.004) entries.push({ account_code: accountCode, credit: amount, summary: '累计折旧' })
  }
  const voucher = postAutoVoucher(db, {
    date: periodEnd(period), type_code: '转', summary: '计提 ' + period + ' 固定资产折旧',
    source: 'asset', source_id: 'depreciation:' + period, entries,
  })
  try {
    transaction(db, () => {
      for (const item of prepared) {
        run(db, `INSERT INTO asset_depreciations
          (period, asset_id, amount, accumulated_after, net_after, status, voucher_id, created_at)
          VALUES (?, ?, ?, ?, ?, 'posted', ?, ?)`, [
          period, Number(item.asset.id), item.plan.amount, item.plan.accumulated_after,
          item.plan.net_after, voucher.id, nowStamp(),
        ])
        run(db, 'UPDATE assets SET accumulated_dep = ?, net_value = ? WHERE id = ?', [
          item.plan.accumulated_after, item.plan.net_after, Number(item.asset.id),
        ])
      }
    })
  } catch (error) {
    try { removeAutoVouchers(db, 'asset', 'depreciation:' + period) } catch { /* 凭证回滚失败时保留原始错误 */ }
    throw error
  }
  store.audit('asset.depreciation.run', 'asset', period, JSON.stringify({ total, count: prepared.length, voucher: voucher.number }))
  return { period, voucher, total, count: prepared.length }
}

export function listDepreciations(store, query) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const period = text(param(query, 'period'))
  if (period) { clauses.push('d.period = ?'); params.push(period) }
  const assetId = int(param(query, 'assetId'))
  if (assetId) { clauses.push('d.asset_id = ?'); params.push(assetId) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const rows = all(db, `SELECT d.*, a.code, a.name, a.category FROM asset_depreciations d
    JOIN assets a ON a.id = d.asset_id` + where + ' ORDER BY d.period DESC, a.code, d.id DESC', params)
  const total = round2(rows.reduce((sum, row) => round2(sum + Number(row.amount)), 0))
  return { rows, total }
}

export function assetSummary(store) {
  const db = store.requireDb()
  const rows = all(db, "SELECT * FROM assets WHERE status <> 'disposed'")
  enrich(db, rows)
  const summary = { original: 0, accumulated: 0, net: 0, monthlyDep: 0, count: rows.length, byCategory: [] }
  const categories = new Map()
  for (const row of rows) {
    summary.original = round2(summary.original + Number(row.original_value))
    summary.accumulated = round2(summary.accumulated + Number(row.accumulated_dep))
    summary.net = round2(summary.net + Number(row.net_value))
    if (row.status === 'in_use') summary.monthlyDep = round2(summary.monthlyDep + Number(row.monthly_dep))
    const item = categories.get(row.category) || { category: row.category, original: 0, accumulated: 0, net: 0, count: 0 }
    item.original = round2(item.original + Number(row.original_value))
    item.accumulated = round2(item.accumulated + Number(row.accumulated_dep))
    item.net = round2(item.net + Number(row.net_value))
    item.count += 1
    categories.set(row.category, item)
  }
  summary.byCategory = Array.from(categories.values()).sort((left, right) => right.original - left.original)
  return summary
}
