/**
 * 采购询价/比价：草稿 → 发送询价 → 供应商逐行报价（可覆盖）→ 比价选定 → 下推采购订单草稿。
 *
 * 列表与详情由 /purchase/inquiries 驱动；报价覆盖、比价最低价、选商与下推事务都在宿主，
 * 页面只按状态呈现可执行操作，宿主拒绝时把中文原因原样提示。比价矩阵按物料行横向对比
 * 全部供应商报价并标记每行最低价，选定供应商后可直接下推采购订单草稿。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import { useFocusDetail } from '../../focus.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton, Input,
  Modal, PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { useActionGate } from '../../action-visibility.js'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import { defaultDateOf, downloadCsv, labelOptions, newLine, useLookups, usePeriodGuard } from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'inquiry', label: '询价中' },
  { key: 'quoted', label: '已报价' },
  { key: 'selected', label: '已选定' },
  { key: 'converted', label: '已下推' },
  { key: 'cancelled', label: '已作废' },
]

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  inquiry: { label: '询价中', tone: 'amber' },
  quoted: { label: '已报价', tone: 'accent' },
  selected: { label: '已选定', tone: 'violet' },
  converted: { label: '已下推', tone: 'success' },
  cancelled: { label: '已作废', tone: 'neutral' },
}

const QUOTE_EDITABLE = ['inquiry', 'quoted']
const SELECTABLE = ['inquiry', 'quoted']
const CANCELLABLE = ['draft', 'inquiry', 'quoted', 'selected']

function statusMeta(status) {
  return STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function StatusTag(props) {
  const meta = statusMeta(props && props.status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function emptyForm(period) {
  return {
    id: 0,
    date: defaultDateOf(period),
    buyer: '',
    remark: '',
    lines: [newLine({ required_date: '', remark: '' })],
  }
}

function buildQuoteRows(lines, quotes, supplierId) {
  const existing = (Array.isArray(quotes) ? quotes : []).filter((quote) => Number(quote.supplier_id) === Number(supplierId))
  const byLine = new Map(existing.map((quote) => [Number(quote.line_id), quote]))
  return (Array.isArray(lines) ? lines : []).map((line) => {
    const quote = byLine.get(Number(line.id))
    return {
      line_id: line.id,
      material_code: line.material_code || '',
      material_name: line.material_name || '',
      material_spec: line.material_spec || '',
      unit: line.unit || '',
      qty: line.qty,
      price: quote ? String(quote.price === undefined || quote.price === null ? '' : quote.price) : '',
      tax_rate: quote ? String(quote.tax_rate) : '13',
      lead_days: quote ? String(quote.lead_days === undefined || quote.lead_days === null ? '' : quote.lead_days) : '',
      valid_until: quote ? (quote.valid_until || '') : '',
      remark: quote ? (quote.remark || '') : '',
    }
  })
}

function compareSuppliersOf(data) {
  const rows = data && Array.isArray(data.rows) ? data.rows : []
  const map = new Map()
  for (const row of rows) {
    for (const cell of Array.isArray(row.suppliers) ? row.suppliers : []) {
      if (!map.has(Number(cell.supplier_id))) {
        map.set(Number(cell.supplier_id), {
          supplier_id: Number(cell.supplier_id),
          supplier_code: cell.supplier_code || '',
          supplier_name: cell.supplier_name || '',
        })
      }
    }
  }
  const list = Array.from(map.values())
  const allIds = rows.map((row) => new Set((row.suppliers || []).map((cell) => Number(cell.supplier_id))))
  for (const supplier of list) {
    supplier.all_quoted = rows.length > 0 && allIds.every((ids) => ids.has(supplier.supplier_id))
  }
  return list
}

const QUOTE_LINE_COLUMNS = [
  { key: 'line', title: '行', width: 34 },
  { key: 'material', title: '物料', width: 200 },
  { key: 'qty', title: '数量', width: 84, align: 'right' },
  { key: 'price', title: '报价单价', width: 108 },
  { key: 'tax_rate', title: '税率%', width: 78 },
  { key: 'lead_days', title: '交期(天)', width: 88 },
  { key: 'valid_until', title: '有效期至', width: 132 },
  { key: 'remark', title: '备注', width: 150 },
]

export default function PurchaseInquiriesPage() {
  const { toast, confirm, navigate } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const lookups = useLookups({ materials: true, suppliers: true })

  // 草稿编辑 / 发送 / 删除；询价中与已报价可录入报价、比价与作废；已选定可下推；比价接口为 POST，同样要求写权限
  const canCreate = canWrite && !guard.currentClosed
  const canEditDraft = (row) => allow({ statuses: ['draft'] }, row)
  const canSend = (row) => allow({ statuses: ['draft'] }, row)
  const canDeleteDraft = (row) => allow({ statuses: ['draft'] }, row)
  const canQuote = (row) => allow({ statuses: QUOTE_EDITABLE }, row)
  const canCompare = (row) => allow({ statuses: [...QUOTE_EDITABLE, 'selected'] }, row)
  const canSelect = (row) => allow({ statuses: SELECTABLE }, row)
  const canConvert = (row) => allow({ statuses: ['selected'] }, row)
  const canCancel = (row) => allow({ statuses: CANCELLABLE }, row)

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/purchase/inquiries', { q: search, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const statusCounts = (summary && summary.status) || {}
  const tabItems = STATUS_TABS.map((item) => ({
    ...item,
    count: item.key === '' ? (Number(summary.count) || 0) : (Number(statusCounts[item.key]) || 0),
  }))

  const supplierOptions = useMemo(() => labelOptions(lookups.suppliers,
    (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.suppliers])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const [detailId, setDetailId] = useState(0)
  useFocusDetail('purchase-inquiries', setDetailId)
  const detailQuery = useQuery('/purchase/inquiries/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailSuppliers = detail && Array.isArray(detail.suppliers) ? detail.suppliers : []
  const detailQuotes = detail && Array.isArray(detail.quotes) ? detail.quotes : []

  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quoteSupplierId, setQuoteSupplierId] = useState('')
  const [quoteRows, setQuoteRows] = useState([])
  const [quoteError, setQuoteError] = useState('')

  const [compareOpen, setCompareOpen] = useState(false)
  const [compareRow, setCompareRow] = useState(null)
  const [compareLoading, setCompareLoading] = useState(false)
  const [compareError, setCompareError] = useState('')
  const [compareData, setCompareData] = useState(null)

  const openCreate = () => {
    setForm(emptyForm(guard.currentPeriod))
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const openEdit = (row, lines) => {
    setForm({
      id: row.id,
      date: row.date || defaultDateOf(guard.currentPeriod),
      buyer: row.buyer || '',
      remark: row.remark || '',
      lines: (lines || []).length
        ? lines.map((line) => newLine({
          material_id: String(line.material_id),
          qty: line.qty,
          required_date: line.required_date || '',
          remark: line.remark || '',
        }))
        : [newLine({ required_date: '', remark: '' })],
    })
    setDetailId(0)
    setFormError('')
    setFormOpen(true)
  }

  // 列表行不带物料行，编辑草稿前先取详情。
  const openEditRow = async (row) => {
    try {
      const data = await api.get('/purchase/inquiries/' + row.id)
      openEdit(data.row || row, Array.isArray(data.lines) ? data.lines : [])
    } catch (error) {
      toast(error && error.message ? error.message : '读取采购询价单失败', 'danger')
    }
  }

  const updateFormLine = (index, patch) => {
    setForm((current) => ({
      ...current,
      lines: current.lines.map((line, position) => (position === index ? { ...line, ...patch } : line)),
    }))
  }

  const addFormLine = () => {
    setForm((current) => ({ ...current, lines: [...current.lines, newLine({ required_date: '', remark: '' })] }))
  }

  const removeFormLine = (index) => {
    setForm((current) => ({ ...current, lines: current.lines.filter((_, position) => position !== index) }))
  }

  const save = async () => {
    if (!form.date) { setFormError('请选择询价日期。'); return }
    if (!String(form.buyer || '').trim()) { setFormError('请填写采购员。'); return }
    const validLines = (form.lines || []).filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('明细数量必须大于零。'); return }
    const badDate = validLines.find((line) => line.required_date && !/^\d{4}-\d{2}-\d{2}$/.test(String(line.required_date)))
    if (badDate) { setFormError('需求日期必须为 YYYY-MM-DD 格式。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        buyer: String(form.buyer).trim(),
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          required_date: line.required_date || undefined,
          remark: line.remark || undefined,
        })),
      }
      const result = form.id
        ? await api.put('/purchase/inquiries/' + form.id, payload)
        : await api.post('/purchase/inquiries', payload)
      const number = result && result.row ? result.row.number : ''
      toast((form.id ? '采购询价单已保存' : '采购询价单已创建') + (number ? '：' + number : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      if (detailId > 0) detailQuery.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runAction = async (row, action, options) => {
    const config = options || {}
    const ok = await confirm({
      title: config.title || '采购询价操作',
      description: config.description || '',
      confirmText: config.confirmText || '确定',
      danger: Boolean(config.danger),
    })
    if (!ok) return
    try {
      await api.post('/purchase/inquiries/' + row.id + '/' + action)
      toast(config.done || '操作成功', 'success')
      listQuery.reload()
      if (detailId > 0) detailQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '操作失败', 'danger')
    }
  }

  const removeInquiry = async (row) => {
    const ok = await confirm({
      title: '删除采购询价单',
      description: '确定删除草稿询价单 ' + row.number + ' 吗？删除后不可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/purchase/inquiries/' + row.id)
      toast('采购询价单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
    }
  }

  const sendInquiry = (row) => runAction(row, 'send', {
    title: '发送采购询价',
    description: '发送后询价单进入询价中状态，可以开始录入供应商报价；发送后不能再修改物料行。',
    confirmText: '发送询价',
    done: '采购询价单已发送',
  })

  const cancelInquiry = (row) => runAction(row, 'cancel', {
    title: '作废采购询价单',
    description: '确定作废 ' + row.number + ' 吗？作废后不能再录入报价或下推采购订单，记录保留可追溯。',
    confirmText: '作废询价单',
    danger: true,
    done: '采购询价单已作废',
  })

  const convertInquiry = async (row) => {
    const ok = await confirm({
      title: '下推采购订单草稿',
      description: '将按已选定的供应商「' + (row.selected_supplier_name || '—') + '」的报价生成采购订单草稿，' +
        '订单号由宿主生成，同一询价单只能下推一次。',
      confirmText: '下推采购订单',
    })
    if (!ok) return
    try {
      const result = await api.post('/purchase/inquiries/' + row.id + '/convert', {})
      const orderNumber = (result && result.order_number) || (result && result.row ? result.row.order_number : '')
      toast('已生成采购订单草稿' + (orderNumber ? '：' + orderNumber : ''), 'success')
      listQuery.reload()
      if (detailId > 0) detailQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '下推失败', 'danger')
    }
  }

  // 列表行直接报价时先取详情，避免用旧的空明细构造报价行
  const openQuote = async (supplierId, row) => {
    let source = detail
    if (row && (!source || Number(source.row && source.row.id) !== Number(row.id))) {
      try {
        source = await api.get('/purchase/inquiries/' + row.id)
        setDetailId(row.id)
      } catch (error) {
        toast(error && error.message ? error.message : '读取采购询价单失败', 'danger')
        return
      }
    }
    const nextSupplierId = supplierId ? String(supplierId) : ''
    setQuoteSupplierId(nextSupplierId)
    setQuoteRows(buildQuoteRows(source && source.lines, source && source.quotes, nextSupplierId))
    setQuoteError('')
    setQuoteOpen(true)
  }

  const closeQuote = () => {
    if (busy) return
    setQuoteOpen(false)
    setQuoteSupplierId('')
    setQuoteRows([])
    setQuoteError('')
  }

  const changeQuoteSupplier = (value) => {
    setQuoteSupplierId(value)
    setQuoteRows(buildQuoteRows(detailLines, detailQuotes, value))
    setQuoteError('')
  }

  const updateQuoteRow = (index, patch) => {
    setQuoteRows((current) => current.map((row, position) => (position === index ? { ...row, ...patch } : row)))
  }

  const saveQuotes = async () => {
    if (!detailRow) return
    if (!quoteSupplierId) { setQuoteError('请选择报价供应商。'); return }
    if (!quoteRows.length) { setQuoteError('询价单没有物料行，无法录入报价。'); return }
    for (const row of quoteRows) {
      if (String(row.price).trim() === '') { setQuoteError('请填写「' + (row.material_code || row.material_name) + '」的报价单价。'); return }
      if (!(Number(row.price) >= 0)) { setQuoteError('报价单价不能为负数。'); return }
      const taxRate = Number(row.tax_rate)
      if (!(taxRate >= 0 && taxRate <= 100)) { setQuoteError('税率应在 0 到 100 之间。'); return }
      if (String(row.lead_days).trim() !== '' && !(Number(row.lead_days) >= 0)) { setQuoteError('交货天数不能为负数。'); return }
      if (row.valid_until && !/^\d{4}-\d{2}-\d{2}$/.test(String(row.valid_until))) { setQuoteError('报价有效期必须为 YYYY-MM-DD 格式。'); return }
    }
    setBusy(true)
    setQuoteError('')
    try {
      await api.post('/purchase/inquiries/' + detailRow.id + '/quotes', {
        supplier_id: Number(quoteSupplierId),
        lines: quoteRows.map((row) => ({
          line_id: Number(row.line_id),
          price: Number(row.price),
          tax_rate: Number(row.tax_rate),
          lead_days: Number(row.lead_days) || 0,
          valid_until: row.valid_until || '',
          remark: row.remark || '',
        })),
      })
      toast('供应商报价已保存：' + (quoteSupplierId ? '已覆盖该供应商全部物料行报价' : ''), 'success')
      setQuoteOpen(false)
      setQuoteSupplierId('')
      setQuoteRows([])
      listQuery.reload()
      detailQuery.reload()
    } catch (error) {
      setQuoteError(error && error.message ? error.message : '保存报价失败')
    } finally {
      setBusy(false)
    }
  }

  const openCompare = async (row) => {
    const target = row || detailRow
    if (!target) return
    setCompareRow(target)
    setCompareOpen(true)
    setCompareLoading(true)
    setCompareError('')
    setCompareData(null)
    if (detailId !== Number(target.id)) setDetailId(target.id)
    try {
      const data = await api.post('/purchase/inquiries/' + target.id + '/compare', {})
      setCompareData(data)
    } catch (error) {
      setCompareError(error && error.message ? error.message : '加载比价明细失败')
    } finally {
      setCompareLoading(false)
    }
  }

  const closeCompare = () => {
    setCompareOpen(false)
    setCompareRow(null)
    setCompareData(null)
    setCompareError('')
  }

  const selectSupplier = async (supplierId, supplierName) => {
    const target = compareRow || detailRow
    if (!target) return
    const ok = await confirm({
      title: '选定供应商',
      description: '将选定「' + (supplierName || supplierId) + '」作为询价单 ' + target.number +
        ' 的供应商；选定后不能再修改报价，可继续下推采购订单草稿。',
      confirmText: '选定供应商',
    })
    if (!ok) return
    try {
      await api.post('/purchase/inquiries/' + target.id + '/select', { supplier_id: Number(supplierId) })
      toast('已选定供应商：' + (supplierName || supplierId), 'success')
      closeCompare()
      listQuery.reload()
      detailQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '选定供应商失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的采购询价单', 'warning'); return }
    downloadCsv('采购询价-' + defaultDateOf(guard.currentPeriod) + '.csv',
      ['询价单号', '询价日期', '期间', '采购员', '物料行数', '报价数', '供应商数', '状态', '选定供应商', '关联采购订单', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.buyer || '', row.line_count, row.quote_count, row.supplier_count,
        statusMeta(row.status).label, row.selected_supplier_name || '', row.order_number || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张采购询价单', 'success')
  }

  const columns = [
    { key: 'number', title: '询价单号', width: 142, optional: false, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '询价日期', width: 96, optional: false, render: (row) => date(row.date) },
    { key: 'buyer', title: '采购员', width: 84, optional: false, render: (row) => row.buyer || <span className="erp-dim">—</span> },
    {
      key: 'line_count', title: '物料行数', width: 92, align: 'right', optional: false,
      render: (row) => <span className="erp-num">{qty(row.line_count, 0)}</span>,
    },
    { key: 'status', title: '状态', width: 88, align: 'center', optional: false, render: (row) => <StatusTag status={row.status} /> },
    {
      key: 'quote_count', title: '报价数', width: 100, align: 'right', optional: false,
      render: (row) => <span className="erp-num">{qty(row.quote_count, 0)}<span className="erp-small erp-muted"> · {qty(row.supplier_count, 0)} 家</span></span>,
    },
    {
      key: 'selected_supplier_name', title: '选定供应商', width: 150, optional: true,
      render: (row) => (row.selected_supplier_name
        ? <span>{row.selected_supplier_name}</span>
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'order_number', title: '采购订单', width: 138, optional: true,
      render: (row) => (row.order_number
        ? <span className="erp-strong">{row.order_number}</span>
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'actions', title: '操作', width: 232, align: 'center', optional: false,
      render: (row) => {
        const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
        if (canEditDraft(row)) items.push({ key: 'edit', label: '编辑草稿', onClick: () => openEditRow(row) })
        if (canSend(row)) items.push({ key: 'send', label: '发送询价', onClick: () => sendInquiry(row) })
        if (canDeleteDraft(row)) items.push({ key: 'delete', label: '删除草稿', danger: true, onClick: () => removeInquiry(row) })
        if (canQuote(row)) items.push({ key: 'quote', label: '录入报价', onClick: () => openQuote('', row) })
        if (canCompare(row)) items.push({ key: 'compare', label: '比价明细', onClick: () => openCompare(row) })
        if (canConvert(row)) items.push({ key: 'convert', label: '下推采购订单', shortLabel: '下推', onClick: () => convertInquiry(row) })
        if (row.status === 'converted') {
          items.push({ key: 'order', label: '去采购订单', onClick: () => navigate('purchase-orders') })
        }
        if (row.status !== 'draft' && canCancel(row)) {
          items.push({ key: 'cancel', label: '作废询价', danger: true, onClick: () => cancelInquiry(row) })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const detailLineColumns = [
    { key: 'line', title: '行', width: 36, render: (row, index) => index + 1 },
    { key: 'material', title: '物料', width: 220, render: (row) => ((row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—')) },
    { key: 'material_spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
    { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
    { key: 'qty', title: '数量', width: 88, align: 'right', render: (row) => qty(row.qty) },
    { key: 'required_date', title: '需求日期', width: 104, render: (row) => (row.required_date ? date(row.required_date) : '—') },
    { key: 'quote_count', title: '报价数', width: 76, align: 'right', render: (row) => qty(row.quote_count, 0) },
    { key: 'remark', title: '备注', width: 160, render: (row) => row.remark || '—' },
  ]

  const supplierColumns = [
    { key: 'supplier', title: '供应商', width: 200, render: (row) => ((row.supplier_code ? row.supplier_code + ' ' : '') + (row.supplier_name || '—')) },
    {
      key: 'quote_count', title: '报价行数', width: 100, align: 'right',
      render: (row) => <span className="erp-num">{qty(row.quote_count, 0)} / {qty(row.line_count, 0)}</span>,
    },
    { key: 'amount', title: '未税金额', width: 120, align: 'right', render: (row) => <span className="erp-num">{money(row.amount)}</span> },
    { key: 'total', title: '含税金额', width: 128, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    {
      key: 'state', title: '状态', width: 100, align: 'center',
      render: (row) => (row.selected
        ? <Badge tone="success">已选定</Badge>
        : row.all_quoted
          ? <Badge tone="neutral">已报全</Badge>
          : <Badge tone="amber">缺行</Badge>),
    },
    {
      key: 'actions', title: '操作', width: 150, align: 'center',
      render: (row) => {
        const items = []
        if (canQuote(detailRow)) {
          items.push({ key: 'quote', label: '录入报价', onClick: () => openQuote(row.supplier_id) })
        }
        if (row.all_quoted && canSelect(detailRow) && !row.selected) {
          items.push({ key: 'select', label: '选定供应商', onClick: () => selectSupplier(row.supplier_id, row.supplier_name) })
        }
        return <RowActions items={items} />
      },
    },
  ]

  const compareSuppliers = compareSuppliersOf(compareData)
  const compareSummary = (compareData && compareData.summary) ? compareData.summary : {}
  const compareRows = (compareData && Array.isArray(compareData.rows)) ? compareData.rows : []
  const canSelectInCompare = Boolean(compareRow) && canSelect(compareRow)

  const openDetail = (row) => {
    setDetailId(row.id)
  }

  return (
    <div>
      <PageHeader
        title="采购询价"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(guard.currentPeriod) +
          ' · 询价比价选定供应商后下推采购订单草稿'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增采购询价单">新增询价单</Button> : null}
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder="搜索询价单号、采购员或备注" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFilter(setFrom)(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => changeFilter(setTo)(event.target.value)} ariaLabel="结束日期" /></div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张 · 物料行 {qty(summary.line_count, 0)} · 报价 {qty(summary.quote_count, 0)} 条</span>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={openDetail}
          footer={total > 0
            ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            : undefined}
          emptyTitle="没有匹配的采购询价单"
          emptyDescription="调整筛选条件，或新建一张询价单：发送给供应商报价，比价选定后再下推采购订单草稿。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增询价单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑采购询价单' : '新增采购询价单'}
        subtitle="填写采购员与物料行；保存为草稿后发送询价，发送后物料行不能再修改。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '保存草稿'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="询价日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="采购员" required><Input value={form.buyer} onChange={(event) => setForm({ ...form, buyer: event.target.value })} placeholder="如 赵刚" /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="询价范围或交期要求" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>询价物料</div>
            <div className="erp-table-wrap" style={{ marginTop: 10 }}>
              <div className="erp-table-scroll">
                <table className="erp-voucher-lines">
                  <thead>
                    <tr>
                      <th style={{ width: 34 }}>行</th>
                      <th style={{ width: 240 }}>物料</th>
                      <th style={{ width: 110 }}>数量</th>
                      <th style={{ width: 150 }}>需求日期</th>
                      <th>备注</th>
                      <th style={{ width: 34 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {(form.lines || []).length ? form.lines.map((line, index) => (
                      <tr key={line.key || index}>
                        <td style={{ textAlign: 'center', color: 'var(--ink-4)' }}>{index + 1}</td>
                        <td>
                          <Select
                            size="sm"
                            value={line.material_id === undefined || line.material_id === null ? '' : line.material_id}
                            onChange={(event) => updateFormLine(index, { material_id: event.target.value })}
                            options={labelOptions(lookups.materials, (row) => (row.code ? row.code + ' ' : '') + row.name)}
                            placeholder="选择物料"
                          />
                        </td>
                        <td><Input size="sm" className="is-num" type="number" step="0.01" min="0" value={line.qty} onChange={(event) => updateFormLine(index, { qty: event.target.value })} ariaLabel="数量" /></td>
                        <td><Input size="sm" type="date" value={line.required_date || ''} onChange={(event) => updateFormLine(index, { required_date: event.target.value })} ariaLabel="需求日期" /></td>
                        <td><Input size="sm" value={line.remark || ''} onChange={(event) => updateFormLine(index, { remark: event.target.value })} placeholder="规格或交货要求" ariaLabel="备注" /></td>
                        <td style={{ textAlign: 'center' }}><IconButton icon="trash" label="删除物料行" size={13} danger onClick={() => removeFormLine(index)} /></td>
                      </tr>
                    )) : (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-3)', padding: '22px 10px', fontSize: 12 }}>还没有物料行，点击下方按钮添加。</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-row" style={{ marginTop: 8 }}>
              <Button size="xs" icon="plus" onClick={addFormLine}>添加物料行</Button>
              <span className="erp-small erp-muted">报价由供应商按物料行逐行填写，页面在录入报价时校验单价、税率与交期。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '采购询价单详情'}
        subtitle={detailRow
          ? (detailRow.buyer || '—') + ' · ' + statusMeta(detailRow.status).label +
            (detailRow.selected_supplier_name ? ' · 选定 ' + detailRow.selected_supplier_name : '')
          : '正在读取采购询价单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {canEditDraft(detailRow) ? <Button icon="edit" onClick={() => openEdit(detailRow, detailLines)}>编辑草稿</Button> : null}
            {canDeleteDraft(detailRow) ? <Button icon="trash" variant="outline" onClick={() => removeInquiry(detailRow)}>删除</Button> : null}
            {canSend(detailRow) ? <Button icon="send" variant="primary" onClick={() => sendInquiry(detailRow)}>发送询价</Button> : null}
            {canQuote(detailRow) ? <Button icon="message" onClick={() => openQuote('')}>录入报价</Button> : null}
            {canCompare(detailRow) ? <Button icon="chart-bar" onClick={() => openCompare(detailRow)}>比价明细</Button> : null}
            {canCancel(detailRow) && detailRow.status !== 'draft' ? <Button icon="x-circle" variant="outline" onClick={() => cancelInquiry(detailRow)}>作废</Button> : null}
            {canConvert(detailRow) ? <Button icon="clipboard" variant="primary" onClick={() => convertInquiry(detailRow)}>下推采购订单…</Button> : null}
            {detailRow.status === 'converted' ? (
              <>
                <span className="erp-small erp-muted" style={{ marginLeft: 'auto' }}>已生成采购订单：{detailRow.order_number || '—'}</span>
                <Button icon="clipboard" onClick={() => { setDetailId(0); navigate('purchase-orders') }}>去采购订单</Button>
              </>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取采购询价单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '询价单号', value: detailRow.number },
              { label: '询价日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '采购员', value: detailRow.buyer || '—' },
              { label: '状态', value: <StatusTag status={detailRow.status} /> },
              { label: '物料行数', value: qty(detailRow.line_count, 0) },
              { label: '报价条数', value: qty(detailRow.quote_count, 0) + '（' + qty(detailRow.supplier_count, 0) + ' 家供应商）' },
              { label: '选定供应商', value: detailRow.selected_supplier_name || '—' },
              { label: '关联采购订单', value: detailRow.order_number || '—' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>询价物料（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={detailLineColumns} loading={false} selectable={false} filterable={false} />
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <span className="erp-small erp-strong">供应商报价（{detailSuppliers.length} 家）</span>
              {canQuote(detailRow)
                ? <Button size="xs" icon="plus" onClick={() => openQuote('')}>录入供应商报价</Button>
                : null}
            </div>
            <DataTable
              dense
              rows={detailSuppliers}
              rowKey="supplier_id"
              columns={supplierColumns}
              loading={false}
              selectable={false}
              filterable={false}
              emptyTitle="还没有供应商报价"
              emptyDescription={canQuote(detailRow)
                ? '点击「录入供应商报价」，按供应商一次填齐全部物料行的价格、税率、交期与有效期。'
                : '询价单发送后即可录入供应商报价。'}
            />
          </>
        ) : <ErrorBlock error="未返回采购询价单数据" />}
      </Drawer>

      <Modal
        open={quoteOpen}
        size="xl"
        title="录入供应商报价"
        onClose={closeQuote}
        footer={(
          <>
            <Button variant="ghost" onClick={closeQuote} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={saveQuotes} busy={busy} disabled={!quoteSupplierId}>保存报价</Button>
          </>
        )}
      >
        {quoteError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{quoteError}</div> : null}
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="info" size={14} />
          <span>一次录入选定供应商对全部物料行的报价；同一供应商重复提交会覆盖旧报价。已选定供应商后不能再修改报价。</span>
        </div>
        <FormGrid columns={2}>
          <Field label="报价供应商" required>
            <Select value={quoteSupplierId} onChange={(event) => changeQuoteSupplier(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="选择供应商" />
          </Field>
          <Field label="报价说明">
            <span className="erp-small erp-muted">按物料行填写单价、税率、交期与有效期；单价与税率由宿主再次校验。</span>
          </Field>
        </FormGrid>
        <div className="erp-divider" />
        {quoteSupplierId ? (
          <div className="erp-table-wrap">
            <div className="erp-table-scroll">
              <table className="erp-voucher-lines">
                <thead>
                  <tr>
                    {QUOTE_LINE_COLUMNS.map((column) => (
                      <th key={column.key} style={column.width ? { width: column.width } : undefined} className={column.align === 'right' ? 'erp-th-num' : ''}>{column.title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {quoteRows.map((row, index) => (
                    <tr key={row.line_id}>
                      <td style={{ textAlign: 'center', color: 'var(--ink-4)' }}>{index + 1}</td>
                      <td>
                        <span className="erp-strong">{row.material_code || '—'}</span> {row.material_name}
                        {row.material_spec ? <span className="erp-small erp-muted"> · {row.material_spec}</span> : null}
                      </td>
                      <td className="erp-right erp-num">{qty(row.qty)}{row.unit ? ' ' + row.unit : ''}</td>
                      <td><Input size="sm" className="is-num" type="number" step="0.01" min="0" value={row.price} onChange={(event) => updateQuoteRow(index, { price: event.target.value })} ariaLabel="报价单价" /></td>
                      <td><Input size="sm" className="is-num" type="number" step="0.01" min="0" max="100" value={row.tax_rate} onChange={(event) => updateQuoteRow(index, { tax_rate: event.target.value })} ariaLabel="税率" /></td>
                      <td><Input size="sm" className="is-num" type="number" step="1" min="0" value={row.lead_days} onChange={(event) => updateQuoteRow(index, { lead_days: event.target.value })} ariaLabel="交货天数" /></td>
                      <td><Input size="sm" type="date" value={row.valid_until} onChange={(event) => updateQuoteRow(index, { valid_until: event.target.value })} ariaLabel="报价有效期" /></td>
                      <td><Input size="sm" value={row.remark} onChange={(event) => updateQuoteRow(index, { remark: event.target.value })} placeholder="付款或交期约定" ariaLabel="备注" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="erp-warning-box is-info"><Icon name="truck" size={14} /><span>先选择报价供应商，页面会带出该供应商已有报价并列出全部物料行。</span></div>
        )}
      </Modal>

      <Modal
        open={compareOpen}
        size="xl"
        title="比价明细"
        onClose={closeCompare}
        footer={(
          <>
            <Button variant="ghost" onClick={closeCompare}>关闭</Button>
            {compareRow && canConvert(compareRow) ? (
              <Button icon="clipboard" variant="primary" onClick={() => { closeCompare(); convertInquiry(compareRow) }}>下推采购订单…</Button>
            ) : null}
          </>
        )}
      >
        {compareError ? <ErrorBlock error={compareError} onRetry={() => openCompare(compareRow)} /> : compareLoading ? (
          <div className="erp-loading"><span className="erp-spinner" />正在汇总比价明细…</div>
        ) : compareRows.length ? (
          <>
            <div className="erp-row" style={{ gap: 16, marginBottom: 10 }}>
              <span className="erp-small erp-muted">物料行 <b>{qty(compareSummary.line_count, 0)}</b></span>
              <span className="erp-small erp-muted">参与供应商 <b>{qty(compareSummary.supplier_count, 0)}</b> 家</span>
              <span className="erp-small erp-muted">已报价行 <b>{qty(compareSummary.quoted_line_count, 0)}</b></span>
              <span className="erp-small erp-muted">预计最低含税合计 <b className="erp-num">{money(compareSummary.best_total)}</b></span>
            </div>
            <div className="erp-table-wrap">
              <div className="erp-table-scroll">
                <table className="erp-voucher-lines">
                  <thead>
                    <tr>
                      <th style={{ width: 34 }}>行</th>
                      <th style={{ width: 200 }}>物料</th>
                      <th style={{ width: 90 }} className="erp-th-num">数量</th>
                      {compareSuppliers.map((supplier) => (
                        <th key={supplier.supplier_id} style={{ minWidth: 158 }}>
                          <div>{supplier.supplier_name}</div>
                          <div className="erp-small erp-muted">{supplier.supplier_code}</div>
                          {canSelectInCompare && supplier.all_quoted ? (
                            <div style={{ marginTop: 4 }}>
                              <Button size="xs" variant="soft" onClick={() => selectSupplier(supplier.supplier_id, supplier.supplier_name)}>选定该供应商</Button>
                            </div>
                          ) : null}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {compareRows.map((row, index) => (
                      <tr key={row.line_id}>
                        <td style={{ textAlign: 'center', color: 'var(--ink-4)' }}>{index + 1}</td>
                        <td>
                          <span className="erp-strong">{row.material_code || '—'}</span> {row.material_name}
                          {row.material_spec ? <div className="erp-small erp-muted">{row.material_spec}</div> : null}
                          {row.required_date ? <div className="erp-small erp-dim">需求 {date(row.required_date)}</div> : null}
                        </td>
                        <td className="erp-right erp-num">{qty(row.qty)}{row.unit ? ' ' + row.unit : ''}</td>
                        {compareSuppliers.map((supplier) => {
                          const cell = (row.suppliers || []).find((item) => Number(item.supplier_id) === supplier.supplier_id)
                          return (
                            <td key={supplier.supplier_id}>
                              {cell ? (
                                <div>
                                  <div className="erp-row" style={{ gap: 5 }}>
                                    <b className="erp-num">{money(cell.price)}</b>
                                    {cell.best ? <Badge tone="success">最低</Badge> : null}
                                    {cell.selected ? <Badge tone="violet">已选</Badge> : null}
                                  </div>
                                  <div className="erp-small erp-muted">税率 {qty(cell.tax_rate)}% · 交期 {qty(cell.lead_days, 0)} 天</div>
                                  {cell.valid_until ? <div className="erp-small erp-dim">有效至 {date(cell.valid_until)}</div> : null}
                                </div>
                              ) : <span className="erp-dim">未报价</span>}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {compareRow && compareRow.status === 'selected' ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="check-circle" size={14} />
                <span>已选定供应商「{compareRow.selected_supplier_name || '—'}」，不能再修改报价；可下推采购订单草稿。</span>
              </div>
            ) : (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="info" size={14} />
                <span>标记「最低」的是该物料行的最低报价；选定供应商要求该供应商对全部物料行都有报价。</span>
              </div>
            )}
          </>
        ) : <ErrorBlock error="询价单还没有可对比的供应商报价" />}
      </Modal>
    </div>
  )
}
