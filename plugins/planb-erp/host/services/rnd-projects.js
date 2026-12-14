/**
 * 研发项目服务：项目主档、任务、里程碑、交付物关联与销售订单全流程。
 *
 * 项目按「规划 → 进行中 → 暂停 / 完成 / 取消」推进；任务按 seq 排序并维护 0–100 进度，
 * 里程碑用计划日期与实际达成日期形成阶段时间线。交付物关联统一存 links_json，
 * 写入时只保存 { type, id, note } 三个字段，读取时回查物料 / BOM / 图文档 / 工程变更的
 * 最新编号与状态，避免把编号或状态快照写死在项目里而长期失真。
 *
 * 项目创建可套用研发项目模板（template_id）：按模板阶段、任务工期与里程碑相对天数
 * 生成任务与里程碑，生成后仍可逐条调整；可绑定销售订单（sales_order_id），绑定快照
 * 写入 links_json 的 sales_order 条目，读取时以销售订单主表为准、订单被删时回退快照。
 * 详情额外聚合「销售订单 → 研发项目 → BOM/图文档/变更 → 生产工单/销售出库/发票」链路
 * 与阶段进度。风险提示全部由规则派生（逾期任务、逾期里程碑、缺 BOM、缺图文档、
 * 缺工程变更、源订单已关闭、源订单交期已过），不回写业务表；项目进度优先按任务平均
 * 进度，没有任务时退回里程碑达成率。
 */
import {
  addDays, all, currentPeriod, daysBetween, get, int, nextDocumentNumber, nowStamp, num, parseJson,
  periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { PLM_DOC_META } from './plm.js'
import { ENGINEERING_META } from './engineering-changes.js'
import { getTemplateForApply } from './rnd-project-templates.js'

export const RND_PROJECT_STATUSES = ['planning', 'in_progress', 'paused', 'completed', 'cancelled']
export const RND_PROJECT_PHASES = ['concept', 'design', 'prototype', 'verification', 'release']
export const RND_TASK_STATUSES = ['todo', 'doing', 'done', 'blocked']
export const RND_MILESTONE_STATUSES = ['pending', 'achieved']
export const RND_LINK_TYPES = ['material', 'bom', 'document', 'change']

const PROJECT_STATUS_LABELS = {
  planning: '规划', in_progress: '进行中', paused: '暂停', completed: '完成', cancelled: '取消',
}
const PHASE_LABELS = {
  concept: '概念', design: '设计', prototype: '样机', verification: '验证', release: '量产导入',
}
const TASK_STATUS_LABELS = { todo: '待开始', doing: '进行中', done: '已完成', blocked: '受阻' }
const MILESTONE_STATUS_LABELS = { pending: '待达成', achieved: '已达成' }
const LINK_TYPE_LABELS = { material: '物料', bom: 'BOM', document: '图文档', change: '工程变更' }
const BOM_STATUS_LABELS = { active: '启用', inactive: '停用' }
const MATERIAL_STATUS_LABELS = { active: '启用', inactive: '停用' }
const DOC_STATUS_LABELS = Object.fromEntries(PLM_DOC_META.statuses.map((item) => [item.id, item.label]))
const DOC_TYPE_LABELS = Object.fromEntries(PLM_DOC_META.docTypes.map((item) => [item.id, item.label]))
const CHANGE_STATUS_LABELS = Object.fromEntries(ENGINEERING_META.statuses.map((item) => [item.id, item.label]))
const CHANGE_TYPE_LABELS = Object.fromEntries(ENGINEERING_META.types.map((item) => [item.id, item.label]))

export const SALES_ORDER_STATUSES = ['draft', 'confirmed', 'closed']
const SALES_ORDER_STATUS_LABELS = { draft: '草稿', confirmed: '已确认', closed: '已关闭' }
const WORK_ORDER_STATUS_LABELS = {
  planned: '已计划', released: '已下达', in_progress: '进行中', completed: '已完工', cancelled: '已取消',
}
const POSTED_STATUS_LABELS = { draft: '草稿', posted: '已过账', void: '已作废' }

/** 流程链路节点：按「销售订单 → 研发项目 → 设计输出 → 生产/出库/发票」顺序展示。 */
const FLOW_STAGE_DEFS = [
  { key: 'sales_order', label: '销售订单', page: 'sales-orders' },
  { key: 'rnd_project', label: '研发项目', page: 'rnd-projects' },
  { key: 'design', label: 'BOM / 图文档 / 变更', page: '' },
  { key: 'work_order', label: '生产工单', page: 'work-orders' },
  { key: 'sales_outbound', label: '销售出库', page: 'sales-outbounds' },
  { key: 'sales_invoice', label: '销售发票', page: 'sales-invoices' },
]
const FLOW_STATE_LABELS = { done: '已完成', doing: '进行中', warning: '需关注', pending: '待处理' }

/** 链路单据类型对应的客户端页面，页面据此做单据联查跳转。 */
const FLOW_DOC_PAGES = {
  sales_order: 'sales-orders',
  rnd_project: 'rnd-projects',
  work_order: 'work-orders',
  sales_outbound: 'sales-outbounds',
  sales_invoice: 'sales-invoices',
  bom: 'boms',
  document: 'plm-documents',
  change: 'engineering-changes',
}
const FLOW_DOC_LABELS = {
  sales_order: '销售订单', rnd_project: '研发项目', work_order: '生产工单',
  sales_outbound: '销售出库单', sales_invoice: '销售发票',
  bom: 'BOM', document: '图文档', change: '工程变更',
}

/** 风险字典：代码、中文标签、色调与判定说明，页面只按服务端返回的规则展示。 */
const RISK_DEFS = [
  { code: 'overdue_task', label: '任务逾期', tone: 'danger', description: '存在已过计划完成日期仍未完成的任务' },
  { code: 'overdue_milestone', label: '里程碑逾期', tone: 'danger', description: '存在已过计划日期仍未达成的里程碑' },
  { code: 'missing_bom', label: '缺 BOM', tone: 'amber', description: '项目还没有关联 BOM' },
  { code: 'missing_doc', label: '缺图文档', tone: 'amber', description: '项目还没有关联图文档' },
  { code: 'missing_change', label: '缺工程变更', tone: 'sky', description: '项目还没有关联工程变更' },
  { code: 'order_closed', label: '源订单已关闭', tone: 'danger', description: '关联销售订单已关闭，但研发项目仍未完成或取消' },
  { code: 'order_overdue', label: '源订单交期已过', tone: 'amber', description: '关联销售订单交期已过，但研发项目仍未完成或取消' },
]

const RISK_MAP = Object.fromEntries(RISK_DEFS.map((item) => [item.code, item]))

export const RND_PROJECT_META = {
  statuses: RND_PROJECT_STATUSES.map((id) => ({ id, label: PROJECT_STATUS_LABELS[id] })),
  phases: RND_PROJECT_PHASES.map((id) => ({ id, label: PHASE_LABELS[id] })),
  taskStatuses: RND_TASK_STATUSES.map((id) => ({ id, label: TASK_STATUS_LABELS[id] })),
  milestoneStatuses: RND_MILESTONE_STATUSES.map((id) => ({ id, label: MILESTONE_STATUS_LABELS[id] })),
  linkTypes: RND_LINK_TYPES.map((id) => ({ id, label: LINK_TYPE_LABELS[id] })),
  risks: RISK_DEFS,
  sourceOrderStatuses: SALES_ORDER_STATUSES.map((id) => ({ id, label: SALES_ORDER_STATUS_LABELS[id] })),
  flowStages: FLOW_STAGE_DEFS.map(({ key, label }) => ({ id: key, label })),
}

/** 被关联对象的表、编号字段与状态字典：解析关联时按类型回查一份最新展示信息。 */
const LINK_TARGETS = {
  material: { table: 'materials', statusLabels: MATERIAL_STATUS_LABELS },
  bom: { table: 'boms', statusLabels: BOM_STATUS_LABELS },
  document: { table: 'plm_documents', statusLabels: DOC_STATUS_LABELS },
  change: { table: 'engineering_changes', statusLabels: CHANGE_STATUS_LABELS },
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function labelOf(map, key) {
  return map[text(key)] || text(key)
}

function actorNameOf(actor) {
  const source = actor && typeof actor === 'object' ? actor : {}
  return text(source.display_name, text(source.username, '系统'))
}

function idOf(input, label) {
  const id = int(input)
  if (id < 1) throw new Error(label + ' ID 不合法：' + text(input))
  return id
}

/** 严格日期校验：空值表示未设置，格式与真实日历日期都要合法。 */
function dateOf(input, label) {
  const value = text(input)
  if (!value) return ''
  if (!DATE_PATTERN.test(value)) throw new Error(label + '格式必须是 YYYY-MM-DD：' + value)
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  const probe = new Date(year, month - 1, day)
  if (probe.getFullYear() !== year || probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    throw new Error(label + '不是有效日期：' + value)
  }
  return value
}

function requiredDateOf(input, label) {
  const value = dateOf(input, label)
  if (!value) throw new Error('请填写' + label + '。')
  return value
}

function progressOf(input) {
  const raw = text(input)
  if (raw === '') return 0
  const value = num(raw)
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error('任务进度必须在 0 到 100 之间：' + raw)
  }
  return round2(value)
}

function positiveIntOf(input, label) {
  const value = int(input)
  if (value < 1) throw new Error(label + '必须是正整数：' + text(input))
  return value
}

function statusOf(input, allowed, fallback, label) {
  const value = text(input, fallback)
  if (!allowed.includes(value)) {
    throw new Error(label + '不合法：' + (value || '未填写') + '（可选 ' + allowed.join(' / ') + '）')
  }
  return value
}

function projectStatusOf(input, fallback = 'planning') {
  return statusOf(input, RND_PROJECT_STATUSES, fallback, '项目状态')
}

function phaseOf(input, fallback = 'concept') {
  return statusOf(input, RND_PROJECT_PHASES, fallback, '项目阶段')
}

function taskStatusOf(input, fallback = 'todo') {
  return statusOf(input, RND_TASK_STATUSES, fallback, '任务状态')
}

function milestoneStatusOf(input, fallback = 'pending') {
  return statusOf(input, RND_MILESTONE_STATUSES, fallback, '里程碑状态')
}

/** 任务状态与进度互相收敛：已完成固定 100%，进度满 100 视为已完成，待开始填了进度就转进行中。 */
function taskStateOf(status, progress) {
  let nextStatus = status
  let nextProgress = progress
  if (nextStatus === 'done') nextProgress = 100
  else if (nextProgress >= 100) nextStatus = 'done'
  else if (nextStatus === 'todo' && nextProgress > 0) nextStatus = 'doing'
  return { status: nextStatus, progress: nextProgress }
}

function projectRowOf(db, idInput) {
  // 项目详情同样带上产品、来源销售订单与套用模板的展示字段，列表与详情共用一套口径
  return get(db, `SELECT p.*, m.code AS product_code, m.name AS product_name,
      m.spec AS product_spec, m.unit AS product_unit,
      o.number AS sales_order_number, o.status AS sales_order_status,
      o.delivery_date AS sales_order_delivery_date, o.total AS sales_order_total,
      c.name AS sales_order_customer,
      t.code AS template_code, t.name AS template_name
    FROM rnd_projects p LEFT JOIN materials m ON m.id = p.product_material_id
    LEFT JOIN sales_orders o ON o.id = p.sales_order_id
    LEFT JOIN customers c ON c.id = o.customer_id
    LEFT JOIN rnd_project_templates t ON t.id = p.template_id
    WHERE p.id = ?`, [idOf(idInput, '研发项目')])
}

function mustProject(db, idInput) {
  const row = projectRowOf(db, idInput)
  if (!row) throw new Error('研发项目不存在：' + text(idInput))
  return row
}

function taskRowOf(db, idInput) {
  return get(db, 'SELECT * FROM rnd_project_tasks WHERE id = ?', [idOf(idInput, '任务')])
}

function mustTask(db, idInput) {
  const row = taskRowOf(db, idInput)
  if (!row) throw new Error('项目任务不存在：' + text(idInput))
  return row
}

function milestoneRowOf(db, idInput) {
  return get(db, 'SELECT * FROM rnd_project_milestones WHERE id = ?', [idOf(idInput, '里程碑')])
}

function mustMilestone(db, idInput) {
  const row = milestoneRowOf(db, idInput)
  if (!row) throw new Error('项目里程碑不存在：' + text(idInput))
  return row
}

function touchProject(db, projectId) {
  run(db, 'UPDATE rnd_projects SET updated_at = ? WHERE id = ?', [nowStamp(), int(projectId)])
}

/* 交付物关联：类型校验、存在性回查与展示字段展开 */

function linksOfRow(row) {
  const parsed = parseJson(row && row.links_json, [])
  const result = []
  const seen = new Set()
  for (const item of Array.isArray(parsed) ? parsed : []) {
    const type = text(item && item.type)
    const targetId = int(item && item.id)
    if (!RND_LINK_TYPES.includes(type) || targetId < 1) continue
    const key = type + ':' + targetId
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ type, id: targetId, note: text(item.note) })
  }
  return result
}

