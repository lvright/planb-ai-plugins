/**
 * 质量看板、CAPA、8D 报告与供应商质量路由：CAPA 列表 / 详情 / 新建 / 修改 / 删除与状态流转，
 * CAPA 措施日志的查询 / 新增 / 完成 / 重新打开 / 删除；8D 报告按 D1-D8 分步保存并关闭，
 * 支持从已完成不合格检验单发起；按期间汇总的质量看板，以及供应商质量绩效报表。
 * 业务校验在 services/qms.js；CAPA 主记录的状态流转由路由写审计，
 * 措施日志的增删改由服务层写审计，路由只做参数收集与响应。
 */
import {
  buildQualityDashboard,
  buildSupplierQualityReport,
  cancelCapaRecord,
  completeCapaAction,
  createCapaAction,
  createCapaRecord,
  deleteCapaAction,
  deleteCapaRecord,
  getCapaRecord,
  listCapaActions,
  listCapaRecords,
  rejectCapaRecord,
  reopenCapaAction,
  startCapaRecord,
  submitCapaRecord,
  updateCapaRecord,
  verifyCapaRecord,
} from '../services/qms.js'
import {
  cancel8DReport, close8DReport, create8DReport, create8DFromInspection, get8DReport,
  list8DInspectionCandidates, list8DReports, reopen8DReport, save8DStep, update8DReport,
} from '../services/quality-8d.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  ['GET', '/quality/capa', (api) => listCapaRecords(api.store, queryOf(api,
    ['status', 'sourceType', 'q', 'overdue', 'page', 'pageSize']))],
  ['GET', '/quality/capa/:id', (api) => getCapaRecord(api.store, api.params.id)],
  ['POST', '/quality/capa', (api) => {
    const result = createCapaRecord(api.store, api.body)
    api.audit('quality.capa.create', 'capa_record', String(result.row.id),
      result.row.number + ' ' + result.row.title + '，来源 ' + (result.row.source_type_label || '无') +
      '，责任人 ' + result.row.owner)
    return result
  }],
  ['PUT', '/quality/capa/:id', (api) => {
    const result = updateCapaRecord(api.store, api.params.id, api.body)
    api.audit('quality.capa.update', 'capa_record', String(result.row.id),
      result.row.number + ' ' + result.row.title)
    return result
  }],
  ['DELETE', '/quality/capa/:id', (api) => {
    const result = deleteCapaRecord(api.store, api.params.id)
    api.audit('quality.capa.delete', 'capa_record', String(result.id),
      result.number + ' 删除待处理 CAPA')
    return result
  }],
  ['POST', '/quality/capa/:id/start', (api) => {
    const result = startCapaRecord(api.store, api.params.id)
    api.audit('quality.capa.start', 'capa_record', String(result.row.id),
      result.row.number + ' 开始处理，责任人 ' + result.row.owner)
    return result
  }],
  ['POST', '/quality/capa/:id/submit', (api) => {
    const result = submitCapaRecord(api.store, api.params.id)
    api.audit('quality.capa.submit', 'capa_record', String(result.row.id),
      result.row.number + ' 提交验证')
    return result
  }],
  ['POST', '/quality/capa/:id/verify', (api) => {
    const result = verifyCapaRecord(api.store, api.params.id, api.body)
    api.audit('quality.capa.verify', 'capa_record', String(result.row.id),
      result.row.number + ' 验证关闭，验证人 ' + result.row.verified_by +
      (result.row.verify_comment ? '，意见 ' + result.row.verify_comment : ''))
    return result
  }],
  ['POST', '/quality/capa/:id/reject', (api) => {
    const result = rejectCapaRecord(api.store, api.params.id, api.body)
    api.audit('quality.capa.reject', 'capa_record', String(result.row.id),
      result.row.number + ' 验证驳回：' + result.row.verify_comment)
    return result
  }],
  ['POST', '/quality/capa/:id/cancel', (api) => {
    const result = cancelCapaRecord(api.store, api.params.id)
    api.audit('quality.capa.cancel', 'capa_record', String(result.row.id), result.row.number + ' 作废')
    return result
  }],
  ['GET', '/quality/capa/:id/actions', (api) => listCapaActions(api.store, api.params.id)],
  ['POST', '/quality/capa/:id/actions', (api) => createCapaAction(api.store, api.params.id, api.body)],
  ['POST', '/quality/capa-actions/:id/complete', (api) => completeCapaAction(api.store, api.params.id)],
  ['POST', '/quality/capa-actions/:id/reopen', (api) => reopenCapaAction(api.store, api.params.id)],
  ['DELETE', '/quality/capa-actions/:id', (api) => deleteCapaAction(api.store, api.params.id)],
  ['GET', '/quality/8d', (api) => list8DReports(api.store, queryOf(api,
    ['status', 'severity', 'sourceType', 'q', 'overdue', 'page', 'pageSize']))],
  ['GET', '/quality/8d/inspection-candidates', (api) => list8DInspectionCandidates(api.store)],
  ['POST', '/quality/8d/from-inspection', (api) => {
    const result = create8DFromInspection(api.store, api.body)
    api.audit('quality.8d.create', 'quality_8d_report', String(result.row.id),
      result.row.number + ' 由检验单 ' + result.row.source_number + ' 发起')
    return result
  }],
  ['GET', '/quality/8d/:id', (api) => get8DReport(api.store, api.params.id)],
  ['POST', '/quality/8d', (api) => {
    const result = create8DReport(api.store, api.body)
    api.audit('quality.8d.create', 'quality_8d_report', String(result.row.id),
      result.row.number + ' ' + result.row.title)
    return result
  }],
  ['PUT', '/quality/8d/:id', (api) => {
    const result = update8DReport(api.store, api.params.id, api.body)
    api.audit('quality.8d.update', 'quality_8d_report', String(result.row.id),
      result.row.number + ' ' + result.row.title)
    return result
  }],
  ['POST', '/quality/8d/:id/steps/:phase', (api) => {
    const result = save8DStep(api.store, api.params.id, api.params.phase, api.body)
    api.audit('quality.8d.step', 'quality_8d_report', String(result.row.id),
      result.row.number + ' 保存步骤 ' + api.params.phase.toUpperCase())
    return result
  }],
  ['POST', '/quality/8d/:id/close', (api) => {
    const result = close8DReport(api.store, api.params.id, api.body)
    api.audit('quality.8d.close', 'quality_8d_report', String(result.row.id), result.row.number + ' 关闭 8D')
    return result
  }],
  ['POST', '/quality/8d/:id/reopen', (api) => {
    const result = reopen8DReport(api.store, api.params.id)
    api.audit('quality.8d.reopen', 'quality_8d_report', String(result.row.id), result.row.number + ' 重新打开 8D')
    return result
  }],
  ['POST', '/quality/8d/:id/cancel', (api) => {
    const result = cancel8DReport(api.store, api.params.id)
    api.audit('quality.8d.cancel', 'quality_8d_report', String(result.row.id), result.row.number + ' 作废 8D')
    return result
  }],
  ['GET', '/quality/dashboard', (api) => buildQualityDashboard(api.store, queryOf(api, ['period']))],
  ['GET', '/quality/supplier-quality', (api) => buildSupplierQualityReport(api.store, queryOf(api,
    ['period', 'from', 'to']))],
]
