/**
 * 缺料分析服务：从销售订单或生产工单汇总物料需求，扣减库存与在途采购，给出缺口与 MRP 计划建议。
 *
 * 分析本身只读，不写业务表；生产工单与采购申请草稿由客户端调用既有 /production/work-orders
 * 与 /purchase/requisitions 创建。缺口行按物料是否启用 BOM 判定供应方式：有启用 BOM 记为自制
 * （make），否则记为采购（buy）；需求日期取来源单据最早的交货日 / 计划完工日。
 * body.multi_level=false 时保持旧单层毛需求口径：销售订单只展开成品直接子件，库存与在途只抵扣
 * 各行自身需求。multi_level=true 时走净需求 MRP：先递归遍历启用 BOM、登记父子关系与最小层级，
 * 再按低层码（物料出现的最深层级）从低到高逐物料汇总毛需求，用库存与在途抵扣得到净需求；净需求
 * 大于 0 的自制件按净需求继续展开子件并保留计划行，采购件给出采购建议，因此中间件库存不会被
 * 下级重复计算。成环或超层停止展开并写 warning，成环边不再回灌需求，避免重复冲减已处理物料；
 * 同一物料多路径汇总，库存与在途只扣一次。生产工单需求不递归，仍按工单未领料明细计入。
 * 这是对当前缺料行的下单建议，不含提前期、批量、安全库存与产能约束。
 */
import { all, bool, get, int, round2, text, today } from './common.js'
import { effectiveBomOf, normalizeDate } from './production.js'

const SOURCE_TYPES = ['sales_order', 'work_order']
const OPEN_SALES_STATUSES = ['draft', 'confirmed']
const OPEN_WORK_ORDER_STATUSES = ['planned', 'released', 'in_progress']
const IN_TRANSIT_STATUSES = ['draft', 'confirmed']
const IN_TRANSIT_STATUS_SQL = IN_TRANSIT_STATUSES.map((status) => "'" + status + "'").join(', ')
const MAX_SOURCES = 200
const MAX_ANALYSIS_IDS = 100
const DEFAULT_MAX_LEVEL = 5
const MAX_LEVEL_LIMIT = 10

function sourceTypeOf(value) {
  const type = text(value, 'sales_order')
  if (!SOURCE_TYPES.includes(type)) {
    throw new Error('缺料来源类型只能是销售订单（sales_order）或生产工单（work_order）。')
  }
  return type
}

/** 统一整理入参 id：去重、剔除非法值；空列表直接拒绝。 */
function idsOf(value) {
  const list = Array.isArray(value) ? value : []
  const ids = []
  const seen = new Set()
  for (const item of list) {
    const id = int(item)
    if (id <= 0 || seen.has(id)) continue
    seen.add(id)
    ids.push(id)
  }
  if (!ids.length) throw new Error('请选择至少一张待分析的单据。')
  if (ids.length > MAX_ANALYSIS_IDS) throw new Error('一次最多分析 ' + MAX_ANALYSIS_IDS + ' 张单据。')
  return ids
}

function placeholdersOf(list) {
  return list.map(() => '?').join(', ')
}

function materialLabel(material) {
  return ((material.code ? material.code + ' ' : '') + (material.name || '')).trim()
}

function addWarning(warnings, message) {
  const value = text(message)
  if (value && !warnings.includes(value)) warnings.push(value)
}

/** 最大展开层级：默认 5，限定 1-10；非法值直接拒绝，避免展开过深或层级歧义。 */
function maxLevelOf(value) {
  if (value === undefined || value === null || value === '') return DEFAULT_MAX_LEVEL
  const level = int(value)
  if (!(level >= 1) || level > MAX_LEVEL_LIMIT) {
    throw new Error('最大展开层级只能是 1 到 ' + MAX_LEVEL_LIMIT + ' 的整数。')
  }
  return level
}

/**
 * 分析基准日：显式 as_of 优先，否则取所选单据最早的订单日期 / 工单日期，没有日期时用今天。
 * 一个分析批次只用一个基准日，保证同一物料在多张单据里选到同一张生效 BOM。
 */
function analysisAsOfOf(explicitAsOf, orders) {
  if (explicitAsOf) return explicitAsOf
  const values = (Array.isArray(orders) ? orders : []).map((order) => text(order && order.date)).filter(Boolean).sort()
  return values.length ? values[0] : today()
}

/** 有效 BOM 的通用判据：启用状态 + 在分析基准日生效（过期 / 未生效版本不参与）。 */
function effectiveBomOn(db, materialId, asOf) {
  return effectiveBomOf(db, materialId, asOf)
}

/** 是否有任何 BOM（含停用 / 未生效 / 已失效）：用于区分「没有维护 BOM」与「有 BOM 但基准日不生效」。 */
function anyBomOf(db, materialId) {
  return get(db, 'SELECT id, code, version, status, effective_from, effective_to FROM boms WHERE material_id = ? ORDER BY id DESC LIMIT 1',
    [int(materialId)])
}

/** 登记本次分析选中的生效 BOM（按 BOM 去重），供响应说明按哪个版本展开与下单。 */
function recordSelection(selections, bom, material) {
  if (!selections || !bom) return
  const key = String(bom.id)
  if (selections.has(key)) return
  selections.set(key, { bom, material: material || null })
}

