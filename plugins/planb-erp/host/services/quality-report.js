/**
 * 质量检验报告：检验完成时按检验单、标准快照、检查项结果与不良项自动生成专业报告，
 * 报告号独立于检验单号（JYBG-年月-序号），快照 JSON 保存，历史报告不随方案/检验单后续调整变化。
 *
 * 只由质量检验服务在完成事务内调用；已完成但尚未生成报告的旧检验单在首次查看时补齐。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, round2, run, text, transaction,
} from './common.js'

const TYPE_LABELS = {
  incoming: '来料检验', process: '过程检验', final: '成品检验',
  outgoing: '出货检验', first_article: '首件检验', patrol: '巡检',
}

const RESULT_LABELS = { pending: '待检', pass: '合格', fail: '不合格', conditional: '让步接收' }
const ITEM_RESULT_LABELS = { pass: '合格', fail: '不合格', na: '不适用' }
const DEFECT_SEVERITY_LABELS = { minor: '轻微', major: '严重', critical: '致命' }
const SOURCE_TYPE_LABELS = {
  purchase_order: '采购订单', work_order: '生产订单', purchase_inbound: '采购入库单',
  sales_order: '销售订单', sales_outbound: '销售出库单',
}

const SOURCE_TABLES = {
  purchase_order: 'purchase_orders', work_order: 'work_orders', purchase_inbound: 'purchase_inbounds',
  sales_order: 'sales_orders', sales_outbound: 'sales_outbounds',
}

const CONCLUSION_TEXT = {
  pass: '经检验，本批产品各项检验项目符合检验标准要求，判定合格，同意入库/转序。',
  fail: '经检验，本批产品存在不合格项，判定不合格，请按不良处置流程办理返工、报废或退货。',
  conditional: '经检验，本批产品存在让步接收项，经质量评审后让步接收，请按评审结论使用。',
  pending: '检验尚未完成，不能生成检验报告。',
}

function insertRow(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function parseJson(value, fallback) {
  try {
    const parsed = value ? JSON.parse(value) : fallback
    return parsed === undefined || parsed === null ? fallback : parsed
  } catch { return fallback }
}

function companyOf(db) {
  const row = get(db, 'SELECT * FROM company WHERE id = 1') || {}
  return {
    name: text(row.name), short_name: text(row.short_name), address: text(row.address),
    phone: text(row.phone), tax_no: text(row.tax_no), industry: text(row.industry),
  }
}

function sourceOf(db, row) {
  const type = text(row && row.source_type)
  if (!type) return null
  const table = SOURCE_TABLES[type]
  const target = table ? get(db, 'SELECT number, status, date FROM ' + table + ' WHERE id = ?', [int(row.source_id)]) : null
  return {
    type,
    type_label: SOURCE_TYPE_LABELS[type] || type,
    id: int(row.source_id),
    number: target ? text(target.number) : '',
    status: target ? text(target.status) : '',
    date: target ? text(target.date) : '',
  }
}

function standardOf(db, row) {
  if (!int(row && row.standard_id)) return null
  const standard = get(db, 'SELECT * FROM quality_standards WHERE id = ?', [int(row.standard_id)])
  if (!standard) return null
  return {
    id: Number(standard.id), code: text(standard.code), name: text(standard.name),
    type: text(standard.type), type_label: TYPE_LABELS[text(standard.type)] || text(standard.type),
  }
}

function samplingOf(db, inspectionId) {
  const row = get(db, 'SELECT * FROM quality_sampling_records WHERE inspection_id = ? ORDER BY sampled_at DESC, id DESC LIMIT 1', [int(inspectionId)])
  if (!row) return null
  return {
    standard_code: text(row.standard_code), standard_name: text(row.standard_name),
    lot_size: round2(row.lot_size), sample_size: round2(row.sample_size), aql: Number(row.aql) || 0,
    accept_number: Number(row.accept_number) || 0, reject_number: Number(row.reject_number) || 0,
    defectives: round2(row.defectives), verdict: text(row.verdict),
    verdict_label: row.verdict === 'accept' ? '接收' : row.verdict === 'reject' ? '拒收' : '不适用',
    inspector: text(row.inspector), sampled_at: text(row.sampled_at),
  }
}

function resultsOf(db, inspectionId) {
  return all(db, 'SELECT * FROM quality_inspection_results WHERE inspection_id = ? ORDER BY item_index ASC, id ASC', [int(inspectionId)])
    .map((row, index) => ({
      index: index + 1,
      item_name: text(row.item_name),
      standard: text(row.standard),
      method: text(row.method),
      lower_limit: row.lower_limit === null || row.lower_limit === undefined ? null : Number(row.lower_limit),
      upper_limit: row.upper_limit === null || row.upper_limit === undefined ? null : Number(row.upper_limit),
      measured_value: text(row.measured_value),
      result: text(row.result),
      result_label: ITEM_RESULT_LABELS[text(row.result)] || text(row.result),
      remark: text(row.remark),
    }))
}

function defectItemsOf(row) {
  const items = parseJson(row && row.defect_items_json, [])
  return (Array.isArray(items) ? items : []).map((item, index) => ({
    index: index + 1,
    code: text(item.code),
    name: text(item.name),
    severity: text(item.severity),
    severity_label: DEFECT_SEVERITY_LABELS[text(item.severity)] || text(item.severity),
    qty: round2(item.qty),
    remark: text(item.remark),
  }))
}

function makeSnapshot(db, inspection, options = {}) {
  const source = sourceOf(db, inspection)
  const sample = samplingOf(db, inspection.id)
  const results = resultsOf(db, inspection.id)
  const defectItems = defectItemsOf(inspection)
  const qty = round2(inspection.qty)
  const qualified = round2(inspection.qualified_qty)
  const unqualified = round2(inspection.unqualified_qty)
  const result = text(inspection.result)
  const generatedAt = nowStamp()
  return {
    schema: 'planb-erp-inspection-report-v1',
    report_number: text(options.number),
    generated_at: generatedAt,
    generated_by: text(options.generatedBy, inspection.inspector),
    company: companyOf(db),
    inspection: {
      id: Number(inspection.id), number: text(inspection.number), date: text(inspection.date), period: text(inspection.period),
      type: text(inspection.type), type_label: TYPE_LABELS[text(inspection.type)] || text(inspection.type),
      status: 'completed', result, result_label: RESULT_LABELS[result] || result,
      inspector: text(inspection.inspector), remark: text(inspection.remark),
    },
    source,
    material: {
      code: text(inspection.material_code), name: text(inspection.material_name),
      spec: text(inspection.spec), unit: text(inspection.unit),
    },
    quantity: {
      lot_size: qty, qualified_qty: qualified, unqualified_qty: unqualified,
      defect_rate: qty > 0 ? Math.round(unqualified / qty * 10000) / 100 : 0,
    },
    standard: standardOf(db, inspection),
    sampling: sample,
    results,
    defect_items: defectItems,
    defect_total: round2(defectItems.reduce((sum, item) => sum + item.qty, 0)),
    conclusion: {
      result,
      result_label: RESULT_LABELS[result] || result,
      text: CONCLUSION_TEXT[result] || CONCLUSION_TEXT.pending,
      level: result === 'pass' ? 'pass' : result === 'fail' ? 'fail' : 'conditional',
    },
    signatures: {
      inspector: text(inspection.inspector), reviewer: '', approver: '', date: text(inspection.date),
    },
    notes: [
      '本报告由系统在检验完成时自动生成，检验项与不良项均为完成时的快照。',
      '报告结论仅对本次抽样/检验批次有效，签章后生效。',
    ],
  }
}

/**
 * 生成（或读取）检验报告：必须检验已完成；已存在报告直接复用，保证重复调用幂等。
 * 不自行开启事务，由完成检验的事务或查看接口的事务包住。
 */
