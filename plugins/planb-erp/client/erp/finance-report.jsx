/**
 * 财务报表现金打印与导出入口：从当前页面抽取报表表格，生成正式 A4 打印纸面与格式化 Excel。
 *
 * 打印预览只输出纸面：标题、编制单位 / 期间 / 单位、完整表格、签章栏与页脚；
 * 打印时通过类名隐藏工作台其余区域，不改页面结构，也不依赖宿主打印样式。
 */
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, IconButton } from './ui.jsx'
import { useErp } from './hooks.js'
import { downloadFinanceXlsx } from './finance-excel.js'
import { isolatePrintArea } from './doc-print.jsx'
import { buildPrintBrand, PrintBrandHeader, brandHasContent } from './print-brand.jsx'

const SKIP_HEADER = /^(操作|选择|勾选|单行生成|单张生成|展开|更多|查看|选项)$/
const TEXT_COLUMN = /(编码|工号|单号|编号|日期|期间|科目|账号|电话|税号|条码|状态|类型|名称|客户|供应商|部门|岗位|姓名|摘要|备注|类别|方向|项目|指标|评价|说明)/
const NUMERIC_HEADER = /(金额|余额|借方|贷方|数量|单价|原价|原值|折旧|净值|收入|成本|费用|税额|价税|合计|小计|本期|累计|期末|期初|比例|占比|率|工资|津贴|奖金|社保|公积金|个税|应发|实发|额度|库存|容量|天数|次数|人数|逾期|未到期|未收|未付|已收|已付|已开票|已入库|已出库|差异)/
const SKIP_CONTAINER = '.erp-drawer, .erp-modal, .erp-mask, .erp-command, .erp-popover, .erp-search-select-pop, .erp-toast-host'

function cleanText(value) {
  return String(value === undefined || value === null ? '' : value).replace(/\s+/g, ' ').trim()
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function todayText() {
  const now = new Date()
  return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate())
}

function isVisible(node) {
  if (!node || typeof window === 'undefined') return false
  if (node.closest && node.closest(SKIP_CONTAINER)) return false
  const style = window.getComputedStyle(node)
  if (!style || style.display === 'none' || style.visibility === 'hidden') return false
  const rect = node.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0
}

/** 单元格文本：去掉状态徽标 / 图标，避免“库存现金借”这类徽标文字混进金额或名称。 */
function cellTextOf(cell) {
  const original = cleanText(cell.innerText || cell.textContent)
  if (!original) {
    // 调节表等可编辑单元格：导出 / 打印取当前录入值，而不是空 input
    const input = cell.querySelector('input, select, textarea')
    if (input && input.value !== undefined && input.value !== null) return String(input.value)
  }
  try {
    const clone = cell.cloneNode(true)
    for (const node of Array.from(clone.querySelectorAll('.erp-badge, svg, .erp-icon'))) node.remove()
    // 借贷方向等“.erp-dim”后缀在金额 / 名称之后；有主文本时去掉，只有“—”时保留
    if (clone.querySelectorAll('.erp-dim').length) {
      const withoutDim = clone.cloneNode(true)
      for (const node of Array.from(withoutDim.querySelectorAll('.erp-dim'))) node.remove()
      const main = cleanText(withoutDim.innerText || withoutDim.textContent)
      if (main) return main
    }
    const text = cleanText(clone.innerText || clone.textContent)
    return text || original
  } catch (error) {
    return original
  }
}

function parseNumeric(text) {
  const raw = cleanText(text)
  if (!raw || /^[-—–－]+$/.test(raw)) return null
  let value = raw.replace(/[¥￥\s]/g, '')
  let percent = false
  if (/%$/.test(value)) {
    percent = true
    value = value.slice(0, -1)
  }
  let negative = false
  if (/^\(.*\)$/.test(value)) {
    negative = true
    value = value.slice(1, -1)
  }
  value = value.replace(/,/g, '')
  if (!/^-?\d+(\.\d+)?$/.test(value)) return null
  let number = Number(value)
  if (!Number.isFinite(number)) return null
  if (negative) number = -number
  return { value: percent ? number / 100 : number, format: percent ? 'percent' : '' }
}

