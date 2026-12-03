/**
 * 品牌后处理：把中性刀路计划转成 13 种控制器方言的程序文本，并检查生成结果的结构。
 *
 * 只覆盖三轴钻铣：圆弧已在 CAM 侧离散为短直线，后处理只写 G0/G1 与钻孔固定循环。
 * 程序头写入固定格式的 FABBOX-CNC 元数据注释，导入已有程序时据此还原品牌、毛坯与刀具。
 */
import { getBrand, listBrands } from './catalog.js'
import { PLAN_SCHEMA } from './plan.js'

const AXES = 3
const NAME_LIMIT = 24
const SAFE_CLEARANCE = 25
const EPSILON = 1e-6
const DEFAULT_STOCK = { x: 100, y: 80, z: 20, material: '6061-T6 铝合金', margin: 10 }

/** 材料、品牌与工序词的中文部分替换成 ASCII；程序注释与程序名只允许 ASCII。 */
const ASCII_WORDS = [
  ['不锈钢', 'STAINLESS STEEL'],
  ['铝合金', 'ALUMINUM'],
  ['钛合金', 'TITANIUM'],
  ['碳钢', 'CARBON STEEL'],
  ['黄铜', 'BRASS'],
  ['亚克力', 'ACRYLIC'],
  ['广州数控', 'GSK'],
  ['华中数控', 'HNC'],
  ['凯恩帝', 'KND'],
  ['兼容固件', 'COMPATIBLE'],
  ['安装底板', 'MOUNTING PLATE'],
  ['定位板', 'LOCATING PLATE'],
  ['盖板', 'COVER PLATE'],
  ['箱体', 'HOUSING'],
  ['壳体', 'HOUSING'],
  ['零件', 'PART'],
  ['底板', 'PLATE'],
  ['垫板', 'SPACER PLATE'],
  ['支架', 'BRACKET'],
  ['法兰', 'FLANGE'],
  ['齿轮', 'GEAR'],
  ['轴', 'SHAFT'],
  ['安装', 'MOUNTING'],
  ['定位', 'LOCATING'],
  ['板件', 'PLATE'],
  ['板', 'PLATE'],
  ['面铣', 'FACE MILL'],
  ['型腔', 'POCKET'],
  ['外轮廓', 'OUTER CONTOUR'],
  ['内轮廓', 'INNER CONTOUR'],
  ['轮廓', 'CONTOUR'],
  ['螺旋', 'HELICAL'],
  ['钻孔', 'DRILL'],
  ['钢', 'STEEL'],
  ['铝', 'ALUMINUM'],
  ['钛', 'TITANIUM'],
  ['铜', 'COPPER'],
  ['塑料', 'PLASTIC'],
  ['尼龙', 'NYLON'],
  ['木材', 'WOOD'],
  ['木', 'WOOD'],
]

const KIND_WORDS = {
  face: 'FACE',
  contour: 'CONTOUR',
  pocket: 'POCKET',
  helical: 'HELICAL',
  program: 'PROGRAM',
  drill: 'DRILL',
}

const METADATA_TYPES = { face: 'face', flat: 'flat', ball: 'ball', drill: 'drill' }

const TOOL_KIND_WORDS = {
  face: 'FACE MILL',
  flat: 'FLAT END MILL',
  ball: 'BALL END MILL',
  drill: 'DRILL',
}

const ISO_PROFILES = {
  fanuc: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  siemens: {
    percent: false,
    programNumber: true,
    commentStyle: 'semicolon',
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' D1 M6'] },
    toolLength() { return [] },
    drillMode: 'siemens',
    ending: [],
  },
  haas: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['M06 T' + word] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  mitsubishi: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  mazak: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  okuma: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G15 H1',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G56 H' + word] },
    drillMode: 'iso',
    ending: [],
  },
  brother: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  gsk: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 2,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  hnc: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 2,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  knd: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 2,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  linuxcnc: {
    percent: true,
    programNumber: true,
    headerLine: 'G21 G17 G90 G94 G40 G49 G80',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange(tool, word) { return ['T' + word + ' M06'] },
    toolLength(tool, word) { return ['G43 H' + word] },
    drillMode: 'iso',
    ending: ['G91 G28 Z0', 'G90'],
  },
  grbl: {
    percent: false,
    programNumber: false,
    headerLine: 'G21 G17 G90',
    workOffset: 'G54',
    toolDigits: 1,
    toolChange() { return [] },
    toolLength() { return [] },
    drillMode: 'expand',
    ending: [],
  },
}

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 3) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

