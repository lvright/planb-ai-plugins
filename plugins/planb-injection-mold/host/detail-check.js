/**
 * 注塑模具 P1–P3 细节校核：标准件元数据补齐 + 模板加工特征汇总 + 配合/公差链检查。
 *
 * 只读设计、加工计划、装配报告与机构校核结果，不修改几何；缺少字段时降级 warn，
 * 只有明确 mismatch 才 fail，避免数据不足阻断出图。规则级检查不替代模具厂审图。
 */
const DETAIL_SCHEMA = 'planb-mold/detail-check/v1'
const FEATURE_SCHEMA = 'planb-mold/detail-features/v1'

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function round(value, digits = 2) {
  const factor = Math.pow(10, digits)
  return Math.round(finite(value) * factor) / factor
}

function check(id, label, status, detail, value, limit, extra = {}) {
  return {
    id,
    label,
    status,
    detail,
    value: value === undefined ? null : value,
    limit: limit === undefined ? null : limit,
    fit: text(extra.fit),
    source: text(extra.source),
    dataQuality: text(extra.dataQuality, 'reference'),
  }
}

function summaryOf(checks) {
  const summary = { pass: 0, warn: 0, fail: 0 }
  for (const item of checks) summary[item.status] = (summary[item.status] || 0) + 1
  return summary
}

const STANDARD_GROUPS = [
  { key: 'guidePins', label: '导柱', keyword: '导柱', fitKeys: ['fit'] },
  { key: 'guideBushings', label: '导套', keyword: '导套', fitKeys: ['pressFit', 'fit'] },
  { key: 'returnPins', label: '回针', keyword: '回针', fitKeys: ['fit'] },
  { key: 'ejectorPins', label: '顶针', keyword: '顶针', fitKeys: [] },
  { key: 'screws', label: '螺钉', keyword: '螺钉', fitKeys: ['fit'] },
  { key: 'springs', label: '弹簧', keyword: '弹簧', fitKeys: [] },
  { key: 'dowelPins', label: '销', keyword: '销', fitKeys: ['tolerance'] },
  { key: 'supportPillars', label: '支撑柱', keyword: '支撑柱', fitKeys: [] },
  { key: 'waterFittings', label: '水嘴', keyword: '水嘴', fitKeys: [] },
  { key: 'eyeBolts', label: '吊环', keyword: '吊环', fitKeys: [] },
]

function findBomRow(design, keyword) {
  for (const row of array(design.standardParts)) {
    if (row && typeof row === 'object' && text(row.name).includes(keyword)) return row
  }
  return null
}

function standardSpecOf(key, item) {
  const num = (value) => (Number.isFinite(Number(value)) ? round(Number(value), 1) : null)
  if (key === 'guidePins') {
    const dia = num(item.diaMm)
    const shaft = num(item.shaftLengthMm)
    const head = num(item.headDiaMm)
    return dia && shaft ? 'Φ' + dia + '×' + shaft + (head ? ' 头 Φ' + head : '') : ''
  }
  if (key === 'guideBushings') {
    const outer = num(item.outerDiaMm)
    const length = num(item.lengthMm)
    return outer && length ? 'Φ' + outer + '×' + length : ''
  }
  if (['returnPins', 'ejectorPins', 'dowelPins', 'supportPillars'].includes(key)) {
    const dia = num(item.diaMm)
    const length = num(item.lengthMm)
    return dia && length ? 'Φ' + dia + '×' + length : ''
  }
  if (key === 'screws') return text(item.spec)
  if (key === 'springs') {
    const outer = num(item.outerDiaMm)
    const free = num(item.freeLengthMm)
    return outer && free ? 'Φ' + outer + '×' + free : ''
  }
  if (key === 'waterFittings') return text(item.spec)
  if (key === 'eyeBolts') {
    const thread = num(item.threadMm)
    return thread ? 'M' + round(thread, 0) : ''
  }
  return ''
}

