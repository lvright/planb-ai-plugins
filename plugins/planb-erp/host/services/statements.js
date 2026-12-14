/**
 * 财务报表：资产负债表、利润表、现金流量表与财务分析。
 *
 * 资产负债表按固定行模板汇总科目余额，未结转的损益自动计入本年利润，
 * 保证任何时候资产 = 负债 + 所有者权益；利润表与现金流量表按本期与本年累计列示。
 * 报表全部基于已过账凭证，结转凭证在利润表中剔除，避免本期收入费用被结平为 0。
 */
import {
  addPeriod, all, get, periodLabel, round2, text,
} from './common.js'
import {
  cashBalanceOf, loadLedger, normalizePeriod, profitLossOfPeriod, profitLossOfRange,
} from './ledger.js'

/** 按科目编码前缀汇总余额，借方减贷方的带符号金额。 */
function sumPrefix(ledger, codes) {
  let total = 0
  for (const row of ledger.rows) {
    if (!codes.some((code) => row.code === code || row.code.startsWith(code))) continue
    total = round2(total + row.balance)
  }
  return total
}

const ASSET_LINES = [
  { line: 'A01', label: '货币资金', codes: ['1001', '1002'] },
  { line: 'A02', label: '应收票据', codes: ['1121'] },
  { line: 'A03', label: '应收账款', codes: ['1122'] },
  { line: 'A04', label: '预付款项', codes: ['1123'] },
  { line: 'A05', label: '其他应收款', codes: ['1131', '1231'] },
  { line: 'A06', label: '存货', codes: ['1402', '1403', '1405', '1408', '1411', '1471', '5001', '5101'] },
  { line: 'A07', label: '长期股权投资', codes: ['1501'] },
  { line: 'A08', label: '固定资产', codes: ['1601'] },
  { line: 'A09', label: '减：累计折旧', codes: ['1602'] },
  { line: 'A10', label: '在建工程', codes: ['1604'] },
  { line: 'A11', label: '固定资产清理', codes: ['1606'] },
  { line: 'A12', label: '无形资产', codes: ['1701'] },
  { line: 'A13', label: '减：累计摊销', codes: ['1702'] },
  { line: 'A14', label: '长期待摊费用', codes: ['1801'] },
]

const LIABILITY_LINES = [
  { line: 'L01', label: '短期借款', codes: ['2001'] },
  { line: 'L02', label: '应付票据', codes: ['2201'] },
  { line: 'L03', label: '应付账款', codes: ['2202'] },
  { line: 'L04', label: '预收款项', codes: ['2203'] },
  { line: 'L05', label: '应付职工薪酬', codes: ['2211'] },
  { line: 'L06', label: '应交税费', codes: ['2221'] },
  { line: 'L07', label: '应付利息', codes: ['2231'] },
  { line: 'L08', label: '其他应付款', codes: ['2241'] },
  { line: 'L09', label: '长期借款', codes: ['2501'] },
  { line: 'L10', label: '长期应付款', codes: ['2701'] },
]

const EQUITY_LINES = [
  { line: 'E01', label: '实收资本', codes: ['4001'] },
  { line: 'E02', label: '资本公积', codes: ['4002'] },
  { line: 'E03', label: '盈余公积', codes: ['4101'] },
  { line: 'E04', label: '未分配利润', codes: ['4104'] },
]

