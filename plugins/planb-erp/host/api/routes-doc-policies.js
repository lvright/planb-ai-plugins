/**
 * 单据来源管控路由：/erp/api/doc-policies。
 *
 * 设置查询与保存、新建时上游选单候选都走这里；保存只允许系统管理员，
 * 权限由路由器按 /doc-policies 映射到 system.manage 校验。
 */
import { queryText } from './helpers.js'
import { docSourcePolicy, saveDocSourcePolicy, upstreamCandidates } from '../services/doc-policy.js'

export const routes = [
  ['GET', '/doc-policies', (api) => docSourcePolicy(api.db)],
  ['PUT', '/doc-policies', (api) => {
    const result = saveDocSourcePolicy(api.db, api.body || {}, api.store.currentUser())
    const summary = result.policy.types.map((item) => item.label + '=' + item.mode_label).join('，')
    api.audit('doc_source_policy.update', 'doc_source_policy', 'global', summary)
    return result
  }],
  ['GET', '/doc-policies/upstream', (api) => upstreamCandidates(api.db, queryText(api.query, 'type'), {
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  })],
]
