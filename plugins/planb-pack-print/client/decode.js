/**
 * .pack 方案预览解码：把宿主交付的 PackScene JSON 收敛成界面可直接消费的结构。
 *
 * 预览只读 document.content 文本，不请求宿主 HTTP，也不执行方案里的任何代码。
 * JSON 解析失败、schema 不符或缺少必需结构时抛出 PackSceneError，由页面渲染中文错误
 * 状态；可选字段（折叠树、拼版、印刷、报价）缺失时降级为空数据并在对应页签给空状态，
 * 不伪造数字。所有金额单位 CNY、长度单位 mm。
 */
import { buildFoldModel } from './fold.js'

export const SCENE_SCHEMA = 'planb-pack/scene/v1'
export const SEVERITY_ORDER = ['high', 'medium', 'low']
export const SEVERITY_LABELS = { high: '高', medium: '中', low: '低' }
export const KIND_LABELS = {
  cut: '刀线', crease: '压痕', perf: '齿线', bleed: '出血', glue: '粘口', safe: '安全区',
  seal: '热封', zipper: '拉链', notch: '易撕口', kiss: '半穿刀线', other: '未归类',
}
export const METHOD_LABELS = {
  offset: '胶印', digital: '数字印刷', flexo: '柔性版印刷',
  gravure: '凹版印刷', 'web-flexo': '卷筒柔印', 'web-digital': '卷筒数字印刷',
}
export const FAMILY_LABELS = {
  'folding-carton': '折叠纸盒', corrugated: '瓦楞纸箱', flexible: '软包装', label: '标签', commercial: '商业印刷',
}

/** 方案级错误：message 给用户，hint 给下一步动作，code 决定错误卡片文案。 */
export class PackSceneError extends Error {
  constructor(message, hint = '', code = 'invalid') {
    super(message)
    this.name = 'PackSceneError'
    this.hint = hint
    this.code = code
  }
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function optionalNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function bool(value, fallback = false) {
  return typeof value === 'boolean' ? value : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function textList(value) {
  return array(value)
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
}

function color(value) {
  const source = text(value)
  return /^#[0-9a-fA-F]{3,8}$/.test(source) ? source : ''
}

function points(value) {
  const list = []
  for (const item of array(value)) {
    if (!Array.isArray(item) || item.length < 2) continue
    const x = Number(item[0])
    const y = Number(item[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    list.push([x, y])
  }
  return list.length >= 2 ? list : []
}

function optionalPoints(value) {
  const list = points(value)
  return list.length >= 2 ? list : []
}

// 尺寸与金额格式化：非数字统一显示破折号，界面不出现 NaN。

export function formatNumber(value, digits = 0) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return parsed.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function formatMm(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + ' mm'
}

export function formatDimensions(lengthMm, widthMm, depthMm) {
  if (![lengthMm, widthMm, depthMm].every((item) => Number.isFinite(Number(item)) && Number(item) > 0)) return '—'
  return [lengthMm, widthMm, depthMm].map((n) => round(n)).join(' × ') + ' mm'
}

export function productDimensions({ family, dimensions }) {
  const { lengthMm, widthMm, depthMm } = dimensions
  if (family === 'flexible') {
    return [lengthMm, depthMm].join(' × ') + ' mm' + (widthMm ? ' · 展深 ' + widthMm + ' mm' : '')
  }
  if (family === 'label' || family === 'commercial') return lengthMm + ' × ' + widthMm + ' mm'
  return formatDimensions(lengthMm, widthMm, depthMm)
}

export function formatCny(value, digits = 2) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return '¥ ' + formatNumber(parsed, digits)
}

export function formatPercent(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + '%'
}

export function formatAreaM2(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, parsed !== 0 && Math.abs(parsed) < 1 ? 3 : 2) + ' m²'
}

export function formatAreaMm2(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  if (parsed > 10000) return formatNumber(parsed / 100, 1) + ' cm²'
  return formatNumber(parsed, 0) + ' mm²'
}

export function formatSheets(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 0) + ' 张'
}

export function formatHours(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, 1) + ' h'
}

export function formatDays(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 0) + ' 天'
}

/** 生成时间显示到分钟；解析失败原样返回，不伪造时间。 */
export function formatDate(value) {
  const source = text(value)
  if (!source) return '—'
  const parsed = new Date(source)
  if (Number.isNaN(parsed.getTime())) return source
  const pad = (item) => String(item).padStart(2, '0')
  return parsed.getFullYear() + '-' + pad(parsed.getMonth() + 1) + '-' + pad(parsed.getDate()) + ' ' + pad(parsed.getHours()) + ':' + pad(parsed.getMinutes())
}

