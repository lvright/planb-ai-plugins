/**
 * CNC 加工报告工作台：与 PLC 工作台同构（Header / Deck / Tabs / 进度行 / Stage + 侧栏）。
 *
 * .cnc 是作业 JSON（schema cnc-report/2），预览只读取报告数据，不解析 G 代码。
 * 界面全部使用应用 CSS 变量；3D / 2D 画布内部仍按 documentElement 的 .dark 切换调色板。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { decodeReport, ReportError } from './decode.js'
import { CncViewer3D } from './viewer3d/index.js'
import { CncViewer2D } from './viewer2d/index.js'
import { Icon, ToolIcon } from './icons.jsx'

const WIDE_BREAKPOINT = 760
const COMPACT_BREAKPOINT = 560
const PROGRAM_LINE_LIMIT = 4000

const TAB_ITEMS = [
  { id: '3d', label: '3D 成型', icon: 'cube' },
  { id: '2d', label: '2D 对比', icon: 'top' },
  { id: 'report', label: '报告', icon: 'report' },
  { id: 'program', label: '程序', icon: 'file' },
  { id: 'checks', label: '检查', icon: 'shield' },
  { id: 'info', label: '说明', icon: 'info' },
]

const VIEW_OPTIONS = [
  { id: 'iso', label: 'ISO 等轴测' },
  { id: 'top', label: '顶视图' },
  { id: 'front', label: '前视图' },
  { id: 'near', label: '近景' },
]

const SPEED_OPTIONS = [0.5, 1, 2, 4]

const SOURCE_LABELS = { drawing: '图纸导入', template: '内置模板', program: '已有程序' }
const OP_KIND_LABELS = { face: '面铣', contour: '轮廓', pocket: '型腔', helical: '螺旋铣', drill: '钻孔', program: '程序' }
const TOOL_TYPE_LABELS = { face: '面铣刀', flat: '平底刀', ball: '球头刀', drill: '钻头' }
const STATUS_LABELS = { ok: '合格', warn: '注意', fail: '超差' }
const SEVERITY_LABELS = { error: '错误', warning: '警告', info: '提示' }
const ARTIFACT_LABELS = {
  report: '报告 Markdown',
  html: '报告 HTML',
  toolpathSvg: '刀路 SVG',
  result3d: '3D 结果 PNG',
  compareSvg: '对比 SVG',
  sectionSvg: '截面 SVG',
  stl: '结果 STL',
  toolpathCsv: '刀路 CSV',
  holesCsv: '孔位 CSV',
  reportJson: '指标 JSON',
}

const VIEWER_LIGHT = {
  dark: false,
  paper: '#ffffff',
  grid: '#e4e9f1',
  surfaceTop: '#c3cedd',
  surfaceDeep: '#6d8094',
  side: '#8c9db0',
  match: '#a9b9cb',
  residual: '#df9a3c',
  residualStrong: '#c07a12',
  overcut: '#cf574a',
  overcutStrong: '#b03024',
  target: '#2f6fed',
  rapid: '#7d8c9d',
  stock: '#94a5b8',
  tool: '#dfe6ef',
  boundary: '#1c3047',
  ink: '#0b1526',
  muted: '#7d8ca0',
  accent: '#2f6fed',
}

const VIEWER_DARK = {
  dark: true,
  paper: '#0b141f',
  grid: '#1c2940',
  surfaceTop: '#647b92',
  surfaceDeep: '#2f3f4f',
  side: '#42576b',
  match: '#6f8aa5',
  residual: '#d99a3c',
  residualStrong: '#f3b95c',
  overcut: '#cf574a',
  overcutStrong: '#f07a6d',
  target: '#7fb0ff',
  rapid: '#68798c',
  stock: '#4f6175',
  tool: '#cfdae6',
  boundary: '#d3e0ee',
  ink: '#e8eef6',
  muted: '#74879b',
  accent: '#5b8dff',
}

function useElementWidth(ref) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    const measure = () => setWidth(element.getBoundingClientRect().width)
    measure()
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measure)
      observer.observe(element)
      return () => observer.disconnect()
    }
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [ref])
  return width
}

function readDarkTheme() {
  if (typeof document === 'undefined') return false
  const root = document.documentElement
  if (root.classList.contains('dark')) return true
  const scheme = root.getAttribute('data-theme') || root.style.colorScheme
  return scheme === 'dark'
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function formatNumber(value, digits = 0) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return parsed.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

function formatMm(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + ' mm'
}

function formatSigned(value, digits = 2) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  const fixed = Math.abs(parsed).toFixed(digits)
  return (parsed > 0 ? '+' : parsed < 0 ? '−' : '') + fixed
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(number(seconds)))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  const pad = (value) => String(value).padStart(2, '0')
  return hours > 0 ? hours + ':' + pad(minutes) + ':' + pad(rest) : pad(minutes) + ':' + pad(rest)
}

function formatVolume(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, 0) + ' mm³'
}

/** 生成时间兼容 ISO 字符串与 'YYYY-MM-DD HH:mm:ss' 文本。 */
function formatTimestamp(value) {
  const raw = String(value || '').trim()
  if (!raw) return '—'
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    const date = new Date(raw)
    if (!Number.isNaN(date.getTime())) {
      const pad = (part) => String(part).padStart(2, '0')
      return (
        date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
        + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
      )
    }
  }
  return raw
}

function verdictTone(verdict) {
  if (verdict === 'pass') return 'pass'
  if (verdict === 'fail') return 'fail'
  if (verdict === 'deviation') return 'warn'
  return 'idle'
}

function verdictHeadline(compare) {
  if (!compare.available) return '无图纸参考'
  return compare.verdictLabel || '已对比'
}

function verdictSummary(compare) {
  if (!compare.available) return '未提供对比图纸，只展示刀路与成型结果。'
  if (compare.verdict === 'pass') return '成形结果在容差范围内。'
  if (compare.verdict === 'deviation') return '存在局部超差，建议复核刀补与余量。'
  if (compare.verdict === 'fail') return '超出容差，程序或装夹需复核。'
  return '未做偏差判定。'
}

function isTypingTarget(target) {
  if (!target || typeof target.closest !== 'function') return false
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
}

function shortPath(value, fallback = '—') {
  const text = String(value || '').replace(/\\/g, '/')
  if (!text) return fallback
  const parts = text.split('/').filter(Boolean)
  return parts.length > 3 ? '…/' + parts.slice(-3).join('/') : text
}

function baseName(value) {
  const text = String(value || '').replace(/\\/g, '/')
  const parts = text.split('/').filter(Boolean)
  return parts.length ? parts[parts.length - 1] : text
}

