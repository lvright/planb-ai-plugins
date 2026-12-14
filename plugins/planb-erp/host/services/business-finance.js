/**
 * 业财一体勾稽服务：按会计期间把业务单据与总账科目对账，并串联主业务链与未生成凭证清单。
 *
 * 口径集中在本文件：业务金额只取已过账 / 已确认状态的业务单据，总账金额只认
 * status='posted' 的凭证；损益类科目剔除结转损益凭证（source='closing'）；
 * 余额类勾稽按所选期间期末口径，期初取 opening_balances 最新快照并叠加其后发生额。
 * 全部为只读查询，不写库、不改单据状态，没有数据的期间返回 0 而不是报错。
 */
import {
  all, get, nowStamp, periodEnd, periodStart, round2, text,
} from './common.js'
import { loadLedger, normalizePeriod } from './ledger.js'
import { currentPeriodOf } from './period.js'

// 允许的尾差：业务单据与凭证都按分四舍五入，一分以内视为勾稽一致
const TOLERANCE = 0.01

// 货币资金科目：现金日记账与银行日记账覆盖的明细科目
const CASH_ACCOUNT_CODES = ['1001', '100201', '100202']

/** 读取查询参数，兼容 URLSearchParams 与普通对象。 */
function param(query, name) {
  if (!query) return ''
  if (typeof query.get === 'function') {
    const value = query.get(name)
    return value === null || value === undefined ? '' : String(value)
  }
  const value = query[name]
  return value === null || value === undefined ? '' : String(value)
}

/** 解析期间：显式传入时校验格式，缺省用公司当前期间；非法期间抛中文错误。 */
function resolvePeriod(db, query) {
  const requested = text(param(query, 'period'))
  if (requested) return normalizePeriod(requested)
  const current = currentPeriodOf(db)
  if (!current) throw new Error('公司当前会计期间未设置，请先在系统设置中维护。')
  return normalizePeriod(current)
}

/** 取单个汇总值，SQL 别名约定为 total。 */
function totalOf(db, sql, params = []) {
  const row = get(db, sql, params)
  return round2(row ? row.total : 0)
}

/** 取单行计数与金额，SQL 别名约定为 count / amount。 */
function statOf(db, sql, params = []) {
  const row = get(db, sql, params)
  return {
    count: row ? Number(row.count) || 0 : 0,
    amount: round2(row ? row.amount : 0),
  }
}

/** 生成 IN 占位符，避免手写数量不一致。 */
function placeholders(list) {
  return list.map(() => '?').join(', ')
}

/**
 * 本期已过账发生额（剔除结转损益凭证），按科目返回借贷发生额。
 * 结转凭证会把收入与费用对冲，若不剔除，损益类科目的发生额口径会被清空。
 */
function occurrenceMapOf(db, period) {
  const rows = all(db, `SELECT e.account_code, SUM(e.debit) AS debit, SUM(e.credit) AS credit
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND v.source <> 'closing'
    GROUP BY e.account_code`, [period])
  const map = new Map()
  for (const row of rows) {
    map.set(text(row.account_code), {
      debit: round2(row.debit),
      credit: round2(row.credit),
    })
  }
  return map
}

function matchPrefix(code, prefixes) {
  return prefixes.some((prefix) => code === prefix || code.startsWith(prefix))
}

/** 按科目前缀汇总本期发生额，side 取 debit 或 credit。 */
function occurrenceSum(occurrence, prefixes, side) {
  let total = 0
  for (const [code, value] of occurrence.entries()) {
    if (!matchPrefix(code, prefixes)) continue
    total += side === 'debit' ? value.debit : value.credit
  }
  return round2(total)
}

/** 按科目前缀汇总期末余额，sign 用于把贷方余额翻正（应付、累计折旧等）。 */
function balanceSum(ledger, prefixes, sign = 1) {
  let total = 0
  for (const row of ledger.rows) {
    if (!matchPrefix(row.code, prefixes)) continue
    total += row.balance
  }
  return round2(sign * total)
}

