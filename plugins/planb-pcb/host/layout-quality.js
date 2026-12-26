// 布局质量检查：只读模型，识别板面过空、走线过碎、去耦电容离 IC 过远等“能连通但不好看/不专业”的问题。
const IC_REF = /^(?:U|IC|Q)\d+/i
const CAP_REF = /^C\d+/i
const GROUND_NET = /(?:^|[^A-Z0-9])(?:GND|AGND|DGND|PGND|VSS)(?:\d*)(?:$|[^A-Z0-9])/i

function round(value, digits = 1) {
  const factor = 10 ** digits
  return Math.round((Number(value) || 0) * factor) / factor
}

function footprintBoxes(model) {
  const boxes = []
  for (const fp of model.pcb.footprints || []) {
    if (fp.bbox && fp.bbox.w > 0 && fp.bbox.h > 0) boxes.push(fp.bbox)
    else if (Number.isFinite(fp.x) && Number.isFinite(fp.y)) boxes.push({ x: fp.x - 1, y: fp.y - 1, w: 2, h: 2 })
  }
  return boxes
}

export function measureLayout(model) {
  const bbox = model.board && model.board.bbox
  const boxes = footprintBoxes(model)
  if (!bbox || !boxes.length) return null
  const cell = Math.max(0.5, bbox.w / 1024, bbox.h / 1024, Math.min(1, Math.min(bbox.w, bbox.h) / 80))
  const cols = Math.max(1, Math.ceil(bbox.w / cell))
  const rows = Math.max(1, Math.ceil(bbox.h / cell))
  const grid = Array.from({ length: rows }, () => new Uint8Array(cols))
  for (const box of boxes) {
    const x0 = Math.max(0, Math.floor((box.x - bbox.x) / cell))
    const x1 = Math.min(cols, Math.ceil((box.x + box.w - bbox.x) / cell))
    const y0 = Math.max(0, Math.floor((box.y - bbox.y) / cell))
    const y1 = Math.min(rows, Math.ceil((box.y + box.h - bbox.y) / cell))
    for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) grid[y][x] = 1
  }
  let occupied = 0
  for (const row of grid) for (const value of row) occupied += value
  let largestEmpty = 0
  // 逐行累积空白高度，单调栈求最大空矩形，避免大板按行数平方扫描。
  const heights = new Uint16Array(cols + 1)
  for (const row of grid) {
    const stack = []
    for (let x = 0; x <= cols; x++) {
      heights[x] = row[x] || x === cols ? 0 : heights[x] + 1
      while (stack.length && heights[stack.at(-1)] > heights[x]) {
        const h = heights[stack.pop()]
        largestEmpty = Math.max(largestEmpty, h * (x - (stack.at(-1) ?? -1) - 1) * cell * cell)
      }
      stack.push(x)
    }
  }
  const copper = new Map()
  for (const item of model.pcb.items || []) {
    if (item && (item.t === 'line' || item.t === 'arc') && item.net) {
      const list = copper.get(item.net) || []
      list.push(item)
      copper.set(item.net, list)
    }
  }
  const pads = new Map()
  for (const pad of model.pcb.items || []) {
    if (pad && pad.t === 'pad' && pad.net) {
      const list = pads.get(pad.net) || []
      list.push(pad)
      pads.set(pad.net, list)
    }
  }
  const routedNets = [...copper.keys()].filter((net) => (pads.get(net) || []).length >= 2)
  const segments = [...copper.values()].reduce((sum, list) => sum + list.length, 0)
  const netSegments = routedNets.length ? segments / routedNets.length : 0
  return {
    utilization: occupied / (cols * rows),
    largestEmptyAreaMm2: largestEmpty,
    routedNets: routedNets.length,
    segments,
    netSegments: round(netSegments, 1),
    boxes: boxes.length,
  }
}

function decouplingDistance(model) {
  const pads = (model.pcb.items || []).filter((item) => item && item.t === 'pad' && item.net)
  const byNet = new Map(), byRef = new Map()
  for (const pad of pads) {
    if (!byRef.has(pad.ref)) byRef.set(pad.ref, [])
    byRef.get(pad.ref).push(pad)
    const list = byNet.get(pad.net) || []
    list.push(pad)
    byNet.set(pad.net, list)
  }
  const findings = []
  for (const fp of model.pcb.footprints || []) {
    if (!CAP_REF.test(fp.ref || '')) continue
    const own = byRef.get(fp.ref) || []
    if (own.length < 2) continue
    const ground = own.filter((pad) => GROUND_NET.test(pad.net))
    const signal = own.filter((pad) => !GROUND_NET.test(pad.net))
    if (!ground.length || !signal.length) continue
    let best = { distance: Infinity, net: '', ref: '' }
    for (const pad of signal) {
      for (const other of byNet.get(pad.net) || []) {
        if (!IC_REF.test(other.ref || '') || other.ref === fp.ref) continue
        const distance = Math.hypot(Number(other.x) - Number(pad.x), Number(other.y) - Number(pad.y))
        if (distance < best.distance) best = { distance, net: pad.net, ref: other.ref, pin: other.pin, pad }
      }
    }
    if (Number.isFinite(best.distance) && best.distance > 10) findings.push({ pin: best.pin, pad: best.pad, cap: fp.ref, distance: round(best.distance), ic: best.ref, net: best.net })
  }
  return findings
}

export function layoutQualityChecks(model) {
  const items = []
  if (!model.pcb || !model.board || !model.board.bbox) return { items, meta: null }
  const metrics = measureLayout(model)
  if (!metrics) return { items, meta: metrics }
  if (metrics.boxes >= 8 && metrics.utilization < 0.25) {
    items.push({
      id: 'layout-sparse', level: 'warn', title: '板面布局偏空',
      detail: '器件外框只覆盖约 ' + round(metrics.utilization * 100) + '% 的板面，最大连续空区约 ' + round(metrics.largestEmptyAreaMm2) + ' mm²。' +
        '若没有机械/天线净空要求，建议缩小板框或改用更紧凑的功能分区布局，避免走线被拉长。',
      refs: [],
    })
  }
  if (metrics.routedNets >= 8 && metrics.segments >= 100 && metrics.netSegments > 12) {
    items.push({
      id: 'layout-routing-complexity', level: 'warn', title: '走线碎段偏多',
      detail: '已布线 ' + metrics.routedNets + ' 个网络共 ' + metrics.segments + ' 段，平均每网络 ' + metrics.netSegments + ' 段。走线拐弯/碎段偏多，说明布局拉长了路径；建议先优化布局，再重新自动布线。',
      refs: [],
    })
  }
  for (const finding of decouplingDistance(model)) {
    items.push({
      id: 'decoupling-far-' + finding.cap, rule: 'decoupling-far', level: 'warn', title: '去耦/RC 电容距 IC 过远',
      detail: finding.cap + ' 距所连 ' + finding.ic + '.' + finding.pin + '（' + finding.net + '）约 ' + finding.distance + ' mm。去耦/RC 电容应靠近对应 IC 引脚，避免长回路和额外电感。',
      refs: [finding.cap, finding.ic], location: { x: finding.pad.x, y: finding.pad.y, net: finding.net, layer: finding.pad.layer },
    })
  }
  return { items, meta: metrics }
}