function reportDir(job) {
  const name = String((job && job.name) || 'cnc-report').replace(/[\\/:*?"<>|\s]+/g, '-')
  return 'cnc/' + name
}

function artifactFullPath(job, path) {
  const dir = reportDir(job)
  if (!path) return dir
  const clean = String(path).replace(/^\.\//, '')
  return clean.startsWith(dir + '/') ? clean : dir + '/' + clean
}

function opColorValue(op) {
  return op && op.color ? op.color : 'var(--accent)'
}

// 程序文本高亮：注释、G/M 代码、坐标、参数字各成一类。
const PROGRAM_TOKEN = /(\([^)]*\)|;.*$)|([A-Z])([+-]?\d*\.?\d+)?/g

function highlightProgramLine(line) {
  const nodes = []
  let lastIndex = 0
  let key = 0
  PROGRAM_TOKEN.lastIndex = 0
  let match = PROGRAM_TOKEN.exec(line)
  while (match) {
    if (match.index > lastIndex) {
      nodes.push(<span key={key++} className="fcnc-token is-plain">{line.slice(lastIndex, match.index)}</span>)
    }
    if (match[1]) {
      nodes.push(<span key={key++} className="fcnc-token is-comment">{match[1]}</span>)
    } else {
      const letter = match[2]
      const kind = letter === 'G' || letter === 'M' ? 'is-code' : letter === 'X' || letter === 'Y' || letter === 'Z' ? 'is-axis' : 'is-param'
      nodes.push(<span key={key++} className={'fcnc-token ' + kind}>{match[0]}</span>)
    }
    lastIndex = PROGRAM_TOKEN.lastIndex
    match = PROGRAM_TOKEN.exec(line)
  }
  if (lastIndex < line.length) nodes.push(<span key={key++} className="fcnc-token is-plain">{line.slice(lastIndex)}</span>)
  if (!nodes.length) nodes.push(<span key={key++} className="fcnc-token is-plain"> </span>)
  return nodes
}

function StatusPill({ tone, label, dot = true }) {
  return (
    <span className={'fcnc-status is-' + tone}>
      {dot ? <span className="fcnc-status-dot" /> : null}
      {label}
    </span>
  )
}

function MetaItem({ icon, children, optional }) {
  return (
    <span className={'fcnc-meta-item' + (optional ? ' is-optional' : '')}>
      <Icon name={icon} size={10} />
      {children}
    </span>
  )
}

function Head({ job }) {
  const tone = verdictTone(job.compare.verdict)
  const stock = job.stock
  const sourceLabel = SOURCE_LABELS[job.source.kind] || '报告作业'
  return (
    <div className="fcnc-head">
      <div className="fcnc-emblem"><Icon name="cpu" size={16} /></div>
      <div className="fcnc-head-main">
        <div className="fcnc-title-row">
          <h1 className="fcnc-name">{job.name}</h1>
          {job.brand ? <span className="fcnc-head-brand">{job.brand.label}</span> : null}
        </div>
        <div className="fcnc-meta">
          <MetaItem icon="chip">{job.brand ? job.brand.family.toUpperCase() : 'ISO'} · 3 轴</MetaItem>
          <span className="fcnc-meta-sep" />
          <MetaItem icon="cube">{formatNumber(stock.x, 0)} × {formatNumber(stock.y, 0)} × {formatNumber(stock.z, 1)} mm</MetaItem>
          <span className="fcnc-meta-sep" />
          <MetaItem icon="layers" optional>{stock.material}</MetaItem>
          <span className="fcnc-meta-sep is-optional" />
          <MetaItem icon="file" optional>
            {sourceLabel}{job.source.drawing ? ' · ' + baseName(job.source.drawing) : ''}
          </MetaItem>
        </div>
      </div>
      <div className="fcnc-head-side">
        <span className="fcnc-offline"><Icon name="bolt" size={9} />几何仿真</span>
        <StatusPill tone={tone} label={verdictHeadline(job.compare)} />
      </div>
    </div>
  )
}

function Deck({
  job,
  playing,
  progress,
  preset,
  pathsVisible,
  compareVisible,
  targetVisible,
  finalView,
  fixtureVisible,
  onPlay,
  onPrevOp,
  onNextOp,
  onReset,
  onPreset,
  onSpeed,
  onTogglePaths,
  onToggleCompare,
  onToggleTarget,
  onToggleFinal,
  onToggleFixture,
  onOpenReport,
  tab,
  zoomPercent,
  onZoomIn,
  onZoomOut,
  onZoomReset,
}) {
  const duration = job.stats.durationSec
  const atEnd = progress >= 0.999
  const playLabel = playing ? '暂停' : atEnd ? '重跑' : '运行'
  const summary = job.compare.summary
  const percent = job.compare.available && summary ? Math.max(0, Math.min(100, summary.outOfTolerancePercent)) : 0
  const tone = job.compare.verdict === 'pass' ? 'is-pass' : job.compare.verdict === 'fail' ? 'is-fail' : job.compare.verdict === 'deviation' ? 'is-warn' : 'is-pending'
  const currentOp = job.ops.find((op) => progress >= op.startFraction - 1e-6 && progress <= op.endFraction + 1e-6) || (progress >= 1 ? job.ops[job.ops.length - 1] : job.ops[0])
  const hasToolpath = job.segments.length > 0
  const compareAvailable = Boolean(job.compare && job.compare.available)
  const isTurning = job.process === 'turning'
  return (
    <div className="fcnc-deck">
      {!isTurning ? (
        <div className="fcnc-transport">
          <button
            type="button"
            className={'fcnc-play' + (playing ? ' is-running' : '')}
            onClick={onPlay}
            disabled={!hasToolpath}
            aria-label={playing ? '暂停刀路播放' : atEnd ? '重新播放刀路' : '播放刀路'}
          >
            <Icon name={playing ? 'pause' : 'play'} size={12} />
            <span>{playLabel}</span>
          </button>
          <div className="fcnc-seg">
            <button type="button" className="fcnc-icon-btn" onClick={onPrevOp} disabled={!job.ops.length} aria-label="上一工序" title="上一工序"><Icon name="prev" size={12} /></button>
            <button type="button" className="fcnc-icon-btn" onClick={onNextOp} disabled={!job.ops.length} aria-label="下一工序" title="下一工序"><Icon name="next" size={12} /></button>
            <button type="button" className="fcnc-icon-btn" onClick={onReset} aria-label="复位刀路" title="复位刀路"><Icon name="reset" size={12} /></button>
          </div>
        </div>
      ) : null}
      <label className="fcnc-field">
        <span className="fcnc-field-label">视角</span>
        <select className="fcnc-select" value={preset} onChange={(event) => onPreset(event.target.value)} disabled={tab !== '3d'} aria-label="3D 视角">
          {VIEW_OPTIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <div className="fcnc-chips">
        {!isTurning ? (
          <button type="button" className={'fcnc-chip' + (pathsVisible ? ' is-on' : '')} aria-pressed={pathsVisible} aria-label="显示刀路" disabled={!hasToolpath} onClick={onTogglePaths} title="刀路叠加（按工序着色，快移淡色）"><Icon name="route" size={11} /><span>刀路</span></button>
        ) : null}
        {!isTurning ? (
          <button type="button" className={'fcnc-chip' + (compareVisible ? ' is-on' : '')} aria-pressed={compareVisible} aria-label="按偏差着色" disabled={!compareAvailable} onClick={onToggleCompare} title="偏差色 / 加工面着色"><Icon name="diff" size={11} /><span>对比</span></button>
        ) : null}
        {!isTurning ? (
          <button type="button" className={'fcnc-chip' + (targetVisible ? ' is-on' : '')} aria-pressed={targetVisible} aria-label="显示目标轮廓" disabled={!job.target} onClick={onToggleTarget} title="目标轮廓与孔位"><Icon name="target" size={11} /><span>目标</span></button>
        ) : null}
        {!isTurning ? (
          <button type="button" className={'fcnc-chip' + (fixtureVisible ? ' is-on' : '')} aria-pressed={fixtureVisible} aria-label="显示装夹" onClick={onToggleFixture} title="工作台与机用虎钳装夹（仅 3D，视觉层）"><Icon name="vise" size={11} /><span>装夹</span></button>
        ) : null}
        <button type="button" className={'fcnc-chip' + (finalView ? ' is-on' : '')} aria-pressed={finalView} aria-label="成品视图" disabled={tab !== '3d'} onClick={onToggleFinal} title={finalView ? (isTurning ? '成品视图：只显示零件本体' : '成品视图：只显示零件本体') : (isTurning ? '毛坯视图：叠加原始棒料线框' : '余料视图：显示完整毛坯结果')}><Icon name="cube" size={11} /><span>成品</span></button>
      </div>
      {tab === '2d' ? (
        <div className="fcnc-zoom" role="group" aria-label="2D 视图缩放">
          <button type="button" className="fcnc-icon-btn" aria-label="缩小 2D 视图" title="缩小" onClick={onZoomOut}><Icon name="minus" size={12} /></button>
          <span className="fcnc-zoom-value" aria-live="polite" title="当前缩放比例">{zoomPercent}%</span>
          <button type="button" className="fcnc-icon-btn" aria-label="放大 2D 视图" title="放大" onClick={onZoomIn}><Icon name="plus" size={12} /></button>
          <button type="button" className="fcnc-icon-btn fcnc-zoom-reset" aria-label="复位 2D 视图" title="复位视图（双击画布同样复位）" onClick={onZoomReset}><Icon name="reset" size={12} /></button>
        </div>
      ) : null}
      <div className="fcnc-deck-spacer" />
      {!isTurning ? (
        <div className="fcnc-clock" title="刀路进度与当前工序">
          <span className="fcnc-clock-time">{formatDuration(progress * duration)}<small>/ {formatDuration(duration)}</small></span>
          <span className="fcnc-clock-meta">工序 {currentOp ? currentOp.index : '—'}/{job.ops.length || '—'}</span>
        </div>
      ) : null}
      {!isTurning ? (
        <button type="button" className={'fcnc-meter ' + tone} onClick={onOpenReport} title="打开报告页查看对比结论">
          <span className="fcnc-meter-copy">超差</span>
          <span className="fcnc-meter-count">{job.compare.available ? formatNumber(percent, 2) + '%' : '—'}</span>
          <span className="fcnc-meter-track"><span className="fcnc-meter-fill" style={{ width: percent + '%' }} /></span>
        </button>
      ) : null}
    </div>
  )
}

function Tabs({ active, onChange, warnCount, process }) {
  const items = process === 'turning' ? TAB_ITEMS.filter((item) => item.id !== '2d') : TAB_ITEMS
  const note = process === 'turning' ? '回转体车削几何仿真 · 不代表实机验证' : '三轴钻铣几何仿真 · 不代表实机验证'
  return (
    <nav className="fcnc-tabs" role="tablist" aria-label="CNC 报告页签">
      <div className="fcnc-tabgroup">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active === item.id}
            className={'fcnc-tab' + (active === item.id ? ' is-active' : '')}
            onClick={() => onChange(item.id)}
          >
            <Icon name={item.icon} size={11} />
            {item.label}
            {item.id === 'checks' && warnCount ? <span className="fcnc-tab-count">{warnCount}</span> : null}
          </button>
        ))}
      </div>
      <span className="fcnc-tabs-note">{note}</span>
    </nav>
  )
}

