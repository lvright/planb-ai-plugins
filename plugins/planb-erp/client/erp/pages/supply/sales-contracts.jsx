/**
 * 销售合同：合同档案 → 激活 → 销售订单执行 → 完成 / 终止。
 *
 * 列表与详情由 /sales/contracts 驱动；合同金额由服务端按明细重算，前端只做即时预览。
 * 合同通过「下推销售订单」进入销售订单页，选择执行中合同后回挂 contract_id；
 * 详情展示关联订单与逐行累计已下单数量，形成「合同 → 订单」执行视图。
 * 合同纳入统一审批：列表展示审批状态与审批单号，可提交审核 / 查看审批，支持多选批量提交审核；
 * 审批流程启用且要求审核时，「激活合同」必须先审批通过，未通过时自动引导到提交审核弹窗。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input,
  Kpi, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { ApprovalWorkflowDrawer } from '../../approval-flow.jsx'
import { useActionGate } from '../../action-visibility.js'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ApprovalLaunchModal, ApprovalStatusBadge, approvalStatusMeta,
  requireBusinessApproval, submitApprovalBatch,
} from './approval-launch.jsx'
import {
  LinesTable, LinesTotal, addDays, defaultDateOf, downloadCsv, labelOptions, newLine,
  recalcOrderLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const APPROVAL_DOC_TYPE = 'sales_contract'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'active', label: '执行中' },
  { key: 'completed', label: '已完成' },
  { key: 'terminated', label: '已终止' },
]

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  active: { label: '执行中', tone: 'success' },
  completed: { label: '已完成', tone: 'accent' },
  terminated: { label: '已终止', tone: 'danger' },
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
  { kind: 'calc', key: 'spec', title: '规格', width: 140, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'number', key: 'qty', title: '数量', width: 92, min: 0, align: 'right' },
  { kind: 'number', key: 'price', title: '单价', width: 104, min: 0, align: 'right' },
  { kind: 'number', key: 'tax_rate', title: '税率%', width: 78, min: 0, align: 'right' },
  { kind: 'calc', key: 'amount', title: '金额', width: 110, align: 'right', render: (line) => money(line.amount) },
  { kind: 'calc', key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (line) => money(line.tax_amount) },
  { kind: 'calc', key: 'total', title: '价税合计', width: 112, align: 'right', render: (line) => <b className="erp-num">{money(line.total)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 210, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 140, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '合同数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '单价', width: 104, align: 'right', render: (row) => money(row.price) },
  { key: 'tax_rate', title: '税率%', width: 76, align: 'right', render: (row) => qty(row.tax_rate) },
  { key: 'amount', title: '金额', width: 108, align: 'right', render: (row) => money(row.amount) },
  { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  { key: 'ordered_qty', title: '已下单数量', width: 104, align: 'right', render: (row) => qty(row.ordered_qty) },
  { key: 'remaining_qty', title: '未执行数量', width: 104, align: 'right', render: (row) => <b className="erp-num">{qty(Number(row.qty) - Number(row.ordered_qty || 0))}</b> },
]

const ORDER_COLUMNS = [
  { key: 'number', title: '订单编号', width: 150, render: (row) => <span className="erp-strong">{row.number}</span> },
  { key: 'date', title: '订单日期', width: 100, render: (row) => date(row.date) },
  { key: 'salesman', title: '业务员', width: 88, render: (row) => row.salesman || '—' },
  { key: 'status', title: '状态', width: 86, render: (row) => <StatusTag status={row.status} /> },
  { key: 'total', title: '价税合计', width: 120, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
]

function emptyForm(period) {
  const day = defaultDateOf(period)
  return {
    id: 0,
    date: day,
    customer_id: '',
    owner: '',
    start_date: day,
    end_date: addDays(day, 364),
    terms: '',
    remark: '',
    lines: [newLine({ price: '', tax_rate: '13' })],
  }
}

export default function SalesContractsPage() {
  const { toast, confirm, navigate, currentPeriod, currentUser, refreshBootstrap } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const lookups = useLookups({ customers: true, materials: true, employees: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/sales/contracts', { q: search, customerId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => ((row.code ? row.code + ' ' : '') + (row.short_name || row.name))), [lookups.customers])
  const employeeOptions = useMemo(() => lookups.employees.map((row) => ({ value: row.name, label: row.name + (row.position ? ' · ' + row.position : '') })), [lookups.employees])

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('sales-contracts', setDetailId)
  const [terminateRow, setTerminateRow] = useState(null)
  const [terminateReason, setTerminateReason] = useState('')
  const [terminateError, setTerminateError] = useState('')
  const [approvalRow, setApprovalRow] = useState(null)
  // 就地审批目标：只记单据类型与主键，抽屉自己按 /approvals/latest 查申请
  const [approvalTarget, setApprovalTarget] = useState(null)
  const detailQuery = useQuery('/sales/contracts/' + detailId, {}, { enabled: detailId > 0 })

  // 审批流程与每张合同最新审批申请：流程决定「激活合同」是否要审批通过，最新申请给出审批单号
  const flowsQuery = useQuery('/approval-flows')
  const contractFlow = useMemo(() => {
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
  const activateRequiresApproval = Boolean(contractFlow && contractFlow.enabled && contractFlow.require_approval)
  // 审批流程要求审核时，激活合同必须先审批通过；待审批一律视为未通过
  const approvalAllowed = (row) => !activateRequiresApproval || String((row && row.approval_status) || 'none') === 'approved'
  const hasApprovalRecord = (row) => Boolean(row) && (Boolean(latestOf(row)) || String(row.approval_status || 'none') !== 'none')
  const canLaunch = (row) => allow({ statuses: ['draft'], approval: 'launchable' }, row)
  const canEditDraft = (row) => allow({ statuses: ['draft'], approval: 'not_pending' }, row)
  const canDeleteDraft = (row) => allow({ statuses: ['draft'], approval: 'not_pending' }, row)
  const canActivate = (row) => allow({ statuses: ['draft'], approval: 'not_pending', when: (item) => approvalAllowed(item) }, row)
  const canComplete = (row) => allow({ statuses: ['active'] }, row)
  const canTerminate = (row) => allow({ statuses: ['active', 'completed'] }, row)
  const canCreate = canWrite && !guard.currentClosed
  const reloadApprovals = () => { latestQuery.reload() }
  /** 就地打开当前合同的审批流抽屉，不再跳审批中心总列表。 */
  const openApprovalFor = (row) => {
    if (!row) return
    setApprovalTarget({ docType: APPROVAL_DOC_TYPE, docId: Number(row.id) || 0, number: row.number || '' })
  }
  /** 审批结论会回写合同审批状态，操作后刷新列表、详情、审批进度与顶栏待办角标。 */
  const onApprovalChanged = () => { listQuery.reload(); reloadDetail(); reloadApprovals(); refreshBootstrap() }
  // 审批闸门：流程未启用 / 不需要审核时保持旧行为；要求审核时 approval_status 必须已通过
  const allowBusinessAction = (row, actionLabel) => requireBusinessApproval({
    flow: contractFlow,
    row,
    docType: APPROVAL_DOC_TYPE,
    actionLabel,
    toast,
    onLaunch: () => setApprovalRow(row),
    onView: () => openApprovalFor(row),
  })

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }
  const reloadDetail = () => { if (detailId > 0) detailQuery.reload() }

  const openCreate = () => {
    setForm(emptyForm(currentPeriod))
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
      customer_id: String(row.customer_id || ''),
      owner: row.owner || '',
      start_date: row.start_date || row.date || '',
      end_date: row.end_date || '',
      terms: row.terms || '',
      remark: row.remark || '',
      lines: recalcOrderLines((lines || []).map((line) => newLine({
        material_id: String(line.material_id),
        qty: line.qty,
        price: line.price,
        tax_rate: line.tax_rate,
        remark: line.remark || '',
      }))),
    })
    setDetailId(0)
    setFormError('')
    setFormOpen(true)
  }

  const openEditRow = async (row) => {
    try {
      const detail = await api.get('/sales/contracts/' + row.id)
      openEdit(detail.row || row, Array.isArray(detail.lines) ? detail.lines : [])
    } catch (error) {
      toast(error && error.message ? error.message : '读取销售合同失败', 'danger')
    }
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')
  const editing = Boolean(form && form.id)

  const save = async () => {
    if (!form.customer_id) { setFormError('请选择客户。'); return }
    if (!form.date) { setFormError('请选择合同日期。'); return }
    if (!form.start_date || !form.end_date) { setFormError('请填写合同开始与结束日期。'); return }
    if (form.end_date < form.start_date) { setFormError('合同结束日期不能早于开始日期。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('明细数量必须大于零。'); return }
    if (validLines.some((line) => Number(line.price) < 0)) { setFormError('明细单价不能为负数。'); return }
    if (validLines.some((line) => Number(line.tax_rate) < 0 || Number(line.tax_rate) > 100)) { setFormError('明细税率应在 0 到 100 之间。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        customer_id: Number(form.customer_id),
        owner: form.owner || undefined,
        start_date: form.start_date,
        end_date: form.end_date,
        terms: form.terms || undefined,
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          tax_rate: Number(line.tax_rate) || 0,
          remark: line.remark || undefined,
        })),
      }
      const result = editing
        ? await api.put('/sales/contracts/' + form.id, payload)
        : await api.post('/sales/contracts', payload)
      const number = result && result.row ? result.row.number : ''
      toast((editing ? '销售合同已保存' : '销售合同已创建') + (number ? '：' + number : ''), 'success')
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

  const runActivate = async (row) => {
    if (!allowBusinessAction(row, '激活合同')) return
    const ok = await confirm({
      title: '激活销售合同',
      description: '激活后合同进入执行中，不能再修改明细；销售订单可关联本合同并按合同数量限制累计下单。',
      confirmText: '激活合同',
    })
    if (!ok) return
    try {
      await api.post('/sales/contracts/' + row.id + '/activate')
      toast('销售合同已激活', 'success')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      toast(error && error.message ? error.message : '激活失败', 'danger')
    }
  }

  const runComplete = async (row) => {
    const ok = await confirm({
      title: '标记合同完成',
      description: '标记完成后合同结束履约，不再允许新订单关联；已下单金额与订单仍保留可追溯。',
      confirmText: '标记完成',
    })
    if (!ok) return
    try {
      await api.post('/sales/contracts/' + row.id + '/complete')
      toast('销售合同已完成', 'success')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      toast(error && error.message ? error.message : '操作失败', 'danger')
    }
  }

  const openTerminate = (row) => {
    setTerminateRow(row)
    setTerminateReason('')
    setTerminateError('')
  }

  const closeTerminate = () => {
    if (busy) return
    setTerminateRow(null)
    setTerminateReason('')
    setTerminateError('')
  }

  const submitTerminate = async () => {
    if (!terminateRow) return
    const reason = terminateReason.trim()
    if (!reason) { setTerminateError('终止合同必须填写终止理由。'); return }
    setBusy(true)
    setTerminateError('')
    try {
      await api.post('/sales/contracts/' + terminateRow.id + '/terminate', { reason })
      toast('销售合同已终止', 'success')
      setTerminateRow(null)
      setTerminateReason('')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      setTerminateError(error && error.message ? error.message : '终止失败')
    } finally {
      setBusy(false)
    }
  }

  const removeContract = async (row) => {
    const ok = await confirm({
      title: '删除销售合同',
      description: '确定删除草稿合同 ' + row.number + ' 吗？删除后不可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/sales/contracts/' + row.id)
      toast('销售合同已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的销售合同', 'warning'); return }
    downloadCsv('销售合同-' + defaultDateOf(currentPeriod) + '.csv',
      ['合同编号', '合同日期', '期间', '客户编码', '客户', '负责人', '开始日期', '结束日期', '不含税金额', '税额', '价税合计', '已下单金额', '状态', '审批状态', '审批单号', '合同条款', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.customer_code || '', row.customer_name || '', row.owner || '',
        row.start_date || '', row.end_date || '', row.amount, row.tax_amount, row.total, row.order_amount,
        statusMeta(row.status).label, approvalStatusMeta(row.approval_status).label,
        (latestOf(row) || {}).number || '', row.terms || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张销售合同', 'success')
  }

  const actionItems = (row) => {
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    // 未提交审核 / 已驳回 / 已撤销可再次提交审核
    if (canLaunch(row)) {
      items.push({ key: 'approval-launch', label: '提交审核', onClick: () => setApprovalRow(row) })
    }
    // 「查看审批」是只读动作，存在审批记录即可查看
    if (hasApprovalRecord(row)) {
      items.push({ key: 'approval-view', label: '查看审批', onClick: () => openApprovalFor(row) })
    }
    if (canEditDraft(row)) {
      items.push({ key: 'edit', label: '编辑草稿', onClick: () => openEditRow(row) })
    }
    if (canActivate(row)) {
      items.push({ key: 'activate', label: '激活合同', onClick: () => runActivate(row) })
    }
    if (canDeleteDraft(row)) {
      items.push({ key: 'delete', label: '删除草稿', danger: true, onClick: () => removeContract(row) })
    }
    if (canComplete(row)) {
      items.push({ key: 'complete', label: '标记完成', onClick: () => runComplete(row) })
    }
    if (canTerminate(row)) {
      items.push({ key: 'terminate', label: '终止合同', danger: true, onClick: () => openTerminate(row) })
    }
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
      remark: '销售合同批量提交审核',
    })
    if (!result) return
    if (helpers && typeof helpers.clear === 'function') helpers.clear()
    listQuery.reload()
    reloadDetail()
    reloadApprovals()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const launchers = list.filter((row) => canLaunch(row))
    if (!launchers.length) return []
    return [{ key: 'approval-launch', label: '批量提交审核', onClick: async () => { await runApprovalBatch(launchers, helpers) } }]
  }

  const columns = [
    { key: 'number', title: '合同编号', width: 142, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'customer', title: '客户', width: 160,
      render: (row) => (
        <span title={(row.customer_code ? row.customer_code + ' ' : '') + (row.customer_name || '')}>
          {row.customer_short_name || row.customer_name || '—'}
          {row.customer_code ? <span className="erp-small erp-muted"> · {row.customer_code}</span> : null}
        </span>
      ),
    },
    {
      key: 'validity', title: '有效期', width: 178,
      render: (row) => (row.start_date || row.end_date
        ? <span className="erp-small">{date(row.start_date)} ~ {date(row.end_date)}</span>
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'amount', title: '合同金额 / 已下单', width: 170, align: 'right',
      render: (row) => {
        const ordered = Number(row.order_amount) || 0
        return (
          <span title={'合同金额 ' + money(row.total) + '，已下单 ' + money(ordered)}>
            <b className="erp-num">{money(row.total)}</b>
            <span className="erp-small erp-muted"> · {money(ordered)}</span>
          </span>
        )
      },
    },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusTag status={row.status} /> },
    { key: 'approval_status', title: '审批', width: 76, align: 'center', render: (row) => <ApprovalStatusBadge status={row.approval_status} /> },
    {
      key: 'actions', title: '操作', width: 230, align: 'center',
      render: (row) => <div onClick={(event) => event.stopPropagation()}><RowActions items={actionItems(row)} /></div>,
    },
  ]

  const summaryCount = Number(summary.count) || 0
  const summaryTotal = Number(summary.total) || 0
  const summaryOrdered = Number(summary.order_amount) || 0
  const executionRate = summaryTotal > 0 ? Math.round((summaryOrdered / summaryTotal) * 100) : 0

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailOrders = detail && Array.isArray(detail.orders) ? detail.orders : []
  // 合同仍存在未下单数量时才允许下推销售订单；下推新建订单属于当前期间动作
  const detailHasRemaining = detailLines.some((line) => {
    const remaining = line.remaining_qty !== undefined ? Number(line.remaining_qty) : Number(line.qty) - Number(line.ordered_qty || 0)
    return remaining > 0.004
  })
  const canPushOrder = Boolean(detailRow) && allow({ statuses: ['active'], when: () => detailHasRemaining }, detailRow, { closed: guard.currentClosed })

  return (
    <div>
      <PageHeader
        title="销售合同"
        subtitle="客户合同档案与订单执行视图 · 激活后不可改明细，合同数量约束销售订单累计下单"
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增销售合同">新增合同</Button> : null}
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="合同数" value={listQuery.loading && !listQuery.data ? '—' : qty(summaryCount, 0)} icon="file-text"
          foot={<span>当前客户/关键字/日期筛选</span>} />
        <Kpi label="合同金额" value={listQuery.loading && !listQuery.data ? '—' : money(summaryTotal)} icon="receipt"
          foot={<span>明细价税合计汇总</span>} />
        <Kpi label="已下单金额" value={listQuery.loading && !listQuery.data ? '—' : money(summaryOrdered)} icon="shopping-cart" tone="accent"
          foot={<span>关联销售订单（不含取消）合计</span>} />
        <Kpi label="订单执行率" value={listQuery.loading && !listQuery.data ? '—' : executionRate + '%'} icon="chart-line"
          foot={<span>已下单金额 / 合同金额</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索合同号、客户、负责人或条款" />
            <Select value={customerId} onChange={(event) => changeFilter(setCustomerId)(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="全部客户" size="sm" />
            <span className="erp-toolbar-label">合同日期</span>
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
          emptyTitle="没有匹配的销售合同"
          emptyDescription="调整筛选条件，或新建一张合同作为销售订单的执行依据。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增合同</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={editing ? '编辑销售合同' : '新增销售合同'}
        subtitle="选择客户与负责人，填写合同有效期与条款；明细金额随数量、单价与税率实时联动，保存时服务端重算。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存修改' : '保存草稿'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="合同日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="客户" required>
                <Select value={form.customer_id} onChange={(event) => setForm({ ...form, customer_id: event.target.value })} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" />
              </Field>
              <Field label="负责人" hint="从员工档案选择">
                <Select value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} options={employeeOptions} placeholder="请选择负责人" />
              </Field>
              <Field label="开始日期" required><Input type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} /></Field>
              <Field label="结束日期" required hint="不能早于开始日期"><Input type="date" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="合同摘要" /></Field>
              <Field label="合同条款" span={3}>
                <Textarea rows={2} value={form.terms} onChange={(event) => setForm({ ...form, terms: event.target.value })} placeholder="交付、验收、付款等约定，可选" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>合同明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              addLabel="添加合同明细"
              materialPatch={(material) => ({ price: material.sale_price || '', tax_rate: material.tax_rate === undefined ? '13' : String(material.tax_rate) })}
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
        width="xl"
        title={detailRow ? detailRow.number : '销售合同详情'}
        subtitle={detailRow
          ? (detailRow.customer_code ? detailRow.customer_code + ' · ' : '') + (detailRow.customer_short_name || detailRow.customer_name || '') + ' · ' + statusMeta(detailRow.status).label
          : '正在读取销售合同'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {canLaunch(detailRow) ? (
              <Button icon="send" onClick={() => setApprovalRow(detailRow)}>提交审核</Button>
            ) : null}
            {hasApprovalRecord(detailRow) ? (
              <Button icon="check-circle" onClick={() => openApprovalFor(detailRow)}>查看审批</Button>
            ) : null}
            {canEditDraft(detailRow) ? <Button icon="edit" onClick={() => openEdit(detailRow, detailLines)}>编辑草稿</Button> : null}
            {canDeleteDraft(detailRow) ? <Button icon="trash" variant="outline" onClick={() => removeContract(detailRow)}>删除</Button> : null}
            {canActivate(detailRow) ? <Button icon="check-circle" variant="primary" onClick={() => runActivate(detailRow)}>激活合同</Button> : null}
            {canComplete(detailRow) ? <Button icon="check-circle" variant="primary" onClick={() => runComplete(detailRow)}>标记完成</Button> : null}
            {canTerminate(detailRow) ? <Button icon="x-circle" variant="outline" onClick={() => openTerminate(detailRow)}>终止合同</Button> : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取销售合同…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '合同编号', value: detailRow.number },
              { label: '合同日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '客户', value: (detailRow.customer_short_name || detailRow.customer_name || '—') + (detailRow.customer_code ? '（' + detailRow.customer_code + '）' : '') },
              { label: '负责人', value: detailRow.owner || '—' },
              { label: '有效期', value: date(detailRow.start_date) + ' ~ ' + date(detailRow.end_date) },
              { label: '不含税金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
              { label: '已下单金额', value: money(detailRow.order_amount) },
              { label: '执行率', value: (Number(detailRow.total) > 0 ? Math.round((Number(detailRow.order_amount) / Number(detailRow.total)) * 100) : 0) + '%' },
              { label: '状态', value: <StatusTag status={detailRow.status} /> },
              { label: '审批状态', value: <ApprovalStatusBadge status={detailRow.approval_status} /> },
              {
                label: '审批单号',
                value: latestOf(detailRow)
                  ? latestOf(detailRow).number + '（' + (latestOf(detailRow).status_label || '') + '）'
                  : '—',
              },
              { label: '合同条款', value: detailRow.terms || '—' },
              { label: '备注', value: detailRow.remark || '—' },
              ...(detailRow.status === 'terminated' ? [{ label: '终止理由', value: detailRow.terminated_reason || '—' }] : []),
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>合同明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} emptyTitle="合同没有明细" emptyDescription="补充明细后才能激活合同。" />
            <div className="erp-divider" />
            <div className="erp-row" style={{ marginBottom: 6 }}>
              <div className="erp-small erp-strong">关联销售订单（{detailOrders.length} 张）</div>
              <span className="erp-tool-spacer" />
              {canPushOrder ? (
                <Button size="xs" icon="arrow-right" title="到销售订单页面新建订单并选择本合同，保存后回写已下单金额" onClick={() => { setDetailId(0); navigate('sales-orders') }}>下推销售订单</Button>
              ) : null}
            </div>
            <DataTable dense rows={detailOrders} rowKey="id" loading={false} columns={ORDER_COLUMNS}
              emptyTitle="还没有关联销售订单"
              emptyDescription={canPushOrder ? '点「下推销售订单」到销售订单页面新建订单并选择本合同，保存后订单即回挂此处。' : '当前合同没有可下推的未执行数量，或合同不在执行中。'} />
          </>
        ) : <ErrorBlock error="未返回销售合同数据" />}
      </Drawer>

      <ApprovalLaunchModal
        open={Boolean(approvalRow)}
        docType={APPROVAL_DOC_TYPE}
        doc={approvalRow}
        onClose={() => setApprovalRow(null)}
        onCreated={() => { listQuery.reload(); reloadDetail(); reloadApprovals() }}
      />

      <ApprovalWorkflowDrawer
        open={Boolean(approvalTarget)}
        docType={APPROVAL_DOC_TYPE}
        docId={approvalTarget ? approvalTarget.docId : 0}
        docLabel="销售合同"
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />

      <Modal
        open={Boolean(terminateRow)}
        size="sm"
        title="终止销售合同"
        onClose={closeTerminate}
        footer={(
          <>
            <Button variant="ghost" onClick={closeTerminate} disabled={busy}>取消</Button>
            <Button variant="danger" onClick={submitTerminate} busy={busy}>确认终止</Button>
          </>
        )}
      >
        {terminateRow ? (
          <>
            {terminateError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{terminateError}</div> : null}
            <DescriptionList items={[
              { label: '合同编号', value: terminateRow.number },
              { label: '客户', value: terminateRow.customer_short_name || terminateRow.customer_name || '—' },
              { label: '已下单金额', value: money(terminateRow.order_amount) },
              { label: '当前状态', value: statusMeta(terminateRow.status).label },
            ]} />
            <div className="erp-divider" />
            <Field label="终止理由" required hint="理由会随合同留档，可在详情中查看">
              <Textarea rows={3} value={terminateReason} onChange={(event) => setTerminateReason(event.target.value)} placeholder="如：客户取消订单、合同到期未续签、履约争议终止" />
            </Field>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
