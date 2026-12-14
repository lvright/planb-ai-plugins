/**
 * 委外订单路由：下达、发料、收货、关闭与作废。
 *
 * 业务校验、库存写入与成本凭证都在 subcontracting.js 中完成，
 * 这里只收集参数、写审计留痕并封装响应，写接口权限沿用 business.write。
 */
import {
  cancelSubcontractOrder,
  closeSubcontractOrder,
  deleteSubcontractOrder,
  getSubcontractOrder,
  issueSubcontractMaterials,
  listSubcontractOrders,
  receiveSubcontractOrder,
  releaseSubcontractOrder,
  saveSubcontractOrder,
} from '../services/subcontracting.js'

function queryOf(api, names) {
  const result = {}
  for (const name of names) {
    const value = api.query.get(name)
    if (value !== null && value !== undefined && value !== '') result[name] = value
  }
  return result
}

export const routes = [
  ['GET', '/production/subcontracts', (api) => listSubcontractOrders(api.store, queryOf(api,
    ['q', 'status', 'supplierId', 'from', 'to', 'page', 'pageSize']))],
  ['POST', '/production/subcontracts', (api) => {
    const result = saveSubcontractOrder(api.store, api.body)
    api.audit('subcontract.create', 'subcontract_order', String(result.row.id),
      result.row.number + ' 供应商 ' + (result.row.supplier_name || '') + '，加工费 ' + result.row.amount)
    return result
  }],
  ['GET', '/production/subcontracts/:id', (api) => getSubcontractOrder(api.store, api.params.id)],
  ['PUT', '/production/subcontracts/:id', (api) => {
    const result = saveSubcontractOrder(api.store, { ...api.body, id: api.params.id })
    api.audit('subcontract.update', 'subcontract_order', String(result.row.id),
      result.row.number + ' 数量 ' + result.row.qty + '，加工费 ' + result.row.amount)
    return result
  }],
  ['DELETE', '/production/subcontracts/:id', (api) => {
    const result = deleteSubcontractOrder(api.store, api.params.id)
    api.audit('subcontract.delete', 'subcontract_order', String(result.id), '删除委外订单草稿')
    return result
  }],
  ['POST', '/production/subcontracts/:id/release', (api) => {
    const result = releaseSubcontractOrder(api.store, api.params.id)
    api.audit('subcontract.release', 'subcontract_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/production/subcontracts/:id/issue', (api) => {
    const result = issueSubcontractMaterials(api.store, api.params.id, api.body)
    api.audit('subcontract.issue', 'subcontract_order', String(result.row.id),
      result.row.number + ' 发料 ' + result.issued.length + ' 行，金额 ' + result.amount)
    return result
  }],
  ['POST', '/production/subcontracts/:id/receive', (api) => {
    const result = receiveSubcontractOrder(api.store, api.params.id, api.body)
    const receipt = result.receipt
    api.audit('subcontract.receive', 'subcontract_order', String(result.row.id),
      result.row.number + ' 收货 ' + receipt.qty + '，入库成本 ' + receipt.amount +
      '（材料 ' + receipt.material_cost + '，加工费 ' + receipt.processing_cost + '）')
    return result
  }],
  ['POST', '/production/subcontracts/:id/close', (api) => {
    const result = closeSubcontractOrder(api.store, api.params.id)
    api.audit('subcontract.close', 'subcontract_order', String(result.row.id), result.row.number)
    return result
  }],
  ['POST', '/production/subcontracts/:id/cancel', (api) => {
    const result = cancelSubcontractOrder(api.store, api.params.id)
    api.audit('subcontract.cancel', 'subcontract_order', String(result.row.id), result.row.number)
    return result
  }],
]
