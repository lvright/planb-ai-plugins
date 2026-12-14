/**
 * 库存服务：库存查询、其他出入库、调拨、盘点、库存流水、预警、估值与批次库存台账。
 *
 * 库存金额按移动加权平均维护，每次数量变动都同步写 inventory_movements，
 * 因此 inventory_stock 的金额可以由流水复算。过账与反审核都在单事务内完成：
 * 过账更新库存并生成系统凭证，反审核逆回库存、删除该单据流水与凭证。
 * 批次库存 inventory_lots 是库存主表之外的批次维度余额：入库按单据批次累加，
 * 出库先冲指定批次、不足按首次入库日 FIFO 冲减，负库存超出的部分不构造负数批次。
 * 采购/销售单据保留各自的库存写入函数，因此批次台账以流水签名判断是否需要重放，
 * 保证任何入口写出的流水都会在下一次批次读取或库存出入库前补齐；重放按
 * 物料 + 仓库 + 批次自然键合并已有行，行 id 与批次属性（生产日期/有效期/质检状态/条码）不变。
 */
import {
  all, bool, daysBetween, get, int, nextNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen, postAutoVoucher, removeAutoVouchers } from './voucher.js'
import { activeReservedMapOf, pairKey } from './inventory-reservations.js'

const BILL_TYPE_LABELS = { other_in: '其他入库', other_out: '其他出库' }

// 序列号台账状态：在库可在其他出库核销，已出库可被作废出库恢复，已报废只保留台账
const SERIAL_STATUS_LABELS = { in_stock: '在库', out_stock: '已出库', scrapped: '已报废' }

const MOVEMENT_TYPE_LABELS = {
  opening: '期初结存',
  purchase_in: '采购入库',
  production_in: '完工入库',
  production_out: '生产领料',
  sales_out: '销售出库',
  other_in: '其他入库',
  other_out: '其他出库',
  transfer_in: '调拨入库',
  transfer_out: '调拨出库',
  check_in: '盘盈入库',
  check_out: '盘亏出库',
}

const PARTNER_NAME_SQL = `CASE b.partner_type
  WHEN 'supplier' THEN (SELECT name FROM suppliers WHERE id = b.partner_id)
  WHEN 'customer' THEN (SELECT name FROM customers WHERE id = b.partner_id)
  WHEN 'department' THEN (SELECT name FROM departments WHERE id = b.partner_id)
  WHEN 'employee' THEN (SELECT name FROM employees WHERE id = b.partner_id)
  ELSE '' END`

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

/** 单据过账凭证：过滤零金额分录，金额为零时跳过；postAutoVoucher 自带事务，不能嵌套调用。 */
export function writeInventoryVoucher(db, input) {
  const entries = (Array.isArray(input.entries) ? input.entries : [])
    .filter((entry) => round2(entry.debit) > 0 || round2(entry.credit) > 0)
  if (!entries.length) return null
  return postAutoVoucher(db, {
    date: input.date,
    period: input.period,
    type_code: text(input.type_code, '转'),
    source: input.source,
    source_id: String(input.source_id),
    summary: input.summary,
    entries,
  })
}

export function movementTypeLabel(type) {
  return MOVEMENT_TYPE_LABELS[text(type)] || text(type)
}

export function materialRow(db, materialId) {
  const row = get(db, 'SELECT * FROM materials WHERE id = ?', [int(materialId)])
  if (!row) throw new Error('物料不存在：' + text(materialId))
  return row
}

export function warehouseRow(db, warehouseId) {
  const row = get(db, 'SELECT * FROM warehouses WHERE id = ?', [int(warehouseId)])
  if (!row) throw new Error('仓库不存在：' + text(warehouseId))
  return row
}

export function stockRowOf(db, materialId, warehouseId) {
  return get(db, 'SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [int(materialId), int(warehouseId)])
}

export function writeMovement(db, input = {}) {
  // 先按流水签名追平台账：采购/销售/种子数据直接插流水，不经过本函数，
  // 只有签名不一致时才整体重放，避免把旧流水重复应用到批次余额上。
  ensureInventoryLots(db)
  const date = text(input.date, today())
  const qty = round2(input.qty)
  const amount = round2(input.amount)
  const movement = {
    date,
    qty,
    unit_cost: round2(input.unit_cost),
    amount,
    material_id: int(input.material_id),
    warehouse_id: int(input.warehouse_id),
    batch: text(input.batch),
  }
  insert(db, 'inventory_movements', {
    number: text(input.number),
    date,
    period: text(input.period) || periodOfDate(date),
    type: text(input.type, 'manual'),
    material_id: movement.material_id,
    warehouse_id: movement.warehouse_id,
    qty,
    unit_cost: movement.unit_cost,
    amount,
    source_type: text(input.source_type),
    source_id: input.source_id === undefined || input.source_id === null ? null : int(input.source_id),
    batch: movement.batch,
    remark: text(input.remark),
    created_at: nowStamp(),
  })
  applyMovementToLots(db, movement)
  syncLotSignature(db)
  return { qty, amount }
}

/** 入库：数量与金额同时增加，加权平均成本按入账后总额重算。 */
export function stockIn(db, input = {}) {
  const materialId = int(input.material_id)
  const warehouseId = int(input.warehouse_id)
  const qty = round2(input.qty)
  if (qty <= 0) throw new Error('入库数量必须大于零。')
  const amount = round2(input.amount !== undefined ? input.amount : qty * round2(input.unit_cost))
  const unitCost = qty > 0 ? round2(amount / qty) : round2(input.unit_cost)
  const existing = stockRowOf(db, materialId, warehouseId)
  if (existing) {
    const totalQty = round2(Number(existing.qty) + qty)
    const totalCost = round2(Number(existing.cost_amount) + amount)
    run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
      totalQty, totalCost, totalQty > 0 ? round2(totalCost / totalQty) : 0, nowStamp(), Number(existing.id),
    ])
  } else {
    insert(db, 'inventory_stock', {
      material_id: materialId, warehouse_id: warehouseId, qty, cost_amount: amount,
      avg_cost: unitCost, updated_at: nowStamp(),
    })
  }
  writeMovement(db, { ...input, qty, unit_cost: unitCost, amount })
  return { qty, unit_cost: unitCost, amount }
}

/**
 * 出库：按当前仓库均价计算出库成本；默认校验库存充足，
 * 生产领料等允许缺料记账的场景由调用方传 allow_negative。
 */
export function stockOut(db, input = {}) {
  const materialId = int(input.material_id)
  const warehouseId = int(input.warehouse_id)
  const qty = round2(input.qty)
  if (qty <= 0) throw new Error('出库数量必须大于零。')
  const existing = stockRowOf(db, materialId, warehouseId)
  const currentQty = existing ? Number(existing.qty) : 0
  const avgCost = existing && Number(existing.avg_cost) > 0 ? Number(existing.avg_cost) : 0
  const fallbackCost = round2(input.unit_cost)
  const unitCost = avgCost > 0 ? avgCost : fallbackCost
  if (!input.allow_negative && currentQty - qty < -0.004) {
    const material = materialRow(db, materialId)
    const warehouse = warehouseRow(db, warehouseId)
    throw new Error('库存不足：' + material.code + ' ' + material.name + ' 在' + warehouse.name +
      '可用 ' + round2(currentQty) + '，需要 ' + qty + '。')
  }
  const amount = round2(input.amount !== undefined ? input.amount : qty * unitCost)
  const nextQty = round2(currentQty - qty)
  const nextCost = round2((existing ? Number(existing.cost_amount) : 0) - amount)
  if (existing) {
    run(db, 'UPDATE inventory_stock SET qty = ?, cost_amount = ?, avg_cost = ?, updated_at = ? WHERE id = ?', [
      nextQty, nextCost, nextQty > 0 ? round2(nextCost / nextQty) : 0, nowStamp(), Number(existing.id),
    ])
  } else {
    insert(db, 'inventory_stock', {
      material_id: materialId, warehouse_id: warehouseId, qty: nextQty, cost_amount: nextCost,
      avg_cost: nextQty > 0 ? round2(nextCost / nextQty) : 0, updated_at: nowStamp(),
    })
  }
  writeMovement(db, { ...input, qty: -qty, unit_cost: unitCost, amount: -amount })
  return { qty, unit_cost: unitCost, amount }
}

/** 删除某来源单据的全部库存流水，供反审核时与逆回库存配套使用。 */
export function deleteMovementsOfSource(db, sourceType, sourceId) {
  run(db, 'DELETE FROM inventory_movements WHERE source_type = ? AND source_id = ?', [text(sourceType), int(sourceId)])
  // 删流水会改变已消费的 FIFO 层，无法逐笔逆推；清掉签名让下一次读写整体重放。
  clearLotSignature(db)
}

const LOT_SIGNATURE_MAX_ID = 'inventory_lots_max_id'
const LOT_SIGNATURE_COUNT = 'inventory_lots_movement_count'
const LOT_LAYER_EPSILON = 0.004

// 批次质检状态：待检是入库默认值，让步接收与不合格只改状态标签、不影响结存数量
const LOT_QUALITY_LABELS = { pending: '待检', pass: '合格', fail: '不合格', conditional: '让步接收' }
const LOT_QUALITY_KEYS = ['pending', 'pass', 'fail', 'conditional']
// 效期状态由有效期与今天推算：无有效期为 no_expiry，过期按负的临期天数展示
const LOT_EXPIRY_LABELS = { fresh: '正常', near: '临期', expired: '已过期', no_expiry: '无有效期' }
const LOT_EXPIRY_KEYS = ['fresh', 'near', 'expired', 'no_expiry']
// 临期阈值：距有效期不超过 30 天按临期提示，与库龄分档的 30 天口径一致
const LOT_NEAR_EXPIRY_DAYS = 30
// 批次条码沿用物料条码的 69 前缀内部编码，格式为 69 + 10 位数字，冲突时逐次重试候选码
const LOT_BARCODE_MAX_ATTEMPTS = 20

function lotQualityLabelOf(status) {
  return LOT_QUALITY_LABELS[text(status)] || LOT_QUALITY_LABELS.pending
}

function lotExpiryLabelOf(status) {
  return LOT_EXPIRY_LABELS[text(status)] || LOT_EXPIRY_LABELS.no_expiry
}

