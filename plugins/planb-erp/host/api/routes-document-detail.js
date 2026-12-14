/**
 * 单据详情路由：审批流抽屉与联查抽屉按单据类型 + 主键读取完整表头与明细。
 *
 * 只读接口，权限与 GET 其他业务接口一致（不设写权限校验）。
 */
import { queryText } from './helpers.js'
import { documentDetail } from '../services/document-detail.js'

export const routes = [
  ['GET', '/documents/detail', (api) => documentDetail(api.store, queryText(api.query, 'type'), queryText(api.query, 'id'))],
]
