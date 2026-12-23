/**
 * 销售发货通知：销售订单确认后先登记发货与物流，发货时下推生成销售出库草稿。
 *
 * 新建先从已确认销售订单选择，自动带出客户、仓库与待发明细（可改数量与单价，
 * 并显示订单剩余可发数量）；保存为草稿后可在列表发货、编辑物流、作废。
 * 物流状态与单据状态分离：发货后仍可维护承运商、运单号与物流状态。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input,
  Modal, PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { useActionGate } from '../../action-visibility.js'
import { date, dateTime, money, periodLabel, qty } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  newLine, recalcStockLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'shipped', label: '已发货' },
  { key: 'cancelled', label: '已作废' },
]

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  shipped: { label: '已发货', tone: 'success' },
  cancelled: { label: '已作废', tone: 'danger' },
}

const LOGISTICS_META = {
  pending: { label: '待运输', tone: 'neutral' },
  in_transit: { label: '运输中', tone: 'amber' },
  delivered: { label: '已签收', tone: 'success' },
  exception: { label: '异常', tone: 'danger' },
}

const LOGISTICS_OPTIONS = [
  { value: 'pending', label: '待运输' },
  { value: 'in_transit', label: '运输中' },
  { value: 'delivered', label: '已签收' },
  { value: 'exception', label: '异常' },
]

function statusBadge(status) {
  const meta = STATUS_META[status] || { label: status || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function logisticsBadge(status) {
  const meta = LOGISTICS_META[status] || { label: status || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function titleOf(row) {
  return (row.customer_code ? row.customer_code + ' · ' : '') + (row.customer_short_name || row.customer_name || '—')
}

const LINE_COLUMNS = [
  {
    kind: 'calc', key: 'material', title: '物料', width: 220,
    render: (line) => (line.material_code ? line.material_code + ' ' : '') + (line.material_name || '—'),
  },
  { kind: 'calc', key: 'material_spec', title: '规格', width: 150, render: (line) => (line.material_spec ? <span className="erp-muted">{line.material_spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line) => line.unit || '—' },
  { kind: 'calc', key: 'available_qty', title: '可发数量', width: 96, align: 'right', render: (line) => qty(line.available_qty) },
  { kind: 'number', key: 'qty', title: '发货数量', width: 104, min: 0 },
  { kind: 'number', key: 'price', title: '单价', width: 108, min: 0 },
  { kind: 'calc', key: 'amount', title: '金额', width: 116, align: 'right', render: (line) => <b className="erp-num">{money(line.amount)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'material_spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'available_qty', title: '可发数量', width: 96, align: 'right', render: (row) => qty(row.available_qty) },
  { key: 'qty', title: '发货数量', width: 92, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '单价', width: 108, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 116, align: 'right', render: (row) => money(row.amount) },
  { key: 'remark', title: '备注', width: 140, render: (row) => row.remark || '—' },
]

/** 把订单明细转成发货明细行：只带出仍有可发数量的行，数量默认剩余可发。 */
function linesFromOrder(orderLines) {
  return (Array.isArray(orderLines) ? orderLines : [])
    .map((line) => {
      const available = Math.round((Number(line.qty) - Number(line.delivered_qty || 0)) * 100) / 100
      if (available <= 0.004) return null
      return newLine({
        order_line_id: String(line.id),
        material_id: String(line.material_id),
        material_code: line.material_code || '',
        material_name: line.material_name || '',
        material_spec: line.material_spec || '',
        unit: line.unit || '',
        available_qty: available,
        qty: available,
        price: line.price,
      })
    })
    .filter(Boolean)
}

function emptyForm(currentPeriod) {
  return {
    id: 0,
    date: defaultDateOf(currentPeriod),
    order_id: '',
    order_number: '',
    customerLabel: '',
    warehouse_id: '',
    carrier: '',
    tracking_number: '',
    address: '',
    contact: '',
    phone: '',
    remark: '',
    lines: [],
  }
}

