/**
 * 电路仿真：把 PlanB 生成的 circuit.json 转成 SPICE 网表，调用 ngspice 做工作点 / 瞬态 / AC / DC 扫描，
 * 解析 ASCII raw 波形供页面预览。
 *
 * 只支持无源器件与二极管/LED；芯片、连接器、按键等没有 SPICE 模型的器件会被列出并跳过。
 * 激励源由调用方指定（正/负端可以是 "U1.VIN" 或节点名），不替用户臆造电源。
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN_ROOT = path.join(here, '..')
const MAX_POINTS = 4000
const RUN_TIMEOUT_MS = 120000

const SI_SUFFIX = {
  f: 1e-15, p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3,
  k: 1e3, K: 1e3, meg: 1e6, M: 1e6, g: 1e9, G: 1e9,
}

function round(value, digits = 6) {
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

/** 把 "10k" / "1uF" / "4.7kΩ" 这类显示值转成 SI 数值。 */
export function parseSiValue(raw) {
  const text = String(raw === undefined || raw === null ? '' : raw).replace(/\s+/g, '').replace(/Ω|ohm/gi, '')
  if (!text) return null
  const match = text.match(/^([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)(meg|[fpnumµkKMG])?/i)
  if (!match) return null
  const number = Number(match[1])
  if (!Number.isFinite(number)) return null
  const suffix = match[2] ? String(match[2]).toLowerCase() : ''
  const factor = suffix ? (SI_SUFFIX[match[2]] ?? SI_SUFFIX[suffix] ?? 1) : 1
  return number * factor
}

function formatNumber(value) {
  if (!Number.isFinite(Number(value))) return '0'
  const number = Number(value)
  if (number === 0) return '0'
  return Number(number.toPrecision(6)).toString()
}

function unionFind() {
  const parent = new Map()
  const find = (key) => {
    if (!parent.has(key)) parent.set(key, key)
    let root = key
    while (parent.get(root) !== root) root = parent.get(root)
    let current = key
    while (parent.get(current) !== root) { const next = parent.get(current); parent.set(current, root); current = next }
    return root
  }
  const union = (a, b) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent.set(ra, rb) }
  return { find, union }
}

/** 从 circuit-json 提取器件、端口、网络。 */
export function analyzeCircuit(circuit) {
  const elements = Array.isArray(circuit) ? circuit : []
  const components = elements.filter((element) => element && element.type === 'source_component')
  const ports = elements.filter((element) => element && element.type === 'source_port').map((port) => ({ ...port }))
  const traces = elements.filter((element) => element && element.type === 'source_trace')
  const componentById = new Map(components.map((component) => [component.source_component_id, component]))
  const portById = new Map(ports.map((port) => [port.source_port_id, port]))
  const { find, union } = unionFind()
  for (const port of ports) find(port.subcircuit_connectivity_map_key || port.source_port_id)
  for (const trace of traces) {
    const ids = Array.isArray(trace.connected_source_port_ids) ? trace.connected_source_port_ids : []
    for (let i = 1; i < ids.length; i += 1) {
      const a = portById.get(ids[0])
      const b = portById.get(ids[i])
      if (!a || !b) continue
      union(a.subcircuit_connectivity_map_key || a.source_port_id, b.subcircuit_connectivity_map_key || b.source_port_id)
    }
  }
  const groups = new Map()
  for (const port of ports) {
    const key = find(port.subcircuit_connectivity_map_key || port.source_port_id)
    port.groupKey = key
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(port)
  }
  const pinIndex = new Map()
  for (const port of ports) {
    const component = componentById.get(port.source_component_id)
    if (!component) continue
    if (!pinIndex.has(component.name)) pinIndex.set(component.name, [])
    pinIndex.get(component.name).push(port)
  }
  for (const list of pinIndex.values()) list.sort((a, b) => Number(a.pin_number) - Number(b.pin_number))
  return { elements, components, ports, traces, componentById, portById, groups, pinIndex }
}

function portLabel(port) {
  return (port && port.__componentName ? port.__componentName + '.' : '') + (port && port.name ? port.name : 'pin')
}

function attachComponentNames(analysis) {
  for (const ports of analysis.groups.values()) {
    for (const port of ports) {
      const component = analysis.componentById.get(port.source_component_id)
      port.__componentName = component ? component.name : ''
    }
  }
}

/** 把 "U1.VIN" / "U1.1" / "R1.pin2" 解析成端口。 */
function resolvePortOfTerminal(analysis, terminal) {
  const text = String(terminal || '').trim()
  if (!text) return null
  const dot = text.lastIndexOf('.')
  if (dot <= 0) return null
  const ref = text.slice(0, dot).trim()
  const pin = text.slice(dot + 1).trim()
  const ports = analysis.pinIndex.get(ref) || []
  if (!ports.length) return null
  const exact = ports.find((port) => String(port.name) === pin)
  if (exact) return exact
  const byNumber = ports.find((port) => String(port.pin_number) === pin)
  if (byNumber) return byNumber
  const upper = pin.toLowerCase()
  return ports.find((port) => (Array.isArray(port.port_hints) ? port.port_hints : []).some((hint) => String(hint).toLowerCase() === upper)) || null
}

