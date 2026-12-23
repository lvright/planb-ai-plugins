/**
 * ERP 工作台通用界面组件。
 *
 * 只提供工作台需要的紧凑组件，不复制宿主设计系统；所有样式在 styles.js 的 .erp- 前缀下，
 * 颜色全部来自宿主 token。页面优先组合这些组件，保持表格、表单和弹层的密度一致。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons.jsx'
import { DateInput } from './date-input.jsx'
import { rowMenuPositionOf } from './row-menu.js'
import { money, statusLabel, statusTone } from './format.js'

export function cn() {
  const out = []
  for (let index = 0; index < arguments.length; index += 1) {
    const value = arguments[index]
    if (!value) continue
    if (typeof value === 'string') out.push(value)
  }
  return out.join(' ')
}

export function Button(props) {
  const {
    variant = 'secondary', size = 'md', icon, iconSize = 16, children,
    className, onClick, disabled, type = 'button', title, busy, style,
  } = props || {}
  return (
    <button
      type={type}
      title={title}
      disabled={disabled || busy}
      style={style}
      onClick={onClick}
      className={cn('erp-btn', 'is-' + variant, size !== 'md' ? 'is-' + size : '', className)}
    >
      {busy ? <span className="erp-spinner" /> : icon ? <Icon name={icon} size={iconSize} /> : null}
      {children === undefined || children === null || children === '' ? null : <span>{children}</span>}
    </button>
  )
}

export function IconButton(props) {
  const { icon, label, onClick, size = 16, danger, disabled, className, title } = props || {}
  return (
    <button
      type="button"
      aria-label={label}
      title={title || label}
      disabled={disabled}
      onClick={onClick}
      className={cn('erp-icon-btn', danger ? 'is-danger' : '', className)}
    >
      <Icon name={icon} size={size} />
    </button>
  )
}

export function Input(props) {
  const { className, size, value, onChange, onKeyDown, placeholder, type = 'text', disabled, autoFocus, inputMode, min, max, step, name, ariaLabel } = props || {}
  // 全局日期输入改为年-月-日自定义控件，避免原生 date 按浏览器 locale 显示成 mm/dd/yyyy；值仍为 YYYY-MM-DD
  if (type === 'date') return <DateInput {...props} />
  return (
    <input
      className={cn('erp-input', size === 'sm' ? 'is-sm' : '', className)}
      type={type}
      name={name}
      value={value === undefined || value === null ? '' : value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      disabled={disabled}
      autoFocus={autoFocus}
      inputMode={inputMode}
      min={min}
      max={max}
      step={step}
      aria-label={ariaLabel || placeholder}
    />
  )
}

export function Textarea(props) {
  const { className, value, onChange, placeholder, rows = 3, disabled } = props || {}
  return (
    <textarea
      className={cn('erp-textarea', className)}
      value={value === undefined || value === null ? '' : value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      disabled={disabled}
    />
  )
}

export function Select(props) {
  const { value, onChange, options = [], placeholder, className, disabled, size, searchable, searchPlaceholder, ariaLabel } = props || {}
  const list = useMemo(() => (Array.isArray(options) ? options : []).map((option) => (
    typeof option === 'string' ? { value: option, label: option } : option
  )), [options])
  if (!searchable) {
    return (
      <select
        className={cn('erp-select', size === 'sm' ? 'is-sm' : '', className)}
        value={value === undefined || value === null ? '' : value}
        onChange={onChange}
        disabled={disabled}
        aria-label={ariaLabel}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {list.map((option, index) => (
          <option value={option.value} key={String(option.value) + '-' + index}>{option.label}</option>
        ))}
      </select>
    )
  }
  return <SearchableSelect {...props} list={list} />
}

/** 可搜索下拉：用于客户、供应商等长列表，按编码/名称过滤，保留原生 Select 的 onChange 事件形态。 */
export function SearchableSelect(props) {
  const { value, onChange, options = [], list, placeholder, className, disabled, size, searchPlaceholder, ariaLabel } = props || {}
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [popPos, setPopPos] = useState(null)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const inputRef = useRef(null)
  const items = Array.isArray(list) ? list : (Array.isArray(options) ? options : []).map((option) => (
    typeof option === 'string' ? { value: option, label: option } : option
  ))
  const current = items.find((item) => String(item.value) === String(value === undefined || value === null ? '' : value))
  const query = keyword.trim().toLowerCase()
  const filtered = query ? items.filter((item) => String(item.label || '').toLowerCase().includes(query)) : items
  useEffect(() => {
    if (!open) return undefined
    setKeyword('')
    const updatePosition = () => {
      const rect = triggerRef.current ? triggerRef.current.getBoundingClientRect() : null
      if (!rect) return
      const width = Math.max(rect.width, 230)
      const left = Math.max(8, Math.min(rect.left, (window.innerWidth || 1200) - width - 8))
      const top = Math.min(rect.bottom + 4, (window.innerHeight || 800) - 80)
      setPopPos({ left, top, width: Math.max(230, Math.min(width, 360)) })
    }
    updatePosition()
    const timer = setTimeout(() => { if (inputRef.current) inputRef.current.focus() }, 20)
    const onDown = (event) => { if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false) }
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    const onScroll = () => setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onScroll)
    window.addEventListener('scroll', onScroll, true)
    return () => { clearTimeout(timer); document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onScroll); window.removeEventListener('scroll', onScroll, true) }
  }, [open])
  const pick = (next) => {
    setOpen(false)
    if (onChange) onChange({ target: { value: next === undefined ? '' : next } })
  }
  if (disabled) {
    return <button type="button" className={cn('erp-select erp-search-select is-disabled', size === 'sm' ? 'is-sm' : '', className)} disabled aria-label={ariaLabel}>{current ? current.label : (placeholder || '请选择')}</button>
  }
  return (
    <div className={cn('erp-search-select-wrap', className)} ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        className={cn('erp-select erp-search-select', size === 'sm' ? 'is-sm' : '', open ? 'is-open' : '')}
        onClick={() => setOpen((next) => !next)}
        aria-label={ariaLabel}
        aria-expanded={open ? 'true' : 'false'}
      >
        <span className={current ? '' : 'erp-dim'}>{current ? current.label : (placeholder || '请选择')}</span>
        <Icon name="chevron-down" size={11} />
      </button>
      {open ? (
        <div className="erp-search-select-pop" role="listbox" style={popPos ? { left: popPos.left, top: popPos.top, width: popPos.width } : undefined}>
          <div className="erp-search-select-search">
            <Icon name="search" size={12} />
            <input
              ref={inputRef}
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && filtered.length) { event.preventDefault(); pick(filtered[0].value) }
              }}
              placeholder={searchPlaceholder || '输入编码或名称搜索…'}
              aria-label={searchPlaceholder || '搜索选项'}
            />
          </div>
          <div className="erp-search-select-options">
            {placeholder !== undefined ? (
              <button type="button" className={'erp-search-select-option' + (!current ? ' is-active' : '')} onClick={() => pick('')}>{placeholder}</button>
            ) : null}
            {filtered.length ? filtered.map((item) => (
              <button
                type="button"
                key={String(item.value)}
                className={'erp-search-select-option' + (current && String(current.value) === String(item.value) ? ' is-active' : '')}
                onClick={() => pick(item.value)}
                title={item.label}
              >
                {item.label}
              </button>
            )) : <div className="erp-search-select-empty">没有匹配项</div>}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function Checkbox(props) {
  const { checked, onChange, children, disabled, ariaLabel } = props || {}
  return (
    <label className="erp-check">
      <input type="checkbox" aria-label={ariaLabel || undefined} checked={Boolean(checked)} onChange={(event) => onChange && onChange(event.target.checked)} disabled={disabled} />
      {children ? <span>{children}</span> : null}
    </label>
  )
}

