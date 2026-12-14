/**
 * AQL 抽样方案与抽检记录：按检验标准的抽样数与接收质量限给出接收数 / 拒收数与抽检判定，
 * 并把一次抽检判定归档成 quality_sampling_records 记录供查询与追溯。
 *
 * 接收数 Ac 取满足 P(X ≤ Ac | n, p=AQL/100) ≥ 0.95 的最小整数，即二项分布的 95% 分位点，
 * 生产方风险不超过 5%；如果照字面取「最大整数」，Ac 会恒等于样本数 n、判定永远接收，
 * 抽样方案失去意义，因此这里采用统计上可用的分位点口径。
 * 拒收数 Re = Ac + 1；AQL = 0（p = 0）时 Ac = 0；样本量 n = min(标准抽样数, 批量)，
 * 批量为空按标准抽样数，n = 0 时判定为不适用；生产方风险 = 1 - P(X ≤ Ac)。
 * 精确二项累积用于 n ≤ 1000；更大样本量按泊松（n·p ≤ 30）或正态近似（连续性校正），
 * 属于规则化工程估算，不等同于 GB/T 2828.1 的样本量字码、严格度与转移规则。
 * 方案计算只读 quality_standards 与其绑定的物料；抽检记录写业务数据与审计，
 * 记录保留标准编码 / 名称、AQL 与 Ac / Re 快照，标准后续修改不回写历史记录。
 */
import { all, get, int, nowStamp, run, text } from './common.js'

const EXACT_SAMPLE_LIMIT = 1000
const POISSON_MEAN_LIMIT = 30
const ACCEPT_PROBABILITY = 0.95
const Z95 = 1.6448536269514722
const ID_PATTERN = /^\d+$/

const TYPE_LABELS = {
  incoming: '来料检验',
  process: '过程检验',
  final: '成品检验',
  outgoing: '出货检验',
}

const STATUS_LABELS = { active: '启用', inactive: '停用' }

const VERDICT_LABELS = { accept: '接收', reject: '拒收', not_applicable: '不适用' }

/** 统一保留 4 位小数，避免页面、CSV 与接口出现不同精度。 */
function roundTo(value, digits = 4) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  const factor = Math.pow(10, digits)
  return Math.round((number + Number.EPSILON) * factor) / factor
}

function clampNumber(value, min, max) {
  const number = Number(value)
  if (!Number.isFinite(number)) return min
  return number < min ? min : number > max ? max : number
}

/** 标准正态累积分布：Abramowitz-Stegun 近似，只用于大样本量分支。 */
function normalCdf(z) {
  const value = Number(z)
  if (!Number.isFinite(value)) return value > 0 ? 1 : 0
  const t = 1 / (1 + 0.2316419 * Math.abs(value))
  const density = 0.3989422804014327 * Math.exp(-value * value / 2)
  const tail = density * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 +
    t * (-1.821255978 + t * 1.330274429))))
  return value > 0 ? 1 - tail : tail
}

/** 二项累积精确值：p ≤ 0.5 且 n ≤ EXACT_SAMPLE_LIMIT，pmf0 不会下溢。 */
function exactCdf(n, p, k) {
  const q = 1 - p
  let pmf = Math.pow(q, n)
  let cdf = pmf
  for (let index = 1; index <= k; index += 1) {
    pmf *= ((n - index + 1) / index) * (p / q)
    cdf += pmf
    if (cdf >= 1) return 1
  }
  return cdf
}

/** 泊松累积：λ = n·p，用于大样本稀有缺陷（n·p ≤ 30）。 */
function poissonCdf(lambda, k) {
  let pmf = Math.exp(-lambda)
  let cdf = pmf
  for (let index = 1; index <= k; index += 1) {
    pmf *= lambda / index
    cdf += pmf
    if (cdf >= 1) return 1
  }
  return cdf
}

/**
 * 二项累积分布 P(X ≤ k | n, p)：p > 0.5 时按 Y = n - X 的对称性换算，
 * 保证内部只处理 p ≤ 0.5 的一侧；大样本量按泊松 / 正态近似，与接收数口径一致。
 */
