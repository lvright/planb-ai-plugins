/**
 * 库存库龄与批次台账：只读库存流水，复盘 FIFO 结存层并汇总批次收发。
 *
 * 库龄口径：取截止日期（含当天）之前的库存流水，按「日期 + 流水 id」顺序把入库数量视为一层，
 * 出库依次冲减最早层，剩余层按「截止日 - 入库日」落入 0-30 / 31-60 / 61-90 / 90 天以上四档；
 * 金额沿用各层入库成本，不读也不改库存主表与移动加权平均成本。
 * 允许负库存的异常出库（盘亏、补料等）没有可冲减的层，超过已入库数量的部分直接忽略，
 * 不构造负数层；这类差异在文档「已知边界」中说明。
 */
import { all, bool, daysBetween, int, round2, text, today } from './common.js'

const BUCKET_KEYS = ['bucket_0_30', 'bucket_31_60', 'bucket_61_90', 'bucket_90_plus']

const BUCKET_ALIASES = {
  'bucket_0_30': 'bucket_0_30',
  '0-30': 'bucket_0_30',
  '0_30': 'bucket_0_30',
  '0-30天': 'bucket_0_30',
  '30': 'bucket_0_30',
  'bucket_31_60': 'bucket_31_60',
  '31-60': 'bucket_31_60',
  '31_60': 'bucket_31_60',
  '31-60天': 'bucket_31_60',
  '60': 'bucket_31_60',
  'bucket_61_90': 'bucket_61_90',
  '61-90': 'bucket_61_90',
  '61_90': 'bucket_61_90',
  '61-90天': 'bucket_61_90',
  '90': 'bucket_61_90',
  'bucket_90_plus': 'bucket_90_plus',
  '90+': 'bucket_90_plus',
  '90+天': 'bucket_90_plus',
  '90天以上': 'bucket_90_plus',
  '90-': 'bucket_90_plus',
}

/** 截止日期缺省今天；显式传入时必须是真实存在的 YYYY-MM-DD，否则抛中文错误交给路由返回 400。 */
function asOfOf(value) {
  const input = text(value)
  if (!input) return today()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input)
  if (!match) throw new Error('截止日期格式不正确，应为 YYYY-MM-DD，例如 2026-12-08。')
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const probe = new Date(year, month - 1, day)
  if (probe.getFullYear() !== year || probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    throw new Error('截止日期不合法：' + input + '。')
  }
  return input
}

/** 分桶参数接受前端下拉值与常见别名，非法值直接报错，避免静默返回全量让人误判。 */
function bucketKeyOf(value) {
  const input = text(value)
  if (!input) return ''
  const key = BUCKET_ALIASES[input] || BUCKET_ALIASES[input.toLowerCase()]
  if (!key || BUCKET_KEYS.indexOf(key) < 0) {
    throw new Error('账龄分桶参数不合法：' + input + '，只能是 0-30、31-60、61-90 或 90+。')
  }
  return key
}

function bucketOfDays(days) {
  if (days <= 30) return 'bucket_0_30'
  if (days <= 60) return 'bucket_31_60'
  if (days <= 90) return 'bucket_61_90'
  return 'bucket_90_plus'
}

/** 负数出库按 FIFO 冲减最早层，返回未能冲减的数量（库存被允许为负时才会出现）。 */
function consumeLayers(layers, qty) {
  let left = round2(qty)
  for (const layer of layers) {
    if (left <= 0.004) break
    if (layer.qty <= 0.004) continue
    const take = Math.min(layer.qty, left)
    layer.qty = round2(layer.qty - take)
    layer.amount = round2(layer.unit_cost * layer.qty)
    left = round2(left - take)
  }
  return left
}

function keywordMatch(keyword, values) {
  if (!keyword) return true
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).toLowerCase().includes(keyword)) return true
  }
  return false
}

function totalsOf(rows) {
  const totals = { qty: 0, amount: 0 }
  for (const key of BUCKET_KEYS) totals[key] = 0
  for (const row of rows) {
    totals.qty += row.qty
    totals.amount += row.amount
    for (const key of BUCKET_KEYS) totals[key] += row[key]
  }
  for (const key of Object.keys(totals)) totals[key] = round2(totals[key])
  return totals
}