/** 写入前校验关联类型与对象存在性：只接受合法类型和真实存在的主键，重复项自动去重。 */
function normalizeLinks(db, input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw new Error('交付物关联必须是数组。')
  const result = []
  const seen = new Set()
  for (const item of input) {
    const source = item && typeof item === 'object' ? item : {}
    const type = text(source.type)
    if (!RND_LINK_TYPES.includes(type)) {
      throw new Error('关联类型不合法：' + (type || '未填写') + '（可选 material / bom / document / change）')
    }
    const targetId = int(source.id === undefined ? source.target_id : source.id)
    if (targetId < 1) throw new Error(LINK_TYPE_LABELS[type] + '关联 ID 不合法：' + text(source.id === undefined ? source.target_id : source.id))
    const exists = get(db, 'SELECT id FROM ' + LINK_TARGETS[type].table + ' WHERE id = ?', [targetId])
    if (!exists) throw new Error(LINK_TYPE_LABELS[type] + '不存在：' + targetId)
    const key = type + ':' + targetId
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ type, id: targetId, note: text(source.note) })
  }
  return result
}

function linkDisplayOf(type, row) {
  const config = LINK_TARGETS[type]
  const base = {
    type,
    type_label: LINK_TYPE_LABELS[type],
    id: int(row.id),
    status: text(row.status),
    status_label: labelOf(config.statusLabels, row.status),
  }
  if (type === 'change') {
    return {
      ...base,
      code: text(row.number),
      name: text(row.title),
      change_type: text(row.type),
      change_type_label: labelOf(CHANGE_TYPE_LABELS, row.type),
    }
  }
  if (type === 'document') {
    return {
      ...base,
      code: text(row.code),
      name: text(row.name),
      version: text(row.version),
      doc_type: text(row.doc_type),
      doc_type_label: labelOf(DOC_TYPE_LABELS, row.doc_type),
    }
  }
  if (type === 'bom') {
    return { ...base, code: text(row.code), name: text(row.name), version: text(row.version), material_id: row.material_id === null ? null : int(row.material_id) }
  }
  return { ...base, code: text(row.code), name: text(row.name), spec: text(row.spec), unit: text(row.unit) }
}

/** 关联回查：按类型批量取一次主表，再按 links 原顺序回填；被删除的对象直接跳过。 */
function expandLinks(db, links) {
  const grouped = new Map()
  for (const link of links) {
    if (!grouped.has(link.type)) grouped.set(link.type, [])
    grouped.get(link.type).push(link.id)
  }
  const display = new Map()
  for (const [type, ids] of grouped) {
    const placeholders = ids.map(() => '?').join(', ')
    const rows = all(db, 'SELECT * FROM ' + LINK_TARGETS[type].table + ' WHERE id IN (' + placeholders + ')', ids)
    for (const row of rows) display.set(type + ':' + int(row.id), linkDisplayOf(type, row))
  }
  const result = []
  for (const link of links) {
    const item = display.get(link.type + ':' + link.id)
    if (item) result.push({ ...item, note: text(link.note) })
  }
  return result
}

