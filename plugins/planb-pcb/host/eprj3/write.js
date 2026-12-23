/**
 * eprj3 写侧：把 tscircuit 的 circuit.json 转成官方构建器的 design.json，再调用内置的
 * 官方 eprj3 构建器生成 .eprj3 工程（host/eprj3/vendor，MIT，未修改）。
 *
 * 官方构建器要求显式布局布线，不做自动布局：这里用 tscircuit 的坐标做 PCB 摆放与走线，
 * 原理图按网格摆放器件并用带网络名的短导线连接（同名网络按标签相连）。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const VENDOR_SCRIPTS = fileURLToPath(new URL('./vendor/scripts/', import.meta.url))
const BUILD_SCRIPT = path.join(VENDOR_SCRIPTS, 'build.js')
const MIL_PER_MM = 1 / 0.0254
const MAX_REPORT_BYTES = 8 * 1024 * 1024
const BUILD_TIMEOUT_MS = 180000

const PRESET_SYMBOL = new Map([
  ['simple_resistor', 'RES'],
  ['simple_capacitor', 'CAP'],
  ['simple_inductor', 'IND'],
  ['simple_led', 'LED'],
  ['simple_diode', 'DIODE'],
])

function num(value, fallback = 0) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function toMil(mm) {
  return Math.round(num(mm) * MIL_PER_MM * 1000) / 1000
}

function designatorOf(ref) {
  const match = /^([A-Za-z]+)/.exec(String(ref || ''))
  return match ? match[1].toUpperCase() : 'U'
}

function safeName(value, fallback = '电路板工程') {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
}

/** 运行内置官方脚本；ELECTRON_RUN_AS_NODE 让打包后的 Electron 以 Node 方式执行。 */
function runVendorScript(args, options = {}) {
  const env = { ELECTRON_RUN_AS_NODE: '1' }
  for (const key of ['PATH', 'HOME', 'TMP', 'TEMP', 'TMPDIR', 'SystemRoot', 'LANG']) {
    if (process.env[key]) env[key] = process.env[key]
  }
  const result = spawnSync(process.execPath, args, {
    cwd: VENDOR_SCRIPTS,
    env,
    encoding: 'utf8',
    timeout: options.timeout || BUILD_TIMEOUT_MS,
    maxBuffer: 64 * 1024 * 1024,
  })
  return result
}

/** circuit-json 层名 → EasyEDA 铜层号：top=1、bottom=2、inner1..32=15..46。 */
function copperLayerId(layer) {
  const name = String(layer || 'top').toLowerCase()
  if (name === 'bottom') return 2
  const inner = /^inner[_-]?(\d+)$/.exec(name)
  if (inner) return 14 + Number(inner[1])
  return 1
}

function rotateBack(x, y, degrees) {
  const radians = (-num(degrees) * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  return [x * cos - y * sin, x * sin + y * cos]
}

function sourceValue(component) {
  const candidates = ['display_resistance', 'display_capacitance', 'display_inductance', 'display_value', 'value']
  for (const key of candidates) {
    const raw = component[key]
    if (typeof raw === 'string' && raw.trim()) return raw.trim()
    if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw)
  }
  if (component.ftype === 'simple_pin_header' && Number.isSafeInteger(component.pin_count) && component.pin_count > 0) {
    const type = component.gender === 'female' ? 'Socket' : component.gender === 'male' ? 'Header' : 'Connector'
    return type + ' ' + component.pin_count + 'P'
  }
  return ''
}

