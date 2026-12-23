/**
 * 生产服务：BOM、生产工单、工单领料、倒冲领料、退料、补料与完工入库。
 *
 * 工单按 BOM 展开用料与默认工序；领料与倒冲领料按未发数量出库并归集生产成本（5001），
 * 退料按退回仓库的加权平均价入库并冲减直接材料，补料只追加用料需求（再领料时出库），
 * 完工按 BOM 单位材料成本入库并从生产成本结转库存商品（1405）。库存读写复用
 * inventory.js 的加权平均实现，保证库存流水与总账同步。
 *
 * 领料 / 补料 / 退料 / 倒冲同时生成独立的材料单据（production_material_docs 与其明细）：
 * 单据头记录工单、仓库、金额与凭证，明细逐行记录物料、数量、单价、工序号与关联的库存流水。
 * 单据、库存流水与凭证在同一事务内写入，任一失败整体回滚；补料不移动库存，因此明细没有库存流水。
 */
import {
  all, get, int, nextNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen, getVoucher, removeAutoVouchers } from './voucher.js'
import {
  materialRow, stockIn, stockOut, stockRowOf, warehouseRow, writeInventoryVoucher,
} from './inventory.js'
// 结构树由 PLM 服务按生效基准日展开，这里只在其结果上回填用料行绑定的图纸；
// plm.js 反向引用本文件的生效判断，循环导入只在本模块内延迟使用，不影响初始化。
import { bomTree } from './plm.js'

const DEFAULT_OPERATIONS = [
  { name: '钣金下料', work_center: '钣金线', plan_hours: 6 },
  { name: '贴片与装配', work_center: 'SMT 线', plan_hours: 10 },
  { name: '整机调试与老化', work_center: '测试区', plan_hours: 4 },
]

const EFFECTIVE_STATUS_LABELS = { effective: '生效中', future: '未生效', expired: '已失效', unset: '未设置' }
const EFFECTIVE_STATUS_HINTS = {
  effective: '生效日期不晚于基准日且没有失效，按生效处理',
  future: '生效日期晚于基准日，尚未生效',
  expired: '失效日期早于基准日，已失效',
  unset: '未设置生效日期，按长期有效处理',
}

/** 日期归一：空值返回空串，格式或日历日非法抛中文错误；生效区间与基准日共用这一口径。 */
export function normalizeDate(value, label = '日期') {
  const raw = text(value)
  if (!raw) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(label + '格式应为 YYYY-MM-DD。')
  const [year, month, day] = raw.split('-').map((part) => Number(part))
  const parsed = new Date(year, month - 1, day)
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    throw new Error(label + '不是有效日期：' + raw)
  }
  return raw
}

/**
 * BOM 生效状态：以 asOf（默认今天）为基准，日期边界都按「含当天」判断。
 *
 * 无生效与失效日期记为 unset（按长期有效处理但单独标记）；生效日期晚于基准日为 future，
 * 失效日期早于基准日为 expired，其余为 effective。两个日期都存在但生效晚于失效时，
 * 先判 future 再判 expired，因此永远不会落到 effective；区间倒置标记 effective_range_invalid，
 * 供页面提示历史脏数据，保存时则由 saveBom 直接拒绝。
 */
export function bomEffectiveInfo(row, asOfInput) {
  const asOf = normalizeDate(asOfInput, '基准日期') || today()
  const from = text(row && row.effective_from)
  const to = text(row && row.effective_to)
  let status = 'effective'
  if (!from && !to) status = 'unset'
  else if (from && from > asOf) status = 'future'
  else if (to && to < asOf) status = 'expired'
  return {
    effective_status: status,
    effective_label: EFFECTIVE_STATUS_LABELS[status],
    effective_from: from,
    effective_to: to,
    effective_as_of: asOf,
    effective_hint: EFFECTIVE_STATUS_HINTS[status],
    effective_range_invalid: Boolean(from && to && from > to),
    is_effective: status === 'effective' || status === 'unset',
  }
}

/** 按基准日取生效中的启用 BOM：生效日期最新优先，未设置生效日期的排在有日期版本之后。 */
export function effectiveBomOf(db, materialId, asOfInput) {
  const asOf = normalizeDate(asOfInput, '基准日期') || today()
  const rows = all(db, `SELECT * FROM boms WHERE material_id = ? AND status = 'active'
    ORDER BY CASE WHEN effective_from = '' THEN 1 ELSE 0 END, effective_from DESC, id DESC`, [int(materialId)])
  for (const row of rows) {
    const info = bomEffectiveInfo(row, asOf)
    if (info.is_effective) return Object.assign(row, info)
  }
  return null
}

function anyBomOfMaterial(db, materialId) {
  return get(db, 'SELECT id, code, version, effective_from, effective_to, status FROM boms WHERE material_id = ? ORDER BY id DESC LIMIT 1', [int(materialId)])
}

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

// 材料单据类型：单号前缀、中文名与库存方向一一对应；doc_type 同时是列表筛选的取值。
const MATERIAL_DOC_TYPES = {
  issue: { prefix: 'LL', label: '生产领料' },
  supplement: { prefix: 'BL', label: '生产补料' },
  return: { prefix: 'TL', label: '生产退料' },
  backflush: { prefix: 'DC', label: '生产倒冲' },
}

/** 类型中文名：未知类型原样返回，保证历史脏数据也能显示。 */
export function materialDocTypeLabel(type) {
  const docType = MATERIAL_DOC_TYPES[text(type)]
  return docType ? docType.label : text(type)
}

/** 当前操作员显示名：写入单据头便于按经办人追溯；读取失败不阻塞记账。 */
function operatorNameOf(store) {
  try {
    const user = store.currentUser()
    return text((user && (user.display_name || user.username)) || '')
  } catch {
    return ''
  }
}

/**
 * 材料单据头 + 明细：必须由调用方在库存/凭证所在的同一个事务内调用，
 * 失败时随事务整体回滚，不会留下只有单据没有流水（或反之）的账。
 * stock_txn_id 由调用方传入当前行实际写入的库存流水 ID；补料不移动库存，传 null。
 */
function createMaterialDoc(db, input) {
  const type = MATERIAL_DOC_TYPES[input.doc_type]
  if (!type) throw new Error('未知的材料单据类型：' + input.doc_type)
  const number = nextNumber(db, type.prefix, input.period)
  const docId = insert(db, 'production_material_docs', {
    number,
    doc_type: input.doc_type,
    date: input.date,
    period: input.period,
    work_order_id: input.work_order_id ? Number(input.work_order_id) : null,
    work_order_number: text(input.work_order_number),
    warehouse_id: input.warehouse_id ? Number(input.warehouse_id) : null,
    status: 'posted',
    total_amount: round2(input.total_amount),
    voucher_id: input.voucher_id ? Number(input.voucher_id) : null,
    voucher_number: text(input.voucher_number),
    operator: text(input.operator),
    remark: text(input.remark),
    created_at: nowStamp(),
  })
  const lines = Array.isArray(input.lines) ? input.lines : []
  for (const line of lines) {
    const stockTxnId = line.stock_txn_id === undefined || line.stock_txn_id === null
      ? null
      : Number(line.stock_txn_id)
    insert(db, 'production_material_doc_lines', {
      doc_id: docId,
      material_id: Number(line.material_id),
      material_code: text(line.material_code),
      material_name: text(line.material_name),
      qty: round2(line.qty),
      unit_cost: round2(line.unit_cost),
      amount: round2(line.amount),
      operation_seq: int(line.operation_seq),
      stock_txn_id: stockTxnId || null,
      remark: text(line.remark),
    })
  }
  return {
    id: docId, number, doc_type: input.doc_type, doc_type_label: type.label,
    line_count: lines.length, total_amount: round2(input.total_amount),
  }
}

/**
 * 刚写入的库存流水 ID：同一事务内按物料 + 仓库 + 来源单据取最新一条。
 * 一张材料单据内同一物料的明细唯一（各行按物料去重），因此不会取错行。
 */
function stockTxnIdOf(db, materialId, warehouseId, workOrderId) {
  const row = get(db, `SELECT id FROM inventory_movements
    WHERE material_id = ? AND warehouse_id = ? AND source_type = 'work_order' AND source_id = ?
    ORDER BY id DESC LIMIT 1`,
  [int(materialId), int(warehouseId), int(workOrderId)])
  return row ? Number(row.id) : null
}

/** 单据头仓库：显式仓库优先，否则取首行实际出入库仓库；补料没有仓库时留空。 */
function docWarehouseIdOf(prepared, body) {
  const explicit = int(body && body.warehouse_id)
  if (explicit) return explicit
  const first = (Array.isArray(prepared) ? prepared : []).find((item) => int(item && item.warehouseId))
  return first ? int(first.warehouseId) : null
}

/**
 * 删除单张自动凭证：一张工单可以多次退料，每次各生成一张凭证，
 * 失败补偿时只能按凭证 id 清理本次凭证，不能按来源批量删除。
 */
function deleteVoucherOfId(db, voucherId) {
  transaction(db, () => {
    run(db, 'DELETE FROM voucher_entries WHERE voucher_id = ?', [Number(voucherId)])
    run(db, 'DELETE FROM vouchers WHERE id = ?', [Number(voucherId)])
  })
}

function defaultWarehouseIdOf(db, material) {
  if (material && material.default_warehouse_id) return Number(material.default_warehouse_id)
  const row = get(db, 'SELECT id FROM warehouses ORDER BY id LIMIT 1')
  if (!row) throw new Error('尚未维护仓库，无法办理生产出入库。')
  return Number(row.id)
}

