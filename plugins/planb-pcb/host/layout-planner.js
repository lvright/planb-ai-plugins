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
      insertion: item.cable_insertion_center && {
        x: item.cable_insertion_center.x - origin.x, y: item.cable_insertion_center.y - origin.y,
      },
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
  const paths = []
  for (const [index, connection] of connections.entries()) {
    const info = netInfo[index]
    if (!nets.has(info)) nets.set(info, new Map())
    const net = nets.get(info)
    const a = endpoint(connection.a, net), b = endpoint(connection.b, net)
    const weight = info.ground ? 0.08 : 1
    if (a.part !== b.part) paths.push({ a, b, info })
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
  // 同一电阻的两端若分别接到同一芯片的两个脚，优先缩短成对的采样或反馈引线。
  for (const path of paths) {
    const { a, b } = path
    const [r, ic] = a.part.ic ? [b, a] : [a, b]
    path.paired = ic.part.ic && r.part.component.type === 'resistor' &&
      r.part.links.some((l) => l.own !== r && l.other.part === ic.part && l.other !== ic)
  }
  return paths
}

// 连接器插拔方向由实测封装给出。旋转后的偏移已经包含在测量值里。
function insertionSide(part) {
  const d = part.measured?.insertion
  if (!d || !part.edge || part.rf || part.x != null || part.y != null) return
  if (Math.abs(d.x) > 1 && Math.abs(d.y) < 0.1) return { x: Math.sign(d.x) }
  if (Math.abs(d.y) > 1 && Math.abs(d.x) < 0.1) return { y: Math.sign(d.y) }
}

function place(parts, width, height, limits, largeFirst, targets) {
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
    const side = insertionSide(part), target = targets.get(part)
    const limitX = (width - part.w) / 2 - margin, limitY = (height - part.h) / 2 - margin
    if (limitX < 0 || limitY < 0) return null
    let chosen, minimum = Infinity
    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, Math.round(10000 * value) / 10000))
    const trial = (x, y) => {
      const cx = part.x ?? clamp(x, limitX), cy = part.y ?? clamp(y, limitY)
      if (Math.abs(cx) > limitX + 1e-6 || Math.abs(cy) > limitY + 1e-6) return
      if ((side?.x && Math.abs(cx - side.x * limitX) > 0.2) ||
          (side?.y && Math.abs(cy - side.y * limitY) > 0.2)) return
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
      const spread = target ? Math.abs(target.x ? cx - target.x * limitX : cy - target.y * limitY) : 0
      const score = wire + 2 * spread + 0.25 * (box.right - box.left + box.top - box.bottom) +
        (near.length ? 0.02 : 0.4) * Math.hypot(cx, cy)
      if (score >= minimum) return
      for (const p of placed.values()) {
        const keep = space(p, part)
        if (Math.abs(cx - p.x) < (p.w + part.w) / 2 + keep - 1e-6 &&
            Math.abs(cy - p.y) < (p.h + part.h) / 2 + keep - 1e-6) return
      }
      minimum = score
      chosen = { candidate: { ...part, x: cx, y: cy }, box }
    }
    trial(0, 0)
    if (target && !part.edge) {
      const x = (target.x || 0) * limitX, y = (target.y || 0) * limitY
      trial(x, y)
      for (const sign of [-1, 1]) {
        if (target.x) trial(x, sign * limitY / 2)
        if (target.y) trial(sign * limitX / 2, y)
      }
    }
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
        if (target?.x) trial(target.x * limitX, sign * limitY)
        if (target?.y) trial(sign * limitX, target.y * limitY)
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
    placed.set(part, chosen.candidate)
    pending.delete(part)
  }
  return { placed, extent }
}

