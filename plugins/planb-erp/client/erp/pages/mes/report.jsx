/**
 * 扫码报工与报工过站：选择待报工工单，按当前未完工工序提交良品、不良与工时，
 * 或在「报工过站」页签按工序顺序登记过站数量与结果。
 *
 * 报工由宿主写入 mes_reports，首道工序同时按 BOM 领料并生成材料凭证；
 * 过站由宿主写入 mes_passes，回写工序过站数量并按顺序推进；
 * 提交成功后展示计件工资、物料成本与自动生成的质量事件，方便现场核对。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, EmptyState, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Progress, Section, Select, StatusBadge, Tabs,
} from '../../ui.jsx'
import { useFocusDetail } from '../../focus.js'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel, qty, today } from '../../format.js'
import { useActionGate } from '../../action-visibility.js'
import { ClosedPeriodNotice, usePeriodGuard } from '../supply/kit.jsx'

const DEFECT_TYPE_OPTIONS = [
  '尺寸超差', '外观划伤', '表面划伤', '毛刺残留', '装夹变形', '孔位偏差', '孔径超差',
  '材料缺陷', '缩孔', '冷隔', '焊点虚焊', '焊缝气孔', '焊接变形', '角度偏差',
  '回弹超差', '色差', '涂层脱落', '气密不良', '外观不良', '其他',
]

const REPORT_TABS = [
  { key: 'scan', label: '扫码报工' },
  { key: 'pass', label: '报工过站' },
]

const PASS_RESULT_OPTIONS = [
  { value: 'pass', label: '合格' },
  { value: 'fail', label: '不良' },
]

// 车间连续作业：记住上次操作工，扫码/回车后焦点自动回到扫码框，减少戴手套时的重复操作
const OPERATOR_STORAGE_KEY = 'planb-erp.mes.operator-id'

function rememberedOperatorId() {
  try { return localStorage.getItem(OPERATOR_STORAGE_KEY) || '' } catch { return '' }
}

function rememberOperatorId(value) {
  try {
    if (value) localStorage.setItem(OPERATOR_STORAGE_KEY, String(value))
    else localStorage.removeItem(OPERATOR_STORAGE_KEY)
  } catch { /* 本地存储不可用时不影响报工 */ }
}

function reportableOperation(operations) {
  const list = (Array.isArray(operations) ? operations : []).slice().sort((a, b) => Number(a.seq) - Number(b.seq))
  return list.find((op) => op.status !== 'done') || null
}

function operationReported(op) {
  return Number((op && op.good_qty) || 0) + Number((op && op.defect_qty) || 0)
}

function workersOf(master) {
  const rows = (master && Array.isArray(master.workers)) ? master.workers : []
  return rows.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.name || row.display_name || '员工') + (row.department_name ? ' · ' + row.department_name : ''),
  }))
}

/** 工序已过站数量：宿主没返回时按 0 处理，避免现场表单出现 NaN。 */
function passQtyOf(operation) {
  return Number((operation && operation.pass_qty) || 0)
}

/** 本工序剩余可过站数量 = 工单计划数量 - 本工序已过站数量。 */
function passRemainingOf(orderQty, operation) {
  return Math.max(0, Number(orderQty || 0) - passQtyOf(operation))
}

/** 最近过站记录兼容 {rows:[...]} 与数组两种响应，字段名按宿主常见写法做兜底。 */
function passRowsOf(data) {
  if (!data) return []
  if (Array.isArray(data)) return data
  return Array.isArray(data.rows) ? data.rows : []
}

