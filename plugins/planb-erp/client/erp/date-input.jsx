/**
 * 统一日期输入控件：按年-月-日顺序展示与选择，不依赖浏览器 locale 的原生 mm/dd/yyyy 格式。
 *
 * 对外值仍是 YYYY-MM-DD，可直接替换原生 date 输入；空值打开面板时默认定位当前年份 / 月份，
 * 只输入“月-日”时按当前年份补全；支持直接键入与日历点选，面板挂到 .erp-root 避免抽屉裁切。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons.jsx'
import {
  calendarCellsOf, dateDisplayText, isoOf, parseDateInputText, parseDateParts, todayParts,
} from './date-utils.js'

export * from './date-utils.js'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']
const POPOVER_WIDTH = 286
const POPOVER_HEIGHT = 336

export function DateInput(props) {
  const {
    className, size, value, onChange, onKeyDown, disabled, autoFocus, min, max, name, ariaLabel,
  } = props || {}
  const parts = parseDateParts(value)
  const canonical = parts ? isoOf(parts) : ''
  const today = todayParts()
  const todayIso = isoOf(today)
  const minParts = parseDateParts(min)
  const maxParts = parseDateParts(max)
  const minIso = minParts ? isoOf(minParts) : ''
  const maxIso = maxParts ? isoOf(maxParts) : ''

  const [text, setText] = useState(() => dateDisplayText(value))
  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => (parts ? { year: parts.year, month: parts.month } : { year: today.year, month: today.month }))
  const [popPos, setPopPos] = useState(null)
  const rootRef = useRef(null)
  const popRef = useRef(null)
  const triggerRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!focused) setText(dateDisplayText(value))
  }, [value, focused])

  useEffect(() => {
    if (!open) return undefined
    const updatePosition = () => {
      const rect = triggerRef.current ? triggerRef.current.getBoundingClientRect() : null
      if (!rect || typeof window === 'undefined') return
      const width = POPOVER_WIDTH
      const left = Math.max(8, Math.min(rect.right - width, (window.innerWidth || 1200) - width - 8))
      let top = rect.bottom + 6
      if (top + POPOVER_HEIGHT > (window.innerHeight || 800) - 8) top = Math.max(8, rect.top - POPOVER_HEIGHT - 6)
      setPopPos({ left, top, width })
    }
    updatePosition()
    const onDown = (event) => {
      const target = event.target
      if (rootRef.current && rootRef.current.contains(target)) return
      if (popRef.current && popRef.current.contains(target)) return
      setOpen(false)
    }
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation()
      setOpen(false)
      if (inputRef.current) inputRef.current.focus()
    }
    const onViewportChange = () => setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open])

  const emit = (next) => {
    if (typeof onChange !== 'function') return
    onChange({ target: { value: next, name }, currentTarget: { value: next, name } })
  }

  const openPicker = (baseValue) => {
    if (disabled) return
    const base = parseDateParts(baseValue !== undefined ? baseValue : value) || todayParts()
    setView({ year: base.year, month: base.month })
    setOpen(true)
    setPopPos(null)
  }

  const commitText = () => {
    const raw = text.trim()
    if (!raw) {
      if (canonical) emit('')
      setText('')
      return ''
    }
    const parsed = parseDateInputText(raw, today.year)
    if (parsed) {
      if (parsed !== canonical) emit(parsed)
      setText(dateDisplayText(parsed))
      return parsed
    }
    setText(dateDisplayText(value))
    return null
  }

  const handleFocus = () => {
    setFocused(true)
    setText(canonical)
    setTimeout(() => { if (inputRef.current) inputRef.current.select() }, 0)
  }

  const handleChange = (event) => {
    const raw = event.target.value
    setText(raw)
    if (!raw.trim()) {
      if (canonical) emit('')
      return
    }
    const parsed = parseDateInputText(raw, today.year)
    if (parsed) emit(parsed)
  }

  const handleBlur = () => {
    setFocused(false)
    commitText()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitText()
      if (inputRef.current) inputRef.current.blur()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      commitText()
      openPicker()
    } else if (event.key === 'Escape' && !open) {
      setText(dateDisplayText(value))
      setFocused(false)
      if (inputRef.current) inputRef.current.blur()
    }
    if (typeof onKeyDown === 'function') onKeyDown(event)
  }

  const handleTrigger = () => {
    if (open) {
      setOpen(false)
      return
    }
    const raw = text.trim()
    let parsed = null
    if (raw) {
      parsed = parseDateInputText(raw, today.year)
      if (parsed && parsed !== canonical) emit(parsed)
      if (!parsed) parsed = parseDateParts(value)
    } else {
      parsed = null
    }
    openPicker(parsed || (raw ? '' : value))
  }

  const selectDate = (iso) => {
    if (iso) {
      emit(iso)
      setText(dateDisplayText(iso))
    } else {
      emit('')
      setText('')
    }
    setFocused(false)
    setOpen(false)
  }

  const shiftMonth = (delta) => {
    setView((prev) => {
      const index = prev.year * 12 + (prev.month - 1) + delta
      return { year: Math.floor(index / 12), month: (index % 12) + 1 }
    })
  }

  const yearOptions = useMemo(() => {
    const years = new Set()
    for (let year = today.year - 30; year <= today.year + 20; year += 1) years.add(year)
    if (view.year) years.add(view.year)
    if (parts) years.add(parts.year)
    return Array.from(years).sort((left, right) => left - right)
  }, [today.year, view.year, parts ? parts.year : 0])

  const cells = useMemo(() => calendarCellsOf(view.year, view.month).map((cell) => ({
    ...cell,
    disabled: Boolean((minIso && cell.iso < minIso) || (maxIso && cell.iso > maxIso)),
    today: cell.iso === todayIso,
    selected: cell.iso === canonical,
  })), [view.year, view.month, todayIso, canonical, minIso, maxIso])

  const popover = open && popPos ? createPortal(
    <div className="erp-date-pop" role="dialog" aria-label="选择日期" ref={popRef} style={{ left: popPos.left, top: popPos.top, width: popPos.width }}>
      <div className="erp-date-pop-head">
        <button type="button" className="erp-date-nav" aria-label="上个月" onClick={() => shiftMonth(-1)}><Icon name="chevron-left" size={14} /></button>
        <select className="erp-date-select is-year" aria-label="年份" value={view.year}
          onChange={(event) => setView((prev) => ({ ...prev, year: Number(event.target.value) }))}>
          {yearOptions.map((year) => <option key={year} value={year}>{year} 年</option>)}
        </select>
        <select className="erp-date-select is-month" aria-label="月份" value={view.month}
          onChange={(event) => setView((prev) => ({ ...prev, month: Number(event.target.value) }))}>
          {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
            <option key={month} value={month}>{month} 月</option>
          ))}
        </select>
        <button type="button" className="erp-date-nav" aria-label="下个月" onClick={() => shiftMonth(1)}><Icon name="chevron-right" size={14} /></button>
      </div>
      <div className="erp-date-weekdays" aria-hidden="true">
        {WEEKDAYS.map((label) => <span key={label}>{label}</span>)}
      </div>
      <div className="erp-date-grid" role="grid">
        {cells.map((cell) => (
          <button
            type="button"
            key={cell.iso}
            className={'erp-date-day' + (cell.outside ? ' is-outside' : '') + (cell.today ? ' is-today' : '') + (cell.selected ? ' is-selected' : '')}
            disabled={cell.disabled}
            role="gridcell"
            aria-label={cell.iso}
            aria-selected={cell.selected ? 'true' : 'false'}
            onClick={() => selectDate(cell.iso)}
          >{cell.day}</button>
        ))}
      </div>
      <div className="erp-date-pop-foot">
        <button type="button" className="erp-date-link is-primary" onClick={() => selectDate(todayIso)}>今天</button>
        {canonical ? <button type="button" className="erp-date-link" onClick={() => selectDate('')}>清空</button> : <span className="erp-date-pop-hint">年 / 月 / 日</span>}
      </div>
    </div>,
    document.querySelector('.erp-root') || document.documentElement,
  ) : null

  return (
    <div className={'erp-date-field' + (size === 'sm' ? ' is-sm' : '') + (disabled ? ' is-disabled' : '') + (focused ? ' is-focused' : '') + (open ? ' is-open' : '') + (className ? ' ' + className : '')} ref={rootRef}>
      <input
        ref={inputRef}
        className="erp-date-input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        name={name}
        value={text}
        placeholder={focused ? 'YYYY-MM-DD' : '年 / 月 / 日'}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={ariaLabel || '日期'}
        title={ariaLabel ? ariaLabel + '：年-月-日，如 2026-12-18' : '日期格式：年-月-日，如 2026-12-18'}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
      <button
        type="button"
        ref={triggerRef}
        className="erp-date-trigger"
        disabled={disabled}
        aria-label={(ariaLabel ? ariaLabel + '：' : '') + '打开日历选择'}
        aria-haspopup="dialog"
        aria-expanded={open ? 'true' : 'false'}
        title="按年 / 月 / 日选择"
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleTrigger}
      >
        <Icon name="calendar" size={14} />
      </button>
      {popover}
    </div>
  )
}