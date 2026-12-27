/**
 * P1 机构校核：从设计、加工计划、装配报告与分析结果推导滑块/斜顶、热流道与冷却机构的
 * 行程、斜导柱、全行程最小间隙、同轴与机构 BOM 一致性检查。
 *
 * 只做规则级工程校核，不替代模具厂审图与运动学/热态仿真：缺字段一律降级为 warn，
 * 只有明确 mismatch（行程不足、导柱穿出模板、负间隙、BOM 缺行）才 fail，
 * 避免因为旧方案或数据不足阻断出图。
 */
const SCHEMA = 'planb-mold/mechanism-validation/v1'

/** 滑块行程相对倒扣的附加安全量：契约要求行程 ≥ 倒扣 + 3 mm。 */
const STROKE_MARGIN_MM = 3
const STROKE_LABEL = '滑块行程（倒扣初筛）'
/** 滑块全行程最小许可间隙。 */
const SLIDER_CLEARANCE_LIMIT_MM = 0.5
/** 热喷嘴与浇口同轴允差。 */
const NOZZLE_COAXIAL_LIMIT_MM = 0.2
/** 斜导柱倾角设计区间，契约默认 15°。 */
const ANGLE_PIN_MIN_DEG = 12
const ANGLE_PIN_MAX_DEG = 20
/** 斜顶倾角设计区间。 */
const LIFTER_MIN_DEG = 3
const LIFTER_MAX_DEG = 8

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function optionalNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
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

function check(id, label, status, detail, value, limit) {
  return { id, label, status, detail, value: value === undefined ? null : value, limit: limit === undefined ? null : limit }
}

function plateMap(plan) {
  const layout = object(plan.layout)
  const map = {}
  for (const plate of array(layout.plates)) {
    if (!plate || typeof plate !== 'object') continue
    map[String(plate.id || '')] = {
      id: String(plate.id || ''),
      role: String(plate.role || ''),
      widthMm: finite(plate.widthMm),
      lengthMm: finite(plate.lengthMm),
      thicknessMm: finite(plate.thicknessMm),
      zTopMm: finite(plate.zTopMm),
      zBottomMm: finite(plate.zBottomMm),
    }
  }
  return map
}

function moldFootprint(plan, design) {
  const layout = object(plan.layout)
  const base = object(design.moldBase)
  return {
    widthMm: finite(layout.widthMm, finite(base.wMm)),
    lengthMm: finite(layout.lengthMm, finite(base.lMm)),
    heightMm: finite(layout.heightMm, finite(base.heightMm)),
  }
}

function bomQty(design, matcher) {
  let total = 0
  for (const item of array(design.standardParts)) {
    if (!item || typeof item !== 'object') continue
    if (matcher(item) !== true) continue
    total += Math.max(0, Math.round(finite(item.qty, 0)))
  }
  return total
}

function nameOf(item) {
  return text(item && item.name)
}

/** 只统计滑块/斜顶「主体」行，耐磨板/滑座/限位块/斜导柱/斜顶杆等附件行不计入套数。 */
function isSliderBom(item) {
  const name = nameOf(item)
  if (!name.includes('滑块') || name.includes('斜顶')) return false
  return !['耐磨板', '滑座', '限位', '斜导柱', '螺钉', '销'].some((word) => name.includes(word))
}

function isLifterBom(item) {
  const name = nameOf(item)
  if (!name.includes('斜顶')) return false
  return !['杆', '导滑块', '耐磨板', '螺钉', '销'].some((word) => name.includes(word))
}

function isHotRunnerBom(item) {
  const name = nameOf(item)
  return name.includes('热流道') || name.includes('分流板') || name.includes('热喷嘴') || name.includes('阀针')
}

function isJunctionBom(item) {
  const name = nameOf(item)
  return name.includes('集水块') || name.includes('水排') || name.includes('分流排')
}

