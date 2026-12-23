/**
 * 车间执行 MES 服务：看板、工单、报工、排产、质量、计件工资、履约与车间基础资料。
 *
 * MES 不建第二套业务库：工单、工序、用料继续使用 ERP 的 work_orders / work_order_operations /
 * work_order_materials，员工、物料、客户与库存沿用 ERP 主数据。报工在首道工序按 BOM 单耗
 * 同步出库并生成 5001 / 1403 材料凭证，保证库存金额与总账口径一致；已结账期间拒绝写入。
 */
import {
  addDays, all, get, int, nextNumber, nowStamp, num, periodEnd, periodOfDate,
  periodStart, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen, postAutoVoucher, removeAutoVouchers } from './voucher.js'
import {
  closeWorkOrder, completeWorkOrder, normalizeDate, releaseWorkOrder, saveWorkOrder,
} from './production.js'
import { materialRow, stockOut, stockRowOf } from './inventory.js'

const WORK_ORDER_STATUS_LABELS = {
  planned: '已计划',
  released: '已下达',
  in_progress: '生产中',
  paused: '已暂停',
  completed: '已完工',
  closed: '已关闭',
}

const OPERATION_STATUS_LABELS = {
  pending: '待开工',
  doing: '进行中',
  done: '已完成',
}

// 过站结果：合格继续流转，不良记质量事件等待处置
const PASS_RESULT_LABELS = {
  pass: '合格',
  fail: '不良',
}

const DISPOSITION_LABELS = {
  pending: '待处置',
  rework: '返工',
  scrap: '报废',
  concession: '让步接收',
}

const QUALITY_DISPOSITIONS = ['pending', 'rework', 'scrap', 'concession']

const SALES_ORDER_STATUS_LABELS = {
  draft: '草稿',
  confirmed: '已确认',
  closed: '已关闭',
  void: '已作废',
  cancelled: '已作废',
}

const WORK_ORDER_STATUS_ORDER = ['planned', 'released', 'in_progress', 'paused', 'completed', 'closed']

const WORK_ORDER_SELECT = `SELECT w.*, m.code AS material_code, m.name AS material_name,
    m.spec AS material_spec, m.unit AS material_unit, b.code AS bom_code,
    (SELECT COUNT(*) FROM work_order_operations o WHERE o.work_order_id = w.id) AS operation_count,
    (SELECT COUNT(*) FROM work_order_operations o WHERE o.work_order_id = w.id AND o.status = 'done') AS done_operations,
    (SELECT COALESCE(SUM(r.good_qty), 0) FROM mes_reports r WHERE r.operation_id = (
      SELECT o2.id FROM work_order_operations o2 WHERE o2.work_order_id = w.id
        AND EXISTS (SELECT 1 FROM mes_reports r2 WHERE r2.operation_id = o2.id)
      ORDER BY o2.seq DESC, o2.id DESC LIMIT 1)) AS reported_good,
    (SELECT COALESCE(SUM(r.defect_qty), 0) FROM mes_reports r WHERE r.operation_id = (
      SELECT o2.id FROM work_order_operations o2 WHERE o2.work_order_id = w.id
        AND EXISTS (SELECT 1 FROM mes_reports r2 WHERE r2.operation_id = o2.id)
      ORDER BY o2.seq DESC, o2.id DESC LIMIT 1)) AS reported_defect,
    (SELECT COALESCE(SUM(r.piece_wage), 0) FROM mes_reports r WHERE r.work_order_id = w.id) AS reported_wage
  FROM work_orders w
  LEFT JOIN materials m ON m.id = w.material_id
  LEFT JOIN boms b ON b.id = w.bom_id`

const REPORT_SELECT = `SELECT r.*, w.number AS work_order_number, w.period AS work_order_period,
    o.name AS operation_name, o.seq AS operation_seq, e.name AS operator_name, e.code AS operator_code,
    m.code AS material_code, m.name AS material_name, wc.name AS work_center
  FROM mes_reports r
  LEFT JOIN work_orders w ON w.id = r.work_order_id
  LEFT JOIN work_order_operations o ON o.id = r.operation_id
  LEFT JOIN employees e ON e.id = r.operator_id
  LEFT JOIN materials m ON m.id = w.material_id
  LEFT JOIN mes_work_centers wc ON wc.id = r.work_center_id`

const REPORT_FROM = ` FROM mes_reports r
  LEFT JOIN work_orders w ON w.id = r.work_order_id
  LEFT JOIN work_order_operations o ON o.id = r.operation_id
  LEFT JOIN employees e ON e.id = r.operator_id
  LEFT JOIN materials m ON m.id = w.material_id
  LEFT JOIN mes_work_centers wc ON wc.id = r.work_center_id`

// 过站记录：列表、详情与工单工序聚合共用同一套关联，字段口径保持一致
const PASS_SELECT = `SELECT p.*, w.number AS work_order_number, o.name AS operation_name,
    o.seq AS operation_seq, e.name AS operator_name, e.code AS operator_code,
    wc.name AS work_center_name, m.code AS material_code, m.name AS material_name
  FROM mes_operation_passes p
  LEFT JOIN work_orders w ON w.id = p.work_order_id
  LEFT JOIN work_order_operations o ON o.id = p.operation_id
  LEFT JOIN employees e ON e.id = p.operator_id
  LEFT JOIN mes_work_centers wc ON wc.id = p.work_center_id
  LEFT JOIN materials m ON m.id = w.material_id`

const PASS_FROM = ` FROM mes_operation_passes p
  LEFT JOIN work_orders w ON w.id = p.work_order_id
  LEFT JOIN work_order_operations o ON o.id = p.operation_id
  LEFT JOIN employees e ON e.id = p.operator_id
  LEFT JOIN mes_work_centers wc ON wc.id = p.work_center_id
  LEFT JOIN materials m ON m.id = w.material_id`

const QUALITY_FROM = ` FROM mes_quality_events q
  LEFT JOIN work_orders w ON w.id = q.work_order_id
  LEFT JOIN work_order_operations o ON o.id = q.operation_id
  LEFT JOIN materials m ON m.id = q.material_id
  LEFT JOIN mes_reports r ON r.id = q.report_id`

const SHIPMENT_SELECT = `SELECT s.*, o.number AS sales_order_number, c.name AS customer_name,
    c.short_name AS customer_short_name
  FROM mes_shipments s
  LEFT JOIN sales_orders o ON o.id = s.sales_order_id
  LEFT JOIN customers c ON c.id = s.customer_id`

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function countOf(db, sql, params = []) {
  const row = get(db, sql, params)
  return row ? int(Object.values(row)[0]) : 0
}

function sumOf(db, sql, params = []) {
  const row = get(db, sql, params)
  return row ? round2(row.n) : 0
}

function like(value) {
  return '%' + text(value) + '%'
}

