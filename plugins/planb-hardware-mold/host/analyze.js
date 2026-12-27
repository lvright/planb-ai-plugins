/**
 * 板件输入分析。
 *
 * 几何、图纸与网格一律交给 Python 子进程（cadquery/OCP/ezdxf），宿主只做路径编排、
 * schema 规范化与冲压 DFM 预判：不在 Node 里假装能读 STEP，也不把 Python 的绝对路径
 * 写进分析结果或报告。Python 不可用时明确返回安装提示，由宿主降级。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolvePython, runPythonHelper } from './python.js'
import { businessText, thicknessSourceLabel, flatPatternModeLabel } from './wording.js'

export const SUPPORTED_FORMATS = ['step', 'stp', 'iges', 'igs', 'stl', 'dxf', 'dwg', 'pdf']

const ANALYSIS_SCHEMA = 'planb-hardware-mold/analysis/v1'
const THREE_D_FORMATS = new Set(['step', 'stp', 'iges', 'igs', 'stl'])
const DEFAULT_THICKNESS_MM = 1.5
const DEFAULT_DENSITY_GCm3 = 7.85
const FEATURE_KEYS = ['hole', 'slot', 'notch', 'pocket', 'opening']
const THICKNESS_SOURCES = ['input', 'drawing', 'material-default', '3d']
const RISK_SEVERITIES = ['high', 'medium', 'low']
const MAX_RISKS = 8
const MAX_TEXTS = 60

function finiteNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function roundNumber(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(finiteNumber(value) * factor) / factor
}

function clampNumber(value, low, high, fallback = low) {
  const parsed = finiteNumber(value, fallback)
  return Math.max(low, Math.min(high, parsed))
}

function isInside(root, target) {
  const relative = path.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

function workspaceRelative(workspace, file) {
  if (!workspace || !file) return file
  const absolute = path.resolve(file)
  if (!isInside(workspace, absolute)) return absolute
  return path.relative(workspace, absolute).split(path.sep).join('/')
}

function pluginRootOf(env) {
  const configured = env && typeof env.pluginDir === 'string' ? env.pluginDir.trim() : ''
  if (configured) return path.resolve(configured)
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
}

function sanitizeName(value, fallback = 'part') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^[._-]+/, '')
    .slice(0, 64)
  return cleaned || fallback
}

function normalizeMaterialId(value) {
  const raw = String(value || '').trim()
  return raw ? raw.toUpperCase().replace(/\s+/g, '') : ''
}

function normalizePointList(list) {
  const points = []
  for (const point of Array.isArray(list) ? list : []) {
    if (Array.isArray(point) && point.length >= 2) {
      // 轮廓坐标保留到 0.0001 mm。二维图纸的细小圆角、窄槽和偏心孔不能在
      // 分析归一化时先被压成 0.01 mm，否则后面的冲头和凹模会继承这个误差。
      points.push([roundNumber(point[0], 4), roundNumber(point[1], 4)])
    }
  }
  return points
}

/** 展开轮廓多边形面积（鞋带公式），points 为闭合或非闭合环都按闭合处理。 */
function polygonArea(points) {
  if (!Array.isArray(points) || points.length < 3) return 0
  let sum = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    sum += current[0] * next[1] - next[0] * current[1]
  }
  return Math.abs(sum) / 2
}

function polygonPerimeter(points) {
  if (!Array.isArray(points) || points.length < 2) return 0
  let sum = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    sum += Math.hypot(next[0] - current[0], next[1] - current[1])
  }
  return sum
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return Math.hypot(px - ax, py - ay)
  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSq
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/** 孔壁到展开轮廓的最小距离；没有轮廓返回 null（未知，不编造数值）。 */
function computeMinHoleToEdge(holes, outline) {
  if (!holes.length || outline.length < 3) return null
  let minimum = null
  for (const hole of holes) {
    const x = finiteNumber(hole.xMm, NaN)
    const y = finiteNumber(hole.yMm, NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const radius = Math.max(0, finiteNumber(hole.diameterMm, 0) / 2)
    let nearest = Infinity
    for (let index = 0; index < outline.length; index += 1) {
      const current = outline[index]
      const next = outline[(index + 1) % outline.length]
      const distance = distanceToSegment(x, y, current[0], current[1], next[0], next[1])
      if (distance < nearest) nearest = distance
    }
    const edgeDistance = nearest - radius
    if (minimum === null || edgeDistance < minimum) minimum = edgeDistance
  }
  if (minimum === null || !Number.isFinite(minimum)) return null
  return Math.max(0, roundNumber(minimum, 2))
}

function normalizeHole(hole, index, thicknessMm) {
  const item = hole && typeof hole === 'object' ? hole : {}
  const diameter = finiteNumber(item.diameterMm, 0)
  const depth = finiteNumber(item.depthMm, 0)
  return {
    id: String(item.id || 'H' + String(index + 1)),
    diameterMm: roundNumber(diameter, 4),
    xMm: roundNumber(item.xMm, 4),
    yMm: roundNumber(item.yMm, 4),
    depthMm: roundNumber(depth > 0 ? depth : thicknessMm, 3),
    through: item.through === false ? false : true,
    mode: item.mode === 'side' ? 'side' : 'z',
    kind: String(item.kind || 'round'),
  }
}

/** 展开毛坯开口：圆孔/矩形/长槽/异形；pointsMm 是相对产品中心的多边形（圆孔为 null）。 */
function normalizeOpening(raw, index) {
  const item = raw && typeof raw === 'object' ? raw : {}
  const shape = ['circle', 'rect', 'slot', 'rounded-rect', 'polygon'].includes(String(item.shape || item.kind))
    ? String(item.shape || item.kind)
    : 'polygon'
  const points = normalizePointList(item.pointsMm)
  const diameter = finiteNumber(item.diameterMm, 0)
  const width = finiteNumber(item.widthMm, 0)
  const height = finiteNumber(item.heightMm, 0)
  const area = finiteNumber(item.areaMm2, 0)
  const perimeter = finiteNumber(item.perimeterMm, 0)
  return {
    id: String(item.id || 'O' + String(index + 1)),
    kind: shape,
    shape,
    name: String(item.name || (shape === 'circle' ? '圆孔' : '异形开口')),
    stage: String(item.stage || 'web'),
    through: item.through !== false,
    diameterMm: roundNumber(diameter, 4),
    widthMm: roundNumber(width, 4),
    heightMm: roundNumber(height, 4),
    areaMm2: roundNumber(area, 3),
    perimeterMm: roundNumber(perimeter, 3),
    xMm: roundNumber(item.xMm, 4),
    yMm: roundNumber(item.yMm, 4),
    pointsMm: shape !== 'circle' && points.length >= 3 ? points : null,
    source: String(item.source || ''),
  }
}

function normalizeBend(bend, index) {
  const item = bend && typeof bend === 'object' ? bend : {}
  return {
    id: String(item.id || 'B' + String(index + 1)),
    angleDeg: roundNumber(item.angleDeg, 2),
    radiusMm: roundNumber(item.radiusMm, 3),
    lengthMm: roundNumber(item.lengthMm, 2),
    direction: item.direction === 'down' ? 'down' : 'up',
  }
}

function bboxFromOutline(outline) {
  if (!outline.length) return { x: 0, y: 0 }
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const point of outline) {
    if (point[0] < minX) minX = point[0]
    if (point[0] > maxX) maxX = point[0]
    if (point[1] < minY) minY = point[1]
    if (point[1] > maxY) maxY = point[1]
  }
  return { x: roundNumber(maxX - minX, 2), y: roundNumber(maxY - minY, 2) }
}

