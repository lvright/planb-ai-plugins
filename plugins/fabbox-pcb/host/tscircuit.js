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

const here = path.dirname(fileURLToPath(import.meta.url))
const ENGINE_ARCHIVE = path.join(here, 'engine', 'tscircuit.bundle.cjs.gz')
const requireFromHere = createRequire(import.meta.url)

let enginePromise = null

/** 引擎缓存目录：engine.cjs + 一个给 STEP 转换器用的 gltf 占位模块（器件 3D 模型不参与导出）。 */
function engineDirFor(archive) {
  const hash = crypto.createHash('sha1').update(fs.readFileSync(archive)).digest('hex').slice(0, 12)
  return path.join(os.tmpdir(), 'fabbox-pcb-engine-' + hash)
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
    if (!fs.existsSync(ENGINE_ARCHIVE)) throw new Error('缺少 tscircuit 引擎包：' + ENGINE_ARCHIVE)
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
    if (!loaded || typeof loaded.runTscircuitCode !== 'function') throw new Error('tscircuit 引擎导出不完整')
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

function esc(text) {
  return String(text || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ')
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

/** 粗略估计器件占板尺寸（mm），用于布局留边，避免大器件压出板边。 */
function estimateSizeMm(component) {
  const type = String(component.type || '').toLowerCase()
  const text = (String(component.footprint || '') + ' ' + type + ' ' + String(component.standard || '')).toLowerCase()
  const sizes = { '01005': 1.2, '0201': 1.8, '0402': 2.2, '0603': 2.8, '0805': 3.4, '1206': 4.4, '1210': 4.6, '2010': 6.4, '2512': 7.6 }
  for (const [key, value] of Object.entries(sizes)) if (text.includes(key)) return value
  if (/usb|type-?c/.test(text)) return 12
  if (/jst|terminal|screw/.test(text)) return 10
  if (/soic-?16|sop-?16/.test(text)) return 12
  if (/soic-?8|sop-?8/.test(text)) return 7
  if (/qfn|dfn|lqfn/.test(text)) return 9
  if (/sot-?23/.test(text)) return 4
  if (/pushbutton|button/.test(text)) return 8
  if (/pinrow(\d+)/.test(text)) {
    const count = Number((text.match(/pinrow(\d+)/) || [])[1] || 2)
    return Math.max(4, count * 2.54 + 2)
  }
  if (type === 'connector') return 10
  if (type === 'chip' || type === 'ic' || type === 'mcu') return 9
  return 6
}

function pinLabelsProp(component) {
  const explicit = component.pinLabels && typeof component.pinLabels === 'object' ? component.pinLabels : null
  const pins = Array.isArray(component.pins) ? component.pins.map((pin) => String(pin)) : []
  if (explicit) {
    const entries = Object.entries(explicit).map(([pin, label]) => JSON.stringify(pin) + ':' + JSON.stringify(String(label)))
    return ' pinLabels={{' + entries.join(',') + '}}'
  }
  if (pins.length) {
    const entries = pins.map((label, index) => (index + 1) + ':' + JSON.stringify(label))
    return ' pinLabels={{' + entries.join(',') + '}}'
  }
  return ''
}

/** 生成器件标签；不同器件的必填/枚举属性差异都收在这里。 */
function renderComponent(component, pcbX, pcbY) {
  const inputType = String(component.type || 'resistor').trim().toLowerCase()
  const type = TYPE_ALIASES[inputType] || inputType
  const name = String(component.name || '').trim()
  const value = component.value === undefined || component.value === null || component.value === '' ? '' : String(component.value)
  const attrs = []
  if (type === 'pinheader') attrs.push(' pinCount={' + Math.max(1, Math.min(64, Math.round(Number(value) || 2))) + '}')
  else if (type === 'led') { if (value) attrs.push(' color=' + JSON.stringify(value)) }
  else if (type === 'diode') {
    const allowed = new Set(['standard', 'schottky', 'zener', 'avalanche', 'photo', 'tvs'])
    if (allowed.has(value.toLowerCase())) attrs.push(' variant=' + JSON.stringify(value.toLowerCase()))
  } else if (type === 'chip') {
    const labels = pinLabelsProp(component)
    if (!labels && !component.manufacturerPartNumber) throw new Error('芯片 ' + name + ' 需要 pins（引脚名数组）或 pinLabels（引脚号→名称），例如 pins: ["VIN","GND","EN"]。')
    if (labels) attrs.push(labels)
    if (component.manufacturerPartNumber) attrs.push(' manufacturerPartNumber=' + JSON.stringify(String(component.manufacturerPartNumber)))
  } else if (type === 'connector') {
    const labels = pinLabelsProp(component)
    if (labels) attrs.push(labels)
    let standard = String(component.standard || '').trim()
    if (!standard) {
      if (/usb|type-?c/.test(inputType + ' ' + value.toLowerCase())) standard = 'usb_c'
      else if (/terminal|screw/.test(inputType)) standard = 'jst_ph'
    }
    if (!CONNECTOR_STANDARDS.includes(standard)) throw new Error('连接器 ' + name + ' 需要 standard，可选：' + CONNECTOR_STANDARDS.join('、'))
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
  return '    <' + type + ' name=' + JSON.stringify(name) + attrs.join('') + footprint + x + y + ' />'
}

/**
 * 把结构化电路 spec 转成 tscircuit TSX 代码。
 * @param {Record<string, unknown>} spec {board, components, connections}
 */
export function specToTscircuitCode(spec) {
  const board = spec && spec.board ? spec.board : {}
  const width = Number(board.width)
  const height = Number(board.height)
  if (!(width > 0) || !(height > 0)) throw new Error('电路 spec 需要 board.width / board.height（mm）。')
  const layers = Number(board.layers)
  const components = Array.isArray(spec.components) ? spec.components : []
  if (!components.length) throw new Error('电路 spec 需要至少一个 components 条目。')
  const connections = Array.isArray(spec.connections) ? spec.connections : []
  const lines = ['export default () => (', '  <board width="' + width + 'mm" height="' + height + 'mm"' + ([2, 4, 6, 8, 10].includes(layers) ? ' layers={' + layers + '}' : '') + '>']
  // 未给坐标的器件：按网表构建关系图，用谱排序（Fiedler 向量）让相连器件尽量相邻，再一行/多行摆放。
  const unplaced = components.filter((component) => !Number.isFinite(Number(component.pcbX)) || !Number.isFinite(Number(component.pcbY)))
  const layout = new Map()
  if (unplaced.length) {
    const byName = new Map()
    const names = []
    for (const component of unplaced) {
      const name = String(component.name || '').trim()
      if (!name) continue
      names.push(name)
      byName.set(name, component)
    }
    const index = new Map(names.map((name, i) => [name, i]))
    const adjacency = names.map(() => new Map())
    for (const connection of connections) {
      const fromRef = String(connection.from || '').split('.')[0].trim()
      const toRef = String(connection.to || '').split('.')[0].trim()
      const a = index.get(fromRef)
      const b = index.get(toRef)
      if (a === undefined || b === undefined || a === b) continue
      adjacency[a].set(b, (adjacency[a].get(b) || 0) + 1)
      adjacency[b].set(a, (adjacency[b].get(a) || 0) + 1)
    }
    // 谱排序：在拉普拉斯矩阵上做正交于常数向量的幂迭代，近似第二小特征向量。
    const n = names.length
    const degree = adjacency.map((row) => [...row.values()].reduce((sum, w) => sum + w, 0))
    const maxDegree = Math.max(1, ...degree)
    const alpha = 0.9 / (maxDegree * 2)
    let vector = names.map((_, i) => (i === 0 ? 1 : Math.sin(i * 1.7) + 0.5))
    for (let iteration = 0; iteration < 80; iteration += 1) {
      const next = vector.map((value, i) => {
        let laplacian = degree[i] * value
        for (const [j, weight] of adjacency[i]) laplacian -= weight * vector[j]
        return value - alpha * laplacian
      })
      const mean = next.reduce((sum, value) => sum + value, 0) / Math.max(1, next.length)
      for (let i = 0; i < next.length; i += 1) next[i] -= mean
      const norm = Math.sqrt(next.reduce((sum, value) => sum + value * value, 0)) || 1
      vector = next.map((value) => value / norm)
    }
    const orderedNames = [...names].sort((a, b) => vector[index.get(a)] - vector[index.get(b)])
    // 布局按“紧凑网格”排：间距有上限，整体居中，避免器件被拉满整块板导致稀疏和超长走线。
    const aspect = width / Math.max(1, height)
    const maxSize = Math.max(...orderedNames.map((name) => estimateSizeMm(byName.get(name))), 6)
    const slot = Math.max(10, maxSize + 4)
    let columns = Math.max(1, Math.ceil(Math.sqrt(n * aspect)))
    while (columns > 1 && (columns - 1) * slot + maxSize > width - 6) columns -= 1
    const rows = Math.max(1, Math.ceil(n / columns))
    // 大器件（USB/继电器/排针）要按尺寸留间距，否则中心距小于器件宽度会叠在一起导致自动布线失败。
    const spacingX = Math.min(slot, Math.max(7, (width - 12) / Math.max(1, columns - 1) || slot))
    const spacingY = Math.min(slot, Math.max(7, (height - 12) / Math.max(1, rows - 1) || slot))
    orderedNames.forEach((name, i) => {
      const component = byName.get(name)
      const row = Math.floor(i / columns)
      const rawColumn = i % columns
      const column = row % 2 === 0 ? rawColumn : columns - 1 - rawColumn
      const margin = Math.min(Math.max(5, estimateSizeMm(component) / 2 + 3), Math.min(width, height) / 2 - 1)
      const limitX = Math.max(0, width / 2 - margin)
      const limitY = Math.max(0, height / 2 - margin)
      const rawX = (column - (columns - 1) / 2) * spacingX
      const rawY = ((rows - 1) / 2 - row) * spacingY
      const x = Math.max(-limitX, Math.min(limitX, rawX))
      const y = Math.max(-limitY, Math.min(limitY, rawY))
      layout.set(component, { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })
    })
  }
  for (const component of components) {
    const name = String(component.name || '').trim()
    if (!name) throw new Error('器件缺少 name。')
    const auto = layout.get(component)
    const x = Number.isFinite(Number(component.pcbX)) ? Number(component.pcbX) : auto ? auto.x : null
    const y = Number.isFinite(Number(component.pcbY)) ? Number(component.pcbY) : auto ? auto.y : null
    lines.push(renderComponent(component, x, y))
  }
  // 两脚器件的引脚名不都是 pin1/pin2：LED/二极管是 anode/cathode，统一在这里归一。
  const pinAlias = new Map()
  for (const component of components) {
    const name = String(component.name || '').trim()
    const type = String(component.type || 'resistor').trim()
    if (!name) continue
    if (type === 'led' || type === 'diode') {
      pinAlias.set(name + '.pin1', name + '.anode')
      pinAlias.set(name + '.pin2', name + '.cathode')
      pinAlias.set(name + '.pos', name + '.anode')
      pinAlias.set(name + '.neg', name + '.cathode')
    }
  }
  const normalizePin = (value) => pinAlias.get(value) || value
  for (const connection of connections) {
    const from = normalizePin(String(connection.from || '').trim())
    const to = normalizePin(String(connection.to || '').trim())
    if (!from || !to) continue
    lines.push('    <trace from=' + JSON.stringify('.' + from.replace('.', ' > .')) + ' to=' + JSON.stringify('.' + to.replace('.', ' > .')) + ' />')
  }
  lines.push('  </board>', ')', '')
  return lines.join('\n')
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
  if (!code) throw new Error('缺少 tscircuit 代码。')
  const name = String(input.name || 'circuit').replace(/[^\p{L}\p{N}._-]+/gu, '-')
  const engine = await loadEngine()
  const started = Date.now()
  const circuitJson = await engine.runTscircuitCode(code)
  if (!Array.isArray(circuitJson) || !circuitJson.length) throw new Error('tscircuit 没有产出 circuit-json。')
  const counts = countTypes(circuitJson)
  const sch = new engine.CircuitJsonToKicadSchConverter(circuitJson)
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