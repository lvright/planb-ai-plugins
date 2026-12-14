/**
 * 回环 HTTP 路由器：把 /erp/api 前缀下的请求分发给各域路由模块。
 *
 * 每个域模块导出 routes = [[method, pathPattern, handler], ...]；
 * 处理器返回对象即 200 JSON，抛错即 400 文本错误。pathPattern 支持 :id 参数。
 * 写方法（POST/PUT/PATCH/DELETE）在进入处理器前统一按当前操作员做角色校验，
 * 无权限直接返回 403；GET 不设限，登录与会话类写接口不校验，账号与角色管理按系统设置权限校验。
 */
import { readBody, sendJson } from './helpers.js'
import { routes as accountingRoutes } from './routes-accounting.js'
import { routes as finopsRoutes } from './routes-finops.js'
import { routes as subcontractRoutes } from './routes-subcontracting.js'
import { routes as mrpRoutes } from './routes-mrp.js'
import { routes as supplyRoutes } from './routes-supply.js'
import { routes as authRoutes } from './routes-auth.js'
import { routes as systemRoutes } from './routes-system.js'
import { routes as organizationRoutes } from './routes-organizations.js'
import { routes as codeRuleRoutes } from './routes-code-rules.js'
import { routes as crudRoutes } from './routes-crud.js'
import { routes as mesRoutes } from './routes-mes.js'
import { routes as flowRoutes } from './routes-flow.js'
import { routes as traceRoutes } from './routes-trace.js'
import { routes as quotationRoutes } from './routes-quotation.js'
import { routes as salesContractRoutes } from './routes-sales-contract.js'
import { routes as requisitionRoutes } from './routes-requisition.js'
import { routes as priceRoutes } from './routes-prices.js'
import { routes as purchaseInquiryRoutes } from './routes-purchase-inquiry.js'
import { routes as approvalRoutes } from './routes-approvals.js'
import { routes as approvalFlowRoutes } from './routes-approval-flows.js'
import { routes as reportExtraRoutes } from './routes-reports.js'
import { routes as operationsReportRoutes } from './routes-report-operations.js'
import { routes as qualityDispositionRoutes } from './routes-quality-disposition.js'
import { routes as plmRoutes } from './routes-plm.js'
import { routes as engineeringChangeRoutes } from './routes-engineering.js'
import { routes as orderChangeRoutes } from './routes-order-changes.js'
import { routes as qmsRoutes } from './routes-qms.js'
import { routes as qualitySpcRoutes } from './routes-quality-spc.js'
import { routes as qualitySamplingRoutes } from './routes-quality-sampling.js'
import { routes as qualityTemplateRoutes } from './routes-quality-templates.js'
import { routes as salesDeliveryRoutes } from './routes-sales-deliveries.js'
import { routes as notificationRoutes } from './routes-notifications.js'
import { routes as rndProjectRoutes } from './routes-rnd-projects.js'
import { routes as docPolicyRoutes } from './routes-doc-policies.js'
import { routes as documentDetailRoutes } from './routes-document-detail.js'
import { routes as businessFinanceRoutes } from './routes-business-finance.js'

// 委外订单与 MRP 计划必须排在 supplyRoutes 之前：生产路由末尾的 /production/:id 会把 /production/subcontracts、
// /production/mrp-runs 等具名路径当成 BOM 查询
// 质量不良项模板是 /quality 下的具名路径，先于 supplyRoutes 注册，避免被生产路由末尾的兼容路由抢占
const routeModules = [authRoutes, systemRoutes, organizationRoutes, codeRuleRoutes, notificationRoutes, crudRoutes, accountingRoutes, finopsRoutes, subcontractRoutes, mrpRoutes, qualityTemplateRoutes, supplyRoutes, mesRoutes, flowRoutes, traceRoutes, quotationRoutes, salesContractRoutes, requisitionRoutes, priceRoutes, purchaseInquiryRoutes, approvalFlowRoutes, approvalRoutes, plmRoutes, engineeringChangeRoutes, qualityDispositionRoutes, qmsRoutes, qualitySpcRoutes, qualitySamplingRoutes, salesDeliveryRoutes, reportExtraRoutes, operationsReportRoutes, orderChangeRoutes, rndProjectRoutes, docPolicyRoutes, documentDetailRoutes, businessFinanceRoutes]

function compile(pattern) {
  const names = []
  const source = pattern.split('/').map((part) => {
    if (part.startsWith(':')) {
      names.push(part.slice(1))
      return '([^/]+)'
    }
    return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }).join('/')
  return { regex: new RegExp('^' + source + '$'), names }
}

const routes = []
for (const list of routeModules) {
  for (const item of Array.isArray(list) ? list : []) {
    if (!Array.isArray(item) || item.length < 3) continue
    const [method, pattern, handler] = item
    if (typeof handler !== 'function') continue
    routes.push({ method: String(method).toUpperCase(), pattern, handler, ...compile(String(pattern)) })
  }
}

function parseUrl(req) {
  const raw = req.url || '/'
  const index = raw.indexOf('?')
  const pathname = index >= 0 ? raw.slice(0, index) : raw
  const search = index >= 0 ? raw.slice(index + 1) : ''
  return { pathname: decodeURIComponent(pathname), query: new URLSearchParams(search) }
}

function matchRoute(method, pathname) {
  const relative = pathname.startsWith('/erp/api') ? pathname.slice('/erp/api'.length) || '/' : pathname
  for (const route of routes) {
    if (route.method !== method) continue
    const match = route.regex.exec(relative)
    if (!match) continue
    const params = {}
    for (let index = 0; index < route.names.length; index += 1) params[route.names[index]] = match[index + 1]
    return { route, params, relative }
  }
  return null
}

export function createApi(context) {
  const { store, ctx } = context
  return async (req, res) => {
    const method = String(req.method || 'GET').toUpperCase()
    const { pathname, query } = parseUrl(req)
    if (method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }
    const matched = matchRoute(method, pathname)
    if (!matched) {
      sendJson(res, 404, { ok: false, error: '接口不存在：' + method + ' ' + pathname })
      return
    }
    let body = {}
    if (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
      try {
        body = await readBody(req)
      } catch (error) {
        sendJson(res, 400, { ok: false, error: error && error.message ? error.message : String(error) })
        return
      }
    }
    const api = {
      req, res, method, path: pathname,
      query, body, params: matched.params,
      store, ctx, db: store.requireDb(),
      audit: (action, entity, entityId, detail) => store.audit(action, entity, entityId, detail),
    }
    const guard = store.checkPermission(method, matched.relative)
    if (!guard.allowed) {
      const label = guard.permission ? guard.permission.label : '该操作'
      try {
        store.audit('auth.denied', 'api', matched.relative, JSON.stringify({ method, path: pathname, role: store.currentUser().role }))
      } catch {
        // 审计写入失败不能覆盖 403 响应
      }
      sendJson(res, 403, { ok: false, error: '当前操作员无「' + label + '」权限' })
      return
    }
    try {
      const result = await matched.route.handler(api)
      if (res.headersSent) return
      sendJson(res, 200, result === undefined ? { ok: true } : { ok: true, ...result })
    } catch (error) {
      const message = error && error.message ? error.message : String(error)
      try { store.audit('api.error', 'api', pathname, message) } catch { /* 审计失败不覆盖原始错误 */ }
      sendJson(res, 400, { ok: false, error: message })
    }
  }
}
