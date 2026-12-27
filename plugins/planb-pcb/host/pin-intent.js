import { randomUUID } from 'node:crypto'
import { atom, child, children, nodes, parseSexpr } from './sexpr.js'
import { parseKicadPcb } from './kicad-pcb.js'
import { parseKicadSchematic } from './kicad-schematic.js'
import { comparePins } from './schematic-nets.js'

const keyOf = (p) => p.ref + '.' + p.pin
const supply = /^(?:[ADP]?GND|GROUND|VSS|VCC|VDD|VBUS|VBAT|VIN|VS|AVDD|DVDD|VREF[+-]|\+?\d+V)\d*$/i

// 器件名、别名、脚号已在生成入口归一化。只允许按物理脚号逐项声明，不把缺失的连接推断为留空。
export function pinIntent(parts, connections, nets) {
  const wired = new Map(), unused = new Map(), missing = []
  const active = new Set()
  for (const [index, { a, b }] of connections.entries()) {
    for (const endpoint of [a, b]) {
      if (!endpoint.pin) throw new Error(endpoint.id + ' 没有唯一的物理脚号，请提供引脚名与脚号的对应关系。')
      wired.set(endpoint.id, nets[index].name)
      active.add(endpoint.ref)
    }
  }
  for (const { component, measured, pinrow, footprint } of parts) {
    const { name, pinLabels, noConnect = {} } = component
    if (!noConnect || typeof noConnect !== 'object' || Array.isArray(noConnect)) throw new Error(name + ' 需按脚号逐项填写允许悬空的依据。')
    const pins = new Set([...Object.keys(pinLabels || {}), ...[...(measured?.offsets.keys() || [])].map(String)])
    const count = pinrow || Number(/^(?:soic|sop|tssop|dip)-?(\d+)$/i.exec(footprint)?.[1]) ||
      (['resistor', 'capacitor', 'diode', 'led', 'inductor', 'fuse'].includes(component.type) ? 2 : 0)
    if (count > 4096) throw new Error(name + ' 引脚数超限，请核对封装。')
    for (let n = 1; n <= count; n++) pins.add(String(n))
    for (const [number, reason] of Object.entries(noConnect)) {
      const key = name + '.' + number
      if (!/^[1-9]\d*$/.test(number) || !pins.has(number) || typeof reason !== 'string' || !reason.trim()) {
        throw new Error(key + ' 的留空声明缺少有效脚号或依据。')
      }
      if (wired.has(key)) throw new Error(key + ' 已连接，不能同时声明为未使用脚。')
      if (supply.test(pinLabels?.[number] || '')) throw new Error(key + ' 为供电或接地脚，请核对引脚定义并连接。')
      unused.set(key, reason.trim())
    }
    for (const number of pins) {
      const key = name + '.' + number
      if (!wired.has(key) && !unused.has(key)) missing.push(key + (pinLabels?.[number] ? '（' + pinLabels[number] + '）' : ''))
    }
    if (!active.has(name) && (!pins.size || Object.keys(noConnect).length)) throw new Error(name + ' 没有任何有效连接，请核对连接表。')
  }
  if (missing.length) throw new Error('布线前发现 ' + missing.length + ' 个引脚缺少连接定义。' + missing.join('、') +
    '。请补齐连接。仅对经器件手册和使用场景确认可悬空的脚，按物理脚号填写 noConnect 及依据。')
  return { wired, unused }
}

// 同一封装可能有多个同号铜焊盘。双向对账，既不允许漏脚、拆网，也不允许并网。
export function verifyPinIntent(intent, pcb, final = false) {
  const forward = new Map(), reverse = new Map(), seen = new Set(), errors = new Set()
  for (const pad of pcb.pins) {
    const key = keyOf(pad), net = pad.net
    const group = intent.wired.get(key)
    if (intent.unused.has(key)) {
      if (final ? !net?.startsWith('unconnected-(') || seen.has(key) || reverse.has(net) : Boolean(net)) errors.add(key)
      if (net) reverse.set(net, key)
    } else if (!group || !net || net.startsWith('unconnected-(') ||
      (forward.has(group) && forward.get(group) !== net) || (reverse.has(net) && reverse.get(net) !== group)) {
      errors.add(key)
    } else {
      forward.set(group, net)
      reverse.set(net, group)
    }
    seen.add(key)
  }
  for (const key of [...intent.wired.keys(), ...intent.unused.keys()]) if (!seen.has(key)) errors.add(key)
  if (errors.size) throw new Error('封装焊盘与输入连接不一致。请核对脚号、缺失焊盘或错误并网。' + [...errors].join('、'))
}

