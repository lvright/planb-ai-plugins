/**
 * 采购发票：到票登记、过账冲暂估并生成应付单、作废与查询。
 *
 * 过账会把暂估应付冲回、按票面税额确认进项税，并生成应付单号；
 * 列表与详情都会展示应付单号，方便直接跳转应付管理跟踪付款。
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
import { useActionGate } from '../../action-visibility.js'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { DocumentPickerField } from '../../document-picker.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  newLine, recalcOrderLines, sumOf, useLookups, usePeriodGuard,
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
  { kind: 'number', key: 'qty', title: '数量', width: 96, min: 0 },
  { kind: 'number', key: 'price', title: '进价', width: 108, min: 0 },
  { kind: 'number', key: 'tax_rate', title: '税率%', width: 80, min: 0 },
  { kind: 'calc', key: 'amount', title: '金额', width: 112, align: 'right', render: (line) => money(line.amount) },
  { kind: 'calc', key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (line) => money(line.tax_amount) },
  { kind: 'calc', key: 'total', title: '价税合计', width: 112, align: 'right', render: (line) => <b className="erp-num">{money(line.total)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || row.name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '进价', width: 104, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 110, align: 'right', render: (row) => money(row.amount) },
  { key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (row) => money(row.tax_amount) },
  { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
]

const SOURCE_PICKER_COLUMNS = [
  { key: 'number', title: '订单号', width: 152, render: (row) => <span className="erp-strong">{row.number}</span> },
  { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
  { key: 'supplier', title: '供应商', width: 190, render: (row) => row.supplier_short_name || row.supplier_name || '—' },
  { key: 'total', title: '价税合计', width: 124, align: 'right', render: (row) => money(row.total) },
  { key: 'line_count', title: '明细行数', width: 88, align: 'right', render: (row) => qty(row.line_count, 0) },
]

/** 选单摘要：单号 · 供应商 · 价税合计，选中后与表单字段一起显示。 */
const sourceSummaryOf = (row) => [row.number, row.supplier_short_name || row.supplier_name, money(row.total)]
  .filter(Boolean).join(' · ')

