/**
 * 把上传 SVG 解析结果包装成与参数化盒型一致的 spec/box，供拼版、报价、报告与 .pack 预览复用。
 *
 * 2D 刀版没有盒高/折叠树，3D 页签会显示「仅 2D」；报价中的盒高使用可配置的估算深度，
 * 仅用于面积/工装摊销，不代表真实盒高，必须在输出里标注。
 */
import * as catalogDefault from './catalog.js'

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function resolveCatalog(catalog) {
  return catalog && typeof catalog.getBoard === 'function' ? catalog : catalogDefault
}

/** 参数化盒型复用不了的字段在这里显式补齐。 */
export function buildSvgScheme({ importResult, args = {}, settings = {}, catalog } = {}) {
  const cat = resolveCatalog(catalog)
  const flat = importResult.flat
  const analysis = importResult.analysis
  const warnings = [...(analysis.warnings || [])]
  const boardId = String(args.material || (settings && settings.defaultMaterial) || 'SBS-350')
  const board = cat.getBoard(boardId)
  if (!board) throw new Error('未知刀版材料，请查材料目录。')
  const family = board.family
  if (!['folding-carton', 'corrugated', 'commercial'].includes(family)) throw new Error('上传刀版只支持单张纸，卷材请指定袋型或标签生成。')
  if (args.quantity != null && (!Number.isSafeInteger(args.quantity) || args.quantity < 1 || args.quantity > 100000000)) throw new Error('成品数量应为正整数且不超过一亿。')
  if (args.printMethod && args.printMethod !== 'auto' && !board.printMethods.includes(args.printMethod)) throw new Error('印刷方式与刀版材料不匹配。')
  const depthMm = Math.max(1, number(args.depthMm, Math.max(10, round(flat.heightMm * 0.1, 2))))
  const quantity = Math.max(1, Math.round(number(args.quantity, 1000)))
  const processColors = Math.max(0, Math.min(8, Math.round(number(args.colors, 4))))
  const spotColors = Array.isArray(args.spotColors) ? args.spotColors.map((item) => String(item).trim()).filter(Boolean).slice(0, 6) : []
  const finishings = Array.isArray(args.finishings) ? args.finishings.map(String).filter(Boolean) : []
  const region = cat.getRegion(args.region || (settings && settings.region) || cat.RATE_DEFAULTS.region) || cat.getRegion('other')
  const printMethod = ['auto', 'offset', 'digital', 'flexo'].includes(String(args.printMethod || 'auto')) ? String(args.printMethod || 'auto') : 'auto'
  const layoutMode = ['auto', 'rect', 'nest'].includes(String(args.layoutMode || (settings && settings.defaultLayoutMode) || 'auto')) ? String(args.layoutMode || (settings && settings.defaultLayoutMode) || 'auto') : 'auto'
  const unit = analysis.units && analysis.units.unit || 'mm'
  const warningsExtra = [
    '上传的刀版图纸只提供二维展开数据，没有三维折叠结构；三维页签会提示仅支持二维，盒高 ' + depthMm + ' mm 仅用于报价面积估算。',
    '上传刀版的工艺图层按名称与颜色识别；刀线、压痕及烫金、局部 UV、击凸、开窗等图层需可追溯，命名不规范时可能在预检中降级。',
    '特殊工艺分色图只做定位与面积参考，不替代印前分色文件与刀模图。',
  ]
  for (const item of warningsExtra) if (!warnings.includes(item)) warnings.push(item)
  const spec = {
    schema: 'planb-pack/spec/v1',
    style: 'custom-svg',
    styleName: '上传刀版图纸',
    styleCode: 'SVG',
    family,
    closure: 'custom',
    tuck: 'none',
    boardId: board.id,
    boardName: board.name,
    boardFamily: board.family,
    material: board.id,
    boardThicknessMm: Number(board.caliperMm) || 0.4,
    boardGsm: Number(board.gsm) || 0,
    lengthMm: flat.widthMm,
    widthMm: flat.heightMm,
    depthMm,
    quantity,
    processColors,
    spotColors,
    colorSummary: processColors + 'C' + (spotColors.length ? ' + ' + spotColors.length + ' 专色' : ''),
    printMethod,
    printSides: 1,
    finishings,
    region: region.id,
    regionName: region.name,
    bleedMm: Math.max(0, number(args.bleedMm, 3)),
    safeMm: Math.max(0, number(args.safeMm, 5)),
    gapMm: Math.max(0, number(args.gapMm, 3)),
    marginMm: Math.max(0, number(args.marginMm, 8)),
    gripMm: Math.max(0, number(args.gripMm, 10)),
    allowRotate: args.allowRotate !== false,
    sheetParent: String(args.sheetParent || 'auto'),
    layoutMode,
    grain: String(args.grain || 'flatY'),
    grainSource: 'svg',
    inkCoveragePct: null,
    notes: String(args.notes || ''),
    warnings,
    svg: {
      filename: analysis.filename,
      unitScale: args.unitScale,
      unit,
      bbox: analysis.bbox,
      outerClosed: analysis.outerClosed,
      verdict: analysis.verdict,
    },
  }
  const dimensions = {
    lengthMm: flat.widthMm,
    widthMm: flat.heightMm,
    depthMm,
    boardThicknessMm: Number(board.caliperMm) || 0.4,
    innerLengthMm: round(flat.widthMm - 2 * (Number(board.caliperMm) || 0.4), 2),
    innerWidthMm: round(flat.heightMm - 2 * (Number(board.caliperMm) || 0.4), 2),
    innerDepthMm: round(depthMm - (Number(board.caliperMm) || 0.4), 2),
  }
  const box = {
    style: 'custom-svg',
    styleName: '上传刀版图纸',
    styleCode: 'SVG',
    family,
    closure: 'custom',
    tuck: 'none',
    dimensions,
    board: { id: board.id, name: board.name, family, gsm: board.gsm, caliperMm: board.caliperMm },
    flat,
    fold: {
      nodes: [],
      stages: [],
      foldedBBox: { min: [0, 0, 0], max: [flat.widthMm, flat.heightMm, depthMm], size: [flat.widthMm, flat.heightMm, depthMm] },
      notes: ['上传刀版只有二维展开数据，未提供折叠结构、粘口与盒高；三维折叠不可用。', '如需三维折叠，请使用参数化盒型或补充折叠、拼装关系。'],
    },
    mesh: { vertices: [], faces: [], bbox: { min: [0, 0, 0], max: [flat.widthMm, flat.heightMm, depthMm] }, triangleCount: 0, vertexCount: 0 },
    nestingPolygons: flat.outerContour ? [flat.outerContour] : [],
    metrics: {
      flatWidthMm: flat.widthMm,
      flatHeightMm: flat.heightMm,
      foldedSizeMm: [flat.widthMm, flat.heightMm, depthMm],
      nodeCount: 0,
      cutSegments: (flat.paths || []).filter((path) => path.kind === 'cut').length,
      creaseSegments: (flat.paths || []).filter((path) => path.kind === 'crease').length,
      dielineAreaMm2: flat.metrics.dielineAreaMm2,
    },
    customSvg: { analysis, source: analysis.filename || '' },
    warnings,
  }
  return { spec, box, warnings }
}

export default { buildSvgScheme }