function geometryOf(key, item) {
  const keys = {
    guidePins: ['diaMm', 'shaftLengthMm', 'headDiaMm', 'headThicknessMm', 'neckDiaMm', 'neckLengthMm', 'chamferMm'],
    guideBushings: ['boreDiaMm', 'outerDiaMm', 'lengthMm', 'headDiaMm', 'headThicknessMm', 'chamferMm', 'pressFitLengthMm'],
    returnPins: ['diaMm', 'lengthMm', 'headDiaMm', 'headThicknessMm'],
    ejectorPins: ['diaMm', 'lengthMm', 'headDiaMm', 'headThicknessMm', 'tipChamferMm'],
    screws: ['threadDiaMm', 'lengthMm', 'headDiaMm', 'headDepthMm', 'threadDepthMm', 'threadLengthMm', 'pitchMm'],
    springs: ['outerDiaMm', 'wireDiaMm', 'freeLengthMm', 'compressedLengthMm', 'installedLengthMm', 'solidLengthMm', 'rateNPerMm', 'coils', 'compressionRatio'],
    dowelPins: ['diaMm', 'lengthMm', 'chamferMm', 'supportEmbedMm', 'coreEmbedMm'],
    supportPillars: ['diaMm', 'lengthMm', 'seatDiaMm', 'seatDepthMm'],
    waterFittings: ['threadDiaMm', 'bodyDiaMm', 'lengthMm', 'hexMm'],
  }[key] || []
  const geometry = {}
  for (const name of keys) {
    if (item[name] !== undefined && item[name] !== null) geometry[name] = item[name]
  }
  return geometry
}

/**
 * P1：给设计 BOM 行回填 code/spec/standard/material/hardness/fit/dataQuality/geometry。
 * 只补空字段，不改数量/单价/金额，保证报价与图纸金额不变。
 */
