/**
 * 质量服务：来料、过程、成品、出货、首件与巡检检验记录，以及可配置的检验标准/方案。
 *
 * 检验标准按检验类型维护抽样数、AQL 与检查项；检验单登记时可以引用一条
 * 启用中的标准（不绑定物料表示通用方案，绑定物料则只适用于该物料），
 * 服务端校验类型、物料与状态是否匹配。检验单先建草稿，检验完成后录入
 * 合格与不合格数量；质量结果不直接生成会计凭证，只作为生产与库存的
 * 质量追溯依据。完成检验时可录入方案检查项的实测值，服务端按方案上下限自动判定
 * 单项结果并写入快照；方案后续调整不影响历史检验记录。
 *
 * 检验来源分两类：来料检验由采购订单按订单行下推（采购入库仍可一键报检），
 * 生产检验由生产订单下推过程 / 成品 / 首件 / 巡检检验。生成时支持批量与单行，
 * 默认待检数量取订单行数量或工单数量，可指定；并按类型与物料自动匹配启用中的
 * 检验标准。采购订单没有检验状态列，只记录来源、不回写不存在的列；采购入库与
 * 生产订单带检验状态列，报检与完成检验时按结论回写（待检 / 合格 / 不合格 / 让步接收）。
 * 销售订单来源不再开放新建，仅保留历史检验单的读取兼容。
 * 检验标准可维护不良项清单，完成检验时按实际不良项录入数量、严重度与备注，
 * 不良项随检验结论保存为快照，供详情展示与检验单打印。
 */
import {
  all, get, int, nextDocumentNumber, nextNumber, nowStamp, pad, parseJson, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'
import { materialRow } from './inventory.js'
import { ensureInspectionReport } from './quality-report.js'

const TYPE_PREFIX = { incoming: 'IQC', process: 'IPQC', final: 'FQC', outgoing: 'OQC', first_article: 'FAI', patrol: 'PTI' }

const TYPE_LABELS = {
  incoming: '来料检验',
  process: '过程检验',
  final: '成品检验',
  outgoing: '出货检验',
  first_article: '首件检验',
  patrol: '巡检',
}

const TYPE_ERROR = '检验类型只能是来料、过程、成品、出货、首件或巡检检验。'

const STANDARD_STATUSES = ['active', 'inactive']

const RESULT_LABELS = {
  pending: '待检',
  pass: '合格',
  fail: '不合格',
  conditional: '让步接收',
}

const RESULT_CODES = ['pending', 'pass', 'fail', 'conditional']

// 检查项单项判定：有上下限且实测为数字时判断合格/不合格，其余为不适用
const ITEM_RESULT_LABELS = { pass: '合格', fail: '不合格', na: '不适用' }

const ITEM_RESULT_CODES = ['pass', 'fail', 'na']

// 不良项严重度：检验标准维护常见不良清单，检验完成时按数量登记实际不良，
// 严重度用于详情与打印的排序展示
const DEFECT_SEVERITIES = ['minor', 'major', 'critical']

const DEFECT_SEVERITY_LABELS = { minor: '轻微', major: '严重', critical: '致命' }

// 来源：采购订单 / 采购入库下推来料检验，生产订单下推生产类检验；
// 销售订单来源仅保留历史检验单读取，不再允许新建
const SOURCE_TYPE_LABELS = {
  purchase_order: '采购订单',
  purchase_inbound: '采购入库',
  work_order: '生产订单',
  sales_order: '销售订单',
}

const SOURCE_TABLES = {
  purchase_order: 'purchase_orders',
  purchase_inbound: 'purchase_inbounds',
  work_order: 'work_orders',
  sales_order: 'sales_orders',
}

const SOURCE_DEFAULT_TYPES = {
  purchase_order: 'incoming',
  purchase_inbound: 'incoming',
  work_order: 'final',
}

// 允许新建检验单引用的来源类型；销售订单来源已停用，只保留历史读取
const CREATABLE_SOURCE_TYPES = ['purchase_order', 'purchase_inbound', 'work_order']

// 采购订单只能下推来料检验；生产订单可下推过程 / 成品 / 首件 / 巡检检验
const PURCHASE_ORDER_TYPES = ['incoming']

const WORK_ORDER_TYPES = ['process', 'final', 'first_article', 'patrol']

const INSPECTION_STATUS_LABELS = {
  none: '未报检',
  pending: '待检',
  passed: '已合格',
  failed: '不合格',
  conditional: '让步接收',
}

// 检验结论回写来源检验状态：pass 记已合格，fail 记不合格，conditional 记让步接收
const RESULT_SOURCE_STATUS = { pass: 'passed', fail: 'failed', conditional: 'conditional' }

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

/** 检验标准编码：手工编码优先，留空时沿用 QS-0001 形式按最大流水递增。 */
function nextStandardCode(db) {
  let max = 0
  for (const row of all(db, "SELECT code FROM quality_standards WHERE code LIKE 'QS-%'")) {
    const matched = /^QS-(\d+)$/.exec(text(row.code))
    if (matched) max = Math.max(max, Number(matched[1]))
  }
  return 'QS-' + pad(max + 1, 4)
}

/** 来源单据表名；非法来源类型返回空串。 */
function sourceTableOf(sourceType) {
  return SOURCE_TABLES[text(sourceType)] || ''
}

/** 旧账套可能还没补列：查询列是否存在，缺失时回退未报检而不阻塞检验单读取。 */
function columnExists(db, table, column) {
  try {
    return all(db, 'SELECT name FROM pragma_table_info(?)', [table]).some((row) => row.name === column)
  } catch {
    return false
  }
}

/** 来源单据摘要：单号、单据状态与检验状态，供检验单详情与报检返回使用。 */
function sourceRecordOf(db, sourceType, sourceId) {
  const table = sourceTableOf(sourceType)
  const id = int(sourceId)
  if (!table || !(id > 0)) return null
  const row = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [id])
  if (!row) return null
  const hasStatus = columnExists(db, table, 'inspection_status')
  const inspectionStatus = hasStatus ? text(row.inspection_status, 'none') : 'none'
  return {
    source_type: text(sourceType),
    source_type_label: SOURCE_TYPE_LABELS[text(sourceType)] || text(sourceType),
    source_id: id,
    source_number: text(row.number),
    source_document_status: text(row.status),
    inspection_status: inspectionStatus,
    inspection_status_label: INSPECTION_STATUS_LABELS[inspectionStatus] || inspectionStatus,
  }
}

/** 回写来源检验状态；来源单据或补列缺失时静默跳过，保证完成检验不被历史数据卡住。 */
function syncSourceInspectionStatus(db, sourceType, sourceId, status) {
  const record = sourceRecordOf(db, sourceType, sourceId)
  if (!record) return null
  const table = sourceTableOf(sourceType)
  if (!columnExists(db, table, 'inspection_status')) return null
  run(db, 'UPDATE ' + table + ' SET inspection_status = ? WHERE id = ?', [status, record.source_id])
  record.inspection_status = status
  record.inspection_status_label = INSPECTION_STATUS_LABELS[status] || status
  return record
}

