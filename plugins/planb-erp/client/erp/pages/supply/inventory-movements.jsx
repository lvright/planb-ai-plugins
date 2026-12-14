/**
 * 出入库流水：按期间、物料、仓库与业务类型筛选库存变动明细并导出。
 *
 * 服务端按 from/to 过滤并返回入库数量与出库数量汇总；期间下拉换算成当月
 * 起止日期，保证与会计期间的查询口径一致。
 */
import React, { useMemo, useState } from 'react'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Input, Kpi, PageHeader, Pagination, RowActions, Select, Toolbar,
} from '../../ui.jsx'
import { date, money, monthRange, qty } from '../../format.js'
import { downloadCsv, labelOptions, useLookups, usePeriodGuard, periodOptionsOf } from './kit.jsx'

const MOVEMENT_TYPE_OPTIONS = [
  { value: 'purchase_in', label: '采购入库' },
  { value: 'production_in', label: '完工入库' },
  { value: 'sales_out', label: '销售出库' },
  { value: 'production_out', label: '生产领料' },
  { value: 'other_in', label: '其他入库' },
  { value: 'other_out', label: '其他出库' },
  { value: 'transfer_in', label: '调拨入库' },
  { value: 'transfer_out', label: '调拨出库' },
  { value: 'check_in', label: '盘盈入库' },
  { value: 'check_out', label: '盘亏出库' },
  { value: 'opening', label: '期初结存' },
]

const SOURCE_LABELS = {
  purchase_inbound: '采购入库单',
  sales_outbound: '销售出库单',
  sales_return: '销售退货单',
  purchase_return: '采购退货单',
  inventory_bill: '库存单据',
  inventory_transfer: '调拨单',
  inventory_check: '盘点单',
  work_order: '生产工单',
  history: '历史导入',
}

