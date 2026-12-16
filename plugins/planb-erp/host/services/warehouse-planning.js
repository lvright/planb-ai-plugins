/**
 * 智能仓储：仓库库区 / 库位自定义规划与物料归位。
 *
 * 库区（zone）按原料、半成品、成品、辅料、待检、不良、退货、暂存等类型划分；
 * 库位（location）挂在库区下，维护容量（按库存数量口径，0 表示不限）。
 * 物料按仓库只归入一个主库位，库位已用数量取该物料在仓库的库存结存，
 * 因此规划层不拆分既有 inventory_stock，也不会影响出入库与成本核算。
 * 智能推荐上架按物料类别优先匹配库区类型，再按容量做 best-fit 分配。
 */
import {
  all, get, int, nowStamp, round2, run, text, transaction,
} from './common.js'

export const ZONE_TYPES = [
  { key: 'raw', label: '原料区' },
  { key: 'semi', label: '半成品区' },
  { key: 'finished', label: '成品区' },
  { key: 'consumable', label: '辅料 / 易耗品区' },
  { key: 'inspection', label: '待检区' },
  { key: 'defective', label: '不良品区' },
  { key: 'returns', label: '退货区' },
  { key: 'temp', label: '暂存区' },
]
const ZONE_TYPE_KEYS = ZONE_TYPES.map((item) => item.key)
const ZONE_TYPE_LABELS = Object.fromEntries(ZONE_TYPES.map((item) => [item.key, item.label]))
const SPECIAL_ZONE_TYPES = ['inspection', 'defective', 'returns']
const ZONE_STATUSES = ['active', 'inactive']
const LOCATION_STATUSES = ['active', 'inactive']
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/

// 智能推荐：物料类别优先落在对应库区，其次是暂存/通用区
const CATEGORY_ZONE_MATCH = {
  原材料: ['raw', 'consumable', 'temp'],
  半成品: ['semi', 'temp'],
  成品: ['finished', 'temp'],
  易耗品: ['consumable', 'raw', 'temp'],
}

function zoneRowOf(db, id) {
  const row = get(db, 'SELECT * FROM warehouse_zones WHERE id = ?', [int(id)])
  if (!row) throw new Error('库区不存在。')
  return row
}

function locationRowOf(db, id) {
  const row = get(db, 'SELECT l.*, z.warehouse_id AS warehouse_id, z.name AS zone_name, z.code AS zone_code,' +
    ' z.zone_type AS zone_type, z.color AS zone_color, z.status AS zone_status' +
    ' FROM warehouse_locations l JOIN warehouse_zones z ON z.id = l.zone_id WHERE l.id = ?', [int(id)])
  if (!row) throw new Error('库位不存在。')
  return row
}

function normalizeCode(value, label) {
  const code = text(value).trim().toUpperCase()
  if (!code) throw new Error(label + '不能为空。')
  if (code.length > 32) throw new Error(label + '不能超过 32 个字符。')
  return code
}

function stockMapOf(db, warehouseId) {
  const map = new Map()
  for (const row of all(db, 'SELECT material_id, qty, cost_amount, avg_cost FROM inventory_stock WHERE warehouse_id = ?', [int(warehouseId)])) {
    map.set(Number(row.material_id), { qty: round2(row.qty), cost_amount: round2(row.cost_amount), avg_cost: round2(row.avg_cost) })
  }
  return map
}

function warehousesOf(db) {
  return all(db, "SELECT * FROM warehouses WHERE status = 'active' ORDER BY code")
}