function linkStatsOf(links) {
  const counts = { material: 0, bom: 0, document: 0, change: 0 }
  for (const link of links) counts[link.type] = (counts[link.type] || 0) + 1
  let total = 0
  for (const type of RND_LINK_TYPES) total += counts[type] || 0
  return { link_count: total, link_type_counts: counts }
}

/* 来源销售订单：links_json 保存绑定快照，读取时以主表为准、订单被删时回退快照 */

function sourceLinkOfRow(row) {
  const parsed = parseJson(row && row.links_json, [])
  for (const item of Array.isArray(parsed) ? parsed : []) {
    if (text(item && item.type) !== 'sales_order') continue
    const id = int(item && item.id)
    if (id < 1) continue
    return {
      type: 'sales_order',
      id,
      note: text(item.note),
      number: text(item.number),
      customer: text(item.customer),
      amount: round2(item.amount),
      delivery_date: text(item.delivery_date),
    }
  }
  return null
}

function sourceSnapshotOf(order) {
  return {
    type: 'sales_order',
    id: int(order.id),
    note: '来源销售订单',
    number: text(order.number),
    customer: text(order.customer_name),
    amount: round2(order.total === undefined ? order.amount : order.total),
    delivery_date: text(order.delivery_date),
  }
}

function sourceOrderView(db, project) {
  const snapshot = sourceLinkOfRow(project)
  const rawId = project.sales_order_id === undefined || project.sales_order_id === null ? 0 : int(project.sales_order_id)
  const orderId = rawId > 0 ? rawId : snapshot ? snapshot.id : 0
  if (!orderId) return null
  const row = get(db, `SELECT o.*, c.code AS customer_code, c.name AS customer_name
    FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`, [orderId])
  if (!row) {
    return {
      id: orderId,
      number: snapshot ? snapshot.number : '',
      customer: snapshot ? snapshot.customer : '',
      amount: snapshot ? snapshot.amount : 0,
      total: snapshot ? snapshot.amount : 0,
      delivery_date: snapshot ? snapshot.delivery_date : '',
      status: '',
      status_label: '订单已删除',
      overdue: false,
      closed: false,
      missing: true,
    }
  }
  const status = text(row.status)
  const deliveryDate = text(row.delivery_date)
  return {
    id: int(row.id),
    number: text(row.number),
    customer: text(row.customer_name),
    customer_code: text(row.customer_code),
    salesman: text(row.salesman),
    order_date: text(row.date),
    delivery_date: deliveryDate,
    amount: round2(row.amount),
    tax_amount: round2(row.tax_amount),
    total: round2(row.total),
    status,
    status_label: labelOf(SALES_ORDER_STATUS_LABELS, status),
    overdue: deliveryDate !== '' && deliveryDate < today() && status !== 'closed',
    closed: status === 'closed',
    missing: false,
  }
}

function salesOrderInputOf(input) {
  const raw = input.sales_order_id === undefined ? input.salesOrderId : input.sales_order_id
  if (raw === undefined) return { provided: false, value: '' }
  return { provided: true, value: text(raw) }
}

function allowDuplicateOrderOf(input) {
  const raw = input.allow_duplicate_order === undefined ? input.allowDuplicateOrder : input.allow_duplicate_order
  return raw === true || raw === 1 || raw === '1' || raw === 'true'
}

/** 绑定前校验订单存在与重复占用：默认一张销售订单只对应一个研发项目。 */
function resolveSalesOrderForWrite(db, input, options = {}) {
  const { provided, value } = salesOrderInputOf(input)
  if (!provided) return { provided: false, order: null }
  if (!value) return { provided: true, order: null }
  const orderId = positiveIntOf(value, '销售订单')
  const order = get(db, `SELECT o.*, c.code AS customer_code, c.name AS customer_name
    FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`, [orderId])
  if (!order) throw new Error('销售订单不存在：' + value)
  const projectId = int(options.projectId)
  const existing = get(db, 'SELECT id, number, name FROM rnd_projects WHERE sales_order_id = ? AND id <> ? ORDER BY id LIMIT 1',
    [orderId, projectId])
  if (existing && !options.allowDuplicate) {
    throw new Error('销售订单 ' + text(order.number) + ' 已绑定研发项目 ' + text(existing.number) +
      '（' + text(existing.name) + '）；如需一个订单对应多个研发项目，请显式允许重复绑定。')
  }
  return { provided: true, order }
}

function templateViewOf(db, project) {
  const templateId = project.template_id === undefined || project.template_id === null ? 0 : int(project.template_id)
  if (templateId < 1) return null
  const row = get(db, 'SELECT * FROM rnd_project_templates WHERE id = ?', [templateId])
  if (!row) return { id: templateId, code: '', name: '模板已删除', phase: '', phase_label: '', status: '', task_total: 0, milestone_total: 0, missing: true }
  const tasks = parseJson(row.tasks_json, [])
  const milestones = parseJson(row.milestones_json, [])
  return {
    id: int(row.id),
    code: text(row.code),
    name: text(row.name),
    phase: text(row.phase),
    phase_label: labelOf(PHASE_LABELS, row.phase),
    status: text(row.status),
    task_total: Array.isArray(tasks) ? tasks.length : 0,
    milestone_total: Array.isArray(milestones) ? milestones.length : 0,
    missing: false,
  }
}

function orderRiskFlags(project, source) {
  const projectStatus = text(project.status)
  const openProject = projectStatus !== 'completed' && projectStatus !== 'cancelled'
  if (!openProject || !source || source.missing) return { orderClosed: false, orderOverdue: false }
  return {
    orderClosed: source.status === 'closed',
    orderOverdue: source.status !== 'closed' && text(source.delivery_date) !== '' && text(source.delivery_date) < today(),
  }
}

function orderRiskFlagsOfRow(row) {
  const projectStatus = text(row.status)
  const openProject = projectStatus !== 'completed' && projectStatus !== 'cancelled'
  const orderStatus = text(row.sales_order_status)
  const deliveryDate = text(row.sales_order_delivery_date)
  const linked = row.sales_order_id !== undefined && row.sales_order_id !== null && int(row.sales_order_id) > 0
  return {
    orderClosed: openProject && linked && orderStatus === 'closed',
    orderOverdue: openProject && linked && orderStatus !== 'closed' && deliveryDate !== '' && deliveryDate < today(),
  }
}

/* 流程链路：销售订单 → 研发项目 → 设计输出 → 生产工单 → 销售出库 → 销售发票 */

function flowDocOf(type, row) {
  const status = text(row.status)
  const statusLabels = type === 'sales_order' ? SALES_ORDER_STATUS_LABELS
    : type === 'work_order' ? WORK_ORDER_STATUS_LABELS : POSTED_STATUS_LABELS
  return {
    type,
    type_label: FLOW_DOC_LABELS[type] || type,
    route_type: type,
    route_page: FLOW_DOC_PAGES[type] || '',
    id: int(row.id),
    number: text(row.number),
    status,
    status_label: labelOf(statusLabels, status),
    date: text(row.date),
    amount: round2(row.total === undefined ? row.amount : row.total),
  }
}

/**
 * 关联生产工单：优先取销售订单下推登记的 document_links，再按项目产品或已关联 BOM
 * 的物料补充同物料的工单，保证没有走订单下推的研发试制工单也能进入链路。
 */