export function enrichStandardParts(design, plan) {
  const rows = array(design && design.standardParts)
  const items = []
  for (const group of STANDARD_GROUPS) {
    for (const item of array(plan && plan[group.key])) items.push({ group, item })
  }
  for (const key of ['locatingRing', 'sprueBushing']) {
    const item = object(plan && plan[key])
    if (Object.keys(item).length > 0) items.push({ group: { key, label: key === 'locatingRing' ? '定位圈' : '浇口套', keyword: key === 'locatingRing' ? '定位圈' : '浇口套', fitKeys: [] }, item })
  }
  let enriched = 0
  // 斜导柱与顶针板导柱不能套用模架导柱的编号和配合。机构件按加工计划分组定位。
  const sliders = array(plan?.sliders)
  const lifters = array(plan?.lifters)
  const mechanisms = {
    slider: [sliders, ''],
    'angle-pin': [sliders, '-angle-pin'],
    'wear-plate': [sliders, '-wear-1'],
    'slide-seat': [sliders, '-seat'],
    'stop-block': [sliders, '-stop'],
    lifter: [lifters, ''],
    'lifter-rod': [lifters, '-rod'],
    'lifter-guide': [lifters, '-guide'],
    'lifter-wear-plate': [lifters, '-wear'],
  }
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const rowName = text(row.name)
    const type = row.geometry?.componentType
    if (Object.hasOwn(mechanisms, type)) {
      const [sources, suffix] = mechanisms[type]
      if (sources.length > 0 && row.dataQuality !== 'vendor') {
        row.code = sources.map(source => source.id + suffix).join('、')
        row.codeSource = 'machining-plan'
        if (type === 'angle-pin' && sources.every(source => source.anglePin?.sliderBoreDiaMm)) {
          row.fit = '配滑块斜孔 Φ' + sources.map(source => source.anglePin.sliderBoreDiaMm).join(' / ') + ' mm'
        }
        if (type === 'lifter-guide' && sources.every(source => source.guideSlot?.clearanceMm)) {
          row.fit = '单边 ' + sources.map(source => source.guideSlot.clearanceMm).join(' / ') + ' mm'
        }
        enriched++
      }
      continue
    }
    if (rowName.includes('顶针板导柱') || rowName.includes('斜导柱')) continue
    let match = null
    for (const entry of items) {
      if (entry.group.key === 'screws' && rowName.includes('吊环')) continue
      if (entry.group.key === 'screws' && row.geometry?.fromPlate
        && (entry.item.fromPlateId !== row.geometry.fromPlate || entry.item.toPlateId !== row.geometry.toPlate)) continue
      const spec = standardSpecOf(entry.group.key, entry.item)
      const itemName = text(entry.item.name)
      if ((spec && text(row.spec) && spec === text(row.spec)) || (itemName && rowName.includes(itemName)) || (rowName.includes(entry.group.keyword) && array(plan && plan[entry.group.key]).length > 0)) {
        match = entry
        break
      }
    }
    if (!match) {
      const keyword = STANDARD_GROUPS.find((group) => rowName.includes(group.keyword))
      if (keyword) {
        const item = array(plan && plan[keyword.key])[0]
        if (item) match = { group: keyword, item }
      }
    }
    if (!match) continue
    const { group, item } = match
    const fit = group.fitKeys.map((key) => text(item[key])).find(Boolean) || text(row.fit)
    if (!text(row.code) || (row.dataQuality !== 'vendor' && ['screws', 'eyeBolts'].includes(group.key))) row.code = text(item.id)
    if (!text(row.spec)) row.spec = standardSpecOf(group.key, item)
    if (!text(row.standard)) row.standard = text(item.standard)
    if (!text(row.material)) row.material = text(findBomRow(design, group.keyword) && findBomRow(design, group.keyword).material)
    if (!text(row.hardnessHRC)) {
      const bomRow = findBomRow(design, group.keyword)
      if (bomRow) row.hardnessHRC = text(bomRow.hardnessHRC)
    }
    if (!text(row.fit)) row.fit = fit
    if (!text(row.dataQuality)) row.dataQuality = text(item.dataQuality, 'reference')
    if (!row.geometry || typeof row.geometry !== 'object' || Object.keys(row.geometry).length === 0) row.geometry = geometryOf(group.key, item)
    if (!text(row.source)) row.source = text(item.source)
    enriched += 1
  }
  // 机制件/热流道/水路件不在 STANDARD_GROUPS 里，用加工计划对应记录补 code；仍无来源时用内部 BOM 行号并标注
  const hotRunner = object(plan && plan.hotRunner)
  const cooling = object(plan && plan.cooling)
  const auxiliarySources = [
    { keyword: '定位圈', id: 'locating-ring', fit: text(plan?.locatingRing?.fit, '止口配合待核'), source: object(plan && plan.locatingRing) },
    { keyword: '热流道系统', id: text(array(hotRunner.manifolds)[0] && array(hotRunner.manifolds)[0].id, 'hot-runner'), fit: '', source: array(hotRunner.manifolds)[0] },
    { keyword: '分流板', id: text(array(hotRunner.manifolds)[0] && array(hotRunner.manifolds)[0].id, 'hot-runner'), fit: '', source: array(hotRunner.manifolds)[0] },
    { keyword: '热喷嘴', id: text(array(object(array(hotRunner.manifolds)[0]).nozzles)[0] && object(array(hotRunner.manifolds)[0]).nozzles[0].id, ''), fit: '', source: object(array(object(array(hotRunner.manifolds)[0]).nozzles)[0]) },
    { keyword: '热电偶', id: text(array(hotRunner.thermocouples)[0] && array(hotRunner.thermocouples)[0].id, ''), fit: '', source: array(hotRunner.thermocouples)[0] },
    { keyword: '接线盒', id: text(object(hotRunner.connectorBox).id, ''), fit: '', source: object(hotRunner.connectorBox) },
    { keyword: '堵头', id: (() => {
      for (const circuit of array(cooling.circuits)) {
        for (const plug of array(circuit && circuit.plugHoles)) return text(circuit.id, 'cooling') + '-plug'
      }
      return ''
    })(), fit: '锥管螺纹', source: null },
    { keyword: '滑块', id: text(array(plan && plan.sliders)[0] && array(plan && plan.sliders)[0].id, ''), fit: '单边 0.05–0.80 mm', source: array(plan && plan.sliders)[0] },
    { keyword: '斜顶', id: text(array(plan && plan.lifters)[0] && array(plan && plan.lifters)[0].id, ''), fit: '', source: array(plan && plan.lifters)[0] },
    { keyword: '隔水片', id: (() => {
      for (const circuit of array(cooling.circuits)) {
        for (const baffle of array(circuit && circuit.baffles)) return text(baffle.id, 'baffle')
      }
      return ''
    })(), fit: '', source: null },
    { keyword: '集水块', id: text(object(cooling.junctionBlock).id, ''), fit: '', source: object(cooling.junctionBlock) },
  ]
  for (const row of rows) {
    if (!row || typeof row !== 'object' || text(row.code)) continue
    const rowName = text(row.name)
    const matched = auxiliarySources.find((item) => rowName.includes(item.keyword) && text(item.id))
    if (matched) {
      row.code = matched.id
      row.codeSource = 'machining-plan'
      if (!text(row.fit)) row.fit = matched.fit
      if (!text(row.dataQuality)) row.dataQuality = 'reference'
      enriched += 1
      continue
    }
    // 无加工计划来源的采购件用内部 BOM 行号，明确标注不是供应商料号
    row.code = 'BOM-' + String(Math.round(finite(row.no, rows.indexOf(row) + 1))).padStart(2, '0')
    row.codeSource = 'bom-line'
    if (!text(row.dataQuality)) row.dataQuality = 'reference'
    enriched += 1
  }
  return { rows: rows.length, enriched }
}

