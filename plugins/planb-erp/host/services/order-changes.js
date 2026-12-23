/**
 * 订单变更服务：销售订单 / 采购订单 / 生产订单的变更单、前后快照对比与审批应用。
 *
 * 变更单创建时读取订单当前头与明细生成 before 快照，after 快照由服务端按可变更字段重建
 * （数量、单价、税率、交期、备注等），未应用前不改原订单。状态机为
 * 草稿 → 已提交 → 已批准 → 已应用，已驳回与已作废终止；应用在事务内按 after 快照更新
 * 订单头与明细，并校验订单未关闭、会计期间未结账、变更后数量不低于已执行数量，
 * 应用后不可重复应用。金额重算规则与销售 / 采购订单服务保持同一口径：
 * 未税金额 = 数量 × 单价，税额 = 未税金额 × 税率，价税合计 = 未税 + 税额。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, parseJson, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'

export const ORDER_CHANGE_TYPES = ['sales_order', 'purchase_order', 'work_order']
export const ORDER_CHANGE_STATUSES = ['draft', 'submitted', 'approved', 'rejected', 'applied', 'cancelled']

const TYPE_LABELS = {
  sales_order: '销售订单',
  purchase_order: '采购订单',
  work_order: '生产订单',
}

const STATUS_LABELS = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已批准',
  rejected: '已驳回',
  applied: '已应用',
  cancelled: '已作废',
}

const PRIORITIES = ['normal', 'high', 'urgent']
const PRIORITY_LABELS = { normal: '普通', high: '加急', urgent: '特急' }
const DATE_FIELDS = new Set(['delivery_date', 'arrival_date', 'plan_start', 'plan_end'])
const AMOUNT_TOTAL_FIELDS = ['amount', 'tax_amount', 'total']

/** 三种订单的可变更字段、明细表与执行数量字段；页面编辑范围与此一致。 */
const TYPE_CONFIG = {
  sales_order: {
    label: '销售订单',
    numberPrefix: 'BG-XS',
    table: 'sales_orders',
    lineTable: 'sales_order_lines',
    lineFk: 'order_id',
    headerFields: ['delivery_date', 'salesman', 'remark'],
    headerLabels: {
      delivery_date: '交期', salesman: '业务员', remark: '备注',
      amount: '未税金额', tax_amount: '税额', total: '价税合计',
    },
    lineFields: ['qty', 'price', 'tax_rate', 'remark'],
    derivedLineFields: ['amount', 'tax_amount', 'total'],
    lineLabels: {
      qty: '数量', price: '单价', tax_rate: '税率(%)', remark: '备注',
      amount: '未税金额', tax_amount: '税额', total: '价税合计',
    },
    executedFields: ['delivered_qty', 'invoiced_qty'],
    executedLabel: '已发货 / 已开票数量',
    amountFields: true,
    allowLineAdd: true,
  },
  purchase_order: {
    label: '采购订单',
    numberPrefix: 'BG-CG',
    table: 'purchase_orders',
    lineTable: 'purchase_order_lines',
    lineFk: 'order_id',
    headerFields: ['arrival_date', 'buyer', 'remark'],
    headerLabels: {
      arrival_date: '到货日期', buyer: '采购员', remark: '备注',
      amount: '未税金额', tax_amount: '税额', total: '价税合计',
    },
    lineFields: ['qty', 'price', 'tax_rate', 'remark'],
    derivedLineFields: ['amount', 'tax_amount', 'total'],
    lineLabels: {
      qty: '数量', price: '单价', tax_rate: '税率(%)', remark: '备注',
      amount: '未税金额', tax_amount: '税额', total: '价税合计',
    },
    executedFields: ['received_qty', 'invoiced_qty'],
    executedLabel: '已入库 / 已开票数量',
    amountFields: true,
    allowLineAdd: true,
  },
  work_order: {
    label: '生产订单',
    numberPrefix: 'BG-SC',
    table: 'work_orders',
    lineTable: 'work_order_materials',
    lineFk: 'work_order_id',
    headerFields: ['qty', 'plan_start', 'plan_end', 'workshop', 'priority', 'remark'],
    headerLabels: {
      qty: '计划数量', plan_start: '计划开工', plan_end: '计划完工',
      workshop: '车间', priority: '优先级', remark: '备注',
    },
    lineFields: ['required_qty', 'unit_cost'],
    derivedLineFields: ['amount'],
    lineLabels: { required_qty: '需求数量', unit_cost: '单位成本', amount: '金额' },
    executedFields: ['issued_qty'],
    executedLabel: '已领料数量',
    amountFields: false,
    allowLineAdd: false,
  },
}

/** 类型、状态与优先级字典：客户端页签、过滤器与详情标签共用。 */
export const ORDER_CHANGE_META = {
  types: ORDER_CHANGE_TYPES.map((id) => ({ id, label: TYPE_LABELS[id] })),
  statuses: ORDER_CHANGE_STATUSES.map((id) => ({ id, label: STATUS_LABELS[id] })),
  priorities: PRIORITIES.map((id) => ({ id, label: PRIORITY_LABELS[id] })),
}

function labelOf(map, key) {
  return map[text(key)] || text(key)
}

function configOf(orderType) {
  const config = TYPE_CONFIG[text(orderType)]
  if (!config) throw new Error('订单类型不合法：' + (text(orderType) || '未填写') + '（可选 sales_order / purchase_order / work_order）')
  return config
}

