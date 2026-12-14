/**
 * 合并报表：按组织遍历各自账套，沿用单体报表的损益与资产负债表口径汇总。
 *
 * 只读其他组织的账套文件，不切换当前账套；当前组织直接复用已打开的连接。
 * 合并口径是各组织账面数据的简单加总，不包含内部交易抵消。
 */
import {
  currentPeriod, nowStamp, round2, text,
} from './common.js'
import { normalizePeriod } from './ledger.js'
import { balanceSheet } from './statements.js'
import { profitOfPeriod } from './reports.js'

function currentPeriodOf(store) {
  try {
    const db = store.requireDb()
    const company = db.prepare('SELECT current_period FROM company WHERE id = 1').get()
    return text(company && company.current_period) || currentPeriod()
  } catch {
    return currentPeriod()
  }
}

function emptyRow(organization) {
  return {
    id: organization.id,
    code: organization.code,
    name: organization.name,
    revenue: 0,
    cost: 0,
    expense: 0,
    profit: 0,
    assets: 0,
    liabilities: 0,
    equity: 0,
    available: false,
  }
}

const TOTAL_FIELDS = ['revenue', 'cost', 'expense', 'profit', 'assets', 'liabilities', 'equity']

/** 合并报表：期间默认取当前账套的公司当前期间。 */
export function consolidatedReport(store, periodInput) {
  const summary = store.organizationSummary()
  const period = normalizePeriod(text(periodInput) || currentPeriodOf(store))
  const rows = []
  for (const organization of summary.organizations) {
    const handle = store.dbForOrganization(organization.id)
    if (!handle.db) {
      rows.push(emptyRow(organization))
      continue
    }
    try {
      const profit = profitOfPeriod(handle.db, period)
      const sheet = balanceSheet(handle.db, period)
      rows.push({
        id: organization.id,
        code: organization.code,
        name: organization.name,
        revenue: round2(profit.revenue),
        cost: round2(profit.cost),
        expense: round2(profit.expense),
        profit: round2(profit.profit),
        assets: round2(sheet.totals.assets),
        liabilities: round2(sheet.totals.liabilities),
        equity: round2(sheet.totals.equity),
        available: true,
      })
    } catch (error) {
      const row = emptyRow(organization)
      row.error = error && error.message ? String(error.message) : String(error)
      rows.push(row)
    } finally {
      if (typeof handle.close === 'function') handle.close()
    }
  }
  const totals = {}
  for (const field of TOTAL_FIELDS) {
    totals[field] = round2(rows.reduce((sum, row) => round2(sum + Number(row[field] || 0)), 0))
  }
  return {
    period,
    label: period + ' 合并报表',
    rows,
    totals,
    organizations: rows.length,
    available: rows.filter((row) => row.available).length,
    generatedAt: nowStamp(),
  }
}
