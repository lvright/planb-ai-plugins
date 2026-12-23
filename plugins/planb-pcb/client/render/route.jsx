import { useEffect, useRef, useState } from 'react'
import { describeError, pairRoute, routeCopy } from '../api.js'
import { Icon } from '../icons.jsx'
import { fmtNumber } from '../util.js'
import { CANVAS_BG, HIGHLIGHT_COLOR, VIA_COLOR, layerColor } from './layer-style.js'
import { pairStack, estimatePair } from '../../host/impedance.js'

const EMPTY = { routes: [], current: null }
const HISTORY = { past: [], present: EMPTY, future: [] }
const round = (value) => Math.round(value * 10000) / 10000
const xy = ({ x, y }) => ({ x: round(x), y: round(y) })
const samePoint = (a, b) => a.x === b.x && a.y === b.y

function viaDefaults(minDrill, minRing) {
  const drill = Math.max(0.3, minDrill)
  return { size: String(round(Math.max(0.6, drill + 2 * minRing))), drill: String(drill) }
}

function nextLayer(layer, copper) {
  const opposite = layer === 'B.Cu' ? 'F.Cu' : 'B.Cu'
  return copper.includes(opposite) ? opposite : copper.find((name) => name !== layer)
}

function viaTargets(layer, type, copper) {
  const outer = (name) => name === 'F.Cu' || name === 'B.Cu'
  return copper.filter((name) => name !== layer && (type === 'through' ||
    (type === 'blind' ? outer(layer) !== outer(name) : !outer(layer) && !outer(name))))
}

function impedanceConfig(plan, stack) {
  const config = {}
  for (const key of ['targetOhm', 'tolerancePct', 'heightMm', 'copperMm', 'er']) config[key] = stack[key] ?? Number(plan[key])
  return config
}

export function spansLayer(item, layer, copper) {
  if (item.t !== 'via' && !item.through) return item.layer === layer
  if (!item.layers?.length) return true
  const start = copper.indexOf(item.layers[0])
  const end = copper.indexOf(item.layers.at(-1))
  const index = copper.indexOf(layer)
  return start >= 0 && end >= 0 && index >= Math.min(start, end) && index <= Math.max(start, end)
}

// 预览和落点共用同一折点计算，坐标与宿主回读精度一致。
export function routePoints(start, end, bend) {
  const next = xy(end)
  const dx = next.x - start.x
  const dy = next.y - start.y
  if (!dx && !dy) return []
  if (!dx || !dy || bend === 'free') return [next]
  const d = Math.min(Math.abs(dx), Math.abs(dy))
  const x = Math.sign(dx) * d
  const y = Math.sign(dy) * d
  const corner = xy(bend === 'first'
    ? { x: start.x + x, y: start.y + y }
    : { x: next.x - x, y: next.y - y })
  return samePoint(corner, start) || samePoint(corner, next) ? [next] : [corner, next]
}