function relatedWorkOrdersOf(db, project, source, links) {
  const ids = new Set()
  if (source && !source.missing) {
    for (const row of all(db, "SELECT target_id FROM document_links WHERE source_type = 'sales_order' AND source_id = ? AND target_type = 'work_order'", [int(source.id)])) {
      const id = int(row.target_id)
      if (id > 0) ids.add(id)
    }
  }
  const materialIds = new Set()
  const productId = int(project.product_material_id)
  if (productId > 0) materialIds.add(productId)
  for (const link of links) {
    if (link.type === 'bom' && int(link.material_id) > 0) materialIds.add(int(link.material_id))
  }
  const idList = [...materialIds]
  if (idList.length) {
    const placeholders = idList.map(() => '?').join(', ')
    for (const row of all(db, 'SELECT id FROM work_orders WHERE material_id IN (' + placeholders + ') ORDER BY id DESC LIMIT 20', idList)) {
      ids.add(int(row.id))
    }
  }
  if (!ids.size) return []
  const workOrderIds = [...ids]
  const placeholders = workOrderIds.map(() => '?').join(', ')
  return all(db, 'SELECT id, number, status, date, qty, completed_qty, material_id FROM work_orders WHERE id IN (' + placeholders + ') ORDER BY id', workOrderIds)
}

function stageOf(key, state, detail, docs) {
  return {
    key,
    label: (FLOW_STAGE_DEFS.find((item) => item.key === key) || {}).label || key,
    state,
    state_label: FLOW_STATE_LABELS[state] || state,
    detail,
    docs: Array.isArray(docs) ? docs : [],
    count: Array.isArray(docs) ? docs.length : 0,
  }
}

/** 流程进度：六个阶段按完成数计百分比，阶段状态由单据状态与关联数量规则派生。 */
function buildFlowOf(db, project, source, links, counts) {
  const workOrders = relatedWorkOrdersOf(db, project, source, links)
  const outbounds = source && !source.missing
    ? all(db, 'SELECT id, number, status, date, amount FROM sales_outbounds WHERE order_id = ? ORDER BY id', [int(source.id)])
    : []
  const invoices = source && !source.missing
    ? all(db, 'SELECT id, number, status, date, total AS amount FROM sales_invoices WHERE order_id = ? ORDER BY id', [int(source.id)])
    : []
  const designDocs = links.map((link) => ({
    type: link.type,
    type_label: link.type_label,
    route_type: link.type,
    route_page: FLOW_DOC_PAGES[link.type] || '',
    id: int(link.id),
    number: text(link.code),
    status: text(link.status),
    status_label: text(link.status_label),
    date: '',
    amount: 0,
  }))
  const designTypes = new Set(links.map((link) => link.type))
  const designDone = designTypes.has('bom') && designTypes.has('document') && designTypes.has('change')
  const projectStatus = text(project.status)
  const progress = progressOfCounts(counts)

  let orderState = 'pending'
  let orderDetail = '项目未绑定销售订单'
  if (source) {
    if (source.missing) { orderState = 'warning'; orderDetail = '来源销售订单已删除，仅保留绑定快照' }
    else if (source.status === 'closed') { orderState = 'warning'; orderDetail = source.number + ' · 已关闭' }
    else if (source.status === 'confirmed') { orderState = 'done'; orderDetail = source.number + ' · 客户 ' + (source.customer || '未指定') }
    else { orderState = 'doing'; orderDetail = source.number + ' · ' + source.status_label }
  }
  const projectState = projectStatus === 'completed' ? 'done'
    : projectStatus === 'cancelled' ? 'warning'
      : projectStatus === 'in_progress' || progress > 0 || counts.task_total > 0 ? 'doing' : 'pending'
  const workOrderDone = workOrders.length > 0 && workOrders.every((row) => text(row.status) === 'completed')
  const outboundDone = outbounds.length > 0 && outbounds.every((row) => text(row.status) === 'posted')
  const invoiceDone = invoices.length > 0 && invoices.every((row) => text(row.status) === 'posted')
  const stages = [
    stageOf('sales_order', orderState, orderDetail, source && !source.missing ? [flowDocOf('sales_order', source)] : []),
    stageOf('rnd_project', projectState,
      '进度 ' + progress + '% · 任务 ' + counts.task_done + '/' + counts.task_total + ' · 里程碑 ' + counts.milestone_achieved + '/' + counts.milestone_total,
      [flowDocOf('rnd_project', { id: project.id, number: project.number, status: projectStatus, date: project.start_date, amount: project.budget })]),
    stageOf('design', designDone ? 'done' : designDocs.length ? 'doing' : 'pending',
      'BOM ' + (designTypes.has('bom') ? 1 : 0) + ' · 图文档 ' + (designTypes.has('document') ? 1 : 0) + ' · 变更 ' + (designTypes.has('change') ? 1 : 0),
      designDocs),
    stageOf('work_order', workOrderDone ? 'done' : workOrders.length ? 'doing' : 'pending',
      '工单 ' + workOrders.length + ' 张 · 已完工 ' + workOrders.filter((row) => text(row.status) === 'completed').length + ' 张',
      workOrders.map((row) => flowDocOf('work_order', row))),
    stageOf('sales_outbound', outboundDone ? 'done' : outbounds.length ? 'doing' : 'pending',
      '出库单 ' + outbounds.length + ' 张' + (outbounds.length ? ' · 已过账 ' + outbounds.filter((row) => text(row.status) === 'posted').length + ' 张' : ''),
      outbounds.map((row) => flowDocOf('sales_outbound', row))),
    stageOf('sales_invoice', invoiceDone ? 'done' : invoices.length ? 'doing' : 'pending',
      '发票 ' + invoices.length + ' 张' + (invoices.length ? ' · 已过账 ' + invoices.filter((row) => text(row.status) === 'posted').length + ' 张' : ''),
      invoices.map((row) => flowDocOf('sales_invoice', row))),
  ]
  const completed = stages.filter((stage) => stage.state === 'done').length
  return {
    stages,
    completed_stages: completed,
    total_stages: stages.length,
    progress: stages.length ? round2((completed / stages.length) * 100) : 0,
  }
}

/* 行视图与风险：任务 / 里程碑 / 项目汇总与规则化风险 */

function taskView(row) {
  const status = text(row.status, 'todo')
  const endDate = text(row.end_date)
  return {
    id: int(row.id),
    project_id: int(row.project_id),
    seq: int(row.seq, 1),
    name: text(row.name),
    owner: text(row.owner),
    start_date: text(row.start_date),
    end_date: endDate,
    status,
    status_label: labelOf(TASK_STATUS_LABELS, status),
    progress: round2(row.progress),
    deliverable: text(row.deliverable),
    remark: text(row.remark),
    overdue: status !== 'done' && endDate !== '' && endDate < today(),
  }
}

function milestoneView(row) {
  const status = text(row.status, 'pending')
  const planDate = text(row.plan_date)
  const actualDate = text(row.actual_date)
  const achieved = status === 'achieved'
  return {
    id: int(row.id),
    project_id: int(row.project_id),
    seq: int(row.seq, 1),
    name: text(row.name),
    plan_date: planDate,
    actual_date: achieved ? actualDate : '',
    status,
    status_label: labelOf(MILESTONE_STATUS_LABELS, status),
    gate_role: text(row.gate_role),
    deliverable: text(row.deliverable),
    remark: text(row.remark),
    overdue: !achieved && planDate !== '' && planDate < today(),
    delay_days: achieved && planDate && actualDate ? Math.max(0, daysBetween(planDate, actualDate)) : 0,
  }
}

function countsOfTasks(tasks, milestones) {
  const counts = {
    task_total: tasks.length,
    task_done: 0,
    task_todo: 0,
    task_doing: 0,
    task_blocked: 0,
    task_overdue: 0,
    task_progress: 0,
    milestone_total: milestones.length,
    milestone_achieved: 0,
    milestone_pending: 0,
    milestone_overdue: 0,
  }
  let progressSum = 0
  for (const task of tasks) {
    progressSum += num(task.progress)
    if (task.status === 'done') counts.task_done += 1
    else if (task.status === 'blocked') counts.task_blocked += 1
    else if (task.status === 'doing') counts.task_doing += 1
    else counts.task_todo += 1
    if (task.overdue) counts.task_overdue += 1
  }
  counts.task_progress = tasks.length ? round2(progressSum / tasks.length) : 0
  for (const milestone of milestones) {
    if (milestone.status === 'achieved') counts.milestone_achieved += 1
    else counts.milestone_pending += 1
    if (milestone.overdue) counts.milestone_overdue += 1
  }
  return counts
}