function orderTypeOf(input) {
  const value = text(input)
  if (!ORDER_CHANGE_TYPES.includes(value)) {
    throw new Error('订单类型不合法：' + (value || '未填写') + '（可选 sales_order / purchase_order / work_order）')
  }
  return value
}

function actorNameOf(actor) {
  const source = actor && typeof actor === 'object' ? actor : {}
  return text(source.display_name, text(source.username, '系统'))
}

function dateOf(input, label) {
  const value = text(input)
  if (!value) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(label + '格式必须是 YYYY-MM-DD：' + value)
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  const probe = new Date(year, month - 1, day)
  if (probe.getFullYear() !== year || probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    throw new Error(label + '不是有效日期：' + value)
  }
  return value
}

function materialOf(db, materialId, label) {
  const material = get(db, 'SELECT id, code, name, spec, unit, tax_rate FROM materials WHERE id = ?', [int(materialId)])
  if (!material) throw new Error(label + '物料不存在：' + text(materialId))
  return material
}

function changeRowOf(db, idInput) {
  return get(db, 'SELECT * FROM order_changes WHERE id = ?', [int(idInput)])
}

function mustChange(db, idInput) {
  const row = changeRowOf(db, idInput)
  if (!row) throw new Error('订单变更不存在：' + text(idInput))
  return row
}

/* ============================ 订单快照 ============================ */

function salesSnapshot(db, orderId) {
  const header = get(db, `SELECT o.*, c.code AS customer_code, c.name AS customer_name,
      c.short_name AS customer_short_name, w.name AS warehouse_name
    FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id
    LEFT JOIN warehouses w ON w.id = o.warehouse_id WHERE o.id = ?`, [orderId])
  if (!header) throw new Error('销售订单不存在：' + orderId)
  const lines = all(db, `SELECT l.*, m.code AS material_code, m.name AS material_name,
      m.spec AS material_spec, m.unit
    FROM sales_order_lines l LEFT JOIN materials m ON m.id = l.material_id
    WHERE l.order_id = ? ORDER BY l.id`, [orderId])
  return { header, lines: lines.map(salesLineOf) }
}

function salesLineOf(row) {
  return {
    line_id: Number(row.id),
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
    delivered_qty: round2(row.delivered_qty),
    invoiced_qty: round2(row.invoiced_qty),
    remark: text(row.remark),
  }
}

function purchaseSnapshot(db, orderId) {
  const header = get(db, `SELECT o.*, s.code AS supplier_code, s.name AS supplier_name,
      s.short_name AS supplier_short_name, w.name AS warehouse_name
    FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id
    LEFT JOIN warehouses w ON w.id = o.warehouse_id WHERE o.id = ?`, [orderId])
  if (!header) throw new Error('采购订单不存在：' + orderId)
  const lines = all(db, `SELECT l.*, m.code AS material_code, m.name AS material_name,
      m.spec AS material_spec, m.unit
    FROM purchase_order_lines l LEFT JOIN materials m ON m.id = l.material_id
    WHERE l.order_id = ? ORDER BY l.id`, [orderId])
  return { header, lines: lines.map(purchaseLineOf) }
}

function purchaseLineOf(row) {
  return {
    line_id: Number(row.id),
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
    received_qty: round2(row.received_qty),
    invoiced_qty: round2(row.invoiced_qty),
    remark: text(row.remark),
  }
}

function workOrderSnapshot(db, orderId) {
  const header = get(db, `SELECT w.*, m.code AS material_code, m.name AS material_name,
      m.spec AS material_spec, m.unit AS material_unit, b.code AS bom_code
    FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id
    LEFT JOIN boms b ON b.id = w.bom_id WHERE w.id = ?`, [orderId])
  if (!header) throw new Error('生产订单不存在：' + orderId)
  const lines = all(db, `SELECT wm.*, m.code AS material_code, m.name AS material_name,
      m.spec AS material_spec, m.unit
    FROM work_order_materials wm LEFT JOIN materials m ON m.id = wm.material_id
    WHERE wm.work_order_id = ? ORDER BY wm.id`, [orderId])
  return { header, lines: lines.map(workOrderLineOf) }
}

function workOrderLineOf(row) {
  return {
    line_id: Number(row.id),
    material_id: Number(row.material_id),
    material_code: text(row.material_code),
    material_name: text(row.material_name),
    material_spec: text(row.material_spec),
    unit: text(row.unit),
    required_qty: round2(row.required_qty),
    issued_qty: round2(row.issued_qty),
    unit_cost: round2(row.unit_cost),
    amount: round2(row.amount),
  }
}

function readOrderSnapshot(db, orderType, orderId) {
  const id = int(orderId)
  if (id < 1) throw new Error('订单 ID 不合法：' + text(orderId))
  if (orderType === 'sales_order') return salesSnapshot(db, id)
  if (orderType === 'purchase_order') return purchaseSnapshot(db, id)
  return workOrderSnapshot(db, id)
}

function currentOrderBrief(db, orderType, orderId) {
  const config = TYPE_CONFIG[text(orderType)]
  if (!config) return null
  try {
    const row = get(db, 'SELECT id, number, date, period, status FROM ' + config.table + ' WHERE id = ?', [int(orderId)])
    if (!row) return null
    return {
      id: Number(row.id),
      number: text(row.number),
      date: text(row.date),
      period: text(row.period),
      status: text(row.status),
    }
  } catch {
    return null
  }
}