/** 按「位号.引脚」集合给两组网络名建立别名：KiCad 布线的网络名 → 本工具的网络名。 */
function buildNetAlias(parts, pins) {
  const ours = new Map()
  for (const part of parts) {
    for (const [pin, net] of Object.entries(part.pins || {})) {
      if (!net || net === 'NC') continue
      if (!ours.has(net)) ours.set(net, new Set())
      ours.get(net).add(part.id + '.' + pin)
    }
  }
  const theirs = new Map()
  for (const pin of pins || []) {
    if (!pin || !pin.net) continue
    if (!theirs.has(pin.net)) theirs.set(pin.net, new Set())
    theirs.get(pin.net).add(String(pin.ref) + '.' + String(pin.pin))
  }
  // 名称规范化后再比对：两侧网络名同源（display_name），但一边已被清洗成下划线大写。
  const canonical = (name) => String(name).toUpperCase().replace(/[^A-Z0-9]+/g, '')
  const oursByCanonical = new Map()
  for (const ourNet of ours.keys()) oursByCanonical.set(canonical(ourNet), ourNet)
  const alias = new Map()
  for (const [theirsNet, theirKeys] of theirs) {
    const byName = oursByCanonical.get(canonical(theirsNet))
    if (byName) {
      alias.set(theirsNet, byName)
      continue
    }
    let best = ''
    let bestScore = 0
    for (const [ourNet, ourKeys] of ours) {
      let hit = 0
      for (const key of theirKeys) if (ourKeys.has(key)) hit += 1
      const score = hit / Math.max(theirKeys.size, ourKeys.size)
      if (score > bestScore) {
        bestScore = score
        best = ourNet
      }
    }
    if (best && bestScore >= 0.6) alias.set(theirsNet, best)
  }
  return alias
}

/**
 * circuit.json → 官方构建器 design.json。
 * 返回 { design, stats }；不写文件。
 */