function standardRowOf(db, id) {
  const row = get(db, `SELECT s.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit
    FROM quality_standards s LEFT JOIN materials m ON m.id = s.material_id WHERE s.id = ?`, [int(id)])
  if (!row) return null
  row.items = parseJson(row.items_json, [])
  if (!Array.isArray(row.items)) row.items = []
  row.item_count = row.items.length
  row.defect_items = parseJson(row.defect_items_json, [])
  if (!Array.isArray(row.defect_items)) row.defect_items = []
  row.defect_item_count = row.defect_items.length
  row.type_label = TYPE_LABELS[row.type] || row.type
  delete row.items_json
  delete row.defect_items_json
  return row
}

function inspectionRowOf(db, id) {
  const row = get(db, `SELECT i.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit,
      s.code AS standard_code, s.name AS standard_name,
      COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
        WHERE d.inspection_id = i.id AND d.status IN ('draft', 'posted')), 0) AS occupied_qty,
      COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
        WHERE d.inspection_id = i.id AND d.status = 'posted'), 0) AS posted_qty,
      (SELECT r.id FROM quality_8d_reports r WHERE r.source_type = 'inspection' AND r.source_id = i.id
        AND r.status IN ('open', 'in_progress') ORDER BY r.id DESC LIMIT 1) AS open_8d_id,
      (SELECT r.number FROM quality_8d_reports r WHERE r.source_type = 'inspection' AND r.source_id = i.id
        AND r.status IN ('open', 'in_progress') ORDER BY r.id DESC LIMIT 1) AS open_8d_number
    FROM quality_inspections i
    LEFT JOIN materials m ON m.id = i.material_id
    LEFT JOIN quality_standards s ON s.id = i.standard_id
    WHERE i.id = ?`, [int(id)])
  if (!row) throw new Error('质检单不存在。')
  row.type_label = TYPE_LABELS[row.type] || row.type
  row.result_label = RESULT_LABELS[row.result] || row.result
  // 待处置数量与在途 8D：口径与 pending-inspections / 8D 发起校验一致，供页面隐藏不满足条件的动作
  row.occupied_qty = round2(row.occupied_qty)
  row.posted_qty = round2(row.posted_qty)
  row.remaining_qty = round2(Math.max(0, round2(row.unqualified_qty) - row.occupied_qty))
  row.open_8d_id = int(row.open_8d_id)
  row.open_8d_number = text(row.open_8d_number)
  row.has_open_8d = row.open_8d_id > 0
  row.defect_items = parseJson(row.defect_items_json, [])
  if (!Array.isArray(row.defect_items)) row.defect_items = []
  row.defect_items = defectItemsViewOf(row.defect_items)
  row.defect_item_count = row.defect_items.length
  delete row.defect_items_json
  const source = sourceRecordOf(db, row.source_type, row.source_id)
  if (source) {
    row.source_type_label = source.source_type_label
    row.source_number = source.source_number
    row.source_document_status = source.source_document_status
    row.source_inspection_status = source.inspection_status
    row.source_inspection_status_label = source.inspection_status_label
  } else if (row.source_type) {
    row.source_type_label = SOURCE_TYPE_LABELS[row.source_type] || row.source_type
  }
  return row
}

/** 检查项规范化：每项必须有检查项名称与标准要求，方法可选，上下限可选且为数字。 */
function standardItemsOf(input) {
  const rows = Array.isArray(input) ? input : []
  const items = []
  rows.forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const name = text(item.name)
    const standard = text(item.standard)
    if (!name && !standard) return
    if (!name) throw new Error('第 ' + (index + 1) + ' 行缺少检查项名称。')
    if (!standard) throw new Error('第 ' + (index + 1) + ' 行缺少标准要求。')
    const result = { name, standard }
    const method = text(item.method)
    if (method) result.method = method
    const lower = item.lower === undefined || item.lower === null || item.lower === '' ? null : Number(item.lower)
    const upper = item.upper === undefined || item.upper === null || item.upper === '' ? null : Number(item.upper)
    if (lower !== null && !Number.isFinite(lower)) throw new Error('第 ' + (index + 1) + ' 行下限必须是数字。')
    if (upper !== null && !Number.isFinite(upper)) throw new Error('第 ' + (index + 1) + ' 行上限必须是数字。')
    if (lower !== null && upper !== null && lower > upper) throw new Error('第 ' + (index + 1) + ' 行下限不能大于上限。')
    if (lower !== null) result.lower = round2(lower)
    if (upper !== null) result.upper = round2(upper)
    items.push(result)
  })
  if (!items.length) throw new Error('请至少填写一项检查项。')
  return items
}

/** 方案检查项上下限：空值与非数字统一按未设置处理，避免脏数据参与判定。 */
function limitOf(value) {
  if (value === undefined || value === null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? round2(number) : null
}

/** 实测值转数字：空串、文本（如「无划伤」）与无穷值都视为未录入数值。 */
function measuredNumber(value) {
  const source = text(value)
  if (!source) return null
  const number = Number(source)
  return Number.isFinite(number) ? number : null
}

/**
 * 单项判定：方案项有上下限（至少一个）且实测为数字时按闭区间自动判定合格/不合格；
 * 无上下限、无实测或文本实测一律判为不适用。调用方显式传入的 fail 只能下调，
 * 不会被自动改为合格，避免数值巧合抹掉现场确认的不良记录。
 */
function judgeItem(item, measured, requested) {
  const scheme = item && typeof item === 'object' ? item : {}
  const lower = limitOf(scheme.lower)
  const upper = limitOf(scheme.upper)
  const value = measuredNumber(measured)
  let auto = 'na'
  if (value !== null && (lower !== null || upper !== null)) {
    const withinLower = lower === null || value >= lower
    const withinUpper = upper === null || value <= upper
    auto = withinLower && withinUpper ? 'pass' : 'fail'
  }
  if (requested === 'fail') return 'fail'
  return auto
}

/** 不良项严重度规范化：空值按轻微处理，非法值拒绝。 */
function defectSeverityOf(value) {
  const severity = text(value, 'minor')
  if (!DEFECT_SEVERITIES.includes(severity)) throw new Error('不良项严重度只能是轻微、严重或致命。')
  return severity
}

/**
 * 检验标准的不良项清单：编码、名称、严重度与说明，名称必填；
 * 全空行跳过，编码不允许重复。标准不良项只描述常见缺陷，不带数量。
 */
function standardDefectItemsOf(input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw new Error('标准不良项必须是数组。')
  const items = []
  const codes = new Set()
  input.forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const code = text(item.code)
    const name = text(item.name)
    const description = text(item.description)
    if (!code && !name && !description) return
    if (!name) throw new Error('第 ' + (index + 1) + ' 行标准不良项缺少名称。')
    if (code && codes.has(code)) throw new Error('第 ' + (index + 1) + ' 行不良项编码重复：' + code)
    if (code) codes.add(code)
    items.push({ code, name, severity: defectSeverityOf(item.severity), description })
  })
  return items
}