/** ISO 数字：最多 3 位小数并去掉尾零，负零归一成 0。 */
function number(value) {
  const rounded = round(value, 3)
  const fixed = (Object.is(rounded, -0) ? 0 : rounded).toFixed(3)
  return fixed.replace(/\.?0+$/, '') || '0'
}

/** Klartext 数字：带正负号，例如 +12.345 / -5。 */
function signedNumber(value) {
  const numeric = finite(value)
  const text = number(Math.abs(numeric))
  return (numeric < 0 ? '-' : '+') + text
}

/** 中文词替换后只保留可打印 ASCII。 */
function asciiText(value) {
  let text = String(value === undefined || value === null ? '' : value)
  for (const [source, target] of ASCII_WORDS) text = text.split(source).join(' ' + target + ' ')
  return text.replace(/[^\x20-\x7E]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function commentText(value) {
  return asciiText(value).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()
}

function materialText(material) {
  return asciiText(material) || 'UNSPECIFIED'
}

/** 程序名归一：大写 ASCII，最多 24 位，用于注释与西门子程序名。 */
function programLabel(name) {
  const cleaned = asciiText(name || 'CNC-PART')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
  return (cleaned || 'CNC-PART').slice(0, NAME_LIMIT)
}

function toolLabel(tool) {
  const kind = TOOL_KIND_WORDS[tool.type] || 'END MILL'
  return kind + ' D' + number(tool.diameter)
}

function metadataToolType(tool) {
  return METADATA_TYPES[tool.type] || 'flat'
}

function operationKind(operation) {
  return KIND_WORDS[operation.kind] || 'MILL'
}

function resolveBrand(input) {
  if (input && typeof input === 'object' && input.id) {
    const known = getBrand(input.id)
    if (known) return known
    return { ...input, notes: Array.isArray(input.notes) ? [...input.notes] : [] }
  }
  const brand = getBrand(input)
  if (!brand) {
    throw new Error('未知 CNC 品牌：' + String(input) + '。可用品牌：' + listBrands().map((item) => item.id).join('、'))
  }
  return brand
}

function resolveStock(plan, override) {
  const merged = { ...((plan && plan.stock) || {}), ...(override || {}) }
  return {
    x: round(finite(merged.x, DEFAULT_STOCK.x), 2),
    y: round(finite(merged.y, DEFAULT_STOCK.y), 2),
    z: round(finite(merged.z, DEFAULT_STOCK.z), 2),
    material: String(merged.material || DEFAULT_STOCK.material),
    margin: round(finite(merged.margin, DEFAULT_STOCK.margin), 2),
  }
}

function buildContext(plan, options) {
  const stock = resolveStock(plan, options.stock)
  const faceInput = options.faceDepth !== undefined ? options.faceDepth : plan.faceDepth
  const faceDepth = round(finite(faceInput, 1), 3)
  const safeZ = round(Math.max(50, stock.z + SAFE_CLEARANCE), 2)
  const label = programLabel(options.name || plan.name)
  return {
    stock,
    faceDepth,
    safeZ,
    label,
    fileName: label.replace(/-/g, '_'),
  }
}

function toolRegistry(plan) {
  const registry = new Map()
  for (const tool of Array.isArray(plan.tools) ? plan.tools : []) {
    if (tool && tool.id) registry.set(tool.id, tool)
  }
  return registry
}

/** 只把工序真正引用到的刀具写进程序头，避免列出未使用的刀具。 */
function usedTools(plan, registry) {
  const tools = []
  const seen = new Set()
  for (const operation of Array.isArray(plan.operations) ? plan.operations : []) {
    if (!operation || !operation.tool || seen.has(operation.tool)) continue
    const tool = registry.get(operation.tool)
    if (!tool) continue
    seen.add(operation.tool)
    tools.push(tool)
  }
  return tools
}

function metadataLines(brand, context, tools) {
  const stock = context.stock
  const lines = [
    'FABBOX-CNC BRAND=' + brand.id + ' AXES=' + AXES +
      ' STOCK=' + number(stock.x) + 'x' + number(stock.y) + 'x' + number(stock.z) +
      ' FACE=' + number(context.faceDepth),
  ]
  for (const tool of tools) {
    lines.push(
      'TOOL ' + tool.id + ' D=' + number(tool.diameter) + ' TYPE=' + metadataToolType(tool) +
        ' RPM=' + number(tool.rpm) + ' FEED=' + number(tool.feed),
    )
  }
  return lines
}

function movesLowestZ(moves) {
  let lowest = null
  for (const move of moves) {
    const z = finite(move && move.z, NaN)
    if (!Number.isFinite(z)) continue
    if (lowest === null || z < lowest) lowest = z
  }
  return lowest
}

/** 啄钻每次下刀量：按孔深 1/4 估算，限制在 0.5 到 3 mm。 */
function peckDepth(hole) {
  const travel = Math.abs(finite(hole.rPlane, 2) - finite(hole.depth, 0))
  const peck = Math.min(3, Math.max(0.5, travel / 4))
  return round(peck, 1)
}

/** Siemens CYCLE81 参数按 RTP, RFP, SDIS, DP, DPR 的常见位置值给出。 */
function siemensCycle(cycle, hole) {
  const reference = round(finite(hole.rPlane, 2), 2)
  const depth = round(finite(hole.depth, 0), 2)
  if (cycle === 'G83') {
    const peck = peckDepth(hole)
    const first = Math.min(round(peck * 2, 1), Math.abs(depth))
    return 'CYCLE83(10, 0, ' + number(reference) + ', ' + number(depth) + ', 0, ' + number(first) + ', ' + number(peck) + ')'
  }
  return 'CYCLE81(10, 0, ' + number(reference) + ', ' + number(depth) + ', 0)'
}

function validatePlan(plan, warnings) {
  if (plan.schema && plan.schema !== PLAN_SCHEMA) warnings.push('plan schema 为 ' + String(plan.schema) + '，按 ' + PLAN_SCHEMA + ' 结构生成')
  if (!Array.isArray(plan.tools) || !plan.tools.length) warnings.push('plan 没有刀具，程序只包含程序头与结束指令')
  if (!Array.isArray(plan.operations) || !plan.operations.length) warnings.push('plan 没有工序，程序只包含程序头与结束指令')
}

function uniqueWarnings(list) {
  const result = []
  for (const message of list) {
    const text = String(message || '').trim()
    if (text && !result.includes(text)) result.push(text)
  }
  return result
}

function brandInfoFor(brand, context) {
  const info = { ...brand, notes: [...(brand.notes || [])] }
  if (brand.family === 'klartext') info.programNumber = ''
  else if (brand.id === 'siemens') info.programNumber = '_N_' + context.fileName + '_MPF'
  else info.programNumber = String(brand.programNumber || '')
  return info
}

function renderIso(plan, brand, context, warnings) {
  const profile = ISO_PROFILES[brand.id] || ISO_PROFILES.fanuc
  if (!ISO_PROFILES[brand.id]) warnings.push('品牌 ' + brand.id + ' 没有专用方言配置，按 FANUC 风格输出')
  const style = profile.commentStyle === 'semicolon' ? 'semicolon' : 'paren'
  const registry = toolRegistry(plan)
  const tools = usedTools(plan, registry)
  const operations = Array.isArray(plan.operations) ? plan.operations : []
  const hasDrill = operations.some((operation) => operation && operation.kind === 'drill')
  const lines = []

  function push(line) { lines.push(line) }
  function note(text) {
    const body = commentText(text)
    if (body) push(style === 'semicolon' ? '; ' + body : '(' + body + ')')
  }
  function metadata(text) {
    push(style === 'semicolon' ? '; ' + text : '(' + text + ')')
  }

  if (profile.percent) push('%')
  if (profile.programNumber) {
    if (brand.id === 'siemens') push(';_N_' + context.fileName + '_MPF')
    else push(String(brand.programNumber || 'O0001') + ' (' + context.label + ')')
  }
  for (const line of metadataLines(brand, context, tools)) metadata(line)
  note('PROGRAM ' + context.label)
  note('BRAND ' + asciiText(brand.label))
  note('MATERIAL ' + materialText(context.stock.material))
  note('UNITS MM - WORK OFFSET ' + profile.workOffset + ' - DATUM STOCK TOP CENTER')
  if (brand.id === 'siemens') note('NOTE SINUMERIK CYCLE81/CYCLE83 PARAMETER ORDER VARIES BY SOFTWARE VERSION - VERIFY BEFORE RUN')
  if (brand.id === 'grbl') note('NOTE GRBL HAS NO CANNED CYCLES OR TOOL LENGTH COMP - DRILLS EXPANDED TO G0/G1')
  note('VERIFY TOOLING AND WORK OFFSET BEFORE MACHINING')
  push(profile.headerLine)
  push(profile.workOffset)

  let currentTool = null
  let lastFeed = null
  let position = null

  function retractSafe() {
    if (position && position.z >= context.safeZ - EPSILON) return
    push('G0 Z' + number(context.safeZ))
    position = {
      x: position ? position.x : 0,
      y: position ? position.y : 0,
      z: context.safeZ,
    }
  }

  function selectTool(tool) {
    if (currentTool && currentTool.id === tool.id) return
    if (currentTool) {
      retractSafe()
      push('M9')
      push('M5')
    }
    note('TOOL ' + tool.id + ' ' + toolLabel(tool))
    const word = String(tool.number).padStart(profile.toolDigits || 1, '0')
    if (brand.id === 'grbl') {
      push('(CHANGE TOOL ' + word + ' BY HAND)')
    } else {
      for (const line of profile.toolChange(tool, word)) push(line)
      for (const line of profile.toolLength(tool, word)) push(line)
    }
    push('S' + number(tool.rpm) + ' M3')
    push('M8')
    push('G0 Z' + number(context.safeZ))
    position = {
      x: position ? position.x : 0,
      y: position ? position.y : 0,
      z: context.safeZ,
    }
    currentTool = tool
    lastFeed = null
  }

  function feedWord(move, tool) {
    const feed = round(finite(move.feed, finite(tool.feed, 600)), 2)
    const changed = lastFeed === null || Math.abs(feed - lastFeed) > EPSILON
    lastFeed = feed
    return changed ? ' F' + number(feed) : ''
  }

  function emitMove(move, tool) {
    const x = finite(move.x)
    const y = finite(move.y)
    const z = finite(move.z)
    if (position &&
      Math.abs(x - position.x) < EPSILON &&
      Math.abs(y - position.y) < EPSILON &&
      Math.abs(z - position.z) < EPSILON) return
    if (move.type === 'rapid') push('G0 X' + number(x) + ' Y' + number(y) + ' Z' + number(z))
    else push('G1 X' + number(x) + ' Y' + number(y) + ' Z' + number(z) + feedWord(move, tool))
    position = { x, y, z }
  }

  function renderMilling(operation, tool) {
    const moves = Array.isArray(operation.moves) ? operation.moves : []
    if (!moves.length) {
      warnings.push('工序 ' + operation.index + '（' + String(operation.label || '') + '）没有刀路点，已跳过')
      return
    }
    const lowest = movesLowestZ(moves)
    note('OP ' + operation.index + ' ' + operationKind(operation) + ' ' + tool.id + ' D' + number(tool.diameter) + (lowest === null ? '' : ' Z' + number(lowest)))
    selectTool(tool)
    retractSafe()
    for (const move of moves) if (move) emitMove(move, tool)
  }

  function renderDrilling(operation, tool) {
    const holes = (Array.isArray(operation.holes) ? operation.holes : [])
      .filter((hole) => hole && Number.isFinite(Number(hole.x)) && Number.isFinite(Number(hole.y)))
    if (!holes.length) {
      warnings.push('工序 ' + operation.index + '（' + String(operation.label || '') + '）没有有效孔位，已跳过')
      return
    }
    const cycle = operation.cycle === 'G83' ? 'G83' : 'G81'
    const lowest = holes.reduce((result, hole) => Math.min(result, finite(hole.depth, 0)), 0)
    note('OP ' + operation.index + ' DRILL ' + tool.id + ' D' + number(tool.diameter) + ' ' + holes.length + ' HOLES Z' + number(lowest) + ' CYCLE ' + cycle)
    selectTool(tool)
    retractSafe()
    const feed = round(finite(tool.plungeFeed, finite(tool.feed, 200)), 2)
    if (profile.drillMode === 'expand') {
      for (const hole of holes) {
        const r = finite(hole.rPlane, 2)
        push('G0 X' + number(hole.x) + ' Y' + number(hole.y))
        push('G0 Z' + number(r))
        push('G1 Z' + number(finite(hole.depth, 0)) + ' F' + number(feed))
        push('G0 Z' + number(r))
        position = { x: finite(hole.x), y: finite(hole.y), z: r }
      }
      lastFeed = feed
      retractSafe()
      return
    }
    if (profile.drillMode === 'siemens') {
      push('F' + number(feed))
      for (const hole of holes) {
        push('G0 X' + number(hole.x) + ' Y' + number(hole.y))
        push(siemensCycle(cycle, hole))
        position = { x: finite(hole.x), y: finite(hole.y), z: finite(hole.rPlane, 2) }
      }
      lastFeed = feed
      retractSafe()
      return
    }
    let previousDepth = null
    let previousR = null
    for (const hole of holes) {
      const depth = finite(hole.depth, 0)
      const r = finite(hole.rPlane, 2)
      const q = cycle === 'G83' ? ' Q' + number(peckDepth(hole)) : ''
      const changed = previousDepth === null ||
        Math.abs(depth - previousDepth) > EPSILON ||
        Math.abs(r - previousR) > EPSILON
      if (changed) {
        push('G98 ' + cycle + ' X' + number(hole.x) + ' Y' + number(hole.y) + ' Z' + number(depth) + ' R' + number(r) + q + ' F' + number(feed))
      } else {
        push('X' + number(hole.x) + ' Y' + number(hole.y))
      }
      previousDepth = depth
      previousR = r
      position = { x: finite(hole.x), y: finite(hole.y), z: r }
    }
    push('G80')
    lastFeed = feed
    position = { x: position.x, y: position.y, z: context.safeZ }
  }

  if (!operations.length) warnings.push('plan 没有工序，只输出程序头与结束指令')
  if (brand.id === 'grbl' && hasDrill) warnings.push('GRBL 无固定循环与 G43：钻孔已展开为 G0/G1，换刀与刀长需人工对刀。')
  for (const operation of operations) {
    if (!operation || typeof operation !== 'object') continue
    const tool = registry.get(operation.tool)
    if (!tool) {
      warnings.push('工序 ' + (operation.index === undefined ? '?' : operation.index) + ' 引用的刀具 ' + String(operation.tool) + ' 不在刀具表中，已跳过')
      continue
    }
    if (operation.kind === 'drill') {
      renderDrilling(operation, tool)
      continue
    }
    if (!KIND_WORDS[operation.kind]) warnings.push('未知工序类型 ' + String(operation.kind) + '，按铣削折线输出')
    renderMilling(operation, tool)
  }

  retractSafe()
  note('END OF PROGRAM')
  push('M9')
  push('M5')
  push('G0 Z' + number(context.safeZ))
  for (const line of profile.ending) push(line)
  push('M30')
  if (profile.percent) push('%')
  return lines.join('\n') + '\n'
}

/** HEIDENHAIN CYCL DEF 200/203 的参数行；Klartext 用 ~ 续行。 */
function klartextCycleLines(cycle, hole, feed, safeZ) {
  const setup = Math.max(1, round(finite(hole.rPlane, 2), 2))
  const peck = cycle === '203' ? peckDepth(hole) : Math.abs(round(finite(hole.depth, 0), 2))
  const lines = ['CYCL DEF ' + cycle + (cycle === '200' ? ' DRILLING' : ' UNIVERSAL DRILLING') + ' ~']
  lines.push('  Q200=' + signedNumber(setup) + ' ;SET-UP CLEARANCE ~')
  lines.push('  Q201=' + signedNumber(finite(hole.depth, 0)) + ' ;DEPTH ~')
  lines.push('  Q206=' + signedNumber(feed) + ' ;FEED RATE FOR PLNGING ~')
  lines.push('  Q202=' + signedNumber(peck) + ' ;PLUNGING DEPTH ~')
  lines.push('  Q210=+0 ;DWELL TIME AT TOP ~')
  lines.push('  Q203=+0 ;SURFACE COORDINATE ~')
  lines.push('  Q204=' + signedNumber(safeZ) + ' ;2ND SET-UP CLEARANCE ~')
  if (cycle === '203') {
    lines.push('  Q212=+0 ;DECREMENT ~')
    lines.push('  Q213=+0 ;DWELL TIME FOR CHIP BREAK ~')
    lines.push('  Q205=+0 ;MIN. PLUNGING DEPTH ~')
    lines.push('  Q211=+0 ;DWELL TIME AT DEPTH ~')
    lines.push('  Q395=+0 ;DEPTH REFERENCE')
  } else {
    lines.push('  Q211=+0 ;DWELL TIME AT DEPTH ~')
    lines.push('  Q395=+0 ;DEPTH REFERENCE')
  }
  return lines
}

function renderKlartext(plan, brand, context, warnings) {
  const registry = toolRegistry(plan)
  const tools = usedTools(plan, registry)
  const operations = Array.isArray(plan.operations) ? plan.operations : []
  const safeZ = Math.max(100, context.safeZ)
  const lines = []

  function push(line) { lines.push(line) }
  function note(text) {
    const body = commentText(text)
    if (body) push('; ' + body)
  }

  push('BEGIN PGM ' + context.fileName + ' MM')
  for (const line of metadataLines(brand, context, tools)) note(line)
  note('PROGRAM ' + context.label)
  note('BRAND ' + asciiText(brand.label))
  note('MATERIAL ' + materialText(context.stock.material))
  note('UNITS MM - DATUM STOCK TOP CENTER - PRESET 1')
  note('NOTE VERIFY CYCL DEF PARAMETERS FOR YOUR TNC VERSION BEFORE RUN')
  push('BLK FORM 0.1 Z X' + signedNumber(-context.stock.x / 2) + ' Y' + signedNumber(-context.stock.y / 2) + ' Z' + signedNumber(-context.stock.z))
  push('BLK FORM 0.2 X' + signedNumber(context.stock.x / 2) + ' Y' + signedNumber(context.stock.y / 2) + ' Z+0')
  push('CYCL DEF 247 DATUM SETTING Q339=+1')

  let currentTool = null
  let position = { x: 0, y: 0, z: safeZ }

  function retractSafe() {
    if (position.z >= safeZ - EPSILON) return
    push('L Z' + signedNumber(safeZ) + ' R0 FMAX')
    position = { x: position.x, y: position.y, z: safeZ }
  }

  function selectTool(tool) {
    if (currentTool && currentTool.id === tool.id) return
    if (currentTool) {
      retractSafe()
      push('M9')
      push('M5')
    }
    note('TOOL ' + tool.id + ' ' + toolLabel(tool))
    push('TOOL CALL ' + tool.number + ' Z S' + number(tool.rpm) + ' F' + number(tool.feed))
    push('M3')
    push('M8')
    push('L Z' + signedNumber(safeZ) + ' R0 FMAX')
    position = { x: position.x, y: position.y, z: safeZ }
    currentTool = tool
  }

  function emitMove(move, tool) {
    const x = finite(move.x)
    const y = finite(move.y)
    const z = finite(move.z)
    if (Math.abs(x - position.x) < EPSILON && Math.abs(y - position.y) < EPSILON && Math.abs(z - position.z) < EPSILON) return
    const tail = move.type === 'rapid'
      ? 'R0 FMAX'
      : 'R0 F' + number(round(finite(move.feed, finite(tool.feed, 600)), 2))
    push('L X' + signedNumber(x) + ' Y' + signedNumber(y) + ' Z' + signedNumber(z) + ' ' + tail)
    position = { x, y, z }
  }

  function renderMilling(operation, tool) {
    const moves = Array.isArray(operation.moves) ? operation.moves : []
    if (!moves.length) {
      warnings.push('工序 ' + operation.index + '（' + String(operation.label || '') + '）没有刀路点，已跳过')
      return
    }
    const lowest = movesLowestZ(moves)
    note('OP ' + operation.index + ' ' + operationKind(operation) + ' ' + tool.id + ' D' + number(tool.diameter) + (lowest === null ? '' : ' Z' + number(lowest)))
    selectTool(tool)
    retractSafe()
    for (const move of moves) if (move) emitMove(move, tool)
  }

  function renderDrilling(operation, tool) {
    const holes = (Array.isArray(operation.holes) ? operation.holes : [])
      .filter((hole) => hole && Number.isFinite(Number(hole.x)) && Number.isFinite(Number(hole.y)))
    if (!holes.length) {
      warnings.push('工序 ' + operation.index + '（' + String(operation.label || '') + '）没有有效孔位，已跳过')
      return
    }
    const cycle = operation.cycle === 'G83' ? '203' : '200'
    const lowest = holes.reduce((result, hole) => Math.min(result, finite(hole.depth, 0)), 0)
    note('OP ' + operation.index + ' DRILL ' + tool.id + ' D' + number(tool.diameter) + ' ' + holes.length + ' HOLES Z' + number(lowest) + ' CYCLE ' + cycle)
    selectTool(tool)
    retractSafe()
    const feed = round(finite(tool.plungeFeed, finite(tool.feed, 200)), 2)
    const uniform = holes.every((hole) => (
      Math.abs(finite(hole.depth) - finite(holes[0].depth)) < EPSILON &&
      Math.abs(finite(hole.rPlane) - finite(holes[0].rPlane)) < EPSILON
    ))
    if (uniform) {
      for (const line of klartextCycleLines(cycle, holes[0], feed, safeZ)) push(line)
    }
    for (const hole of holes) {
      if (!uniform) for (const line of klartextCycleLines(cycle, hole, feed, safeZ)) push(line)
      push('L X' + signedNumber(hole.x) + ' Y' + signedNumber(hole.y) + ' R0 FMAX')
      push('CYCL CALL')
      position = { x: finite(hole.x), y: finite(hole.y), z: Math.max(1, finite(hole.rPlane, 2)) }
    }
    retractSafe()
  }

  if (!operations.length) warnings.push('plan 没有工序，只输出程序头与结束指令')
  for (const operation of operations) {
    if (!operation || typeof operation !== 'object') continue
    const tool = registry.get(operation.tool)
    if (!tool) {
      warnings.push('工序 ' + (operation.index === undefined ? '?' : operation.index) + ' 引用的刀具 ' + String(operation.tool) + ' 不在刀具表中，已跳过')
      continue
    }
    if (operation.kind === 'drill') {
      renderDrilling(operation, tool)
      continue
    }
    if (!KIND_WORDS[operation.kind]) warnings.push('未知工序类型 ' + String(operation.kind) + '，按铣削折线输出')
    renderMilling(operation, tool)
  }

  push('M9')
  push('M5')
  push('L Z' + signedNumber(safeZ) + ' R0 FMAX')
  push('M30')
  push('END PGM ' + context.fileName + ' MM')
  return lines.join('\n') + '\n'
}

/**
 * plan → 品牌程序文本。
 * brand 传品牌 id 或 catalog 品牌对象；name 用于程序名与注释；stock / faceDepth 可覆盖 plan 内的值。
 */
export function postProcess(plan, options = {}) {
  if (!plan || typeof plan !== 'object') throw new Error('postProcess 需要 plan 对象')
  const brand = resolveBrand(options.brand || 'fanuc')
  const context = buildContext(plan, options)
  const warnings = []
  validatePlan(plan, warnings)
  const text = brand.family === 'klartext'
    ? renderKlartext(plan, brand, context, warnings)
    : renderIso(plan, brand, context, warnings)
  return {
    text,
    brand: brandInfoFor(brand, context),
    warnings: uniqueWarnings(warnings),
  }
}

function stripComments(text) {
  return String(text || '')
    .split('\n')
    .map((line) => line.replace(/\([^)]*\)/g, ' ').replace(/;.*$/, ' '))
    .join('\n')
}

function inspectIsoText(source, brand, errors, warnings) {
  const code = stripComments(source)
  const upper = code.toUpperCase()
  const brandId = brand ? brand.id : ''
  const isGrbl = brandId === 'grbl'
  const isSiemens = brandId === 'siemens'

  if (!/FABBOX-CNC\s+BRAND=/i.test(source)) warnings.push('缺少 FABBOX-CNC 元数据注释，导入时无法还原品牌与刀具')
  if (/[^\x00-\x7F]/.test(source)) warnings.push('程序含非 ASCII 字符，注释与程序名必须为 ASCII')
  if (!/^\s*%/m.test(source) && !isSiemens && !isGrbl) warnings.push('缺少程序头 % 标识')
  if (brandId && !isGrbl && !isSiemens && !/^\s*O\d{3,}/m.test(source)) warnings.push('缺少程序号（O 号）')
  if (isSiemens && !/_N_[A-Z0-9_]+_MPF/i.test(source)) warnings.push('缺少 Siemens 程序名（_N_..._MPF）')
  if (!/G21\b/.test(upper)) errors.push('缺少 G21（米制单位）')
  if (!/G17\b/.test(upper)) warnings.push('未声明 G17（XY 平面）')
  if (!/G90\b/.test(upper)) errors.push('缺少 G90（绝对坐标）')
  if (!/G94\b/.test(upper) && !isGrbl) warnings.push('未声明 G94（每分钟进给）')
  if (!/G40\b/.test(upper) && !isGrbl) warnings.push('未声明 G40（取消刀半径补偿）')
  if (!/G49\b/.test(upper) && !isGrbl) warnings.push('未声明 G49（取消刀长补偿）')
  if (brandId === 'okuma') {
    if (!/G15\s+H\d/.test(upper)) errors.push('缺少 G15 H 工件坐标系')
  } else if (!/G5[4-9]\b/.test(upper)) {
    errors.push('缺少 G54 工件坐标系')
  }
  if (!isGrbl) {
    if (!/M0?6\b/.test(upper)) errors.push('缺少换刀指令 M06')
    if (!/T\d+/.test(upper)) errors.push('缺少刀具号 T')
  }
  if (isSiemens) {
    if (!/\bD\d+/.test(upper)) warnings.push('缺少 Siemens 刀具补偿 D 字')
  } else if (!isGrbl) {
    const lengthComp = brandId === 'okuma' ? /G(?:43|56)\b/.test(upper) : /G43\b/.test(upper)
    if (!lengthComp) errors.push('缺少刀长补偿（' + (brandId === 'okuma' ? 'G56 H' : 'G43 H') + '）')
  }
  if (!/M0?3\b|M0?4\b/.test(upper)) errors.push('缺少主轴启动 M3/M4')
  if (!/M0?5\b/.test(upper)) warnings.push('缺少主轴停止 M5')
  if (!/M0?8\b|M0?7\b/.test(upper)) warnings.push('缺少冷却开 M8')
  if (!/M0?9\b/.test(upper)) warnings.push('缺少冷却关 M9')
  if (!/M0?2\b|M30\b/.test(upper)) errors.push('缺少程序结束 M30')
  if (!/G0?[01]\b/.test(upper)) errors.push('没有 G0/G1 运动指令')
  if (!/\bF\d/.test(upper)) errors.push('没有进给 F 指令')
  if (/G8[13]\b/.test(upper)) {
    if (!/G80\b/.test(upper)) errors.push('固定循环未用 G80 取消')
    if (isGrbl) errors.push('GRBL 不支持 G81/G83 固定循环')
  }
  if (isGrbl) {
    if (/G43\b/.test(upper)) errors.push('GRBL 不支持 G43 刀长补偿')
    if (/M0?6\b/.test(upper)) warnings.push('GRBL 的 M06 通常不执行换刀')
  }
  if (!/G0\s*Z|G28\b/.test(upper)) warnings.push('结束前缺少安全 Z 退刀')
  const endCount = (upper.match(/M30\b/g) || []).length + (upper.match(/M0?2\b/g) || []).length
  if (endCount > 1) warnings.push('程序结束指令出现多次')
  if (!/^\s*[;(]/m.test(source)) warnings.push('缺少注释')
  if (source.split('\n').filter((line) => line.trim()).length < 8) warnings.push('程序行数过少')
  if (isSiemens && /MCALL\s+CYCLE/i.test(code) && !/^\s*MCALL\s*$/im.test(code)) warnings.push('Siemens 模态循环缺少 MCALL 取消')
}

function inspectKlartextText(source, brand, errors, warnings) {
  if (!/^BEGIN PGM\s+\S+\s+MM/m.test(source)) errors.push('缺少 BEGIN PGM ... MM')
  if (!/^END PGM\s+\S+\s+MM/m.test(source)) errors.push('缺少 END PGM ... MM')
  if (!/^TOOL CALL\s+\d+/m.test(source)) errors.push('缺少 TOOL CALL 换刀与刀长')
  if (!/^CYCL DEF 247/m.test(source)) warnings.push('缺少工件坐标系（CYCL DEF 247 DATUM SETTING）')
  if (!/^\s*BLK FORM 0\.1/m.test(source)) warnings.push('缺少 BLK FORM 毛坯定义')
  if (!/^M0?3\b/m.test(source)) errors.push('缺少主轴启动 M3')
  if (!/^M0?5\b/m.test(source)) warnings.push('缺少主轴停止 M5')
  if (!/^M0?8\b/m.test(source)) warnings.push('缺少冷却开 M8')
  if (!/^M0?9\b/m.test(source)) warnings.push('缺少冷却关 M9')
  if (!/^M30\b/m.test(source)) errors.push('缺少程序结束 M30')
  if (!/^\s*L\s/m.test(source)) errors.push('没有 L 运动程序段')
  if (/CYCL DEF 20[03]/.test(source) && !/^CYCL CALL\b/m.test(source)) errors.push('钻孔循环缺少 CYCL CALL')
  if (!/L Z\+\d/.test(source)) warnings.push('结束前缺少安全 Z 退刀')
  if (/[^\x00-\x7F]/.test(source)) warnings.push('程序含非 ASCII 字符，注释与程序名必须为 ASCII')
  if (!/^\s*;/m.test(source)) warnings.push('缺少注释')
  if (!/FABBOX-CNC\s+BRAND=/i.test(source)) warnings.push('缺少 FABBOX-CNC 元数据注释，导入时无法还原品牌与刀具')
  if (source.split('\n').filter((line) => line.trim()).length < 8) warnings.push('程序行数过少')
}

/** 生成后的结构检查：ISO 品牌检查程序头/坐标系/换刀/循环/结束，Klartext 单独一组关键词。 */
export function inspectPosted(text, brandId) {
  const source = String(text || '')
  if (!source.trim()) return { errors: ['程序为空'], warnings: [] }
  const brand = getBrand(brandId)
  const errors = []
  const warnings = []
  if (!brand) warnings.push('未知 CNC 品牌：' + String(brandId === undefined || brandId === null ? '' : brandId) + '，按 ISO 结构检查')
  if (brand && brand.family === 'klartext') inspectKlartextText(source, brand, errors, warnings)
  else inspectIsoText(source, brand, errors, warnings)
  return { errors, warnings }
}

/** 13 个品牌的 BrandInfo 目录，直接复用 catalog.js 的品牌表。 */
export function postCatalog() {
  return listBrands()
}