/**
 * 批次行自然键：物料 + 仓库 + 批次。
 * 台账重放按自然键合并到已有行，行 id、生产日期、有效期、质检状态与条码都保持不变。
 */
function lotKeyOf(row) {
  return int(row.material_id) + ':' + int(row.warehouse_id) + ':' + text(row.batch)
}

/** 批次日期只接受空串或真实存在的日历日，避免 2026-02-31 之类的伪日期落库。 */
function normalizedLotDate(value, label) {
  const date = text(value)
  if (!date) return ''
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) throw new Error(label + '必须是 YYYY-MM-DD 格式的日期。')
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const probe = new Date(year, month - 1, day)
  if (Number.isNaN(probe.getTime()) || probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    throw new Error(label + '不是合法日期：' + date)
  }
  return date
}

function lotQualityOf(value) {
  const status = text(value)
  if (!LOT_QUALITY_KEYS.includes(status)) throw new Error('质检状态只能是待检、合格、不合格或让步接收。')
  return status
}

function lotExpiryFilterOf(value) {
  const status = text(value)
  if (!LOT_EXPIRY_KEYS.includes(status)) throw new Error('效期状态只能是正常、临期、已过期或无有效期。')
  return status
}

/** 批次条码候选：69 + 10 位内部编码，按批次行 id 与重试次数确定性推导，便于冲突时逐次重试。 */
export function lotBarcodeCandidate(lotId, attempt = 0) {
  const seed = (int(lotId) * 7919 + int(attempt) * 104729) % 9000000000
  return '69' + String(1000000000 + seed).slice(0, 10)
}

/**
 * 批次台账视图：在结存字段之外补齐生产日期、有效期、质检状态与效期判断。
 * expiry_status 按自然日换算：无有效期为 no_expiry，days_to_expiry 为负数即已过期。
 */
export function lotView(row, todayText = today()) {
  const batch = text(row.batch)
  const firstInDate = text(row.first_in_date)
  const expiryDate = text(row.expiry_date)
  const qualityStatus = LOT_QUALITY_KEYS.includes(text(row.quality_status)) ? text(row.quality_status) : 'pending'
  const daysToExpiry = expiryDate ? daysBetween(todayText, expiryDate) : null
  let expiryStatus = 'no_expiry'
  if (expiryDate) {
    if (daysToExpiry < 0) expiryStatus = 'expired'
    else if (daysToExpiry <= LOT_NEAR_EXPIRY_DAYS) expiryStatus = 'near'
    else expiryStatus = 'fresh'
  }
  return {
    id: Number(row.id),
    material_id: Number(row.material_id),
    code: text(row.code),
    name: text(row.name),
    spec: text(row.spec),
    unit: text(row.unit),
    warehouse_id: Number(row.warehouse_id),
    warehouse_name: text(row.warehouse_name),
    batch,
    batch_name: batch || '未指定批次',
    qty: round2(row.qty),
    cost_amount: round2(row.cost_amount),
    avg_cost: round2(row.avg_cost),
    first_in_date: firstInDate,
    last_movement_date: text(row.last_movement_date),
    age_days: firstInDate ? Math.max(0, daysBetween(firstInDate, todayText)) : 0,
    production_date: text(row.production_date),
    expiry_date: expiryDate,
    quality_status: qualityStatus,
    quality_status_label: lotQualityLabelOf(qualityStatus),
    barcode: text(row.barcode),
    expiry_status: expiryStatus,
    expiry_status_label: lotExpiryLabelOf(expiryStatus),
    days_to_expiry: daysToExpiry,
  }
}

/** 流水签名：最大 id + 总行数。任何入口新增或删除流水都会让签名失效。 */
function movementSignatureOf(db) {
  const row = get(db, 'SELECT COALESCE(MAX(id), 0) AS max_id, COUNT(*) AS total FROM inventory_movements')
  return {
    maxId: row ? int(row.max_id) : 0,
    count: row ? int(row.total) : 0,
  }
}

function storedLotSignature(db) {
  const maxRow = get(db, 'SELECT value FROM app_meta WHERE key = ?', [LOT_SIGNATURE_MAX_ID])
  const countRow = get(db, 'SELECT value FROM app_meta WHERE key = ?', [LOT_SIGNATURE_COUNT])
  if (!maxRow || !countRow) return null
  return { maxId: int(maxRow.value), count: int(countRow.value) }
}

function saveLotSignature(db, signature) {
  run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [LOT_SIGNATURE_MAX_ID, String(signature.maxId)])
  run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [LOT_SIGNATURE_COUNT, String(signature.count)])
}

function clearLotSignature(db) {
  run(db, 'DELETE FROM app_meta WHERE key IN (?, ?)', [LOT_SIGNATURE_MAX_ID, LOT_SIGNATURE_COUNT])
}

function syncLotSignature(db) {
  saveLotSignature(db, movementSignatureOf(db))
}

/** 读取某物料 + 仓库的批次余额到内存；order 沿用批次行 id，FIFO 同日期时按创建顺序。 */
function pairLotsOf(db, materialId, warehouseId) {
  const state = { byBatch: new Map(), nextOrder: 1 }
  const rows = all(db, 'SELECT * FROM inventory_lots WHERE material_id = ? AND warehouse_id = ?', [materialId, warehouseId])
  for (const row of rows) {
    const order = int(row.id) || state.nextOrder
    state.byBatch.set(text(row.batch), {
      material_id: int(row.material_id),
      warehouse_id: int(row.warehouse_id),
      batch: text(row.batch),
      qty: round2(row.qty),
      cost_amount: round2(row.cost_amount),
      avg_cost: round2(row.avg_cost),
      first_in_date: text(row.first_in_date),
      last_movement_date: text(row.last_movement_date),
      created_at: text(row.created_at),
      updated_at: text(row.updated_at),
      order,
      dirty: false,
    })
    state.nextOrder = Math.max(state.nextOrder, order + 1)
  }
  return state
}

/** FIFO 层序：按首次入库日升序，同日按批次行创建顺序。 */
function fifoLayersOf(state) {
  return Array.from(state.byBatch.values())
    .filter((lot) => round2(lot.qty) > LOT_LAYER_EPSILON)
    .sort((left, right) => String(left.first_in_date).localeCompare(String(right.first_in_date)) || left.order - right.order)
}

function applyLotInbound(state, input) {
  const batch = text(input.batch)
  const qty = round2(input.qty)
  const amount = round2(input.amount)
  const date = text(input.date)
  const stamp = nowStamp()
  let lot = state.byBatch.get(batch)
  if (!lot) {
    lot = {
      material_id: int(input.material_id),
      warehouse_id: int(input.warehouse_id),
      batch,
      qty: 0,
      cost_amount: 0,
      avg_cost: 0,
      first_in_date: date,
      last_movement_date: date,
      created_at: stamp,
      updated_at: stamp,
      order: state.nextOrder,
      dirty: true,
    }
    state.nextOrder += 1
    state.byBatch.set(batch, lot)
  }
  lot.qty = round2(Number(lot.qty) + qty)
  lot.cost_amount = round2(Number(lot.cost_amount) + amount)
  lot.avg_cost = lot.qty > LOT_LAYER_EPSILON ? round2(lot.cost_amount / lot.qty) : round2(input.unit_cost)
  if (date && (!lot.first_in_date || date < lot.first_in_date)) lot.first_in_date = date
  if (date && (!lot.last_movement_date || date > lot.last_movement_date)) lot.last_movement_date = date
  lot.updated_at = stamp
  lot.dirty = true
  return lot
}

/** 从单个批次层冲减数量，成本按层内余额比例扣减；返回仍未冲减的数量。 */
function consumeLot(lot, need, date) {
  const available = round2(lot.qty)
  if (available <= LOT_LAYER_EPSILON || need <= LOT_LAYER_EPSILON) return need
  const take = Math.min(available, need)
  const amountOfLot = round2(lot.cost_amount)
  const takeAmount = take >= available - LOT_LAYER_EPSILON
    ? amountOfLot
    : round2(amountOfLot * take / available)
  const stamp = nowStamp()
  lot.qty = round2(available - take)
  lot.cost_amount = round2(amountOfLot - takeAmount)
  lot.avg_cost = lot.qty > LOT_LAYER_EPSILON ? round2(lot.cost_amount / lot.qty) : 0
  if (date && (!lot.last_movement_date || date > lot.last_movement_date)) lot.last_movement_date = date
  lot.updated_at = stamp
  lot.dirty = true
  return round2(need - take)
}

/**
 * 出库冲减：指定批次优先，不足部分按其余批次 FIFO 补足；空批次直接 FIFO。
 * 返回未能冲减的数量，负库存异常出库超过批次余额的部分直接忽略，不构造负数批次。
 */
function applyLotOutbound(state, input) {
  let left = round2(input.qty)
  if (left <= LOT_LAYER_EPSILON) return 0
  const date = text(input.date)
  const requested = text(input.batch)
  if (requested) {
    const lot = state.byBatch.get(requested)
    if (lot) left = consumeLot(lot, left, date)
  }
  if (left > LOT_LAYER_EPSILON) {
    for (const lot of fifoLayersOf(state)) {
      if (left <= LOT_LAYER_EPSILON) break
      if (requested && lot.batch === requested) continue
      left = consumeLot(lot, left, date)
    }
  }
  return left > LOT_LAYER_EPSILON ? round2(left) : 0
}

function savePairLots(db, state) {
  for (const lot of state.byBatch.values()) {
    if (!lot.dirty) continue
    run(db, `INSERT INTO inventory_lots (material_id, warehouse_id, batch, qty, cost_amount, avg_cost,
      first_in_date, last_movement_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(material_id, warehouse_id, batch) DO UPDATE SET
        qty = excluded.qty, cost_amount = excluded.cost_amount, avg_cost = excluded.avg_cost,
        first_in_date = excluded.first_in_date, last_movement_date = excluded.last_movement_date,
        updated_at = excluded.updated_at`, [
      lot.material_id, lot.warehouse_id, lot.batch, lot.qty, lot.cost_amount, lot.avg_cost,
      lot.first_in_date, lot.last_movement_date, lot.created_at || nowStamp(), lot.updated_at || nowStamp(),
    ])
    lot.dirty = false
  }
}