export function binomialCdf(n, p, k) {
  const size = Math.max(0, Math.trunc(Number(n) || 0))
  const rate = clampNumber(p, 0, 1)
  const count = Math.trunc(Number(k))
  if (!Number.isFinite(count) || count < 0) return 0
  if (count >= size) return 1
  if (rate <= 0) return 1
  if (rate >= 1) return 0
  if (rate > 0.5) return clampNumber(1 - binomialCdf(size, 1 - rate, size - count - 1), 0, 1)
  if (size <= EXACT_SAMPLE_LIMIT) return clampNumber(exactCdf(size, rate, count), 0, 1)
  const mean = size * rate
  if (mean <= POISSON_MEAN_LIMIT) return clampNumber(poissonCdf(mean, count), 0, 1)
  return normalCdf((count + 0.5 - mean) / Math.sqrt(mean * (1 - rate)))
}

/** 逐项累计 PMF 找边界：p ≤ 0.5，flipped 时返回 n - (首个累积超过 0.05 的下标)。 */
function acceptanceByScan(n, p, flipped) {
  const mean = n * p
  const usePoisson = n > EXACT_SAMPLE_LIMIT && mean <= POISSON_MEAN_LIMIT
  let pmf = usePoisson ? Math.exp(-mean) : Math.pow(1 - p, n)
  let cdf = pmf
  let index = 0
  const threshold = flipped ? 1 - ACCEPT_PROBABILITY : ACCEPT_PROBABILITY
  while ((flipped ? cdf <= threshold : cdf < threshold) && index < n) {
    index += 1
    pmf *= usePoisson ? mean / index : ((n - index + 1) / index) * (p / (1 - p))
    cdf += pmf
  }
  return flipped ? Math.max(0, n - index) : Math.min(n, index)
}

/**
 * 接收数 Ac：满足 P(X ≤ Ac | n, p=AQL/100) ≥ 0.95 的最小整数。
 * AQL = 0 或样本数 0 时 Ac = 0；p > 0.5 时按镜像尾部分位数换算，n 较大时用正态近似闭式解。
 */
export function acceptanceNumber(n, p) {
  const size = Math.max(0, Math.trunc(Number(n) || 0))
  const rate = Number(p)
  if (!(size > 0) || !Number.isFinite(rate) || rate <= 0) return 0
  if (rate >= 1) return size
  const flipped = rate > 0.5
  const tail = flipped ? 1 - rate : rate
  const mean = size * tail
  if (size > EXACT_SAMPLE_LIMIT && mean > POISSON_MEAN_LIMIT) {
    const sigma = Math.sqrt(mean * (1 - tail))
    if (!flipped) return clampNumber(Math.ceil(mean + Z95 * sigma - 0.5), 0, size)
    const tailIndex = Math.floor(mean - Z95 * sigma - 0.5)
    return clampNumber(size - 1 - tailIndex, 0, size)
  }
  return acceptanceByScan(size, tail, flipped)
}

/** 正整数参数：空值返回 null，非法值抛中文错误由路由器转 400。 */
function positiveIntegerOf(value, label) {
  const raw = text(value)
  if (!raw) return null
  if (!ID_PATTERN.test(raw) || Number(raw) <= 0) throw new Error(label + '必须是大于零的整数。')
  const number = Number(raw)
  if (!Number.isSafeInteger(number)) throw new Error(label + '超出可处理范围。')
  return number
}

/** 正整数 ID：空值返回 0，非法值抛中文错误。 */
function standardIdOf(value) {
  const raw = text(value)
  if (!raw) return 0
  if (!ID_PATTERN.test(raw) || Number(raw) <= 0) throw new Error('检验标准 ID 必须是正整数。')
  return Number(raw)
}

/** 检验单 ID 过滤：空值返回 0，非法值抛中文错误。 */
function inspectionIdFilterOf(value) {
  const raw = text(value)
  if (!raw) return 0
  if (!ID_PATTERN.test(raw) || Number(raw) <= 0) throw new Error('检验单 ID 必须是正整数。')
  return Number(raw)
}

/** 抽样数覆盖：空值返回 null（按标准抽样数），允许 0 表示无法抽样，非法值抛中文错误。 */
function sampleSizeOf(value) {
  const raw = text(value)
  if (!raw) return null
  if (!ID_PATTERN.test(raw)) throw new Error('抽样数是不小于 0 的整数。')
  const number = Number(raw)
  if (!Number.isSafeInteger(number)) throw new Error('抽样数超出可处理范围。')
  return number
}

