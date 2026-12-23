/**
 * 采购订单：状态页签、供应商与到货日期筛选、采购明细编辑与确认 / 关闭 / 删除。
 *
 * 金额汇总取 /purchase/orders 的 summary；明细单价默认带出物料参考进价，
 * 保存时服务端重新核算金额与税额。已结账期间与已确认订单的写操作按钮禁用。
 * 列表固定展示审批状态，行操作可提交审核，查看审批改为在本页受控抽屉里就地处理，
 * 审批结论由宿主回写 approval_status（提交审核弹窗见 approval-launch.jsx）。
 * 新建与编辑草稿可从采购申请单引入明细（/doc-policies/upstream），表单记录 requisition_id，
 * 保存后宿主把申请单置为已转单；页面按 /doc-policies 的 purchase_order 模式提示来源管控要求。
 * 批量下推只面向已确认且期间未结账的选中订单，逐张调用 /flow/orders/purchase/:id/push，
 * 汇总成功 / 失败并逐条提示宿主返回的中文原因；联查抽屉里点击下游单据则切到对应
 * 列表页并写入一次性详情定位（见 focus.js）。
 */
import React, { useMemo, useState } from 'react'
import { setEntityFocus, useFocusDetail } from '../../focus.js'
import { useActionGate } from '../../action-visibility.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionColumns, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  Modal, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentFlowDrawer } from '../../doc-flow.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { DocumentPicker } from '../../document-picker.jsx'
import { ApprovalInlinePanel, ApprovalWorkflowDrawer } from '../../approval-flow.jsx'
import {
  ApprovalLaunchModal, ApprovalStatusBadge, approvalStatusMeta, canLaunchApproval, submitApprovalBatch,
} from './approval-launch.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  newLine, recalcOrderLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'confirmed', label: '已确认' },
  { key: 'closed', label: '已关闭' },
]

/** 批量下推目标：取值与宿主 /flow/orders/purchase/:id/push 的 step 对齐。 */
const PUSH_TARGET_OPTIONS = [
  { value: 'inbound', label: '生成采购入库单', hint: '按未入库数量生成采购入库草稿。' },
  { value: 'invoice', label: '生成采购发票', hint: '按未开票数量生成采购发票草稿。' },
  { value: 'payment', label: '登记付款单', hint: '按未核销应付单生成付款草稿。' },
]

