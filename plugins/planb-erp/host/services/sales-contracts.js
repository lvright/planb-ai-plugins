/**
 * 销售合同服务：合同档案草稿 → 激活 → 销售订单执行 → 完成 / 终止。
 *
 * 合同只做档案与执行约束：激活不等于生成订单，订单在销售订单页手工关联（sales_orders.contract_id）。
 * 明细金额、税额与表头合计都由服务端按数量、单价、税率重算；订单关联时再按非取消订单累计
 * 校验客户一致、物料在合同内、累计下单数量不超过合同数量，避免超合同执行。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, transaction,
} from './common.js'
import { assertDocApprovalBefore } from './approval-flows.js'
import { assertPeriodOpen } from './voucher.js'

const DEFAULT_TAX_RATE = 13
const NON_CANCELLED_ORDER = "o.status <> 'cancelled'"

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function insertRow(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function mustRow(db, table, id, label) {
  const row = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [int(id)])
  if (!row) throw new Error(label + '不存在。')
  return row
}

/** 审批中的合同不允许改单、删除或激活，必须先撤销审批再操作。 */
function assertNoPendingApproval(db, docId) {
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = 'sales_contract' AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1", [int(docId)])
  if (pending) throw new Error('销售合同正在审批中，请先撤销审批再操作。')
}

function sumBy(list, key) {
  return round2(list.reduce((sum, item) => round2(sum + Number(item[key] || 0)), 0))
}

/** 合同日期必须为合法 YYYY-MM-DD；开始/结束日期可留空，填写时同样校验格式。 */
function dateOf(value, label) {
  const date = text(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(label + '必须为 YYYY-MM-DD 格式。')
  return date
}

function optionalDateOf(value, label) {
  const date = text(value)
  return date ? dateOf(date, label) : ''
}

function taxRateOf(value, fallback) {
  const source = value === undefined || value === null || value === '' ? fallback : value
  const rate = round2(source)
  if (!(rate >= 0 && rate <= 100)) throw new Error('税率应在 0 到 100 之间。')
  return rate
}

function lineInputs(value, label) {
  const list = Array.isArray(value) ? value : []
  if (!list.length) throw new Error(label + '至少需要一行明细。')
  return list
}

/** 合同明细：物料、数量、单价、税率逐行校验，金额与税额由服务端重算。 */
function linesOf(db, inputs) {
  const used = new Set()
  return inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    const key = Number(material.id)
    if (used.has(key)) throw new Error('合同明细中同一物料只能出现一次：' + material.name + '。')
    used.add(key)
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('合同明细数量必须大于零。')
    const price = round2(input.price)
    if (price < 0) throw new Error('合同明细单价不能为负数。')
    const taxRate = taxRateOf(input.tax_rate, material.tax_rate)
    const amount = round2(qty * price)
    const taxAmount = round2(amount * taxRate / 100)
    return {
      material_id: key,
      qty,
      price,
      tax_rate: taxRate,
      amount,
      tax_amount: taxAmount,
      total: round2(amount + taxAmount),
      remark: text(input.remark),
    }
  })
}

function insertLines(db, contractId, lines) {
  for (const line of lines) insertRow(db, 'sales_contract_lines', { contract_id: contractId, ...line })
}

function lineRowsOf(db, contractId) {
  return all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit, ' +
    '(SELECT COALESCE(SUM(sol.qty), 0) FROM sales_order_lines sol JOIN sales_orders so ON so.id = sol.order_id ' +
    "WHERE so.contract_id = l.contract_id AND so.status <> 'cancelled' AND sol.material_id = l.material_id) AS ordered_qty " +
    'FROM sales_contract_lines l LEFT JOIN materials m ON m.id = l.material_id ' +
    'WHERE l.contract_id = ? ORDER BY l.id', [int(contractId)])
}

