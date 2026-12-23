/**
 * 订单变更：销售订单 / 采购订单 / 生产订单的变更单与变更前后对比。
 *
 * 类型页签切换三种源订单；新建变更先选源订单并加载当前头与明细，编辑交期、数量、单价、
 * 备注等可变更字段后保存为草稿，提交 → 批准 → 应用由宿主状态机推进。详情按服务端返回的
 * 差异结构展示头字段“变更前 / 变更后”与明细新增、删除、修改（数量 / 单价 / 金额）对比。
 * 应用在宿主事务内回写原订单并校验已关闭、已结账与已执行数量，应用后不可重复应用。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton,
  Input, LoadingBlock, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, money, qty, statusLabel, statusTone, today } from '../../format.js'
import { downloadCsv, usePeriodGuard } from '../supply/kit.jsx'

const FALLBACK_TYPES = [
  { id: 'sales_order', label: '销售订单' },
  { id: 'purchase_order', label: '采购订单' },
  { id: 'work_order', label: '生产订单' },
]

const FALLBACK_STATUSES = [
  { id: 'draft', label: '草稿' },
  { id: 'submitted', label: '已提交' },
  { id: 'approved', label: '已批准' },
  { id: 'rejected', label: '已驳回' },
  { id: 'applied', label: '已应用' },
  { id: 'cancelled', label: '已作废' },
]

const FALLBACK_PRIORITIES = [
  { id: 'normal', label: '普通' },
  { id: 'high', label: '加急' },
  { id: 'urgent', label: '特急' },
]

const STATUS_TONES = {
  draft: 'neutral',
  submitted: 'amber',
  approved: 'accent',
  rejected: 'danger',
  applied: 'success',
  cancelled: 'neutral',
}

const TYPE_TONES = {
  sales_order: 'accent',
  purchase_order: 'sky',
  work_order: 'violet',
}

const KIND_LABELS = { added: '新增', removed: '删除', modified: '修改', unchanged: '未变' }
const KIND_TONES = { added: 'success', removed: 'danger', modified: 'amber', unchanged: 'neutral' }

const ORDER_ENDPOINTS = {
  sales_order: '/sales/orders',
  purchase_order: '/purchase/orders',
  work_order: '/production/work-orders',
}

/** 源订单类型对应的 ERP 页面 id：详情里的「查看源订单」跳转到对应列表页。 */
const SOURCE_PAGE = {
  sales_order: 'sales-orders',
  purchase_order: 'purchase-orders',
  work_order: 'work-orders',
}

let lineSeed = 0

const DATE_FIELDS = new Set(['delivery_date', 'arrival_date', 'plan_start', 'plan_end'])
const MONEY_FIELDS = new Set(['amount', 'tax_amount', 'total', 'price', 'unit_cost'])
const QTY_FIELDS = new Set(['qty', 'required_qty'])
const PRIORITY_LABELS = { normal: '普通', high: '加急', urgent: '特急' }

function labelOf(list, id, fallback = '—') {
  const found = (Array.isArray(list) ? list : []).find((item) => item.id === id)
  return found ? found.label : (id || fallback)
}

function metaListOf(meta, key, fallback) {
  const list = meta && Array.isArray(meta[key]) ? meta[key].filter((item) => item && item.id) : []
  return list.length ? list : fallback
}

function displayDiffValue(field, value) {
  if (value === undefined || value === null || value === '') return '—'
  if (MONEY_FIELDS.has(field)) return money(value)
  if (QTY_FIELDS.has(field)) return qty(Number(value))
  if (DATE_FIELDS.has(field)) return date(value)
  if (field === 'priority') return PRIORITY_LABELS[value] || value
  return String(value)
}

function detailValueOf(type, field, value) {
  if (value === undefined || value === null || value === '') return '—'
  if (type === 'work_order' && field === 'priority') return PRIORITY_LABELS[value] || value
  if (DATE_FIELDS.has(field)) return date(value)
  if (MONEY_FIELDS.has(field)) return money(value)
  if (QTY_FIELDS.has(field)) return qty(Number(value))
  return String(value)
}

function sourceLabelOf(type, row) {
  if (!row) return ''
  const party = type === 'sales_order' ? (row.customer_name || row.customer_short_name)
    : type === 'purchase_order' ? (row.supplier_name || row.supplier_short_name)
      : (row.material_code ? row.material_code + ' ' + (row.material_name || '') : row.material_name)
  return row.number + (party ? ' · ' + party : '') + ' · ' + statusLabel(row.status)
}

function LineFields(props) {
  const { kind, fields } = props || {}
  if (!fields || !fields.length) return <span className="erp-dim">无字段变化</span>
  if (kind === 'unchanged') return <span className="erp-dim">数量 / 单价 / 备注均未变化</span>
  return (
    <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '4px 12px' }}>
      {fields.map((item) => (
        <span key={item.field} className="erp-small">
          <span className="erp-muted">{item.label}：</span>
          {kind === 'added' ? null : <span>{displayDiffValue(item.field, item.before)}</span>}
          {kind === 'added' ? null : <span className="erp-muted"> → </span>}
          {kind === 'removed' ? null : <span className="erp-strong">{displayDiffValue(item.field, item.after)}</span>}
        </span>
      ))}
    </span>
  )
}

