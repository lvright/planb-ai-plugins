/**
 * ERP 数据库结构（SQLite）。
 *
 * 金额统一存两位小数的 REAL，读写边界用 round2 收敛；日期存 YYYY-MM-DD，
 * 会计期间存 YYYY-MM。业务表只保存事实，余额与报表由凭证和发生额实时汇总，
 * 避免维护冗余余额表带来的不一致。结构升级只追加表/列，兼容既有账套。
 */
export const SCHEMA_VERSION = 37

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS company (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  short_name TEXT NOT NULL DEFAULT '',
  tax_no TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  legal_person TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  base_currency TEXT NOT NULL DEFAULT 'CNY',
  start_period TEXT NOT NULL DEFAULT '2026-01',
  current_period TEXT NOT NULL DEFAULT '2026-01',
  fiscal_year INTEGER NOT NULL DEFAULT 2026,
  invoice_title TEXT NOT NULL DEFAULT '',
  bank_name TEXT NOT NULL DEFAULT '',
  bank_account TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS periods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  closed_at TEXT,
  closed_by TEXT,
  UNIQUE(year, month)
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'accountant',
  department_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL DEFAULT '',
  password_salt TEXT NOT NULL DEFAULT '',
  employee_id INTEGER,
  email TEXT NOT NULL DEFAULT '',
  mobile TEXT NOT NULL DEFAULT '',
  last_login TEXT NOT NULL DEFAULT ''
);

-- 角色：内置 admin / accountant / cashier / viewer，权限用 JSON 数组保存，
-- users.role 仍存角色 code，账号与员工、部门、组织的关联分别落在 users 与 employees 上。
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  permissions_json TEXT NOT NULL DEFAULT '[]',
  builtin INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS doc_sequences (
  prefix TEXT PRIMARY KEY,
  period TEXT NOT NULL DEFAULT '',
  value INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS currencies (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  symbol TEXT NOT NULL DEFAULT '',
  rate REAL NOT NULL DEFAULT 1,
  is_base INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS exchange_rates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL,
  currency TEXT NOT NULL,
  rate REAL NOT NULL DEFAULT 1,
  UNIQUE(period, currency)
);

CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  parent_id INTEGER,
  manager TEXT NOT NULL DEFAULT '',
  cost_center TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department_id INTEGER,
  position TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  id_no TEXT NOT NULL DEFAULT '',
  join_date TEXT NOT NULL DEFAULT '',
  leave_date TEXT,
  bank_account TEXT NOT NULL DEFAULT '',
  base_salary REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '',
  user_id INTEGER
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '企业客户',
  tax_no TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  credit_limit REAL NOT NULL DEFAULT 0,
  credit_days INTEGER NOT NULL DEFAULT 30,
  currency TEXT NOT NULL DEFAULT 'CNY',
  bank_name TEXT NOT NULL DEFAULT '',
  bank_account TEXT NOT NULL DEFAULT '',
  salesman TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '原材料供应商',
  tax_no TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  payment_days INTEGER NOT NULL DEFAULT 30,
  currency TEXT NOT NULL DEFAULT 'CNY',
  bank_name TEXT NOT NULL DEFAULT '',
  bank_account TEXT NOT NULL DEFAULT '',
  buyer TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  customer_id INTEGER,
  manager TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  budget REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  spec TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '原材料',
  unit TEXT NOT NULL DEFAULT '个',
  barcode TEXT NOT NULL DEFAULT '',
  safety_stock REAL NOT NULL DEFAULT 0,
  max_stock REAL NOT NULL DEFAULT 0,
  purchase_price REAL NOT NULL DEFAULT 0,
  sale_price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  cost_method TEXT NOT NULL DEFAULT 'weighted',
  default_warehouse_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS warehouses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  keeper TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS settlement_methods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'bank',
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS accounts (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_code TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'debit',
  level INTEGER NOT NULL DEFAULT 1,
  is_leaf INTEGER NOT NULL DEFAULT 1,
  currency TEXT NOT NULL DEFAULT 'CNY',
  auxiliary TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS opening_balances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL,
  account_code TEXT NOT NULL,
  debit REAL NOT NULL DEFAULT 0,
  credit REAL NOT NULL DEFAULT 0,
  aux TEXT NOT NULL DEFAULT '',
  UNIQUE(period, account_code, aux)
);

CREATE TABLE IF NOT EXISTS voucher_types (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'all',
  prefix TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cash_flow_items (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '经营',
  direction TEXT NOT NULL DEFAULT 'in',
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS vouchers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  period TEXT NOT NULL,
  date TEXT NOT NULL,
  type_code TEXT NOT NULL DEFAULT '记',
  summary TEXT NOT NULL DEFAULT '',
  attachment_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  maker TEXT NOT NULL DEFAULT '',
  auditor TEXT NOT NULL DEFAULT '',
  audit_time TEXT,
  post_time TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  source_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE(period, number)
);

CREATE TABLE IF NOT EXISTS voucher_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voucher_id INTEGER NOT NULL,
  line_no INTEGER NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  account_code TEXT NOT NULL,
  account_name TEXT NOT NULL DEFAULT '',
  debit REAL NOT NULL DEFAULT 0,
  credit REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'CNY',
  rate REAL NOT NULL DEFAULT 1,
  amount_fc REAL NOT NULL DEFAULT 0,
  aux TEXT NOT NULL DEFAULT '',
  department_id INTEGER,
  employee_id INTEGER,
  customer_id INTEGER,
  supplier_id INTEGER,
  project_id INTEGER,
  cash_flow_item TEXT NOT NULL DEFAULT '',
  quantity REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS receivables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  customer_id INTEGER NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'sales_invoice',
  source_id INTEGER,
  currency TEXT NOT NULL DEFAULT 'CNY',
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  received_amount REAL NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  due_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  salesman TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  customer_id INTEGER NOT NULL,
  bank_account_id INTEGER,
  settlement_method TEXT NOT NULL DEFAULT '银行转账',
  amount REAL NOT NULL DEFAULT 0,
  allocated_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  maker TEXT NOT NULL DEFAULT '',
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS receipt_allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_id INTEGER NOT NULL,
  receivable_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  supplier_id INTEGER NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'purchase_invoice',
  source_id INTEGER,
  currency TEXT NOT NULL DEFAULT 'CNY',
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  due_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  buyer TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  supplier_id INTEGER NOT NULL,
  bank_account_id INTEGER,
  settlement_method TEXT NOT NULL DEFAULT '银行转账',
  amount REAL NOT NULL DEFAULT 0,
  allocated_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  maker TEXT NOT NULL DEFAULT '',
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS payment_allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_id INTEGER NOT NULL,
  payable_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0
);

-- 销售报价单：确认后可下推销售订单草稿，编号 BJ-期间-流水
CREATE TABLE IF NOT EXISTS sales_quotations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  customer_id INTEGER NOT NULL,
  salesman TEXT NOT NULL DEFAULT '',
  warehouse_id INTEGER,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  order_id INTEGER,
  order_number TEXT NOT NULL DEFAULT '',
  confirmed_at TEXT,
  converted_at TEXT,
  cancelled_at TEXT,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_quotation_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quotation_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_sales_quotations_status ON sales_quotations(status, date);
CREATE INDEX IF NOT EXISTS idx_sales_quotation_lines_quotation ON sales_quotation_lines(quotation_id);

-- 销售合同：合同档案与明细行，销售订单通过 sales_orders.contract_id 回挂执行，编号 HT-期间-流水
CREATE TABLE IF NOT EXISTS sales_contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  customer_id INTEGER NOT NULL,
  owner TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  terms TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  activated_at TEXT,
  completed_at TEXT,
  terminated_at TEXT,
  terminated_reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_contract_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contract_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_sales_contracts_status ON sales_contracts(status, date);
CREATE INDEX IF NOT EXISTS idx_sales_contracts_customer ON sales_contracts(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_sales_contract_lines_contract ON sales_contract_lines(contract_id);

-- 销售价格政策：客户 + 物料 + 生效日期唯一，报价明细单价为空时按单据日期带出
CREATE TABLE IF NOT EXISTS sales_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  effective_from TEXT NOT NULL DEFAULT '',
  effective_to TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE (customer_id, material_id, effective_from)
);

CREATE INDEX IF NOT EXISTS idx_sales_prices_lookup ON sales_prices(customer_id, material_id, effective_from);

CREATE TABLE IF NOT EXISTS sales_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  customer_id INTEGER NOT NULL,
  salesman TEXT NOT NULL DEFAULT '',
  warehouse_id INTEGER,
  currency TEXT NOT NULL DEFAULT 'CNY',
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  approval_status TEXT NOT NULL DEFAULT 'none',
  delivery_date TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  quotation_id INTEGER,
  contract_id INTEGER,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_order_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  delivered_qty REAL NOT NULL DEFAULT 0,
  invoiced_qty REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_outbounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  order_id INTEGER,
  customer_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  cost_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_outbound_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  outbound_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  cost_price REAL NOT NULL DEFAULT 0,
  cost_amount REAL NOT NULL DEFAULT 0,
  batch TEXT NOT NULL DEFAULT '',
  serial_nos TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT ''
);

