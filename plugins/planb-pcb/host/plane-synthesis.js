// 仅生成待重填的候选铜区，是否保留由重填后的连通性和板级检查决定。
import { createHash, randomUUID } from 'node:crypto'
import { MAX_COPPER_LAYERS, stackupFor } from './layer-stackup.js'
import { atom, child, children, nodes, num, parseSexpr } from './sexpr.js'

const GND_NET_RE = /^\/?GND$/i
const PWR_NET_RE = /^\/?(?:VCC|VDD|VBUS|VIN|VOUT|VREG|PWR|\+?(?:3V3|3\.3V|5V))$/i
const ISOLATED = /\bADUM\d|opto(?:coupler|isolator)|isolat|(?:^|[^a-z])(?:ISO|HV|MAINS)(?:[^a-z]|$)|^\/?PE$|隔离|高压/i
const RADIO = /(?:^|[^a-z])(?:ANT|RF)(?:[^a-z]|$)|antenna|ESP32|ESP8266|WROOM|WROVER|NRF5|SIM7600|SIM800|A7670|EC20|wi-?fi|bluetooth|zigbee|lora\b|射频|天线|无线/i

function rectangular(board, items) {
  if (!board.outlineClosed) return false
  const edges = items.filter((i) => i.layer === 'Edge.Cuts')
  if (edges.length === 1) return edges[0].t === 'rect'
  if (edges.length !== 4 || !edges.every((i) => i.t === 'line')) return false
  const sides = new Set()
  for (const { x1, y1, x2, y2 } of edges) {
    if (x1 === x2 && y1 !== y2) sides.add('x' + x1)
    else if (y1 === y2 && x1 !== x2) sides.add('y' + y1)
    else return false
  }
  return sides.size === 4
}

function reachesLayer(items, net, layer) {
  return items.some((item) => {
    if (item.net !== net || item.customStack) return false
    if (item.t === 'pad') return item.plated !== false && (item.through || item.layer === layer)
    return item.t === 'via' && (item.viaType === 'through' || item.layers?.includes(layer))
  })
}

function netRecord(net, nameOnly) {
  return '(net ' + (nameOnly ? JSON.stringify(net.name) : net.id) + ')'
}

function zoneRecord({ net, layer, bbox, inset, clearance, thickness, nameOnly }) {
  const x0 = (bbox.x + inset).toFixed(6)
  const y0 = (bbox.y + inset).toFixed(6)
  const x1 = (bbox.x + bbox.w - inset).toFixed(6)
  const y1 = (bbox.y + bbox.h - inset).toFixed(6)
  return [
    '  (zone',
    '    ' + netRecord(net, nameOnly),
    ...(nameOnly ? [] : ['    (net_name ' + JSON.stringify(net.name) + ')']),
    '    (layer "' + layer + '")',
    '    (uuid "' + randomUUID() + '")',
    '    (hatch edge 0.5)',
    '    (connect_pads yes (clearance ' + clearance + '))',
    '    (min_thickness ' + thickness + ')',
    '    (fill yes (thermal_gap 0.5) (thermal_bridge_width 0.5) (island_removal_mode 0))',
    '    (polygon (pts (xy ' + x0 + ' ' + y0 + ') (xy ' + x1 + ' ' + y0 + ') (xy ' + x1 + ' ' + y1 + ') (xy ' + x0 + ' ' + y1 + ')))',
    '  )',
  ].join('\n')
}

function itemBoxes(items) {
  const boxes = []
  for (const item of items || []) {
    if (!item || item.t === 'zone' || item.keepout) continue
    if (item.t === 'pad' || item.t === 'via') {
      if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) continue
      const w = item.t === 'via' ? Math.max(Number(item.size) || 0.6, Number(item.drill) || 0) : Number(item.w) || 0
      const h = item.t === 'via' ? w : Number(item.h) || 0
      boxes.push([item.x - w / 2, item.y - h / 2, item.x + w / 2, item.y + h / 2])
    } else if (item.t === 'line' || item.t === 'arc') {
      if (![item.x1, item.y1, item.x2, item.y2].every(Number.isFinite)) continue
      const half = (Number(item.width) || 0) / 2
      boxes.push([Math.min(item.x1, item.x2) - half, Math.min(item.y1, item.y2) - half, Math.max(item.x1, item.x2) + half, Math.max(item.y1, item.y2) + half])
    }
  }
  return boxes
}