/** 项目进度：有任务按任务平均进度，没有任务时用里程碑达成率，避免空项目永远显示 0%。 */
function progressOfCounts(counts) {
  if (counts.task_total > 0) return counts.task_progress
  if (counts.milestone_total > 0) return round2((counts.milestone_achieved / counts.milestone_total) * 100)
  return 0
}

function risksOf(counts, linkTypes, options = {}) {
  const risks = []
  if (counts.task_overdue > 0) {
    const def = RISK_MAP.overdue_task
    risks.push({ ...def, detail: counts.task_overdue + ' 个任务已过计划完成日期仍未完成' })
  }
  if (counts.milestone_overdue > 0) {
    const def = RISK_MAP.overdue_milestone
    risks.push({ ...def, detail: counts.milestone_overdue + ' 个里程碑已过计划日期仍未达成' })
  }
  if (!linkTypes.has('bom')) risks.push({ ...RISK_MAP.missing_bom, detail: '项目还没有关联 BOM，无法核对产品结构与物料成本' })
  if (!linkTypes.has('document')) risks.push({ ...RISK_MAP.missing_doc, detail: '项目还没有关联图文档，设计输出未纳入项目交付' })
  if (!linkTypes.has('change')) risks.push({ ...RISK_MAP.missing_change, detail: '项目还没有关联工程变更，设计变更影响未纳入跟踪' })
  if (options.orderClosed) risks.push({ ...RISK_MAP.order_closed, detail: '来源销售订单已关闭，研发项目仍未完成或取消' })
  if (options.orderOverdue) risks.push({ ...RISK_MAP.order_overdue, detail: '来源销售订单交期已过，研发项目仍未完成或取消' })
  return risks
}

/** 汇总视图：列表与详情共用，字段口径一致。 */
function summaryView(project, counts) {
  const nextMilestone = counts.next_milestone || null
  return {
    ...counts,
    progress: progressOfCounts(counts),
    next_milestone: nextMilestone,
    days_left: text(project.end_date) ? daysBetween(today(), project.end_date) : null,
  }
}

function warningsOf(project, summary, risks) {
  const warnings = []
  if (!project.product_material_id) warnings.push('项目还没有关联产品物料，交付物候选与产品上下文为空。')
  if (!summary.task_total) warnings.push('项目还没有拆分任务，建议按阶段补充任务、负责人与计划日期。')
  if (!summary.milestone_total) warnings.push('项目还没有设置阶段里程碑，无法跟踪计划与实际达成。')
  if (summary.task_total && summary.task_done < summary.task_total && text(project.status) === 'completed') {
    warnings.push('项目已标记完成，但仍有 ' + (summary.task_total - summary.task_done) + ' 个任务未完成。')
  }
  if (summary.milestone_total && summary.milestone_achieved < summary.milestone_total && text(project.status) === 'completed') {
    warnings.push('项目已标记完成，但仍有 ' + (summary.milestone_total - summary.milestone_achieved) + ' 个里程碑未达成。')
  }
  const endDate = text(project.end_date)
  const status = text(project.status)
  if (endDate && endDate < today() && status !== 'completed' && status !== 'cancelled') {
    warnings.push('计划完成日期 ' + endDate + ' 已过，项目仍未完成。')
  }
  for (const risk of risks) {
    if (risk.code === 'overdue_task' || risk.code === 'overdue_milestone' ||
      risk.code === 'order_closed' || risk.code === 'order_overdue') {
      warnings.push(risk.detail + '。')
    }
  }
  return warnings
}

/** 列表行：聚合计数来自 SQL，关联只统计类型数量；risk_codes 供列表快速筛选展示。 */
function projectListRow(row, links, counts) {
  const linkTypes = new Set(links.map((link) => link.type))
  const risks = risksOf(counts, linkTypes, orderRiskFlagsOfRow(row))
  const summary = summaryView(row, counts)
  const salesOrderId = row.sales_order_id === undefined || row.sales_order_id === null ? null : int(row.sales_order_id)
  return {
    id: int(row.id),
    number: text(row.number),
    name: text(row.name),
    owner: text(row.owner),
    status: text(row.status),
    status_label: labelOf(PROJECT_STATUS_LABELS, row.status),
    phase: text(row.phase),
    phase_label: labelOf(PHASE_LABELS, row.phase),
    start_date: text(row.start_date),
    end_date: text(row.end_date),
    budget: round2(row.budget),
    description: text(row.description),
    product_material_id: row.product_material_id === null ? null : int(row.product_material_id),
    product_code: text(row.product_code),
    product_name: text(row.product_name),
    product_spec: text(row.product_spec),
    product_unit: text(row.product_unit),
    template_id: row.template_id === undefined || row.template_id === null ? null : int(row.template_id),
    template_code: text(row.template_code),
    template_name: text(row.template_name),
    sales_order_id: salesOrderId,
    sales_order_number: text(row.sales_order_number),
    sales_order_customer: text(row.sales_order_customer),
    sales_order_status: text(row.sales_order_status),
    sales_order_status_label: labelOf(SALES_ORDER_STATUS_LABELS, row.sales_order_status),
    sales_order_delivery_date: text(row.sales_order_delivery_date),
    sales_order_amount: round2(row.sales_order_total),
    task_total: counts.task_total,
    task_done: counts.task_done,
    task_overdue: counts.task_overdue,
    milestone_total: counts.milestone_total,
    milestone_achieved: counts.milestone_achieved,
    milestone_overdue: counts.milestone_overdue,
    progress: summary.progress,
    ...linkStatsOf(links),
    risks,
    risk_codes: risks.map((risk) => risk.code),
    has_risk: risks.length > 0,
    created_at: text(row.created_at),
    updated_at: text(row.updated_at),
  }
}

function taskCountsFromRow(row) {
  return {
    task_total: int(row.task_total),
    task_done: int(row.task_done),
    task_todo: 0,
    task_doing: 0,
    task_blocked: 0,
    task_overdue: int(row.task_overdue),
    task_progress: round2(row.task_progress),
    milestone_total: int(row.milestone_total),
    milestone_achieved: int(row.milestone_achieved),
    milestone_pending: 0,
    milestone_overdue: int(row.milestone_overdue),
  }
}

/* 查询：项目列表、汇总、负责人候选与项目详情 */

