/**
 * 工资服务：工资期间、按员工重算工资表与计提/代扣/发放过账。
 *
 * 工资口径与演示数据保持一致：应发 = 基本工资 + 12% 奖金 + 800 津贴，
 * 个人社保 = 应发 10.5%，公积金 = 应发 7%，个税按简化累进公式估算。
 * 生产部门工资进入 5001 生产成本，销售、研发、管理分别进入对应费用科目；
 * 单位承担的社保按 16% 计提，并按生产工资占比拆分到 5001 与 660202。
 */
import {
  all, get, int, nowStamp, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen, postAutoVoucher, removeAutoVouchers, validateEntries } from './voucher.js'

function param(query, name) {
  if (!query) return ''
  if (typeof query.get === 'function') {
    const value = query.get(name)
    return value === null || value === undefined ? '' : String(value)
  }
  const value = query[name]
  return value === null || value === undefined ? '' : String(value)
}

function periodOf(value) {
  const period = text(value)
  if (!/^\d{4}-\d{2}$/.test(period)) throw new Error('工资期间格式必须是 YYYY-MM。')
  return period
}

function currentPeriodOf(db) {
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  return company && company.current_period ? company.current_period : today().slice(0, 7)
}

function accountCodeOf(deptCode) {
  if (deptCode === 'D05') return '5001'
  if (deptCode === 'D03') return '660101'
  if (deptCode === 'D06') return '660401'
  return '660201'
}

/** 按在职员工重算工资明细，口径与演示数据种子一致。 */
function wageLines(db) {
  const employees = all(db, `SELECT e.*, d.code AS dept_code FROM employees e
    LEFT JOIN departments d ON d.id = e.department_id
    WHERE e.status = 'active' ORDER BY e.code`)
  const lines = []
  for (const employee of employees) {
    const base = round2(employee.base_salary)
    const bonus = round2(base * 0.12)
    const allowance = 800
    const gross = round2(base + bonus + allowance)
    const social = round2(gross * 0.105)
    const fund = round2(gross * 0.07)
    const tax = round2(Math.max(0, (gross - social - fund - 5000) * 0.1 - 210))
    const net = round2(gross - social - fund - tax)
    lines.push({
      employee_id: Number(employee.id),
      department_id: employee.department_id === null || employee.department_id === undefined ? null : Number(employee.department_id),
      base_salary: base,
      bonus,
      allowance,
      overtime: 0,
      deduction: 0,
      social_insurance: social,
      housing_fund: fund,
      tax,
      net_pay: net,
      gross,
      account_code: accountCodeOf(employee.dept_code),
    })
  }
  return lines
}

function sumOf(lines, key) {
  return round2(lines.reduce((sum, line) => round2(sum + (Number(line[key]) || 0)), 0))
}

function totalsOf(lines) {
  const gross = sumOf(lines, 'gross')
  const social = sumOf(lines, 'social_insurance')
  const fund = sumOf(lines, 'housing_fund')
  const tax = sumOf(lines, 'tax')
  const net = sumOf(lines, 'net_pay')
  return {
    total_gross: gross,
    total_deduction: round2(social + fund + tax),
    total_net: net,
    social_insurance: social,
    housing_fund: fund,
    tax,
  }
}

function payrollPeriodRow(db, period) {
  return get(db, 'SELECT * FROM payroll_periods WHERE period = ?', [period])
}

function payrollLines(db, period) {
  const rows = all(db, `SELECT l.*, e.code AS employee_code, e.name, e.position, d.name AS department_name
    FROM payroll_lines l LEFT JOIN employees e ON e.id = l.employee_id
    LEFT JOIN departments d ON d.id = l.department_id
    WHERE l.period = ? ORDER BY e.code, l.id`, [period])
  for (const row of rows) {
    row.gross = round2(Number(row.base_salary) + Number(row.bonus) + Number(row.allowance) + Number(row.overtime))
  }
  return rows
}

