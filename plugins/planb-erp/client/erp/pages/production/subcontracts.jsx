/**
 * 委外订单：供应商 + 成品 + BOM → 下达 → 发料 → 收货 → 关闭 / 作废的最小闭环。
 *
 * 新建时选成品自动匹配启用 BOM 并预览展开用料；发料由服务端按 BOM 未发数量出库，
 * 收货把已发材料成本与加工费计入库存商品。列表与详情共用同一套状态动作，
 * 金额口径：材料成本 = 已发料实际成本，总成本 = 材料成本 + 加工费（加工单价 × 数量）。
 * 委外订单纳入统一审批：列表展示审批状态与审批单号，可提交审核 / 查看审批，支持多选批量提交审核；
 * 审批流程启用且要求审核时，「下达」必须先审批通过，未通过时自动引导到提交审核弹窗。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input,
  PageHeader, Pagination, Progress, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { ApprovalWorkflowDrawer } from '../../approval-flow.jsx'
import { date, money, periodLabel, qty, statusLabel, today } from '../../format.js'
import {
  ApprovalLaunchModal, ApprovalStatusBadge, approvalStatusMeta, canLaunchApproval,
  requireBusinessApproval, submitApprovalBatch,
} from '../supply/approval-launch.jsx'
import {
  ClosedPeriodNotice, defaultDateOf, downloadCsv, labelOptions, round2, useLookups, usePeriodGuard,
} from '../supply/kit.jsx'

const APPROVAL_DOC_TYPE = 'subcontract_order'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'released', label: '已下达' },
  { key: 'in_progress', label: '进行中' },
  { key: 'completed', label: '已完工' },
  { key: 'closed', label: '已关闭' },
  { key: 'cancelled', label: '已作废' },
]

// 委外订单状态文案与色调：已作废不在共享状态字典里，页面内补齐
const SUB_STATUS = {
  draft: { label: '草稿', tone: 'neutral' },
  released: { label: '已下达', tone: 'accent' },
  in_progress: { label: '进行中', tone: 'amber' },
  completed: { label: '已完工', tone: 'success' },
  closed: { label: '已关闭', tone: 'neutral' },
  cancelled: { label: '已作废', tone: 'danger' },
}

function SubStatusBadge(props) {
  const meta = SUB_STATUS[(props && props.status) || ''] || { label: (props && props.status) || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function subStatusLabel(status) {
  const meta = SUB_STATUS[(status === undefined || status === null) ? '' : status]
  return meta ? meta.label : statusLabel(status)
}

const MATERIAL_COLUMNS = [
  { key: 'material', title: '用料物料', width: 210, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 140, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'required_qty', title: '需求数量', width: 100, align: 'right', render: (row) => qty(row.required_qty) },
  { key: 'issued_qty', title: '已发数量', width: 100, align: 'right', render: (row) => qty(row.issued_qty) },
  { key: 'remaining_qty', title: '未发数量', width: 100, align: 'right', render: (row) => qty(row.remaining_qty) },
  { key: 'unit_cost', title: '单位成本', width: 104, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'amount', title: '已发成本', width: 108, align: 'right', render: (row) => money(row.amount) },
]

const PREVIEW_COLUMNS = [
  { key: 'material', title: '用料物料', width: 210, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '') },
  { key: 'spec', title: '规格', width: 140, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'scrap_rate', title: '损耗率', width: 78, align: 'right', render: (row) => (Number(row.scrap_rate) * 100).toFixed(1) + '%' },
  { key: 'required_qty', title: '需求数量', width: 100, align: 'right', render: (row) => qty(row.required_qty) },
  { key: 'unit_cost', title: '计划单价', width: 104, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'amount', title: '计划金额', width: 108, align: 'right', render: (row) => money(row.amount) },
]

function stopClick(event) {
  event.stopPropagation()
}

export default function SubcontractsPage() {
  const { currentPeriod, toast, confirm, currentUser, refreshBootstrap } = useErp()
  const guard = usePeriodGuard()
  const lookups = useLookups({ suppliers: true, materials: true, warehouses: true })
  // 写操作统一按状态 + 权限 + 期间 + 审批判断：不满足条件的按钮直接不渲染
  const { allow } = useActionGate({
    closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed,
  })
  const canCreate = allow({}, null)

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [statusTab, setStatusTab] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/production/subcontracts', {
    q: search, status: statusTab, supplierId, from, to, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const statusCounts = summary.status_counts || {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('subcontracts', setDetailId)
  const [issueForm, setIssueForm] = useState(null)
  const [issueError, setIssueError] = useState('')
  const [issueBusy, setIssueBusy] = useState(false)
  const [receiveForm, setReceiveForm] = useState(null)
  const [receiveError, setReceiveError] = useState('')
  const [receiveBusy, setReceiveBusy] = useState(false)
  const [approvalRow, setApprovalRow] = useState(null)
  // 就地审批目标：只记单据类型与主键，抽屉自己按 /approvals/latest 查申请
  const [approvalTarget, setApprovalTarget] = useState(null)

  const detailQuery = useQuery('/production/subcontracts/' + detailId, {}, { enabled: detailId > 0 })

  // 审批流程与当前页每张委外订单的最新审批申请：流程决定「下达」是否要审批通过
  const flowsQuery = useQuery('/approval-flows')
  const subcontractFlow = useMemo(() => {
    const list = flowsQuery.data && Array.isArray(flowsQuery.data.rows) ? flowsQuery.data.rows : []
    return list.find((flow) => flow.doc_type === APPROVAL_DOC_TYPE) || null
  }, [flowsQuery.data])
  const latestQuery = useQuery('/approvals/latest', {
    docType: APPROVAL_DOC_TYPE,
    docIds: rows.map((row) => row.id).join(','),
  }, { enabled: rows.length > 0 })
  const latestMap = useMemo(() => {
    const map = new Map()
    const list = latestQuery.data && Array.isArray(latestQuery.data.rows) ? latestQuery.data.rows : []
    for (const row of list) map.set(String(row.doc_id), row)
    return map
  }, [latestQuery.data])
  const latestOf = (row) => (row ? latestMap.get(String(row.id)) || null : null)
  const reloadApprovals = () => { latestQuery.reload() }
  /** 就地打开当前委外订单的审批流抽屉，不再跳审批中心总列表。 */
  const openApprovalFor = (row) => {
    if (!row) return
    setApprovalTarget({ docType: APPROVAL_DOC_TYPE, docId: Number(row.id) || 0, number: row.number || '' })
  }
  /** 审批结论会回写委外订单审批状态，操作后刷新列表、详情、审批进度与顶栏待办角标。 */
  const onApprovalChanged = () => {
    listQuery.reload()
    if (detailId) detailQuery.reload()
    reloadApprovals()
    refreshBootstrap()
  }
  // 审批闸门：流程未启用 / 不需要审核时保持旧行为；要求审核时 approval_status 必须已通过
  const allowBusinessAction = (row, actionLabel) => requireBusinessApproval({
    flow: subcontractFlow,
    row,
    docType: APPROVAL_DOC_TYPE,
    actionLabel,
    toast,
    onLaunch: () => setApprovalRow(row),
    onView: () => openApprovalFor(row),
  })
  const bomsQuery = useQuery('/production/boms', { status: 'active', pageSize: 500 }, { enabled: formOpen })
  const bomDetailQuery = useQuery('/production/boms/' + (form && form.bom_id ? form.bom_id : 0), {},
    { enabled: Boolean(form && form.bom_id) })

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
  const supplierOptions = useMemo(
    () => labelOptions(lookups.suppliers, (row) => (row.code ? row.code + ' ' : '') + row.name),
    [lookups.suppliers],
  )
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])

  // 新建抽屉的用料预览：按订单数量与 BOM 基准数量折算，计划金额取 BOM 行计划单价
  const previewLines = (() => {
    const bom = bomDetailQuery.data
    if (!bom || !Array.isArray(bom.lines) || !form) return []
    const orderQty = Number(form.qty) || 0
    const outputQty = Number(bom.row && bom.row.qty) > 0 ? Number(bom.row.qty) : 1
    return bom.lines.map((line) => {
      const requiredQty = round2(line.qty * orderQty / outputQty * (1 + Number(line.scrap_rate || 0)))
      const unitCost = Number(line.unit_cost) || 0
      return { ...line, required_qty: requiredQty, amount: round2(requiredQty * unitCost) }
    })
  })()
  const previewMaterialCost = round2(previewLines.reduce((sum, line) => sum + Number(line.amount || 0), 0))
  const previewProcessing = form ? round2((Number(form.price) || 0) * (Number(form.qty) || 0)) : 0

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailMaterials = detail && Array.isArray(detail.materials) ? detail.materials : []
  const detailTimeline = detail && Array.isArray(detail.timeline) ? detail.timeline : []
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false
  const releaseRequiresApproval = Boolean(subcontractFlow && subcontractFlow.enabled && subcontractFlow.require_approval)
  const releaseBlockedByApproval = (row) => releaseRequiresApproval && String((row && row.approval_status) || 'none') !== 'approved'
  // 提交审核：仅草稿、可写、未结账且审批可再次发起
  const canLaunchRow = (row) => allow({
    statuses: ['draft'],
    when: (item) => canLaunchApproval(item && item.approval_status),
  }, row)
  // 下达：草稿 + 写权限 + 期间未结账 + 流程要求审核时审批必须已通过（未通过直接隐藏）
  const canReleaseRow = (row) => allow({
    statuses: ['draft'],
    approval: 'passed',
    when: (item) => !releaseBlockedByApproval(item),
  }, row, { approvalRequired: releaseRequiresApproval })
  // 发料：需存在待发料余量；收货、关闭、作废、编辑按状态与期间约束
  const canIssueRow = (row) => allow({
    statuses: ['released', 'in_progress'],
    when: (item) => Number(item && item.pending_issue_qty) > 0.004,
  }, row)
  const canReceiveRow = (row) => allow({ statuses: ['released', 'in_progress'] }, row)
  const canCloseRow = (row) => allow({ statuses: ['completed'] }, row)
  const canCancelRow = (row) => allow({
    statuses: ['draft', 'released'],
    when: (item) => Number(item && item.received_qty) < 0.004 && Number(item && item.material_cost) < 0.004,
  }, row)
  const canEditRow = (row) => allow({ statuses: ['draft'] }, row)
  const canSubmitApproval = Boolean(detailRow && canLaunchRow(detailRow))
  const canRelease = Boolean(detailRow && canReleaseRow(detailRow))
  const canIssue = Boolean(detailRow && canIssueRow(detailRow))
  const canReceive = Boolean(detailRow && canReceiveRow(detailRow))
  const canClose = Boolean(detailRow && canCloseRow(detailRow))
  const canCancel = Boolean(detailRow && canCancelRow(detailRow))
  const canEdit = Boolean(detailRow && canEditRow(detailRow))

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      id: 0, date: defaultDateOf(currentPeriod), supplier_id: '', material_id: '', bom_id: '', qty: '1',
      price: '0', plan_start: defaultDateOf(currentPeriod), plan_end: '', warehouse_id: '', remark: '',
    })
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    if (!row) return
    setForm({
      id: Number(row.id), date: row.date, supplier_id: String(row.supplier_id), material_id: String(row.material_id),
      bom_id: row.bom_id ? String(row.bom_id) : '', qty: String(row.qty), price: String(row.price),
      plan_start: row.plan_start || '', plan_end: row.plan_end || '',
      warehouse_id: row.warehouse_id ? String(row.warehouse_id) : '', remark: row.remark || '',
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

  const formClosed = Boolean(form && form.date) && guard.isClosed(String(form.date).slice(0, 7))
  // 表单保存与新建 / 编辑同口径：无写权限或期间已结账时不显示保存按钮
  const canSaveForm = Boolean(form && allow({}, { period: String(form.date || '').slice(0, 7) }))

  const save = async () => {
    if (!form.supplier_id) { setFormError('请选择委外供应商。'); return }
    if (!form.material_id) { setFormError('请选择委外成品。'); return }
    if (!form.bom_id) { setFormError('该成品没有启用的 BOM，无法委外。'); return }
    if (!(Number(form.qty) > 0)) { setFormError('委外数量必须大于零。'); return }
    if (!(Number(form.price) >= 0)) { setFormError('加工单价不能为负数。'); return }
    if (guard.isClosed(String(form.date).slice(0, 7))) {
      setFormError(String(form.date).slice(0, 7) + ' 期间已结账，不能保存委外订单。')
      return
    }
    if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
      setFormError('计划完工日期不能早于计划开工日期。')
      return
    }
    const body = {
      date: form.date,
      supplier_id: Number(form.supplier_id),
      material_id: Number(form.material_id),
      bom_id: Number(form.bom_id),
      qty: Number(form.qty),
      price: Number(form.price),
      plan_start: form.plan_start || undefined,
      plan_end: form.plan_end || undefined,
      warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
      remark: form.remark || undefined,
    }
    setBusy(true)
    setFormError('')
    try {
      const result = form.id
        ? await api.put('/production/subcontracts/' + form.id, body)
        : await api.post('/production/subcontracts', body)
      toast((form.id ? '委外订单已保存：' : '委外订单已创建：') + (result && result.row ? result.row.number : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      if (form.id && detailId) detailQuery.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const refreshAfterAction = () => {
    listQuery.reload()
    if (detailId) detailQuery.reload()
  }

  const runAction = async (row, action) => {
    if (!row) return
    // 下达前校验审批：统一审批覆盖后，流程要求审核时 approval_status 必须已通过
    if (action === 'release' && !allowBusinessAction(row, '下达')) return
    const configs = {
      release: { title: '下达委外订单', text: '下达', done: '委外订单已下达', description: '下达后可发料给供应商加工。' },
      close: { title: '关闭委外订单', text: '关闭', done: '委外订单已关闭', description: '关闭后单据归档，只读查看。', danger: true },
      cancel: { title: '作废委外订单', text: '作废', done: '委外订单已作废', description: '作废后不能再发料或收货；已发料/已收货的订单只能关闭。', danger: true },
    }
    const config = configs[action]
    if (!config) return
    const ok = await confirm({ title: config.title, description: config.description, confirmText: config.text, danger: config.danger })
    if (!ok) return
    try {
      await api.post('/production/subcontracts/' + row.id + '/' + action)
      toast(config.done + '：' + row.number, 'success')
      refreshAfterAction()
    } catch (error) {
      toast(error && error.message ? error.message : '操作失败', 'danger')
    }
  }

  const runDelete = async (row) => {
    if (!row) return
    const ok = await confirm({
      title: '删除委外订单草稿', description: '删除后单据与展开用料一并删除，不能恢复。', confirmText: '删除', danger: true,
    })
    if (!ok) return
    try {
      await api.del('/production/subcontracts/' + row.id)
      toast('委外订单草稿已删除：' + row.number, 'success')
      if (detailId === row.id) setDetailId(0)
      refreshAfterAction()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
    }
  }

  const openIssue = (row) => {
    if (!row) return
    setIssueForm({
      id: Number(row.id), number: row.number, date: defaultDateOf(currentPeriod),
      warehouse_id: row.warehouse_id ? String(row.warehouse_id) : '',
    })
    setIssueError('')
  }

  const submitIssue = async () => {
    if (!issueForm) return
    if (!issueForm.date) { setIssueError('请选择发料日期。'); return }
    if (guard.isClosed(String(issueForm.date).slice(0, 7))) {
      setIssueError(String(issueForm.date).slice(0, 7) + ' 期间已结账，不能发料。')
      return
    }
    setIssueBusy(true)
    setIssueError('')
    try {
      const result = await api.post('/production/subcontracts/' + issueForm.id + '/issue', {
        date: issueForm.date,
        warehouse_id: issueForm.warehouse_id ? Number(issueForm.warehouse_id) : undefined,
      })
      toast('委外发料完成，发料成本 ' + money(result && result.amount ? result.amount : 0), 'success')
      setIssueForm(null)
      refreshAfterAction()
    } catch (error) {
      setIssueError(error && error.message ? error.message : '发料失败')
    } finally {
      setIssueBusy(false)
    }
  }

  const openReceive = (row) => {
    if (!row) return
    const pending = round2(Number(row.qty) - Number(row.received_qty))
    setReceiveForm({
      id: Number(row.id), number: row.number, pending, price: Number(row.price) || 0,
      materialCost: Number(row.material_cost) || 0, date: defaultDateOf(currentPeriod),
      warehouse_id: row.warehouse_id ? String(row.warehouse_id) : '', qty: String(pending),
    })
    setReceiveError('')
  }

  const receiveEstimate = (() => {
    if (!receiveForm) return { amount: 0, unitCost: 0, processing: 0 }
    const qtyValue = Number(receiveForm.qty) || 0
    const processing = round2(receiveForm.price * qtyValue)
    const amount = round2(receiveForm.materialCost + processing)
    return { amount, unitCost: qtyValue > 0 ? round2(amount / qtyValue) : 0, processing }
  })()

  const submitReceive = async () => {
    if (!receiveForm) return
    const qtyValue = Number(receiveForm.qty)
    if (!(qtyValue > 0)) { setReceiveError('收货数量必须大于零。'); return }
    if (qtyValue - receiveForm.pending > 0.004) {
      setReceiveError('收货数量不能超过未收数量 ' + qty(receiveForm.pending) + '。')
      return
    }
    if (!receiveForm.date) { setReceiveError('请选择收货日期。'); return }
    if (guard.isClosed(String(receiveForm.date).slice(0, 7))) {
      setReceiveError(String(receiveForm.date).slice(0, 7) + ' 期间已结账，不能收货。')
      return
    }
    setReceiveBusy(true)
    setReceiveError('')
    try {
      const result = await api.post('/production/subcontracts/' + receiveForm.id + '/receive', {
        qty: qtyValue,
        date: receiveForm.date,
        warehouse_id: receiveForm.warehouse_id ? Number(receiveForm.warehouse_id) : undefined,
      })
      const receipt = result && result.receipt ? result.receipt : null
      toast('委外收货完成' + (receipt ? '，入库成本 ' + money(receipt.amount) : ''), 'success')
      setReceiveForm(null)
      refreshAfterAction()
    } catch (error) {
      setReceiveError(error && error.message ? error.message : '收货失败')
    } finally {
      setReceiveBusy(false)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的委外订单', 'warning'); return }
    downloadCsv('委外订单-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '供应商', '成品编码', '成品名称', '数量', '已收', '加工单价', '加工费', '材料成本', '总成本', '状态', '审批状态', '审批单号'],
      rows.map((row) => [
        row.number, row.date, row.period, row.supplier_name || '', row.material_code || '', row.material_name || '',
        row.qty, row.received_qty, row.price, row.amount, row.material_cost, row.total_cost, subStatusLabel(row.status),
        approvalStatusMeta(row.approval_status).label, (latestOf(row) || {}).number || '',
      ]))
    toast('已导出 ' + rows.length + ' 张委外订单', 'success')
  }

  const rowActions = (row) => {
    const items = []
    // 未提交审核 / 已驳回 / 已撤销可再次提交审核（仅草稿、可写、未结账）
    if (canLaunchRow(row)) items.push({ key: 'approval-launch', label: '提交审核', onClick: () => setApprovalRow(row) })
    // 「查看审批」仅待审批申请显示；已通过 / 已驳回 / 已撤销只保留审批状态徽标，不再提供审批动作
    if (row.approval_status === 'pending') {
      items.push({ key: 'approval-view', label: '查看审批', onClick: () => openApprovalFor(row) })
    }
    if (canEditRow(row)) items.push({ key: 'edit', label: '编辑草稿', onClick: () => openEdit(row) })
    if (canReleaseRow(row)) items.push({ key: 'release', label: '下达', onClick: () => runAction(row, 'release') })
    if (canIssueRow(row)) items.push({ key: 'issue', label: '发料', onClick: () => openIssue(row) })
    if (canReceiveRow(row)) items.push({ key: 'receive', label: '收货', onClick: () => openReceive(row) })
    if (canCloseRow(row)) items.push({ key: 'close', label: '关闭', onClick: () => runAction(row, 'close') })
    if (canCancelRow(row)) items.push({ key: 'cancel', label: '作废', danger: true, onClick: () => runAction(row, 'cancel') })
    if (canEditRow(row)) items.push({ key: 'delete', label: '删除草稿', danger: true, onClick: () => runDelete(row) })
    return items
  }

  /** 批量提交审核：对可提交审核的选中行逐张创建审批申请，汇总成功 / 失败并逐条提示失败原因。 */
  const runApprovalBatch = async (rowsToRun, helpers) => {
    const result = await submitApprovalBatch({
      docType: APPROVAL_DOC_TYPE,
      docs: rowsToRun,
      confirm,
      toast,
      applicant: (currentUser && (currentUser.display_name || currentUser.username)) || '',
      remark: '委外订单批量提交审核',
    })
    if (!result) return
    if (helpers && typeof helpers.clear === 'function') helpers.clear()
    listQuery.reload()
    if (detailId) detailQuery.reload()
    reloadApprovals()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const launchers = list.filter((row) => canLaunchRow(row))
    if (!launchers.length) return []
    return [{ key: 'approval-launch', label: '批量提交审核', onClick: async () => { await runApprovalBatch(launchers, helpers) } }]
  }

  const columns = [
    { key: 'number', title: '委外单号', width: 140, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
    { key: 'supplier', title: '供应商', width: 200, render: (row) => (row.supplier_code ? <span><span className="erp-dim">{row.supplier_code}</span> {row.supplier_name}</span> : row.supplier_name || '—') },
    { key: 'material', title: '委外成品', width: 200, render: (row) => <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span> },
    { key: 'qty', title: '数量', width: 84, align: 'right', render: (row) => qty(row.qty) },
    { key: 'received_qty', title: '已收', width: 84, align: 'right', render: (row) => qty(row.received_qty) },
    { key: 'progress', title: '收货进度', width: 112, render: (row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <div style={{ flex: 1 }}><Progress value={row.progress} tone={Number(row.progress) >= 100 ? 'success' : undefined} /></div>
        <span className="erp-small erp-num" style={{ color: 'var(--ink-3)' }}>{Number(row.progress || 0).toFixed(0)}%</span>
      </div>
    ) },
    { key: 'price', title: '加工单价', width: 96, align: 'right', render: (row) => money(row.price) },
    { key: 'amount', title: '加工费', width: 100, align: 'right', render: (row) => money(row.amount) },
    { key: 'material_cost', title: '材料成本', width: 104, align: 'right', render: (row) => money(row.material_cost) },
    { key: 'total_cost', title: '总成本', width: 110, align: 'right', render: (row) => <b className="erp-num">{money(row.total_cost)}</b> },
    { key: 'status', title: '状态', width: 82, render: (row) => <SubStatusBadge status={row.status} /> },
    { key: 'approval_status', title: '审批', width: 76, align: 'center', render: (row) => <ApprovalStatusBadge status={row.approval_status} /> },
    { key: 'actions', title: '操作', width: 220, sticky: 'right', render: (row) => (
      <div onClick={stopClick}><RowActions items={rowActions(row)} /></div>
    ) },
  ]

  const issueClosed = Boolean(issueForm && issueForm.date) && guard.isClosed(String(issueForm.date).slice(0, 7))
  const receiveClosed = Boolean(receiveForm && receiveForm.date) && guard.isClosed(String(receiveForm.date).slice(0, 7))

  return (
    <div>
      <PageHeader
        title="委外订单"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) +
          ' · 成品委外加工：BOM 展开用料 → 发料 → 收货入库；材料成本取已发料实际成本，总成本 = 材料成本 + 加工费'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate}>新建委外订单</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS.map((item) => ({ ...item, count: statusCounts[item.key === '' ? 'all' : item.key] }))}
          value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、供应商或成品" />
            <Select value={supplierId} onChange={(event) => changeFilter(setSupplierId)(event.target.value)}
              searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="全部供应商" size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFilter(setFrom)(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => changeFilter(setTo)(event.target.value)} ariaLabel="结束日期" /></div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张 · 加工费 {money(summary.amount)} · 材料成本 {money(summary.material_cost)}</span>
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
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的委外订单"
          emptyDescription="选择供应商、成品与启用的 BOM 新建委外订单，系统按 BOM 展开用料并跟踪发料与收货。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建委外订单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '修改委外订单草稿' : '新建委外订单'}
        subtitle="选择成品后自动匹配启用的 BOM 并展开用料预览；加工费 = 加工单价 × 数量，保存后为草稿状态。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            {canSaveForm ? <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '保存草稿'}</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />委外日期所在期间已结账，不能保存委外订单。</div> : null}
            <FormGrid columns={3}>
              <Field label="委外日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="供应商" required>
                <Select value={form.supplier_id} onChange={(event) => setForm({ ...form, supplier_id: event.target.value })}
                  searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder={lookups.loading ? '正在读取供应商…' : '请选择供应商'} />
              </Field>
              <Field label="委外成品" required>
                <Select value={form.material_id} onChange={(event) => changeProduct(event.target.value)}
                  options={productOptions} placeholder={bomsQuery.loading ? '正在读取 BOM…' : '请选择有启用 BOM 的成品'} />
              </Field>
              <Field label="BOM" required hint={bomsOfProduct.length > 1 ? '该成品存在多个启用版本，请选择' : '按成品自动匹配启用 BOM'}>
                <Select value={form.bom_id} onChange={(event) => setForm({ ...form, bom_id: event.target.value })}
                  options={bomOptions} placeholder={form.material_id ? (bomOptions.length ? '请选择 BOM' : '该成品没有启用 BOM') : '先选择成品'} />
              </Field>
              <Field label="委外数量" required><Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} inputMode="decimal" min="0" step="0.01" /></Field>
              <Field label="加工单价" required hint="加工费 = 加工单价 × 数量"><Input type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} inputMode="decimal" min="0" step="0.01" /></Field>
              <Field label="计划开工"><Input type="date" value={form.plan_start} onChange={(event) => setForm({ ...form, plan_start: event.target.value })} /></Field>
              <Field label="计划完工"><Input type="date" value={form.plan_end} onChange={(event) => setForm({ ...form, plan_end: event.target.value })} /></Field>
              <Field label="收货仓库" hint="留空按成品默认仓收货"><Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="成品默认仓" /></Field>
              <Field label="备注" span={3}><Textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} rows={2} placeholder="加工要求或交期说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">BOM 用料预览</div>
              <div className="erp-small erp-muted">计划材料成本 {money(previewMaterialCost)} · 加工费 {money(previewProcessing)} · 预计总成本 {money(round2(previewMaterialCost + previewProcessing))}</div>
            </div>
            {bomDetailQuery.error ? <ErrorBlock error={bomDetailQuery.error} onRetry={() => bomDetailQuery.reload()} /> : (
              <DataTable
                dense
                rows={previewLines}
                rowKey="id"
                loading={bomDetailQuery.loading}
                columns={PREVIEW_COLUMNS}
                emptyTitle={form.bom_id ? '正在展开用料' : '尚未选择 BOM'}
                emptyDescription={form.bom_id ? '读取 BOM 明细中。' : '先选择成品与 BOM，系统会按委外数量展开用料。'}
              />
            )}
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '委外订单详情'}
        subtitle={detailRow ? (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '') + ' · ' + subStatusLabel(detailRow.status) : '正在读取委外订单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {canSubmitApproval ? (
              <Button icon="send" onClick={() => setApprovalRow(detailRow)}>提交审核</Button>
            ) : null}
            {detailRow.approval_status === 'pending' ? (
              <Button icon="check-circle" onClick={() => openApprovalFor(detailRow)}>查看审批</Button>
            ) : null}
            {canEdit ? <Button icon="edit" onClick={() => openEdit(detailRow)}>编辑草稿</Button> : null}
            {canRelease ? <Button icon="play" variant="primary" onClick={() => runAction(detailRow, 'release')}>下达</Button> : null}
            {canIssue ? <Button icon="package" onClick={() => openIssue(detailRow)}>发料</Button> : null}
            {canReceive ? <Button icon="check-circle" variant="soft" onClick={() => openReceive(detailRow)}>收货</Button> : null}
            {canClose ? <Button icon="lock" onClick={() => runAction(detailRow, 'close')}>关闭</Button> : null}
            {canCancel ? <Button icon="x-circle" variant="ghost" onClick={() => runAction(detailRow, 'cancel')}>作废</Button> : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取委外订单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList columns="84px minmax(0, 1fr) 84px minmax(0, 1fr)" items={[
              { label: '委外单号', value: detailRow.number },
              { label: '委外日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '状态', value: <SubStatusBadge status={detailRow.status} /> },
              { label: '审批状态', value: <ApprovalStatusBadge status={detailRow.approval_status} /> },
              {
                label: '审批单号',
                value: latestOf(detailRow)
                  ? latestOf(detailRow).number + '（' + (latestOf(detailRow).status_label || '') + '）'
                  : '—',
              },
              { label: '供应商', value: detailRow.supplier_name || '—' },
              { label: '委外成品', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
              { label: 'BOM', value: detailRow.bom_code || '—' },
              { label: '收货仓库', value: detailRow.warehouse_name || '按成品默认仓' },
              { label: '委外数量', value: qty(detailRow.qty) },
              { label: '已收数量', value: qty(detailRow.received_qty) },
              { label: '未收数量', value: qty(detailRow.pending_qty) },
              { label: '加工单价', value: money(detailRow.price) },
              { label: '加工费', value: money(detailRow.amount) },
              { label: '材料成本', value: money(detailRow.material_cost) },
              { label: '总成本', value: <b>{money(detailRow.total_cost)}</b> },
              { label: '计划开工 / 完工', value: (detailRow.plan_start ? date(detailRow.plan_start) : '—') + ' ~ ' + (detailRow.plan_end ? date(detailRow.plan_end) : '—') },
              { label: '备注', value: detailRow.remark || '—' },
              { label: '创建 / 更新', value: (detailRow.created_at || '—') + ' / ' + (detailRow.updated_at || '—') },
            ]} />
            <div style={{ margin: '12px 0 4px' }} className="erp-row is-between">
              <span className="erp-small erp-strong">收货进度</span>
              <span className="erp-small erp-num">{Number(detailRow.progress || 0).toFixed(1)}%</span>
            </div>
            <Progress value={detailRow.progress} tone={Number(detailRow.progress) >= 100 ? 'success' : undefined} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>用料明细（{detailMaterials.length} 行）</div>
            <DataTable dense rows={detailMaterials} rowKey="id" columns={MATERIAL_COLUMNS} loading={false}
              summary={[
                { label: '已发材料成本', value: money(detailRow.material_cost) },
                { label: '加工费', value: money(detailRow.amount) },
                { label: '总成本', value: money(detailRow.total_cost) },
              ]} />
            <div className="erp-small erp-strong" style={{ margin: '12px 0 6px' }}>操作记录</div>
            {detailTimeline.length ? (
              <div>
                {detailTimeline.map((item, index) => (
                  <div className="erp-list-row" key={index}>
                    <div className="erp-list-main">
                      <b>{item.action_label}</b>
                      <span>{item.detail || '—'}</span>
                    </div>
                    <div className="erp-small erp-muted" style={{ textAlign: 'right' }}>{item.actor}<br />{item.at}</div>
                  </div>
                ))}
              </div>
            ) : <div className="erp-small erp-muted">暂无操作记录。</div>}
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该委外订单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回委外订单数据" />}
      </Drawer>

      <Drawer
        open={Boolean(issueForm)}
        title="委外发料"
        subtitle={issueForm ? issueForm.number + ' · 按 BOM 未发数量全部出库，出库成本取发料仓当前加权平均价' : '委外发料'}
        onClose={() => { if (!issueBusy) { setIssueForm(null); setIssueError('') } }}
        footer={issueForm ? (
          <>
            <Button variant="ghost" onClick={() => { setIssueForm(null); setIssueError('') }} disabled={issueBusy}>取消</Button>
            <Button variant="primary" onClick={submitIssue} busy={issueBusy} disabled={issueClosed}>确认发料</Button>
          </>
        ) : null}
      >
        {issueForm ? (
          <>
            {issueError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{issueError}</div> : null}
            {issueClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />发料日期所在期间已结账，不能发料。</div> : null}
            <FormGrid columns={2}>
              <Field label="发料日期" required><Input type="date" value={issueForm.date} onChange={(event) => setIssueForm({ ...issueForm, date: event.target.value })} /></Field>
              <Field label="发料仓库" hint="留空按物料默认仓发料"><Select value={issueForm.warehouse_id} onChange={(event) => setIssueForm({ ...issueForm, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="物料默认仓" /></Field>
            </FormGrid>
            <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
              <Icon name="info" size={14} />
              <span>发料按 BOM 未发数量一次出库，库存不足时按 BOM 计划单价记账并允许负库存；生成「借 5001 直接材料 / 贷 1403 原材料」凭证。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(receiveForm)}
        title="委外收货"
        subtitle={receiveForm ? receiveForm.number + ' · 成品入库，入库成本 = 已发材料成本 + 加工费（加工单价 × 本次数量）' : '委外收货'}
        onClose={() => { if (!receiveBusy) { setReceiveForm(null); setReceiveError('') } }}
        footer={receiveForm ? (
          <>
            <Button variant="ghost" onClick={() => { setReceiveForm(null); setReceiveError('') }} disabled={receiveBusy}>取消</Button>
            <Button variant="primary" onClick={submitReceive} busy={receiveBusy} disabled={receiveClosed}>确认收货</Button>
          </>
        ) : null}
      >
        {receiveForm ? (
          <>
            {receiveError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{receiveError}</div> : null}
            {receiveClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />收货日期所在期间已结账，不能收货。</div> : null}
            <FormGrid columns={2}>
              <Field label="本次收货数量" required hint={'未收数量 ' + qty(receiveForm.pending)}>
                <Input type="number" value={receiveForm.qty} onChange={(event) => setReceiveForm({ ...receiveForm, qty: event.target.value })} inputMode="decimal" min="0" max={String(receiveForm.pending)} step="0.01" />
              </Field>
              <Field label="收货仓库" hint="留空按订单仓库或成品默认仓"><Select value={receiveForm.warehouse_id} onChange={(event) => setReceiveForm({ ...receiveForm, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="订单 / 成品默认仓" /></Field>
              <Field label="收货日期" required><Input type="date" value={receiveForm.date} onChange={(event) => setReceiveForm({ ...receiveForm, date: event.target.value })} /></Field>
            </FormGrid>
            <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
              <Icon name="calculator" size={14} />
              <span>预计入库成本 {money(receiveEstimate.amount)}（已发材料成本 {money(receiveForm.materialCost)} + 加工费 {money(receiveEstimate.processing)}），预计单位成本 {money(receiveEstimate.unitCost)}；生成「借 1405 库存商品 / 贷 5001 生产成本、贷 2202 应付账款（加工费）」凭证。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <ApprovalLaunchModal
        open={Boolean(approvalRow)}
        docType={APPROVAL_DOC_TYPE}
        doc={approvalRow}
        onClose={() => setApprovalRow(null)}
        onCreated={() => { listQuery.reload(); if (detailId) detailQuery.reload(); reloadApprovals() }}
      />

      <ApprovalWorkflowDrawer
        open={Boolean(approvalTarget)}
        docType={APPROVAL_DOC_TYPE}
        docId={approvalTarget ? approvalTarget.docId : 0}
        docLabel="委外订单"
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />
    </div>
  )
}
