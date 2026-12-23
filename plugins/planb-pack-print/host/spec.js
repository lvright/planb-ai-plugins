/**
 * 包装印刷任务的规格归一化与硬约束校验。
 *
 * 归一化只补默认值与可读标签，不静默修正关键尺寸；越出盒型范围、材料家族不匹配
 * 或超出纸板承印能力时由 validateSpec 明确报错。报价/工艺的估算假设写入 warnings，
 * 由报告与 .pack 预览展示。
 */
import { normalizePouch, validatePouch } from './pouches.js'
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

const FIELD_LABELS = {
  lengthMm: '长度',
  widthMm: '宽度',
  depthMm: '高度',
  quantity: '订单量',
  colors: '印刷色数',
  bleedMm: '出血',
  safeMm: '安全线',
  gapMm: '拼版间距',
  marginMm: '拼版留边',
  gripMm: '咬口',
  printSides: '印刷面数',
  inkCoveragePct: '油墨覆盖率',
  cornerRadiusMm: '圆角半径',
  webWidthMm: '卷宽',
  repeatMm: '版周',
  pressColors: '可用色组数',
  maxPressWidthMm: '最大进料幅宽',
  minBleedMm: '最小出血',
}

function pick(raw, key) {
  if (!raw || typeof raw !== 'object') return undefined
  if (raw[key] !== undefined) return raw[key]
  if (raw.options && typeof raw.options === 'object' && raw.options[key] !== undefined) return raw.options[key]
  return undefined
}

