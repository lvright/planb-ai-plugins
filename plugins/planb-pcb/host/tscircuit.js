/**
 * tscircuit 引擎封装：把 tscircuit 代码跑成 circuit-json，再落成原生 KiCad 三件套。
 *
 * 引擎是构建期打好的单文件 bundle（见 scripts/build-engine.mjs），运行时解压到系统临时目录加载，
 * 不在用户机器上执行 npm 安装；bundle 里不含 resvg 原生位图依赖（这部分能力用不到）。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { pinIntent } from './pin-intent.js'
import { validateChipPins } from './device-pins.js'
import { identifyComponent, packageCode } from './package-identity.js'
import { footprintGeometry, planPlacement } from './layout-planner.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const ENGINE_ARCHIVE = path.join(here, 'engine', 'tscircuit.bundle.cjs.gz')

let enginePromise = null

/** 引擎缓存目录：engine.cjs + 一个给 STEP 转换器用的 gltf 占位模块（器件 3D 模型不参与导出）。 */
function engineDirFor(archive) {
  const hash = crypto.createHash('sha1').update(fs.readFileSync(archive)).digest('hex').slice(0, 12)
  return path.join(os.tmpdir(), 'planb-pcb-engine-' + hash)
}

function ensureEngineDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
  const stubDir = path.join(dir, 'node_modules', 'circuit-json-to-gltf')
  fs.mkdirSync(stubDir, { recursive: true })
  fs.writeFileSync(path.join(stubDir, 'package.json'), JSON.stringify({ name: 'circuit-json-to-gltf', version: '0.0.0-stub', main: 'index.js' }, null, 2))
  // STEP 导出用：没有真实器件 gltf 模型时，用器件包围盒生成简化实体（板级 3D 仍可用）。
  fs.writeFileSync(path.join(stubDir, 'index.js'), [
    'async function convertCircuitJsonTo3D(circuitJson, options) {',
    '  const thickness = Number(options && options.boardThickness) || 1.6',
    '  const boxes = []',
    '  for (const element of circuitJson || []) {',
    "    if (element.type !== 'pcb_component') continue",
    '    const width = Number(element.width) || 2',
    '    const depth = Number(element.height) || 1.5',
    '    const height = Math.min(3, Math.max(0.4, Math.min(width, depth) * 0.5))',
    "    const top = element.layer !== 'bottom'",
    '    const x = element.center && Number(element.center.x) || 0',
    '    const y = element.center && Number(element.center.y) || 0',
    '    boxes.push({',
    '      center: { x, y: top ? thickness / 2 + height / 2 : -thickness / 2 - height / 2, z: -y },',
    '      size: { x: width, y: height, z: depth },',
    '      rotation: { x: 0, y: (Number(element.rotation) || 0) * Math.PI / 180, z: 0 },',
    "      label: element.pcb_component_id || 'Component',",
    '    })',
    '  }',
    '  return { boxes }',
    '}',
    'module.exports = { convertCircuitJsonTo3D }',
    '',
  ].join('\n'))
  return dir
}

/** 解压并加载引擎（进程内单例）。首次约 1–2 秒，之后复用。 */
export function loadEngine() {
  if (enginePromise) return enginePromise
  enginePromise = (async () => {
    if (!fs.existsSync(ENGINE_ARCHIVE)) throw new Error('电路生成组件缺失，请重新安装插件后再试。')
    const dir = ensureEngineDir(engineDirFor(ENGINE_ARCHIVE))
    const target = path.join(dir, 'engine.cjs')
    if (!fs.existsSync(target)) {
      const zlib = await import('node:zlib')
      const data = zlib.gunzipSync(fs.readFileSync(ENGINE_ARCHIVE))
      const temp = target + '.' + process.pid + '.tmp'
      fs.writeFileSync(temp, data)
      fs.renameSync(temp, target)
    }
    const requireEngine = createRequire(target)
    const loaded = requireEngine(target)
    if (!loaded || typeof loaded.runTscircuitCode !== 'function') throw new Error('电路生成组件不完整，请重新安装插件后再试。')
    return loaded
  })()
  enginePromise.catch(() => { enginePromise = null })
  return enginePromise
}

const VALUE_PROP = {
  resistor: 'resistance',
  capacitor: 'capacitance',
  inductor: 'inductance',
  led: 'color',
  fuse: 'currentRating',
  pinheader: 'pinCount',
  pushbutton: 'variant',
}

