/**
 * 销售合同路由：/erp/api/sales/contracts 与 /erp/api/sales/contract-execution。
 *
 * 处理器只整理参数、调用服务与审计留痕；校验、金额重算与状态流转都在 services/sales-contracts.js，
 * 合同执行与回款跟踪的只读汇总在 services/sales-contract-execution.js。
 */
import { queryText } from './helpers.js'
import {
  activateSalesContract, completeSalesContract, createSalesContract, deleteSalesContract,
  getSalesContract, listSalesContracts, terminateSalesContract, updateSalesContract,
} from '../services/sales-contracts.js'
import { getSalesContractExecution, listSalesContractExecution } from '../services/sales-contract-execution.js'

function listQuery(api) {
  return {
    status: queryText(api.query, 'status'),
    q: queryText(api.query, 'q'),
    customerId: queryText(api.query, 'customerId'),
    from: queryText(api.query, 'from'),
    to: queryText(api.query, 'to'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

function executionQuery(api) {
  return {
    period: queryText(api.query, 'period'),
    customerId: queryText(api.query, 'customerId'),
    status: queryText(api.query, 'status'),
    q: queryText(api.query, 'q'),
    page: queryText(api.query, 'page', '1'),
    pageSize: queryText(api.query, 'pageSize', '20'),
  }
}

export const routes = [
  ['GET', '/sales/contracts', (api) => listSalesContracts(api.db, listQuery(api))],
  // 合同执行与回款跟踪只读汇总：口径见 services/sales-contract-execution.js
  ['GET', '/sales/contract-execution', (api) => listSalesContractExecution(api.db, executionQuery(api))],
  ['GET', '/sales/contracts/:id/execution', (api) => getSalesContractExecution(api.db, api.params.id)],
  ['GET', '/sales/contracts/:id', (api) => getSalesContract(api.db, api.params.id)],
  ['POST', '/sales/contracts', (api) => {
    const result = createSalesContract(api.db, api.body)
    api.audit('sales.contract.create', 'sales_contract', result.row.id, result.row.number)
    return result
  }],
  ['PUT', '/sales/contracts/:id', (api) => {
    const result = updateSalesContract(api.db, api.params.id, api.body)
    api.audit('sales.contract.update', 'sales_contract', result.row.id, result.row.number)
    return result
  }],
  ['DELETE', '/sales/contracts/:id', (api) => {
    const result = deleteSalesContract(api.db, api.params.id)
    api.audit('sales.contract.delete', 'sales_contract', result.id, '')
    return result
  }],
  ['POST', '/sales/contracts/:id/activate', (api) => {
    const result = activateSalesContract(api.db, api.params.id)
    api.audit('sales.contract.activate', 'sales_contract', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/contracts/:id/complete', (api) => {
    const result = completeSalesContract(api.db, api.params.id)
    api.audit('sales.contract.complete', 'sales_contract', result.row.id, result.row.number)
    return result
  }],
  ['POST', '/sales/contracts/:id/terminate', (api) => {
    const result = terminateSalesContract(api.db, api.params.id, api.body && api.body.reason)
    api.audit('sales.contract.terminate', 'sales_contract', result.row.id, result.row.number + '：' + String(api.body && api.body.reason))
    return result
  }],
]
