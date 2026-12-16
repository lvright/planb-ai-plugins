/**
 * 总账：按科目汇总期初、本期发生额与期末余额，点击行可下钻明细账。
 *
 * 科目范围与级次都由服务端计算；前端只负责期间、科目与级次筛选，
 * 合计行直接取服务端 totals，避免与试算平衡口径漂移。
 */
import React, { useEffect, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, DataTable, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Select, Toolbar } from '../../ui.jsx'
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

function balanceCell(value) {
  const number = Number(value) || 0
  if (Math.abs(number) < 0.005) return <span className="erp-dim">—</span>
  return (
    <span className="erp-num">
      {money(Math.abs(number))}
      <span className="erp-dim" style={{ marginLeft: 4, fontSize: 12 }}>{number > 0 ? '借' : '贷'}</span>
    </span>
  )
}

export default function GeneralLedgerPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  const [account, setAccount] = useState('')
  const [level, setLevel] = useState('')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const accountsQuery = useQuery('/accounting/accounts', { period }, { enabled: Boolean(period) })
  const query = useQuery('/accounting/general-ledger', { period, account, level }, { enabled: Boolean(period) })

  const company = (bootstrap && bootstrap.company) || {}
  const accounts = accountsQuery.data && Array.isArray(accountsQuery.data.rows) ? accountsQuery.data.rows : []
  const accountOptions = accounts.map((row) => ({
    value: row.code,
    label: '　'.repeat(Math.max(0, (Number(row.level) || 1) - 1)) + row.code + ' ' + row.name,
  }))
  const data = query.data
  const rows = data && Array.isArray(data.rows) ? data.rows : []
  const totals = data ? data.totals : null

  const drill = (row) => {
    try {
      window.sessionStorage.setItem('planb-erp.ledger-account', row.account_code)
      window.sessionStorage.setItem('planb-erp.ledger-period', period)
    } catch { /* 会话存储不可用时仅跳转 */ }
    navigate('detail-ledger')
    toast('已打开 ' + row.account_code + ' ' + row.account_name + ' 的明细账', 'success')
  }

  const columns = [
    { key: 'account_code', title: '科目编码', width: 100 },
    {
      key: 'account_name', title: '科目名称',
      render: (row) => (
        <span>
          {row.account_name}
          {row.direction ? <span className="erp-dim" style={{ fontSize: 12, marginLeft: 6 }}>{row.direction === 'credit' ? '贷' : '借'}</span> : null}
        </span>
      ),
    },
    { key: 'category', title: '类别', width: 60 },
    { key: 'level', title: '级次', width: 52, align: 'right', render: (row) => row.level || 1 },
    { key: 'opening', title: '期初余额', width: 128, align: 'right', render: (row) => balanceCell(row.opening) },
    { key: 'debit', title: '本期借方', width: 124, align: 'right', render: (row) => (Math.abs(Number(row.debit) || 0) < 0.005 ? <span className="erp-dim">—</span> : <span className="erp-num">{money(row.debit)}</span>) },
    { key: 'credit', title: '本期贷方', width: 124, align: 'right', render: (row) => (Math.abs(Number(row.credit) || 0) < 0.005 ? <span className="erp-dim">—</span> : <span className="erp-num">{money(row.credit)}</span>) },
    { key: 'end', title: '期末余额', width: 128, align: 'right', render: (row) => balanceCell(row.end) },
    { key: '__drill', title: '', width: 62, align: 'right', render: () => <span className="erp-small erp-muted">明细 ›</span> },
  ]

  const header = (
    <PageHeader
      title="总账"
      subtitle="按科目汇总期初、本期借贷发生额与期末余额；点击行下钻到明细账。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <FinanceReportActions title="总账" period={period} orientation="landscape" disabled={!data} />
          <Button icon="table" onClick={() => navigate('trial-balance')}>科目余额表</Button>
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
            <span className="erp-toolbar-label">期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} size="sm" />
            <span className="erp-toolbar-label">科目</span>
            <Select
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              options={accountOptions}
              placeholder="全部科目"
              size="sm"
            />
            <span className="erp-toolbar-label">级次</span>
            <Select
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              options={[
                { value: '1', label: '一级科目' },
                { value: '2', label: '二级科目' },
                { value: '3', label: '三级科目' },
                { value: '4', label: '四级科目' },
              ]}
              placeholder="全部级次"
              size="sm"
            />
            <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">{query.loading ? '正在刷新…' : '共 ' + rows.length + ' 个科目 · 金额单位：元'}</span>}
      />
      <div className="erp-row" style={{ margin: '2px 0 10px' }}>
        <Badge tone="neutral">{periodLabel(period)}</Badge>
        {totals ? (
          <>
            <Badge tone={Math.abs((totals.debit || 0) - (totals.credit || 0)) < 0.01 ? 'success' : 'danger'}>
              本期发生 {money(totals.debit)} / {money(totals.credit)}
            </Badge>
            <span className="erp-small erp-muted">编制单位：{company.name || '—'}</span>
          </>
        ) : null}
      </div>
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!data && !query.error ? <LoadingBlock label="正在汇总总账…" rows={8} /> : null}
      {data ? (
        <DataTable
          dense
          columns={columns}
          rows={rows}
          rowKey="account_code"
          loading={query.loading && !data}
          onRowClick={drill}
          emptyTitle="没有符合条件的科目"
          emptyDescription="该期间没有已过账发生额，或筛选的科目/级次不存在。可切换期间或调整筛选条件。"
          emptyAction={<Button size="sm" icon="refresh" onClick={() => query.reload()}>重新查询</Button>}
          summary={[
            { label: '本期借方合计', value: money(totals ? totals.debit : 0) },
            { label: '本期贷方合计', value: money(totals ? totals.credit : 0) },
            { label: '期末借方', value: money(totals ? totals.end_debit : 0) },
            { label: '期末贷方', value: money(totals ? totals.end_credit : 0) },
          ]}
        />
      ) : null}
    </div>
  )
}