/** 扫码报工页签：保留原有扫码选择工单、报工序与报工结果展示，不改动报工业务逻辑。 */
function ScanReportPanel(props) {
  const { tab, onTab } = props || {}
  const { currentPeriod, toast, navigate, bootstrap } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate()

  const [scan, setScan] = useState('')
  const [selectedId, setSelectedId] = useState(0)
  const [operationId, setOperationId] = useState('')
  const [goodQty, setGoodQty] = useState('')
  const [defectQty, setDefectQty] = useState('')
  const [defectType, setDefectType] = useState('')
  const [defectReason, setDefectReason] = useState('')
  const [hours, setHours] = useState('')
  const [operatorId, setOperatorId] = useState(() => rememberedOperatorId())
  const [remark, setRemark] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const scanWrapRef = useRef(null)

  const openOrdersQuery = useQuery('/mes/work-orders', { pageSize: 200 })
  const detailQuery = useQuery('/mes/work-orders/' + selectedId, {}, { enabled: selectedId > 0 })
  const masterQuery = useQuery('/mes/master')
  const reportsQuery = useQuery('/mes/reports', { period: currentPeriod, pageSize: 12 })

  // 从「报工过站」切回报工页签时刷新列表与当前工单，避免继续展示切换前的旧进度
  const previousTabRef = useRef('scan')
  useEffect(() => {
    const previous = previousTabRef.current
    previousTabRef.current = tab
    if (tab !== 'scan' || previous === 'scan') return
    openOrdersQuery.reload()
    reportsQuery.reload()
    if (selectedId > 0) detailQuery.reload()
  }, [tab])

  const openOrders = useMemo(() => {
    const rows = (openOrdersQuery.data && Array.isArray(openOrdersQuery.data.rows)) ? openOrdersQuery.data.rows : []
    return rows.filter((row) => row.status === 'released' || row.status === 'in_progress')
  }, [openOrdersQuery.data])

  const keyword = scan.trim().toLowerCase()
  const filteredOrders = useMemo(() => {
    if (!keyword) return openOrders
    return openOrders.filter((row) => {
      const text = [
        row.number, row.material_code, row.material_name, row.workshop,
        row.batch_no, row.plan_start, row.plan_end,
      ].filter(Boolean).join(' ').toLowerCase()
      return text.includes(keyword)
    })
  }, [openOrders, keyword])

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const operations = useMemo(() => {
    const list = (detail && Array.isArray(detail.operations)) ? detail.operations : []
    return list.slice().sort((a, b) => Number(a.seq) - Number(b.seq))
  }, [detail])
  const currentOperation = reportableOperation(operations)
  const workers = workersOf(masterQuery.data)
  const workerOptions = workers
  const orderClosed = detailRow ? guard.isClosed(detailRow.period) : false
  const reportDatePeriod = today().slice(0, 7)
  const reportDateClosed = guard.isClosed(reportDatePeriod)
  const orderLoading = detailQuery.loading && !detailRow
  const reportedOfCurrent = operationReported(currentOperation)
  const remainingOfCurrent = detailRow && currentOperation
    ? Math.max(0, Number(detailRow.qty) - reportedOfCurrent)
    : 0
  const wagePreview = currentOperation
    ? Math.round(Number(goodQty || 0) * Number(currentOperation.piece_rate || 0) * 100) / 100
    : 0

  useEffect(() => {
    if (!detail || !detail.row) return
    const op = reportableOperation(detail.operations)
    setOperationId(op ? String(op.id) : '')
    setHours(op && Number(op.plan_hours) > 0 ? String(op.plan_hours) : '')
    setGoodQty('')
    setDefectQty('')
    setDefectType('')
    setDefectReason('')
    setRemark('')
    setError('')
    setResult(null)
  }, [detail && detail.row && detail.row.id])

  useEffect(() => {
    if (!workers.length) return
    const hasWorker = (value) => workers.some((item) => String(item.value) === String(value))
    if (operatorId && hasWorker(operatorId)) return
    const remembered = rememberedOperatorId()
    setOperatorId(hasWorker(remembered) ? remembered : workers[0].value)
  }, [operatorId, workers])

  const focusScan = () => {
    const input = scanWrapRef.current ? scanWrapRef.current.querySelector('input') : null
    if (input) {
      input.focus()
      if (typeof input.select === 'function') input.select()
    }
  }

  const changeOperator = (value) => {
    setOperatorId(value)
    rememberOperatorId(value)
  }

  const chooseOrder = (row) => {
    setSelectedId(row.id)
    setError('')
    setResult(null)
  }

  const handleScan = () => {
    const text = scan.trim().toLowerCase()
    if (!text) { setError('请输入或扫描工单号。'); return }
    const exact = openOrders.find((row) => String(row.number || '').toLowerCase() === text)
    if (exact) { chooseOrder(exact); setScan(''); return }
    const matches = filteredOrders
    if (matches.length === 1) { chooseOrder(matches[0]); setScan(''); return }
    if (!matches.length) { setError('没有找到待报工工单「' + scan.trim() + '」；确认单号，或直接在下方列表选择。'); return }
    setError('匹配到 ' + matches.length + ' 张工单，请输入完整工单号。')
  }

  const resetFormQuantities = () => {
    setGoodQty('')
    setDefectQty('')
    setDefectType('')
    setDefectReason('')
    setRemark('')
  }

  const submit = async () => {
    setError('')
    if (!canWrite) { setError('当前操作员没有业务单据写权限，不能报工。'); return }
    if (guard.currentClosed) { setError('当前期间 ' + currentPeriod + ' 已结账，不能报工。'); return }
    if (reportDateClosed) { setError(reportDatePeriod + ' 期间已结账，不能报工。'); return }
    if (!detailRow) { setError('请先选择待报工工单。'); return }
    if (orderClosed) { setError(detailRow.period + ' 期间已结账，不能报工。'); return }
    if (!currentOperation) { setError('该工单所有工序已完工，请在工单中心完工或关闭工单。'); return }
    if (!operationId) { setError('请选择报工工序。'); return }
    if (String(currentOperation.id) !== String(operationId)) {
      setError('只能报当前第一个未完工工序：' + currentOperation.seq + ' · ' + currentOperation.name + '。')
      return
    }
    const good = Number(goodQty) || 0
    const defect = Number(defectQty) || 0
    if (good < 0 || defect < 0) { setError('良品与不良数量不能为负数。'); return }
    if (good + defect <= 0) { setError('请填写良品或不良数量。'); return }
    if (good + defect > remainingOfCurrent) {
      setError('报工数量超过本工序剩余数量 ' + qty(remainingOfCurrent) + '。')
      return
    }
    if (defect > 0 && !defectType) { setError('有不良品时必须选择不良类型。'); return }
    if (workers.length && !operatorId) { setError('请选择操作工。'); return }
    setBusy(true)
    try {
      const response = await api.post('/mes/reports', {
        work_order_id: Number(selectedId),
        operation_id: Number(operationId),
        operator_id: operatorId ? Number(operatorId) : undefined,
        good_qty: good,
        defect_qty: defect,
        defect_type: defect > 0 ? defectType : '',
        defect_reason: defect > 0 ? defectReason : '',
        hours: Number(hours) || 0,
        remark: remark || undefined,
      })
      const report = response.report || null
      const qualityEvents = Array.isArray(response.qualityEvents) ? response.qualityEvents : []
      setResult({
        report,
        qualityEvents,
        materialCost: Number(response.materialCost || 0),
      })
      const wage = report && report.piece_wage !== undefined ? money(report.piece_wage) : money(wagePreview)
      toast('报工已提交：良品 ' + qty(good) + ' 件，计件 ' + wage + (qualityEvents.length ? '，已生成 ' + qualityEvents.length + ' 条质量事件' : ''), 'success')
      resetFormQuantities()
      setScan('')
      setTimeout(focusScan, 0)
      detailQuery.reload()
      openOrdersQuery.reload()
      reportsQuery.reload()
    } catch (submitError) {
      setError(submitError.message || '报工提交失败')
    } finally {
      setBusy(false)
    }
  }

  const orderColumns = [
    { key: 'number', title: '工单号', width: 132, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'material', title: '成品', width: 168, render: (row) => (row.material_code || '') + ' ' + (row.material_name || '') },
    { key: 'qty', title: '数量', width: 70, align: 'right', render: (row) => qty(row.qty) },
    { key: 'progress', title: '进度', width: 84, render: (row) => <Progress value={row.progress} /> },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const operationColumns = [
    { key: 'seq', title: '序', width: 38, render: (row) => row.seq },
    { key: 'name', title: '工序', width: 132, render: (row) => row.name },
    { key: 'work_center', title: '工作中心', width: 104, render: (row) => row.work_center || '—' },
    { key: 'plan_hours', title: '计划工时', width: 82, align: 'right', render: (row) => qty(row.plan_hours) },
    { key: 'good_qty', title: '良品', width: 66, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'defect_qty', title: '不良', width: 66, align: 'right', render: (row) => qty(row.defect_qty) },
    { key: 'piece_rate', title: '工价', width: 74, align: 'right', render: (row) => money(row.piece_rate) },
    { key: 'status', title: '状态', width: 76, render: (row) => <Badge tone={row.status === 'done' ? 'success' : row.status === 'doing' ? 'amber' : 'neutral'}>{row.status_label || (row.status === 'done' ? '已完成' : row.status === 'doing' ? '进行中' : '待开工')}</Badge> },
  ]

  const recentColumns = [
    { key: 'number', title: '报工单号', width: 128, render: (row) => row.number },
    { key: 'date', title: '日期', width: 92, render: (row) => date(row.date) },
    { key: 'work_order_number', title: '工单', width: 128, render: (row) => row.work_order_number || '—' },
    { key: 'operation_name', title: '工序', width: 128, render: (row) => row.operation_name || '—' },
    { key: 'operator_name', title: '操作工', width: 90, render: (row) => row.operator_name || '—' },
    { key: 'good_qty', title: '良品', width: 70, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'defect_qty', title: '不良', width: 70, align: 'right', render: (row) => (Number(row.defect_qty) > 0 ? <span style={{ color: 'var(--danger)' }}>{qty(row.defect_qty)}</span> : qty(row.defect_qty)) },
    { key: 'hours', title: '工时', width: 68, align: 'right', render: (row) => qty(row.hours) },
    { key: 'piece_wage', title: '计件工资', width: 96, align: 'right', render: (row) => money(row.piece_wage) },
  ]

  const qualityColumns = [
    { key: 'id', title: '事件号', width: 74, render: (row) => row.id },
    { key: 'defect_type', title: '不良类型', width: 108, render: (row) => row.defect_type || '—' },
    { key: 'qty', title: '不良数量', width: 82, align: 'right', render: (row) => qty(row.qty) },
    { key: 'reason', title: '原因', render: (row) => row.reason || '—' },
    { key: 'disposition', title: '处置', width: 84, render: (row) => <Badge tone="amber">待处置</Badge> },
  ]

  const hasOperator = workers.length > 0
  // 提交动作统一走动作可见性：无写权限、当前期间 / 日期期间 / 工单期间已结账、无当前工序时直接不显示按钮。
  const canReport = allow({
    statuses: ['released', 'in_progress'],
    when: () => Boolean(currentOperation) && !guard.currentClosed && !reportDateClosed,
  }, detailRow, { closed: orderClosed })

  const stepQty = (setter, value, delta, max) => {
    const next = Math.max(0, Math.min(Math.max(0, Number(max) || 0), (Number(value) || 0) + delta))
    setter(next > 0 ? String(next) : '')
  }

  // 车间键盘/扫码枪习惯：Ctrl+Enter 提交，Esc 清空本次数量并回到扫码框
  const handlePanelKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      if (!busy && canReport) submit()
      return
    }
    if (event.key === 'Escape' && event.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) {
      event.preventDefault()
      resetFormQuantities()
      setError('')
      focusScan()
    }
  }

  return (
    <div onKeyDown={handlePanelKeyDown}>
      <PageHeader
        title="扫码报工"
        subtitle={(bootstrap && bootstrap.company ? (bootstrap.company.short_name || bootstrap.company.name) : '本公司') + ' · ' + periodLabel(currentPeriod) + ' · 工位扫码报工，首道工序自动按 BOM 领料'}
        tabs={<Tabs items={REPORT_TABS} value={tab} onChange={onTab} />}
        actions={(
          <>
            <Button icon="factory" onClick={() => navigate('mes-orders')}>工单中心</Button>
            <Button icon="refresh" onClick={() => { openOrdersQuery.reload(); reportsQuery.reload() }}>刷新</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-mes-scan">
        <div className="erp-mes-scan-input" ref={scanWrapRef}>
          <span className="erp-mes-scan-icon"><Icon name="search" size={17} /></span>
          <Input
            className="erp-mes-scan-field"
            value={scan}
            onChange={(event) => setScan(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); handleScan() } }}
            placeholder="扫描工单条码 / 输入工单号后回车"
            ariaLabel="扫描或输入工单号"
            autoFocus
          />
          <Button size="lg" variant="primary" icon="play" onClick={handleScan}>识别工单</Button>
        </div>
        <div className="erp-mes-scan-meta">
          <span className="erp-mes-lamp is-on"><i />{openOrders.length} 张在制工单</span>
          <span className="erp-mes-lamp">{periodLabel(currentPeriod)}</span>
          <Button icon="refresh" variant="ghost" onClick={() => { openOrdersQuery.reload(); reportsQuery.reload() }}>刷新</Button>
        </div>
      </div>

      <div className="erp-mes-layout">
        <Section
          title="在制工单"
          icon="clipboard"
          extra={<span className="erp-muted">{filteredOrders.length} 张</span>}
          flush
        >
          {error && !detailRow ? <div className="erp-warning-box is-danger erp-mes-alert"><Icon name="alert-circle" size={14} />{error}</div> : null}
          {openOrdersQuery.error ? <ErrorBlock error={openOrdersQuery.error} onRetry={() => openOrdersQuery.reload()} /> : (
            <div className="erp-mes-queue">
              {filteredOrders.map((row) => (
                <button
                  type="button"
                  key={row.id}
                  className={'erp-mes-order' + (Number(selectedId) === Number(row.id) ? ' is-active' : '')}
                  onClick={() => chooseOrder(row)}
                  aria-label={'选择工单 ' + row.number}
                >
                  <span className="erp-mes-order-top">
                    <b className="erp-mono-num">{row.number}</b>
                    <StatusBadge status={row.status} />
                  </span>
                  <span className="erp-mes-order-mat">{(row.material_code || '') + ' ' + (row.material_name || '')}</span>
                  <span className="erp-mes-order-foot">
                    <span>计划 <b className="erp-mono-num">{qty(row.qty)}</b></span>
                    <span>{Math.max(0, Math.min(100, Number(row.progress) || 0))}%</span>
                  </span>
                  <Progress value={row.progress} />
                </button>
              ))}
              {openOrdersQuery.loading && !filteredOrders.length ? <div className="erp-loading"><span className="erp-spinner" />正在读取在制工单…</div> : null}
              {!openOrdersQuery.loading && !filteredOrders.length ? (
                <EmptyState
                  icon="clipboard"
                  title={keyword ? '没有匹配的工单' : '当前没有在制工单'}
                  description={keyword ? '换一个工单号，或清空扫描框查看全部。' : '工单需要在工单中心下达并开工后才会出现在这里。'}
                  action={<Button size="sm" onClick={() => navigate('mes-orders')}>去工单中心</Button>}
                />
              ) : null}
            </div>
          )}
        </Section>

        <Section
          title="现场操作台"
          icon="factory"
          extra={detailRow ? <StatusBadge status={detailRow.status} /> : <span className="erp-muted">等待扫码</span>}
        >
          {!selectedId ? (
            <div className="erp-mes-idle">
              <span className="erp-mes-idle-icon"><Icon name="search" size={30} /></span>
              <b>等待工单扫码</b>
              <span>用扫码枪扫描工单条码，或点击左侧在制工单进入报工。</span>
            </div>
          ) : orderLoading ? (
            <div className="erp-loading"><span className="erp-spinner" />正在读取工单工序…</div>
          ) : detailQuery.error ? (
            <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} />
          ) : detailRow ? (
            <>
              <div className="erp-mes-orderbar">
                <div className="erp-mes-orderbar-main">
                  <div className="erp-mes-orderbar-number erp-mono-num">{detailRow.number}</div>
                  <div className="erp-mes-orderbar-mat">{(detailRow.material_code || '') + ' · ' + (detailRow.material_name || '—')}</div>
                  <div className="erp-mes-orderbar-sub">{detailRow.workshop || '未指定车间'} · 当前工序 {currentOperation ? currentOperation.seq + ' · ' + currentOperation.name : '全部完成'}</div>
                </div>
                <div className="erp-mes-stats">
                  <div><span>计划数量</span><b className="erp-mono-num">{qty(detailRow.qty)}</b></div>
                  <div><span>已完工</span><b className="erp-mono-num">{qty(detailRow.completed_qty)}</b></div>
                  <div className={remainingOfCurrent > 0 ? 'is-amber' : ''}><span>本工序剩余</span><b className="erp-mono-num">{currentOperation ? qty(remainingOfCurrent) : '—'}</b></div>
                </div>
              </div>

              {orderClosed ? <div className="erp-warning-box is-warn erp-mes-alert"><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该工单只读，不能报工。</div> : null}
              {!canWrite ? <div className="erp-warning-box is-warn erp-mes-alert"><Icon name="lock" size={14} />当前操作员没有业务单据写权限，不能提交报工。</div> : null}
              {!guard.currentClosed && reportDateClosed ? <div className="erp-warning-box is-warn erp-mes-alert"><Icon name="lock" size={14} />{reportDatePeriod} 期间已结账，不能报工。</div> : null}
              {!currentOperation ? <div className="erp-warning-box is-warn erp-mes-alert"><Icon name="check-circle" size={14} />该工单所有工序已完工，如需补报请联系计划员，或直接办理完工。</div> : null}

              <div className="erp-mes-optiles">
                {operations.map((op) => (
                  <div
                    key={op.id}
                    className={'erp-mes-optile' + (currentOperation && Number(currentOperation.id) === Number(op.id) ? ' is-current' : '') + (op.status === 'done' ? ' is-done' : '')}
                  >
                    <span className="erp-mes-optile-seq">{op.seq}</span>
                    <span className="erp-mes-optile-name">{op.name}</span>
                    <span className="erp-mes-optile-meta">{op.work_center || '未分配工作中心'}</span>
                    <span className="erp-mes-optile-meta">良 {qty(op.good_qty)} / 不良 {qty(op.defect_qty)}</span>
                  </div>
                ))}
              </div>

              <div className="erp-mes-entry">
                <div className="erp-mes-qtybox is-good">
                  <div className="erp-mes-qty-head"><span>良品数量</span><span className="erp-muted">最多 {qty(remainingOfCurrent)} 件</span></div>
                  <div className="erp-mes-qty-control">
                    <button type="button" className="erp-mes-step" aria-label="良品减少一件" disabled={!currentOperation} onClick={() => stepQty(setGoodQty, goodQty, -1, remainingOfCurrent)}>−</button>
                    <Input className="erp-mes-qty-input" type="number" value={goodQty} onChange={(event) => setGoodQty(event.target.value)} inputMode="decimal" min="0" step="1" placeholder="0" ariaLabel="良品数量" />
                    <button type="button" className="erp-mes-step" aria-label="良品增加一件" disabled={!currentOperation} onClick={() => stepQty(setGoodQty, goodQty, 1, Math.max(0, remainingOfCurrent - (Number(defectQty) || 0)))}>+</button>
                  </div>
                  <div className="erp-mes-qty-foot">
                    <span>只有良品计入计件工资</span>
                    <span className="erp-mes-quick">
                      <button type="button" onClick={() => setGoodQty(String(Math.max(0, remainingOfCurrent - (Number(defectQty) || 0))))}>全部剩余</button>
                      <button type="button" onClick={() => setGoodQty('')}>清零</button>
                    </span>
                  </div>
                </div>
                <div className="erp-mes-qtybox is-defect">
                  <div className="erp-mes-qty-head"><span>不良数量</span><span className="erp-muted">有不良必须选择类型</span></div>
                  <div className="erp-mes-qty-control">
                    <button type="button" className="erp-mes-step" aria-label="不良减少一件" disabled={!currentOperation} onClick={() => stepQty(setDefectQty, defectQty, -1, remainingOfCurrent)}>−</button>
                    <Input className="erp-mes-qty-input" type="number" value={defectQty} onChange={(event) => setDefectQty(event.target.value)} inputMode="decimal" min="0" step="1" placeholder="0" ariaLabel="不良数量" />
                    <button type="button" className="erp-mes-step" aria-label="不良增加一件" disabled={!currentOperation} onClick={() => stepQty(setDefectQty, defectQty, 1, Math.max(0, remainingOfCurrent - (Number(goodQty) || 0)))}>+</button>
                  </div>
                  <div className="erp-mes-qty-foot">
                    <span>不良将生成待处置质量事件</span>
                    <span className="erp-mes-quick">
                      <button type="button" onClick={() => setDefectQty('1')}>1</button>
                      <button type="button" onClick={() => setDefectQty('2')}>2</button>
                      <button type="button" onClick={() => setDefectQty('5')}>5</button>
                      <button type="button" onClick={() => setDefectQty('')}>清零</button>
                    </span>
                  </div>
                </div>
              </div>

              {Number(defectQty) > 0 ? (
                <div className="erp-mes-defect">
                  <Field label="不良类型" required>
                    <Select value={defectType} onChange={(event) => setDefectType(event.target.value)} options={DEFECT_TYPE_OPTIONS} placeholder="选择不良类型" />
                  </Field>
                  <Field label="不良原因">
                    <Input value={defectReason} onChange={(event) => setDefectReason(event.target.value)} placeholder="如：刀具磨损、来料尺寸偏小" />
                  </Field>
                </div>
              ) : null}

              <div className="erp-mes-extra">
                <Field label="操作工" required={hasOperator}>
                  <Select value={operatorId} onChange={(event) => changeOperator(event.target.value)} options={workerOptions} placeholder={masterQuery.loading ? '正在读取员工…' : (hasOperator ? '请选择操作工' : '未维护员工，可由系统留空')} disabled={!hasOperator} />
                </Field>
                <Field label="操作工时（小时）" hint="默认带出工序计划工时，可按实际投入修改">
                  <Input type="number" value={hours} onChange={(event) => setHours(event.target.value)} inputMode="decimal" min="0" step="0.1" placeholder="0" />
                </Field>
                <Field label="备注">
                  <Input value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="如：首件复核、换模后试产" />
                </Field>
              </div>

              {error ? <div className="erp-warning-box is-danger erp-mes-alert"><Icon name="alert-circle" size={14} />{error}</div> : null}

              <div className="erp-mes-submitbar">
                <div className="erp-mes-wage">
                  <span className="erp-muted">预计计件工资</span>
                  <b className="erp-mono-num">{money(wagePreview)}</b>
                  {currentOperation && Number(currentOperation.seq) === 1 ? <span className="erp-small erp-muted">首道工序报工将按 BOM 领料并生成材料凭证</span> : null}
                </div>
                <div className="erp-mes-actions">
                  {canReport ? <span className="erp-mes-shortcut">Ctrl/⌘ + Enter 提交 · Esc 清空数量</span> : null}
                  <Button variant="outline" icon="rotate-ccw" onClick={resetFormQuantities} disabled={busy}>重置</Button>
                  {canReport ? <Button size="lg" variant="primary" icon="check-circle" onClick={submit} busy={busy} disabled={busy}>提交报工</Button> : null}
                </div>
              </div>

              <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
                只允许报当前第一个未完工工序；提交后工序进度、工单状态、计件工资与质量事件由系统自动回写。
              </div>
            </>
          ) : <ErrorBlock error="未返回工单数据" />}
        </Section>
      </div>

      {result ? (
        <div style={{ marginBottom: 12 }}>
          <Section
            title="最近一次报工结果"
            icon="check-circle"
            extra={<Button size="xs" variant="link" onClick={() => navigate('mes-quality')}>去质量追溯</Button>}
          >
            <div className="erp-kpi-grid is-4" style={{ marginBottom: 10 }}>
              <Kpi label="报工单号" value={result.report ? result.report.number : '—'} icon="clipboard" foot={<span>已写入 mes_reports</span>} />
              <Kpi label="计件工资" value={result.report ? money(result.report.piece_wage) : '—'} icon="coins" tone="accent" foot={<span>良品 × 工序工价</span>} />
              <Kpi label="物料成本" value={money(result.materialCost)} icon="package" foot={<span>首道工序按 BOM 领料金额</span>} />
              <Kpi label="质量事件" value={qty(result.qualityEvents.length, 0)} icon="alert-circle" tone={result.qualityEvents.length ? 'warn' : undefined} foot={<span>不良自动生成待处置事件</span>} />
            </div>
            {result.qualityEvents.length ? (
              <DataTable dense rows={result.qualityEvents} rowKey="id" columns={qualityColumns} loading={false} />
            ) : (
              <div className="erp-small erp-muted">本次报工没有不良，未生成质量事件。</div>
            )}
          </Section>
        </div>
      ) : null}

      <Section
        title="本期最近报工"
        icon="history"
        extra={<span className="erp-muted">{periodLabel(currentPeriod)}</span>}
        flush
      >
        <DataTable
          dense
          rows={(reportsQuery.data && Array.isArray(reportsQuery.data.rows)) ? reportsQuery.data.rows : []}
          rowKey="id"
          columns={recentColumns}
          loading={reportsQuery.loading}
          error={reportsQuery.error}
          maxHeight={280}
          emptyTitle="本期还没有报工"
          emptyDescription="提交第一笔报工后，这里会按时间倒序列出本期报工。"
        />
      </Section>
    </div>
  )
}