export function buildDesignFromCircuit(circuit, options = {}) {
  if (!Array.isArray(circuit) || !circuit.length) throw new Error('工程的电路数据为空或无法识别，请重新生成工程。')
  const boardElement = circuit.find((element) => element.type === 'pcb_board') || {}
  const boardMm = {
    width: num(boardElement.width, 40),
    height: num(boardElement.height, 30),
    layers: Math.max(2, Math.round(num(boardElement.num_layers, 2))),
  }
  if (boardMm.width <= 0 || boardMm.height <= 0) throw new Error('板框缺少有效尺寸。')

  const sources = new Map()
  for (const element of circuit) if (element.type === 'source_component') sources.set(element.source_component_id, element)
  const pcbComponents = circuit.filter((element) => element.type === 'pcb_component' && !element.do_not_place)
  if (!pcbComponents.length) throw new Error('工程里没有可用于生成 PCB 的器件数据，请重新生成工程。')

  const sourcePorts = new Map()
  for (const element of circuit) if (element.type === 'source_port') sourcePorts.set(element.source_port_id, element)
  const pcbPorts = new Map()
  for (const element of circuit) if (element.type === 'pcb_port') pcbPorts.set(element.pcb_port_id, element)

  const sourceNets = new Map()
  for (const element of circuit) if (element.type === 'source_net') sourceNets.set(element.source_net_id, element)

  // tscircuit 常把一个物理网络拆成多条两两相连的 source_trace；先按端口做并查集合并，
  // 否则同一网络会得到多个 NETn，原理图标签与 PCB 焊盘会各说各话。
  const traces = circuit.filter((element) => element.type === 'source_trace')
  const parent = new Map()
  const ensure = (id) => {
    if (!parent.has(id)) parent.set(id, id)
  }
  const find = (id) => {
    ensure(id)
    let root = id
    while (parent.get(root) !== root) root = parent.get(root)
    let cursor = id
    while (parent.get(cursor) !== root) {
      const next = parent.get(cursor)
      parent.set(cursor, root)
      cursor = next
    }
    return root
  }
  const union = (left, right) => {
    const rootLeft = find(left)
    const rootRight = find(right)
    if (rootLeft !== rootRight) parent.set(rootRight, rootLeft)
  }
  const traceName = new Map()
  for (const trace of traces) {
    const ports = (trace.connected_source_port_ids || []).map(String)
    for (const port of ports) ensure(port)
    for (let index = 1; index < ports.length; index += 1) union(ports[0], ports[index])
    let name = ''
    for (const netId of trace.connected_source_net_ids || []) {
      const net = sourceNets.get(netId)
      if (net && net.name) name = String(net.name)
    }
    if (!name && typeof trace.display_name === 'string') name = trace.display_name
    traceName.set(trace.source_trace_id, name)
  }
  const rootName = new Map()
  let nameIndex = 0
  for (const trace of traces) {
    const first = (trace.connected_source_port_ids || [])[0]
    if (first === undefined) continue
    const root = find(String(first))
    if (rootName.has(root)) continue
    nameIndex += 1
    rootName.set(root, 'NET' + nameIndex)
  }
  for (const trace of traces) {
    const first = (trace.connected_source_port_ids || [])[0]
    if (first === undefined) continue
    const explicit = (traceName.get(trace.source_trace_id) || '').trim()
    const root = find(String(first))
    if (!explicit) continue
    const current = rootName.get(root) || ''
    if (!current || /^NET\d+$/.test(current)) rootName.set(root, explicit)
  }
  const portNet = new Map()
  for (const port of parent.keys()) {
    const name = rootName.get(find(String(port))) || 'NET'
    portNet.set(port, name.replace(/[^\w.+-]+/g, '_').toUpperCase())
  }

  const padsByComponent = new Map()
  for (const element of circuit) {
    if (element.type !== 'pcb_smtpad' && element.type !== 'pcb_plated_hole' && element.type !== 'pcb_hole') continue
    const id = String(element.pcb_component_id || '')
    if (!id) continue
    if (!padsByComponent.has(id)) padsByComponent.set(id, [])
    padsByComponent.get(id).push(element)
  }

  const parts = []
  const placements = {}
  const errors = []
  for (const pcbComponent of pcbComponents) {
    const source = sources.get(pcbComponent.source_component_id) || {}
    const ref = String(source.name || pcbComponent.pcb_component_id || 'U?')
    const pads = padsByComponent.get(pcbComponent.pcb_component_id) || []
    if (!pads.length) {
      errors.push('器件 ' + ref + ' 没有焊盘数据，无法生成封装。')
      continue
    }
    const center = pcbComponent.center || { x: 0, y: 0 }
    const rotation = num(pcbComponent.rotation)
    const padRows = []
    const pins = {}
    for (const pad of pads) {
      const pcbPort = pcbPorts.get(String(pad.pcb_port_id || ''))
      const sourcePort = pcbPort ? sourcePorts.get(String(pcbPort.source_port_id || '')) : null
      const pinNumber = String((sourcePort && (sourcePort.pin_number ?? sourcePort.name)) || (Array.isArray(pad.port_hints) ? pad.port_hints[0] : '') || '')
        .replace(/^pin/i, '')
      if (!pinNumber) continue
      const [localX, localY] = rotateBack(num(pad.x) - num(center.x), num(pad.y) - num(center.y), rotation)
      // 通孔（排针/插件件）按官方封装的第 6 位钻孔写成多层焊盘，否则底层走线接不上。
      const through = pad.type === 'pcb_plated_hole' || pad.type === 'pcb_hole'
      const drill = through ? num(pad.hole_diameter ?? pad.hole_diameter_mm, 0.8) : 0
      const outer = through ? num(pad.outer_diameter ?? pad.pad_diameter, num(pad.hole_diameter, 0.8) + 0.5) : 0
      const widthMm = through ? outer : num(pad.width, 0.6)
      const heightMm = through ? (num(pad.height, 0) > 0 ? num(pad.height) : outer) : num(pad.height, 0.6)
      const row = [pinNumber, toMil(localX), toMil(localY), Math.max(1, toMil(widthMm)), Math.max(1, toMil(heightMm))]
      if (through) row.push(Math.max(1, toMil(drill)))
      padRows.push(row)
      const net = sourcePort ? portNet.get(String(sourcePort.source_port_id)) : ''
      pins[pinNumber] = net || 'NC'
    }
    if (!padRows.length) {
      errors.push('器件 ' + ref + ' 的焊盘没有引脚号，无法生成封装。')
      continue
    }
    const padNumbers = padRows.map((row) => row[0]).sort()
    const preset = padRows.length === 2 && padNumbers.join(',') === '1,2' ? PRESET_SYMBOL.get(String(source.ftype || '')) : null
    const symbol = preset
      ? preset
      : { name: ref, designator: designatorOf(ref), pins: padRows.map((row) => row[0] + ':' + row[0]) }
    const xs = padRows.map((row) => row[1])
    const ys = padRows.map((row) => row[2])
    const outline = [Math.min(...xs) - 30, Math.min(...ys) - 30, Math.max(...xs) + 30, Math.max(...ys) + 30]
    const part = {
      id: ref,
      name: String(source.name || ref),
      symbol,
      footprint: { name: 'FP_' + ref, designator: designatorOf(ref), pads: padRows, outline },
      pins,
    }
    const value = sourceValue(source)
    if (value) part.value = value
    parts.push(part)
    placements[ref] = {
      pcb: [toMil(num(center.x) + boardMm.width / 2), toMil(num(center.y) + boardMm.height / 2), rotation],
      schematic: null,
    }
  }
  if (errors.length) throw new Error(errors.slice(0, 5).join('\n'))

  // 原理图网格摆放：列优先，行高随最大引脚数放大。
  const columns = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(parts.length))))
  const maxPins = parts.reduce((max, part) => Math.max(max, Array.isArray(part.symbol.pins) ? part.symbol.pins.length : 4), 2)
  const columnGap = 520
  const rowGap = Math.max(360, Math.round((maxPins + 2) * 42))
  const originX = 320
  const originY = 260
  parts.forEach((part, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)
    placements[part.id].schematic = [originX + column * columnGap, originY + row * rowGap, 0]
  })

  const sanitizeNet = (name) => String(name || '').replace(/[^\w.+-]+/g, '_').toUpperCase()
  const tracks = []
  const vias = []
  const alias = options.routing ? buildNetAlias(parts, options.routing.pins) : null
  // 连接器的逻辑端口（CC1/VBUS…）与物理焊盘端口在 tscircuit 里是两套端口，
  // 回灌后的 .kicad_pcb 才知道焊盘 18/24 属于哪条网络；这里以 KiCad 的焊盘网络为准。
  if (alias && Array.isArray(options.routing.pins)) {
    const pinNet = new Map()
    for (const pin of options.routing.pins) {
      if (!pin || !pin.net) continue
      pinNet.set(String(pin.ref) + '\u0000' + String(pin.pin), pin.net)
    }
    for (const part of parts) {
      for (const [number, current] of Object.entries(part.pins || {})) {
        const kicadNet = pinNet.get(part.id + '\u0000' + number)
        if (!kicadNet) continue
        part.pins[number] = alias.get(kicadNet) || sanitizeNet(kicadNet)
      }
    }
  }
  if (alias && Array.isArray(options.routing.tracks)) {
    // 源工程已有 .kicad_pcb 时优先用它：pcb_route 的回灌结果只落在 KiCad 文件里，
    // circuit.json 仍是原始自动布线（可能没布通或间距不足）。
    for (const track of options.routing.tracks) {
      if (!Array.isArray(track.points) || track.points.length < 2) continue
      tracks.push({ ...track, net: alias.get(track.net) || track.net })
    }
    for (const via of options.routing.vias || []) {
      if (!Array.isArray(via.at) || via.at.length !== 2) continue
      vias.push({ ...via, net: alias.get(via.net) || via.net })
    }
  } else for (const element of circuit) {
    if (element.type !== 'pcb_trace') continue
    const route = Array.isArray(element.route) ? element.route : []
    const netName = traceNetName(element, portNet, pcbPorts, circuit) || 'NET_TRACE'
    let currentWidth = null
    let previous = null
    let pendingVia = null
    for (const step of route) {
      if (step.route_type === 'via') {
        const diameter = Math.min(60, Math.max(16, toMil(num(step.via_diameter) >= 0.3 ? num(step.via_diameter) : 0.6)))
        const drill = Math.max(8, Math.min(Math.round(diameter * 0.4), diameter - 8))
        const at = [toMil(num(step.x) + boardMm.width / 2), toMil(num(step.y) + boardMm.height / 2)]
        vias.push({ net: netName, at, diameter, drill })
        pendingVia = at
        previous = null
        continue
      }
      const x = toMil(num(step.x) + boardMm.width / 2)
      const y = toMil(num(step.y) + boardMm.height / 2)
      const layer = copperLayerId(step.layer)
      const width = Math.max(4, toMil(num(step.width, 0.15)))
      if (pendingVia) {
        previous = { point: pendingVia, layer }
        pendingVia = null
      }
      if (previous && previous.layer === layer) {
        const length = Math.hypot(x - previous.point[0], y - previous.point[1])
        if (length >= 0.05) tracks.push({ net: netName, layer, width: currentWidth || width, points: [previous.point, [x, y]] })
      }
      previous = { point: [x, y], layer }
      currentWidth = width
    }
  }

  // DRC 阈值跟随实际设计：tscircuit 默认 0.15 mm 走线，低于官方默认 8 mil 下限。
  const minTrackMil = tracks.length ? Math.min(...tracks.map((track) => track.width)) : 8
  const minDrillMil = vias.length ? Math.min(...vias.map((via) => via.drill)) : 12
  const rules = {
    trackWidth: Math.max(4, Math.floor(minTrackMil)),
    clearance: 6,
    edgeClearance: 8,
    minDrill: Math.max(6, Math.floor(minDrillMil)),
    minRing: 4,
  }
  const design = {
    name: safeName(options.name || '电路板工程'),
    board: { width: toMil(boardMm.width), height: toMil(boardMm.height), layers: boardMm.layers },
    parts,
    sch: { place: Object.fromEntries(parts.map((part) => [part.id, placements[part.id].schematic])) },
    pcb: {
      place: Object.fromEntries(parts.map((part) => [part.id, placements[part.id].pcb])),
      tracks,
      vias,
      mode: tracks.length ? 'routed' : 'placed-only',
      rules,
    },
  }
  return { design, stats: { parts: parts.length, tracks: tracks.length, vias: vias.length, boardMm } }
}

