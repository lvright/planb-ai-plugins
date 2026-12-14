/**
 * 五金模具制造工艺：把设计参数展开成工序路线、工时、金额、交期与里程碑。
 *
 * 工序模板与费率优先取目录数据（data/processes.json、data/rates.json），目录缺项时按内置
 * 经验模板兜底并写 warnings。工时只由设计尺寸、孔数、工位数、精度、材料与试模轮次确定性缩放，
 * 不使用随机数；交期由总工时、并行系数与关键路径推导。
 */

const SCHEMA = 'planb-hardware-mold/process/v1'
const MIN_LEAD_DAYS = 5
const HOURS_PER_DAY = 8

const FALLBACK_TEMPLATE = {
  workingHoursPerDay: 8,
  calendar: { weekdaysPerWeek: 6, note: '按每周 6 个工作日排产' },
  reference: { areaRefMm2: 20000, holeRef: 4, stationRef: 1, trialRef: 200 },
  coefficients: {
    precision: { standard: 0, precision: 0.15, high: 0.35 },
    machining: { standard: 1, fast: 0.85 },
    dieType: { single: 0.9, compound: 1, progressive: 1.25 },
    parallel: { factor: 0.55, minDays: 5 },
  },
  steps: [
    { id: 'design-dfm', stage: '设计', name: 'DFM 评审与冲压工艺分析', equipment: '工作站', workshop: '工程部', setupHours: 0, runHours: 4, rateKey: 'designCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.3, plateWeight: 0, holeWeight: 0.2, stationWeight: 0.2, precisionWeight: 0.1, materialWeight: 0.2, predecessors: [] },
    { id: 'design-structure', stage: '设计', name: '模具结构 3D 设计（模架/排样/凸凹模）', equipment: '三维 CAD', workshop: '工程部', setupHours: 0, runHours: 12, rateKey: 'designCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.6, plateWeight: 0.3, holeWeight: 0.2, stationWeight: 0.5, precisionWeight: 0.2, materialWeight: 0.1, predecessors: ['design-dfm'] },
    { id: 'design-drafting', stage: '设计', name: '2D 图纸与 BOM 输出', equipment: 'CAD 出图', workshop: '工程部', setupHours: 0, runHours: 8, rateKey: 'designCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.3, plateWeight: 0.2, holeWeight: 0.2, stationWeight: 0.2, precisionWeight: 0.1, materialWeight: 0, predecessors: ['design-structure'] },
    { id: 'material-prepare', stage: '备料', name: '备料（模架采购/钢料下料/六面粗铣）', equipment: '锯床 / 平面铣', workshop: '备料车间', setupHours: 1, runHours: 6, rateKey: 'millCnyPerHour', machines: 1, waitDays: 3, sizeWeight: 0.3, plateWeight: 0.8, holeWeight: 0, stationWeight: 0, precisionWeight: 0, materialWeight: 0.5, predecessors: ['design-structure'] },
    { id: 'machining-rough', stage: '加工', name: '粗加工（CNC 铣削/钻孔/开框）', equipment: 'CNC 加工中心', workshop: '机加工车间', setupHours: 2, runHours: 14, rateKey: 'cncCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.5, plateWeight: 0.6, holeWeight: 0.3, stationWeight: 0.3, precisionWeight: 0, materialWeight: 0.6, predecessors: ['material-prepare', 'design-drafting'] },
    { id: 'heat-treatment', stage: '热处理', name: '工作件淬火+回火（外协装炉与校直）', equipment: '外协热处理炉', workshop: '外协热处理', setupHours: 0, runHours: 2, rateKey: 'fitterCnyPerHour', machines: 1, waitDays: 3, sizeWeight: 0, plateWeight: 0.3, holeWeight: 0, stationWeight: 0, precisionWeight: 0, materialWeight: 0.3, predecessors: ['machining-rough'] },
    { id: 'machining-grind', stage: '加工', name: '平面磨与成形磨', equipment: '平面磨床', workshop: '机加工车间', setupHours: 1, runHours: 10, rateKey: 'grinderCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.4, plateWeight: 0.5, holeWeight: 0, stationWeight: 0, precisionWeight: 0.5, materialWeight: 0, predecessors: ['heat-treatment'] },
    { id: 'machining-wirecut', stage: '加工', name: '慢走丝线割凸模/凹模刃口与镶块', equipment: '慢走丝线切割', workshop: '机加工车间', setupHours: 1, runHours: 8, rateKey: 'wireCutCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.3, plateWeight: 0, holeWeight: 0.3, stationWeight: 0.3, precisionWeight: 0.4, materialWeight: 0, predecessors: ['heat-treatment'] },
    { id: 'machining-edm', stage: '加工', name: '电火花清角与异形孔', equipment: '电火花', workshop: '机加工车间', setupHours: 1, runHours: 6, rateKey: 'edmCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.2, plateWeight: 0, holeWeight: 0.2, stationWeight: 0.2, precisionWeight: 0.3, materialWeight: 0, predecessors: ['machining-wirecut'], condition: 'edm' },
    { id: 'assembly-guide', stage: '装配', name: '装配（导柱导套/模板配作/卸料结构）', equipment: '装配钳工台', workshop: '装配车间', setupHours: 1, runHours: 10, rateKey: 'fitterCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0, plateWeight: 0.4, holeWeight: 0.2, stationWeight: 0.2, precisionWeight: 0, materialWeight: 0, predecessors: ['machining-grind', 'machining-wirecut'] },
    { id: 'assembly-final', stage: '装配', name: '总装、配模与试压', equipment: '装配钳工台/压力机', workshop: '装配车间', setupHours: 1, runHours: 12, rateKey: 'fitterCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.3, plateWeight: 0.3, holeWeight: 0, stationWeight: 0.3, precisionWeight: 0.2, materialWeight: 0, predecessors: ['assembly-guide', 'machining-edm'] },
    { id: 'tryout-t1', stage: '试模', name: 'T1 试模（压力机）', equipment: '试模压力机', workshop: '试模车间', setupHours: 1, runHours: 6, rateKey: 'tryoutCnyPerHour', machines: 1, waitDays: 1, sizeWeight: 0.2, plateWeight: 0, holeWeight: 0, stationWeight: 0.3, precisionWeight: 0, materialWeight: 0, predecessors: ['assembly-final'] },
    { id: 'tryout-modify', stage: '试模', name: '修模与工艺参数调整', equipment: '钳工台/磨床', workshop: '试模车间', setupHours: 0, runHours: 5, rateKey: 'fitterCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.2, plateWeight: 0.2, holeWeight: 0, stationWeight: 0, precisionWeight: 0.3, materialWeight: 0, predecessors: ['tryout-t1'] },
    { id: 'inspect-accept', stage: '检验', name: '终检、资料与包装', equipment: '三次元/量具', workshop: '质检部', setupHours: 0, runHours: 4, rateKey: 'inspectionCnyPerHour', machines: 1, waitDays: 0, sizeWeight: 0.2, plateWeight: 0.2, holeWeight: 0, stationWeight: 0, precisionWeight: 0.2, materialWeight: 0, predecessors: ['tryout-modify'] },
  ],
  milestones: [
    { name: '设计冻结', stepId: 'design-drafting' },
    { name: '模架与钢料到厂', stepId: 'material-prepare' },
    { name: '粗加工完成', stepId: 'machining-rough' },
    { name: '热处理回厂', stepId: 'heat-treatment' },
    { name: '精加工完成', stepId: 'machining-wirecut' },
    { name: '装配完成', stepId: 'assembly-final' },
    { name: 'T1 试模', stepId: 'tryout-t1' },
    { name: '验收交付', stepId: 'inspect-accept' },
  ],
  tryout: { firstRunHours: 6, extraRunHours: 3 },
}

const FALLBACK_REGIONS = [
  { id: 'shenzhen', name: '深圳', laborCnyPerHour: 110, machines: { designCnyPerHour: 140, cncCnyPerHour: 100, millCnyPerHour: 85, grinderCnyPerHour: 75, wireCutCnyPerHour: 80, edmCnyPerHour: 90, drillCnyPerHour: 65, fitterCnyPerHour: 100, tryoutCnyPerHour: 230, inspectionCnyPerHour: 95, heatTreatmentCnyPerKg: 16 }, overheadPct: 12, profitPct: 18, taxPct: 13, riskPct: 4 },
  { id: 'dongguan', name: '东莞', laborCnyPerHour: 100, machines: { designCnyPerHour: 128, cncCnyPerHour: 92, millCnyPerHour: 78, grinderCnyPerHour: 68, wireCutCnyPerHour: 74, edmCnyPerHour: 82, drillCnyPerHour: 58, fitterCnyPerHour: 92, tryoutCnyPerHour: 212, inspectionCnyPerHour: 88, heatTreatmentCnyPerKg: 15 }, overheadPct: 11, profitPct: 17, taxPct: 13, riskPct: 4 },
  { id: 'suzhou', name: '苏州', laborCnyPerHour: 106, machines: { designCnyPerHour: 136, cncCnyPerHour: 98, millCnyPerHour: 82, grinderCnyPerHour: 72, wireCutCnyPerHour: 78, edmCnyPerHour: 86, drillCnyPerHour: 62, fitterCnyPerHour: 96, tryoutCnyPerHour: 222, inspectionCnyPerHour: 92, heatTreatmentCnyPerKg: 15 }, overheadPct: 12, profitPct: 18, taxPct: 13, riskPct: 4 },
  { id: 'ningbo', name: '宁波', laborCnyPerHour: 96, machines: { designCnyPerHour: 124, cncCnyPerHour: 90, millCnyPerHour: 76, grinderCnyPerHour: 66, wireCutCnyPerHour: 72, edmCnyPerHour: 80, drillCnyPerHour: 56, fitterCnyPerHour: 88, tryoutCnyPerHour: 206, inspectionCnyPerHour: 86, heatTreatmentCnyPerKg: 14 }, overheadPct: 11, profitPct: 16, taxPct: 13, riskPct: 4 },
  { id: 'qingdao', name: '青岛', laborCnyPerHour: 90, machines: { designCnyPerHour: 116, cncCnyPerHour: 84, millCnyPerHour: 70, grinderCnyPerHour: 62, wireCutCnyPerHour: 68, edmCnyPerHour: 76, drillCnyPerHour: 52, fitterCnyPerHour: 82, tryoutCnyPerHour: 196, inspectionCnyPerHour: 80, heatTreatmentCnyPerKg: 13 }, overheadPct: 10, profitPct: 15, taxPct: 13, riskPct: 4 },
  { id: 'chengdu', name: '成都', laborCnyPerHour: 88, machines: { designCnyPerHour: 112, cncCnyPerHour: 82, millCnyPerHour: 68, grinderCnyPerHour: 60, wireCutCnyPerHour: 66, edmCnyPerHour: 74, drillCnyPerHour: 50, fitterCnyPerHour: 80, tryoutCnyPerHour: 190, inspectionCnyPerHour: 78, heatTreatmentCnyPerKg: 13 }, overheadPct: 10, profitPct: 15, taxPct: 13, riskPct: 4.5 },
  { id: 'chongqing', name: '重庆', laborCnyPerHour: 88, machines: { designCnyPerHour: 112, cncCnyPerHour: 82, millCnyPerHour: 68, grinderCnyPerHour: 60, wireCutCnyPerHour: 66, edmCnyPerHour: 74, drillCnyPerHour: 50, fitterCnyPerHour: 80, tryoutCnyPerHour: 190, inspectionCnyPerHour: 78, heatTreatmentCnyPerKg: 13 }, overheadPct: 10, profitPct: 15, taxPct: 13, riskPct: 4.5 },
  { id: 'other', name: '其他地区', laborCnyPerHour: 98, machines: { designCnyPerHour: 126, cncCnyPerHour: 92, millCnyPerHour: 76, grinderCnyPerHour: 68, wireCutCnyPerHour: 74, edmCnyPerHour: 82, drillCnyPerHour: 58, fitterCnyPerHour: 90, tryoutCnyPerHour: 210, inspectionCnyPerHour: 86, heatTreatmentCnyPerKg: 14 }, overheadPct: 11, profitPct: 16, taxPct: 13, riskPct: 4.5 },
]

function finite(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : (fallback === undefined ? 0 : fallback)
}

function round2(value) {
  return Math.round(finite(value) * 100) / 100
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function text(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function uniqueWarnings(list) {
  const seen = new Set()
  const out = []
  for (const item of Array.isArray(list) ? list : []) {
    const value = text(item)
    if (!value || seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out
}

function fallbackApi() {
  return {
    fallback: true,
    getProcessTemplate() {
      return FALLBACK_TEMPLATE
    },
    getRates(region) {
      const key = text(region).toLowerCase()
      const found = FALLBACK_REGIONS.find((item) => item.id === key)
      if (found) return { ...found, requestedRegion: text(region) }
      return { ...FALLBACK_REGIONS[FALLBACK_REGIONS.length - 1], requestedRegion: text(region), matched: false }
    },
    getStampRules() {
      return { tryout: { firstRunHours: 6, extraRunHours: 3 } }
    },
  }
}

function resolveCatalog(catalog) {
  if (catalog && typeof catalog === 'object' && typeof catalog.getProcessTemplate === 'function') return catalog
  if (catalog && typeof catalog === 'object' && (typeof catalog.getRates === 'function' || typeof catalog.loadCatalog === 'function')) return catalog
  return fallbackApi()
}

function getTemplate(api) {
  let template = null
  try {
    template = typeof api.getProcessTemplate === 'function' ? api.getProcessTemplate() : null
  } catch (error) {
    template = null
  }
  if (!template || typeof template !== 'object' || !Array.isArray(template.steps) || template.steps.length === 0) return FALLBACK_TEMPLATE
  return template
}

function getRates(api, region) {
  let rates = null
  try {
    rates = typeof api.getRates === 'function' ? api.getRates(region) : null
  } catch (error) {
    rates = null
  }
  if (!rates || typeof rates !== 'object') return { ...FALLBACK_REGIONS[FALLBACK_REGIONS.length - 1], matched: false, requestedRegion: text(region) }
  return rates
}

function getRules(api) {
  try {
    const rules = typeof api.getStampRules === 'function' ? api.getStampRules() : null
    return rules && typeof rules === 'object' ? rules : {}
  } catch (error) {
    return {}
  }
}

function hourRate(rates, key) {
  const machines = rates && rates.machines && typeof rates.machines === 'object' ? rates.machines : {}
  const direct = Number(machines[key])
  if (Number.isFinite(direct) && direct > 0) return direct
  const flat = Number(rates && rates[key])
  if (Number.isFinite(flat) && flat > 0) return flat
  const labor = Number(rates && rates.laborCnyPerHour)
  return Number.isFinite(labor) && labor > 0 ? labor : 100
}

function needsEdm({ design, options }) {
  const precision = text(options.precision)
  const thickness = finite(design.part && design.part.thicknessMm, 0)
  const stations = finite(design.dieType && design.dieType.stationCount, 1)
  const openings = finite(design.part && (design.part.openingCount || design.part.holeCount), 0)
  const forming = text(design.dieType && design.dieType.id) === 'draw-die'
  // 成形模的拉深凹模/凸模型面与修边刃口通常需要线割/电火花清角
  if (forming) return true
  const profilePunches = Array.isArray(design.punches) ? design.punches.filter((punch) => text(punch.kind) === 'profile').length : 0
  // 异形开口的 profile 冲头/凹模镶块需要电火花清角与研配
  return precision !== 'standard' || thickness > 2 || stations >= 4 || openings >= 6 || profilePunches > 0
}

function buildContext({ analysis, design, options, api, warnings }) {
  const template = getTemplate(api)
  const rates = getRates(api, options.region)
  const rules = getRules(api)
  const reference = template.reference && typeof template.reference === 'object' ? template.reference : FALLBACK_TEMPLATE.reference
  const coefficients = template.coefficients && typeof template.coefficients === 'object' ? template.coefficients : FALLBACK_TEMPLATE.coefficients
  const part = design.part && typeof design.part === 'object' ? design.part : {}
  const dieBase = design.dieBase && typeof design.dieBase === 'object' ? design.dieBase : {}
  const strip = design.strip && typeof design.strip === 'object' ? design.strip : {}
  const plates = Array.isArray(design.plates) ? design.plates : []
  const punches = Array.isArray(design.punches) ? design.punches : []
  const standardParts = Array.isArray(design.standardParts) ? design.standardParts : []
  const force = design.force && typeof design.force === 'object' ? design.force : {}
  const areaRef = Math.max(1, finite(reference.areaRefMm2, 20000))
  const holeRef = Math.max(1, finite(reference.holeRef, 4))
  const stationRef = Math.max(1, finite(reference.stationRef, 1))
  const flatArea = Math.max(1, finite(part.flatAreaMm2, 20000))
  const stationCount = Math.max(1, finite(design.dieType && design.dieType.stationCount, 1))
  const profilePunches = punches.filter((punch) => text(punch.kind) === 'profile')
  const circleCount = Math.max(0, finite(part.circleCount, finite(part.holeCount, 0)))
  const openingCount = Math.max(0, finite(part.openingCount, circleCount))
  const profileCount = Math.max(profilePunches.length, finite(part.profileCount, Math.max(0, openingCount - circleCount)))
  const holeCount = openingCount
  // 异形冲头线割/电火花/研配工时高于圆孔，按 1.8 倍权重计入孔数缩放；无 profile 时与旧口径一致
  const weightedOpenings = circleCount + profileCount * 1.8
  // 模座随标准模架采购，不参与自制加工工时缩放，避免把外购件重量算进机加工
  const workingPlates = plates.filter((plate) => finite(plate.priceCny, 0) > 0)
  const plateWeightKg = round2(workingPlates.reduce((sum, plate) => sum + finite(plate.weightKg, 0), 0))
  const punchWeightKg = round2(punches.reduce((sum, punch) => {
    const explicitWeight = finite(punch.weightKg, 0)
    if (explicitWeight > 0) return sum + explicitWeight
    const diameter = finite(punch.diameterMm, 0)
    const length = finite(punch.lengthMm, 0)
    const quantity = Math.max(1, finite(punch.quantity, 1))
    if (diameter > 0) return sum + Math.PI * diameter * diameter / 4 * length * 0.00000785 * quantity
    if (text(punch.kind) === 'profile') {
      const width = finite(punch.widthMm, 0)
      const height = finite(punch.heightMm, 0)
      if (width > 0 && height > 0) return sum + width * height * Math.max(10, length) * 0.00000785 * 0.65 * quantity
    }
    return sum + 0.3 * quantity
  }, 0))
  const material = design.material && typeof design.material === 'object' ? design.material : {}
  const precisionKey = text(options.precision) && coefficients.precision && coefficients.precision[text(options.precision)] !== undefined ? text(options.precision) : 'standard'
  const areaRatio = clamp(Math.sqrt(flatArea / areaRef), 0.6, 1.8)
  const holeRatio = clamp(weightedOpenings / holeRef, 0.25, 6)
  const stationRatio = clamp(stationCount / stationRef, 0.5, 8)
  const plateRatio = clamp((plateWeightKg + punchWeightKg) / 100, 0.35, 2.5)
  const materialRatio = clamp(finite(material.shearStrengthMPa, 200) / 200, 0.7, 2)
  const precisionExtra = finite(coefficients.precision && coefficients.precision[precisionKey], 0)
  const dieTypeId = text(design.dieType && design.dieType.id) || 'compound'
  // 成形模多一道拉深/压边调试，工时按 1.35 系数；目录没有 draw-die 档时不再静默按 1.0
  const dieTypeDefault = dieTypeId === 'draw-die' ? 1.35 : 1
  const dieTypeFactor = clamp(finite(coefficients.dieType && coefficients.dieType[dieTypeId], dieTypeDefault), 0.7, 2)
  const fast = text(options.machining) === 'fast'
  const machiningFactor = clamp(finite(coefficients.machining && coefficients.machining[fast ? 'fast' : 'standard'], 1), 0.6, 1.2)
  const parallel = coefficients.parallel && typeof coefficients.parallel === 'object' ? coefficients.parallel : { factor: 0.55, minDays: 5 }
  const tryout = template.tryout && typeof template.tryout === 'object' ? template.tryout : (rules.tryout && typeof rules.tryout === 'object' ? rules.tryout : FALLBACK_TEMPLATE.tryout)
  const tryoutRuns = clamp(Math.round(finite(options.tryoutRuns, 2)), 0, 10)
  const conditions = { edm: needsEdm({ design, options }) }
  return {
    analysis,
    template,
    rates,
    rules,
    reference,
    coefficients,
    part,
    dieBase,
    strip,
    force,
    plates,
    punches,
    standardParts,
    plateWeightKg,
    punchWeightKg,
    workingWeightKg: round2(plates.filter((plate) => ['die-plate', 'stripper-plate', 'punch-holder', 'side-cutter', 'blank-holder', 'ejector-plate'].includes(text(plate.role))).reduce((sum, plate) => sum + finite(plate.weightKg, 0), 0) + punchWeightKg),
    peakForceKn: finite(force.totalKn, 0),
    stationCount,
    holeCount,
    openingCount,
    circleCount,
    profileCount,
    profilePunches,
    weightedOpenings,
    precisionKey,
    precisionExtra,
    areaRatio,
    holeRatio,
    stationRatio,
    plateRatio,
    materialRatio,
    dieTypeId,
    dieTypeFactor,
    fast,
    machiningFactor,
    parallel,
    tryout,
    tryoutRuns,
    conditions,
    workingHoursPerDay: Math.max(1, finite(template.workingHoursPerDay, 8)),
  }
}

function stepApplicable(step, context) {
  const condition = text(step.condition)
  if (!condition) return true
  return Boolean(context.conditions[condition])
}

function computeHours(step, context) {
  const scale = 1
    + finite(step.sizeWeight, 0) * (context.areaRatio - 1)
    + finite(step.plateWeight, 0) * (context.plateRatio - 1)
    + finite(step.holeWeight, 0) * (context.holeRatio - 1)
    + finite(step.stationWeight, 0) * (context.stationRatio - 1)
    + finite(step.precisionWeight, 0) * context.precisionExtra
    + finite(step.materialWeight, 0) * (context.materialRatio - 1)
  let runHours = finite(step.runHours, 0) * clamp(scale, 0.3, 3.5) * context.dieTypeFactor * context.machiningFactor
  const setupHours = finite(step.setupHours, 0) * (context.fast ? 0.9 : 1)
  if (context.tryoutRuns > 1) {
    const extra = finite(context.tryout && context.tryout.extraRunHours, 3)
    if (text(step.id) === 'tryout-t1') runHours += extra * (context.tryoutRuns - 1) * 0.6
    if (text(step.id) === 'tryout-modify') runHours += extra * (context.tryoutRuns - 1) * 0.5
  }
  return { setupHours: round2(setupHours), runHours: round2(runHours) }
}

function scheduleSteps(entries, context) {
  const byId = new Map()
  const records = []
  const perDay = context.workingHoursPerDay
  for (const entry of entries) {
    const predecessors = (Array.isArray(entry.step.predecessors) ? entry.step.predecessors : [])
      .map((id) => byId.get(text(id)))
      .filter(Boolean)
    const startDay = predecessors.length ? Math.max(...predecessors.map((record) => record.dayEnd)) + 1 : 1
    const machines = Math.max(1, Math.round(finite(entry.step.machines, 1)))
    const activeDays = Math.max(1, Math.ceil(entry.hours / (perDay * machines)))
    const waitDays = Math.max(0, Math.ceil(finite(entry.step.waitDays, 0)))
    const duration = Math.max(activeDays, waitDays)
    const record = { ...entry, startDay, dayEnd: startDay + duration - 1, duration, machines }
    records.push(record)
    byId.set(text(entry.step.id), record)
  }
  const lead = records.length ? Math.max(...records.map((record) => record.dayEnd)) : 0
  return { records, byId, lead }
}

function buildMilestones(records, template, scale) {
  const byId = new Map(records.map((record) => [text(record.step.id), record]))
  const milestones = []
  for (const milestone of Array.isArray(template.milestones) ? template.milestones : []) {
    const record = byId.get(text(milestone.stepId))
    if (!record) continue
    milestones.push({
      id: text(milestone.id) || text(milestone.stepId),
      name: text(milestone.name) || text(milestone.stepId),
      stepId: text(milestone.stepId),
      day: Math.max(1, Math.round(record.dayEnd * scale)),
    })
  }
  return milestones
}

function emptyProcess(notes) {
  return {
    schema: SCHEMA,
    workingHoursPerDay: HOURS_PER_DAY,
    route: [],
    totalHours: 0,
    totalAmountCny: 0,
    leadTimeDays: 0,
    milestones: [],
    notes: notes || ['缺少设计数据，未生成工艺路线；请先完成模具方案设计'],
  }
}

export function buildProcess({ analysis, design, options, catalog } = {}) {
  const warnings = []
  const risks = []
  if (!design || typeof design !== 'object' || !design.dieType || !design.part) {
    warnings.push('缺少设计数据（design.dieType/design.part），未生成工艺路线')
    return { process: emptyProcess(), risks, warnings }
  }
  const api = resolveCatalog(catalog)
  if (api.fallback) warnings.push('工序模板/费率目录不可用，已按内置经验模板与参考费率估算')
  const context = buildContext({ analysis, design, options, api, warnings })
  if (context.rates.matched === false) warnings.push('未知地区 ' + text(context.rates.requestedRegion) + '，已按 ' + text(context.rates.name) + ' 费率估算')
  if (!Array.isArray(context.template.steps) || context.template.steps.length === 0) {
    warnings.push('工艺模板为空，未生成工艺路线')
    return { process: emptyProcess(), risks, warnings }
  }
  const entries = []
  for (const step of context.template.steps) {
    if (!stepApplicable(step, context)) continue
    const hours = computeHours(step, context)
    const total = round2(hours.setupHours + hours.runHours)
    entries.push({ step, hours: total, setupHours: hours.setupHours, runHours: hours.runHours })
  }
  if (entries.length < 9) warnings.push('可用工序仅 ' + entries.length + ' 道，低于契约要求的 9 道工序，请检查工艺模板')
  if (entries.length === 0) return { process: emptyProcess(), risks, warnings }

  const scheduled = scheduleSteps(entries, context)
  const hourDays = scheduled.records.reduce((sum, record) => sum + record.hours, 0) / context.workingHoursPerDay
  const parallelFactor = clamp(finite(context.parallel.factor, 0.55), 0.2, 1.2)
  const minDays = Math.max(MIN_LEAD_DAYS, Math.round(finite(context.parallel.minDays, 5)))
  const formulaDays = Math.ceil(hourDays * parallelFactor)
  // 规则交期按并行系数折算，但不短于关键路径的并行压缩估计，避免交期承诺低于工序实际串行时间
  const pathDays = Math.ceil(scheduled.lead * 0.7)
  let leadTimeDays = Math.max(minDays, formulaDays, pathDays)
  if (context.fast) leadTimeDays = Math.max(minDays, Math.ceil(leadTimeDays / 1.15))
  if (pathDays > formulaDays) warnings.push('工序存在串行等待（模架采购/热处理外协/试模），交期按关键路径 ' + pathDays + ' 天与并行折算 ' + formulaDays + ' 天取大，实际需以排产确认')
  const scale = scheduled.lead > 0 ? leadTimeDays / scheduled.lead : 1

  const route = scheduled.records.map((record, index) => {
    const step = record.step
    const rate = round2(hourRate(context.rates, text(step.rateKey)))
    const hours = round2(record.hours)
    return {
      seq: index + 1,
      id: text(step.id) || 'step-' + (index + 1),
      stage: text(step.stage),
      name: text(step.name),
      workshop: text(step.workshop),
      equipment: text(step.equipment),
      setupHours: round2(record.setupHours),
      runHours: round2(record.runHours),
      hours,
      rateCnyPerHour: rate,
      amountCny: round2(hours * rate),
      days: Math.max(1, Math.round(record.duration * scale)),
      note: text(step.note),
    }
  })
  const totalHours = round2(route.reduce((sum, item) => sum + item.hours, 0))
  const totalAmountCny = round2(route.reduce((sum, item) => sum + item.amountCny, 0))
  const milestones = buildMilestones(scheduled.records, context.template, scale)

  const notes = [
    '工时 = 准备工时 + 加工工时 × 尺寸/板重/孔数/工位/精度/材料缩放系数 × 模具类型系数；加急模式按 85% 工时估算',
    ...(context.dieTypeId === 'draw-die' ? ['成形模（拉深）：design.processPlan 的落料→拉深→修边→冲孔已按两工位拆分；本工艺路线用通用模具工序模板估算工时，拉深与压边调试含在装配/试模工时，未做拉深仿真或回弹补偿'] : []),
    '本件展开开口 ' + context.openingCount + ' 个（圆孔 ' + context.circleCount + '、异形 ' + context.profileCount + '）：异形 profile 冲头按 ×1.8 权重计入孔数缩放，线割/电火花与研配工时已反映在加工与装配工序',
    '工序金额 = 工时 × 区域费率（' + text(context.rates.name) + '；设计 ' + hourRate(context.rates, 'designCnyPerHour') + ' 元/时、CNC ' + hourRate(context.rates, 'cncCnyPerHour') + ' 元/时、线割 ' + hourRate(context.rates, 'wireCutCnyPerHour') + ' 元/时、装配 ' + hourRate(context.rates, 'fitterCnyPerHour') + ' 元/时）',
    '交期 = 总工时 / ' + context.workingHoursPerDay + ' 小时 × 并行系数 ' + round2(parallelFactor) + '，且不少于 ' + minDays + ' 个工作日；' + (context.fast ? '加急模式已按切换班次压缩，需以加班或外协兑现' : '常规模式按每周 6 个工作日排产'),
    '热处理工时只含装炉、校直与硬度抽检；外协热处理费按工作件重量 × 元/kg 在报价模块单列，避免重复计价',
    '试模工时按 ' + context.tryoutRuns + ' 轮试模估算（每轮含上机与调整），试模材料费在报价模块单列',
    '工时模板：' + (context.template.steps.length) + ' 道工序模板' + (context.template.schema ? '（' + text(context.template.schema) + '）' : '') + '；未含客户确认、模具运输与节假日',
    '本工艺为规则估算，不是经审签工艺卡；实际以工厂排产与设备能力为准',
  ]
  const process = {
    schema: SCHEMA,
    workingHoursPerDay: context.workingHoursPerDay,
    route,
    totalHours,
    totalAmountCny,
    leadTimeDays,
    milestones,
    notes,
  }

  if (leadTimeDays >= 25) {
    risks.push({ severity: 'medium', code: 'lead-time-tight', title: '交期偏紧', detail: '按当前工时与并行系数，交期 ' + leadTimeDays + ' 个工作日，压缩空间有限', suggestion: '提前锁定模架与热处理外协档期，或拆分试模与交付节点' })
  }
  if (context.tryoutRuns >= 3) {
    risks.push({ severity: 'medium', code: 'tryout-many', title: '试模轮次较多', detail: '按 ' + context.tryoutRuns + ' 轮试模估算，修模与上机占用增加', suggestion: '试模前完成回弹与间隙评审，控制试模轮次' })
  }
  if (context.precisionKey === 'high') {
    risks.push({ severity: 'medium', code: 'precision-high', title: '高精度加工要求', detail: '精度等级 high，需要磨床、慢走丝与三次元检测配合', suggestion: '确认检测能力与恒温条件，关键尺寸给出公差带' })
  }
  if (context.fast) {
    risks.push({ severity: 'medium', code: 'expedite', title: '加急排产', detail: '加急模式压缩工时到 85%，需要加班或外协支持', suggestion: '确认加班产能与加急费用，避免交期承诺无法兑现' })
  }
  if (!context.conditions.edm) {
    notes.push('本次凭经验规则判断电火花工序可省略（普通精度、薄板、低工位数）；若刃口清角或异形孔需要，需补加工时')
  }
  return { process, risks, warnings: uniqueWarnings(warnings) }
}
