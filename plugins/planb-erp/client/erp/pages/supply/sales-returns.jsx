/**
 * 销售退货：客户退货登记、过账红冲收入与成本、反审核与查询。
 *
 * 退货单过账会把商品按成本价退回指定仓库，并生成红字收入与成本凭证；
 * 列表按状态页签筛选，退货原因参与关键字搜索（服务端把 reason 纳入 LIKE）。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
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
  { kind: 'number', key: 'qty', title: '退货数量', width: 100, min: 0 },
  { kind: 'number', key: 'price', title: '退货单价', width: 108, min: 0 },
  { kind: 'number', key: 'tax_rate', title: '税率%', width: 80, min: 0 },
  { kind: 'calc', key: 'amount', title: '金额', width: 112, align: 'right', render: (line) => money(line.amount) },
  { kind: 'calc', key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (line) => money(line.tax_amount) },
  { kind: 'calc', key: 'total', title: '价税合计', width: 112, align: 'right', render: (line) => <b className="erp-num">{money(line.total)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '退货单价', width: 108, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 110, align: 'right', render: (row) => money(row.amount) },
  { key: 'cost_price', title: '入库成本价', width: 112, align: 'right', render: (row) => money(row.cost_price) },
  { key: 'cost_amount', title: '入库成本金额', width: 122, align: 'right', render: (row) => money(Number(row.cost_price) * Number(row.qty)) },
]

export default function SalesReturnsPage() {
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

  const listQuery = useQuery('/sales/returns', { q: search, customerId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('sales-returns', setDetailId)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/sales/returns/' + detailId, {}, { enabled: detailId > 0 })

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.customers])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      date: defaultDateOf(currentPeriod), customer_id: '',
      warehouse_id: lookups.warehouses.length ? String(lookups.warehouses[0].id) : '',
      reason: '', lines: [newLine({ price: '', tax_rate: '13' })],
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

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const lineTax = sumOf(lines, 'tax_amount')
  const lineTotal = sumOf(lines, 'total')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.customer_id) { setFormError('请选择客户。'); return }
    if (!form.date) { setFormError('请选择退货日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能登记销售退货。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('退货数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/sales/returns', {
        date: form.date,
        customer_id: Number(form.customer_id),
        warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
        reason: form.reason || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          tax_rate: Number(line.tax_rate) || 0,
        })),
      })
      toast('销售退货单已创建' + (result && result.row ? '：' + result.row.number : '') + '，过账后商品退回库存', 'success')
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
      title: isPost ? '过账销售退货单' : '作废销售退货单',
      description: isPost
        ? '过账后商品按加权平均成本退回 ' + (row.warehouse_name || '仓库') + '，并生成红字收入与成本凭证。'
        : '作废将回滚退货入库数量、删除红字凭证；退回商品已被再次出库时不能作废。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      await api.post('/sales/returns/' + row.id + '/' + action)
      toast(isPost ? '销售退货单已过账' : '销售退货单已作废', 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  const removeRow = async (row) => {
    const ok = await confirm({ title: '删除销售退货单', description: '确定删除草稿 ' + row.number + ' 吗？已过账退货单请先作废。', confirmText: '删除', danger: true })
    if (!ok) return
    try {
      await api.del('/sales/returns/' + row.id)
      toast('销售退货单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量操作复用单条的过账、作废与删除接口：逐张执行，单张失败只记录不打断整批。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post' ? '过账后商品按加权平均成本退回仓库并生成红字收入与成本凭证。' : action === 'void' ? '作废将回滚退货入库数量并删除红字凭证。' : '删除草稿退货单后将不可恢复。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张销售退货单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action !== 'post',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/sales/returns/' + row.id)
        else await api.post('/sales/returns/' + row.id + '/' + action)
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
    if (!rows.length) { toast('当前筛选没有可导出的销售退货单', 'warning'); return }
    downloadCsv('销售退货-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '客户编码', '客户', '仓库', '金额', '税额', '价税合计', '退货原因', '状态'],
      rows.map((row) => [
        row.number, row.date, row.period, row.customer_code || '', row.customer_name || '', row.warehouse_name || '',
        row.amount, row.tax_amount, row.total, row.reason || '', statusLabel(row.status),
      ]))
    toast('已导出 ' + rows.length + ' 张销售退货单', 'success')
  }

  const columns = [
    { key: 'number', title: '退货单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '退货日期', width: 96, render: (row) => date(row.date) },
    { key: 'customer', title: '客户', width: 180, render: (row) => row.customer_short_name || row.customer_name || '—' },
    { key: 'warehouse_name', title: '退回仓库', width: 100, render: (row) => row.warehouse_name || '—' },
    { key: 'amount', title: '金额', width: 112, align: 'right', render: (row) => money(row.amount) },
    { key: 'tax_amount', title: '税额', width: 104, align: 'right', render: (row) => money(row.tax_amount) },
    { key: 'total', title: '价税合计', width: 116, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
    { key: 'reason', title: '退货原因', width: 200, render: (row) => row.reason ? <span title={row.reason}>{row.reason}</span> : <span className="erp-dim">—</span> },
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
  const detailCost = detailLines.reduce((sum, line) => sum + Number(line.cost_price) * Number(line.qty), 0)

  return (
    <div>
      <PageHeader
        title="销售退货"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 客户退货与红字冲销'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate} disabled={guard.currentClosed}
              title={guard.currentClosed ? '当前期间 ' + currentPeriod + ' 已结账，不能登记退货' : '新增销售退货单'}>新增退货单</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="退货金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="rotate-ccw" foot={<span>不含税金额</span>} />
        <Kpi label="税额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.tax_amount)} icon="percent" foot={<span>销项税额冲回</span>} />
        <Kpi label="价税合计" value={listQuery.loading && !listQuery.data ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>应收减少金额</span>} />
        <Kpi label="退货单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="list" foot={<span>筛选范围内单据</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、客户、退货原因" />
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
          emptyTitle="没有匹配的销售退货单"
          emptyDescription="客户退货时登记退货单，过账后库存与收入成本同步冲回。"
          emptyAction={guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增退货单</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新增销售退货单"
        subtitle="选择客户与退回仓库，填写退货明细；保存为草稿，过账后生成红字凭证。"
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />退货日期所在期间已结账，不能登记退货。</div> : null}
            <FormGrid columns={3}>
              <Field label="退货日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="客户" required>
                <Select value={form.customer_id} onChange={(event) => setForm({ ...form, customer_id: event.target.value })} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" />
              </Field>
              <Field label="退回仓库">
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="退货原因" span={3}>
                <Textarea rows={2} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="质量异常 / 规格不符 / 客户取消订单等" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>退货明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加退货明细"
              materialPatch={(material) => ({ price: material.sale_price || '', tax_rate: material.tax_rate === undefined ? '13' : String(material.tax_rate) })}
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
        title={detailRow ? detailRow.number : '销售退货单详情'}
        subtitle={detailRow ? (detailRow.customer_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取退货单'}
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
          <div className="erp-loading"><span className="erp-spinner" />正在读取退货单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '退货单号', value: detailRow.number },
              { label: '退货日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '客户', value: (detailRow.customer_code ? detailRow.customer_code + ' · ' : '') + (detailRow.customer_name || '—') },
              { label: '退回仓库', value: detailRow.warehouse_name || '—' },
              { label: '金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.total)}</b> },
              { label: '入库成本合计', value: money(detailCost) },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '退货原因', value: detailRow.reason || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>退货明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该退货单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回退货单数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="sales_return"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