export function listPayrollPeriods(store, query) {
  const db = store.requireDb()
  const currentYear = Number(today().slice(0, 4))
  const year = int(param(query, 'year'), currentYear) || currentYear
  const rows = all(db, `SELECT p.*,
      (SELECT COUNT(*) FROM payroll_lines l WHERE l.period = p.period) AS employee_count
    FROM payroll_periods p WHERE p.period LIKE ? ORDER BY p.period DESC`, [year + '-%'])
  return { year, rows }
}

export function getPayrollPeriod(store, period) {
  const db = store.requireDb()
  const target = periodOf(period)
  const row = payrollPeriodRow(db, target)
  if (!row) throw new Error('该期间还没有工资数据，请先计算工资。')
  const rows = payrollLines(db, target)
  const summary = {
    ...totalsOf(rows),
    employee_count: rows.length,
    employer_social: round2(Number(row.total_gross) * 0.16),
  }
  return { period: target, row, rows, summary }
}

export function calculatePayroll(store, period) {
  const db = store.requireDb()
  const target = periodOf(period)
  assertPeriodOpen(db, target)
  const existing = payrollPeriodRow(db, target)
  if (existing && existing.status === 'posted') throw new Error('该期间工资已过账，不能重算。')
  const lines = wageLines(db)
  if (!lines.length) throw new Error('没有在职员工，无法计算工资。')
  const totals = totalsOf(lines)
  transaction(db, () => {
    if (existing) {
      run(db, 'DELETE FROM payroll_lines WHERE period = ?', [target])
      run(db, 'UPDATE payroll_periods SET status = ?, total_gross = ?, total_deduction = ?, total_net = ? WHERE period = ?', [
        'draft', totals.total_gross, totals.total_deduction, totals.total_net, target,
      ])
    } else {
      run(db, `INSERT INTO payroll_periods (period, status, total_gross, total_deduction, total_net, created_at)
        VALUES (?, 'draft', ?, ?, ?, ?)`, [target, totals.total_gross, totals.total_deduction, totals.total_net, nowStamp()])
    }
    for (const line of lines) {
      run(db, `INSERT INTO payroll_lines
        (period, employee_id, department_id, base_salary, bonus, allowance, overtime, deduction,
         social_insurance, housing_fund, tax, net_pay, account_code)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        target, line.employee_id, line.department_id, line.base_salary, line.bonus, line.allowance,
        line.overtime, line.deduction, line.social_insurance, line.housing_fund, line.tax,
        line.net_pay, line.account_code,
      ])
    }
  })
  store.audit('payroll.calculate', 'payroll', target, JSON.stringify({ count: lines.length, gross: totals.total_gross }))
  const detail = getPayrollPeriod(store, target)
  return { rows: detail.rows, summary: detail.summary, row: detail.row }
}

function bankCodeOf(db, bankAccountId) {
  const id = int(bankAccountId)
  if (id) {
    const bank = get(db, 'SELECT * FROM bank_accounts WHERE id = ?', [id])
    if (!bank) throw new Error('银行账户不存在。')
    return text(bank.account_code, '100201')
  }
  const bank = get(db, "SELECT * FROM bank_accounts WHERE status = 'active' ORDER BY id LIMIT 1")
  return bank ? text(bank.account_code, '100201') : '100201'
}

export function postPayroll(store, period, input = {}) {
  const db = store.requireDb()
  const target = periodOf(period)
  const row = payrollPeriodRow(db, target)
  if (!row) throw new Error('该期间还没有工资数据，请先计算工资。')
  if (row.status === 'posted') throw new Error('该期间工资已过账，请勿重复操作。')
  assertPeriodOpen(db, target)
  const lines = payrollLines(db, target)
  if (!lines.length) throw new Error('工资明细为空，请先重新计算。')
  const totals = totalsOf(lines)
  if (totals.total_gross <= 0.004) throw new Error('应发工资合计为 0，无需过账。')
  const bankCode = bankCodeOf(db, input.bank_account_id)
  const salaryByAccount = new Map()
  for (const line of lines) {
    const code = text(line.account_code, '660201')
    salaryByAccount.set(code, round2((salaryByAccount.get(code) || 0) + Number(line.gross)))
  }
  const gross = totals.total_gross
  const productionGross = round2(lines.filter((line) => line.account_code === '5001')
    .reduce((sum, line) => round2(sum + Number(line.gross)), 0))
  const employerSocial = round2(gross * 0.16)
  const productionSocial = gross > 0.004 ? round2(employerSocial * productionGross / gross) : 0
  const managementSocial = round2(employerSocial - productionSocial)
  const accrualEntries = []
  for (const [accountCode, amount] of salaryByAccount.entries()) {
    if (amount > 0.004) accrualEntries.push({ account_code: accountCode, debit: amount, summary: '计提工资' })
  }
  accrualEntries.push({ account_code: '221101', credit: gross, summary: '应付工资' })
  const withholdEntries = []
  if (totals.total_deduction > 0.004) {
    withholdEntries.push({ account_code: '221101', debit: totals.total_deduction, summary: '代扣个人款项' })
    if (totals.social_insurance > 0.004) withholdEntries.push({ account_code: '221102', credit: totals.social_insurance, summary: '个人社保' })
    if (totals.housing_fund > 0.004) withholdEntries.push({ account_code: '2241', credit: totals.housing_fund, summary: '个人公积金' })
    if (totals.tax > 0.004) withholdEntries.push({ account_code: '222106', credit: totals.tax, summary: '个人所得税' })
  }
  const socialEntries = []
  if (employerSocial > 0.004) {
    if (productionSocial > 0.004) socialEntries.push({ account_code: '5001', debit: productionSocial, summary: '生产人员单位社保' })
    if (managementSocial > 0.004) socialEntries.push({ account_code: '660202', debit: managementSocial, summary: '管理人员单位社保' })
    socialEntries.push({ account_code: '221102', credit: employerSocial, summary: '单位社保' })
  }
  const payEntries = []
  if (totals.total_net > 0.004) {
    payEntries.push({ account_code: '221101', debit: totals.total_net, summary: '发放工资' })
    payEntries.push({ account_code: bankCode, credit: totals.total_net, summary: '银行代发工资', cash_flow_item: 'CF05' })
  }
  const plans = [
    { key: 'accrual', name: '计提职工薪酬', typeCode: '转', entries: accrualEntries, summary: '计提 ' + target + ' 职工薪酬' },
    { key: 'withhold', name: '代扣个人款项', typeCode: '转', entries: withholdEntries, summary: '代扣 ' + target + ' 社保公积金与个税' },
    { key: 'social', name: '计提单位社保', typeCode: '转', entries: socialEntries, summary: '计提 ' + target + ' 单位社保' },
    { key: 'pay', name: '发放工资', typeCode: '付', entries: payEntries, summary: '发放 ' + target + ' 工资' },
  ].filter((plan) => plan.entries.length > 0)
  const payDate = text(input.date) || target + '-25'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(payDate)) throw new Error('发放日期格式必须是 YYYY-MM-DD。')
  for (const plan of plans) validateEntries(db, plan.entries)
  const vouchers = []
  const createdKeys = []
  try {
    for (const plan of plans) {
      const sourceId = 'payroll:' + target + ':' + plan.key
      createdKeys.push(sourceId)
      vouchers.push(postAutoVoucher(db, {
        date: payDate,
        type_code: plan.typeCode,
        summary: plan.summary,
        source: 'payroll',
        source_id: sourceId,
        entries: plan.entries,
      }))
    }
    transaction(db, () => {
      run(db, `UPDATE payroll_periods SET status = 'posted', total_gross = ?, total_deduction = ?,
        total_net = ?, voucher_id = ? WHERE period = ?`, [
        gross, totals.total_deduction, totals.total_net, vouchers.length ? vouchers[0].id : null, target,
      ])
    })
  } catch (error) {
    for (const sourceId of createdKeys) {
      try { removeAutoVouchers(db, 'payroll', sourceId) } catch { /* 回滚失败时保留原始错误 */ }
    }
    throw error
  }
  store.audit('payroll.post', 'payroll', target, JSON.stringify({ vouchers: vouchers.length, gross, net: totals.total_net }))
  return {
    period: target,
    voucherIds: vouchers.map((voucher) => Number(voucher.id)),
    vouchers: vouchers.map((voucher) => ({ id: Number(voucher.id), number: voucher.number, summary: voucher.summary })),
    totals,
  }
}