export default function InventoryMovementsPage() {
  const { bootstrap, currentPeriod, toast, navigate } = useErp()
  const guard = usePeriodGuard()
  const lookups = useLookups({ materials: true, warehouses: true })

  const [period, setPeriod] = useState(currentPeriod || '')
  const [materialId, setMaterialId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [type, setType] = useState('')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(30)

  const range = useMemo(() => monthRange(period), [period])
  const from = customFrom || range.from
  const to = customTo || range.to

  const query = useQuery('/inventory/movements', { materialId, warehouseId, type, from, to, page, pageSize })
  const rows = (query.data && Array.isArray(query.data.rows)) ? query.data.rows : []
  const total = query.data ? Number(query.data.total) || 0 : 0
  const summary = (query.data && query.data.summary) ? query.data.summary : {}
  const netQty = Number(summary.in_qty || 0) - Number(summary.out_qty || 0)

  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const materialOptions = useMemo(() => labelOptions(lookups.materials, (row) => (row.code ? row.code + ' ' : '') + row.name), [lookups.materials])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的库存流水', 'warning'); return }
    downloadCsv('出入库流水-' + period + '.csv',
      ['日期', '期间', '单号', '业务类型', '物料编码', '物料名称', '规格', '仓库', '数量', '单位成本', '金额', '来源单据', '备注'],
      rows.map((row) => [
        row.date, row.period, row.number || '', row.type_name || row.type, row.code || '', row.material_name || '',
        row.spec || '', row.warehouse_name || '', row.qty, row.unit_cost, row.amount,
        SOURCE_LABELS[row.source_type] || row.source_type || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 条库存流水', 'success')
  }

  const columns = [
    { key: 'date', title: '业务日期', width: 96, render: (row) => date(row.date) },
    { key: 'number', title: '来源单号', width: 138, render: (row) => row.number || <span className="erp-dim">—</span> },
    { key: 'type_name', title: '业务类型', width: 96, render: (row) => <Badge tone={Number(row.qty) >= 0 ? 'success' : 'amber'}>{row.type_name || row.type}</Badge> },
    { key: 'material', title: '物料', width: 210, render: (row) => <span title={(row.code || '') + ' ' + (row.material_name || '')}><span className="erp-strong">{row.code}</span> {row.material_name}</span> },
    { key: 'spec', title: '规格', width: 140, render: (row) => (row.spec ? <span className="erp-muted">{row.spec}</span> : <span className="erp-dim">—</span>) },
    { key: 'warehouse_name', title: '仓库', width: 104, render: (row) => row.warehouse_name || '—' },
    {
      key: 'qty', title: '数量', width: 100, align: 'right',
      render: (row) => <b className="erp-num" style={{ color: Number(row.qty) >= 0 ? 'var(--success)' : 'var(--danger)' }}>{Number(row.qty) > 0 ? '+' : ''}{qty(row.qty)}</b>,
    },
    { key: 'unit', title: '单位', width: 54, render: (row) => row.unit || '—' },
    { key: 'unit_cost', title: '单位成本', width: 108, align: 'right', render: (row) => money(row.unit_cost) },
    { key: 'amount', title: '金额', width: 116, align: 'right', render: (row) => money(row.amount) },
    { key: 'source', title: '来源单据', width: 110, render: (row) => SOURCE_LABELS[row.source_type] || row.source_type || '—' },
    { key: 'remark', title: '备注', width: 160, render: (row) => (row.remark ? <span title={row.remark}>{row.remark}</span> : <span className="erp-dim">—</span>) },
    {
      key: 'actions', title: '操作', width: 48, align: 'center',
      render: () => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'stock', icon: 'eye', label: '查看库存查询', onClick: () => navigate('inventory-stock') },
          ]} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="出入库流水"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · 按会计期间查询库存收发存明细，数据来自库存流水表'}
        actions={<Button icon="download" onClick={exportCsv}>导出 CSV</Button>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="入库数量" value={query.loading && !query.data ? '—' : qty(summary.in_qty)} icon="download" foot={<span>筛选范围内合计</span>} />
        <Kpi label="出库数量" value={query.loading && !query.data ? '—' : qty(summary.out_qty)} icon="upload" foot={<span>筛选范围内合计</span>} />
        <Kpi label="净变动" value={query.loading && !query.data ? '—' : (netQty > 0 ? '+' : '') + qty(netQty)} icon="activity" tone={netQty >= 0 ? 'accent' : 'warn'} foot={<span>入库减出库</span>} />
        <Kpi label="流水条数" value={query.loading && !query.data ? '—' : qty(total, 0)} icon="history" foot={<span>含调拨与盘盈亏</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">期间</span>
            <Select value={period} onChange={(event) => changeFilter(setPeriod)(event.target.value)} options={periodOptions} size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={customFrom} onChange={(event) => changeFilter(setCustomFrom)(event.target.value)} ariaLabel="开始日期" placeholder={range.from} /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={customTo} onChange={(event) => changeFilter(setCustomTo)(event.target.value)} ariaLabel="结束日期" placeholder={range.to} /></div>
            <Select value={materialId} onChange={(event) => changeFilter(setMaterialId)(event.target.value)} options={materialOptions} placeholder="全部物料" size="sm" />
            <Select value={warehouseId} onChange={(event) => changeFilter(setWarehouseId)(event.target.value)} options={warehouseOptions} placeholder="全部仓库" size="sm" />
            <Select value={type} onChange={(event) => changeFilter(setType)(event.target.value)} options={MOVEMENT_TYPE_OPTIONS} placeholder="全部业务类型" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 条</span>
            <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={query.loading}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的库存流水"
          emptyDescription="调整期间、物料、仓库或业务类型；只有过账后的单据才会生成库存流水。"
          emptyAction={<Button size="sm" onClick={() => { setCustomFrom(''); setCustomTo(''); setMaterialId(''); setWarehouseId(''); setType(''); setPage(1) }}>清除筛选</Button>}
        />
      )}

      <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
        当前查询区间：{from || '—'} 至 {to || '—'}。期间与自定义日期同时填写时，自定义日期优先。
      </div>
    </div>
  )
}
