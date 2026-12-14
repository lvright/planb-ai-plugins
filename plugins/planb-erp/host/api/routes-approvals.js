/**
 * 审批中心路由：/erp/api/approvals。
 *
 * 处理器只整理查询参数、取当前操作员并写审计；状态机、审批角色与职责分离校验
 * 都在 services/approvals.js。写方法已由路由器按 business.write 拦截，
 * 审批动作在此基础上再做角色校验。
 */
import { queryText } from './helpers.js'
import { llmOf } from '../services/approval-flows.js'
import {
  approveApprovalRequest, cancelApprovalRequest, createApprovalRequest, getApproval,
  latestApprovalsOf, listApprovals, rejectApprovalRequest,
} from '../services/approvals.js'

function listQuery(api) {
  return {
    status: queryText(api.query, 'status'),
    docType: queryText(api.query, 'docType'),
    q: queryText(api.query, 'q'),
    // 待我审批：只返回当前操作员是当前节点审批人的待办，顶栏待办数量同口径
    assigned: queryText(api.query, 'assigned'),
    actor: api.store.currentUser(),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function actorOf(api) {
  return api.store.currentUser()
}

export const routes = [
  ['GET', '/approvals', (api) => listApprovals(api.db, listQuery(api))],
  // 必须排在 /approvals/:id 之前：单据最新审批申请供工程变更页按 docId / docIds 查询
  ['GET', '/approvals/latest', (api) => latestApprovalsOf(api.db, {
    docType: queryText(api.query, 'docType'),
    docId: queryText(api.query, 'docId'),
    docIds: queryText(api.query, 'docIds'),
  })],
  ['GET', '/approvals/:id', (api) => getApproval(api.db, api.params.id)],
  // 创建审批申请要异步调用宿主模型做智能预审：把 api.ctx 上的模型服务传进 service，
  // 模型不可用或失败时 service 回退规则预审，不阻塞提交。
  ['POST', '/approvals', async (api) => {
    const result = await createApprovalRequest(api.db, api.body, actorOf(api), { llm: llmOf(api.ctx) })
    const precheck = result.row && result.row.ai_precheck ? result.row.ai_precheck : null
    const precheckText = precheck ? '；预审 ' + precheck.status + '（' + (precheck.label || '') + '）' : ''
    api.audit('approval.create', 'approval_request', result.row.id,
      result.row.number + ' ' + result.row.doc_type_label + ' ' + result.row.doc_number + precheckText)
    return result
  }],
  ['POST', '/approvals/:id/approve', (api) => {
    const result = approveApprovalRequest(api.db, api.params.id, api.body, actorOf(api))
    api.audit('approval.approve', 'approval_request', result.row.id, result.row.number + ' ' + result.row.doc_type_label + ' ' + result.row.doc_number)
    return result
  }],
  ['POST', '/approvals/:id/reject', (api) => {
    const result = rejectApprovalRequest(api.db, api.params.id, api.body, actorOf(api))
    api.audit('approval.reject', 'approval_request', result.row.id, result.row.number + ' ' + result.row.decision_comment)
    return result
  }],
  ['POST', '/approvals/:id/cancel', (api) => {
    const result = cancelApprovalRequest(api.db, api.params.id, api.body, actorOf(api))
    api.audit('approval.cancel', 'approval_request', result.row.id, result.row.number)
    return result
  }],
]
