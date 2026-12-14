/**
 * 轻审批流服务：通用单据人工审批。
 *
 * 审批申请独立成表；销售订单与采购订单只联动 approval_status 列（待审批/已通过/已驳回/已撤销），
 * 订单确认、关闭、付款过账等业务状态推进仍由各自服务校验，审批结论只作为进入下一环节的凭据。
 *
 * 审批按单据类型读取设置里的审批流程：流程启用时按节点快照逐级审批，最后一个节点通过才算通过；
 * 没有流程或流程未启用时保持旧单节点行为。审批角色只允许具备业务写权限的角色；除系统管理员外，
 * 申请人不能审批自己的单据，以保证职责分离（系统管理员可审批任意待审批申请，包括本人提交的
 * 申请，避免管理员提交审核后无人可批而卡在审批中心）；权限路径校验在路由器，审批角色与自审限制在本服务内再校验。
 *
 * 单据联动：销售订单、采购订单、销售报价单、销售合同、销售价格政策、采购价格政策与委外订单
 * 只写 approval_status；采购申请（SQ）把最终结论回写 purchase_requisitions 的
 * status / approved_by / approved_at / rejected_reason，只接受已提交的申请回写，已批准 /
 * 已驳回 / 已转单 / 已作废不会被审批结论覆盖；撤销审批保持已提交状态，便于重新发起。
 * 工程变更（ECN / ECO）把最终结论回写 engineering_changes 的 status / reviewer / reviewed_at /
 * review_comment，只接受审批中的变更回写，已应用与已取消的变更不会被审批结论覆盖；
 * 撤销审批把审批中的变更退回草稿，便于修改后重新发起。
 *
 * 统一审批覆盖的 5 类单据在发起时校验业务状态（报价 / 合同 / 委外只接受草稿，价格政策不限
 * 启用状态）并把 approval_status 置为 pending；通过 / 驳回 / 撤销回写前再校验业务状态仍是
 * 发起时的前置状态，已被确认、激活、下达或作废的单据拒绝回写（400），避免审批结论覆盖
 * 已落地的业务状态。智能预审由 approval-flows.js 的异步 runAiPrecheck 完成（规则 + 大模型）。
 */
import {
  all, bool, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import {
  APPROVAL_DOC_TYPES, APPROVER_ROLES, aiPrecheckStatusLabel, approvalDocTypeLabel, approverRoleLabel,
  enabledFlowOf, nodeAssigneeLabel, rulePrecheckOf, runAiPrecheck,
} from './approval-flows.js'
import { notifyRoles } from './notifications.js'

export { APPROVAL_DOC_TYPES, APPROVER_ROLES, approvalDocTypeLabel, approverRoleLabel } from './approval-flows.js'

export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'cancelled']

/**
 * 审批申请联动的业务单据类型：label 用于报错与提示，link 决定回写口径。
 * order 联动订单 approval_status 列，approval_status 联动其余单据的 approval_status 列并校验
 * 业务状态前置条件，采购申请与工程变更联动各自的状态机与审批人字段。
 */
const DOC_TYPES = {
  sales_order: { table: 'sales_orders', label: '销售订单', link: 'order' },
  purchase_order: { table: 'purchase_orders', label: '采购订单', link: 'order' },
  purchase_requisition: { table: 'purchase_requisitions', label: '采购申请', link: 'requisition' },
  engineering_change: { table: 'engineering_changes', label: '工程变更', link: 'engineering_change' },
  sales_quotation: { table: 'sales_quotations', label: '销售报价单', link: 'approval_status' },
  sales_contract: { table: 'sales_contracts', label: '销售合同', link: 'approval_status' },
  sales_price_policy: { table: 'sales_prices', label: '销售价格政策', link: 'approval_status' },
  purchase_price_policy: { table: 'purchase_prices', label: '采购价格政策', link: 'approval_status' },
  subcontract_order: { table: 'subcontract_orders', label: '委外订单', link: 'approval_status' },
}

const ORDER_APPROVAL_STATUSES = ['none', 'pending', 'approved', 'rejected', 'cancelled']

const ORDER_APPROVAL_STATUS_LABELS = {
  none: '未提交审核',
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  cancelled: '已撤销',
}

/**
 * approval_status 类单据的业务状态前置条件：回写审批结论时业务仍须处于这个状态。
 * 报价 / 合同 / 委外只在草稿阶段发起与回写；价格政策没有状态机，启用状态不限制回写。
 */
const APPROVAL_STATUS_GUARDS = {
  sales_quotation: {
    statusColumn: 'status',
    allowed: ['draft'],
    labels: { draft: '草稿', confirmed: '已确认', converted: '已转单', cancelled: '已作废' },
    hint: '只有草稿状态的销售报价单可以发起或回写审批（确认报价前需审批通过）。',
  },
  sales_contract: {
    statusColumn: 'status',
    allowed: ['draft'],
    labels: { draft: '草稿', active: '执行中', completed: '已完成', terminated: '已终止' },
    hint: '只有草稿状态的销售合同可以发起或回写审批（激活合同前需审批通过）。',
  },
  subcontract_order: {
    statusColumn: 'status',
    allowed: ['draft'],
    labels: {
      draft: '草稿', released: '已下达', in_progress: '进行中', completed: '已完工',
      closed: '已关闭', cancelled: '已作废',
    },
    hint: '只有草稿状态的委外订单可以发起或回写审批（下达委外前需审批通过）。',
  },
  sales_price_policy: {
    statusColumn: 'status',
    allowed: ['active', 'inactive'],
    labels: { active: '启用', inactive: '停用' },
    hint: '价格政策已不存在或状态不合法，不能回写审批结论。',
  },
  purchase_price_policy: {
    statusColumn: 'status',
    allowed: ['active', 'inactive'],
    labels: { active: '启用', inactive: '停用' },
    hint: '价格政策已不存在或状态不合法，不能回写审批结论。',
  },
}

const REQUISITION_STATUS_LABELS = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已审批',
  rejected: '已驳回',
  converted: '已转单',
  cancelled: '已作废',
}

const ENGINEERING_CHANGE_STATUS_LABELS = {
  draft: '草稿',
  reviewing: '审批中',
  approved: '已批准',
  rejected: '已驳回',
  applied: '已应用',
  cancelled: '已取消',
}

const STATUS_LABELS = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  cancelled: '已撤销',
}

const ACTION_LABELS = {
  create: '提交申请',
  approve: '审批通过',
  reject: '驳回申请',
  cancel: '撤销申请',
}

const NODE_STATUS_LABELS = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
}

export function approvalStatusLabel(status) {
  return STATUS_LABELS[text(status)] || text(status)
}

function labelOf(map, key) {
  return map[text(key)] || text(key)
}

/** 操作员姓名按账号优先：展示当前操作员的中文名，没有用户时退回系统管理员。 */
function actorName(actor) {
  const source = actor && typeof actor === 'object' ? actor : {}
  return text(source.display_name, text(source.username, '系统'))
}

function actorRole(actor) {
  const source = actor && typeof actor === 'object' ? actor : {}
  return text(source.role, 'viewer')
}

function isSamePerson(nameInput, actor) {
  const target = text(nameInput)
  if (!target) return false
  const source = actor && typeof actor === 'object' ? actor : {}
  return [text(source.display_name), text(source.username)].filter(Boolean).includes(target)
}

function parseJson(value, fallback) {
  try {
    const parsed = JSON.parse(text(value, 'null'))
    return parsed === null || parsed === undefined ? fallback : parsed
  } catch {
    return fallback
  }
}