/** 单笔流水增量写入批次台账；写库前须保证签名已追平。 */
function applyMovementToLots(db, input) {
  const materialId = int(input.material_id)
  const warehouseId = int(input.warehouse_id)
  const qty = round2(input.qty)
  if (!materialId || !warehouseId || Math.abs(qty) <= LOT_LAYER_EPSILON) return
  const state = pairLotsOf(db, materialId, warehouseId)
  if (qty > LOT_LAYER_EPSILON) applyLotInbound(state, input)
  else applyLotOutbound(state, { ...input, qty: -qty })
  savePairLots(db, state)
}

/**
 * 按 inventory_movements 全量重放批次台账，供旧账套回填与流水被外部增删后的追平。
 * 逐条按「日期 + 流水 id」处理：正数按批次建层累加；负数先冲指定批次、再按 FIFO 补足，
 * 超过已入库数量的部分忽略，最终只保留各物料 + 仓库 + 批次的结存行。
 * 重放按自然键合并到已有行，只淘汰重放后不再存在的批次行，批次属性与行 id 不被清空。
 * 已存在且流水未变化时直接跳过，不会重复应用。
 */
export function ensureInventoryLots(db) {
  const current = movementSignatureOf(db)
  const stored = storedLotSignature(db)
  if (stored && stored.maxId === current.maxId && stored.count === current.count) return { rebuilt: false }
  const movements = all(db, `SELECT id, date, material_id, warehouse_id, qty, unit_cost, amount, batch
    FROM inventory_movements ORDER BY date, id`)
  const pairs = new Map()
  let ignored = 0
  for (const movement of movements) {
    const materialId = int(movement.material_id)
    const warehouseId = int(movement.warehouse_id)
    const key = materialId + ':' + warehouseId
    let state = pairs.get(key)
    if (!state) {
      state = { byBatch: new Map(), nextOrder: 1, material_id: materialId, warehouse_id: warehouseId }
      pairs.set(key, state)
    }
    const qty = round2(movement.qty)
    if (qty > LOT_LAYER_EPSILON) applyLotInbound(state, movement)
    else if (qty < -LOT_LAYER_EPSILON) ignored = round2(ignored + applyLotOutbound(state, { ...movement, qty: -qty }))
  }
  // 重放只淘汰重放后不再存在的批次行，其余按自然键走 UPSERT：
  // 行 id 保持不变，生产日期、有效期、质检状态与条码等批次属性不会被流水重放清空。
  const rebuiltKeys = new Set()
  for (const state of pairs.values()) {
    for (const lot of state.byBatch.values()) rebuiltKeys.add(lotKeyOf(lot))
  }
  let pruned = 0
  for (const row of all(db, 'SELECT id, material_id, warehouse_id, batch FROM inventory_lots')) {
    if (rebuiltKeys.has(lotKeyOf(row))) continue
    run(db, 'DELETE FROM inventory_lots WHERE id = ?', [Number(row.id)])
    pruned += 1
  }
  let lots = 0
  const orderedPairs = Array.from(pairs.values())
    .sort((left, right) => left.material_id - right.material_id || left.warehouse_id - right.warehouse_id)
  for (const state of orderedPairs) savePairLots(db, state)
  for (const state of orderedPairs) lots += state.byBatch.size
  saveLotSignature(db, current)
  return { rebuilt: true, lots, ignored, pruned }
}


/** 库存列表：有库存的物料按仓展开，从未入库的物料按默认仓显示零库存。 */
export function listStock(store, query = {}) {
  const db = store.requireDb()
  const rows = all(db, `SELECT m.id AS material_id, m.code, m.name, m.spec, m.unit, m.category, m.safety_stock,
      s.warehouse_id AS warehouse_id, w.name AS warehouse_name,
      COALESCE(s.qty, 0) AS qty, COALESCE(s.cost_amount, 0) AS cost_amount, COALESCE(s.avg_cost, 0) AS avg_cost
    FROM inventory_stock s
    JOIN materials m ON m.id = s.material_id
    JOIN warehouses w ON w.id = s.warehouse_id
    UNION ALL
    SELECT m.id, m.code, m.name, m.spec, m.unit, m.category, m.safety_stock,
      m.default_warehouse_id, COALESCE(w.name, ''), 0, 0, 0
    FROM materials m
    LEFT JOIN warehouses w ON w.id = m.default_warehouse_id
    WHERE NOT EXISTS (SELECT 1 FROM inventory_stock s WHERE s.material_id = m.id)`)
  const keyword = text(query.q).toLowerCase()
  const warehouseId = int(query.warehouseId)
  const category = text(query.category)
  const lowStock = bool(query.lowStock)
  const filtered = rows.map((row) => ({
    material_id: Number(row.material_id),
    code: row.code,
    name: row.name,
    spec: row.spec,
    unit: row.unit,
    category: row.category,
    safety_stock: round2(row.safety_stock),
    warehouse_id: row.warehouse_id === null || row.warehouse_id === undefined ? null : Number(row.warehouse_id),
    warehouse_name: text(row.warehouse_name),
    qty: round2(row.qty),
    cost_amount: round2(row.cost_amount),
    avg_cost: round2(row.avg_cost),
  })).filter((row) => {
    if (keyword && !(String(row.code).toLowerCase().includes(keyword) || String(row.name).toLowerCase().includes(keyword) ||
      String(row.spec).toLowerCase().includes(keyword))) return false
    if (warehouseId && Number(row.warehouse_id) !== warehouseId) return false
    if (category && row.category !== category) return false
    if (lowStock && row.qty >= row.safety_stock) return false
    return true
  })
  filtered.sort((a, b) => String(a.code).localeCompare(String(b.code)) || Number(a.warehouse_id) - Number(b.warehouse_id))
  // 预留只影响可用量，不参与移动加权平均成本；预警与报表仍沿用结存数量口径。
  const reservedMap = activeReservedMapOf(db)
  for (const row of filtered) {
    const reserved = reservedMap.get(pairKey(row.material_id, row.warehouse_id)) || 0
    row.reserved_qty = reserved
    row.available_qty = round2(row.qty - reserved)
  }
  const summary = {
    qtyValue: round2(filtered.reduce((sum, row) => round2(sum + row.cost_amount), 0)),
    skus: new Set(filtered.map((row) => row.material_id)).size,
    lowStockCount: filtered.filter((row) => row.qty < row.safety_stock).length,
  }
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 50)))
  const start = (page - 1) * pageSize
  return { rows: filtered.slice(start, start + pageSize), total: filtered.length, page, pageSize, summary }
}

/** 关键字匹配：物料编码/名称/规格/批次任一命中即保留。 */
function matchesKeyword(keyword, values) {
  if (!keyword) return true
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).toLowerCase().includes(keyword)) return true
  }
  return false
}

/** 批次行查询统一带出物料与仓库名称，供批次视图与按条码查找复用。 */
const LOT_ROW_SQL = `SELECT l.*, m.code, m.name, m.spec, m.unit, w.name AS warehouse_name
  FROM inventory_lots l
  JOIN materials m ON m.id = l.material_id
  JOIN warehouses w ON w.id = l.warehouse_id`

function lotRowOf(db, id) {
  return get(db, LOT_ROW_SQL + ' WHERE l.id = ?', [int(id)])
}

/**
 * 批次库存台账：读 inventory_lots（物料 + 仓库 + 批次唯一），不走流水汇总。
 * 默认只看还有结存的批次；q 匹配物料编码/名称/规格、批次号与条码，batch 按包含匹配便于按前缀查批次。
 * 筛选：qualityStatus 按质检状态、expiryStatus 按效期状态（临期/过期口径与视图一致）。
 * summary 与 totals 同口径，按当前全部筛选统计临期、过期、待检与已生成条码的批次数，供页脚汇总使用。
 * 库龄按批次首次入库日到今天的自然日计算，与库龄分析的 FIFO 层龄口径不同。
 */
export function listInventoryLots(store, query = {}) {
  const db = store.requireDb()
  ensureInventoryLots(db)
  const warehouseId = int(query.warehouseId)
  const materialId = int(query.materialId)
  const batch = text(query.batch)
  const barcode = text(query.barcode)
  const keyword = text(query.q).toLowerCase()
  // 非法筛选值直接报错，避免页面把拼错的页签当成“全部”静默返回
  const qualityStatus = text(query.qualityStatus) ? lotQualityOf(query.qualityStatus) : ''
  const expiryStatus = text(query.expiryStatus) ? lotExpiryFilterOf(query.expiryStatus) : ''
  const onlyBalance = text(query.onlyBalance) === '' ? true : bool(query.onlyBalance, true)
  const clauses = []
  const params = []
  if (warehouseId) { clauses.push('l.warehouse_id = ?'); params.push(warehouseId) }
  if (materialId) { clauses.push('l.material_id = ?'); params.push(materialId) }
  if (batch) { clauses.push('l.batch LIKE ?'); params.push('%' + batch + '%') }
  if (barcode) { clauses.push('l.barcode LIKE ?'); params.push('%' + barcode + '%') }
  if (onlyBalance) clauses.push('l.qty > ' + LOT_LAYER_EPSILON)
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const rows = all(db, LOT_ROW_SQL + where + ' ORDER BY m.code, l.warehouse_id, l.batch', params)
  const todayText = today()
  const filtered = []
  for (const row of rows) {
    const rawBatch = text(row.batch)
    if (keyword && !matchesKeyword(keyword, [row.code, row.name, row.spec, rawBatch, rawBatch || '未指定批次', row.barcode])) continue
    filtered.push(lotView(row, todayText))
  }
  let result = filtered
  if (qualityStatus) result = result.filter((row) => row.quality_status === qualityStatus)
  if (expiryStatus) result = result.filter((row) => row.expiry_status === expiryStatus)
  const totals = {
    count: result.length,
    qty: round2(result.reduce((sum, row) => round2(sum + row.qty), 0)),
    amount: round2(result.reduce((sum, row) => round2(sum + row.cost_amount), 0)),
  }
  // summary 与 totals 同口径：按当前全部筛选统计，页脚数字与列表行一致
  const summary = {
    ...totals,
    near_expiry_count: result.filter((row) => row.expiry_status === 'near').length,
    expired_count: result.filter((row) => row.expiry_status === 'expired').length,
    pending_quality_count: result.filter((row) => row.quality_status === 'pending').length,
    barcode_count: result.filter((row) => Boolean(row.barcode)).length,
  }
  return { rows: result, totals, summary, onlyBalance }
}

