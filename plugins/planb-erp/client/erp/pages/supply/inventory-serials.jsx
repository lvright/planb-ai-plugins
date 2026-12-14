/**
 * 序列号台账：其他出入库、采购入库与销售出库过账后的一物一码记录，只读查询与详情。
 *
 * 入库过账创建在库序列号，出库过账核销为已出库并写出库日期；作废入库删除本单
 * 创建的在库序列号，作废出库把序列号恢复在库。台账不提供写操作，调拨与盘点不采集序列号。
 */
import React, { useMemo, useState } from 'react'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Input, LoadingBlock, PageHeader,
  Pagination, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime } from '../../format.js'
import { downloadCsv, labelOptions, useLookups } from './kit.jsx'

const STATUS_LABELS = { in_stock: '在库', out_stock: '已出库', scrapped: '已报废' }
const STATUS_TONES = { in_stock: 'success', out_stock: 'amber', scrapped: 'danger' }
const PAGE_SIZE_OPTIONS = [20, 50, 100]

function statusText(status) {
  return STATUS_LABELS[status] || status || '—'
}

function statusTone(status) {
  return STATUS_TONES[status] || 'neutral'
}

export default function InventorySerialsPage() {
  const { bootstrap, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const lookups = useLookups({ materials: true, warehouses: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [statusTab, setStatusTab] = useState('')
  const [materialId, setMaterialId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [detailId, setDetailId] = useState(0)

  const listQuery = useQuery('/inventory/serials', {
    status: statusTab, materialId, warehouseId, q: search, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const inStockCount = Number(summary.in_stock) || 0
  const outStockCount = Number(summary.out_stock) || 0
  const scrappedCount = Number(summary.scrapped) || 0
  const summaryTotal = inStockCount + outStockCount + scrappedCount
  const loading = listQuery.loading && !listQuery.data

  const materialOptions = useMemo(
    () => labelOptions(lookups.materials, (row) => (row.code ? row.code + ' ' : '') + row.name),
    [lookups.materials],
  )
  const warehouseOptions = useMemo(
    () => labelOptions(lookups.warehouses, (row) => (row.code ? row.code + ' ' : '') + row.name),
    [lookups.warehouses],
  )

  const detailQuery = useQuery('/inventory/serials/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailSource = detail && detail.source ? detail.source : null
  const detailHistory = detail && Array.isArray(detail.history) ? detail.history : []

  const tabItems = [
    { key: '', label: '全部', count: summaryTotal },
    { key: 'in_stock', label: '在库', count: inStockCount },
    { key: 'out_stock', label: '已出库', count: outStockCount },
    { key: 'scrapped', label: '已报废', count: scrappedCount },
  ]

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const resetFilters = () => {
    setKeyword('')
    setMaterialId('')
    setWarehouseId('')
    setStatusTab('')
    setPage(1)
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的序列号记录', 'warning'); return }
    downloadCsv('序列号台账-' + new Date().toISOString().slice(0, 10) + '.csv',
      ['序列号', '物料编码', '物料名称', '规格', '仓库', '批次', '状态', '来源单据', '入库日期', '出库日期', '备注'],
      rows.map((row) => [
        row.serial_no, row.code || '', row.material_name || '', row.spec || '', row.warehouse_name || '',
        row.batch || '', row.status_label || statusText(row.status), row.source_number || '',
        row.in_date || '', row.out_date || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 条序列号记录', 'success')
  }

  const columns = [
    {
      key: 'serial_no', title: '序列号', width: 190, optional: false,
      render: (row) => <span className="erp-strong" style={{ fontFamily: 'var(--font-mono)' }}>{row.serial_no}</span>,
    },
    {
      key: 'material', title: '物料', width: 220, optional: false,
      render: (row) => (
        <span title={[row.code, row.material_name, row.spec].filter(Boolean).join(' ')}>
          <span className="erp-strong">{row.code}</span> {row.material_name}
          {row.spec ? <span className="erp-muted"> · {row.spec}</span> : null}
        </span>
      ),
    },
    { key: 'warehouse_name', title: '仓库', width: 110, optional: false, render: (row) => row.warehouse_name || '—' },
    {
      key: 'batch', title: '批次', width: 120, optional: true,
      render: (row) => (row.batch ? <span className="erp-small">{row.batch}</span> : <span className="erp-dim">—</span>),
    },
    {
      key: 'status', title: '状态', width: 88, optional: false,
      render: (row) => <Badge tone={statusTone(row.status)}>{row.status_label || statusText(row.status)}</Badge>,
    },
    {
      key: 'source_number', title: '来源单据', width: 138, optional: true,
      render: (row) => (row.source_number ? <span className="erp-small">{row.source_number}</span> : <span className="erp-dim">—</span>),
    },
    {
      key: 'in_date', title: '入库日期', width: 100, optional: true,
      render: (row) => (row.in_date ? date(row.in_date) : <span className="erp-dim">—</span>),
    },
    {
      key: 'out_date', title: '出库日期', width: 100, optional: true,
      render: (row) => (row.out_date ? date(row.out_date) : <span className="erp-dim">—</span>),
    },
    {
      key: 'remark', title: '备注', width: 160, optional: true,
      render: (row) => (row.remark ? <span className="erp-muted">{row.remark}</span> : <span className="erp-dim">—</span>),
    },
  ]

  return (
    <div>
      <PageHeader
        title="序列号台账"
        subtitle={(company.short_name || company.name || '公司') + ' · 一物一码记录：入库过账创建在库序列号，出库过账核销出库，作废时反向恢复'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder="搜索序列号、物料编码或名称" />
            <Select value={materialId} onChange={(event) => changeFilter(setMaterialId)(event.target.value)}
              options={materialOptions} placeholder="全部物料" size="sm" />
            <Select value={warehouseId} onChange={(event) => changeFilter(setWarehouseId)(event.target.value)}
              options={warehouseOptions} placeholder="全部仓库" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">
              共 {total} 条 · 在库 {inStockCount} / 已出库 {outStockCount} / 已报废 {scrappedCount}
            </span>
            <Select value={String(pageSize)} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1) }}
              size="sm" options={PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: size + ' 条/页' }))} />
          </>
        )}
      />

      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
        <Icon name="info" size={14} />
        <span>
          序列号在「其他入库 / 其他出库」「采购入库」「销售出库」明细中按逗号或换行采集：同一张单据内序列号唯一，
          数量必须与序列号个数一致；出库类单据只能核销当前仓库在库的序列号。
          调拨与盘点暂不采集序列号。
        </span>
      </div>

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : loading ? <LoadingBlock rows={8} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          selectable={false}
          filterable
          onRowClick={(row) => setDetailId(row.id)}
          footer={total > 0
            ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            : undefined}
          emptyTitle={statusTab ? '没有该状态的序列号' : '还没有序列号记录'}
          emptyDescription={statusTab
            ? '当前状态页签下没有匹配记录，切换状态或清除筛选后再看。'
            : '入库类单据（其他入库 / 采购入库）在明细里填写序列号并过账后，这里会出现对应的在库序列号；出库类单据（其他出库 / 销售出库）过账后状态变为已出库。'}
          emptyAction={<Button size="sm" onClick={resetFilters}>清除筛选</Button>}
        />
      )}

      <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
        台账状态由其他出入库、采购入库与销售出库的过账/作废维护：作废入库要求序列号仍在本单在库，
        作废出库会把序列号恢复在库并清空出库日期；「已报废」只保留台账字段与统计口径，当前没有报废业务入口。
      </div>

      <Drawer
        open={detailId > 0}
        width="normal"
        title={detailRow ? detailRow.serial_no : '序列号详情'}
        subtitle={detailRow
          ? statusText(detailRow.status) + ' · ' + (detailRow.warehouse_name || '') + ' · ' + (detailRow.code || '')
          : '正在读取序列号记录'}
        onClose={() => setDetailId(0)}
        footer={<Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取序列号…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '序列号', value: <span style={{ fontFamily: 'var(--font-mono)' }}>{detailRow.serial_no}</span> },
              { label: '状态', value: <Badge tone={statusTone(detailRow.status)}>{detailRow.status_label || statusText(detailRow.status)}</Badge> },
              { label: '物料', value: (detailRow.code || '') + ' ' + (detailRow.material_name || '') },
              { label: '规格', value: detailRow.spec || '—' },
              { label: '仓库', value: detailRow.warehouse_name || '—' },
              { label: '批次', value: detailRow.batch || '—' },
              { label: '入库日期', value: detailRow.in_date ? date(detailRow.in_date) : '—' },
              { label: '出库日期', value: detailRow.out_date ? date(detailRow.out_date) : '—' },
              { label: '备注', value: detailRow.remark || '—' },
              { label: '创建时间', value: dateTime(detailRow.created_at) },
              { label: '更新时间', value: dateTime(detailRow.updated_at) },
            ]} />

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>来源入库单据</div>
            {detailSource ? (
              <DescriptionList items={[
                { label: '单据编号', value: detailSource.number || '—' },
                { label: '业务类型', value: detailSource.type_name || '—' },
                { label: '单据日期', value: detailSource.date ? date(detailSource.date) : '—' },
                { label: '单据状态', value: <StatusBadge status={detailSource.status} /> },
                { label: '仓库', value: detailSource.warehouse_name || '—' },
                { label: '备注', value: detailSource.remark || '—' },
              ]} />
            ) : (
              <div className="erp-small erp-muted">该序列号没有可追溯的来源入库单据（历史数据或人工维护）。</div>
            )}

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>流转记录</div>
            {detailHistory.length ? detailHistory.map((item, index) => (
              <div className="erp-list-row" key={String(item.action) + String(index)}>
                <div className="erp-list-main">
                  <b>{item.label} · {date(item.date)}</b>
                  <span>{item.detail}{item.number ? ' · ' + item.number : ''}</span>
                </div>
                <Badge tone={item.action === 'in' ? 'success' : 'amber'}>{item.label}</Badge>
              </div>
            )) : <div className="erp-small erp-muted">该序列号还没有流转记录。</div>}
          </>
        ) : <ErrorBlock error="未返回序列号数据" onRetry={() => detailQuery.reload()} />}
      </Drawer>
    </div>
  )
}
