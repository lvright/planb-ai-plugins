/**
 * 纠正预防措施（CAPA）：记录从提出、处理、待验证到关闭的状态流转。
 *
 * 列表按状态页签、来源类型、关键字与逾期筛选并分页；新建 / 编辑抽屉维护问题、
 * 根本原因、纠正与预防措施；状态动作按宿主状态机开放（开始、提交验证、验证关闭、
 * 驳回、作废、删除）。来源类型为检验单 / 不良处置 / 供应商时从对应列表选择来源，
 * 其他来源只保留来源单号。详情抽屉另有「措施跟踪」区：登记具体措施、责任人、计划完成，
 * 支持完成 / 重新打开 / 删除未完成措施并汇总已完成、未完成与逾期。
 * 看板点「查看」时通过本地存储带入 CAPA id 直接打开详情。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, LoadingBlock,
  Modal, PageHeader, Pagination, RowActions, SearchInput, Section, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, qty } from '../../format.js'
import { downloadCsv, todayText } from '../supply/kit.jsx'

const PREFILL_KEY = 'planb-erp-capa-prefill'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'open', label: '待处理' },
  { key: 'in_progress', label: '进行中' },
  { key: 'pending_verify', label: '待验证' },
  { key: 'closed', label: '已关闭' },
  { key: 'cancelled', label: '已作废' },
]

const SOURCE_OPTIONS = [
  { value: 'inspection', label: '质量检验单' },
  { value: 'disposition', label: '不良处置单' },
  { value: 'supplier', label: '供应商' },
  { value: 'audit', label: '审计记录' },
  { value: 'other', label: '其他来源' },
]

const STATUS_META = {
  open: { label: '待处理', tone: 'amber' },
  in_progress: { label: '进行中', tone: 'accent' },
  pending_verify: { label: '待验证', tone: 'sky' },
  closed: { label: '已关闭', tone: 'neutral' },
  cancelled: { label: '已作废', tone: 'danger' },
}

const OPEN_STATUSES = ['open', 'in_progress', 'pending_verify']
const EDITABLE_STATUSES = ['open', 'in_progress']
const SOURCE_SELECT_LABEL = '来源记录'

function num(value) {
  return Number(value) || 0
}

function statusBadge(row) {
  const meta = STATUS_META[row && row.status] || { label: (row && row.status_label) || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{row && row.status_label ? row.status_label : meta.label}</Badge>
}

function overdueBadge(row) {
  if (!row || !row.is_overdue) return <span className="erp-dim">—</span>
  return <Badge tone="danger">+{qty(row.overdue_days, 0)} 天</Badge>
}

function blankForm() {
  return {
    title: '', source_type: '', source_id: '', source_number: '',
    material_id: '', supplier_id: '', problem: '', root_cause: '',
    corrective_action: '', preventive_action: '', owner: '', due_date: '',
  }
}

function formOfRow(row) {
  return {
    title: row.title || '',
    source_type: row.source_type || '',
    source_id: row.source_id === undefined || row.source_id === null ? '' : String(row.source_id),
    source_number: row.source_number || '',
    material_id: row.material_id === undefined || row.material_id === null ? '' : String(row.material_id),
    supplier_id: row.supplier_id === undefined || row.supplier_id === null ? '' : String(row.supplier_id),
    problem: row.problem || '',
    root_cause: row.root_cause || '',
    corrective_action: row.corrective_action || '',
    preventive_action: row.preventive_action || '',
    owner: row.owner || '',
    due_date: row.due_date || '',
  }
}

/** 来源记录摘要：检验单 / 不良处置 / 供应商 / 审计记录按实际存在字段展示。 */
function sourceItemsOf(source) {
  if (!source) return []
  const items = []
  const push = (label, value) => {
    if (value === undefined || value === null || value === '') return
    items.push({ label, value })
  }
  push('来源单号', source.number)
  push('来源编码', source.code)
  push('来源名称', source.name)
  push('检验类型', source.type_label)
  push('状态', source.status_label || source.status)
  push('物料', source.material_code ? source.material_code + ' · ' + (source.material_name || '') : source.material_name)
  push('供应商', source.supplier_code ? source.supplier_code + ' · ' + (source.supplier_name || '') : source.supplier_name)
  push('来源类型', source.source_type_label)
  push('日期', source.date ? date(source.date) : '')
  push('审计动作', source.action)
  push('审计对象', source.entity ? source.entity + (source.entity_id ? ' #' + source.entity_id : '') : '')
  push('操作人', source.actor)
  push('记录时间', source.created_at ? dateTime(source.created_at) : '')
  return items
}