/** 读取申请里的节点快照；旧单节点申请没有快照，返回空数组由 approver_role 兜底。 */
function nodesOf(row) {
  const list = parseJson(row && row.nodes_json, [])
  if (!Array.isArray(list)) return []
  return list.map((node, index) => {
    const source = node && typeof node === 'object' ? node : {}
    return {
      index: index + 1,
      label: text(source.label, text(source.name)),
      role: text(source.role),
      user_id: int(source.user_id) || null,
      status: text(source.status, 'pending'),
      approved_by: text(source.approved_by),
      approved_at: text(source.approved_at),
    }
  })
}

function currentNodeIndex(row, count) {
  const index = int(row && row.current_node_index, 0)
  return Math.min(Math.max(index, 0), Math.max(count - 1, 0))
}

/** 当前节点：节点快照优先，旧单节点申请退回申请表的 assigned / approver_role。 */
function currentNodeOf(db, row) {
  const nodes = nodesOf(row)
  if (!nodes.length) {
    const role = text(row.assigned_role, text(row.approver_role))
    return {
      index: 1,
      label: '',
      role,
      user_id: int(row.assigned_user_id) || null,
      status: 'pending',
      assignee_label: nodeAssigneeLabel(db, { role, user_id: int(row.assigned_user_id) || null }),
    }
  }
  const node = nodes[currentNodeIndex(row, nodes.length)]
  return { ...node, assignee_label: nodeAssigneeLabel(db, node) }
}

function nodeStatusLabel(status) {
  return NODE_STATUS_LABELS[text(status)] || text(status)
}

function nodesForDisplay(db, row) {
  return nodesOf(row).map((node) => ({
    ...node,
    status_label: nodeStatusLabel(node.status),
    assignee_label: nodeAssigneeLabel(db, node),
  }))
}

function rowOf(db, row) {
  if (!row) return null
  const nodes = nodesForDisplay(db, row)
  const current = currentNodeOf(db, row)
  const nodeCount = nodes.length || 1
  const index = currentNodeIndex(row, nodeCount)
  const precheck = parseJson(row.ai_precheck_json, null)
  return {
    ...row,
    amount: round2(row.amount),
    doc_type_label: approvalDocTypeLabel(row.doc_type),
    status_label: labelOf(STATUS_LABELS, row.status),
    approver_role_label: approverRoleLabel(row.approver_role),
    nodes,
    node_count: nodeCount,
    current_node_index: index,
    current_node_no: index + 1,
    current_node_label: text(current.label) || current.assignee_label,
    assigned_role: text(current.role),
    assigned_user_id: current.user_id || null,
    assigned_label: current.assignee_label,
    progress_label: '第 ' + (index + 1) + '/' + nodeCount + ' 节点',
    ai_precheck_status: text(row.ai_precheck_status),
    ai_precheck_status_label: aiPrecheckStatusLabel(row.ai_precheck_status),
    ai_precheck: precheck && typeof precheck === 'object' ? precheck : null,
    ai_precheck_engine: precheck && typeof precheck === 'object' ? text(precheck.engine) : '',
    ai_precheck_engine_label: precheck && typeof precheck === 'object'
      ? (text(precheck.engine) === 'llm' ? '大模型+规则' : (text(precheck.engine) === 'rule' ? '规则' : ''))
      : '',
    ai_precheck_model_available: Boolean(precheck && typeof precheck === 'object' && precheck.model_available),
    ai_precheck_latency_ms: int(precheck && typeof precheck === 'object' ? precheck.latency_ms : 0) || 0,
    ai_precheck_fallback_reason: precheck && typeof precheck === 'object' ? text(precheck.fallback_reason) : '',
    ai_precheck_recommendation: precheck && typeof precheck === 'object' ? text(precheck.recommendation) : '',
  }
}

function mustRow(db, idInput) {
  const id = int(idInput)
  if (!id || id < 1) throw new Error('审批申请编号不合法：' + text(idInput))
  const row = get(db, 'SELECT * FROM approval_requests WHERE id = ?', [id])
  if (!row) throw new Error('审批申请不存在：' + text(idInput))
  return row
}

function docTargetOf(docType) {
  return DOC_TYPES[text(docType)] || null
}

/** 订单类联动口径：只有销售订单与采购订单有 approval_status 列。 */
function orderTargetOf(docType) {
  const target = docTargetOf(docType)
  return target && target.link === 'order' ? target : null
}

/** 按单据类型取订单行；非订单单据或没有 doc_id 时返回 null。 */
function orderRowOf(db, docType, docId) {
  const target = orderTargetOf(docType)
  if (!target || !int(docId)) return null
  const row = get(db, 'SELECT id, number, approval_status FROM ' + target.table + ' WHERE id = ?', [int(docId)])
  if (!row) throw new Error(target.label + '不存在：' + text(docId))
  return row
}

/** 回写订单 approval_status；订单已删除时返回 false，不阻塞审批决策。 */
function writeOrderApprovalStatus(db, docType, docId, status, at) {
  const target = orderTargetOf(docType)
  if (!target || !int(docId) || !ORDER_APPROVAL_STATUSES.includes(text(status))) return false
  const result = run(db, 'UPDATE ' + target.table + ' SET approval_status = ?, updated_at = ? WHERE id = ?',
    [text(status), text(at, nowStamp()), int(docId)])
  return Number(result && result.changes ? result.changes : 0) > 0
}

/** 单据展示编号：价格政策没有单号，用主键兜底。 */
function docNumberOf(row) {
  return text(row && row.number) || ('#' + int(row && row.id))
}

/** approval_status 类单据的通用回写：只写 approval_status 与 updated_at。 */
function writeApprovalDocStatus(db, docType, docId, status) {
  const target = docTargetOf(docType)
  if (!target || target.link !== 'approval_status' || !int(docId) ||
    !ORDER_APPROVAL_STATUSES.includes(text(status))) return false
  const result = run(db, 'UPDATE ' + target.table + ' SET approval_status = ?, updated_at = ? WHERE id = ?',
    [text(status), nowStamp(), int(docId)])
  return Number(result && result.changes ? result.changes : 0) > 0
}

/**
 * 发起审批前锁定 approval_status 类单据：单据必须存在、业务状态处于可审批阶段、
 * 没有在途或已通过的申请；同一事务内把 approval_status 置为 pending。
 */
function lockApprovalDocPending(db, docType, docId, docNumber) {
  const target = docTargetOf(docType)
  const guard = APPROVAL_STATUS_GUARDS[docType] || {}
  const row = get(db, 'SELECT * FROM ' + target.table + ' WHERE id = ?', [int(docId)])
  if (!row) throw new Error(target.label + '不存在：' + text(docId))
  const number = text(row.number)
  if (docNumber && number && number !== text(docNumber)) {
    throw new Error(target.label + '编号与审批申请不一致：' + text(docNumber) + ' ≠ ' + number)
  }
  const businessStatus = text(row[guard.statusColumn || 'status'])
  if (guard.allowed && !guard.allowed.includes(businessStatus)) {
    throw new Error(target.label + ' ' + docNumberOf(row) + ' 当前状态为「' +
      labelOf(guard.labels, businessStatus) + '」，不能发起审批。' + guard.hint)
  }
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = ? AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1",
    [text(docType), int(row.id)])
  if (pending) throw new Error('该' + target.label + '已有待审批申请（' + text(pending.number) + '），请先在审批中心处理。')
  if (text(row.approval_status) === 'approved') {
    throw new Error('该' + target.label + ' ' + docNumberOf(row) + ' 已审批通过，无需重复发起。')
  }
  writeApprovalDocStatus(db, docType, row.id, 'pending')
  return row
}