function numericColumn(header) {
  const text = cleanText(header)
  if (!text) return false
  if (/(编码|单号|编号|工号|账号|电话|税号|日期|期间|科目)/.test(text)) return false
  return NUMERIC_HEADER.test(text)
}

function alignOf(cell) {
  if (!cell || typeof window === 'undefined') return ''
  const style = window.getComputedStyle(cell)
  const align = style ? style.textAlign : ''
  if (align === 'right' || align === 'end') return 'right'
  if (align === 'center') return 'center'
  return ''
}

/** 将一张 HTML 表格抽成带合并、数字与加粗样式的模型。 */
function extractTableElement(table, fallbackTitle) {
  if (!table || !isVisible(table)) return null
  const headRows = Array.from(table.querySelectorAll('thead tr')).filter(isVisible)
  let headerRow = headRows.length ? headRows[headRows.length - 1] : null
  const allRows = Array.from(table.querySelectorAll('tr')).filter(isVisible)
  if (!allRows.length) return null
  let bodyRows = []
  let headers = []
  let keep = []
  if (headerRow) {
    const headerCells = Array.from(headerRow.children).filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
    if (!headerCells.length) return null
    headers = headerCells.map((cell, index) => ({ index, text: cleanText(cell.textContent), numeric: numericColumn(cell.textContent), align: alignOf(cell) }))
    keep = headers.filter((header) => header.text && !SKIP_HEADER.test(header.text))
    if (!keep.length) keep = headers.filter((header) => header.text)
    if (!keep.length) return null
    if (keep.length === 1 && !keep[0].numeric && cleanText(keep[0].text).length > 24) return null
    bodyRows = Array.from(table.querySelectorAll('tbody tr')).filter((row) => isVisible(row) && !row.closest('.erp-table-empty'))
  } else {
    // 无 thead 的版式表：两列且右列为金额 / 输入框时按“项目 / 金额”键值表处理；其余首行当表头
    const firstCells = Array.from(allRows[0].children).filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH')
    const secondNumeric = firstCells.length === 2 && allRows.slice(1).some((row) => {
      const cell = row.children[1]
      if (!cell) return false
      return Boolean(parseNumeric(cellTextOf(cell))) || Boolean(cell.querySelector('input'))
    })
    if (secondNumeric) {
      headers = [{ index: 0, text: '项目', numeric: false, align: '' }, { index: 1, text: '金额', numeric: true, align: 'right' }]
      keep = headers.slice()
      bodyRows = allRows
    } else {
      headerRow = allRows[0]
      const headerCells = Array.from(headerRow.children).filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
      if (!headerCells.length) return null
      headers = headerCells.map((cell, index) => ({ index, text: cleanText(cell.textContent), numeric: numericColumn(cell.textContent), align: alignOf(cell) }))
      keep = headers.filter((header) => header.text && !SKIP_HEADER.test(header.text))
      if (!keep.length) keep = headers.filter((header) => header.text)
      if (!keep.length) return null
      bodyRows = allRows.slice(1)
    }
  }
  const rows = []
  for (const row of bodyRows) {
    const domCells = Array.from(row.children).filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH')
    if (!domCells.length) continue
    if (domCells.length === 1 && Number(domCells[0].colSpan || 1) > keep.length) {
      const only = cleanText(domCells[0].textContent)
      if (!only || /^(暂无|没有|无数据|加载中)/.test(only)) continue
    }
    const rowClass = String(row.className || '')
    const section = /(^|\s)is-section(\s|$)/.test(rowClass)
    const total = /(^|\s)(is-total|is-subtotal)(\s|$)/.test(rowClass)
    const cells = []
    let logicalCol = 0
    for (const domCell of domCells) {
      const span = Math.max(1, Number(domCell.colSpan) || 1)
      const covered = keep.filter((header) => header.index >= logicalCol && header.index < logicalCol + span)
      logicalCol += span
      if (!covered.length) continue
      const header = covered[0]
      const raw = cellTextOf(domCell)
      const parsed = parseNumeric(raw)
      const cellClass = String(domCell.className || '')
      const textColumn = TEXT_COLUMN.test(header.text) && !/(金额|余额|数量|合计|小计)/.test(header.text)
      const explicitNumber = /(is-num|erp-num)/.test(cellClass)
      const currency = /[¥￥]/.test(raw)
      const isNumeric = Boolean(parsed) && !textColumn && (header.numeric || explicitNumber || currency)
      const align = isNumeric ? 'right' : (alignOf(domCell) || header.align || '')
      const numericBlank = !parsed && header.numeric && !textColumn && (raw === '' || /^[-—–－]+$/.test(raw))
      const cell = {
        text: raw,
        value: isNumeric && parsed ? parsed.value : undefined,
        numeric: isNumeric || numericBlank,
        format: isNumeric && parsed ? parsed.format : '',
        colSpan: covered.length,
        style: /erp-indent-2/.test(cellClass) ? 'indent' : (align === 'center' ? 'center' : ''),
        align,
      }
      cells.push(cell)
    }
    if (!cells.length) continue
    let spanned = cells.reduce((sum, cell) => sum + cell.colSpan, 0)
    while (spanned < keep.length) {
      cells.push({ text: '', value: undefined, numeric: false, format: '', colSpan: 1, style: '', align: '' })
      spanned += 1
    }
    rows.push({ cells, style: section ? 'section' : (total ? 'total' : '') })
  }
  if (!rows.length) return null
  // 表标题：优先所在的卡片 / 区块标题
  let title = ''
  if (!fallbackTitle) {
    const prev = table.previousElementSibling
    if (prev && prev.classList && prev.classList.contains('erp-card-title')) {
      const prevText = cleanText(prev.textContent)
      if (prevText && prevText.length <= 32) title = prevText
    }
  }
  if (!fallbackTitle && !title) {
    let node = table.parentElement
    while (node && node !== document.documentElement) {
      const card = node.closest ? node.closest('.erp-card') : null
      if (card && card !== table.closest('.erp-report-paper')) {
        const heading = card.querySelector('.erp-card-title')
        const text = cleanText(heading ? heading.textContent : '')
        if (text && text.length <= 32) title = text
        break
      }
      node = node.parentElement
    }
  }
  return {
    title: fallbackTitle === undefined ? title : fallbackTitle,
    headers: keep.map((header) => ({ text: header.text, numeric: header.numeric && !TEXT_COLUMN.test(header.text) })),
    rows,
  }
}