export function listProjects(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const clauses = []
  const params = []
  const status = text(input.status)
  if (status) {
    if (!RND_PROJECT_STATUSES.includes(status)) throw new Error('项目状态不合法：' + status)
    clauses.push('p.status = ?')
    params.push(status)
  }
  const phase = text(input.phase)
  if (phase) {
    if (!RND_PROJECT_PHASES.includes(phase)) throw new Error('项目阶段不合法：' + phase)
    clauses.push('p.phase = ?')
    params.push(phase)
  }
  const owner = text(input.owner)
  if (owner) {
    clauses.push('p.owner = ?')
    params.push(owner)
  }
  const keyword = text(input.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(p.number LIKE ? OR p.name LIKE ? OR p.owner LIKE ? OR p.description LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    params.push(like, like, like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(200, Math.max(1, int(input.pageSize, 20)))
  const day = today()
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM rnd_projects p LEFT JOIN materials m ON m.id = p.product_material_id' + where, params)
  const rows = all(db, `SELECT p.*, m.code AS product_code, m.name AS product_name,
      m.spec AS product_spec, m.unit AS product_unit,
      o.number AS sales_order_number, o.status AS sales_order_status,
      o.delivery_date AS sales_order_delivery_date, o.total AS sales_order_total,
      c.name AS sales_order_customer,
      tp.code AS template_code, tp.name AS template_name,
      (SELECT COUNT(*) FROM rnd_project_tasks t WHERE t.project_id = p.id) AS task_total,
      (SELECT COUNT(*) FROM rnd_project_tasks t WHERE t.project_id = p.id AND t.status = 'done') AS task_done,
      (SELECT COALESCE(AVG(t.progress), 0) FROM rnd_project_tasks t WHERE t.project_id = p.id) AS task_progress,
      (SELECT COUNT(*) FROM rnd_project_tasks t WHERE t.project_id = p.id
        AND t.status <> 'done' AND t.end_date <> '' AND t.end_date < ?) AS task_overdue,
      (SELECT COUNT(*) FROM rnd_project_milestones ms WHERE ms.project_id = p.id) AS milestone_total,
      (SELECT COUNT(*) FROM rnd_project_milestones ms WHERE ms.project_id = p.id AND ms.status = 'achieved') AS milestone_achieved,
      (SELECT COUNT(*) FROM rnd_project_milestones ms WHERE ms.project_id = p.id
        AND ms.status <> 'achieved' AND ms.plan_date <> '' AND ms.plan_date < ?) AS milestone_overdue
    FROM rnd_projects p LEFT JOIN materials m ON m.id = p.product_material_id
    LEFT JOIN sales_orders o ON o.id = p.sales_order_id
    LEFT JOIN customers c ON c.id = o.customer_id
    LEFT JOIN rnd_project_templates tp ON tp.id = p.template_id` + where +
    ' ORDER BY p.updated_at DESC, p.id DESC LIMIT ? OFFSET ?', [day, day, ...params, pageSize, (page - 1) * pageSize])
  const listRows = rows.map((row) => projectListRow(row, linksOfRow(row), taskCountsFromRow(row)))
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'planning' THEN 1 ELSE 0 END), 0) AS planning,
      COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress,
      COALESCE(SUM(CASE WHEN status = 'paused' THEN 1 ELSE 0 END), 0) AS paused,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed,
      COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled,
      COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN budget ELSE 0 END), 0) AS budget_total
    FROM rnd_projects`)
  const overdueRow = get(db, `SELECT COUNT(*) AS n FROM rnd_projects p
    WHERE EXISTS (SELECT 1 FROM rnd_project_tasks t WHERE t.project_id = p.id
        AND t.status <> 'done' AND t.end_date <> '' AND t.end_date < ?)
      OR EXISTS (SELECT 1 FROM rnd_project_milestones ms WHERE ms.project_id = p.id
        AND ms.status <> 'achieved' AND ms.plan_date <> '' AND ms.plan_date < ?)`, [day, day])
  const monthRow = get(db, 'SELECT COUNT(*) AS n FROM rnd_project_milestones WHERE substr(plan_date, 1, 7) = ?', [currentPeriod()])
  const total = totalRow ? int(totalRow.n) : 0
  const completed = summaryRow ? int(summaryRow.completed) : 0
  return {
    rows: listRows,
    total,
    page,
    pageSize,
    summary: {
      total,
      planning: summaryRow ? int(summaryRow.planning) : 0,
      in_progress: summaryRow ? int(summaryRow.in_progress) : 0,
      paused: summaryRow ? int(summaryRow.paused) : 0,
      completed,
      cancelled: summaryRow ? int(summaryRow.cancelled) : 0,
      completion_rate: total ? round2(completed / total) : 0,
      budget_total: summaryRow ? round2(summaryRow.budget_total) : 0,
      overdue_projects: overdueRow ? int(overdueRow.n) : 0,
      milestones_this_month: monthRow ? int(monthRow.n) : 0,
    },
  }
}

/** 负责人下拉候选：项目主档与任务上出现过的负责人，去重后按拼音顺序返回。 */
export function listRndOwners(db) {
  const rows = all(db, `SELECT DISTINCT owner FROM (
      SELECT owner FROM rnd_projects WHERE owner <> ''
      UNION SELECT owner FROM rnd_project_tasks WHERE owner <> ''
    ) ORDER BY owner`)
  return rows.map((row) => text(row.owner))
}

function candidatesOf(db, project) {
  const materialId = int(project.product_material_id)
  const scoped = materialId > 0
  const boms = all(db, `SELECT b.id, b.code, b.name, b.version, b.status, b.material_id,
      m.code AS material_code, m.name AS material_name
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id` +
    (scoped ? ' WHERE b.material_id = ?' : '') + ' ORDER BY b.id DESC LIMIT 100', scoped ? [materialId] : [])
  const documents = all(db, `SELECT d.id, d.code, d.name, d.doc_type, d.version, d.status, d.material_id,
      m.code AS material_code, m.name AS material_name
    FROM plm_documents d LEFT JOIN materials m ON m.id = d.material_id` +
    (scoped ? ' WHERE d.material_id = ?' : '') + ' ORDER BY d.id DESC LIMIT 100', scoped ? [materialId] : [])
  const changes = all(db, `SELECT c.id, c.number, c.title, c.type, c.status, c.material_id,
      m.code AS material_code, m.name AS material_name
    FROM engineering_changes c LEFT JOIN materials m ON m.id = c.material_id` +
    (scoped ? ' WHERE c.material_id = ?' : '') + ' ORDER BY c.id DESC LIMIT 100', scoped ? [materialId] : [])
  return {
    scoped_by_product: scoped,
    boms: boms.map((row) => ({
      ...row,
      status_label: labelOf(BOM_STATUS_LABELS, row.status),
    })),
    documents: documents.map((row) => ({
      ...row,
      status_label: labelOf(DOC_STATUS_LABELS, row.status),
      doc_type_label: labelOf(DOC_TYPE_LABELS, row.doc_type),
    })),
    changes: changes.map((row) => ({
      ...row,
      status_label: labelOf(CHANGE_STATUS_LABELS, row.status),
      type_label: labelOf(CHANGE_TYPE_LABELS, row.type),
    })),
  }
}

export function getProject(db, idInput) {
  const project = mustProject(db, idInput)
  const links = linksOfRow(project)
  const expandedLinks = expandLinks(db, links)
  const tasks = all(db, 'SELECT * FROM rnd_project_tasks WHERE project_id = ? ORDER BY seq, id', [int(project.id)]).map(taskView)
  const milestones = all(db, 'SELECT * FROM rnd_project_milestones WHERE project_id = ? ORDER BY seq, id', [int(project.id)]).map(milestoneView)
  const counts = countsOfTasks(tasks, milestones)
  // 下一个待达成里程碑：优先取今天及以后最近的一条，全都过期时退回最早一条
  const nextMilestone = milestones.find((item) => item.status !== 'achieved' && item.plan_date >= today()) ||
    milestones.find((item) => item.status !== 'achieved') || null
  const summary = summaryView(project, { ...counts, next_milestone: nextMilestone })
  const linkTypes = new Set(links.map((link) => link.type))
  const source = sourceOrderView(db, project)
  const risks = risksOf(counts, linkTypes, orderRiskFlags(project, source))
  const row = projectListRow(project, links, counts)
  row.links = expandedLinks
  row.source = source
  row.template = templateViewOf(db, project)
  row.flow = buildFlowOf(db, project, source, expandedLinks, counts)
  row.risks = risks
  row.risk_codes = risks.map((risk) => risk.code)
  row.has_risk = risks.length > 0
  return {
    row,
    tasks,
    milestones,
    summary,
    risks,
    source,
    flow: row.flow,
    template: row.template,
    warnings: warningsOf(project, summary, risks),
    candidates: candidatesOf(db, project),
  }
}

/* 项目写操作：新建、局部更新与级联删除 */

/**
 * 按模板生成任务与里程碑：任务从项目计划开始日期起按工期顺序排期，
 * 里程碑按相对开始日期的天数排期；模板只提供默认值，生成后仍可逐条调整。
 */
function applyTemplateToProject(db, projectId, template, startDateInput) {
  const tasks = Array.isArray(template.tasks) ? template.tasks : []
  const milestones = Array.isArray(template.milestones) ? template.milestones : []
  const baseline = text(startDateInput) || today()
  let cursor = baseline
  let taskSeq = 0
  for (const task of tasks) {
    const name = text(task.name)
    if (!name) continue
    taskSeq += 1
    const duration = Math.max(1, int(task.duration_days, 1))
    const endDate = addDays(cursor, duration - 1)
    run(db, `INSERT INTO rnd_project_tasks (project_id, seq, name, owner, start_date, end_date, status, progress, deliverable, remark)
      VALUES (?, ?, ?, ?, ?, ?, 'todo', 0, ?, ?)`, [
      int(projectId), taskSeq, name, text(task.owner), cursor, endDate,
      text(task.deliverable), '由研发项目模板生成',
    ])
    cursor = addDays(endDate, 1)
  }
  let milestoneSeq = 0
  for (const milestone of milestones) {
    const name = text(milestone.name)
    if (!name) continue
    milestoneSeq += 1
    const planDate = addDays(baseline, Math.max(0, int(milestone.offset_days, 0)))
    run(db, `INSERT INTO rnd_project_milestones (project_id, seq, name, plan_date, actual_date, status, gate_role, deliverable, remark)
      VALUES (?, ?, ?, ?, NULL, 'pending', ?, ?, ?)`, [
      int(projectId), milestoneSeq, name, planDate, text(milestone.gate),
      text(milestone.deliverable), '由研发项目模板生成',
    ])
  }
  return { tasks: taskSeq, milestones: milestoneSeq }
}

export function createProject(db, body, actor) {
  const input = body && typeof body === 'object' ? body : {}
  const name = text(input.name)
  if (!name) throw new Error('请填写项目名称。')
  const templateRaw = input.template_id === undefined ? input.templateId : input.template_id
  const templateId = text(templateRaw)
  const template = templateId ? getTemplateForApply(db, templateId) : null
  const status = projectStatusOf(input.status, 'planning')
  const phase = template ? phaseOf(input.phase, template.phase) : phaseOf(input.phase, 'concept')
  const owner = text(input.owner) || actorNameOf(actor)
  const startDate = dateOf(input.start_date, '计划开始日期')
  const endDate = dateOf(input.end_date, '计划完成日期')
  if (startDate && endDate && endDate < startDate) throw new Error('计划完成日期不能早于计划开始日期。')
  const budget = round2(num(input.budget))
  if (budget < 0) throw new Error('项目预算不能为负数。')
  let productMaterialId = null
  const productRaw = text(input.product_material_id)
  if (productRaw) {
    productMaterialId = positiveIntOf(productRaw, '产品物料')
    const material = get(db, 'SELECT id FROM materials WHERE id = ?', [productMaterialId])
    if (!material) throw new Error('产品物料不存在：' + productRaw)
  }
  const manualLinks = normalizeLinks(db, input.links)
  const sales = resolveSalesOrderForWrite(db, input, { projectId: 0, allowDuplicate: allowDuplicateOrderOf(input) })
  const sourceLink = sales.order ? sourceSnapshotOf(sales.order) : null
  const links = sourceLink ? [sourceLink, ...manualLinks] : manualLinks
  const number = nextDocumentNumber(db, 'rnd_projects', 'RD', periodOfDate(startDate || today()))
  const stamp = nowStamp()
  const projectId = transaction(db, () => {
    const result = run(db, `INSERT INTO rnd_projects (number, name, product_material_id, owner, status, phase,
        start_date, end_date, budget, description, links_json, template_id, sales_order_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      number, name, productMaterialId, owner, status, phase,
      startDate, endDate, budget, text(input.description), JSON.stringify(links),
      template ? int(template.id) : null, sales.order ? int(sales.order.id) : null, stamp, stamp,
    ])
    const id = Number(result.lastInsertRowid)
    if (template) applyTemplateToProject(db, id, template, startDate)
    return id
  })
  return getProject(db, projectId)
}

