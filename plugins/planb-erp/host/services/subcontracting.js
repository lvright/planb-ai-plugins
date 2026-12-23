/**
 * 委外订单服务：成品委托供应商加工，从下达、发料、收货到关闭 / 作废的最小闭环。
 *
 * 发料按 BOM 未发数量出库并归集直接材料（5001/1403），收货把已发材料成本与加工费
 * 一起计入库存商品（1405），加工费同时确认应付（2202）。发料与收货都写库存流水，
 * 库存成本走 inventory.js 的移动加权平均；数量与金额在服务端重算，客户端只做提示。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'
import { assertDocApprovalBefore } from './approval-flows.js'
import {
  materialRow, stockIn, stockOut, stockRowOf, warehouseRow, writeInventoryVoucher,
} from './inventory.js'

export const SUBCONTRACT_STATUSES = ['draft', 'released', 'in_progress', 'completed', 'closed', 'cancelled']

// 审计动作与状态流转的中文标签，详情时间线直接复用
const ACTION_LABELS = {
  'subcontract.create': '创建委外订单',
  'subcontract.update': '修改委外订单',
  'subcontract.delete': '删除委外订单草稿',
  'subcontract.release': '下达委外订单',
  'subcontract.issue': '委外发料',
  'subcontract.receive': '委外收货',
  'subcontract.close': '关闭委外订单',
  'subcontract.cancel': '作废委外订单',
}

const BASE_JOINS = ' LEFT JOIN suppliers s ON s.id = o.supplier_id' +
  ' LEFT JOIN materials m ON m.id = o.material_id' +
  ' LEFT JOIN boms b ON b.id = o.bom_id' +
  ' LEFT JOIN warehouses w ON w.id = o.warehouse_id'

const ORDER_SELECT = 'SELECT o.*, s.code AS supplier_code, s.name AS supplier_name,' +
  ' m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit AS material_unit,' +
  ' b.code AS bom_code, w.name AS warehouse_name,' +
  ' (SELECT COALESCE(SUM(sm.amount), 0) FROM subcontract_materials sm WHERE sm.order_id = o.id) AS material_cost,' +
  ' (SELECT COALESCE(SUM(CASE WHEN sm.required_qty - sm.issued_qty > 0.004 THEN sm.required_qty - sm.issued_qty ELSE 0 END), 0)' +
  '   FROM subcontract_materials sm WHERE sm.order_id = o.id) AS pending_issue_qty,' +
  ' (SELECT COUNT(*) FROM subcontract_materials sm WHERE sm.order_id = o.id) AS material_count' +
  ' FROM subcontract_orders o'

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

/** 单据日期必须是合法 YYYY-MM-DD，计划日期可留空但填写时同样校验。 */
function dateOf(value, label) {
  const date = text(value)
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)) throw new Error(label + '必须为 YYYY-MM-DD 格式。')
  return date
}

function optionalDateOf(value, label) {
  const date = text(value)
  return date ? dateOf(date, label) : ''
}

function supplierRowOf(db, id) {
  const supplier = get(db, 'SELECT * FROM suppliers WHERE id = ?', [int(id)])
  if (!supplier) throw new Error('供应商不存在：' + text(id))
  if (text(supplier.status, 'active') !== 'active') throw new Error('供应商「' + supplier.name + '」已停用，不能委外。')
  return supplier
}

/** BOM 必须启用且产出物料与委外成品一致，否则展开出来的用料没有意义。 */
function bomRowOf(db, id, material) {
  const bom = get(db, 'SELECT * FROM boms WHERE id = ?', [int(id)])
  if (!bom) throw new Error('BOM 不存在。')
  if (text(bom.status, 'active') !== 'active') throw new Error('BOM「' + bom.code + '」已停用，不能下达委外订单。')
  if (Number(bom.material_id) !== Number(material.id)) throw new Error('BOM 的产出物料与委外成品不一致。')
  const lines = all(db, 'SELECT * FROM bom_lines WHERE bom_id = ? ORDER BY id', [Number(bom.id)])
  if (!lines.length) throw new Error('BOM「' + bom.code + '」没有用料明细，不能下达委外订单。')
  return { bom, lines }
}

