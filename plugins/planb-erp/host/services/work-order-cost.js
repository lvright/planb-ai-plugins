/**
 * 工单实际成本：按期间归集材料、直接人工与制造费用，输出工单成本卡与材料差异。
 *
 * 材料取库存流水中本工单的净领料成本（production_out 领料减 production_in 退料），
 * 工单没有领料流水时回退已领数量 × 领料单价；人工取工资表生产成本科目应发工资加 16%
 * 单位社保，制造费用取 5101 结转到 5001 的金额（没有结转凭证时沿用成本核算结果），
 * 两者按工单工时占当期总工时比例分摊，工单没有实际工时时用计划工时。只读计算，
 * 不新增凭证，也不改写任何业务数据，分摊尾差保留在各工单自身。
 */
import { all, get, int, round2, text, today } from './common.js'

const EMPLOYER_SOCIAL_RATE = 0.16
// 生产退料与完工入库都写 production_in，退料备注固定以「生产退料」开头，按此前缀区分。
const RETURN_REMARK_PATTERN = '生产退料%'

const MATERIAL_SOURCE_LABELS = {
  movement: '库存流水净额',
  issued: '已领数量 × 领料单价',
  mixed: '流水净额与已领数量混合',
  none: '无领料',
}

const HOURS_SOURCE_LABELS = {
  actual: '实际工时',
  plan: '计划工时',
  none: '无工时',
}

const OVERHEAD_SOURCE_LABELS = {
  voucher: '5101 结转',
  cost_allocation: '成本核算分配',
  none: '未归集',
}

const WORK_ORDER_SELECT = `SELECT w.*, m.code AS material_code, m.name AS material_name,
    m.spec AS material_spec, m.unit AS material_unit, m.category AS material_category,
    b.code AS bom_code, b.qty AS bom_qty
  FROM work_orders w
  LEFT JOIN materials m ON m.id = w.material_id
  LEFT JOIN boms b ON b.id = w.bom_id`

function currentPeriodOf(db) {
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  return company && company.current_period ? String(company.current_period) : today().slice(0, 7)
}

function periodOf(db, value) {
  const period = text(value) || currentPeriodOf(db)
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('会计期间格式必须是 YYYY-MM。')
  return period
}

/** 本期工资中生产成本（5001）应发工资与 16% 单位社保，口径与成本服务的工资归集一致。 */
function laborPoolOf(db, period) {
  const row = get(db, `SELECT COALESCE(SUM(base_salary + bonus + allowance + overtime), 0) AS gross,
      COALESCE(SUM(CASE WHEN account_code = '5001' THEN base_salary + bonus + allowance + overtime ELSE 0 END), 0) AS production
    FROM payroll_lines WHERE period = ?`, [period])
  const gross = round2(row ? row.gross : 0)
  const wage = round2(row ? row.production : 0)
  const employerSocial = round2(gross * EMPLOYER_SOCIAL_RATE)
  const social = gross > 0.004 ? round2(employerSocial * wage / gross) : 0
  return { gross, wage, social, amount: round2(wage + social) }
}

/** 本期制造费用：优先取 5101 结转到 5001 的贷方金额，没有结转凭证时用成本核算结果回退。 */
function overheadPoolOf(db, period) {
  const voucher = get(db, `SELECT COALESCE(SUM(e.credit), 0) AS amount
    FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.status = 'posted' AND v.period = ? AND e.account_code = '5101'`, [period])
  const voucherAmount = round2(voucher ? voucher.amount : 0)
  if (voucherAmount > 0.004) return { amount: voucherAmount, source: 'voucher' }
  const allocation = get(db, 'SELECT overhead_cost, status FROM cost_allocations WHERE period = ?', [period])
  const allocated = allocation && ['calculated', 'posted'].includes(text(allocation.status))
    ? round2(allocation.overhead_cost)
    : 0
  if (allocated > 0.004) return { amount: allocated, source: 'cost_allocation' }
  return { amount: 0, source: 'none' }
}

/** 各工单工时合计：实际工时全部为零的工单改用计划工时，作为本期人工与制造费用的分摊基础。 */
function hoursMapOf(db, period) {
  const rows = all(db, `SELECT o.work_order_id AS id,
      COALESCE(SUM(o.actual_hours), 0) AS actual_hours,
      COALESCE(SUM(o.plan_hours), 0) AS plan_hours
    FROM work_order_operations o
    JOIN work_orders w ON w.id = o.work_order_id
    WHERE w.period = ?
    GROUP BY o.work_order_id`, [period])
  const map = new Map()
  for (const row of rows) {
    map.set(Number(row.id), {
      actual_hours: round2(row.actual_hours),
      plan_hours: round2(row.plan_hours),
    })
  }
  return map
}

