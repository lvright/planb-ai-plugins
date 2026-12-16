/**
 * 现金流量表：按经营、投资、筹资三段列示现金流入流出与净额。
 *
 * 归集口径来自凭证分录上的现金流量项目；未标注项目的现金收支进入
 * “其他（未分类现金收支）”并计入经营活动，页面同时校验净额与现金余额变动。
 */
import React, { useEffect, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Select, Toolbar } from '../../ui.jsx'
import { money, periodLabel } from '../../format.js'
import { FinanceReportActions } from '../../finance-report.jsx'

const SECTION_KEYS = ['operating', 'investing', 'financing']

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

export default function CashFlowPage() {
  const { bootstrap, currentPeriod } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const query = useQuery('/accounting/cash-flow', { period }, { enabled: Boolean(period) })
  const company = (bootstrap && bootstrap.company) || {}
  const data = query.data
  const totals = data ? data.totals : null
  const sectionTotals = data ? data.sectionTotals : null
  const sections = data ? data.sections : null

  const header = (
    <PageHeader
      title="现金流量表"
      subtitle="按经营、投资、筹资活动列示现金流入流出；未标注项目的现金收支计入经营活动。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <FinanceReportActions title="现金流量表" period={period} orientation="portrait" disabled={!data} />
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
      {!data && !query.error ? <LoadingBlock label="正在归集现金流量…" rows={7} /> : null}
      {data ? (
        <>
          <div className="erp-row" style={{ margin: '2px 0 10px' }}>
            <Badge tone={data.consistent ? 'success' : 'danger'} dot>
              净增加额 {money(totals.net)} / 现金余额变动 {money(data.increase)}
              {data.consistent ? '（勾稽一致）' : '（存在差异）'}
            </Badge>
            <Badge tone={totals.net >= 0 ? 'success' : 'amber'}>现金净{totals.net >= 0 ? '流入' : '流出'} {money(Math.abs(totals.net))}</Badge>
            <span className="erp-small erp-muted">期初现金 {money(data.beginning)} · 期末现金 {money(data.ending)}</span>
          </div>
          <div className="erp-report-paper">
            <div className="erp-report-title">现金流量表</div>
            <div className="erp-report-meta">
              <span>编制单位：{company.name || '—'}</span>
              <span>{periodLabel(data.period)}</span>
              <span>单位：元</span>
            </div>
            <table className="erp-report-table">
              <colgroup>
                <col style={{ width: '46%' }} />
                <col style={{ width: '18%' }} />
                <col style={{ width: '18%' }} />
                <col style={{ width: '18%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>项目</th>
                  <th>现金流入</th>
                  <th>现金流出</th>
                  <th>净额</th>
                </tr>
              </thead>
              <tbody>
                {SECTION_KEYS.map((key) => {
                  const list = sections && Array.isArray(sections[key]) ? sections[key] : []
                  const sub = sectionTotals ? sectionTotals[key] : { inflow: 0, outflow: 0, net: 0, label: key }
                  return (
                    <React.Fragment key={key}>
                      <tr className="is-section">
                        <td colSpan={4}>{sub.label}</td>
                      </tr>
                      {list.length ? list.map((row) => (
                        <tr key={row.code}>
                          <td className="erp-indent-2">{row.label}</td>
                          <td className="is-num">{amountText(row.inflow)}</td>
                          <td className="is-num">{amountText(row.outflow)}</td>
                          <td className="is-num">{amountText(row.net)}</td>
                        </tr>
                      )) : (
                        <tr>
                          <td className="erp-indent-2 erp-muted">本期无发生额</td>
                          <td className="is-num">—</td>
                          <td className="is-num">—</td>
                          <td className="is-num">—</td>
                        </tr>
                      )}
                      <tr className="is-total">
                        <td>{sub.label.replace(/^[一二三四五六]、/, '')}小计</td>
                        <td className="is-num">{money(sub.inflow)}</td>
                        <td className="is-num">{money(sub.outflow)}</td>
                        <td className="is-num">{money(sub.net)}</td>
                      </tr>
                    </React.Fragment>
                  )
                })}
                <tr className="is-total">
                  <td>现金及现金等价物净增加额</td>
                  <td className="is-num" />
                  <td className="is-num" />
                  <td className="is-num">{money(totals.net)}</td>
                </tr>
                <tr className="is-total">
                  <td>加：期初现金及现金等价物余额</td>
                  <td className="is-num" />
                  <td className="is-num" />
                  <td className="is-num">{money(data.beginning)}</td>
                </tr>
                <tr className="is-total">
                  <td>期末现金及现金等价物余额</td>
                  <td className="is-num" />
                  <td className="is-num" />
                  <td className="is-num">{money(data.ending)}</td>
                </tr>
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