/** 实测不合格数：空值返回 null（只看方案），非法值抛中文错误。 */
function defectivesOf(value, label = '实测不合格数') {
  const raw = text(value)
  if (!raw) return null
  if (!ID_PATTERN.test(raw)) throw new Error(label + '是不小于 0 的整数。')
  const number = Number(raw)
  if (!Number.isSafeInteger(number)) throw new Error(label + '超出可处理范围。')
  return number
}

function typeLabelOf(type) {
  return TYPE_LABELS[text(type)] || text(type)
}

function standardInfoOf(row) {
  const materialId = row.material_id === null || row.material_id === undefined ? null : Number(row.material_id)
  return {
    id: Number(row.id),
    code: text(row.code),
    name: text(row.name),
    type: text(row.type),
    type_label: typeLabelOf(row.type),
    status: text(row.status, 'active'),
    status_label: STATUS_LABELS[text(row.status)] || text(row.status),
    material_id: materialId || null,
    material_code: text(row.material_code),
    material_name: text(row.material_name),
    material_spec: text(row.material_spec),
    sample_size: int(row.sample_size),
    aql: roundTo(row.aql),
    remark: text(row.remark),
  }
}

/** AQL 百分数：标准保存时已校验 0–100，读取时再做一次防御式归一。 */
function aqlOf(row) {
  const aql = Number(row.aql)
  if (!Number.isFinite(aql) || aql < 0 || aql > 100) {
    throw new Error('检验标准「' + text(row.code) + '」的 AQL 不是 0 到 100 之间的数字。')
  }
  return roundTo(aql)
}

/** 批量文案：录入抽样数优先，其次批量为空按标准抽样数，批量小于标准抽样数时按批量抽检。 */
function noteOf(plan) {
  const parts = []
  if (plan.custom_sample_size) {
    parts.push('按录入抽样数 ' + plan.sample_size + ' 抽检' + (plan.lot_size === null ? '' : '（批量 ' + plan.lot_size + '）'))
  } else if (plan.lot_size === null) {
    parts.push('批量未填，按标准抽样数 ' + plan.sample_size + ' 抽检')
  } else if (plan.lot_size < plan.standard_sample_size) {
    parts.push('批量 ' + plan.lot_size + ' 小于标准抽样数 ' + plan.standard_sample_size + '，按批量 ' + plan.sample_size + ' 抽检')
  } else {
    parts.push('按标准抽样数 ' + plan.sample_size + ' 抽检（批量 ' + plan.lot_size + '）')
  }
  parts.push('接收概率 ' + (plan.acceptance_probability * 100).toFixed(2) + '%，生产方风险 ' + (plan.producer_risk * 100).toFixed(2) + '%')
  if (plan.defectives === null) {
    parts.push('未录入实测不合格数，仅给出抽样方案')
  } else if (plan.defectives_exceeded) {
    parts.push('实测不合格 ' + plan.defectives + ' 超过抽样数 ' + plan.sample_size + '，该标准方案不适用')
  } else {
    parts.push('实测不合格 ' + plan.defectives + (plan.verdict === 'accept' ? ' ≤ ' : ' > ') + '接收数 ' + plan.accept_number + '，判定' + plan.verdict_label)
  }
  return parts.join('；')
}

/**
 * 单条抽样方案：批量可空（按标准抽样数），实测不合格数可空（只出方案）。
 * 批量为空时 n 取标准抽样数；批量小于标准抽样数时 n 取批量；n = 0 判定不适用。
 * options.sampleSize 覆盖抽样数（抽检记录允许录入实际抽样数），覆盖值不能超过批量。
 */
