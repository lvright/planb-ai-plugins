import { copperDistance, copperGeometry } from './copper-geometry.js'
import { inspectImpedance } from './impedance.js'

const round = (value) => Math.round(value * 10000) / 10000
const length = (lines) => lines.reduce((sum, line) => sum + Math.hypot(line.x2 - line.x1, line.y2 - line.y1), 0)

function limits(plan, rules) {
  if (!plan || !Number.isFinite(plan.gap) || plan.gap < rules.minClearanceMm || plan.gap > 10) {
    throw new Error('差分净距范围为 ' + rules.minClearanceMm + ' 至 10 mm。')
  }
  if (!Number.isFinite(plan.tolerance) || plan.tolerance < 0.001 || plan.tolerance > 10) {
    throw new Error('等长公差范围为 0.001 至 10 mm。')
  }
  if (!Number.isFinite(plan.target) || plan.target < 0 || plan.target > 10000) throw new Error('目标长度无效。')
}

// 保存时也从实际折点复算，客户端给出的长度和网络标签不作为通过依据。
export function inspectPairs(routes, model, segments) {
  const reports = []
  for (let i = 0; i < routes.length; i++) {
    const a = routes[i]
    if (!a.pair) continue
    const b = routes[++i]
    const plan = a.pair
    limits(plan, model.checks.rules)
    if (!b || b.pair || b.net !== plan.mate || b.net === a.net || a.layer !== b.layer ||
        a.width !== b.width || [...a.points, ...b.points].some((p) => p.via)) throw new Error('差分对必须为同层同宽的两个独立网络。')
    const nets = [a.net, b.net]
    for (const net of nets) {
      const items = model.pcb.items.filter((item) => item.net === net)
      if (items.filter((item) => item.t === 'pad').length !== 2 || items.some((item) => ['via', 'line', 'zone', 'arc'].includes(item.t)) ||
          routes.filter((r) => r.net === net).length !== 1) throw new Error(net + ' 需要恰好两个焊盘且无其他走线、过孔或铺铜。')
    }
    const pair = nets.map((net) => segments.filter((line) => line.net === net))
    const width = pair[0][0]?.width
    if (!width || pair.some((lines, index) => lines.length !== [a, b][index].points.length - 1 ||
        lines.some((line) => line.layer !== a.layer || line.width !== width))) throw new Error('差分线宽、层或线段数量不一致。')
    const [first, second] = pair.map((lines) => lines.map(copperGeometry))
    let gap = Infinity
    for (const p of first) for (const n of second) gap = Math.min(gap, copperDistance(p, n).gap)
    if (gap < plan.gap - 1e-7) throw new Error('差分线最小净距未达 ' + plan.gap + ' mm。请调整线宽、间距或焊盘扇出。')
    const lengths = pair.map(length)
    const skew = Math.abs(lengths[0] - lengths[1])
    if (skew > plan.tolerance + 1e-7 || (plan.target && lengths.some((n) => Math.abs(n - plan.target) > plan.tolerance + 1e-7))) {
      throw new Error('差分对未达到目标长度或长度公差。')
    }
    const report = { nets, lengths: lengths.map(round), skew: round(skew), gap: round(gap), layer: a.layer }
    if (plan.impedance !== undefined) report.impedance = inspectImpedance(model.board, a.layer, pair, plan)
    reports.push(report)
  }
  return reports
}

// 以长轴为局部横轴。对两端的焊盘分别扇出，主干留在同一个平行区间。
function escape(pads, lane, lead) {
  const [a, b] = pads
  const first = a.x + lead
  const last = b.x - lead
  const from = first + Math.abs(a.y - lane), to = last - Math.abs(b.y - lane)
  return { a, b, first, last, from, to, lane, length: b.x - a.x + (Math.SQRT2 - 1) * (from - first + last - to) }
}