// 仅处理新生成的单页原理图。原来的交叉导线或局部与全局标签混用导致拓扑不符时，
// 按已独立核对的端点生成带网络名的短引线。已有工程、用户代码和层次图不经过这里。
function rebuildConnections(text, schematic, pins, nets, unused) {
  const spans = new WeakMap()
  const root = parseSexpr(text, null, (node, start, end) => spans.set(node, { start, end }))
  if (schematic.hasBus || children(root, 'sheet').length || schematic.symbols.some((s) => s.ref.startsWith('#'))) {
    throw new Error('原理图包含总线、层次图或电源符号，无法自动重建连接。')
  }
  const replacing = new Set(['label', 'global_label', 'wire', 'junction', 'no_connect'])
  const chunks = []
  let cursor = 0
  for (const node of nodes(root)) {
    if (!replacing.has(node.name)) continue
    const { start, end } = spans.get(node)
    chunks.push(text.slice(cursor, start))
    cursor = end
  }
  chunks.push(text.slice(cursor, text.lastIndexOf(')')))
  const anchors = new Set()
  const point = (x, y) => Number(x.toFixed(6)) + ' ' + Number(y.toFixed(6))
  const uuid = () => ' (uuid "' + randomUUID() + '"))\n'
  for (const [key, pin] of pins) {
    const start = point(pin.x, pin.y)
    if (anchors.has(start)) throw new Error(key + ' 与其他引脚重叠，无法安全重建原理图。')
    anchors.add(start)
    if (unused.has(key)) {
      chunks.push('  (no_connect (at ' + start + ')' + uuid())
      continue
    }
    const net = nets.get(key)
    if (!net || !/^\/?[\w.+-]+$/.test(net)) throw new Error(key + ' 缺少可核对的网络名。')
    const dx = Math.sign(pin.x - pin.x2), dy = Math.sign(pin.y - pin.y2)
    if (Math.abs(dx) + Math.abs(dy) !== 1) throw new Error(key + ' 引脚方向无法确定。')
    const end = point(pin.x + dx * 1.27, pin.y + dy * 1.27)
    const angle = dx ? dx > 0 ? 0 : 180 : dy > 0 ? 270 : 90
    const label = net.startsWith('/') ? 'label ' + JSON.stringify(net.slice(1)) : 'global_label ' + JSON.stringify(net) + ' (shape passive)'
    chunks.push('  (wire (pts (xy ' + start + ') (xy ' + end + ')) (stroke (width 0) (type default))' + uuid())
    chunks.push('  (' + label + ' (at ' + end + ' ' + angle + ') (effects (font (size 1 1)) (justify ' +
      (angle === 180 || angle === 270 ? 'right' : 'left') + '))' + uuid())
  }
  return chunks.join('') + ')\n'
}

export function prepareConnections({ sch, pcb }, intent) {
  const parsed = parseKicadPcb(pcb).pcb
  verifyPinIntent(intent, parsed)
  const { schematic } = parseKicadSchematic(sch)
  const refs = new Set(parsed.footprints.map((fp) => fp.ref))
  const nets = new Map(parsed.pins.map((p) => [keyOf(p), p.net]))
  const pins = new Map()
  for (const pin of schematic.items) {
    if (pin.t !== 'pin' || !refs.has(pin.ref)) continue
    const key = keyOf(pin)
    if (pins.has(key) || !nets.has(key)) throw new Error('原理图引脚重复或与封装不符。' + key)
    if (intent.unused.has(key) && supply.test(pin.name)) throw new Error(key + ' 为供电或接地脚，不能悬空。')
    pins.set(key, pin)
  }
  for (const key of nets.keys()) if (!pins.has(key)) throw new Error('原理图缺少封装对应的引脚。' + key)
  const matches = (sheet) => {
    const result = comparePins({ schematic: sheet, pcb: parsed }, refs)
    return !result.pins.length && result.checked === nets.size
  }
  if (!intent.unused.size && matches(schematic)) return sch
  const updated = rebuildConnections(sch, schematic, pins, nets, intent.unused)
  if (!matches(parseKicadSchematic(updated).schematic)) throw new Error('原理图端点与输入网络仍有差异，请检查符号位置和引脚映射。')
  return updated
}

// 只给显式留空且原生网表确认独立的单脚写回网络，不能借机改动已接入的铜线。
export function syncIsolatedPads(text, unused, list) {
  const names = new Map()
  for (const { name, pins } of list.nets) {
    if (pins.length === 1 && unused.has(keyOf(pins[0])) && name.startsWith('unconnected-(')) names.set(keyOf(pins[0]), name)
  }
  if (names.size !== unused.size) throw new Error('原生网表中的独立引脚与留空声明不一致。')
  const spans = new WeakMap()
  const root = parseSexpr(text, null, (node, start, end) => spans.set(node, { start, end }))
  const table = children(root, 'net')
  const numbered = table.length || Number(atom(child(root, 'version'), 0)) < 20260000
  let next = table.reduce((n, row) => Math.max(n, Number(atom(row, 0)) + 1), 1)
  const declarations = [], edits = []
  for (const fp of children(root, 'footprint')) {
    const ref = atom(children(fp, 'property').find((p) => atom(p, 0) === 'Reference'), 1)
    for (const pad of children(fp, 'pad')) {
      const key = ref + '.' + atom(pad, 0)
      if (!names.has(key)) continue
      if (child(pad, 'net')) throw new Error(key + ' 已被分配网络，无法设置留空。')
      const label = JSON.stringify(names.get(key))
      const value = '(net ' + (numbered ? next++ + ' ' : '') + label + ')'
      if (numbered) declarations.push(value)
      edits.push({ offset: spans.get(pad).end - 1, value })
      names.delete(key)
    }
  }
  if (names.size) throw new Error('没有找到对应的独立焊盘。' + [...names.keys()].join('、'))
  if (declarations.length) edits.unshift({ offset: spans.get(child(root, 'footprint')).start, value: declarations.join('\n') + '\n' })
  let cursor = 0
  const output = []
  for (const { offset, value } of edits) {
    output.push(text.slice(cursor, offset), ' ' + value)
    cursor = offset
  }
  return output.join('') + text.slice(cursor)
}
