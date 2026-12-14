/**
 * 质量看板、CAPA 与供应商质量服务：把检验、不良处置与采购入库来源数据汇总成质量看板，
 * 按供应商核算来料检验绩效，并用 CAPA 记录纠正预防措施从提出、处理、待验证到关闭的状态流转。
 *
 * 看板只读 quality_inspections / quality_dispositions / purchase_inbounds / suppliers
 * 与 capa_records，不写业务数据；CAPA 状态机固定为
 * open → in_progress → pending_verify → closed，未关闭状态可作废。
 * 每条 CAPA 另有措施日志（capa_actions）：记录具体措施、责任人与计划完成日期，
 * 措施状态 open / done 可完成与重新打开，未完成且过了计划完成日期记为逾期；
 * 措施只留痕与跟踪，不自动推进 CAPA 主记录状态。
 * 统计口径：合格率 = 合格单数 / 已检数（status='completed'）的百分比，让步接收不计合格；
 * 期间内的检验按 quality_inspections.period 归属；CAPA 未关闭与逾期是当前时点存量，
 * 不随查询期间变化。所有百分比保留 1 位小数，金额与数量统一 round2。
 */
import {
  addDays, addPeriod, all, currentPeriod, daysBetween, get, int, nextDocumentNumber, nowStamp,
  periodEnd, periodList, periodOfDate, periodStart, round2, run, text, today, transaction,
} from './common.js'

export const CAPA_STATUSES = ['open', 'in_progress', 'pending_verify', 'closed', 'cancelled']

/** 未关闭状态：未关闭 CAPA 计入未关闭数，且到期后计入逾期数。 */
export const CAPA_OPEN_STATUSES = ['open', 'in_progress', 'pending_verify']

/** 可编辑与可删除的状态：只有待处理或进行中允许维护明细字段。 */
export const CAPA_EDITABLE_STATUSES = ['open', 'in_progress']

export const CAPA_SOURCE_TYPES = ['inspection', 'disposition', 'supplier', 'audit', 'other']

/** 措施状态：open 未完成、done 已完成；完成后可重新打开，只有未完成措施可以删除。 */
export const CAPA_ACTION_STATUSES = ['open', 'done']

const STATUS_LABELS = {
  open: '待处理',
  in_progress: '进行中',
  pending_verify: '待验证',
  closed: '已关闭',
  cancelled: '已作废',
}

const SOURCE_LABELS = {
  inspection: '质量检验单',
  disposition: '不良处置单',
  supplier: '供应商',
  audit: '审计记录',
  other: '其他来源',
}

const ACTION_STATUS_LABELS = {
  open: '未完成',
  done: '已完成',
}

// 来源类型 → 来源表；审计记录取 audit_logs，其他来源不落库校验
const SOURCE_TABLES = {
  inspection: 'quality_inspections',
  disposition: 'quality_dispositions',
  supplier: 'suppliers',
  audit: 'audit_logs',
}

// 看板固定按来料、过程、成品、出货四类检验输出，缺失类型补 0
const INSPECTION_TYPES = [
  ['incoming', 'IQC', '来料检验'],
  ['process', 'IPQC', '过程检验'],
  ['final', 'FQC', '成品检验'],
  ['outgoing', 'OQC', '出货检验'],
]

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const ROW_SELECT = `SELECT c.*, m.code AS material_code, m.name AS material_name,
    m.spec AS material_spec, m.unit AS material_unit,
    s.code AS supplier_code, s.name AS supplier_name
  FROM capa_records c
  LEFT JOIN materials m ON m.id = c.material_id
  LEFT JOIN suppliers s ON s.id = c.supplier_id`

const OVERDUE_SQL = "c.status IN ('open', 'in_progress', 'pending_verify') AND c.due_date <> '' AND c.due_date < ?"

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

/** 百分比：分母为 0 时返回 0，保留 1 位小数。 */
function percentOf(part, total) {
  const denominator = Number(total) || 0
  if (denominator <= 0) return 0
  return Math.round((Number(part) || 0) / denominator * 1000) / 10
}

function labelOf(map, value) {
  return map[value] || value || ''
}

function requiredField(value, message) {
  const result = text(value)
  if (!result) throw new Error(message)
  return result
}

/** 日期校验到具体日历日，避免 2026-02-31 之类的伪日期落库。 */
function normalizedDate(value, label) {
  const date = text(value)
  if (!date) return ''
  if (!DATE_PATTERN.test(date)) throw new Error(label + '必须是 YYYY-MM-DD 格式的日期。')
  const parts = date.split('-').map((item) => Number(item))
  const probe = new Date(parts[0], parts[1] - 1, parts[2])
  if (Number.isNaN(probe.getTime()) || probe.getFullYear() !== parts[0] ||
    probe.getMonth() !== parts[1] - 1 || probe.getDate() !== parts[2]) {
    throw new Error(label + '不是合法日期：' + date)
  }
  return date
}

function materialOf(db, value) {
  const id = int(value)
  if (!id) return null
  const row = get(db, 'SELECT id, code, name FROM materials WHERE id = ?', [id])
  if (!row) throw new Error('物料不存在：' + value)
  return row
}

function supplierOf(db, value) {
  const id = int(value)
  if (!id) return null
  const row = get(db, 'SELECT id, code, name FROM suppliers WHERE id = ?', [id])
  if (!row) throw new Error('供应商不存在：' + value)
  return row
}

/**
 * 来源解析：来源类型可选，填了来源单据则必须存在；供应商来源同时回填 supplier_id，
 * 检验单 / 不良处置来源回填物料，减少界面重复录入。其他来源不校验记录，只保留来源单号。
 */
