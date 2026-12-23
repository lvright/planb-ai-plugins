/**
 * 生产与质量路由：BOM、生产工单、领料、倒冲领料、退料、补料、材料单据、完工入库、缺料分析与质检单。
 *
 * 业务校验与库存/凭证处理在 production.js、quality.js、shortage.js 中完成，
 * 这里只做参数收集、审计留痕与响应封装。
 */
import {
  backflushWorkOrder,
  bomTreeWithDocuments,
  closeWorkOrder,
  completeWorkOrder,
  deleteBom,
  getBom,
  getMaterialDoc,
  getWorkOrder,
  issueWorkOrder,
  listBoms,
  listMaterialDocs,
  listWorkOrders,
  listWorkOrderMaterialDocs,
  releaseWorkOrder,
  returnWorkOrderMaterials,
  saveBom,
  saveWorkOrder,
  supplementWorkOrderMaterials,
  workOrderOperationTemplate,
} from '../services/production.js'
import {
  attachBomWorkOrderRefs, compareBomVersions, listBomVersions, recordBomSaveSnapshot, rollbackBomVersion,
} from '../services/boms.js'
import { getWorkOrderCost, listWorkOrderCosts } from '../services/work-order-cost.js'
import { getInspectionReport } from '../services/quality-report.js'
import { analyzeShortage, listShortageSources } from '../services/shortage.js'
// 结构树由生产服务在 PLM 展开结果上回填用料图纸；反查仍直接用 PLM 的只读实现
import { bomWhereUsed } from '../services/plm.js'
import {
  completeQualityInspection,
  createInspectionFromSource,
  createInspectionsFromPurchaseOrder,
  createInspectionsFromWorkOrder,
  deleteQualityStandard,
  getInspectionResults,
  getQualityInspection,
  getQualityStandard,
  listQualityInspections,
  listQualityStandards,
  saveQualityInspection,
  saveQualityStandard,
} from '../services/quality.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

function loggerOf(api) {
  const logger = api.ctx && api.ctx.logger
  if (logger && typeof logger.warn === 'function') return logger
  return { warn: () => {}, info: () => {}, error: () => {} }
}

/** BOM 保存后的版本快照：失败只写日志，不能因为审计副本回滚业务保存。 */
function recordBomVersionAfterSave(api, bomId, input) {
  try {
    const result = recordBomSaveSnapshot(api.db, bomId, input)
    if (result && result.error) loggerOf(api).warn('ERP BOM 版本快照写入失败：' + result.error)
    return result
  } catch (error) {
    loggerOf(api).warn('ERP BOM 版本快照写入失败：' + String(error && error.message ? error.message : error))
    return null
  }
}

