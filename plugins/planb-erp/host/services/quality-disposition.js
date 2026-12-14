/**
 * 质量不良处置服务：把检验不合格数量按返工 / 报废 / 让步接收 / 退货落地。
 *
 * 处置单先建草稿，提交后不可修改，只能作废草稿。同一检验单的草稿与已提交
 * 数量合计不得超过不合格数量，避免重复处置；提交后按已提交数量回写检验单
 * disposition_status（none 未处置 / partial 部分处置 / done 已处置）。
 * 只有报废会按库存均价出库并写 inventory_movements（type='quality_scrap'），
 * 返工 / 让步接收 / 退货只记录处置，不移动库存。报废出库同时生成存货转出凭证
 * （借营业外支出、贷原材料或库存商品），保证库存金额与总账 1403 / 1405 始终勾稽；
 * 出库成本为零时跳过凭证，避免生成零金额分录。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen, removeAutoVouchers } from './voucher.js'
import { getQualityInspection } from './quality.js'
import {
  materialRow, stockOut, stockRowOf, warehouseRow, writeInventoryVoucher,
} from './inventory.js'

const DISPOSITION_TYPES = ['rework', 'scrap', 'concession', 'return']

const DISPOSITION_LABELS = {
  rework: '返工',
  scrap: '报废',
  concession: '让步接收',
  return: '退货',
}

const STATUSES = ['draft', 'posted', 'cancelled']

const STATUS_LABELS = {
  draft: '草稿',
  posted: '已提交',
  cancelled: '已作废',
}

const DISPOSITION_STATUS_LABELS = {
  none: '未处置',
  partial: '部分处置',
  done: '已处置',
}

const TYPE_LABELS = {
  incoming: '来料检验',
  process: '过程检验',
  final: '成品检验',
  outgoing: '出货检验',
}

const RESULT_LABELS = {
  pending: '待检',
  pass: '合格',
  fail: '不合格',
  conditional: '让步接收',
}

const ROW_SELECT = `SELECT d.*, i.number AS inspection_number, i.type AS inspection_type,
    i.qty AS inspection_qty, i.qualified_qty AS inspection_qualified_qty,
    i.unqualified_qty AS inspection_unqualified_qty, i.result AS inspection_result,
    i.status AS inspection_status, i.disposition_status AS inspection_disposition_status,
    m.code AS material_code, m.name AS material_name, m.spec, m.unit, m.default_warehouse_id,
    w.name AS warehouse_name,
    COALESCE((SELECT SUM(p.qty) FROM quality_dispositions p
      WHERE p.inspection_id = d.inspection_id AND p.status = 'posted'), 0) AS inspection_posted_qty
  FROM quality_dispositions d
  LEFT JOIN quality_inspections i ON i.id = d.inspection_id
  LEFT JOIN materials m ON m.id = d.material_id
  LEFT JOIN warehouses w ON w.id = d.warehouse_id`

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

/** 由状态与已提交数量推导检验单处置状态：0 未处置，未到不合格数量为部分，达到为已处置。 */
function dispositionStatusOf(unqualifiedQty, postedQty) {
  const unqualified = round2(unqualifiedQty)
  const posted = round2(postedQty)
  if (posted <= 0.004) return 'none'
  return posted + 0.004 >= unqualified ? 'done' : 'partial'
}

function labelOf(map, value) {
  return map[value] || value || ''
}

function enrichRow(row) {
  if (!row) return row
  const unqualified = round2(row.inspection_unqualified_qty)
  const posted = round2(row.inspection_posted_qty)
  row.disposition_label = labelOf(DISPOSITION_LABELS, row.disposition)
  row.status_label = labelOf(STATUS_LABELS, row.status)
  row.inspection_type_label = labelOf(TYPE_LABELS, row.inspection_type)
  row.inspection_result_label = labelOf(RESULT_LABELS, row.inspection_result)
  row.inspection_disposition_status_label = labelOf(DISPOSITION_STATUS_LABELS, row.inspection_disposition_status)
  row.inspection_posted_qty = posted
  row.inspection_remaining_qty = round2(Math.max(0, unqualified - posted))
  return row
}

