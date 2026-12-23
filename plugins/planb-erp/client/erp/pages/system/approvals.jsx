/**
 * 审批中心：通用单据人工审批的申请、审批、驳回与撤销。
 *
 * 列表与详情由 /approvals 驱动；状态机、审批角色与职责分离校验都在宿主，
 * 页面只按状态与当前操作员角色展示可执行操作，宿主拒绝时原文提示。系统管理员可以审批任意
 * 待审批申请（含本人提交），其他角色仍需申请人回避。列表支持多选批量审核通过 / 批量驳回，
 * 一次填写意见或驳回原因，不可审核的行跳过并在弹窗与提示里汇总。
 * 智能预审展示结论来源（大模型 + 规则 / 规则回退）、模型可用性与回退原因；
 * 审批通过只回写单据的审批状态，单据推进仍由报价、合同、价格、委外等各自页面完成。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, Modal,
  PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, money, roleLabel, statusLabel } from '../../format.js'
import { ApprovalDocumentDetail } from '../../approval-flow.jsx'
import { useActionGate } from '../../action-visibility.js'
import { downloadCsv, todayText } from '../supply/kit.jsx'

const DOC_TYPE_OPTIONS = [
  { value: 'sales_order', label: '销售订单' },
  { value: 'purchase_order', label: '采购订单' },
  { value: 'purchase_requisition', label: '采购申请' },
  { value: 'sales_quotation', label: '销售报价单' },
  { value: 'sales_contract', label: '销售合同' },
  { value: 'sales_price_policy', label: '销售价格政策' },
  { value: 'purchase_price_policy', label: '采购价格政策' },
  { value: 'subcontract_order', label: '委外订单' },
  { value: 'payment', label: '付款单' },
  { value: 'receipt', label: '收款单' },
  { value: 'engineering_change', label: '工程变更' },
  { value: 'other', label: '其他单据' },
]

const DOC_TYPE_LABELS = {}
for (const item of DOC_TYPE_OPTIONS) DOC_TYPE_LABELS[item.value] = item.label

const APPROVER_ROLE_OPTIONS = [
  { value: 'accountant', label: '会计' },
  { value: 'admin', label: '系统管理员' },
]

/** 其他页面写入的一次性定位：从工程变更页跳来时直接打开对应审批单。 */
const FOCUS_KEY = 'planb-erp.approvals.focus'

function takeFocusId() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0
    const raw = window.localStorage.getItem(FOCUS_KEY)
    if (!raw) return 0
    window.localStorage.removeItem(FOCUS_KEY)
    const parsed = JSON.parse(raw)
    const id = Number(parsed && parsed.id)
    return Number.isFinite(id) && id > 0 ? id : 0
  } catch {
    return 0
  }
}

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'pending', label: '待审批' },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '已驳回' },
  { key: 'cancelled', label: '已撤销' },
]