/** 有 BOM 但按分析基准日没有生效版本时统一提示，避免物料被静默当成采购件。 */
function warnNoEffectiveBom(warnings, db, material, asOf) {
  if (!anyBomOf(db, material.id)) return
  addWarning(warnings, '物料「' + materialLabel(material) + '」的 BOM 在分析基准日 ' + asOf +
    ' 没有生效的启用版本，已按采购建议处理')
}

/** 库存可取量跨仓库取 SUM(qty)；在途只算草稿/已确认采购订单中尚未入库的数量。 */
function availabilityOf(db, materialId) {
  const stockRow = get(db, 'SELECT COALESCE(SUM(qty), 0) AS qty FROM inventory_stock WHERE material_id = ?', [int(materialId)])
  const transitRow = get(db, 'SELECT COALESCE(SUM(l.qty - l.received_qty), 0) AS qty FROM purchase_order_lines l ' +
    'JOIN purchase_orders p ON p.id = l.order_id WHERE l.material_id = ? AND p.status IN (' + IN_TRANSIT_STATUS_SQL + ') ' +
    'AND l.qty - l.received_qty > 0', [int(materialId)])
  const stockQty = round2(stockRow ? stockRow.qty : 0)
  const inTransitQty = round2(transitRow ? transitRow.qty : 0)
  return { stock_qty: stockQty, in_transit_qty: inTransitQty, available_qty: round2(stockQty + inTransitQty) }
}

/** 最近采购价与建议供应商：取该物料最新一张采购订单行，没有采购历史时退回物料参考进价。 */
function purchaseHintOf(db, material) {
  const recent = get(db, 'SELECT l.price, p.supplier_id, s.name AS supplier_name FROM purchase_order_lines l ' +
    'JOIN purchase_orders p ON p.id = l.order_id LEFT JOIN suppliers s ON s.id = p.supplier_id ' +
    'WHERE l.material_id = ? ORDER BY p.date DESC, p.id DESC, l.id DESC LIMIT 1', [Number(material.id)])
  const lastPrice = recent ? round2(recent.price) : round2(material.purchase_price)
  return {
    has_recent: Boolean(recent),
    last_price: lastPrice,
    supplier_id: recent && recent.supplier_id !== null && recent.supplier_id !== undefined
      ? Number(recent.supplier_id) : null,
    supplier_name: recent && recent.supplier_name ? recent.supplier_name : '',
  }
}

/**
 * 单层口径的需求并入：数量累加、来源按单据聚合，便于反查需求出自哪张单。
 * trace 记录需求在 BOM 层级中的位置（level 为出现层级、bom_path 为层级路径）；
 * 同一物料出现在多条路径时保留层级最小的一条，同层级取路径字典序最小，保证结果稳定。
 */
function addRequirement(buckets, materialId, quantity, source, fromBom, trace = null) {
  const qty = round2(quantity)
  const id = int(materialId)
  if (!(qty > 0) || !id) return
  let bucket = buckets.get(id)
  if (!bucket) {
    bucket = { material_id: id, required_qty: 0, sources: new Map(), all_from_bom: true, level: null, bom_path: '' }
    buckets.set(id, bucket)
  }
  bucket.required_qty = round2(bucket.required_qty + qty)
  if (!fromBom) bucket.all_from_bom = false
  if (trace) {
    const level = int(trace.level)
    const path = text(trace.bom_path)
    if (bucket.level === null || level < bucket.level) {
      bucket.level = level
      bucket.bom_path = path
    } else if (level === bucket.level && path && (!bucket.bom_path || path < bucket.bom_path)) {
      bucket.bom_path = path
    }
  }
  const key = source.type + ':' + source.id
  const entry = bucket.sources.get(key)
  if (entry) entry.qty = round2(entry.qty + qty)
  else bucket.sources.set(key, { type: source.type, id: int(source.id), number: source.number, qty })
}

/**
 * 单层销售订单需求（multi_level=false）：成品按启用 BOM 直接展开一级子件，
 * 需求 = 订单数量 / BOM 基准数量 × BOM 行数量 ×（1 + 损耗率），子件自身 BOM 不再展开。
 * 成品没有启用 BOM（或 BOM 没有用料）时把成品本身计入需求并给出 warning。
 */