function normalizeDrawing(drawing, context) {
  const base = context.base
  if (base !== '2d') return null
  const raw = drawing && typeof drawing === 'object' ? drawing : {}
  const sheet = raw.sheet && typeof raw.sheet === 'object' ? raw.sheet : {}
  const outline = normalizePointList(raw.outline).length ? normalizePointList(raw.outline) : context.outline
  const holes = Array.isArray(raw.holes)
    ? raw.holes.map((hole) => ({
      xMm: roundNumber(hole && hole.xMm, 4),
      yMm: roundNumber(hole && hole.yMm, 4),
      diameterMm: roundNumber(hole && hole.diameterMm, 4),
    }))
    : context.holes.map((hole) => ({ xMm: hole.xMm, yMm: hole.yMm, diameterMm: hole.diameterMm }))
  const texts = Array.isArray(raw.texts)
    ? raw.texts.filter((item) => typeof item === 'string' && item.trim() !== '').slice(0, MAX_TEXTS)
    : []
  const thickness = finiteNumber(raw.thicknessMm, 0) > 0 ? finiteNumber(raw.thicknessMm, 0) : context.thicknessMm
  return {
    sheet: {
      widthMm: roundNumber(sheet.widthMm, 2),
      heightMm: roundNumber(sheet.heightMm, 2),
      scale: roundNumber(sheet.scale, 3) || 1,
    },
    outline,
    holes,
    thicknessMm: thickness > 0 ? roundNumber(thickness, 4) : null,
    texts,
    views: Array.isArray(raw.views) ? raw.views.map((view) => ({
      id: String(view && view.id || ''),
      role: String(view && view.role || ''),
      bboxMm: Array.isArray(view && view.bboxMm) ? view.bboxMm.map((value) => roundNumber(value, 4)) : [],
      innerLoops: Math.max(0, Math.round(finiteNumber(view && view.innerLoops))),
      isIso: Boolean(view && view.isIso),
    })) : [],
    flatPattern: Boolean(raw.flatPattern),
  }
}

/**
 * 把 Python 返回的分析补成契约第 3 节的完整结构：缺字段给 []/0/null，
 * 绝不把 undefined 漏给前端；板厚来源与默认假设在这里统一决定。
 */
