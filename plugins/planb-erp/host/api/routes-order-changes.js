/**
 * 订单变更路由：/erp/api/order-changes。
 *
 * 处理器只整理查询参数、取当前操作员并写审计；快照、状态机、应用事务与
 * 已关闭 / 已结账 / 已执行数量校验都在 services/order-changes.js。
 * 写方法由路由器按 business.write 权限统一拦截。
 */
import { queryText } from './helpers.js'
import {
  applyOrderChange, approveOrderChange, cancelOrderChange, createOrderChange, getOrderChange,
  listOrderChanges, ORDER_CHANGE_META, rejectOrderChange, submitOrderChange,
} from '../services/order-changes.js'

function listQuery(api) {
  return {
    orderType: queryText(api.query, 'orderType', queryText(api.query, 'order_type')),
    status: queryText(api.query, 'status'),
    orderId: queryText(api.query, 'orderId'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
    type: queryText(api.query, 'type'),
  }
}

function actorOf(api) {
  return api.store.currentUser()
}

function text(value) {
  return value === undefined || value === null ? '' : String(value)
}

function displayOf(result) {
  const row = result && result.row ? result.row : {}
  return text(row.number) + ' · ' + text(row.order_type_label) + ' ' + text(row.order_number)
}

export const routes = [
  ['GET', '/order-changes/meta', () => ORDER_CHANGE_META],
  ['GET', '/order-changes', (api) => {
    const query = listQuery(api)
    // 页面类型页签直接传 orderType，兼容 type 作为来源筛选
    return listOrderChanges(api.db, { ...query, orderType: query.type || query.orderType })
  }],
  ['GET', '/order-changes/:id', (api) => getOrderChange(api.db, api.params.id)],
  ['POST', '/order-changes', (api) => {
    const result = createOrderChange(api.db, api.body, actorOf(api))
    api.audit('order.change.create', 'order_change', result.row.id, displayOf(result) + ' · ' + result.row.title)
    return result
  }],
  ['POST', '/order-changes/:id/submit', (api) => {
    const result = submitOrderChange(api.db, api.params.id)
    api.audit('order.change.submit', 'order_change', result.row.id, displayOf(result))
    return result
  }],
  ['POST', '/order-changes/:id/approve', (api) => {
    const result = approveOrderChange(api.db, api.params.id, api.body, actorOf(api))
    api.audit('order.change.approve', 'order_change', result.row.id, displayOf(result) + ' 审批人 ' + result.row.approved_by +
      (result.row.reject_reason ? '，意见 ' + result.row.reject_reason : ''))
    return result
  }],
  ['POST', '/order-changes/:id/reject', (api) => {
    const result = rejectOrderChange(api.db, api.params.id, api.body, actorOf(api))
    api.audit('order.change.reject', 'order_change', result.row.id, displayOf(result) + ' 原因 ' + result.row.reject_reason)
    return result
  }],
  ['POST', '/order-changes/:id/apply', (api) => {
    const result = applyOrderChange(api.db, api.params.id)
    const applied = result.applied || {}
    api.audit('order.change.apply', 'order_change', result.row.id,
      displayOf(result) + '，明细更新 ' + (applied.lines_updated || 0) + ' 行、新增 ' + (applied.lines_added || 0) +
      ' 行、删除 ' + (applied.lines_removed || 0) + ' 行')
    return result
  }],
  ['POST', '/order-changes/:id/cancel', (api) => {
    const result = cancelOrderChange(api.db, api.params.id, api.body)
    api.audit('order.change.cancel', 'order_change', result.row.id, displayOf(result))
    return result
  }],
]
