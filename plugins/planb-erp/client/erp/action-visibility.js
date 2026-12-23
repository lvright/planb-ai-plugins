/**
 * 单据动作可见性统一判断：状态、权限、期间结账、审批与补充条件集中在这里，页面只声明规则。
 *
 * 约定：状态 / 期间 / 权限 / 审批不满足时直接不渲染按钮，不再用 disabled + 提示代替；
 * 只读动作（查看、打印、导出、查看审批、联查）不经过本判断，始终保留。
 */
import { useCallback } from 'react'
import { useErp } from './hooks.js'

export const ACTION_PERMISSIONS = {
  business: 'business.write',
  cash: 'finance.cash',
  accounting: 'accounting.write',
  system: 'system.manage',
}

const APPROVAL_LAUNCHABLE = ['none', 'rejected', 'cancelled']

/** 当前角色是否拥有指定权限；权限未注入时按无权限处理，避免无权限按钮闪现。 */
export function usePermission(permission) {
  const { can } = useErp()
  return typeof can === 'function' ? Boolean(can(permission)) : false
}

/**
 * 纯规则判断，便于单测与宿主 / 页面口径对照。
 * rule: { statuses, notStatuses, permission, period=false, approval, when }
 * context: { row, can, closed, approvalRequired, approvalPending, approvalStatus, ...extra }
 */
export function actionVisible(ruleInput, context = {}) {
  const rule = ruleInput || {}
  const row = context.row || {}
  const status = String(row.status === undefined || row.status === null ? (context.status || '') : row.status)
  if (Array.isArray(rule.statuses) && !rule.statuses.map(String).includes(status)) return false
  if (Array.isArray(rule.notStatuses) && rule.notStatuses.map(String).includes(status)) return false
  if (rule.period !== false && context.closed) return false
  const permission = rule.permission === undefined ? ACTION_PERMISSIONS.business : rule.permission
  if (permission) {
    if (typeof context.can !== 'function' || !context.can(permission)) return false
  }
  if (rule.approval) {
    const approvalStatus = String(context.approvalStatus || row.approval_status || 'none')
    const approvalRequired = context.approvalRequired === true || rule.approvalRequired === true
    const approvalPending = context.approvalPending === true || rule.approvalPending === true
    if (rule.approval === 'passed' && approvalRequired && approvalStatus !== 'approved') return false
    if (rule.approval === 'not_pending' && (approvalStatus === 'pending' || approvalPending)) return false
    if (rule.approval === 'launchable' && !APPROVAL_LAUNCHABLE.includes(approvalStatus)) return false
    if (rule.approval === 'pending' && approvalStatus !== 'pending') return false
  }
  if (typeof rule.when === 'function' && !rule.when(row, context)) return false
  return true
}

/**
 * 页面统一入口：
 *   const { allow, canWrite, canPermission } = useActionGate({ closedOf: (row) => guard.isClosed(row.period) || guard.currentClosed })
 *   if (allow({ statuses: ['draft'] }, row)) items.push({ key: 'edit', ... })
 * 默认权限为 business.write；财务 / 出纳页面可传 permission 或逐条覆盖。
 */
export function useActionGate(defaults = {}) {
  const { can } = useErp()
  const {
    permission = ACTION_PERMISSIONS.business,
    closedOf,
    approvalRequired = false,
  } = defaults || {}
  const canPermission = useCallback((key) => (typeof can === 'function' ? Boolean(can(key)) : false), [can])
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const allow = useCallback((rule, row, extra = {}) => {
    const closed = extra.closed !== undefined
      ? Boolean(extra.closed)
      : (typeof closedOf === 'function' ? Boolean(closedOf(row)) : false)
    const merged = { ...(rule || {}) }
    if (merged.permission === undefined) merged.permission = permission
    return actionVisible(merged, { can: canPermission, row, closed, approvalRequired, ...extra })
  }, [canPermission, permission, closedOf, approvalRequired])
  return { allow, canPermission, canWrite }
}