-- 销售发货通知：销售订单确认后先登记发货与物流，发货时下推生成销售出库草稿；
-- 物流状态与单据状态分离，发货后仍可更新承运商、运单号与物流状态
CREATE TABLE IF NOT EXISTS sales_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  order_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  carrier TEXT NOT NULL DEFAULT '',
  tracking_number TEXT NOT NULL DEFAULT '',
  logistics_status TEXT NOT NULL DEFAULT 'pending',
  address TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  outbound_id INTEGER,
  shipped_at TEXT,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_delivery_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  delivery_id INTEGER NOT NULL,
  order_line_id INTEGER,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_sales_deliveries_status ON sales_deliveries(status, date);
CREATE INDEX IF NOT EXISTS idx_sales_deliveries_customer ON sales_deliveries(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_sales_deliveries_order ON sales_deliveries(order_id);
CREATE INDEX IF NOT EXISTS idx_sales_delivery_lines_delivery ON sales_delivery_lines(delivery_id);

CREATE TABLE IF NOT EXISTS sales_invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  order_id INTEGER,
  customer_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  receivable_id INTEGER,
  remark TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_invoice_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  material_id INTEGER,
  name TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales_returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  order_id INTEGER,
  customer_id INTEGER NOT NULL,
  warehouse_id INTEGER,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  reason TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sales_return_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  return_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  cost_price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0
);

-- 采购申请单：提交-审批-转采购订单草稿，编号 SQ-期间-流水
CREATE TABLE IF NOT EXISTS purchase_requisitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  applicant TEXT NOT NULL DEFAULT '',
  department_id INTEGER,
  required_date TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  submitted_at TEXT,
  approved_by TEXT NOT NULL DEFAULT '',
  approved_at TEXT,
  rejected_reason TEXT NOT NULL DEFAULT '',
  order_id INTEGER,
  order_number TEXT NOT NULL DEFAULT '',
  converted_at TEXT,
  cancelled_at TEXT,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_requisition_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requisition_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_purchase_requisitions_status ON purchase_requisitions(status, date);
CREATE INDEX IF NOT EXISTS idx_purchase_requisition_lines_req ON purchase_requisition_lines(requisition_id);

-- 采购询价/比价：发出询价后按供应商逐行报价，选定供应商后汇总转采购订单草稿
CREATE TABLE IF NOT EXISTS purchase_inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  buyer TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  order_id INTEGER,
  order_number TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_inquiry_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inquiry_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  required_date TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_inquiry_quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inquiry_id INTEGER NOT NULL,
  line_id INTEGER NOT NULL,
  supplier_id INTEGER NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  lead_days INTEGER NOT NULL DEFAULT 0,
  valid_until TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  selected INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE (inquiry_id, line_id, supplier_id)
);

