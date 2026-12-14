/**
 * 库存预留/锁库服务：有效预留从可用量里占用，不写库存主表、不参与成本核算。
 *
 * 可用量 = 现存量 - 有效预留合计；预留在库存主表之外独立留痕，释放只改状态并记录
 * 释放人与时间，调整只改数量并写审计。库存预警与报表仍按现存量口径，
 * 本服务只给库存查询页补充预留/可用两列，避免影响既有库存与成本算法。
 */
import {
  all, get, int, nextNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'

const SOURCE_TYPE_LABELS = {
  sales_order: '销售订单',
  work_order: '生产工单',
  purchase_request: '采购申请',
  manual: '手工预留',
  other: '其他',
}

export function reservationSourceLabel(type) {
  const key = text(type)
  if (!key) return ''
  return SOURCE_TYPE_LABELS[key] || key
}

export function pairKey(materialId, warehouseId) {
  return String(int(materialId)) + '-' + String(int(warehouseId))
}

function materialOf(db, materialId) {
  const row = get(db, 'SELECT * FROM materials WHERE id = ?', [int(materialId)])
  if (!row) throw new Error('物料不存在：' + text(materialId))
  return row
}

function warehouseOf(db, warehouseId) {
  const row = get(db, 'SELECT * FROM warehouses WHERE id = ?', [int(warehouseId)])
  if (!row) throw new Error('仓库不存在：' + text(warehouseId))
  return row
}

function actorOf(store) {
  const user = store.currentUser()
  return text(user.display_name, text(user.username, '系统'))
}

export function stockQtyOf(db, materialId, warehouseId) {
  const row = get(db, 'SELECT qty FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [
    int(materialId), int(warehouseId),
  ])
  return row ? round2(row.qty) : 0
}

/** 某物料在某仓库的有效预留合计。 */
export function activeReservedQtyOf(db, materialId, warehouseId) {
  const row = get(db, `SELECT COALESCE(SUM(qty), 0) AS qty FROM inventory_reservations
    WHERE status = 'active' AND material_id = ? AND warehouse_id = ?`, [int(materialId), int(warehouseId)])
  return round2(row ? row.qty : 0)
}

/** 有效预留按「物料 + 仓库」汇总；库存列表一次取回，避免逐行查询。 */
export function activeReservedMapOf(db) {
  const rows = all(db, `SELECT material_id, warehouse_id, SUM(qty) AS qty FROM inventory_reservations
    WHERE status = 'active' GROUP BY material_id, warehouse_id`)
  const map = new Map()
  for (const row of rows) map.set(pairKey(row.material_id, row.warehouse_id), round2(row.qty))
  return map
}

export function availableQtyOf(db, materialId, warehouseId) {
  return round2(stockQtyOf(db, materialId, warehouseId) - activeReservedQtyOf(db, materialId, warehouseId))
}

const LIST_SELECT = `SELECT r.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
    m.unit, w.code AS warehouse_code, w.name AS warehouse_name
  FROM inventory_reservations r
  LEFT JOIN materials m ON m.id = r.material_id
  LEFT JOIN warehouses w ON w.id = r.warehouse_id`

function reservationRowOf(db, id) {
  const row = get(db, LIST_SELECT + ' WHERE r.id = ?', [int(id)])
  return row ? normalizeRow(row) : null
}

function normalizeRow(row) {
  return {
    ...row,
    id: Number(row.id),
    material_id: Number(row.material_id),
    warehouse_id: Number(row.warehouse_id),
    qty: round2(row.qty),
    source_id: row.source_id === null || row.source_id === undefined ? null : Number(row.source_id),
    source_type_label: reservationSourceLabel(row.source_type),
    status: text(row.status, 'active'),
  }
}

