import { randomUUID } from 'node:crypto'
import { atom, child, children, parseSexpr } from './sexpr.js'
import { parseKicadSchematic } from './kicad-schematic.js'
import { parseKicadPcb } from './kicad-pcb.js'
import { comparePins } from './schematic-nets.js'

function field(node, key) {
  const fields = children(node, 'property').filter((p) => atom(p, 0) === key)
  return fields.length === 1 ? fields[0] : null
}

function byRef(nodes) {
  const result = new Map()
  for (const node of nodes) {
    const ref = atom(field(node, 'Reference'), 1)
    if (ref && !ref.startsWith('#')) result.set(ref, result.has(ref) ? null : node)
  }
  return result
}

// 仅处理新生成的工程。转换器用端点选择器作匿名网络名，原生软件会按引脚另取名称。
export function alignGeneratedProject(sch, pcb) {
  const spans = new WeakMap()
  const dimensions = new WeakMap()
  const netFields = []
  const board = parseSexpr(pcb, (name, items, start, end) => {
    if (name === 'property' && items.length === 2) spans.set(items, { start, end })
    if (name === 'size' && typeof items.at(-1) === 'number') {
      if (!dimensions.has(items)) dimensions.set(items, [])
      dimensions.get(items).push({ start, end, value: items.at(-1) })
    }
    if (name === 'net' && items.length === 2 && typeof items[1] === 'string') netFields.push({ start, end, name: items[1] })
  })
  const symbols = byRef(children(parseSexpr(sch), 'symbol'))
  const footprints = byRef(children(board, 'footprint'))
  const edits = [], refs = new Set()
  for (const [ref, fp] of footprints) {
    const symbol = symbols.get(ref)
    if (!fp || !symbol) continue
    refs.add(ref)
    const from = atom(field(symbol, 'Description'), 1)
    const target = field(fp, 'Description')
    const span = spans.get(target?.items)
    if (span && from && atom(target, 1) === '') edits.push({ ...span, value: from })
    for (const text of children(fp, 'fp_text')) {
      if (!['F.SilkS', 'B.SilkS'].includes(atom(child(text, 'layer'), 0))) continue
      const size = child(text, 'effects', 'font', 'size')
      const dims = dimensions.get(size?.items)
      if (dims?.length !== 2 || dims[0].value !== dims[1].value || dims[0].value >= 0.8 || dims[0].value <= 0) continue
      for (const dim of dims) edits.push({ ...dim, value: 0.8 })
    }
  }
  const { schematic } = parseKicadSchematic(sch)
  const parsed = parseKicadPcb(pcb)
  const check = comparePins({ schematic, pcb: parsed.pcb }, refs)
  const labels = []
  if (!schematic.hasBus && !check.pins.length && check.checked === parsed.pcb.pins.length &&
      refs.size === footprints.size && refs.size === symbols.size && !schematic.items.some((i) => i.t === 'label')) {
    const pins = new Map(schematic.items.filter((i) => i.t === 'pin').map((i) => [JSON.stringify([i.ref, i.pin]), i]))
    const names = new Map()
    const reserved = new Set(parsed.pcb.nets.map((n) => n.name))
    const candidates = new Map()
    for (const pad of parsed.pcb.pins) {
      if (!/^\.[\w-]+ > \.[\w-]+(?: to \.[\w-]+ > \.[\w-]+)+$/.test(pad.net)) continue
      if (!candidates.has(pad.net)) candidates.set(pad.net, [])
      candidates.get(pad.net).push(pad)
    }
    for (const [net, group] of candidates) {
      if (group.length < 2) continue
      const { ref, pin } = group[0]
      const anchor = pins.get(JSON.stringify([ref, pin]))
      if (!anchor || !/^[\w-]+$/.test(ref) || !/^[\w-]+$/.test(pin)) continue
      const label = 'N_' + ref + '_' + pin
      if (reserved.has('/' + label)) continue
      reserved.add('/' + label)
      names.set(net, '/' + label)
      labels.push('  (label "' + label + '" (at ' + anchor.x + ' ' + anchor.y +
        ' 90) (effects (font (size 1 1)) (justify left bottom)) (uuid "' + randomUUID() + '"))')
    }
    for (const net of netFields) if (names.has(net.name)) edits.push({ ...net, value: names.get(net.name) })
  }
  const chunks = []
  let cursor = 0
  for (const { start, end, value } of edits.sort((a, b) => a.start - b.start)) {
    chunks.push(pcb.slice(cursor, start), JSON.stringify(value))
    cursor = end
  }
  const close = sch.lastIndexOf(')')
  return { sch: labels.length ? sch.slice(0, close) + labels.join('\n') + '\n' + sch.slice(close) : sch,
    pcb: chunks.join('') + pcb.slice(cursor) }
}