CREATE INDEX IF NOT EXISTS idx_purchase_inquiries_status ON purchase_inquiries(status, date);
CREATE INDEX IF NOT EXISTS idx_purchase_inquiry_lines_inquiry ON purchase_inquiry_lines(inquiry_id);
CREATE INDEX IF NOT EXISTS idx_purchase_inquiry_quotes_supplier ON purchase_inquiry_quotes(inquiry_id, supplier_id);

-- 采购价格政策：供应商 + 物料 + 生效日期唯一，申请明细单价为空时按单据日期带出
CREATE TABLE IF NOT EXISTS purchase_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  effective_from TEXT NOT NULL DEFAULT '',
  effective_to TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE (supplier_id, material_id, effective_from)
);

CREATE INDEX IF NOT EXISTS idx_purchase_prices_lookup ON purchase_prices(supplier_id, material_id, effective_from);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  supplier_id INTEGER NOT NULL,
  buyer TEXT NOT NULL DEFAULT '',
  warehouse_id INTEGER,
  currency TEXT NOT NULL DEFAULT 'CNY',
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  approval_status TEXT NOT NULL DEFAULT 'none',
  arrival_date TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  requisition_id INTEGER,
  inquiry_id INTEGER,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_order_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  received_qty REAL NOT NULL DEFAULT 0,
  invoiced_qty REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_inbounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  order_id INTEGER,
  supplier_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  inspection_status TEXT NOT NULL DEFAULT 'none',
  remark TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_inbound_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inbound_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  batch TEXT NOT NULL DEFAULT '',
  serial_nos TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  order_id INTEGER,
  supplier_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  payable_id INTEGER,
  remark TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_invoice_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  material_id INTEGER,
  name TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS purchase_returns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  supplier_id INTEGER NOT NULL,
  warehouse_id INTEGER,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  reason TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS purchase_return_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  return_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0
);

-- 智能仓储：仓库下的库区（zone）与库位（location）自定义规划，库位容量按数量口径；
-- 物料按仓库只归入一个主库位，库存数量仍以 inventory_stock 为准，规划层只做归位与容量展示，
-- 不拆分明细库存，避免影响既有出入库与成本核算
CREATE TABLE IF NOT EXISTS warehouse_zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warehouse_id INTEGER NOT NULL,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  zone_type TEXT NOT NULL DEFAULT 'raw',
  color TEXT NOT NULL DEFAULT '#1f74e0',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE (warehouse_id, code)
);
CREATE INDEX IF NOT EXISTS idx_warehouse_zones_warehouse ON warehouse_zones(warehouse_id, sort_order, id);

CREATE TABLE IF NOT EXISTS warehouse_locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zone_id INTEGER NOT NULL,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  capacity_qty REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE (zone_id, code)
);
CREATE INDEX IF NOT EXISTS idx_warehouse_locations_zone ON warehouse_locations(zone_id, sort_order, id);

-- 库位归位：同一仓库同一物料只保留一个主库位，移动库位即改写 location_id/zone_id
CREATE TABLE IF NOT EXISTS warehouse_slot_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  warehouse_id INTEGER NOT NULL,
  zone_id INTEGER NOT NULL,
  location_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  UNIQUE (warehouse_id, material_id)
);
CREATE INDEX IF NOT EXISTS idx_warehouse_slot_assignments_location ON warehouse_slot_assignments(location_id);

CREATE TABLE IF NOT EXISTS inventory_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  cost_amount REAL NOT NULL DEFAULT 0,
  avg_cost REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE(material_id, warehouse_id)
);

-- 批次库存台账：物料 + 仓库 + 批次唯一，数量与成本余额由出入库单据维护，
-- 与按移动加权平均维护的 inventory_stock 同源不同维度，供批次追溯与库龄查看
CREATE TABLE IF NOT EXISTS inventory_lots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  batch TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 0,
  cost_amount REAL NOT NULL DEFAULT 0,
  avg_cost REAL NOT NULL DEFAULT 0,
  first_in_date TEXT NOT NULL DEFAULT '',
  last_movement_date TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE(material_id, warehouse_id, batch)
);

CREATE TABLE IF NOT EXISTS inventory_bills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  type TEXT NOT NULL,
  warehouse_id INTEGER NOT NULL,
  partner_type TEXT NOT NULL DEFAULT '',
  partner_id INTEGER,
  amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  remark TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS inventory_bill_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bill_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  batch TEXT NOT NULL DEFAULT '',
  serial_nos TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT ''
);

-- 序列号台账：一物一码，由其他出入库、采购入库与销售出库单据维护；入库过账创建、
-- 出库过账置为已出库、作废时反向恢复或删除，调拨/盘点暂不参与序列号
CREATE TABLE IF NOT EXISTS inventory_serials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  serial_no TEXT NOT NULL UNIQUE,
  material_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  batch TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'in_stock',
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  in_date TEXT NOT NULL DEFAULT '',
  out_date TEXT,
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_serials_status ON inventory_serials(status);
CREATE INDEX IF NOT EXISTS idx_serials_material ON inventory_serials(material_id);
CREATE INDEX IF NOT EXISTS idx_serials_warehouse ON inventory_serials(warehouse_id);

CREATE TABLE IF NOT EXISTS inventory_transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  from_warehouse_id INTEGER NOT NULL,
  to_warehouse_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS inventory_transfer_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transfer_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  cost_price REAL NOT NULL DEFAULT 0,
  cost_amount REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inventory_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  warehouse_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS inventory_check_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  check_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  book_qty REAL NOT NULL DEFAULT 0,
  actual_qty REAL NOT NULL DEFAULT 0,
  diff_qty REAL NOT NULL DEFAULT 0,
  cost_price REAL NOT NULL DEFAULT 0,
  diff_amount REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  type TEXT NOT NULL,
  material_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  batch TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