// 一起平移保留相对位置和焊盘距离。分轴处理，固定坐标或贴边法向都不能挪动。
function fitAxis(placed, key, size, min, max, margin, fixed) {
  const low = min - margin, high = max + margin
  let pinned = false, atLow = false, atHigh = false
  for (const [part, pos] of placed) {
    if (part[key] != null) pinned = true
    if (!part.edge) continue
    const limit = (size - (key === 'x' ? part.w : part.h)) / 2 - margin
    if (pos[key] <= -limit + 0.20001) atLow = true
    if (pos[key] >= limit - 0.20001) atHigh = true
  }
  if ((pinned && (atLow || atHigh)) || (atLow && atHigh)) return size
  if (!fixed) {
    const span = pinned ? 2 * Math.max(-low, high) : high - low
    size = Math.min(size, Math.ceil(span - 1e-6))
  }
  if (!pinned) {
    const shift = atLow ? -size / 2 - low : atHigh ? size / 2 - high : -(low + high) / 2
    for (const pos of placed.values()) pos[key] = Math.round((pos[key] + shift) * 1e6) / 1e6
  }
  return size
}

// 在所有封装边界离散出的纵条内维护空白高度。单调栈按真实条宽求最大空矩形，
// 不把稀疏的器件外接框当成已利用面积，也不会漏掉器件群之间的大块空白。
export function measureLayout(positions, width, height) {
  const boxes = Array.from(positions, ({ x, y, w, h }) => ({
    left: x - w / 2, right: x + w / 2, bottom: y - h / 2, top: y + h / 2,
  }))
  const boundaries = (size, a, b) => [...new Set([-size / 2, size / 2, ...boxes.flatMap((p) => [p[a], p[b]])])].sort((a, b) => a - b)
  const xs = boundaries(width, 'left', 'right'), ys = boundaries(height, 'bottom', 'top')
  const floor = new Float64Array(xs.length).fill(-height / 2)
  const xIndex = new Map(xs.map((x, i) => [x, i]))
  const empty = { area: 0 }
  boxes.sort((a, b) => a.bottom - b.bottom)
  let next = 0
  for (let row = 1; row < ys.length; row++) {
    const top = ys[row], stack = []
    while (next < boxes.length && boxes[next].bottom < top) {
      const { left, right, top: occupied } = boxes[next++]
      for (let i = xIndex.get(left); i < xIndex.get(right); i++) floor[i] = Math.max(floor[i], occupied)
    }
    for (let i = 0; i < xs.length; i++) {
      const bottom = i === xs.length - 1 ? top : Math.min(top, floor[i])
      let left = xs[i]
      while (stack.length && stack.at(-1).bottom < bottom) {
        const rect = stack.pop()
        left = rect.left
        const w = xs[i] - left, h = top - rect.bottom
        if (w * h > empty.area) Object.assign(empty, { area: w * h, w, h, left, bottom: rect.bottom })
      }
      if (bottom < top && stack.at(-1)?.bottom !== bottom) stack.push({ left, bottom })
    }
  }
  return {
    empty, emptyFraction: empty.area / (width * height),
    offsetX: (xs[1] + xs.at(-2)) / 2, offsetY: (ys[1] + ys.at(-2)) / 2,
  }
}