function sourceOf(db, input) {
  const sourceType = text(input && input.source_type)
  let sourceId = int(input && input.source_id)
  const explicitNumber = text(input && input.source_number)
  if (!sourceType) {
    if (sourceId || explicitNumber) throw new Error('填写来源单号或来源记录时必须选择来源类型。')
    return null
  }
  if (!CAPA_SOURCE_TYPES.includes(sourceType)) {
    throw new Error('来源类型只能是检验单、不良处置、供应商、审计记录或其他。')
  }
  if (sourceType === 'other') {
    return { source_type: 'other', source_id: sourceId || null, source_number: explicitNumber, material_id: 0, supplier_id: 0 }
  }
  const table = SOURCE_TABLES[sourceType]
  let row = null
  if (sourceId > 0) {
    row = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [sourceId])
  } else if (explicitNumber && sourceType !== 'audit') {
    // 界面只填来源单号时按检验单号/处置单号/供应商编码反查，仍要求来源真实存在
    const numberColumn = sourceType === 'supplier' ? 'code' : 'number'
    row = get(db, 'SELECT * FROM ' + table + ' WHERE ' + numberColumn + ' = ?', [explicitNumber])
    if (row) sourceId = Number(row.id)
  }
  if (!row) {
    sourceId = 0
    throw new Error('来源' + SOURCE_LABELS[sourceType] + '不存在或未提供有效编号，请选择来源记录或填写来源单号。')
  }
  let sourceNumber = explicitNumber
  if (!sourceNumber) {
    if (sourceType === 'supplier') sourceNumber = text(row.code)
    else if (sourceType === 'audit') sourceNumber = text(row.action)
    else sourceNumber = text(row.number)
  }
  const materialId = sourceType === 'inspection' || sourceType === 'disposition'
    ? (row.material_id === null || row.material_id === undefined ? 0 : Number(row.material_id))
    : 0
  return {
    source_type: sourceType,
    source_id: sourceId,
    source_number: sourceNumber,
    material_id: materialId,
    supplier_id: sourceType === 'supplier' ? sourceId : 0,
  }
}

function actorName(store) {
  const user = store.currentUser()
  return text(user.display_name, text(user.username, '系统'))
}

/** 行补充展示字段：状态 / 来源中文、是否逾期与逾期天数（已关闭与已作废不算逾期）。 */
function enrichCapaRow(row, day) {
  if (!row) return row
  const status = text(row.status)
  const dueDate = text(row.due_date)
  const overdue = CAPA_OPEN_STATUSES.includes(status) && dueDate !== '' && dueDate < day
  row.status_label = labelOf(STATUS_LABELS, status)
  row.source_type_label = labelOf(SOURCE_LABELS, text(row.source_type))
  row.is_overdue = overdue ? 1 : 0
  row.overdue_days = overdue ? Math.max(0, daysBetween(dueDate, day)) : 0
  return row
}

function capaRowOf(db, id) {
  const row = get(db, ROW_SELECT + ' WHERE c.id = ?', [int(id)])
  if (!row) throw new Error('CAPA 记录不存在。')
  return enrichCapaRow(row, today())
}

// 措施行关联 CAPA 编号与状态：列表、完成与删除审计都用同一份关联信息
const ACTION_SELECT = `SELECT a.*, c.number AS capa_number, c.title AS capa_title, c.status AS capa_status
  FROM capa_actions a JOIN capa_records c ON c.id = a.capa_id`

/** 措施行补充状态中文与逾期标记：只有未完成且计划完成日期早于今天的措施算逾期。 */
function enrichCapaActionRow(row, day) {
  if (!row) return row
  const status = text(row.status)
  const dueDate = text(row.due_date)
  const overdue = status === 'open' && dueDate !== '' && dueDate < day
  row.status_label = labelOf(ACTION_STATUS_LABELS, status)
  row.capa_status_label = labelOf(STATUS_LABELS, text(row.capa_status))
  row.is_overdue = overdue ? 1 : 0
  row.overdue_days = overdue ? Math.max(0, daysBetween(dueDate, day)) : 0
  return row
}

function capaActionRowOf(db, id) {
  const row = get(db, ACTION_SELECT + ' WHERE a.id = ?', [int(id)])
  if (!row) throw new Error('措施记录不存在。')
  return enrichCapaActionRow(row, today())
}

/** 措施只能在未关闭、未作废的 CAPA 上新增与完成，已关闭 CAPA 只允许查看历史措施。 */
function requireActiveCapa(capa, actionLabel) {
  if (!CAPA_OPEN_STATUSES.includes(text(capa.status))) {
    throw new Error('CAPA 已关闭或已作废，不能' + actionLabel + '（当前状态：' + capa.status_label + '）。')
  }
  return capa
}

function requireCapaInStatus(db, id, allowed, actionLabel, fromLabel) {
  const row = capaRowOf(db, id)
  if (!allowed.includes(text(row.status))) {
    throw new Error('只有' + fromLabel + '状态的 CAPA 可以' + actionLabel + '（当前状态：' + row.status_label + '）。')
  }
  return row
}

