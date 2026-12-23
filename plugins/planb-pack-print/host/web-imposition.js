import { validateImposition } from './layout-check.js'

function round(value, digits = 3) {
  return Number(value.toFixed(digits))
}

function methodsFor(spec, catalog) {
  const stock = catalog.getBoard(spec.boardId)
  const colors = spec.processColors + spec.spotColors.length
  const order = ['web-digital', 'web-flexo', 'gravure']
  const available = order.map((id) => catalog.getPrintMethod(id)).filter((method) =>
    method && stock.printMethods.includes(method.id)
      && (spec.printMethod === 'auto' || spec.printMethod === method.id)
      && colors <= method.maxColors && !(method.id === 'web-digital' && spec.spotColors.length))
  if (!available.length) throw new Error('卷材、色组或专色与指定印刷方式不兼容。卷筒数码仅支持工艺四色，专色请选择柔印或凹印。')
  // 达到建议起订量的工艺优先，短单时保留幅宽能容纳展开图的其他工艺。
  const eligible = available.filter((method) => spec.quantity >= method.minQuantity)
  return [...eligible.reverse(), ...available.filter((method) => spec.quantity < method.minQuantity)]
}

function evaluateWeb(spec, flat, webWidthMm, method) {
  if (webWidthMm < method.minWebMm || webWidthMm > method.maxWebMm) return null
  const clearanceMm = 2 * spec.bleedMm + spec.gapMm
  const lanePitchMm = round(flat.widthMm + clearanceMm)
  const minPitch = round(flat.heightMm + clearanceMm)
  const lanes = Math.floor((webWidthMm - spec.marginMm * 2 + 1e-6) / lanePitchMm)
  if (lanes < 1) return null
  const repeatMm = spec.repeatMm ?? round(Math.ceil(method.minRepeatMm / minPitch) * minPitch)
  const rows = Math.floor((repeatMm + 1e-6) / minPitch)
  if (rows < 1 || repeatMm < method.minRepeatMm || repeatMm > method.maxRepeatMm) return null
  const pitchMm = repeatMm / rows
  const ups = lanes * rows
  const netRepeats = Math.ceil(spec.quantity / ups)
  const spoilagePct = round(method.spoilagePct + spec.spotColors.length * 0.2, 2)
  const runRepeats = Math.ceil(netRepeats * (100 + spoilagePct) / 100 - 1e-8)
  const setupRepeats = spec.processColors + spec.spotColors.length > 0 ? Math.ceil(method.setupLengthM * 1000 / repeatMm) : 0
  const grossRepeats = runRepeats + setupRepeats
  const length = (count) => round(repeatMm * count / 1000, 6)
  const sheetAreaM2 = round(webWidthMm * repeatMm / 1e6, 9)
  const pieceAreaM2 = flat.metrics.dielineAreaMm2 / 1e6
  const utilizationPct = round(ups * pieceAreaM2 / sheetAreaM2 * 100, 2)
  // 标签保留两侧底纸，制袋时需将每条膜的纵向余料全部切除。
  const laneWidthMm = spec.family === 'label' ? lanePitchMm : flat.widthMm
  const trimEachMm = round((webWidthMm - (lanes - 1) * lanePitchMm - laneWidthMm) / 2, 5)
  return {
    webWidthMm, repeatMm, pitchMm, laneWidthMm, lanePitchMm, lanes, rows, ups,
    netRepeats, runRepeats, setupRepeats, grossRepeats, spoilagePct,
    netLengthM: length(netRepeats), runLengthM: length(runRepeats),
    setupLengthM: length(setupRepeats), grossLengthM: length(grossRepeats),
    trimEachMm, sheetAreaM2, pieceAreaM2, utilizationPct,
  }
}