/** 交付文件路径只展示末两级，完整路径放 title 属性。 */
export function shortPath(value, fallback = '—') {
  const source = typeof value === 'string' ? value.replace(/\\/g, '/') : ''
  if (!source) return fallback
  const parts = source.split('/').filter(Boolean)
  return parts.slice(-2).join('/') || source
}

export function severityLabel(value) {
  return SEVERITY_LABELS[value] || '中'
}

export function kindLabel(value) {
  return KIND_LABELS[value] || '刀线'
}

export function methodLabel(method, fallback) {
  return METHOD_LABELS[method] || text(fallback) || '—'
}

export function familyLabel(value) {
  return FAMILY_LABELS[value] || text(value) || '—'
}

function normalizeFlat(rawFlat) {
  const flat = object(rawFlat)
  const paths = array(flat.paths)
    .map((rawPath) => {
      const path = object(rawPath)
      const route = optionalPoints(path.points)
      if (route.length < 2) return null
      return {
        points: route,
        kind: Object.hasOwn(KIND_LABELS, text(path.kind)) ? text(path.kind) : 'other',
        closed: bool(path.closed),
        label: text(path.label),
      }
    })
    .filter(Boolean)
  const labels = array(flat.labels)
    .map((rawLabel) => {
      const label = object(rawLabel)
      const content = text(label.text)
      if (!content) return null
      return {
        x: number(label.x),
        y: number(label.y),
        text: content,
        size: clamp(number(label.size, 3), 1, 40),
        weight: clamp(number(label.weight, 400), 100, 700),
        anchor: text(label.anchor, 'middle'),
      }
    })
    .filter(Boolean)
  const dims = array(flat.dims)
    .map((rawDim) => {
      const dim = object(rawDim)
      const content = text(dim.text)
      if (!content) return null
      return {
        x1: number(dim.x1),
        y1: number(dim.y1),
        x2: number(dim.x2),
        y2: number(dim.y2),
        offset: number(dim.offset),
        text: content,
        orientation: dim.orientation === 'v' ? 'v' : 'h',
      }
    })
    .filter(Boolean)
  const bleedOutline = optionalPoints(flat.bleedOutline)
  const widthMm = number(flat.widthMm)
  const heightMm = number(flat.heightMm)
  const minX = number(flat.minX)
  const minY = number(flat.minY)
  const metrics = object(flat.metrics)
  const processLayers = array(flat.processLayers).map((rawLayer, index) => {
    const layer = object(rawLayer)
    const layerPaths = array(layer.paths).map((rawPath) => {
      const path = object(rawPath)
      const points = optionalPoints(path.points)
      if (points.length < 2) return null
      return { points, closed: bool(path.closed), filled: bool(path.filled) }
    }).filter(Boolean)
    if (layerPaths.length === 0) return null
    return {
      id: text(layer.id, 'process-' + (index + 1)),
      kind: text(layer.kind, 'other'),
      name: text(layer.name, text(layer.kind, '工艺')),
      color: color(layer.color) || '#5f6f82',
      paths: layerPaths,
    }
  }).filter(Boolean)
  return {
    widthMm,
    heightMm,
    minX,
    minY,
    paths,
    processLayers,
    outerContour: optionalPoints(flat.outerContour),
    holes: array(flat.holes).map((hole) => optionalPoints(hole)).filter((hole) => hole.length >= 3),
    labels,
    dims,
    bleedOutline,
    metrics: {
      dielineAreaMm2: number(metrics.dielineAreaMm2),
      boardAreaMm2: number(metrics.boardAreaMm2),
      printableAreaMm2: number(metrics.printableAreaMm2),
      glueAreaMm2: number(metrics.glueAreaMm2),
      panelCount: number(metrics.panelCount),
    },
  }
}

