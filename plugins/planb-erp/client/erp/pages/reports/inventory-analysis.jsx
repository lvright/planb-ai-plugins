/**
 * 库存分析：按截止日期分析库存金额、仓库与类别结构、呆滞物料。
 *
 * 数据来自 /reports/inventory（库存流水按截止日累计），呆滞物料按最后
 * 出入库日期超过 90 天判定；报表可打印并导出当前维度 CSV。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Button, DataTable, ErrorBlock, Input, LoadingBlock, PageHeader, Section, Tabs, Toolbar,
} from '../../ui.jsx'
import { BarChart, Donut } from '../../charts.jsx'
import { date, money, qty } from '../../format.js'
import {
  downloadCsv, periodsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'

const CATEGORY_COLORS = ['var(--accent)', 'var(--amber)', 'var(--success)', 'var(--ink-3)']

export default function InventoryAnalysisPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const initialAsOf = useMemo(() => {
    const rows = periodsOf(bootstrap)
    const current = rows.find((row) => row.period === currentPeriod)
    if (current && current.end_date) return current.end_date
    const now = new Date()
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')
  }, [bootstrap, currentPeriod])
  const [asOf, setAsOf] = useState(initialAsOf)
  const [dimension, setDimension] = useState('warehouse')

  const reportQuery = useQuery('/reports/inventory', { asOf })
  const report = reportQuery.data || {}
  const summary = report.summary || {}
  const warehouses = Array.isArray(report.byWarehouse) ? report.byWarehouse : []
  const categories = Array.isArray(report.byCategory) ? report.byCategory : []
  const slowMoving = Array.isArray(report.slowMoving) ? report.slowMoving : []

  const categoryDonut = categories.map((row, index) => ({
    label: row.category || '未分类',
    value: Number(row.amount) || 0,
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
  }))
  const warehouseChart = warehouses.map((row) => ({
    label: String(row.warehouse_name || '').replace('仓', ''),
    value: Number(row.amount) || 0,
  }))

  const rows = dimension === 'warehouse' ? warehouses : dimension === 'category' ? categories : slowMoving
  const columns = dimension === 'warehouse' ? [
    { key: 'warehouse_name', title: '仓库' },
    { key: 'skus', title: 'SKU 数', align: 'right', width: 90, render: (row) => row.skus },
    { key: 'qty', title: '库存数量', align: 'right', width: 130, render: (row) => qty(row.qty) },
    { key: 'amount', title: '库存金额', align: 'right', width: 150, render: (row) => money(row.amount) },
    {
      key: 'ratio', title: '金额占比', align: 'right', width: 100,
      render: (row) => (Number(summary.amount) > 0 ? (Number(row.amount) / Number(summary.amount) * 100).toFixed(1) + '%' : '—'),
    },
  ] : dimension === 'category' ? [
    { key: 'category', title: '存货类别' },
    { key: 'skus', title: 'SKU 数', align: 'right', width: 90, render: (row) => row.skus },
    { key: 'qty', title: '库存数量', align: 'right', width: 130, render: (row) => qty(row.qty) },
    { key: 'amount', title: '库存金额', align: 'right', width: 150, render: (row) => money(row.amount) },
    {
      key: 'ratio', title: '金额占比', align: 'right', width: 100,
      render: (row) => (Number(summary.amount) > 0 ? (Number(row.amount) / Number(summary.amount) * 100).toFixed(1) + '%' : '—'),
    },
  ] : [
    { key: 'code', title: '物料编码', width: 130 },
    { key: 'name', title: '物料名称' },
    { key: 'category', title: '类别', width: 90 },
    { key: 'qty', title: '库存数量', align: 'right', width: 110, render: (row) => qty(row.qty) },
    { key: 'amount', title: '库存金额', align: 'right', width: 130, render: (row) => money(row.amount) },
    { key: 'avg_cost', title: '平均成本', align: 'right', width: 104, render: (row) => money(row.avg_cost) },
    { key: 'last_date', title: '最后出库日', width: 108, render: (row) => date(row.last_date) },
    { key: 'days', title: '呆滞天数', align: 'right', width: 96, render: (row) => <span className="erp-num" style={{ color: row.days >= 180 ? 'var(--danger)' : 'var(--amber)' }}>{row.days}</span> },
  ]

  const exportCsv = () => {
    if (dimension === 'warehouse') {
      downloadCsv('库存仓库分析-' + asOf + '.csv', ['仓库', 'SKU数', '库存数量', '库存金额'],
        warehouses.map((row) => [row.warehouse_name, row.skus, Number(row.qty) || 0, Number(row.amount) || 0]))
    } else if (dimension === 'category') {
      downloadCsv('库存类别分析-' + asOf + '.csv', ['类别', 'SKU数', '库存数量', '库存金额'],
        categories.map((row) => [row.category, row.skus, Number(row.qty) || 0, Number(row.amount) || 0]))
    } else {
      downloadCsv('呆滞物料分析-' + asOf + '.csv', ['物料编码', '物料名称', '类别', '库存数量', '库存金额', '最后出库日', '呆滞天数'],
        slowMoving.map((row) => [row.code, row.name, row.category, Number(row.qty) || 0, Number(row.amount) || 0, row.last_date, row.days]))
    }
  }

  const header = (
    <PageHeader
      title="库存分析"
      subtitle={(company.short_name || company.name || '公司') + ' · 截止 ' + asOf + ' · 库存结构、安全库存与呆滞物料'}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
          <Button icon="printer" onClick={printReport}>打印</Button>
          <Button icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  if (reportQuery.error) {
    return <div>{header}<ErrorBlock error={reportQuery.error} onRetry={() => reportQuery.reload()} /></div>
  }
  if (reportQuery.loading && !reportQuery.data) {
    return <div>{header}<LoadingBlock label="正在汇总库存数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">截止日期</span>
            <span style={{ width: 148 }}><Input type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} /></span>
            <Button size="sm" onClick={() => setAsOf(initialAsOf)}>回到期末</Button>
            <Button size="sm" icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">口径：库存流水按截止日期累计，金额为移动加权平均成本</span>}
      />

      <ReportPaper
        title="库存分析表"
        company={company.name || ''}
        meta={['截止日期：' + asOf, '单位：人民币元', '制表日期：' + todayText()]}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">库存金额</div>
            <div className="erp-kpi-value">{money(summary.amount)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">有库存 SKU</div>
            <div className="erp-kpi-value">{summary.skus || 0}</div>
            <div className="erp-kpi-foot"><span>覆盖仓库 {summary.warehouses || 0} 个</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">低于安全库存</div>
            <div className="erp-kpi-value">{summary.lowStock || 0}</div>
            <div className="erp-kpi-foot"><span>物料种类</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">呆滞物料</div>
            <div className="erp-kpi-value">{slowMoving.length}</div>
            <div className="erp-kpi-foot"><span>超过 90 天未发生出入库</span></div>
          </div>
        </div>

        <div className="erp-split-2" style={{ marginBottom: 14 }}>
          <Section title="仓库库存金额" icon="chart-bar">
            {warehouseChart.length ? (
              <BarChart height={200} data={warehouseChart} formatter={(value) => money(value)} />
            ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>截止日期没有库存数据。</div>}
          </Section>
          <Section title="类别金额结构" icon="chart-pie">
            {categoryDonut.length ? (
              <Donut data={categoryDonut} size={148} centerValue={(Number(summary.amount) / 10000).toFixed(1) + ' 万'} centerLabel="库存合计" />
            ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>截止日期没有类别库存数据。</div>}
          </Section>
        </div>

        <Section title="结构明细" icon="table" flush>
          <div style={{ padding: '10px 12px 0' }}>
            <Tabs
              items={[
                { key: 'warehouse', label: '仓库结构' },
                { key: 'category', label: '类别结构' },
                { key: 'slow', label: '呆滞物料' },
              ]}
              value={dimension}
              onChange={setDimension}
            />
          </div>
          <DataTable
            dense
            rows={rows}
            rowKey={(row, index) => row.warehouse_id || row.category || row.material_id || index}
            loading={reportQuery.loading}
            maxHeight={420}
            columns={columns}
            emptyTitle="没有可展示的库存数据"
            emptyDescription="调整截止日期后重试，或确认库存单据已过账。"
          />
        </Section>

        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <span>口径说明：库存金额由库存流水按截止日累计计算，出库成本按移动加权平均；低于安全库存数量取自物料档案，呆滞物料按最后出入库日期超过 90 天筛选。</span>
        </div>
        <ReportSignature items={['制表：仓储部', '复核：财务部', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