function distance3(a, b) {
  const dx = finite(a.xMm) - finite(b.xMm)
  const dy = finite(a.yMm) - finite(b.yMm)
  const dz = finite(a.zMm) - finite(b.zMm)
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

function round1(value) {
  return Math.round(finite(value) * 10) / 10
}

function undercutsOf(design, analysis, plan) {
  const list = []
  const seen = new Set()
  const push = (item) => {
    if (!item || typeof item !== 'object') return
    const key = [String(item.kind || ''), JSON.stringify(item.axis || []), round(finite(item.sizeMm), 1)].join('|')
    if (seen.has(key)) return
    seen.add(key)
    list.push({
      kind: text(item.kind),
      axis: array(item.axis).map((value) => finite(value)),
      sizeMm: finite(item.sizeMm),
      note: text(item.note),
    })
  }
  for (const slider of array(plan.sliders)) {
    if (slider && typeof slider === 'object') push(slider.undercut)
  }
  for (const lifter of array(plan.lifters)) {
    if (lifter && typeof lifter === 'object') push(lifter.undercut)
  }
  for (const slider of array(design.sliders)) {
    if (slider && typeof slider === 'object') push(slider.undercut)
  }
  const product = object(object(analysis).product)
  for (const item of array(product.undercuts)) push(item)
  return list
}

function runCheck(checks, id, label, producer) {
  try {
    const result = producer()
    if (result && typeof result === 'object') checks.push(result)
    else checks.push(check(id, label, 'warn', '校核项未返回结果（数据不足）'))
  } catch (error) {
    checks.push(check(id, label, 'warn', '校核计算失败，已降级：' + String(error && error.message ? error.message : error).slice(0, 160)))
  }
}

function checkSliderStroke({ checks, sliders, designSliders, undercuts }) {
  const rows = []
  for (const slider of sliders) {
    const undercut = object(slider.undercut)
    const sizeMm = finite(undercut.sizeMm)
    const strokeMm = finite(slider.strokeMm)
    if (sizeMm <= 0 || strokeMm <= 0) {
      rows.push({ id: text(slider.id, 'slider'), ok: false, missing: true })
      continue
    }
    const required = round(sizeMm + STROKE_MARGIN_MM, 2)
    rows.push({ id: text(slider.id, 'slider'), ok: strokeMm >= required, strokeMm, sizeMm, required })
  }
  if (sliders.length > 0) {
    const bad = rows.filter((row) => row.ok !== true)
    const strokes = rows.filter((row) => row.strokeMm).map((row) => round(row.strokeMm, 1))
    const summaryText = rows.map((row) => (row.missing
      ? row.id + ' 缺少行程或倒扣数据'
      : row.id + ' 行程 ' + round1(row.strokeMm) + ' / 倒扣 ' + round1(row.sizeMm) + ' / 要求 ≥' + round1(row.required))).join('；')
    const status = bad.length === 0 ? 'pass' : (bad.some((row) => row.missing) && bad.every((row) => row.missing) ? 'warn' : 'fail')
    checks.push(check('slider-stroke', STROKE_LABEL, status,
      '滑块 ' + sliders.length + ' 组（行程清单 ' + (strokes.join(' / ') || '—') + ' mm）：' + summaryText + '；规则：行程 ≥ 倒扣 + ' + STROKE_MARGIN_MM + ' mm',
      strokes.length > 0 ? Math.min(...strokes) : null, STROKE_MARGIN_MM))
    return
  }
  if (designSliders.length > 0) {
    checks.push(check('slider-stroke', STROKE_LABEL, 'warn',
      '设计有 ' + designSliders.length + ' 组滑块/斜顶，但加工计划缺少滑块/斜顶运动数据（旧方案或加工计划未升级），无法校核行程'))
    return
  }
  if (undercuts.length > 0) {
    checks.push(check('slider-stroke', STROKE_LABEL, 'fail',
      '分析识别到 ' + undercuts.length + ' 处倒扣，但方案没有滑块/斜顶机构：侧向脱模未安排抽芯，需重新生成或人工确认抽芯方式',
      undercuts.length, 0))
    return
  }
  checks.push(check('slider-stroke', STROKE_LABEL, 'pass', '方案未检测到侧向倒扣，未触发滑块/斜顶抽芯', 0, null))
}

// 倒扣初筛只反映局部特征尺寸，实际抽芯必须退出整段侧孔。
function checkSliderEngagement(sliders, designSliders) {
  const id = 'slider-engagement'
  const label = '侧型芯有效抽芯行程'
  const missing = designSliders.filter((item) => item.kind !== 'lifter').length - sliders.length
  if (!sliders.length && missing <= 0) return check(id, label, 'pass', '无滑块侧型芯，此项不适用')
  const details = []
  let status = missing > 0 ? 'warn' : 'pass'
  if (missing > 0) details.push('加工计划缺少 ' + missing + ' 组滑块数据')
  let worst = null
  for (const slider of sliders) {
    const name = text(slider.id, '滑块')
    const { strokeMm } = slider
    const { axisVerified, engagementMm, strokeInsufficient, modeled, reviewReason } = object(slider.insert)
    if (modeled === false || axisVerified !== true || !Number.isFinite(engagementMm) || engagementMm <= 0
      || !Number.isFinite(strokeMm) || strokeMm < 0) {
      if (status === 'pass') status = 'warn'
      details.push(name + ' ' + (modeled === false ? '未生成侧型芯，' : '')
        + text(reviewReason, '侧孔轴线、有效长度或行程未核实'))
      continue
    }
    const deficit = engagementMm - strokeMm
    const failed = deficit > 0 || strokeInsufficient === true
    if (failed) status = 'fail'
    if (!worst || (failed && !worst.failed) || (failed === worst.failed && deficit > worst.deficit)) {
      worst = { strokeMm, engagementMm, deficit, failed }
    }
    details.push(name + ' 抽芯行程 ' + strokeMm + ' mm，侧孔有效长度 ' + engagementMm + ' mm'
      + (deficit > 0 ? '，行程不足 ' + round(deficit, 4) + ' mm' : failed ? '，加工计划仍标记行程不足' : ''))
  }
  const action = status === 'pass' ? '' : status === 'fail'
    ? '。须重新设计抽芯机构，禁止按当前方案开模' : '。须复核抽芯机构，禁止按当前方案开模'
  return { ...check(id, label, status, details.join('。') + action, worst?.strokeMm, worst?.engagementMm),
    blocking: status !== 'pass' }
}

function checkAnglePin({ checks, sliders, plates, footprint }) {
  const pins = []
  for (const slider of sliders) {
    const pin = object(slider.anglePin)
    if (Object.keys(pin).length > 0) pins.push({ slider, pin })
  }
  if (sliders.length === 0) {
    checks.push(check('angle-pin-clearance', '斜导柱 / 模板间隙', 'pass', '未触发滑块，斜导柱校核不适用', 0, null))
    return
  }
  if (pins.length === 0) {
    checks.push(check('angle-pin-clearance', '斜导柱 / 模板间隙', 'warn',
      '滑块 ' + sliders.length + ' 组，但加工计划缺少斜导柱数据，无法校核斜导柱角度与模板孔间隙'))
    return
  }
  const problems = []
  const warnings = []
  let angles = []
  for (const { slider, pin } of pins) {
    const id = text(slider.id, 'slider')
    const angleDeg = finite(pin.angleDeg, finite(slider.angleDeg, 0))
    const diaMm = finite(pin.diaMm)
    const lengthMm = finite(pin.lengthMm)
    if (angleDeg > 0) angles.push(round(angleDeg, 1))
    if (diaMm <= 0 || lengthMm <= 0) warnings.push(id + ' 斜导柱直径/长度缺失')
    if (angleDeg > 0 && (angleDeg < ANGLE_PIN_MIN_DEG || angleDeg > ANGLE_PIN_MAX_DEG)) {
      warnings.push(id + ' 斜导柱角度 ' + round(angleDeg, 1) + '° 超出 ' + ANGLE_PIN_MIN_DEG + '–' + ANGLE_PIN_MAX_DEG + '° 设计区间')
    }
    const plateId = text(pin.plateId)
    const plate = plateId ? plates[plateId] : null
    if (plateId && !plate) warnings.push(id + ' 斜导柱模板 ' + plateId + ' 不在板叠里')
    const points = [
      { label: '入口', xMm: finite(pin.entryX, NaN), yMm: finite(pin.entryY, NaN), zMm: finite(pin.zTopMm, NaN) },
      { label: '出口', xMm: finite(pin.exitX, NaN), yMm: finite(pin.exitY, NaN), zMm: finite(pin.zBottomMm, NaN) },
    ]
    for (const point of points) {
      if (!Number.isFinite(point.xMm) || !Number.isFinite(point.yMm)) {
        warnings.push(id + ' 斜导柱' + point.label + '坐标缺失')
        continue
      }
      if (plate && plate.widthMm > 0 && plate.lengthMm > 0) {
        if (Math.abs(point.xMm) > plate.widthMm / 2 + 1 || Math.abs(point.yMm) > plate.lengthMm / 2 + 1) {
          problems.push(id + ' 斜导柱' + point.label + '超出 ' + plateId + ' 模板外框')
        }
      } else if (footprint.widthMm > 0 && footprint.lengthMm > 0) {
        if (Math.abs(point.xMm) > footprint.widthMm / 2 + 1 || Math.abs(point.yMm) > footprint.lengthMm / 2 + 1) {
          problems.push(id + ' 斜导柱' + point.label + '超出模架外框')
        }
      }
      if (Number.isFinite(point.zMm) && plate && plate.thicknessMm > 0) {
        if (point.zMm < plate.zBottomMm - 1 || point.zMm > plate.zTopMm + 1) {
          problems.push(id + ' 斜导柱' + point.label + ' Z=' + round(point.zMm, 1) + ' 不在 ' + plateId + ' 板厚范围')
        }
      }
    }
    const entry = pins.find((entry) => entry.slider === slider).pin
    const span = (Number.isFinite(finite(entry.entryX, NaN)) && Number.isFinite(finite(entry.exitX, NaN)))
      ? Math.sqrt(
        Math.pow(finite(entry.entryX) - finite(entry.exitX), 2)
        + Math.pow(finite(entry.entryY) - finite(entry.exitY), 2)
        + Math.pow(finite(entry.zTopMm) - finite(entry.zBottomMm), 2))
      : 0
    if (span > 0 && lengthMm > 0 && lengthMm < span - 1) {
      problems.push(id + ' 斜导柱长度 ' + round(lengthMm, 1) + ' mm 小于模板孔跨度 ' + round(span, 1) + ' mm，无法贯穿')
    }
    const strokeMm = finite(slider.strokeMm)
    if (pin.driveInsufficient || (Number.isFinite(pin.driveStrokeMm) && pin.driveStrokeMm + 1e-5 < strokeMm)) {
      problems.push(id + ' 斜导柱有效驱动 ' + round(pin.driveStrokeMm, 3) + ' mm，小于行程 ' + strokeMm + ' mm，禁止按当前方案开模')
    }
    if (strokeMm > 0 && angleDeg >= 1 && angleDeg <= 60 && lengthMm > 0) {
      const radians = angleDeg * Math.PI / 180
      const openingMm = strokeMm / Math.tan(radians)
      const engagementMm = openingMm / Math.cos(radians)
      const requiredLengthMm = engagementMm + Math.max(0, finite(pin.headThicknessMm))
      if (lengthMm < requiredLengthMm * 0.8) {
        warnings.push(id + ' 斜导柱有效长度 ' + round(lengthMm, 1) + ' mm 偏短（按行程反算需约 ' + round(requiredLengthMm, 1) + ' mm，开模约 ' + round(openingMm, 1) + ' mm）')
      }
    }
  }
  const status = problems.length > 0 ? 'fail' : (warnings.length > 0 ? 'warn' : 'pass')
  const detail = '斜导柱 ' + pins.length + ' 支，角度 ' + (angles.join(' / ') || '—') + '°（设计区间 ' + ANGLE_PIN_MIN_DEG + '–' + ANGLE_PIN_MAX_DEG + '°）'
    + (problems.length > 0 ? '；模板穿孔问题：' + problems.slice(0, 4).join('；') : '')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 4).join('；') : '；导柱孔与模板外框无越界')
  checks.push(check('angle-pin-clearance', '斜导柱 / 模板间隙', status, detail,
    angles.length > 0 ? round(Math.max(...angles.map((value) => Math.abs(value - 15))), 1) : null, 0))
}