function hoursOf(map, id) {
  const row = map.get(Number(id)) || { actual_hours: 0, plan_hours: 0 }
  if (row.actual_hours > 0.004) {
    return { hours: row.actual_hours, source: 'actual', actual_hours: row.actual_hours, plan_hours: row.plan_hours }
  }
  if (row.plan_hours > 0.004) {
    return { hours: row.plan_hours, source: 'plan', actual_hours: row.actual_hours, plan_hours: row.plan_hours }
  }
  return { hours: 0, source: 'none', actual_hours: row.actual_hours, plan_hours: row.plan_hours }
}

/** 工单用料（标准成本）按工单分组，只查一次。 */
function materialRowsOf(db, period) {
  const rows = all(db, `SELECT wm.*, m.code, m.name AS material_name, m.spec, m.unit
    FROM work_order_materials wm
    JOIN materials m ON m.id = wm.material_id
    JOIN work_orders w ON w.id = wm.work_order_id
    WHERE w.period = ?
    ORDER BY wm.work_order_id, wm.id`, [period])
  const map = new Map()
  for (const row of rows) {
    const id = Number(row.work_order_id)
    if (!map.has(id)) map.set(id, [])
    map.get(id).push(row)
  }
  return map
}

/** 工单领料与退料流水按工单、物料分组；只统计本期工单，避免跨期工单混入。 */
function movementRowsOf(db, period) {
  const map = new Map()
  const ensure = (id) => {
    const key = Number(id)
    let item = map.get(key)
    if (!item) {
      item = { out_amount: 0, return_amount: 0, by_material: new Map() }
      map.set(key, item)
    }
    return item
  }
  const ensureLine = (item, materialId) => {
    const key = Number(materialId)
    let line = item.by_material.get(key)
    if (!line) {
      line = { out_amount: 0, return_amount: 0 }
      item.by_material.set(key, line)
    }
    return line
  }
  const outs = all(db, `SELECT mv.source_id AS id, mv.material_id AS material_id,
      COALESCE(SUM(ABS(mv.amount)), 0) AS amount
    FROM inventory_movements mv
    JOIN work_orders w ON w.id = mv.source_id
    WHERE mv.source_type = 'work_order' AND mv.type = 'production_out' AND w.period = ?
    GROUP BY mv.source_id, mv.material_id`, [period])
  for (const row of outs) {
    const item = ensure(row.id)
    const amount = round2(row.amount)
    item.out_amount = round2(item.out_amount + amount)
    const line = ensureLine(item, row.material_id)
    line.out_amount = round2(line.out_amount + amount)
  }
  const returns = all(db, `SELECT mv.source_id AS id, mv.material_id AS material_id,
      COALESCE(SUM(mv.amount), 0) AS amount
    FROM inventory_movements mv
    JOIN work_orders w ON w.id = mv.source_id
    WHERE mv.source_type = 'work_order' AND mv.type = 'production_in' AND mv.remark LIKE ?
      AND w.period = ?
    GROUP BY mv.source_id, mv.material_id`, [RETURN_REMARK_PATTERN, period])
  for (const row of returns) {
    const item = ensure(row.id)
    const amount = round2(row.amount)
    item.return_amount = round2(item.return_amount + amount)
    const line = ensureLine(item, row.material_id)
    line.return_amount = round2(line.return_amount + amount)
  }
  return map
}

function contextOf(db, period) {
  const workOrders = all(db, WORK_ORDER_SELECT + ' WHERE w.period = ? ORDER BY w.date DESC, w.id DESC', [period])
  const hours = hoursMapOf(db, period)
  let totalHours = 0
  for (const workOrder of workOrders) totalHours = round2(totalHours + hoursOf(hours, workOrder.id).hours)
  return {
    period,
    workOrders,
    materials: materialRowsOf(db, period),
    movements: movementRowsOf(db, period),
    hours,
    totalHours,
    labor: laborPoolOf(db, period),
    overhead: overheadPoolOf(db, period),
  }
}

/**
 * 单张工单的材料行：实际成本取领料减退料净额；工单没有领料流水（例如只做了 MES 报工领料）
 * 时按已领数量 × 领料单价回退，已领数量本身已扣减退料，避免重复冲减。
 */