/**
 * 审批最终结论回写 approval_status 类单据：先校验业务状态仍是发起审批时的前置状态，
 * 已被确认 / 激活 / 下达 / 作废的单据拒绝回写（400）；撤销只回退仍为 pending 的审批状态，
 * 单据已被推进时保持原状态、不阻塞撤销动作。
 */
function writeApprovalDocDecision(db, row, status, comment, who, at) {
  const docType = text(row && row.doc_type)
  const target = docTargetOf(docType)
  const guard = APPROVAL_STATUS_GUARDS[docType] || {}
  const doc = get(db, 'SELECT * FROM ' + target.table + ' WHERE id = ?', [int(row.doc_id)])
  if (!doc) throw new Error('关联的' + target.label + '不存在：' + text(row.doc_id))
  if (text(status) === 'cancelled') {
    if (text(doc.approval_status) !== 'pending') return false
    return writeApprovalDocStatus(db, docType, doc.id, 'cancelled')
  }
  if (text(doc.approval_status) !== 'pending') {
    throw new Error(target.label + ' ' + docNumberOf(doc) + ' 的审批状态已是「' +
      labelOf(ORDER_APPROVAL_STATUS_LABELS, doc.approval_status) + '」，不能重复回写审批结论。')
  }
  const businessStatus = text(doc[guard.statusColumn || 'status'])
  if (guard.allowed && !guard.allowed.includes(businessStatus)) {
    throw new Error(target.label + ' ' + docNumberOf(doc) + ' 当前状态为「' +
      labelOf(guard.labels, businessStatus) + '」，' + guard.hint)
  }
  return writeApprovalDocStatus(db, docType, doc.id, text(status) === 'approved' ? 'approved' : 'rejected')
}

/**
 * 提交审核前校验并锁定订单状态：单据必须存在、不能重复提交审核、已通过的不再重复提交审核；
 * 校验通过后把订单 approval_status 置为 pending，与审批申请写入同一事务。
 */
function markOrderPending(db, docType, docId) {
  const order = orderRowOf(db, docType, docId)
  if (!order) return null
  const target = orderTargetOf(docType)
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = ? AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1",
    [text(docType), int(docId)])
  if (pending) throw new Error('该' + target.label + '已有待审批申请（' + text(pending.number) + '），请先在审批中心处理。')
  if (text(order.approval_status) === 'approved') {
    throw new Error('该' + target.label + ' ' + text(order.number) + ' 已审批通过，无需重复发起。')
  }
  writeOrderApprovalStatus(db, docType, docId, 'pending')
  return order
}

/**
 * 发起审批前校验并锁定采购申请：申请必须存在、编号一致、没有在途申请且明细非空；
 * 草稿在同一事务内转为已提交，已提交可补发起（撤销后重新提交）。已审批 / 已驳回 / 已转单 /
 * 已作废一律拒绝，避免审批结论覆盖已落地的业务状态。
 */
function lockPurchaseRequisitionPending(db, docId, docNumber) {
  const row = get(db, 'SELECT * FROM purchase_requisitions WHERE id = ?', [int(docId)])
  if (!row) throw new Error('采购申请不存在：' + text(docId))
  if (docNumber && text(row.number) !== text(docNumber)) {
    throw new Error('采购申请编号与审批申请不一致：' + text(docNumber) + ' ≠ ' + text(row.number))
  }
  const status = text(row.status)
  if (status === 'approved') throw new Error('采购申请 ' + text(row.number) + ' 已审批通过，无需重复发起。')
  if (status === 'converted') throw new Error('采购申请 ' + text(row.number) + ' 已转采购订单，不能发起审批。')
  if (status === 'cancelled') throw new Error('采购申请 ' + text(row.number) + ' 已作废，不能发起审批。')
  if (status === 'rejected') throw new Error('采购申请 ' + text(row.number) + ' 已驳回，不能再次发起审批。')
  if (status !== 'draft' && status !== 'submitted') {
    throw new Error('采购申请 ' + text(row.number) + ' 当前状态为「' +
      (REQUISITION_STATUS_LABELS[status] || status) + '」，只有草稿或已提交的采购申请可以发起审批。')
  }
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = 'purchase_requisition' AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1",
    [int(row.id)])
  if (pending) throw new Error('该采购申请已有待审批申请（' + text(pending.number) + '），请先在审批中心处理。')
  const items = get(db, 'SELECT COUNT(*) AS n FROM purchase_requisition_lines WHERE requisition_id = ?', [Number(row.id)])
  if (!items || int(items.n) < 1) throw new Error('采购申请没有明细，不能发起审批。')
  if (status === 'draft') {
    const at = nowStamp()
    run(db, 'UPDATE purchase_requisitions SET status = ?, submitted_at = ?, updated_at = ? WHERE id = ?',
      ['submitted', at, at, Number(row.id)])
  }
  return row
}

/**
 * 发起审批前锁定工程变更：仅草稿与审批中可发起，草稿置审批中；已批准 / 已驳回 / 已应用 / 已取消拒绝，
 * 避免审批结论覆盖已落地的业务状态。变更编号必须与申请一致，明细为空时不生成审批单。
 */
function lockEngineeringChangePending(db, docId, docNumber) {
  const row = get(db, 'SELECT * FROM engineering_changes WHERE id = ?', [int(docId)])
  if (!row) throw new Error('工程变更不存在：' + text(docId))
  if (docNumber && text(row.number) !== text(docNumber)) {
    throw new Error('工程变更编号与审批申请不一致：' + text(docNumber) + ' ≠ ' + text(row.number))
  }
  const status = text(row.status)
  if (status !== 'draft' && status !== 'reviewing') {
    throw new Error('工程变更 ' + text(row.number) + ' 当前状态为「' +
      (ENGINEERING_CHANGE_STATUS_LABELS[status] || status) + '」，只有草稿或审批中的工程变更可以发起审批。')
  }
  const pending = get(db, "SELECT number FROM approval_requests WHERE doc_type = 'engineering_change' AND doc_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1",
    [int(row.id)])
  if (pending) throw new Error('该工程变更已有待审批申请（' + text(pending.number) + '），请先在审批中心处理。')
  const items = get(db, 'SELECT COUNT(*) AS n FROM engineering_change_items WHERE change_id = ?', [Number(row.id)])
  if (!items || int(items.n) < 1) throw new Error('工程变更没有受影响对象，不能提交审批。')
  if (status === 'draft') {
    run(db, "UPDATE engineering_changes SET status = 'reviewing', updated_at = ? WHERE id = ?", [nowStamp(), Number(row.id)])
  }
  return row
}

/**
 * 按单据类型锁定发起前的业务单据状态：订单校验并置待审批，采购申请草稿置已提交，
 * 工程变更校验并置审批中，approval_status 类单据校验业务状态后置待审批。
 */
function lockDocPending(db, docType, docId, docNumber) {
  const target = docTargetOf(docType)
  if (!target || !int(docId)) return null
  if (target.link === 'order') return markOrderPending(db, docType, docId)
  if (target.link === 'requisition') return lockPurchaseRequisitionPending(db, docId, docNumber)
  if (target.link === 'approval_status') return lockApprovalDocPending(db, docType, docId, docNumber)
  return lockEngineeringChangePending(db, docId, docNumber)
}

