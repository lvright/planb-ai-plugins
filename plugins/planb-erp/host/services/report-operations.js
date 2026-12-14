/**
 * 运营分析服务：把审批申请、销售发货通知与 CAPA 记录汇总成一张运营报表。
 *
 * 报表只读 approval_requests / sales_deliveries / capa_records，不写业务数据与审计；
 * period 与 from / to 二选一，先换算成统一的 [from, to] 日历区间再统计。统计口径：
 * 审批效率按 approval_requests.created_at 的日期落在区间内过滤，平均决策时长 =
 * decided_at - created_at（只算已决策的通过 / 驳回 / 撤销）；待办账龄是当前积压存量，
 * 不随查询区间变化；发货物流按 sales_deliveries.date 过滤，运单号覆盖率与平均发货时长
 * 只算已发货单据；CAPA 为当前时点存量；趋势取截至查询结束月的近 6 个自然月。
 * 空数据返回计数 0 与空数组（趋势仍补满 6 期 0 值），非法期间 / 日期直接报错。
 */
import {
  addPeriod, all, currentPeriod, get, int, nowStamp, periodEnd, periodList, periodOfDate,
  periodStart, round2, text, today,
} from './common.js'
import { approvalDocTypeLabel } from './approval-flows.js'

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** 百分比：分母为 0 时返回 0，保留 1 位小数（运单号覆盖率 / 签收率统一口径）。 */
function percentOf(part, total) {
  const denominator = Number(total) || 0
  if (denominator <= 0) return 0
  return Math.round((Number(part) || 0) / denominator * 1000) / 10
}

/** 日期校验到具体日历日，避免 2026-02-31 之类的伪日期参与统计。 */
function normalizedDate(value, label) {
  const date = text(value)
  if (!date) return ''
  if (!DATE_PATTERN.test(date)) throw new Error(label + '必须是 YYYY-MM-DD 格式的日期。')
  const parts = date.split('-').map((item) => Number(item))
  const probe = new Date(parts[0], parts[1] - 1, parts[2])
  if (Number.isNaN(probe.getTime()) || probe.getFullYear() !== parts[0] ||
    probe.getMonth() !== parts[1] - 1 || probe.getDate() !== parts[2]) {
    throw new Error(label + '不是合法日期：' + date)
  }
  return date
}

/**
 * 查询范围：period 与 from / to 只能二选一，period 缺省取公司当前期间；
 * 日期区间必须成对给出且开始日期不晚于结束日期。
 */
function reportRangeOf(db, query) {
  const company = get(db, 'SELECT * FROM company WHERE id = 1')
  const periodInput = text(query && query.period)
  const fromInput = text(query && query.from)
  const toInput = text(query && query.to)
  if (periodInput && (fromInput || toInput)) {
    throw new Error('期间与日期区间只能二选一：请传 period 或 from / to，不要同时传。')
  }
  if (fromInput || toInput) {
    if (!fromInput || !toInput) throw new Error('日期区间需要同时提供 from 与 to。')
    const from = normalizedDate(fromInput, '开始日期')
    const to = normalizedDate(toInput, '结束日期')
    if (from > to) throw new Error('开始日期不能晚于结束日期。')
    return { mode: 'range', period: periodOfDate(to), from, to }
  }
  const period = periodInput || text(company && company.current_period) || currentPeriod()
  if (!PERIOD_PATTERN.test(period)) throw new Error('期间格式必须是 YYYY-MM，例如 2026-12。')
  return { mode: 'period', period, from: periodStart(period), to: periodEnd(period) }
}

/** 把 'YYYY-MM-DD HH:MM:SS' 解析成本地时区毫秒；格式不符返回 null。 */
function timestampMs(value) {
  const raw = text(value)
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw)
  if (!match) return null
  const date = new Date(
    Number(match[1]), Number(match[2]) - 1, Number(match[3]),
    Number(match[4] || 0), Number(match[5] || 0), Number(match[6] || 0),
  )
  return Number.isNaN(date.getTime()) ? null : date.getTime()
}

/** 两个时间戳之间的间隔小时数：任一缺失或倒挂返回 null，不参与平均。 */
function hoursBetween(from, to) {
  const start = timestampMs(from)
  const end = timestampMs(to)
  if (start === null || end === null || end < start) return null
  return (end - start) / 3600000
}