const DEFAULT_FOOTPRINT = {
  resistor: '0603',
  capacitor: '0603',
  inductor: '0603',
  led: '0603',
  fuse: '1206',
  diode: 'sod123',
  pushbutton: 'pushbutton',
  switch: 'pushbutton',
}

const TYPE_ALIASES = {
  resistor: 'resistor',
  capacitor: 'capacitor',
  inductor: 'inductor',
  led: 'led',
  diode: 'diode',
  fuse: 'fuse',
  pinheader: 'pinheader',
  pushbutton: 'pushbutton',
  button: 'pushbutton',
  switch: 'switch',
  battery: 'battery',
  crystal: 'crystal',
  resonator: 'resonator',
  potentiometer: 'potentiometer',
  transistor: 'transistor',
  mosfet: 'mosfet',
  opamp: 'opamp',
  testpoint: 'testpoint',
  chip: 'chip',
  ic: 'chip',
  mcu: 'chip',
  connector: 'connector',
  usb: 'connector',
  usbc: 'connector',
  'usb-c': 'connector',
  typec: 'connector',
  'type-c': 'connector',
  terminal: 'connector',
  screwterminal: 'connector',
  'screw-terminal': 'connector',
}

const CONNECTOR_STANDARDS = ['usb_c', 'm2', 'jst_sh', 'jst_gh', 'jst_zh', 'jst_ph', 'jst_xh', 'jst_vh']

const RF_MODULE_RE = /(?:ESP32(?:-[A-Z0-9]+)?[-_ ]?(?:MINI|WROOM|WROVER|SOLO)|ESP8266|WROOM|WROVER|RAK\d{4}|nRF52|NRF52|SIM7600|SIM800|A7670|无线模组|WiFi模组|Wi-Fi模组)/i
const CONNECTOR_RE = /(?:^|[ _-])(?:USB(?:[ _-]?C)?\b|TYPE-?C|MICRO-?USB|MINI-?USB|JST|HEADER|PINROW|CONN|TERMINAL|SMA\b|RJ45|排针|排母|端子|连接器)/i
const POWER_LABEL_RE = /(?:VBUS|VUSB|VIN|VCC|VDD|VDD3P3|VBAT|PWR|V\+|V-|5V|3V3|3\.3V|12V|24V|1V8|1\.8V)/i
const GROUND_LABEL_RE = /(?:GND|AGND|DGND|PGND|VSS|GROUND)/i

function isRfModule(component) {
  const value = [component?.name, component?.value, component?.manufacturerPartNumber, component?.footprint].filter(Boolean).join(' ')
  return RF_MODULE_RE.test(value)
}

function isConnectorComponent(component) {
  const text = [component?.name, component?.value, component?.type, component?.standard, component?.footprint].filter(Boolean).join(' ')
  return ['connector', 'pinheader'].includes(TYPE_ALIASES[component.type]) || /^J\d+$/i.test(component.name) ||
    /接线端子|连接器/.test(component.manufacturerPartNumber || '') || CONNECTOR_RE.test(text)
}

function moduleBodySize(component) {
  const text = [component?.value, component?.manufacturerPartNumber, component?.footprint].filter(Boolean).join(' ')
  // Espressif 官方尺寸：ESP32-S3-MINI-1 = 15.4×20.5 mm；WROOM/WROVER = 18×25.5 mm。
  if (/ESP32-S3-MINI-1|ESP32-S3-MINI/i.test(text)) return { w: 15.4, h: 20.5 }
  if (/ESP32-S3-WROOM|ESP32-WROOM|ESP32-WROVER/i.test(text)) return { w: 18, h: 25.5 }
  if (/ESP32-C3-MINI|ESP32-C6-MINI/i.test(text)) return { w: 14, h: 20 }
  if (/ESP8266|ESP-12/i.test(text)) return { w: 16, h: 24 }
  const size = Math.max(10, estimateSizeMm(component))
  return { w: size, h: size }
}

function powerWidthForLabel(label) {
  const text = String(label || '')
  if (!text) return 0
  if (GROUND_LABEL_RE.test(text)) return 0.5
  if (!POWER_LABEL_RE.test(text)) return 0
  if (/(?:VBUS|VUSB|USB.?5V|(?:^|[^0-9])5V(?:$|[^0-9]))/i.test(text)) return 0.8
  if (/(?:3V3|3\.3V|VDD3P3|1V8|1\.8V)/i.test(text)) return 0.6
  return 0.6
}

