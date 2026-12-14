/**
 * MRP 持久化计划订单服务：把缺料分析结果保存为一次计划运行与若干计划订单，并串联为工单/采购申请。
 *
 * 计划运行按「来源单据 + 分析基准日」保存：同一来源同一基准日已有待发布运行时不重复生成，
 * 直接幂等返回（reused=true），避免误点重复产生计划；已全部转单或取消的运行允许重新跑计划。
 * 行口径完全复用 shortage.js 的净需求分析：计划量 = 净需求 = 毛需求 −（库存 + 在途），
 * 有启用 BOM 的物料记为自制（make），没有启用 BOM 的记为采购（buy）。
 * 发布时 make 走 production.saveWorkOrder 生成草稿工单，buy 走 requisitions.createPurchaseRequisition
 * 生成草稿采购申请，成功后在计划订单上回写关联单据并置为已转单；任一步失败都会补偿删除刚生成的
 * 草稿单据，保证计划订单与关联单据不会出现半成品（列表批量发布逐行处理，单行失败不影响其他行）。
 * 只允许 planned → converted / cancelled；运行状态按计划订单状态自动推进为 planned / converted /
 * cancelled / partial。本服务只生成草稿单据，不发生过账、不产生凭证。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, parseJson, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { analyzeShortage } from './shortage.js'
import { saveWorkOrder } from './production.js'
import { createPurchaseRequisition, deletePurchaseRequisition } from './requisitions.js'

const SOURCE_TYPES = ['sales_order', 'work_order']
const ORDER_TYPES = ['make', 'buy']
const RUN_STATUSES = ['planned', 'converted', 'cancelled', 'partial']
const MAX_BULK_RELEASE = 200
const ORDER_STATUS_LABELS = { planned: '待发布', converted: '已转单', cancelled: '已取消' }
const SOURCE_TYPE_LABELS = { sales_order: '销售订单', work_order: '生产工单' }
const RUN_STATUS_LABELS = {
  planned: '待发布', converted: '已转单', cancelled: '已取消', partial: '部分转单',
}

function insertRow(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function mustRunRow(db, id) {
  const row = get(db, 'SELECT * FROM mrp_runs WHERE id = ?', [int(id)])
  if (!row) throw new Error('MRP 计划运行不存在。')
  return row
}

function mustOrderRow(db, id) {
  const row = get(db, 'SELECT * FROM mrp_orders WHERE id = ?', [int(id)])
  if (!row) throw new Error('MRP 计划订单不存在。')
  return row
}

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

/** 来源类型：只接受销售订单与生产工单，与缺料分析保持一致。 */
function sourceTypeOf(value) {
  const type = text(value, 'sales_order')
  if (!SOURCE_TYPES.includes(type)) throw new Error('MRP 来源类型只能是销售订单（sales_order）或生产工单（work_order）。')
  return type
}

/** 当前操作员姓名：计划运行的创建人默认取当前登录人，便于审计与页面展示。 */
function currentUserName(store) {
  try {
    const user = store.currentUser()
    return text(user && user.display_name, text(user && user.username, '系统'))
  } catch {
    return '系统'
  }
}

/** 运行行统一附加来源单据编号与状态；列表与生成响应共用一份取数口径。 */
function runRowOf(db, id) {
  const row = get(db, `SELECT r.*, COALESCE(so.number, wo.number) AS source_number,
      COALESCE(so.status, wo.status) AS source_status, COALESCE(so.date, wo.date) AS source_date,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id) AS order_count,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id AND o.status = 'planned') AS planned_count,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id AND o.status = 'converted') AS converted_count,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id AND o.status = 'cancelled') AS cancelled_count
    FROM mrp_runs r
    LEFT JOIN sales_orders so ON r.source_type = 'sales_order' AND so.id = r.source_id
    LEFT JOIN work_orders wo ON r.source_type = 'work_order' AND wo.id = r.source_id
    WHERE r.id = ?`, [int(id)])
  if (!row) return null
  const warnings = parseJson(row.warnings_json, [])
  return {
    ...row,
    warnings: Array.isArray(warnings) ? warnings : [],
    source_type_label: SOURCE_TYPE_LABELS[text(row.source_type)] || text(row.source_type),
    status_label: RUN_STATUS_LABELS[text(row.status)] || text(row.status),
  }
}

