/**
 * 单据审批流程配置与智能预审（本地规则 + 宿主大模型）。
 *
 * 每类单据一条流程：是否启用、是否需要审核、审批节点（角色或指定用户）、
 * 是否做智能预审、金额阈值与需要提醒的角色。审批申请发起时把节点快照写入
 * approval_requests.nodes_json，之后改流程不影响已发起的申请。
 *
 * 智能预审先跑本地规则（金额阈值、销售订单客户信用、重复待审批、审批金额与单据金额
 * 一致性），再按流程开关调用宿主模型（ctx.llm）补充摘要、建议与关注项。规则结论
 * block 仍然阻断提交；模型只输出 pass / warn，命中项一律按关注处理，不能把模型判断
 * 变成硬阻断。模型不可用、失败、输出无法解析或超过 8 秒时回退规则结论，
 * 结论里保留 engine / model_available / fallback_reason / latency_ms 供页面展示。
 */
import {
  all, bool, get, int, nowStamp, num, round2, run, text,
} from './common.js'

/** 可配置审批流程的单据类型；与审批中心的单据类型保持一致。 */
export const APPROVAL_DOC_TYPES = [
  'sales_order', 'purchase_order', 'purchase_requisition', 'sales_quotation', 'sales_contract',
  'sales_price_policy', 'purchase_price_policy', 'subcontract_order', 'payment', 'receipt',
  'engineering_change', 'other',
]

const DOC_TYPE_LABELS = {
  sales_order: '销售订单',
  purchase_order: '采购订单',
  purchase_requisition: '采购申请',
  sales_quotation: '销售报价单',
  sales_contract: '销售合同',
  sales_price_policy: '销售价格政策',
  purchase_price_policy: '采购价格政策',
  subcontract_order: '委外订单',
  payment: '付款单',
  receipt: '收款单',
  engineering_change: '工程变更',
  other: '其他单据',
}

/** 审批节点只允许具备业务写权限的角色，与审批中心的审批角色一致。 */
export const APPROVER_ROLES = [
  { id: 'admin', label: '系统管理员' },
  { id: 'accountant', label: '会计' },
]

/**
 * 内置默认流程：销售/采购订单、采购申请、工程变更与报价 / 合同 / 价格政策 / 委外订单启用审核，
 * 付款单、收款单与其他单据默认不启用，管理员可在设置中修改。
 * 统一审批覆盖的 5 类单据默认启用单会计节点并开启智能预审（金额阈值 0，不按金额提示）。
 */
const DEFAULT_FLOWS = [
  {
    doc_type: 'sales_order', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 500000, notify_roles: '',
  },
  {
    doc_type: 'purchase_order', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 500000, notify_roles: '',
  },
  // 采购申请默认走审批中心：会计单节点审核；金额取自申请明细合计，改明细会改变金额，因此只保留人工审核
  {
    doc_type: 'purchase_requisition', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 0, ai_amount_threshold: 0, notify_roles: '',
  },
  // 统一审批覆盖的 5 类单据：单会计节点 + 智能预审（规则 + 大模型），金额阈值 0
  {
    doc_type: 'sales_quotation', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 0, notify_roles: '',
  },
  {
    doc_type: 'sales_contract', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 0, notify_roles: '',
  },
  {
    doc_type: 'sales_price_policy', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 0, notify_roles: '',
  },
  {
    doc_type: 'purchase_price_policy', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 0, notify_roles: '',
  },
  {
    doc_type: 'subcontract_order', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 1, ai_amount_threshold: 0, notify_roles: '',
  },
  {
    doc_type: 'payment', enabled: 0, require_approval: 1, nodes: [],
    ai_precheck: 0, ai_amount_threshold: 500000, notify_roles: '',
  },
  {
    doc_type: 'receipt', enabled: 0, require_approval: 1, nodes: [],
    ai_precheck: 0, ai_amount_threshold: 500000, notify_roles: '',
  },
  // 工程变更默认走审批中心：会计单节点审核；变更没有金额，预审阈值 0 且关闭规则预审，避免阻断提交
  {
    doc_type: 'engineering_change', enabled: 1, require_approval: 1,
    nodes: [{ role: 'accountant', user_id: null, label: '' }],
    ai_precheck: 0, ai_amount_threshold: 0, notify_roles: '',
  },
  {
    doc_type: 'other', enabled: 0, require_approval: 1, nodes: [],
    ai_precheck: 0, ai_amount_threshold: 500000, notify_roles: '',
  },
]