function numeric(raw, key, fallback, min, max, integer = false) {
  const value = pick(raw, key)
  if (value == null) return fallback
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new Error((FIELD_LABELS[key] || '该项') + '必须在 ' + min + '–' + max + ' 范围内' + (integer ? '且为整数' : '') + '。')
  }
  return value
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
  const style = catalog.getStyle(requestedStyle)
  if (!style) throw new Error('未知包装或印品结构 ' + requestedStyle + '，请从产品目录中选择结构，或导入刀版图纸。')
  const pouch = style.family === 'flexible'
  const flat = ['label', 'commercial'].includes(style.family)
  const roll = pouch || style.family === 'label'
  const defaults = catalog.styleDefaults(style)
  const inputLengthMm = numeric(raw, 'lengthMm', defaults.lengthMm, 0.01, 5000)
  const inputWidthMm = numeric(raw, 'widthMm', defaults.widthMm, defaults.widthMm ? 0.01 : 0, 5000)
  const inputDepthMm = numeric(raw, 'depthMm', defaults.depthMm, flat ? 0 : 0.01, 5000)
  const rawSizeBasis = String(pick(raw, 'sizeBasis') || 'outside').trim().toLowerCase()
  const sizeBasis = rawSizeBasis === 'inside' ? 'inside' : 'outside'
  if (!['outside', 'inside'].includes(rawSizeBasis) || ((flat || pouch) && sizeBasis === 'inside')) throw new Error('仅纸盒、瓦楞箱可选内尺寸，袋型按平放尺寸，印品按成品尺寸。')
  if (!pouch && ['sealMm', 'endSealMm', 'tearNotchMm', 'zipperOffsetMm'].some(key => pick(raw, key) != null)) throw new Error('热封、易撕口和拉链仅适用于袋型，请先选择对应的袋型。')
  if (!roll && ['webWidthMm', 'repeatMm', 'printSurface'].some(key => pick(raw, key) != null)) throw new Error('请为卷材设置指定袋型或卷筒标签。')
  const rounded = ['card', 'roll-label'].includes(style.id)
  if (!rounded && pick(raw, 'cornerRadiusMm') != null) throw new Error('仅矩形卷筒标签和卡片可指定圆角半径。')

  const explicitBoardId = String(pick(raw, 'boardId') || pick(raw, 'material') || '').trim()
  const requestedBoardId = String(explicitBoardId || (settings && settings.defaultMaterial) || '').trim()
  let board = requestedBoardId ? catalog.getBoard(requestedBoardId) : null
  if (!board && explicitBoardId) throw new Error("未知材料 " + explicitBoardId + "，请查材料目录。")
  if (!board) {
    board = catalog.defaultBoardForStyle(style)
    if (requestedBoardId) warnings.push('未知纸板 ' + requestedBoardId + '，已改用 ' + (board ? board.name : '默认纸板') + '。')
  } else if (board.family !== style.family) {
    const original = board.name
    // 用户显式指定的材料与盒型家族不符时必须保留原选择交给 validateSpec 拒绝，不能静默换料。
    if (explicitBoardId) {
      warnings.push('纸板 ' + original + ' 属于' + catalog.familyName(board.family) + '，与盒型 ' + style.name + ' 不匹配，将拒绝生成。')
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

  const quantityDefault = Number(settings.defaultQuantity) || Number(style.defaultQuantity) || 5000
  const quantity = numeric(raw, 'quantity', quantityDefault, 1, 100000000, true)

  const isCorrugated = style.family === 'corrugated'
  const colorDefault = isCorrugated ? 1 : 4
  const processColors = numeric(raw, 'colors', colorDefault, 0, 8, true)
  const spotColors = uniqueStrings(pick(raw, 'spotColors'))
  if (spotColors.length > 6) throw new Error('最多支持 6 个专色，请核对色组。')

  const finishings = []
  for (const id of uniqueStrings(pick(raw, 'finishings'))) {
    const finishing = catalog.getFinishing(id)
    if (!finishing || !finishing.families.includes(style.family)) throw new Error('整饰 ' + id + ' 不适用于' + style.name + '，请查工艺目录。')
    finishings.push(id)
  }

  const rawRegion = String(pick(raw, 'region') || (settings && settings.region) || catalog.RATE_DEFAULTS.region || 'shenzhen').trim()
  let region = catalog.getRegion(rawRegion)
  if (!region) {
    region = catalog.getRegion(catalog.RATE_DEFAULTS.region)
    warnings.push('未知地区 ' + rawRegion + '，已改用 ' + region.name + ' 费率。')
  }

  const bleedMm = numeric(raw, 'bleedMm', isCorrugated ? 5 : roll ? 2 : 3, 1, 10)
  const safeMm = numeric(raw, 'safeMm', flat || pouch ? 3 : 5, 2, 20)
  const gapMm = numeric(raw, 'gapMm', isCorrugated ? 4 : roll ? 2 : 3, 1, 20)
  const marginMm = numeric(raw, 'marginMm', 8, 3, 30)
  const gripMm = roll ? 0 : numeric(raw, 'gripMm', isCorrugated ? 12 : 10, 5, 30)
  const printMethod = String(pick(raw, 'printMethod') || 'auto').trim()
  if (printMethod !== 'auto' && !board.printMethods.includes(printMethod)) throw new Error('印刷方式 ' + printMethod + ' 与材料 ' + board.name + ' 不匹配。')
  const printSides = numeric(raw, 'printSides', 1, 1, 2, true)
  if ((isCorrugated || roll) && printSides !== 1) throw new Error('瓦楞与卷材仅支持单面印刷。袋体正背面在同一张膜上。')
  const inkCoveragePct = numeric(raw, 'inkCoveragePct', null, 5, 100)
  const sheetParent = String(pick(raw, 'sheetParent') || 'auto').trim()
  if (sheetParent !== 'auto' && !catalog.listSheetParents(style.family, printMethod === 'auto' ? null : printMethod).some(item => item.id === sheetParent)) throw new Error('开纸规格与产品或印刷方式不匹配。')
  const printSurface = pick(raw, 'printSurface') ?? (pouch ? 'reverse' : 'surface')
  if (roll && !(pouch ? ['surface', 'reverse'] : ['surface']).includes(printSurface)) throw new Error('卷材仅支持表印，复合膜袋可选里印。')
  if (roll && (pick(raw, 'allowRotate') || pick(raw, 'gripMm') || pick(raw, 'layoutMode') === 'nest' || pick(raw, 'grain') === 'flatX')) throw new Error('卷材固定沿走料方向排布，请取消旋转、咬口、横纹或异形排样设置。')
  const layoutRequested = String(pick(raw, 'layoutMode') || (settings && settings.defaultLayoutMode) || 'auto').trim()
  const layoutMode = roll ? 'rect' : ['auto', 'rect', 'nest'].includes(layoutRequested) ? layoutRequested : 'auto'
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
    ...(pouch ? normalizePouch(raw, style) : {}),
    ...(rounded ? { cornerRadiusMm: numeric(raw, 'cornerRadiusMm', style.id === 'card' ? 3 : 2, 0, Math.min(inputLengthMm, inputWidthMm) / 2) } : {}),
    ...(roll ? {
      webWidthMm: numeric(raw, 'webWidthMm', undefined, 50, 3000),
      repeatMm: numeric(raw, 'repeatMm', undefined, 10, 3000),
      printSurface,
    } : {}),
    pressColors: numeric(raw, 'pressColors', undefined, 1, 16, true),
    maxPressWidthMm: numeric(raw, 'maxPressWidthMm', undefined, 10, 5000),
    minBleedMm: numeric(raw, 'minBleedMm', undefined, 0, 30),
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
    if (number === 0 && style.ranges[key]?.[1] === 0) continue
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
  if (style.family === 'flexible') errors.push(...validatePouch(spec))
  const isSheetProduct = ['label', 'commercial'].includes(style.family)
  if (isSheetProduct && 2 * spec.safeMm >= Math.min(spec.lengthMm, spec.widthMm)) errors.push('安全边距过大，未留出有效图文区。')
  if (Number(board.caliperMm) < (isSheetProduct || style.family === 'flexible' ? 0.01 : 0.2) || Number(board.caliperMm) > 10) errors.push('纸板厚度超出 0.2–10 mm 的估算范围。')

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
  if (style.family === 'corrugated') {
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