function orientation(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

// 仅比较不同网络的飞线，不能把估算交叉当成布线后的短路。
function pathMetrics(placed, paths) {
  const point = (pin) => {
    const p = placed.get(pin.part)
    return { x: p.x + pin.x, y: p.y + pin.y }
  }
  const lines = paths.map(({ a, b, info }) => ({ a: point(a), b: point(b), info }))
  let crossings = 0, congestion = 0, length = 0, pairedLength = 0
  for (let i = 0; i < lines.length; i++) {
    const { a, b, info } = lines[i]
    const distance = Math.hypot(b.x - a.x, b.y - a.y)
    length += distance
    if (paths[i].paired) pairedLength += distance
    for (let j = 0; j < i; j++) {
      const { a: c, b: d, info: other } = lines[j]
      if (info === other || orientation(a, b, c) * orientation(a, b, d) >= -1e-8 ||
          orientation(c, d, a) * orientation(c, d, b) >= -1e-8) continue
      crossings++
      congestion += info.ground || other.ground ? 0.2 : 1
    }
  }
  let bypassCost = 0
  for (const [part, position] of placed) {
    if (part.component.type !== 'capacitor') continue
    for (const link of part.links) {
      if (!link.critical) continue
      const target = point(link.other)
      const distance = Math.hypot(position.x + link.own.x - target.x, position.y + link.own.y - target.y)
      bypassCost += distance * 10 + Math.max(distance - 5, 0) * 100
    }
  }
  return { crossings, congestion, length, pairedLength, bypassCost }
}

function grade(placed, paths, width, height) {
  const metrics = { ...measureLayout(placed.values(), width, height), ...pathMetrics(placed, paths) }
  const balance = Math.abs(metrics.offsetX) + Math.abs(metrics.offsetY)
  // 固定板框时，单纯追求飞线最短会把器件挤成一团，留下很大的连续空区。
  // 以真实最大空矩形面积计分，避免用外接框面积掩盖板面空置。
  const emptyPenalty = metrics.empty.area * 0.42
  const score = metrics.bypassCost + metrics.length + metrics.pairedLength * 2 + metrics.congestion * 2 +
    6 * balance + emptyPenalty + metrics.emptyFraction * (width + height) * 5 + width * height * 0.1
  return { metrics, score }
}

// 同占位的串联元件初排时会被先放置的邻居挡住，逐对尝试交换可减少交叉。
// 只换自由器件的坐标，不改变封装旋转、位号、引脚或网表。
function refine(placed, paths, width, height, limits, best) {
  const free = [...placed].filter(([p]) => !p.edge && p.x == null && p.y == null)
  // 空区改善不能靠把孤立元件抛到板边来换，限制每次调整增加的飞线长度。
  const better = (trial) => trial.score < best.score - 1e-6 && trial.metrics.length <= best.metrics.length + 2
  for (let i = 0; i < free.length; i++) {
    const [part, a] = free[i]
    for (let j = 0; j < i; j++) {
      const [peer, b] = free[j]
      if (a.w !== b.w || a.h !== b.h || part.clearance !== peer.clearance) continue
      const swap = () => {
        const { x, y } = a
        a.x = b.x
        a.y = b.y
        b.x = x
        b.y = y
      }
      swap()
      const trial = grade(placed, paths, width, height)
      if (better(trial)) best = trial
      else swap()
    }
  }
  // 每次仅沿一条轴移动，取相邻封装围成的合法走廊，保留装配间隙。
  for (const [part, pos] of free) {
    for (const key of ['x', 'y']) {
      const otherKey = key === 'x' ? 'y' : 'x'
      const span = key === 'x' ? 'w' : 'h', otherSpan = key === 'x' ? 'h' : 'w'
      let high = ((key === 'x' ? width : height) - pos[span]) / 2 - limits.margin
      let low = -high
      for (const other of placed.values()) {
        if (pos === other) continue
        const gap = Math.max(limits.gap, part.clearance, other.clearance)
        if (Math.abs(other[otherKey] - pos[otherKey]) >= (other[otherSpan] + pos[otherSpan]) / 2 + gap - 1e-6) continue
        const room = (pos[span] + other[span]) / 2 + gap
        if (other[key] > pos[key]) high = Math.min(high, other[key] - room)
        else low = Math.max(low, other[key] + room)
      }
      if (high - low < 0.01) continue
      let chosen = pos[key]
      for (const value of [low, high, (low + high) / 2, (low + pos[key] * 3) / 4, (high + pos[key] * 3) / 4]) {
        if (Math.abs(value - chosen) < 0.01) continue
        pos[key] = Math.round(value * 1e6) / 1e6
        const trial = grade(placed, paths, width, height)
        if (better(trial)) { best = trial; chosen = pos[key] }
      }
      pos[key] = chosen
    }
  }
  return best
}

function chooseLayout(parts, paths, width, height, limits, fixedWidth, fixedHeight) {
  const free = parts.filter((p) => p.edge && !p.rf && p.x == null && p.y == null)
  const variants = [new Map()]
  if (free.length && parts.length <= 160) {
    // 从长边和短边两侧分别尝试接口分区。短网直连时仍可选紧凑排布。
    for (const axis of ['x', 'y']) {
      for (const sign of [1, -1]) {
        const targets = new Map()
        free.forEach((p, i) => {
          if (!insertionSide(p)?.[axis]) targets.set(p, { [axis]: sign * (i % 2 ? -0.9 : 0.9) })
        })
        if (targets.size) variants.push(targets)
      }
    }
  }
  // 机械定位固定接口和显示窗后，围绕它们的主芯片仍需从不同方向试摆。
  const chips = parts.filter((p) => p.ic && !p.edge && p.x == null && p.y == null)
  if (chips.length > 1 && !free.length && parts.length <= 160) {
    for (const axis of ['x', 'y']) {
      for (const sign of [1, -1]) {
        variants.push(new Map(chips.map((part) => [part, { [axis]: sign * 0.8 }])))
      }
    }
  }
  const candidates = []
  for (const targets of variants) {
    for (const largeFirst of [false, true]) {
      const candidate = place(parts, width, height, limits, largeFirst, targets)
      if (!candidate) continue
      const { placed, extent } = candidate
      const w = fitAxis(placed, 'x', width, extent.left, extent.right, limits.margin, fixedWidth)
      const h = fitAxis(placed, 'y', height, extent.bottom, extent.top, limits.margin, fixedHeight)
      candidates.push({ placed, width: w, height: h, ...grade(placed, paths, w, h) })
    }
  }
  if (!candidates.length) return
  candidates.sort((a, b) => a.score - b.score)
  let best = candidates[0]
  // 局部搜索会反复计算交叉和空区，设定规模上限，避免大板阻塞。
  if (parts.length <= 60 && paths.length <= 180) {
    for (const candidate of candidates.slice(0, 3)) {
      const { placed, width, height, score, metrics } = candidate
      Object.assign(candidate, refine(placed, paths, width, height, limits, { score, metrics }))
      if (candidate.score < best.score) best = candidate
    }
  }
  const layout = new Map([...best.placed].map(([part, position]) => [part.component, position]))
  return { layout, width: best.width, height: best.height, metrics: best.metrics }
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
  const paths = buildLinks(parts, connections, netNames)
  const axis = (value) => {
    if (value == null || value === '') return undefined
    if (!(Number(value) > 0 && Number.isFinite(Number(value)))) throw new Error('板框宽度和高度必须为正数，自动计算请留空。')
    return Number(value)
  }
  const fixedWidth = axis(board.width), fixedHeight = axis(board.height)
  const anchors = []
  for (const part of parts) {
    if (part.x == null || part.y == null) continue
    if ((fixedWidth && Math.abs(part.x) + part.w / 2 > fixedWidth / 2 - limits.margin + 1e-6) ||
        (fixedHeight && Math.abs(part.y) + part.h / 2 > fixedHeight / 2 - limits.margin + 1e-6)) {
      throw new Error('固定器件 ' + part.component.name + ' 超出板框布局空间或边缘间距要求，请调整坐标或板框。')
    }
    // 两个坐标均锁定时不会进入自动避让。只拦截同点或双方实测、标准贴片包络的明显重叠，
    // 去掉估算边余量，避免把接近放置误判成器件碰撞。
    const known = (p) => (p.measured || passivePitch[p.footprint] || p.pinrow || p.rf) && p.angle % 90 === 0
    for (const other of anchors) {
      const dx = Math.abs(part.x - other.x), dy = Math.abs(part.y - other.y)
      if ((dx < 1e-6 && dy < 1e-6) || (known(part) && known(other) &&
          dx < (part.w + other.w) / 2 - 0.8 && dy < (part.h + other.h) / 2 - 0.8)) {
        throw new Error('固定器件 ' + part.component.name + ' 与 ' + other.component.name + ' 的封装位置重叠，请调整坐标或解除定位。')
      }
    }
    anchors.push(part)
  }
  // 给走线预留通道，失败时只扩大未指定的维度。板框或坐标有机械约束时不自行改动。
  const targetArea = area * 1.22
  let width = fixedWidth ?? Math.ceil(Math.max(minWidth, fixedHeight ? targetArea / fixedHeight : Math.sqrt(targetArea * 1.4)))
  let height = fixedHeight ?? Math.ceil(Math.max(minHeight, targetArea / width))
  for (let attempt = 0; attempt < 10; attempt++) {
    const best = chooseLayout(parts, paths, width, height, limits, fixedWidth, fixedHeight)
    if (best) return best
    if (fixedWidth && fixedHeight) break
    if (!fixedWidth) width = Math.ceil(width * 1.12)
    if (!fixedHeight) height = Math.ceil(height * 1.12)
  }
  throw new Error('无法在当前板框与固定器件之间留出布局空间，请调整机械位置或板框。')
}