/** 规划页主数据：返回仓库下的库区、库位、归位物料、容量利用率与未规划物料。 */
export function getWarehousePlanning(store, query = {}) {
  const db = store.requireDb()
  const warehouses = warehousesOf(db)
  let warehouse = null
  if (int(query.warehouseId)) warehouse = get(db, 'SELECT * FROM warehouses WHERE id = ?', [int(query.warehouseId)])
  if (!warehouse && warehouses.length) warehouse = get(db, 'SELECT * FROM warehouses WHERE id = ?', [Number(warehouses[0].id)])
  if (!warehouse) {
    return { warehouses: [], warehouse: null, zones: [], unassigned: [], summary: emptySummary(), zone_types: ZONE_TYPES }
  }
  const warehouseId = Number(warehouse.id)
  const stock = stockMapOf(db, warehouseId)
  const zones = all(db, 'SELECT * FROM warehouse_zones WHERE warehouse_id = ? ORDER BY sort_order ASC, id ASC', [warehouseId])
  const locations = all(db, 'SELECT * FROM warehouse_locations WHERE zone_id IN (SELECT id FROM warehouse_zones WHERE warehouse_id = ?) ORDER BY sort_order ASC, id ASC', [warehouseId])
  const assignments = all(db, 'SELECT a.*, m.code AS material_code, m.name AS material_name, m.spec, m.unit, m.category,' +
    ' m.safety_stock FROM warehouse_slot_assignments a JOIN materials m ON m.id = a.material_id' +
    ' WHERE a.warehouse_id = ? ORDER BY m.code ASC', [warehouseId])
  const assignmentsByLocation = new Map()
  for (const row of assignments) {
    const materialId = Number(row.material_id)
    const stockRow = stock.get(materialId)
    const qty = stockRow ? stockRow.qty : 0
    const item = {
      material_id: materialId,
      code: text(row.material_code), name: text(row.material_name), spec: text(row.spec), unit: text(row.unit),
      category: text(row.category), qty, safety_stock: round2(row.safety_stock),
      assigned_at: text(row.created_at), created_by: text(row.created_by),
    }
    if (!assignmentsByLocation.has(Number(row.location_id))) assignmentsByLocation.set(Number(row.location_id), [])
    assignmentsByLocation.get(Number(row.location_id)).push(item)
  }
  const zoneMap = new Map()
  for (const zone of zones) {
    zoneMap.set(Number(zone.id), {
      id: Number(zone.id), code: text(zone.code), name: text(zone.name), zone_type: text(zone.zone_type),
      zone_type_label: ZONE_TYPE_LABELS[text(zone.zone_type)] || text(zone.zone_type),
      color: text(zone.color, '#2f6fed'), status: text(zone.status), remark: text(zone.remark),
      sort_order: Number(zone.sort_order) || 0,
      locations: [], capacity_qty: 0, used_qty: 0, utilization: 0, assigned_count: 0, over_location_count: 0, empty_location_count: 0,
    })
  }
  const locationRows = []
  for (const location of locations) {
    const zone = zoneMap.get(Number(location.zone_id))
    if (!zone) continue
    const materials = assignmentsByLocation.get(Number(location.id)) || []
    const usedQty = round2(materials.reduce((sum, item) => sum + item.qty, 0))
    const capacity = round2(location.capacity_qty)
    const over = capacity > 0 && usedQty > capacity + 0.0001
    const empty = materials.length === 0
    const row = {
      id: Number(location.id), zone_id: Number(location.zone_id), code: text(location.code), name: text(location.name),
      capacity_qty: capacity, used_qty: usedQty, remaining_qty: capacity > 0 ? round2(Math.max(0, capacity - usedQty)) : null,
      utilization: capacity > 0 ? Math.round(usedQty / capacity * 1000) / 10 : 0,
      over_capacity: over, status: text(location.status), remark: text(location.remark),
      materials, material_count: materials.length, empty, sort_order: Number(location.sort_order) || 0,
    }
    zone.locations.push(row)
    zone.capacity_qty = round2(zone.capacity_qty + capacity)
    zone.used_qty = round2(zone.used_qty + usedQty)
    zone.assigned_count += materials.length
    if (over) zone.over_location_count += 1
    if (empty) zone.empty_location_count += 1
    locationRows.push(row)
  }
  for (const zone of zoneMap.values()) {
    zone.utilization = zone.capacity_qty > 0 ? Math.round(zone.used_qty / zone.capacity_qty * 1000) / 10 : 0
  }
  const assignedIds = new Set(assignments.map((row) => Number(row.material_id)))
  const unassigned = all(db, 'SELECT s.material_id, s.qty, s.cost_amount, s.avg_cost, m.code, m.name, m.spec, m.unit, m.category, m.safety_stock' +
    ' FROM inventory_stock s JOIN materials m ON m.id = s.material_id' +
    ' WHERE s.warehouse_id = ? AND s.qty <> 0', [warehouseId])
    .filter((row) => !assignedIds.has(Number(row.material_id)))
    .map((row) => ({
      material_id: Number(row.material_id), code: text(row.code), name: text(row.name), spec: text(row.spec),
      unit: text(row.unit), category: text(row.category), qty: round2(row.qty), safety_stock: round2(row.safety_stock),
      cost_amount: round2(row.cost_amount),
    }))
    .sort((left, right) => right.qty - left.qty || String(left.code).localeCompare(String(right.code)))
  const zoneList = [...zoneMap.values()]
  const capacityQty = round2(zoneList.reduce((sum, zone) => sum + zone.capacity_qty, 0))
  const usedQty = round2(zoneList.reduce((sum, zone) => sum + zone.used_qty, 0))
  const summary = {
    zone_count: zoneList.length,
    location_count: locationRows.length,
    assigned_material_count: assignments.length,
    unassigned_material_count: unassigned.length,
    capacity_qty: capacityQty,
    used_qty: usedQty,
    utilization: capacityQty > 0 ? Math.round(usedQty / capacityQty * 1000) / 10 : 0,
    over_location_count: locationRows.filter((row) => row.over_capacity).length,
    empty_location_count: locationRows.filter((row) => row.empty).length,
    unassigned_qty: round2(unassigned.reduce((sum, row) => sum + row.qty, 0)),
    stock_qty: round2([...stock.values()].reduce((sum, row) => sum + row.qty, 0)),
  }
  return {
    warehouses: warehouses.map((row) => ({ id: Number(row.id), code: text(row.code), name: text(row.name), location: text(row.location) })),
    warehouse: { id: warehouseId, code: text(warehouse.code), name: text(warehouse.name), location: text(warehouse.location) },
    zones: zoneList, unassigned, summary, zone_types: ZONE_TYPES,
  }
}

