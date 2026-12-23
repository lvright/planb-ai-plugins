/**
 * AI MOM 工作台导航树。
 *
 * 一级顺序：工作台、基础资料、销售、研发、采购、供应链、生产、质量、库存、财务会计、报表、系统设置。
 * 组内用 section 标注二级分组；路由 id 与 pages/registry.jsx 对齐。
 *
 * 研发组分两个二级分组：研发管理（研发项目）与产品数据（BOM 管理 / 图文档 / 工程变更），
 * 原产品工作台已下线，产品结构、版本与变更改为在 BOM / 图文档 / 工程变更页面内维护；
 * 车间基础拆分为基础资料「车间基础」（工作中心）与生产「工艺路线」，旧 mes-master
 * 路由保留兼容别名，供 MES 看板空状态与旧页签直达工作中心维护。
 */
export const NAV_GROUPS = [
  {
    id: 'home',
    label: '工作台',
    icon: 'dashboard',
    page: 'dashboard',
    items: [],
  },
  {
    id: 'basedata',
    label: '基础资料',
    icon: 'database',
    items: [
      { id: 'customers', label: "客户", icon: 'users', section: '往来单位' },
      { id: 'suppliers', label: "供应商", icon: 'truck', section: '往来单位' },
      { id: 'materials', label: "物料", icon: 'box', section: '存货' },
      { id: 'warehouses', label: "仓库", icon: 'building', section: '存货' },
      { id: 'units', label: "单位", icon: 'scale', section: '存货' },
      { id: 'price-policies', label: "价格政策", icon: 'dollar', section: '价格管理' },
      { id: 'departments', label: "部门", icon: 'briefcase', section: '组织' },
      { id: 'employees', label: "员工", icon: 'user', section: '组织' },
      { id: 'work-centers', label: "车间基础", icon: 'sliders', section: '制造基础' },
      { id: 'process-flows', label: "工艺流程", icon: 'activity', section: '制造基础' },
      { id: 'basedata-accounts', label: "会计科目", icon: 'list', section: '财务' },
      { id: 'currencies', label: "币别", icon: 'coins', section: '财务' },
      { id: 'bank-accounts', label: "银行账户", icon: 'bank', section: '财务' },
      { id: 'projects', label: "项目", icon: 'target', section: '辅助核算' },
      { id: 'settlement-methods', label: "结算方式", icon: 'credit-card', section: '辅助核算' },
    ],
  },
  {
    id: 'sales',
    label: '销售',
    icon: 'shopping-cart',
    items: [
      { id: 'sales-quotations', label: "销售报价", icon: 'file-text', section: '销售管理' },
      { id: 'sales-contracts', label: "销售合同", icon: 'file-plus', section: '销售管理' },
      { id: 'sales-contract-execution', label: "合同执行", icon: 'activity', section: '销售管理' },
      { id: 'sales-orders', label: "销售订单", icon: 'shopping-cart', section: '销售管理' },
      { id: 'sales-deliveries', label: "发货通知", icon: 'map-pin', section: '销售管理' },
      { id: 'sales-outbounds', label: "销售出库", icon: 'truck', section: '销售管理' },
      { id: 'sales-invoices', label: "销售发票", icon: 'receipt', section: '销售管理' },
      { id: 'sales-returns', label: "销售退货", icon: 'rotate-ccw', section: '销售管理' },
    ],
  },
  {
    id: 'rnd',
    label: '研发',
    icon: 'layers',
    items: [
      { id: 'rnd-projects', label: "研发项目", icon: 'target', section: '研发管理' },
      { id: 'boms', label: "BOM 管理", icon: 'layers', section: '产品数据' },
      { id: 'plm-documents', label: "图文档", icon: 'file-text', section: '产品数据' },
      { id: 'engineering-changes', label: "工程变更", icon: 'edit', section: '产品数据' },
    ],
  },
  {
    id: 'purchase',
    label: '采购',
    icon: 'clipboard',
    items: [
      { id: 'purchase-requisitions', label: "采购申请", icon: 'file-plus', section: '采购管理' },
      { id: 'purchase-inquiries', label: "采购询价", icon: 'search', section: '采购管理' },
      { id: 'purchase-orders', label: "采购订单", icon: 'clipboard', section: '采购管理' },
      { id: 'purchase-inbounds', label: "采购入库", icon: 'package', section: '采购管理' },
      { id: 'purchase-invoices', label: "采购发票", icon: 'receipt', section: '采购管理' },
      { id: 'purchase-returns', label: "采购退货", icon: 'rotate-ccw', section: '采购管理' },
    ],
  },
  {
    id: 'supply',
    label: '供应链',
    icon: 'boxes',
    items: [
      { id: 'process-guide', label: "流程向导", icon: 'layers', section: '业务协同' },
      { id: 'order-flow', label: "订单流程", icon: 'link', section: '业务协同' },
      { id: 'barcode-trace', label: "条码追溯", icon: 'hash', section: '业务协同' },
      { id: 'mes-fulfillment', label: "订单履约", icon: 'truck', section: '业务协同' },
    ],
  },
  {
    id: 'production',
    label: '生产',
    icon: 'factory',
    items: [
      { id: 'work-orders', label: "生产订单", icon: 'factory', section: '生产管理' },
      { id: 'work-order-costs', label: "工单成本", icon: 'calculator', section: '生产管理' },
      { id: 'shortage-analysis', label: "缺料分析", icon: 'package', section: '生产管理' },
      { id: 'mrp-orders', label: "MRP 计划订单", icon: 'layers', section: '生产管理' },
      { id: 'subcontracts', label: "委外订单", icon: 'truck', section: '生产管理' },
      { id: 'material-docs', label: "材料单据", icon: 'package', section: '生产管理' },
      { id: 'order-changes', label: "订单变更", icon: 'edit', section: '生产管理' },
      { id: 'mes-dashboard', label: "车间看板", icon: 'dashboard', section: '车间执行' },
      { id: 'mes-orders', label: "工单中心", icon: 'factory', section: '车间执行' },
      { id: 'mes-report', label: "扫码报工", icon: 'clipboard', section: '车间执行' },
      { id: 'mes-schedule', label: "排产计划", icon: 'calendar', section: '车间执行' },
      { id: 'mes-payroll', label: "计件工资", icon: 'coins', section: '绩效管理' },
    ],
  },
  {
    id: 'quality',
    label: '质量',
    icon: 'shield',
    items: [
      { id: 'quality-dashboard', label: "质量看板", icon: 'dashboard', section: '质量管理' },
      { id: 'inspections', label: "质量检验", icon: 'shield', section: '质量管理' },
      { id: 'supplier-quality', label: "供应商质量", icon: 'truck', section: '质量管理' },
      { id: 'quality-spc', label: "SPC 分析", icon: 'chart-line', section: '质量管理' },
      { id: 'quality-standards', label: "检验标准", icon: 'clipboard', section: '质量管理' },
      { id: 'quality-sampling', label: "抽样方案", icon: 'percent', section: '质量管理' },
      { id: 'quality-dispositions', label: "不良处置", icon: 'archive', section: '质量管理' },
      { id: 'capa', label: "纠正预防", icon: 'check-circle', section: '质量管理' },
      { id: 'quality-8d', label: "8D 报告", icon: 'file-text', section: '质量管理' },
      { id: 'mes-quality', label: "质量追溯", icon: 'shield', section: '质量管理' },
    ],
  },
  {
    id: 'inventory',
    label: '库存',
    icon: 'box',
    items: [
      { id: 'inventory-stock', label: "库存查询", icon: 'box', section: '库存管理' },
      { id: 'inventory-planning', label: "库区规划", icon: 'grid', section: '库存管理' },
      { id: 'inventory-reservations', label: "库存预留", icon: 'lock', section: '库存管理' },
      { id: 'inventory-in', label: "其他入库", icon: 'download', section: '库存管理' },
      { id: 'inventory-out', label: "其他出库", icon: 'upload', section: '库存管理' },
      { id: 'inventory-transfers', label: "调拨单", icon: 'arrow-right', section: '库存管理' },
      { id: 'inventory-checks', label: "盘点单", icon: 'clipboard', section: '库存管理' },
      { id: 'inventory-warnings', label: "库存预警", icon: 'alert-triangle', section: '库存管理' },
      { id: 'inventory-movements', label: "出入库流水", icon: 'history', section: '库存管理' },
      { id: 'inventory-aging', label: "库存库龄", icon: 'clock', section: '库存管理' },
      { id: 'inventory-serials', label: "序列号台账", icon: 'hash', section: '库存管理' },
      { id: 'inventory-valuation', label: "存货核算", icon: 'calculator', section: '库存管理' },
    ],
  },
  {
    id: 'finance',
    label: '财务会计',
    icon: 'wallet',
    items: [
      { id: 'voucher-entry', label: "凭证录入", icon: 'file-plus', section: '总账' },
      { id: 'vouchers', label: "凭证查询", icon: 'receipt', section: '总账' },
      { id: 'voucher-audit', label: "凭证审核", icon: 'check-circle', section: '总账' },
      { id: 'accounts', label: "会计科目", icon: 'list', section: '总账' },
      { id: 'opening-balances', label: "期初余额", icon: 'layers', section: '总账' },
      { id: 'general-ledger', label: "总账", icon: 'book', section: '账簿' },
      { id: 'detail-ledger', label: "明细账", icon: 'ledger', section: '账簿' },
      { id: 'trial-balance', label: "科目余额表", icon: 'table', section: '账簿' },
      { id: 'closing', label: "期末结转", icon: 'rotate-ccw', section: '期末处理' },
      { id: 'period-close', label: "期末结账", icon: 'lock', section: '期末处理' },
      { id: 'balance-sheet', label: "资产负债表", icon: 'file-text', section: '财务报表' },
      { id: 'income-statement', label: "利润表", icon: 'chart-bar', section: '财务报表' },
      { id: 'cash-flow', label: "现金流量表", icon: 'chart-line', section: '财务报表' },
      { id: 'financial-analysis', label: "财务分析", icon: 'chart-pie', section: '财务报表' },
      { id: 'business-finance', label: "业财一体", icon: 'link', section: '业财一体' },
      { id: 'receivables', label: "应收单", icon: 'credit-card', section: '应收管理' },
      { id: 'receipts', label: "收款单", icon: 'download', section: '应收管理' },
      { id: 'ar-aging', label: "应收账龄", icon: 'clock', section: '应收管理' },
      { id: 'ar-statement', label: "应收对账单", icon: 'file-text', section: '应收管理' },
      { id: 'payables', label: "应付单", icon: 'credit-card', section: '应付管理' },
      { id: 'payments', label: "付款单", icon: 'upload', section: '应付管理' },
      { id: 'ap-aging', label: "应付账龄", icon: 'clock', section: '应付管理' },
      { id: 'ap-statement', label: "应付对账单", icon: 'file-text', section: '应付管理' },
      { id: 'assets', label: "资产卡片", icon: 'building', section: '固定资产' },
      { id: 'depreciation', label: "折旧计提", icon: 'trending-down', section: '固定资产' },
      { id: 'asset-report', label: "固定资产报表", icon: 'chart-bar', section: '固定资产' },
      { id: 'cash-journal', label: "现金日记账", icon: 'coins', section: '出纳管理' },
      { id: 'bank-journal', label: "银行日记账", icon: 'bank', section: '出纳管理' },
      { id: 'bank-statements', label: "银行对账单", icon: 'file-spreadsheet', section: '出纳管理' },
      { id: 'reconciliation', label: "余额调节表", icon: 'scale', section: '出纳管理' },
      { id: 'budgets', label: "预算编制", icon: 'target', section: '预算管理' },
      { id: 'budget-execution', label: "预算执行", icon: 'activity', section: '预算管理' },
      { id: 'cost-accounting', label: "成本核算", icon: 'calculator', section: '成本管理' },
      { id: 'cost-report', label: "成本报表", icon: 'chart-pie', section: '成本管理' },
      { id: 'tax-invoices', label: "发票管理", icon: 'file-text', section: '税务管理' },
      { id: 'vat-filing', label: "增值税申报", icon: 'percent', section: '税务管理' },
      { id: 'tax-report', label: "税务报表", icon: 'chart-bar', section: '税务管理' },
      { id: 'payroll', label: "工资核算", icon: 'users', section: '工资管理' },
    ],
  },
  {
    id: 'reports',
    label: '报表',
    icon: 'chart-bar',
    items: [
      { id: 'report-center', label: "综合报表", icon: 'grid' },
      { id: 'sales-analysis', label: "销售分析", icon: 'chart-line' },
      { id: 'purchase-analysis', label: "采购分析", icon: 'chart-bar' },
      { id: 'inventory-analysis', label: "库存分析", icon: 'box' },
      { id: 'inventory-summary', label: "收发存汇总", icon: 'table' },
      { id: 'production-analysis', label: "生产分析", icon: 'factory' },
      { id: 'profit-analysis', label: "利润分析", icon: 'trending-up' },
      { id: 'cash-analysis', label: "资金分析", icon: 'coins' },
      { id: 'operations-analysis', label: "运营分析", icon: 'activity' },
      { id: 'auxiliary-balances', label: "辅助核算余额", icon: 'scale' },
      { id: 'consolidated', label: "合并报表", icon: 'layers' },
    ],
  },
  {
    id: 'system',
    label: '系统设置',
    icon: 'settings',
    items: [
      { id: 'organizations', label: "组织管理", icon: 'building', section: '组织与期间' },
      { id: 'company', label: "公司信息", icon: 'building', section: '组织与期间' },
      { id: 'print-settings', label: "打印设置", icon: 'printer', section: '组织与期间' },
      { id: 'periods', label: "会计期间", icon: 'calendar', section: '组织与期间' },
      { id: 'code-rules', label: "编码规则", icon: 'hash', section: '组织与期间' },
      { id: 'system-users', label: "用户与角色", icon: 'users', section: '组织与期间' },
      { id: 'approval-flows', label: "审批流程", icon: 'sliders', section: '审批与流程' },
      { id: 'doc-policies', label: "单据来源管控", icon: 'link', section: '业务配置' },
      { id: 'rnd-project-templates', label: "研发项目模板", icon: 'layers', section: '业务配置' },
      { id: 'quality-defect-templates', label: "不良项模板", icon: 'alert-triangle', section: '质量设置' },
      { id: 'approvals', label: "审批中心", icon: 'check-circle', section: '审批与流程' },
      { id: 'notifications', label: "消息中心", icon: 'bell', section: '审批与流程' },
      { id: 'storage', label: "数据存储", icon: 'hard-drive', section: '数据管理' },
      { id: 'backup', label: "备份恢复", icon: 'database', section: '数据管理' },
      { id: 'audit-logs', label: "操作日志", icon: 'history', section: '数据管理' },
      { id: 'demo-data', label: "演示数据", icon: 'refresh', section: '数据管理' },
    ],
  },
]

