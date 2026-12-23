/**
 * 工单中心：MES 视角的 ERP 工单列表，按已计划 / 已下达 / 生产中 / 已完工 / 已关闭筛选。
 *
 * 工单主体仍使用 ERP 的 work_orders，动作走 /mes/work-orders 系列接口；
 * 行操作全部使用 RowActions 图标按钮，详情抽屉展示工序进度、报工与用料。
 */
import { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, Modal,
  PageHeader, Pagination, Progress, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import { useActionGate } from '../../action-visibility.js'
import { ClosedPeriodNotice, defaultDateOf, usePeriodGuard } from '../supply/kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'planned', label: '已计划' },
  { key: 'released', label: '已下达' },
  { key: 'in_progress', label: '生产中' },
  { key: 'paused', label: '已暂停' },
  { key: 'completed', label: '已完工' },
  { key: 'closed', label: '已关闭' },
]

const PRIORITY_OPTIONS = [
  { value: 'normal', label: '普通' },
  { value: 'high', label: '加急' },
  { value: 'urgent', label: '特急' },
]

const PRIORITY_LABELS = { normal: '普通', high: '加急', urgent: '特急' }

function orderClosedOf(guard, row) {
  if (!row) return false
  const period = row.period || (row.date ? String(row.date).slice(0, 7) : '')
  return guard.isClosed(period)
}

/** 未完工数量：剩余不超过 0.004 视为已完工，不再显示完工动作。 */
function remainingOf(row) {
  if (!row) return 0
  return Math.max(0, Number(row.qty || 0) - Number(row.completed_qty || 0))
}

function operationTone(status) {
  if (status === 'done') return 'success'
  if (status === 'doing') return 'amber'
  return 'neutral'
}