/** 未结转的损益净额，按贷方为正返回，用于把当期利润计入资产负债表权益。 */
function unclosedProfitOf(db, period) {
  const yearStart = period.slice(0, 4) + '-01'
  const row = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    JOIN accounts a ON a.code = e.account_code
    WHERE v.status = 'posted' AND v.period >= ? AND v.period <= ? AND a.category IN ('收入', '费用')`,
  [yearStart, period])
  return round2(-(row ? Number(row.n) : 0))
}

/**
 * 资产负债表：资产取借方余额，负债与权益取贷方余额。
 * 行金额是各明细行对所属合计的带符号贡献，合计行等于该段明细之和。
 */
export function balanceSheet(db, periodInput) {
  const period = normalizePeriod(periodInput)
  const ledger = loadLedger(db, period)
  const company = get(db, 'SELECT name FROM company WHERE id = 1')
  const assets = []
  let assetsTotal = 0
  for (const item of ASSET_LINES) {
    const amount = sumPrefix(ledger, item.codes)
    assetsTotal = round2(assetsTotal + amount)
    assets.push({ line: item.line, label: item.label, level: 2, amount, section: 'assets' })
  }
  assets.push({ line: 'assets_total', label: '资产总计', level: 1, amount: assetsTotal, section: 'assets' })

  const liabilities = []
  let liabilitiesTotal = 0
  for (const item of LIABILITY_LINES) {
    const amount = round2(-sumPrefix(ledger, item.codes))
    liabilitiesTotal = round2(liabilitiesTotal + amount)
    liabilities.push({ line: item.line, label: item.label, level: 2, amount, section: 'liabilities' })
  }
  liabilities.push({ line: 'liabilities_total', label: '负债合计', level: 1, amount: liabilitiesTotal, section: 'liabilities' })

  const equity = []
  let equityTotal = 0
  for (const item of EQUITY_LINES) {
    const amount = round2(-sumPrefix(ledger, item.codes))
    equityTotal = round2(equityTotal + amount)
    equity.push({ line: item.line, label: item.label, level: 2, amount, section: 'equity' })
  }
  // 本年利润 = 已结转进 4103 的利润 + 尚未结转的本期损益
  const profitAmount = round2(-sumPrefix(ledger, ['4103']) + unclosedProfitOf(db, period))
  equityTotal = round2(equityTotal + profitAmount)
  equity.push({ line: 'E05', label: '本年利润', level: 2, amount: profitAmount, section: 'equity' })
  equity.push({ line: 'equity_total', label: '所有者权益合计', level: 1, amount: equityTotal, section: 'equity' })

  const liabilitiesEquity = round2(liabilitiesTotal + equityTotal)
  const difference = round2(assetsTotal - liabilitiesEquity)
  const rows = [
    ...assets,
    ...liabilities,
    ...equity,
    { line: 'liabilities_equity_total', label: '负债和所有者权益总计', level: 1, amount: liabilitiesEquity, section: 'total' },
  ]
  return {
    period,
    label: period + ' 资产负债表',
    company: company ? company.name : '',
    sections: { assets, liabilities, equity },
    rows,
    totals: {
      assets: assetsTotal,
      liabilities: liabilitiesTotal,
      equity: equityTotal,
      liabilities_equity: liabilitiesEquity,
      difference,
    },
    balanced: Math.abs(difference) < 0.01,
    snapshot: ledger.snapshot,
  }
}

const INCOME_TEMPLATE = [
  { line: 'revenue', label: '一、营业收入', codes: ['6001', '6051'], level: 1 },
  { line: 'cost', label: '减：营业成本', codes: ['6401', '6402'], level: 2 },
  { line: 'tax_surcharge', label: '税金及附加', codes: ['6403'], level: 2 },
  { line: 'selling_expense', label: '销售费用', codes: ['6601'], level: 2 },
  { line: 'admin_expense', label: '管理费用', codes: ['6602'], level: 2 },
  { line: 'rd_expense', label: '研发费用', codes: ['6604'], level: 2 },
  { line: 'finance_expense', label: '财务费用', codes: ['6603'], level: 2 },
  { line: 'investment_income', label: '加：投资收益', codes: ['6111'], level: 2 },
  { line: 'operating_profit', label: '二、营业利润', computed: true, level: 1 },
  { line: 'nonop_income', label: '加：营业外收入', codes: ['6301'], level: 2 },
  { line: 'nonop_expense', label: '减：营业外支出', codes: ['6711'], level: 2 },
  { line: 'total_profit', label: '三、利润总额', computed: true, level: 1 },
  { line: 'income_tax', label: '减：所得税费用', codes: ['6801'], level: 2 },
  { line: 'net_profit', label: '四、净利润', computed: true, level: 1 },
]

function amountOfCodes(rows, codes) {
  let total = 0
  for (const row of rows) {
    if (!codes.some((code) => row.account_code === code || row.account_code.startsWith(code))) continue
    total = round2(total + row.amount)
  }
  return total
}

function incomeFigures(rows) {
  const revenue = amountOfCodes(rows, ['6001', '6051'])
  const cost = amountOfCodes(rows, ['6401', '6402'])
  const taxSurcharge = amountOfCodes(rows, ['6403'])
  const selling = amountOfCodes(rows, ['6601'])
  const admin = amountOfCodes(rows, ['6602'])
  const rd = amountOfCodes(rows, ['6604'])
  const finance = amountOfCodes(rows, ['6603'])
  const investment = amountOfCodes(rows, ['6111'])
  const nonopIncome = amountOfCodes(rows, ['6301'])
  const nonopExpense = amountOfCodes(rows, ['6711'])
  const incomeTax = amountOfCodes(rows, ['6801'])
  const operatingProfit = round2(revenue - cost - taxSurcharge - selling - admin - rd - finance + investment)
  const totalProfit = round2(operatingProfit + nonopIncome - nonopExpense)
  const netProfit = round2(totalProfit - incomeTax)
  return {
    revenue,
    cost,
    taxSurcharge,
    selling,
    admin,
    rd,
    finance,
    investment,
    nonopIncome,
    nonopExpense,
    incomeTax,
    operatingProfit,
    totalProfit,
    netProfit,
    expense: round2(taxSurcharge + selling + admin + rd + finance + nonopExpense),
  }
}

function figuresOfPeriod(db, period) {
  const pl = profitLossOfPeriod(db, period)
  return { figures: incomeFigures(pl.rows), rows: pl.rows }
}

/** 利润表：本期与本年累计并排列示，计算行由各明细行推导。 */
export function incomeStatement(db, periodInput) {
  const period = normalizePeriod(periodInput)
  const yearStart = period.slice(0, 4) + '-01'
  const current = figuresOfPeriod(db, period)
  const ytdPl = profitLossOfRange(db, yearStart, period)
  const ytd = incomeFigures(ytdPl.rows)
  const rows = INCOME_TEMPLATE.map((item) => {
    let value = 0
    let ytdValue = 0
    if (item.computed) {
      value = current.figures[computedField(item.line)]
      ytdValue = ytd[computedField(item.line)]
    } else {
      value = amountOfCodes(current.rows, item.codes)
      ytdValue = amountOfCodes(ytdPl.rows, item.codes)
    }
    return { line: item.line, label: item.label, level: item.level, current: value, yearToDate: ytdValue }
  })
  const figures = current.figures
  return {
    period,
    label: period + ' 利润表',
    rows,
    totals: {
      revenue: figures.revenue,
      cost: figures.cost,
      expense: figures.expense,
      profit: figures.totalProfit,
      tax: figures.incomeTax,
      netProfit: figures.netProfit,
      operatingProfit: figures.operatingProfit,
      yearToDate: {
        revenue: ytd.revenue,
        cost: ytd.cost,
        expense: ytd.expense,
        profit: ytd.totalProfit,
        tax: ytd.incomeTax,
        netProfit: ytd.netProfit,
        operatingProfit: ytd.operatingProfit,
      },
    },
    from: yearStart,
    to: period,
  }
}

function computedField(line) {
  if (line === 'operating_profit') return 'operatingProfit'
  if (line === 'total_profit') return 'totalProfit'
  return 'netProfit'
}

const CASH_SECTIONS = [
  { key: 'operating', label: '一、经营活动产生的现金流量' },
  { key: 'investing', label: '二、投资活动产生的现金流量' },
  { key: 'financing', label: '三、筹资活动产生的现金流量' },
]

function cashFlowsOf(db, period) {
  const rows = all(db, `SELECT e.cash_flow_item, SUM(e.debit) AS debit, SUM(e.credit) AS credit
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND e.account_code IN ('1001', '100201', '100202')
    GROUP BY e.cash_flow_item`, [period])
  const items = new Map(all(db, 'SELECT * FROM cash_flow_items ORDER BY code').map((row) => [row.code, row]))
  const buckets = new Map()
  for (const row of rows) {
    const code = text(row.cash_flow_item)
    const item = items.get(code)
    const key = item ? code : 'OTHER'
    const bucket = buckets.get(key) || {
      code: item ? code : 'OTHER',
      label: item ? item.name : '其他（未分类现金收支）',
      category: item ? item.category : '经营',
      inflow: 0,
      outflow: 0,
    }
    bucket.inflow = round2(bucket.inflow + (Number(row.debit) || 0))
    bucket.outflow = round2(bucket.outflow + (Number(row.credit) || 0))
    buckets.set(key, bucket)
  }
  const sections = { operating: [], investing: [], financing: [] }
  const allRows = []
  const sectionOf = (category) => (category === '投资' ? 'investing' : category === '筹资' ? 'financing' : 'operating')
  for (const bucket of [...buckets.values()].sort((a, b) => String(a.code).localeCompare(String(b.code)))) {
    const row = {
      code: bucket.code,
      label: bucket.label,
      category: bucket.category,
      inflow: bucket.inflow,
      outflow: bucket.outflow,
      net: round2(bucket.inflow - bucket.outflow),
    }
    sections[sectionOf(bucket.category)].push(row)
    allRows.push(row)
  }
  const sectionTotals = {}
  for (const section of CASH_SECTIONS) {
    const list = sections[section.key]
    let inflow = 0
    let outflow = 0
    for (const row of list) {
      inflow = round2(inflow + row.inflow)
      outflow = round2(outflow + row.outflow)
    }
    sectionTotals[section.key] = { inflow, outflow, net: round2(inflow - outflow), label: section.label }
  }
  return { rows: allRows, sections, sectionTotals }
}

/** 现金流量表：按现金类科目分录的 cash_flow_item 归集，未标注的计入其他经营。 */
export function cashFlow(db, periodInput) {
  const period = normalizePeriod(periodInput)
  const flows = cashFlowsOf(db, period)
  const beginning = cashBalanceOf(db, addPeriod(period, -1))
  const ending = cashBalanceOf(db, period)
  const inflow = round2(flows.rows.reduce((sum, row) => round2(sum + row.inflow), 0))
  const outflow = round2(flows.rows.reduce((sum, row) => round2(sum + row.outflow), 0))
  const net = round2(inflow - outflow)
  const increase = round2(ending - beginning)
  return {
    period,
    label: period + ' 现金流量表',
    sections: flows.sections,
    sectionTotals: flows.sectionTotals,
    rows: flows.rows,
    beginning,
    ending,
    increase,
    totals: {
      inflow,
      outflow,
      net,
      operating: flows.sectionTotals.operating.net,
      investing: flows.sectionTotals.investing.net,
      financing: flows.sectionTotals.financing.net,
    },
    consistent: Math.abs(net - increase) < 0.01,
  }
}

/** 现金流量项目基础表，供凭证录入与报表标注使用。 */
export function cashFlowItems(db) {
  const rows = all(db, 'SELECT * FROM cash_flow_items ORDER BY code')
  return { rows, total: rows.length }
}

function ratioOf(numerator, denominator) {
  if (!denominator) return 0
  return round2(numerator / denominator)
}

function percentOf(numerator, denominator) {
  if (!denominator) return 0
  return round2((numerator / denominator) * 100)
}

function higherBetter(value, good, watch) {
  if (value >= good) return 'good'
  return value >= watch ? 'watch' : 'bad'
}

function lowerBetter(value, good, watch) {
  if (value <= good) return 'good'
  return value <= watch ? 'watch' : 'bad'
}

/** 财务分析：常用比率、近 6 期趋势与本期结构。 */
export function financialAnalysis(db, periodInput) {
  const period = normalizePeriod(periodInput)
  const ledger = loadLedger(db, period)
  const currentAssets = sumPrefix(ledger, ['1001', '1002', '1121', '1122', '1123', '1131', '1231', '1402', '1403', '1405', '1408', '1411', '1471', '5001', '5101'])
  const inventory = sumPrefix(ledger, ['1402', '1403', '1405', '1408', '1411', '1471', '5001', '5101'])
  const currentLiabilities = round2(-sumPrefix(ledger, ['2001', '2201', '2202', '2203', '2211', '2221', '2231', '2241']))
  const totalLiabilities = round2(-sumPrefix(ledger, ['2001', '2201', '2202', '2203', '2211', '2221', '2231', '2241', '2501', '2701']))
  const totalAssets = sumPrefix(ledger, ['1001', '1002', '1121', '1122', '1123', '1131', '1231', '1402', '1403', '1405', '1408', '1411', '1471', '1501', '1601', '1602', '1604', '1606', '1701', '1702', '1801', '5001', '5101'])
  const equity = round2(totalAssets - totalLiabilities)
  const receivable = sumPrefix(ledger, ['1122'])
  const statement = incomeStatement(db, period)
  const revenue = statement.totals.revenue
  const cost = statement.totals.cost
  const totalProfit = statement.totals.profit
  const netProfit = statement.totals.netProfit
  const expense = statement.totals.expense
  const ratios = [
    {
      key: 'current_ratio', label: '流动比率', value: ratioOf(currentAssets, currentLiabilities),
      unit: '倍', target: 2, status: higherBetter(ratioOf(currentAssets, currentLiabilities), 1.5, 1),
    },
    {
      key: 'quick_ratio', label: '速动比率', value: ratioOf(currentAssets - inventory, currentLiabilities),
      unit: '倍', target: 1, status: higherBetter(ratioOf(currentAssets - inventory, currentLiabilities), 1, 0.8),
    },
    {
      key: 'debt_ratio', label: '资产负债率', value: percentOf(totalLiabilities, totalAssets),
      unit: '%', target: 60, status: lowerBetter(percentOf(totalLiabilities, totalAssets), 60, 70),
    },
    {
      key: 'gross_margin', label: '毛利率', value: percentOf(revenue - cost, revenue),
      unit: '%', target: 25, status: higherBetter(percentOf(revenue - cost, revenue), 25, 15),
    },
    {
      key: 'net_margin', label: '净利率', value: percentOf(netProfit, revenue),
      unit: '%', target: 8, status: higherBetter(percentOf(netProfit, revenue), 8, 3),
    },
    {
      key: 'cost_expense_ratio', label: '成本费用利润率', value: percentOf(totalProfit, cost + expense),
      unit: '%', target: 15, status: higherBetter(percentOf(totalProfit, cost + expense), 15, 5),
    },
    {
      key: 'ar_turnover', label: '应收账款周转率', value: ratioOf(revenue, receivable),
      unit: '次', target: 6, status: higherBetter(ratioOf(revenue, receivable), 6, 3),
    },
    {
      key: 'inventory_turnover', label: '存货周转率', value: ratioOf(cost, inventory),
      unit: '次', target: 4, status: higherBetter(ratioOf(cost, inventory), 4, 2),
    },
    {
      key: 'roa', label: '总资产报酬率', value: percentOf(netProfit, totalAssets),
      unit: '%', target: 5, status: higherBetter(percentOf(netProfit, totalAssets), 5, 2),
    },
  ]
  const trends = []
  for (let offset = 5; offset >= 0; offset -= 1) {
    const p = addPeriod(period, -offset)
    const pl = profitLossOfPeriod(db, p)
    const figures = incomeFigures(pl.rows)
    trends.push({
      period: p,
      label: periodLabel(p),
      revenue: figures.revenue,
      cost: figures.cost,
      profit: figures.netProfit,
      margin: percentOf(figures.netProfit, figures.revenue),
    })
  }
  const structure = [
    { label: '资产总计', amount: totalAssets },
    { label: '负债合计', amount: totalLiabilities },
    { label: '所有者权益合计', amount: equity },
    { label: '营业收入', amount: revenue },
    { label: '营业成本', amount: cost },
    { label: '期间费用', amount: expense },
    { label: '利润总额', amount: totalProfit },
    { label: '净利润', amount: netProfit },
  ]
  return {
    period,
    label: period + ' 财务分析',
    ratios,
    trends,
    structure,
    assets: totalAssets,
    liabilities: totalLiabilities,
    equity,
    revenue,
    netProfit,
  }
}