function normalizeFold(rawFold) {
  const fold = object(rawFold)
  const nodes = array(fold.nodes)
    .map((rawNode, index) => {
      const node = object(rawNode)
      const polygon = optionalPoints(node.polygon)
      if (polygon.length < 3) return null
      const hinge = object(node.hinge)
      const origin = array(hinge.origin).length >= 3
        ? [number(hinge.origin[0]), number(hinge.origin[1]), number(hinge.origin[2])]
        : null
      const axis = array(hinge.axis).length >= 3
        ? [number(hinge.axis[0]), number(hinge.axis[1]), number(hinge.axis[2])]
        : null
      const hasHinge = origin && axis && (Math.abs(axis[0]) + Math.abs(axis[1]) + Math.abs(axis[2]) > 0)
      return {
        id: text(node.id, 'node-' + (index + 1)),
        name: text(node.name, text(node.id, '节点 ' + (index + 1))),
        parentId: node.parentId == null ? null : text(node.parentId) || null,
        kind: text(node.kind, 'panel'),
        role: text(node.role),
        polygon,
        hinge: hasHinge ? { origin, axis } : null,
        targetDeg: number(node.targetDeg),
        stage: text(node.stage),
        color: color(node.color),
        opacity: clamp(number(node.opacity, 1), 0.05, 1),
      }
    })
    .filter(Boolean)
  const stages = array(fold.stages)
    .map((rawStage, index) => {
      const stage = object(rawStage)
      // start/end 的刻度（0–1 或 0–100）由 fold.js 自适应，这里只做数值收敛。
      const start = number(stage.start, 0)
      let end = number(stage.end, 1)
      if (end < start) end = start
      return {
        id: text(stage.id, 'stage-' + (index + 1)),
        label: text(stage.label),
        start,
        end,
        description: text(stage.description),
        nodeIds: textList(stage.nodeIds),
      }
    })
  const bbox = object(fold.foldedBBox)
  const bboxMin = array(bbox.min).length >= 3 ? [number(bbox.min[0]), number(bbox.min[1]), number(bbox.min[2])] : null
  const bboxMax = array(bbox.max).length >= 3 ? [number(bbox.max[0]), number(bbox.max[1]), number(bbox.max[2])] : null
  return {
    nodes,
    stages,
    foldedBBox: bboxMin && bboxMax ? { min: bboxMin, max: bboxMax, size: bboxMax.map((n, i) => round(n - bboxMin[i])) } : null,
    notes: textList(fold.notes),
  }
}

function normalizeMesh(rawMesh) {
  const mesh = object(rawMesh)
  const vertices = array(mesh.vertices)
    .map((item) => {
      if (!Array.isArray(item) || item.length < 3) return null
      const x = Number(item[0])
      const y = Number(item[1])
      const z = Number(item[2])
      return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) ? [x, y, z] : null
    })
    .filter(Boolean)
  const faces = array(mesh.faces)
    .map((item) => (Array.isArray(item) ? item.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value >= 0 && value < vertices.length) : []))
    .filter((item) => item.length >= 3)
  return {
    vertices,
    faces,
    bbox: object(mesh.bbox),
    triangleCount: number(mesh.triangleCount, Math.max(0, faces.length)),
    vertexCount: number(mesh.vertexCount, vertices.length),
  }
}

function normalizeBox(rawBox) {
  const box = object(rawBox)
  const dimensions = object(box.dimensions)
  const metrics = object(box.metrics)
  return {
    style: text(box.style),
    styleName: text(box.styleName),
    styleCode: text(box.styleCode),
    family: text(box.family),
    closure: text(box.closure),
    tuck: text(box.tuck),
    dimensions: {
      lengthMm: number(dimensions.lengthMm),
      widthMm: number(dimensions.widthMm),
      depthMm: number(dimensions.depthMm),
      boardThicknessMm: number(dimensions.boardThicknessMm),
      innerLengthMm: number(dimensions.innerLengthMm),
      innerWidthMm: number(dimensions.innerWidthMm),
      innerDepthMm: number(dimensions.innerDepthMm),
      outerEnvelopeMm: object(dimensions.outerEnvelopeMm),
      sizeBasis: text(dimensions.sizeBasis, 'outside'),
      inputLengthMm: number(dimensions.inputLengthMm),
      inputWidthMm: number(dimensions.inputWidthMm),
      inputDepthMm: number(dimensions.inputDepthMm),
    },
    board: object(box.board),
    structure: (() => {
      const structure = object(box.structure)
      if (!structure.id) return null
      const params = object(structure.params)
      return {
        id: text(structure.id), name: text(structure.name), code: text(structure.code),
        standard: text(structure.standard), dimensionBasis: text(structure.dimensionBasis, 'outside'),
        source: text(structure.source), version: text(structure.version),
        params: Object.fromEntries(Object.entries(params).filter(([, value]) => typeof value === 'number')),
        notes: textList(structure.notes), warnings: textList(structure.warnings),
        reference: object(structure.reference),
      }
    })(),
    flat: normalizeFlat(box.flat),
    fold: normalizeFold(box.fold),
    mesh: normalizeMesh(box.mesh),
    metrics,
  }
}

