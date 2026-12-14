/**
 * 库存查询：按仓库、存货类别与低库存筛选，展示数量、安全库存与库存金额。
 *
 * 数量少于安全库存的物料用危险色标出并在状态列显示「低库存」标签；
 * 预留数量与可用数量来自服务端对有效预留的汇总，可用量 = 结存数量 - 有效预留，
 * 只在列上展示，不改变库存主表与移动加权平均成本。KPI 取服务端筛选后的汇总，
 * 导出 CSV 与当前筛选条件一致。
 */
import React, { useMemo, useState } from 'react'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, Checkbox, DataTable, ErrorBlock, Input, Kpi, PageHeader, Pagination, RowActions,
  SearchInput, Select, Toolbar,
} from '../../ui.jsx'
import { money, qty } from '../../format.js'
import { downloadCsv, labelOptions, useLookups, usePeriodGuard } from './kit.jsx'

const PAGE_SIZE_OPTIONS = [50, 100, 200]

export default function InventoryStockPage() {
  const { toast, currentPeriod, navigate } = useErp()
  const guard = usePeriodGuard()
  const lookups = useLookups({ warehouses: true, materials: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [warehouseId, setWarehouseId] = useState('')
  const [category, setCategory] = useState('')
  const [lowStock, setLowStock] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)

  const query = useQuery('/inventory/stock', {
    q: search, warehouseId, category, lowStock: lowStock ? 1 : '', page, pageSize,
  })
  const rows = (query.data && Array.isArray(query.data.rows)) ? query.data.rows : []
  const total = query.data ? Number(query.data.total) || 0 : 0
  const summary = (query.data && query.data.summary) ? query.data.summary : {}

  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const categoryOptions = useMemo(() => {
    const seen = new Set()
    for (const row of lookups.materials) {
      if (row.category && !seen.has(row.category)) seen.add(row.category)
    }
    return Array.from(seen).map((item) => ({ value: item, label: item }))
  }, [lookups.materials])
  const categoryLabel = category || '全部类别'

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的库存记录', 'warning'); return }
    downloadCsv('库存查询-' + (currentPeriod || 'export') + '.csv',
      ['物料编码', '物料名称', '规格', '存货类别', '仓库', '单位', '结存数量', '预留数量', '可用数量', '安全库存', '平均成本', '库存金额', '库存状态'],
      rows.map((row) => [
        row.code, row.name, row.spec || '', row.category || '', row.warehouse_name || '', row.unit || '',
        row.qty, row.reserved_qty, row.available_qty, row.safety_stock, row.avg_cost, row.cost_amount,
        Number(row.qty) < Number(row.safety_stock) ? '低库存' : '正常',
      ]))
    toast('已导出当前筛选的 ' + rows.length + ' 条库存记录', 'success')
  }

  const columns = [
    { key: 'code', title: '物料编码', width: 132, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '物料名称', width: 170, render: (row) => row.name },
    { key: 'spec', title: '规格', width: 150, render: (row) => (row.spec ? <span className="erp-muted">{row.spec}</span> : <span className="erp-dim">—</span>) },
    { key: 'category', title: '存货类别', width: 96, render: (row) => <Badge tone={row.category === '成品' ? 'accent' : 'neutral'}>{row.category || '未分类'}</Badge> },
    { key: 'warehouse_name', title: '仓库', width: 108, render: (row) => row.warehouse_name || '—' },
    { key: 'unit', title: '单位', width: 54, render: (row) => row.unit || '—' },
    {
      key: 'qty', title: '结存数量', width: 108, align: 'right',
      render: (row) => (Number(row.qty) < Number(row.safety_stock)
        ? <b className="erp-num" style={{ color: 'var(--danger)' }}>{qty(row.qty)}</b>
        : <span className="erp-num">{qty(row.qty)}</span>),
    },
    {
      key: 'reserved_qty', title: '预留数量', width: 100, align: 'right', optional: true,
      render: (row) => (Number(row.reserved_qty) > 0
        ? <span className="erp-num" style={{ color: 'var(--amber)' }}>{qty(row.reserved_qty)}</span>
        : <span className="erp-dim">0</span>),
    },
    {
      key: 'available_qty', title: '可用数量', width: 108, align: 'right', optional: true,
      render: (row) => (Number(row.available_qty) < 0
        ? <b className="erp-num" style={{ color: 'var(--danger)' }} title="可用量为负：库存已被其他出库占用，需释放或补充库存">{qty(row.available_qty)}</b>
        : <span className="erp-num">{qty(row.available_qty)}</span>),
    },
    { key: 'safety_stock', title: '安全库存', width: 100, align: 'right', render: (row) => qty(row.safety_stock) },
    { key: 'avg_cost', title: '平均成本', width: 108, align: 'right', render: (row) => money(row.avg_cost) },
    { key: 'cost_amount', title: '库存金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.cost_amount)}</b> },
    {
      key: 'state', title: '库存状态', width: 92,
      render: (row) => (Number(row.qty) < Number(row.safety_stock)
        ? <Badge tone="danger">低库存</Badge>
        : <Badge tone="success">正常</Badge>),
    },
    {
      key: 'actions', title: '操作', width: 48, align: 'center',
      render: () => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'movements', icon: 'eye', label: '查看出入库流水', onClick: () => navigate('inventory-movements') },
          ]} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="库存查询"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · 按仓库与存货类别查询实时结存，可用量 = 结存 - 有效预留，金额为移动加权平均成本'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="库存金额" value={query.loading && !query.data ? '—' : money(summary.qtyValue)} icon="box" tone="accent" foot={<span>当前筛选范围</span>} />
        <Kpi label="SKU 数" value={query.loading && !query.data ? '—' : qty(summary.skus, 0)} icon="layers" foot={<span>按物料去重统计</span>} />
        <Kpi label="低库存 SKU" value={query.loading && !query.data ? '—' : qty(summary.lowStockCount, 0)} icon="alert-triangle"
          tone={Number(summary.lowStockCount) > 0 ? 'warn' : undefined} foot={<span>结存低于安全库存</span>} />
        <Kpi label="记录数" value={query.loading && !query.data ? '—' : qty(total, 0)} icon="list" foot={<span>物料 × 仓库</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索物料编码、名称或规格" />
            <Select value={warehouseId} onChange={(event) => changeFilter(setWarehouseId)(event.target.value)} options={warehouseOptions} placeholder="全部仓库" size="sm" />
            <Select value={category} onChange={(event) => changeFilter(setCategory)(event.target.value)} options={categoryOptions} placeholder="全部类别" size="sm" />
            <Checkbox checked={lowStock} onChange={(checked) => { setLowStock(checked); setPage(1) }}>只看低库存</Checkbox>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">{categoryLabel} · 共 {total} 条</span>
            <Select value={String(pageSize)} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1) }} size="sm"
              options={PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: size + ' 条/页' }))} />
          </>
        )}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey={(row) => String(row.material_id) + '-' + String(row.warehouse_id)}
          columns={columns}
          loading={query.loading}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} /> : undefined}
          emptyTitle="没有匹配的库存记录"
          emptyDescription="调整仓库、类别或关键字；从未入库的物料会按默认仓显示零库存。"
          emptyAction={lowStock ? <Button size="sm" onClick={() => { setLowStock(false); setPage(1) }}>取消低库存筛选</Button> : undefined}
        />
      )}
    </div>
  )
}