function expandSalesOrders(db, orders, buckets, warnings, asOf, selections = null) {
  const orderIds = orders.map((order) => Number(order.id))
  const lines = all(db, 'SELECT * FROM sales_order_lines WHERE order_id IN (' + placeholdersOf(orderIds) + ') ORDER BY order_id, id', orderIds)
  const linesOf = new Map()
  for (const line of lines) {
    const orderId = Number(line.order_id)
    if (!linesOf.has(orderId)) linesOf.set(orderId, [])
    linesOf.get(orderId).push(line)
  }
  for (const order of orders) {
    const orderLines = linesOf.get(Number(order.id)) || []
    if (!orderLines.length) {
      addWarning(warnings, '销售订单 ' + order.number + ' 没有明细行，已跳过')
      continue
    }
    for (const line of orderLines) {
      const orderQty = round2(line.qty)
      if (!(orderQty > 0)) continue
      const material = get(db, 'SELECT * FROM materials WHERE id = ?', [int(line.material_id)])
      if (!material) {
        addWarning(warnings, '销售订单 ' + order.number + ' 引用的物料 #' + int(line.material_id) + ' 已不存在，已跳过')
        continue
      }
      const source = { type: 'sales_order', id: order.id, number: order.number }
      const bom = effectiveBomOn(db, material.id, asOf)
      recordSelection(selections, bom, material)
      const bomLines = bom ? all(db, 'SELECT * FROM bom_lines WHERE bom_id = ? ORDER BY id', [Number(bom.id)]) : []
      if (!bom || !bomLines.length) {
        addRequirement(buckets, material.id, orderQty, source, false, { level: 0, bom_path: materialLabel(material) })
        const reason = bom ? 'BOM 没有用料明细'
          : (anyBomOf(db, material.id) ? '没有按分析基准日 ' + asOf + ' 生效的 BOM（版本已失效或未生效）' : '没有启用 BOM')
        addWarning(warnings, '销售订单 ' + order.number + ' 的成品「' + materialLabel(material) + '」' +
          reason + '，已按成品本身计入需求')
        continue
      }
      const bomOutputQty = Number(bom.qty) > 0 ? Number(bom.qty) : 1
      const rootLabel = materialLabel(material)
      for (const bomLine of bomLines) {
        const requiredQty = round2(orderQty / bomOutputQty * Number(bomLine.qty) * (1 + Number(bomLine.scrap_rate)))
        if (!(requiredQty > 0)) continue
        const child = get(db, 'SELECT * FROM materials WHERE id = ?', [int(bomLine.material_id)])
        if (!child) {
          addRequirement(buckets, int(bomLine.material_id), requiredQty, source, true,
            { level: 1, bom_path: rootLabel + ' > #' + int(bomLine.material_id) })
          continue
        }
        addRequirement(buckets, child.id, requiredQty, source, true,
          { level: 1, bom_path: rootLabel + ' > ' + materialLabel(child) })
      }
    }
  }
}

/** 生产工单需求：取工单用料明细的未领料数量（required_qty - issued_qty），已领料部分不再重复请购。 */
function expandWorkOrders(db, orders, buckets, warnings) {
  const orderIds = orders.map((order) => Number(order.id))
  const materials = all(db, 'SELECT work_order_id, material_id, ROUND(SUM(required_qty - issued_qty), 2) AS qty ' +
    'FROM work_order_materials WHERE work_order_id IN (' + placeholdersOf(orderIds) + ') ' +
    'AND required_qty - issued_qty > 0.004 GROUP BY work_order_id, material_id ORDER BY work_order_id, material_id', orderIds)
  const orderOf = new Map(orders.map((order) => [Number(order.id), order]))
  const materialOrderIds = new Set(materials.map((row) => Number(row.work_order_id)))
  for (const row of materials) {
    const order = orderOf.get(Number(row.work_order_id))
    if (!order) continue
    // 生产工单需求不递归：工单用料即直接需求，层级记 1、无 BOM 展开路径
    addRequirement(buckets, row.material_id, round2(row.qty), { type: 'work_order', id: order.id, number: order.number },
      Boolean(int(order.bom_id)), { level: 1, bom_path: '' })
  }
  for (const order of orders) {
    if (!materialOrderIds.has(Number(order.id))) {
      addWarning(warnings, '生产工单 ' + order.number + ' 没有未领料用料，已跳过')
      continue
    }
    if (!int(order.bom_id)) {
      addWarning(warnings, '生产工单 ' + order.number + ' 未关联 BOM，用料按工单用料明细计入')
    }
  }
}

function loadSalesOrders(db, ids, warnings) {
  const orders = all(db, 'SELECT * FROM sales_orders WHERE id IN (' + placeholdersOf(ids) + ')', ids)
  const found = new Set(orders.map((order) => Number(order.id)))
  for (const id of ids) {
    if (!found.has(id)) throw new Error('销售订单不存在：' + id)
  }
  const open = []
  for (const order of orders) {
    if (!OPEN_SALES_STATUSES.includes(order.status)) {
      addWarning(warnings, '销售订单 ' + order.number + ' 已完成或关闭，已跳过')
      continue
    }
    open.push(order)
  }
  if (!open.length) throw new Error('所选销售订单均已完成或关闭，没有可分析的未完成需求。')
  return open
}

function loadWorkOrders(db, ids, warnings) {
  const orders = all(db, 'SELECT * FROM work_orders WHERE id IN (' + placeholdersOf(ids) + ')', ids)
  const found = new Set(orders.map((order) => Number(order.id)))
  for (const id of ids) {
    if (!found.has(id)) throw new Error('生产工单不存在：' + id)
  }
  const open = []
  for (const order of orders) {
    if (!OPEN_WORK_ORDER_STATUSES.includes(order.status)) {
      addWarning(warnings, '生产工单 ' + order.number + ' 已完工或关闭，已跳过')
      continue
    }
    open.push(order)
  }
  if (!open.length) throw new Error('所选生产工单均已完工或关闭，没有可分析的未完成需求。')
  return open
}

/** 需求日期：来源单据最早的交货日（销售订单）或计划完工日（生产工单），没有则留空。 */
function dueDateOf(bucket, sourceDates) {
  const dates = []
  for (const source of bucket.sources.values()) {
    const value = text(sourceDates.get(source.type + ':' + int(source.id)))
    if (value) dates.push(value)
  }
  if (!dates.length) return ''
  dates.sort()
  return dates[0]
}

