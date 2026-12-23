/**
 * MRP 计划订单：把缺料分析结果落成计划运行与计划订单，并批量下达为生产工单或采购申请。
 *
 * 生成计划调用 POST /production/mrp-runs：来源可选销售订单或生产工单，基准日决定选用哪一版生效 BOM，
 * 缺料分析沿用宿主净需求口径（计划量 = 净需求 = 毛需求 − 库存 − 在途），有启用 BOM 记自制（make），
 * 否则记采购（buy）；同来源同基准日已有待发布运行时宿主幂等返回而不会重复生成。
 * 下达调用 POST /production/mrp-orders/:id/release（做按钮，逐行）或 bulk-release（批量），
 * make 生成草稿生产工单、buy 生成草稿采购申请，成功后在行上回写关联单据号；已转单与已取消行不能再次操作。
 * 本页只展示与下达计划，不做过账；单据的确认、领料与入库仍到对应业务页面完成。
 */
import React, { useMemo, useState } from 'react'
import { api, describeError } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import { openDocumentDetail } from '../../focus.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, Checkbox, DataTable, ErrorBlock, Input, PageHeader, Pagination,
  SearchInput, Segmented, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, money, periodLabel, qty, today } from '../../format.js'
import { downloadCsv, usePeriodGuard } from '../supply/kit.jsx'

const SOURCE_TYPE_OPTIONS = [
  { value: 'sales_order', label: '销售订单' },
  { value: 'work_order', label: '生产工单' },
]

const RUN_STATUS_TABS = [
  { key: '', label: '全部运行' },
  { key: 'planned', label: '待发布' },
  { key: 'converted', label: '已转单' },
  { key: 'cancelled', label: '已取消' },
  { key: 'partial', label: '部分转单' },
]

const ORDER_STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'planned', label: '待发布' },
  { key: 'converted', label: '已转单' },
  { key: 'cancelled', label: '已取消' },
]

const ORDER_TYPE_OPTIONS = [
  { value: '', label: '全部类型' },
  { value: 'make', label: '自制' },
  { value: 'buy', label: '采购' },
]

const ORDER_STATUS_BADGES = {
  planned: { label: '待发布', tone: 'amber' },
  converted: { label: '已转单', tone: 'success' },
  cancelled: { label: '已取消', tone: 'neutral' },
}

const RUN_STATUS_BADGES = {
  planned: { label: '待发布', tone: 'amber' },
  converted: { label: '已转单', tone: 'success' },
  cancelled: { label: '已取消', tone: 'neutral' },
  partial: { label: '部分转单', tone: 'accent' },
}

const SOURCE_TYPE_LABELS = { sales_order: '销售订单', work_order: '生产工单' }

function stopClick(event) {
  event.stopPropagation()
}

function statusBadgeOf(badges, status) {
  const item = badges[status] || { label: status || '—', tone: 'neutral' }
  return <Badge tone={item.tone}>{item.label}</Badge>
}

/** 关联单据：工单与采购申请分别跳转到对应业务页，未转单显示占位。 */
function linkBadgeOf(row, navigate) {
  if (row.work_order_number) {
    return (
      <button type="button" className="erp-row-text" title={'生产工单 ' + row.work_order_number}
        onClick={(event) => { stopClick(event); if (!openDocumentDetail('work_order', row.work_order_id, row.work_order_number, navigate)) navigate('work-orders') }}>
        {row.work_order_number}
      </button>
    )
  }
  if (row.requisition_number) {
    return (
      <button type="button" className="erp-row-text" title={'采购申请 ' + row.requisition_number}
        onClick={(event) => { stopClick(event); if (!openDocumentDetail('purchase_requisition', row.requisition_id, row.requisition_number, navigate)) navigate('purchase-requisitions') }}>
        {row.requisition_number}
      </button>
    )
  }
  return <span className="erp-dim">—</span>
}

