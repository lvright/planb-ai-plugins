import { copperDistance, copperGeometry } from './copper-geometry.js'

const EPS = 1e-7
const MAX_OBJECTS = 80000
const MAX_SWEEP = 5000000
const MAX_DISTANCE_WORK = 8000000
const MAX_ISSUES = 500
const MAX_AIRWIRES = 2000
const MAX_MST_WORK = 2000000

const mm = (n) => Number(n.toFixed(5))
const threshold = (value, fallback) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback
const kinds = { pad: '焊盘', via: '过孔', line: '走线', arc: '弧线', zone: '铺铜' }

function layerOrder(board) {
  const names = new Set()
  for (const layer of board?.layers || []) {
    if (typeof layer?.name === 'string' && (layer.kind === 'copper' || layer.name.endsWith('.Cu'))) names.add(layer.name)
  }
  if (!names.size) {
    names.add('F.Cu')
    names.add('B.Cu')
  }
  const rank = (name) => name === 'F.Cu' ? -1 : name === 'B.Cu' ? Infinity : Number(/^In(\d+)\.Cu$/.exec(name)?.[1] || 0)
  return [...names].sort((a, b) => rank(a) - rank(b))
}

function layerSpan(item, layers) {
  if (item.t === 'via' || (item.t === 'pad' && item.through)) {
    if (!item.layers?.length) return [0, layers.length - 1]
    const a = layers.indexOf(item.layers[0]), b = layers.indexOf(item.layers.at(-1))
    if (a < 0 || b < 0 || a === b) return null
    return [Math.min(a, b), Math.max(a, b)]
  }
  const i = layers.indexOf(item.layer)
  return i < 0 ? null : [i, i]
}

function label({ item, net }) {
  if (item.plated === false) return '非镀孔'
  const pin = item.ref ? ' ' + item.ref + (item.pin ? '.' + item.pin : '') : ''
  return (net || '无网络') + ' ' + kinds[item.t] + pin
}

function issue(rule, title, detail, nodes, layer, x, y, level = 'error') {
  const refs = [...new Set(nodes.map((n) => n.item.ref).filter(Boolean))]
  const itemIndices = nodes.map((n) => n.index)
  const net = nodes.find((n) => n.net)?.net || ''
  const location = Number.isFinite(x) && Number.isFinite(y) ? { x: mm(x), y: mm(y), layer, net } : undefined
  return { id: rule + '-' + itemIndices.join('-'), rule, title, detail, refs, itemIndices, level, location }
}

function inspectObject(node, layer, coverage, add) {
  const { item, geometry, net } = node
  const [x, y] = geometry.points[0]
  if (item.plated === false) return
  if (!net && item.t !== 'zone' && item.t !== 'pad') {
    const detail = label(node) + ' 未指定网络，请核对铜图元的网络归属。'
    add(issue('copper-unassigned', '铜图元没有网络', detail, [node], layer, item.x ?? x, item.y ?? y, 'warn'))
  }
  if (item.t !== 'via' && !(item.t === 'pad' && item.through)) return
  const diameter = item.t === 'via' ? item.size : Math.min(item.w, item.h)
  if (!Number.isFinite(item.drill) || item.drill <= 0) {
    add(issue('drill-invalid', '钻孔尺寸无效', label(node) + ' 缺少有效孔径，请核对钻孔定义。', [node], layer, item.x, item.y))
    return
  }
  const ring = (diameter - item.drill) / 2
  if (ring < coverage.minAnnularRingMm - EPS) {
    const detail = label(node) + ' 最窄孔环 ' + mm(ring) + ' mm，低于 ' + coverage.minAnnularRingMm + ' mm。请增大焊盘或减小孔径。'
    add(issue('annular-ring', '孔环不足', detail, [node], layer, item.x, item.y))
  }
}

function root(node) {
  while (node.parent !== node) {
    node.parent = node.parent.parent
    node = node.parent
  }
  return node
}

