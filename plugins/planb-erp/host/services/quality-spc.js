/**
 * 质量 SPC 过程能力分析：把已记录的检验项实测结果汇总成按「检验标准 + 检查项」的过程能力指标。
 *
 * 只读 quality_inspection_results / quality_inspections / quality_standards / materials，
 * 不写业务数据与审计；结果按检验单日期过滤，期间与日期区间二选一。
 * 均值 / 极值 / 样本标准差（n-1）只统计可解析出数值的实测值（如「1000」「998.5 mm」），
 * 判定为合格 / 不合格 / 不适用按结果的单项判定字段统计，不受数值解析影响。
 * Cp = (USL - LSL) / (6σ) 需要同时有上下限；Cpk = min(USL - 均值, 均值 - LSL) / (3σ)，
 * 只有单侧规格限时只计算存在的一侧。σ = 0（含样本数小于 2）时 Cp / Cpk 为 null。
 * 判定阈值：Cpk >= 1.33 充足；1.0 <= Cpk < 1.33 临界；Cpk < 1 不足。
 */
import {
  all, currentPeriod, get, int, nowStamp, periodEnd, periodOfDate, periodStart, text,
} from './common.js'

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const NUMBER_PATTERN = /[-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?/
const ID_PATTERN = /^\d+$/

const ROW_SELECT = `SELECT r.id AS result_id, r.inspection_id, r.item_index, r.item_name,
    r.standard AS item_standard, r.method, r.lower_limit, r.upper_limit, r.measured_value,
    r.result AS item_result, r.created_at AS result_created_at,
    i.number AS inspection_number, i.date AS inspection_date, i.period AS inspection_period,
    i.standard_id, i.material_id,
    s.code AS standard_code, s.name AS standard_name,
    m.code AS material_code, m.name AS material_name
  FROM quality_inspection_results r
  JOIN quality_inspections i ON i.id = r.inspection_id
  LEFT JOIN quality_standards s ON s.id = i.standard_id
  LEFT JOIN materials m ON m.id = i.material_id`

/** 统计量统一保留 4 位小数，避免同一样本在表格与导出里出现不同精度。 */
function roundTo(value, digits = 4) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  const factor = Math.pow(10, digits)
  return Math.round((number + Number.EPSILON) * factor) / factor
}

/** 百分比：分母为 0 时返回 0，保留 1 位小数（与质量看板、供应商质量同口径）。 */
function percentOf(part, total) {
  const denominator = Number(total) || 0
  if (denominator <= 0) return 0
  return Math.round((Number(part) || 0) / denominator * 1000) / 10
}

/** 日期校验到具体日历日，避免 2026-02-31 之类的伪日期参与查询。 */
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

/** 正整数 ID：空值表示不过滤，非数字或 0 / 负数属于非法参数。 */
function positiveIdOf(value, label) {
  const raw = text(value)
  if (!raw) return 0
  if (!ID_PATTERN.test(raw) || Number(raw) <= 0) throw new Error(label + '必须是正整数。')
  return Number(raw)
}

/** 检查项序号：允许 0，空值表示不按检查项过滤趋势。 */
function itemIndexOf(value) {
  const raw = text(value)
  if (!raw) return null
  if (!ID_PATTERN.test(raw)) throw new Error('检查项序号必须是不小于 0 的整数。')
  return Number(raw)
}

/**
 * 实测值解析：取文本中出现的第一个数值（去掉千分位逗号），
 * 因此「1000」「998.5 mm」「≤0.05」「1000±2」可参与统计，「OK」「合格」「N/A」按非数值跳过。
 */
export function parseMeasuredValue(value) {
  const raw = text(value).replace(/,/g, '')
  if (!raw) return null
  const match = raw.match(NUMBER_PATTERN)
  if (!match) return null
  const number = Number(match[0])
  return Number.isFinite(number) ? number : null
}