export function Switch(props) {
  const { checked, onChange, label, disabled } = props || {}
  return (
    <label className="erp-check" style={{ gap: 8 }}>
      <span
        role="switch"
        aria-checked={checked ? 'true' : 'false'}
        tabIndex={0}
        onClick={() => { if (!disabled && onChange) onChange(!checked) }}
        onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && onChange) { event.preventDefault(); onChange(!checked) } }}
        style={{
          width: 30, height: 17, borderRadius: 999, position: 'relative', cursor: disabled ? 'not-allowed' : 'pointer',
          background: checked ? 'var(--accent)' : 'var(--line-strong)', transition: 'background 140ms ease', display: 'inline-block',
        }}
      >
        <i style={{
          position: 'absolute', top: 2, left: checked ? 15 : 2, width: 13, height: 13, borderRadius: 999,
          background: '#fff', transition: 'left 140ms ease', boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        }} />
      </span>
      {label ? <span>{label}</span> : null}
    </label>
  )
}

export function Field(props) {
  const { label, required, hint, children, className, span } = props || {}
  return (
    <div className={cn('erp-field', span === 2 ? 'erp-span-2' : '', span === 3 ? 'erp-span-3' : '', className)}>
      {label ? <label className="erp-field-label">{label}{required ? <span className="erp-req">*</span> : null}</label> : null}
      {children}
      {hint ? <div className="erp-field-hint">{hint}</div> : null}
    </div>
  )
}

export function FormGrid(props) {
  const { columns = 2, children, className } = props || {}
  return <div className={cn('erp-form-grid', columns === 3 ? 'is-3' : columns === 1 ? 'is-1' : '', className)}>{children}</div>
}

export function SearchInput(props) {
  const { value, onChange, placeholder = '搜索', width } = props || {}
  return (
    <div className="erp-search-input" style={width ? { width } : undefined}>
      <Icon name="search" size={13} />
      <Input value={value} onChange={onChange} placeholder={placeholder} />
    </div>
  )
}

export function PageHeader(props) {
  const { title, subtitle, actions, breadcrumb, tabs, badge } = props || {}
  return (
    <div>
      <div className="erp-page-head">
        <div className="erp-page-head-main">
          {breadcrumb && breadcrumb.length ? (
            <div className="erp-breadcrumb">
              {breadcrumb.map((item, index) => (
                <React.Fragment key={index}>
                  {index > 0 ? <span className="erp-bc-sep">/</span> : null}
                  <span>{item}</span>
                </React.Fragment>
              ))}
            </div>
          ) : null}
          <h1 className="erp-page-title">{title}{badge ? <span className="erp-title-badge">{badge}</span> : null}</h1>
          {subtitle ? <div className="erp-page-sub">{subtitle}</div> : null}
        </div>
        {actions ? <div className="erp-page-actions">{actions}</div> : null}
      </div>
      {tabs ? <div className="erp-tabs">{tabs}</div> : null}
    </div>
  )
}

export function Toolbar(props) {
  const { left, right, children, className } = props || {}
  return (
    <div className={cn('erp-toolbar', className)}>
      <div className="erp-toolbar-left">
        {left}
        {children}
      </div>
      <div className="erp-toolbar-right">{right}</div>
    </div>
  )
}

