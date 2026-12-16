/**
 * 利润表：本期金额与本年累计两列对照，计算行由服务端推导。
 *
 * 收入、成本与期间费用取已过账且剔除结转凭证的损益发生额，
 * 因此结转损益后利润表仍然保留本期发生额。
 */
import React, { useEffect, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Select, Toolbar } from '../../ui.jsx'
import { money, periodLabel } from '../../format.js'
import { FinanceReportActions } from '../../finance-report.jsx'

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
}

function amountText(value) {
  return Math.abs(Number(value) || 0) < 0.005 ? '—' : money(value)
}

export default function IncomeStatementPage() {
  const { bootstrap, currentPeriod } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const query = useQuery('/accounting/income-statement', { period }, { enabled: Boolean(period) })

  const company = (bootstrap && bootstrap.company) || {}
  const data = query.data
  const rows = data && Array.isArray(data.rows) ? data.rows : []
  const totals = data ? data.totals : null
  const netProfit = totals ? Number(totals.netProfit) || 0 : 0

  const header = (
    <PageHeader
      title="利润表"
      subtitle="本期与本年累计并排列示，计算行由营业收入、成本费用与投资收益推导。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <FinanceReportActions title="利润表" period={period} orientation="portrait" disabled={!data} />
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
        right={<span className="erp-small erp-muted">{query.loading ? '正在刷新…' : '金额单位：元'}</span>}
      />
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!data && !query.error ? <LoadingBlock label="正在生成利润表…" rows={6} /> : null}
      {data ? (
        <>
          <div className="erp-row" style={{ margin: '2px 0 10px' }}>
            <Badge tone={netProfit >= 0 ? 'success' : 'danger'} dot>
              本期净利润 {money(totals.netProfit)}
            </Badge>
            <Badge tone="neutral">本年累计净利润 {money(totals.yearToDate.netProfit)}</Badge>
            <span className="erp-small erp-muted">本年累计区间：{data.from} 至 {data.to}</span>
          </div>
          <div className="erp-report-paper">
            <div className="erp-report-title">利润表</div>
            <div className="erp-report-meta">
              <span>编制单位：{company.name || '—'}</span>
              <span>{periodLabel(data.period)}</span>
              <span>单位：元</span>
            </div>
            <table className="erp-report-table">
              <colgroup>
                <col style={{ width: '52%' }} />
                <col style={{ width: '24%' }} />
                <col style={{ width: '24%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>项目</th>
                  <th>本期金额</th>
                  <th>本年累计金额</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.line} className={row.level === 1 ? 'is-total' : ''}>
                    <td className={row.level === 2 ? 'erp-indent-2' : ''}>{row.label}</td>
                    <td className="is-num">{amountText(row.current)}</td>
                    <td className="is-num">{amountText(row.yearToDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="erp-report-sign">
              <span>单位负责人：{company.legal_person || '—'}</span>
              <span>主管会计：—</span>
              <span>制表：系统</span>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