function chooseGround(analysis, sources) {
  for (const ports of analysis.groups.values()) {
    const matched = ports.some((port) => {
      const hints = Array.isArray(port.port_hints) ? port.port_hints.join(' ') : ''
      return /gnd|vss|ground/i.test(String(port.name || '') + ' ' + hints)
    })
    if (matched) return portKey(ports[0])
  }
  for (const source of sources || []) {
    const port = resolvePortOfTerminal(analysis, source && source.negative)
    if (port) return portKey(port)
  }
  return null
}

function portKey(port) {
  return port.groupKey
}

function buildNodeMap(analysis, groundKey) {
  const nodeByGroup = new Map()
  const nodes = []
  if (groundKey) {
    nodeByGroup.set(groundKey, '0')
    nodes.push({ node: '0', ground: true, ports: (analysis.groups.get(groundKey) || []).map(portLabel) })
  }
  const keys = [...analysis.groups.keys()].filter((key) => key !== groundKey)
  keys.sort((a, b) => {
    const firstA = (analysis.groups.get(a) || [])[0]
    const firstB = (analysis.groups.get(b) || [])[0]
    return String(firstA && firstA.source_port_id).localeCompare(String(firstB && firstB.source_port_id))
  })
  let index = 1
  for (const key of keys) {
    const node = 'N' + index
    index += 1
    nodeByGroup.set(key, node)
    nodes.push({ node, ground: false, ports: (analysis.groups.get(key) || []).map(portLabel) })
  }
  return { nodeByGroup, nodes }
}

function componentNodes(analysis, nodeByGroup, component) {
  const result = []
  for (const port of analysis.pinIndex.get(component.name) || []) {
    const node = nodeByGroup.get(portKey(port))
    if (node) result.push({ port, node })
  }
  return result
}

function valueOf(component, key) {
  const value = Number(component[key])
  if (Number.isFinite(value) && value > 0) return value
  const display = component.display_resistance || component.display_capacitance || component.display_inductance
  const parsed = parseSiValue(display)
  return parsed && parsed > 0 ? parsed : null
}

const MODEL_EXTENSIONS = ['.lib', '.mod', '.cir', '.sp', '.subckt', '.inc', '.txt']
const MODEL_DIR = 'models'

/** 模型库目录与索引：sim/models/ 下放 .lib/.subckt 文件，sim/models.json 记录子电路与绑定。 */
function modelRoot(projectDir) {
  return path.join(projectDir, 'sim', MODEL_DIR)
}

function modelIndexPath(projectDir) {
  return path.join(projectDir, 'sim', 'models.json')
}

export function sanitizeModelName(name) {
  const base = path.basename(String(name || '')).replace(/[^\w.\-]+/g, '_')
  const extension = path.extname(base).toLowerCase()
  const safe = MODEL_EXTENSIONS.includes(extension) ? base : base + '.lib'
  return safe || 'model.lib'
}

/** 解析 SPICE 里的 .subckt 定义（支持 + 续行）。 */
export function parseSubckts(text) {
  const source = String(text || '').replace(/\r\n?/g, '\n').replace(/\n\s*\+/g, ' ')
  const result = []
  const regex = /^\s*\.subckt\s+([^\s]+)\s*([^\n]*)$/gim
  let match
  while ((match = regex.exec(source))) {
    const pins = []
    for (const token of String(match[2] || '').trim().split(/\s+/)) {
      if (!token || /^(?:params?:?|[;$])/i.test(token) || token.includes('=')) break
      pins.push(token)
    }
    result.push({ name: match[1], pins })
  }
  return result
}

export function loadModelStore(projectDir) {
  const root = modelRoot(projectDir)
  const indexPath = modelIndexPath(projectDir)
  const store = { models: [], bindings: {} }
  if (fs.existsSync(indexPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
      if (Array.isArray(parsed.models)) store.models = parsed.models
      if (parsed.bindings && typeof parsed.bindings === 'object') store.bindings = parsed.bindings
    } catch (error) { /* 索引损坏时按文件重新扫描 */ }
  }
  const known = new Set(store.models.map((model) => model.file))
  if (fs.existsSync(root)) {
    for (const name of fs.readdirSync(root)) {
      const file = path.join(root, name)
      try {
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) continue
        if (!known.has(name)) {
          const subckts = parseSubckts(fs.readFileSync(file, 'utf8'))
          store.models.push({ file: name, subckts })
        }
      } catch (error) { /* 跳过不可读文件 */ }
    }
  }
  return store
}

/** 导入模型文件；同名覆盖，返回最新的模型库。 */
export function importModelFile(projectDir, filename, content) {
  const text = String(content || '')
  if (!text.trim()) throw new Error('模型文件是空的。')
  if (text.length > 4 * 1024 * 1024) throw new Error('模型文件超过 4MB，拒绝导入。')
  const safeName = sanitizeModelName(filename)
  const root = modelRoot(projectDir)
  fs.mkdirSync(root, { recursive: true })
  fs.writeFileSync(path.join(root, safeName), text, 'utf8')
  const store = loadModelStore(projectDir)
  const subckts = parseSubckts(text)
  store.models = store.models.filter((model) => model.file !== safeName)
  store.models.push({ file: safeName, subckts, importedAt: new Date().toISOString() })
  store.models.sort((a, b) => String(a.file).localeCompare(String(b.file)))
  saveModelStore(projectDir, store)
  return { store, imported: { file: safeName, subckts } }
}

