/**
 * 采购申请单：状态页签、部门与日期筛选、申请人明细编辑、提交 / 审批 / 驳回与下推采购订单草稿。
 *
 * 列表与详情由 /purchase/requisitions 驱动；审批状态机与下推事务都在宿主，页面只按状态
 * 呈现可执行操作，宿主拒绝时把中文原因原样提示。采购申请单不带供应商，下推采购订单时
 * 在弹窗里指定供应商，单价沿用申请单价。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, Modal,
  PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { useActionGate } from '../../action-visibility.js'
import { ApprovalLaunchModal, submitApprovalBatch } from './approval-launch.jsx'
import { ApprovalWorkflowDrawer } from '../../approval-flow.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions, newLine,
  recalcOrderLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'submitted', label: '已提交' },
  { key: 'approved', label: '已审批' },
  { key: 'rejected', label: '已拒绝' },
  { key: 'converted', label: '已下推' },
  { key: 'cancelled', label: '已作废' },
]

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  submitted: { label: '已提交', tone: 'amber' },
  approved: { label: '已审批', tone: 'accent' },
  rejected: { label: '已拒绝', tone: 'danger' },
  converted: { label: '已下推', tone: 'success' },
  cancelled: { label: '已作废', tone: 'neutral' },
}

function statusMeta(status) {
  return STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function StatusTag(props) {
  const meta = statusMeta(props && props.status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

const LINE_COLUMNS = [
  { kind: 'material', title: '物料', width: 210 },
  { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
  { kind: 'calc', key: 'spec', title: '规格', width: 150, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'number', key: 'qty', title: '数量', width: 92, min: 0, align: 'right' },
  { kind: 'number', key: 'price', title: '单价', width: 104, min: 0, align: 'right' },
  { kind: 'number', key: 'tax_rate', title: '税率%', width: 78, min: 0, align: 'right' },
  { kind: 'calc', key: 'amount', title: '金额', width: 110, align: 'right', render: (line) => money(line.amount) },
  { kind: 'calc', key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (line) => money(line.tax_amount) },
  { kind: 'calc', key: 'total', title: '价税合计', width: 112, align: 'right', render: (line) => <b className="erp-num">{money(line.total)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 140, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 88, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '单价', width: 100, align: 'right', render: (row) => money(row.price) },
  { key: 'tax_rate', title: '税率%', width: 76, align: 'right', render: (row) => qty(row.tax_rate) },
  { key: 'amount', title: '金额', width: 108, align: 'right', render: (row) => money(row.amount) },
  { key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (row) => money(row.tax_amount) },
  { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
]

function emptyForm(period) {
  return {
    id: 0,
    date: defaultDateOf(period),
    applicant: '',
    department_id: '',
    required_date: '',
    remark: '',
    lines: [newLine({ price: '', tax_rate: '13' })],
  }
}

export default function PurchaseRequisitionsPage() {
  const { toast, confirm, navigate, refreshBootstrap, currentUser } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const lookups = useLookups({ materials: true, departments: true, suppliers: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [departmentId, setDepartmentId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/purchase/requisitions', { q: search, departmentId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('purchase-requisitions', setDetailId)
  const detailQuery = useQuery('/purchase/requisitions/' + detailId, {}, { enabled: detailId > 0 })
  const flowQuery = useQuery('/approval-flows/purchase_requisition')
  const approvalFlow = flowQuery.data && flowQuery.data.flow ? flowQuery.data.flow : null
  const approvalFlowEnabled = Boolean(approvalFlow && approvalFlow.enabled &&
    Array.isArray(approvalFlow.nodes) && approvalFlow.nodes.length)
  const rowIds = rows.map((row) => row.id).join(',')
  const latestQuery = useQuery('/approvals/latest', { docType: 'purchase_requisition', docIds: rowIds },
    { enabled: approvalFlowEnabled && Boolean(rowIds) })
  const latestById = useMemo(() => {
    const map = {}
    const list = latestQuery.data && Array.isArray(latestQuery.data.rows) ? latestQuery.data.rows : []
    for (const item of list) map[Number(item.doc_id)] = item
    return map
  }, [latestQuery.data])
  const detailApprovalQuery = useQuery('/approvals/latest',
    { docType: 'purchase_requisition', docId: detailId },
    { enabled: approvalFlowEnabled && detailId > 0 })
  const detailApproval = detailApprovalQuery.data && Array.isArray(detailApprovalQuery.data.rows)
    ? (detailApprovalQuery.data.rows[0] || null)
    : null
  /**
   * 审批流启用时，submitted 单据以最新审批申请为准：加载中 / 读取失败 / 缺少申请一律按审批中处理，
   * 避免手工审批、驳回、作废与下推按钮闪现；撤销后无待审批申请，允许重新提交审核。
   */
  const pendingOf = (row, latest, loading, error) => {
    if (!approvalFlowEnabled || !row || row.status !== 'submitted') return false
    if (loading || error) return true
    if (!latest) return true
    return String(latest.status || '') === 'pending'
  }
  const rowLatest = (row) => latestById[Number(row && row.id)] || null
  const rowPending = (row) => pendingOf(row, rowLatest(row), latestQuery.loading, latestQuery.error)
  const canCreate = canWrite && !guard.currentClosed
  const canLaunchDraft = (row, pending = rowPending(row)) => allow({ statuses: ['draft'], when: () => !pending }, row)
  const canRelaunch = (row, latest = rowLatest(row), pending = rowPending(row)) => allow({
    statuses: ['submitted'],
    when: () => approvalFlowEnabled && !pending && Boolean(latest) && ['cancelled', 'rejected'].includes(String(latest.status || '')),
  }, row)
  const canSubmit = (row, latest, pending) => canLaunchDraft(row, pending) || canRelaunch(row, latest, pending)
  const canEditDraft = (row, pending = rowPending(row)) => allow({ statuses: ['draft'], when: () => !pending }, row)
  const canDeleteDraft = (row, pending = rowPending(row)) => allow({ statuses: ['draft'], when: () => !pending }, row)
  const canCancel = (row, pending = rowPending(row)) => allow({ statuses: ['draft', 'submitted', 'approved'], when: () => !pending }, row)
  // 手工审批只在未启用审批流时提供；启用审批流后统一在审批中心 / 审批流抽屉处理
  const canManualApprove = (row, pending = rowPending(row)) => allow({ statuses: ['submitted'], when: () => !approvalFlowEnabled && !pending }, row)
  const canConvert = (row, pending = rowPending(row)) => allow({ statuses: ['approved'], when: () => !pending }, row)
  const [launchDoc, setLaunchDoc] = useState(null)
  // 就地审批目标：只记单据类型与主键，由审批流抽屉按 /approvals/latest 查询申请
  const [approvalTarget, setApprovalTarget] = useState(null)

  const [rejectRow, setRejectRow] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [convertRow, setConvertRow] = useState(null)
  const [convertForm, setConvertForm] = useState({ supplier_id: '', arrival_date: '', remark: '' })
  const [modalError, setModalError] = useState('')

  const departmentOptions = useMemo(() => labelOptions(lookups.departments, (row) => ((row.code ? row.code + ' ' : '') + row.name)), [lookups.departments])
  const supplierOptions = useMemo(() => labelOptions(lookups.suppliers, (row) => ((row.code ? row.code + ' ' : '') + (row.short_name || row.name))), [lookups.suppliers])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }
  const reloadDetail = () => { if (detailId > 0) detailQuery.reload() }
  const reloadAll = () => {
    listQuery.reload()
    reloadDetail()
    if (approvalFlowEnabled) {
      latestQuery.reload()
      if (detailId > 0) detailApprovalQuery.reload()
    }
  }
  /** 就地打开当前采购申请单的审批流抽屉，不再跳审批中心总列表。 */
  const openApprovalFor = (row) => {
    if (!row) return
    setApprovalTarget({ docType: 'purchase_requisition', docId: Number(row.id) || 0, number: row.number || '' })
  }
  /** 审批结论会回写申请单状态，操作后刷新列表、详情、审批进度与顶栏待办角标。 */
  const onApprovalChanged = () => { reloadAll(); refreshBootstrap() }
  const onApprovalCreated = () => { setLaunchDoc(null); reloadAll() }

  /** 提交申请：审批流启用时打开审批申请弹窗，未启用时走宿主手工提交。 */
  const submitDraft = (row) => {
    if (approvalFlowEnabled) setLaunchDoc(row)
    else runAction(row, 'submit', { title: '提交采购申请单', description: '提交后申请单进入待审批状态，不能再修改明细。', confirmText: '提交申请', done: '采购申请单已提交' })
  }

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
      date: row.date,
      applicant: row.applicant || '',
      department_id: row.department_id ? String(row.department_id) : '',
      required_date: row.required_date || '',
      remark: row.remark || '',
      lines: recalcOrderLines((lines || []).map((line) => newLine({
        material_id: String(line.material_id),
        qty: line.qty,
        price: line.price,
        tax_rate: line.tax_rate,
      }))),
    })
    setDetailId(0)
    setFormError('')
    setFormOpen(true)
  }

  // 列表行没有明细，编辑前先取详情；读取失败时保留列表并提示原因。
  const openEditRow = async (row) => {
    try {
      const detail = await api.get('/purchase/requisitions/' + row.id)
      openEdit(detail.row || row, Array.isArray(detail.lines) ? detail.lines : [])
    } catch (error) {
      toast(error && error.message ? error.message : '读取采购申请单失败', 'danger')
    }
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')

  const save = async () => {
    if (!form.date) { setFormError('请选择申请日期。'); return }
    if (!String(form.applicant || '').trim()) { setFormError('请填写申请人。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('明细数量必须大于零。'); return }
    if (validLines.some((line) => Number(line.price) < 0 || Number(line.tax_rate) < 0)) { setFormError('明细单价与税率不能为负数。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        applicant: String(form.applicant).trim(),
        department_id: form.department_id ? Number(form.department_id) : undefined,
        required_date: form.required_date || undefined,
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          tax_rate: Number(line.tax_rate) || 0,
          remark: line.remark || undefined,
        })),
      }
      const result = form.id
        ? await api.put('/purchase/requisitions/' + form.id, payload)
        : await api.post('/purchase/requisitions', payload)
      const number = result && result.row ? result.row.number : ''
      toast((form.id ? '采购申请单已保存' : '采购申请单已创建') + (number ? '：' + number : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runAction = async (row, action, options) => {
    const config = options || {}
    const ok = await confirm({
      title: config.title || '采购申请操作',
      description: config.description || '',
      confirmText: config.confirmText || '确定',
    })
    if (!ok) return
    try {
      await api.post('/purchase/requisitions/' + row.id + '/' + action)
      toast(config.done || '操作成功', 'success')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      toast(error && error.message ? error.message : '操作失败', 'danger')
    }
  }

  // 作废：草稿、已提交、已审批均可作废；已下推/已拒绝/已作废不可作废（与宿主状态机一致）
  const cancelRequisition = async (row) => {
    const ok = await confirm({
      title: '作废采购申请单',
      description: '确认作废申请单 ' + row.number + ' 吗？作废后不能再审批或下推采购订单，历史记录保留。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/purchase/requisitions/' + row.id + '/cancel')
      toast('采购申请单已作废', 'success')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      toast(error && error.message ? error.message : '作废失败', 'danger')
    }
  }

  const removeRequisition = async (row) => {
    const ok = await confirm({
      title: '删除采购申请单',
      description: '确定删除草稿申请单 ' + row.number + ' 吗？删除后不可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/purchase/requisitions/' + row.id)
      toast('采购申请单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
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
    const reason = String(rejectReason || '').trim()
    if (!reason) { setModalError('请填写驳回原因。'); return }
    setBusy(true)
    setModalError('')
    try {
      await api.post('/purchase/requisitions/' + rejectRow.id + '/reject', { reason })
      toast('采购申请单已驳回', 'success')
      setRejectRow(null)
      setRejectReason('')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      setModalError(error && error.message ? error.message : '驳回失败')
    } finally {
      setBusy(false)
    }
  }

  const openConvert = (row) => {
    setConvertRow(row)
    setConvertForm({ supplier_id: '', arrival_date: row.required_date || '', remark: '' })
    setModalError('')
  }

  const closeConvert = () => {
    if (busy) return
    setConvertRow(null)
    setModalError('')
  }

  const submitConvert = async () => {
    if (!convertForm.supplier_id) { setModalError('请选择供应商。'); return }
    setBusy(true)
    setModalError('')
    try {
      const result = await api.post('/purchase/requisitions/' + convertRow.id + '/convert', {
        supplier_id: Number(convertForm.supplier_id),
        arrival_date: convertForm.arrival_date || undefined,
        remark: convertForm.remark || undefined,
      })
      const orderNumber = (result && result.order_number) || (result && result.row ? result.row.order_number : '')
      toast('已生成采购订单草稿' + (orderNumber ? '：' + orderNumber : ''), 'success')
      setConvertRow(null)
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      setModalError(error && error.message ? error.message : '下推失败')
    } finally {
      setBusy(false)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的采购申请单', 'warning'); return }
    downloadCsv('采购申请单-' + defaultDateOf(guard.currentPeriod) + '.csv',
      ['申请编号', '申请日期', '期间', '申请人', '部门', '需求日期', '不含税金额', '税额', '价税合计', '状态', '关联采购订单', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.applicant || '', row.department_name || '', row.required_date || '',
        row.amount, row.tax_amount, row.total, statusMeta(row.status).label, row.order_number || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张采购申请单', 'success')
  }

  const columns = [
    { key: 'number', title: '申请编号', width: 142, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '申请日期', width: 96, render: (row) => date(row.date) },
    { key: 'applicant', title: '申请人', width: 84, render: (row) => row.applicant || <span className="erp-dim">—</span> },
    { key: 'department_name', title: '申请部门', width: 110, render: (row) => row.department_name || <span className="erp-dim">—</span> },
    { key: 'total', title: '价税合计', width: 128, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    { key: 'status', title: '状态', width: 80, render: (row) => <StatusTag status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 216, align: 'center',
      render: (row) => {
        const latest = rowLatest(row)
        const pending = rowPending(row)
        const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
        if (approvalFlowEnabled && latest) items.push({ key: 'approval', label: '查看审批', onClick: () => openApprovalFor(row) })
        if (row.status === 'draft') {
          if (canEditDraft(row, pending)) items.push({ key: 'edit', label: '编辑草稿', onClick: () => openEditRow(row) })
          if (canLaunchDraft(row, pending)) items.push({ key: 'submit', label: '提交申请', onClick: () => submitDraft(row) })
          if (canDeleteDraft(row, pending)) items.push({ key: 'delete', label: '删除草稿', danger: true, onClick: () => removeRequisition(row) })
        }
        // 审批撤销后 submitted 可重新发起审批申请
        if (canRelaunch(row, latest, pending)) {
          items.push({ key: 'submit', label: '重新提交审核', onClick: () => submitDraft(row) })
        }
        if (canManualApprove(row, pending)) {
          items.push({
            key: 'approve',
            label: '审批通过',
            onClick: () => runAction(row, 'approve', { title: '审批采购申请单', description: '审批通过后可以下推采购订单草稿。', confirmText: '审批通过', done: '采购申请单已审批通过' }),
          })
          items.push({ key: 'reject', label: '驳回申请', danger: true, onClick: () => openReject(row) })
        }
        if (canCancel(row, pending)) {
          items.push({ key: 'cancel', label: '作废申请', danger: true, onClick: () => cancelRequisition(row) })
        }
        if (canConvert(row, pending)) {
          items.push({ key: 'convert', label: '下推采购订单', shortLabel: '下推', onClick: () => openConvert(row) })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const batchAction = async (action, rowsToRun, label) => {
    const ok = await confirm({
      title: '批量' + label + '采购申请单',
      description: '将对选中的 ' + rowsToRun.length + ' 张采购申请单执行「' + label + '」，是否继续？',
      confirmText: '批量' + label,
      danger: action === 'delete',
    })
    if (!ok) return
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/purchase/requisitions/' + row.id)
        else await api.post('/purchase/requisitions/' + row.id + '/' + action)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error && error.message ? error.message : '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
  }

  /** 审批流启用时的批量提交审核：逐张创建审批申请，失败逐条提示原因。 */
  const runApprovalBatch = async (rowsToRun, helpers) => {
    const result = await submitApprovalBatch({
      docType: 'purchase_requisition',
      docs: rowsToRun,
      confirm,
      toast,
      applicant: (currentUser && (currentUser.display_name || currentUser.username)) || '',
      remark: '采购申请批量提交审核',
    })
    if (!result) return
    if (helpers && typeof helpers.clear === 'function') helpers.clear()
    reloadAll()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const launchables = list.filter((row) => canSubmit(row))
    const manual = approvalFlowEnabled ? [] : list.filter((row) => canApproveManual(row))
    const deletable = list.filter((row) => canDeleteDraft(row))
    const items = []
    if (launchables.length) {
      items.push({
        key: 'submit',
        label: approvalFlowEnabled ? '批量提交审核 (' + launchables.length + ')' : '批量提交 (' + launchables.length + ')',
        onClick: async () => {
          if (approvalFlowEnabled) await runApprovalBatch(launchables, helpers)
          else {
            await batchAction('submit', launchables, '提交')
            helpers.clear()
            reloadAll()
          }
        },
      })
    }
    if (manual.length) items.push({ key: 'approve', label: '批量审批 (' + manual.length + ')', onClick: async () => { await batchAction('approve', manual, '审批'); helpers.clear(); reloadAll() } })
    if (deletable.length) items.push({ key: 'delete', label: '批量删除 (' + deletable.length + ')', danger: true, onClick: async () => { await batchAction('delete', deletable, '删除'); helpers.clear(); reloadAll() } })
    return items
  }

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailMeta = detailRow ? statusMeta(detailRow.status) : null
  const detailLatest = detailApproval || rowLatest(detailRow)
  const detailPending = pendingOf(detailRow, detailLatest, detailApprovalQuery.loading, detailApprovalQuery.error)

  return (
    <div>
      <PageHeader
        title="采购申请"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(guard.currentPeriod) + ' · 部门需求申请与采购订单来源'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增采购申请单">新增申请单</Button> : null}
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="申请单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="clipboard" foot={<span>筛选范围内的申请单</span>} />
        <Kpi label="申请金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="receipt" foot={<span>明细不含税金额合计</span>} />
        <Kpi label="价税合计" value={listQuery.loading && !listQuery.data ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>含税申请总额</span>} />
        <Kpi label="平均单额" value={summary.count ? money(Number(summary.total || 0) / Number(summary.count)) : '—'} icon="calculator" foot={<span>按申请单数平均</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、申请人、部门或备注" />
            <Select value={departmentId} onChange={(event) => changeFilter(setDepartmentId)(event.target.value)} options={departmentOptions} placeholder="全部部门" size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFilter(setFrom)(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => changeFilter(setTo)(event.target.value)} ariaLabel="结束日期" /></div>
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
          emptyTitle="没有匹配的采购申请单"
          emptyDescription="调整筛选条件，或新建一张申请单，由部门提交、审批后下推采购订单。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增申请单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑采购申请单' : '新增采购申请单'}
        subtitle="填写申请人与需求日期；单价留空时保存后由宿主按有效采购价格政策或物料参考进价带出。"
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
              <Field label="申请日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="申请人" required hint="默认可填员工姓名或岗位"><Input value={form.applicant} onChange={(event) => setForm({ ...form, applicant: event.target.value })} placeholder="如 赵刚" /></Field>
              <Field label="申请部门">
                <Select value={form.department_id} onChange={(event) => setForm({ ...form, department_id: event.target.value })} options={departmentOptions} placeholder="请选择部门" />
              </Field>
              <Field label="需求日期"><Input type="date" value={form.required_date} onChange={(event) => setForm({ ...form, required_date: event.target.value })} /></Field>
              <Field label="备注" span={2}><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="需求原因或用途" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>申请明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              addLabel="添加申请明细"
              materialPatch={(material) => ({ price: material.purchase_price || '', tax_rate: material.tax_rate === undefined ? '13' : String(material.tax_rate) })}
              addPatch={() => ({ price: '', tax_rate: '13' })}
              onChange={(next) => setForm({ ...form, lines: recalcOrderLines(next) })}
              footer={(
                <LinesTotal items={[
                  { label: '不含税金额', value: money(lineAmount) },
                  { label: '税额', value: money(lineTax) },
                  { label: '价税合计', value: money(lineTotal) },
                ]} />
              )}
            />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '采购申请单详情'}
        subtitle={detailRow
          ? (detailRow.department_name || '未指定部门') + ' · ' + (detailRow.applicant || '—') + ' · ' + statusMeta(detailRow.status).label
          : '正在读取采购申请单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {approvalFlowEnabled && detailLatest ? (
              <Button icon="check-circle" onClick={() => openApprovalFor(detailRow)}>查看审批</Button>
            ) : null}
            {canEditDraft(detailRow, detailPending) ? <Button icon="edit" onClick={() => openEdit(detailRow, detailLines)}>编辑草稿</Button> : null}
            {canDeleteDraft(detailRow, detailPending) ? <Button icon="trash" variant="outline" onClick={() => removeRequisition(detailRow)}>删除</Button> : null}
            {canLaunchDraft(detailRow, detailPending) ? <Button icon="send" variant="primary" onClick={() => submitDraft(detailRow)}>提交申请</Button> : null}
            {canRelaunch(detailRow, detailLatest, detailPending) ? <Button icon="send" variant="primary" onClick={() => submitDraft(detailRow)}>重新提交审核</Button> : null}
            {canManualApprove(detailRow, detailPending) ? (
              <>
                <Button icon="x-circle" variant="outline" onClick={() => openReject(detailRow)}>驳回</Button>
                <Button icon="check-circle" variant="primary" onClick={() => runAction(detailRow, 'approve', { title: '审批采购申请单', description: '审批通过后可以下推采购订单草稿。', confirmText: '审批通过', done: '采购申请单已审批通过' })}>审批通过</Button>
              </>
            ) : null}
            {canCancel(detailRow, detailPending) ? <Button icon="x-circle" variant="outline" onClick={() => cancelRequisition(detailRow)}>作废申请</Button> : null}
            {canConvert(detailRow, detailPending) ? <Button icon="clipboard" variant="primary" onClick={() => openConvert(detailRow)}>下推采购订单…</Button> : null}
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
          <div className="erp-loading"><span className="erp-spinner" />正在读取采购申请单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '申请编号', value: detailRow.number },
              { label: '申请日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '申请人', value: detailRow.applicant || '—' },
              { label: '申请部门', value: (detailRow.department_name || '—') + (detailRow.department_code ? '（' + detailRow.department_code + '）' : '') },
              { label: '需求日期', value: detailRow.required_date ? date(detailRow.required_date) : '—' },
              { label: '申请金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
              { label: '状态', value: detailMeta ? <StatusTag status={detailRow.status} /> : '—' },
              { label: '审批人', value: detailRow.approved_by || '—' },
              { label: '审批时间', value: detailRow.approved_at || '—' },
              { label: '关联采购订单', value: detailRow.order_number || '—' },
              { label: '驳回原因', value: detailRow.rejected_reason || '—' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>申请明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
          </>
        ) : <ErrorBlock error="未返回采购申请单数据" />}
      </Drawer>

      <Modal
        open={Boolean(rejectRow)}
        size="sm"
        title="驳回采购申请"
        onClose={closeReject}
        footer={(
          <>
            <Button variant="ghost" onClick={closeReject} disabled={busy}>取消</Button>
            <Button variant="danger" onClick={submitReject} busy={busy}>驳回申请</Button>
          </>
        )}
      >
        {modalError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{modalError}</div> : null}
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>申请单 {rejectRow ? rejectRow.number : ''} 将被驳回，申请人可据此补充资料后重新申请。</div>
        <Field label="驳回原因" required><Textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} rows={3} placeholder="说明驳回原因，如预算不足、物料规格不符" /></Field>
      </Modal>

      <Modal
        open={Boolean(convertRow)}
        size="sm"
        title="下推采购订单草稿"
        onClose={closeConvert}
        footer={(
          <>
            <Button variant="ghost" onClick={closeConvert} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={submitConvert} busy={busy}>下推采购订单</Button>
          </>
        )}
      >
        {modalError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{modalError}</div> : null}
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>申请单 {convertRow ? convertRow.number : ''} 下推生成采购订单草稿，订单号由宿主生成；同一申请单只能下推一次。</div>
        <FormGrid columns={1}>
          <Field label="供应商" required>
            <Select value={convertForm.supplier_id} onChange={(event) => setConvertForm({ ...convertForm, supplier_id: event.target.value })} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="请选择供应商" />
          </Field>
          <Field label="到货日期"><Input type="date" value={convertForm.arrival_date} onChange={(event) => setConvertForm({ ...convertForm, arrival_date: event.target.value })} /></Field>
          <Field label="备注"><Input value={convertForm.remark} onChange={(event) => setConvertForm({ ...convertForm, remark: event.target.value })} placeholder="下推说明" /></Field>
        </FormGrid>
      </Modal>

      <ApprovalLaunchModal open={Boolean(launchDoc)} docType="purchase_requisition" doc={launchDoc}
        applicant={launchDoc && launchDoc.applicant ? launchDoc.applicant : ''}
        onClose={() => setLaunchDoc(null)} onCreated={onApprovalCreated} />

      <ApprovalWorkflowDrawer
        open={Boolean(approvalTarget)}
        docType="purchase_requisition"
        docId={approvalTarget ? approvalTarget.docId : 0}
        docLabel="采购申请"
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />
    </div>
  )
}
