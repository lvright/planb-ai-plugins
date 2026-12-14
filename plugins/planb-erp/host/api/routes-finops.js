/**
 * 财务运营路由：应收应付、固定资产、出纳、预算、税务、成本与工资。
 *
 * 处理器只做参数透传与响应组装，业务校验集中在 services 下各领域模块；
 * 抛出的中文错误由路由器统一转成 400 响应。
 */
import {
  accountStatement, agingReport, createPayable, createPayment, createReceipt, createReceivable,
  getPayable, getPayment, getReceipt, getReceivable, listPayables, listPayments, listReceipts,
  listReceivables, postPayment, postReceipt, voidPayment, voidReceipt,
} from '../services/arap.js'
import {
  assetSummary, createAsset, disposeAsset, getAsset, listAssets, listDepreciations,
  previewDepreciation, runDepreciation, updateAsset,
} from '../services/assets.js'
import {
  cashJournal, getReconciliation, importBankStatements, listBankStatements, listCashAccounts,
  reconcileStatement, saveReconciliation,
} from '../services/cash.js'
import { budgetExecution, deleteBudget, listBudgets, saveBudget } from '../services/budget.js'
import { createTaxInvoice, listTaxFilings, listTaxInvoices, payTaxFiling, saveTaxFiling, vatSummary } from '../services/tax.js'
import { calculateCost, costCollection, costSummary } from '../services/cost.js'
import { calculatePayroll, getPayrollPeriod, listPayrollPeriods, postPayroll } from '../services/payroll.js'

/** 收付款单据反审核后返回单据行与核销明细。 */
function withAllocations(detail) {
  return { ...detail.row, allocations: detail.allocations }
}

export const routes = [
  ['GET', '/ar/receivables', (api) => listReceivables(api.store, api.query)],
  ['GET', '/ar/receivables/:id', (api) => getReceivable(api.store, api.params.id)],
  ['POST', '/ar/receivables', (api) => {
    const detail = createReceivable(api.store, api.body)
    return { row: detail.row, customer: detail.customer }
  }],
  ['GET', '/ap/payables', (api) => listPayables(api.store, api.query)],
  ['GET', '/ap/payables/:id', (api) => getPayable(api.store, api.params.id)],
  ['POST', '/ap/payables', (api) => {
    const detail = createPayable(api.store, api.body)
    return { row: detail.row, supplier: detail.supplier }
  }],
  ['GET', '/ar/receipts', (api) => listReceipts(api.store, api.query)],
  ['GET', '/ar/receipts/:id', (api) => getReceipt(api.store, api.params.id)],
  ['POST', '/ar/receipts', (api) => {
    const detail = createReceipt(api.store, api.body)
    return { row: detail.row, allocations: detail.allocations }
  }],
  ['POST', '/ar/receipts/:id/post', (api) => postReceipt(api.store, api.params.id)],
  ['POST', '/ar/receipts/:id/void', (api) => ({ receipt: withAllocations(voidReceipt(api.store, api.params.id)) })],
  ['GET', '/ap/payments', (api) => listPayments(api.store, api.query)],
  ['GET', '/ap/payments/:id', (api) => getPayment(api.store, api.params.id)],
  ['POST', '/ap/payments', (api) => {
    const detail = createPayment(api.store, api.body)
    return { row: detail.row, allocations: detail.allocations }
  }],
  ['POST', '/ap/payments/:id/post', (api) => postPayment(api.store, api.params.id)],
  ['POST', '/ap/payments/:id/void', (api) => ({ payment: withAllocations(voidPayment(api.store, api.params.id)) })],
  ['GET', '/ar/aging', (api) => agingReport(api.store, api.query, 'ar')],
  ['GET', '/ap/aging', (api) => agingReport(api.store, api.query, 'ap')],
  ['GET', '/ar/statement', (api) => accountStatement(api.store, api.query, 'ar')],
  ['GET', '/ap/statement', (api) => accountStatement(api.store, api.query, 'ap')],

  ['GET', '/assets/assets', (api) => listAssets(api.store, api.query)],
  ['GET', '/assets/assets/:id', (api) => getAsset(api.store, api.params.id)],
  ['POST', '/assets/assets', (api) => ({ row: createAsset(api.store, api.body) })],
  ['PUT', '/assets/assets/:id', (api) => ({ row: updateAsset(api.store, api.params.id, api.body) })],
  ['POST', '/assets/assets/:id/dispose', (api) => disposeAsset(api.store, api.params.id, api.body)],
  ['GET', '/assets/depreciation/preview', (api) => previewDepreciation(api.store, api.query)],
  ['POST', '/assets/depreciation/run', (api) => runDepreciation(api.store, api.body)],
  ['GET', '/assets/depreciations', (api) => listDepreciations(api.store, api.query)],
  ['GET', '/assets/summary', (api) => assetSummary(api.store)],

  ['GET', '/cash/accounts', (api) => listCashAccounts(api.store, api.query)],
  ['GET', '/cash/journal', (api) => cashJournal(api.store, api.query)],
  ['GET', '/cash/bank-statements', (api) => listBankStatements(api.store, api.query)],
  ['POST', '/cash/bank-statements', (api) => importBankStatements(api.store, api.body)],
  ['POST', '/cash/bank-statements/:id/reconcile', (api) => reconcileStatement(api.store, api.params.id, api.body)],
  ['GET', '/cash/reconciliation', (api) => getReconciliation(api.store, api.query)],
  ['POST', '/cash/reconciliation', (api) => saveReconciliation(api.store, api.body)],

  ['GET', '/budget/budgets', (api) => listBudgets(api.store, api.query)],
  ['POST', '/budget/budgets', (api) => saveBudget(api.store, api.body)],
  ['DELETE', '/budget/budgets/:id', (api) => deleteBudget(api.store, api.params.id)],
  ['GET', '/budget/execution', (api) => budgetExecution(api.store, api.query)],

  ['GET', '/tax/invoices', (api) => listTaxInvoices(api.store, api.query)],
  ['POST', '/tax/invoices', (api) => createTaxInvoice(api.store, api.body)],
  ['GET', '/tax/vat-summary', (api) => vatSummary(api.store, api.query)],
  ['GET', '/tax/filings', (api) => listTaxFilings(api.store, api.query)],
  ['POST', '/tax/filings', (api) => saveTaxFiling(api.store, api.body)],
  ['POST', '/tax/filings/:id/pay', (api) => payTaxFiling(api.store, api.params.id, api.body)],

  ['GET', '/cost/summary', (api) => costSummary(api.store, api.query)],
  ['GET', '/cost/collection', (api) => costCollection(api.store, api.query)],
  ['POST', '/cost/calculate', (api) => calculateCost(api.store, api.body)],

  ['GET', '/payroll/periods', (api) => listPayrollPeriods(api.store, api.query)],
  ['GET', '/payroll/periods/:period', (api) => getPayrollPeriod(api.store, api.params.period)],
  ['POST', '/payroll/periods/:period/calculate', (api) => calculatePayroll(api.store, api.params.period)],
  ['POST', '/payroll/periods/:period/post', (api) => postPayroll(api.store, api.params.period, api.body)],
]