export function normalizeAnalysis(rawAnalysis, context = {}) {
  const raw = rawAnalysis && typeof rawAnalysis === 'object' ? rawAnalysis : {}
  const rawSource = raw.source && typeof raw.source === 'object' ? raw.source : {}
  const rawProduct = raw.product && typeof raw.product === 'object' ? raw.product : {}
  const ext = String(context.ext || '').toLowerCase()
  const base = rawSource.base === '3d' || rawSource.base === '2d'
    ? rawSource.base
    : (THREE_D_FORMATS.has(ext) ? '3d' : '2d')
  const args = context.args && typeof context.args === 'object' ? context.args : {}
  const sheet = context.sheet && typeof context.sheet === 'object' ? context.sheet : null
  const inputThickness = Math.max(0, finiteNumber(args.thicknessMm, 0))
  const drawingRaw = raw.drawing && typeof raw.drawing === 'object' ? raw.drawing : (base === '2d' ? raw.drawing : null)
  const drawingThickness = finiteNumber(drawingRaw && drawingRaw.thicknessMm, 0)
  const productThickness = finiteNumber(rawProduct.thicknessMm, 0)
  const rawThicknessSource = String(rawProduct.thicknessSource || '').trim()

  let thicknessSource = ''
  let thickness = 0
  if (inputThickness > 0) {
    thickness = inputThickness
    thicknessSource = 'input'
  } else if (rawThicknessSource === 'material-default' && productThickness > 0) {
    // Python 明确说明板厚是按材料默认值假设的，此时 drawing.thicknessMm 只是回填的同一个假设值，
    // 不能当成图纸实测板厚，否则闸门会漏掉“2D 图纸厚度假设 → conditional”这一档
    thickness = productThickness
    thicknessSource = 'material-default'
  } else if (drawingThickness > 0) {
    thickness = drawingThickness
    thicknessSource = 'drawing'
  } else if (base === '3d' && productThickness > 0) {
    thickness = productThickness
    thicknessSource = rawThicknessSource === '3d-floor' ? rawThicknessSource : '3d'
  } else if (THICKNESS_SOURCES.includes(rawThicknessSource) && rawThicknessSource !== 'material-default' && productThickness > 0) {
    thickness = productThickness
    thicknessSource = rawThicknessSource
  } else {
    const sheetDefault = sheet && finiteNumber(sheet.defaultThicknessMm, 0) > 0 ? finiteNumber(sheet.defaultThicknessMm, 0) : DEFAULT_THICKNESS_MM
    thickness = sheetDefault > 0 ? sheetDefault : DEFAULT_THICKNESS_MM
    thicknessSource = 'material-default'
  }
  const outline = normalizePointList(rawProduct.outline).length
    ? normalizePointList(rawProduct.outline)
    : normalizePointList(drawingRaw && drawingRaw.outline)
  const outlineBox = bboxFromOutline(outline)
  const rawBbox = rawProduct.bboxMm && typeof rawProduct.bboxMm === 'object' ? rawProduct.bboxMm : {}
  const bbox = {
    x: roundNumber(rawBbox.x, 4) || outlineBox.x,
    y: roundNumber(rawBbox.y, 4) || outlineBox.y,
    z: base === '2d' ? roundNumber(thickness, 4) : roundNumber(rawBbox.z, 4),
  }
  const holes = Array.isArray(rawProduct.holes) ? rawProduct.holes.map((hole, index) => normalizeHole(hole, index, thickness)) : []
  const openings = Array.isArray(rawProduct.openings)
    ? rawProduct.openings.map(normalizeOpening)
    : holes.map((hole, index) => normalizeOpening({ ...hole, shape: 'circle', kind: 'circle', stage: 'web' }, index))
  const bends = Array.isArray(rawProduct.bends) ? rawProduct.bends.map(normalizeBend) : []
  const features = {}
  for (const key of FEATURE_KEYS) {
    const rawValue = Math.max(0, Math.round(finiteNumber(rawProduct.features && rawProduct.features[key])))
    features[key] = key === 'hole' ? Math.max(rawValue, holes.length) : rawValue
  }
  const flatAreaRaw = finiteNumber(rawProduct.flatAreaMm2, 0)
  const flatArea = flatAreaRaw > 0 ? flatAreaRaw : (base === '2d' ? (polygonArea(outline) || bbox.x * bbox.y) : 0)
  const flatPerimeterRaw = finiteNumber(rawProduct.flatPerimeterMm, 0)
  const flatPerimeter = flatPerimeterRaw > 0 ? flatPerimeterRaw : (base === '2d' ? polygonPerimeter(outline) : 0)
  const volume = finiteNumber(rawProduct.volumeMm3, 0) > 0
    ? finiteNumber(rawProduct.volumeMm3, 0)
    : (base === '2d' && flatArea > 0 ? flatArea * thickness : 0)
  const surfaceArea = finiteNumber(rawProduct.surfaceAreaMm2, 0) > 0
    ? finiteNumber(rawProduct.surfaceAreaMm2, 0)
    : (base === '2d' && flatArea > 0 ? 2 * flatArea + flatPerimeter * thickness : 0)
  const density = sheet && finiteNumber(sheet.densityGCm3, 0) > 0
    ? finiteNumber(sheet.densityGCm3, 0)
    : (finiteNumber(rawProduct.densityGCm3, 0) > 0 ? finiteNumber(rawProduct.densityGCm3, 0) : DEFAULT_DENSITY_GCm3)
  const weight = volume > 0 ? roundNumber(volume / 1000 * density, 1) : roundNumber(rawProduct.weightG, 1)
  const materialHint = normalizeMaterialId(args.material) || normalizeMaterialId(rawProduct.materialHint) || (sheet && sheet.matched ? normalizeMaterialId(sheet.id) : '')
  const sourceWarnings = Array.isArray(rawSource.warnings) ? rawSource.warnings.filter((item) => typeof item === 'string' && item.trim() !== '') : []
  const analysis = {
    schema: ANALYSIS_SCHEMA,
    source: {
      file: workspaceRelative(context.workspace, context.sourcePath) || String(rawSource.file || ''),
      format: ext,
      name: sanitizeName(rawSource.name || context.name || args.name, 'part'),
      base,
      pythonUsed: true,
      analyzer: String(rawSource.analyzer || ''),
      warnings: sourceWarnings,
    },
    product: {
      name: sanitizeName(rawProduct.name || context.name || args.name, 'part'),
      processType: String(rawProduct.processType || ''),
      formed: rawProduct.formed === true,
      componentName: String(rawProduct.componentName || ''),
      shell: rawProduct.shell && typeof rawProduct.shell === 'object'
        ? {
          componentName: String(rawProduct.shell.componentName || ''),
          selectedSolidIndex: Math.max(0, Math.round(finiteNumber(rawProduct.shell.selectedSolidIndex))),
          ignoredSolidCount: Math.max(0, Math.round(finiteNumber(rawProduct.shell.ignoredSolidCount))),
          bboxMm: Array.isArray(rawProduct.shell.bboxMm) ? rawProduct.shell.bboxMm.map((value) => roundNumber(value, 4)) : [],
          volumeMm3: roundNumber(rawProduct.shell.volumeMm3, 2),
          surfaceAreaMm2: roundNumber(rawProduct.shell.surfaceAreaMm2, 2),
          drawDepthMm: roundNumber(rawProduct.shell.drawDepthMm, 4),
          floorThicknessMm: roundNumber(rawProduct.shell.floorThicknessMm, 4),
          nominalThicknessMm: roundNumber(rawProduct.shell.nominalThicknessMm, 4),
          measuredThicknessMm: roundNumber(rawProduct.shell.measuredThicknessMm, 4),
          uniform: rawProduct.shell.uniform === true,
          volumeAreaRatio: roundNumber(rawProduct.shell.volumeAreaRatio, 4),
          thicknessSamples: Array.isArray(rawProduct.shell.thicknessSamples)
            ? rawProduct.shell.thicknessSamples.map((sample) => ({
              distanceMm: roundNumber(sample && sample.distanceMm, 4),
              areaMm2: roundNumber(sample && sample.areaMm2, 3),
            }))
            : [],
        }
        : null,
      blankEstimate: rawProduct.blankEstimate && typeof rawProduct.blankEstimate === 'object'
        ? {
          areaMm2: roundNumber(rawProduct.blankEstimate.areaMm2, 2),
          lengthMm: roundNumber(rawProduct.blankEstimate.lengthMm, 2),
          widthMm: roundNumber(rawProduct.blankEstimate.widthMm, 2),
          method: String(rawProduct.blankEstimate.method || ''),
          confidence: String(rawProduct.blankEstimate.confidence || ''),
          allowanceMm: roundNumber(rawProduct.blankEstimate.allowanceMm, 2),
          materialAreaMm2: roundNumber(rawProduct.blankEstimate.materialAreaMm2, 2),
          projectedAreaMm2: roundNumber(rawProduct.blankEstimate.projectedAreaMm2, 2),
        }
        : null,
      bboxMm: bbox,
      volumeMm3: roundNumber(volume, 1),
      surfaceAreaMm2: roundNumber(surfaceArea, 1),
      weightG: weight,
      thicknessMm: roundNumber(thickness, 4),
      thicknessSource,
      flatAreaMm2: roundNumber(flatArea, 1),
      flatPerimeterMm: roundNumber(flatPerimeter, 2),
      openingPerimeterMm: roundNumber(finiteNumber(rawProduct.openingPerimeterMm, 0), 2),
      blankLengthMm: roundNumber(finiteNumber(rawProduct.blankLengthMm, 0) || bbox.x, 2),
      blankWidthMm: roundNumber(finiteNumber(rawProduct.blankWidthMm, 0) || bbox.y, 2),
      outline,
      holes,
      openings,
      bends,
      flatPattern: rawProduct.flatPattern && typeof rawProduct.flatPattern === 'object'
        ? {
          source: String(rawProduct.flatPattern.source || ''),
          mode: String(rawProduct.flatPattern.mode || ''),
          developed: rawProduct.flatPattern.developed === true,
          lengthMm: roundNumber(rawProduct.flatPattern.lengthMm, 2),
          widthMm: roundNumber(rawProduct.flatPattern.widthMm, 2),
          thicknessMm: roundNumber(rawProduct.flatPattern.thicknessMm, 3),
          measuredThicknessMm: roundNumber(rawProduct.flatPattern.measuredThicknessMm, 3),
          webWidthMm: roundNumber(rawProduct.flatPattern.webWidthMm, 2),
          flangeBottomMm: roundNumber(rawProduct.flatPattern.flangeBottomMm, 2),
          flangeTopMm: roundNumber(rawProduct.flatPattern.flangeTopMm, 2),
          bendCount: Math.max(0, Math.round(finiteNumber(rawProduct.flatPattern.bendCount))),
          note: String(rawProduct.flatPattern.note || ''),
        }
        : null,
      features,
      solidCount: Math.max(0, Math.round(finiteNumber(rawProduct.solidCount, 1))),
      faceCount: Math.max(0, Math.round(finiteNumber(rawProduct.faceCount, 0))),
      materialHint: materialHint || null,
    },
    drawing: normalizeDrawing(drawingRaw, { base, outline, holes, thicknessMm: thickness }),
    forming: raw.forming && typeof raw.forming === 'object'
      ? {
        targetComponent: String(raw.forming.targetComponent || ''),
        selectedSolidIndex: Math.max(0, Math.round(finiteNumber(raw.forming.selectedSolidIndex))),
        ignoredSolids: Math.max(0, Math.round(finiteNumber(raw.forming.ignoredSolids))),
        processType: String(raw.forming.processType || ''),
        drawDepthMm: roundNumber(raw.forming.drawDepthMm, 3),
        compression: String(raw.forming.compression || ''),
      }
      : null,
    risks: [],
    notes: Array.isArray(raw.notes) ? raw.notes.filter((note) => typeof note === 'string' && note.trim() !== '') : [],
    processFit: null,
    productMeshPath: null,
    productStepPath: null,
  }
  return analysis
}

