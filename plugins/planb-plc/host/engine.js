'use strict'

/**
 * iuniva PLC 项目模型与扫描引擎。
 *
 * 这个模块同时被宿主工具和渲染层工作台使用，因此只能依赖 ECMAScript：
 * 不读文件、不访问网络、不启动进程。项目先经过 analyzeProject 归一化与校验，
 * 再由 createRuntime 建立扫描状态；梯形图、结构化文本与指令表都从同一份
 * 归一化结果派生，避免“预览看到的逻辑”和“导出的程序”不一致。
 *
 * 语义边界：这是离线扫描级仿真，不是 PLC 固件。定时器、计数器与输出刷新
 * 按固定 scanMs 推进；不支持中断、扫描周期抖动、硬件诊断、运动控制与安全回路。
 */

const SCHEMA = 'planb-plc/v1'
const DEFAULT_SCAN_MS = 20
const MIN_SCAN_MS = 1
const MAX_SCAN_MS = 1000
const MAX_SIM_MS = 120000
const MAX_CYCLES = 200000
const MAX_WATCH = 24
const ADDRESS_PATTERN = /^([XYMTCD])(\d{1,4})$/
const BOOL_PREFIXES = new Set(['X', 'Y', 'M', 'T', 'C'])
const OUTPUT_BOOL_PREFIXES = new Set(['Y', 'M'])
const COMPARE_OPS = new Set(['==', '=', '<>', '!=', '>', '>=', '<', '<='])
const INVERSE_OPS = { '==': '<>', '=': '<>', '<>': '==', '!=': '==', '>': '<=', '>=': '<', '<': '>=', '<=': '>' }
const OUTPUT_NAMES = {
  coil: '线圈', set: '置位', reset: '复位', ton: '通电延时', tof: '断电延时',
  ctu: '计数器', move: '赋值', add: '加法', sub: '减法',
}
const PREFIX_NAMES = {
  X: '输入 X', Y: '输出 Y', M: '内部继电器 M', T: '定时器 T', C: '计数器 C', D: '数据寄存器 D',
}
const TIMER_MODE_NAMES = { TON: '通电延时', TOF: '断电延时' }

class PlcProjectError extends Error {
  constructor(errors, warnings) {
    super('PLC 项目校验未通过：' + errors.slice(0, 3).join('；'))
    this.name = 'PlcProjectError'
    this.code = 'PLC_PROJECT_INVALID'
    this.errors = errors.slice()
    this.warnings = (warnings || []).slice()
  }
}