function bomRowOf(db, id) {
  return get(db, `SELECT b.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit, m.category AS material_category
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id WHERE b.id = ?`, [int(id)])
}

/**
 * BOM 用料图纸：用料行可绑定 PLM 图文档，读取时带出编号、名称、版本、状态与文件名，
 * 附件本体不进列表，只给是否已上传附件的标记，预览走 /plm/documents/:id/file。
 */
const LINE_DOCUMENT_SELECT = `d.code AS document_code, d.name AS document_name,
  d.version AS document_version, d.status AS document_status, d.file_name AS document_file_name,
  d.file_type AS document_file_type,
  CASE WHEN length(d.file_data) > 0 THEN 1 ELSE 0 END AS document_has_file`

function lineDocumentView(line) {
  const documentId = line && line.document_id !== null && line.document_id !== undefined
    ? int(line.document_id) : 0
  return {
    document_id: documentId > 0 ? documentId : null,
    document_code: text(line && line.document_code),
    document_name: text(line && line.document_name),
    document_version: text(line && line.document_version),
    document_status: text(line && line.document_status),
    document_file_name: text(line && line.document_file_name),
    document_file_type: text(line && line.document_file_type),
    document_has_file: int(line && line.document_has_file) === 1,
  }
}

/**
 * BOM 用料行绑定图纸校验：文档必须存在、类型为图纸且未作废。
 *
 * 规范 / 3D 模型 / 其他类型与已作废图纸一律拒绝，避免把非图纸文档或失效图纸挂到用料行；
 * 留空表示不绑定图纸，返回 null。文档关联物料与用料物料不一致时允许，
 * 装配图挂在子件行上属于常见用法，具体对应关系由工程端维护。
 */
function lineDocumentOf(db, raw, label) {
  const value = text(raw)
  if (!value) return null
  const id = int(value)
  if (id < 1) throw new Error(label + '图纸 ID 不合法：' + value)
  const row = get(db, `SELECT id, code, name, doc_type, version, status FROM plm_documents WHERE id = ?`, [id])
  if (!row) throw new Error(label + '图纸不存在：' + value)
  if (text(row.doc_type) !== 'drawing') {
    throw new Error(label + '只能绑定图纸类型图文档，当前文档「' + text(row.code) + '」类型为 ' + text(row.doc_type) + '。')
  }
  if (text(row.status) === 'obsolete') {
    throw new Error(label + '图纸「' + text(row.code) + '」已作废，不能绑定到 BOM 用料。')
  }
  return row
}

/** BOM 级图纸：图文档通过 plm_documents.bom_id 关联整份 BOM，与用料行绑定互不替代。 */
function bomDocumentListOf(db, bomId) {
  return all(db, `SELECT id, code, name, doc_type, version, status, file_name, file_type, file_size,
      updated_at, CASE WHEN length(file_data) > 0 THEN 1 ELSE 0 END AS has_file
    FROM plm_documents WHERE bom_id = ? ORDER BY id DESC`, [int(bomId)])
    .map((row) => Object.assign({}, row, { has_file: int(row.has_file) === 1 }))
}

function bomDetail(db, id, asOfInput) {
  const row = bomRowOf(db, id)
  if (!row) throw new Error('BOM 不存在。')
  row.unit_cost = Number(row.qty) > 0 ? round2(Number(row.cost) / Number(row.qty)) : 0
  const info = bomEffectiveInfo(row, asOfInput)
  Object.assign(row, info)
  const lines = all(db, `SELECT l.*, m.code, m.name AS material_name, m.spec, m.unit, ` + LINE_DOCUMENT_SELECT + `
    FROM bom_lines l JOIN materials m ON m.id = l.material_id
    LEFT JOIN plm_documents d ON d.id = l.document_id
    WHERE l.bom_id = ? ORDER BY l.id`, [int(id)])
    .map((line) => Object.assign(line, lineDocumentView(line)))
  const documents = bomDocumentListOf(db, id)
  return {
    row,
    lines,
    documents,
    as_of: info.effective_as_of,
    document_summary: {
      line_bound: lines.filter((line) => line.document_id).length,
      line_missing: lines.length - lines.filter((line) => line.document_id).length,
      bom_documents: documents.length,
    },
  }
}

export function listBoms(store, query = {}) {
  const db = store.requireDb()
  const asOf = normalizeDate(query.asOf, '基准日期') || today()
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('b.status = ?'); params.push(text(query.status)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(b.code LIKE ? OR b.name LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM boms b LEFT JOIN materials m ON m.id = b.material_id' + where, params)
  const rows = all(db, `SELECT b.*, m.code AS material_code, m.name AS material_name, m.unit AS material_unit,
      (SELECT COUNT(*) FROM bom_lines l WHERE l.bom_id = b.id) AS line_count
    FROM boms b LEFT JOIN materials m ON m.id = b.material_id` + where +
    ' ORDER BY b.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  for (const row of rows) {
    row.unit_cost = Number(row.qty) > 0 ? round2(Number(row.cost) / Number(row.qty)) : 0
    Object.assign(row, bomEffectiveInfo(row, asOf))
  }
  return { rows, total: totalRow ? Number(totalRow.n) : 0, page, pageSize, as_of: asOf }
}

export function getBom(store, id, query = {}) {
  return bomDetail(store.requireDb(), id, query && query.asOf)
}

/** 工序号归一：留空表示通用工序（0），只接受非负整数，避免小数或负数进入倒冲筛选。 */
function normalizeOperationSeq(value, label) {
  if (value === undefined || value === null || String(value).trim() === '') return 0
  const seq = Number(value)
  if (!Number.isInteger(seq) || seq < 0) {
    throw new Error(label + '工序号必须是非负整数（留空表示通用工序）。')
  }
  return seq
}

export function saveBom(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const id = int(body.id)
    const current = id ? bomRowOf(db, id) : null
    if (id && !current) throw new Error('BOM 不存在。')
    const material = materialRow(db, body.material_id || (current ? current.material_id : 0))
    const name = text(body.name) || (material.name + ' BOM')
    const version = text(body.version, 'A')
    const qty = round2(body.qty === undefined ? 1 : body.qty)
    if (qty <= 0) throw new Error('BOM 产出数量必须大于零。')
    const status = text(body.status, current ? current.status : 'active')
    // 生效区间是可编辑字段：请求未带该字段时保留现值，避免编辑其他字段把工程变更写入的生效日期清空
    const effectiveFrom = body.effective_from === undefined
      ? text(current ? current.effective_from : '') : normalizeDate(body.effective_from, '生效日期')
    const effectiveTo = body.effective_to === undefined
      ? text(current ? current.effective_to : '') : normalizeDate(body.effective_to, '失效日期')
    if (effectiveFrom && effectiveTo && effectiveFrom > effectiveTo) {
      throw new Error('生效日期不能晚于失效日期。')
    }
    const inputs = Array.isArray(body.lines) ? body.lines : []
    if (!inputs.length) throw new Error('请至少填写一行 BOM 用料明细。')
    const seen = new Set()
    const lines = inputs.map((line, index) => {
      const component = materialRow(db, line.material_id)
      if (seen.has(Number(component.id))) throw new Error('BOM 用料中物料重复：' + component.code)
      seen.add(Number(component.id))
      const lineQty = round2(line.qty)
      if (lineQty <= 0) throw new Error('第 ' + (index + 1) + ' 行用料数量必须大于零。')
      let scrapRate = Number(line.scrap_rate) || 0
      if (scrapRate < 0 || scrapRate > 1) throw new Error('第 ' + (index + 1) + ' 行损耗率必须在 0 到 1 之间。')
      scrapRate = round2(scrapRate)
      let unitCost = round2(line.unit_cost)
      if (!unitCost) unitCost = round2(component.purchase_price)
      // 图纸绑定：未传字段时按空处理，传 null / '' 表示解除绑定
      const documentRaw = line.document_id === undefined ? line.documentId : line.document_id
      const document = documentRaw === undefined || documentRaw === null || text(documentRaw) === ''
        ? null : lineDocumentOf(db, documentRaw, '第 ' + (index + 1) + ' 行')
      return {
        material_id: Number(component.id), qty: lineQty, scrap_rate: scrapRate, unit_cost: unitCost,
        operation_seq: normalizeOperationSeq(line.operation_seq, '第 ' + (index + 1) + ' 行'),
        document_id: document ? Number(document.id) : null,
      }
    })
    const cost = round2(lines.reduce((sum, line) => round2(sum + line.qty * (1 + line.scrap_rate) * line.unit_cost), 0))
    let code = text(body.code)
    if (!code && current) code = current.code
    if (!code) code = nextNumber(db, 'BOM', periodOfDate(today()))
    const duplicate = get(db, 'SELECT id FROM boms WHERE code = ?', [code])
    if (duplicate && Number(duplicate.id) !== id) throw new Error('BOM 编码已存在：' + code)
    let bomId = id
    if (id) {
      run(db, `UPDATE boms SET code = ?, name = ?, material_id = ?, version = ?, qty = ?, status = ?, cost = ?,
          effective_from = ?, effective_to = ?, remark = ?
        WHERE id = ?`, [code, name, Number(material.id), version, qty, status, cost,
        effectiveFrom, effectiveTo, text(body.remark), id])
      run(db, 'DELETE FROM bom_lines WHERE bom_id = ?', [id])
    } else {
      bomId = insert(db, 'boms', {
        code, name, material_id: Number(material.id), version, qty, status, cost,
        effective_from: effectiveFrom, effective_to: effectiveTo,
        remark: text(body.remark), created_at: nowStamp(),
      })
    }
    for (const line of lines) insert(db, 'bom_lines', { bom_id: bomId, ...line })
    return bomDetail(db, bomId)
  })
}

