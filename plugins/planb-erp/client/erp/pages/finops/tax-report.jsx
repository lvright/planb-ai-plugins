/**
 * 税务报表：按年度展示各月销项、进项与应纳增值税，并汇总年度税负。
 *
 * 数据来自 /reports/tax（已过账凭证的应交增值税明细发生额），
 * 报表支持正式 A4 打印与完整格式化 Excel 导出。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { BarChart, LineChart } from '../../charts.jsx'
import { money, pctRaw } from '../../format.js'
import {
  downloadCsv, printReport, ReportPaper, ReportSignature, todayText, yearOptionsOf,
} from '../reports/report-common.jsx'

export default function TaxReportPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [year, setYear] = useState(() => Number(String(currentPeriod || '').slice(0, 4)) || new Date().getFullYear())

  const years = useMemo(() => yearOptionsOf(bootstrap, year), [bootstrap, year])
  const reportQuery = useQuery('/reports/tax', { year })

  const report = reportQuery.data || {}
  const months = Array.isArray(report.months) ? report.months : []
  const summary = report.summary || {}
  const monthLabel = (period) => Number(String(period).slice(5, 7)) + ' 月'
  const chartData = months.map((row) => ({
    label: monthLabel(row.period),
    value: Number(row.output_tax) || 0,
    value2: Number(row.input_tax) || 0,
  }))
  const payableTrend = months.map((row) => ({
    label: monthLabel(row.period),
    value: Number(row.vat_payable) || 0,
  }))
  const totalPayable = Number(summary.vat_payable) || 0
  const avgPayable = months.length ? totalPayable / months.length : 0
  const outputTotal = Number(summary.output_tax) || 0
  const inputTotal = Number(summary.input_tax) || 0
  const taxBurden = Number(summary.output_tax) > 0 ? totalPayable / Number(summary.output_tax) * 100 : 0

  const exportCsv = () => {
    downloadCsv(
      '税务报表-' + year + '.csv',
      ['月份', '销项税额', '进项税额', '应纳增值税'],
      months.map((row) => [row.period, Number(row.output_tax) || 0, Number(row.input_tax) || 0, Number(row.vat_payable) || 0]),
    )
  }

  const header = (
    <PageHeader
      title="税务报表"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + year + ' 年度 · 按月销项、进项与应纳增值税汇总'}
      actions={(
        <>
          <FinanceReportActions title="税务报表" period={year + ' 年'} orientation="landscape" disabled={!reportQuery.data} filename={'税务报表-' + year} />
          <Button icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  if (reportQuery.error) {
    return <div>{header}<ErrorBlock error={reportQuery.error} onRetry={() => reportQuery.reload()} /></div>
  }
  if (reportQuery.loading && !reportQuery.data) {
    return <div>{header}<LoadingBlock label="正在汇总税务数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">年度</span>
            <Select value={String(year)} onChange={(event) => setYear(Number(event.target.value))}
              options={years.map((item) => ({ value: String(item), label: item + ' 年' }))} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">口径：已过账凭证的应交增值税明细（22210102 / 22210101），不含结转凭证</span>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi">
          <div className="erp-kpi-label">年度销项税额</div>
          <div className="erp-kpi-value">{money(outputTotal)}</div>
          <div className="erp-kpi-foot"><span>{year} 年 12 个月合计</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">年度进项税额</div>
          <div className="erp-kpi-value">{money(inputTotal)}</div>
          <div className="erp-kpi-foot"><span>可抵扣进项合计</span></div>
        </div>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">年度应纳增值税</div>
          <div className="erp-kpi-value">{money(totalPayable)}</div>
          <div className="erp-kpi-foot"><span>月均 {money(avgPayable)}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">应纳占销项比率</div>
          <div className="erp-kpi-value">{pctRaw(taxBurden, 2)}</div>
          <div className="erp-kpi-foot"><span>反映进项抵扣后的实际税负</span></div>
        </div>
      </div>

      <ReportPaper
        title="增值税月度汇总表"
        company={company.name || ''}
        meta={['年度：' + year, '单位：人民币元', '制表日期：' + todayText()]}
      >
        <div className="erp-split-2" style={{ marginBottom: 14 }}>
          <Section title="销项税额与进项税额" icon="chart-bar">
            {months.length ? (
              <BarChart
                height={200}
                data={chartData}
                color="var(--accent)"
                secondaryColor="var(--amber)"
                formatter={(value) => money(value)}
                legend={[{ label: '销项税额', color: 'var(--accent)' }, { label: '进项税额', color: 'var(--amber)' }]}
              />
            ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>该年度没有税务数据。</div>}
          </Section>
          <Section title="应纳增值税趋势" icon="chart-line" extra={<span className="erp-muted">按月应纳</span>}>
            {months.length ? (
              <LineChart
                height={200}
                data={payableTrend}
                series={[{ key: 'value', label: '应纳增值税', color: 'var(--accent)' }]}
                formatter={(value) => money(value)}
              />
            ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>该年度没有可展示的应纳增值税数据。</div>}
          </Section>
        </div>

        <Section title="按月明细" icon="table" flush>
          <DataTable
            dense
            rows={months}
            rowKey="period"
            columns={[
              { key: 'period', title: '月份', width: 110 },
              { key: 'output_tax', title: '销项税额', align: 'right', width: 150, render: (row) => money(row.output_tax) },
              { key: 'input_tax', title: '进项税额', align: 'right', width: 150, render: (row) => money(row.input_tax) },
              {
                key: 'vat_payable', title: '应纳增值税', align: 'right', width: 150,
                render: (row) => (
                  <span className="erp-num" style={{ color: Number(row.vat_payable) > 0 ? 'var(--ink)' : 'var(--ink-3)' }}>
                    {money(row.vat_payable)}
                  </span>
                ),
              },
              {
                key: 'burden', title: '抵扣后税负率', align: 'right', width: 120,
                render: (row) => {
                  const output = Number(row.output_tax) || 0
                  return <span className="erp-num">{output > 0 ? pctRaw((Number(row.vat_payable) || 0) / output * 100, 2) : '—'}</span>
                },
              },
              { key: 'status', title: '状态', width: 90, render: (row) => (
                Number(row.vat_payable) > 0 ? <Badge tone="amber">应缴</Badge> : <Badge tone="neutral">留抵</Badge>
              ) },
            ]}
            summary={[
              { label: '年度销项', value: money(outputTotal) },
              { label: '年度进项', value: money(inputTotal) },
              { label: '年度应纳', value: money(totalPayable) },
            ]}
            emptyTitle="该年度没有税务数据"
            emptyDescription="在对应年度登记发票并生成凭证后，这里会按月汇总应纳增值税。"
          />
        </Section>

        <ReportSignature items={['制表：财务部', '复核：', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