-- 库存预留/锁库：有效预留占用可用量但不改库存主表，释放只改状态并留痕
CREATE TABLE IF NOT EXISTS inventory_reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  material_id INTEGER NOT NULL,
  warehouse_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  reserved_for TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  released_at TEXT,
  released_by TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS boms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  material_id INTEGER NOT NULL,
  version TEXT NOT NULL DEFAULT 'A',
  qty REAL NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  cost REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT '',
  effective_from TEXT NOT NULL DEFAULT '',
  effective_to TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL DEFAULT '',
  approved_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bom_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bom_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  scrap_rate REAL NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL DEFAULT 0,
  operation_seq INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS work_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  material_id INTEGER NOT NULL,
  bom_id INTEGER,
  qty REAL NOT NULL DEFAULT 0,
  completed_qty REAL NOT NULL DEFAULT 0,
  plan_start TEXT NOT NULL DEFAULT '',
  plan_end TEXT NOT NULL DEFAULT '',
  actual_start TEXT,
  actual_end TEXT,
  workshop TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planned',
  inspection_status TEXT NOT NULL DEFAULT 'none',
  priority TEXT NOT NULL DEFAULT 'normal',
  remark TEXT NOT NULL DEFAULT '',
  current_operation_id INTEGER,
  current_station TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS work_order_materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_order_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  required_qty REAL NOT NULL DEFAULT 0,
  issued_qty REAL NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  operation_seq INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS work_order_operations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_order_id INTEGER NOT NULL,
  seq INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  work_center TEXT NOT NULL DEFAULT '',
  plan_hours REAL NOT NULL DEFAULT 0,
  actual_hours REAL NOT NULL DEFAULT 0,
  operator TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  work_center_id INTEGER,
  piece_rate REAL NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL DEFAULT '',
  finished_at TEXT NOT NULL DEFAULT ''
);

-- 委外订单：成品委托供应商加工，发料与收货各自写库存与成本凭证，加工费由收货时按加工单价确认
CREATE TABLE IF NOT EXISTS subcontract_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  supplier_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  bom_id INTEGER,
  qty REAL NOT NULL DEFAULT 0,
  received_qty REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  warehouse_id INTEGER,
  plan_start TEXT NOT NULL DEFAULT '',
  plan_end TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_subcontract_orders_status ON subcontract_orders(status, date);

-- 委外用料：required_qty 按 BOM 与订单数量展开，issued_qty / amount 记录实际发料数量与成本
CREATE TABLE IF NOT EXISTS subcontract_materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  required_qty REAL NOT NULL DEFAULT 0,
  issued_qty REAL NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_subcontract_materials_order ON subcontract_materials(order_id, material_id);

CREATE TABLE IF NOT EXISTS quality_inspections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'incoming',
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  material_id INTEGER,
  standard_id INTEGER,
  qty REAL NOT NULL DEFAULT 0,
  qualified_qty REAL NOT NULL DEFAULT 0,
  unqualified_qty REAL NOT NULL DEFAULT 0,
  result TEXT NOT NULL DEFAULT 'pending',
  inspector TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  disposition_status TEXT NOT NULL DEFAULT 'none',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

-- 质量不良处置：把检验不合格数量按返工 / 报废 / 让步接收 / 退货落地；
-- 报废在提交时按库存均价出库并写 inventory_movements，其余处置只记状态不移动库存
CREATE TABLE IF NOT EXISTS quality_dispositions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  inspection_id INTEGER NOT NULL,
  material_id INTEGER,
  warehouse_id INTEGER,
  qty REAL NOT NULL DEFAULT 0,
  disposition TEXT NOT NULL DEFAULT 'rework',
  status TEXT NOT NULL DEFAULT 'draft',
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  posted_at TEXT,
  voucher_id INTEGER
);
CREATE INDEX IF NOT EXISTS idx_quality_dispositions_inspection ON quality_dispositions(inspection_id, status);
CREATE INDEX IF NOT EXISTS idx_quality_dispositions_material ON quality_dispositions(material_id);
CREATE INDEX IF NOT EXISTS idx_quality_dispositions_status ON quality_dispositions(status, date);

-- 检验标准/方案：按检验类型维护抽样数与检查项，物料为空表示通用方案
CREATE TABLE IF NOT EXISTS quality_standards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'incoming',
  material_id INTEGER,
  aql REAL NOT NULL DEFAULT 0,
  sample_size INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  items_json TEXT NOT NULL DEFAULT '[]',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_quality_standards_type ON quality_standards(type, status);

-- 检验项结果：完成检验时把方案检查项的实测值与单项判定写入快照，
-- 方案后续修改不回写历史单据；item_index 对应 quality_standards.items_json 下标
CREATE TABLE IF NOT EXISTS quality_inspection_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inspection_id INTEGER NOT NULL,
  item_index INTEGER NOT NULL DEFAULT 0,
  item_name TEXT NOT NULL DEFAULT '',
  standard TEXT NOT NULL DEFAULT '',
  method TEXT NOT NULL DEFAULT '',
  lower_limit REAL,
  upper_limit REAL,
  measured_value TEXT NOT NULL DEFAULT '',
  result TEXT NOT NULL DEFAULT 'na',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_quality_inspection_results_inspection ON quality_inspection_results(inspection_id, item_index);

-- 质量检验报告：检验完成时自动生成并按快照保存，报告号独立于检验单号，历史报告不回写
CREATE TABLE IF NOT EXISTS quality_inspection_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  inspection_id INTEGER NOT NULL UNIQUE,
  inspection_number TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  generated_by TEXT NOT NULL DEFAULT '',
  generated_at TEXT NOT NULL DEFAULT '',
  report_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_quality_inspection_reports_period ON quality_inspection_reports(period, generated_at);