/**
 * 单个物料的结果行：需求（毛需求）、库存 / 在途 / 可用、缺口（净需求）与 MRP 计划建议。
 *
 * 净需求已在逐层冲减阶段算好的物料直接复用当时库存快照，未参与冲减的物料（工单用料、
 * 无 BOM 成品）在这里补算；有库存快照时不再重复查库，保证同一行的数量口径一致。
 * 建议下单数量等于净需求（缺口本身已是 round2 精度）；net_requirement_qty 与 planned_qty
 * 是同一净需求的新字段，供客户端展示「毛需求 → 净需求 → 计划订单」的差异。
 */
function analysisRowOf(db, bucket, warnings, sourceDates = new Map(), asOf = today(), selections = null) {
  const material = get(db, 'SELECT * FROM materials WHERE id = ?', [bucket.material_id])
  if (!material) {
    addWarning(warnings, '物料 #' + bucket.material_id + ' 已不存在，已跳过')
    return null
  }
  const snapshot = bucket.stock_qty !== undefined && bucket.in_transit_qty !== undefined && bucket.available_qty !== undefined
  const availability = snapshot ? {
    stock_qty: round2(bucket.stock_qty),
    in_transit_qty: round2(bucket.in_transit_qty),
    available_qty: round2(bucket.available_qty),
  } : availabilityOf(db, material.id)
  const shortageQty = round2(Math.max(0, bucket.required_qty - availability.available_qty))
  if (!(shortageQty > 0)) return null
  const hint = purchaseHintOf(db, material)
  if (!hint.has_recent && !(hint.last_price > 0)) {
    addWarning(warnings, '物料「' + materialLabel(material) + '」没有最近采购价与参考进价，金额按 0 估算')
  }
  const sources = Array.from(bucket.sources.values())
    .sort((left, right) => (left.type === right.type ? left.id - right.id : left.type.localeCompare(right.type)))
  const bom = effectiveBomOn(db, material.id, asOf)
  if (bom) recordSelection(selections, bom, material)
  if (!bom) warnNoEffectiveBom(warnings, db, material, asOf)
  return {
    material_id: Number(material.id),
    code: material.code,
    name: material.name,
    spec: material.spec,
    unit: material.unit,
    required_qty: round2(bucket.required_qty),
    stock_qty: availability.stock_qty,
    in_transit_qty: availability.in_transit_qty,
    available_qty: availability.available_qty,
    shortage_qty: shortageQty,
    net_requirement_qty: shortageQty,
    planned_qty: shortageQty,
    sources,
    suggested_supplier_id: hint.supplier_id,
    supplier_name: hint.supplier_name,
    last_price: hint.last_price,
    has_bom: bucket.all_from_bom,
    level: bucket.level === null ? 1 : int(bucket.level),
    bom_path: text(bucket.bom_path),
    amount: round2(shortageQty * hint.last_price),
    supply_type: bom ? 'make' : 'buy',
    bom_id: bom ? Number(bom.id) : null,
    bom_code: bom ? bom.code : '',
    bom_version: bom ? text(bom.version) : '',
    bom_effective_status: bom ? text(bom.effective_status) : '',
    bom_effective_from: bom ? text(bom.effective_from) : '',
    bom_effective_to: bom ? text(bom.effective_to) : '',
    due_date: dueDateOf(bucket, sourceDates),
    suggested_order_qty: shortageQty,
  }
}

/** 来源单据候选：销售订单取未完成（草稿/已确认），生产工单取未完工（已计划/已下达/生产中）。 */
export function listShortageSources(store, query = {}) {
  const db = store.requireDb()
  const type = sourceTypeOf(query.type)
  const keyword = text(query.q)
  const limit = Math.min(MAX_SOURCES, Math.max(1, int(query.limit, MAX_SOURCES)))
  if (type === 'sales_order') {
    const params = []
    const clauses = ['o.status IN (' + OPEN_SALES_STATUSES.map((status) => "'" + status + "'").join(', ') + ')']
    if (keyword) {
      clauses.push('(o.number LIKE ? OR c.name LIKE ? OR c.short_name LIKE ?)')
      params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
    }
    const rows = all(db, 'SELECT o.id, o.number, o.date, o.status, o.total, o.delivery_date, ' +
      "COALESCE(NULLIF(c.short_name, ''), c.name, '') AS party " +
      'FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE ' + clauses.join(' AND ') +
      ' ORDER BY o.date DESC, o.id DESC LIMIT ?', [...params, limit])
    return { type, rows }
  }
  const params = []
  const clauses = ['w.status IN (' + OPEN_WORK_ORDER_STATUSES.map((status) => "'" + status + "'").join(', ') + ')']
  if (keyword) {
    clauses.push('(w.number LIKE ? OR m.code LIKE ? OR m.name LIKE ? OR w.workshop LIKE ?)')
    params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%')
  }
  const rows = all(db, 'SELECT w.id, w.number, w.date, w.status, w.qty, w.completed_qty, w.material_id, ' +
    'm.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM work_orders w LEFT JOIN materials m ON m.id = w.material_id WHERE ' + clauses.join(' AND ') +
    ' ORDER BY w.date DESC, w.id DESC LIMIT ?', [...params, limit])
  for (const row of rows) {
    row.material = ((row.material_code ? row.material_code + ' ' : '') + (row.material_name || '')).trim()
  }
  return { type, rows }
}

/**
 * 净需求 MRP 的分析上下文：一张单次分析内的物料、启用 BOM 明细、需求桶与 BOM 结构节点缓存。
 * BOM 结构节点记录最小层级（展示用）、低层码（最深出现层级，逐层冲减顺序）、启用 BOM 明细
 * 与成环停止标记，避免同一物料重复遍历或重复扣库存。
 */