// 物理脚号用于合并网络。器件端口名只用于渲染，防止同一引脚的名称与脚号被分成两条线。
function connectionNets(connections) {
  const parent = new Map()
  const find = (value) => {
    if (!parent.has(value)) parent.set(value, value)
    let root = value
    while (parent.get(root) !== root) root = parent.get(root)
    let cursor = value
    while (parent.get(cursor) !== cursor) { const next = parent.get(cursor); parent.set(cursor, root); cursor = next }
    return root
  }
  const union = (a, b) => {
    const ra = find(a); const rb = find(b)
    if (ra !== rb) parent.set(rb, ra)
  }
  for (const connection of connections) union(connection.a.id, connection.b.id)
  const groups = new Map()
  for (const { a, b } of connections) {
    const root = find(a.id)
    if (!groups.has(root)) groups.set(root, { endpoints: [], labels: [], ids: new Set() })
    const group = groups.get(root)
    for (const endpoint of [a, b]) {
      if (group.ids.has(endpoint.id)) continue
      group.ids.add(endpoint.id)
      group.endpoints.push(endpoint.ref + '.' + endpoint.label)
      group.labels.push(endpoint.label)
    }
  }
  const used = new Set()
  const names = new Map()
  const clean = (value) => String(value || '').replace(/[^A-Za-z0-9_+.-]+/g, '_').replace(/^_+|_+$/g, '') || 'NET'
  for (const [root, group] of groups) {
    const labels = group.labels
    let name = ''
    const ground = labels.some((label) => /^(?:GND|AGND|DGND|PGND|GROUND|VSS)\d*$/i.test(label))
    if (ground) name = 'GND'
    else {
      const power = labels.find((label) => /^(?:VBUS\d*|VCC\d*|VDD\d*|VIN|VOUT|3V3|3\.3V|5V|\+?3V3|\+?5V)$/i.test(label))
      if (power) {
        name = /^VBUS/i.test(power) ? 'VBUS' : /^3[\.]?3V/i.test(power) ? '3V3' : /^5V$/i.test(power) ? '5V' : power.toUpperCase()
      }
    }
    if (!name) {
      const semantic = group.endpoints.find((endpoint) => {
        const label = endpoint.slice(endpoint.lastIndexOf('.') + 1)
        return !/^(?:pin|p)?\d+$/i.test(label)
      })
      if (semantic) name = clean(semantic.replace('.', '_'))
    }
    if (!name) {
      const first = group.endpoints[0] || 'NET'
      name = clean(first.replace('.', '_'))
    }
    const base = clean(name)
    let unique = base
    let suffix = 2
    while (used.has(unique)) unique = base + '_' + suffix++
    used.add(unique)
    names.set(root, { name: unique, ground, width: Math.max(...labels.map(powerWidthForLabel)) })
  }
  return connections.map((connection) => names.get(find(connection.a.id)))
}

/** 粗略估计器件占板尺寸（mm），用于布局留边，避免大器件压出板边。 */
function estimateSizeMm(component) {
  const type = String(component.type || '').toLowerCase()
  const text = (String(component.footprint || DEFAULT_FOOTPRINT[type] || '') + ' ' + type + ' ' + String(component.standard || '') + ' ' + String(component.value || '') + ' ' + String(component.manufacturerPartNumber || '')).toLowerCase()
  const footprint = String(component.footprint || '').toLowerCase()
  // 这些 footprint 的实际 tscircuit 外框远大于“芯片默认 9 mm”，布局估算必须用真实占位，否则会互相压住。
  if (footprint === 'to-263-5') return 18
  if (footprint === 'to-263') return 17
  if (footprint === 'electrolytic') return 11
  if (footprint === 'smc') return 11
  if (footprint === 'smb') return 8
  if (footprint === 'sot223') return 9
  if (/esp32-s3-mini|esp32-s3-wroom|esp32-wroom|esp32-wrover|esp32-c3-mini|esp32-c6-mini/.test(text)) return 26
  if (/esp8266|esp-12|rak\d{4}|nrf52|sim7600|sim800|a7670/.test(text)) return 24
  // pinrowN 是 2.54 mm 单排，封装与布局必须使用同一个针数。
  const row = /^pinrow(\d+)\b/i.exec(component.footprint || '')
  if (row || type === 'pinheader') return Math.max(4, Number(row?.[1] || component.value) * 2.54 + 2)
  const sizes = { '01005': 1.2, '0201': 1.8, '0402': 2.2, '0603': 2.8, '0805': 3.4, '1206': 4.4, '1210': 4.6, '2010': 6.4, '2512': 7.6 }
  for (const [key, value] of Object.entries(sizes)) if (text.includes(key)) return value
  if (isConnectorComponent(component) && /usb|type-?c/.test(text)) return 12
  if (/jst|terminal|screw/.test(text)) return 10
  if (/soic-?16|sop-?16/.test(text)) return 12
  if (/soic-?8|sop-?8/.test(text)) return 7
  if (/qfn|dfn|lqfn/.test(text)) return 9
  if (/sot-?23/.test(text)) return 4
  if (/pushbutton|button/.test(text)) return 8
  if (type === 'connector') return 10
  if (type === 'chip' || type === 'ic' || type === 'mcu') return 9
  return 6
}