/** 发生额口径的科目明细：只列有金额的明细科目，全为零时保留一个零值科目便于界面展示。 */
function accountsOfOccurrence(ledger, occurrence, prefixes, side) {
  const matched = ledger.rows.filter((row) => row.is_leaf && matchPrefix(row.code, prefixes))
  const rows = []
  for (const account of matched) {
    const value = occurrence.get(account.code)
    const amount = round2(value ? (side === 'debit' ? value.debit : value.credit) : 0)
    if (Math.abs(amount) > 0.004) rows.push({ code: account.code, name: account.name, amount })
  }
  if (!rows.length && matched.length) rows.push({ code: matched[0].code, name: matched[0].name, amount: 0 })
  return rows
}

/** 余额口径的科目明细：贷方科目用 sign=-1 翻正，金额为零时不展示。 */
function accountsOfBalance(ledger, prefixes, sign = 1) {
  const matched = ledger.rows.filter((row) => row.is_leaf && matchPrefix(row.code, prefixes))
  const rows = []
  for (const account of matched) {
    const amount = round2(sign * account.balance)
    if (Math.abs(amount) > 0.004) rows.push({ code: account.code, name: account.name, amount })
  }
  if (!rows.length && matched.length) rows.push({ code: matched[0].code, name: matched[0].name, amount: 0 })
  return rows
}

/** 组装单条勾稽结果，差异与状态在这一处收敛。 */
function reconciliationOf(input) {
  const businessAmount = round2(input.business_amount)
  const glAmount = round2(input.gl_amount)
  const difference = round2(businessAmount - glAmount)
  return {
    key: input.key,
    label: input.label,
    group: input.group,
    business_amount: businessAmount,
    gl_amount: glAmount,
    difference,
    status: Math.abs(difference) <= TOLERANCE ? 'ok' : 'warn',
    detail: input.detail,
    accounts: input.accounts,
    business_page: input.business_page,
    voucher_source: input.voucher_source,
  }
}

/**
 * 业务链步骤状态：有单据即 ok；本步无单据但链路上游有单据记 warn（流程断点），
 * 整条链都没有单据记 empty，便于界面区分“未开展”与“断点”。
 */
function applyChainStatus(steps, ignoredKeys = []) {
  const hasAny = steps.some((step) => !ignoredKeys.includes(step.key)
    && (step.count > 0 || Math.abs(step.amount) > 0.004))
  for (const step of steps) {
    if (step.count > 0) step.status = 'ok'
    else step.status = hasAny ? 'warn' : 'empty'
  }
  return steps
}

function chainOf(key, label, steps, ignoredKeys = []) {
  return { key, label, steps: applyChainStatus(steps, ignoredKeys) }
}

function stepOf(key, label, page, stat) {
  return {
    key,
    label,
    count: Number(stat.count) || 0,
    amount: round2(stat.amount),
    page,
    status: 'ok',
  }
}

