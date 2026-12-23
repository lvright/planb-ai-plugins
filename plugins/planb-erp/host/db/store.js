/**
 * 本地 SQLite 存储：打开、迁移、演示数据、存储位置切换与备份恢复，以及多组织账套。
 *
 * 数据库默认放在 <PLANB_HOME>/erp/data/planb-erp.sqlite；用户可在工作台
 * 把存储位置迁到任意可写目录，或直接打开已有的 .sqlite 文件。
 * 备份使用 SQLite 在线备份 API，复制期间的写入不会产生半截文件。
 * 每个组织是一份独立账套，升级前的单账套在首次启动时登记为默认组织，数据文件不动。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync, backup } from 'node:sqlite'
import { SCHEMA_SQL, SCHEMA_VERSION } from './schema.js'
import { MES_SCHEMA_SQL } from './mes-schema.js'
import { ensureMesSeed } from './mes-seed.js'
import { ensureCatalogSeed } from './catalog-seed.js'
import { OrganizationRegistry } from './org-registry.js'
import {
  all, get, int, nowStamp, pad, run, text, today, transaction,
} from '../services/common.js'
import { ensureSalesPurchaseSeed, seedDatabase, seedOrganization } from './seed.js'
import { ensurePurchaseInquirySeed } from '../services/purchase-inquiries.js'
import { ensureSalesContractSeed } from '../services/sales-contracts.js'
import { ensureSubcontractSeed } from '../services/subcontracting.js'
import {
  backfillApprovalAssignments, backfillEngineeringChangeApprovals, backfillOrderApprovalStatus, ensureApprovalsSeed,
} from '../services/approvals.js'
import { backfillPurchaseRequisitionFlow, ensureApprovalFlowSeed } from '../services/approval-flows.js'
import { ensurePlmSeed } from '../services/plm.js'
import { ensureEngineeringChangeSeed } from '../services/engineering-changes.js'
import { ensureBomVersionsBackfill } from '../services/boms.js'
import { ensureCapaSeed } from '../services/qms.js'
import { ensureInventoryLots } from '../services/inventory.js'
import { ensureAuthSeed } from '../services/auth.js'

const DB_FILE = 'planb-erp.sqlite'
const SETTINGS_FILE = 'storage.json'
const MAX_AUTO_BACKUPS = 30

/** 系统内置回退身份：账套没有启用用户时作为当前操作员，权限等同管理员。 */
export const SYSTEM_USER = {
  id: 0,
  username: 'system',
  display_name: '系统管理员',
  role: 'admin',
  status: 'active',
}

/** 角色字典：界面下拉、权限矩阵、roles 表种子与审计共用一份标签，避免各处重复维护。 */
export const ROLES = [
  { id: 'admin', label: '系统管理员', description: '拥有全部系统设置、业务单据与财务权限' },
  { id: 'accountant', label: '会计', description: '凭证与结账、业务单据、收付款与出纳权限，不能维护系统设置' },
  { id: 'cashier', label: '出纳', description: '仅收付款与出纳权限，不能录入凭证与业务单据' },
  { id: 'viewer', label: '查看者', description: '只读账号：可查询所有列表与报表，没有写权限' },
]

/**
 * 最小权限矩阵：GET 不设限，写接口按业务域收敛到角色集合。
 * key 同时是 bootstrap/auth 返回给前端 can(permission) 与 AI 写工具的判断依据。
 */
export const PERMISSIONS = [
  { key: 'system.manage', label: '系统设置', roles: ['admin'] },
  { key: 'accounting.write', label: '凭证与结账', roles: ['admin', 'accountant'] },
  { key: 'finance.cash', label: '收付款与出纳', roles: ['admin', 'accountant', 'cashier'] },
  { key: 'business.write', label: '业务单据', roles: ['admin', 'accountant'] },
]

const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']

/** 去掉查询串与 /erp/api 前缀，权限规则只关心业务路径。 */
function normalizeRoutePath(input) {
  let target = text(input)
  const index = target.indexOf('?')
  if (index >= 0) target = target.slice(0, index)
  if (target.startsWith('/erp/api')) target = target.slice('/erp/api'.length)
  if (!target.startsWith('/')) target = '/' + target
  return target
}

/**
 * 写接口路径 → 权限分组，按顺序取第一个命中的规则。
 * 登录与个人会话接口不设权限；账号、角色与员工账户关联接口归系统设置；未列出的写操作按业务单据处理。
 * 会计期间新建属于账套设置，结账/反结账与结转属于会计写，因此两条规则有先后。
 */