function emptySummary() {
  return {
    zone_count: 0, location_count: 0, assigned_material_count: 0, unassigned_material_count: 0,
    capacity_qty: 0, used_qty: 0, utilization: 0, over_location_count: 0, empty_location_count: 0,
    unassigned_qty: 0, stock_qty: 0,
  }
}

export function createWarehouseZone(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const warehouse = get(db, 'SELECT * FROM warehouses WHERE id = ?', [int(body.warehouse_id)])
    if (!warehouse) throw new Error('仓库不存在。')
    const code = normalizeCode(body.code, '库区编码')
    if (get(db, 'SELECT id FROM warehouse_zones WHERE warehouse_id = ? AND code = ?', [Number(warehouse.id), code])) {
      throw new Error('库区编码「' + code + '」在仓库中已存在。')
    }
    const name = text(body.name).trim()
    if (!name) throw new Error('库区名称不能为空。')
    const zoneType = text(body.zone_type, 'raw')
    if (!ZONE_TYPE_KEYS.includes(zoneType)) throw new Error('库区类型不合法。')
    const color = COLOR_PATTERN.test(text(body.color)) ? text(body.color) : '#2f6fed'
    const maxSort = get(db, 'SELECT COALESCE(MAX(sort_order), 0) AS n FROM warehouse_zones WHERE warehouse_id = ?', [Number(warehouse.id)])
    const stamp = nowStamp()
    const result = run(db, 'INSERT INTO warehouse_zones (warehouse_id, code, name, zone_type, color, sort_order, status, remark, created_at, updated_at)' +
      " VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)",
    [Number(warehouse.id), code, name, zoneType, color, (maxSort ? Number(maxSort.n) : 0) + 1, text(body.remark), stamp, stamp])
    return { zone: zoneByRow(get(db, 'SELECT * FROM warehouse_zones WHERE id = ?', [Number(result.lastInsertRowid)])) }
  })
}

function zoneByRow(row) {
  return {
    id: Number(row.id), warehouse_id: Number(row.warehouse_id), code: text(row.code), name: text(row.name),
    zone_type: text(row.zone_type), zone_type_label: ZONE_TYPE_LABELS[text(row.zone_type)] || text(row.zone_type),
    color: text(row.color), sort_order: Number(row.sort_order) || 0, status: text(row.status), remark: text(row.remark),
  }
}