/** 数值实测样本的均值 / 极值 / 样本标准差（n-1）；样本数为 0 时均值为 null，样本数小于 2 时标准差为 0。 */
export function sampleStatistics(values) {
  const list = (Array.isArray(values) ? values : []).filter((item) => Number.isFinite(item))
  if (!list.length) return { sample_count: 0, avg: null, min: null, max: null, stddev: 0 }
  const sum = list.reduce((total, item) => total + item, 0)
  const avg = sum / list.length
  const variance = list.length > 1
    ? list.reduce((total, item) => total + (item - avg) * (item - avg), 0) / (list.length - 1)
    : 0
  return {
    sample_count: list.length,
    avg: roundTo(avg),
    min: roundTo(Math.min(...list)),
    max: roundTo(Math.max(...list)),
    stddev: roundTo(Math.sqrt(variance)),
  }
}

/** 过程能力：Cp 需要双侧规格限，Cpk 取存在的一侧；σ = 0 时两者都为 null。 */
export function capabilityOf(avg, stddev, lowerLimit, upperLimit) {
  const sigma = Number(stddev) || 0
  const mean = Number(avg)
  const lower = lowerLimit === null || lowerLimit === undefined ? null : Number(lowerLimit)
  const upper = upperLimit === null || upperLimit === undefined ? null : Number(upperLimit)
  if (!(sigma > 0) || !Number.isFinite(mean)) {
    return { cp: null, cpk: null, capability: '', capability_label: '' }
  }
  const cp = lower !== null && upper !== null ? roundTo((upper - lower) / (6 * sigma)) : null
  const distances = []
  if (upper !== null) distances.push(upper - mean)
  if (lower !== null) distances.push(mean - lower)
  const cpk = distances.length ? roundTo(Math.min(...distances) / (3 * sigma)) : null
  const meta = capabilityLabelOf(cpk)
  return { cp, cpk, capability: meta.capability, capability_label: meta.label }
}

/** Cpk 判定：>= 1.33 充足，1.0–1.33 临界，< 1 不足；无 Cpk（无规格限或 σ = 0）不给判定。 */
export function capabilityLabelOf(cpk) {
  if (cpk === null || cpk === undefined || !Number.isFinite(Number(cpk))) return { capability: '', label: '' }
  const value = Number(cpk)
  if (value >= 1.33) return { capability: 'sufficient', label: '充足' }
  if (value >= 1) return { capability: 'marginal', label: '临界' }
  return { capability: 'insufficient', label: '不足' }
}

/**
 * 查询范围：period 与 from/to 只能二选一，period 缺省取公司当前期间；
 * 日期区间必须成对给出且开始日期不晚于结束日期。返回统一的 from / to 与趋势结束月。
 */
