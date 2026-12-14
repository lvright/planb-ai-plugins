/**
 * 盘点单：选择仓库自动带出账面数量，录入实盘数量后过账生成盈亏调整。
 *
 * 账面数量与成本价来自 /inventory/stock，提交时服务端会按当前库存重算差异；
 * 盘点单可打印纸面（表头 + 明细 + 差异合计），已结账期间禁止过账与作废。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, PrintSheet, defaultDateOf, downloadCsv,
  labelOptions, newLine, recalcCheckLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'posted', label: '已过账' },
]

function diffView(value) {
  const number = Number(value)
  if (!Number.isFinite(number) || Math.abs(number) < 0.004) return <span className="erp-dim">0</span>
  return <b className="erp-num" style={{ color: number > 0 ? 'var(--success)' : 'var(--danger)' }}>{number > 0 ? '+' : ''}{qty(number)}</b>
}

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'book_qty', title: '账面数量', width: 100, align: 'right', render: (row) => qty(row.book_qty) },
  { key: 'actual_qty', title: '实盘数量', width: 100, align: 'right', render: (row) => qty(row.actual_qty) },
  { key: 'diff_qty', title: '差异数量', width: 100, align: 'right', render: (row) => diffView(row.diff_qty) },
  { key: 'cost_price', title: '成本单价', width: 110, align: 'right', render: (row) => money(row.cost_price) },
  { key: 'diff_amount', title: '差异金额', width: 118, align: 'right', render: (row) => (Math.abs(Number(row.diff_amount)) < 0.004 ? <span className="erp-dim">0.00</span> : <b className="erp-num" style={{ color: Number(row.diff_amount) > 0 ? 'var(--success)' : 'var(--danger)' }}>{money(row.diff_amount)}</b>) },
]

export default function InventoryChecksPage() {
  const { currentPeriod, toast, confirm } = useErp()
  const guard = usePeriodGuard()
  const lookups = useLookups({ materials: true, warehouses: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [warehouseId, setWarehouseId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/inventory/checks', { q: search, warehouseId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const pageGain = rows.reduce((sum, row) => sum + Number(row.gain_count || 0), 0)
  const pageLoss = rows.reduce((sum, row) => sum + Number(row.loss_count || 0), 0)
  const pageDiff = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  const [printData, setPrintData] = useState(null)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/inventory/checks/' + detailId, {}, { enabled: detailId > 0 })
  const stockQuery = useQuery('/inventory/stock', { warehouseId: form ? form.warehouse_id : '', pageSize: 500 },
    { enabled: Boolean(formOpen && form && form.warehouse_id) })

  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.code + ' ' + row.name), [lookups.warehouses])
  const materialMap = useMemo(() => {
    const map = new Map()
    for (const row of lookups.materials) map.set(String(row.id), row)
    return map
  }, [lookups.materials])
  const stockMap = useMemo(() => {
    const map = new Map()
    const stockRows = (stockQuery.data && Array.isArray(stockQuery.data.rows)) ? stockQuery.data.rows : []
    for (const row of stockRows) map.set(String(row.material_id), row)
    return map
  }, [stockQuery.data])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const linesFromStock = () => {
    const stockRows = (stockQuery.data && Array.isArray(stockQuery.data.rows)) ? stockQuery.data.rows : []
    return stockRows.map((row) => newLine({
      material_id: String(row.material_id),
      book_qty: row.qty,
      actual_qty: row.qty,
      cost_price: row.avg_cost,
    }))
  }

  const openCreate = () => {
    setForm({
      date: defaultDateOf(currentPeriod),
      warehouse_id: lookups.warehouses.length ? String(lookups.warehouses[0].id) : '',
      remark: '', lines: [],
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

  const changeWarehouse = (value) => {
    setForm({ ...form, warehouse_id: value, lines: [] })
  }

  const pullStock = () => {
    const next = linesFromStock()
    setForm({ ...form, lines: recalcCheckLines(next) })
    if (!next.length) toast('该仓库暂无账面库存，可手工添加盘点物料', 'warning')
    else toast('已带出 ' + next.length + ' 个物料的账面数量', 'success')
  }

  const lines = (form && form.lines) || []
  const lineDiff = sumOf(lines, 'diff_amount')
  const diffCount = lines.filter((line) => Math.abs(Number(line.diff_qty)) > 0.004).length
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.warehouse_id) { setFormError('请选择盘点仓库。'); return }
    if (!form.date) { setFormError('请选择盘点日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新建盘点单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('请先带出账面库存或手工添加盘点物料。'); return }
    if (validLines.some((line) => Number(line.actual_qty) < 0)) { setFormError('实盘数量不能为负数。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/inventory/checks', {
        date: form.date,
        warehouse_id: Number(form.warehouse_id),
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          actual_qty: Number(line.actual_qty) || 0,
        })),
      })
      toast('盘点单已创建' + (result && result.row ? '：' + result.row.number : '') + '，过账后生成盘盈盘亏调整', 'success')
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
      title: isPost ? '过账盘点单' : '作废盘点单',
      description: isPost
        ? '过账将按当前账面重算差异，盘盈入库存（贷其他应付款）、盘亏出库存（借其他费用），并生成调整凭证。'
        : '作废将逆回盘盈盘亏数量并删除调整凭证，仅未结账期间可用。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      await api.post('/inventory/checks/' + row.id + '/' + action)
      toast(isPost ? '盘点单已过账' : '盘点单已作废', 'success')
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  // 批量操作复用单条的过账 / 作废接口：逐张执行并汇总失败项；盘点单没有删除接口。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post'
      ? '过账将按当前账面重算差异、调整库存并生成调整凭证。'
      : '作废将逆回盘盈盘亏数量并删除调整凭证。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张盘点单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action === 'void',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/inventory/checks/' + row.id + '/' + action)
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
    if (!rows.length) { toast('当前筛选没有可导出的盘点单', 'warning'); return }
    downloadCsv('盘点单-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '仓库', '明细行数', '盘盈行数', '盘亏行数', '差异金额', '状态', '过账时间'],
      rows.map((row) => [
        row.number, row.date, row.period, row.warehouse_name || '', row.line_count || 0,
        row.gain_count || 0, row.loss_count || 0, row.amount, statusLabel(row.status), row.posted_at || '',
      ]))
    toast('已导出 ' + rows.length + ' 张盘点单', 'success')
  }

  const columns = [
    { key: 'number', title: '盘点单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '盘点日期', width: 96, render: (row) => date(row.date) },
    { key: 'warehouse_name', title: '盘点仓库', width: 130, render: (row) => row.warehouse_name || '—' },
    { key: 'line_count', title: '明细行', width: 76, align: 'right', render: (row) => row.line_count || 0 },
    { key: 'gain_count', title: '盘盈行', width: 80, align: 'right', render: (row) => (Number(row.gain_count) > 0 ? <b className="erp-num" style={{ color: 'var(--success)' }}>{row.gain_count}</b> : row.gain_count || 0) },
    { key: 'loss_count', title: '盘亏行', width: 80, align: 'right', render: (row) => (Number(row.loss_count) > 0 ? <b className="erp-num" style={{ color: 'var(--danger)' }}>{row.loss_count}</b> : row.loss_count || 0) },
    { key: 'amount', title: '差异金额', width: 118, align: 'right', render: (row) => (Math.abs(Number(row.amount)) < 0.004 ? <span className="erp-dim">0.00</span> : money(row.amount, { sign: true })) },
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
  const detailDiff = detailLines.reduce((sum, line) => sum + Number(line.diff_amount || 0), 0)

  if (printData) {
    const printRow = printData.row || {}
    const printLines = Array.isArray(printData.lines) ? printData.lines : []
    const totalDiff = printLines.reduce((sum, line) => sum + Number(line.diff_amount || 0), 0)
    return (
      <PrintSheet
        title="存货盘点单"
        company={guard.company.name}
        meta={['盘点单号：' + (printRow.number || ''), '盘点日期：' + date(printRow.date), '盘点仓库：' + (printRow.warehouse_name || ''), '状态：' + statusLabel(printRow.status)]}
        onClose={() => setPrintData(null)}
      >
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>行</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>规格</th>
              <th>单位</th>
              <th style={{ width: 88 }}>账面数量</th>
              <th style={{ width: 88 }}>实盘数量</th>
              <th style={{ width: 88 }}>差异数量</th>
              <th style={{ width: 96 }}>成本单价</th>
              <th style={{ width: 104 }}>差异金额</th>
            </tr>
          </thead>
          <tbody>
            {printLines.map((line, index) => (
              <tr key={line.id || index}>
                <td style={{ textAlign: 'center' }}>{index + 1}</td>
                <td>{line.code || ''}</td>
                <td>{line.material_name || ''}</td>
                <td>{line.spec || ''}</td>
                <td>{line.unit || ''}</td>
                <td className="is-num">{qty(line.book_qty)}</td>
                <td className="is-num">{qty(line.actual_qty)}</td>
                <td className="is-num">{qty(line.diff_qty)}</td>
                <td className="is-num">{money(line.cost_price)}</td>
                <td className="is-num">{money(line.diff_amount)}</td>
              </tr>
            ))}
            <tr className="is-total">
              <td colSpan={9}>差异金额合计</td>
              <td className="is-num">{money(totalDiff)}</td>
            </tr>
          </tbody>
        </table>
        <div className="erp-report-sign"><span>盘点人：</span><span>复核：</span><span>仓库主管：</span></div>
      </PrintSheet>
    )
  }

  return (
    <div>
      <PageHeader
        title="盘点单"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 账实核对与盘盈盘亏调整'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate} disabled={guard.currentClosed}
              title={guard.currentClosed ? '当前期间 ' + currentPeriod + ' 已结账，不能新建盘点单' : '新建盘点单'}>新建盘点单</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="盘点单数" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="clipboard" foot={<span>筛选范围内盘点单</span>} />
        <Kpi label="本页盘盈行" value={listQuery.loading && !listQuery.data ? '—' : qty(pageGain, 0)} icon="plus" foot={<span>实盘大于账面</span>} />
        <Kpi label="本页盘亏行" value={listQuery.loading && !listQuery.data ? '—' : qty(pageLoss, 0)} icon="minus" foot={<span>实盘小于账面</span>} />
        <Kpi label="本页差异金额" value={listQuery.loading && !listQuery.data ? '—' : money(pageDiff, { sign: false })} icon="scale" tone="warn" foot={<span>盘盈减盘亏</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索盘点单号或备注" />
            <Select value={warehouseId} onChange={(event) => changeFilter(setWarehouseId)(event.target.value)} options={warehouseOptions} placeholder="全部仓库" size="sm" />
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
          emptyTitle="没有匹配的盘点单"
          emptyDescription="新建盘点单后选择仓库带出账面数量，录入实盘数量即可查看差异。"
          emptyAction={guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建盘点单</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新建盘点单"
        subtitle="选择盘点仓库后点「带出账面数量」，把账面库存填入明细，再逐行录入实盘数量。"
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />盘点日期所在期间已结账，不能新建盘点单。</div> : null}
            <FormGrid columns={3}>
              <Field label="盘点日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="盘点仓库" required>
                <Select value={form.warehouse_id} onChange={(event) => changeWarehouse(event.target.value)} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="备注">
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="盘点范围说明" />
              </Field>
            </FormGrid>
            <div className="erp-row" style={{ marginTop: 10 }}>
              <Button size="sm" icon="refresh" onClick={pullStock} disabled={!form.warehouse_id || stockQuery.loading}>
                {stockQuery.loading ? '正在读取账面库存…' : '带出账面数量'}
              </Button>
              <span className="erp-small erp-muted">
                {form.warehouse_id
                  ? (stockQuery.data ? '该仓库账面 ' + ((stockQuery.data.rows || []).length) + ' 个物料' : '选择仓库后可带出账面数量')
                  : '请先选择盘点仓库'}
              </span>
              {lines.length ? <span className="erp-small erp-muted">· 已填 {lines.length} 行，其中差异 {diffCount} 行</span> : null}
            </div>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>盘点明细</div>
            <LinesTable
              lines={lines}
              columns={[
                { kind: 'material', title: '物料', width: 220 },
                { kind: 'calc', key: 'book_qty', title: '账面数量', width: 100, align: 'right', render: (line) => qty(line.book_qty) },
                { kind: 'number', key: 'actual_qty', title: '实盘数量', width: 104, min: 0 },
                { kind: 'calc', key: 'diff_qty', title: '差异数量', width: 104, align: 'right', render: (line) => diffView(line.diff_qty) },
                { kind: 'calc', key: 'cost_price', title: '成本单价', width: 110, align: 'right', render: (line) => money(line.cost_price) },
                { kind: 'calc', key: 'diff_amount', title: '差异金额', width: 118, align: 'right', render: (line) => diffViewMoney(line.diff_amount) },
              ]}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="手工添加物料"
              emptyHint="还没有盘点明细：选择仓库后点「带出账面数量」，或手工添加物料。"
              materialPatch={(material) => {
                const stock = stockMap.get(String(material.id))
                const book = stock ? stock.qty : 0
                return { book_qty: book, actual_qty: book, cost_price: stock ? stock.avg_cost : (material.purchase_price || 0) }
              }}
              addPatch={() => ({ book_qty: 0, actual_qty: 0, cost_price: 0 })}
              onChange={(next) => setForm({ ...form, lines: recalcCheckLines(next) })}
              footer={(
                <LinesTotal items={[
                  { label: '差异行数', value: qty(diffCount, 0) },
                  { label: '差异金额合计', value: money(lineDiff, { sign: true }) },
                ]} />
              )}
            />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '盘点单详情'}
        subtitle={detailRow ? (detailRow.warehouse_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取盘点单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>套打打印</Button>
            <Button icon="printer" onClick={() => setPrintData(detail)}>打印盘点单</Button>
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
          <div className="erp-loading"><span className="erp-spinner" />正在读取盘点单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '盘点单号', value: detailRow.number },
              { label: '盘点日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '盘点仓库', value: detailRow.warehouse_name || '—' },
              { label: '明细行数', value: qty(detailRow.line_count, 0) },
              { label: '盘盈行数', value: <span style={{ color: 'var(--success)' }}>{qty(detailRow.gain_count, 0)}</span> },
              { label: '盘亏行数', value: <span style={{ color: 'var(--danger)' }}>{qty(detailRow.loss_count, 0)}</span> },
              { label: '差异金额', value: <b className="erp-num">{money(detailDiff, { sign: true })}</b> },
              { label: '过账时间', value: detailRow.posted_at || '未过账' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>盘点明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该盘点单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回盘点单数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="inventory_check"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}

/** 差异金额展示：正数绿色、负数红色，零值弱化。 */
function diffViewMoney(value) {
  const number = Number(value)
  if (!Number.isFinite(number) || Math.abs(number) < 0.004) return <span className="erp-dim">0.00</span>
  return <b className="erp-num" style={{ color: number > 0 ? 'var(--success)' : 'var(--danger)' }}>{money(number, { sign: true })}</b>
}
