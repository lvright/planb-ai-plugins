// 叠层与回流路径检查：识别 GND/PWR 内层、相邻参考平面、盲埋孔厚度与深径比。
const GND_RE = /GND|VSS|AGND|DGND/i
const PWR_RE = /VCC|VDD|VBUS|VIN|VOUT|3V3|5V|PWR/i

function copperOrder(board) {
  return (board.layers || [])
    .filter((layer) => layer && layer.kind === 'copper' && layer.name !== 'F&B.Cu')
    .map((layer) => layer.name)
}

function layerRoles(model) {
  const order = copperOrder(model.board || {})
  const inner = new Set(order.slice(1, -1))
  const zones = new Map()
  for (const item of model.pcb?.items || []) {
    if (!item || item.t !== 'zone' || !item.net || !item.layer) continue
    if (!zones.has(item.layer)) zones.set(item.layer, new Set())
    zones.get(item.layer).add(String(item.net))
  }
  const roles = new Map()
  for (const name of order) {
    let role = 'signal'
    if (inner.has(name)) {
      const nets = [...(zones.get(name) || [])]
      if (nets.some((net) => GND_RE.test(net))) role = 'GND'
      else if (nets.some((net) => PWR_RE.test(net))) role = 'PWR'
    }
    roles.set(name, role)
  }
  return { order, roles }
}

function traceCounts(model) {
  const counts = new Map()
  for (const item of model.pcb?.items || []) {
    if (!item || (item.t !== 'line' && item.t !== 'arc')) continue
    if (!item.layer || !item.layer.endsWith('.Cu')) continue
    counts.set(item.layer, (counts.get(item.layer) || 0) + 1)
  }
  return counts
}

function spanThickness(board, via) {
  const rows = Array.isArray(board.stackup) ? board.stackup : []
  const from = rows.findIndex((row) => row.name === via.layers?.[0])
  const to = rows.findIndex((row) => row.name === via.layers?.[1])
  if (from < 0 || to < 0 || from === to) return 0
  const lo = Math.min(from, to)
  const hi = Math.max(from, to)
  let total = 0
  for (let index = lo; index <= hi; index++) total += Number(rows[index]?.thicknessMm) || 0
  return total
}

export function stackupChecks(model) {
  const board = model.board || {}
  const layers = board.copperLayerCount || 0
  const { order, roles } = layerRoles(model)
  const traces = traceCounts(model)
  const items = []
  if (layers < 4 || order.length < 2) {
    const counts = { blind: 0, buried: 0, micro: 0, through: 0 }
    for (const via of model.pcb?.items || []) {
      if (via?.t !== 'via') continue
      const type = via.viaType === 'blind' ? 'blind' : via.viaType === 'buried' ? 'buried' : via.viaType === 'micro' ? 'micro' : 'through'
      counts[type] += 1
    }
    return { items, meta: { layers: order.map((name) => ({ name, role: 'signal', traces: traces.get(name) || 0 })), ...counts, explicitStackup: Array.isArray(board.stackup) && board.stackup.some((row) => row && row.source === 'file') } }
  }
  const reverseRoles = (name) => roles.get(name) || 'signal'
  const planeLayers = order.filter((name) => ['GND', 'PWR'].includes(reverseRoles(name)))
  if (!planeLayers.length && [...traces.keys()].some((name) => order.includes(name))) {
    items.push({
      id: 'reference-plane-missing',
      level: 'warn',
      title: '多层板没有参考平面',
      detail: '当前 ' + layers + ' 层板没有识别到 GND/PWR 内层 zone。请用叠层编辑器或铺铜给 In1/内层分配参考平面；信号层跨分割和回流会不可控。',
      refs: [],
    })
  }
  for (const name of order.slice(1, -1)) {
    if (!(traces.get(name) > 0)) continue
    if (['GND', 'PWR'].includes(reverseRoles(name))) continue
    const index = order.indexOf(name)
    const adjacent = [order[index - 1], order[index + 1]].filter(Boolean)
    if (adjacent.length && !adjacent.some((layer) => ['GND', 'PWR'].includes(reverseRoles(layer)))) {
      items.push({
        id: 'return-path-uncontrolled-' + name,
        level: 'warn',
        title: '内层信号缺少相邻参考平面',
        detail: name + ' 上有 ' + traces.get(name) + ' 段走线，但相邻层 ' + adjacent.join('、') + ' 都不是 GND/PWR 平面。请调整叠层，让每个信号层至少邻接一个完整参考平面。',
        refs: [], location: { x: board.bbox ? board.bbox.x + board.bbox.w / 2 : 0, y: board.bbox ? board.bbox.y + board.bbox.h / 2 : 0, layer: name, net: '' },
      })
    }
  }
  const vias = (model.pcb?.items || []).filter((item) => item && item.t === 'via')
  const counts = { blind: 0, buried: 0, micro: 0, through: 0 }
  let worstRatio = 0
  let worstVia = null
  for (const via of vias) {
    const type = via.viaType === 'blind' ? 'blind' : via.viaType === 'buried' ? 'buried' : via.viaType === 'micro' ? 'micro' : 'through'
    counts[type] += 1
    if (type !== 'through' && !via.customStack) {
      const depth = spanThickness(board, via)
      if (depth > 0 && via.drill > 0) {
        const ratio = depth / via.drill
        if (ratio > worstRatio) { worstRatio = ratio; worstVia = via }
        if (ratio > 10 && counts[type] <= 12) {
          items.push({
            id: 'blind-via-aspect-ratio-' + (via.x ?? 0) + '-' + (via.y ?? 0),
            level: 'warn',
            title: '盲埋孔深径比过大',
            detail: '过孔 ' + (via.layers || []).join(' → ') + ' 的层间厚度约 ' + depth.toFixed(2) + ' mm、钻孔 ' + via.drill + ' mm，深径比约 ' + ratio.toFixed(1) + ':1，超过常见 10:1 工艺建议。请扩孔、减层或与板厂确认。',
            refs: [], location: { x: via.x, y: via.y, layer: 'via', net: via.net || '' },
          })
        }
      }
    }
  }
  const explicit = Array.isArray(board.stackup) && board.stackup.some((row) => row && row.source === 'file')
  if ((counts.blind || counts.buried || counts.micro) && !explicit) {
    items.push({
      id: 'blind-via-stackup-undefined', level: 'warn', title: '盲埋孔缺少明确叠层',
      detail: '检测到 ' + (counts.blind + counts.buried + counts.micro) + ' 个盲孔/埋孔/微孔，但叠层厚度来自默认值。请在叠层编辑器/EDA 中定义介质与铜层厚度，并让板厂确认压合次数与钻孔顺序。', refs: [],
    })
  }
  return {
    items,
    meta: {
      layers: order.map((name) => ({ name, role: reverseRoles(name), traces: traces.get(name) || 0 })),
      ...counts,
      explicitStackup: Boolean(explicit),
      worstBlindAspectRatio: worstRatio ? Math.round(worstRatio * 10) / 10 : null,
      worstBlindVia: worstVia ? { layers: worstVia.layers, drill: worstVia.drill, x: worstVia.x, y: worstVia.y } : null,
    },
  }
}