/**
 * 检验单实际不良项：按不良名称、数量、严重度与备注记录，数量必须大于零；
 * 名称必填，全空行跳过。数量合计由调用方与不合格数量交叉校验。
 */
function inspectionDefectItemsOf(input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw new Error('不良项必须是数组。')
  const items = []
  input.forEach((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const code = text(item.code)
    const name = text(item.name)
    const remark = text(item.remark)
    const rawQty = item.qty
    const hasQty = rawQty !== undefined && rawQty !== null && rawQty !== ''
    const qty = hasQty ? Number(rawQty) : 0
    if (!code && !name && !remark && !hasQty) return
    if (!name) throw new Error('第 ' + (index + 1) + ' 行不良项缺少名称。')
    if (!hasQty || !Number.isFinite(qty) || qty <= 0) {
      throw new Error('第 ' + (index + 1) + ' 行不良项数量必须是大于零的数字。')
    }
    items.push({ code, name, qty: round2(qty), severity: defectSeverityOf(item.severity), remark })
  })
  return items
}

/** 不良项数量合计。 */
function defectQtyTotalOf(items) {
  let total = 0
  for (const item of Array.isArray(items) ? items : []) total = round2(total + Number(item.qty || 0))
  return total
}

/** 不良项展示副本：补严重度中文标签，JSON 快照字段保持原样。 */
function defectItemsViewOf(items) {
  return (Array.isArray(items) ? items : []).map((item) => ({
    ...item,
    severity_label: DEFECT_SEVERITY_LABELS[item.severity] || item.severity,
  }))
}

/**
 * 提交结果规范化：item_index 映射检验方案 items_json，名称、标准要求、方法与
 * 上下限以方案为准（客户端传入的同名字段只在方案缺失时兜底），实测值、单项判定
 * 与备注取调用方输入。空数组视为未录入检查项，保持旧接口行为。
 */
function inspectionResultRows(db, inspection, input) {
  if (input !== undefined && input !== null && !Array.isArray(input)) {
    throw new Error('检查项结果必须是数组。')
  }
  const rows = Array.isArray(input) ? input : []
  if (!rows.length) return []
  const standard = inspection.standard_id ? standardRowOf(db, inspection.standard_id) : null
  if (!standard) throw new Error('检验单未引用检验方案，不能录入检查项结果。')
  const items = Array.isArray(standard.items) ? standard.items : []
  const seen = new Set()
  return rows.map((raw, position) => {
    const item = raw && typeof raw === 'object' ? raw : {}
    const label = '第 ' + (position + 1) + ' 行'
    if (item.item_index === undefined || item.item_index === null || item.item_index === '') {
      throw new Error(label + '缺少检查项序号。')
    }
    const itemIndex = Number(item.item_index)
    if (!Number.isInteger(itemIndex) || itemIndex < 0 || itemIndex >= items.length) {
      throw new Error(label + '检查项序号不属于该检验方案。')
    }
    if (seen.has(itemIndex)) throw new Error(label + '检查项重复。')
    seen.add(itemIndex)
    const scheme = items[itemIndex] && typeof items[itemIndex] === 'object' ? items[itemIndex] : {}
    const measured = text(item.measured_value)
    const requested = text(item.result).toLowerCase()
    if (requested && !ITEM_RESULT_CODES.includes(requested)) {
      throw new Error(label + '单项判定只能是合格、不合格或不适用。')
    }
    return {
      item_index: itemIndex,
      item_name: text(item.item_name) || text(scheme.name),
      standard: text(item.standard) || text(scheme.standard),
      method: text(item.method) || text(scheme.method),
      lower_limit: limitOf(scheme.lower),
      upper_limit: limitOf(scheme.upper),
      measured_value: measured,
      result: judgeItem(scheme, measured, requested),
      remark: text(item.remark),
    }
  })
}

/** 检验项结果快照：按 item_index 升序返回，供检验单详情与独立接口复用。 */
function resultsOf(db, inspectionId) {
  const rows = all(db, `SELECT * FROM quality_inspection_results
    WHERE inspection_id = ? ORDER BY item_index ASC, id ASC`, [int(inspectionId)])
  for (const row of rows) row.result_label = ITEM_RESULT_LABELS[row.result] || row.result
  return rows
}

/**
 * 检验单引用方案的匹配校验：方案必须存在且启用，类型一致，
 * 通用方案（物料为空）可用任意物料；绑定物料的方案只能用于该物料。
 */
function resolveInspectionStandard(db, value, type, materialId) {
  const standardId = int(value)
  if (!standardId) return null
  const standard = get(db, 'SELECT * FROM quality_standards WHERE id = ?', [standardId])
  if (!standard) throw new Error('检验方案不存在。')
  if (standard.status !== 'active') throw new Error('检验方案「' + standard.code + '」已停用，不能用于检验单。')
  if (text(standard.type) !== text(type)) {
    throw new Error('检验方案「' + standard.code + '」的类型与检验单类型不匹配。')
  }
  const boundMaterialId = standard.material_id === null || standard.material_id === undefined ? 0 : Number(standard.material_id)
  if (boundMaterialId && boundMaterialId !== materialId) {
    throw new Error('检验方案「' + standard.code + '」只适用于指定物料，不能用于当前物料。')
  }
  return Number(standard.id)
}

/**
 * 自动匹配启用中的检验标准：类型一致且绑定当前物料的方案优先，其次通用方案；
 * 匹配不到返回 null，生成检验单时留空由页面后续补充。
 */
function matchActiveStandard(db, type, materialId) {
  const id = int(materialId)
  if (id > 0) {
    const bound = get(db, `SELECT * FROM quality_standards
      WHERE status = 'active' AND type = ? AND material_id = ? ORDER BY id DESC LIMIT 1`, [text(type), id])
    if (bound) return bound
  }
  return get(db, `SELECT * FROM quality_standards
    WHERE status = 'active' AND type = ? AND (material_id IS NULL OR material_id = 0) ORDER BY id DESC LIMIT 1`, [text(type)])
}