function freeSpot(x, y, boxes, clearance) {
  for (const [x0, y0, x1, y1] of boxes) {
    const dx = x < x0 ? x0 - x : x > x1 ? x - x1 : 0
    const dy = y < y0 ? y0 - y : y > y1 ? y - y1 : 0
    if (dx * dx + dy * dy < clearance * clearance) return false
  }
  return true
}

function stitchingVias(model, gnd, bbox, layer, nameOnly) {
  const w = Number(bbox.w)
  const h = Number(bbox.h)
  if (!(w > 12 && h > 12)) return { points: [], lines: [] }
  const boxes = itemBoxes(model.pcb.items)
  const inset = Math.min(2.5, Math.min(w, h) * 0.08)
  const spacing = Math.max(6, Math.min(w, h) / 4)
  const clearance = 1.0
  const candidates = []
  for (let x = bbox.x + inset; x <= bbox.x + w - inset + 1e-6; x += spacing) {
    candidates.push([x, bbox.y + inset], [x, bbox.y + h - inset])
  }
  for (let y = bbox.y + inset + spacing; y < bbox.y + h - inset - 1e-6; y += spacing) {
    candidates.push([bbox.x + inset, y], [bbox.x + w - inset, y])
  }
  const chosen = []
  for (const [x, y] of candidates) {
    if (chosen.length >= 20) break
    if (!freeSpot(x, y, boxes, clearance)) continue
    chosen.push([Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000])
  }
  if (chosen.length < 2) return { points: chosen.map(([x, y]) => ({ x, y })), lines: [] }
  const cx = chosen.reduce((sum, point) => sum + point[0], 0) / chosen.length
  const cy = chosen.reduce((sum, point) => sum + point[1], 0) / chosen.length
  chosen.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx))
  const lines = chosen.map(([x, y]) => '  (via (at ' + x + ' ' + y + ') (size 0.8) (drill 0.4) (layers "F.Cu" "B.Cu") ' + netRecord(gnd, nameOnly) + ' (uuid "' + randomUUID() + '"))')
  for (let index = 0; index < chosen.length; index++) {
    const a = chosen[index]
    const b = chosen[(index + 1) % chosen.length]
    lines.push('  (segment (start ' + a[0] + ' ' + a[1] + ') (end ' + b[0] + ' ' + b[1] + ') (width 0.3) (layer "' + layer + '") ' + netRecord(gnd, nameOnly) + ' (uuid "' + randomUUID() + '"))')
  }
  return { points: chosen.map(([x, y]) => ({ x, y })), lines }
}