export function deleteBom(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const bom = get(db, 'SELECT * FROM boms WHERE id = ?', [int(id)])
    if (!bom) throw new Error('BOM 不存在。')
    const used = get(db, 'SELECT COUNT(*) AS n FROM work_orders WHERE bom_id = ?', [Number(bom.id)])
    if (used && Number(used.n) > 0) throw new Error('BOM 已被 ' + Number(used.n) + ' 张工单引用，不能删除。')
    run(db, 'DELETE FROM bom_lines WHERE bom_id = ?', [Number(bom.id)])
    run(db, 'DELETE FROM boms WHERE id = ?', [Number(bom.id)])
    return { deleted: true, id: Number(bom.id) }
  })
}

/** 单张 BOM 的用料行图纸索引：material_id → 图纸字段，供结构树按父 BOM 回填直接子件图纸。 */
function lineDocumentIndexOf(db, bomId) {
  const index = new Map()
  const rows = all(db, `SELECT l.material_id, l.document_id, ` + LINE_DOCUMENT_SELECT + `
    FROM bom_lines l LEFT JOIN plm_documents d ON d.id = l.document_id
    WHERE l.bom_id = ?`, [int(bomId)])
  for (const row of rows) index.set(Number(row.material_id), row)
  return index
}

/**
 * 递归回填结构树节点的图纸与来源 BOM：节点本身来自父 BOM 的用料行，
 * 因此图纸取父 BOM 该物料的用料行绑定，来源版本取父 BOM 版本；子节点继续按自身 BOM 展开。
 */
function attachTreeNodeDocuments(db, nodes, parent, summary, cache) {
  const list = Array.isArray(nodes) ? nodes : []
  if (!list.length) return
  let index = cache.get(Number(parent.id))
  if (!index) {
    index = lineDocumentIndexOf(db, parent.id)
    cache.set(Number(parent.id), index)
  }
  for (const node of list) {
    const line = index.get(Number(node.material_id)) || null
    Object.assign(node, lineDocumentView(line), {
      source_bom_id: Number(parent.id),
      source_bom_code: text(parent.code),
      source_bom_version: text(parent.version),
    })
    summary.nodes += 1
    if (node.document_id) summary.with_document += 1
    if (Array.isArray(node.children) && node.children.length) {
      attachTreeNodeDocuments(db, node.children, {
        id: node.bom_id || node.id,
        code: node.code,
        version: node.bom_version || node.version,
      }, summary, cache)
    }
  }
}

/**
 * BOM 多级结构 + 用料图纸：在 plm.bomTree 的生效版本展开结果上回填每行绑定的图纸，
 * 并为节点补充来源 BOM（父级 BOM 的编号与版本），根节点带 BOM 级关联图纸列表。
 * 结构展开、循环与截断判断仍由 PLM 服务负责，本函数不改动树形与节点字段语义。
 */
export function bomTreeWithDocuments(db, idInput, options = {}) {
  const tree = bomTree(db, idInput, options)
  const cache = new Map()
  const summary = { nodes: 0, with_document: 0 }
  const root = tree.row || {}
  const bomDocuments = bomDocumentListOf(db, root.id)
  attachTreeNodeDocuments(db, tree.children, {
    id: root.id,
    code: root.code,
    version: root.bom_version || root.version,
  }, summary, cache)
  return Object.assign(tree, {
    documents: bomDocuments,
    document_summary: {
      nodes: summary.nodes,
      with_document: summary.with_document,
      without_document: summary.nodes - summary.with_document,
      bom_documents: bomDocuments.length,
    },
  })
}

function workOrderRowOf(db, id) {
  return get(db, `SELECT w.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec,
      m.unit AS material_unit, m.category AS material_category,
      b.code AS bom_code, b.qty AS bom_qty
    FROM work_orders w
    LEFT JOIN materials m ON m.id = w.material_id
    LEFT JOIN boms b ON b.id = w.bom_id
    WHERE w.id = ?`, [int(id)])
}

/** 工单单位材料成本：优先按 BOM 标准用量计算，没有 BOM 时按已展开用料折算。 */
function workOrderUnitMaterialCost(db, workOrder) {
  const qty = Number(workOrder.qty)
  if (!(qty > 0)) return 0
  if (workOrder.bom_id) {
    const line = get(db, `SELECT COALESCE(SUM(qty * (1 + scrap_rate) * unit_cost), 0) AS n
      FROM bom_lines WHERE bom_id = ?`, [Number(workOrder.bom_id)])
    const bomQty = Number(workOrder.bom_qty) > 0 ? Number(workOrder.bom_qty) : 1
    const unitCost = line ? round2(line.n / bomQty) : 0
    if (unitCost > 0) return unitCost
  }
  const expanded = get(db, `SELECT COALESCE(SUM(required_qty * unit_cost), 0) AS n
    FROM work_order_materials WHERE work_order_id = ?`, [Number(workOrder.id)])
  return expanded ? round2(expanded.n / qty) : 0
}

/** 工单 BOM 生效信息始终按工单日期计算，BOM 后续改期不会改写历史工单的可用性判断。 */
function attachWorkOrderBomEffective(db, row) {
  if (!row.bom_id) return row
  const bom = get(db, 'SELECT * FROM boms WHERE id = ?', [Number(row.bom_id)])
  if (!bom) return row
  const info = bomEffectiveInfo(bom, row.date)
  row.bom_effective_status = info.effective_status
  row.bom_effective_label = info.effective_label
  row.bom_effective_from = info.effective_from
  row.bom_effective_to = info.effective_to
  row.bom_effective_as_of = info.effective_as_of
  row.bom_effective_hint = info.effective_hint
  return row
}

function workOrderDetail(db, id) {
  const row = workOrderRowOf(db, id)
  if (!row) throw new Error('工单不存在。')
  const materials = all(db, `SELECT wm.*, m.code, m.name AS material_name, m.spec, m.unit,
      ROUND(wm.required_qty - wm.issued_qty, 2) AS remaining_qty
    FROM work_order_materials wm JOIN materials m ON m.id = wm.material_id
    WHERE wm.work_order_id = ? ORDER BY wm.id`, [int(id)])
  // 工序进度：过站数量与报工数量分别来自 mes_operation_passes / mes_reports，
  // 用相关子查询聚合，保持原有 seq + id 排序与工序行字段不变。
  const operations = all(db, `SELECT o.*,
      (SELECT COALESCE(SUM(p.qty), 0) FROM mes_operation_passes p WHERE p.operation_id = o.id) AS pass_qty,
      (SELECT COUNT(*) FROM mes_operation_passes p WHERE p.operation_id = o.id) AS pass_count,
      (SELECT p.date FROM mes_operation_passes p WHERE p.operation_id = o.id
        ORDER BY p.date DESC, p.id DESC LIMIT 1) AS last_pass_at,
      (SELECT p.station FROM mes_operation_passes p WHERE p.operation_id = o.id
        ORDER BY p.date DESC, p.id DESC LIMIT 1) AS last_pass_station,
      (SELECT COALESCE(SUM(r.good_qty), 0) FROM mes_reports r WHERE r.operation_id = o.id) AS good_qty,
      (SELECT COALESCE(SUM(r.defect_qty), 0) FROM mes_reports r WHERE r.operation_id = o.id) AS defect_qty
    FROM work_order_operations o WHERE o.work_order_id = ? ORDER BY o.seq, o.id`, [int(id)])
  for (const operation of operations) {
    operation.pass_qty = round2(operation.pass_qty)
    operation.pass_count = int(operation.pass_count)
    operation.good_qty = round2(operation.good_qty)
    operation.defect_qty = round2(operation.defect_qty)
    operation.last_pass_at = text(operation.last_pass_at)
    operation.last_pass_station = text(operation.last_pass_station)
  }
  row.progress = Number(row.qty) > 0 ? round2(Number(row.completed_qty) / Number(row.qty) * 100) : 0
  row.unit_cost = workOrderUnitMaterialCost(db, row)
  attachWorkOrderBomEffective(db, row)
  return { row, materials, operations }
}