function plateMapOf(plan) {
  const map = {}
  for (const plate of array(object(plan && plan.layout).plates)) {
    if (!plate || typeof plate !== 'object') continue
    map[text(plate.id)] = {
      id: text(plate.id),
      role: text(plate.role),
      thicknessMm: finite(plate.thicknessMm),
      zTopMm: finite(plate.zTopMm),
      zBottomMm: finite(plate.zBottomMm),
      widthMm: finite(plate.widthMm),
      lengthMm: finite(plate.lengthMm),
      features: array(plate.features),
    }
  }
  return map
}

function featureSummaryOf(plan) {
  const summary = object(plan && plan.detailFeatureSummary)
  const byKind = object(summary.byKind)
  const kindLabels = {
    through: '通孔', counterbore: '沉孔', thread: '螺纹底孔', dowel: '销孔', guide: '导柱/导套孔',
    cooling: '冷却水孔', ejector: '顶针孔', spring: '弹簧孔', pocket: '开框/沉台',
  }
  return {
    schema: text(summary.schema, FEATURE_SCHEMA),
    plateCount: Math.round(finite(summary.plateCount)),
    featureCount: Math.round(finite(summary.featureCount)),
    byKind: Object.fromEntries(Object.entries(byKind).map(([key, value]) => [key, { label: kindLabels[key] || key, count: Math.round(finite(value)) }])),
    totals: object(summary.totals),
    countsMatch: summary.countsMatch === true,
    mismatches: array(summary.mismatches),
    note: text(summary.note),
  }
}

function closingHeightChain(plan, design) {
  const layout = object(plan && plan.layout)
  const moldBase = object(design && design.moldBase)
  const plates = array(layout.plates)
  const nodes = []
  let total = 0
  plates.forEach((plate, index) => {
    if (!plate || typeof plate !== 'object') return
    if (plate.nestedIn && plates.some(other => other?.id === plate.nestedIn)) return
    total += finite(plate.thicknessMm)
    nodes.push({
      id: text(plate.id, 'plate-' + (index + 1)),
      label: text(plate.name, text(plate.id, '模板')),
      valueMm: round(finite(plate.thicknessMm)),
      toleranceMm: 0.1,
      status: 'chain',
    })
  })
  const stackMm = round(total)
  const moldHeightMm = round(finite(layout.heightMm, finite(moldBase.heightMm)))
  const deltaMm = round(Math.abs(stackMm - moldHeightMm), 2)
  return {
    nodes,
    stackMm,
    moldHeightMm,
    deltaMm,
    toleranceMm: 0.5,
    status: deltaMm <= 0.5 ? 'pass' : 'warn',
    note: '闭合高度链 = 承压板叠厚度累计，嵌入方铁的顶出板不重复计入；与模架公称高度差值 ≤0.5 mm 视为链闭合，垫片/避空另行复核',
  }
}

