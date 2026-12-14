/**
 * 利润分析：按期间展示收入、成本、费用、利润与利润率的月度趋势与归因。
 *
 * 数据来自 /reports/profit（已过账凭证，不含结转凭证）；归因文字由报表
 * 数据实时计算，不做静态结论。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { LineChart } from '../../charts.jsx'
import { money, pctRaw, shortPeriod } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'

function percentOf(part, total) {
  const base = Number(total) || 0
  return base > 0 ? (Number(part) || 0) / base * 100 : 0
}

export default function ProfitAnalysisPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')

  const reportQuery = useQuery('/reports/profit', { period: targetPeriod })
  const report = reportQuery.data || {}
  const trend = Array.isArray(report.trend) ? report.trend : []
  const summary = report.summary || {}

  const chartData = trend.map((row) => ({
    label: shortPeriod(row.period),
    revenue: Number(row.revenue) || 0,
    cost: Number(row.cost) || 0,
    profit: Number(row.profit) || 0,
  }))
  const currentIndex = trend.findIndex((row) => row.period === targetPeriod)
  const current = currentIndex >= 0 ? trend[currentIndex] : (trend.length ? trend[trend.length - 1] : summary)
  const previous = currentIndex > 0 ? trend[currentIndex - 1] : (trend.length > 1 ? trend[trend.length - 2] : null)
  const grossProfit = (Number(current.revenue) || 0) - (Number(current.cost) || 0)
  const revenueChange = previous && Number(previous.revenue) > 0
    ? ((Number(current.revenue) || 0) - Number(previous.revenue)) / Number(previous.revenue) * 100
    : 0
  const profitChange = previous && Math.abs(Number(previous.profit)) > 0.004
    ? ((Number(current.profit) || 0) - Number(previous.profit)) / Math.abs(Number(previous.profit)) * 100
    : 0

  const tableRows = trend.map((row, index) => {
    const prev = index > 0 ? trend[index - 1] : null
    const change = prev && Math.abs(Number(prev.profit)) > 0.004
      ? ((Number(row.profit) || 0) - Number(prev.profit)) / Math.abs(Number(prev.profit)) * 100
      : null
    return { ...row, change }
  })

  const exportCsv = () => {
    downloadCsv(
      '利润分析-' + targetPeriod + '.csv',
      ['期间', '营业收入', '营业成本', '期间费用', '净利润', '利润率(%)', '利润环比(%)'],
      trend.map((row) => {
        const index = trend.indexOf(row)
        const prev = index > 0 ? trend[index - 1] : null
        const change = prev && Math.abs(Number(prev.profit)) > 0.004
          ? ((Number(row.profit) || 0) - Number(prev.profit)) / Math.abs(Number(prev.profit)) * 100
          : ''
        return [row.period, Number(row.revenue) || 0, Number(row.cost) || 0, Number(row.expense) || 0, Number(row.profit) || 0, Number(row.margin) || 0, change === '' ? '' : change.toFixed(2)]
      }),
    )
  }

  const header = (
    <PageHeader
      title="利润分析"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 收入成本费用结构与利润率趋势'}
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
    return <div>{header}<LoadingBlock label="正在汇总利润数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">口径：已过账凭证的收入、成本与费用类科目，不含结转损益凭证</span>}
      />

      <ReportPaper
        title="利润分析表"
        company={company.name || ''}
        meta={['期间：' + targetPeriod, '单位：人民币元', '制表日期：' + todayText()]}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">营业收入</div>
            <div className="erp-kpi-value">{money(current.revenue)}</div>
            <div className="erp-kpi-foot">
              <Badge tone={revenueChange >= 0 ? 'success' : 'danger'}>{revenueChange >= 0 ? '同比上升' : '同比下降'} {Math.abs(revenueChange).toFixed(1)}%</Badge>
              <span>较上期</span>
            </div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">营业成本</div>
            <div className="erp-kpi-value">{money(current.cost)}</div>
            <div className="erp-kpi-foot"><span>毛利率 {pctRaw(percentOf(grossProfit, current.revenue), 2)}</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">期间费用</div>
            <div className="erp-kpi-value">{money(current.expense)}</div>
            <div className="erp-kpi-foot"><span>费用率 {pctRaw(percentOf(current.expense, current.revenue), 2)}</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">净利润</div>
            <div className="erp-kpi-value">{money(current.profit)}</div>
            <div className="erp-kpi-foot">
              <Badge tone={profitChange >= 0 ? 'success' : 'danger'}>{profitChange >= 0 ? '增长' : '下降'} {Math.abs(profitChange).toFixed(1)}%</Badge>
            </div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">净利率</div>
            <div className="erp-kpi-value">{pctRaw(percentOf(current.profit, current.revenue), 2)}</div>
            <div className="erp-kpi-foot"><span>净利润 / 营业收入</span></div>
          </div>
        </div>

        <Section title="收入、成本与利润趋势" icon="chart-line" extra={<span className="erp-muted">最近 24 期</span>}>
          {chartData.length ? (
            <LineChart
              height={230}
              data={chartData}
              series={[
                { key: 'revenue', label: '营业收入', color: 'var(--accent)' },
                { key: 'cost', label: '营业成本', color: 'var(--amber)' },
                { key: 'profit', label: '净利润', color: 'var(--success)' },
              ]}
              formatter={(value) => money(value)}
            />
          ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>没有可展示的利润趋势数据。</div>}
        </Section>

        <div style={{ height: 12 }} />

        <Section title="利润归因" icon="info">
          <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.9 }}>
            <div>毛利 = 营业收入 − 营业成本 = {money(grossProfit)}，毛利率 {pctRaw(percentOf(grossProfit, current.revenue), 2)}。</div>
            <div>期间费用 {money(current.expense)}，费用率 {pctRaw(percentOf(current.expense, current.revenue), 2)}，是毛利到净利润的主要扣减项。</div>
            <div>
              与上期相比，收入{(revenueChange >= 0 ? '增加' : '减少')} {Math.abs(revenueChange).toFixed(1)}%，净利润{(profitChange >= 0 ? '增加' : '减少')} {Math.abs(profitChange).toFixed(1)}%
              {previous ? '（上期 ' + previous.period + '）' : ''}。
            </div>
            <div>当前净利率 {pctRaw(percentOf(current.profit, current.revenue), 2)}；利润率改善主要取决于毛利提升与费用率下降。</div>
          </div>
        </Section>

        <div style={{ height: 12 }} />

        <Section title="月度明细" icon="table" flush>
          <DataTable
            dense
            rows={tableRows}
            rowKey="period"
            columns={[
              { key: 'period', title: '期间', width: 100 },
              { key: 'revenue', title: '营业收入', align: 'right', width: 140, render: (row) => money(row.revenue) },
              { key: 'cost', title: '营业成本', align: 'right', width: 140, render: (row) => money(row.cost) },
              { key: 'expense', title: '期间费用', align: 'right', width: 140, render: (row) => money(row.expense) },
              { key: 'profit', title: '净利润', align: 'right', width: 140, render: (row) => <span className="erp-num" style={{ color: Number(row.profit) < 0 ? 'var(--danger)' : undefined }}>{money(row.profit)}</span> },
              { key: 'margin', title: '利润率', align: 'right', width: 96, render: (row) => pctRaw(row.margin, 2) },
              {
                key: 'change', title: '利润环比', align: 'right', width: 104,
                render: (row) => row.change === null || row.change === undefined
                  ? <span className="erp-dim">—</span>
                  : <span className="erp-num" style={{ color: row.change >= 0 ? 'var(--success)' : 'var(--danger)' }}>{row.change >= 0 ? '+' : ''}{row.change.toFixed(1)}%</span>,
              },
            ]}
            summary={[
              { label: '累计收入', value: money(trend.reduce((sum, row) => sum + (Number(row.revenue) || 0), 0)) },
              { label: '累计净利润', value: money(trend.reduce((sum, row) => sum + (Number(row.profit) || 0), 0)) },
            ]}
            emptyTitle="没有利润数据"
            emptyDescription="选择其他期间，或确认收入、成本与费用凭证已过账。"
          />
        </Section>

        <ReportSignature items={['制表：财务部', '审核：', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