function sectionTitleOf(table) {
  let node = table.parentElement
  while (node && node !== document.documentElement) {
    if (node.classList && node.classList.contains('erp-card')) {
      const heading = node.querySelector('.erp-card-title')
      const text = cleanText(heading ? heading.textContent : '')
      return text && text.length <= 32 ? text : ''
    }
    node = node.parentElement
  }
  return ''
}

/** 从当前页面抽取正式报表模型；有 report-paper 时以纸面为准，否则抽取页面表格与 KPI。 */
export function extractFinanceReport(options = {}) {
  const root = document.querySelector('.erp-main-scroll') || document.querySelector('.erp-root') || document.documentElement
  const companyInfo = options.company && typeof options.company === 'object' ? options.company : {}
  const companyName = cleanText(options.companyName || companyInfo.name || companyInfo.short_name || '')
  const sourceCompanyName = cleanText(options.sourceCompanyName || '')
  const pageTitle = cleanText((document.querySelector('.erp-page-title') || {}).textContent || '')
  const papers = Array.from(root.querySelectorAll('.erp-report-paper')).filter(isVisible)
  const tables = []
  let title = cleanText(options.title || '')
  let metaLines = []
  let signatures = []
  let summary = []
  if (papers.length) {
    title = title || cleanText((papers[0].querySelector('.erp-report-title') || {}).textContent || '') || pageTitle || '财务报表'
    for (const paper of papers) {
      for (const meta of Array.from(paper.querySelectorAll('.erp-report-meta'))) {
        if (!isVisible(meta)) continue
        for (const item of Array.from(meta.children)) {
          const text = cleanText(item.textContent)
          if (text && !metaLines.includes(text)) metaLines.push(text)
        }
      }
      for (const sign of Array.from(paper.querySelectorAll('.erp-report-sign'))) {
        if (!isVisible(sign)) continue
        for (const item of Array.from(sign.children)) {
          const text = cleanText(item.textContent)
          if (text && !signatures.includes(text)) signatures.push(text)
        }
      }
      for (const table of Array.from(paper.querySelectorAll('table')).filter(isVisible)) {
        const model = extractTableElement(table, '')
        if (model) tables.push(model)
      }
    }
  } else {
    title = title || pageTitle || '财务报表'
    const allTables = Array.from(root.querySelectorAll('table')).filter((table) => isVisible(table) && !table.closest('.erp-report-paper'))
    for (const table of allTables) {
      const model = extractTableElement(table, '')
      if (model) {
        if (!model.title) model.title = sectionTitleOf(table)
        tables.push(model)
      }
    }
    const kpis = Array.from(root.querySelectorAll('.erp-kpi')).filter(isVisible)
    summary = kpis.map((node) => ({
      label: cleanText((node.querySelector('.erp-kpi-label') || {}).textContent || ''),
      value: cleanText((node.querySelector('.erp-kpi-value') || {}).textContent || ''),
      foot: cleanText((node.querySelector('.erp-kpi-foot') || {}).textContent || ''),
    })).filter((item) => item.label && item.value)
    for (const sign of Array.from(root.querySelectorAll('.erp-report-sign')).filter(isVisible)) {
      for (const item of Array.from(sign.children)) {
        const text = cleanText(item.textContent)
        if (text && !signatures.includes(text)) signatures.push(text)
      }
    }
  }
  if (options.includeKpi && summary.length === 0) {
    summary = Array.from(root.querySelectorAll('.erp-kpi')).filter(isVisible).map((node) => ({
      label: cleanText((node.querySelector('.erp-kpi-label') || {}).textContent || ''),
      value: cleanText((node.querySelector('.erp-kpi-value') || {}).textContent || ''),
      foot: cleanText((node.querySelector('.erp-kpi-foot') || {}).textContent || ''),
    })).filter((item) => item.label && item.value)
  }
  const period = cleanText(options.period || '')
  const unit = cleanText(options.unit || '元') || '元'
  metaLines = Array.from(new Set(metaLines.filter((line) => line && line !== companyName && (!sourceCompanyName || line !== sourceCompanyName))))
  if (companyName) metaLines = metaLines.map((line) => (/^编制单位[：:]/.test(line) ? '编制单位：' + companyName : line))
  if (!metaLines.length) {
    metaLines = [
      companyName ? '编制单位：' + companyName : '',
      period ? '报表期间：' + period : '',
      '金额单位：' + unit,
    ].filter(Boolean)
  }
  if (companyName && !metaLines.some((line) => /编制单位|单位名称/.test(line))) metaLines.unshift('编制单位：' + companyName)
  if (!metaLines.some((line) => /金额单位|计量单位|单位：元|单位：人民币|^单位：/.test(line))) metaLines.push('金额单位：' + unit)
  if (!metaLines.some((line) => /打印日期/.test(line))) metaLines.push('打印日期：' + todayText())
  if (!signatures.length) signatures = ['单位负责人：', '主管会计：', '制表：财务部', '打印日期：' + todayText()]
  const orientation = options.orientation === 'portrait' ? 'portrait' : 'landscape'
  return {
    title,
    company: companyName,
    period,
    unit,
    metaLines,
    summary: options.includeKpi === false ? [] : summary,
    tables,
    signatures,
    orientation,
    filename: options.filename || '',
  }
}

