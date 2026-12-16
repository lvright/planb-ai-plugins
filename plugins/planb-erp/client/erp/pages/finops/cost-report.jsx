/**
 * 成本报表：按期间展示成本构成、完工情况与工单成本分摊，可打印与导出。
 *
 * 页面读取 /cost/summary 与 /reports/production 两份真实数据；工单分摊成本
 * 是按完工数量占比对本期总成本的估算，仅用于结构分析，正式结转以总账为准。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Progress, Section,
  Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { BarChart, Donut } from '../../charts.jsx'
import { money, qty } from '../../format.js'
import {
  downloadCsv, isPeriodClosed, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'

function rateOf(row) {
  const planned = Number(row.qty) || 0
  const completed = Number(row.completed_qty) || 0
  return planned > 0 ? Math.min(100, completed / planned * 100) : 0
}

export default function CostReportPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [period, setPeriod] = useState(currentPeriod || '')

  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')

  const summaryQuery = useQuery('/cost/summary', { period: targetPeriod })
  const productionQuery = useQuery('/reports/production', { period: targetPeriod })

  const summary = summaryQuery.data || {}
  const production = productionQuery.data || {}
  const workOrders = Array.isArray(summary.work_orders) ? summary.work_orders : []
  const totalCost = Number(summary.total_cost) || 0
  const structure = [
    { label: '材料成本', value: Number(summary.material_cost) || 0, color: 'var(--accent)' },
    { label: '人工成本', value: Number(summary.labor_cost) || 0, color: 'var(--amber)' },
    { label: '制造费用', value: Number(summary.overhead_cost) || 0, color: 'var(--success)' },
  ]
  const allocationRows = workOrders.map((row) => {
    const rate = rateOf(row)
    return {
      ...row,
      rate,
      allocated: totalCost * rate / 100,
    }
  })
  const workshopRows = Array.isArray(production.byWorkshop) ? production.byWorkshop : []
  const workshopChart = workshopRows.map((row) => ({
    label: String(row.workshop || '').replace('厂房', ''),
    value: Number(row.qty) || 0,
    value2: Number(row.completed_qty) || 0,
  }))

  const exportCsv = () => {
    downloadCsv(
      '成本报表-' + targetPeriod + '.csv',
      ['工单号', '产品编码', '产品名称', '计划数量', '完工数量', '完工率(%)', '分摊成本'],
      allocationRows.map((row) => [
        row.number,
        row.material_code,
        row.material_name,
        Number(row.qty) || 0,
        Number(row.completed_qty) || 0,
        row.rate.toFixed(2),
        row.allocated.toFixed(2),
      ]),
    )
  }

  const header = (
    <PageHeader
      title="成本报表"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 成本构成与工单完工分析'}
      actions={(
        <>
          <FinanceReportActions title="成本报表" period={period} orientation="landscape" disabled={!summaryQuery.data} filename={'成本报表-' + period} />
          <Button icon="refresh" onClick={() => { summaryQuery.reload(); productionQuery.reload() }}>刷新</Button>
        </>
      )}
    />
  )

  if (summaryQuery.error) {
    return <div>{header}<ErrorBlock error={summaryQuery.error} onRetry={() => summaryQuery.reload()} /></div>
  }
  if (summaryQuery.loading && !summaryQuery.data) {
    return <div>{header}<LoadingBlock label="正在生成成本报表…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => { summaryQuery.reload(); productionQuery.reload() }}>刷新</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            成本状态 <Badge tone={summary.status === 'calculated' || summary.status === 'posted' ? 'success' : 'neutral'}>
              {summary.status === 'calculated' || summary.status === 'posted' ? '已计算' : '未计算'}
            </Badge>
            {isPeriodClosed(bootstrap, targetPeriod) ? <span style={{ marginLeft: 8 }}>期间已结账</span> : null}
          </span>
        )}
      />

      <ReportPaper
        title="生产成本报表"
        company={company.name || ''}
        meta={['期间：' + targetPeriod, '制表日期：' + todayText(), '单位：人民币元']}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">本期总成本</div>
            <div className="erp-kpi-value">{money(totalCost)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">完工成本</div>
            <div className="erp-kpi-value">{money(summary.finished_cost)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">期末在产品</div>
            <div className="erp-kpi-value">{money(summary.wip)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">工单完工率</div>
            <div className="erp-kpi-value">{Number(production.completionRate || 0).toFixed(1)}%</div>
          </div>
        </div>

        <div className="erp-split-2" style={{ marginBottom: 14 }}>
          <Section title="成本构成" icon="chart-pie">
            {totalCost > 0 ? (
              <Donut
                data={structure}
                size={156}
                centerValue={(totalCost / 10000).toFixed(2) + ' 万'}
                centerLabel="本期总成本"
              />
            ) : (
              <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>本期尚未归集成本，无法绘制成本构成。</div>
            )}
          </Section>
          <Section title="车间完工情况" icon="factory" extra={<span className="erp-muted">计划数量 / 完工数量</span>}>
            {workshopChart.length ? (
              <BarChart
                height={190}
                data={workshopChart}
                color="var(--accent)"
                secondaryColor="var(--success)"
                formatter={(value) => qty(value)}
                legend={[{ label: '计划数量', color: 'var(--accent)' }, { label: '完工数量', color: 'var(--success)' }]}
              />
            ) : (
              <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>本期没有生产工单数据。</div>
            )}
          </Section>
        </div>

        <Section title="工单成本分摊" icon="table" extra={<span className="erp-muted">按完工数量占比分摊本期总成本</span>} flush>
          <DataTable
            dense
            rows={allocationRows}
            rowKey="id"
            loading={summaryQuery.loading}
            columns={[
              { key: 'number', title: '工单号', width: 128 },
              { key: 'material_code', title: '产品编码', width: 130 },
              { key: 'material_name', title: '产品名称' },
              { key: 'qty', title: '计划数量', align: 'right', width: 92, render: (row) => qty(row.qty) },
              { key: 'completed_qty', title: '完工数量', align: 'right', width: 92, render: (row) => qty(row.completed_qty) },
              {
                key: 'rate', title: '完工率', align: 'right', width: 118,
                render: (row) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                    <span style={{ width: 44, display: 'inline-block' }}><Progress value={row.rate} tone={row.rate >= 100 ? 'success' : 'accent'} /></span>
                    <span className="erp-num">{row.rate.toFixed(1)}%</span>
                  </span>
                ),
              },
              { key: 'allocated', title: '分摊成本', align: 'right', width: 130, render: (row) => money(row.allocated) },
              { key: 'workshop', title: '车间', width: 140 },
            ]}
            summary={[
              { label: '本期总成本', value: money(totalCost) },
              { label: '完工成本', value: money(summary.finished_cost) },
              { label: '在产品', value: money(summary.wip) },
            ]}
            emptyTitle="本期没有生产工单"
            emptyDescription="生产工单下达并归集成成本后，这里会按完工比例展示产品分摊。"
          />
        </Section>

        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <span>口径说明：成本构成来自总账 5001、5101 与工资表归集；工单分摊按完工数量占比估算，仅用于产品结构分析，正式成本结转以总账「生产成本」科目发生额为准。</span>
        </div>

        <ReportSignature items={['制表：财务部', '审核：', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