function materialLinesOf(context, workOrder) {
  const id = Number(workOrder.id)
  const materialRows = context.materials.get(id) || []
  const movement = context.movements.get(id) || null
  const rowByMaterial = new Map(materialRows.map((row) => [Number(row.material_id), row]))
  const materialIds = new Set(materialRows.map((row) => Number(row.material_id)))
  if (movement) for (const materialId of movement.by_material.keys()) materialIds.add(materialId)
  const lines = []
  let actualTotal = 0
  let standardTotal = 0
  let hasMovement = false
  let hasIssued = false
  for (const materialId of materialIds) {
    const source = rowByMaterial.get(materialId) || null
    const movementLine = movement ? movement.by_material.get(materialId) || null : null
    const standardCost = round2(source ? source.amount : 0)
    const fallbackCost = round2(source ? Number(source.issued_qty) * Number(source.unit_cost) : 0)
    let actualCost = 0
    let actualSource = 'none'
    if (movementLine && movementLine.out_amount > 0.004) {
      actualCost = round2(Math.max(0, movementLine.out_amount - movementLine.return_amount))
      actualSource = 'movement'
      hasMovement = true
    } else if (fallbackCost > 0.004) {
      actualCost = fallbackCost
      actualSource = 'issued'
      hasIssued = true
    }
    if (standardCost <= 0.004 && actualCost <= 0.004) continue
    actualTotal = round2(actualTotal + actualCost)
    standardTotal = round2(standardTotal + standardCost)
    lines.push({
      id: source ? Number(source.id) : 0,
      material_id: materialId,
      code: source ? text(source.code) : '',
      name: source ? text(source.material_name) : '',
      spec: source ? text(source.spec) : '',
      unit: source ? text(source.unit) : '',
      required_qty: round2(source ? source.required_qty : 0),
      issued_qty: round2(source ? source.issued_qty : 0),
      unit_cost: round2(source ? source.unit_cost : 0),
      standard_cost: standardCost,
      actual_cost: actualCost,
      variance: round2(actualCost - standardCost),
      source: actualSource,
      source_label: MATERIAL_SOURCE_LABELS[actualSource],
    })
  }
  const materialSource = hasMovement && hasIssued ? 'mixed' : hasMovement ? 'movement' : hasIssued ? 'issued' : 'none'
  return {
    lines,
    actual: actualTotal,
    standard: standardTotal,
    source: materialSource,
    out_amount: movement ? movement.out_amount : 0,
    return_amount: movement ? movement.return_amount : 0,
  }
}

/** 单张工单成本卡：材料 + 按工时占比分摊的人工与制造费用，再按完工比例拆完工/在制。 */
function costOf(context, workOrder) {
  const material = materialLinesOf(context, workOrder)
  const hours = hoursOf(context.hours, workOrder.id)
  const share = context.totalHours > 0.004 ? hours.hours / context.totalHours : 0
  const laborCost = round2(context.labor.amount * share)
  const overheadCost = round2(context.overhead.amount * share)
  const totalCost = round2(material.actual + laborCost + overheadCost)
  const qty = round2(workOrder.qty)
  const completedQty = round2(workOrder.completed_qty)
  const completedRatio = qty > 0 ? Math.min(1, Math.max(0, completedQty / qty)) : 0
  const completedCost = round2(totalCost * completedRatio)
  const row = {
    id: Number(workOrder.id),
    number: text(workOrder.number),
    date: text(workOrder.date),
    period: text(workOrder.period),
    status: text(workOrder.status),
    workshop: text(workOrder.workshop),
    priority: text(workOrder.priority, 'normal'),
    material_id: int(workOrder.material_id),
    material_code: text(workOrder.material_code),
    material_name: text(workOrder.material_name),
    material_spec: text(workOrder.material_spec),
    material_unit: text(workOrder.material_unit),
    bom_code: text(workOrder.bom_code),
    qty,
    completed_qty: completedQty,
    progress: qty > 0 ? round2(completedQty / qty * 100) : 0,
    hours: hours.hours,
    hours_actual: hours.actual_hours,
    hours_plan: hours.plan_hours,
    hours_source: hours.source,
    hours_source_label: HOURS_SOURCE_LABELS[hours.source],
    hours_share: share,
    material_cost: material.actual,
    labor_cost: laborCost,
    overhead_cost: overheadCost,
    total_cost: totalCost,
    completed_cost: completedCost,
    wip_cost: round2(totalCost - completedCost),
    unit_cost: qty > 0 ? round2(totalCost / qty) : 0,
    standard_material_cost: material.standard,
    material_variance: round2(material.actual - material.standard),
    material_source: material.source,
    material_source_label: MATERIAL_SOURCE_LABELS[material.source],
    material_out_amount: material.out_amount,
    material_return_amount: material.return_amount,
  }
  return { row, material, hours, share }
}