function checkSliderClearance({ checks, sliders }) {
  if (sliders.length === 0) {
    checks.push(check('slider-clearance', '滑块全行程最小间隙', 'pass', '未触发滑块，全行程间隙校核不适用', null, SLIDER_CLEARANCE_LIMIT_MM))
    return
  }
  const rows = []
  const warnings = []
  const blocks = []
  for (const slider of sliders) {
    const id = text(slider.id, 'slider')
    const motion = object(slider.motion)
    const samples = array(motion.samples).filter((sample) => sample && typeof sample === 'object' && Number.isFinite(Number(sample.xMm)))
    const minClearance = optionalNumber(motion.minClearanceMm)
    const status = text(motion.status).toLowerCase()
    if (status === 'block') blocks.push(id + ' 运动状态 block：' + text(motion.note, '滑块全行程与模板/镶件冲突'))
    if (status === 'warn') warnings.push(id + ' 运动状态 warn：' + text(motion.note, '需人工复核'))
    if (minClearance !== null) rows.push({ id, minClearance })
    else warnings.push(id + ' 缺少 motion.minClearanceMm')
    if (samples.length < 2) {
      warnings.push(id + ' 运动采样点不足 2 个，无法复核全行程')
    } else {
      const first = samples[0]
      const strokeMm = finite(slider.strokeMm)
      let maxTravel = 0
      for (const sample of samples) maxTravel = Math.max(maxTravel, distance3(sample, first))
      if (strokeMm > 0 && Math.abs(maxTravel - strokeMm) > Math.max(1, strokeMm * 0.1)) {
        warnings.push(id + ' 运动采样覆盖 ' + round(maxTravel, 1) + ' mm，与行程 ' + round(strokeMm, 1) + ' mm 不一致')
      }
    }
  }
  const bad = rows.filter((row) => row.minClearance < SLIDER_CLEARANCE_LIMIT_MM)
  const minClearance = rows.length > 0 ? Math.min(...rows.map((row) => row.minClearance)) : null
  let status = 'pass'
  if (blocks.length > 0 || bad.length > 0) status = 'fail'
  else if (warnings.length > 0) status = 'warn'
  const detail = '滑块 ' + sliders.length + ' 组；全行程最小间隙 '
    + (minClearance === null ? '未提供' : round(minClearance, 3) + ' mm')
    + (rows.length > 0 ? '（' + rows.map((row) => row.id + ' ' + round(row.minClearance, 3)).join(' / ') + ' mm）' : '')
    + '，要求 ≥ ' + SLIDER_CLEARANCE_LIMIT_MM + ' mm'
    + (blocks.length > 0 ? '；冲突：' + blocks.slice(0, 3).join('；') : '')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 4).join('；') : '')
  checks.push(check('slider-clearance', '滑块全行程最小间隙', status, detail, minClearance, SLIDER_CLEARANCE_LIMIT_MM))
}