export function buildSamplingPlanOf(standardRow, lotSize, defectives, options = {}) {
  const standard = standardInfoOf(standardRow)
  const standardSampleSize = Math.max(0, standard.sample_size)
  const requestedSampleSize = options.sampleSize === undefined || options.sampleSize === null
    ? null
    : Math.max(0, Math.trunc(Number(options.sampleSize) || 0))
  if (requestedSampleSize !== null && lotSize !== null && requestedSampleSize > lotSize) {
    throw new Error('抽样数 ' + requestedSampleSize + ' 不能大于批量 ' + lotSize + '。')
  }
  const sampleSize = requestedSampleSize === null
    ? (lotSize === null ? standardSampleSize : Math.min(standardSampleSize, lotSize))
    : requestedSampleSize
  const aql = aqlOf(standardRow)
  // 单条接口把不合格数超过样本量视为非法参数；全量方案表逐行展示，
  // 个别标准抽样数更小时把该行标为不适用，不能因为一行脏数据让整张表报错
  let defectivesExceeded = false
  if (defectives !== null && defectives > sampleSize) {
    if (options.strictDefectives !== false) {
      throw new Error('实测不合格数 ' + defectives + ' 不能超过抽样数 ' + sampleSize + '。')
    }
    defectivesExceeded = true
  }
  const acceptNumber = acceptanceNumber(sampleSize, aql / 100)
  const acceptanceProbability = roundTo(binomialCdf(sampleSize, aql / 100, acceptNumber))
  const producerRisk = roundTo(1 - acceptanceProbability)
  let verdict = 'not_applicable'
  if (sampleSize > 0 && defectives !== null && !defectivesExceeded) verdict = defectives <= acceptNumber ? 'accept' : 'reject'
  const plan = {
    standard,
    lot_size: lotSize,
    standard_sample_size: standardSampleSize,
    custom_sample_size: requestedSampleSize !== null && requestedSampleSize !== standardSampleSize,
    sample_size: sampleSize,
    aql,
    accept_number: acceptNumber,
    reject_number: acceptNumber + 1,
    acceptance_probability: acceptanceProbability,
    producer_risk: producerRisk,
    defectives,
    defectives_exceeded: defectivesExceeded,
    verdict,
    verdict_label: VERDICT_LABELS[verdict],
  }
  plan.note = noteOf(plan)
  return plan
}

/**
 * 单条方案接口：standardId 必填且必须存在，批量与实测不合格数为可选正整数，
 * sampleSize 可覆盖抽样数（抽检记录表单实时预览用，不能超过批量）。
 * 只读;非法参数抛中文错误由路由器统一转 400。
 */
export function buildSamplingPlan(store, query = {}) {
  const db = store.requireDb()
  const standardId = standardIdOf(query.standardId)
  if (!standardId) throw new Error('请选择检验标准。')
  const lotSize = positiveIntegerOf(query.lotSize, '批量')
  const defectives = defectivesOf(query.defectives)
  const sampleSize = sampleSizeOf(query.sampleSize)
  const row = get(db, `SELECT s.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec
    FROM quality_standards s LEFT JOIN materials m ON m.id = s.material_id WHERE s.id = ?`, [standardId])
  if (!row) throw new Error('检验标准不存在：' + standardId)
  return buildSamplingPlanOf(row, lotSize, defectives, { sampleSize })
}

/**
 * 全部标准方案列表：每个检验标准按同一批量与实测不合格数生成一条方案，
 * 页面用于全量方案表；批量与实测不合格数同样可空，逐行按各自抽样数判定。
 */
export function listSamplingPlans(store, query = {}) {
  const db = store.requireDb()
  const lotSize = positiveIntegerOf(query.lotSize, '批量')
  const defectives = defectivesOf(query.defectives)
  const standards = all(db, `SELECT s.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec
    FROM quality_standards s LEFT JOIN materials m ON m.id = s.material_id ORDER BY s.code ASC`)
  const rows = []
  const summary = { total: 0, active: 0, inactive: 0, accept: 0, reject: 0, not_applicable: 0 }
  for (const standard of standards) {
    const plan = buildSamplingPlanOf(standard, lotSize, defectives, { strictDefectives: false })
    summary.total += 1
    if (plan.standard.status === 'active') summary.active += 1
    else summary.inactive += 1
    summary[plan.verdict] += 1
    rows.push({
      standard_id: plan.standard.id,
      standard_code: plan.standard.code,
      standard_name: plan.standard.name,
      standard_type: plan.standard.type,
      type_label: plan.standard.type_label,
      status: plan.standard.status,
      status_label: plan.standard.status_label,
      material_code: plan.standard.material_code,
      material_name: plan.standard.material_name,
      lot_size: plan.lot_size,
      standard_sample_size: plan.standard_sample_size,
      sample_size: plan.sample_size,
      aql: plan.aql,
      accept_number: plan.accept_number,
      reject_number: plan.reject_number,
      acceptance_probability: plan.acceptance_probability,
      producer_risk: plan.producer_risk,
      defectives: plan.defectives,
      defectives_exceeded: plan.defectives_exceeded,
      verdict: plan.verdict,
      verdict_label: plan.verdict_label,
      note: plan.note,
    })
  }
  return { rows, total: rows.length, lot_size: lotSize, defectives, summary }
}

