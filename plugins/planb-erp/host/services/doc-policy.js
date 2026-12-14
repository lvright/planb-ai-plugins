/**
 * 单据来源管控：全局设置单据允许独立创建、建议从上游下推，还是必须由上游下推 / 引入。
 *
 * 设置保存在 app_meta.doc_source_policy（JSON），按账套生效，系统管理员维护；
 * 上游候选查询直接读业务表返回可引入的明细，实际写入仍由各单据 service 负责，
 * 本模块只提供策略读取、校验与候选数据，不写业务单据。
 */
import { all, get, int, nowStamp, round2, run, text } from './common.js'

const META_KEY = 'doc_source_policy'

export const SOURCE_MODES = ['free', 'suggest', 'required']

export const SOURCE_MODE_LABELS = {
  free: '自由创建',
  suggest: '建议下推',
  required: '必须下推',
}

export const SOURCE_MODE_HINTS = {
  free: '不校验来源，可直接新建，也可以从上游下推或引入。',
  suggest: '默认可直接新建；从上游下推或引入时会自动登记单据链路，便于联查。',
  required: '禁止独立新建，必须由上游单据下推或在新建时引入上游单据。',
}

/**
 * 受管控的单据类型与上游来源：page 供前端跳转，importable 表示已接入新建时的「引入上游单据」选单。
 * 未接入选单的类型仍可由上游页面下推生成，来源校验按 body 上的业务关联字段判断。
 */
export const SOURCE_DOC_TYPES = [
  {
    type: 'purchase_order', label: '采购订单', page: 'purchase-orders',
    sources: [{ type: 'purchase_requisition', label: '采购申请单', importable: true }],
  },
  {
    type: 'sales_order', label: '销售订单', page: 'sales-orders',
    sources: [{ type: 'sales_quotation', label: '销售报价单' }, { type: 'sales_contract', label: '销售合同' }],
  },
  {
    type: 'sales_outbound', label: '销售出库单', page: 'sales-outbounds',
    sources: [{ type: 'sales_order', label: '销售订单' }, { type: 'sales_delivery', label: '发货通知单' }],
  },
  {
    type: 'sales_invoice', label: '销售发票', page: 'sales-invoices',
    sources: [{ type: 'sales_order', label: '销售订单' }],
  },
  {
    type: 'purchase_inbound', label: '采购入库单', page: 'purchase-inbounds',
    sources: [{ type: 'purchase_order', label: '采购订单' }],
  },
  {
    type: 'purchase_invoice', label: '采购发票', page: 'purchase-invoices',
    sources: [{ type: 'purchase_order', label: '采购订单' }],
  },
]

/** 各单据新建 payload 上表示「已从上游引入」的字段：任一字段有有效主键即视为有来源。 */
const SOURCE_BODY_KEYS = {
  purchase_order: ['requisition_id', 'inquiry_id'],
  sales_order: ['quotation_id', 'contract_id'],
  sales_outbound: ['order_id'],
  sales_invoice: ['order_id'],
  purchase_inbound: ['order_id'],
  purchase_invoice: ['order_id'],
}

function sourceTypeOf(type) {
  return SOURCE_DOC_TYPES.find((item) => item.type === text(type)) || null
}

function modeOf(value, fallback) {
  const mode = text(value)
  return SOURCE_MODES.includes(mode) ? mode : fallback
}

export function defaultDocPolicy() {
  const types = {}
  for (const item of SOURCE_DOC_TYPES) types[item.type] = 'suggest'
  return { default_mode: 'suggest', types, updated_at: '', updated_by: '' }
}

function parsePolicy(db) {
  const raw = get(db, 'SELECT value FROM app_meta WHERE key = ?', [META_KEY])
  let saved = {}
  try {
    saved = raw && raw.value ? JSON.parse(raw.value) : {}
  } catch (error) {
    saved = {}
  }
  const fallback = defaultDocPolicy()
  const base = saved && typeof saved === 'object' ? saved : {}
  const types = {}
  for (const item of SOURCE_DOC_TYPES) {
    types[item.type] = modeOf(base.types && base.types[item.type], fallback.types[item.type])
  }
  return {
    default_mode: modeOf(base.default_mode, fallback.default_mode),
    types,
    updated_at: text(base.updated_at),
    updated_by: text(base.updated_by),
  }
}

function presentPolicy(policy) {
  return {
    default_mode: policy.default_mode,
    default_mode_label: SOURCE_MODE_LABELS[policy.default_mode] || policy.default_mode,
    updated_at: policy.updated_at,
    updated_by: policy.updated_by,
    modes: SOURCE_MODES.map((mode) => ({
      value: mode, label: SOURCE_MODE_LABELS[mode], hint: SOURCE_MODE_HINTS[mode],
    })),
    types: SOURCE_DOC_TYPES.map((item) => ({
      type: item.type,
      label: item.label,
      page: item.page,
      mode: policy.types[item.type] || policy.default_mode,
      mode_label: SOURCE_MODE_LABELS[policy.types[item.type] || policy.default_mode],
      sources: item.sources.map((source) => ({
        type: source.type, label: source.label, importable: Boolean(source.importable),
      })),
    })),
  }
}

/** 全局单据来源策略：默认模式与各单据类型模式一起返回，前端设置页与各单据新建页共用。 */
export function docSourcePolicy(db) {
  return presentPolicy(parsePolicy(db))
}