const STATUS_META = {
  pending: { label: '待审批', tone: 'amber' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  cancelled: { label: '已撤销', tone: 'neutral' },
}

const ACTION_LABELS = {
  create: '提交申请',
  approve: '审批通过',
  reject: '驳回申请',
  cancel: '撤销申请',
}

/** 智能预审结论：pass 通过 / warn 关注 / block 阻断，空值表示未预审。 */
const AI_PRECHECK_META = {
  pass: { label: '预审通过', tone: 'success' },
  warn: { label: '预审关注', tone: 'amber' },
  block: { label: '预审阻断', tone: 'danger' },
}

/** 预审来源：大模型 + 规则 / 规则（模型不可用时回退）。 */
const AI_ENGINE_META = {
  llm: { label: '大模型+规则', tone: 'accent' },
  rule: { label: '规则', tone: 'neutral' },
}

function aiEngineOf(row) {
  const precheck = row && row.ai_precheck && typeof row.ai_precheck === 'object' ? row.ai_precheck : null
  const engine = precheck ? String(precheck.engine || '') : ''
  return AI_ENGINE_META[engine] || null
}

/** 预审回退 / 降级说明：模型不可用、失败、超时或输出无法解析时由宿主记录。 */
function aiFallbackOf(row) {
  const precheck = row && row.ai_precheck && typeof row.ai_precheck === 'object' ? row.ai_precheck : null
  if (!precheck) return ''
  return String(precheck.fallback_reason || '')
}

const NODE_STATUS_META = {
  pending: { label: '待审批', tone: 'amber' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
}

function statusMeta(status) {
  return STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function aiPrecheckMeta(row) {
  const status = row && row.ai_precheck_status ? String(row.ai_precheck_status) : ''
  if (!status) return { label: '未预审', tone: 'neutral' }
  return AI_PRECHECK_META[status] || { label: status, tone: 'neutral' }
}

function AiPrecheckBadge(props) {
  const meta = aiPrecheckMeta(props && props.row)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function nodeStatusMeta(status) {
  return NODE_STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function StatusTag(props) {
  const meta = statusMeta(props && props.status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function docTypeLabel(row) {
  if (!row) return '—'
  return row.doc_type_label || DOC_TYPE_LABELS[row.doc_type] || row.doc_type || '—'
}

function approverRoleLabel(row) {
  if (!row) return '—'
  return row.approver_role_label || roleLabel(row.approver_role)
}

function samePerson(row, name) {
  const left = String((row && row.applicant) || '').trim()
  const right = String(name || '').trim()
  return Boolean(left) && Boolean(right) && left === right
}

function emptyForm() {
  return {
    doc_type: 'sales_order',
    doc_id: '',
    doc_number: '',
    title: '',
    amount: '',
    approver_role: 'accountant',
    remark: '',
  }
}

export default function ApprovalsPage() {
  const { toast, confirm, role, currentUser, refreshBootstrap, navigate } = useErp()
  const { canWrite } = useActionGate()
  const roleName = (currentUser && (currentUser.display_name || currentUser.username)) || '系统管理员'

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [docType, setDocType] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [assignedOnly, setAssignedOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  // 审批流程配置：发起审批时按流程展示审批节点，无流程回退旧的手选审批角色
  const flowsQuery = useQuery('/approval-flows')
  const flows = (flowsQuery.data && Array.isArray(flowsQuery.data.rows)) ? flowsQuery.data.rows : []
  const flowOfType = (type) => flows.find((flow) => flow.doc_type === type) || null

  // assigned=1 只统计当前节点由当前操作员审批的待办，与顶栏角标同口径
  const listQuery = useQuery('/approvals', {
    q: search, docType, status: assignedOnly ? '' : statusTab, assigned: assignedOnly ? 1 : '', page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const summaryTotal = (Number(summary.pending) || 0) + (Number(summary.approved) || 0) +
    (Number(summary.rejected) || 0) + (Number(summary.cancelled) || 0)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(takeFocusId)
  const detailQuery = useQuery('/approvals/' + detailId, {}, { enabled: detailId > 0 })

  const [approveRow, setApproveRow] = useState(null)
  const [approveComment, setApproveComment] = useState('')
  const [rejectRow, setRejectRow] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [modalError, setModalError] = useState('')
  // 批量审核弹窗：targets 为可审核申请、skipped 为选中但不可审核的申请（含跳过原因）
  const [batchState, setBatchState] = useState(null)

  // 与宿主 assertDecidable 同口径：仅待审批可处理；指定用户节点只有该用户可批（管理员代批仅限角色节点）；
  // 系统管理员不回避本人提交的申请，其他角色仍需申请人回避。
  const approveBlockReason = (row) => {
    if (!row) return '审批申请不存在'
    if (row.status !== 'pending') return '状态为「' + statusMeta(row.status).label + '」，不是待审批'
    if (!canWrite) return '当前操作员没有业务单据写权限'
    if (role !== 'admin' && samePerson(row, roleName)) return '申请由本人提交，需由其他审批人处理'
    const assignedUserId = Number(row.assigned_user_id) || 0
    if (assignedUserId) {
      return Number(currentUser && currentUser.id) === assignedUserId
        ? ''
        : '当前节点由指定审批人「' + (row.assigned_label || '—') + '」处理'
    }
    const assignedRole = row.assigned_role || row.approver_role
    return role === 'admin' || role === assignedRole
      ? ''
      : '当前节点需「' + roleLabel(assignedRole) + '」审批'
  }
  const canApprove = (row) => Boolean(row) && approveBlockReason(row) === ''
  const canCancel = (row) => Boolean(row) && row.status === 'pending' && canWrite &&
    (role === 'admin' || samePerson(row, roleName))

  const toggleAssigned = () => {
    setAssignedOnly((value) => !value)
    setStatusTab('')
    setPage(1)
  }

  const reloadAll = () => {
    listQuery.reload()
    if (detailId > 0) detailQuery.reload()
    refreshBootstrap()
  }

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm(emptyForm())
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const save = async () => {
    if (!form) return
    const docNumber = String(form.doc_number || '').trim()
    const title = String(form.title || '').trim()
    if (!docNumber) { setFormError('请填写单据编号。'); return }
    if (!title) { setFormError('请填写审批标题。'); return }
    if (form.doc_type === 'engineering_change' && String(form.doc_id || '').trim() === '') {
      setFormError('工程变更审批必须填写单据 ID（工程变更主键），审批结论才能回写变更状态。')
      return
    }
    if (form.amount !== '' && !(Number(form.amount) >= 0)) { setFormError('金额必须是大于等于 0 的数字。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/approvals', {
        doc_type: form.doc_type,
        doc_id: form.doc_id === '' ? undefined : Number(form.doc_id),
        doc_number: docNumber,
        title,
        amount: form.amount === '' ? 0 : Number(form.amount),
        approver_role: form.approver_role,
        remark: form.remark || undefined,
      })
      const created = result && result.row ? result.row : null
      const number = created ? created.number : ''
      const aiStatus = created ? created.ai_precheck_status : ''
      const aiSummary = created && created.ai_precheck && created.ai_precheck.summary ? created.ai_precheck.summary : ''
      const aiEngine = created && created.ai_precheck && created.ai_precheck.engine === 'llm' ? '大模型+规则' : '规则'
      const aiFallback = created && created.ai_precheck && created.ai_precheck.fallback_reason
        ? '；' + created.ai_precheck.fallback_reason : ''
      const base = '审批申请已提交' + (number ? '：' + number : '') +
        (form.doc_type === 'engineering_change' ? '；工程变更状态更新为审批中' : '')
      if (aiStatus === 'warn') toast(base + '；智能预审（' + aiEngine + '）关注：' + (aiSummary || '存在待复核风险项') + aiFallback, 'warning')
      else if (aiStatus === 'block') toast(base + '；智能预审（规则）阻断已由管理员确认提交', 'danger')
      else toast(base + (aiStatus === 'pass' ? '；智能预审（' + aiEngine + '）通过' + aiFallback : ''), 'success')
      setFormOpen(false)
      setForm(null)
      reloadAll()
    } catch (error) {
      setFormError(error && error.message ? error.message : '提交审批申请失败')
    } finally {
      setBusy(false)
    }
  }

  const openApprove = (row) => {
    setApproveRow(row)
    setApproveComment('')
    setModalError('')
  }

  const closeApprove = () => {
    if (busy) return
    setApproveRow(null)
    setApproveComment('')
    setModalError('')
  }

  const submitApprove = async () => {
    if (!approveRow) return
    setBusy(true)
    setModalError('')
    try {
      await api.post('/approvals/' + approveRow.id + '/approve', { comment: approveComment || undefined })
      toast('审批已通过：' + approveRow.number, 'success')
      setApproveRow(null)
      setApproveComment('')
      reloadAll()
    } catch (error) {
      setModalError(error && error.message ? error.message : '审批失败')
    } finally {
      setBusy(false)
    }
  }

  const openReject = (row) => {
    setRejectRow(row)
    setRejectReason('')
    setModalError('')
  }

  const closeReject = () => {
    if (busy) return
    setRejectRow(null)
    setRejectReason('')
    setModalError('')
  }

  const submitReject = async () => {
    if (!rejectRow) return
    const reason = String(rejectReason || '').trim()
    if (!reason) { setModalError('请填写驳回原因。'); return }
    setBusy(true)
    setModalError('')
    try {
      await api.post('/approvals/' + rejectRow.id + '/reject', { reason })
      toast('审批已驳回：' + rejectRow.number, 'success')
      setRejectRow(null)
      setRejectReason('')
      reloadAll()
    } catch (error) {
      setModalError(error && error.message ? error.message : '驳回失败')
    } finally {
      setBusy(false)
    }
  }

  /** 批量审核：把选中行分成可审核与不可审核，弹窗里统一填写一次意见 / 驳回原因。 */
  const openBatch = (action, rows, helpers) => {
    const list = Array.isArray(rows) ? rows : []
    const targets = []
    const skipped = []
    for (const row of list) {
      const reason = approveBlockReason(row)
      if (reason) skipped.push({ number: row.number, reason })
      else targets.push(row)
    }
    if (!targets.length) {
      toast('选中的 ' + list.length + ' 条申请均不可审核，请确认状态与审批权限', 'warning')
      return
    }
    setBatchState({
      action,
      targets,
      skipped,
      comment: '',
      error: '',
      busy: false,
      result: null,
      clear: helpers && typeof helpers.clear === 'function' ? helpers.clear : null,
    })
  }

  const closeBatch = () => {
    if (batchState && batchState.busy) return
    setBatchState(null)
  }

  const submitBatch = async () => {
    if (!batchState || batchState.busy) return
    const action = batchState.action
    const comment = String(batchState.comment || '').trim()
    if (action === 'reject' && !comment) {
      setBatchState({ ...batchState, error: '请填写驳回原因。' })
      return
    }
    const targets = batchState.targets
    setBatchState((prev) => (prev ? { ...prev, busy: true, error: '', result: null } : prev))
    let success = 0
    const failures = []
    for (const row of targets) {
      try {
        if (action === 'approve') await api.post('/approvals/' + row.id + '/approve', { comment: comment || undefined })
        else await api.post('/approvals/' + row.id + '/reject', { reason: comment })
        success += 1
      } catch (error) {
        failures.push({ number: row.number, message: error && error.message ? error.message : '操作失败' })
      }
    }
    const actionLabel = action === 'approve' ? '批量审核通过' : '批量驳回'
    const result = { success, failures }
    setBatchState((prev) => (prev ? { ...prev, busy: false, result } : prev))
    if (success > 0 && !failures.length) {
      const skipped = batchState.skipped.length
      toast(actionLabel + '完成：成功 ' + success + ' 条' + (skipped ? '，跳过 ' + skipped + ' 条不可审核申请' : ''), 'success')
      if (typeof batchState.clear === 'function') batchState.clear()
      setBatchState(null)
      reloadAll()
      return
    }
    const skippedText = batchState.skipped.length ? '，跳过 ' + batchState.skipped.length + ' 条不可审核申请' : ''
    if (success > 0) toast(actionLabel + '部分完成：成功 ' + success + ' 条，失败 ' + failures.length + ' 条' + skippedText, 'warning')
    else toast(actionLabel + '失败：' + failures.length + ' 条申请未处理' + skippedText, 'danger')
    for (const item of failures) toast(item.number + '：' + item.message, 'danger')
    if (success > 0 && typeof batchState.clear === 'function') batchState.clear()
    reloadAll()
  }

  /** DataTable 批量操作：多选后批量审核通过 / 批量驳回，不可审核的行在弹窗里汇总跳过。 */
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const approvable = list.filter((row) => !approveBlockReason(row))
    // 选中项里没有可审核申请时不显示批量按钮，避免出现不可点击的禁用项。
    if (!approvable.length) return []
    return [
      { key: 'batch-approve', label: '批量审核通过', onClick: () => openBatch('approve', list, helpers) },
      { key: 'batch-reject', label: '批量驳回', danger: true, onClick: () => openBatch('reject', list, helpers) },
    ]
  }

  const runCancel = async (row) => {
    const ok = await confirm({
      title: '撤销审批申请',
      description: '确定撤销审批申请 ' + row.number + '（' + docTypeLabel(row) + ' ' + row.doc_number + '）吗？撤销后申请人需重新提交。',
      confirmText: '撤销申请',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/approvals/' + row.id + '/cancel')
      toast('审批申请已撤销：' + row.number, 'success')
      reloadAll()
    } catch (error) {
      toast(error && error.message ? error.message : '撤销失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的审批申请', 'warning'); return }
    downloadCsv('审批中心-' + todayText() + '.csv',
      ['审批编号', '单据类型', '单据编号', '标题', '金额', '申请人', '节点进度', '当前审批人', '智能预审', '预审来源', '模型可用', '预审回退原因', '状态', '创建时间', '审批时间', '审批意见', '备注'],
      rows.map((row) => [
        row.number, docTypeLabel(row), row.doc_number, row.title, row.amount, row.applicant || '',
        row.progress_label || '', row.assigned_label || approverRoleLabel(row), aiPrecheckMeta(row).label,
        (aiEngineOf(row) || {}).label || '—',
        row.ai_precheck && row.ai_precheck.model_available ? '是' : '否',
        aiFallbackOf(row) || '',
        statusMeta(row.status).label, row.created_at || '', row.decided_at || '', row.decision_comment || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 条审批申请', 'success')
  }

  const columns = useMemo(() => [
    { key: 'number', title: '编号', width: 132, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'doc_type', title: '单据类型', width: 82, render: (row) => docTypeLabel(row) },
    {
      key: 'title', title: '标题 / 单号', width: 210,
      render: (row) => (
        <span title={row.title} style={{ display: 'inline-block', maxWidth: 230, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
          {row.title || '—'}
          {row.doc_number ? <span className="erp-small erp-muted"> · {row.doc_number}</span> : null}
        </span>
      ),
    },
    { key: 'amount', title: '金额', width: 100, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
    {
      key: 'progress', title: '节点进度', width: 150,
      render: (row) => (
        <span className="erp-small" title={(row.progress_label || '') + ' · 当前审批人：' + (row.assigned_label || approverRoleLabel(row))}>
          {row.progress_label || '第 1/1 节点'}
          <span className="erp-muted"> · {row.assigned_label || approverRoleLabel(row)}</span>
        </span>
      ),
    },
    {
      key: 'ai_precheck', title: '智能预审', width: 118, align: 'center',
      render: (row) => {
        const engine = aiEngineOf(row)
        const precheck = row.ai_precheck || null
        const title = precheck
          ? [precheck.summary || '', precheck.recommendation ? '建议：' + precheck.recommendation : '', aiFallbackOf(row)].filter(Boolean).join('；')
          : '未预审'
        return (
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }} title={title}>
            <AiPrecheckBadge row={row} />
            {engine ? <span className="erp-small erp-muted">{engine.label}</span> : null}
          </span>
        )
      },
    },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusTag status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 168, align: 'center',
      render: (row) => {
        const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
        if (row.doc_type === 'engineering_change' && row.doc_id) {
          items.push({ key: 'doc', label: '查看工程变更', onClick: () => openEngineeringChange(row) })
        }
        if (canApprove(row)) {
          items.push({ key: 'approve', label: '批准', onClick: () => openApprove(row) })
          items.push({ key: 'reject', label: '驳回', danger: true, onClick: () => openReject(row) })
        }
        if (canCancel(row)) items.push({ key: 'cancel', label: '撤销', onClick: () => runCancel(row) })
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ], [role, roleName, canWrite, rows])

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLogs = detail && Array.isArray(detail.logs) ? detail.logs : []
  const formFlow = form ? flowOfType(form.doc_type) : null
  const formFlowNodes = formFlow && Array.isArray(formFlow.nodes) ? formFlow.nodes : []
  const formFlowLabel = (node) => (node && (node.assignee_label || node.label || approverRoleLabel(node.role))) || '未指定'

  /** 审批单关联工程变更时跳到工程变更页并打开详情。 */
  const openEngineeringChange = (row) => {
    if (!row || row.doc_type !== 'engineering_change' || !row.doc_id) return
    try {
      window.localStorage.setItem('planb-erp.engineering-changes.focus', JSON.stringify({
        id: Number(row.doc_id), at: Date.now(),
      }))
    } catch {
      // 本地存储不可用时只做页面跳转
    }
    setDetailId(0)
    navigate('engineering-changes')
  }

  const openDetailApprove = () => { if (detailRow) openApprove(detailRow) }
  const openDetailReject = () => { if (detailRow) openReject(detailRow) }

  return (
    <div>
      <PageHeader
        title="审批中心"
        subtitle="订单、采购申请、报价、合同、价格政策、委外订单等单据的人工审批：按审批流程逐节点处理，智能预审由本地规则与宿主大模型共同提示风险，规则阻断仍阻断、模型只提示关注；系统管理员可审批任意待审批申请（含本人提交），其他角色仍需申请人回避，审批与撤销全程留痕；支持多选批量审核通过 / 批量驳回。"
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新建审批</Button> : null}
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="待审批" value={listQuery.loading && !listQuery.data ? '—' : (Number(summary.pending) || 0)} icon="clock" tone="warn" foot={<span>等待审批人处理</span>} />
        <Kpi label="待审批金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.pending_amount)} icon="wallet" foot={<span>待审批申请金额合计</span>} />
        <Kpi label="已通过" value={listQuery.loading && !listQuery.data ? '—' : (Number(summary.approved) || 0)} icon="check-circle" tone="accent" foot={<span>审批通过并留痕</span>} />
        <Kpi label="已驳回 / 已撤销" value={listQuery.loading && !listQuery.data ? '—' : ((Number(summary.rejected) || 0) + ' / ' + (Number(summary.cancelled) || 0))} icon="x-circle" foot={<span>未进入下一环节</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs
          items={STATUS_TABS.map((item) => (item.key
            ? { ...item, count: Number(summary[item.key]) || 0 }
            : { ...item, count: summaryTotal }))}
          value={statusTab}
          onChange={(value) => { setStatusTab(value); setPage(1) }}
        />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索审批编号、单号、标题或申请人" />
            <Select
              value={docType}
              onChange={(event) => changeFilter(setDocType)(event.target.value)}
              options={DOC_TYPE_OPTIONS}
              placeholder="全部单据类型"
              size="sm"
            />
            <Button
              size="sm"
              variant={assignedOnly ? 'soft' : 'secondary'}
              icon="check-circle"
              onClick={toggleAssigned}
              title={assignedOnly ? '已筛选待我审批，点击查看全部待审批' : '只看当前节点由我审批的待办'}
            >待我审批{assignedOnly ? ' · 已筛选' : ''}</Button>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 条</span>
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
          emptyTitle="没有匹配的审批申请"
          emptyDescription="调整状态、单据类型或关键字筛选，或新建一条审批申请，交由对应角色审批。"
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建审批</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="normal"
        title="新建审批申请"
        subtitle={'申请人缺省为当前操作员「' + roleName + '」；审批通过只作为单据进入下一环节的凭据，不直接改动单据状态。'}
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>提交审批</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={2}>
              <Field label="单据类型" required>
                <Select value={form.doc_type} onChange={(event) => setForm({ ...form, doc_type: event.target.value })} options={DOC_TYPE_OPTIONS} />
              </Field>
              <Field label="单据 ID" hint="可选；填写对应业务单据的数据库 ID，便于按单追溯">
                <Input value={form.doc_id} onChange={(event) => setForm({ ...form, doc_id: event.target.value })} placeholder="如 12" inputMode="numeric" />
              </Field>
              <Field label="单据编号" required>
                <Input value={form.doc_number} onChange={(event) => setForm({ ...form, doc_number: event.target.value })} placeholder="如 XS-202612-0001" />
              </Field>
              <Field label="金额" hint="默认 0；按单据含税总额填写">
                <Input type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" />
              </Field>
              <Field label="审批标题" required span={2}>
                <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="用一句话说明本次审批事项" />
              </Field>
              <Field
                label={formFlow && formFlow.enabled ? '审批流程' : '审批角色'}
                required
                hint={formFlow && formFlow.enabled
                  ? '按「系统设置 · 审批流程」的节点顺序逐级审批，不再手选审批角色'
                  : '该单据类型未启用审批流程，按旧单节点手选审批角色'}
              >
                {formFlow && formFlow.enabled && formFlowNodes.length ? (
                  <div className="erp-warning-box" style={{ margin: 0 }}>
                    <Icon name="check-circle" size={14} />
                    <span>
                      {formFlowNodes.map((node, index) => '第 ' + (index + 1) + ' 节点 ' + formFlowLabel(node)).join(' → ')}
                      {formFlow.ai_precheck ? <span className="erp-muted">（已开启智能预审：规则 + 大模型，模型不可用或超时回退规则）</span> : null}
                    </span>
                  </div>
                ) : (
                  <Select value={form.approver_role} onChange={(event) => setForm({ ...form, approver_role: event.target.value })} options={APPROVER_ROLE_OPTIONS} />
                )}
              </Field>
              <Field label="备注">
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="审批背景或需说明的事项" />
              </Field>
            </FormGrid>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="normal"
        title={detailRow ? detailRow.number : '审批申请详情'}
        subtitle={detailRow ? docTypeLabel(detailRow) + ' ' + (detailRow.doc_number || '—') + ' · ' + statusMeta(detailRow.status).label : '正在读取审批申请'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow.doc_type === 'engineering_change' && detailRow.doc_id
              ? <Button icon="edit" onClick={() => openEngineeringChange(detailRow)}>查看工程变更</Button>
              : null}
            {canCancel(detailRow) ? <Button icon="rotate-ccw" onClick={() => runCancel(detailRow)}>撤销</Button> : null}
            {canApprove(detailRow) ? (
              <>
                <Button icon="x-circle" variant="outline" onClick={openDetailReject}>驳回</Button>
                <Button icon="check-circle" variant="primary" onClick={openDetailApprove}>批准</Button>
              </>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取审批申请…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '审批编号', value: detailRow.number },
              { label: '单据类型', value: docTypeLabel(detailRow) },
              { label: '单据编号', value: detailRow.doc_number || '—' },
              { label: '单据 ID', value: detailRow.doc_id || '—' },
              { label: '审批标题', value: detailRow.title || '—' },
              { label: '金额', value: <b className="erp-num">{money(detailRow.amount)}</b> },
              { label: '申请人', value: detailRow.applicant || '—' },
              { label: '审批角色', value: approverRoleLabel(detailRow) },
              { label: '状态', value: <StatusTag status={detailRow.status} /> },
              {
                label: '审批进度',
                value: (detailRow.progress_label || '第 1/1 节点') +
                  (detailRow.status === 'pending' && detailRow.assigned_label ? ' · 当前审批人：' + detailRow.assigned_label : ''),
              },
              {
                label: '智能预审',
                value: (
                  <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <AiPrecheckBadge row={detailRow} />
                    {aiEngineOf(detailRow) ? <Badge tone={aiEngineOf(detailRow).tone}>{aiEngineOf(detailRow).label}</Badge> : null}
                    {detailRow.ai_precheck ? (
                      <span className="erp-small erp-muted">
                        {detailRow.ai_precheck.model_available ? '模型可用' : '模型不可用'} · 耗时 {Number(detailRow.ai_precheck.latency_ms) || 0} ms
                      </span>
                    ) : null}
                  </span>
                ),
              },
              ...(detailRow.ai_precheck && detailRow.ai_precheck.summary
                ? [{ label: '预审摘要', value: detailRow.ai_precheck.summary }] : []),
              ...(detailRow.ai_precheck && detailRow.ai_precheck.recommendation
                ? [{ label: '预审建议', value: detailRow.ai_precheck.recommendation }] : []),
              ...(aiFallbackOf(detailRow)
                ? [{ label: '预审回退', value: aiFallbackOf(detailRow) }] : []),
              { label: '当前审批人', value: detailRow.assigned_label || detailRow.current_approver || '—' },
              { label: '创建时间', value: detailRow.created_at ? dateTime(detailRow.created_at) : '—' },
              { label: '审批时间', value: detailRow.decided_at ? dateTime(detailRow.decided_at) : '—' },
              { label: '审批意见', value: detailRow.decision_comment || '—' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <ApprovalDocumentDetail row={detailRow} />
            {Array.isArray(detailRow.nodes) && detailRow.nodes.length > 1 ? (
              <>
                <div className="erp-divider" />
                <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>审批节点（{detailRow.nodes.length} 个）</div>
                {detailRow.nodes.map((node) => (
                  <div className="erp-list-row" key={node.index}>
                    <div className="erp-list-main">
                      <b>第 {node.index} 节点{node.label ? ' · ' + node.label : ''}</b>
                      <span>
                        {node.assignee_label}
                        {node.approved_by ? ' · ' + node.approved_by + (node.approved_at ? ' ' + dateTime(node.approved_at) : '') : ''}
                      </span>
                    </div>
                    <Badge tone={nodeStatusMeta(node.status).tone}>{nodeStatusMeta(node.status).label}</Badge>
                  </div>
                ))}
              </>
            ) : null}
            {detailRow.ai_precheck && Array.isArray(detailRow.ai_precheck.hits) && detailRow.ai_precheck.hits.length ? (
              <>
                <div className="erp-divider" />
                <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>
                  智能预审命中项（{detailRow.ai_precheck.hits.length} 项）
                  {aiEngineOf(detailRow) ? ' · 来源：' + aiEngineOf(detailRow).label : ''}
                </div>
                {detailRow.ai_precheck.hits.map((hit) => (
                  <div className="erp-list-row" key={hit.code}>
                    <div className="erp-list-main">
                      <b>{hit.label}{hit.level === 'block' ? ' · 阻断' : ' · 关注'}</b>
                      <span>{hit.detail}</span>
                    </div>
                    <Badge tone={hit.source === 'llm' ? 'accent' : 'neutral'}>{hit.source === 'llm' ? '大模型' : '规则'}</Badge>
                  </div>
                ))}
                <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
                  预审先跑本地规则（金额阈值、销售订单客户信用、重复待审批、审批金额与单据金额一致性），
                  模型可用时补充摘要、建议与关注项；规则阻断仍阻断，需系统管理员确认风险后强制提交；
                  模型不可用、调用失败或超过 8 秒时自动回退规则结论。
                </div>
              </>
            ) : null}
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>审批日志（{detailLogs.length} 条）</div>
            {detailLogs.length ? detailLogs.map((log) => (
              <div className="erp-list-row" key={log.id}>
                <div className="erp-list-main">
                  <b>{log.action_label || ACTION_LABELS[log.action] || log.action}</b>
                  <span>{[log.actor, log.comment].filter(Boolean).join(' · ') || '—'}</span>
                </div>
                <div className="erp-small erp-muted">{dateTime(log.at)}</div>
              </div>
            )) : <div className="erp-dim">暂无审批日志</div>}
          </>
        ) : <ErrorBlock error="未返回审批申请数据" />}
      </Drawer>

      <Modal
        open={Boolean(approveRow)}
        size="sm"
        title="批准审批申请"
        onClose={closeApprove}
        footer={(
          <>
            <Button variant="ghost" onClick={closeApprove} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={submitApprove} busy={busy}>确认批准</Button>
          </>
        )}
      >
        {modalError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{modalError}</div> : null}
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
          审批单 {approveRow ? approveRow.number : ''}（{approveRow ? docTypeLabel(approveRow) + ' ' + approveRow.doc_number : ''}）将通过，操作写入审批日志并记录审批人与时间。
        </div>
        <Field label="审批意见" hint="可选；填写后作为审批意见留痕">
          <Textarea value={approveComment} onChange={(event) => setApproveComment(event.target.value)} rows={3} placeholder="如：金额与账期已核对，同意" />
        </Field>
      </Modal>

      <Modal
        open={Boolean(rejectRow)}
        size="sm"
        title="驳回审批申请"
        onClose={closeReject}
        footer={(
          <>
            <Button variant="ghost" onClick={closeReject} disabled={busy}>取消</Button>
            <Button variant="danger" onClick={submitReject} busy={busy}>驳回申请</Button>
          </>
        )}
      >
        {modalError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{modalError}</div> : null}
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
          审批单 {rejectRow ? rejectRow.number : ''}（{rejectRow ? docTypeLabel(rejectRow) + ' ' + rejectRow.doc_number : ''}）将被驳回，申请人可据此补充资料后重新提交。
        </div>
        <Field label="驳回原因" required>
          <Textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} rows={3} placeholder="说明驳回原因，如预算不足、金额与合同不符" />
        </Field>
      </Modal>

      <Modal
        open={Boolean(batchState)}
        size="sm"
        title={batchState && batchState.action === 'reject' ? '批量驳回' : '批量审核通过'}
        onClose={closeBatch}
        footer={batchState ? (batchState.result ? (
          <Button variant="primary" onClick={() => setBatchState(null)}>关闭</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={closeBatch} disabled={batchState.busy}>取消</Button>
            <Button
              variant={batchState.action === 'reject' ? 'danger' : 'primary'}
              onClick={submitBatch}
              busy={batchState.busy}
            >
              {batchState.action === 'reject' ? '确认批量驳回' : '确认批量通过'}
            </Button>
          </>
        )) : null}
      >
        {batchState ? (
          <>
            {batchState.error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{batchState.error}</div> : null}
            <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
              已选 {batchState.targets.length + batchState.skipped.length} 条申请，其中可审核 {batchState.targets.length} 条
              {batchState.skipped.length ? '，跳过 ' + batchState.skipped.length + ' 条不可审核申请' : ''}。
              每条申请单独提交，失败的单据保留在列表里可单独重试。
            </div>
            {batchState.skipped.length ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>已跳过：{[...new Set(batchState.skipped.map((item) => item.reason))].join('；')}</span>
              </div>
            ) : null}
            <div className="erp-tag-list" style={{ marginBottom: 10 }}>
              {batchState.targets.slice(0, 8).map((row) => <Badge key={row.id} tone="neutral">{row.number}</Badge>)}
              {batchState.targets.length > 8 ? <span className="erp-small erp-muted">… 共 {batchState.targets.length} 条</span> : null}
            </div>
            <Field
              label={batchState.action === 'reject' ? '驳回原因' : '审批意见'}
              required={batchState.action === 'reject'}
              hint={batchState.action === 'reject' ? '原因统一写入本批全部驳回申请的审批意见' : '可选；统一写入本批全部申请的审批意见'}
            >
              <Textarea
                value={batchState.comment}
                onChange={(event) => setBatchState({ ...batchState, comment: event.target.value })}
                rows={3}
                placeholder={batchState.action === 'reject' ? '说明驳回原因，如预算不足、金额与合同不符' : '如：金额与账期已核对，同意'}
                disabled={batchState.busy}
              />
            </Field>
            {batchState.result && batchState.result.failures.length ? (
              <div className="erp-warning-box is-danger" style={{ marginTop: 12 }}>
                <Icon name="alert-circle" size={14} />
                <span>
                  成功 {batchState.result.success} 条；失败 {batchState.result.failures.length} 条：
                  {batchState.result.failures.map((item) => item.number + '：' + item.message).join('；')}
                </span>
              </div>
            ) : null}
          </>
        ) : null}
      </Modal>
    </div>
  )
}