export function updateWarehouseZone(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const current = zoneRowOf(db, id)
    const code = body.code === undefined ? text(current.code) : normalizeCode(body.code, '库区编码')
    const duplicate = get(db, 'SELECT id FROM warehouse_zones WHERE warehouse_id = ? AND code = ? AND id <> ?',
      [Number(current.warehouse_id), code, Number(current.id)])
    if (duplicate) throw new Error('库区编码「' + code + '」在仓库中已存在。')
    const name = body.name === undefined ? text(current.name) : text(body.name).trim()
    if (!name) throw new Error('库区名称不能为空。')
    const zoneType = body.zone_type === undefined ? text(current.zone_type) : text(body.zone_type)
    if (!ZONE_TYPE_KEYS.includes(zoneType)) throw new Error('库区类型不合法。')
    const status = body.status === undefined ? text(current.status) : text(body.status)
    if (!ZONE_STATUSES.includes(status)) throw new Error('库区状态只能是启用或停用。')
    const color = body.color === undefined ? text(current.color) : (COLOR_PATTERN.test(text(body.color)) ? text(body.color) : '#2f6fed')
    // 库区排序用于 3D 场景排布：允许单张库区前后移动（交换 sort_order），不传保持原值
    const sortOrder = body.sort_order === undefined ? Number(current.sort_order) || 0 : Math.max(0, int(body.sort_order))
    run(db, 'UPDATE warehouse_zones SET code = ?, name = ?, zone_type = ?, color = ?, sort_order = ?, status = ?, remark = ?, updated_at = ? WHERE id = ?',
      [code, name, zoneType, color, sortOrder, status, body.remark === undefined ? text(current.remark) : text(body.remark), nowStamp(), Number(current.id)])
    return { zone: zoneByRow(get(db, 'SELECT * FROM warehouse_zones WHERE id = ?', [Number(current.id)])) }
  })
}

/** 删除库区：有物料归位时拒绝；没有归位时连带删除库位，方便重画仓储布局。 */
export function deleteWarehouseZone(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const zone = zoneRowOf(db, id)
    const assigned = get(db, 'SELECT COUNT(*) AS n FROM warehouse_slot_assignments WHERE zone_id = ?', [Number(zone.id)])
    if (assigned && Number(assigned.n) > 0) throw new Error('库区下还有 ' + assigned.n + ' 个物料归位，请先移出物料再删除库区。')
    run(db, 'DELETE FROM warehouse_locations WHERE zone_id = ?', [Number(zone.id)])
    run(db, 'DELETE FROM warehouse_zones WHERE id = ?', [Number(zone.id)])
    return { deleted: true, id: Number(zone.id), code: text(zone.code) }
  })
}

/** 批量生成库位：按行列生成「前缀-行-列」编码，库位容量按数量口径。 */
export function generateWarehouseLocations(store, zoneId, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const zone = zoneRowOf(db, zoneId)
    const rows = Math.max(1, Math.min(20, int(body.rows, 2)))
    const cols = Math.max(1, Math.min(20, int(body.cols, 3)))
    const capacity = round2(body.capacity_qty)
    if (capacity < 0) throw new Error('库位容量不能为负数。')
    const prefix = text(body.prefix, text(zone.code)).trim().replace(/-+$/, '') || text(zone.code)
    if (prefix.length > 16) throw new Error('库位编码前缀不能超过 16 个字符。')
    const existing = get(db, 'SELECT COUNT(*) AS n FROM warehouse_locations l JOIN warehouse_zones z ON z.id = l.zone_id WHERE z.warehouse_id = ?',
      [Number(zone.warehouse_id)])
    if (Number(existing.n) + rows * cols > 200) throw new Error('单个仓库库位不能超过 200 个，请减少行列数。')
    const stamp = nowStamp()
    const codes = []
    for (let row = 1; row <= rows; row += 1) {
      for (let col = 1; col <= cols; col += 1) {
        const code = prefix + '-' + String(row).padStart(2, '0') + '-' + String(col).padStart(2, '0')
        if (get(db, 'SELECT id FROM warehouse_locations WHERE zone_id = ? AND code = ?', [Number(zone.id), code])) {
          throw new Error('库位编码「' + code + '」已存在，请换一个前缀或先删除旧库位。')
        }
        codes.push(code)
      }
    }
    const maxSort = get(db, 'SELECT COALESCE(MAX(sort_order), 0) AS n FROM warehouse_locations WHERE zone_id = ?', [Number(zone.id)])
    let sort = (maxSort ? Number(maxSort.n) : 0)
    for (const code of codes) {
      sort += 1
      run(db, 'INSERT INTO warehouse_locations (zone_id, code, name, capacity_qty, sort_order, status, remark, created_at, updated_at)' +
        " VALUES (?, ?, ?, ?, ?, 'active', '', ?, ?)", [Number(zone.id), code, code, capacity, sort, stamp, stamp])
    }
    return { created: codes.length, codes, zone_id: Number(zone.id) }
  })
}