const LINE_COLUMNS = [
  { kind: 'material', title: '物料', width: 210 },
  { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
  { kind: 'calc', key: 'spec', title: '规格', width: 150, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'number', key: 'qty', title: '数量', width: 92, min: 0 },
  { kind: 'number', key: 'price', title: '进价', width: 104, min: 0 },
  { kind: 'number', key: 'tax_rate', title: '税率%', width: 78, min: 0 },
  { kind: 'calc', key: 'amount', title: '金额', width: 110, align: 'right', render: (line) => money(line.amount) },
  { kind: 'calc', key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (line) => money(line.tax_amount) },
  { kind: 'calc', key: 'total', title: '价税合计', width: 112, align: 'right', render: (line) => <b className="erp-num">{money(line.total)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 92, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '进价', width: 104, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 110, align: 'right', render: (row) => money(row.amount) },
  { key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (row) => money(row.tax_amount) },
  { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  { key: 'received_qty', title: '已入库', width: 80, align: 'right', render: (row) => qty(row.received_qty) },
  { key: 'remaining_in_qty', title: '未入库', width: 80, align: 'right', render: (row) => qty(Math.max(0, Number(row.qty) - Number(row.received_qty))) },
  { key: 'invoiced_qty', title: '已开票', width: 80, align: 'right', render: (row) => qty(row.invoiced_qty) },
  { key: 'remaining_inv_qty', title: '未开票', width: 80, align: 'right', render: (row) => qty(Math.max(0, Number(row.qty) - Number(row.invoiced_qty))) },
]

/** 引入采购申请选单列：只展示挑选申请单需要的摘要，明细在选中后带入采购订单。 */
const REQUISITION_PICKER_COLUMNS = [
  { key: 'number', title: '申请单号', width: 132, render: (row) => <span className="erp-strong">{row.number || '—'}</span> },
  { key: 'date', title: '日期', width: 92, render: (row) => date(row.date) },
  { key: 'applicant', title: '申请人', width: 88, render: (row) => row.applicant || '—' },
  { key: 'department_name', title: '部门', width: 110, render: (row) => row.department_name || '—' },
  {
    key: 'amount', title: '金额', width: 112, align: 'right',
    render: (row) => money(row.total === undefined || row.total === null ? row.amount : row.total),
  },
  {
    key: 'lines', title: '明细行数', width: 84, align: 'center',
    render: (row) => (Array.isArray(row.lines) ? row.lines.length : 0) + ' 行',
  },
]

function emptyForm(period, warehouses) {
  return {
    id: 0, date: defaultDateOf(period), supplier_id: '', buyer: '', warehouse_id: warehouses.length ? String(warehouses[0].id) : '',
    arrival_date: '', remark: '', requisition_id: 0, sourceInfo: null,
    lines: [newLine({ price: '', tax_rate: '13' })],
  }
}

export default function PurchaseOrdersPage() {
  const { currentPeriod, toast, confirm, refreshBootstrap, navigate, currentUser } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) })
  const lookups = useLookups({ suppliers: true, materials: true, warehouses: true, employees: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [supplierId, setSupplierId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/purchase/orders', { q: search, supplierId, status: statusTab, from, to, page, pageSize })
  // 宿主确认订单前会校验审批门槛：流程启用且要求审核时，只有审批通过的订单才能确认
  const flowQuery = useQuery('/approval-flows/purchase_order')
  const orderApprovalFlow = flowQuery.data && flowQuery.data.flow ? flowQuery.data.flow : null
  const confirmRequiresApproval = Boolean(orderApprovalFlow && orderApprovalFlow.enabled && orderApprovalFlow.require_approval)
  const confirmBlockedByApproval = (row) => confirmRequiresApproval && String((row && row.approval_status) || 'none') !== 'approved'
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('purchase-orders', setDetailId)
  const [flowId, setFlowId] = useState(0)
  const [printId, setPrintId] = useState(0)
  const [approvalRow, setApprovalRow] = useState(null)
  const [batchPush, setBatchPush] = useState(null)
  const detailQuery = useQuery('/purchase/orders/' + detailId, {}, { enabled: detailId > 0 })
  // 来源管控策略：页面只读取当前账套的采购订单模式，用于表单提示；保存时仍由宿主校验。
  const policyQuery = useQuery('/doc-policies')
  const [requisitionPickerOpen, setRequisitionPickerOpen] = useState(false)
  const [approvalDocId, setApprovalDocId] = useState(0)
  // 引入采购申请选单：等打开选单时再请求候选，避免每次进页面都占用一次查询。
  const upstreamQuery = useQuery(
    '/doc-policies/upstream',
    { type: 'purchase_order', page: 1, pageSize: 200 },
    { enabled: requisitionPickerOpen },
  )

  const supplierOptions = useMemo(() => labelOptions(lookups.suppliers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.suppliers])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const employeeOptions = useMemo(() => lookups.employees.map((row) => ({ value: row.name, label: row.name + (row.position ? ' · ' + row.position : '') })), [lookups.employees])

  const purchasePolicy = useMemo(() => {
    const types = policyQuery.data && Array.isArray(policyQuery.data.types) ? policyQuery.data.types : []
    return types.find((item) => item.type === 'purchase_order') || null
  }, [policyQuery.data])
  const sourceMode = purchasePolicy ? purchasePolicy.mode : ''
  const requisitionRows = upstreamQuery.data && Array.isArray(upstreamQuery.data.rows) ? upstreamQuery.data.rows : []

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm(emptyForm(currentPeriod, lookups.warehouses))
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
    // 更新草稿保留来源：编辑时把宿主返回的申请单号与 id 一并带回表单，保存时不覆盖来源。
    const sourceId = Number(row.requisition_id) || 0
    setForm({
      id: row.id,
      date: row.date,
      supplier_id: String(row.supplier_id || ''),
      buyer: row.buyer || '',
      warehouse_id: row.warehouse_id ? String(row.warehouse_id) : '',
      arrival_date: row.arrival_date || '',
      remark: row.remark || '',
      requisition_id: sourceId,
      sourceInfo: sourceId ? {
        id: sourceId,
        number: row.requisition_number || '',
        amount: row.requisition_total === undefined || row.requisition_total === null
          ? row.requisition_amount
          : row.requisition_total,
      } : null,
      lines: recalcOrderLines((lines || []).map((line) => newLine({
        material_id: String(line.material_id), qty: line.qty, price: line.price, tax_rate: line.tax_rate,
        remark: line.remark || '',
      }))),
    })
    setDetailId(0)
    setFormError('')
    setFormOpen(true)
  }

  /** 打开引入采购申请选单：从工具栏点入时先准备好新建表单，选单确认后直接落进明细。 */
  const openRequisitionPicker = () => {
    if (guard.currentClosed) {
      toast('当前期间 ' + currentPeriod + ' 已结账，不能新增采购订单', 'warning')
      return
    }
    if (!form || !formOpen) {
      setForm(emptyForm(currentPeriod, lookups.warehouses))
      setFormError('')
      setFormOpen(true)
    }
    setRequisitionPickerOpen(true)
  }

  /** 选入采购申请单：整单带入明细与来源，金额由 recalcOrderLines 重算后展示。 */
  const pickRequisition = (row) => {
    if (!row) return
    const sourceLines = Array.isArray(row.lines) ? row.lines : []
    const nextLines = recalcOrderLines(sourceLines
      .filter((line) => line && Number(line.material_id) > 0)
      .map((line) => newLine({
        material_id: String(line.material_id),
        qty: line.qty === undefined || line.qty === null || line.qty === '' ? '1' : String(line.qty),
        price: line.price === undefined || line.price === null || line.price === '' ? '0' : String(line.price),
        tax_rate: line.tax_rate === undefined || line.tax_rate === null || line.tax_rate === '' ? '13' : String(line.tax_rate),
        remark: line.remark || '',
      })))
    if (!nextLines.length) {
      toast('采购申请单 ' + (row.number || '') + ' 没有可带入的物料明细，请先补全申请单', 'warning')
      return
    }
    const base = form || emptyForm(currentPeriod, lookups.warehouses)
    const editing = Boolean(base.id)
    // 更新草稿时宿主保留原来源，选单只带入明细，避免页面显示与实际关联不一致。
    const nextForm = { ...base, lines: nextLines }
    if (!editing) {
      nextForm.requisition_id = row.id
      nextForm.sourceInfo = {
        id: row.id,
        number: row.number || '',
        amount: row.total === undefined || row.total === null ? row.amount : row.total,
      }
    }
    setForm(nextForm)
    setFormError('')
    setRequisitionPickerOpen(false)
    setFormOpen(true)
    toast(editing
      ? '已带入采购申请单 ' + (row.number || '#' + row.id) + ' 的明细；更新草稿不改变宿主记录的来源'
      : '已引入采购申请单 ' + (row.number || '#' + row.id) + '，请核对供应商、数量与单价',
    editing ? 'warning' : 'success')
  }

  /** 清除来源只影响当前新建表单；更新草稿的来源由宿主保留。 */
  const clearRequisitionSource = () => {
    if (!form) return
    if (form.id) {
      toast('更新草稿时来源由宿主保留，不能解除关联；如需更换来源请删除草稿后重新引入。', 'warning')
      return
    }
    setForm({ ...form, requisition_id: 0, sourceInfo: null })
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const changeSupplier = (value) => {
    const supplier = lookups.suppliers.find((row) => String(row.id) === String(value))
    setForm({ ...form, supplier_id: value, buyer: supplier && supplier.buyer ? supplier.buyer : form.buyer })
  }

  const save = async () => {
    if (!form.supplier_id) { setFormError('请选择供应商。'); return }
    if (!form.date) { setFormError('请选择订单日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能保存采购订单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('明细数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        supplier_id: Number(form.supplier_id),
        buyer: form.buyer || undefined,
        warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
        arrival_date: form.arrival_date || undefined,
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          tax_rate: Number(line.tax_rate) || 0,
          remark: line.remark || undefined,
        })),
      }
      // 引入来源只在新建时提交；更新草稿不传 requisition_id，由宿主保留原来源。
      if (Number(form.requisition_id) > 0 && !form.id) payload.requisition_id = Number(form.requisition_id)
      if (form.id) payload.id = form.id
      const result = await api.post('/purchase/orders', payload)
      toast((form.id ? '采购订单已保存' : '采购订单已创建') + (result && result.row ? '：' + result.row.number : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  /** 审批通过 / 驳回 / 撤销后就地刷新列表、详情与顶栏待审批角标。 */
  const refreshAfterApproval = () => {
    listQuery.reload()
    detailQuery.reload()
    refreshBootstrap()
  }

  const runAction = async (row, action, title, description, confirmText, done) => {
    const ok = await confirm({ title, description, confirmText })
    if (!ok) return
    try {
      await api.post('/purchase/orders/' + row.id + '/' + action)
      toast(done || '操作成功', 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const removeOrder = async (row) => {
    const ok = await confirm({ title: '删除采购订单', description: '确定删除草稿订单 ' + row.number + ' 吗？删除后不可恢复。', confirmText: '删除', danger: true })
    if (!ok) return
    try {
      await api.del('/purchase/orders/' + row.id)
      toast('采购订单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const batchAction = async (action, rowsToRun, label) => {
    const ok = await confirm({
      title: '批量' + label,
      description: '将对选中的 ' + rowsToRun.length + ' 张采购订单执行「' + label + '」，是否继续？',
      confirmText: '批量' + label,
      danger: action === 'delete',
    })
    if (!ok) return
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/purchase/orders/' + row.id)
        else await api.post('/purchase/orders/' + row.id + '/' + action)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    refreshBootstrap()
  }

  /** 批量提交审核：对可提交审核的选中行逐张创建审批申请，汇总成功 / 失败并逐条提示失败原因。 */
  const runApprovalBatch = async (rowsToRun, helpers) => {
    const result = await submitApprovalBatch({
      docType: 'purchase_order',
      docs: rowsToRun,
      confirm,
      toast,
      applicant: (currentUser && (currentUser.display_name || currentUser.username)) || '',
      remark: '采购订单批量提交审核',
    })
    if (!result) return
    if (helpers && typeof helpers.clear === 'function') helpers.clear()
    listQuery.reload()
    detailQuery.reload()
    refreshBootstrap()
  }

  /**
   * 关联单据跳转：先写入一次性详情定位，再切到目标列表页，
   * 目标页面的 useFocusDetail 消费定位后直接打开详情抽屉。
   */
  const openDocument = (doc) => {
    if (!doc || !doc.page) return
    setEntityFocus({ page: doc.page, type: doc.type, id: doc.id, number: doc.number || '' })
    navigate(doc.page)
  }

  /** 批量下推入口：只把已确认且期间未结账的选中订单带进弹窗。 */
  const openBatchPush = (rowsToPush) => {
    if (!rowsToPush.length) {
      toast('选中的订单中没有可下推的已确认订单', 'warning')
      return
    }
    let steps = null
    for (const row of rowsToPush) {
      const available = Array.isArray(row.push_available_steps) ? row.push_available_steps : []
      steps = steps === null ? new Set(available) : new Set(available.filter((step) => steps.has(step)))
    }
    const options = PUSH_TARGET_OPTIONS.filter((item) => !steps || steps.has(item.value))
    if (!options.length) {
      toast('选中的订单当前没有共同可下推的目标', 'warning')
      return
    }
    setBatchPush({ open: true, step: '', rows: rowsToPush, steps: options.map((item) => item.value), running: false, results: null })
  }

  const closeBatchPush = () => {
    if (batchPush && batchPush.running) return
    setBatchPush(null)
  }

  /** 逐张调用现有单张下推接口，汇总成功 / 失败并逐条保留宿主返回的中文原因。 */
  const runBatchPush = async () => {
    if (!batchPush || batchPush.running) return
    const step = batchPush.step
    if (!step) { toast('请选择下推目标', 'warning'); return }
    const rowsToPush = batchPush.rows
    setBatchPush({ ...batchPush, running: true, results: null })
    const results = []
    for (const row of rowsToPush) {
      try {
        const result = await api.post('/flow/orders/purchase/' + row.id + '/push', { step })
        const created = result && Array.isArray(result.created) ? result.created : []
        results.push({
          id: row.id,
          number: row.number,
          ok: true,
          message: created.length ? '已生成 ' + created.map((item) => item.number || '#' + item.id).join('、') : '流程已推进',
        })
      } catch (error) {
        results.push({ id: row.id, number: row.number, ok: false, message: error && error.message ? error.message : '下推失败' })
      }
    }
    setBatchPush((previous) => (previous ? { ...previous, running: false, results } : previous))
    const success = results.filter((item) => item.ok).length
    const failures = results.filter((item) => !item.ok)
    if (success) toast('批量下推完成 ' + success + ' / ' + results.length + ' 张', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0].number + '：' + failures[0].message, 'danger')
    listQuery.reload()
    detailQuery.reload()
    refreshBootstrap()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length || !canWrite) return []
    const launchers = list.filter((row) => allow({ statuses: ['draft'], approval: 'launchable' }, row))
    const drafts = list.filter((row) => allow({ statuses: ['draft'], approval: 'not_pending' }, row))
    const confirmed = list.filter((row) => allow({ statuses: ['confirmed'] }, row))
    const pushable = list.filter((row) => allow({ statuses: ['confirmed'], when: (doc) => Number(doc.push_available_count) > 0 }, row))
    const confirmable = list.filter((row) => allow({ statuses: ['draft'], approval: 'passed', approvalRequired: confirmRequiresApproval }, row))
    const items = []
    if (launchers.length) items.push({ key: 'approval-launch', label: '批量提交审核', onClick: async () => { await runApprovalBatch(launchers, helpers) } })
    if (pushable.length) items.push({ key: 'batch-push', label: '批量下推 (' + pushable.length + ')', onClick: async () => { openBatchPush(pushable) } })
    if (confirmable.length) items.push({ key: 'confirm', label: '批量确认 (' + confirmable.length + ')', onClick: async () => { await batchAction('confirm', confirmable, '确认'); helpers.clear() } })
    if (confirmed.length) items.push({ key: 'close', label: '批量关闭 (' + confirmed.length + ')', onClick: async () => { await batchAction('close', confirmed, '关闭'); helpers.clear() } })
    if (drafts.length) items.push({ key: 'delete', label: '批量删除 (' + drafts.length + ')', danger: true, onClick: async () => { await batchAction('delete', drafts, '删除'); helpers.clear() } })
    return items
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的采购订单', 'warning'); return }
    downloadCsv('采购订单-' + defaultDateOf(currentPeriod) + '.csv',
      ['订单编号', '订单日期', '期间', '供应商编码', '供应商', '采购员', '收货仓库', '不含税金额', '税额', '价税合计', '到货日期', '状态', '审批状态', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.supplier_code || '', row.supplier_name || '', row.buyer || '',
        row.warehouse_name || '', row.amount, row.tax_amount, row.total, row.arrival_date || '', statusLabel(row.status),
        approvalStatusMeta(row.approval_status).label, row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张采购订单', 'success')
  }

  const columns = [
    { key: 'number', title: '订单编号', width: 136, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '订单日期', width: 92, render: (row) => date(row.date) },
    { key: 'supplier', title: '供应商', width: 175, render: (row) => ((row.supplier_short_name || row.supplier_name || '—') + (row.supplier_code ? ' · ' + row.supplier_code : '')) },
    { key: 'total', title: '价税合计', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    { key: 'approval_status', title: '审批', width: 76, align: 'center', render: (row) => <ApprovalStatusBadge status={row.approval_status} /> },
    { key: 'status', title: '状态', width: 78, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 200, align: 'center',
      render: (row) => {
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) },
        ]
        // 下推仅在已确认、未关闭、期间开放、有可下推动作且有写权限时显示；其余只保留只读查看链路
        const pushable = canWrite && allow({ statuses: ['confirmed'], when: (doc) => Number(doc.push_available_count) > 0 }, row)
        if (pushable) {
          items.push({ key: 'flow', icon: 'link', label: '下推', onClick: () => setFlowId(row.id) })
        } else if (row.status === 'confirmed' || row.status === 'closed') {
          items.push({ key: 'flow-view', icon: 'link', label: '查看链路', onClick: () => setFlowId(row.id) })
        }
        if (canWrite && allow({ statuses: ['draft'], approval: 'launchable' }, row)) {
          items.push({ key: 'approval-launch', icon: 'send', label: '提交审核', onClick: () => setApprovalRow(row) })
        }
        if (row.approval_status === 'pending') {
          items.push({ key: 'approval-view', icon: 'check-circle', label: '查看审批', shortLabel: '审批', onClick: () => setApprovalDocId(row.id) })
        }
        if (row.status === 'draft') {
          if (allow({ statuses: ['draft'], approval: 'passed', approvalRequired: confirmRequiresApproval }, row)) {
            items.push({
              key: 'confirm', icon: 'check-circle', label: '确认订单',
              onClick: () => runAction(row, 'confirm', '确认采购订单', '确认后订单可用于入库与开票，且不能再修改明细。', '确认订单', '采购订单已确认'),
            })
          }
          if (allow({ statuses: ['draft'], approval: 'not_pending' }, row)) {
            items.push({ key: 'delete', icon: 'trash', danger: true, label: '删除草稿', onClick: () => removeOrder(row) })
          }
        }
        if (row.status === 'confirmed' && allow({ statuses: ['confirmed'] }, row)) {
          items.push({
            key: 'close', icon: 'lock', label: '关闭订单',
            onClick: () => runAction(row, 'close', '关闭采购订单', '关闭后订单不能再入库或开票，仅用于归档。', '关闭订单', '采购订单已关闭'),
          })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false
  // 来源采购申请：优先展示宿主返回的申请单号，旧账套只有 id 时退回 #id，未引入显示独立创建。
  const detailSourceValue = detailRow
    ? (detailRow.requisition_number
      ? detailRow.requisition_number
      : (Number(detailRow.requisition_id) > 0
        ? '#' + detailRow.requisition_id
        : <span className="erp-dim">独立创建</span>))
    : '—'
  // 父级信息两列：左列基础信息，右列金额与状态，避免单列把明细挤到首屏之外。
  const detailParentLeft = detailRow ? [
    { label: '订单编号', value: detailRow.number },
    { label: '订单日期', value: date(detailRow.date) },
    { label: '会计期间', value: detailRow.period },
    { label: '供应商', value: detailRow.supplier_name || '—' },
    { label: '采购员', value: detailRow.buyer || '—' },
    { label: '收货仓库', value: detailRow.warehouse_name || '—' },
    { label: '到货日期', value: detailRow.arrival_date ? date(detailRow.arrival_date) : '—' },
    { label: '备注', value: detailRow.remark || '—' },
  ] : []
  const detailParentRight = detailRow ? [
    { label: '状态', value: <StatusBadge status={detailRow.status} /> },
    { label: '审批状态', value: <ApprovalStatusBadge status={detailRow.approval_status} /> },
    { label: '不含税金额', value: money(detailRow.amount) },
    { label: '税额', value: money(detailRow.tax_amount) },
    { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
    { label: '来源采购申请', value: detailSourceValue },
  ] : []

  return (
    <div>
      <PageHeader
        title="采购订单"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 采购合同与到货依据'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite && !guard.currentClosed ? (
              <>
                <Button icon="link" onClick={openRequisitionPicker}>引入采购申请</Button>
                <Button icon="plus" variant="primary" onClick={openCreate}>新增采购订单</Button>
              </>
            ) : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="不含税金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="clipboard" foot={<span>筛选范围内的订单金额</span>} />
        <Kpi label="进项税额" value={listQuery.loading && !listQuery.data ? '—' : money(Number(summary.total || 0) - Number(summary.amount || 0))} icon="percent" foot={<span>按明细税率汇总</span>} />
        <Kpi label="价税合计" value={listQuery.loading && !listQuery.data ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>订单含税总额</span>} />
        <Kpi label="订单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="list" foot={<span>平均单额 {summary.count ? money(summary.total / summary.count) : '—'}</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、供应商、采购员或备注" />
            <Select value={supplierId} onChange={(event) => changeFilter(setSupplierId)(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="全部供应商" size="sm" />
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
          emptyTitle="没有匹配的采购订单"
          emptyDescription="调整筛选条件，或新建一张采购订单作为入库与开票依据。"
          emptyAction={!canWrite || guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增采购订单</Button>}
        />
      )}

      <Modal
        open={Boolean(batchPush && batchPush.open)}
        title="批量下推采购订单"
        size="lg"
        onClose={closeBatchPush}
        footer={(
          <>
            <Button variant="ghost" onClick={closeBatchPush} disabled={batchPush && batchPush.running}>关闭</Button>
            {batchPush && batchPush.results ? (
              <Button variant="primary" onClick={closeBatchPush}>完成</Button>
            ) : (
              <Button
                variant="primary"
                icon="corner-up-right"
                busy={batchPush && batchPush.running}
                onClick={runBatchPush}
                disabled={!batchPush || !batchPush.step || batchPush.running}
              >开始下推</Button>
            )}
          </>
        )}
      >
        {batchPush ? (
          <div className="erp-stack">
            <div className="erp-small erp-muted">
              将对选中的 <b>{batchPush.rows.length}</b> 张已确认采购订单逐张调用下推接口；
              已存在未过账草稿或已全部入库 / 开票的订单会按宿主规则在结果里逐条说明，不影响其余订单。
            </div>
            <Field label="下推目标" required>
              <Select
                value={batchPush.step}
                onChange={(event) => setBatchPush({ ...batchPush, step: event.target.value })}
                options={PUSH_TARGET_OPTIONS.filter((item) => !batchPush.steps || batchPush.steps.includes(item.value))}
                placeholder="请选择要生成的下游单据"
                disabled={batchPush.running || Boolean(batchPush.results)}
              />
            </Field>
            {batchPush.results ? (
              <div>
                <div className="erp-row" style={{ gap: 8, marginBottom: 6 }}>
                  <Badge tone="success">成功 {batchPush.results.filter((item) => item.ok).length} 张</Badge>
                  <Badge tone={batchPush.results.some((item) => !item.ok) ? 'danger' : 'neutral'}>
                    失败 {batchPush.results.filter((item) => !item.ok).length} 张
                  </Badge>
                </div>
                <div style={{ maxHeight: 260, overflow: 'auto', border: '1px solid var(--line)', borderRadius: 8 }}>
                  {batchPush.results.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 8,
                        padding: '7px 10px', borderBottom: '1px solid var(--line)',
                      }}
                    >
                      <span className="erp-doc-no" style={{ flex: '0 0 auto' }}>{item.number}</span>
                      <Badge tone={item.ok ? 'success' : 'danger'}>{item.ok ? '成功' : '失败'}</Badge>
                      <span
                        className="erp-small"
                        style={{ flex: '1 1 auto', minWidth: 0, color: item.ok ? 'var(--ink-2)' : 'var(--danger)' }}
                      >{item.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {!batchPush.results && batchPush.step ? (
              <div className="erp-warning-box is-info">
                <Icon name="info" size={13} />
                <span>{(PUSH_TARGET_OPTIONS.find((item) => item.value === batchPush.step) || {}).hint || '下推只生成下游草稿，仍需在对应页面审核或过账。'}</span>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑采购订单' : '新增采购订单'}
        subtitle="选择供应商、采购员与收货仓库；可从采购申请单引入明细，进价默认带出物料参考进价。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy} disabled={formClosed}>{form && form.id ? '保存修改' : '保存草稿'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />{form.date.slice(0, 7)} 期间已结账，不能保存采购订单。</div> : null}
            {Number(form.requisition_id) > 0 ? (
              <div className="erp-warning-box is-info" style={{ marginBottom: 12, alignItems: 'center' }}>
                <Icon name="link" size={14} />
                <span style={{ flex: 1 }}>
                  来源：采购申请单 <b>{form.sourceInfo && form.sourceInfo.number ? form.sourceInfo.number : '#' + form.requisition_id}</b>
                  {form.id ? '（该申请单已转为本订单）' : '（保存后该申请单置为已转单）'}
                </span>
                {form.id ? null : <Button size="xs" variant="ghost" onClick={clearRequisitionSource}>清除来源</Button>}
              </div>
            ) : null}
            {sourceMode === 'required' && Number(form.requisition_id) <= 0 && !form.id ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>来源管控为必须下推，保存会被宿主拒绝，请先引入采购申请单（或从采购申请单下推生成）。</span>
              </div>
            ) : null}
            {sourceMode === 'suggest' && !form.id ? (
              <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
                <Icon name="info" size={14} />
                <span>当前策略为「建议下推」：建议从采购申请单引入或下推生成，便于联查来源，也可以独立创建。</span>
              </div>
            ) : null}
            <FormGrid columns={3}>
              <Field label="订单日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="供应商" required>
                <Select value={form.supplier_id} onChange={(event) => changeSupplier(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="请选择供应商" />
              </Field>
              <Field label="采购员" hint="默认带出供应商档案采购员">
                <Select value={form.buyer} onChange={(event) => setForm({ ...form, buyer: event.target.value })} options={employeeOptions} placeholder="请选择采购员" />
              </Field>
              <Field label="收货仓库">
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="到货日期"><Input type="date" value={form.arrival_date} onChange={(event) => setForm({ ...form, arrival_date: event.target.value })} /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="订单摘要" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 2 }}>
              <div className="erp-small erp-strong">采购明细</div>
              <Button
                size="xs"
                icon="link"
                onClick={openRequisitionPicker}
                disabled={formClosed || busy}
                title={form.id ? '选单只带入明细；更新草稿不改变宿主记录的来源' : '从审批通过且未转单的采购申请单引入明细'}
              >引入采购申请</Button>
            </div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加采购明细"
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
        title={detailRow ? detailRow.number : '采购订单详情'}
        subtitle={detailRow ? (detailRow.supplier_code ? detailRow.supplier_code + ' · ' : '') + (detailRow.supplier_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取订单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>打印</Button>
            {canWrite && detailRow.status === 'confirmed' && allow({ approval: 'not_pending' }, detailRow) ? (
              <Button icon="edit" onClick={() => navigate('order-changes')}>变更单</Button>
            ) : null}
            {canWrite && detailRow.status === 'confirmed' && !detailClosed && Number(detailRow.push_available_count) > 0 ? (
              <Button icon="link" onClick={() => setFlowId(detailRow.id)}>上查/下推</Button>
            ) : (detailRow.status === 'confirmed' || detailRow.status === 'closed' ? (
              <Button icon="link" onClick={() => setFlowId(detailRow.id)}>查看链路</Button>
            ) : null)}
            {canWrite && detailRow.status === 'draft' && allow({ statuses: ['draft'], approval: 'launchable' }, detailRow) ? (
              <Button icon="send" onClick={() => { setDetailId(0); setApprovalRow(detailRow) }}>提交审核</Button>
            ) : null}
            {detailRow.approval_status === 'pending' ? (
              <Button icon="check-circle" onClick={() => setApprovalDocId(detailRow.id)}>查看审批</Button>
            ) : null}
            {detailRow.status === 'draft' && !detailClosed ? (
              <>
                {allow({ statuses: ['draft'], approval: 'not_pending' }, detailRow) ? (
                  <>
                    <Button icon="edit" onClick={() => openEdit(detailRow, detailLines)}>编辑草稿</Button>
                    <Button icon="trash" variant="outline" onClick={() => removeOrder(detailRow)}>删除</Button>
                  </>
                ) : null}
                {allow({ statuses: ['draft'], approval: 'passed', approvalRequired: confirmRequiresApproval }, detailRow) ? (
                  <Button icon="check-circle" variant="primary"
                    onClick={() => runAction(detailRow, 'confirm', '确认采购订单', '确认后订单可用于入库与开票，且不能再修改明细。', '确认订单', '采购订单已确认')}>
                    确认订单
                  </Button>
                ) : null}
              </>
            ) : null}
            {detailRow.status === 'confirmed' && !detailClosed ? (
              <>
                {canWrite && (Array.isArray(detailRow.push_available_steps) ? detailRow.push_available_steps.includes('inbound') : Number(detailRow.push_available_count) > 0) ? (
                  <Button icon="package" onClick={() => { setDetailId(0); navigate('purchase-inbounds') }}>去入库</Button>
                ) : null}
                {allow({ statuses: ['confirmed'] }, detailRow) ? (
                  <Button icon="lock" variant="warning" onClick={() => runAction(detailRow, 'close', '关闭采购订单', '关闭后订单不能再入库或开票，仅用于归档。', '关闭订单', '采购订单已关闭')}>关闭订单</Button>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取订单…</div>
        ) : detailRow ? (
          <>
            <DescriptionColumns items={[...detailParentLeft, ...detailParentRight]} count={2} total={detailParentLeft.length} />
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              {'入库 / 开票进度：已入库 ' + qty(detailLines.reduce((sum, line) => sum + Number(line.received_qty || 0), 0)) +
                ' · 未入库 ' + qty(detailLines.reduce((sum, line) => sum + Math.max(0, Number(line.qty) - Number(line.received_qty)), 0)) +
                ' · 已开票 ' + qty(detailLines.reduce((sum, line) => sum + Number(line.invoiced_qty || 0), 0)) +
                ' · 未开票 ' + qty(detailLines.reduce((sum, line) => sum + Math.max(0, Number(line.qty) - Number(line.invoiced_qty)), 0))}
            </div>
            <div style={{ marginTop: 12 }}>
              <ApprovalInlinePanel
                docType="purchase_order"
                docId={detailRow.id}
                title="审批流"
                onChanged={refreshAfterApproval}
              />
            </div>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>采购明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该订单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回订单数据" />}
      </Drawer>

      <DocumentFlowDrawer
        open={flowId > 0}
        type="purchase_order"
        id={flowId}
        onClose={() => setFlowId(0)}
        navigate={navigate}
        onOpenDocument={openDocument}
      />

      <DocumentPrintModal
        open={printId > 0}
        type="purchase_order"
        id={printId}
        onClose={() => setPrintId(0)}
      />

      <DocumentPicker
        open={requisitionPickerOpen}
        title="选择采购申请单"
        rows={requisitionRows}
        columns={REQUISITION_PICKER_COLUMNS}
        loading={upstreamQuery.loading}
        rowKey="id"
        onPick={pickRequisition}
        onClose={() => setRequisitionPickerOpen(false)}
        searchPlaceholder="搜索申请单号、申请人、部门或备注"
        emptyTitle="没有可引入的采购申请单"
        emptyDescription={upstreamQuery.error
          ? '读取采购申请失败：' + (upstreamQuery.error.message || '请稍后重试')
          : '只有审批通过且未转单的采购申请单可以引入；请先在采购申请页面提交并审批通过。'}
        summaryOf={(row) => [
          row.number,
          row.applicant,
          row.department_name,
          money(row.total === undefined || row.total === null ? row.amount : row.total),
        ].filter(Boolean).join(' · ')}
      />

      <ApprovalWorkflowDrawer
        open={approvalDocId > 0}
        docType="purchase_order"
        docId={approvalDocId}
        onClose={() => setApprovalDocId(0)}
        onChanged={refreshAfterApproval}
      />

      <ApprovalLaunchModal
        open={Boolean(approvalRow)}
        docType="purchase_order"
        doc={approvalRow}
        onClose={() => setApprovalRow(null)}
        onCreated={() => {
          listQuery.reload()
          detailQuery.reload()
          refreshBootstrap()
        }}
      />
    </div>
  )
}