function ejectorTravelOf({ design, plan, mechanismInputs }) {
  const explicit = optionalNumber(mechanismInputs.ejectorTravelMm)
  if (explicit !== null && explicit > 0) return explicit
  const strokes = object(mechanismInputs.strokes)
  const strokeTravel = optionalNumber(strokes.ejectionStrokeMm)
  if (strokeTravel !== null && strokeTravel > 0) return strokeTravel
  const ejection = object(design.ejection)
  const designTravel = optionalNumber(ejection.travelMm || ejection.strokeMm)
  if (designTravel !== null && designTravel > 0) return designTravel
  const product = object(design.product)
  const heightMm = finite(product.heightMm)
  if (heightMm > 0) return round(heightMm + 10, 1)
  return null
}

function checkLifter({ checks, lifters, undercuts, ejectorTravelMm }) {
  if (lifters.length === 0) {
    const boss = undercuts.filter((item) => text(item.kind) === 'boss').length
    if (boss > 0) {
      checks.push(check('lifter-stroke', '斜顶行程 / 顶出行程', 'warn',
        '分析识别到 ' + boss + ' 处横向凸台倒扣（kind=boss），但方案没有斜顶数据，需人工确认脱模方案'))
    } else {
      checks.push(check('lifter-stroke', '斜顶行程 / 顶出行程', 'pass', '方案未触发斜顶（无内部倒扣/凸台倒扣）', 0, null))
    }
    return
  }
  const rows = []
  const warnings = []
  const failures = []
  for (const lifter of lifters) {
    const id = text(lifter.id, 'lifter')
    const strokeMm = finite(lifter.strokeMm)
    const angleDeg = finite(lifter.angleDeg)
    if (strokeMm <= 0) {
      warnings.push(id + ' 缺少 strokeMm')
      continue
    }
    if (angleDeg > 0 && (angleDeg < LIFTER_MIN_DEG || angleDeg > LIFTER_MAX_DEG)) {
      warnings.push(id + ' 斜顶角度 ' + round(angleDeg, 1) + '° 超出 ' + LIFTER_MIN_DEG + '–' + LIFTER_MAX_DEG + '°')
    }
    if (ejectorTravelMm !== null && ejectorTravelMm > 0) {
      rows.push({ id, strokeMm, required: ejectorTravelMm })
      if (strokeMm < ejectorTravelMm) failures.push(id + ' 斜顶行程 ' + round(strokeMm, 1) + ' mm 小于顶出行程 ' + round(ejectorTravelMm, 1) + ' mm')
    } else {
      rows.push({ id, strokeMm, required: null })
      warnings.push(id + ' 缺少顶出行程基准，仅记录行程 ' + round(strokeMm, 1) + ' mm')
    }
    const motion = object(lifter.motion)
    if (motion.sweepVerified === false) failures.push(id + ' 斜顶头与型芯全行程让位未通过，禁止按当前方案开模')
    if (optionalNumber(motion.minClearanceMm) !== null && finite(motion.minClearanceMm) < SLIDER_CLEARANCE_LIMIT_MM) {
      failures.push(id + ' 运动最小间隙 ' + round(motion.minClearanceMm, 3) + ' mm < ' + SLIDER_CLEARANCE_LIMIT_MM + ' mm')
    }
  }
  const status = failures.length > 0 ? 'fail' : (warnings.length > 0 ? 'warn' : 'pass')
  const detail = '斜顶 ' + lifters.length + ' 组；'
    + rows.map((row) => row.id + ' 行程 ' + round1(row.strokeMm) + ' mm'
      + (row.required === null ? '' : ' / 顶出 ' + round1(row.required) + ' mm')).join('；')
    + (ejectorTravelMm !== null ? '（按顶出参考行程 ' + round(ejectorTravelMm, 1) + ' mm 比对，另核对弹簧压并余量）' : '')
    + (failures.length > 0 ? '；不足：' + failures.slice(0, 3).join('；') : '；行程满足顶出要求')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 3).join('；') : '')
  const minStroke = rows.length > 0 ? Math.min(...rows.map((row) => row.strokeMm)) : null
  checks.push(check('lifter-stroke', '斜顶行程 / 顶出行程', status, detail, minStroke, ejectorTravelMm))
}

