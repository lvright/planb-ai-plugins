/**
 * 计件工资：按期间汇总操作工的良品报工与计件工资。
 *
 * 口径：计件工资 = 良品数量 × 工序工价（工价在报工提交时写入 mes_reports），
 * 不良数量只做质量统计，不计酬；明细行可导出 CSV 用于车间对账。
 */
import React from 'react'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { MiniBars } from '../../charts.jsx'
import {
  Button, DataTable, EmptyState, ErrorBlock, Kpi, LoadingBlock, PageHeader, SearchInput, Section, Select, Toolbar,
} from '../../ui.jsx'
import { date, money, periodLabel, qty } from '../../format.js'
import { downloadCsv } from '../supply/kit.jsx'

function periodOptionsOf(bootstrap) {
  const rows = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
  return rows
    .map((row) => ({ value: row.period, label: row.period + (row.status === 'closed' ? '（已结账）' : '') }))
    .sort((a, b) => String(b.value).localeCompare(String(a.value)))
}

export default function MesPayrollPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const periods = periodOptionsOf(bootstrap)
  const [period, setPeriod] = React.useState(currentPeriod)
  const [keyword, setKeyword] = React.useState('')
  const search = useDebounced(keyword)

  const query = useQuery('/mes/payroll', { period, q: search })
  const data = query.data || {}
  const summary = data.summary || {}
  const rows = Array.isArray(data.rows) ? data.rows : []
  const details = Array.isArray(data.details) ? data.details : []
  const loading = query.loading && !query.data
  const ranking = rows
    .slice()
    .sort((a, b) => Number(b.wage || 0) - Number(a.wage || 0))
    .slice(0, 10)
    .map((row) => ({ label: row.name || '未命名', value: Number(row.wage || 0), tone: Number(row.wage || 0) >= 0 ? 'success' : 'danger' }))

  const workerColumns = [
    { key: 'name', title: '操作工', width: 168, render: (row) => <span className="erp-strong">{row.name || '未命名'}</span> },
    { key: 'good_qty', title: '良品数量', width: 100, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'defect_qty', title: '不良数量', width: 100, align: 'right', render: (row) => (Number(row.defect_qty) > 0 ? <span style={{ color: 'var(--danger)' }}>{qty(row.defect_qty)}</span> : qty(row.defect_qty)) },
    { key: 'hours', title: '报工工时', width: 100, align: 'right', render: (row) => qty(row.hours) },
    { key: 'report_count', title: '报工次数', width: 90, align: 'right', render: (row) => qty(row.report_count, 0) },
    { key: 'wage', title: '计件工资', width: 120, align: 'right', render: (row) => <span className="erp-strong">{money(row.wage)}</span> },
  ]

  const detailColumns = [
    { key: 'number', title: '报工单号', width: 130, render: (row) => row.number },
    { key: 'date', title: '日期', width: 94, render: (row) => date(row.date) },
    { key: 'work_order_number', title: '工单', width: 130, render: (row) => row.work_order_number || '—' },
    { key: 'operation_name', title: '工序', width: 132, render: (row) => row.operation_name || '—' },
    { key: 'operator_name', title: '操作工', width: 96, render: (row) => row.operator_name || '—' },
    { key: 'good_qty', title: '良品', width: 72, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'piece_rate', title: '工序工价', width: 94, align: 'right', render: (row) => money(row.piece_rate) },
    { key: 'piece_wage', title: '计件工资', width: 104, align: 'right', render: (row) => money(row.piece_wage) },
  ]

  const exportCsv = () => {
    if (!details.length) { toast('当前期间没有可导出的计件明细', 'warning'); return }
    downloadCsv('MES计件工资-' + period + '.csv',
      ['报工单号', '日期', '工单号', '工序', '操作工', '良品数量', '工序工价', '计件工资'],
      details.map((row) => [
        row.number || '', row.date || '', row.work_order_number || '', row.operation_name || '',
        row.operator_name || '', row.good_qty, row.piece_rate, row.piece_wage,
      ]))
    toast('已导出 ' + details.length + ' 条计件明细', 'success')
  }

  return (
    <div>
      <PageHeader
        title="计件工资"
        subtitle={periodLabel(period) + ' · 良品报工 × 工序工价，按操作工汇总'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv} disabled={!details.length}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi label="计件工资合计" value={loading ? '—' : money(summary.totalWage)} icon="coins" tone="accent" foot={<span>{period} 期间应发计件</span>} />
        <Kpi label="良品数量" value={loading ? '—' : qty(summary.goodQty)} icon="check-circle" foot={<span>仅良品计酬</span>} />
        <Kpi label="不良数量" value={loading ? '—' : qty(summary.defectQty)} icon="alert-circle" foot={<span>不计酬，纳入质量追溯</span>} />
        <Kpi label="报工次数" value={loading ? '—' : qty(summary.reportCount, 0)} icon="clipboard" foot={<span>本期报工单数</span>} />
        <Kpi label="参与人数" value={loading ? '—' : qty(summary.workers, 0)} icon="users" foot={<span>有报工记录的操作工</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">期间</span>
            <div style={{ width: 156 }}>
              <Select size="sm" value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} placeholder="选择期间" />
            </div>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索操作工" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {rows.length} 人 · {details.length} 条明细</span>
            <Button size="sm" icon="download" onClick={exportCsv} disabled={!details.length}>导出明细</Button>
          </>
        )}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : loading ? <LoadingBlock rows={6} /> : (
        <>
          <div className="erp-split-2" style={{ marginBottom: 12 }}>
            <Section title="计件工资明细" icon="clipboard" extra={<span className="erp-muted">{periodLabel(period)}</span>} flush>
              <DataTable
                dense
                rows={details}
                rowKey={(row) => (row.number || '') + '-' + (row.operation_name || '') + '-' + (row.date || '')}
                columns={detailColumns}
                loading={false}
                maxHeight={360}
                summary={[{ label: '合计', value: money(summary.totalWage) }]}
                emptyTitle="本期没有计件明细"
                emptyDescription="在扫码报工页提交良品数量后，会按工序工价生成计件明细。"
              />
            </Section>

            <div className="erp-stack">
              <Section title="操作工工资排行" icon="chart-bar" extra={<span className="erp-muted">前 10 名</span>}>
                {ranking.length ? (
                  <MiniBars rows={ranking} formatter={(value) => money(value)} />
                ) : (
                  <EmptyState icon="chart-bar" title="暂无排行" description="本期还没有计件报工数据。" />
                )}
              </Section>
              <Section title="按操作工汇总" icon="users" flush>
                <DataTable
                  dense
                  rows={rows}
                  rowKey={(row) => row.operator_id || row.name}
                  columns={workerColumns}
                  loading={false}
                  maxHeight={260}
                  emptyTitle="暂无操作工汇总"
                  emptyDescription="有报工记录后，这里会按操作工汇总良品数量与工资。"
                />
              </Section>
            </div>
          </div>
        </>
      )}

      <div className="erp-small erp-muted">
        计件工资在报工提交时按良品 × 工序工价写入，不包含底薪、加班与绩效；工资核算页的应发工资请以财务工资模块为准。
      </div>
    </div>
  )
}