export function listCapaRecords(store, query = {}) {
  const db = store.requireDb()
  const currentDay = today()
  const baseClauses = []
  const baseParams = []
  const sourceType = text(query.sourceType)
  if (CAPA_SOURCE_TYPES.includes(sourceType)) {
    baseClauses.push('c.source_type = ?')
    baseParams.push(sourceType)
  }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    baseClauses.push('(c.number LIKE ? OR c.title LIKE ? OR c.problem LIKE ? OR c.owner LIKE ? OR c.source_number LIKE ?' +
      ' OR m.code LIKE ? OR m.name LIKE ? OR s.code LIKE ? OR s.name LIKE ?)')
    baseParams.push(like, like, like, like, like, like, like, like, like)
  }
  const baseWhere = baseClauses.length ? ' WHERE ' + baseClauses.join(' AND ') : ''
  // 状态与逾期只过滤返回行与 total；summary 不含这两个条件，切换页签时计数不跳变
  const filterClauses = baseClauses.slice()
  const filterParams = baseParams.slice()
  const status = text(query.status)
  if (CAPA_STATUSES.includes(status)) {
    filterClauses.push('c.status = ?')
    filterParams.push(status)
  }
  const overdueParam = text(query.overdue).toLowerCase()
  if (overdueParam === '1' || overdueParam === 'true') {
    filterClauses.push(OVERDUE_SQL)
    filterParams.push(currentDay)
  } else if (overdueParam === '0' || overdueParam === 'false') {
    filterClauses.push('NOT (' + OVERDUE_SQL + ')')
    filterParams.push(currentDay)
  }
  const where = filterClauses.length ? ' WHERE ' + filterClauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM capa_records c' +
    ' LEFT JOIN materials m ON m.id = c.material_id' +
    ' LEFT JOIN suppliers s ON s.id = c.supplier_id' + where, filterParams)
  const rows = all(db, ROW_SELECT + where +
    " ORDER BY CASE WHEN c.status IN ('open', 'in_progress', 'pending_verify') THEN 0 ELSE 1 END," +
    " CASE WHEN c.due_date = '' THEN 1 ELSE 0 END, c.due_date ASC, c.id DESC LIMIT ? OFFSET ?",
    [...filterParams, pageSize, (page - 1) * pageSize]).map((row) => enrichCapaRow(row, currentDay))
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN c.status = 'open' THEN 1 ELSE 0 END), 0) AS open_count,
      COALESCE(SUM(CASE WHEN c.status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress_count,
      COALESCE(SUM(CASE WHEN c.status = 'pending_verify' THEN 1 ELSE 0 END), 0) AS pending_verify_count,
      COALESCE(SUM(CASE WHEN c.status = 'closed' THEN 1 ELSE 0 END), 0) AS closed_count,
      COALESCE(SUM(CASE WHEN c.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_count,
      COALESCE(SUM(CASE WHEN ` + OVERDUE_SQL + ` THEN 1 ELSE 0 END), 0) AS overdue
    FROM capa_records c
    LEFT JOIN materials m ON m.id = c.material_id
    LEFT JOIN suppliers s ON s.id = c.supplier_id` + baseWhere, [currentDay, ...baseParams])
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      open: summaryRow ? int(summaryRow.open_count) : 0,
      in_progress: summaryRow ? int(summaryRow.in_progress_count) : 0,
      pending_verify: summaryRow ? int(summaryRow.pending_verify_count) : 0,
      closed: summaryRow ? int(summaryRow.closed_count) : 0,
      cancelled: summaryRow ? int(summaryRow.cancelled_count) : 0,
      overdue: summaryRow ? int(summaryRow.overdue) : 0,
    },
  }
}

export function getCapaRecord(store, id) {
  const db = store.requireDb()
  const row = capaRowOf(db, id)
  const source = row.source_type && SOURCE_TABLES[row.source_type]
    ? get(db, 'SELECT * FROM ' + SOURCE_TABLES[row.source_type] + ' WHERE id = ?', [int(row.source_id)])
    : null
  return { row, source }
}

export function createCapaRecord(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const title = requiredField(body.title, '请填写 CAPA 标题。')
    const problem = requiredField(body.problem, '请填写问题描述。')
    const rootCause = requiredField(body.root_cause, '请填写根本原因。')
    const correctiveAction = requiredField(body.corrective_action, '请填写纠正措施。')
    const preventiveAction = text(body.preventive_action)
    const owner = text(body.owner) || actorName(store)
    const dueDate = normalizedDate(body.due_date, '计划完成日期')
    const source = sourceOf(db, body)
    const material = materialOf(db, int(body.material_id) || (source ? source.material_id : 0))
    const supplier = supplierOf(db, int(body.supplier_id) || (source ? source.supplier_id : 0))
    const period = currentPeriod()
    const number = nextDocumentNumber(db, 'capa_records', 'CAPA', period)
    const recordId = insert(db, 'capa_records', {
      number,
      title,
      source_type: source ? source.source_type : '',
      source_id: source && source.source_id ? source.source_id : null,
      source_number: source ? source.source_number : '',
      material_id: material ? Number(material.id) : null,
      supplier_id: supplier ? Number(supplier.id) : null,
      problem,
      root_cause: rootCause,
      corrective_action: correctiveAction,
      preventive_action: preventiveAction,
      owner,
      due_date: dueDate,
      status: 'open',
      verified_by: '',
      verified_at: '',
      verify_comment: '',
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    return { row: capaRowOf(db, recordId) }
  })
}

/** 修改只允许待处理与进行中；未传的字段保持原值，来源与关联主数据可显式清空。 */
export function updateCapaRecord(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const current = capaRowOf(db, id)
    if (!CAPA_EDITABLE_STATUSES.includes(text(current.status))) {
      throw new Error('只有待处理或进行中的 CAPA 可以修改（当前状态：' + current.status_label + '）。')
    }
    const hasField = (name) => Object.prototype.hasOwnProperty.call(body, name) && body[name] !== undefined
    const title = hasField('title') ? requiredField(body.title, '请填写 CAPA 标题。') : text(current.title)
    const problem = hasField('problem') ? requiredField(body.problem, '请填写问题描述。') : text(current.problem)
    const rootCause = hasField('root_cause')
      ? requiredField(body.root_cause, '请填写根本原因。') : text(current.root_cause)
    const correctiveAction = hasField('corrective_action')
      ? requiredField(body.corrective_action, '请填写纠正措施。') : text(current.corrective_action)
    const preventiveAction = hasField('preventive_action') ? text(body.preventive_action) : text(current.preventive_action)
    const owner = hasField('owner') && text(body.owner) ? text(body.owner) : text(current.owner)
    const dueDate = hasField('due_date') ? normalizedDate(body.due_date, '计划完成日期') : text(current.due_date)
    let materialId = current.material_id === null || current.material_id === undefined ? null : Number(current.material_id)
    let supplierId = current.supplier_id === null || current.supplier_id === undefined ? null : Number(current.supplier_id)
    if (hasField('material_id')) {
      const material = materialOf(db, body.material_id)
      materialId = material ? Number(material.id) : null
    }
    if (hasField('supplier_id')) {
      const supplier = supplierOf(db, body.supplier_id)
      supplierId = supplier ? Number(supplier.id) : null
    }
    let sourceType = text(current.source_type)
    let sourceId = int(current.source_id)
    let sourceNumber = text(current.source_number)
    if (hasField('source_type') || hasField('source_id') || hasField('source_number')) {
      // 显式传空来源类型表示清空来源；只改来源单号时沿用原来的来源类型与记录
      if (hasField('source_type') && !text(body.source_type)) {
        sourceType = ''
        sourceId = 0
        sourceNumber = ''
      } else {
        const source = sourceOf(db, {
          source_type: hasField('source_type') ? body.source_type : current.source_type,
          source_id: hasField('source_id') ? body.source_id : current.source_id,
          source_number: hasField('source_number') ? body.source_number : current.source_number,
        })
        sourceType = source ? source.source_type : ''
        sourceId = source && source.source_id ? source.source_id : 0
        sourceNumber = source ? source.source_number : ''
        // 来源换成检验单 / 供应商时，未显式传物料、供应商的沿用来源上的引用
        if (!hasField('material_id') && source && source.material_id) materialId = source.material_id
        if (!hasField('supplier_id') && source && source.supplier_id) supplierId = source.supplier_id
      }
    }
    run(db, `UPDATE capa_records SET title = ?, source_type = ?, source_id = ?, source_number = ?,
      material_id = ?, supplier_id = ?, problem = ?, root_cause = ?, corrective_action = ?,
      preventive_action = ?, owner = ?, due_date = ?, updated_at = ? WHERE id = ?`, [
      title, sourceType, sourceId || null, sourceNumber, materialId, supplierId,
      problem, rootCause, correctiveAction, preventiveAction, owner, dueDate, nowStamp(), Number(current.id),
    ])
    return { row: capaRowOf(db, current.id) }
  })
}

export function deleteCapaRecord(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = capaRowOf(db, id)
    if (text(row.status) !== 'open') {
      throw new Error('只有待处理的 CAPA 可以删除，请先作废（当前状态：' + row.status_label + '）。')
    }
    run(db, 'DELETE FROM capa_records WHERE id = ?', [Number(row.id)])
    return { deleted: true, id: Number(row.id), number: text(row.number) }
  })
}

export function startCapaRecord(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = requireCapaInStatus(db, id, ['open'], '启动', '待处理')
    run(db, "UPDATE capa_records SET status = 'in_progress', updated_at = ? WHERE id = ?", [nowStamp(), Number(row.id)])
    return { row: capaRowOf(db, row.id) }
  })
}

export function submitCapaRecord(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = requireCapaInStatus(db, id, ['in_progress'], '提交验证', '进行中')
    run(db, "UPDATE capa_records SET status = 'pending_verify', updated_at = ? WHERE id = ?", [nowStamp(), Number(row.id)])
    return { row: capaRowOf(db, row.id) }
  })
}

/** 验证通过：写验证人与时间，意见可选；关闭后只能重新登记新的 CAPA。 */
export function verifyCapaRecord(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = requireCapaInStatus(db, id, ['pending_verify'], '验证关闭', '待验证')
    const verifier = text(body.verified_by) || actorName(store)
    const comment = text(body.comment)
    const at = nowStamp()
    run(db, `UPDATE capa_records SET status = 'closed', verified_by = ?, verified_at = ?,
      verify_comment = ?, updated_at = ? WHERE id = ?`, [verifier, at, comment, at, Number(row.id)])
    return { row: capaRowOf(db, row.id) }
  })
}

/** 验证驳回：意见必填，退回进行中继续处理。 */
export function rejectCapaRecord(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = requireCapaInStatus(db, id, ['pending_verify'], '驳回', '待验证')
    const comment = requiredField(body.comment, '请填写驳回意见。')
    const verifier = text(body.verified_by) || actorName(store)
    const at = nowStamp()
    run(db, `UPDATE capa_records SET status = 'in_progress', verified_by = ?, verified_at = ?,
      verify_comment = ?, updated_at = ? WHERE id = ?`, [verifier, at, comment, at, Number(row.id)])
    return { row: capaRowOf(db, row.id) }
  })
}

/** 作废：适用于待处理、进行中与待验证；已关闭与已作废不能重复作废。 */
export function cancelCapaRecord(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = capaRowOf(db, id)
    if (!CAPA_OPEN_STATUSES.includes(text(row.status))) {
      throw new Error('只有待处理、进行中或待验证的 CAPA 可以作废（当前状态：' + row.status_label + '）。')
    }
    run(db, "UPDATE capa_records SET status = 'cancelled', updated_at = ? WHERE id = ?", [nowStamp(), Number(row.id)])
    return { row: capaRowOf(db, row.id) }
  })
}

/**
 * CAPA 措施列表：CAPA 必须存在，返回措施行、汇总与 CAPA 当前状态。
 * 未完成措施按计划完成日期升序排在前，已完成措施排在后；逾期是当前时点口径，
 * summary 的 total / open / done / overdue 与行数据同源。
 */
export function listCapaActions(store, capaId) {
  const db = store.requireDb()
  const capa = capaRowOf(db, capaId)
  const currentDay = today()
  const rows = all(db, ACTION_SELECT + ' WHERE a.capa_id = ?' +
    " ORDER BY CASE WHEN a.status = 'open' THEN 0 ELSE 1 END," +
    " CASE WHEN a.due_date = '' THEN 1 ELSE 0 END, a.due_date ASC, a.id ASC", [Number(capa.id)])
    .map((row) => enrichCapaActionRow(row, currentDay))
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END), 0) AS open_count,
      COALESCE(SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END), 0) AS done_count,
      COALESCE(SUM(CASE WHEN status = 'open' AND due_date <> '' AND due_date < ? THEN 1 ELSE 0 END), 0) AS overdue
    FROM capa_actions WHERE capa_id = ?`, [currentDay, Number(capa.id)])
  return {
    capa: {
      id: Number(capa.id),
      number: text(capa.number),
      title: text(capa.title),
      status: text(capa.status),
      status_label: text(capa.status_label),
    },
    rows,
    summary: {
      total: summaryRow ? int(summaryRow.total) : 0,
      open: summaryRow ? int(summaryRow.open_count) : 0,
      done: summaryRow ? int(summaryRow.done_count) : 0,
      overdue: summaryRow ? int(summaryRow.overdue) : 0,
    },
  }
}

/**
 * 新增措施：CAPA 必须存在且未关闭 / 未作废；措施内容必填，责任人缺省当前操作员，
 * 计划完成日期可选但必须是真实日历日。新增后为未完成状态并写审计。
 */
export function createCapaAction(store, capaId, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const capa = requireActiveCapa(capaRowOf(db, capaId), '新增措施')
    const action = requiredField(body.action, '请填写措施内容。')
    // 责任人可留空取当前操作员，落库前再兜底一次，保证措施始终有人可跟踪
    const owner = text(body.owner) || actorName(store)
    if (!owner) throw new Error('请填写措施责任人。')
    const dueDate = normalizedDate(body.due_date, '计划完成日期')
    const remark = text(body.remark)
    const createdAt = nowStamp()
    const actionId = insert(db, 'capa_actions', {
      capa_id: Number(capa.id),
      action,
      owner,
      due_date: dueDate,
      status: 'open',
      completed_at: '',
      remark,
      created_by: actorName(store),
      created_at: createdAt,
    })
    const row = capaActionRowOf(db, actionId)
    store.audit('quality.capa.action.create', 'capa_action', String(row.id),
      row.capa_number + ' 新增措施：' + action + '，责任人 ' + owner + (dueDate ? '，计划完成 ' + dueDate : ''))
    return { row }
  })
}

