import { useEffect, useMemo, useState } from 'react'
import * as api from './api.js'
import { Icon } from './icons.jsx'
import { ElectricalPanel } from './electrical.jsx'
import { PdnPanel } from './pdn.jsx'
import { electricalStyles } from './electrical.css.js'

export function SimPanel(props) {
  const [mode, setMode] = useState('dc')
  if (props.blocked) return <div className="fpcb-sim-empty">存在未保存的编辑，请先保存并重新加载工程再测试。</div>
  return (
    <div className="fpcb-electrical">
      <style>{electricalStyles}</style>
      <div className="fpcb-sim-analysis" role="group" aria-label="电气测试方式">
        <button type="button" aria-pressed={mode === 'dc'} onClick={() => setMode('dc')} className={'fpcb-sim-tab' + (mode === 'dc' ? ' is-on' : '')}>直流压降</button>
        <button type="button" aria-pressed={mode === 'pdn'} onClick={() => setMode('pdn')} className={'fpcb-sim-tab' + (mode === 'pdn' ? ' is-on' : '')}>PDN 阻抗</button>
        <button type="button" aria-pressed={mode === 'spice'} onClick={() => setMode('spice')} className={'fpcb-sim-tab' + (mode === 'spice' ? ' is-on' : '')}>SPICE 分析</button>
      </div>
      {mode === 'spice' ? <SpicePanel {...props} /> : mode === 'pdn' ? <PdnPanel model={props.model} /> : <ElectricalPanel model={props.model} />}
    </div>
  )
}

const ANALYSES = [
  { id: 'op', label: '工作点' },
  { id: 'tran', label: '瞬态' },
  { id: 'ac', label: 'AC 扫描' },
  { id: 'dc', label: 'DC 扫描' },
]

const COLORS = ['var(--accent)', 'var(--warning-strong)', 'var(--success)', 'var(--destructive)', 'var(--chart-4)', 'var(--chart-5)']

function fmtTick(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '-'
  if (number === 0) return '0'
  const abs = Math.abs(number)
  if (abs >= 1000 || abs < 0.01) return number.toExponential(1).replace('e+', 'e')
  if (abs >= 1) return String(Math.round(number * 100) / 100)
  return String(Math.round(number * 1000) / 1000)
}

function traceTerminals(result, trace) {
  const name = /^v\((.+)\)$/i.exec(trace.name)?.[1]?.toUpperCase()
  return result.nodes?.find((node) => node.node === name)?.ports || []
}

function traceUnit(trace) {
  return trace.type === 'current' ? 'A' : trace.type === 'voltage' ? 'V' : trace.type
}

