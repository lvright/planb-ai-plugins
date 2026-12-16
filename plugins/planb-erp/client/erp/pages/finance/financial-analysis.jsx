/**
 * 财务分析：常用财务比率、近 6 期趋势与本期结构。
 *
 * 比率与趋势都由宿主服务基于已过账凭证计算；权益报酬率（ROE）在页面内
 * 由净利润 / 期末所有者权益推导，用于补足服务端未提供的指标。
 */
import React, { useEffect, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { BarChart, Donut, LineChart } from '../../charts.jsx'
import { Badge, Button, DataTable, EmptyState, ErrorBlock, Kpi, LoadingBlock, PageHeader, Section, Select, Toolbar } from '../../ui.jsx'
import { compact, money, periodLabel } from '../../format.js'
import { FinanceReportActions } from '../../finance-report.jsx'

const STATUS_LABEL = { good: '良好', watch: '关注', bad: '预警' }
const STATUS_TONE = { good: 'success', watch: 'amber', bad: 'danger' }

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
}

function ratioText(ratio) {
  const value = Number(ratio.value) || 0
  if (ratio.unit === '%') return value.toFixed(2) + '%'
  return value.toFixed(2) + ' ' + (ratio.unit || '')
}

function verdict(ratio) {
  if (ratio.status === 'bad') return '低于关注线，需要重点改善'
  if (ratio.status === 'watch') return '接近关注线，建议持续跟踪'
  return '处于合理区间'
}