function pager(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

/** 期间默认取账套当前期间，显式传入 YYYY-MM 时以传入为准。 */
function periodOf(db, requested) {
  const explicit = text(requested)
  if (/^\d{4}-\d{2}$/.test(explicit)) return explicit
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  const current = text(company && company.current_period)
  if (/^\d{4}-\d{2}$/.test(current)) return current
  return periodOfDate(today())
}

function workOrderStatusLabel(status) {
  return WORK_ORDER_STATUS_LABELS[text(status)] || text(status) || '—'
}

function operationStatusLabel(status) {
  return OPERATION_STATUS_LABELS[text(status)] || text(status) || '—'
}

function dispositionLabel(disposition) {
  return DISPOSITION_LABELS[text(disposition)] || text(disposition) || '—'
}

function workOrderRowOf(db, id) {
  return get(db, 'SELECT * FROM work_orders WHERE id = ?', [int(id)])
}

function workCenterRowOfName(db, name) {
  return get(db, 'SELECT * FROM mes_work_centers WHERE name = ? ORDER BY id LIMIT 1', [text(name)])
}

function defaultWarehouseIdOf(db) {
  const row = get(db, 'SELECT id FROM warehouses ORDER BY id LIMIT 1')
  if (!row) throw new Error('尚未维护仓库，无法办理报工领料。')
  return Number(row.id)
}

/** 工艺路线工序：优先按产出物料与工序序号匹配，序号变动时回退到工作中心名称。 */
function routeOperationOf(db, materialId, seq, workCenterName) {
  const route = get(db, "SELECT * FROM mes_process_routes WHERE material_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1", [int(materialId)])
  if (!route) return null
  let operation = get(db, 'SELECT * FROM mes_process_operations WHERE route_id = ? AND seq = ? ORDER BY id LIMIT 1', [
    Number(route.id), int(seq),
  ])
  if (!operation && text(workCenterName)) {
    operation = get(db, `SELECT o.* FROM mes_process_operations o
      JOIN mes_work_centers w ON w.id = o.work_center_id
      WHERE o.route_id = ? AND w.name = ? ORDER BY o.seq LIMIT 1`, [Number(route.id), text(workCenterName)])
  }
  return operation || null
}

function decorateWorkOrder(row) {
  if (!row) return row
  row.qty = round2(row.qty)
  row.completed_qty = round2(row.completed_qty)
  row.reported_good = round2(row.reported_good)
  row.reported_defect = round2(row.reported_defect)
  row.reported_wage = round2(row.reported_wage)
  row.operation_count = int(row.operation_count)
  row.done_operations = int(row.done_operations)
  row.progress = row.operation_count > 0
    ? round2(row.done_operations / row.operation_count * 100)
    : (Number(row.qty) > 0 ? round2(Number(row.completed_qty) / Number(row.qty) * 100) : 0)
  row.status_label = workOrderStatusLabel(row.status)
  row.material_code = text(row.material_code)
  row.material_name = text(row.material_name)
  return row
}

function decorateReport(row) {
  if (!row) return row
  row.good_qty = round2(row.good_qty)
  row.defect_qty = round2(row.defect_qty)
  row.hours = round2(row.hours)
  row.piece_rate = round2(row.piece_rate)
  row.piece_wage = round2(row.piece_wage)
  row.material_cost = round2(row.material_cost)
  row.operator_name = text(row.operator_name)
  row.operation_name = text(row.operation_name)
  row.work_order_number = text(row.work_order_number)
  return row
}

function passResultLabel(result) {
  return PASS_RESULT_LABELS[text(result)] || text(result) || '—'
}

function decoratePass(row) {
  if (!row) return row
  row.qty = round2(row.qty)
  row.result = text(row.result, 'pass')
  row.result_label = passResultLabel(row.result)
  row.station = text(row.station) || text(row.work_center_name)
  row.defect_type = text(row.defect_type)
  row.defect_reason = text(row.defect_reason)
  row.operation_name = text(row.operation_name)
  row.operator_name = text(row.operator_name)
  row.work_order_number = text(row.work_order_number)
  row.material_code = text(row.material_code)
  row.material_name = text(row.material_name)
  return row
}

function decorateShipment(row) {
  if (!row) return row
  row.qty = round2(row.qty)
  row.amount = round2(row.amount)
  row.customer_name = text(row.customer_name) || text(row.customer_short_name)
  row.tracking_no = text(row.tracking_no)
  row.carrier = text(row.carrier)
  return row
}

function weekdaysBetween(from, to) {
  const start = new Date(text(from) + 'T00:00:00')
  const end = new Date(text(to) + 'T00:00:00')
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 1
  let days = 0
  const cursor = new Date(start.getTime())
  for (let guard = 0; guard < 400 && cursor <= end; guard += 1) {
    const weekday = cursor.getDay()
    if (weekday !== 0 && weekday !== 6) days += 1
    cursor.setDate(cursor.getDate() + 1)
  }
  return Math.max(1, days)
}

// 车间看板：今日产出、一次良品率、工作中心负荷与异常提醒
export function mesDashboard(store, query = {}) {
  const db = store.requireDb()
  const period = periodOf(db, query.period)
  const start = periodStart(period)
  const end = periodEnd(period)
  const todayText = today()
  const periodGood = sumOf(db, 'SELECT COALESCE(SUM(good_qty), 0) AS n FROM mes_reports WHERE period = ?', [period])
  const periodDefect = sumOf(db, 'SELECT COALESCE(SUM(defect_qty), 0) AS n FROM mes_reports WHERE period = ?', [period])
  const totalOutput = round2(periodGood + periodDefect)
  const statusRows = all(db, 'SELECT status, COUNT(*) AS count FROM work_orders WHERE period = ? GROUP BY status', [period])
  const statusMap = new Map(statusRows.map((row) => [text(row.status), Number(row.count) || 0]))
  const kpi = {
    todayGood: sumOf(db, 'SELECT COALESCE(SUM(good_qty), 0) AS n FROM mes_reports WHERE period = ? AND date = ?', [period, todayText]),
    todayDefect: sumOf(db, 'SELECT COALESCE(SUM(defect_qty), 0) AS n FROM mes_reports WHERE period = ? AND date = ?', [period, todayText]),
    wipOrders: countOf(db, "SELECT COUNT(*) AS n FROM work_orders WHERE status IN ('released', 'in_progress', 'paused')"),
    firstPassYield: totalOutput > 0 ? round2(periodGood / totalOutput * 100) : 0,
    pendingQuality: countOf(db, "SELECT COUNT(*) AS n FROM mes_quality_events WHERE status = 'open'"),
    pieceWages: sumOf(db, 'SELECT COALESCE(SUM(piece_wage), 0) AS n FROM mes_reports WHERE period = ?', [period]),
    reportCount: countOf(db, 'SELECT COUNT(*) AS n FROM mes_reports WHERE period = ?', [period]),
  }

  // 趋势取最近 7 天：当前期间以今天收口，历史期间取期间末。
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  const bookPeriod = text(company && company.current_period, period)
  let trendEnd = end
  if (period === bookPeriod && todayText >= start && todayText <= end) trendEnd = todayText
  const trend = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = addDays(trendEnd, -offset)
    if (day < start || day > end) continue
    const row = get(db, 'SELECT COALESCE(SUM(good_qty), 0) AS good, COALESCE(SUM(defect_qty), 0) AS defect FROM mes_reports WHERE date = ?', [day])
    trend.push({ date: day, good: round2(row ? row.good : 0), defect: round2(row ? row.defect : 0) })
  }

  const statusCounts = WORK_ORDER_STATUS_ORDER.map((status) => ({
    status,
    label: workOrderStatusLabel(status),
    count: statusMap.get(status) || 0,
  }))

  const workCenters = all(db, 'SELECT * FROM mes_work_centers WHERE status = ? ORDER BY code, id', ['active'])
  const openOperations = all(db, `SELECT o.work_center, o.plan_hours, o.status
    FROM work_order_operations o JOIN work_orders w ON w.id = o.work_order_id
    WHERE w.status != 'closed'`)
  const centers = workCenters.map((center) => {
    const own = openOperations.filter((item) => text(item.work_center) === text(center.name))
    const pending = own.filter((item) => item.status !== 'done')
    return {
      id: Number(center.id),
      code: center.code,
      name: center.name,
      taskCount: own.length,
      pendingTasks: pending.length,
      loadHours: round2(pending.reduce((sum, item) => sum + Number(item.plan_hours), 0)),
      capacity: round2(Number(center.capacity_per_day) * 5),
    }
  })

  const alerts = []
  if (kpi.pendingQuality > 0) {
    alerts.push({ label: '待处置质量事件', count: kpi.pendingQuality, route: 'mes-quality', tone: 'amber' })
  }
  const plannedCount = statusMap.get('planned') || 0
  if (plannedCount > 0) alerts.push({ label: '待下达生产工单', count: plannedCount, route: 'mes-orders' })
  const pendingOperations = countOf(db, `SELECT COUNT(*) AS n FROM work_order_operations o
    JOIN work_orders w ON w.id = o.work_order_id
    WHERE w.status IN ('released', 'in_progress') AND o.status IN ('pending', 'doing')`)
  if (pendingOperations > 0) alerts.push({ label: '在制工序待报工', count: pendingOperations, route: 'mes-report' })

  const recentReports = all(db, REPORT_SELECT + ' WHERE r.period = ? ORDER BY r.date DESC, r.id DESC LIMIT 8', [period])
    .map(decorateReport)
  return { period, kpi, trend, statusCounts, centers, alerts, recentReports }
}