/** 列表筛选：物料、仓库与关键字；状态页签单独过滤，汇总按其余筛选范围统计。 */
function filterOf(query = {}) {
  const clauses = []
  const params = []
  const materialId = int(query.materialId)
  if (materialId) { clauses.push('r.material_id = ?'); params.push(materialId) }
  const warehouseId = int(query.warehouseId)
  if (warehouseId) { clauses.push('r.warehouse_id = ?'); params.push(warehouseId) }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    clauses.push(`(r.number LIKE ? OR r.reserved_for LIKE ? OR r.remark LIKE ? OR m.code LIKE ?
      OR m.name LIKE ? OR m.spec LIKE ? OR w.name LIKE ?)`)
    params.push(like, like, like, like, like, like, like)
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

export function listInventoryReservations(store, query = {}) {
  const db = store.requireDb()
  const { where, params } = filterOf(query)
  const summaryRow = get(db, `SELECT
      COALESCE(SUM(CASE WHEN r.status = 'active' THEN 1 ELSE 0 END), 0) AS active_count,
      COALESCE(SUM(CASE WHEN r.status = 'active' THEN r.qty ELSE 0 END), 0) AS active_qty,
      COALESCE(SUM(CASE WHEN r.status = 'released' THEN 1 ELSE 0 END), 0) AS released_count
    FROM inventory_reservations r
    LEFT JOIN materials m ON m.id = r.material_id
    LEFT JOIN warehouses w ON w.id = r.warehouse_id` + where, params)
  const status = text(query.status)
  const statusWhere = status
    ? (where ? where + ' AND r.status = ?' : ' WHERE r.status = ?')
    : where
  const statusParams = status ? [...params, status] : params
  const totalRow = get(db, `SELECT COUNT(*) AS n FROM inventory_reservations r
    LEFT JOIN materials m ON m.id = r.material_id
    LEFT JOIN warehouses w ON w.id = r.warehouse_id` + statusWhere, statusParams)
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const rows = all(db, LIST_SELECT + statusWhere +
    " ORDER BY CASE WHEN r.status = 'active' THEN 0 ELSE 1 END, r.id DESC LIMIT ? OFFSET ?",
  [...statusParams, pageSize, (page - 1) * pageSize])
  return {
    rows: rows.map(normalizeRow),
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      active_count: Number(summaryRow ? summaryRow.active_count : 0) || 0,
      active_qty: round2(summaryRow ? summaryRow.active_qty : 0),
      released_count: Number(summaryRow ? summaryRow.released_count : 0) || 0,
    },
  }
}

function qtyOf(value) {
  const number = Number(value)
  if (!Number.isFinite(number) || round2(number) <= 0) throw new Error('预留数量必须是大于零的数字。')
  return round2(number)
}

function sourceIdOf(value) {
  if (value === undefined || value === null || value === '') return null
  const id = Number(value)
  if (!Number.isFinite(id) || id <= 0 || Math.trunc(id) !== id) throw new Error('来源单据 ID 必须是正整数。')
  return id
}

export function createInventoryReservation(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const material = materialOf(db, body.material_id)
    const warehouse = warehouseOf(db, body.warehouse_id)
    const qty = qtyOf(body.qty)
    // 先校验入参格式，再校验库存；避免非法来源 ID 被库存不足掩盖成另一种错误。
    const sourceId = sourceIdOf(body.source_id)
    const stockQty = stockQtyOf(db, material.id, warehouse.id)
    const reservedQty = activeReservedQtyOf(db, material.id, warehouse.id)
    const availableQty = round2(stockQty - reservedQty)
    if (qty > availableQty + 0.004) {
      throw new Error('可用库存不足：' + material.code + ' ' + material.name + ' 现存 ' + stockQty +
        '，有效预留 ' + reservedQty + '，可用 ' + availableQty + '，本次预留 ' + qty + '。')
    }
    const number = nextNumber(db, 'YL', periodOfDate(today()))
    const result = run(db, `INSERT INTO inventory_reservations
      (number, material_id, warehouse_id, qty, source_type, source_id, reserved_for, remark, status, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`, [
      number, Number(material.id), Number(warehouse.id), qty,
      text(body.source_type), sourceId, text(body.reserved_for), text(body.remark),
      actorOf(store), nowStamp(),
    ])
    return { row: reservationRowOf(db, Number(result.lastInsertRowid)) }
  })
}

export function releaseInventoryReservation(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = get(db, 'SELECT * FROM inventory_reservations WHERE id = ?', [int(id)])
    if (!row) throw new Error('库存预留不存在。')
    if (text(row.status) !== 'active') throw new Error('该预留已释放，不能重复释放。')
    run(db, "UPDATE inventory_reservations SET status = 'released', released_at = ?, released_by = ? WHERE id = ?", [
      nowStamp(), actorOf(store), int(id),
    ])
    return { row: reservationRowOf(db, int(id)) }
  })
}

export function adjustInventoryReservation(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const row = get(db, 'SELECT * FROM inventory_reservations WHERE id = ?', [int(id)])
    if (!row) throw new Error('库存预留不存在。')
    if (text(row.status) !== 'active') throw new Error('已释放的预留不能调整数量。')
    const qty = qtyOf(body.qty)
    const previousQty = round2(row.qty)
    const stockQty = stockQtyOf(db, row.material_id, row.warehouse_id)
    const reservedQty = activeReservedQtyOf(db, row.material_id, row.warehouse_id)
    const availableQty = round2(stockQty - reservedQty)
    // 增加预留不得超过当前可用量；减少预留始终允许，便于在库存被其他出库占用后收缩锁定。
    if (qty > previousQty + 0.004 && qty - previousQty > availableQty + 0.004) {
      const material = materialOf(db, row.material_id)
      throw new Error('可用库存不足：' + material.code + ' ' + material.name + ' 现存 ' + stockQty +
        '，有效预留 ' + reservedQty + '，可用 ' + availableQty + '，当前预留 ' + previousQty +
        ' 只能增加 ' + availableQty + '。')
    }
    run(db, 'UPDATE inventory_reservations SET qty = ? WHERE id = ?', [qty, int(id)])
    return { row: reservationRowOf(db, int(id)), previous_qty: previousQty }
  })
}
