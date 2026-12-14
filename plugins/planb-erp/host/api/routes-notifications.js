/**
 * 站内消息路由：/erp/api/notifications。
 *
 * 读接口按当前操作员过滤（指定用户消息 + 本角色广播）；写接口只提供标记本人消息已读，
 * 路由层不校验业务写权限（个人消息状态，不涉及业务数据），非法参数由服务抛中文错误返回 400。
 */
import { queryText } from './helpers.js'
import {
  listNotifications, markAllNotificationsRead, markNotificationRead, unreadNotifications,
} from '../services/notifications.js'

function actorOf(api) {
  return api.store.currentUser()
}

export const routes = [
  ['GET', '/notifications', (api) => listNotifications(api.db, {
    actor: actorOf(api),
    unread: queryText(api.query, 'unread'),
    type: queryText(api.query, 'type'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  })],
  ['GET', '/notifications/unread-count', (api) => unreadNotifications(api.db, actorOf(api))],
  ['POST', '/notifications/read-all', (api) => markAllNotificationsRead(api.db, actorOf(api))],
  ['POST', '/notifications/:id/read', (api) => markNotificationRead(api.db, actorOf(api), api.params.id)],
]