function normalizePlacements(rawPlacements) {
  return array(rawPlacements)
    .map((rawPlacement, index) => {
      const placement = object(rawPlacement)
      const xMm = number(placement.xMm)
      const yMm = number(placement.yMm)
      return {
        index: number(placement.index, index),
        row: number(placement.row),
        col: number(placement.col),
        xMm,
        yMm,
        rotated: bool(placement.rotated),
        rotationDeg: number(placement.rotationDeg, bool(placement.rotated) ? 90 : 0),
        localMinX: number(placement.localMinX, 0),
        localMinY: number(placement.localMinY, 0),
      }
    })
    .filter((item) => Number.isFinite(item.xMm) && Number.isFinite(item.yMm))
}

function normalizeImposition(rawImposition) {
  const plan = object(rawImposition)
  const roll = object(plan.roll)
  const parent = object(plan.parent)
  const printSheet = object(plan.printSheet)
  const margins = object(plan.margins)
  const marks = object(plan.marks)
  const cutPlan = object(plan.cutPlan)
  const candidates = array(plan.candidates)
    .map((rawCandidate) => {
      const candidate = object(rawCandidate)
      const id = text(candidate.id)
      if (!id) return null
      return {
        id,
        name: text(candidate.name, id),
        ups: number(candidate.ups),
        utilizationPct: number(candidate.utilizationPct),
        sheets: number(candidate.sheets),
        grainOk: bool(candidate.grainOk, true),
      }
    })
    .filter(Boolean)
  const openingCuts = array(cutPlan.openingCuts)
    .map((rawCut) => {
      const cut = object(rawCut)
      return {
        direction: cut.direction === 'h' ? 'h' : 'v',
        positionMm: number(cut.positionMm),
        note: text(cut.note),
      }
    })
  return {
    roll: plan.layout === 'roll' && roll.webWidthMm > 0 ? {
      webWidthMm: number(roll.webWidthMm), repeatMm: number(roll.repeatMm), pitchMm: number(roll.pitchMm),
      laneWidthMm: number(roll.laneWidthMm), lanes: number(roll.lanes), rows: number(roll.rows),
      netLengthM: number(roll.netLengthM), grossLengthM: number(roll.grossLengthM), setupLengthM: number(roll.setupLengthM),
      trimEachMm: number(roll.trimEachMm), slitPositionsMm: array(roll.slitPositionsMm).map(Number).filter(Number.isFinite),
    } : null,
    parent: {
      id: text(parent.id),
      name: text(parent.name),
      widthMm: number(parent.widthMm),
      heightMm: number(parent.heightMm),
      grainAxis: text(parent.grainAxis),
    },
    printSheet: {
      id: text(printSheet.id),
      name: text(printSheet.name),
      widthMm: number(printSheet.widthMm),
      heightMm: number(printSheet.heightMm),
      cols: number(printSheet.cols, 1),
      rows: number(printSheet.rows, 1),
      cuts: number(printSheet.cuts),
    },
    piecesPerParent: number(plan.piecesPerParent),
    pieceWidthMm: number(plan.pieceWidthMm),
    pieceHeightMm: number(plan.pieceHeightMm),
    dielineWidthMm: number(plan.dielineWidthMm),
    dielineHeightMm: number(plan.dielineHeightMm),
    layout: text(plan.layout, 'rect'),
    layoutLabel: text(plan.layoutLabel, '矩形拼版'),
    nestMeta: object(plan.nestMeta),
    cols: number(plan.cols),
    rows: number(plan.rows),
    ups: number(plan.ups),
    rotated: bool(plan.rotated),
    grainOk: bool(plan.grainOk, true),
    grainNote: text(plan.grainNote),
    utilizationPct: number(plan.utilizationPct),
    sheetAreaM2: number(plan.sheetAreaM2),
    pieceAreaM2: number(plan.pieceAreaM2),
    sheetsRequired: number(plan.sheetsRequired),
    grossSheets: number(plan.grossSheets),
    spoilagePct: number(plan.spoilagePct),
    placements: normalizePlacements(plan.placements),
    layoutValidation: (() => {
      const validation = object(plan.layoutValidation)
      return {
        ok: bool(validation.ok),
        checked: number(validation.checked),
        overlaps: array(validation.overlaps).map((item) => ({ a: number(object(item).a), b: number(object(item).b) })),
        outOfBounds: array(validation.outOfBounds).map((item) => ({ index: number(object(item).index) })),
      }
    })(),
    margins: {
      leftMm: number(margins.leftMm),
      rightMm: number(margins.rightMm),
      topMm: number(margins.topMm),
      bottomMm: number(margins.bottomMm),
      gripMm: number(margins.gripMm),
    },
    marks: {
      cropMarks: bool(marks.cropMarks, true),
      registration: bool(marks.registration, true),
      colorBar: bool(marks.colorBar, true),
      foldMarks: bool(marks.foldMarks, false),
      note: text(marks.note),
    },
    cutPlan: {
      parentSheets: number(cutPlan.parentSheets, number(plan.piecesPerParent)),
      openingCuts,
      instructions: textList(cutPlan.instructions),
    },
    candidates,
    warnings: textList(plan.warnings),
  }
}