export function listQualityStandards(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.type)) { clauses.push('s.type = ?'); params.push(text(query.type)) }
  if (STANDARD_STATUSES.includes(text(query.status))) { clauses.push('s.status = ?'); params.push(text(query.status)) }
  const materialId = int(query.materialId)
  if (materialId) { clauses.push('s.material_id = ?'); params.push(materialId) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(s.code LIKE ? OR s.name LIKE ? OR s.remark LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const from = ' FROM quality_standards s LEFT JOIN materials m ON m.id = s.material_id'
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + from + where, params)
  const rows = all(db, `SELECT s.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit` + from + where +
    ' ORDER BY s.code ASC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  let itemCount = 0
  let defectItemCount = 0
  for (const row of rows) {
    const items = parseJson(row.items_json, [])
    row.item_count = Array.isArray(items) ? items.length : 0
    const defects = parseJson(row.defect_items_json, [])
    row.defect_item_count = Array.isArray(defects) ? defects.length : 0
    row.type_label = TYPE_LABELS[row.type] || row.type
    delete row.items_json
    delete row.defect_items_json
  }
  for (const row of all(db, 'SELECT s.items_json, s.defect_items_json' + from + where, params)) {
    const items = parseJson(row.items_json, [])
    itemCount += Array.isArray(items) ? items.length : 0
    const defects = parseJson(row.defect_items_json, [])
    defectItemCount += Array.isArray(defects) ? defects.length : 0
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN s.status = 'active' THEN 1 ELSE 0 END), 0) AS active,
      COALESCE(SUM(CASE WHEN s.status = 'inactive' THEN 1 ELSE 0 END), 0) AS inactive` + from + where, params)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      active: summaryRow ? Number(summaryRow.active) : 0,
      inactive: summaryRow ? Number(summaryRow.inactive) : 0,
      item_count: itemCount,
      defect_item_count: defectItemCount,
    },
  }
}

export function getQualityStandard(store, id) {
  const row = standardRowOf(store.requireDb(), id)
  if (!row) throw new Error('检验标准不存在。')
  return { row }
}

export function saveQualityStandard(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const id = int(body.id)
    const current = id ? standardRowOf(db, id) : null
    if (id && !current) throw new Error('检验标准不存在。')
    const name = text(body.name)
    if (!name) throw new Error('请填写检验标准名称。')
    const type = text(body.type, current ? current.type : 'incoming')
    if (!TYPE_PREFIX[type]) throw new Error(TYPE_ERROR)
    const status = text(body.status, current ? current.status : 'active')
    if (!STANDARD_STATUSES.includes(status)) throw new Error('检验标准状态只能是启用或停用。')
    const materialId = int(body.material_id)
    const material = materialId ? materialRow(db, materialId) : null
    const aqlInput = body.aql === undefined || body.aql === null || body.aql === ''
      ? (current ? current.aql : 0)
      : body.aql
    const aqlNumber = Number(aqlInput)
    if (!Number.isFinite(aqlNumber) || aqlNumber < 0 || aqlNumber > 100) {
      throw new Error('AQL 必须是 0 到 100 之间的数字。')
    }
    const sampleInput = body.sample_size === undefined || body.sample_size === null || body.sample_size === ''
      ? (current ? current.sample_size : 1)
      : body.sample_size
    const sampleSize = int(sampleInput)
    if (sampleSize <= 0) throw new Error('抽样数必须是大于零的整数。')
    const items = standardItemsOf(Array.isArray(body.items) ? body.items : (current ? current.items : []))
    const defectItems = standardDefectItemsOf(body.defect_items === undefined
      ? (current ? current.defect_items : [])
      : body.defect_items)
    let code = text(body.code) || (current ? current.code : '')
    if (!code) code = nextStandardCode(db)
    const duplicate = get(db, 'SELECT id FROM quality_standards WHERE code = ?', [code])
    if (duplicate && Number(duplicate.id) !== id) throw new Error('检验标准编码已存在：' + code)
    const itemsJson = JSON.stringify(items)
    const defectItemsJson = JSON.stringify(defectItems)
    let standardId = id
    if (id) {
      run(db, `UPDATE quality_standards SET code = ?, name = ?, type = ?, material_id = ?, aql = ?, sample_size = ?,
        status = ?, items_json = ?, defect_items_json = ?, remark = ? WHERE id = ?`, [
        code, name, type, material ? Number(material.id) : null, round2(aqlNumber), sampleSize,
        status, itemsJson, defectItemsJson, text(body.remark), id,
      ])
    } else {
      standardId = insert(db, 'quality_standards', {
        code, name, type, material_id: material ? Number(material.id) : null,
        aql: round2(aqlNumber), sample_size: sampleSize, status, items_json: itemsJson,
        defect_items_json: defectItemsJson, remark: text(body.remark), created_at: nowStamp(),
      })
    }
    return { row: standardRowOf(db, standardId) }
  })
}

export function deleteQualityStandard(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const standard = get(db, 'SELECT * FROM quality_standards WHERE id = ?', [int(id)])
    if (!standard) throw new Error('检验标准不存在。')
    const used = get(db, 'SELECT COUNT(*) AS n FROM quality_inspections WHERE standard_id = ?', [Number(standard.id)])
    if (used && Number(used.n) > 0) {
      throw new Error('检验标准「' + standard.code + '」已被 ' + Number(used.n) + ' 张检验单引用，不能删除。')
    }
    run(db, 'DELETE FROM quality_standards WHERE id = ?', [Number(standard.id)])
    return { deleted: true, id: Number(standard.id) }
  })
}

export function listQualityInspections(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.type)) { clauses.push('i.type = ?'); params.push(text(query.type)) }
  if (text(query.status)) { clauses.push('i.status = ?'); params.push(text(query.status)) }
  if (text(query.result)) { clauses.push('i.result = ?'); params.push(text(query.result)) }
  if (text(query.from)) { clauses.push('i.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('i.date <= ?'); params.push(text(query.to)) }
  if (text(query.sourceType)) { clauses.push('i.source_type = ?'); params.push(text(query.sourceType)) }
  const sourceId = int(query.sourceId)
  if (sourceId) { clauses.push('i.source_id = ?'); params.push(sourceId) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(i.number LIKE ? OR i.inspector LIKE ? OR m.code LIKE ? OR m.name LIKE ? OR pi.number LIKE ? OR wo.number LIKE ? OR po.number LIKE ? OR so.number LIKE ?)')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%',
      '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const from = ` FROM quality_inspections i
    LEFT JOIN materials m ON m.id = i.material_id
    LEFT JOIN quality_standards s ON s.id = i.standard_id
    LEFT JOIN purchase_inbounds pi ON i.source_type = 'purchase_inbound' AND pi.id = i.source_id
    LEFT JOIN work_orders wo ON i.source_type = 'work_order' AND wo.id = i.source_id
    LEFT JOIN purchase_orders po ON i.source_type = 'purchase_order' AND po.id = i.source_id
    LEFT JOIN sales_orders so ON i.source_type = 'sales_order' AND so.id = i.source_id`
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + from + where, params)
  const rows = all(db, `SELECT i.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit,
      s.code AS standard_code, s.name AS standard_name,
      COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
        WHERE d.inspection_id = i.id AND d.status IN ('draft', 'posted')), 0) AS occupied_qty,
      COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
        WHERE d.inspection_id = i.id AND d.status = 'posted'), 0) AS posted_qty,
      (SELECT r.id FROM quality_8d_reports r WHERE r.source_type = 'inspection' AND r.source_id = i.id
        AND r.status IN ('open', 'in_progress') ORDER BY r.id DESC LIMIT 1) AS open_8d_id,
      (SELECT r.number FROM quality_8d_reports r WHERE r.source_type = 'inspection' AND r.source_id = i.id
        AND r.status IN ('open', 'in_progress') ORDER BY r.id DESC LIMIT 1) AS open_8d_number,
      COALESCE(pi.number, wo.number, po.number, so.number) AS source_number` + from + where +
    ' ORDER BY i.date DESC, i.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  for (const row of rows) {
    row.type_label = TYPE_LABELS[row.type] || row.type
    row.result_label = RESULT_LABELS[row.result] || row.result
    // 待处置数量与在途 8D：口径与 pending-inspections / 8D 发起校验一致，供页面隐藏不满足条件的动作
    row.occupied_qty = round2(row.occupied_qty)
    row.posted_qty = round2(row.posted_qty)
    row.remaining_qty = round2(Math.max(0, round2(row.unqualified_qty) - row.occupied_qty))
    row.open_8d_id = int(row.open_8d_id)
    row.open_8d_number = text(row.open_8d_number)
    row.has_open_8d = row.open_8d_id > 0
    const defects = parseJson(row.defect_items_json, [])
    row.defect_item_count = Array.isArray(defects) ? defects.length : 0
    delete row.defect_items_json
    if (row.source_type) row.source_type_label = SOURCE_TYPE_LABELS[row.source_type] || row.source_type
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN i.status = 'draft' THEN 1 ELSE 0 END), 0) AS pending_count,
      COALESCE(SUM(CASE WHEN i.result = 'pass' THEN 1 ELSE 0 END), 0) AS pass_count,
      COALESCE(SUM(CASE WHEN i.result = 'fail' THEN 1 ELSE 0 END), 0) AS fail_count` + from + where, params)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      pending: summaryRow ? Number(summaryRow.pending_count) : 0,
      pass: summaryRow ? Number(summaryRow.pass_count) : 0,
      fail: summaryRow ? Number(summaryRow.fail_count) : 0,
    },
  }
}