export function deleteModelFile(projectDir, filename) {
  const safeName = sanitizeModelName(filename)
  const target = path.join(modelRoot(projectDir), safeName)
  try { fs.rmSync(target, { force: true }) } catch (error) { /* 忽略 */ }
  const store = loadModelStore(projectDir)
  store.models = store.models.filter((model) => model.file !== safeName)
  for (const [ref, binding] of Object.entries(store.bindings)) {
    if (binding && binding.file === safeName) delete store.bindings[ref]
  }
  saveModelStore(projectDir, store)
  return store
}

function saveModelStore(projectDir, store) {
  fs.mkdirSync(path.join(projectDir, 'sim'), { recursive: true })
  const payload = { models: store.models, bindings: store.bindings || {} }
  fs.writeFileSync(modelIndexPath(projectDir), JSON.stringify(payload, null, 2) + '\n', 'utf8')
}

function subcktIndex(models) {
  const index = new Map()
  for (const model of models || []) {
    for (const subckt of model.subckts || []) {
      if (!index.has(subckt.name)) index.set(subckt.name, { name: subckt.name, pins: subckt.pins, file: model.file })
    }
  }
  return index
}

function normalizeAnalysis(options) {
  const analysis = String(options.analysis || 'op').toLowerCase()
  const params = { ...options, ...options.params, ...options[analysis] }
  const number = (value, fallback) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
  }
  if (analysis === 'tran') return { analysis, tstep: number(params.tstep, 1e-6), tstop: number(params.tstop, 1e-3), tmax: Number(params.tmax) || 0 }
  if (analysis === 'ac') return { analysis, points: Math.max(1, Math.round(number(params.points, 20))), fstart: number(params.fstart, 1), fstop: number(params.fstop, 1e6) }
  if (analysis === 'dc') return { analysis, source: String(params.source || 'V1'), start: Number(params.start) || 0, stop: Number.isFinite(Number(params.stop)) ? Number(params.stop) : 5, step: number(params.step, 0.1) }
  return { analysis: 'op' }
}

function analysisCommand(spec, sourceNames) {
  if (spec.analysis === 'tran') return 'tran ' + formatNumber(spec.tstep) + ' ' + formatNumber(spec.tstop) + (spec.tmax ? ' ' + formatNumber(spec.tmax) : '')
  if (spec.analysis === 'ac') return 'ac dec ' + spec.points + ' ' + formatNumber(spec.fstart) + ' ' + formatNumber(spec.fstop)
  if (spec.analysis === 'dc') {
    const source = sourceNames.includes(spec.source) ? spec.source : (sourceNames[0] || spec.source)
    return 'dc ' + source + ' ' + formatNumber(spec.start) + ' ' + formatNumber(spec.stop) + ' ' + formatNumber(spec.step)
  }
  return 'op'
}

