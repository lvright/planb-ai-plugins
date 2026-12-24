// 多层板自动内电层：在 GND PWR 内层铺整板铜区，并在板边安全空位补 GND 缝合过孔。
import { randomUUID } from 'node:crypto'
import { stackupFor } from './layer-stackup.js'

const GND_NET_RE = /(?:^|[^A-Z0-9])(?:GND|AGND|DGND|VSS)(?:[^A-Z0-9]|$)|GND/i
const PWR_NET_RE = /VBUS|VCC|VDD|\+?3V3|\+?5V|\bVIN\b|VOUT|VREG|PWR/i

function pickNet(nets, pattern, exclude) {
  return nets
    .filter((net) => net && net.padCount > 0 && pattern.test(String(net.name || '')))
    .filter((net) => !exclude || !exclude.has(net.id))
    .sort((a, b) => (b.padCount || 0) - (a.padCount || 0) || a.id - b.id)[0]
}

function zoneRecord({ net, layer, bbox, inset, uuid }) {
  const x0 = (bbox.x + inset).toFixed(3)
  const y0 = (bbox.y + inset).toFixed(3)
  const x1 = (bbox.x + bbox.w - inset).toFixed(3)
  const y1 = (bbox.y + bbox.h - inset).toFixed(3)
  return [
    '  (zone',
    '    (net ' + net.id + ')',
    '    (net_name ' + JSON.stringify(String(net.name || '')) + ')',
    '    (layer "' + layer + '")',
    '    (uuid "' + uuid + '")',
    '    (hatch edge 0.5)',
    '    (connect_pads yes (clearance 0.25))',
    '    (min_thickness 0.25)',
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

function stitchingVias(model, gnd, bbox, layer) {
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
  const lines = chosen.map(([x, y]) => '  (via (at ' + x + ' ' + y + ') (size 0.8) (drill 0.4) (layers "F.Cu" "B.Cu") (net ' + gnd.id + ') (uuid "' + randomUUID() + '"))')
  for (let index = 0; index < chosen.length; index++) {
    const a = chosen[index]
    const b = chosen[(index + 1) % chosen.length]
    lines.push('  (segment (start ' + a[0] + ' ' + a[1] + ') (end ' + b[0] + ' ' + b[1] + ') (width 0.3) (layer "' + layer + '") (net ' + gnd.id + ') (uuid "' + randomUUID() + '"))')
  }
  return { points: chosen.map(([x, y]) => ({ x, y })), lines }
}

export function synthesizePlanes(pcbText, model, { stitching = true } = {}) {
  const layers = Number(model?.board?.copperLayerCount) || 0
  if (layers < 4) return { text: pcbText, added: [], stitching: [], reason: '少于 4 层，不合成内电层。' }
  if (!model?.board?.bbox || !(model.board.bbox.w > 0)) return { text: pcbText, added: [], stitching: [], reason: '缺少板框。' }
  if ((model.board.stats?.zones || 0) > 0 || /\n\s*\(zone\b/.test(pcbText)) return { text: pcbText, added: [], stitching: [], reason: '板内已有铜区，不自动覆盖。' }
  const nets = model.pcb?.nets || []
  const gnd = pickNet(nets, GND_NET_RE)
  if (!gnd) return { text: pcbText, added: [], stitching: [], reason: '没有 GND 网络，无法合成地平面。' }
  const used = new Set([gnd.id])
  const power = pickNet(nets, PWR_NET_RE, used)
  const plan = stackupFor(layers)
  const inset = Math.min(0.5, Math.min(model.board.bbox.w, model.board.bbox.h) * 0.02)
  const zones = []
  for (const entry of plan) {
    if (entry.role === 'GND') zones.push({ ...entry, net: gnd })
    else if (entry.role === 'PWR' && power) zones.push({ ...entry, net: power })
  }
  if (!zones.length) return { text: pcbText, added: [], stitching: [], reason: '当前叠层没有可铺铜的 GND/PWR 层。' }
  const blocks = zones.map((zone) => zoneRecord({ net: zone.net, layer: zone.name, bbox: model.board.bbox, inset, uuid: randomUUID() }))
  const gndLayer = plan.find((entry) => entry.role === 'GND')?.name || 'In1.Cu'
  const stitch = stitching ? stitchingVias(model, gnd, model.board.bbox, gndLayer) : { points: [], lines: [] }
  if (stitch.lines.length) blocks.push(...stitch.lines)
  const last = pcbText.lastIndexOf(')')
  if (last < 0) return { text: pcbText, added: [], stitching: [], reason: 'PCB 结构不完整。' }
  return {
    text: pcbText.slice(0, last) + '\n' + blocks.join('\n') + '\n' + pcbText.slice(last),
    added: zones.map((zone) => ({ layer: zone.name, role: zone.role, net: zone.net.name })),
    stitching: stitch.points,
  }
}
