/**
 * ISO G 代码解析：把已有程序（FANUC / Haas / Mitsubishi / Mazak / Okuma / GSK / HNC / KND /
 * LinuxCNC / GRBL / Siemens ISO）还原成中性 plan，供三轴仿真与静态检查。
 *
 * 只解析三轴铣削与钻孔常用指令；不解析宏程序、子程序调用、RTCP 与 Klartext。
 */
import { createPlan, planStats } from './plan.js'

const RAPID_RATE = 15000
const KNOWN_G = new Set([0, 1, 2, 3, 4, 15, 17, 18, 19, 20, 21, 28, 30, 40, 43, 49, 53, 54, 55, 56, 57, 58, 59, 73, 80, 81, 82, 83, 90, 91, 94, 98, 99])
const KNOWN_M = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 30])

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 4) {
  const factor = 10 ** digits
  return Math.round(finite(value) * factor) / factor
}

function uniquePush(list, value) {
  if (!list.includes(value)) list.push(value)
}

function decodeToolType(value) {
  const type = String(value || '').toLowerCase()
  if (type === 'drill' || type === 'face' || type === 'ball' || type === 'flat') return type
  return type === 'endmill' ? 'flat' : 'flat'
}

function parseWords(code) {
  const words = []
  const pattern = /([A-Za-z])\s*([+-]?(?:\d+\.?\d*|\.\d+))/g
  let match
  while ((match = pattern.exec(code))) words.push({ letter: match[1].toUpperCase(), value: Number(match[2]) })
  return words
}

function parseCommentMetadata(comments) {
  const meta = { brand: '', stock: null, faceDepth: 1, tools: [] }
  for (const content of comments) {
    const stockMatch = /FABBOX-CNC\b[^)]*STOCK=([\d.]+)x([\d.]+)x([\d.]+)/i.exec(content)
    if (stockMatch) meta.stock = { x: Number(stockMatch[1]), y: Number(stockMatch[2]), z: Number(stockMatch[3]) }
    const brandMatch = /FABBOX-CNC\b[^)]*BRAND=([a-z0-9_-]+)/i.exec(content)
    if (brandMatch) meta.brand = brandMatch[1].toLowerCase()
    const faceMatch = /FABBOX-CNC\b[^)]*FACE=([\d.]+)/i.exec(content)
    if (faceMatch) meta.faceDepth = Number(faceMatch[1])
    const toolMatch = /^TOOL\s+T(\d+)\s+D=([\d.]+)\s+TYPE=([a-z]+)(?:\s+RPM=([\d.]+))?(?:\s+FEED=([\d.]+))?/i.exec(content.trim())
    if (toolMatch) {
      meta.tools.push({
        number: Number(toolMatch[1]),
        diameter: Number(toolMatch[2]),
        type: decodeToolType(toolMatch[3]),
        rpm: finite(toolMatch[4], 0),
        feed: finite(toolMatch[5], 0),
      })
    }
  }
  return meta
}

function defaultTool(number, meta, options) {
  const known = meta.tools.find((tool) => tool.number === number)
  const fallbackDiameter = clamp(finite(options.defaultToolDiameter, 6), 0.5, 50)
  if (known) {
    return {
      id: 'T' + number,
      number,
      key: 'imported-' + number,
      name: 'T' + number + ' ' + (known.type === 'drill' ? '钻头' : known.type === 'ball' ? '球头刀' : known.type === 'face' ? '面铣刀' : '平底立铣刀') + ' Ø' + known.diameter,
      type: known.type,
      diameter: known.diameter,
      cornerRadius: known.type === 'ball' ? known.diameter / 2 : 0,
      flutes: known.type === 'drill' ? 2 : 4,
      rpm: known.rpm || 6000,
      feed: known.feed || (known.type === 'drill' ? 180 : 700),
      plungeFeed: known.type === 'drill' ? known.feed || 180 : 200,
      tipAngle: known.type === 'drill' ? 118 : 0,
      length: 50,
      description: '从程序头注释读取的刀具。',
    }
  }
  return {
    id: 'T' + number,
    number,
    key: 'imported-' + number,
    name: 'T' + number + ' 未标注刀具',
    type: 'flat',
    diameter: fallbackDiameter,
    cornerRadius: 0,
    flutes: 4,
    rpm: 6000,
    feed: 600,
    plungeFeed: 200,
    tipAngle: 0,
    length: 50,
    description: '程序未提供刀具表，按 Ø' + fallbackDiameter + ' 平底刀近似。',
  }
}