/** 生成 SPICE 网表。 */
export function buildSpiceNetlist(circuit, options = {}) {
  const analysis = analyzeCircuit(circuit)
  attachComponentNames(analysis)
  const sources = Array.isArray(options.sources) ? options.sources.filter(Boolean) : []
  const groundKey = chooseGround(analysis, sources)
  const { nodeByGroup, nodes } = buildNodeMap(analysis, groundKey)
  const warnings = []
  if (!groundKey) warnings.push('未找到地网络，请使用器件引脚指定参考负端。')
  const unsupported = []
  const lines = ['* iuniva 电路仿真网表', '* 生成时间：' + new Date().toISOString()]
  const models = Array.isArray(options.models) ? options.models : []
  const bindings = options.bindings && typeof options.bindings === 'object' ? options.bindings : {}
  const subckts = subcktIndex(models)
  for (const model of models) lines.push('.include "' + MODEL_DIR + '/' + model.file + '"')
  const usedModels = new Set()
  const driven = new Set(), modeled = new Set()
  const sourceNames = []
  let sourceIndex = 0
  for (const source of sources) {
    const kind = String(source.kind || 'dc').toLowerCase()
    const name = String(source.name || 'V' + (sourceIndex + 1)).trim()
    sourceIndex += 1
    if (!/^V[A-Za-z0-9_]+$/i.test(name) || sourceNames.some((item) => item.toLowerCase() === name.toLowerCase())) {
      throw new Error('电压源名称应以 V 开头，后接字母、数字或下划线，且不能重复。')
    }
    const positive = resolveTerminalNode(analysis, nodeByGroup, source.positive)
    const negative = resolveTerminalNode(analysis, nodeByGroup, source.negative)
    if (!positive || !negative) {
      warnings.push('激励源 ' + name + ' 的端子无法解析（' + String(source.positive || '?') + ' / ' + String(source.negative || '?') + '），已跳过。')
      continue
    }
    if (positive === negative) {
      warnings.push('激励源 ' + name + ' 正负端是同一个节点，已跳过。')
      continue
    }
    if (kind === 'sine') {
      if (!Number.isFinite(source.amplitude) || !((source.frequency ?? 1000) > 0)) throw new Error('请核对正弦激励的幅值和频率。')
    } else if (kind === 'pulse') {
      const width = source.width ?? 1e-3, period = source.period ?? 2e-3
      if (!Number.isFinite(source.v2) || !(width > 0 && period > width)) throw new Error('请核对脉冲电平，脉宽应大于零且短于周期。')
    } else if (kind !== 'dc' || (!Number.isFinite(source.dc) && !(source.ac > 0))) {
      throw new Error('请指定直流电压或交流幅值。')
    }
    sourceNames.push(name)
    driven.add(positive)
    driven.add(negative)
    if (kind === 'sine') {
      lines.push(name + ' ' + positive + ' ' + negative + ' SIN(' + formatNumber(source.offset || 0) + ' ' + formatNumber(source.amplitude) + ' ' + formatNumber(source.frequency || 1000) + ' ' + formatNumber(source.delay || 0) + ' ' + formatNumber(source.theta || 0) + ' ' + formatNumber(source.phase || 0) + ')')
    } else if (kind === 'pulse') {
      lines.push(name + ' ' + positive + ' ' + negative + ' PULSE(' + formatNumber(source.v1 || 0) + ' ' + formatNumber(source.v2) + ' ' + formatNumber(source.delay || 0) + ' ' + formatNumber(source.rise || 1e-9) + ' ' + formatNumber(source.fall || 1e-9) + ' ' + formatNumber(source.width || 1e-3) + ' ' + formatNumber(source.period || 2e-3) + ')')
    } else {
      let line = name + ' ' + positive + ' ' + negative + ' DC ' + formatNumber(source.dc || 0)
      if (source.ac !== undefined && source.ac !== null && Number(source.ac) !== 0) line += ' AC ' + formatNumber(source.ac) + ' ' + formatNumber(source.phase || 0)
      lines.push(line)
    }
  }
  for (const component of analysis.components) {
    const name = String(component.name || '').trim()
    if (!name) continue
    const pins = componentNodes(analysis, nodeByGroup, component)
    const ftype = String(component.ftype || '')
    const binding = bindings[name]
    if (binding && binding.subckt && subckts.has(binding.subckt)) {
      const subckt = subckts.get(binding.subckt)
      if (pins.length !== subckt.pins.length) {
        unsupported.push({ ref: name, type: ftype, reason: '绑定 ' + subckt.name + ' 需要 ' + subckt.pins.length + ' 个引脚，器件有 ' + pins.length + ' 个' })
        continue
      }
      for (const pin of pins) modeled.add(pin.node)
      lines.push('X' + name + ' ' + pins.map((pin) => pin.node).join(' ') + ' ' + subckt.name)
      continue
    }
    if (pins.length < 2) {
      unsupported.push({ ref: name, type: ftype, reason: '引脚不足 2 个（芯片/连接器或封装缺失）' })
      continue
    }
    const first = pins[0]
    const second = pins[1]
    const elementName = (prefix) => (/^[A-Za-z]/.test(name) && name[0].toUpperCase() === prefix ? name : prefix + name)
    if (ftype === 'simple_resistor') {
      const value = valueOf(component, 'resistance')
      if (!value) { unsupported.push({ ref: name, type: ftype, reason: '缺少电阻值' }); continue }
      lines.push(elementName('R') + ' ' + first.node + ' ' + second.node + ' ' + formatNumber(value))
    } else if (ftype === 'simple_capacitor') {
      const value = valueOf(component, 'capacitance')
      if (!value) { unsupported.push({ ref: name, type: ftype, reason: '缺少电容值' }); continue }
      lines.push(elementName('C') + ' ' + first.node + ' ' + second.node + ' ' + formatNumber(value))
    } else if (ftype === 'simple_inductor') {
      const value = valueOf(component, 'inductance')
      if (!value) { unsupported.push({ ref: name, type: ftype, reason: '缺少电感值' }); continue }
      lines.push(elementName('L') + ' ' + first.node + ' ' + second.node + ' ' + formatNumber(value))
    } else if (ftype === 'simple_diode') {
      usedModels.add('DGEN')
      lines.push(elementName('D') + ' ' + first.node + ' ' + second.node + ' DGEN')
    } else if (ftype === 'simple_led') {
      usedModels.add('DLED')
      lines.push(elementName('D') + ' ' + first.node + ' ' + second.node + ' DLED')
    } else if (ftype === 'simple_fuse') {
      warnings.push(name + ' 保险丝按 10 mΩ 固定电阻估算，未模拟熔断。')
      lines.push(elementName('R') + ' ' + first.node + ' ' + second.node + ' 0.01')
    } else {
      unsupported.push({ ref: name, type: ftype, reason: '没有可用的仿真模型（需要芯片厂商提供的模型）' })
      continue
    }
    modeled.add(first.node)
    modeled.add(second.node)
  }
  if (usedModels.size) warnings.push('二极管和 LED 使用通用模型，正向压降和动态特性需核对厂商参数。')
  const unloaded = [...driven].filter((node) => !modeled.has(node))
  if (usedModels.has('DGEN')) lines.push('.model DGEN D(Is=1e-14 N=1)')
  if (usedModels.has('DLED')) lines.push('.model DLED D(Is=1e-20 N=1.8 Cj=1p)')
  const analysisSpec = normalizeAnalysis(options)
  const dynamicSource = sources.some((source) => ['sine', 'pulse'].includes(String((source && source.kind) || 'dc').toLowerCase()))
  if (analysisSpec.analysis === 'tran' && sources.length > 0 && !dynamicSource) {
    warnings.push('瞬态分析里只有直流源，波形会是恒定值；需要变化请改用正弦/脉冲源，或改用交流/直流扫描。')
  }
  lines.push('', '.control', 'set filetype=ascii', analysisCommand(analysisSpec, sourceNames), 'write sim-result.raw all', 'quit', '.endc', '.end')
  return { netlist: lines.join('\n') + '\n', unsupported, warnings, nodes, analysisSpec, sourceNames, unloaded }
}