/** 材料目录可能尚未加载或数据缺项，失败时只给默认板厚与密度，不阻塞分析。 */
async function loadSheetInfo(materialId) {
  const id = String(materialId || '').trim()
  if (!id) return null
  try {
    const catalog = await import('./catalog.js')
    if (!catalog || typeof catalog.getSheetMaterial !== 'function') return null
    const entry = catalog.getSheetMaterial(id)
    return entry && typeof entry === 'object' ? entry : null
  } catch {
    return null
  }
}

function materialClassOf(sheet) {
  return sheet && typeof sheet === 'object' ? String(sheet.class || '') : ''
}

/**
 * 冲压 DFM 风险：只根据真实几何度量给可执行结论；数据不足时少报，不凭空编风险。
 */
function buildRisks(analysis, sheet) {
  const risks = []
  const product = analysis.product
  const base = analysis.source.base
  const format = analysis.source.format
  const push = (risk) => {
    if (risks.length >= MAX_RISKS) return
    if (!RISK_SEVERITIES.includes(risk.severity)) risk.severity = 'medium'
    risks.push({ id: 'R' + String(risks.length + 1), code: risk.code, severity: risk.severity, title: risk.title, detail: risk.detail, suggestion: risk.suggestion })
  }
  const thickness = finiteNumber(product.thicknessMm, 0)
  const sheetClass = materialClassOf(sheet)
  const materialName = (sheet && (sheet.name || sheet.id)) || product.materialHint || '未确认材料'
  if (base === '2d') {
    push({
      code: '2d-assumption', severity: 'low', title: '二维图纸按展开件近似',
      detail: '输入是二维图纸，产品按主视图外轮廓作为展开轮廓；折弯角度、方向与圆角按注记与默认值补全，真实成形件轮廓与展开长度可能有偏差。',
      suggestion: '有三维实体模型时优先按三维模型输入；按二维图纸得到的展开尺寸需与工艺工程师复核',
    })
  }
  if (base === '3d' && product.processType === 'deep-draw') {
    const shell = product.shell || {}
    push({
      code: 'forming-shell', severity: 'low', title: '三维成形件按深拉深假设',
      detail: '输入是三维壳体/成形件，已按深拉深/冲压路线分析；板厚 ' + roundNumber(thickness, 2) + ' mm、拉深深度 ' + roundNumber(shell.drawDepthMm, 2) + ' mm。',
      suggestion: '确认成形工序、料厚与展开图；若实际是压铸/机加/塑料件，请改用对应工艺重新分析',
    })
    if (shell.uniform === false) {
      push({
        code: 'non-uniform-wall', severity: 'high', title: '壁厚非均匀，不能直接当等料厚钣金',
        detail: '外壳壁厚采样 ' + roundNumber(shell.nominalThicknessMm, 2) + '–' + roundNumber(shell.measuredThicknessMm, 2)
          + ' mm，最大/最小差异超过等料厚假设；该三维模型可能是热仿真简化实体。',
        suggestion: '提供实际料厚/展开图或按压铸/机加工艺重新评估；现阶段模具结构只能作为方案参考',
      })
    }
    if (!product.holes.length) {
      push({
        code: 'forming-no-holes', severity: 'low', title: '外壳未识别到轴向通孔',
        detail: '外壳实体上没有整圆轴向通孔；内部实体的孔/缺口没有纳入冲孔清单。',
        suggestion: '需要冲孔时请提供带孔的单件三维模型或二维工序图，并在分析后人工补充孔位',
      })
    }
  }
  if (product.thicknessSource === 'material-default') {
    push({
      code: 'thickness-assumed', severity: 'medium', title: '板厚为假设值',
      detail: '图纸没有解析到板厚，已按材料默认板厚 ' + roundNumber(thickness, 4) + ' mm 假设；冲裁间隙、冲裁力、折弯半径与报价都依赖真实板厚。',
      suggestion: '确认板厚后重新分析（传 thicknessMm 或在图纸标题栏注明板厚）',
    })
  }
  if (base === '3d' && thickness > 0 && thickness > 6) {
    push({
      code: 'thick-plate', severity: 'high', title: '板厚超出薄板冲压范围',
      detail: '识别到板厚 ' + roundNumber(thickness, 2) + ' mm，超过常规冷冲压 6 mm 上限；可能是块料/铸锻件或厚板件。',
      suggestion: '改用 CNC/铸造/锻造等工艺，或由专业厚板冲压厂评估',
    })
  }
  if (product.solidCount > 1) {
    push({
      code: 'multi-body', severity: 'high', title: '多实体/装配体',
      detail: '分析到 ' + product.solidCount + ' 个实体：一副冲压模具只对应一个冲压件，装配体需要拆分后分别开模。',
      suggestion: '拆分为单件分别开模，或评估焊接/铆接装配工艺',
    })
  }
  let minDiameter = 0
  for (const hole of product.holes) {
    if (hole.diameterMm > 0 && (minDiameter === 0 || hole.diameterMm < minDiameter)) minDiameter = hole.diameterMm
  }
  if (minDiameter > 0 && minDiameter < 0.5) {
    push({
      code: 'micro-hole', severity: 'high', title: '微孔冲裁',
      detail: '最小孔径 ' + roundNumber(minDiameter, 2) + ' mm，小于常规冲头可稳定制造的 0.5 mm，冲头易断且孔壁质量难保证。',
      suggestion: '改用精密冲压/蚀刻/激光加工，或加大孔径',
    })
  } else if (minDiameter > 0 && thickness > 0 && minDiameter < thickness) {
    push({
      code: 'small-hole', severity: 'medium', title: '孔径小于板厚',
      detail: '最小孔径 ' + roundNumber(minDiameter, 2) + ' mm 小于板厚 ' + roundNumber(thickness, 2) + ' mm，凸模强度与固定方式需专项校核。',
      suggestion: '尽量把孔径做到 ≥ 板厚；必要时用阶梯凸模、护套或分两次冲裁',
    })
  }
  const minHoleToEdge = computeMinHoleToEdge(product.holes, product.outline)
  if (minHoleToEdge !== null && thickness > 0) {
    const ratio = minHoleToEdge / thickness
    if (ratio < 1) {
      push({
        code: 'hole-edge', severity: 'high', title: '孔边距过小',
        detail: '最小孔边距 ' + roundNumber(minHoleToEdge, 2) + ' mm = ' + roundNumber(ratio, 2) + ' × 板厚，孔口易胀裂、废料易带出，模具寿命短。',
        suggestion: '孔边距建议 ≥ 1.2 × 板厚；调整孔位或增加整修/精冲工序',
      })
    } else if (ratio < 1.2) {
      push({
        code: 'hole-edge-narrow', severity: 'medium', title: '孔边距偏小',
        detail: '最小孔边距 ' + roundNumber(minHoleToEdge, 2) + ' mm = ' + roundNumber(ratio, 2) + ' × 板厚，低于推荐 1.2 × 板厚。',
        suggestion: '确认孔位公差与废料排出方式；必要时加大边距或先冲孔后落料',
      })
    }
  }
  let smallRadius = 0
  for (const bend of product.bends) {
    if (bend.radiusMm > 0 && thickness > 0 && bend.radiusMm < thickness) smallRadius += 1
  }
  if (smallRadius > 0) {
    push({
      code: 'small-bend-radius', severity: 'medium', title: '折弯半径小于板厚',
      detail: '有 ' + smallRadius + ' 道折弯内半径 < 板厚 ' + roundNumber(thickness, 2) + ' mm，折弯外侧易开裂，回弹也更大。',
      suggestion: '加大折弯内半径到 ≥ 1t；或改用更软的材料状态/退火后折弯',
    })
  }
  if (product.bends.length > 3) {
    push({
      code: 'multi-bends', severity: 'medium', title: '折弯道次偏多',
      detail: '识别到 ' + product.bends.length + ' 道折弯，普通模具与单次装夹难以完成，回弹累积难控制。',
      suggestion: '评估连续模多工位折弯或拆分工序，逐道校核回弹',
    })
  }
  if (sheetClass === 'stainless' || sheetClass === 'high-strength-steel') {
    push({
      code: 'springback', severity: 'medium', title: '材料回弹与刃口磨损',
      detail: materialName + ' 加工硬化明显、回弹大，冲裁刃口磨损快；间隙、折弯补偿与模具钢需专项处理。',
      suggestion: '间隙取区间大值，工作件用 SKD11/DC53 并做回火；折弯角按经验回弹量预补偿（插件不做回弹仿真）',
    })
  }
  const maxBlankDim = Math.max(product.bboxMm.x, product.bboxMm.y)
  if (maxBlankDim > 1000) {
    push({
      code: 'large-blank', severity: 'medium', title: '展开尺寸偏大',
      detail: '展开最大边 ' + roundNumber(maxBlankDim, 1) + ' mm，超出常规标准模架舒适范围，模架、压力机台面与吊装需专项校核。',
      suggestion: '确认压力机台面与装模高度；大件优先连续模或定制模架',
    })
  }
  if (format === 'stl') {
    push({
      code: 'stl-mesh', severity: 'medium', title: '三维网格输入',
      detail: '三维网格只有外形几何：孔、板厚与折弯特征不可靠，重量与展开面积按网格近似。',
      suggestion: '改用三维实体模型或二维图纸重新分析',
    })
  }
  if (!sheet) {
    push({
      code: 'material-unknown', severity: 'low', title: '材料未确认',
      detail: '没有可用的板材目录匹配，间隙、抗剪强度、折弯半径与报价按 SECC 参照值估算。',
      suggestion: '确认材料牌号（SPCC/SECC/SUS304/AL5052/…）后重新分析',
    })
  }
  if (product.holes.length === 0 && product.processType !== 'deep-draw') {
    push({
      code: 'no-holes', severity: 'low', title: '无冲孔特征',
      detail: '未识别到孔特征，按纯落料件评估；如果图纸有孔请确认圆孔是否被正确解析。',
      suggestion: '确认图纸孔特征图层与线型；必要时改用三维实体模型重新分析',
    })
  }
  const order = { high: 0, medium: 1, low: 2 }
  risks.sort((left, right) => order[left.severity] - order[right.severity])
  return risks.slice(0, MAX_RISKS)
}

