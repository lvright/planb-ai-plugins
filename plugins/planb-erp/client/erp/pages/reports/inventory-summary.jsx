/**
 * 收发存汇总：按物料 + 仓库列示期初、本期入库、本期出库与期末数量金额。
 *
 * 数据来自 GET /reports/inventory-summary，口径为库存流水的正负数量与金额：
 * 期初取期间之前流水合计，入库取 qty>0，出库取 qty<0 的绝对值，期末 = 期初 + 入 - 出；
 * 报表只读，不改库存主表与成本，支持 CSV 导出与打印。
 */
import React, { useMemo, useState } from 'react'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, SearchInput, Section, Select, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, qty } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from './report-common.jsx'

function periodOfOptions(periodOptions, preferred) {
  if (periodOptions.some((item) => item.value === preferred)) return preferred
  return periodOptions.length ? periodOptions[0].value : ''
}

function cellQty(row, key) {
  if (row.isTotal) return <b className="erp-num">{qty(row[key])}</b>
  return <span className="erp-num">{qty(row[key])}</span>
}

function cellMoney(row, key, strong) {
  if (row.isTotal || strong) return <b className="erp-num">{money(row[key])}</b>
  return <span className="erp-num">{money(row[key])}</span>
}

export default function InventorySummaryPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = periodOfOptions(periodOptions, period || currentPeriod || '')
  const [warehouseId, setWarehouseId] = useState('')
  const [category, setCategory] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)

  const warehousesQuery = useQuery('/basedata/warehouses', { status: 'active', pageSize: 1000 })
  const materialsQuery = useQuery('/basedata/materials', { status: 'active', pageSize: 1000 })
  const reportQuery = useQuery('/reports/inventory-summary', {
    period: targetPeriod, warehouseId, category, q: search,
  }, { enabled: Boolean(targetPeriod) })

  const report = reportQuery.data || {}
  const rows = Array.isArray(report.rows) ? report.rows : []
  const totals = report.totals || {}
  const warehouseOptions = useMemo(() => (
    (warehousesQuery.data && Array.isArray(warehousesQuery.data.rows) ? warehousesQuery.data.rows : [])
      .map((row) => ({ value: String(row.id), label: row.name }))
  ), [warehousesQuery.data])
  const categoryOptions = useMemo(() => {
    const materialRows = materialsQuery.data && Array.isArray(materialsQuery.data.rows) ? materialsQuery.data.rows : []
    const seen = new Set()
    for (const row of materialRows) {
      if (row.category && !seen.has(row.category)) seen.add(row.category)
    }
    return Array.from(seen).map((item) => ({ value: item, label: item }))
  }, [materialsQuery.data])
  const tableRows = rows.length ? [...rows, { id: '__total', isTotal: true, code: '合计', ...totals }] : []

  const columns = [
    {
      key: 'code', title: '物料', width: 220,
      render: (row) => (row.isTotal ? <b>合计</b> : (
        <span title={[row.code, row.name, row.spec].filter(Boolean).join(' ')}>
          <span className="erp-strong">{row.code}</span> {row.name}
          {row.spec ? <span className="erp-muted"> · {row.spec}</span> : null}
        </span>
      )),
    },
    { key: 'warehouse_name', title: '仓库', width: 104, render: (row) => (row.isTotal ? <span className="erp-dim">—</span> : (row.warehouse_name || <span className="erp-dim">—</span>)) },
    { key: 'opening_qty', title: '期初数量', width: 92, align: 'right', render: (row) => cellQty(row, 'opening_qty') },
    { key: 'opening_amount', title: '期初金额', width: 108, align: 'right', render: (row) => cellMoney(row, 'opening_amount') },
    { key: 'in_qty', title: '本期入库数量', width: 106, align: 'right', render: (row) => cellQty(row, 'in_qty') },
    { key: 'in_amount', title: '入库金额', width: 108, align: 'right', render: (row) => cellMoney(row, 'in_amount') },
    { key: 'out_qty', title: '本期出库数量', width: 106, align: 'right', render: (row) => cellQty(row, 'out_qty') },
    { key: 'out_amount', title: '出库金额', width: 108, align: 'right', render: (row) => cellMoney(row, 'out_amount') },
    { key: 'closing_qty', title: '期末数量', width: 96, align: 'right', render: (row) => cellQty(row, 'closing_qty') },
    { key: 'closing_amount', title: '期末金额', width: 116, align: 'right', render: (row) => cellMoney(row, 'closing_amount', true) },
  ]

  const resetFilters = () => {
    setWarehouseId('')
    setCategory('')
    setKeyword('')
  }

  const exportCsv = () => {
    if (!rows.length) {
      toast('所选期间没有可导出的收发存数据', 'warning')
      return
    }
    const lines = rows.map((row) => [
      row.code, row.name, row.spec, row.warehouse_name, row.unit,
      row.opening_qty, row.opening_amount, row.in_qty, row.in_amount,
      row.out_qty, row.out_amount, row.closing_qty, row.closing_amount,
    ])
    lines.push([
      '合计', '', '', '', '',
      totals.opening_qty, totals.opening_amount, totals.in_qty, totals.in_amount,
      totals.out_qty, totals.out_amount, totals.closing_qty, totals.closing_amount,
    ])
    downloadCsv('收发存汇总-' + (report.period || targetPeriod) + '.csv', [
      '物料编码', '物料名称', '规格', '仓库', '单位',
      '期初数量', '期初金额', '入库数量', '入库金额',
      '出库数量', '出库金额', '期末数量', '期末金额',
    ], lines)
    toast('已导出 ' + rows.length + ' 行收发存数据', 'success')
  }

  const header = (
    <PageHeader
      title="收发存汇总"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + (report.period || targetPeriod || '未选择期间') + ' · 按物料 + 仓库汇总期初、本期收发与期末'}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv} disabled={!rows.length}>导出 CSV</Button>
          <Button icon="printer" onClick={printReport} disabled={!rows.length}>打印</Button>
          <Button icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  if (reportQuery.error) {
    return <div>{header}<ErrorBlock error={reportQuery.error} onRetry={() => reportQuery.reload()} /></div>
  }
  if (reportQuery.loading && !reportQuery.data) {
    return <div>{header}<LoadingBlock label="正在汇总收发存数据…" rows={8} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <Select value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)} options={warehouseOptions} placeholder="全部仓库" size="sm" />
            <Select value={category} onChange={(event) => setCategory(event.target.value)} options={categoryOptions} placeholder="全部类别" size="sm" />
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索物料编码、名称或规格" />
            <Button size="sm" onClick={resetFilters}>清除筛选</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            共 {rows.length} 行 · 期末金额 {money(totals.closing_amount)}
          </span>
        )}
      />

      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
        <Icon name="info" size={14} />
        <span>口径说明：期初为所选期间之前全部库存流水的数量与金额正负合计；本期入库取 qty 大于 0 的流水，本期出库取 qty 小于 0 的数量与金额绝对值；期末 = 期初 + 本期入库 - 本期出库，金额沿用流水金额（移动加权平均成本）。只返回所选期间及之前存在流水的物料 + 仓库组合，数量与金额保留两位小数。</span>
      </div>

      <ReportPaper
        title="收发存汇总表"
        company={company.name || ''}
        meta={['期间：' + (report.period || targetPeriod || '—'), '单位：元', '制表日期：' + todayText()]}
      >
        <Section title="收发存明细" icon="table" flush>
          <DataTable
            dense
            rows={tableRows}
            rowKey={(row) => (row.isTotal ? '__total' : String(row.material_id) + '-' + String(row.warehouse_id))}
            selectable={false}
            filterable={false}
            loading={reportQuery.loading}
            maxHeight={520}
            columns={columns}
            summary={rows.length ? [
              { label: '行数', value: String(rows.length) },
              { label: '期初金额', value: money(totals.opening_amount) },
              { label: '入库金额', value: money(totals.in_amount) },
              { label: '出库金额', value: money(totals.out_amount) },
              { label: '期末金额', value: money(totals.closing_amount) },
            ] : undefined}
            emptyTitle="所选期间没有收发存流水"
            emptyDescription="该期间及之前没有库存流水，或仓库、类别、关键字筛选过窄；可切换期间或清除筛选后再看。"
            emptyAction={<Button size="sm" onClick={resetFilters}>清除筛选</Button>}
          />
        </Section>
        <div style={{ marginTop: 12, fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.9 }}>
          <div>无库存流水的物料与仓库不出现；仅调整过结存但本期无收发时，本期入库与出库数量金额为 0，期末等于期初。</div>
          <div>库存允许负结存时，期初、期末数量金额可能为负，报表按流水原值列示，不做截断。</div>
        </div>
        <ReportSignature items={['制表：仓储部', '复核：财务部', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