/** 展开图的纵轴与走料方向一致，版周内的每一步均保留独立出血和裁切余量。 */
export function buildWebImposition(box, spec, catalog) {
  if (spec.printSides !== 1) throw new Error('卷材仅支持单面印刷。袋体正背面已包含在同一展开图上。')
  if (spec.layoutMode === 'nest' || (spec.sheetParent && spec.sheetParent !== 'auto')) {
    throw new Error('卷材需按走料方向逐道排版，请取消异形排样和单张开纸规格。')
  }
  const flat = box.flat
  const widths = spec.webWidthMm == null ? catalog.SHEETS_DATA.webStocks[spec.family] : [spec.webWidthMm]
  let candidates = []
  let method
  for (const press of methodsFor(spec, catalog)) {
    const result = widths.map((width) => evaluateWeb(spec, flat, width, press)).filter(Boolean)
    const withinWidth = result.filter((item) => item.webWidthMm <= (spec.maxPressWidthMm ?? Infinity))
    if (withinWidth.length) {
      candidates = withinWidth
      method = press
      break
    }
    if (result.length && !candidates.length) {
      candidates = result
      method = press
    }
  }
  if (!method) throw new Error('卷材幅宽或版周无法容纳 ' + flat.widthMm + '×' + flat.heightMm + ' mm 展开图及出血、间距、留边。请核对卷宽、版周与机台范围。')
  candidates.sort((a, b) => a.grossLengthM * a.webWidthMm - b.grossLengthM * b.webWidthMm || b.ups - a.ups)
  const roll = candidates[0]
  const { webWidthMm, repeatMm, pitchMm, lanePitchMm, laneWidthMm, lanes, rows, trimEachMm, ups } = roll
  const placements = []
  const cuts = new Set()
  for (let col = 0; col < lanes; col += 1) {
    const left = trimEachMm + col * lanePitchMm
    cuts.add(round(left, 5))
    cuts.add(round(left + laneWidthMm, 5))
    for (let row = 0; row < rows; row += 1) {
      placements.push({
        index: placements.length, col, row,
        xMm: round(left + (laneWidthMm - flat.widthMm) / 2, 5),
        yMm: round(row * pitchMm + (pitchMm - flat.heightMm) / 2, 5),
        rotated: false, rotationDeg: 0, localMinX: flat.minX || 0, localMinY: flat.minY || 0,
      })
    }
  }
  roll.slitPositionsMm = Array.from(cuts)
  const direction = '沿展开图纵轴连续走料，套印与光标置于边料内。'
  const parent = { id: 'web-' + webWidthMm, name: webWidthMm + ' mm 母卷', widthMm: webWidthMm, heightMm: repeatMm, grainAxis: 'height' }
  const name = (item) => item.webWidthMm + ' mm 幅宽 × ' + item.repeatMm + ' mm 版周'
  const warnings = ['卷材按理论版周估算。上机前需核对实际版辊周长、齿距、薄膜伸缩或底纸张力及光标位置。']
  if (spec.quantity < method.minQuantity) warnings.push('订单量低于' + method.name + '建议批量 ' + method.minQuantity + ' 件，确认制版和起印费用。')
  if (pitchMm > flat.heightMm + spec.bleedMm * 2 + spec.gapMm + 0.001) warnings.push('指定版周的多余长度均分至每一步，核对实际步距与裁切废边。')
  const plan = {
    roll, parent, methodId: method.id, layout: 'roll', layoutLabel: '卷材连续拼版',
    printSheet: { ...parent, name: name(roll), cols: 1, rows: 1, cuts: cuts.size },
    pieceWidthMm: lanePitchMm, pieceHeightMm: pitchMm, piecesPerParent: 1,
    dielineWidthMm: flat.widthMm, dielineHeightMm: flat.heightMm,
    cols: lanes, rows, ups, placements, rotated: false, grainOk: true, grainNote: direction,
    utilizationPct: roll.utilizationPct, sheetAreaM2: roll.sheetAreaM2, pieceAreaM2: roll.pieceAreaM2,
    sheetsRequired: roll.netRepeats, grossSheets: roll.grossRepeats, spoilagePct: roll.spoilagePct,
    gripMm: 0, margins: { leftMm: spec.marginMm, rightMm: spec.marginMm, topMm: 0, bottomMm: 0, gripMm: 0 },
    marks: { cropMarks: false, registration: true, colorBar: true, foldMarks: false, note: direction },
    cutPlan: {
      parentSheets: roll.grossRepeats,
      openingCuts: roll.slitPositionsMm.map((positionMm) => ({ direction: 'v', positionMm, note: '距母卷左边 ' + positionMm + ' mm 分切。' })),
      instructions: [
        direction,
        '横排 ' + lanes + ' 道，每道分切宽 ' + laneWidthMm + ' mm，两侧各修边 ' + trimEachMm + ' mm。',
        '版周 ' + repeatMm + ' mm 内排 ' + rows + ' 步，步距 ' + round(pitchMm, 5) + ' mm，纵向每步余量 ' + round(pitchMm - flat.heightMm, 5) + ' mm。',
        '净用 ' + roll.netLengthM + ' m，含运行损耗及调机 ' + roll.setupLengthM + ' m 共备 ' + roll.grossLengthM + ' m。',
      ],
    },
    candidates: candidates.slice(0, 12).map((item) => ({
      id: 'web-' + item.webWidthMm, name: name(item), ups: item.ups, utilizationPct: item.utilizationPct,
      sheets: item.grossRepeats, grainOk: true, layout: 'roll',
    })),
    warnings,
  }
  plan.layoutValidation = validateImposition(box, plan)
  if (!plan.layoutValidation.ok) throw new Error('卷材拼版有重叠或越界，请复核展开方向和分切尺寸。')
  return plan
}
