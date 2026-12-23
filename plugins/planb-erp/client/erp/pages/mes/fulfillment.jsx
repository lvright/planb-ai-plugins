/**
 * 订单履约：销售订单的生产 / 发货进度、采购订单到货进度与发货登记。
 *
 * 数据取 /mes/fulfillment 聚合结果，发货登记写 mes_shipments（只做履约留痕，不改库存与凭证）；
 * 发货数量按销售订单累计，用于判断订单是否已全部发出。
 */
import React from 'react'
import { api } from '../../api.js'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, PageHeader,
  Pagination, RowActions, Section, Select, StatusBadge, Tabs, Textarea,
} from '../../ui.jsx'
import { useFocusDetail } from '../../focus.js'
import { Icon } from '../../icons.jsx'
import { date, money, qty } from '../../format.js'
import { useActionGate } from '../../action-visibility.js'
import { ClosedPeriodNotice, todayText, usePeriodGuard } from '../supply/kit.jsx'

function purchaseStatusLabel(status) {
  const map = { draft: '草稿', confirmed: '已确认', partial: '部分到货', received: '已入库', closed: '已关闭', void: '已作废' }
  return map[status] || status || '—'
}

function salesOrderClosedOf(guard, row) {
  if (!row) return false
  const period = row.period || (row.date ? String(row.date).slice(0, 7) : '')
  return guard.isClosed(period)
}