/** 计划订单行：带运行编号、来源单号与已转出单据号，页面无需再逐行联查。 */
function orderRowOf(db, id) {
  return get(db, `SELECT o.*, r.number AS run_number, r.source_type, r.source_id, r.as_of,
      COALESCE(so.number, wo.number) AS source_number,
      w.number AS work_order_number, q.number AS requisition_number
    FROM mrp_orders o
    LEFT JOIN mrp_runs r ON r.id = o.run_id
    LEFT JOIN sales_orders so ON r.source_type = 'sales_order' AND so.id = r.source_id
    LEFT JOIN work_orders wo ON r.source_type = 'work_order' AND wo.id = r.source_id
    LEFT JOIN work_orders w ON w.id = o.work_order_id
    LEFT JOIN purchase_requisitions q ON q.id = o.requisition_id
    WHERE o.id = ?`, [int(id)])
}

function ordersOfRun(db, runId) {
  return all(db, 'SELECT * FROM mrp_orders WHERE run_id = ? ORDER BY line_no, id', [int(runId)])
}

/** 运行内计划订单的汇总：页面顶部与生成响应共用，数量口径与单据行一致。 */
function summarizeOrders(rows) {
  const list = Array.isArray(rows) ? rows : []
  const makeRows = list.filter((row) => row.type === 'make')
  const buyRows = list.filter((row) => row.type === 'buy')
  const quantityOf = (items) => round2(items.reduce((sum, item) => round2(sum + Number(item.planned_qty || 0)), 0))
  return {
    orders: list.length,
    make_orders: makeRows.length,
    buy_orders: buyRows.length,
    planned_qty: quantityOf(list),
    make_qty: quantityOf(makeRows),
    buy_qty: quantityOf(buyRows),
    planned: list.filter((row) => row.status === 'planned').length,
    converted: list.filter((row) => row.status === 'converted').length,
    cancelled: list.filter((row) => row.status === 'cancelled').length,
  }
}

/**
 * 运行状态回写：按计划订单状态推进。
 * 仍有待发布行时为 planned；全部已转单为 converted，全部取消为 cancelled，两者都有为 partial。
 */
function refreshRunStatus(db, runId) {
  const counts = { planned: 0, converted: 0, cancelled: 0 }
  for (const row of all(db, 'SELECT status, COUNT(*) AS n FROM mrp_orders WHERE run_id = ? GROUP BY status', [int(runId)])) {
    if (counts[text(row.status)] === undefined) continue
    counts[text(row.status)] = int(row.n)
  }
  let status = 'planned'
  if (!counts.planned) {
    if (counts.converted && counts.cancelled) status = 'partial'
    else if (counts.converted) status = 'converted'
    else if (counts.cancelled) status = 'cancelled'
  }
  run(db, 'UPDATE mrp_runs SET status = ? WHERE id = ?', [status, int(runId)])
  return status
}

