/**
 * 销售订单：状态页签、客户与交期筛选、订单明细编辑、确认 / 关闭 / 删除与导出。
 *
 * 列表与详情由 /sales/orders 驱动，金额汇总取服务端 summary；明细金额在前端即时
 * 预览，保存时仍由服务端按数量、单价与税率重算。已结账期间与已确认单据的写操作
 * 按钮统一禁用，并在页面上给出原因。列表固定展示审批状态，行操作可提交审核或跳转
 * 审批中心，支持多选批量提交审核；审批结论由宿主回写 approval_status（共用弹窗见 approval-launch.jsx）。
 * 批量下推只面向已确认且期间未结账的选中订单，逐张调用 /flow/orders/sales/:id/push，
 * 汇总成功 / 失败并逐条提示宿主返回的中文原因；联查抽屉里点击下游单据则切到对应
 * 列表页并写入一次性详情定位（见 focus.js）。
 */
import React, { useMemo, useState } from 'react'
import { setEntityFocus, useFocusDetail } from '../../focus.js'
import { useActionGate } from '../../action-visibility.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionColumns, Drawer, ErrorBlock, Field, FormGrid,
  Input, Kpi, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentFlowDrawer } from '../../doc-flow.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { ApprovalInlinePanel, ApprovalWorkflowDrawer } from '../../approval-flow.jsx'
import {
  ApprovalLaunchModal, ApprovalStatusBadge, approvalStatusMeta, canLaunchApproval, submitApprovalBatch,
} from './approval-launch.jsx'
import { date, money, periodLabel, statusLabel, qty } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  materialOptionsOf, newLine, recalcOrderLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'confirmed', label: '已确认' },
  { key: 'closed', label: '已关闭' },
]

/** 批量下推目标：取值与宿主 /flow/orders/sales/:id/push 的 step 对齐，只做不改订单状态的业务动作。 */
const PUSH_TARGET_OPTIONS = [
  { value: 'work-order', label: '生成生产工单', hint: '按订单成品 BOM 与未下达数量生成生产工单。' },
  { value: 'delivery', label: '生成发货通知单', hint: '按未出库数量生成发货通知草稿，发货后再生成销售出库单。' },
  { value: 'outbound', label: '生成销售出库单', hint: '按未出库数量生成销售出库草稿。' },
  { value: 'invoice', label: '生成销售发票', hint: '按未开票数量生成销售发票草稿。' },
  { value: 'receipt', label: '登记收款单', hint: '按未核销应收单生成收款草稿。' },
]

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
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 92, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '单价', width: 104, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 110, align: 'right', render: (row) => money(row.amount) },
  { key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (row) => money(row.tax_amount) },
  { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  { key: 'delivered_qty', title: '已出库', width: 80, align: 'right', render: (row) => qty(row.delivered_qty) },
  { key: 'remaining_out_qty', title: '未出库', width: 80, align: 'right', render: (row) => qty(Math.max(0, Number(row.qty) - Number(row.delivered_qty))) },
  { key: 'invoiced_qty', title: '已开票', width: 80, align: 'right', render: (row) => qty(row.invoiced_qty) },
  { key: 'remaining_inv_qty', title: '未开票', width: 80, align: 'right', render: (row) => qty(Math.max(0, Number(row.qty) - Number(row.invoiced_qty))) },
]

function emptyForm(period, warehouses) {
  const day = defaultDateOf(period)
  return {
    id: 0, date: day, customer_id: '', contract_id: '', salesman: '', warehouse_id: warehouses.length ? String(warehouses[0].id) : '',
    delivery_date: '', remark: '', lines: [newLine({ price: '', tax_rate: '13' })],
  }
}

