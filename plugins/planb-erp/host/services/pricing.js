/**
 * 价格政策：销售价格按客户 + 物料，采购价格按供应商 + 物料。
 *
 * 同一客户/供应商 + 物料 + 生效日期只允许一条政策；报价单与采购申请单的明细单价留空时，
 * 按单据日期查找生效政策带出，找不到再退回物料档案价。价格政策不生成凭证，不校验会计期间。
 */
import {
  all, get, int, nowStamp, round2, run, text, today,
} from './common.js'

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function insertRow(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function dateText(value, label, required = true) {
  const result = text(value)
  if (!result) {
    if (required) throw new Error(label + '不能为空。')
    return ''
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(result)
  const date = match ? new Date(result + 'T00:00:00') : null
  const valid = Boolean(match) && date !== null && !Number.isNaN(date.getTime()) &&
    date.getFullYear() === Number(match[1]) && date.getMonth() + 1 === Number(match[2]) && date.getDate() === Number(match[3])
  if (!valid) throw new Error(label + '必须为有效日期（YYYY-MM-DD）。')
  return result
}

function taxRateOf(value, fallback) {
  const source = value === undefined || value === null || value === '' ? fallback : value
  const rate = round2(source)
  if (!(rate >= 0 && rate <= 100)) throw new Error('税率应在 0 到 100 之间。')
  return rate
}

function statusOf(value) {
  const status = text(value, 'active')
  if (!['active', 'inactive'].includes(status)) throw new Error('价格状态只能是 active 或 inactive。')
  return status
}

function definitionOf(kind) {
  if (kind === 'sales') {
    return {
      table: 'sales_prices',
      partnerColumn: 'customer_id',
      partnerTable: 'customers',
      partnerLabel: '客户',
      partnerQueryKey: 'customerId',
    }
  }
  return {
    table: 'purchase_prices',
    partnerColumn: 'supplier_id',
    partnerTable: 'suppliers',
    partnerLabel: '供应商',
    partnerQueryKey: 'supplierId',
  }
}

function listWhere(query, definition) {
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('p.status = ?'); params.push(text(query.status)) }
  if (int(query[definition.partnerQueryKey])) {
    clauses.push('p.' + definition.partnerColumn + ' = ?')
    params.push(int(query[definition.partnerQueryKey]))
  }
  if (int(query.materialId)) { clauses.push('p.material_id = ?'); params.push(int(query.materialId)) }
  if (text(query.from)) { clauses.push('p.effective_from >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('p.effective_from <= ?'); params.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(' + definition.partnerTable + '.name LIKE ? OR ' + definition.partnerTable + '.code LIKE ? OR m.name LIKE ? OR m.code LIKE ?)')
    params.push(like, like, like, like)
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

function listPrices(db, kind, query = {}) {
  const definition = definitionOf(kind)
  const { where, params } = listWhere(query, definition)
  const { page, pageSize, offset } = pagingOf(query)
  const from = ' FROM ' + definition.table + ' p LEFT JOIN ' + definition.partnerTable + ' ON ' +
    definition.partnerTable + '.id = p.' + definition.partnerColumn + ' LEFT JOIN materials m ON m.id = p.material_id' + where
  const total = int((get(db, 'SELECT COUNT(*) AS n' + from, params) || {}).n)
  const rows = all(db, 'SELECT p.*, ' + definition.partnerTable + '.code AS partner_code, ' +
    definition.partnerTable + '.name AS partner_name, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM ' + definition.table + ' p LEFT JOIN ' + definition.partnerTable + ' ON ' + definition.partnerTable + '.id = p.' +
    definition.partnerColumn + ' LEFT JOIN materials m ON m.id = p.material_id' + where +
    ' ORDER BY p.effective_from DESC, p.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return { rows, total, page, pageSize }
}

function priceRowOf(db, kind, id) {
  const definition = definitionOf(kind)
  const row = get(db, 'SELECT p.*, ' + definition.partnerTable + '.code AS partner_code, ' +
    definition.partnerTable + '.name AS partner_name, m.code AS material_code, m.name AS material_name ' +
    'FROM ' + definition.table + ' p LEFT JOIN ' + definition.partnerTable + ' ON ' + definition.partnerTable + '.id = p.' +
    definition.partnerColumn + ' LEFT JOIN materials m ON m.id = p.material_id WHERE p.id = ?', [int(id)])
  if (!row) throw new Error(definition.partnerLabel + '价格政策不存在。')
  return row
}

function savePrice(db, kind, body = {}) {
  const definition = definitionOf(kind)
  const partnerId = int(body[definition.partnerColumn])
  const partner = get(db, 'SELECT * FROM ' + definition.partnerTable + ' WHERE id = ?', [partnerId])
  if (!partner) throw new Error(definition.partnerLabel + '不存在。')
  const material = get(db, 'SELECT * FROM materials WHERE id = ?', [int(body.material_id)])
  if (!material) throw new Error('物料不存在。')
  const price = round2(body.price)
  if (!(price >= 0)) throw new Error('价格不能为负数。')
  const taxRate = taxRateOf(body.tax_rate, material.tax_rate)
  const effectiveFrom = dateText(body.effective_from, '生效日期')
  const effectiveTo = dateText(body.effective_to, '失效日期', false)
  if (effectiveTo && effectiveTo < effectiveFrom) throw new Error('失效日期不能早于生效日期。')
  const status = statusOf(body.status)
  const existingId = int(body.id)
  const duplicate = get(db, 'SELECT id FROM ' + definition.table + ' WHERE ' + definition.partnerColumn +
    ' = ? AND material_id = ? AND effective_from = ? AND id <> ?', [partnerId, int(body.material_id), effectiveFrom, existingId || 0])
  if (duplicate) throw new Error('同一' + definition.partnerLabel + '、物料与生效日期已存在价格政策。')
  const payload = {
    [definition.partnerColumn]: partnerId,
    material_id: int(body.material_id),
    price,
    tax_rate: taxRate,
    effective_from: effectiveFrom,
    effective_to: effectiveTo,
    status,
    remark: text(body.remark),
  }
  if (existingId) {
    priceRowOf(db, kind, existingId)
    const keys = Object.keys(payload)
    run(db, 'UPDATE ' + definition.table + ' SET ' + keys.map((key) => key + ' = ?').join(', ') + ', updated_at = ? WHERE id = ?',
      [...keys.map((key) => payload[key]), nowStamp(), existingId])
    return { row: priceRowOf(db, kind, existingId) }
  }
  const id = insertRow(db, definition.table, { ...payload, created_at: nowStamp(), updated_at: nowStamp() })
  return { row: priceRowOf(db, kind, id) }
}

function deletePrice(db, kind, id) {
  const row = priceRowOf(db, kind, id)
  run(db, 'DELETE FROM ' + definitionOf(kind).table + ' WHERE id = ?', [row.id])
  return { deleted: true, id: row.id }
}

/** 按单据日期匹配生效政策：生效日期不晚于单据日期，失效日期为空或覆盖单据日期。 */
function lookupPrice(db, kind, query = {}) {
  const definition = definitionOf(kind)
  const supplierInput = kind === 'sales' ? query.customerId : query.supplierId
  const partnerId = int(supplierInput)
  const materialId = int(query.materialId)
  if (!materialId) throw new Error('查询价格政策需要物料。')
  const date = typeof query.date === 'string' && query.date ? dateText(query.date, '查询日期') : ''
  const day = date || today()
  const clauses = ['p.material_id = ?', "p.status = 'active'", "p.effective_from <> ''", 'p.effective_from <= ?']
  const params = [materialId, day]
  if (partnerId) {
    clauses.push('p.' + definition.partnerColumn + ' = ?')
    params.push(partnerId)
  }
  clauses.push("(p.effective_to = '' OR p.effective_to IS NULL OR p.effective_to >= ?)")
  params.push(day)
  const row = get(db, 'SELECT p.*, ' + definition.partnerTable + '.code AS partner_code, ' +
    definition.partnerTable + '.name AS partner_name, m.code AS material_code, m.name AS material_name ' +
    'FROM ' + definition.table + ' p LEFT JOIN ' + definition.partnerTable + ' ON ' + definition.partnerTable + '.id = p.' +
    definition.partnerColumn + ' LEFT JOIN materials m ON m.id = p.material_id WHERE ' + clauses.join(' AND ') +
    ' ORDER BY p.effective_from DESC, p.id DESC LIMIT 1', params)
  return { row: row || null, price: row ? round2(row.price) : null }
}

export function listSalesPrices(db, query = {}) {
  return listPrices(db, 'sales', query)
}

export function listPurchasePrices(db, query = {}) {
  return listPrices(db, 'purchase', query)
}

export function saveSalesPrice(db, body = {}) {
  return savePrice(db, 'sales', body)
}

export function savePurchasePrice(db, body = {}) {
  return savePrice(db, 'purchase', body)
}

export function deleteSalesPrice(db, id) {
  return deletePrice(db, 'sales', id)
}

export function deletePurchasePrice(db, id) {
  return deletePrice(db, 'purchase', id)
}

export function lookupSalesPrice(db, query = {}) {
  return lookupPrice(db, 'sales', query)
}

export function lookupPurchasePrice(db, query = {}) {
  return lookupPrice(db, 'purchase', query)
}

/** 报价单明细单价兜底：客户 + 物料在单据日期的生效政策，没有政策时返回 null。 */
export function salesPolicyOf(db, customerId, materialId, date) {
  if (!int(customerId) || !int(materialId)) return null
  const result = lookupPrice(db, 'sales', { customerId, materialId, date })
  return result.row
}

/**
 * 采购申请明细单价兜底：指定供应商时取该供应商政策，否则取物料最近生效的采购政策。
 * 申请单本身不带供应商，转采购订单时才指定供应商与下单价。
 */
export function purchasePolicyOf(db, supplierId, materialId, date) {
  if (!int(materialId)) return null
  const result = lookupPrice(db, 'purchase', { supplierId: int(supplierId) || undefined, materialId, date })
  return result.row
}