function normalizePrinting(rawPrinting) {
  const plan = object(rawPrinting)
  const colors = object(plan.colors)
  const press = object(plan.press)
  const ink = object(plan.ink)
  const makeReady = object(plan.makeReady)
  const run = object(plan.run)
  const artwork = object(plan.artwork)
  const finishing = array(plan.finishing)
    .map((rawItem, index) => {
      const item = object(rawItem)
      const name = text(item.name)
      if (!name) return null
      return {
        id: text(item.id, 'finishing-' + (index + 1)),
        name,
        unit: text(item.unit, '项'),
        quantity: number(item.quantity),
        amountCny: number(item.amountCny),
        setupCny: number(item.setupCny),
        note: text(item.note),
      }
    })
    .filter(Boolean)
  const steps = array(plan.steps)
    .map((rawStep, index) => {
      const step = object(rawStep)
      const name = text(rawStep && rawStep.name)
      if (!name) return null
      return {
        seq: number(step.seq, index + 1),
        id: text(step.id, 'step-' + (index + 1)),
        name,
        department: text(step.department),
        description: text(step.description),
        hours: number(step.hours),
        quantity: text(step.quantity),
        note: text(step.note),
      }
    })
    .filter(Boolean)
  const qc = array(plan.qc)
    .map((rawCheck) => {
      const check = object(rawCheck)
      const name = text(check.name)
      if (!name) return null
      return {
        id: text(check.id),
        name,
        criterion: text(check.criterion),
        method: text(check.method),
        stage: text(check.stage),
      }
    })
    .filter(Boolean)
  return {
    method: text(plan.method),
    methodName: text(plan.methodName),
    reason: text(plan.reason),
    colors: {
      process: number(colors.process),
      spots: textList(colors.spots),
      total: number(colors.total, number(colors.process)),
      plateCount: number(colors.plateCount),
      description: text(colors.description),
    },
    printSides: number(plan.printSides, 1),
    passes: number(plan.passes, 1),
    press: {
      name: text(press.name),
      speedMPerMinute: number(press.speedMPerMinute),
      speedSheetsPerHour: number(press.speedSheetsPerHour),
      hourRateCny: number(press.hourRateCny),
      maxSheetMm: object(press.maxSheetMm),
    },
    ink: {
      coveragePct: number(ink.coveragePct),
      grams: number(ink.grams),
      costCny: number(ink.costCny),
      note: text(ink.note),
    },
    makeReady: { sheets: number(makeReady.sheets), hours: number(makeReady.hours), costCny: number(makeReady.costCny) },
    run: { sheets: number(run.sheets), hours: number(run.hours), costCny: number(run.costCny) },
    spoilagePct: number(plan.spoilagePct),
    finishing,
    steps,
    qc,
    artwork: {
      bleedMm: number(artwork.bleedMm),
      safeMm: number(artwork.safeMm),
      guidelines: textList(artwork.guidelines),
      minLinePt: number(artwork.minLinePt),
      barcodeQuietZoneMm: number(artwork.barcodeQuietZoneMm),
    },
    warnings: textList(plan.warnings),
  }
}

