/**
 * 拼版与开纸：从刀模外接尺寸选择全张/开数，计算 ups、纹向、张数与切纸方案。
 *
 * 只使用 data/sheets.json 与 data/processes.json 的参数，不在代码里写死纸张。
 * 真实印刷机、纸张库存、咬口设备与刀模排版软件的细节需在打样前复核。
 */
import * as catalogDefault from './catalog.js'
import { nestSheet } from './nesting.js'
import { validateImposition } from './layout-check.js'
import { buildWebImposition } from './web-imposition.js'

const EPSILON = 1e-6

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function resolveCatalog(catalog) {
  return catalog && typeof catalog.getSheetParent === 'function' ? catalog : catalogDefault
}

function preferredMethod(spec, family, quantity) {
  const explicit = String(spec.printMethod || 'auto')
  if (explicit !== 'auto') return explicit
  if (family === 'corrugated') return 'flexo'
  if (quantity > 0 && quantity <= 500 && spec.processColors + spec.spotColors.length <= 4 && !spec.spotColors.length) return 'digital'
  return 'offset'
}

function sheetFitsPress(sheet, method) {
  const limit = method && method.maxSheetMm
  if (!limit) return true
  const maxWidth = number(limit.width, 0)
  const maxHeight = number(limit.height, 0)
  if (maxWidth <= 0 || maxHeight <= 0) return true
  return (sheet.widthMm <= maxWidth + 0.01 && sheet.heightMm <= maxHeight + 0.01)
    || (sheet.heightMm <= maxWidth + 0.01 && sheet.widthMm <= maxHeight + 0.01)
}

function grainMatches(spec, parent, rotated) {
  const grain = String(spec.grain || (spec.family === 'corrugated' ? 'flatX' : 'flatY'))
  const axis = String(parent.grainAxis || '')
  if (grain === 'flatX') return rotated ? axis === 'height' : axis === 'width'
  if (grain === 'flatY') return rotated ? axis === 'width' : axis === 'height'
  return true
}

function evaluateSplit(spec, parent, split, method, options) {
  const { box, quantity, bleedMm, gapMm, marginMm, gripMm } = options
  const flat = box.flat
  const pieceWidthMm = flat.widthMm + bleedMm * 2 + gapMm
  const pieceHeightMm = flat.heightMm + bleedMm * 2 + gapMm
  const printSheet = {
    id: String(split.id),
    name: String(split.name),
    widthMm: round(split.widthMm, 2),
    heightMm: round(split.heightMm, 2),
    cols: Math.max(1, Math.round(split.cols)),
    rows: Math.max(1, Math.round(split.rows)),
    cuts: Math.max(0, Math.round(split.cuts)),
  }
  if (!sheetFitsPress(printSheet, method)) return null
  const availableWidth = printSheet.widthMm - marginMm * 2
  const availableHeight = printSheet.heightMm - marginMm * 2 - gripMm
  if (availableWidth <= 0 || availableHeight <= 0) return null
  const orientations = []
  const normal = { rotated: false, widthMm: pieceWidthMm, heightMm: pieceHeightMm }
  orientations.push(normal)
  if (options.allowRotate) orientations.push({ rotated: true, widthMm: pieceHeightMm, heightMm: pieceWidthMm })
  let best = null
  for (const orientation of orientations) {
    // 末件外侧只需出血和留边，间距只出现在相邻两件之间。
    const cols = Math.floor((availableWidth + gapMm + EPSILON) / orientation.widthMm)
    const rows = Math.floor((availableHeight + gapMm + EPSILON) / orientation.heightMm)
    if (cols < 1 || rows < 1) continue
    const ups = cols * rows
    const grainOk = grainMatches(spec, parent, orientation.rotated)
    // 利用率按真实刀模面积（含全部面板与翼片）计算，而不是外接矩形，便于与异形排样比较。
    const pieceAreaM2 = (flat.metrics && flat.metrics.dielineAreaMm2 ? flat.metrics.dielineAreaMm2 : flat.widthMm * flat.heightMm) / 1_000_000
    const sheetAreaM2 = (printSheet.widthMm * printSheet.heightMm) / 1_000_000
    const utilizationPct = sheetAreaM2 > 0 ? (ups * pieceAreaM2) / sheetAreaM2 * 100 : 0
    const sheetsRequired = Math.max(1, Math.ceil(quantity / Math.max(1, ups)))
    const spoilagePct = Math.max(0, number(method && method.spoilagePct, 3))
    const grossSheets = Math.max(sheetsRequired, Math.ceil(sheetsRequired * (1 + spoilagePct / 100)))
    const candidate = {
      parent,
      printSheet,
      pieceWidthMm: round(orientation.widthMm, 2),
      pieceHeightMm: round(orientation.heightMm, 2),
      cols,
      rows,
      ups,
      rotated: orientation.rotated,
      grainOk,
      utilizationPct: round(utilizationPct, 2),
      sheetAreaM2: round(sheetAreaM2, 6),
      pieceAreaM2: round(pieceAreaM2, 6),
      sheetsRequired,
      grossSheets,
      spoilagePct: round(spoilagePct, 2),
      piecesPerParent: printSheet.cols * printSheet.rows,
      methodId: method ? method.id : '',
      layout: 'rect',
    }
    if (!best || candidate.ups > best.ups || (candidate.ups === best.ups && candidate.grainOk && !best.grainOk) || (candidate.ups === best.ups && candidate.grainOk === best.grainOk && candidate.utilizationPct > best.utilizationPct)) best = candidate
  }
  return best
}