function orderRowsOf(db, contractId) {
  return all(db, 'SELECT o.id, o.number, o.date, o.period, o.status, o.amount, o.total, o.salesman ' +
    'FROM sales_orders o WHERE o.contract_id = ? ORDER BY o.date DESC, o.id DESC', [int(contractId)])
}

function rowOf(db, id) {
  const row = get(db, 'SELECT c.*, cu.code AS customer_code, cu.name AS customer_name, cu.short_name AS customer_short_name, ' +
    'cu.salesman AS customer_salesman, ' +
    '(SELECT COUNT(*) FROM sales_contract_lines l WHERE l.contract_id = c.id) AS line_count, ' +
    '(SELECT COUNT(*) FROM sales_orders o WHERE o.contract_id = c.id AND ' + NON_CANCELLED_ORDER + ') AS order_count, ' +
    '(SELECT COALESCE(SUM(o.total), 0) FROM sales_orders o WHERE o.contract_id = c.id AND ' + NON_CANCELLED_ORDER + ') AS order_amount ' +
    'FROM sales_contracts c LEFT JOIN customers cu ON cu.id = c.customer_id WHERE c.id = ?', [int(id)])
  if (!row) throw new Error('销售合同不存在。')
  return row
}

function listFilters(query = {}) {
  const clauses = []
  const params = []
  if (int(query.customerId)) { clauses.push('c.customer_id = ?'); params.push(int(query.customerId)) }
  if (text(query.from)) { clauses.push('c.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('c.date <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(c.number LIKE ? OR c.owner LIKE ? OR c.terms LIKE ? OR c.remark LIKE ? OR cu.name LIKE ? OR cu.short_name LIKE ?)')
    params.push(like, like, like, like, like, like)
  }
  return { clauses, params }
}

/**
 * 合同列表：状态页签只影响行与总数，summary 按客户/关键字/日期范围统计，
 * 便于切换页签时 KPI 不跳变；每行带非取消订单数与已下单金额。
 */
export function listSalesContracts(db, query = {}) {
  const { clauses, params } = listFilters(query)
  const status = text(query.status)
  const conditions = [...clauses]
  const rowParams = [...params]
  if (status) { conditions.push('c.status = ?'); rowParams.push(status) }
  const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : ''
  const baseWhere = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const from = ' FROM sales_contracts c LEFT JOIN customers cu ON cu.id = c.customer_id'
  const { page, pageSize, offset } = pagingOf(query)
  const totals = get(db, 'SELECT COUNT(*) AS count' + from + where, rowParams) || {}
  const summaryTotals = get(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(c.amount), 0) AS amount, ' +
    'COALESCE(SUM(c.tax_amount), 0) AS tax_amount, COALESCE(SUM(c.total), 0) AS total' + from + baseWhere, params) || {}
  const orders = get(db, 'SELECT COUNT(o.id) AS order_count, COALESCE(SUM(o.total), 0) AS order_amount ' +
    'FROM sales_orders o JOIN sales_contracts c ON c.id = o.contract_id ' +
    'LEFT JOIN customers cu ON cu.id = c.customer_id' +
    (baseWhere ? baseWhere + ' AND ' : ' WHERE ') + NON_CANCELLED_ORDER, params) || {}
  const rows = all(db, 'SELECT c.*, cu.code AS customer_code, cu.name AS customer_name, cu.short_name AS customer_short_name, ' +
    '(SELECT COUNT(*) FROM sales_contract_lines l WHERE l.contract_id = c.id) AS line_count, ' +
    '(SELECT COUNT(*) FROM sales_orders o WHERE o.contract_id = c.id AND ' + NON_CANCELLED_ORDER + ') AS order_count, ' +
    '(SELECT COALESCE(SUM(o.total), 0) FROM sales_orders o WHERE o.contract_id = c.id AND ' + NON_CANCELLED_ORDER + ') AS order_amount' +
    from + where + ' ORDER BY c.date DESC, c.id DESC LIMIT ? OFFSET ?', [...rowParams, pageSize, offset])
  return {
    rows,
    total: int(totals.count),
    page,
    pageSize,
    summary: {
      count: int(summaryTotals.count),
      amount: round2(summaryTotals.amount),
      tax_amount: round2(summaryTotals.tax_amount),
      total: round2(summaryTotals.total),
      order_count: int(orders.order_count),
      order_amount: round2(orders.order_amount),
    },
  }
}

