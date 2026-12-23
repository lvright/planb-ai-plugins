/**
 * 页面注册表：把导航路由 id 映射到页面组件。
 *
 * 基础资料页面共用 EntityPage 配置驱动；其他页面由各自模块导出默认组件。
 * 新增页面前先加导航项，再在这里登记。
 */
import React from 'react'

import DashboardPage from './dashboard.jsx'

import VoucherEntryPage from './finance/voucher-entry.jsx'
import VouchersPage from './finance/vouchers.jsx'
import VoucherAuditPage from './finance/voucher-audit.jsx'
import AccountsPage from './finance/accounts.jsx'
import OpeningBalancesPage from './finance/opening-balances.jsx'
import GeneralLedgerPage from './finance/general-ledger.jsx'
import DetailLedgerPage from './finance/detail-ledger.jsx'
import TrialBalancePage from './finance/trial-balance.jsx'
import ClosingPage from './finance/closing.jsx'
import PeriodClosePage from './finance/period-close.jsx'
import BalanceSheetPage from './finance/balance-sheet.jsx'
import IncomeStatementPage from './finance/income-statement.jsx'
import CashFlowPage from './finance/cash-flow.jsx'
import FinancialAnalysisPage from './finance/financial-analysis.jsx'
import BusinessFinancePage from './finance/business-finance.jsx'

import ReceivablesPage from './finops/receivables.jsx'
import ReceiptsPage from './finops/receipts.jsx'
import ArAgingPage from './finops/ar-aging.jsx'
import ArStatementPage from './finops/ar-statement.jsx'
import PayablesPage from './finops/payables.jsx'
import PaymentsPage from './finops/payments.jsx'
import ApAgingPage from './finops/ap-aging.jsx'
import ApStatementPage from './finops/ap-statement.jsx'
import AssetsPage from './finops/assets.jsx'
import DepreciationPage from './finops/depreciation.jsx'
import AssetReportPage from './finops/asset-report.jsx'
import CashJournalPage from './finops/cash-journal.jsx'
import BankJournalPage from './finops/bank-journal.jsx'
import BankStatementsPage from './finops/bank-statements.jsx'
import ReconciliationPage from './finops/reconciliation.jsx'
import BudgetsPage from './finops/budgets.jsx'
import BudgetExecutionPage from './finops/budget-execution.jsx'
import CostAccountingPage from './finops/cost-accounting.jsx'
import CostReportPage from './finops/cost-report.jsx'
import TaxInvoicesPage from './finops/tax-invoices.jsx'
import VatFilingPage from './finops/vat-filing.jsx'
import TaxReportPage from './finops/tax-report.jsx'
import PayrollPage from './finops/payroll.jsx'

import SalesQuotationsPage from './supply/sales-quotations.jsx'
import SalesContractsPage from './supply/sales-contracts.jsx'
import SalesContractExecutionPage from './supply/sales-contract-execution.jsx'
import SalesOrdersPage from './supply/sales-orders.jsx'
import SalesDeliveriesPage from './supply/sales-deliveries.jsx'
import SalesOutboundsPage from './supply/sales-outbounds.jsx'
import SalesInvoicesPage from './supply/sales-invoices.jsx'
import SalesReturnsPage from './supply/sales-returns.jsx'
import PurchaseRequisitionsPage from './supply/purchase-requisitions.jsx'
import PurchaseInquiriesPage from './supply/purchase-inquiries.jsx'
import PurchaseOrdersPage from './supply/purchase-orders.jsx'
import PurchaseInboundsPage from './supply/purchase-inbounds.jsx'
import PurchaseInvoicesPage from './supply/purchase-invoices.jsx'
import PurchaseReturnsPage from './supply/purchase-returns.jsx'
import InventoryStockPage from './supply/inventory-stock.jsx'
import WarehousePlanningPage from './supply/warehouse-planning.jsx'
import InventoryReservationsPage from './supply/inventory-reservations.jsx'
import InventoryBillsPage from './supply/inventory-bills.jsx'
import InventoryTransfersPage from './supply/inventory-transfers.jsx'
import InventoryChecksPage from './supply/inventory-checks.jsx'
import InventoryWarningsPage from './supply/inventory-warnings.jsx'
import InventoryMovementsPage from './supply/inventory-movements.jsx'
import InventoryAgingPage from './supply/inventory-aging.jsx'
import InventorySerialsPage from './supply/inventory-serials.jsx'
import InventoryValuationPage from './supply/inventory-valuation.jsx'
import OrderFlowPage from './supply/order-flow.jsx'
import ProcessGuidePage from './supply/process-guide.jsx'
import BarcodeTracePage from './supply/barcode-trace.jsx'