/**
 * 维护批次属性：生产日期 / 有效期 / 质检状态，均可清空为未登记（质检状态清空按不合格值拒绝）。
 * 日期校验到具体日历日，生产日期不得晚于有效期；只改属性，不动结存、成本与库龄首入日。
 * inventory_lots 没有备注列，remark 仅随返回值进入路由审计留痕，不改表结构。
 */
export function updateLotAttributes(store, id, input = {}) {
  const db = store.requireDb()
  ensureInventoryLots(db)
  const lot = get(db, 'SELECT * FROM inventory_lots WHERE id = ?', [int(id)])
  if (!lot) throw new Error('批次库存不存在。')
  const productionDate = normalizedLotDate(input.productionDate === undefined ? lot.production_date : input.productionDate, '生产日期')
  const expiryDate = normalizedLotDate(input.expiryDate === undefined ? lot.expiry_date : input.expiryDate, '有效期')
  if (productionDate && expiryDate && productionDate > expiryDate) throw new Error('生产日期不能晚于有效期。')
  const qualityStatus = input.qualityStatus === undefined ? text(lot.quality_status, 'pending') : lotQualityOf(input.qualityStatus)
  run(db, 'UPDATE inventory_lots SET production_date = ?, expiry_date = ?, quality_status = ?, updated_at = ? WHERE id = ?', [
    productionDate, expiryDate, qualityStatus, nowStamp(), int(id),
  ])
  return { row: lotView(lotRowOf(db, id)), remark: text(input.remark) }
}

/**
 * 生成批次唯一条码：69 + 10 位内部编码，已存在条码时直接返回不重生成（避免标签失效）。
 * 候选码按批次行 id 与重试次数推导，命中已有条码或唯一索引冲突时顺延重试，最多 20 次。
 */
export function generateLotBarcode(store, id) {
  const db = store.requireDb()
  ensureInventoryLots(db)
  const lot = get(db, 'SELECT * FROM inventory_lots WHERE id = ?', [int(id)])
  if (!lot) throw new Error('批次库存不存在。')
  if (text(lot.barcode)) return { row: lotView(lotRowOf(db, id)), generated: false }
  for (let attempt = 0; attempt < LOT_BARCODE_MAX_ATTEMPTS; attempt += 1) {
    const candidate = lotBarcodeCandidate(lot.id, attempt)
    if (get(db, 'SELECT id FROM inventory_lots WHERE barcode = ? AND id <> ?', [candidate, int(id)])) continue
    try {
      run(db, 'UPDATE inventory_lots SET barcode = ?, updated_at = ? WHERE id = ?', [candidate, nowStamp(), int(id)])
    } catch (error) {
      // 唯一索引兜底：历史脏数据或并发占用同一候选码时继续下一次尝试
      if (/UNIQUE constraint failed/i.test(String(error && error.message ? error.message : error))) continue
      throw error
    }
    return { row: lotView(lotRowOf(db, id)), generated: true }
  }
  throw new Error('批次条码生成冲突，已重试 ' + LOT_BARCODE_MAX_ATTEMPTS + ' 次，请稍后再试。')
}

/** 按条码精确查找批次：扫码定位用，未命中返回 found=false 由页面提示重新扫码。 */
export function findLotByBarcode(store, barcode) {
  const db = store.requireDb()
  const code = text(barcode).trim()
  if (!code) throw new Error('请输入批次条码。')
  ensureInventoryLots(db)
  const row = get(db, LOT_ROW_SQL + ' WHERE l.barcode = ?', [code])
  if (!row) return { found: false, query: code, row: null }
  return { found: true, query: code, row: lotView(row) }
}

function billRowOf(db, id) {
  return get(db, `SELECT b.*, w.name AS warehouse_name, ${PARTNER_NAME_SQL} AS partner_name
    FROM inventory_bills b LEFT JOIN warehouses w ON w.id = b.warehouse_id WHERE b.id = ?`, [int(id)])
}

function billDetail(db, id) {
  const row = billRowOf(db, id)
  if (!row) throw new Error('库存单据不存在。')
  row.type_name = BILL_TYPE_LABELS[row.type] || row.type
  const lines = all(db, `SELECT l.*, m.code, m.name AS material_name, m.spec, m.unit
    FROM inventory_bill_lines l JOIN materials m ON m.id = l.material_id
    WHERE l.bill_id = ? ORDER BY l.id`, [int(id)])
  return { row, lines }
}

export function listInventoryBills(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.type)) { clauses.push('b.type = ?'); params.push(text(query.type)) }
  if (text(query.status)) { clauses.push('b.status = ?'); params.push(text(query.status)) }
  if (int(query.warehouseId)) { clauses.push('b.warehouse_id = ?'); params.push(int(query.warehouseId)) }
  if (text(query.from)) { clauses.push('b.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('b.date <= ?'); params.push(text(query.to)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(b.number LIKE ? OR b.remark LIKE ? OR EXISTS (SELECT 1 FROM inventory_bill_lines l JOIN materials m ON m.id = l.material_id WHERE l.bill_id = b.id AND (m.code LIKE ? OR m.name LIKE ? OR l.serial_nos LIKE ?)))')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM inventory_bills b' + where, params)
  const rows = all(db, `SELECT b.*, w.name AS warehouse_name, ${PARTNER_NAME_SQL} AS partner_name,
      (SELECT COUNT(*) FROM inventory_bill_lines l WHERE l.bill_id = b.id) AS line_count
    FROM inventory_bills b LEFT JOIN warehouses w ON w.id = b.warehouse_id` + where +
    ' ORDER BY b.date DESC, b.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  for (const row of rows) row.type_name = BILL_TYPE_LABELS[row.type] || row.type
  return { rows, total: totalRow ? Number(totalRow.n) : 0, page, pageSize }
}

export function getInventoryBill(store, id) {
  return billDetail(store.requireDb(), id)
}

/**
 * 序列号输入：逗号 / 中文逗号 / 分号 / 换行分隔，去掉空白与空项后去重。
 * 台账以单个序列号为唯一键，重复输入在这里收敛，数量校验在去重之后进行。
 */
export function serialNosOf(value) {
  const raw = Array.isArray(value) ? value.map((item) => text(item)).join(',') : text(value)
  if (!raw) return []
  const list = []
  const seen = new Set()
  for (const part of raw.split(/[,，;；\n\r\t]+/)) {
    const serial = text(part)
    if (!serial) continue
    if (serial.length > 80) throw new Error('序列号不能超过 80 个字符：' + serial.slice(0, 20) + '…')
    if (seen.has(serial)) continue
    seen.add(serial)
    list.push(serial)
  }
  return list
}

/** 单据明细 + 去重后的序列号清单，供保存、过账与作废共用。 */
export function serialEntriesOf(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => ({
    line,
    serials: serialNosOf(line.serial_nos),
  }))
}

/** 序列号在整张单据内必须唯一，跨明细行重复直接拒绝。 */
export function assertSerialUnique(lines) {
  const entries = serialEntriesOf(lines)
  const seen = new Map()
  for (let index = 0; index < entries.length; index += 1) {
    for (const serial of entries[index].serials) {
      if (seen.has(serial)) {
        throw new Error('序列号重复：' + serial + '（第 ' + (seen.get(serial) + 1) + ' 行与第 ' + (index + 1) + ' 行）。')
      }
      seen.set(serial, index)
    }
  }
  return entries
}

/** 填了序列号的行，序列号个数必须等于行数量；空序列号的行不参与序列号台账。 */
export function assertSerialQty(entries, label) {
  const typeLabel = text(label, '库存单据')
  for (let index = 0; index < entries.length; index += 1) {
    const serials = entries[index].serials
    if (!serials.length) continue
    const qty = round2(entries[index].line.qty)
    if (serials.length !== qty) {
      throw new Error(typeLabel + '第 ' + (index + 1) + ' 行序列号 ' + serials.length +
        ' 个，与数量 ' + qty + ' 不一致；一个数量对应一个序列号。')
    }
  }
}

/** 出库类单据保存与过账时校验：序列号必须存在、同一物料、在当前仓库且处于在库状态。 */
export function assertSerialsInStock(db, entries, options = {}) {
  const label = text(options.label, '库存单据')
  const warehouseId = int(options.warehouseId)
  for (let index = 0; index < entries.length; index += 1) {
    for (const serial of entries[index].serials) {
      const row = get(db, 'SELECT * FROM inventory_serials WHERE serial_no = ?', [serial])
      if (!row) throw new Error(label + '第 ' + (index + 1) + ' 行序列号不存在：' + serial + '。')
      if (Number(row.warehouse_id) !== warehouseId) {
        throw new Error(label + '第 ' + (index + 1) + ' 行序列号 ' + serial + ' 不在当前仓库在库，不能出库。')
      }
      if (Number(row.material_id) !== Number(entries[index].line.material_id)) {
        throw new Error(label + '第 ' + (index + 1) + ' 行序列号 ' + serial + ' 不属于该行物料。')
      }
      if (text(row.status) !== 'in_stock') {
        throw new Error(label + '第 ' + (index + 1) + ' 行序列号 ' + serial + ' 当前状态为' +
          (SERIAL_STATUS_LABELS[row.status] || row.status) + '，不能出库。')
      }
    }
  }
}

/** 入库类单据过账时校验：序列号全局唯一，已存在（含历史出库与报废）一律拒绝。 */
export function assertSerialsNew(db, entries, options = {}) {
  const label = text(options.label, '库存单据')
  for (let index = 0; index < entries.length; index += 1) {
    for (const serial of entries[index].serials) {
      const row = get(db, 'SELECT id FROM inventory_serials WHERE serial_no = ?', [serial])
      if (row) throw new Error(label + '第 ' + (index + 1) + ' 行序列号已存在，不能重复入库：' + serial + '。')
    }
  }
}

/** 入库过账：按明细创建在库序列号，来源记到入库单，后续出库/作废都以 source 校验归属。 */
export function insertSerials(db, entries, options = {}) {
  const stamp = nowStamp()
  const sourceType = text(options.sourceType)
  const sourceId = int(options.sourceId)
  const warehouseId = int(options.warehouseId)
  const date = text(options.date)
  for (const entry of entries) {
    for (const serial of entry.serials) {
      insert(db, 'inventory_serials', {
        serial_no: serial,
        material_id: Number(entry.line.material_id),
        warehouse_id: warehouseId,
        batch: text(entry.line.batch),
        status: 'in_stock',
        source_type: sourceType,
        source_id: sourceId,
        in_date: date,
        out_date: null,
        remark: text(entry.line.remark),
        created_at: stamp,
        updated_at: stamp,
      })
    }
  }
}