function inspectPair(a, b, layer, clearance, add) {
  if (a.item.keepout || b.item.keepout) {
    if (a.item.keepout && b.item.keepout) return
    const [area, node] = a.item.keepout ? [a, b] : [b, a]
    const key = { line: 'tracks', arc: 'tracks', via: 'vias', pad: 'pads', zone: 'copperpour' }[node.item.t]
    if (!area.item.keepout[key]) return
    const { gap, x, y } = copperDistance(area.geometry, node.geometry)
    if (gap <= EPS) {
      const detail = layer + ' 的禁布区与' + label(node) + ' 相交，请调整位置或核对禁布规则。'
      add(issue('keepout-' + key, '进入禁布区', detail, [node, area], layer, x, y))
    }
    return
  }
  const same = a.net && a.net === b.net
  const hole = a.item.plated === false || b.item.plated === false
  // 普通过孔不做盘中孔工艺。已连通的同网焊盘也不能跳过新增钻孔的重叠检查。
  const viaPair = (a.item.draftVia && ['pad', 'via'].includes(b.item.t)) ||
    (b.item.draftVia && ['pad', 'via'].includes(a.item.t))
  if (!hole && same && !viaPair && root(a) === root(b)) return
  const { gap, x, y } = copperDistance(a.geometry, b.geometry)
  if (gap > EPS && gap >= clearance - EPS) return
  if (!hole && same) {
    if (viaPair && gap <= EPS) {
      add(issue('via-overlap', '过孔与焊盘或过孔重叠', label(a) + ' 与 ' + label(b) + ' 重叠，请移动新增过孔。', [a, b], layer, x, y))
    }
    if (gap <= EPS) root(b).parent = root(a)
    return
  }
  const prefix = layer + ' 上的 ' + label(a) + ' 与 ' + label(b)
  const nodes = [a, b]
  if (gap > EPS) {
    const detail = prefix + ' 净距 ' + mm(gap) + ' mm，低于 ' + clearance + ' mm。请增大间距。'
    add(issue('copper-clearance', '间距不足', detail, nodes, layer, x, y))
  } else if (hole) {
    add(issue('copper-hole', '非镀孔重叠', prefix + ' 相交，请调整孔位或铜图元。', nodes, layer, x, y))
  } else if (!a.net || !b.net) {
    add(issue('copper-unassigned-contact', '无网络铜图元接触', prefix + ' 接触，请核对网络归属并移除意外连接。', nodes, layer, x, y))
  } else {
    add(issue('copper-short', '异网短路', prefix + ' 接触，请分开走线并核对网络。', nodes, layer, x, y))
  }
}

// 扫描线只让外接框相邻且铜层相交的对象进入精确判定。按多边形边数加权限制工作量。
function sweep(nodes, layers, coverage, add) {
  const clearance = coverage.minClearanceMm
  nodes.sort((a, b) => a.geometry.minX - b.geometry.minX || a.index - b.index)
  let visits = 0, work = 0
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i], g = a.geometry
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j], h = b.geometry
      if (h.minX - g.maxX > clearance) break
      if (++visits > MAX_SWEEP) return false
      if (h.minY - g.maxY > clearance || g.minY - h.maxY > clearance) continue
      if (a.lo > b.hi || b.lo > a.hi) {
        if (a.item.t === 'via' && b.item.t === 'via' && (a.item.draftVia || b.item.draftVia) &&
            Math.hypot(a.item.x - b.item.x, a.item.y - b.item.y) <= (a.item.drill + b.item.drill) / 2) {
          add(issue('via-stack', '不支持叠孔', '不同跨度的钻孔投影重叠，请错开放孔。', [a, b], layers[a.lo], a.item.x, a.item.y))
        }
        continue
      }
      work += g.points.length * h.points.length
      if (work > MAX_DISTANCE_WORK) return false
      coverage.pairs++
      inspectPair(a, b, layers[Math.max(a.lo, b.lo)], clearance, add)
      if (coverage.truncated) return false
    }
  }
  return true
}

// 收缩已连通的焊盘集，再按中心距构造最小生成树。超大网络退回按坐标连接，断点数不变。
function connectGroups(groups, emit, budget) {
  let count = 0
  for (const group of groups) count += group.length
  if (count * count > budget.remaining) {
    groups.sort((a, b) => a[0].item.x - b[0].item.x || a[0].item.y - b[0].item.y)
    for (let i = 1; i < groups.length; i++) if (!emit(groups[i - 1][0], groups[i][0])) return false
    return true
  }
  budget.remaining -= count * count
  const pending = groups.map((pads) => ({ pads, d2: Infinity }))
  let current = pending.shift()
  while (pending.length) {
    let best = 0
    for (let i = 0; i < pending.length; i++) {
      const target = pending[i]
      for (const a of current.pads) {
        for (const b of target.pads) {
          const d2 = (a.item.x - b.item.x) ** 2 + (a.item.y - b.item.y) ** 2
          if (d2 < target.d2) Object.assign(target, { d2, a, b })
        }
      }
      if (target.d2 < pending[best].d2) best = i
    }
    current = pending.splice(best, 1)[0]
    if (!emit(current.a, current.b)) return false
  }
  return true
}

function findOpens(nodes, layers, airwires, uncertain, add) {
  const nets = new Map()
  for (const n of nodes) {
    if (!n.net || n.item.t !== 'pad' || n.item.plated === false) continue
    if (!nets.has(n.net)) nets.set(n.net, new Map())
    const groups = nets.get(n.net)
    const key = root(n)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(n)
  }
  const budget = { remaining: MAX_MST_WORK }
  for (const [net, groups] of nets) {
    if (groups.size < 2) continue
    const complete = connectGroups([...groups.values()], (a, b) => {
      if (airwires.length >= MAX_AIRWIRES) return false
      const { x: x1, y: y1 } = a.item, { x: x2, y: y2 } = b.item
      const layer = layers[a.lo]
      airwires.push({ net, x1, y1, x2, y2 })
      const partial = uncertain.has(net) || uncertain.has('*')
      const title = partial ? '网络连通性待复核' : '网络未连通'
      const detail = label(a) + ' 与 ' + label(b) + ' 之间未找到导电路径。' +
        (partial ? '部分图元未参与检查，请在源工程中核对连接。' : '请按飞线补线或核对过孔层对。')
      add(issue('net-open', title, detail, [a, b], layer, x1, y1, partial ? 'warn' : 'error'))
      return true
    }, budget)
    if (!complete) return false
  }
  return true
}