/** 完成措施：CAPA 未关闭 / 未作废且措施为未完成时允许，写完成时间并保留已完成记录。 */
export function completeCapaAction(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = capaActionRowOf(db, id)
    requireActiveCapa({ status: row.capa_status, status_label: row.capa_status_label }, '完成措施')
    if (text(row.status) !== 'open') {
      throw new Error('只有未完成的措施可以标记完成（当前状态：' + row.status_label + '）。')
    }
    run(db, "UPDATE capa_actions SET status = 'done', completed_at = ? WHERE id = ?", [nowStamp(), Number(row.id)])
    const completed = capaActionRowOf(db, row.id)
    store.audit('quality.capa.action.complete', 'capa_action', String(completed.id),
      completed.capa_number + ' 完成措施：' + text(completed.action))
    return { row: completed }
  })
}

/** 重新打开已完成措施：退回未完成并清空完成时间，用于验证不通过时继续跟踪。 */
export function reopenCapaAction(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = capaActionRowOf(db, id)
    if (text(row.status) !== 'done') {
      throw new Error('只有已完成的措施可以重新打开（当前状态：' + row.status_label + '）。')
    }
    run(db, "UPDATE capa_actions SET status = 'open', completed_at = '' WHERE id = ?", [Number(row.id)])
    const reopened = capaActionRowOf(db, row.id)
    store.audit('quality.capa.action.reopen', 'capa_action', String(reopened.id),
      reopened.capa_number + ' 重新打开措施：' + text(reopened.action))
    return { row: reopened }
  })
}