/* ============================ 变更后快照构造 ============================ */

function headerValueOf(config, field, value, beforeHeader) {
  if (DATE_FIELDS.has(field)) return dateOf(value, config.headerLabels[field] || '日期')
  if (field === 'qty') {
    const qty = round2(value)
    if (!(qty > 0)) throw new Error(config.label + '变更后的计划数量必须大于零。')
    const completed = round2(beforeHeader.completed_qty)
    if (qty + 0.004 < completed) {
      throw new Error(config.label + '变更后的计划数量 ' + qty + ' 不能低于已完工数量 ' + completed + '。')
    }
    return qty
  }
  if (field === 'priority') {
    const priority = text(value, 'normal')
    if (!PRIORITIES.includes(priority)) {
      throw new Error('优先级不合法：' + priority + '（可选 normal / high / urgent）')
    }
    return priority
  }
  return text(value)
}

function buildAfterHeader(config, beforeHeader, input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const after = { ...beforeHeader }
  for (const field of config.headerFields) {
    if (source[field] === undefined) continue
    after[field] = headerValueOf(config, field, source[field], beforeHeader)
  }
  if (config.table === 'work_orders' && after.plan_start && after.plan_end && after.plan_start > after.plan_end) {
    throw new Error('计划开工日期不能晚于计划完工日期。')
  }
  return after
}

function taxRateOf(input, fallback, label) {
  const source = input === undefined || input === null || input === '' ? fallback : input
  const rate = round2(source)
  if (!(rate >= 0 && rate <= 100)) throw new Error(label + '税率应在 0 到 100 之间。')
  return rate
}

/** 销售 / 采购明细：数量、单价、税率、备注可改，金额按域内同一规则重算。 */
function mergeAmountLine(base, raw, label) {
  const qty = raw.qty === undefined ? base.qty : round2(raw.qty)
  if (!(qty > 0)) throw new Error(label + '数量必须大于零。')
  const price = raw.price === undefined ? base.price : round2(raw.price)
  if (price < 0) throw new Error(label + '单价不能为负数。')
  const taxRate = taxRateOf(raw.tax_rate === undefined ? raw.taxRate : raw.tax_rate, base.tax_rate, label)
  const amount = round2(qty * price)
  const taxAmount = round2(amount * taxRate / 100)
  return {
    ...base,
    qty,
    price,
    tax_rate: taxRate,
    amount,
    tax_amount: taxAmount,
    total: round2(amount + taxAmount),
    remark: raw.remark === undefined ? base.remark : text(raw.remark),
  }
}

function newAmountLine(db, config, raw, label) {
  const material = materialOf(db, raw.material_id === undefined ? raw.materialId : raw.material_id, label)
  const qty = round2(raw.qty)
  if (!(qty > 0)) throw new Error(label + '数量必须大于零。')
  const price = raw.price === undefined ? 0 : round2(raw.price)
  if (price < 0) throw new Error(label + '单价不能为负数。')
  const taxRate = taxRateOf(raw.tax_rate === undefined ? raw.taxRate : raw.tax_rate, material.tax_rate, label)
  const amount = round2(qty * price)
  const taxAmount = round2(amount * taxRate / 100)
  const executed = {}
  for (const field of config.executedFields) executed[field] = 0
  return {
    line_id: null,
    material_id: Number(material.id),
    material_code: text(material.code),
    material_name: text(material.name),
    material_spec: text(material.spec),
    unit: text(material.unit),
    qty,
    price,
    tax_rate: taxRate,
    amount,
    tax_amount: taxAmount,
    total: round2(amount + taxAmount),
    ...executed,
    remark: text(raw.remark),
  }
}

function mergeWorkOrderLine(base, raw, label) {
  const requiredQty = raw.required_qty === undefined && raw.requiredQty === undefined
    ? base.required_qty
    : round2(raw.required_qty === undefined ? raw.requiredQty : raw.required_qty)
  if (!(requiredQty > 0)) throw new Error(label + '需求数量必须大于零。')
  const unitCost = raw.unit_cost === undefined && raw.unitCost === undefined
    ? base.unit_cost
    : round2(raw.unit_cost === undefined ? raw.unitCost : raw.unit_cost)
  if (unitCost < 0) throw new Error(label + '单位成本不能为负数。')
  return { ...base, required_qty: requiredQty, unit_cost: unitCost, amount: round2(requiredQty * unitCost) }
}

function lineIdOf(raw) {
  if (raw.line_id !== undefined) return int(raw.line_id)
  if (raw.lineId !== undefined) return int(raw.lineId)
  return int(raw.id)
}