export function listMrpRuns(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.status)) {
    if (!RUN_STATUSES.includes(text(query.status))) throw new Error('计划运行状态不合法：' + text(query.status))
    clauses.push('r.status = ?')
    params.push(text(query.status))
  }
  if (text(query.sourceType)) {
    clauses.push('r.source_type = ?')
    params.push(sourceTypeOf(query.sourceType))
  }
  if (int(query.sourceId)) {
    clauses.push('r.source_id = ?')
    params.push(int(query.sourceId))
  }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(r.number LIKE ? OR so.number LIKE ? OR wo.number LIKE ? OR r.created_by LIKE ?)')
    params.push(like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const from = ` FROM mrp_runs r
    LEFT JOIN sales_orders so ON r.source_type = 'sales_order' AND so.id = r.source_id
    LEFT JOIN work_orders wo ON r.source_type = 'work_order' AND wo.id = r.source_id` + where
  const { page, pageSize, offset } = pagingOf(query)
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + from, params)
  const rows = all(db, `SELECT r.*, COALESCE(so.number, wo.number) AS source_number,
      COALESCE(so.status, wo.status) AS source_status, COALESCE(so.date, wo.date) AS source_date,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id) AS order_count,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id AND o.status = 'planned') AS planned_count,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id AND o.status = 'converted') AS converted_count,
      (SELECT COUNT(*) FROM mrp_orders o WHERE o.run_id = r.id AND o.status = 'cancelled') AS cancelled_count` +
    from + ' ORDER BY r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  for (const row of rows) {
    const warnings = parseJson(row.warnings_json, [])
    row.warnings = Array.isArray(warnings) ? warnings : []
    row.source_type_label = SOURCE_TYPE_LABELS[text(row.source_type)] || text(row.source_type)
    row.status_label = RUN_STATUS_LABELS[text(row.status)] || text(row.status)
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS runs,
      COALESCE(SUM(CASE WHEN r.status = 'planned' THEN 1 ELSE 0 END), 0) AS planned_runs,
      COALESCE(SUM(CASE WHEN r.status IN ('converted', 'partial') THEN 1 ELSE 0 END), 0) AS converted_runs` + from, params)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      runs: summaryRow ? int(summaryRow.runs) : 0,
      planned_runs: summaryRow ? int(summaryRow.planned_runs) : 0,
      converted_runs: summaryRow ? int(summaryRow.converted_runs) : 0,
    },
  }
}

export function listMrpOrders(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const runId = int(query.runId || query.run)
  if (runId) { clauses.push('o.run_id = ?'); params.push(runId) }
  if (text(query.status)) {
    if (!['planned', 'converted', 'cancelled'].includes(text(query.status))) {
      throw new Error('计划订单状态不合法：' + text(query.status))
    }
    clauses.push('o.status = ?')
    params.push(text(query.status))
  }
  if (text(query.type)) {
    if (!ORDER_TYPES.includes(text(query.type))) throw new Error('计划订单类型只能是自制（make）或采购（buy）。')
    clauses.push('o.type = ?')
    params.push(text(query.type))
  }
  if (int(query.materialId)) { clauses.push('o.material_id = ?'); params.push(int(query.materialId)) }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(o.number LIKE ? OR o.material_code LIKE ? OR o.material_name LIKE ? OR r.number LIKE ? OR COALESCE(so.number, wo.number) LIKE ?)')
    params.push(like, like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const from = ` FROM mrp_orders o
    LEFT JOIN mrp_runs r ON r.id = o.run_id
    LEFT JOIN sales_orders so ON r.source_type = 'sales_order' AND so.id = r.source_id
    LEFT JOIN work_orders wo ON r.source_type = 'work_order' AND wo.id = r.source_id` + where
  const { page, pageSize, offset } = pagingOf(query)
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + from, params)
  const rows = all(db, `SELECT o.*, r.number AS run_number, r.source_type, r.source_id, r.as_of,
      COALESCE(so.number, wo.number) AS source_number,
      w.number AS work_order_number, q.number AS requisition_number
    FROM mrp_orders o
    LEFT JOIN mrp_runs r ON r.id = o.run_id
    LEFT JOIN sales_orders so ON r.source_type = 'sales_order' AND so.id = r.source_id
    LEFT JOIN work_orders wo ON r.source_type = 'work_order' AND wo.id = r.source_id
    LEFT JOIN work_orders w ON w.id = o.work_order_id
    LEFT JOIN purchase_requisitions q ON q.id = o.requisition_id` + where +
    ' ORDER BY o.run_id DESC, o.line_no, o.id LIMIT ? OFFSET ?', [...params, pageSize, offset])
  const summaryRow = get(db, `SELECT COUNT(*) AS orders,
      COALESCE(SUM(CASE WHEN o.status = 'planned' THEN 1 ELSE 0 END), 0) AS planned,
      COALESCE(SUM(CASE WHEN o.status = 'converted' THEN 1 ELSE 0 END), 0) AS converted,
      COALESCE(SUM(CASE WHEN o.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled,
      COALESCE(SUM(CASE WHEN o.type = 'make' THEN 1 ELSE 0 END), 0) AS make_orders,
      COALESCE(SUM(CASE WHEN o.type = 'buy' THEN 1 ELSE 0 END), 0) AS buy_orders,
      COALESCE(SUM(o.planned_qty), 0) AS planned_qty` + from, params)
  const summary = {
    orders: summaryRow ? int(summaryRow.orders) : 0,
    planned: summaryRow ? int(summaryRow.planned) : 0,
    converted: summaryRow ? int(summaryRow.converted) : 0,
    cancelled: summaryRow ? int(summaryRow.cancelled) : 0,
    make_orders: summaryRow ? int(summaryRow.make_orders) : 0,
    buy_orders: summaryRow ? int(summaryRow.buy_orders) : 0,
    planned_qty: summaryRow ? round2(summaryRow.planned_qty) : 0,
  }
  return { rows, total: totalRow ? Number(totalRow.n) : 0, page, pageSize, summary }
}

/**
 * 生成 MRP 计划运行。
 *
 * 只持久化缺口行（净需求大于零），没有缺料时直接拒绝，避免产生空运行。
 * 同来源同基准日已有待发布运行时幂等返回既有运行（reused=true），不重复生成；
 * 已全部转单或取消的运行不再占用幂等位置，可重新跑计划。
 */
export function createMrpRun(store, body = {}) {
  const db = store.requireDb()
  const sourceType = sourceTypeOf(body.sourceType || body.source_type || body.type)
  const sourceId = int(body.sourceId || body.source_id)
  if (sourceId <= 0) throw new Error('请选择要生成 MRP 计划的来源单据。')
  const multiLevel = body.multiLevel === undefined && body.multi_level === undefined
    ? true
    : Boolean(body.multiLevel === undefined ? body.multi_level : body.multiLevel)
  const asOf = text(body.asOf || body.as_of)
  const createdBy = text(body.createdBy || body.created_by) || currentUserName(store)
  const analysis = analyzeShortage(store, {
    type: sourceType,
    ids: [sourceId],
    multi_level: multiLevel,
    as_of: asOf || undefined,
  })
  const rows = Array.isArray(analysis.rows) ? analysis.rows : []
  const runAsOf = text(analysis.as_of)
  const existing = get(db, `SELECT id FROM mrp_runs WHERE source_type = ? AND source_id = ? AND as_of = ?
    AND status = 'planned' ORDER BY id DESC LIMIT 1`, [sourceType, sourceId, runAsOf])
  // 幂等判断先于「没有缺口」判断：库存到货后重跑同一来源时，仍应返回既有待发布计划而不是报无缺口
  if (existing) {
    const run = runRowOf(db, existing.id)
    const orders = ordersOfRun(db, run.id)
    return { run, orders, summary: summarizeOrders(orders), warnings: run.warnings, reused: true }
  }
  if (!rows.length) throw new Error('所选单据没有缺料，未生成 MRP 计划运行。')
  const period = periodOfDate(runAsOf) || periodOfDate(today())
  const warnings = Array.isArray(analysis.warnings) ? analysis.warnings.slice() : []
  const runId = transaction(db, () => {
    const id = insertRow(db, 'mrp_runs', {
      number: nextDocumentNumber(db, 'mrp_runs', 'MRP', period),
      period,
      source_type: sourceType,
      source_id: sourceId,
      as_of: runAsOf,
      status: 'planned',
      warnings_json: JSON.stringify(warnings),
      created_by: createdBy,
      created_at: nowStamp(),
    })
    rows.forEach((row, index) => {
      const plannedQty = round2(row.planned_qty === undefined ? row.net_requirement_qty : row.planned_qty)
      insertRow(db, 'mrp_orders', {
        run_id: id,
        number: nextDocumentNumber(db, 'mrp_orders', 'MP', period),
        line_no: index + 1,
        type: text(row.supply_type, 'buy') === 'make' ? 'make' : 'buy',
        level: int(row.level),
        material_id: Number(row.material_id),
        material_code: text(row.code),
        material_name: text(row.name),
        spec: text(row.spec),
        unit: text(row.unit),
        required_qty: round2(row.required_qty),
        stock_qty: round2(row.stock_qty),
        in_transit_qty: round2(row.in_transit_qty),
        net_qty: round2(row.net_requirement_qty),
        planned_qty: plannedQty,
        due_date: text(row.due_date),
        bom_id: int(row.bom_id) || null,
        bom_code: text(row.bom_code),
        bom_version: text(row.bom_version),
        status: 'planned',
        work_order_id: null,
        requisition_id: null,
        remark: '',
        created_at: nowStamp(),
        updated_at: nowStamp(),
      })
    })
    return id
  })
  const run = runRowOf(db, runId)
  const orders = ordersOfRun(db, runId)
  store.audit('mrp.run.create', 'mrp_run', String(runId),
    run.number + ' 来源 ' + run.source_type_label + ' ' + (run.source_number || sourceId) + '，计划订单 ' + orders.length + ' 行')
  return { run, orders, summary: summarizeOrders(orders), warnings, reused: false }
}

/** 发布前校验：只允许待发布计划订单，避免重复转单与越权改状态。 */
function assertReleasable(order) {
  if (order.status !== 'planned') {
    throw new Error('只有待发布的计划订单可以下达，当前状态：' +
      (ORDER_STATUS_LABELS[text(order.status)] || text(order.status)) + '。')
  }
  if (!(Number(order.planned_qty) > 0)) throw new Error('计划订单的计划数量必须大于零，不能下达。')
}

/**
 * 删除刚生成的草稿单据：发布失败补偿用，只清理本次新建、尚未被下游引用的草稿。
 * 这里直接删表而不是调用业务删除接口，避免补偿动作再触发期间校验或审计。
 */
function removeDraftDoc(db, doc) {
  try {
    if (!doc) return
    if (doc.type === 'work_order') {
      transaction(db, () => {
        run(db, 'DELETE FROM work_order_materials WHERE work_order_id = ?', [Number(doc.id)])
        run(db, 'DELETE FROM work_order_operations WHERE work_order_id = ?', [Number(doc.id)])
        run(db, 'DELETE FROM work_orders WHERE id = ?', [Number(doc.id)])
      })
    } else if (doc.type === 'purchase_requisition') {
      deletePurchaseRequisition(db, doc.id)
    }
  } catch {
    // 补偿失败不影响原始错误返回，异常单据由审计与人工检查兜底
  }
}

/**
 * 下达单张计划订单：make 生成生产工单草稿，buy 生成采购申请草稿。
 *
 * 关联单据生成后会回写 work_order_id / requisition_id 并置为已转单；回写失败时补偿删除刚生成的
 * 草稿单据，保证计划订单不会出现「状态未变但下游已有单据」的悬挂数据。
 */
export function releaseMrpOrder(store, id, body = {}) {
  const db = store.requireDb()
  const order = mustOrderRow(db, id)
  assertReleasable(order)
  const runRow = mustRunRow(db, order.run_id)
  const date = text(body.date, today())
  const remark = text(body.remark, 'MRP 计划订单 ' + order.number + ' 下达')
  // 计划订单本身不保存仓库：生产工单在领料、采购申请在入库时才确定仓库。
  // 这里接受并按页面传入的仓库做一次存在性校验，把仓库随结果回显，供后续发料/收货沿用。
  const warehouseId = int(body.warehouseId || body.warehouse_id)
  if (warehouseId) {
    const warehouse = get(db, 'SELECT id FROM warehouses WHERE id = ?', [warehouseId])
    if (!warehouse) throw new Error('仓库不存在：' + warehouseId)
  }
  let doc = null
  try {
    if (order.type === 'make') {
      const result = saveWorkOrder(store, {
        date,
        material_id: Number(order.material_id),
        bom_id: order.bom_id ? Number(order.bom_id) : undefined,
        qty: round2(order.planned_qty),
        plan_start: text(body.plan_start),
        plan_end: text(body.plan_end, order.due_date),
        workshop: text(body.workshop),
        priority: text(body.priority, 'normal'),
        remark,
      })
      doc = { type: 'work_order', id: Number(result.row.id), number: result.row.number }
    } else {
      const result = createPurchaseRequisition(db, {
        date,
        applicant: text(body.applicant, currentUserName(store)),
        department_id: int(body.department_id) || undefined,
        required_date: text(body.required_date, order.due_date) || undefined,
        remark,
        lines: [{ material_id: Number(order.material_id), qty: round2(order.planned_qty) }],
      })
      doc = { type: 'purchase_requisition', id: Number(result.row.id), number: result.row.number }
    }
    const runStatus = transaction(db, () => {
      if (doc.type === 'work_order') {
        run(db, `UPDATE mrp_orders SET status = 'converted', work_order_id = ?, updated_at = ? WHERE id = ?`,
          [doc.id, nowStamp(), Number(order.id)])
      } else {
        run(db, `UPDATE mrp_orders SET status = 'converted', requisition_id = ?, updated_at = ? WHERE id = ?`,
          [doc.id, nowStamp(), Number(order.id)])
      }
      return refreshRunStatus(db, order.run_id)
    })
    store.audit('mrp.order.release', 'mrp_order', String(order.id),
      order.number + ' ' + (order.type === 'make' ? '生成生产工单 ' : '生成采购申请 ') + doc.number)
    return {
      order: orderRowOf(db, order.id),
      doc,
      warehouse_id: warehouseId || null,
      run: { id: Number(runRow.id), number: runRow.number, status: runStatus },
    }
  } catch (error) {
    removeDraftDoc(db, doc)
    throw new Error('下达计划订单失败：' + (error && error.message ? error.message : String(error)))
  }
}

/**
 * 批量下达：逐行独立处理并汇总失败原因，任一失败不回滚其他行；单行内部失败会补偿自己生成的草稿单据。
 */
export function bulkReleaseMrpOrders(store, body = {}) {
  const db = store.requireDb()
  const rawIds = Array.isArray(body.ids) ? body.ids : []
  const ids = []
  const seen = new Set()
  for (const item of rawIds) {
    const id = int(item)
    if (id <= 0 || seen.has(id)) continue
    seen.add(id)
    ids.push(id)
  }
  if (!ids.length) throw new Error('请选择至少一张待发布的计划订单。')
  if (ids.length > MAX_BULK_RELEASE) throw new Error('一次最多下达 ' + MAX_BULK_RELEASE + ' 张计划订单。')
  const converted = []
  const failed = []
  for (const id of ids) {
    try {
      const result = releaseMrpOrder(store, id, body)
      converted.push({ id, number: result.order.number, doc_type: result.doc.type, doc_id: result.doc.id, doc_number: result.doc.number })
    } catch (error) {
      failed.push({ id, error: error && error.message ? error.message : String(error) })
    }
  }
  const orderRows = all(db, 'SELECT * FROM mrp_orders WHERE id IN (' + ids.map(() => '?').join(', ') + ')', ids)
  store.audit('mrp.order.bulk_release', 'mrp_order', String(ids.length),
    '下达 ' + converted.length + ' 张，失败 ' + failed.length + ' 张')
  return {
    processed: ids.length,
    converted,
    failed,
    summary: summarizeOrders(orderRows),
  }
}

/** 取消计划订单：只允许待发布行，取消后按行状态推进运行状态，不删除历史行。 */
export function cancelMrpOrder(store, id) {
  const db = store.requireDb()
  const order = mustOrderRow(db, id)
  if (order.status !== 'planned') {
    throw new Error('只有待发布的计划订单可以取消，当前状态：' +
      (ORDER_STATUS_LABELS[text(order.status)] || text(order.status)) + '。')
  }
  const runStatus = transaction(db, () => {
    run(db, "UPDATE mrp_orders SET status = 'cancelled', updated_at = ? WHERE id = ?", [nowStamp(), Number(order.id)])
    return refreshRunStatus(db, order.run_id)
  })
  store.audit('mrp.order.cancel', 'mrp_order', String(order.id), order.number)
  return { order: orderRowOf(db, order.id), run_status: runStatus }
}
