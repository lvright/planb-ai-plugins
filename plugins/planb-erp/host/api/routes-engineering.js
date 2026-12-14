/**
 * 工程变更路由：/erp/api/engineering。
 *
 * 处理器只整理查询参数、取当前操作员并写审计；状态机、明细校验与版本应用
 * 都在 services/engineering-changes.js。写方法已由路由器按 business.write 拦截。
 */
import { queryText } from './helpers.js'
import {
  applyEngineeringChange, approveEngineeringChange, cancelEngineeringChange, createEngineeringChange,
  deleteEngineeringChange, ENGINEERING_META, getEngineeringChange, listEngineeringChanges,
  rejectEngineeringChange, saveEngineeringChange, submitEngineeringChange,
} from '../services/engineering-changes.js'

function listQuery(api) {
  return {
    status: queryText(api.query, 'status'),
    type: queryText(api.query, 'type'),
    materialId: queryText(api.query, 'materialId'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function actorOf(api) {
  return api.store.currentUser()
}

export const routes = [
  ['GET', '/engineering/meta', () => ENGINEERING_META],
  ['GET', '/engineering/changes', (api) => listEngineeringChanges(api.db, listQuery(api))],
  ['GET', '/engineering/changes/:id', (api) => getEngineeringChange(api.db, api.params.id)],
  ['POST', '/engineering/changes', (api) => {
    const result = createEngineeringChange(api.db, api.body, actorOf(api))
    api.audit('engineering.change.create', 'engineering_change', result.row.id, result.row.number + ' ' + result.row.title)
    return result
  }],
  ['PUT', '/engineering/changes/:id', (api) => {
    const result = saveEngineeringChange(api.db, api.params.id, api.body)
    api.audit('engineering.change.update', 'engineering_change', result.row.id, result.row.number + ' ' + result.row.title)
    return result
  }],
  ['DELETE', '/engineering/changes/:id', (api) => {
    const result = deleteEngineeringChange(api.db, api.params.id)
    api.audit('engineering.change.delete', 'engineering_change', result.id, result.number)
    return result
  }],
  ['POST', '/engineering/changes/:id/submit', (api) => {
    const result = submitEngineeringChange(api.db, api.params.id)
    api.audit('engineering.change.submit', 'engineering_change', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/engineering/changes/:id/approve', (api) => {
    const result = approveEngineeringChange(api.db, api.params.id, api.body, actorOf(api))
    api.audit('engineering.change.approve', 'engineering_change', result.row.id,
      result.row.number + ' 审批人 ' + result.row.reviewer + (result.row.review_comment ? '，意见 ' + result.row.review_comment : ''))
    return result
  }],
  ['POST', '/engineering/changes/:id/reject', (api) => {
    const result = rejectEngineeringChange(api.db, api.params.id, api.body, actorOf(api))
    api.audit('engineering.change.reject', 'engineering_change', result.row.id, result.row.number + ' 原因 ' + result.row.review_comment)
    return result
  }],
  ['POST', '/engineering/changes/:id/apply', (api) => {
    const result = applyEngineeringChange(api.db, api.params.id, api.body, actorOf(api))
    api.audit('engineering.change.apply', 'engineering_change', result.row.id,
      result.row.number + ' 生效 ' + result.row.effective_date +
      '，BOM ' + result.applied.boms + ' 项、图文档 ' + result.applied.documents + ' 项、物料 ' + result.applied.materials + ' 项')
    return result
  }],
  ['POST', '/engineering/changes/:id/cancel', (api) => {
    const result = cancelEngineeringChange(api.db, api.params.id, api.body)
    api.audit('engineering.change.cancel', 'engineering_change', result.row.id, result.row.number)
    return result
  }],
]
