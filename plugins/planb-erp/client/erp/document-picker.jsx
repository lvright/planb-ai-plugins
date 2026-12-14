/**
 * 通用选单弹窗与源单据选单控件。
 *
 * 核心单据按金蝶式「选单 / 下推」组织：销售出库、销售发票、采购入库、采购发票先
 * 从确认态源订单选单，再按剩余数量带入明细，避免各页手工拼一张关联关系。
 * 弹窗只负责列表检索、选择与确认；源数据、明细带入与提交仍由调用页面负责，
 * 这样同一套选单控件可以复用到不同单据类型。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, DataTable, IconButton, LoadingBlock, Modal, SearchInput, cn } from './ui.jsx'
import { Icon } from './icons.jsx'
import { money } from './format.js'

/** 默认摘要：单号 / 往来单位 / 价税合计，页面可用 summaryOf 覆盖。 */
export function documentSummaryOf(row) {
  if (!row || typeof row !== 'object') return ''
  const number = row.number || row.code || row.order_number || row.name || ''
  const party = row.party_name || row.customer_short_name || row.customer_name ||
    row.supplier_short_name || row.supplier_name || ''
  const total = row.total === undefined || row.total === null ? row.amount : row.total
  const totalText = total === undefined || total === null || total === '' ? '' : money(total)
  return [number, party, totalText].filter(Boolean).join(' · ')
}

/** 行内标量值拼成检索文本：渲染函数产生的 JSX 不参与检索，避免依赖 DOM。 */
function searchTextOf(row) {
  if (!row || typeof row !== 'object') return ''
  const parts = []
  for (const key of Object.keys(row)) {
    const value = row[key]
    if (value === null || value === undefined || typeof value === 'object') continue
    parts.push(String(value))
  }
  return parts.join(' ').toLowerCase()
}

function rawKeyOf(row, rowKey, index) {
  if (row && row[rowKey] !== undefined && row[rowKey] !== null) return row[rowKey]
  return index
}

/**
 * 选单弹窗：搜索源单据列表、单击选中、双击直接带入。
 *
 * rows 与 columns 直接交给 DataTable，调用方只需保证每行有稳定的 rowKey；
 * loading / emptyTitle / emptyDescription 覆盖加载与空态，避免弹窗里出现假数据。
 */
export function DocumentPicker(props) {
  const {
    open, title = '选单', rows = [], columns = [], onPick, onClose,
    loading = false, emptyTitle = '没有可选的源单据', emptyDescription = '请先在源单据页面确认单据，再回来选单。',
    searchPlaceholder = '搜索单号、往来单位或日期', rowKey = 'id', initialKey,
    confirmText = '确定', cancelText = '取消', summaryOf,
  } = props || {}
  const [keyword, setKeyword] = useState('')
  // 首次挂载就带打开态时（含服务端渲染）同步带出当前已选行，之后的打开由 effect 重置。
  const [selectedKey, setSelectedKey] = useState(() => (
    initialKey === undefined || initialKey === null || initialKey === '' ? null : initialKey
  ))
  const selectedRowRef = useRef(null)

  // 每次打开都清掉上一次的关键字与选中行，避免带入上一张单据。
  useEffect(() => {
    if (!open) return
    setKeyword('')
    setSelectedKey(initialKey === undefined || initialKey === null || initialKey === '' ? null : initialKey)
    selectedRowRef.current = null
  }, [open, initialKey])

  // 选单弹窗盖在新建抽屉上：Esc 只关选单，不再继续冒泡关掉整个表单抽屉。
  useEffect(() => {
    if (!open) return undefined
    const onKeyDownCapture = (event) => {
      if (!event || event.key !== 'Escape') return
      event.stopPropagation()
      if (typeof onClose === 'function') onClose()
    }
    window.addEventListener('keydown', onKeyDownCapture, true)
    return () => window.removeEventListener('keydown', onKeyDownCapture, true)
  }, [open, onClose])

  const list = Array.isArray(rows) ? rows : []
  const selectedRow = useMemo(() => {
    if (selectedKey === null || selectedKey === undefined || selectedKey === '') return null
    return list.find((row, index) => String(rawKeyOf(row, rowKey, index)) === String(selectedKey)) || null
  }, [list, selectedKey, rowKey])
  const query = keyword.trim().toLowerCase()
  const filtered = query ? list.filter((row) => searchTextOf(row).includes(query)) : list
  const summary = selectedRow
    ? (typeof summaryOf === 'function' ? summaryOf(selectedRow) : documentSummaryOf(selectedRow))
    : ''

  const pick = (row) => {
    if (!row || typeof onPick !== 'function') return
    onPick(row)
  }
  const selectRow = (row) => {
    selectedRowRef.current = row
    setSelectedKey(row[rowKey])
  }
  // DataTable 不提供行双击事件：单击先选中，双击落到表体行时把当前选中行直接带入。
  const onDoubleClick = (event) => {
    const target = event && event.target
    if (!target || typeof target.closest !== 'function') return
    if (target.closest('button')) return
    if (!target.closest('tbody tr')) return
    const row = selectedRowRef.current
    if (!row) return
    event.preventDefault()
    pick(row)
  }

  return (
    <Modal
      open={Boolean(open)}
      title={title}
      size="xl"
      onClose={onClose}
      className="erp-doc-picker-modal"
      footer={(
        <>
          <div className={cn('erp-doc-picker-selected', selectedRow ? '' : 'is-empty')} title={summary || undefined}>
            {selectedRow ? (
              <>
                <Icon name="check-circle" size={13} />
                <span>已选</span>
                <b>{summary || '已选源单据'}</b>
              </>
            ) : <span>尚未选择源单据</span>}
          </div>
          <Button variant="ghost" onClick={onClose}>{cancelText}</Button>
          <Button variant="primary" onClick={() => pick(selectedRow)} disabled={!selectedRow}>{confirmText}</Button>
        </>
      )}
    >
      <div className="erp-doc-picker-search">
        <SearchInput
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder={searchPlaceholder}
          width="100%"
        />
        <span className="erp-doc-picker-hint"><Icon name="info" size={12} />单击选中，双击直接带入</span>
      </div>
      {loading ? (
        <LoadingBlock label="正在读取可选的源单据…" rows={6} />
      ) : (
        <div className="erp-doc-picker-table" onDoubleClick={onDoubleClick}>
          <DataTable
            dense
            rows={filtered}
            rowKey={rowKey}
            columns={columns}
            loading={false}
            maxHeight={380}
            onRowClick={selectRow}
            selectedKey={selectedRow ? selectedRow[rowKey] : undefined}
            emptyTitle={query ? '没有匹配的源单据' : emptyTitle}
            emptyDescription={query ? '换个关键字试试；这里只列出可下推的确认态源单据。' : emptyDescription}
          />
        </div>
      )}
    </Modal>
  )
}