function normalizePythonRisk(risk, index) {
  const item = risk && typeof risk === 'object' ? risk : {}
  const severity = RISK_SEVERITIES.includes(item.severity) ? item.severity : 'medium'
  return {
    id: String(item.id || 'PR' + String(index + 1)),
    code: String(item.code || 'python-' + String(index + 1)),
    severity,
    title: String(item.title || '分析风险'),
    detail: String(item.detail || ''),
    suggestion: String(item.suggestion || ''),
  }
}

/** Python 与分析层都可能有风险结论：合并去重后统一编号，避免同一问题出现两次。 */
function mergeRisks(lists) {
  const merged = []
  const seen = new Set()
  for (const list of lists) {
    for (const risk of Array.isArray(list) ? list : []) {
      const key = String(risk.code || '') + '|' + String(risk.title || '')
      if (seen.has(key)) continue
      seen.add(key)
      merged.push(risk)
    }
  }
  const order = { high: 0, medium: 1, low: 2 }
  merged.sort((left, right) => (order[left.severity] ?? 9) - (order[right.severity] ?? 9))
  return merged.slice(0, MAX_RISKS).map((risk, index) => ({ ...risk, id: 'R' + String(index + 1) }))
}

function formatNumber(value, digits = 1) {
  return String(roundNumber(finiteNumber(value), digits))
}