function sampleArcPoints(from, to, motion, i, j, rWord, plane) {
  if (plane !== 17) return [to]
  let cx = from.x + i
  let cy = from.y + j
  const chordDx = to.x - from.x
  const chordDy = to.y - from.y
  const chord = Math.hypot(chordDx, chordDy)
  if (rWord !== undefined) {
    if (chord < 1e-6) return [to]
    if (rWord * rWord < (chord / 2) * (chord / 2) - 1e-6) return null
    const h = Math.sqrt(Math.max(0, rWord * rWord - (chord / 2) * (chord / 2)))
    const sign = motion === 2 ? (rWord >= 0 ? 1 : -1) : (rWord >= 0 ? -1 : 1)
    cx = (from.x + to.x) / 2 + sign * h * (-chordDy / chord)
    cy = (from.y + to.y) / 2 + sign * h * (chordDx / chord)
  }
  const radius = Math.hypot(from.x - cx, from.y - cy)
  if (!Number.isFinite(radius) || radius < 1e-6) return [to]
  const startAngle = Math.atan2(from.y - cy, from.x - cx)
  const endAngle = Math.atan2(to.y - cy, to.x - cx)
  let sweep
  if (motion === 2) {
    sweep = startAngle - endAngle
    while (sweep <= 0) sweep += Math.PI * 2
  } else {
    sweep = endAngle - startAngle
    while (sweep <= 0) sweep += Math.PI * 2
  }
  const count = clamp(Math.ceil((radius * sweep) / 1.2), 8, 720)
  const points = []
  for (let index = 1; index <= count; index += 1) {
    const ratio = index / count
    const angle = motion === 2 ? startAngle - sweep * ratio : startAngle + sweep * ratio
    points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius, z: from.z + (to.z - from.z) * ratio })
  }
  points[points.length - 1] = { x: to.x, y: to.y, z: to.z }
  return points
}

/**
 * 解析 ISO 程序。返回 plan / stock / 诊断，可直接进 simulatePlan。
 */