function traceNetName(trace, portNet, pcbPorts, circuit) {
  for (const portId of trace.connectsTo || []) {
    const pcbPort = pcbPorts.get(String(portId))
    if (!pcbPort) continue
    const name = portNet.get(String(pcbPort.source_port_id))
    if (name) return name
  }
  return ''
}

function readGeometry(output) {
  const start = output.indexOf('{')
  if (start < 0) return null
  try {
    return JSON.parse(output.slice(start))
  } catch {
    return null
  }
}

function addSchematicStubs(design, geometry) {
  if (!geometry || !Array.isArray(geometry.parts)) return 0
  const wires = []
  for (const part of geometry.parts) {
    for (const pin of part.pins || []) {
      if (!pin || pin.net === 'NC' || !Array.isArray(pin.sheetAt)) continue
      const radians = (num(pin.rotation) * Math.PI) / 180
      const length = 60
      const endX = Math.round(pin.sheetAt[0] - Math.cos(radians) * length)
      const endY = Math.round(pin.sheetAt[1] - Math.sin(radians) * length)
      wires.push({ net: pin.net, points: [pin.sheetAt, [endX, endY]] })
    }
  }
  design.sch.wires = wires
  return wires.length
}

/**
 * 官方构建器把器件值放在构建报告的 BOM 里，原理图 Name 属性留空（客户端后续用属性面板补齐）。
 * 生成后按位号把值写回 Name 属性，保证脱离客户端打开时也能看到值。
 */