// 工单中心：工单列表带报工与工序进度
export function mesWorkOrders(store, query = {}) {
  const db = store.requireDb()
  const baseClauses = []
  const baseParams = []
  if (text(query.from)) { baseClauses.push('w.date >= ?'); baseParams.push(text(query.from)) }
  if (text(query.to)) { baseClauses.push('w.date <= ?'); baseParams.push(text(query.to)) }
  if (text(query.workshop)) { baseClauses.push('w.workshop = ?'); baseParams.push(text(query.workshop)) }
  const keyword = text(query.q)
  if (keyword) {
    baseClauses.push('(w.number LIKE ? OR m.code LIKE ? OR m.name LIKE ? OR w.workshop LIKE ?)')
    baseParams.push(like(keyword), like(keyword), like(keyword), like(keyword))
  }
  const status = text(query.status)
  const clauses = [...baseClauses]
  const params = [...baseParams]
  if (status) { clauses.push('w.status = ?'); params.push(status) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const baseWhere = baseClauses.length ? ' WHERE ' + baseClauses.join(' AND ') : ''
  const { page, pageSize, offset } = pager(query)
  const total = countOf(db, 'SELECT COUNT(*) AS n FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id' + where, params)
  const rows = all(db, WORK_ORDER_SELECT + where + ' ORDER BY w.date DESC, w.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
    .map(decorateWorkOrder)
  const statusRows = all(db, 'SELECT w.status AS status, COUNT(*) AS count FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id' + baseWhere + ' GROUP BY w.status', baseParams)
  const statusMap = new Map(statusRows.map((row) => [text(row.status), Number(row.count) || 0]))
  const statusCounts = WORK_ORDER_STATUS_ORDER.map((key) => ({ status: key, label: workOrderStatusLabel(key), count: statusMap.get(key) || 0 }))
  return { rows, total, page, pageSize, statusCounts }
}

export function mesWorkOrderDetail(store, id) {
  const db = store.requireDb()
  const row = get(db, WORK_ORDER_SELECT + ' WHERE w.id = ?', [int(id)])
  if (!row) throw new Error('工单不存在。')
  decorateWorkOrder(row)
  const operations = all(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? ORDER BY seq, id', [int(id)])
  for (const operation of operations) {
    const routeOperation = routeOperationOf(db, row.material_id, operation.seq, operation.work_center)
    // 排工写入的工作中心快照优先，历史工单没有快照时沿用原口径：按名称或工艺路线工序回填
    const center = workCenterRowOfName(db, operation.work_center)
      || (int(operation.work_center_id) ? get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [int(operation.work_center_id)]) : null)
    const aggregate = get(db, `SELECT COALESCE(SUM(good_qty), 0) AS good_qty, COALESCE(SUM(defect_qty), 0) AS defect_qty,
      COALESCE(SUM(hours), 0) AS hours, COUNT(*) AS report_count FROM mes_reports WHERE operation_id = ?`, [Number(operation.id)])
    const passAggregate = get(db, `SELECT COALESCE(SUM(qty), 0) AS qty, COUNT(*) AS pass_count
      FROM mes_operation_passes WHERE operation_id = ?`, [Number(operation.id)])
    const lastPass = get(db, `SELECT date, station FROM mes_operation_passes WHERE operation_id = ?
      ORDER BY date DESC, id DESC LIMIT 1`, [Number(operation.id)])
    operation.work_center = text(operation.work_center)
    operation.work_center_id = center ? Number(center.id) : (routeOperation ? Number(routeOperation.work_center_id) : null)
    operation.plan_hours = round2(operation.plan_hours)
    operation.actual_hours = round2(operation.actual_hours)
    operation.good_qty = aggregate ? round2(aggregate.good_qty) : 0
    operation.defect_qty = aggregate ? round2(aggregate.defect_qty) : 0
    operation.report_count = aggregate ? int(aggregate.report_count) : 0
    // 工价取排工快照；历史工单没有快照时按工艺路线工序回填
    operation.piece_rate = round2(operation.piece_rate) > 0
      ? round2(operation.piece_rate)
      : (routeOperation ? round2(routeOperation.piece_rate) : 0)
    operation.standard_hours = routeOperation ? round2(routeOperation.standard_hours) : round2(operation.plan_hours)
    operation.pass_qty = passAggregate ? round2(passAggregate.qty) : 0
    operation.pass_count = passAggregate ? int(passAggregate.pass_count) : 0
    operation.last_pass_at = lastPass ? text(lastPass.date) : ''
    operation.last_pass_station = lastPass ? text(lastPass.station) : ''
    operation.status_label = operationStatusLabel(operation.status)
  }
  const reports = all(db, REPORT_SELECT + ' WHERE r.work_order_id = ? ORDER BY r.date DESC, r.id DESC LIMIT 100', [int(id)])
    .map(decorateReport)
  const materials = all(db, `SELECT wm.*, m.code, m.name AS material_name, m.spec, m.unit,
      ROUND(wm.required_qty - wm.issued_qty, 2) AS remaining_qty
    FROM work_order_materials wm JOIN materials m ON m.id = wm.material_id
    WHERE wm.work_order_id = ? ORDER BY wm.id`, [int(id)])
  // 最近过站记录：工序、工位、操作工与结果直接由过站记录带出，供详情抽屉追溯
  const passes = all(db, PASS_SELECT + ' WHERE p.work_order_id = ? ORDER BY p.date DESC, p.id DESC LIMIT 50', [int(id)])
    .map(decoratePass)
  return { row, operations, reports, materials, passes }
}

export function mesSaveWorkOrder(store, body = {}) {
  return saveWorkOrder(store, body)
}

export function mesReleaseWorkOrder(store, id, body = {}) {
  return releaseWorkOrder(store, id, body)
}

export function mesStartWorkOrder(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const workOrder = workOrderRowOf(db, id)
    if (!workOrder) throw new Error('工单不存在。')
    if (workOrder.status === 'paused') throw new Error('工单已暂停，请先恢复生产。')
    if (workOrder.status === 'in_progress') return mesWorkOrderDetail(store, id)
    if (workOrder.status !== 'released') {
      throw new Error('只有已下达的工单可以开工，当前状态：' + workOrderStatusLabel(workOrder.status) + '。')
    }
    run(db, "UPDATE work_orders SET status = 'in_progress', actual_start = ? WHERE id = ?", [
      text(workOrder.actual_start) || today(), Number(workOrder.id),
    ])
    return mesWorkOrderDetail(store, id)
  })
}

export function mesPauseWorkOrder(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const workOrder = workOrderRowOf(db, id)
    if (!workOrder) throw new Error('工单不存在。')
    if (workOrder.status !== 'in_progress') {
      throw new Error('只有生产中的工单可以暂停，当前状态：' + workOrderStatusLabel(workOrder.status) + '。')
    }
    run(db, "UPDATE work_orders SET status = 'paused' WHERE id = ?", [Number(workOrder.id)])
    return mesWorkOrderDetail(store, id)
  })
}

export function mesResumeWorkOrder(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const workOrder = workOrderRowOf(db, id)
    if (!workOrder) throw new Error('工单不存在。')
    if (workOrder.status !== 'paused') {
      throw new Error('只有已暂停的工单可以恢复生产，当前状态：' + workOrderStatusLabel(workOrder.status) + '。')
    }
    run(db, "UPDATE work_orders SET status = 'in_progress' WHERE id = ?", [Number(workOrder.id)])
    return mesWorkOrderDetail(store, id)
  })
}

export function mesCloseWorkOrder(store, id) {
  return closeWorkOrder(store, id)
}

export function mesCompleteWorkOrder(store, id, body = {}) {
  return completeWorkOrder(store, id, body)
}