/** 合同详情：表头 + 明细（含累计已下单数量）+ 关联销售订单。 */
export function getSalesContract(db, id) {
  const row = rowOf(db, id)
  return { row, lines: lineRowsOf(db, row.id), orders: orderRowsOf(db, row.id) }
}

function prepareContract(db, body = {}, existing) {
  const date = dateOf(body.date, '合同日期')
  const period = periodOfDate(date)
  const customer = mustRow(db, 'customers', body.customer_id, '客户')
  const startDate = optionalDateOf(body.start_date, '合同开始日期')
  const endDate = optionalDateOf(body.end_date, '合同结束日期')
  if (startDate && endDate && endDate < startDate) throw new Error('合同结束日期不能早于开始日期。')
  const lines = linesOf(db, lineInputs(body.lines, '销售合同'))
  const amount = sumBy(lines, 'amount')
  const taxAmount = sumBy(lines, 'tax_amount')
  const total = round2(amount + taxAmount)
  return {
    payload: {
      date,
      period,
      customer_id: Number(customer.id),
      owner: text(body.owner, existing ? text(existing.owner) : ''),
      start_date: startDate,
      end_date: endDate,
      amount,
      tax_amount: taxAmount,
      total,
      terms: text(body.terms),
      remark: text(body.remark),
      updated_at: nowStamp(),
    },
    lines,
  }
}