function buildAfterLines(db, config, beforeLines, input) {
  const list = Array.isArray(input) ? input : null
  if (list === null) return beforeLines.map((line) => ({ ...line }))
  const beforeById = new Map(beforeLines.map((line) => [String(line.line_id), line]))
  const seen = new Set()
  const after = []
  for (let index = 0; index < list.length; index += 1) {
    const raw = list[index] && typeof list[index] === 'object' ? list[index] : {}
    const label = '第 ' + (index + 1) + ' 行明细'
    const lineId = lineIdOf(raw)
    if (lineId > 0) {
      const base = beforeById.get(String(lineId))
      if (!base) throw new Error(label + '不属于当前' + config.label + '：明细 ID ' + lineId)
      if (seen.has(String(lineId))) throw new Error(label + '重复引用同一明细：' + lineId)
      seen.add(String(lineId))
      after.push(config.table === 'work_orders' ? mergeWorkOrderLine(base, raw, label) : mergeAmountLine(base, raw, label))
      continue
    }
    if (!config.allowLineAdd) {
      throw new Error(config.label + '明细由 BOM 展开，不支持新增或删除明细，只能调整需求数量与单位成本。')
    }
    after.push(newAmountLine(db, config, raw, label))
  }
  if (config.allowLineAdd && !after.length) {
    throw new Error('变更后的' + config.label + '至少要保留一行明细。')
  }
  return after
}

function executedOf(config, line) {
  let executed = 0
  for (const field of config.executedFields) executed = Math.max(executed, round2(line[field]))
  return executed
}

function lineQtyField(config) {
  return config.table === 'work_orders' ? 'required_qty' : 'qty'
}

/** 已执行数量（发货 / 入库 / 领料）不允许被变更调低，也不允许删除有执行记录的明细。 */
function validateExecutedLines(config, beforeLines, afterLines) {
  const afterById = new Map(afterLines.filter((line) => line.line_id).map((line) => [String(line.line_id), line]))
  const qtyField = lineQtyField(config)
  for (const base of beforeLines) {
    const executed = executedOf(config, base)
    const target = afterById.get(String(base.line_id))
    if (!target) {
      if (executed > 0) {
        throw new Error('明细「' + base.material_code + ' ' + (base.material_name || '') + '」已执行 ' + executed + '，不能删除。')
      }
      continue
    }
    if (round2(target[qtyField]) + 0.004 < executed) {
      throw new Error('明细「' + base.material_code + ' ' + (base.material_name || '') + '」变更后数量 ' +
        round2(target[qtyField]) + ' 不能低于已执行数量 ' + executed + '。')
    }
  }
}

function afterSnapshotOf(config, headerAfter, linesAfter) {
  const header = { ...headerAfter }
  if (config.amountFields) {
    header.amount = round2(linesAfter.reduce((sum, line) => round2(sum + line.amount), 0))
    header.tax_amount = round2(linesAfter.reduce((sum, line) => round2(sum + line.tax_amount), 0))
    header.total = round2(header.amount + header.tax_amount)
  }
  return { header, lines: linesAfter }
}

/* ============================ 前后对比 ============================ */

function sameValue(left, right) {
  const a = left === undefined || left === null ? '' : left
  const b = right === undefined || right === null ? '' : right
  if (typeof a === 'number' || typeof b === 'number') {
    const na = Number(a)
    const nb = Number(b)
    if (Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) < 0.005
  }
  return String(a) === String(b)
}

function scalarOf(value) {
  if (value === undefined || value === null || value === '') return ''
  if (typeof value === 'number') return value
  return String(value)
}

function headerChangesOf(config, before, after) {
  const fields = config.headerFields.concat(config.amountFields ? AMOUNT_TOTAL_FIELDS : [])
  const changes = []
  const beforeHeader = before && before.header ? before.header : {}
  const afterHeader = after && after.header ? after.header : {}
  for (const field of fields) {
    const beforeValue = beforeHeader[field]
    const afterValue = afterHeader[field]
    if (sameValue(beforeValue, afterValue)) continue
    changes.push({
      field,
      label: config.headerLabels[field] || field,
      before: scalarOf(beforeValue),
      after: scalarOf(afterValue),
    })
  }
  return changes
}

function lineFieldsOf(config, beforeLine, afterLine) {
  const fields = []
  for (const field of config.lineFields.concat(config.derivedLineFields)) {
    const beforeValue = beforeLine ? beforeLine[field] : undefined
    const afterValue = afterLine ? afterLine[field] : undefined
    if (sameValue(beforeValue, afterValue)) continue
    fields.push({
      field,
      label: config.lineLabels[field] || field,
      before: scalarOf(beforeValue),
      after: scalarOf(afterValue),
    })
  }
  return fields
}

function lineBaseOf(line) {
  return {
    line_id: line.line_id ? Number(line.line_id) : null,
    material_id: Number(line.material_id),
    material_code: text(line.material_code),
    material_name: text(line.material_name),
    material_spec: text(line.material_spec),
    unit: text(line.unit),
  }
}

function lineChangesOf(config, before, after) {
  const beforeLines = before && Array.isArray(before.lines) ? before.lines : []
  const afterLines = after && Array.isArray(after.lines) ? after.lines : []
  const beforeById = new Map(beforeLines.map((line) => [String(line.line_id), line]))
  const afterIds = new Set()
  const changes = []
  for (const line of afterLines) {
    const key = line.line_id ? String(line.line_id) : ''
    if (key && beforeById.has(key)) {
      afterIds.add(key)
      const base = beforeById.get(key)
      const fields = lineFieldsOf(config, base, line)
      changes.push({
        kind: fields.length ? 'modified' : 'unchanged',
        ...lineBaseOf(line),
        fields,
      })
      continue
    }
    changes.push({
      kind: 'added',
      ...lineBaseOf(line),
      fields: lineFieldsOf(config, null, line),
    })
  }
  for (const line of beforeLines) {
    if (afterIds.has(String(line.line_id))) continue
    changes.push({
      kind: 'removed',
      ...lineBaseOf(line),
      fields: lineFieldsOf(config, line, null),
    })
  }
  const summary = { added: 0, removed: 0, modified: 0, unchanged: 0 }
  for (const change of changes) summary[change.kind] += 1
  return { changes, summary }
}

