/**
 * P0 结构校核：从设计、加工计划与装配报告推导可解释的工程检查项。
 *
 * 只做规则级一致性/配合/行程校核，不替代模具厂审图；缺少字段时降级为 warn，
 * 明确 mismatch 时才 fail，保证不会因为数据不足阻断出图。
 */
const SCHEMA = 'planb-mold/assembly-validation/v1'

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

function check(id, label, status, detail, value, limit) {
  return { id, label, status, detail, value: value === undefined ? null : value, limit: limit === undefined ? null : limit }
}

function plateThicknessMap(plan) {
  const layout = object(plan.layout)
  const map = {}
  for (const plate of array(layout.plates)) {
    if (!plate || typeof plate !== 'object') continue
    map[String(plate.id || '')] = {
      id: String(plate.id || ''),
      role: String(plate.role || ''),
      thicknessMm: finite(plate.thicknessMm),
      nestedIn: plate.nestedIn,
      zTopMm: finite(plate.zTopMm),
      zBottomMm: finite(plate.zBottomMm),
    }
  }
  return map
}

function findBomQty(design, matcher) {
  let total = 0
  for (const item of array(design.standardParts)) {
    if (!item || typeof item !== 'object') continue
    if (matcher(item) !== true) continue
    total += Math.max(0, Math.round(finite(item.qty, 0)))
  }
  return total
}

function isGuidePin(item) {
  const name = text(item.name)
  return name.includes('导柱') && !name.includes('顶针板') && !name.includes('斜导柱')
    && item.geometry?.componentType !== 'angle-pin'
}

function isReturnPin(item) {
  return text(item.name).includes('回针')
}

function isEjectorPin(item) {
  const name = text(item.name)
  return name === '顶针' || name.startsWith('顶针 ') || (name.includes('顶针') && !name.includes('板'))
}

function isSpring(item) {
  return text(item.name).includes('弹簧')
}

function isScrew(item) {
  const name = text(item.name)
  return name.includes('螺钉') && !name.includes('吊环')
}

/**
 * 执行结构校核。返回 { schema, checks, summary, planStats }，不写文件。
 */