/** 新增单个库位：用于 3D 场景中补画库位或调整布局，编码在库区内唯一。 */
export function createWarehouseLocation(store, zoneId, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const zone = zoneRowOf(db, zoneId)
    const code = normalizeCode(body.code, '库位编码')
    if (get(db, 'SELECT id FROM warehouse_locations WHERE zone_id = ? AND code = ?', [Number(zone.id), code])) {
      throw new Error('库位编码「' + code + '」在该库区已存在。')
    }
    const name = text(body.name, code).trim() || code
    const capacity = round2(body.capacity_qty)
    if (capacity < 0) throw new Error('库位容量不能为负数。')
    const status = text(body.status, 'active')
    if (!LOCATION_STATUSES.includes(status)) throw new Error('库位状态只能是启用或停用。')
    const total = get(db, 'SELECT COUNT(*) AS n FROM warehouse_locations l JOIN warehouse_zones z ON z.id = l.zone_id WHERE z.warehouse_id = ?',
      [Number(zone.warehouse_id)])
    if (Number(total.n) >= 200) throw new Error('单个仓库库位不能超过 200 个。')
    const maxSort = get(db, 'SELECT COALESCE(MAX(sort_order), 0) AS n FROM warehouse_locations WHERE zone_id = ?', [Number(zone.id)])
    const stamp = nowStamp()
    const result = run(db, 'INSERT INTO warehouse_locations (zone_id, code, name, capacity_qty, sort_order, status, remark, created_at, updated_at)' +
      ' VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [Number(zone.id), code, name, capacity, (maxSort ? Number(maxSort.n) : 0) + 1, status, text(body.remark), stamp, stamp])
    return { location: locationRowOf(db, Number(result.lastInsertRowid)), zone_id: Number(zone.id) }
  })
}

export function updateWarehouseLocation(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const current = locationRowOf(db, id)
    const name = body.name === undefined ? text(current.name) : text(body.name).trim()
    if (!name) throw new Error('库位名称不能为空。')
    const capacity = body.capacity_qty === undefined ? round2(current.capacity_qty) : round2(body.capacity_qty)
    if (capacity < 0) throw new Error('库位容量不能为负数。')
    const status = body.status === undefined ? text(current.status) : text(body.status)
    if (!LOCATION_STATUSES.includes(status)) throw new Error('库位状态只能是启用或停用。')
    run(db, 'UPDATE warehouse_locations SET name = ?, capacity_qty = ?, status = ?, remark = ?, updated_at = ? WHERE id = ?',
      [name, capacity, status, body.remark === undefined ? text(current.remark) : text(body.remark), nowStamp(), Number(current.id)])
    return { location: { ...locationRowOf(db, id) } }
  })
}

export function deleteWarehouseLocation(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const current = locationRowOf(db, id)
    const assigned = get(db, 'SELECT COUNT(*) AS n FROM warehouse_slot_assignments WHERE location_id = ?', [Number(current.id)])
    if (assigned && Number(assigned.n) > 0) throw new Error('库位还有 ' + assigned.n + ' 个物料归位，请先移出物料再删除。')
    run(db, 'DELETE FROM warehouse_locations WHERE id = ?', [Number(current.id)])
    return { deleted: true, id: Number(current.id), code: text(current.code) }
  })
}