export function getQualityInspection(store, id) {
  const db = store.requireDb()
  const row = inspectionRowOf(db, id)
  const standard = row.standard_id ? standardRowOf(db, row.standard_id) : null
  const source = sourceRecordOf(db, row.source_type, row.source_id)
  return { row, standard, source, results: resultsOf(db, row.id) }
}

/** 检验项结果快照：检验单不存在时报错，存在但未录入时返回空数组。 */
export function getInspectionResults(store, id) {
  const db = store.requireDb()
  const inspection = get(db, 'SELECT id FROM quality_inspections WHERE id = ?', [int(id)])
  if (!inspection) throw new Error('质检单不存在。')
  return { results: resultsOf(db, inspection.id) }
}

/**
 * 新建或修改检验单表头：修改只允许草稿，类型不能变更（单号前缀已固定），
 * 引用方案按类型与物料校验，已结账期间不能新建或改期。
 */
export function saveQualityInspection(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const id = int(body.id)
    const current = id ? get(db, 'SELECT * FROM quality_inspections WHERE id = ?', [id]) : null
    if (id && !current) throw new Error('质检单不存在。')
    if (current && current.status === 'completed') throw new Error('已检验完成的质检单不能修改。')
    const type = text(body.type, current ? current.type : 'incoming')
    if (!TYPE_PREFIX[type]) throw new Error(TYPE_ERROR)
    if (current && type !== text(current.type)) throw new Error('检验单类型不能修改，如需变更请重新登记。')
    const date = text(body.date, current ? current.date : today())
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const qty = round2(body.qty === undefined || body.qty === '' ? (current ? current.qty : 0) : body.qty)
    if (qty <= 0) throw new Error('检验数量必须大于零。')
    const materialInput = body.material_id === undefined || body.material_id === ''
      ? (current ? current.material_id : 0)
      : body.material_id
    const materialId = int(materialInput)
    if (materialId) materialRow(db, materialId)
    const standardInput = body.standard_id === undefined
      ? (current ? current.standard_id : 0)
      : body.standard_id
    const standardId = resolveInspectionStandard(db, standardInput, type, materialId)
    const inspector = text(body.inspector, current ? current.inspector : '')
    const remark = text(body.remark, current ? current.remark : '')
    if (id) {
      run(db, `UPDATE quality_inspections SET date = ?, period = ?, material_id = ?, standard_id = ?, qty = ?,
        inspector = ?, remark = ? WHERE id = ?`, [
        date, period, materialId || null, standardId, qty, inspector, remark, id,
      ])
      return { row: inspectionRowOf(db, id) }
    }
    // 手工新建只允许采购订单 / 采购入库 / 生产订单三类来源；
    // 销售订单来源已停用，历史检验单仍可读取
    const sourceType = text(body.source_type)
    if (sourceType && !CREATABLE_SOURCE_TYPES.includes(sourceType)) {
      throw new Error('来源类型只能是采购订单、采购入库或生产订单。')
    }
    const inspectionId = insert(db, 'quality_inspections', {
      number: nextNumber(db, TYPE_PREFIX[type], period),
      date,
      period,
      type,
      source_type: sourceType,
      source_id: int(body.source_id) || null,
      material_id: materialId || null,
      standard_id: standardId,
      qty,
      qualified_qty: 0,
      unqualified_qty: 0,
      result: 'pending',
      inspector,
      status: 'draft',
      remark,
      created_at: nowStamp(),
    })
    return { row: inspectionRowOf(db, inspectionId) }
  })
}

/**
 * 由采购入库或生产订单发起报检：生成对应类型的草稿检验单并回写来源
 * 检验状态为待检。同一来源已有未完成检验单时拒绝重复报检；检验数量
 * 默认取入库明细第一行数量或工单计划数量，可由调用方覆盖。
 * 采购订单与生产订单的按行 / 按单批量下推走专用入口，不经过这里。
 */