// 报工记录
export function mesReports(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.period)) { clauses.push('r.period = ?'); params.push(text(query.period)) }
  if (int(query.workOrderId)) { clauses.push('r.work_order_id = ?'); params.push(int(query.workOrderId)) }
  if (int(query.operatorId)) { clauses.push('r.operator_id = ?'); params.push(int(query.operatorId)) }
  if (text(query.from)) { clauses.push('r.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('r.date <= ?'); params.push(text(query.to)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(r.number LIKE ? OR w.number LIKE ? OR e.name LIKE ? OR o.name LIKE ?)')
    params.push(like(keyword), like(keyword), like(keyword), like(keyword))
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const { page, pageSize, offset } = pager(query)
  const total = countOf(db, 'SELECT COUNT(*) AS n' + REPORT_FROM + where, params)
  const rows = all(db, REPORT_SELECT + where + ' ORDER BY r.date DESC, r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
    .map(decorateReport)
  const summaryRow = get(db, `SELECT COUNT(*) AS report_count, COALESCE(SUM(r.good_qty), 0) AS good_qty,
    COALESCE(SUM(r.defect_qty), 0) AS defect_qty, COALESCE(SUM(r.piece_wage), 0) AS piece_wage,
    COALESCE(SUM(r.hours), 0) AS hours` + REPORT_FROM + where, params)
  return {
    rows,
    total,
    page,
    pageSize,
    summary: {
      reportCount: summaryRow ? int(summaryRow.report_count) : 0,
      goodQty: summaryRow ? round2(summaryRow.good_qty) : 0,
      defectQty: summaryRow ? round2(summaryRow.defect_qty) : 0,
      pieceWage: summaryRow ? round2(summaryRow.piece_wage) : 0,
      hours: summaryRow ? round2(summaryRow.hours) : 0,
    },
  }
}

/**
 * 扫码报工：只允许当前第一个未完工工序；首道工序首次报工按 BOM 单耗领料并生成材料凭证。
 * 领料凭证先于报工事务写入（自动凭证自带事务，不能嵌套），报工事务失败时回滚删除凭证。
 */
export function mesSaveReport(store, body = {}) {
  const db = store.requireDb()
  const workOrderId = int(body.work_order_id)
  if (!workOrderId) throw new Error('请选择报工工单。')
  const workOrder = get(db, 'SELECT * FROM work_orders WHERE id = ?', [workOrderId])
  if (!workOrder) throw new Error('工单不存在。')
  if (!['released', 'in_progress'].includes(workOrder.status)) {
    throw new Error('只有已下达或生产中的工单可以报工，当前状态：' + workOrderStatusLabel(workOrder.status) + '。')
  }
  const operations = all(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? ORDER BY seq, id', [workOrderId])
  if (!operations.length) throw new Error('工单没有工序，无法报工。')
  const operationId = int(body.operation_id)
  const operation = operations.find((item) => Number(item.id) === operationId)
  if (!operation) throw new Error('所选工序不属于该工单。')
  const current = operations.find((item) => item.status !== 'done')
  if (!current) throw new Error('该工单工序已全部完成，不能继续报工。')
  if (Number(current.id) !== operationId) {
    throw new Error('请先完成第 ' + current.seq + ' 道工序「' + current.name + '」后再报工。')
  }
  const goodQty = round2(body.good_qty)
  const defectQty = round2(body.defect_qty)
  if (goodQty < 0 || defectQty < 0) throw new Error('良品与不良数量不能为负数。')
  if (round2(goodQty + defectQty) <= 0) throw new Error('请填写良品或不良数量。')
  const reportedBefore = sumOf(db, 'SELECT COALESCE(SUM(good_qty + defect_qty), 0) AS n FROM mes_reports WHERE operation_id = ?', [operationId])
  const remaining = round2(Number(workOrder.qty) - reportedBefore)
  if (round2(goodQty + defectQty) - remaining > 0.004) {
    throw new Error('报工数量超过本工序剩余数量：剩余 ' + remaining + '，本次 ' + round2(goodQty + defectQty) + '。')
  }
  const date = text(body.date, today())
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const hours = round2(body.hours)
  if (hours < 0) throw new Error('操作工时不能为负数。')
  const operatorId = int(body.operator_id)
  const operator = operatorId ? get(db, 'SELECT * FROM employees WHERE id = ?', [operatorId]) : null
  if (operatorId && !operator) throw new Error('操作工不存在。')
  const routeOperation = routeOperationOf(db, workOrder.material_id, operation.seq, operation.work_center)
  const pieceRate = num(body.piece_rate) > 0 ? round2(body.piece_rate) : (routeOperation ? round2(routeOperation.piece_rate) : 0)
  const pieceWage = round2(goodQty * pieceRate)
  const workCenter = workCenterRowOfName(db, operation.work_center)

  const previousReports = countOf(db, 'SELECT COUNT(*) AS n FROM mes_reports WHERE work_order_id = ?', [workOrderId])
  const firstOperation = operations.reduce((min, item) => (Number(item.seq) < Number(min.seq) ? item : min), operations[0])
  const shouldIssue = previousReports === 0 && Number(operation.id) === Number(firstOperation.id)
  const preparedIssue = []
  let materialCost = 0
  if (shouldIssue) {
    const lines = all(db, `SELECT wm.*, m.default_warehouse_id FROM work_order_materials wm
      JOIN materials m ON m.id = wm.material_id WHERE wm.work_order_id = ? ORDER BY wm.id`, [workOrderId])
    const batchQty = round2(goodQty + defectQty)
    const orderQty = Number(workOrder.qty)
    for (const line of lines) {
      const qty = orderQty > 0 ? round2(Number(line.required_qty) * batchQty / orderQty) : 0
      if (qty <= 0) continue
      const material = materialRow(db, line.material_id)
      const warehouseId = int(line.default_warehouse_id) || defaultWarehouseIdOf(db)
      const stock = stockRowOf(db, material.id, warehouseId)
      // 按现有加权平均成本出库；没有库存记录时退回 BOM 标准单价，与 ERP 生产领料口径一致。
      const unitCost = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(line.unit_cost)
      const amount = round2(qty * unitCost)
      preparedIssue.push({
        rowId: Number(line.id), materialId: Number(material.id), code: material.code, name: material.name,
        unit: material.unit, warehouseId, qty, unitCost, amount, issuedQty: Number(line.issued_qty),
      })
      materialCost = round2(materialCost + amount)
    }
  }

  const reportNumber = nextNumber(db, 'BG', period)
  let voucher = null
  if (materialCost > 0) {
    try {
      voucher = postAutoVoucher(db, {
        date,
        period,
        type_code: '转',
        summary: 'MES 报工领料 ' + workOrder.number + ' ' + reportNumber,
        source: 'mes_report',
        source_id: reportNumber,
        entries: [
          { account_code: '5001', debit: materialCost, summary: '直接材料' },
          { account_code: '1403', credit: materialCost, summary: '原材料领用' },
        ],
      })
    } catch (error) {
      throw new Error('报工领料凭证生成失败：' + (error && error.message ? error.message : error))
    }
  }

  let outcome = null
  try {
    outcome = transaction(db, () => {
      const reportId = insert(db, 'mes_reports', {
        number: reportNumber,
        date,
        period,
        work_order_id: workOrderId,
        operation_id: operationId,
        operator_id: operator ? Number(operator.id) : null,
        work_center_id: workCenter ? Number(workCenter.id) : null,
        good_qty: goodQty,
        defect_qty: defectQty,
        defect_type: text(body.defect_type),
        defect_reason: text(body.defect_reason),
        hours,
        piece_rate: pieceRate,
        piece_wage: pieceWage,
        material_cost: materialCost,
        status: 'posted',
        remark: text(body.remark),
        created_at: nowStamp(),
      })
      for (const item of preparedIssue) {
        stockOut(db, {
          material_id: item.materialId,
          warehouse_id: item.warehouseId,
          qty: item.qty,
          unit_cost: item.unitCost,
          amount: item.amount,
          allow_negative: true,
          date,
          period,
          type: 'production_out',
          source_type: 'mes_report',
          source_id: reportId,
          number: reportNumber,
          remark: 'MES 报工领料 ' + workOrder.number,
        })
        run(db, 'UPDATE work_order_materials SET issued_qty = ? WHERE id = ?', [
          round2(item.issuedQty + item.qty), item.rowId,
        ])
      }
      const aggregate = get(db, `SELECT COALESCE(SUM(good_qty), 0) AS good_qty, COALESCE(SUM(hours), 0) AS hours
        FROM mes_reports WHERE operation_id = ?`, [operationId])
      const operationGood = round2(aggregate.good_qty)
      const operationHours = round2(aggregate.hours)
      const operationFinished = operationGood >= Number(workOrder.qty) - 0.004
      run(db, 'UPDATE work_order_operations SET actual_hours = ?, operator = ?, status = ? WHERE id = ?', [
        operationHours,
        operator ? operator.name : text(operation.operator),
        operationFinished ? 'done' : 'doing',
        operationId,
      ])
      const lastOperation = operations.reduce((max, item) => (Number(item.seq) > Number(max.seq) ? item : max), operations[0])
      // 扫码报工与报工过站共用当前工序口径：取第一道未完工工序及其工作中心，
      // 全部完工时保留末道工位，避免两个入口写出的工单当前工序状态不一致。
      const updatedOperations = operations.map((item) => (Number(item.id) === Number(operationId)
        ? Object.assign({}, item, { status: operationFinished ? 'done' : 'doing' })
        : item))
      const nextOperation = updatedOperations.find((item) => item.status !== 'done') || null
      const currentOperationId = nextOperation ? Number(nextOperation.id) : null
      const currentStation = nextOperation ? text(nextOperation.work_center) : text(lastOperation.work_center)
      if (Number(operation.id) === Number(lastOperation.id)) {
        const finished = operationGood >= Number(workOrder.qty) - 0.004
        // 最后一道工序的良品累计即完工数量；达量自动完工，但不做完工入库（入库仍走 ERP 完工操作）。
        run(db, `UPDATE work_orders SET completed_qty = ?, status = ?, actual_end = ?,
            current_operation_id = ?, current_station = ? WHERE id = ?`, [
          round2(Math.min(Number(workOrder.qty), operationGood)),
          finished ? 'completed' : workOrder.status,
          finished ? date : workOrder.actual_end,
          currentOperationId,
          currentStation,
          workOrderId,
        ])
      } else {
        run(db, 'UPDATE work_orders SET current_operation_id = ?, current_station = ? WHERE id = ?', [
          currentOperationId, currentStation, workOrderId,
        ])
      }
      const qualityEvents = []
      if (defectQty > 0) {
        const qualityId = insert(db, 'mes_quality_events', {
          report_id: reportId,
          work_order_id: workOrderId,
          operation_id: operationId,
          material_id: Number(workOrder.material_id),
          qty: defectQty,
          defect_type: text(body.defect_type),
          reason: text(body.defect_reason),
          disposition: 'pending',
          status: 'open',
          handler: '',
          handled_at: null,
          remark: text(body.remark),
          created_at: nowStamp(),
        })
        qualityEvents.push(get(db, 'SELECT * FROM mes_quality_events WHERE id = ?', [qualityId]))
      }
      return { reportId, qualityEvents }
    })
  } catch (error) {
    if (voucher) {
      try {
        removeAutoVouchers(db, 'mes_report', reportNumber)
      } catch (rollbackError) {
        // 凭证回滚失败时保留原始报工错误，由日志/审计暴露
      }
    }
    throw new Error('报工失败：' + (error && error.message ? error.message : error))
  }

  const report = decorateReport(get(db, REPORT_SELECT + ' WHERE r.id = ?', [outcome.reportId]))
  return {
    report,
    qualityEvents: outcome.qualityEvents,
    materialCost,
    issuedMaterials: preparedIssue.map((item) => ({
      material_id: item.materialId, code: item.code, name: item.name, unit: item.unit,
      qty: item.qty, unit_cost: item.unitCost, amount: item.amount, warehouse_id: item.warehouseId,
    })),
    voucher_id: voucher ? Number(voucher.id) : null,
  }
}

/**
 * 报工过站：只有当前第一个未完工工序可以过站，数量按工单数量封口。
 *
 * 过站推进工序状态与工单当前工序/工位；不良结果额外生成待处置质量事件。
 * 最后一道工序累计过站达到工单数量时工单置为已完工，但不动完工入库，
 * 库存与成本仍由 ERP 完工操作写入，避免绕过生产领料与成本口径。
 */
export function mesSaveOperationPass(store, body = {}) {
  const db = store.requireDb()
  const workOrderId = int(body.work_order_id)
  if (!workOrderId) throw new Error('请选择报工过站的工单。')
  const workOrder = workOrderRowOf(db, workOrderId)
  if (!workOrder) throw new Error('工单不存在。')
  if (!['released', 'in_progress'].includes(workOrder.status)) {
    throw new Error('只有已下达或生产中的工单可以报工过站，当前状态：' + workOrderStatusLabel(workOrder.status) + '。')
  }
  const date = normalizeDate(body.date, '过站日期') || today()
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const operations = all(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? ORDER BY seq, id', [workOrderId])
  if (!operations.length) throw new Error('工单没有工序，无法报工过站。')
  const operationId = int(body.operation_id)
  const operation = operations.find((item) => Number(item.id) === operationId)
  if (!operation) throw new Error('所选工序不属于该工单，不能报工过站。')
  // 只有最小序号且未完成的工序可以过站，防止跳序录入把后道工序提前完工
  const current = operations.find((item) => item.status !== 'done')
  if (!current) throw new Error('该工单工序已全部完成，不能继续报工过站。')
  if (Number(current.id) !== operationId) {
    throw new Error('请先完成第 ' + current.seq + ' 道工序「' + current.name + '」后再报工过站。')
  }
  const qty = round2(body.qty)
  if (!(qty > 0)) throw new Error('过站数量必须大于零。')
  const passedQty = sumOf(db, 'SELECT COALESCE(SUM(qty), 0) AS n FROM mes_operation_passes WHERE operation_id = ?', [operationId])
  const remaining = round2(Number(workOrder.qty) - passedQty)
  if (qty - remaining > 0.004) {
    throw new Error('过站数量超过本工序剩余数量：剩余 ' + remaining + '，本次 ' + qty + '。')
  }
  const result = text(body.result, 'pass')
  if (!PASS_RESULT_LABELS[result]) throw new Error('过站结果只能是 pass（合格）或 fail（不良）：' + result)
  const operatorId = int(body.operator_id)
  const operator = operatorId ? get(db, 'SELECT * FROM employees WHERE id = ?', [operatorId]) : null
  if (operatorId && !operator) throw new Error('操作工不存在：' + text(body.operator_id))
  const workCenterId = int(body.work_center_id)
  let center = null
  if (workCenterId) {
    center = get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [workCenterId])
    if (!center) throw new Error('工作中心不存在：' + text(body.work_center_id))
  }
  // 指定工作中心时以中心名称作为工位；未指定时优先用传入工位文本，
  // 工位文本能对上工作中心名称则回填工作中心 id，否则退回工序自带的工作中心文本。
  const station = center ? text(center.name) : (text(body.station) || text(operation.work_center))
  if (!center && station) center = workCenterRowOfName(db, station)

  const outcome = transaction(db, () => {
    const passId = insert(db, 'mes_operation_passes', {
      date,
      period,
      work_order_id: workOrderId,
      operation_id: operationId,
      work_center_id: center ? Number(center.id) : null,
      station,
      operator_id: operator ? Number(operator.id) : null,
      qty,
      result,
      // 不良才保留缺陷类型与原因；合格过站不写不良信息，避免列表误读
      defect_type: result === 'fail' ? text(body.defect_type) : '',
      defect_reason: result === 'fail' ? (text(body.defect_reason) || text(body.reason)) : '',
      remark: text(body.remark),
      created_at: nowStamp(),
    })
    const aggregate = get(db, 'SELECT COALESCE(SUM(qty), 0) AS qty FROM mes_operation_passes WHERE operation_id = ?', [operationId])
    const operationQty = aggregate ? round2(aggregate.qty) : 0
    const operationDone = operationQty >= Number(workOrder.qty) - 0.004
    run(db, `UPDATE work_order_operations SET status = ?,
        started_at = CASE WHEN started_at = '' THEN ? ELSE started_at END,
        finished_at = CASE WHEN ? = 1 THEN ? ELSE finished_at END
      WHERE id = ?`, [operationDone ? 'done' : 'doing', date, operationDone ? 1 : 0, date, operationId])
    const updatedOperations = all(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? ORDER BY seq, id', [workOrderId])
    const nextOperation = updatedOperations.find((item) => item.status !== 'done') || null
    const allDone = updatedOperations.length > 0 && !nextOperation
    const status = allDone ? 'completed' : (workOrder.status === 'released' ? 'in_progress' : workOrder.status)
    // 当前工位随当前工序推进；全部完成后保留最后一道工序的工位，便于追溯完工位置
    run(db, `UPDATE work_orders SET status = ?, current_operation_id = ?, current_station = ?, actual_end = ?
      WHERE id = ?`, [
      status,
      nextOperation ? Number(nextOperation.id) : null,
      nextOperation ? text(nextOperation.work_center) : station,
      allDone ? date : workOrder.actual_end,
      workOrderId,
    ])
    const qualityEvents = []
    if (result === 'fail') {
      const qualityId = insert(db, 'mes_quality_events', {
        report_id: null,
        work_order_id: workOrderId,
        operation_id: operationId,
        material_id: Number(workOrder.material_id),
        qty,
        defect_type: text(body.defect_type),
        reason: text(body.defect_reason) || text(body.reason),
        disposition: 'pending',
        status: 'open',
        handler: '',
        handled_at: null,
        remark: text(body.remark),
        created_at: nowStamp(),
      })
      qualityEvents.push(get(db, 'SELECT * FROM mes_quality_events WHERE id = ?', [qualityId]))
    }
    return { passId, qualityEvents }
  })

  return {
    pass: decoratePass(get(db, PASS_SELECT + ' WHERE p.id = ?', [outcome.passId])),
    row: mesWorkOrderDetail(store, workOrderId),
    qualityEvents: outcome.qualityEvents,
  }
}

/**
 * 过站记录列表：按期间、工单、工序、结果与关键字分页，汇总过站数量与记录数。
 * 关联工单、成品物料、工序、员工与工作中心，界面无需再逐行补名称。
 */
export function mesOperationPasses(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.period)) { clauses.push('p.period = ?'); params.push(text(query.period)) }
  if (text(query.from)) { clauses.push('p.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('p.date <= ?'); params.push(text(query.to)) }
  if (int(query.workOrderId)) { clauses.push('p.work_order_id = ?'); params.push(int(query.workOrderId)) }
  if (int(query.operationId)) { clauses.push('p.operation_id = ?'); params.push(int(query.operationId)) }
  const result = text(query.result)
  if (result) {
    if (!PASS_RESULT_LABELS[result]) throw new Error('过站结果筛选只能是 pass（合格）或 fail（不良）：' + result)
    clauses.push('p.result = ?')
    params.push(result)
  }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(w.number LIKE ? OR m.code LIKE ? OR m.name LIKE ? OR o.name LIKE ? OR p.station LIKE ? OR e.name LIKE ? OR p.remark LIKE ?)')
    params.push(like(keyword), like(keyword), like(keyword), like(keyword), like(keyword), like(keyword), like(keyword))
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const { page, pageSize, offset } = pager(query)
  const total = countOf(db, 'SELECT COUNT(*) AS n' + PASS_FROM + where, params)
  const rows = all(db, PASS_SELECT + where + ' ORDER BY p.date DESC, p.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
    .map(decoratePass)
  const summaryRow = get(db, `SELECT COUNT(*) AS pass_count, COALESCE(SUM(p.qty), 0) AS qty,
      COALESCE(SUM(CASE WHEN p.result = 'pass' THEN p.qty ELSE 0 END), 0) AS pass_qty,
      COALESCE(SUM(CASE WHEN p.result = 'fail' THEN p.qty ELSE 0 END), 0) AS fail_qty` + PASS_FROM + where, params)
  return {
    rows,
    total,
    page,
    pageSize,
    summary: {
      total,
      count: summaryRow ? int(summaryRow.pass_count) : 0,
      qty: summaryRow ? round2(summaryRow.qty) : 0,
      pass_qty: summaryRow ? round2(summaryRow.pass_qty) : 0,
      fail_qty: summaryRow ? round2(summaryRow.fail_qty) : 0,
    },
  }
}

// 排产计划：未关闭工单的计划日期落在区间内，按工作中心分组
export function mesSchedule(store, query = {}) {
  const db = store.requireDb()
  const period = periodOf(db, query.period)
  let from = text(query.from, periodStart(period))
  let to = text(query.to, periodEnd(period))
  if (from > to) {
    const swap = from
    from = to
    to = swap
  }
  const workCenterId = int(query.workCenterId)
  const centers = all(db, 'SELECT * FROM mes_work_centers WHERE status = ? ORDER BY code, id', ['active'])
  const rows = all(db, `SELECT o.id AS operation_id, o.seq, o.name, o.work_center, o.plan_hours, o.actual_hours,
      o.status AS operation_status, w.id AS work_order_id, w.number, w.qty, w.plan_start, w.plan_end,
      w.actual_start, w.priority, w.status AS work_order_status, m.code AS material_code, m.name AS material_name
    FROM work_order_operations o
    JOIN work_orders w ON w.id = o.work_order_id
    LEFT JOIN materials m ON m.id = w.material_id
    WHERE w.status != 'closed' AND w.plan_start != '' AND w.plan_start <= ? AND (w.plan_end = '' OR w.plan_end >= ?)
    ORDER BY w.plan_start, CASE w.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END, w.id, o.seq`, [to, from])
  const workdays = weekdaysBetween(from, to)
  const centerRows = centers.map((center) => {
    const own = rows.filter((row) => text(row.work_center) === text(center.name))
    const pending = own.filter((row) => row.operation_status !== 'done')
    return {
      id: Number(center.id),
      code: center.code,
      name: center.name,
      capacity: round2(Number(center.capacity_per_day) * workdays),
      capacity_per_day: round2(center.capacity_per_day),
      taskCount: new Set(own.map((row) => Number(row.work_order_id))).size,
      operationCount: own.length,
      loadHours: round2(pending.reduce((sum, row) => sum + Number(row.plan_hours), 0)),
      operations: own.map((row) => ({
        operation_id: Number(row.operation_id),
        work_order_id: Number(row.work_order_id),
        number: row.number,
        material_code: text(row.material_code),
        material_name: text(row.material_name),
        qty: round2(row.qty),
        plan_start: text(row.plan_start),
        plan_end: text(row.plan_end),
        seq: Number(row.seq),
        name: row.name,
        work_center: row.work_center,
        status: row.operation_status,
        status_label: operationStatusLabel(row.operation_status),
        work_order_status: row.work_order_status,
        plan_hours: round2(row.plan_hours),
        actual_hours: round2(row.actual_hours),
        priority: row.priority,
      })),
    }
  }).filter((center) => (workCenterId ? center.id === workCenterId : true))
  return { from, to, workDays: workdays, centers: centerRows }
}

// 质量追溯：质量事件、不良 Pareto 与趋势
export function mesQuality(store, query = {}) {
  const db = store.requireDb()
  const period = text(query.period)
  const baseClauses = []
  const baseParams = []
  if (period) {
    baseClauses.push('(r.period = ? OR (r.id IS NULL AND substr(q.created_at, 1, 7) = ?))')
    baseParams.push(period, period)
  }
  const keyword = text(query.q)
  if (keyword) {
    baseClauses.push('(q.defect_type LIKE ? OR q.reason LIKE ? OR w.number LIKE ? OR m.name LIKE ?)')
    baseParams.push(like(keyword), like(keyword), like(keyword), like(keyword))
  }
  const clauses = [...baseClauses]
  const params = [...baseParams]
  const disposition = text(query.disposition)
  if (disposition) { clauses.push('q.disposition = ?'); params.push(disposition) }
  const baseWhere = baseClauses.length ? ' WHERE ' + baseClauses.join(' AND ') : ''
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const { page, pageSize, offset } = pager(query)
  const total = countOf(db, 'SELECT COUNT(*) AS n' + QUALITY_FROM + where, params)
  const rows = all(db, `SELECT q.*, w.number AS work_order_number, o.name AS operation_name, o.seq AS operation_seq,
      m.code AS material_code, m.name AS material_name, r.number AS report_number, r.date AS report_date,
      r.period AS report_period` + QUALITY_FROM + where + ' ORDER BY q.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  for (const row of rows) {
    row.qty = round2(row.qty)
    row.disposition_label = dispositionLabel(row.disposition)
    row.status_label = row.status === 'open' ? '待处理' : '已处置'
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN q.status = 'open' THEN 1 ELSE 0 END), 0) AS open_count,
      COALESCE(SUM(CASE WHEN q.disposition = 'pending' THEN 1 ELSE 0 END), 0) AS pending_count,
      COALESCE(SUM(CASE WHEN q.disposition = 'rework' THEN 1 ELSE 0 END), 0) AS rework_count,
      COALESCE(SUM(CASE WHEN q.disposition = 'scrap' THEN 1 ELSE 0 END), 0) AS scrap_count,
      COALESCE(SUM(CASE WHEN q.disposition = 'concession' THEN 1 ELSE 0 END), 0) AS concession_count,
      COALESCE(SUM(q.qty), 0) AS defect_qty` + QUALITY_FROM + baseWhere, baseParams)
  const pareto = all(db, `SELECT q.defect_type AS type, COUNT(*) AS count, COALESCE(SUM(q.qty), 0) AS qty` +
    QUALITY_FROM + baseWhere + (baseWhere ? ' AND ' : ' WHERE ') + "q.defect_type != '' GROUP BY q.defect_type ORDER BY qty DESC, count DESC LIMIT 8", baseParams)
    .map((row) => ({ type: row.type, count: Number(row.count) || 0, qty: round2(row.qty) }))
  const trend = all(db, `SELECT COALESCE(r.date, substr(q.created_at, 1, 10)) AS day, COUNT(*) AS count` +
    QUALITY_FROM + baseWhere + ' GROUP BY day ORDER BY day', baseParams)
    .map((row) => ({ date: row.day, count: Number(row.count) || 0 }))
  return {
    rows,
    total,
    page,
    pageSize,
    summary: {
      open: summaryRow ? int(summaryRow.open_count) : 0,
      pending: summaryRow ? int(summaryRow.pending_count) : 0,
      rework: summaryRow ? int(summaryRow.rework_count) : 0,
      scrap: summaryRow ? int(summaryRow.scrap_count) : 0,
      concession: summaryRow ? int(summaryRow.concession_count) : 0,
      defectQty: summaryRow ? round2(summaryRow.defect_qty) : 0,
    },
    pareto,
    trend,
  }
}

export function mesDisposeQuality(store, id, body = {}) {
  const db = store.requireDb()
  const event = get(db, 'SELECT * FROM mes_quality_events WHERE id = ?', [int(id)])
  if (!event) throw new Error('质量事件不存在。')
  if (text(event.status) !== 'open') throw new Error('质量事件已处置，不能重复处置。')
  const disposition = text(body.disposition)
  if (!QUALITY_DISPOSITIONS.includes(disposition)) throw new Error('处置方式只能是待处置、返工、报废或让步接收。')
  // 期间校验与质量列表同口径：优先取关联报工期间，其次工单期间与事件创建月份
  const report = event.report_id ? get(db, 'SELECT period FROM mes_reports WHERE id = ?', [int(event.report_id)]) : null
  const workOrder = event.work_order_id ? get(db, 'SELECT period FROM work_orders WHERE id = ?', [int(event.work_order_id)]) : null
  const eventPeriod = text(report && report.period) || text(workOrder && workOrder.period) || text(event.created_at).slice(0, 7)
  if (eventPeriod) assertPeriodOpen(db, eventPeriod)
  const closed = disposition !== 'pending'
  run(db, `UPDATE mes_quality_events SET disposition = ?, status = ?, handler = ?, handled_at = ?, remark = ?
    WHERE id = ?`, [
    disposition,
    closed ? 'closed' : 'open',
    text(body.handler, event.handler),
    closed ? nowStamp() : null,
    text(body.remark, event.remark),
    Number(event.id),
  ])
  const row = get(db, 'SELECT * FROM mes_quality_events WHERE id = ?', [Number(event.id)])
  row.qty = round2(row.qty)
  row.disposition_label = dispositionLabel(row.disposition)
  row.status_label = row.status === 'open' ? '待处理' : '已处置'
  return { row }
}

// 计件工资：按期间汇总到操作工，并给出报工明细
export function mesPayroll(store, query = {}) {
  const db = store.requireDb()
  const period = periodOf(db, query.period)
  const keyword = text(query.q)
  const rows = all(db, `SELECT r.operator_id AS operator_id, COALESCE(e.name, '未指派') AS name,
      COALESCE(e.code, '') AS code, COALESCE(SUM(r.good_qty), 0) AS good_qty,
      COALESCE(SUM(r.defect_qty), 0) AS defect_qty, COALESCE(SUM(r.piece_wage), 0) AS wage,
      COALESCE(SUM(r.hours), 0) AS hours, COUNT(*) AS report_count
    FROM mes_reports r LEFT JOIN employees e ON e.id = r.operator_id
    WHERE r.period = ? AND (? = '' OR e.name LIKE ? OR e.code LIKE ?)
    GROUP BY r.operator_id ORDER BY wage DESC, good_qty DESC`, [period, keyword, like(keyword), like(keyword)])
    .map((row) => ({
      operator_id: row.operator_id === null || row.operator_id === undefined ? null : Number(row.operator_id),
      name: row.name,
      code: row.code,
      good_qty: round2(row.good_qty),
      defect_qty: round2(row.defect_qty),
      wage: round2(row.wage),
      hours: round2(row.hours),
      report_count: int(row.report_count),
    }))
  const summary = {
    totalWage: round2(rows.reduce((sum, row) => sum + row.wage, 0)),
    goodQty: round2(rows.reduce((sum, row) => sum + row.good_qty, 0)),
    defectQty: round2(rows.reduce((sum, row) => sum + row.defect_qty, 0)),
    reportCount: rows.reduce((sum, row) => sum + row.report_count, 0),
    workers: rows.length,
  }
  const details = all(db, `SELECT r.number, r.date, r.good_qty, r.defect_qty, r.piece_rate, r.piece_wage, r.hours,
      w.number AS work_order_number, o.name AS operation_name, e.name AS operator_name
    FROM mes_reports r
    LEFT JOIN work_orders w ON w.id = r.work_order_id
    LEFT JOIN work_order_operations o ON o.id = r.operation_id
    LEFT JOIN employees e ON e.id = r.operator_id
    WHERE r.period = ? AND (? = '' OR e.name LIKE ? OR e.code LIKE ?)
    ORDER BY r.date DESC, r.id DESC LIMIT 500`, [period, keyword, like(keyword), like(keyword)])
    .map((row) => ({
      number: row.number,
      date: row.date,
      work_order_number: text(row.work_order_number),
      operation_name: text(row.operation_name),
      good_qty: round2(row.good_qty),
      defect_qty: round2(row.defect_qty),
      piece_rate: round2(row.piece_rate),
      piece_wage: round2(row.piece_wage),
      hours: round2(row.hours),
      operator_name: text(row.operator_name),
    }))
  return { period, summary, rows, details }
}

// 订单履约：销售/采购履约进度与 MES 发货留痕
export function mesFulfillment(store) {
  const db = store.requireDb()
  const salesOrders = all(db, `SELECT o.*, c.name AS customer_name, c.short_name AS customer_short_name
    FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id
    ORDER BY o.date DESC, o.id DESC LIMIT 200`)
  const salesLines = all(db, 'SELECT order_id, material_id, qty FROM sales_order_lines ORDER BY id')
  const linesByOrder = new Map()
  for (const line of salesLines) {
    const key = Number(line.order_id)
    if (!linesByOrder.has(key)) linesByOrder.set(key, [])
    linesByOrder.get(key).push(line)
  }
  const shippedByOrder = new Map()
  for (const row of all(db, 'SELECT sales_order_id, COALESCE(SUM(qty), 0) AS qty FROM mes_shipments WHERE status != ? GROUP BY sales_order_id', ['void'])) {
    shippedByOrder.set(Number(row.sales_order_id), round2(row.qty))
  }
  const outboundByOrder = new Map()
  for (const row of all(db, `SELECT b.order_id AS order_id, COALESCE(SUM(l.qty), 0) AS qty
    FROM sales_outbounds b JOIN sales_outbound_lines l ON l.outbound_id = b.id
    WHERE b.status = 'posted' AND b.order_id IS NOT NULL GROUP BY b.order_id`)) {
    outboundByOrder.set(Number(row.order_id), round2(row.qty))
  }
  // 销售订单与生产工单没有直接关联，可交付量按该成品的完工数量归集，并限制不超过订单行数量。
  const producedByMaterial = new Map()
  for (const row of all(db, 'SELECT material_id, COALESCE(SUM(completed_qty), 0) AS qty FROM work_orders GROUP BY material_id')) {
    producedByMaterial.set(Number(row.material_id), round2(row.qty))
  }
  const sales = salesOrders.map((order) => {
    const lines = linesByOrder.get(Number(order.id)) || []
    const orderedQty = round2(lines.reduce((sum, line) => sum + Number(line.qty), 0))
    const producedQty = round2(lines.reduce((sum, line) => sum + Math.min(Number(line.qty), producedByMaterial.get(Number(line.material_id)) || 0), 0))
    const shippedQty = shippedByOrder.get(Number(order.id)) || 0
    return {
      id: Number(order.id),
      number: order.number,
      date: order.date,
      delivery_date: order.delivery_date,
      customer_id: order.customer_id,
      customer_name: text(order.customer_name) || text(order.customer_short_name),
      total: round2(order.total),
      status: order.status,
      ordered_qty: orderedQty,
      produced_qty: producedQty,
      shipped_qty: shippedQty,
      outbound_qty: outboundByOrder.get(Number(order.id)) || 0,
    }
  })

  const purchaseOrders = all(db, `SELECT o.*, s.name AS supplier_name FROM purchase_orders o
    LEFT JOIN suppliers s ON s.id = o.supplier_id ORDER BY o.date DESC, o.id DESC LIMIT 200`)
  const purchaseTotals = new Map()
  for (const row of all(db, `SELECT order_id, COALESCE(SUM(qty), 0) AS qty, COALESCE(SUM(received_qty), 0) AS received
    FROM purchase_order_lines GROUP BY order_id`)) {
    purchaseTotals.set(Number(row.order_id), { qty: round2(row.qty), received: round2(row.received) })
  }
  const purchases = purchaseOrders.map((order) => {
    const totals = purchaseTotals.get(Number(order.id)) || { qty: 0, received: 0 }
    return {
      id: Number(order.id),
      number: order.number,
      date: order.date,
      arrival_date: order.arrival_date,
      supplier_id: order.supplier_id,
      supplier_name: text(order.supplier_name),
      total: round2(order.total),
      status: order.status,
      ordered_qty: totals.qty,
      arrived_qty: totals.received,
    }
  })

  const shipments = all(db, SHIPMENT_SELECT + ' ORDER BY s.date DESC, s.id DESC LIMIT 200').map(decorateShipment)
  const salesOpen = sales.filter((row) => row.status !== 'closed' && row.shipped_qty + 0.004 < row.ordered_qty).length
  const salesShipped = sales.filter((row) => row.shipped_qty > 0.004).length
  const purchaseOpen = purchases.filter((row) => row.status !== 'closed' && row.arrived_qty + 0.004 < row.ordered_qty).length
  const purchaseArrived = purchases.filter((row) => row.arrived_qty > 0.004).length
  const shipmentQty = round2(shipments.reduce((sum, row) => sum + row.qty, 0))
  return {
    sales,
    purchases,
    shipments,
    summary: { salesOpen, salesShipped, purchaseOpen, purchaseArrived, shipmentQty },
  }
}

export function mesShipments(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.period)) { clauses.push('s.period = ?'); params.push(text(query.period)) }
  if (text(query.q)) {
    clauses.push('(s.number LIKE ? OR s.carrier LIKE ? OR s.tracking_no LIKE ? OR c.name LIKE ? OR o.number LIKE ?)')
    const keyword = like(query.q)
    params.push(keyword, keyword, keyword, keyword, keyword)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const { page, pageSize, offset } = pager(query)
  const total = countOf(db, 'SELECT COUNT(*) AS n FROM mes_shipments s LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN sales_orders o ON o.id = s.sales_order_id' + where, params)
  const rows = all(db, SHIPMENT_SELECT + where + ' ORDER BY s.date DESC, s.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
    .map(decorateShipment)
  const summaryRow = get(db, 'SELECT COALESCE(SUM(s.qty), 0) AS qty, COALESCE(SUM(s.amount), 0) AS amount FROM mes_shipments s LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN sales_orders o ON o.id = s.sales_order_id' + where, params)
  return {
    rows,
    total,
    page,
    pageSize,
    summary: { qty: summaryRow ? round2(summaryRow.qty) : 0, amount: summaryRow ? round2(summaryRow.amount) : 0 },
  }
}

export function mesSaveShipment(store, body = {}) {
  const db = store.requireDb()
  const salesOrderId = int(body.sales_order_id)
  if (!salesOrderId) throw new Error('请选择销售订单。')
  const order = get(db, 'SELECT o.*, c.name AS customer_name FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?', [salesOrderId])
  if (!order) throw new Error('销售订单不存在。')
  if (order.status !== 'confirmed') {
    throw new Error('只有已确认的销售订单可以登记发货，当前状态：' + (SALES_ORDER_STATUS_LABELS[text(order.status)] || text(order.status, '未知')) + '。')
  }
  // 订单期间已结账时同样拒绝发货，与页面「订单期间未结账」口径保持一致
  const orderPeriod = text(order.period) || periodOfDate(order.date)
  if (orderPeriod) assertPeriodOpen(db, orderPeriod)
  const date = text(body.date, today())
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const qty = round2(body.qty)
  if (qty <= 0) throw new Error('发货数量必须大于零。')
  const orderedQty = sumOf(db, 'SELECT COALESCE(SUM(qty), 0) AS n FROM sales_order_lines WHERE order_id = ?', [salesOrderId])
  const shippedQty = sumOf(db, "SELECT COALESCE(SUM(qty), 0) AS n FROM mes_shipments WHERE sales_order_id = ? AND status != 'void'", [salesOrderId])
  if (round2(orderedQty - shippedQty) <= 0.004) {
    throw new Error('销售订单已全部发货或没有可发数量，不能重复登记发货：订单 ' + orderedQty + '，已发 ' + shippedQty + '。')
  }
  if (orderedQty > 0 && round2(shippedQty + qty) - orderedQty > 0.004) {
    throw new Error('发货数量超过销售订单数量：订单 ' + orderedQty + '，已发 ' + shippedQty + '，本次 ' + qty + '。')
  }
  const inputAmount = round2(body.amount)
  const amount = inputAmount > 0 ? inputAmount : (orderedQty > 0 ? round2(Number(order.total) * qty / orderedQty) : 0)
  const number = nextNumber(db, 'FH', period)
  const shipmentId = insert(db, 'mes_shipments', {
    number,
    date,
    period,
    sales_order_id: salesOrderId,
    customer_id: order.customer_id ? Number(order.customer_id) : null,
    qty,
    amount,
    carrier: text(body.carrier),
    tracking_no: text(body.tracking_no),
    status: 'shipped',
    remark: text(body.remark),
    created_at: nowStamp(),
  })
  return { row: decorateShipment(get(db, SHIPMENT_SELECT + ' WHERE s.id = ?', [shipmentId])) }
}

// 车间基础资料：工作中心、工艺路线、员工、物料与 BOM
export function mesMaster(store) {
  const db = store.requireDb()
  const workCenters = all(db, 'SELECT * FROM mes_work_centers ORDER BY code, id')
  const centersById = new Map(workCenters.map((center) => [Number(center.id), center]))
  const materials = all(db, 'SELECT id, code, name, spec, unit, category, sale_price, status FROM materials ORDER BY code')
  const materialsById = new Map(materials.map((material) => [Number(material.id), material]))
  const routes = all(db, 'SELECT * FROM mes_process_routes ORDER BY code, id')
  const routeOperations = all(db, 'SELECT * FROM mes_process_operations ORDER BY route_id, seq, id')
  for (const route of routes) {
    const material = materialsById.get(Number(route.material_id))
    route.material_code = material ? material.code : ''
    route.material_name = material ? material.name : ''
    route.operations = routeOperations
      .filter((operation) => Number(operation.route_id) === Number(route.id))
      .map((operation) => {
        const center = centersById.get(Number(operation.work_center_id))
        return { ...operation, work_center: center ? center.name : '', work_center_name: center ? center.name : '' }
      })
  }
  const workers = all(db, `SELECT e.id, e.code, e.name, e.position, e.phone, d.name AS department_name
    FROM employees e LEFT JOIN departments d ON d.id = e.department_id
    WHERE e.status = 'active' ORDER BY e.code`)
  const boms = all(db, `SELECT b.id, b.code, b.name, b.material_id, b.qty, b.status,
      m.code AS material_code, m.name AS material_name
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id ORDER BY b.code`)
  return { workCenters, routes, workers, materials, boms }
}

export function mesSaveWorkCenter(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const id = int(body.id)
    const current = id ? get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [id]) : null
    if (id && !current) throw new Error('工作中心不存在。')
    const code = text(body.code, current ? current.code : '')
    if (!code) throw new Error('请填写工作中心编码。')
    const name = text(body.name, current ? current.name : '')
    if (!name) throw new Error('请填写工作中心名称。')
    const duplicate = get(db, 'SELECT id FROM mes_work_centers WHERE code = ?', [code])
    if (duplicate && Number(duplicate.id) !== id) throw new Error('工作中心编码已存在：' + code)
    const capacity = round2(body.capacity_per_day === undefined ? (current ? current.capacity_per_day : 8) : body.capacity_per_day)
    if (capacity <= 0) throw new Error('日产能必须大于零。')
    const leader = text(body.leader, current ? current.leader : '')
    const status = text(body.status, current ? current.status : 'active')
    const remark = text(body.remark, current ? current.remark : '')
    let centerId = id
    if (id) {
      run(db, 'UPDATE mes_work_centers SET code = ?, name = ?, capacity_per_day = ?, leader = ?, status = ?, remark = ? WHERE id = ?', [
        code, name, capacity, leader, status, remark, id,
      ])
    } else {
      centerId = insert(db, 'mes_work_centers', {
        code, name, capacity_per_day: capacity, leader, status, remark, created_at: nowStamp(),
      })
    }
    return { row: get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [centerId]) }
  })
}

export function mesDeleteWorkCenter(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [int(id)])
  if (!row) throw new Error('工作中心不存在。')
  if (countOf(db, 'SELECT COUNT(*) AS n FROM mes_process_operations WHERE work_center_id = ?', [Number(row.id)]) > 0) {
    throw new Error('该工作中心已被工艺路线引用，不能删除。')
  }
  if (countOf(db, `SELECT COUNT(*) AS n FROM work_order_operations o
    JOIN work_orders w ON w.id = o.work_order_id
    WHERE o.work_center = ? AND w.status != 'closed'`, [text(row.name)]) > 0) {
    throw new Error('该工作中心仍有未关闭工单工序，不能删除。')
  }
  run(db, 'DELETE FROM mes_work_centers WHERE id = ?', [Number(row.id)])
  return { deleted: true, id: Number(row.id) }
}

function routeDetailOf(db, id) {
  const row = get(db, `SELECT r.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit AS material_unit
    FROM mes_process_routes r LEFT JOIN materials m ON m.id = r.material_id WHERE r.id = ?`, [int(id)])
  if (!row) throw new Error('工艺路线不存在。')
  const operations = all(db, `SELECT o.*, w.name AS work_center FROM mes_process_operations o
    LEFT JOIN mes_work_centers w ON w.id = o.work_center_id
    WHERE o.route_id = ? ORDER BY o.seq, o.id`, [Number(row.id)])
  return { row, operations }
}

export function mesSaveProcessRoute(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const id = int(body.id)
    const current = id ? get(db, 'SELECT * FROM mes_process_routes WHERE id = ?', [id]) : null
    if (id && !current) throw new Error('工艺路线不存在。')
    const materialId = int(body.material_id === undefined ? (current ? current.material_id : 0) : body.material_id)
    if (!materialId) throw new Error('请选择工艺路线对应的成品物料。')
    const material = materialRow(db, materialId)
    let code = text(body.code, current ? current.code : '')
    if (!code) code = nextNumber(db, 'GY', periodOfDate(today()))
    const duplicate = get(db, 'SELECT id FROM mes_process_routes WHERE code = ?', [code])
    if (duplicate && Number(duplicate.id) !== id) throw new Error('工艺路线编码已存在：' + code)
    const name = text(body.name) || (current ? current.name : material.name + ' 标准工艺')
    const version = text(body.version, current ? current.version : 'A')
    const status = text(body.status, current ? current.status : 'active')
    const remark = text(body.remark, current ? current.remark : '')
    const inputs = Array.isArray(body.operations) ? body.operations : null
    if (inputs === null || !inputs.length) throw new Error('请至少填写一道工序。')
    const seenSeq = new Set()
    const operations = inputs.map((input, index) => {
      const seq = int(input.seq, index + 1)
      if (seq <= 0) throw new Error('第 ' + (index + 1) + ' 行工序序号必须大于零。')
      if (seenSeq.has(seq)) throw new Error('工序序号重复：' + seq)
      seenSeq.add(seq)
      const operationName = text(input.name)
      if (!operationName) throw new Error('第 ' + (index + 1) + ' 行工序名称不能为空。')
      const workCenterId = int(input.work_center_id)
      const center = workCenterId ? get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [workCenterId]) : null
      if (!center) throw new Error('第 ' + (index + 1) + ' 行工序的工作中心不存在。')
      const standardHours = round2(input.standard_hours === undefined ? 1 : input.standard_hours)
      if (standardHours < 0) throw new Error('第 ' + (index + 1) + ' 行标准工时不能为负数。')
      const pieceRate = round2(input.piece_rate)
      if (pieceRate < 0) throw new Error('第 ' + (index + 1) + ' 行计件工价不能为负数。')
      return {
        seq,
        name: operationName,
        work_center_id: Number(center.id),
        standard_hours: standardHours,
        piece_rate: pieceRate,
        remark: text(input.remark),
      }
    })
    let routeId = id
    if (id) {
      run(db, 'UPDATE mes_process_routes SET code = ?, material_id = ?, name = ?, version = ?, status = ?, remark = ? WHERE id = ?', [
        code, Number(material.id), name, version, status, remark, id,
      ])
    } else {
      routeId = insert(db, 'mes_process_routes', {
        code, material_id: Number(material.id), name, version, status, remark, created_at: nowStamp(),
      })
    }
    // 工序整体替换：先删后插，避免序号调整后的残留行。
    run(db, 'DELETE FROM mes_process_operations WHERE route_id = ?', [routeId])
    for (const operation of operations) insert(db, 'mes_process_operations', { route_id: routeId, ...operation })
    return routeDetailOf(db, routeId)
  })
}

export function mesDeleteProcessRoute(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM mes_process_routes WHERE id = ?', [int(id)])
  if (!row) throw new Error('工艺路线不存在。')
  run(db, 'DELETE FROM mes_process_operations WHERE route_id = ?', [Number(row.id)])
  run(db, 'DELETE FROM mes_process_routes WHERE id = ?', [Number(row.id)])
  return { deleted: true, id: Number(row.id) }
}