function summaryOf(rows) {
  const summary = {
    work_orders: rows.length,
    qty: 0,
    completed_qty: 0,
    hours: 0,
    material_cost: 0,
    labor_cost: 0,
    overhead_cost: 0,
    total_cost: 0,
    completed_cost: 0,
    wip_cost: 0,
    standard_material_cost: 0,
    material_variance: 0,
  }
  for (const row of rows) {
    summary.qty += Number(row.qty)
    summary.completed_qty += Number(row.completed_qty)
    summary.hours += Number(row.hours)
    summary.material_cost += Number(row.material_cost)
    summary.labor_cost += Number(row.labor_cost)
    summary.overhead_cost += Number(row.overhead_cost)
    summary.total_cost += Number(row.total_cost)
    summary.completed_cost += Number(row.completed_cost)
    summary.wip_cost += Number(row.wip_cost)
    summary.standard_material_cost += Number(row.standard_material_cost)
    summary.material_variance += Number(row.material_variance)
  }
  for (const key of Object.keys(summary)) summary[key] = key === 'work_orders' ? summary[key] : round2(summary[key])
  return summary
}

function poolsOf(context) {
  return {
    period: context.period,
    total_hours: context.totalHours,
    labor_pool: context.labor.amount,
    labor_wage: context.labor.wage,
    labor_social: context.labor.social,
    payroll_gross: context.labor.gross,
    overhead_pool: context.overhead.amount,
    overhead_source: context.overhead.source,
    overhead_source_label: OVERHEAD_SOURCE_LABELS[context.overhead.source],
  }
}

/** 列表筛选只影响展示行，不改变分摊基础：人工与制造费用始终按本期全部工单工时计算。 */
function filterRows(rows, query) {
  const keyword = text(query.q).toLowerCase()
  const status = text(query.status)
  return rows.filter((row) => {
    if (status && row.status !== status) return false
    if (!keyword) return true
    return [row.number, row.material_code, row.material_name, row.workshop, row.bom_code]
      .some((value) => text(value).toLowerCase().includes(keyword))
  })
}

export function listWorkOrderCosts(store, query = {}) {
  const db = store.requireDb()
  const period = periodOf(db, query.period)
  const context = contextOf(db, period)
  const allRows = context.workOrders.map((workOrder) => costOf(context, workOrder).row)
  const rows = filterRows(allRows, query)
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const offset = (page - 1) * pageSize
  return {
    period,
    rows: rows.slice(offset, offset + pageSize),
    total: rows.length,
    page,
    pageSize,
    summary: summaryOf(rows),
    pools: poolsOf(context),
  }
}

export function getWorkOrderCost(store, id) {
  const db = store.requireDb()
  const workOrder = get(db, WORK_ORDER_SELECT + ' WHERE w.id = ?', [int(id)])
  if (!workOrder) throw new Error('工单不存在。')
  const period = text(workOrder.period)
  const context = contextOf(db, period)
  const target = context.workOrders.find((item) => Number(item.id) === Number(workOrder.id)) || workOrder
  const { row, material, hours, share } = costOf(context, target)
  return {
    period,
    row: {
      ...row,
      material_category: text(target.material_category),
      bom_code: text(target.bom_code),
      remark: text(target.remark),
      plan_start: text(target.plan_start),
      plan_end: text(target.plan_end),
      actual_start: text(target.actual_start),
      actual_end: text(target.actual_end),
    },
    hours: {
      actual_hours: hours.actual_hours,
      plan_hours: hours.plan_hours,
      hours: hours.hours,
      source: hours.source,
      source_label: HOURS_SOURCE_LABELS[hours.source],
      total_hours: context.totalHours,
      share,
    },
    allocation: {
      total_hours: context.totalHours,
      share,
      labor_pool: context.labor.amount,
      labor_wage: context.labor.wage,
      labor_social: context.labor.social,
      payroll_gross: context.labor.gross,
      overhead_pool: context.overhead.amount,
      overhead_source: context.overhead.source,
      overhead_source_label: OVERHEAD_SOURCE_LABELS[context.overhead.source],
      labor_cost: row.labor_cost,
      overhead_cost: row.overhead_cost,
    },
    material_flow: {
      out_amount: material.out_amount,
      return_amount: material.return_amount,
      source: material.source,
      source_label: MATERIAL_SOURCE_LABELS[material.source],
    },
    materials: material.lines,
    summary: {
      qty: row.qty,
      completed_qty: row.completed_qty,
      progress: row.progress,
      material_cost: row.material_cost,
      labor_cost: row.labor_cost,
      overhead_cost: row.overhead_cost,
      total_cost: row.total_cost,
      completed_cost: row.completed_cost,
      wip_cost: row.wip_cost,
      unit_cost: row.unit_cost,
      standard_material_cost: row.standard_material_cost,
      material_variance: row.material_variance,
      hours: row.hours,
      hours_share: row.hours_share,
    },
  }
}