export const PAGES = {}
for (const group of NAV_GROUPS) {
  if (group.page) {
    PAGES[group.page] = {
      id: group.page,
      label: group.label,
      icon: group.icon,
      group: group.id,
      groupLabel: group.label,
      groupIcon: group.icon,
      breadcrumb: [group.label],
      topLevel: true,
    }
  }
  for (const item of group.items) {
    PAGES[item.id] = {
      ...item,
      group: group.id,
      groupLabel: group.label,
      groupIcon: group.icon,
      breadcrumb: item.section ? [group.label, item.section, item.label] : [group.label, item.label],
    }
  }
}

// 兼容旧路由：车间基础已拆分到「基础资料 / 制造基础 / 车间基础」（工作中心）
// 与「生产 / 工艺路线」（工艺路线与工序），MES 看板等旧入口仍按 mes-master 跳转，
// 这里把旧 id 指向工作中心维护，避免旧页签与旧链接打开空白页。
PAGES['mes-master'] = {
  ...PAGES['work-centers'],
  id: 'mes-master',
  breadcrumb: ['基础资料', '车间基础'],
}

// 兼容旧路由：工艺路线已归入基础资料「工艺流程」，旧页签与旧深链仍打开同一页面。
PAGES['process-routes'] = {
  ...PAGES['process-flows'],
  id: 'process-routes',
  breadcrumb: ['基础资料', '制造基础', '工艺流程'],
}

export const DEFAULT_PAGE = 'dashboard'

export const QUICK_ACTIONS = [
  { page: 'order-flow', label: '订单流程', icon: 'link' },
  { page: 'barcode-trace', label: '条码追溯', icon: 'hash' },
  { page: 'mes-report', label: '扫码报工', icon: 'clipboard' },
  { page: 'mes-orders', label: '车间工单中心', icon: 'factory' },
  { page: 'voucher-entry', label: '录入记账凭证', icon: 'file-plus' },
  { page: 'sales-orders', label: '新建销售订单', icon: 'shopping-cart' },
  { page: 'purchase-orders', label: '新建采购订单', icon: 'clipboard' },
  { page: 'receivables', label: '查看应收单', icon: 'credit-card' },
  { page: 'inventory-stock', label: '查询库存', icon: 'box' },
  { page: 'balance-sheet', label: '资产负债表', icon: 'file-text' },
  { page: 'storage', label: '存储与备份', icon: 'hard-drive' },
]