function coordinate(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (!Number.isFinite(Number(value))) throw new Error('器件坐标必须为有效毫米数值。')
  return Number(value)
}

// 以物理脚号选端口。排针不接收自定义脚名，芯片和连接器也可能有多个同名电源脚。
function componentPins(component) {
  const { name, type: inputType, pins, pinLabels } = component
  const type = TYPE_ALIASES[inputType]
  if (pins?.length && pinLabels && Object.keys(pinLabels).length) throw new Error(name + ' 的引脚名只能提供一份。')
  const entries = pins?.length ? pins.map((label, i) => [String(i + 1), label]) : Object.entries(pinLabels || {})
  const labels = {}
  const aliases = new Map()
  let highest = 0
  for (const [key, raw] of entries) {
    const pin = Number(/^(?:pin)?([1-9]\d*)$/i.exec(key)?.[1])
    const label = String(raw ?? '').trim()
    if (!Number.isSafeInteger(pin) || Object.hasOwn(labels, pin)) throw new Error(name + ' 的引脚号无效或重复。' + key)
    if (/^(?:pin)?\d+$/i.test(label) && Number(label.replace(/^pin/i, '')) !== pin) {
      throw new Error(name + ' 的 ' + pin + ' 脚与引脚名 ' + label + ' 冲突。')
    }
    highest = Math.max(highest, pin)
    labels[pin] = label || 'pin' + pin
    if (label) {
      const alias = label.toLowerCase()
      aliases.set(alias, aliases.has(alias) ? null : pin)
    }
  }
  component.pinLabels = entries.length ? labels : null
  const code = packageCode(component.footprint)
  const footprintCount = code === 'sot23' ? 3 : Number(/^(?:pinrow|soic|sop|tssop|ssop|dip|sot23_)-?(\d+)$/i.exec(code || component.footprint || '')?.[1])
  const polarized = type === 'led' || type === 'diode'
  const twoPins = polarized || ['resistor', 'capacitor', 'inductor', 'fuse'].includes(type)
  let count = twoPins ? 2 : type === 'testpoint' ? 1 : footprintCount
  if (type === 'pinheader') {
    count = Number(component.value || footprintCount || highest || 2)
    if (!Number.isInteger(count) || count < 1 || count > 64 || (footprintCount && footprintCount !== count)) {
      throw new Error(name + ' 的排针数量须在 1 至 64 之间且与封装一致。')
    }
    component.value = count
  }
  if (highest > count) throw new Error(name + ' 声明的 ' + highest + ' 脚超出器件引脚范围。')
  return (label) => {
    const alias = label.toLowerCase()
    let pin = aliases.get(alias)
    if (pin === null) throw new Error(name + '.' + label + ' 对应多个引脚，请用具体脚号连接。')
    // P0、P1 也可能是实际端口名。简写 pN 只在没有同名端口时生效。
    if (!pin && /^(?:pin|p)?\d+$/.test(alias)) pin = Number(alias.replace(/^pin|^p/, ''))
    if (!pin && twoPins) {
      if (['anode', 'pos', 'left'].includes(alias)) pin = 1
      if (['cathode', 'neg', 'right'].includes(alias)) pin = 2
    }
    if (pin === undefined && !aliases.size && !count && /^[\w-]+$/.test(label)) return { selector: label, label }
    if (!Number.isSafeInteger(pin) || pin < 1 || pin > count) throw new Error(name + '.' + label + ' 是未知引脚，请核对脚号或名称。')
    let selector = 'pin' + pin
    if (polarized) selector = pin === 1 ? 'anode' : 'cathode'
    else if ((type === 'chip' || type === 'connector') && aliases.get(alias) === pin && !/^pin\d+$/i.test(label)) selector = labels[pin]
    return { selector, pin, label: labels[pin] || selector }
  }
}