function dispositionRowOf(db, id) {
  const row = get(db, ROW_SELECT + ' WHERE d.id = ?', [int(id)])
  if (!row) throw new Error('不良处置单不存在。')
  return enrichRow(row)
}

/** 已提交数量：只有 posted 计入已处置，草稿 / 已作废不占用不合格数量。 */
function postedQtyOf(db, inspectionId) {
  const row = get(db, `SELECT COALESCE(SUM(qty), 0) AS qty FROM quality_dispositions
    WHERE inspection_id = ? AND status = 'posted'`, [int(inspectionId)])
  return row ? round2(row.qty) : 0
}

/** 已占用数量：草稿与已提交合计，用于新建时限制超处置（作废释放占用）。 */
function occupiedQtyOf(db, inspectionId) {
  const row = get(db, `SELECT COALESCE(SUM(qty), 0) AS qty FROM quality_dispositions
    WHERE inspection_id = ? AND status IN ('draft', 'posted')`, [int(inspectionId)])
  return row ? round2(row.qty) : 0
}

/** 回写检验单处置状态；返回最新状态与数量摘要，供接口与审计使用。 */
function syncInspectionDispositionStatus(db, inspectionId) {
  const inspection = get(db, 'SELECT * FROM quality_inspections WHERE id = ?', [int(inspectionId)])
  if (!inspection) return null
  const posted = postedQtyOf(db, inspectionId)
  const unqualified = round2(inspection.unqualified_qty)
  const status = dispositionStatusOf(unqualified, posted)
  if (text(inspection.disposition_status, 'none') !== status) {
    run(db, 'UPDATE quality_inspections SET disposition_status = ? WHERE id = ?', [status, Number(inspection.id)])
  }
  return {
    id: Number(inspection.id),
    number: text(inspection.number),
    disposition_status: status,
    disposition_status_label: labelOf(DISPOSITION_STATUS_LABELS, status),
    unqualified_qty: unqualified,
    posted_qty: posted,
    remaining_qty: round2(Math.max(0, unqualified - posted)),
  }
}

/** 仓库解析：显式指定优先，其次物料默认仓，最后退回第一间仓库；非法指定仓库直接拒绝。 */
function resolveWarehouseId(db, input, material) {
  const explicit = int(input)
  if (explicit) {
    const warehouse = warehouseRow(db, explicit)
    return Number(warehouse.id)
  }
  if (material && material.default_warehouse_id) return Number(material.default_warehouse_id)
  const first = get(db, 'SELECT id FROM warehouses ORDER BY id LIMIT 1')
  return first ? Number(first.id) : 0
}