/** 13 组业财勾稽：发生额类按本期、余额类按期末，覆盖销售、采购、税费、往来、库存、成本、生产、工资、资产与资金。 */
function buildReconciliations(db, period, ledger, occurrence) {
  const start = periodStart(period)
  const end = periodEnd(period)
  const result = []

  const salesInvoiceAmount = totalOf(db,
    "SELECT COALESCE(SUM(amount), 0) AS total FROM sales_invoices WHERE period = ? AND status = 'posted'", [period])
  const salesInvoiceTax = totalOf(db,
    "SELECT COALESCE(SUM(tax_amount), 0) AS total FROM sales_invoices WHERE period = ? AND status = 'posted'", [period])
  const purchaseInvoiceAmount = totalOf(db,
    "SELECT COALESCE(SUM(amount), 0) AS total FROM purchase_invoices WHERE period = ? AND status = 'posted'", [period])
  const purchaseInboundAmount = totalOf(db,
    "SELECT COALESCE(SUM(amount), 0) AS total FROM purchase_inbounds WHERE period = ? AND status = 'posted'", [period])
  const purchaseInvoiceTax = totalOf(db,
    "SELECT COALESCE(SUM(tax_amount), 0) AS total FROM purchase_invoices WHERE period = ? AND status = 'posted'", [period])

  result.push(reconciliationOf({
    key: 'sales_revenue',
    label: '销售收入确认',
    group: '销售',
    business_amount: salesInvoiceAmount,
    gl_amount: occurrenceSum(occurrence, ['6001'], 'credit'),
    detail: '业务口径：本期已过账销售发票的不含税金额合计；总账口径：6001 主营业务收入本期贷方发生额（剔除结转损益凭证）。销售退货红字冲回单独在退货单核对，不在本口径。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['6001'], 'credit'),
    business_page: 'sales-invoices',
    voucher_source: 'sales_invoice',
  }))

  result.push(reconciliationOf({
    key: 'sales_output_vat',
    label: '销项税额确认',
    group: '税费',
    business_amount: salesInvoiceTax,
    gl_amount: occurrenceSum(occurrence, ['22210102'], 'credit'),
    detail: '业务口径：本期已过账销售发票的销项税额合计；总账口径：22210102 销项税额本期贷方发生额。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['22210102'], 'credit'),
    business_page: 'sales-invoices',
    voucher_source: 'sales_invoice',
  }))

  result.push(reconciliationOf({
    key: 'purchase_input_vat',
    label: '进项税额确认',
    group: '税费',
    business_amount: purchaseInvoiceTax,
    gl_amount: occurrenceSum(occurrence, ['22210101'], 'debit'),
    detail: '业务口径：本期已过账采购发票的进项税额合计；总账口径：22210101 进项税额本期借方发生额。采购退货转出的进项税单独在退货单核对。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['22210101'], 'debit'),
    business_page: 'purchase-invoices',
    voucher_source: 'purchase_invoice',
  }))

  result.push(reconciliationOf({
    key: 'purchase_cost',
    label: '采购入库与到票入账',
    group: '采购',
    business_amount: round2(purchaseInboundAmount + purchaseInvoiceAmount),
    gl_amount: occurrenceSum(occurrence, ['1403'], 'debit'),
    detail: '业务口径：本期已过账采购入库暂估金额加采购发票不含税金额；总账口径：1403 原材料本期借方发生额。到票冲暂估与采购退货的贷方不参与本口径，其他入库与盘盈会使总账借方偏大，需按业务页剔除。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['1403'], 'debit'),
    business_page: 'purchase-inbounds',
    voucher_source: 'purchase_inbound',
  }))

  const receivableAmount = totalOf(db,
    'SELECT COALESCE(SUM(amount), 0) AS total FROM receivables WHERE date <= ? AND status <> ?', [end, 'void'])
  const receivableReceived = totalOf(db, `SELECT COALESCE(SUM(a.amount), 0) AS total
    FROM receipt_allocations a JOIN receipts r ON r.id = a.receipt_id
    WHERE r.status = 'posted' AND r.date <= ?`, [end])
  result.push(reconciliationOf({
    key: 'ar_balance',
    label: '应收账款余额',
    group: '应收',
    business_amount: round2(receivableAmount - receivableReceived),
    gl_amount: balanceSum(ledger, ['1122']),
    detail: '业务口径：应收单金额合计（截至期末）扣减已过账收款核销金额，含期初应收单；总账口径：1122 应收账款期末余额。',
    accounts: accountsOfBalance(ledger, ['1122']),
    business_page: 'receivables',
    voucher_source: 'sales',
  }))

  const payableAmount = totalOf(db,
    'SELECT COALESCE(SUM(amount), 0) AS total FROM payables WHERE date <= ? AND status <> ?', [end, 'void'])
  const payablePaid = totalOf(db, `SELECT COALESCE(SUM(a.amount), 0) AS total
    FROM payment_allocations a JOIN payments p ON p.id = a.payment_id
    WHERE p.status = 'posted' AND p.date <= ?`, [end])
  result.push(reconciliationOf({
    key: 'ap_balance',
    label: '应付账款余额',
    group: '应付',
    business_amount: round2(payableAmount - payablePaid),
    gl_amount: balanceSum(ledger, ['2202'], -1),
    detail: '业务口径：应付单金额合计（截至期末）扣减已过账付款核销金额，含期初应付单；总账口径：2202 应付账款期末贷方余额。',
    accounts: accountsOfBalance(ledger, ['2202'], -1),
    business_page: 'payables',
    voucher_source: 'purchase',
  }))

  const inventoryBusiness = totalOf(db,
    'SELECT COALESCE(SUM(amount), 0) AS total FROM inventory_movements WHERE date <= ?', [end])
  result.push(reconciliationOf({
    key: 'inventory_balance',
    label: '存货余额',
    group: '库存',
    business_amount: inventoryBusiness,
    gl_amount: balanceSum(ledger, ['1403', '1405']),
    detail: '业务口径：库存出入库流水金额累计（截至期末，含期初库存）；总账口径：1403 原材料与 1405 库存商品期末余额合计。',
    accounts: accountsOfBalance(ledger, ['1403', '1405']),
    business_page: 'inventory-stock',
    voucher_source: 'inventory',
  }))

  const salesCostBusiness = totalOf(db,
    "SELECT COALESCE(SUM(-amount), 0) AS total FROM inventory_movements WHERE period = ? AND type = 'sales_out'", [period])
  result.push(reconciliationOf({
    key: 'sales_cost',
    label: '主营业务成本结转',
    group: '成本',
    business_amount: salesCostBusiness,
    gl_amount: occurrenceSum(occurrence, ['6401'], 'debit'),
    detail: '业务口径：本期销售出库成本合计（出库成本流水）；总账口径：6401 主营业务成本本期借方发生额。销售退货成本冲回单独在退货单核对。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['6401'], 'debit'),
    business_page: 'sales-outbounds',
    voucher_source: 'sales_outbound',
  }))

  const productionBusiness = totalOf(db,
    "SELECT COALESCE(SUM(amount), 0) AS total FROM inventory_movements WHERE period = ? AND type = 'production_in'", [period])
  result.push(reconciliationOf({
    key: 'production_completion',
    label: '生产成本结转',
    group: '生产',
    business_amount: productionBusiness,
    gl_amount: occurrenceSum(occurrence, ['5001'], 'credit'),
    detail: '业务口径：本期生产入库流水金额（完工入库与生产退料入库）；总账口径：5001 生产成本本期贷方发生额（结转完工成本）。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['5001'], 'credit'),
    business_page: 'work-orders',
    voucher_source: 'production_complete',
  }))

  const payrollBusiness = totalOf(db,
    "SELECT COALESCE(SUM(total_gross), 0) AS total FROM payroll_periods WHERE period = ? AND status = 'posted'", [period])
  result.push(reconciliationOf({
    key: 'payroll_accrual',
    label: '工资计提',
    group: '工资',
    business_amount: payrollBusiness,
    gl_amount: occurrenceSum(occurrence, ['221101'], 'credit'),
    detail: '业务口径：本期已过账工资表的应发工资合计；总账口径：221101 工资本期贷方发生额。单位社保与代扣个税在 221102 / 222106 科目另计。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['221101'], 'credit'),
    business_page: 'payroll',
    voucher_source: 'payroll',
  }))

  const depreciationBusiness = totalOf(db,
    "SELECT COALESCE(SUM(amount), 0) AS total FROM asset_depreciations WHERE period = ? AND status = 'posted'", [period])
  result.push(reconciliationOf({
    key: 'depreciation',
    label: '固定资产折旧',
    group: '固定资产',
    business_amount: depreciationBusiness,
    gl_amount: occurrenceSum(occurrence, ['1602'], 'credit'),
    detail: '业务口径：本期已计提固定资产折旧金额（折旧明细已过账行）；总账口径：1602 累计折旧本期贷方发生额。',
    accounts: accountsOfOccurrence(ledger, occurrence, ['1602'], 'credit'),
    business_page: 'depreciation',
    voucher_source: 'asset',
  }))

  const fixedAssetBusiness = totalOf(db, `SELECT COALESCE(SUM(original_value), 0) AS total FROM assets
    WHERE (status <> 'disposed' OR (disposed_date IS NOT NULL AND disposed_date > ?))
      AND (start_date = '' OR start_date <= ?)`, [end, end])
  result.push(reconciliationOf({
    key: 'fixed_asset_original',
    label: '固定资产原值',
    group: '固定资产',
    business_amount: fixedAssetBusiness,
    gl_amount: balanceSum(ledger, ['1601']),
    detail: '业务口径：期末未处置且已启用的固定资产卡片原值合计（按启用日期判断是否已入账）；总账口径：1601 固定资产期末余额。',
    accounts: accountsOfBalance(ledger, ['1601']),
    business_page: 'assets',
    voucher_source: 'asset',
  }))

  result.push(reconciliationOf({
    key: 'cash_journal',
    label: '货币资金账账核对',
    group: '资金',
    business_amount: journalClosingOf(db, ledger, start, end),
    gl_amount: balanceSum(ledger, ['1001', '1002']),
    detail: '业务口径：库存现金与银行日记账按凭证日期归集的期末余额（含期初）；总账口径：1001 与 1002 货币资金期末余额。差异通常来自凭证日期与会计期间不一致。',
    accounts: accountsOfBalance(ledger, ['1001', '1002']),
    business_page: 'cash-journal',
    voucher_source: 'cash',
  }))

  return result
}

