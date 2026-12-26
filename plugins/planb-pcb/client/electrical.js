import { copperDistance, copperGeometry } from '../host/copper-geometry.js'

const EPS = 1e-7
const positive = (value) => Number.isFinite(value) && value > 0
const blocked = (message) => ({ ok: false, message })
const isBarrel = (item) => item.t === 'via' || (item.t === 'pad' && item.through)

export function testNetworks(model) {
  const nets = new Map()
  for (const [index, item] of (model?.pcb?.items || []).entries()) {
    if (!item.net || item.keepout || item.plated === false) continue
    if (!nets.has(item.net)) nets.set(item.net, { name: item.net, pads: [], holes: 0, lines: 0 })
    const net = nets.get(item.net)
    if (item.t === 'pad') net.pads.push({ index, item, label: (item.ref || '焊盘') + '.' + (item.pin || '?') })
    if (item.t === 'line') net.lines++
    if (isBarrel(item)) net.holes++
  }
  return [...nets.values()].filter((net) => net.pads.length >= 2).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }))
}

// 各层铜中心之间的距离用于分段计算孔壁电阻，保留盲埋孔实际层对。
function stackOf(board) {
  const layers = []
  let depth = 0
  for (const layer of board?.stackup || []) {
    if (layer.type !== 'copper' && layer.type !== 'dielectric') continue
    if (!positive(layer.thicknessMm)) return []
    if (layer.type === 'copper') layers.push({ name: layer.name, z: depth + layer.thicknessMm / 2, um: layer.thicknessMm * 1000 })
    depth += layer.thicknessMm
  }
  return layers
}

function root(node) {
  while (node.parent) {
    if (node.parent.parent) node.parent = node.parent.parent
    node = node.parent
  }
  return node
}

function join(first, second) {
  const a = root(first), b = root(second)
  if (a !== b) a.parent = b
}

function junction(part, contact) {
  if (!part.cuts) return part.node
  const { x1, y1, x2, y2 } = part.item
  const t = ((contact.x - x1) * (x2 - x1) + (contact.y - y1) * (y2 - y1)) / part.length ** 2
  const cut = { t: Math.max(0, Math.min(1, t)) }
  part.cuts.push(cut)
  return cut
}

// 重叠铺线不是两根独立的并联导体，不能重复累计截面积。
function overlapping(a, b) {
  const [start, end] = a.shape.points
  const dx = (end[0] - start[0]) / a.length, dy = (end[1] - start[1]) / a.length
  const offsets = b.shape.points.map(([x, y]) => [x - start[0], y - start[1]])
  if (offsets.some(([x, y]) => Math.abs(x * dy - y * dx) > EPS)) return false
  const [p, q] = offsets.map(([x, y]) => x * dx + y * dy)
  return Math.min(a.length, Math.max(p, q)) - Math.max(0, Math.min(p, q)) > EPS
}