/** 出库过账：序列号置为已出库并记录出库日期；出库来源单据不单独落库。 */
export function consumeSerials(db, entries, date) {
  const stamp = nowStamp()
  const outDate = text(date)
  for (const entry of entries) {
    for (const serial of entry.serials) {
      run(db, "UPDATE inventory_serials SET status = 'out_stock', out_date = ?, updated_at = ? WHERE serial_no = ?", [
        outDate, stamp, serial,
      ])
    }
  }
}

/** 作废入库前校验：序列号必须仍在本单在库；已出库/已报废时整单拒绝并提示先作废出库单。 */
export function assertSerialsReversibleInbound(db, entries, options = {}) {
  const sourceType = text(options.sourceType)
  const sourceId = int(options.sourceId)
  for (const entry of entries) {
    for (const serial of entry.serials) {
      const row = get(db, 'SELECT * FROM inventory_serials WHERE serial_no = ?', [serial])
      // 序列号已被历史清理时没有可逆回的数据，只逆回库存数量
      if (!row) continue
      if (text(row.status) !== 'in_stock') {
        throw new Error('序列号 ' + serial + ' 当前状态为' + (SERIAL_STATUS_LABELS[row.status] || row.status) +
          '，不能作废该入库单；请先作废引用该序列号的出库单。')
      }
      if (int(row.source_id) !== sourceId || text(row.source_type) !== sourceType) {
        throw new Error('序列号 ' + serial + ' 不是该入库单创建的，不能作废。')
      }
    }
  }
}

/** 作废入库：删除本单创建且仍在库的序列号，已出库的序列号不在这里处理。 */
export function deleteSerialsOfSource(db, entries, options = {}) {
  const sourceType = text(options.sourceType)
  const sourceId = int(options.sourceId)
  for (const entry of entries) {
    for (const serial of entry.serials) {
      run(db, 'DELETE FROM inventory_serials WHERE serial_no = ? AND source_type = ? AND source_id = ?', [
        serial, sourceType, sourceId,
      ])
    }
  }
}

/** 作废出库前校验：序列号必须存在、与本单物料/仓库一致且处于已出库，任一不满足整单拒绝。 */
export function assertSerialsRestorable(db, entries, options = {}) {
  const warehouseId = int(options.warehouseId)
  for (const entry of entries) {
    for (const serial of entry.serials) {
      const row = get(db, 'SELECT * FROM inventory_serials WHERE serial_no = ?', [serial])
      if (!row) throw new Error('序列号不存在，不能恢复在库：' + serial + '。')
      if (Number(row.material_id) !== Number(entry.line.material_id) || Number(row.warehouse_id) !== warehouseId) {
        throw new Error('序列号 ' + serial + ' 与出库单物料/仓库不一致，不能恢复在库。')
      }
      if (text(row.status) !== 'out_stock') {
        throw new Error('序列号 ' + serial + ' 当前状态为' + (SERIAL_STATUS_LABELS[row.status] || row.status) + '，不能恢复在库。')
      }
    }
  }
}

/** 作废出库：序列号恢复在库并清空出库日期，校验由 assertSerialsRestorable 先行完成。 */
export function restoreSerials(db, entries) {
  const stamp = nowStamp()
  for (const entry of entries) {
    for (const serial of entry.serials) {
      run(db, "UPDATE inventory_serials SET status = 'in_stock', out_date = NULL, updated_at = ? WHERE serial_no = ?", [stamp, serial])
    }
  }
}

function billLineInputs(body, db, type) {
  const list = Array.isArray(body.lines) ? body.lines : []
  if (!list.length) throw new Error('请至少填写一行库存单据明细。')
  return list.map((line, index) => {
    const material = materialRow(db, line.material_id)
    const qty = round2(line.qty)
    if (qty <= 0) throw new Error('第 ' + (index + 1) + ' 行数量必须大于零。')
    let unitCost = round2(line.unit_cost)
    if (type === 'other_in') {
      if (!unitCost) unitCost = round2(material.purchase_price)
    } else if (!unitCost) {
      const stock = stockRowOf(db, material.id, body.warehouse_id)
      unitCost = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(material.purchase_price)
    }
    return {
      material_id: Number(material.id),
      qty,
      unit_cost: unitCost,
      amount: round2(qty * unitCost),
      batch: text(line.batch),
      serial_nos: serialNosOf(line.serial_nos).join(','),
      remark: text(line.remark),
    }
  })
}

export function saveInventoryBill(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const type = text(body.type)
    if (!BILL_TYPE_LABELS[type]) throw new Error('库存单据类型只能是其他入库或其他出库。')
    const date = text(body.date, today())
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const warehouse = warehouseRow(db, body.warehouse_id)
    const lines = billLineInputs(body, db, type)
    // 草稿只保存序列号文本：这里做去重、数量与出库在库校验，不创建台账记录
    const serialEntries = assertSerialUnique(lines)
    assertSerialQty(serialEntries, BILL_TYPE_LABELS[type])
    if (type === 'other_out') {
      assertSerialsInStock(db, serialEntries, { label: BILL_TYPE_LABELS[type], warehouseId: Number(warehouse.id) })
    }
    const amount = round2(lines.reduce((sum, line) => round2(sum + line.amount), 0))
    const billId = insert(db, 'inventory_bills', {
      number: nextNumber(db, 'QT', period),
      date,
      period,
      type,
      warehouse_id: Number(warehouse.id),
      partner_type: text(body.partner_type),
      partner_id: int(body.partner_id) || null,
      amount,
      status: 'draft',
      source_type: text(body.source_type),
      source_id: int(body.source_id) || null,
      remark: text(body.remark),
      created_at: nowStamp(),
    })
    for (const line of lines) insert(db, 'inventory_bill_lines', { bill_id: billId, ...line })
    return billDetail(db, billId)
  })
}

export function postInventoryBill(store, id, body = {}) {
  const db = store.requireDb()
  const bill = get(db, 'SELECT * FROM inventory_bills WHERE id = ?', [int(id)])
  if (!bill) throw new Error('库存单据不存在。')
  if (bill.status !== 'draft') throw new Error('只有草稿状态的库存单据可以过账。')
  assertPeriodOpen(db, bill.period)
  const date = text(body.date, bill.date)
  const period = text(body.period, bill.period)
  assertPeriodOpen(db, period)
  const lines = all(db, 'SELECT * FROM inventory_bill_lines WHERE bill_id = ? ORDER BY id', [Number(bill.id)])
  if (!lines.length) throw new Error('库存单据没有明细，不能过账。')
  // 序列号先整体校验：入库要求全局唯一，出库要求同仓库同物料在库，任一不满足整单拒绝
  const serialEntries = assertSerialUnique(lines)
  assertSerialQty(serialEntries, BILL_TYPE_LABELS[bill.type])
  if (bill.type === 'other_in') {
    assertSerialsNew(db, serialEntries, { label: BILL_TYPE_LABELS[bill.type] })
  } else {
    assertSerialsInStock(db, serialEntries, { label: BILL_TYPE_LABELS[bill.type], warehouseId: Number(bill.warehouse_id) })
  }
  // 金额与库存先算清，再生成凭证：postAutoVoucher 自带事务，不能在另一个事务里嵌套调用。
  const prepared = lines.map((line) => {
    const qty = round2(line.qty)
    if (qty <= 0) throw new Error('库存单据明细数量必须大于零。')
    if (bill.type === 'other_in') {
      const unitCost = round2(line.unit_cost)
      return { line, qty, unitCost, amount: round2(qty * unitCost) }
    }
    const stock = stockRowOf(db, line.material_id, bill.warehouse_id)
    const available = stock ? round2(stock.qty) : 0
    if (available + 0.004 < qty) {
      const material = materialRow(db, line.material_id)
      throw new Error('库存不足：' + material.code + ' ' + material.name + ' 可用 ' + available + '，本次出库 ' + qty + '。')
    }
    const unitCost = Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(line.unit_cost)
    return { line, qty, unitCost, amount: round2(qty * unitCost) }
  })
  const total = round2(prepared.reduce((sum, item) => round2(sum + item.amount), 0))
  const entries = bill.type === 'other_in'
    ? [
      { account_code: '1403', debit: total, summary: '其他入库' },
      { account_code: '2241', credit: total, summary: '其他应付款' },
    ]
    : [
      { account_code: '660210', debit: total, summary: '其他出库' },
      { account_code: '1403', credit: total, summary: '原材料出库' },
    ]
  const voucher = writeInventoryVoucher(db, {
    date, period, source: 'inventory', source_id: 'bill:' + bill.id,
    summary: BILL_TYPE_LABELS[bill.type] + ' ' + bill.number, entries,
  })
  try {
    transaction(db, () => {
      for (const item of prepared) {
        if (bill.type === 'other_in') {
          stockIn(db, {
            material_id: item.line.material_id, warehouse_id: bill.warehouse_id, qty: item.qty,
            amount: item.amount, unit_cost: item.unitCost, date, period,
            type: 'other_in', source_type: 'inventory_bill', source_id: bill.id,
            number: bill.number, batch: item.line.batch, remark: item.line.remark,
          })
        } else {
          stockOut(db, {
            material_id: item.line.material_id, warehouse_id: bill.warehouse_id, qty: item.qty,
            amount: item.amount, unit_cost: item.unitCost, date, period,
            type: 'other_out', source_type: 'inventory_bill', source_id: bill.id,
            number: bill.number, batch: item.line.batch, remark: item.line.remark,
          })
          run(db, 'UPDATE inventory_bill_lines SET unit_cost = ?, amount = ? WHERE id = ?', [
            item.unitCost, item.amount, Number(item.line.id),
          ])
        }
      }
      // 序列号与库存写入同事务：入库创建在库记录，出库置为已出库并写出库日期
      if (serialEntries.length) {
        if (bill.type === 'other_in') {
          insertSerials(db, serialEntries, {
            sourceType: 'inventory_bill',
            sourceId: Number(bill.id),
            warehouseId: Number(bill.warehouse_id),
            date: text(date, bill.date),
          })
        } else {
          consumeSerials(db, serialEntries, text(date, bill.date))
        }
      }
      run(db, "UPDATE inventory_bills SET status = 'posted', amount = ?, posted_at = ?, voucher_id = ? WHERE id = ?", [
        total, nowStamp(), voucher ? Number(voucher.id) : null, Number(bill.id),
      ])
    })
  } catch (error) {
    if (voucher) removeAutoVouchers(db, 'inventory', 'bill:' + bill.id)
    throw new Error('库存单据过账失败：' + (error && error.message ? error.message : error))
  }
  return billDetail(db, bill.id)
}