/** 按 BOM 展开委外用料：产出数量按 BOM 基准数量折算，损耗率与计划单价取 BOM 行。 */
function expandMaterials(db, material, bom, lines, qty) {
  const outputQty = Number(bom.qty) > 0 ? Number(bom.qty) : 1
  return lines.map((line) => {
    const component = materialRow(db, line.material_id)
    const requiredQty = round2(Number(line.qty) * qty / outputQty * (1 + Number(line.scrap_rate)))
    if (!(requiredQty > 0)) throw new Error('BOM 用料「' + component.name + '」展开数量必须大于零。')
    const unitCost = Number(line.unit_cost) > 0 ? round2(line.unit_cost) : round2(component.purchase_price)
    return { material_id: Number(component.id), required_qty: requiredQty, unit_cost: unitCost }
  })
}

function materialListOf(db, orderId) {
  return all(db, 'SELECT sm.*, m.code, m.name AS material_name, m.spec, m.unit,' +
    ' ROUND(sm.required_qty - sm.issued_qty, 2) AS remaining_qty' +
    ' FROM subcontract_materials sm JOIN materials m ON m.id = sm.material_id' +
    ' WHERE sm.order_id = ? ORDER BY sm.id', [int(orderId)])
}

function orderRowOf(db, id) {
  return get(db, ORDER_SELECT + BASE_JOINS + ' WHERE o.id = ?', [int(id)])
}

function mustOrder(db, id) {
  const order = get(db, 'SELECT * FROM subcontract_orders WHERE id = ?', [int(id)])
  if (!order) throw new Error('委外订单不存在：' + text(id))
  return order
}

/** 订单附带成本口径：材料成本取已发料成本累计，总成本 = 材料成本 + 加工费（price × qty）。 */
function withCosts(row) {
  if (!row) return row
  const materialCost = round2(row.material_cost)
  const qty = Number(row.qty) || 0
  const received = Number(row.received_qty) || 0
  return {
    ...row,
    material_cost: materialCost,
    total_cost: round2(materialCost + Number(row.amount || 0)),
    pending_qty: round2(qty - received),
    // 待发料数量合计：与发料接口按 BOM 未发数量出库的口径一致
    pending_issue_qty: round2(row.pending_issue_qty),
    progress: qty > 0 ? round2(received / qty * 100) : 0,
  }
}

function timelineOf(db, orderId) {
  const rows = all(db, "SELECT * FROM audit_logs WHERE entity = 'subcontract_order' AND entity_id = ? ORDER BY id", [String(int(orderId))])
  return rows.map((row) => ({
    at: text(row.at),
    actor: text(row.actor),
    action: text(row.action),
    action_label: ACTION_LABELS[text(row.action)] || text(row.action),
    detail: text(row.detail),
  }))
}

function detailOf(db, id) {
  const row = orderRowOf(db, id)
  if (!row) throw new Error('委外订单不存在：' + text(id))
  return { row: withCosts(row), materials: materialListOf(db, id), timeline: timelineOf(db, id) }
}

function deleteVoucher(db, voucher) {
  if (!voucher) return
  run(db, 'DELETE FROM voucher_entries WHERE voucher_id = ?', [Number(voucher.id)])
  run(db, 'DELETE FROM vouchers WHERE id = ?', [Number(voucher.id)])
}

/** 默认发料仓：物料档案的默认仓，没有则取第一个仓库；收货默认沿用订单指定的收货仓。 */
function defaultWarehouseIdOf(db, material) {
  if (material && material.default_warehouse_id) return Number(material.default_warehouse_id)
  const row = get(db, 'SELECT id FROM warehouses ORDER BY id LIMIT 1')
  if (!row) throw new Error('尚未维护仓库，无法办理委外发料。')
  return Number(row.id)
}