/** 报工过站页签：按工序顺序登记过站，当前工序高亮，工位与数量默认取自当前工序。 */
function PassStationPanel(props) {
  const { tab, onTab } = props || {}
  const { currentPeriod, toast, navigate, bootstrap } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate()

  const [scan, setScan] = useState('')
  const [selectedId, setSelectedId] = useState(0)
  const [workCenterId, setWorkCenterId] = useState('')
  const [operatorId, setOperatorId] = useState(() => rememberedOperatorId())
  const [passQty, setPassQty] = useState('')
  const scanWrapRef = useRef(null)
  const [result, setResult] = useState('pass')
  const [defectType, setDefectType] = useState('')
  const [reason, setReason] = useState('')
  const [remark, setRemark] = useState('')
  const [passDate, setPassDate] = useState(today())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const openOrdersQuery = useQuery('/mes/work-orders', { pageSize: 200 })
  const detailQuery = useQuery('/mes/work-orders/' + selectedId, {}, { enabled: selectedId > 0 })
  const masterQuery = useQuery('/mes/master')
  const passesQuery = useQuery('/mes/passes', { period: currentPeriod, pageSize: 10 })

  // 可过站工单与扫码报工共用同一口径：只列已下达与生产中
  const openOrders = useMemo(() => {
    const rows = (openOrdersQuery.data && Array.isArray(openOrdersQuery.data.rows)) ? openOrdersQuery.data.rows : []
    return rows.filter((row) => row.status === 'released' || row.status === 'in_progress')
  }, [openOrdersQuery.data])

  const keyword = scan.trim().toLowerCase()
  const filteredOrders = useMemo(() => {
    if (!keyword) return openOrders
    return openOrders.filter((row) => {
      const text = [
        row.number, row.material_code, row.material_name, row.workshop,
        row.batch_no, row.plan_start, row.plan_end,
      ].filter(Boolean).join(' ').toLowerCase()
      return text.includes(keyword)
    })
  }, [openOrders, keyword])

  const masterData = masterQuery.data
  const workCenters = useMemo(() => (masterData && Array.isArray(masterData.workCenters) ? masterData.workCenters : []), [masterData])
  const workCenterOptions = useMemo(() => workCenters.map((row) => ({
    value: String(row.id),
    label: row.name || row.code,
  })), [workCenters])
  const workers = workersOf(masterQuery.data)

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const operations = useMemo(() => {
    const list = (detail && Array.isArray(detail.operations)) ? detail.operations : []
    return list.slice().sort((a, b) => Number(a.seq) - Number(b.seq))
  }, [detail])
  const currentOperation = reportableOperation(operations)
  const orderClosed = detailRow ? guard.isClosed(detailRow.period) : false
  const orderLoading = detailQuery.loading && !detailRow
  const reportedQtyOfCurrent = currentOperation
    ? Number(currentOperation.good_qty || 0) + Number(currentOperation.defect_qty || 0)
    : 0
  const passedQtyOfCurrent = passQtyOf(currentOperation)
  const remainingOfCurrent = detailRow && currentOperation ? passRemainingOf(detailRow.qty, currentOperation) : 0
  const passDateClosed = Boolean(passDate) && guard.isClosed(passDate.slice(0, 7))
  const passRows = passRowsOf(passesQuery.data)
  // 提交过站按工单状态、当前期间、工单期间与过站日期期间判断，任一结账或无写权限时不显示按钮。
  const canPass = allow({
    statuses: ['released', 'in_progress'],
    when: () => Boolean(currentOperation) && !guard.currentClosed && !passDateClosed,
  }, detailRow, { closed: orderClosed })

  // 选中工单或当前工序推进后重填默认值：工位取当前工序工作中心，数量取本工序剩余数量
  useEffect(() => {
    if (!detail || !detail.row) return
    const operation = reportableOperation(detail.operations)
    const centers = (masterData && Array.isArray(masterData.workCenters)) ? masterData.workCenters : []
    let centerId = ''
    if (operation) {
      if (operation.work_center_id) centerId = String(operation.work_center_id)
      else if (operation.work_center) {
        const matched = centers.find((item) => String(item.name || '') === String(operation.work_center))
        if (matched) centerId = String(matched.id)
      }
    }
    setWorkCenterId(centerId)
    setPassQty(operation ? String(passRemainingOf(detail.row.qty, operation)) : '')
    setResult('pass')
    setDefectType('')
    setReason('')
    setRemark('')
    setError('')
  }, [detail, masterData])

  useEffect(() => {
    if (!workers.length) return
    const hasWorker = (value) => workers.some((item) => String(item.value) === String(value))
    if (operatorId && hasWorker(operatorId)) return
    const remembered = rememberedOperatorId()
    setOperatorId(hasWorker(remembered) ? remembered : workers[0].value)
  }, [operatorId, workers])

  const focusScan = () => {
    const input = scanWrapRef.current ? scanWrapRef.current.querySelector('input') : null
    if (input) {
      input.focus()
      if (typeof input.select === 'function') input.select()
    }
  }

  const changeOperator = (value) => {
    setOperatorId(value)
    rememberOperatorId(value)
  }

  const resetPassEntry = () => {
    setPassQty(String(remainingOfCurrent))
    setDefectType('')
    setReason('')
    setRemark('')
    setError('')
  }

  // 过站连续作业：Ctrl+Enter 提交，Esc 恢复本工序剩余数量并回到扫码框
  const handlePanelKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      if (!busy && canPass) submit()
      return
    }
    if (event.key === 'Escape' && event.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) {
      event.preventDefault()
      resetPassEntry()
      focusScan()
    }
  }

  const chooseOrder = (row) => {
    setSelectedId(row.id)
    setError('')
  }

  const handleScan = () => {
    const text = scan.trim().toLowerCase()
    if (!text) { setError('请输入或扫描工单号。'); return }
    const exact = openOrders.find((row) => String(row.number || '').toLowerCase() === text)
    if (exact) { chooseOrder(exact); setScan(''); return }
    const matches = filteredOrders
    if (matches.length === 1) { chooseOrder(matches[0]); setScan(''); return }
    if (!matches.length) { setError('没有找到待过站工单「' + scan.trim() + '」；确认单号，或直接在下方列表选择。'); return }
    setError('匹配到 ' + matches.length + ' 张工单，请输入完整工单号。')
  }

  const submit = async () => {
    setError('')
    if (!canWrite) { setError('当前操作员没有业务单据写权限，不能过站。'); return }
    if (guard.currentClosed) { setError('当前期间 ' + currentPeriod + ' 已结账，不能过站。'); return }
    if (!detailRow) { setError('请先选择待过站工单。'); return }
    if (orderClosed) { setError(detailRow.period + ' 期间已结账，不能过站。'); return }
    if (!currentOperation) { setError('该工单所有工序已完工，不能继续过站。'); return }
    if (!passDate) { setError('请选择过站日期。'); return }
    if (guard.isClosed(passDate.slice(0, 7))) { setError(passDate.slice(0, 7) + ' 期间已结账，不能过站。'); return }
    const qtyValue = Number(passQty)
    if (!(qtyValue > 0)) { setError('过站数量必须大于零。'); return }
    if (qtyValue - remainingOfCurrent > 0.004) { setError('过站数量超过本工序剩余数量 ' + qty(remainingOfCurrent) + '。'); return }
    if (workCenters.length && !workCenterId) { setError('请选择工位。'); return }
    if (workers.length && !operatorId) { setError('请选择操作工。'); return }
    if (result === 'fail' && !defectType) { setError('过站结果为不良时必须选择不良类型。'); return }
    const center = workCenters.find((item) => String(item.id) === String(workCenterId)) || null
    const station = center ? (center.name || center.code || '') : (currentOperation.work_center || '')
    setBusy(true)
    try {
      const response = await api.post('/mes/passes', {
        work_order_id: Number(selectedId),
        operation_id: Number(currentOperation.id),
        operator_id: operatorId ? Number(operatorId) : undefined,
        work_center_id: center ? Number(center.id) : (currentOperation.work_center_id ? Number(currentOperation.work_center_id) : undefined),
        station,
        qty: qtyValue,
        result,
        defect_type: result === 'fail' ? defectType : '',
        reason: result === 'fail' ? reason : '',
        remark: remark || undefined,
        date: passDate,
      })
      const passRow = response && response.pass ? response.pass : null
      const qualityEvents = response && Array.isArray(response.qualityEvents) ? response.qualityEvents : []
      toast('过站已提交：' + currentOperation.seq + ' · ' + currentOperation.name + ' ' +
        (result === 'pass' ? '合格' : '不良') + ' ' + qty(qtyValue) + ' 件' +
        (passRow && passRow.result_label ? '，结果 ' + passRow.result_label : '') +
        (qualityEvents.length ? '，已生成 ' + qualityEvents.length + ' 条待处置质量事件' : ''), 'success')
      setScan('')
      setTimeout(focusScan, 0)
      detailQuery.reload()
      openOrdersQuery.reload()
      passesQuery.reload()
    } catch (submitError) {
      setError(submitError.message || '过站提交失败')
    } finally {
      setBusy(false)
    }
  }

  const orderColumns = [
    { key: 'number', title: '工单号', width: 132, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'material', title: '成品', width: 168, render: (row) => (row.material_code || '') + ' ' + (row.material_name || '') },
    { key: 'qty', title: '数量', width: 70, align: 'right', render: (row) => qty(row.qty) },
    { key: 'progress', title: '进度', width: 84, render: (row) => <Progress value={row.progress} /> },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const passOperationColumns = [
    {
      key: 'seq', title: '序', width: 40,
      render: (row) => <span style={{ fontWeight: currentOperation && row.id === currentOperation.id ? 650 : 400 }}>{row.seq}</span>,
    },
    {
      key: 'name', title: '工序', width: 140,
      render: (row) => (
        <span style={{
          color: currentOperation && row.id === currentOperation.id ? 'var(--accent)' : undefined,
          fontWeight: currentOperation && row.id === currentOperation.id ? 600 : 400,
        }}>{row.name}</span>
      ),
    },
    { key: 'work_center', title: '工作中心', width: 116, render: (row) => row.work_center || '—' },
    {
      key: 'status', title: '状态', width: 88,
      render: (row) => (currentOperation && row.id === currentOperation.id
        ? <Badge tone="accent" dot>当前工序</Badge>
        : <StatusBadge status={row.status} />),
    },
    {
      key: 'reported_qty', title: '已报工数量', width: 108, align: 'right',
      render: (row) => qty(Number(row.good_qty || 0) + Number(row.defect_qty || 0)),
    },
    { key: 'pass_qty', title: '已过站数量', width: 108, align: 'right', render: (row) => qty(passQtyOf(row)) },
  ]

  const recentPassColumns = [
    { key: 'date', title: '日期', width: 92, render: (row) => date(row.date) },
    {
      key: 'work_order', title: '工单', width: 132,
      render: (row) => row.work_order_number || row.work_order_no || '—',
    },
    { key: 'operation', title: '工序', width: 128, render: (row) => row.operation_name || row.operation || '—' },
    { key: 'station', title: '工位', width: 118, render: (row) => row.station || row.work_center || '—' },
    { key: 'operator', title: '操作工', width: 96, render: (row) => row.operator_name || row.operator || '—' },
    { key: 'qty', title: '数量', width: 76, align: 'right', render: (row) => qty(row.qty) },
    {
      key: 'result', title: '结果', width: 80,
      render: (row) => (
        <Badge tone={row.result === 'fail' ? 'danger' : 'success'}>
          {row.result_label || (row.result === 'fail' ? '不良' : '合格')}
        </Badge>
      ),
    },
    { key: 'remark', title: '备注', width: 160, render: (row) => row.remark || <span className="erp-dim">—</span> },
  ]

  return (
    <div onKeyDown={handlePanelKeyDown}>
      <PageHeader
        title="报工过站"
        subtitle={(bootstrap && bootstrap.company ? (bootstrap.company.short_name || bootstrap.company.name) : '本公司') + ' · ' + periodLabel(currentPeriod) + ' · 按工序顺序登记过站，数量默认本工序剩余'}
        tabs={<Tabs items={REPORT_TABS} value={tab} onChange={onTab} />}
        actions={(
          <>
            <Button icon="factory" onClick={() => navigate('mes-orders')}>工单中心</Button>
            <Button icon="refresh" onClick={() => { openOrdersQuery.reload(); passesQuery.reload(); if (selectedId) detailQuery.reload() }}>刷新</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-mes-scan">
        <div className="erp-mes-scan-input" ref={scanWrapRef}>
          <span className="erp-mes-scan-icon"><Icon name="search" size={17} /></span>
          <Input
            className="erp-mes-scan-field"
            value={scan}
            onChange={(event) => setScan(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); handleScan() } }}
            placeholder="扫描工单条码 / 输入工单号后回车"
            ariaLabel="扫描或输入待过站工单号"
            autoFocus
          />
          <Button size="lg" variant="primary" icon="play" onClick={handleScan}>识别工单</Button>
        </div>
        <div className="erp-mes-scan-meta">
          <span className="erp-mes-lamp is-on"><i />{openOrders.length} 张待过站工单</span>
          <span className="erp-mes-lamp">{periodLabel(currentPeriod)}</span>
          <Button icon="refresh" variant="ghost" onClick={() => { openOrdersQuery.reload(); passesQuery.reload(); if (selectedId) detailQuery.reload() }}>刷新</Button>
        </div>
      </div>
      {error && !detailRow ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}

      <div className="erp-mes-layout" style={{ marginBottom: 12 }}>
        <Section
          title="待过站工单"
          icon="clipboard"
          extra={<span className="erp-muted">{openOrders.length} 张已下达 / 生产中</span>}
        >
          {openOrdersQuery.error ? <ErrorBlock error={openOrdersQuery.error} onRetry={() => openOrdersQuery.reload()} /> : (
            <div className="erp-mes-queue">
              {filteredOrders.map((row) => (
                <button
                  type="button"
                  key={row.id}
                  className={'erp-mes-order' + (Number(selectedId) === Number(row.id) ? ' is-active' : '')}
                  onClick={() => chooseOrder(row)}
                  aria-label={'选择待过站工单 ' + row.number}
                >
                  <span className="erp-mes-order-top">
                    <b className="erp-mono-num">{row.number}</b>
                    <StatusBadge status={row.status} />
                  </span>
                  <span className="erp-mes-order-mat">{(row.material_code || '') + ' ' + (row.material_name || '')}</span>
                  <span className="erp-mes-order-foot">
                    <span>计划 <b className="erp-mono-num">{qty(row.qty)}</b></span>
                    <span>{Math.max(0, Math.min(100, Number(row.progress) || 0))}%</span>
                  </span>
                  <Progress value={row.progress} />
                </button>
              ))}
              {openOrdersQuery.loading && !filteredOrders.length ? <div className="erp-loading"><span className="erp-spinner" />正在读取待过站工单…</div> : null}
              {!openOrdersQuery.loading && !filteredOrders.length ? (
                <EmptyState
                  icon="clipboard"
                  title={keyword ? '没有匹配的待过站工单' : '当前没有待过站工单'}
                  description={keyword ? '换一个工单号，或清空搜索查看全部。' : '工单需要在工单中心先下达；已完工或已关闭的工单不会出现在这里。'}
                  action={<Button size="sm" onClick={() => navigate('mes-orders')}>去工单中心</Button>}
                />
              ) : null}
            </div>
          )}
          <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
            只列出已下达与生产中的工单；过站只允许当前第一个未完工工序。
          </div>
        </Section>

        <Section
          title={detailRow ? detailRow.number : '过站表单'}
          icon="edit"
          extra={detailRow ? <StatusBadge status={detailRow.status} /> : null}
        >
          {!selectedId ? (
            <EmptyState
              icon="clipboard"
              title="请选择待过站工单"
              description="扫码枪按键盘输入工单号后回车，或从左侧列表点击一行进入过站。"
            />
          ) : orderLoading ? (
            <div className="erp-loading"><span className="erp-spinner" />正在读取工单工序…</div>
          ) : detailQuery.error ? (
            <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} />
          ) : detailRow ? (
            <>
              <DescriptionList items={[
                { label: '成品', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
                { label: '计划数量', value: qty(detailRow.qty) },
                { label: '已完工数量', value: qty(detailRow.completed_qty) },
                { label: '车间', value: detailRow.workshop || '—' },
                { label: '当前工序', value: currentOperation ? currentOperation.seq + ' · ' + currentOperation.name : '全部工序已完成' },
                { label: '当前工序工作中心', value: currentOperation ? (currentOperation.work_center || '—') : '—' },
                { label: '已报工 / 已过站', value: currentOperation ? qty(reportedQtyOfCurrent) + ' / ' + qty(passedQtyOfCurrent) : '—' },
                { label: '本工序剩余可过站', value: currentOperation ? qty(remainingOfCurrent) : '—' },
              ]} />
              {orderClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该工单只读，不能过站。</div> : null}
              {!canWrite ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />当前操作员没有业务单据写权限，不能提交过站。</div> : null}
              {!currentOperation ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="check-circle" size={14} />该工单所有工序已完工，如需补过站请联系计划员。</div> : null}
              <div className="erp-divider" />
              <FormGrid columns={2}>
                <Field label="工位" required={workCenters.length > 0} hint="默认当前工序的工作中心">
                  <Select value={workCenterId} onChange={(event) => setWorkCenterId(event.target.value)} options={workCenterOptions}
                    placeholder={masterQuery.loading ? '正在读取工作中心…' : (workCenters.length ? '请选择工位' : '未维护工作中心')} disabled={!workCenters.length} />
                </Field>
                <Field label="操作工" required={workers.length > 0}>
                  <Select value={operatorId} onChange={(event) => changeOperator(event.target.value)} options={workers}
                    placeholder={masterQuery.loading ? '正在读取员工…' : (workers.length ? '请选择操作工' : '未维护员工，可由系统留空')} disabled={!workers.length} />
                </Field>
                <Field label="过站日期" required hint="按该日期所在期间校验结账">
                  <Input type="date" value={passDate} onChange={(event) => setPassDate(event.target.value)} />
                </Field>
                <Field label="过站数量" required hint={currentOperation ? '本工序剩余 ' + qty(remainingOfCurrent) + ' 件' : ''}>
                  <div className="erp-mes-quick-input">
                    <Input type="number" value={passQty} onChange={(event) => setPassQty(event.target.value)} inputMode="decimal" min="0" step="1" placeholder="0" />
                    <button type="button" className="erp-quick-chip" onClick={() => setPassQty(String(remainingOfCurrent))}>全部剩余</button>
                  </div>
                </Field>
                <Field label="过站结果" required hint="选不良需填写不良类型与原因">
                  <Select value={result} onChange={(event) => {
                    setResult(event.target.value)
                    if (event.target.value !== 'fail') { setDefectType(''); setReason('') }
                  }} options={PASS_RESULT_OPTIONS} />
                </Field>
                <Field label="不良类型" required={result === 'fail'}>
                  <Select value={defectType} onChange={(event) => setDefectType(event.target.value)} options={DEFECT_TYPE_OPTIONS} placeholder="选择不良类型" disabled={result !== 'fail'} />
                </Field>
                <Field label="不良原因" hint="写清来料、工装或操作原因">
                  <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="如：刀具磨损、来料尺寸偏小" disabled={result !== 'fail'} />
                </Field>
                <Field label="备注" span={2}>
                  <Input value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="如：首件复核、换模后试产" />
                </Field>
              </FormGrid>
              {passDateClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />过站日期所在期间已结账，不能过站。</div> : null}
              <div className="erp-divider" />
              <div className="erp-row is-between">
                <div className="erp-small">
                  <span className="erp-muted">本工序已过站 </span><b className="erp-num">{qty(passedQtyOfCurrent)}</b>
                  <span className="erp-muted"> / 计划 </span><b className="erp-num">{qty(detailRow.qty)}</b>
                  {currentOperation && currentOperation.work_center ? <span className="erp-muted"> · 工位默认 {currentOperation.work_center}</span> : null}
                </div>
                {canPass ? (
                  <div className="erp-mes-actions">
                    <span className="erp-mes-shortcut">Ctrl/⌘ + Enter 提交 · Esc 恢复剩余</span>
                    <Button variant="primary" icon="check-circle" onClick={submit} busy={busy} disabled={busy}>提交过站</Button>
                  </div>
                ) : null}
              </div>
              {error ? <div className="erp-warning-box is-danger" style={{ marginTop: 10 }}><Icon name="alert-circle" size={14} />{error}</div> : null}

              <div className="erp-small erp-strong" style={{ margin: '14px 0 6px' }}>工序时间线（{operations.length} 道，当前工序高亮）</div>
              <DataTable dense rows={operations} rowKey="id" columns={passOperationColumns} loading={false} maxHeight={240}
                emptyTitle="工单没有工序" emptyDescription="工单创建时会按工艺流程生成工序。" />
            </>
          ) : <ErrorBlock error="未返回工单数据" />}
        </Section>
      </div>

      <Section
        title="最近过站记录"
        icon="history"
        extra={(
          <span className="erp-muted">
            {periodLabel(currentPeriod)}
            {passesQuery.data && passesQuery.data.summary ? ' · 本期 ' + qty(passesQuery.data.summary.count, 0) + ' 条 / 数量 ' + qty(passesQuery.data.summary.qty) : ''}
          </span>
        )}
        flush
      >
        <DataTable
          dense
          rows={passRows}
          rowKey="id"
          columns={recentPassColumns}
          loading={passesQuery.loading}
          error={passesQuery.error}
          maxHeight={280}
          emptyTitle="本期还没有过站记录"
          emptyDescription="提交第一笔过站后，这里会按时间倒序列出本期过站记录。"
        />
      </Section>
    </div>
  )
}