export function synthesizePlanes(pcbText, model, { stitching = false, twoLayer = false } = {}) {
  const skip = (reason) => ({ text: pcbText, added: [], stitching: [], reason })
  const { board, pcb, checks } = model || {}
  const layers = Number(board?.copperLayerCount)
  const bottom = layers === 2 && twoLayer
  if (!bottom && !(Number.isInteger(layers) && layers >= 4 && layers <= MAX_COPPER_LAYERS && layers % 2 === 0)) return skip('未启用双层板底面地铜或叠层不支持。')
  const bbox = board?.bbox
  if (!bbox || ![bbox.x, bbox.y, bbox.w, bbox.h].every(Number.isFinite)) return skip('缺少板框。')
  if (!pcb?.items || pcb.truncated || pcb.zoneIncomplete || checks?.coverage?.complete === false) return skip('板数据或几何检查不完整。')
  if (board.stats?.zones || board.stats?.keepouts || /\(zone\s/.test(pcbText) || pcb.items.some((i) => i.t === 'zone' || i.keepout)) return skip('已有铜区或禁布区，不自动覆盖。')
  if (!rectangular(board, pcb.items)) return skip('仅在闭合矩形板上自动铺铜。')
  if (model.project?.boardRevision && createHash('sha256').update(pcbText).digest('hex') !== model.project.boardRevision) return skip('板文件已变化，请重新核对工程。')

  const nets = (pcb.nets || []).filter((n) => n?.name && !/^unconnected-\(/i.test(n.name))
  const grounds = nets.filter((n) => /GND|VSS|GROUND|EARTH|CHASSIS/i.test(n.name))
  if (grounds.length !== 1 || !GND_NET_RE.test(grounds[0].name) || !(grounds[0].padCount >= 2)) return skip('缺少唯一明确、连接多个焊盘的 GND 网络。')
  const protectedName = (name) => ISOLATED.test(name) || RADIO.test(name)
  if (nets.some((n) => protectedName(n.name)) || pcb.footprints?.some((fp) => [fp.ref, fp.value, fp.libId].some(protectedName))) {
    return skip('检测到可能需要隔离或净空的网络或器件，请手动指定铜区边界。')
  }
  const gnd = grounds[0]
  const supplies = nets.filter((n) => PWR_NET_RE.test(n.name) && n.padCount >= 2)
  const power = supplies.length === 1 ? supplies[0] : null
  let root
  try {
    root = parseSexpr(pcbText)
  } catch {
    return skip('PCB 结构不完整。')
  }
  const declarations = children(root, 'net')
  const version = num(child(root, 'version'), 0)
  if (root.name !== 'kicad_pcb' || !version || version !== Number(board.formatVersion)) return skip('缺少板文件版本或版本不一致。')
  const copper = nodes(child(root, 'layers')).map((n) => atom(n, 0)).filter((s) => typeof s === 'string' && s.endsWith('.Cu'))
  const stack = stackupFor(layers)
  if (copper.length !== layers || !stack.every((entry) => copper.includes(entry.name))) return skip('源文件铜层与目标叠层不一致。')
  // 新格式的编号只在解析器内部有效，写回时必须继续按名称引用网络。
  const nameOnly = !declarations.length && version >= 20260000
  const padNets = children(root, 'footprint').flatMap((fp) => children(fp, 'pad').map((p) => child(p, 'net'))).filter(Boolean)
  const plan = bottom ? [{ name: 'B.Cu', role: 'GND' }] : stack
  const zones = []
  for (const entry of plan) {
    const net = entry.role === 'GND' ? gnd : entry.role === 'PWR' ? power : null
    if (!net) continue
    if (!nameOnly) {
      const rows = declarations.filter((n) => num(n, 0) === net.id || atom(n, 1) === net.name)
      if (rows.length !== 1 || num(rows[0], 0) !== net.id || atom(rows[0], 1) !== net.name) return skip('网络编号与板文件声明不一致。')
    }
    const assigned = padNets.filter((n) => atom(n, 0) === (nameOnly ? net.name : net.id))
    if (assigned.length !== net.padCount || assigned.some((n) => n.items.length !== 1 && (nameOnly || atom(n, 1) !== net.name))) return skip('源文件焊盘与目标网络不一致。')
    if (!reachesLayer(pcb.items, net.name, entry.name)) continue
    zones.push({ ...entry, net })
  }
  if (!zones.some((zone) => zone.role === 'GND')) return skip('目标层缺少能接入地铜的焊盘或过孔。')
  const rules = checks?.rules || {}
  const inset = Math.max(0.5, rules.minEdgeClearanceMm || 0)
  const clearance = Math.max(0.25, rules.minClearanceMm || 0)
  const thickness = Math.max(0.25, rules.minTraceWidthMm || 0)
  if (Math.min(bbox.w, bbox.h) <= 2 * inset + thickness) return skip('满足板边间距后没有可用铺铜空间。')
  const blocks = zones.map((zone) => zoneRecord({ net: zone.net, layer: zone.name, bbox, inset, clearance, thickness, nameOnly }))
  const gndLayer = zones.find((entry) => entry.role === 'GND').name
  const stitch = stitching && !bottom ? stitchingVias(model, gnd, bbox, gndLayer, nameOnly) : { points: [], lines: [] }
  if (stitch.lines.length) blocks.push(...stitch.lines)
  const last = pcbText.lastIndexOf(')')
  return {
    text: pcbText.slice(0, last) + '\n' + blocks.join('\n') + '\n' + pcbText.slice(last),
    added: zones.map((zone) => ({ layer: zone.name, role: zone.role, net: zone.net.name })),
    stitching: stitch.points,
  }
}
