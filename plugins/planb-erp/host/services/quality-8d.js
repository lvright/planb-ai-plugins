/**
 * 8D 报告：质量问题从 D1 成立团队到 D8 团队认可关闭的完整改进闭环。
 *
 * 8D 常由不合格检验单发起，也可手工登记；D1-D8 每个步骤单独保存内容、责任人、
 * 计划完成日期与完成状态，八步全部完成后才允许关闭；关闭后保留历史记录不允许直接改内容。
 * 本模块只负责 8D 自身数据与来源引用，不自动改动检验单或库存，避免质量改进流程
 * 与业务单据状态互相耦合。报告号按 8D-年月-序号 独立编号。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, round2, run, text, today, transaction,
} from './common.js'

export const EIGHT_D_PHASES = [
  { key: 'd1', label: 'D1 成立团队', hint: '确定 8D 组长、跨部门成员与职责分工' },
  { key: 'd2', label: 'D2 描述问题', hint: '用 5W2H 描述问题：对象、时间、地点、数量、程度' },
  { key: 'd3', label: 'D3 临时围堵措施', hint: '隔离不良品、暂停入库/转序，先止损并验证有效性' },
  { key: 'd4', label: 'D4 根本原因分析', hint: '用 5Why / 鱼骨图定位发生原因与流出原因' },
  { key: 'd5', label: 'D5 永久纠正措施', hint: '针对根本原因制定可执行的永久纠正措施' },
  { key: 'd6', label: 'D6 实施并验证', hint: '落地措施并用数据验证效果，确认问题不再发生' },
  { key: 'd7', label: 'D7 预防再发生', hint: '更新标准/工艺/检验方案，横向展开到同类产品与工序' },
  { key: 'd8', label: 'D8 团队认可与关闭', hint: '总结成果、认可团队贡献并归档关闭' },
]

const PHASE_KEYS = EIGHT_D_PHASES.map((item) => item.key)
const STATUSES = ['open', 'in_progress', 'closed', 'cancelled']
const STATUS_LABELS = { open: '待启动', in_progress: '进行中', closed: '已关闭', cancelled: '已作废' }
const SEVERITIES = ['minor', 'major', 'critical']
const SEVERITY_LABELS = { minor: '轻微', major: '严重', critical: '致命' }
const SOURCE_TYPES = ['inspection', 'disposition', 'supplier', 'customer', 'audit', 'other']
const SOURCE_TYPE_LABELS = {
  inspection: '质量检验单', disposition: '不良处置单', supplier: '供应商',
  customer: '客户投诉', audit: '审计记录', other: '其他来源',
}
const SOURCE_TABLES = {
  inspection: 'quality_inspections', disposition: 'quality_dispositions', supplier: 'suppliers',
}

function parseDefectItems(value) {
  try {
    const items = value ? JSON.parse(value) : []
    return Array.isArray(items) ? items : []
  } catch { return [] }
}

function rowOf(db, id) {
  const row = get(db, 'SELECT r.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit, s.name AS supplier_name ' +
    'FROM quality_8d_reports r LEFT JOIN materials m ON m.id = r.material_id LEFT JOIN suppliers s ON s.id = r.supplier_id ' +
    'WHERE r.id = ?', [int(id)])
  if (!row) throw new Error('8D 报告不存在。')
  return row
}

function stepsOf(db, reportId) {
  const rows = all(db, 'SELECT * FROM quality_8d_steps WHERE report_id = ?', [int(reportId)])
  const byPhase = new Map(rows.map((row) => [text(row.phase), row]))
  return EIGHT_D_PHASES.map((item) => {
    const row = byPhase.get(item.key) || {}
    return {
      id: row.id ? Number(row.id) : 0,
      phase: item.key,
      phase_label: item.label,
      hint: item.hint,
      content: text(row.content),
      owner: text(row.owner),
      due_date: text(row.due_date),
      status: text(row.status, 'pending'),
      status_label: text(row.status) === 'done' ? '已完成' : '待完成',
      completed_at: text(row.completed_at),
      updated_at: text(row.updated_at),
    }
  })
}

function enrich(db, row) {
  const steps = stepsOf(db, row.id)
  const done = steps.filter((step) => step.status === 'done').length
  const currentDay = today()
  const dueDate = text(row.due_date)
  const status = text(row.status)
  const overdue = Boolean(dueDate) && dueDate < currentDay && status !== 'closed' && status !== 'cancelled'
  const sourceType = text(row.source_type)
  return {
    ...row,
    status_label: STATUS_LABELS[status] || status,
    severity_label: SEVERITY_LABELS[text(row.severity)] || text(row.severity),
    source_type_label: SOURCE_TYPE_LABELS[sourceType] || sourceType,
    steps,
    done_count: done,
    progress: Math.round(done / EIGHT_D_PHASES.length * 100),
    current_phase: (steps.find((step) => step.status !== 'done') || {}).phase || 'd8',
    is_overdue: overdue,
    overdue_days: overdue ? Math.max(0, Math.ceil((Date.parse(currentDay) - Date.parse(dueDate)) / 86400000)) : 0,
  }
}

function sourceOf(db, row) {
  const type = text(row.source_type)
  const table = SOURCE_TABLES[type]
  if (!table || !int(row.source_id)) return null
  return get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [int(row.source_id)]) || null
}

export function list8DReports(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const status = text(query.status)
  if (STATUSES.includes(status)) { clauses.push('r.status = ?'); params.push(status) }
  const severity = text(query.severity)
  if (SEVERITIES.includes(severity)) { clauses.push('r.severity = ?'); params.push(severity) }
  const sourceType = text(query.sourceType)
  if (SOURCE_TYPES.includes(sourceType)) { clauses.push('r.source_type = ?'); params.push(sourceType) }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push('(r.number LIKE ? OR r.title LIKE ? OR r.owner LIKE ? OR r.source_number LIKE ? ' +
      'OR r.customer_name LIKE ? OR r.batch_no LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    params.push(like, like, like, like, like, like, like, like)
  }
  const baseWhere = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const currentDay = today()
  const filterClauses = clauses.slice()
  const filterParams = params.slice()
  const overdue = text(query.overdue).toLowerCase()
  if (overdue === '1' || overdue === 'true') {
    filterClauses.push("r.due_date <> '' AND r.due_date < ? AND r.status NOT IN ('closed', 'cancelled')")
    filterParams.push(currentDay)
  } else if (overdue === '0' || overdue === 'false') {
    filterClauses.push("NOT (r.due_date <> '' AND r.due_date < ? AND r.status NOT IN ('closed', 'cancelled'))")
    filterParams.push(currentDay)
  }
  const where = filterClauses.length ? ' WHERE ' + filterClauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM quality_8d_reports r LEFT JOIN materials m ON m.id = r.material_id' + where, filterParams)
  const rows = all(db, 'SELECT r.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit ' +
    'FROM quality_8d_reports r LEFT JOIN materials m ON m.id = r.material_id' + where +
    " ORDER BY CASE WHEN r.status IN ('open', 'in_progress') THEN 0 ELSE 1 END, r.id DESC LIMIT ? OFFSET ?",
    [...filterParams, pageSize, (page - 1) * pageSize]).map((row) => enrich(db, row))
  const summaryRow = get(db, "SELECT COUNT(*) AS total, " +
    "COALESCE(SUM(CASE WHEN r.status = 'open' THEN 1 ELSE 0 END), 0) AS open_count, " +
    "COALESCE(SUM(CASE WHEN r.status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress_count, " +
    "COALESCE(SUM(CASE WHEN r.status = 'closed' THEN 1 ELSE 0 END), 0) AS closed_count, " +
    "COALESCE(SUM(CASE WHEN r.due_date <> '' AND r.due_date < ? AND r.status NOT IN ('closed', 'cancelled') THEN 1 ELSE 0 END), 0) AS overdue " +
    'FROM quality_8d_reports r LEFT JOIN materials m ON m.id = r.material_id' + baseWhere, [currentDay, ...params])
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      total: summaryRow ? int(summaryRow.total) : 0,
      open: summaryRow ? int(summaryRow.open_count) : 0,
      in_progress: summaryRow ? int(summaryRow.in_progress_count) : 0,
      closed: summaryRow ? int(summaryRow.closed_count) : 0,
      overdue: summaryRow ? int(summaryRow.overdue) : 0,
    },
    phases: EIGHT_D_PHASES,
  }
}

export function get8DReport(store, id) {
  const db = store.requireDb()
  const row = enrich(db, rowOf(db, id))
  return {
    row,
    source: sourceOf(db, row),
    material: row.material_id ? get(db, 'SELECT * FROM materials WHERE id = ?', [int(row.material_id)]) : null,
  }
}

function insertSteps(db, reportId, contents = {}) {
  const stamp = nowStamp()
  for (const phase of PHASE_KEYS) {
    run(db, 'INSERT INTO quality_8d_steps (report_id, phase, content, owner, due_date, status, completed_at, updated_at) ' +
      "VALUES (?, ?, ?, '', '', 'pending', '', ?)", [int(reportId), phase, text(contents[phase]), stamp])
  }
}

export function create8DFromInspection(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const inspection = get(db, 'SELECT i.*, m.code AS material_code, m.name AS material_name FROM quality_inspections i ' +
      'LEFT JOIN materials m ON m.id = i.material_id WHERE i.id = ?', [int(body.inspection_id || body.inspectionId)])
    if (!inspection) throw new Error('质检单不存在，不能发起 8D。')
    if (text(inspection.status) !== 'completed') throw new Error('检验单尚未完成，不能发起 8D 报告。')
    const existing = get(db, "SELECT id FROM quality_8d_reports WHERE source_type = 'inspection' AND source_id = ? AND status IN ('open', 'in_progress')", [Number(inspection.id)])
    if (existing) throw new Error('该检验单已有未关闭的 8D 报告，请先完成或作废原报告。')
    const defectItems = parseDefectItems(inspection.defect_items_json)
    const defectText = defectItems.length
      ? defectItems.map((item) => (item.name || item.code || '不良项') + ' ' + round2(item.qty) + ' 件').join('；')
      : '无不良项明细'
    const number = nextDocumentNumber(db, 'quality_8d_reports', '8D', inspection.period)
    const stamp = nowStamp()
    const title = '检验单 ' + inspection.number + ' ' + (inspection.type === 'incoming' ? '来料' : '质量') + '问题 8D 改进'
    const owner = text(body.owner, inspection.inspector)
    const result = run(db, 'INSERT INTO quality_8d_reports ' +
      '(number, title, status, severity, source_type, source_id, source_number, material_id, customer_name, batch_no, ' +
      'occurrence_date, due_date, owner, created_by, created_at, updated_at) ' +
      "VALUES (?, ?, 'open', ?, 'inspection', ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?)",
    [number, title, inspection.result === 'fail' ? 'major' : 'minor', Number(inspection.id), text(inspection.number),
      int(inspection.material_id), text(inspection.batch_no), text(inspection.date), text(body.due_date),
      owner, text(body.created_by), stamp, stamp])
    const id = Number(result.lastInsertRowid)
    insertSteps(db, id, {
      d2: '检验单 ' + inspection.number + ' 判定' + (inspection.result === 'fail' ? '不合格' : '让步接收') +
        '。物料：' + text(inspection.material_code) + ' ' + text(inspection.material_name) +
        '；检验数量 ' + round2(inspection.qty) + '，不合格 ' + round2(inspection.unqualified_qty) +
        '。不良项：' + defectText + (inspection.remark ? '。检验备注：' + inspection.remark : '。'),
      d3: '已对不合格 ' + round2(inspection.unqualified_qty) + ' 件执行隔离并暂停入库/转序，待不良处置评审；' +
        '同时通知生产、采购与仓库同步排查同批次库存。',
    })
    return get8DReport(store, id)
  })
}

export function create8DReport(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const title = text(body.title)
    if (!title) throw new Error('8D 标题不能为空。')
    const severity = text(body.severity, 'major')
    if (!SEVERITIES.includes(severity)) throw new Error('严重度只能是轻微、严重或致命。')
    const sourceType = text(body.source_type)
    if (sourceType && !SOURCE_TYPES.includes(sourceType)) throw new Error('来源类型不合法。')
    const occurrenceDate = text(body.occurrence_date, today())
    const period = occurrenceDate.slice(0, 7)
    const number = nextDocumentNumber(db, 'quality_8d_reports', '8D', period)
    const stamp = nowStamp()
    const result = run(db, 'INSERT INTO quality_8d_reports ' +
      '(number, title, status, severity, source_type, source_id, source_number, material_id, supplier_id, ' +
      'customer_name, batch_no, occurrence_date, due_date, owner, created_by, created_at, updated_at) ' +
      "VALUES (?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [number, title, severity, sourceType, body.source_id ? int(body.source_id) : null, text(body.source_number),
      body.material_id ? int(body.material_id) : null, body.supplier_id ? int(body.supplier_id) : null,
      text(body.customer_name), text(body.batch_no), occurrenceDate, text(body.due_date), text(body.owner),
      text(body.created_by), stamp, stamp])
    const id = Number(result.lastInsertRowid)
    insertSteps(db, id)
    return get8DReport(store, id)
  })
}

export function update8DReport(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = rowOf(db, id)
    if (text(row.status) === 'closed') throw new Error('8D 报告已关闭，不能修改；如需补充请先重新打开。')
    if (text(row.status) === 'cancelled') throw new Error('8D 报告已作废，不能修改。')
    const title = body.title === undefined ? text(row.title) : text(body.title)
    if (!title) throw new Error('8D 标题不能为空。')
    const severity = body.severity === undefined ? text(row.severity) : text(body.severity)
    if (!SEVERITIES.includes(severity)) throw new Error('严重度只能是轻微、严重或致命。')
    run(db, 'UPDATE quality_8d_reports SET title = ?, severity = ?, owner = ?, due_date = ?, material_id = ?, ' +
      'customer_name = ?, batch_no = ?, occurrence_date = ?, source_number = ?, updated_at = ? WHERE id = ?',
    [title, severity, body.owner === undefined ? text(row.owner) : text(body.owner),
      body.due_date === undefined ? text(row.due_date) : text(body.due_date),
      body.material_id === undefined ? row.material_id : (body.material_id ? int(body.material_id) : null),
      body.customer_name === undefined ? text(row.customer_name) : text(body.customer_name),
      body.batch_no === undefined ? text(row.batch_no) : text(body.batch_no),
      body.occurrence_date === undefined ? text(row.occurrence_date) : text(body.occurrence_date),
      body.source_number === undefined ? text(row.source_number) : text(body.source_number),
      nowStamp(), int(id)])
    return get8DReport(store, id)
  })
}

export function save8DStep(store, id, phaseValue, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = rowOf(db, id)
    if (text(row.status) === 'closed') throw new Error('8D 报告已关闭，不能修改步骤；如需补充请先重新打开。')
    if (text(row.status) === 'cancelled') throw new Error('8D 报告已作废，不能修改步骤。')
    const phase = text(phaseValue)
    if (!PHASE_KEYS.includes(phase)) throw new Error('8D 步骤只能是 D1 到 D8。')
    const content = text(body.content)
    const requestedStatus = body.status === undefined ? null : (text(body.status) === 'done' ? 'done' : 'pending')
    if (requestedStatus === 'done' && !content) throw new Error('步骤标记完成前必须填写内容。')
    const existing = get(db, 'SELECT * FROM quality_8d_steps WHERE report_id = ? AND phase = ?', [int(id), phase])
    if (!existing) throw new Error('8D 步骤不存在，请刷新后重试。')
    const nextStatus = requestedStatus === null ? text(existing.status) : requestedStatus
    const stamp = nowStamp()
    run(db, 'UPDATE quality_8d_steps SET content = ?, owner = ?, due_date = ?, status = ?, completed_at = ?, updated_at = ? WHERE id = ?',
      [content, body.owner === undefined ? text(existing.owner) : text(body.owner),
        body.due_date === undefined ? text(existing.due_date) : text(body.due_date),
        nextStatus, nextStatus === 'done' ? stamp : '', stamp, Number(existing.id)])
    const done = get(db, "SELECT COUNT(*) AS n FROM quality_8d_steps WHERE report_id = ? AND status = 'done'", [int(id)])
    const nextReportStatus = text(row.status) === 'open' && done && Number(done.n) > 0 ? 'in_progress' : text(row.status)
    run(db, 'UPDATE quality_8d_reports SET status = ?, updated_at = ? WHERE id = ?', [nextReportStatus, stamp, int(id)])
    return get8DReport(store, id)
  })
}

export function close8DReport(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = rowOf(db, id)
    if (text(row.status) === 'closed') throw new Error('8D 报告已关闭，无需重复关闭。')
    if (text(row.status) === 'cancelled') throw new Error('8D 报告已作废，不能关闭。')
    const steps = stepsOf(db, row.id)
    const pending = steps.filter((step) => step.status !== 'done')
    if (pending.length) throw new Error('还有 ' + pending.length + ' 个步骤未完成：' + pending.map((step) => step.phase_label).join('、') + '。')
    const stamp = nowStamp()
    run(db, 'UPDATE quality_8d_steps SET updated_at = ? WHERE report_id = ?', [stamp, int(id)])
    if (body.remark) {
      const d8 = steps.find((step) => step.phase === 'd8')
      run(db, 'UPDATE quality_8d_steps SET content = ?, updated_at = ? WHERE id = ?',
        [text(d8.content) + (text(d8.content) ? '；' : '') + '关闭意见：' + text(body.remark), stamp, int(d8.id)])
    }
    run(db, "UPDATE quality_8d_reports SET status = 'closed', closed_at = ?, updated_at = ? WHERE id = ?", [stamp, stamp, int(id)])
    return get8DReport(store, id)
  })
}

export function reopen8DReport(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = rowOf(db, id)
    if (text(row.status) !== 'closed') throw new Error('只有已关闭的 8D 报告可以重新打开。')
    run(db, "UPDATE quality_8d_reports SET status = 'in_progress', closed_at = '', updated_at = ? WHERE id = ?", [nowStamp(), int(id)])
    return get8DReport(store, id)
  })
}

export function cancel8DReport(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = rowOf(db, id)
    if (text(row.status) === 'closed') throw new Error('已关闭的 8D 报告不能作废。')
    if (text(row.status) === 'cancelled') throw new Error('8D 报告已作废。')
    run(db, "UPDATE quality_8d_reports SET status = 'cancelled', updated_at = ? WHERE id = ?", [nowStamp(), int(id)])
    return get8DReport(store, id)
  })
}

/** 可发起 8D 的已完成不合格检验单：排除已有未关闭 8D 的记录，供页面选择。 */
export function list8DInspectionCandidates(store) {
  const db = store.requireDb()
  const rows = all(db, 'SELECT i.id, i.number, i.date, i.type, i.result, i.qty, i.unqualified_qty, i.inspector, ' +
    'm.code AS material_code, m.name AS material_name FROM quality_inspections i ' +
    'LEFT JOIN materials m ON m.id = i.material_id ' +
    "WHERE i.status = 'completed' AND i.result IN ('fail', 'conditional') " +
    "AND NOT EXISTS (SELECT 1 FROM quality_8d_reports r WHERE r.source_type = 'inspection' AND r.source_id = i.id AND r.status IN ('open', 'in_progress')) " +
    'ORDER BY i.date DESC, i.id DESC LIMIT 100')
  return { rows, total: rows.length }
}