/**
 * 升级前的初始流程配置：统一审批覆盖上线前，销售合同默认停用且没有节点。
 * 只在流程仍与旧初始配置完全一致时按新默认启用，用户已保存的配置不覆盖。
 */
const LEGACY_DEFAULT_FLOWS = [
  {
    doc_type: 'sales_contract', enabled: 0, require_approval: 1, nodes: [],
    ai_precheck: 0, ai_amount_threshold: 500000, notify_roles: '',
  },
]

const MAX_NODES = 10
const MAX_NODE_LABEL = 30
const AI_PRECHECK_STATUS_LABELS = {
  pass: '预审通过',
  warn: '预审关注',
  block: '预审阻断',
}

export function approvalDocTypeLabel(type) {
  return DOC_TYPE_LABELS[text(type)] || text(type)
}

export function approverRoleLabel(role) {
  const found = APPROVER_ROLES.find((item) => item.id === text(role))
  return found ? found.label : text(role)
}

export function aiPrecheckStatusLabel(status) {
  return AI_PRECHECK_STATUS_LABELS[text(status)] || (text(status) ? text(status) : '未预审')
}

export function isApprovalDocType(docType) {
  return APPROVAL_DOC_TYPES.includes(text(docType))
}

function defaultFlowOf(docType) {
  return DEFAULT_FLOWS.find((item) => item.doc_type === text(docType)) || null
}

function parseJson(value, fallback) {
  try {
    const parsed = JSON.parse(text(value, 'null'))
    return parsed === null || parsed === undefined ? fallback : parsed
  } catch {
    return fallback
  }
}

function userRowOf(db, userId) {
  return get(db, 'SELECT id, username, display_name, role, status FROM users WHERE id = ?', [int(userId)])
}

export function activeUsers(db) {
  return all(db, "SELECT id, username, display_name, role FROM users WHERE status = 'active' ORDER BY id")
    .map((row) => ({
      id: int(row.id),
      username: text(row.username),
      display_name: text(row.display_name, text(row.username)),
      role: text(row.role),
      role_label: approverRoleLabel(row.role),
    }))
}

/** 节点审批人展示名：指定用户优先取账号名，角色节点取角色中文名。 */
export function nodeAssigneeLabel(db, node) {
  const source = node && typeof node === 'object' ? node : {}
  if (int(source.user_id)) {
    const user = userRowOf(db, source.user_id)
    if (user) return text(user.display_name, text(user.username, '指定用户'))
  }
  if (text(source.role)) return approverRoleLabel(source.role)
  return '未指定审批人'
}

function normalizeStoredNode(db, node, index) {
  const source = node && typeof node === 'object' ? node : {}
  const userId = int(source.user_id)
  const role = text(source.role)
  const label = text(source.label, text(source.name))
  return {
    label: text(label).slice(0, MAX_NODE_LABEL),
    role: userId ? '' : role,
    user_id: userId || null,
    index: index + 1,
    assignee_label: nodeAssigneeLabel(db, { role: userId ? '' : role, user_id: userId || null }),
    status: 'pending',
  }
}