-- 抽检记录：把一次 AQL 抽样判定归档成事实，保留标准编码 / 名称快照，
-- 标准后续改抽样数或 AQL 不回写历史记录；inspection_id 可空，表示独立抽检记录，
-- 关联检验单时要求检验单引用的标准与记录一致；verdict 取 accept / reject / not_applicable
CREATE TABLE IF NOT EXISTS quality_sampling_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inspection_id INTEGER,
  standard_id INTEGER NOT NULL,
  standard_code TEXT NOT NULL DEFAULT '',
  standard_name TEXT NOT NULL DEFAULT '',
  lot_size INTEGER,
  sample_size INTEGER NOT NULL DEFAULT 0,
  aql REAL NOT NULL DEFAULT 0,
  accept_number INTEGER NOT NULL DEFAULT 0,
  reject_number INTEGER NOT NULL DEFAULT 0,
  defectives INTEGER NOT NULL DEFAULT 0,
  verdict TEXT NOT NULL DEFAULT 'accept',
  inspector TEXT NOT NULL DEFAULT '',
  sampled_at TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_quality_sampling_records_inspection ON quality_sampling_records(inspection_id, sampled_at);
CREATE INDEX IF NOT EXISTS idx_quality_sampling_records_standard ON quality_sampling_records(standard_id, sampled_at);

CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '机器设备',
  department_id INTEGER,
  location TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  original_value REAL NOT NULL DEFAULT 0,
  salvage_rate REAL NOT NULL DEFAULT 5,
  useful_life_months INTEGER NOT NULL DEFAULT 60,
  method TEXT NOT NULL DEFAULT 'straight',
  accumulated_dep REAL NOT NULL DEFAULT 0,
  net_value REAL NOT NULL DEFAULT 0,
  monthly_dep REAL NOT NULL DEFAULT 0,
  account_code TEXT NOT NULL DEFAULT '1601',
  dep_account_code TEXT NOT NULL DEFAULT '1602',
  expense_account_code TEXT NOT NULL DEFAULT '660203',
  status TEXT NOT NULL DEFAULT 'in_use',
  remark TEXT NOT NULL DEFAULT '',
  disposed_date TEXT,
  disposed_amount REAL,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS asset_depreciations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL,
  asset_id INTEGER NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  accumulated_after REAL NOT NULL DEFAULT 0,
  net_after REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT '',
  UNIQUE(period, asset_id)
);

CREATE TABLE IF NOT EXISTS asset_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  department_id INTEGER,
  remark TEXT NOT NULL DEFAULT '',
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bank_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  bank_name TEXT NOT NULL DEFAULT '',
  account_no TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'CNY',
  balance REAL NOT NULL DEFAULT 0,
  account_code TEXT NOT NULL DEFAULT '1002',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bank_statements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bank_account_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  income REAL NOT NULL DEFAULT 0,
  expense REAL NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  counterparty TEXT NOT NULL DEFAULT '',
  ref_no TEXT NOT NULL DEFAULT '',
  reconciled INTEGER NOT NULL DEFAULT 0,
  matched_voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bank_reconciliations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL,
  bank_account_id INTEGER NOT NULL,
  book_balance REAL NOT NULL DEFAULT 0,
  bank_balance REAL NOT NULL DEFAULT 0,
  adjust_in REAL NOT NULL DEFAULT 0,
  adjust_out REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  UNIQUE(period, bank_account_id)
);

CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL,
  period TEXT NOT NULL,
  department_id INTEGER,
  account_code TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  control TEXT NOT NULL DEFAULT 'warn',
  remark TEXT NOT NULL DEFAULT '',
  UNIQUE(year, period, department_id, account_code)
);

CREATE TABLE IF NOT EXISTS tax_invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'output',
  invoice_no TEXT NOT NULL DEFAULT '',
  partner_type TEXT NOT NULL DEFAULT 'customer',
  partner_id INTEGER,
  amount REAL NOT NULL DEFAULT 0,
  tax_rate REAL NOT NULL DEFAULT 13,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tax_filings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL,
  tax_type TEXT NOT NULL,
  taxable REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  filed_at TEXT,
  paid_at TEXT,
  remark TEXT NOT NULL DEFAULT '',
  voucher_id INTEGER,
  UNIQUE(period, tax_type)
);

CREATE TABLE IF NOT EXISTS payroll_periods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft',
  total_gross REAL NOT NULL DEFAULT 0,
  total_deduction REAL NOT NULL DEFAULT 0,
  total_net REAL NOT NULL DEFAULT 0,
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS payroll_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL,
  employee_id INTEGER NOT NULL,
  department_id INTEGER,
  base_salary REAL NOT NULL DEFAULT 0,
  bonus REAL NOT NULL DEFAULT 0,
  allowance REAL NOT NULL DEFAULT 0,
  overtime REAL NOT NULL DEFAULT 0,
  deduction REAL NOT NULL DEFAULT 0,
  social_insurance REAL NOT NULL DEFAULT 0,
  housing_fund REAL NOT NULL DEFAULT 0,
  tax REAL NOT NULL DEFAULT 0,
  net_pay REAL NOT NULL DEFAULT 0,
  account_code TEXT NOT NULL DEFAULT '660201',
  UNIQUE(period, employee_id)
);

CREATE TABLE IF NOT EXISTS cost_allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period TEXT NOT NULL UNIQUE,
  material_cost REAL NOT NULL DEFAULT 0,
  labor_cost REAL NOT NULL DEFAULT 0,
  overhead_cost REAL NOT NULL DEFAULT 0,
  total_cost REAL NOT NULL DEFAULT 0,
  finished_cost REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  voucher_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_vouchers_period ON vouchers(period, status);