export default function SalesOrdersPage() {
  const { currentPeriod, toast, confirm, navigate, refreshBootstrap, currentUser } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) })
  const approvalPendingOf = (row) => String((row && row.approval_status) || '') === 'pending'
  const lookups = useLookups({ customers: true, materials: true, warehouses: true, employees: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/sales/orders', { q: search, customerId, status: statusTab, from, to, page, pageSize })
  // 宿主确认订单前会校验审批门槛：流程启用且要求审核时，只有审批通过的订单才能确认
  const flowQuery = useQuery('/approval-flows/sales_order')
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
  useFocusDetail('sales-orders', setDetailId)
  const [flowId, setFlowId] = useState(0)
  const [printId, setPrintId] = useState(0)
  const [approvalRow, setApprovalRow] = useState(null)
  // 就地审批目标：只记单据类型与主键，抽屉自己按 /approvals/latest 查审批申请
  const [approvalTarget, setApprovalTarget] = useState(null)
  const [batchPush, setBatchPush] = useState(null)
  const detailQuery = useQuery('/sales/orders/' + detailId, {}, { enabled: detailId > 0 })
  // 合同下拉只取所选客户执行中的合同；未选客户或没有合同时留空表示不关联
  const contractQuery = useQuery('/sales/contracts', {
    status: 'active',
    customerId: form ? form.customer_id : '',
    pageSize: 500,
  }, { enabled: Boolean(formOpen && form && form.customer_id) })

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.customers])
  const contractOptions = useMemo(() => {
    const rows = (contractQuery.data && Array.isArray(contractQuery.data.rows)) ? contractQuery.data.rows : []
    return rows.map((row) => ({ value: String(row.id), label: row.number + ' · ' + (row.customer_short_name || row.customer_name || '') }))
  }, [contractQuery.data])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const employeeOptions = useMemo(() => lookups.employees.map((row) => ({ value: row.name, label: row.name + (row.position ? ' · ' + row.position : '') })), [lookups.employees])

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
    setForm({
      id: row.id,
      date: row.date,
      customer_id: String(row.customer_id || ''),
      contract_id: row.contract_id ? String(row.contract_id) : '',
      salesman: row.salesman || '',
      warehouse_id: row.warehouse_id ? String(row.warehouse_id) : '',
      delivery_date: row.delivery_date || '',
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

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')
  const formPeriod = form ? form.date.slice(0, 7) : ''
  const formClosed = Boolean(formPeriod) && guard.isClosed(formPeriod)

  const changeCustomer = (value) => {
    const customer = lookups.customers.find((row) => String(row.id) === String(value))
    // 换客户时保留仍属于该客户的合同，否则清空，避免把合同挂到其他客户订单上
    const contractRows = (contractQuery.data && Array.isArray(contractQuery.data.rows)) ? contractQuery.data.rows : []
    const picked = contractRows.find((row) => String(row.id) === String(form.contract_id))
    const keepContract = picked && String(picked.customer_id) === String(value) ? form.contract_id : ''
    setForm({
      ...form,
      customer_id: value,
      contract_id: keepContract,
      salesman: customer && customer.salesman ? customer.salesman : form.salesman,
      delivery_date: form.delivery_date || '',
    })
  }

  const save = async () => {
    if (!form.customer_id) { setFormError('请选择客户。'); return }
    if (!form.date) { setFormError('请选择订单日期。'); return }
    if (!form.delivery_date) { setFormError('请填写交期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能保存销售订单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('明细数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        customer_id: Number(form.customer_id),
        contract_id: form.contract_id ? Number(form.contract_id) : undefined,
        salesman: form.salesman || undefined,
        warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
        delivery_date: form.delivery_date,
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          tax_rate: Number(line.tax_rate) || 0,
        })),
      }
      if (form.id) payload.id = form.id
      const result = await api.post('/sales/orders', payload)
      toast((form.id ? '销售订单已保存' : '销售订单已创建') + (result && result.row ? '：' + result.row.number : ''), 'success')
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

  const runAction = async (id, action, message, danger) => {
    const ok = await confirm({
      title: message.title,
      description: message.description,
      confirmText: message.confirmText || '确定',
      danger: Boolean(danger),
    })
    if (!ok) return
    try {
      await api.post('/sales/orders/' + id + '/' + action)
      toast(message.done || '操作成功', 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const removeOrder = async (row) => {
    const ok = await confirm({ title: '删除销售订单', description: '确定删除草稿订单 ' + row.number + ' 吗？删除后不可恢复。', confirmText: '删除', danger: true })
    if (!ok) return
    try {
      await api.del('/sales/orders/' + row.id)
      toast('销售订单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  /** 就地打开当前订单的审批流抽屉，不再跳审批中心总列表。 */
  const openApprovalFor = (row) => {
    if (!row) return
    setApprovalTarget({ docType: 'sales_order', docId: Number(row.id) || 0, number: row.number || '' })
  }

  /** 审批结论会回写订单审批状态，操作后刷新列表、详情与顶栏待办角标。 */
  const onApprovalChanged = () => {
    listQuery.reload()
    detailQuery.reload()
    refreshBootstrap()
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的销售订单', 'warning'); return }
    downloadCsv('销售订单-' + defaultDateOf(currentPeriod) + '.csv',
      ['订单编号', '订单日期', '期间', '客户编码', '客户', '销售合同', '业务员', '发货仓库', '不含税金额', '税额', '价税合计', '交期', '状态', '审批状态', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.customer_code || '', row.customer_name || '', row.contract_number || '', row.salesman || '',
        row.warehouse_name || '', row.amount, row.tax_amount, row.total, row.delivery_date || '', statusLabel(row.status),
        approvalStatusMeta(row.approval_status).label, row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张销售订单', 'success')
  }

  const columns = [
    { key: 'number', title: '订单编号', width: 136, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '订单日期', width: 92, render: (row) => date(row.date) },
    {
      key: 'customer', title: '客户', width: 200,
      render: (row) => (
        <span title={(row.customer_code ? row.customer_code + ' ' : '') + (row.customer_name || '')}>
          {row.customer_short_name || row.customer_name || '—'}
          {row.customer_code ? <span className="erp-small erp-muted"> · {row.customer_code}</span> : null}
        </span>
      ),
    },
    { key: 'total', title: '价税合计', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    { key: 'approval_status', title: '审批', width: 76, align: 'center', render: (row) => <ApprovalStatusBadge status={row.approval_status} /> },
    { key: 'status', title: '状态', width: 78, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 200, align: 'center',
      render: (row) => {
        const closed = guard.isClosed(row.period)
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) },
        ]
        // 下推只在已确认、未关闭、期间开放、有可下推动作且有写权限时出现；其余状态只保留只读查看链路
        const pushable = canWrite && allow({ statuses: ['confirmed'], when: (doc) => Number(doc.push_available_count) > 0 }, row)
        if (pushable) {
          items.push({ key: 'flow', icon: 'link', label: '下推', onClick: () => setFlowId(row.id) })
        } else if (row.status === 'confirmed' || row.status === 'closed') {
          items.push({ key: 'flow-view', icon: 'link', label: '查看链路', onClick: () => setFlowId(row.id) })
        }
        // 未提交审核 / 已驳回 / 已撤销且仍为草稿时可提交审核
        if (canWrite && allow({ statuses: ['draft'], approval: 'launchable' }, row)) {
          items.push({ key: 'approval-launch', icon: 'send', label: '提交审核', onClick: () => setApprovalRow(row) })
        }
        // 「查看审批」仅待审批申请显示（只读）
        if (row.approval_status === 'pending') {
          items.push({ key: 'approval-view', icon: 'check-circle', label: '查看审批', shortLabel: '审批', onClick: () => openApprovalFor(row) })
        }
        if (row.status === 'draft') {
          // 审批未通过或期间结账时不显示确认；待审批 / 已审批通过均冻结编辑与删除（先撤销审批或确认）
          if (allow({ statuses: ['draft'], approval: 'passed', approvalRequired: confirmRequiresApproval }, row)) {
            items.push({
              key: 'confirm', icon: 'check-circle', label: '确认订单',
              onClick: () => runAction(row.id, 'confirm', { title: '确认销售订单', description: '确认后订单可用于出库与开票，且不能再修改明细。', confirmText: '确认订单' }),
            })
          }
          if (allow({ statuses: ['draft'], approval: 'not_pending' }, row)) {
            items.push({ key: 'delete', icon: 'trash', danger: true, label: '删除草稿', onClick: () => removeOrder(row) })
          }
        }
        if (row.status === 'confirmed' && allow({ statuses: ['confirmed'] }, row)) {
          items.push({
            key: 'close', icon: 'lock', label: '关闭订单',
            onClick: () => runAction(row.id, 'close', { title: '关闭销售订单', description: '关闭后订单不能再出库或开票，仅用于归档。', confirmText: '关闭订单' }),
          })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const batchAction = async (action, rowsToRun, label) => {
    const ok = await confirm({
      title: '批量' + label,
      description: '将对选中的 ' + rowsToRun.length + ' 张销售订单执行「' + label + '」，是否继续？',
      confirmText: '批量' + label,
      danger: action === 'delete',
    })
    if (!ok) return
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/sales/orders/' + row.id)
        else await api.post('/sales/orders/' + row.id + '/' + action)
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
      docType: 'sales_order',
      docs: rowsToRun,
      confirm,
      toast,
      applicant: (currentUser && (currentUser.display_name || currentUser.username)) || '',
      remark: '销售订单批量提交审核',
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
    // 批量目标取所选订单可下推动作交集，避免展示当前必然失败的步骤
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
        const result = await api.post('/flow/orders/sales/' + row.id + '/push', { step })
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

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false

  return (
    <div>
      <PageHeader
        title="销售订单"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 销售合同与发货依据'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite && !guard.currentClosed ? <Button icon="plus" variant="primary" onClick={openCreate}>新增销售订单</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="不含税金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="shopping-cart" foot={<span>筛选范围内的订单金额</span>} />
        <Kpi label="税额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.tax_amount)} icon="percent" foot={<span>按明细税率汇总</span>} />
        <Kpi label="价税合计" value={listQuery.loading && !listQuery.data ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>订单含税总额</span>} />
        <Kpi label="订单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="list"
          foot={<span>平均单额 {summary.count ? money(summary.total / summary.count) : '—'}</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS.map((item) => ({ key: item.key, label: item.label }))} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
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
          emptyTitle="没有匹配的销售订单"
          emptyDescription="调整筛选条件，或新建一张销售订单作为出货与开票依据。"
          emptyAction={!canWrite || guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增销售订单</Button>}
        />
      )}

      <Modal
        open={Boolean(batchPush && batchPush.open)}
        title="批量下推销售订单"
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
              将对选中的 <b>{batchPush.rows.length}</b> 张已确认销售订单逐张调用下推接口；
              已存在未过账草稿或已全部下推的订单会按宿主规则在结果里逐条说明，不影响其余订单。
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
        title={form && form.id ? '编辑销售订单' : '新增销售订单'}
        subtitle="选择客户、业务员与发货仓库，明细金额随数量、单价与税率实时联动。"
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />{formPeriod} 期间已结账，不能保存销售订单。</div> : null}
            <FormGrid columns={3}>
              <Field label="订单日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="客户" required>
                <Select value={form.customer_id} onChange={(event) => changeCustomer(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" />
              </Field>
              <Field label="销售合同" hint={form.customer_id ? '仅显示该客户执行中的合同，可不选' : '先选择客户再选择合同'}>
                <Select
                  value={form.contract_id}
                  onChange={(event) => setForm({ ...form, contract_id: event.target.value })}
                  options={contractOptions}
                  placeholder="不关联合同"
                  disabled={!form.customer_id || contractQuery.loading}
                />
              </Field>
              <Field label="业务员" hint="默认带出客户档案业务员">
                <Select value={form.salesman} onChange={(event) => setForm({ ...form, salesman: event.target.value })} options={employeeOptions} placeholder="请选择业务员" />
              </Field>
              <Field label="发货仓库">
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="交期" required><Input type="date" value={form.delivery_date} onChange={(event) => setForm({ ...form, delivery_date: event.target.value })} /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="订单摘要" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>订单明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加订单明细"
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
        title={detailRow ? detailRow.number : '销售订单详情'}
        subtitle={detailRow ? (detailRow.customer_code ? detailRow.customer_code + ' · ' : '') + (detailRow.customer_short_name || detailRow.customer_name) + ' · ' + statusLabel(detailRow.status) : '正在读取订单'}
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
              <Button icon="check-circle" onClick={() => openApprovalFor(detailRow)}>查看审批</Button>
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
                    onClick={() => runAction(detailRow.id, 'confirm', { title: '确认销售订单', description: '确认后订单可用于出库与开票，且不能再修改明细。', confirmText: '确认订单' })}>
                    确认订单
                  </Button>
                ) : null}
              </>
            ) : null}
            {detailRow.status === 'confirmed' && !detailClosed && allow({ statuses: ['confirmed'] }, detailRow) ? (
              <Button icon="lock" variant="warning" onClick={() => runAction(detailRow.id, 'close', { title: '关闭销售订单', description: '关闭后订单不能再出库或开票，仅用于归档。', confirmText: '关闭订单' })}>关闭订单</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取订单…</div>
        ) : detailRow ? (
          <>
            <DescriptionColumns total={9} items={[
              { label: '订单编号', value: detailRow.number },
              { label: '订单日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '客户', value: detailRow.customer_name || '—' },
              { label: '销售合同', value: detailRow.contract_number || '—' },
              { label: '业务员', value: detailRow.salesman || '—' },
              { label: '发货仓库', value: detailRow.warehouse_name || '—' },
              { label: '交期', value: date(detailRow.delivery_date) },
              { label: '备注', value: detailRow.remark || '—' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '审批状态', value: <ApprovalStatusBadge status={detailRow.approval_status} /> },
              { label: '不含税金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
              {
                label: '出库 / 开票进度',
                value: '已出库 ' + qty(detailLines.reduce((sum, line) => sum + Number(line.delivered_qty || 0), 0)) +
                  ' · 未出库 ' + qty(detailLines.reduce((sum, line) => sum + Math.max(0, Number(line.qty) - Number(line.delivered_qty)), 0)) +
                  ' · 已开票 ' + qty(detailLines.reduce((sum, line) => sum + Number(line.invoiced_qty || 0), 0)) +
                  ' · 未开票 ' + qty(detailLines.reduce((sum, line) => sum + Math.max(0, Number(line.qty) - Number(line.invoiced_qty)), 0)),
              },
            ]} />
            <div style={{ marginTop: 12 }}>
              <ApprovalInlinePanel docType="sales_order" docId={detailRow.id} onChanged={onApprovalChanged} />
            </div>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>订单明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该订单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回订单数据" />}
      </Drawer>

      <DocumentFlowDrawer
        open={flowId > 0}
        type="sales_order"
        id={flowId}
        onClose={() => setFlowId(0)}
        navigate={navigate}
        onOpenDocument={openDocument}
      />

      <DocumentPrintModal
        open={printId > 0}
        type="sales_order"
        id={printId}
        onClose={() => setPrintId(0)}
      />

      <ApprovalLaunchModal
        open={Boolean(approvalRow)}
        docType="sales_order"
        doc={approvalRow}
        onClose={() => setApprovalRow(null)}
        onCreated={() => {
          listQuery.reload()
          detailQuery.reload()
          refreshBootstrap()
        }}
      />

      <ApprovalWorkflowDrawer
        open={Boolean(approvalTarget)}
        docType="sales_order"
        docId={approvalTarget ? approvalTarget.docId : 0}
        docLabel="销售订单"
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />
    </div>
  )
}