/** 物料归位：同仓库同一物料只保留一个主库位，重复选择即从原库位移到新库位。 */
export function assignWarehouseMaterial(store, locationId, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const location = locationRowOf(db, locationId)
    if (text(location.status) !== 'active') throw new Error('库位已停用，不能归位物料。')
    if (text(location.zone_status) !== 'active') throw new Error('库区已停用，不能归位物料。')
    const material = get(db, 'SELECT * FROM materials WHERE id = ?', [int(body.material_id)])
    if (!material) throw new Error('物料不存在。')
    const existing = get(db, 'SELECT * FROM warehouse_slot_assignments WHERE warehouse_id = ? AND material_id = ?',
      [Number(location.warehouse_id), Number(material.id)])
    if (existing && Number(existing.location_id) === Number(location.id)) {
      return { moved: false, assignment: assignmentOf(db, existing.id) }
    }
    const stock = get(db, 'SELECT qty FROM inventory_stock WHERE warehouse_id = ? AND material_id = ?',
      [Number(location.warehouse_id), Number(material.id)])
    const qty = stock ? round2(stock.qty) : 0
    if (qty <= 0) throw new Error('物料 ' + text(material.code) + ' 在该仓库没有库存，暂不能归位；请先入库或换其他物料。')
    if (existing) {
      run(db, 'UPDATE warehouse_slot_assignments SET zone_id = ?, location_id = ?, created_at = ?, created_by = ? WHERE id = ?',
        [Number(location.zone_id), Number(location.id), nowStamp(), text(body.created_by), Number(existing.id)])
    } else {
      run(db, 'INSERT INTO warehouse_slot_assignments (warehouse_id, zone_id, location_id, material_id, created_by, created_at)' +
        ' VALUES (?, ?, ?, ?, ?, ?)',
      [Number(location.warehouse_id), Number(location.zone_id), Number(location.id), Number(material.id), text(body.created_by), nowStamp()])
    }
    return { moved: Boolean(existing), assignment: assignmentOf(db, existing ? existing.id : Number(db.prepare('SELECT last_insert_rowid() AS id').get().id)) }
  })
}

function assignmentOf(db, id) {
  return get(db, 'SELECT * FROM warehouse_slot_assignments WHERE id = ?', [int(id)])
}

export function unassignWarehouseMaterial(store, locationId, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const location = locationRowOf(db, locationId)
    const materialId = int(body.material_id)
    const existing = get(db, 'SELECT * FROM warehouse_slot_assignments WHERE warehouse_id = ? AND location_id = ? AND material_id = ?',
      [Number(location.warehouse_id), Number(location.id), materialId])
    if (!existing) throw new Error('该库位下没有这个物料的归位记录。')
    run(db, 'DELETE FROM warehouse_slot_assignments WHERE id = ?', [Number(existing.id)])
    return { removed: true, material_id: materialId, location_id: Number(location.id) }
  })
}

export function clearWarehousePlanning(store, warehouseId) {
  const db = store.requireDb()
  return transaction(db, () => {
    const warehouse = get(db, 'SELECT * FROM warehouses WHERE id = ?', [int(warehouseId)])
    if (!warehouse) throw new Error('仓库不存在。')
    const result = run(db, 'DELETE FROM warehouse_slot_assignments WHERE warehouse_id = ?', [Number(warehouse.id)])
    return { removed: Number(result.changes) || 0, warehouse_id: Number(warehouse.id) }
  })
}

function usedQtyByLocation(db, warehouseId, stock) {
  const map = new Map()
  for (const row of all(db, 'SELECT location_id, material_id FROM warehouse_slot_assignments WHERE warehouse_id = ?', [Number(warehouseId)])) {
    const stockRow = stock.get(Number(row.material_id))
    const qty = stockRow ? stockRow.qty : 0
    map.set(Number(row.location_id), round2((map.get(Number(row.location_id)) || 0) + qty))
  }
  return map
}

/**
 * 智能推荐上架：未规划物料按数量从大到小，优先匹配物料类别对应的库区类型，
 * 再在可用库位中选容量刚好放得下的 best-fit；待检/不良/退货区不参与自动推荐。
 */
