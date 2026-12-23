import { copperGeometry, copperDistance } from './copper-geometry.js'

// 弧按纵向极值分段，射线穿过端点时使用半开区间，内切槽与外框一并按奇偶规则判定。
function rayCrossings({ arc, points }, x, y) {
  if (!arc) {
    const [[ax, ay], [bx, by]] = points
    return Number((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay))
  }
  const end = arc.start + arc.sweep
  const dy = y - arc.y
  if (Math.abs(dy) > arc.r) return 0
  const dx = Math.sqrt(arc.r ** 2 - dy ** 2)
  let hits = 0
  let start = arc.start
  let ay = arc.y + arc.r * Math.sin(start)
  const first = Math.floor(start / Math.PI - 0.5) + 1
  for (let i = first; start < end; i++) {
    const stop = Math.min(end, (i + 0.5) * Math.PI)
    const by = arc.y + arc.r * Math.sin(stop)
    if ((ay > y) !== (by > y) && x < arc.x + Math.sign(Math.cos((start + stop) / 2)) * dx) hits++
    start = stop
    ay = by
  }
  return hits
}

function boundary(items) {
  const edges = []
  const append = (item) => edges.push(copperGeometry({ ...item, width: 0 }))
  for (const item of items) {
    if (item.layer !== 'Edge.Cuts' || item.t === 'text') continue
    if (item.t === 'line' || item.t === 'arc') append(item)
    else if (item.t === 'circle') {
      const { cx, cy, r } = item
      for (const k of [1, -1]) append({ t: 'arc', sx: cx - r, sy: cy, mx: cx, my: cy + k * r, ex: cx + r, ey: cy })
    } else {
      const { x, y, w, h } = item
      const points = item.t === 'rect' ? [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] : item.points
      if (!points || points.length < 3) return []
      let [x1, y1] = points.at(-1)
      for (const [x2, y2] of points) {
        if (x1 !== x2 || y1 !== y2) append({ t: 'line', x1, y1, x2, y2 })
        x1 = x2
        y1 = y2
      }
    }
    if (edges.length > 20000) return []
  }
  return edges.every(Boolean) ? edges : []
}

export function checkBoardEdges(model, clearance) {
  const items = []
  if (!model.board?.outlineClosed) return { items, complete: false }
  const copper = model.pcb.items
  const edges = boundary(copper)
  let budget = 5000000
  function incomplete() {
    items.push({ id: 'edge-incomplete', level: 'warn', title: '板边检查未完成', detail: '轮廓无法解析或计算量超限，请在原生工程中核对板边间距。', refs: [] })
    return { items, complete: false }
  }
  if (!edges.length) return incomplete()
  for (const [index, item] of copper.entries()) {
    if (item.keepout || item.plated === false || (item.t !== 'via' && !item.layer?.endsWith('.Cu'))) continue
    const shape = copperGeometry(item)
    if (!shape) continue
    budget -= edges.length
    if (budget < 0 || items.length >= 250) return incomplete()
    const [x, y] = shape.points[0]
    let hits = 0
    let nearest = null
    for (const edge of edges) {
      if (edge.maxX >= x && edge.maxY >= y && edge.minY <= y) hits += rayCrossings(edge, x, y)
      if (edge.minX > shape.maxX + clearance || edge.maxX < shape.minX - clearance ||
          edge.minY > shape.maxY + clearance || edge.maxY < shape.minY - clearance) continue
      budget -= shape.points.length
      if (budget < 0) return incomplete()
      const d = copperDistance(shape, edge)
      if (!nearest || d.gap < nearest.gap) nearest = d
    }
    const outside = hits % 2 === 0
    if (!outside && (!nearest || nearest.gap >= clearance - 1e-7)) continue
    const touching = outside || nearest.gap <= 1e-7
    const title = touching ? '铜箔触及板边或越界' : '铜到板边间距不足'
    const layer = item.t === 'via' ? item.layers?.[0] || 'F.Cu' : item.layer
    const net = item.net || ''
    const detail = (net || '未分配网络') + ' · ' + layer + (touching
      ? ' 的铜箔接触轮廓或位于板外，请检查外形、开槽与金手指设计。'
      : ' 到板边仅 ' + Number(nearest.gap.toFixed(4)) + ' mm，要求至少 ' + clearance + ' mm。')
    items.push({
      id: 'edge-clearance-' + index, rule: 'edge-clearance', level: 'error', title, detail,
      refs: item.ref ? [item.ref] : [], itemIndices: [index],
      location: { x: nearest?.x ?? x, y: nearest?.y ?? y, layer, net },
    })
  }
  return { items, complete: true }
}