function summaryOfSnapshots(config, before, after) {
  const header = headerChangesOf(config, before, after)
  const lines = lineChangesOf(config, before, after)
  return {
    header_changed: header.length,
    added: lines.summary.added,
    removed: lines.summary.removed,
    modified: lines.summary.modified,
    unchanged: lines.summary.unchanged,
    line_total: Array.isArray(after && after.lines) ? after.lines.length : 0,
  }
}

const EMPTY_SUMMARY = { header_changed: 0, added: 0, removed: 0, modified: 0, unchanged: 0, line_total: 0 }

function summaryOfRow(row) {
  const config = TYPE_CONFIG[text(row.order_type)]
  if (!config) return { ...EMPTY_SUMMARY }
  const before = parseJson(row.before_json, null)
  const after = parseJson(row.after_json, null)
  if (!before || !after) return { ...EMPTY_SUMMARY }
  try {
    return summaryOfSnapshots(config, before, after)
  } catch {
    return { ...EMPTY_SUMMARY }
  }
}

function baseView(row) {
  const type = text(row.order_type)
  const status = text(row.status)
  return {
    id: Number(row.id),
    number: text(row.number),
    order_type: type,
    order_type_label: TYPE_LABELS[type] || type,
    order_id: Number(row.order_id),
    order_number: text(row.order_number),
    title: text(row.title),
    reason: text(row.reason),
    status,
    status_label: STATUS_LABELS[status] || status,
    applicant: text(row.applicant),
    approved_by: text(row.approved_by),
    approved_at: row.approved_at || '',
    applied_at: row.applied_at || '',
    reject_reason: text(row.reject_reason),
    created_at: text(row.created_at),
    updated_at: text(row.updated_at),
    ...summaryOfRow(row),
  }
}

/* ============================ 创建与查询 ============================ */

function assertChanged(config, before, after) {
  const header = headerChangesOf(config, before, after)
  const lines = lineChangesOf(config, before, after)
  if (!header.length && !lines.summary.added && !lines.summary.removed && !lines.summary.modified) {
    throw new Error('变更前后的订单头与明细没有差异，无需新建变更单。')
  }
}

export function createOrderChange(db, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  const orderType = orderTypeOf(body.order_type === undefined ? body.orderType : body.order_type)
  const config = configOf(orderType)
  const orderId = int(body.order_id === undefined ? body.orderId : body.order_id)
  if (orderId < 1) throw new Error('请选择要变更的' + config.label + '。')
  const title = text(body.title)
  if (!title) throw new Error('变更标题不能为空。')
  const reason = text(body.reason)
  return transaction(db, () => {
    const snapshot = readOrderSnapshot(db, orderType, orderId)
    if (text(snapshot.header.status) === 'closed') {
      throw new Error(config.label + '「' + text(snapshot.header.number) + '」已关闭，不能发起变更。')
    }
    const headerAfter = buildAfterHeader(config, snapshot.header, body.header)
    const linesAfter = buildAfterLines(db, config, snapshot.lines, body.lines)
    validateExecutedLines(config, snapshot.lines, linesAfter)
    const before = { header: snapshot.header, lines: snapshot.lines }
    const after = afterSnapshotOf(config, headerAfter, linesAfter)
    assertChanged(config, before, after)
    const number = nextDocumentNumber(db, 'order_changes', config.numberPrefix, periodOfDate(today()))
    const at = nowStamp()
    const inserted = run(db, `INSERT INTO order_changes
      (number, order_type, order_id, order_number, title, reason, status, before_json, after_json,
        applicant, approved_by, approved_at, applied_at, reject_reason, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, '', NULL, NULL, '', ?, ?)`, [
      number, orderType, orderId, text(snapshot.header.number), title, reason,
      JSON.stringify(before), JSON.stringify(after), actorNameOf(actor), at, at,
    ])
    return getOrderChange(db, Number(inserted.lastInsertRowid))
  })
}