export function useRouting(model, onSaved) {
  const [history, setHistory] = useState(HISTORY)
  const { routes, current } = history.present
  const [layer, setLayer] = useState('F.Cu')
  const [width, setWidth] = useState('0.25')
  const [bend, setBend] = useState('last')
  const [error, setError] = useState('')
  const [review, setReview] = useState(null)
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const source = useRef(model)
  const minimum = Number(model?.checks?.rules?.minTraceWidthMm) || 0.15
  const minDrill = Number(model?.checks?.rules?.minDrillMm) || 0.2
  const minRing = Number(model?.checks?.rules?.minAnnularRingMm) || 0.1
  const [via, setVia] = useState(null)
  const [viaDims, setViaDims] = useState(() => viaDefaults(minDrill, minRing))
  const [pairOpen, setPairOpen] = useState(false)
  const [pairPlan, setPairPlan] = useState(null)
  // 从最后一次放孔推导当前铜层，使撤销、重做、跨页签恢复时的落点校验与保存数据一致。
  const active = current?.points.findLast((point) => point.via)?.via.layer || current?.layer || layer
  const toggleVia = (copper) => {
    if (!current || saving) return
    const target = nextLayer(active, copper)
    setVia(via || !target ? null : { ...viaDims, layer: target, type: 'through' })
    setError('')
  }
  const updateVia = (patch) => {
    setVia({ ...via, ...patch })
    setError('')
  }

  useEffect(() => {
    source.current = model
    setHistory(HISTORY)
    setPairOpen(false)
    setPairPlan(null)
    setReview(null)
    setVia(null)
    setViaDims(viaDefaults(minDrill, minRing))
    setError('')
    setSaving(false)
    setWidth(String(Math.max(0.25, minimum)))
    setLayer(model?.board?.layers?.find((entry) => entry.kind === 'copper')?.name || 'F.Cu')
    return () => { source.current = null }
  }, [model, minimum, minDrill, minRing])

  // 只有完成的走线发送到宿主。撤销、重做和换工程会使尚未返回的旧预检失效。
  useEffect(() => {
    if (!routes.length || !model?.project?.boardRevision) return
    let stale = false
    const timer = setTimeout(async () => {
      try {
        const result = await routeCopy(model.project, routes, true)
        if (!stale) setReview({ routes, checks: result.checks, blockers: result.blockers || [], pairs: result.pairReports })
      } catch (cause) {
        if (!stale) setReview({ routes, error: describeError(cause) })
      }
    }, 180)
    return () => { stale = true; clearTimeout(timer) }
  }, [model, routes, retry])

  const record = (present) => {
    if (saving) return
    setVia(null)
    setError('')
    setHistory({ past: [...history.past.slice(-255), history.present], present, future: [] })
  }

  const move = (back) => {
    const from = back ? 'past' : 'future'
    const to = back ? 'future' : 'past'
    if (!history[from].length || saving) return
    setVia(null)
    setHistory({ [from]: history[from].slice(0, -1), present: history[from].at(-1), [to]: [...history[to], history.present] })
    setError('')
  }

  const place = (point, hit, copper) => {
    if (saving) return
    if (pairOpen) return
    if (via && hit) return setError('此处已有焊盘或过孔，请移动放孔位置。')
    if (hit?.plated === false) return setError('非金属化孔无法布线，请选择焊盘或过孔。')
    if (hit && !spansLayer(hit, active, copper)) return setError('端点不在 ' + active + '，请选择同层焊盘或过孔。')
    if (hit && !hit.net) return setError('该端点没有网络，无法布线。')
    if (!current) {
      if (!hit) return setError('请选择有网络的焊盘或过孔作为起点。')
      if (routes.length >= 64) return setError('一次最多另存 64 条走线，请先保存副本。')
      if (!(Number(width) >= minimum && round(Number(width)) >= minimum && Number(width) <= 5)) return setError('线宽范围为 ' + minimum + ' 至 5 mm。')
      return record({ routes, current: { layer, width: round(Number(width)), net: hit.net, points: [xy(hit)] } })
    }
    if (hit && hit.net !== current.net) return setError('目标属于 ' + hit.net + '，请选择 ' + current.net + ' 的端点。')
    if (hit && samePoint(current.points[0], xy(hit))) return setError('起点与终点重合，请另选端点。')
    const tail = routePoints(current.points.at(-1), hit || point, bend)
    if (!tail.length) return setError('落点重合，请移至另一位置。')
    if (via) {
      const size = round(Number(via.size))
      const drill = round(Number(via.drill))
      if (size > 5 || drill > 5) return setError('过孔外径与钻孔上限为 5 mm。')
      if (active === via.layer || !copper.includes(via.layer)) return setError('请选择另一铜层。')
      if (!(drill >= minDrill)) return setError('过孔钻孔不能小于 ' + minDrill + ' mm。')
      if (!(size >= round(drill + 2 * minRing))) return setError('孔环至少 ' + minRing + ' mm，外径须达到 ' + round(drill + 2 * minRing) + ' mm。')
      const landing = tail.at(-1)
      if (current.points.some((p) => (p.via || p === current.points[0]) && samePoint(p, landing))) return setError('放孔位置与起点或已有过孔重合。')
      if (!viaTargets(active, via.type, copper).includes(via.layer)) return setError('过孔类型与换层跨度不匹配。')
      landing.via = { layer: via.layer, type: via.type, size, drill }
      setViaDims({ size: via.size, drill: via.drill })
    }
    const points = [...current.points, ...tail]
    if (points.length > 256 || routes.reduce((n, route) => n + route.points.length - 1, points.length - 1) > 2048) {
      return setError('每条最多 256 个点，全部走线最多 2048 段。请撤销部分折点或分批另存。')
    }
    const route = { ...current, points }
    record(hit ? { routes: [...routes, route], current: null } : { routes, current: route })
  }

  const result = review?.routes === routes ? review : null
  const ready = Boolean(result?.checks && !result.blockers.length && !current && !saving)
  const save = async () => {
    if (!ready) return
    setSaving(true)
    setError('')
    try {
      const data = await routeCopy(model.project, routes)
      if (source.current === model) onSaved(data.model)
    } catch (cause) {
      if (source.current === model) setError(describeError(cause))
    } finally {
      if (source.current === model) setSaving(false)
    }
  }
  const togglePair = () => {
    setError('')
    setPairOpen(!pairOpen)
    setPairPlan({ positive: '', negative: '', gap: String(Math.max(0.25, model.checks.rules.minClearanceMm)), target: '', tolerance: '0.05',
      targetOhm: '100', tolerancePct: '10', heightMm: '', copperMm: '', er: '', ...pairPlan, width, layer: active })
  }
  const makePair = async () => {
    if (saving || !pairPlan.positive || !pairPlan.negative) return
    setSaving(true)
    setError('')
    try {
      const plan = { ...pairPlan, width: Number(pairPlan.width), gap: Number(pairPlan.gap), target: Number(pairPlan.target), tolerance: Number(pairPlan.tolerance) }
      if (pairPlan.control) plan.impedance = impedanceConfig(pairPlan, pairStack(model.board, plan.layer))
      const data = await pairRoute(model.project, plan, routes)
      if (source.current !== model) return
      if (data.blockers?.length) throw new Error(data.blockers.join(' '))
      if (!Array.isArray(data.pair) || data.pair.length !== 2) throw new Error('未生成成对走线。')
      setLayer(plan.layer)
      record({ routes: [...routes, ...data.pair], current: null })
      setPairOpen(false)
    } catch (cause) {
      if (source.current === model) setError(describeError(cause))
    } finally { if (source.current === model) setSaving(false) }
  }
  return {
    available: Boolean(model?.project?.boardRevision), dirty: Boolean(routes.length || current), routes, current,
    board: model?.board, partialVias: model?.project?.sourceFormat !== 'eprj3' && model?.board?.copperLayerCount >= 4,
    layer: active, setLayer, width: current?.width ?? width, setWidth, minimum, bend, setBend,
    via, minDrill, minRing, toggleVia, updateVia, pairOpen, togglePair, pairPlan, setPairPlan, makePair,
    error, place, ready, save, saving, result, retry: () => { setReview(null); setRetry(retry + 1) },
    canUndo: history.past.length > 0, canRedo: history.future.length > 0, move,
    cancel: () => current ? record({ routes, current: null }) : setError(''),
    clear: () => record(EMPTY)
  }
}