export default function SalesDeliveriesPage() {
  const { currentPeriod, toast, confirm, refreshBootstrap, navigate } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const lookups = useLookups({ customers: true, warehouses: true })
  const canCreate = canWrite && !guard.currentClosed
  // 源销售订单关闭后不能再编辑草稿或发货，草稿仍可作废
  const orderActive = (row) => Boolean(row) && (row.order_status === undefined || row.order_status === 'confirmed')

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/sales/deliveries', { q: search, customerId, status: statusTab, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('sales-deliveries', setDetailId)
  const detailQuery = useQuery('/sales/deliveries/' + detailId, {}, { enabled: detailId > 0 })
  const ordersQuery = useQuery('/sales/orders', { status: 'confirmed', pageSize: 500 }, { enabled: formOpen && !(form && form.id) })
  const confirmedOrders = (ordersQuery.data && Array.isArray(ordersQuery.data.rows)) ? ordersQuery.data.rows : []

  const [logisticsOpen, setLogisticsOpen] = useState(false)
  const [logistics, setLogistics] = useState(null)
  const [logisticsError, setLogisticsError] = useState('')
  const [logisticsBusy, setLogisticsBusy] = useState(false)

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.customers])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const orderOptions = useMemo(() => confirmedOrders.map((row) => ({
    value: String(row.id),
    label: row.number + ' · ' + (row.customer_short_name || row.customer_name || ''),
  })), [confirmedOrders])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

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

  /** 选择已确认销售订单：带出客户、仓库与仍有可发数量的明细，并预填客户收货信息。 */
  const pickOrder = async (orderId) => {
    if (!orderId) {
      setForm({ ...form, order_id: '', order_number: '', customerLabel: '', lines: [] })
      return
    }
    try {
      const detail = await api.get('/sales/orders/' + orderId)
      const order = confirmedOrders.find((row) => String(row.id) === String(orderId)) || detail.row || {}
      const customer = lookups.customers.find((row) => String(row.id) === String(order.customer_id)) || {}
      const lines = linesFromOrder(detail.lines)
      setForm({
        ...form,
        order_id: String(orderId),
        order_number: order.number || '',
        customerLabel: ((customer.code ? customer.code + ' · ' : '') + (customer.short_name || customer.name || '')),
        warehouse_id: order.warehouse_id ? String(order.warehouse_id) : form.warehouse_id,
        address: customer.address || form.address,
        contact: customer.contact || form.contact,
        phone: customer.phone || form.phone,
        lines: recalcStockLines(lines),
      })
      if (!lines.length) toast('该销售订单已全部出库，没有可发数量', 'warning')
    } catch (error) {
      setFormError(error.message || '读取销售订单失败')
    }
  }

  /** 编辑草稿：回读单据明细与订单行可发数量。 */
  const openEdit = async (row) => {
    if (row.status !== 'draft') return
    try {
      const detail = await api.get('/sales/deliveries/' + row.id)
      const current = detail.row
      const detailLines = Array.isArray(detail.lines) ? detail.lines : []
      const lines = detailLines.map((line) => newLine({
        order_line_id: line.order_line_id ? String(line.order_line_id) : '',
        material_id: String(line.material_id),
        material_code: line.material_code || '',
        material_name: line.material_name || '',
        material_spec: line.material_spec || '',
        unit: line.unit || '',
        available_qty: line.available_qty,
        qty: line.qty,
        price: line.price,
        remark: line.remark || '',
      }))
      setForm({
        id: current.id,
        date: current.date,
        order_id: String(current.order_id),
        order_number: current.order_number || '',
        customerLabel: titleOf(current),
        warehouse_id: current.warehouse_id ? String(current.warehouse_id) : '',
        carrier: current.carrier || '',
        tracking_number: current.tracking_number || '',
        address: current.address || '',
        contact: current.contact || '',
        phone: current.phone || '',
        remark: current.remark || '',
        lines: recalcStockLines(lines),
      })
      setFormError('')
      setFormOpen(true)
    } catch (error) {
      toast(error.message || '读开发货通知单失败', 'danger')
    }
  }

  const lines = (form && form.lines) || []
  const lineTotal = sumOf(lines, 'amount')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form || !form.order_id) { setFormError('请先选择已确认的销售订单。'); return }
    if (!form.warehouse_id) { setFormError('请选择发货仓库。'); return }
    if (!form.date) { setFormError('请选择发货日期。'); return }
    const period = form.date.slice(0, 7)
    if (guard.isClosed(period)) { setFormError(period + ' 期间已结账，不能保存发货通知单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('发货数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        date: form.date,
        order_id: Number(form.order_id),
        warehouse_id: Number(form.warehouse_id),
        carrier: form.carrier || undefined,
        tracking_number: form.tracking_number || undefined,
        address: form.address || undefined,
        contact: form.contact || undefined,
        phone: form.phone || undefined,
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          order_line_id: line.order_line_id ? Number(line.order_line_id) : undefined,
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          remark: line.remark || undefined,
        })),
      }
      const result = form.id
        ? await api.put('/sales/deliveries/' + form.id, payload)
        : await api.post('/sales/deliveries', payload)
      const number = result && result.row ? result.row.number : ''
      toast(form.id ? '发货通知单已更新：' + number : '发货通知单已创建：' + number, 'success')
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

  const shipRow = async (row) => {
    const ok = await confirm({
      title: '登记发货',
      description: '将按本单明细生成一张销售出库草稿（' + (row.order_number || '销售订单') + '），并把发货通知单置为已发货；' +
        '出库单需在「销售出库」核对后过账才会扣减库存。',
      confirmText: '发货',
    })
    if (!ok) return
    try {
      const result = await api.post('/sales/deliveries/' + row.id + '/ship')
      const outboundNumber = result && result.row ? result.row.outbound_number : ''
      toast('已生成销售出库草稿：' + (outboundNumber || '') + '，请在销售出库核对后过账', 'success')
      listQuery.reload()
      if (detailId === row.id) detailQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '发货失败', 'danger')
    }
  }

  const cancelRow = async (row) => {
    const ok = await confirm({
      title: '作废发货通知单',
      description: '作废 ' + row.number + ' 后不可恢复；只允许作废草稿，不影响库存与销售出库。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/sales/deliveries/' + row.id + '/cancel')
      toast('发货通知单已作废', 'success')
      listQuery.reload()
      if (detailId === row.id) detailQuery.reload()
    } catch (error) {
      toast(error.message || '作废失败', 'danger')
    }
  }

  const openLogistics = (row) => {
    setLogistics({
      id: row.id,
      number: row.number,
      carrier: row.carrier || '',
      tracking_number: row.tracking_number || '',
      logistics_status: row.logistics_status || 'pending',
      address: row.address || '',
      contact: row.contact || '',
      phone: row.phone || '',
    })
    setLogisticsError('')
    setLogisticsOpen(true)
  }

  const closeLogistics = () => {
    if (logisticsBusy) return
    setLogisticsOpen(false)
    setLogistics(null)
    setLogisticsError('')
  }

  const saveLogistics = async () => {
    if (!logistics) return
    setLogisticsBusy(true)
    setLogisticsError('')
    try {
      await api.post('/sales/deliveries/' + logistics.id + '/logistics', {
        carrier: logistics.carrier,
        tracking_number: logistics.tracking_number,
        logistics_status: logistics.logistics_status,
        address: logistics.address,
        contact: logistics.contact,
        phone: logistics.phone,
      })
      toast('物流信息已更新', 'success')
      setLogisticsOpen(false)
      setLogistics(null)
      listQuery.reload()
      if (detailId === logistics.id) detailQuery.reload()
    } catch (error) {
      setLogisticsError(error.message || '保存物流信息失败')
    } finally {
      setLogisticsBusy(false)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的发货通知单', 'warning'); return }
    downloadCsv('销售发货通知-' + defaultDateOf(currentPeriod) + '.csv',
      ['发货单号', '销售订单', '客户', '发货日期', '期间', '仓库', '承运商', '运单号', '物流状态', '单据状态', '发货时间', '备注'],
      rows.map((row) => [
        row.number, row.order_number || '', row.customer_name || '', row.date, row.period, row.warehouse_name || '',
        row.carrier || '', row.tracking_number || '', (LOGISTICS_META[row.logistics_status] || {}).label || row.logistics_status || '',
        (STATUS_META[row.status] || {}).label || row.status || '', row.shipped_at || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张发货通知单', 'success')
  }

  const columns = [
    { key: 'number', title: '发货单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'order_number', title: '销售订单', width: 136, render: (row) => row.order_number || <span className="erp-dim">—</span> },
    { key: 'customer', title: '客户', width: 180, render: (row) => row.customer_short_name || row.customer_name || '—' },
    { key: 'date', title: '发货日期', width: 96, render: (row) => date(row.date) },
    { key: 'warehouse_name', title: '仓库', width: 96, render: (row) => row.warehouse_name || '—' },
    { key: 'logistics_status', title: '物流状态', width: 90, render: (row) => logisticsBadge(row.logistics_status) },
    { key: 'status', title: '状态', width: 82, render: (row) => statusBadge(row.status) },
    {
      key: 'actions', title: '操作', width: 160, align: 'center',
      render: (row) => {
        const items = [{ key: 'view', label: '查看详情', shortLabel: '详情', onClick: () => setDetailId(row.id) }]
        if (allow({ statuses: ['draft'], when: orderActive }, row)) {
          items.push({ key: 'edit', label: '编辑草稿', shortLabel: '编辑', onClick: () => openEdit(row) })
          items.push({ key: 'ship', label: '发货并生成销售出库草稿', shortLabel: '发货', onClick: () => shipRow(row) })
        }
        if (allow({ statuses: ['draft'] }, row)) {
          items.push({ key: 'cancel', label: '作废', shortLabel: '作废', danger: true, onClick: () => cancelRow(row) })
        }
        // 物流信息只在发货后维护，宿主不校验期间，因此仅按状态与写权限显示
        if (allow({ statuses: ['shipped'], period: false }, row)) {
          items.push({ key: 'logistics', label: '编辑物流信息', shortLabel: '物流', onClick: () => openLogistics(row) })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false

  const tabItems = STATUS_TABS.map((tab) => {
    if (!tab.key) return { ...tab, count: summary.count }
    if (tab.key === 'draft') return { ...tab, count: summary.draft_count }
    if (tab.key === 'shipped') return { ...tab, count: summary.shipped_count }
    return { ...tab, count: summary.cancelled_count }
  })

  return (
    <div>
      <PageHeader
        title="发货通知"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 销售订单发货与物流跟踪'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增发货通知">新增发货通知</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索发货单号、订单号、客户或运单号" />
            <Select value={customerId} onChange={(event) => changeFilter(setCustomerId)(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="全部客户" size="sm" />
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
          selectable={false}
          onRowClick={(row) => setDetailId(row.id)}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的发货通知单"
          emptyDescription="从已确认的销售订单选择待发明细，保存草稿后再执行发货。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增发货通知</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑发货通知 ' + form.order_number : '新增发货通知'}
        subtitle="先从已确认的销售订单带出客户、仓库与待发数量；保存草稿后可在列表执行发货。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy} disabled={formClosed}>保存草稿</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />发货日期所在期间已结账，不能保存发货通知单。</div> : null}
            <FormGrid columns={3}>
              <Field label="发货日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="销售订单" required hint={form.id ? '草稿已关联订单，不能再改订单' : '选择后自动带出客户、仓库与待发数量'}>
                {form.id ? <Input value={form.order_number || '—'} disabled ariaLabel="销售订单" /> : (
                  <Select value={form.order_id} onChange={(event) => pickOrder(event.target.value)} options={orderOptions}
                    placeholder={ordersQuery.loading ? '正在读取订单…' : '请选择已确认的销售订单'} />
                )}
              </Field>
              <Field label="客户" required><Input value={form.customerLabel || ''} disabled placeholder="选择销售订单后带出" ariaLabel="客户" /></Field>
              <Field label="发货仓库" required>
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="承运商"><Input value={form.carrier} onChange={(event) => setForm({ ...form, carrier: event.target.value })} placeholder="如 顺丰速运" /></Field>
              <Field label="运单号"><Input value={form.tracking_number} onChange={(event) => setForm({ ...form, tracking_number: event.target.value })} placeholder="物流单号，可稍后补充" /></Field>
              <Field label="联系人"><Input value={form.contact} onChange={(event) => setForm({ ...form, contact: event.target.value })} placeholder="收货联系人" /></Field>
              <Field label="联系电话"><Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="收货联系电话" /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="发货说明" /></Field>
              <Field label="收货地址" span={3}><Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="收货地址" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>发货明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              canAdd={false}
              canRemove={false}
              emptyHint="请先选择已确认的销售订单，系统会带出仍有可发数量的明细。"
              onChange={(next) => setForm({ ...form, lines: recalcStockLines(next) })}
              footer={<LinesTotal items={[{ label: '发货金额合计', value: money(lineTotal) }]} />}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              明细来自销售订单行，可改发货数量与单价，金额按数量 × 单价由服务端重算；数量不能超过订单剩余可发数量
              （订单数量减已过账出库数量）。保存为草稿后，在列表点「发货」才会生成销售出库草稿。
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '发货通知单详情'}
        subtitle={detailRow ? (detailRow.customer_name || '') + ' · ' + (detailRow.warehouse_name || '') + ' · ' + ((STATUS_META[detailRow.status] || {}).label || '') : '正在读取单据'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow.outbound_id ? <Button icon="truck" onClick={() => navigate('sales-outbounds')}>查看销售出库</Button> : null}
            {allow({ statuses: ['draft'] }, detailRow) ? (
              <Button icon="x" variant="outline" onClick={() => cancelRow(detailRow)}>作废</Button>
            ) : null}
            {allow({ statuses: ['draft'], when: orderActive }, detailRow) ? (
              <Button icon="check-circle" variant="primary" onClick={() => shipRow(detailRow)}>发货</Button>
            ) : null}
            {allow({ statuses: ['shipped'], period: false }, detailRow) ? (
              <Button icon="truck" variant="primary" onClick={() => openLogistics(detailRow)}>编辑物流</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读开发货通知单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '发货单号', value: detailRow.number },
              { label: '发货日期', value: date(detailRow.date) },
              { label: '关联订单', value: detailRow.order_number || '—' },
              { label: '客户', value: titleOf(detailRow) },
              { label: '发货仓库', value: detailRow.warehouse_name || '—' },
              { label: '单据状态', value: statusBadge(detailRow.status) },
              { label: '物流状态', value: logisticsBadge(detailRow.logistics_status) },
              { label: '承运商', value: detailRow.carrier || '—' },
              { label: '运单号', value: detailRow.tracking_number || '—' },
              { label: '发货时间', value: detailRow.shipped_at ? dateTime(detailRow.shipped_at) : '未发货' },
              { label: '销售出库单', value: detailRow.outbound_number || '发货后生成' },
              { label: '联系人', value: (detailRow.contact || '—') + (detailRow.phone ? ' · ' + detailRow.phone : '') },
              { label: '收货地址', value: detailRow.address || '—' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>发货明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false}
              summary={[{ label: '发货金额', value: money(sumOf(detailLines, 'amount')) }]} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该发货通知单只读。</div> : null}
            {detailRow.status === 'shipped' ? (
              <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
                已生成销售出库草稿 {detailRow.outbound_number || ''}：出库单需要在「销售出库」页过账后才扣减库存与结转成本，
                发货通知单本身不写库存流水与凭证。
              </div>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回发货通知单数据" />}
      </Drawer>

      <Modal
        open={logisticsOpen}
        title={logistics ? '物流跟踪 · ' + logistics.number : '物流跟踪'}
        size="lg"
        onClose={closeLogistics}
        footer={(
          <>
            <Button variant="ghost" onClick={closeLogistics} disabled={logisticsBusy}>取消</Button>
            <Button variant="primary" onClick={saveLogistics} busy={logisticsBusy}>保存物流信息</Button>
          </>
        )}
      >
        {logistics ? (
          <>
            {logisticsError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{logisticsError}</div> : null}
            <FormGrid columns={2}>
              <Field label="物流状态">
                <Select value={logistics.logistics_status} onChange={(event) => setLogistics({ ...logistics, logistics_status: event.target.value })} options={LOGISTICS_OPTIONS} />
              </Field>
              <Field label="承运商"><Input value={logistics.carrier} onChange={(event) => setLogistics({ ...logistics, carrier: event.target.value })} placeholder="如 顺丰速运 / 德邦物流" /></Field>
              <Field label="运单号"><Input value={logistics.tracking_number} onChange={(event) => setLogistics({ ...logistics, tracking_number: event.target.value })} placeholder="承运商运单号" /></Field>
              <Field label="联系人"><Input value={logistics.contact} onChange={(event) => setLogistics({ ...logistics, contact: event.target.value })} placeholder="收货联系人" /></Field>
              <Field label="联系电话"><Input value={logistics.phone} onChange={(event) => setLogistics({ ...logistics, phone: event.target.value })} placeholder="收货联系电话" /></Field>
              <Field label="收货地址"><Input value={logistics.address} onChange={(event) => setLogistics({ ...logistics, address: event.target.value })} placeholder="收货地址" /></Field>
            </FormGrid>
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              物流状态与单据状态分离：发货后的发货通知单仍可更新跟踪信息，不会改变销售出库单状态。
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