/** BOM 行：宿主字段可能随版本增减，这里按已知别名收敛，未知字段保留展示名。 */
export function normalizeBomRows(rawRows) {
  return array(rawRows)
    .map((rawRow, index) => {
      const row = object(rawRow)
      const name = text(row.name) || text(row.partName) || text(row.item) || text(row.materialName)
      if (!name && !text(row.category)) return null
      return {
        id: text(row.id, 'bom-' + (index + 1)),
        category: text(row.category) || text(row.group),
        name: name || text(row.category),
        spec: text(row.spec) || text(row.material) || text(row.model),
        quantity: number(row.quantity, number(row.qty)),
        unit: text(row.unit),
        unitPriceCny: number(row.unitPriceCny, number(row.unitPrice)),
        amountCny: number(row.amountCny, number(row.amount)),
        note: text(row.note),
      }
    })
    .filter(Boolean)
}

function normalizeProcessRows(rawRows) {
  return array(rawRows)
    .map((rawRow, index) => {
      const row = object(rawRow)
      const name = text(row.name)
      if (!name) return null
      return {
        seq: number(row.seq, index + 1),
        id: text(row.id, 'process-' + (index + 1)),
        name,
        department: text(row.department),
        description: text(row.description),
        hours: number(row.hours, number(row.setupHours) + number(row.runHours)),
        quantity: text(row.quantity),
        note: text(row.note),
      }
    })
    .filter(Boolean)
}

function normalizeCostLines(rawLines) {
  return array(rawLines)
    .map((rawLine, index) => {
      const line = object(rawLine)
      const name = text(line.name)
      if (!name) return null
      return {
        id: text(line.id, 'cost-' + (index + 1)),
        group: text(line.group),
        name,
        quantity: number(line.quantity),
        unit: text(line.unit),
        unitPriceCny: number(line.unitPriceCny),
        amountCny: number(line.amountCny),
        note: text(line.note),
      }
    })
    .filter(Boolean)
}

function normalizeCost(rawCost) {
  const cost = object(rawCost)
  const groups = array(cost.groups)
    .map((rawGroup) => {
      const group = object(rawGroup)
      const name = text(group.name)
      if (!name) return null
      return {
        id: text(group.id, name),
        name,
        amountCny: number(group.amountCny),
        pct: number(group.pct),
      }
    })
    .filter(Boolean)
  const estimateRange = object(cost.estimateRange)
  return {
    currency: text(cost.currency, 'CNY'),
    region: text(cost.region),
    regionName: text(cost.regionName),
    quantity: number(cost.quantity),
    lines: normalizeCostLines(cost.lines),
    groups,
    materialCny: number(cost.materialCny),
    printingCny: number(cost.printingCny),
    finishingCny: number(cost.finishingCny),
    toolingCny: number(cost.toolingCny),
    laborCny: number(cost.laborCny),
    packagingCny: number(cost.packagingCny),
    freightCny: number(cost.freightCny),
    managementCny: number(cost.managementCny),
    profitCny: number(cost.profitCny),
    taxCny: number(cost.taxCny),
    totalCny: number(cost.totalCny),
    unitCny: number(cost.unitCny),
    unitExTaxCny: number(cost.unitExTaxCny),
    toolingPerUnitCny: number(cost.toolingPerUnitCny),
    estimateRange: {
      low: number(estimateRange.low),
      high: number(estimateRange.high),
      confidence: text(estimateRange.confidence),
      note: text(estimateRange.note),
    },
    terms: object(cost.terms),
    quoteNo: text(cost.quoteNo),
    assumptions: textList(cost.assumptions),
    drivers: textList(cost.drivers),
  }
}

function normalizeRisks(rawRisks) {
  const rows = []
  for (const rawRisk of array(rawRisks)) {
    const risk = object(rawRisk)
    const title = text(risk.title) || text(risk.name)
    if (!title) continue
    const severity = SEVERITY_ORDER.includes(text(risk.severity)) ? text(risk.severity) : 'medium'
    rows.push({
      severity,
      code: text(risk.code),
      title,
      detail: text(risk.detail),
      suggestion: text(risk.suggestion),
    })
  }
  rows.sort((left, right) => SEVERITY_ORDER.indexOf(left.severity) - SEVERITY_ORDER.indexOf(right.severity))
  return rows
}

function normalizeArtifacts(rawArtifacts) {
  return array(rawArtifacts)
    .map((rawArtifact) => {
      const artifact = object(rawArtifact)
      const path = text(artifact.path)
      if (!path) return null
      return {
        id: text(artifact.id, path),
        label: text(artifact.label, path.split('/').pop() || path),
        path,
        format: text(artifact.format).toLowerCase(),
      }
    })
    .filter(Boolean)
}

