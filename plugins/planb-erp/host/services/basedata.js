/**
 * 基础资料：客户、供应商、物料、仓库、部门、员工、科目、币别、银行账户、计量单位等。
 *
 * 每个实体用一份配置声明可写字段、搜索列与默认排序；保存时只接受配置内字段，
 * 编码留空时按编码规则自动生成（科目与币别除外），删除前做引用检查，
 * 避免把正在被单据引用的主数据删掉。
 */
import { all, get, int, nowStamp, num, run, text } from './common.js'
import { isCodeManaged, nextCode } from './code-rules.js'

const ENTITIES = {
  departments: {
    table: 'departments', key: 'id', order: 'code',
    search: ['code', 'name', 'manager', 'cost_center'],
    columns: ['code', 'name', 'parent_id', 'manager', 'cost_center', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['parent_id'],
  },
  employees: {
    table: 'employees', key: 'id', order: 'code',
    search: ['code', 'name', 'position', 'phone'],
    columns: ['code', 'name', 'department_id', 'position', 'phone', 'id_no', 'join_date', 'leave_date', 'bank_account', 'base_salary', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['department_id', 'base_salary'],
    select: 'SELECT e.*, d.name AS department_name FROM employees e LEFT JOIN departments d ON d.id = e.department_id',
  },
  customers: {
    table: 'customers', key: 'id', order: 'code',
    search: ['code', 'name', 'short_name', 'contact', 'phone', 'salesman'],
    columns: ['code', 'name', 'short_name', 'category', 'tax_no', 'contact', 'phone', 'email', 'address', 'credit_limit', 'credit_days', 'currency', 'bank_name', 'bank_account', 'salesman', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['credit_limit', 'credit_days'],
  },
  suppliers: {
    table: 'suppliers', key: 'id', order: 'code',
    search: ['code', 'name', 'short_name', 'contact', 'phone', 'buyer'],
    columns: ['code', 'name', 'short_name', 'category', 'tax_no', 'contact', 'phone', 'email', 'address', 'payment_days', 'currency', 'bank_name', 'bank_account', 'buyer', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['payment_days'],
  },
  materials: {
    table: 'materials', key: 'id', order: 'code',
    search: ['code', 'name', 'spec', 'barcode'],
    columns: ['code', 'name', 'spec', 'category', 'unit', 'barcode', 'safety_stock', 'max_stock', 'purchase_price', 'sale_price', 'tax_rate', 'cost_method', 'default_warehouse_id', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['safety_stock', 'max_stock', 'purchase_price', 'sale_price', 'tax_rate', 'default_warehouse_id'],
    select: 'SELECT m.*, w.name AS warehouse_name FROM materials m LEFT JOIN warehouses w ON w.id = m.default_warehouse_id',
  },
  warehouses: {
    table: 'warehouses', key: 'id', order: 'code',
    search: ['code', 'name', 'location', 'keeper'],
    columns: ['code', 'name', 'location', 'keeper', 'status', 'remark'],
    required: ['code', 'name'],
  },
  accounts: {
    table: 'accounts', key: 'code', order: 'code',
    search: ['code', 'name', 'category'],
    columns: ['code', 'name', 'parent_code', 'category', 'direction', 'level', 'is_leaf', 'currency', 'auxiliary', 'status', 'remark'],
    required: ['code', 'name', 'category'],
    numeric: ['level', 'is_leaf'],
  },
  currencies: {
    table: 'currencies', key: 'code', order: 'code',
    search: ['code', 'name'],
    columns: ['code', 'name', 'symbol', 'rate', 'is_base', 'status'],
    required: ['code', 'name'],
    numeric: ['rate', 'is_base'],
  },
  bank_accounts: {
    table: 'bank_accounts', key: 'id', order: 'code',
    search: ['code', 'name', 'bank_name', 'account_no'],
    columns: ['code', 'name', 'bank_name', 'account_no', 'currency', 'balance', 'account_code', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['balance'],
  },
  projects: {
    table: 'projects', key: 'id', order: 'code',
    search: ['code', 'name', 'manager'],
    columns: ['code', 'name', 'customer_id', 'manager', 'start_date', 'end_date', 'budget', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['customer_id', 'budget'],
    select: 'SELECT p.*, c.short_name AS customer_name FROM projects p LEFT JOIN customers c ON c.id = p.customer_id',
  },
  users: {
    table: 'users', key: 'id', order: 'username',
    search: ['username', 'display_name', 'role'],
    columns: ['username', 'display_name', 'role', 'department_id', 'status'],
    required: ['username', 'display_name'],
    numeric: ['department_id'],
    select: 'SELECT u.*, d.name AS department_name FROM users u LEFT JOIN departments d ON d.id = u.department_id',
  },
  settlement_methods: {
    table: 'settlement_methods', key: 'id', order: 'code',
    search: ['code', 'name'],
    columns: ['code', 'name', 'type', 'status'],
    required: ['code', 'name'],
  },
  units: {
    table: 'units', key: 'id', order: 'code',
    search: ['code', 'name', 'symbol', 'group_name'],
    columns: ['code', 'name', 'symbol', 'group_name', 'rate', 'is_base', 'status', 'remark'],
    required: ['code', 'name'],
    numeric: ['rate', 'is_base'],
  },
}

const DELETE_GUARDS = {
  units: [
    ['物料', 'SELECT COUNT(*) AS n FROM materials WHERE unit IN (SELECT name FROM units WHERE id = ?)'],
  ],
  customers: [
    ['应收单', 'SELECT COUNT(*) AS n FROM receivables WHERE customer_id = ?'],
    ['销售订单', 'SELECT COUNT(*) AS n FROM sales_orders WHERE customer_id = ?'],
    ['销售出库单', 'SELECT COUNT(*) AS n FROM sales_outbounds WHERE customer_id = ?'],
    ['收款单', 'SELECT COUNT(*) AS n FROM receipts WHERE customer_id = ?'],
  ],
  suppliers: [
    ['应付单', 'SELECT COUNT(*) AS n FROM payables WHERE supplier_id = ?'],
    ['采购订单', 'SELECT COUNT(*) AS n FROM purchase_orders WHERE supplier_id = ?'],
    ['采购入库单', 'SELECT COUNT(*) AS n FROM purchase_inbounds WHERE supplier_id = ?'],
    ['付款单', 'SELECT COUNT(*) AS n FROM payments WHERE supplier_id = ?'],
  ],
  materials: [
    ['库存记录', 'SELECT COUNT(*) AS n FROM inventory_stock WHERE material_id = ?'],
    ['库存流水', 'SELECT COUNT(*) AS n FROM inventory_movements WHERE material_id = ?'],
    ['BOM 行', 'SELECT COUNT(*) AS n FROM bom_lines WHERE material_id = ?'],
    ['工单用料', 'SELECT COUNT(*) AS n FROM work_order_materials WHERE material_id = ?'],
  ],
  warehouses: [
    ['库存记录', 'SELECT COUNT(*) AS n FROM inventory_stock WHERE warehouse_id = ?'],
    ['库存流水', 'SELECT COUNT(*) AS n FROM inventory_movements WHERE warehouse_id = ?'],
  ],
  departments: [
    ['员工', 'SELECT COUNT(*) AS n FROM employees WHERE department_id = ?'],
    ['固定资产', 'SELECT COUNT(*) AS n FROM assets WHERE department_id = ?'],
  ],
  accounts: [
    ['下级科目', 'SELECT COUNT(*) AS n FROM accounts WHERE parent_code = ?'],
    ['期初余额', 'SELECT COUNT(*) AS n FROM opening_balances WHERE account_code = ?'],
    ['凭证分录', 'SELECT COUNT(*) AS n FROM voucher_entries WHERE account_code = ?'],
  ],
}

export function entityNames() {
  return Object.keys(ENTITIES)
}

export function entityConfig(name) {
  const config = ENTITIES[text(name)]
  if (!config) throw new Error('未知的基础资料实体：' + text(name))
  return config
}

function selectBase(config) {
  return config.select || ('SELECT * FROM ' + config.table)
}

export function listEntity(store, name, query = {}) {
  const config = entityConfig(name)
  const params = []
  const clauses = []
  const q = text(query.q)
  if (q) {
    clauses.push('(' + config.search.map((column) => 'x.' + column + ' LIKE ?').join(' OR ') + ')')
    for (let index = 0; index < config.search.length; index += 1) params.push('%' + q + '%')
  }
  if (text(query.status)) {
    clauses.push('x.status = ?')
    params.push(text(query.status))
  }
  if (text(query.category) && config.columns.includes('category')) {
    clauses.push('x.category = ?')
    params.push(text(query.category))
  }
  if (text(query.type) && config.columns.includes('type')) {
    clauses.push('x.type = ?')
    params.push(text(query.type))
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const sqlBase = config.select ? 'SELECT * FROM (' + config.select + ') x' : 'SELECT * FROM ' + config.table + ' x'
  const allRows = all(store.requireDb(), sqlBase + where + ' ORDER BY x.' + config.order + ' LIMIT ? OFFSET ?', [...params, Math.min(1000, int(query.pageSize, 1000)), int(query.offset, 0)])
  const totalRow = get(store.requireDb(), 'SELECT COUNT(*) AS n FROM (' + sqlBase + where + ')', params)
  return { rows: allRows, total: totalRow ? Number(totalRow.n) : allRows.length }
}

export function getEntity(store, name, key) {
  const config = entityConfig(name)
  const table = config.select ? '(' + config.select + ') x' : config.table + ' x'
  const row = get(store.requireDb(), 'SELECT * FROM ' + table + ' WHERE x.' + config.key + ' = ?', [key])
  if (!row) throw new Error('记录不存在：' + key)
  return row
}

function normalizeValue(config, column, value) {
  // 部分实体没有数值字段（如仓库、结算方式），numeric 缺省时按文本处理
  if (Array.isArray(config.numeric) && config.numeric.includes(column)) {
    if (value === '' || value === null || value === undefined) return column.endsWith('_id') ? null : 0
    return column.endsWith('_id') ? (int(value) || null) : num(value)
  }
  if (column === 'is_base' || column === 'is_leaf') return int(value) ? 1 : 0
  if (column === 'status') return text(value, 'active')
  return text(value)
}

function prepareAccount(db, payload, existing) {
  const code = text(payload.code)
  if (!/^[0-9]{4,10}$/.test(code)) throw new Error('会计科目编码必须是 4-10 位数字。')
  const category = text(payload.category)
  const allowed = ['资产', '负债', '权益', '成本', '收入', '费用']
  if (!allowed.includes(category)) throw new Error('科目类别必须是资产、负债、权益、成本、收入或费用之一。')
  const parentCode = text(payload.parent_code)
  let level = 1
  if (parentCode) {
    const parent = get(db, 'SELECT * FROM accounts WHERE code = ?', [parentCode])
    if (!parent) throw new Error('上级科目不存在：' + parentCode)
    if (parent.code === code) throw new Error('上级科目不能是自己。')
    level = Number(parent.level) + 1
    run(db, 'UPDATE accounts SET is_leaf = 0 WHERE code = ?', [parentCode])
  }
  const children = get(db, 'SELECT COUNT(*) AS n FROM accounts WHERE parent_code = ?', [code])
  const isLeaf = children && Number(children.n) > 0 ? 0 : 1
  return {
    ...payload,
    code,
    category,
    parent_code: parentCode,
    level,
    is_leaf: existing ? (children && Number(children.n) > 0 ? 0 : 1) : isLeaf,
    direction: text(payload.direction, category === '资产' || category === '成本' || category === '费用' ? 'debit' : 'credit'),
  }
}

export function saveEntity(store, name, payload) {
  const config = entityConfig(name)
  const db = store.requireDb()
  const body = payload && typeof payload === 'object' ? payload : {}
  const existingKey = body[config.key]
  const existing = existingKey !== undefined && existingKey !== null && existingKey !== ''
    ? (config.key === 'code'
      ? get(db, 'SELECT * FROM ' + config.table + ' WHERE code = ?', [text(existingKey)])
      : get(db, 'SELECT * FROM ' + config.table + ' WHERE id = ?', [int(existingKey)]))
    : null
  let data = {}
  for (const column of config.columns) {
    if (body[column] === undefined) continue
    data[column] = normalizeValue(config, column, body[column])
  }
  // 编码为空时按编码规则自动生成；会计科目与币别保持手工编码
  const autoCode = !existing && isCodeManaged(name) && !text(data.code) && !text(body.code)
  if (autoCode) {
    data.code = nextCode(store, name, { table: config.table, category: text(data.category || body.category) })
    if (!data.code) throw new Error('编码规则已停用，请手工填写编码。')
  }
  for (const field of config.required) {
    if (!existing && !text(data[field])) throw new Error('缺少必填字段：' + field)
  }
  if (name === 'accounts') data = prepareAccount(db, { ...(existing || {}), ...data }, existing)
  const category = text(data.category || body.category)
  if (!existing) {
    // 只有带 code 列的主数据才补编码；用户表没有 code 列，补空串会让 INSERT 失败
    if (config.columns.includes('code') && name !== 'accounts' && name !== 'currencies' && !data.code) data.code = text(body.code)
    const insertRow = () => {
      const keys = Object.keys(data)
      return run(db, 'INSERT INTO ' + config.table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')', keys.map((key) => data[key]))
    }
    try {
      insertRow()
    } catch (error) {
      const message = error && error.message ? String(error.message) : String(error)
      // 并发取号撞车时按规则重新取号再写一次
      if (autoCode && message.includes('UNIQUE constraint failed')) {
        data.code = nextCode(store, name, { table: config.table, category })
        try { insertRow() } catch (retryError) { throw translateSqlError(retryError, name) }
      } else {
        throw translateSqlError(error, name)
      }
    }
    const key = config.key === 'code' ? data.code : get(db, 'SELECT last_insert_rowid() AS n').n
    store.audit('basedata.create', name, String(key), JSON.stringify(data))
    return getEntity(store, name, key)
  }
  // 更新时编码留空表示不修改，避免误清空已有编码
  if ('code' in data && !text(data.code)) delete data.code
  const keys = Object.keys(data).filter((key) => key !== config.key)
  if (!keys.length) return existing
  try {
    run(db, 'UPDATE ' + config.table + ' SET ' + keys.map((key) => key + ' = ?').join(', ') + ' WHERE ' + config.key + ' = ?', [
      ...keys.map((key) => data[key]), existing[config.key],
    ])
  } catch (error) {
    throw translateSqlError(error, name)
  }
  store.audit('basedata.update', name, String(existing[config.key]), JSON.stringify(data))
  return getEntity(store, name, existing[config.key])
}

export function deleteEntity(store, name, key) {
  const config = entityConfig(name)
  const db = store.requireDb()
  const existing = config.key === 'code'
    ? get(db, 'SELECT * FROM ' + config.table + ' WHERE code = ?', [text(key)])
    : get(db, 'SELECT * FROM ' + config.table + ' WHERE id = ?', [int(key)])
  if (!existing) throw new Error('记录不存在：' + key)
  const guards = DELETE_GUARDS[name] || []
  for (const [label, sql] of guards) {
    const value = config.key === 'code' ? existing.code : existing.id
    const row = get(db, sql, [value])
    if (row && Number(row.n) > 0) throw new Error('该记录已被' + label + '引用，无法删除。')
  }
  run(db, 'DELETE FROM ' + config.table + ' WHERE ' + config.key + ' = ?', [config.key === 'code' ? existing.code : existing.id])
  if (name === 'accounts' && existing.parent_code) {
    const siblings = get(db, 'SELECT COUNT(*) AS n FROM accounts WHERE parent_code = ?', [existing.parent_code])
    if (siblings && Number(siblings.n) === 0) run(db, 'UPDATE accounts SET is_leaf = 1 WHERE code = ?', [existing.parent_code])
  }
  store.audit('basedata.delete', name, String(key), '')
  return { deleted: true, key }
}

function translateSqlError(error, name) {
  const message = error && error.message ? String(error.message) : String(error)
  if (message.includes('UNIQUE constraint failed')) return new Error('编码或唯一标识已存在，请换一个。')
  if (message.includes('FOREIGN KEY')) return new Error('存在关联数据，无法保存。')
  return new Error('保存失败：' + message)
}

export function optionsOf(store, name) {
  const config = entityConfig(name)
  const rows = all(store.requireDb(), 'SELECT * FROM ' + config.table + ' ORDER BY ' + config.order)
  return rows
}

export function accountTree(store, options = {}) {
  const rows = all(store.requireDb(), 'SELECT * FROM accounts ORDER BY code')
  const nodes = rows.map((row) => ({ ...row, children: [] }))
  const map = new Map(nodes.map((node) => [node.code, node]))
  const roots = []
  for (const node of nodes) {
    const parent = node.parent_code ? map.get(node.parent_code) : null
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  if (options.withBalance) {
    const db = store.requireDb()
    const period = text(options.period)
    for (const node of nodes) {
      const opening = get(db, 'SELECT COALESCE(SUM(debit - credit), 0) AS n FROM opening_balances WHERE account_code = ? AND period <= ?', [node.code, period])
      const flow = get(db, `SELECT COALESCE(SUM(e.debit - e.credit), 0) AS n FROM voucher_entries e
        JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND v.period <= ? AND e.account_code = ?`, [period, node.code])
      const raw = (opening ? Number(opening.n) : 0) + (flow ? Number(flow.n) : 0)
      node.balance = Math.round(raw * 100) / 100
    }
  }
  return roots
}
