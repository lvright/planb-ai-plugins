/**
 * 资金分析：按期间展示资金流入流出、期末余额与应收应付资金占用。
 *
 * 数据来自 /reports/cash（现金类科目已过账分录 + 应收应付未结清余额）；
 * 页面只做汇总展示，报表可打印并导出月度明细。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { LineChart, MiniBars } from '../../charts.jsx'
import { money, shortPeriod } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'

function agingBars(aging) {
  const rows = Array.isArray(aging) ? aging : []
  return rows.map((row) => ({ label: row.label, value: Number(row.amount) || 0, tone: String(row.label).indexOf('逾期') === 0 ? 'warn' : '' }))
}

function OccupancyCard(props) {
  const { title, icon, data } = props || {}
  const info = data || {}
  const total = Number(info.total) || 0
  return (
    <Section title={title} icon={icon} extra={<Badge tone={Number(info.overdue) > 0 ? 'amber' : 'success'}>{info.count || 0} 笔</Badge>}>
      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <div className="erp-kpi">
          <div className="erp-kpi-label">合计占用</div>
          <div className="erp-kpi-value">{money(total)}</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">未到期</div>
          <div className="erp-kpi-value">{money(info.current)}</div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">已逾期</div>
          <div className="erp-kpi-value">{money(info.overdue)}</div>
          <div className="erp-kpi-foot"><span>逾期占比 {total > 0 ? (Number(info.overdue) / total * 100).toFixed(1) : '0.0'}%</span></div>
        </div>
      </div>
      {agingBars(info.aging).length ? (
        <MiniBars rows={agingBars(info.aging)} formatter={(value) => money(value)} />
      ) : <div className="erp-small erp-muted">没有未结清款项。</div>}
    </Section>
  )
}

export default function CashAnalysisPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')

  const reportQuery = useQuery('/reports/cash', { period: targetPeriod })
  const report = reportQuery.data || {}
  const trend = Array.isArray(report.trend) ? report.trend : []
  const current = trend.length ? trend[trend.length - 1] : {}
  const receivable = report.receivable || {}
  const payable = report.payable || {}
  const totalIncome = trend.reduce((sum, row) => sum + (Number(row.income) || 0), 0)
  const totalExpense = trend.reduce((sum, row) => sum + (Number(row.expense) || 0), 0)
  const totalNet = trend.reduce((sum, row) => sum + (Number(row.net) || 0), 0)

  const chartData = trend.map((row) => ({
    label: shortPeriod(row.period),
    income: Number(row.income) || 0,
    expense: Number(row.expense) || 0,
  }))

  const exportCsv = () => {
    downloadCsv(
      '资金分析-' + targetPeriod + '.csv',
      ['期间', '资金流入', '资金流出', '净流量', '期末余额'],
      trend.map((row) => [row.period, Number(row.income) || 0, Number(row.expense) || 0, Number(row.net) || 0, Number(row.balance) || 0]),
    )
  }

  const header = (
    <PageHeader
      title="资金分析"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 资金流入流出与应收应付占用'}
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
    return <div>{header}<LoadingBlock label="正在汇总资金数据…" rows={6} /></div>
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
        right={<span className="erp-small erp-muted">口径：现金类科目 1001 / 100201 / 100202 的已过账借贷发生额</span>}
      />

      <ReportPaper
        title="资金分析表"
        company={company.name || ''}
        meta={['期间：' + targetPeriod, '单位：人民币元', '制表日期：' + todayText()]}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">期末资金余额</div>
            <div className="erp-kpi-value">{money(current.balance)}</div>
            <div className="erp-kpi-foot"><span>库存现金 + 银行存款</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">本期资金流入</div>
            <div className="erp-kpi-value">{money(current.income)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">本期资金流出</div>
            <div className="erp-kpi-value">{money(current.expense)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">本期净流量</div>
            <div className="erp-kpi-value">{money(current.net)}</div>
            <div className="erp-kpi-foot"><span>{Number(current.net) >= 0 ? '净流入' : '净流出'}</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">应收资金占用</div>
            <div className="erp-kpi-value">{money(receivable.total)}</div>
            <div className="erp-kpi-foot"><span>逾期 {money(receivable.overdue)}</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">应付资金占用</div>
            <div className="erp-kpi-value">{money(payable.total)}</div>
            <div className="erp-kpi-foot"><span>逾期 {money(payable.overdue)}</span></div>
          </div>
        </div>

        <Section title="资金流入流出趋势" icon="chart-line" extra={<span className="erp-muted">最近 24 期</span>}>
          {chartData.length ? (
            <LineChart
              height={225}
              data={chartData}
              series={[
                { key: 'income', label: '资金流入', color: 'var(--success)' },
                { key: 'expense', label: '资金流出', color: 'var(--danger)' },
              ]}
              formatter={(value) => money(value)}
            />
          ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>没有可展示的资金趋势数据。</div>}
        </Section>

        <div className="erp-split-2" style={{ marginTop: 12, marginBottom: 12 }}>
          <OccupancyCard title="应收资金占用" icon="credit-card" data={receivable} />
          <OccupancyCard title="应付资金占用" icon="credit-card" data={payable} />
        </div>

        <Section title="简版现金流量" icon="table" flush>
          <DataTable
            dense
            rows={trend}
            rowKey="period"
            columns={[
              { key: 'period', title: '期间', width: 100 },
              { key: 'income', title: '资金流入', align: 'right', width: 150, render: (row) => money(row.income) },
              { key: 'expense', title: '资金流出', align: 'right', width: 150, render: (row) => money(row.expense) },
              {
                key: 'net', title: '净流量', align: 'right', width: 150,
                render: (row) => <span className="erp-num" style={{ color: Number(row.net) < 0 ? 'var(--danger)' : 'var(--success)' }}>{money(row.net)}</span>,
              },
              { key: 'balance', title: '期末余额', align: 'right', width: 160, render: (row) => money(row.balance) },
            ]}
            summary={[
              { label: '累计流入', value: money(totalIncome) },
              { label: '累计流出', value: money(totalExpense) },
              { label: '累计净流量', value: money(totalNet) },
            ]}
            emptyTitle="没有现金流量数据"
            emptyDescription="选择其他期间，或确认收付款凭证已过账。"
          />
        </Section>

        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <span>口径说明：资金流入流出按现金类科目（库存现金、银行存款）的已过账借贷发生额统计，期末余额为期初余额累计到该期间的余额；应收应付占用为未结清余额，逾期按到期日与今天比较。</span>
        </div>
        <ReportSignature items={['制表：财务部', '审核：', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
