/**
 * MRP 计划订单路由：/erp/api/production/mrp-runs 与 /erp/api/production/mrp-orders。
 *
 * 业务校验、状态机、单据生成与补偿都在 services/mrp.js，这里只整理查询参数并转交服务；
 * 写操作审计在服务层记录，便于直接调用服务（AI 工具、脚本）时同样留痕。
 */
import { queryText } from './helpers.js'
import {
  bulkReleaseMrpOrders, cancelMrpOrder, createMrpRun, listMrpOrders, listMrpRuns, releaseMrpOrder,
} from '../services/mrp.js'

function runListQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    sourceType: queryText(api.query, 'sourceType'),
    sourceId: queryText(api.query, 'sourceId'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function orderListQuery(api) {
  return {
    q: queryText(api.query, 'q'),
    runId: queryText(api.query, 'runId'),
    status: queryText(api.query, 'status'),
    type: queryText(api.query, 'type'),
    materialId: queryText(api.query, 'materialId'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

export const routes = [
  ['GET', '/production/mrp-runs', (api) => listMrpRuns(api.store, runListQuery(api))],
  ['POST', '/production/mrp-runs', (api) => createMrpRun(api.store, api.body)],
  ['GET', '/production/mrp-orders', (api) => listMrpOrders(api.store, orderListQuery(api))],
  ['POST', '/production/mrp-orders/bulk-release', (api) => bulkReleaseMrpOrders(api.store, api.body)],
  ['POST', '/production/mrp-orders/:id/release', (api) => releaseMrpOrder(api.store, api.params.id, api.body)],
  ['POST', '/production/mrp-orders/:id/cancel', (api) => cancelMrpOrder(api.store, api.params.id)],
]