function createContext(db, maxLevel, asOf) {
  return {
    db,
    max_level: maxLevel,
    as_of: asOf,
    buckets: new Map(),
    nodes: new Map(),
    warnings: [],
    materials: new Map(),
    details: new Map(),
    boms: new Map(),
    expanded_roots: new Set(),
    cycle_edges: new Set(),
  }
}

/** 物料按 id 缓存；BOM 行引用已删除物料时返回 null 并缓存，结果行统一提示后跳过。 */
function materialOf(context, materialId) {
  const id = int(materialId)
  if (!id) return null
  if (context.materials.has(id)) return context.materials.get(id)
  const material = get(context.db, 'SELECT * FROM materials WHERE id = ?', [id])
  context.materials.set(id, material)
  return material
}

/** 生效 BOM 缓存；明细缓存在 detailOf 里，同时保留 BOM 本身以便区分「没有启用 BOM」与「BOM 无用料」。 */
function bomOf(context, materialId) {
  const id = int(materialId)
  if (!context.boms.has(id)) context.boms.set(id, effectiveBomOn(context.db, id, context.as_of))
  return context.boms.get(id)
}

/** 生效 BOM 的明细与基准产出数量；没有生效 BOM 或 BOM 没有用料时返回 null。 */
function detailOf(context, materialId) {
  const id = int(materialId)
  if (context.details.has(id)) return context.details.get(id)
  const bom = bomOf(context, id)
  let detail = null
  if (bom) {
    const lines = all(context.db, 'SELECT * FROM bom_lines WHERE bom_id = ? ORDER BY id', [Number(bom.id)])
    if (lines.length) detail = { bom, lines, outputQty: Number(bom.qty) > 0 ? Number(bom.qty) : 1 }
  } else {
    const material = materialOf(context, id)
    if (material) warnNoEffectiveBom(context.warnings, context.db, material, context.as_of)
  }
  context.details.set(id, detail)
  return detail
}

/**
 * 需求桶：毛需求、来源分摊、供应方式标记与展示层级。
 * row_eligible 表示该物料是否作为缺口计划行返回：销售订单成品自身只参与净需求冲减、不单独成行，
 * 只有作为 BOM 子件、工单用料、无 BOM 成品或成环停止点的物料才是需求行。
 */
function ensureBucket(context, materialId) {
  const id = int(materialId)
  let bucket = context.buckets.get(id)
  if (!bucket) {
    bucket = {
      material_id: id,
      required_qty: 0,
      sources: new Map(),
      all_from_bom: true,
      row_eligible: false,
      level: null,
      bom_path: '',
    }
    context.buckets.set(id, bucket)
  }
  return bucket
}

/** 展示用层级：保留最小层级，同层级取路径字典序最小，与旧口径一致。 */
function applyTrace(bucket, level, path) {
  const value = int(level)
  const pathText = text(path)
  if (bucket.level === null || value < bucket.level) {
    bucket.level = value
    bucket.bom_path = pathText
  } else if (value === bucket.level && pathText && (!bucket.bom_path || pathText < bucket.bom_path)) {
    bucket.bom_path = pathText
  }
}

function addSourceShare(bucket, source, quantity) {
  const qty = round2(quantity)
  if (!(qty > 0)) return
  const key = source.type + ':' + int(source.id)
  const entry = bucket.sources.get(key)
  if (entry) entry.qty = round2(entry.qty + qty)
  else bucket.sources.set(key, { type: source.type, id: int(source.id), number: source.number, qty })
}

/** 并入单来源需求：需求数量、来源归因与展示层级一起更新。 */
function addDemand(context, materialId, quantity, source, fromBom, level, path) {
  const qty = round2(quantity)
  if (!(qty > 0)) return null
  const bucket = ensureBucket(context, materialId)
  bucket.required_qty = round2(bucket.required_qty + qty)
  if (!fromBom) bucket.all_from_bom = false
  applyTrace(bucket, level, path)
  addSourceShare(bucket, source, qty)
  return bucket
}

/**
 * 把子件需求按父件来源单据的毛需求占比分摊到分，合计严格等于子件需求，
 * 避免四舍五入造成来源明细与需求数量对不上；来源权重为 0 时不分摊。
 */
function allocateSourceShares(quantity, sources) {
  const qtyCents = Math.round(round2(quantity) * 100)
  if (!(qtyCents > 0) || !sources.length) return []
  const weights = sources.map((source) => Math.max(0, Math.round(round2(source.qty) * 100)))
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  if (!(totalWeight > 0)) return []
  const allocated = weights.map((weight) => Math.floor(qtyCents * weight / totalWeight))
  let remainder = qtyCents - allocated.reduce((sum, value) => sum + value, 0)
  if (remainder > 0) {
    const order = weights.map((weight, index) => ({
      index,
      fraction: (qtyCents * weight) % totalWeight,
    })).sort((left, right) => right.fraction - left.fraction || left.index - right.index)
    let cursor = 0
    while (remainder > 0) {
      allocated[order[cursor % order.length].index] += 1
      remainder -= 1
      cursor += 1
    }
  }
  const shares = []
  for (let index = 0; index < sources.length; index += 1) {
    const qty = allocated[index] / 100
    if (qty > 0) shares.push({ source: sources[index], qty })
  }
  return shares
}