CREATE INDEX IF NOT EXISTS idx_entries_voucher ON voucher_entries(voucher_id);
CREATE INDEX IF NOT EXISTS idx_entries_account ON voucher_entries(account_code);
CREATE INDEX IF NOT EXISTS idx_entries_dept ON voucher_entries(department_id);
CREATE INDEX IF NOT EXISTS idx_ar_customer ON receivables(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_ap_supplier ON payables(supplier_id, status);
CREATE INDEX IF NOT EXISTS idx_movements_material ON inventory_movements(material_id, warehouse_id);
CREATE INDEX IF NOT EXISTS idx_lots_material ON inventory_lots(material_id, warehouse_id);
CREATE INDEX IF NOT EXISTS idx_reservations_pair ON inventory_reservations(material_id, warehouse_id, status);
CREATE INDEX IF NOT EXISTS idx_sales_orders_status ON sales_orders(status, date);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status, date);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_logs(at);

-- 单据关联：金蝶式下推流程记录来源与目标单据
CREATE TABLE IF NOT EXISTS document_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_type TEXT NOT NULL,
  source_id INTEGER NOT NULL,
  target_type TEXT NOT NULL,
  target_id INTEGER NOT NULL,
  relation TEXT NOT NULL DEFAULT 'push',
  created_at TEXT NOT NULL DEFAULT '',
  UNIQUE (source_type, source_id, target_type, target_id)
);
CREATE INDEX IF NOT EXISTS idx_document_links_source ON document_links (source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_document_links_target ON document_links (target_type, target_id);

-- 分批下推数量台账：document_links 记录单据关系，本表记录每次下推的明细行数量与金额，
-- 供上下查 / 追溯展示“哪次推了多少、哪一行推到哪一行”，累计仍以业务表回写字段为准。
CREATE TABLE IF NOT EXISTS document_push_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_type TEXT NOT NULL,
  source_id INTEGER NOT NULL,
  source_line_id INTEGER,
  target_type TEXT NOT NULL,
  target_id INTEGER NOT NULL,
  target_line_id INTEGER,
  qty REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_document_push_lines_source ON document_push_lines (source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_document_push_lines_target ON document_push_lines (target_type, target_id);

-- 计量单位：物料上的 unit 文本保持兼容，单位表用于维护换算与基本单位
CREATE TABLE IF NOT EXISTS units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL DEFAULT '',
  group_name TEXT NOT NULL DEFAULT '数量',
  rate REAL NOT NULL DEFAULT 1,
  is_base INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT ''
);

-- 基础资料编码规则：编码为空时按 前缀 + 日期段 + 分类段 + 序号 自动生成
CREATE TABLE IF NOT EXISTS code_rules (
  entity TEXT PRIMARY KEY,
  label TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  prefix TEXT NOT NULL DEFAULT '',
  date_pattern TEXT NOT NULL DEFAULT '',
  separator TEXT NOT NULL DEFAULT '-',
  seq_length INTEGER NOT NULL DEFAULT 4,
  next_seq INTEGER NOT NULL DEFAULT 1,
  include_category INTEGER NOT NULL DEFAULT 0,
  category_field TEXT NOT NULL DEFAULT 'category',
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 单据审批流程：每类单据是否启用、是否需要审核、审批节点与预审规则；
-- nodes_json 保存节点快照（角色或指定用户 + 节点名），流程变更不影响已发起的申请
CREATE TABLE IF NOT EXISTS approval_flows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_type TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 0,
  require_approval INTEGER NOT NULL DEFAULT 1,
  nodes_json TEXT NOT NULL DEFAULT '[]',
  ai_precheck INTEGER NOT NULL DEFAULT 0,
  ai_amount_threshold REAL NOT NULL DEFAULT 0,
  notify_roles TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 轻审批流：通用单据人工审批申请与操作日志；单据本体状态仍由各业务服务维护
-- nodes_json 为发起时的节点快照，current_node_index 指向当前待审批节点（0 起）；
-- assigned_role / assigned_user_id 为当前节点审批人，旧单节点申请由 approver_role 兜底
CREATE TABLE IF NOT EXISTS approval_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  doc_type TEXT NOT NULL DEFAULT 'other',
  doc_id INTEGER,
  doc_number TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL DEFAULT 0,
  applicant TEXT NOT NULL DEFAULT '',
  approver_role TEXT NOT NULL DEFAULT 'admin',
  status TEXT NOT NULL DEFAULT 'pending',
  current_approver TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  decision_comment TEXT NOT NULL DEFAULT '',
  decided_at TEXT,
  nodes_json TEXT NOT NULL DEFAULT '[]',
  current_node_index INTEGER NOT NULL DEFAULT 0,
  assigned_role TEXT NOT NULL DEFAULT '',
  assigned_user_id INTEGER,
  ai_precheck_status TEXT NOT NULL DEFAULT '',
  ai_precheck_json TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_approval_requests_status ON approval_requests(status, created_at);
CREATE INDEX IF NOT EXISTS idx_approval_requests_doc ON approval_requests(doc_type, doc_id);

CREATE TABLE IF NOT EXISTS approval_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_approval_logs_request ON approval_logs(request_id);

-- PLM 图文档：图纸 / 规范 / 3D 模型按物料挂接，版本与发布状态控制生效；
-- 文件名称与相对路径由用户登记，附件本体可选：file_data 存 base64（空串表示无附件），
-- file_type / file_size 供列表与详情展示，上限 2 MB 由服务层校验
CREATE TABLE IF NOT EXISTS plm_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  material_id INTEGER,
  doc_type TEXT NOT NULL DEFAULT 'drawing',
  version TEXT NOT NULL DEFAULT 'A',
  status TEXT NOT NULL DEFAULT 'draft',
  file_name TEXT NOT NULL DEFAULT '',
  file_path TEXT NOT NULL DEFAULT '',
  file_data TEXT NOT NULL DEFAULT '',
  file_type TEXT NOT NULL DEFAULT '',
  file_size INTEGER NOT NULL DEFAULT 0,
  owner TEXT NOT NULL DEFAULT '',
  effective_date TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_plm_documents_material ON plm_documents (material_id, doc_type);
CREATE INDEX IF NOT EXISTS idx_plm_documents_status ON plm_documents (status, updated_at);

-- 工程变更：ECN 设计变更通知 / ECO 工程变更单，审批通过后由应用动作把版本落到 BOM 与图文档；
-- 物料明细只登记影响范围，不修改物料主数据
CREATE TABLE IF NOT EXISTS engineering_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'ECN',
  material_id INTEGER,
  reason TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  applicant TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  effective_date TEXT NOT NULL DEFAULT '',
  reviewer TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT,
  review_comment TEXT NOT NULL DEFAULT '',
  applied_at TEXT,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_engineering_changes_status ON engineering_changes (status, updated_at);
CREATE INDEX IF NOT EXISTS idx_engineering_changes_material ON engineering_changes (material_id);

-- 工程变更明细：引用 BOM / 物料 / 图文档；old_version 记录变更前版本，new_version 为应用后的目标版本
CREATE TABLE IF NOT EXISTS engineering_change_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  change_id INTEGER NOT NULL,
  item_type TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  item_code TEXT NOT NULL DEFAULT '',
  old_version TEXT NOT NULL DEFAULT '',
  new_version TEXT NOT NULL DEFAULT '',
  change_note TEXT NOT NULL DEFAULT '',
  applied_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_engineering_change_items_change ON engineering_change_items (change_id);
CREATE INDEX IF NOT EXISTS idx_engineering_change_items_item ON engineering_change_items (item_type, item_id);

-- CAPA 纠正预防措施：来源为检验单 / 不良处置 / 供应商 / 审计记录或其他，
-- 状态机 open → in_progress → pending_verify → closed，未关闭可作废；
-- verified_by / verified_at / verify_comment 记录最近一次验证或驳回的人、时间与意见
CREATE TABLE IF NOT EXISTS capa_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  source_number TEXT NOT NULL DEFAULT '',
  material_id INTEGER,
  supplier_id INTEGER,
  problem TEXT NOT NULL DEFAULT '',
  root_cause TEXT NOT NULL DEFAULT '',
  corrective_action TEXT NOT NULL DEFAULT '',
  preventive_action TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  verified_by TEXT NOT NULL DEFAULT '',
  verified_at TEXT NOT NULL DEFAULT '',
  verify_comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_capa_records_status ON capa_records (status, due_date);
CREATE INDEX IF NOT EXISTS idx_capa_records_source ON capa_records (source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_capa_records_material ON capa_records (material_id);

-- CAPA 措施日志：一条 CAPA 下的措施条目，记录内容、责任人与计划完成日期，
-- 状态机 open → done，完成后可重新打开；未完成且计划完成日期早于今天记为逾期。
-- 措施只留痕，不自动推进 CAPA 主记录状态；CAPA 关闭或作废后不再新增与完成措施
CREATE TABLE IF NOT EXISTS capa_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  capa_id INTEGER NOT NULL,
  action TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  completed_at TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_capa_actions_capa ON capa_actions (capa_id);
CREATE INDEX IF NOT EXISTS idx_capa_actions_status ON capa_actions (status, due_date);

-- 8D 报告：质量问题从 D1 成立团队到 D8 团队认可关闭的完整改进记录，
-- 来源可为检验单 / 不良处置 / 供应商 / 客户投诉或其他；D1-D8 八步内容单独存表，
-- 每步记录内容、责任人与计划完成日期，全部完成后才能关闭，关闭后保留历史快照
CREATE TABLE IF NOT EXISTS quality_8d_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  severity TEXT NOT NULL DEFAULT 'major',
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  source_number TEXT NOT NULL DEFAULT '',
  material_id INTEGER,
  supplier_id INTEGER,
  customer_name TEXT NOT NULL DEFAULT '',
  batch_no TEXT NOT NULL DEFAULT '',
  occurrence_date TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  closed_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_quality_8d_reports_status ON quality_8d_reports (status, due_date);
CREATE INDEX IF NOT EXISTS idx_quality_8d_reports_source ON quality_8d_reports (source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_quality_8d_reports_material ON quality_8d_reports (material_id);

-- 8D 八个步骤：phase 取 d1-d8，content 为这一步的完整描述，
-- status 取 pending / done；关闭 8D 前要求八步全部 done，避免漏步关闭
CREATE TABLE IF NOT EXISTS quality_8d_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id INTEGER NOT NULL,
  phase TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  completed_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT '',
  UNIQUE (report_id, phase)
);
CREATE INDEX IF NOT EXISTS idx_quality_8d_steps_report ON quality_8d_steps (report_id, phase);

-- BOM 版本快照：BOM 新建 / 编辑 / 状态变更与工程变更应用后写入头加明细的 JSON 副本，
-- 只追加不修改，用于版本历史与任意两个版本之间的差异对比；snapshot_json 是当时的只读副本，
-- 不随 BOM 后续修改变化，change_id 关联工程变更单
CREATE TABLE IF NOT EXISTS bom_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bom_id INTEGER NOT NULL,
  version TEXT NOT NULL DEFAULT '',
  effective_from TEXT NOT NULL DEFAULT '',
  effective_to TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  snapshot_json TEXT NOT NULL DEFAULT '{}',
  change_reason TEXT NOT NULL DEFAULT '',
  change_id INTEGER,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_bom_versions_bom_created ON bom_versions (bom_id, created_at);

-- 站内消息中心：审批待办、审批结论与系统通知；user_id 为指定接收人，
-- role 为按角色广播（user_id 为空时生效），read_at 为空表示未读；link_page / link_id
-- 指向来源页面与记录，消息中心据此跳转并定位单据（例如审批中心按审批申请 id 打开详情）。
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  role TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'system',
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  link_page TEXT NOT NULL DEFAULT '',
  link_id INTEGER,
  level TEXT NOT NULL DEFAULT 'info',
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_notifications_role_read ON notifications (role, read_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications (user_id, read_at);

-- MRP 计划运行与计划订单：一次缺料分析生成一个运行批次，计划订单持久化后可下达为工单/采购申请
CREATE TABLE IF NOT EXISTS mrp_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  period TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT '',
  source_id INTEGER,
  as_of TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planned',
  warnings_json TEXT NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_mrp_runs_created ON mrp_runs (created_at);
CREATE TABLE IF NOT EXISTS mrp_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER NOT NULL,
  number TEXT NOT NULL UNIQUE,
  line_no INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'make',
  level INTEGER NOT NULL DEFAULT 0,
  material_id INTEGER NOT NULL,
  material_code TEXT NOT NULL DEFAULT '',
  material_name TEXT NOT NULL DEFAULT '',
  spec TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  required_qty REAL NOT NULL DEFAULT 0,
  stock_qty REAL NOT NULL DEFAULT 0,
  in_transit_qty REAL NOT NULL DEFAULT 0,
  net_qty REAL NOT NULL DEFAULT 0,
  planned_qty REAL NOT NULL DEFAULT 0,
  due_date TEXT NOT NULL DEFAULT '',
  bom_id INTEGER,
  bom_code TEXT NOT NULL DEFAULT '',
  bom_version TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planned',
  work_order_id INTEGER,
  requisition_id INTEGER,
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_mrp_orders_run ON mrp_orders (run_id, line_no);
CREATE INDEX IF NOT EXISTS idx_mrp_orders_status ON mrp_orders (status, due_date);
CREATE INDEX IF NOT EXISTS idx_mrp_orders_material ON mrp_orders (material_id);

-- PLM 图文档文件版本：每次替换附件或版本变更追加一条不可变快照，支持历史下载与恢复
CREATE TABLE IF NOT EXISTS plm_document_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_id INTEGER NOT NULL,
  version TEXT NOT NULL DEFAULT 'A',
  file_name TEXT NOT NULL DEFAULT '',
  file_type TEXT NOT NULL DEFAULT '',
  file_size INTEGER NOT NULL DEFAULT 0,
  file_data TEXT NOT NULL DEFAULT '',
  change_note TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_plm_document_versions_doc ON plm_document_versions (document_id, created_at);
CREATE INDEX IF NOT EXISTS idx_plm_document_versions_version ON plm_document_versions (document_id, version);

-- 订单变更单：销售 / 采购 / 生产订单的变更申请与审批；before_json / after_json 保存
-- 创建时的订单头与明细完整快照（after 由服务端按可变更字段重建，未应用前不改原单）。
-- 状态机 draft → submitted → approved → applied，或 rejected / cancelled；应用后不可重复应用，
-- 订单已关闭、会计期间已结账或变更后数量低于已执行数量时拒绝应用。
-- 质量不良项模板：检验标准可从模板导入不良项，检验单仍保存快照
CREATE TABLE IF NOT EXISTS quality_defect_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  inspection_type TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_quality_defect_templates_type ON quality_defect_templates(inspection_type, status);

-- 研发项目模板：项目创建时带出阶段任务与里程碑
CREATE TABLE IF NOT EXISTS rnd_project_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  phase TEXT NOT NULL DEFAULT 'concept',
  tasks_json TEXT NOT NULL DEFAULT '[]',
  milestones_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 研发项目：项目主档、任务、阶段里程碑与交付物关联（BOM/图文档/工程变更）
CREATE TABLE IF NOT EXISTS rnd_projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  product_material_id INTEGER,
  owner TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planning',
  phase TEXT NOT NULL DEFAULT 'concept',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  budget REAL NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '',
  links_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_rnd_projects_status ON rnd_projects(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_rnd_projects_material ON rnd_projects(product_material_id);
CREATE TABLE IF NOT EXISTS rnd_project_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  seq INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  owner TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo',
  progress REAL NOT NULL DEFAULT 0,
  deliverable TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_rnd_project_tasks_project ON rnd_project_tasks(project_id, seq);
CREATE TABLE IF NOT EXISTS rnd_project_milestones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  seq INTEGER NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  plan_date TEXT NOT NULL DEFAULT '',
  actual_date TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  gate_role TEXT NOT NULL DEFAULT '',
  deliverable TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_rnd_project_milestones_project ON rnd_project_milestones(project_id, seq);

-- 生产材料单据：领料/补料/退料/倒冲独立单据，并与库存流水和会计凭证关联
CREATE TABLE IF NOT EXISTS production_material_docs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  doc_type TEXT NOT NULL,
  date TEXT NOT NULL,
  period TEXT NOT NULL,
  work_order_id INTEGER,
  work_order_number TEXT NOT NULL DEFAULT '',
  warehouse_id INTEGER,
  status TEXT NOT NULL DEFAULT 'posted',
  total_amount REAL NOT NULL DEFAULT 0,
  voucher_id INTEGER,
  voucher_number TEXT NOT NULL DEFAULT '',
  operator TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_production_material_docs_type ON production_material_docs(doc_type, date);
CREATE INDEX IF NOT EXISTS idx_production_material_docs_work_order ON production_material_docs(work_order_id);
CREATE TABLE IF NOT EXISTS production_material_doc_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_id INTEGER NOT NULL,
  material_id INTEGER NOT NULL,
  material_code TEXT NOT NULL DEFAULT '',
  material_name TEXT NOT NULL DEFAULT '',
  qty REAL NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0,
  operation_seq INTEGER NOT NULL DEFAULT 0,
  stock_txn_id INTEGER,
  remark TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_production_material_doc_lines_doc ON production_material_doc_lines(doc_id);

CREATE TABLE IF NOT EXISTS order_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  order_type TEXT NOT NULL,
  order_id INTEGER NOT NULL,
  order_number TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  before_json TEXT NOT NULL DEFAULT '{}',
  after_json TEXT NOT NULL DEFAULT '{}',
  applicant TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL DEFAULT '',
  approved_at TEXT,
  applied_at TEXT,
  reject_reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_order_changes_order ON order_changes (order_type, order_id);
CREATE INDEX IF NOT EXISTS idx_order_changes_status ON order_changes (status, updated_at);
CREATE INDEX IF NOT EXISTS idx_order_changes_type ON order_changes (order_type, created_at);

`