/** 校验并规范化入参节点：保存节点名、审批人类型（角色或指定用户），索引从 1 开始。 */
function normalizeInputNodes(db, inputNodes) {
  if (inputNodes === undefined || inputNodes === null) return null
  if (!Array.isArray(inputNodes)) throw new Error('审批节点必须是数组。')
  if (inputNodes.length > MAX_NODES) throw new Error('审批节点最多 ' + MAX_NODES + ' 个。')
  return inputNodes.map((input, index) => {
    const source = input && typeof input === 'object' ? input : {}
    const label = text(source.label, text(source.name))
    if (label.length > MAX_NODE_LABEL) throw new Error('第 ' + (index + 1) + ' 个节点名称不能超过 ' + MAX_NODE_LABEL + ' 个字符。')
    const rawUserId = source.user_id
    const userId = rawUserId === undefined || rawUserId === null || rawUserId === '' ? 0 : int(rawUserId)
    const role = text(source.role)
    if (userId) {
      const user = userRowOf(db, userId)
      if (!user) throw new Error('第 ' + (index + 1) + ' 个节点指定的用户不存在：' + rawUserId)
      if (text(user.status) !== 'active') throw new Error('第 ' + (index + 1) + ' 个节点指定的用户已停用：' + text(user.display_name, user.username))
      return { label, role: '', user_id: userId }
    }
    if (!role) throw new Error('第 ' + (index + 1) + ' 个节点请选择审批角色或指定审批用户。')
    if (!APPROVER_ROLES.some((item) => item.id === role)) {
      throw new Error('第 ' + (index + 1) + ' 个节点角色不合法：' + role)
    }
    return { label, role, user_id: null }
  })
}

function normalizeNotifyRoles(input) {
  const raw = Array.isArray(input) ? input : text(input).split(',')
  const roles = []
  for (const item of raw) {
    const role = text(item)
    if (!role) continue
    if (!APPROVER_ROLES.some((found) => found.id === role)) throw new Error('通知角色不合法：' + role)
    if (!roles.includes(role)) roles.push(role)
  }
  return roles
}

function flowRowOf(db, docType) {
  return get(db, 'SELECT * FROM approval_flows WHERE doc_type = ?', [text(docType)])
}

function normalizeFlowRow(db, row) {
  const nodes = parseJson(row.nodes_json, [])
  const normalizedNodes = Array.isArray(nodes) ? nodes.map((node, index) => normalizeStoredNode(db, node, index)) : []
  return {
    id: int(row.id),
    doc_type: text(row.doc_type),
    doc_type_label: approvalDocTypeLabel(row.doc_type),
    enabled: bool(row.enabled, false),
    require_approval: bool(row.require_approval, true),
    nodes: normalizedNodes,
    node_count: normalizedNodes.length,
    ai_precheck: bool(row.ai_precheck, false),
    ai_amount_threshold: round2(num(row.ai_amount_threshold, 0)),
    notify_roles: normalizeNotifyRoles(row.notify_roles),
    notify_role_labels: normalizeNotifyRoles(row.notify_roles).map((role) => approverRoleLabel(role)),
    updated_at: text(row.updated_at),
  }
}

/** 把内置默认配置写进已有流程行：种子补齐、旧初始配置升级与「恢复默认」共用同一套字段。 */
function applyDefaultFlow(db, def) {
  run(db, `UPDATE approval_flows SET enabled = ?, require_approval = ?, nodes_json = ?, ai_precheck = ?,
    ai_amount_threshold = ?, notify_roles = ?, updated_at = ? WHERE doc_type = ?`, [
    def.enabled, def.require_approval, JSON.stringify(def.nodes), def.ai_precheck,
    def.ai_amount_threshold, def.notify_roles, nowStamp(), def.doc_type,
  ])
}

/** 流程是否仍与升级前的初始配置完全一致：是则允许按新默认升级。 */
function isLegacyDefaultFlow(flow, legacy) {
  return flow.enabled === Boolean(legacy.enabled) &&
    flow.require_approval === Boolean(legacy.require_approval) &&
    flow.nodes.length === legacy.nodes.length &&
    flow.ai_precheck === Boolean(legacy.ai_precheck) &&
    flow.ai_amount_threshold === round2(legacy.ai_amount_threshold) &&
    flow.notify_roles.length === 0
}

/**
 * 幂等补齐内置默认流程：只插入缺失的单据类型，不覆盖用户已保存的配置；
 * 仍为旧初始配置的流程（如审批覆盖上线前的销售合同）按新默认启用。
 */
