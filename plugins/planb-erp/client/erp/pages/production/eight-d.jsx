/**
 * 8D 报告：D1-D8 质量问题改进闭环。
 *
 * 列表按状态页签、严重度、关键字与逾期筛选；新建支持手工登记或从不合格检验单发起，
 * 从检验单发起会自动带入问题描述与临时围堵建议。详情抽屉按步骤编辑 D1-D8 内容、
 * 责任人与计划完成日期，八步全部完成后才可关闭；关闭后可重新打开或打印归档。
 */
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  LoadingBlock, Modal, PageHeader, Pagination, Progress, RowActions, SearchInput, Section, Select,
  Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, periodLabel, qty } from '../../format.js'
import { defaultDateOf, PrintSheet, useLookups, usePeriodGuard } from '../supply/kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'open', label: '待启动' },
  { key: 'in_progress', label: '进行中' },
  { key: 'closed', label: '已关闭' },
  { key: 'cancelled', label: '已作废' },
]

const STATUS_META = {
  open: { label: '待启动', tone: 'neutral' },
  in_progress: { label: '进行中', tone: 'accent' },
  closed: { label: '已关闭', tone: 'success' },
  cancelled: { label: '已作废', tone: 'danger' },
}

const SEVERITY_OPTIONS = [
  { value: 'minor', label: '轻微' },
  { value: 'major', label: '严重' },
  { value: 'critical', label: '致命' },
]

const SOURCE_OPTIONS = [
  { value: '', label: '无来源 / 手工登记' },
  { value: 'inspection', label: '质量检验单' },
  { value: 'disposition', label: '不良处置单' },
  { value: 'supplier', label: '供应商' },
  { value: 'customer', label: '客户投诉' },
  { value: 'audit', label: '审计记录' },
  { value: 'other', label: '其他来源' },
]

const SOURCE_LABELS = Object.fromEntries(SOURCE_OPTIONS.map((item) => [item.value, item.label]))

function severityBadge(row) {
  const labels = { minor: '轻微', major: '严重', critical: '致命' }
  const tone = row.severity === 'critical' ? 'danger' : row.severity === 'major' ? 'amber' : 'neutral'
  return <Badge tone={tone}>{row.severity_label || labels[row.severity] || '—'}</Badge>
}

function statusBadge(row) {
  const meta = STATUS_META[row.status] || { label: row.status_label || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{row.status_label || meta.label}</Badge>
}

function blankForm() {
  return {
    title: '', severity: 'major', owner: '', occurrence_date: '', due_date: '',
    source_type: '', source_number: '', material_id: '', customer_name: '', batch_no: '',
  }
}

function formOfRow(row) {
  return {
    title: row.title || '', severity: row.severity || 'major', owner: row.owner || '',
    occurrence_date: row.occurrence_date || '', due_date: row.due_date || '',
    source_type: row.source_type || '', source_number: row.source_number || '',
    material_id: row.material_id ? String(row.material_id) : '',
    customer_name: row.customer_name || '', batch_no: row.batch_no || '',
  }
}

/** 单个 8D 步骤编辑卡：内容、责任人、计划完成与完成状态就地保存。 */
function StepCard(props) {
  const { step, busy, canWrite, onSave } = props || {}
  const [content, setContent] = useState(step.content || '')
  const [owner, setOwner] = useState(step.owner || '')
  const [dueDate, setDueDate] = useState(step.due_date || '')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    setContent(step.content || '')
    setOwner(step.owner || '')
    setDueDate(step.due_date || '')
  }, [step.phase, step.content, step.owner, step.due_date, step.status])
  const done = step.status === 'done'
  const save = async (nextStatus) => {
    setSaving(true)
    try {
      await onSave(step.phase, { content, owner, due_date: dueDate, status: nextStatus === undefined ? step.status : nextStatus })
    } finally { setSaving(false) }
  }
  return (
    <div className={'erp-8d-step' + (done ? ' is-done' : '')}>
      <div className="erp-8d-step-head">
        <span className="erp-8d-step-phase">{step.phase.toUpperCase()}</span>
        <b>{step.phase_label.replace(/^D\d+\s*/, '')}</b>
        <Badge tone={done ? 'success' : 'neutral'}>{done ? '已完成' : '待完成'}</Badge>
      </div>
      <div className="erp-small erp-muted" style={{ marginBottom: 6 }}>{step.hint}</div>
      {canWrite ? (
        <>
          <Textarea rows={3} value={content} disabled={busy} onChange={(event) => setContent(event.target.value)} placeholder={'填写' + step.phase_label + '内容…'} />
          <div className="erp-8d-step-meta">
            <Field label="责任人"><Input value={owner} disabled={busy} onChange={(event) => setOwner(event.target.value)} placeholder="责任人" /></Field>
            <Field label="计划完成"><Input type="date" value={dueDate} disabled={busy} onChange={(event) => setDueDate(event.target.value)} /></Field>
            <Button size="sm" variant="outline" icon="save" busy={saving} disabled={busy} onClick={() => save(undefined)}>保存</Button>
            <Button size="sm" variant={done ? 'outline' : 'primary'} icon={done ? 'rotate-ccw' : 'check-circle'} busy={saving}
              disabled={busy || (!done && !String(content).trim())}
              onClick={() => save(done ? 'pending' : 'done')}>{done ? '重新打开' : '标记完成'}</Button>
          </div>
        </>
      ) : (
        <>
          <div className="erp-small" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{content || <span className="erp-dim">尚未填写</span>}</div>
          <div className="erp-8d-step-meta">
            <span className="erp-small erp-muted">责任人：{owner || '—'}</span>
            <span className="erp-small erp-muted">计划完成：{dueDate ? date(dueDate) : '—'}</span>
          </div>
        </>
      )}
    </div>
  )
}