function resolveTerminalNode(analysis, nodeByGroup, terminal) {
  const text = String(terminal || '').trim()
  if (!text) return null
  if (/^0$|^gnd$/i.test(text)) return [...nodeByGroup.values()].includes('0') ? '0' : null
  for (const node of nodeByGroup.values()) if (node === text) return node
  const port = resolvePortOfTerminal(analysis, text)
  if (!port) return null
  return nodeByGroup.get(portKey(port)) || null
}

function ngspiceCandidates() {
  const candidates = []
  if (process.env.PLANB_NGSPICE) candidates.push(process.env.PLANB_NGSPICE)
  const platform = process.platform === 'darwin' ? 'darwin' : process.platform === 'win32' ? 'win32' : 'linux'
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
  const exe = process.platform === 'win32' ? 'ngspice.exe' : 'ngspice'
  candidates.push(path.join(PLUGIN_ROOT, 'native', 'ngspice', platform + '-' + arch, exe))
  candidates.push(path.join(PLUGIN_ROOT, 'native', 'ngspice', platform + '-' + arch, 'ngspice'))
  candidates.push('/opt/homebrew/bin/ngspice')
  candidates.push('/usr/local/bin/ngspice')
  candidates.push('/usr/bin/ngspice')
  return candidates
}

/** 找到可用的 ngspice 可执行文件。 */
export function findNgspice() {
  for (const candidate of ngspiceCandidates()) {
    try { if (candidate && fs.existsSync(candidate)) return candidate } catch (error) { /* 下一个候选 */ }
  }
  const which = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ngspice'], { encoding: 'utf8' })
  const first = String(which.stdout || '').split('\n').map((line) => line.trim()).filter(Boolean)[0]
  return first || null
}

export function ngspiceInfo() {
  const binary = findNgspice()
  if (!binary) return { available: false, binary: null, version: null }
  const result = spawnSync(binary, ['--version'], { encoding: 'utf8', timeout: 10000 })
  const text = String(result.stdout || '') + String(result.stderr || '')
  const version = (text.match(/ngspice-([\d.]+)/) || [])[1] || null
  return { available: result.status === 0, binary, version }
}

/** 解析 ngspice ASCII rawfile。 */
export function parseRawfile(rawText) {
  const lines = String(rawText || '').split(/\r?\n/)
  const header = {}
  const variables = []
  let inVariables = false
  let valuesStart = -1
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (line.startsWith('Variables:')) { inVariables = true; continue }
    if (line.startsWith('Values:')) { valuesStart = index + 1; break }
    if (!inVariables) {
      const colon = line.indexOf(':')
      if (colon > 0) header[line.slice(0, colon).trim()] = line.slice(colon + 1).trim()
    } else if (line.trim()) {
      const meta = line.trim().split(/\s+/)
      if (/^\d+$/.test(meta[0] || '')) variables.push({ index: Number(meta[0]), name: meta[1] || '', type: meta[2] || '', raw: line.trim() })
    }
  }
  if (valuesStart < 0) throw new Error('仿真结果缺少数值段，请重新运行仿真。')
  const flags = String(header.Flags || 'real').trim()
  const complex = flags.includes('complex')
  const tokens = lines.slice(valuesStart).join(' ').trim().split(/\s+/).filter(Boolean)
  const varCount = variables.length
  if (!varCount) throw new Error('仿真结果里没有可读取的变量，请重新运行仿真。')
  const points = []
  let cursor = 0
  while (cursor + 1 + varCount <= tokens.length) {
    cursor += 1
    const row = []
    let ok = true
    for (let i = 0; i < varCount; i += 1) {
      const token = tokens[cursor + i]
      if (token === undefined) { ok = false; break }
      if (complex) {
        const parts = token.split(',')
        const real = Number(parts[0])
        const imag = Number(parts[1])
        if (!Number.isFinite(real) || !Number.isFinite(imag)) { ok = false; break }
        row.push([real, imag])
      } else {
        const value = Number(token)
        if (!Number.isFinite(value)) { ok = false; break }
        row.push(value)
      }
    }
    if (!ok) break
    points.push(row)
    cursor += varCount
  }
  if (Number(header['No. Points']) !== points.length || cursor !== tokens.length) throw new Error('波形数据缺失或无效，请核对电路是否收敛。')
  return { header, variables, flags, complex, points, pointsCount: points.length }
}

function downsample(points, maxPoints) {
  if (points.length <= maxPoints) return points
  const step = Math.ceil(points.length / maxPoints)
  const result = []
  for (let i = 0; i < points.length; i += step) result.push(points[i])
  if (result[result.length - 1] !== points[points.length - 1]) result.push(points[points.length - 1])
  return result
}

