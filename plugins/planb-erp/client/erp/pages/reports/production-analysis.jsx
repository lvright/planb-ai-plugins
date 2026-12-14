/**
 * 生产分析：按期间分析工单完成率、车间与产品维度产量。
 *
 * 数据来自 /reports/production（生产工单与完工数量）；报表可打印，
 * 产品明细可导出 CSV。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Progress, Section, Select, Toolbar,
} from '../../ui.jsx'
import { BarChart } from '../../charts.jsx'
import { qty } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'

function completionOf(row) {
  const planned = Number(row.qty) || 0
  const completed = Number(row.completed_qty) || 0
  return planned > 0 ? completed / planned * 100 : 0
}

export default function ProductionAnalysisPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')

  const reportQuery = useQuery('/reports/production', { period: targetPeriod })
  const report = reportQuery.data || {}
  const summary = report.summary || {}
  const workshops = Array.isArray(report.byWorkshop) ? report.byWorkshop : []
  const products = Array.isArray(report.byProduct) ? report.byProduct : []
  const completionRate = Number(report.completionRate) || 0

  const workshopChart = workshops.map((row) => ({
    label: String(row.workshop || '').replace('厂房', '').replace('线', ''),
    value: Number(row.qty) || 0,
    value2: Number(row.completed_qty) || 0,
  }))

  const exportCsv = () => {
    downloadCsv(
      '生产分析-' + targetPeriod + '.csv',
      ['物料编码', '产品名称', '工单数', '计划数量', '完工数量', '完工率(%)'],
      products.map((row) => [row.code, row.name, row.orders, Number(row.qty) || 0, Number(row.completed_qty) || 0, completionOf(row).toFixed(2)]),
    )
  }

  const header = (
    <PageHeader
      title="生产分析"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 工单完成率与车间产量'}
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
    return <div>{header}<LoadingBlock label="正在汇总生产数据…" rows={6} /></div>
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
        right={<span className="erp-small erp-muted">口径：生产工单按期间统计，完工率按完工数量 / 计划数量</span>}
      />

      <ReportPaper
        title="生产分析表"
        company={company.name || ''}
        meta={['期间：' + targetPeriod, '单位：件', '制表日期：' + todayText()]}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">工单完工率</div>
            <div className="erp-kpi-value">{completionRate.toFixed(1)}%</div>
            <div className="erp-kpi-foot" style={{ display: 'block' }}><Progress value={Math.min(100, completionRate)} tone={completionRate >= 100 ? 'success' : 'accent'} /></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">工单数量</div>
            <div className="erp-kpi-value">{summary.orders || 0}</div>
            <div className="erp-kpi-foot"><span>已完工 {summary.completed_orders || 0} 张</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">计划产量</div>
            <div className="erp-kpi-value">{qty(summary.planned_qty)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">完工产量</div>
            <div className="erp-kpi-value">{qty(summary.completed_qty)}</div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">在制工单</div>
            <div className="erp-kpi-value">{summary.in_progress || 0}</div>
            <div className="erp-kpi-foot"><span>已下达或进行中</span></div>
          </div>
        </div>

        <Section title="车间计划与完工" icon="factory" extra={<span className="erp-muted">按车间汇总</span>}>
          {workshopChart.length ? (
            <BarChart
              height={210}
              data={workshopChart}
              color="var(--accent)"
              secondaryColor="var(--success)"
              formatter={(value) => qty(value)}
              legend={[{ label: '计划数量', color: 'var(--accent)' }, { label: '完工数量', color: 'var(--success)' }]}
            />
          ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>本期没有生产工单数据。</div>}
        </Section>

        <div style={{ height: 12 }} />

        <Section title="车间分析" icon="table" flush>
          <DataTable
            dense
            rows={workshops}
            rowKey="workshop"
            columns={[
              { key: 'workshop', title: '车间' },
              { key: 'orders', title: '工单数', align: 'right', width: 90, render: (row) => row.orders },
              { key: 'qty', title: '计划数量', align: 'right', width: 110, render: (row) => qty(row.qty) },
              { key: 'completed_qty', title: '完工数量', align: 'right', width: 110, render: (row) => qty(row.completed_qty) },
              {
                key: 'rate', title: '完工率', align: 'right', width: 130,
                render: (row) => (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                    <span style={{ width: 48, display: 'inline-block' }}><Progress value={Math.min(100, completionOf(row))} tone={completionOf(row) >= 100 ? 'success' : 'accent'} /></span>
                    <span className="erp-num">{completionOf(row).toFixed(1)}%</span>
                  </span>
                ),
              },
            ]}
            emptyTitle="本期没有车间生产数据"
            emptyDescription="生产工单下达后，车间产量会在这里汇总。"
          />
        </Section>

        <div style={{ height: 12 }} />

        <Section title="产品分析" icon="box" flush>
          <DataTable
            dense
            rows={products}
            rowKey="material_id"
            columns={[
              { key: 'code', title: '物料编码', width: 130 },
              { key: 'name', title: '产品名称' },
              { key: 'orders', title: '工单数', align: 'right', width: 90, render: (row) => row.orders },
              { key: 'qty', title: '计划数量', align: 'right', width: 110, render: (row) => qty(row.qty) },
              { key: 'completed_qty', title: '完工数量', align: 'right', width: 110, render: (row) => qty(row.completed_qty) },
              {
                key: 'rate', title: '完工率', align: 'right', width: 120,
                render: (row) => <span className="erp-num">{completionOf(row).toFixed(1)}%</span>,
              },
            ]}
            emptyTitle="本期没有产品生产数据"
            emptyDescription="生产工单关联物料后，产品产量会在这里汇总。"
          />
        </Section>

        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <span>口径说明：生产分析按工单期间统计计划数量与完工数量；工单状态为 planned / released / in_progress / completed，完工率为完工数量占计划数量的比例。</span>
        </div>
        <ReportSignature items={['制表：生产部', '复核：财务部', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