export default function MesFulfillmentPage() {
  const { toast, confirm } = useErp()
  const guard = usePeriodGuard()
  // 订单期间或当前期间已结账、无写权限、订单未确认或已发完时，登记发货入口整体隐藏。
  const { allow, canWrite } = useActionGate({
    closedOf: (row) => salesOrderClosedOf(guard, row) || guard.currentClosed,
  })
  const [tab, setTab] = React.useState('sales')
  const [shipPage, setShipPage] = React.useState(1)
  const [shipPageSize, setShipPageSize] = React.useState(20)
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [form, setForm] = React.useState(null)
  const [error, setError] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [shipmentDetail, setShipmentDetail] = React.useState(null)

  const query = useQuery('/mes/fulfillment')
  const shipmentsQuery = useQuery('/mes/shipments', { page: shipPage, pageSize: shipPageSize })
  const data = query.data || {}
  const sales = Array.isArray(data.sales) ? data.sales : []
  const purchases = Array.isArray(data.purchases) ? data.purchases : []
  const summary = data.summary || {}
  const shipments = (shipmentsQuery.data && Array.isArray(shipmentsQuery.data.rows)) ? shipmentsQuery.data.rows : []
  const shipmentsTotal = shipmentsQuery.data ? Number(shipmentsQuery.data.total) || 0 : 0
  const loading = query.loading && !query.data
  const shipRule = (row) => allow({
    statuses: ['confirmed'],
    when: (item) => Number(item.ordered_qty || 0) - Number(item.shipped_qty || 0) > 0.004,
  }, row)
  const salesOptions = sales
    .filter((row) => shipRule(row))
    .map((row) => ({
      value: String(row.id),
      label: (row.number || '') + ' · ' + (row.customer_name || '客户') + ' · ' + money(row.total),
    }))
  const canShipAny = salesOptions.length > 0
  const shipDateClosed = Boolean(form && form.date) && guard.isClosed(String(form.date).slice(0, 7))
  const canSaveShipment = canWrite && Boolean(form) && !shipDateClosed

  // 追溯 / 上下查深链：按单号或主键定位发货记录，打开只读详情抽屉
  useFocusDetail('mes-fulfillment', async (id, focus) => {
    try {
      const keyword = focus && focus.number ? String(focus.number) : ''
      let rows = []
      if (keyword) {
        const matched = await api.get('/mes/shipments', { q: keyword, page: 1, pageSize: 50 })
        rows = Array.isArray(matched.rows) ? matched.rows : []
      }
      let row = rows.find((item) => Number(item.id) === Number(id))
      if (!row) {
        const all = await api.get('/mes/shipments', { page: 1, pageSize: 500 })
        row = (Array.isArray(all.rows) ? all.rows : []).find((item) => Number(item.id) === Number(id))
      }
      if (row) setShipmentDetail(row)
      else toast('未找到发货记录' + (keyword ? '：' + keyword : ''), 'warning')
    } catch (focusError) {
      toast('读取发货记录失败：' + (focusError && focusError.message ? focusError.message : '请稍后重试'), 'danger')
    }
  })

  const openShipment = (row) => {
    if (guard.currentClosed) {
      toast('当前期间 ' + guard.currentPeriod + ' 已结账，不能登记发货', 'warning')
      return
    }
    setForm({
      sales_order_id: row ? String(row.id) : '',
      date: todayText(),
      qty: row ? String(Math.max(0, Number(row.ordered_qty || 0) - Number(row.shipped_qty || 0))) : '',
      amount: '',
      carrier: '',
      tracking_no: '',
      remark: '',
    })
    setError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setForm(null)
    setError('')
  }

  const changeSalesOrder = (value) => {
    const picked = sales.find((row) => String(row.id) === String(value))
    setForm({
      ...form,
      sales_order_id: value,
      qty: picked ? String(Math.max(0, Number(picked.ordered_qty || 0) - Number(picked.shipped_qty || 0))) : form.qty,
    })
  }

  const submitShipment = async () => {
    if (!canWrite) { setError('当前操作员没有业务单据写权限，不能登记发货。'); return }
    if (guard.currentClosed) { setError('当前期间 ' + guard.currentPeriod + ' 已结账，不能登记发货。'); return }
    if (!form.sales_order_id) { setError('请选择销售订单。'); return }
    const picked = sales.find((row) => String(row.id) === String(form.sales_order_id)) || null
    if (!picked || !shipRule(picked)) { setError('该销售订单当前不可登记发货：仅已确认、未发完且期间未结账的订单可以登记。'); return }
    if (!(Number(form.qty) > 0)) { setError('发货数量必须大于零。'); return }
    if (!form.date) { setError('请选择发货日期。'); return }
    const datePeriod = String(form.date).slice(0, 7)
    if (guard.isClosed(datePeriod)) { setError(datePeriod + ' 期间已结账，不能登记发货。'); return }
    setBusy(true)
    setError('')
    try {
      const response = await api.post('/mes/shipments', {
        sales_order_id: Number(form.sales_order_id),
        date: form.date,
        qty: Number(form.qty),
        amount: form.amount === '' ? undefined : Number(form.amount),
        carrier: form.carrier || undefined,
        tracking_no: form.tracking_no || undefined,
        remark: form.remark || undefined,
      })
      const number = response && response.row ? response.row.number : ''
      toast('发货记录已登记' + (number ? '：' + number : ''), 'success')
      setDrawerOpen(false)
      setForm(null)
      query.reload()
      shipmentsQuery.reload()
    } catch (submitError) {
      setError(submitError.message || '发货登记失败')
    } finally {
      setBusy(false)
    }
  }

  // 批量登记发货复用单条接口：按各销售订单未发数量与今天日期逐张登记，汇总失败项。
  const batchShip = async (rowsToRun) => {
    const ok = await confirm({
      title: '批量登记发货',
      description: '将按各销售订单的未发数量（订单数量 - 已发数量）与今天日期逐张登记发货，金额按订单比例计算。发货记录只做履约留痕，不改库存与凭证。',
      confirmText: '批量登记发货',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      const remaining = Math.round((Number(row.ordered_qty || 0) - Number(row.shipped_qty || 0)) * 100) / 100
      try {
        await api.post('/mes/shipments', { sales_order_id: Number(row.id), date: todayText(), qty: remaining })
        success += 1
      } catch (submitError) {
        failures.push((row.number || '') + '：' + (submitError.message || '失败'))
      }
    }
    toast(success ? '批量发货登记完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量发货登记失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    query.reload()
    shipmentsQuery.reload()
    return true
  }

  // 仅已确认、有未发数量且订单期间与当前期间未结账的订单进入批量队列；日期所在期间已结账时不提供批量入口。
  const salesBatchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (guard.isClosed(todayText().slice(0, 7))) return []
    const shippable = list.filter((row) => shipRule(row))
    if (!shippable.length) return []
    return [{ key: 'ship', label: '批量登记发货 (' + shippable.length + ')', onClick: async () => { if (await batchShip(shippable)) helpers.clear() } }]
  }

  const salesRowActions = (row) => {
    if (!shipRule(row)) return []
    return [{ key: 'ship', icon: 'truck', label: '登记发货', onClick: () => openShipment(row) }]
  }

  const salesColumns = [
    { key: 'number', title: '销售订单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '下单日期', width: 94, render: (row) => date(row.date) },
    { key: 'customer_name', title: '客户', width: 164, render: (row) => row.customer_name || '—' },
    { key: 'total', title: '订单金额', width: 118, align: 'right', render: (row) => money(row.total) },
    { key: 'ordered_qty', title: '订单数量', width: 92, align: 'right', render: (row) => qty(row.ordered_qty) },
    { key: 'produced_qty', title: '已生产', width: 86, align: 'right', render: (row) => qty(row.produced_qty) },
    { key: 'shipped_qty', title: '已发货', width: 86, align: 'right', render: (row) => qty(row.shipped_qty) },
    { key: 'status', title: '状态', width: 88, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', title: '操作', width: 64, align: 'center', render: (row) => <RowActions items={salesRowActions(row)} /> },
  ]

  const purchaseColumns = [
    { key: 'number', title: '采购订单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '下单日期', width: 94, render: (row) => date(row.date) },
    { key: 'supplier_name', title: '供应商', width: 164, render: (row) => row.supplier_name || '—' },
    { key: 'total', title: '订单金额', width: 118, align: 'right', render: (row) => money(row.total) },
    { key: 'ordered_qty', title: '订单数量', width: 92, align: 'right', render: (row) => qty(row.ordered_qty) },
    { key: 'arrived_qty', title: '已到货', width: 96, align: 'right', render: (row) => qty(row.arrived_qty) },
    { key: 'status', title: '状态', width: 88, render: (row) => <Badge tone="neutral">{purchaseStatusLabel(row.status)}</Badge> },
  ]

  const shipmentColumns = [
    { key: 'number', title: '发货单号', width: 132, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '发货日期', width: 96, render: (row) => date(row.date) },
    { key: 'sales_order', title: '销售订单', width: 138, render: (row) => row.sales_order_number || row.order_number || (row.sales_order_id ? '#' + row.sales_order_id : '—') },
    { key: 'customer_name', title: '客户', width: 150, render: (row) => row.customer_name || '—' },
    { key: 'qty', title: '发货数量', width: 92, align: 'right', render: (row) => qty(row.qty) },
    { key: 'amount', title: '发货金额', width: 112, align: 'right', render: (row) => (row.amount === undefined || row.amount === null || Number(row.amount) === 0 ? <span className="erp-dim">—</span> : money(row.amount)) },
    { key: 'carrier', title: '承运商', width: 108, render: (row) => row.carrier || '—' },
    { key: 'tracking_no', title: '运单号', width: 138, render: (row) => row.tracking_no || '—' },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const tabItems = [
    { key: 'sales', label: '销售履约', count: sales.length },
    { key: 'purchases', label: '采购履约', count: purchases.length },
  ]

  return (
    <div>
      <PageHeader
        title="订单履约"
        subtitle="销售订单生产 / 发货进度、采购订单到货进度与发货留痕"
        actions={(
          <>
            {canShipAny ? <Button icon="truck" variant="primary" onClick={() => openShipment(null)}>登记发货</Button> : null}
            <Button icon="refresh" onClick={() => { query.reload(); shipmentsQuery.reload() }}>刷新</Button>
          </>
        )}
      />

      <ClosedPeriodNotice period={guard.currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="销售未履约" value={loading ? '—' : qty(summary.salesOpen, 0)} icon="shopping-cart" foot={<span>未全部发货的销售订单数</span>} />
        <Kpi label="销售已发货" value={loading ? '—' : qty(summary.salesShipped, 0)} icon="truck" tone="accent" foot={<span>已有发货记录的销售订单数</span>} />
        <Kpi label="采购未到货" value={loading ? '—' : qty(summary.purchaseOpen, 0)} icon="clipboard" foot={<span>未全部到货的采购订单数</span>} />
        <Kpi label="采购已入库" value={loading ? '—' : qty(summary.purchaseArrived, 0)} icon="package" foot={<span>已有到货的采购订单数</span>} />
        <Kpi label="累计发货数量" value={loading ? '—' : qty(summary.shipmentQty)} icon="activity" foot={<span>发货记录数量合计（件）</span>} />
      </div>

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={tab} onChange={setTab} />
      </div>

      {tab === 'sales' ? (
        <>
          <Section
            title="销售订单履约"
            icon="shopping-cart"
            extra={<span className="erp-muted">已生产按工单完工数量、已发货按发货记录累计</span>}
            flush
          >
            <DataTable
              dense
              rows={sales}
              rowKey="id"
              columns={salesColumns}
              loading={query.loading}
              batchActions={salesBatchActions}
              emptyTitle="没有销售订单"
              emptyDescription="销售订单维护在供应链模块；这里按订单查看生产与发货进度。"
            />
          </Section>

          <div style={{ height: 12 }} />

          <Section
            title="发货记录"
            icon="truck"
            extra={canShipAny ? <Button size="xs" variant="link" onClick={() => openShipment(null)}>登记发货</Button> : null}
            flush
          >
            <DataTable
              dense
              rows={shipments}
              rowKey="id"
              columns={shipmentColumns}
              loading={shipmentsQuery.loading}
              error={shipmentsQuery.error}
              footer={shipmentsTotal > 0 ? <Pagination page={shipPage} pageSize={shipPageSize} total={shipmentsTotal} onChange={setShipPage} onPageSizeChange={(size) => { setShipPageSize(size); setShipPage(1) }} /> : undefined}
              emptyTitle="还没有发货记录"
              emptyDescription={canShipAny ? '点击「登记发货」为销售订单做履约留痕；发货不会自动扣减库存。' : '当前没有可登记发货的销售订单：仅已确认、未发完且订单期间未结账的销售订单可以登记发货。'}
              emptyAction={canShipAny ? <Button size="sm" variant="primary" icon="truck" onClick={() => openShipment(null)}>登记发货</Button> : undefined}
            />
          </Section>
        </>
      ) : (
        <Section
          title="采购订单到货"
          icon="clipboard"
          extra={<span className="erp-muted">到货数量按已过账采购入库累计</span>}
          flush
        >
          <DataTable
            dense
            rows={purchases}
            rowKey="id"
            columns={purchaseColumns}
            loading={query.loading}
            emptyTitle="没有采购订单"
            emptyDescription="采购订单维护在供应链模块；采购入库过账后这里显示累计到货数量。"
            emptyAction={<Button size="sm" onClick={() => { setTab('sales') }}>查看销售履约</Button>}
          />
        </Section>
      )}

      <Drawer
        open={drawerOpen}
        title="登记发货"
        subtitle="对销售订单做履约留痕，不改变库存与总账；实际出库请在销售出库单办理。"
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            {canSaveShipment ? <Button variant="primary" icon="truck" onClick={submitShipment} busy={busy}>保存发货记录</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
            {shipDateClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />{String(form.date || '').slice(0, 7)} 期间已结账，请改选未结账期间的发货日期。</div> : null}
            <FormGrid columns={2}>
              <Field label="销售订单" required span={2}>
                <Select value={form.sales_order_id} onChange={(event) => changeSalesOrder(event.target.value)} options={salesOptions} placeholder={salesOptions.length ? '请选择销售订单' : '没有可发货的销售订单'} />
              </Field>
              <Field label="发货日期" required>
                <Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </Field>
              <Field label="发货数量" required hint="按订单数量与已发货数量估算，可手工调整">
                <Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} inputMode="decimal" min="0" step="1" />
              </Field>
              <Field label="发货金额" hint="可选；留空表示按实物发货不登记金额">
                <Input type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} inputMode="decimal" min="0" step="0.01" placeholder="0.00" />
              </Field>
              <Field label="承运商">
                <Input value={form.carrier} onChange={(event) => setForm({ ...form, carrier: event.target.value })} placeholder="如 顺丰 / 专线物流" />
              </Field>
              <Field label="运单号">
                <Input value={form.tracking_no} onChange={(event) => setForm({ ...form, tracking_no: event.target.value })} placeholder="物流单号" />
              </Field>
              <Field label="备注" span={2}>
                <Textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} rows={2} placeholder="如：随货附检验报告" />
              </Field>
            </FormGrid>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(shipmentDetail)}
        title={shipmentDetail ? '发货记录 ' + (shipmentDetail.number || '') : '发货记录详情'}
        subtitle="MES 发货履约记录（只读，来自上下查 / 追溯）"
        onClose={() => setShipmentDetail(null)}
        footer={<Button variant="ghost" onClick={() => setShipmentDetail(null)}>关闭</Button>}
      >
        {shipmentDetail ? (
          <DescriptionList items={[
            { label: '发货单号', value: <span className="erp-strong">{shipmentDetail.number || '—'}</span> },
            { label: '销售订单', value: shipmentDetail.sales_order_number || '—' },
            { label: '客户', value: shipmentDetail.customer_name || '—' },
            { label: '发货日期', value: date(shipmentDetail.date) },
            { label: '发货数量', value: qty(shipmentDetail.qty) },
            { label: '发货金额', value: money(shipmentDetail.amount) },
            { label: '承运商', value: shipmentDetail.carrier || '—' },
            { label: '运单号', value: shipmentDetail.tracking_no || '—' },
            { label: '状态', value: <StatusBadge status={shipmentDetail.status} /> },
            { label: '备注', value: shipmentDetail.remark || '—' },
          ]} />
        ) : null}
      </Drawer>

      <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
        发货登记只写 mes_shipments，用于订单履约与对账留痕；销售出库、收入凭证仍由供应链销售出库 / 发票单据完成。
      </div>
    </div>
  )
}