function normalizeConnections(components, connections) {
  const refs = new Map()
  for (const component of components) {
    const name = String(component.name || '').trim()
    if (!/^[\w-]+$/.test(name)) throw new Error('器件位号缺失或无效。' + name)
    if (refs.has(name.toLowerCase())) throw new Error('器件位号重复。' + name)
    component.name = name
    component.type = String(component.type || 'resistor').trim().toLowerCase()
    if (!Object.hasOwn(TYPE_ALIASES, component.type)) throw new Error(name + ' 的器件类型不受支持。')
    const identified = identifyComponent({ ...component, ref: name, libId: component.footprint })
    if (identified.issues.length) throw new Error(name + ' ' + identified.issues.join(''))
    if (['resistor', 'capacitor', 'inductor', 'led', 'fuse', 'diode'].includes(component.type) &&
        identified.confidence === 'package' && ['pinheader', 'pinsocket', 'usb', 'terminal', 'bga', 'dip'].includes(identified.kind)) {
      throw new Error(name + ' 的器件类型与所选' + identified.label + '封装不符，请核对后再生成。')
    }
    refs.set(name.toLowerCase(), { name, resolve: componentPins(component) })
  }
  function endpoint(value) {
    const raw = String(value || '').trim()
    const dot = raw.indexOf('.')
    if (dot < 1 || dot === raw.length - 1) throw new Error('连接端点缺少位号或引脚，例如 J1.pin1。' + raw)
    const ref = raw.slice(0, dot)
    const item = refs.get(ref.toLowerCase())
    if (!item) throw new Error('连接引用了未知器件 ' + ref + '。')
    const resolved = item.resolve(raw.slice(dot + 1))
    return { ...resolved, ref: item.name, id: item.name + '.' + (resolved.pin ?? resolved.selector) }
  }
  return connections.map((connection) => {
    const a = endpoint(connection?.from), b = endpoint(connection?.to)
    if (a.id === b.id) throw new Error('连接的两端是同一个引脚 ' + a.id + '。')
    return { a, b, from: a.ref + '.' + a.selector, to: b.ref + '.' + b.selector }
  })
}

/** 生成器件标签；不同器件的必填/枚举属性差异都收在这里。 */
function renderComponent(component, pcbX, pcbY) {
  const { name, type: inputType, pinLabels } = component
  const type = TYPE_ALIASES[inputType]
  const value = component.value === undefined || component.value === null || component.value === '' ? '' : String(component.value)
  const attrs = []
  if (pinLabels && (type === 'chip' || type === 'connector')) attrs.push(' pinLabels={' + JSON.stringify(pinLabels) + '}')
  if (type === 'pinheader') attrs.push(' pinCount={' + value + '}')
  else if (type === 'led') { if (value) attrs.push(' color=' + JSON.stringify(value)) }
  else if (type === 'diode') {
    const allowed = new Set(['standard', 'schottky', 'zener', 'avalanche', 'photo', 'tvs'])
    if (allowed.has(value.toLowerCase())) attrs.push(' variant=' + JSON.stringify(value.toLowerCase()))
  } else if (type === 'chip') {
    const part = String(component.manufacturerPartNumber || value).trim()
    validateChipPins(name, part, pinLabels)
    if (!pinLabels && !component.manufacturerPartNumber) throw new Error('芯片 ' + name + ' 需要提供引脚名称（按引脚号顺序，例如 VIN、GND、EN）。')
    if (part) attrs.push(' manufacturerPartNumber={' + JSON.stringify(part) + '}')
  } else if (type === 'connector') {
    let standard = String(component.standard || '').trim()
    if (/terminal/.test(inputType) && !standard) {
      throw new Error('连接器 ' + name + ' 缺少接线端子规格，请按实际型号选用封装并提供引脚定义，不能自动套用 JST 插座。')
    }
    if (/USB[-_ ]?[AB]\b|(?:MICRO|MINI)[-_ ]?USB/i.test(value) && (!standard || standard === 'usb_c')) {
      throw new Error('连接器 ' + name + ' 与 USB-C 接口标准不符，请按实际接口提供封装和引脚。')
    }
    if (!standard) {
      if (/usb|type-?c/.test(inputType + ' ' + value.toLowerCase())) standard = 'usb_c'
    }
    if (!CONNECTOR_STANDARDS.includes(standard)) throw new Error('连接器 ' + name + ' 需要指定接口标准，可选：' + CONNECTOR_STANDARDS.join('、') + '。')
    attrs.push(' standard=' + JSON.stringify(standard))
  } else if (['resistor', 'capacitor', 'inductor', 'fuse'].includes(type)) {
    if (value) attrs.push(' ' + VALUE_PROP[type] + '=' + JSON.stringify(value))
    // 电容默认带 1mm 去耦最大长度约束，超过就整体跳过自动布线；生成器不知道实际布局，先放宽。
    if (type === 'capacitor') attrs.push(' maxDecouplingTraceLength="100mm"')
  } else if (type === 'pushbutton' || type === 'switch' || type === 'testpoint' || type === 'battery') {
    // 这些器件的参数由封装/内置默认决定。
  }
  const resolvedFootprint = component.footprint ? String(component.footprint) : (DEFAULT_FOOTPRINT[type] || '')
  const footprint = resolvedFootprint ? ' footprint=' + JSON.stringify(resolvedFootprint) : ''
  const x = Number.isFinite(Number(pcbX)) ? ' pcbX={' + Number(pcbX) + '}' : ''
  const y = Number.isFinite(Number(pcbY)) ? ' pcbY={' + Number(pcbY) + '}' : ''
  const angle = coordinate(component.rotation) ?? 0
  const rotation = angle ? ' pcbRotation={' + angle + '}' : ''
  return '    <' + type + ' name=' + JSON.stringify(name) + attrs.join('') + footprint + x + y + rotation + ' />'
}