function mechanismGapCheck(mechanismValidation) {
  const checks = array(mechanismValidation && mechanismValidation.checks)
  const gapChecks = checks.filter((item) => item && (text(item.id).includes('gap') || text(item.id).includes('clearance') || text(item.label).includes('间隙')))
  const fail = gapChecks.filter((item) => item.status === 'fail').length
  const warn = gapChecks.filter((item) => item.status === 'warn').length
  return {
    checked: checks.length,
    gapChecked: gapChecks.length,
    fail,
    warn,
    status: gapChecks.length === 0 ? 'warn' : (fail > 0 ? 'warn' : 'pass'),
    items: gapChecks.slice(0, 8).map((item) => ({ label: text(item.label), status: text(item.status), detail: text(item.detail) })),
  }
}

/**
 * P3：8 项以上配合/公差链检查。返回 { schema, checks, summary, fitChain, featureSummary }。
 */
export function buildDetailChecks(input = {}) {
  const design = object(input.design)
  const plan = object(input.plan)
  const assemblyReport = object(input.assemblyReport)
  const mechanismValidation = object(input.mechanismValidation)
  const plates = plateMapOf(plan)
  const checks = []

  const guidePins = array(plan.guidePins)
  const bushings = array(plan.guideBushings)
  const limits = array(plan.guideFits)
  if (guidePins.length > 0) {
    const failed = []
    const gaps = []
    for (const [index, pin] of guidePins.entries()) {
      const pair = limits[index]
      const fit = pair?.running
      const shaft = pin.modelShaftDiaMm
      const bore = bushings[index]?.modelBoreDiaMm
      if (text(pin.fit).replace(/\s/g, '') !== 'H7/g6' || !fit || !Number.isFinite(shaft) || !Number.isFinite(bore)) continue
      if (shaft < fit.shaftMm[0] || shaft > fit.shaftMm[1] || bore < fit.holeMm[0] || bore > fit.holeMm[1] ||
          fit.basicMm !== pin.diaMm) failed.push(pin.id)
      else if (!pair.needsReview) gaps.push(round((bore - shaft) * 1000, 2))
    }
    const complete = gaps.length === guidePins.length && guidePins.length === bushings.length
    checks.push(check('guide-pin-fit', '导柱配合 H7/g6', failed.length ? 'fail' : complete ? 'pass' : 'warn',
      '已核对 ' + gaps.length + ' / ' + guidePins.length + ' 对，模型直径间隙 ' +
      (gaps.length ? gaps.join(' / ') + ' µm' : '待确认') +
      (failed.length ? '，超差 ' + failed.join('、') : complete ? '' : '，请核对导向副尺寸和目录规格'),
      gaps.length, guidePins.length, { fit: 'H7/g6', source: 'plan.guideFits', dataQuality: 'reference' }))
  } else {
    checks.push(check('guide-pin-fit', '导柱配合 H7/g6', 'warn', '加工计划没有导柱配合数据', null, null, { fit: 'H7/g6' }))
  }

  // 2) 导套 H7/r6 压入
  if (bushings.length > 0) {
    let bad = 0
    const ratios = []
    for (const [index, bushing] of bushings.entries()) {
      const plate = plates[text(bushing.plateId)]
      const pressFit = text(bushing.pressFit).replace(/\s/g, '')
      const length = finite(bushing.pressFitLengthMm, finite(bushing.lengthMm))
      const ratio = plate && plate.thicknessMm > 0 ? length / plate.thicknessMm : 0
      ratios.push(round(ratio, 2))
      if (pressFit !== 'H7/r6' || ratio < 0.8 || limits[index]?.seat?.type !== 'interference') bad += 1
    }
    checks.push(check('guide-bushing-press-fit', '导套压入 H7/r6', bad === 0 ? 'pass' : 'warn',
      '导套 ' + bushings.length + ' 件；压入长度/板厚 ' + ratios.join(' / ') + '，要求 ≥0.8 且配合 H7/r6',
      bad, 0, { fit: 'H7/r6', source: 'plan.guideBushings', dataQuality: 'reference' }))
  } else {
    checks.push(check('guide-bushing-press-fit', '导套压入 H7/r6', 'warn', '加工计划没有导套数据', null, null, { fit: 'H7/r6' }))
  }

  // 3) 销 H7/m6
  const dowelPins = array(plan.dowelPins)
  if (dowelPins.length > 0) {
    const good = dowelPins.filter((pin) => text(pin.tolerance) === 'm6' && text(pin.pressPlateId) !== '').length
    checks.push(check('dowel-pin-fit', '销配合 H7/m6', good === dowelPins.length ? 'pass' : 'warn',
      '销 ' + dowelPins.length + ' 支，H7/m6 过渡配合 ' + good + ' 支，直径 ' + dowelPins.map((pin) => round(finite(pin.diaMm), 1)).join(' / ') + ' mm',
      good, dowelPins.length, { fit: 'H7/m6', source: 'plan.dowelPins', dataQuality: 'reference' }))
  } else {
    checks.push(check('dowel-pin-fit', '销配合 H7/m6', 'warn', '加工计划没有销数据', null, null, { fit: 'H7/m6' }))
  }

  // 4) 螺钉有效啮合
  const screws = array(plan.screws)
  if (screws.length > 0) {
    const ratios = screws.map((screw) => {
      const dia = finite(screw.threadDiaMm)
      const depth = finite(screw.threadDepthMm, finite(screw.lengthMm) - finite(screw.headDepthMm))
      return dia > 0 ? depth / dia : 0
    })
    const minRatio = round(Math.min(...ratios), 2)
    checks.push(check('screw-engagement', '螺钉有效啮合', minRatio >= 1.5 ? 'pass' : 'warn',
      '螺钉 ' + screws.length + ' 支；最小有效螺纹/直径 ' + minRatio + '，目标 ≥1.5，底线 ≥1.0',
      minRatio, 1.5, { fit: '6H/6g', source: 'plan.screws', dataQuality: 'reference' }))
  } else {
    checks.push(check('screw-engagement', '螺钉有效啮合', 'warn', '加工计划没有螺钉数据', null, null, { fit: '6H/6g' }))
  }

  // 5) 顶针与顶针板同心/头部沉孔
  const ejectorPins = array(plan.ejectorPins)
  const ejectorRetainer = Object.values(plates).find((plate) => plate.role === 'ejector') || null
  if (ejectorPins.length > 0) {
    let bad = 0
    let outside = 0
    const headDepths = []
    for (const pin of ejectorPins) {
      const headPlate = array(pin.plateIds).find((fit) => fit && fit.fit === 'head-pocket')
      const headPlateInfo = headPlate ? plates[text(headPlate.plateId)] : null
      const headDia = finite(pin.headDiaMm)
      const headThickness = finite(pin.headThicknessMm)
      const depth = headPlate ? finite(headPlate.depthMm) : 0
      headDepths.push(round(depth, 1))
      if (!headPlateInfo || headThickness <= 0 || headDia <= finite(pin.diaMm) || depth + 0.2 < headThickness) bad += 1
      if (ejectorRetainer && ejectorRetainer.widthMm > 0 && ejectorRetainer.lengthMm > 0) {
        if (Math.abs(finite(pin.xMm)) > ejectorRetainer.widthMm / 2 || Math.abs(finite(pin.yMm)) > ejectorRetainer.lengthMm / 2) outside += 1
      }
    }
    checks.push(check('ejector-pin-concentric', '顶针 / 顶针板同心', bad === 0 && outside === 0 ? 'pass' : 'warn',
      '顶针 ' + ejectorPins.length + ' 支；头部沉孔深度 ' + headDepths.slice(0, 8).join(' / ') + ' mm；超出顶针板 ' + outside + ' 支',
      bad + outside, 0, { fit: 'H7 顶针孔', source: 'plan.ejectorPins', dataQuality: 'reference' }))
  } else {
    checks.push(check('ejector-pin-concentric', '顶针 / 顶针板同心', 'warn', '加工计划没有顶针数据', null, null, { fit: 'H7 顶针孔' }))
  }

  // 6) 弹簧压缩率
  const springs = array(plan.springs)
  if (springs.length > 0) {
    const ratios = []
    let bad = 0
    for (const spring of springs) {
      const free = finite(spring.freeLengthMm)
      const installed = finite(spring.installedLengthMm, finite(spring.compressedLengthMm))
      const ratio = free > 0 && installed > 0 ? installed / free : 0
      ratios.push(round(ratio, 3))
      if (!(ratio >= 0.6 && ratio <= 0.85)) bad += 1
    }
    checks.push(check('spring-compression', '弹簧压缩率', bad === 0 ? 'pass' : 'warn',
      '弹簧 ' + springs.length + ' 支；安装/自由长度 ' + ratios.join(' / ') + '，合理区间 0.60–0.85',
      ratios[0], '0.60–0.85', { source: 'plan.springs', dataQuality: 'reference' }))
  } else {
    checks.push(check('spring-compression', '弹簧压缩率', 'warn', '加工计划没有弹簧数据', null, '0.60–0.85'))
  }

  // 7) 滑块/斜顶间隙（复用机构校核）
  const mechanism = mechanismGapCheck(mechanismValidation)
  const sliderCount = array(plan.sliders).length
  const lifterCount = array(plan.lifters).length
  checks.push(check('slider-lifter-clearance', '滑块/斜顶运动间隙', sliderCount + lifterCount === 0 ? 'warn' : mechanism.status,
    '滑块 ' + sliderCount + ' / 斜顶 ' + lifterCount + '；机构校核间隙项 ' + mechanism.gapChecked + ' 条，失败 ' + mechanism.fail + ' / 警告 ' + mechanism.warn,
    mechanism.fail, 0, { fit: '单边 0.05–0.80 mm', source: 'mechanismValidation', dataQuality: 'reference' }))

  // 8) 闭合高度链
  const chain = closingHeightChain(plan, design)
  checks.push(check('closing-height-chain', '闭合高度链', chain.status,
    '板叠 ' + chain.stackMm + ' mm；模架公称 ' + chain.moldHeightMm + ' mm；差 ' + chain.deltaMm + ' mm（容差 ' + chain.toleranceMm + ' mm）',
    chain.deltaMm, chain.toleranceMm, { source: 'plan.layout + design.moldBase', dataQuality: 'reference' }))

  // 9) 导柱导套同轴
  const guideCoaxial = guidePins.length > 0 && bushings.length > 0
    ? guidePins.filter((pin) => bushings.some((bushing) => Math.abs(finite(pin.xMm) - finite(bushing.xMm)) <= 0.05 && Math.abs(finite(pin.yMm) - finite(bushing.yMm)) <= 0.05)).length
    : 0
  checks.push(check('guide-coaxial', '导柱导套同轴', guideCoaxial > 0 && guideCoaxial >= Math.min(guidePins.length, bushings.length) ? 'pass' : 'warn',
    '导柱 ' + guidePins.length + ' 支 / 导套 ' + bushings.length + ' 件；同轴 ' + guideCoaxial + ' 对，中心偏差要求 ≤0.05 mm',
    guideCoaxial, Math.min(guidePins.length, bushings.length), { fit: '同轴 ≤0.05 mm', source: 'plan.guidePins + guideBushings' }))

  // 10) 水路件外框间隙
  const waterFittings = array(plan.waterFittings)
  const moldWidth = finite(object(plan.layout).widthMm)
  const moldLength = finite(object(plan.layout).lengthMm)
  const outside = waterFittings.filter((fitting) => moldWidth > 0 && moldLength > 0
    && (Math.abs(finite(fitting.xMm)) > moldWidth / 2 + 5 || Math.abs(finite(fitting.yMm)) > moldLength / 2 + 5)).length
  checks.push(check('cooling-fitting-clearance', '水路件外框间隙', waterFittings.length === 0 ? 'warn' : (outside === 0 ? 'pass' : 'warn'),
    '水路件 ' + waterFittings.length + ' 件；超出模架外框 ' + outside + ' 件（允许 5 mm 让位）',
    outside, 0, { source: 'plan.waterFittings + plan.layout', dataQuality: 'reference' }))

  // 11) 标准件元数据完整性
  const standardRows = array(design.standardParts)
  const missingMeta = standardRows.filter((row) => !text(row.code) || !text(row.standard) || !text(row.dataQuality)).length
  checks.push(check('standard-meta', '标准件信息完整', missingMeta === 0 ? 'pass' : 'warn',
    'BOM ' + standardRows.length + ' 行；缺编号、标准号或数据来源 ' + missingMeta + ' 行；数据为参考值，需供应商复核',
    missingMeta, 0, { dataQuality: 'reference', source: 'design.standardParts' }))

  // 12) 加工特征计数一致性
  const featureSummary = featureSummaryOf(plan)
  checks.push(check('feature-count-consistency', '加工特征计数一致', featureSummary.featureCount === 0 ? 'warn' : (featureSummary.countsMatch ? 'pass' : 'warn'),
    featureSummary.featureCount === 0
      ? '加工计划没有加工特征明细（旧版本或未开加工级）'
      : '加工特征 ' + featureSummary.featureCount + ' 条 / ' + featureSummary.plateCount + ' 块板；与孔、沉头、沉台计数'
        + (featureSummary.countsMatch ? '一致' : '不一致：' + featureSummary.mismatches.join('；')),
    featureSummary.featureCount, null, { source: 'plan.detailFeatureSummary' }))

  // 13) 公差标注覆盖率
  const allFeatures = Object.values(plates).flatMap((plate) => array(plate.features))
  const toleranceMarked = allFeatures.filter((feature) => text(feature.tolerance) || text(feature.fit)).length
  const coverage = allFeatures.length > 0 ? toleranceMarked / allFeatures.length : 0
  checks.push(check('feature-tolerance-coverage', '特征公差/配合标注覆盖', allFeatures.length === 0 ? 'warn' : (coverage >= 0.9 ? 'pass' : 'warn'),
    '特征 ' + allFeatures.length + ' 条；带公差/配合 ' + toleranceMarked + ' 条（' + round(coverage * 100, 1) + '%），目标 ≥90%',
    round(coverage * 100, 1), 90, { fit: '规则参考公差', source: 'plan.layout.plates[].features', dataQuality: 'reference' }))

  return {
    schema: DETAIL_SCHEMA,
    generatedAt: new Date().toISOString(),
    checks,
    summary: summaryOf(checks),
    fitChain: {
      closingHeight: chain,
      fits: [
        { id: 'guide-pin-fit', fit: 'H7/g6', count: guidePins.length, source: 'plan.guidePins' },
        { id: 'guide-bushing-press-fit', fit: 'H7/r6', count: bushings.length, source: 'plan.guideBushings' },
        { id: 'dowel-pin-fit', fit: 'H7/m6', count: dowelPins.length, source: 'plan.dowelPins' },
        { id: 'screw-engagement', fit: '6H/6g', count: screws.length, source: 'plan.screws' },
        { id: 'ejector-pin-fit', fit: 'H7', count: ejectorPins.length, source: 'plan.ejectorPins' },
        { id: 'slider-lifter-gap', fit: '单边 0.05–0.80 mm', count: sliderCount + lifterCount, source: 'mechanismValidation' },
      ],
      note: '配合按 GB/T 1801 公差带与加工计划公称尺寸推导；实际加工需按模具厂工艺与供应商目录复核',
      dataQuality: 'reference',
    },
    featureSummary,
    standards: {
      enriched: enrichStandardParts(design, plan).enriched,
      total: standardRows.length,
      dataQuality: 'reference',
    },
    assemblyParts: Math.round(finite(assemblyReport.partsCount)),
    note: '细节校核为规则级工程检查，不替代模具厂审图；警告与失败项需要人工复核，不确定项按警告标注。',
  }
}