/** 对已解析的物理铜图元做局部规则检查，不推断原理图的电气意图。 */
export function checkCopper(model, options = {}, onPad) {
  const source = model?.pcb?.items || []
  const hasSchematic = Boolean(model?.project?.schematicRoot || model?.schematic?.symbols?.length ||
    model?.schematicPages?.some((page) => page.schematic?.symbols?.length))
  const layers = layerOrder(model?.board)
  const nodes = [], items = [], airwires = []
  const uncertain = new Set(), skipped = new Set()
  const coverage = {
    complete: false, checked: 0, skipped: 0, pairs: 0, truncated: false,
    minClearanceMm: threshold(options.minClearanceMm, 0.15),
    minAnnularRingMm: threshold(options.minAnnularRingMm, 0.1),
  }
  const add = (row) => {
    if (items.length < MAX_ISSUES) items.push(row)
    else coverage.truncated = true
  }
  if (model?.pcb?.zoneIncomplete) {
    coverage.skipped++
    uncertain.add('*')
    skipped.add('不支持的铜区或禁布区')
  }
  for (let index = 0; index < source.length; index++) {
    const item = source[index]
    if (!item) continue
    if (item.t !== 'via' && item.t !== 'pad' && !layers.includes(item.layer) && !item.layer?.endsWith('.Cu')) continue
    if (coverage.truncated || nodes.length >= MAX_OBJECTS) {
      coverage.truncated = true
      break
    }
    const name = String(item.net || '')
    const net = name.trim() ? name : ''
    const span = layerSpan(item, layers)
    // 无网焊盘不产生飞线，需在跳过异形几何之前独立核对。保留悬空也应先在原理图确认并同步网表。
    if (item.t === 'pad' && item.plated !== false && !net) {
      const node = { item, index, net }
      const detail = label(node) + '。请核对引脚连接。仅在手册允许悬空时标记为未连接，再同步 PCB 网络。'
      const level = hasSchematic ? 'error' : 'warn'
      add(issue('copper-unassigned', '焊盘未分配网络', detail, [node], item.layer, item.x, item.y, level))
    }
    const noWidth = (item.t === 'line' || item.t === 'arc') && !(item.width > 0)
    const geometry = !span || noWidth ? null : copperGeometry(item)
    if (!geometry) {
      coverage.skipped++
      uncertain.add(net || '*')
      if (item.customStack) skipped.add('自定义焊盘叠层')
      else if (item.drillSlot) skipped.add('槽孔')
      else if (item.drillOffset) skipped.add('偏心孔')
      else if (item.keepout) skipped.add('无效的禁布区')
      else if (item.t === 'zone') skipped.add('未填充或无效的铺铜')
      else if (item.t === 'pad') skipped.add('异形或无效焊盘')
      else skipped.add('无效尺寸、层对或其他铜层图形')
      continue
    }
    const [lo, hi] = span
    const node = { item, index, net, geometry, lo, hi }
    node.parent = node
    nodes.push(node)
    inspectObject(node, layers[lo], coverage, add)
  }
  coverage.checked = nodes.length
  if (!coverage.truncated && !sweep(nodes, layers, coverage, add)) coverage.truncated = true
  if (!coverage.truncated && !findOpens(nodes, layers, airwires, uncertain, add)) coverage.truncated = true
  if (coverage.truncated) {
    items.push({ id: 'copper-budget', level: 'error', title: '铜层检查未完成', detail: '图元、比较次数或问题数量达到上限。请在原始工程中执行完整设计规则检查。', refs: [] })
  }
  if (coverage.skipped || !nodes.length) {
    const detail = coverage.skipped ? coverage.skipped + ' 个图元跳过检查，涉及' + [...skipped].join('、') + '。' : '没有可检查的铜图元。'
    items.push({ id: 'copper-incomplete', level: 'warn', title: '铜层检查范围有限', detail: detail + '请在原始工程中复核。', refs: [] })
  }
  coverage.complete = nodes.length > 0 && !coverage.skipped && !coverage.truncated
  if (onPad && coverage.complete) {
    for (const n of nodes) if (n.net && n.item.t === 'pad' && n.item.plated !== false) onPad(n.item, root(n).index)
  }
  return { items, airwires, coverage }
}
