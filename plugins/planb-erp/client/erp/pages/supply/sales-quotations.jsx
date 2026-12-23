/**
 * 销售报价单：状态页签、客户与日期筛选、报价明细编辑、确认 / 删除与下推销售订单草稿。
 *
 * 列表与详情由 /sales/quotations 驱动，金额汇总取服务端 summary；明细金额在前端即时
 * 预览，保存时仍由服务端按数量、单价与税率重算。宿主报价表结构没有单独的有效期字段，
 * 页面按「报价日期 + 30 天」推算展示并在表单中标注，避免与宿主契约出现静默偏差。
 * 报价单纳入统一审批：列表展示审批状态与审批单号来源，可提交审核 / 查看审批，支持多选批量
 * 提交审核；审批流程启用且要求审核时，「确认报价」必须先审批通过，未通过时自动引导到提交审核弹窗。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import { useFocusDetail } from '../../focus.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Toolbar,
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

const VALID_DAYS = 30
const APPROVAL_DOC_TYPE = 'sales_quotation'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'confirmed', label: '已确认' },
  { key: 'converted', label: '已下推' },
  { key: 'cancelled', label: '已作废' },
]

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  confirmed: { label: '已确认', tone: 'accent' },
  converted: { label: '已下推', tone: 'success' },
  cancelled: { label: '已作废', tone: 'danger' },
}

function statusMeta(status) {
  return STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function StatusTag(props) {
  const meta = statusMeta(props && props.status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

/** 有效期兜底：宿主报价表未存储有效期，按报价日期 + 30 天推算；未来增加字段时优先取宿主值。 */
function validUntilOf(row) {
  if (!row) return ''
  const explicit = row.valid_until || row.valid_to
  if (explicit) return String(explicit)
  return row.date ? addDays(row.date, VALID_DAYS) : ''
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

function emptyForm(period, warehouses) {
  return {
    id: 0,
    date: defaultDateOf(period),
    customer_id: '',
    salesman: '',
    warehouse_id: warehouses.length ? String(warehouses[0].id) : '',
    remark: '',
    lines: [newLine({ price: '', tax_rate: '13' })],
  }
}

export default function SalesQuotationsPage() {
  const { toast, confirm, currentUser, refreshBootstrap } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const lookups = useLookups({ customers: true, materials: true, warehouses: true, employees: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/sales/quotations', { q: search, customerId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('sales-quotations', setDetailId)
  const [approvalRow, setApprovalRow] = useState(null)
  // 就地审批目标：只记单据类型与主键，抽屉自己按 /approvals/latest 查申请
  const [approvalTarget, setApprovalTarget] = useState(null)
  const detailQuery = useQuery('/sales/quotations/' + detailId, {}, { enabled: detailId > 0 })

  // 审批流程与每张报价单最新审批申请：流程决定「确认报价」是否要审批通过，最新申请给出审批单号
  const flowsQuery = useQuery('/approval-flows')
  const quotationFlow = useMemo(() => {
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
  const confirmRequiresApproval = Boolean(quotationFlow && quotationFlow.enabled && quotationFlow.require_approval)
  // 审批流程要求审核时，确认报价与下推销售订单都必须先审批通过；待审批一律视为未通过
  const approvalAllowed = (row) => !confirmRequiresApproval || String((row && row.approval_status) || 'none') === 'approved'
  const hasApprovalRecord = (row) => Boolean(row) && (Boolean(latestOf(row)) || String(row.approval_status || 'none') !== 'none')
  const canLaunch = (row) => allow({ statuses: ['draft'], approval: 'launchable' }, row)
  const canEditDraft = (row) => allow({ statuses: ['draft'], approval: 'not_pending' }, row)
  const canDeleteDraft = (row) => allow({ statuses: ['draft'], approval: 'not_pending' }, row)
  const canCancel = (row) => allow({ statuses: ['draft', 'confirmed'], approval: 'not_pending' }, row)
  const canConfirm = (row) => allow({ statuses: ['draft'], approval: 'not_pending', when: (item) => approvalAllowed(item) }, row)
  // 宿主转单只校验「已确认 + 未转单/未作废 + 期间开放」；确认时已把过审批关，历史已确认报价保留转单能力
  const canConvert = (row) => allow({ statuses: ['confirmed'], approval: 'not_pending' }, row)
  const canCreate = canWrite && !guard.currentClosed
  const reloadApprovals = () => { latestQuery.reload() }
  /** 就地打开当前报价单的审批流抽屉，不再跳审批中心总列表。 */
  const openApprovalFor = (row) => {
    if (!row) return
    setApprovalTarget({ docType: APPROVAL_DOC_TYPE, docId: Number(row.id) || 0, number: row.number || '' })
  }
  /** 审批结论会回写报价单审批状态，操作后刷新列表、详情、审批进度与顶栏待办角标。 */
  const onApprovalChanged = () => { listQuery.reload(); reloadDetail(); reloadApprovals(); refreshBootstrap() }
  // 审批闸门：流程未启用 / 不需要审核时保持旧行为；要求审核时 approval_status 必须已通过
  const allowBusinessAction = (row, actionLabel) => requireBusinessApproval({
    flow: quotationFlow,
    row,
    docType: APPROVAL_DOC_TYPE,
    actionLabel,
    toast,
    onLaunch: () => setApprovalRow(row),
    onView: () => openApprovalFor(row),
  })

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => ((row.code ? row.code + ' ' : '') + (row.short_name || row.name))), [lookups.customers])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const employeeOptions = useMemo(() => lookups.employees.map((row) => ({ value: row.name, label: row.name + (row.position ? ' · ' + row.position : '') })), [lookups.employees])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const reloadDetail = () => { if (detailId > 0) detailQuery.reload() }

  const openCreate = () => {
    setForm(emptyForm(guard.currentPeriod, lookups.warehouses))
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
      salesman: row.salesman || '',
      warehouse_id: row.warehouse_id ? String(row.warehouse_id) : '',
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
      const detail = await api.get('/sales/quotations/' + row.id)
      openEdit(detail.row || row, Array.isArray(detail.lines) ? detail.lines : [])
    } catch (error) {
      toast(error && error.message ? error.message : '读取报价单失败', 'danger')
    }
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')
  const formValidUntil = form && form.date ? addDays(form.date, VALID_DAYS) : ''

  const changeCustomer = (value) => {
    const customer = lookups.customers.find((row) => String(row.id) === String(value))
    setForm({
      ...form,
      customer_id: value,
      salesman: (customer && customer.salesman) ? customer.salesman : form.salesman,
    })
  }

  const save = async () => {
    if (!form.customer_id) { setFormError('请选择客户。'); return }
    if (!form.date) { setFormError('请选择报价日期。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('明细数量必须大于零。'); return }
    if (validLines.some((line) => Number(line.price) < 0 || Number(line.tax_rate) < 0)) { setFormError('明细单价与税率不能为负数。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        customer_id: Number(form.customer_id),
        salesman: form.salesman || undefined,
        warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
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
        ? await api.put('/sales/quotations/' + form.id, payload)
        : await api.post('/sales/quotations', payload)
      const number = result && result.row ? result.row.number : ''
      toast((form.id ? '销售报价单已保存' : '销售报价单已创建') + (number ? '：' + number : ''), 'success')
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

  const confirmQuotation = async (row) => {
    if (!allowBusinessAction(row, '确认报价')) return
    const ok = await confirm({
      title: '确认销售报价单',
      description: '确认后报价单不能再修改明细，可按需下推成销售订单草稿。',
      confirmText: '确认报价',
    })
    if (!ok) return
    try {
      await api.post('/sales/quotations/' + row.id + '/confirm')
      toast('销售报价单已确认', 'success')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      toast(error && error.message ? error.message : '确认失败', 'danger')
    }
  }

  // 作废：草稿与已确认报价均可作废，已转销售订单的报价单不能作废（与宿主状态机一致）
  const cancelQuotation = async (row) => {
    const ok = await confirm({
      title: '作废销售报价单',
      description: '确认作废报价单 ' + row.number + ' 吗？作废后不能再确认或下推销售订单，历史记录保留。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/sales/quotations/' + row.id + '/cancel')
      toast('销售报价单已作废', 'success')
      listQuery.reload()
      reloadDetail()
    } catch (error) {
      toast(error && error.message ? error.message : '作废失败', 'danger')
    }
  }

  const removeQuotation = async (row) => {
    const ok = await confirm({
      title: '删除销售报价单',
      description: '确定删除草稿报价单 ' + row.number + ' 吗？删除后不可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/sales/quotations/' + row.id)
      toast('销售报价单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
    }
  }

  const convertQuotation = async (row) => {
    const ok = await confirm({
      title: '下推销售订单草稿',
      description: '将报价单 ' + row.number + ' 下推生成销售订单草稿，订单号由宿主生成；同一报价单只能下推一次。',
      confirmText: '下推销售订单',
    })
    if (!ok) return
    try {
      const result = await api.post('/sales/quotations/' + row.id + '/convert')
      const orderNumber = (result && result.order_number) || (result && result.row ? result.row.order_number : '')
      toast('已生成销售订单草稿' + (orderNumber ? '：' + orderNumber : ''), 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '下推失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的销售报价单', 'warning'); return }
    downloadCsv('销售报价单-' + defaultDateOf(guard.currentPeriod) + '.csv',
      ['报价编号', '报价日期', '期间', '客户编码', '客户', '业务员', '有效期至', '不含税金额', '税额', '价税合计', '状态', '审批状态', '审批单号', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.customer_code || '', row.customer_name || '', row.salesman || '',
        validUntilOf(row), row.amount, row.tax_amount, row.total, statusMeta(row.status).label,
        approvalStatusMeta(row.approval_status).label, (latestOf(row) || {}).number || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张销售报价单', 'success')
  }

  const columns = [
    { key: 'number', title: '报价编号', width: 142, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '报价日期', width: 96, render: (row) => date(row.date) },
    {
      key: 'customer', title: '客户', width: 190,
      render: (row) => (
        <span title={(row.customer_code ? row.customer_code + ' ' : '') + (row.customer_name || '')}>
          {row.customer_short_name || row.customer_name || '—'}
          {row.customer_code ? <span className="erp-small erp-muted"> · {row.customer_code}</span> : null}
        </span>
      ),
    },
    { key: 'total', title: '价税合计', width: 128, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    {
      key: 'valid_until', title: '有效期至', width: 100,
      render: (row) => (
        <span title={'宿主报价表未单独存储有效期，按报价日期 + ' + VALID_DAYS + ' 天推算'}>{date(validUntilOf(row))}</span>
      ),
    },
    { key: 'status', title: '状态', width: 80, render: (row) => <StatusTag status={row.status} /> },
    { key: 'approval_status', title: '审批', width: 76, align: 'center', render: (row) => <ApprovalStatusBadge status={row.approval_status} /> },
    {
      key: 'actions', title: '操作', width: 236, align: 'center',
      render: (row) => {
        const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
        // 未提交审核 / 已驳回 / 已撤销可再次提交审核
        if (canLaunch(row)) {
          items.push({ key: 'approval-launch', icon: 'send', label: '提交审核', onClick: () => setApprovalRow(row) })
        }
        // 「查看审批」是只读动作，存在审批记录即可查看
        if (hasApprovalRecord(row)) {
          items.push({ key: 'approval-view', icon: 'check-circle', label: '查看审批', shortLabel: '审批', onClick: () => openApprovalFor(row) })
        }
        if (canEditDraft(row)) {
          items.push({ key: 'edit', label: '编辑草稿', onClick: () => openEditRow(row) })
        }
        if (canConfirm(row)) {
          items.push({ key: 'confirm', label: '确认报价', onClick: () => confirmQuotation(row) })
        }
        if (canCancel(row)) {
          items.push({ key: 'cancel', label: '作废报价', danger: true, onClick: () => cancelQuotation(row) })
        }
        if (canDeleteDraft(row)) {
          items.push({ key: 'delete', label: '删除草稿', danger: true, onClick: () => removeQuotation(row) })
        }
        if (canConvert(row)) {
          items.push({ key: 'convert', label: '下推销售订单', shortLabel: '下推', onClick: () => convertQuotation(row) })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const batchAction = async (action, rowsToRun, label) => {
    const ok = await confirm({
      title: '批量' + label + '销售报价单',
      description: '将对选中的 ' + rowsToRun.length + ' 张销售报价单执行「' + label + '」，是否继续？',
      confirmText: '批量' + label,
      danger: action === 'delete',
    })
    if (!ok) return
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/sales/quotations/' + row.id)
        else await api.post('/sales/quotations/' + row.id + '/' + action)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error && error.message ? error.message : '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
  }

  /** 批量提交审核：对可提交审核的选中行逐张创建审批申请，汇总成功 / 失败并逐条提示失败原因。 */
  const runApprovalBatch = async (rowsToRun, helpers) => {
    const result = await submitApprovalBatch({
      docType: APPROVAL_DOC_TYPE,
      docs: rowsToRun,
      confirm,
      toast,
      applicant: (currentUser && (currentUser.display_name || currentUser.username)) || '',
      remark: '销售报价单批量提交审核',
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
    const confirmable = list.filter((row) => canConfirm(row))
    const deletable = list.filter((row) => canDeleteDraft(row))
    const items = []
    if (launchers.length) items.push({ key: 'approval-launch', label: '批量提交审核', onClick: async () => { await runApprovalBatch(launchers, helpers) } })
    if (confirmable.length) items.push({ key: 'confirm', label: '批量确认 (' + confirmable.length + ')', onClick: async () => { await batchAction('confirm', confirmable, '确认'); helpers.clear() } })
    if (deletable.length) items.push({ key: 'delete', label: '批量删除 (' + deletable.length + ')', danger: true, onClick: async () => { await batchAction('delete', deletable, '删除'); helpers.clear() } })
    return items
  }

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []

  return (
    <div>
      <PageHeader
        title="销售报价"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(guard.currentPeriod) + ' · 客户选型报价与下推销售订单来源'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增销售报价单">新增报价单</Button> : null}
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="报价单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="file-text" foot={<span>筛选范围内的报价单</span>} />
        <Kpi label="报价金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="receipt" foot={<span>明细不含税金额合计</span>} />
        <Kpi label="价税合计" value={listQuery.loading && !listQuery.data ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>含税报价总额</span>} />
        <Kpi label="平均单额" value={summary.count ? money(Number(summary.total || 0) / Number(summary.count)) : '—'} icon="calculator" foot={<span>按报价单数平均</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、客户、业务员或备注" />
            <Select value={customerId} onChange={(event) => changeFilter(setCustomerId)(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="全部客户" size="sm" />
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
          emptyTitle="没有匹配的销售报价单"
          emptyDescription="调整筛选条件，或新建一张报价单作为客户选型与下推销售订单的依据。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增报价单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑销售报价单' : '新增销售报价单'}
        subtitle="选择客户与业务员，明细金额随数量、单价与税率实时联动；单价留空时保存后由宿主按价格政策带出。"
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
              <Field label="报价日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="客户" required>
                <Select value={form.customer_id} onChange={(event) => changeCustomer(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" />
              </Field>
              <Field label="业务员" hint="默认带出客户档案业务员">
                <Select value={form.salesman} onChange={(event) => setForm({ ...form, salesman: event.target.value })} options={employeeOptions} placeholder="请选择业务员" />
              </Field>
              <Field label="发货仓库">
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="有效期至" hint={'宿主报价表未单独存储有效期，按报价日期 + ' + VALID_DAYS + ' 天推算展示'}>
                <Input type="date" value={formValidUntil} disabled ariaLabel="有效期至（推算）" />
              </Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="报价说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>报价明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              addLabel="添加报价明细"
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
        width="wide"
        title={detailRow ? detailRow.number : '销售报价单详情'}
        subtitle={detailRow
          ? (detailRow.customer_code ? detailRow.customer_code + ' · ' : '') + (detailRow.customer_short_name || detailRow.customer_name || '') + ' · ' + statusMeta(detailRow.status).label
          : '正在读取报价单'}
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
            {canDeleteDraft(detailRow) ? <Button icon="trash" variant="outline" onClick={() => removeQuotation(detailRow)}>删除</Button> : null}
            {canCancel(detailRow) ? <Button icon="x-circle" variant="outline" onClick={() => cancelQuotation(detailRow)}>作废报价</Button> : null}
            {canConfirm(detailRow) ? <Button icon="check-circle" variant="primary" onClick={() => confirmQuotation(detailRow)}>确认报价</Button> : null}
            {canConvert(detailRow) ? <Button icon="shopping-cart" variant="primary" onClick={() => convertQuotation(detailRow)}>下推销售订单…</Button> : null}
            {detailRow.status === 'converted' ? (
              <span className="erp-small erp-muted" style={{ marginLeft: 'auto' }}>已生成销售订单：{detailRow.order_number || '—'}</span>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取报价单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '报价编号', value: detailRow.number },
              { label: '报价日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '客户', value: (detailRow.customer_short_name || detailRow.customer_name || '—') + (detailRow.customer_code ? '（' + detailRow.customer_code + '）' : '') },
              { label: '业务员', value: detailRow.salesman || '—' },
              { label: '发货仓库', value: detailRow.warehouse_name || '—' },
              { label: '报价金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
              { label: '有效期至', value: date(validUntilOf(detailRow)) + '（推算）' },
              { label: '状态', value: <StatusTag status={detailRow.status} /> },
              { label: '审批状态', value: <ApprovalStatusBadge status={detailRow.approval_status} /> },
              {
                label: '审批单号',
                value: latestOf(detailRow)
                  ? latestOf(detailRow).number + '（' + (latestOf(detailRow).status_label || '') + '）'
                  : '—',
              },
              { label: '关联销售订单', value: detailRow.order_number || '—' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>报价明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
          </>
        ) : <ErrorBlock error="未返回报价单数据" />}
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
        docLabel="销售报价单"
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />
    </div>
  )
}