function specSummary(rawSpec) {
  const spec = object(rawSpec)
  return {
    style: text(spec.style),
    styleName: text(spec.styleName),
    styleCode: text(spec.styleCode),
    family: text(spec.family),
    boardId: text(spec.boardId),
    boardName: text(spec.boardName),
    boardGsm: number(spec.boardGsm),
    boardThicknessMm: number(spec.boardThicknessMm),
    lengthMm: number(spec.lengthMm),
    widthMm: number(spec.widthMm),
    depthMm: number(spec.depthMm),
    sealMm: number(spec.sealMm),
    endSealMm: number(spec.endSealMm),
    zipperOffsetMm: number(spec.zipperOffsetMm),
    tearNotchMm: number(spec.tearNotchMm),
    printSurface: text(spec.printSurface),
    gapMm: number(spec.gapMm),
    quantity: number(spec.quantity),
    processColors: number(spec.processColors),
    spotColors: textList(spec.spotColors),
    colorSummary: text(spec.colorSummary),
    printMethod: text(spec.printMethod),
    printSides: number(spec.printSides, 1),
    finishings: textList(spec.finishings),
    regionName: text(spec.regionName),
    bleedMm: number(spec.bleedMm),
    safeMm: number(spec.safeMm),
    notes: text(spec.notes),
    warnings: textList(spec.warnings),
  }
}

function summaryFrom(rawSummary, spec, box, imposition, printing, cost) {
  const summary = object(rawSummary)
  const dims = box.dimensions
  return {
    headline: text(summary.headline),
    styleName: text(summary.styleName, box.styleName || spec.styleName),
    styleCode: text(summary.styleCode, box.styleCode || spec.styleCode),
    family: text(summary.family, box.family || spec.family),
    boardName: text(summary.boardName, text(box.board.name) || spec.boardName),
    quantity: number(summary.quantity, spec.quantity || cost.quantity),
    colorSummary: text(summary.colorSummary, spec.colorSummary || (printing.colors.total ? printing.colors.total + ' 色' : '')),
    printMethod: text(summary.printMethod, printing.method),
    printMethodName: text(summary.printMethodName, text(printing.methodName) || methodLabel(printing.method || spec.printMethod)),
    methodReason: text(summary.methodReason, printing.reason),
    regionName: text(summary.regionName, cost.regionName || spec.regionName),
    totalCny: number(summary.totalCny, cost.totalCny),
    unitCny: number(summary.unitCny, cost.unitCny),
    ups: number(summary.ups, imposition.ups),
    utilizationPct: number(summary.utilizationPct, imposition.utilizationPct),
    sheets: number(summary.sheets, imposition.grossSheets),
    leadTimeDays: number(summary.leadTimeDays, number(object(cost.terms).deliveryDays)),
    dimensions: {
      lengthMm: number(summary.lengthMm, dims.lengthMm),
      widthMm: number(summary.widthMm, dims.widthMm),
      depthMm: number(summary.depthMm, dims.depthMm),
    },
    finishings: textList(summary.finishings).length > 0 ? textList(summary.finishings) : spec.finishings,
  }
}

function computeStats(scene) {
  const foldModel = buildFoldModel(scene.box.fold)
  const riskCounts = { high: 0, medium: 0, low: 0 }
  for (const risk of scene.risks) riskCounts[risk.severity] += 1
  return {
    hasFold: Boolean(foldModel),
    foldNodeCount: foldModel ? foldModel.nodes.length : 0,
    stageCount: foldModel ? foldModel.stages.length : 0,
    flatPathCount: scene.box.flat.paths.length,
    flatLabelCount: scene.box.flat.labels.length,
    dimCount: scene.box.flat.dims.length,
    placementCount: scene.imposition.placements.length,
    ups: scene.imposition.ups,
    sheets: scene.imposition.grossSheets,
    bomCount: scene.bom.length,
    processCount: scene.process.length,
    printingStepCount: scene.printing.steps.length,
    costLineCount: scene.cost.lines.length,
    riskCount: scene.risks.length,
    riskHigh: riskCounts.high,
    riskMedium: riskCounts.medium,
    riskLow: riskCounts.low,
    artifactCount: scene.artifacts.length,
    hasMesh: scene.box.mesh.vertices.length >= 3,
    hasFlat: scene.box.flat.paths.length > 0,
    hasImposition: scene.imposition.placements.length > 0 || scene.imposition.ups > 0,
  }
}

/**
 * 解码 .pack JSON：返回规范化场景；数据结构不符时抛出 PackSceneError。
 * 只做字段收敛与降级，不修改宿主给出的数值。
 */
