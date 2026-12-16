/**
 * 库存路由：库存余额、其他出入库、调拨、盘点、库存流水、预警、估值、库龄、批次与序列号台账。
 *
 * 处理器只做参数收集与响应封装，业务校验、事务与凭证都在 inventory.js 内完成；
 * 库龄与批次台账是只读复盘，服务在 inventory-aging.js；库存预留/锁库在
 * inventory-reservations.js，有效预留只影响可用量，不改库存主表。
 * 经营报表路由也挂在这里：路由汇总文件 routes-supply.js 只聚合销售、采购、库存、
 * 生产四个域，未给报表单独建路由文件，报表读服务见 ../services/reports.js。
 */
import {
  findLotByBarcode,
  generateLotBarcode,
  getInventoryBill,
  getInventoryCheck,
  getInventorySerial,
  getInventoryTransfer,
  inventoryValuation,
  listInventoryBills,
  listInventoryChecks,
  listInventoryLots,
  listInventoryMovements,
  listInventorySerials,
  listInventoryTransfers,
  listStock,
  listStockWarnings,
  postInventoryBill,
  postInventoryCheck,
  postInventoryTransfer,
  saveInventoryBill,
  saveInventoryCheck,
  saveInventoryTransfer,
  updateLotAttributes,
  voidInventoryBill,
  voidInventoryCheck,
  voidInventoryTransfer,
} from '../services/inventory.js'
import { inventoryAging, inventoryBatches } from '../services/inventory-aging.js'
import {
  assignWarehouseMaterial,
  autoSlotWarehouse,
  clearWarehousePlanning,
  createWarehouseLocation,
  createWarehouseZone,
  deleteWarehouseLocation,
  deleteWarehouseZone,
  generateWarehouseLocations,
  getWarehousePlanning,
  unassignWarehouseMaterial,
  updateWarehouseLocation,
  updateWarehouseZone,
} from '../services/warehouse-planning.js'
import {
  adjustInventoryReservation,
  createInventoryReservation,
  listInventoryReservations,
  releaseInventoryReservation,
} from '../services/inventory-reservations.js'
import {
  cashReport,
  inventoryReport,
  overviewReport,
  productionReport,
  profitReport,
  purchaseReport,
  salesReport,
  taxReport,
} from '../services/reports.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  // 智能仓储：库区 / 库位规划、物料归位与智能推荐上架
  ['GET', '/inventory/planning', (api) => getWarehousePlanning(api.store, queryOf(api, ['warehouseId']))],
  ['POST', '/inventory/zones', (api) => {
    const result = createWarehouseZone(api.store, api.body)
    api.audit('warehouse.zone.create', 'warehouse_zone', String(result.zone.id), result.zone.code + ' ' + result.zone.name)
    return result
  }],
  ['PUT', '/inventory/zones/:id', (api) => {
    const result = updateWarehouseZone(api.store, api.params.id, api.body)
    api.audit('warehouse.zone.update', 'warehouse_zone', String(result.zone.id), result.zone.code + ' ' + result.zone.name)
    return result
  }],
  ['DELETE', '/inventory/zones/:id', (api) => {
    const result = deleteWarehouseZone(api.store, api.params.id)
    api.audit('warehouse.zone.delete', 'warehouse_zone', String(result.id), result.code)
    return result
  }],
  ['POST', '/inventory/zones/:id/locations/generate', (api) => {
    const result = generateWarehouseLocations(api.store, api.params.id, api.body)
    api.audit('warehouse.location.generate', 'warehouse_zone', String(api.params.id), '生成库位 ' + result.created + ' 个')
    return result
  }],
  ['POST', '/inventory/zones/:id/locations', (api) => {
    const result = createWarehouseLocation(api.store, api.params.id, api.body)
    api.audit('warehouse.location.create', 'warehouse_location', String(result.location.id),
      result.location.code + ' 容量 ' + result.location.capacity_qty)
    return result
  }],
  ['PUT', '/inventory/locations/:id', (api) => {
    const result = updateWarehouseLocation(api.store, api.params.id, api.body)
    api.audit('warehouse.location.update', 'warehouse_location', String(api.params.id), result.location.code + ' 容量 ' + result.location.capacity_qty)
    return result
  }],
  ['DELETE', '/inventory/locations/:id', (api) => {
    const result = deleteWarehouseLocation(api.store, api.params.id)
    api.audit('warehouse.location.delete', 'warehouse_location', String(result.id), result.code)
    return result
  }],
  ['POST', '/inventory/locations/:id/assign', (api) => {
    const result = assignWarehouseMaterial(api.store, api.params.id, api.body)
    api.audit('warehouse.slot.assign', 'warehouse_location', String(api.params.id), '物料 ' + api.body.material_id + (result.moved ? ' 移动库位' : ' 归位'))
    return result
  }],
  ['POST', '/inventory/locations/:id/unassign', (api) => {
    const result = unassignWarehouseMaterial(api.store, api.params.id, api.body)
    api.audit('warehouse.slot.unassign', 'warehouse_location', String(api.params.id), '移出物料 ' + result.material_id)
    return result
  }],
  ['POST', '/inventory/planning/auto-slot', (api) => {
    const result = autoSlotWarehouse(api.store, api.body && api.body.warehouseId, api.body)
    api.audit('warehouse.planning.auto_slot', 'warehouse', String(api.body && api.body.warehouseId || ''), '智能推荐上架 ' + result.assigned_count + ' 个物料')
    return result
  }],
  ['POST', '/inventory/planning/clear', (api) => {
    const result = clearWarehousePlanning(api.store, api.body && api.body.warehouseId)
    api.audit('warehouse.planning.clear', 'warehouse', String(api.body && api.body.warehouseId || ''), '清空库位归位 ' + result.removed + ' 条')
    return result
  }],
  ['GET', '/inventory/stock', (api) => listStock(api.store, queryOf(api,
    ['q', 'warehouseId', 'category', 'lowStock', 'page', 'pageSize']))],
  ['GET', '/inventory/warnings', (api) => listStockWarnings(api.store)],
  ['GET', '/inventory/valuation', (api) => inventoryValuation(api.store, queryOf(api, ['period']))],
  ['GET', '/inventory/movements', (api) => listInventoryMovements(api.store, queryOf(api,
    ['materialId', 'warehouseId', 'type', 'from', 'to', 'page', 'pageSize']))],
  ['GET', '/inventory/aging', (api) => inventoryAging(api.store, queryOf(api,
    ['asOf', 'warehouseId', 'category', 'q', 'bucket']))],
  ['GET', '/inventory/batches', (api) => inventoryBatches(api.store, queryOf(api,
    ['warehouseId', 'materialId', 'q', 'onlyBalance']))],
  // 批次库存台账读 inventory_lots（真实批次余额）；/inventory/batches 是流水汇总口径，
  // 保留给旧客户端与对账参考，新页面统一走批次库存表。
  // 质检状态与效期状态是批次台账页签的筛选；按条码精确查找供扫码框回车定位。
  ['GET', '/inventory/lots', (api) => listInventoryLots(api.store, queryOf(api,
    ['warehouseId', 'materialId', 'batch', 'q', 'barcode', 'qualityStatus', 'expiryStatus', 'onlyBalance']))],
  ['GET', '/inventory/lots/by-barcode/:barcode', (api) => findLotByBarcode(api.store, api.params.barcode)],
  ['POST', '/inventory/lots/:id/attributes', (api) => {
    const result = updateLotAttributes(api.store, api.params.id, api.body)
    api.audit('inventory.lot.attributes', 'inventory_lot', String(result.row.id), JSON.stringify({
      batch: result.row.batch, production_date: result.row.production_date,
      expiry_date: result.row.expiry_date, quality_status: result.row.quality_status,
      remark: result.remark,
    }))
    return result
  }],
  ['POST', '/inventory/lots/:id/barcode', (api) => {
    const result = generateLotBarcode(api.store, api.params.id)
    api.audit('inventory.lot.barcode', 'inventory_lot', String(result.row.id), JSON.stringify({
      batch: result.row.batch, barcode: result.row.barcode, generated: result.generated,
    }))
    return result
  }],

  // 序列号台账：其他出入库过账后的一物一码记录，只读查询与详情
  ['GET', '/inventory/serials', (api) => listInventorySerials(api.store, queryOf(api,
    ['status', 'materialId', 'warehouseId', 'q', 'page', 'pageSize']))],
  ['GET', '/inventory/serials/:id', (api) => getInventorySerial(api.store, api.params.id)],

  ['GET', '/inventory/reservations', (api) => listInventoryReservations(api.store, queryOf(api,
    ['status', 'materialId', 'warehouseId', 'q', 'page', 'pageSize']))],
  ['POST', '/inventory/reservations', (api) => {
    const result = createInventoryReservation(api.store, api.body)
    api.audit('inventory.reservation.create', 'inventory_reservation', String(result.row.id), JSON.stringify({
      number: result.row.number, material_id: result.row.material_id,
      warehouse_id: result.row.warehouse_id, qty: result.row.qty,
    }))
    return result
  }],
  ['POST', '/inventory/reservations/:id/release', (api) => {
    const result = releaseInventoryReservation(api.store, api.params.id)
    api.audit('inventory.reservation.release', 'inventory_reservation', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/reservations/:id/adjust', (api) => {
    const result = adjustInventoryReservation(api.store, api.params.id, api.body)
    api.audit('inventory.reservation.adjust', 'inventory_reservation', String(result.row.id), JSON.stringify({
      number: result.row.number, previous_qty: result.previous_qty, qty: result.row.qty,
    }))
    return result
  }],

  ['GET', '/inventory/bills', (api) => listInventoryBills(api.store, queryOf(api,
    ['type', 'status', 'q', 'warehouseId', 'from', 'to', 'page', 'pageSize']))],
  ['GET', '/inventory/bills/:id', (api) => getInventoryBill(api.store, api.params.id)],
  ['POST', '/inventory/bills', (api) => {
    const result = saveInventoryBill(api.store, api.body)
    api.audit('inventory.bill.create', 'inventory_bill', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/bills/:id/post', (api) => {
    const result = postInventoryBill(api.store, api.params.id)
    api.audit('inventory.bill.post', 'inventory_bill', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/bills/:id/void', (api) => {
    const result = voidInventoryBill(api.store, api.params.id)
    api.audit('inventory.bill.void', 'inventory_bill', String(result.row.id), result.row.number)
    return result
  }],

  ['GET', '/inventory/transfers', (api) => listInventoryTransfers(api.store, queryOf(api,
    ['status', 'q', 'from', 'to', 'page', 'pageSize']))],
  ['GET', '/inventory/transfers/:id', (api) => getInventoryTransfer(api.store, api.params.id)],
  ['POST', '/inventory/transfers', (api) => {
    const result = saveInventoryTransfer(api.store, api.body)
    api.audit('inventory.transfer.create', 'inventory_transfer', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/transfers/:id/post', (api) => {
    const result = postInventoryTransfer(api.store, api.params.id)
    api.audit('inventory.transfer.post', 'inventory_transfer', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/transfers/:id/void', (api) => {
    const result = voidInventoryTransfer(api.store, api.params.id)
    api.audit('inventory.transfer.void', 'inventory_transfer', String(result.row.id), result.row.number)
    return result
  }],

  ['GET', '/inventory/checks', (api) => listInventoryChecks(api.store, queryOf(api,
    ['status', 'q', 'warehouseId', 'from', 'to', 'page', 'pageSize']))],
  ['GET', '/inventory/checks/:id', (api) => getInventoryCheck(api.store, api.params.id)],
  ['POST', '/inventory/checks', (api) => {
    const result = saveInventoryCheck(api.store, api.body)
    api.audit('inventory.check.create', 'inventory_check', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/checks/:id/post', (api) => {
    const result = postInventoryCheck(api.store, api.params.id)
    api.audit('inventory.check.post', 'inventory_check', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/inventory/checks/:id/void', (api) => {
    const result = voidInventoryCheck(api.store, api.params.id)
    api.audit('inventory.check.void', 'inventory_check', String(result.row.id), result.row.number)
    return result
  }],

  ['GET', '/reports/overview', (api) => overviewReport(api.store, queryOf(api, ['period']))],
  ['GET', '/reports/sales', (api) => salesReport(api.store, queryOf(api, ['from', 'to']))],
  ['GET', '/reports/purchase', (api) => purchaseReport(api.store, queryOf(api, ['from', 'to']))],
  ['GET', '/reports/inventory', (api) => inventoryReport(api.store, queryOf(api, ['asOf']))],
  ['GET', '/reports/production', (api) => productionReport(api.store, queryOf(api, ['period']))],
  ['GET', '/reports/profit', (api) => profitReport(api.store, queryOf(api, ['period']))],
  ['GET', '/reports/cash', (api) => cashReport(api.store, queryOf(api, ['period']))],
  ['GET', '/reports/tax', (api) => taxReport(api.store, queryOf(api, ['year']))],
]