/** 局部更新：只处理传入字段，关联数组整体替换；跨字段校验按合并后的结果判断。 */
export function saveProject(db, idInput, body) {
  const project = mustProject(db, idInput)
  const input = body && typeof body === 'object' ? body : {}
  const patch = {}
  if (input.name !== undefined) {
    const name = text(input.name)
    if (!name) throw new Error('请填写项目名称。')
    patch.name = name
  }
  if (input.status !== undefined) patch.status = projectStatusOf(input.status, text(project.status))
  if (input.phase !== undefined) patch.phase = phaseOf(input.phase, text(project.phase))
  if (input.owner !== undefined) patch.owner = text(input.owner)
  if (input.description !== undefined) patch.description = text(input.description)
  if (input.budget !== undefined) {
    const budget = round2(num(input.budget))
    if (budget < 0) throw new Error('项目预算不能为负数。')
    patch.budget = budget
  }
  if (input.start_date !== undefined) patch.start_date = dateOf(input.start_date, '计划开始日期')
  if (input.end_date !== undefined) patch.end_date = dateOf(input.end_date, '计划完成日期')
  const nextStart = patch.start_date === undefined ? text(project.start_date) : patch.start_date
  const nextEnd = patch.end_date === undefined ? text(project.end_date) : patch.end_date
  if (nextStart && nextEnd && nextEnd < nextStart) throw new Error('计划完成日期不能早于计划开始日期。')
  if (input.product_material_id !== undefined) {
    const productRaw = text(input.product_material_id)
    if (!productRaw) {
      patch.product_material_id = null
    } else {
      const materialId = positiveIntOf(productRaw, '产品物料')
      const material = get(db, 'SELECT id FROM materials WHERE id = ?', [materialId])
      if (!material) throw new Error('产品物料不存在：' + productRaw)
      patch.product_material_id = materialId
    }
  }
  const manualLinks = input.links !== undefined ? normalizeLinks(db, input.links) : null
  const sales = resolveSalesOrderForWrite(db, input, {
    projectId: int(project.id),
    allowDuplicate: allowDuplicateOrderOf(input),
  })
  const currentSource = sourceLinkOfRow(project)
  const nextSource = sales.provided ? (sales.order ? sourceSnapshotOf(sales.order) : null) : currentSource
  // 手工交付物关联与来源订单快照共用 links_json：只改其一时保留另一部分
  if (manualLinks !== null || sales.provided) {
    const manual = manualLinks !== null ? manualLinks : linksOfRow(project)
    patch.links_json = JSON.stringify(nextSource ? [nextSource, ...manual] : manual)
  }
  if (sales.provided) patch.sales_order_id = sales.order ? int(sales.order.id) : null
  patch.updated_at = nowStamp()
  const columns = Object.keys(patch)
  run(db, 'UPDATE rnd_projects SET ' + columns.map((column) => column + ' = ?').join(', ') + ' WHERE id = ?',
    [...columns.map((column) => patch[column]), int(project.id)])
  return getProject(db, project.id)
}

export function deleteProject(db, idInput) {
  const project = mustProject(db, idInput)
  const projectId = int(project.id)
  const result = transaction(db, () => {
    const tasks = get(db, 'SELECT COUNT(*) AS n FROM rnd_project_tasks WHERE project_id = ?', [projectId])
    const milestones = get(db, 'SELECT COUNT(*) AS n FROM rnd_project_milestones WHERE project_id = ?', [projectId])
    run(db, 'DELETE FROM rnd_project_tasks WHERE project_id = ?', [projectId])
    run(db, 'DELETE FROM rnd_project_milestones WHERE project_id = ?', [projectId])
    run(db, 'DELETE FROM rnd_projects WHERE id = ?', [projectId])
    return { tasks: tasks ? int(tasks.n) : 0, milestones: milestones ? int(milestones.n) : 0 }
  })
  return {
    id: projectId,
    number: text(project.number),
    name: text(project.name),
    tasks_removed: result.tasks,
    milestones_removed: result.milestones,
  }
}

/* 任务：新建、更新、删除 */

function taskById(db, idInput) {
  const row = mustTask(db, idInput)
  return { row: taskView(row), project_id: int(row.project_id) }
}