function markdownTable(headers, rows) {
  const lines = ['| ' + headers.join(' | ') + ' |', '| ' + headers.map(() => '---').join(' | ') + ' |']
  for (const row of rows) lines.push('| ' + row.join(' | ') + ' |')
  return lines.join('\n')
}

/** 分析报告：只写相对路径与结论，不泄露本机绝对路径。 */
export function buildInputReportMarkdown({ name, analysis, warnings, files }) {
  const product = analysis.product
  const source = analysis.source
  const lines = []
  lines.push('# 板件输入分析 · ' + name)
  lines.push('')
  lines.push('## 输入')
  lines.push('')
  lines.push(markdownTable(['项目', '内容'], [
    ['文件', source.file],
    ['格式', source.format.toUpperCase()],
    ['解析方式', source.base === '3d' ? '三维实体/网格外形分析' : '二维图纸视图解析与外轮廓展开'],
    ['长度单位', 'mm'],
  ]))
  lines.push('')
  lines.push('## 板件参数')
  lines.push('')
  const bbox = product.bboxMm
  lines.push(markdownTable(['指标', '数值'], [
    ['外形尺寸（展开）', formatNumber(bbox.x, 2) + ' × ' + formatNumber(bbox.y, 2) + ' × ' + formatNumber(bbox.z, 3) + ' mm'],
    ['体积', formatNumber(product.volumeMm3, 1) + ' mm³（' + formatNumber(product.volumeMm3 / 1000, 2) + ' cm³）'],
    ['重量', formatNumber(product.weightG, 1) + ' g'],
    ['表面积', formatNumber(product.surfaceAreaMm2, 1) + ' mm²'],
    ['板厚', formatNumber(product.thicknessMm, 3) + ' mm（来源：' + thicknessSourceLabel(product.thicknessSource) + '）'],
    ['展开面积', formatNumber(product.flatAreaMm2, 1) + ' mm²（' + formatNumber(product.flatAreaMm2 / 100, 2) + ' cm²）'],
    ['展开周长', formatNumber(product.flatPerimeterMm, 2) + ' mm'],
    ['展开外形', formatNumber(product.blankLengthMm, 2) + ' × ' + formatNumber(product.blankWidthMm, 2) + ' mm'],
    ['孔 / 槽 / 缺口 / 沉台', product.features.hole + ' / ' + product.features.slot + ' / ' + product.features.notch + ' / ' + product.features.pocket],
    ['折弯道次', String(product.bends.length)],
    ['实体数 / 面数', product.solidCount + ' / ' + product.faceCount],
    ['材料提示', product.materialHint || '未识别'],
  ]))
  lines.push('')
  if (product.holes.length) {
    lines.push('## 孔清单')
    lines.push('')
    lines.push(markdownTable(['编号', '孔径 mm', '位置 mm', '通孔', '深度 mm'], product.holes.map((hole) => [
      hole.id, formatNumber(hole.diameterMm, 2), '(' + formatNumber(hole.xMm, 2) + ', ' + formatNumber(hole.yMm, 2) + ')', hole.through ? '是' : '否', formatNumber(hole.depthMm, 2),
    ])))
    lines.push('')
  }
  if (product.bends.length) {
    lines.push('## 折弯清单')
    lines.push('')
    lines.push(markdownTable(['编号', '角度 °', '内半径 mm', '长度 mm', '方向'], product.bends.map((bend) => [
      bend.id, formatNumber(bend.angleDeg, 1), formatNumber(bend.radiusMm, 2), formatNumber(bend.lengthMm, 2), bend.direction === 'down' ? '向下' : '向上',
    ])))
    lines.push('')
  }
  if (analysis.drawing) {
    lines.push('## 图纸信息')
    lines.push('')
    lines.push(markdownTable(['项目', '内容'], [
      ['图幅', formatNumber(analysis.drawing.sheet.widthMm, 1) + ' × ' + formatNumber(analysis.drawing.sheet.heightMm, 1) + ' mm'],
      ['比例', '1:' + formatNumber(analysis.drawing.sheet.scale, 2)],
      ['图纸板厚', analysis.drawing.thicknessMm == null ? '未解析' : formatNumber(analysis.drawing.thicknessMm, 2) + ' mm'],
      ['轮廓点 / 圆孔', analysis.drawing.outline.length + ' / ' + analysis.drawing.holes.length],
      ['图纸文字', analysis.drawing.texts.slice(0, 8).join('；') || '未识别'],
    ]))
    lines.push('')
  }
  lines.push('## 冲压 DFM 风险')
  lines.push('')
  if (analysis.risks.length) {
    const severityText = { high: '高', medium: '中', low: '低' }
    lines.push(markdownTable(['等级', '风险', '说明', '建议'], analysis.risks.map((risk) => [
      severityText[risk.severity] || '中', risk.title, risk.detail, risk.suggestion,
    ])))
  } else {
    lines.push('未发现需要特别提示的 DFM 风险（仍以人工评审为准）。')
  }
  lines.push('')
  if (analysis.notes.length) {
    lines.push('## 分析说明')
    lines.push('')
    for (const note of analysis.notes) lines.push('- ' + note)
    lines.push('')
  }
  if (warnings.length) {
    lines.push('## 警告')
    lines.push('')
    for (const warning of warnings) lines.push('- ' + warning)
    lines.push('')
  }
  lines.push('## 说明')
  lines.push('')
  lines.push('本报告是参数化工程估算的输入分析，不是经审签的模具图纸；板厚、材料与展开尺寸必须由用户或工艺工程师确认。')
  return lines.join('\n')
}

