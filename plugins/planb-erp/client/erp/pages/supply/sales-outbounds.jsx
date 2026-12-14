/**
 * 销售出库：从已确认销售订单带出待发明细，过账校验库存并按加权平均结转成本。
 *
 * 列表汇总出库金额与成本金额，毛利由两者相减得到；过账 / 作废前先校验单据状态
 * 与会计期间，已结账期间的按钮禁用并提示原因。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { DocumentPickerField } from '../../document-picker.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  newLine, recalcStockLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'posted', label: '已过账' },
]

const LINE_COLUMNS = [
  { kind: 'material', title: '物料', width: 220 },
  { kind: 'calc', key: 'spec', title: '规格', width: 160, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
  { kind: 'number', key: 'qty', title: '出库数量', width: 100, min: 0 },
  { kind: 'number', key: 'price', title: '出库单价', width: 108, min: 0 },
  { kind: 'text', key: 'batch', title: '批次', width: 118 },
  { kind: 'text', key: 'serial_nos', title: '序列号', width: 186, placeholder: '逗号分隔，可空' },
  { kind: 'calc', key: 'amount', title: '金额', width: 116, align: 'right', render: (line) => <b className="erp-num">{money(line.amount)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 92, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '出库单价', width: 108, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '出库金额', width: 116, align: 'right', render: (row) => money(row.amount) },
  { key: 'cost_price', title: '单位成本', width: 108, align: 'right', render: (row) => money(row.cost_price) },
  { key: 'cost_amount', title: '成本金额', width: 116, align: 'right', render: (row) => money(row.cost_amount) },
  { key: 'batch', title: '批次', width: 110, render: (row) => row.batch || '—' },
  {
    key: 'serial_nos', title: '序列号', width: 200,
    render: (row) => (row.serial_nos
      ? <span className="erp-small" title={row.serial_nos}>{row.serial_nos}</span>
      : <span className="erp-dim">—</span>),
  },
]

const SOURCE_PICKER_COLUMNS = [
  { key: 'number', title: '订单号', width: 152, render: (row) => <span className="erp-strong">{row.number}</span> },
  { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
  { key: 'customer', title: '客户', width: 190, render: (row) => row.customer_short_name || row.customer_name || '—' },
  { key: 'total', title: '价税合计', width: 124, align: 'right', render: (row) => money(row.total) },
  { key: 'line_count', title: '明细行数', width: 88, align: 'right', render: (row) => qty(row.line_count, 0) },
]

/** 选单摘要：单号 · 客户 · 价税合计，选中后与表单字段一起显示。 */
const sourceSummaryOf = (row) => [row.number, row.customer_short_name || row.customer_name, money(row.total)]
  .filter(Boolean).join(' · ')