/**
 * BOM 结构节点：记录低层码（同一物料出现的最深层级）、启用 BOM 明细与成环停止标记。
 * 低层码用于确定逐层冲减顺序，保证父件一定先于子件被净需求处理；展示路径记录在需求桶上，
 * 只保留真正贡献需求的那条路径。
 */
function ensureNode(context, materialId, material, level, detail) {
  const id = int(materialId)
  let node = context.nodes.get(id)
  if (!node) {
    node = {
      material_id: id,
      material,
      llc: int(level),
      detail: detail || null,
      cycle_stop: false,
    }
    context.nodes.set(id, node)
  } else {
    if (!node.material) node.material = material
    if (!node.detail && detail) node.detail = detail
    node.llc = Math.max(node.llc, int(level))
  }
  return node
}

/**
 * 递归遍历启用 BOM：只发现结构、父子用量关系与层级，不累计数量；实际毛需求在第 2 阶段
 * 按上层净需求逐层展开。成环（路径上再次出现）与超过最大层级时停止该分支并写 warning；
 * 成环停止标记记在出现环边的父件上，供成品自身保留计划行（如自环成品）。
 */
function traverseComponents(context, node, level, ancestors, labels) {
  const detail = node.detail
  if (!detail) return
  const nextAncestors = new Set(ancestors)
  nextAncestors.add(node.material_id)
  for (const line of detail.lines) {
    const childId = int(line.material_id)
    const child = materialOf(context, childId)
    const childLabel = child ? materialLabel(child) : '#' + childId
    const childPath = labels.concat(childLabel)
    if (!child) {
      ensureNode(context, childId, null, level + 1, null)
      continue
    }
    const childDetail = detailOf(context, childId)
    const childNode = ensureNode(context, childId, child, level + 1, childDetail)
    if (!childDetail) continue
    if (nextAncestors.has(childId)) {
      addWarning(context.warnings, 'BOM 存在循环引用：' + childPath.join(' > ') + '，已停止展开并按需求行计入')
      context.cycle_edges.add(node.material_id + ':' + childId)
      node.cycle_stop = true
      continue
    }
    if (level + 1 >= context.max_level) {
      addWarning(context.warnings, 'BOM 展开超过最大层级 ' + context.max_level + '，物料「' + childLabel +
        '」停止展开并按需求行计入')
      continue
    }
    traverseComponents(context, childNode, level + 1, nextAncestors, childPath)
  }
}

/**
 * 多级销售订单需求：成品按启用 BOM 递归登记结构与层级；成品自身只按毛需求参与净需求冲减，
 * 不单独作为缺口行。无启用 BOM（或 BOM 没有用料）的成品按旧口径计入需求行并写 warning。
 */
function expandSalesOrdersNet(db, orders, context) {
  const orderIds = orders.map((order) => Number(order.id))
  const lines = all(db, 'SELECT * FROM sales_order_lines WHERE order_id IN (' + placeholdersOf(orderIds) + ') ORDER BY order_id, id', orderIds)
  const linesOf = new Map()
  for (const line of lines) {
    const orderId = Number(line.order_id)
    if (!linesOf.has(orderId)) linesOf.set(orderId, [])
    linesOf.get(orderId).push(line)
  }
  for (const order of orders) {
    const orderLines = linesOf.get(Number(order.id)) || []
    if (!orderLines.length) {
      addWarning(context.warnings, '销售订单 ' + order.number + ' 没有明细行，已跳过')
      continue
    }
    for (const line of orderLines) {
      const orderQty = round2(line.qty)
      if (!(orderQty > 0)) continue
      const material = materialOf(context, line.material_id)
      if (!material) {
        addWarning(context.warnings, '销售订单 ' + order.number + ' 引用的物料 #' + int(line.material_id) + ' 已不存在，已跳过')
        continue
      }
      const source = { type: 'sales_order', id: order.id, number: order.number }
      const rootLabel = materialLabel(material)
      const detail = detailOf(context, material.id)
      if (!detail) {
        const bom = bomOf(context, material.id)
        const rootBucket = addDemand(context, material.id, orderQty, source, false, 0, rootLabel)
        if (rootBucket) rootBucket.row_eligible = true
        const reason = bom ? 'BOM 没有用料明细'
          : (anyBomOf(context.db, material.id)
            ? '没有按分析基准日 ' + context.as_of + ' 生效的 BOM（版本已失效或未生效）' : '没有启用 BOM')
        addWarning(context.warnings, '销售订单 ' + order.number + ' 的成品「' + rootLabel + '」' +
          reason + '，已按成品本身计入需求')
        continue
      }
      // 成品自身需求用于冲减下级：计入毛需求但不作为独立缺口行
      addDemand(context, material.id, orderQty, source, true, 0, rootLabel)
      const rootNode = ensureNode(context, material.id, material, 0, detail)
      if (context.expanded_roots.has(Number(material.id))) continue
      context.expanded_roots.add(Number(material.id))
      traverseComponents(context, rootNode, 0, new Set([Number(material.id)]), [rootLabel])
    }
  }
}

/**
 * 按净需求展开子件毛需求：数量 = 净需求 / BOM 基准数量 × BOM 行数量 ×（1 + 损耗率），
 * 与旧毛需求递归的基准数量、损耗率口径一致；来源按父件毛需求的单据占比分摊，
 * 子件需求可追溯到来源单。成环边在展开时跳过，需求不会回灌到已处理的祖先物料。
 */