function RouteButton({ onClick, disabled, title, icon }) {
  return (
    <button type="button" className="fpcb-btn fpcb-btn--icon" title={title} aria-label={title} disabled={disabled} onClick={onClick}>
      <Icon name={icon} size={15} />
    </button>
  )
}

function ImpedanceOptions({ route }) {
  const { pairPlan: plan, setPairPlan } = route
  let stack, report, error
  try {
    stack = pairStack(route.board, plan.layer)
    report = estimatePair(route.board, plan.layer, round(Number(plan.width)), Number(plan.gap), impedanceConfig(plan, stack))
  } catch (cause) { error = cause.message }
  if (!stack) return <span className="fpcb-error-inline">{error}</span>
  const field = (key, label, title) => (
    <label className="fpcb-field">{label}
      <input type="number" className="fpcb-input" step="any" min="0" aria-label={title}
        value={stack[key] ?? plan[key]} readOnly={stack[key] !== undefined} placeholder="必填"
        onChange={(e) => setPairPlan({ ...plan, [key]: e.target.value })} />
    </label>
  )
  return <>
    {field('targetOhm', '目标 Ω', '差分目标阻抗（Ω）')}
    {field('tolerancePct', '容差 %', '阻抗容差（%）')}
    {field('heightMm', '介厚', '单侧介质厚度（mm）')}
    {field('copperMm', '铜厚', '铜厚（mm）')}
    {field('er', 'Er', '介电常数')}
    <span className="fpcb-hint">{stack.mode === 'microstrip' ? '外层微带线' : '对称带状线'} · 假定连续参考面 {stack.references.join(' / ')}</span>
    <span role="status" className={report?.pass ? 'fpcb-hint' : 'fpcb-error-inline'}>
      {report ? '平行段估算 ' + report.ohm + ' Ω · ' + (report.pass ? '在容差内' : '超出容差') : error}
    </span>
    {report?.suggestedWidth >= route.minimum && report.suggestedWidth <= 5 && report.suggestedWidth !== Number(plan.width) &&
      <button type="button" className="fpcb-btn fpcb-btn--tiny" onClick={() => setPairPlan({ ...plan, width: String(report.suggestedWidth) })}>
        采用线宽 {report.suggestedWidth} mm
      </button>}
  </>
}