/** 删除措施：只允许删除未完成措施，已完成记录保留用于追溯。 */
export function deleteCapaAction(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = capaActionRowOf(db, id)
    if (text(row.status) !== 'open') {
      throw new Error('只有未完成的措施可以删除，已完成的措施请保留追溯记录。')
    }
    run(db, 'DELETE FROM capa_actions WHERE id = ?', [Number(row.id)])
    store.audit('quality.capa.action.delete', 'capa_action', String(row.id),
      row.capa_number + ' 删除措施：' + text(row.action))
    return { deleted: true, id: Number(row.id), capa_id: Number(row.capa_id), capa_number: text(row.capa_number) }
  })
}

/**
 * 质量看板：按期间汇总检验、结果、类型趋势、不合格物料、采购入库来源的供应商质量
 * 与逾期 CAPA。返回结构固定，空数据时数量为 0、列表为空数组；期间格式非法直接报错。
 */
export function buildQualityDashboard(store, query = {}) {
  const db = store.requireDb()
  const company = get(db, 'SELECT * FROM company WHERE id = 1')
  const requested = text(query.period)
  const fallback = text(company && company.current_period) || currentPeriod()
  const period = requested || fallback
  if (!PERIOD_PATTERN.test(period)) throw new Error('期间格式必须是 YYYY-MM，例如 2026-12。')
  const currentDay = today()

  const inspectionRow = get(db, `SELECT COUNT(*) AS inspections,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected,
      COALESCE(SUM(CASE WHEN result = 'pass' THEN 1 ELSE 0 END), 0) AS passed,
      COALESCE(SUM(CASE WHEN result = 'fail' THEN 1 ELSE 0 END), 0) AS failed,
      COALESCE(SUM(CASE WHEN result = 'conditional' THEN 1 ELSE 0 END), 0) AS conditional,
      COALESCE(SUM(unqualified_qty), 0) AS unqualified_qty,
      COALESCE(SUM(CASE WHEN result = 'fail' AND disposition_status IN ('none', 'partial') THEN 1 ELSE 0 END), 0) AS pending_disposition
    FROM quality_inspections WHERE period = ?`, [period])
  const capaRow = get(db, `SELECT
      COALESCE(SUM(CASE WHEN status IN ('open', 'in_progress', 'pending_verify') THEN 1 ELSE 0 END), 0) AS open_count,
      COALESCE(SUM(CASE WHEN status IN ('open', 'in_progress', 'pending_verify')
        AND due_date <> '' AND due_date < ? THEN 1 ELSE 0 END), 0) AS overdue
    FROM capa_records`, [currentDay])
  const inspected = inspectionRow ? int(inspectionRow.inspected) : 0
  const passed = inspectionRow ? int(inspectionRow.passed) : 0
  const summary = {
    inspections: inspectionRow ? int(inspectionRow.inspections) : 0,
    inspected,
    passed,
    failed: inspectionRow ? int(inspectionRow.failed) : 0,
    conditional: inspectionRow ? int(inspectionRow.conditional) : 0,
    pass_rate: percentOf(passed, inspected),
    unqualified_qty: inspectionRow ? round2(inspectionRow.unqualified_qty) : 0,
    pending_disposition: inspectionRow ? int(inspectionRow.pending_disposition) : 0,
    capa_open: capaRow ? int(capaRow.open_count) : 0,
    capa_overdue: capaRow ? int(capaRow.overdue) : 0,
  }

  const typeRows = all(db, `SELECT type, COUNT(*) AS inspections,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected,
      COALESCE(SUM(CASE WHEN result = 'pass' THEN 1 ELSE 0 END), 0) AS passed,
      COALESCE(SUM(CASE WHEN result = 'fail' THEN 1 ELSE 0 END), 0) AS failed,
      COALESCE(SUM(CASE WHEN result = 'conditional' THEN 1 ELSE 0 END), 0) AS conditional,
      COALESCE(SUM(unqualified_qty), 0) AS unqualified_qty
    FROM quality_inspections WHERE period = ? GROUP BY type`, [period])
  const typeMap = new Map(typeRows.map((row) => [text(row.type), row]))
  const byType = INSPECTION_TYPES.map(([type, code, label]) => {
    const row = typeMap.get(type)
    const typeInspected = row ? int(row.inspected) : 0
    return {
      type: code,
      inspection_type: type,
      label,
      inspections: row ? int(row.inspections) : 0,
      inspected: typeInspected,
      passed: row ? int(row.passed) : 0,
      failed: row ? int(row.failed) : 0,
      conditional: row ? int(row.conditional) : 0,
      unqualified_qty: row ? round2(row.unqualified_qty) : 0,
      pass_rate: percentOf(row ? row.passed : 0, typeInspected),
    }
  })

  const resultRow = get(db, `SELECT
      COALESCE(SUM(CASE WHEN result = 'pending' THEN 1 ELSE 0 END), 0) AS pending,
      COALESCE(SUM(CASE WHEN result = 'pass' THEN 1 ELSE 0 END), 0) AS pass,
      COALESCE(SUM(CASE WHEN result = 'fail' THEN 1 ELSE 0 END), 0) AS fail,
      COALESCE(SUM(CASE WHEN result = 'conditional' THEN 1 ELSE 0 END), 0) AS conditional
    FROM quality_inspections WHERE period = ?`, [period])
  const byResult = {
    pending: resultRow ? int(resultRow.pending) : 0,
    pass: resultRow ? int(resultRow.pass) : 0,
    fail: resultRow ? int(resultRow.fail) : 0,
    conditional: resultRow ? int(resultRow.conditional) : 0,
  }

  // 近 6 个会计期间（含查询期间）按月份升序；没有检验的月份补 0
  const months = periodList(addPeriod(period, -5), period)
  const trendRows = all(db, `SELECT period, COUNT(*) AS inspections,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected,
      COALESCE(SUM(CASE WHEN result = 'pass' THEN 1 ELSE 0 END), 0) AS passed,
      COALESCE(SUM(CASE WHEN result = 'fail' THEN 1 ELSE 0 END), 0) AS failed
    FROM quality_inspections WHERE period >= ? AND period <= ? GROUP BY period`, [months[0], period])
  const trendMap = new Map(trendRows.map((row) => [text(row.period), row]))
  const trends = months.map((month) => {
    const row = trendMap.get(month)
    const monthInspected = row ? int(row.inspected) : 0
    return {
      month,
      period: month,
      inspections: row ? int(row.inspections) : 0,
      inspected: monthInspected,
      passed: row ? int(row.passed) : 0,
      failed: row ? int(row.failed) : 0,
      pass_rate: percentOf(row ? row.passed : 0, monthInspected),
    }
  })

  const topMaterials = all(db, `SELECT m.id AS material_id, m.code AS material_code, m.name AS material_name,
      COUNT(*) AS inspections,
      COALESCE(SUM(CASE WHEN i.status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected,
      COALESCE(SUM(CASE WHEN i.result = 'pass' THEN 1 ELSE 0 END), 0) AS passed,
      COALESCE(SUM(CASE WHEN i.result = 'fail' THEN 1 ELSE 0 END), 0) AS failed,
      COALESCE(SUM(i.unqualified_qty), 0) AS unqualified_qty
    FROM quality_inspections i JOIN materials m ON m.id = i.material_id
    WHERE i.period = ? AND i.material_id IS NOT NULL
    GROUP BY m.id, m.code, m.name
    HAVING COALESCE(SUM(i.unqualified_qty), 0) > 0.004
    ORDER BY unqualified_qty DESC, failed DESC, m.code ASC LIMIT 10`, [period]).map((row) => ({
    material_id: Number(row.material_id),
    material_code: text(row.material_code),
    material_name: text(row.material_name),
    inspections: int(row.inspections),
    inspected: int(row.inspected),
    passed: int(row.passed),
    failed: int(row.failed),
    unqualified_qty: round2(row.unqualified_qty),
    pass_rate: percentOf(row.passed, row.inspected),
  }))

  const supplierQuality = all(db, `SELECT s.id AS supplier_id, s.code AS supplier_code, s.name AS supplier_name,
      COUNT(*) AS inspections,
      COALESCE(SUM(CASE WHEN i.status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected,
      COALESCE(SUM(CASE WHEN i.result = 'pass' THEN 1 ELSE 0 END), 0) AS passed,
      COALESCE(SUM(CASE WHEN i.result = 'fail' THEN 1 ELSE 0 END), 0) AS failed,
      COALESCE(SUM(CASE WHEN i.result = 'conditional' THEN 1 ELSE 0 END), 0) AS conditional,
      COALESCE(SUM(i.unqualified_qty), 0) AS unqualified_qty
    FROM quality_inspections i
    JOIN purchase_inbounds pi ON i.source_type = 'purchase_inbound' AND pi.id = i.source_id
    JOIN suppliers s ON s.id = pi.supplier_id
    WHERE i.period = ?
    GROUP BY s.id, s.code, s.name
    ORDER BY inspections DESC, failed DESC, s.code ASC LIMIT 10`, [period]).map((row) => ({
    supplier_id: Number(row.supplier_id),
    supplier_code: text(row.supplier_code),
    supplier_name: text(row.supplier_name),
    inspections: int(row.inspections),
    inspected: int(row.inspected),
    passed: int(row.passed),
    failed: int(row.failed),
    conditional: int(row.conditional),
    unqualified_qty: round2(row.unqualified_qty),
    pass_rate: percentOf(row.passed, row.inspected),
  }))

  const overdueCapa = all(db, ROW_SELECT + ' WHERE ' + OVERDUE_SQL +
    ' ORDER BY c.due_date ASC, c.id ASC LIMIT 10', [currentDay]).map((row) => enrichCapaRow(row, currentDay))

  return {
    period,
    summary,
    by_type: byType,
    by_result: byResult,
    trends,
    top_materials: topMaterials,
    supplier_quality: supplierQuality,
    overdue_capa: overdueCapa,
  }
}

