/**
 * 模具制造工艺：把设计参数展开成工序路线、工时、金额、交期与里程碑。
 *
 * 工艺模板放在 data/processes.json：工序、设备、基础工时、随尺寸/腔数/精度/钢材的系数、
 * 前置关系与外协等待都在模板里，代码只负责系数计算与关键路径排程。
 * 交期按工作日累计；超过标准交期时用加班/增机台压缩日历天，并如实写进 warnings 与 risks。
 */
import * as defaultCatalog from './catalog.js'

const SCHEMA = 'planb-mold/process/v1'
const PRECISION_LEVELS = ['standard', 'precision', 'high']
const MIN_LEAD_DAYS = 20
const MAX_LEAD_DAYS = 55
const MAX_SHIFT_BOOST = 3

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round2(value) {
  return Math.round(finite(value) * 100) / 100
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function resolveCatalog(catalog) {
  return catalog && typeof catalog.getRates === 'function' ? catalog : defaultCatalog
}

function hourRate(rates, key) {
  const machines = rates && rates.machines && typeof rates.machines === 'object' ? rates.machines : {}
  const value = Number(machines[key])
  if (Number.isFinite(value) && value > 0) return value
  const labor = Number(rates && rates.laborCnyPerHour)
  return Number.isFinite(labor) && labor > 0 ? labor : 100
}

function normalizePrecision(value) {
  const key = text(value).toLowerCase()
  return PRECISION_LEVELS.includes(key) ? key : 'standard'
}

function buildContext({ analysis, design, options, catalog }) {
  const api = resolveCatalog(catalog)
  const template = api.getProcessTemplate()
  const rawOptions = options && typeof options === 'object' ? options : {}
  const product = design && design.product ? design.product : {}
  const moldBase = design && design.moldBase ? design.moldBase : {}
  const cavity = design && design.cavity ? design.cavity : {}
  const inserts = design && Array.isArray(design.inserts) ? design.inserts : []
  const reference = template.reference || {}
  const coefficients = template.coefficients || {}
  const sizeReference = Math.max(1, finite(reference.sizeRefMm, 250))
  const characteristic = Math.max(
    finite(moldBase.wMm, 0),
    finite(moldBase.lMm, 0),
    finite(product.lengthMm, 0),
    finite(product.widthMm, 0),
    200
  )
  const cavityCount = clamp(Math.round(finite(cavity.count, 1)), 1, 8)
  const insertReference = Math.max(1, finite(reference.insertRef, 2))
  const insertCount = clamp(inserts.length || insertReference, 1, 12)
  const precision = normalizePrecision(rawOptions.precision)
  const precisionExtra = finite(coefficients.precision && coefficients.precision[precision], 0)
  const steel = api.getSteel(inserts.length && inserts[0].materialId ? inserts[0].materialId : 'P20')
  const machinability = Number(steel && steel.machinability)
  const rates = api.getRates(rawOptions.region)
  const machiningMode = text(rawOptions.machining).toLowerCase() === 'fast' ? 'fast' : 'standard'
  const fastFactor = finite(coefficients.machining && coefficients.machining.fast, 0.85)
  const trialShots = Math.max(0, Math.round(finite(rawOptions.trialShots, 200)))
  const conditions = {
    sliders: Boolean(design && Array.isArray(design.sliders) && design.sliders.length),
    texture: Boolean(rawOptions.texture && rawOptions.texture !== 'none'),
    'hot-runner': Boolean((design && design.gating && design.gating.hotRunner) || rawOptions.hotRunner === true)
  }
  return {
    api,
    template,
    reference,
    coefficients,
    product,
    moldBase,
    cavity,
    cavityCount,
    insertCount,
    insertRatio: insertCount / insertReference,
    sizeRatio: clamp(characteristic / sizeReference, 0.55, 2.8),
    precision,
    precisionExtra,
    fast: machiningMode === 'fast',
    fastFactor,
    trialShots,
    rates,
    steel,
    machinabilityExtra: Number.isFinite(machinability) ? Math.max(0, machinability - 1) : 0,
    conditions,
    warnings: []
  }
}

function stepApplicable(step, context) {
  if (!step.condition) return true
  return Boolean(context.conditions[step.condition])
}

function computeHours(step, context) {
  const sizeMul = clamp(1 + finite(step.sizeWeight) * (context.sizeRatio - 1), 0.35, 3.2)
  const cavityMul = clamp(1 + finite(step.cavityWeight) * (Math.sqrt(context.cavityCount) - 1), 0.5, 3.5)
  const insertMul = clamp(1 + finite(step.insertWeight) * (context.insertRatio - 1), 0.4, 3)
  const precisionMul = clamp(1 + finite(step.precisionWeight) * context.precisionExtra, 1, 2.2)
  const materialMul = clamp(1 + finite(step.materialWeight) * context.machinabilityExtra, 0.8, 1.8)
  let runHours = finite(step.baseRunHours) * sizeMul * cavityMul * insertMul * precisionMul * materialMul
  if (finite(step.shotWeight) > 0) {
    const baseShots = Math.max(0, finite(context.reference.trialShotRef, 200))
    const hoursPer100 = finite(context.coefficients.trialShots && context.coefficients.trialShots.hoursPer100Shots, 1.5)
    runHours += finite(step.shotWeight) * Math.max(0, context.trialShots - baseShots) / 100 * hoursPer100
  }
  let setupHours = finite(step.setupHours)
  if (context.fast) {
    setupHours *= 0.9
    runHours *= context.fastFactor
  }
  return { setupHours: round2(setupHours), runHours: round2(runHours) }
}

function computeDays(step, hours, context, shiftBoost) {
  const perDay = Math.max(1, finite(context.template.workingHoursPerDay, 8))
  const machines = Math.max(1, Math.round(finite(step.machines, 1)))
  const boost = Math.max(1, shiftBoost || 1)
  const hoursDays = Math.max(1, Math.ceil(hours / (perDay * machines * boost)))
  const waitDays = Math.max(0, finite(step.waitDays, 0))
  let days = Math.max(hoursDays, waitDays)
  const cap = Math.max(0, finite(step.maxDays, 0))
  if (cap > 0) days = Math.min(days, cap)
  return Math.max(1, Math.round(days))
}

function schedule(entries, context, shiftBoost) {
  const records = []
  const byId = new Map()
  for (const entry of entries) {
    const predecessors = (entry.step.predecessors || [])
      .map((id) => byId.get(text(id)))
      .filter(Boolean)
    const predecessorEnd = predecessors.length ? Math.max(...predecessors.map((record) => record.dayEnd)) : 0
    const dayStart = predecessorEnd + 1
    const dayEnd = dayStart + entry.days - 1
    const record = { ...entry, dayStart, dayEnd }
    records.push(record)
    byId.set(text(entry.step.id), record)
  }
  const leadTimeDays = records.length ? Math.max(...records.map((record) => record.dayEnd)) : 0
  return { records, leadTimeDays, byId }
}

function scaleSchedule(records, leadTimeDays, targetLeadDays) {
  const factor = targetLeadDays / Math.max(1, leadTimeDays)
  for (const record of records) {
    record.dayStart = Math.max(1, Math.round(record.dayStart * factor))
    record.dayEnd = Math.max(record.dayStart, Math.round(record.dayEnd * factor))
    record.days = Math.max(1, record.dayEnd - record.dayStart + 1)
  }
  const scaled = records.length ? Math.max(...records.map((record) => record.dayEnd)) : 0
  return Math.max(1, scaled)
}

/** 组装工序路线；工时与金额只依赖模板系数与区域费率，保证同一输入结果一致。 */
function buildRoute(records, context) {
  return records.map((record, index) => {
    const step = record.step
    const rate = hourRate(context.rates, step.rateKey)
    const hours = round2(record.setupHours + record.runHours)
    return {
      seq: index + 1,
      stage: text(step.stage),
      operation: text(step.operation),
      equipment: text(step.equipment),
      workshop: text(step.workshop),
      setupHours: record.setupHours,
      runHours: record.runHours,
      qty: 1,
      rateCnyPerHour: round2(rate),
      amountCny: round2(hours * rate),
      days: record.days,
      note: text(step.note)
    }
  })
}

function buildMilestones(records, template) {
  const byId = new Map(records.map((record) => [text(record.step.id), record]))
  const milestones = []
  for (const milestone of template.milestones || []) {
    const record = byId.get(text(milestone.stepId))
    if (!record) continue
    milestones.push({
      name: text(milestone.name),
      dayStart: record.dayEnd,
      dayEnd: record.dayEnd
    })
  }
  return milestones
}

function emptyProcess() {
  return {
    schema: SCHEMA,
    route: [],
    totalHours: 0,
    totalAmountCny: 0,
    leadTimeDays: 0,
    milestones: [],
    notes: ['缺少模具设计数据，未生成工艺路线；请先完成模具方案设计']
  }
}

/**
 * 由设计数据生成模具工艺。
 * 返回 { process, risks, warnings }；缺少设计数据时返回空路线并给出中文说明，不抛异常。
 */
export function buildProcess({ analysis, design, options, catalog } = {}) {
  const api = resolveCatalog(catalog)
  const warnings = []
  if (!design || typeof design !== 'object' || !design.moldBase) {
    warnings.push('缺少模具设计数据，未生成工艺路线')
    return { process: emptyProcess(), risks: [], warnings }
  }
  const context = buildContext({ analysis, design, options, catalog: api })
  const template = context.template
  const steps = Array.isArray(template.steps) ? template.steps : []
  if (!steps.length) {
    warnings.push('工艺规则数据缺失，未生成工艺路线')
    return { process: emptyProcess(), risks: [], warnings }
  }
  if (context.rates && context.rates.matched === false) {
    warnings.push('未知区域 ' + text(context.rates.requestedRegion) + '，已按 ' + context.rates.name + ' 费率估算')
  }
  if (context.steel && context.steel.matched === false) {
    warnings.push('未知镶件钢材，按 ' + context.steel.name + ' 估算加工工时')
  }

  const draft = []
  for (const step of steps) {
    if (!stepApplicable(step, context)) continue
    const hours = computeHours(step, context)
    draft.push({ step, ...hours, hours: round2(hours.setupHours + hours.runHours), days: computeDays(step, hours.setupHours + hours.runHours, context, 1) })
  }
  if (draft.length < 12) warnings.push('可用工序仅 ' + draft.length + ' 道，低于常规模具工艺工序数，请检查工艺模板')

  let scheduled = schedule(draft, context, 1)
  let leadTimeDays = scheduled.leadTimeDays
  let records = scheduled.records

  if (leadTimeDays > MAX_LEAD_DAYS) {
    let boost = 1
    let attempts = 0
    while (leadTimeDays > MAX_LEAD_DAYS && boost < MAX_SHIFT_BOOST && attempts < 12) {
      boost = Math.min(MAX_SHIFT_BOOST, boost + 0.25)
      attempts += 1
      scheduled = schedule(draft, context, boost)
      leadTimeDays = scheduled.leadTimeDays
      records = scheduled.records
    }
    if (leadTimeDays > MAX_LEAD_DAYS) {
      const theoretical = leadTimeDays
      const compressed = scaleSchedule(records, leadTimeDays, MAX_LEAD_DAYS)
      leadTimeDays = compressed
      warnings.push('理论排产 ' + theoretical + ' 个工作日，超出标准交期上限，已按两班制/外协分摊压缩到 ' + compressed + ' 天')
    } else {
      warnings.push('理论排产超出标准交期，已按两班制/增机台（×' + boost.toFixed(2) + '）压缩到 ' + leadTimeDays + ' 天')
    }
  }
  if (leadTimeDays < MIN_LEAD_DAYS) {
    const delta = MIN_LEAD_DAYS - leadTimeDays
    const last = records[records.length - 1]
    if (last) {
      last.days += delta
      last.dayEnd += delta
      leadTimeDays += delta
    }
    warnings.push('按最短 ' + MIN_LEAD_DAYS + ' 个工作日计划交期，末道工序追加 ' + delta + ' 天计划缓冲')
  }

  const route = buildRoute(records, context)
  const totalHours = round2(route.reduce((sum, item) => sum + item.setupHours + item.runHours, 0))
  const totalAmountCny = round2(route.reduce((sum, item) => sum + item.amountCny, 0))
  const milestones = buildMilestones(records, template)

  const notes = [
    '工时与费率口径：工序金额 =（准备工时 + 加工工时）× 区域费率（' + text(context.rates.name) + '；CNC ' + hourRate(context.rates, 'cncCnyPerHour') + ' 元/小时、EDM ' + hourRate(context.rates, 'edmCnyPerHour') + ' 元/小时、设计 ' + hourRate(context.rates, 'designCnyPerHour') + ' 元/小时）',
    '工时随产品尺寸、腔数、镶件数量、精度等级与钢材加工性缩放：本次 ' + context.cavityCount + ' 腔、' + context.insertCount + ' 件镶件、' + ({ standard: '普通级', precision: '精密级', high: '高精度' }[context.precision] || context.precision) + ' 精度',
    '交期按前置关系的关键路径累计，含模架采购与热处理外协等待，不含客户确认、节假日与模具运输',
    '本工艺金额只含加工与人工工时，材料、标准件、试模材料费、管理费、风险金、利润与税在报价中单列',
    '加急方式按工时 85% 估算，须以加班或增机台兑现'
  ]

  const risks = []
  if (leadTimeDays >= MAX_LEAD_DAYS) {
    risks.push({
      severity: 'high',
      code: 'lead-time-tight',
      title: '交期处于上限',
      detail: '按当前腔数、镶件数量与精度，关键路径已接近 ' + MAX_LEAD_DAYS + ' 个工作日标准交期上限',
      suggestion: '提前锁定模架与热处理外协档期，或拆分试模与交付节点'
    })
  }
  if (context.conditions['hot-runner'] && leadTimeDays < 32) {
    risks.push({
      severity: 'medium',
      code: 'hot-runner-lead',
      title: '热流道采购周期未单列',
      detail: '热流道系统通常需 10–15 天采购与调试周期，当前交期未单独增加等待',
      suggestion: '在方案确认后立即下单热流道，并与装配节点对齐'
    })
  }

  const process = {
    schema: SCHEMA,
    route,
    totalHours,
    totalAmountCny,
    leadTimeDays,
    milestones,
    notes
  }
  return { process, risks, warnings }
}