function cutPlanFor(candidate) {
  const parent = candidate.parent
  const split = candidate.printSheet
  const parentSheets = Math.max(1, Math.ceil(candidate.grossSheets / Math.max(1, candidate.piecesPerParent)))
  const openingCuts = []
  if (split.cols > 1) openingCuts.push({ direction: 'v', positionMm: round(parent.widthMm / split.cols, 2), note: parent.name + ' 纵向' + split.cols + ' 等分。' })
  if (split.rows > 1) openingCuts.push({ direction: 'h', positionMm: round(parent.heightMm / split.rows, 2), note: parent.name + ' 横向' + split.rows + ' 等分。' })
  const instructions = [
    parent.name + ' ' + parent.widthMm + '×' + parent.heightMm + ' mm 开 ' + split.cols + '×' + split.rows + ' 为 ' + split.name + ' ' + split.widthMm + '×' + split.heightMm + ' mm。',
    '印刷后按拼版十字线分切，每张 ' + candidate.ups + ' 件。净 ' + candidate.sheetsRequired + ' 张、含放数 ' + candidate.grossSheets + ' 张。',
    '咬口 ' + candidate.gripMm + ' mm 侧不得安排成品内容；颜色条与规矩线放在留边内。',
  ]
  if (!candidate.grainOk) instructions.push('当前拼版纹向/楞向不满足规则，需与纸板供应商和印刷机确认。')
  return { parentSheets, openingCuts, instructions }
}

/**
 * 异形排样候选：对同一张印刷纸按真实刀模轮廓重新排样，得到比矩形网格更高的
 * 材料利用率。只有 layoutMode=auto/nest 时才会调用；失败时静默回退矩形拼版。
 */