/** 页面入口：页签切换只做外层包装，扫码报工面板保持挂载，切回时不丢输入与已选工单。 */
export default function MesReportPage() {
  const { toast } = useErp()
  const [tab, setTab] = useState('scan')
  const [focusReport, setFocusReport] = useState(null)

  // 追溯 / 上下查深链：按主键定位报工单并打开只读详情，不打断当前扫码或过站页签
  useFocusDetail('mes-report', async (id) => {
    try {
      const result = await api.get('/mes/reports', { page: 1, pageSize: 500 })
      const row = (Array.isArray(result.rows) ? result.rows : []).find((item) => Number(item.id) === Number(id))
      if (row) setFocusReport(row)
      else toast('未找到报工单', 'warning')
    } catch (focusError) {
      toast('读取报工单失败：' + (focusError && focusError.message ? focusError.message : '请稍后重试'), 'danger')
    }
  })

  return (
    <div>
      <div style={{ display: tab === 'scan' ? undefined : 'none' }}>
        <ScanReportPanel tab={tab} onTab={setTab} />
      </div>
      {tab === 'pass' ? <PassStationPanel tab={tab} onTab={setTab} /> : null}

      <Drawer
        open={Boolean(focusReport)}
        title={focusReport ? '报工单 ' + (focusReport.number || '') : '报工单详情'}
        subtitle="MES 报工记录（只读，来自上下查 / 追溯）"
        onClose={() => setFocusReport(null)}
        footer={<Button variant="ghost" onClick={() => setFocusReport(null)}>关闭</Button>}
      >
        {focusReport ? (
          <DescriptionList items={[
            { label: '报工单号', value: <span className="erp-strong">{focusReport.number || '—'}</span> },
            { label: '工单号', value: focusReport.work_order_number || '—' },
            { label: '成品', value: [focusReport.material_code, focusReport.material_name].filter(Boolean).join(' ') || '—' },
            { label: '工序', value: [focusReport.operation_seq ? '#' + focusReport.operation_seq : '', focusReport.operation_name].filter(Boolean).join(' ') || '—' },
            { label: '操作工', value: focusReport.operator_name || '—' },
            { label: '工作中心', value: focusReport.work_center || '—' },
            { label: '报工日期', value: date(focusReport.date) },
            { label: '状态', value: <StatusBadge status={focusReport.status} /> },
            { label: '良品数量', value: qty(focusReport.good_qty) },
            { label: '不良数量', value: qty(focusReport.defect_qty) },
            { label: '缺陷类型', value: focusReport.defect_type || '—' },
            { label: '操作工时', value: qty(focusReport.hours) + ' h' },
            { label: '计件工资', value: money(focusReport.piece_wage) },
            { label: '材料成本', value: money(focusReport.material_cost) },
            { label: '备注', value: focusReport.remark || '—' },
          ]} />
        ) : null}
      </Drawer>
    </div>
  )
}
