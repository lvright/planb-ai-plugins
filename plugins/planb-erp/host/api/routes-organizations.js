/**
 * 组织与合并报表路由：/erp/api/organizations 与 /erp/api/reports/consolidated。
 *
 * 组织切换会更换当前账套连接，返回最新的 bootstrap，让界面一次性拿到新组织的公司、
 * 期间、币别与统计；合并报表按组织逐个只读汇总。
 */
import { consolidatedReport } from '../services/consolidated.js'
import { queryText } from './helpers.js'
import { buildBootstrap } from './routes-system.js'

export const routes = [
  ['GET', '/organizations', (api) => api.store.organizationSummary()],
  ['GET', '/organizations/:id', (api) => {
    const summary = api.store.organizationSummary()
    const organization = summary.organizations.find((item) => String(item.id) === String(api.params.id))
    if (!organization) throw new Error('组织不存在：' + api.params.id)
    return { currentId: summary.currentId, organization }
  }],
  ['POST', '/organizations', (api) => {
    const organization = api.store.createOrganization(api.body || {})
    return { organization, ...api.store.organizationSummary() }
  }],
  ['PUT', '/organizations/:id', (api) => {
    const organization = api.store.updateOrganization(api.params.id, api.body || {})
    return { organization, currentId: api.store.currentOrganizationId() }
  }],
  ['POST', '/organizations/:id/switch', (api) => {
    const result = api.store.switchOrganization(api.params.id)
    return {
      changed: result.changed,
      currentId: result.currentId,
      organization: result.organization,
      bootstrap: buildBootstrap(api.store),
    }
  }],
  ['GET', '/reports/consolidated', (api) => consolidatedReport(api.store, queryText(api.query, 'period'))],
]
