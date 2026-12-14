/**
 * 订单流程路由：销售/采购订单链路查询与金蝶式下推。
 *
 * 处理器只收集查询参数、调用 services/flow.js 并审计下推动作；
 * 业务校验、草稿生成与 document_links 关联都在服务层完成，
 * 失败时以中文 Error 抛给界面，路由器统一转成 400。
 */
import { queryText } from './helpers.js'
import { flowOrderSummary, getFlowOrder, listFlowOrders, pushFlowOrder } from '../services/flow.js'
import { getPushPolicy } from '../services/push-policy.js'

export const routes = [
  ['GET', '/flow/push-policy', () => getPushPolicy()],
  ['GET', '/flow/orders', (api) => listFlowOrders(api.store, {
    type: queryText(api.query, 'type', 'sales'),
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
    period: queryText(api.query, 'period'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  })],
  ['GET', '/flow/summary', (api) => flowOrderSummary(api.store, queryText(api.query, 'type'))],
  ['GET', '/flow/orders/:type/:id', (api) => getFlowOrder(api.store, api.params.type, api.params.id)],
  ['POST', '/flow/orders/:type/:id/push', (api) => {
    const result = pushFlowOrder(api.store, api.params.type, api.params.id, api.body)
    const numbers = result.created.map((item) => item.number).join('、')
    const step = api.body && api.body.step ? String(api.body.step) : ''
    api.audit('flow.push', api.params.type + '_order', api.params.id,
      step + (numbers ? ' → ' + numbers : ''))
    return result
  }],
]