function averageHours(values) {
  const list = values.filter((value) => typeof value === 'number' && Number.isFinite(value))
  if (!list.length) return 0
  return round2(list.reduce((sum, value) => sum + value, 0) / list.length)
}

/**
 * 审批效率：区间内按申请创建日期统计状态计数与平均决策时长，
 * 按单据类型汇总 total / approved / rejected / avg_hours；
 * 待办账龄取当前所有待审批申请（不是区间子集），按 1 / 3 / 7 天分桶。
 */
function approvalMetrics(db, range) {
  const rows = all(db, `SELECT id, doc_type, status, created_at, decided_at
    FROM approval_requests WHERE substr(created_at, 1, 10) >= ? AND substr(created_at, 1, 10) <= ?
    ORDER BY id ASC`, [range.from, range.to])
  const summary = { total: rows.length, pending: 0, approved: 0, rejected: 0, cancelled: 0 }
  const decisionHours = []
  const docTypes = new Map()
  for (const row of rows) {
    const status = text(row.status)
    if (Object.prototype.hasOwnProperty.call(summary, status)) summary[status] += 1
    const hours = status === 'pending' ? null : hoursBetween(row.created_at, row.decided_at)
    if (hours !== null) decisionHours.push(hours)
    const docType = text(row.doc_type, 'other')
    if (!docTypes.has(docType)) {
      docTypes.set(docType, { doc_type: docType, total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0, hours: [] })
    }
    const bucket = docTypes.get(docType)
    bucket.total += 1
    if (Object.prototype.hasOwnProperty.call(bucket, status)) bucket[status] += 1
    if (hours !== null) bucket.hours.push(hours)
  }
  const byDocType = Array.from(docTypes.values())
    .map((item) => ({
      doc_type: item.doc_type,
      label: approvalDocTypeLabel(item.doc_type),
      total: item.total,
      pending: item.pending,
      approved: item.approved,
      rejected: item.rejected,
      cancelled: item.cancelled,
      avg_hours: averageHours(item.hours),
    }))
    .sort((left, right) => right.total - left.total || left.doc_type.localeCompare(right.doc_type))

  const now = Date.now()
  const aging = { lt_1d: 0, d1_3: 0, d3_7: 0, gt_7: 0, total: 0 }
  for (const row of all(db, "SELECT created_at FROM approval_requests WHERE status = 'pending'")) {
    const created = timestampMs(row.created_at)
    if (created === null) continue
    const ageDays = Math.max(0, (now - created) / 86400000)
    aging.total += 1
    if (ageDays < 1) aging.lt_1d += 1
    else if (ageDays < 3) aging.d1_3 += 1
    else if (ageDays < 7) aging.d3_7 += 1
    else aging.gt_7 += 1
  }

  return {
    total: summary.total,
    pending: summary.pending,
    approved: summary.approved,
    rejected: summary.rejected,
    cancelled: summary.cancelled,
    decided: decisionHours.length,
    avg_decision_hours: averageHours(decisionHours),
    pending_aging: aging,
    by_doc_type: byDocType,
  }
}

/**
 * 发货物流：按发货日期统计单据状态、物流状态分布、运单号覆盖率与平均发货时长；
 * 已发货单据按承运商汇总单量与签收率（承运商留空归入「未填写」）。
 */
function logisticsMetrics(db, range) {
  const rows = all(db, `SELECT status, logistics_status, carrier, tracking_number, created_at, shipped_at
    FROM sales_deliveries WHERE date >= ? AND date <= ? ORDER BY id ASC`, [range.from, range.to])
  const summary = { delivery_total: rows.length, draft: 0, shipped: 0, cancelled: 0 }
  const statusCounts = { pending: 0, in_transit: 0, delivered: 0, exception: 0 }
  const carrierMap = new Map()
  const shipHours = []
  let tracked = 0
  for (const row of rows) {
    const status = text(row.status)
    if (Object.prototype.hasOwnProperty.call(summary, status)) summary[status] += 1
    const logisticsStatus = text(row.logistics_status, 'pending')
    if (Object.prototype.hasOwnProperty.call(statusCounts, logisticsStatus)) statusCounts[logisticsStatus] += 1
    if (status !== 'shipped') continue
    if (text(row.tracking_number)) tracked += 1
    const hours = hoursBetween(row.created_at, row.shipped_at)
    if (hours !== null) shipHours.push(hours)
    const carrier = text(row.carrier) || '未填写'
    if (!carrierMap.has(carrier)) carrierMap.set(carrier, { carrier, shipped: 0, delivered: 0 })
    const item = carrierMap.get(carrier)
    item.shipped += 1
    if (logisticsStatus === 'delivered') item.delivered += 1
  }
  const byCarrier = Array.from(carrierMap.values())
    .map((item) => ({
      carrier: item.carrier,
      shipped: item.shipped,
      delivered: item.delivered,
      delivered_rate: percentOf(item.delivered, item.shipped),
    }))
    .sort((left, right) => right.shipped - left.shipped || left.carrier.localeCompare(right.carrier))
  return {
    delivery_total: summary.delivery_total,
    draft: summary.draft,
    shipped: summary.shipped,
    cancelled: summary.cancelled,
    logistics_status: statusCounts,
    tracking_rate: percentOf(tracked, summary.shipped),
    avg_ship_hours: averageHours(shipHours),
    by_carrier: byCarrier,
  }
}