export default function FinancialAnalysisPage() {
  const { bootstrap, currentPeriod, navigate } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const query = useQuery('/accounting/financial-analysis', { period }, { enabled: Boolean(period) })
  const company = (bootstrap && bootstrap.company) || {}
  const data = query.data
  const ratios = data && Array.isArray(data.ratios) ? data.ratios : []
  const byKey = {}
  for (const ratio of ratios) byKey[ratio.key] = ratio
  const trends = data && Array.isArray(data.trends) ? data.trends : []
  const equity = data ? Number(data.equity) || 0 : 0
  const netProfit = data ? Number(data.netProfit) || 0 : 0
  const roe = equity > 0 ? netProfit / equity * 100 : 0
  const revenue = data ? Number(data.revenue) || 0 : 0

  const trendData = trends.map((item) => ({
    label: String(item.period || '').slice(5) + '月',
    revenue: Number(item.revenue) || 0,
    profit: Number(item.profit) || 0,
    margin: Number(item.margin) || 0,
  }))
  const structureAmount = (label) => {
    const rows = data && Array.isArray(data.structure) ? data.structure : []
    const row = rows.find((item) => item.label === label)
    return row ? Number(row.amount) || 0 : 0
  }
  const cost = structureAmount('营业成本')
  const expense = structureAmount('期间费用')
  const totalProfit = structureAmount('利润总额')
  const incomeStructure = [
    { label: '营业成本', value: cost },
    { label: '期间费用', value: expense },
    { label: '利润总额', value: totalProfit },
  ].filter((item) => Math.abs(item.value) > 0.004)

  const conclusions = []
  if (byKey.current_ratio) conclusions.push('流动比率 ' + ratioText(byKey.current_ratio) + '，' + verdict(byKey.current_ratio) + '，短期偿债能力' + (byKey.current_ratio.status === 'good' ? '较稳健' : '偏紧') + '。')
  if (byKey.debt_ratio) conclusions.push('资产负债率 ' + ratioText(byKey.debt_ratio) + '，' + verdict(byKey.debt_ratio) + '，长期偿债压力' + (byKey.debt_ratio.status === 'bad' ? '较大' : '可控') + '。')
  if (byKey.gross_margin) conclusions.push('毛利率 ' + ratioText(byKey.gross_margin) + '，' + verdict(byKey.gross_margin) + '；本期营业收入 ' + money(revenue) + '。')
  if (byKey.net_margin) conclusions.push('净利率 ' + ratioText(byKey.net_margin) + '，' + verdict(byKey.net_margin) + '；本期净利润 ' + money(netProfit) + '，ROE ' + roe.toFixed(2) + '%。')
  if (byKey.inventory_turnover) conclusions.push('存货周转率 ' + ratioText(byKey.inventory_turnover) + '，' + verdict(byKey.inventory_turnover) + '，关注库存资金占用。')
  if (byKey.ar_turnover) conclusions.push('应收账款周转率 ' + ratioText(byKey.ar_turnover) + '，' + verdict(byKey.ar_turnover) + '，建议结合应收账龄一起看。')

  const header = (
    <PageHeader
      title="财务分析"
      subtitle="基于已过账凭证计算比率、趋势与结构；指标阈值只作经营监控参考，不构成审计结论。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <FinanceReportActions title="财务分析" period={period} orientation="portrait" disabled={!data} />
          <Button icon="chart-pie" onClick={() => navigate('balance-sheet')}>资产负债表</Button>
        </>
      )}
    />
  )

  if (!periods.length) {
    return (
      <div>
        {header}
        <EmptyState icon="calendar" title="尚未设置会计期间" description="请先在系统设置 · 会计期间中创建期间，或执行开账初始化。" />
      </div>
    )
  }

  const ratioColumns = [
    { key: 'label', title: '指标', width: 150 },
    { key: 'value', title: '本期数值', width: 120, align: 'right', render: (row) => <span className="erp-num">{ratioText(row)}</span> },
    { key: 'target', title: '参考目标', width: 110, align: 'right', render: (row) => <span className="erp-num">{String(row.target) + (row.unit === '%' ? '%' : ' ' + (row.unit || ''))}</span> },
    { key: 'status', title: '评价', width: 88, render: (row) => <Badge tone={STATUS_TONE[row.status] || 'neutral'}>{STATUS_LABEL[row.status] || row.status}</Badge> },
    { key: 'hint', title: '说明', render: (row) => <span className="erp-small erp-muted">{verdict(row)}</span> },
  ]

  return (
    <div>
      {header}
      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">{query.loading ? '正在刷新…' : company.name || ''}</span>}
      />
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!data && !query.error ? <LoadingBlock label="正在计算财务指标…" rows={8} /> : null}
      {data ? (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
            <Kpi
              label="流动比率"
              value={byKey.current_ratio ? ratioText(byKey.current_ratio) : '—'}
              tone={byKey.current_ratio && byKey.current_ratio.status === 'good' ? 'accent' : undefined}
              foot={<span>速动比率 {byKey.quick_ratio ? ratioText(byKey.quick_ratio) : '—'}</span>}
              icon="scale"
            />
            <Kpi
              label="资产负债率"
              value={byKey.debt_ratio ? ratioText(byKey.debt_ratio) : '—'}
              tone={byKey.debt_ratio && byKey.debt_ratio.status !== 'good' ? 'warn' : undefined}
              foot={<span>参考目标 {byKey.debt_ratio ? byKey.debt_ratio.target + '%' : '—'}</span>}
              icon="percent"
            />
            <Kpi
              label="毛利率"
              value={byKey.gross_margin ? ratioText(byKey.gross_margin) : '—'}
              foot={<span>净利率 {byKey.net_margin ? ratioText(byKey.net_margin) : '—'}</span>}
              icon="trending-up"
            />
            <Kpi
              label="权益报酬率（ROE）"
              value={roe.toFixed(2) + '%'}
              foot={<span>净利润 / 期末所有者权益</span>}
              icon="chart-line"
              tone={roe >= 8 ? 'accent' : undefined}
            />
            <Kpi
              label="应收账款周转率"
              value={byKey.ar_turnover ? ratioText(byKey.ar_turnover) : '—'}
              foot={<span>营业收入 / 期末应收</span>}
              icon="credit-card"
            />
            <Kpi
              label="存货周转率"
              value={byKey.inventory_turnover ? ratioText(byKey.inventory_turnover) : '—'}
              foot={<span>营业成本 / 期末存货</span>}
              icon="box"
            />
          </div>

          <div className="erp-split-2" style={{ marginBottom: 12 }}>
            <Section title="收入与利润趋势" icon="chart-line" extra={<span className="erp-muted erp-small">近 6 期</span>}>
              <LineChart
                height={220}
                data={trendData}
                series={[
                  { key: 'revenue', label: '营业收入', color: 'var(--accent)' },
                  { key: 'profit', label: '净利润', color: 'var(--success)' },
                ]}
                formatter={(value) => money(value)}
              />
              <div className="erp-divider" />
              <BarChart
                height={150}
                data={trendData.map((item) => ({ label: item.label, value: item.margin }))}
                formatter={(value) => String(value) + '%'}
                color="var(--amber)"
              />
              <div className="erp-small erp-muted" style={{ marginTop: 4 }}>下方柱状图为各期净利率（%）。</div>
            </Section>
            <div className="erp-stack">
              <Section title="本期收入构成" icon="chart-pie">
                {incomeStructure.length ? (
                  <Donut
                    data={incomeStructure.map((item, index) => ({
                      ...item,
                      color: index === 0 ? 'var(--accent)' : index === 1 ? 'var(--amber)' : 'var(--success)',
                    }))}
                    centerValue={compact(revenue)}
                    centerLabel="营业收入"
                    size={150}
                  />
                ) : (
                  <div className="erp-small erp-muted">本期没有可分解的收入结构。</div>
                )}
              </Section>
              <Section title="资产与权益规模" icon="layers">
                <div className="erp-desc">
                  <dt>资产总计</dt><dd className="erp-num">{money(data.assets)}</dd>
                  <dt>负债合计</dt><dd className="erp-num">{money(data.liabilities)}</dd>
                  <dt>所有者权益合计</dt><dd className="erp-num">{money(data.equity)}</dd>
                  <dt>营业收入</dt><dd className="erp-num">{money(data.revenue)}</dd>
                  <dt>净利润</dt><dd className="erp-num">{money(data.netProfit)}</dd>
                </div>
              </Section>
            </div>
          </div>

          <Section title="指标明细" icon="activity" flush>
            <DataTable dense columns={ratioColumns} rows={ratios} rowKey="key" />
          </Section>

          <Section title="分析结论" icon="file-text">
            {conclusions.length ? (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.9 }}>
                {conclusions.map((text, index) => <li key={index}>{text}</li>)}
              </ul>
            ) : (
              <div className="erp-small erp-muted">本期数据不足以形成分析结论。</div>
            )}
            <div className="erp-divider" />
            <div className="erp-small erp-muted">
              分析期间：{periodLabel(data.period)} · 指标口径见《财务分析》服务；比率越高越好或越低越好按指标性质判断，仅作经营参考。
            </div>
          </Section>
        </>
      ) : null}
    </div>
  )
}