export function createTask(db, projectIdInput, body) {
  const project = mustProject(db, projectIdInput)
  const input = body && typeof body === 'object' ? body : {}
  const name = text(input.name)
  if (!name) throw new Error('请填写任务名称。')
  const owner = text(input.owner)
  const startDate = dateOf(input.start_date, '任务开始日期')
  const endDate = dateOf(input.end_date, '任务完成日期')
  if (startDate && endDate && endDate < startDate) throw new Error('任务完成日期不能早于开始日期。')
  const state = taskStateOf(taskStatusOf(input.status, 'todo'), progressOf(input.progress))
  const seqRow = get(db, 'SELECT COALESCE(MAX(seq), 0) AS n FROM rnd_project_tasks WHERE project_id = ?', [int(project.id)])
  const seq = input.seq === undefined ? int(seqRow ? seqRow.n : 0) + 1 : positiveIntOf(input.seq, '任务序号')
  const inserted = run(db, `INSERT INTO rnd_project_tasks (project_id, seq, name, owner, start_date, end_date, status, progress, deliverable, remark)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    int(project.id), seq, name, owner, startDate, endDate, state.status, state.progress,
    text(input.deliverable), text(input.remark),
  ])
  touchProject(db, project.id)
  const created = taskRowOf(db, inserted.lastInsertRowid)
  return { row: taskView(created), project_id: int(project.id) }
}

export function updateTask(db, taskIdInput, body) {
  const task = mustTask(db, taskIdInput)
  const input = body && typeof body === 'object' ? body : {}
  const patch = {}
  if (input.name !== undefined) {
    const name = text(input.name)
    if (!name) throw new Error('请填写任务名称。')
    patch.name = name
  }
  if (input.owner !== undefined) patch.owner = text(input.owner)
  if (input.deliverable !== undefined) patch.deliverable = text(input.deliverable)
  if (input.remark !== undefined) patch.remark = text(input.remark)
  if (input.seq !== undefined) patch.seq = positiveIntOf(input.seq, '任务序号')
  if (input.start_date !== undefined) patch.start_date = dateOf(input.start_date, '任务开始日期')
  if (input.end_date !== undefined) patch.end_date = dateOf(input.end_date, '任务完成日期')
  const startDate = patch.start_date === undefined ? text(task.start_date) : patch.start_date
  const endDate = patch.end_date === undefined ? text(task.end_date) : patch.end_date
  if (startDate && endDate && endDate < startDate) throw new Error('任务完成日期不能早于开始日期。')
  if (input.status !== undefined || input.progress !== undefined) {
    const status = input.status === undefined ? text(task.status, 'todo') : taskStatusOf(input.status, text(task.status, 'todo'))
    const progress = input.progress === undefined ? round2(task.progress) : progressOf(input.progress)
    const state = taskStateOf(status, progress)
    patch.status = state.status
    patch.progress = state.progress
  }
  if (Object.keys(patch).length) {
    const columns = Object.keys(patch)
    run(db, 'UPDATE rnd_project_tasks SET ' + columns.map((column) => column + ' = ?').join(', ') + ' WHERE id = ?',
      [...columns.map((column) => patch[column]), int(task.id)])
    touchProject(db, task.project_id)
  }
  return taskById(db, task.id)
}

export function deleteTask(db, taskIdInput) {
  const task = mustTask(db, taskIdInput)
  run(db, 'DELETE FROM rnd_project_tasks WHERE id = ?', [int(task.id)])
  touchProject(db, task.project_id)
  return { id: int(task.id), project_id: int(task.project_id), name: text(task.name) }
}

/* 里程碑：新建、更新、删除与达成 */

export function createMilestone(db, projectIdInput, body) {
  const project = mustProject(db, projectIdInput)
  const input = body && typeof body === 'object' ? body : {}
  const name = text(input.name)
  if (!name) throw new Error('请填写里程碑名称。')
  const planDate = requiredDateOf(input.plan_date, '里程碑计划日期')
  let status = milestoneStatusOf(input.status, 'pending')
  let actualDate = dateOf(input.actual_date, '里程碑实际日期')
  if (status === 'achieved') {
    if (!actualDate) actualDate = today()
  } else {
    actualDate = ''
  }
  const seqRow = get(db, 'SELECT COALESCE(MAX(seq), 0) AS n FROM rnd_project_milestones WHERE project_id = ?', [int(project.id)])
  const seq = input.seq === undefined ? int(seqRow ? seqRow.n : 0) + 1 : positiveIntOf(input.seq, '里程碑序号')
  const inserted = run(db, `INSERT INTO rnd_project_milestones (project_id, seq, name, plan_date, actual_date, status, gate_role, deliverable, remark)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    int(project.id), seq, name, planDate, actualDate || null, status,
    text(input.gate_role), text(input.deliverable), text(input.remark),
  ])
  touchProject(db, project.id)
  const created = milestoneRowOf(db, inserted.lastInsertRowid)
  return { row: milestoneView(created), project_id: int(project.id) }
}

export function updateMilestone(db, milestoneIdInput, body) {
  const milestone = mustMilestone(db, milestoneIdInput)
  const input = body && typeof body === 'object' ? body : {}
  const patch = {}
  if (input.name !== undefined) {
    const name = text(input.name)
    if (!name) throw new Error('请填写里程碑名称。')
    patch.name = name
  }
  if (input.plan_date !== undefined) patch.plan_date = requiredDateOf(input.plan_date, '里程碑计划日期')
  if (input.gate_role !== undefined) patch.gate_role = text(input.gate_role)
  if (input.deliverable !== undefined) patch.deliverable = text(input.deliverable)
  if (input.remark !== undefined) patch.remark = text(input.remark)
  if (input.seq !== undefined) patch.seq = positiveIntOf(input.seq, '里程碑序号')
  if (input.status !== undefined || input.actual_date !== undefined) {
    const status = input.status === undefined
      ? milestoneStatusOf(text(milestone.status, 'pending'))
      : milestoneStatusOf(input.status, text(milestone.status, 'pending'))
    let actualDate = input.actual_date === undefined
      ? text(milestone.actual_date)
      : dateOf(input.actual_date, '里程碑实际日期')
    if (status === 'achieved') {
      if (!actualDate) actualDate = today()
    } else {
      actualDate = ''
    }
    patch.status = status
    patch.actual_date = actualDate || null
  }
  if (Object.keys(patch).length) {
    const columns = Object.keys(patch)
    run(db, 'UPDATE rnd_project_milestones SET ' + columns.map((column) => column + ' = ?').join(', ') + ' WHERE id = ?',
      [...columns.map((column) => patch[column]), int(milestone.id)])
    touchProject(db, milestone.project_id)
  }
  const updated = milestoneRowOf(db, milestone.id)
  return { row: milestoneView(updated), project_id: int(milestone.project_id) }
}

export function deleteMilestone(db, milestoneIdInput) {
  const milestone = mustMilestone(db, milestoneIdInput)
  run(db, 'DELETE FROM rnd_project_milestones WHERE id = ?', [int(milestone.id)])
  touchProject(db, milestone.project_id)
  return { id: int(milestone.id), project_id: int(milestone.project_id), name: text(milestone.name) }
}

/** 里程碑达成：记录实际达成日期（默认今天），已达成的不允许重复确认，避免误改历史。 */
export function completeMilestone(db, milestoneIdInput, body) {
  const milestone = mustMilestone(db, milestoneIdInput)
  if (text(milestone.status) === 'achieved') {
    throw new Error('里程碑已达成：' + text(milestone.name) + '；如需修正实际日期请直接编辑里程碑。')
  }
  const input = body && typeof body === 'object' ? body : {}
  const actualDate = input.actual_date === undefined ? today() : requiredDateOf(input.actual_date, '里程碑实际日期')
  run(db, "UPDATE rnd_project_milestones SET status = 'achieved', actual_date = ? WHERE id = ?", [actualDate, int(milestone.id)])
  touchProject(db, milestone.project_id)
  const updated = milestoneRowOf(db, milestone.id)
  return { row: milestoneView(updated), project_id: int(milestone.project_id) }
}