export function createInspectionFromSource(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const sourceType = text(body.source_type)
    // 这里只开放采购入库与生产订单；采购订单 / 生产订单走按行、按单的批量下推入口
    if (sourceType !== 'purchase_inbound' && sourceType !== 'work_order') {
      throw new Error('来源类型只能是采购入库或生产订单。')
    }
    const sourceId = int(body.source_id)
    if (!(sourceId > 0)) throw new Error('请指定报检的来源单据。')
    const table = SOURCE_TABLES[sourceType]
    const source = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [sourceId])
    if (!source) throw new Error(SOURCE_TYPE_LABELS[sourceType] + '单据不存在，无法报检。')
    const unfinished = get(db, `SELECT number FROM quality_inspections
      WHERE source_type = ? AND source_id = ? AND status <> 'completed' ORDER BY id DESC LIMIT 1`, [sourceType, sourceId])
    if (unfinished) {
      throw new Error('该' + SOURCE_TYPE_LABELS[sourceType] + '已有未完成的检验单 ' + text(unfinished.number) + '，不能重复报检。')
    }
    const type = text(body.type, SOURCE_DEFAULT_TYPES[sourceType])
    if (type !== 'incoming' && type !== 'final') throw new Error('报检类型只能是来料检验或成品检验。')
    let materialId = int(body.material_id)
    let qty = round2(body.qty)
    if (sourceType === 'purchase_inbound') {
      const line = get(db, 'SELECT * FROM purchase_inbound_lines WHERE inbound_id = ? ORDER BY id LIMIT 1', [sourceId])
      if (!materialId && line) materialId = int(line.material_id)
      if (!(qty > 0) && line) qty = round2(line.qty)
    } else {
      if (!materialId) materialId = int(source.material_id)
      if (!(qty > 0)) qty = round2(source.qty)
    }
    if (!(qty > 0)) throw new Error('检验数量必须大于零。')
    if (materialId) materialRow(db, materialId)
    const date = today()
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const inspectionId = insert(db, 'quality_inspections', {
      number: nextDocumentNumber(db, 'quality_inspections', TYPE_PREFIX[type], period),
      date,
      period,
      type,
      source_type: sourceType,
      source_id: sourceId,
      material_id: materialId || null,
      standard_id: null,
      qty,
      qualified_qty: 0,
      unqualified_qty: 0,
      result: 'pending',
      inspector: text(body.inspector),
      status: 'draft',
      remark: text(body.remark),
      created_at: nowStamp(),
    })
    const synced = syncSourceInspectionStatus(db, sourceType, sourceId, 'pending')
    return { row: inspectionRowOf(db, inspectionId), source: synced }
  })
}

/**
 * 由采购订单生成来料检验：按订单行生成草稿检验单，批量模式每行一张、单行模式只生成一张。
 *
 * 待检数量默认取采购订单行数量，可由调用方逐行覆盖；日期默认今天，会计期间必须未结账。
 * 只允许来料检验；服务端按类型与物料自动匹配启用中的检验标准（绑定物料的方案优先，
 * 其次通用方案），匹配不到时留空。来源记录为采购订单表头（source_type = purchase_order，
 * source_id = 订单 id）；同一采购订单已有未完成的来料检验单时拒绝重复生成。
 * 采购订单没有检验状态列，只记录来源，不回写不存在的列。
 */
export function createInspectionsFromPurchaseOrder(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const orderInput = body.orderId !== undefined ? body.orderId
      : (body.order_id !== undefined ? body.order_id
        : (body.purchase_order_id !== undefined ? body.purchase_order_id : body.source_id))
    const orderId = int(orderInput)
    if (!(orderId > 0)) throw new Error('请选择要生成检验的采购订单。')
    const order = get(db, 'SELECT o.*, s.name AS supplier_name, s.short_name AS supplier_short_name ' +
      'FROM purchase_orders o LEFT JOIN suppliers s ON s.id = o.supplier_id WHERE o.id = ?', [orderId])
    if (!order) throw new Error('采购订单不存在，无法生成检验单。')
    if (text(order.status) === 'closed') throw new Error('已关闭的采购订单不能生成检验单。')
    const orderLines = all(db, 'SELECT * FROM purchase_order_lines WHERE order_id = ? ORDER BY id', [orderId])
    if (!orderLines.length) throw new Error('采购订单没有明细行，无法生成检验单。')
    const type = text(body.type, SOURCE_DEFAULT_TYPES.purchase_order)
    if (!PURCHASE_ORDER_TYPES.includes(type)) throw new Error('采购订单只能生成来料检验。')
    const date = text(body.date, today())
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('检验日期格式应为 YYYY-MM-DD。')
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    // 行选择：lines 允许逐行数量，lineIds / line_ids 只传行 id，单行也可用 lineId 指定
    const rawInputs = Array.isArray(body.lines) && body.lines.length
      ? body.lines
      : (Array.isArray(body.lineIds) && body.lineIds.length
        ? body.lineIds
        : (Array.isArray(body.line_ids) && body.line_ids.length
          ? body.line_ids
          : (body.lineId !== undefined ? [body.lineId]
            : (body.line_id !== undefined ? [body.line_id] : []))))
    const modeInput = text(body.mode) || (rawInputs.length > 1 ? 'batch' : (rawInputs.length === 1 ? 'single' : 'batch'))
    if (modeInput !== 'batch' && modeInput !== 'single') throw new Error('生成方式只能是批量或单行。')
    // 批量模式未指定行时按全部订单行生成；单行模式必须指定一行
    const inputs = rawInputs.length ? rawInputs : (modeInput === 'batch' ? orderLines : [])
    if (!inputs.length) throw new Error('请至少选择一行采购订单明细。')
    const linesById = new Map()
    for (const line of orderLines) linesById.set(Number(line.id), line)
    const plans = []
    const seen = new Set()
    const selected = modeInput === 'single' ? inputs.slice(0, 1) : inputs
    selected.forEach((raw, index) => {
      const input = raw && typeof raw === 'object' ? raw : { line_id: raw }
      const lineId = int(input.line_id !== undefined ? input.line_id
        : (input.lineId !== undefined ? input.lineId : input.id))
      if (!(lineId > 0)) throw new Error('请选择采购订单明细行。')
      if (seen.has(lineId)) throw new Error('采购订单明细行重复：' + lineId)
      seen.add(lineId)
      const line = linesById.get(lineId)
      if (!line) throw new Error('采购订单明细行不属于当前订单：' + lineId)
      const rawQty = input.qty === undefined || input.qty === null || input.qty === ''
        ? (body.qty !== undefined && body.qty !== null && body.qty !== '' && modeInput === 'single' ? body.qty : line.qty)
        : input.qty
      const qty = round2(rawQty)
      if (!(qty > 0)) throw new Error('第 ' + (index + 1) + ' 行待检数量必须大于零。')
      plans.push({ line, qty })
    })
    const unfinished = get(db, 'SELECT number FROM quality_inspections WHERE source_type = ? AND source_id = ? ' +
      "AND type = ? AND status <> 'completed' ORDER BY id DESC LIMIT 1", ['purchase_order', orderId, type])
    if (unfinished) {
      throw new Error('该采购订单已有未完成的' + TYPE_LABELS[type] + '单 ' + text(unfinished.number) + '，请先完成检验后再生成。')
    }
    const inspector = text(body.inspector)
    const remark = text(body.remark)
    const created = []
    let totalQty = 0
    let matchedCount = 0
    for (const plan of plans) {
      const material = plan.line.material_id ? materialRow(db, plan.line.material_id) : null
      const standard = matchActiveStandard(db, type, material ? Number(material.id) : 0)
      if (standard) matchedCount += 1
      const inspectionId = insert(db, 'quality_inspections', {
        number: nextDocumentNumber(db, 'quality_inspections', TYPE_PREFIX[type], period),
        date,
        period,
        type,
        source_type: 'purchase_order',
        source_id: orderId,
        material_id: material ? Number(material.id) : null,
        standard_id: standard ? Number(standard.id) : null,
        qty: plan.qty,
        qualified_qty: 0,
        unqualified_qty: 0,
        result: 'pending',
        inspector,
        status: 'draft',
        remark,
        created_at: nowStamp(),
      })
      created.push(inspectionRowOf(db, inspectionId))
      totalQty = round2(totalQty + plan.qty)
    }
    // 采购订单没有 inspection_status 列：回写时按列存在性跳过，只保留来源读取
    const source = syncSourceInspectionStatus(db, 'purchase_order', orderId, 'pending')
      || sourceRecordOf(db, 'purchase_order', orderId)
    return {
      mode: modeInput,
      source,
      order: {
        id: orderId,
        number: text(order.number),
        date: text(order.date),
        status: text(order.status),
        supplier_name: text(order.supplier_name),
      },
      type,
      type_label: TYPE_LABELS[type],
      count: created.length,
      total_qty: totalQty,
      matched_standard_count: matchedCount,
      unmatched_standard_count: created.length - matchedCount,
      numbers: created.map((row) => row.number),
      rows: created,
    }
  })
}