function cellClassOf(cell, rowStyle) {
  const classes = []
  if (rowStyle === 'section') classes.push('is-section')
  else if (rowStyle === 'total') classes.push('is-total')
  if (cell.numeric) classes.push('is-num')
  else if (cell.align === 'center' || cell.style === 'center') classes.push('is-center')
  if (cell.style === 'indent') classes.push('is-indent')
  return classes.join(' ')
}

function PrintSheet(props) {
  const { model, brand } = props || {}
  if (!model) return null
  const brandModel = brand || buildPrintBrand({}, undefined, { fallbackName: model.company || '' })
  return (
    <div className={'erp-fin-print-sheet is-' + (model.orientation === 'portrait' ? 'portrait' : 'landscape')}>
      {brandHasContent(brandModel) ? <PrintBrandHeader brand={brandModel} variant="finance" /> : null}
      <div className="erp-fin-sheet-title">{model.title}</div>
      <div className="erp-fin-sheet-meta">
        {model.metaLines.map((line, index) => <span key={index}>{line}</span>)}
      </div>
      {model.summary && model.summary.length ? (
        <div className="erp-fin-sheet-kpis">
          {model.summary.map((item, index) => (
            <div className="erp-fin-sheet-kpi" key={index}>
              <span>{item.label}</span>
              <b>{item.value}</b>
              {item.foot ? <em>{item.foot}</em> : null}
            </div>
          ))}
        </div>
      ) : null}
      {model.tables.map((table, tableIndex) => (
        <div className="erp-fin-sheet-block" key={tableIndex}>
          {table.title ? <div className="erp-fin-sheet-subtitle">{table.title}</div> : null}
          <table className="erp-fin-sheet-table">
            <thead>
              <tr>
                {table.headers.map((header, index) => (
                  <th key={index} className={header.numeric ? 'is-num' : ''}>{header.text}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className={row.style === 'total' ? 'is-total' : row.style === 'section' ? 'is-section' : ''}>
                  {row.cells.map((cell, cellIndex) => (
                    <td key={cellIndex} colSpan={cell.colSpan > 1 ? cell.colSpan : undefined} className={cellClassOf(cell, row.style)}>{cell.text || ''}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <div className="erp-fin-sheet-sign">
        {model.signatures.map((item, index) => <span key={index}>{item}</span>)}
      </div>
      <div className="erp-fin-sheet-foot">
        <span>{brandModel.footerText || '本报表由系统根据已过账业务数据生成'}</span>
        <span>打印日期：{todayText()}</span>
      </div>
    </div>
  )
}

/** 打印时连同遮罩所在祖先一起清掉内边距 / 滚动，避免报表纸面被工作台布局挤压。 */
function isolateFinancePrint(mask) {
  const restore = isolatePrintArea(mask)
  const ancestors = []
  let node = mask ? mask.parentElement : null
  while (node && node !== document.documentElement) {
    try {
      node.classList.add('erp-fin-print-ancestor')
      ancestors.push(node)
    } catch (error) { /* 忽略非元素节点 */ }
    node = node.parentElement
  }
  return function restoreFinancePrint() {
    restore()
    for (const element of ancestors) {
      try { element.classList.remove('erp-fin-print-ancestor') } catch (error) { /* 卸载时忽略 */ }
    }
  }
}

function FinancePrintModal(props) {
  const { open, model, brand, onClose } = props || {}
  const [orientation, setOrientation] = useState(model && model.orientation === 'portrait' ? 'portrait' : 'landscape')
  const [printing, setPrinting] = useState(false)
  const [error, setError] = useState('')
  const maskRef = useRef(null)
  const restoreRef = useRef(null)

  useEffect(() => {
    if (open && model) setOrientation(model.orientation === 'portrait' ? 'portrait' : 'landscape')
  }, [open, model])

  const finishPrint = () => {
    if (restoreRef.current) {
      restoreRef.current()
      restoreRef.current = null
    }
    setPrinting(false)
  }

  useEffect(() => () => {
    if (restoreRef.current) {
      restoreRef.current()
      restoreRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape' && !printing) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, printing, onClose])

  if (!open || !model) return null
  const sheetModel = { ...model, orientation }
  const handlePrint = () => {
    if (printing) return
    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      setError('当前运行环境不支持打印，请改用导出 Excel。')
      return
    }
    setError('')
    setPrinting(true)
    restoreRef.current = isolateFinancePrint(maskRef.current)
    let restored = false
    let timer = null
    const finish = () => {
      if (restored) return
      restored = true
      if (timer) clearTimeout(timer)
      window.removeEventListener('afterprint', finish)
      window.removeEventListener('focus', onFocus)
      finishPrint()
    }
    const onFocus = () => { setTimeout(finish, 1200) }
    timer = setTimeout(finish, 60000)
    window.addEventListener('afterprint', finish)
    window.addEventListener('focus', onFocus)
    try {
      window.print()
    } catch (printError) {
      finish()
      setError(printError && printError.message ? printError.message : '浏览器阻止了打印，请检查系统打印设置。')
    }
  }

  return createPortal(
    <div className="erp-mask erp-fin-print-mask" ref={maskRef}
      onMouseDown={(event) => { if (event.target === event.currentTarget && !printing) onClose() }}>
      <style>{'@page { size: A4 ' + orientation + '; margin: 10mm 12mm; }'}</style>
      <div className="erp-fin-print-dialog" role="dialog" aria-modal="true" aria-label={'打印预览 · ' + sheetModel.title}>
        <div className="erp-fin-print-head erp-fin-print-chrome">
          <div className="erp-fin-print-head-main">
            <div className="erp-fin-print-head-title">打印预览 · {sheetModel.title}</div>
            <div className="erp-fin-print-head-sub">{sheetModel.period || todayText()} · A4 {orientation === 'portrait' ? '纵向' : '横向'} · 正式报表版式</div>
          </div>
          <IconButton icon="x" label="关闭打印预览" onClick={() => { if (!printing) onClose() }} />
        </div>
        <div className="erp-fin-print-tools erp-fin-print-chrome">
          <span className="erp-fin-print-tools-label">纸张方向</span>
          <Button size="xs" variant={orientation === 'landscape' ? 'primary' : 'outline'} onClick={() => setOrientation('landscape')}>A4 横向</Button>
          <Button size="xs" variant={orientation === 'portrait' ? 'primary' : 'outline'} onClick={() => setOrientation('portrait')}>A4 纵向</Button>
          <span className="erp-fin-print-tools-hint">打印时只输出纸面 · 抬头 / Logo 取自「系统设置 → 打印设置」</span>
        </div>
        {error ? <div className="erp-fin-print-error">{error}</div> : null}
        <div className="erp-fin-print-preview">
          <PrintSheet model={sheetModel} brand={brand} />
        </div>
        <div className="erp-fin-print-foot erp-fin-print-chrome">
          <span className="erp-fin-print-foot-hint">共 {sheetModel.tables.length} 张表 · 支持在系统打印对话框中另存为 PDF</span>
          <Button variant="ghost" onClick={onClose} disabled={printing}>关闭</Button>
          <Button icon="printer" variant="primary" onClick={handlePrint} busy={printing}>打印</Button>
        </div>
      </div>
    </div>,
    document.querySelector('.erp-root') || document.documentElement,
  )
}

/** 列表页通用报表模型：按列定义把全部行转为带数字格式的表格，供完整导出 / 打印。 */
export function listModelOf(options = {}) {
  const { title = '列表', company = '', period = '', headers = [], rows = [], filename = '', metaLines = [], signatures = [] } = options
  const columns = headers.map((header) => (typeof header === 'string' ? { label: header } : header))
  const tableRows = (Array.isArray(rows) ? rows : []).map((row) => ({
    cells: row.map((value, index) => {
      const column = columns[index] || {}
      const numeric = Boolean(column.numeric) && value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value))
      return numeric
        ? { text: String(value), value: Number(value), numeric: true, format: column.format || 'amount' }
        : { text: value === null || value === undefined ? '' : String(value), numeric: false }
    }),
  }))
  const unit = options.unit || '元'
  return {
    title,
    company,
    period,
    unit,
    orientation: options.orientation === 'portrait' ? 'portrait' : 'landscape',
    filename,
    metaLines: metaLines.length ? metaLines : [
      company ? '编制单位：' + company : '',
      period ? '报表期间：' + period : '',
      '金额单位：' + unit,
      '打印日期：' + todayText(),
    ].filter(Boolean),
    summary: [],
    tables: [{ headers: columns.map((column) => ({ text: column.label, numeric: Boolean(column.numeric) })), rows: tableRows }],
    signatures: signatures.length ? signatures : ['单位负责人：', '主管会计：', '制表：财务部', '打印日期：' + todayText()],
  }
}

/**
 * 报表页统一的「导出 Excel / 打印」按钮：按钮放在 PageHeader actions 中，
 * 默认从当前页面抽取报表；传入 fetchModel 时改为按筛选条件取全量数据（列表页分页）。
 */
export function FinanceReportActions(props) {
  const { title, period, unit = '元', filename, orientation = 'landscape', disabled = false, includeKpi, hidePrint = false, hideExport = false, fetchModel } = props || {}
  const erp = useErp() || {}
  const bootstrap = erp.bootstrap || {}
  const companyInfo = bootstrap.company || {}
  const toast = typeof erp.toast === 'function' ? erp.toast : function noop() { return undefined }
  const printBrand = buildPrintBrand(companyInfo, bootstrap.printSettings, { fallbackName: companyInfo.name || companyInfo.short_name || '' })
  const sourceCompanyName = companyInfo.name || companyInfo.short_name || ''
  const targetCompanyName = printBrand.fullCompanyName || sourceCompanyName
  const [open, setOpen] = useState(false)
  const [model, setModel] = useState(null)
  const [busy, setBusy] = useState('')

  const withConfiguredCompany = (next) => {
    if (!next || !targetCompanyName) return next
    const lines = Array.isArray(next.metaLines) ? next.metaLines.filter((line) => line && line !== sourceCompanyName && line !== targetCompanyName) : []
    const replaced = lines.map((line) => (/^编制单位[：:]/.test(line) ? '编制单位：' + targetCompanyName : line))
    if (replaced.length && !replaced.some((line) => /编制单位|单位名称/.test(line))) replaced.unshift('编制单位：' + targetCompanyName)
    return { ...next, company: targetCompanyName, metaLines: replaced.length ? replaced : next.metaLines }
  }

  const build = async () => {
    if (typeof fetchModel === 'function') {
      const custom = await fetchModel()
      if (custom && Array.isArray(custom.tables) && custom.tables.length) {
        return withConfiguredCompany({
          ...custom,
          title: custom.title || title || '财务报表',
          orientation: custom.orientation || orientation,
          filename: custom.filename || filename || '',
          period: custom.period || period || '',
        })
      }
    }
    return extractFinanceReport({
      title, period, unit, filename, orientation, includeKpi,
      companyName: targetCompanyName,
      sourceCompanyName,
    })
  }
  const handleExport = async () => {
    if (busy) return
    setBusy('export')
    try {
      const next = await build()
      if (!next || !next.tables.length) {
        toast('当前页面没有可导出的表格数据，请先选择查询条件并等待报表加载完成。', 'warning')
        return
      }
      const file = downloadFinanceXlsx(next)
      toast('已导出 Excel：' + file, 'success')
    } catch (exportError) {
      toast('导出 Excel 失败：' + (exportError && exportError.message ? exportError.message : String(exportError)), 'danger')
    } finally {
      setBusy('')
    }
  }
  const openPrint = async () => {
    if (busy) return
    setBusy('print')
    try {
      const next = await build()
      if (!next || !next.tables.length) {
        toast('当前页面没有可打印的表格数据，请先选择查询条件并等待报表加载完成。', 'warning')
        return
      }
      setModel(next)
      setOpen(true)
    } catch (buildError) {
      toast('读取打印数据失败：' + (buildError && buildError.message ? buildError.message : String(buildError)), 'danger')
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      {!hideExport ? <Button icon="download" onClick={handleExport} disabled={disabled} busy={busy === 'export'}>导出 Excel</Button> : null}
      {!hidePrint ? <Button icon="printer" onClick={openPrint} disabled={disabled} busy={busy === 'print'}>打印</Button> : null}
      {open && model ? <FinancePrintModal open={open} model={model} brand={printBrand} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

export default FinanceReportActions