export function ensureApprovalFlowSeed(db) {
  let seeded = 0
  for (const def of DEFAULT_FLOWS) {
    if (flowRowOf(db, def.doc_type)) continue
    run(db, `INSERT INTO approval_flows
      (doc_type, enabled, require_approval, nodes_json, ai_precheck, ai_amount_threshold, notify_roles, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
      def.doc_type, def.enabled, def.require_approval, JSON.stringify(def.nodes), def.ai_precheck,
      def.ai_amount_threshold, def.notify_roles, nowStamp(),
    ])
    seeded += 1
  }
  let upgraded = 0
  for (const legacy of LEGACY_DEFAULT_FLOWS) {
    const row = flowRowOf(db, legacy.doc_type)
    const def = defaultFlowOf(legacy.doc_type)
    if (!row || !def) continue
    if (!isLegacyDefaultFlow(normalizeFlowRow(db, row), legacy)) continue
    applyDefaultFlow(db, def)
    upgraded += 1
  }
  return { seeded: seeded + upgraded > 0, flows: seeded + upgraded, inserted: seeded, upgraded }
}

function mustFlowRow(db, docType) {
  const type = text(docType)
  if (!isApprovalDocType(type)) throw new Error('不支持的单据类型：' + (type || '未填写'))
  ensureApprovalFlowSeed(db)
  const row = flowRowOf(db, type)
  if (!row) throw new Error('审批流程不存在：' + type)
  return row
}

/** 流程列表 + 角色 / 用户下拉选项，供设置页一次取全。 */
export function listApprovalFlows(db) {
  ensureApprovalFlowSeed(db)
  const rows = all(db, 'SELECT * FROM approval_flows ORDER BY id')
  return {
    rows: rows.map((row) => normalizeFlowRow(db, row)),
    roles: APPROVER_ROLES,
    users: activeUsers(db),
    doc_types: APPROVAL_DOC_TYPES.map((type) => ({ value: type, label: approvalDocTypeLabel(type) })),
  }
}

export function getApprovalFlow(db, docType) {
  const row = mustFlowRow(db, docType)
  return { flow: normalizeFlowRow(db, row), roles: APPROVER_ROLES, users: activeUsers(db) }
}

/**
 * 保存流程：校验节点、通知角色与阈值；启用流程必须至少 1 个节点。
 * 只更新请求体里出现的字段，页面可只提交改动项。
 */
export function updateApprovalFlow(db, docType, payload = {}) {
  const row = mustFlowRow(db, docType)
  const current = normalizeFlowRow(db, row)
  const body = payload && typeof payload === 'object' ? payload : {}
  const next = { ...current, notify_roles: [...current.notify_roles] }
  if (body.enabled !== undefined) next.enabled = bool(body.enabled, current.enabled)
  if (body.require_approval !== undefined) next.require_approval = bool(body.require_approval, current.require_approval)
  if (body.ai_precheck !== undefined) next.ai_precheck = bool(body.ai_precheck, current.ai_precheck)
  if (body.ai_amount_threshold !== undefined) {
    const threshold = num(body.ai_amount_threshold, NaN)
    if (!Number.isFinite(threshold) || threshold < 0) throw new Error('预审金额阈值必须是大于等于 0 的数字。')
    next.ai_amount_threshold = round2(threshold)
  }
  if (body.notify_roles !== undefined) next.notify_roles = normalizeNotifyRoles(body.notify_roles)
  const nodes = normalizeInputNodes(db, body.nodes)
  if (nodes) next.nodes = nodes
  if (next.enabled && next.nodes.length < 1) throw new Error('启用审批流程时至少需要 1 个审批节点。')
  run(db, `UPDATE approval_flows SET enabled = ?, require_approval = ?, nodes_json = ?, ai_precheck = ?,
    ai_amount_threshold = ?, notify_roles = ?, updated_at = ? WHERE doc_type = ?`, [
    next.enabled ? 1 : 0, next.require_approval ? 1 : 0,
    JSON.stringify(next.nodes.map((node) => ({ label: text(node.label), role: text(node.role), user_id: node.user_id ? int(node.user_id) : null }))),
    next.ai_precheck ? 1 : 0, next.ai_amount_threshold, next.notify_roles.join(','),
    nowStamp(), next.doc_type,
  ])
  return { flow: normalizeFlowRow(db, flowRowOf(db, next.doc_type)) }
}

/** 恢复单类单据的内置默认流程。 */
export function resetApprovalFlow(db, docType) {
  const row = mustFlowRow(db, docType)
  const def = defaultFlowOf(row.doc_type)
  if (!def) throw new Error('该单据类型没有内置默认流程：' + row.doc_type)
  applyDefaultFlow(db, def)
  return { flow: normalizeFlowRow(db, flowRowOf(db, def.doc_type)) }
}

const REQUISITION_FLOW_MARKER = 'requisition_flow_v1'

/**
 * 旧账套补采购申请默认流程：升级前的账套里 purchase_requisition 是「停用且没有节点」的初始配置，
 * 审批中心上线采购申请后再打开账套时按新默认启用会计单节点。只改仍为初始配置的流程，
 * 用户已启用、已配置节点或已改阈值的流程保持原样；app_meta 标记保证只补一次，重复打开幂等。
 */
export function backfillPurchaseRequisitionFlow(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = ?", [REQUISITION_FLOW_MARKER])
  if (marker && marker.value === '1') return { enabled: false, reason: '已初始化' }
  ensureApprovalFlowSeed(db)
  const row = flowRowOf(db, 'purchase_requisition')
  const def = defaultFlowOf('purchase_requisition')
  let enabled = false
  if (row && def) {
    const flow = normalizeFlowRow(db, row)
    if (!flow.enabled && !flow.nodes.length) {
      run(db, `UPDATE approval_flows SET enabled = ?, require_approval = ?, nodes_json = ?, ai_precheck = ?,
        ai_amount_threshold = ?, notify_roles = ?, updated_at = ? WHERE doc_type = 'purchase_requisition'`, [
        def.enabled, def.require_approval, JSON.stringify(def.nodes), def.ai_precheck,
        def.ai_amount_threshold, def.notify_roles, nowStamp(),
      ])
      enabled = true
    }
  }
  run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [REQUISITION_FLOW_MARKER, '1'])
  const updated = flowRowOf(db, 'purchase_requisition')
  return { enabled, flow: updated ? normalizeFlowRow(db, updated) : null }
}

/** 内部读取：只返回启用中的流程，没有配置或未启用时返回 null，调用方回退旧单节点逻辑。 */
export function enabledFlowOf(db, docType) {
  try {
    ensureApprovalFlowSeed(db)
    const row = flowRowOf(db, docType)
    if (!row) return null
    const flow = normalizeFlowRow(db, row)
    return flow.enabled ? flow : null
  } catch {
    return null
  }
}

/** 单据是否要求先审批通过才能确认；没有流程配置时返回 false 保持旧行为。 */
export function orderApprovalRequired(db, docType) {
  const flow = enabledFlowOf(db, docType)
  return Boolean(flow && flow.require_approval)
}

const ORDER_APPROVAL_STATUS_LABELS = {
  none: '未提交审核',
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  cancelled: '已撤销',
}

/**
 * 订单确认门槛：流程启用且要求审核时，订单审批状态必须是 approved 才能确认；
 * 没有流程配置或流程关闭审核时保持旧行为，不影响已有账套的确认流程。
 */
export function assertDocApprovalBefore(db, docType, doc, actionLabel) {
  if (!orderApprovalRequired(db, docType)) return true
  const status = text(doc && doc.approval_status, 'none')
  if (status === 'approved') return true
  const typeLabel = DOC_TYPE_LABELS[docType] || '单据'
  const statusLabel = ORDER_APPROVAL_STATUS_LABELS[status] || status
  throw new Error('该' + typeLabel + '需审批通过后才能' + (actionLabel || '确认') + '（当前审批状态：' + statusLabel +
    '）。请先发起审批，审批通过后再操作。')
}

export function assertOrderConfirmApproval(db, docType, order) {
  return assertDocApprovalBefore(db, docType, order, '确认')
}

function hitOf(code, level, label, detail, origin) {
  return { code, level, label, detail, source: text(origin, 'rule') }
}

function orderRowOf(db, docType, docId) {
  if (!int(docId)) return null
  if (text(docType) === 'sales_order') return get(db, 'SELECT * FROM sales_orders WHERE id = ?', [int(docId)])
  if (text(docType) === 'purchase_order') return get(db, 'SELECT * FROM purchase_orders WHERE id = ?', [int(docId)])
  // 采购申请同样按申请单含税合计核对审批金额，管理员启用规则预审后才生效
  if (text(docType) === 'purchase_requisition') return get(db, 'SELECT * FROM purchase_requisitions WHERE id = ?', [int(docId)])
  return null
}

function moneyLabel(value) {
  const number = round2(value)
  return '¥' + number.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/**
 * 规则预审：金额阈值、销售订单客户信用、重复待审批、审批金额与单据金额一致性。
 * 结论合并进 ai_precheck_json；block 时由创建流程默认拒绝提交（管理员可确认后强制提交）。
 */
export function rulePrecheckOf(db, input = {}, flow = null) {
  const source = input && typeof input === 'object' ? input : {}
  const docType = text(source.doc_type, source.docType)
  const docId = int(source.doc_id, int(source.docId))
  const docNumber = text(source.doc_number, text(source.docNumber))
  const amount = round2(num(source.amount, 0))
  const config = flow && typeof flow === 'object' ? flow : {}
  const threshold = round2(num(config.ai_amount_threshold, 0))
  const hits = []
  if (threshold > 0 && amount > threshold) {
    hits.push(hitOf('amount_threshold', 'warn', '金额超过预审阈值',
      '审批金额 ' + moneyLabel(amount) + ' 超过流程阈值 ' + moneyLabel(threshold) + '，需审批人复核。'))
  }
  const duplicate = get(db, `SELECT number, status FROM approval_requests
    WHERE doc_type = ? AND status = 'pending' AND (doc_number = ? OR (doc_id IS NOT NULL AND doc_id = ?))
    ORDER BY id DESC LIMIT 1`, [docType, docNumber, docId || null])
  if (duplicate) {
    hits.push(hitOf('duplicate_pending', 'block', '重复待审批',
      '该单据已有待审批申请（' + text(duplicate.number) + '），请先处理后再提交。'))
  }
  const order = orderRowOf(db, docType, docId)
  if (order) {
    const orderTotal = round2(num(order.total, 0))
    if (Math.abs(amount - orderTotal) > 0.01) {
      hits.push(hitOf('amount_mismatch', 'block', '审批金额与单据金额不一致',
        '审批金额 ' + moneyLabel(amount) + '，单据 ' + text(order.number) + ' 含税金额 ' + moneyLabel(orderTotal) + '。'))
    }
    if (docType === 'sales_order') {
      const customer = get(db, 'SELECT * FROM customers WHERE id = ?', [int(order.customer_id)])
      const creditLimit = round2(num(customer ? customer.credit_limit : 0, 0))
      if (customer && creditLimit > 0) {
        const exposureRow = get(db, `SELECT COALESCE(SUM(balance), 0) AS n FROM receivables
          WHERE customer_id = ? AND status IN ('open', 'partial')`, [int(customer.id)])
        const outstanding = round2(num(exposureRow ? exposureRow.n : 0, 0))
        const exposure = round2(outstanding + amount)
        if (exposure > creditLimit) {
          hits.push(hitOf('customer_credit', 'block', '客户信用额度不足',
            '客户「' + text(customer.name) + '」应收余额 ' + moneyLabel(outstanding) + ' + 本单 ' + moneyLabel(amount) +
            ' 超过信用额度 ' + moneyLabel(creditLimit) + '。'))
        }
      }
    }
  }
  const status = hits.some((hit) => hit.level === 'block') ? 'block' : (hits.length ? 'warn' : 'pass')
  const summary = status === 'pass'
    ? '规则预审通过，未命中风险项'
    : '规则预审命中 ' + hits.length + ' 项：' + hits.map((hit) => hit.label).join('、')
  return {
    status,
    threshold,
    hits,
    summary,
    rule_status: status,
    at: nowStamp(),
  }
}

/** 模型预审超时：超过该时长必须回退规则预审，不能阻塞审批提交。 */
export const AI_PRECHECK_TIMEOUT_MS = 8000

const AI_PRECHECK_SYSTEM = [
  '你是制造业 ERP 的审批预审助手，只做风险提示，不做审批决定，也不输出阻断结论。',
  '根据单据摘要与规则预审命中项输出严格 JSON（不要 Markdown 代码块、不要解释）：',
  '{"summary":"一句话中文结论","risk_level":"pass|warn","recommendation":"给审批人的中文建议","hits":[{"label":"风险点","detail":"判断依据"}]}',
  'risk_level 只能是 pass 或 warn；hits 最多 5 条，没有风险时返回空数组；不要编造单据之外的客户或金额。',
].join('\n')

/** 宿主模型服务：ctx.llm 与 ctx.get('llm') 两种取法都兼容，探测失败视为没有模型。 */
export function llmOf(ctx) {
  const source = ctx && typeof ctx === 'object' ? ctx : null
  if (!source) return null
  try {
    if (source.llm && typeof source.llm.complete === 'function') return source.llm
    if (typeof source.get === 'function') {
      const service = source.get('llm')
      if (service && typeof service.complete === 'function') return service
    }
  } catch {
    // 探测失败按没有模型服务处理
  }
  return null
}

function clippedText(value, limit) {
  const result = text(value).replace(/\s+/g, ' ').trim()
  if (!result) return ''
  return result.length > limit ? result.slice(0, limit) + '…' : result
}

/** 模型调用加上限：可用性探测与补全共用同一段预算，超时后忽略未完成的请求。 */
function withinTimeout(promise, timeoutMs) {
  let timer = null
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('模型调用超时（' + timeoutMs + ' ms）')), timeoutMs)
  })
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

/** 从模型输出里取 JSON：模型常把 JSON 包在说明文字或 Markdown 代码块里，取首尾大括号之间的内容。 */
function modelJsonOf(raw) {
  const source = text(raw)
  if (!source) throw new Error('模型返回为空')
  const start = source.indexOf('{')
  const end = source.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('模型输出没有合法 JSON')
  return JSON.parse(source.slice(start, end + 1))
}

/** 模型命中项一律按关注处理（level=warn），避免模型把提示升级成硬阻断。 */
function modelHitsOf(list) {
  if (!Array.isArray(list)) return []
  const hits = []
  for (const item of list.slice(0, 5)) {
    const source = item && typeof item === 'object' ? item : {}
    const label = clippedText(source.label, 60)
    if (!label) continue
    hits.push(hitOf('llm_' + (hits.length + 1), 'warn', label, clippedText(source.detail, 300) || label, 'llm'))
  }
  return hits
}

function precheckPromptOf(input, flow, rule) {
  const threshold = round2(num(flow && flow.ai_amount_threshold, 0))
  return [
    '单据类型：' + approvalDocTypeLabel(input.doc_type),
    '单据编号：' + text(input.doc_number, '—'),
    '审批标题：' + text(input.title, '—'),
    '申请人：' + text(input.applicant, '—'),
    '审批金额：' + moneyLabel(input.amount),
    '流程预审阈值：' + (threshold > 0 ? moneyLabel(threshold) : '未设置（0 表示不按金额提示）'),
    '规则预审结论：' + (rule.status === 'block' ? '阻断' : rule.status === 'warn' ? '关注' : '通过'),
    '规则命中项：' + (rule.hits.length ? rule.hits.map((hit) => hit.label + '（' + hit.detail + '）').join('；') : '无'),
    '备注：' + text(input.remark, '无'),
    '',
    '请结合金额合理性、付款与交付条件、交易对手信用与单据完整性给出预审意见；只提提示，不要给出阻断结论。',
  ].join('\n')
}

/**
 * 智能预审：先跑本地规则，再在流程开启预审且模型可用时补充大模型结论。
 * 规则 block 仍然阻断；模型只输出摘要 / 建议 / 关注项，命中项一律降级为 warn。
 * 模型不可用、调用失败、输出无法解析或超过 8 秒时回退规则结论，并在返回里记录
 * engine（llm / rule）、model_available、fallback_reason 与 latency_ms 供页面展示。
 */
export async function runAiPrecheck(db, input = {}, flow = null, options = {}) {
  const source = input && typeof input === 'object' ? input : {}
  const config = flow && typeof flow === 'object' ? flow : {}
  const rule = rulePrecheckOf(db, source, config)
  const result = {
    ...rule,
    engine: 'rule',
    label: '智能预审（规则）',
    model_available: false,
    fallback_reason: '',
    latency_ms: 0,
  }
  if (!bool(config.ai_precheck, false)) return result
  const llm = options && options.llm ? options.llm : null
  if (!llm || typeof llm.complete !== 'function') {
    return { ...result, fallback_reason: '宿主未提供模型服务' }
  }
  const timeoutMs = Math.max(1000, int(options && options.timeoutMs, AI_PRECHECK_TIMEOUT_MS) || AI_PRECHECK_TIMEOUT_MS)
  const startedAt = Date.now()
  let available = false
  let rawOutput = null
  try {
    rawOutput = await withinTimeout((async () => {
      available = typeof llm.available === 'function' ? Boolean(await llm.available()) : true
      if (!available) return null
      return await llm.complete({
        system: AI_PRECHECK_SYSTEM,
        prompt: precheckPromptOf(source, config, rule),
        temperature: 0.1,
        maxTokens: 600,
      })
    })(), timeoutMs)
  } catch (error) {
    const message = text(error && error.message, '未知错误')
    const reason = /超时/.test(message)
      ? '模型调用超时（' + timeoutMs + ' ms），已回退规则预审'
      : '模型调用失败：' + message + '，已回退规则预审'
    return { ...result, model_available: available, fallback_reason: reason, latency_ms: Date.now() - startedAt }
  }
  const latency = Date.now() - startedAt
  if (!rawOutput) {
    return {
      ...result,
      model_available: available,
      fallback_reason: '模型服务不可用，已回退规则预审',
      latency_ms: latency,
    }
  }
  let completion = null
  try {
    completion = modelJsonOf(rawOutput)
  } catch (error) {
    const message = text(error && error.message, '未知错误')
    return {
      ...result,
      model_available: available,
      fallback_reason: '模型输出无法解析：' + message + '，已回退规则预审',
      latency_ms: latency,
    }
  }
  try {
    const summary = clippedText(completion.summary, 300)
    if (!summary) throw new Error('模型输出缺少 summary')
    const riskInput = text(completion.risk_level)
    const modelHits = modelHitsOf(completion.hits)
    const modelWarn = riskInput === 'warn' || riskInput === 'block' || modelHits.length > 0
    const hits = [...rule.hits, ...modelHits]
    const status = rule.status === 'block' ? 'block' : ((rule.status === 'warn' || modelWarn) ? 'warn' : 'pass')
    const rulePart = rule.hits.length
      ? '；规则预审命中 ' + rule.hits.length + ' 项：' + rule.hits.map((hit) => hit.label).join('、')
      : '；规则预审未命中风险项'
    return {
      ...result,
      engine: 'llm',
      label: '智能预审（大模型+规则）',
      status,
      hits,
      summary: '大模型预审：' + summary + rulePart,
      recommendation: clippedText(completion.recommendation, 300),
      model_available: true,
      fallback_reason: '',
      latency_ms: latency,
      model_risk_level: riskInput,
      model_block_downgraded: riskInput === 'block',
      at: nowStamp(),
    }
  } catch (error) {
    const message = text(error && error.message, '未知错误')
    return {
      ...result,
      model_available: available,
      fallback_reason: '模型输出无法解析：' + message + '，已回退规则预审',
      latency_ms: latency,
    }
  }
}