function hotRunnerNozzles(hotRunner) {
  const list = []
  for (const nozzle of array(hotRunner.nozzles)) list.push(nozzle)
  for (const manifold of array(hotRunner.manifolds)) {
    for (const nozzle of array(manifold && manifold.nozzles)) list.push(nozzle)
  }
  return list.filter((item) => item && typeof item === 'object')
}

function hotRunnerValvePins(hotRunner) {
  const list = []
  for (const pin of array(hotRunner.valvePins)) list.push(pin)
  for (const manifold of array(hotRunner.manifolds)) {
    for (const pin of array(manifold && manifold.valvePins)) list.push(pin)
  }
  return list.filter((item) => item && typeof item === 'object')
}

/** 热流道是否真的启用：旧方案 plan.hotRunner 恒存在但 enabled=false，不能按字段存在判断。 */
function hotRunnerActive(hotRunner) {
  if (hotRunner.enabled === true) return true
  if (array(hotRunner.manifolds).length > 0) return true
  return hotRunnerNozzles(hotRunner).length > 0
}

function nozzlePoints(hotRunner) {
  const nozzles = hotRunnerNozzles(hotRunner)
  return nozzles.map((nozzle, index) => {
    const center = object(nozzle.center)
    return {
      id: text(nozzle.id, 'nozzle-' + (index + 1)),
      xMm: finite(nozzle.xMm, finite(center.xMm)),
      yMm: finite(nozzle.yMm, finite(center.yMm)),
      zTipMm: finite(nozzle.zTipMm),
      tipDiaMm: finite(nozzle.tipDiaMm),
      gateDiaMm: finite(nozzle.gateDiaMm),
      insertId: text(nozzle.insertId),
      clearanceToInsertMm: optionalNumber(nozzle.clearanceToInsertMm),
      hasCenter: Number.isFinite(Number(nozzle.xMm)) || Number.isFinite(Number(center.xMm)),
    }
  })
}

function checkNozzleCoaxial({ checks, hotRunner, gating, design }) {
  const nozzles = nozzlePoints(hotRunner)
  const hotRunnerDesign = text(object(design.gating).type) === 'hot-runner'
  if (nozzles.length === 0) {
    if (hotRunnerDesign) {
      checks.push(check('hot-runner-nozzle-coaxial', '热喷嘴 / 浇口同轴', 'warn',
        '设计浇注为热流道，但加工计划没有 nozzles 数据，无法校核喷嘴与浇口同轴'))
    } else {
      checks.push(check('hot-runner-nozzle-coaxial', '热喷嘴 / 浇口同轴', 'pass', '冷流道方案，未配置热喷嘴同轴校核', 0, NOZZLE_COAXIAL_LIMIT_MM))
    }
    return
  }
  const gates = array(object(gating).gates)
  const rows = []
  const problems = []
  const warnings = []
  for (const nozzle of nozzles) {
    if (!nozzle.hasCenter || (nozzle.xMm === 0 && nozzle.yMm === 0 && nozzles.length > 1)) {
      warnings.push(nozzle.id + ' 缺少喷嘴中心坐标')
      continue
    }
    let gate = null
    if (nozzle.insertId) gate = gates.find((item) => text(item && item.cavityLabel) === nozzle.insertId) || null
    if (!gate && gates.length === nozzles.length) {
      gate = gates[nozzles.indexOf(nozzle)] || null
    }
    if (!gate) {
      warnings.push(nozzle.id + ' 找不到对应浇口坐标')
      continue
    }
    const dx = Math.abs(nozzle.xMm - finite(gate.xMm))
    const dy = Math.abs(nozzle.yMm - finite(gate.yMm))
    const deviation = Math.sqrt(dx * dx + dy * dy)
    rows.push({ id: nozzle.id, deviation })
    if (deviation > NOZZLE_COAXIAL_LIMIT_MM) {
      problems.push(nozzle.id + ' 与浇口偏心 ' + round(deviation, 3) + ' mm（X ' + round(dx, 3) + ' / Y ' + round(dy, 3) + '）')
    }
  }
  const maxDeviation = rows.length > 0 ? Math.max(...rows.map((row) => row.deviation)) : null
  const status = problems.length > 0 ? 'fail' : (warnings.length > 0 ? 'warn' : 'pass')
  checks.push(check('hot-runner-nozzle-coaxial', '热喷嘴 / 浇口同轴', status,
    '热喷嘴 ' + nozzles.length + ' 支'
    + (maxDeviation === null ? '' : '，最大偏心 ' + round(maxDeviation, 3) + ' mm（要求 ≤ ' + NOZZLE_COAXIAL_LIMIT_MM + ' mm）')
    + (problems.length > 0 ? '；超差：' + problems.slice(0, 4).join('；') : '；喷嘴与浇口同轴')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 4).join('；') : ''),
    maxDeviation, NOZZLE_COAXIAL_LIMIT_MM))
}

