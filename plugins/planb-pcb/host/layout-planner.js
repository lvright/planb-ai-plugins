// 延用引擎封装原点。某些连接器的焊盘中心、丝印外框和装配原点并不重合。
const passivePitch = { '01005': 0.5, '0201': 0.66, '0402': 1.02, '0603': 1.65, '0805': 1.825, '1206': 2.925, '1210': 2.925, '2010': 4.625, '2512': 5.925 }

export function footprintGeometry(elements) {
  const refs = new Map(), pins = new Map(), footprints = new Map()
  for (const item of elements) {
    if (item.type === 'source_component') refs.set(item.source_component_id, item.name)
    if (item.type === 'source_port') pins.set(item.source_port_id, item.pin_number)
    if (item.type !== 'pcb_component' || !(item.width > 0 && item.height > 0)) continue
    const origin = item.footprint_origin || item.center
    footprints.set(item.pcb_component_id, {
      id: item.source_component_id, origin, offsets: new Map(),
      w: item.width + 2 * Math.abs(item.center.x - origin.x),
      h: item.height + 2 * Math.abs(item.center.y - origin.y),
    })
  }
  for (const item of elements) {
    const fp = footprints.get(item.pcb_component_id)
    if (!fp) continue
    if (item.type === 'pcb_port') {
      const pin = pins.get(item.source_port_id)
      if (pin) fp.offsets.set(pin, { x: item.x - fp.origin.x, y: item.y - fp.origin.y })
    }
    if (item.type === 'pcb_silkscreen_path') {
      for (const point of item.route || []) {
        fp.w = Math.max(fp.w, 2 * Math.abs(point.x - fp.origin.x) + (item.stroke_width || 0))
        fp.h = Math.max(fp.h, 2 * Math.abs(point.y - fp.origin.y) + (item.stroke_width || 0))
      }
    }
  }
  return new Map([...footprints.values()].map((fp) => [refs.get(fp.id), fp]))
}

function rotate(x, y, angle) {
  const rad = angle * Math.PI / 180
  return { x: x * Math.cos(rad) - y * Math.sin(rad), y: x * Math.sin(rad) + y * Math.cos(rad) }
}

function pinOffset(part, pin) {
  const offset = part.measured?.offsets.get(pin)
  if (offset) return offset
  if (part.pinrow && pin) return rotate((pin - (part.pinrow + 1) / 2) * 2.54, 0, part.angle)
  const pitch = passivePitch[part.footprint]
  if (pitch && (pin === 1 || pin === 2)) return rotate(pin === 1 ? -pitch / 2 : pitch / 2, 0, part.angle)
  // 无引擎预读时，仅对已知排布估算引脚坐标。其他封装使用器件中心。
  const soic = /^soic-?(8|16)$/i.exec(part.footprint)
  if (soic && pin) {
    const side = Number(soic[1]) / 2
    const left = pin <= side
    return rotate(left ? -2.15 : 2.15, ((side + 1) / 2 - (left ? pin : side * 2 + 1 - pin)) * 1.27, part.angle)
  }
  return { x: 0, y: 0 }
}