function TextBlock(props) {
  const { label, text } = props || {}
  return (
    <div style={{ marginTop: 12 }}>
      <div className="erp-small erp-strong" style={{ marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.85, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {text || '—'}
      </div>
    </div>
  )
}

const ACTION_STATUS_META = {
  open: { label: '未完成', tone: 'amber' },
  done: { label: '已完成', tone: 'success' },
}

function actionStatusBadge(row) {
  const meta = ACTION_STATUS_META[row && row.status] || { label: (row && row.status_label) || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{row && row.status_label ? row.status_label : meta.label}</Badge>
}

function blankActionForm() {
  return { action: '', owner: '', due_date: '', remark: '' }
}

/**
 * CAPA 措施跟踪区：汇总已完成 / 未完成 / 逾期，提供新增措施表单与措施列表。
 *
 * 已关闭或已作废的 CAPA 不能再新增与完成措施，只能查看历史并重新打开已完成措施；
 * 未完成措施可以删除，已完成措施保留完成时间用于追溯。组件独立导出便于服务端渲染自测，
 * 数据由父级 /quality/capa/:id/actions 注入，回调负责真实请求与刷新。
 */
export function CapaActionsPanel(props) {
  const { data, loading, error, onRetry, canWrite, onCreate, onComplete, onReopen, onDelete } = props || {}
  const [form, setForm] = useState(blankActionForm)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const capa = (data && data.capa) || {}
  const rows = (data && Array.isArray(data.rows)) ? data.rows : []
  const summary = (data && data.summary) || {}
  const doneCount = num(summary.done)
  const openCount = num(summary.open)
  const overdueCount = num(summary.overdue)
  const capaOpen = !capa.status || OPEN_STATUSES.includes(capa.status)
  const canAdd = Boolean(canWrite) && capaOpen

  const change = (key, value) => { setForm((prev) => ({ ...prev, [key]: value })); setFormError('') }

  const save = async () => {
    if (typeof onCreate !== 'function') return
    if (!form.action.trim()) { setFormError('请填写措施内容。'); return }
    setBusy(true)
    setFormError('')
    try {
      await onCreate({
        action: form.action.trim(),
        owner: form.owner.trim(),
        due_date: form.due_date,
        remark: form.remark.trim(),
      })
      setForm(blankActionForm())
    } catch (actionError) {
      setFormError(actionError.message || '措施保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runHandler = async (handler, row) => {
    if (typeof handler !== 'function') return
    try { await handler(row) } catch { /* 父级已提示错误，这里不再重复 */ }
  }

  const actionItems = (row) => {
    if (!canWrite) return []
    const items = []
    if (row.status === 'open' && capaOpen) {
      items.push({ key: 'complete', label: '完成', onClick: () => runHandler(onComplete, row) })
    }
    if (row.status === 'done') {
      items.push({ key: 'reopen', label: '重新打开', onClick: () => runHandler(onReopen, row) })
    }
    if (row.status === 'open') {
      items.push({ key: 'delete', label: '删除', danger: true, onClick: () => runHandler(onDelete, row) })
    }
    return items
  }

  const columns = [
    {
      key: 'action', title: '措施内容', width: 240,
      render: (row) => (
        <div title={row.action || ''}>
          <div>{row.action || <span className="erp-dim">—</span>}</div>
          {row.remark ? <div className="erp-small erp-muted" style={{ marginTop: 2 }}>{row.remark}</div> : null}
        </div>
      ),
    },
    { key: 'owner', title: '责任人', width: 88, render: (row) => row.owner || <span className="erp-dim">—</span> },
    {
      key: 'due_date', title: '计划完成', width: 122,
      render: (row) => (row.due_date
        ? (
          <span>
            <span className="erp-num" style={{ color: row.is_overdue ? 'var(--danger)' : undefined }}>{date(row.due_date)}</span>
            {row.is_overdue ? <span style={{ marginLeft: 4 }}><Badge tone="danger">逾期 {qty(row.overdue_days, 0)} 天</Badge></span> : null}
          </span>
        )
        : <span className="erp-dim">—</span>),
    },
    { key: 'status', title: '状态', width: 78, render: (row) => actionStatusBadge(row) },
    {
      key: 'completed_at', title: '完成时间', width: 140,
      render: (row) => (row.completed_at ? <span className="erp-nowrap">{dateTime(row.completed_at)}</span> : <span className="erp-dim">—</span>),
    },
    {
      key: 'actions', title: '操作', width: 150, align: 'center', sticky: 'right',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={actionItems(row)} />
        </div>
      ),
    },
  ]

  return (
    <Section
      title="措施跟踪"
      icon="check-circle"
      extra={<span className="erp-small erp-muted">已完成 {doneCount} · 未完成 {openCount} · 逾期 {overdueCount}</span>}
    >
      {error ? <ErrorBlock error={error} onRetry={onRetry} /> : loading && !data ? (
        <LoadingBlock label="正在读取措施日志…" rows={3} />
      ) : (
        <>
          <div className="erp-row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <Badge tone="neutral">共 {num(summary.total)} 条</Badge>
            <Badge tone="success">已完成 {doneCount}</Badge>
            <Badge tone="amber">未完成 {openCount}</Badge>
            {overdueCount > 0
              ? <Badge tone="danger">逾期 {overdueCount}</Badge>
              : <Badge tone="neutral">无逾期</Badge>}
            {capaOpen ? null : (
              <span className="erp-small erp-muted">CAPA {capa.status_label || '已关闭'}：只能查看历史措施、重新打开已完成措施；未完成措施可删除。</span>
            )}
          </div>
          {canAdd ? (
            <>
              {formError ? (
                <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
                  <Icon name="alert-circle" size={14} />{formError}
                </div>
              ) : null}
              <FormGrid columns={2}>
                <Field label="措施内容" required span={2}>
                  <Input value={form.action} onChange={(event) => change('action', event.target.value)}
                    placeholder="如：隔离并返工本批不良品，重新调整压接高度并复核首件" />
                </Field>
                <Field label="责任人" hint="留空使用当前操作员">
                  <Input value={form.owner} onChange={(event) => change('owner', event.target.value)}
                    placeholder="如：吴芳（留空取当前操作员）" />
                </Field>
                <Field label="计划完成">
                  <Input type="date" value={form.due_date} onChange={(event) => change('due_date', event.target.value)} />
                </Field>
                <Field label="备注" span={2}>
                  <Input value={form.remark} onChange={(event) => change('remark', event.target.value)}
                    placeholder="验证方式、批次或跟踪说明（可选）" />
                </Field>
              </FormGrid>
              <div className="erp-row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
                <Button size="sm" icon="check" variant="primary" busy={busy} onClick={save}>保存措施</Button>
              </div>
              <div className="erp-divider" />
            </>
          ) : null}
          <DataTable
            dense
            rows={rows}
            rowKey="id"
            columns={columns}
            loading={loading}
            emptyTitle="还没有措施记录"
            emptyDescription={canAdd
              ? '在上方登记一条措施，填写责任人与计划完成日期后即可跟踪完成与逾期。'
              : '该 CAPA 没有措施记录；重新打开处理后可继续登记措施。'}
          />
          <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
            口径：逾期 = 未完成且计划完成日期早于今天；完成措施写入完成时间并保留记录，已完成措施不可删除。
          </div>
        </>
      )}
    </Section>
  )
}

export default function CapaPage() {
  const { currentUser, toast, confirm, can } = useErp()
  const canWrite = can('business.write')

  const [tab, setTab] = useState('')
  const [sourceType, setSourceType] = useState('')
  const [overdue, setOverdue] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/quality/capa', { status: tab, sourceType, q: search, overdue, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? num(listQuery.data.total) : 0
  const summary = (listQuery.data && listQuery.data.summary) || {}
  const counts = {
    all: num(summary.open) + num(summary.in_progress) + num(summary.pending_verify) + num(summary.closed) + num(summary.cancelled),
    open: num(summary.open),
    in_progress: num(summary.in_progress),
    pending_verify: num(summary.pending_verify),
    closed: num(summary.closed),
    cancelled: num(summary.cancelled),
    overdue: num(summary.overdue),
  }

  const [detailId, setDetailId] = useState(0)
  const detailQuery = useQuery('/quality/capa/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data || null
  const detailRow = detail && detail.row ? detail.row : null
  const detailSource = detail && detail.source ? detail.source : null
  const actionsQuery = useQuery('/quality/capa/' + detailId + '/actions', {}, { enabled: detailId > 0 })
  // 切换详情时旧措施数据仍在内存里，按 CAPA id 对齐，避免短暂显示上一条 CAPA 的措施
  const actionsData = actionsQuery.data && actionsQuery.data.capa &&
    Number(actionsQuery.data.capa.id) === Number(detailId) ? actionsQuery.data : null

  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState(0)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const materialsQuery = useQuery('/basedata/materials', { status: 'active', pageSize: 1000 }, { enabled: formOpen })
  const suppliersQuery = useQuery('/basedata/suppliers', { status: 'active', pageSize: 1000 }, { enabled: formOpen })
  const formSourceType = form ? form.source_type : ''
  const inspectionsQuery = useQuery('/quality/inspections', { pageSize: 200 },
    { enabled: formOpen && formSourceType === 'inspection' })
  const dispositionsQuery = useQuery('/quality/dispositions', { pageSize: 200 },
    { enabled: formOpen && formSourceType === 'disposition' })
  const auditsQuery = useQuery('/audit-logs', { pageSize: 100 },
    { enabled: formOpen && formSourceType === 'audit' })

  const materials = (materialsQuery.data && Array.isArray(materialsQuery.data.rows)) ? materialsQuery.data.rows : []
  const suppliers = (suppliersQuery.data && Array.isArray(suppliersQuery.data.rows)) ? suppliersQuery.data.rows : []
  const inspections = (inspectionsQuery.data && Array.isArray(inspectionsQuery.data.rows)) ? inspectionsQuery.data.rows : []
  const dispositions = (dispositionsQuery.data && Array.isArray(dispositionsQuery.data.rows)) ? dispositionsQuery.data.rows : []
  const audits = (auditsQuery.data && Array.isArray(auditsQuery.data.rows)) ? auditsQuery.data.rows : []

  const [actionModal, setActionModal] = useState(null)
  const [actionComment, setActionComment] = useState('')
  const [actionVerifier, setActionVerifier] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionBusy, setActionBusy] = useState(false)

  // 质量看板「查看」跳转时带入 CAPA id，挂载后直接打开详情；读取后立即清除避免重复打开
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PREFILL_KEY)
      if (!raw) return
      window.localStorage.removeItem(PREFILL_KEY)
      const data = JSON.parse(raw)
      const id = Number(data && data.id)
      if (id > 0) setDetailId(id)
    } catch {
      // 本地存储不可用时忽略预填
    }
  }, [])

  const sourceListOf = (type) => {
    if (type === 'inspection') return inspections
    if (type === 'disposition') return dispositions
    if (type === 'supplier') return suppliers
    if (type === 'audit') return audits
    return []
  }
  const sourceOptions = sourceListOf(formSourceType).map((row) => ({
    value: String(row.id),
    label: formSourceType === 'supplier'
      ? (row.code ? row.code + ' ' : '') + (row.name || '')
      : formSourceType === 'audit'
        ? row.action + ' · ' + (row.entity || '') + (row.entity_id ? ' #' + row.entity_id : '') + ' · ' + dateTime(row.created_at)
        : (row.number || '') + ' · ' + (row.type_label || row.disposition_label || '') + ' · ' +
          ((row.material_code || '') + ' ' + (row.material_name || '')).trim(),
  }))
  const selectedSource = form && form.source_id
    ? sourceListOf(formSourceType).find((row) => String(row.id) === String(form.source_id)) || null
    : null
  // 编辑时来源记录可能已被删除：仍在下拉中显示原来源单号，保存时按来源单号交给宿主校验
  if (form && form.source_id && !selectedSource && form.source_number) {
    sourceOptions.unshift({ value: String(form.source_id), label: form.source_number + '（来源记录不可用）' })
  }
  const autoSourceNumber = selectedSource
    ? (formSourceType === 'supplier' ? selectedSource.code : (selectedSource.number || selectedSource.action || ''))
    : ''

  const materialOptions = materials.map((row) => ({
    value: String(row.id), label: (row.code ? row.code + ' ' : '') + (row.name || ''),
  }))
  const supplierOptions = suppliers.map((row) => ({
    value: String(row.id), label: (row.code ? row.code + ' ' : '') + (row.name || ''),
  }))

  const openCreate = () => {
    setEditId(0)
    setForm(blankForm())
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    if (!row) return
    setEditId(Number(row.id) || 0)
    setForm(formOfRow(row))
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setEditId(0)
    setFormError('')
  }

  const changeSourceType = (value) => {
    setForm((prev) => ({ ...(prev || blankForm()), source_type: value, source_id: '', source_number: '' }))
    setFormError('')
  }

  const changeSourceRecord = (value) => {
    setForm((prev) => {
      const next = { ...(prev || blankForm()), source_id: value }
      const record = sourceListOf(formSourceType).find((row) => String(row.id) === String(value))
      if (record) {
        if (formSourceType === 'supplier') next.supplier_id = String(record.id)
        if ((formSourceType === 'inspection' || formSourceType === 'disposition') && record.material_id) {
          next.material_id = String(record.material_id)
        }
      }
      return next
    })
    setFormError('')
  }

  const submitActionModal = async () => {
    if (!actionModal) return
    if (actionModal.type === 'reject' && !actionComment.trim()) {
      setActionError('请填写驳回意见。')
      return
    }
    setActionBusy(true)
    setActionError('')
    try {
      const body = {}
      if (actionComment.trim()) body.comment = actionComment.trim()
      if (actionVerifier.trim()) body.verified_by = actionVerifier.trim()
      await api.post('/quality/capa/' + actionModal.row.id + '/' + (actionModal.type === 'verify' ? 'verify' : 'reject'), body)
      toast((actionModal.type === 'verify' ? 'CAPA 已验证关闭：' : 'CAPA 已驳回：') + actionModal.row.number, 'success')
      setActionModal(null)
      listQuery.reload()
      if (detailId) {
        detailQuery.reload()
        actionsQuery.reload()
      }
    } catch (error) {
      setActionError(error.message || '操作失败')
    } finally {
      setActionBusy(false)
    }
  }

  const openActionModal = (type, row) => {
    setActionModal({ type, row })
    setActionComment('')
    setActionVerifier('')
    setActionError('')
  }

  const closeActionModal = () => {
    if (actionBusy) return
    setActionModal(null)
    setActionError('')
  }

  const runSimpleAction = async (row, path, options) => {
    const ok = await confirm({
      title: options.title,
      description: options.description,
      confirmText: options.confirmText,
      danger: Boolean(options.danger),
    })
    if (!ok) return
    try {
      await api.post('/quality/capa/' + row.id + '/' + path)
      toast(options.success + row.number, 'success')
      if (options.closeDetail) setDetailId(0)
      listQuery.reload()
      if (detailId) {
        detailQuery.reload()
        actionsQuery.reload()
      }
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const runStart = (row) => runSimpleAction(row, 'start', {
    title: '开始处理 CAPA',
    description: 'CAPA ' + row.number + ' 将从待处理转为进行中；请按根因与纠正措施推进，完成后提交验证。',
    confirmText: '开始处理',
    success: '已开始处理 CAPA：',
  })

  const runSubmit = (row) => runSimpleAction(row, 'submit', {
    title: '提交验证 CAPA',
    description: 'CAPA ' + row.number + ' 将进入待验证状态，由验证人确认措施有效后验证关闭；驳回会退回进行中。',
    confirmText: '提交验证',
    success: '已提交验证 CAPA：',
  })

  const runCancel = (row) => runSimpleAction(row, 'cancel', {
    title: '作废 CAPA',
    description: '作废后 ' + row.number + ' 不再计入未关闭与逾期统计，且不能恢复；已关闭与已作废状态不能重复作废。',
    confirmText: '作废',
    danger: true,
    success: '已作废 CAPA：',
  })

  const runDelete = async (row) => {
    const ok = await confirm({
      title: '删除 CAPA',
      description: '只有待处理状态的 CAPA 可以删除，删除后编号与记录不再保留；如只是不再处理请改用「作废」。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/quality/capa/' + row.id)
      toast('已删除 CAPA：' + row.number, 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const runCreateAction = async (payload) => {
    await api.post('/quality/capa/' + detailId + '/actions', payload)
    toast('措施已登记', 'success')
    actionsQuery.reload()
  }

  const runCompleteAction = async (row) => {
    try {
      await api.post('/quality/capa-actions/' + row.id + '/complete')
      toast('措施已完成：' + (row.action || ''), 'success')
      actionsQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const runReopenAction = async (row) => {
    try {
      await api.post('/quality/capa-actions/' + row.id + '/reopen')
      toast('措施已重新打开：' + (row.action || ''), 'success')
      actionsQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const runDeleteAction = async (row) => {
    const ok = await confirm({
      title: '删除措施',
      description: '只有未完成的措施可以删除；已完成措施会保留完成时间用于追溯。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/quality/capa-actions/' + row.id)
      toast('已删除措施', 'success')
      actionsQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const save = async () => {
    if (!form) return
    if (!form.title.trim()) { setFormError('请填写 CAPA 标题。'); return }
    if (!form.problem.trim()) { setFormError('请填写问题描述。'); return }
    if (!form.root_cause.trim()) { setFormError('请填写根本原因。'); return }
    if (!form.corrective_action.trim()) { setFormError('请填写纠正措施。'); return }
    if (form.source_type && form.source_type !== 'other') {
      if (!selectedSource && !form.source_number.trim()) {
        setFormError('请选择' + SOURCE_SELECT_LABEL + '，或填写来源单号。')
        return
      }
      if (form.source_type === 'audit' && !selectedSource) {
        setFormError('审计记录来源必须从列表中选择一条来源记录。')
        return
      }
    }
    const payload = {
      title: form.title.trim(),
      source_type: form.source_type,
      problem: form.problem.trim(),
      root_cause: form.root_cause.trim(),
      corrective_action: form.corrective_action.trim(),
      preventive_action: form.preventive_action.trim(),
      owner: form.owner.trim(),
      due_date: form.due_date,
      material_id: Number(form.material_id) || 0,
      supplier_id: Number(form.supplier_id) || 0,
    }
    if (form.source_type && form.source_type !== 'other') {
      if (selectedSource) {
        payload.source_id = Number(selectedSource.id)
        payload.source_number = formSourceType === 'supplier'
          ? selectedSource.code || ''
          : (selectedSource.number || selectedSource.action || '')
      } else if (form.source_number.trim()) {
        payload.source_number = form.source_number.trim()
      }
    } else if (form.source_type === 'other' && form.source_number.trim()) {
      payload.source_number = form.source_number.trim()
    }
    setBusy(true)
    setFormError('')
    try {
      const data = editId
        ? await api.put('/quality/capa/' + editId, payload)
        : await api.post('/quality/capa', payload)
      const saved = data && data.row ? data.row : null
      toast((editId ? 'CAPA 已保存：' : 'CAPA 已登记：') + (saved ? saved.number : '') +
        (editId ? '' : '，当前状态待处理'), 'success')
      setFormOpen(false)
      setForm(null)
      setEditId(0)
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的 CAPA。', 'warning'); return }
    downloadCsv('纠正预防措施-' + todayText() + '.csv',
      ['编号', '标题', '来源类型', '来源单号', '物料编码', '物料名称', '供应商编码', '供应商名称', '责任人',
        '截止日期', '状态', '是否逾期', '逾期天数', '验证人', '验证时间', '验证意见', '创建时间'],
      rows.map((row) => [
        row.number, row.title, row.source_type_label || '', row.source_number || '',
        row.material_code || '', row.material_name || '', row.supplier_code || '', row.supplier_name || '',
        row.owner || '', row.due_date || '', row.status_label || row.status || '',
        row.is_overdue ? '逾期' : '未逾期', row.is_overdue ? row.overdue_days : '',
        row.verified_by || '', row.verified_at ? dateTime(row.verified_at) : '', row.verify_comment || '',
        row.created_at ? dateTime(row.created_at) : '',
      ]))
    toast('已导出 ' + rows.length + ' 条 CAPA', 'success')
  }

  const rowActionItems = (row) => {
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    if (!canWrite) return items
    if (EDITABLE_STATUSES.includes(row.status)) {
      items.push({ key: 'edit', label: '编辑', onClick: () => openEdit(row) })
    }
    if (row.status === 'open') {
      items.push({ key: 'start', label: '开始处理', onClick: () => runStart(row) })
    }
    if (row.status === 'in_progress') {
      items.push({ key: 'submit', label: '提交验证', onClick: () => runSubmit(row) })
    }
    if (row.status === 'pending_verify') {
      items.push({ key: 'verify', label: '验证关闭', onClick: () => openActionModal('verify', row) })
      items.push({ key: 'reject', label: '驳回', danger: true, onClick: () => openActionModal('reject', row) })
    }
    if (OPEN_STATUSES.includes(row.status)) {
      items.push({ key: 'cancel', label: '作废', danger: true, onClick: () => runCancel(row) })
    }
    if (row.status === 'open') {
      items.push({ key: 'delete', label: '删除', danger: true, onClick: () => runDelete(row) })
    }
    return items
  }

  const columns = [
    { key: 'number', title: '编号', width: 144, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'title', title: '标题', width: 144, render: (row) => <span title={row.title || ''}>{row.title}</span> },
    {
      key: 'source', title: '来源', width: 95,
      render: (row) => (row.source_type_label
        ? <span className="erp-small">{row.source_type_label}</span>
        : <span className="erp-dim">无来源</span>),
    },
    {
      key: 'object', title: '物料 / 供应商', width: 135,
      render: (row) => (row.material_code
        ? <span title={(row.material_code || '') + ' ' + (row.material_name || '')}><span className="erp-strong">{row.material_code}</span></span>
        : (row.supplier_code
          ? <span title={(row.supplier_code || '') + ' ' + (row.supplier_name || '')}><span className="erp-strong">{row.supplier_code}</span></span>
          : <span className="erp-dim">—</span>)),
    },
    {
      key: 'due_date', title: '截止日期', width: 92,
      render: (row) => (row.due_date
        ? <span className="erp-num" style={{ color: row.is_overdue ? 'var(--danger)' : undefined }}>{date(row.due_date).slice(5)}{row.is_overdue ? <span className="erp-small" style={{ marginLeft: 3 }}>逾期</span> : null}</span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'status', title: '状态', width: 78, render: (row) => statusBadge(row) },
    {
      key: 'actions', title: '操作', width: 200, align: 'center', sticky: 'right',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={rowActionItems(row)} />
        </div>
      ),
    },
  ]

  const header = (
    <PageHeader
      title="纠正预防措施"
      badge={<Badge tone={counts.overdue > 0 ? 'amber' : 'success'}>{counts.overdue > 0 ? '逾期 ' + counts.overdue : '无逾期'}</Badge>}
      subtitle="CAPA 记录从提出、处理、待验证到关闭的完整状态流转；未关闭与逾期按当前时点统计"
      actions={(
        <>
          <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
          <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          <Button icon="plus" variant="primary" onClick={openCreate} disabled={!canWrite}
            title={canWrite ? '登记新的纠正预防措施' : '当前操作员没有业务写权限'}>新建 CAPA</Button>
        </>
      )}
    />
  )

  const toolbar = (
    <Toolbar
      left={(
        <>
          <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
            placeholder="搜索编号、标题、问题、责任人或来源单号" />
          <Select value={sourceType} onChange={(event) => { setSourceType(event.target.value); setPage(1) }}
            options={[{ value: '', label: '全部来源' }].concat(SOURCE_OPTIONS)} size="sm" />
          <Select value={overdue} onChange={(event) => { setOverdue(event.target.value); setPage(1) }}
            options={[{ value: '', label: '逾期：全部' }, { value: '1', label: '仅看逾期' }, { value: '0', label: '不含逾期' }]} size="sm" />
        </>
      )}
      right={(
        <>
          <span className="erp-small erp-muted">共 {total} 条 · 逾期 {counts.overdue} 条</span>
          <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  return (
    <div>
      {header}
      {toolbar}

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs
          items={STATUS_TABS.map((item) => ({
            ...item,
            count: item.key === '' ? counts.all : counts[item.key],
          }))}
          value={tab}
          onChange={(value) => { setTab(value); setPage(1) }}
        />
      </div>

      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
        <Icon name="info" size={14} />
        <span>
          状态流转：待处理 →（开始）进行中 →（提交验证）待验证 →（验证关闭）已关闭；待验证可驳回退回进行中，
          未关闭状态可作废。只有待处理与进行中可以编辑，只有待处理可以删除；验证人与验证意见在验证关闭 / 驳回时写入。
        </span>
      </div>

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          selectable={false}
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => setDetailId(row.id)}
          footer={total > 0 ? (
            <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
          ) : undefined}
          emptyTitle="没有匹配的 CAPA 记录"
          emptyDescription="调整状态页签、来源或关键字筛选，或登记一条新的纠正预防措施。"
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建 CAPA</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={editId ? '编辑 CAPA' : '新建纠正预防措施'}
        subtitle={editId
          ? '只有待处理与进行中的 CAPA 可以修改；未修改的字段保持原值。'
          : '标题、问题描述、根本原因与纠正措施必填；来源可选，选择检验单 / 处置单 / 供应商后自动带出关联对象。'}
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>保存</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? (
              <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
                <Icon name="alert-circle" size={14} />{formError}
              </div>
            ) : null}
            <FormGrid columns={2}>
              <Field label="标题" required span={2}>
                <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="如：线束成品导通不良纠正预防措施" />
              </Field>
              <Field label="来源类型" hint="可不选；选择后需指定来源记录">
                <Select value={form.source_type} onChange={(event) => changeSourceType(event.target.value)}
                  options={SOURCE_OPTIONS} placeholder="无来源" />
              </Field>
              {form.source_type === 'other' ? (
                <Field label="来源单号" hint="其他来源只保留来源单号，不校验来源记录">
                  <Input value={form.source_number} onChange={(event) => setForm({ ...form, source_number: event.target.value })}
                    placeholder="如：外部审核-2026-12" />
                </Field>
              ) : form.source_type ? (
                <Field label={SOURCE_SELECT_LABEL} required hint={autoSourceNumber ? '已选来源单号：' + autoSourceNumber : '从来源列表中选一条记录'}>
                  <Select value={form.source_id} onChange={(event) => changeSourceRecord(event.target.value)}
                    options={sourceOptions}
                    placeholder={inspectionsQuery.loading || dispositionsQuery.loading || auditsQuery.loading ? '正在读取来源记录…' : '请选择来源记录'} />
                </Field>
              ) : (
                <Field label="来源单号">
                  <Input value="" onChange={() => {}} placeholder="先选择来源类型" disabled />
                </Field>
              )}
              <Field label="物料" hint="选择检验单 / 不良处置来源时自动带出">
                <Select value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })}
                  options={materialOptions} placeholder="不关联物料" />
              </Field>
              <Field label="供应商" hint="供应商来源会自动带出">
                <Select value={form.supplier_id} onChange={(event) => setForm({ ...form, supplier_id: event.target.value })}
                  searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="不关联供应商" />
              </Field>
              <Field label="问题描述" required span={2}>
                <Textarea rows={3} value={form.problem} onChange={(event) => setForm({ ...form, problem: event.target.value })}
                  placeholder="不合格现象、数量、发生工序或批次等事实描述" />
              </Field>
              <Field label="根本原因" required span={2}>
                <Textarea rows={2} value={form.root_cause} onChange={(event) => setForm({ ...form, root_cause: event.target.value })}
                  placeholder="人机料法环测方面的根本原因分析结论" />
              </Field>
              <Field label="纠正措施" required span={2}>
                <Textarea rows={2} value={form.corrective_action} onChange={(event) => setForm({ ...form, corrective_action: event.target.value })}
                  placeholder="针对已发生问题的处置与返工措施" />
              </Field>
              <Field label="预防措施" span={2}>
                <Textarea rows={2} value={form.preventive_action} onChange={(event) => setForm({ ...form, preventive_action: event.target.value })}
                  placeholder="防止再发生的标准化、点检或培训措施" />
              </Field>
              <Field label="责任人" hint={'留空使用当前操作员' + (currentUser && currentUser.display_name ? '（' + currentUser.display_name + '）' : '')}>
                <Input value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })}
                  placeholder={currentUser && currentUser.display_name ? currentUser.display_name : '当前操作员'} />
              </Field>
              <Field label="截止日期" hint="早于今天且未关闭会记为逾期">
                <Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
              </Field>
            </FormGrid>
            <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
              <Icon name="info" size={14} />
              <span>
                编号由宿主按当前会计期间生成（CAPA-YYYYMM-序号）；保存后为待处理状态，
                后续在列表或详情中开始处理、提交验证与验证关闭。
              </span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : 'CAPA 详情'}
        subtitle={detailRow ? detailRow.title : '正在读取 CAPA'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {canWrite && EDITABLE_STATUSES.includes(detailRow.status) ? (
              <Button icon="edit" onClick={() => openEdit(detailRow)}>编辑</Button>
            ) : null}
            {canWrite && detailRow.status === 'open' ? (
              <Button icon="play" variant="primary" onClick={() => runStart(detailRow)}>开始处理</Button>
            ) : null}
            {canWrite && detailRow.status === 'in_progress' ? (
              <Button icon="send" variant="primary" onClick={() => runSubmit(detailRow)}>提交验证</Button>
            ) : null}
            {canWrite && detailRow.status === 'pending_verify' ? (
              <Button icon="x-circle" variant="danger" onClick={() => openActionModal('reject', detailRow)}>驳回</Button>
            ) : null}
            {canWrite && detailRow.status === 'pending_verify' ? (
              <Button icon="check-circle" variant="primary" onClick={() => openActionModal('verify', detailRow)}>验证关闭</Button>
            ) : null}
            {canWrite && OPEN_STATUSES.includes(detailRow.status) ? (
              <Button icon="archive" variant="danger" onClick={() => runCancel(detailRow)}>作废</Button>
            ) : null}
            {canWrite && detailRow.status === 'open' ? (
              <Button icon="trash" variant="danger" onClick={() => runDelete(detailRow)}>删除</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <LoadingBlock label="正在读取 CAPA…" rows={4} />
        ) : detailRow ? (
          <>
            <div className="erp-row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {statusBadge(detailRow)}
              {detailRow.is_overdue ? <Badge tone="danger">逾期 {qty(detailRow.overdue_days, 0)} 天</Badge> : null}
              <span className="erp-small erp-muted">创建于 {dateTime(detailRow.created_at)} · 更新于 {dateTime(detailRow.updated_at)}</span>
            </div>
            <DescriptionList items={[
              { label: '编号', value: detailRow.number },
              {
                label: '来源',
                value: detailRow.source_type_label
                  ? detailRow.source_type_label + (detailRow.source_number ? ' · ' + detailRow.source_number : '')
                  : '无来源',
              },
              { label: '物料', value: detailRow.material_code ? detailRow.material_code + ' · ' + (detailRow.material_name || '') : '—' },
              { label: '供应商', value: detailRow.supplier_code ? detailRow.supplier_code + ' · ' + (detailRow.supplier_name || '') : '—' },
              { label: '责任人', value: detailRow.owner || '—' },
              {
                label: '截止日期',
                value: detailRow.due_date
                  ? <span style={{ color: detailRow.is_overdue ? 'var(--danger)' : undefined }}>
                      {date(detailRow.due_date)}{detailRow.is_overdue ? '（逾期 ' + qty(detailRow.overdue_days, 0) + ' 天）' : ''}
                    </span>
                  : '—',
              },
            ]} />

            <TextBlock label="问题描述" text={detailRow.problem} />
            <TextBlock label="根本原因" text={detailRow.root_cause} />
            <TextBlock label="纠正措施" text={detailRow.corrective_action} />
            <TextBlock label="预防措施" text={detailRow.preventive_action} />

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>验证信息</div>
            {detailRow.verified_by || detailRow.verified_at || detailRow.verify_comment ? (
              <DescriptionList items={[
                { label: '验证人', value: detailRow.verified_by || '—' },
                { label: '验证时间', value: detailRow.verified_at ? dateTime(detailRow.verified_at) : '—' },
                { label: '验证意见', value: detailRow.verify_comment || '—' },
              ]} />
            ) : (
              <div className="erp-small erp-muted">尚未验证或驳回；验证关闭与驳回会写入验证人、时间与意见。</div>
            )}

            <div className="erp-divider" />
            <CapaActionsPanel
              data={actionsData}
              loading={actionsQuery.loading}
              error={actionsQuery.error}
              onRetry={() => actionsQuery.reload()}
              canWrite={canWrite}
              onCreate={runCreateAction}
              onComplete={runCompleteAction}
              onReopen={runReopenAction}
              onDelete={runDeleteAction}
            />

            {detailSource ? (
              <>
                <div className="erp-divider" />
                <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>来源记录</div>
                {sourceItemsOf(detailSource).length
                  ? <DescriptionList items={sourceItemsOf(detailSource)} />
                  : <div className="erp-small erp-muted">来源记录没有更多可展示字段。</div>}
              </>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回 CAPA 数据" />}
      </Drawer>

      <Modal
        open={Boolean(actionModal)}
        title={actionModal && actionModal.type === 'reject' ? '驳回 CAPA' : '验证关闭 CAPA'}
        size="sm"
        onClose={closeActionModal}
        footer={(
          <>
            <Button variant="ghost" onClick={closeActionModal} disabled={actionBusy}>取消</Button>
            <Button variant={actionModal && actionModal.type === 'reject' ? 'danger' : 'primary'}
              onClick={submitActionModal} busy={actionBusy}>
              {actionModal && actionModal.type === 'reject' ? '确认驳回' : '验证关闭'}
            </Button>
          </>
        )}
      >
        {actionError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
            <Icon name="alert-circle" size={14} />{actionError}
          </div>
        ) : null}
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
          {actionModal ? actionModal.row.number + ' · ' + actionModal.row.title : ''}
        </div>
        <Field label={actionModal && actionModal.type === 'reject' ? '驳回意见' : '验证意见'}
          required={Boolean(actionModal && actionModal.type === 'reject')}>
          <Textarea rows={4} value={actionComment} onChange={(event) => setActionComment(event.target.value)}
            placeholder={actionModal && actionModal.type === 'reject'
              ? '说明驳回原因与需要补充的措施（必填）'
              : '验证结论、措施有效性确认说明（可选）'} />
        </Field>
        <Field label="验证人" hint="留空使用当前操作员">
          <Input value={actionVerifier} onChange={(event) => setActionVerifier(event.target.value)}
            placeholder={currentUser && currentUser.display_name ? currentUser.display_name : '当前操作员'} />
        </Field>
      </Modal>
    </div>
  )
}