export default function PurchaseInvoicesPage() {
  const { currentPeriod, toast, confirm, refreshBootstrap, navigate } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const canCreate = canWrite && !guard.currentClosed
  // 关联采购订单关闭后不能过账；已付款核销的发票不能作废，均由宿主返回字段判定
  const orderPostable = (row) => !row || !row.order_id || row.order_status === undefined || row.order_status === 'confirmed'
  const voidable = (row) => Boolean(row) && row.voidable !== 0 && row.voidable !== false
  const canPost = (row) => allow({ statuses: ['draft'], when: orderPostable }, row)
  const canDelete = (row) => allow({ statuses: ['draft'] }, row)
  const canVoid = (row) => allow({ statuses: ['posted'], when: voidable }, row)
  const lookups = useLookups({ suppliers: true, materials: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [supplierId, setSupplierId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/purchase/invoices', { q: search, supplierId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('purchase-invoices', setDetailId)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/purchase/invoices/' + detailId, {}, { enabled: detailId > 0 })
  const ordersQuery = useQuery('/purchase/orders', { status: 'confirmed', pageSize: 500 }, { enabled: formOpen })
  const confirmedOrders = (ordersQuery.data && Array.isArray(ordersQuery.data.rows)) ? ordersQuery.data.rows : []

  const supplierOptions = useMemo(() => labelOptions(lookups.suppliers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.suppliers])
  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({ order_id: '', supplier_id: '', date: defaultDateOf(currentPeriod), remark: '', lines: [newLine({ price: '' })] })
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
      const detail = await api.get('/purchase/orders/' + orderId)
      const orderLines = Array.isArray(detail.lines) ? detail.lines : []
      const lines = orderLines
        .map((line) => {
          const remaining = Number(line.qty) - Number(line.invoiced_qty || 0)
          if (remaining <= 0.004) return null
          return newLine({ material_id: String(line.material_id), qty: remaining, price: line.price, tax_rate: line.tax_rate })
        })
        .filter(Boolean)
      setForm({
        ...form,
        order_id: String(orderId),
        supplier_id: order ? String(order.supplier_id) : form.supplier_id,
        lines: recalcOrderLines(lines.length ? lines : [newLine({ price: '' })]),
      })
      if (!lines.length) toast('该采购订单已全部开票，没有可开票数量', 'warning')
    } catch (error) {
      setFormError(error.message || '读取采购订单失败')
    }
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.supplier_id) { setFormError('请选择供应商。'); return }
    if (!form.date) { setFormError('请选择发票日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能登记采购发票。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('发票数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/purchase/invoices', {
        date: form.date,
        order_id: form.order_id ? Number(form.order_id) : undefined,
        supplier_id: Number(form.supplier_id),
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          tax_rate: Number(line.tax_rate) || 0,
        })),
      })
      toast('采购发票已创建' + (result && result.row ? '：' + result.row.number : '') + '，过账后生成应付单', 'success')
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
      title: isPost ? '过账采购发票' : '作废采购发票',
      description: isPost
        ? '过账将冲回暂估应付、确认进项税额并生成应付单，之后可在应付管理跟踪付款；不重复增加库存。'
        : '作废将删除应付单、进项税台账与凭证；已付款核销的发票需要先取消付款单。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      const result = await api.post('/purchase/invoices/' + row.id + '/' + action)
      const payable = result && result.row ? result.row.payable_number : ''
      toast(isPost ? '采购发票已过账' + (payable ? '，应付单号 ' + payable : '') : '采购发票已作废', 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const removeRow = async (row) => {
    const ok = await confirm({ title: '删除采购发票', description: '确定删除草稿发票 ' + row.number + ' 吗？已过账发票请先作废。', confirmText: '删除', danger: true })
    if (!ok) return
    try {
      await api.del('/purchase/invoices/' + row.id)
      toast('采购发票已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量操作复用单条的过账、作废与删除接口：逐张执行，单张失败只记录不打断整批。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post' ? '过账将冲回暂估、确认进项税额并生成应付单。' : action === 'void' ? '作废将删除应付单、进项税台账与凭证。' : '删除草稿发票后将不可恢复。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张采购发票逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action !== 'post',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/purchase/invoices/' + row.id)
        else await api.post('/purchase/invoices/' + row.id + '/' + action)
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
    const postable = list.filter(canPost)
    const deletable = list.filter(canDelete)
    const posted = list.filter(canVoid)
    const items = []
    if (postable.length) items.push({ key: 'post', label: '批量过账 (' + postable.length + ')', onClick: async () => { if (await batchAction('post', postable, '过账')) helpers.clear() } })
    if (posted.length) items.push({ key: 'void', label: '批量作废 (' + posted.length + ')', danger: true, onClick: async () => { if (await batchAction('void', posted, '作废')) helpers.clear() } })
    if (deletable.length) items.push({ key: 'delete', label: '批量删除 (' + deletable.length + ')', danger: true, onClick: async () => { if (await batchAction('delete', deletable, '删除草稿')) helpers.clear() } })
    return items
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的采购发票', 'warning'); return }
    downloadCsv('采购发票-' + defaultDateOf(currentPeriod) + '.csv',
      ['发票单号', '开票日期', '期间', '采购订单', '供应商编码', '供应商', '金额', '税额', '价税合计', '应付单号', '状态'],
      rows.map((row) => [
        row.number, row.date, row.period, row.order_number || '', row.supplier_code || '', row.supplier_name || '',
        row.amount, row.tax_amount, row.total, row.payable_number || '', statusLabel(row.status),
      ]))
    toast('已导出 ' + rows.length + ' 张采购发票', 'success')
  }

  const columns = [
    { key: 'number', title: '发票单号', width: 148, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '开票日期', width: 96, render: (row) => date(row.date) },
    { key: 'order_number', title: '采购订单', width: 136, render: (row) => row.order_number || <span className="erp-dim">手工开票</span> },
    { key: 'supplier', title: '供应商', width: 180, render: (row) => row.supplier_short_name || row.supplier_name || '—' },
    { key: 'amount', title: '金额', width: 112, align: 'right', render: (row) => money(row.amount) },
    { key: 'tax_amount', title: '税额', width: 104, align: 'right', render: (row) => money(row.tax_amount) },
    { key: 'total', title: '价税合计', width: 116, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    {
      key: 'payable_number', title: '应付单号', width: 140,
      render: (row) => (row.payable_number ? <span className="erp-link" onClick={(event) => { event.stopPropagation(); navigate('payables') }}>{row.payable_number}</span> : <span className="erp-dim">过账后生成</span>),
    },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 150, align: 'center',
      render: (row) => {
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) },
        ]
        if (canPost(row)) items.push({ key: 'post', icon: 'check', label: '过账并生成应付', onClick: () => runAction(row, 'post') })
        if (canDelete(row)) items.push({ key: 'delete', icon: 'trash', danger: true, label: '删除草稿', onClick: () => removeRow(row) })
        if (canVoid(row)) {
          items.push({ key: 'void', icon: 'rotate-ccw', danger: true, label: '作废', onClick: () => runAction(row, 'void') })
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
        title="采购发票"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 到票冲暂估与应付确认'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增采购发票">新增发票</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="采购金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="receipt" foot={<span>不含税成本</span>} />
        <Kpi label="进项税额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.tax_amount)} icon="percent" foot={<span>可抵扣进项</span>} />
        <Kpi label="价税合计" value={listQuery.loading && !listQuery.data ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>过账后形成应付</span>} />
        <Kpi label="发票张数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="list" foot={<span>筛选范围内发票</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索发票单号、订单、供应商" />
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
          emptyTitle="没有匹配的采购发票"
          emptyDescription="到票时从已确认采购订单选单开票，或不选单手工登记；过账后冲回暂估并确认应付。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增发票</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新增采购发票"
        subtitle="从已确认采购订单选单可带入可开票数量；保存为草稿，过账后生成应付单与进项税凭证。"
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />发票日期所在期间已结账，不能登记采购发票。</div> : null}
            <FormGrid columns={3}>
              <Field label="发票日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="源采购订单" hint="选单后按订单剩余可开票数量带出明细；清除选单即手工开票">
                <DocumentPickerField
                  value={form.order_id}
                  rows={confirmedOrders}
                  columns={SOURCE_PICKER_COLUMNS}
                  loading={ordersQuery.loading}
                  title="选单：确认的采购订单"
                  placeholder="手工开票（不关联订单）"
                  searchPlaceholder="搜索订单号、供应商或日期"
                  emptyTitle="没有可选的采购订单"
                  emptyDescription="只有已确认的采购订单可以下推开票；先到采购订单页面确认订单，再回来选单。"
                  summaryOf={sourceSummaryOf}
                  onPick={(row) => pickOrder(row ? String(row.id) : '')}
                />
              </Field>
              <Field label="供应商" required>
                <Select value={form.supplier_id} onChange={(event) => setForm({ ...form, supplier_id: event.target.value })} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="请选择供应商" />
              </Field>
              <Field label="备注" span={3}><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="发票说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>发票明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加发票明细"
              materialPatch={(material) => ({ price: material.purchase_price || '', tax_rate: material.tax_rate === undefined ? '13' : String(material.tax_rate) })}
              addPatch={() => ({ price: '', tax_rate: '13' })}
              onChange={(next) => setForm({ ...form, lines: recalcOrderLines(next) })}
              footer={(
                <LinesTotal items={[
                  { label: '金额', value: money(lineAmount) },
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
        title={detailRow ? detailRow.number : '采购发票详情'}
        subtitle={detailRow ? (detailRow.supplier_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取发票'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>打印</Button>
            {canDelete(detailRow) ? <Button icon="trash" variant="outline" onClick={() => removeRow(detailRow)}>删除</Button> : null}
            {canPost(detailRow) ? <Button icon="check-circle" variant="primary" onClick={() => runAction(detailRow, 'post')}>过账并生成应付</Button> : null}
            {canVoid(detailRow) ? (
              <Button icon="rotate-ccw" variant="warning" onClick={() => runAction(detailRow, 'void')}>作废</Button>
            ) : null}
            {detailRow.status === 'posted' && detailRow.payable_number ? (
              <Button icon="credit-card" onClick={() => { setDetailId(0); navigate('payables') }}>查看应付单</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取发票…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '发票单号', value: detailRow.number },
              { label: '发票日期', value: date(detailRow.date) },
              { label: '源订单', value: detailRow.order_number || '手工开票' },
              { label: '供应商', value: (detailRow.supplier_code ? detailRow.supplier_code + ' · ' : '') + (detailRow.supplier_name || '—') },
              { label: '金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
              { label: '应付单号', value: detailRow.payable_number || '过账后生成' },
              { label: '过账时间', value: detailRow.posted_at || '未过账' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>发票明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该发票只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回发票数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="purchase_invoice"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