function stopClick(event) {
  event.stopPropagation()
}

export default function OrderChangesPage() {
  const { toast, confirm, navigate } = useErp()
  const guard = usePeriodGuard()
  // 变更单本身不记会计期间：提交 / 审批 / 作废只受状态与写权限约束；应用时单独校验源订单期间与当前期间
  const { allow, canWrite } = useActionGate({ closedOf: () => false })

  const [orderType, setOrderType] = useState('sales_order')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const metaQuery = useQuery('/order-changes/meta')
  const types = metaListOf(metaQuery.data, 'types', FALLBACK_TYPES)
  const statuses = metaListOf(metaQuery.data, 'statuses', FALLBACK_STATUSES)
  const priorities = metaListOf(metaQuery.data, 'priorities', FALLBACK_PRIORITIES)

  const listQuery = useQuery('/order-changes', {
    orderType, status, q: search, page, pageSize,
  })
  const rows = listQuery.data && Array.isArray(listQuery.data.rows) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = listQuery.data && listQuery.data.summary ? listQuery.data.summary : {}
  const byType = summary && summary.by_type ? summary.by_type : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [formBusy, setFormBusy] = useState(false)
  const [sourceLoading, setSourceLoading] = useState(false)
  const [sourceRow, setSourceRow] = useState(null)
  const [detailId, setDetailId] = useState(0)
  const [actionId, setActionId] = useState(0)
  const [opinion, setOpinion] = useState(null)
  const [opinionText, setOpinionText] = useState('')
  const [opinionBusy, setOpinionBusy] = useState(false)

  const detailQuery = useQuery('/order-changes/' + detailId, {}, { enabled: detailId > 0 })

  // 新建变更时的源订单下拉：三种订单各自按需加载，避免列表页做无谓的主数据请求
  const salesQuery = useQuery('/sales/orders', { pageSize: 300 }, { enabled: formOpen })
  const purchaseQuery = useQuery('/purchase/orders', { pageSize: 300 }, { enabled: formOpen })
  const workQuery = useQuery('/production/work-orders', { pageSize: 300 }, { enabled: formOpen })
  const materialsQuery = useQuery('/basedata/materials', { pageSize: 1000 }, {
    enabled: formOpen && Boolean(form) && form.order_type !== 'work_order',
  })

  const sourceOrders = useMemo(() => {
    const list = form && form.order_type === 'purchase_order'
      ? (purchaseQuery.data && purchaseQuery.data.rows)
      : form && form.order_type === 'work_order'
        ? (workQuery.data && workQuery.data.rows)
        : (salesQuery.data && salesQuery.data.rows)
    return Array.isArray(list) ? list : []
  }, [form && form.order_type, salesQuery.data, purchaseQuery.data, workQuery.data])
  // 源订单下拉排除已关闭订单：已关闭订单不能发起变更（宿主同样拒绝）
  const selectableSourceOrders = useMemo(
    () => sourceOrders.filter((row) => String(row.status || '') !== 'closed'),
    [sourceOrders],
  )

  const materials = materialsQuery.data && Array.isArray(materialsQuery.data.rows) ? materialsQuery.data.rows : []
  const materialOptions = useMemo(() => materials.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.name || ''),
  })), [materials])
  const materialMap = useMemo(() => {
    const map = new Map()
    for (const row of materials) map.set(String(row.id), row)
    return map
  }, [materials])

  const reloadAll = () => {
    listQuery.reload()
    if (detailId) detailQuery.reload()
  }

  const changeTypeTab = (value) => {
    setOrderType(value)
    setStatus('')
    setPage(1)
  }

  const openForm = () => {
    setForm({
      order_type: orderType,
      order_id: '',
      title: '',
      reason: '',
      header: {},
      lines: [],
    })
    setSourceRow(null)
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (formBusy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
    setSourceRow(null)
  }

  const applySourceDetail = (type, data) => {
    const header = (data && data.row) ? data.row : {}
    const lines = type === 'work_order'
      ? (data && Array.isArray(data.materials) ? data.materials : [])
      : (data && Array.isArray(data.lines) ? data.lines : [])
    const editableHeader = type === 'purchase_order'
      ? { arrival_date: header.arrival_date || '', buyer: header.buyer || '', remark: header.remark || '' }
      : type === 'work_order'
        ? {
          qty: header.qty === undefined ? '' : String(header.qty),
          plan_start: header.plan_start || '',
          plan_end: header.plan_end || '',
          workshop: header.workshop || '',
          priority: header.priority || 'normal',
          remark: header.remark || '',
        }
        : { delivery_date: header.delivery_date || '', salesman: header.salesman || '', remark: header.remark || '' }
    const formLines = type === 'work_order'
      ? lines.map((line) => ({
        key: 'line-' + line.id,
        line_id: Number(line.id),
        material_id: Number(line.material_id),
        material_code: line.code || line.material_code || '',
        material_name: line.name || line.material_name || '',
        required_qty: line.required_qty === undefined ? '' : String(line.required_qty),
        unit_cost: line.unit_cost === undefined ? '' : String(line.unit_cost),
        issued_qty: Number(line.issued_qty) || 0,
      }))
      : lines.map((line) => ({
        key: 'line-' + line.id,
        line_id: Number(line.id),
        material_id: Number(line.material_id),
        material_code: line.material_code || '',
        material_name: line.material_name || '',
        qty: line.qty === undefined ? '' : String(line.qty),
        price: line.price === undefined ? '' : String(line.price),
        tax_rate: line.tax_rate === undefined ? '13' : String(line.tax_rate),
        remark: line.remark || '',
        executed: Math.max(Number(line.delivered_qty) || 0, Number(line.received_qty) || 0, Number(line.invoiced_qty) || 0),
      }))
    setSourceRow(header)
    setForm((prev) => prev ? { ...prev, header: editableHeader, lines: formLines } : prev)
  }

  const selectOrder = async (orderId) => {
    setFormError('')
    setForm((prev) => (prev ? { ...prev, order_id: orderId, header: {}, lines: [] } : prev))
    setSourceRow(null)
    if (!orderId || !form) return
    setSourceLoading(true)
    try {
      const data = await api.get(ORDER_ENDPOINTS[form.order_type] + '/' + orderId)
      applySourceDetail(form.order_type, data)
    } catch (error) {
      setFormError(error.message || '读取源订单失败')
    } finally {
      setSourceLoading(false)
    }
  }

  const switchFormType = (type) => {
    setForm((prev) => prev ? { ...prev, order_type: type, order_id: '', header: {}, lines: [] } : prev)
    setSourceRow(null)
    setFormError('')
  }

  const updateHeader = (field, value) => {
    setForm((prev) => (prev ? { ...prev, header: { ...prev.header, [field]: value } } : prev))
  }

  const updateLine = (index, patch) => {
    setForm((prev) => {
      if (!prev) return prev
      return { ...prev, lines: prev.lines.map((line, position) => (position === index ? { ...line, ...patch } : line)) }
    })
  }

  const changeLineMaterial = (index, materialId) => {
    const material = materialMap.get(String(materialId))
    updateLine(index, {
      material_id: materialId,
      material_code: material ? material.code : '',
      material_name: material ? material.name : '',
      tax_rate: material && material.tax_rate !== undefined ? String(material.tax_rate) : '13',
    })
  }

  const addLine = () => {
    lineSeed += 1
    setForm((prev) => (prev ? {
      ...prev,
      lines: [...prev.lines, {
        key: 'new-' + Date.now() + '-' + lineSeed,
        line_id: null,
        material_id: '',
        material_code: '',
        material_name: '',
        qty: '',
        price: '',
        tax_rate: '13',
        remark: '',
        executed: 0,
      }],
    } : prev))
  }

  const removeLine = (index) => {
    setForm((prev) => (prev ? { ...prev, lines: prev.lines.filter((line, position) => position !== index) } : prev))
  }

  const submitForm = async () => {
    if (!form) return
    if (!form.order_id) { setFormError('请选择要变更的源订单。'); return }
    if (!String(form.title || '').trim()) { setFormError('请填写变更标题。'); return }
    if (form.order_type === 'sales_order' || form.order_type === 'purchase_order') {
      if (!form.lines.length) { setFormError('变更后的订单至少要保留一行明细。'); return }
      for (let index = 0; index < form.lines.length; index += 1) {
        const line = form.lines[index]
        if (!line.material_id) { setFormError('第 ' + (index + 1) + ' 行明细请选择物料。'); return }
        if (!(Number(line.qty) > 0)) { setFormError('第 ' + (index + 1) + ' 行明细数量必须大于零。'); return }
        if (Number(line.price) < 0 || line.price === '') { setFormError('第 ' + (index + 1) + ' 行明细单价不能为空或负数。'); return }
      }
    } else {
      if (!(Number(form.header.qty) > 0)) { setFormError('变更后的生产订单计划数量必须大于零。'); return }
      if (!form.lines.length) { setFormError('生产订单没有可调整的 BOM 用料明细。'); return }
    }
    const payload = {
      order_type: form.order_type,
      order_id: Number(form.order_id),
      title: String(form.title).trim(),
      reason: form.reason || undefined,
      header: form.order_type === 'work_order'
        ? {
          qty: Number(form.header.qty),
          plan_start: form.header.plan_start || '',
          plan_end: form.header.plan_end || '',
          workshop: form.header.workshop || '',
          priority: form.header.priority || 'normal',
          remark: form.header.remark || '',
        }
        : {
          ...(form.order_type === 'sales_order'
            ? { delivery_date: form.header.delivery_date || '', salesman: form.header.salesman || '' }
            : { arrival_date: form.header.arrival_date || '', buyer: form.header.buyer || '' }),
          remark: form.header.remark || '',
        },
      lines: form.lines.map((line) => (form.order_type === 'work_order'
        ? {
          line_id: line.line_id,
          required_qty: Number(line.required_qty),
          unit_cost: Number(line.unit_cost),
        }
        : {
          line_id: line.line_id || undefined,
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price),
          tax_rate: Number(line.tax_rate),
          remark: line.remark || undefined,
        })),
    }
    setFormBusy(true)
    setFormError('')
    try {
      const data = await api.post('/order-changes', payload)
      const saved = data && data.row ? data.row : null
      toast('订单变更单已创建' + (saved ? '：' + saved.number : '') + '，提交审批后应用', 'success')
      setFormOpen(false)
      setForm(null)
      setSourceRow(null)
      setDetailId(saved ? saved.id : 0)
      reloadAll()
    } catch (error) {
      setFormError(error.message || '创建订单变更失败')
    } finally {
      setFormBusy(false)
    }
  }

  const runSubmit = async (row) => {
    const ok = await confirm({
      title: '提交订单变更审批',
      description: '提交后变更单进入已提交状态，草稿阶段结束，审批前不能再修改变更内容。',
      confirmText: '提交审批',
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.post('/order-changes/' + row.id + '/submit')
      toast('订单变更已提交审批', 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '提交失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const openOpinion = (mode, row) => {
    setOpinion({ mode, row })
    setOpinionText('')
  }

  const closeOpinion = () => {
    if (opinionBusy) return
    setOpinion(null)
    setOpinionText('')
  }

  const submitOpinion = async () => {
    if (!opinion || !opinion.row) return
    const { mode, row } = opinion
    const message = String(opinionText || '').trim()
    if (mode === 'reject' && !message) { toast('请填写驳回原因', 'warning'); return }
    setOpinionBusy(true)
    try {
      if (mode === 'approve') {
        await api.post('/order-changes/' + row.id + '/approve', { comment: message || undefined })
        toast('订单变更已批准，可在详情中确认应用', 'success')
      } else {
        await api.post('/order-changes/' + row.id + '/reject', { reason: message })
        toast('订单变更已驳回', 'success')
      }
      setOpinion(null)
      setOpinionText('')
      reloadAll()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    } finally {
      setOpinionBusy(false)
    }
  }

  const runApply = async (row) => {
    const ok = await confirm({
      title: '应用订单变更',
      description: '应用后宿主会在事务内按变更后快照更新源订单头与明细并重算金额；订单已关闭、会计期间已结账、变更后数量低于已执行数量或订单在变更单创建后被修改时会整体拒绝。应用不可撤销，且不能重复应用。',
      confirmText: '应用变更',
    })
    if (!ok) return
    setActionId(row.id)
    try {
      const data = await api.post('/order-changes/' + row.id + '/apply')
      const applied = data && data.applied ? data.applied : null
      toast('订单变更已应用' + (applied
        ? '：明细更新 ' + (applied.lines_updated || 0) + ' 行、新增 ' + (applied.lines_added || 0) + ' 行、删除 ' + (applied.lines_removed || 0) + ' 行'
        : ''), 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '应用失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const runCancel = async (row) => {
    const ok = await confirm({
      title: '作废订单变更',
      description: '作废后变更单状态变为「已作废」，不再接受审批与应用；已应用的变更不能作废。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.post('/order-changes/' + row.id + '/cancel')
      toast('订单变更已作废', 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '作废失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const openSourceOrder = (row) => {
    if (!row || !row.order_id) return
    navigate(SOURCE_PAGE[row.order_type] || 'dashboard')
  }

  // 应用条件：已批准、可写、源订单未关闭，且源订单期间与当前期间均未结账
  const applyClosedOf = (row) => {
    const current = row && row.order_current
    if (!current) return true
    return guard.currentClosed || guard.isClosed(current.period)
  }
  const canApplyRow = (row) => Boolean(row && row.order_current && allow({
    statuses: ['approved'],
    when: (item) => String((item.order_current || {}).status || '') !== 'closed',
  }, row, { closed: applyClosedOf(row) }))

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的订单变更', 'warning'); return }
    downloadCsv('订单变更-' + date(today()) + '.csv',
      ['变更编号', '订单类型', '源订单', '标题', '状态', '申请人', '创建时间', '审批人', '应用时间', '头字段变化', '新增明细', '删除明细', '修改明细'],
      rows.map((row) => [
        row.number, labelOf(types, row.order_type), row.order_number, row.title, labelOf(statuses, row.status),
        row.applicant || '', row.created_at || '', row.approved_by || '', row.applied_at || '',
        row.header_changed || 0, row.added || 0, row.removed || 0, row.modified || 0,
      ]))
    toast('已导出 ' + rows.length + ' 条订单变更', 'success')
  }

  const rowActions = (row) => {
    const busyRow = actionId === row.id
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    if (allow({ statuses: ['draft'] }, row)) {
      items.push({ key: 'submit', label: '提交审批', disabled: busyRow, onClick: () => runSubmit(row) })
      items.push({ key: 'cancel', label: '作废', danger: true, disabled: busyRow, onClick: () => runCancel(row) })
    } else if (allow({ statuses: ['submitted'] }, row)) {
      items.push({ key: 'approve', label: '批准', disabled: busyRow, onClick: () => openOpinion('approve', row) })
      items.push({ key: 'reject', label: '驳回', danger: true, disabled: busyRow, onClick: () => openOpinion('reject', row) })
      items.push({ key: 'cancel', label: '作废', danger: true, disabled: busyRow, onClick: () => runCancel(row) })
    } else if (allow({ statuses: ['approved'] }, row)) {
      if (canApplyRow(row)) items.push({ key: 'apply', label: '应用', disabled: busyRow, onClick: () => runApply(row) })
      items.push({ key: 'cancel', label: '作废', danger: true, disabled: busyRow, onClick: () => runCancel(row) })
    }
    return items
  }

  const summaryChip = (row) => (
    <span className="erp-small" style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
      <span className="erp-muted">头 {row.header_changed || 0}</span>
      {row.added ? <Badge tone="success">+{row.added}</Badge> : null}
      {row.removed ? <Badge tone="danger">-{row.removed}</Badge> : null}
      {row.modified ? <Badge tone="amber">~{row.modified}</Badge> : null}
    </span>
  )

  const columns = [
    { key: 'number', title: '变更编号', width: 148, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'order_type', title: '类型', width: 86,
      render: (row) => <Badge tone={TYPE_TONES[row.order_type] || 'neutral'}>{row.order_type_label}</Badge>,
    },
    {
      key: 'order_number', title: '源订单', width: 170,
      render: (row) => (
        <button type="button" className="erp-link" title={'查看' + row.order_type_label + '：' + row.order_number}
          onClick={(event) => { event.stopPropagation(); openSourceOrder(row) }}>
          {row.order_number}
        </button>
      ),
    },
    { key: 'title', title: '变更标题', width: 200, render: (row) => <span title={row.title || ''}>{row.title}</span> },
    { key: 'summary', title: '变更摘要', width: 150, render: (row) => summaryChip(row) },
    {
      key: 'status', title: '状态', width: 84,
      render: (row) => <Badge tone={STATUS_TONES[row.status] || 'neutral'}>{labelOf(statuses, row.status)}</Badge>,
    },
    { key: 'applicant', title: '申请人', width: 84, render: (row) => row.applicant || <span className="erp-dim">—</span> },
    { key: 'created_at', title: '创建时间', width: 126, render: (row) => (row.created_at ? dateTime(row.created_at) : '—') },
    {
      key: 'actions', title: '操作', width: 170, sticky: 'right',
      render: (row) => <div onClick={stopClick}><RowActions items={rowActions(row)} /></div>,
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const headerChanges = detail && Array.isArray(detail.header_changes) ? detail.header_changes : []
  const lineChanges = detail && Array.isArray(detail.line_changes) ? detail.line_changes : []

  const headerChangeColumns = [
    { key: 'label', title: '字段', width: 120, render: (row) => <span className="erp-strong">{row.label}</span> },
    {
      key: 'before', title: '变更前', width: 220,
      render: (row) => <span>{detailRow ? detailValueOf(detailRow.order_type, row.field, row.before) : displayDiffValue(row.field, row.before)}</span>,
    },
    {
      key: 'after', title: '变更后', width: 220,
      render: (row) => <span className="erp-strong">{detailRow ? detailValueOf(detailRow.order_type, row.field, row.after) : displayDiffValue(row.field, row.after)}</span>,
    },
  ]

  const lineChangeColumns = [
    {
      key: 'kind', title: '差异类型', width: 86,
      render: (row) => <Badge tone={KIND_TONES[row.kind] || 'neutral'}>{KIND_LABELS[row.kind] || row.kind}</Badge>,
    },
    {
      key: 'material', title: '物料', width: 220,
      render: (row) => (row.material_code
        ? <span title={row.material_spec || ''}><span className="erp-strong">{row.material_code}</span> {row.material_name || ''}</span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'fields', title: '变更前 → 变更后', render: (row) => <LineFields kind={row.kind} fields={row.fields} /> },
  ]

  const tabItems = types.map((item) => ({
    key: item.id,
    label: item.label,
    count: byType && byType[item.id] !== undefined ? byType[item.id] : 0,
  }))

  const statusOptions = [{ value: '', label: '全部状态' }].concat(statuses.map((item) => ({ value: item.id, label: item.label })))

  const typeMeta = types.find((item) => item.id === orderType) || FALLBACK_TYPES[0]

  const renderHeaderFields = () => {
    if (!form) return null
    if (form.order_type === 'work_order') {
      return (
        <FormGrid columns={3}>
          <Field label="计划数量" required hint={sourceRow ? '已完工 ' + qty(sourceRow.completed_qty) : undefined}>
            <Input type="number" min="0" value={form.header.qty || ''} onChange={(event) => updateHeader('qty', event.target.value)} />
          </Field>
          <Field label="计划开工"><Input type="date" value={form.header.plan_start || ''} onChange={(event) => updateHeader('plan_start', event.target.value)} /></Field>
          <Field label="计划完工"><Input type="date" value={form.header.plan_end || ''} onChange={(event) => updateHeader('plan_end', event.target.value)} /></Field>
          <Field label="车间"><Input value={form.header.workshop || ''} onChange={(event) => updateHeader('workshop', event.target.value)} placeholder="如：一号厂房装配线" /></Field>
          <Field label="优先级">
            <Select value={form.header.priority || 'normal'} onChange={(event) => updateHeader('priority', event.target.value)}
              options={priorities.map((item) => ({ value: item.id, label: item.label }))} />
          </Field>
          <Field label="备注"><Input value={form.header.remark || ''} onChange={(event) => updateHeader('remark', event.target.value)} /></Field>
        </FormGrid>
      )
    }
    return (
      <FormGrid columns={3}>
        <Field label={form.order_type === 'purchase_order' ? '到货日期' : '交期'}>
          <Input type="date"
            value={form.order_type === 'purchase_order' ? (form.header.arrival_date || '') : (form.header.delivery_date || '')}
            onChange={(event) => updateHeader(form.order_type === 'purchase_order' ? 'arrival_date' : 'delivery_date', event.target.value)} />
        </Field>
        <Field label={form.order_type === 'purchase_order' ? '采购员' : '业务员'}>
          <Input
            value={form.order_type === 'purchase_order' ? (form.header.buyer || '') : (form.header.salesman || '')}
            onChange={(event) => updateHeader(form.order_type === 'purchase_order' ? 'buyer' : 'salesman', event.target.value)} />
        </Field>
        <Field label="备注"><Input value={form.header.remark || ''} onChange={(event) => updateHeader('remark', event.target.value)} /></Field>
      </FormGrid>
    )
  }

  const renderLinesTable = () => {
    if (!form) return null
    const workMode = form.order_type === 'work_order'
    if (!form.lines.length) {
      return <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
        <Icon name="info" size={14} />
        <span>{workMode ? '该生产订单没有用料明细，无法变更。' : '当前订单没有明细，请新增明细后保存。'}</span>
      </div>
    }
    return (
      <div className="erp-table-wrap" style={{ marginTop: 10 }}>
        <div className="erp-table-scroll">
          <table className="erp-voucher-lines">
            <thead>
              <tr>
                <th style={{ width: 30 }}>行</th>
                <th style={{ width: 220 }}>物料</th>
                {workMode ? (
                  <>
                    <th style={{ width: 110 }}>需求数量</th>
                    <th style={{ width: 110 }}>单位成本</th>
                    <th style={{ width: 100 }}>已领料</th>
                  </>
                ) : (
                  <>
                    <th style={{ width: 100 }}>数量</th>
                    <th style={{ width: 110 }}>单价</th>
                    <th style={{ width: 84 }}>税率 %</th>
                    <th style={{ width: 110 }}>已执行</th>
                    <th>备注</th>
                  </>
                )}
                <th style={{ width: 34 }} />
              </tr>
            </thead>
            <tbody>
              {form.lines.map((line, index) => (
                <tr key={line.key || index}>
                  <td style={{ textAlign: 'center', color: 'var(--ink-4)' }}>{index + 1}</td>
                  <td>
                    {line.line_id ? (
                      <span title={line.material_name || ''}><span className="erp-strong">{line.material_code}</span> {line.material_name || ''}</span>
                    ) : (
                      <Select searchable size="sm" value={line.material_id} placeholder="选择物料"
                        options={materialOptions} onChange={(event) => changeLineMaterial(index, event.target.value)} />
                    )}
                  </td>
                  {workMode ? (
                    <>
                      <td><Input size="sm" type="number" value={line.required_qty} onChange={(event) => updateLine(index, { required_qty: event.target.value })} ariaLabel="需求数量" /></td>
                      <td><Input size="sm" type="number" value={line.unit_cost} onChange={(event) => updateLine(index, { unit_cost: event.target.value })} ariaLabel="单位成本" /></td>
                      <td className="erp-num">{qty(line.issued_qty)}</td>
                    </>
                  ) : (
                    <>
                      <td><Input size="sm" type="number" value={line.qty} onChange={(event) => updateLine(index, { qty: event.target.value })} ariaLabel="数量" /></td>
                      <td><Input size="sm" type="number" value={line.price} onChange={(event) => updateLine(index, { price: event.target.value })} ariaLabel="单价" /></td>
                      <td><Input size="sm" type="number" value={line.tax_rate} onChange={(event) => updateLine(index, { tax_rate: event.target.value })} ariaLabel="税率" /></td>
                      <td className="erp-num">{qty(line.executed)}</td>
                      <td><Input size="sm" value={line.remark || ''} onChange={(event) => updateLine(index, { remark: event.target.value })} placeholder="备注" ariaLabel="备注" /></td>
                    </>
                  )}
                  <td style={{ textAlign: 'center' }}>
                    {workMode ? null : <IconButton icon="trash" label="删除明细" size={13} danger onClick={() => removeLine(index)} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {workMode ? (
          <div className="erp-small erp-muted" style={{ marginTop: 6 }}>
            生产订单明细由 BOM 展开，不支持新增或删除明细；需求数量不能低于已领料数量，单位成本变动会重算金额。
          </div>
        ) : (
          <div className="erp-row" style={{ marginTop: 8 }}>
            <Button size="xs" icon="plus" onClick={addLine}>添加明细</Button>
            <span className="erp-small erp-muted">变更后数量不能低于已执行数量；删除有执行记录的明细会被宿主拒绝。</span>
          </div>
        )}
      </div>
    )
  }

  const canSubmitDetail = Boolean(detailRow && allow({ statuses: ['draft'] }, detailRow))
  const canReviewDetail = Boolean(detailRow && allow({ statuses: ['submitted'] }, detailRow))
  const canCancelDetail = Boolean(detailRow && allow({ statuses: ['draft', 'submitted', 'approved'] }, detailRow))
  const canApplyDetail = canApplyRow(detailRow)

  const detailFooter = detailRow ? (
    <>
      <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
      <Button icon="external-link" onClick={() => openSourceOrder(detailRow)} disabled={!detailRow.order_id}>查看源订单</Button>
      {canCancelDetail ? <Button icon="archive" variant="danger" onClick={() => runCancel(detailRow)} disabled={actionId === detailRow.id}>作废</Button> : null}
      {canSubmitDetail ? <Button icon="send" variant="primary" onClick={() => runSubmit(detailRow)} disabled={actionId === detailRow.id}>提交审批</Button> : null}
      {canReviewDetail ? (
        <>
          <Button icon="x-circle" variant="outline" onClick={() => openOpinion('reject', detailRow)} disabled={actionId === detailRow.id}>驳回</Button>
          <Button icon="check-circle" variant="primary" onClick={() => openOpinion('approve', detailRow)} disabled={actionId === detailRow.id}>批准</Button>
        </>
      ) : null}
      {canApplyDetail ? <Button icon="play" variant="primary" onClick={() => runApply(detailRow)} disabled={actionId === detailRow.id}>应用变更</Button> : null}
    </>
  ) : null

  return (
    <div>
      <PageHeader
        title="订单变更"
        subtitle={(canWrite ? '' : '只读查看 · ') + '销售 / 采购 / 生产订单变更单 · 变更前后快照对比 · 提交 → 批准 → 应用；应用后按变更后快照回写源订单'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openForm}>新建变更</Button> : null}
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={orderType} onChange={changeTypeTab} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder={'搜索变更编号、源订单、标题或申请人'} />
            <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}
              options={statusOptions} size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 条 · 当前类型 {typeMeta ? typeMeta.label : ''}</span>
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
          onRowClick={(row) => setDetailId(row.id)}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle={status || search ? '没有匹配的订单变更' : '还没有' + (typeMeta ? typeMeta.label : '') + '变更单'}
          emptyDescription={'选择源订单加载当前头与明细，修改交期、数量或单价等字段后保存为草稿；提交审批并应用后才会回写源订单。'}
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openForm}>新建变更</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新建订单变更"
        subtitle="先选择源订单，加载当前头与明细；只有可变更字段会被编辑，保存后生成变更前后快照，未应用前不改原订单。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={formBusy}>取消</Button>
            {canWrite ? <Button variant="primary" onClick={submitForm} busy={formBusy}>创建变更单</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="订单类型" required>
                <Select value={form.order_type} onChange={(event) => switchFormType(event.target.value)}
                  options={types.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="源订单" required span={2}>
                <Select searchable value={form.order_id} onChange={(event) => selectOrder(event.target.value)}
                  options={selectableSourceOrders.map((row) => ({ value: String(row.id), label: sourceLabelOf(form.order_type, row) }))}
                  placeholder="选择源订单" searchPlaceholder="按单号、客户或状态搜索" />
              </Field>
              <Field label="变更标题" required span={2}>
                <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="如：客户要求交期提前并增加数量" />
              </Field>
              <Field label="变更原因" span={3}>
                <Textarea rows={2} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="变更背景与触发原因" />
              </Field>
            </FormGrid>

            {sourceLoading ? <LoadingBlock label="正在加载源订单头与明细…" rows={3} /> : null}
            {!sourceLoading && sourceRow ? (
              <>
                <div className="erp-divider" />
                <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                  <div className="erp-small erp-strong">变更后订单头</div>
                  <div className="erp-small erp-muted">
                    {sourceRow.number} · {sourceLabelOf(form.order_type, sourceRow)}
                  </div>
                </div>
                {renderHeaderFields()}
                <div className="erp-divider" />
                <div className="erp-row is-between">
                  <div className="erp-small erp-strong">变更后明细</div>
                  <div className="erp-small erp-muted">
                    {form.order_type === 'work_order'
                      ? '物料由 BOM 展开，可调整需求数量与单位成本'
                      : '可修改数量、单价、税率与备注，也可新增或删除明细'}
                  </div>
                </div>
                {renderLinesTable()}
                <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                  <Icon name="info" size={14} />
                  <span>
                    保存后生成变更前后快照，草稿可继续提交审批；批准并应用后宿主在事务内回写源订单并重算金额。
                    订单已关闭、会计期间已结账、变更后数量低于已执行数量，或订单在变更单创建后已被修改时，应用会整体拒绝。
                  </span>
                </div>
              </>
            ) : null}
            {!sourceLoading && !sourceRow ? (
              <div style={{ padding: '18px 0', color: 'var(--ink-3)', fontSize: 14 }}>
                选择源订单后加载当前订单头与明细。{form.order_type === 'purchase_order' ? '采购订单' : form.order_type === 'work_order' ? '生产订单' : '销售订单'}
                列表最多展示最近 300 张，已关闭的源订单不进入下拉，不能发起变更。
              </div>
            ) : null}
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '订单变更详情'}
        subtitle={detailRow
          ? detailRow.order_type_label + ' ' + detailRow.order_number + ' · ' + labelOf(statuses, detailRow.status) + ' · ' + (detailRow.title || '')
          : '正在读取订单变更'}
        onClose={() => setDetailId(0)}
        footer={detailFooter}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取订单变更…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '变更编号', value: detailRow.number },
              {
                label: '类型',
                value: <Badge tone={TYPE_TONES[detailRow.order_type] || 'neutral'}>{detailRow.order_type_label}</Badge>,
              },
              {
                label: '状态',
                value: <Badge tone={STATUS_TONES[detailRow.status] || 'neutral'}>{labelOf(statuses, detailRow.status)}</Badge>,
              },
              {
                label: '源订单',
                value: (
                  <span>
                    {detailRow.order_number}
                    {detailRow.order_current
                      ? <span className="erp-small erp-muted"> · 当前状态 <Badge tone={statusTone(detailRow.order_current.status)}>{statusLabel(detailRow.order_current.status)}</Badge></span>
                      : null}
                  </span>
                ),
              },
              { label: '标题', value: detailRow.title },
              { label: '申请人', value: detailRow.applicant || '—' },
              { label: '申请时间', value: dateTime(detailRow.created_at) },
              { label: '审批人', value: detailRow.approved_by || '尚未审批' },
              { label: '审批时间', value: detailRow.approved_at ? dateTime(detailRow.approved_at) : '—' },
              { label: '应用时间', value: detailRow.applied_at ? dateTime(detailRow.applied_at) : '未应用' },
              { label: '审批意见 / 驳回原因', value: detailRow.reject_reason || '—' },
              { label: '变更原因', value: detailRow.reason || '—' },
            ]} />

            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <div className="erp-small erp-strong">头字段差异（变更前 / 变更后）</div>
              <div className="erp-small erp-muted">{headerChanges.length} 项头字段变化</div>
            </div>
            <DataTable dense rows={headerChanges} rowKey={(row) => row.field} columns={headerChangeColumns} loading={false}
              selectable={false} filterable={false} emptyTitle="头字段没有变化"
              emptyDescription="本次变更只调整了明细，或头字段保持不变。" />

            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <div className="erp-small erp-strong">明细差异（新增 / 删除 / 数量 / 单价变化）</div>
              <div className="erp-small erp-muted">
                新增 {detail.line_summary ? detail.line_summary.added : 0} · 删除 {detail.line_summary ? detail.line_summary.removed : 0} ·
                修改 {detail.line_summary ? detail.line_summary.modified : 0} · 未变 {detail.line_summary ? detail.line_summary.unchanged : 0}
              </div>
            </div>
            <DataTable dense rows={lineChanges} rowKey={(row) => row.kind + '-' + (row.line_id || row.material_id)} columns={lineChangeColumns}
              loading={false} selectable={false} filterable={false} emptyTitle="明细没有变化"
              emptyDescription="本次变更只调整了订单头字段。" />

            {detailRow.status === 'applied' ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="check-circle" size={14} />
                <span>已应用：源订单头与明细已按变更后快照更新，金额已重算；应用不可撤销，如需再次调整请新建变更单。</span>
              </div>
            ) : null}
            {detailRow.status === 'approved' ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="info" size={14} />
                <span>{canApplyDetail
                  ? '已批准：点「应用变更」后宿主在事务内回写源订单；应用前会校验订单未关闭、期间未结账且变更后数量不低于已执行数量。'
                  : '已批准：当前不满足应用条件（源订单已关闭或不存在、源订单或当前会计期间已结账、操作员无写权限），已隐藏「应用变更」按钮；仍可作废本变更单。'}</span>
              </div>
            ) : null}
            {detailRow.status === 'rejected' ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>已驳回：{detailRow.reject_reason || '未填写驳回原因'}；驳回后不可再次提交，需要新建变更单。</span>
              </div>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回订单变更数据" />}
      </Drawer>

      <Modal
        open={Boolean(opinion)}
        title={opinion && opinion.mode === 'reject' ? '驳回订单变更' : '批准订单变更'}
        size="sm"
        onClose={closeOpinion}
        footer={(
          <>
            <Button variant="ghost" onClick={closeOpinion} disabled={opinionBusy}>取消</Button>
            <Button variant={opinion && opinion.mode === 'reject' ? 'danger' : 'primary'} onClick={submitOpinion} busy={opinionBusy}>
              {opinion && opinion.mode === 'reject' ? '确认驳回' : '确认批准'}
            </Button>
          </>
        )}
      >
        {opinion && opinion.row ? (
          <>
            <div className="erp-small erp-muted" style={{ marginBottom: 8 }}>
              {opinion.row.number + ' · ' + opinion.row.order_number + ' · ' + (opinion.row.title || '')}
            </div>
            <Field label={opinion.mode === 'reject' ? '驳回原因' : '审批意见（可选）'} required={opinion.mode === 'reject'}>
              <Textarea rows={3} value={opinionText} onChange={(event) => setOpinionText(event.target.value)}
                placeholder={opinion.mode === 'reject' ? '填写驳回原因，例如：变更后数量低于已发货数量' : '填写审批意见，留空也可批准'} />
            </Field>
            {opinion.mode === 'reject' ? (
              <div className="erp-small erp-muted" style={{ marginTop: 6 }}>驳回后不可再次提交，需要新建变更单。</div>
            ) : null}
          </>
        ) : null}
      </Modal>
    </div>
  )
}
