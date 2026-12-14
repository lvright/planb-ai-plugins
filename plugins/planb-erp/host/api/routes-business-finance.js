/**
 * 业财一体路由：GET /business-finance/overview 返回按期间的业务单据与总账勾稽结果。
 *
 * 处理器只透传期间参数并返回服务层结果；期间缺省、格式校验与全部口径都在
 * services/business-finance.js，查询只读，不写审计与业务表。
 */
import { businessFinanceOverview } from '../services/business-finance.js'

export const routes = [
  ['GET', '/business-finance/overview', (api) => businessFinanceOverview(api.store, api.query)],
]