function spcRangeOf(db, query) {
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

/** 标准 / 物料筛选：传了就必须存在，否则返回中文 400 原因。 */
function standardFilterOf(db, value) {
  const id = positiveIdOf(value, '检验标准 ID')
  if (!id) return null
  const row = get(db, 'SELECT id, code, name FROM quality_standards WHERE id = ?', [id])
  if (!row) throw new Error('检验标准不存在：' + text(value))
  return row
}

function materialFilterOf(db, value) {
  const id = positiveIdOf(value, '物料 ID')
  if (!id) return null
  const row = get(db, 'SELECT id, code, name FROM materials WHERE id = ?', [id])
  if (!row) throw new Error('物料不存在：' + text(value))
  return row
}

/** 新建聚合分组：同一「标准 + 检查项序号」只在首行初始化，后续行累计样本与判定。 */
function newGroupOf(row) {
  const standardId = row.standard_id === null || row.standard_id === undefined ? 0 : Number(row.standard_id)
  return {
    standard_id: standardId || null,
    standard_code: text(row.standard_code),
    standard_name: text(row.standard_name),
    item_index: int(row.item_index),
    item_name: text(row.item_name),
    item_standard: text(row.item_standard),
    method: text(row.method),
    lower_limit: null,
    upper_limit: null,
    values: [],
    inspectionIds: new Set(),
    materialIds: new Set(),
    pass_count: 0,
    fail_count: 0,
    na_count: 0,
    out_of_spec: 0,
    first_date: text(row.inspection_date),
    last_date: text(row.inspection_date),
  }
}

function limitOf(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

/**
 * 过程能力分析：返回按标准 + 检查项聚合的过程能力行、按检验日期的均值趋势、
 * 汇总指标与筛选下拉选项。空数据返回空数组与 0，非法参数抛中文错误由路由器转 400。
 */
export function buildSpcAnalysis(store, query = {}) {
  const db = store.requireDb()
  const range = spcRangeOf(db, query)
  const standard = standardFilterOf(db, query.standardId)
  const material = materialFilterOf(db, query.materialId)
  const itemIndex = itemIndexOf(query.itemIndex)

  const clauses = ['i.date >= ?', 'i.date <= ?']
  const params = [range.from, range.to]
  if (standard) {
    clauses.push('i.standard_id = ?')
    params.push(Number(standard.id))
  }
  if (material) {
    clauses.push('i.material_id = ?')
    params.push(Number(material.id))
  }
  const rows = all(db, ROW_SELECT + ' WHERE ' + clauses.join(' AND ') +
    ' ORDER BY i.date ASC, i.id ASC, r.item_index ASC, r.id ASC', params)

  const groups = new Map()
  const trendMap = new Map()
  for (const row of rows) {
    const standardId = row.standard_id === null || row.standard_id === undefined ? 0 : Number(row.standard_id)
    const index = int(row.item_index)
    const groupKey = standardId + ':' + index
    let group = groups.get(groupKey)
    if (!group) {
      group = newGroupOf(row)
      groups.set(groupKey, group)
    }
    // 规格限与检查项说明取区间内最近一次非空快照：方案改版后以最新一次检验为准
    const lower = limitOf(row.lower_limit)
    const upper = limitOf(row.upper_limit)
    if (lower !== null) group.lower_limit = lower
    if (upper !== null) group.upper_limit = upper
    if (text(row.item_name)) group.item_name = text(row.item_name)
    if (text(row.item_standard)) group.item_standard = text(row.item_standard)
    if (text(row.method)) group.method = text(row.method)
    group.inspectionIds.add(Number(row.inspection_id))
    if (row.material_id !== null && row.material_id !== undefined) group.materialIds.add(Number(row.material_id))
    const measured = parseMeasuredValue(row.measured_value)
    if (measured !== null) {
      group.values.push(measured)
      if ((lower !== null && measured < lower) || (upper !== null && measured > upper)) group.out_of_spec += 1
    }
    const itemResult = text(row.item_result)
    if (itemResult === 'pass') group.pass_count += 1
    else if (itemResult === 'fail') group.fail_count += 1
    else group.na_count += 1
    const inspectionDate = text(row.inspection_date)
    if (inspectionDate && (!group.first_date || inspectionDate < group.first_date)) group.first_date = inspectionDate
    if (inspectionDate && (!group.last_date || inspectionDate > group.last_date)) group.last_date = inspectionDate

    // 趋势默认汇总全部检查项，传 itemIndex 时只保留选中检查项的数值样本
    if (itemIndex !== null && index !== itemIndex) continue
    if (measured === null || !inspectionDate) continue
    let point = trendMap.get(inspectionDate)
    if (!point) {
      point = { date: inspectionDate, values: [], inspectionIds: new Set() }
      trendMap.set(inspectionDate, point)
    }
    point.values.push(measured)
    point.inspectionIds.add(Number(row.inspection_id))
  }

  const capabilityRows = []
  const capabilityCounts = { sufficient: 0, marginal: 0, insufficient: 0 }
  let sampleCount = 0
  let passCount = 0
  let failCount = 0
  let outOfSpec = 0
  let limitItemCount = 0
  let cpkSum = 0
  for (const group of groups.values()) {
    const stats = sampleStatistics(group.values)
    const lower = group.lower_limit
    const upper = group.upper_limit
    const hasLimits = lower !== null || upper !== null
    const limitType = lower !== null && upper !== null ? 'both' : lower !== null ? 'lower' : upper !== null ? 'upper' : 'none'
    const capability = capabilityOf(stats.avg, stats.stddev, lower, upper)
    sampleCount += stats.sample_count
    passCount += group.pass_count
    failCount += group.fail_count
    outOfSpec += group.out_of_spec
    if (limitType === 'both') limitItemCount += 1
    if (capability.cpk !== null) {
      cpkSum += capability.cpk
      if (capability.capability === 'sufficient') capabilityCounts.sufficient += 1
      else if (capability.capability === 'marginal') capabilityCounts.marginal += 1
      else capabilityCounts.insufficient += 1
    }
    capabilityRows.push({
      standard_id: group.standard_id,
      standard_code: group.standard_code,
      standard_name: group.standard_name,
      item_index: group.item_index,
      item_name: group.item_name,
      item_standard: group.item_standard,
      method: group.method,
      lower_limit: lower,
      upper_limit: upper,
      limit_type: limitType,
      has_limits: hasLimits ? 1 : 0,
      has_both_limits: limitType === 'both' ? 1 : 0,
      sample_count: stats.sample_count,
      avg: stats.avg,
      min: stats.min,
      max: stats.max,
      stddev: stats.stddev,
      cp: capability.cp,
      cpk: capability.cpk,
      capability: capability.capability,
      capability_label: capability.capability_label,
      pass_count: group.pass_count,
      fail_count: group.fail_count,
      na_count: group.na_count,
      pass_rate: percentOf(group.pass_count, group.pass_count + group.fail_count),
      out_of_spec: group.out_of_spec,
      inspection_count: group.inspectionIds.size,
      material_count: group.materialIds.size,
      first_date: group.first_date,
      last_date: group.last_date,
    })
  }
  capabilityRows.sort((left, right) => (left.standard_code || '').localeCompare(right.standard_code || '') ||
    (left.standard_id || 0) - (right.standard_id || 0) || left.item_index - right.item_index)

  const trend = [...trendMap.values()].sort((left, right) => left.date.localeCompare(right.date)).map((point) => ({
    date: point.date,
    label: point.date.slice(5),
    avg: roundTo(point.values.reduce((total, item) => total + item, 0) / point.values.length),
    sample_count: point.values.length,
    inspection_count: point.inspectionIds.size,
  }))

  const inspectionIds = new Set(rows.map((row) => Number(row.inspection_id)))
  const capabilityItemCount = capabilityRows.filter((row) => row.cpk !== null).length
  const summary = {
    inspection_count: inspectionIds.size,
    sample_count: sampleCount,
    item_count: capabilityRows.length,
    limit_item_count: limitItemCount,
    capability_item_count: capabilityItemCount,
    pass_count: passCount,
    fail_count: failCount,
    pass_rate: percentOf(passCount, passCount + failCount),
    out_of_spec: outOfSpec,
    avg_cpk: capabilityItemCount ? roundTo(cpkSum / capabilityItemCount) : 0,
    capability_counts: capabilityCounts,
  }

  const standards = all(db, 'SELECT id, code, name, status FROM quality_standards ORDER BY code ASC')
  const materials = all(db, `SELECT DISTINCT m.id, m.code, m.name
    FROM quality_inspection_results r
    JOIN quality_inspections i ON i.id = r.inspection_id
    JOIN materials m ON m.id = i.material_id
    WHERE i.date >= ? AND i.date <= ?
    ORDER BY m.code ASC`, [range.from, range.to])
  const items = capabilityRows.map((row) => ({
    standard_id: row.standard_id,
    standard_code: row.standard_code,
    item_index: row.item_index,
    item_name: row.item_name,
    sample_count: row.sample_count,
  }))

  return {
    mode: range.mode,
    period: range.period,
    from: range.from,
    to: range.to,
    generated_at: nowStamp(),
    filters: {
      standard_id: standard ? Number(standard.id) : null,
      material_id: material ? Number(material.id) : null,
      item_index: itemIndex,
    },
    summary,
    rows: capabilityRows,
    trend,
    items,
    standards: standards.map((row) => ({ id: Number(row.id), code: text(row.code), name: text(row.name), status: text(row.status, 'active') })),
    materials: materials.map((row) => ({ id: Number(row.id), code: text(row.code), name: text(row.name) })),
  }
}
