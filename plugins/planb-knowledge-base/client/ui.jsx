import React from 'react'
import { Markdown } from './markdown.jsx'

const PATHS = {
  database: ['M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3Z', 'M3 6v6c0 1.66 4.03 3 9 3s9-1.34 9-3V6', 'M3 12v6c0 1.66 4.03 3 9 3s9-1.34 9-3v-6'],
  plus: ['M12 5v14', 'M5 12h14'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'M20 20l-3.6-3.6'],
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z'],
  file: ['M6 3h7l5 5v13H6V3Z', 'M13 3v5h5'],
  drawing: ['M3 5h18v14H3V5Z', 'M7 15l3.2-4 2.4 3 2-2.4L19 15', 'M7 8h3'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  chevronRight: ['M9 5l7 7-7 7'],
  chevronLeft: ['M15 5l-7 7 7 7'],
  chevronUp: ['M6 15l6-6 6 6'],
  chevronDown: ['M6 9l6 6 6-6'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
  more: ['M6 12h.01', 'M12 12h.01', 'M18 12h.01'],
  send: ['M4 12l16-8-6 8 6 8-16-8Z'],
  arrowUp: ['M12 19V5', 'M5.5 11.5 12 5l6.5 6.5'],
  refresh: ['M20 11a8 8 0 1 0-2.6 6', 'M20 5v6h-6'],
  play: ['M8 6.2v11.6L18.4 12 8 6.2Z'],
  rotate: ['M4.5 12a7.5 7.5 0 0 1 12.8-5.3', 'M17.3 3.2v3.9h-3.9', 'M19.5 12a7.5 7.5 0 0 1-12.8 5.3', 'M6.7 20.8v-3.9h3.9'],
  check: ['M4 12.5l5 5L20 6.5'],
  sparkle: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z', 'M18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'],
  layers: ['M12 3l9 5-9 5-9-5 9-5Z', 'M3 13l9 5 9-5'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5.5l3.5 2'],
  settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a1.7 1.7 0 0 0-1.6-1H1.3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 3 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 3a1.7 1.7 0 0 0 1-1.6V1.3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 15 3a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 9v.1a1.7 1.7 0 0 0 1.6 1h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1Z'],
  alert: ['M12 4l9 16H3l9-16Z', 'M12 10v4', 'M12 17h.01'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 11v5', 'M12 8h.01'],
  box: ['M3 8l9-5 9 5v8l-9 5-9-5V8Z', 'M3 8l9 5 9-5', 'M12 13v8'],
  eye: ['M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  pencil: ['M4 20h4.2L20 8.2 15.8 4 4 15.8V20Z', 'M14.6 5.2l4.2 4.2'],
  external: ['M14 4h6v6', 'M20 4l-9.5 9.5', 'M19 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4.5'],
  folderPlus: ['M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z', 'M12 11v6', 'M9 14h6'],
  image: ['M3.5 5.5h17v13h-17Z', 'M8.6 11a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z', 'M4.5 17l4.6-4.6 3.4 3 3-2.6 3.9 4.2'],
  network: ['M12 3.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z', 'M5 15.9a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z', 'M19 15.9a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z', 'M10.8 7.7 6.2 14.4', 'M13.2 7.7l4.6 6.7', 'M7.3 18.2h9.4'],
}

export function Icon({ name, size = 16, stroke = 1.8, className = '' }) {
  const paths = PATHS[name] || PATHS.file
  return (
    <svg
      className={'fkb-icon ' + className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d, index) => <path key={index} d={d} />)}
    </svg>
  )
}

/**
 * 尺寸严格对齐宿主 components/ui/Button.tsx：
 * xs 24 / sm 28 / md 32 / lg 36，图标 16（xs 14），strokeWidth 1.8，默认 md。
 */
const BTN_SIZE = {
  xs: { cls: ' fkb-btn-xs', icon: 14 },
  sm: { cls: ' fkb-btn-sm', icon: 16 },
  md: { cls: '', icon: 16 },
  lg: { cls: ' fkb-btn-lg', icon: 16 },
}

export function Button({ children, variant = 'secondary', size = 'md', icon, onClick, disabled, type = 'button', title, ariaLabel }) {
  const spec = BTN_SIZE[size] || BTN_SIZE.md
  return (
    <button type={type} className={'fkb-btn fkb-btn-' + variant + spec.cls} onClick={onClick} disabled={disabled} title={title} aria-label={ariaLabel || undefined}>
      {icon ? <Icon name={icon} size={spec.icon} /> : null}
      {children ? <span>{children}</span> : null}
    </button>
  )
}

const ICON_BTN_SIZE = { xs: ' fkb-iconbtn-xs', sm: '', md: ' fkb-iconbtn-md' }

export function IconButton({ icon, title, onClick, onPointerDown, tone = 'default', size = 'sm', disabled }) {
  return (
    <button
      type="button"
      className={'fkb-iconbtn' + (ICON_BTN_SIZE[size] || '') + (tone === 'danger' ? ' fkb-iconbtn-danger' : '')}
      onClick={onClick}
      onPointerDown={onPointerDown}
      disabled={disabled}
      title={title}
      aria-label={title}
    >
      <Icon name={icon} size={size === 'xs' ? 14 : 16} />
    </button>
  )
}

export function Chip({ children, active, onClick, tone }) {
  return (
    <button type="button" className={'fkb-chip' + (active ? ' is-active' : '') + (tone ? ' fkb-chip-' + tone : '')} onClick={onClick}>
      <span>{children}</span>
    </button>
  )
}

export function Segmented({ value, options, onChange, size = 'sm' }) {
  return (
    <div className={'fkb-seg' + (size === 'md' ? ' is-md' : '')} role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={'fkb-seg-item' + (value === option.value ? ' is-active' : '')}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** 滑动调节：轨道填充比例用 --fkb-fill 传递，右侧跟随数值，避免把值塞进标题。 */
export function Range({ value, min = 0, max = 100, step = 1, onChange, suffix = '%', ariaLabel }) {
  const span = max - min
  const percent = span > 0 ? ((value - min) / span) * 100 : 0
  return (
    <span className="fkb-range-row">
      <input
        className="fkb-range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        style={{ '--fkb-fill': Math.max(0, Math.min(100, percent)) + '%' }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="fkb-range-val">{value}{suffix}</span>
    </span>
  )
}

/** 下拉：自绘箭头；原生箭头在 Windows/macOS 差异很大，是布局“错乱”的一个来源。 */
export function Select({ value, onChange, options, size = 'sm', selectClassName, ariaLabel }) {
  // 数值型选项（每页条数、阈值）回调给 number，字符串型（类型筛选）原样回调，
  // 避免 'ext:dxf' 这类值被 Number() 变成 NaN。
  const numeric = options.length > 0 && typeof options[0].value === 'number'
  return (
    <span className={'fkb-select' + (size === 'xs' ? ' is-xs' : size === 'sm' ? ' is-sm' : '')}>
      <select
        className={selectClassName}
        value={value}
        aria-label={ariaLabel}
        onChange={(event) => onChange(numeric ? Number(event.target.value) : event.target.value)}
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </span>
  )
}

/**
 * 必须是 div 而不是 label：字段里常放按钮/下拉组，label 会把点击转发给内部第一个控件
 * （目录浏览器的「上一级」就因此被连带触发）。
 */
export function Field({ label, hint, children, inline }) {
  return (
    <div className={'fkb-field' + (inline ? ' is-inline' : '')}>
      {label ? <span className="fkb-field-label">{label}</span> : null}
      <span className="fkb-field-control">{children}</span>
      {hint ? <span className="fkb-field-hint">{hint}</span> : null}
    </div>
  )
}

/** 宿主 Badge 形态：20px 高圆角胶囊、11.5px、可带状态点。 */
export function Tag({ children, tone = 'muted', dot }) {
  return (
    <span className={'fkb-tag fkb-tag-' + tone}>
      {dot ? <i className="fkb-tag-dot" /> : null}
      {children}
    </span>
  )
}

export function Empty({ icon = 'box', title, desc, action }) {
  return (
    <div className="fkb-empty">
      <span className="fkb-empty-icon"><Icon name={icon} size={20} /></span>
      <p className="fkb-empty-title">{title}</p>
      {desc ? <p className="fkb-empty-desc">{desc}</p> : null}
      {action}
    </div>
  )
}

export function Bar({ value, max = 100, tone = 'accent' }) {
  const percent = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0
  return (
    <span className="fkb-bar" role="progressbar" aria-valuenow={percent}>
      <i className={'fkb-bar-fill fkb-bar-' + tone} style={{ width: percent + '%' }} />
    </span>
  )
}

export function Drawer({ open, title, subtitle, subtitlePath, onClose, children, footer, width = 560 }) {
  if (!open) return null
  return (
    <div className="fkb-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="fkb-drawer" style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
        <header className="fkb-drawer-head">
          <div className="fkb-drawer-titles">
            <div className="fkb-drawer-title"><span>{title}</span></div>
            {subtitle ? <div className={'fkb-drawer-sub' + (subtitlePath ? ' is-path' : '')} title={subtitle}>{subtitle}</div> : null}
          </div>
          <IconButton icon="close" title="关闭" onClick={onClose} />
        </header>
        <div className="fkb-drawer-body">{children}</div>
        {footer ? <footer className="fkb-drawer-foot">{footer}</footer> : null}
      </aside>
    </div>
  )
}

export function Modal({ open, title, children, onClose, footer }) {
  if (!open) return null
  return (
    <div className="fkb-overlay fkb-overlay-center" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="fkb-modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="fkb-modal-head">
          <span>{title}</span>
          <IconButton icon="close" title="关闭" onClick={onClose} />
        </header>
        <div className="fkb-modal-body">{children}</div>
        {footer ? <footer className="fkb-modal-foot">{footer}</footer> : null}
      </div>
    </div>
  )
}

export function formatBytes(bytes) {
  const value = Number(bytes) || 0
  if (value < 1024) return value + ' B'
  if (value < 1024 * 1024) return (value / 1024).toFixed(value < 10240 ? 1 : 0) + ' KB'
  if (value < 1024 * 1024 * 1024) return (value / 1024 / 1024).toFixed(1) + ' MB'
  return (value / 1024 / 1024 / 1024).toFixed(2) + ' GB'
}

export function formatTime(value) {
  if (!value) return '未训练'
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const pad = (n) => String(n).padStart(2, '0')
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

export function fromNow(value) {
  if (!value) return '未训练'
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  const diff = Date.now() - date.getTime()
  if (Number.isNaN(diff)) return '—'
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 3600 * 1000) return Math.floor(diff / 60000) + ' 分钟前'
  if (diff < 24 * 3600 * 1000) return Math.floor(diff / 3600000) + ' 小时前'
  if (diff < 30 * 24 * 3600 * 1000) return Math.floor(diff / 86400000) + ' 天前'
  return formatTime(date)
}

export function extOf(name) {
  const parts = String(name).split('.')
  return parts.length > 1 ? parts.pop().toLowerCase() : ''
}

export function kindLabel(kind) {
  return kind === 'drawing' ? '图纸' : '文档'
}

export function shortPath(value, max = 44) {
  const text = String(value || '')
  if (text.length <= max) return text
  return '…' + text.slice(text.length - max + 1)
}

/** 把命中的检索词包成 <mark>，split 的捕获组保证奇数下标就是匹配项。 */
export function highlight(text, terms) {
  const value = String(text || '')
  const usable = (terms || []).filter((term) => term && term.length > 1).sort((a, b) => b.length - a.length)
  if (!usable.length) return value
  const escaped = usable.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const pattern = new RegExp('(' + escaped.join('|') + ')', 'gi')
  return value.split(pattern).map((part, index) => (index % 2 === 1 ? <mark key={index} className="fkb-hl">{part}</mark> : part))
}

/** 答案里的 [n] 变成引用角标。 */
export function renderAnswer(text) {
  const value = String(text || '')
  if (!value.trim()) return null
  return <Markdown text={value} className="fkb-answer-md" citeMarks />
}
