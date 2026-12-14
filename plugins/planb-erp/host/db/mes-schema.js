/**
 * MES 车间执行扩展表结构。
 *
 * 与 ERP 主表共用同一 SQLite 账套：工单、物料、员工、客户/供应商继续引用 ERP 表，
 * MES 只新增工作中心、工艺路线、报工、质量事件与发货记录。
 */
export const MES_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS mes_work_centers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  capacity_per_day REAL NOT NULL DEFAULT 8,
  leader TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active',
  remark TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mes_process_routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE, material_id INTEGER NOT NULL,
  name TEXT NOT NULL, version TEXT NOT NULL DEFAULT 'A',
  status TEXT NOT NULL DEFAULT 'active', remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mes_process_operations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, route_id INTEGER NOT NULL,
  seq INTEGER NOT NULL, name TEXT NOT NULL, work_center_id INTEGER NOT NULL,
  standard_hours REAL NOT NULL DEFAULT 1, piece_rate REAL NOT NULL DEFAULT 0,
  remark TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mes_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT, number TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL, period TEXT NOT NULL,
  work_order_id INTEGER NOT NULL, operation_id INTEGER NOT NULL,
  operator_id INTEGER, work_center_id INTEGER,
  good_qty REAL NOT NULL DEFAULT 0, defect_qty REAL NOT NULL DEFAULT 0,
  defect_type TEXT NOT NULL DEFAULT '', defect_reason TEXT NOT NULL DEFAULT '',
  hours REAL NOT NULL DEFAULT 0, piece_rate REAL NOT NULL DEFAULT 0,
  piece_wage REAL NOT NULL DEFAULT 0, material_cost REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'posted', remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mes_operation_passes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL, period TEXT NOT NULL,
  work_order_id INTEGER NOT NULL, operation_id INTEGER NOT NULL,
  work_center_id INTEGER, station TEXT NOT NULL DEFAULT '',
  operator_id INTEGER, qty REAL NOT NULL DEFAULT 0,
  result TEXT NOT NULL DEFAULT 'pass',
  defect_type TEXT NOT NULL DEFAULT '', defect_reason TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mes_quality_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, report_id INTEGER,
  work_order_id INTEGER, operation_id INTEGER, material_id INTEGER,
  qty REAL NOT NULL DEFAULT 0, defect_type TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '', disposition TEXT NOT NULL DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'open', handler TEXT NOT NULL DEFAULT '',
  handled_at TEXT, remark TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS mes_shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, number TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL, period TEXT NOT NULL, sales_order_id INTEGER NOT NULL,
  customer_id INTEGER, qty REAL NOT NULL DEFAULT 0, amount REAL NOT NULL DEFAULT 0,
  carrier TEXT NOT NULL DEFAULT '', tracking_no TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'shipped', remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
-- 报工、质量与发货都是按期间、工单、状态高频筛选的明细表，补索引避免全表扫描。
CREATE INDEX IF NOT EXISTS idx_mes_reports_period ON mes_reports (period, date);
CREATE INDEX IF NOT EXISTS idx_mes_passes_work_order ON mes_operation_passes (work_order_id, operation_id);
CREATE INDEX IF NOT EXISTS idx_mes_passes_period ON mes_operation_passes (period, date);
CREATE INDEX IF NOT EXISTS idx_mes_reports_work_order ON mes_reports (work_order_id);
CREATE INDEX IF NOT EXISTS idx_mes_reports_operator ON mes_reports (operator_id);
CREATE INDEX IF NOT EXISTS idx_mes_quality_status ON mes_quality_events (status, disposition);
CREATE INDEX IF NOT EXISTS idx_mes_shipments_period ON mes_shipments (period, date);
CREATE INDEX IF NOT EXISTS idx_mes_operations_route ON mes_process_operations (route_id, seq);
`