export default function SalesOutboundsPage() {
  const { currentPeriod, toast, confirm, refreshBootstrap } = useErp()
  const guard = usePeriodGuard()
  const lookups = useLookups({ customers: true, materials: true, warehouses: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/sales/outbounds', { q: search, customerId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const grossProfit = Number(summary.amount || 0) - Number(summary.cost_amount || 0)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('sales-outbounds', setDetailId)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/sales/outbounds/' + detailId, {}, { enabled: detailId > 0 })
  const ordersQuery = useQuery('/sales/orders', { status: 'confirmed', pageSize: 500 }, { enabled: formOpen })
  const confirmedOrders = (ordersQuery.data && Array.isArray(ordersQuery.data.rows)) ? ordersQuery.data.rows : []

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.customers])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({ date: defaultDateOf(currentPeriod), order_id: '', customer_id: '', warehouse_id: '', remark: '', lines: [newLine({ price: '', serial_nos: '' })] })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const pickOrder = async (orderId) => {
    if (!orderId) {
      setForm({ ...form, order_id: '', lines: [newLine({ price: '' })] })
      return
    }
    try {
      const order = confirmedOrders.find((row) => String(row.id) === String(orderId))
      const detail = await api.get('/sales/orders/' + orderId)
      const orderLines = Array.isArray(detail.lines) ? detail.lines : []
      const lines = orderLines
        .map((line) => {
          const remaining = Number(line.qty) - Number(line.delivered_qty || 0)
          if (remaining <= 0.004) return null
          return newLine({ material_id: String(line.material_id), qty: remaining, price: line.price, batch: '', serial_nos: '' })
        })
        .filter(Boolean)
      setForm({
        ...form,
        order_id: String(orderId),
        customer_id: order ? String(order.customer_id) : form.customer_id,
        warehouse_id: order && order.warehouse_id ? String(order.warehouse_id) : form.warehouse_id,
        lines: recalcStockLines(lines.length ? lines : [newLine({ price: '' })]),
      })
      if (!lines.length) toast('该销售订单已全部出库，没有待发数量', 'warning')
    } catch (error) {
      setFormError(error.message || '读取销售订单失败')
    }
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.customer_id) { setFormError('请选择客户。'); return }
    if (!form.warehouse_id) { setFormError('请选择出库仓库。'); return }
    if (!form.date) { setFormError('请选择出库日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新建销售出库单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('出库数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/sales/outbounds', {
        date: form.date,
        order_id: form.order_id ? Number(form.order_id) : undefined,
        customer_id: Number(form.customer_id),
        warehouse_id: Number(form.warehouse_id),
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          batch: line.batch || undefined,
          serial_nos: line.serial_nos || undefined,
        })),
      })
      toast('销售出库单已创建' + (result && result.row ? '：' + result.row.number : '') + '，请核对后过账', 'success')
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

  const runAction = async (row, action) => {
    const isPost = action === 'post'
    const ok = await confirm({
      title: isPost ? '过账销售出库单' : '作废销售出库单',
      description: isPost
        ? '过账将按加权平均成本扣减 ' + (row.warehouse_name || '仓库') + ' 库存并结转主营业务成本，生成出库成本凭证。'
        : '作废将回滚库存数量与成本、删除出库成本凭证，仅未结账期间可用。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      await api.post('/sales/outbounds/' + row.id + '/' + action)
      toast(isPost ? '销售出库单已过账' : '销售出库单已作废', 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const removeRow = async (row) => {
    const ok = await confirm({ title: '删除销售出库单', description: '确定删除草稿 ' + row.number + ' 吗？已过账单据请先作废。', confirmText: '删除', danger: true })
    if (!ok) return
    try {
      await api.del('/sales/outbounds/' + row.id)
      toast('销售出库单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量操作复用单条的过账、作废与删除接口：逐张执行，单张失败只记录不打断整批。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post' ? '过账将按加权平均成本扣减库存并结转销售成本。' : action === 'void' ? '作废将回滚库存数量与成本并删除出库成本凭证。' : '删除草稿出库单后将不可恢复。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张销售出库单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action !== 'post',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/sales/outbounds/' + row.id)
        else await api.post('/sales/outbounds/' + row.id + '/' + action)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    refreshBootstrap()
    return true
  }

  // 已结账期间的单据不进入批量队列，避免逐张因期间锁定失败。
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const drafts = list.filter((row) => row.status === 'draft' && !guard.isClosed(row.period))
    const posted = list.filter((row) => row.status === 'posted' && !guard.isClosed(row.period))
    const items = []
    if (drafts.length) items.push({ key: 'post', label: '批量过账 (' + drafts.length + ')', onClick: async () => { if (await batchAction('post', drafts, '过账')) helpers.clear() } })
    if (posted.length) items.push({ key: 'void', label: '批量作废 (' + posted.length + ')', danger: true, onClick: async () => { if (await batchAction('void', posted, '作废')) helpers.clear() } })
    if (drafts.length) items.push({ key: 'delete', label: '批量删除 (' + drafts.length + ')', danger: true, onClick: async () => { if (await batchAction('delete', drafts, '删除草稿')) helpers.clear() } })
    return items
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的销售出库单', 'warning'); return }
    downloadCsv('销售出库-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '销售订单', '客户', '仓库', '出库金额', '成本金额', '状态', '过账时间', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.order_number || '', row.customer_name || '', row.warehouse_name || '',
        row.amount, row.cost_amount, statusLabel(row.status), row.posted_at || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张销售出库单', 'success')
  }

  const columns = [
    { key: 'number', title: '出库单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '出库日期', width: 96, render: (row) => date(row.date) },
    { key: 'order_number', title: '销售订单', width: 136, render: (row) => row.order_number || <span className="erp-dim">手工出库</span> },
    { key: 'customer', title: '客户', width: 180, render: (row) => row.customer_short_name || row.customer_name || '—' },
    { key: 'warehouse_name', title: '仓库', width: 96, render: (row) => row.warehouse_name || '—' },
    { key: 'amount', title: '出库金额', width: 116, align: 'right', render: (row) => money(row.amount) },
    { key: 'cost_amount', title: '成本金额', width: 116, align: 'right', render: (row) => (Number(row.cost_amount) > 0 ? money(row.cost_amount) : <span className="erp-dim">待过账</span>) },
    {
      key: 'gross', title: '毛利', width: 112, align: 'right',
      render: (row) => (Number(row.cost_amount) > 0 ? money(Number(row.amount) - Number(row.cost_amount)) : <span className="erp-dim">—</span>),
    },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 150, align: 'center',
      render: (row) => {
        const closed = guard.isClosed(row.period)
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) },
        ]
        if (row.status === 'draft') {
          items.push({
            key: 'post', icon: 'check',
            label: closed ? row.period + ' 期间已结账，不能过账' : '过账',
            disabled: closed,
            onClick: () => runAction(row, 'post'),
          })
          items.push({
            key: 'delete', icon: 'trash', danger: true,
            label: closed ? row.period + ' 期间已结账，不能删除' : '删除草稿',
            disabled: closed,
            onClick: () => removeRow(row),
          })
        }
        if (row.status === 'posted') {
          items.push({
            key: 'void', icon: 'rotate-ccw', danger: true,
            label: closed ? row.period + ' 期间已结账，不能作废' : '作废',
            disabled: closed,
            onClick: () => runAction(row, 'void'),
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

  return (
    <div>
      <PageHeader
        title="销售出库"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 发货出库与成本结转'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate} disabled={guard.currentClosed}
              title={guard.currentClosed ? '当前期间 ' + currentPeriod + ' 已结账，不能新增销售出库单' : '新增销售出库单'}>新增出库单</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="出库金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="truck" foot={<span>按出库单价汇总</span>} />
        <Kpi label="出库成本" value={listQuery.loading && !listQuery.data ? '—' : money(summary.cost_amount)} icon="calculator" foot={<span>已过账按加权平均结转</span>} />
        <Kpi label="毛利" value={listQuery.loading && !listQuery.data ? '—' : money(grossProfit)} icon="trending-up"
          tone={grossProfit >= 0 ? 'accent' : 'warn'} foot={<span>出库金额减成本金额</span>} />
        <Kpi label="出库单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="list" foot={<span>筛选范围内单据</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、客户或备注" />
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
          emptyTitle="没有匹配的销售出库单"
          emptyDescription="从已确认的销售订单选单带入待发明细；保存后核对库存再过账。"
          emptyAction={guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增出库单</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新增销售出库单"
        subtitle="从已确认销售订单选单可带入待发数量；不选单即手工出库，直接选择客户、仓库与物料。"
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />出库日期所在期间已结账，不能保存销售出库单。</div> : null}
            <FormGrid columns={3}>
              <Field label="出库日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="源销售订单" hint="选单后带入客户、仓库与待发数量；清除选单即手工出库">
                <DocumentPickerField
                  value={form.order_id}
                  rows={confirmedOrders}
                  columns={SOURCE_PICKER_COLUMNS}
                  loading={ordersQuery.loading}
                  title="选单：确认的销售订单"
                  placeholder="手工出库（不关联订单）"
                  searchPlaceholder="搜索订单号、客户或日期"
                  emptyTitle="没有可选的销售订单"
                  emptyDescription="只有已确认的销售订单可以下推出库；先到销售订单页面确认订单，再回来选单。"
                  summaryOf={sourceSummaryOf}
                  onPick={(row) => pickOrder(row ? String(row.id) : '')}
                />
              </Field>
              <Field label="客户" required>
                <Select value={form.customer_id} onChange={(event) => setForm({ ...form, customer_id: event.target.value })} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" />
              </Field>
              <Field label="出库仓库" required>
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="备注" span={2}><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="发货说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>出库明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加出库明细"
              materialPatch={(material) => ({ price: material.sale_price || '' })}
              addPatch={() => ({ price: '', serial_nos: '' })}
              onChange={(next) => setForm({ ...form, lines: recalcStockLines(next) })}
              footer={<LinesTotal items={[{ label: '出库金额合计', value: money(lineAmount) }]} />}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              出库单保存后为草稿；过账时服务端会校验库存并按当前加权平均成本结转，库存不足会返回具体物料与可用数量。
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
              序列号按逗号或换行分隔：填写时每行个数必须等于出库数量，且只能核销当前仓库在库的序列号；草稿只存文本，
              过账后才把台账记录置为已出库。作废出库单会把本单序列号恢复在库并清空出库日期。
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '销售出库单详情'}
        subtitle={detailRow ? (detailRow.customer_name || '') + ' · ' + (detailRow.warehouse_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取单据'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>打印</Button>
            {detailRow.status === 'draft' && !detailClosed ? (
              <>
                <Button icon="trash" variant="outline" onClick={() => removeRow(detailRow)}>删除</Button>
                <Button icon="check-circle" variant="primary" onClick={() => runAction(detailRow, 'post')}>过账</Button>
              </>
            ) : null}
            {detailRow.status === 'posted' && !detailClosed ? (
              <Button icon="rotate-ccw" variant="warning" onClick={() => runAction(detailRow, 'void')}>作废</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取出库单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '出库单号', value: detailRow.number },
              { label: '出库日期', value: date(detailRow.date) },
              { label: '源订单', value: detailRow.order_number || '手工出库' },
              { label: '客户', value: (detailRow.customer_code ? detailRow.customer_code + ' · ' : '') + (detailRow.customer_name || '—') },
              { label: '出库仓库', value: detailRow.warehouse_name || '—' },
              { label: '出库金额', value: money(detailRow.amount) },
              { label: '成本金额', value: money(detailRow.cost_amount) },
              { label: '过账时间', value: detailRow.posted_at || '未过账' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>出库明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false}
              summary={[{ label: '出库金额', value: money(detailRow.amount) }, { label: '成本金额', value: money(detailRow.cost_amount) }]} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该出库单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回出库单数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="sales_outbound"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
