/**
 * 销售分析：按日期区间分析销售额、税额、客户、产品与业务员维度。
 *
 * 数据来自 /reports/sales（已过账销售发票与明细）；排行取 Top 10，
 * 其余明细可按 CSV 导出，报表支持打印。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Button, DataTable, ErrorBlock, Input, LoadingBlock, PageHeader, Section, Tabs, Toolbar,
} from '../../ui.jsx'
import { BarChart, MiniBars } from '../../charts.jsx'
import { money, qty, shortPeriod } from '../../format.js'
import {
  downloadCsv, periodsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'

function defaultRange(bootstrap, currentPeriod) {
  const rows = periodsOf(bootstrap)
  if (!rows.length) return { from: '', to: '' }
  const current = rows.find((row) => row.period === currentPeriod) || rows[rows.length - 1]
  return { from: rows[0].start_date || '', to: current.end_date || '' }
}

export default function SalesAnalysisPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const initial = useMemo(() => defaultRange(bootstrap, currentPeriod), [bootstrap, currentPeriod])
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [dimension, setDimension] = useState('customer')

  const reportQuery = useQuery('/reports/sales', { from, to })
  const report = reportQuery.data || {}
  const summary = report.summary || {}
  const byMonth = Array.isArray(report.byMonth) ? report.byMonth : []
  const byCustomer = Array.isArray(report.byCustomer) ? report.byCustomer : []
  const byProduct = Array.isArray(report.byProduct) ? report.byProduct : []
  const bySalesman = Array.isArray(report.bySalesman) ? report.bySalesman : []

  const monthChart = byMonth.map((row) => ({
    label: shortPeriod(row.period),
    value: Number(row.amount) || 0,
    value2: Number(row.tax) || 0,
  }))
  const customerBars = byCustomer.slice(0, 6).map((row) => ({ label: row.name, value: Number(row.total) || 0 }))

  const dimensionRows = dimension === 'customer' ? byCustomer : dimension === 'product' ? byProduct : bySalesman
  const dimensionColumns = dimension === 'customer' ? [
    { key: 'rank', title: '排名', width: 62, render: (row, index) => <span className="erp-num">{index + 1}</span> },
    { key: 'code', title: '客户编码', width: 104 },
    { key: 'name', title: '客户名称' },
    { key: 'amount', title: '销售额', align: 'right', width: 140, render: (row) => money(row.amount) },
    { key: 'tax', title: '税额', align: 'right', width: 124, render: (row) => money(row.tax) },
    { key: 'total', title: '价税合计', align: 'right', width: 144, render: (row) => money(row.total) },
    { key: 'orders', title: '订单数', align: 'right', width: 84, render: (row) => row.orders },
  ] : dimension === 'product' ? [
    { key: 'rank', title: '排名', width: 62, render: (row, index) => <span className="erp-num">{index + 1}</span> },
    { key: 'code', title: '物料编码', width: 130 },
    { key: 'name', title: '产品名称' },
    { key: 'qty', title: '销售数量', align: 'right', width: 110, render: (row) => qty(row.qty) },
    { key: 'amount', title: '销售额', align: 'right', width: 140, render: (row) => money(row.amount) },
  ] : [
    { key: 'rank', title: '排名', width: 62, render: (row, index) => <span className="erp-num">{index + 1}</span> },
    { key: 'salesman', title: '业务员' },
    { key: 'amount', title: '销售额', align: 'right', width: 150, render: (row) => money(row.amount) },
    { key: 'total', title: '价税合计', align: 'right', width: 150, render: (row) => money(row.total) },
    { key: 'orders', title: '订单数', align: 'right', width: 90, render: (row) => row.orders },
  ]

  const exportCsv = () => {
    downloadCsv(
      '销售分析-' + (from || '') + '-' + (to || '') + '.csv',
      ['排名', '客户编码', '客户名称', '销售额', '税额', '价税合计', '订单数'],
      byCustomer.map((row, index) => [index + 1, row.code, row.name, Number(row.amount) || 0, Number(row.tax) || 0, Number(row.total) || 0, row.orders]),
    )
  }

  const header = (
    <PageHeader
      title="销售分析"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + (from || '—') + ' 至 ' + (to || '—')}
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
    return <div>{header}<LoadingBlock label="正在汇总销售数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">起始日期</span>
            <span style={{ width: 148 }}><Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></span>
            <span className="erp-toolbar-label">截止日期</span>
            <span style={{ width: 148 }}><Input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></span>
            <Button size="sm" onClick={() => { setFrom(initial.from); setTo(initial.to) }}>重置区间</Button>
            <Button size="sm" icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">口径：已过账销售发票 · 金额为不含税销售额</span>}
      />

      <ReportPaper
        title="销售分析表"
        company={company.name || ''}
        meta={['区间：' + (report.from || from || '—') + ' ~ ' + (report.to || to || '—'), '单位：人民币元', '制表日期：' + todayText()]}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">销售额（不含税）</div>
            <div className="erp-kpi-value">{money(summary.amount)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">销项税额</div>
            <div className="erp-kpi-value">{money(summary.tax)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">价税合计</div>
            <div className="erp-kpi-value">{money(summary.total)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">发票张数</div>
            <div className="erp-kpi-value">{summary.orders || 0}</div>
            <div className="erp-kpi-foot"><span>覆盖客户 {summary.customers || 0} 家</span></div>
          </div>
        </div>

        <div className="erp-split-2" style={{ marginBottom: 14 }}>
          <Section title="月度销售额与税额" icon="chart-bar">
            {monthChart.length ? (
              <BarChart
                height={210}
                data={monthChart}
                color="var(--accent)"
                secondaryColor="var(--amber)"
                formatter={(value) => money(value)}
                legend={[{ label: '销售额', color: 'var(--accent)' }, { label: '税额', color: 'var(--amber)' }]}
              />
            ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>所选区间没有销售数据。</div>}
          </Section>
          <Section title="客户 Top 6" icon="trending-up" extra={<span className="erp-muted">按价税合计</span>}>
            {customerBars.length ? (
              <MiniBars rows={customerBars} formatter={(value) => money(value)} />
            ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>所选区间没有客户销售数据。</div>}
          </Section>
        </div>

        <Section title="维度排行" icon="list" flush extra={<span className="erp-muted">Top 10</span>}>
          <div style={{ padding: '10px 12px 0' }}>
            <Tabs
              items={[
                { key: 'customer', label: '客户排行' },
                { key: 'product', label: '产品排行' },
                { key: 'salesman', label: '业务员排行' },
              ]}
              value={dimension}
              onChange={setDimension}
            />
          </div>
          <DataTable
            dense
            rows={dimensionRows.slice(0, 10)}
            rowKey={(row, index) => (row.customer_id || row.material_id || row.salesman || dimension) + '-' + index}
            loading={reportQuery.loading}
            columns={dimensionColumns}
            emptyTitle="没有排行数据"
            emptyDescription="调整日期区间后重试，或确认销售发票已过账。"
          />
        </Section>

        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <span>口径说明：销售分析按已过账销售发票统计，金额不含税；产品维度按发票明细汇总数量与金额，业务员取自客户档案的负责业务员。</span>
        </div>
        <ReportSignature items={['制表：销售部', '复核：财务部', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
