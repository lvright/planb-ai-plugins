/**
 * 运营分析路由：审批效率与发货物流运营分析的只读查询。
 *
 * 路由层只采集期间 / 日期区间参数，缺省期间、格式校验与汇总口径都在
 * services/report-operations.js；报表只读，不写审计与业务表。
 */
import { queryText } from './helpers.js'
import { buildOperationsReport } from '../services/report-operations.js'

export const routes = [
  ['GET', '/reports/operations', (api) => buildOperationsReport(api.store, {
    period: queryText(api.query, 'period'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
  })],
]