/**
 * 选单控件：单据表单里的「源单据」字段。
 *
 * 未选单时给出手工录入入口文案，选单后显示单号与往来单位摘要并允许清除；
 * 弹窗开关与选中态都由控件持有，页面只提供源单据行、列定义与 onPick 回调。
 */
export function DocumentPickerField(props) {
  const {
    value, rows = [], columns = [], onPick, title = '选单', rowKey = 'id',
    loading = false, disabled = false, placeholder = '未关联源单据（手工录入）',
    pickText = '选单', clearLabel = '清除选单', emptyTitle, emptyDescription,
    searchPlaceholder, confirmText, summaryOf, hint,
  } = props || {}
  const [open, setOpen] = useState(false)
  const list = Array.isArray(rows) ? rows : []
  const selectedRow = useMemo(() => {
    if (value === undefined || value === null || value === '') return null
    return list.find((row) => String(row && row[rowKey]) === String(value)) || null
  }, [list, value, rowKey])
  const summary = selectedRow
    ? (typeof summaryOf === 'function' ? summaryOf(selectedRow) : documentSummaryOf(selectedRow))
    : ''
  const choose = (row) => {
    setOpen(false)
    if (typeof onPick === 'function') onPick(row)
  }
  return (
    <div className="erp-doc-picker">
      <div className="erp-doc-picker-field">
        <button
          type="button"
          className={cn('erp-doc-picker-trigger', selectedRow ? 'is-selected' : '')}
          onClick={() => { if (!disabled) setOpen(true) }}
          disabled={disabled}
          title={selectedRow ? '已选：' + summary + '（点击重新选单）' : placeholder}
          aria-label={selectedRow ? '已选源单据 ' + summary + '，点击重新选单' : '选单打开源单据列表'}
        >
          <Icon name={selectedRow ? 'check-circle' : 'link'} size={13} />
          <span className="erp-doc-picker-trigger-text">{selectedRow ? summary : placeholder}</span>
          <span className="erp-doc-picker-trigger-action">{pickText}</span>
        </button>
        {selectedRow && !disabled ? (
          <IconButton icon="x" label={clearLabel} title={clearLabel} onClick={() => { if (typeof onPick === 'function') onPick(null) }} />
        ) : null}
      </div>
      {hint ? <div className="erp-doc-picker-note">{hint}</div> : null}
      <DocumentPicker
        open={open}
        title={title}
        rows={list}
        columns={columns}
        loading={loading}
        initialKey={value}
        rowKey={rowKey}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        searchPlaceholder={searchPlaceholder}
        confirmText={confirmText}
        summaryOf={summaryOf}
        onPick={choose}
        onClose={() => setOpen(false)}
      />
    </div>
  )
}

export default DocumentPicker