export function parseIsoProgram(text, options = {}) {
  const source = String(text || '')
  if (!source.trim()) throw new Error('程序为空，没有可解析的 G 代码。')
  if (/BEGIN\s+PGM/i.test(source)) {
    throw new Error('HEIDENHAIN Klartext 程序暂不支持导入仿真；请使用 ISO 程序（.nc/.gcode/.ngc/.mpf），或直接查看本插件生成的 .cnc 报告。')
  }
  const rawLines = source.replace(/\r\n/g, '\n').split('\n')
  const diagnostics = []
  const diagnosticKeys = new Set()
  const addDiagnostic = (severity, code, message, line) => {
    const key = severity + '|' + code
    if (diagnosticKeys.has(key)) return
    diagnosticKeys.add(key)
    diagnostics.push({ severity, code, message, line: Math.max(0, finite(line, 0)) })
  }
  const meta = { brand: '', stock: null, faceDepth: 1, tools: [] }
  const lineComments = []
  for (let index = 0; index < rawLines.length; index += 1) {
    const line = rawLines[index]
    const comments = []
    const paren = /\(([^)]*)\)/g
    let match
    while ((match = paren.exec(line))) comments.push(match[1].trim())
    const semi = line.indexOf(';')
    if (semi >= 0) comments.push(line.slice(semi + 1).trim())
    lineComments.push(comments)
    Object.assign(meta, mergeMeta(meta, parseCommentMetadata(comments)))
  }
  const toolNumbers = new Set([1])
  const tools = new Map()
  const ensureTool = (number) => {
    const key = Number(number)
    if (!tools.has(key)) {
      const tool = defaultTool(key, meta, options)
      tools.set(key, tool)
      plan.tools.push(tool)
    }
    return tools.get(key)
  }

  const state = {
    x: 0, y: 0, z: 20,
    motion: 0, units: 21, absolute: true, plane: 17,
    feed: 600, spindle: 0, tool: 1, coolant: false,
    operation: null,
    cycle: null,
    ignoreLine: false,
    line: 0,
  }
  const plan = createPlan({
    name: String(options.name || 'imported-program'),
    stock: { x: 120, y: 100, z: 40, material: String(options.material || '6061-T6 铝合金'), margin: 10 },
    faceDepth: meta.faceDepth,
  })
  plan.tools = []
  tools.clear()
  let programNumber = ''
  let workOffset = 'G54'
  let endSeen = false
  let feedSeen = false
  let spindleSeen = false
  let cutSeen = false
  let unknownToolSeen = false
  let lastTool = null
  const ensureOperation = () => {
    const toolId = 'T' + state.tool
    ensureTool(state.tool)
    if (lastTool === null || lastTool !== toolId) {
      state.operation = null
      lastTool = toolId
    }
    return toolId
  }
  const pushMove = (type, x, y, z, feed) => {
    const toolId = ensureOperation()
    if (!state.operation || state.operation.kind === 'drill') {
      state.operation = { index: plan.operations.length + 1, id: 'op-' + (plan.operations.length + 1), label: '导入刀路 · ' + toolId, kind: 'program', tool: toolId, moves: [] }
      plan.operations.push(state.operation)
    }
    const previous = state.operation.moves[state.operation.moves.length - 1]
    if (!previous) {
      state.operation.moves.push({ type: 'rapid', x: round(state.x), y: round(state.y), z: round(state.z) })
    }
    state.operation.moves.push({ type, x: round(x), y: round(y), z: round(z), ...(type === 'feed' ? { feed: round(feed, 2) } : {}) })
  }
  const pushDrill = (hole, cycleName) => {
    const toolId = ensureOperation()
    const cycle = cycleName === 'G83' || cycleName === 'G73' ? 'G83' : 'G81'
    const last = plan.operations[plan.operations.length - 1]
    if (!last || last.kind !== 'drill' || last.tool !== toolId || last.cycle !== cycle) {
      state.operation = { index: plan.operations.length + 1, id: 'op-' + (plan.operations.length + 1), label: '导入钻孔 · ' + toolId, kind: 'drill', tool: toolId, cycle, holes: [] }
      plan.operations.push(state.operation)
    }
    lastTool = toolId
    plan.operations[plan.operations.length - 1].holes.push({
      x: round(hole.x), y: round(hole.y), r: round(hole.r, 4),
      depth: round(hole.depth), rPlane: round(hole.rPlane, 3),
      tipAngle: 118, through: true,
    })
  }
  const checkCutContext = (line) => {
    if (!feedSeen) addDiagnostic('warning', 'missing-feed', '切削运动没有显式 F 进给，仿真按当前进给估算。', line)
    if (!spindleSeen) addDiagnostic('warning', 'cut-without-spindle', '切削前没有检测到 M3/M4 主轴启动。', line)
    cutSeen = true
  }

  const cycleDrill = (line, target) => {
    if (!state.cycle) return
    const cycle = state.cycle
    const rPlane = cycle.r !== undefined ? cycle.r : 2
    const depth = cycle.z !== undefined ? cycle.z : target.z !== undefined ? target.z : -5
    const x = target.x !== undefined ? target.x : state.x
    const y = target.y !== undefined ? target.y : state.y
    if (state.x !== x || state.y !== y) pushMove('rapid', x, y, state.z, state.feed)
    state.x = x
    state.y = y
    checkCutContext(line)
    const tool = ensureTool(state.tool)
    const radius = Math.max(0.2, tool.diameter / 2)
    pushDrill({ x, y, r: radius, depth, rPlane }, cycle.kind)
    state.z = rPlane
    if (cycle.kind === 'G83' || cycle.kind === 'G73') uniquePush(plan.warnings, '啄钻循环按 G83 仿真，时间轴不细分每次啄钻。')
  }

  for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex += 1) {
    state.line = lineIndex
    const raw = rawLines[lineIndex]
    let code = raw
    code = code.replace(/\(([^)]*)\)/g, ' ')
    const semicolon = code.indexOf(';')
    if (semicolon >= 0) code = code.slice(0, semicolon)
    const programMatch = /^\s*(?:%?\s*)?O(\d+)/i.exec(code)
    if (programMatch) {
      programNumber = 'O' + programMatch[1]
      continue
    }
    code = code.replace(/^\s*%\s*$/, '')
    const commentTool = (lineComments[lineIndex] || []).find((content) => /^(?:CHANGE TOOL|TOOL CHANGE)\s+T?\d+/i.test(content))
    if (commentTool) {
      const numberMatch = /(?:CHANGE TOOL|TOOL CHANGE)\s+T?(\d+)/i.exec(commentTool)
      const number = numberMatch ? Number(numberMatch[1]) : 0
      if (number > 0) {
        state.tool = number
        lastTool = null
        toolNumbers.add(number)
      }
    }
    if (!/[A-Za-z]/.test(code)) continue
    const words = parseWords(code)
    if (!words.length) continue
    const byLetter = new Map()
    for (const word of words) {
      if (word.letter === 'G' || word.letter === 'M') {
        if (!byLetter.has(word.letter)) byLetter.set(word.letter, [])
        byLetter.get(word.letter).push(word.value)
      } else {
        byLetter.set(word.letter, word.value)
      }
    }
    // 西门子 T="名称" 由引号字符串给出，这里按 T 号或名称映射。
    const toolString = /T\s*=\s*"?([A-Za-z0-9_.-]+)"?/i.exec(raw)
    if (toolString && !byLetter.has('T')) {
      const numeric = Number(toolString[1])
      if (Number.isFinite(numeric) && numeric > 0) byLetter.set('T', numeric)
      else byLetter.set('T', 1)
    }
    // 西门子钻孔循环：CYCLE81/82/83(RTP, R, SDIS, DP, ...)
    const cycleMatch = /CYCLE(81|82|83)\s*\(([^)]*)\)/i.exec(raw)
    const gCodes = byLetter.get('G') || []
    const mCodes = byLetter.get('M') || []
    for (const gCode of gCodes) if (!KNOWN_G.has(gCode)) addDiagnostic('warning', 'unsupported-gcode', '不支持的 G' + gCode + '，仿真按直线近似或忽略。', lineIndex)
    for (const mCode of mCodes) if (!KNOWN_M.has(mCode)) addDiagnostic('warning', 'unsupported-mcode', '不支持的 M' + mCode + '，仿真忽略该指令。', lineIndex)
    if (byLetter.has('G') && byLetter.get('G').includes(54)) workOffset = 'G54'
    for (const gCode of byLetter.get('G') || []) {
      if (gCode === 20) { state.units = 20; continue }
      if (gCode === 21) { state.units = 21; continue }
      if (gCode === 90) { state.absolute = true; continue }
      if (gCode === 91) { state.absolute = false; continue }
      if (gCode === 17 || gCode === 18 || gCode === 19) { state.plane = gCode; continue }
      if (gCode >= 54 && gCode <= 59) { workOffset = 'G' + gCode; continue }
      if (gCode === 80) { state.cycle = null; continue }
      if (gCode === 73 || gCode === 81 || gCode === 82 || gCode === 83) {
        state.cycle = {
          kind: 'G' + gCode,
          r: byLetter.has('R') ? byLetter.get('R') : 2,
          z: byLetter.has('Z') ? byLetter.get('Z') : undefined,
          q: byLetter.has('Q') ? byLetter.get('Q') : 0,
          f: byLetter.has('F') ? byLetter.get('F') : state.feed,
          x: byLetter.has('X') ? byLetter.get('X') : undefined,
          y: byLetter.has('Y') ? byLetter.get('Y') : undefined,
        }
        if (byLetter.has('F')) state.feed = state.cycle.f
        continue
      }
      if (gCode === 0 || gCode === 1 || gCode === 2 || gCode === 3) {
        state.motion = gCode
        if (gCode !== 0) state.cycle = null
        continue
      }
      if (gCode === 4) continue
      if (gCode === 28 || gCode === 30 || gCode === 53) { state.ignoreLine = true; continue }
    }
    if (state.ignoreLine) {
      state.ignoreLine = false
      continue
    }
    const scale = state.units === 20 ? 25.4 : 1
    const target = {}
    for (const letter of ['X', 'Y', 'Z']) {
      if (byLetter.has(letter)) target[letter.toLowerCase()] = byLetter.get(letter) * scale
    }
    if (byLetter.has('F')) { feedSeen = true; state.feed = byLetter.get('F') * scale }
    if (byLetter.has('S')) state.spindle = byLetter.get('S')
    if (byLetter.has('T')) {
      const number = Number(byLetter.get('T'))
      if (number > 0) {
        if (!meta.tools.some((tool) => tool.number === number)) unknownToolSeen = true
        toolNumbers.add(number)
        state.tool = number
        lastTool = null
      }
    }
    for (const mCode of mCodes) {
      if (mCode === 3 || mCode === 4) { spindleSeen = true; if (!state.spindle) state.spindle = 6000 }
      if (mCode === 5) state.spindle = 0
      if (mCode === 7 || mCode === 8) state.coolant = true
      if (mCode === 9) state.coolant = false
      if (mCode === 2 || mCode === 30) endSeen = true
      if (mCode === 6) {
        if (state.spindle > 0) addDiagnostic('warning', 'tool-change-while-spindle-running', 'M6 换刀前主轴仍在旋转。', lineIndex)
        lastTool = null
      }
    }
    if (cycleMatch) {
      const codeName = 'G' + cycleMatch[1]
      const args = (cycleMatch[2].match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []).map(Number)
      const rPlane = finite(args[1], 2)
      const depth = finite(args[3], -5) * scale
      checkCutContext(lineIndex)
      const tool = ensureTool(state.tool)
      pushDrill({ x: state.x, y: state.y, r: Math.max(0.2, tool.diameter / 2), depth, rPlane }, codeName === 'G83' ? 'G83' : 'G81')
      state.cycle = null
      continue
    }
    if (state.cycle && !gCodes.some((g) => g === 0 || g === 1 || g === 2 || g === 3)) {
      if (byLetter.has('R')) state.cycle.r = byLetter.get('R') * scale
      if (byLetter.has('Z')) state.cycle.z = byLetter.get('Z') * scale
      if (byLetter.has('F')) state.cycle.f = byLetter.get('F') * scale
      if (byLetter.has('X') || byLetter.has('Y') || byLetter.has('Z')) {
        const absoluteX = byLetter.has('X') ? byLetter.get('X') * scale : state.x
        const absoluteY = byLetter.has('Y') ? byLetter.get('Y') * scale : state.y
        cycleDrill(lineIndex, { x: absoluteX, y: absoluteY, z: state.cycle.z })
        continue
      }
    }
    const hasMotion = [0, 1, 2, 3].includes(state.motion)
    if (!hasMotion) {
      if (target.x !== undefined) state.x = state.absolute ? target.x : state.x + target.x
      if (target.y !== undefined) state.y = state.absolute ? target.y : state.y + target.y
      if (target.z !== undefined) state.z = state.absolute ? target.z : state.z + target.z
      continue
    }
    const next = {
      x: target.x !== undefined ? (state.absolute ? target.x : state.x + target.x) : state.x,
      y: target.y !== undefined ? (state.absolute ? target.y : state.y + target.y) : state.y,
      z: target.z !== undefined ? (state.absolute ? target.z : state.z + target.z) : state.z,
    }
    if (state.motion === 0) {
      pushMove('rapid', next.x, next.y, next.z)
    } else if (state.motion === 1) {
      checkCutContext(lineIndex)
      pushMove('feed', next.x, next.y, next.z, state.feed)
    } else {
      checkCutContext(lineIndex)
      const i = byLetter.has('I') ? byLetter.get('I') * scale : 0
      const j = byLetter.has('J') ? byLetter.get('J') * scale : 0
      const rWord = byLetter.has('R') ? byLetter.get('R') * scale : undefined
      if (rWord === undefined && Math.abs(i) < 1e-6 && Math.abs(j) < 1e-6) {
        addDiagnostic('error', 'arc-center-missing', 'G2/G3 缺少 I/J 或 R，无法确定圆心；已按直线近似。', lineIndex)
        pushMove('feed', next.x, next.y, next.z, state.feed)
      } else {
        const points = sampleArcPoints({ x: state.x, y: state.y, z: state.z }, next, state.motion, i, j, rWord, state.plane)
        if (!points) {
          addDiagnostic('error', 'arc-radius-invalid', 'G2/G3 的 R 半径小于弦长的一半；已按直线近似。', lineIndex)
          pushMove('feed', next.x, next.y, next.z, state.feed)
        } else {
          for (const point of points) pushMove('feed', point.x, point.y, point.z, state.feed)
        }
      }
    }
    state.x = next.x
    state.y = next.y
    state.z = next.z
  }
  if (!endSeen) addDiagnostic('warning', 'missing-program-end', '程序没有 M2/M30 结束指令，仿真到文件末尾即停止。', rawLines.length - 1)
  if (unknownToolSeen) addDiagnostic('warning', 'unknown-tool', '程序使用了未在头注释声明的刀具，刀具几何按默认 Ø' + clamp(finite(options.defaultToolDiameter, 6), 0.5, 50) + ' 平底刀近似。', 0)
  if (!plan.operations.length) throw new Error('程序没有可仿真的 G0/G1/G2/G3 或钻孔运动。')
  // 合并同刀具/同循环的工序，避免一次固定循环排孔被拆成多条工序。
  const mergedOperations = []
  const operationIndex = new Map()
  for (const operation of plan.operations) {
    const key = operation.kind + '|' + operation.tool + '|' + (operation.kind === 'drill' ? operation.cycle : '')
    const existing = operationIndex.get(key)
    if (existing) {
      if (operation.kind === 'drill') existing.holes.push(...operation.holes)
      else existing.moves.push(...operation.moves)
      continue
    }
    const copy = operation.kind === 'drill'
      ? { ...operation, holes: [...operation.holes] }
      : { ...operation, moves: [...operation.moves] }
    operationIndex.set(key, copy)
    mergedOperations.push(copy)
  }
  mergedOperations.forEach((operation, index) => {
    operation.index = index + 1
    operation.id = 'op-' + (index + 1)
  })
  plan.operations = mergedOperations

  // 刀具使用到的刀号补齐，保证仿真能查到几何。
  for (const number of toolNumbers) ensureTool(number)
  // 程序坐标系：把刀路包围盒中心平移到毛坯中心（报告会说明该对齐假设）。
  const cutPoints = []
  for (const operation of plan.operations) {
    if (operation.kind === 'drill') {
      for (const hole of operation.holes) cutPoints.push({ x: hole.x, y: hole.y })
    } else {
      for (const move of operation.moves) cutPoints.push({ x: move.x, y: move.y })
    }
  }
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity; let minZ = 0
  for (const point of cutPoints) {
    minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y)
    if (point.z !== undefined) minZ = Math.min(minZ, point.z)
  }
  const inferredZ = clamp(Math.ceil(Math.abs(minZ) + 3), 8, 250)
  const stock = meta.stock
    ? { ...meta.stock, material: String(options.material || '6061-T6 铝合金'), margin: 0 }
    : {
        x: round(maxX - minX + 20, 2),
        y: round(maxY - minY + 20, 2),
        z: inferredZ,
        material: String(options.material || '6061-T6 铝合金'),
        margin: 10,
      }
  const offsetX = (minX + maxX) / 2
  const offsetY = (minY + maxY) / 2
  if (Math.abs(offsetX) > 1e-6 || Math.abs(offsetY) > 1e-6) {
    for (const operation of plan.operations) {
      const shift = (point) => { point.x = round(point.x - offsetX); point.y = round(point.y - offsetY) }
      if (operation.kind === 'drill') operation.holes.forEach(shift)
      else operation.moves.forEach(shift)
    }
    plan.warnings.push('程序刀路包围盒中心不在原点，已整体平移 X' + round(-offsetX) + ' / Y' + round(-offsetY) + ' mm 以匹配毛坯中心；对比按包围盒中心对齐。')
  }
  plan.stock = { ...stock, margin: finite(stock.margin, 10) }
  plan.faceDepth = clamp(finite(meta.faceDepth, 1), 0, 5)
  plan.setup.workOffset = workOffset
  const stats = planStats(plan)
  if (!cutSeen) addDiagnostic('warning', 'no-cutting-move', '程序没有切削运动，只有定位或快移。', 0)
  const bottom = -stock.z
  for (const operation of plan.operations) {
    if (operation.kind === 'drill') {
      for (const hole of operation.holes) if (hole.depth < bottom - 1) addDiagnostic('warning', 'hole-too-deep', '孔深超过毛坯底面较多，请确认 Z 零点与毛坯高度。')
    } else {
      for (const move of operation.moves) {
        if (move.type === 'feed' && move.z < bottom - 2) addDiagnostic('error', 'cut-below-stock', '切削深度超过毛坯底面，请确认 Z 零点。')
        if (move.type === 'rapid' && move.z < 1 && move.z > bottom && Math.abs(move.x) <= stock.x / 2 && Math.abs(move.y) <= stock.y / 2) {
          addDiagnostic('warning', 'rapid-into-stock', '快速移动在毛坯高度范围内结束，存在撞料风险。')
        }
      }
    }
  }
  if (diagnostics.length === 0) addDiagnostic('info', 'program-looks-clean', '未发现结构性异常；仍需按实机做碰撞、刀具与参数校核。', 0)
  diagnostics.sort((left, right) => left.line - right.line || left.severity.localeCompare(right.severity))
  return {
    plan,
    stock,
    brandId: meta.brand || 'fanuc',
    program: { number: programNumber, workOffset, lines: rawLines.length },
    diagnostics,
    stats,
    toolsFromHeader: meta.tools.length > 0,
  }
}

function mergeMeta(base, next) {
  const merged = { ...base }
  if (next.brand) merged.brand = next.brand
  if (next.stock) merged.stock = next.stock
  if (next.faceDepth !== undefined) merged.faceDepth = next.faceDepth
  if (next.tools && next.tools.length) {
    const byNumber = new Map(base.tools.map((tool) => [tool.number, tool]))
    for (const tool of next.tools) byNumber.set(tool.number, tool)
    merged.tools = [...byNumber.values()]
  }
  return merged
}

/** 只做静态检查，不生成 plan。 */
export function inspectIsoProgram(text, options = {}) {
  const parsed = parseIsoProgram(text, options)
  return {
    brand: parsed.brandId,
    program: parsed.program,
    stock: parsed.stock,
    stats: parsed.stats,
    diagnostics: parsed.diagnostics,
    tools: parsed.plan.tools.map((tool) => ({ id: tool.id, name: tool.name, type: tool.type, diameter: tool.diameter })),
    operations: parsed.plan.operations.map((operation) => ({ index: operation.index, label: operation.label, kind: operation.kind, tool: operation.tool })),
  }
}
