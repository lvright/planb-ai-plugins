/**
 * 审批流程路由：/erp/api/approval-flows。
 *
 * GET 返回流程列表与角色 / 用户选项，PUT 保存单类单据流程，POST .../reset 恢复内置默认；
 * 节点、角色、阈值与启用条件的校验都在 services/approval-flows.js。
 * 写方法由路由器按 system.manage 拦截，只有系统管理员可以修改流程配置。
 */
import {
  getApprovalFlow, listApprovalFlows, resetApprovalFlow, updateApprovalFlow,
} from '../services/approval-flows.js'

function auditDetail(flow) {
  return JSON.stringify({
    enabled: flow.enabled,
    require_approval: flow.require_approval,
    nodes: flow.nodes.map((node) => ({ label: node.label, role: node.role, user_id: node.user_id })),
    ai_precheck: flow.ai_precheck,
    ai_amount_threshold: flow.ai_amount_threshold,
    notify_roles: flow.notify_roles,
  })
}

export const routes = [
  ['GET', '/approval-flows', (api) => listApprovalFlows(api.db)],
  ['GET', '/approval-flows/:docType', (api) => getApprovalFlow(api.db, api.params.docType)],
  ['PUT', '/approval-flows/:docType', (api) => {
    const result = updateApprovalFlow(api.db, api.params.docType, api.body || {})
    api.audit('approval_flow.update', 'approval_flow', result.flow.doc_type, auditDetail(result.flow))
    return result
  }],
  ['POST', '/approval-flows/:docType/reset', (api) => {
    const result = resetApprovalFlow(api.db, api.params.docType)
    api.audit('approval_flow.reset', 'approval_flow', result.flow.doc_type, '恢复内置默认流程')
    return result
  }],
]