function explodeNet(context, node, bucket, net) {
  const detail = node.detail
  const sources = Array.from(bucket.sources.values())
  for (const line of detail.lines) {
    const childId = int(line.material_id)
    const childQty = round2(net / detail.outputQty * Number(line.qty) * (1 + Number(line.scrap_rate)))
    if (!(childQty > 0)) continue
    if (context.cycle_edges.has(node.material_id + ':' + childId)) continue
    const childNode = context.nodes.get(childId)
    const childBucket = ensureBucket(context, childId)
    const shares = allocateSourceShares(childQty, sources)
    for (const share of shares) addSourceShare(childBucket, share.source, share.qty)
    childBucket.required_qty = round2(childBucket.required_qty + childQty)
    childBucket.row_eligible = true
    // 展示路径取贡献需求的上层路径，只反映真实需求来源；层级取上层展示层级 +1
    const childLabel = childNode && childNode.material ? materialLabel(childNode.material) : '#' + childId
    const traceLevel = (bucket.level === null ? node.llc : int(bucket.level)) + 1
    const tracePath = (bucket.bom_path ? bucket.bom_path + ' > ' : '') + childLabel
    applyTrace(childBucket, traceLevel, tracePath)
  }
}

/**
 * 逐层净需求的处理顺序：对可展开的父子关系做拓扑排序，父件一定先于子件；
 * 同批就绪物料按低层码再按物料 id 排序，保持层级顺序与结果稳定。成环边不参与排序，
 * 因此顺序始终是有限的；若结构被最大层级截断出现回边，也由拓扑排序保证父件先处理。
 */
function processingOrderOf(context) {
  const nodes = Array.from(context.nodes.values())
  const indegree = new Map()
  const childrenOf = new Map()
  for (const node of nodes) {
    indegree.set(node.material_id, 0)
    childrenOf.set(node.material_id, [])
  }
  for (const node of nodes) {
    if (!node.detail || node.llc >= context.max_level) continue
    const seen = new Set()
    for (const line of node.detail.lines) {
      const childId = int(line.material_id)
      if (!context.nodes.has(childId) || seen.has(childId)) continue
      if (context.cycle_edges.has(node.material_id + ':' + childId)) continue
      seen.add(childId)
      childrenOf.get(node.material_id).push(childId)
      indegree.set(childId, indegree.get(childId) + 1)
    }
  }
  const order = []
  const done = new Set()
  const byLevel = (left, right) => left.llc - right.llc || left.material_id - right.material_id
  while (order.length < nodes.length) {
    const ready = nodes.filter((node) => !done.has(node.material_id) && indegree.get(node.material_id) === 0).sort(byLevel)
    const batch = ready.length ? ready : nodes.filter((node) => !done.has(node.material_id)).sort(byLevel)
    for (const node of batch) {
      if (done.has(node.material_id)) continue
      done.add(node.material_id)
      order.push(node)
      for (const childId of childrenOf.get(node.material_id)) {
        indegree.set(childId, indegree.get(childId) - 1)
      }
    }
  }
  return order
}

/**
 * 逐层净需求冲减：按低层码拓扑顺序逐物料处理，先汇总该物料全部毛需求，再用库存与在途
 * 抵扣得到净需求；净需求大于 0 的自制件按净需求展开子件并保留计划行，采购件保留为采购建议。
 * 成环边在展开时跳过，不会重复冲减已处理物料；同一物料库存与在途只在自身处理时扣一次。
 */
function runNetting(context) {
  const nodes = processingOrderOf(context)
  // 成环停止的物料（如自环成品）即使只是成品根需求，也保留计划行供人工处理
  for (const node of nodes) {
    if (!node.cycle_stop) continue
    const bucket = context.buckets.get(node.material_id)
    if (bucket) bucket.row_eligible = true
  }
  for (const node of nodes) {
    const bucket = context.buckets.get(node.material_id)
    if (!bucket || !(bucket.required_qty > 0)) continue
    const availability = availabilityOf(context.db, node.material_id)
    bucket.stock_qty = availability.stock_qty
    bucket.in_transit_qty = availability.in_transit_qty
    bucket.available_qty = availability.available_qty
    const net = round2(Math.max(0, bucket.required_qty - availability.available_qty))
    if (!(net > 0)) continue
    if (!node.detail) continue
    if (node.llc >= context.max_level) continue
    explodeNet(context, node, bucket, net)
  }
}

/** 需求日期按来源单据聚合：销售订单看交货日，生产工单看计划完工日。 */
function sourceDatesOf(type, orders) {
  const sourceDates = new Map()
  for (const order of orders) {
    const due = text(type === 'sales_order' ? order.delivery_date : order.plan_end)
    if (due) sourceDates.set(type + ':' + Number(order.id), due)
  }
  return sourceDates
}

/**
 * 汇总缺口行：按净需求从大到小排序，并给出缺口 / 金额 / 计划订单合计与自制、采购计数。
 * 无缺口物料不返回，但计入 summary.materials（参与分析的物料数）；make_qty / buy_qty 为
 * 自制与采购净需求合计，planned_order_qty 为计划订单量合计（每行等于净需求）。
 */
