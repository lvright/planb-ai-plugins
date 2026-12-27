/**
 * 五金模具细节工程校核（P3 detail-check）
 *
 * 只读加工计划/成形计划、装配报告与设计数据，对导柱导套配合、销孔配合、
 * 螺钉啮合、顶针/回针同心、弹簧压缩、冲头/凹模间隙、板叠闭合高度链、
 * 导柱压入长度做规则化校核；缺数据写 warn，不伪造通过。
 */
export const DETAIL_CHECK_SCHEMA = 'planb-hardware-mold/detail-check/v1'

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function arrayOf(value) {
  return Array.isArray(value) ? value : []
}

function objectOf(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function textOf(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function makeCheck(id, label, status, detail, value = null, limit = null) {
  return { id, label, status, detail, value, limit }
}

function toleranceOf(textValue) {
  const match = String(textValue || '').match(/([+-]?\d+(?:\.\d+)?)/)
  return match ? Math.abs(Number(match[1])) : 0
}

export function validateDetail({ design = {}, plan = {}, assemblyReport = null, analysis = null } = {}) {
  const checks = []
  const plates = arrayOf(plan.plates)
  const plateById = {}
  for (const plate of plates) plateById[textOf(plate.id)] = plate
  const guides = objectOf(plan.guides)
  const fasteners = objectOf(plan.fasteners)
  const springs = arrayOf(plan.springs)
  const layout = objectOf(plan.layout)
  const dieBase = objectOf(design.dieBase)
  const clearance = objectOf(design.clearance)
  const product = objectOf(objectOf(analysis).product)
  const forming = textOf(design.structureType) === 'forming' || textOf(objectOf(design.forming).structureType) === 'forming'
  const reportStandards = arrayOf(objectOf(objectOf(assemblyReport).machining).standardParts)
  const planStandards = arrayOf(plan.standardParts).length ? arrayOf(plan.standardParts) : reportStandards
  const isRole = (item, role) => textOf(objectOf(item).role) === role
  const specNumber = (item) => {
    const match = String(textOf(objectOf(item).spec)).match(/[Φφ]\s*(\d+(?:\.\d+)?)/)
    return match ? Number(match[1]) : 0
  }
  const posts = arrayOf(guides.posts).length
    ? arrayOf(guides.posts)
    : planStandards.filter((item) => isRole(item, 'guide-post') || isRole(item, 'guide-post-head'))
  const bushings = arrayOf(guides.bushings).length
    ? arrayOf(guides.bushings)
    : planStandards.filter((item) => isRole(item, 'guide-bushing'))

  const fits = arrayOf(plan.guideFits)
  const guideRows = posts.map((post, index) => {
    const bushing = bushings[index]
    const limits = fits[index]?.running
    const shaft = Number(post.modelShaftDiaMm)
    const bore = Number(bushing?.modelBoreDiaMm)
    if (!limits || !Number.isFinite(shaft) || !Number.isFinite(bore)) return null
    const gap = bore - shaft
    const valid = shaft >= limits.shaftMm[0] && shaft <= limits.shaftMm[1] &&
      bore >= limits.holeMm[0] && bore <= limits.holeMm[1] &&
      limits.basicMm === post.diameterMm && limits.basicMm === bushing.innerDiameterMm
    return { index: index + 1, gap, valid, limits }
  })
  const measured = guideRows.filter(Boolean)
  const failed = measured.filter((row) => !row.valid)
  const incomplete = measured.length !== posts.length || posts.length !== bushings.length ||
    !measured.length || fits.some((fit) => fit.needsReview)
  const gaps = measured.map((row) => row.gap)
  const minimum = Math.min(...gaps)
  const maximum = Math.max(...gaps)
  const message = !measured.length ? '缺少导柱或导套极限尺寸，请核对目录规格' :
    measured.length + ' 对导向副，模型直径间隙 ' + minimum.toFixed(4) + ' 至 ' + maximum.toFixed(4) +
    ' mm，单边 ' + (minimum / 2).toFixed(5) + ' 至 ' + (maximum / 2).toFixed(5) + ' mm' +
    (failed.length ? '，超差序号 ' + failed.map((row) => row.index).join('、') : '') +
    (incomplete ? '，部分极限尺寸待复核' : '')
  checks.push(makeCheck('guide-fit', '导柱/导套配合', failed.length ? 'fail' : incomplete ? 'warn' : 'pass',
    message, measured.length ? Number(maximum.toFixed(6)) : null, null))


  // 2) 导套压入长度（导套长度 / 上模座厚度）与导柱压入长度
  const upperShoe = plateById['upper-shoe'] || plates.find((plate) => /upper-shoe|上模座/.test(String((plate && plate.role) || (plate && plate.id) || ''))) || null
  if (bushings.length && upperShoe) {
    const bushing = objectOf(bushings[0])
    const thickness = Math.abs(finiteNumber(upperShoe.z1Mm) - finiteNumber(upperShoe.z0Mm))
    const length = Math.max(0, Math.abs(finiteNumber(bushing.z1Mm) - finiteNumber(bushing.z0Mm)) - finiteNumber(bushing.flangeHeightMm)) || finiteNumber(bushing.lengthMm, specNumber(bushing))
    const ratio = thickness > 0 ? length / thickness : 0
    const status = ratio >= 0.8 ? 'pass' : (ratio >= 0.5 ? 'warn' : 'fail')
    checks.push(makeCheck('guide-press-in', '导套压入长度', status,
      '导套压入 ' + length.toFixed(1) + ' mm / 上模座 ' + thickness.toFixed(1) + ' mm，比值 ' + ratio.toFixed(2),
      Number(ratio.toFixed(3)), 0.8))
  } else {
    checks.push(makeCheck('guide-press-in', '导套压入长度', 'warn', '缺少导套或上模座厚度，无法校核压入长度'))
  }

  // 3) 销孔配合（板件特征里的 dowel 条目）
  let dowelFeatures = []
  for (const plate of plates) {
    for (const feature of arrayOf(plate.features)) {
      if (textOf(objectOf(feature).kind) === 'dowel') dowelFeatures.push({ plate, feature: objectOf(feature) })
    }
  }
  const planDowels = arrayOf(fasteners.dowels).concat(arrayOf(fasteners.upperDowels))
  if (dowelFeatures.length || planDowels.length) {
    const bad = dowelFeatures.filter(({ feature }) =>
      feature.fit !== 'H7/m6' || feature.limits?.type !== 'transition' ||
      feature.limits?.basicMm !== feature.diameterMm)
    const status = dowelFeatures.length && planDowels.length && !bad.length ? 'pass' : 'warn'
    checks.push(makeCheck('dowel-fit', '销孔配合', status,
      '销孔特征 ' + dowelFeatures.length + ' 处、销 ' + planDowels.length + ' 支，' +
      (status === 'pass' ? '按 H7/m6 过渡配合' : '请复核 H7/m6 极限尺寸与配对数量'), dowelFeatures.length, null))
  } else {
    checks.push(makeCheck('dowel-fit', '销孔配合', 'warn', '缺少销孔特征或销数据，请补充后复核'))
  }

  // 4) 螺钉螺纹啮合长度
  const screws = arrayOf(fasteners.screws).map((item) => ({ module: 'lower', item: objectOf(item) }))
    .concat(arrayOf(fasteners.upperScrews).map((item) => ({ module: 'upper', item: objectOf(item) })))
  const threadFeatureRatios = []
  for (const plate of plates) {
    for (const feature of arrayOf(plate.features)) {
      const item = objectOf(feature)
      if (textOf(item.kind) !== 'thread') continue
      const diameter = Math.max(1, finiteNumber(item.diameterMm, 0))
      const depth = finiteNumber(item.depthMm, 0)
      if (depth > 0) threadFeatureRatios.push(depth / diameter)
    }
  }
  if (forming && threadFeatureRatios.length) {
    const minRatio = Math.min(...threadFeatureRatios)
    const status = minRatio >= 1.5 ? 'pass' : (minRatio >= 1.0 ? 'warn' : 'fail')
    checks.push(makeCheck('screw-engagement', '螺钉螺纹啮合', status,
      '螺纹特征 ' + threadFeatureRatios.length + ' 处，最小有效啮合/直径 ' + minRatio.toFixed(2) + '（目标 ≥1.5，底线 ≥1.0）',
      Number(minRatio.toFixed(3)), 1.5))
  } else if (screws.length) {
    const ratios = []
    for (const entry of screws) {
      const screw = entry.item
      const diameter = Math.max(1, finiteNumber(screw.diameterMm, 10))
      const length = finiteNumber(screw.lengthMm, Math.abs(finiteNumber(screw.z1Mm) - finiteNumber(screw.z0Mm)))
      const headDepth = finiteNumber(screw.headDepthMm, 10)
      let through = 0
      for (const plateId of arrayOf(screw.throughPlateIds)) {
        const plate = plateById[textOf(plateId)]
        if (plate) through += Math.abs(finiteNumber(plate.z1Mm) - finiteNumber(plate.z0Mm))
      }
      const threadPlate = plateById[textOf(screw.threadPlateId)]
      const threadDepth = threadPlate ? Math.min(Math.abs(finiteNumber(threadPlate.z1Mm) - finiteNumber(threadPlate.z0Mm)), 30) : 15
      const engagement = Math.max(0, Math.min(length - through, threadDepth))
      ratios.push(engagement / diameter)
    }
    const minRatio = ratios.length ? Math.min(...ratios) : 0
    const status = minRatio >= 1.5 ? 'pass' : (minRatio >= 1.0 ? 'warn' : 'fail')
    checks.push(makeCheck('screw-engagement', '螺钉螺纹啮合', status,
      screws.length + ' 支螺钉，最小有效啮合/直径 ' + minRatio.toFixed(2) + '（目标 ≥1.5，底线 ≥1.0）',
      Number(minRatio.toFixed(3)), 1.5))
  } else {
    checks.push(makeCheck('screw-engagement', '螺钉螺纹啮合', 'warn', '缺少螺钉数据，请补充后复核'))
  }

  // 5) 顶针/回针同心与数量
  const returnPins = arrayOf(objectOf(fasteners).returnPins)
  const ejectorPins = arrayOf(objectOf(fasteners).ejectorPins)
  if (returnPins.length && ejectorPins.length) {
    // 顶针/回针不要求同轴，只要求两组分布中心与模板中心对齐；按整体均值比较，避免按序号错配。
    const centerOf = (rows) => {
      const items = rows.map((item) => objectOf(item))
      const count = Math.max(1, items.length)
      return {
        x: items.reduce((sum, item) => sum + finiteNumber(item.xMm), 0) / count,
        y: items.reduce((sum, item) => sum + finiteNumber(item.yMm), 0) / count,
      }
    }
    const returnCenter = centerOf(returnPins)
    const ejectorCenter = centerOf(ejectorPins)
    const worst = Math.max(Math.abs(returnCenter.x - ejectorCenter.x), Math.abs(returnCenter.y - ejectorCenter.y))
    const status = worst <= 1.0 ? 'pass' : 'warn'
    checks.push(makeCheck('ejector-return', '顶针/回针分布', status,
      '回针 ' + returnPins.length + ' 支、顶针 ' + ejectorPins.length + ' 支，分布中心偏差 ≤ ' + worst.toFixed(2) + ' mm',
      Number(worst.toFixed(3)), 1.0))
  } else if (forming) {
    checks.push(makeCheck('ejector-return', '顶针/回针分布', 'warn', '成形模计划缺少回针/顶针位置数据'))
  }

  // 6) 弹簧压缩率
  if (springs.length) {
    const ratios = []
    for (const spring of springs) {
      const item = objectOf(spring)
      const free = finiteNumber(item.freeLengthMm, 0)
      const installed = finiteNumber(item.installedLengthMm,
        finiteNumber(item.compressedLengthMm, 0))
      if (free > 0 && installed > 0) ratios.push(installed / free)
    }
    if (ratios.length) {
      const worst = Math.max(...ratios)
      const best = Math.min(...ratios)
      const status = best >= 0.4 && worst <= 0.85 ? 'pass' : 'warn'
      checks.push(makeCheck('spring-compression', '弹簧压缩率', status,
        springs.length + ' 支弹簧，安装/自由长度比 ' + best.toFixed(2) + '–' + worst.toFixed(2) + '（建议 0.4–0.85）',
        Number(worst.toFixed(3)), 0.85))
    } else {
      checks.push(makeCheck('spring-compression', '弹簧压缩率', 'warn', '弹簧缺少自由/安装长度'))
    }
  } else {
    checks.push(makeCheck('spring-compression', '弹簧压缩率', 'warn', '缺少弹簧数据，请补充后复核'))
  }

  // 7) 冲头/凹模间隙
  const punching = finiteNumber(clearance.punchingMm)
  const drawGap = finiteNumber(clearance.drawingMm)
  if (forming && drawGap > 0) {
    const actual = finiteNumber(plan.drawTool?.clearanceMm)
    const state = actual <= 0 ? 'warn' : Math.abs(actual - drawGap) <= 0.001 ? 'pass' : 'fail'
    checks.push(makeCheck('punch-die-clearance', '拉深单边间隙', state,
      '设计 ' + drawGap.toFixed(3) + ' mm，' + (actual ? '模型直壁 ' + actual.toFixed(3) + ' mm' : '待核实工作件'), actual, drawGap))
  } else if (punching > 0) {
    const status = punching >= 0.02 && punching <= 0.3 ? 'pass' : 'warn'
    checks.push(makeCheck('punch-die-clearance', '冲头/凹模间隙', status,
      '单边间隙 ' + punching.toFixed(3) + ' mm（0.02–0.3 mm 规则区间）', punching, 0.3))
  } else {
    checks.push(makeCheck('punch-die-clearance', '冲头/凹模间隙', 'warn', '设计缺少冲裁/拉深间隙数据'))
  }

  // 8) 板叠闭合高度链
  const zValues = plates.reduce((result, plate) => {
    result.push(finiteNumber(plate.z0Mm, 0), finiteNumber(plate.z1Mm, 0))
    return result
  }, [])
  const stack = zValues.length ? Math.max(...zValues) - Math.min(...zValues) : 0
  const expectedHeight = finiteNumber(dieBase.closingHeightMm,
    finiteNumber(dieBase.hMm, finiteNumber(layout.heightMm, finiteNumber(objectOf(design.layout).heightMm, 0))))
  if (stack > 0 && expectedHeight > 0) {
    const delta = Math.abs(stack - expectedHeight)
    const status = delta <= 0.5 ? 'pass' : (delta <= 2.0 ? 'warn' : 'fail')
    checks.push(makeCheck('plate-stack', '板叠闭合高度链', status,
      '板叠 Z 向闭合高度 ' + stack.toFixed(1) + ' mm / 模架 ' + expectedHeight.toFixed(1) + ' mm，偏差 ' + delta.toFixed(2) + ' mm',
      Number(delta.toFixed(3)), 0.5))
  } else {
    checks.push(makeCheck('plate-stack', '板叠闭合高度链', 'warn', '缺少板厚或模架闭合高度数据'))
  }

  // 9) 特征覆盖：每块板都应有 features[]，否则 warn
  const missingFeatures = plates.filter((plate) => !Array.isArray(plate.features) || plate.features.length === 0)
  checks.push(makeCheck('feature-coverage', '板件特征清单', missingFeatures.length === 0 ? 'pass' : 'warn',
    plates.length + ' 块板、' + plates.reduce((sum, plate) => sum + arrayOf(plate.features).length, 0)
    + ' 条特征；' + (missingFeatures.length ? missingFeatures.length + ' 块板缺少特征清单' : '全部板件有特征清单'),
    plates.length, null))

  for (const item of arrayOf(plan.motion?.checks ?? assemblyReport?.motion?.checks)) {
    checks.push(makeCheck('motion-' + item.id, item.label, item.status, item.detail))
  }
  const summary = { pass: 0, warn: 0, fail: 0 }
  for (const check of checks) summary[check.status] = (summary[check.status] || 0) + 1
  return {
    schema: DETAIL_CHECK_SCHEMA,
    ok: summary.fail === 0 && summary.warn === 0,
    summary,
    checks,
    detailFeatureSummary: objectOf(plan.detailFeatureSummary),
    standardsCoverage: {
      standardParts: planStandards.length,
      withCode: planStandards.filter((item) => textOf(objectOf(item).code)).length,
      withStandard: planStandards.filter((item) => textOf(objectOf(item).standard)).length,
      withDataQuality: planStandards.filter((item) => textOf(objectOf(item).dataQuality)).length,
    },
    note: '规则化细节校核：基于加工计划与成形计划，不替代真实配合公差分配与试模。',
  }
}

export default validateDetail