function normalizedCircuit(spec) {
  const board = spec && spec.board ? spec.board : {}
  const layers = board.layers === undefined || board.layers === null || board.layers === '' ? 2 : Number(board.layers)
  if (!Number.isInteger(layers) || layers < 2 || layers > 32) throw new Error('铜层数必须是 2 到 32 的整数。')
  // tscircuit 当前只接受 1/2/4/6/8/10 层；超过 10 层先按 10 层生成，随后在 KiCad 层表上扩展。
  const tscLayers = layers > 10 ? 10 : layers
  const components = Array.isArray(spec.components) ? spec.components.map((c) => ({ ...c })) : []
  if (!components.length) throw new Error('电路描述至少需要一个器件。')
  const connections = normalizeConnections(components, Array.isArray(spec.connections) ? spec.connections : [])
  return { board, layers, components, connections, tscLayers }
}

function basicFootprint(component) {
  const footprint = component.footprint || DEFAULT_FOOTPRINT[component.type] || ''
  const passive = /^(?:01005|0201|0402|0603|0805|1206|1210|2010|2512)$/.test(footprint)
  const pinrow = Number(/^pinrow(\d+)\b/i.exec(footprint)?.[1] || (component.type === 'pinheader' ? component.value : 0))
  return { footprint, passive, pinrow }
}

// 以未布线的封装样本读取端口坐标。等效封装只渲染一次，通用贴片和排针直接按已知尺寸计算。
export async function planCircuitLayout(spec, rules = {}, validateIntent = false) {
  const circuit = normalizedCircuit(spec)
  const samples = new Map(), names = new Map(), measured = new Map()
  if (validateIntent || circuit.components.some((p) => coordinate(p.pcbX) == null || coordinate(p.pcbY) == null)) {
    for (const component of circuit.components) {
      const { footprint, passive, pinrow } = basicFootprint(component)
      if (passive || pinrow) continue
      const key = JSON.stringify([component.type, footprint, component.standard, component.rotation, component.pinLabels,
        footprint ? null : component.manufacturerPartNumber || component.value])
      if (!samples.has(key)) samples.set(key, component)
      names.set(component, samples.get(key).name)
    }
  }
  if (samples.size) {
    const cols = Math.ceil(Math.sqrt(samples.size))
    const side = cols * 80
    const lines = [...samples.values()].map((p, i) => renderComponent(p, 40 + i % cols * 80 - side / 2, 40 + Math.floor(i / cols) * 80 - side / 2))
    const engine = await loadEngine()
    const elements = await engine.runTscircuitCode('export default () => (<board width="' + side + 'mm" height="' + side + 'mm" routingDisabled={true}>\n' + lines.join('\n') + '\n</board>)')
    const geometry = footprintGeometry(elements)
    for (const [part, name] of names) measured.set(part, geometry.get(name))
  }
  return renderCircuit(spec, rules, circuit, measured, validateIntent)
}

