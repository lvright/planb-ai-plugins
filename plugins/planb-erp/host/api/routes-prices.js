/**
 * 价格政策路由：/erp/api/sales/prices 与 /erp/api/purchase/prices。
 *
 * lookup 按单据日期返回生效价格，未命中时 price 为 null；新增与修改由服务层校验唯一性。
 */
import { queryText } from './helpers.js'
import {
  deletePurchasePrice, deleteSalesPrice, listPurchasePrices, listSalesPrices,
  lookupPurchasePrice, lookupSalesPrice, savePurchasePrice, saveSalesPrice,
} from '../services/pricing.js'

function listQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    customerId: queryText(api.query, 'customerId'),
    supplierId: queryText(api.query, 'supplierId'),
    materialId: queryText(api.query, 'materialId'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function lookupQuery(api) {
  return {
    customerId: queryText(api.query, 'customerId'),
    supplierId: queryText(api.query, 'supplierId'),
    materialId: queryText(api.query, 'materialId'),
    date: queryText(api.query, 'date'),
  }
}

export const routes = [
  ['GET', '/sales/prices/lookup', (api) => lookupSalesPrice(api.db, lookupQuery(api))],
  ['GET', '/sales/prices', (api) => listSalesPrices(api.db, listQuery(api))],
  ['POST', '/sales/prices', (api) => {
    const result = saveSalesPrice(api.db, api.body)
    api.audit(api.body && api.body.id ? 'sales.price.update' : 'sales.price.create', 'sales_price', result.row.id, result.row.partner_name)
    return result
  }],
  ['PUT', '/sales/prices/:id', (api) => {
    const result = saveSalesPrice(api.db, { ...api.body, id: api.params.id })
    api.audit('sales.price.update', 'sales_price', result.row.id, result.row.partner_name)
    return result
  }],
  ['DELETE', '/sales/prices/:id', (api) => {
    const result = deleteSalesPrice(api.db, api.params.id)
    api.audit('sales.price.delete', 'sales_price', result.id, '')
    return result
  }],
  ['GET', '/purchase/prices/lookup', (api) => lookupPurchasePrice(api.db, lookupQuery(api))],
  ['GET', '/purchase/prices', (api) => listPurchasePrices(api.db, listQuery(api))],
  ['POST', '/purchase/prices', (api) => {
    const result = savePurchasePrice(api.db, api.body)
    api.audit(api.body && api.body.id ? 'purchase.price.update' : 'purchase.price.create', 'purchase_price', result.row.id, result.row.partner_name)
    return result
  }],
  ['PUT', '/purchase/prices/:id', (api) => {
    const result = savePurchasePrice(api.db, { ...api.body, id: api.params.id })
    api.audit('purchase.price.update', 'purchase_price', result.row.id, result.row.partner_name)
    return result
  }],
  ['DELETE', '/purchase/prices/:id', (api) => {
    const result = deletePurchasePrice(api.db, api.params.id)
    api.audit('purchase.price.delete', 'purchase_price', result.id, '')
    return result
  }],
]