function applySchematicValues(outDir, parts) {
  const values = new Map()
  for (const part of parts) if (part.value) values.set(part.id, String(part.value))
  if (!values.size) return 0
  let patched = 0
  const walk = (dir) => {
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
        continue
      }
      if (!entry.name.toLowerCase().endsWith('.esch2')) continue
      const text = fs.readFileSync(full, 'utf8')
      const lines = text.split('\n')
      const designators = new Map()
      const components = new Set()
      for (const line of lines) {
        if (!line || line.indexOf('||') < 0) continue
        let record
        try {
          record = JSON.parse(line.slice(0, line.indexOf('||')))
        } catch {
          continue
        }
        if (record.type === 'COMPONENT') components.add(String(record.id))
      }
      const records = []
      for (const line of lines) {
        const separator = line.indexOf('||')
        if (separator < 0) {
          records.push(null)
          continue
        }
        let head
        let body
        try {
          head = JSON.parse(line.slice(0, separator))
          const bodyText = line.slice(separator + 2).replace(/\|$/, '')
          body = bodyText ? JSON.parse(bodyText) : {}
        } catch {
          records.push(null)
          continue
        }
        records.push({ head, body })
      }
      for (const record of records) {
        if (!record || record.head.type !== 'ATTR') continue
        if (record.body.key === 'Designator' && components.has(String(record.body.parentId))) {
          designators.set(String(record.body.parentId), String(record.body.value || ''))
        }
      }
      const output = lines.map((line, index) => {
        const record = records[index]
        if (!record || record.head.type !== 'ATTR' || record.body.key !== 'Name') return line
        const ref = designators.get(String(record.body.parentId))
        if (!ref || !values.has(ref)) return line
        record.body.value = values.get(ref)
        patched += 1
        return JSON.stringify(record.head) + '||' + JSON.stringify(record.body) + '|'
      })
      fs.writeFileSync(full, output.join('\n'), 'utf8')
    }
  }
  walk(path.join(outDir, 'sch'))
  return patched
}