export function listOrderChanges(db, query = {}) {
  const input = query && typeof query === 'object' ? query : {}
  const clauses = []
  const params = []
  const orderType = text(input.orderType === undefined ? input.order_type : input.orderType)
  if (orderType) {
    if (!ORDER_CHANGE_TYPES.includes(orderType)) throw new Error('订单类型不合法：' + orderType)
    clauses.push('c.order_type = ?')
    params.push(orderType)
  }
  const orderId = int(input.orderId === undefined ? input.order_id : input.orderId)
  if (orderId > 0) {
    clauses.push('c.order_id = ?')
    params.push(orderId)
  }
  const keyword = text(input.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(c.number LIKE ? OR c.order_number LIKE ? OR c.title LIKE ? OR c.reason LIKE ? OR c.applicant LIKE ? OR c.reject_reason LIKE ?)')
    params.push(like, like, like, like, like, like)
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN c.status = 'draft' THEN 1 ELSE 0 END), 0) AS draft,
      COALESCE(SUM(CASE WHEN c.status = 'submitted' THEN 1 ELSE 0 END), 0) AS submitted,
      COALESCE(SUM(CASE WHEN c.status = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
      COALESCE(SUM(CASE WHEN c.status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected,
      COALESCE(SUM(CASE WHEN c.status = 'applied' THEN 1 ELSE 0 END), 0) AS applied,
      COALESCE(SUM(CASE WHEN c.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled,
      COALESCE(SUM(CASE WHEN c.order_type = 'sales_order' THEN 1 ELSE 0 END), 0) AS sales,
      COALESCE(SUM(CASE WHEN c.order_type = 'purchase_order' THEN 1 ELSE 0 END), 0) AS purchase,
      COALESCE(SUM(CASE WHEN c.order_type = 'work_order' THEN 1 ELSE 0 END), 0) AS work
    FROM order_changes c` + where, params)
  const status = text(input.status)
  if (status) {
    if (!ORDER_CHANGE_STATUSES.includes(status)) throw new Error('变更状态不合法：' + status)
  }
  const listWhere = status ? where + (where ? ' AND ' : ' WHERE ') + 'c.status = ?' : where
  const listParams = status ? [...params, status] : params
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM order_changes c' + listWhere, listParams)
  const page = Math.max(1, int(input.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(input.pageSize, 20)))
  const rows = all(db, 'SELECT c.* FROM order_changes c' + listWhere +
    ' ORDER BY c.id DESC LIMIT ? OFFSET ?', [...listParams, pageSize, (page - 1) * pageSize])
  const views = rows.map((row) => {
    const view = baseView(row)
    // 列表行同样带源订单当前状态与期间，供页面按「源订单已关闭 / 期间已结账」隐藏应用按钮
    view.order_current = currentOrderBrief(db, text(row.order_type), Number(row.order_id))
    return view
  })
  return {
    rows: views,
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      total: int(summaryRow ? summaryRow.total : 0),
      draft: int(summaryRow ? summaryRow.draft : 0),
      submitted: int(summaryRow ? summaryRow.submitted : 0),
      approved: int(summaryRow ? summaryRow.approved : 0),
      rejected: int(summaryRow ? summaryRow.rejected : 0),
      applied: int(summaryRow ? summaryRow.applied : 0),
      cancelled: int(summaryRow ? summaryRow.cancelled : 0),
      by_type: {
        sales_order: int(summaryRow ? summaryRow.sales : 0),
        purchase_order: int(summaryRow ? summaryRow.purchase : 0),
        work_order: int(summaryRow ? summaryRow.work : 0),
      },
    },
  }
}

export function getOrderChange(db, idInput) {
  const row = mustChange(db, idInput)
  const view = baseView(row)
  const config = TYPE_CONFIG[text(row.order_type)]
  const before = parseJson(row.before_json, null)
  const after = parseJson(row.after_json, null)
  let headerChanges = []
  let lineChanges = []
  let lineSummary = { ...EMPTY_SUMMARY }
  if (config && before && after) {
    headerChanges = headerChangesOf(config, before, after)
    const lines = lineChangesOf(config, before, after)
    lineChanges = lines.changes
    lineSummary = lines.summary
  }
  view.order_current = currentOrderBrief(db, text(row.order_type), Number(row.order_id))
  return {
    row: view,
    before,
    after,
    header_changes: headerChanges,
    line_changes: lineChanges,
    line_summary: lineSummary,
  }
}

/* ============================ 状态机 ============================ */

function statusLabelOf(status) {
  return labelOf(STATUS_LABELS, status)
}

export function submitOrderChange(db, idInput) {
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'draft') {
      throw new Error('仅草稿订单变更可以提交审批（当前状态：' + statusLabelOf(row.status) + '）。')
    }
    run(db, "UPDATE order_changes SET status = 'submitted', updated_at = ? WHERE id = ?", [nowStamp(), Number(row.id)])
    return getOrderChange(db, Number(row.id))
  })
}

export function approveOrderChange(db, idInput, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'submitted') {
      throw new Error('仅已提交的订单变更可以批准（当前状态：' + statusLabelOf(row.status) + '）。')
    }
    const at = nowStamp()
    const comment = text(body.comment)
    run(db, `UPDATE order_changes SET status = 'approved', approved_by = ?, approved_at = ?,
        reject_reason = ?, updated_at = ? WHERE id = ?`, [actorNameOf(actor), at, comment, at, Number(row.id)])
    return getOrderChange(db, Number(row.id))
  })
}

export function rejectOrderChange(db, idInput, input = {}, actor) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'submitted') {
      throw new Error('仅已提交的订单变更可以驳回（当前状态：' + statusLabelOf(row.status) + '）。')
    }
    const reason = text(body.reason, text(body.comment))
    if (!reason) throw new Error('请填写驳回原因。')
    const at = nowStamp()
    run(db, `UPDATE order_changes SET status = 'rejected', approved_by = ?, approved_at = ?,
        reject_reason = ?, updated_at = ? WHERE id = ?`, [actorNameOf(actor), at, reason, at, Number(row.id)])
    return getOrderChange(db, Number(row.id))
  })
}

export function cancelOrderChange(db, idInput, input = {}) {
  const body = input && typeof input === 'object' ? input : {}
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    const status = text(row.status)
    if (!['draft', 'submitted', 'approved'].includes(status)) {
      throw new Error('当前状态不能作废（' + statusLabelOf(status) + '）。')
    }
    const reason = text(body.reason, text(body.comment))
    const at = nowStamp()
    run(db, `UPDATE order_changes SET status = 'cancelled',
        reject_reason = CASE WHEN ? <> '' THEN ? ELSE reject_reason END, updated_at = ? WHERE id = ?`,
    [reason, reason, at, Number(row.id)])
    return getOrderChange(db, Number(row.id))
  })
}

/* ============================ 应用 ============================ */

function validateAfterSnapshot(config, after) {
  const header = after && after.header && typeof after.header === 'object' ? after.header : {}
  const lines = after && Array.isArray(after.lines) ? after.lines : []
  if (config.allowLineAdd && !lines.length) throw new Error('变更后的' + config.label + '至少要保留一行明细。')
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] || {}
    const label = '第 ' + (index + 1) + ' 行明细'
    if (config.table === 'work_orders') {
      if (!(round2(line.required_qty) > 0)) throw new Error(label + '变更后需求数量必须大于零。')
      if (round2(line.unit_cost) < 0) throw new Error(label + '单位成本不能为负数。')
      continue
    }
    const qty = round2(line.qty)
    const price = round2(line.price)
    const taxRate = round2(line.tax_rate)
    if (!(qty > 0)) throw new Error(label + '变更后数量必须大于零。')
    if (price < 0) throw new Error(label + '单价不能为负数。')
    if (!(taxRate >= 0 && taxRate <= 100)) throw new Error(label + '税率应在 0 到 100 之间。')
    // 应用前按域内规则重算行金额，快照被外部改写时也不会写错金额
    const amount = round2(qty * price)
    const taxAmount = round2(amount * taxRate / 100)
    line.qty = qty
    line.price = price
    line.tax_rate = taxRate
    line.amount = amount
    line.tax_amount = taxAmount
    line.total = round2(amount + taxAmount)
  }
  if (config.table === 'work_orders') {
    if (!(round2(header.qty) > 0)) throw new Error('变更后的生产订单计划数量必须大于零。')
    if (header.plan_start) dateOf(header.plan_start, '计划开工日期')
    if (header.plan_end) dateOf(header.plan_end, '计划完工日期')
    if (header.plan_start && header.plan_end && header.plan_start > header.plan_end) {
      throw new Error('计划开工日期不能晚于计划完工日期。')
    }
    if (!PRIORITIES.includes(text(header.priority, 'normal'))) {
      throw new Error('优先级不合法：' + text(header.priority) + '（可选 normal / high / urgent）')
    }
    return
  }
  if (header.delivery_date) dateOf(header.delivery_date, '交期')
  if (header.arrival_date) dateOf(header.arrival_date, '到货日期')
  // 头合计同样按明细重算，避免快照内的合计与明细不一致
  header.amount = round2(lines.reduce((sum, line) => round2(sum + line.amount), 0))
  header.tax_amount = round2(lines.reduce((sum, line) => round2(sum + line.tax_amount), 0))
  header.total = round2(header.amount + header.tax_amount)
  after.header = header
}

/** 乐观并发：变更单创建后订单头可变更字段或明细行被改动时拒绝应用，避免覆盖他人修改。 */
function assertSnapshotUnchanged(config, before, current) {
  const conflict = (field) => '订单在变更单创建后已被修改（' + field + '），请重新发起变更单。'
  const beforeHeader = before && before.header ? before.header : {}
  for (const field of config.headerFields) {
    if (!sameValue(beforeHeader[field], current.header[field])) {
      throw new Error(conflict('表头 ' + (config.headerLabels[field] || field)))
    }
  }
  const currentById = new Map(current.lines.map((line) => [String(line.line_id), line]))
  const beforeLines = before && Array.isArray(before.lines) ? before.lines : []
  if (beforeLines.length !== current.lines.length) throw new Error(conflict('明细行数'))
  for (const line of beforeLines) {
    const live = currentById.get(String(line.line_id))
    if (!live) throw new Error(conflict('明细删除'))
    for (const field of config.lineFields) {
      if (!sameValue(line[field], live[field])) {
        throw new Error(conflict('明细「' + text(line.material_code) + '」' + (config.lineLabels[field] || field)))
      }
    }
  }
}

function applyAmountOrder(db, orderType, orderId, after, current) {
  const config = configOf(orderType)
  const header = after.header || {}
  const at = nowStamp()
  if (orderType === 'sales_order') {
    run(db, `UPDATE sales_orders SET delivery_date = ?, salesman = ?, remark = ?,
        amount = ?, tax_amount = ?, total = ?, updated_at = ? WHERE id = ?`, [
      text(header.delivery_date), text(header.salesman), text(header.remark),
      round2(header.amount), round2(header.tax_amount), round2(header.total), at, orderId,
    ])
  } else {
    run(db, `UPDATE purchase_orders SET arrival_date = ?, buyer = ?, remark = ?,
        amount = ?, tax_amount = ?, total = ?, updated_at = ? WHERE id = ?`, [
      text(header.arrival_date), text(header.buyer), text(header.remark),
      round2(header.amount), round2(header.tax_amount), round2(header.total), at, orderId,
    ])
  }
  const afterIds = new Set()
  let updated = 0
  let added = 0
  let removed = 0
  for (const line of after.lines) {
    if (line.line_id) {
      const result = run(db, 'UPDATE ' + config.lineTable + ` SET qty = ?, price = ?, tax_rate = ?,
          amount = ?, tax_amount = ?, total = ?, remark = ? WHERE id = ? AND ` + config.lineFk + ' = ?', [
        round2(line.qty), round2(line.price), round2(line.tax_rate), round2(line.amount),
        round2(line.tax_amount), round2(line.total), text(line.remark), Number(line.line_id), orderId,
      ])
      if (!Number(result.changes)) throw new Error('订单明细已不存在：' + text(line.material_code))
      afterIds.add(String(line.line_id))
      updated += 1
      continue
    }
    const material = materialOf(db, line.material_id, '新增明细')
    run(db, 'INSERT INTO ' + config.lineTable + ` (order_id, material_id, qty, price, tax_rate, amount,
        tax_amount, total, ` + config.executedFields[0] + `, invoiced_qty, remark)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`, [
      orderId, Number(material.id), round2(line.qty), round2(line.price), round2(line.tax_rate),
      round2(line.amount), round2(line.tax_amount), round2(line.total), text(line.remark),
    ])
    added += 1
  }
  for (const line of current.lines) {
    if (afterIds.has(String(line.line_id))) continue
    run(db, 'DELETE FROM ' + config.lineTable + ' WHERE id = ? AND ' + config.lineFk + ' = ?',
      [Number(line.line_id), orderId])
    removed += 1
  }
  return { order_updated: true, lines_updated: updated, lines_added: added, lines_removed: removed }
}

function applyWorkOrder(db, orderId, after, current) {
  const header = after.header || {}
  run(db, `UPDATE work_orders SET qty = ?, plan_start = ?, plan_end = ?, workshop = ?,
      priority = ?, remark = ? WHERE id = ?`, [
    round2(header.qty), text(header.plan_start), text(header.plan_end), text(header.workshop),
    text(header.priority, 'normal'), text(header.remark), orderId,
  ])
  const afterIds = new Set()
  let updated = 0
  for (const line of after.lines) {
    if (!line.line_id) throw new Error('生产订单明细由 BOM 展开，不支持新增明细。')
    const requiredQty = round2(line.required_qty)
    const unitCost = round2(line.unit_cost)
    if (!(requiredQty > 0)) throw new Error('变更后需求数量必须大于零。')
    if (unitCost < 0) throw new Error('变更后单位成本不能为负数。')
    const result = run(db, 'UPDATE work_order_materials SET required_qty = ?, unit_cost = ?, amount = ? WHERE id = ? AND work_order_id = ?', [
      requiredQty, unitCost, round2(requiredQty * unitCost), Number(line.line_id), orderId,
    ])
    if (!Number(result.changes)) throw new Error('生产订单用料已不存在：' + text(line.material_code))
    afterIds.add(String(line.line_id))
    updated += 1
  }
  // 生产订单用料由 BOM 展开，快照缺少当前用料行时不能静默保留
  for (const line of current.lines) {
    if (!afterIds.has(String(line.line_id))) throw new Error('生产订单明细由 BOM 展开，不支持删除明细。')
  }
  return { order_updated: true, lines_updated: updated, lines_added: 0, lines_removed: 0 }
}

export function applyOrderChange(db, idInput) {
  return transaction(db, () => {
    const row = mustChange(db, idInput)
    if (text(row.status) !== 'approved') {
      throw new Error('仅已批准的订单变更可以应用（当前状态：' + statusLabelOf(row.status) + '）。')
    }
    const orderType = text(row.order_type)
    const config = configOf(orderType)
    const orderId = Number(row.order_id)
    const current = readOrderSnapshot(db, orderType, orderId)
    if (text(current.header.status) === 'closed') {
      throw new Error(config.label + '「' + text(current.header.number) + '」已关闭，不能应用变更。')
    }
    assertPeriodOpen(db, text(current.header.period))
    const before = parseJson(row.before_json, null)
    const after = parseJson(row.after_json, null)
    if (!before || !after || !Array.isArray(after.lines)) {
      throw new Error('订单变更缺少有效的变更前后快照，不能应用。')
    }
    validateAfterSnapshot(config, after)
    if (orderType === 'work_order') {
      const completed = round2(current.header.completed_qty)
      const targetQty = round2(after.header.qty)
      if (targetQty + 0.004 < completed) {
        throw new Error('生产订单变更后计划数量 ' + targetQty + ' 不能低于已完工数量 ' + completed + '。')
      }
    }
    assertSnapshotUnchanged(config, before, current)
    validateExecutedLines(config, current.lines, after.lines)
    const at = nowStamp()
    const applied = orderType === 'work_order'
      ? applyWorkOrder(db, orderId, after, current)
      : applyAmountOrder(db, orderType, orderId, after, current)
    run(db, "UPDATE order_changes SET status = 'applied', applied_at = ?, updated_at = ? WHERE id = ?",
      [at, at, Number(row.id)])
    run(db, `INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at)
      VALUES (?, ?, 'order_change', ?, 'change', ?)`, [orderType, orderId, Number(row.id), at])
    const result = getOrderChange(db, Number(row.id))
    result.applied = applied
    return result
  })
}
