/**
 * 报表域共享工具：期间选项、期间结账状态、CSV 导出、打印与报表纸面。
 *
 * 预算、成本、税务、工资页与报表中心共用这里的期间口径与导出实现，
 * 保证「已结账期间只读」在所有页面上的判断一致；纸面组件只负责版式，
 * 不带任何数据请求。
 */
import React, { useContext } from 'react'
import { Icon } from '../../icons.jsx'
import { ErpContext } from '../../hooks.js'
import { buildPrintBrand, PrintBrandHeader, PrintFooterNote, brandHasContent } from '../../print-brand.jsx'
import { isolatePrintArea } from '../../doc-print.jsx'

export function pad2(value) {
  return String(value).padStart(2, '0')
}

export function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  if (row.year !== undefined && row.month !== undefined) {
    return String(row.year) + '-' + pad2(row.month)
  }
  return ''
}

/** /bootstrap 的期间行只有 year / month，这里补出统一的 period 字段。 */
export function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows
    .map((row) => ({ ...row, period: periodOfRow(row) }))
    .filter((row) => row.period)
}

export function yearOptionsOf(bootstrap, fallbackYear) {
  const years = []
  for (const item of periodsOf(bootstrap)) {
    const year = Number(item.period.slice(0, 4))
    if (!years.includes(year)) years.push(year)
  }
  const fallback = Number(fallbackYear)
  if (fallback && !years.includes(fallback)) years.push(fallback)
  return years.sort((a, b) => b - a)
}

export function monthOptionsOf(bootstrap, year) {
  return periodsOf(bootstrap)
    .filter((item) => Number(item.period.slice(0, 4)) === Number(year))
    .map((item) => ({
      value: item.period,
      label: Number(item.period.slice(5, 7)) + ' 月' + (item.status === 'closed' ? '（已结账）' : ''),
    }))
}

/** 会计期间下拉：按期间倒序，已结账的期间在标签上标出。 */
export function periodOptionsOf(bootstrap) {
  return periodsOf(bootstrap)
    .slice()
    .sort((a, b) => b.period.localeCompare(a.period))
    .map((item) => ({
      value: item.period,
      label: item.period + (item.status === 'closed' ? '（已结账）' : ''),
    }))
}

export function periodStatusOf(bootstrap, period) {
  const target = String(period || '')
  if (!target) return ''
  const found = periodsOf(bootstrap).find((item) => item.period === target)
  return found ? String(found.status || '') : ''
}

export function isPeriodClosed(bootstrap, period) {
  return periodStatusOf(bootstrap, period) === 'closed'
}

/** 已结账提示条：写操作页面的统一提示，未结账时渲染为空。 */
export function ClosedPeriodNotice(props) {
  const { period, closed, children } = props || {}
  if (!closed) return null
  return (
    <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
      <Icon name="lock" size={14} />
      <span>
        {(period ? period + ' 期间' : '所选期间') + '已结账，只能查看，新增与修改操作已禁用。'}
        {children ? ' ' + children : ''}
      </span>
    </div>
  )
}

export function downloadCsv(filename, headers, rows) {
  const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
  const lines = [headers.map(escape).join(',')]
  for (const row of rows) lines.push(row.map(escape).join(','))
  const blob = new Blob([String.fromCharCode(0xfeff) + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.documentElement.appendChild(link)
  link.click()
  document.documentElement.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 800)
}

/**
 * 报表纸面打印：只输出 .erp-report-paper，自动隐藏宿主外壳、页头、工具条与筛选区；
 * 没有纸面组件的页面（如综合报表仪表盘）退回普通页面打印。
 */
export function printReport() {
  if (typeof window === 'undefined' || typeof window.print !== 'function') return
  const paper = document.querySelector('.erp-report-paper')
  if (!paper) {
    window.print()
    return
  }
  const restore = isolatePrintArea(paper)
  let restored = false
  let timer = null
  const finish = () => {
    if (restored) return
    restored = true
    if (timer) clearTimeout(timer)
    window.removeEventListener('afterprint', finish)
    window.removeEventListener('focus', onFocus)
    restore()
  }
  const onFocus = () => { setTimeout(finish, 1200) }
  timer = setTimeout(finish, 60000)
  window.addEventListener('afterprint', finish)
  window.addEventListener('focus', onFocus)
  try {
    window.print()
  } catch (error) {
    finish()
  }
}

export function todayText() {
  const now = new Date()
  return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate())
}

/** 报表纸面：标题 + 公司/期间/制表信息 + 内容，打印时由宿主 CSS 去掉边框。 */
export function ReportPaper(props) {
  const { title, company, meta = [], children } = props || {}
  const erp = useContext(ErpContext) || {}
  const bootstrap = erp.bootstrap || {}
  const brand = buildPrintBrand(bootstrap.company || {}, bootstrap.printSettings, { fallbackName: company || '' })
  return (
    <div className="erp-report-paper">
      {brandHasContent(brand) ? <PrintBrandHeader brand={brand} variant="report" /> : null}
      {title ? <div className="erp-report-title">{title}</div> : null}
      {meta.length ? (
        <div className="erp-report-meta">
          {meta.map((item, index) => <span key={index}>{item}</span>)}
        </div>
      ) : null}
      {children}
      <PrintFooterNote brand={brand} />
    </div>
  )
}

export function ReportSignature(props) {
  const { items = [] } = props || {}
  const list = items.length ? items : ['制表：财务部', '审核：', '打印：' + todayText()]
  return (
    <div className="erp-report-sign">
      {list.map((item, index) => <span key={index}>{item}</span>)}
    </div>
  )
}