function checkClash({ checks, hotRunner, design }) {
  if (!hotRunnerActive(hotRunner)) {
    checks.push(check('hot-runner-clash', '热流道碰撞 / 间隙', 'pass', '冷流道方案，未配置热流道实体', null, null))
    return
  }
  const clearances = object(hotRunner.clearances)
  const nozzles = nozzlePoints(hotRunner)
  const problems = []
  const warnings = []
  const rows = []
  const rules = [
    { key: 'nozzleToInsertMm', label: '喷嘴 / 镶件', min: 0 },
    { key: 'valvePinToNozzleMm', label: '阀针 / 喷嘴', min: 0.02 },
    { key: 'manifoldToScrewMm', label: '分流板 / 螺钉', min: 0.5 },
  ]
  for (const rule of rules) {
    const value = optionalNumber(clearances[rule.key])
    if (value === null) {
      warnings.push('缺少 ' + rule.label + ' 间隙值（' + rule.key + '）')
      continue
    }
    rows.push({ label: rule.label, key: rule.key, value })
    if (value < 0) problems.push(rule.label + ' 间隙 ' + round(value, 3) + ' mm < 0（干涉）')
    else if (value < rule.min) warnings.push(rule.label + ' 间隙 ' + round(value, 3) + ' mm 小于推荐 ' + rule.min + ' mm')
  }
  for (const nozzle of nozzles) {
    if (nozzle.clearanceToInsertMm === null) continue
    rows.push({ label: nozzle.id + ' / 镶件', key: 'clearanceToInsertMm', value: nozzle.clearanceToInsertMm })
    if (nozzle.clearanceToInsertMm < 0) problems.push(nozzle.id + ' 与镶件间隙 ' + round(nozzle.clearanceToInsertMm, 3) + ' mm < 0（干涉）')
    else if (nozzle.clearanceToInsertMm < 0.5) warnings.push(nozzle.id + ' 与镶件间隙 ' + round(nozzle.clearanceToInsertMm, 3) + ' mm 偏小')
  }
  const statusText = text(clearances.status).toLowerCase()
  if (statusText === 'fail' || statusText === 'clash') problems.push('加工计划标记热流道间隙状态 ' + statusText)
  else if (statusText === 'warn') warnings.push('加工计划标记热流道间隙状态 warn')
  const status = problems.length > 0 ? 'fail' : (warnings.length > 0 ? 'warn' : 'pass')
  const minValue = rows.length > 0 ? Math.min(...rows.map((row) => row.value)) : null
  checks.push(check('hot-runner-clash', '热流道碰撞 / 间隙', status,
    '分流板 / 喷嘴 / 阀针 / 螺钉间隙：'
    + (rows.length > 0 ? rows.map((row) => row.label + ' ' + round(row.value, 2)).join(' / ') + ' mm' : '未提供')
    + (problems.length > 0 ? '；干涉：' + problems.slice(0, 4).join('；') : '')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 4).join('；') : ''),
    minValue, 0))
}

function coolingBafflesOf(cooling, circuits) {
  const baffles = []
  const bubblers = []
  const seen = new Set()
  const push = (target, item, kind, circuitId) => {
    if (!item || typeof item !== 'object') return
    const id = text(item.id, kind + '-' + (target.length + 1))
    const key = kind + '|' + id
    if (seen.has(key)) return
    seen.add(key)
    target.push(Object.assign({ circuitId }, item))
  }
  for (const circuit of circuits) {
    for (const item of array(circuit.baffles)) push(baffles, item, 'baffle', text(circuit.id))
    for (const item of array(circuit.bubblers)) push(bubblers, item, 'bubbler', text(circuit.id))
  }
  // P1-A 同时在 cooling 顶层写汇总数组，缺 circuit 归属时也要能统计
  for (const item of array(cooling.baffles)) push(baffles, item, 'baffle', text(item && item.circuitId))
  for (const item of array(cooling.bubblers)) push(bubblers, item, 'bubbler', text(item && item.circuitId))
  return { baffles, bubblers }
}

function checkCooling({ checks, cooling, circuits }) {
  const { baffles, bubblers } = coolingBafflesOf(cooling, circuits)
  const junction = object(cooling.junctionBlock)
  const junctionCount = Object.keys(junction).length > 0 ? 1 : 0
  const problems = []
  const warnings = []
  const clearances = []
  const circuitClearance = optionalNumber(cooling.clearanceToInsertsMm)
  if (circuitClearance !== null) clearances.push(circuitClearance)
  for (const circuit of circuits) {
    const value = optionalNumber(circuit.clearanceToInsertsMm)
    if (value !== null) clearances.push(value)
  }
  for (const value of clearances) {
    if (value < 0) problems.push('隔水片/水路与镶件间隙 ' + round(value, 3) + ' mm < 0（穿破镶件）')
    else if (value < 0.5) warnings.push('与镶件间隙 ' + round(value, 3) + ' mm 偏小（推荐 ≥0.5 mm）')
  }
  for (const item of baffles.concat(bubblers)) {
    const id = text(item.id, 'baffle')
    const zTop = finite(item.zTopMm)
    const zBottom = finite(item.zBottomMm)
    const dia = finite(item.diaMm)
    if (zTop <= zBottom) warnings.push(id + ' 顶/底 Z 无效（' + round(zBottom, 1) + ' → ' + round(zTop, 1) + '）')
    if (dia <= 0) warnings.push(id + ' 直径缺失')
    if (item.xMm === undefined || item.yMm === undefined) warnings.push(id + ' 缺少平面坐标')
  }
  if (baffles.length + bubblers.length === 0) {
    if (circuits.length === 0) {
      warnings.push('加工计划没有冷却回路数据，隔水片/喷泉管校核降级')
    } else {
      warnings.push('方案未配置隔水片/喷泉管（常规直孔水路），如需深腔/型芯冷却需补')
    }
  }
  if (junctionCount === 0) {
    warnings.push('加工计划没有集水块/水排（junctionBlock）数据')
  } else {
    const size = object(junction.size)
    const width = finite(junction.widthMm, finite(size.xMm))
    const length = finite(junction.lengthMm, finite(size.yMm))
    const height = finite(junction.heightMm, finite(size.zMm))
    if (width <= 0 || length <= 0 || height <= 0) warnings.push('集水块尺寸数据不完整')
  }
  const minClearance = clearances.length > 0 ? Math.min(...clearances) : null
  const status = problems.length > 0 ? 'fail' : (warnings.length > 0 ? 'warn' : 'pass')
  checks.push(check('cooling-baffle-clearance', '隔水片 / 喷泉管 / 镶件间隙', status,
    '冷却回路 ' + circuits.length + ' 路；隔水片 ' + baffles.length + ' / 喷泉管 ' + bubblers.length + ' / 集水块 ' + junctionCount
    + '；最小与镶件间隙 ' + (minClearance === null ? '未提供' : round(minClearance, 3) + ' mm（要求 ≥0.5 mm，负值即穿破镶件）')
    + (problems.length > 0 ? '；问题：' + problems.slice(0, 3).join('；') : '')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 4).join('；') : ''),
    minClearance, 0.5))
}