/**
 * 资金日记账期末余额：与出纳日记账一致按凭证日期归集，
 * 期初取最新期初快照，并叠加快照之后、本期开始日期之前的发生额。
 */
function journalClosingOf(db, ledger, start, end) {
  const snapshot = ledger.snapshot
  let opening = 0
  let before = 0
  if (snapshot) {
    opening = totalOf(db, `SELECT COALESCE(SUM(debit - credit), 0) AS total FROM opening_balances
      WHERE period = ? AND account_code IN (${placeholders(CASH_ACCOUNT_CODES)})`, [snapshot, ...CASH_ACCOUNT_CODES])
    before = totalOf(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS total
      FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
      WHERE v.status = 'posted' AND v.period >= ? AND v.date < ?
        AND e.account_code IN (${placeholders(CASH_ACCOUNT_CODES)})`, [snapshot, start, ...CASH_ACCOUNT_CODES])
  }
  const during = totalOf(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS total
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.date >= ? AND v.date <= ?
      AND e.account_code IN (${placeholders(CASH_ACCOUNT_CODES)})`, [start, end, ...CASH_ACCOUNT_CODES])
  return round2(opening + before + during)
}

/** 六条主业务链：步骤计数与金额来自真实单据与库存流水，草稿与作废不计入金额口径。 */
function buildChains(db, period) {
  const chains = []

  chains.push(chainOf('sales', '销售 → 回款', [
    stepOf('quotation', '销售报价', 'sales-quotations', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM sales_quotations WHERE period = ? AND status IN ('confirmed', 'converted')", [period])),
    stepOf('contract', '销售合同', 'sales-contracts', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM sales_contracts WHERE period = ? AND status IN ('active', 'completed')", [period])),
    stepOf('order', '销售订单', 'sales-orders', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM sales_orders WHERE period = ? AND status IN ('confirmed', 'closed')", [period])),
    stepOf('delivery', '发货通知', 'sales-deliveries', statOf(db,
      `SELECT COUNT(*) AS count, COALESCE(SUM((SELECT COALESCE(SUM(l.amount), 0) FROM sales_delivery_lines l
        WHERE l.delivery_id = d.id)), 0) AS amount
        FROM sales_deliveries d WHERE d.period = ? AND d.status = 'shipped'`, [period])),
    stepOf('outbound', '销售出库', 'sales-outbounds', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM sales_outbounds WHERE period = ? AND status = 'posted'", [period])),
    stepOf('invoice', '销售发票', 'sales-invoices', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM sales_invoices WHERE period = ? AND status = 'posted'", [period])),
    stepOf('receipt', '销售回款', 'receipts', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM receipts WHERE period = ? AND status = 'posted'", [period])),
  ]))

  chains.push(chainOf('purchase', '采购 → 付款', [
    stepOf('requisition', '采购申请', 'purchase-requisitions', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM purchase_requisitions WHERE period = ? AND status IN ('approved', 'converted')", [period])),
    stepOf('order', '采购订单', 'purchase-orders', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM purchase_orders WHERE period = ? AND status IN ('confirmed', 'closed')", [period])),
    stepOf('inbound', '采购入库', 'purchase-inbounds', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM purchase_inbounds WHERE period = ? AND status = 'posted'", [period])),
    stepOf('invoice', '采购发票', 'purchase-invoices', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount FROM purchase_invoices WHERE period = ? AND status = 'posted'", [period])),
    stepOf('payment', '采购付款', 'payments', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM payments WHERE period = ? AND status = 'posted'", [period])),
  ]))

  chains.push(chainOf('production', '生产 → 入库', [
    stepOf('work_order', '生产工单', 'work-orders', statOf(db,
      `SELECT COUNT(*) AS count, COALESCE(SUM((SELECT COALESCE(SUM(m.amount), 0) FROM work_order_materials m
        WHERE m.work_order_id = w.id)), 0) AS amount
        FROM work_orders w WHERE w.period = ? AND w.status <> 'cancelled'`, [period])),
    stepOf('issue', '生产领料', 'material-docs', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(-amount), 0) AS amount FROM inventory_movements WHERE period = ? AND type = 'production_out'", [period])),
    stepOf('report', '扫码报工', 'mes-report', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(piece_wage), 0) AS amount FROM mes_reports WHERE period = ? AND status = 'posted'", [period])),
    stepOf('completion', '完工入库', 'work-orders', statOf(db,
      "SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS amount FROM inventory_movements WHERE period = ? AND type = 'production_in'", [period])),
    stepOf('inspection', '完工检验', 'inspections', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM quality_inspections WHERE period = ? AND type = 'final'", [period])),
  ]))

  const end = periodEnd(period)
  chains.push(chainOf('inventory', '库存 → 成本', [
    stepOf('stock', '库存余额', 'inventory-stock', statOf(db, `SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS amount
      FROM (SELECT material_id, warehouse_id, SUM(amount) AS total FROM inventory_movements
        WHERE date <= ? GROUP BY material_id, warehouse_id HAVING ABS(SUM(amount)) > 0.004)`, [end])),
    stepOf('movement', '出入库流水', 'inventory-movements', statOf(db,
      'SELECT COUNT(*) AS count, COALESCE(SUM(ABS(amount)), 0) AS amount FROM inventory_movements WHERE period = ?', [period])),
    stepOf('collection', '成本归集', 'cost-accounting', statOf(db,
      'SELECT COUNT(*) AS count, COALESCE(SUM(total_cost), 0) AS amount FROM cost_allocations WHERE period = ?', [period])),
    stepOf('finished', '完工成本', 'cost-report', statOf(db,
      'SELECT COUNT(*) AS count, COALESCE(SUM(finished_cost), 0) AS amount FROM cost_allocations WHERE period = ?', [period])),
  ], ['stock']))

  chains.push(chainOf('quality', '质量检验 → 处置', [
    stepOf('incoming', '来料检验', 'inspections', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM quality_inspections WHERE period = ? AND type = 'incoming'", [period])),
    stepOf('process', '过程检验', 'inspections', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM quality_inspections WHERE period = ? AND type = 'process'", [period])),
    stepOf('final', '成品检验', 'inspections', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM quality_inspections WHERE period = ? AND type = 'final'", [period])),
    stepOf('disposition', '不良处置', 'quality-dispositions', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM quality_dispositions WHERE period = ? AND status <> 'cancelled'", [period])),
    stepOf('capa', '纠正预防', 'capa', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM capa_records WHERE created_at LIKE ?", [period + '%'])),
  ]))

  chains.push(chainOf('finance', '凭证 → 期末结账', [
    stepOf('entry', '凭证录入', 'vouchers', statOf(db,
      `SELECT COUNT(*) AS count, COALESCE(SUM((SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e
        WHERE e.voucher_id = v.id)), 0) AS amount FROM vouchers v WHERE v.period = ?`, [period])),
    stepOf('audit', '凭证审核', 'voucher-audit', statOf(db,
      `SELECT COUNT(*) AS count, COALESCE(SUM((SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e
        WHERE e.voucher_id = v.id)), 0) AS amount FROM vouchers v
        WHERE v.period = ? AND v.status IN ('audited', 'posted')`, [period])),
    stepOf('post', '凭证过账', 'vouchers', statOf(db,
      `SELECT COUNT(*) AS count, COALESCE(SUM((SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e
        WHERE e.voucher_id = v.id)), 0) AS amount FROM vouchers v WHERE v.period = ? AND v.status = 'posted'`, [period])),
    stepOf('closing', '结转损益', 'closing', statOf(db,
      `SELECT COUNT(*) AS count, COALESCE(SUM((SELECT COALESCE(SUM(e.debit), 0) FROM voucher_entries e
        WHERE e.voucher_id = v.id)), 0) AS amount FROM vouchers v WHERE v.period = ? AND v.source = 'closing'`, [period])),
    stepOf('close', '期末结账', 'period-close', statOf(db,
      "SELECT COUNT(*) AS count, 0 AS amount FROM periods WHERE year = ? AND month = ? AND status = 'closed'",
      [Number(period.slice(0, 4)), Number(period.slice(5, 7))])),
  ]))

  return chains
}

/** 未生成凭证清单的检查口径：已过账单据按来源规则匹配 vouchers.source 与 source_id。 */
const UNPOSTED_CHECKS = [
  {
    key: 'sales_invoice',
    label: '已过账未生成凭证的销售发票',
    page: 'sales-invoices',
    hint: '销售发票过账会按来源 sales_invoice / sales 生成收入凭证；未匹配到来源凭证时请在凭证查询按来源核对，或反审核后重新过账。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.total), 0) AS amount FROM sales_invoices x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source IN ('sales_invoice', 'sales')
          AND v.source_id = CAST(x.id AS TEXT))`,
  },
  {
    key: 'purchase_invoice',
    label: '已过账未生成凭证的采购发票',
    page: 'purchase-invoices',
    hint: '采购发票过账会按来源 purchase_invoice / purchase 生成应付与进项凭证；历史导入单据可能是汇总凭证，请核对来源登记。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.total), 0) AS amount FROM purchase_invoices x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source IN ('purchase_invoice', 'purchase')
          AND v.source_id = CAST(x.id AS TEXT))`,
  },
  {
    key: 'sales_outbound',
    label: '已过账未生成凭证的销售出库单',
    page: 'sales-outbounds',
    hint: '销售出库过账会生成主营业务成本凭证；未匹配说明成本凭证缺失，需核对出库过账记录。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.cost_amount), 0) AS amount FROM sales_outbounds x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'sales_outbound'
          AND v.source_id = CAST(x.id AS TEXT))`,
  },
  {
    key: 'purchase_inbound',
    label: '已过账未生成凭证的采购入库单',
    page: 'purchase-inbounds',
    hint: '采购入库过账会生成暂估入库凭证；未匹配说明入库凭证缺失，需核对入库过账记录。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.amount), 0) AS amount FROM purchase_inbounds x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'purchase_inbound'
          AND v.source_id = CAST(x.id AS TEXT))`,
  },
  {
    key: 'receipt',
    label: '已过账未生成凭证的收款单',
    page: 'receipts',
    hint: '收款单过账按 cash 来源生成收款凭证；历史演示数据可能用汇总凭证，逐单来源未登记时会出现在本清单。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.amount), 0) AS amount FROM receipts x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'cash'
          AND v.source_id = 'receipt:' || x.id)`,
  },
  {
    key: 'payment',
    label: '已过账未生成凭证的付款单',
    page: 'payments',
    hint: '付款单过账按 cash 来源生成付款凭证；历史演示数据可能用汇总凭证，逐单来源未登记时会出现在本清单。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.amount), 0) AS amount FROM payments x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'cash'
          AND v.source_id = 'payment:' || x.id)`,
  },
  {
    key: 'inventory_bill',
    label: '已过账未生成凭证的库存单据',
    page: 'inventory-in',
    hint: '库存单据过账按 inventory 来源生成凭证（source_id 形如 bill:单据ID）；未匹配说明凭证缺失。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.amount), 0) AS amount FROM inventory_bills x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'inventory'
          AND v.source_id = 'bill:' || x.id)`,
  },
  {
    key: 'inventory_check',
    label: '已过账未生成凭证的盘点单',
    page: 'inventory-checks',
    hint: '盘点单过账按 inventory 来源生成盘盈盘亏凭证（source_id 形如 check:盘点单ID）；未匹配说明凭证缺失。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(ABS(x.amount)), 0) AS amount FROM inventory_checks x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'inventory'
          AND v.source_id = 'check:' || x.id)`,
  },
  {
    key: 'production_material',
    label: '已过账未生成凭证的生产材料单据',
    page: 'material-docs',
    hint: '领料、退料与倒冲过账会按 production_issue / production_return 来源生成材料凭证；补料只留痕不生成凭证，不在本清单。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.total_amount), 0) AS amount FROM production_material_docs x
      WHERE x.status = 'posted' AND x.period = ? AND x.doc_type <> 'supplement' AND x.voucher_id IS NULL
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source IN ('production_issue', 'production_return')
          AND v.source_id = CAST(x.work_order_id AS TEXT))`,
  },
  {
    key: 'payroll_period',
    label: '已过账未生成凭证的工资表',
    page: 'payroll',
    hint: '工资过账会生成计提、代扣、单位社保与发放四类凭证（source_id 形如 payroll:期间:步骤）；未匹配说明工资凭证缺失。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.total_gross), 0) AS amount FROM payroll_periods x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'payroll'
          AND v.source_id LIKE 'payroll:' || x.period || ':%')`,
  },
  {
    key: 'asset_depreciation',
    label: '已过账未生成凭证的折旧',
    page: 'depreciation',
    hint: '折旧计提按期间生成一张汇总凭证（source_id 形如 depreciation:期间）；未匹配说明折旧凭证缺失。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.amount), 0) AS amount FROM asset_depreciations x
      WHERE x.status = 'posted' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'asset'
          AND v.source_id = 'depreciation:' || x.period)`,
  },
  {
    key: 'tax_filing',
    label: '已缴税未生成凭证的纳税申报',
    page: 'vat-filing',
    hint: '缴税会按 tax 来源生成缴款凭证（source_id 形如 filing:申报ID）；未匹配说明缴款凭证缺失。',
    sql: `SELECT COUNT(*) AS count, COALESCE(SUM(x.tax_amount), 0) AS amount FROM tax_filings x
      WHERE x.status = 'paid' AND x.period = ?
        AND NOT EXISTS (SELECT 1 FROM vouchers v WHERE v.source = 'tax'
          AND v.source_id = 'filing:' || x.id)`,
  },
]

function buildUnposted(db, period) {
  const rows = []
  for (const check of UNPOSTED_CHECKS) {
    const stat = statOf(db, check.sql, [period])
    if (stat.count <= 0) continue
    rows.push({
      key: check.key,
      label: check.label,
      count: stat.count,
      amount: stat.amount,
      page: check.page,
      hint: check.hint,
    })
  }
  return rows
}

/**
 * 业财一体看板：按期间返回勾稽结果、主业务链、未生成凭证清单与一致率。
 * 只读，不写审计与业务表；期间缺省取公司当前期间，格式非法时抛中文错误。
 */
export function businessFinanceOverview(store, query = {}) {
  const db = store.requireDb()
  const period = resolvePeriod(db, query)
  const ledger = loadLedger(db, period)
  const occurrence = occurrenceMapOf(db, period)

  const reconciliations = buildReconciliations(db, period, ledger, occurrence)
  const chains = buildChains(db, period)
  const unposted = buildUnposted(db, period)

  const okCount = reconciliations.filter((row) => row.status === 'ok').length
  const warnCount = reconciliations.length - okCount
  const unpostedCount = unposted.reduce((sum, row) => sum + row.count, 0)
  const coverage = reconciliations.length
    ? round2((okCount / reconciliations.length) * 100)
    : 100

  const notes = [
    '业务金额取业务单据已过账 / 已确认口径，总账金额只认已过账凭证；结转损益凭证不计入损益类科目发生额。',
    '期末余额类勾稽按所选期间期末口径：期初取 opening_balances 最新快照，并叠加快照之后、期末之前的已过账发生额。',
    '业务金额与总账金额均按分四舍五入，差异在 ±' + TOLERANCE.toFixed(2) + ' 元以内视为勾稽一致，超出记预警。',
    '业务链步骤按已确认 / 已过账状态统计，草稿与作废单据不计入金额；步骤无单据但链路上游有单据时标记为断点。',
    '未生成凭证清单按单据来源规则匹配 vouchers.source 与 source_id；历史导入或演示数据使用汇总凭证时可能命中，请按提示在凭证查询核对来源。',
  ]
  if (unpostedCount > 0) {
    notes.push('本期共 ' + unpostedCount + ' 张已过账单据未匹配到来源凭证，涉及 ' + unposted.length + ' 类单据，建议先在对应业务页反审核后重新过账，或核对凭证来源登记。')
  }

  return {
    period,
    generated_at: nowStamp(),
    summary: {
      reconciliation_count: reconciliations.length,
      ok_count: okCount,
      warn_count: warnCount,
      unposted_count: unpostedCount,
      coverage_percent: coverage,
    },
    reconciliations,
    chains,
    unposted,
    notes,
  }
}
