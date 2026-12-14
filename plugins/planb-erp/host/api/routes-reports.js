/**
 * 报表扩展路由：收发存汇总与辅助核算余额表。
 *
 * 路由层只做查询参数采集，期间缺省、格式校验与汇总口径都在
 * services/report-extras.js；报表只读，不写审计与业务表。
 */
import { queryText } from './helpers.js'
import { auxiliaryBalances, inventorySummary } from '../services/report-extras.js'

export const routes = [
  ['GET', '/reports/inventory-summary', (api) => inventorySummary(api.store, {
    period: queryText(api.query, 'period'),
    warehouseId: queryText(api.query, 'warehouseId'),
    category: queryText(api.query, 'category'),
    q: queryText(api.query, 'q'),
  })],
  ['GET', '/reports/auxiliary-balances', (api) => auxiliaryBalances(api.store, {
    period: queryText(api.query, 'period'),
    dimension: queryText(api.query, 'dimension'),
    account: queryText(api.query, 'account'),
    q: queryText(api.query, 'q'),
  })],
]
