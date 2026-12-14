/**
 * 调拨单：仓库间移库，过账时调出仓按加权平均成本出库、调入仓按同额入库。
 *
 * 调拨在库存内部移动，不生成会计凭证；过账前校验调出仓库存，作废时逆回双仓。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  newLine, recalcCostLines, sumOf, useLookups, usePeriodGuard,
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
  { kind: 'number', key: 'qty', title: '调拨数量', width: 100, min: 0 },
  { kind: 'number', key: 'cost_price', title: '单位成本', width: 110, min: 0 },
  { kind: 'calc', key: 'cost_amount', title: '调拨金额', width: 118, align: 'right', render: (line) => <b className="erp-num">{money(line.cost_amount)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
  { key: 'cost_price', title: '单位成本', width: 110, align: 'right', render: (row) => money(row.cost_price) },
  { key: 'cost_amount', title: '调拨金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.cost_amount)}</b> },
]

export default function InventoryTransfersPage() {
  const { currentPeriod, toast, confirm } = useErp()
  const guard = usePeriodGuard()
  const lookups = useLookups({ materials: true, warehouses: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/inventory/transfers', { q: search, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const pageAmount = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/inventory/transfers/' + detailId, {}, { enabled: detailId > 0 })

  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.code + ' ' + row.name), [lookups.warehouses])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      date: defaultDateOf(currentPeriod),
      from_warehouse_id: lookups.warehouses.length ? String(lookups.warehouses[0].id) : '',
      to_warehouse_id: lookups.warehouses.length > 1 ? String(lookups.warehouses[1].id) : '',
      remark: '', lines: [newLine({ price: '' })],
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
  const lineAmount = sumOf(lines, 'cost_amount')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.from_warehouse_id || !form.to_warehouse_id) { setFormError('请选择调出仓库与调入仓库。'); return }
    if (form.from_warehouse_id === form.to_warehouse_id) { setFormError('调出仓库与调入仓库不能相同。'); return }
    if (!form.date) { setFormError('请选择调拨日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新建调拨单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('调拨数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/inventory/transfers', {
        date: form.date,
        from_warehouse_id: Number(form.from_warehouse_id),
        to_warehouse_id: Number(form.to_warehouse_id),
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          cost_price: Number(line.cost_price) || 0,
        })),
      })
      toast('调拨单已创建' + (result && result.row ? '：' + result.row.number : '') + '，过账后完成双仓移库', 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runAction = async (row, action) => {
    const isPost = action === 'post'
    const ok = await confirm({
      title: isPost ? '过账调拨单' : '作废调拨单',
      description: isPost
        ? '过账将从 ' + (row.from_warehouse_name || '调出仓') + ' 扣减库存并增加到 ' + (row.to_warehouse_name || '调入仓') + '，调拨金额按调出仓加权平均成本结转。'
        : '作废将逆回调出仓与调入仓数量，仅未结账期间可用。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      await api.post('/inventory/transfers/' + row.id + '/' + action)
      toast(isPost ? '调拨单已过账' : '调拨单已作废', 'success')
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  // 批量操作复用单条的过账 / 作废接口：逐张执行并汇总失败项；调拨单没有删除接口。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post'
      ? '过账将完成调出仓扣减与调入仓入库，并按调出仓加权平均成本结转。'
      : '作废将逆回调出仓与调入仓数量。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张调拨单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action === 'void',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/inventory/transfers/' + row.id + '/' + action)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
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
    return items
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的调拨单', 'warning'); return }
    downloadCsv('调拨单-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '调出仓库', '调入仓库', '行数', '调拨金额', '状态', '过账时间', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.from_warehouse_name || '', row.to_warehouse_name || '',
        row.line_count || 0, row.amount, statusLabel(row.status), row.posted_at || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张调拨单', 'success')
  }

  const columns = [
    { key: 'number', title: '调拨单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '调拨日期', width: 96, render: (row) => date(row.date) },
    {
      key: 'from_to', title: '调出 → 调入', width: 240,
      render: (row) => (
        <span>
          {row.from_warehouse_name || '—'}
          <span className="erp-dim" style={{ margin: '0 6px' }}>→</span>
          <span className="erp-strong">{row.to_warehouse_name || '—'}</span>
        </span>
      ),
    },
    { key: 'line_count', title: '行数', width: 60, align: 'right', render: (row) => row.line_count || 0 },
    { key: 'amount', title: '调拨金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'posted_at', title: '过账时间', width: 138, render: (row) => (row.posted_at ? <span className="erp-small erp-muted">{row.posted_at}</span> : <span className="erp-dim">—</span>) },
    {
      key: 'actions', title: '操作', width: 112, align: 'center',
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
        title="调拨单"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 仓库之间移库与线边仓补料'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate} disabled={guard.currentClosed}
              title={guard.currentClosed ? '当前期间 ' + currentPeriod + ' 已结账，不能新增调拨单' : '新增调拨单'}>新增调拨单</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="单据数" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="arrow-right" foot={<span>筛选范围内调拨单</span>} />
        <Kpi label="本页调拨金额" value={listQuery.loading && !listQuery.data ? '—' : money(pageAmount)} icon="wallet" tone="accent" foot={<span>按调出仓成本汇总</span>} />
        <Kpi label="本页草稿" value={listQuery.loading && !listQuery.data ? '—' : qty(rows.filter((row) => row.status === 'draft').length, 0)} icon="file-text" foot={<span>待核对过账</span>} />
        <Kpi label="本页已过账" value={listQuery.loading && !listQuery.data ? '—' : qty(rows.filter((row) => row.status === 'posted').length, 0)} icon="check-circle" foot={<span>库存已移动</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、物料或备注" />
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
          emptyTitle="没有匹配的调拨单"
          emptyDescription="仓间移库时填写调拨单，过账后调出仓与调入仓库存同步变化。"
          emptyAction={guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增调拨单</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新增调拨单"
        subtitle="调出仓按加权平均成本出库、调入仓按同额入库；单位成本留空时服务端自动取调出仓均价。"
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />调拨日期所在期间已结账，不能新建调拨单。</div> : null}
            <FormGrid columns={3}>
              <Field label="调拨日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="调出仓库" required>
                <Select value={form.from_warehouse_id} onChange={(event) => setForm({ ...form, from_warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择调出仓" />
              </Field>
              <Field label="调入仓库" required>
                <Select value={form.to_warehouse_id} onChange={(event) => setForm({ ...form, to_warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择调入仓" />
              </Field>
              <Field label="备注" span={3}><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="移库原因，如线边仓补料" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>调拨明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加调拨明细"
              materialPatch={(material) => ({ cost_price: material.purchase_price || '' })}
              addPatch={() => ({ cost_price: '' })}
              onChange={(next) => setForm({ ...form, lines: recalcCostLines(next) })}
              footer={<LinesTotal items={[{ label: '调拨金额合计', value: money(lineAmount) }]} />}
            />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '调拨单详情'}
        subtitle={detailRow ? (detailRow.from_warehouse_name || '') + ' → ' + (detailRow.to_warehouse_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取调拨单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>打印</Button>
            {detailRow.status === 'draft' && !detailClosed ? (
              <Button icon="check-circle" variant="primary" onClick={() => runAction(detailRow, 'post')}>过账</Button>
            ) : null}
            {detailRow.status === 'posted' && !detailClosed ? (
              <Button icon="rotate-ccw" variant="warning" onClick={() => runAction(detailRow, 'void')}>作废</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取调拨单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '调拨单号', value: detailRow.number },
              { label: '调拨日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '调出仓库', value: detailRow.from_warehouse_name || '—' },
              { label: '调入仓库', value: detailRow.to_warehouse_name || '—' },
              { label: '调拨金额', value: <b className="erp-num">{money(detailRow.amount)}</b> },
              { label: '过账时间', value: detailRow.posted_at || '未过账' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>调拨明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该调拨单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回调拨单数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="inventory_transfer"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
