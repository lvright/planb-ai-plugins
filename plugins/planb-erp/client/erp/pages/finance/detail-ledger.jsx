/**
 * 明细账：按科目与日期区间列示逐笔分录和累计余额。
 *
 * 期初余额由服务端按快照加此前已过账发生额推导；页面支持科目、期间与日期
 * 区间筛选，点击凭证字号可回到凭证查询，并支持打印当前页。
 */
import React, { useEffect, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, EmptyState, ErrorBlock, Input, LoadingBlock, PageHeader, Pagination, Select, Toolbar } from '../../ui.jsx'
import { date, money, monthRange, periodLabel } from '../../format.js'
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

export default function DetailLedgerPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  const [account, setAccount] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)

  useEffect(() => {
    let savedAccount = ''
    let savedPeriod = ''
    try {
      savedAccount = window.sessionStorage.getItem('planb-erp.ledger-account') || ''
      savedPeriod = window.sessionStorage.getItem('planb-erp.ledger-period') || ''
      window.sessionStorage.removeItem('planb-erp.ledger-account')
      window.sessionStorage.removeItem('planb-erp.ledger-period')
    } catch { /* 会话存储不可用时使用默认值 */ }
    setAccount(savedAccount)
    setPeriod(savedPeriod || currentPeriod || '')
  }, [currentPeriod])

  useEffect(() => {
    const range = monthRange(period)
    setFrom(range.from)
    setTo(range.to)
    setPage(1)
  }, [period])

  const accountsQuery = useQuery('/accounting/accounts', { period }, { enabled: Boolean(period) })
  const query = useQuery(
    '/accounting/detail-ledger',
    { account, period, from, to, page, pageSize },
    { enabled: Boolean(period) && Boolean(account) },
  )
  const accounts = accountsQuery.data && Array.isArray(accountsQuery.data.rows) ? accountsQuery.data.rows : []
  const accountOptions = accounts.map((row) => ({
    value: row.code,
    label: '　'.repeat(Math.max(0, (Number(row.level) || 1) - 1)) + row.code + ' ' + row.name,
  }))
  const company = (bootstrap && bootstrap.company) || {}
  const data = query.data
  const rows = data && Array.isArray(data.rows) ? data.rows : []
  const totals = data ? data.totals : null

  const openVoucher = (row) => {
    try {
      window.sessionStorage.setItem('planb-erp.voucher-keyword', row.number)
      window.sessionStorage.setItem('planb-erp.voucher-period', data ? data.period : '')
    } catch { /* 忽略存储异常 */ }
    navigate('vouchers')
    toast('已定位到凭证 ' + row.number, 'success')
  }

  const header = (
    <PageHeader
      title="明细账"
      subtitle="按科目查询逐笔发生额与累计余额，期初余额由期初快照和已过账凭证推导。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <FinanceReportActions title="明细账" period={period} orientation="landscape" disabled={!data} />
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
            <span className="erp-toolbar-label">科目</span>
            <Select
              value={account}
              onChange={(event) => { setAccount(event.target.value); setPage(1) }}
              options={accountOptions}
              placeholder="请选择科目"
              size="sm"
            />
            <span className="erp-toolbar-label">期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <Input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} size="sm" />
            <span className="erp-muted">至</span>
            <Input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            {query.loading ? '正在刷新…' : data ? '共 ' + data.total + ' 笔 · 金额单位：元' : ''}
          </span>
        )}
      />
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!account ? (
        <EmptyState
          icon="ledger"
          title="请选择要查询的会计科目"
          description="科目可以选一级科目（含下级）或明细科目；选择后按期间与日期区间显示逐笔发生额。"
          action={<Button icon="book" onClick={() => navigate('general-ledger')}>从总账下钻</Button>}
        />
      ) : null}
      {account && !data && !query.error ? <LoadingBlock label="正在查询明细账…" rows={8} /> : null}
      {account && data && !rows.length ? (
        <EmptyState
          icon="archive"
          title="该区间没有发生额"
          description={'科目 ' + data.account_name + ' 在 ' + data.from + ' 至 ' + data.to + ' 没有已过账分录，期初余额为 ' + money(data.opening) + '。'}
          action={<Button icon="refresh" onClick={() => query.reload()}>重新查询</Button>}
        />
      ) : null}
      {account && data && rows.length ? (
        <>
          <div className="erp-report-paper">
            <div className="erp-report-title">明细账</div>
            <div className="erp-report-meta">
              <span>编制单位：{company.name || '—'}</span>
              <span>科目：{data.account} {data.account_name} · {periodLabel(data.period)}</span>
              <span>单位：元</span>
            </div>
            <table className="erp-report-table">
              <thead>
                <tr>
                  <th style={{ width: 96, textAlign: 'left' }}>日期</th>
                  <th style={{ width: 104 }}>凭证字号</th>
                  <th style={{ textAlign: 'left' }}>摘要</th>
                  <th style={{ width: 104, textAlign: 'left' }}>科目编码</th>
                  <th style={{ width: 130 }}>借方金额</th>
                  <th style={{ width: 130 }}>贷方金额</th>
                  <th style={{ width: 140 }}>余额</th>
                </tr>
              </thead>
              <tbody>
                <tr className="is-section">
                  <td colSpan={6}>期初余额（{data.from} 之前）</td>
                  <td className="is-num">{money(data.opening)}</td>
                </tr>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{date(row.date)}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openVoucher(row)}
                        style={{ border: 0, background: 'transparent', color: 'var(--accent)', cursor: 'pointer', font: 'inherit', padding: 0 }}
                      >
                        {row.number}
                      </button>
                    </td>
                    <td>{row.summary}</td>
                    <td className="erp-num">{row.account_code}</td>
                    <td className="is-num">{amountText(row.debit)}</td>
                    <td className="is-num">{amountText(row.credit)}</td>
                    <td className="is-num">{money(row.balance)}</td>
                  </tr>
                ))}
                <tr className="is-total">
                  <td colSpan={4}>本期合计</td>
                  <td className="is-num">{money(totals.debit)}</td>
                  <td className="is-num">{money(totals.credit)}</td>
                  <td className="is-num">{money(totals.balance)}</td>
                </tr>
              </tbody>
            </table>
            <div className="erp-report-sign">
              <span>单位负责人：{company.legal_person || '—'}</span>
              <span>主管会计：—</span>
              <span>制表：系统</span>
            </div>
          </div>
          <div className="erp-row" style={{ marginTop: 10, justifyContent: 'space-between' }}>
            <Badge tone="neutral">{periodLabel(data.period)} · 期初 {money(data.opening)}</Badge>
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onChange={(next) => setPage(next)}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            />
          </div>
        </>
      ) : null}
    </div>
  )
}