/**
 * 供应商质量查询范围：period 与 from/to 只能二选一，period 缺省取公司当前期间；
 * 日期区间必须成对给出且开始日期不晚于结束日期。返回统一的 from / to 与趋势结束月。
 */
function supplierQualityRangeOf(db, query) {
  const company = get(db, 'SELECT * FROM company WHERE id = 1')
  const periodInput = text(query && query.period)
  const fromInput = text(query && query.from)
  const toInput = text(query && query.to)
  if (periodInput && (fromInput || toInput)) {
    throw new Error('期间与日期区间只能二选一：请传 period 或 from / to，不要同时传。')
  }
  if (fromInput || toInput) {
    if (!fromInput || !toInput) throw new Error('日期区间需要同时提供 from 与 to。')
    const from = normalizedDate(fromInput, '开始日期')
    const to = normalizedDate(toInput, '结束日期')
    if (from > to) throw new Error('开始日期不能晚于结束日期。')
    return { mode: 'range', period: periodOfDate(to), from, to }
  }
  const period = periodInput || text(company && company.current_period) || currentPeriod()
  if (!PERIOD_PATTERN.test(period)) throw new Error('期间格式必须是 YYYY-MM，例如 2026-12。')
  return { mode: 'period', period, from: periodStart(period), to: periodEnd(period) }
}