export function ensureInspectionReport(db, inspectionId, options = {}) {
  const inspection = get(db, 'SELECT i.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit FROM quality_inspections i LEFT JOIN materials m ON m.id = i.material_id WHERE i.id = ?', [int(inspectionId)])
  if (!inspection) throw new Error('质检单不存在。')
  const existing = get(db, 'SELECT * FROM quality_inspection_reports WHERE inspection_id = ?', [Number(inspection.id)])
  if (existing) {
    return {
      row: { id: Number(existing.id), number: text(existing.number), inspection_id: Number(existing.inspection_id), generated_at: text(existing.generated_at) },
      report: parseJson(existing.report_json, null),
    }
  }
  if (text(inspection.status) !== 'completed') throw new Error('检验尚未完成，不能生成检验报告。')
  const number = nextDocumentNumber(db, 'quality_inspection_reports', 'JYBG', inspection.period)
  const generatedAt = nowStamp()
  const report = makeSnapshot(db, inspection, { number, generatedBy: text(options.generatedBy, inspection.inspector) })
  report.report_number = number
  report.generated_at = generatedAt
  const id = insertRow(db, 'quality_inspection_reports', {
    number,
    inspection_id: Number(inspection.id),
    inspection_number: text(inspection.number),
    period: text(inspection.period),
    generated_by: text(options.generatedBy, inspection.inspector),
    generated_at: generatedAt,
    report_json: JSON.stringify(report),
    created_at: generatedAt,
  })
  return {
    row: { id: Number(id), number, inspection_id: Number(inspection.id), generated_at: generatedAt },
    report,
  }
}

/** 查看检验报告：已完成检验单没有报告时懒生成；草稿/未完成返回中文错误。 */
export function getInspectionReport(store, inspectionId) {
  const db = store.requireDb()
  return transaction(db, () => ensureInspectionReport(db, inspectionId))
}
