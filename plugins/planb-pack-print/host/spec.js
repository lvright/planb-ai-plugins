/**
 * 包装印刷任务的规格归一化与硬约束校验。
 *
 * 归一化只补默认值与可读标签，不静默修正关键尺寸；越出盒型范围、材料家族不匹配
 * 或超出纸板承印能力时由 validateSpec 明确报错。报价/工艺的估算假设写入 warnings，
 * 由报告与 .pack 预览展示。
 */
import * as catalog from './catalog.js'

export const SPEC_SCHEMA = 'planb-pack/spec/v1'

export const DEFAULT_OPTIONS = {
  style: 'rte',
  boardId: '',
  lengthMm: null,
  widthMm: null,
  depthMm: null,
  quantity: null,
  colors: null,
  spotColors: [],
  printMethod: 'auto',
  printSides: 1,
  finishings: [],
  region: '',
  bleedMm: null,
  safeMm: 5,
  gapMm: null,
  marginMm: 8,
  gripMm: null,
  allowRotate: false,
  sheetParent: 'auto',
  layoutMode: 'auto',
  sizeBasis: 'outside',
  grain: 'auto',
  inkCoveragePct: null,
  notes: '',
}

function pick(raw, key) {
  if (!raw || typeof raw !== 'object') return undefined
  if (raw[key] !== undefined) return raw[key]
  if (raw.options && typeof raw.options === 'object' && raw.options[key] !== undefined) return raw.options[key]
  return undefined
}

function finiteNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function positiveNumber(value, fallback) {
  const number = finiteNumber(value)
  return number !== null && number > 0 ? number : fallback
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function uniqueStrings(values) {
  const out = []
  for (const value of Array.isArray(values) ? values : []) {
    const text = String(value == null ? '' : value).trim()
    if (text && !out.includes(text)) out.push(text)
  }
  return out
}

function styleId(raw, settings) {
  const requested = pick(raw, 'style') || (settings && settings.defaultStyle) || DEFAULT_OPTIONS.style
  return String(requested || DEFAULT_OPTIONS.style).trim()
}

/** 盒型默认值 + 原始参数 → 可用于几何/工艺/报价的规格对象。 */
export function normalizeSpec(raw, settings = {}) {
  const warnings = []
  const requestedStyle = styleId(raw, settings)
  let style = catalog.getStyle(requestedStyle)
  if (!style) {
    style = catalog.getStyle(DEFAULT_OPTIONS.style) || catalog.STYLES[0]
    warnings.push('未知盒型 ' + requestedStyle + '，已改用 ' + style.name + '（' + style.id + '）。')
  }
  const defaults = catalog.styleDefaults(style)

  const inputLengthMm = positiveNumber(pick(raw, 'lengthMm'), defaults.lengthMm)
  const inputWidthMm = positiveNumber(pick(raw, 'widthMm'), defaults.widthMm)
  const inputDepthMm = positiveNumber(pick(raw, 'depthMm'), defaults.depthMm)
  const rawSizeBasis = String(pick(raw, 'sizeBasis') || 'outside').trim().toLowerCase()
  const sizeBasis = rawSizeBasis === 'inside' ? 'inside' : 'outside'
  if (rawSizeBasis !== 'outside' && rawSizeBasis !== 'inside') warnings.push('未知尺寸基准 ' + rawSizeBasis + '，已按外尺寸处理。')

  const explicitBoardId = String(pick(raw, 'boardId') || pick(raw, 'material') || '').trim()
  const requestedBoardId = String(explicitBoardId || (settings && settings.defaultMaterial) || '').trim()
  let board = requestedBoardId ? catalog.getBoard(requestedBoardId) : null
  if (!board) {
    board = catalog.defaultBoardForStyle(style)
    if (requestedBoardId) warnings.push('未知纸板 ' + requestedBoardId + '，已改用 ' + (board ? board.name : '默认纸板') + '。')
  } else if (board.family !== style.family) {
    const original = board.name
    // 用户显式指定的材料与盒型家族不符时必须保留原选择交给 validateSpec 拒绝，不能静默换料。
    if (explicitBoardId) {
      warnings.push('纸板 ' + original + ' 属于 ' + board.family + ' 家族，与盒型 ' + style.name + ' 不匹配，将拒绝生成。')
    } else {
      board = catalog.defaultBoardForStyle(style)
      warnings.push('默认纸板 ' + original + ' 与盒型 ' + style.name + ' 不匹配，已改用 ' + board.name + '。')
    }
  }
  if (!board) throw new Error('没有可用于盒型 ' + style.name + ' 的纸板数据。')

  // 内尺寸基准：几何/刀模统一按外尺寸计算；内尺寸加回两侧纸厚，保留输入值用于报告。
  const boardThicknessMm = Number(board.caliperMm) || 0.4
  const lengthMm = sizeBasis === 'inside' ? inputLengthMm + 2 * boardThicknessMm : inputLengthMm
  const widthMm = sizeBasis === 'inside' ? inputWidthMm + 2 * boardThicknessMm : inputWidthMm
  const depthMm = sizeBasis === 'inside' ? inputDepthMm + 2 * boardThicknessMm : inputDepthMm

  const quantityDefault = Number(style.defaultQuantity) || Number(settings.defaultQuantity) || 5000
  const quantity = Math.round(positiveNumber(pick(raw, 'quantity'), quantityDefault))

  const isCorrugated = style.family === 'corrugated'
  const colorDefault = isCorrugated ? 1 : 4
  const requestedColors = pick(raw, 'colors')
  let processColors = colorDefault
  if (requestedColors !== undefined && requestedColors !== null) {
    if (Array.isArray(requestedColors)) {
      processColors = requestedColors.length
    } else {
      processColors = Math.round(finiteNumber(requestedColors) ?? colorDefault)
    }
  }
  processColors = clamp(processColors, 0, 8)
  const spotColors = uniqueStrings(pick(raw, 'spotColors')).slice(0, 6)

  const finishings = []
  for (const id of uniqueStrings(pick(raw, 'finishings'))) {
    const finishing = catalog.getFinishing(id)
    if (!finishing) {
      warnings.push('未知表面工艺 ' + id + '，已忽略。')
      continue
    }
    if (!finishing.families.includes(style.family)) {
      warnings.push('表面工艺 ' + finishing.name + ' 不适用于 ' + style.name + '，已忽略。')
      continue
    }
    finishings.push(id)
  }

  const rawRegion = String(pick(raw, 'region') || (settings && settings.region) || catalog.RATE_DEFAULTS.region || 'shenzhen').trim()
  let region = catalog.getRegion(rawRegion)
  if (!region) {
    region = catalog.getRegion(catalog.RATE_DEFAULTS.region)
    warnings.push('未知地区 ' + rawRegion + '，已改用 ' + region.name + ' 费率。')
  }

  const bleedDefault = isCorrugated ? 5 : 3
  const bleedMm = clamp(positiveNumber(pick(raw, 'bleedMm'), bleedDefault), 1, 10)
  const safeMm = clamp(positiveNumber(pick(raw, 'safeMm'), 5), 2, 20)
  const gapDefault = isCorrugated ? 4 : 3
  const gapMm = clamp(positiveNumber(pick(raw, 'gapMm'), gapDefault), 1, 20)
  const marginMm = clamp(positiveNumber(pick(raw, 'marginMm'), 8), 3, 30)
  const gripMm = clamp(positiveNumber(pick(raw, 'gripMm'), isCorrugated ? 12 : 10), 5, 30)

  const rawMethod = String(pick(raw, 'printMethod') || 'auto').trim()
  const printMethod = rawMethod === 'auto' || catalog.getPrintMethod(rawMethod) ? rawMethod : 'auto'
  if (rawMethod !== 'auto' && printMethod === 'auto') warnings.push('未知印刷方式 ' + rawMethod + '，已改为自动选择。')

  const requestedSides = Math.round(finiteNumber(pick(raw, 'printSides')) ?? 1)
  let printSides = requestedSides === 2 ? 2 : 1
  if (isCorrugated && printSides === 2) {
    warnings.push('瓦楞箱通常只印一面；printSides=2 已按单面估算。')
    printSides = 1
  }

  const requestedCoverage = finiteNumber(pick(raw, 'inkCoveragePct'))
  const inkCoveragePct = requestedCoverage === null ? null : clamp(requestedCoverage, 5, 100)

  const sheetParentRequested = String(pick(raw, 'sheetParent') || 'auto').trim()
  const sheetParent = sheetParentRequested === 'auto' || catalog.getSheetParent(sheetParentRequested)
    ? sheetParentRequested
    : 'auto'
  if (sheetParentRequested !== 'auto' && sheetParent === 'auto') warnings.push('未知开纸规格 ' + sheetParentRequested + '，已改为自动选择。')

  const layoutRequested = String(pick(raw, 'layoutMode') || (settings && settings.defaultLayoutMode) || 'auto').trim()
  const layoutMode = ['auto', 'rect', 'nest'].includes(layoutRequested) ? layoutRequested : 'auto'
  const grainRequested = String(pick(raw, 'grain') || 'auto').trim()
  const grain = ['auto', 'flatX', 'flatY'].includes(grainRequested) ? grainRequested : 'auto'
  const resolvedGrain = grain === 'auto' ? style.grain : grain

  const spec = {
    schema: SPEC_SCHEMA,
    style: style.id,
    styleName: style.name,
    styleCode: style.code,
    family: style.family,
    closure: style.closure,
    tuck: style.tuck,
    boardId: board.id,
    boardName: board.name,
    boardFamily: board.family,
    material: board.id,
    boardThicknessMm: Number(board.caliperMm) || 0.4,
    boardGsm: Number(board.gsm) || 0,
    lengthMm: Number(lengthMm.toFixed(2)),
    widthMm: Number(widthMm.toFixed(2)),
    depthMm: Number(depthMm.toFixed(2)),
    sizeBasis,
    inputLengthMm: Number(inputLengthMm.toFixed(2)),
    inputWidthMm: Number(inputWidthMm.toFixed(2)),
    inputDepthMm: Number(inputDepthMm.toFixed(2)),
    quantity,
    processColors,
    spotColors,
    colorSummary: processColors + 'C' + (spotColors.length ? ' + ' + spotColors.length + ' 专色' : ''),
    printMethod,
    printSides,
    finishings,
    region: region.id,
    regionName: region.name,
    bleedMm,
    safeMm,
    gapMm,
    marginMm,
    gripMm,
    allowRotate: pick(raw, 'allowRotate') === true,
    sheetParent,
    layoutMode,
    grain: resolvedGrain,
    grainSource: grain === 'auto' ? 'style' : 'user',
    inkCoveragePct,
    notes: String(pick(raw, 'notes') || '').slice(0, 1000),
    warnings,
  }
  return spec
}

/** 硬约束校验：返回 errors 与 warnings；errors 非空时不应生成方案。 */
export function validateSpec(spec) {
  const errors = []
  const warnings = []
  const style = catalog.getStyle(spec.style)
  const board = catalog.getBoard(spec.boardId)
  if (!style) errors.push('未知盒型：' + String(spec.style || ''))
  if (!board) errors.push('未知纸板：' + String(spec.boardId || ''))
  if (!style || !board) return { ok: false, errors, warnings }

  const dims = [
    ['长度', 'lengthMm', spec.lengthMm],
    ['宽度', 'widthMm', spec.widthMm],
    ['高度', 'depthMm', spec.depthMm],
  ]
  for (const [label, key, value] of dims) {
    const number = Number(value)
    if (!Number.isFinite(number) || number <= 0) {
      errors.push(label + '必须是大于 0 的毫米数。')
      continue
    }
    const range = style.ranges && style.ranges[key]
    if (Array.isArray(range) && (number < range[0] || number > range[1])) {
      errors.push(label + ' ' + number + ' mm 超出 ' + style.name + ' 支持范围 ' + range[0] + '–' + range[1] + ' mm。')
    }
  }

  if (board.family !== style.family) errors.push('纸板 ' + board.name + ' 与盒型 ' + style.name + ' 家族不匹配。')
  if (Number(board.caliperMm) < 0.2 || Number(board.caliperMm) > 10) errors.push('纸板厚度超出 0.2–10 mm 的估算范围。')

  const maxDim = Math.max(Number(spec.lengthMm), Number(spec.widthMm), Number(spec.depthMm))
  if (Number.isFinite(maxDim) && maxDim > Number(board.maxBoxMm) * 1.35) {
    errors.push('最大尺寸 ' + maxDim + ' mm 超过纸板 ' + board.name + ' 的结构上限 ' + board.maxBoxMm + ' mm 的 1.35 倍，请换材料或改盒型。')
  } else if (Number.isFinite(maxDim) && maxDim > Number(board.maxBoxMm)) {
    warnings.push('最大尺寸接近/超过纸板建议上限 ' + board.maxBoxMm + ' mm，需做结构与堆码校核。')
  }

  if (style.closure === 'tuck' && Number(board.caliperMm) >= 0.6) {
    warnings.push('纸板厚度 ' + board.caliperMm + ' mm 较厚，插口与压痕需放大间隙并先做首件试折。')
  }
  if (Number(spec.depthMm) > 0 && Number(spec.depthMm) < 40 && style.closure === 'tuck') {
    warnings.push('盒高 ' + spec.depthMm + ' mm 较浅，插口/防尘翼可能干涉，建议首件确认。')
  }
  if (style.id === 'rsc') {
    const girth = 2 * (Number(spec.lengthMm) + Number(spec.widthMm))
    if (girth > 3200) errors.push('箱体展开周长 ' + girth + ' mm 超过普通瓦楞开槽设备的常用上限 3200 mm。')
    if (Number(spec.depthMm) > 1.6 * Math.max(Number(spec.lengthMm), Number(spec.widthMm))) {
      warnings.push('箱高明显大于长宽，堆码稳定性与边压强度需复核。')
    }
  }
  const volume = Number(spec.lengthMm) * Number(spec.widthMm) * Number(spec.depthMm)
  if (volume > 0 && volume < 8000 && style.family === 'folding-carton') warnings.push('盒体容积很小，糊盒/插口调试难度较高，建议打样。')

  if (spec.processColors > (board.printMethods.includes('offset') ? 8 : 6)) warnings.push('颜色数较多，需确认印刷机色组与专色墨。')
  if (spec.spotColors.length > 4) warnings.push('专色超过 4 个，版费与调墨时间会显著增加。')
  if (!Number.isFinite(Number(spec.quantity)) || Number(spec.quantity) <= 0) errors.push('订单量必须是正整数。')

  return { ok: errors.length === 0, errors, warnings }
}

export function describeSpec(spec) {
  return spec.styleName + ' ' + spec.lengthMm + '×' + spec.widthMm + '×' + spec.depthMm + ' mm · ' + spec.boardName + ' · ' + spec.quantity + ' 件 · ' + spec.colorSummary
}