export function decodeScene(content) {
  if (typeof content !== 'string' || content.trim() === '') {
    throw new PackSceneError('方案内容为空', '未读取到方案内容；文件可能已被移动、超出预览容量上限，或无法访问。请重新生成方案。', 'empty')
  }
  let parsed = null
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new PackSceneError(
      '方案文件无法读取',
      '请重新生成方案文件；如果文件被手动修改过，请用新生成的方案替换。',
      'parse',
    )
  }
  const raw = object(parsed)
  if (Array.isArray(parsed) || Object.keys(raw).length === 0) {
    throw new PackSceneError('方案文件内容不完整', '请重新生成方案文件。', 'schema')
  }
  const schema = text(raw.schema)
  if (schema !== SCENE_SCHEMA) {
    throw new PackSceneError(
      '方案版本与当前预览不匹配',
      '请重新生成方案文件后再打开预览。',
      'schema',
    )
  }
  const rawBox = object(raw.box)
  if (Object.keys(rawBox).length === 0) {
    throw new PackSceneError('方案缺少盒型结构', '请重新生成方案文件。', 'schema')
  }
  const box = normalizeBox(rawBox)
  if (!box.flat.paths.length && !box.fold.nodes.length && !box.mesh.vertices.length) {
    throw new PackSceneError('方案缺少可展示的图纸或模型数据', '请重新生成方案中的二维图纸与三维模型。', 'schema')
  }
  const imposition = normalizeImposition(raw.imposition)
  const printing = normalizePrinting(raw.printing)
  const cost = normalizeCost(raw.cost)
  const spec = specSummary(raw.spec)
  const summary = summaryFrom(raw.summary, spec, box, imposition, printing, cost)
  const scene = {
    preflight: (() => {
      const gate = object(raw.preflight)
      if (!gate.status) return null
      const checks = array(gate.checks).map((item) => {
        const check = object(item)
        return { code: text(check.code), level: text(check.level, 'review'), title: text(check.title), detail: text(check.detail) }
      })
      const blocked = gate.status === 'blocked' || checks.some((check) => check.level === 'block')
      return { blocked, status: blocked ? 'blocked' : 'review', label: blocked ? '预检阻断' : '待签样', checks }
    })(),
    svgAnalysis: (() => {
      const analysis = object(raw.svgAnalysis)
      if (!analysis.schema) return null
      return {
        schema: text(analysis.schema), verdict: text(analysis.verdict), bbox: object(analysis.bbox),
        cutLengthMm: number(analysis.cutLengthMm), creaseLengthMm: number(analysis.creaseLengthMm),
        materialAreaMm2: number(analysis.materialAreaMm2), pathCount: number(analysis.pathCount), holes: number(analysis.holes),
        outerClosed: bool(analysis.outerClosed),
        layers: array(analysis.layers).map((item) => ({ kind: text(object(item).kind), name: text(object(item).name), pathCount: number(object(item).pathCount), color: text(object(item).color) })),
        processes: array(analysis.processes).map((item) => ({ kind: text(object(item).kind), name: text(object(item).name), pathCount: number(object(item).pathCount), color: text(object(item).color) })),
        findings: array(analysis.findings).map((item) => ({ severity: text(object(item).severity, 'low'), code: text(object(item).code), title: text(object(item).title), detail: text(object(item).detail), suggestion: text(object(item).suggestion) })),
        warnings: textList(analysis.warnings),
      }
    })(),
    sourceSvg: text(raw.sourceSvg),
    schema,
    version: text(raw.version),
    id: text(raw.id),
    name: text(raw.name, '包装印刷方案'),
    generatedAt: text(raw.generatedAt),
    summary,
    spec,
    box,
    imposition,
    printing,
    bom: normalizeBomRows(raw.bom),
    cost,
    process: normalizeProcessRows(raw.process),
    risks: normalizeRisks(raw.risks),
    assumptions: textList(raw.assumptions),
    warnings: textList(raw.warnings),
    boundaries: textList(raw.boundaries),
    artifacts: normalizeArtifacts(raw.artifacts),
    exportGuide: object(raw.exportGuide),
  }
  scene.stats = computeStats(scene)
  return scene
}

export function riskTone(severity) {
  return severity === 'high' ? 'is-high' : severity === 'low' ? 'is-low' : 'is-medium'
}

export function cutDirectionLabel(direction) {
  return direction === 'h' ? '横向' : '纵向'
}

export default {
  decodeScene,
  PackSceneError,
  SCENE_SCHEMA,
}