/**
 * 审批最终通过 / 驳回回写工程变更：只接受审批中的变更，写入审批人、时间与意见；
 * 已应用、已取消或已决策的变更拒绝回写，避免审批结论覆盖已落地的版本与状态。
 * 撤销审批把审批中的变更退回草稿并清空上次审批信息，便于修改后重新发起。
 */
function writeEngineeringChangeDecision(db, row, status, comment, who, at) {
  const current = get(db, 'SELECT id, number, status FROM engineering_changes WHERE id = ?', [int(row.doc_id)])
  if (!current) throw new Error('关联的工程变更不存在：' + text(row.doc_id))
  const currentStatus = text(current.status)
  if (status === 'cancelled') {
    // 撤销申请只把仍处审批中的变更退回草稿；变更已被作废 / 应用时保持原状态，不阻塞撤销动作
    if (currentStatus !== 'reviewing') return false
    run(db, "UPDATE engineering_changes SET status = 'draft', reviewer = '', reviewed_at = NULL, review_comment = '', updated_at = ? WHERE id = ?",
      [text(at, nowStamp()), Number(current.id)])
    return true
  }
  if (currentStatus !== 'reviewing') {
    throw new Error('工程变更 ' + text(current.number) + ' 当前状态为「' +
      (ENGINEERING_CHANGE_STATUS_LABELS[currentStatus] || currentStatus) + '」，只有审批中的工程变更可以回写审批结论。')
  }
  const nextStatus = status === 'approved' ? 'approved' : 'rejected'
  const result = run(db, `UPDATE engineering_changes
    SET status = ?, reviewer = ?, reviewed_at = ?, review_comment = ?, updated_at = ?
    WHERE id = ?`, [nextStatus, text(who), text(at, nowStamp()), text(comment), text(at, nowStamp()), Number(current.id)])
  return Number(result && result.changes ? result.changes : 0) > 0
}

/**
 * 审批最终通过 / 驳回回写采购申请：只接受「已提交」的申请，通过置已审批并写审批人、审批时间，
 * 驳回置已驳回并写驳回原因；已转单、已作废或已决策的申请拒绝回写，避免覆盖已落地的状态。
 * 撤销审批不改结论：仍为已提交的申请保持已提交，可重新发起；已被审批或转单时保持原状态。
 */
function writePurchaseRequisitionDecision(db, row, status, comment, who, at) {
  const current = get(db, 'SELECT id, number, status FROM purchase_requisitions WHERE id = ?', [int(row.doc_id)])
  if (!current) throw new Error('关联的采购申请不存在：' + text(row.doc_id))
  const currentStatus = text(current.status)
  const stamp = text(at, nowStamp())
  if (status === 'cancelled') {
    if (currentStatus !== 'submitted') return false
    run(db, 'UPDATE purchase_requisitions SET updated_at = ? WHERE id = ?', [stamp, Number(current.id)])
    return true
  }
  if (currentStatus !== 'submitted') {
    throw new Error('采购申请 ' + text(current.number) + ' 当前状态为「' +
      (REQUISITION_STATUS_LABELS[currentStatus] || currentStatus) + '」，只有已提交的采购申请可以回写审批结论。')
  }
  if (status === 'approved') {
    const result = run(db, `UPDATE purchase_requisitions
      SET status = 'approved', approved_by = ?, approved_at = ?, rejected_reason = '', updated_at = ? WHERE id = ?`,
    [text(who), stamp, stamp, Number(current.id)])
    return Number(result && result.changes ? result.changes : 0) > 0
  }
  const result = run(db, `UPDATE purchase_requisitions
    SET status = 'rejected', approved_by = ?, rejected_reason = ?, updated_at = ? WHERE id = ?`,
  [text(who), text(comment), stamp, Number(current.id)])
  return Number(result && result.changes ? result.changes : 0) > 0
}

/** 审批决策后回写业务单据：申请没有 doc_id 或单据类型没有联动口径时跳过。 */
function syncDocAfterDecision(db, row, status, comment, who, at) {
  const target = docTargetOf(row && row.doc_type)
  if (!row || !target || !int(row.doc_id)) return false
  if (target.link === 'order') return writeOrderApprovalStatus(db, row.doc_type, row.doc_id, status, at)
  if (target.link === 'requisition') return writePurchaseRequisitionDecision(db, row, status, comment, who, at)
  if (target.link === 'approval_status') return writeApprovalDocDecision(db, row, status, comment, who, at)
  return writeEngineeringChangeDecision(db, row, status, comment, who, at)
}

function logsOf(db, requestId) {
  return all(db, 'SELECT * FROM approval_logs WHERE request_id = ? ORDER BY id ASC', [int(requestId)])
    .map((log) => ({ ...log, action_label: labelOf(ACTION_LABELS, log.action) }))
}

function addLog(db, requestId, action, actor, comment, at) {
  run(db, 'INSERT INTO approval_logs (request_id, action, actor, comment, at) VALUES (?, ?, ?, ?, ?)',
    [int(requestId), text(action), text(actor), text(comment), text(at, nowStamp())])
}

/** 消息中心来源页：审批通知统一跳审批中心，link_id 为审批申请主键。 */
const NOTIFY_PAGE = 'approvals'

/**
 * 审批通知：待办提醒当前节点审批人，提交回执通知申请人，通过 / 驳回 / 撤销通知流程「通知角色」。
 * 通知与审批写在同一事务里，但投递异常不改变审批结论；同人同事件由 notifications 服务按申请 id 去重。
 */
function notifySafely(db, roles, payload) {
  try {
    return notifyRoles(db, roles, payload)
  } catch {
    return { inserted: 0, skipped: 0, rows: [] }
  }
}

/** 决策通知目标：流程配置了「通知角色」按角色投递，未配置或流程关闭时默认通知管理员。 */
function notifyRolesOfFlow(db, docType) {
  const flow = enabledFlowOf(db, docType)
  const roles = flow && Array.isArray(flow.notify_roles) ? flow.notify_roles.filter(Boolean) : []
  return roles.length ? roles : ['admin']
}

function notifyDocTitle(row) {
  return approvalDocTypeLabel(row.doc_type) + ' ' + text(row.doc_number)
}

/** 待办通知：标题含单据类型 / 编号 / 申请人，多节点时标注当前节点进度。 */
function notifyNodePending(db, row, node, nodeNo, nodeCount) {
  const assignee = nodeAssigneeLabel(db, node)
  const title = '待审批：' + notifyDocTitle(row) + ' / ' + text(row.applicant, '申请人') +
    (nodeCount > 1 ? '（第 ' + nodeNo + '/' + nodeCount + ' 节点）' : '')
  const content = '审批单 ' + text(row.number) + ' 已提交，等待' + (assignee || '审批人') + '处理。'
  const payload = {
    type: 'approval', level: 'warning', title, content, link_page: NOTIFY_PAGE, link_id: int(row.id),
  }
  if (node && int(node.user_id)) return notifySafely(db, [], { ...payload, user_id: int(node.user_id) })
  return notifySafely(db, [text(node && node.role)], payload)
}

/** 提交回执：申请人能对应到账套账号时通知本人，对应不到时退回当前操作员账号。 */
function applicantUserIdOf(db, row, actor) {
  const names = [text(row.applicant), text(actor && actor.display_name), text(actor && actor.username)].filter(Boolean)
  for (const name of names) {
    const found = get(db, 'SELECT id FROM users WHERE status = ? AND (display_name = ? OR username = ?) ORDER BY id LIMIT 1',
      ['active', name, name])
    if (found) return int(found.id)
  }
  return 0
}