function plotFromRaw(raw, maxPoints) {
  const points = downsample(raw.points, Math.max(50, Math.min(MAX_POINTS, Number(maxPoints) || 800)))
  const names = raw.variables.map((variable) => variable.name)
  let xIndex = names.findIndex((name) => /^time|^frequency/i.test(name))
  const singlePoint = raw.pointsCount <= 1
  if (singlePoint) xIndex = -1
  if (xIndex < 0 && !singlePoint) xIndex = 0
  const xName = singlePoint ? 'index' : (names[xIndex] || 'index')
  const x = singlePoint ? points.map((row, index) => index) : points.map((row) => (raw.complex ? row[xIndex][0] : row[xIndex]))
  const traces = []
  for (let i = 0; i < names.length; i += 1) {
    if (i === xIndex) continue
    const values = []
    const phases = raw.complex ? [] : null
    for (const row of points) {
      const cell = row[i]
      if (raw.complex) {
        values.push(round(Math.hypot(cell[0], cell[1]), 9))
        phases.push(round(Math.atan2(cell[1], cell[0]) * 180 / Math.PI, 6))
      } else {
        values.push(round(cell, 12))
      }
    }
    traces.push({ name: names[i], type: raw.variables[i].type || '', values, phases })
  }
  return { xName, x, traces, complex: raw.complex, points: points.length, totalPoints: raw.pointsCount }
}

function tail(text, count = 20) {
  return String(text || '').split(/\r?\n/).slice(-count).join('\n')
}

/** 运行一次仿真并返回波形数据。 */
export function runSimulation(projectDir, options = {}) {
  const started = Date.now()
  const circuitPath = path.join(projectDir, 'circuit.json')
  if (!fs.existsSync(circuitPath)) throw new Error('工程里没有可仿真的电路数据，无法仿真。请先用电路生成工具生成工程后再试。')
  let circuit
  try { circuit = JSON.parse(fs.readFileSync(circuitPath, 'utf8')) } catch (error) { throw new Error('工程里的电路数据无法读取，请重新生成工程后再试。') }
  const store = loadModelStore(projectDir)
  const bindings = { ...store.bindings }
  for (const [ref, binding] of Object.entries(options.bindings || {})) {
    if (binding?.subckt) bindings[ref] = binding
    else delete bindings[ref]
  }
  const built = buildSpiceNetlist(circuit, { ...options, models: store.models, bindings })
  if (!options.sources?.length) throw new Error('请先填写电源端子和激励值。')
  if (built.sourceNames.length !== options.sources.length) throw new Error('存在无效激励，已停止仿真。' + built.warnings.join(' '))
  if (built.unloaded.length) throw new Error('激励端未连接到可仿真的器件，请核对端子和模型绑定。')
  if (built.analysisSpec.analysis === 'ac' && !options.sources.some((source) => (source.kind || 'dc') === 'dc' && source.ac > 0)) throw new Error('交流扫描需要至少一个正的交流激励幅值。')
  const info = ngspiceInfo()
  if (!info.available) throw new Error('当前环境没有可用的电路仿真组件，无法运行仿真。请安装仿真组件后重试，或联系管理员检查插件环境。')
  const simDir = path.join(projectDir, 'sim')
  fs.mkdirSync(simDir, { recursive: true })
  const netlistPath = path.join(simDir, 'netlist.cir')
  const rawPath = path.join(simDir, 'sim-result.raw')
  const logPath = path.join(simDir, 'ngspice.log')
  for (const file of [rawPath, logPath]) { try { fs.rmSync(file, { force: true }) } catch (error) { /* 忽略 */ } }
  fs.writeFileSync(netlistPath, built.netlist, 'utf8')
  const result = spawnSync(info.binary, ['-b', netlistPath, '-o', logPath], { encoding: 'utf8', timeout: RUN_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024, cwd: simDir })
  const logText = fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : String(result.stdout || '') + String(result.stderr || '')
  if (result.status !== 0 || !fs.existsSync(rawPath)) throw new Error('电路仿真没有完成。请检查激励源、连接关系和器件参数后重试。')
  let raw
  try { raw = parseRawfile(fs.readFileSync(rawPath, 'utf8')) } catch (error) { throw new Error('仿真结果无法读取，请重新运行仿真。') }
  if (!raw.points.length) throw new Error('仿真没有产生结果数据，请检查激励源与器件参数后重试。')
  const plot = plotFromRaw(raw, options.maxPoints)
  if (options.bindings) saveModelStore(projectDir, { models: store.models, bindings })
  const analysisLabels = { op: '工作点', tran: '瞬态', ac: '交流扫描', dc: '直流扫描' }
  const lines = []
  lines.push('# 仿真报告 · ' + path.basename(projectDir), '')
  lines.push('- 时间：' + new Date().toISOString())
  lines.push('- 分析：' + (analysisLabels[built.analysisSpec.analysis] || '电路仿真'))
  lines.push('- 数据点：' + plot.points + ' / ' + plot.totalPoints)
  lines.push('- 基于生成时的电路数据，不含后续原理图编辑和布线寄生参数。')
  if (built.unsupported.length) lines.push('- 仅覆盖局部电路，不可据此判断整板功能。')
  lines.push('- 节点：' + built.nodes.length + '；变量：' + raw.variables.length + '；跳过器件：' + built.unsupported.length)
  lines.push('', '## 波形变量', '', '| 变量 | 类型 |', '| --- | --- |')
  for (const variable of raw.variables) lines.push('| ' + variable.name + ' | ' + (variable.type || '-') + ' |')
  if (built.unsupported.length) {
    lines.push('', '## 跳过的器件（没有可用仿真模型）', '', '| 器件 | 类型 | 原因 |', '| --- | --- | --- |')
    for (const item of built.unsupported) lines.push('| ' + item.ref + ' | ' + (item.type || '-') + ' | ' + item.reason + ' |')
  }
  if (built.warnings.length) {
    lines.push('', '## 提示', '')
    for (const warning of built.warnings) lines.push('- ' + warning)
  }
  lines.push('', '完整波形数据可在仿真结果中查看。')
  const reportPath = path.join(simDir, '仿真报告.md')
  fs.writeFileSync(reportPath, lines.join('\n') + '\n', 'utf8')
  const rel = (file) => path.relative(projectDir, file).split(path.sep).join('/')
  return {
    ok: true,
    analysis: built.analysisSpec.analysis,
    models: store.models.map((model) => ({ file: model.file, subckts: model.subckts })),
    bindings,
    binary: info.binary,
    version: info.version,
    nodes: built.nodes,
    unsupported: built.unsupported,
    warnings: built.warnings,
    netlist: built.netlist,
    plot,
    files: { netlist: rel(netlistPath), raw: rel(rawPath), log: rel(logPath), report: rel(reportPath) },
    durationMs: Date.now() - started,
  }
}