function ProgressStrip({ job, progress, speed, onSeek, onSpeed }) {
  const duration = job.stats.durationSec
  const currentOp = job.ops.find((op) => progress >= op.startFraction - 1e-6 && progress <= op.endFraction + 1e-6)
    || (progress >= 1 ? job.ops[job.ops.length - 1] : job.ops[0])
  return (
    <div className="fcnc-strip-shell">
      <div className="fcnc-strip">
        <span className="fcnc-strip-label">刀路</span>
        <span className="fcnc-strip-op" title={currentOp ? currentOp.label + ' · ' + currentOp.toolName : '等待工序'}>
          <i style={{ background: opColorValue(currentOp) }} />
          <b>{currentOp ? String(currentOp.index).padStart(2, '0') : '—'}</b>
          <span>{currentOp ? currentOp.label : '—'}</span>
          <em>{currentOp ? currentOp.toolName : ''}</em>
        </span>
        <input
          type="range"
          className="fcnc-scrub"
          min="0"
          max="1000"
          step="1"
          value={Math.round(progress * 1000)}
          onChange={(event) => onSeek(Number(event.target.value) / 1000)}
          aria-label="刀路播放进度"
          style={{ '--fcnc-progress': Math.round(progress * 100) + '%' }}
        />
        <span className="fcnc-strip-time">{formatDuration(progress * duration)} / {formatDuration(duration)}</span>
        <label className="fcnc-field">
          <span className="fcnc-field-label">速度</span>
          <select className="fcnc-select is-narrow" value={String(speed)} onChange={(event) => onSpeed(Number(event.target.value))} aria-label="播放速度">
            {SPEED_OPTIONS.map((value) => <option key={value} value={String(value)}>{value}×</option>)}
          </select>
        </label>
      </div>
    </div>
  )
}

function SidePanel({ job, activeOp, onSelectOp }) {
  const compare = job.compare
  const summary = compare.summary
  const tone = verdictTone(compare.verdict)
  const maxDeviation = summary ? Math.max(summary.maxResidual, summary.maxOvercut) : NaN
  const duration = job.stats.durationSec
  const opDuration = (op) => formatDuration(Math.max(0, op.endFraction - op.startFraction) * duration)
  const artifacts = job.artifacts.slice(0, 8)
  return (
    <aside className="fcnc-side" aria-label="CNC 报告侧栏">
      <section className="fcnc-side-section">
        <div className="fcnc-side-head">
          <span className="fcnc-side-title">对比结论</span>
          <span className="fcnc-side-count">{compare.available ? compare.mode : '无图纸'}</span>
        </div>
        <div className={'fcnc-side-verdict is-' + tone}>
          <span className="fcnc-side-verdict-icon"><Icon name={compare.verdict === 'pass' ? 'check' : compare.verdict === 'no-reference' ? 'info' : 'alert'} size={13} /></span>
          <div className="fcnc-side-verdict-body">
            <strong>{verdictHeadline(compare)}</strong>
            <span>{verdictSummary(compare)}</span>
          </div>
        </div>
        <div className="fcnc-side-rows">
          <div className="fcnc-side-row"><span>容差</span><b>{formatMm(compare.tolerance, 2)}</b></div>
          <div className="fcnc-side-row"><span>最大残料</span><b>{formatMm(summary ? summary.maxResidual : NaN, 2)}</b></div>
          <div className="fcnc-side-row"><span>最大过切</span><b>{formatMm(summary ? summary.maxOvercut : NaN, 2)}</b></div>
          <div className="fcnc-side-row"><span>最大偏差</span><b>{formatMm(maxDeviation, 2)}</b></div>
          <div className="fcnc-side-row"><span>超差面积</span><b>{formatNumber(summary ? summary.outOfToleranceArea : NaN, 1)} mm²</b></div>
          <div className="fcnc-side-row"><span>RMS</span><b>{formatMm(summary ? summary.rms : NaN, 3)}</b></div>
        </div>
      </section>

      <section className="fcnc-side-section">
        <div className="fcnc-side-head"><span className="fcnc-side-title">关键指标</span><span className="fcnc-side-count">{job.ops.length} 道工序</span></div>
        <div className="fcnc-side-rows">
          <div className="fcnc-side-row"><span>预计时长</span><b>{formatDuration(job.stats.durationSec)}</b></div>
          <div className="fcnc-side-row"><span>切削长度</span><b>{formatMm(job.stats.cuttingMm, 0)}</b></div>
          <div className="fcnc-side-row"><span>快移长度</span><b>{formatMm(job.stats.rapidMm, 0)}</b></div>
          <div className="fcnc-side-row"><span>去除体积</span><b>{formatVolume(job.result.removedVolume)}</b></div>
          <div className="fcnc-side-row"><span>剩余体积</span><b>{formatVolume(job.result.remainingVolume)}</b></div>
          <div className="fcnc-side-row"><span>工序 / 刀路点</span><b>{job.stats.operationCount} / {job.stats.moves}</b></div>
          <div className="fcnc-side-row"><span>刀具</span><b>{job.stats.toolCount} 把 · 换刀 {job.stats.toolChanges}</b></div>
          <div className="fcnc-side-row"><span>刀路总长</span><b>{formatMm(job.pathLength, 0)}</b></div>
        </div>
      </section>

      <section className="fcnc-side-section">
        <div className="fcnc-side-head"><span className="fcnc-side-title">工序</span><span className="fcnc-side-count">点击跳转</span></div>
        {job.ops.length ? job.ops.map((op) => (
          <button
            key={op.order}
            type="button"
            className={'fcnc-side-op' + (activeOp === op.order ? ' is-active' : '')}
            onClick={() => onSelectOp(op)}
            aria-label={'跳转到工序 ' + op.index + ' ' + op.label}
            title={op.label + ' · ' + op.toolName}
          >
            <i style={{ background: opColorValue(op) }} />
            <span className="fcnc-side-op-no">{String(op.index).padStart(2, '0')}</span>
            <span className="fcnc-side-op-name">{op.label}</span>
            <span className="fcnc-side-op-time">{opDuration(op)}</span>
          </button>
        )) : <div className="fcnc-side-note">作业没有工序记录。</div>}
      </section>

      <section className="fcnc-side-section">
        <div className="fcnc-side-head"><span className="fcnc-side-title">产物</span><span className="fcnc-side-count">{job.artifacts.length} 项</span></div>
        {artifacts.length ? artifacts.map((artifact) => (
          <div className="fcnc-side-artifact" key={artifact.key} title={artifactFullPath(job, artifact.path)}>
            <Icon name="file" size={11} />
            <span className="fcnc-side-artifact-name">{ARTIFACT_LABELS[artifact.key] || artifact.key}</span>
            <code>{artifact.path}</code>
          </div>
        )) : <div className="fcnc-side-note">作业没有产物记录。</div>}
        {job.artifacts.length > artifacts.length ? <div className="fcnc-side-note">另有 {job.artifacts.length - artifacts.length} 项，见「检查」页。</div> : null}
      </section>

      <div className="fcnc-side-note">
        <strong>离线几何仿真</strong>
        报告由三轴高度场仿真生成，只用于编程复核；不连接机床、不代表实机验收。
      </div>
    </aside>
  )
}