export default function MrpOrdersPage() {
  const { navigate, toast, confirm } = useErp()
  const guard = usePeriodGuard()
  const company = guard.company || {}
  // 行下达 / 取消、生成 MRP 计划与批量下达都要求业务写权限且当前期间未结账；查看、筛选与关联单据跳转始终保留
  const { allow, canWrite } = useActionGate({ closedOf: () => guard.currentClosed })
  const canOperate = allow({})

  const [sourceType, setSourceType] = useState('sales_order')
  const [sourceKeyword, setSourceKeyword] = useState('')
  const sourceSearch = useDebounced(sourceKeyword)
  const [selectedSourceId, setSelectedSourceId] = useState(0)
  const [asOf, setAsOf] = useState(today())
  const [multiLevel, setMultiLevel] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [lastRun, setLastRun] = useState(null)

  const [runStatus, setRunStatus] = useState('')
  const [runKeyword, setRunKeyword] = useState('')
  const runSearch = useDebounced(runKeyword)
  const [runPage, setRunPage] = useState(1)
  const [runPageSize] = useState(10)
  const [activeRunId, setActiveRunId] = useState(0)

  const [orderStatus, setOrderStatus] = useState('')
  const [orderType, setOrderType] = useState('')
  const [orderKeyword, setOrderKeyword] = useState('')
  const orderSearch = useDebounced(orderKeyword)
  const [orderPage, setOrderPage] = useState(1)
  const [orderPageSize, setOrderPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState([])
  const [busyOrderId, setBusyOrderId] = useState(0)
  const [releasing, setReleasing] = useState(false)

  const sourcesQuery = useQuery('/production/shortage-sources', { type: sourceType, q: sourceSearch })
  const runsQuery = useQuery('/production/mrp-runs', {
    status: runStatus, q: runSearch, page: runPage, pageSize: runPageSize,
  })
  const ordersQuery = useQuery('/production/mrp-orders', {
    runId: activeRunId || undefined, status: orderStatus, type: orderType, q: orderSearch,
    page: orderPage, pageSize: orderPageSize,
  })

  const candidates = (sourcesQuery.data && Array.isArray(sourcesQuery.data.rows)) ? sourcesQuery.data.rows : []
  const runs = (runsQuery.data && Array.isArray(runsQuery.data.rows)) ? runsQuery.data.rows : []
  const runTotal = runsQuery.data ? Number(runsQuery.data.total) || 0 : 0
  const runSummary = (runsQuery.data && runsQuery.data.summary) ? runsQuery.data.summary : {}
  const orders = (ordersQuery.data && Array.isArray(ordersQuery.data.rows)) ? ordersQuery.data.rows : []
  const orderTotal = ordersQuery.data ? Number(ordersQuery.data.total) || 0 : 0
  const orderSummary = (ordersQuery.data && ordersQuery.data.summary) ? ordersQuery.data.summary : {}

  const selectedSet = useMemo(() => new Set(selectedIds.map(Number)), [selectedIds])
  const plannedRows = useMemo(() => orders.filter((row) => row.status === 'planned'), [orders])
  const selectedPlannedIds = useMemo(
    () => plannedRows.filter((row) => selectedSet.has(Number(row.id))).map((row) => Number(row.id)),
    [plannedRows, selectedSet],
  )
  const allPlannedSelected = plannedRows.length > 0 && plannedRows.every((row) => selectedSet.has(Number(row.id)))
  const lastRunWarnings = (lastRun && Array.isArray(lastRun.warnings)) ? lastRun.warnings : []
  const activeRun = runs.find((row) => Number(row.id) === Number(activeRunId)) || null
  const currentRunLabel = activeRun
    ? activeRun.number + '（' + (activeRun.source_number || '—') + '）'
    : (lastRun && lastRun.run ? lastRun.run.number + '（' + (lastRun.run.source_number || '—') + '）' : '')

  const refreshAll = () => {
    sourcesQuery.reload()
    runsQuery.reload()
    ordersQuery.reload()
  }

  const changeSourceType = (value) => {
    setSourceType(value)
    setSelectedSourceId(0)
    setGenerateError('')
  }

  const toggleSource = (row) => {
    const id = Number(row.id)
    setSelectedSourceId((previous) => (Number(previous) === id ? 0 : id))
  }

  const toggleOrder = (row, checked) => {
    const id = Number(row.id)
    setSelectedIds((previous) => (checked
      ? (previous.includes(id) ? previous : [...previous, id])
      : previous.filter((item) => Number(item) !== id)))
  }

  const toggleAllPlanned = (checked) => {
    setSelectedIds(checked ? plannedRows.map((row) => Number(row.id)) : [])
  }

  /** 生成计划：来源、基准日与多级口径一次性提交；成功后直接定位到新运行的订单。 */
  const generatePlan = async () => {
    if (!selectedSourceId) {
      toast('请先选择要生成 MRP 计划的来源单据', 'warning')
      return
    }
    if (guard.currentClosed) {
      toast('当前期间 ' + guard.currentPeriod + ' 已结账，不能生成 MRP 计划', 'warning')
      return
    }
    setGenerating(true)
    setGenerateError('')
    try {
      const data = await api.post('/production/mrp-runs', {
        sourceType,
        sourceId: Number(selectedSourceId),
        asOf: asOf || undefined,
        multiLevel,
      })
      setLastRun(data)
      setActiveRunId(data.run ? Number(data.run.id) : 0)
      setOrderStatus('')
      setOrderType('')
      setOrderKeyword('')
      setOrderPage(1)
      setSelectedIds([])
      runsQuery.reload()
      ordersQuery.reload()
      const orderCount = Array.isArray(data.orders) ? data.orders.length : 0
      toast(data.reused
        ? '该来源与基准日已有待发布计划 ' + data.run.number + '，已直接打开'
        : '已生成计划运行 ' + data.run.number + '，计划订单 ' + orderCount + ' 行',
      data.reused ? 'warning' : 'success')
    } catch (error) {
      setLastRun(null)
      setGenerateError(describeError(error) || '生成 MRP 计划失败')
    } finally {
      setGenerating(false)
    }
  }

  const pickRun = (row) => {
    setActiveRunId((previous) => (Number(previous) === Number(row.id) ? 0 : Number(row.id)))
    setOrderPage(1)
    setSelectedIds([])
  }

  /** 单行下达：确认后生成草稿工单/采购申请，成功刷新列表并提示单号。 */
  const releaseOne = async (row) => {
    const ok = await confirm({
      title: row.type === 'make' ? '下达为生产工单' : '下达为采购申请',
      description: (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '') +
        '，计划数量 ' + qty(row.planned_qty) + '；将生成草稿单据，可在对应业务页继续确认与执行。',
      confirmText: '下达',
    })
    if (!ok) return
    if (guard.currentClosed) {
      toast('当前期间 ' + guard.currentPeriod + ' 已结账，不能下达计划订单', 'warning')
      return
    }
    setBusyOrderId(Number(row.id))
    try {
      const data = await api.post('/production/mrp-orders/' + row.id + '/release', {})
      const docNumber = data.doc && data.doc.number ? data.doc.number : ''
      toast('已下达 ' + row.number + (docNumber ? '，生成 ' + docNumber : ''), 'success')
      setSelectedIds((previous) => previous.filter((item) => Number(item) !== Number(row.id)))
      runsQuery.reload()
      ordersQuery.reload()
    } catch (error) {
      toast(describeError(error) || '下达计划订单失败', 'danger')
    } finally {
      setBusyOrderId(0)
    }
  }

  const cancelOne = async (row) => {
    const ok = await confirm({
      title: '取消计划订单',
      description: '取消 ' + row.number + '（' + (row.material_code || '') + ' ' + (row.material_name || '') +
        '）后该行不可再下达，需要重新生成计划。',
      confirmText: '取消计划',
      danger: true,
    })
    if (!ok) return
    setBusyOrderId(Number(row.id))
    try {
      await api.post('/production/mrp-orders/' + row.id + '/cancel', {})
      toast('已取消计划订单 ' + row.number, 'success')
      setSelectedIds((previous) => previous.filter((item) => Number(item) !== Number(row.id)))
      runsQuery.reload()
      ordersQuery.reload()
    } catch (error) {
      toast(describeError(error) || '取消计划订单失败', 'danger')
    } finally {
      setBusyOrderId(0)
    }
  }

  /** 批量下达：逐行生成，宿主返回成功与失败明细，失败原因汇总提示。 */
  const releaseSelected = async () => {
    if (!selectedPlannedIds.length) {
      toast('请先勾选待发布的计划订单', 'warning')
      return
    }
    const ok = await confirm({
      title: '批量下达计划订单',
      description: '将把选中的 ' + selectedPlannedIds.length + ' 张待发布计划订单分别生成草稿生产工单或采购申请，是否继续？',
      confirmText: '批量下达',
    })
    if (!ok) return
    if (guard.currentClosed) {
      toast('当前期间 ' + guard.currentPeriod + ' 已结账，不能下达计划订单', 'warning')
      return
    }
    setReleasing(true)
    try {
      const data = await api.post('/production/mrp-orders/bulk-release', { ids: selectedPlannedIds })
      const converted = Array.isArray(data.converted) ? data.converted : []
      const failed = Array.isArray(data.failed) ? data.failed : []
      const failureText = failed.length
        ? '；失败 ' + failed.length + ' 行：' + failed.slice(0, 2).map((item) => item.error).join('；')
        : ''
      toast('已下达 ' + converted.length + ' 张计划订单' + failureText, failed.length ? 'warning' : 'success')
      setSelectedIds([])
      runsQuery.reload()
      ordersQuery.reload()
    } catch (error) {
      toast(describeError(error) || '批量下达失败', 'danger')
    } finally {
      setReleasing(false)
    }
  }

  const exportOrders = () => {
    if (!orders.length) {
      toast('当前筛选没有可导出的计划订单', 'warning')
      return
    }
    downloadCsv('物料需求计划订单.csv',
      ['计划订单号', '运行号', '来源类型', '来源单号', '类型', '层级', '物料编码', '物料名称', '规格',
        '需求数量', '库存', '在途', '净需求', '计划数量', '交期', 'BOM', '状态', '关联单据'],
      orders.map((row) => [
        row.number, row.run_number, SOURCE_TYPE_LABELS[row.source_type] || row.source_type || '',
        row.source_number || '', row.type === 'make' ? '自制' : '采购', row.level,
        row.material_code, row.material_name, row.spec || '',
        Number(row.required_qty || 0).toFixed(2), Number(row.stock_qty || 0).toFixed(2),
        Number(row.in_transit_qty || 0).toFixed(2), Number(row.net_qty || 0).toFixed(2),
        Number(row.planned_qty || 0).toFixed(2), row.due_date || '',
        row.bom_code ? row.bom_code + ' v' + (row.bom_version || 'A') : '',
        (ORDER_STATUS_BADGES[row.status] || {}).label || row.status || '',
        row.work_order_number || row.requisition_number || '',
      ]))
    toast('已导出 ' + orders.length + ' 张计划订单', 'success')
  }

  const pickColumn = (checked, onChange, disabled) => ({
    key: 'pick', title: '', width: 40, align: 'center',
    render: (row) => (
      <span onClick={stopClick} style={{ display: 'inline-flex' }}>
        <Checkbox checked={checked(row)} onChange={(value) => onChange(row, value)} disabled={disabled(row)} />
      </span>
    ),
  })

  const sourceColumns = [
    ...(canOperate ? [{
      key: 'pick', title: '', width: 40, align: 'center',
      render: (row) => (
        <span onClick={stopClick} style={{ display: 'inline-flex' }}>
          <Checkbox checked={Number(selectedSourceId) === Number(row.id)} onChange={() => toggleSource(row)} />
        </span>
      ),
    }] : []),
    { key: 'number', title: sourceType === 'sales_order' ? '销售订单' : '生产工单', width: 150, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '单据日期', width: 100, render: (row) => date(row.date) },
    sourceType === 'sales_order'
      ? { key: 'party', title: '客户', width: 220, render: (row) => row.party || <span className="erp-dim">—</span> }
      : { key: 'material', title: '成品', width: 220, render: (row) => row.material || <span className="erp-dim">—</span> },
    sourceType === 'sales_order'
      ? { key: 'total', title: '订单金额', width: 120, align: 'right', render: (row) => money(row.total) }
      : { key: 'qty', title: '计划数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
    sourceType === 'sales_order'
      ? { key: 'delivery_date', title: '交货日期', width: 100, render: (row) => (row.delivery_date ? date(row.delivery_date) : '—') }
      : { key: 'completed_qty', title: '已完工', width: 90, align: 'right', render: (row) => qty(row.completed_qty) },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const runColumns = [
    { key: 'number', title: '运行编号', width: 150, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'source', title: '来源', width: 190, render: (row) => (row.source_type_label || '') + ' · ' + (row.source_number || '—') },
    { key: 'as_of', title: '基准日', width: 100, render: (row) => (row.as_of ? date(row.as_of) : '—') },
    { key: 'period', title: '期间', width: 78, render: (row) => row.period || '—' },
    { key: 'status', title: '状态', width: 90, render: (row) => statusBadgeOf(RUN_STATUS_BADGES, row.status) },
    { key: 'order_count', title: '计划订单', width: 84, align: 'right', render: (row) => qty(row.order_count, 0) },
    { key: 'planned_count', title: '待发布', width: 78, align: 'right', render: (row) => qty(row.planned_count, 0) },
    { key: 'converted_count', title: '已转单', width: 78, align: 'right', render: (row) => qty(row.converted_count, 0) },
    { key: 'cancelled_count', title: '已取消', width: 78, align: 'right', render: (row) => qty(row.cancelled_count, 0) },
    { key: 'created_by', title: '创建人', width: 100, render: (row) => row.created_by || '—' },
    { key: 'created_at', title: '创建时间', width: 150, render: (row) => dateTime(row.created_at) },
  ]

  const orderColumns = [
    ...(canOperate ? [pickColumn(
      (row) => selectedSet.has(Number(row.id)),
      toggleOrder,
      (row) => row.status !== 'planned',
    )] : []),
    { key: 'number', title: '计划订单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'type', title: '类型', width: 70, align: 'center',
      render: (row) => <Badge tone={row.type === 'make' ? 'accent' : 'sky'}>{row.type === 'make' ? '自制' : '采购'}</Badge>,
    },
    {
      key: 'level', title: '层级', width: 58, align: 'center',
      render: (row) => (Number(row.level) > 0
        ? <span className="erp-small" title={'BOM 第 ' + row.level + ' 层'}>L{row.level}</span>
        : <Badge tone="neutral">成品</Badge>),
    },
    {
      key: 'material', title: '物料', width: 200,
      render: (row) => (
        <div>
          <div className="erp-strong">{row.material_code}</div>
          <div className="erp-small erp-muted">{row.material_name}{row.spec ? ' · ' + row.spec : ''}</div>
        </div>
      ),
    },
    { key: 'required_qty', title: '需求', width: 92, align: 'right', render: (row) => qty(row.required_qty) },
    { key: 'stock_qty', title: '库存', width: 82, align: 'right', render: (row) => qty(row.stock_qty) },
    { key: 'in_transit_qty', title: '在途', width: 82, align: 'right', render: (row) => qty(row.in_transit_qty) },
    {
      key: 'net_qty', title: '净需求', width: 92, align: 'right',
      render: (row) => <b className="erp-num" style={{ color: 'var(--danger)' }}>{qty(row.net_qty)}</b>,
    },
    {
      key: 'planned_qty', title: '计划量', width: 92, align: 'right',
      render: (row) => <b className="erp-num">{qty(row.planned_qty)}</b>,
    },
    { key: 'due_date', title: '交期', width: 96, render: (row) => (row.due_date ? date(row.due_date) : <span className="erp-dim">—</span>) },
    {
      key: 'bom_code', title: 'BOM', width: 150,
      render: (row) => (row.bom_code
        ? <span className="erp-small" title={'按基准日选用的生效 BOM：' + row.bom_code + ' v' + (row.bom_version || 'A')}>
          <b>{row.bom_code}</b> v{row.bom_version || 'A'}
        </span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'status', title: '状态', width: 82, render: (row) => statusBadgeOf(ORDER_STATUS_BADGES, row.status) },
    { key: 'linked', title: '关联单据', width: 126, render: (row) => linkBadgeOf(row, navigate) },
    ...(canOperate ? [{
      key: 'actions', title: '操作', width: 96, sticky: 'right',
      render: (row) => {
        // 行下达 / 取消只在待发布行显示；已转单与已取消行只读，不提供任何操作按钮
        if (!allow({ when: (item) => item.status === 'planned' }, row)) return <span className="erp-dim">—</span>
        return (
          <div className="erp-row-actions" onClick={stopClick}>
            <button type="button" className="erp-row-text" title="下达为草稿工单或采购申请"
              disabled={busyOrderId === Number(row.id) || releasing} onClick={() => releaseOne(row)}>下达</button>
            <button type="button" className="erp-row-text is-danger" title="取消这张计划订单"
              disabled={busyOrderId === Number(row.id) || releasing} onClick={() => cancelOne(row)}>取消</button>
          </div>
        )
      },
    }] : []),
  ]

  return (
    <div>
      <PageHeader
        title="MRP 计划订单"
        subtitle={(company.short_name || company.name || '公司') + ' · ' + periodLabel(guard.currentPeriod) +
          ' · 由缺料分析生成持久化计划订单，可逐张或批量下达为草稿生产工单 / 采购申请'}
        actions={(
          <>
            <Button icon="refresh" onClick={refreshAll}>刷新</Button>
            <Button icon="search" onClick={() => navigate('shortage-analysis')}>缺料分析</Button>
            <Button icon="download" onClick={exportOrders}>导出 CSV</Button>
          </>
        )}
      />

      {guard.currentClosed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前期间 {guard.currentPeriod} 已结账，只能查看计划，不能生成或下达计划订单。</span>
        </div>
      ) : null}
      {!canWrite ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
          <Icon name="info" size={14} />
          <span>当前账号没有「业务单据」写权限，只能查看 MRP 计划，不能生成或下达计划订单。</span>
        </div>
      ) : null}

      <div className="erp-card" style={{ padding: '8px 10px', marginBottom: 10 }}>
        <Toolbar
          left={(
            <>
              <span className="erp-toolbar-label">来源类型</span>
              <Segmented options={SOURCE_TYPE_OPTIONS} value={sourceType} onChange={changeSourceType} />
              <SearchInput value={sourceKeyword} onChange={(event) => { setSourceKeyword(event.target.value); setSelectedSourceId(0) }}
                placeholder={sourceType === 'sales_order' ? '搜索订单号、客户' : '搜索工单号、成品或车间'} />
              <span className="erp-small erp-muted">候选 {candidates.length} 张</span>
              <span style={{ width: 1, height: 16, background: 'var(--line)' }} />
              <span className="erp-small erp-muted" style={{ whiteSpace: 'nowrap' }}>分析基准日</span>
              <span style={{ width: 138, display: 'inline-flex' }}>
                <Input type="date" size="sm" value={asOf} onChange={(event) => setAsOf(event.target.value)} ariaLabel="MRP 分析基准日" />
              </span>
              <Checkbox checked={multiLevel} onChange={setMultiLevel}>多级展开</Checkbox>
            </>
          )}
          right={(
            <>
              {canOperate ? <span className="erp-small erp-muted">已选 {selectedSourceId ? 1 : 0} 张</span> : null}
              {canOperate ? (
                <Button variant="primary" icon="layers" busy={generating} onClick={generatePlan}>
                  生成 MRP 计划
                </Button>
              ) : null}
            </>
          )}
        />
      </div>

      {sourcesQuery.error ? <ErrorBlock error={sourcesQuery.error} onRetry={() => sourcesQuery.reload()} /> : (
        <DataTable
          selectable={false}
          filterable={false}
          dense
          rows={candidates}
          rowKey="id"
          columns={sourceColumns}
          loading={sourcesQuery.loading}
          maxHeight={220}
          onRowClick={canOperate ? (row) => toggleSource(row) : undefined}
          emptyTitle="没有可分析的未完成单据"
          emptyDescription={sourceType === 'sales_order'
            ? '销售订单只有草稿与已确认状态参与 MRP 计划，已关闭订单请先确认或新建。'
            : '生产工单只有已计划、已下达与生产中状态参与 MRP 计划，已完工/关闭工单不参与。'}
        />
      )}

      {generateError ? (
        <div style={{ marginTop: 10 }}>
          <ErrorBlock error={generateError} title="生成 MRP 计划失败" onRetry={generatePlan} />
        </div>
      ) : null}

      {lastRun ? (
        <div className="erp-warning-box is-info" style={{ marginTop: 10, marginBottom: 4 }}>
          <Icon name={lastRun.reused ? 'info' : 'check'} size={14} />
          <div>
            <div>
              {lastRun.reused ? '该来源与基准日已有待发布计划，已直接打开 ' : '已生成计划运行 '}
              <b>{lastRun.run.number}</b>（{LAST_SOURCE_LABEL(lastRun.run)}，基准日 {date(lastRun.run.as_of)}，
              计划订单 {lastRun.orders.length} 行，计划量合计 {qty(lastRun.summary.planned_qty)}）
              。自制 {lastRun.summary.make_orders} 行 / 采购 {lastRun.summary.buy_orders} 行；
              下达后生成草稿单据，不自动过账。
            </div>
            {lastRunWarnings.length ? (
              <div className="erp-small" style={{ marginTop: 4 }}>
                {lastRunWarnings.map((item, index) => <div key={index}>· {item}</div>)}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="erp-row is-between" style={{ margin: '14px 0 6px' }}>
        <div className="erp-small erp-strong">计划运行（{runTotal}）</div>
        <div className="erp-row" style={{ gap: 8 }}>
          <SearchInput value={runKeyword} onChange={(event) => { setRunKeyword(event.target.value); setRunPage(1) }} placeholder="搜索运行号或来源单号" width={210} />
          {activeRunId ? (
            <Button size="xs" variant="outline" icon="x" onClick={() => { setActiveRunId(0); setOrderPage(1); setSelectedIds([]) }}>
              清除运行筛选
            </Button>
          ) : null}
        </div>
      </div>
      <div className="erp-card" style={{ padding: '6px 10px 0' }}>
        <div className="erp-tabs">
          {RUN_STATUS_TABS.map((item) => (
            <button type="button" key={item.key || 'all'}
              className={'erp-tab' + (runStatus === item.key ? ' is-active' : '')}
              onClick={() => { setRunStatus(item.key); setRunPage(1) }}>
              {item.label}
            </button>
          ))}
          <span className="erp-tool-spacer" />
          <span className="erp-small erp-muted" style={{ alignSelf: 'center', paddingRight: 4 }}>
            待发布运行 {runSummary.planned_runs || 0} 个 · 已转单 {runSummary.converted_runs || 0} 个
          </span>
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        {runsQuery.error ? <ErrorBlock error={runsQuery.error} onRetry={() => runsQuery.reload()} /> : (
          <DataTable
            selectable={false}
            filterable={false}
            dense
            rows={runs}
            rowKey="id"
            columns={runColumns}
            loading={runsQuery.loading}
            selectedKey={activeRunId || undefined}
            maxHeight={260}
            onRowClick={pickRun}
            footer={runTotal > runPageSize
              ? <Pagination page={runPage} pageSize={runPageSize} total={runTotal} onChange={setRunPage} />
              : undefined}
            emptyTitle={runTotal ? '当前筛选没有计划运行' : '还没有 MRP 计划运行'}
            emptyDescription={runTotal
              ? '切换状态页签或调整关键字；运行列表按创建时间倒序，点击任意运行可查看其计划订单。'
              : '在上方选择销售订单或生产工单，设置分析基准日后点击「生成 MRP 计划」，缺口物料会保存为可下达的计划订单。'}
          />
        )}
      </div>

      <div className="erp-row is-between" style={{ margin: '16px 0 6px' }}>
        <div className="erp-small erp-strong">
          计划订单{currentRunLabel ? '：' + currentRunLabel : ''}（{orderTotal}）
        </div>
        <div className="erp-row" style={{ gap: 8 }}>
          <Segmented options={ORDER_TYPE_OPTIONS} value={orderType}
            onChange={(value) => { setOrderType(value); setOrderPage(1); setSelectedIds([]) }} />
          <SearchInput value={orderKeyword} onChange={(event) => { setOrderKeyword(event.target.value); setOrderPage(1); setSelectedIds([]) }}
            placeholder="搜索计划订单号、物料或来源单号" width={220} />
        </div>
      </div>
      <div className="erp-card" style={{ padding: '6px 10px 0' }}>
        <div className="erp-tabs">
          {ORDER_STATUS_TABS.map((item) => (
            <button type="button" key={item.key || 'all'}
              className={'erp-tab' + (orderStatus === item.key ? ' is-active' : '')}
              onClick={() => { setOrderStatus(item.key); setOrderPage(1); setSelectedIds([]) }}>
              {item.label}
              {item.key === 'planned' && orderSummary.planned ? <span className="erp-tab-count">{orderSummary.planned}</span> : null}
              {item.key === 'converted' && orderSummary.converted ? <span className="erp-tab-count">{orderSummary.converted}</span> : null}
              {item.key === 'cancelled' && orderSummary.cancelled ? <span className="erp-tab-count">{orderSummary.cancelled}</span> : null}
            </button>
          ))}
          <span className="erp-tool-spacer" />
          <span className="erp-small erp-muted" style={{ alignSelf: 'center', paddingRight: 4 }}>
            共 {orderSummary.orders || 0} 行 · 计划量 {qty(orderSummary.planned_qty || 0)} · 自制 {orderSummary.make_orders || 0} / 采购 {orderSummary.buy_orders || 0}
          </span>
        </div>
      </div>

      <div style={{ marginTop: 8 }}>
        {ordersQuery.error ? <ErrorBlock error={ordersQuery.error} onRetry={() => ordersQuery.reload()} /> : (
          <DataTable
            selectable={false}
            filterable={false}
            dense
            rows={orders}
            rowKey="id"
            columns={orderColumns}
            loading={ordersQuery.loading}
            maxHeight={520}
            footer={orderTotal > 0 ? (
              <div className="erp-row is-between" style={{ width: '100%', gap: 10 }}>
                <Pagination page={orderPage} pageSize={orderPageSize} total={orderTotal} onChange={setOrderPage}
                  onPageSizeChange={(size) => { setOrderPageSize(size); setOrderPage(1) }} />
                <div className="erp-row" style={{ gap: 8 }}>
                  {canOperate ? (
                    <>
                      <Checkbox checked={allPlannedSelected} onChange={toggleAllPlanned}>全选本页待发布（{plannedRows.length}）</Checkbox>
                      <Button variant="primary" icon="play" busy={releasing} disabled={!selectedPlannedIds.length}
                        onClick={releaseSelected}>批量下达（{selectedPlannedIds.length}）</Button>
                    </>
                  ) : null}
                </div>
              </div>
            ) : undefined}
            emptyTitle={orderTotal ? '当前筛选没有计划订单' : '还没有计划订单'}
            emptyDescription={orderTotal
              ? '切换状态、类型或关键字；点击上方运行行可只看该运行的计划订单。'
              : '先在上方生成 MRP 计划运行，缺口物料会按自制 / 采购拆成计划订单，待发布行可下达为工单或采购申请。'}
          />
        )}
      </div>

      <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
        <span>
          口径：计划量 = 净需求 = 毛需求 − 库存 − 在途采购；有启用 BOM 的物料按自制（make）计划，
          没有启用 BOM 的按采购（buy）计划；交期取来源单据最早交货日 / 计划完工日。
          BOM 按分析基准日选择生效版本，审批完成后的 BOM 变更不会改写已生成的计划行（行上保留当时 BOM 快照）。
          下达只生成草稿单据、不自动过账；同来源同基准日已有待发布运行时会直接返回既有运行，
          避免重复生成计划。本页不含提前期、批量、安全库存与产能约束，属于净需求级计划建议。
        </span>
      </div>
    </div>
  )
}

/** 生成结果里回显来源：run 行已带 source_type_label 与 source_number，缺失时按类型兜底。 */
function LAST_SOURCE_LABEL(run) {
  const label = run && run.source_type_label ? run.source_type_label : (SOURCE_TYPE_LABELS[run && run.source_type] || '来源')
  return label + ' ' + ((run && run.source_number) || '')
}