function checkBom({ checks, design, plan, sliders, lifters, hotRunner, circuits, baffles, bubblers, junctionCount, mechanismInputs }) {
  const summary = object(design.mechanismSummary)
  const sliderBom = bomQty(design, isSliderBom)
  const lifterBom = bomQty(design, isLifterBom)
  const hotRunnerBom = bomQty(design, isHotRunnerBom)
  const junctionBom = bomQty(design, isJunctionBom)
  const nozzles = nozzlePoints(hotRunner)
  const valvePins = hotRunnerValvePins(hotRunner).length
  const problems = []
  const warnings = []
  if (Object.keys(summary).length > 0) {
    const hotRunnerSummary = object(summary.hotRunner)
    const pairs = [
      ['sliderCount', sliders.length, '滑块'],
      ['lifterCount', lifters.length, '斜顶'],
      ['circuitCount', circuits.length, '冷却回路'],
      ['circuits', circuits.length, '冷却回路'],
      ['baffleCount', baffles + bubblers, '隔水片/喷泉管'],
      ['baffles', baffles + bubblers, '隔水片/喷泉管'],
      ['hotRunnerNozzles', nozzles.length, '热喷嘴'],
    ]
    for (const [key, actual, label] of pairs) {
      if (summary[key] === undefined || summary[key] === null || typeof summary[key] === 'object') continue
      const expected = Math.round(finite(summary[key], 0))
      if (expected !== actual) problems.push('方案机构汇总的' + label + '数量为 ' + expected + '，与加工计划 ' + actual + ' 不一致')
    }
    const nozzleSummary = optionalNumber(hotRunnerSummary.nozzleCount)
    if (nozzleSummary !== null && nozzles.length > 0 && Math.round(nozzleSummary) !== nozzles.length) {
      problems.push('方案机构汇总的热喷嘴数量为 ' + Math.round(nozzleSummary) + '，与加工计划 ' + nozzles.length + ' 不一致')
    }
  } else {
    warnings.push('设计没有机构数量汇总，机构数量只能按加工计划与物料清单对照')
  }
  if (sliders.length > 0 && sliderBom === 0) problems.push('加工计划有 ' + sliders.length + ' 组滑块，但 BOM 没有滑块行')
  else if (sliders.length > 0 && sliderBom !== sliders.length) warnings.push('滑块 BOM ' + sliderBom + ' 行 / 加工计划 ' + sliders.length + ' 组不一致')
  if (lifters.length > 0 && lifterBom === 0) problems.push('加工计划有 ' + lifters.length + ' 组斜顶，但 BOM 没有斜顶行')
  else if (lifters.length > 0 && lifterBom !== lifters.length) warnings.push('斜顶 BOM ' + lifterBom + ' 行 / 加工计划 ' + lifters.length + ' 组不一致')
  const hotRunnerDeclared = hotRunnerActive(hotRunner) || text(object(design.gating).type) === 'hot-runner'
  const hotRunnerSummary = object(summary.hotRunner)
  const hotRunnerDeclaredByDesign = summary.hotRunner === true || hotRunnerSummary.enabled === true
  if (hotRunnerDeclared && nozzles.length > 0) {
    if (hotRunnerBom === 0) {
      if (hotRunnerDeclaredByDesign) problems.push('设计声明热流道且加工计划有 ' + nozzles.length + ' 支喷嘴，但 BOM 没有热流道行')
      else warnings.push('加工计划有热流道实体，但 BOM 没有热流道/分流板/喷嘴行')
    }
  }
  if (junctionCount > 0 && junctionBom === 0) warnings.push('加工计划有集水块/水排，但 BOM 没有对应行')
  const zeroRows = array(design.standardParts).filter((item) => Math.round(finite(item && item.qty)) <= 0).length
  if (zeroRows > 0) warnings.push('BOM 有 ' + zeroRows + ' 行数量为 0')
  const mechanismCount = sliders.length + lifters.length + nozzles.length
  if (mechanismCount === 0) {
    checks.push(check('mechanism-bom-consistency', '机构 BOM 一致性', zeroRows > 0 || warnings.length > 0 ? 'warn' : 'pass',
      '方案未触发滑块/斜顶/热流道，机构 BOM 校核不适用；BOM ' + array(design.standardParts).length + ' 行'
      + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 3).join('；') : ''),
      array(design.standardParts).length, null))
    return
  }
  const status = problems.length > 0 ? 'fail' : (warnings.length > 0 ? 'warn' : 'pass')
  checks.push(check('mechanism-bom-consistency', '机构 BOM 一致性', status,
    '滑块 ' + sliderBom + '/' + sliders.length + ' 组，斜顶 ' + lifterBom + '/' + lifters.length + ' 组，热流道 BOM ' + hotRunnerBom
    + ' 行 / 喷嘴 ' + nozzles.length + ' / 阀针 ' + valvePins + '，集水块 BOM ' + junctionBom + '/' + junctionCount
    + (summary.sliderCount !== undefined || summary.lifterCount !== undefined ? '；方案机构汇总与加工计划对照' : '')
    + (problems.length > 0 ? '；不一致：' + problems.slice(0, 4).join('；') : '')
    + (warnings.length > 0 ? '；注意：' + warnings.slice(0, 4).join('；') : ''),
    sliderBom + lifterBom, null))
}