export function voidInventoryBill(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const bill = get(db, 'SELECT * FROM inventory_bills WHERE id = ?', [int(id)])
    if (!bill) throw new Error('库存单据不存在。')
    if (bill.status !== 'posted') throw new Error('只有已过账的库存单据可以反审核。')
    assertPeriodOpen(db, bill.period)
    const lines = all(db, 'SELECT * FROM inventory_bill_lines WHERE bill_id = ? ORDER BY id', [Number(bill.id)])
    // 入库作废前先确认序列号仍在本单在库；出库作废先确认序列号仍可恢复，避免事务内回滚
    const serialEntries = assertSerialUnique(lines)
    assertSerialQty(serialEntries, BILL_TYPE_LABELS[bill.type])
    if (bill.type === 'other_in') {
      assertSerialsReversibleInbound(db, serialEntries, { sourceType: 'inventory_bill', sourceId: Number(bill.id) })
    } else {
      assertSerialsRestorable(db, serialEntries, { warehouseId: Number(bill.warehouse_id) })
    }
    for (const line of lines) {
      if (bill.type === 'other_in') {
        stockOut(db, {
          material_id: line.material_id, warehouse_id: bill.warehouse_id, qty: line.qty,
          amount: line.amount, unit_cost: line.unit_cost, allow_negative: true,
          date: bill.date, period: bill.period, type: 'other_in',
          source_type: 'inventory_bill', source_id: bill.id, number: bill.number,
        })
      } else {
        stockIn(db, {
          material_id: line.material_id, warehouse_id: bill.warehouse_id, qty: line.qty,
          amount: line.amount, date: bill.date, period: bill.period, type: 'other_out',
          source_type: 'inventory_bill', source_id: bill.id, number: bill.number,
        })
      }
    }
    // 序列号反向恢复：作废入库删除本单创建的在库序列号，作废出库把序列号恢复在库
    if (serialEntries.length) {
      if (bill.type === 'other_in') {
        deleteSerialsOfSource(db, serialEntries, { sourceType: 'inventory_bill', sourceId: Number(bill.id) })
      } else {
        restoreSerials(db, serialEntries)
      }
    }
    deleteMovementsOfSource(db, 'inventory_bill', bill.id)
    removeAutoVouchers(db, 'inventory', 'bill:' + bill.id)
    run(db, "UPDATE inventory_bills SET status = 'draft', posted_at = NULL, voucher_id = NULL WHERE id = ?", [Number(bill.id)])
    return billDetail(db, bill.id)
  })
}

/**
 * 序列号台账：读 inventory_serials，按状态 / 物料 / 仓库 / 关键字（序列号、物料编码名称）筛选分页。
 * summary 只按物料、仓库与关键字统计，不受状态页签影响，供状态页签显示数量。
 */
export function listInventorySerials(store, query = {}) {
  const db = store.requireDb()
  const materialId = int(query.materialId)
  const warehouseId = int(query.warehouseId)
  const status = text(query.status)
  const keyword = text(query.q).toLowerCase()
  const filters = []
  const filterParams = []
  if (materialId) { filters.push('s.material_id = ?'); filterParams.push(materialId) }
  if (warehouseId) { filters.push('s.warehouse_id = ?'); filterParams.push(warehouseId) }
  if (keyword) {
    filters.push('(LOWER(s.serial_no) LIKE ? OR LOWER(m.code) LIKE ? OR LOWER(m.name) LIKE ?)')
    const like = '%' + keyword + '%'
    filterParams.push(like, like, like)
  }
  const base = ' FROM inventory_serials s JOIN materials m ON m.id = s.material_id JOIN warehouses w ON w.id = s.warehouse_id'
  const whereOf = (clauses) => (clauses.length ? ' WHERE ' + clauses.concat(filters).join(' AND ') : (filters.length ? ' WHERE ' + filters.join(' AND ') : ''))
  const statusClauses = status ? ['s.status = ?'] : []
  const statusParams = status ? [status] : []
  const summary = { in_stock: 0, out_stock: 0, scrapped: 0 }
  const summaryRows = all(db, 'SELECT s.status, COUNT(*) AS n' + base + whereOf([]) + ' GROUP BY s.status', filterParams)
  for (const row of summaryRows) {
    if (Object.prototype.hasOwnProperty.call(summary, row.status)) summary[row.status] = int(row.n)
  }
  const totalRow = get(db, 'SELECT COUNT(*) AS n' + base + whereOf(statusClauses), statusParams.concat(filterParams))
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 50)))
  const rows = all(db, `SELECT s.*, m.code, m.name AS material_name, m.spec, m.unit, w.name AS warehouse_name,
      CASE
        WHEN s.source_type = 'inventory_bill' THEN (SELECT number FROM inventory_bills b WHERE b.id = s.source_id)
        WHEN s.source_type = 'purchase_inbound' THEN (SELECT number FROM purchase_inbounds b WHERE b.id = s.source_id)
        ELSE ''
      END AS source_number
    FROM inventory_serials s
    JOIN materials m ON m.id = s.material_id
    JOIN warehouses w ON w.id = s.warehouse_id` + whereOf(statusClauses) +
    ' ORDER BY s.id DESC LIMIT ? OFFSET ?', statusParams.concat(filterParams, [pageSize, (page - 1) * pageSize]))
  return {
    rows: rows.map((row) => ({ ...row, status_label: SERIAL_STATUS_LABELS[row.status] || row.status })),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary,
  }
}

/**
 * 序列号详情：返回序列号本身、来源入库单据与该序列号的入库/出库时间线。
 * 出库来源单据未落库，时间线只按 out_date 展示，追溯出库单号需回其他出库/销售出库单检索。
 */
export function getInventorySerial(store, id) {
  const db = store.requireDb()
  const row = get(db, `SELECT s.*, m.code, m.name AS material_name, m.spec, m.unit, w.name AS warehouse_name
    FROM inventory_serials s
    JOIN materials m ON m.id = s.material_id
    JOIN warehouses w ON w.id = s.warehouse_id
    WHERE s.id = ?`, [int(id)])
  if (!row) throw new Error('序列号记录不存在。')
  row.status_label = SERIAL_STATUS_LABELS[row.status] || row.status
  let source = null
  if (text(row.source_type) === 'inventory_bill' && int(row.source_id)) {
    const bill = get(db, `SELECT b.*, w.name AS warehouse_name FROM inventory_bills b
      LEFT JOIN warehouses w ON w.id = b.warehouse_id WHERE b.id = ?`, [int(row.source_id)])
    if (bill) {
      source = {
        id: Number(bill.id),
        number: text(bill.number),
        date: text(bill.date),
        period: text(bill.period),
        type: text(bill.type),
        type_name: BILL_TYPE_LABELS[bill.type] || text(bill.type),
        status: text(bill.status),
        warehouse_name: text(bill.warehouse_name),
        remark: text(bill.remark),
      }
    }
  } else if (text(row.source_type) === 'purchase_inbound' && int(row.source_id)) {
    const inbound = get(db, `SELECT b.*, w.name AS warehouse_name FROM purchase_inbounds b
      LEFT JOIN warehouses w ON w.id = b.warehouse_id WHERE b.id = ?`, [int(row.source_id)])
    if (inbound) {
      source = {
        id: Number(inbound.id),
        number: text(inbound.number),
        date: text(inbound.date),
        period: text(inbound.period),
        type: 'purchase_inbound',
        type_name: '采购入库',
        status: text(inbound.status),
        warehouse_name: text(inbound.warehouse_name),
        remark: text(inbound.remark),
      }
    }
  }
  const history = []
  if (text(row.in_date)) {
    history.push({
      action: 'in', label: '入库', date: text(row.in_date),
      number: source ? source.number : '',
      detail: (source ? source.type_name : '入库单') + '过账创建序列号',
    })
  }
  if (text(row.out_date)) {
    history.push({ action: 'out', label: '出库', date: text(row.out_date), number: '', detail: '出库单过账核销序列号' })
  }
  history.sort((left, right) => String(left.date).localeCompare(String(right.date)) || String(left.action).localeCompare(String(right.action)))
  return { row, source, history }
}

function transferRowOf(db, id) {
  return get(db, `SELECT t.*, fw.name AS from_warehouse_name, tw.name AS to_warehouse_name
    FROM inventory_transfers t
    LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
    LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
    WHERE t.id = ?`, [int(id)])
}

function transferDetail(db, id) {
  const row = transferRowOf(db, id)
  if (!row) throw new Error('调拨单不存在。')
  const lines = all(db, `SELECT l.*, m.code, m.name AS material_name, m.spec, m.unit
    FROM inventory_transfer_lines l JOIN materials m ON m.id = l.material_id
    WHERE l.transfer_id = ? ORDER BY l.id`, [int(id)])
  return { row, lines }
}

