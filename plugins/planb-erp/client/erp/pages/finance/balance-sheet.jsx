/**
 * 资产负债表：按宿主报表服务的固定行模板渲染左右对照版式。
 *
 * 金额来自已过账凭证与期初快照；未结转损益由服务端计入本年利润，
 * 因此任何期间都能看到资产 = 负债 + 所有者权益的勾稽结果。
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

/** 明细行金额：零值留空，累计折旧/摊销按“减：”项目取正数展示。 */
function lineAmount(value, label, zeroIsDash) {
  const number = Number(value) || 0
  if (zeroIsDash && Math.abs(number) < 0.005) return '—'
  return money(label && label.startsWith('减：') ? Math.abs(number) : number)
}

export default function BalanceSheetPage() {
  const { bootstrap, currentPeriod } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const query = useQuery('/accounting/balance-sheet', { period }, { enabled: Boolean(period) })

  const company = (bootstrap && bootstrap.company) || {}
  const data = query.data
  const left = data ? ((data.sections && data.sections.assets) || []) : []
  const liabilities = data ? ((data.sections && data.sections.liabilities) || []) : []
  const equity = data ? ((data.sections && data.sections.equity) || []) : []
  const grandTotal = data ? {
    line: 'liabilities_equity_total',
    label: '负债和所有者权益总计',
    amount: data.totals.liabilities_equity,
    level: 1,
  } : null
  const right = grandTotal ? [...liabilities, ...equity, grandTotal] : []
  const rowCount = Math.max(left.length, right.length)

  const header = (
    <PageHeader
      title="资产负债表"
      subtitle="按已过账凭证与期初快照计算的期间末报表，未结转损益计入本年利润。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <FinanceReportActions title="资产负债表" period={period} orientation="landscape" disabled={!data} />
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
        right={(
          <span className="erp-small erp-muted">{query.loading ? '正在刷新…' : '金额单位：元'}</span>
        )}
      />
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!data && !query.error ? <LoadingBlock label="正在生成资产负债表…" rows={8} /> : null}
      {data ? (
        <>
          <div className="erp-row" style={{ margin: '2px 0 10px' }}>
            <Badge tone={data.balanced ? 'success' : 'danger'} dot>
              {data.balanced ? '资产 = 负债 + 所有者权益' : '报表不平衡，差额 ' + money(data.totals.difference)}
            </Badge>
            <span className="erp-small erp-muted">期初快照：{data.snapshot || '—'} · 数据来源：已过账凭证</span>
          </div>
          <div className="erp-report-paper">
            <div className="erp-report-title">资产负债表</div>
            <div className="erp-report-meta">
              <span>编制单位：{data.company || company.name || '—'}</span>
              <span>{periodLabel(data.period)}</span>
              <span>单位：元</span>
            </div>
            <table className="erp-report-table">
              <colgroup>
                <col style={{ width: '31%' }} />
                <col style={{ width: '13%' }} />
                <col style={{ width: '31%' }} />
                <col style={{ width: '13%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>资产</th>
                  <th>期末余额</th>
                  <th style={{ textAlign: 'left' }}>负债和所有者权益（或股东权益）</th>
                  <th>期末余额</th>
                </tr>
              </thead>
              <tbody>
                <tr className="is-section">
                  <td colSpan={2}>资产</td>
                  <td colSpan={2}>负债和所有者权益</td>
                </tr>
                {Array.from({ length: rowCount }).map((_, index) => {
                  const leftRow = left[index]
                  const rightRow = right[index]
                  return (
                    <tr key={index}>
                      <td className={leftRow ? (leftRow.level === 1 ? 'erp-strong' : 'erp-indent-2') : ''}>
                        {leftRow ? leftRow.label : ''}
                      </td>
                      <td className="is-num">
                        {leftRow ? lineAmount(leftRow.amount, leftRow.label, leftRow.level !== 1) : ''}
                      </td>
                      <td className={rightRow ? (rightRow.level === 1 ? 'erp-strong' : 'erp-indent-2') : ''}>
                        {rightRow ? rightRow.label : ''}
                      </td>
                      <td className="is-num">
                        {rightRow ? lineAmount(rightRow.amount, rightRow.label, rightRow.level !== 1) : ''}
                      </td>
                    </tr>
                  )
                })}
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