/**
 * 供应商关联的 CAPA 明细：一条 CAPA 可能同时通过 supplier_id、供应商来源与检验单来源
 * 指向同一家供应商，先按 (CAPA, 供应商) 去重再计数；未关闭沿用 CAPA_OPEN_STATUSES。
 */
function supplierCapaLinksOf(db) {
  return all(db, `SELECT DISTINCT c.id AS capa_id, c.status AS status, links.supplier_id AS supplier_id
    FROM capa_records c
    JOIN (
      SELECT id AS capa_id, supplier_id AS supplier_id FROM capa_records WHERE supplier_id IS NOT NULL
      UNION
      SELECT id AS capa_id, source_id AS supplier_id FROM capa_records
        WHERE source_type = 'supplier' AND source_id IS NOT NULL
      UNION
      SELECT c3.id AS capa_id, pi.supplier_id AS supplier_id
        FROM capa_records c3
        JOIN quality_inspections i ON c3.source_type = 'inspection' AND i.id = c3.source_id
        JOIN purchase_inbounds pi ON i.source_type = 'purchase_inbound' AND pi.id = i.source_id
        WHERE pi.supplier_id IS NOT NULL
    ) links ON links.capa_id = c.id`)
}

/**
 * 供应商质量绩效报表：以来源为采购入库的检验单关联 purchase_inbounds.supplier_id，
 * 按供应商汇总检验数、已检数、合格 / 不合格、合格率、不合格数量、不合格物料 Top1
 * 与关联 CAPA 存量；同时给出整体 summary 与截至查询结束月的近 6 期趋势。
 * 只读 quality_inspections / purchase_inbounds / suppliers / capa_records 与 materials，
 * 不写业务数据与审计；CAPA 为当前时点存量，不按期间过滤（与质量看板同口径）。
 * 空数据返回空 rows、summary 计数为 0、趋势按月份补 0；非法期间 / 日期区间直接报错。
 */
export function buildSupplierQualityReport(store, query = {}) {
  const db = store.requireDb()
  const range = supplierQualityRangeOf(db, query)
  const rows = all(db, `SELECT s.id AS supplier_id, s.code AS supplier_code, s.name AS supplier_name,
      COUNT(*) AS inspection_count,
      COALESCE(SUM(CASE WHEN i.status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected_count,
      COALESCE(SUM(CASE WHEN i.result = 'pass' THEN 1 ELSE 0 END), 0) AS pass_count,
      COALESCE(SUM(CASE WHEN i.result = 'fail' THEN 1 ELSE 0 END), 0) AS fail_count,
      COALESCE(SUM(CASE WHEN i.result = 'conditional' THEN 1 ELSE 0 END), 0) AS conditional_count,
      COALESCE(SUM(i.unqualified_qty), 0) AS unqualified_qty,
      MAX(i.date) AS last_inspection_date
    FROM quality_inspections i
    JOIN purchase_inbounds pi ON i.source_type = 'purchase_inbound' AND pi.id = i.source_id
    JOIN suppliers s ON s.id = pi.supplier_id
    WHERE i.date >= ? AND i.date <= ?
    GROUP BY s.id, s.code, s.name
    ORDER BY s.code ASC`, [range.from, range.to])

  // 只有出现在本次报表里的供应商才计入 CAPA；汇总按 CAPA 去重，避免同一 CAPA 关联多家供应商时重复
  const supplierIds = new Set(rows.map((row) => int(row.supplier_id)))
  const capaTotals = new Map()
  const capaOpens = new Map()
  const capaTotalIds = new Set()
  const capaOpenIds = new Set()
  for (const link of supplierCapaLinksOf(db)) {
    const supplierId = int(link.supplier_id)
    if (!supplierIds.has(supplierId)) continue
    const capaId = int(link.capa_id)
    if (!capaId) continue
    capaTotalIds.add(capaId)
    capaTotals.set(supplierId, (capaTotals.get(supplierId) || 0) + 1)
    if (CAPA_OPEN_STATUSES.includes(text(link.status))) {
      capaOpenIds.add(capaId)
      capaOpens.set(supplierId, (capaOpens.get(supplierId) || 0) + 1)
    }
  }

  // 不合格物料 Top1：按供应商 + 物料汇总不合格数量，同数量时按不合格单数、物料编码排序取第一条
  const topFailMaterials = new Map()
  for (const row of all(db, `SELECT pi.supplier_id AS supplier_id, m.id AS material_id,
      m.code AS material_code, m.name AS material_name,
      COALESCE(SUM(i.unqualified_qty), 0) AS unqualified_qty,
      COALESCE(SUM(CASE WHEN i.result = 'fail' THEN 1 ELSE 0 END), 0) AS fail_count
    FROM quality_inspections i
    JOIN purchase_inbounds pi ON i.source_type = 'purchase_inbound' AND pi.id = i.source_id
    JOIN materials m ON m.id = i.material_id
    WHERE i.date >= ? AND i.date <= ? AND i.material_id IS NOT NULL
      AND (i.result = 'fail' OR i.unqualified_qty > 0.004)
    GROUP BY pi.supplier_id, m.id, m.code, m.name
    ORDER BY pi.supplier_id ASC, unqualified_qty DESC, fail_count DESC, m.code ASC`,
  [range.from, range.to])) {
    const supplierId = int(row.supplier_id)
    if (!topFailMaterials.has(supplierId)) topFailMaterials.set(supplierId, row)
  }

  const suppliers = rows.map((row) => {
    const supplierId = int(row.supplier_id)
    const top = topFailMaterials.get(supplierId)
    return {
      supplier_id: supplierId,
      supplier_code: text(row.supplier_code),
      supplier_name: text(row.supplier_name),
      inspection_count: int(row.inspection_count),
      inspected_count: int(row.inspected_count),
      pass_count: int(row.pass_count),
      fail_count: int(row.fail_count),
      conditional_count: int(row.conditional_count),
      pass_rate: percentOf(row.pass_count, row.inspected_count),
      unqualified_qty: round2(row.unqualified_qty),
      capa_open: capaOpens.get(supplierId) || 0,
      capa_total: capaTotals.get(supplierId) || 0,
      last_inspection_date: text(row.last_inspection_date),
      top_fail_material: top ? {
        material_id: Number(top.material_id),
        material_code: text(top.material_code),
        material_name: text(top.material_name),
        unqualified_qty: round2(top.unqualified_qty),
        fail_count: int(top.fail_count),
      } : null,
    }
  })

  const inspectedCount = suppliers.reduce((sum, row) => sum + row.inspected_count, 0)
  const passCount = suppliers.reduce((sum, row) => sum + row.pass_count, 0)
  const summary = {
    supplier_count: suppliers.length,
    inspection_count: suppliers.reduce((sum, row) => sum + row.inspection_count, 0),
    inspected_count: inspectedCount,
    pass_count: passCount,
    fail_count: suppliers.reduce((sum, row) => sum + row.fail_count, 0),
    conditional_count: suppliers.reduce((sum, row) => sum + row.conditional_count, 0),
    pass_rate: percentOf(passCount, inspectedCount),
    unqualified_qty: round2(suppliers.reduce((sum, row) => sum + row.unqualified_qty, 0)),
    capa_open: capaOpenIds.size,
    capa_total: capaTotalIds.size,
  }

  // 趋势为截至查询结束月的近 6 个自然月：期间模式固定近 6 期，日期区间模式不早于起始日期；缺失月份补 0
  const months = periodList(addPeriod(range.period, -5), range.period)
  const trendStart = range.mode === 'range' && range.from > months[0] + '-01' ? range.from : months[0] + '-01'
  const trendMap = new Map(all(db, `SELECT substr(i.date, 1, 7) AS month,
      COUNT(*) AS inspection_count,
      COALESCE(SUM(CASE WHEN i.status = 'completed' THEN 1 ELSE 0 END), 0) AS inspected_count,
      COALESCE(SUM(CASE WHEN i.result = 'pass' THEN 1 ELSE 0 END), 0) AS pass_count,
      COALESCE(SUM(CASE WHEN i.result = 'fail' THEN 1 ELSE 0 END), 0) AS fail_count
    FROM quality_inspections i
    JOIN purchase_inbounds pi ON i.source_type = 'purchase_inbound' AND pi.id = i.source_id
    WHERE i.date >= ? AND i.date <= ?
    GROUP BY month ORDER BY month`, [trendStart, range.to]).map((row) => [text(row.month), row]))
  const trend = months.map((month) => {
    const row = trendMap.get(month)
    return {
      month,
      inspection_count: row ? int(row.inspection_count) : 0,
      inspected_count: row ? int(row.inspected_count) : 0,
      pass_count: row ? int(row.pass_count) : 0,
      fail_count: row ? int(row.fail_count) : 0,
      pass_rate: percentOf(row ? row.pass_count : 0, row ? row.inspected_count : 0),
    }
  })

  return {
    mode: range.mode,
    period: range.period,
    from: range.from,
    to: range.to,
    summary,
    rows: suppliers,
    trend,
  }
}