/** 官方格式校验；返回 { errors, warnings }。 */
export function validateProject(outDir) {
  const result = runVendorScript([path.join(VENDOR_SCRIPTS, 'validate.js'), '--dir', outDir, '--json'], { timeout: 60000 })
  const output = String(result.stdout || '')
  const start = output.indexOf('{')
  if (start < 0) return { errors: ['格式校验没有输出：' + String(result.stderr || '').slice(-400)], warnings: [] }
  try {
    const parsed = JSON.parse(output.slice(start))
    if (result.status !== 0 || !Array.isArray(parsed.errors)) return { errors: parsed.errors?.length ? parsed.errors : ['格式校验未正常完成'], warnings: [] }
    return { errors: Array.isArray(parsed.errors) ? parsed.errors : [], warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [] }
  } catch {
    return { errors: ['格式校验输出无法解析'], warnings: [] }
  }
}

/**
 * 生成 .eprj3 工程。
 * @param {{ circuit: unknown[], outDir: string, name: string, allowErc?: boolean, deterministic?: boolean }} options
 */
export function buildEprj3Project(options) {
  const outDir = path.resolve(options.outDir)
  const name = safeName(options.name || path.basename(outDir))
  const { design, stats } = buildDesignFromCircuit(options.circuit, { name, routing: options.routing })
  fs.mkdirSync(outDir, { recursive: true })
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-eprj3-'))
  const designFile = path.join(tmpDir, 'design.json')
  const reportFile = path.join(tmpDir, 'build-report.json')
  const env = options.deterministic === false ? {} : { EPRJ3_DETERMINISTIC: '1' }

  fs.writeFileSync(designFile, JSON.stringify(design, null, 2) + '\n', 'utf8')
  const geometryRun = runVendorScript([BUILD_SCRIPT, '--design', designFile, '--dir', outDir, '--geometry'], { env })
  if (geometryRun.status !== 0) {
    throw new Error('立创工程生成没有完成，请检查电路数据后重试。')
  }
  const geometry = readGeometry(String(geometryRun.stdout || ''))
  const wireCount = addSchematicStubs(design, geometry)
  fs.writeFileSync(designFile, JSON.stringify(design, null, 2) + '\n', 'utf8')

  const args = [BUILD_SCRIPT, '--design', designFile, '--dir', outDir, '--force', '--report', reportFile]
  if (options.allowErc !== false) args.push('--allow-erc')
  if (options.strict !== true) args.push('--allow-intent')
  // 外部工程（尤其 pcb_route 回灌过的走线）可能带着优化布线器的间距问题：
  // 只有调用方明确接受时才放宽，产物报告仍会列出全部 DRC 发现。
  if (options.allowDrc === true) args.push('--allow-drc')
  const buildRun = runVendorScript(args, { env })
  if (buildRun.status !== 0) {
    let detail = ''
    try {
      const failure = JSON.parse(fs.readFileSync(reportFile, 'utf8'))
      const findings = failure.drc && Array.isArray(failure.drc.findings) ? failure.drc.findings : []
      detail = findings
        .filter((item) => item && item.level === 'error')
        .slice(0, 6)
        .map((item) => item.code + ': ' + item.msg)
        .join('；')
    } catch {
      detail = ''
    }
    throw new Error(detail ? '立创工程构建未通过设计检查，请修正后发现的问题后重试。' : '立创工程构建没有完成，请检查电路数据后重试。')
  }
  let report = null
  try {
    const stat = fs.statSync(reportFile)
    if (stat.size < MAX_REPORT_BYTES) report = JSON.parse(fs.readFileSync(reportFile, 'utf8'))
  } catch {
    report = null
  }
  const indexFile = path.join(outDir, name + '.eprj3')
  if (!fs.existsSync(indexFile)) throw new Error('立创工程生成未完成：没有生成工程文件。')
  const patchedValues = applySchematicValues(outDir, design.parts)
  const validation = validateProject(outDir)
  if (validation.errors.length) throw new Error('立创工程格式校验未通过，请重新生成后再试。')
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    // 临时目录清理失败不影响产物。
  }
  return {
    outDir,
    indexFile,
    name,
    stats: { ...stats, wires: wireCount, values: patchedValues },
    report,
    validation,
    log: String(buildRun.stdout || '').trim(),
  }
}
