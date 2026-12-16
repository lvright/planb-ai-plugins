/**
 * 银行日记账：切换银行账户，按期间列示账面收支流水与滚动余额。
 *
 * 账户余额取 /cash/accounts（账面余额 + 对账单余额），流水取 /cash/journal；
 * 两者都由宿主按总账已过账凭证实时计算，页面只读。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, DescriptionList, EmptyState, ErrorBlock, Kpi, LoadingBlock,
  PageHeader, Pagination, Section, Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { date, money, periodLabel } from '../../format.js'

const MAX_ROWS = 500

function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  return String(row.year) + '-' + String(row.month).padStart(2, '0')
}

export default function BankJournalPage() {
  const { bootstrap, currentPeriod, navigate } = useErp()
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const [period, setPeriod] = useState(currentPeriod)
  const [accountCode, setAccountCode] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const printRef = useRef(null)

  useEffect(() => { setPeriod(currentPeriod) }, [currentPeriod])
  useEffect(() => { setPage(1) }, [period, accountCode])

  const accountsQuery = useQuery('/cash/accounts', { period }, { enabled: Boolean(period) })
  const accounts = (accountsQuery.data && Array.isArray(accountsQuery.data.rows)) ? accountsQuery.data.rows : []

  useEffect(() => {
    if (!accounts.length) return
    if (accounts.some((row) => row.account_code === accountCode)) return
    setAccountCode(accounts[0].account_code)
  }, [accounts, accountCode])

  const accountOptions = useMemo(() => {
    const seen = new Set()
    const list = []
    for (const row of accounts) {
      if (seen.has(row.account_code)) continue
      seen.add(row.account_code)
      list.push({ value: row.account_code, label: row.name + ' · ' + row.account_code })
    }
    return list
  }, [accounts])

  const journalQuery = useQuery('/cash/journal', { accountCode, period, pageSize: MAX_ROWS }, { enabled: Boolean(accountCode && period) })
  const data = journalQuery.data || null
  const rows = (data && Array.isArray(data.rows)) ? data.rows : []
  const total = data && Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length
  const truncated = total > rows.length
  const incomeTotal = rows.reduce((sum, row) => sum + Number(row.income || 0), 0)
  const expenseTotal = rows.reduce((sum, row) => sum + Number(row.expense || 0), 0)
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize)
  const periodRow = periods.find((item) => item.period === period) || null
  const closed = Boolean(periodRow && periodRow.status === 'closed')
  const account = accounts.find((row) => row.account_code === accountCode) || null
  const company = (bootstrap && bootstrap.company) || {}

  const periodOptions = periods.map((item) => ({
    value: item.period,
    label: periodLabel(item.period) + (item.status === 'closed' ? '（已结账）' : '（进行中）'),
  }))

  const printJournal = () => {
    const node = printRef.current
    if (node) node.classList.add('erp-print')
    window.print()
    setTimeout(() => { if (node) node.classList.remove('erp-print') }, 0)
  }

  if (accountsQuery.error) {
    return (
      <div>
        <PageHeader title="银行日记账" subtitle="银行账户逐笔收支与余额" />
        <ErrorBlock error={accountsQuery.error} onRetry={() => accountsQuery.reload()} />
      </div>
    )
  }
  if (accountsQuery.loading && !accountsQuery.data) {
    return (
      <div>
        <PageHeader title="银行日记账" subtitle="银行账户逐笔收支与余额" />
        <LoadingBlock label="正在读取银行账户…" rows={5} />
      </div>
    )
  }
  if (!accounts.length) {
    return (
      <div>
        <PageHeader title="银行日记账" subtitle="银行账户逐笔收支与余额" />
        <Section>
          <EmptyState
            icon="bank"
            title="还没有银行账户"
            description="银行日记账按银行账户的会计科目归集流水，请先在基础资料里维护银行账户。"
            action={<Button size="sm" variant="primary" icon="plus" onClick={() => navigate('bank-accounts')}>维护银行账户</Button>}
          />
        </Section>
      </div>
    )
  }

  return (
    <div ref={printRef}>
      <PageHeader
        title="银行日记账"
        badge={closed ? <Badge tone="neutral">已结账</Badge> : null}
        subtitle={(company.name || '公司') + ' · ' + (account ? account.name : '银行账户') + ' · ' + periodLabel(period) + ' · 金额单位：元'}
        actions={(
          <>
            <FinanceReportActions title="银行存款日记账" period={period} orientation="landscape" includeKpi disabled={!data} filename={'银行存款日记账-' + period} />
            <Button icon="refresh" onClick={() => { accountsQuery.reload(); journalQuery.reload() }}>刷新</Button>
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-small erp-muted">银行账户</span>
            <Select size="sm" value={accountCode} onChange={(event) => setAccountCode(event.target.value)} options={accountOptions} placeholder="选择账户" />
            <span className="erp-small erp-muted">会计期间</span>
            <Select size="sm" value={period} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} placeholder="选择期间" />
            {closed ? <Badge tone="neutral" dot>已结账，账簿不可修改</Badge> : <Badge tone="success" dot>期间进行中</Badge>}
          </>
        )}
        right={<span className="erp-small erp-muted">账面余额与对账单余额按已过账凭证实时计算</span>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="期初余额" value={data ? money(data.opening) : '—'} icon="wallet" foot={data ? accountCode + ' 科目' : ''} />
        <Kpi label="本期收入" value={data ? money(incomeTotal) : '—'} icon="arrow-down" tone="accent" foot="借方发生额（银行进账）" />
        <Kpi label="本期支出" value={data ? money(expenseTotal) : '—'} icon="arrow-up" foot="贷方发生额（银行付款）" />
        <Kpi label="期末余额" value={data ? money(data.closing) : '—'} icon="scale" foot={data ? '截至 ' + date(data.to) : ''} />
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="账户信息" icon="bank">
          {account ? (
            <DescriptionList
              items={[
                { label: '账户名称', value: account.name + '（' + account.code + '）' },
                { label: '开户银行', value: account.bank_name || '—' },
                { label: '银行账号', value: account.account_no || '—' },
                { label: '会计科目', value: account.account_code },
              ]}
            />
          ) : <div className="erp-small erp-muted">请选择银行账户。</div>}
        </Section>
        <Section title="余额勾稽" icon="scale">
          {account ? (
            <DescriptionList
              items={[
                { label: '账面余额', value: money(account.book_balance) },
                { label: '对账单余额', value: money(account.statement_balance) },
                {
                  label: '未对账笔数',
                  value: account.unreconciled > 0
                    ? <Badge tone="amber">{account.unreconciled} 笔待对账</Badge>
                    : <Badge tone="success">全部已对账</Badge>,
                },
                {
                  label: '余额差异',
                  value: (
                    <span style={{ color: Math.abs(Number(account.book_balance) - Number(account.statement_balance)) > 0.004 ? 'var(--amber)' : 'var(--success)' }}>
                      {money(Number(account.book_balance) - Number(account.statement_balance))}
                    </span>
                  ),
                },
              ]}
            />
          ) : null}
          <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
            <Icon name="info" size={12} /> 差异来自未达账项，可在余额调节表页核对。
          </div>
        </Section>
      </div>

      {truncated ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="alert-triangle" size={14} />
          <span>本期共 {total} 笔业务，页面仅加载前 {MAX_ROWS} 笔，收入合计与支出合计按已加载明细统计。</span>
        </div>
      ) : null}

      <Section
        title="银行日记账"
        icon="bank"
        flush
        extra={<span className="erp-muted erp-small">{periodLabel(period)} · 共 {total} 笔</span>}
      >
        <DataTable
          dense
          columns={[
            { key: 'date', title: '日期', width: 98, render: (row) => date(row.date) },
            { key: 'number', title: '凭证字号', width: 110 },
            { key: 'summary', title: '摘要', render: (row) => <span title={row.summary}>{row.summary || '—'}</span> },
            { key: 'income', title: '收入', width: 128, align: 'right', render: (row) => Number(row.income) > 0 ? money(row.income) : <span className="erp-dim">—</span> },
            { key: 'expense', title: '支出', width: 128, align: 'right', render: (row) => Number(row.expense) > 0 ? money(row.expense) : <span className="erp-dim">—</span> },
            { key: 'balance', title: '余额', width: 136, align: 'right', render: (row) => <b className="erp-num">{money(row.balance)}</b> },
          ]}
          rows={visibleRows}
          rowKey={(row, index) => row.voucher_id + '-' + index}
          loading={journalQuery.loading}
          error={journalQuery.error}
          summary={data ? [
            { label: '期初', value: money(data.opening) },
            { label: '收入合计', value: money(incomeTotal) },
            { label: '支出合计', value: money(expenseTotal) },
            { label: '期末', value: money(data.closing) },
          ] : []}
          footer={total > 0 ? (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            />
          ) : null}
          emptyTitle="本期该银行账户没有收支业务"
          emptyDescription="银行收付通过记账凭证登记；可切换账户或期间查看其他流水。"
        />
      </Section>
      <div className="erp-report-sign erp-small erp-muted" style={{ marginTop: 12 }}>
        <span>会计：财务部</span>
        <span>出纳：出纳岗</span>
        <span>打印日期：{date(new Date().toISOString())}</span>
      </div>
    </div>
  )
}
