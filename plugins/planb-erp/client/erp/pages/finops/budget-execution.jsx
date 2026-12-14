/**
 * 预算执行分析：预算与实际发生额对比、执行率预警与部门口径筛选。
 *
 * 实际发生额由宿主从已过账凭证的费用科目按部门归集，页面只做汇总与展示；
 * 本页只读，不提供预算维护（维护在预算编制页）。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Pagination, Progress,
  Section, Select, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { BarChart } from '../../charts.jsx'
import { money, pctRaw } from '../../format.js'
import { monthOptionsOf, yearOptionsOf } from '../reports/report-common.jsx'

const WARN_RATE = 90
const OVER_RATE = 100

function rateTone(rate) {
  const value = Number(rate) || 0
  if (value > OVER_RATE + 0.004) return 'danger'
  if (value > WARN_RATE) return 'warn'
  return 'success'
}

function shortName(name) {
  const text = String(name || '')
  return text.length > 6 ? text.slice(0, 6) + '…' : text
}

export default function BudgetExecutionPage() {
  const { bootstrap, currentPeriod, navigate } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [year, setYear] = useState(() => Number(String(currentPeriod || '').slice(0, 4)) || new Date().getFullYear())
  const [period, setPeriod] = useState(currentPeriod || '')
  const [departmentId, setDepartmentId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const years = useMemo(() => yearOptionsOf(bootstrap, year), [bootstrap, year])
  const months = useMemo(() => monthOptionsOf(bootstrap, year), [bootstrap, year])
  const effectivePeriod = period && months.some((item) => item.value === period) ? period : ''
  const effectiveYear = Number(String(effectivePeriod || year).slice(0, 4)) || year

  const executionQuery = useQuery('/budget/execution', { year: effectiveYear, period: effectivePeriod, departmentId })
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 1000 })
  const departments = (departmentsQuery.data && Array.isArray(departmentsQuery.data.rows)) ? departmentsQuery.data.rows : []

  useEffect(() => { setPage(1) }, [effectiveYear, effectivePeriod, departmentId])

  const rows = (executionQuery.data && Array.isArray(executionQuery.data.rows)) ? executionQuery.data.rows : []
  const summary = (executionQuery.data && executionQuery.data.summary) || {}
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize)

  const accountTotals = useMemo(() => {
    const map = new Map()
    for (const row of rows) {
      const key = row.account_code
      const item = map.get(key) || { code: key, name: row.account_name || key, amount: 0, actual: 0 }
      item.amount += Number(row.amount) || 0
      item.actual += Number(row.actual) || 0
      map.set(key, item)
    }
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount)
  }, [rows])

  const chartData = accountTotals.slice(0, 8).map((item) => ({
    label: shortName(item.name),
    value: item.amount,
    value2: item.actual,
  }))

  const overRows = rows.filter((row) => row.over || Number(row.rate) > OVER_RATE + 0.004)
  const nearRows = rows.filter((row) => !row.over && Number(row.rate) > WARN_RATE && Number(row.rate) <= OVER_RATE + 0.004)

  const columns = [
    { key: 'period', title: '期间', width: 92 },
    { key: 'department_name', title: '部门', width: 96, render: (row) => row.department_name || '全公司' },
    { key: 'account_code', title: '科目编码', width: 104 },
    { key: 'account_name', title: '科目名称', width: 150, render: (row) => row.account_name || '—' },
    { key: 'amount', title: '预算金额', align: 'right', width: 118, render: (row) => money(row.amount) },
    { key: 'actual', title: '实际发生', align: 'right', width: 118, render: (row) => money(row.actual) },
    {
      key: 'variance', title: '差异（超支为正）', align: 'right', width: 134,
      render: (row) => (
        <span className="erp-num" style={{ color: Number(row.variance) > 0.004 ? 'var(--danger)' : 'var(--ink-2)' }}>{money(row.variance)}</span>
      ),
    },
    {
      key: 'rate', title: '执行率', align: 'right', width: 130,
      render: (row) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
          <span style={{ width: 48, display: 'inline-block' }}><Progress value={Math.min(100, Number(row.rate) || 0)} tone={rateTone(row.rate)} /></span>
          <span className="erp-num">{pctRaw(row.rate, 1)}</span>
        </span>
      ),
    },
    {
      key: 'warn', title: '预警', width: 96,
      render: (row) => {
        const rate = Number(row.rate) || 0
        if (row.over || rate > OVER_RATE + 0.004) return <Badge tone="danger">超预算</Badge>
        if (rate > WARN_RATE) return <Badge tone="amber">接近上限</Badge>
        return <Badge tone="neutral">正常</Badge>
      },
    },
  ]

  const header = (
    <PageHeader
      title="预算执行"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + effectiveYear + ' 年度 · 预算与实际发生额对比'}
      actions={(
        <>
          <Button icon="target" onClick={() => navigate('budgets')}>预算编制</Button>
          <Button icon="refresh" onClick={() => executionQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  const filters = (
    <Toolbar
      left={(
        <>
          <span className="erp-toolbar-label">年度</span>
          <Select value={String(effectiveYear)} onChange={(event) => setYear(Number(event.target.value))}
            options={years.map((item) => ({ value: String(item), label: item + ' 年' }))} size="sm" />
          <span className="erp-toolbar-label">期间</span>
          <Select value={effectivePeriod} onChange={(event) => setPeriod(event.target.value)}
            options={[{ value: '', label: '全年汇总' }].concat(months)} size="sm" />
          <span className="erp-toolbar-label">部门</span>
          <Select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}
            options={departments.map((row) => ({ value: String(row.id), label: row.name }))} placeholder="全部部门" size="sm" />
          <Button size="sm" icon="refresh" onClick={() => executionQuery.reload()}>刷新</Button>
        </>
      )}
      right={<span className="erp-small erp-muted">共 {rows.length} 条</span>}
    />
  )

  if (executionQuery.error) {
    return <div>{header}{filters}<ErrorBlock error={executionQuery.error} onRetry={() => executionQuery.reload()} /></div>
  }
  if (executionQuery.loading && !executionQuery.data) {
    return <div>{header}{filters}<LoadingBlock label="正在归集预算执行数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">预算总额</div>
          <div className="erp-kpi-value">{money(summary.amount)}</div>
          <div className="erp-kpi-foot"><span>{summary.count || 0} 条预算 · {effectivePeriod || '全年'}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">实际发生</div>
          <div className="erp-kpi-value">{money(summary.actual)}</div>
          <div className="erp-kpi-foot"><span>来自已过账凭证的费用科目归集</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">执行率</div>
          <div className="erp-kpi-value">{pctRaw(summary.rate, 1)}</div>
          <div className="erp-kpi-foot" style={{ display: 'block' }}>
            <Progress value={Math.min(100, Number(summary.rate) || 0)} tone={rateTone(summary.rate)} />
          </div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">剩余额度</div>
          <div className="erp-kpi-value">{money(summary.remaining)}</div>
          <div className="erp-kpi-foot"><span>差异合计 {money(summary.variance)}</span></div>
        </div>
        <div className={'erp-kpi' + (overRows.length ? ' is-warn' : '')}>
          <div className="erp-kpi-label">超预算科目</div>
          <div className="erp-kpi-value">{overRows.length}</div>
          <div className="erp-kpi-foot"><span>{nearRows.length} 条接近上限（执行率 &gt; {WARN_RATE}%）</span></div>
        </div>
      </div>

      {filters}

      <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
        <Icon name="info" size={14} />
        <span>执行额口径：已过账凭证的费用类科目发生额，按分录部门归集；全公司口径预算统计全部部门发生额，部门口径只统计该部门分录。执行率超过 90% 提示预警，超过 100% 判定超预算。</span>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="预算与实际对比" icon="chart-bar" extra={<span className="erp-muted">按科目汇总，最多 8 项</span>}>
          {chartData.length ? (
            <BarChart
              height={230}
              data={chartData}
              color="var(--accent)"
              secondaryColor="var(--amber)"
              formatter={(value) => money(value)}
              legend={[{ label: '预算金额', color: 'var(--accent)' }, { label: '实际发生', color: 'var(--amber)' }]}
            />
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '24px 0' }}>当前筛选范围没有预算数据，无法生成对比图。</div>
          )}
        </Section>
        <Section title="重点预警" icon="alert-triangle" extra={overRows.length ? <Badge tone="danger">{overRows.length} 条超预算</Badge> : <Badge tone="success">无超预算</Badge>}>
          {overRows.length || nearRows.length ? (
            <div>
              {overRows.slice(0, 6).map((row) => (
                <div className="erp-list-row" key={'over-' + row.id}>
                  <div className="erp-list-main">
                    <b>{row.account_name || row.account_code} · {row.department_name || '全公司'}</b>
                    <span>{row.period} · 预算 {money(row.amount)} / 实际 {money(row.actual)}</span>
                  </div>
                  <span className="erp-num" style={{ color: 'var(--danger)' }}>{pctRaw(row.rate, 1)}</span>
                </div>
              ))}
              {nearRows.slice(0, 4).map((row) => (
                <div className="erp-list-row" key={'near-' + row.id}>
                  <div className="erp-list-main">
                    <b>{row.account_name || row.account_code} · {row.department_name || '全公司'}</b>
                    <span>{row.period} · 剩余 {money(row.remaining)}</span>
                  </div>
                  <span className="erp-num" style={{ color: 'var(--amber)' }}>{pctRaw(row.rate, 1)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '14px 0' }}>当前筛选范围内没有超预算或接近上限的科目。</div>
          )}
        </Section>
      </div>

      <DataTable
        dense
        columns={columns}
        rows={pagedRows}
        rowKey="id"
        loading={executionQuery.loading}
        summary={[
          { label: '预算合计', value: money(summary.amount) },
          { label: '实际合计', value: money(summary.actual) },
          { label: '剩余', value: money(summary.remaining) },
          { label: '超预算', value: (summary.over || 0) + ' 条' },
        ]}
        footer={<Pagination page={page} pageSize={pageSize} total={rows.length} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />}
        emptyTitle="该年度还没有预算数据"
        emptyDescription="先在预算编制页录入部门与科目预算，执行数据会在凭证过账后自动归集。"
        emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={() => navigate('budgets')}>去编制预算</Button>}
      />
    </div>
  )
}