function RunSummary({ job }) {
  const compare = job.compare
  const summary = compare.summary
  const tone = verdictTone(compare.verdict)
  const metrics = [
    { label: '对比面积', value: formatNumber(summary ? summary.comparedArea : NaN, 0) + ' mm²' },
    { label: '最大偏差', value: formatMm(summary ? Math.max(summary.maxResidual, summary.maxOvercut) : NaN, 2) },
    { label: '超差面积', value: formatNumber(summary ? summary.outOfToleranceArea : NaN, 1) + ' mm²' },
    { label: 'RMS', value: formatMm(summary ? summary.rms : NaN, 3) },
  ]
  return (
    <div className={'fcnc-run-summary is-' + tone}>
      <div className="fcnc-run-state">
        <span className="fcnc-run-icon"><Icon name={compare.verdict === 'pass' ? 'check' : compare.verdict === 'no-reference' ? 'info' : 'alert'} size={15} /></span>
        <div className="fcnc-run-copy">
          <strong>{verdictHeadline(compare)}</strong>
          <span>{verdictSummary(compare)}{compare.available ? ' · 容差 ' + formatMm(compare.tolerance, 2) : ''}</span>
        </div>
      </div>
      <div className="fcnc-run-metrics">
        {metrics.map((metric) => (
          <div className="fcnc-metric" key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

function Panel({ title, meta, children, className }) {
  return (
    <section className={'fcnc-panel' + (className ? ' ' + className : '')}>
      <div className="fcnc-panel-head">
        <span className="fcnc-panel-title">{title}</span>
        {meta ? <span className="fcnc-panel-meta">{meta}</span> : null}
      </div>
      <div className="fcnc-panel-body">{children}</div>
    </section>
  )
}

function Empty({ icon = 'info', title, description }) {
  return (
    <div className="fcnc-empty">
      <div className="fcnc-empty-icon"><Icon name={icon} size={15} /></div>
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  )
}

function InfoCell({ label, value, mono }) {
  return (
    <dl className="fcnc-info-cell">
      <dt>{label}</dt>
      <dd className={mono ? 'is-mono' : ''} title={typeof value === 'string' ? value : undefined}>{value}</dd>
    </dl>
  )
}

function ReportTab({ job }) {
  const compare = job.compare
  const summary = compare.summary
  const stock = job.stock
  const rows = [
    { label: '对比方式', value: compare.available ? compare.mode : '无图纸参考' },
    { label: '容差', value: formatMm(compare.tolerance, 2) },
    { label: '对比面积', value: formatNumber(summary ? summary.comparedArea : NaN, 0) + ' mm²' },
    { label: '超差面积', value: formatNumber(summary ? summary.outOfToleranceArea : NaN, 1) + ' mm²' },
    { label: '超差占比', value: formatNumber(summary ? summary.outOfTolerancePercent : NaN, 2) + ' %' },
    { label: '最大残料', value: formatMm(summary ? summary.maxResidual : NaN, 2) },
    { label: '最大过切', value: formatMm(summary ? summary.maxOvercut : NaN, 2) },
    { label: '均方根偏差', value: formatMm(summary ? summary.rms : NaN, 3) },
    { label: '平均绝对偏差', value: formatMm(summary ? summary.meanAbs : NaN, 3) },
    { label: '残料体积', value: formatNumber(summary ? summary.residualVolume : NaN, 1) + ' mm³' },
    { label: '过切体积', value: formatNumber(summary ? summary.overcutVolume : NaN, 1) + ' mm³' },
    { label: '对比轮廓 / 孔位', value: (compare.profiles.length || 0) + ' / ' + (compare.holes.length || 0) },
  ]
  return (
    <div className="fcnc-content">
      <RunSummary job={job} />
      <Panel title="关键指标" meta={'预计时长 ' + formatDuration(job.stats.durationSec)}>
        <div className="fcnc-info-grid">
          <InfoCell label="切削长度" value={formatMm(job.stats.cuttingMm, 0)} />
          <InfoCell label="快移长度" value={formatMm(job.stats.rapidMm, 0)} />
          <InfoCell label="去除体积" value={formatVolume(job.result.removedVolume)} />
          <InfoCell label="剩余体积" value={formatVolume(job.result.remainingVolume)} />
          <InfoCell label="工序 / 刀路点" value={job.stats.operationCount + ' 道 / ' + job.stats.moves} />
          <InfoCell label="刀具 / 换刀" value={job.stats.toolCount + ' 把 / ' + job.stats.toolChanges + ' 次'} />
          <InfoCell label="刀路总长" value={formatMm(job.pathLength, 0)} />
          <InfoCell label="毛坯" value={formatNumber(stock.x, 0) + ' × ' + formatNumber(stock.y, 0) + ' × ' + formatNumber(stock.z, 1) + ' mm'} />
        </div>
        <div className="fcnc-kv">
          {rows.map((row) => (
            <div className="fcnc-kv-row" key={row.label}>
              <span className="fcnc-kv-key">{row.label}</span>
              <span className="fcnc-kv-value">{row.value}</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="任务与程序" meta={job.brand ? job.brand.label : '—'}>
        <div className="fcnc-kv">
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">作业来源</span><span className="fcnc-kv-value">{SOURCE_LABELS[job.source.kind] || '报告作业'}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">来源文件</span><span className="fcnc-kv-value is-mono">{job.source.drawing || '—'}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">格式 / 单位</span><span className="fcnc-kv-value">{(job.source.format || '—') + ' / ' + (job.source.units || 'mm')}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">主程序品牌</span><span className="fcnc-kv-value">{job.brand ? job.brand.label : '—'}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">程序文件</span><span className="fcnc-kv-value is-mono">{job.program.file || '—'}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">工件坐标</span><span className="fcnc-kv-value">{job.setup.workOffset} · {job.setup.datum}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">材料 / 余量</span><span className="fcnc-kv-value">{stock.material} / {formatMm(stock.margin, 0)}</span></div>
          <div className="fcnc-kv-row"><span className="fcnc-kv-key">生成时间</span><span className="fcnc-kv-value is-mono">{formatTimestamp(job.generatedAt)}</span></div>
        </div>
      </Panel>
      <Panel title="工序与刀具" meta={job.ops.length + ' 道 / ' + job.tools.length + ' 把'}>
        {job.ops.length ? (
          <div className="fcnc-table-wrap">
            <table className="fcnc-table">
              <thead>
                <tr><th scope="col">序号</th><th scope="col">工序</th><th scope="col">类型</th><th scope="col">刀具</th><th scope="col" className="is-num">刀路</th><th scope="col" className="is-num">占比</th></tr>
              </thead>
              <tbody>
                {job.ops.map((op) => (
                  <tr key={op.order}>
                    <th scope="row"><span className="fcnc-table-dot" style={{ background: opColorValue(op) }} />{String(op.index).padStart(2, '0')}</th>
                    <td>{op.label}</td>
                    <td>{OP_KIND_LABELS[op.kind] || op.kind}</td>
                    <td>{op.toolName}</td>
                    <td className="is-num">{op.kind === 'drill' ? (op.holes + ' 孔') : formatMm(op.pathMm, 0)}</td>
                    <td className="is-num">{formatNumber(op.startFraction * 100, 0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="route" title="没有工序记录" description="作业 JSON 未提供工序摘要，可能是不完整的报告。" />}
        {job.tools.length ? (
          <div className="fcnc-tool-list">
            {job.tools.map((tool) => (
              <div className="fcnc-tool-row" key={tool.id}>
                <span className="fcnc-tool-icon"><ToolIcon type={tool.type} size={16} /></span>
                <span className="fcnc-tool-name">{tool.id} · {tool.name}</span>
                <span className="fcnc-tool-spec">
                  {TOOL_TYPE_LABELS[tool.type] || tool.type} · Ø{formatNumber(tool.diameter, 1)}
                  {tool.cornerRadius > 0 ? ' · R' + formatNumber(tool.cornerRadius, 1) : ''}
                  {' · '}{tool.flutes} 刃 · S{formatNumber(tool.rpm, 0)} · F{formatNumber(tool.feed, 0)}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {job.drills.length ? (
          <div className="fcnc-kv">
            {job.drills.slice(0, 16).map((drill, index) => (
              <div className="fcnc-kv-row" key={index}>
                <span className="fcnc-kv-key">孔 {index + 1}</span>
                <span className="fcnc-kv-value is-mono">X {formatSigned(drill.x, 2)} · Y {formatSigned(drill.y, 2)} · Ø{formatNumber(drill.r * 2, 1)} · 深 {formatNumber(drill.depth, 1)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Panel>
      <Panel title="孔位对比" meta={compare.available ? compare.holes.length + ' 孔 · 容差 ' + formatMm(compare.tolerance, 2) : '无图纸参考'}>
        {compare.available && compare.holes.length ? (
          <div className="fcnc-table-wrap">
            <table className="fcnc-table">
              <thead>
                <tr><th scope="col">孔位</th><th scope="col" className="is-num">图纸 Ø</th><th scope="col" className="is-num">实测 Ø</th><th scope="col" className="is-num">Ø 偏差</th><th scope="col" className="is-num">位置偏差</th><th scope="col" className="is-num">深度偏差</th><th scope="col">状态</th></tr>
              </thead>
              <tbody>
                {compare.holes.map((hole) => (
                  <tr key={hole.id}>
                    <th scope="row">{hole.id}</th>
                    <td className="is-num">{formatNumber(hole.targetDiameter, 2)}</td>
                    <td className="is-num">{formatNumber(hole.actualDiameter, 2)}</td>
                    <td className={'is-num' + (Math.abs(hole.diameterDeviation) > compare.tolerance ? ' is-warn' : '')}>{formatSigned(hole.diameterDeviation, 2)}</td>
                    <td className={'is-num' + (hole.positionDeviation > compare.tolerance ? ' is-warn' : '')}>{formatNumber(hole.positionDeviation, 2)}</td>
                    <td className={'is-num' + (Math.abs(hole.depthDeviation) > compare.tolerance ? ' is-warn' : '')}>{formatSigned(hole.depthDeviation, 2)}</td>
                    <td><span className={'fcnc-status is-' + hole.status}><span className="fcnc-status-dot" />{STATUS_LABELS[hole.status] || hole.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon="target" title={compare.available ? '未检测到孔位' : '没有图纸参考'} description={compare.available ? '图纸与结果里都没有可识别的圆孔。' : '本次作业未提供 DXF / SVG / STL 图纸，只做刀路与成型检查。'} />
        )}
        {compare.available && compare.holes.length ? <p className="fcnc-panel-note">长度单位 mm；实测值由结果高度场反测，受网格量化误差影响。</p> : null}
      </Panel>
      {compare.profiles.length ? (
        <Panel title="轮廓偏差" meta={compare.profiles.length + ' 条'}>
          <div className="fcnc-profile-list">
            {compare.profiles.map((profile) => (
              <div className="fcnc-profile" key={profile.id || profile.label}>
                <span className={'fcnc-status is-' + profile.status}><span className="fcnc-status-dot" />{STATUS_LABELS[profile.status] || profile.status}</span>
                <strong>{profile.label}</strong>
                <span>最大偏差 {formatMm(profile.maxDeviation, 2)} · RMS {formatMm(profile.rms, 3)}</span>
                <span>失配面积 {formatNumber(profile.mismatchArea, 1)} mm²</span>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}
      <Panel title="仿真说明" meta={(job.warnings.length + job.limits.length + compare.notes.length) + ' 条'}>
        <ul className="fcnc-list">
          {compare.notes.map((note, index) => <li key={'note-' + index}>{note}</li>)}
          {job.warnings.map((item, index) => <li key={'warn-' + index}>{item}</li>)}
          {job.limits.map((item, index) => <li key={'limit-' + index} className="is-info">{item}</li>)}
          {!compare.notes.length && !job.warnings.length && !job.limits.length ? <li>报告没有额外说明。</li> : null}
        </ul>
      </Panel>
    </div>
  )
}

function ProgramTab({ job }) {
  const brands = job.brands.length ? job.brands : (job.brand ? [{ id: job.brand.id, label: job.brand.label, file: job.program.file, lines: job.program.lines }] : [])
  const mainBrand = job.program.brand || (job.brand ? job.brand.id : '')
  const [selected, setSelected] = useState(mainBrand)
  useEffect(() => { setSelected(mainBrand) }, [job, mainBrand])
  const program = job.program
  const lines = useMemo(() => {
    if (!program.text) return []
    return program.text.replace(/\r\n/g, '\n').split('\n')
  }, [program.text])
  const visible = lines.slice(0, PROGRAM_LINE_LIMIT)
  const info = brands.find((item) => item.id === selected) || { id: mainBrand, label: program.label || mainBrand, file: program.file, lines: program.lines }
  const foreign = selected !== mainBrand
  if (!program.text) {
    return (
      <div className="fcnc-content">
        <Panel title="主程序" meta="未内联">
          <Empty icon="file" title="没有程序正文" description="作业 JSON 未附带主程序文本；可从报告目录 programs/ 下查看对应品牌程序。" />
        </Panel>
      </div>
    )
  }
  return (
    <div className="fcnc-content">
      <div className="fcnc-toolbar">
        <span className="fcnc-toolbar-title"><Icon name="file" size={12} />主程序</span>
        {brands.length > 1 ? (
          <label className="fcnc-field">
            <span className="fcnc-field-label">品牌</span>
            <select className="fcnc-select" value={selected} onChange={(event) => setSelected(event.target.value)} aria-label="程序品牌">
              {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.label || brand.id}</option>)}
            </select>
          </label>
        ) : <span className="fcnc-toolbar-meta">{job.brand ? job.brand.label : 'ISO'}</span>}
        <span className="fcnc-toolbar-meta is-mono">{info.file || program.file || '—'}</span>
        <span className="fcnc-toolbar-meta">{info.lines || lines.length} 行</span>
      </div>
      {foreign ? (
        <div className="fcnc-hint">
          该品牌程序保存在报告目录的 <code>{info.file || 'programs/'}</code>；预览只内联主品牌程序文本，可用同目录文件核对。
        </div>
      ) : null}
      <Panel title="程序文本" meta={lines.length + ' 行 · ' + (job.brand ? job.brand.family.toUpperCase() : 'ISO')}>
        <div className="fcnc-code" role="region" aria-label="主程序文本">
          {visible.map((line, index) => (
            <div className="fcnc-code-row" key={index}>
              <span className="fcnc-code-num">{index + 1}</span>
              <code className="fcnc-code-text">{highlightProgramLine(line)}</code>
            </div>
          ))}
        </div>
        {lines.length > PROGRAM_LINE_LIMIT ? <p className="fcnc-panel-note">程序较长，只展示前 {PROGRAM_LINE_LIMIT} 行；完整文本见报告目录下的程序文件。</p> : null}
      </Panel>
    </div>
  )
}

function ChecksTab({ job }) {
  const inspection = job.inspection
  const items = inspection.items
  const counts = {
    error: items.filter((item) => item.severity === 'error').length,
    warning: items.filter((item) => item.severity === 'warning').length,
    info: items.filter((item) => item.severity === 'info').length,
  }
  return (
    <div className="fcnc-content">
      <div className="fcnc-statbar">
        <div className={'fcnc-stat is-error' + (counts.error ? ' is-on' : '')}><span>错误</span><strong>{inspection.errors || counts.error}</strong></div>
        <div className={'fcnc-stat is-warn' + (counts.warning ? ' is-on' : '')}><span>警告</span><strong>{inspection.warnings || counts.warning}</strong></div>
        <div className="fcnc-stat"><span>提示</span><strong>{counts.info}</strong></div>
        <div className="fcnc-stat"><span>产物</span><strong>{job.artifacts.length}</strong></div>
      </div>
      <Panel title="程序检查" meta={items.length ? counts.error + ' 错误 · ' + counts.warning + ' 警告' : '未发现问题'}>
        {items.length ? (
          <div className="fcnc-diagnostic-list">
            {items.map((item, index) => (
              <div className={'fcnc-diagnostic is-' + item.severity} key={index}>
                <span className="fcnc-diagnostic-icon"><Icon name={item.severity === 'error' ? 'alert' : item.severity === 'warning' ? 'warning' : 'info'} size={11} /></span>
                <div className="fcnc-diagnostic-main">
                  <div className="fcnc-diagnostic-line">
                    <span className="fcnc-diagnostic-sev">{SEVERITY_LABELS[item.severity] || item.severity}</span>
                    {item.code ? <span className="fcnc-diagnostic-code">{item.code}</span> : null}
                    {item.line !== null && item.line !== undefined ? <span className="fcnc-diagnostic-lineno">L{item.line}</span> : null}
                  </div>
                  <div className="fcnc-diagnostic-msg">{item.message || '—'}</div>
                </div>
              </div>
            ))}
          </div>
        ) : <Empty icon="check" title="未发现程序问题" description="程序结构、主轴与进给、刀路范围等静态检查通过。" />}
      </Panel>
      {job.warnings.length || job.limits.length ? (
        <Panel title="报告提醒" meta={(job.warnings.length + job.limits.length) + ' 条'}>
          <ul className="fcnc-list">
            {job.warnings.map((item, index) => <li key={'warn-' + index}>{item}</li>)}
            {job.limits.map((item, index) => <li key={'limit-' + index} className="is-info">{item}</li>)}
          </ul>
        </Panel>
      ) : null}
      <Panel title="产物清单" meta={job.artifacts.length + ' 项'}>
        {job.artifacts.length ? (
          <div className="fcnc-artifact-list">
            {job.artifacts.map((artifact) => (
              <div className="fcnc-artifact" key={artifact.key}>
                <span className="fcnc-artifact-icon"><Icon name="file" size={12} /></span>
                <span className="fcnc-artifact-name">{ARTIFACT_LABELS[artifact.key] || artifact.key}</span>
                <code className="fcnc-artifact-path">{artifact.path}</code>
                <span className="fcnc-artifact-full" title={artifactFullPath(job, artifact.path)}>{artifactFullPath(job, artifact.path)}</span>
              </div>
            ))}
          </div>
        ) : <Empty icon="stack" title="没有产物记录" description="作业 JSON 未列出报告产物；重新生成报告时会写入 artifacts 清单。" />}
      </Panel>
    </div>
  )
}

function InfoTab({ job }) {
  const stock = job.stock
  const compare = job.compare
  const isTurning = job.process === 'turning'
  const stockText = isTurning && stock.turning
    ? 'Ø' + formatNumber(stock.turning.radius * 2, 1) + ' × ' + formatNumber(stock.turning.length, 1) + ' mm'
    : formatNumber(stock.x, 0) + ' × ' + formatNumber(stock.y, 0) + ' × ' + formatNumber(stock.z, 1) + ' mm'
  const heroSub = isTurning ? '回转体车削加工报告' : '三轴钻铣加工报告'
  const facts = [
    { label: '作业来源', value: SOURCE_LABELS[job.source.kind] || '报告作业' },
    { label: '来源文件', value: job.source.drawing ? baseName(job.source.drawing) : '—' },
    { label: '主程序品牌', value: job.brand ? job.brand.label : '—' },
    { label: '毛坯', value: stockText },
    { label: '工件坐标', value: job.setup.workOffset + ' · ' + job.setup.datum },
    { label: '生成时间', value: formatTimestamp(job.generatedAt) },
    { label: '对比方式', value: compare.available ? compare.mode : '无图纸参考' },
    { label: '报告目录', value: reportDir(job) + '/' },
  ]
  return (
    <div className="fcnc-content">
      <div className="fcnc-info-hero">
        <span className="fcnc-info-hero-icon"><Icon name="cpu" size={15} /></span>
        <div className="fcnc-info-hero-main">
          <div className="fcnc-info-hero-title">{job.name}</div>
          <div className="fcnc-info-hero-sub">{job.brand ? job.brand.label + ' · ' : ''}{heroSub} · {formatTimestamp(job.generatedAt)}</div>
        </div>
      </div>
      <div className="fcnc-info-grid">
        {facts.map((fact) => <InfoCell key={fact.label} label={fact.label} value={fact.value} mono={fact.label === '来源文件' || fact.label === '报告目录'} />)}
      </div>
      <section className="fcnc-info-section">
        <div className="fcnc-info-section-title">对比口径</div>
        {isTurning ? (
          <p className="fcnc-info-p">
            车削回转体以 (r,z) 轮廓扫掠成实体网格，3D 视图直接呈现加工后外形；本版不重建目标轮廓、不做体素级偏差对比，尺寸核对以图纸标注为准。
          </p>
        ) : (
          <p className="fcnc-info-p">
            以作业 JSON 内联的目标高度场为基准，对比结果高度场：2D 图纸按外轮廓、内轮廓、型腔与孔位重建目标；3D 目标直接使用目标网格。
            偏差只统计目标域内有效格，容差 {formatMm(compare.tolerance, 2)}；孔位直径与位置由结果网格反测，存在网格量化误差。
          </p>
        )}
      </section>
      <section className="fcnc-info-section">
        <div className="fcnc-info-section-title">渲染与读数口径</div>
        <ul className="fcnc-list">
          {isTurning ? (
            <li>3D 视图把 (r,z) 轴对称轮廓按角度扫掠为回转体；毛坯线框显示原始棒料，主轴参考线用于核对装夹方向。</li>
          ) : (
            <li>2D 对比按图纸点集绘制虚线目标轮廓与真圆孔位；偏差色层用结果/目标高度场的像素级双线性采样，只在零件域内着色，成型边界经 Chaikin 平滑。</li>
          )}
          {isTurning ? (
            <li>本版车削通道不生成刀路播放，工序顺序见报告页；热处理等后道不在几何仿真范围内。</li>
          ) : (
            <li>3D 成品视图用图纸外轮廓多边形裁剪结果面并生成光滑侧壁，外缘与图纸一致；孔与型腔侧壁仍是 Z 向高度场近似，网格阶梯不体现在外轮廓上。</li>
          )}
          {!isTurning ? <li>2D 支持滚轮缩放、拖拽平移、双击复位，缩放后重新采样；断屑/表面粗糙度不参与几何对比。</li> : null}
        </ul>
      </section>
      <section className="fcnc-info-section">
        <div className="fcnc-info-section-title">边界与假设</div>
        <ul className="fcnc-list is-info">
          {job.limits.map((item, index) => <li key={'limit-' + index}>{item}</li>)}
          {job.warnings.map((item, index) => <li key={'warn-' + index}>{item}</li>)}
          {!job.limits.length && !job.warnings.length ? <li>报告没有额外边界说明。</li> : null}
        </ul>
      </section>
      <section className="fcnc-info-section">
        <div className="fcnc-info-section-title">产物说明</div>
        <ul className="fcnc-list">
          {job.artifacts.length ? job.artifacts.map((artifact) => (
            <li key={artifact.key}>{ARTIFACT_LABELS[artifact.key] || artifact.key}：<code>{artifactFullPath(job, artifact.path)}</code></li>
          )) : <li>作业没有产物记录。</li>}
        </ul>
      </section>
      <section className="fcnc-info-section">
        <div className="fcnc-info-section-title">数据类型</div>
        <p className="fcnc-info-p">
          .cnc 是报告作业 JSON（schema cnc-report/2），预览只读取其中的刀路、网格与对比数据，不解析 G 代码、不连接机床；
          需要更新结果时让 Agent 重新运行 <code>cnc_program_generate</code> 或 <code>cnc_program_report</code>。
        </p>
      </section>
    </div>
  )
}

function ErrorShell({ layout, title, meta, children, rootRef }) {
  return (
    <div className="fcnc-root" ref={rootRef} data-layout={layout}>
      <div className="fcnc-head">
        <div className="fcnc-emblem"><Icon name="cpu" size={16} /></div>
        <div className="fcnc-head-main">
          <div className="fcnc-title-row"><h1 className="fcnc-name">{title}</h1></div>
          <div className="fcnc-meta">{meta}</div>
        </div>
      </div>
      <div className="fcnc-stage">
        <div className="fcnc-main">
          <div className="fcnc-content">{children}</div>
        </div>
      </div>
    </div>
  )
}


function CanvasTools({
  tab, section, onSection, measureMode, onToggleMeasure, onClearMeasure,
  measurement, compareVisible, tolerance, supportSection = true,
  machinedSurface = false, onToggleMachined = () => {}, supportMachined = true,
}) {
  const [expanded, setExpanded] = useState(false)
  const is3d = tab === '3d'
  const canSection = is3d && supportSection
  const hasMeasurement = Boolean(measurement)
  return (
    <div className={'fcnc-tools' + (expanded ? ' is-open' : '')} role="toolbar" aria-label={is3d ? '3D 视图工具' : '2D 视图工具'}>
      <div className="fcnc-tools-row">
        {canSection ? (
          <button
            type="button"
            className={'fcnc-tool' + (section.enabled ? ' is-active' : '')}
            onClick={() => { onSection({ ...section, enabled: !section.enabled }); setExpanded(!section.enabled) }}
            title="沿 X/Y/Z 剖切零件"
          >
            <Icon name="layers" size={12} /><span>剖切</span>
          </button>
        ) : null}
        <button
          type="button"
          className={'fcnc-tool' + (measureMode ? ' is-active' : '')}
          onClick={onToggleMeasure}
          title="点击两点测量距离（mm）"
        >
          <Icon name="ruler" size={12} /><span>测量</span>
        </button>
        {is3d && supportMachined ? (
          <button
            type="button"
            className={'fcnc-tool' + (machinedSurface ? ' is-active' : '')}
            onClick={onToggleMachined}
            title={machinedSurface ? '当前按仿真结果高度显示真实成型面；点击切回名义实体 + 全量残料' : '当前显示名义实体 + 全量残料；点击切换到真实成型面'}
            aria-pressed={machinedSurface}
          >
            <Icon name="top" size={12} /><span>真实面</span>
          </button>
        ) : null}
        {hasMeasurement ? (
          <button type="button" className="fcnc-tool" onClick={onClearMeasure} title="清除测量">
            <Icon name="close" size={12} /><span>清除</span>
          </button>
        ) : null}
        {canSection ? (
          <button
            type="button"
            className={'fcnc-tool' + (expanded ? ' is-active' : '')}
            onClick={() => setExpanded((value) => !value)}
            title="剖切参数"
            aria-expanded={expanded}
          >
            <Icon name="gauge" size={12} />
          </button>
        ) : null}
      </div>
      {hasMeasurement ? (
        <div className="fcnc-tools-readout">
          <strong>{formatNumber(measurement.distance, 2)} mm</strong>
          <span>ΔX {formatNumber(measurement.dx, 2)} · ΔY {formatNumber(measurement.dy, 2)}{is3d ? ' · ΔZ ' + formatNumber(measurement.dz, 2) : ''}</span>
        </div>
      ) : null}
      {canSection && expanded ? (
        <div className="fcnc-tools-panel">
          <div className="fcnc-tools-axes" role="group" aria-label="剖切轴">
            {['x', 'y', 'z'].map((axis) => (
              <button
                key={axis}
                type="button"
                className={'fcnc-tools-axis' + (section.axis === axis ? ' is-active' : '')}
                onClick={() => onSection({ ...section, axis, enabled: true })}
              >
                {axis.toUpperCase()}
              </button>
            ))}
          </div>
          <label className="fcnc-tools-slider">
            <span>位置</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={section.position}
              onChange={(event) => onSection({ ...section, position: Number(event.target.value), enabled: true })}
            />
            <span className="tabular">{Math.round(section.position * 100)}%</span>
          </label>
          <div className="fcnc-tools-note">剖切只切零件与毛坯，刀路保持可见；封盖由实体模板生成。</div>
        </div>
      ) : null}
      {compareVisible ? (
        <div className="fcnc-tools-legend" aria-label="偏差图例">
          <span><i style={{ background: '#df9a3c' }} />残料 &gt; {formatNumber(tolerance, 2)} mm</span>
          <span><i style={{ background: '#cf574a' }} />过切 &gt; {formatNumber(tolerance, 2)} mm</span>
        </div>
      ) : null}
    </div>
  )
}

export function CncPreview({ document: doc, context }) {
  const content = typeof doc?.content === 'string' ? doc.content : ''
  const path = doc?.path || ''
  const rootRef = useRef(null)
  const mainRef = useRef(null)
  const width = useElementWidth(rootRef)
  const layout = width >= WIDE_BREAKPOINT ? 'wide' : width > 0 && width < COMPACT_BREAKPOINT ? 'compact' : 'regular'
  const [attempt, setAttempt] = useState(0)
  const parsed = useMemo(() => {
    try {
      return { job: decodeReport(content) }
    } catch (error) {
      return { error: error instanceof ReportError ? error : new ReportError(error instanceof Error ? error.message : String(error)) }
    }
  }, [content, attempt])
  const job = parsed.job || null
  const [dark, setDark] = useState(() => readDarkTheme())
  const [tab, setTab] = useState('3d')
  const [preset, setPreset] = useState('iso')
  const [pathsVisible, setPathsVisible] = useState(true)
  const [compareVisible, setCompareVisible] = useState(false)
  const [targetVisible, setTargetVisible] = useState(true)
  const [finalView, setFinalView] = useState(true)
  const [fixtureVisible, setFixtureVisible] = useState(true)
  const [progress, setProgress] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [activeOp, setActiveOp] = useState(null)
  const [zoomPercent, setZoomPercent] = useState(100)
  const [ready, setReady] = useState(false)
  const [viewerError, setViewerError] = useState('')
  const [section, setSection] = useState({ enabled: false, axis: 'x', position: 0.5 })
  const [measure3dMode, setMeasure3dMode] = useState(false)
  const [measure2dMode, setMeasure2dMode] = useState(false)
  const [measure3d, setMeasure3d] = useState(null)
  const [measure2d, setMeasure2d] = useState(null)
  // A2：默认真实成型面；工具条可切回名义实体 + 全量残料复核。
  const [machinedSurface, setMachinedSurface] = useState(true)
  const stage3dRef = useRef(null)
  const stage2dRef = useRef(null)
  const canvas2dRef = useRef(null)
  const viewer3dRef = useRef(null)
  const viewer2dRef = useRef(null)
  const playFromRef = useRef(0)
  const progressRef = useRef(1)
  const tabRef = useRef('3d')
  // 播放时直接推给渲染器，React 只以约 10Hz 刷新数字/滑杆，避免整页每帧重渲染拖慢动画。
  const applyProgress = useCallback((value) => {
    const next = Math.min(1, Math.max(0, value))
    progressRef.current = next
    viewer3dRef.current?.setProgress(next)
    if (tabRef.current === '2d') viewer2dRef.current?.setProgress(next)
  }, [])
  const reduceMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])
  const viewerPalette = dark ? VIEWER_DARK : VIEWER_LIGHT
  const compareAvailable = Boolean(job && job.compare && job.compare.available)
  const compareByDefault = Boolean(job && job.compare && job.compare.available && job.compare.verdict !== 'pass')
  const hasToolpath = Boolean(job && job.segments.length)
  const duration = job ? Math.max(1, number(job.stats.durationSec, 60)) : 1

  useEffect(() => {
    if (!job) return
    setTab('3d')
    setPreset('iso')
    setPathsVisible(true)
    setCompareVisible(compareByDefault)
    setTargetVisible(Boolean(job.target))
    setFinalView(true)
    setProgress(1)
    setPlaying(false)
    setSpeed(1)
    setActiveOp(null)
    setZoomPercent(100)
    setReady(false)
    setViewerError('')
    setSection({ enabled: false, axis: 'x', position: 0.5 })
    setMeasure3dMode(false)
    setMeasure2dMode(false)
    setMeasure3d(null)
    setMeasure2d(null)
    setMachinedSurface(true)
  }, [job])

  useEffect(() => {
    const root = typeof document !== 'undefined' ? document.documentElement : null
    if (!root || typeof MutationObserver === 'undefined') return undefined
    const observer = new MutationObserver(() => setDark(readDarkTheme()))
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
    return () => observer.disconnect()
  }, [])

  // 3D 场景：作业切换时重建；主题 / 显示开关通过 setter 增量更新。
  useEffect(() => {
    const container = stage3dRef.current
    if (!job || !container) return undefined
    let viewer = null
    setReady(false)
    setViewerError('')
    try {
      viewer = new CncViewer3D(container, job, viewerPalette, { reduceMotion, onMeasure: setMeasure3d })
      viewer3dRef.current = viewer
      viewer.setCompareMode(compareByDefault)
      viewer.setProgress(1)
      setReady(true)
    } catch (error) {
      setViewerError(error instanceof Error ? error.message : String(error))
      setReady(true)
    }
    return () => {
      viewer3dRef.current = null
      if (viewer) viewer.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job, attempt])

  // 2D 画布：作业切换时重建；车削回转体没有高度场，跳过 2D 对比视图。
  useEffect(() => {
    const canvas = canvas2dRef.current
    if (!job || !canvas || job.process === 'turning') return undefined
    let viewer = null
    try {
      viewer = new CncViewer2D(canvas, job, viewerPalette, {
        showToolpath: true,
        showTarget: Boolean(job.target),
        showCompare: compareByDefault,
        onViewChange: (view) => setZoomPercent(view.percent),
        onMeasure: setMeasure2d,
      })
      viewer2dRef.current = viewer
    } catch (error) {
      setViewerError(error instanceof Error ? error.message : String(error))
    }
    return () => {
      viewer2dRef.current = null
      if (viewer) viewer.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job, attempt])

  useEffect(() => { viewer3dRef.current?.setTheme(viewerPalette) }, [viewerPalette])
  useEffect(() => { viewer2dRef.current?.setTheme(viewerPalette) }, [viewerPalette])
  useEffect(() => { viewer3dRef.current?.setPathsVisible(pathsVisible) }, [pathsVisible])
  useEffect(() => { viewer3dRef.current?.setTargetVisible(targetVisible) }, [targetVisible])
  useEffect(() => { viewer3dRef.current?.setFixtureVisible(fixtureVisible) }, [fixtureVisible])
  useEffect(() => { viewer3dRef.current?.setCompareMode(compareVisible) }, [compareVisible])
  useEffect(() => { viewer3dRef.current?.setFinalView(finalView) }, [finalView])
  useEffect(() => { tabRef.current = tab }, [tab])
  useEffect(() => {
    progressRef.current = progress
    if (!playing) viewer3dRef.current?.setProgress(progress)
  }, [progress, playing])
  useEffect(() => {
    if (tab !== '2d' || playing) return
    viewer2dRef.current?.setProgress(progress)
  }, [tab, progress, playing])
  useEffect(() => { viewer3dRef.current?.setActiveOp(activeOp) }, [activeOp])
  useEffect(() => {
    viewer2dRef.current?.setOptions({ showToolpath: pathsVisible, showTarget: targetVisible, showCompare: compareVisible })
  }, [pathsVisible, targetVisible, compareVisible])
  useEffect(() => { viewer2dRef.current?.setActiveOp(activeOp) }, [activeOp])
  useEffect(() => { viewer3dRef.current?.setSection(section) }, [section])
  useEffect(() => { viewer3dRef.current?.setMachinedSurface(machinedSurface) }, [machinedSurface])
  useEffect(() => {
    viewer3dRef.current?.setMeasureMode(measure3dMode)
    if (!measure3dMode) viewer3dRef.current?.clearMeasure()
  }, [measure3dMode])
  useEffect(() => {
    viewer2dRef.current?.setMeasureMode(measure2dMode)
    if (!measure2dMode) viewer2dRef.current?.clearMeasure()
  }, [measure2dMode])
  useEffect(() => {
    if (tab === '3d' && preset) viewer3dRef.current?.setView(preset)
    if (tab === '2d') {
      viewer2dRef.current?.resize()
      viewer2dRef.current?.setProgress(progressRef.current)
    }
  }, [tab, preset])
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0
  }, [tab])

  // 播放：按刀路累计长度推进；渲染器每帧直接更新，React 状态约 10Hz 驱动读数。
  useEffect(() => {
    if (!playing || !job) return undefined
    const startedAt = performance.now()
    const start = playFromRef.current
    let raf = 0
    let lastUi = 0
    const tick = (now) => {
      const value = Math.min(1, start + ((now - startedAt) / 1000 / duration) * speed)
      applyProgress(value)
      if (now - lastUi >= 90 || value >= 1) {
        lastUi = now
        setProgress(value)
      }
      if (value >= 1) {
        setPlaying(false)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, job, speed, duration, applyProgress])

  const seek = useCallback((value) => {
    const next = Math.min(1, Math.max(0, value))
    setPlaying(false)
    applyProgress(next)
    setProgress(next)
  }, [applyProgress])

  const togglePlay = useCallback(() => {
    if (!job || !hasToolpath) return
    if (playing) {
      setPlaying(false)
      return
    }
    const start = progress >= 0.999 ? 0 : progress
    playFromRef.current = start
    applyProgress(start)
    setActiveOp(null)
    setProgress(start)
    setPlaying(true)
  }, [job, hasToolpath, playing, progress, applyProgress])

  const resetPlay = useCallback(() => {
    setPlaying(false)
    applyProgress(0)
    setProgress(0)
    setActiveOp(null)
  }, [applyProgress])

  const currentOp = useMemo(() => {
    if (!job || !job.ops.length) return null
    if (progress >= 1) return job.ops[job.ops.length - 1]
    let last = job.ops[0]
    for (const op of job.ops) {
      if (op.startFraction > progress + 1e-6) break
      last = op
      if (progress <= op.endFraction + 1e-6) return op
    }
    return last
  }, [job, progress])

  const seekOp = useCallback((op) => {
    if (!op) return
    setPlaying(false)
    setActiveOp(op.order)
    setProgress(Math.min(1, Math.max(0.0001, op.startFraction)))
    setTab((current) => (current === 'report' || current === 'checks' || current === 'info' ? '3d' : current))
  }, [])

  const stepOp = useCallback((direction) => {
    if (!job || !job.ops.length) return
    const index = currentOp ? job.ops.findIndex((op) => op.order === currentOp.order) : 0
    const next = job.ops[Math.min(job.ops.length - 1, Math.max(0, index + direction))]
    seekOp(next)
  }, [job, currentOp, seekOp])

  const cyclePreset = useCallback((id) => {
    setPreset(id)
  }, [])

  useEffect(() => {
    if (!job) return undefined
    const onKey = (event) => {
      if (isTypingTarget(event.target)) return
      if (event.code === 'Space') {
        event.preventDefault()
        togglePlay()
        return
      }
      if (event.key === 'Escape') {
        if (measure3dMode || measure2dMode) {
          event.preventDefault()
          setMeasure3dMode(false)
          setMeasure2dMode(false)
          viewer3dRef.current?.clearMeasure()
          viewer2dRef.current?.clearMeasure()
        }
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setPlaying(false)
        setProgress((value) => Math.max(0, value - 0.02))
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setPlaying(false)
        setProgress((value) => Math.min(1, value + 0.02))
      } else if (event.key === 'Home') {
        event.preventDefault()
        seek(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        seek(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [job, togglePlay, seek, measure3dMode, measure2dMode])

  if (parsed.error) {
    return (
      <ErrorShell layout={layout} title="CNC 加工报告" meta="报告无法解析" rootRef={rootRef}>
        <div className="fcnc-error" role="alert">
          <div className="fcnc-error-title"><Icon name="alert" size={14} /><span>报告无法打开</span></div>
          <div className="fcnc-hint">{parsed.error.message}</div>
          {parsed.error.hint ? <div className="fcnc-hint">{parsed.error.hint}</div> : null}
          <div className="fcnc-hint">文件：<code>{shortPath(path, '未知路径')}</code></div>
          <div className="fcnc-error-actions">
            <button type="button" className="fcnc-btn is-primary" onClick={() => setAttempt((value) => value + 1)}><Icon name="refresh" size={12} />重新读取</button>
          </div>
        </div>
      </ErrorShell>
    )
  }

  if (!job) return null

  if (job.gridStats.validCells === 0 && job.process !== 'turning') {
    return (
      <ErrorShell layout={layout} title={job.name} meta="结果网格为空" rootRef={rootRef}>
        <div className="fcnc-error" role="alert">
          <div className="fcnc-error-title"><Icon name="info" size={14} /><span>结果网格为空</span></div>
          <div className="fcnc-hint">作业 JSON 的 result.field 没有有效高度数据，无法显示成型结果。</div>
          <div className="fcnc-hint">请重新运行仿真生成报告；若持续出现，请检查仿真网格分辨率与刀具参数。</div>
          <div className="fcnc-error-actions">
            <button type="button" className="fcnc-btn is-primary" onClick={() => setAttempt((value) => value + 1)}><Icon name="refresh" size={12} />重新读取</button>
          </div>
        </div>
      </ErrorShell>
    )
  }

  const warnCount = number(job.inspection.errors) + number(job.inspection.warnings)
  const showStrip = tab === '3d' || tab === '2d'
  const canvasTab = showStrip
  const contentTab = !canvasTab

  return (
    <div className="fcnc-root" ref={rootRef} data-layout={layout}>
      <Head job={job} />
      <Deck
        job={job}
        playing={playing}
        progress={progress}
        speed={speed}
        preset={preset}
        pathsVisible={pathsVisible}
        compareVisible={compareVisible}
        targetVisible={targetVisible}
        finalView={finalView}
        fixtureVisible={fixtureVisible}
        tab={tab}
        onPlay={togglePlay}
        onPrevOp={() => stepOp(-1)}
        onNextOp={() => stepOp(1)}
        onReset={resetPlay}
        onPreset={cyclePreset}
        onTogglePaths={() => setPathsVisible((value) => !value)}
        onToggleCompare={() => setCompareVisible((value) => !value)}
        onToggleTarget={() => setTargetVisible((value) => !value)}
        onToggleFinal={() => setFinalView((value) => !value)}
        onToggleFixture={() => setFixtureVisible((value) => !value)}
        onOpenReport={() => setTab('report')}
        zoomPercent={zoomPercent}
        onZoomIn={() => (tab === '3d' ? viewer3dRef.current?.zoomBy(1.4) : viewer2dRef.current?.zoomBy(1.6))}
        onZoomOut={() => (tab === '3d' ? viewer3dRef.current?.zoomBy(1 / 1.4) : viewer2dRef.current?.zoomBy(1 / 1.6))}
        onZoomReset={() => (tab === '3d' ? viewer3dRef.current?.resetView() : viewer2dRef.current?.resetView())}
      />
      <Tabs active={tab} onChange={setTab} warnCount={warnCount} process={job.process} />
      {showStrip && job.process !== 'turning' ? <ProgressStrip job={job} progress={progress} speed={speed} onSeek={seek} onSpeed={setSpeed} /> : null}
      <div className="fcnc-stage">
        <div className="fcnc-workspace">
          <div className={'fcnc-main' + (canvasTab ? ' is-canvas' : '')} ref={mainRef}>
            <div className={'fcnc-view is-3d' + (tab === '3d' ? '' : ' is-hidden')} ref={stage3dRef}>
              {!ready ? (
                <div className="fcnc-canvas-loading" role="status">
                  <span className="fcnc-spinner" />
                  <span>正在构建 3D 结果视图…</span>
                </div>
              ) : null}
              <CanvasTools
                tab="3d"
                supportSection={job.process !== 'turning'}
                section={section}
                onSection={setSection}
                measureMode={measure3dMode}
                onToggleMeasure={() => {
                  setMeasure3dMode((value) => !value)
                  setMeasure2dMode(false)
                  viewer2dRef.current?.clearMeasure()
                  viewer3dRef.current?.clearMeasure()
                }}
                onClearMeasure={() => { viewer3dRef.current?.clearMeasure(); setMeasure3d(null) }}
                measurement={measure3d}
                compareVisible={compareVisible}
                tolerance={job.compare.tolerance}
                machinedSurface={machinedSurface}
                onToggleMachined={() => setMachinedSurface((value) => !value)}
                supportMachined={job.process !== 'turning'}
              />
            </div>
            <div className={'fcnc-view is-2d' + (tab === '2d' ? '' : ' is-hidden')} ref={stage2dRef}>
              <canvas ref={canvas2dRef} className="fcnc-canvas2d" aria-label="2D 俯视对比图" />
              <CanvasTools
                tab="2d"
                supportSection={false}
                section={section}
                onSection={setSection}
                measureMode={measure2dMode}
                onToggleMeasure={() => {
                  setMeasure2dMode((value) => !value)
                  setMeasure3dMode(false)
                  viewer3dRef.current?.clearMeasure()
                  viewer2dRef.current?.clearMeasure()
                }}
                onClearMeasure={() => { viewer2dRef.current?.clearMeasure(); setMeasure2d(null) }}
                measurement={measure2d}
                compareVisible={false}
                tolerance={job.compare.tolerance}
              />
            </div>
            {tab === '3d' && viewerError ? (
              <div className="fcnc-canvas-error">
                <div className="fcnc-error" role="alert">
                  <div className="fcnc-error-title"><Icon name="alert" size={14} /><span>3D 视图不可用</span></div>
                  <div className="fcnc-hint">{viewerError}</div>
                  <div className="fcnc-hint">可以切换到「2D 对比」继续查看成型结果与刀路。</div>
                  <div className="fcnc-error-actions">
                    <button type="button" className="fcnc-btn is-primary" onClick={() => setTab('2d')}>查看 2D 对比</button>
                    <button type="button" className="fcnc-btn" onClick={() => setAttempt((value) => value + 1)}>重试</button>
                  </div>
                </div>
              </div>
            ) : null}
            {tab === 'report' ? <ReportTab job={job} /> : null}
            {tab === 'program' ? <ProgramTab job={job} /> : null}
            {tab === 'checks' ? <ChecksTab job={job} /> : null}
            {tab === 'info' ? <InfoTab job={job} /> : null}
          </div>
          {layout === 'wide' ? <SidePanel job={job} activeOp={activeOp} onSelectOp={seekOp} /> : null}
        </div>
      </div>
    </div>
  )
}

export default CncPreview