function text(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function finiteNumber(value, fallback) {
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : fallback
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function uniquePush(list, value) {
  if (!list.includes(value)) list.push(value)
}

function parseAddress(value) {
  const raw = text(value).toUpperCase()
  const match = ADDRESS_PATTERN.exec(raw)
  if (!match) return null
  return { address: raw, prefix: match[1], number: Number(match[2]) }
}

function normalizeAddress(value) {
  const parsed = parseAddress(value)
  return parsed ? parsed.address : text(value).toUpperCase()
}

function kindOfPrefix(prefix) {
  if (prefix === 'D') return 'word'
  if (prefix === 'T') return 'timer'
  if (prefix === 'C') return 'counter'
  return 'bool'
}

function isBoolDevice(address) {
  const parsed = parseAddress(address)
  return Boolean(parsed && BOOL_PREFIXES.has(parsed.prefix))
}

function isWordDevice(address) {
  const parsed = parseAddress(address)
  return Boolean(parsed && parsed.prefix === 'D')
}

/** 可参与数值比较的软元件：D 当前值、T 已计时、C 当前计数。 */
function isNumericDevice(address) {
  const parsed = parseAddress(address)
  return Boolean(parsed && (parsed.prefix === 'D' || parsed.prefix === 'T' || parsed.prefix === 'C'))
}

function toStringArray(value) {
  if (Array.isArray(value)) return value.map((item) => text(item)).filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

function describeCondition(node) {
  if (!node) return 'TRUE'
  switch (node.type) {
    case 'contact':
      return node.mode === 'NC' ? 'NOT ' + node.device : node.device
    case 'compare':
      return node.left + ' ' + node.op + ' ' + (node.rightKind === 'device' ? node.right : String(node.right))
    case 'and':
      return node.items.map((item) => {
        const value = describeCondition(item)
        return item.type === 'or' ? '(' + value + ')' : value
      }).join(' AND ')
    case 'or':
      return node.items.map((item) => {
        const value = describeCondition(item)
        return item.type === 'and' ? '(' + value + ')' : value
      }).join(' OR ')
    case 'always':
      return 'TRUE'
    case 'never':
      return 'FALSE'
    default:
      return 'TRUE'
  }
}

function describeValue(value) {
  if (!value) return '0'
  if (value.kind === 'device') return value.value
  return String(value.value)
}

function describeOutput(output) {
  switch (output.type) {
    case 'coil': return 'OUT ' + output.device
    case 'set': return 'SET ' + output.device
    case 'reset': return 'RST ' + output.device
    case 'ton': return 'TON ' + output.device + ' · ' + output.presetMs + ' ms'
    case 'tof': return 'TOF ' + output.device + ' · ' + output.presetMs + ' ms'
    case 'ctu': return 'CTU ' + output.device + ' · ' + output.preset
    case 'move': return 'MOVE ' + describeValue(output.value) + ' → ' + output.device
    case 'add': return 'ADD ' + output.device + ' + ' + describeValue(output.value)
    case 'sub': return 'SUB ' + output.device + ' − ' + describeValue(output.value)
    default: return output.type
  }
}

function normalizeScalar(value, path, errors) {
  if (typeof value === 'number' && Number.isFinite(value)) return { kind: 'const', value }
  if (typeof value === 'boolean') return { kind: 'const', value: value ? 1 : 0 }
  if (typeof value === 'string') {
    const address = normalizeAddress(value)
    if (parseAddress(address)) return { kind: 'device', value: address }
    const number = Number(value)
    if (Number.isFinite(number)) return { kind: 'const', value: number }
  }
  errors.push(path + '的数值必须是数字或数据寄存器地址')
  return { kind: 'const', value: 0 }
}

function invertCondition(node) {
  if (node.type === 'contact') return { ...node, mode: node.mode === 'NC' ? 'NO' : 'NC' }
  if (node.type === 'compare') return { ...node, op: INVERSE_OPS[node.op] || '<>' }
  if (node.type === 'and') return { type: 'or', items: node.items.map(invertCondition) }
  if (node.type === 'or') return { type: 'and', items: node.items.map(invertCondition) }
  if (node.type === 'always') return { type: 'never' }
  if (node.type === 'never') return { type: 'always' }
  return node
}

function normalizeCondition(input, path, errors) {
  if (input === undefined || input === null) return { type: 'always' }
  if (typeof input === 'string') {
    const address = normalizeAddress(input)
    if (!parseAddress(address)) {
      errors.push(path + '的触点地址无效：' + input)
      return { type: 'never' }
    }
    return { type: 'contact', device: address, mode: 'NO' }
  }
  if (Array.isArray(input)) {
    if (input.length === 0) return { type: 'always' }
    return { type: 'and', items: input.map((item, index) => normalizeCondition(item, path + '第 ' + (index + 1) + ' 项', errors)) }
  }
  if (typeof input !== 'object') {
    errors.push(path + '的格式不正确，应为触点或条件组合')
    return { type: 'never' }
  }
  const type = text(input.type || input.kind).toLowerCase()
  if (!type && (input.device || input.address)) {
    return normalizeCondition({ type: 'contact', device: input.device || input.address, mode: input.mode || input.normally }, path, errors)
  }
  switch (type) {
    case 'contact':
    case 'no':
    case 'nc': {
      const address = normalizeAddress(input.device || input.address)
      if (!parseAddress(address)) {
        errors.push(path + '的触点地址无效：' + (input.device || input.address))
        return { type: 'never' }
      }
      const mode = type === 'nc' ? 'NC' : (text(input.mode || input.normally).toUpperCase() === 'NC' ? 'NC' : 'NO')
      return { type: 'contact', device: address, mode }
    }
    case 'compare':
    case 'cmp': {
      const left = normalizeAddress(input.left || input.device)
      if (!parseAddress(left)) {
        errors.push(path + '的比较左值无效：' + (input.left || input.device))
      } else if (!isNumericDevice(left)) {
        errors.push(path + '的比较左值必须是数据寄存器、定时器或计数器：' + left)
      }
      const op = text(input.op || input.operator || '==')
      if (!COMPARE_OPS.has(op)) {
        errors.push(path + '的比较运算符不支持：' + op + '（可用等于、不等于、大于、大于等于、小于、小于等于）')
      }
      const rawRight = input.right !== undefined ? input.right : input.value
      let rightKind = 'const'
      let right = 0
      if (typeof rawRight === 'string' && parseAddress(normalizeAddress(rawRight))) {
        rightKind = 'device'
        right = normalizeAddress(rawRight)
        if (!isNumericDevice(right)) errors.push(path + '的比较右值必须是数据寄存器、定时器或计数器：' + right)
      } else {
        right = finiteNumber(rawRight, Number.NaN)
        if (!Number.isFinite(right)) {
          errors.push(path + '的比较右值必须是数字或数据寄存器地址')
          right = 0
        }
      }
      return { type: 'compare', left, op: COMPARE_OPS.has(op) ? op : '==', rightKind, right }
    }
    case 'and':
    case 'series': {
      const items = Array.isArray(input.items) ? input.items : Array.isArray(input.conditions) ? input.conditions : []
      if (items.length === 0) return { type: 'always' }
      return { type: 'and', items: items.map((item, index) => normalizeCondition(item, path + '第 ' + (index + 1) + ' 项', errors)) }
    }
    case 'or':
    case 'parallel': {
      const items = Array.isArray(input.items) ? input.items : Array.isArray(input.conditions) ? input.conditions : []
      if (items.length === 0) return { type: 'never' }
      return { type: 'or', items: items.map((item, index) => normalizeCondition(item, path + '第 ' + (index + 1) + ' 项', errors)) }
    }
    case 'not':
    case 'invert': {
      const inner = normalizeCondition(input.item || input.condition || input.node, path + '的反相条件', errors)
      return invertCondition(inner)
    }
    case 'always':
    case 'true':
      return { type: 'always' }
    case 'never':
    case 'false':
      return { type: 'never' }
    default:
      errors.push(path + '的条件类型不支持：' + (type || '未指定'))
      return { type: 'never' }
  }
}

function normalizeOutput(input, path, errors, warnings) {
  if (!input || typeof input !== 'object') {
    errors.push(path + '的格式不正确，应为输出对象')
    return null
  }
  const rawType = text(input.type || input.kind || 'coil').toLowerCase()
  const aliases = {
    out: 'coil',
    rst: 'reset',
    timer: 'ton',
    ton_timer: 'ton',
    off_delay: 'tof',
    counter: 'ctu',
    cnt: 'ctu',
    mov: 'move',
    inc: 'add',
    dec: 'sub',
  }
  const type = aliases[rawType] || rawType
  if (!['coil', 'set', 'reset', 'ton', 'tof', 'ctu', 'move', 'add', 'sub'].includes(type)) {
    errors.push(path + '的输出类型不支持：' + rawType)
    return null
  }
  const address = normalizeAddress(input.device || input.address || input.target)
  if (!parseAddress(address)) {
    errors.push(path + '的输出地址无效：' + (input.device || input.address || input.target))
    return null
  }
  const output = { type, device: address }
  if (type === 'ton' || type === 'tof') {
    const preset = finiteNumber(input.presetMs !== undefined ? input.presetMs : input.preset, Number.NaN)
    if (!Number.isFinite(preset) || preset < 0) {
      errors.push(path + '的定时器需要非负的延时时间（毫秒）')
      output.presetMs = 0
    } else {
      output.presetMs = Math.round(preset)
    }
    if (output.presetMs === 0) warnings.push(path + '的定时器预设为 0 毫秒，输出会立即导通')
  }
  if (type === 'ctu') {
    const preset = finiteNumber(input.preset !== undefined ? input.preset : input.presetValue, Number.NaN)
    if (!Number.isFinite(preset) || preset < 1) {
      errors.push(path + '的计数器预设值不能小于 1')
      output.preset = 1
    } else {
      output.preset = Math.floor(preset)
    }
    if (input.reset !== undefined) {
      output.reset = normalizeCondition(input.reset, path + '的复位条件', errors)
    }
  }
  if (type === 'move' || type === 'add' || type === 'sub') {
    output.value = normalizeScalar(input.value !== undefined ? input.value : input.source, path + '的写入值', errors)
  }
  return output
}

function normalizeProject(raw) {
  const errors = []
  const warnings = []
  const source = raw && typeof raw === 'object' ? raw : {}
  const project = {
    schema: SCHEMA,
    name: text(source.name) || '未命名 PLC 项目',
    description: text(source.description),
    controller: {
      vendor: text(source.controller && source.controller.vendor) || text(source.vendor) || 'generic',
      model: text(source.controller && source.controller.model) || text(source.model) || '通用 PLC',
      family: text(source.controller && source.controller.family) || '',
    },
    scanMs: Math.round(finiteNumber(source.scanMs, DEFAULT_SCAN_MS)),
    language: 'ladder',
    io: [],
    tags: [],
    rungs: [],
    scenarios: [],
    watch: [],
    assumptions: toStringArray(source.assumptions),
    openQuestions: toStringArray(source.openQuestions),
    notes: toStringArray(source.notes),
    createdAt: text(source.createdAt) || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  project.scanMs = clamp(project.scanMs, MIN_SCAN_MS, MAX_SCAN_MS)
  if (project.scanMs > 200) warnings.push('扫描周期 ' + project.scanMs + ' 毫秒偏大，仿真中的定时器与响应会变慢')

  const rawIo = Array.isArray(source.io) ? source.io : []
  const ioSeen = new Map()
  for (let index = 0; index < rawIo.length; index += 1) {
    const item = rawIo[index]
    const path = 'IO 清单第 ' + (index + 1) + ' 项'
    if (!item || typeof item !== 'object') {
      errors.push(path + '格式不正确')
      continue
    }
    const address = normalizeAddress(item.address || item.device)
    const parsed = parseAddress(address)
    if (!parsed) {
      errors.push(path + '的地址无效：' + (item.address || item.device))
      continue
    }
    if (ioSeen.has(address)) {
      errors.push('地址重复声明：' + address)
      continue
    }
    ioSeen.set(address, true)
    const defaultDirection = parsed.prefix === 'Y' ? 'output' : 'input'
    const direction = text(item.direction).toLowerCase() === 'output' ? 'output' : text(item.direction).toLowerCase() === 'input' ? 'input' : defaultDirection
    if (parsed.prefix === 'X' && direction !== 'input') errors.push(address + ' 是输入地址，方向只能填输入')
    if (parsed.prefix === 'Y' && direction !== 'output') errors.push(address + ' 是输出地址，方向只能填输出')
    if (parsed.prefix === 'M' || parsed.prefix === 'T' || parsed.prefix === 'C') {
      warnings.push(address + ' 通常作为内部软元件，建议放在内部软元件清单而不是 IO 清单')
    }
    project.io.push({
      address,
      name: text(item.name) || address,
      comment: text(item.comment),
      direction,
      type: parsed.prefix === 'D' ? 'word' : 'bool',
      activeLow: item.activeLow === true,
      initial: parsed.prefix === 'D' ? finiteNumber(item.initial, 0) : item.initial === true,
    })
  }

  const rawTags = Array.isArray(source.tags) ? source.tags : []
  const tagSeen = new Map()
  for (let index = 0; index < rawTags.length; index += 1) {
    const item = rawTags[index]
    const path = '内部软元件第 ' + (index + 1) + ' 项'
    if (!item || typeof item !== 'object') {
      errors.push(path + '格式不正确')
      continue
    }
    const address = normalizeAddress(item.address || item.device)
    const parsed = parseAddress(address)
    if (!parsed) {
      errors.push(path + '的地址无效：' + (item.address || item.device))
      continue
    }
    if (ioSeen.has(address) || tagSeen.has(address)) {
      errors.push('地址重复声明：' + address)
      continue
    }
    tagSeen.set(address, true)
    const kind = kindOfPrefix(parsed.prefix)
    const rawType = text(item.type).toLowerCase()
    if (kind === 'bool' && rawType && rawType !== 'bool' && rawType !== 'boolean') {
      errors.push(address + ' 是位软元件，类型应为开关量')
    }
    if (kind === 'word' && rawType && rawType !== 'word' && rawType !== 'int' && rawType !== 'number') {
      errors.push(address + ' 是字软元件，类型应为整数')
    }
    if (kind === 'timer' && rawType && rawType !== 'timer') {
      errors.push(address + ' 是定时器，类型应为定时器')
    }
    if (kind === 'counter' && rawType && rawType !== 'counter') {
      errors.push(address + ' 是计数器，类型应为计数器')
    }
    project.tags.push({
      address,
      name: text(item.name) || address,
      comment: text(item.comment),
      kind,
      initial: kind === 'word' ? finiteNumber(item.initial, 0) : kind === 'bool' ? item.initial === true : 0,
      presetMs: kind === 'timer' ? Math.max(0, Math.round(finiteNumber(item.presetMs, 0))) : undefined,
      preset: kind === 'counter' ? Math.max(1, Math.floor(finiteNumber(item.preset, 1))) : undefined,
    })
  }

  const rawRungs = Array.isArray(source.rungs) ? source.rungs : Array.isArray(source.program && source.program.rungs) ? source.program.rungs : []
  if (rawRungs.length === 0) warnings.push('项目还没有梯形图支路，只能作为 IO 清单查看')
  const rungIds = new Set()
  for (let index = 0; index < rawRungs.length; index += 1) {
    const item = rawRungs[index]
    const path = '第 ' + (index + 1) + ' 条梯形图支路'
    if (!item || typeof item !== 'object') {
      errors.push(path + '格式不正确')
      continue
    }
    const id = text(item.id) || 'R' + String(index + 1).padStart(3, '0')
    if (rungIds.has(id)) errors.push('梯形图支路编号重复：' + id)
    rungIds.add(id)
    const condition = normalizeCondition(item.conditions !== undefined ? item.conditions : item.condition !== undefined ? item.condition : item.logic, path + '的条件', errors)
    const rawOutputs = Array.isArray(item.outputs) ? item.outputs : item.output ? [item.output] : []
    if (rawOutputs.length === 0) errors.push(path + '至少需要一个输出（线圈、置位、复位、定时器、计数器、赋值或运算）')
    const outputs = []
    for (let outputIndex = 0; outputIndex < rawOutputs.length; outputIndex += 1) {
      const output = normalizeOutput(rawOutputs[outputIndex], path + '第 ' + (outputIndex + 1) + ' 个输出', errors, warnings)
      if (output) outputs.push(output)
    }
    project.rungs.push({
      id,
      comment: text(item.comment),
      condition,
      outputs,
    })
  }

  const rawScenarios = Array.isArray(source.scenarios) ? source.scenarios : source.scenario ? [source.scenario] : []
  const scenarioIds = new Set()
  for (let index = 0; index < rawScenarios.length; index += 1) {
    const item = rawScenarios[index]
    const path = '第 ' + (index + 1) + ' 个场景'
    if (!item || typeof item !== 'object') {
      errors.push(path + '格式不正确')
      continue
    }
    const id = text(item.id) || 'S' + (index + 1)
    if (scenarioIds.has(id)) errors.push('场景编号重复：' + id)
    scenarioIds.add(id)
    const events = []
    const rawEvents = Array.isArray(item.events) ? item.events : []
    for (let eventIndex = 0; eventIndex < rawEvents.length; eventIndex += 1) {
      const event = rawEvents[eventIndex]
      if (!event || typeof event !== 'object') {
        errors.push(path + '第 ' + (eventIndex + 1) + ' 个事件格式不正确')
        continue
      }
      const address = normalizeAddress(event.device || event.address)
      if (!parseAddress(address)) {
        errors.push(path + '第 ' + (eventIndex + 1) + ' 个事件的地址无效：' + (event.device || event.address))
        continue
      }
      const atMs = Math.max(0, Math.round(finiteNumber(event.atMs !== undefined ? event.atMs : event.at, 0)))
      const value = isWordDevice(address) ? finiteNumber(event.value, 0) : parseBool(event.value)
      events.push({ atMs, device: address, value })
    }
    events.sort((a, b) => a.atMs - b.atMs)
    const expect = []
    const rawExpect = Array.isArray(item.expect) ? item.expect : Array.isArray(item.assertions) ? item.assertions : []
    for (let expectIndex = 0; expectIndex < rawExpect.length; expectIndex += 1) {
      const assertion = rawExpect[expectIndex]
      if (!assertion || typeof assertion !== 'object') {
        errors.push(path + '第 ' + (expectIndex + 1) + ' 条断言格式不正确')
        continue
      }
      const address = normalizeAddress(assertion.device || assertion.address)
      if (!parseAddress(address)) {
        errors.push(path + '第 ' + (expectIndex + 1) + ' 条断言的地址无效：' + (assertion.device || assertion.address))
        continue
      }
      const atMs = Math.max(0, Math.round(finiteNumber(assertion.atMs !== undefined ? assertion.atMs : assertion.at, 0)))
      const value = isNumericDevice(address) ? finiteNumber(assertion.value, 0) : parseBool(assertion.value)
      expect.push({
        atMs,
        device: address,
        op: text(assertion.op) || '==',
        value,
        comment: text(assertion.comment || assertion.name),
      })
    }
    expect.sort((a, b) => a.atMs - b.atMs)
    project.scenarios.push({
      id,
      name: text(item.name) || id,
      description: text(item.description),
      durationMs: Math.max(1, Math.round(finiteNumber(item.durationMs, 10000))),
      events,
      expect,
    })
  }

  const rawWatch = Array.isArray(source.watch) ? source.watch : []
  for (const item of rawWatch) {
    const address = normalizeAddress(item)
    if (parseAddress(address)) uniquePush(project.watch, address)
  }

  return { project, errors, warnings }
}

function parseBool(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['true', '1', 'on', 'yes', '高', '导通'].includes(lower)) return true
    return false
  }
  return false
}

function buildCompiled(project, errors, warnings) {
  const devices = new Map()
  const addDevice = (entry) => {
    devices.set(entry.address, entry)
  }
  for (const item of project.io) {
    addDevice({
      address: item.address,
      prefix: parseAddress(item.address).prefix,
      kind: parseAddress(item.address).prefix === 'D' ? 'word' : 'bool',
      direction: item.direction,
      name: item.name,
      comment: item.comment,
      initial: item.initial,
      declared: 'io',
    })
  }
  for (const item of project.tags) {
    addDevice({
      address: item.address,
      prefix: parseAddress(item.address).prefix,
      kind: item.kind,
      direction: 'internal',
      name: item.name,
      comment: item.comment,
      initial: item.initial,
      presetMs: item.presetMs,
      preset: item.preset,
      declared: 'tag',
    })
  }

  const referenced = new Set()
  const written = new Map()
  const timerModes = new Map()
  const timerDriven = new Set()
  const counterDriven = new Set()
  const counterResets = new Map()

  const touch = (address, path) => {
    referenced.add(address)
    if (devices.has(address)) return devices.get(address)
    const parsed = parseAddress(address)
    if (!parsed) {
      errors.push(path + '的地址无效：' + address)
      return null
    }
    const kind = kindOfPrefix(parsed.prefix)
    if (kind === 'timer' || kind === 'counter') {
      // 定时器/计数器的预设可能来自后面的输出块；先建占位，
      // 最终在 buildCompiled 末尾检查是否仍然缺少预设。
      const placeholder = {
        address,
        prefix: parsed.prefix,
        kind,
        direction: 'internal',
        name: address,
        comment: '',
        initial: 0,
        presetMs: undefined,
        preset: undefined,
        declared: 'inferred',
      }
      addDevice(placeholder)
      warnings.push(address + ' 未显式声明，已先按' + (kind === 'timer' ? '定时器' : '计数器') + '占位；请确认已配置对应的定时器或计数器输出')
      return placeholder
    }
    warnings.push(address + ' 未显式声明，已按 ' + (kind === 'word' ? '字软元件' : '位软元件') + ' 推断（建议补充到 IO 清单或内部软元件清单）')
    const entry = {
      address,
      prefix: parsed.prefix,
      kind,
      direction: parsed.prefix === 'X' ? 'input' : parsed.prefix === 'Y' ? 'output' : 'internal',
      name: address,
      comment: '',
      initial: kind === 'word' ? 0 : false,
      declared: 'inferred',
    }
    addDevice(entry)
    return entry
  }

  const visitCondition = (node, path) => {
    if (!node) return
    if (node.type === 'contact') {
      touch(node.device, path)
      return
    }
    if (node.type === 'compare') {
      touch(node.left, path)
      if (node.rightKind === 'device') touch(node.right, path)
      return
    }
    if (node.items) node.items.forEach((item, index) => visitCondition(item, path + '第 ' + (index + 1) + ' 项'))
  }

  const outputPrefixes = {
    coil: OUTPUT_BOOL_PREFIXES,
    set: OUTPUT_BOOL_PREFIXES,
    reset: OUTPUT_BOOL_PREFIXES,
    ton: new Set(['T']),
    tof: new Set(['T']),
    ctu: new Set(['C']),
    move: new Set(['D']),
    add: new Set(['D']),
    sub: new Set(['D']),
  }

  for (let rungIndex = 0; rungIndex < project.rungs.length; rungIndex += 1) {
    const rung = project.rungs[rungIndex]
    visitCondition(rung.condition, '第 ' + (rungIndex + 1) + ' 条梯形图支路的条件')
    for (let outputIndex = 0; outputIndex < rung.outputs.length; outputIndex += 1) {
      const output = rung.outputs[outputIndex]
      const path = '第 ' + (rungIndex + 1) + ' 条梯形图支路第 ' + (outputIndex + 1) + ' 个输出'
      const parsed = parseAddress(output.device)
      const allowed = outputPrefixes[output.type]
      if (!parsed || !allowed.has(parsed.prefix)) {
        errors.push(path + '的' + (OUTPUT_NAMES[output.type] || output.type) + '不能驱动 ' + output.device
          + '；该输出只能作用于 ' + Array.from(allowed).map((prefix) => PREFIX_NAMES[prefix] || prefix).join('、'))
        continue
      }
      // 定时器/计数器允许由输出块本身定义（preset 在输出块上），
      // 先建条目，避免被 touch() 当成未声明软元件拒绝。
      if ((output.type === 'ton' || output.type === 'tof') && !devices.has(output.device)) {
        addDevice({
          address: output.device,
          prefix: 'T',
          kind: 'timer',
          direction: 'internal',
          name: output.device,
          comment: '',
          initial: 0,
          presetMs: output.presetMs,
          declared: 'output',
        })
      }
      if (output.type === 'ctu' && !devices.has(output.device)) {
        addDevice({
          address: output.device,
          prefix: 'C',
          kind: 'counter',
          direction: 'internal',
          name: output.device,
          comment: '',
          initial: 0,
          preset: output.preset,
          declared: 'output',
        })
      }
      const entry = touch(output.device, path)
      if (entry && entry.kind === 'word' && output.type !== 'move' && output.type !== 'add' && output.type !== 'sub') {
        errors.push(path + '需要位软元件，' + output.device + ' 是字软元件')
      }
      if (output.type === 'ton' || output.type === 'tof') {
        const mode = output.type.toUpperCase()
        const previous = timerModes.get(output.device)
        if (previous && previous !== mode) {
          errors.push(output.device + ' 同时被' + (TIMER_MODE_NAMES[previous] || previous)
            + '与' + (TIMER_MODE_NAMES[mode] || mode) + '驱动，仿真无法同时满足')
        }
        timerModes.set(output.device, mode)
        timerDriven.add(output.device)
        if (entry) {
          if (entry.presetMs === undefined) entry.presetMs = output.presetMs
          else if (entry.presetMs !== output.presetMs) warnings.push(output.device + ' 的预设时间在内部软元件清单（' + entry.presetMs + ' 毫秒）与输出设置（' + output.presetMs + ' 毫秒）不一致，以输出设置为准')
          entry.presetMs = output.presetMs
        }
      }
      if (output.type === 'ctu') {
        counterDriven.add(output.device)
        if (entry) {
          if (entry.preset === undefined) entry.preset = output.preset
          else if (entry.preset !== output.preset) warnings.push(output.device + ' 的预设值在内部软元件清单（' + entry.preset + '）与输出设置（' + output.preset + '）不一致，以输出设置为准')
          entry.preset = output.preset
        }
        if (output.reset) {
          visitCondition(output.reset, path + '的复位条件')
          counterResets.set(output.device, true)
        }
      }
      if (output.value && output.value.kind === 'device') {
        const valueEntry = touch(output.value.value, path + '的写入值')
        if (valueEntry && valueEntry.kind !== 'word') errors.push(path + '的写入值 ' + output.value.value + ' 必须是数据寄存器')
      }
      const previous = written.get(output.device)
      const latching = output.type === 'set' || output.type === 'reset'
      if (previous) {
        // SET/RESET 成对出现是正常的锁存写法；只有和普通线圈混用
        // 或两个普通线圈同时驱动时才提示覆盖风险。
        if (!(previous.latching && latching)) {
          warnings.push(output.device + ' 被多个输出驱动（支路 ' + previous.rung + ' 与支路 ' + rung.id + '），后执行的写入会覆盖前一个')
        }
      } else {
        written.set(output.device, { rung: rung.id, latching })
      }
    }
  }

  for (let scenarioIndex = 0; scenarioIndex < project.scenarios.length; scenarioIndex += 1) {
    const scenario = project.scenarios[scenarioIndex]
    const scenarioLabel = '第 ' + (scenarioIndex + 1) + ' 个场景'
    for (const event of scenario.events) {
      const entry = touch(event.device, scenarioLabel + '的事件')
      if (entry && entry.kind === 'word' && typeof event.value !== 'number') errors.push(event.device + ' 是数据寄存器，事件值必须是数字')
      if (entry && (entry.kind === 'timer' || entry.kind === 'counter')) errors.push(event.device + ' 是定时器或计数器，场景事件只能写入 X、Y、M、D')
    }
    for (const assertion of scenario.expect) {
      touch(assertion.device, scenarioLabel + '的断言')
      if (isNumericDevice(assertion.device)) {
        if (!['==', '!=', '<>', '>', '>=', '<', '<='].includes(assertion.op)) errors.push(assertion.device + ' 的比较方式无效：' + assertion.op)
      } else if (assertion.op !== '==' && assertion.op !== '!=' && assertion.op !== '<>') {
        errors.push(assertion.device + ' 是开关量，断言只能判断相等或不相等')
      }
    }
  }

  if (project.watch.length === 0) {
    for (const entry of devices.values()) {
      if (entry.kind === 'bool' && (entry.prefix === 'X' || entry.prefix === 'Y')) uniquePush(project.watch, entry.address)
    }
    for (const entry of devices.values()) {
      if (project.watch.length >= MAX_WATCH) break
      if (entry.kind === 'bool' && (entry.prefix === 'M' || entry.prefix === 'T' || entry.prefix === 'C')) uniquePush(project.watch, entry.address)
    }
  } else {
    project.watch = project.watch.filter((address) => devices.has(address)).slice(0, MAX_WATCH)
  }

  const timerDevices = []
  const counterDevices = []
  for (const entry of devices.values()) {
    if (entry.kind === 'timer') {
      if (entry.presetMs === undefined) {
        errors.push(entry.address + ' 是定时器但缺少预设时间；请补充内部软元件或定时器输出')
      }
      if (!timerDriven.has(entry.address)) warnings.push(entry.address + ' 没有定时器输出驱动，相关触点会一直保持断开')
      timerDevices.push(entry.address)
    }
    if (entry.kind === 'counter') {
      if (entry.preset === undefined) {
        errors.push(entry.address + ' 是计数器但缺少预设值；请补充内部软元件或计数器输出')
      }
      if (!counterDriven.has(entry.address)) warnings.push(entry.address + ' 没有计数器输出驱动，相关触点会一直保持断开')
      counterDevices.push(entry.address)
    }
  }
  // 把推断/输出块定义的软元件写回项目，避免下一次打开时重复推断，
  // 也让 .plc 文件本身包含完整的 IO 与软元件清单。
  const declaredAddresses = new Set(project.io.map((item) => item.address).concat(project.tags.map((item) => item.address)))
  for (const entry of devices.values()) {
    if (declaredAddresses.has(entry.address)) continue
    if (entry.declared !== 'inferred' && entry.declared !== 'output') continue
    if (entry.prefix === 'X' || entry.prefix === 'Y') {
      project.io.push({
        address: entry.address,
        name: entry.name,
        comment: entry.comment || '自动补全',
        direction: entry.direction,
        type: 'bool',
        activeLow: false,
        initial: entry.initial === true,
      })
      entry.declared = 'io'
    } else {
      project.tags.push({
        address: entry.address,
        name: entry.name,
        comment: entry.comment || '自动补全',
        kind: entry.kind,
        initial: entry.initial,
        presetMs: entry.presetMs,
        preset: entry.preset,
      })
      entry.declared = 'tag'
    }
    declaredAddresses.add(entry.address)
  }

  if (project.rungs.length > 0) {
    const hasSafety = project.io.some((item) => /急停|安全|光栅|门|互锁|联锁|estop|e-stop|safety|guard/i.test(item.name + ' ' + item.comment))
    if (!hasSafety) warnings.push('未发现急停/安全门/光栅类输入；交付前请确认安全回路由独立硬件或安全 PLC 实现，不能只靠本程序')
    if (!project.io.some((item) => item.address.startsWith('X'))) warnings.push('没有声明任何 X 输入，仿真只能手动置位软元件')
  }

  const stats = {
    io: project.io.length,
    tags: project.tags.length,
    devices: devices.size,
    rungs: project.rungs.length,
    outputs: project.rungs.reduce((sum, rung) => sum + rung.outputs.length, 0),
    timers: timerDevices.length,
    counters: counterDevices.length,
    scenarios: project.scenarios.length,
    assertions: project.scenarios.reduce((sum, scenario) => sum + scenario.expect.length, 0),
    watch: project.watch.length,
  }

  return {
    project,
    devices,
    timerModes,
    counterResets,
    stats,
    errors,
    warnings,
  }
}

function analyzeProject(raw) {
  const { project, errors, warnings } = normalizeProject(raw)
  const compiled = buildCompiled(project, errors, warnings)
  return {
    ok: compiled.errors.length === 0,
    compiled,
    project: compiled.project,
    errors: compiled.errors.slice(),
    warnings: compiled.warnings.slice(),
    stats: compiled.stats,
  }
}

function ensureDevice(runtime, address) {
  return runtime.devices.get(address) || null
}

function readBool(runtime, address) {
  const entry = ensureDevice(runtime, address)
  if (!entry) return false
  if (entry.kind === 'bool') return runtime.bools[address] === true
  if (entry.kind === 'timer') return runtime.timers[address] ? runtime.timers[address].q === true : false
  if (entry.kind === 'counter') return runtime.counters[address] ? runtime.counters[address].q === true : false
  return false
}

function readWord(runtime, address) {
  const entry = ensureDevice(runtime, address)
  if (!entry || entry.kind !== 'word') return 0
  return runtime.words[address] || 0
}

function readNumber(runtime, address) {
  const entry = ensureDevice(runtime, address)
  if (!entry) return 0
  if (entry.kind === 'word') return runtime.words[address] || 0
  if (entry.kind === 'timer') return runtime.timers[address] ? runtime.timers[address].elapsedMs : 0
  if (entry.kind === 'counter') return runtime.counters[address] ? runtime.counters[address].value : 0
  return readBool(runtime, address) ? 1 : 0
}

function readScalar(runtime, scalar) {
  if (!scalar) return 0
  return scalar.kind === 'device' ? readWord(runtime, scalar.value) : finiteNumber(scalar.value, 0)
}

function evaluateCondition(node, runtime) {
  if (!node) return true
  switch (node.type) {
    case 'contact': {
      const value = readBool(runtime, node.device)
      return node.mode === 'NC' ? !value : value
    }
    case 'compare': {
      const left = readNumber(runtime, node.left)
      const right = node.rightKind === 'device' ? readNumber(runtime, node.right) : node.right
      switch (node.op) {
        case '=':
        case '==': return left === right
        case '!=':
        case '<>': return left !== right
        case '>': return left > right
        case '>=': return left >= right
        case '<': return left < right
        case '<=': return left <= right
        default: return false
      }
    }
    case 'and': return node.items.every((item) => evaluateCondition(item, runtime))
    case 'or': return node.items.some((item) => evaluateCondition(item, runtime))
    case 'always': return true
    case 'never': return false
    default: return false
  }
}

function writeBool(runtime, address, value) {
  const entry = ensureDevice(runtime, address)
  if (!entry || entry.kind !== 'bool') return
  if (entry.prefix !== 'Y' && entry.prefix !== 'M') return
  runtime.bools[address] = value === true
}

function executeOutput(runtime, output, condition) {
  switch (output.type) {
    case 'coil':
      writeBool(runtime, output.device, condition)
      return
    case 'set':
      if (condition) writeBool(runtime, output.device, true)
      return
    case 'reset':
      if (condition) writeBool(runtime, output.device, false)
      return
    case 'ton': {
      const timer = runtime.timers[output.device]
      if (!timer) return
      if (condition) {
        timer.elapsedMs = Math.min(timer.presetMs, timer.elapsedMs + runtime.scanMs)
        timer.q = timer.elapsedMs >= timer.presetMs
      } else {
        timer.elapsedMs = 0
        timer.q = false
      }
      return
    }
    case 'tof': {
      const timer = runtime.timers[output.device]
      if (!timer) return
      if (condition) {
        timer.elapsedMs = 0
        timer.q = true
      } else if (timer.q) {
        timer.elapsedMs = Math.min(timer.presetMs, timer.elapsedMs + runtime.scanMs)
        if (timer.elapsedMs >= timer.presetMs) timer.q = false
      }
      return
    }
    case 'ctu': {
      const counter = runtime.counters[output.device]
      if (!counter) return
      const reset = output.reset ? evaluateCondition(output.reset, runtime) : false
      if (reset) {
        counter.value = 0
        counter.q = false
        counter.prev = condition
        return
      }
      if (condition && !counter.prev) counter.value += 1
      counter.q = counter.value >= counter.preset
      counter.prev = condition
      return
    }
    case 'move':
      if (condition) runtime.words[output.device] = readScalar(runtime, output.value)
      return
    case 'add':
      if (condition) runtime.words[output.device] = readWord(runtime, output.device) + readScalar(runtime, output.value)
      return
    case 'sub':
      if (condition) runtime.words[output.device] = readWord(runtime, output.device) - readScalar(runtime, output.value)
      return
    default:
      return
  }
}

function createRuntime(raw) {
  const analysis = analyzeProject(raw)
  if (!analysis.ok) throw new PlcProjectError(analysis.errors, analysis.warnings)
  const compiled = analysis.compiled
  const runtime = {
    project: compiled.project,
    devices: compiled.devices,
    rungs: compiled.project.rungs,
    scenarios: compiled.project.scenarios,
    watch: compiled.project.watch.slice(),
    timerModes: compiled.timerModes,
    warnings: analysis.warnings.slice(),
    scanMs: compiled.project.scanMs,
    scan: 0,
    timeMs: 0,
    bools: {},
    words: {},
    timers: {},
    counters: {},
  }
  for (const entry of compiled.devices.values()) {
    if (entry.kind === 'bool') runtime.bools[entry.address] = entry.initial === true
    else if (entry.kind === 'word') runtime.words[entry.address] = finiteNumber(entry.initial, 0)
    else if (entry.kind === 'timer') runtime.timers[entry.address] = { elapsedMs: 0, q: false, presetMs: finiteNumber(entry.presetMs, 0) }
    else if (entry.kind === 'counter') runtime.counters[entry.address] = { value: 0, q: false, prev: false, preset: finiteNumber(entry.preset, 1) }
  }
  return runtime
}

function snapshotRuntime(runtime) {
  const bools = {}
  const words = {}
  const timers = {}
  const counters = {}
  for (const entry of runtime.devices.values()) {
    if (entry.kind === 'bool') bools[entry.address] = runtime.bools[entry.address] === true
    else if (entry.kind === 'word') words[entry.address] = runtime.words[entry.address] || 0
    else if (entry.kind === 'timer') {
      const timer = runtime.timers[entry.address]
      timers[entry.address] = { q: timer.q, elapsedMs: timer.elapsedMs, presetMs: timer.presetMs }
    } else if (entry.kind === 'counter') {
      const counter = runtime.counters[entry.address]
      counters[entry.address] = { q: counter.q, value: counter.value, preset: counter.preset }
    }
  }
  return {
    timeMs: runtime.timeMs,
    scan: runtime.scan,
    scanMs: runtime.scanMs,
    bools,
    words,
    timers,
    counters,
    inputs: Object.fromEntries(Array.from(runtime.devices.values()).filter((entry) => entry.prefix === 'X').map((entry) => [entry.address, bools[entry.address]])),
    outputs: Object.fromEntries(Array.from(runtime.devices.values()).filter((entry) => entry.prefix === 'Y').map((entry) => [entry.address, bools[entry.address]])),
  }
}

function stepRuntime(runtime) {
  for (const rung of runtime.rungs) {
    const condition = evaluateCondition(rung.condition, runtime)
    for (const output of rung.outputs) executeOutput(runtime, output, condition)
  }
  runtime.scan += 1
  runtime.timeMs = runtime.scan * runtime.scanMs
  return snapshotRuntime(runtime)
}

function applyEvent(runtime, event) {
  const entry = runtime.devices.get(event.device)
  if (!entry) return
  if (entry.kind === 'bool') runtime.bools[event.device] = event.value === true
  else if (entry.kind === 'word') runtime.words[event.device] = finiteNumber(event.value, 0)
}

function compareExpectation(actual, op, expected) {
  switch (op) {
    case '=':
    case '==': return actual === expected
    case '!=':
    case '<>': return actual !== expected
    case '>': return actual > expected
    case '>=': return actual >= expected
    case '<': return actual < expected
    case '<=': return actual <= expected
    default: return false
  }
}

function evaluateAssertion(assertion, runtime) {
  const entry = runtime.devices.get(assertion.device)
  if (!entry) return { pass: false, actual: null }
  if (isNumericDevice(assertion.device)) {
    const actual = readNumber(runtime, assertion.device)
    return { pass: compareExpectation(actual, assertion.op, assertion.value), actual }
  }
  const actual = readBool(runtime, assertion.device)
  const expected = assertion.op === '<>' || assertion.op === '!=' ? !assertion.value : assertion.value
  return { pass: actual === expected, actual }
}

function cloneTransitions(transitions) {
  return Object.fromEntries(Object.entries(transitions).map(([key, value]) => [key, value.map((item) => ({ ...item }))]))
}

/**
 * 运行一个场景或一段自由仿真。事件按 atMs 在对应扫描开始前写入，
 * 断言在扫描结束后结算，返回可直接序列化的结果。
 */
function runSimulation(raw, options = {}) {
  const runtime = createRuntime(raw)
  const scenario = options.scenario || runtime.scenarios.find((item) => item.id === options.scenarioId) || null
  const durationMs = clamp(Math.round(finiteNumber(options.durationMs, scenario ? scenario.durationMs : 10000)), runtime.scanMs, MAX_SIM_MS)
  const sampleMs = clamp(Math.round(finiteNumber(options.sampleMs, 50)), runtime.scanMs, 1000)
  const events = (Array.isArray(options.events) ? options.events : scenario ? scenario.events : []).slice().sort((a, b) => a.atMs - b.atMs)
  const expectations = (Array.isArray(options.expect) ? options.expect : scenario ? scenario.expect : []).slice().sort((a, b) => a.atMs - b.atMs)
  const assertionResults = expectations.map((assertion) => ({
    ...assertion,
    status: 'pending',
    actual: null,
  }))
  const transitions = {}
  for (const address of runtime.watch) {
    const entry = runtime.devices.get(address)
    if (!entry || entry.kind === 'word') continue
    transitions[address] = [{ t: 0, v: readBool(runtime, address) }]
  }
  let eventIndex = 0
  let nextSample = 0
  const samples = []
  while (runtime.timeMs < durationMs && runtime.scan < MAX_CYCLES) {
    while (eventIndex < events.length && events[eventIndex].atMs <= runtime.timeMs) {
      applyEvent(runtime, events[eventIndex])
      eventIndex += 1
    }
    stepRuntime(runtime)
    for (let index = 0; index < assertionResults.length; index += 1) {
      const result = assertionResults[index]
      if (result.status !== 'pending' || result.atMs > runtime.timeMs) continue
      const evaluated = evaluateAssertion(result, runtime)
      result.actual = evaluated.actual
      result.status = evaluated.pass ? 'pass' : 'fail'
      result.evaluatedAtMs = runtime.timeMs
    }
    for (const [address, list] of Object.entries(transitions)) {
      const value = readBool(runtime, address)
      if (list[list.length - 1].v !== value) {
        if (list.length < 1200) list.push({ t: runtime.timeMs, v: value })
      }
    }
    if (runtime.timeMs >= nextSample) {
      const sample = { t: runtime.timeMs, bools: {}, words: {} }
      for (const address of runtime.watch) {
        const entry = runtime.devices.get(address)
        if (!entry) continue
        if (entry.kind === 'word') sample.words[address] = readWord(runtime, address)
        else sample.bools[address] = readBool(runtime, address)
      }
      samples.push(sample)
      nextSample += sampleMs
    }
  }
  for (const result of assertionResults) {
    if (result.status === 'pending') {
      result.status = 'missed'
      result.actual = isNumericDevice(result.device) ? readNumber(runtime, result.device) : readBool(runtime, result.device)
      result.evaluatedAtMs = runtime.timeMs
    }
  }
  const failed = assertionResults.filter((item) => item.status !== 'pass').length
  return {
    ok: failed === 0,
    name: runtime.project.name,
    controller: runtime.project.controller,
    scanMs: runtime.scanMs,
    durationMs,
    cycles: runtime.scan,
    scenario: scenario ? { id: scenario.id, name: scenario.name } : null,
    events: events.length,
    assertions: assertionResults,
    failed,
    summary: snapshotRuntime(runtime),
    transitions: cloneTransitions(transitions),
    samples,
    warnings: runtime.warnings,
  }
}

function listProjectsInText(value) {
  if (typeof value !== 'string') return []
  return Array.from(value.matchAll(/[\w\u4e00-\u9fa5./\\-]+\.plc/gi)).map((match) => match[0])
}

module.exports = {
  SCHEMA,
  DEFAULT_SCAN_MS,
  MIN_SCAN_MS,
  MAX_SCAN_MS,
  MAX_SIM_MS,
  ADDRESS_PATTERN,
  PlcProjectError,
  parseAddress,
  normalizeAddress,
  kindOfPrefix,
  isBoolDevice,
  isWordDevice,
  isNumericDevice,
  describeCondition,
  describeOutput,
  normalizeProject,
  analyzeProject,
  createRuntime,
  stepRuntime,
  runSimulation,
  snapshotRuntime,
  evaluateCondition,
  evaluateAssertion,
  readBool,
  readWord,
  readNumber,
  applyEvent,
  listProjectsInText,
}