/**
 * 由生产订单生成生产检验：按工单生成草稿，批量模式可一次处理多张工单，
 * 也可对单张工单按工序 / 物料分别生成（items）。
 *
 * 待检数量默认取工单计划数量（按工单用料生成时取该物料的需求数量），可逐张覆盖；
 * 只允许过程 / 成品 / 首件 / 巡检检验；日期默认今天，会计期间必须未结账。
 * 服务端按类型与物料自动匹配启用中的检验标准；同一工单同一类型已有未完成检验单时
 * 拒绝重复生成。来源记录为生产订单表头（source_type = work_order），生成时把
 * 工单检验状态置为待检，完成检验后按结论回写。
 */
export function createInspectionsFromWorkOrder(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const defaultType = text(body.type, 'process')
    if (!WORK_ORDER_TYPES.includes(defaultType)) {
      throw new Error('生产订单检验类型只能是过程、成品、首件或巡检检验。')
    }
    const date = text(body.date, today())
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('检验日期格式应为 YYYY-MM-DD。')
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    // 目标归一：items 支持按工单 + 工序 / 物料逐行生成，否则按 workOrderIds / workOrderId 逐张工单生成
    const items = Array.isArray(body.items) ? body.items : []
    const workOrderIdsInput = Array.isArray(body.workOrderIds) ? body.workOrderIds
      : (Array.isArray(body.work_order_ids) ? body.work_order_ids : [])
    const rawSingle = body.workOrderId !== undefined ? body.workOrderId
      : (body.work_order_id !== undefined ? body.work_order_id : body.source_id)
    const singleList = Array.isArray(rawSingle) ? rawSingle : (rawSingle !== undefined && rawSingle !== null ? [rawSingle] : [])
    let targets = []
    if (items.length) {
      targets = items.map((raw, index) => {
        const input = raw && typeof raw === 'object' ? raw : { work_order_id: raw }
        const workOrderId = int(input.workOrderId !== undefined ? input.workOrderId
          : (input.work_order_id !== undefined ? input.work_order_id : input.id))
        if (!(workOrderId > 0)) throw new Error('第 ' + (index + 1) + ' 行缺少生产订单。')
        return {
          workOrderId,
          qty: input.qty,
          type: input.type !== undefined ? input.type : defaultType,
          materialId: int(input.materialId !== undefined ? input.materialId : input.material_id),
          operationSeq: int(input.operationSeq !== undefined ? input.operationSeq : input.operation_seq),
        }
      })
    } else {
      const ids = workOrderIdsInput.length ? workOrderIdsInput : singleList
      if (!ids.length) throw new Error('请至少选择一张生产订单。')
      targets = ids.map((raw, index) => {
        const id = int(raw && typeof raw === 'object'
          ? (raw.workOrderId !== undefined ? raw.workOrderId : raw.work_order_id)
          : raw)
        if (!(id > 0)) throw new Error('第 ' + (index + 1) + ' 行缺少生产订单。')
        return { workOrderId: id, qty: body.qty, type: defaultType, materialId: 0, operationSeq: 0 }
      })
    }
    const modeInput = text(body.mode) || (targets.length > 1 ? 'batch' : 'single')
    if (modeInput !== 'batch' && modeInput !== 'single') throw new Error('生成方式只能是批量或单行。')
    const selected = modeInput === 'single' ? targets.slice(0, 1) : targets
    const workOrders = new Map()
    const planOf = (target, index) => {
      if (!workOrders.has(target.workOrderId)) {
        const workOrder = get(db, 'SELECT * FROM work_orders WHERE id = ?', [target.workOrderId])
        if (!workOrder) throw new Error('生产订单不存在，无法生成检验单：' + target.workOrderId)
        if (text(workOrder.status) === 'closed') {
          throw new Error('已关闭的生产订单 ' + text(workOrder.number) + ' 不能生成检验单。')
        }
        workOrders.set(target.workOrderId, { row: workOrder })
      }
      const workOrder = workOrders.get(target.workOrderId).row
      const type = text(target.type, defaultType)
      if (!WORK_ORDER_TYPES.includes(type)) {
        throw new Error('生产订单检验类型只能是过程、成品、首件或巡检检验。')
      }
      const materialId = int(target.materialId) || int(workOrder.material_id)
      const material = materialId ? materialRow(db, materialId) : null
      // 按工单用料生成时默认数量取该物料的需求数量，其余按工单计划数量
      let defaultQty
      if (target.materialId) {
        const usage = get(db, 'SELECT required_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
          [target.workOrderId, target.materialId])
        if (Number(workOrder.material_id) !== target.materialId && !usage) {
          throw new Error('第 ' + (index + 1) + ' 行物料不属于该生产订单：' + target.materialId)
        }
        if (usage) defaultQty = round2(usage.required_qty)
      }
      let operationName = ''
      if (target.operationSeq) {
        const operation = get(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? AND seq = ?',
          [target.workOrderId, target.operationSeq])
        if (!operation) throw new Error('第 ' + (index + 1) + ' 行工序不属于该生产订单：' + target.operationSeq)
        operationName = text(operation.name)
      }
      const fallbackQty = defaultQty !== undefined ? defaultQty : round2(workOrder.qty)
      const qty = target.qty === undefined || target.qty === null || target.qty === ''
        ? fallbackQty
        : round2(target.qty)
      if (!(qty > 0)) throw new Error('第 ' + (index + 1) + ' 行待检数量必须大于零。')
      return {
        workOrder, type, material, qty, operationName,
        standard: matchActiveStandard(db, type, material ? Number(material.id) : 0),
      }
    }
    const plans = selected.map(planOf)
    // 重复校验在写入前统一做：同一工单同一类型已有未完成检验单时拒绝
    const checked = new Set()
    for (const plan of plans) {
      const key = Number(plan.workOrder.id) + ':' + plan.type
      if (checked.has(key)) continue
      checked.add(key)
      const unfinished = get(db, 'SELECT number FROM quality_inspections WHERE source_type = ? AND source_id = ? ' +
        "AND type = ? AND status <> 'completed' ORDER BY id DESC LIMIT 1", ['work_order', Number(plan.workOrder.id), plan.type])
      if (unfinished) {
        throw new Error('生产订单 ' + text(plan.workOrder.number) + ' 已有未完成的' + TYPE_LABELS[plan.type] +
          '单 ' + text(unfinished.number) + '，请先完成检验后再生成。')
      }
    }
    const inspector = text(body.inspector)
    const remark = text(body.remark)
    const created = []
    let totalQty = 0
    let matchedCount = 0
    for (const plan of plans) {
      if (plan.standard) matchedCount += 1
      const lineRemark = [plan.operationName ? '工序：' + plan.operationName : '', remark].filter(Boolean).join('；')
      const inspectionId = insert(db, 'quality_inspections', {
        number: nextDocumentNumber(db, 'quality_inspections', TYPE_PREFIX[plan.type], period),
        date,
        period,
        type: plan.type,
        source_type: 'work_order',
        source_id: Number(plan.workOrder.id),
        material_id: plan.material ? Number(plan.material.id) : null,
        standard_id: plan.standard ? Number(plan.standard.id) : null,
        qty: plan.qty,
        qualified_qty: 0,
        unqualified_qty: 0,
        result: 'pending',
        inspector,
        status: 'draft',
        remark: lineRemark,
        created_at: nowStamp(),
      })
      created.push(inspectionRowOf(db, inspectionId))
      totalQty = round2(totalQty + plan.qty)
    }
    // 生产订单带检验状态列：生成后置为待检，完成检验时按结论回写
    const sourceWritten = new Map()
    for (const plan of plans) {
      const id = Number(plan.workOrder.id)
      if (sourceWritten.has(id)) continue
      sourceWritten.set(id, syncSourceInspectionStatus(db, 'work_order', id, 'pending'))
    }
    const sourceList = Array.from(sourceWritten.values())
    const types = Array.from(new Set(plans.map((plan) => plan.type)))
    return {
      mode: modeInput,
      source: sourceList[0] || null,
      sources: sourceList,
      work_orders: Array.from(workOrders.values()).map((entry) => ({
        id: Number(entry.row.id),
        number: text(entry.row.number),
        status: text(entry.row.status),
        material_id: int(entry.row.material_id),
        qty: round2(entry.row.qty),
      })),
      type: types.length === 1 ? types[0] : '',
      type_label: types.length === 1 ? TYPE_LABELS[types[0]] : '',
      types,
      count: created.length,
      total_qty: totalQty,
      matched_standard_count: matchedCount,
      unmatched_standard_count: created.length - matchedCount,
      numbers: created.map((row) => row.number),
      rows: created,
    }
  })
}