function evaluateNest(spec, box, parent, printSheet, method, options) {
  const polygons = Array.isArray(box && box.nestingPolygons) && box.nestingPolygons.length > 0
    ? box.nestingPolygons
    : (box && box.fold && Array.isArray(box.fold.nodes) ? box.fold.nodes.map((node) => node.polygon) : [])
  if (!box || polygons.length === 0) return null
  const plan = nestSheet(
    { nodes: polygons.map((polygon) => ({ polygon })), materialAreaMm2: box.flat && box.flat.metrics ? box.flat.metrics.dielineAreaMm2 : 0 },
    { widthMm: printSheet.widthMm, heightMm: printSheet.heightMm, grainAxis: parent.grainAxis },
    {
      quantity: options.quantity,
      bleedMm: options.bleedMm,
      gapMm: options.gapMm,
      marginMm: options.marginMm,
      gripMm: options.gripMm,
      grain: options.grain,
      allowRotate: options.allowRotate,
      resolutionMm: options.resolutionMm || 2,
      method,
      maxPieces: 80,
    },
  )
  if (!plan || plan.ups < 1) return null
  return {
    parent,
    printSheet,
    pieceWidthMm: plan.pieceWidthMm,
    pieceHeightMm: plan.pieceHeightMm,
    cols: 1,
    rows: plan.ups,
    ups: plan.ups,
    rotated: plan.placements.some((item) => item.rotated),
    grainOk: plan.grainOk,
    utilizationPct: plan.utilizationPct,
    sheetAreaM2: plan.sheetAreaM2,
    pieceAreaM2: plan.materialAreaMm2 / 1_000_000,
    sheetsRequired: plan.sheetsRequired,
    grossSheets: plan.grossSheets,
    spoilagePct: plan.spoilagePct,
    piecesPerParent: printSheet.cols * printSheet.rows,
    methodId: method ? method.id : '',
    layout: 'nest',
    placements: plan.placements,
    nestMeta: {
      resolutionMm: plan.resolutionMm,
      materialAreaMm2: plan.materialAreaMm2,
      rotations: Array.from(new Set(plan.placements.map((item) => item.rotationDeg))),
      warnings: plan.warnings,
    },
  }
}
/** 生成拼版与开纸方案。 */
export function buildImposition(box, spec, catalog) {
  const cat = resolveCatalog(catalog)
  const warnings = []
  if (!box || !box.flat) throw new Error('缺少盒型展开数据，无法拼版。')
  const family = String(spec.family || box.family || 'folding-carton')
  if (family === 'flexible' || family === 'label') return buildWebImposition(box, spec, cat)
  const quantity = Math.max(1, Math.round(number(spec.quantity, 1000)))
  const bleedMm = number(spec.bleedMm, family === 'corrugated' ? 5 : 3)
  const gapMm = number(spec.gapMm, family === 'corrugated' ? 4 : 3)
  const marginMm = number(spec.marginMm, 8)
  const gripMm = number(spec.gripMm, family === 'corrugated' ? 12 : 10)
  const allowRotate = spec.allowRotate === true
  let methodId = preferredMethod(spec, family, quantity)
  let method = cat.getPrintMethod(methodId) || null
  const parents = cat.SHEET_PARENTS || []
  let candidates = []
  const evaluateAll = (filterMethodId) => {
    const result = []
    for (const parent of parents) {
      if (parent.family !== family && !parent.families?.includes(family)) continue
      if (filterMethodId && Array.isArray(parent.printMethods) && !parent.printMethods.includes(filterMethodId)) continue
      for (const split of parent.splits || []) {
        if (spec.sheetParent && spec.sheetParent !== 'auto' && parent.id !== spec.sheetParent && split.id !== spec.sheetParent) continue
        const candidate = evaluateSplit(spec, parent, split, method, {
          box, quantity, bleedMm, gapMm, marginMm, gripMm, allowRotate,
        })
        if (!candidate) continue
        candidate.cropMarks = true
        result.push(candidate)
      }
    }
    return result
  }
  const board = cat.getBoard(spec.boardId)
  const supported = (press) => press && (!board || board.printMethods.includes(press.id))
    && (press.family === family || press.families?.includes(family))
    && spec.processColors + spec.spotColors.length <= press.maxColors
  const methods = [method]
  if (!spec.printMethod || spec.printMethod === 'auto') {
    methods.push(...Object.values(cat.PRINT_METHODS).filter((press) => press.id !== methodId))
  }
  const widthLimit = spec.maxPressWidthMm ?? Infinity
  for (const press of methods.filter(supported)) {
    method = press
    const result = evaluateAll(method.id)
    const withinWidth = result.filter((candidate) => candidate.printSheet.widthMm <= widthLimit)
    if (withinWidth.length) {
      candidates = withinWidth
      break
    }
    // 所有机台都超限时保留最优估算，供预检明确阻断并显示实际幅宽。
    if (!candidates.length) candidates = result
  }
  if (candidates.length) {
    methodId = candidates[0].methodId
    method = cat.getPrintMethod(methodId)
  }
  if (!candidates.length && spec.printMethod && spec.printMethod !== 'auto') {
    throw new Error('指定印刷方式无法满足材料、色组或拼版幅面要求，请调整印刷方式或开纸规格。')
  }
  if (candidates.length === 0) throw new Error('没有可用的拼版方案：盒型展开 ' + box.flat.widthMm + '×' + box.flat.heightMm + ' mm 超出当前纸板家族可选的全张/开数范围。请换材料、改尺寸或安装专用开纸规格。')
  const layoutMode = ['auto', 'rect', 'nest'].includes(String(spec.layoutMode || 'auto')) ? String(spec.layoutMode || 'auto') : 'auto'
  let nestCandidates = []
  if (layoutMode !== 'rect' && (family !== 'commercial' || layoutMode === 'nest')) {
    const seeds = candidates.slice().sort((left, right) => {
      if (left.grainOk !== right.grainOk) return left.grainOk ? -1 : 1
      if (left.ups !== right.ups) return right.ups - left.ups
      return right.utilizationPct - left.utilizationPct
    }).slice(0, 3)
    for (const seed of seeds) {
      const nested = evaluateNest(spec, box, seed.parent, seed.printSheet, method, {
        quantity, bleedMm, gapMm, marginMm, gripMm, allowRotate, grain: spec.grain, resolutionMm: 2,
      })
      if (nested) nestCandidates.push(nested)
    }
  }
  if (nestCandidates.length > 0) {
    if (layoutMode === 'nest') {
      candidates = nestCandidates
      warnings.push('已启用异形排样：按刀模实际轮廓嵌套，不再使用矩形拼版网格。')
    } else {
      candidates = candidates.concat(nestCandidates)
    }
  } else if (layoutMode === 'nest') {
    warnings.push('异形排样没有可放置的候选，已回退矩形拼版。')
  }
  // 优先纹向正确，其次 ups，再利用率与张数。
  candidates.sort((left, right) => {
    if (left.grainOk !== right.grainOk) return left.grainOk ? -1 : 1
    if (left.ups !== right.ups) return right.ups - left.ups
    if (left.utilizationPct !== right.utilizationPct) return right.utilizationPct - left.utilizationPct
    return left.grossSheets - right.grossSheets
  })
  const best = candidates[0]
  const grainOkAll = candidates.some((item) => item.grainOk)
  if (!best.grainOk) warnings.push('所有候选拼版的纹向/楞向都不满足规则；已选每张出数最高的方案，需与纸板供应商确认。')
  if (!grainOkAll && spec.grain && spec.grain !== 'auto') warnings.push('指定纹向/楞向与可选开纸方向冲突。')
  const sheetAreaM2 = best.sheetAreaM2
  const placements = []
  if (best.layout === 'nest' && Array.isArray(best.placements)) {
    for (const placement of best.placements) placements.push({ ...placement })
  } else {
    for (let row = 0; row < best.rows; row += 1) {
      for (let col = 0; col < best.cols; col += 1) {
        placements.push({
          index: row * best.cols + col,
          row,
          col,
          xMm: round(marginMm + bleedMm + col * best.pieceWidthMm, 2),
          yMm: round(marginMm + gripMm + bleedMm + row * best.pieceHeightMm, 2),
          rotated: best.rotated,
          rotationDeg: best.rotated ? 90 : 0,
          localMinX: best.rotated ? box.flat.minY : box.flat.minX,
          localMinY: best.rotated ? -(box.flat.minX + box.flat.widthMm) : box.flat.minY,
        })
      }
    }
  }
  const candidateSummaries = candidates.slice(0, 12).map((item) => ({
    id: item.printSheet.id + (item.layout === 'nest' ? '-nest' : ''),
    name: item.printSheet.name + (item.layout === 'nest' ? ' · 异形' : ''),
    ups: item.ups,
    utilizationPct: item.utilizationPct,
    sheets: item.grossSheets,
    grainOk: item.grainOk,
    layout: item.layout || 'rect',
  }))
  const plan = {
    parent: { id: best.parent.id, name: best.parent.name, widthMm: best.parent.widthMm, heightMm: best.parent.heightMm, grainAxis: best.parent.grainAxis },
    printSheet: best.printSheet,
    piecesPerParent: best.piecesPerParent,
    pieceWidthMm: best.pieceWidthMm,
    pieceHeightMm: best.pieceHeightMm,
    dielineWidthMm: box.flat.widthMm,
    dielineHeightMm: box.flat.heightMm,
    layout: best.layout || 'rect',
    layoutLabel: best.layout === 'nest' ? '异形排样' : '矩形拼版',
    cols: best.cols,
    rows: best.rows,
    ups: best.ups,
    rotated: best.rotated,
    grainOk: best.grainOk,
    grainNote: best.grainOk ? '纹向/楞向满足拼版规则。' : '纹向/楞向不满足规则，需确认。',
    utilizationPct: best.utilizationPct,
    sheetAreaM2,
    pieceAreaM2: best.pieceAreaM2,
    sheetsRequired: best.sheetsRequired,
    grossSheets: best.grossSheets,
    spoilagePct: best.spoilagePct,
    gripMm,
    placements,
    margins: { leftMm: marginMm, rightMm: marginMm, topMm: marginMm, bottomMm: marginMm + gripMm, gripMm },
    marks: {
      cropMarks: true,
      registration: true,
      colorBar: true,
      foldMarks: false,
      note: '四角十字规矩线、色标条与咬口标记，咬口侧不排内容。',
    },
    cutPlan: null,
    candidates: candidateSummaries,
    warnings: Array.from(new Set([...warnings, ...((best.nestMeta && best.nestMeta.warnings) || [])])),
    methodId,
    nestMeta: best.nestMeta || null,
  }
  plan.cutPlan = cutPlanFor({ ...best, gripMm })
  const layoutValidation = validateImposition(box, plan)
  plan.layoutValidation = layoutValidation
  if (!layoutValidation.ok) {
    const reasons = []
    if (layoutValidation.overlaps.length > 0) reasons.push(layoutValidation.overlaps.length + ' 对件重叠')
    if (layoutValidation.outOfBounds.length > 0) reasons.push(layoutValidation.outOfBounds.length + ' 件越出页面')
    plan.warnings = Array.from(new Set([...(plan.warnings || []), '拼版几何自检未通过：' + reasons.join('、') + '；请重新排样或检查刀模坐标。']))
  }
  return plan
}

export default { buildImposition }