export function listInventoryTransfers(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('t.status = ?'); params.push(text(query.status)) }
  if (text(query.from)) { clauses.push('t.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('t.date <= ?'); params.push(text(query.to)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(t.number LIKE ? OR t.remark LIKE ? OR EXISTS (SELECT 1 FROM inventory_transfer_lines l JOIN materials m ON m.id = l.material_id WHERE l.transfer_id = t.id AND (m.code LIKE ? OR m.name LIKE ?)))')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM inventory_transfers t' + where, params)
  const rows = all(db, `SELECT t.*, fw.name AS from_warehouse_name, tw.name AS to_warehouse_name,
      (SELECT COUNT(*) FROM inventory_transfer_lines l WHERE l.transfer_id = t.id) AS line_count
    FROM inventory_transfers t
    LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
    LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id` + where +
    ' ORDER BY t.date DESC, t.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  return { rows, total: totalRow ? Number(totalRow.n) : 0, page, pageSize }
}

export function getInventoryTransfer(store, id) {
  return transferDetail(store.requireDb(), id)
}

export function saveInventoryTransfer(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const date = text(body.date, today())
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const fromWarehouse = warehouseRow(db, body.from_warehouse_id)
    const toWarehouse = warehouseRow(db, body.to_warehouse_id)
    if (Number(fromWarehouse.id) === Number(toWarehouse.id)) throw new Error('调出仓库与调入仓库不能相同。')
    const list = Array.isArray(body.lines) ? body.lines : []
    if (!list.length) throw new Error('请至少填写一行调拨明细。')
    const lines = list.map((line, index) => {
      const material = materialRow(db, line.material_id)
      const qty = round2(line.qty)
      if (qty <= 0) throw new Error('第 ' + (index + 1) + ' 行调拨数量必须大于零。')
      const stock = stockRowOf(db, material.id, fromWarehouse.id)
      let costPrice = round2(line.cost_price)
      if (!costPrice) costPrice = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(material.purchase_price)
      return { material_id: Number(material.id), qty, cost_price: costPrice, cost_amount: round2(qty * costPrice) }
    })
    const amount = round2(lines.reduce((sum, line) => round2(sum + line.cost_amount), 0))
    const transferId = insert(db, 'inventory_transfers', {
      number: nextNumber(db, 'DB', period), date, period,
      from_warehouse_id: Number(fromWarehouse.id), to_warehouse_id: Number(toWarehouse.id),
      amount, status: 'draft', remark: text(body.remark), created_at: nowStamp(),
    })
    for (const line of lines) insert(db, 'inventory_transfer_lines', { transfer_id: transferId, ...line })
    return transferDetail(db, transferId)
  })
}

export function postInventoryTransfer(store, id, body = {}) {
  const db = store.requireDb()
  const transfer = get(db, 'SELECT * FROM inventory_transfers WHERE id = ?', [int(id)])
  if (!transfer) throw new Error('调拨单不存在。')
  if (transfer.status !== 'draft') throw new Error('只有草稿状态的调拨单可以过账。')
  assertPeriodOpen(db, transfer.period)
  const date = text(body.date, transfer.date)
  const lines = all(db, 'SELECT * FROM inventory_transfer_lines WHERE transfer_id = ? ORDER BY id', [Number(transfer.id)])
  if (!lines.length) throw new Error('调拨单没有明细，不能过账。')
  const prepared = lines.map((line) => {
    const qty = round2(line.qty)
    if (qty <= 0) throw new Error('调拨明细数量必须大于零。')
    const stock = stockRowOf(db, line.material_id, transfer.from_warehouse_id)
    const available = stock ? round2(stock.qty) : 0
    if (available + 0.004 < qty) {
      const material = materialRow(db, line.material_id)
      throw new Error('调出仓库存不足：' + material.code + ' ' + material.name + ' 可用 ' + available + '，本次调拨 ' + qty + '。')
    }
    const unitCost = Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(line.cost_price)
    return { line, qty, unitCost, amount: round2(qty * unitCost) }
  })
  const total = round2(prepared.reduce((sum, item) => round2(sum + item.amount), 0))
  return transaction(db, () => {
    for (const item of prepared) {
      stockOut(db, {
        material_id: item.line.material_id, warehouse_id: transfer.from_warehouse_id, qty: item.qty,
        amount: item.amount, unit_cost: item.unitCost, date, period: transfer.period, type: 'transfer_out',
        source_type: 'inventory_transfer', source_id: transfer.id, number: transfer.number, remark: '调拨出库',
      })
      stockIn(db, {
        material_id: item.line.material_id, warehouse_id: transfer.to_warehouse_id, qty: item.qty,
        amount: item.amount, date, period: transfer.period, type: 'transfer_in',
        source_type: 'inventory_transfer', source_id: transfer.id, number: transfer.number, remark: '调拨入库',
      })
      run(db, 'UPDATE inventory_transfer_lines SET cost_price = ?, cost_amount = ? WHERE id = ?', [
        item.unitCost, item.amount, Number(item.line.id),
      ])
    }
    run(db, "UPDATE inventory_transfers SET status = 'posted', amount = ?, posted_at = ? WHERE id = ?", [
      total, nowStamp(), Number(transfer.id),
    ])
    return transferDetail(db, transfer.id)
  })
}


export function voidInventoryTransfer(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const transfer = get(db, 'SELECT * FROM inventory_transfers WHERE id = ?', [int(id)])
    if (!transfer) throw new Error('调拨单不存在。')
    if (transfer.status !== 'posted') throw new Error('只有已过账的调拨单可以反审核。')
    assertPeriodOpen(db, transfer.period)
    const lines = all(db, 'SELECT * FROM inventory_transfer_lines WHERE transfer_id = ? ORDER BY id', [Number(transfer.id)])
    for (const line of lines) {
      stockOut(db, {
        material_id: line.material_id, warehouse_id: transfer.to_warehouse_id, qty: line.qty,
        amount: line.cost_amount, allow_negative: true, date: transfer.date, period: transfer.period,
        type: 'transfer_in', source_type: 'inventory_transfer', source_id: transfer.id, number: transfer.number,
      })
      stockIn(db, {
        material_id: line.material_id, warehouse_id: transfer.from_warehouse_id, qty: line.qty,
        amount: line.cost_amount, date: transfer.date, period: transfer.period, type: 'transfer_out',
        source_type: 'inventory_transfer', source_id: transfer.id, number: transfer.number,
      })
    }
    deleteMovementsOfSource(db, 'inventory_transfer', transfer.id)
    run(db, "UPDATE inventory_transfers SET status = 'draft', posted_at = NULL WHERE id = ?", [Number(transfer.id)])
    return transferDetail(db, transfer.id)
  })
}

function checkRowOf(db, id) {
  return get(db, `SELECT c.*, w.name AS warehouse_name,
      (SELECT COUNT(*) FROM inventory_check_lines l WHERE l.check_id = c.id) AS line_count,
      (SELECT COUNT(*) FROM inventory_check_lines l WHERE l.check_id = c.id AND l.diff_qty > 0.004) AS gain_count,
      (SELECT COUNT(*) FROM inventory_check_lines l WHERE l.check_id = c.id AND l.diff_qty < -0.004) AS loss_count
    FROM inventory_checks c LEFT JOIN warehouses w ON w.id = c.warehouse_id WHERE c.id = ?`, [int(id)])
}

function checkDetail(db, id) {
  const row = checkRowOf(db, id)
  if (!row) throw new Error('盘点单不存在。')
  const lines = all(db, `SELECT l.*, m.code, m.name AS material_name, m.spec, m.unit
    FROM inventory_check_lines l JOIN materials m ON m.id = l.material_id
    WHERE l.check_id = ? ORDER BY l.id`, [int(id)])
  return { row, lines }
}

export function listInventoryChecks(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('c.status = ?'); params.push(text(query.status)) }
  if (int(query.warehouseId)) { clauses.push('c.warehouse_id = ?'); params.push(int(query.warehouseId)) }
  if (text(query.from)) { clauses.push('c.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('c.date <= ?'); params.push(text(query.to)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(c.number LIKE ? OR c.remark LIKE ?)')
    params.push('%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM inventory_checks c' + where, params)
  const rows = all(db, `SELECT c.*, w.name AS warehouse_name,
      (SELECT COUNT(*) FROM inventory_check_lines l WHERE l.check_id = c.id) AS line_count,
      (SELECT COUNT(*) FROM inventory_check_lines l WHERE l.check_id = c.id AND l.diff_qty > 0.004) AS gain_count,
      (SELECT COUNT(*) FROM inventory_check_lines l WHERE l.check_id = c.id AND l.diff_qty < -0.004) AS loss_count
    FROM inventory_checks c LEFT JOIN warehouses w ON w.id = c.warehouse_id` + where +
    ' ORDER BY c.date DESC, c.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  return { rows, total: totalRow ? Number(totalRow.n) : 0, page, pageSize }
}

export function getInventoryCheck(store, id) {
  return checkDetail(store.requireDb(), id)
}

export function saveInventoryCheck(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const date = text(body.date, today())
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const warehouse = warehouseRow(db, body.warehouse_id)
    const stockRows = all(db, `SELECT s.*, m.purchase_price FROM inventory_stock s
      JOIN materials m ON m.id = s.material_id WHERE s.warehouse_id = ? ORDER BY s.id`, [Number(warehouse.id)])
    const bookOf = new Map(stockRows.map((row) => [Number(row.material_id), row]))
    const inputs = Array.isArray(body.lines) && body.lines.length
      ? body.lines
      : stockRows.map((row) => ({ material_id: row.material_id }))
    if (!inputs.length) throw new Error('该仓库暂无账面库存可盘点，请手工添加盘点明细。')
    const seen = new Set()
    const lines = inputs.map((line, index) => {
      const material = materialRow(db, line.material_id)
      if (seen.has(Number(material.id))) throw new Error('盘点明细中物料重复：' + material.code)
      seen.add(Number(material.id))
      const book = bookOf.get(Number(material.id))
      const bookQty = book ? round2(book.qty) : 0
      const actualQty = line.actual_qty === undefined || line.actual_qty === null ? bookQty : round2(line.actual_qty)
      if (actualQty < 0) throw new Error('第 ' + (index + 1) + ' 行实盘数量不能为负数。')
      const costPrice = book && Number(book.avg_cost) > 0 ? round2(book.avg_cost) : round2(material.purchase_price)
      const diffQty = round2(actualQty - bookQty)
      return {
        material_id: Number(material.id), book_qty: bookQty, actual_qty: actualQty,
        diff_qty: diffQty, cost_price: costPrice, diff_amount: round2(diffQty * costPrice),
      }
    })
    const amount = round2(lines.reduce((sum, line) => round2(sum + line.diff_amount), 0))
    const checkId = insert(db, 'inventory_checks', {
      number: nextNumber(db, 'PD', period), date, period, warehouse_id: Number(warehouse.id),
      amount, status: 'draft', remark: text(body.remark), created_at: nowStamp(),
    })
    for (const line of lines) insert(db, 'inventory_check_lines', { check_id: checkId, ...line })
    return checkDetail(db, checkId)
  })
}