function notifyApplicantSubmitted(db, row, actor) {
  const userId = applicantUserIdOf(db, row, actor)
  if (!userId) return { inserted: 0, skipped: 0, rows: [] }
  return notifySafely(db, [], {
    user_id: userId,
    type: 'submit',
    level: 'info',
    title: '已提交：' + notifyDocTitle(row),
    content: '审批单 ' + text(row.number) + ' 已提交，申请人 ' + text(row.applicant, '—') + '，等待审批。',
    link_page: NOTIFY_PAGE,
    link_id: int(row.id),
  })
}

/** 结论通知：审批通过 / 驳回 / 撤销后通知流程「通知角色」或默认管理员。 */
function notifyDecision(db, row, action, who, comment) {
  const meta = {
    approve: { type: 'approve', level: 'info', prefix: '审批通过' },
    reject: { type: 'reject', level: 'danger', prefix: '审批驳回' },
    cancel: { type: 'cancel', level: 'warning', prefix: '审批撤销' },
  }[text(action)]
  if (!meta) return { inserted: 0, skipped: 0, rows: [] }
  const detail = text(comment)
  const title = meta.prefix + '：' + notifyDocTitle(row) + ' / ' + text(row.applicant, '申请人')
  const content = '审批单 ' + text(row.number) + ' 已' + meta.prefix.slice(2) +
    '（处理人：' + text(who, '系统') + '）' + (detail ? '；意见：' + detail : '') + '。'
  return notifySafely(db, notifyRolesOfFlow(db, row.doc_type), {
    type: meta.type, level: meta.level, title, content, link_page: NOTIFY_PAGE, link_id: int(row.id),
  })
}

function summaryOf(db, where, params) {
  const row = get(db, `SELECT
    COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
    COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
    COALESCE(SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected,
    COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled,
    COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) AS pending_amount
    FROM approval_requests` + where, params)
  return {
    pending: int(row ? row.pending : 0),
    approved: int(row ? row.approved : 0),
    rejected: int(row ? row.rejected : 0),
    cancelled: int(row ? row.cancelled : 0),
    pending_amount: round2(row ? row.pending_amount : 0),
  }
}

/** 待我审批：当前节点审批人是当前操作员（指定用户精确匹配，角色节点按角色匹配）。 */
function assignedFilter(actor) {
  const source = actor && typeof actor === 'object' ? actor : null
  if (!source) return { sql: '1 = 0', params: [] }
  const userId = int(source.id)
  const role = actorRole(source)
  return {
    sql: "status = 'pending' AND ((assigned_user_id IS NOT NULL AND assigned_user_id = ?) OR " +
      "(assigned_user_id IS NULL AND (assigned_role = ? OR (assigned_role = '' AND approver_role = ?))))",
    params: [userId, role, role],
  }
}

/**
 * 审批列表：状态页签数量取 docType/关键字筛选后的全量，不受 status 影响，
 * 便于切换状态页签时仍看到其它状态的数量；pending_amount 只统计待审批金额。
 * assigned=1 时只返回当前节点由当前操作员处理的待办，页签数量同样按待办口径统计。
 */
export function listApprovals(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const clauses = []
  const params = []
  const docType = text(input.docType)
  if (docType) {
    clauses.push('doc_type = ?')
    params.push(docType)
  }
  const keyword = text(input.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(number LIKE ? OR doc_number LIKE ? OR title LIKE ? OR applicant LIKE ? OR remark LIKE ?)')
    params.push(like, like, like, like, like)
  }
  if (bool(input.assigned, false)) {
    const assigned = assignedFilter(input.actor)
    clauses.push('(' + assigned.sql + ')')
    params.push(...assigned.params)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const summary = summaryOf(db, where, params)
  const listWhere = text(input.status)
    ? where + (where ? ' AND ' : ' WHERE ') + 'status = ?'
    : where
  const listParams = text(input.status) ? [...params, text(input.status)] : params
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(input.pageSize, 20)))
  const offset = (page - 1) * pageSize
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM approval_requests' + listWhere, listParams)
  const rows = all(db, 'SELECT * FROM approval_requests' + listWhere +
    ' ORDER BY CASE WHEN status = \'pending\' THEN 0 ELSE 1 END, id DESC LIMIT ? OFFSET ?',
  [...listParams, pageSize, offset])
  return {
    rows: rows.map((row) => rowOf(db, row)),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary,
  }
}

export function getApproval(db, idInput) {
  const row = mustRow(db, idInput)
  return { row: rowOf(db, row), logs: logsOf(db, row.id) }
}

/**
 * 单据最新一条审批申请：详情按 docId 查一条，列表按 docIds（逗号分隔）批量查每张单据的最新申请。
 * 工程变更页据此展示审批单号 / 状态 / 当前审批人与「查看审批」，未知单据类型或超量批量返回中文错误。
 */
export function latestApprovalsOf(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const docType = text(input.docType)
  if (!APPROVAL_DOC_TYPES.includes(docType)) throw new Error('单据类型不合法：' + (docType || '未填写'))
  const raw = text(input.docIds) || text(input.docId)
  const ids = raw.split(',').map((value) => int(value)).filter((value) => value > 0)
  if (!ids.length) return { rows: [] }
  if (ids.length > 200) throw new Error('单次最多查询 200 张单据的审批申请。')
  const rows = all(db, 'SELECT * FROM approval_requests WHERE doc_type = ? AND doc_id IN (' +
    ids.map(() => '?').join(', ') + ') ORDER BY id DESC', [docType, ...ids])
  const latest = new Map()
  for (const row of rows) {
    const docId = Number(row.doc_id)
    if (!latest.has(docId)) latest.set(docId, rowOf(db, row))
  }
  return { rows: [...latest.values()] }
}

function amountOf(input) {
  const raw = input && input.amount
  if (raw === undefined || raw === null || raw === '') return 0
  const value = Number(raw)
  if (!Number.isFinite(value) || value < 0) throw new Error('金额必须是大于等于 0 的数字。')
  return round2(value)
}

/**
 * 预审阻断时的中文原因：逐项给出命中规则与明细，管理员可确认风险后强制提交。
 * 只有规则命中会阻断；大模型结论只作关注提示，不能解除规则阻断。
 */
function precheckBlockMessage(precheck) {
  const hits = Array.isArray(precheck && precheck.hits) ? precheck.hits.filter((hit) => hit.level === 'block') : []
  // 命中明细本身以句号结尾，拼接时去掉尾句号，避免出现连续两个句号
  const detail = hits.map((hit) => hit.label + '：' + text(hit.detail).replace(/。$/, '')).join('；')
  return '智能预审（规则）阻断：' + (detail || '存在风险项') +
    '。如需继续，请由系统管理员确认风险后强制提交；大模型预审只作关注提示，不能解除规则阻断。'
}

/** 流程节点快照：保存发起时的审批人配置，后续改流程不影响已在途申请。 */
function snapshotNodes(db, flow) {
  return flow.nodes.map((node, index) => ({
    index: index + 1,
    label: text(node.label),
    role: text(node.role),
    user_id: node.user_id ? int(node.user_id) : null,
    status: 'pending',
    assignee_label: nodeAssigneeLabel(db, node),
  }))
}