/** 按物料 + 仓库复盘 FIFO 结存层，返回账龄分桶后的库存行。 */
export function inventoryAging(store, query = {}) {
  const db = store.requireDb()
  const asOf = asOfOf(query.asOf)
  const bucketKey = bucketKeyOf(query.bucket)
  const warehouseId = int(query.warehouseId)
  const category = text(query.category)
  const keyword = text(query.q).toLowerCase()
  const movements = all(db, `SELECT mv.id, mv.date, mv.material_id, mv.warehouse_id, mv.qty, mv.amount,
      m.code, m.name, m.spec, m.unit, m.category AS material_category, w.name AS warehouse_name
    FROM inventory_movements mv
    JOIN materials m ON m.id = mv.material_id
    JOIN warehouses w ON w.id = mv.warehouse_id
    WHERE mv.date <= ?
    ORDER BY mv.date, mv.id`, [asOf])
  const groups = new Map()
  for (const movement of movements) {
    const materialId = Number(movement.material_id)
    const warehouse = Number(movement.warehouse_id)
    const key = materialId + ':' + warehouse
    let group = groups.get(key)
    if (!group) {
      group = {
        material_id: materialId,
        warehouse_id: warehouse,
        code: text(movement.code),
        name: text(movement.name),
        spec: text(movement.spec),
        unit: text(movement.unit),
        category: text(movement.material_category),
        warehouse_name: text(movement.warehouse_name),
        layers: [],
      }
      groups.set(key, group)
    }
    const qty = round2(movement.qty)
    if (qty > 0.004) {
      group.layers.push({ qty, amount: round2(movement.amount), unit_cost: Number(movement.amount) / qty, date: text(movement.date) })
    } else if (qty < -0.004) {
      consumeLayers(group.layers, -qty)
    }
  }
  const rows = []
  for (const group of groups.values()) {
    const buckets = {}
    for (const key of BUCKET_KEYS) buckets[key] = 0
    let qty = 0
    let amount = 0
    let ageWeight = 0
    for (const layer of group.layers) {
      if (layer.qty <= 0.004) continue
      const age = Math.max(0, daysBetween(layer.date, asOf))
      qty += layer.qty
      amount += layer.amount
      ageWeight += layer.qty * age
      buckets[bucketOfDays(age)] += layer.qty
    }
    qty = round2(qty)
    if (qty <= 0.004) continue
    const row = {
      material_id: group.material_id,
      code: group.code,
      name: group.name,
      spec: group.spec,
      unit: group.unit,
      warehouse_id: group.warehouse_id,
      warehouse_name: group.warehouse_name,
      qty,
      amount: round2(amount),
      avg_age: round2(ageWeight / qty),
    }
    for (const key of BUCKET_KEYS) row[key] = round2(buckets[key])
    if (warehouseId && row.warehouse_id !== warehouseId) continue
    if (category && group.category !== category) continue
    if (!keywordMatch(keyword, [row.code, row.name, row.spec])) continue
    if (bucketKey && row[bucketKey] <= 0.004) continue
    rows.push(row)
  }
  rows.sort((left, right) => String(left.code).localeCompare(String(right.code)) || left.warehouse_id - right.warehouse_id)
  return { asOf, rows, totals: totalsOf(rows) }
}

/** 按物料 + 仓库 + 批次汇总流水；空批次归入「未指定批次」，默认只返回还有结存的批次。 */
export function inventoryBatches(store, query = {}) {
  const db = store.requireDb()
  const materialId = int(query.materialId)
  const warehouseId = int(query.warehouseId)
  const keyword = text(query.q).toLowerCase()
  const onlyBalance = text(query.onlyBalance) === '' ? true : bool(query.onlyBalance, true)
  const clauses = []
  const params = []
  if (materialId) { clauses.push('mv.material_id = ?'); params.push(materialId) }
  if (warehouseId) { clauses.push('mv.warehouse_id = ?'); params.push(warehouseId) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const grouped = all(db, `SELECT mv.material_id, mv.warehouse_id, mv.batch,
      m.code, m.name, m.spec, m.unit, w.name AS warehouse_name,
      SUM(CASE WHEN mv.qty > 0 THEN mv.qty ELSE 0 END) AS in_qty,
      SUM(CASE WHEN mv.qty < 0 THEN -mv.qty ELSE 0 END) AS out_qty,
      SUM(CASE WHEN mv.qty > 0 THEN mv.amount ELSE 0 END) AS in_amount,
      SUM(CASE WHEN mv.qty < 0 THEN -mv.amount ELSE 0 END) AS out_amount,
      MIN(CASE WHEN mv.qty > 0 THEN mv.date END) AS first_in_date,
      MAX(CASE WHEN mv.qty < 0 THEN mv.date END) AS last_out_date
    FROM inventory_movements mv
    JOIN materials m ON m.id = mv.material_id
    JOIN warehouses w ON w.id = mv.warehouse_id` + where + `
    GROUP BY mv.material_id, mv.warehouse_id, mv.batch
    ORDER BY mv.material_id, mv.warehouse_id, mv.batch`, params)
  const todayText = today()
  const rows = []
  for (const row of grouped) {
    const rawBatch = text(row.batch)
    const batchName = rawBatch || '未指定批次'
    if (keyword && !keywordMatch(keyword, [row.code, row.name, row.spec, rawBatch, batchName])) continue
    const inQty = round2(row.in_qty)
    const outQty = round2(row.out_qty)
    const balanceQty = round2(inQty - outQty)
    if (onlyBalance && balanceQty <= 0.004) continue
    const inAmount = round2(row.in_amount)
    const outAmount = round2(row.out_amount)
    const firstInDate = text(row.first_in_date)
    const lastOutDate = text(row.last_out_date)
    rows.push({
      material_id: Number(row.material_id),
      code: text(row.code),
      name: text(row.name),
      spec: text(row.spec),
      unit: text(row.unit),
      warehouse_id: Number(row.warehouse_id),
      warehouse_name: text(row.warehouse_name),
      batch: rawBatch,
      batch_name: batchName,
      in_qty: inQty,
      out_qty: outQty,
      balance_qty: balanceQty,
      in_amount: inAmount,
      out_amount: outAmount,
      balance_amount: round2(inAmount - outAmount),
      first_in_date: firstInDate,
      last_out_date: lastOutDate,
      age_days: firstInDate ? Math.max(0, daysBetween(firstInDate, todayText)) : 0,
    })
  }
  rows.sort((left, right) => right.age_days - left.age_days ||
    String(left.code).localeCompare(String(right.code)) ||
    String(left.batch_name).localeCompare(String(right.batch_name)))
  const totals = {
    count: rows.length,
    in_qty: 0,
    out_qty: 0,
    balance_qty: 0,
    in_amount: 0,
    out_amount: 0,
    balance_amount: 0,
  }
  for (const row of rows) {
    totals.in_qty += row.in_qty
    totals.out_qty += row.out_qty
    totals.balance_qty += row.balance_qty
    totals.in_amount += row.in_amount
    totals.out_amount += row.out_amount
    totals.balance_amount += row.balance_amount
  }
  for (const key of Object.keys(totals)) totals[key] = key === 'count' ? rows.length : round2(totals[key])
  return { rows, totals }
}