export function validateAssembly(input = {}) {
  const design = object(input.design)
  const plan = object(input.plan)
  const report = object(input.assemblyReport)
  const layout = object(plan.layout)
  const moldBase = object(design.moldBase)
  const plates = plateThicknessMap(plan)
  const checks = []

  // 板叠总高与模架高度
  const plateSum = Object.values(plates).filter(plate => !plates[plate.nestedIn]).reduce((sum, plate) => sum + plate.thicknessMm, 0)
  const layoutHeight = finite(layout.heightMm, finite(moldBase.heightMm, plateSum))
  if (plateSum > 0 && layoutHeight > 0) {
    const delta = round(Math.abs(plateSum - layoutHeight), 2)
    checks.push(check('plate-stack', '板叠总高', delta <= 0.5 ? 'pass' : 'fail',
      '承压板叠总高 ' + round(plateSum, 2) + ' mm，模架高度 ' + round(layoutHeight, 2) + ' mm，差值 ' + delta + ' mm',
      round(plateSum, 2), round(layoutHeight, 2)))
  } else {
    checks.push(check('plate-stack', '板叠总高', 'warn', '加工计划缺少模板厚度或模架高度，无法校核'))
  }

  // 导柱
  const guidePins = array(plan.guidePins)
  const expectedGuideCount = Math.max(2, Math.round(finite(object(moldBase.guide).count, guidePins.length || 4)))
  if (guidePins.length > 0) {
    let status = guidePins.length === expectedGuideCount ? 'pass' : 'warn'
    const items = guidePins.map((pin) => {
      const dia = finite(pin.diaMm)
      const shaft = finite(pin.shaftLengthMm)
      const head = finite(pin.headDiaMm)
      return { dia, shaft, head, ok: dia > 0 && shaft >= dia * 1.5 && head > dia }
    })
    if (items.some((item) => item.ok !== true)) status = 'warn'
    const ratio = items.map((item) => (item.dia > 0 ? round(item.shaft / item.dia, 2) : 0))
    checks.push(check('guide-pin-engagement', '导柱有效啮合', status,
      '导柱 ' + guidePins.length + ' 支（设计 ' + expectedGuideCount + '）；杆长/直径 ' + ratio.join(' / ') + '，要求 ≥1.5；头部直径 > 杆径',
      guidePins.length, expectedGuideCount))
  } else {
    checks.push(check('guide-pin-engagement', '导柱有效啮合', 'warn', '加工计划没有导柱数据'))
  }

  // 导套压入
  const bushings = array(plan.guideBushings)
  if (bushings.length > 0) {
    let status = 'pass'
    const details = []
    for (const bushing of bushings) {
      const plate = plates[String(bushing.plateId || '')]
      const outer = finite(bushing.outerDiaMm)
      const bore = finite(bushing.boreDiaMm)
      const length = finite(bushing.lengthMm)
      const wall = plate && plate.thicknessMm > 0 ? length / plate.thicknessMm : 0
      if (!(outer > bore && bore > 0 && wall >= 0.8)) status = 'warn'
      details.push(round(length, 1) + '/' + round(plate ? plate.thicknessMm : 0, 1))
    }
    checks.push(check('guide-bushing-press', '导套压入长度', status,
      '导套 ' + bushings.length + ' 件；长度/板厚 ' + details.slice(0, 8).join(' / ') + '，要求 ≥0.8 且外径 > 内径',
      bushings.length, null))
  } else {
    checks.push(check('guide-bushing-press', '导套压入长度', 'warn', '加工计划没有导套数据'))
  }

  // 螺钉啮合
  const screws = array(plan.screws)
  if (screws.length > 0) {
    let status = 'pass'
    const ratios = []
    for (const screw of screws) {
      const dia = finite(screw.threadDiaMm)
      const depth = finite(screw.threadDepthMm, finite(screw.lengthMm) - finite(screw.headDepthMm))
      const ratio = dia > 0 ? depth / dia : 0
      ratios.push(round(ratio, 2))
      if (!(ratio >= 1.0)) status = 'warn'
    }
    const minRatio = ratios.length > 0 ? Math.min(...ratios) : 0
    checks.push(check('screw-engagement', '螺钉螺纹啮合', status,
      '螺钉 ' + screws.length + ' 支；最小有效螺纹/直径 ' + minRatio + '，目标 ≥1.5，底线 ≥1.0',
      minRatio, 1.5))
  } else {
    checks.push(check('screw-engagement', '螺钉螺纹啮合', 'warn', '加工计划没有螺钉数据'))
  }

  // 回针与顶针
  const returnPins = array(plan.returnPins)
  if (returnPins.length > 0) {
    const bad = returnPins.some((pin) => finite(pin.diaMm) <= 0 || finite(pin.lengthMm) <= 0)
    checks.push(check('return-pin', '回针复位', bad ? 'warn' : 'pass',
      '回针 ' + returnPins.length + ' 支；直径/长度 ' + returnPins.slice(0, 4).map((pin) => round(finite(pin.diaMm), 1) + '×' + round(finite(pin.lengthMm), 1)).join(' / '),
      returnPins.length, 4))
  } else {
    checks.push(check('return-pin', '回针复位', 'warn', '加工计划没有回针数据'))
  }
  const ejectorPins = array(plan.ejectorPins)
  if (ejectorPins.length > 0) {
    const bad = ejectorPins.some((pin) => finite(pin.diaMm) <= 0 || finite(pin.lengthMm) <= 0)
    const bomQty = findBomQty(design, isEjectorPin)
    const status = bad ? 'warn' : (bomQty > 0 && bomQty !== ejectorPins.length ? 'warn' : 'pass')
    checks.push(check('ejector-pins', '顶针布置', status,
      '加工计划 ' + ejectorPins.length + ' 支；BOM 顶针 ' + bomQty + ' 支；直径/长度 ' + ejectorPins.slice(0, 4).map((pin) => round(finite(pin.diaMm), 1) + '×' + round(finite(pin.lengthMm), 1)).join(' / '),
      ejectorPins.length, bomQty || null))
  } else {
    checks.push(check('ejector-pins', '顶针布置', 'warn', '加工计划没有顶针数据'))
  }

  // 弹簧压缩
  const springs = array(plan.springs)
  if (springs.length > 0) {
    const ratios = []
    let status = 'pass'
    const blocked = springs.filter((spring) => spring.travelInsufficient)
    for (const spring of springs) {
      const free = finite(spring.freeLengthMm)
      const compressed = finite(spring.compressedLengthMm, finite(spring.installedLengthMm))
      if (free > 0 && compressed > 0) {
        const ratio = compressed / free
        ratios.push(round(ratio, 3))
        if (ratio < 0.6 || ratio > 0.85) status = 'warn'
      }
    }
    if (blocked.length > 0) status = 'warn'
    checks.push(check('spring-compression', '弹簧压缩率', ratios.length > 0 ? status : 'warn',
      ratios.length > 0
        ? '安装长度/自由长度 ' + ratios.join(' / ') + '，合理区间 0.60–0.85（压缩率 15–40%）'
          + (blocked.length > 0 ? '。压并前最小余量 ' + Math.min(...blocked.map((item) => item.travelToSolidMm))
            + ' mm，目标顶出 ' + Math.max(...blocked.map((item) => item.requiredTravelMm)) + ' mm，须重选弹簧，禁止按当前方案开模' : '')
        : '计划缺少弹簧安装/压缩长度，按自由长度 ' + springs.map((spring) => round(finite(spring.freeLengthMm), 1)).join(' / ') + ' mm 记录，需补安装长度校核',
      ratios.length > 0 ? ratios[0] : null, '0.60–0.85'))
    if (blocked.length > 0) checks.at(-1).blocking = true
  } else {
    checks.push(check('spring-compression', '弹簧压缩率', 'warn', '加工计划没有弹簧数据'))
  }

  // 定位圈与浇口套同轴
  const locatingRing = object(plan.locatingRing)
  const sprueBushing = object(plan.sprueBushing)
  if (Object.keys(locatingRing).length > 0 && Object.keys(sprueBushing).length > 0) {
    const ringCenter = object(locatingRing.center)
    const sprueCenter = object(sprueBushing.center)
    const dx = Math.abs(finite(ringCenter.xMm) - finite(sprueCenter.xMm))
    const dy = Math.abs(finite(ringCenter.yMm) - finite(sprueCenter.yMm))
    checks.push(check('sprue-coaxial', '定位圈 / 浇口套同轴', dx <= 0.5 && dy <= 0.5 ? 'pass' : 'fail',
      '中心偏差 X ' + round(dx, 2) + ' / Y ' + round(dy, 2) + ' mm，要求 ≤0.5 mm',
      round(Math.max(dx, dy), 2), 0.5))
  } else {
    checks.push(check('sprue-coaxial', '定位圈 / 浇口套同轴', 'warn', '缺少定位圈或浇口套数据'))
  }

  // KO 孔
  const koHoles = array(plan.koHoles)
  if (koHoles.length > 0) {
    const bad = koHoles.some((hole) => finite(hole.diaMm) < 16 || finite(hole.diaMm) > 80)
    const countOk = koHoles.length >= 1 && koHoles.length <= 4
    checks.push(check('ko-holes', 'KO 顶出孔', bad || !countOk ? 'warn' : 'pass',
      'KO 孔 ' + koHoles.length + ' 个，直径 ' + koHoles.map((hole) => round(finite(hole.diaMm), 1)).join(' / ') + ' mm',
      koHoles.length, '1–4 个 · Φ16–80'))
  } else {
    checks.push(check('ko-holes', 'KO 顶出孔', 'warn', '加工计划没有 KO 孔数据'))
  }

  // 水路件不超出模架
  const waterFittings = array(plan.waterFittings)
  const moldWidth = finite(layout.widthMm, finite(moldBase.wMm))
  const moldLength = finite(layout.lengthMm, finite(moldBase.lMm))
  if (waterFittings.length > 0 && moldWidth > 0 && moldLength > 0) {
    let outside = 0
    for (const fitting of waterFittings) {
      const x = Math.abs(finite(fitting.xMm))
      const y = Math.abs(finite(fitting.yMm))
      if (x > moldWidth / 2 + 5 || y > moldLength / 2 + 5) outside += 1
    }
    checks.push(check('water-fitting-clearance', '水路件外框间隙', outside === 0 ? 'pass' : 'warn',
      '水路件 ' + waterFittings.length + ' 件，超出模架外框 ' + outside + ' 件', outside, 0))
  } else {
    checks.push(check('water-fitting-clearance', '水路件外框间隙', 'warn', '加工计划没有水路件数据'))
  }

  // 支撑柱
  const supportPillars = array(plan.supportPillars)
  if (supportPillars.length > 0) {
    const bad = supportPillars.some((pillar) => finite(pillar.diaMm) <= 0)
    checks.push(check('support-pillars', '支撑柱', bad ? 'warn' : 'pass',
      '支撑柱 ' + supportPillars.length + ' 支', supportPillars.length, null))
  } else {
    checks.push(check('support-pillars', '支撑柱', 'warn', '加工计划没有支撑柱数据（长宽 ≥350 mm 建议补）'))
  }

  // BOM 与计划一致
  const standardParts = array(design.standardParts)
  if (standardParts.length > 0) {
    const zeroQty = standardParts.filter((item) => Math.round(finite(item.qty)) <= 0).length
    const emptySpec = standardParts.filter((item) => text(item.spec) === '' && text(item.name) === '').length
    const guideBom = findBomQty(design, isGuidePin)
    const returnBom = findBomQty(design, isReturnPin)
    const springBom = findBomQty(design, isSpring)
    const screwBom = findBomQty(design, isScrew)
    let status = zeroQty > 0 || emptySpec > 0 ? 'warn' : 'pass'
    if (guideBom > 0 && guidePins.length > 0 && guideBom !== guidePins.length) status = 'warn'
    if (returnBom > 0 && returnPins.length > 0 && returnBom !== returnPins.length) status = 'warn'
    if (springBom > 0 && springs.length > 0 && springBom !== springs.length) status = 'warn'
    checks.push(check('bom-consistency', 'BOM 与装配一致', status,
      'BOM ' + standardParts.length + ' 行；导柱 ' + guideBom + '/' + guidePins.length
        + '，回针 ' + returnBom + '/' + returnPins.length
        + '，弹簧 ' + springBom + '/' + springs.length
        + '，螺钉 ' + screwBom + '/' + screws.length,
      standardParts.length, null))
  } else {
    checks.push(check('bom-consistency', 'BOM 与装配一致', 'warn', '设计没有标准件 BOM'))
  }

  // 数据来源
  const library = object(moldBase.library)
  const source = text(library.source)
  const quality = text(library.dataQuality)
  checks.push(check('library-source', '模架数据来源', source !== '' ? 'pass' : 'warn',
    source !== '' ? text(library.brand) + ' ' + text(library.series) + ' / ' + source + '（' + (quality === 'vendor' ? '供应商数据' : '参考数据') + '）' : '缺少模架数据来源',
    null, null))

  // 干涉
  const interference = object(report.interference)
  const unexpected = array(interference.unexpected).length
  const expected = array(interference.expectedContacts).length
  checks.push(check('interference', '非预期干涉', unexpected === 0 ? 'pass' : 'warn',
    '检查 ' + Math.round(finite(interference.checkedPairs)) + ' 对；预期接触 ' + expected + ' 对；非预期 ' + unexpected + ' 对',
    unexpected, 0))

  // 装配零件与计划一致
  const planStats = object(plan.stats)
  const expectedParts = Math.round(finite(planStats.parts, 0))
  const actualParts = Math.round(finite(report.partsCount, 0))
  if (expectedParts > 0 && actualParts > 0) {
    checks.push(check('parts-consistency', '装配零件与计划', expectedParts === actualParts ? 'pass' : 'warn',
      '计划 ' + expectedParts + ' 件；装配 ' + actualParts + ' 件', actualParts, expectedParts))
  } else {
    checks.push(check('parts-consistency', '装配零件与计划', 'warn', '缺少计划/装配零件数，无法核对'))
  }

  const summary = { pass: 0, warn: 0, fail: 0 }
  for (const item of checks) summary[item.status] = (summary[item.status] || 0) + 1
  return {
    schema: SCHEMA,
    generatedAt: new Date().toISOString(),
    checks,
    summary,
    note: '结构校核为规则级工程检查，不替代模具厂审图；警告与失败项需人工复核。',
  }
}
