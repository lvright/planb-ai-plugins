/**
 * MES 车间执行路由：看板、工单、扫码报工、排产、质量、计件工资、履约与车间基础资料。
 *
 * 处理器只做参数收集、审计留痕与响应封装；业务校验、库存/凭证与事务都在
 * ../services/mes.js 中完成，错误以中文 Error 抛给界面。
 */
import {
  mesCloseWorkOrder,
  mesCompleteWorkOrder,
  mesDashboard,
  mesDeleteProcessRoute,
  mesDeleteWorkCenter,
  mesDisposeQuality,
  mesFulfillment,
  mesMaster,
  mesOperationPasses,
  mesPauseWorkOrder,
  mesPayroll,
  mesQuality,
  mesReleaseWorkOrder,
  mesReports,
  mesResumeWorkOrder,
  mesSaveOperationPass,
  mesSaveProcessRoute,
  mesSaveReport,
  mesSaveShipment,
  mesSaveWorkOrder,
  mesSaveWorkCenter,
  mesSchedule,
  mesShipments,
  mesStartWorkOrder,
  mesWorkOrderDetail,
  mesWorkOrders,
} from '../services/mes.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  ['GET', '/mes/dashboard', (api) => mesDashboard(api.store, queryOf(api, ['period']))],

  ['GET', '/mes/work-orders', (api) => mesWorkOrders(api.store, queryOf(api,
    ['q', 'status', 'from', 'to', 'workshop', 'page', 'pageSize']))],
  ['GET', '/mes/work-orders/:id', (api) => mesWorkOrderDetail(api.store, api.params.id)],
  ['POST', '/mes/work-orders', (api) => {
    const result = mesSaveWorkOrder(api.store, api.body)
    api.audit('mes.work_order.create', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/mes/work-orders/:id/release', (api) => {
    const result = mesReleaseWorkOrder(api.store, api.params.id, api.body)
    api.audit('mes.work_order.release', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/mes/work-orders/:id/start', (api) => {
    const result = mesStartWorkOrder(api.store, api.params.id)
    api.audit('mes.work_order.start', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/mes/work-orders/:id/pause', (api) => {
    const result = mesPauseWorkOrder(api.store, api.params.id)
    api.audit('mes.work_order.pause', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/mes/work-orders/:id/resume', (api) => {
    const result = mesResumeWorkOrder(api.store, api.params.id)
    api.audit('mes.work_order.resume', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/mes/work-orders/:id/close', (api) => {
    const result = mesCloseWorkOrder(api.store, api.params.id)
    api.audit('mes.work_order.close', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/mes/work-orders/:id/complete', (api) => {
    const result = mesCompleteWorkOrder(api.store, api.params.id, api.body)
    api.audit('mes.work_order.complete', 'work_order', String(result.row.id),
      result.row.number + ' 完工金额 ' + result.completion.amount)
    return result
  }],

  ['GET', '/mes/reports', (api) => mesReports(api.store, queryOf(api,
    ['period', 'workOrderId', 'operatorId', 'from', 'to', 'q', 'page', 'pageSize']))],
  ['POST', '/mes/reports', (api) => {
    const result = mesSaveReport(api.store, api.body)
    api.audit('mes.report.create', 'mes_report', String(result.report.id),
      result.report.number + ' 良品 ' + result.report.good_qty + ' 不良 ' + result.report.defect_qty +
      ' 材料成本 ' + result.materialCost)
    return result
  }],

  // 报工过站：按工单当前工序登记过站数量，不良结果生成质量事件；列表供报工页签追溯
  ['GET', '/mes/passes', (api) => mesOperationPasses(api.store, queryOf(api,
    ['period', 'q', 'workOrderId', 'operationId', 'result', 'from', 'to', 'page', 'pageSize']))],
  ['POST', '/mes/passes', (api) => {
    const result = mesSaveOperationPass(api.store, api.body)
    const pass = result.pass || {}
    api.audit('mes.pass.create', 'mes_operation_pass', String(pass.id),
      (pass.work_order_number || '') + ' 工序 ' + (pass.operation_name || '') +
      ' 工位 ' + (pass.station || '') + ' 数量 ' + (pass.qty || 0) + ' 结果 ' + (pass.result_label || ''))
    return result
  }],

  ['GET', '/mes/schedule', (api) => mesSchedule(api.store, queryOf(api,
    ['from', 'to', 'period', 'workCenterId']))],

  ['GET', '/mes/quality', (api) => mesQuality(api.store, queryOf(api,
    ['period', 'disposition', 'q', 'page', 'pageSize']))],
  ['POST', '/mes/quality/:id/disposition', (api) => {
    const result = mesDisposeQuality(api.store, api.params.id, api.body)
    api.audit('mes.quality.disposition', 'mes_quality_event', String(result.row.id), result.row.disposition)
    return result
  }],

  ['GET', '/mes/payroll', (api) => mesPayroll(api.store, queryOf(api, ['period', 'q']))],

  ['GET', '/mes/fulfillment', (api) => mesFulfillment(api.store)],
  ['GET', '/mes/shipments', (api) => mesShipments(api.store, queryOf(api, ['period', 'q', 'page', 'pageSize']))],
  ['POST', '/mes/shipments', (api) => {
    const result = mesSaveShipment(api.store, api.body)
    api.audit('mes.shipment.create', 'mes_shipment', String(result.row.id), result.row.number)
    return result
  }],

  ['GET', '/mes/master', (api) => mesMaster(api.store)],
  ['POST', '/mes/work-centers', (api) => {
    const result = mesSaveWorkCenter(api.store, api.body)
    api.audit('mes.work_center.create', 'mes_work_center', String(result.row.id), result.row.code)
    return result
  }],
  ['PUT', '/mes/work-centers/:id', (api) => {
    const result = mesSaveWorkCenter(api.store, { ...api.body, id: api.params.id })
    api.audit('mes.work_center.update', 'mes_work_center', String(result.row.id), result.row.code)
    return result
  }],
  ['DELETE', '/mes/work-centers/:id', (api) => {
    const result = mesDeleteWorkCenter(api.store, api.params.id)
    api.audit('mes.work_center.delete', 'mes_work_center', String(result.id), '')
    return result
  }],
  ['POST', '/mes/process-routes', (api) => {
    const result = mesSaveProcessRoute(api.store, api.body)
    api.audit('mes.process_route.create', 'mes_process_route', String(result.row.id), result.row.code)
    return result
  }],
  ['PUT', '/mes/process-routes/:id', (api) => {
    const result = mesSaveProcessRoute(api.store, { ...api.body, id: api.params.id })
    api.audit('mes.process_route.update', 'mes_process_route', String(result.row.id), result.row.code)
    return result
  }],
  ['DELETE', '/mes/process-routes/:id', (api) => {
    const result = mesDeleteProcessRoute(api.store, api.params.id)
    api.audit('mes.process_route.delete', 'mes_process_route', String(result.id), '')
    return result
  }],
]