function buildConductors(items, layers, options) {
  const terminals = new Map(), edges = []
  const byLayer = layers.map(() => [])
  const resistivity = 17.24 * (1 + 0.00393 * (options.tempC - 20))
  let count = 0
  for (const [index, item] of items.entries()) {
    if (item.net !== options.net || item.keepout || item.plated === false) continue
    if (item.t === 'zone') return blocked('该网络含铺铜。需要二维电流分布求解，请改选只含走线的网络。')
    if (!['line', 'via', 'pad'].includes(item.t)) return blocked('该网络包含弧线或其他暂不支持的铜图形，请改选直线布线网络。')
    const shape = copperGeometry(item)
    if (!shape) return blocked('走线或焊盘几何数据不完整，请检查源文件。')
    const hole = isBarrel(item)
    const span = hole ? item.layers || (item.t === 'pad' ? [layers[0].name, layers.at(-1).name] : []) : [item.layer]
    const i = layers.findIndex((layer) => layer.name === span[0]), j = layers.findIndex((layer) => layer.name === span.at(-1))
    if (i < 0 || j < 0 || (hole && i === j)) return blocked('层叠和孔层对不匹配，请核对板层。')
    if (hole && (!positive(item.drill) || item.drill >= (item.size || Math.min(item.w, item.h)))) return blocked('孔径无效，请检查过孔和通孔焊盘。')
    let last
    for (let k = Math.min(i, j); k <= Math.max(i, j); k++) {
      if (++count > 800) return blocked('该网络铜图元过多，超出交互计算范围。请改选较小网络。')
      const node = {}
      const part = { item, shape, node }
      if (item.t === 'pad' && layers[k].name === item.layer) terminals.set(index, node)
      if (item.t === 'line') {
        part.length = Math.hypot(item.x2 - item.x1, item.y2 - item.y1)
        if (!positive(item.width) || part.length <= EPS) return blocked('存在无效线宽或零长度走线，请先修复。')
        part.cuts = [{ t: 0 }, { t: 1 }]
      }
      if (last) {
        const length = layers[k].z - layers[k - 1].z
        const section = Math.PI * (item.drill + options.platingUm / 1000) * options.platingUm
        edges.push({ a: last, b: node, r: resistivity * length / section, length, layer: layers[k - 1].name + ' → ' + layers[k].name, x: item.x, y: item.y, hole: true })
      }
      last = node
      byLayer[k].push(part)
    }
  }
  let contacts = 0
  for (const [k, parts] of byLayer.entries()) {
    for (let i = 0; i < parts.length; i++) {
      const first = parts[i], a = first.shape
      for (let j = i + 1; j < parts.length; j++) {
        const second = parts[j], b = second.shape
        if (a.maxX < b.minX || b.maxX < a.minX || a.maxY < b.minY || b.maxY < a.minY) continue
        const contact = copperDistance(a, b)
        if (contact.gap > EPS) continue
        if (++contacts > 4000) return blocked('接触点过多，请核对重复布线。')
        if (first.cuts && second.cuts && overlapping(first, second)) return blocked('同层线段存在重叠，请先合并重复布线。')
        // 焊盘按中心投影接入，避免焊盘内起笔与在同一处收笔算出不同的线长。
        join(junction(first, second.cuts ? contact : second.item), junction(second, first.cuts ? contact : first.item))
      }
    }
    for (const { item, cuts, length } of parts) {
      if (!cuts) continue
      cuts.sort((a, b) => a.t - b.t)
      for (let i = 1; i < cuts.length; i++) {
        const a = cuts[i - 1], b = cuts[i]
        const distance = (b.t - a.t) * length
        if (distance <= EPS) { join(a, b); continue }
        const mid = (a.t + b.t) / 2
        const r = resistivity * distance / (item.width * (options.copperUm ?? layers[k].um))
        edges.push({ a, b, r, length: distance, layer: item.layer, width: item.width, x: item.x1 + mid * (item.x2 - item.x1), y: item.y1 + mid * (item.y2 - item.y1) })
      }
    }
  }
  return { ok: true, terminals, edges }
}

