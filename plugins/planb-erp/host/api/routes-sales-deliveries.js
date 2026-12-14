/**
 * 销售发货通知路由：/erp/api/sales/deliveries。
 *
 * 处理器只整理参数、注入创建人、调用服务与审计留痕；订单状态、数量与事务校验都在
 * host/services/sales-deliveries.js。写接口由路由器按 /sales/* 映射到 business.write。
 */
import { queryText } from './helpers.js'
import {
  cancelSalesDelivery, getSalesDelivery, listSalesDeliveries, saveSalesDelivery,
  shipSalesDelivery, updateSalesDeliveryLogistics,
} from '../services/sales-deliveries.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    logisticsStatus: queryText(api.query, 'logisticsStatus'),
    customerId: queryText(api.query, 'customerId'),
    orderId: queryText(api.query, 'orderId'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

/** 新建时未填创建人默认取当前操作员；修改草稿不改创建人。 */
function bodyWithCreator(api) {
  const body = api.body && typeof api.body === 'object' ? api.body : {}
  const creator = String(body.created_by === undefined || body.created_by === null ? '' : body.created_by).trim()
  if (creator) return body
  const user = api.store.currentUser()
  return { ...body, created_by: user.display_name || user.username || '系统' }
}

export const routes = [
  ['GET', '/sales/deliveries', (api) => listSalesDeliveries(api.db, listQuery(api))],
  ['GET', '/sales/deliveries/:id', (api) => getSalesDelivery(api.db, api.params.id)],
  ['POST', '/sales/deliveries', (api) => {
    const result = saveSalesDelivery(api.db, bodyWithCreator(api))
    api.audit(api.body && api.body.id ? 'sales.delivery.update' : 'sales.delivery.create', 'sales_delivery', result.row.id, result.row.number)
    return result
  }],
  ['PUT', '/sales/deliveries/:id', (api) => {
    const result = saveSalesDelivery(api.db, { ...bodyWithCreator(api), id: api.params.id })
    api.audit('sales.delivery.update', 'sales_delivery', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/deliveries/:id/ship', (api) => {
    const result = shipSalesDelivery(api.db, api.params.id, bodyWithCreator(api))
    api.audit('sales.delivery.ship', 'sales_delivery', result.row.id,
      JSON.stringify({ number: result.row.number, outbound_id: result.row.outbound_id, outbound_number: result.row.outbound_number }))
    return result
  }],
  ['POST', '/sales/deliveries/:id/cancel', (api) => {
    const result = cancelSalesDelivery(api.db, api.params.id)
    api.audit('sales.delivery.cancel', 'sales_delivery', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/deliveries/:id/logistics', (api) => {
    const result = updateSalesDeliveryLogistics(api.db, api.params.id, api.body)
    api.audit('sales.delivery.logistics', 'sales_delivery', result.row.id,
      JSON.stringify({ number: result.row.number, logistics_status: result.row.logistics_status, tracking_number: result.row.tracking_number }))
    return result
  }],
]