export function Tabs(props) {
  const { items = [], value, onChange, className } = props || {}
  return (
    <div className={cn('erp-tabs', className)}>
      {items.map((item) => (
        <button
          type="button"
          key={item.key}
          onClick={() => onChange && onChange(item.key)}
          className={cn('erp-tab', value === item.key ? 'is-active' : '')}
        >
          {item.label}
          {item.count !== undefined && item.count !== null ? <span className="erp-tab-count">{item.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Badge(props) {
  const { tone = 'neutral', children, dot } = props || {}
  return (
    <span className={cn('erp-badge', 'is-' + tone)}>
      {dot ? <i className="erp-badge-dot" /> : null}
      {children}
    </span>
  )
}

export function StatusBadge(props) {
  const { status, children } = props || {}
  return <Badge tone={statusTone(status)}>{children || statusLabel(status)}</Badge>
}

/** 行操作文案：短文案给直出按钮，完整文案给 title / aria-label 与「更多」弹层。 */
function rowActionText(item) {
  const full = String(item.text || item.label || '操作').trim()
  const SHORT_OVERRIDES = {
    '查看详情': '查看', '查看审批': '审批', '发起审批': '提交审核', '提交审批': '提交',
    '查看凭证': '查看', '编辑凭证': '编辑', '删除凭证': '删除', '打印凭证': '打印', '复制凭证': '复制',
  }
  const SHORT_VERBS = ['反审核', '反过账', '查看', '编辑', '删除', '打印', '复制', '审核', '过账', '作废', '联查', '关闭', '确认', '撤回']
  const stripAction = (value) => {
    if (SHORT_OVERRIDES[value]) return SHORT_OVERRIDES[value]
    for (const verb of SHORT_VERBS) {
      if (value === verb) return verb
      if (value.startsWith(verb) && value.length > verb.length) return verb
    }
    return value
  }
  let text = String(item.shortLabel || stripAction(full)).trim()
  if (text.length > 6) text = text.slice(0, 6)
  return { full, text }
}

/** 禁用项优先用调用方给的禁用原因作 title，没有原因时退回完整 label（多数页面把原因写进 label）。 */
function rowActionTitle(item, full) {
  if (!item.disabled) return String(item.title || full)
  return String(item.disabledReason || item.reason || item.title || full)
}

/**
 * 表格行操作：可见操作 ≤3 个时全部直出，保持原来的纯文字按钮；
 * 超过 3 个时只直出前 2 个，其余收进「更多」弹层，避免操作列被文字按钮占满。
 * 弹层用 fixed 定位并按触发按钮的 getBoundingClientRect 计算位置，横向滚动表格里也不会被裁剪；
 * 点击外部、Esc、滚动或窗口尺寸变化时关闭，危险项保留 is-danger 语义，禁用项显示禁用原因。
 */
export function RowActions(props) {
  const { items = [], className } = props || {}
  const visible = items.filter((item) => item && item.hidden !== true)
  const [menu, setMenu] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const collapsible = visible.length > 3
  const entries = visible.map((item, index) => ({ item, index }))
  const directEntries = collapsible ? entries.slice(0, 2) : entries
  const moreEntries = collapsible ? entries.slice(2) : []
  useEffect(() => {
    if (!menu) return undefined
    const close = () => setMenu(null)
    const onPointerDown = (event) => {
      const target = event.target
      if (triggerRef.current && triggerRef.current.contains(target)) return
      if (menuRef.current && menuRef.current.contains(target)) return
      close()
    }
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      // 菜单打开时 Esc 只关闭菜单并阻止继续冒泡，避免连同所在抽屉 / 弹窗一起关掉
      event.stopPropagation()
      if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation()
      close()
    }
    document.addEventListener('mousedown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [menu])
  useEffect(() => {
    if (menu && !collapsible) setMenu(null)
  }, [menu, collapsible])
  if (!visible.length) return <span className="erp-dim">—</span>
  const openMenu = (event) => {
    event.stopPropagation()
    if (menu) { setMenu(null); return }
    const rect = event.currentTarget.getBoundingClientRect()
    // 弹层挂到 .erp-root 的 Portal，脱离粘性操作列与表格滚动容器；定位按视口夹取，底部自动上翻
    setMenu(rowMenuPositionOf(rect, moreEntries.length, {
      width: window.innerWidth || 1200,
      height: window.innerHeight || 800,
    }))
  }
  return (
    <div className={cn('erp-row-actions', className)}>
      {directEntries.map(({ item, index }) => {
        const { full, text } = rowActionText(item)
        return (
          <button
            key={item.key === undefined ? index : item.key}
            type="button"
            className={cn('erp-row-text', item.danger ? 'is-danger' : '')}
            title={rowActionTitle(item, full)}
            aria-label={full}
            disabled={Boolean(item.disabled)}
            onClick={item.onClick}
          >
            {text}
          </button>
        )
      })}
      {collapsible ? (
        <button
          ref={triggerRef}
          type="button"
          className="erp-row-text"
          style={menu ? { background: 'var(--active)', color: 'var(--ink)' } : undefined}
          title={'更多操作（' + moreEntries.length + ' 项）'}
          aria-label={'更多操作（' + moreEntries.length + ' 项）'}
          aria-haspopup="menu"
          aria-expanded={menu ? 'true' : 'false'}
          onClick={openMenu}
        >
          更多
        </button>
      ) : null}
      {collapsible && menu ? createPortal(
        <div
          ref={menuRef}
          className="erp-tab-menu"
          role="menu"
          aria-label="更多操作"
          style={{ left: menu.left, top: menu.top, width: menu.width }}
        >
          {moreEntries.map(({ item, index }) => {
            const { full } = rowActionText(item)
            return (
              <button
                key={item.key === undefined ? 'more-' + index : item.key}
                type="button"
                role="menuitem"
                className="erp-tab-menu-item"
                style={item.danger ? { color: 'var(--danger)' } : undefined}
                title={rowActionTitle(item, full)}
                aria-label={full}
                disabled={Boolean(item.disabled)}
                onClick={(event) => {
                  setMenu(null)
                  if (typeof item.onClick === 'function') item.onClick(event)
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{full}</span>
              </button>
            )
          })}
        </div>,
        document.querySelector('.erp-root') || document.documentElement,
      ) : null}
    </div>
  )
}

function isActionColumn(column) {
  if (!column) return false
  const key = String(column.key === undefined || column.key === null ? '' : column.key)
  if (column.sticky === 'right') return true
  if (column.title === '操作' || key === '操作') return true
  return /action/i.test(key)
}

const CENTER_TITLES = new Set(['状态', '操作', '选择', '序号', '勾选'])

function isCenterColumn(column) {
  if (!column) return false
  if (column.align === 'center') return true
  if (isActionColumn(column)) return true
  if (!column.align && CENTER_TITLES.has(column.title)) return true
  return false
}

function defaultRender(row, column) {
  const value = row ? row[column.key] : ''
  if (column.format) return column.format(value, row)
  return value === undefined || value === null || value === '' ? <span className="erp-dim">—</span> : value
}

/** 编码列：单号、物料/客户/供应商编码等最常需要复制到外部系统或聊天窗口的字段。 */
const COPY_CODE_KEY_PATTERN = /(^|_)(code|no|number)$/
const COPY_CODE_EXTRA_KEYS = new Set(['batch', 'batch_name', 'barcode'])

export function isCopyableColumn(column) {
  if (!column || isActionColumn(column)) return false
  if (column.copyable === true) return true
  if (column.copyable === false) return false
  const key = String(column.key === undefined || column.key === null ? '' : column.key)
  if (!key) return false
  return COPY_CODE_EXTRA_KEYS.has(key) || COPY_CODE_KEY_PATTERN.test(key)
}

/** 批量复制取首个编码列的原始值，换行分隔，空值跳过。 */
export function copyColumnText(rows, column) {
  if (!column || column.key === undefined || column.key === null) return ''
  return (Array.isArray(rows) ? rows : [])
    .map((row) => (row ? row[column.key] : undefined))
    .filter((value) => value !== undefined && value !== null && typeof value !== 'object' && String(value).trim() !== '')
    .map((value) => String(value))
    .join('\n')
}

export function copyableColumnOf(columns) {
  return (Array.isArray(columns) ? columns : []).find((column) => isCopyableColumn(column)) || null
}

/** 写系统剪贴板：优先异步 Clipboard API，不可用时退回临时 textarea；页面不能写 body。 */
export async function copyText(value) {
  const text = String(value === undefined || value === null ? '' : value)
  if (!text) return false
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch (error) {
    // 非安全上下文或权限被拒绝时继续尝试 textarea 回退
  }
  try {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false
    const host = document.documentElement
    if (!host || typeof host.appendChild !== 'function') return false
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', 'readonly')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.left = '-1000px'
    area.style.opacity = '0'
    host.appendChild(area)
    area.select()
    if (typeof area.setSelectionRange === 'function') area.setSelectionRange(0, text.length)
    const copied = typeof document.execCommand === 'function' ? Boolean(document.execCommand('copy')) : false
    host.removeChild(area)
    return copied
  } catch (error) {
    return false
  }
}

/** 单元格复制按钮：hover 才出现；复制原始字段值，短暂提示「已复制」，点击不触发行点击。 */
/** React 节点里的可见文本，用于单元格全量提示。 */
function plainTextOf(node) {
  if (node === undefined || node === null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(plainTextOf).join('')
  if (React.isValidElement(node)) {
    const type = node.type
    if (type === 'div' || type === 'table' || type === 'ul' || type === 'ol' || typeof type === 'function') return ''
    return plainTextOf(node.props ? node.props.children : '')
  }
  return ''
}

/** 只包裹纯文本 / 内联文本节点，避免破坏进度条、操作按钮等块级内容。 */
function isSimpleTextContent(node) {
  if (node === undefined || node === null || typeof node === 'boolean') return false
  if (typeof node === 'string' || typeof node === 'number') return true
  if (Array.isArray(node)) return node.every(isSimpleTextContent)
  if (!React.isValidElement(node)) return false
  return typeof node.type === 'string' && !['div', 'table', 'ul', 'ol', 'li'].includes(node.type)
}

/**
 * 单元格文字：默认省略号；鼠标进入时若确实溢出，按溢出距离滚动并在浮层展示全文。
 * 不使用 title，避免浏览器原生 tooltip 与自定义浮层重复。
 */
function CellText(props) {
  const { text, onTip, onHide, children } = props || {}
  const ref = useRef(null)
  const [scrolling, setScrolling] = useState(false)
  const enter = (event) => {
    const node = ref.current
    if (!node) return
    const track = node.querySelector('.erp-cell-track')
    const overflow = (track ? track.scrollWidth : node.scrollWidth) - node.clientWidth
    if (overflow > 1) {
      node.style.setProperty('--erp-cell-shift', (-Math.min(overflow + 4, 620)) + 'px')
      node.style.setProperty('--erp-cell-duration', Math.min(9, Math.max(2.2, (overflow + 40) / 48)) + 's')
      setScrolling(true)
      if (onTip) onTip(text, node, event)
    }
  }
  const leave = () => {
    setScrolling(false)
    if (onHide) onHide()
  }
  return (
    <span ref={ref} className={cn('erp-cell-clip', scrolling ? 'is-scrolling' : '')} onMouseEnter={enter} onMouseLeave={leave}>
      <span className="erp-cell-track">{children}</span>
    </span>
  )
}

function CopyCell(props) {
  const { text, title, children, onTip, onHide } = props || {}
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)
  useEffect(() => () => clearTimeout(timerRef.current), [])
  const onClick = async (event) => {
    event.stopPropagation()
    if (!(await copyText(text))) return
    setCopied(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 1200)
  }
  return (
    <span className="erp-copy-cell">
      <span className="erp-copy-value"><CellText text={text} onTip={onTip} onHide={onHide}>{children}</CellText></span>
      <button type="button" className="erp-copy-btn" title={'复制' + (title ? '：' + title : '')} aria-label={'复制' + (title || '')} onClick={onClick}>
        <Icon name={copied ? 'check' : 'copy'} size={11} />
      </button>
      {copied ? <span className="erp-copy-flash" role="status">已复制</span> : null}
    </span>
  )
}

export function EmptyState(props) {
  const { icon = 'inbox', title = '暂无数据', description, action } = props || {}
  const iconName = icon === 'inbox' ? 'archive' : icon
  return (
    <div className="erp-empty">
      <div className="erp-empty-icon"><Icon name={iconName} size={20} /></div>
      <b>{title}</b>
      {description ? <p>{description}</p> : null}
      {action}
    </div>
  )
}

export function LoadingBlock(props) {
  const { label = '正在加载数据…', rows = 5 } = props || {}
  return (
    <div>
      <div className="erp-loading"><span className="erp-spinner" />{label}</div>
      {rows > 0 ? <div style={{ padding: '0 4px' }}>{Array.from({ length: rows }).map((_, index) => (
        <div className="erp-skeleton erp-skeleton-row" key={index} style={{ width: (70 + ((index * 13) % 30)) + '%' }} />
      ))}</div> : null}
    </div>
  )
}

export function ErrorBlock(props) {
  const { error, title = '加载失败', onRetry } = props || {}
  const message = error && error.message ? error.message : (typeof error === 'string' ? error : '请求失败，请重试。')
  return (
    <div className="erp-error" role="alert">
      <Icon name="alert-circle" size={16} />
      <div style={{ flex: 1 }}>
        <b>{title}</b>
        <span>{message}</span>
      </div>
      {onRetry ? <Button size="sm" variant="outline" icon="refresh" onClick={onRetry}>重试</Button> : null}
    </div>
  )
}

export function Pagination(props) {
  const { page = 1, pageSize = 20, total = 0, onChange, onPageSizeChange } = props || {}
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
  const numbers = []
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  for (let index = start; index <= Math.min(pages, start + 4); index += 1) numbers.push(index)
  return (
    <div className="erp-pagination">
      <span className="erp-muted erp-small" style={{ marginRight: 4 }}>共 {total} 条</span>
      {onPageSizeChange ? (
        <select className="erp-select is-sm" style={{ width: 76, height: 25 }} value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
          {[20, 50, 100].map((size) => <option value={size} key={size}>{size} 条/页</option>)}
        </select>
      ) : null}
      <button type="button" disabled={page <= 1} onClick={() => onChange && onChange(page - 1)}>‹</button>
      {numbers.map((number) => (
        <button type="button" key={number} className={number === page ? 'is-active' : ''} onClick={() => onChange && onChange(number)}>{number}</button>
      ))}
      <button type="button" disabled={page >= pages} onClick={() => onChange && onChange(page + 1)}>›</button>
    </div>
  )
}

const FILTER_OPERATORS = [
  { key: 'contains', label: '包含', type: 'text' },
  { key: 'equals', label: '等于', type: 'text' },
  { key: 'notEquals', label: '不等于', type: 'text' },
  { key: 'startsWith', label: '开头是', type: 'text' },
  { key: 'gt', label: '大于', type: 'number' },
  { key: 'lt', label: '小于', type: 'number' },
  { key: 'between', label: '介于', type: 'range' },
  { key: 'empty', label: '为空', type: 'none' },
  { key: 'notEmpty', label: '不为空', type: 'none' },
]

function compareFilterValue(raw, op, value, value2) {
  const textValue = raw === undefined || raw === null ? '' : String(raw)
  const needle = String(value === undefined || value === null ? '' : value).trim()
  if (op === 'empty') return textValue.trim() === ''
  if (op === 'notEmpty') return textValue.trim() !== ''
  if (!needle) return true
  if (op === 'contains') return textValue.toLowerCase().includes(needle.toLowerCase())
  if (op === 'equals') return textValue.toLowerCase() === needle.toLowerCase()
  if (op === 'notEquals') return textValue.toLowerCase() !== needle.toLowerCase()
  if (op === 'startsWith') return textValue.toLowerCase().startsWith(needle.toLowerCase())
  const numberValue = Number(textValue)
  const target = Number(needle)
  if (op === 'gt') return Number.isFinite(numberValue) && Number.isFinite(target) && numberValue > target
  if (op === 'lt') return Number.isFinite(numberValue) && Number.isFinite(target) && numberValue < target
  if (op === 'between') {
    const upper = Number(value2)
    return Number.isFinite(numberValue) && Number.isFinite(target) && Number.isFinite(upper) && numberValue >= target && numberValue <= upper
  }
  return true
}

function SelectAllCheckbox(props) {
  const { checked, indeterminate, onChange } = props || {}
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate && !checked)
  }, [indeterminate, checked])
  return (
    <input
      ref={ref}
      type="checkbox"
      className="erp-checkbox"
      checked={Boolean(checked)}
      aria-label={checked ? '取消全选' : '全选当前页'}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => onChange && onChange(event.target.checked)}
    />
  )
}

const FILTER_PRESET_LIMIT = 12

function filterPresetKey() {
  const context = window.__ERP_CONTEXT__ || {}
  const page = context.page || (document.querySelector('[data-page]') && document.querySelector('[data-page]').dataset.page) || 'page'
  const user = context.user || 'anonymous'
  const org = context.org || 'default'
  return 'planb-erp.filter-presets.' + [page, user, org].join('.')
}

function readFilterPresets(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey || filterPresetKey())
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter((item) => item && item.name && Array.isArray(item.conditions)) : []
  } catch (error) {
    return []
  }
}

function writeFilterPresets(storageKey, list) {
  try { window.localStorage.setItem(storageKey || filterPresetKey(), JSON.stringify(list.slice(0, FILTER_PRESET_LIMIT))) } catch (error) { /* 本地存储不可用时仅本次会话保留 */ }
}

export function DataTable(props) {
  const {
    columns = [], rows = [], rowKey = 'id', loading, error, empty, onRowClick,
    selectedKey, dense, maxHeight, footer, summary, className, emptyTitle, emptyDescription, emptyAction,
    selectable, batchActions, filterable,
  } = props || {}
  const keyOf = (row, index) => {
    const value = typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey]
    return value === undefined || value === null ? index : value
  }
  const autoSelectable = columns.some((column) => isActionColumn(column)) || Boolean(footer)
  const canSelect = selectable === undefined ? autoSelectable : Boolean(selectable)
  const canFilter = filterable === undefined ? autoSelectable : Boolean(filterable)
  const [filterOpen, setFilterOpen] = useState(false)
  const [conditions, setConditions] = useState([])
  const [presetName, setPresetName] = useState('')
  const [presets, setPresets] = useState([])
  const [focusNumber, setFocusNumber] = useState('')
  const presetStorageKey = filterPresetKey()
  const [selectedKeys, setSelectedKeys] = useState([])
  const selectedSet = new Set(selectedKeys.map((key) => String(key)))
  const [batchCopied, setBatchCopied] = useState(false)
  const batchCopyTimer = useRef(null)
  useEffect(() => () => clearTimeout(batchCopyTimer.current), [])
  useEffect(() => {
    setSelectedKeys((previous) => {
      if (!previous.length) return previous
      const valid = new Set(rows.map((row, index) => String(keyOf(row, index))))
      const next = previous.filter((key) => valid.has(String(key)))
      return next.length === previous.length ? previous : next
    })
  }, [rows])
  useEffect(() => { setPresets(readFilterPresets(presetStorageKey)) }, [presetStorageKey])
  const wrapRef = useRef(null)
  const [tableWidth, setTableWidth] = useState(0)
  const [cellTip, setCellTip] = useState(null)
  useEffect(() => {
    const node = wrapRef.current
    if (!node) return undefined
    const update = () => setTableWidth(node.clientWidth || 0)
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [columns.length])

  const desiredOf = (column) => (Number(column && column.width) > 0 ? Number(column.width) : 120)
  const minOf = (column) => {
    const desired = desiredOf(column)
    const key = String(column.key === undefined || column.key === null ? '' : column.key)
    if (column.minWidth) return Math.max(44, Number(column.minWidth))
    if (isActionColumn(column)) return desired >= 150 ? Math.max(200, Math.round(desired * 1.15)) : Math.max(132, desired)
    if (key === 'progress' || key === 'steps') return Math.max(160, Math.round(desired * 0.9))
    if (['number', 'order_no', 'voucher_no', 'code', 'material_code'].includes(key)) return Math.max(120, Math.round(desired * 0.85))
    if (['date', 'order_date', 'voucher_date'].includes(key)) return Math.max(82, Math.round(desired * 0.85))
    if (['party_name', 'customer_name', 'supplier_name', 'material', 'name'].includes(key)) return Math.max(140, Math.round(desired * 0.75))
    if (['amount', 'total', 'tax_amount', 'price', 'balance'].includes(key)) return Math.max(86, Math.round(desired * 0.82))
    if (key === 'status') return Math.max(56, Math.round(desired * 0.75))
    if (column.align === 'right') return Math.max(56, Math.round(desired * 0.82))
    return Math.max(52, Math.round(desired * 0.75))
  }
  // 表格不再压缩列宽，也不自动隐藏“补充信息”列：按列声明宽度铺开，
  // 超出容器时由 .erp-table-scroll 横向滚动，保证内容可读、操作按钮不被挤压。
  const widths = columns.map((column) => Math.max(desiredOf(column), minOf(column)))
  const widthSum = widths.reduce((sum, width) => sum + width, 0)
  const tableMinWidth = Math.max(480, widthSum + (canSelect ? 44 : 0))
  const visibleColumns = columns
  const filterFields = visibleColumns.filter((column) => !isActionColumn(column) && column.key !== undefined && column.key !== null)
  const activeConditions = canFilter ? conditions.filter((condition) => condition.key && condition.op) : []
  useEffect(() => {
    let focus = null
    try {
      const raw = window.sessionStorage.getItem('planb-erp.focus')
      focus = raw ? JSON.parse(raw) : null
    } catch (error) { focus = null }
    if (!focus || !focus.number || !focus.page) return
    if (focus.detail === true) return
    if (Date.now() - (Number(focus.at) || 0) > 30000) { try { window.sessionStorage.removeItem('planb-erp.focus') } catch (error) { /* ignore */ } return }
    const wrap = wrapRef.current
    const pageNode = wrap && wrap.closest ? wrap.closest('[data-page]') : null
    const currentPage = pageNode && pageNode.dataset ? pageNode.dataset.page : ''
    if (currentPage && String(focus.page) !== String(currentPage)) return
    const column = copyableColumnOf(visibleColumns)
    if (!column) return
    setConditions([{ id: 'focus-' + Date.now(), key: column.key, op: 'contains', value: String(focus.number), value2: '' }])
    setFocusNumber(String(focus.number))
    setFilterOpen(false)
    try { window.sessionStorage.removeItem('planb-erp.focus') } catch (error) { /* ignore */ }
  }, [])
  const displayRows = activeConditions.length
    ? rows.filter((row) => activeConditions.every((condition) => compareFilterValue(condition.key === 'status' ? statusLabel(row.status) : row[condition.key], condition.op, condition.value, condition.value2)))
    : rows
  const selectedRows = canSelect ? displayRows.filter((row, index) => selectedSet.has(String(keyOf(row, index)))) : []
  const allSelected = canSelect && displayRows.length > 0 && selectedRows.length === displayRows.length
  const someSelected = selectedRows.length > 0 && !allSelected
  const clearSelection = () => setSelectedKeys([])
  const addCondition = () => {
    const first = filterFields[0]
    if (!first) return
    setConditions((previous) => [...previous, { id: Date.now() + Math.random(), key: first.key, op: 'contains', value: '', value2: '' }])
    setFilterOpen(true)
  }
  const updateCondition = (id, patch) => setConditions((previous) => previous.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  const removeCondition = (id) => setConditions((previous) => previous.filter((item) => item.id !== id))
  const clearFilters = () => { setConditions([]); setFocusNumber(''); setFilterOpen(false) }
  const saveFilterPreset = () => {
    if (!activeConditions.length) return
    const name = presetName.trim() || '策略 ' + (presets.length + 1)
    const payload = {
      id: 'preset-' + Date.now(),
      name: name.slice(0, 20),
      conditions: activeConditions.map((condition) => ({ key: condition.key, op: condition.op, value: condition.value, value2: condition.value2 })),
      createdAt: new Date().toISOString(),
    }
    const next = [payload, ...presets.filter((item) => item.name !== payload.name)].slice(0, FILTER_PRESET_LIMIT)
    setPresets(next)
    writeFilterPresets(presetStorageKey, next)
    setPresetName('')
  }
  const applyFilterPreset = (preset) => {
    if (!preset) return
    setConditions(preset.conditions.map((condition) => ({ ...condition, id: Date.now() + Math.random() })))
    setFilterOpen(true)
  }
  const deleteFilterPreset = (presetId) => {
    const next = presets.filter((item) => item.id !== presetId)
    setPresets(next)
    writeFilterPresets(presetStorageKey, next)
  }
  const showCellTip = (text, node) => {
    if (!text || typeof window === 'undefined') return
    const rect = node && node.getBoundingClientRect ? node.getBoundingClientRect() : null
    if (!rect) return
    const maxWidth = Math.min(340, Math.max(180, window.innerWidth - 24))
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - maxWidth - 12))
    const top = Math.min(window.innerHeight - 56, rect.bottom + 6)
    setCellTip({ text: String(text), left, top, maxWidth })
  }
  const hideCellTip = () => setCellTip(null)
  const filterInline = canFilter ? (
    <div className="erp-filter-inline">
      <Button size="xs" variant={activeConditions.length ? 'soft' : 'ghost'} icon="filter" onClick={() => setFilterOpen((value) => !value)}>
        高级筛选{activeConditions.length ? ' (' + activeConditions.length + ')' : ''}
      </Button>
      {focusNumber ? <span className="erp-filter-focus"><Icon name="search" size={10} />定位 {focusNumber}<button type="button" onClick={() => { setConditions([]); setFocusNumber('') }} aria-label="清除定位">×</button></span> : null}
      {activeConditions.length ? <span className="erp-filter-count">筛选 {displayRows.length} / {rows.length} 行</span> : null}
      {activeConditions.length ? <Button size="xs" variant="ghost" onClick={clearFilters}>清除</Button> : null}
      {presets.length ? (
        <span className="erp-filter-presets">
          {presets.map((preset) => (
            <span className="erp-filter-preset-chip" key={preset.id}>
              <button type="button" onClick={() => applyFilterPreset(preset)} title={'应用筛选策略：' + preset.name}>{preset.name}</button>
              <button type="button" className="erp-filter-preset-remove" onClick={() => deleteFilterPreset(preset.id)} title={'删除策略：' + preset.name} aria-label={'删除策略：' + preset.name}>×</button>
            </span>
          ))}
        </span>
      ) : null}
    </div>
  ) : null
  const filterPanel = canFilter && filterOpen ? (
    <div className="erp-filter-panel">
      <div className="erp-filter-preset-bar">
        <span className="erp-filter-preset-title">筛选策略</span>
        {presets.length ? presets.map((preset) => (
          <span className="erp-filter-preset-chip" key={preset.id}>
            <button type="button" onClick={() => applyFilterPreset(preset)}>{preset.name}</button>
            <button type="button" className="erp-filter-preset-remove" onClick={() => deleteFilterPreset(preset.id)} aria-label={'删除策略：' + preset.name}>×</button>
          </span>
        )) : <span className="erp-small erp-muted">还没有保存的策略，添加条件后可保存。</span>}
        <span style={{ flex: 1 }} />
        <input className="erp-input is-xs" value={presetName} onChange={(event) => setPresetName(event.target.value)} placeholder="策略名称" aria-label="筛选策略名称" onKeyDown={(event) => { if (event.key === 'Enter') saveFilterPreset() }} />
        <Button size="xs" icon="save" onClick={saveFilterPreset} disabled={!activeConditions.length}>保存策略</Button>
      </div>
      {conditions.map((condition) => {
        const operator = FILTER_OPERATORS.find((item) => item.key === condition.op) || FILTER_OPERATORS[0]
        return (
          <div className="erp-filter-row" key={condition.id}>
            <select className="erp-select is-xs" value={condition.key} onChange={(event) => updateCondition(condition.id, { key: event.target.value })}>
              {filterFields.map((field) => <option key={field.key} value={field.key}>{field.title || field.key}</option>)}
            </select>
            <select className="erp-select is-xs" value={condition.op} onChange={(event) => updateCondition(condition.id, { op: event.target.value })}>
              {FILTER_OPERATORS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
            {operator.type !== 'none' ? (
              <input
                className="erp-input is-xs"
                placeholder={operator.type === 'number' ? '数值' : '筛选值'}
                value={condition.value}
                onChange={(event) => updateCondition(condition.id, { value: event.target.value })}
              />
            ) : null}
            {operator.type === 'range' ? (
              <input
                className="erp-input is-xs"
                placeholder="上限"
                value={condition.value2}
                onChange={(event) => updateCondition(condition.id, { value2: event.target.value })}
              />
            ) : null}
            <IconButton icon="x" label="删除筛选条件" onClick={() => removeCondition(condition.id)} />
          </div>
        )
      })}
      <div className="erp-filter-actions">
        <Button size="xs" icon="plus" onClick={addCondition}>添加条件</Button>
        {conditions.length > 1 ? <Button size="xs" variant="ghost" onClick={() => setConditions([])}>清空条件</Button> : null}
        <Button size="xs" variant="ghost" onClick={() => setFilterOpen(false)}>收起</Button>
      </div>
    </div>
  ) : null
  const toggleRow = (row, index, checked) => {
    const key = String(keyOf(row, index))
    setSelectedKeys((previous) => checked
      ? (previous.map(String).includes(key) ? previous : [...previous, key])
      : previous.filter((item) => String(item) !== key))
  }
  const exportSelected = () => {
    const exportColumns = visibleColumns.filter((column) => !isActionColumn(column))
    const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
    const lines = [exportColumns.map((column) => escape(column.title || column.key || '')).join(',')]
    for (const row of selectedRows) {
      lines.push(exportColumns.map((column) => {
        const value = column.key === undefined || column.key === null ? '' : row[column.key]
        return escape(typeof value === 'object' ? '' : value)
      }).join(','))
    }
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = '选中数据-' + new Date().toISOString().slice(0, 10) + '.csv'
    anchor.rel = 'noopener'
    document.documentElement.appendChild(anchor)
    anchor.click()
    document.documentElement.removeChild(anchor)
    setTimeout(() => URL.revokeObjectURL(url), 800)
  }
  const externalBatch = canSelect && typeof batchActions === 'function' ? batchActions(selectedRows, { clear: clearSelection }) : []
  const batchItems = Array.isArray(externalBatch) ? externalBatch.filter(Boolean) : []
  if (!batchItems.some((item) => item.key === 'export')) batchItems.push({ key: 'export', label: '导出选中', onClick: exportSelected })
  const batchCopyColumn = copyableColumnOf(visibleColumns)
  const batchCopyText = copyColumnText(selectedRows, batchCopyColumn)
  const copySelectedCodes = async () => {
    if (!batchCopyText) return
    if (!(await copyText(batchCopyText))) return
    setBatchCopied(true)
    clearTimeout(batchCopyTimer.current)
    batchCopyTimer.current = setTimeout(() => setBatchCopied(false), 1200)
  }
  if (!batchItems.some((item) => item.key === 'copy-codes')) {
    batchItems.push({ key: 'copy-codes', label: batchCopied ? '已复制' : '复制编码', disabled: !batchCopyText, onClick: copySelectedCodes })
  }
  if (error) return <div className="erp-table-wrap" style={{ padding: 12 }}><ErrorBlock error={error} /></div>
  const body = loading ? (
    <div style={{ padding: '8px 12px' }}>
      {Array.from({ length: 6 }).map((_, index) => (
        <div className="erp-skeleton erp-skeleton-row" key={index} style={{ width: (64 + ((index * 17) % 32)) + '%' }} />
      ))}
    </div>
  ) : (Array.isArray(displayRows) && displayRows.length) ? (
    <div className="erp-table-scroll" style={maxHeight ? { maxHeight, overflow: 'auto' } : undefined}>
      <table className={cn('erp-table', dense ? 'is-dense' : '', className)} style={{ width: '100%', minWidth: tableMinWidth }}>
        <colgroup>
          {canSelect ? <col style={{ width: '44px' }} /> : null}
          {widths.map((width, index) => (
            <col key={index} style={{ width: width + 'px' }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {canSelect ? (
              <th className="erp-col-select">
                <SelectAllCheckbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  onChange={(checked) => setSelectedKeys(checked ? displayRows.map((row, index) => String(keyOf(row, index))) : [])}
                />
              </th>
            ) : null}
            {visibleColumns.map((column, index) => (
              <th
                key={column.key || index}
                className={cn(
                  isCenterColumn(column) ? 'erp-align-center' : column.align === 'right' ? 'erp-th-num' : '',
                  isActionColumn(column) ? 'erp-col-sticky-right' : '',
                  column.headerClassName,
                )}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, rowIndex) => {
            const key = keyOf(row, rowIndex)
            return (
              <tr
                key={key}
                className={cn(onRowClick ? 'is-clickable' : '', selectedSet.has(String(key)) || (selectedKey !== undefined && selectedKey !== null && selectedKey === key) ? 'is-selected' : '')}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {canSelect ? (
                  <td className="erp-col-select" onClick={(event) => event.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="erp-checkbox"
                      checked={selectedSet.has(String(key))}
                      aria-label={'选择第 ' + (rowIndex + 1) + ' 行'}
                      onChange={(event) => toggleRow(row, rowIndex, event.target.checked)}
                    />
                  </td>
                ) : null}
                {visibleColumns.map((column, columnIndex) => {
                  const copyable = isCopyableColumn(column)
                  const rawValue = copyable ? row[column.key] : undefined
                  const canCopy = copyable && rawValue !== undefined && rawValue !== null && typeof rawValue !== 'object' && String(rawValue).trim() !== ''
                  const content = column.render ? column.render(row, rowIndex) : defaultRender(row, column)
                  const text = plainTextOf(content)
                  const simple = isSimpleTextContent(content)
                  const action = isActionColumn(column)
                  return (
                    <td
                      key={column.key || columnIndex}
                      title={!simple && !action && text ? text : undefined}
                      className={cn(
                        isCenterColumn(column) ? 'erp-align-center' : column.align === 'right' ? 'erp-td-num' : '',
                        action ? 'erp-col-sticky-right' : '',
                        column.className,
                      )}
                    >
                      {canCopy
                        ? <CopyCell text={String(rawValue)} title={column.title || column.key} onTip={showCellTip} onHide={hideCellTip}>{content}</CopyCell>
                        : simple && text
                          ? <CellText text={text} onTip={showCellTip} onHide={hideCellTip}>{content}</CellText>
                          : content}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="erp-table-empty">
      <div className="erp-empty-icon" style={{ display: 'inline-flex', width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, background: 'var(--surface-muted)', color: 'var(--ink-4)' }}>
        <Icon name="archive" size={19} />
      </div>
      <b>{emptyTitle || '暂无数据'}</b>
      <span>{emptyDescription || '调整筛选条件，或新建一条记录。'}</span>
      {emptyAction || null}
    </div>
  )
  const foot = (footer || summary || canFilter) ? (
    <div className="erp-table-foot">
      <div className="erp-table-summary">
        {filterInline}
        {Array.isArray(summary) ? summary.map((item, index) => (
          <span key={index}>{item.label}：<b>{item.value}</b></span>
        )) : null}
      </div>
      {footer}
    </div>
  ) : null
  const batchBar = batchItems.length && selectedRows.length ? (
    <div className="erp-batch-bar">
      <span className="erp-batch-count">已选 <b>{selectedRows.length}</b> 项</span>
      <div className="erp-batch-actions">
        {batchItems.map((item) => (
          <Button
            key={item.key}
            size="xs"
            variant={item.danger ? 'danger' : 'secondary'}
            disabled={item.disabled}
            onClick={() => item.onClick && item.onClick(selectedRows)}
          >
            {item.label}
          </Button>
        ))}
        <Button size="xs" variant="ghost" onClick={clearSelection}>取消选择</Button>
      </div>
    </div>
  ) : null
  return (
    <div className="erp-table-wrap" ref={wrapRef}>
      {batchBar}{filterPanel}{body}{foot}
      {cellTip ? <div className="erp-cell-tip" style={{ left: cellTip.left, top: cellTip.top, maxWidth: cellTip.maxWidth }}>{cellTip.text}</div> : null}
    </div>
  )
}

export function Modal(props) {
  const { open, title, onClose, children, footer, size, className } = props || {}
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape' && onClose) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  const sizeClass = size === 'sm' ? 'is-sm' : size === 'lg' ? 'is-lg' : size === 'xl' ? 'is-xl' : ''
  return (
    <div className="erp-mask" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && onClose) onClose() }}>
      <div className={cn('erp-modal', sizeClass, className)} role="dialog" aria-modal="true" aria-label={title}>
        <div className="erp-modal-head">
          <span className="erp-modal-title">{title}</span>
          <IconButton icon="x" label="关闭" onClick={onClose} />
        </div>
        <div className="erp-modal-body">{children}</div>
        {footer ? <div className="erp-modal-foot">{footer}</div> : null}
      </div>
    </div>
  )
}

export function Drawer(props) {
  const { open, title, subtitle, onClose, children, footer, width = 'normal' } = props || {}
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape' && onClose) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  const widthClass = width === 'wide' ? 'is-wide' : width === 'xl' ? 'is-xl' : ''
  return (
    <div className="erp-mask is-drawer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && onClose) onClose() }}>
      <div className={cn('erp-drawer', widthClass)} role="dialog" aria-modal="true" aria-label={title}>
        <div className="erp-drawer-head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="erp-modal-title">{title}</div>
            {subtitle ? <div className="erp-page-sub">{subtitle}</div> : null}
          </div>
          <IconButton icon="x" label="关闭" onClick={onClose} />
        </div>
        <div className="erp-drawer-body">{children}</div>
        {footer ? <div className="erp-drawer-foot">{footer}</div> : null}
      </div>
    </div>
  )
}

export function ConfirmDialog(props) {
  const { open, title, description, confirmText = '确认', cancelText = '取消', danger, onConfirm, onCancel, busy } = props || {}
  return (
    <Modal
      open={open}
      title={title || '确认操作'}
      size="sm"
      onClose={onCancel}
      footer={(
        <>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>{cancelText}</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} busy={busy}>{confirmText}</Button>
        </>
      )}
    >
      <div style={{ fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.7 }}>{description}</div>
    </Modal>
  )
}

export function Section(props) {
  const { title, extra, children, className, flush, icon, style } = props || {}
  return (
    <div className={cn('erp-card', flush ? 'is-flush' : '', className)} style={style}>
      {title ? <div className="erp-card-head" style={flush ? { padding: '12px 14px 0', marginBottom: flush ? 8 : 10 } : undefined}>
        <span className="erp-card-title">{icon ? <Icon name={icon} size={14} /> : null}{title}</span>
        {extra ? <span className="erp-card-extra">{extra}</span> : null}
      </div> : null}
      {children}
    </div>
  )
}

export function Kpi(props) {
  const { label, value, foot, icon, tone } = props || {}
  return (
    <div className={cn('erp-kpi', tone === 'accent' ? 'is-accent' : tone === 'warn' ? 'is-warn' : '')}>
      <div className="erp-kpi-label">{label}</div>
      <div className="erp-kpi-value">{value}</div>
      {foot ? <div className="erp-kpi-foot">{foot}</div> : null}
      {icon ? <span className="erp-kpi-icon"><Icon name={icon} size={18} /></span> : null}
    </div>
  )
}

export function Progress(props) {
  const { value = 0, tone } = props || {}
  const width = Math.max(0, Math.min(100, Number(value) || 0))
  const color = tone === 'warn' ? 'var(--amber)' : tone === 'danger' ? 'var(--danger)' : tone === 'success' ? 'var(--success)' : 'var(--accent)'
  return <div className="erp-progress"><i style={{ width: width + '%', background: color }} /></div>
}

function descriptionNodesOf(items) {
  return items.map((item, index) => (
    <React.Fragment key={index}>
      <dt>{item.label}</dt>
      <dd>{item.value === undefined || item.value === null || item.value === '' ? <span className="erp-dim">—</span> : item.value}</dd>
    </React.Fragment>
  ))
}

/**
 * 描述列表：单据父级（表头）字段默认两列排布，字段较多时自动拆成左右两列，
 * 窄屏由 CSS 退化为单列；报表 / 打印等明确需要单列的调用可传 autoSplit={false}。
 */
export function DescriptionList(props) {
  const { items = [], columns, autoSplit = true } = props || {}
  const list = Array.isArray(items) ? items : []
  if (!columns && autoSplit && list.length >= 6) {
    const half = Math.ceil(list.length / 2)
    return (
      <div className="erp-desc-columns">
        <dl className="erp-desc">{descriptionNodesOf(list.slice(0, half))}</dl>
        <dl className="erp-desc">{descriptionNodesOf(list.slice(half))}</dl>
      </div>
    )
  }
  return <dl className="erp-desc" style={columns ? { gridTemplateColumns: columns } : undefined}>
    {descriptionNodesOf(list)}
  </dl>
}

/**
 * 两列（可扩展多列）描述列表：把表头字段按列拆分，每列仍是一组 label/value。
 * 订单 / 单据详情用它把父级信息排成两列，避免一长条单列把明细挤到首屏之外。
 */
export function DescriptionColumns(props) {
  const { items = [], count = 2, total } = props || {}
  const list = Array.isArray(items) ? items : []
  if (!list.length) return <div className="erp-dim">—</div>
  const columnCount = Math.max(1, Number(count) || 2)
  // 可传入 total 控制左列条数，默认按字段数平均分配
  const leftSize = Number(total) >= 0 ? Math.min(list.length, Number(total)) : Math.ceil(list.length / columnCount)
  const groups = []
  for (let index = 0; index < columnCount; index += 1) {
    const start = index * leftSize
    const end = index === columnCount - 1 ? list.length : start + leftSize
    groups.push(list.slice(start, end))
  }
  return (
    <div className="erp-desc-columns" style={{ gridTemplateColumns: 'repeat(' + columnCount + ', minmax(0, 1fr))' }}>
      {groups.map((group, groupIndex) => (
        <DescriptionList key={groupIndex} items={group} autoSplit={false} />
      ))}
    </div>
  )
}

export function Money(props) {
  const { value, sign, digits, className } = props || {}
  return <span className={cn('erp-num', className)}>{money(value, { sign, digits })}</span>
}

export function StatList(props) {
  const { items = [] } = props || {}
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {items.map((item, index) => (
        <div className="erp-list-row" key={index}>
          <div className="erp-list-main">
            <b>{item.label}</b>
            {item.sub ? <span>{item.sub}</span> : null}
          </div>
          <div className="erp-num" style={{ fontWeight: 500 }}>{item.value}</div>
        </div>
      ))}
    </div>
  )
}

export function Segmented(props) {
  const { options = [], value, onChange } = props || {}
  return (
    <div style={{ display: 'inline-flex', border: '1px solid var(--line)', borderRadius: 7, padding: 2, background: 'var(--surface-muted)' }}>
      {options.map((option) => {
        const item = typeof option === 'string' ? { value: option, label: option } : option
        const active = value === item.value
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange && onChange(item.value)}
            style={{
              height: 24, padding: '0 10px', border: 0, borderRadius: 5, cursor: 'pointer',
              background: active ? 'var(--surface)' : 'transparent',
              color: active ? 'var(--ink)' : 'var(--ink-3)',
              fontSize: 12, fontWeight: active ? 550 : 400,
              boxShadow: active ? 'var(--shadow-sm)' : 'none',
            }}
          >{item.label}</button>
        )
      })}
    </div>
  )
}

export function TooltipText(props) {
  return <span title={props.title}>{props.children}</span>
}