/** 页面加载仿真页时用的静态信息：节点、端子、器件支持情况、网表预览。 */
export function simulationInfo(projectDir) {
  const circuitPath = path.join(projectDir, 'circuit.json')
  if (!fs.existsSync(circuitPath)) return { ok: false, hasCircuit: false, message: '工程里没有可仿真的电路数据，不能仿真。' }
  let circuit
  try { circuit = JSON.parse(fs.readFileSync(circuitPath, 'utf8')) } catch (error) { return { ok: false, hasCircuit: true, message: '工程里的电路数据无法读取。' } }
  const analysis = analyzeCircuit(circuit)
  attachComponentNames(analysis)
  const groundKey = chooseGround(analysis, [])
  const { nodes } = buildNodeMap(analysis, groundKey)
  const terminals = []
  for (const component of analysis.components) {
    for (const port of analysis.pinIndex.get(component.name) || []) terminals.push(component.name + '.' + port.name)
  }
  const store = loadModelStore(projectDir)
  const built = buildSpiceNetlist(circuit, { analysis: 'op', sources: [], models: store.models, bindings: store.bindings })
  const info = ngspiceInfo()
  return {
    ok: true,
    hasCircuit: true,
    ngspice: info,
    nodes,
    terminals,
    unsupported: built.unsupported,
    netlist: built.netlist,
    warnings: built.warnings,
    models: store.models,
    bindings: store.bindings,
    subckts: [...subcktIndex(store.models).values()],
  }
}

export const MODEL_IMPORT_DEFINITION = {
  name: 'pcb_sim_model_import',
  description: '把厂商仿真模型文件导入工程的模型库，解析其中的子电路定义；之后可在电路仿真时为芯片或连接器指定模型。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程目录或工程内的工程文件路径；省略时自动选择工作区里唯一可仿真的工程。' },
      file: { type: 'string', description: '工作区内的仿真模型文件路径（.lib、.mod、.subckt 等）。' },
      name: { type: 'string', description: '可选：保存到工程里的文件名（默认沿用原文件名），建议用中文命名。' },
    },
    required: ['file'],
    additionalProperties: false,
  },
}

export const SIMULATE_DEFINITION = {
  name: 'pcb_simulate',
  description: '对工程做电路仿真：工作点、瞬态、交流扫描、直流扫描，返回节点电压/支路电流波形并写入工程的 sim/ 目录（仿真报告为 仿真报告.md）。只支持电阻、电容、电感、二极管、LED、保险丝；芯片、连接器、按键等没有仿真模型的器件会被列出并跳过。激励源需显式指定（正负端写 "U1.VIN" 或节点名），不会臆造电源。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程目录或工程内的工程文件路径；省略时找工作区里唯一可仿真的工程。' },
      analysis: { type: 'string', enum: ['op', 'tran', 'ac', 'dc'], description: '分析类型：op 工作点、tran 瞬态、ac 交流扫描、dc 直流扫描。' },
      sources: {
        type: 'array',
        description: '激励源列表：kind 支持 dc/sine/pulse，positive/negative 写 "U1.VIN" 这类端子或节点名。',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' }, kind: { type: 'string' },
            positive: { type: 'string' }, negative: { type: 'string' },
            dc: { type: 'number' }, ac: { type: 'number' }, phase: { type: 'number' },
            offset: { type: 'number' }, amplitude: { type: 'number' }, frequency: { type: 'number' },
            delay: { type: 'number' }, theta: { type: 'number' },
            v1: { type: 'number' }, v2: { type: 'number' }, rise: { type: 'number' }, fall: { type: 'number' }, width: { type: 'number' }, period: { type: 'number' },
          },
        },
      },
      tran: { type: 'object', properties: { tstep: { type: 'number' }, tstop: { type: 'number' }, tmax: { type: 'number' } } },
      ac: { type: 'object', properties: { points: { type: 'number' }, fstart: { type: 'number' }, fstop: { type: 'number' } } },
      dc: { type: 'object', properties: { source: { type: 'string' }, start: { type: 'number' }, stop: { type: 'number' }, step: { type: 'number' } } },
      maxPoints: { type: 'number', description: '返回页面的最大采样点数，默认 800。' },
      bindings: { type: 'object', description: '器件与导入仿真模型的对应关系（U1 对应 TPS5430 子电路等）；芯片、USB 等在导入厂商模型后才能仿真。', additionalProperties: true },
    },
    additionalProperties: false,
  },
}