export function autoSlotWarehouse(store, warehouseId, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const warehouse = get(db, 'SELECT * FROM warehouses WHERE id = ?', [int(warehouseId || body.warehouse_id)])
    if (!warehouse) throw new Error('仓库不存在。')
    const warehouseIdNum = Number(warehouse.id)
    const stock = stockMapOf(db, warehouseIdNum)
    const assigned = new Set(all(db, 'SELECT material_id FROM warehouse_slot_assignments WHERE warehouse_id = ?', [warehouseIdNum]).map((row) => Number(row.material_id)))
    const materials = all(db, 'SELECT s.material_id, s.qty, m.code, m.name, m.category FROM inventory_stock s' +
      ' JOIN materials m ON m.id = s.material_id WHERE s.warehouse_id = ? AND s.qty > 0', [warehouseIdNum])
      .filter((row) => !assigned.has(Number(row.material_id)))
      .map((row) => ({
        material_id: Number(row.material_id), qty: round2(row.qty), code: text(row.code), name: text(row.name), category: text(row.category),
      }))
      .sort((left, right) => right.qty - left.qty || String(left.code).localeCompare(String(right.code)))
    const locations = all(db, 'SELECT l.*, z.zone_type, z.name AS zone_name, z.sort_order AS zone_sort' +
      ' FROM warehouse_locations l JOIN warehouse_zones z ON z.id = l.zone_id' +
      " WHERE z.warehouse_id = ? AND z.status = 'active' AND l.status = 'active'" +
      ' ORDER BY z.sort_order ASC, l.sort_order ASC, l.id ASC', [warehouseIdNum])
      .filter((row) => !SPECIAL_ZONE_TYPES.includes(text(row.zone_type)))
      .map((row) => ({ ...row, used: 0 }))
    const usedMap = usedQtyByLocation(db, warehouseIdNum, stock)
    for (const location of locations) location.used = usedMap.get(Number(location.id)) || 0
    const assignedRows = []
    const skipped = []
    for (const material of materials) {
      const preferred = CATEGORY_ZONE_MATCH[material.category] || ['raw', 'semi', 'finished', 'consumable', 'temp']
      const eligible = locations.filter((location) => {
        const capacity = round2(location.capacity_qty)
        if (capacity > 0 && location.used + material.qty > capacity + 0.0001) return false
        return true
      })
      if (!eligible.length) {
        skipped.push({ material_id: material.material_id, code: material.code, name: material.name, qty: material.qty, reason: '没有容量足够的空余库位' })
        continue
      }
      eligible.sort((left, right) => {
        const leftRank = preferred.indexOf(text(left.zone_type))
        const rightRank = preferred.indexOf(text(right.zone_type))
        const leftMatch = leftRank === -1 ? 99 : leftRank
        const rightMatch = rightRank === -1 ? 99 : rightRank
        if (leftMatch !== rightMatch) return leftMatch - rightMatch
        const leftRemaining = Number(left.capacity_qty) > 0 ? Number(left.capacity_qty) - left.used : Number.MAX_SAFE_INTEGER
        const rightRemaining = Number(right.capacity_qty) > 0 ? Number(right.capacity_qty) - right.used : Number.MAX_SAFE_INTEGER
        if (leftRemaining !== rightRemaining) return leftRemaining - rightRemaining
        if (Number(left.zone_sort) !== Number(right.zone_sort)) return Number(left.zone_sort) - Number(right.zone_sort)
        return Number(left.sort_order) - Number(right.sort_order)
      })
      const target = eligible[0]
      target.used = round2(target.used + material.qty)
      const stamp = nowStamp()
      run(db, 'INSERT INTO warehouse_slot_assignments (warehouse_id, zone_id, location_id, material_id, created_by, created_at)' +
        ' VALUES (?, ?, ?, ?, ?, ?)',
      [warehouseIdNum, Number(target.zone_id), Number(target.id), material.material_id, text(body.created_by), stamp])
      assignedRows.push({ material_id: material.material_id, code: material.code, name: material.name, qty: material.qty, location_id: Number(target.id), location_code: text(target.code) })
    }
    return {
      assigned: assignedRows,
      assigned_count: assignedRows.length,
      skipped,
      skipped_count: skipped.length,
      total_candidates: materials.length,
    }
  })
}