/**
 * CAPA 演示数据：以待完成的成品检验与供应商来料问题各登记一条 CAPA，
 * 一条待处理（未到期）与一条进行中（已逾期）。缺少演示检验单 / 供应商 / 物料时整体跳过，
 * 写入后落 app_meta 标记，重复打开与旧账套升级幂等。
 */
export function ensureCapaSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'capa_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const inspection = get(db, "SELECT * FROM quality_inspections WHERE number = 'FQC-202612-0001'")
  const supplier = get(db, "SELECT * FROM suppliers WHERE code = 'S-001'")
  const material = get(db, "SELECT * FROM materials WHERE code = 'RM-PCB-003'")
  if (!inspection || !supplier || !material) return { seeded: false, reason: '缺少演示检验单/供应商/物料' }
  const company = get(db, 'SELECT * FROM company WHERE id = 1')
  const period = text(company && company.current_period) || currentPeriod()
  const stem = 'CAPA-' + period.replace('-', '') + '-'
  const currentDay = today()
  const inspectionMaterialId = inspection.material_id === null || inspection.material_id === undefined
    ? null : Number(inspection.material_id)
  const records = [
    {
      number: stem + '0001',
      title: '线束成品导通不良纠正预防措施',
      source_type: 'inspection',
      source_id: Number(inspection.id),
      source_number: text(inspection.number),
      material_id: inspectionMaterialId,
      supplier_id: null,
      problem: '成品检验发现 ' + round2(inspection.unqualified_qty) + ' 件线束成品导通不良，需返工并排查压接工序。',
      root_cause: '端子压接高度下限超差，操作员未按首件确认执行压接参数。',
      corrective_action: '隔离并返工本批不良品，重新调整压接机高度并复核首件。',
      preventive_action: '压接工序增加首件确认与每小时巡检，压接参数纳入工装点检表。',
      owner: '吴芳',
      due_date: addDays(currentDay, 20),
      status: 'open',
    },
    {
      number: stem + '0002',
      title: '控制主板来料外观不良供应商改善',
      source_type: 'supplier',
      source_id: Number(supplier.id),
      source_number: text(supplier.code),
      material_id: Number(material.id),
      supplier_id: Number(supplier.id),
      problem: '来料检验发现控制主板板边毛刺与包装破损，影响 SMT 上板。',
      root_cause: '供应商分板后未去毛刺，周转箱缓冲不足导致运输磕碰。',
      corrective_action: '供应商全检在库批次并补发合格品，来料检验加严 AQL 抽检。',
      preventive_action: '要求供应商增加去毛刺工序与周转箱缓冲，季度供应商现场审核跟踪。',
      owner: '张慧',
      due_date: addDays(currentDay, -3),
      status: 'in_progress',
    },
  ]
  return transaction(db, () => {
    let added = 0
    for (const record of records) {
      if (get(db, 'SELECT id FROM capa_records WHERE number = ?', [record.number])) continue
      insert(db, 'capa_records', {
        ...record,
        verified_by: '',
        verified_at: '',
        verify_comment: '',
        created_at: nowStamp(),
        updated_at: nowStamp(),
      })
      added += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('capa_seed', '1')")
    return { seeded: added > 0, records: added }
  })
}