function resolveProjectDir(workspace, raw) {
  const target = String(raw || '').trim()
  if (target) {
    const resolved = path.resolve(workspace, target)
    try {
      const stat = fs.statSync(resolved)
      return stat.isDirectory() ? resolved : path.dirname(resolved)
    } catch (error) { throw new Error('找不到工程路径：' + target) }
  }
  const pcbDir = path.join(workspace, 'pcb')
  if (!fs.existsSync(pcbDir)) throw new Error('工作区里没有可仿真的工程。')
  const candidates = []
  for (const name of fs.readdirSync(pcbDir)) {
    const dir = path.join(pcbDir, name)
    try { if (fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'circuit.json'))) candidates.push(dir) } catch (error) { /* 忽略 */ }
  }
  if (candidates.length !== 1) throw new Error(candidates.length ? '有多个可仿真工程，请指定要仿真的工程：' + candidates.map((dir) => path.basename(dir)).join('、') : '工作区里没有可仿真的工程。')
  return candidates[0]
}

export async function runSimulate(args, runCtx) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区。')
  const projectDir = resolveProjectDir(workspace, args && args.project)
  const options = {
    analysis: args && args.analysis,
    sources: args && args.sources,
    tran: args && args.tran,
    ac: args && args.ac,
    dc: args && args.dc,
    tstep: args && args.tran && args.tran.tstep,
    tstop: args && args.tran && args.tran.tstop,
    tmax: args && args.tran && args.tran.tmax,
    points: args && args.ac && args.ac.points,
    fstart: args && args.ac && args.ac.fstart,
    fstop: args && args.ac && args.ac.fstop,
    source: args && args.dc && args.dc.source,
    start: args && args.dc && args.dc.start,
    stop: args && args.dc && args.dc.stop,
    step: args && args.dc && args.dc.step,
    maxPoints: args && args.maxPoints,
    bindings: args && args.bindings && typeof args.bindings === 'object' ? args.bindings : undefined,
  }
  const result = runSimulation(projectDir, options)
  const analysisLabels = { op: '工作点', tran: '瞬态', ac: '交流扫描', dc: '直流扫描' }
  const lines = ['## 电路仿真 · ' + path.basename(projectDir), '']
  lines.push('- 分析：' + (analysisLabels[result.analysis] || '电路仿真') + '；耗时 ' + (result.durationMs / 1000).toFixed(1) + ' 秒')
  lines.push('- 数据点：' + result.plot.points + ' / ' + result.plot.totalPoints + '；变量：' + result.plot.traces.length + '；跳过器件：' + result.unsupported.length)
  lines.push('', '| 变量 | 类型 |', '| --- | --- |')
  for (const trace of result.plot.traces.slice(0, 12)) lines.push('| ' + trace.name + ' | ' + (trace.type || '-') + ' |')
  if (result.plot.traces.length > 12) lines.push('| …… | 其余 ' + (result.plot.traces.length - 12) + ' 个 |')
  if (result.unsupported.length) lines.push('', '跳过器件：' + result.unsupported.map((item) => item.ref + '（' + item.type + '）').join('、'))
  lines.push('', '产物：仿真报告已写入工程的 sim 目录。')
  const reportPath = path.join(projectDir, result.files.report)
  const files = [
    { id: 'pcb-sim-report', name: '仿真报告.md', path: reportPath, kind: 'other', size: fs.statSync(reportPath).size, createdAt: Date.now(), description: '仿真报告（波形变量与跳过的器件）' },
  ].filter((file) => fs.existsSync(file.path))
  return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables: files, deliverable: files[0], simulation: result }
}
export async function runSimModelImport(args, runCtx) {
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区。')
  const projectDir = resolveProjectDir(workspace, args && args.project)
  const fileArg = String((args && args.file) || '').trim()
  if (!fileArg) throw new Error('缺少仿真模型文件路径。')
  const target = path.resolve(workspace, fileArg)
  if (!fs.existsSync(target)) throw new Error('找不到模型文件：' + fileArg)
  const stat = fs.statSync(target)
  if (!stat.isFile()) throw new Error('模型路径不是文件：' + fileArg)
  if (stat.size > 4 * 1024 * 1024) throw new Error('模型文件超过 4MB。')
  const contentText = fs.readFileSync(target, 'utf8')
  const name = String((args && args.name) || path.basename(target))
  const { store, imported } = importModelFile(projectDir, name, contentText)
  const lines = ['## 仿真模型已导入', '']
  lines.push('- 工程：' + path.basename(projectDir))
  lines.push('- 文件：' + imported.file + '（' + (contentText.length / 1024).toFixed(1) + ' KB）')
  lines.push('- 可用模型：' + (imported.subckts.length ? imported.subckts.map((subckt) => subckt.name + '（' + subckt.pins.length + ' 引脚）').join('、') : '没有识别到可绑定的子电路，模型可能只包含器件参数'))
  lines.push('', '模型库共 ' + store.models.length + ' 个模型文件。下一步：在电路仿真时为器件指定对应的模型。')
  return { ok: true, output: lines.join('\n'), durationMs: 0, models: store.models, imported }
}