/** 保存全局策略：只接受受管控的单据类型与三种模式，未提交的类型保留原值。 */
export function saveDocSourcePolicy(db, payload = {}, actor) {
  const input = payload && typeof payload === 'object' ? payload : {}
  const current = parsePolicy(db)
  const next = {
    default_mode: input.default_mode === undefined ? current.default_mode : modeOf(input.default_mode, current.default_mode),
    types: { ...current.types },
    updated_at: nowStamp(),
    updated_by: text(actor && (actor.display_name || actor.username)),
  }
  if (input.types && typeof input.types === 'object') {
    for (const item of SOURCE_DOC_TYPES) {
      if (input.types[item.type] === undefined) continue
      next.types[item.type] = modeOf(input.types[item.type], next.types[item.type])
    }
  }
  run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [META_KEY, JSON.stringify(next)])
  return { policy: presentPolicy(next) }
}

/** 单据类型当前的来源策略。 */
export function policyOf(db, docType) {
  const meta = sourceTypeOf(docType)
  if (!meta) throw new Error('不支持的来源管控单据类型：' + (text(docType) || '未填写'))
  const policy = parsePolicy(db)
  const mode = policy.types[meta.type] || policy.default_mode
  return {
    type: meta.type,
    label: meta.label,
    mode,
    mode_label: SOURCE_MODE_LABELS[mode] || mode,
    sources: meta.sources,
  }
}

/**
 * 新建单据时的来源校验：required 模式必须带上游来源字段，否则以中文原因拒绝；
 * 其余模式放行并返回策略，供页面提示或审计使用。更新草稿不调用本函数。
 */
export function assertDocSourcePolicy(db, docType, body) {
  const policy = policyOf(db, docType)
  if (policy.mode !== 'required') return { allowed: true, ...policy }
  const keys = SOURCE_BODY_KEYS[policy.type] || []
  const source = body && typeof body === 'object' ? body : {}
  const provided = keys.some((key) => int(source[key]) > 0)
  if (!provided) {
    const labels = policy.sources.map((item) => '「' + item.label + '」').join('、')
    throw new Error('「' + policy.label + '」的来源管控为「必须下推」：请从' + labels +
      '下推，或在新建时先引入上游单据，不能独立创建。管理员可在「系统设置 · 单据来源管控」调整该策略。')
  }
  return { allowed: true, ...policy }
}

function listQueryOf(query, defaults = {}) {
  const page = Math.max(1, int(query && query.page, 1))
  const pageSize = Math.min(200, Math.max(1, int(query && query.pageSize, defaults.pageSize || 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function requisitionLinesOf(db, requisitionIds) {
  if (!requisitionIds.length) return new Map()
  const rows = all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_requisition_lines l LEFT JOIN materials m ON m.id = l.material_id ' +
    'WHERE l.requisition_id IN (' + requisitionIds.map(() => '?').join(', ') + ') ORDER BY l.id', requisitionIds)
  const map = new Map()
  for (const row of rows) {
    const key = Number(row.requisition_id)
    if (!map.has(key)) map.set(key, [])
    map.get(key).push({
      id: Number(row.id),
      material_id: Number(row.material_id),
      material_code: text(row.material_code),
      material_name: text(row.material_name),
      material_spec: text(row.material_spec),
      unit: text(row.unit),
      qty: round2(row.qty),
      price: round2(row.price),
      tax_rate: round2(row.tax_rate),
      amount: round2(row.amount),
      tax_amount: round2(row.tax_amount),
      total: round2(row.total),
      remark: text(row.remark),
    })
  }
  return map
}

/**
 * 新建时可选的上游单据：当前接入采购订单 ← 采购申请单。
 * 只返回审批通过且未转单的申请单，整单选入后可在采购订单草稿里改数量、单价与供应商。
 */
function purchaseRequisitionCandidates(db, query = {}) {
  const clauses = ["r.status = 'approved'", '(r.order_id IS NULL OR r.order_id = 0)']
  const params = []
  const keyword = text(query && query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(r.number LIKE ? OR r.applicant LIKE ? OR r.remark LIKE ? OR d.name LIKE ?)')
    params.push(like, like, like, like)
  }
  const where = ' WHERE ' + clauses.join(' AND ')
  const from = ' FROM purchase_requisitions r LEFT JOIN departments d ON d.id = r.department_id'
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + from + where, params)
  const { page, pageSize, offset } = listQueryOf(query)
  const rows = all(db, 'SELECT r.*, d.code AS department_code, d.name AS department_name' + from + where +
    ' ORDER BY r.date DESC, r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  const lines = requisitionLinesOf(db, rows.map((row) => Number(row.id)))
  return {
    total: int(totalRow && totalRow.n),
    page,
    pageSize,
    rows: rows.map((row) => ({
      id: Number(row.id),
      number: text(row.number),
      date: text(row.date),
      status: text(row.status),
      status_label: '已审批',
      applicant: text(row.applicant),
      department_name: text(row.department_name),
      remark: text(row.remark),
      amount: round2(row.amount),
      total: round2(row.total),
      lines: lines.get(Number(row.id)) || [],
    })),
  }
}

/** 上游候选统一入口：按目标单据类型返回可选上游单据与明细，未接入时给出中文说明。 */
export function upstreamCandidates(db, docType, query = {}) {
  const policy = policyOf(db, docType)
  if (policy.type === 'purchase_order') {
    const result = purchaseRequisitionCandidates(db, query || {})
    return { ...result, source_type: 'purchase_requisition', source_label: '采购申请单', target_type: policy.type, policy }
  }
  const labels = policy.sources.map((item) => item.label).join('、')
  throw new Error('「' + policy.label + '」暂未接入新建时选单，请在' + labels + '页面使用下推生成。')
}