const RECORD_VERDICTS = ['accept', 'reject', 'not_applicable']

const SAMPLED_AT_PATTERN = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}:\d{2})?$/

/** 抽样时间：空值取当前时间，格式必须是 YYYY-MM-DD 或 YYYY-MM-DD HH:MM:SS 且为真实日历日。 */
function sampledAtOf(value) {
  const raw = text(value)
  if (!raw) return nowStamp()
  if (!SAMPLED_AT_PATTERN.test(raw)) throw new Error('抽样时间格式必须是 YYYY-MM-DD 或 YYYY-MM-DD HH:MM:SS。')
  const parts = raw.slice(0, 10).split('-').map((item) => Number(item))
  const probe = new Date(parts[0], parts[1] - 1, parts[2])
  if (Number.isNaN(probe.getTime()) || probe.getFullYear() !== parts[0] ||
    probe.getMonth() !== parts[1] - 1 || probe.getDate() !== parts[2]) {
    throw new Error('抽样时间不是合法日期：' + raw)
  }
  return raw
}

/** 记录查询的日期参数：空值不过滤，格式与日历日都必须合法。 */
function dateFilterOf(value, label) {
  const raw = text(value)
  if (!raw) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error(label + '必须是 YYYY-MM-DD 格式的日期。')
  const parts = raw.split('-').map((item) => Number(item))
  const probe = new Date(parts[0], parts[1] - 1, parts[2])
  if (Number.isNaN(probe.getTime()) || probe.getFullYear() !== parts[0] ||
    probe.getMonth() !== parts[1] - 1 || probe.getDate() !== parts[2]) {
    throw new Error(label + '不是合法日期：' + raw)
  }
  return raw
}

/** 分页参数：非法值直接报错，避免静默回退掩盖前端错误。 */
function pageParamOf(value, fallback, label) {
  const raw = text(value)
  if (!raw) return fallback
  if (!ID_PATTERN.test(raw) || Number(raw) < 1) throw new Error(label + '必须是大于零的整数。')
  return Number(raw)
}

function pageSizeParamOf(value) {
  const raw = text(value)
  if (!raw) return 20
  if (!ID_PATTERN.test(raw) || Number(raw) < 1 || Number(raw) > 500) {
    throw new Error('每页条数必须是 1 到 500 之间的整数。')
  }
  return Number(raw)
}

/** 记录行统一补齐类型、判定文案与不合格率，页面与 CSV 用同一口径。 */
function enrichSamplingRecord(row) {
  if (!row) return row
  const sampleSize = Math.max(0, int(row.sample_size))
  const defectives = Math.max(0, int(row.defectives))
  row.standard_id = int(row.standard_id)
  row.inspection_id = row.inspection_id === null || row.inspection_id === undefined ? null : int(row.inspection_id)
  row.lot_size = row.lot_size === null || row.lot_size === undefined ? null : int(row.lot_size)
  row.sample_size = sampleSize
  row.aql = roundTo(row.aql)
  row.accept_number = int(row.accept_number)
  row.reject_number = int(row.reject_number)
  row.defectives = defectives
  row.inspection_type_label = typeLabelOf(row.inspection_type)
  row.verdict_label = VERDICT_LABELS[text(row.verdict)] || text(row.verdict)
  row.defect_rate = sampleSize > 0 ? roundTo(defectives / sampleSize * 100) : 0
  return row
}

function samplingRecordRowOf(db, id) {
  const row = get(db, `SELECT r.*, i.number AS inspection_number, i.type AS inspection_type
    FROM quality_sampling_records r LEFT JOIN quality_inspections i ON i.id = r.inspection_id
    WHERE r.id = ?`, [int(id)])
  if (!row) throw new Error('抽检记录不存在。')
  return enrichSamplingRecord(row)
}

/**
 * 前端回传的 AQL / Ac / Re 必须与服务端重算一致：页面可能展示的是旧方案，
 * 直接采信前端值会把错误判定写进历史，这里只允许与当前标准计算一致的提交。
 */