const ROUTE_PERMISSIONS = [
  // 登录与个人会话接口不校验权限；账号、角色与员工账户关联需要系统设置权限
  { pattern: /^\/auth\/(login|login-meta|logout|me|change-password)$/, permission: null },
  { pattern: /^\/auth(\/|$)/, permission: 'system.manage' },
  // 登录页与顶栏切换组织时不依赖当前账套的身份：切换后当前操作员被清空，必须重新登录
  { pattern: /^\/organizations\/[^/]+\/switch$/, permission: null },
  // 消息中心：读取与标记本人消息已读都是个人消息状态，不涉及业务数据写入，所有启用账号可用
  { pattern: /^\/notifications(\/|$)/, permission: null },
  { pattern: /^\/company(\/|$)/, permission: 'system.manage' },
  // 打印品牌（Logo / 公司抬头 / 页脚）属于账套级设置，仅系统管理员可修改
  { pattern: /^\/print-settings(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/organizations(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/storage(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/demo(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/code-rules(\/|$)/, permission: 'system.manage' },
  // 审批流程配置与单据来源管控属于账套设置，只有系统管理员可以修改；读取不设限
  { pattern: /^\/approval-flows(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/doc-policies(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/basedata\/users(\/|$)/, permission: 'system.manage' },
  { pattern: /^\/accounting\/periods$/, permission: 'system.manage' },
  { pattern: /^\/accounting(\/|$)/, permission: 'accounting.write' },
  { pattern: /^\/(ar\/receipts|ap\/payments|cash)(\/|$)/, permission: 'finance.cash' },
  { pattern: /^\/(sales|purchase|inventory|production|quality|mes|flow|budget|assets|tax|cost|payroll|ar|ap|reports|trace)(\/|$)/, permission: 'business.write' },
  // 审批中心：写操作按业务单据权限，审批动作在服务层再校验审批角色与职责分离
  { pattern: /^\/approvals(\/|$)/, permission: 'business.write' },
  // PLM 图文档与工程变更：与业务单据同一档写权限，状态机与审批人校验在服务层
  { pattern: /^\/(plm|engineering)(\/|$)/, permission: 'business.write' },
  { pattern: /^\/basedata(\/|$)/, permission: 'business.write' },
]

const DEFAULT_WRITE_PERMISSION = 'business.write'

export function permissionOfKey(input) {
  const target = text(input)
  return PERMISSIONS.find((item) => item.key === target) || null
}

/** 写接口路径对应的权限；返回 null 表示该接口不校验权限（认证类）。 */
export function permissionOfRoute(input) {
  const target = normalizeRoutePath(input)
  for (const rule of ROUTE_PERMISSIONS) {
    if (!rule.pattern.test(target)) continue
    return rule.permission ? permissionOfKey(rule.permission) : null
  }
  return permissionOfKey(DEFAULT_WRITE_PERMISSION)
}

/** 用户行统一补齐类型，并把未知角色降级为查看者，避免脏数据拿到写权限。 */
function normalizeUser(row) {
  const role = ROLES.some((item) => item.id === text(row.role)) ? text(row.role) : 'viewer'
  const departmentId = row.department_id === null || row.department_id === undefined || row.department_id === ''
    ? null
    : int(row.department_id)
  const employeeId = row.employee_id === null || row.employee_id === undefined || row.employee_id === ''
    ? null
    : int(row.employee_id)
  return {
    id: int(row.id),
    username: text(row.username),
    display_name: text(row.display_name, text(row.username)),
    role,
    department_id: departmentId,
    employee_id: employeeId,
    email: text(row.email),
    mobile: text(row.mobile),
    last_login: text(row.last_login),
    status: text(row.status, 'active'),
  }
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function isDir(target) {
  try { return fs.statSync(target).isDirectory() } catch { return false }
}

function isFile(target) {
  try { return fs.statSync(target).isFile() } catch { return false }
}

function expandHome(value) {
  const input = text(value)
  if (!input) return ''
  if (input === '~') return os.homedir()
  if (input.startsWith('~/')) return path.join(os.homedir(), input.slice(2))
  return input
}

export function resolveDataRoot(pluginDir) {
  const explicit = text(process.env.PLANB_HOME) || text(process.env.PLANB_USER_DATA)
  if (text(pluginDir)) {
    const parent = path.dirname(path.resolve(pluginDir))
    if (path.basename(parent) === 'plugins') {
      return path.join(path.dirname(parent), 'erp')
    }
    return path.join(path.resolve(pluginDir), '.erp-data')
  }
  if (explicit) return path.join(expandHome(explicit), 'erp')
  return path.join(os.homedir(), '.planb-dsh', 'erp')
}

export function normalizeDbPath(input, root) {
  const raw = expandHome(input)
  if (!raw) return path.join(root, 'data', DB_FILE)
  const resolved = path.resolve(raw)
  if (isDir(resolved)) return path.join(resolved, DB_FILE)
  if (!path.extname(resolved)) return path.join(resolved, DB_FILE)
  return resolved
}

function fileInfo(file) {
  try {
    const stat = fs.statSync(file)
    return { exists: true, size: stat.size, mtime: new Date(stat.mtimeMs).toISOString() }
  } catch {
    return { exists: false, size: 0, mtime: '' }
  }
}

function listBackupFiles(dir) {
  if (!isDir(dir)) return []
  const rows = []
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.sqlite')) continue
    const file = path.join(dir, name)
    const info = fileInfo(file)
    if (!info.exists) continue
    rows.push({ name, path: file, size: info.size, mtime: info.mtime })
  }
  rows.sort((a, b) => String(b.mtime).localeCompare(String(a.mtime)))
  return rows
}

function validateDatabase(file) {
  if (!isFile(file)) throw new Error('文件不存在：' + file)
  const probe = new DatabaseSync(file, { readOnly: true })
  try {
    const row = probe.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'company'").get()
    if (!row) throw new Error('该文件不是 ERP 数据库：缺少 company 表。')
    const meta = probe.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").get()
    if (!meta) throw new Error('该文件不是有效的 ERP 数据库：缺少元数据。')
  } finally {
    try { probe.close() } catch { /* 只读探测的关闭失败可忽略 */ }
  }
  return true
}

/** 旧账套补列：新增的业务关联字段只能用 ALTER TABLE 追加，CREATE TABLE IF NOT EXISTS 不会改既有表。 */
const APPENDED_COLUMNS = [
  ['sales_orders', 'quotation_id', 'INTEGER'],
  ['purchase_orders', 'requisition_id', 'INTEGER'],
  ['quality_inspections', 'standard_id', 'INTEGER'],
  ['purchase_orders', 'inquiry_id', 'INTEGER'],
  ['sales_orders', 'contract_id', 'INTEGER'],
  // 报检联动：来源单据的检验状态，旧账套补列后默认未报检
  ['purchase_inbounds', 'inspection_status', "TEXT NOT NULL DEFAULT 'none'"],
  ['work_orders', 'inspection_status', "TEXT NOT NULL DEFAULT 'none'"],
  // 不良处置：检验单的处置进度，旧账套补列后默认未处置（none / partial / done）
  ['quality_inspections', 'disposition_status', "TEXT NOT NULL DEFAULT 'none'"],
  // 序列号台账：库存单据明细保存逗号分隔的序列号文本，旧账套补列后默认空
  ['inventory_bill_lines', 'serial_nos', "TEXT NOT NULL DEFAULT ''"],
  // 序列号扩展到采购入库与销售出库：明细同样保存逗号分隔的序列号文本
  ['purchase_inbound_lines', 'serial_nos', "TEXT NOT NULL DEFAULT ''"],
  ['sales_outbound_lines', 'serial_nos', "TEXT NOT NULL DEFAULT ''"],
  // 工程变更应用：BOM 生效区间与审批人，旧账套补列后默认空表示未登记
  ['boms', 'effective_from', "TEXT NOT NULL DEFAULT ''"],
  ['boms', 'effective_to', "TEXT NOT NULL DEFAULT ''"],
  ['boms', 'approved_by', "TEXT NOT NULL DEFAULT ''"],
  ['boms', 'approved_at', "TEXT NOT NULL DEFAULT ''"],
  // 审批联动：销售订单与采购订单记录最新审批结论，旧账套补列后由打开账套时的回填补齐
  ['sales_orders', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  ['purchase_orders', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  // 多节点审批：节点快照、当前节点与当前审批人；旧账套补列后由打开账套时的回填按 approver_role 补齐
  ['approval_requests', 'nodes_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['approval_requests', 'current_node_index', 'INTEGER NOT NULL DEFAULT 0'],
  ['approval_requests', 'assigned_role', "TEXT NOT NULL DEFAULT ''"],
  ['approval_requests', 'assigned_user_id', 'INTEGER'],
  ['approval_requests', 'ai_precheck_status', "TEXT NOT NULL DEFAULT ''"],
  ['approval_requests', 'ai_precheck_json', "TEXT NOT NULL DEFAULT ''"],
  // 登录与账号关系：旧账套的密码会在打开时按演示密码补齐，员工反向关联由账号保存维护
  ['users', 'password_hash', "TEXT NOT NULL DEFAULT ''"],
  ['users', 'password_salt', "TEXT NOT NULL DEFAULT ''"],
  ['users', 'employee_id', 'INTEGER'],
  ['users', 'email', "TEXT NOT NULL DEFAULT ''"],
  ['users', 'mobile', "TEXT NOT NULL DEFAULT ''"],
  ['users', 'last_login', "TEXT NOT NULL DEFAULT ''"],
  ['employees', 'user_id', 'INTEGER'],
  // PLM 图文档附件：file_data 存 base64，file_type / file_size 供列表与详情展示；旧账套补列后默认无附件
  ['plm_documents', 'file_data', "TEXT NOT NULL DEFAULT ''"],
  ['plm_documents', 'file_type', "TEXT NOT NULL DEFAULT ''"],
  ['plm_documents', 'file_size', 'INTEGER NOT NULL DEFAULT 0'],
  // 批次属性与条码：生产日期 / 有效期 / 质检状态 / 唯一条码；旧账套补列后默认空或待检
  ['inventory_lots', 'production_date', "TEXT NOT NULL DEFAULT ''"],
  ['inventory_lots', 'expiry_date', "TEXT NOT NULL DEFAULT ''"],
  ['inventory_lots', 'quality_status', "TEXT NOT NULL DEFAULT 'pending'"],
  ['inventory_lots', 'barcode', "TEXT NOT NULL DEFAULT ''"],
  // PLM 图文档关联 BOM（物料关联沿用 material_id）
  ['plm_documents', 'bom_id', 'INTEGER'],
  // 统一审批覆盖：报价、合同、销售/采购价格政策、委外订单记录最新审批结论
  ['sales_quotations', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  ['sales_contracts', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  ['sales_prices', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  ['purchase_prices', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  ['subcontract_orders', 'approval_status', "TEXT NOT NULL DEFAULT 'none'"],
  // 质量检验方案的不良项清单与检验单实测不良项记录（JSON 数组，均为按标准快照）
  ['quality_standards', 'defect_items_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['quality_inspections', 'defect_items_json', "TEXT NOT NULL DEFAULT '[]'"],
  // 倒冲工序：BOM 用料行记录归属工序号，工单展开用料时继承；0 表示通用工序（不参与按工序筛选）
  ['bom_lines', 'operation_seq', 'INTEGER NOT NULL DEFAULT 0'],
  ['work_order_materials', 'operation_seq', 'INTEGER NOT NULL DEFAULT 0'],
  // 工单工序排工：工作中心 / 计件工价快照与工序起止时间；工单记录当前工序与当前过站工位
  ['work_order_operations', 'work_center_id', 'INTEGER'],
  ['work_order_operations', 'piece_rate', 'REAL NOT NULL DEFAULT 0'],
  ['work_order_operations', 'started_at', "TEXT NOT NULL DEFAULT ''"],
  ['work_order_operations', 'finished_at', "TEXT NOT NULL DEFAULT ''"],
  ['work_orders', 'current_operation_id', 'INTEGER'],
  ['work_orders', 'current_station', "TEXT NOT NULL DEFAULT ''"],
  ['mes_operation_passes', 'defect_type', "TEXT NOT NULL DEFAULT ''"],
  ['mes_operation_passes', 'defect_reason', "TEXT NOT NULL DEFAULT ''"],
  // 研发项目：来源销售订单与创建模板；BOM 用料行：绑定图纸（PLM 图文档）
  ['rnd_projects', 'template_id', 'INTEGER'],
  ['rnd_projects', 'sales_order_id', 'INTEGER'],
  ['bom_lines', 'document_id', 'INTEGER'],
]

function ensureAppendedColumns(db) {
  let added = 0
  for (const [table, column, type] of APPENDED_COLUMNS) {
    let columns = []
    try { columns = db.prepare('SELECT name FROM pragma_table_info(?)').all(table) } catch { columns = [] }
    if (!columns.length || columns.some((row) => row.name === column)) continue
    db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' ' + type)
    added += 1
  }
  return added
}

/** 账号与员工一对一：employee_id 唯一索引必须等补列之后才能创建，旧账套升级顺序不能颠倒。 */
function ensureInventoryLotIndexes(db) {
  try {
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_lots_barcode ON inventory_lots(barcode) WHERE barcode <> ''")
    return { ok: true }
  } catch (error) {
    // 历史脏数据存在重复条码时索引建不起来，服务层仍逐次校验唯一性
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

function ensureAuthIndexes(db) {
  try {
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_erp_users_employee ON users(employee_id) WHERE employee_id IS NOT NULL')
  } catch (error) {
    // 历史脏数据存在重复关联时索引建不起来，账号保存仍会做服务层唯一校验
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
  return { ok: true }
}

function ensureUniqueMaterialBarcodes(db) {
  const rows = db.prepare('SELECT id, code, barcode FROM materials ORDER BY id').all()
  if (!rows.length) return 0
  const used = new Set()
  const changed = []
  for (const row of rows) {
    const barcode = String(row.barcode || '').trim()
    if (barcode && !used.has(barcode)) {
      used.add(barcode)
      continue
    }
    let seed = 1000000000 + ((Number(row.id) * 7919 + String(row.code).length * 137) % 8000000000)
    let candidate = '69' + String(seed).slice(0, 11)
    while (used.has(candidate)) {
      seed += 1
      candidate = '69' + String(seed).slice(0, 11)
    }
    used.add(candidate)
    changed.push({ id: Number(row.id), barcode: candidate })
  }
  if (!changed.length) return 0
  const update = db.prepare('UPDATE materials SET barcode = ? WHERE id = ?')
  db.exec('BEGIN')
  try {
    for (const item of changed) update.run(item.barcode, item.id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return changed.length
}

/**
 * 质量检验标准演示数据：方案表为空且演示物料存在时补齐，
 * 供旧账套升级后直接体验检验单引用方案；物料为空代表通用方案。
 */
function ensureQualityStandardSeed(db) {
  const probe = get(db, "SELECT code FROM materials WHERE code = 'RM-PCB-003'")
  if (!probe) return 0
  const existing = get(db, 'SELECT COUNT(*) AS n FROM quality_standards')
  if (existing && Number(existing.n) > 0) return 0
  const items = (list) => JSON.stringify(list)
  const standards = [
    {
      code: 'QS-0001', name: '来料检验通用标准', type: 'incoming', material: '', aql: 1, sample_size: 50,
      status: 'active', remark: '电子料来料检验通用方案，不绑定物料表示全部来料通用',
      items: items([
        { name: '外观检查', standard: '无划伤、氧化、变形与污染', method: '目视' },
        { name: '尺寸抽检', standard: '关键尺寸符合图纸公差要求', method: '卡尺/千分尺' },
        { name: '包装标识', standard: '标签与送货单一致，批次可追溯', method: '目视核对' },
      ]),
    },
    {
      code: 'QS-0002', name: '线束成品检验标准', type: 'final', material: 'FG-HARNESS-104', aql: 0.65, sample_size: 20,
      status: 'active', remark: '线束总成成品检验方案，只适用于该成品',
      items: items([
        { name: '外观与标识', standard: '无破损，标签型号规格清晰', method: '目视' },
        { name: '导通测试', standard: '全部回路导通且相邻端子无短路', method: '导通测试仪' },
        { name: '长度检验', standard: '成品长度在 995–1005 mm 之间', method: '卷尺', lower: 995, upper: 1005 },
      ]),
    },
    {
      code: 'QS-0003', name: '出货检验通用标准', type: 'outgoing', material: '', aql: 1.5, sample_size: 20,
      status: 'active', remark: '出货抽检通用方案',
      items: items([
        { name: '包装完整性', standard: '外箱无破损、封口完好、数量与出货单一致', method: '目视' },
        { name: '标签与单据', standard: '唛头、条码标签、出货单据齐全且一致', method: '核对' },
        { name: '产品外观', standard: '无明显外观缺陷', method: '目视' },
      ]),
    },
  ]
  let added = 0
  for (const standard of standards) {
    const material = standard.material ? get(db, 'SELECT id FROM materials WHERE code = ?', [standard.material]) : null
    if (standard.material && !material) continue
    run(db, `INSERT INTO quality_standards (code, name, type, material_id, aql, sample_size, status, items_json, remark, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      standard.code, standard.name, standard.type, material ? Number(material.id) : null,
      standard.aql, standard.sample_size, standard.status, standard.items, standard.remark, nowStamp(),
    ])
    added += 1
  }
  // 演示检验单回填方案引用：来料单引用通用来料方案，成品单引用线束成品方案
  const links = [['IQC-202612-0001', 'QS-0001'], ['FQC-202612-0001', 'QS-0002']]
  for (const [number, code] of links) {
    const standard = get(db, 'SELECT id FROM quality_standards WHERE code = ?', [code])
    if (!standard) continue
    run(db, 'UPDATE quality_inspections SET standard_id = ? WHERE number = ? AND standard_id IS NULL', [Number(standard.id), number])
  }
  return added
}

/** 演示检验标准的不良项：旧账套列刚补出时回填为空字符串，这里按标准编码幂等补齐。 */
function ensureQualityDefectSeed(db) {
  const presets = {
    'QS-0001': [
      { code: 'D-01', name: '外观划伤', severity: 'minor', note: '表面划伤、压痕' },
      { code: 'D-02', name: '氧化污染', severity: 'major', note: '引脚氧化或污染' },
      { code: 'D-03', name: '尺寸超差', severity: 'major', note: '关键尺寸超出图纸公差' },
      { code: 'D-04', name: '包装破损', severity: 'minor', note: '外包装破损或标识缺失' },
    ],
    'QS-0002': [
      { code: 'D-11', name: '端子松动', severity: 'major', note: '端子压接不牢或退针' },
      { code: 'D-12', name: '导通不良', severity: 'critical', note: '回路不通或短路' },
      { code: 'D-13', name: '长度超差', severity: 'major', note: '成品长度超出规格' },
      { code: 'D-14', name: '标签错误', severity: 'minor', note: '型号或批次标签不一致' },
    ],
    'QS-0003': [
      { code: 'D-21', name: '包装破损', severity: 'major', note: '外箱破损、封口不完整' },
      { code: 'D-22', name: '标签单据错误', severity: 'major', note: '唛头、条码或出货单据不一致' },
      { code: 'D-23', name: '外观脏污', severity: 'minor', note: '产品表面脏污或异物' },
    ],
  }
  let updated = 0
  for (const code of Object.keys(presets)) {
    const row = get(db, 'SELECT id, defect_items_json FROM quality_standards WHERE code = ?', [code])
    if (!row) continue
    const current = text(row.defect_items_json)
    if (current && current !== '[]') continue
    run(db, 'UPDATE quality_standards SET defect_items_json = ? WHERE id = ?', [JSON.stringify(presets[code]), Number(row.id)])
    updated += 1
  }
  return updated
}

/**
 * SPC 过程能力演示样本：检验项结果表为空且演示检验单存在时，
 * 给演示标准 QS-0002 的长度检查项补 5 个数值实测值（995–1005 mm 之间），
 * 让「SPC 分析」页打开即能看到过程能力；不改变检验单的状态、数量与结论。
 * 写入后落 app_meta 标记，重复打开账套与旧账套升级都幂等。
 */
function ensureQualitySpcSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'quality_spc_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const existing = get(db, 'SELECT COUNT(*) AS n FROM quality_inspection_results')
  if (existing && Number(existing.n) > 0) return { seeded: false, reason: '已有检验项结果' }
  const standard = get(db, "SELECT * FROM quality_standards WHERE code = 'QS-0002'")
  const inspection = get(db, "SELECT * FROM quality_inspections WHERE number = 'FQC-202612-0001'")
  if (!standard || !inspection) return { seeded: false, reason: '缺少演示标准或演示检验单' }
  let items = []
  try { items = JSON.parse(text(standard.items_json, '[]')) } catch { items = [] }
  if (!Array.isArray(items)) items = []
  let itemIndex = items.findIndex((item) => item && text(item.name) === '长度检验')
  if (itemIndex < 0) {
    itemIndex = items.findIndex((item) => item && (item.lower !== undefined || item.upper !== undefined))
  }
  if (itemIndex < 0) return { seeded: false, reason: '演示标准缺少长度检查项' }
  const item = items[itemIndex] && typeof items[itemIndex] === 'object' ? items[itemIndex] : {}
  const lower = item.lower === undefined || item.lower === null || item.lower === '' ? null : Number(item.lower)
  const upper = item.upper === undefined || item.upper === null || item.upper === '' ? null : Number(item.upper)
  const samples = ['1000', '1002', '998', '1003', '1001']
  return transaction(db, () => {
    let added = 0
    for (const measured of samples) {
      run(db, `INSERT INTO quality_inspection_results (inspection_id, item_index, item_name, standard, method,
        lower_limit, upper_limit, measured_value, result, remark, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pass', ?, ?)`, [
        Number(inspection.id), itemIndex, text(item.name), text(item.standard), text(item.method),
        Number.isFinite(lower) ? lower : null, Number.isFinite(upper) ? upper : null,
        measured, 'SPC 演示样本', nowStamp(),
      ])
      added += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('quality_spc_seed', '1')")
    return { seeded: added > 0, samples: added }
  })
}

/** 只读探测已有账套的公司档案，用于把升级前的账套登记为默认组织。 */
function probeCompany(file) {
  if (!isFile(file)) return null
  let probe = null
  try {
    probe = new DatabaseSync(file, { readOnly: true })
    const row = probe.prepare('SELECT * FROM company WHERE id = 1').get()
    return row || null
  } catch {
    return null
  } finally {
    try { if (probe) probe.close() } catch { /* 只读探测的关闭失败可忽略 */ }
  }
}

/** 对外暴露的组织结构，隐藏内部账套文件路径。 */
function toPublicOrganization(org) {
  if (!org) return null
  return {
    id: Number(org.id),
    code: text(org.code),
    name: text(org.name),
    short_name: text(org.short_name),
    parent_id: org.parent_id === null || org.parent_id === undefined || org.parent_id === '' ? null : Number(org.parent_id),
    base_currency: text(org.base_currency, 'CNY'),
    status: text(org.status, 'active'),
    company: org.company && typeof org.company === 'object' ? org.company : {},
  }
}

const ORGANIZATION_CODE_FIELDS = [
  'name', 'short_name', 'code', 'tax_no', 'address', 'phone', 'legal_person', 'industry',
  'base_currency', 'start_period', 'current_period', 'fiscal_year', 'invoice_title',
  'bank_name', 'bank_account',
]

export class ErpStore {
  constructor(options = {}) {
    this.pluginDir = text(options.pluginDir)
    this.config = options.config && typeof options.config === 'object' ? options.config : {}
    this.logger = options.logger || { info: () => undefined, warn: () => undefined, error: () => undefined }
    this.root = resolveDataRoot(this.pluginDir)
    this.dataDir = path.join(this.root, 'data')
    this.defaultBackupDir = path.join(this.root, 'backups')
    this.settingsFile = path.join(this.root, SETTINGS_FILE)
    this.organizationDir = path.join(this.dataDir, 'organizations')
    this.registry = null
    this.db = null
    this.settings = null
  }

  loadSettings() {
    ensureDir(this.root)
    ensureDir(this.dataDir)
    ensureDir(this.defaultBackupDir)
    let saved = {}
    if (isFile(this.settingsFile)) {
      try { saved = JSON.parse(fs.readFileSync(this.settingsFile, 'utf8')) || {} } catch { saved = {} }
    }
    const configBackup = text(this.config.backupDir)
    const backupDir = text(saved.backupDir) || (configBackup ? path.resolve(expandHome(configBackup)) : this.defaultBackupDir)
    const dbPath = text(saved.dbPath) ? path.resolve(expandHome(saved.dbPath)) : path.join(this.dataDir, DB_FILE)
    const autoBackup = this.config.autoBackup === undefined
      ? (saved.autoBackup === undefined ? true : saved.autoBackup !== false)
      : this.config.autoBackup !== false
    this.settings = {
      dbPath,
      backupDir,
      autoBackup,
      lastAutoBackup: text(saved.lastAutoBackup),
      lastBackupFile: text(saved.lastBackupFile),
      lastBackupAt: text(saved.lastBackupAt),
    }
    return this.settings
  }

  saveSettings(patch = {}) {
    this.settings = { ...this.settings, ...patch }
    ensureDir(this.root)
    fs.writeFileSync(this.settingsFile, JSON.stringify(this.settings, null, 2), 'utf8')
    return this.settings
  }

  open() {
    this.loadSettings()
    this.ensureRegistry()
    return this.openAt(this.organizationTargetPath())
  }

  /** 组织注册表按需打开；升级前的单账套会被登记成默认组织，数据文件保持不变。 */
  ensureRegistry() {
    if (this.registry && this.registry.isOpen()) return this.registry
    ensureDir(this.root)
    ensureDir(this.dataDir)
    ensureDir(this.defaultBackupDir)
    this.registry = new OrganizationRegistry({ root: this.root, logger: this.logger })
    this.registry.open()
    this.ensureDefaultOrganization()
    return this.registry
  }

  ensureDefaultOrganization() {
    const organizations = this.registry.list()
    if (organizations.length) {
      if (!this.registry.currentId()) this.registry.setCurrentId(organizations[0].id)
      return organizations[0]
    }
    const company = probeCompany(this.settings.dbPath) || {}
    const record = this.registry.insert({
      code: text(company.code, 'ORG-001'),
      name: text(company.name, '默认组织'),
      short_name: text(company.short_name, text(company.name, '默认组织')),
      parent_id: null,
      base_currency: text(company.base_currency, 'CNY'),
      status: 'active',
      db_file: this.settings.dbPath,
      company: company || {},
    })
    this.registry.setCurrentId(record.id)
    this.logger.info('ERP 多组织：现有账套已登记为默认组织（id=' + record.id + '）')
    return record
  }

  /** 打开哪个账套：以当前组织的登记路径为准；路径失效时退回设置里的账套路径。 */
  organizationTargetPath() {
    const currentId = this.registry ? this.registry.currentId() : 0
    const org = currentId && this.registry ? this.registry.get(currentId) : null
    const settingsPath = this.settings.dbPath
    if (!org) return settingsPath
    const orgFile = text(org.db_file)
    if (!orgFile) return settingsPath
    const resolved = path.resolve(orgFile)
    if (isFile(resolved)) return resolved
    if (isFile(settingsPath)) return settingsPath
    return resolved
  }

  openAt(file) {
    const target = path.resolve(file)
    this.ensureRegistry()
    ensureDir(path.dirname(target))
    const fresh = !isFile(target)
    const db = new DatabaseSync(target)
    try {
      db.exec('PRAGMA journal_mode = WAL')
      db.exec('PRAGMA synchronous = NORMAL')
      db.exec('PRAGMA foreign_keys = ON')
      db.exec('PRAGMA busy_timeout = 5000')
      db.exec(SCHEMA_SQL)
      if (MES_SCHEMA_SQL) db.exec(MES_SCHEMA_SQL)
      const appendedColumns = ensureAppendedColumns(db)
      if (appendedColumns) this.logger.info('ERP 旧账套已补齐 ' + appendedColumns + ' 个业务关联字段')
      ensureAuthIndexes(db)
      ensureInventoryLotIndexes(db)
      this.db = db
      const version = get(db, "SELECT value FROM app_meta WHERE key = 'schema_version'")
      if (!version) {
        run(db, "INSERT INTO app_meta (key, value) VALUES ('schema_version', ?)", [String(SCHEMA_VERSION)])
      } else if (Number(version.value) < SCHEMA_VERSION) {
        // 只追加表/列的升级：结构由 SCHEMA_SQL 的 IF NOT EXISTS 补齐，这里只推进版本号。
        run(db, "UPDATE app_meta SET value = ? WHERE key = 'schema_version'", [String(SCHEMA_VERSION)])
        this.logger.info('ERP 数据库结构已升级到版本 ' + SCHEMA_VERSION)
      }
      const seeded = get(db, "SELECT value FROM app_meta WHERE key = 'seeded'")
      if (!seeded || seeded.value !== '1') {
        try {
          seedDatabase(db, { fresh: true })
          run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_at', ?)", [nowStamp()])
        } catch (error) {
          try { db.close() } catch { /* 已关闭 */ }
          this.db = null
          for (const suffix of ['', '-wal', '-shm']) {
            try { fs.unlinkSync(target + suffix) } catch { /* 不存在的文件可忽略 */ }
          }
          throw new Error('初始化演示数据失败：' + String(error && error.message ? error.message : error))
        }
      }
      try { ensureCatalogSeed(db) } catch (error) { this.logger.warn('ERP 基础目录初始化失败：' + String(error)) }
      const seedVersion = get(db, "SELECT value FROM app_meta WHERE key = 'seed_version'")
      // 新组织账套是空账，MES 演示数据绑定演示物料与工单，这里不注入
      if (!seedVersion || seedVersion.value !== 'org-init') {
        try { ensureMesSeed(db) } catch (error) { this.logger.warn('MES 演示数据初始化失败：' + String(error)) }
      }
      // 售前报价、采购申请与价格政策按演示基础档案是否存在跳过，旧账套升级后自动补齐
      try { ensureSalesPurchaseSeed(db) } catch (error) { this.logger.warn('ERP 售前与采购申请演示数据初始化失败：' + String(error)) }
      // 采购询价演示数据同样幂等补齐：已有同单号跳过，缺演示物料/供应商的空账套整体跳过
      try { ensurePurchaseInquirySeed(db) } catch (error) { this.logger.warn('ERP 采购询价演示数据初始化失败：' + String(error)) }
      // 销售合同演示数据：旧账套补表补列后按单号幂等补齐，并把演示订单挂到执行中的合同
      try {
        const contracts = ensureSalesContractSeed(db)
        if (contracts && contracts.seeded) this.logger.info('ERP 销售合同演示数据已补齐 ' + contracts.contracts + ' 张，关联订单 ' + contracts.linked_orders + ' 张')
      } catch (error) { this.logger.warn('ERP 销售合同演示数据初始化失败：' + String(error)) }
      // 检验标准演示方案同样按需补齐，并在旧账套里回填演示检验单的方案引用
      try {
        const standards = ensureQualityStandardSeed(db)
        if (standards) this.logger.info('ERP 检验标准演示数据已补齐 ' + standards + ' 个方案')
      } catch (error) { this.logger.warn('ERP 检验标准演示数据初始化失败：' + String(error)) }
      // 演示检验标准不良项：旧账套新补列时回填，用户已维护的不良项不覆盖
      try {
        const defects = ensureQualityDefectSeed(db)
        if (defects) this.logger.info('ERP 检验标准不良项演示数据已补齐 ' + defects + ' 个方案')
      } catch (error) { this.logger.warn('ERP 检验标准不良项初始化失败：' + String(error)) }
      // SPC 过程能力演示样本：检验项结果为空时给演示成品检验单的长度检查项补 5 个实测值
      try {
        const spc = ensureQualitySpcSeed(db)
        if (spc && spc.seeded) this.logger.info('ERP SPC 过程能力演示样本已补齐 ' + spc.samples + ' 个')
      } catch (error) { this.logger.warn('ERP SPC 演示样本初始化失败：' + String(error)) }
      // 质量 CAPA 演示数据：旧账套补表后按演示检验单/供应商/物料幂等补齐 1 条待处理与 1 条进行中（后者已逾期）
      try {
        const capa = ensureCapaSeed(db)
        if (capa && capa.seeded) this.logger.info('ERP 质量 CAPA 演示数据已补齐 ' + capa.records + ' 条')
      } catch (error) { this.logger.warn('ERP 质量 CAPA 演示数据初始化失败：' + String(error)) }
      // 审批流程：旧账套补表后按内置默认流程幂等补齐（只插缺失的单据类型，不覆盖用户配置）
      try {
        const flows = ensureApprovalFlowSeed(db)
        if (flows && flows.seeded) this.logger.info('ERP 审批流程默认配置已补齐 ' + flows.flows + ' 类单据')
      } catch (error) { this.logger.warn('ERP 审批流程默认配置初始化失败：' + String(error)) }
      // 采购申请默认审批流程：旧账套仍是初始停用配置时按新默认启用会计节点，用户已配置的流程保持不变
      try {
        const requisitionFlow = backfillPurchaseRequisitionFlow(db)
        if (requisitionFlow && requisitionFlow.enabled) this.logger.info('ERP 采购申请默认审批流程已启用')
      } catch (error) { this.logger.warn('ERP 采购申请默认审批流程启用失败：' + String(error)) }
      // 审批中心演示数据：旧账套补表后按演示单据幂等补齐 2 条待审批与 1 条已通过
      try {
        const approvals = ensureApprovalsSeed(db)
        if (approvals && approvals.seeded) this.logger.info('ERP 审批演示数据已补齐 ' + approvals.requests + ' 条')
      } catch (error) { this.logger.warn('ERP 审批演示数据初始化失败：' + String(error)) }
      // 订单审批状态回填：旧账套补列后按每张订单最新一条关联审批申请回写 approval_status
      try {
        const linked = backfillOrderApprovalStatus(db)
        if (linked) this.logger.info('ERP 订单审批状态已回填 ' + linked + ' 张')
      } catch (error) { this.logger.warn('ERP 订单审批状态回填失败：' + String(error)) }
      // 旧单节点审批回填：没有节点快照的老申请按 approver_role 回填当前审批人，assigned=1 过滤才能命中
      try {
        const assigned = backfillApprovalAssignments(db)
        if (assigned) this.logger.info('ERP 审批待办人已回填 ' + assigned + ' 条')
      } catch (error) { this.logger.warn('ERP 审批待办人回填失败：' + String(error)) }
      // 委外订单演示数据：旧账套补表后按演示供应商与 BOM 幂等补齐 1 张草稿 + 1 张进行中
      try {
        const subcontracts = ensureSubcontractSeed(db)
        if (subcontracts && subcontracts.seeded) this.logger.info('ERP 委外订单演示数据已补齐 ' + subcontracts.orders + ' 张')
      } catch (error) { this.logger.warn('ERP 委外订单演示数据初始化失败：' + String(error)) }
      // PLM 图文档与工程变更演示数据：旧账套补表后按演示物料/BOM 幂等补齐 1 份装配图 + 1 条审批中 ECN
      try {
        const documents = ensurePlmSeed(db)
        if (documents && documents.seeded) this.logger.info('ERP 图文档演示数据已补齐 ' + documents.documents + ' 份')
      } catch (error) { this.logger.warn('ERP 图文档演示数据初始化失败：' + String(error)) }
      try {
        const changes = ensureEngineeringChangeSeed(db)
        if (changes && changes.seeded) this.logger.info('ERP 工程变更演示数据已补齐 ' + changes.changes + ' 条')
      } catch (error) { this.logger.warn('ERP 工程变更演示数据初始化失败：' + String(error)) }
      // 工程变更审批回填：审批流程上线前已进入「审批中」但无审批单的 ECN 按当前流程补一条待审批申请
      // （演示 ECN 种子在上一步写入，因此放在其后；只补一次，后续打开幂等跳过）
      try {
        const ecnApprovals = backfillEngineeringChangeApprovals(db)
        if (ecnApprovals) this.logger.info('ERP 工程变更审批单已补齐 ' + ecnApprovals + ' 条')
      } catch (error) { this.logger.warn('ERP 工程变更审批单回填失败：' + String(error)) }
      // BOM 版本快照回填：旧账套与演示账套按 BOM 补一条当前快照，app_meta 标记保证只做一次
      try {
        const versions = ensureBomVersionsBackfill(db)
        if (versions && versions.backfilled) this.logger.info('ERP BOM 版本快照已回填 ' + versions.backfilled + ' 个')
      } catch (error) { this.logger.warn('ERP BOM 版本快照回填失败：' + String(error)) }
      try {
        const fixed = ensureUniqueMaterialBarcodes(db)
        if (fixed) this.logger.info('已修正 ' + fixed + ' 个重复/缺失的物料条码')
      } catch (error) { this.logger.warn('物料条码唯一性修正失败：' + String(error)) }
      // 批次台账回填：旧账套补表或演示数据首次写入后按库存流水整体重放，
      // 已有台账且流水未变化时按签名跳过，不会重复累加。
      // 登录账号：补齐角色、旧用户演示密码与「用户 ↔ 员工」演示关联；新账套没有用户时建管理员
      try {
        const auth = ensureAuthSeed(db, { roles: ROLES, permissions: PERMISSIONS })
        if (auth) {
          if (auth.passwords) this.logger.info('ERP 已为 ' + auth.passwords + ' 个旧账号补齐演示密码')
          if (auth.linked) this.logger.info('ERP 已关联 ' + auth.linked + ' 组用户与员工档案')
          if (auth.admin) this.logger.info('ERP 新账套已创建管理员账号 admin（演示密码 123456）')
        }
      } catch (error) { this.logger.warn('ERP 登录账号初始化失败：' + String(error)) }
      try {
        const lots = ensureInventoryLots(db)
        if (lots && lots.rebuilt) {
          this.logger.info('ERP 批次库存台账已回填 ' + lots.lots + ' 个批次结存' +
            (lots.ignored ? '，忽略异常负库存 ' + lots.ignored : ''))
        }
      } catch (error) { this.logger.warn('ERP 批次库存台账回填失败：' + String(error)) }
      if (fresh) this.logger.info('ERP 数据库已创建：' + target)
      this.settings.dbPath = target
      this.saveSettings({ dbPath: target })
      this.syncCurrentOrganization()
      this.markOpened()
      return this
    } catch (error) {
      try { db.close() } catch { /* 关闭失败保留原始错误 */ }
      this.db = null
      throw error
    }
  }

  markOpened() {
    if (!this.db) return
    run(this.db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('last_opened_at', ?)", [nowStamp()])
  }

  close() {
    this.closeDatabase()
    if (this.registry) {
      try { this.registry.close() } catch { /* 关闭失败不阻塞退出 */ }
      this.registry = null
    }
  }

  closeDatabase() {
    if (!this.db) return
    try { this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)') } catch { /* 检查点失败不阻塞关闭 */ }
    try { this.db.close() } catch { /* 关闭失败不阻塞存储切换 */ }
    this.db = null
  }

  /** 打开账套后回写当前组织：账套路径始终以本次打开为准，公司档案同步到注册表。 */
  syncCurrentOrganization() {
    if (!this.registry || !this.registry.isOpen() || !this.db) return
    const currentId = this.registry.currentId()
    if (!currentId) return
    const org = this.registry.get(currentId)
    if (!org) return
    const patch = { db_file: this.settings.dbPath }
    try {
      const company = get(this.db, 'SELECT * FROM company WHERE id = 1')
      if (company) {
        patch.company = company
        patch.base_currency = text(company.base_currency, org.base_currency)
        if (!org.name || org.name === '默认组织') {
          patch.name = text(company.name, org.name) || org.name
          patch.short_name = text(company.short_name, org.short_name)
        }
      }
    } catch { /* 公司档案缺失时只同步账套路径 */ }
    this.registry.update(currentId, patch)
  }

  reopen() {
    this.close()
    return this.open()
  }

  requireDb() {
    if (!this.db) throw new Error('ERP 数据库尚未打开。')
    return this.db
  }

  /**
   * 当前操作员：优先取 app_meta.current_user_id（每个账套各自保存），
   * 记录的用户被删除或停用时退回第一个启用用户；账套没有用户时用系统内置身份。
   * 用户表或元数据读取失败也返回回退身份，保证审计与页面不会因身份问题整体失败。
   */
  currentUser() {
    if (!this.db) return { ...SYSTEM_USER }
    try {
      const stored = int(this.meta('current_user_id'))
      if (stored) {
        const row = get(this.db, "SELECT id, username, display_name, role, department_id, employee_id, email, mobile, last_login, status FROM users WHERE id = ? AND status = 'active'", [stored])
        if (row) return normalizeUser(row)
      }
      const first = get(this.db, "SELECT id, username, display_name, role, department_id, employee_id, email, mobile, last_login, status FROM users WHERE status = 'active' ORDER BY id LIMIT 1")
      if (first) return normalizeUser(first)
    } catch {
      // 用户表缺失或账套未就绪时保持系统身份，不阻塞当前请求
    }
    return { ...SYSTEM_USER }
  }

  /** 切换当前操作员；只接受本账套启用用户，id 传 0 表示退回系统内置身份。 */
  setCurrentUser(input) {
    const db = this.requireDb()
    const id = int(input)
    if (!id) {
      this.meta('current_user_id', '')
      return this.currentUser()
    }
    const row = get(db, 'SELECT id, username, display_name, role, department_id, employee_id, email, mobile, last_login, status FROM users WHERE id = ?', [id])
    if (!row) throw new Error('用户不存在：' + input)
    if (text(row.status, 'active') !== 'active') {
      throw new Error('用户已停用，不能切换为当前操作员：' + text(row.display_name, text(row.username)))
    }
    this.meta('current_user_id', String(id))
    return this.currentUser()
  }

  /** 活跃用户列表：切换操作员与用户页共用。 */
  activeUsers() {
    return all(this.requireDb(), "SELECT id, username, display_name, role, department_id, employee_id, email, mobile, last_login, status FROM users WHERE status = 'active' ORDER BY id")
  }

  /** 某角色拥有的写权限 key 列表；查看者没有写权限，返回空数组。 */
  permissionsOf(role) {
    const target = text(role)
    return PERMISSIONS.filter((item) => item.roles.includes(target)).map((item) => item.key)
  }

  /** 当前操作员是否拥有某个写权限 key。 */
  hasPermission(input) {
    const permission = permissionOfKey(input)
    if (!permission) return false
    return permission.roles.includes(this.currentUser().role)
  }

  permissionLabel(input) {
    const permission = permissionOfKey(input)
    return permission ? permission.label : text(input)
  }

  /**
   * GET/HEAD/OPTIONS 全部放行；写方法按路径规则查角色，返回 { allowed, permission }，
   * permission 为命中的权限定义（认证类接口为 null）。路由器据此返回 403 中文原因。
   */
  checkPermission(method, path) {
    const verb = text(method, 'GET').toUpperCase()
    if (!WRITE_METHODS.includes(verb)) return { allowed: true, permission: null }
    const permission = permissionOfRoute(path)
    if (!permission) return { allowed: true, permission: null }
    const role = this.currentUser().role
    return { allowed: permission.roles.includes(role), permission }
  }

  info() {
    const dbPath = this.settings ? this.settings.dbPath : ''
    const size = fileInfo(dbPath)
    return {
      root: this.root,
      dbPath,
      dbDir: path.dirname(dbPath),
      backupDir: this.settings ? this.settings.backupDir : this.defaultBackupDir,
      defaultBackupDir: this.defaultBackupDir,
      defaultDbPath: path.join(this.dataDir, DB_FILE),
      autoBackup: Boolean(this.settings && this.settings.autoBackup),
      lastBackupFile: this.settings ? this.settings.lastBackupFile : '',
      lastBackupAt: this.settings ? this.settings.lastBackupAt : '',
      exists: size.exists,
      size: size.size,
      mtime: size.mtime,
      home: this.root,
      wal: isFile(dbPath + '-wal'),
      organization: (() => {
        try {
          if (!this.registry || !this.registry.isOpen()) return null
          return toPublicOrganization(this.registry.get(this.registry.currentId()))
        } catch {
          return null
        }
      })(),
    }
  }

  publicOrganization(org) {
    return toPublicOrganization(org)
  }

  organizationSummary() {
    const registry = this.ensureRegistry()
    if (this.db) {
      try { this.refreshOrganizationFromCompany() } catch (error) { this.logger.warn('组织公司档案同步失败：' + String(error)) }
    }
    return {
      currentId: registry.currentId(),
      organizations: registry.list().map(toPublicOrganization),
    }
  }

  currentOrganizationId() {
    return this.ensureRegistry().currentId()
  }

  /** 把当前账套公司档案回写组织注册表，保持 GET /organizations 与公司设置一致。 */
  refreshOrganizationFromCompany() {
    if (!this.db) return null
    const registry = this.ensureRegistry()
    const currentId = registry.currentId()
    if (!currentId) return null
    const org = registry.get(currentId)
    if (!org) return null
    const company = get(this.db, 'SELECT * FROM company WHERE id = 1')
    if (!company) return null
    const baseCurrency = text(company.base_currency, 'CNY')
    if (org.base_currency === baseCurrency && JSON.stringify(org.company || {}) === JSON.stringify(company)) return org
    return registry.update(currentId, { company, base_currency: baseCurrency })
  }

  /** 组织接口与公司字段共用一套扁平 or 嵌套入参，公司字段单独合并。 */
  companyInputOf(body = {}) {
    const source = body && typeof body === 'object' ? body : {}
    const nested = source.company && typeof source.company === 'object' && !Array.isArray(source.company) ? source.company : {}
    const merged = { ...nested }
    for (const key of ORGANIZATION_CODE_FIELDS) {
      if (source[key] === undefined) continue
      merged[key] = source[key]
    }
    return merged
  }

  nextOrganizationCode() {
    const registry = this.ensureRegistry()
    const organizations = registry.list()
    for (let index = organizations.length + 1; index < 10000; index += 1) {
      const code = 'ORG-' + pad(index, 3)
      if (!registry.findByCode(code)) return code
    }
    return 'ORG-' + Date.now()
  }

  /** 新建组织：先登记注册表，再生成独立空账套；任一步失败回滚登记与文件。 */
  createOrganization(payload = {}) {
    const registry = this.ensureRegistry()
    const body = payload && typeof payload === 'object' ? payload : {}
    const companyInput = this.companyInputOf(body)
    const name = text(body.name) || text(companyInput.name)
    if (!name) throw new Error('请填写组织名称。')
    const shortName = text(body.short_name) || text(companyInput.short_name) || name
    const code = text(body.code) || text(companyInput.code) || this.nextOrganizationCode()
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(code)) throw new Error('组织编码只能包含字母、数字、下划线与短横线，最多 32 位。')
    if (registry.findByCode(code)) throw new Error('组织编码已存在：' + code)
    const baseCurrency = text(body.base_currency) || text(companyInput.base_currency, 'CNY')
    const record = registry.insert({
      code,
      name,
      short_name: shortName,
      parent_id: body.parent_id,
      base_currency: baseCurrency,
      status: text(body.status, 'active'),
      db_file: '',
      company: { ...companyInput, name, short_name: shortName, code, base_currency: baseCurrency },
    })
    const file = path.join(this.organizationDir, 'org-' + record.id + '.sqlite')
    try {
      this.createOrganizationDatabase(file, { ...companyInput, name, short_name: shortName, code, base_currency: baseCurrency })
      const updated = registry.update(record.id, { db_file: file })
      this.audit('organization.create', 'organization', String(record.id), JSON.stringify({ code, name }))
      return toPublicOrganization(updated)
    } catch (error) {
      try { registry.remove(record.id) } catch { /* 回滚注册记录失败保留原始错误 */ }
      for (const suffix of ['', '-wal', '-shm']) {
        try { fs.unlinkSync(file + suffix) } catch { /* 不存在的文件可忽略 */ }
      }
      throw new Error('创建组织账套失败：' + String(error && error.message ? error.message : error))
    }
  }

  /** 更新组织；当前组织的公司字段会同步写入本账套 company 表。 */
  updateOrganization(idInput, payload = {}) {
    const registry = this.ensureRegistry()
    const id = int(idInput)
    const current = registry.get(id)
    if (!current) throw new Error('组织不存在：' + idInput)
    const body = payload && typeof payload === 'object' ? payload : {}
    const companyInput = this.companyInputOf(body)
    const patch = {}
    if (body.code !== undefined) {
      const code = text(body.code)
      if (!code) throw new Error('组织编码不能为空。')
      if (!/^[A-Za-z0-9_-]{1,32}$/.test(code)) throw new Error('组织编码只能包含字母、数字、下划线与短横线，最多 32 位。')
      const exists = registry.findByCode(code)
      if (exists && exists.id !== id) throw new Error('组织编码已存在：' + code)
      patch.code = code
      companyInput.code = code
    }
    if (body.name !== undefined) {
      const name = text(body.name)
      if (!name) throw new Error('组织名称不能为空。')
      patch.name = name
      if (companyInput.name === undefined) companyInput.name = name
    }
    if (body.short_name !== undefined) {
      patch.short_name = text(body.short_name)
      companyInput.short_name = text(body.short_name)
    }
    if (body.parent_id !== undefined) patch.parent_id = body.parent_id
    if (body.base_currency !== undefined) {
      patch.base_currency = text(body.base_currency, 'CNY')
      companyInput.base_currency = patch.base_currency
    }
    if (body.status !== undefined) patch.status = text(body.status, 'active')
    if (Object.keys(companyInput).length) patch.company = { ...current.company, ...companyInput }
    const updated = registry.update(id, patch)
    if (id === registry.currentId() && this.db) {
      try { this.updateCompanyFields(companyInput) } catch (error) { this.logger.warn('更新组织公司信息失败：' + String(error)) }
    }
    this.audit('organization.update', 'organization', String(id), JSON.stringify({ code: updated.code, name: updated.name }))
    return toPublicOrganization(registry.get(id))
  }

  updateCompanyFields(input = {}) {
    if (!this.db) return null
    const sets = []
    const params = []
    for (const key of ORGANIZATION_CODE_FIELDS) {
      if (input[key] === undefined) continue
      if (key === 'fiscal_year') {
        sets.push(key + ' = ?')
        params.push(int(input[key]) || new Date().getFullYear())
        continue
      }
      if (key === 'current_period' || key === 'start_period') {
        const period = text(input[key])
        if (!/^\d{4}-\d{2}$/.test(period)) continue
        sets.push(key + ' = ?')
        params.push(period)
        continue
      }
      sets.push(key + ' = ?')
      params.push(text(input[key]))
    }
    if (!sets.length) return null
    sets.push('updated_at = ?')
    params.push(nowStamp())
    run(this.db, 'UPDATE company SET ' + sets.join(', ') + ' WHERE id = 1', params)
    return this.refreshOrganizationFromCompany()
  }

  /** 生成组织独立账套：只写标准科目表、期间与基础档案，业务数据从空开始。 */
  createOrganizationDatabase(file, companyInput = {}) {
    const target = path.resolve(file)
    ensureDir(path.dirname(target))
    const fresh = !isFile(target)
    const db = new DatabaseSync(target)
    try {
      db.exec('PRAGMA journal_mode = WAL')
      db.exec('PRAGMA synchronous = NORMAL')
      db.exec('PRAGMA foreign_keys = ON')
      db.exec('PRAGMA busy_timeout = 5000')
      db.exec(SCHEMA_SQL)
      if (MES_SCHEMA_SQL) db.exec(MES_SCHEMA_SQL)
      ensureAppendedColumns(db)
      ensureAuthIndexes(db)
      ensureInventoryLotIndexes(db)
      transaction(db, () => {
        run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', ?)", [String(SCHEMA_VERSION)])
        seedOrganization(db, companyInput)
        ensureCatalogSeed(db)
        // 审批流程是账套级设置：新组织同样写入内置默认流程，订单确认门槛不会因空配置而失效
        ensureApprovalFlowSeed(db)
        // 新组织的空账套同样需要角色与一个管理员账号，否则该组织无法登录
        ensureAuthSeed(db, { roles: ROLES, permissions: PERMISSIONS })
        run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded', '1')")
        run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_at', ?)", [nowStamp()])
        run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', ?)", ['org-init'])
      })
    } catch (error) {
      try { db.close() } catch { /* 关闭失败保留原始错误 */ }
      if (fresh) {
        for (const suffix of ['', '-wal', '-shm']) {
          try { fs.unlinkSync(target + suffix) } catch { /* 不存在的文件可忽略 */ }
        }
      }
      throw error
    }
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)') } catch { /* 检查点失败不阻塞关闭 */ }
    try { db.close() } catch { /* 关闭失败不阻塞返回 */ }
    return target
  }

  /** 切换当前组织账套；失败时回到原账套并恢复注册表当前 id。 */
  switchOrganization(idInput) {
    const registry = this.ensureRegistry()
    const id = int(idInput)
    const org = registry.get(id)
    if (!org) throw new Error('组织不存在：' + idInput)
    const currentId = registry.currentId()
    if (id === currentId) {
      return { changed: false, currentId, organization: toPublicOrganization(org) }
    }
    if (!this.db) throw new Error('ERP 数据库尚未打开，无法切换组织。')
    const previousPath = this.settings.dbPath
    let file = text(org.db_file)
    if (!file) file = path.join(this.organizationDir, 'org-' + id + '.sqlite')
    ensureDir(path.dirname(file))
    if (!isFile(file)) {
      this.createOrganizationDatabase(file, {
        ...org.company,
        code: org.code,
        name: org.name,
        short_name: org.short_name,
        base_currency: org.base_currency,
      })
      registry.update(id, { db_file: file })
    }
    // 非当前组织改过的公司档案只存在注册表里，切进来时写回目标账套，避免被旧档案覆盖
    const pendingCompany = org.company && Object.keys(org.company).length
      ? { name: org.name, short_name: org.short_name, code: org.code, base_currency: org.base_currency, ...org.company }
      : null
    this.closeDatabase()
    registry.setCurrentId(id)
    try {
      this.openAt(file)
      if (pendingCompany) this.updateCompanyFields(pendingCompany)
      // 切换组织即切换账套身份：清空当前操作员，界面必须回登录页重新登录
      try { this.meta('current_user_id', '') } catch { /* 新账套元数据不可写时保持原样 */ }
    } catch (error) {
      registry.setCurrentId(currentId)
      try { this.openAt(previousPath) } catch { /* 回退失败保留原始错误 */ }
      throw new Error('切换组织失败：' + String(error && error.message ? error.message : error))
    }
    this.audit('organization.switch', 'organization', String(id), org.name || '')
    return { changed: true, currentId: id, organization: toPublicOrganization(registry.get(id)) }
  }

  /** 合并报表等跨组织读取：当前账套直接复用连接，其他组织用只读连接，用完即关。 */
  dbForOrganization(idInput) {
    const registry = this.ensureRegistry()
    const id = int(idInput)
    const org = registry.get(id)
    if (!org) throw new Error('组织不存在：' + idInput)
    if (id === registry.currentId() && this.db) return { db: this.db, close: null }
    const file = text(org.db_file)
    if (!file || !isFile(file)) return { db: null, close: null }
    const db = new DatabaseSync(path.resolve(file), { readOnly: true })
    try { db.exec('PRAGMA busy_timeout = 5000') } catch { /* 只读连接无需写前置 */ }
    return { db, close: () => { try { db.close() } catch { /* 关闭只读连接失败可忽略 */ } } }
  }

  listBackups(dir) {
    const target = dir ? path.resolve(expandHome(dir)) : (this.settings ? this.settings.backupDir : this.defaultBackupDir)
    return { dir: target, rows: listBackupFiles(target) }
  }

  async backup(input = {}) {
    if (!this.db) throw new Error('ERP 数据库尚未打开，无法备份。')
    const targetDir = input.dir ? path.resolve(expandHome(input.dir)) : (this.settings ? this.settings.backupDir : this.defaultBackupDir)
    ensureDir(targetDir)
    const stamp = nowStamp().replace(/[-:]/g, '').replace(' ', '-').slice(0, 15)
    const base = text(input.name) ? text(input.name).replace(/[\\/:*?"<>|]+/g, '-').replace(/\.sqlite$/i, '') : 'planb-erp-backup'
    let file = path.join(targetDir, base + '-' + stamp + '.sqlite')
    let counter = 1
    while (isFile(file)) {
      file = path.join(targetDir, base + '-' + stamp + '-' + counter + '.sqlite')
      counter += 1
    }
    await backup(this.db, file)
    const info = fileInfo(file)
    this.saveSettings({ lastBackupFile: file, lastBackupAt: nowStamp(), backupDir: text(input.dir) ? targetDir : this.settings.backupDir })
    this.audit('storage.backup', 'storage', file, JSON.stringify({ size: info.size }))
    return { file, name: path.basename(file), dir: targetDir, size: info.size, at: nowStamp() }
  }

  async autoBackupIfNeeded() {
    if (!this.db || !this.settings || !this.settings.autoBackup) return null
    const day = today()
    if (this.settings.lastAutoBackup === day) return null
    try {
      const result = await this.backup({ name: 'auto-backup', dir: this.settings.backupDir })
      this.saveSettings({ lastAutoBackup: day })
      const files = listBackupFiles(this.settings.backupDir).filter((item) => item.name.startsWith('auto-backup-'))
      for (const stale of files.slice(MAX_AUTO_BACKUPS)) {
        try { fs.unlinkSync(stale.path) } catch { /* 清理失败不影响备份 */ }
      }
      return result
    } catch (error) {
      this.logger.warn('ERP 自动备份失败：' + String(error && error.message ? error.message : error))
      return null
    }
  }

  async restore(file, input = {}) {
    const source = path.resolve(expandHome(file))
    validateDatabase(source)
    if (!this.db) throw new Error('ERP 数据库尚未打开。')
    const current = this.settings.dbPath
    const safetyDir = input.safetyDir ? path.resolve(expandHome(input.safetyDir)) : this.settings.backupDir
    const safety = await this.backup({ dir: safetyDir, name: 'pre-restore' })
    this.close()
    try {
      const temp = current + '.restore-tmp'
      fs.copyFileSync(source, temp)
      for (const suffix of ['-wal', '-shm']) {
        try { fs.unlinkSync(current + suffix) } catch { /* 不存在的附属文件可忽略 */ }
      }
      fs.renameSync(temp, current)
    } catch (error) {
      this.open()
      throw new Error('恢复失败：' + String(error && error.message ? error.message : error))
    }
    this.open()
    this.audit('storage.restore', 'storage', source, JSON.stringify({ safety: safety.file }))
    return { restoredFrom: source, safety: safety.file, storage: this.info() }
  }

  async switchDatabase(input = {}) {
    const mode = text(input.mode, 'move')
    const target = normalizeDbPath(input.path, this.root)
    if (!this.db) throw new Error('ERP 数据库尚未打开。')
    const current = this.settings.dbPath
    if (path.resolve(target) === path.resolve(current)) return { changed: false, storage: this.info() }
    if (mode === 'open') {
      validateDatabase(target)
      this.close()
      try {
        this.openAt(target)
      } catch (error) {
        this.openAt(current)
        throw error
      }
      this.audit('storage.open', 'storage', target, '')
      return { changed: true, storage: this.info() }
    }
    if (mode !== 'move' && mode !== 'copy') throw new Error('未知的存储切换方式：' + mode)
    ensureDir(path.dirname(target))
    const safety = await this.backup({ dir: this.settings.backupDir, name: 'pre-switch' })
    const temp = target + '.switch-tmp'
    await backup(this.db, temp)
    this.close()
    try {
      if (isFile(target)) {
        const existing = target + '.before-' + Date.now()
        fs.renameSync(target, existing)
      }
      fs.renameSync(temp, target)
    } catch (error) {
      this.openAt(current)
      throw new Error('迁移存储失败：' + String(error && error.message ? error.message : error))
    }
    if (mode === 'copy') {
      // copy 保留旧文件作为快照，但之后的写入都落在新位置。
      this.saveSettings({ dbPath: target })
    }
    this.openAt(target)
    this.audit('storage.switch', 'storage', target, JSON.stringify({ mode, safety: safety.file }))
    return { changed: true, storage: this.info(), safety: safety.file }
  }

  resetDemo() {
    const current = this.settings ? this.settings.dbPath : ''
    if (!current) throw new Error('ERP 数据库尚未打开。')
    const registry = this.ensureRegistry()
    const currentId = registry.currentId()
    const organizations = registry.list()
    const isDefault = !organizations.length || organizations[0].id === currentId
    const organization = registry.get(currentId)
    // 演示数据使用演示公司档案，非默认组织重置后要恢复自己的公司信息
    const restoreCompany = !isDefault && organization && organization.company && Object.keys(organization.company).length
      ? {
        name: organization.name,
        short_name: organization.short_name,
        code: organization.code,
        base_currency: organization.base_currency,
        ...organization.company,
      }
      : null
    this.close()
    for (const suffix of ['', '-wal', '-shm']) {
      try { fs.unlinkSync(current + suffix) } catch { /* 文件不存在可忽略 */ }
    }
    this.openAt(current)
    if (restoreCompany) {
      try { this.updateCompanyFields(restoreCompany) } catch (error) { this.logger.warn('重置演示数据后恢复组织公司信息失败：' + String(error)) }
    }
    this.audit('demo.reset', 'system', '', '')
    return this.info()
  }

  /** 审计默认记录当前操作员姓名；显式传 actor 时（如系统任务）以传入值为准。 */
  audit(action, entity, entityId, detail, actor) {
    if (!this.db) return
    try {
      const user = this.currentUser()
      const who = text(actor) || text(user.display_name, text(user.username, '系统'))
      run(this.db, 'INSERT INTO audit_logs (at, actor, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?, ?)', [
        nowStamp(), who, text(action), text(entity), text(entityId), text(detail),
      ])
    } catch (error) {
      this.logger.warn('ERP 审计日志写入失败：' + String(error))
    }
  }

  counts() {
    const db = this.requireDb()
    const tables = ['customers', 'suppliers', 'materials', 'vouchers', 'receivables', 'payables', 'sales_orders', 'purchase_orders', 'work_orders', 'assets']
    const result = {}
    for (const table of tables) {
      const row = get(db, 'SELECT COUNT(*) AS n FROM ' + table)
      result[table] = row ? Number(row.n) || 0 : 0
    }
    return result
  }

  meta(key, value) {
    const db = this.requireDb()
    if (value === undefined) {
      const row = get(db, 'SELECT value FROM app_meta WHERE key = ?', [text(key)])
      return row ? row.value : ''
    }
    run(db, 'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [text(key), text(value)])
    return value
  }

  transaction(work) {
    return transaction(this.requireDb(), work)
  }

  list(sql, params) {
    return all(this.requireDb(), sql, params)
  }
}

export function createStore(options) {
  const store = new ErpStore(options)
  store.open()
  return store
}