/** 8D 报告打印纸面：八步内容、责任人、完成情况与签章。 */
export function EightDPrintSheet(props) {
  const { report, company, onClose } = props || {}
  const row = report || {}
  const steps = Array.isArray(row.steps) ? row.steps : []
  return (
    <PrintSheet
      title="8D 问题解决报告"
      company={company || row.company || ''}
      meta={['8D 编号：' + (row.number || ''), '发起日期：' + (row.occurrence_date ? date(row.occurrence_date) : '—'), '状态：' + (row.status_label || '')]}
      onClose={onClose}
    >
      <table className="erp-report-table" style={{ marginBottom: 12 }}>
        <tbody>
          <tr><th style={{ width: 90 }}>问题标题</th><td colSpan={3}>{row.title || '—'}</td></tr>
          <tr><th>来源</th><td>{row.source_type_label || '手工登记'}{row.source_number ? ' ' + row.source_number : ''}</td><th style={{ width: 90 }}>严重度</th><td>{row.severity_label || '—'}</td></tr>
          <tr><th>物料</th><td>{(row.material_code || '') + ' ' + (row.material_name || '—')}</td><th>批次</th><td>{row.batch_no || '—'}</td></tr>
          <tr><th>责任人</th><td>{row.owner || '—'}</td><th>计划完成</th><td>{row.due_date ? date(row.due_date) : '—'}</td></tr>
        </tbody>
      </table>
      <div className="erp-small erp-strong" style={{ margin: '10px 0 6px' }}>八步问题解决过程</div>
      <table className="erp-report-table">
        <thead><tr><th style={{ width: 96 }}>步骤</th><th>内容</th><th style={{ width: 90 }}>责任人</th><th style={{ width: 88 }}>完成</th></tr></thead>
        <tbody>
          {steps.map((step) => (
            <tr key={step.phase}>
              <td>{step.phase_label}</td>
              <td style={{ whiteSpace: 'pre-wrap', padding: '6px 8px' }}>{step.content || '—'}</td>
              <td>{step.owner || '—'}</td>
              <td>{step.status === 'done' ? '已完成' : '待完成'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="erp-report-sign">
        <span>8D 组长：{row.owner || '—'}</span>
        <span>质量经理：</span>
        <span>批准：</span>
        <span>日期：{row.closed_at ? date(row.closed_at.slice(0, 10)) : '—'}</span>
      </div>
      <div className="erp-small erp-muted" style={{ marginTop: 6 }}>本报告由 8D 问题解决流程生成，八步全部完成后归档；修改需重新打开。</div>
    </PrintSheet>
  )
}

export default function EightDReportsPage() {
  const { toast, confirm, bootstrap } = useErp()
  const guard = usePeriodGuard()
  // 8D 报告不参与会计期间结账，写操作按状态与业务写权限判断
  const { allow, canWrite } = useActionGate({ closedOf: () => false })
  const lookups = useLookups({ materials: true })

  const [tab, setTab] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [severity, setSeverity] = useState('')
  const [overdue, setOverdue] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const listQuery = useQuery('/quality/8d', { status: tab, severity, overdue, q: search, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const phases = (listQuery.data && Array.isArray(listQuery.data.phases)) ? listQuery.data.phases : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0

  const [detailId, setDetailId] = useState(0)
  // 从检验单详情点「发起 8D」跳转过来时，用本地存储带入刚创建的报告并直接打开
  useEffect(() => {
    try {
      const raw = localStorage.getItem('planb-erp-8d-open')
      if (!raw) return
      const id = Number(raw)
      localStorage.removeItem('planb-erp-8d-open')
      if (id > 0) setDetailId(id)
    } catch { /* 本地存储不可用时保持列表 */ }
  }, [])
  const detailQuery = useQuery('/quality/8d/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const [stepBusy, setStepBusy] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(blankForm())
  const [formError, setFormError] = useState('')
  const [formBusy, setFormBusy] = useState(false)
  const [editMode, setEditMode] = useState(false)

  const [inspectionOpen, setInspectionOpen] = useState(false)
  const candidatesQuery = useQuery('/quality/8d/inspection-candidates', {}, { enabled: inspectionOpen })
  const candidates = (candidatesQuery.data && Array.isArray(candidatesQuery.data.rows)) ? candidatesQuery.data.rows : []
  const [sourceBusy, setSourceBusy] = useState(false)

  const [printData, setPrintData] = useState(null)

  const openCreate = () => {
    setEditMode(false)
    setForm({ ...blankForm(), occurrence_date: defaultDateOf(guard.period) })
    setFormError('')
    setFormOpen(true)
  }
  const openEdit = () => {
    if (!detailRow) return
    setEditMode(true)
    setForm(formOfRow(detailRow))
    setFormError('')
    setFormOpen(true)
  }
  const saveForm = async () => {
    setFormError('')
    if (!String(form.title || '').trim()) { setFormError('8D 标题不能为空。'); return }
    setFormBusy(true)
    try {
      const payload = {
        title: form.title.trim(), severity: form.severity, owner: form.owner,
        occurrence_date: form.occurrence_date, due_date: form.due_date,
        material_id: form.material_id ? Number(form.material_id) : undefined,
        customer_name: form.customer_name, batch_no: form.batch_no,
        source_number: form.source_number, source_type: form.source_type,
      }
      if (editMode && detailRow) {
        await api.put('/quality/8d/' + detailRow.id, payload)
        toast('8D 基本信息已更新', 'success')
        detailQuery.reload()
      } else {
        const result = await api.post('/quality/8d', { ...payload, created_by: '' })
        toast('8D 报告已创建：' + result.row.number, 'success')
        setDetailId(Number(result.row.id))
      }
      setFormOpen(false)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存 8D 失败')
    } finally { setFormBusy(false) }
  }

  const saveStep = async (phase, body) => {
    if (!detailRow) return
    setStepBusy(true)
    try {
      await api.post('/quality/8d/' + detailRow.id + '/steps/' + phase, body)
      toast('已保存 ' + phase.toUpperCase() + ' 步骤', 'success')
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '保存 8D 步骤失败', 'danger')
    } finally { setStepBusy(false) }
  }

  const closeReport = async () => {
    if (!detailRow) return
    const ok = await confirm({ title: '关闭 8D 报告', message: '确认八步内容均已完成并验证有效？关闭后如需修改要先重新打开。', confirmText: '确认关闭' })
    if (!ok) return
    try {
      await api.post('/quality/8d/' + detailRow.id + '/close', {})
      toast('8D 报告已关闭', 'success')
      detailQuery.reload(); listQuery.reload()
    } catch (error) { toast(error.message || '关闭失败', 'danger') }
  }

  const reopenReport = async () => {
    if (!detailRow) return
    try {
      await api.post('/quality/8d/' + detailRow.id + '/reopen', {})
      toast('8D 报告已重新打开', 'success')
      detailQuery.reload(); listQuery.reload()
    } catch (error) { toast(error.message || '重新打开失败', 'danger') }
  }

  const cancelReport = async () => {
    if (!detailRow) return
    const ok = await confirm({ title: '作废 8D 报告', message: '作废后不再参与未关闭统计，确认作废？', confirmText: '确认作废' })
    if (!ok) return
    try {
      await api.post('/quality/8d/' + detailRow.id + '/cancel', {})
      toast('8D 报告已作废', 'success')
      detailQuery.reload(); listQuery.reload()
    } catch (error) { toast(error.message || '作废失败', 'danger') }
  }

  const createFromInspection = async (row) => {
    if (!row) return
    setSourceBusy(true)
    try {
      const result = await api.post('/quality/8d/from-inspection', { inspection_id: row.id })
      toast('已从检验单 ' + row.number + ' 发起 8D：' + result.row.number, 'success')
      setInspectionOpen(false)
      setDetailId(Number(result.row.id))
      listQuery.reload()
    } catch (error) {
      toast(error.message || '从检验单发起 8D 失败', 'danger')
    } finally { setSourceBusy(false) }
  }

  const columns = [
    { key: 'number', title: '8D 编号', width: 104, render: (row) => <span className="erp-strong erp-mono-num">{row.number}</span> },
    { key: 'title', title: '问题标题', width: 210, render: (row) => (
      <span className="erp-8d-title">
        <span title={row.title}>{row.title}</span>
        <span className="erp-small erp-muted">{row.owner || '未指定负责人'} · {row.due_date ? '计划 ' + date(row.due_date) : '未设计划完成'}</span>
      </span>
    ) },
    { key: 'source', title: '来源', width: 112, render: (row) => (row.source_type_label || '手工登记') + (row.source_number ? ' ' + row.source_number : '') },
    { key: 'material', title: '物料', width: 104, render: (row) => (row.material_code || '') + ' ' + (row.material_name || '') },
    { key: 'severity', title: '严重度', width: 60, render: (row) => severityBadge(row) },
    { key: 'progress', title: '进度', width: 92, render: (row) => (
      <div className="erp-8d-progress"><Progress value={row.progress} /><span className="erp-small erp-muted">{row.done_count}/8</span></div>
    ) },
    { key: 'status', title: '状态', width: 64, render: (row) => statusBadge(row) },
  ]

  const canEditReport = Boolean(detailRow && allow({ statuses: ['open', 'in_progress'] }, detailRow))
  const canReopenReport = Boolean(detailRow && allow({ statuses: ['closed'] }, detailRow))
  // 关闭前必须 D1-D8 全部完成，未满八步不显示关闭按钮
  const canCloseReport = Boolean(detailRow && allow({
    statuses: ['open', 'in_progress'],
    when: (row) => Number(row.done_count) >= 8,
  }, detailRow))
  const detailOverdue = detailRow ? detailRow.is_overdue : false
  const nextStep = detailRow && Array.isArray(detailRow.steps)
    ? detailRow.steps.find((step) => step.status !== 'done')
    : null
  // 详情内连续录入：滚动到下一个未完成步骤并聚焦内容框
  const focusNextStep = () => {
    if (!nextStep) return
    const node = document.getElementById('erp-8d-step-' + detailRow.id + '-' + nextStep.phase)
    if (!node) return
    node.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const textarea = node.querySelector('textarea')
    if (textarea) setTimeout(() => textarea.focus(), 220)
  }

  if (printData) {
    const company = bootstrap && bootstrap.company ? (bootstrap.company.short_name || bootstrap.company.name) : ''
    return <EightDPrintSheet report={printData} company={company} onClose={() => setPrintData(null)} />
  }

  return (
    <div>
      <PageHeader
        title="8D 报告"
        subtitle="质量问题八步解决法：D1 成立团队 → D8 团队认可关闭，全程留痕并可打印归档"
        actions={canWrite ? (
          <>
            <Button icon="search" onClick={() => setInspectionOpen(true)}>从检验单发起</Button>
            <Button icon="plus" variant="primary" onClick={openCreate}>新建 8D</Button>
          </>
        ) : null}
      />

      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi label="8D 总数" value={qty(summary.total, 0)} icon="file-text" foot={<span>含已关闭与已作废</span>} />
        <Kpi label="待启动" value={qty(summary.open, 0)} icon="clock" tone={Number(summary.open) > 0 ? 'warn' : undefined} foot={<span>刚登记、尚未开始分析</span>} />
        <Kpi label="进行中" value={qty(summary.in_progress, 0)} icon="activity" tone={Number(summary.in_progress) > 0 ? 'accent' : undefined} foot={<span>D1-D8 填写中</span>} />
        <Kpi label="已关闭" value={qty(summary.closed, 0)} icon="check-circle" tone="success" foot={<span>{Number(summary.overdue) > 0 ? '另有 ' + summary.overdue + ' 个逾期' : '当前无逾期'}</span>} />
      </div>

      <Section flush>
        <Toolbar
          left={(
            <>
              <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索编号、标题、负责人、来源或物料" />
              <Select value={severity} onChange={(event) => { setSeverity(event.target.value); setPage(1) }} options={SEVERITY_OPTIONS} placeholder="全部严重度" />
              <Select value={overdue} onChange={(event) => { setOverdue(event.target.value); setPage(1) }} options={[{ value: '', label: '全部时效' }, { value: '1', label: '仅看逾期' }, { value: '0', label: '未逾期' }]} />
              <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
            </>
          )}
        />
        <div style={{ padding: '0 12px' }}>
          <Tabs items={STATUS_TABS} value={tab} onChange={(next) => { setTab(next); setPage(1) }} />
        </div>
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          error={listQuery.error}
          onRowClick={(row) => setDetailId(Number(row.id))}
          selectedKey={detailId}
          emptyTitle="还没有 8D 报告"
          emptyDescription="可从不合格检验单发起，或手工登记一条质量问题 8D。"
          emptyAction={canWrite ? <Button size="sm" onClick={() => setInspectionOpen(true)}>从检验单发起</Button> : undefined}
        />
        <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
      </Section>

      <Drawer
        open={detailId > 0}
        title={detailRow ? detailRow.number : '8D 报告详情'}
        subtitle={detailRow ? detailRow.title : '正在读取 8D 报告'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintData(detailRow)}>打印 8D</Button>
            {canEditReport ? <Button icon="edit" onClick={openEdit}>编辑信息</Button> : null}
            {canEditReport ? <Button icon="x-circle" onClick={cancelReport}>作废</Button> : null}
            {canReopenReport ? <Button icon="rotate-ccw" onClick={reopenReport}>重新打开</Button> : null}
            {canCloseReport ? <Button icon="check-circle" variant="primary" onClick={closeReport}>关闭 8D</Button> : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : !detailRow && detailQuery.loading ? <LoadingBlock /> : detailRow ? (
          <>
            {detailRow.is_overdue ? <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}><Icon name="alert-triangle" size={14} />已逾期 {detailRow.overdue_days} 天，请尽快完成 D1-D8 并关闭。</div> : null}
            <DescriptionList items={[
              { label: '状态', value: statusBadge(detailRow) },
              { label: '严重度', value: severityBadge(detailRow) },
              { label: '来源', value: (detailRow.source_type_label || '手工登记') + (detailRow.source_number ? ' ' + detailRow.source_number : '') },
              { label: '物料', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
              { label: '批次', value: detailRow.batch_no || '—' },
              { label: '客户', value: detailRow.customer_name || '—' },
              { label: '负责人', value: detailRow.owner || '—' },
              { label: '发生日期', value: detailRow.occurrence_date ? date(detailRow.occurrence_date) : '—' },
              { label: '计划完成', value: detailRow.due_date ? date(detailRow.due_date) : '—' },
              { label: '八步进度', value: detailRow.done_count + '/8（' + detailRow.progress + '%）' },
            ]} />
            <div className="erp-8d-progress-big">
              <Progress value={detailRow.progress} />
              <span className="erp-small erp-muted">{detailRow.done_count}/8 步已完成</span>
              {canEditReport && !canCloseReport ? <span className="erp-small erp-muted">D1-D8 全部完成后可关闭</span> : null}
              {canEditReport && nextStep ? (
                <Button size="xs" variant="soft" icon="arrow-right" onClick={focusNextStep}>继续 {nextStep.phase.toUpperCase()}</Button>
              ) : null}
            </div>
            <div className="erp-divider" />
            <div className="erp-stack">
              {(detailRow.steps || []).map((step) => (
                <div key={step.phase} id={'erp-8d-step-' + detailRow.id + '-' + step.phase}>
                  <StepCard step={step} busy={stepBusy} canWrite={canEditReport} onSave={saveStep} />
                </div>
              ))}
            </div>
            {detailRow.closed_at ? <div className="erp-small erp-muted" style={{ marginTop: 10 }}>关闭时间：{detailRow.closed_at}</div> : null}
          </>
        ) : <ErrorBlock error="未返回 8D 报告数据" />}
      </Drawer>

      <Modal
        open={formOpen}
        size="lg"
        title={editMode ? '编辑 8D 基本信息' : '新建 8D 报告'}
        onClose={() => setFormOpen(false)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={formBusy}>取消</Button>
            {canWrite ? <Button variant="primary" busy={formBusy} onClick={saveForm}>{editMode ? '保存修改' : '创建 8D'}</Button> : null}
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <FormGrid columns={2}>
          <Field label="问题标题" required span={2}><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="如：客户投诉外壳外观划伤 8D 改进" /></Field>
          <Field label="严重度" required><Select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })} options={SEVERITY_OPTIONS} /></Field>
          <Field label="负责人"><Input value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} placeholder="8D 组长" /></Field>
          <Field label="发生日期" required><Input type="date" value={form.occurrence_date} onChange={(event) => setForm({ ...form, occurrence_date: event.target.value })} /></Field>
          <Field label="计划完成"><Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} /></Field>
          <Field label="来源类型"><Select value={form.source_type} onChange={(event) => setForm({ ...form, source_type: event.target.value })} options={SOURCE_OPTIONS.filter((item) => item.value)} placeholder="无来源 / 手工登记" /></Field>
          <Field label="来源单号"><Input value={form.source_number} onChange={(event) => setForm({ ...form, source_number: event.target.value })} placeholder="检验单/处置单/客诉单号" /></Field>
          <Field label="物料"><Select value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })} options={lookups.materials.map((item) => ({ value: String(item.id), label: item.code + ' ' + item.name }))} placeholder="可选" /></Field>
          <Field label="批次号"><Input value={form.batch_no} onChange={(event) => setForm({ ...form, batch_no: event.target.value })} placeholder="可选" /></Field>
          <Field label="客户"><Input value={form.customer_name} onChange={(event) => setForm({ ...form, customer_name: event.target.value })} placeholder="客户投诉时填写" /></Field>
        </FormGrid>
      </Modal>

      <Modal
        open={inspectionOpen}
        size="xl"
        title="从不合格检验单发起 8D"
        onClose={() => setInspectionOpen(false)}
        footer={<Button variant="ghost" onClick={() => setInspectionOpen(false)}>取消</Button>}
      >
        <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
          <Icon name="info" size={14} />
          <span>选择已完成且判定不合格/让步接收的检验单，系统自动带入 D2 问题描述、D3 临时围堵建议与来源信息；同一检验单未关闭前不能重复发起。</span>
        </div>
        <DataTable
          dense
          rows={candidates}
          rowKey="id"
          loading={candidatesQuery.loading}
          error={candidatesQuery.error}
          columns={[
            { key: 'number', title: '检验单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
            { key: 'date', title: '日期', width: 96, render: (row) => row.date ? date(row.date) : '—' },
            { key: 'material', title: '物料', width: 180, render: (row) => (row.material_code || '') + ' ' + (row.material_name || '') },
            { key: 'qty', title: '不合格', width: 82, align: 'right', render: (row) => qty(row.unqualified_qty) },
            { key: 'inspector', title: '检验员', width: 90, render: (row) => row.inspector || '—' },
            { key: 'actions', title: '操作', width: 96, render: (row) => (canWrite
              ? <Button size="xs" variant="primary" busy={sourceBusy} onClick={() => createFromInspection(row)}>发起 8D</Button>
              : <span className="erp-dim">—</span>) },
          ]}
          emptyTitle="没有可发起 8D 的检验单"
          emptyDescription="需要先有已完成且判定不合格或让步接收的检验单。"
        />
      </Modal>
    </div>
  )
}