export function specToTscircuitCode(spec, rules = {}) {
  return renderCircuit(spec, rules, normalizedCircuit(spec), new Map()).code
}

function renderCircuit(spec, rules, circuit, geometry, validateIntent) {
  const { board, layers, tscLayers, components, connections } = circuit
  // 走线搜索前确定过孔外径，避免布线后增大孔环侵占邻网间距。
  const mm = (value, fallback) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback
  // 结构化生成要同时满足导出工程默认网络类、板级约束与插件检查阈值。
  const drill = Math.max(0.3, mm(rules.minDrillMm, 0.3))
  const ring = Math.max(0.15, mm(rules.minAnnularRingMm, 0.15))
  const viaDiameter = Math.ceil((drill + 2 * ring) * 1000 - 1e-9) / 1000
  const clearance = Math.max(0.25, mm(rules.minClearanceMm, 0.25))
  const widthMm = Math.max(0.2, mm(rules.minTraceWidthMm, 0.2))
  const viaPadClearance = Math.max(0.3, mm(rules.minViaPadClearanceMm, 0.3))
  const tracePadClearance = Math.max(0.3, mm(rules.minTracePadClearanceMm, 0.3))
  const limits = {
    minViaHoleDiameter: drill,
    minViaPadDiameter: viaDiameter,
    minTraceWidth: widthMm,
    nominalTraceWidth: widthMm,
    // 封装内焊盘间距由封装本身决定，USB-C 等细间距器件无法满足走线级 0.25 mm。
    minPadEdgeToPadEdgeClearance: Math.min(0.1, clearance),
    minTraceToHoleEdgeClearance: clearance,
    minTraceToPadEdgeClearance: tracePadClearance,
    minViaEdgeToPadEdgeClearance: viaPadClearance,
    minBoardEdgeClearance: Math.max(0.3, mm(rules.minEdgeClearanceMm, 0.3)),
  }
  const parts = components.map((component) => {
    const { footprint, passive, pinrow } = basicFootprint(component)
    const rf = isRfModule(component), connector = isConnectorComponent(component)
    const measured = geometry.get(component)
    const angle = coordinate(component.rotation) ?? 0
    const size = estimateSizeMm(component)
    const body = rf ? moduleBodySize(component) : null
    const swap = Math.abs(angle % 180) === 90
    const useMeasured = measured && !rf && angle % 90 === 0
    const w = body?.w ?? (useMeasured ? Math.max(2, (swap ? measured.h : measured.w) + 0.6) : size)
    const h = body?.h ?? (useMeasured ? Math.max(2, (swap ? measured.w : measured.h) + 0.6)
      : pinrow ? 3 : passive ? Math.max(1.6, size * 0.7) : size)
    return {
      component, w, h, angle, rf, pinrow, footprint, measured,
      x: coordinate(component.pcbX), y: coordinate(component.pcbY),
      edge: rf || connector, ic: !connector && ['chip', 'opamp', 'mosfet', 'transistor'].includes(TYPE_ALIASES[component.type]),
      clearance: rf ? 3 : connector ? mm(rules.connectorReworkClearanceMm, 2) + 0.35 : 0,
    }
  })
  const nets = connectionNets(connections)
  const intent = validateIntent ? pinIntent(parts, connections, nets) : null
  const compact = spec.compactLayout ?? (components.length >= 8)
  const { layout, width, height, metrics } = planPlacement(parts, connections, nets, board, {
    margin: Math.max(1, limits.minBoardEdgeClearance),
    // 紧凑模式也要满足铜距和返修空间，不能靠降低规则阈值缩板。
    gap: Math.max(compact ? 0.9 : 1.4, clearance * 2 + widthMm, tracePadClearance * 2 + widthMm),
  })
  const attrs = Object.entries(limits).map(([key, value]) => key + '={' + value + '}').join(' ')
  const lines = ['export default () => (', '  <board width="' + width + 'mm" height="' + height + 'mm"' + ([1, 2, 4, 6, 8, 10].includes(tscLayers) ? ' layers={' + tscLayers + '}' : '') + ' ' + attrs + ' defaultViaTenting="both_sides" isViaInPadAllowed={false} defaultTraceWidth={' + widthMm + '}>']
  for (const component of components) {
    const auto = layout.get(component)
    const x = coordinate(component.pcbX) ?? auto?.x
    const y = coordinate(component.pcbY) ?? auto?.y
    lines.push(renderComponent(component, x, y))
    if (isRfModule(component) && Number.isFinite(Number(x)) && Number.isFinite(Number(y))) {
      const body = auto
      const keepoutWidth = Math.max(4, body.w - 2.8)
      const keepoutHeight = Math.max(4, body.h - 2.8)
      lines.push('    <keepout shape="rect" pcbX={' + Number(x) + '} pcbY={' + Number(y) + '} width={' + keepoutWidth + '} height={' + keepoutHeight + '} layers={["top"]} excludeRefs={[' + JSON.stringify('.' + component.name) + ']} />')
    }
  }
  connections.forEach(({ from, to }, index) => {
    const { width, name } = nets[index]
    const thickness = width > widthMm ? ' thickness={' + width + '}' : ''
    lines.push('    <trace name=' + JSON.stringify(name) + ' from=' + JSON.stringify('.' + from.replace('.', ' > .')) + ' to=' + JSON.stringify('.' + to.replace('.', ' > .')) + thickness + ' />')
  })
  lines.push('  </board>', ')', '')
  return { code: lines.join('\n'), board: { width, height, layers }, intent, metrics, hasRf: parts.some((part) => part.rf) }
}

