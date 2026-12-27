import { measureRouting } from './routing-quality.js'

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
  let emptyBox = null
  // 逐行累积空白高度，单调栈求最大空矩形，避免大板按行数平方扫描。
  const heights = new Uint16Array(cols + 1)
  for (const [y, row] of grid.entries()) {
    const stack = []
    for (let x = 0; x <= cols; x++) {
      heights[x] = row[x] || x === cols ? 0 : heights[x] + 1
      while (stack.length && heights[stack.at(-1)] > heights[x]) {
        const h = heights[stack.pop()]
        const start = (stack.at(-1) ?? -1) + 1
        const width = Math.min(x * cell, bbox.w) - start * cell
        const height = Math.min((y + 1) * cell, bbox.h) - (y + 1 - h) * cell
        if (width * height > largestEmpty) {
          largestEmpty = width * height
          emptyBox = { x: bbox.x + start * cell, y: bbox.y + (y + 1 - h) * cell, w: width, h: height }
        }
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
    emptyBox,
    routing: measureRouting(model),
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
  const box = metrics.emptyBox
  const fraction = metrics.largestEmptyAreaMm2 / (model.board.bbox.w * model.board.bbox.h)
  if (metrics.boxes >= 8 && (metrics.utilization < 0.25 || fraction > 0.3)) {
    items.push({
      id: 'layout-sparse', level: 'warn', title: '板面布局偏空',
      detail: '器件外框覆盖约 ' + round(metrics.utilization * 100) + '%，最大未放器件的矩形约 ' +
        (box ? round(box.w) + ' × ' + round(box.h) + ' mm，' : '') + '占外接板框 ' + round(fraction * 100) + '%。' +
        '请先核对安装孔、天线净空和插拔空间。无机械约束时可缩小板框，固定尺寸时可调整功能分区。',
      refs: [],
      ...(box ? { location: { x: box.x + box.w / 2, y: box.y + box.h / 2, layer: 'Edge.Cuts' } } : {}),
    })
  }
  if (metrics.routing.fragmented) {
    items.push({
      id: 'layout-routing-complexity', level: 'warn', title: '走线碎段偏多',
      detail: '普通网络的分段或短段偏多。全板共 ' + metrics.routing.segments + ' 段联网直线，其中 ' +
        metrics.routing.shortSegments + ' 段短于自身线宽。请检查绕行、折返和过孔，在保留焊盘、分支和净距的前提下简化路径。',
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