function resolvePathField(value, baseDir) {
  if (typeof value !== 'string' || value.trim() === '') return null
  return path.isAbsolute(value) ? value : path.resolve(baseDir, value)
}

/** 产品网格来自 Python，校验结构与尺寸即可；schema 不匹配时降级为警告而不是让分析失败。 */
function validateMeshFile(meshPath, warnings) {
  if (!meshPath || !fs.existsSync(meshPath)) {
    warnings.push('未生成产品预览网格，三维预览可能缺少产品实体')
    return null
  }
  try {
    const mesh = JSON.parse(fs.readFileSync(meshPath, 'utf8'))
    if (!mesh || typeof mesh !== 'object' || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.indices)) {
      warnings.push('产品预览网格数据不完整，三维预览可能缺少产品实体')
      return null
    }
    if (mesh.vertices.length < 9 || mesh.indices.length < 3) {
      warnings.push('产品网格为空，三维预览可能缺少产品实体')
      return null
    }
    return meshPath
  } catch (error) {
    warnings.push('产品网格文件无法读取：' + (error instanceof Error ? error.message : String(error)))
    return null
  }
}

function errorText(run, payload) {
  if (payload && typeof payload.error === 'string' && payload.error.trim() !== '') return '板件分析未完成：' + businessText(payload.error.trim())
  if (run && typeof run.error === 'string' && run.error.trim() !== '') return '板件分析未完成：' + businessText(run.error.trim())
  return '板件分析未完成：计算环境没有返回结果'
}

/** 写盘时把绝对路径换成相对路径：工作区内相对工作区，否则相对输出目录。 */
function diskPath(value, workspace, workDir) {
  if (typeof value !== 'string' || value.trim() === '') return null
  const absolute = path.resolve(value)
  if (workspace && isInside(workspace, absolute)) return path.relative(workspace, absolute).split(path.sep).join('/')
  if (workDir && isInside(workDir, absolute)) return path.relative(workDir, absolute).split(path.sep).join('/')
  return path.basename(absolute)
}

/** 返回给宿主的文件路径统一相对 workDir（契约 10.1），报告与工具输出都不暴露绝对路径。 */
function workDirRelative(workDir, value) {
  if (typeof value !== 'string' || value.trim() === '') return ''
  const absolute = path.resolve(value)
  if (workDir && isInside(workDir, absolute)) return path.relative(workDir, absolute).split(path.sep).join('/')
  return path.basename(absolute)
}

function analysisForDisk(analysis, workspace, workDir) {
  const clone = JSON.parse(JSON.stringify(analysis))
  clone.productMeshPath = diskPath(clone.productMeshPath, workspace, workDir)
  clone.productStepPath = diskPath(clone.productStepPath, workspace, workDir)
  return clone
}

/**
 * 分析板件输入并写出 workDir/input 下的分析结果。
 * env: { workspacePath, pluginDir, pythonPath, timeoutMs, logger, workDir }
 */
