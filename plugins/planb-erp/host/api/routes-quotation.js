/**
 * 销售报价单路由：/erp/api/sales/quotations。
 *
 * 处理器只整理参数、调用服务与审计留痕；校验、金额重算与转单事务都在 services/quotations.js。
 */
import { queryText } from './helpers.js'
import {
  cancelSalesQuotation, confirmSalesQuotation, convertSalesQuotation, createSalesQuotation,
  deleteSalesQuotation, getSalesQuotation, listSalesQuotations, updateSalesQuotation,
} from '../services/quotations.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    customerId: queryText(api.query, 'customerId'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

export const routes = [
  ['GET', '/sales/quotations', (api) => listSalesQuotations(api.db, listQuery(api))],
  ['GET', '/sales/quotations/:id', (api) => getSalesQuotation(api.db, api.params.id)],
  ['POST', '/sales/quotations', (api) => {
    const result = createSalesQuotation(api.db, api.body)
    api.audit('sales.quotation.create', 'sales_quotation', result.row.id, result.row.number)
    return result
  }],
  ['PUT', '/sales/quotations/:id', (api) => {
    const result = updateSalesQuotation(api.db, api.params.id, api.body)
    api.audit('sales.quotation.update', 'sales_quotation', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/sales/quotations/:id', (api) => {
    const result = deleteSalesQuotation(api.db, api.params.id)
    api.audit('sales.quotation.delete', 'sales_quotation', result.id, '')
    return result
  }],
  ['POST', '/sales/quotations/:id/confirm', (api) => {
    const result = confirmSalesQuotation(api.db, api.params.id)
    api.audit('sales.quotation.confirm', 'sales_quotation', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/quotations/:id/cancel', (api) => {
    const result = cancelSalesQuotation(api.db, api.params.id)
    api.audit('sales.quotation.cancel', 'sales_quotation', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/quotations/:id/convert', (api) => {
    const result = convertSalesQuotation(api.db, api.params.id, api.body)
    api.audit('sales.quotation.convert', 'sales_quotation', api.params.id, result.order_number)
    return result
  }],
]
