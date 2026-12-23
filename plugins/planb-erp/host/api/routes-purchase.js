/**
 * 采购域路由：订单、入库、发票与退货。
 *
 * 处理器只做参数整理、调用服务与审计留痕，业务校验和事务都在 services/purchase.js。
 */
import { queryText } from './helpers.js'
import { orderPushSummaryOf } from '../services/flow.js'
import {
  closePurchaseOrder, confirmPurchaseOrder, deletePurchaseInbound, deletePurchaseInvoice,
  deletePurchaseOrder, deletePurchaseReturn, getPurchaseInbound, getPurchaseInvoice,
  getPurchaseOrder, getPurchaseReturn, listPurchaseInbounds, listPurchaseInvoices,
  listPurchaseOrders, listPurchaseReturns, postPurchaseInbound, postPurchaseInvoice,
  postPurchaseReturn, savePurchaseInbound, savePurchaseInvoice, savePurchaseOrder,
  savePurchaseReturn, voidPurchaseInbound, voidPurchaseInvoice, voidPurchaseReturn,
} from '../services/purchase.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    period: queryText(api.query, 'period'),
    supplierId: queryText(api.query, 'supplierId'),
    orderId: queryText(api.query, 'orderId'),
    warehouseId: queryText(api.query, 'warehouseId'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

export const routes = [
  ['GET', '/purchase/orders', (api) => {
    const result = listPurchaseOrders(api.db, listQuery(api))
    return { ...result, rows: (result.rows || []).map((row) => ({ ...row, ...orderPushSummaryOf(api.store, 'purchase_order', row) })) }
  }],
  ['GET', '/purchase/orders/:id', (api) => {
    const result = getPurchaseOrder(api.db, api.params.id)
    if (result && result.row) result.row = { ...result.row, ...orderPushSummaryOf(api.store, 'purchase_order', result.row) }
    return result
  }],
  ['POST', '/purchase/orders', (api) => {
    const result = savePurchaseOrder(api.db, api.body)
    api.audit(api.body && api.body.id ? 'purchase.order.update' : 'purchase.order.create', 'purchase_order', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/orders/:id/confirm', (api) => {
    const result = confirmPurchaseOrder(api.db, api.params.id)
    api.audit('purchase.order.confirm', 'purchase_order', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/orders/:id/close', (api) => {
    const result = closePurchaseOrder(api.db, api.params.id)
    api.audit('purchase.order.close', 'purchase_order', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/purchase/orders/:id', (api) => {
    const result = deletePurchaseOrder(api.db, api.params.id)
    api.audit('purchase.order.delete', 'purchase_order', result.id, '')
    return result
  }],
  ['GET', '/purchase/inbounds', (api) => listPurchaseInbounds(api.db, listQuery(api))],
  ['GET', '/purchase/inbounds/:id', (api) => getPurchaseInbound(api.db, api.params.id)],
  ['POST', '/purchase/inbounds', (api) => {
    const result = savePurchaseInbound(api.db, api.body)
    api.audit('purchase.inbound.create', 'purchase_inbound', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/inbounds/:id/post', (api) => {
    const result = postPurchaseInbound(api.db, api.params.id)
    api.audit('purchase.inbound.post', 'purchase_inbound', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/inbounds/:id/void', (api) => {
    const result = voidPurchaseInbound(api.db, api.params.id)
    api.audit('purchase.inbound.void', 'purchase_inbound', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/purchase/inbounds/:id', (api) => {
    const result = deletePurchaseInbound(api.db, api.params.id)
    api.audit('purchase.inbound.delete', 'purchase_inbound', result.id, '')
    return result
  }],
  ['GET', '/purchase/invoices', (api) => listPurchaseInvoices(api.db, listQuery(api))],
  ['GET', '/purchase/invoices/:id', (api) => getPurchaseInvoice(api.db, api.params.id)],
  ['POST', '/purchase/invoices', (api) => {
    const result = savePurchaseInvoice(api.db, api.body)
    api.audit('purchase.invoice.create', 'purchase_invoice', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/invoices/:id/post', (api) => {
    const result = postPurchaseInvoice(api.db, api.params.id)
    api.audit('purchase.invoice.post', 'purchase_invoice', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/invoices/:id/void', (api) => {
    const result = voidPurchaseInvoice(api.db, api.params.id)
    api.audit('purchase.invoice.void', 'purchase_invoice', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/purchase/invoices/:id', (api) => {
    const result = deletePurchaseInvoice(api.db, api.params.id)
    api.audit('purchase.invoice.delete', 'purchase_invoice', result.id, '')
    return result
  }],
  ['GET', '/purchase/returns', (api) => listPurchaseReturns(api.db, listQuery(api))],
  ['GET', '/purchase/returns/:id', (api) => getPurchaseReturn(api.db, api.params.id)],
  ['POST', '/purchase/returns', (api) => {
    const result = savePurchaseReturn(api.db, api.body)
    api.audit('purchase.return.create', 'purchase_return', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/returns/:id/post', (api) => {
    const result = postPurchaseReturn(api.db, api.params.id)
    api.audit('purchase.return.post', 'purchase_return', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/returns/:id/void', (api) => {
    const result = voidPurchaseReturn(api.db, api.params.id)
    api.audit('purchase.return.void', 'purchase_return', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/purchase/returns/:id', (api) => {
    const result = deletePurchaseReturn(api.db, api.params.id)
    api.audit('purchase.return.delete', 'purchase_return', result.id, '')
    return result
  }],
]