function countTypes(circuitJson) {
  const counts = {}
  for (const element of circuitJson) counts[element.type] = (counts[element.type] || 0) + 1
  return counts
}

/**
 * 跑 tscircuit 代码并转 KiCad 三件套。
 * @param {{ code: string, name: string }} input
 * @returns {Promise<{ circuitJson: unknown[], counts: Record<string, number>, kicad: { sch: string, pcb: string, pro: string } }>}
 */
export async function buildCircuit(input) {
  const code = String(input && input.code ? input.code : '').trim()
  if (!code) throw new Error('缺少电路描述。')
  const name = String(input.name || 'circuit').replace(/[^\p{L}\p{N}._-]+/gu, '-')
  const engine = await loadEngine()
  const started = Date.now()
  const circuitJson = await engine.runTscircuitCode(code)
  const netLabels = new Map()
  for (const element of circuitJson) {
    if (element && element.type === 'schematic_net_label' && element.source_net_id) netLabels.set(element.source_net_id, String(element.text || ''))
  }
  for (const element of circuitJson) {
    if (element && element.type === 'source_trace' && element.name) {
      const label = netLabels.get(element.subcircuit_connectivity_map_key)
      element.display_name = label ? String(label) : '/' + String(element.name)
    }
  }
  if (!Array.isArray(circuitJson) || !circuitJson.length) throw new Error('电路生成没有产出结果，请检查器件与连接描述后重试。')
  const counts = countTypes(circuitJson)
  // 网络标签的上下箭头只表示绘图朝向。将它当供电器件会凭空增加悬空的电源输入脚。
  const labels = circuitJson.map((item) => {
    if (item.type !== 'schematic_net_label' || !/^rail_(up|down)$/.test(item.symbol_name)) return item
    const { symbol_name, ...label } = item
    return label
  })
  const sch = new engine.CircuitJsonToKicadSchConverter(labels)
  sch.runUntilFinished()
  const pcb = new engine.CircuitJsonToKicadPcbConverter(circuitJson)
  pcb.runUntilFinished()
  const pro = new engine.CircuitJsonToKicadProConverter(circuitJson, {
    projectName: name,
    schematicFilename: name + '.kicad_sch',
    pcbFilename: name + '.kicad_pcb',
  })
  pro.runUntilFinished()
  const warnings = circuitJson
    .filter((element) => String(element.type).endsWith('warning'))
    .map((element) => String(element.message || element.type).slice(0, 200))
  return {
    circuitJson,
    counts,
    warnings,
    evalMs: Date.now() - started,
    kicad: { sch: sch.getOutputString(), pcb: pcb.getOutputString(), pro: pro.getOutputString() },
  }
}

export const ENGINE_NOTES = 'tscircuit (MIT) + circuit-json-to-kicad (MIT)；引擎在构建期打包为单文件，运行时不需要 npm 安装。'