export const routes = [
  // asOf 为可选基准日（YYYY-MM-DD），缺省按今天计算生效状态；行上带 effective_status / effective_label
  ['GET', '/production/boms', (api) => {
    const result = listBoms(api.store, queryOf(api, ['q', 'status', 'page', 'pageSize', 'asOf']))
    // 列表行补生产工单引用数，页面据此隐藏被引用 BOM 的删除按钮；只追加字段，不改既有分页与生效字段
    attachBomWorkOrderRefs(api.db, result.rows)
    return result
  }],
  ['POST', '/production/boms', (api) => {
    const body = api.body && typeof api.body === 'object' ? api.body : {}
    let before = null
    if (body.id) {
      try { before = getBom(api.store, body.id) } catch { before = null }
    }
    const result = saveBom(api.store, body)
    api.audit('production.bom.save', 'bom', String(result.row.id), result.row.code)
    recordBomVersionAfterSave(api, result.row.id, { before, body, actor: api.store.currentUser() })
    return result
  }],
  // BOM 结构：多级展开与反查。where-used 必须排在 /production/boms/:id 之前，否则会被当成 BOM 编号；
  // asOf 为可选生效基准日（YYYY-MM-DD），缺省按今天在启用 BOM 中选生效且生效日期最新的一版
  ['GET', '/production/boms/where-used', (api) => bomWhereUsed(api.db, queryOf(api, ['materialId', 'bomId', 'multi', 'asOf']))],
  // 树节点除 PLM 的生效版本结构外，还带回用料行绑定的图纸与来源 BOM 版本
  ['GET', '/production/boms/:id/tree', (api) => bomTreeWithDocuments(api.db, api.params.id, queryOf(api, ['depth', 'asOf']))],

  // 版本历史只读：列表不含快照正文，对比按两条版本记录 ID 返回头字段与明细差异
  ['GET', '/production/boms/:id/versions', (api) => listBomVersions(api.store, api.params.id)],
  ['GET', '/production/boms/:id/versions/compare', (api) => {
    const query = queryOf(api, ['from', 'to'])
    return compareBomVersions(api.store, api.params.id, query.from, query.to)
  }],
  // 版本回滚：用历史快照覆盖当前 BOM 并追加一条回滚记录；必须排在 /production/boms/:id 之前
  ['POST', '/production/boms/:id/versions/:versionId/rollback', (api) => rollbackBomVersion(
    api.store, api.params.id, api.params.versionId, { actor: api.store.currentUser() },
  )],

  ['GET', '/production/boms/:id', (api) => {
    const result = getBom(api.store, api.params.id, queryOf(api, ['asOf']))
    // 详情行同样回工单引用数，与列表删除可见性保持同一口径
    if (result && result.row) attachBomWorkOrderRefs(api.db, [result.row])
    return result
  }],
  ['DELETE', '/production/boms/:id', (api) => {
    const result = deleteBom(api.store, api.params.id)
    api.audit('production.bom.delete', 'bom', String(result.id), '')
    return result
  }],

  ['GET', '/production/work-orders', (api) => listWorkOrders(api.store, queryOf(api,
    ['q', 'status', 'from', 'to', 'workshop', 'page', 'pageSize']))],
  ['POST', '/production/work-orders', (api) => {
    const result = saveWorkOrder(api.store, api.body)
    api.audit('production.work_order.create', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  // 排工模板：新建工单按成品当前启用工艺路线带入工序；必须排在 /production/work-orders/:id 之前，
  // 否则 operation-template 会被当成工单 id。
  ['GET', '/production/work-orders/operation-template', (api) => workOrderOperationTemplate(api.db,
    queryOf(api, ['materialId']).materialId)],
  ['GET', '/production/work-orders/:id', (api) => getWorkOrder(api.store, api.params.id)],
  ['POST', '/production/work-orders/:id/release', (api) => {
    const result = releaseWorkOrder(api.store, api.params.id, api.body)
    api.audit('production.work_order.release', 'work_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/production/work-orders/:id/issue', (api) => {
    const result = issueWorkOrder(api.store, api.params.id, api.body)
    api.audit('production.work_order.issue', 'work_order', String(result.row.id),
      result.row.number + ' 领料金额 ' + result.amount +
      (result.material_doc_number ? '，材料单据 ' + result.material_doc_number : ''))
    return result
  }],
  // 倒冲领料：服务层按 BOM 未领数量一次性出库；审计记录倒冲行数、金额与凭证号，便于追溯重复记账
  ['POST', '/production/work-orders/:id/backflush', (api) => {
    const result = backflushWorkOrder(api.store, api.params.id, api.body)
    api.audit('production.work_order.backflush', 'work_order', String(result.row.id),
      result.row.number + ' 倒冲领料 ' + result.line_count + ' 行，金额 ' + result.amount +
      (result.voucher_number ? '，凭证 ' + result.voucher_number : '') +
      (result.material_doc_number ? '，材料单据 ' + result.material_doc_number : '') +
      (api.body && api.body.remark ? '，备注 ' + api.body.remark : ''))
    return result
  }],
  ['POST', '/production/work-orders/:id/return', (api) => {
    const result = returnWorkOrderMaterials(api.store, api.params.id, api.body)
    api.audit('production.work_order.return', 'work_order', String(result.row.id),
      result.row.number + ' 退料金额 ' + result.amount +
      (result.material_doc_number ? '，材料单据 ' + result.material_doc_number : '') +
      (api.body && api.body.remark ? '，备注 ' + api.body.remark : ''))
    return result
  }],
  ['POST', '/production/work-orders/:id/supplement', (api) => {
    const result = supplementWorkOrderMaterials(api.store, api.params.id, api.body)
    api.audit('production.work_order.supplement', 'work_order', String(result.row.id),
      result.row.number + ' 补料 ' + result.supplemented.length + ' 行，金额 ' + result.amount +
      (result.material_doc_number ? '，材料单据 ' + result.material_doc_number : '') +
      (api.body && api.body.remark ? '，备注 ' + api.body.remark : ''))
    return result
  }],
  ['POST', '/production/work-orders/:id/complete', (api) => {
    const result = completeWorkOrder(api.store, api.params.id, api.body)
    api.audit('production.work_order.complete', 'work_order', String(result.row.id),
      result.row.number + ' 完工金额 ' + result.completion.amount)
    return result
  }],
  ['POST', '/production/work-orders/:id/close', (api) => {
    const result = closeWorkOrder(api.store, api.params.id)
    api.audit('production.work_order.close', 'work_order', String(result.row.id), result.row.number)
    return result
  }],

  // 工单成本只读归集：材料取库存流水净额，人工与制造费用按本期工单工时占比分摊。
  ['GET', '/production/work-order-costs', (api) => listWorkOrderCosts(api.store, queryOf(api,
    ['period', 'status', 'q', 'page', 'pageSize']))],
  ['GET', '/production/work-orders/:id/cost', (api) => getWorkOrderCost(api.store, api.params.id)],
  // 工单下的领料/补料/退料/倒冲单据：只读，按日期正序，带类型计数与合计
  ['GET', '/production/work-orders/:id/material-docs', (api) => listWorkOrderMaterialDocs(api.store, api.params.id)],

  // 材料单据只读查询：列表支持类型/日期区间/工单/关键字/分页，详情带明细、库存流水与凭证。
  // 必须排在生产路由末尾的 /production/:id 兼容路由之前，否则会被当成 BOM 数值 id 查询。
  ['GET', '/production/material-docs', (api) => listMaterialDocs(api.store, queryOf(api,
    ['type', 'from', 'to', 'workOrderId', 'q', 'page', 'pageSize']))],
  ['GET', '/production/material-docs/:id', (api) => getMaterialDoc(api.store, api.params.id)],

  ['GET', '/production/shortage-sources', (api) => listShortageSources(api.store, queryOf(api, ['type', 'q', 'limit']))],
  ['POST', '/production/shortage-analysis', (api) => {
    const result = analyzeShortage(api.store, api.body)
    const count = api.body && Array.isArray(api.body.ids) ? api.body.ids.length : 0
    api.audit('production.shortage.analyze', 'shortage_analysis', api.body && api.body.type ? String(api.body.type) : '',
      count + ' 张单据，缺口物料 ' + result.summary.shortage_materials)
    return result
  }],

  ['GET', '/quality/standards', (api) => listQualityStandards(api.store, queryOf(api,
    ['q', 'type', 'status', 'materialId', 'page', 'pageSize']))],
  ['GET', '/quality/standards/:id', (api) => getQualityStandard(api.store, api.params.id)],
  ['POST', '/quality/standards', (api) => {
    const result = saveQualityStandard(api.store, api.body)
    api.audit('quality.standard.create', 'quality_standard', String(result.row.id), result.row.code + ' ' + result.row.name)
    return result
  }],
  ['PUT', '/quality/standards/:id', (api) => {
    const result = saveQualityStandard(api.store, { ...api.body, id: api.params.id })
    api.audit('quality.standard.update', 'quality_standard', String(result.row.id), result.row.code + ' ' + result.row.name)
    return result
  }],
  ['DELETE', '/quality/standards/:id', (api) => {
    const result = deleteQualityStandard(api.store, api.params.id)
    api.audit('quality.standard.delete', 'quality_standard', String(result.id), '')
    return result
  }],

  // 报检：由采购入库或生产工单生成 IQC/FQC 草稿，来源单号与回写状态写入审计
  ['POST', '/quality/inspections/from-source', (api) => {
    const result = createInspectionFromSource(api.store, api.body)
    const source = result.source
    api.audit('quality.inspection.from_source', 'quality_inspection', String(result.row.id),
      result.row.number + ' 来源 ' + (source ? source.source_type_label + ' ' + source.source_number : '手工') +
      '，来源检验状态 ' + (source ? source.inspection_status : 'none'))
    return result
  }],

  // 采购订单下推来料检验：按订单行批量或单行生成草稿，默认待检数量取订单行数量，
  // 自动匹配启用标准；采购订单没有检验状态列，只记录来源不回写
  ['POST', '/quality/inspections/from-purchase-order', (api) => {
    const result = createInspectionsFromPurchaseOrder(api.store, api.body)
    api.audit('quality.inspection.from_purchase_order', 'purchase_order', String(result.order.id),
      result.order.number + ' 生成 ' + result.count + ' 张' + (result.type_label || '检验单') +
      '，合计待检数量 ' + result.total_qty + '，单号 ' + result.numbers.join('、'))
    return result
  }],

  // 生产订单下推生产检验：支持多张工单批量与单张生成，类型覆盖过程 / 成品 / 首件 / 巡检，
  // 生成后把工单检验状态置为待检，完成检验时按结论回写
  ['POST', '/quality/inspections/from-work-order', (api) => {
    const result = createInspectionsFromWorkOrder(api.store, api.body)
    const orderNumbers = Array.isArray(result.work_orders) ? result.work_orders.map((row) => row.number) : []
    api.audit('quality.inspection.from_work_order', 'work_order',
      (Array.isArray(result.work_orders) ? result.work_orders.map((row) => String(row.id)).join(',') : ''),
      orderNumbers.join('、') + ' 生成 ' + result.count + ' 张' + (result.type_label || '检验单') +
      '，合计待检数量 ' + result.total_qty + '，单号 ' + result.numbers.join('、'))
    return result
  }],

  ['GET', '/quality/inspections', (api) => listQualityInspections(api.store, queryOf(api,
    ['q', 'type', 'status', 'result', 'from', 'to', 'sourceType', 'sourceId', 'page', 'pageSize']))],
  ['GET', '/quality/inspections/:id', (api) => getQualityInspection(api.store, api.params.id)],
  // 检验项结果快照：与检验单详情分接口查询，供详情抽屉与打印场景复用
  ['GET', '/quality/inspections/:id/results', (api) => getInspectionResults(api.store, api.params.id)],
  ['POST', '/quality/inspections', (api) => {
    const result = saveQualityInspection(api.store, api.body)
    api.audit('quality.inspection.create', 'quality_inspection', String(result.row.id), result.row.number)
    return result
  }],
  ['PUT', '/quality/inspections/:id', (api) => {
    const result = saveQualityInspection(api.store, { ...api.body, id: api.params.id })
    api.audit('quality.inspection.update', 'quality_inspection', String(result.row.id), result.row.number)
    return result
  }],
  ['GET', '/quality/inspections/:id/report', (api) => getInspectionReport(api.store, api.params.id)],
  ['POST', '/quality/inspections/:id/complete', (api) => {
    const result = completeQualityInspection(api.store, api.params.id, api.body)
    const source = result.source
    api.audit('quality.inspection.complete', 'quality_inspection', String(result.row.id),
      result.row.number + (source ? '，来源 ' + source.source_number + ' 检验状态回写 ' + source.inspection_status : ''))
    if (source) {
      api.audit('quality.inspection.source_sync', source.source_type, String(source.source_id),
        source.source_number + ' 检验状态 ' + source.inspection_status + '，检验单 ' + result.row.number)
    }
    return result
  }],

  // 兼容按 BOM 数值 id 直接查询的写法；必须放在所有具名生产路由之后。
  ['GET', '/production/:id', (api) => getBom(api.store, api.params.id)],
]