function PairOptions({ route, nets, copper }) {
  const { pairPlan: plan, setPairPlan, saving } = route
  const select = (key, label, options) => (
    <select className="fpcb-select" aria-label={label} value={plan[key]} onChange={(e) => setPairPlan({ ...plan, [key]: e.target.value })}>
      {key !== 'layer' && <option value="">{label}</option>}
      {options.map((name) => <option key={name} value={name}>{name}</option>)}
    </select>
  )
  const field = (key, label, title) => (
    <label className="fpcb-field">{label}
      <input className="fpcb-input" type="number" min="0" step="any" aria-label={title + '（mm）'}
        placeholder={key === 'target' ? '自动' : undefined}
        value={plan[key]} onChange={(e) => setPairPlan({ ...plan, [key]: e.target.value })} />
    </label>
  )
  const names = nets.filter((n) => n.name && n.padCount === 2 && !n.trackCount).map((n) => n.name)
  return (
    <fieldset className="fpcb-board-row fpcb-pair-options" aria-label="差分布线参数" disabled={saving}>
      {select('positive', '正网络', names)}
      {select('negative', '负网络', names.filter((name) => name !== plan.positive))}
      {select('layer', '差分层', copper)}
      {field('width', '线宽', '差分线宽')}
      {field('gap', '净距', '差分净距')}
      {field('target', '目标长', '目标长度')}
      {field('tolerance', '公差', '等长公差')}
      <span className="fpcb-hint">mm</span>
      <label className="fpcb-field"><input type="checkbox" checked={Boolean(plan.control)}
        onChange={(e) => setPairPlan({ ...plan, control: e.target.checked })} />阻抗控制</label>
      {plan.control && <ImpedanceOptions route={route} />}
      {names.length < 2 ? <span className="fpcb-hint">缺少两个未布线的双焊盘网络</span> :
        <button type="button" className="fpcb-btn fpcb-btn--primary" disabled={!plan.positive || !plan.negative || plan.positive === plan.negative}
          onClick={route.makePair}><Icon name="waypoints" size={14} />生成差分草稿</button>}
    </fieldset>
  )
}