/** CAPA 存量：未关闭 = 待处理 / 进行中 / 待验证，逾期按计划完成日期早于今天；平均关闭时长只算已关闭记录。 */
function capaMetrics(db) {
  const currentDay = today()
  const row = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status IN ('open', 'in_progress', 'pending_verify') THEN 1 ELSE 0 END), 0) AS open_count,
      COALESCE(SUM(CASE WHEN status IN ('open', 'in_progress', 'pending_verify')
        AND due_date <> '' AND due_date < ? THEN 1 ELSE 0 END), 0) AS overdue,
      COALESCE(SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END), 0) AS closed_count
    FROM capa_records`, [currentDay])
  const closeHours = []
  for (const item of all(db, "SELECT created_at, verified_at FROM capa_records WHERE status = 'closed'")) {
    const hours = hoursBetween(item.created_at, item.verified_at)
    if (hours !== null) closeHours.push(hours)
  }
  return {
    total: row ? int(row.total) : 0,
    open: row ? int(row.open_count) : 0,
    overdue: row ? int(row.overdue) : 0,
    closed: row ? int(row.closed_count) : 0,
    avg_close_hours: averageHours(closeHours),
  }
}

/**
 * 近 6 期趋势：截至查询结束月（period 模式固定近 6 期，日期区间不早于 from），
 * 审批完成数按审批申请的 decided_at 月份统计已通过申请，发货数按 shipped_at 月份统计已发货单据。
 */
function trendMetrics(db, range) {
  const months = periodList(addPeriod(range.period, -5), range.period)
  const trendStart = range.mode === 'range' && range.from > months[0] + '-01' ? range.from : months[0] + '-01'
  const monthOf = (value) => text(value).slice(0, 7)
  const approvalMap = new Map()
  for (const row of all(db, `SELECT decided_at FROM approval_requests
    WHERE status = 'approved' AND decided_at <> '' AND substr(decided_at, 1, 10) >= ? AND substr(decided_at, 1, 10) <= ?`,
  [trendStart, range.to])) {
    const month = monthOf(row.decided_at)
    if (!month) continue
    approvalMap.set(month, (approvalMap.get(month) || 0) + 1)
  }
  const deliveryMap = new Map()
  for (const row of all(db, `SELECT shipped_at FROM sales_deliveries
    WHERE status = 'shipped' AND shipped_at IS NOT NULL AND shipped_at <> ''
      AND substr(shipped_at, 1, 10) >= ? AND substr(shipped_at, 1, 10) <= ?`,
  [trendStart, range.to])) {
    const month = monthOf(row.shipped_at)
    if (!month) continue
    deliveryMap.set(month, (deliveryMap.get(month) || 0) + 1)
  }
  return months.map((month) => ({
    month,
    approval_completed: approvalMap.get(month) || 0,
    delivery_shipped: deliveryMap.get(month) || 0,
  }))
}

/**
 * 运营分析报表：审批效率 + 发货物流 + CAPA 存量 + 近 6 期趋势。
 * 返回结构固定，空数据时计数为 0、列表为空数组；报表只读，不写审计与业务表。
 */
export function buildOperationsReport(store, query = {}) {
  const db = store.requireDb()
  const range = reportRangeOf(db, query)
  return {
    mode: range.mode,
    period: range.period,
    from: range.from,
    to: range.to,
    generated_at: nowStamp(),
    approval: approvalMetrics(db, range),
    logistics: logisticsMetrics(db, range),
    capa: capaMetrics(db),
    trend: trendMetrics(db, range),
  }
}