// 每个 45° 梯形比基线增加 2(√2−1) 倍振幅。多次折返间保留至少一个线宽加净距。
function tune(path, left, right, extra, side, pitch, vertical) {
  const { a, b, first, last, lane, from, to } = path
  const points = []
  const add = (x, y) => {
    const point = vertical ? { x: round(y), y: round(x) } : { x: round(x), y: round(y) }
    const prev = points.at(-1)
    if (prev?.x !== point.x || prev?.y !== point.y) points.push(point)
  }
  add(a.x, a.y)
  if (a.y !== lane) add(first, a.y)
  add(from, lane)
  if (extra > 0.0001) {
    const total = extra / (2 * (Math.SQRT2 - 1))
    const count = Math.min(12, Math.ceil(total / 1.5), Math.floor((right - left - 2 * total - pitch) / (2 * pitch)))
    if (count < 1) throw new Error('直线段不足以容纳蛇形补长，请减小目标长度或增加布线空间。')
    const height = total / count
    let x = (left + right - 2 * total - (count * 2 - 1) * pitch) / 2
    for (let i = 0; i < count; i++) {
      add(x, lane)
      add(x + height, lane + side * height)
      add(x + height + pitch, lane + side * height)
      add(x + height * 2 + pitch, lane)
      x += height * 2 + 2 * pitch
    }
  }
  add(to, lane)
  if (b.y !== lane) add(last, b.y)
  add(b.x, b.y)
  return points
}

export function planPair(plan, routes, model, review) {
  const { rules } = model.checks
  limits(plan, rules)
  const { positive, negative, layer, width } = plan
  if (!Number.isFinite(width) || width < rules.minTraceWidthMm || width > 5) throw new Error('请检查差分线宽。')
  const nets = [positive, negative]
  if (positive === negative || !nets.every((n) => typeof n === 'string' && n.trim())) throw new Error('请选择两个不同网络。')
  if (!Array.isArray(routes) || routes.length > 62) throw new Error('当前草稿无法再添加差分对。')
  const pads = nets.map((net) => model.pcb.items.filter((i) => i.net === net && i.t === 'pad' && i.plated !== false))
  if (!pads.every((group) => group.length === 2 && group.every((p) => p.through || p.layer === layer))) {
    throw new Error('每个网络都需要两个可接入所选铜层的焊盘。')
  }
  const span = (key) => pads.reduce((n, [a, b]) => n + Math.abs(b[key] - a[key]), 0)
  const vertical = span('x') < span('y')
  const ends = pads.map((group) => group.map((p) => vertical ? { x: p.y, y: p.x } : { x: p.x, y: p.y }).sort((a, b) => a.x - b.x))
  const side = Math.sign(ends[0][0].y - ends[1][0].y)
  if (!side || side !== Math.sign(ends[0][1].y - ends[1][1].y)) throw new Error('两端焊盘次序交叉或重合，请调整布局或手工换层。')
  const center = ends.flat().reduce((sum, p) => sum + p.y, 0) / 4
  const pitch = Math.ceil((width + plan.gap) * 10000) / 10000
  const lead = Math.max(pitch, ...pads.flat().map((pad) => Math.hypot(pad.w, pad.h) / 2 + rules.minClearanceMm))
  let failure
  // 每个候选都要重新检查走线、其他草稿、孔和板框，限制大板上的同步计算量。
  const attempts = model.pcb.items.length > 8000 ? 1 : 9
  for (const shift of [0, 1, -1, 2, -2, 4, -4, 8, -8].slice(0, attempts)) {
    try {
      const paths = ends.map((group, i) => escape(group, round(center + shift * Math.max(0.5, pitch) + (i ? -side : side) * pitch / 2), lead))
      const left = Math.max(...paths.map((p) => p.from)), right = Math.min(...paths.map((p) => p.to))
      if (right - left < pitch * 2) throw new Error('焊盘之间没有足够的平行布线空间。')
      const longest = Math.max(...paths.map((p) => p.length))
      if (plan.target && plan.target < longest - plan.tolerance) throw new Error('目标长度短于扇出路径 ' + round(longest) + ' mm。')
      const target = Math.max(plan.target, longest)
      const pair = paths.map((p, i) => ({
        net: nets[i], layer, width: round(width),
        points: tune(p, left, right, target - p.length, i ? -side : side, pitch, vertical),
        ...(i === 0 ? { pair: { mate: negative, gap: plan.gap, target: plan.target, tolerance: plan.tolerance, impedance: plan.impedance } } : {}),
      }))
      const result = review([...routes, ...pair])
      if (!result.blockers.length) return { pair, checks: result.checks, blockers: [], pairReports: result.pairReports }
      failure ||= result.blockers[0]
    } catch (error) {
      failure ||= error.message
    }
  }
  throw new Error('未找到合规的差分路径。' + failure)
}