/**
 * 执行机构校核。返回 { schema, checks, summary, mechanism, note }，不写文件。
 */
export function validateMechanism(input = {}) {
  const design = object(input.design)
  const plan = object(input.plan)
  const analysis = object(input.analysis)
  const plates = plateMap(plan)
  const footprint = moldFootprint(plan, design)
  const sliders = array(plan.sliders).filter((item) => item && typeof item === 'object')
  const lifters = array(plan.lifters).filter((item) => item && typeof item === 'object')
  const designSliders = array(design.sliders).filter((item) => item && typeof item === 'object')
  const hotRunner = object(plan.hotRunner)
  const cooling = object(plan.cooling)
  const circuits = array(cooling.circuits).filter((item) => item && typeof item === 'object')
  const mechanismInputs = object(plan.mechanismInputs)
  const undercuts = undercutsOf(design, analysis, plan)
  const ejectorTravelMm = ejectorTravelOf({ design, plan, mechanismInputs })
  const checks = []

  runCheck(checks, 'slider-stroke', STROKE_LABEL, () => {
    const list = []
    checkSliderStroke({ checks: list, sliders, designSliders, undercuts })
    return list[0]
  })
  runCheck(checks, 'slider-engagement', '侧型芯有效抽芯行程', () => checkSliderEngagement(sliders, designSliders))
  runCheck(checks, 'angle-pin-clearance', '斜导柱 / 模板间隙', () => {
    const list = []
    checkAnglePin({ checks: list, sliders, plates, footprint })
    return list[0]
  })
  runCheck(checks, 'slider-clearance', '滑块全行程最小间隙', () => {
    const list = []
    checkSliderClearance({ checks: list, sliders })
    return list[0]
  })
  runCheck(checks, 'lifter-stroke', '斜顶行程 / 顶出行程', () => {
    const list = []
    checkLifter({ checks: list, lifters, undercuts, ejectorTravelMm })
    return list[0]
  })
  runCheck(checks, 'hot-runner-nozzle-coaxial', '热喷嘴 / 浇口同轴', () => {
    const list = []
    checkNozzleCoaxial({ checks: list, hotRunner, gating: object(plan.gating), design })
    return list[0]
  })
  runCheck(checks, 'hot-runner-clash', '热流道碰撞 / 间隙', () => {
    const list = []
    checkClash({ checks: list, hotRunner, design })
    return list[0]
  })

  const coolingBaffles = coolingBafflesOf(cooling, circuits)
  const baffles = coolingBaffles.baffles.length
  const bubblers = coolingBaffles.bubblers.length
  const junctionCount = Object.keys(object(cooling.junctionBlock)).length > 0 ? 1 : 0
  runCheck(checks, 'cooling-baffle-clearance', '隔水片 / 喷泉管 / 镶件间隙', () => {
    const list = []
    checkCooling({ checks: list, cooling, circuits })
    return list[0]
  })
  runCheck(checks, 'mechanism-bom-consistency', '机构 BOM 一致性', () => {
    const list = []
    checkBom({ checks: list, design, plan, sliders, lifters, hotRunner, circuits, baffles, bubblers, junctionCount, mechanismInputs })
    return list[0]
  })

  const nozzles = nozzlePoints(hotRunner)
  const anglePins = sliders.filter((slider) => Object.keys(object(slider.anglePin)).length > 0).length
  const slideClearances = sliders
    .map((slider) => optionalNumber(object(slider.motion).minClearanceMm))
    .filter((value) => value !== null)
  const coaxialRows = checks.find((item) => item.id === 'hot-runner-nozzle-coaxial')
  const mechanism = {
    sliderCount: sliders.length,
    lifterCount: lifters.length,
    anglePinCount: anglePins,
    sliderStrokeMm: sliders.map((slider) => round(finite(slider.strokeMm), 1)),
    lifterStrokeMm: lifters.map((lifter) => round(finite(lifter.strokeMm), 1)),
    hotRunner: hotRunnerActive(hotRunner) || text(object(design.gating).type) === 'hot-runner',
    nozzleCount: nozzles.length,
    valvePinCount: hotRunnerValvePins(hotRunner).length,
    circuitCount: circuits.length,
    baffleCount: baffles,
    bubblerCount: bubblers,
    junctionBlockCount: junctionCount,
    minSliderClearanceMm: slideClearances.length > 0 ? round(Math.min(...slideClearances), 3) : null,
    minNozzleCoaxialMm: coaxialRows && coaxialRows.value !== null ? round(finite(coaxialRows.value), 3) : null,
    ejectorTravelMm,
    undercutCount: undercuts.length,
  }
  const summary = { pass: 0, warn: 0, fail: 0 }
  for (const item of checks) summary[item.status] = (summary[item.status] || 0) + 1
  return {
    schema: SCHEMA,
    checks,
    summary,
    mechanism,
    note: '机构校核为规则级工程检查（行程、角度、同轴、间隙、物料清单），不做运动学、热态间隙与机构强度仿真，不替代模具厂审图；警告与失败项需要人工复核。',
  }
}