export function listQualityDispositions(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const inspectionId = int(query.inspectionId)
  if (inspectionId) { clauses.push('d.inspection_id = ?'); params.push(inspectionId) }
  const materialId = int(query.materialId)
  if (materialId) { clauses.push('d.material_id = ?'); params.push(materialId) }
  if (text(query.from)) { clauses.push('d.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('d.date <= ?'); params.push(text(query.to)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(d.number LIKE ? OR i.number LIKE ? OR m.code LIKE ? OR m.name LIKE ? OR d.remark LIKE ?)')
    const like = '%' + keyword + '%'
    params.push(like, like, like, like, like)
  }
  const baseWhere = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const status = text(query.status)
  const statusClauses = STATUSES.includes(status) ? ['d.status = ?'] : []
  const statusParams = STATUSES.includes(status) ? [status] : []
  const where = (baseWhere || (statusClauses.length ? ' WHERE ' : '')) +
    (statusClauses.length ? (baseWhere ? ' AND ' : '') + statusClauses.join(' AND ') : '')
  const fullParams = params.concat(statusParams)
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const rows = all(db, ROW_SELECT + where + ' ORDER BY d.date DESC, d.id DESC LIMIT ? OFFSET ?', [
    ...fullParams, pageSize, (page - 1) * pageSize,
  ]).map(enrichRow)
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM quality_dispositions d' +
    ' LEFT JOIN quality_inspections i ON i.id = d.inspection_id' +
    ' LEFT JOIN materials m ON m.id = d.material_id' + where, fullParams)
  // 状态页签数量按状态之外的条件统计，切页签时数字不跳变
  const statusCounts = { all: 0, draft: 0, posted: 0, cancelled: 0 }
  for (const row of all(db, 'SELECT d.status, COUNT(*) AS n FROM quality_dispositions d' +
    ' LEFT JOIN quality_inspections i ON i.id = d.inspection_id' +
    ' LEFT JOIN materials m ON m.id = d.material_id' + baseWhere + ' GROUP BY d.status', params)) {
    if (Object.prototype.hasOwnProperty.call(statusCounts, row.status)) statusCounts[row.status] = int(row.n)
    else statusCounts[row.status] = int(row.n)
    statusCounts.all += int(row.n)
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(d.qty), 0) AS qty,
      COALESCE(SUM(CASE WHEN d.disposition = 'scrap' THEN d.qty ELSE 0 END), 0) AS scrap_qty,
      COALESCE(SUM(CASE WHEN d.disposition = 'scrap' AND d.status = 'posted' THEN d.qty ELSE 0 END), 0) AS posted_scrap_qty
    FROM quality_dispositions d
    LEFT JOIN quality_inspections i ON i.id = d.inspection_id
    LEFT JOIN materials m ON m.id = d.material_id` + where, fullParams)
  return {
    rows,
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      count: summaryRow ? int(summaryRow.total) : 0,
      qty: summaryRow ? round2(summaryRow.qty) : 0,
      scrap_qty: summaryRow ? round2(summaryRow.scrap_qty) : 0,
      posted_scrap_qty: summaryRow ? round2(summaryRow.posted_scrap_qty) : 0,
      status_counts: statusCounts,
    },
  }
}

/** 可处置检验单候选：已完成、有不合格数量，且未处置数量仍大于零。 */
export function listPendingInspections(store, query = {}) {
  const db = store.requireDb()
  const clauses = ["i.status = 'completed'", 'i.unqualified_qty > 0.004']
  const params = []
  const materialId = int(query.materialId)
  if (materialId) { clauses.push('i.material_id = ?'); params.push(materialId) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(i.number LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    const like = '%' + keyword + '%'
    params.push(like, like, like)
  }
  clauses.push(`i.unqualified_qty - COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
    WHERE d.inspection_id = i.id AND d.status IN ('draft', 'posted')), 0) > 0.004`)
  const where = ' WHERE ' + clauses.join(' AND ')
  const from = ' FROM quality_inspections i LEFT JOIN materials m ON m.id = i.material_id'
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + from + where, params)
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 100)))
  const rows = all(db, `SELECT i.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit,
      m.default_warehouse_id,
      COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
        WHERE d.inspection_id = i.id AND d.status = 'posted'), 0) AS posted_qty,
      COALESCE((SELECT SUM(d.qty) FROM quality_dispositions d
        WHERE d.inspection_id = i.id AND d.status IN ('draft', 'posted')), 0) AS occupied_qty` + from + where +
    ' ORDER BY i.date DESC, i.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  for (const row of rows) {
    const unqualified = round2(row.unqualified_qty)
    const occupied = round2(row.occupied_qty)
    row.type_label = labelOf(TYPE_LABELS, row.type)
    row.result_label = labelOf(RESULT_LABELS, row.result)
    row.disposed_qty = round2(row.posted_qty)
    row.occupied_qty = occupied
    row.remaining_qty = round2(Math.max(0, unqualified - occupied))
    row.disposition_status = row.disposition_status || dispositionStatusOf(unqualified, row.posted_qty)
    row.disposition_status_label = labelOf(DISPOSITION_STATUS_LABELS, row.disposition_status)
  }
  return { rows, total: totalRow ? int(totalRow.n) : 0, page, pageSize }
}

export function getQualityDisposition(store, id) {
  const db = store.requireDb()
  const row = dispositionRowOf(db, id)
  const inspectionDetail = getQualityInspection(store, row.inspection_id)
  const inspection = inspectionDetail && inspectionDetail.row ? inspectionDetail.row : null
  if (inspection) {
    inspection.posted_qty = postedQtyOf(db, row.inspection_id)
    inspection.occupied_qty = occupiedQtyOf(db, row.inspection_id)
    inspection.remaining_qty = round2(Math.max(0, round2(inspection.unqualified_qty) - inspection.posted_qty))
    inspection.disposition_status_label = labelOf(DISPOSITION_STATUS_LABELS, inspection.disposition_status)
  }
  return { row, inspection }
}

export function saveQualityDisposition(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const inspectionId = int(body.inspection_id)
    if (!(inspectionId > 0)) throw new Error('请选择检验单。')
    const inspection = get(db, 'SELECT * FROM quality_inspections WHERE id = ?', [inspectionId])
    if (!inspection) throw new Error('检验单不存在。')
    if (text(inspection.status) !== 'completed') throw new Error('检验单尚未完成检验，不能发起不良处置。')
    const unqualifiedQty = round2(inspection.unqualified_qty)
    if (!(unqualifiedQty > 0.004)) throw new Error('检验单没有不合格数量，无需处置。')
    const disposition = text(body.disposition)
    if (!DISPOSITION_TYPES.includes(disposition)) throw new Error('处置方式只能是返工、报废、让步接收或退货。')
    const qty = round2(body.qty)
    if (!(qty > 0)) throw new Error('处置数量必须大于零。')
    const remaining = round2(unqualifiedQty - occupiedQtyOf(db, inspectionId))
    if (qty > remaining + 0.004) {
      throw new Error('处置数量超出待处置不合格数量：本次 ' + qty + '，待处置 ' + remaining + '。')
    }
    const materialId = int(inspection.material_id)
    const material = materialId ? materialRow(db, materialId) : null
    const warehouseId = resolveWarehouseId(db, body.warehouse_id, material)
    const date = text(body.date, today())
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const id = insert(db, 'quality_dispositions', {
      number: nextDocumentNumber(db, 'quality_dispositions', 'CZ', period),
      inspection_id: inspectionId,
      material_id: material ? Number(material.id) : null,
      warehouse_id: warehouseId || null,
      qty,
      disposition,
      status: 'draft',
      date,
      period,
      remark: text(body.remark),
      created_at: nowStamp(),
    })
    return { row: dispositionRowOf(db, id) }
  })
}

/**
 * 报废出库贷方科目：原材料冲减 1403，成品与半成品冲减 1405，其余按材料类存货处理。
 * 借方统一记营业外支出 6711，报废损失不进生产成本，避免成品入库时重复结转。
 */
function scrapCreditAccountOf(material) {
  const category = text(material && material.category)
  return category === '成品' || category === '半成品' ? '1405' : '1403'
}

/**
 * 提交处置：报废按指定 / 默认仓库与库存均价出库，其余处置只改状态并回写检验单。
 * 报废凭证先按出库前库存均价算好金额并生成，再在事务里做出库与状态回写，
 * 事务失败按来源删除本次凭证，避免留下只有凭证没有出库的账。
 */
export function postQualityDisposition(store, id) {
  const db = store.requireDb()
  const row = get(db, 'SELECT * FROM quality_dispositions WHERE id = ?', [int(id)])
  if (!row) throw new Error('不良处置单不存在。')
  if (text(row.status) !== 'draft') throw new Error('只有草稿状态的不良处置单可以提交。')
  const inspection = get(db, 'SELECT * FROM quality_inspections WHERE id = ?', [int(row.inspection_id)])
  if (!inspection) throw new Error('不良处置单关联的检验单不存在。')
  if (text(inspection.status) !== 'completed') throw new Error('检验单尚未完成检验，不能提交不良处置。')
  assertPeriodOpen(db, row.period)
  const unqualifiedQty = round2(inspection.unqualified_qty)
  const otherPosted = postedQtyOf(db, row.inspection_id)
  if (round2(otherPosted + round2(row.qty)) > unqualifiedQty + 0.004) {
    throw new Error('提交后处置数量将超出不合格数量：已提交 ' + otherPosted + '，本次 ' + round2(row.qty) +
      '，不合格 ' + unqualifiedQty + '。')
  }
  const scrap = text(row.disposition) === 'scrap'
  let materialId = int(row.material_id) || int(inspection.material_id)
  let warehouseId = int(row.warehouse_id)
  let warehouse = null
  let voucher = null
  if (scrap) {
    if (!(materialId > 0)) throw new Error('检验单未关联物料，不能对报废做库存出库。')
    const material = materialRow(db, materialId)
    warehouseId = warehouseId || resolveWarehouseId(db, 0, material)
    if (!(warehouseId > 0)) throw new Error('没有可用仓库，不能对报废做库存出库。')
    warehouse = warehouseRow(db, warehouseId)
    const stockRow = stockRowOf(db, materialId, warehouseId)
    const unitCost = stockRow && Number(stockRow.avg_cost) > 0 ? Number(stockRow.avg_cost) : 0
    const amount = round2(round2(row.qty) * unitCost)
    if (amount > 0) {
      voucher = writeInventoryVoucher(db, {
        date: text(row.date),
        period: text(row.period),
        source: 'quality_scrap',
        source_id: Number(row.id),
        summary: '不良处置报废 ' + text(row.number),
        entries: [
          { account_code: '6711', debit: amount, summary: '报废损失 ' + text(material.name) },
          { account_code: scrapCreditAccountOf(material), credit: amount, summary: '报废出库 ' + text(material.name) },
        ],
      })
    }
  }
  try {
    return transaction(db, () => {
      let stock = null
      if (scrap) {
        stock = stockOut(db, {
          material_id: materialId,
          warehouse_id: warehouseId,
          qty: round2(row.qty),
          date: text(row.date),
          period: text(row.period),
          type: 'quality_scrap',
          source_type: 'quality_disposition',
          source_id: Number(row.id),
          number: text(row.number),
          remark: '不良处置报废 ' + (text(row.remark) || text(row.number)),
        })
        stock.warehouse_id = Number(warehouse.id)
        stock.warehouse_name = text(warehouse.name)
      }
      run(db, `UPDATE quality_dispositions SET status = 'posted', posted_at = ?, material_id = ?, warehouse_id = ?,
        voucher_id = ? WHERE id = ?`, [
        nowStamp(), materialId || null, warehouseId || null,
        voucher ? Number(voucher.id) : null, Number(row.id),
      ])
      const inspectionState = syncInspectionDispositionStatus(db, row.inspection_id)
      return { row: dispositionRowOf(db, row.id), inspection: inspectionState, stock, voucher }
    })
  } catch (error) {
    if (voucher) {
      try { removeAutoVouchers(db, 'quality_scrap', String(row.id)) } catch { /* 补偿失败时保留原始错误 */ }
    }
    throw error
  }
}

export function cancelQualityDisposition(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = get(db, 'SELECT * FROM quality_dispositions WHERE id = ?', [int(id)])
    if (!row) throw new Error('不良处置单不存在。')
    if (text(row.status) !== 'draft') throw new Error('只有草稿状态的不良处置单可以作废。')
    run(db, "UPDATE quality_dispositions SET status = 'cancelled' WHERE id = ?", [Number(row.id)])
    return { row: dispositionRowOf(db, row.id) }
  })
}