function approverRoleOfNode(db, node) {
  if (node && int(node.user_id)) {
    const user = get(db, 'SELECT id, username, display_name, role FROM users WHERE id = ?', [int(node.user_id)])
    return user ? text(user.role, 'admin') : 'admin'
  }
  return text(node && node.role)
}

function precheckLogText(precheck) {
  if (!precheck) return ''
  const hits = Array.isArray(precheck.hits) ? precheck.hits : []
  const engine = text(precheck.engine) === 'llm' ? '（大模型+规则）' : '（规则）'
  if (!hits.length) return '预审通过' + engine
  return (precheck.status === 'block' ? '预审阻断 ' : '预审命中 ') + hits.length + ' 项' + engine
}

/**
 * 校验并准备审批申请：校验入参、读取流程节点快照、确定审批角色与申请人。
 * 预审要调用模型（异步），因此与落库拆开：创建入口先 await 预审，再在事务里落库。
 */
function prepareApprovalRequest(db, input, actor) {
  const body = input && typeof input === 'object' ? input : {}
  const docType = text(body.doc_type)
  if (!APPROVAL_DOC_TYPES.includes(docType)) throw new Error('单据类型不合法：' + (docType || '未填写'))
  const docNumber = text(body.doc_number)
  if (!docNumber) throw new Error('单据编号不能为空。')
  const title = text(body.title)
  if (!title) throw new Error('审批标题不能为空。')
  const amount = amountOf(body)
  const docIdRaw = body.doc_id
  const docId = docIdRaw === undefined || docIdRaw === null || docIdRaw === ''
    ? null
    : int(docIdRaw)
  if (docId !== null && docId < 1) throw new Error('单据 ID 不合法：' + text(docIdRaw))
  if (docType === 'engineering_change' && !docId) {
    throw new Error('工程变更审批必须关联工程变更 ID（doc_id），审批结论才能回写变更状态。')
  }
  const applicant = text(body.applicant, actorName(actor))
  const remark = text(body.remark)
  const flow = enabledFlowOf(db, docType)
  let nodes = []
  let flowApproverRole = ''
  if (flow) {
    nodes = snapshotNodes(db, flow)
    if (!nodes.length) throw new Error('审批流程未配置审批节点，请联系管理员在系统设置中补充。')
    flowApproverRole = approverRoleOfNode(db, nodes[0])
  }
  const approverRole = flow ? flowApproverRole : text(body.approver_role)
  if (!flow && !APPROVER_ROLES.some((item) => item.id === approverRole)) {
    throw new Error('审批角色不合法：' + (approverRole || '未填写'))
  }
  return {
    body, actor, docType, docNumber, title, amount, docId, applicant, remark, flow, nodes, approverRole,
    force: Boolean(body.force),
  }
}

/** 预审入参：标题 / 申请人与备注也交给模型，便于判断单据背景。 */
function precheckInputOf(prepared) {
  return {
    doc_type: prepared.docType,
    doc_id: prepared.docId,
    doc_number: prepared.docNumber,
    amount: prepared.amount,
    title: prepared.title,
    applicant: prepared.applicant,
    remark: prepared.remark,
  }
}

/**
 * 落库审批申请（同步）：锁定业务状态、生成单号、写节点快照 / 日志 / 通知，整段在一个事务里。
 * 预审结论与强制标记由调用方传入；block 预审在入口处已处理，这里只负责记录。
 */
function insertApprovalRequest(db, prepared, precheck, forced) {
  const {
    docType, docNumber, title, amount, docId, applicant, remark, flow, nodes, approverRole,
  } = prepared
  const actor = prepared.actor
  const at = nowStamp()
  const period = periodOfDate(today())
  const firstNode = nodes.length ? nodes[0] : null
  const assignedRole = firstNode ? text(firstNode.role) : approverRole
  const assignedUserId = firstNode && firstNode.user_id ? int(firstNode.user_id) : null
  const currentApprover = firstNode ? nodeAssigneeLabel(db, firstNode) : approverRoleLabel(approverRole)
  return transaction(db, () => {
    // 订单 / 采购申请 / 工程变更 / 报价合同等先校验并锁业务状态：重复待审批或已落地都在这里拒绝，失败整体回滚
    lockDocPending(db, docType, docId, docNumber)
    const number = nextDocumentNumber(db, 'approval_requests', 'SP', period)
    const inserted = run(db, `INSERT INTO approval_requests
      (number, doc_type, doc_id, doc_number, title, amount, applicant, approver_role,
        status, current_approver, remark, decision_comment, decided_at,
        nodes_json, current_node_index, assigned_role, assigned_user_id, ai_precheck_status, ai_precheck_json,
        created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, '', NULL, ?, 0, ?, ?, ?, ?, ?, ?)`, [
      number, docType, docId, docNumber, title, amount, applicant, approverRole,
      currentApprover, remark,
      JSON.stringify(nodes.map((node) => ({
        label: node.label, role: node.role, user_id: node.user_id, status: 'pending',
      }))),
      assignedRole, assignedUserId,
      precheck ? precheck.status : '',
      precheck ? JSON.stringify(precheck) : '',
      at, at,
    ])
    const id = Number(inserted.lastInsertRowid)
    const nodeText = flow ? '，审批流程 ' + nodes.length + ' 个节点' : ''
    const precheckText = precheck ? '；' + precheckLogText(precheck) : ''
    addLog(db, id, 'create', applicant,
      (remark || '提交' + approvalDocTypeLabel(docType) + ' ' + docNumber + ' 审批') + nodeText + precheckText +
      (forced ? '；管理员强制提交（预审阻断）' : ''), at)
    // 待办提醒第一节点审批人，提交回执给申请人；申请 id 作为通知来源，消息中心据此定位审批单
    const noticeRow = { id, doc_type: docType, doc_number: docNumber, applicant, number }
    notifyNodePending(db, noticeRow,
      firstNode || { role: assignedRole, user_id: assignedUserId, label: '' }, 1, nodes.length || 1)
    notifyApplicantSubmitted(db, noticeRow, actor)
    return getApproval(db, id)
  })
}

/**
 * 创建审批申请（异步）：流程启用且开启智能预审时先跑「规则 + 大模型」预审并落库，
 * 规则 block 默认拒绝提交（管理员可用 force 确认风险后强制提交），模型失败已回退规则、不阻塞创建。
 * 流程未启用或未开启预审时保持旧行为，不调用模型。
 */
export async function createApprovalRequest(db, input = {}, actor, options = {}) {
  const prepared = prepareApprovalRequest(db, input, actor)
  let precheck = null
  let forced = false
  if (prepared.flow && prepared.flow.ai_precheck) {
    const llm = options && typeof options === 'object' ? options.llm : null
    precheck = await runAiPrecheck(db, precheckInputOf(prepared), prepared.flow, { llm })
    const canForce = prepared.force && actorRole(actor) === 'admin'
    if (precheck.status === 'block' && !canForce) throw new Error(precheckBlockMessage(precheck))
    forced = precheck.status === 'block' && canForce
    if (forced) precheck = { ...precheck, forced: true }
  }
  return insertApprovalRequest(db, prepared, precheck, forced)
}

/**
 * 审批动作前置校验：仅待审批、当前节点审批人匹配（角色节点管理员可代批）。
 * 职责分离只约束非管理员角色：申请人不能审批自己的单据；系统管理员可以审批任意待审批申请，
 * 包括本人提交的申请，避免管理员提交审核的单据因无人可批而阻塞业务。
 */