function buildLinks(parts, connections, netInfo) {
  const byRef = new Map(parts.map((part) => [part.component.name, part]))
  const nets = new Map()
  const endpoint = (node, net) => {
    if (!net.has(node.id)) {
      const part = byRef.get(node.ref)
      net.set(node.id, { part, ...pinOffset(part, node.pin) })
    }
    return net.get(node.id)
  }
  const link = (a, b, weight, critical = false) => {
    if (a.part === b.part) return
    a.part.links.push({ own: a, other: b, weight, critical })
  }
  for (const [index, connection] of connections.entries()) {
    const info = netInfo[index]
    if (!nets.has(info)) nets.set(info, new Map())
    const net = nets.get(info)
    const a = endpoint(connection.a, net), b = endpoint(connection.b, net)
    const weight = info.ground ? 0.08 : 1
    link(a, b, weight)
    link(b, a, weight)
  }
  // 连接器、上拉电阻也可能是网表中的中转点。按完整网络寻找 IC，每只旁路电容分配给一个引脚，
  // 避免共享电源上所有电容都挤到同一颗芯片，或停在两颗 IC 之间。
  for (const [info, net] of nets) {
    if (info.ground) continue
    const endpoints = [...net.values()]
    const targets = endpoints.filter((p) => p.part.ic)
    if (!targets.length) continue
    const assigned = new Map()
    for (const cap of endpoints.filter((p) => p.part.component.type === 'capacitor')) {
      const direct = cap.part.links.filter((l) => l.own === cap && l.other.part.ic)
      let chosen = direct[0]?.other
      if (!chosen) {
        for (const target of targets) {
          if (!chosen || (assigned.get(target) || 0) < (assigned.get(chosen) || 0)) chosen = target
        }
      }
      assigned.set(chosen, (assigned.get(chosen) || 0) + 1)
      link(cap, chosen, 10, true)
      link(chosen, cap, 10, true)
    }
  }
}

function place(parts, width, height, limits, largeFirst) {
  const { margin, gap } = limits
  const fixed = parts.filter((p) => p.x != null && p.y != null)
  const placed = new Map(fixed.map((part) => [part, part]))
  const pending = new Set(parts.filter((part) => !placed.has(part)))
  const extent = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity }
  const grow = (p) => ({
    left: Math.min(extent.left, p.x - p.w / 2), right: Math.max(extent.right, p.x + p.w / 2),
    bottom: Math.min(extent.bottom, p.y - p.h / 2), top: Math.max(extent.top, p.y + p.h / 2),
  })
  for (const p of fixed) Object.assign(extent, grow(p))
  const space = (a, b) => Math.max(gap, a.clearance, b.clearance)
  let total = 0
  while (pending.size) {
    let part, priority = -Infinity
    for (const p of pending) {
      let weight = 0, critical = false
      for (const link of p.links) {
        if (!placed.has(link.other.part)) continue
        weight += link.weight
        critical ||= link.critical
      }
      const score = (p.x != null || p.y != null ? 1e7 : 0) + (p.edge ? 1e5 : 0) +
        (largeFirst ? p.w * p.h * 100 + weight : (critical ? 1e4 : p.ic ? 1e3 : 0) + weight * 10 + p.links.length + p.w * p.h)
      if (score > priority) { part = p; priority = score }
    }
    const near = []
    for (const link of part.links) {
      const p = placed.get(link.other.part)
      if (p) near.push({ ...link, p, x: p.x + link.other.x, y: p.y + link.other.y })
    }
    const limitX = (width - part.w) / 2 - margin, limitY = (height - part.h) / 2 - margin
    if (limitX < 0 || limitY < 0) return null
    let chosen, minimum = Infinity
    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, Math.round(10000 * value) / 10000))
    const trial = (x, y) => {
      const cx = part.x ?? clamp(x, limitX), cy = part.y ?? clamp(y, limitY)
      if (Math.abs(cx) > limitX + 1e-6 || Math.abs(cy) > limitY + 1e-6) return
      const edgeGap = part.rf ? limitY - Math.abs(cy) : Math.min(limitX - Math.abs(cx), limitY - Math.abs(cy))
      if (part.edge && part.x == null && part.y == null && edgeGap > 0.2) return
      let wire = 0
      for (const target of near) {
        const dx = Math.abs(cx + target.own.x - target.x), dy = Math.abs(cy + target.own.y - target.y)
        wire += target.weight * (Math.max(dx, dy) + 0.45 * Math.min(dx, dy))
        if (target.critical) wire += 100 * Math.max(0, Math.hypot(dx, dy) - 5)
      }
      if (wire >= minimum) return
      const box = grow({ x: cx, y: cy, w: part.w, h: part.h })
      const score = wire + 0.25 * (box.right - box.left + box.top - box.bottom) +
        (near.length ? 0.02 : 0.4) * Math.hypot(cx, cy)
      if (score >= minimum) return
      for (const p of placed.values()) {
        const keep = space(p, part)
        if (Math.abs(cx - p.x) < (p.w + part.w) / 2 + keep - 1e-6 &&
            Math.abs(cy - p.y) < (p.h + part.h) / 2 + keep - 1e-6) return
      }
      minimum = score
      chosen = { candidate: { ...part, x: cx, y: cy }, box, wire }
    }
    trial(0, 0)
    const sides = (p, x, y) => {
      const dx = (p.w + part.w) / 2 + space(p, part), dy = (p.h + part.h) / 2 + space(p, part)
      for (const sign of [-1, 1]) {
        trial(p.x + sign * dx, y)
        trial(x, p.y + sign * dy)
      }
    }
    for (const target of near) sides(target.p, target.x - target.own.x, target.y - target.own.y)
    if (part.edge || !chosen) {
      for (const sign of [-1, 1]) {
        trial(sign * limitX, 0)
        trial(sign * limitX, -limitY)
        trial(sign * limitX, limitY)
        trial(0, sign * limitY)
      }
    }
    for (const p of placed.values()) {
      sides(p, p.x, p.y)
      for (const side of [-1, 1]) {
        sides(p, p.x + side * (p.w - part.w) / 2, p.y + side * (p.h - part.h) / 2)
        if (part.edge) sides(p, side * limitX, side * limitY)
      }
    }
    if (!chosen) return null
    Object.assign(extent, chosen.box)
    total += chosen.wire
    placed.set(part, chosen.candidate)
    pending.delete(part)
  }
  return { placed, score: total + 0.25 * (extent.right - extent.left + extent.top - extent.bottom) }
}

