/**
 * 销售域路由：订单、出库、发票与退货。
 *
 * 处理器只做参数整理、调用服务与审计留痕，业务校验和事务都在 services/sales.js。
 */
import { queryText } from './helpers.js'
import { orderPushSummaryOf } from '../services/flow.js'
import {
  closeSalesOrder, confirmSalesOrder, deleteSalesInvoice, deleteSalesOrder, deleteSalesOutbound,
  deleteSalesReturn, getSalesInvoice, getSalesOrder, getSalesOutbound, getSalesReturn,
  listSalesInvoices, listSalesOrders, listSalesOutbounds, listSalesReturns,
  postSalesInvoice, postSalesOutbound, postSalesReturn, saveSalesInvoice, saveSalesOrder,
  saveSalesOutbound, saveSalesReturn, voidSalesInvoice, voidSalesOutbound, voidSalesReturn,
} from '../services/sales.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    period: queryText(api.query, 'period'),
    customerId: queryText(api.query, 'customerId'),
    orderId: queryText(api.query, 'orderId'),
    warehouseId: queryText(api.query, 'warehouseId'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

export const routes = [
  ['GET', '/sales/orders', (api) => {
    const result = listSalesOrders(api.db, listQuery(api))
    return { ...result, rows: (result.rows || []).map((row) => ({ ...row, ...orderPushSummaryOf(api.store, 'sales_order', row) })) }
  }],
  ['GET', '/sales/orders/:id', (api) => {
    const result = getSalesOrder(api.db, api.params.id)
    if (result && result.row) result.row = { ...result.row, ...orderPushSummaryOf(api.store, 'sales_order', result.row) }
    return result
  }],
  ['POST', '/sales/orders', (api) => {
    const result = saveSalesOrder(api.db, api.body)
    api.audit(api.body && api.body.id ? 'sales.order.update' : 'sales.order.create', 'sales_order', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/orders/:id/confirm', (api) => {
    const result = confirmSalesOrder(api.db, api.params.id)
    api.audit('sales.order.confirm', 'sales_order', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/orders/:id/close', (api) => {
    const result = closeSalesOrder(api.db, api.params.id)
    api.audit('sales.order.close', 'sales_order', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/sales/orders/:id', (api) => {
    const result = deleteSalesOrder(api.db, api.params.id)
    api.audit('sales.order.delete', 'sales_order', result.id, '')
    return result
  }],
  ['GET', '/sales/outbounds', (api) => listSalesOutbounds(api.db, listQuery(api))],
  ['GET', '/sales/outbounds/:id', (api) => getSalesOutbound(api.db, api.params.id)],
  ['POST', '/sales/outbounds', (api) => {
    const result = saveSalesOutbound(api.db, api.body)
    api.audit('sales.outbound.create', 'sales_outbound', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/outbounds/:id/post', (api) => {
    const result = postSalesOutbound(api.db, api.params.id)
    api.audit('sales.outbound.post', 'sales_outbound', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/outbounds/:id/void', (api) => {
    const result = voidSalesOutbound(api.db, api.params.id)
    api.audit('sales.outbound.void', 'sales_outbound', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/sales/outbounds/:id', (api) => {
    const result = deleteSalesOutbound(api.db, api.params.id)
    api.audit('sales.outbound.delete', 'sales_outbound', result.id, '')
    return result
  }],
  ['GET', '/sales/invoices', (api) => listSalesInvoices(api.db, listQuery(api))],
  ['GET', '/sales/invoices/:id', (api) => getSalesInvoice(api.db, api.params.id)],
  ['POST', '/sales/invoices', (api) => {
    const result = saveSalesInvoice(api.db, api.body)
    api.audit('sales.invoice.create', 'sales_invoice', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/invoices/:id/post', (api) => {
    const result = postSalesInvoice(api.db, api.params.id)
    api.audit('sales.invoice.post', 'sales_invoice', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/invoices/:id/void', (api) => {
    const result = voidSalesInvoice(api.db, api.params.id)
    api.audit('sales.invoice.void', 'sales_invoice', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/sales/invoices/:id', (api) => {
    const result = deleteSalesInvoice(api.db, api.params.id)
    api.audit('sales.invoice.delete', 'sales_invoice', result.id, '')
    return result
  }],
  ['GET', '/sales/returns', (api) => listSalesReturns(api.db, listQuery(api))],
  ['GET', '/sales/returns/:id', (api) => getSalesReturn(api.db, api.params.id)],
  ['POST', '/sales/returns', (api) => {
    const result = saveSalesReturn(api.db, api.body)
    api.audit('sales.return.create', 'sales_return', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/returns/:id/post', (api) => {
    const result = postSalesReturn(api.db, api.params.id)
    api.audit('sales.return.post', 'sales_return', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/returns/:id/void', (api) => {
    const result = voidSalesReturn(api.db, api.params.id)
    api.audit('sales.return.void', 'sales_return', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/sales/returns/:id', (api) => {
    const result = deleteSalesReturn(api.db, api.params.id)
    api.audit('sales.return.delete', 'sales_return', result.id, '')
    return result
  }],
]