function assertDecidable(db, row, actor) {
  if (text(row.status) !== 'pending') {
    throw new Error('仅待审批的申请可以处理（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
  }
  const current = currentNodeOf(db, row)
  const role = actorRole(actor)
  if (current.user_id) {
    if (int(actor && actor.id) !== int(current.user_id)) {
      throw new Error('当前节点由指定审批人「' + current.assignee_label + '」处理，跨节点或非指定审批人不能操作。')
    }
  } else if (role !== 'admin' && role !== text(current.role)) {
    throw new Error('当前操作员无审批权限：该申请第 ' + currentNodeOf(db, row).index + ' 节点需「' +
      approverRoleLabel(current.role) + '」审批。')
  }
  // 只有非管理员需要遵守申请人回避；管理员可审批自己提交的申请，也可跨角色节点代批
  if (role !== 'admin' && isSamePerson(row.applicant, actor)) {
    throw new Error('申请人不能审批自己的单据，请由其他审批人或系统管理员处理。')
  }
}

/** 节点日志前缀：多节点申请在日志里标出本次处理的是第几个节点。 */
function nodeLogPrefix(nodes, index) {
  if (!nodes.length) return ''
  const node = nodes[index]
  const name = text(node.label) || '节点 ' + (index + 1)
  return '[第 ' + (index + 1) + '/' + nodes.length + ' 节点 ' + name + '] '
}

/**
 * 审批通过：节点快照存在时推进到下一节点，最后一个节点通过才把申请置为已通过；
 * 旧单节点申请直接通过。订单类单据在最终通过时回写订单 approval_status。
 */
export function approveApprovalRequest(db, idInput, input = {}, actor) {
  const row = mustRow(db, idInput)
  assertDecidable(db, row, actor)
  const body = input && typeof input === 'object' ? input : {}
  const comment = text(body.comment, text(body.decision_comment))
  const who = actorName(actor)
  const at = nowStamp()
  const nodes = nodesOf(row)
  return transaction(db, () => {
    if (!nodes.length) {
      run(db, `UPDATE approval_requests
        SET status = 'approved', current_approver = ?, decision_comment = ?, decided_at = ?, updated_at = ?
        WHERE id = ?`, [who, comment, at, at, row.id])
      addLog(db, row.id, 'approve', who, comment || '审批通过', at)
      syncDocAfterDecision(db, row, 'approved', comment, who, at)
      return getApproval(db, row.id)
    }
    const index = currentNodeIndex(row, nodes.length)
    const nextNodes = nodes.map((node, position) => (position === index
      ? { ...node, status: 'approved', approved_by: who, approved_at: at }
      : node))
    const nextIndex = index + 1
    const snapshot = JSON.stringify(nextNodes.map((node) => ({
      label: node.label, role: node.role, user_id: node.user_id, status: node.status,
      approved_by: node.approved_by || '', approved_at: node.approved_at || '',
    })))
    const logText = nodeLogPrefix(nodes, index) + (comment || '审批通过')
    if (nextIndex < nextNodes.length) {
      const nextNode = nextNodes[nextIndex]
      run(db, `UPDATE approval_requests
        SET nodes_json = ?, current_node_index = ?, assigned_role = ?, assigned_user_id = ?,
          current_approver = ?, updated_at = ?
        WHERE id = ?`, [
        snapshot, nextIndex, text(nextNode.role), nextNode.user_id || null,
        nodeAssigneeLabel(db, nextNode), at, row.id,
      ])
      addLog(db, row.id, 'approve', who, logText, at)
      // 逐级审批：当前节点通过后通知下一节点审批人继续处理
      notifyNodePending(db, row, nextNode, nextIndex + 1, nextNodes.length)
      return getApproval(db, row.id)
    }
    run(db, `UPDATE approval_requests
      SET status = 'approved', nodes_json = ?, current_node_index = ?, assigned_role = '', assigned_user_id = NULL,
        current_approver = ?, decision_comment = ?, decided_at = ?, updated_at = ?
      WHERE id = ?`, [snapshot, nextIndex, who, comment, at, at, row.id])
    addLog(db, row.id, 'approve', who, logText, at)
    syncDocAfterDecision(db, row, 'approved', comment, who, at)
    notifyDecision(db, row, 'approve', who, comment)
    return getApproval(db, row.id)
  })
}

export function rejectApprovalRequest(db, idInput, input = {}, actor) {
  const row = mustRow(db, idInput)
  assertDecidable(db, row, actor)
  const body = input && typeof input === 'object' ? input : {}
  const reason = text(body.reason, text(body.comment))
  if (!reason) throw new Error('请填写驳回原因。')
  const who = actorName(actor)
  const at = nowStamp()
  const nodes = nodesOf(row)
  const index = nodes.length ? currentNodeIndex(row, nodes.length) : 0
  return transaction(db, () => {
    let snapshot = text(row.nodes_json, '[]')
    let logText = reason
    if (nodes.length) {
      const rejectedNodes = nodes.map((node, position) => (position === index
        ? { ...node, status: 'rejected', approved_by: who, approved_at: at }
        : node))
      snapshot = JSON.stringify(rejectedNodes.map((node) => ({
        label: node.label, role: node.role, user_id: node.user_id, status: node.status,
        approved_by: node.approved_by || '', approved_at: node.approved_at || '',
      })))
      logText = nodeLogPrefix(nodes, index) + reason
    }
    run(db, `UPDATE approval_requests
      SET status = 'rejected', nodes_json = ?, current_approver = ?, decision_comment = ?, decided_at = ?, updated_at = ?
      WHERE id = ?`, [snapshot, who, reason, at, at, row.id])
    addLog(db, row.id, 'reject', who, logText, at)
    syncDocAfterDecision(db, row, 'rejected', reason, who, at)
    notifyDecision(db, row, 'reject', who, reason)
    return getApproval(db, row.id)
  })
}

/** 撤销：只有申请人本人或管理员可以撤回待审批申请，已决策的申请不可撤销。 */
export function cancelApprovalRequest(db, idInput, input = {}, actor) {
  const row = mustRow(db, idInput)
  if (text(row.status) !== 'pending') {
    throw new Error('仅待审批的申请可以撤销（当前状态：' + labelOf(STATUS_LABELS, row.status) + '）。')
  }
  const role = actorRole(actor)
  if (role !== 'admin' && !isSamePerson(row.applicant, actor)) {
    throw new Error('仅申请人或管理员可以撤销审批申请。')
  }
  const body = input && typeof input === 'object' ? input : {}
  const comment = text(body.comment, text(body.reason))
  const who = actorName(actor)
  const at = nowStamp()
  return transaction(db, () => {
    run(db, `UPDATE approval_requests
      SET status = 'cancelled', current_approver = ?, decision_comment = ?, decided_at = ?, updated_at = ?
      WHERE id = ?`, [who, comment, at, at, row.id])
    addLog(db, row.id, 'cancel', who, comment || '申请人撤销审批', at)
    syncDocAfterDecision(db, row, 'cancelled', comment, who, at)
    notifyDecision(db, row, 'cancel', who, comment)
    return getApproval(db, row.id)
  })
}

/**
 * 审批状态回填：按每张单据（订单与统一审批覆盖的 5 类单据）最新一条关联审批申请的状态
 * 写回 approval_status，没有关联申请时重置为 none。旧账套补列后打开账套即得到正确状态，
 * 重复执行幂等。
 */
export function backfillOrderApprovalStatus(db) {
  let changed = 0
  for (const [docType, target] of Object.entries(DOC_TYPES)) {
    if (target.link !== 'order' && target.link !== 'approval_status') continue
    const latest = "(SELECT ar.status FROM approval_requests ar WHERE ar.doc_type = '" + docType +
      "' AND ar.doc_id = " + target.table + '.id ORDER BY ar.id DESC LIMIT 1)'
    const result = run(db, 'UPDATE ' + target.table + ' SET approval_status = COALESCE(' + latest + ", 'none')" +
      ' WHERE approval_status IS NOT COALESCE(' + latest + ", 'none')")
    changed += Number(result && result.changes ? result.changes : 0)
  }
  return changed
}

/**
 * 旧单节点审批回填：没有节点快照的老申请按 approver_role 补 assigned_role，
 * 待我审批过滤与顶栏待办数量才能命中；current_node_index 兜底为 0，重复执行幂等。
 */
export function backfillApprovalAssignments(db) {
  let changed = 0
  const claimed = run(db, `UPDATE approval_requests SET assigned_role = approver_role
    WHERE (assigned_role IS NULL OR assigned_role = '')
      AND (nodes_json IS NULL OR nodes_json = '' OR nodes_json = '[]')
      AND COALESCE(approver_role, '') <> ''`)
  changed += Number(claimed && claimed.changes ? claimed.changes : 0)
  const normalized = run(db, "UPDATE approval_requests SET current_node_index = 0 WHERE current_node_index IS NULL OR current_node_index < 0")
  changed += Number(normalized && normalized.changes ? normalized.changes : 0)
  const snapshot = run(db, "UPDATE approval_requests SET nodes_json = '[]' WHERE nodes_json IS NULL OR nodes_json = ''")
  changed += Number(snapshot && snapshot.changes ? snapshot.changes : 0)
  return changed
}

/**
 * 旧账套工程变更补审批单：审批流程上线前已进入「审批中」但从未生成审批申请的 ECN，
 * 按当前启用流程补一条待审批申请（节点快照与待办人同创建口径），避免页面只剩作废。
 * 已存在待审批或已通过申请的变更跳过；流程关闭或没有历史审批中变更时不写库，重复执行幂等。
 */
export function backfillEngineeringChangeApprovals(db) {
  const flow = enabledFlowOf(db, 'engineering_change')
  if (!flow) return 0
  const rows = all(db, `SELECT c.id, c.number, c.title, c.applicant FROM engineering_changes c
    WHERE c.status = 'reviewing' AND NOT EXISTS (
      SELECT 1 FROM approval_requests ar WHERE ar.doc_type = 'engineering_change' AND ar.doc_id = c.id
        AND ar.status IN ('pending', 'approved')) ORDER BY c.id`)
  let created = 0
  const actor = { display_name: '系统管理员', username: 'system', role: 'admin' }
  for (const row of rows) {
    try {
      const prepared = prepareApprovalRequest(db, {
        doc_type: 'engineering_change',
        doc_id: Number(row.id),
        doc_number: text(row.number),
        title: '工程变更 ' + text(row.number) + ' 审批',
        amount: 0,
        applicant: text(row.applicant),
        remark: '旧账套补发起审批',
      }, actor)
      // 账套打开是同步流程，补单只跑规则预审，不在这里调用模型（模型调用只发生在页面发起审批）
      const precheck = prepared.flow && prepared.flow.ai_precheck
        ? rulePrecheckOf(db, precheckInputOf(prepared), prepared.flow)
        : null
      insertApprovalRequest(db, prepared, precheck, false)
      created += 1
    } catch {
      // 单条变更补审批失败不阻塞账套打开，页面仍可作废后重新登记
    }
  }
  return created
}

/**
 * 审批中心演示数据：以演示销售订单、付款单与采购申请为审批对象，幂等补齐 2 条待审批与 1 条已通过。
 * 没有演示单据的新组织空账整体跳过；已写入后落 app_meta 标记，重置演示数据或旧账套升级后自动恢复。
 */
export function ensureApprovalsSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'approvals_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const salesOrder = get(db, "SELECT * FROM sales_orders WHERE number = 'XS-202612-0001'")
  const payment = get(db, "SELECT * FROM payments WHERE period = '2026-12' ORDER BY id LIMIT 1")
  const requisition = get(db, "SELECT * FROM purchase_requisitions WHERE number = 'SQ-202612-0001'")
  if (!salesOrder || !payment || !requisition) return { seeded: false, reason: '缺少演示单据' }
  const paymentApplicant = text(payment.maker, '刘洋')
  const requisitionApplicant = text(requisition.applicant, '赵刚')
  const items = [
    {
      number: 'SP-202612-0001', doc_type: 'sales_order', doc_id: Number(salesOrder.id), doc_number: text(salesOrder.number),
      title: '大额销售订单确认审批', amount: round2(salesOrder.total), applicant: '王磊', approver_role: 'accountant',
      status: 'pending', current_approver: '会计', remark: '恒力装备配电系统改造项目首批订单，需会计复核金额与账期',
      decision_comment: '', decided_at: null, created_at: '2026-12-07 09:20:00', updated_at: '2026-12-07 09:20:00',
      logs: [['create', '王磊', '提交销售订单 XS-202612-0001 审批', '2026-12-07 09:20:00']],
    },
    {
      number: 'SP-202612-0002', doc_type: 'payment', doc_id: Number(payment.id), doc_number: text(payment.number),
      title: '供应商批次付款审批', amount: round2(payment.amount), applicant: paymentApplicant, approver_role: 'admin',
      status: 'pending', current_approver: '系统管理员', remark: '12 月供应商批量付款，需管理员在月中前审批',
      decision_comment: '', decided_at: null, created_at: '2026-12-06 16:45:00', updated_at: '2026-12-06 16:45:00',
      logs: [['create', paymentApplicant, '提交付款单 ' + text(payment.number) + ' 审批', '2026-12-06 16:45:00']],
    },
    {
      number: 'SP-202612-0003', doc_type: 'purchase_requisition', doc_id: Number(requisition.id), doc_number: text(requisition.number),
      title: '12 月原材料补充采购申请', amount: round2(requisition.total), applicant: requisitionApplicant,
      approver_role: 'accountant', status: 'approved', current_approver: '张慧', remark: '铝板与不锈钢补充采购',
      decision_comment: '预算内，同意采购', decided_at: '2026-12-02 17:45:00',
      created_at: '2026-12-02 15:05:00', updated_at: '2026-12-02 17:45:00',
      logs: [
        ['create', requisitionApplicant, '提交采购申请 ' + text(requisition.number) + ' 审批', '2026-12-02 15:05:00'],
        ['approve', '张慧', '预算内，同意采购', '2026-12-02 17:45:00'],
      ],
    },
  ]
  return transaction(db, () => {
    let added = 0
    for (const item of items) {
      if (get(db, 'SELECT id FROM approval_requests WHERE number = ?', [item.number])) continue
      const inserted = run(db, `INSERT INTO approval_requests
        (number, doc_type, doc_id, doc_number, title, amount, applicant, approver_role,
          status, current_approver, remark, decision_comment, decided_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        item.number, item.doc_type, item.doc_id, item.doc_number, item.title, item.amount, item.applicant,
        item.approver_role, item.status, item.current_approver, item.remark, item.decision_comment,
        item.decided_at, item.created_at, item.updated_at,
      ])
      const id = Number(inserted.lastInsertRowid)
      for (const [action, actor, comment, at] of item.logs) addLog(db, id, action, actor, comment, at)
      added += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('approvals_seed', '1')")
    return { seeded: added > 0, requests: added }
  })
}
