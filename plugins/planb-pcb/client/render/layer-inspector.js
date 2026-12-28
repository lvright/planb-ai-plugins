// 板文件以钻孔两端记录跨层范围，方向可能从底层向上。
export function copperSpan(item, copper) {
  if (item.t !== 'via' && !item.through) return copper.includes(item.layer) ? [item.layer] : []
  if (!item.layers?.length) return copper
  const from = copper.indexOf(item.layers[0])
  const to = copper.indexOf(item.layers.at(-1))
  if (from < 0 || to < 0) return []
  return copper.slice(Math.min(from, to), Math.max(from, to) + 1)
}

export function countLayerItems(items, copper) {
  const counts = new Map()
  for (const item of items) {
    const names = item.t === 'via' || item.through ? copperSpan(item, copper) : [item.layer]
    for (const name of names) counts.set(name, (counts.get(name) || 0) + 1)
  }
  return counts
}

export function mountedFootprints(footprints = []) {
  return footprints.filter((fp) => fp && !fp.mechanicalOnly && !fp.dnp && !fp.schematicDnp)
}

const number = (n) => String(Math.round(n * 1000) / 1000)

function trackLength(item) {
  if (item.t === 'line') return Math.hypot(item.x2 - item.x1, item.y2 - item.y1)
  const a = Math.hypot(item.sx - item.mx, item.sy - item.my)
  const b = Math.hypot(item.ex - item.mx, item.ey - item.my)
  const c = Math.hypot(item.ex - item.sx, item.ey - item.sy)
  const area2 = Math.abs((item.sx - item.mx) * (item.ey - item.my) - (item.sy - item.my) * (item.ex - item.mx))
  if (!area2 || !a || !b) return a + b
  const dot = (item.sx - item.mx) * (item.ex - item.mx) + (item.sy - item.my) * (item.ey - item.my)
  return (a * b * c / area2) * Math.atan2(area2, -dot)
}

function anchor(item) {
  if (item.t === 'line') return { x: (item.x1 + item.x2) / 2, y: (item.y1 + item.y2) / 2 }
  if (item.t === 'arc') return { x: item.mx, y: item.my }
  if (item.t === 'zone') return { x: item.points?.[0]?.[0], y: item.points?.[0]?.[1] }
  return { x: item.x, y: item.y }
}

export function inspectLayer(model, name, copper) {
  if (!name || !copper.includes(name)) return null
  const tracks = [], parts = [], pins = [], vias = [], zones = []
  const byNet = new Map(), byRef = new Map()
  const mounted = new Set()
  const items = model.pcb.items
  for (const fp of mountedFootprints(model.pcb.footprints)) {
    if (fp.layer === name && (name === 'F.Cu' || name === 'B.Cu')) mounted.add(fp)
    if (fp.ref) byRef.set(fp.ref, { fp, nets: new Set() })
  }
  let length = 0
  for (let index = 0; index < items.length; index++) {
    const item = items[index]
    if (!['line', 'arc', 'zone', 'via', 'pad'].includes(item.t)) continue
    if (!copperSpan(item, copper).includes(name)) continue
    const point = anchor(item)
    const net = item.net || ''
    const row = { point, net, index, item }
    const ref = byRef.get(item.ref)
    if (item.t === 'line' || item.t === 'arc') {
      if (item.t === 'line' && item.cap !== 'round' && !net) continue
      const mm = trackLength(item)
      length += mm
      row.label = (net || '无网络') + ' · ' + (item.t === 'arc' ? '圆弧' : '直线') + ' · 宽 ' + number(item.width) + ' mm · 长 ' + number(mm) + ' mm'
      tracks.push(row)
    } else if (item.t === 'via') {
      row.label = (net || '无网络') + ' · ' + (item.layers?.join(' → ') || '贯通') + ' · 孔径 ' + number(item.drill) + ' mm'
      vias.push(row)
    } else if (item.t === 'zone') {
      if (item.keepout) continue
      row.label = (net || '无网络') + (item.fill ? ' · 已填充' : ' · 未填充')
      zones.push(row)
    } else {
      if (item.plated === false) continue
      if (ref && net) ref.nets.add(net)
      if (item.through) {
        row.label = [item.ref && item.ref + (item.pin ? '.' + item.pin : ''), net || '无网络',
          ref && '安装面 ' + ref.fp.layer].filter(Boolean).join(' · ')
        pins.push(row)
      }
    }
    if (!net) continue
    if (!byNet.has(net)) byNet.set(net, { net, point, tracks: 0, pads: 0, vias: 0, zones: 0 })
    const group = byNet.get(net)
    if (item.t === 'pad') group.pads++
    else if (item.t === 'via') group.vias++
    else if (item.t === 'zone') group.zones++
    else group.tracks++
  }
  for (const fp of mounted) {
    const nets = [...(byRef.get(fp.ref)?.nets || [])]
    const label = [fp.ref || '未标注', fp.value, fp.description, fp.libId, nets.slice(0, 5).join('、') + (nets.length > 5 ? '…' : '')].filter(Boolean).join(' · ')
    parts.push({ point: anchor(fp), label, fp })
  }
  const nets = [...byNet.values()].map((entry) => ({
    ...entry, label: entry.net + ' · ' + entry.tracks + ' 段 · ' + entry.pads + ' 焊盘 · ' + entry.vias + ' 过孔 · ' + entry.zones + ' 铜区',
  }))
  return { name, tracks, parts, pins, vias, zones, nets, length }
}