export function completeQualityInspection(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const inspection = get(db, 'SELECT * FROM quality_inspections WHERE id = ?', [int(id)])
    if (!inspection) throw new Error('质检单不存在。')
    if (inspection.status === 'completed') throw new Error('质检单已检验完成，不能重复提交。')
    const qty = round2(inspection.qty)
    const qualifiedQty = round2(body.qualified_qty)
    const unqualifiedQty = round2(body.unqualified_qty)
    if (qualifiedQty < 0 || unqualifiedQty < 0) throw new Error('合格与不合格数量不能为负数。')
    if (Math.abs(round2(qualifiedQty + unqualifiedQty) - qty) > 0.01) {
      throw new Error('合格数量与不合格数量之和必须等于检验数量 ' + qty + '。')
    }
    // 检查项结果先按方案校验并自动判定，再与整体结论交叉校验；
    // 未传 results 或空数组不写结果，保持旧接口兼容
    const itemRows = inspectionResultRows(db, inspection, body.results)
    const requestedResult = text(body.result)
    let result = requestedResult || (unqualifiedQty > 0.004 ? 'fail' : 'pass')
    if (!RESULT_CODES.includes(result)) throw new Error('质检结论只能是合格、不合格、让步接收。')
    if (result === 'pending') throw new Error('请填写检验结论。')
    const failedItems = itemRows.filter((row) => row.result === 'fail')
    if (requestedResult === 'pass' && failedItems.length) {
      throw new Error('存在不合格检查项，整体结论不能为合格。')
    }
    // 未显式提交结论时按检查项自动收敛，避免遗漏不合格项仍默认为合格
    if (!requestedResult && failedItems.length) result = 'fail'
    // 不良项按实际不良录入保存快照：数量必须为正且合计不超过不合格数量；
    // 不强制必须录入（旧接口与批量判定仍可只填数量），页面端对不合格数量提示至少一条
    const defectItems = inspectionDefectItemsOf(body.defect_items)
    const defectQty = defectQtyTotalOf(defectItems)
    if (round2(defectQty - unqualifiedQty) > 0.004) {
      throw new Error('不良项数量合计 ' + defectQty + ' 不能大于不合格数量 ' + unqualifiedQty + '。')
    }
    run(db, `UPDATE quality_inspections SET qualified_qty = ?, unqualified_qty = ?, result = ?,
      inspector = ?, defect_items_json = ?, status = 'completed' WHERE id = ?`, [
      qualifiedQty, unqualifiedQty, result, text(body.inspector, inspection.inspector),
      JSON.stringify(defectItems), Number(inspection.id),
    ])
    // 结果快照按提交全量重写；重复提交已被完成状态拦截，
    // 名称与上下限保留提交时方案的值，方案后续调整不回写历史记录
    if (itemRows.length) {
      run(db, 'DELETE FROM quality_inspection_results WHERE inspection_id = ?', [Number(inspection.id)])
      const createdAt = nowStamp()
      for (const row of itemRows) {
        insert(db, 'quality_inspection_results', {
          inspection_id: Number(inspection.id), ...row, created_at: createdAt,
        })
      }
    }
    // 来源检验状态按结论回写；手工检验单或来源缺失时返回空，不影响检验完成
    const sourceStatus = RESULT_SOURCE_STATUS[result] || ''
    const source = sourceStatus
      ? syncSourceInspectionStatus(db, inspection.source_type, inspection.source_id, sourceStatus)
      : null
    // 检验完成即自动生成质量检验报告：报告号独立编号，快照保存，与检验结果同事务落库
    const reportResult = ensureInspectionReport(db, inspection.id, {
      generatedBy: text(body.inspector, inspection.inspector),
    })
    return { row: inspectionRowOf(db, inspection.id), source, results: resultsOf(db, inspection.id), report: reportResult.report }
  })
}