function assertPlanMatches(plan, input) {
  const aqlInput = input.aql
  if (aqlInput !== undefined && aqlInput !== null && text(aqlInput) !== '') {
    const value = Number(aqlInput)
    if (!Number.isFinite(value) || Math.abs(roundTo(value) - plan.aql) > 0.00005) {
      throw new Error('AQL 与检验标准不一致：标准 AQL ' + plan.aql + '，提交 ' + text(aqlInput) + '。')
    }
  }
  const pairs = [
    ['acceptNumber', 'accept_number', '接收数 Ac', plan.accept_number],
    ['rejectNumber', 'reject_number', '拒收数 Re', plan.reject_number],
  ]
  for (const [camel, snake, label, expected] of pairs) {
    const raw = input[camel] === undefined ? input[snake] : input[camel]
    if (raw === undefined || raw === null || text(raw) === '') continue
    const value = Number(raw)
    if (!Number.isSafeInteger(value) || value !== expected) {
      throw new Error(label + ' 与当前抽样方案不一致：计算值 ' + expected + '，提交 ' + text(raw) + '。')
    }
  }
}

/**
 * 归档一条抽检记录：抽样数与 AQL 决定接收数 Ac / 拒收数 Re，实测不合格数与 Ac 比较得出判定。
 * 抽样数允许覆盖标准抽样数且不能超过批量，AQL / Ac / Re 以服务端重算为准；
 * 检验单可空，关联时检验单引用的标准必须与记录一致；抽样人缺省当前操作员。
 */
