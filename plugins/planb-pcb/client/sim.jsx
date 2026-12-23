/**
 * 仿真页签：配置激励源与分析类型，调用宿主 ngspice 跑工作点 / 瞬态 / AC / DC，画波形。
 *
 * 只对含 circuit.json 的 PlanB 生成工程可用；芯片/连接器/按键等无 SPICE 模型器件会被跳过并列出。
 */
import { useEffect, useMemo, useState } from 'react'
import * as api from './api.js'
import { Icon } from './icons.jsx'

const ANALYSES = [
  { id: 'op', label: '工作点' },
  { id: 'tran', label: '瞬态' },
  { id: 'ac', label: 'AC 扫描' },
  { id: 'dc', label: 'DC 扫描' },
]

const COLORS = ['#2f6fed', '#d97706', '#1f7a55', '#c93b2f', '#7c3aed', '#0891b2', '#4d7c0f', '#be185d']

function fmtTick(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '-'
  if (number === 0) return '0'
  const abs = Math.abs(number)
  if (abs >= 1000 || abs < 0.01) return number.toExponential(1).replace('e+', 'e')
  if (abs >= 1) return String(Math.round(number * 100) / 100)
  return String(Math.round(number * 1000) / 1000)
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
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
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
  const allValues = []
  for (const trace of visible) for (const value of valuesOf(trace)) if (Number.isFinite(value)) allValues.push(value)
  let minY = Math.min(...allValues)
  let maxY = Math.max(...allValues)
  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) { minY = -1; maxY = 1 }
  if (minY === maxY) { minY -= 0.5; maxY += 0.5 }
  const spanY = maxY - minY
  minY -= spanY * 0.08
  maxY += spanY * 0.08
  const sx = (value) => pad.left + ((value - minX) / (maxX - minX)) * innerW
  const sy = (value) => pad.top + (1 - (value - minY) / (maxY - minY)) * innerH
  const gridY = [0, 0.25, 0.5, 0.75, 1]
  const gridX = [0, 0.25, 0.5, 0.75, 1]
  const total = plot.x.length
  const indexAt = (clientX, target) => {
    const rect = target.getBoundingClientRect()
    const viewX = ((clientX - rect.left) / Math.max(1, rect.width)) * width
    const ratio = Math.max(0, Math.min(1, (viewX - pad.left) / innerW))
    return Math.max(0, Math.min(total - 1, Math.round(ratio * (total - 1))))
  }
  const active = cursor
  const activeX = active !== null && total ? plot.x[active] : null
  const makeMove = (pinnedMode) => (event) => {
    if (pinned && !pinnedMode) return
    setCursor(indexAt(event.clientX, event.currentTarget))
    if (pinnedMode) setPinned(true)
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
              {trace.name} = {fmtTick(valuesOf(trace)[active])}{mode === 'phase' ? '°' : ''}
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
          const value = minX + ratio * (maxX - minX)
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

function pickDefaultTerminal(info) {
  const terminals = info && Array.isArray(info.terminals) ? info.terminals : []
  if (!terminals.length) return ''
  const unsupported = new Set((info && Array.isArray(info.unsupported) ? info.unsupported : []).map((item) => item && item.ref))
  const refOf = (terminal) => String(terminal).split('.')[0]
  const supported = (terminal) => !unsupported.has(refOf(terminal))
  // 优先选能真正参与仿真的无源器件：芯片/连接器会被跳过，驱动它们的引脚只会得到一条平直线。
  return terminals.find((terminal) => /^[RCL]/i.test(refOf(terminal)) && supported(terminal))
    || terminals.find((terminal) => /^D/i.test(refOf(terminal)) && supported(terminal))
    || terminals.find((terminal) => supported(terminal))
    || terminals.find((terminal) => /^U\d/.test(terminal))
    || terminals.find((terminal) => /^J\d/.test(terminal))
    || terminals[0]
}

function newSource(info, index = 0) {
  return {
    name: 'V' + (index + 1),
    kind: 'pulse',
    positive: pickDefaultTerminal(info),
    negative: '0',
    v1: 0,
    v2: 5,
    delay: 0,
    rise: 1e-6,
    fall: 1e-6,
    width: 5e-4,
    period: 1e-3,
    dc: 5,
    ac: 1,
  }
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

function Waveform(props) {
  const result = props.result
  if (!result || !result.plot) return null
  const plot = result.plot
  const available = plot.traces
  const selected = props.selected
  const visible = available.filter((trace) => selected.includes(trace.name))
  if (!visible.length) return <div className="fpcb-sim-empty">选择至少一条波形显示。</div>
  const width = 820
  const height = 340
  const pad = { left: 56, right: 16, top: 18, bottom: 38 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const xs = plot.x.length ? plot.x : [0]
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  if (minX === maxX) { minX -= 1; maxX += 1 }
  const values = []
  for (const trace of visible) for (const value of trace.values) if (Number.isFinite(value)) values.push(value)
  let minY = Math.min(...values)
  let maxY = Math.max(...values)
  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) { minY = -1; maxY = 1 }
  if (minY === maxY) { minY -= 0.5; maxY += 0.5 }
  const spanY = maxY - minY
  minY -= spanY * 0.08
  maxY += spanY * 0.08
  const sx = (value) => pad.left + ((value - minX) / (maxX - minX)) * innerW
  const sy = (value) => pad.top + (1 - (value - minY) / (maxY - minY)) * innerH
  const gridY = [0, 0.25, 0.5, 0.75, 1]
  const gridX = [0, 0.25, 0.5, 0.75, 1]
  return (
    <div className="fpcb-sim-wave">
      <svg viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label="仿真波形">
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
          const value = minX + ratio * (maxX - minX)
          return (
            <g key={'x' + ratio}>
              <line x1={x} y1={pad.top} x2={x} y2={height - pad.bottom} stroke="var(--line)" strokeDasharray="2 4" />
              <text x={x} y={height - pad.bottom + 16} textAnchor="middle" className="fpcb-sim-tick">{fmtTick(value)}</text>
            </g>
          )
        })}
        <text x={pad.left + innerW / 2} y={height - 6} textAnchor="middle" className="fpcb-sim-axis">{plot.xName}{plot.complex ? '（幅值）' : ''}</text>
        {visible.map((trace) => {
          const color = COLORS[Math.max(0, available.findIndex((item) => item.name === trace.name)) % COLORS.length]
          const points = trace.values.map((value, i) => sx(plot.x[i]) + ',' + sy(value)).join(' ')
          return <polyline key={trace.name} points={points} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
        })}
      </svg>
    </div>
  )
}