export default function MesOrdersPage() {
  const { currentPeriod, toast, confirm, navigate } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => orderClosedOf(guard, row) })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/mes/work-orders', { status: statusTab, q: search, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const statusCounts = (listQuery.data && listQuery.data.statusCounts) || null

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const [detailId, setDetailId] = useState(0)
  const [completeTarget, setCompleteTarget] = useState(null)
  const [completeQty, setCompleteQty] = useState('')
  const [completeError, setCompleteError] = useState('')
  const [completeBusy, setCompleteBusy] = useState(false)

  const detailQuery = useQuery('/mes/work-orders/' + detailId, {}, { enabled: detailId > 0 })
  const bomsQuery = useQuery('/production/boms', { status: 'active', pageSize: 500 }, { enabled: formOpen })

  const activeBoms = (bomsQuery.data && Array.isArray(bomsQuery.data.rows)) ? bomsQuery.data.rows : []
  const productOptions = useMemo(() => {
    const seen = new Map()
    for (const bom of activeBoms) {
      const key = String(bom.material_id)
      if (!seen.has(key)) {
        seen.set(key, { value: key, label: (bom.material_code ? bom.material_code + ' ' : '') + (bom.material_name || '') })
      }
    }
    return Array.from(seen.values())
  }, [activeBoms])
  const bomsOfProduct = useMemo(
    () => activeBoms.filter((bom) => String(bom.material_id) === String(form && form.material_id)),
    [activeBoms, form && form.material_id],
  )
  const bomOptions = bomsOfProduct.map((bom) => ({ value: String(bom.id), label: bom.code + ' · ' + bom.name + '（v' + bom.version + '）' }))

  const openCreate = () => {
    setForm({
      date: defaultDateOf(currentPeriod), material_id: '', bom_id: '', qty: '1',
      plan_start: defaultDateOf(currentPeriod), plan_end: '', workshop: '', priority: 'normal', remark: '',
    })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const changeProduct = (value) => {
    const candidates = activeBoms.filter((bom) => String(bom.material_id) === String(value))
    setForm({ ...form, material_id: value, bom_id: candidates.length ? String(candidates[0].id) : '' })
  }

  const save = async () => {
    if (!form.material_id) { setFormError('请选择工单成品。'); return }
    if (!form.bom_id) { setFormError('该成品没有启用的 BOM，无法建立工单。'); return }
    if (!(Number(form.qty) > 0)) { setFormError('工单数量必须大于零。'); return }
    if (guard.isClosed(String(form.date || '').slice(0, 7))) {
      setFormError(String(form.date || '').slice(0, 7) + ' 期间已结账，不能新建工单。')
      return
    }
    if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
      setFormError('计划完工日期不能早于计划开工日期。')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/mes/work-orders', {
        date: form.date,
        material_id: Number(form.material_id),
        bom_id: Number(form.bom_id),
        qty: Number(form.qty),
        plan_start: form.plan_start || undefined,
        plan_end: form.plan_end || undefined,
        workshop: form.workshop || undefined,
        priority: form.priority || undefined,
        remark: form.remark || undefined,
      })
      const number = result && result.row ? result.row.number : ''
      toast('工单已创建' + (number ? '：' + number : '') + '，下达后可在扫码报工页报工', 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存工单失败')
    } finally {
      setBusy(false)
    }
  }

  const runAction = async (row, action) => {
    const configs = {
      release: {
        title: '下达工单', confirmText: '下达',
        description: '下达后工单进入可开工状态，第一道工序报工时按 BOM 领料并生成材料凭证。',
        done: '工单已下达',
      },
      start: { title: '开工', description: '', done: '工单已开工' },
      pause: { title: '暂停生产', description: '', done: '工单已暂停' },
      resume: { title: '恢复生产', description: '', done: '工单已恢复生产' },
      close: {
        title: '关闭工单', confirmText: '关闭',
        description: '关闭后不能再报工或完工，仅用于归档；已完工工单请确认数量无误后再关闭。',
        done: '工单已关闭',
      },
    }
    const config = configs[action]
    if (!config) return
    if (action === 'release' || action === 'close') {
      const ok = await confirm({ title: config.title, description: config.description, confirmText: config.confirmText, danger: action === 'close' })
      if (!ok) return
    }
    try {
      await api.post('/mes/work-orders/' + row.id + '/' + action)
      toast(config.done + '：' + row.number, 'success')
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const openComplete = (row) => {
    const remaining = remainingOf(row)
    setCompleteTarget(row)
    setCompleteQty(String(remaining > 0 ? remaining : row.qty))
    setCompleteError('')
  }

  const submitComplete = async () => {
    const value = Number(completeQty)
    if (!(value > 0)) { setCompleteError('完工数量必须大于零。'); return }
    setCompleteBusy(true)
    setCompleteError('')
    try {
      await api.post('/mes/work-orders/' + completeTarget.id + '/complete', { qty: value })
      toast('完工数量已登记：' + qty(value), 'success')
      setCompleteTarget(null)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setCompleteError(error.message || '完工登记失败')
    } finally {
      setCompleteBusy(false)
    }
  }

  // 批量操作复用单条接口：下达、开工、暂停、恢复、完工、关闭逐张执行并汇总失败项。
  const batchAction = async (action, rowsToRun, label) => {
    const notes = {
      release: '下达后工单进入可开工状态，第一道工序报工时按 BOM 领料并生成材料凭证。',
      start: '开工后工单进入生产中状态。',
      pause: '暂停后需恢复生产才能继续报工。',
      resume: '恢复后工单回到生产中的状态。',
      complete: '完工将按各行剩余数量登记完工并更新工序进度。',
      close: '关闭后不能再报工或完工，仅用于归档。',
    }
    const ok = await confirm({
      title: '批量' + label,
      description: notes[action] + ' 将对选中的 ' + rowsToRun.length + ' 张工单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action === 'close',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'complete') {
          const remaining = Math.round((Number(row.qty) - Number(row.completed_qty)) * 100) / 100
          await api.post('/mes/work-orders/' + row.id + '/complete', { qty: remaining })
        } else {
          await api.post('/mes/work-orders/' + row.id + '/' + action)
        }
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    detailQuery.reload()
    listQuery.reload()
    return true
  }

  // 写操作按状态、期间、权限与剩余数量统一判断；不满足条件的工单不进入批量队列。
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const planned = list.filter((row) => allow({ statuses: ['planned'] }, row))
    const released = list.filter((row) => allow({ statuses: ['released'] }, row))
    const working = list.filter((row) => allow({ statuses: ['in_progress'] }, row))
    const paused = list.filter((row) => allow({ statuses: ['paused'] }, row))
    const completable = list.filter((row) => allow({
      statuses: ['released', 'in_progress', 'completed'],
      when: (item) => remainingOf(item) > 0.004,
    }, row))
    const closeable = list.filter((row) => allow({ notStatuses: ['planned', 'closed'] }, row))
    const items = []
    if (planned.length) items.push({ key: 'release', label: '批量下达 (' + planned.length + ')', onClick: async () => { if (await batchAction('release', planned, '下达')) helpers.clear() } })
    if (released.length) items.push({ key: 'start', label: '批量开工 (' + released.length + ')', onClick: async () => { if (await batchAction('start', released, '开工')) helpers.clear() } })
    if (working.length) items.push({ key: 'pause', label: '批量暂停 (' + working.length + ')', onClick: async () => { if (await batchAction('pause', working, '暂停')) helpers.clear() } })
    if (paused.length) items.push({ key: 'resume', label: '批量恢复 (' + paused.length + ')', onClick: async () => { if (await batchAction('resume', paused, '恢复')) helpers.clear() } })
    if (completable.length) items.push({ key: 'complete', label: '批量完工 (' + completable.length + ')', onClick: async () => { if (await batchAction('complete', completable, '完工')) helpers.clear() } })
    if (closeable.length) items.push({ key: 'close', label: '批量关闭 (' + closeable.length + ')', danger: true, onClick: async () => { if (await batchAction('close', closeable, '关闭')) helpers.clear() } })
    return items
  }

  const rowActionItems = (row) => {
    const items = [{ key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) }]
    if (allow({ statuses: ['planned'] }, row)) items.push({ key: 'release', icon: 'send', label: '下达工单', onClick: () => runAction(row, 'release') })
    if (allow({ statuses: ['released'] }, row)) items.push({ key: 'start', icon: 'play', label: '开工', onClick: () => runAction(row, 'start') })
    if (allow({ statuses: ['in_progress'] }, row)) items.push({ key: 'pause', icon: 'pause', label: '暂停生产', onClick: () => runAction(row, 'pause') })
    if (allow({ statuses: ['paused'] }, row)) items.push({ key: 'resume', icon: 'play', label: '恢复生产', onClick: () => runAction(row, 'resume') })
    if (allow({
      statuses: ['released', 'in_progress', 'completed'],
      when: (item) => remainingOf(item) > 0.004,
    }, row)) items.push({ key: 'complete', icon: 'check-circle', label: '完工', onClick: () => openComplete(row) })
    if (allow({ notStatuses: ['planned', 'closed'] }, row)) items.push({ key: 'close', icon: 'lock', label: '关闭工单', danger: true, onClick: () => runAction(row, 'close') })
    return items
  }

  const columns = [
    { key: 'number', title: '工单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '下单日期', width: 94, render: (row) => date(row.date) },
    {
      key: 'material', title: '成品', width: 196,
      render: (row) => <span><span className="erp-strong">{row.material_code || ''}</span> {row.material_name || ''}</span>,
    },
    { key: 'qty', title: '计划数量', width: 82, align: 'right', render: (row) => qty(row.qty) },
    { key: 'completed_qty', title: '完工数量', width: 82, align: 'right', render: (row) => qty(row.completed_qty) },
    {
      key: 'progress', title: '工序进度', width: 132,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ flex: 1 }}><Progress value={row.progress} tone={Number(row.progress) >= 100 ? 'success' : undefined} /></div>
          <span className="erp-small erp-num" style={{ color: 'var(--ink-3)' }}>{Number(row.progress || 0).toFixed(0)}%</span>
        </div>
      ),
    },
    {
      key: 'reports', title: '报工良品 / 不良', width: 116, align: 'right',
      render: (row) => (
        <span className="erp-num">
          {qty(row.reported_good)}
          <span className="erp-dim"> / </span>
          <span style={{ color: Number(row.reported_defect) > 0 ? 'var(--danger)' : 'var(--ink-3)' }}>{qty(row.reported_defect)}</span>
        </span>
      ),
    },
    {
      key: 'operations', title: '工序', width: 84, align: 'center',
      render: (row) => <span className="erp-num">{qty(row.done_operations, 0)} / {qty(row.operation_count, 0)}</span>,
    },
    { key: 'workshop', title: '车间', width: 118, render: (row) => row.workshop || <span className="erp-dim">—</span> },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', title: '操作', width: 150, align: 'center', render: (row) => <RowActions items={rowActionItems(row)} /> },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailOperations = detail && Array.isArray(detail.operations) ? detail.operations : []
  const detailReports = detail && Array.isArray(detail.reports) ? detail.reports : []
  const detailMaterials = detail && Array.isArray(detail.materials) ? detail.materials : []
  const detailClosed = detailRow ? orderClosedOf(guard, detailRow) : false
  const detailRemaining = detailRow ? Math.max(0, Number(detailRow.qty) - Number(detailRow.completed_qty)) : 0

  const operationColumns = [
    { key: 'seq', title: '序', width: 40, render: (row) => row.seq },
    { key: 'name', title: '工序', width: 150, render: (row) => row.name },
    { key: 'work_center', title: '工作中心', width: 112, render: (row) => row.work_center || '—' },
    { key: 'plan_hours', title: '计划工时', width: 86, align: 'right', render: (row) => qty(row.plan_hours) },
    { key: 'actual_hours', title: '实际工时', width: 86, align: 'right', render: (row) => qty(row.actual_hours) },
    { key: 'good_qty', title: '良品', width: 70, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'defect_qty', title: '不良', width: 70, align: 'right', render: (row) => qty(row.defect_qty) },
    { key: 'piece_rate', title: '计件工价', width: 86, align: 'right', render: (row) => money(row.piece_rate) },
    { key: 'operator', title: '操作工', width: 88, render: (row) => row.operator || <span className="erp-dim">—</span> },
    { key: 'status', title: '状态', width: 80, render: (row) => <Badge tone={operationTone(row.status)}>{statusLabel(row.status)}</Badge> },
  ]

  const reportColumns = [
    { key: 'number', title: '报工单号', width: 130, render: (row) => row.number },
    { key: 'date', title: '日期', width: 92, render: (row) => date(row.date) },
    { key: 'operation', title: '工序', width: 132, render: (row) => row.operation_name || row.operation || ('工序 #' + (row.operation_id || '—')) },
    { key: 'operator', title: '操作工', width: 90, render: (row) => row.operator_name || row.operator || '—' },
    { key: 'good_qty', title: '良品', width: 70, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'defect_qty', title: '不良', width: 70, align: 'right', render: (row) => qty(row.defect_qty) },
    { key: 'hours', title: '工时', width: 72, align: 'right', render: (row) => qty(row.hours) },
    { key: 'piece_wage', title: '计件工资', width: 96, align: 'right', render: (row) => money(row.piece_wage) },
  ]

  const materialColumns = [
    { key: 'code', title: '物料编码', width: 112, render: (row) => row.code || row.material_code || '—' },
    { key: 'material_name', title: '物料名称', width: 168, render: (row) => row.material_name || row.name || '—' },
    { key: 'spec', title: '规格', width: 132, render: (row) => row.spec || '—' },
    { key: 'required_qty', title: '需求数量', width: 92, align: 'right', render: (row) => qty(row.required_qty) },
    { key: 'issued_qty', title: '已领数量', width: 92, align: 'right', render: (row) => qty(row.issued_qty) },
    { key: 'remaining_qty', title: '未领数量', width: 92, align: 'right', render: (row) => qty(row.remaining_qty) },
    { key: 'unit_cost', title: '单位成本', width: 98, align: 'right', render: (row) => money(row.unit_cost) },
    { key: 'amount', title: '金额', width: 108, align: 'right', render: (row) => money(row.amount) },
  ]

  // 新建与表单一律按日期所在期间判断；详情「去报工」同样受权限、期间与剩余数量约束。
  const canCreate = canWrite && !guard.currentClosed
  const formPeriod = form ? String(form.date || '').slice(0, 7) : ''
  const formPeriodClosed = Boolean(formPeriod) && guard.isClosed(formPeriod)
  const canSave = canWrite && Boolean(form) && !formPeriodClosed
  const canQuickReport = detailRow ? allow({
    statuses: ['released', 'in_progress'],
    when: (row) => remainingOf(row) > 0.004 && !guard.currentClosed,
  }, detailRow) : false
  const statusMap = {}
  for (const item of statusCounts || []) statusMap[item.status] = Number(item.count || 0)
  const statusTotal = statusCounts
    ? statusCounts.reduce((sum, item) => sum + Number(item.count || 0), 0)
    : total

  return (
    <div>
      <PageHeader
        title="工单中心"
        subtitle={(guard.company.short_name || guard.company.name || '本公司') + ' · ' + periodLabel(currentPeriod) + ' · 下达、开工、暂停、完工与关闭'}
        actions={(
          <>
            <Button icon="clipboard" onClick={() => navigate('mes-report')}>扫码报工</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate}>新建工单</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="工单总数" value={listQuery.loading && !listQuery.data ? '—' : qty(statusTotal, 0)} icon="factory" foot={<span>当前筛选范围内</span>} />
        <Kpi label="生产中" value={listQuery.loading && !listQuery.data ? '—' : qty(statusMap.in_progress, 0)} icon="activity" tone="warn" foot={<span>已开工未完工的工单</span>} />
        <Kpi label="待下达" value={listQuery.loading && !listQuery.data ? '—' : qty(statusMap.planned, 0)} icon="send" foot={<span>计划状态，可下达开工</span>} />
        <Kpi label="已完工" value={listQuery.loading && !listQuery.data ? '—' : qty(statusMap.completed, 0)} icon="check-circle" tone="accent" foot={<span>报工达量已完工的工单</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS.map((tab) => ({ ...tab, count: tab.key === '' ? statusTotal : statusMap[tab.key] }))} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索工单号、成品编码、名称或车间" />
            <span className="erp-toolbar-label">状态</span>
            <div style={{ width: 122 }}>
              <Select size="sm" value={statusTab} onChange={(event) => { setStatusTab(event.target.value); setPage(1) }} options={STATUS_TABS.filter((tab) => tab.key)} placeholder="全部状态" />
            </div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张</span>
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
          batchActions={batchActions}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的工单"
          emptyDescription="调整筛选条件，或新建工单；下达后即可在扫码报工页提交良品与不良。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建工单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新建工单"
        subtitle="选择成品与启用 BOM，系统按标准用料展开领料计划并生成默认工序。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            {canSave ? <Button variant="primary" onClick={save} busy={busy}>保存工单</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formPeriodClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />{formPeriod} 期间已结账，不能新建工单，请改选未结账期间的下单日期。</div> : null}
            <FormGrid columns={3}>
              <Field label="下单日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="成品" required>
                <Select value={form.material_id} onChange={(event) => changeProduct(event.target.value)} options={productOptions} placeholder={bomsQuery.loading ? '正在读取 BOM…' : '请选择成品'} />
              </Field>
              <Field label="BOM" required hint={bomsOfProduct.length > 1 ? '该成品存在多个版本，请选择' : '按成品自动匹配启用 BOM'}>
                <Select value={form.bom_id} onChange={(event) => setForm({ ...form, bom_id: event.target.value })} options={bomOptions} placeholder={form.material_id ? (bomOptions.length ? '请选择 BOM' : '该成品没有启用 BOM') : '先选择成品'} />
              </Field>
              <Field label="计划数量" required><Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} inputMode="decimal" /></Field>
              <Field label="计划开工"><Input type="date" value={form.plan_start} onChange={(event) => setForm({ ...form, plan_start: event.target.value })} /></Field>
              <Field label="计划完工"><Input type="date" value={form.plan_end} onChange={(event) => setForm({ ...form, plan_end: event.target.value })} /></Field>
              <Field label="车间"><Input value={form.workshop} onChange={(event) => setForm({ ...form, workshop: event.target.value })} placeholder="如 钣金线" /></Field>
              <Field label="优先级"><Select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} options={PRIORITY_OPTIONS} /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="生产说明" /></Field>
            </FormGrid>
            {bomsQuery.error ? <div style={{ marginTop: 12 }}><ErrorBlock error={bomsQuery.error} onRetry={() => bomsQuery.reload()} /></div> : null}
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="xl"
        title={detailRow ? detailRow.number : '工单详情'}
        subtitle={detailRow ? (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取工单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {canQuickReport ? <Button icon="clipboard" variant="primary" onClick={() => navigate('mes-report')}>去报工</Button> : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取工单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '工单号', value: detailRow.number },
              { label: '下单日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period || '—' },
              { label: '成品', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
              { label: 'BOM', value: detailRow.bom_code || '—' },
              { label: '计划数量', value: qty(detailRow.qty) },
              { label: '完工数量', value: qty(detailRow.completed_qty) },
              { label: '报工良品 / 不良', value: qty(detailRow.reported_good) + ' / ' + qty(detailRow.reported_defect) },
              { label: '计划开工 / 完工', value: (detailRow.plan_start ? date(detailRow.plan_start) : '—') + ' ~ ' + (detailRow.plan_end ? date(detailRow.plan_end) : '—') },
              { label: '实际开工 / 完工', value: (detailRow.actual_start ? date(detailRow.actual_start) : '—') + ' ~ ' + (detailRow.actual_end ? date(detailRow.actual_end) : '—') },
              { label: '车间', value: detailRow.workshop || '—' },
              { label: '优先级', value: PRIORITY_LABELS[detailRow.priority] || detailRow.priority || '普通' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
            ]} />
            <div style={{ margin: '12px 0 4px' }} className="erp-row is-between">
              <span className="erp-small erp-strong">工序进度</span>
              <span className="erp-small erp-num">{Number(detailRow.progress || 0).toFixed(1)}% · 未完工 {qty(detailRemaining)}</span>
            </div>
            <Progress value={detailRow.progress} tone={Number(detailRow.progress) >= 100 ? 'success' : undefined} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>工序进度（{detailOperations.length} 道）</div>
            <DataTable dense rows={detailOperations} rowKey="id" columns={operationColumns} loading={false}
              emptyTitle="该工单没有工序"
              emptyDescription="工单创建时会按默认工艺生成三道工序。" />
            <div className="erp-small erp-strong" style={{ margin: '12px 0 6px' }}>报工记录（{detailReports.length} 条）</div>
            <DataTable dense rows={detailReports} rowKey="id" columns={reportColumns} loading={false}
              emptyTitle="还没有报工"
              emptyDescription="在扫码报工页提交后，报工记录会同步到这里。" />
            <div className="erp-small erp-strong" style={{ margin: '12px 0 6px' }}>用料明细（{detailMaterials.length} 行）</div>
            <DataTable dense rows={detailMaterials} rowKey={(row) => row.id || row.material_id} columns={materialColumns} loading={false}
              summary={[{ label: '预计材料成本', value: money(detailMaterials.reduce((sum, row) => sum + Number(row.amount || 0), 0)) }]}
              emptyTitle="没有用料明细"
              emptyDescription="BOM 展开后会自动生成工单用料。" />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该工单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回工单数据" />}
      </Drawer>

      <Modal
        open={Boolean(completeTarget)}
        title="完工登记"
        size="sm"
        onClose={() => { if (!completeBusy) setCompleteTarget(null) }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setCompleteTarget(null)} disabled={completeBusy}>取消</Button>
            <Button variant="primary" onClick={submitComplete} busy={completeBusy}>确认完工</Button>
          </>
        )}
      >
        {completeTarget ? (
          <>
            {completeError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{completeError}</div> : null}
            <FormGrid columns={1}>
              <Field label="完工数量" required hint={'工单数量 ' + qty(completeTarget.qty) + '，已完工 ' + qty(completeTarget.completed_qty)}>
                <Input type="number" value={completeQty} onChange={(event) => setCompleteQty(event.target.value)} inputMode="decimal" />
              </Field>
            </FormGrid>
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              完工走 ERP 生产订单的完工入库口径：成品入库并结转材料成本，已结账期间由宿主拒绝。
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