export function createSamplingRecord(store, input = {}) {
  const db = store.requireDb()
  const standardId = standardIdOf(input.standardId === undefined ? input.standard_id : input.standardId)
  if (!standardId) throw new Error('请选择检验标准。')
  const standardRow = get(db, `SELECT s.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec
    FROM quality_standards s LEFT JOIN materials m ON m.id = s.material_id WHERE s.id = ?`, [standardId])
  if (!standardRow) throw new Error('检验标准不存在：' + standardId)
  const lotSizeInput = input.lotSize === undefined ? input.lot_size : input.lotSize
  const lotSize = positiveIntegerOf(lotSizeInput, '批量')
  if (lotSize === null) throw new Error('请填写批量。')
  const defectives = defectivesOf(input.defectives)
  if (defectives === null) throw new Error('请填写实测不合格数。')
  const sampleSizeInput = input.sampleSize === undefined ? input.sample_size : input.sampleSize
  const plan = buildSamplingPlanOf(standardRow, lotSize, defectives, { sampleSize: sampleSizeOf(sampleSizeInput) })
  assertPlanMatches(plan, input)

  const inspectionId = positiveIntegerOf(
    input.inspectionId === undefined ? input.inspection_id : input.inspectionId, '检验单 ID')
  let inspection = null
  if (inspectionId) {
    inspection = get(db, 'SELECT id, number, standard_id FROM quality_inspections WHERE id = ?', [inspectionId])
    if (!inspection) throw new Error('检验单不存在：' + inspectionId)
    const linkedStandardId = inspection.standard_id === null || inspection.standard_id === undefined
      ? 0
      : int(inspection.standard_id)
    if (linkedStandardId && linkedStandardId !== standardId) {
      const other = get(db, 'SELECT code FROM quality_standards WHERE id = ?', [linkedStandardId])
      throw new Error('检验单 ' + text(inspection.number) + ' 引用的检验标准与记录不一致' +
        (other ? '：' + text(other.code) : '') + '。')
    }
  }

  const user = store.currentUser()
  const inspector = text(input.inspector) || text(user.display_name, text(user.username, '系统'))
  const sampledAt = sampledAtOf(input.sampledAt === undefined ? input.sampled_at : input.sampledAt)
  const remark = text(input.remark)
  const createdAt = nowStamp()
  const inserted = run(db, `INSERT INTO quality_sampling_records (
      inspection_id, standard_id, standard_code, standard_name, lot_size, sample_size, aql,
      accept_number, reject_number, defectives, verdict, inspector, sampled_at, remark, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
    inspection ? Number(inspection.id) : null, standardId, plan.standard.code, plan.standard.name,
    lotSize, plan.sample_size, plan.aql, plan.accept_number, plan.reject_number, defectives,
    plan.verdict, inspector, sampledAt, remark, createdAt,
  ])
  const record = samplingRecordRowOf(db, Number(inserted.lastInsertRowid))
  store.audit('quality.sampling.create', 'quality_sampling_record', String(record.id),
    record.standard_code + ' 批量 ' + record.lot_size + ' 抽样 ' + record.sample_size +
    ' 不合格 ' + record.defectives + '，判定' + record.verdict_label +
    (record.inspection_number ? '，检验单 ' + record.inspection_number : ''))
  return { row: record }
}

/**
 * 抽检记录分页查询：按检验单 / 标准 / 抽样日期区间 / 判定过滤，
 * summary 统计过滤范围内的记录数、接收 / 拒收 / 不适用与平均不合格率（不合格数合计 ÷ 抽样数合计）。
 * 非法参数抛中文错误由路由器统一转 400。
 */
export function listSamplingRecords(store, query = {}) {
  const db = store.requireDb()
  const clauses = []
  const params = []
  const inspectionId = inspectionIdFilterOf(query.inspectionId)
  if (inspectionId) { clauses.push('r.inspection_id = ?'); params.push(inspectionId) }
  const standardId = standardIdOf(query.standardId)
  if (standardId) { clauses.push('r.standard_id = ?'); params.push(standardId) }
  const from = dateFilterOf(query.from, '开始日期')
  const to = dateFilterOf(query.to, '结束日期')
  if (from && to && from > to) throw new Error('开始日期不能晚于结束日期。')
  if (from) { clauses.push('substr(r.sampled_at, 1, 10) >= ?'); params.push(from) }
  if (to) { clauses.push('substr(r.sampled_at, 1, 10) <= ?'); params.push(to) }
  const verdict = text(query.verdict)
  if (verdict && !RECORD_VERDICTS.includes(verdict)) throw new Error('判定只能是接收、拒收或不适用。')
  if (verdict) { clauses.push('r.verdict = ?'); params.push(verdict) }
  const page = pageParamOf(query.page, 1, '页码')
  const pageSize = pageSizeParamOf(query.pageSize)
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const totalRow = get(db, 'SELECT COUNT(*) AS n FROM quality_sampling_records r' + where, params)
  const summaryRow = get(db, `SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN r.verdict = 'accept' THEN 1 ELSE 0 END), 0) AS accept,
      COALESCE(SUM(CASE WHEN r.verdict = 'reject' THEN 1 ELSE 0 END), 0) AS reject,
      COALESCE(SUM(CASE WHEN r.verdict = 'not_applicable' THEN 1 ELSE 0 END), 0) AS not_applicable,
      COALESCE(SUM(r.defectives), 0) AS defectives,
      COALESCE(SUM(r.sample_size), 0) AS sample_size
    FROM quality_sampling_records r` + where, params)
  const rows = all(db, `SELECT r.*, i.number AS inspection_number, i.type AS inspection_type
    FROM quality_sampling_records r LEFT JOIN quality_inspections i ON i.id = r.inspection_id` + where +
    ' ORDER BY r.sampled_at DESC, r.id DESC LIMIT ? OFFSET ?', [...params, pageSize, (page - 1) * pageSize])
  const defectives = summaryRow ? int(summaryRow.defectives) : 0
  const sampleSizeTotal = summaryRow ? int(summaryRow.sample_size) : 0
  const standards = all(db, 'SELECT id, code, name, status, sample_size, aql FROM quality_standards ORDER BY code ASC').map((row) => ({
    id: Number(row.id), code: text(row.code), name: text(row.name), status: text(row.status, 'active'),
    sample_size: Math.max(0, int(row.sample_size)), aql: roundTo(row.aql),
  }))
  return {
    rows: rows.map(enrichSamplingRecord),
    total: totalRow ? int(totalRow.n) : 0,
    page,
    pageSize,
    summary: {
      total: summaryRow ? int(summaryRow.total) : 0,
      accept: summaryRow ? int(summaryRow.accept) : 0,
      reject: summaryRow ? int(summaryRow.reject) : 0,
      not_applicable: summaryRow ? int(summaryRow.not_applicable) : 0,
      defectives,
      sample_size: sampleSizeTotal,
      avg_defect_rate: sampleSizeTotal > 0 ? roundTo(defectives / sampleSizeTotal * 100) : 0,
    },
    standards,
  }
}