import BomsPage from './production/boms.jsx'
import RndProjectsPage from './production/rnd-projects.jsx'
import RndProjectTemplatesPage from './production/rnd-project-templates.jsx'
import QualityDefectTemplatesPage from './production/quality-defect-templates.jsx'
import PlmDocumentsPage from './production/plm-documents.jsx'
import EngineeringChangesPage from './production/engineering-changes.jsx'
import ProcessFlowsPage from './basedata/process-flows.jsx'
import WorkCentersPage from './production/work-centers.jsx'
import WorkOrdersPage from './production/work-orders.jsx'
import WorkOrderCostsPage from './production/work-order-costs.jsx'
import ShortageAnalysisPage from './production/shortage-analysis.jsx'
import MrpOrdersPage from './production/mrp-orders.jsx'
import OrderChangesPage from './production/order-changes.jsx'
import MaterialDocsPage from './production/material-docs.jsx'
import SubcontractsPage from './production/subcontracts.jsx'
import InspectionsPage from './production/inspections.jsx'
import QualityDashboardPage from './production/quality-dashboard.jsx'
import SupplierQualityPage from './production/supplier-quality.jsx'
import QualitySpcPage from './production/quality-spc.jsx'
import QualityDispositionsPage from './production/quality-dispositions.jsx'
import QualityStandardsPage from './production/quality-standards.jsx'
import SamplingPlansPage from './production/sampling-plans.jsx'
import CapaPage from './production/capa.jsx'
import EightDReportsPage from './production/eight-d.jsx'

import MesDashboardPage from './mes/dashboard.jsx'
import MesOrdersPage from './mes/orders.jsx'
import MesReportPage from './mes/report.jsx'
import MesSchedulePage from './mes/schedule.jsx'
import MesQualityPage from './mes/quality.jsx'
import MesPayrollPage from './mes/payroll.jsx'
import MesFulfillmentPage from './mes/fulfillment.jsx'
import MesMasterPage from './mes/master.jsx'

import ReportCenterPage from './reports/report-center.jsx'
import SalesAnalysisPage from './reports/sales-analysis.jsx'
import PurchaseAnalysisPage from './reports/purchase-analysis.jsx'
import InventoryAnalysisPage from './reports/inventory-analysis.jsx'
import InventorySummaryPage from './reports/inventory-summary.jsx'
import AuxiliaryBalancesPage from './reports/auxiliary-balances.jsx'
import ProductionAnalysisPage from './reports/production-analysis.jsx'
import ProfitAnalysisPage from './reports/profit-analysis.jsx'
import ConsolidatedPage from './reports/consolidated.jsx'
import CashAnalysisPage from './reports/cash-analysis.jsx'
import OperationsAnalysisPage from './reports/operations-analysis.jsx'