// 负载端作参考点，注入 1 A 求等效电阻。节点电导矩阵正定，消元无需猜测分支电流。
function solve(graph, options) {
  const { from, to, currentA, limitMv } = options
  if (!graph.terminals.has(from) || !graph.terminals.has(to) || from === to) return blocked('请在同一网络中选择两个不同的焊盘。')
  const start = root(graph.terminals.get(from)), end = root(graph.terminals.get(to))
  if (start === end) return blocked('两端被视为同一接触点。无法解析局部铜面压降，请改选其他焊盘。')
  const edges = graph.edges.map((edge) => ({ ...edge, a: root(edge.a), b: root(edge.b) })).filter((edge) => edge.a !== edge.b)
  const connected = new Map([[start, 0]])
  for (const node of connected.keys()) {
    for (const { a, b } of edges) {
      if (a !== node && b !== node) continue
      const other = a === node ? b : a
      if (!connected.has(other)) connected.set(other, connected.size)
    }
  }
  if ([...graph.terminals.values()].some((terminal) => !connected.has(root(terminal)))) return blocked('网络存在未连通焊盘，请按飞线补齐走线和过孔后再试。')
  const n = connected.size
  if (n > 400) return blocked('网络超过 400 个求解节点，请改选较小网络。')
  const matrix = Array.from({ length: n }, () => new Float64Array(n + 1))
  matrix[0][n] = 1
  matrix[connected.get(end)][connected.get(end)] = 1
  const active = edges.filter(({ a }) => connected.has(a))
  for (const { a, b, r } of active) {
    const i = connected.get(a), j = connected.get(b)
    if (a !== end) matrix[i][i] += 1 / r
    if (b !== end) matrix[j][j] += 1 / r
    if (a !== end && b !== end) {
      matrix[i][j] -= 1 / r
      matrix[j][i] -= 1 / r
    }
  }
  for (let k = 0; k < n; k++) {
    if (!positive(matrix[k][k])) return blocked('网络矩阵异常，请核对走线与孔径。')
    for (let i = k + 1; i < n; i++) {
      if (!matrix[i][k]) continue
      const scale = matrix[i][k] / matrix[k][k]
      for (let j = k; j <= n; j++) matrix[i][j] -= scale * matrix[k][j]
    }
  }
  const voltage = new Float64Array(n)
  for (let i = n - 1; i >= 0; i--) {
    let value = matrix[i][n]
    for (let j = i + 1; j < n; j++) value -= matrix[i][j] * voltage[j]
    voltage[i] = value / matrix[i][i]
  }
  const resistanceMohm = voltage[0], dropMv = resistanceMohm * currentA, lossMw = dropMv * currentA
  const branches = active.map(({ a, b, ...edge }) => {
    const amps = currentA * Math.abs(voltage[connected.get(a)] - voltage[connected.get(b)]) / edge.r
    return { ...edge, amps, lossMw: edge.r * amps ** 2 }
  }).sort((a, b) => b.lossMw - a.lossMw)
  const totalLoss = branches.reduce((sum, branch) => sum + branch.lossMw, 0)
  if (!positive(lossMw) || !positive(totalLoss) || Math.abs(totalLoss / lossMw - 1) > 1e-6) return blocked('损耗平衡校验失败，请核对输入和几何尺寸。')
  return { ok: true, resistanceMohm, dropMv, lossMw, currentA, limitMv, withinLimit: dropMv <= limitMv, branches }
}

export function dcDrop(model, options) {
  const { net, currentA, limitMv, tempC, copperUm, platingUm } = options
  const items = model?.pcb?.items || []
  const coverage = model?.checks?.coverage
  if (!coverage?.complete || coverage.truncated) return blocked('源文件检查覆盖不完整，暂不能估算。请补齐几何数据后重新检查。')
  const issues = (model.checks.items || []).filter((issue) => issue.location?.net === net || issue.itemIndices?.some((index) => items[index]?.net === net))
  if (issues.some((issue) => issue.rule === 'copper-short')) return blocked('所选网络与其他网络短路。请先在源文件检查中定位并修复。')
  if (issues.some((issue) => issue.rule === 'net-open') || model.checks.airwires?.some((wire) => wire.net === net)) return blocked('所选网络未连通，请先补齐飞线。')
  const layers = stackOf(model.board)
  if (!layers.length) return blocked('层叠厚度缺失，请补充板层与厚度。')
  if (!positive(currentA) || !positive(limitMv)) return blocked('请先填写大于零的负载电流和压降上限。')
  if (!Number.isFinite(tempC) || tempC < -55 || tempC > 150) return blocked('请输入 −55 到 150 °C 之间的铜温度。')
  if (copperUm !== undefined && !positive(copperUm)) return blocked('请输入有效铜厚，或清空以使用板层数据。')
  if (!positive(platingUm) && items.some((item) => item.net === net && isBarrel(item))) return blocked('该网络有金属化孔，请填写孔壁铜厚。')
  const graph = buildConductors(items, layers, options)
  return graph.ok ? solve(graph, options) : graph
}