export function listWorkOrders(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('w.status = ?'); params.push(text(query.status)) }
  if (text(query.from)) { clauses.push('w.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('w.date <= ?'); params.push(text(query.to)) }
  if (text(query.workshop)) { clauses.push('w.workshop = ?'); params.push(text(query.workshop)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(w.number LIKE ? OR m.code LIKE ? OR m.name LIKE ? OR w.workshop LIKE ?)')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id' + where, params)
  const rows = all(db, `SELECT w.*, m.code AS material_code, m.name AS material_name, m.unit AS material_unit,
      b.code AS bom_code,
      (SELECT COUNT(*) FROM work_order_materials wm WHERE wm.work_order_id = w.id) AS material_count,
      (SELECT COALESCE(SUM(CASE WHEN wm.required_qty - wm.issued_qty > 0.004 THEN wm.required_qty - wm.issued_qty ELSE 0 END), 0)
        FROM work_order_materials wm WHERE wm.work_order_id = w.id) AS pending_issue_qty
    FROM work_orders w
    LEFT JOIN materials m ON m.id = w.material_id
    LEFT JOIN boms b ON b.id = w.bom_id` + where +
    ' ORDER BY w.date DESC, w.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  for (const row of rows) {
    row.progress = Number(row.qty) > 0 ? round2(Number(row.completed_qty) / Number(row.qty) * 100) : 0
    // 待领 / 待倒冲用料合计：与领料、倒冲接口按 BOM 未领数量判断的口径一致
    row.pending_issue_qty = round2(row.pending_issue_qty)
  }
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN w.status IN ('planned', 'released') THEN w.qty ELSE 0 END), 0) AS planned_qty,
      COALESCE(SUM(w.completed_qty), 0) AS completed_qty
    FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id` + where, params)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      planned_qty: round2(summaryRow ? summaryRow.planned_qty : 0),
      completed_qty: round2(summaryRow ? summaryRow.completed_qty : 0),
    },
  }
}

export function getWorkOrder(store, id) {
  return workOrderDetail(store.requireDb(), id)
}

/** 产出物料当前启用的工艺路线：同物料多版本时取最新一张，与 MES 报工取路线的口径一致。 */
function activeProcessRouteOf(db, materialId) {
  return get(db, "SELECT * FROM mes_process_routes WHERE material_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1", [int(materialId)])
}

/** 工艺路线工序 → 工单工序：计划工时取标准工时，工价与工作中心随路线快照进工单。 */
function routeOperationRowsOf(db, routeId) {
  return all(db, `SELECT o.seq, o.name, o.work_center_id, w.name AS work_center,
      o.standard_hours, o.piece_rate FROM mes_process_operations o
    LEFT JOIN mes_work_centers w ON w.id = o.work_center_id
    WHERE o.route_id = ? ORDER BY o.seq, o.id`, [int(routeId)]).map((row) => ({
    seq: int(row.seq, 1),
    name: text(row.name),
    work_center_id: int(row.work_center_id) || null,
    work_center: text(row.work_center),
    plan_hours: round2(row.standard_hours),
    piece_rate: round2(row.piece_rate),
  }))
}

/**
 * 工单排工工序：显式传入的工序优先，未传时按产出物料的启用工艺路线带入，
 * 路线不存在才回退到默认工序。显式传入时工作中心按 id 查名称写入文本快照，
 * 后续维护工作中心名称不会改写历史工单。
 */
function workOrderOperationRows(db, materialId, inputs) {
  const list = Array.isArray(inputs) ? inputs : []
  if (list.length) {
    return list.map((input, index) => {
      const row = input && typeof input === 'object' ? input : {}
      const label = '第 ' + (index + 1) + ' 行工序'
      const seq = int(row.seq, index + 1)
      if (seq <= 0) throw new Error(label + '序号必须是正整数。')
      const name = text(row.name)
      if (!name) throw new Error(label + '名称不能为空。')
      const planHours = round2(row.plan_hours === undefined || row.plan_hours === null || row.plan_hours === '' ? 0 : row.plan_hours)
      if (planHours < 0) throw new Error(label + '计划工时不能为负数。')
      const pieceRate = round2(row.piece_rate === undefined || row.piece_rate === null || row.piece_rate === '' ? 0 : row.piece_rate)
      if (pieceRate < 0) throw new Error(label + '计件工价不能为负数。')
      const workCenterId = int(row.work_center_id)
      let center = null
      if (workCenterId) {
        center = get(db, 'SELECT * FROM mes_work_centers WHERE id = ?', [workCenterId])
        if (!center) throw new Error(label + '的工作中心不存在：' + text(row.work_center_id))
      }
      return {
        seq,
        name,
        work_center_id: center ? Number(center.id) : null,
        work_center: center ? text(center.name) : text(row.work_center),
        plan_hours: planHours,
        piece_rate: pieceRate,
      }
    })
  }
  const route = activeProcessRouteOf(db, materialId)
  if (route) return routeOperationRowsOf(db, route.id)
  return DEFAULT_OPERATIONS.map((operation, index) => ({
    seq: index + 1,
    name: operation.name,
    work_center_id: null,
    work_center: operation.work_center,
    plan_hours: round2(operation.plan_hours),
    piece_rate: 0,
  }))
}

/**
 * 排工模板：新建工单选择成品后按当前启用工艺路线带入工序，没有启用路线时返回默认工序，
 * 由界面提示「未维护工艺路线」。route 为 null 表示走了默认工序口径。
 */
export function workOrderOperationTemplate(db, materialId) {
  if (!int(materialId)) throw new Error('请选择成品物料后再带入工序模板。')
  const material = materialRow(db, materialId)
  const route = activeProcessRouteOf(db, material.id)
  if (!route) {
    return {
      route: null,
      source: 'default',
      operations: DEFAULT_OPERATIONS.map((operation, index) => ({
        seq: index + 1,
        name: operation.name,
        work_center_id: null,
        work_center: operation.work_center,
        plan_hours: round2(operation.plan_hours),
        piece_rate: 0,
      })),
    }
  }
  return {
    route: { id: Number(route.id), code: text(route.code), name: text(route.name), version: text(route.version) },
    source: 'route',
    operations: routeOperationRowsOf(db, route.id),
  }
}

export function saveWorkOrder(store, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const date = text(body.date, today())
    const period = periodOfDate(date)
    assertPeriodOpen(db, period)
    const material = materialRow(db, body.material_id)
    const qty = round2(body.qty)
    if (qty <= 0) throw new Error('工单数量必须大于零。')
    let bomId = int(body.bom_id)
    let bom = null
    let bomInfo = null
    if (bomId) {
      bom = get(db, 'SELECT * FROM boms WHERE id = ?', [bomId])
      if (!bom) throw new Error('BOM 不存在。')
      if (Number(bom.material_id) !== Number(material.id)) throw new Error('BOM 的产出物料与工单成品不一致。')
      if (bom.status !== 'active') throw new Error('BOM「' + bom.code + '」已停用，不能下达工单。')
      bomInfo = bomEffectiveInfo(bom, date)
      if (bomInfo.effective_status === 'future') {
        throw new Error('BOM「' + bom.code + '」的生效日期为 ' + bomInfo.effective_from +
          '，在工单日期 ' + date + ' 尚未生效，不能下达工单。')
      }
      if (bomInfo.effective_status === 'expired') {
        throw new Error('BOM「' + bom.code + '」已于 ' + bomInfo.effective_to + ' 失效，在工单日期 ' +
          date + ' 不可用，不能下达工单。')
      }
    } else {
      // 未指定 BOM 时按生效时间优先：只在工单日期生效中的启用版本里取生效日期最新的一张
      const candidates = all(db, `SELECT * FROM boms WHERE material_id = ? AND status = 'active'
        ORDER BY CASE WHEN effective_from = '' THEN 1 ELSE 0 END, effective_from DESC, id DESC`, [Number(material.id)])
      if (!candidates.length) throw new Error('成品「' + material.name + '」未维护启用的 BOM，无法下达工单。')
      for (const candidate of candidates) {
        const info = bomEffectiveInfo(candidate, date)
        if (info.is_effective) { bom = candidate; bomInfo = info; break }
      }
      if (!bom) {
        const detail = candidates.map((candidate) => {
          const info = bomEffectiveInfo(candidate, date)
          const range = info.effective_status === 'future' ? '，' + info.effective_from + ' 起'
            : info.effective_status === 'expired' ? '，' + info.effective_to + ' 失效'
              : info.effective_status === 'unset' ? '，未设置生效日期' : ''
          return candidate.code + '（' + info.effective_label + range + '）'
        }).join('、')
        throw new Error('成品「' + material.name + '」在工单日期 ' + date + ' 没有生效的启用 BOM：' + detail +
          '；请调整工单日期或 BOM 生效区间后重试。')
      }
      bomId = Number(bom.id)
    }
    const bomLines = all(db, 'SELECT * FROM bom_lines WHERE bom_id = ? ORDER BY id', [Number(bom.id)])
    if (!bomLines.length) throw new Error('BOM 没有用料明细，不能下达工单。')
    const bomOutputQty = Number(bom.qty) > 0 ? Number(bom.qty) : 1
    let workOrderNumber = nextNumber(db, 'WO', period)
    for (let guard = 0; guard < 1000; guard += 1) {
      if (!get(db, 'SELECT id FROM work_orders WHERE number = ?', [workOrderNumber])) break
      workOrderNumber = nextNumber(db, 'WO', period)
    }
    const workOrderId = insert(db, 'work_orders', {
      number: workOrderNumber, date, period,
      material_id: Number(material.id), bom_id: Number(bom.id), qty,
      completed_qty: 0, plan_start: text(body.plan_start), plan_end: text(body.plan_end),
      actual_start: null, actual_end: null, workshop: text(body.workshop),
      status: 'planned', priority: text(body.priority, 'normal'), remark: text(body.remark), created_at: nowStamp(),
    })
    for (const line of bomLines) {
      const component = materialRow(db, line.material_id)
      const requiredQty = round2(Number(line.qty) * qty / bomOutputQty * (1 + Number(line.scrap_rate)))
      const unitCost = Number(line.unit_cost) > 0 ? round2(line.unit_cost) : round2(component.purchase_price)
      insert(db, 'work_order_materials', {
        work_order_id: workOrderId, material_id: Number(component.id), required_qty: requiredQty,
        issued_qty: 0, unit_cost: unitCost, amount: round2(unitCost * requiredQty),
        operation_seq: Math.max(0, int(line.operation_seq)),
      })
    }
    const operations = workOrderOperationRows(db, material.id, body.operations)
    const operationIds = []
    for (const operation of operations) {
      operationIds.push(insert(db, 'work_order_operations', {
        work_order_id: workOrderId, seq: operation.seq, name: operation.name,
        work_center: operation.work_center, work_center_id: operation.work_center_id,
        plan_hours: operation.plan_hours, piece_rate: operation.piece_rate,
        actual_hours: 0, operator: '', status: 'pending', started_at: '', finished_at: '',
      }))
    }
    // 当前工序与工位取排工后的第一道工序，工单详情与报工过站据此判断「当前工序」
    const firstOperation = operations.length ? operations[0] : null
    run(db, 'UPDATE work_orders SET current_operation_id = ?, current_station = ? WHERE id = ?', [
      operationIds.length ? operationIds[0] : null,
      firstOperation ? text(firstOperation.work_center) : '',
      workOrderId,
    ])
    // 销售订单下推来源：同一来源与目标只登记一次，重复下推不会产生重复链路
    const salesOrderId = int(body.sales_order_id)
    if (salesOrderId) {
      if (!get(db, 'SELECT id FROM sales_orders WHERE id = ?', [salesOrderId])) {
        throw new Error('销售订单不存在：' + text(body.sales_order_id))
      }
      run(db, `INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at)
        VALUES (?, ?, ?, ?, ?, ?)`, ['sales_order', salesOrderId, 'work_order', workOrderId, 'push', nowStamp()])
    }
    const detail = workOrderDetail(db, workOrderId)
    // 未设置生效日期的 BOM 允许下单，但把提示随保存结果返回，避免静默使用长期有效口径
    const warnings = bomInfo && bomInfo.effective_status === 'unset'
      ? ['BOM「' + bom.code + '」未设置生效日期，已按长期有效处理；建议补充生效区间以参与后续生效校验。']
      : []
    return { ...detail, warnings }
  })
}

export function releaseWorkOrder(store, id, body = {}) {
  const db = store.requireDb()
  return transaction(db, () => {
    const workOrder = get(db, 'SELECT * FROM work_orders WHERE id = ?', [int(id)])
    if (!workOrder) throw new Error('工单不存在。')
    if (workOrder.status !== 'planned') throw new Error('只有计划状态的工单可以下达。')
    const start = text(body.actual_start, today())
    run(db, "UPDATE work_orders SET status = 'released', actual_start = ? WHERE id = ?", [start, Number(workOrder.id)])
    return workOrderDetail(db, workOrder.id)
  })
}

/** 单行领料明细准备：出库成本按仓库加权均价，无库存价时回退工单用料单价。 */
function buildIssueItem(db, row, warehouseId, qty) {
  const component = materialRow(db, row.material_id)
  const targetWarehouse = warehouseId || defaultWarehouseIdOf(db, component)
  const stock = stockRowOf(db, component.id, targetWarehouse)
  const unitCost = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(row.unit_cost)
  const issueQty = round2(qty)
  return {
    row, component, warehouseId: targetWarehouse, qty: issueQty, unitCost,
    amount: round2(issueQty * unitCost),
  }
}

/**
 * 领料记账事务：库存出库、已领数量回写、工单状态推进与材料单据共用一套实现。
 * 凭证在事务前生成，事务失败时按来源补偿删除，避免留下只有凭证没有出库的账；
 * 材料单据与库存流水在同一事务内写入，失败时一并回滚。
 */
function postIssueItems(db, workOrder, prepared, body, docType = 'issue', operator = '') {
  const date = text(body.date, today())
  const period = periodOfDate(date)
  const total = round2(prepared.reduce((sum, item) => round2(sum + item.amount), 0))
  const voucher = writeInventoryVoucher(db, {
    date,
    period,
    source: 'production_issue',
    source_id: workOrder.id,
    summary: (docType === 'backflush' ? '倒冲领料 ' : '生产领料 ') + workOrder.number,
    entries: [
      { account_code: '5001', debit: total, summary: '直接材料' },
      { account_code: '1403', credit: total, summary: '原材料领用' },
    ],
  })
  let materialDoc = null
  try {
    materialDoc = transaction(db, () => {
      const lines = []
      for (const item of prepared) {
        stockOut(db, {
          material_id: Number(item.component.id), warehouse_id: item.warehouseId, qty: item.qty,
          amount: item.amount, unit_cost: item.unitCost, allow_negative: true, date, period,
          type: 'production_out', source_type: 'work_order', source_id: workOrder.id,
          number: workOrder.number, remark: '生产领料 ' + workOrder.number,
        })
        lines.push({
          material_id: Number(item.component.id), material_code: item.component.code,
          material_name: item.component.name, qty: item.qty, unit_cost: item.unitCost,
          amount: item.amount, operation_seq: int(item.row.operation_seq),
          stock_txn_id: stockTxnIdOf(db, item.component.id, item.warehouseId, workOrder.id),
        })
        run(db, 'UPDATE work_order_materials SET issued_qty = ? WHERE id = ?', [
          round2(Number(item.row.issued_qty) + item.qty), Number(item.row.id),
        ])
      }
      if (workOrder.status === 'released') {
        run(db, "UPDATE work_orders SET status = 'in_progress' WHERE id = ?", [Number(workOrder.id)])
      }
      return createMaterialDoc(db, {
        doc_type: docType, date, period,
        work_order_id: Number(workOrder.id), work_order_number: workOrder.number,
        warehouse_id: docWarehouseIdOf(prepared, body),
        total_amount: total,
        voucher_id: voucher ? Number(voucher.id) : null,
        voucher_number: voucher ? text(voucher.number) : '',
        operator, remark: text(body.remark), lines,
      })
    })
  } catch (error) {
    // 只补偿本次凭证：同一工单可能已有历史领料/倒冲凭证，按来源批量删除会误删旧凭证
    if (voucher) deleteVoucherOfId(db, Number(voucher.id))
    throw new Error('生产领料失败：' + (error && error.message ? error.message : error))
  }
  return { total, voucher, materialDoc }
}

/** 倒冲 / 领料行返回结构：额外带工序号，供页面按工序核对与打印。 */
function issuedViewOf(item) {
  return {
    material_id: Number(item.component.id), code: item.component.code, name: item.component.name,
    unit: item.component.unit, qty: item.qty, unit_cost: item.unitCost, amount: item.amount,
    warehouse_id: item.warehouseId, operation_seq: int(item.row.operation_seq),
  }
}

/** 工单剩余未领数量：部分倒冲后用于返回剩余待倒冲数量。 */
function remainingPendingOf(db, workOrderId) {
  const row = get(db, `SELECT COALESCE(SUM(ROUND(required_qty - issued_qty, 2)), 0) AS n
    FROM work_order_materials WHERE work_order_id = ?`, [int(workOrderId)])
  return row ? round2(row.n) : 0
}

/** 部分倒冲返回体：与全量倒冲字段保持一致，补充本次口径与剩余待倒冲数量。 */
function backflushResponseOf(db, detail, prepared, total, voucher, mode, operationSeq, materialDoc) {
  const workOrderId = detail && detail.row ? Number(detail.row.id) : 0
  const voucherRow = voucher ? get(db, 'SELECT number FROM vouchers WHERE id = ?', [Number(voucher.id)]) : null
  return {
    ...detail,
    issued: prepared.map(issuedViewOf),
    amount: total,
    voucher_id: voucher ? Number(voucher.id) : null,
    line_count: prepared.length,
    number: detail && detail.row ? detail.row.number : '',
    voucher_number: voucherRow ? text(voucherRow.number) : '',
    material_doc_id: materialDoc ? Number(materialDoc.id) : null,
    material_doc_number: materialDoc ? text(materialDoc.number) : '',
    pending_qty: round2(prepared.reduce((sum, item) => round2(sum + item.qty), 0)),
    remaining_pending_qty: remainingPendingOf(db, workOrderId),
    mode,
    operation_seq: operationSeq,
  }
}

/**
 * 生产领料：按工单未发数量出库、归集直接材料，并生成领料单（doc_type=issue，单号 LL）。
 * docType 由倒冲全量口径复用为 backflush，保证倒冲生成的是倒冲单而不是领料单。
 */
export function issueWorkOrder(store, id, body = {}, options = {}) {
  const db = store.requireDb()
  const workOrder = workOrderRowOf(db, id)
  if (!workOrder) throw new Error('工单不存在。')
  if (!['released', 'in_progress'].includes(workOrder.status)) {
    throw new Error('只有已下达或生产中的工单可以领料，当前状态：' + workOrder.status + '。')
  }
  const date = text(body.date, today())
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const warehouseId = int(body.warehouse_id)
  if (warehouseId) warehouseRow(db, warehouseId)
  const rows = all(db, 'SELECT * FROM work_order_materials WHERE work_order_id = ? ORDER BY id', [Number(workOrder.id)])
  // 未发数量与出库成本先算清，再生成凭证；缺料时按 BOM 单价记账并允许负库存，保证工单可继续流转。
  const prepared = []
  for (const row of rows) {
    const remaining = round2(Number(row.required_qty) - Number(row.issued_qty))
    if (remaining <= 0.004) continue
    prepared.push(buildIssueItem(db, row, warehouseId, remaining))
  }
  if (!prepared.length) throw new Error('该工单没有待领料数量。')
  const docType = text(options && options.doc_type, 'issue')
  const { total, voucher, materialDoc } = postIssueItems(db, workOrder, prepared, { ...body, date }, docType, operatorNameOf(store))
  return {
    ...workOrderDetail(db, workOrder.id),
    issued: prepared.map(issuedViewOf),
    amount: total,
    voucher_id: voucher ? Number(voucher.id) : null,
    voucher_number: voucher ? text(voucher.number) : '',
    material_doc_id: materialDoc ? Number(materialDoc.id) : null,
    material_doc_number: materialDoc ? text(materialDoc.number) : '',
  }
}

/**
 * 生产倒冲领料：支持全量、指定物料数量与按工序三种口径。
 *
 * 不传 lines 与 operationSeq 时保持原全量口径：按工单未领数量一次性倒冲，已领完的行跳过；
 * lines=[{material_id,qty}] 按指定物料与数量部分倒冲，数量不得超过该行未领数量；
 * operationSeq 只倒冲该工序号的未领用料（0 表示通用工序）。两种部分口径都复用领料记账事务，
 * 校验失败时不写凭证、库存流水与已领数量；成功后返回倒冲行明细、金额与剩余待倒冲数量。
 */
export function backflushWorkOrder(store, id, body = {}) {
  // 兼容不传 body 的调用方：null / 非对象一律按空对象处理，走原全量倒冲口径
  body = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
  const db = store.requireDb()
  const workOrder = workOrderRowOf(db, id)
  if (!workOrder) throw new Error('工单不存在。')
  if (workOrder.status === 'closed') throw new Error('工单已关闭，不能倒冲领料。')
  if (!['released', 'in_progress'].includes(workOrder.status)) {
    throw new Error('只有已下达或生产中的工单可以倒冲领料，当前状态：' + workOrder.status + '。')
  }
  const date = text(body.date, today())
  assertPeriodOpen(db, periodOfDate(date))
  const warehouseId = int(body.warehouse_id)
  if (warehouseId) warehouseRow(db, warehouseId)
  const rows = all(db, 'SELECT * FROM work_order_materials WHERE work_order_id = ? ORDER BY id', [Number(workOrder.id)])
  const pendingQtyOf = (row) => round2(Number(row.required_qty) - Number(row.issued_qty))
  const pending = rows.filter((row) => pendingQtyOf(row) > 0.004)
  const hasLines = body.lines !== undefined && body.lines !== null
  const rawOperation = body.operationSeq
  const hasOperation = rawOperation !== undefined && rawOperation !== null && String(rawOperation).trim() !== ''
  if (hasLines && hasOperation) throw new Error('lines 与 operationSeq 只能二选一，不能同时指定倒冲口径。')
  if (hasLines && !Array.isArray(body.lines)) throw new Error('倒冲明细格式不正确：lines 应为物料与数量的数组。')
  if (hasOperation && (!Number.isInteger(Number(rawOperation)) || Number(rawOperation) < 0)) {
    throw new Error('工序号必须是非负整数（0 表示通用工序）：' + rawOperation)
  }
  // 未领数量为 0 的行在领料事务里同样跳过；全量口径下全部为 0 说明已经领完，直接拒绝而不是生成零金额凭证
  if (!hasLines && !hasOperation && !pending.length) {
    throw new Error('该工单没有待倒冲的领料数量，不能重复倒冲。')
  }
  if (hasLines) {
    const inputs = body.lines
    if (!inputs.length) throw new Error('请至少填写一行倒冲明细。')
    const rowByMaterial = new Map(rows.map((row) => [Number(row.material_id), row]))
    const seen = new Set()
    const prepared = []
    inputs.forEach((input, index) => {
      const line = input && typeof input === 'object' ? input : {}
      if (!int(line.material_id)) throw new Error('第 ' + (index + 1) + ' 行请选择倒冲物料。')
      const material = materialRow(db, line.material_id)
      if (seen.has(Number(material.id))) throw new Error('倒冲明细中物料重复：' + material.code)
      seen.add(Number(material.id))
      const row = rowByMaterial.get(Number(material.id))
      if (!row) throw new Error('物料「' + material.code + ' ' + material.name + '」不在本工单用料中，不能倒冲。')
      const qty = round2(line.qty)
      if (!(qty > 0)) throw new Error('第 ' + (index + 1) + ' 行倒冲数量必须大于零。')
      const remaining = pendingQtyOf(row)
      if (qty - remaining > 0.004) {
        throw new Error('第 ' + (index + 1) + ' 行倒冲数量超过未领数量：' + material.code +
          ' 未领 ' + remaining + '，本次 ' + qty + '。')
      }
      prepared.push(buildIssueItem(db, row, warehouseId, qty))
    })
    const { total, voucher, materialDoc } = postIssueItems(db, workOrder, prepared, { ...body, date }, 'backflush', operatorNameOf(store))
    return backflushResponseOf(db, workOrderDetail(db, workOrder.id), prepared, total, voucher, 'lines', null, materialDoc)
  }
  if (hasOperation) {
    const operationSeq = Number(rawOperation)
    const operationRows = pending.filter((row) => int(row.operation_seq) === operationSeq)
    if (!operationRows.length) {
      throw new Error('工序 ' + operationSeq + (operationSeq === 0 ? '（通用工序）' : '') + ' 没有待倒冲的领料数量。')
    }
    const prepared = operationRows.map((row) => buildIssueItem(db, row, warehouseId, pendingQtyOf(row)))
    const { total, voucher, materialDoc } = postIssueItems(db, workOrder, prepared, { ...body, date }, 'backflush', operatorNameOf(store))
    return backflushResponseOf(db, workOrderDetail(db, workOrder.id), prepared, total, voucher, 'operation', operationSeq, materialDoc)
  }
  // 全量口径沿用 issueWorkOrder，保持原接口的凭证、明细与返回字段兼容；
  // 通过 docType 让倒冲单据使用 DC 单号，而不是复用领料单。
  const result = issueWorkOrder(store, workOrder.id, { ...body, date }, { doc_type: 'backflush' })
  const voucher = result.voucher_id ? get(db, 'SELECT number FROM vouchers WHERE id = ?', [Number(result.voucher_id)]) : null
  return {
    ...result,
    line_count: Array.isArray(result.issued) ? result.issued.length : 0,
    number: result.row.number,
    voucher_number: voucher ? text(voucher.number) : '',
    pending_qty: round2(pending.reduce((sum, row) => round2(sum + pendingQtyOf(row)), 0)),
    remaining_pending_qty: remainingPendingOf(db, workOrder.id),
    mode: 'full',
    operation_seq: null,
  }
}

/**
 * 生产退料：把已领用料退回仓库，冲减工单已领数量并生成材料成本冲减凭证。
 *
 * 退货成本取退回仓库当前的加权平均价，没有库存价时回退到工单用料单价；
 * 每行不得超过该物料在本工单的已领数量，避免把库存与成本退成负数。
 */
export function returnWorkOrderMaterials(store, id, body = {}) {
  const db = store.requireDb()
  const workOrder = workOrderRowOf(db, id)
  if (!workOrder) throw new Error('工单不存在。')
  if (!['released', 'in_progress'].includes(workOrder.status)) {
    throw new Error('只有已下达或生产中的工单可以退料，当前状态：' + workOrder.status + '。')
  }
  const date = text(body.date, today())
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const warehouseId = int(body.warehouse_id)
  if (warehouseId) warehouseRow(db, warehouseId)
  const inputs = Array.isArray(body.lines) ? body.lines : []
  if (!inputs.length) throw new Error('请至少填写一行退料明细。')
  const rows = all(db, 'SELECT * FROM work_order_materials WHERE work_order_id = ? ORDER BY id', [Number(workOrder.id)])
  if (!rows.some((row) => round2(row.issued_qty) > 0.004)) throw new Error('该工单还没有已领用料，没有可退物料。')
  const rowByMaterial = new Map(rows.map((row) => [Number(row.material_id), row]))
  const seen = new Set()
  const prepared = []
  inputs.forEach((input, index) => {
    const line = input || {}
    if (!int(line.material_id)) throw new Error('第 ' + (index + 1) + ' 行请选择退料物料。')
    const material = materialRow(db, line.material_id)
    if (seen.has(Number(material.id))) throw new Error('退料明细中物料重复：' + material.code)
    seen.add(Number(material.id))
    const row = rowByMaterial.get(Number(material.id))
    if (!row) throw new Error('物料「' + material.code + ' ' + material.name + '」不在本工单用料中，不能退料。')
    const qty = round2(line.qty)
    if (!(qty > 0)) throw new Error('第 ' + (index + 1) + ' 行退料数量必须大于零。')
    const issued = round2(row.issued_qty)
    if (qty - issued > 0.004) {
      throw new Error('第 ' + (index + 1) + ' 行退料数量超过已领数量：' + material.code + ' 已领 ' + issued + '，本次退 ' + qty + '。')
    }
    const targetWarehouse = warehouseId || defaultWarehouseIdOf(db, material)
    const stock = stockRowOf(db, material.id, targetWarehouse)
    const unitCost = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(row.unit_cost)
    prepared.push({ row, material, warehouseId: targetWarehouse, qty, unitCost, amount: round2(qty * unitCost) })
  })
  const total = round2(prepared.reduce((sum, item) => round2(sum + item.amount), 0))
  const remark = text(body.remark)
  const voucher = writeInventoryVoucher(db, {
    date,
    period,
    source: 'production_return',
    source_id: workOrder.id,
    summary: '生产退料 ' + workOrder.number,
    entries: [
      { account_code: '1403', debit: total, summary: '原材料退回' },
      { account_code: '5001', credit: total, summary: '直接材料冲减' },
    ],
  })
  let materialDoc = null
  try {
    materialDoc = transaction(db, () => {
      const lines = []
      for (const item of prepared) {
        stockIn(db, {
          material_id: Number(item.material.id), warehouse_id: item.warehouseId, qty: item.qty,
          amount: item.amount, unit_cost: item.unitCost, date, period,
          type: 'production_in', source_type: 'work_order', source_id: workOrder.id,
          number: workOrder.number,
          remark: '生产退料 ' + workOrder.number + (remark ? '：' + remark : ''),
        })
        lines.push({
          material_id: Number(item.material.id), material_code: item.material.code,
          material_name: item.material.name, qty: item.qty, unit_cost: item.unitCost,
          amount: item.amount, operation_seq: int(item.row.operation_seq),
          stock_txn_id: stockTxnIdOf(db, item.material.id, item.warehouseId, workOrder.id),
        })
        run(db, 'UPDATE work_order_materials SET issued_qty = ? WHERE id = ?', [
          round2(Number(item.row.issued_qty) - item.qty), Number(item.row.id),
        ])
      }
      return createMaterialDoc(db, {
        doc_type: 'return', date, period,
        work_order_id: Number(workOrder.id), work_order_number: workOrder.number,
        warehouse_id: docWarehouseIdOf(prepared, body),
        total_amount: total,
        voucher_id: voucher ? Number(voucher.id) : null,
        voucher_number: voucher ? text(voucher.number) : '',
        operator: operatorNameOf(store), remark, lines,
      })
    })
  } catch (error) {
    if (voucher) deleteVoucherOfId(db, Number(voucher.id))
    throw new Error('生产退料失败：' + (error && error.message ? error.message : error))
  }
  return {
    ...workOrderDetail(db, workOrder.id),
    returned: prepared.map((item) => ({
      material_id: Number(item.material.id), code: item.material.code, name: item.material.name,
      unit: item.material.unit, qty: item.qty, unit_cost: item.unitCost, amount: item.amount,
      warehouse_id: item.warehouseId,
    })),
    amount: total,
    voucher_id: voucher ? Number(voucher.id) : null,
    voucher_number: voucher ? text(voucher.number) : '',
    material_doc_id: materialDoc ? Number(materialDoc.id) : null,
    material_doc_number: materialDoc ? text(materialDoc.number) : '',
  }
}

/**
 * 生产补料：追加用料需求（已有物料累加需求与金额，新物料插入工单用料）。
 *
 * 补料只登记需求、不动已领数量也不生成凭证；追加的数量仍需再执行领料才会出库并归集成本。
 */
export function supplementWorkOrderMaterials(store, id, body = {}) {
  const db = store.requireDb()
  const workOrder = workOrderRowOf(db, id)
  if (!workOrder) throw new Error('工单不存在。')
  if (!['released', 'in_progress'].includes(workOrder.status)) {
    throw new Error('只有已下达或生产中的工单可以补料，当前状态：' + workOrder.status + '。')
  }
  const date = text(body.date, today())
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const inputs = Array.isArray(body.lines) ? body.lines : []
  if (!inputs.length) throw new Error('请至少填写一行补料明细。')
  const rows = all(db, 'SELECT * FROM work_order_materials WHERE work_order_id = ? ORDER BY id', [Number(workOrder.id)])
  const rowByMaterial = new Map(rows.map((row) => [Number(row.material_id), row]))
  const seen = new Set()
  const prepared = []
  inputs.forEach((input, index) => {
    const line = input || {}
    if (!int(line.material_id)) throw new Error('第 ' + (index + 1) + ' 行请选择补料物料。')
    const material = materialRow(db, line.material_id)
    if (seen.has(Number(material.id))) throw new Error('补料明细中物料重复：' + material.code)
    seen.add(Number(material.id))
    const qty = round2(line.qty)
    if (!(qty > 0)) throw new Error('第 ' + (index + 1) + ' 行补料数量必须大于零。')
    const existing = rowByMaterial.get(Number(material.id)) || null
    let unitCost = round2(line.unit_cost)
    if (!unitCost) {
      if (existing) {
        unitCost = round2(existing.unit_cost)
      } else {
        const stock = stockRowOf(db, material.id, defaultWarehouseIdOf(db, material))
        unitCost = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(material.purchase_price)
      }
    }
    prepared.push({ existing, material, qty, unitCost, amount: round2(qty * unitCost) })
  })
  const total = round2(prepared.reduce((sum, item) => round2(sum + item.amount), 0))
  const operator = operatorNameOf(store)
  const materialDoc = transaction(db, () => {
    const lines = []
    for (const item of prepared) {
      if (item.existing) {
        run(db, 'UPDATE work_order_materials SET required_qty = ?, amount = ? WHERE id = ?', [
          round2(Number(item.existing.required_qty) + item.qty),
          round2(Number(item.existing.amount) + item.amount),
          Number(item.existing.id),
        ])
      } else {
        insert(db, 'work_order_materials', {
          work_order_id: Number(workOrder.id), material_id: Number(item.material.id),
          required_qty: item.qty, issued_qty: 0, unit_cost: item.unitCost, amount: item.amount,
        })
      }
      lines.push({
        material_id: Number(item.material.id), material_code: item.material.code,
        material_name: item.material.name, qty: item.qty, unit_cost: item.unitCost,
        amount: item.amount, operation_seq: int(item.existing && item.existing.operation_seq),
        // 补料只追加需求，不移动库存：数量与金额照记，但明确没有库存流水
        stock_txn_id: null,
      })
    }
    return createMaterialDoc(db, {
      doc_type: 'supplement', date, period,
      work_order_id: Number(workOrder.id), work_order_number: workOrder.number,
      warehouse_id: docWarehouseIdOf([], body),
      total_amount: total,
      voucher_id: null, voucher_number: '',
      operator, remark: text(body.remark), lines,
    })
  })
  return {
    ...workOrderDetail(db, workOrder.id),
    supplemented: prepared.map((item) => ({
      material_id: Number(item.material.id), code: item.material.code, name: item.material.name,
      unit: item.material.unit, qty: item.qty, unit_cost: item.unitCost, amount: item.amount,
      added: !item.existing,
    })),
    amount: total,
    material_doc_id: materialDoc ? Number(materialDoc.id) : null,
    material_doc_number: materialDoc ? text(materialDoc.number) : '',
  }
}

/** 材料单据类型筛选：未知类型直接拒绝，避免拼写错误静默返回空列表。 */
function normalizeMaterialDocType(value) {
  const docType = text(value)
  if (!docType) return ''
  if (!MATERIAL_DOC_TYPES[docType]) {
    throw new Error('未知的材料单据类型：' + docType + '，可选 issue / supplement / return / backflush。')
  }
  return docType
}

/** 把行上的 doc_type 与 doc_type_label 补齐，供列表/详情/工单下查询共用。 */
function attachMaterialDocTypes(rows) {
  for (const row of rows) row.doc_type_label = materialDocTypeLabel(row.doc_type)
  return rows
}

/**
 * 材料单据列表：按类型、单据日期区间、工单与关键字筛选，返回汇总与各类型计数。
 *
 * 关键字同时匹配单号、工单号、凭证号与明细物料；类型页签的计数只在非类型条件下统计，
 * 这样切换页签时数量不会因为当前类型筛选而归零。
 */
export function listMaterialDocs(store, query = {}) {
  const db = store.requireDb()
  const type = normalizeMaterialDocType(query.type)
  const sharedClauses = []
  const sharedParams = []
  if (text(query.from)) { sharedClauses.push('d.date >= ?'); sharedParams.push(text(query.from)) }
  if (text(query.to)) { sharedClauses.push('d.date <= ?'); sharedParams.push(text(query.to)) }
  if (int(query.workOrderId)) { sharedClauses.push('d.work_order_id = ?'); sharedParams.push(int(query.workOrderId)) }
  const keyword = text(query.q)
  if (keyword) {
    const like = '%' + keyword + '%'
    sharedClauses.push(`(d.number LIKE ? OR d.work_order_number LIKE ? OR d.voucher_number LIKE ?
      OR EXISTS (SELECT 1 FROM production_material_doc_lines l WHERE l.doc_id = d.id
        AND (l.material_code LIKE ? OR l.material_name LIKE ?)))`)
    sharedParams.push(like, like, like, like, like)
  }
  const clauses = [...sharedClauses]
  const params = [...sharedParams]
  if (type) { clauses.push('d.doc_type = ?'); params.push(type) }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const sharedWhere = sharedClauses.length ? ' WHERE ' + sharedClauses.join(' AND ') : ''
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM production_material_docs d' + where, params)
  const rows = attachMaterialDocTypes(all(db, `SELECT d.*, w.name AS warehouse_name,
      (SELECT COUNT(*) FROM production_material_doc_lines l WHERE l.doc_id = d.id) AS line_count
    FROM production_material_docs d
    LEFT JOIN warehouses w ON w.id = d.warehouse_id` + where +
    ' ORDER BY d.date DESC, d.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize]))
  const summaryRow = get(db, `SELECT COUNT(*) AS count, COALESCE(SUM(d.total_amount), 0) AS total_amount,
      COALESCE(SUM(CASE WHEN d.doc_type IN ('issue', 'backflush') THEN d.total_amount ELSE 0 END), 0) AS out_amount,
      COALESCE(SUM(CASE WHEN d.doc_type = 'return' THEN d.total_amount ELSE 0 END), 0) AS return_amount,
      COALESCE(SUM(CASE WHEN d.doc_type = 'supplement' THEN d.total_amount ELSE 0 END), 0) AS supplement_amount
    FROM production_material_docs d` + where, params)
  const typeRows = all(db, `SELECT d.doc_type, COUNT(*) AS count, COALESCE(SUM(d.total_amount), 0) AS total_amount
    FROM production_material_docs d` + sharedWhere + ' GROUP BY d.doc_type', sharedParams)
  const byType = {}
  for (const key of Object.keys(MATERIAL_DOC_TYPES)) byType[key] = { count: 0, total_amount: 0 }
  for (const row of typeRows) {
    if (byType[row.doc_type]) byType[row.doc_type] = { count: Number(row.count), total_amount: round2(row.total_amount) }
  }
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    type,
    summary: {
      count: summaryRow ? Number(summaryRow.count) : 0,
      total_amount: round2(summaryRow ? summaryRow.total_amount : 0),
      out_amount: round2(summaryRow ? summaryRow.out_amount : 0),
      return_amount: round2(summaryRow ? summaryRow.return_amount : 0),
      supplement_amount: round2(summaryRow ? summaryRow.supplement_amount : 0),
    },
    by_type: byType,
  }
}

/**
 * 材料单据详情：头 + 明细 + 逐行关联的库存流水 + 会计凭证（含分录）。
 * 补料没有库存流水与凭证，对应数组/字段为空，由页面按类型说明口径。
 */
export function getMaterialDoc(store, id) {
  const db = store.requireDb()
  const row = get(db, `SELECT d.*, w.name AS warehouse_name,
      wo.status AS work_order_status, wo.completed_qty AS work_order_completed_qty,
      wo.qty AS work_order_qty, m.code AS product_code, m.name AS product_name,
      (SELECT COUNT(*) FROM production_material_doc_lines l WHERE l.doc_id = d.id) AS line_count
    FROM production_material_docs d
    LEFT JOIN warehouses w ON w.id = d.warehouse_id
    LEFT JOIN work_orders wo ON wo.id = d.work_order_id
    LEFT JOIN materials m ON m.id = wo.material_id
    WHERE d.id = ?`, [int(id)])
  if (!row) throw new Error('材料单据不存在。')
  row.doc_type_label = materialDocTypeLabel(row.doc_type)
  const lines = all(db, `SELECT l.*, m.spec AS material_spec, m.unit AS material_unit
    FROM production_material_doc_lines l
    LEFT JOIN materials m ON m.id = l.material_id
    WHERE l.doc_id = ? ORDER BY l.id`, [Number(row.id)])
  const movements = all(db, `SELECT mv.*, w.name AS warehouse_name, l.id AS line_id,
      l.material_code AS line_material_code, l.material_name AS line_material_name,
      l.operation_seq AS line_operation_seq, l.qty AS line_qty
    FROM production_material_doc_lines l
    JOIN inventory_movements mv ON mv.id = l.stock_txn_id
    LEFT JOIN warehouses w ON w.id = mv.warehouse_id
    WHERE l.doc_id = ? ORDER BY mv.id`, [Number(row.id)])
  const voucher = row.voucher_id ? getVoucher(db, Number(row.voucher_id)) : null
  const totalQty = lines.reduce((sum, line) => round2(sum + Number(line.qty)), 0)
  return {
    row,
    lines,
    movements,
    voucher,
    summary: {
      line_count: lines.length,
      total_qty: round2(totalQty),
      total_amount: round2(row.total_amount),
      stock_txn_count: movements.length,
      voucher_count: voucher ? 1 : 0,
    },
    links: {
      work_order: row.work_order_id ? { id: Number(row.work_order_id), number: text(row.work_order_number) } : null,
      voucher: voucher ? { id: Number(voucher.id), number: text(voucher.number) } : null,
    },
  }
}

/** 工单下的材料单据：按日期正序列出领料/补料/退料/倒冲，并给出类型计数与合计金额。 */
export function listWorkOrderMaterialDocs(store, workOrderId) {
  const db = store.requireDb()
  const workOrder = get(db, 'SELECT id, number, status FROM work_orders WHERE id = ?', [int(workOrderId)])
  if (!workOrder) throw new Error('工单不存在。')
  const rows = attachMaterialDocTypes(all(db, `SELECT d.*, w.name AS warehouse_name,
      (SELECT COUNT(*) FROM production_material_doc_lines l WHERE l.doc_id = d.id) AS line_count
    FROM production_material_docs d
    LEFT JOIN warehouses w ON w.id = d.warehouse_id
    WHERE d.work_order_id = ? ORDER BY d.date, d.id`, [Number(workOrder.id)]))
  const byType = {}
  for (const key of Object.keys(MATERIAL_DOC_TYPES)) byType[key] = { count: 0, total_amount: 0 }
  let totalAmount = 0
  for (const row of rows) {
    totalAmount = round2(totalAmount + Number(row.total_amount))
    const bucket = byType[row.doc_type]
    if (!bucket) continue
    bucket.count += 1
    bucket.total_amount = round2(bucket.total_amount + Number(row.total_amount))
  }
  return {
    rows,
    total: rows.length,
    work_order: { id: Number(workOrder.id), number: text(workOrder.number), status: text(workOrder.status) },
    summary: { count: rows.length, total_amount: totalAmount },
    by_type: byType,
  }
}


export function completeWorkOrder(store, id, body = {}) {
  const db = store.requireDb()
  const workOrder = workOrderRowOf(db, id)
  if (!workOrder) throw new Error('工单不存在。')
  // 报工过站把全部工序做完时工单状态会先置为 completed，但成品还没入库；
  // 这种「工序已完工、入库未完成」的工单仍必须允许完工入库，否则报工链路走到最后无法入账。
  const receivedQty = round2(workOrder.completed_qty)
  const operationsFinished = workOrder.status === 'completed'
    && receivedQty < round2(workOrder.qty) - 0.004
  if (!['released', 'in_progress'].includes(workOrder.status) && !operationsFinished) {
    throw new Error('只有已下达或生产中的工单可以完工入库，当前状态：' + workOrder.status + '。')
  }
  const qty = round2(body.qty)
  if (qty <= 0) throw new Error('完工数量必须大于零。')
  const remaining = round2(Number(workOrder.qty) - Number(workOrder.completed_qty))
  if (qty - remaining > 0.004) {
    throw new Error('完工数量超过未完工数量：剩余 ' + remaining + '，本次 ' + qty + '。')
  }
  const date = text(body.date, today())
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const material = materialRow(db, workOrder.material_id)
  const warehouseId = int(body.warehouse_id) || defaultWarehouseIdOf(db, material)
  warehouseRow(db, warehouseId)
  const unitCost = workOrderUnitMaterialCost(db, workOrder)
  const amount = round2(unitCost * qty)
  const voucher = writeInventoryVoucher(db, {
    date,
    period,
    source: 'production_complete',
    source_id: workOrder.id,
    summary: '完工入库 ' + workOrder.number,
    entries: [
      { account_code: '1405', debit: amount, summary: '库存商品' },
      { account_code: '5001', credit: amount, summary: '结转生产成本' },
    ],
  })
  const completedQty = round2(Number(workOrder.completed_qty) + qty)
  const finished = completedQty >= Number(workOrder.qty) - 0.004
  try {
    transaction(db, () => {
      stockIn(db, {
        material_id: Number(material.id), warehouse_id: warehouseId, qty,
        unit_cost: unitCost, amount, date, period, type: 'production_in',
        source_type: 'work_order', source_id: workOrder.id, number: workOrder.number,
        remark: '完工入库 ' + workOrder.number,
      })
      // 工序已全部过站的工单部分入库后仍保持 completed，直到完工数量入满，
      // 避免在「工序完工、入库未满」之间来回切换状态让页面误判生产进度。
      const nextStatus = finished || operationsFinished ? 'completed' : 'in_progress'
      run(db, 'UPDATE work_orders SET completed_qty = ?, status = ?, actual_end = ? WHERE id = ?', [
        completedQty, nextStatus, finished ? date : workOrder.actual_end, Number(workOrder.id),
      ])
    })
  } catch (error) {
    if (voucher) removeAutoVouchers(db, 'production_complete', String(workOrder.id))
    throw new Error('完工入库失败：' + (error && error.message ? error.message : error))
  }
  return {
    ...workOrderDetail(db, workOrder.id),
    completion: {
      qty, unit_cost: unitCost, amount, voucher_id: voucher ? Number(voucher.id) : null,
      warehouse_id: warehouseId, finished,
    },
  }
}


export function closeWorkOrder(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const workOrder = get(db, 'SELECT * FROM work_orders WHERE id = ?', [int(id)])
    if (!workOrder) throw new Error('工单不存在。')
    if (workOrder.status === 'closed') throw new Error('工单已关闭。')
    run(db, "UPDATE work_orders SET status = 'closed' WHERE id = ?", [Number(workOrder.id)])
    return workOrderDetail(db, workOrder.id)
  })
}