function filterOf(query = {}) {
  const clauses = []
  const params = []
  if (text(query.status)) { clauses.push('o.status = ?'); params.push(text(query.status)) }
  if (int(query.supplierId)) { clauses.push('o.supplier_id = ?'); params.push(int(query.supplierId)) }
  if (text(query.from)) { clauses.push('o.date >= ?'); params.push(text(query.from)) }
  if (text(query.to)) { clauses.push('o.date <= ?'); params.push(text(query.to)) }
  const keyword = text(query.q)
  if (keyword) {
    clauses.push('(o.number LIKE ? OR s.code LIKE ? OR s.name LIKE ? OR m.code LIKE ? OR m.name LIKE ?)')
    const like = '%' + keyword + '%'
    params.push(like, like, like, like, like)
  }
  return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params }
}

export function listSubcontractOrders(store, query = {}) {
  const db = store.requireDb()
  const { where, params } = filterOf(query)
  const { page, pageSize, offset } = pagingOf(query)
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM subcontract_orders o' + BASE_JOINS + where, params)
  const rows = all(db, ORDER_SELECT + BASE_JOINS + where +
    ' ORDER BY o.date DESC, o.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  for (let index = 0; index < rows.length; index += 1) rows[index] = withCosts(rows[index])
  // 状态计数与合计按关键字/供应商/日期筛选后的全量统计，不受状态页签影响
  const base = filterOf({ ...query, status: '' })
  const counts = { all: 0 }
  for (const status of SUBCONTRACT_STATUSES) counts[status] = 0
  const countRows = all(db, 'SELECT o.status, COUNT(*) AS n FROM subcontract_orders o' + BASE_JOINS + base.where +
    ' GROUP BY o.status', base.params)
  for (const row of countRows) {
    counts[text(row.status)] = Number(row.n) || 0
    counts.all += Number(row.n) || 0
  }
  const totals = get(db, 'SELECT COUNT(*) AS count, COALESCE(SUM(o.qty), 0) AS qty,' +
    ' COALESCE(SUM(o.received_qty), 0) AS received_qty, COALESCE(SUM(o.amount), 0) AS amount' +
    ' FROM subcontract_orders o' + BASE_JOINS + base.where, base.params) || {}
  const materialSum = get(db, 'SELECT COALESCE(SUM(sm.amount), 0) AS n FROM subcontract_materials sm' +
    ' JOIN subcontract_orders o ON o.id = sm.order_id' + BASE_JOINS + base.where, base.params)
  const materialCost = round2(materialSum ? materialSum.n : 0)
  const amount = round2(totals.amount)
  return {
    rows,
    total: totalRow ? Number(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      count: Number(totals.count) || 0,
      qty: round2(totals.qty),
      received_qty: round2(totals.received_qty),
      amount,
      material_cost: materialCost,
      total_cost: round2(materialCost + amount),
      status_counts: counts,
    },
  }
}

export function getSubcontractOrder(store, id) {
  return detailOf(store.requireDb(), id)
}

/**
 * 新建或修改委外订单草稿：供应商、成品、BOM 与数量在服务端重新校验，
 * 明细按 BOM 与订单数量展开，修改草稿时整表重排用料（草稿不会产生发料记录）。
 */
export function saveSubcontractOrder(store, body = {}) {
  const db = store.requireDb()
  const id = int(body.id)
  const current = id ? mustOrder(db, id) : null
  if (current && text(current.status) !== 'draft') throw new Error('只有草稿状态的委外订单可以修改。')
  const date = dateOf(body.date || (current ? current.date : today()), '委外日期')
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const supplier = supplierRowOf(db, body.supplier_id || (current ? current.supplier_id : 0))
  const material = materialRow(db, body.material_id || (current ? current.material_id : 0))
  if (text(material.status, 'active') !== 'active') throw new Error('物料「' + material.name + '」已停用，不能委外。')
  const qty = round2(body.qty === undefined ? (current ? current.qty : 0) : body.qty)
  if (!(qty > 0)) throw new Error('委外数量必须大于零。')
  const price = round2(body.price === undefined ? (current ? current.price : 0) : body.price)
  if (price < 0) throw new Error('加工单价不能为负数。')
  const { bom, lines } = bomRowOf(db, body.bom_id || (current ? current.bom_id : 0), material)
  const planStart = optionalDateOf(body.plan_start === undefined ? (current ? current.plan_start : '') : body.plan_start, '计划开工日期')
  const planEnd = optionalDateOf(body.plan_end === undefined ? (current ? current.plan_end : '') : body.plan_end, '计划完工日期')
  if (planStart && planEnd && planEnd < planStart) throw new Error('计划完工日期不能早于计划开工日期。')
  const warehouseId = int(body.warehouse_id === undefined ? (current ? current.warehouse_id : 0) : body.warehouse_id)
  if (warehouseId) warehouseRow(db, warehouseId)
  const amount = round2(price * qty)
  const expanded = expandMaterials(db, material, bom, lines, qty)
  return transaction(db, () => {
    let orderId = id
    if (id) {
      run(db, 'UPDATE subcontract_orders SET date = ?, period = ?, supplier_id = ?, material_id = ?, bom_id = ?,' +
        ' qty = ?, price = ?, amount = ?, warehouse_id = ?, plan_start = ?, plan_end = ?, remark = ?, updated_at = ?' +
        ' WHERE id = ?', [
        date, period, Number(supplier.id), Number(material.id), Number(bom.id), qty, price, amount,
        warehouseId || null, planStart, planEnd, text(body.remark, current.remark), nowStamp(), id,
      ])
      run(db, 'DELETE FROM subcontract_materials WHERE order_id = ?', [id])
    } else {
      let number = nextDocumentNumber(db, 'subcontract_orders', 'WW', period)
      for (let guard = 0; guard < 1000; guard += 1) {
        if (!get(db, 'SELECT id FROM subcontract_orders WHERE number = ?', [number])) break
        number = nextDocumentNumber(db, 'subcontract_orders', 'WW', period)
      }
      orderId = insert(db, 'subcontract_orders', {
        number, date, period, supplier_id: Number(supplier.id), material_id: Number(material.id),
        bom_id: Number(bom.id), qty, received_qty: 0, price, amount, status: 'draft',
        warehouse_id: warehouseId || null, plan_start: planStart, plan_end: planEnd,
        remark: text(body.remark), created_at: nowStamp(), updated_at: nowStamp(),
      })
    }
    for (const line of expanded) {
      insert(db, 'subcontract_materials', {
        order_id: orderId, material_id: line.material_id, required_qty: line.required_qty,
        issued_qty: 0, unit_cost: line.unit_cost, amount: 0,
      })
    }
    return detailOf(db, orderId)
  })
}

export function deleteSubcontractOrder(store, id) {
  const db = store.requireDb()
  return transaction(db, () => {
    const order = mustOrder(db, id)
    if (text(order.status) !== 'draft') throw new Error('只有草稿状态的委外订单可以删除。')
    run(db, 'DELETE FROM subcontract_materials WHERE order_id = ?', [Number(order.id)])
    run(db, 'DELETE FROM subcontract_orders WHERE id = ?', [Number(order.id)])
    return { deleted: true, id: Number(order.id) }
  })
}

export function releaseSubcontractOrder(store, id) {
  const db = store.requireDb()
  const order = mustOrder(db, id)
  if (text(order.status) !== 'draft') throw new Error('只有草稿状态的委外订单可以下达。')
  assertPeriodOpen(db, order.period)
  // 与审批流配置对齐：启用并要求审核时，委外订单必须审批通过后才能下达
  assertDocApprovalBefore(db, 'subcontract_order', order, '下达委外订单')
  run(db, "UPDATE subcontract_orders SET status = 'released', updated_at = ? WHERE id = ?", [nowStamp(), Number(order.id)])
  return detailOf(db, order.id)
}

/**
 * 委外发料：按 BOM 未发数量出库，出库成本取发料仓当前加权平均价（无库存时退回 BOM 计划单价），
 * 与生产领料一致允许负库存记账；本单已发数量与人工成本累计在用料行上。
 */
export function issueSubcontractMaterials(store, id, body = {}) {
  const db = store.requireDb()
  const order = mustOrder(db, id)
  if (!['released', 'in_progress'].includes(text(order.status))) {
    throw new Error('只有已下达或进行中的委外订单可以发料，当前状态：' + text(order.status) + '。')
  }
  const date = dateOf(body.date || today(), '发料日期')
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const warehouseId = int(body.warehouse_id)
  if (warehouseId) warehouseRow(db, warehouseId)
  const rows = all(db, 'SELECT * FROM subcontract_materials WHERE order_id = ? ORDER BY id', [Number(order.id)])
  const prepared = []
  for (const row of rows) {
    const remaining = round2(Number(row.required_qty) - Number(row.issued_qty))
    if (remaining <= 0.004) continue
    const component = materialRow(db, row.material_id)
    const targetWarehouse = warehouseId || defaultWarehouseIdOf(db, component)
    const stock = stockRowOf(db, component.id, targetWarehouse)
    const unitCost = stock && Number(stock.avg_cost) > 0 ? round2(stock.avg_cost) : round2(row.unit_cost)
    prepared.push({
      row, component, warehouseId: targetWarehouse, qty: remaining, unitCost, amount: round2(remaining * unitCost),
    })
  }
  if (!prepared.length) throw new Error('该委外订单没有待发料数量。')
  const total = round2(prepared.reduce((sum, item) => round2(sum + item.amount), 0))
  const voucher = writeInventoryVoucher(db, {
    date,
    period,
    source: 'subcontract_issue',
    source_id: order.id,
    summary: '委外发料 ' + order.number,
    entries: [
      { account_code: '5001', debit: total, summary: '委外直接材料' },
      { account_code: '1403', credit: total, summary: '原材料领用' },
    ],
  })
  try {
    transaction(db, () => {
      for (const item of prepared) {
        stockOut(db, {
          material_id: Number(item.component.id), warehouse_id: item.warehouseId, qty: item.qty,
          amount: item.amount, unit_cost: item.unitCost, allow_negative: true, date, period,
          type: 'production_out', source_type: 'subcontract_issue', source_id: order.id,
          number: order.number, remark: '委外发料 ' + order.number,
        })
        const issuedQty = round2(Number(item.row.issued_qty) + item.qty)
        const issuedAmount = round2(Number(item.row.amount) + item.amount)
        run(db, 'UPDATE subcontract_materials SET issued_qty = ?, amount = ?, unit_cost = ? WHERE id = ?', [
          issuedQty, issuedAmount, issuedQty > 0 ? round2(issuedAmount / issuedQty) : round2(item.row.unit_cost),
          Number(item.row.id),
        ])
      }
      if (text(order.status) === 'released') {
        run(db, "UPDATE subcontract_orders SET status = 'in_progress', updated_at = ? WHERE id = ?", [nowStamp(), Number(order.id)])
      } else {
        run(db, 'UPDATE subcontract_orders SET updated_at = ? WHERE id = ?', [nowStamp(), Number(order.id)])
      }
    })
  } catch (error) {
    deleteVoucher(db, voucher)
    throw new Error('委外发料失败：' + (error && error.message ? error.message : error))
  }
  return {
    ...detailOf(db, order.id),
    issued: prepared.map((item) => ({
      material_id: Number(item.component.id), code: item.component.code, name: item.component.name,
      unit: item.component.unit, qty: item.qty, unit_cost: item.unitCost, amount: item.amount,
      warehouse_id: item.warehouseId,
    })),
    amount: total,
    voucher_id: voucher ? Number(voucher.id) : null,
  }
}

/**
 * 委外收货：数量不得超过未收数量，成品入库成本 = 已发材料成本 + 按实收数量计算的加工费。
 *
 * 部分收货时只结转上一次收货之后新增的已发材料成本，避免材料成本随每次收货重复入库；
 * 加工费按加工单价 × 累计收货数量累计，与材料一起计入库存商品（1405），
 * 其中加工费部分贷记应付账款（2202）形成对供应商的加工费应付，材料部分贷记生产成本（5001）。
 */
export function receiveSubcontractOrder(store, id, body = {}) {
  const db = store.requireDb()
  const order = mustOrder(db, id)
  if (!['released', 'in_progress'].includes(text(order.status))) {
    throw new Error('只有已下达或进行中的委外订单可以收货，当前状态：' + text(order.status) + '。')
  }
  const qty = round2(body.qty)
  if (!(qty > 0)) throw new Error('收货数量必须大于零。')
  const remaining = round2(Number(order.qty) - Number(order.received_qty))
  if (qty - remaining > 0.004) {
    throw new Error('收货数量超过未收数量：剩余 ' + remaining + '，本次 ' + qty + '。')
  }
  const date = dateOf(body.date || today(), '收货日期')
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const material = materialRow(db, order.material_id)
  const warehouseId = int(body.warehouse_id) || int(order.warehouse_id) || defaultWarehouseIdOf(db, material)
  warehouseRow(db, warehouseId)
  const materialCost = round2(get(db, 'SELECT COALESCE(SUM(amount), 0) AS n FROM subcontract_materials WHERE order_id = ?', [Number(order.id)]).n)
  const receivedAfter = round2(Number(order.received_qty) + qty)
  const processing = round2(Number(order.price) * qty)
  const capitalized = round2(get(db, "SELECT COALESCE(SUM(amount), 0) AS n FROM inventory_movements" +
    " WHERE source_type = 'subcontract_in' AND source_id = ?", [Number(order.id)]).n)
  const target = round2(materialCost + round2(Number(order.price) * receivedAfter))
  let amount = round2(target - capitalized)
  // 已入库材料成本高于应计口径时（异常数据或先收货后补发料）本次至少确认加工费
  if (amount < processing) amount = processing
  const unitCost = round2(amount / qty)
  const materialPart = Math.max(0, round2(amount - processing))
  const processingPart = round2(amount - materialPart)
  const voucher = writeInventoryVoucher(db, {
    date,
    period,
    source: 'subcontract_receive',
    source_id: order.id,
    summary: '委外收货 ' + order.number,
    entries: [
      { account_code: '1405', debit: amount, summary: '库存商品' },
      { account_code: '5001', credit: materialPart, summary: '委外成本结转' },
      { account_code: '2202', credit: processingPart, summary: '委外加工费应付' },
    ],
  })
  const finished = receivedAfter >= Number(order.qty) - 0.004
  try {
    transaction(db, () => {
      stockIn(db, {
        material_id: Number(order.material_id), warehouse_id: warehouseId, qty,
        unit_cost: unitCost, amount, date, period, type: 'production_in',
        source_type: 'subcontract_in', source_id: order.id, number: order.number,
        remark: '委外收货 ' + order.number,
      })
      run(db, 'UPDATE subcontract_orders SET received_qty = ?, status = ?, updated_at = ? WHERE id = ?', [
        receivedAfter, finished ? 'completed' : 'in_progress', nowStamp(), Number(order.id),
      ])
    })
  } catch (error) {
    deleteVoucher(db, voucher)
    throw new Error('委外收货失败：' + (error && error.message ? error.message : error))
  }
  return {
    ...detailOf(db, order.id),
    receipt: {
      qty, unit_cost: unitCost, amount, material_cost: materialPart, processing_cost: processingPart,
      warehouse_id: warehouseId, finished, voucher_id: voucher ? Number(voucher.id) : null,
    },
  }
}

export function closeSubcontractOrder(store, id) {
  const db = store.requireDb()
  const order = mustOrder(db, id)
  if (text(order.status) === 'closed') throw new Error('委外订单已关闭。')
  if (text(order.status) !== 'completed') throw new Error('只有已完工的委外订单可以关闭，当前状态：' + text(order.status) + '。')
  run(db, "UPDATE subcontract_orders SET status = 'closed', updated_at = ? WHERE id = ?", [nowStamp(), Number(order.id)])
  return detailOf(db, order.id)
}

/** 作废只针对尚未发生发料与收货的订单，已经动过库存与成本的单据只能关闭归档。 */
export function cancelSubcontractOrder(store, id) {
  const db = store.requireDb()
  const order = mustOrder(db, id)
  // 已经动过库存与成本的订单优先给出具体原因，再校验状态是否允许作废
  const moved = get(db, 'SELECT COALESCE(SUM(sm.issued_qty), 0) AS issued, COALESCE(SUM(sm.amount), 0) AS amount' +
    ' FROM subcontract_materials sm WHERE sm.order_id = ?', [Number(order.id)])
  if (moved && (Number(moved.issued) > 0.004 || Number(moved.amount) > 0.004)) {
    throw new Error('该委外订单已有发料记录，不能作废；请先收货后关闭。')
  }
  if (Number(order.received_qty) > 0.004) throw new Error('该委外订单已有收货记录，不能作废。')
  if (!['draft', 'released'].includes(text(order.status))) {
    throw new Error('只有草稿或已下达的委外订单可以作废，当前状态：' + text(order.status) + '。')
  }
  assertPeriodOpen(db, order.period)
  run(db, "UPDATE subcontract_orders SET status = 'cancelled', updated_at = ? WHERE id = ?", [nowStamp(), Number(order.id)])
  return detailOf(db, order.id)
}

/**
 * 演示委外订单：1 张草稿 + 1 张进行中，按演示供应商与演示 BOM 展开用料。
 *
 * 只写单据不办发料 / 收货，避免种子数据改动演示账套的库存与总账勾稽；
 * 缺少演示供应商、成品或启用 BOM 的空账套整体跳过。
 */
export function ensureSubcontractSeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'subcontract_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const items = [
    {
      number: 'WW-202612-0001', date: '2026-12-06', period: '2026-12', supplier: 'S-003', material: 'FG-HARNESS-104',
      bom: 'BOM-HARNESS-01', qty: 100, price: 120, status: 'draft', warehouse: 'WH-B',
      planStart: '2026-12-10', planEnd: '2026-12-18', remark: '定制线束委外加工，首批试样',
    },
    {
      number: 'WW-202612-0002', date: '2026-12-05', period: '2026-12', supplier: 'S-002', material: 'FG-PANEL-103',
      bom: 'BOM-PANEL-01', qty: 30, price: 260, status: 'in_progress', warehouse: 'WH-B',
      planStart: '2026-12-08', planEnd: '2026-12-15', remark: '触控面板委外贴装，已下达加工中（演示数据未发料）',
    },
  ]
  const prepared = []
  for (const item of items) {
    const supplier = get(db, 'SELECT * FROM suppliers WHERE code = ?', [item.supplier])
    const material = get(db, 'SELECT * FROM materials WHERE code = ?', [item.material])
    const bom = get(db, 'SELECT * FROM boms WHERE code = ?', [item.bom])
    const warehouse = get(db, 'SELECT * FROM warehouses WHERE code = ?', [item.warehouse])
    if (!supplier || !material || !bom || text(supplier.status) !== 'active' || text(material.status) !== 'active' || text(bom.status) !== 'active') {
      return { seeded: false, reason: '缺少演示供应商、成品或启用 BOM' }
    }
    const lines = all(db, 'SELECT * FROM bom_lines WHERE bom_id = ? ORDER BY id', [Number(bom.id)])
    if (!lines.length) return { seeded: false, reason: '演示 BOM 没有用料明细' }
    prepared.push({ item, supplier, material, bom, warehouse: warehouse || null, lines })
  }
  const existing = get(db, 'SELECT id FROM subcontract_orders WHERE number = ?', [items[0].number])
  if (existing) return { seeded: false, reason: '演示委外订单已存在' }
  return transaction(db, () => {
    let count = 0
    for (const entry of prepared) {
      const { item, supplier, material, bom, warehouse, lines } = entry
      const amount = round2(item.price * item.qty)
      const orderId = insert(db, 'subcontract_orders', {
        number: item.number, date: item.date, period: item.period, supplier_id: Number(supplier.id),
        material_id: Number(material.id), bom_id: Number(bom.id), qty: item.qty, received_qty: 0,
        price: item.price, amount, status: item.status, warehouse_id: warehouse ? Number(warehouse.id) : null,
        plan_start: item.planStart, plan_end: item.planEnd, remark: item.remark,
        created_at: nowStamp(), updated_at: nowStamp(),
      })
      for (const line of expandMaterials(db, material, bom, lines, item.qty)) {
        insert(db, 'subcontract_materials', {
          order_id: orderId, material_id: line.material_id, required_qty: line.required_qty,
          issued_qty: 0, unit_cost: line.unit_cost, amount: 0,
        })
      }
      count += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('subcontract_seed', '1')")
    return { seeded: true, orders: count }
  })
}