function sourceLabel(source) {
  if (!source) return '电源'
  return source.name || 'V1'
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function csvCell(value) {
  const text = String(value === undefined || value === null ? '' : value)
  return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text
}

/** 带游标的波形图：鼠标悬停/点击显示某个时间点或频率点的所有选中变量值。 */
function WaveformPlot(props) {
  const result = props.result
  const mode = props.mode === 'phase' ? 'phase' : 'magnitude'
  const [cursor, setCursor] = useState(null)
  const [pinned, setPinned] = useState(false)
  if (!result || !result.plot) return null
  const plot = result.plot
  const available = plot.traces
  const visible = available.filter((trace) => props.selected.includes(trace.name))
  if (!visible.length) return <div className="fpcb-sim-empty">选择至少一条波形显示。</div>
  if (result.analysis === 'op') return (
    <table className="fpcb-spice-op">
      <thead><tr><th>变量</th><th>工作点</th></tr></thead>
      <tbody>
        {visible.map((trace) => (
          <tr key={trace.name}>
            <td title={traceTerminals(result, trace).join('、')}>
              {trace.name} <span className="fpcb-sim-note">{traceTerminals(result, trace).slice(0, 3).join('、')}</span>
            </td>
            <td>{Number(trace.values[0].toPrecision(6))} {traceUnit(trace)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  const valuesOf = (trace) => (mode === 'phase' && Array.isArray(trace.phases) ? trace.phases : trace.values)
  const width = 820
  const height = 360
  const pad = { left: 58, right: 16, top: 18, bottom: 40 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const xs = plot.x.length ? plot.x : [0]
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  if (minX === maxX) { minX -= 1; maxX += 1 }
  let minY = Infinity, maxY = -Infinity
  for (const trace of visible) for (const value of valuesOf(trace)) {
    if (!Number.isFinite(value)) continue
    minY = Math.min(minY, value)
    maxY = Math.max(maxY, value)
  }
  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) { minY = -1; maxY = 1 }
  if (minY === maxY) { minY -= 0.5; maxY += 0.5 }
  const spanY = maxY - minY
  minY -= spanY * 0.08
  maxY += spanY * 0.08
  const logX = result.analysis === 'ac' && minX > 0
  const axisX = (ratio) => logX ? minX * Math.pow(maxX / minX, ratio) : minX + ratio * (maxX - minX)
  const sx = (value) => pad.left + (logX ? Math.log(value / minX) / Math.log(maxX / minX) : (value - minX) / (maxX - minX)) * innerW
  const sy = (value) => pad.top + (1 - (value - minY) / (maxY - minY)) * innerH
  const gridY = [0, 0.25, 0.5, 0.75, 1]
  const gridX = [0, 0.25, 0.5, 0.75, 1]
  const total = plot.x.length
  const indexAt = (clientX, target) => {
    const rect = target.getBoundingClientRect()
    const viewX = ((clientX - rect.left) / Math.max(1, rect.width)) * width
    const ratio = Math.max(0, Math.min(1, (viewX - pad.left) / innerW))
    const targetX = axisX(ratio)
    return xs.reduce((best, value, index) => Math.abs(value - targetX) < Math.abs(xs[best] - targetX) ? index : best, 0)
  }
  const active = cursor !== null && cursor < total ? cursor : null
  const activeX = active !== null && total ? plot.x[active] : null
  const makeMove = (pinnedMode) => (event) => {
    if (pinned && !pinnedMode) return
    setCursor(indexAt(event.clientX, event.currentTarget))
    if (pinnedMode) setPinned((value) => !value)
  }
  const leave = () => { if (!pinned) setCursor(null) }
  return (
    <div className="fpcb-sim-wave">
      {active !== null && total ? (
        <div className="fpcb-sim-cursor">
          <span className="fpcb-sim-cursor-x">{plot.xName} = {fmtTick(activeX)}</span>
          {visible.slice(0, 6).map((trace) => (
            <span key={trace.name} className="fpcb-sim-cursor-item">
              <i style={{ background: COLORS[Math.max(0, available.findIndex((item) => item.name === trace.name)) % COLORS.length] }} />
              {trace.name} = {fmtTick(valuesOf(trace)[active])}{mode === 'phase' ? '°' : ' ' + traceUnit(trace)}
            </span>
          ))}
        </div>
      ) : <div className="fpcb-sim-cursor is-empty">在波形上移动查看游标读数，点击可固定</div>}
      <svg
        viewBox={'0 0 ' + width + ' ' + height}
        role="img"
        aria-label="仿真波形"
        onMouseMove={makeMove(false)}
        onMouseLeave={leave}
        onClick={makeMove(true)}
      >
        <rect x={pad.left} y={pad.top} width={innerW} height={innerH} fill="var(--surface-muted)" stroke="var(--line)" />
        {gridY.map((ratio) => {
          const y = pad.top + ratio * innerH
          const value = maxY - ratio * (maxY - minY)
          return (
            <g key={'y' + ratio}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--line)" strokeDasharray="2 4" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fpcb-sim-tick">{fmtTick(value)}</text>
            </g>
          )
        })}
        {gridX.map((ratio) => {
          const x = pad.left + ratio * innerW
          const value = axisX(ratio)
          return (
            <g key={'x' + ratio}>
              <line x1={x} y1={pad.top} x2={x} y2={height - pad.bottom} stroke="var(--line)" strokeDasharray="2 4" />
              <text x={x} y={height - pad.bottom + 16} textAnchor="middle" className="fpcb-sim-tick">{fmtTick(value)}</text>
            </g>
          )
        })}
        <text x={pad.left + innerW / 2} y={height - 6} textAnchor="middle" className="fpcb-sim-axis">{plot.xName}{plot.complex ? (mode === 'phase' ? '（相位 °）' : '（幅值）') : ''}</text>
        {visible.map((trace) => {
          const color = COLORS[Math.max(0, available.findIndex((item) => item.name === trace.name)) % COLORS.length]
          const points = valuesOf(trace).map((value, i) => sx(plot.x[i]) + ',' + sy(value)).join(' ')
          return <polyline key={trace.name} points={points} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
        })}
        {active !== null && total ? (
          <g>
            <line x1={sx(plot.x[active])} y1={pad.top} x2={sx(plot.x[active])} y2={height - pad.bottom} stroke="var(--accent)" strokeDasharray="3 3" />
            {visible.map((trace) => {
              const color = COLORS[Math.max(0, available.findIndex((item) => item.name === trace.name)) % COLORS.length]
              const value = valuesOf(trace)[active]
              return <circle key={trace.name} cx={sx(plot.x[active])} cy={sy(value)} r="3" fill={color} stroke="var(--surface)" strokeWidth="1" />
            })}
          </g>
        ) : null}
      </svg>
    </div>
  )
}

function newSource(index = 0) {
  return {
    name: 'V' + (index + 1),
    kind: 'dc',
    positive: '',
    negative: '',
    dc: '',
    ac: 0,
    amplitude: '',
    v1: 0,
    v2: '',
    rise: 1e-6,
    fall: 1e-6,
    width: 5e-4,
    period: 1e-3,
  }
}

function sourceReady(source) {
  if (!source.positive.trim() || !source.negative.trim() || !source.name.trim()) return false
  if (source.kind === 'pulse') return Number.isFinite(source.v1) && Number.isFinite(source.v2)
  if (source.kind === 'sine') return Number.isFinite(source.amplitude)
  return Number.isFinite(source.dc)
}

function NumberField(props) {
  const { label, value, onChange, hint } = props
  return (
    <label className="fpcb-sim-field">
      <span>{label}</span>
      <input
        className="fpcb-input"
        type="number"
        step="any"
        value={value}
        placeholder={hint || ''}
        onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
      />
    </label>
  )
}

function SpicePanel(props) {
  const projectPath = typeof props.projectPath === 'string' ? props.projectPath : ''
  const workspace = typeof props.workspace === 'string' ? props.workspace : ''
  const [info, setInfo] = useState(null)
  const [infoState, setInfoState] = useState('idle')
  const [infoError, setInfoError] = useState('')
  const [analysis, setAnalysis] = useState('op')
  const [sources, setSources] = useState([])
  const [tran, setTran] = useState({ tstep: 0.000001, tstop: 0.001 })
  const [ac, setAc] = useState({ points: 20, fstart: 1, fstop: 1000000 })
  const [dc, setDc] = useState({ source: '', start: 0, stop: 5, step: 1 })
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState([])
  const [showNetlist, setShowNetlist] = useState(false)
  const [bindings, setBindings] = useState({})
  const [acMode, setAcMode] = useState('magnitude')
  const [modelBusy, setModelBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    setInfo(null)
    setInfoState('loading')
    setInfoError('')
    setResult(null)
    setSelected([])
    setError('')
    if (!projectPath) { setInfoState('idle'); return undefined }
    api.simInfo(projectPath, workspace)
      .then((data) => {
        if (cancelled) return
        setInfo(data)
        setInfoState('ready')
        setBindings(data.bindings && typeof data.bindings === 'object' ? data.bindings : {})
        setSources([newSource()])
      })
      .catch((loadError) => {
        if (cancelled) return
        setInfoState('error')
        setInfoError(api.describeError(loadError))
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectPath, workspace])

  const terminals = useMemo(() => (info && Array.isArray(info.terminals) ? info.terminals : []), [info])
  const nodes = useMemo(() => (info && Array.isArray(info.nodes) ? info.nodes : []), [info])
  const subcktOptions = useMemo(() => {
    if (info && Array.isArray(info.subckts)) return info.subckts
    const models = info && Array.isArray(info.models) ? info.models : []
    const list = []
    for (const model of models) for (const subckt of model.subckts || []) list.push({ name: subckt.name, pins: subckt.pins, file: model.file })
    return list
  }, [info])
  const unsupported = info && Array.isArray(info.unsupported) ? info.unsupported : []
  const warnings = info && Array.isArray(info.warnings) ? info.warnings : []

  useEffect(() => {
    setResult(null)
    setError('')
  }, [analysis, sources, ac, dc, tran, bindings])

  const updateSource = (index, patch) => {
    setSources((current) => current.map((source, i) => (i === index ? { ...source, ...patch } : source)))
  }
  const addSource = () => {
    setSources((current) => {
      let index = 0
      while (current.some((source) => source.name.toUpperCase() === 'V' + (index + 1))) index++
      return [...current, newSource(index)]
    })
  }
  const removeSource = (index) => {
    setSources((current) => current.filter((source, i) => i !== index))
  }

  const importModels = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    setModelBusy(true)
    setError('')
    try {
      for (const file of files) {
        const text = await file.text()
        await api.importSimModel(projectPath, workspace, file.name, text)
      }
      const refreshed = await api.simInfo(projectPath, workspace)
      setInfo(refreshed)
      setBindings(refreshed.bindings && typeof refreshed.bindings === 'object' ? refreshed.bindings : {})
    } catch (importError) {
      setError(api.describeError(importError))
    } finally {
      setModelBusy(false)
    }
  }

  const removeModel = async (filename) => {
    setModelBusy(true)
    setError('')
    try {
      await api.deleteSimModel(projectPath, workspace, filename)
      const refreshed = await api.simInfo(projectPath, workspace)
      setInfo(refreshed)
      setBindings(refreshed.bindings && typeof refreshed.bindings === 'object' ? refreshed.bindings : {})
    } catch (removeError) {
      setError(api.describeError(removeError))
    } finally {
      setModelBusy(false)
    }
  }

  const updateBinding = (ref, subckt) => {
    setBindings((current) => {
      const next = { ...current }
      if (subckt) next[ref] = { subckt }
      else next[ref] = null
      return next
    })
  }

  const exportCsv = () => {
    if (!result || !result.plot) return
    const plot = result.plot
    const traces = plot.traces.filter((trace) => selected.includes(trace.name))
    if (!traces.length) return
    const header = [plot.xName]
    for (const trace of traces) {
      header.push(trace.name + (plot.complex ? '_magnitude' : ''))
      if (plot.complex) header.push(trace.name + '_phase')
    }
    const rows = [header.join(',')]
    for (let i = 0; i < plot.x.length; i += 1) {
      const row = [plot.x[i]]
      for (const trace of traces) {
        row.push(trace.values[i])
        if (plot.complex) row.push(trace.phases ? trace.phases[i] : '')
      }
      rows.push(row.map(csvCell).join(','))
    }
    const projectName = String(projectPath || '').split(/[\\/]/).filter(Boolean).pop() || '电路板'
    const analysisLabel = { op: '工作点', tran: '瞬态', ac: '交流扫描', dc: '直流扫描' }[result.analysis] || '结果'
    downloadText(projectName + '-仿真-' + analysisLabel + '.csv', rows.join('\n'))
  }

  const scanSource = sources.find((source) => source.name === dc.source)?.name || sources[0]?.name || ''
  const run = async () => {
    if (!projectPath) return
    setResult(null)
    setRunning(true)
    setError('')
    try {
      const payload = { analysis, sources, tran, ac, dc, maxPoints: 1200, bindings }
      if (analysis === 'dc') payload.dc = { ...dc, source: scanSource }
      const data = await api.simulate(projectPath, workspace, payload)
      setResult(data)
      const traces = data && data.plot ? data.plot.traces : []
      const voltageTraces = traces.filter((trace) => trace.name.startsWith('v('))
      const defaults = data.analysis === 'op' ? traces.slice(0, 12).map((trace) => trace.name)
        : (voltageTraces.length ? voltageTraces : traces).slice(0, 4).map((trace) => trace.name)
      setSelected(defaults)
    } catch (runError) {
      setError(api.describeError(runError))
      setResult(null)
    } finally {
      setRunning(false)
    }
  }

  const toggleTrace = (name) => {
    setSelected((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]))
  }

  const ready = infoState === 'ready' && info && info.hasCircuit && info.ngspice && info.ngspice.available
  const traces = result && result.plot ? result.plot.traces : []
  const availableTraces = traces
  const needsSource = !sources.length || !sources.every(sourceReady)
  const missingAc = analysis === 'ac' && !sources.some((source) => source.kind === 'dc' && source.ac > 0)
  const skipped = result?.unsupported || unsupported
  const bindable = [...unsupported, ...Object.keys(bindings).filter((ref) => !unsupported.some((item) => item.ref === ref)).map((ref) => ({ ref, type: '已绑定' }))]

  return (
    <div className="fpcb-sim">
      <div className="fpcb-sim-bar">
        <div className="fpcb-sim-analysis" role="tablist" aria-label="分析类型">
          {ANALYSES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={analysis === item.id}
              className={'fpcb-sim-tab' + (analysis === item.id ? ' is-on' : '')}
              disabled={running} onClick={() => setAnalysis(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="fpcb-sim-engine">
          {info && info.ngspice && info.ngspice.available
            ? 'ngspice ' + (info.ngspice.version || '') + (String(info.ngspice.binary || '').includes('/native/ngspice/') ? ' · 内置' : ' · ' + (info.ngspice.binary || ''))
            : infoState === 'loading' ? '检测仿真引擎…' : 'ngspice 不可用'}
        </span>
        <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={run} disabled={!ready || running || modelBusy || needsSource || missingAc}>
          <Icon name="wave" size={14} />
          {running ? '仿真中…' : '运行仿真'}
        </button>
      </div>

      {infoState === 'loading' ? <div className="fpcb-sim-empty">读取工程与仿真支持信息…</div> : null}
      {infoState === 'error' ? <div className="fpcb-sim-error">{infoError}</div> : null}
      {info && info.hasCircuit === false ? <div className="fpcb-sim-empty">这个工程缺少 SPICE 所需的原始电路数据。可切换到直流压降，直接测试 PCB 走线。</div> : null}
      {info?.hasCircuit && info.ok === false && <div className="fpcb-sim-error">{info.message}请核对工程后重新打开。</div>}
      {info && info.hasCircuit && info.ngspice && !info.ngspice.available ? (
        <div className="fpcb-sim-error">没有找到 ngspice。请安装 ngspice（或设置 PLANB_NGSPICE 指向可执行文件），然后重新打开页面。</div>
      ) : null}

      {ready ? (
        <div className="fpcb-sim-body">
          <fieldset disabled={running || modelBusy} className="fpcb-sim-controls" aria-label="仿真设置">
            <div className="fpcb-sim-group">
              <div className="fpcb-sim-group-head">
                <span>激励源</span>
                <button type="button" className="fpcb-btn fpcb-btn--tiny" onClick={addSource}>添加电源</button>
              </div>
              {sources.length === 0 ? <p className="fpcb-sim-note">还没有电源。没有激励源时工作点结果会接近 0，请先添加一个电压源。</p> : null}
              {analysis === 'tran' && sources.length > 0 && sources.every((source) => (source.kind || 'dc') === 'dc') ? (
                <p className="fpcb-sim-note">瞬态分析里直流源是恒定值，波形会是平直线；把激励类型改成脉冲/正弦，或切换到 AC/DC 扫描。</p>
              ) : null}
              {sources.map((source, index) => (
                <div className="fpcb-sim-source" key={index}>
                  <div className="fpcb-sim-source-row">
                    <input className="fpcb-input" value={source.name || ''} placeholder="名称" aria-label="电源名称" onChange={(event) => updateSource(index, { name: event.target.value })} />
                    <select className="fpcb-select" value={source.kind || 'dc'} aria-label="激励类型" onChange={(event) => updateSource(index, { kind: event.target.value })}>
                      <option value="dc">直流 / AC</option>
                      <option value="sine">正弦</option>
                      <option value="pulse">脉冲</option>
                    </select>
                    <button type="button" className="fpcb-icon-btn" aria-label={'删除电源 ' + sourceLabel(source)} title="删除电源" onClick={() => removeSource(index)}>
                      <Icon name="close" size={12} />
                    </button>
                  </div>
                  <div className="fpcb-sim-source-row">
                    <label className="fpcb-sim-field"><span>正端</span><input className="fpcb-input" list="fpcb-sim-terminals" value={source.positive || ''} placeholder="如 U1.VIN" aria-label="正端" onChange={(event) => updateSource(index, { positive: event.target.value })} /></label>
                    <label className="fpcb-sim-field"><span>负端</span><input className="fpcb-input" list="fpcb-sim-terminals" value={source.negative || ''} placeholder="如 U1.GND" aria-label="负端" onChange={(event) => updateSource(index, { negative: event.target.value })} /></label>
                  </div>
                  {source.kind === 'sine' ? (
                    <div className="fpcb-sim-source-row">
                      <NumberField label="偏置" value={source.offset ?? 0} onChange={(value) => updateSource(index, { offset: value })} />
                      <NumberField label="幅值" value={source.amplitude ?? ''} onChange={(value) => updateSource(index, { amplitude: value })} />
                      <NumberField label="频率 Hz" value={source.frequency ?? 1000} onChange={(value) => updateSource(index, { frequency: value })} />
                    </div>
                  ) : source.kind === 'pulse' ? (
                    <div className="fpcb-sim-source-row">
                      <NumberField label="低电平" value={source.v1 ?? 0} onChange={(value) => updateSource(index, { v1: value })} />
                      <NumberField label="高电平" value={source.v2 ?? ''} onChange={(value) => updateSource(index, { v2: value })} />
                      <NumberField label="周期 s" value={source.period ?? 0.002} onChange={(value) => updateSource(index, { period: value })} />
                      <NumberField label="脉宽 s" value={source.width ?? 0.001} onChange={(value) => updateSource(index, { width: value })} />
                    </div>
                  ) : (
                    <div className="fpcb-sim-source-row">
                      <NumberField label="直流 V" value={source.dc ?? 0} onChange={(value) => updateSource(index, { dc: value })} />
                      <NumberField label="AC V" value={source.ac ?? 0} onChange={(value) => updateSource(index, { ac: value })} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="fpcb-sim-group">
              <div className="fpcb-sim-group-head">
                <span>SPICE 模型库</span>
                <label className="fpcb-btn fpcb-btn--tiny">
                  {modelBusy ? '导入中…' : '导入模型'}
                  <input type="file" accept=".lib,.mod,.subckt,.cir,.sp,.inc,.txt" multiple hidden onChange={importModels} />
                </label>
              </div>
              {(info.models || []).length ? (info.models || []).map((model) => (
                <div className="fpcb-sim-model" key={model.file}>
                  <div className="fpcb-sim-model-head">
                    <code>{model.file}</code>
                    <button type="button" className="fpcb-icon-btn" aria-label={'删除模型 ' + model.file} title="删除模型" onClick={() => removeModel(model.file)}>
                      <Icon name="close" size={12} />
                    </button>
                  </div>
                  <div className="fpcb-sim-model-subckts">
                    {(model.subckts || []).length
                      ? model.subckts.map((subckt) => <span key={subckt.name} className="fpcb-sim-chip">{subckt.name} · {subckt.pins.length}p</span>)
                      : <span className="fpcb-sim-note">没有解析到 .subckt</span>}
                  </div>
                </div>
              )) : <p className="fpcb-sim-note">还没有厂商模型。导入 .lib/.mod/.subckt 后，可把芯片/USB 绑定到子电路再仿真。</p>}
              {bindable.length && subcktOptions.length ? (
                <div className="fpcb-sim-bind">
                  <div className="fpcb-sim-bind-head">器件绑定</div>
                  {bindable.map((item) => (
                    <label className="fpcb-sim-bind-row" key={item.ref}>
                      <span>{item.ref} · {item.type}</span>
                      <select className="fpcb-select" value={(bindings[item.ref] && bindings[item.ref].subckt) || ''} onChange={(event) => updateBinding(item.ref, event.target.value)}>
                        <option value="">不绑定</option>
                        {subcktOptions.map((subckt) => <option key={subckt.name + ':' + (subckt.file || '')} value={subckt.name}>{subckt.name}（{subckt.pins.length} 引脚）</option>)}
                      </select>
                    </label>
                  ))}
                  <p className="fpcb-sim-note">按器件引脚顺序映射到子电路引脚顺序；引脚数不一致会拒绝绑定。</p>
                </div>
              ) : null}
            </div>

            <div className="fpcb-sim-group">
              <div className="fpcb-sim-group-head"><span>{ANALYSES.find((item) => item.id === analysis) ? ANALYSES.find((item) => item.id === analysis).label : '分析'}参数</span></div>
              {analysis === 'tran' ? (
                <div className="fpcb-sim-source-row">
                  <NumberField label="步长 s" value={tran.tstep} onChange={(value) => setTran((current) => ({ ...current, tstep: value }))} />
                  <NumberField label="总时长 s" value={tran.tstop} onChange={(value) => setTran((current) => ({ ...current, tstop: value }))} />
                </div>
              ) : null}
              {analysis === 'ac' ? (
                <div className="fpcb-sim-source-row">
                  <NumberField label="每十倍频点" value={ac.points} onChange={(value) => setAc((current) => ({ ...current, points: value }))} />
                  <NumberField label="起始 Hz" value={ac.fstart} onChange={(value) => setAc((current) => ({ ...current, fstart: value }))} />
                  <NumberField label="终止 Hz" value={ac.fstop} onChange={(value) => setAc((current) => ({ ...current, fstop: value }))} />
                </div>
              ) : null}
              {analysis === 'dc' ? (
                <div className="fpcb-sim-source-row">
                  <label className="fpcb-sim-field"><span>扫描源</span>
                    <select className="fpcb-select" aria-label="扫描源" value={scanSource} onChange={(event) => setDc({ ...dc, source: event.target.value })}>
                      {sources.map((source, index) => <option key={index} value={source.name}>{source.name}</option>)}
                    </select>
                  </label>
                  <NumberField label="起始 V" value={dc.start} onChange={(value) => setDc((current) => ({ ...current, start: value }))} />
                  <NumberField label="终止 V" value={dc.stop} onChange={(value) => setDc((current) => ({ ...current, stop: value }))} />
                  <NumberField label="步长 V" value={dc.step} onChange={(value) => setDc((current) => ({ ...current, step: value }))} />
                </div>
              ) : null}
              {analysis === 'op' ? <p className="fpcb-sim-note">工作点：只计算静态节点电压与支路电流，不需要额外参数。</p> : null}
            </div>

          </fieldset>

          <section className="fpcb-sim-plot" aria-label="仿真波形">
            <p className="fpcb-sim-note">按工程生成时的原始电路分析。后续原理图编辑和 PCB 走线寄生参数未纳入，请先核对网表。</p>
            {skipped.length > 0 && <div className="fpcb-sim-error">
              {result ? '本次分析' : '已保存的模型配置'}跳过 {skipped.length} 个器件，结果仅覆盖局部电路。{skipped.map((item) => item.ref).join('、')}
            </div>}
            {(result?.warnings || warnings).map((warning, index) => <p key={index} className="fpcb-sim-note">{warning}</p>)}
            {error ? <div className="fpcb-sim-error">{error}</div> : null}
            {result && result.plot ? (
              <div className="fpcb-sim-plot-head">
                <span>
                  {result.analysis === 'op' ? '工作点' : result.analysis === 'tran' ? '瞬态' : result.analysis === 'ac' ? 'AC 扫描' : 'DC 扫描'}
                  · {result.plot.points} 点 · {result.plot.traces.length} 变量 · {(result.durationMs / 1000).toFixed(2)} s
                </span>
                <div className="fpcb-sim-plot-tools">
                  {result.plot.complex ? (
                    <div className="fpcb-sim-analysis" role="tablist" aria-label="AC 显示模式">
                      <button type="button" role="tab" aria-selected={acMode === 'magnitude'} className={'fpcb-sim-tab' + (acMode === 'magnitude' ? ' is-on' : '')} onClick={() => setAcMode('magnitude')}>幅值</button>
                      <button type="button" role="tab" aria-selected={acMode === 'phase'} className={'fpcb-sim-tab' + (acMode === 'phase' ? ' is-on' : '')} onClick={() => setAcMode('phase')}>相位</button>
                    </div>
                  ) : null}
                  <button type="button" className="fpcb-btn fpcb-btn--tiny" onClick={exportCsv}>导出 CSV</button>
                  <span className="fpcb-sim-plot-engine">ngspice {result.version || ''}</span>
                </div>
              </div>
            ) : null}
            {!result && !error ? (
              <div className="fpcb-sim-empty">
                <Icon name="wave" size={20} />
                <p>{running ? '正在求解电路…' : needsSource ? '请先填写正负端子和激励值。' : missingAc ? 'AC 扫描需要至少一个正的 AC 幅值。' : '核对激励源与分析参数后点“运行仿真”。'}</p>
                <p className="fpcb-sim-note">电阻、电容、电感、二极管、LED 和保险丝使用简化模型。其余器件需要单独绑定模型。</p>
              </div>
            ) : null}
            {result ? <WaveformPlot result={result} selected={selected} mode={acMode} /> : null}
            {result ? (
              <div className="fpcb-sim-legend">
                {availableTraces.map((trace, index) => (
                  <button
                    key={trace.name}
                    type="button"
                    className={'fpcb-sim-legend-item' + (selected.includes(trace.name) ? ' is-on' : '')}
                    onClick={() => toggleTrace(trace.name)}
                    title={traceUnit(trace) + ' ' + traceTerminals(result, trace).join('、')}
                  >
                    <i style={{ background: selected.includes(trace.name) ? COLORS[index % COLORS.length] : 'var(--ink-4)' }} />
                    {trace.name}
                  </button>
                ))}
              </div>
            ) : null}
            {result && result.plot && result.plot.traces.length === 0 ? <div className="fpcb-sim-note">没有可绘制的变量；检查激励源与网表。</div> : null}
          </section>
        </div>
      ) : null}

      <datalist id="fpcb-sim-terminals">
        {nodes.some((node) => node.ground) && nodes.map((node) => <option key={node.node} value={node.node} label={node.ports.slice(0, 3).join('、')} />)}
        {terminals.map((terminal) => <option key={terminal} value={terminal} />)}
      </datalist>

      {info && info.netlist ? (
        <div className="fpcb-sim-netlist">
          <button type="button" className="fpcb-sim-netlist-toggle" onClick={() => setShowNetlist((value) => !value)}>
            <Icon name={showNetlist ? 'chevron-down' : 'chevron-right'} size={12} />
            {result ? '本次仿真网表' : '已保存的电路网表（无激励源）'}{showNetlist ? '（点击收起）' : '（点击展开）'}
          </button>
          {showNetlist ? <pre>{result && result.netlist ? result.netlist : info.netlist}</pre> : null}
        </div>
      ) : null}
    </div>
  )
}

export function SimSide(props) {
  const projectPath = typeof props.projectPath === 'string' ? props.projectPath : ''
  const workspace = typeof props.workspace === 'string' ? props.workspace : ''
  const [info, setInfo] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false
    setInfo(null)
    setError('')
    if (!projectPath) return undefined
    api.simInfo(projectPath, workspace).then((data) => { if (!cancelled) setInfo(data) }).catch((loadError) => { if (!cancelled) setError(api.describeError(loadError)) })
    return () => { cancelled = true }
  }, [projectPath, workspace])
  if (error) return <div className="fpcb-panel"><p className="fpcb-note">{error}</p></div>
  if (!info) return <div className="fpcb-panel"><p className="fpcb-note">读取仿真支持信息…</p></div>
  return (
    <div className="fpcb-panel">
      <section className="fpcb-block">
        <h3 className="fpcb-block-title">仿真引擎</h3>
        <p className="fpcb-note">
          {info.ngspice && info.ngspice.available
            ? 'ngspice ' + (info.ngspice.version || '') + '（' + (info.ngspice.binary || '') + '）'
            : '未找到 ngspice。安装 ngspice 或设置 PLANB_NGSPICE 后可用。'}
        </p>
      </section>
      <section className="fpcb-block">
        <h3 className="fpcb-block-title">节点（{info.nodes ? info.nodes.length : 0}）</h3>
        <p className="fpcb-note">接地节点为 0；其余节点名 N1… 由工程的网络自动编号。</p>
        <div className="fpcb-sim-node-list">
          {(info.nodes || []).slice(0, 12).map((node) => (
            <div className="fpcb-sim-node" key={node.node}>
              <code>{node.node}</code>
              <span>{(node.ports || []).slice(0, 4).join('、')}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="fpcb-block">
        <h3 className="fpcb-block-title">跳过器件（{info.unsupported ? info.unsupported.length : 0}）</h3>
        {(info.unsupported || []).length ? (
          <ul className="fpcb-list">
            {info.unsupported.map((item) => <li key={item.ref}>{item.ref} · {item.type} · {item.reason}</li>)}
          </ul>
        ) : <p className="fpcb-note">无。</p>}
      </section>
      <section className="fpcb-block">
        <h3 className="fpcb-block-title">支持范围</h3>
        <p className="fpcb-note">电阻 / 电容 / 电感 / 二极管 / LED / 保险丝。芯片、USB、连接器、按键没有 SPICE 模型时会被跳过；不做 PCB 级 SI/PI/EMC 仿真。</p>
      </section>
    </div>
  )
}