/** 本次结果实际用到的生效 BOM 版本：按 BOM 去重，供页面说明「按哪个版本展开」与后续复核。 */
function bomSelectionsOf(selections) {
  const list = []
  for (const item of selections ? selections.values() : []) {
    const bom = item.bom
    const material = item.material
    list.push({
      bom_id: Number(bom.id),
      bom_code: text(bom.code),
      version: text(bom.version),
      effective_from: text(bom.effective_from),
      effective_to: text(bom.effective_to),
      effective_status: text(bom.effective_status),
      material_id: Number(bom.material_id),
      material_code: text(material && material.code),
      material_name: text(material && material.name),
    })
  }
  return list.sort((left, right) => left.bom_id - right.bom_id)
}

function summarize(rows, buckets, warnings, multiLevel, maxLevel, asOf, selections = null) {
  rows.sort((left, right) => right.shortage_qty - left.shortage_qty || String(left.code).localeCompare(String(right.code)))
  const shortageQty = round2(rows.reduce((sum, row) => round2(sum + row.shortage_qty), 0))
  const estimatedAmount = round2(rows.reduce((sum, row) => round2(sum + row.amount), 0))
  const plannedOrderQty = round2(rows.reduce((sum, row) => round2(sum + (Number(row.planned_qty) || 0)), 0))
  const makeRows = rows.filter((row) => row.supply_type === 'make')
  const buyRows = rows.filter((row) => row.supply_type === 'buy')
  const quantityOf = (list) => round2(list.reduce((sum, row) => round2(sum + row.shortage_qty), 0))
  return {
    rows,
    summary: {
      materials: buckets.size,
      shortage_materials: rows.length,
      shortage_qty: shortageQty,
      estimated_amount: estimatedAmount,
      make_materials: makeRows.length,
      buy_materials: buyRows.length,
      make_qty: quantityOf(makeRows),
      buy_qty: quantityOf(buyRows),
      planned_order_qty: plannedOrderQty,
    },
    warnings,
    multi_level: multiLevel,
    max_level: maxLevel,
    as_of: asOf,
    bom_selections: bomSelectionsOf(selections),
  }
}

/**
 * 缺料分析：返回缺口大于 0 的物料行与 MRP 计划建议。
 *
 * 汇总口径：需求按订单/工单聚合到物料；可用 = 库存 + 在途；缺口 = max(0, 需求 - 可用)。
 * 销售订单在 body.multi_level（默认 true）下按净需求 MRP 逐层冲减：先递归遍历启用 BOM 登记
 * 结构，再按低层码从低到高逐物料用库存 + 在途抵扣毛需求得到净需求，自制件按净需求继续展开
 * 子件并保留计划行，采购件作为采购建议行；body.max_level（默认 5、1-10）限制展开层数。
 * multi_level=false 时严格保持旧单层毛需求口径且不校验 max_level，生产工单来源不递归。
 * 结果行带 level（出现的最小层级，成品为 0）与 bom_path（层级路径）；无缺口物料不返回，
 * 但计入 summary.materials（参与分析的物料数），由 shortage_materials 表示缺口物料数；
 * make/buy 的物料数与净需求、计划订单量分别汇总，供客户端分组下单；库存与金额口径不变。
 */
export function analyzeShortage(store, body = {}) {
  const db = store.requireDb()
  const type = sourceTypeOf(body.type)
  const ids = idsOf(body.ids)
  const multiLevel = bool(body.multi_level, true)
  // 单层模式不展开、也不校验最大层级，确保旧调用方传入任意 max_level 时行为不变
  const maxLevel = maxLevelOf(multiLevel ? body.max_level : undefined)
  // 分析基准日既可显式指定，也可由所选单据日期推断；BOM 生效版本按它选择
  const explicitAsOf = normalizeDate(body.as_of, '分析基准日')
  if (type === 'sales_order' && multiLevel) {
    const context = createContext(db, maxLevel, explicitAsOf || today())
    const orders = loadSalesOrders(db, ids, context.warnings)
    context.as_of = analysisAsOfOf(explicitAsOf, orders)
    expandSalesOrdersNet(db, orders, context)
    runNetting(context)
    const sourceDates = sourceDatesOf(type, orders)
    const selections = new Map()
    for (const [materialId, bom] of context.boms.entries()) {
      recordSelection(selections, bom, materialOf(context, materialId))
    }
    const rows = []
    for (const bucket of context.buckets.values()) {
      if (!bucket.row_eligible) continue
      const row = analysisRowOf(db, bucket, context.warnings, sourceDates, context.as_of, selections)
      if (row) rows.push(row)
    }
    return summarize(rows, context.buckets, context.warnings, multiLevel, maxLevel, context.as_of, selections)
  }
  const warnings = []
  const buckets = new Map()
  const orders = type === 'sales_order' ? loadSalesOrders(db, ids, warnings) : loadWorkOrders(db, ids, warnings)
  const asOf = analysisAsOfOf(explicitAsOf, orders)
  const sourceDates = sourceDatesOf(type, orders)
  const selections = new Map()
  if (type === 'sales_order') expandSalesOrders(db, orders, buckets, warnings, asOf, selections)
  else expandWorkOrders(db, orders, buckets, warnings)
  const rows = []
  for (const bucket of buckets.values()) {
    const row = analysisRowOf(db, bucket, warnings, sourceDates, asOf, selections)
    if (row) rows.push(row)
  }
  return summarize(rows, buckets, warnings, multiLevel, maxLevel, asOf, selections)
}