export function SimPanel(props) {
  const projectPath = typeof props.projectPath === 'string' ? props.projectPath : ''
  const workspace = typeof props.workspace === 'string' ? props.workspace : ''
  const [info, setInfo] = useState(null)
  const [infoState, setInfoState] = useState('idle')
  const [infoError, setInfoError] = useState('')
  const [analysis, setAnalysis] = useState('tran')
  const [sources, setSources] = useState([])
  const [edited, setEdited] = useState(false)
  const [tran, setTran] = useState({ tstep: 0.000001, tstop: 0.001 })
  const [ac, setAc] = useState({ points: 20, fstart: 1, fstop: 1000000 })
  const [dc, setDc] = useState({ source: 'V1', start: 0, stop: 5, step: 1 })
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
        // 切换工程时重新给默认激励源，避免沿用上一个工程的端子（会解析不到节点、结果变成平直线）。
        setEdited(false)
        setSources([newSource(data, 0)])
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

  const updateSource = (index, patch) => {
    setEdited(true)
    setSources((current) => current.map((source, i) => (i === index ? { ...source, ...patch } : source)))
  }
  const addSource = () => {
    setEdited(true)
    setSources((current) => [...current, newSource(info, current.length)])
  }
  const removeSource = (index) => {
    setEdited(true)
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
      else delete next[ref]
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

  const run = async () => {
    if (!projectPath) return
    setRunning(true)
    setError('')
    try {
      const payload = { analysis, sources, tran, ac, dc, maxPoints: 1200, bindings }
      if (analysis === 'dc') payload.dc = { ...dc, source: (sources[0] && sources[0].name) || dc.source }
      const data = await api.simulate(projectPath, workspace, payload)
      setResult(data)
      const traces = data && data.plot ? data.plot.traces : []
      const voltageTraces = traces.filter((trace) => trace.name.startsWith('v('))
      const defaults = (voltageTraces.length ? voltageTraces : traces).slice(0, 4).map((trace) => trace.name)
      setSelected(defaults)
      api.simInfo(projectPath, workspace).then((refreshed) => {
        setInfo(refreshed)
        setBindings(refreshed.bindings && typeof refreshed.bindings === 'object' ? refreshed.bindings : {})
      }).catch(() => undefined)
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
              onClick={() => setAnalysis(item.id)}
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
        <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={run} disabled={!ready || running}>
          <Icon name="wave" size={14} />
          {running ? '仿真中…' : '运行仿真'}
        </button>
      </div>

      {infoState === 'loading' ? <div className="fpcb-sim-empty">读取工程与仿真支持信息…</div> : null}
      {infoState === 'error' ? <div className="fpcb-sim-error">{infoError}</div> : null}
      {info && info.hasCircuit === false ? <div className="fpcb-sim-empty">这个工程没有可仿真的电路数据，不能仿真。请重新生成工程后再试。</div> : null}
      {info && info.hasCircuit && info.ngspice && !info.ngspice.available ? (
        <div className="fpcb-sim-error">没有找到 ngspice。请安装 ngspice（或设置 PLANB_NGSPICE 指向可执行文件），然后重新打开页面。</div>
      ) : null}

      {ready ? (
        <div className="fpcb-sim-body">
          <section className="fpcb-sim-controls" aria-label="仿真设置">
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
                    <input className="fpcb-input" list="fpcb-sim-terminals" value={source.positive || ''} placeholder="正端，如 U1.VIN" aria-label="正端" onChange={(event) => updateSource(index, { positive: event.target.value })} />
                    <input className="fpcb-input" list="fpcb-sim-terminals" value={source.negative || ''} placeholder="负端，如 0" aria-label="负端" onChange={(event) => updateSource(index, { negative: event.target.value })} />
                  </div>
                  {source.kind === 'sine' ? (
                    <div className="fpcb-sim-source-row">
                      <NumberField label="偏置" value={source.offset ?? 0} onChange={(value) => updateSource(index, { offset: value })} />
                      <NumberField label="幅值" value={source.amplitude ?? 1} onChange={(value) => updateSource(index, { amplitude: value })} />
                      <NumberField label="频率" value={source.frequency ?? 1000} onChange={(value) => updateSource(index, { frequency: value })} />
                    </div>
                  ) : source.kind === 'pulse' ? (
                    <div className="fpcb-sim-source-row">
                      <NumberField label="低电平" value={source.v1 ?? 0} onChange={(value) => updateSource(index, { v1: value })} />
                      <NumberField label="高电平" value={source.v2 ?? 5} onChange={(value) => updateSource(index, { v2: value })} />
                      <NumberField label="周期" value={source.period ?? 0.002} onChange={(value) => updateSource(index, { period: value })} />
                      <NumberField label="脉宽" value={source.width ?? 0.001} onChange={(value) => updateSource(index, { width: value })} />
                    </div>
                  ) : (
                    <div className="fpcb-sim-source-row">
                      <NumberField label="直流电压" value={source.dc ?? 0} onChange={(value) => updateSource(index, { dc: value })} />
                      <NumberField label="AC 幅值" value={source.ac ?? 0} onChange={(value) => updateSource(index, { ac: value })} />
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
              {unsupported.length ? (
                <div className="fpcb-sim-bind">
                  <div className="fpcb-sim-bind-head">器件绑定</div>
                  {unsupported.map((item) => (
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
                  <NumberField label="起始 V" value={dc.start} onChange={(value) => setDc((current) => ({ ...current, start: value }))} />
                  <NumberField label="终止 V" value={dc.stop} onChange={(value) => setDc((current) => ({ ...current, stop: value }))} />
                  <NumberField label="步长 V" value={dc.step} onChange={(value) => setDc((current) => ({ ...current, step: value }))} />
                </div>
              ) : null}
              {analysis === 'op' ? <p className="fpcb-sim-note">工作点：只计算静态节点电压与支路电流，不需要额外参数。</p> : null}
            </div>

            {unsupported.length ? (
              <div className="fpcb-sim-note">
                <strong>跳过 {unsupported.length} 个无 SPICE 模型的器件：</strong>
                {unsupported.map((item) => item.ref + '（' + item.type + '）').join('、')}
              </div>
            ) : null}
            {warnings.length ? <div className="fpcb-sim-note">{warnings.join('；')}</div> : null}
          </section>

          <section className="fpcb-sim-plot" aria-label="仿真波形">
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
                <p>设置激励源与分析参数后点“运行仿真”。</p>
                <p className="fpcb-sim-note">只支持 R/C/L/二极管/LED；芯片、连接器需要 SPICE 模型后才能仿真。</p>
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
                    title={trace.type}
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
        {['0', 'gnd'].map((value) => <option key={value} value={value} />)}
        {nodes.map((node) => <option key={node.node} value={node.node} />)}
        {terminals.map((terminal) => <option key={terminal} value={terminal} />)}
      </datalist>

      {info && info.netlist ? (
        <div className="fpcb-sim-netlist">
          <button type="button" className="fpcb-sim-netlist-toggle" onClick={() => setShowNetlist((value) => !value)}>
            <Icon name={showNetlist ? 'chevron-down' : 'chevron-right'} size={12} />
            网表预览（'op' 模式）{showNetlist ? '（点击收起）' : '（点击展开）'}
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