function saveContract(db, body, existingId) {
  const existing = existingId ? mustRow(db, 'sales_contracts', existingId, '销售合同') : null
  if (existing && text(existing.status) !== 'draft') throw new Error('只有草稿状态的销售合同可以修改。')
  if (existing) assertNoPendingApproval(db, existing.id)
  const { payload, lines } = prepareContract(db, body, existing)
  assertPeriodOpen(db, payload.period)
  if (existingId) {
    const keys = Object.keys(payload)
    transaction(db, () => {
      run(db, 'UPDATE sales_contracts SET ' + keys.map((key) => key + ' = ?').join(', ') + ' WHERE id = ?',
        [...keys.map((key) => payload[key]), existingId])
      run(db, 'DELETE FROM sales_contract_lines WHERE contract_id = ?', [existingId])
      insertLines(db, existingId, lines)
    })
    return getSalesContract(db, existingId)
  }
  const contractId = transaction(db, () => {
    const id = insertRow(db, 'sales_contracts', {
      number: nextDocumentNumber(db, 'sales_contracts', 'HT', payload.period),
      date: payload.date,
      period: payload.period,
      customer_id: payload.customer_id,
      owner: payload.owner,
      start_date: payload.start_date,
      end_date: payload.end_date,
      amount: payload.amount,
      tax_amount: payload.tax_amount,
      total: payload.total,
      status: 'draft',
      terms: payload.terms,
      remark: payload.remark,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    insertLines(db, id, lines)
    return id
  })
  return getSalesContract(db, contractId)
}

export function createSalesContract(db, body = {}) {
  if (int(body && body.id)) throw new Error('新建销售合同不能携带 id。')
  return saveContract(db, body, 0)
}

export function updateSalesContract(db, id, body = {}) {
  const current = mustRow(db, 'sales_contracts', id, '销售合同')
  return saveContract(db, { ...body, id: undefined }, Number(current.id))
}

export function deleteSalesContract(db, id) {
  const contract = mustRow(db, 'sales_contracts', id, '销售合同')
  if (text(contract.status) !== 'draft') throw new Error('只有草稿状态的销售合同可以删除。')
  assertPeriodOpen(db, contract.period)
  assertNoPendingApproval(db, contract.id)
  transaction(db, () => {
    run(db, 'DELETE FROM sales_contract_lines WHERE contract_id = ?', [contract.id])
    run(db, 'DELETE FROM sales_contracts WHERE id = ?', [contract.id])
  })
  return { deleted: true, id: Number(contract.id) }
}

/**
 * 激活合同：客户存在、起止日期完整且结束不早于开始、明细非空、价税合计大于零。
 * 激活后不能再修改明细，只能完成或终止。
 */
export function activateSalesContract(db, id) {
  const contract = mustRow(db, 'sales_contracts', id, '销售合同')
  if (text(contract.status) === 'active') throw new Error('销售合同已激活，不能重复激活。')
  if (text(contract.status) !== 'draft') throw new Error('只有草稿状态的销售合同可以激活。')
  assertPeriodOpen(db, contract.period)
  assertNoPendingApproval(db, contract.id)
  const customer = get(db, 'SELECT id FROM customers WHERE id = ?', [int(contract.customer_id)])
  if (!customer) throw new Error('销售合同客户不存在，不能激活。')
  const startDate = text(contract.start_date)
  const endDate = text(contract.end_date)
  if (!startDate || !endDate) throw new Error('销售合同缺少开始或结束日期，不能激活。')
  dateOf(startDate, '合同开始日期')
  dateOf(endDate, '合同结束日期')
  if (endDate < startDate) throw new Error('合同结束日期不能早于开始日期。')
  if (!lineRowsOf(db, contract.id).length) throw new Error('销售合同没有明细，不能激活。')
  if (!(round2(contract.total) > 0)) throw new Error('销售合同价税合计必须大于零才能激活。')
  // 与审批流配置对齐：启用并要求审核时，合同必须审批通过后才能激活
  assertDocApprovalBefore(db, 'sales_contract', contract, '激活合同')
  run(db, 'UPDATE sales_contracts SET status = ?, activated_at = ?, updated_at = ? WHERE id = ?',
    ['active', nowStamp(), nowStamp(), contract.id])
  return { row: getSalesContract(db, contract.id).row }
}

export function completeSalesContract(db, id) {
  const contract = mustRow(db, 'sales_contracts', id, '销售合同')
  if (text(contract.status) === 'completed') throw new Error('销售合同已完成。')
  if (text(contract.status) !== 'active') throw new Error('只有执行中的销售合同可以标记完成。')
  assertPeriodOpen(db, contract.period)
  run(db, 'UPDATE sales_contracts SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?',
    ['completed', nowStamp(), nowStamp(), contract.id])
  return { row: getSalesContract(db, contract.id).row }
}

/** 终止合同：理由必填；执行中与已完成的合同都可终止，草稿直接删除即可。 */
export function terminateSalesContract(db, id, reasonInput) {
  const contract = mustRow(db, 'sales_contracts', id, '销售合同')
  const reason = text(reasonInput)
  if (!reason) throw new Error('终止销售合同必须填写终止理由。')
  if (text(contract.status) === 'terminated') throw new Error('销售合同已终止。')
  if (text(contract.status) === 'draft') throw new Error('草稿销售合同无需终止，可直接删除。')
  assertPeriodOpen(db, contract.period)
  run(db, 'UPDATE sales_contracts SET status = ?, terminated_at = ?, terminated_reason = ?, updated_at = ? WHERE id = ?',
    ['terminated', nowStamp(), reason, nowStamp(), contract.id])
  return { row: getSalesContract(db, contract.id).row }
}

// 演示合同：一张执行中（已挂部分执行订单，保留未执行行）、一张草稿
const DEMO_CONTRACTS = [
  {
    number: 'HT-202612-0001', date: '2026-12-01', period: '2026-12', customer: 'C-004', owner: '王磊',
    start_date: '2026-12-01', end_date: '2027-06-30', status: 'active', activated_at: '2026-12-01 09:30:00',
    terms: '年度框架合同：控制柜与操作面板按订单分批交付，验收合格后 30 天付款。',
    remark: '恒力装备 2027 年度框架合同',
    lines: [['FG-CTRL-101', 10, 45500, 13], ['FG-PANEL-103', 30, 7600, 13]],
  },
  {
    number: 'HT-202612-0002', date: '2026-12-06', period: '2026-12', customer: 'C-007', owner: '陈峰',
    start_date: '2026-12-01', end_date: '2027-03-31', status: 'draft', activated_at: null,
    terms: '试单合同：配电箱与采集模块按季度交付，首单确认后转正式合同。',
    remark: '景行智能配电箱与采集模块试单合同',
    lines: [['FG-BOX-102', 50, 12400, 13], ['FG-MOD-105', 100, 5600, 13]],
  },
]

/**
 * 幂等补齐销售合同演示数据，并把演示销售订单挂到执行中的合同形成执行视图。
 * 缺少演示客户/物料的空账套整体跳过；已有同号合同不重复写入。
 */
export function ensureSalesContractSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'sales_contract_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const customerOf = (code) => get(db, 'SELECT * FROM customers WHERE code = ?', [code])
  const materialOf = (code) => get(db, 'SELECT * FROM materials WHERE code = ?', [code])
  const customers = { 'C-004': customerOf('C-004'), 'C-007': customerOf('C-007') }
  const materials = {}
  for (const code of ['FG-CTRL-101', 'FG-PANEL-103', 'FG-BOX-102', 'FG-MOD-105']) materials[code] = materialOf(code)
  const missing = !customers['C-004'] || !customers['C-007'] ||
    Object.keys(materials).some((code) => !materials[code])
  if (missing) return { seeded: false, reason: '缺少演示基础档案' }
  return transaction(db, () => {
    let created = 0
    for (const item of DEMO_CONTRACTS) {
      if (get(db, 'SELECT id FROM sales_contracts WHERE number = ?', [item.number])) continue
      const lines = item.lines.map(([materialCode, qty, price, taxRate]) => {
        const amount = round2(qty * price)
        const taxAmount = round2(amount * taxRate / 100)
        return {
          material_id: materials[materialCode].id,
          qty,
          price,
          tax_rate: taxRate,
          amount,
          tax_amount: taxAmount,
          total: round2(amount + taxAmount),
          remark: '',
        }
      })
      const amount = sumBy(lines, 'amount')
      const taxAmount = sumBy(lines, 'tax_amount')
      const contractId = insertRow(db, 'sales_contracts', {
        number: item.number,
        date: item.date,
        period: item.period,
        customer_id: customers[item.customer].id,
        owner: item.owner,
        start_date: item.start_date,
        end_date: item.end_date,
        amount,
        tax_amount: taxAmount,
        total: round2(amount + taxAmount),
        status: item.status,
        terms: item.terms,
        remark: item.remark,
        activated_at: item.activated_at,
        completed_at: null,
        terminated_at: null,
        terminated_reason: '',
        created_at: nowStamp(),
        updated_at: nowStamp(),
      })
      insertLines(db, contractId, lines)
      created += 1
    }
    // 演示订单 XS-202612-0001 的客户与执行中合同一致，挂到合同后即形成「合同 → 订单」执行视图
    let linked = 0
    const order = get(db, 'SELECT id, customer_id FROM sales_orders WHERE number = ?', ['XS-202612-0001'])
    const active = get(db, "SELECT id, customer_id FROM sales_contracts WHERE number = 'HT-202612-0001'")
    if (order && active && Number(order.customer_id) === Number(active.customer_id)) {
      const result = run(db, 'UPDATE sales_orders SET contract_id = ? WHERE id = ? AND contract_id IS NULL', [Number(active.id), Number(order.id)])
      linked = Number(result.changes) || 0
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('sales_contract_seed', '1')")
    return { seeded: true, contracts: created, linked_orders: linked }
  })
}