export function planPlacement(parts, connections, netNames, board, limits) {
  let area = 0, minWidth = 0, minHeight = 0
  for (const p of parts) {
    const rotated = rotate(1, 0, p.angle)
    const cos = Math.abs(rotated.x), sin = Math.abs(rotated.y)
    const { w, h } = p
    p.w = Math.ceil((w * cos + h * sin - 1e-9) * 100) / 100
    p.h = Math.ceil((h * cos + w * sin - 1e-9) * 100) / 100
    p.links = []
    const spacing = Math.max(limits.gap, p.clearance)
    area += (p.w + spacing) * (p.h + spacing)
    minWidth = Math.max(minWidth, p.w + (Math.abs(p.x || 0) + limits.margin) * 2)
    minHeight = Math.max(minHeight, p.h + (Math.abs(p.y || 0) + limits.margin) * 2)
  }
  buildLinks(parts, connections, netNames)
  const axis = (value) => {
    if (value == null || value === '') return undefined
    if (!(Number(value) > 0 && Number.isFinite(Number(value)))) throw new Error('板框宽度和高度必须为正数，自动计算请留空。')
    return Number(value)
  }
  const fixedWidth = axis(board.width), fixedHeight = axis(board.height)
  // 给走线预留通道，失败时只扩大未指定的维度。板框或坐标有机械约束时不自行改动。
  const targetArea = area * 1.22
  let width = fixedWidth ?? Math.ceil(Math.max(minWidth, fixedHeight ? targetArea / fixedHeight : Math.sqrt(targetArea * 1.4)))
  let height = fixedHeight ?? Math.ceil(Math.max(minHeight, targetArea / width))
  for (let attempt = 0; attempt < 10; attempt++) {
    const layouts = [false, true].map((largeFirst) => place(parts, width, height, limits, largeFirst)).filter(Boolean)
    const best = layouts.sort((a, b) => a.score - b.score)[0]
    if (best) {
      const layout = new Map([...best.placed].map(([part, position]) => [part.component, position]))
      return { layout, width, height }
    }
    if (fixedWidth && fixedHeight) break
    if (!fixedWidth) width = Math.ceil(width * 1.12)
    if (!fixedHeight) height = Math.ceil(height * 1.12)
  }
  throw new Error('无法在当前板框与固定器件之间留出布局空间，请调整机械位置或板框。')
}
