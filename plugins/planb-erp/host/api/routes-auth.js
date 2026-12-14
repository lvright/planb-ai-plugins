/**
 * 认证与账户路由：/erp/api/auth/*。
 *
 * 登录、登出、个人会话与改密接口不校验权限；账号、角色矩阵与员工账户关联按系统设置权限校验，
 * 由路由器统一返回 403。密码只以哈希形式落库，响应里不含 password_hash / password_salt。
 */
import { PERMISSIONS } from '../db/store.js'
import {
  changePasswordOf, deleteAccountOf, employeeAccountsOf, legacyActiveUsersOf, linkEmployeeAccountOf,
  listAccountsOf, loginMetaOf, loginOf, logoutOf, meOf, resetPasswordOf, roleMatrixOf, saveAccountOf,
  unlinkEmployeeAccountOf,
} from '../services/auth.js'
import { queryText } from './helpers.js'

export const routes = [
  // 未登录也允许读取登录页元数据：当前组织、组织列表与启用账号（不含密码等敏感字段）
  ['GET', '/auth/login-meta', (api) => loginMetaOf(api.store)],
  ['POST', '/auth/login', (api) => loginOf(api.store, api.body)],
  ['POST', '/auth/logout', (api) => logoutOf(api.store, api.body)],
  ['GET', '/auth/me', (api) => meOf(api.store)],
  ['POST', '/auth/change-password', (api) => changePasswordOf(api.store, api.body)],
  // 兼容旧客户端：活跃操作员列表（新界面不再提供免密切换）
  ['GET', '/auth/users', (api) => legacyActiveUsersOf(api.store)],
  ['GET', '/auth/roles', (api) => ({ rows: roleMatrixOf(api.store, PERMISSIONS) })],
  ['GET', '/auth/accounts', (api) => listAccountsOf(api.store, {
    q: queryText(api.query, 'q'),
    status: queryText(api.query, 'status'),
  })],
  ['POST', '/auth/accounts', (api) => saveAccountOf(api.store, api.body)],
  ['PUT', '/auth/accounts/:id', (api) => saveAccountOf(api.store, { ...(api.body || {}), id: api.params.id })],
  ['POST', '/auth/accounts/:id/reset-password', (api) => resetPasswordOf(api.store, api.params.id, api.body)],
  ['DELETE', '/auth/accounts/:id', (api) => deleteAccountOf(api.store, api.params.id)],
  // 员工与账户的一对一关联：员工页显示与维护关联账户
  ['GET', '/auth/employee-accounts', (api) => employeeAccountsOf(api.store)],
  ['POST', '/auth/employee-accounts', (api) => linkEmployeeAccountOf(api.store, api.body)],
  ['DELETE', '/auth/employee-accounts/:employeeId', (api) => unlinkEmployeeAccountOf(api.store, api.params.employeeId)],
]
