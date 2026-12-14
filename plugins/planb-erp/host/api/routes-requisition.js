/**
 * 采购申请单路由：/erp/api/purchase/requisitions。
 *
 * 处理器只整理参数、调用服务与审计留痕；审批状态机与转单事务都在 services/requisitions.js。
 */
import { queryText } from './helpers.js'
import {
  approvePurchaseRequisition, cancelPurchaseRequisition, convertPurchaseRequisition,
  createPurchaseRequisition, deletePurchaseRequisition, getPurchaseRequisition,
  listPurchaseRequisitions, rejectPurchaseRequisition, submitPurchaseRequisition,
  updatePurchaseRequisition,
} from '../services/requisitions.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    departmentId: queryText(api.query, 'departmentId'),
    applicant: queryText(api.query, 'applicant'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

export const routes = [
  ['GET', '/purchase/requisitions', (api) => listPurchaseRequisitions(api.db, listQuery(api))],
  ['GET', '/purchase/requisitions/:id', (api) => getPurchaseRequisition(api.db, api.params.id)],
  ['POST', '/purchase/requisitions', (api) => {
    const result = createPurchaseRequisition(api.db, api.body)
    api.audit('purchase.requisition.create', 'purchase_requisition', result.row.id, result.row.number)
    return result
  }],
  ['PUT', '/purchase/requisitions/:id', (api) => {
    const result = updatePurchaseRequisition(api.db, api.params.id, api.body)
    api.audit('purchase.requisition.update', 'purchase_requisition', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/purchase/requisitions/:id', (api) => {
    const result = deletePurchaseRequisition(api.db, api.params.id)
    api.audit('purchase.requisition.delete', 'purchase_requisition', result.id, '')
    return result
  }],
  ['POST', '/purchase/requisitions/:id/submit', (api) => {
    const result = submitPurchaseRequisition(api.db, api.params.id)
    api.audit('purchase.requisition.submit', 'purchase_requisition', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/requisitions/:id/approve', (api) => {
    const result = approvePurchaseRequisition(api.db, api.params.id, api.body)
    api.audit('purchase.requisition.approve', 'purchase_requisition', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/requisitions/:id/reject', (api) => {
    const result = rejectPurchaseRequisition(api.db, api.params.id, api.body)
    api.audit('purchase.requisition.reject', 'purchase_requisition', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/requisitions/:id/cancel', (api) => {
    const result = cancelPurchaseRequisition(api.db, api.params.id)
    api.audit('purchase.requisition.cancel', 'purchase_requisition', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/purchase/requisitions/:id/convert', (api) => {
    const result = convertPurchaseRequisition(api.db, api.params.id, api.body)
    api.audit('purchase.requisition.convert', 'purchase_requisition', api.params.id, result.order_number)
    return result
  }],
]
