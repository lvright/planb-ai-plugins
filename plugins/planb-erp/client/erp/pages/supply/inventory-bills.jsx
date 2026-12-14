/**
 * 其他出入库：固定单据类型的库存调整单（registry 通过 fixedType 区分其他入库 / 其他出库）。
 *
 * 其他入库按到货价（默认物料参考进价）增加库存，其他出库按当前加权平均成本扣减；
 * 过账生成调整凭证，作废逆回库存。没有删除接口，草稿可保留修订后重新过账。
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
  newLine, recalcStockLines, sumOf, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'posted', label: '已过账' },
]

const PARTNER_TYPES = [
  { value: 'department', label: '部门' },
  { value: 'supplier', label: '供应商' },
  { value: 'customer', label: '客户' },
  { value: 'employee', label: '员工' },
]

const PARTNER_LABELS = { department: '部门', supplier: '供应商', customer: '客户', employee: '员工' }

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
  { key: 'unit_cost', title: '单位成本', width: 110, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'amount', title: '金额', width: 116, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
  { key: 'batch', title: '批次', width: 110, render: (row) => row.batch || '—' },
  {
    key: 'serial_nos', title: '序列号', width: 210,
    render: (row) => (row.serial_nos
      ? <span className="erp-small" title={row.serial_nos}>{row.serial_nos}</span>
      : <span className="erp-dim">—</span>),
  },
]

export default function InventoryBillsPage(props) {
  const { pageInfo, currentPeriod, toast, confirm, refreshBootstrap } = useErp()
  const guard = usePeriodGuard()
  const fixedType = (props && props.fixedType) || (pageInfo && pageInfo.id === 'inventory-out' ? 'other_out' : 'other_in')
  const isInbound = fixedType === 'other_in'
  const typeLabel = isInbound ? '其他入库' : '其他出库'
  const lookups = useLookups({ materials: true, warehouses: true, suppliers: true, customers: true, employees: true, departments: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [warehouseId, setWarehouseId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/inventory/bills', { type: fixedType, q: search, warehouseId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const pageAmount = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0)
  const pageDraft = rows.filter((row) => row.status === 'draft').length
  const pagePosted = rows.filter((row) => row.status === 'posted').length

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/inventory/bills/' + detailId, {}, { enabled: detailId > 0 })

  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])

  const partnerOptions = useMemo(() => {
    if (!form || !form.partner_type) return []
    const source = form.partner_type === 'supplier' ? lookups.suppliers
      : form.partner_type === 'customer' ? lookups.customers
        : form.partner_type === 'employee' ? lookups.employees
          : lookups.departments
    return labelOptions(source, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name))
  }, [form && form.partner_type, lookups.suppliers, lookups.customers, lookups.employees, lookups.departments])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      date: defaultDateOf(currentPeriod),
      warehouse_id: lookups.warehouses.length ? String(lookups.warehouses[0].id) : '',
      partner_type: '', partner_id: '', remark: '',
      lines: [newLine({ price: '', batch: '', serial_nos: '' })],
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
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.warehouse_id) { setFormError('请选择仓库。'); return }
    if (!form.date) { setFormError('请选择单据日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新增' + typeLabel + '单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/inventory/bills', {
        type: fixedType,
        date: form.date,
        warehouse_id: Number(form.warehouse_id),
        partner_type: form.partner_type || undefined,
        partner_id: form.partner_type && form.partner_id ? Number(form.partner_id) : undefined,
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          unit_cost: Number(line.price) || 0,
          batch: line.batch || undefined,
          serial_nos: line.serial_nos || undefined,
        })),
      })
      toast(typeLabel + '单已创建' + (result && result.row ? '：' + result.row.number : '') + '，核对后过账', 'success')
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
      title: isPost ? '过账' + typeLabel + '单' : '作废' + typeLabel + '单',
      description: isPost
        ? (isInbound
          ? '过账将按单位成本增加 ' + (row.warehouse_name || '仓库') + ' 库存，并生成其他入库调整凭证。'
          : '过账将按当前加权平均成本扣减 ' + (row.warehouse_name || '仓库') + ' 库存，并生成其他出库调整凭证。')
        : '作废将逆回库存数量与调整凭证，仅未结账期间可用。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      await api.post('/inventory/bills/' + row.id + '/' + action)
      toast(typeLabel + '单' + (isPost ? '已过账' : '已作废'), 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  // 批量操作复用单条的过账 / 作废接口：逐张执行并汇总失败项；其他出入库没有删除接口。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post'
      ? (isInbound ? '过账将按单位成本增加库存并生成调整凭证。' : '过账将按加权平均成本扣减库存并生成调整凭证。')
      : '作废将逆回库存数量与调整凭证。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张' + typeLabel + '单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action === 'void',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/inventory/bills/' + row.id + '/' + action)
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
    return items
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的' + typeLabel + '单', 'warning'); return }
    downloadCsv(typeLabel + '-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '仓库', '往来类型', '往来单位', '行数', '金额', '状态', '过账时间', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.warehouse_name || '', PARTNER_LABELS[row.partner_type] || '',
        row.partner_name || '', row.line_count || 0, row.amount, statusLabel(row.status), row.posted_at || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张' + typeLabel + '单', 'success')
  }

  const columns = [
    { key: 'number', title: '单据编号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '单据日期', width: 96, render: (row) => date(row.date) },
    { key: 'type_name', title: '业务类型', width: 92, render: (row) => <Badge tone={row.type === 'other_in' ? 'success' : 'amber'}>{row.type_name || typeLabel}</Badge> },
    { key: 'warehouse_name', title: '仓库', width: 110, render: (row) => row.warehouse_name || '—' },
    {
      key: 'partner', title: '往来单位', width: 180,
      render: (row) => (row.partner_name
        ? <span>{row.partner_name}<span className="erp-small erp-muted"> · {PARTNER_LABELS[row.partner_type] || row.partner_type}</span></span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'line_count', title: '行数', width: 60, align: 'right', render: (row) => row.line_count || 0 },
    { key: 'amount', title: '金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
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
        title={typeLabel}
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · ' + (isInbound ? '盘盈、赠品与借入等增加库存的业务' : '领用、报废与借出等减少库存的业务')}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate} disabled={guard.currentClosed}
              title={guard.currentClosed ? '当前期间 ' + currentPeriod + ' 已结账，不能新增' + typeLabel + '单' : '新增' + typeLabel + '单'}>新增{typeLabel}单</Button>
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="单据数" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="clipboard" foot={<span>{'筛选范围内' + typeLabel + '单'}</span>} />
        <Kpi label="本页金额" value={listQuery.loading && !listQuery.data ? '—' : money(pageAmount)} icon="wallet" tone="accent" foot={<span>当前页单据金额合计</span>} />
        <Kpi label="本页草稿" value={listQuery.loading && !listQuery.data ? '—' : qty(pageDraft, 0)} icon="file-text" foot={<span>待核对过账</span>} />
        <Kpi label="本页已过账" value={listQuery.loading && !listQuery.data ? '—' : qty(pagePosted, 0)} icon="check-circle" foot={<span>已生成调整凭证</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、物料或备注" />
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
          emptyTitle={'还没有' + typeLabel + '单'}
          emptyDescription={(isInbound ? '盘盈、供应商赠品或借入物资入库时登记' : '车间领用、报废或借出物资时登记') + typeLabel + '单。'}
          emptyAction={guard.currentClosed ? undefined : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增{typeLabel}单</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={'新增' + typeLabel + '单'}
        subtitle={isInbound ? '按单位成本增加库存；未填写单位成本时默认取物料参考进价。' : '按当前加权平均成本扣减库存；单价仅作为成本缺失时的参考。'}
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
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />单据日期所在期间已结账，不能保存。</div> : null}
            <FormGrid columns={3}>
              <Field label="单据日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="仓库" required>
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="往来类型">
                <Select value={form.partner_type} onChange={(event) => setForm({ ...form, partner_type: event.target.value, partner_id: '' })}
                  options={PARTNER_TYPES} placeholder="不指定往来单位" />
              </Field>
              {form.partner_type ? (
                <Field label={PARTNER_LABELS[form.partner_type] || '往来单位'}>
                  <Select value={form.partner_id} onChange={(event) => setForm({ ...form, partner_id: event.target.value })} options={partnerOptions} placeholder="请选择" />
                </Field>
              ) : null}
              <Field label="备注" span={form.partner_type ? 2 : 3}>
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="业务原因与说明" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>单据明细</div>
            <LinesTable
              lines={lines}
              columns={[
                { kind: 'material', title: '物料', width: 220 },
                { kind: 'calc', key: 'spec', title: '规格', width: 150, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
                { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
                { kind: 'number', key: 'qty', title: '数量', width: 96, min: 0 },
                { kind: 'number', key: 'price', title: isInbound ? '入库成本价' : '参考成本价', width: 116, min: 0 },
                { kind: 'text', key: 'batch', title: '批次', width: 110 },
                { kind: 'text', key: 'serial_nos', title: '序列号', width: 190, placeholder: '逗号分隔' },
                { kind: 'calc', key: 'amount', title: '金额', width: 116, align: 'right', render: (line) => <b className="erp-num">{money(line.amount)}</b> },
              ]}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加明细"
              materialPatch={(material) => ({ price: isInbound ? (material.purchase_price || '') : (material.purchase_price || '') })}
              addPatch={() => ({ price: '', serial_nos: '' })}
              onChange={(next) => setForm({ ...form, lines: recalcStockLines(next) })}
              footer={(
                <>
                  <LinesTotal items={[{ label: '金额合计', value: money(lineAmount) }]} />
                  <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
                    序列号按逗号或换行分隔；填写时每行序列号个数必须等于数量，其他出库只能核销当前仓库在库的序列号，其他入库的序列号全局唯一。保存草稿不写台账，过账时才创建或核销。
                  </div>
                </>
              )}
            />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : typeLabel + '单详情'}
        subtitle={detailRow ? (detailRow.type_name || typeLabel) + ' · ' + (detailRow.warehouse_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取单据'}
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
          <div className="erp-loading"><span className="erp-spinner" />正在读取单据…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '单据编号', value: detailRow.number },
              { label: '业务类型', value: detailRow.type_name || typeLabel },
              { label: '单据日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '仓库', value: detailRow.warehouse_name || '—' },
              { label: '往来单位', value: detailRow.partner_name || '—' },
              { label: '金额', value: <b className="erp-num">{money(detailRow.amount)}</b> },
              { label: '过账时间', value: detailRow.posted_at || '未过账' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>单据明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该单据只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回单据数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="inventory_bill"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