export function RouteOptions({ route, copper, nets, onReview }) {
  const { current, result, saving, routes } = route
  const detail = current ? current.net + (route.via ? ' · ' + route.layer + ' → ' + route.via.layer : ' · ' + current.points.length + ' 点') : '待选起点'
  const hint = saving ? (route.pairOpen ? '规划中…' : '正在另存…') : routes.length && !result ? '预检中…' : detail
  const error = route.error || result?.error || result?.blockers?.join(' · ')
  return (
    <div className="fpcb-route-options" role="group" aria-label="布线参数">
      <div className="fpcb-board-row">
        <select aria-label="布线层" className="fpcb-select" value={route.layer} disabled={Boolean(current) || saving} onChange={(event) => route.setLayer(event.target.value)}>
          {copper.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <label className="fpcb-field">
          <input aria-label="线宽（mm）" className="fpcb-input" type="number" min={route.minimum} max="5" step="0.01"
            value={route.width} disabled={Boolean(current) || saving} onChange={(event) => route.setWidth(event.target.value)} />
          mm
        </label>
        <select aria-label="走线方向" className="fpcb-select" value={route.bend} onChange={(event) => route.setBend(event.target.value)}>
          <option value="last">先直后斜</option>
          <option value="first">先斜后直</option>
          <option value="free">自由角度</option>
        </select>
        {copper.length > 1 && <button type="button" className={'fpcb-btn fpcb-btn--icon' + (route.via ? ' fpcb-btn--soft' : '')}
          aria-label="放置过孔" title="放置过孔并换层" aria-keyshortcuts="V" aria-pressed={Boolean(route.via)}
          disabled={!current || saving} onClick={() => route.toggleVia(copper)}>
          <Icon name="via" size={16} />
        </button>}
        <button type="button" className={'fpcb-btn fpcb-btn--icon' + (route.pairOpen ? ' fpcb-btn--soft' : '')}
          aria-label="差分布线" title="规划差分对" disabled={Boolean(current) || saving} aria-pressed={route.pairOpen} onClick={route.togglePair}>
          <Icon name="waypoints" size={15} />
        </button>
        <RouteButton title="撤销" icon="undo" onClick={() => route.move(true)} disabled={!route.canUndo || saving} />
        <RouteButton title="重做" icon="redo" onClick={() => route.move(false)} disabled={!route.canRedo || saving} />
        <RouteButton title={current ? '取消当前走线' : '清空草稿'} icon="close" onClick={current ? route.cancel : route.clear} disabled={!route.dirty || saving} />
        <button type="button" className="fpcb-btn fpcb-btn--primary" aria-label="另存副本" onClick={route.save} disabled={!route.ready || route.pairOpen} title="另存副本">
          <Icon name="save" size={14} /><span>另存副本</span>
        </button>
      </div>
      {route.pairOpen && <PairOptions route={route} nets={nets} copper={copper} />}
      {result?.pairs?.map((pair) => (
        <div key={pair.nets[0]} className="fpcb-pair-report">
          <span title={pair.nets.join(' / ')}>{pair.nets.join(' / ')} · {pair.layer}</span>
          <span>{pair.lengths.map((v) => fmtNumber(v, 4)).join(' / ')} mm</span>
          <span>长度差 {pair.skew} mm</span>
          <span>最小净距 {pair.gap} mm</span>
          {pair.impedance && <span>主干估算 {pair.impedance.ohm} Ω · 偏差 {pair.impedance.errorPct}% · 最长平行段 {pair.impedance.longestParallelMm} mm</span>}
        </div>
      ))}
      {route.via && (
        <div className="fpcb-board-row fpcb-via-options" role="group" aria-label="过孔换层">
          <select aria-label="过孔类型" className="fpcb-select" value={route.via.type}
            onChange={(e) => {
              const type = e.target.value
              const targets = viaTargets(route.layer, type, copper)
              route.updateVia({ type, layer: targets.includes(route.via.layer) ? route.via.layer : targets[0] })
            }}>
            <option value="through">贯通孔</option>
            {route.partialVias && <option value="blind">盲孔</option>}
            {route.partialVias && viaTargets(route.layer, 'buried', copper).length > 0 && <option value="buried">埋孔</option>}
          </select>
          <label className="fpcb-field">目标
            <select aria-label="目标铜层" className="fpcb-select" value={route.via.layer} onChange={(event) => route.updateVia({ layer: event.target.value })}>
              {viaTargets(route.layer, route.via.type, copper).map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="fpcb-field">外径
            <input aria-label="过孔外径（mm）" className="fpcb-input" type="number" step="0.05" max="5"
              min={round((Number(route.via.drill) || route.minDrill) + 2 * route.minRing)}
              value={route.via.size} onChange={(event) => route.updateVia({ size: event.target.value })} />
          </label>
          <label className="fpcb-field">钻孔
            <input aria-label="过孔钻孔（mm）" className="fpcb-input" type="number" min={route.minDrill} max="5" step="0.05"
              value={route.via.drill} onChange={(event) => route.updateVia({ drill: event.target.value })} />
            mm
          </label>
        </div>
      )}
      <div className="fpcb-route-feedback" role="status">
        {result?.checks && <button className="fpcb-btn fpcb-btn--tiny" type="button" onClick={onReview}>草稿 {routes.length} 条 · 预检 {result.checks.summary.error} 错误</button>}
        {result?.error && <button className="fpcb-btn fpcb-btn--tiny" type="button" onClick={route.retry}>重试预检</button>}
        <span className={error ? 'fpcb-error-inline' : 'fpcb-hint'} title={error || hint}>{error || hint}</span>
      </div>
    </div>
  )
}

function ViaMark({ point, via, scale }) {
  const diameter = Math.min(Number(via.size) || 0, 5)
  const drill = Number(via.drill)
  if (!(diameter > 0 && drill > 0 && drill < diameter)) return null
  const radius = Math.max(diameter / 2, 4 / scale)
  return (
    <g transform={'translate(' + point.x + ' ' + point.y + ')'} data-draft-via={via.layer}>
      <circle r={radius} stroke={HIGHLIGHT_COLOR} fill={VIA_COLOR} strokeWidth={1 / scale} />
      <circle r={radius * drill / diameter} fill={CANVAS_BG} />
    </g>
  )
}

export function RouteOverlay({ route, target, scale, hidden, copper }) {
  const { current, bend, routes } = route
  const points = current && target
    ? [...current.points, ...routePoints(current.points.at(-1), target, bend)]
    : current?.points
  const draw = (line, index) => {
    const segments = []
    const marks = []
    let layer = line.layer
    let start = 0
    for (let i = 0; i < line.points.length; i++) {
      const p = line.points[i]
      if (p.via) {
        const span = { t: 'via', layers: p.via.type === 'through' ? undefined : [layer, p.via.layer] }
        if (copper.some((name) => !hidden.has(name) && spansLayer(span, name, copper))) marks.push(<ViaMark key={i} point={p} via={p.via} scale={scale} />)
      } else if (index === 'current' && !hidden.has(layer)) {
        marks.push(<circle key={i} cx={p.x} cy={p.y} r={3 / scale} fill={HIGHLIGHT_COLOR} />)
      }
      if (!p.via && i < line.points.length - 1) continue
      if (!hidden.has(layer) && i > start) {
        const coords = line.points.slice(start, i + 1).map((p) => p.x + ',' + p.y).join(' ')
        segments.push(
          <g key={start} data-draft-layer={layer} strokeLinejoin="round" strokeLinecap="round" fill="none">
            <polyline points={coords} stroke={layerColor(layer, 'copper')} strokeWidth={Math.max(line.width, 2 / scale)} />
            <polyline points={coords} stroke={HIGHLIGHT_COLOR} strokeDasharray={5 / scale + ' ' + 3 / scale} strokeWidth={1.5 / scale} />
          </g>
        )
      }
      start = i
      if (p.via) layer = p.via.layer
    }
    return <g key={index}>{segments}{marks}</g>
  }
  const length = points?.reduce((sum, p, i) => i ? sum + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) : 0, 0)
  return (
    <g pointerEvents="none">
      {routes.map(draw)}
      {current && <>
        {draw({ ...current, points }, 'current')}
        {target && route.via && <ViaMark point={target} via={route.via} scale={scale} />}
        {target && <text x={target.x + 10 / scale} y={target.y - 12 / scale} fontSize={12 / scale} fill={HIGHLIGHT_COLOR} stroke="var(--fpcb-canvas-bg)" strokeWidth={3 / scale} paintOrder="stroke">{fmtNumber(length, 3)} mm</text>}
      </>}
    </g>
  )
}