export function postInventoryCheck(store, id, body = {}) {
  const db = store.requireDb()
  const check = get(db, 'SELECT * FROM inventory_checks WHERE id = ?', [int(id)])
  if (!check) throw new Error('盘点单不存在。')
  if (check.status !== 'draft') throw new Error('只有草稿状态的盘点单可以过账。')
  assertPeriodOpen(db, check.period)
  const date = text(body.date, check.date)
  const lines = all(db, 'SELECT * FROM inventory_check_lines WHERE check_id = ? ORDER BY id', [Number(check.id)])
  if (!lines.length) throw new Error('盘点单没有明细，不能过账。')
  // 过账前按当前账面重算差异，保证过账后库存数量正好等于盘点实盘数量。
  const prepared = lines.map((line) => {
    const current = stockRowOf(db, line.material_id, check.warehouse_id)
    const bookQty = current ? round2(current.qty) : 0
    const countedQty = round2(Number(line.book_qty) + Number(line.diff_qty))
    const diffQty = round2(countedQty - bookQty)
    const costPrice = current && Number(current.avg_cost) > 0 ? round2(current.avg_cost) : round2(line.cost_price)
    return { line, bookQty, countedQty, diffQty, costPrice, diffAmount: round2(diffQty * costPrice) }
  })
  let gainTotal = 0
  let lossTotal = 0
  for (const item of prepared) {
    if (item.diffQty > 0.004) gainTotal = round2(gainTotal + item.diffAmount)
    else if (item.diffQty < -0.004) lossTotal = round2(lossTotal - item.diffAmount)
  }
  const entries = []
  if (gainTotal > 0.004) {
    entries.push({ account_code: '1403', debit: gainTotal, summary: '盘盈存货' })
    entries.push({ account_code: '2241', credit: gainTotal, summary: '盘盈转其他应付款' })
  }
  if (lossTotal > 0.004) {
    entries.push({ account_code: '660210', debit: lossTotal, summary: '盘亏损失' })
    entries.push({ account_code: '1403', credit: lossTotal, summary: '盘亏冲减存货' })
  }
  const voucher = writeInventoryVoucher(db, {
    date, period: check.period, source: 'inventory', source_id: 'check:' + check.id,
    summary: '存货盘点 ' + check.number, entries,
  })
  try {
    transaction(db, () => {
      for (const item of prepared) {
        run(db, 'UPDATE inventory_check_lines SET book_qty = ?, actual_qty = ?, diff_qty = ?, cost_price = ?, diff_amount = ? WHERE id = ?', [
          item.bookQty, item.countedQty, item.diffQty, item.costPrice, item.diffAmount, Number(item.line.id),
        ])
        if (item.diffQty > 0.004) {
          stockIn(db, {
            material_id: item.line.material_id, warehouse_id: check.warehouse_id, qty: item.diffQty,
            amount: item.diffAmount, unit_cost: item.costPrice, date, period: check.period, type: 'check_in',
            source_type: 'inventory_check', source_id: check.id, number: check.number, remark: '盘盈',
          })
        } else if (item.diffQty < -0.004) {
          stockOut(db, {
            material_id: item.line.material_id, warehouse_id: check.warehouse_id, qty: -item.diffQty,
            amount: -item.diffAmount, unit_cost: item.costPrice, allow_negative: true,
            date, period: check.period, type: 'check_out',
            source_type: 'inventory_check', source_id: check.id, number: check.number, remark: '盘亏',
          })
        }
      }
      run(db, "UPDATE inventory_checks SET status = 'posted', amount = ?, posted_at = ?, voucher_id = ? WHERE id = ?", [
        round2(gainTotal - lossTotal), nowStamp(), voucher ? Number(voucher.id) : null, Number(check.id),
      ])
    })
  } catch (error) {
    if (voucher) removeAutoVouchers(db, 'inventory', 'check:' + check.id)
    throw new Error('盘点单过账失败：' + (error && error.message ? error.message : error))
  }
  return checkDetail(db, check.id)
}


export function voidInventoryCheck(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const check = get(db, 'SELECT * FROM inventory_checks WHERE id = ?', [int(id)])
    if (!check) throw new Error('盘点单不存在。')
    if (check.status !== 'posted') throw new Error('只有已过账的盘点单可以反审核。')
    assertPeriodOpen(db, check.period)
    const lines = all(db, 'SELECT * FROM inventory_check_lines WHERE check_id = ? ORDER BY id', [Number(check.id)])
    for (const line of lines) {
      const diffQty = round2(line.diff_qty)
      if (diffQty > 0.004) {
        stockOut(db, {
          material_id: line.material_id, warehouse_id: check.warehouse_id, qty: diffQty,
          amount: line.diff_amount, allow_negative: true, date: check.date, period: check.period,
          type: 'check_in', source_type: 'inventory_check', source_id: check.id, number: check.number,
        })
      } else if (diffQty < -0.004) {
        stockIn(db, {
          material_id: line.material_id, warehouse_id: check.warehouse_id, qty: -diffQty,
          amount: -line.diff_amount, date: check.date, period: check.period,
          type: 'check_out', source_type: 'inventory_check', source_id: check.id, number: check.number,
        })
      }
    }
    deleteMovementsOfSource(db, 'inventory_check', check.id)
    removeAutoVouchers(db, 'inventory', 'check:' + check.id)
    run(db, "UPDATE inventory_checks SET status = 'draft', posted_at = NULL, voucher_id = NULL WHERE id = ?", [Number(check.id)])
    return checkDetail(db, check.id)
  })
}

export function listInventoryMovements(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (int(query.materialId)) { clauses.push('mv.material_id = ?'); params.push(int(query.materialId)) }
  if (int(query.warehouseId)) { clauses.push('mv.warehouse_id = ?'); params.push(int(query.warehouseId)) }
  if (text(query.type)) { clauses.push('mv.type = ?'); params.push(text(query.type)) }
  if (text(query.from)) { clauses.push('mv.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('mv.date <= ?'); params.push(text(query.to)) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 30)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM inventory_movements mv' + where, params)
  const rows = all(db, `SELECT mv.*, m.code, m.name AS material_name, m.spec, m.unit, w.name AS warehouse_name
    FROM inventory_movements mv
    JOIN materials m ON m.id = mv.material_id
    JOIN warehouses w ON w.id = mv.warehouse_id` + where +
    ' ORDER BY mv.date DESC, mv.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  for (const row of rows) row.type_name = movementTypeLabel(row.type)
  const summaryRow = get(db, `SELECT COALESCE(SUM(CASE WHEN mv.qty > 0 THEN mv.qty ELSE 0 END), 0) AS in_qty,
      COALESCE(SUM(CASE WHEN mv.qty < 0 THEN -mv.qty ELSE 0 END), 0) AS out_qty
    FROM inventory_movements mv` + where, params)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      in_qty: round2(summaryRow ? summaryRow.in_qty : 0),
      out_qty: round2(summaryRow ? summaryRow.out_qty : 0),
    },
  }
}

/** 库存预警：按物料与仓库比较安全库存，包含从未入库的物料（默认仓零库存）。 */
export function listStockWarnings(store) {
  const db = store.requireDb()
  const rows = []
  const stocked = all(db, `SELECT s.material_id, s.warehouse_id, s.qty, m.code, m.name, m.unit,
      m.safety_stock, m.category, w.name AS warehouse_name
    FROM inventory_stock s
    JOIN materials m ON m.id = s.material_id
    JOIN warehouses w ON w.id = s.warehouse_id`)
  const seen = new Set()
  for (const row of stocked) {
    seen.add(Number(row.material_id))
    if (round2(row.qty) < round2(row.safety_stock)) {
      rows.push({
        material_id: Number(row.material_id), code: row.code, name: row.name, unit: row.unit,
        category: row.category, warehouse_id: Number(row.warehouse_id), warehouse_name: row.warehouse_name,
        qty: round2(row.qty), safety_stock: round2(row.safety_stock),
        shortage: round2(Number(row.safety_stock) - Number(row.qty)),
      })
    }
  }
  const emptyRows = all(db, `SELECT m.*, w.name AS warehouse_name FROM materials m
    LEFT JOIN warehouses w ON w.id = m.default_warehouse_id
    WHERE NOT EXISTS (SELECT 1 FROM inventory_stock s WHERE s.material_id = m.id)`)
  for (const material of emptyRows) {
    if (Number(material.safety_stock) <= 0) continue
    rows.push({
      material_id: Number(material.id), code: material.code, name: material.name, unit: material.unit,
      category: material.category, warehouse_id: material.default_warehouse_id === null ? null : Number(material.default_warehouse_id),
      warehouse_name: text(material.warehouse_name), qty: 0, safety_stock: round2(material.safety_stock),
      shortage: round2(material.safety_stock),
    })
  }
  rows.sort((a, b) => b.shortage - a.shortage || String(a.code).localeCompare(String(b.code)))
  return { rows, total: rows.length, summary: { count: rows.length, shortage: round2(rows.reduce((sum, row) => round2(sum + row.shortage), 0)) } }
}

/** 库存估值：按会期从库存流水累加数量与金额，可回溯任意已存期间。 */
export function inventoryValuation(store, query = {}) {
  const db = store.requireDb()
  const company = get(db, 'SELECT current_period FROM company WHERE id = 1')
  const fallback = company ? text(company.current_period) : ''
  const input = text(query.period)
  const period = /^\d{4}-\d{2}$/.test(input) ? input : fallback
  const rows = all(db, `SELECT m.id AS material_id, m.code, m.name, m.category, m.unit,
      COALESCE(v.qty, 0) AS qty, COALESCE(v.amount, 0) AS cost_amount
    FROM materials m
    LEFT JOIN (SELECT material_id, SUM(qty) AS qty, SUM(amount) AS amount
      FROM inventory_movements WHERE period <= ? GROUP BY material_id) v ON v.material_id = m.id
    ORDER BY m.code`, [period])
  const result = []
  let raw = 0
  let finished = 0
  let other = 0
  for (const row of rows) {
    const qty = round2(row.qty)
    const costAmount = round2(row.cost_amount)
    if (Math.abs(qty) < 0.005 && Math.abs(costAmount) < 0.005) continue
    result.push({
      material_id: Number(row.material_id), code: row.code, name: row.name, category: row.category,
      unit: row.unit, qty, cost_amount: costAmount, avg_cost: qty > 0 ? round2(costAmount / qty) : 0,
    })
    if (row.category === '原材料') raw = round2(raw + costAmount)
    else if (row.category === '成品') finished = round2(finished + costAmount)
    else other = round2(other + costAmount)
  }
  return {
    period,
    rows: result,
    summary: { raw, finished, other, total: round2(raw + finished + other) },
  }
}