export async function analyzeInput(args, env) {
  const input = args && typeof args === 'object' ? args : {}
  const options = env && typeof env === 'object' ? env : {}
  const warnings = []
  const workspace = typeof options.workspacePath === 'string' && options.workspacePath.trim() !== ''
    ? path.resolve(options.workspacePath)
    : ''
  const rawPath = String(input.path || '').trim()
  if (rawPath === '') {
    return { ok: false, error: '缺少板件图纸路径：请提供 STEP/STP/IGES/STL/DXF/DWG/PDF 文件', warnings }
  }
  if (workspace === '') {
    return { ok: false, error: '缺少会话工作区，无法读取板件图纸；请在会话里上传图纸后重试', warnings }
  }
  const sourcePath = path.isAbsolute(rawPath) ? rawPath : path.resolve(workspace, rawPath)
  let stat = null
  try {
    stat = fs.statSync(sourcePath)
  } catch {
    return { ok: false, error: '板件图纸不存在：' + workspaceRelative(workspace, sourcePath), warnings }
  }
  if (!stat.isFile()) {
    return { ok: false, error: '板件图纸路径不是文件：' + workspaceRelative(workspace, sourcePath), warnings }
  }
  if (stat.size <= 0) {
    return { ok: false, error: '板件图纸为空文件：' + workspaceRelative(workspace, sourcePath), warnings }
  }
  const ext = path.extname(sourcePath).toLowerCase().replace('.', '')
  if (!SUPPORTED_FORMATS.includes(ext)) {
    return {
      ok: false,
      error: '不支持的板件格式 .' + (ext || '未知') + '；支持 ' + SUPPORTED_FORMATS.map((item) => item.toUpperCase()).join('、'),
      warnings,
    }
  }
  const name = sanitizeName(input.name || path.basename(sourcePath, path.extname(sourcePath)))
  const workDir = typeof options.workDir === 'string' && options.workDir.trim() !== ''
    ? (path.isAbsolute(options.workDir) ? path.resolve(options.workDir) : path.resolve(workspace, options.workDir))
    : path.join(workspace, 'hardware-mold', name)
  const inputDir = path.join(workDir, 'input')
  try {
    fs.mkdirSync(inputDir, { recursive: true })
  } catch (error) {
    return { ok: false, error: '无法创建分析输出目录：' + (error instanceof Error ? error.message : String(error)), warnings }
  }
  const pythonInfo = resolvePython({ pythonPath: options.pythonPath }, options.logger)
  if (!pythonInfo || !pythonInfo.command) {
    return {
      ok: false,
      error: '缺少几何分析环境，无法读取板件图纸；请在插件设置中完成几何环境配置后重试',
      warnings,
    }
  }
  const helperPath = path.join(pluginRootOf(options), 'host', 'python', 'hmold_analyze.py')
  if (!fs.existsSync(helperPath)) {
    return { ok: false, error: '板件分析组件不完整，请重新安装插件后再试', warnings }
  }
  const timeoutMs = clampNumber(options.timeoutMs, 15000, 600000, 180000)
  const materialRaw = typeof input.material === 'string' ? normalizeMaterialId(input.material) : ''
  const thicknessRaw = finiteNumber(input.thicknessMm, 0)
  const quantityRaw = finiteNumber(input.quantity, 0)
  const request = {
    path: sourcePath,
    ext,
    workDir: inputDir,
    options: {
      material: materialRaw || null,
      thicknessMm: thicknessRaw > 0 ? roundNumber(thicknessRaw, 3) : 0,
      productType: String(input.productType || 'auto'),
      quantity: quantityRaw > 0 ? Math.round(quantityRaw) : 0,
      componentName: String(input.componentName || ''),
    },
  }
  if (options.logger && typeof options.logger.info === 'function') {
    options.logger.info('开始板件分析', { format: ext, python: pythonInfo.command })
  }
  const run = await runPythonHelper({
    helperPath,
    request,
    pythonPath: pythonInfo.command,
    timeoutMs,
    logger: options.logger,
  })
  try {
    const payload = run && run.payload && typeof run.payload === 'object' ? run.payload : null
    if (!run.ok || !payload || payload.ok !== true || !payload.analysis) {
      if (options.logger && typeof options.logger.warn === 'function' && run && run.stderr) {
        options.logger.warn('板件分析子进程输出', { stderr: String(run.stderr).slice(-800) })
      }
      return {
        ok: false,
        error: errorText(run, payload),
        warnings: payload && Array.isArray(payload.warnings) ? payload.warnings : [],
      }
    }
    const pythonWarnings = (Array.isArray(payload.warnings) ? payload.warnings : []).map((item) => businessText(item))
    const sheet = materialRaw ? await loadSheetInfo(materialRaw) : null
    if (materialRaw && sheet && sheet.matched === false) {
      warnings.push('板材「' + materialRaw + '」不在板材目录，间隙、折弯与报价按同类材料近似估算')
    }
    const analysis = normalizeAnalysis(payload.analysis, {
      workspace,
      sourcePath,
      ext,
      name,
      args: input,
      sheet,
    })
    for (const warning of pythonWarnings) {
      const item = String(warning || '').trim()
      if (item && !warnings.includes(item)) warnings.push(item)
    }
    for (const warning of analysis.source.warnings) {
      const item = businessText(String(warning || '').trim())
      if (item && !warnings.includes(item)) warnings.push(item)
    }
    analysis.source.warnings = analysis.source.warnings.map((item) => businessText(item))
    if (analysis.product.thicknessSource === 'material-default') {
      const assumption = '二维图纸未解析到板厚，已按材料默认板厚 ' + analysis.product.thicknessMm + ' mm 假设'
      if (!warnings.includes(assumption)) warnings.push(assumption)
    }
    const meshPath = resolvePathField(payload.analysis.productMeshPath, inputDir)
    analysis.productMeshPath = validateMeshFile(meshPath, warnings)
    const stepPath = resolvePathField(payload.analysis.productStepPath, inputDir)
    if (stepPath && fs.existsSync(stepPath) && fs.statSync(stepPath).size > 200) {
      analysis.productStepPath = stepPath
    } else {
      if (stepPath) warnings.push('板件立体模型未生成，三维装配将对板件做外形近似')
      analysis.productStepPath = null
    }
    const pythonRisks = Array.isArray(payload.analysis.risks)
      ? payload.analysis.risks.map((risk, index) => normalizePythonRisk(risk, index))
      : []
    analysis.risks = mergeRisks([pythonRisks, buildRisks(analysis, sheet)]).map((risk) => ({
      ...risk,
      title: businessText(risk.title),
      detail: businessText(risk.detail),
      suggestion: businessText(risk.suggestion),
    }))
    analysis.notes = analysis.notes.map((item) => businessText(item))
    if (!analysis.notes.length) {
      analysis.notes.push(analysis.source.base === '3d' ? '三维输入按实体几何分析' : '二维输入按图纸外轮廓展开近似')
    }
    if (analysis.source.base === '2d') analysis.notes.push('展开尺寸为规则化展开结果，折弯展开长度需工艺工程师复核')
    const analysisPath = path.join(inputDir, 'analysis.json')
    const reportPath = path.join(inputDir, '板件分析报告.md')
    const files = []
    try {
      fs.writeFileSync(analysisPath, JSON.stringify(analysisForDisk(analysis, workspace, workDir), null, 2) + '\n', 'utf8')
      files.push({ path: 'input/analysis.json', label: '板件分析结果' })
    } catch (error) {
      warnings.push('板件分析结果保存失败，请检查工作区写入权限后重试')
    }
    try {
      const fileEntries = [
        ...files,
        ...(analysis.productMeshPath ? [{ path: workDirRelative(workDir, analysis.productMeshPath), label: '板件预览网格' }] : []),
        ...(analysis.productStepPath ? [{ path: workDirRelative(workDir, analysis.productStepPath), label: '板件立体模型' }] : []),
      ]
      const report = buildInputReportMarkdown({ name, analysis, warnings, files: fileEntries })
      fs.writeFileSync(reportPath, report + '\n', 'utf8')
      files.push({ path: 'input/板件分析报告.md', label: '板件分析报告' })
    } catch (error) {
      warnings.push('板件分析报告保存失败，请检查工作区写入权限后重试')
    }
    if (analysis.productMeshPath) files.push({ path: workDirRelative(workDir, analysis.productMeshPath), label: '板件预览网格' })
    if (analysis.productStepPath) files.push({ path: workDirRelative(workDir, analysis.productStepPath), label: '板件立体模型' })
    if (options.logger && typeof options.logger.info === 'function') {
      options.logger.info('板件分析完成', {
        format: ext,
        thicknessMm: analysis.product.thicknessMm,
        holes: analysis.product.holes.length,
        bends: analysis.product.bends.length,
        risks: analysis.risks.length,
      })
    }
    return { ok: true, analysis, files, warnings }
  } catch (error) {
    return {
      ok: false,
      error: '板件分析结果整理失败，请检查图纸内容后重试',
      warnings,
    }
  }
}
