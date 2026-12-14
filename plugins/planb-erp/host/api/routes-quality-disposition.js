/**
 * 质量不良处置路由：处置单列表 / 详情 / 新建草稿 / 提交（报废联动库存出库）/ 作废，
 * 以及新建抽屉使用的可处置检验单候选。
 */
import {
  cancelQualityDisposition,
  getQualityDisposition,
  listPendingInspections,
  listQualityDispositions,
  postQualityDisposition,
  saveQualityDisposition,
} from '../services/quality-disposition.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  // 候选检验单路径必须排在 /:id 之前，避免被当作处置单 id
  ['GET', '/quality/dispositions/pending-inspections', (api) => listPendingInspections(api.store, queryOf(api,
    ['q', 'materialId', 'page', 'pageSize']))],
  ['GET', '/quality/dispositions', (api) => listQualityDispositions(api.store, queryOf(api,
    ['status', 'inspectionId', 'materialId', 'q', 'from', 'to', 'page', 'pageSize']))],
  ['GET', '/quality/dispositions/:id', (api) => getQualityDisposition(api.store, api.params.id)],
  ['POST', '/quality/dispositions', (api) => {
    const result = saveQualityDisposition(api.store, api.body)
    api.audit('quality.disposition.create', 'quality_disposition', String(result.row.id),
      result.row.number + ' 检验单 ' + result.row.inspection_number + '，' + result.row.disposition_label +
      ' ' + result.row.qty + (result.row.warehouse_name ? '，仓库 ' + result.row.warehouse_name : ''))
    return result
  }],
  ['POST', '/quality/dispositions/:id/post', (api) => {
    const result = postQualityDisposition(api.store, api.params.id)
    const stock = result.stock
    api.audit('quality.disposition.post', 'quality_disposition', String(result.row.id),
      result.row.number + ' ' + result.row.disposition_label + ' ' + result.row.qty +
      (stock ? '，库存出库 ' + stock.warehouse_name + ' 成本 ' + stock.amount : '，不移动库存') +
      '，检验单处置状态 ' + (result.inspection ? result.inspection.disposition_status_label : '—'))
    if (stock) {
      api.audit('inventory.quality_scrap', 'inventory_movement', String(result.row.id),
        result.row.number + ' 物料 ' + result.row.material_code + ' 出库 ' + stock.qty + '，成本 ' + stock.amount)
    }
    return result
  }],
  ['POST', '/quality/dispositions/:id/cancel', (api) => {
    const result = cancelQualityDisposition(api.store, api.params.id)
    api.audit('quality.disposition.cancel', 'quality_disposition', String(result.row.id), result.row.number)
    return result
  }],
]
