import { randomUUID } from 'node:crypto'
import { atom, child, children, parseSexpr } from './sexpr.js'
import { parseKicadSchematic } from './kicad-schematic.js'
import { parseKicadPcb } from './kicad-pcb.js'
import { comparePins } from './schematic-nets.js'
import { copperGeometry } from './copper-geometry.js'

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

const connectorTypes = new Set(['connector', 'usb', 'usbc', 'usb-c', 'typec', 'type-c', 'terminal', 'screwterminal', 'screw-terminal'])

// 标准接口转换后有时一侧留空、一侧写入位号。仅从输入恢复实例值，不能用标准名推断型号或改动库定义。
function connectorValues(components) {
  const values = new Map()
  for (const part of components) {
    if (!connectorTypes.has(String(part.type || '').trim().toLowerCase()) || typeof part.value !== 'string') continue
    const ref = String(part.name || '').trim()
    const value = part.value.trim()
    if (!ref || !value || value === ref || value === '?') continue
    if (value.length > 128 || /[\u0000-\u001f\u007f]|\$\{/.test(value) || values.has(ref)) {
      throw new Error('连接器 ' + ref + ' 的器件值无效或重复，请核对输入。')
    }
    values.set(ref, value)
  }
  return values
}

function applyEdits(text, edits) {
  if (!edits.length) return text
  const chunks = []
  let cursor = 0
  const offset = Number(text.startsWith('\uFEFF'))
  for (const { start, end, value } of edits.sort((a, b) => a.start - b.start)) {
    chunks.push(text.slice(cursor, start + offset), JSON.stringify(value))
    cursor = end + offset
  }
  return chunks.join('') + text.slice(cursor)
}

// 文字按最终字号和笔画估计包围盒。只在矩形板、可识别图元和居中位号上做局部避让。
function placeReferences({ board, pcb }, footprints, positions, edits) {
  const edges = pcb.items.filter((item) => item.layer === 'Edge.Cuts')
  const box = board.bbox
  if (!box || !board.outlineClosed || !(edges.length === 1 && edges[0].t === 'rect' ||
      edges.length === 4 && edges.every((i) => i.t === 'line' && (i.x1 === i.x2 || i.y1 === i.y2)))) return
  const obstacles = [], labels = []
  const parts = new Map(pcb.footprints.map((fp) => [fp.ref, fp]))
  for (const fp of pcb.footprints) {
    for (const b of [fp.bbox, fp.silkBBox]) {
      if (b) obstacles.push({ minX: b.x, minY: b.y, maxX: b.x + b.w, maxY: b.y + b.h, owner: fp.ref })
    }
  }
  for (const item of pcb.items) {
    if (item.t === 'text' && item.layer.endsWith('.SilkS')) {
      const height = Math.max(0.8, item.height)
      const width = height * item.text.length * 1.1
      const label = copperGeometry({ t: 'pad', shape: 'rect', x: item.x, y: item.y, angle: -(item.angle || 0),
        w: width + (item.thickness || 0.15), h: height + (item.thickness || 0.15) })
      if (!label || item.align) return
      obstacles.push(label)
      if (item.role === 'reference' && item.text === item.ref) labels.push({ item, label })
    } else if (item.t === 'pad' || item.t === 'via' || item.layer?.endsWith('.SilkS')) {
      const shape = copperGeometry(item)
      if (shape) obstacles.push(shape)
      else if (!item.ref || !parts.get(item.ref)?.silkBBox || item.t === 'pad') return
    }
  }
  let budget = 2000000
  for (const { item, label } of labels) {
    const fp = footprints.get(item.ref), part = parts.get(item.ref)
    if (!fp || !part || part.layer !== 'F.Cu' || item.layer !== 'F.SilkS') continue
    const visible = [...children(fp, 'fp_text'), ...children(fp, 'property')].filter((node) =>
      atom(node, 0)?.toLowerCase() === 'reference' && atom(child(node, 'hide'), 0) !== 'yes' &&
      atom(child(node, 'layer'), 0) === item.layer)
    if (visible.length !== 1 || child(visible[0], 'effects', 'justify')) continue
    const coords = positions.get(child(visible[0], 'at')?.items)
    if (!coords || coords.length < 2) continue
    // 位号原本在封装上、下方时可沿水平方向滑到边角，左右两侧同理。
    // 法向最多移动 1.5 mm，较远的切向移动还要保证原封装是最近的主体。
    const body = part.bbox || part.silkBBox
    if (!body) continue
    const limitX = item.y < body.y || item.y > body.y + body.h ? 5 : 1.5
    const limitY = item.x < body.x || item.x > body.x + body.w ? 5 : 1.5
    const gap = 0.2
    const left = box.x + gap - label.minX, right = box.x + box.w - gap - label.maxX
    const top = box.y + gap - label.minY, bottom = box.y + box.h - gap - label.maxY
    const nearby = []
    for (const other of obstacles) {
      if (--budget < 0) return
      if (other !== label && other.minX < label.maxX + limitX + 1.5 && other.maxX > label.minX - limitX - 1.5 &&
          other.minY < label.maxY + limitY + 1.5 && other.maxY > label.minY - limitY - 1.5) nearby.push(other)
    }
    const fits = (dx, dy) => {
      if (dx < left || dx > right || dy < top || dy > bottom) return false
      const x = label.minX + dx, y = label.minY + dy, x2 = label.maxX + dx, y2 = label.maxY + dy
      let own = Infinity, neighbor = Infinity
      for (const other of nearby) {
        if (--budget < 0) return false
        const gx = Math.max(other.minX - x2, x - other.maxX, 0)
        const gy = Math.max(other.minY - y2, y - other.maxY, 0)
        if (gx < gap && gy < gap) return false
        if (other.owner === item.ref) own = Math.min(own, Math.hypot(gx, gy))
        else if (other.owner) neighbor = Math.min(neighbor, Math.hypot(gx, gy))
      }
      return Math.hypot(dx, dy) <= 1.5 || (own <= 1.5 && own < neighbor)
    }
    if (fits(0, 0)) continue

    // 最近空位在原位的投影或障碍物边缘的交点上。以 0.05 mm 向外取整，避免逐点遍历整片网格。
    const xs = new Set([0, Math.ceil(left * 20), Math.floor(right * 20)])
    const ys = new Set([0, Math.ceil(top * 20), Math.floor(bottom * 20)])
    for (const other of nearby) {
      xs.add(Math.floor((other.minX - gap - label.maxX) * 20))
      xs.add(Math.ceil((other.maxX + gap - label.minX) * 20))
      ys.add(Math.floor((other.minY - gap - label.maxY) * 20))
      ys.add(Math.ceil((other.maxY + gap - label.minY) * 20))
    }
    const axis = (set, limit) => [...set].filter((d) => Math.abs(d) <= limit * 20)
      .sort((a, b) => Math.abs(a) - Math.abs(b) || a - b).map((d) => d / 20)
    const rows = axis(ys, limitY)
    let best = null
    for (const dx of axis(xs, limitX)) {
      for (const dy of rows) {
        if (--budget < 0) return
        const distance = Math.hypot(dx, dy)
        if (distance > 5 || (best && distance >= best.distance)) break
        if (distance && fits(dx, dy)) {
          best = { dx, dy, distance }
          break
        }
      }
    }
    // 无安全落点时保留原文并交由原生检查提示，不改内容、字号、方向或可见性。
    if (!best) continue
    const { dx, dy } = best
    const angle = part.angle * Math.PI / 180
    const local = [dx * Math.cos(angle) - dy * Math.sin(angle), dx * Math.sin(angle) + dy * Math.cos(angle)]
    local.forEach((delta, index) => {
      if (Math.abs(delta) > 1e-8) edits.push({ ...coords[index], value: Number((coords[index].value + delta).toFixed(6)) })
    })
    label.minX += dx
    label.maxX += dx
    label.minY += dy
    label.maxY += dy
  }
}

// 仅处理新生成的工程。转换器用端点选择器作匿名网络名，原生软件会按引脚另取名称。
export function alignGeneratedProject(sch, pcb, components = []) {
  const values = connectorValues(components)
  const spans = new WeakMap()
  const dimensions = new WeakMap()
  const positions = new WeakMap()
  const netFields = []
  const board = parseSexpr(pcb, (name, items, start, end) => {
    if (name === 'property' && items.length === 2) spans.set(items, { start, end })
    if (name === 'at' && items.length <= 2 && Number.isFinite(items.at(-1))) {
      if (!positions.has(items)) positions.set(items, [])
      positions.get(items).push({ start, end, value: items.at(-1) })
    }
    if (name === 'size' && typeof items.at(-1) === 'number') {
      if (!dimensions.has(items)) dimensions.set(items, [])
      dimensions.get(items).push({ start, end, value: items.at(-1) })
    }
    if (name === 'net' && items.length === 2 && typeof items[1] === 'string') netFields.push({ start, end, name: items[1] })
  })
  const symbols = byRef(children(parseSexpr(sch, (name, items, start, end) => {
    if (name === 'property' && items.length === 2 && items[0] === 'Value') spans.set(items, { start, end })
  }), 'symbol'))
  const footprints = byRef(children(board, 'footprint'))
  const edits = [], schematicEdits = [], refs = new Set()
  for (const [ref, fp] of footprints) {
    const symbol = symbols.get(ref)
    if (!fp || !symbol) continue
    refs.add(ref)
    const value = values.get(ref)
    if (value) {
      for (const [instance, changes] of [[symbol, schematicEdits], [fp, edits]]) {
        const property = field(instance, 'Value')
        const current = atom(property, 1)
        const location = spans.get(property?.items)
        if (current === value) continue
        if (!location || typeof current !== 'string' || (current.trim() && current.trim() !== ref)) {
          throw new Error('连接器 ' + ref + ' 的器件值无法唯一确认或与输入冲突，请核对原理图和 PCB。')
        }
        changes.push({ ...location, value })
      }
    }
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
  placeReferences(parsed, footprints, positions, edits)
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
  sch = applyEdits(sch, schematicEdits)
  const close = sch.lastIndexOf(')')
  return { sch: labels.length ? sch.slice(0, close) + labels.join('\n') + '\n' + sch.slice(close) : sch,
    pcb: applyEdits(pcb, edits) }
}
