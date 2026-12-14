/**
 * 采购询价路由：/erp/api/purchase/inquiries。
 *
 * 处理器只整理参数、注入默认采购员、调用服务与审计留痕；
 * 状态机、报价覆盖、比价与转采购订单事务都在 services/purchase-inquiries.js。
 */
import { queryText } from './helpers.js'
import {
  cancelPurchaseInquiry, comparePurchaseInquiry, convertPurchaseInquiry, createPurchaseInquiry,
  deletePurchaseInquiry, getPurchaseInquiry, listPurchaseInquiries, savePurchaseInquiryQuotes,
  selectPurchaseInquirySupplier, sendPurchaseInquiry, updatePurchaseInquiry,
} from '../services/purchase-inquiries.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

/** 新建与修改未填采购员时默认取当前操作员，避免草稿没有经办人。 */
function bodyWithBuyer(api) {
  const body = api.body && typeof api.body === 'object' ? api.body : {}
  if (String(body.buyer === undefined || body.buyer === null ? '' : body.buyer).trim()) return body
  const user = api.store.currentUser()
  return { ...body, buyer: user.display_name || user.username || '系统' }
}

export const routes = [
  ['GET', '/purchase/inquiries', (api) => listPurchaseInquiries(api.db, listQuery(api))],
  ['GET', '/purchase/inquiries/:id', (api) => getPurchaseInquiry(api.db, api.params.id)],
  ['POST', '/purchase/inquiries', (api) => {
    const result = createPurchaseInquiry(api.db, bodyWithBuyer(api))
    api.audit('purchase.inquiry.create', 'purchase_inquiry', result.row.id, result.row.number)
    return result
  }],
  ['PUT', '/purchase/inquiries/:id', (api) => {
    const result = updatePurchaseInquiry(api.db, api.params.id, bodyWithBuyer(api))
    api.audit('purchase.inquiry.update', 'purchase_inquiry', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/purchase/inquiries/:id', (api) => {
    const result = deletePurchaseInquiry(api.db, api.params.id)
    api.audit('purchase.inquiry.delete', 'purchase_inquiry', result.id, '')
    return result
  }],
  ['POST', '/purchase/inquiries/:id/send', (api) => {
    const result = sendPurchaseInquiry(api.db, api.params.id)
    api.audit('purchase.inquiry.send', 'purchase_inquiry', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/inquiries/:id/quotes', (api) => {
    const result = savePurchaseInquiryQuotes(api.db, api.params.id, api.body)
    api.audit('purchase.inquiry.quote', 'purchase_inquiry', result.row.id, JSON.stringify({ supplier_id: api.body && api.body.supplier_id }))
    return result
  }],
  ['POST', '/purchase/inquiries/:id/compare', (api) => comparePurchaseInquiry(api.db, api.params.id)],
  ['POST', '/purchase/inquiries/:id/select', (api) => {
    const result = selectPurchaseInquirySupplier(api.db, api.params.id, api.body)
    api.audit('purchase.inquiry.select', 'purchase_inquiry', result.row.id, JSON.stringify({ supplier_id: api.body && api.body.supplier_id }))
    return result
  }],
  ['POST', '/purchase/inquiries/:id/convert', (api) => {
    const result = convertPurchaseInquiry(api.db, api.params.id, api.body)
    api.audit('purchase.inquiry.convert', 'purchase_inquiry', api.params.id, result.order_number)
    return result
  }],
  ['POST', '/purchase/inquiries/:id/cancel', (api) => {
    const result = cancelPurchaseInquiry(api.db, api.params.id)
    api.audit('purchase.inquiry.cancel', 'purchase_inquiry', result.row.id, result.row.number)
    return result
  }],
]