import OrganizationsPage from './system/organizations.jsx'
import CodeRulesPage from './system/code-rules.jsx'
import CompanyPage from './system/company.jsx'
import PrintSettingsPage from './system/print-settings.jsx'
import PeriodsPage from './system/periods.jsx'
import SystemUsersPage from './system/users.jsx'
import StoragePage from './system/storage.jsx'
import BackupPage from './system/backup.jsx'
import AuditLogsPage from './system/audit-logs.jsx'
import ApprovalsPage from './system/approvals.jsx'
import ApprovalFlowsPage from './system/approval-flows.jsx'
import DocPoliciesPage from './system/doc-policies.jsx'
import NotificationsPage from './system/notifications.jsx'
import DemoDataPage from './system/demo-data.jsx'
import EntityPage from './basedata/entity-page.jsx'
import EmployeesPage from './basedata/employees.jsx'
import UnitsPage from './basedata/units.jsx'
import PricePoliciesPage from './basedata/price-policies.jsx'
import { ENTITY_PAGES } from './basedata/configs.js'

function inventoryIn() { return <InventoryBillsPage fixedType="other_in" /> }
function inventoryOut() { return <InventoryBillsPage fixedType="other_out" /> }

export const PAGE_COMPONENTS = {
  dashboard: DashboardPage,

  'voucher-entry': VoucherEntryPage,
  vouchers: VouchersPage,
  'voucher-audit': VoucherAuditPage,
  accounts: AccountsPage,
  'opening-balances': OpeningBalancesPage,
  'general-ledger': GeneralLedgerPage,
  'detail-ledger': DetailLedgerPage,
  'trial-balance': TrialBalancePage,
  closing: ClosingPage,
  'period-close': PeriodClosePage,
  'balance-sheet': BalanceSheetPage,
  'income-statement': IncomeStatementPage,
  'cash-flow': CashFlowPage,
  'financial-analysis': FinancialAnalysisPage,
  'business-finance': BusinessFinancePage,

  receivables: ReceivablesPage,
  receipts: ReceiptsPage,
  'ar-aging': ArAgingPage,
  'ar-statement': ArStatementPage,
  payables: PayablesPage,
  payments: PaymentsPage,
  'ap-aging': ApAgingPage,
  'ap-statement': ApStatementPage,
  assets: AssetsPage,
  depreciation: DepreciationPage,
  'asset-report': AssetReportPage,
  'cash-journal': CashJournalPage,
  'bank-journal': BankJournalPage,
  'bank-statements': BankStatementsPage,
  reconciliation: ReconciliationPage,
  budgets: BudgetsPage,
  'budget-execution': BudgetExecutionPage,
  'cost-accounting': CostAccountingPage,
  'cost-report': CostReportPage,
  'tax-invoices': TaxInvoicesPage,
  'vat-filing': VatFilingPage,
  'tax-report': TaxReportPage,
  payroll: PayrollPage,

  'sales-quotations': SalesQuotationsPage,
  'sales-contracts': SalesContractsPage,
  'sales-contract-execution': SalesContractExecutionPage,
  'sales-orders': SalesOrdersPage,
  'sales-deliveries': SalesDeliveriesPage,
  'sales-outbounds': SalesOutboundsPage,
  'sales-invoices': SalesInvoicesPage,
  'sales-returns': SalesReturnsPage,
  'purchase-requisitions': PurchaseRequisitionsPage,
  'purchase-inquiries': PurchaseInquiriesPage,
  'purchase-orders': PurchaseOrdersPage,
  'purchase-inbounds': PurchaseInboundsPage,
  'purchase-invoices': PurchaseInvoicesPage,
  'purchase-returns': PurchaseReturnsPage,
  'inventory-stock': InventoryStockPage,
  'inventory-planning': WarehousePlanningPage,
  'inventory-reservations': InventoryReservationsPage,
  'inventory-in': inventoryIn,
  'inventory-out': inventoryOut,
  'inventory-transfers': InventoryTransfersPage,
  'inventory-checks': InventoryChecksPage,
  'inventory-warnings': InventoryWarningsPage,
  'inventory-movements': InventoryMovementsPage,
  'inventory-aging': InventoryAgingPage,
  'inventory-serials': InventorySerialsPage,
  'inventory-valuation': InventoryValuationPage,
  'process-guide': ProcessGuidePage,
  'order-flow': OrderFlowPage,
  'barcode-trace': BarcodeTracePage,

  boms: BomsPage,
  'rnd-projects': RndProjectsPage,
  'rnd-project-templates': RndProjectTemplatesPage,
  'quality-defect-templates': QualityDefectTemplatesPage,
  'plm-documents': PlmDocumentsPage,
  'engineering-changes': EngineeringChangesPage,
  'process-flows': ProcessFlowsPage,
  // 兼容生产菜单时代的旧路由与旧页签
  'process-routes': ProcessFlowsPage,
  'work-orders': WorkOrdersPage,
  'work-order-costs': WorkOrderCostsPage,
  'shortage-analysis': ShortageAnalysisPage,
  'mrp-orders': MrpOrdersPage,
  'order-changes': OrderChangesPage,
  'material-docs': MaterialDocsPage,
  subcontracts: SubcontractsPage,
  'quality-dashboard': QualityDashboardPage,
  inspections: InspectionsPage,
  'supplier-quality': SupplierQualityPage,
  'quality-spc': QualitySpcPage,
  'quality-dispositions': QualityDispositionsPage,
  'quality-standards': QualityStandardsPage,
  'quality-sampling': SamplingPlansPage,
  capa: CapaPage,
  'quality-8d': EightDReportsPage,

  'mes-dashboard': MesDashboardPage,
  'mes-orders': MesOrdersPage,
  'mes-report': MesReportPage,
  'mes-schedule': MesSchedulePage,
  'mes-quality': MesQualityPage,
  'mes-payroll': MesPayrollPage,
  'mes-fulfillment': MesFulfillmentPage,
  // 车间基础拆分为基础资料「车间基础」（工作中心）与生产「工艺路线」；
  // mes-master 保留兼容，旧路由与 MES 看板空状态直达工作中心维护。
  'work-centers': WorkCentersPage,
  'mes-master': MesMasterPage,

  'report-center': ReportCenterPage,
  'sales-analysis': SalesAnalysisPage,
  'purchase-analysis': PurchaseAnalysisPage,
  'inventory-analysis': InventoryAnalysisPage,
  'inventory-summary': InventorySummaryPage,
  'production-analysis': ProductionAnalysisPage,
  'profit-analysis': ProfitAnalysisPage,
  'cash-analysis': CashAnalysisPage,
  'operations-analysis': OperationsAnalysisPage,
  'auxiliary-balances': AuxiliaryBalancesPage,
  consolidated: ConsolidatedPage,

  organizations: OrganizationsPage,
  company: CompanyPage,
  'print-settings': PrintSettingsPage,
  periods: PeriodsPage,
  'code-rules': CodeRulesPage,
  'system-users': SystemUsersPage,
  storage: StoragePage,
  backup: BackupPage,
  'audit-logs': AuditLogsPage,
  'approval-flows': ApprovalFlowsPage,
  'doc-policies': DocPoliciesPage,
  approvals: ApprovalsPage,
  notifications: NotificationsPage,
  'demo-data': DemoDataPage,
}

for (const entity of Object.keys(ENTITY_PAGES)) {
  PAGE_COMPONENTS[entity] = function EntityWrapper() {
    return <EntityPage entity={entity} />
  }
}
PAGE_COMPONENTS['basedata-accounts'] = AccountsPage
PAGE_COMPONENTS.units = UnitsPage
PAGE_COMPONENTS['price-policies'] = PricePoliciesPage
// 员工页需要展示账户关联与当前组织，覆盖配置驱动的通用页面；账户关联维护走 /auth/employee-accounts
PAGE_COMPONENTS.employees = EmployeesPage

export function getPageComponent(id) {
  return PAGE_COMPONENTS[id] || null
}
