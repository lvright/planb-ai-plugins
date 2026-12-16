/**
 * 现金日记账：库存现金（1001）按期间逐笔列示凭证发生额与滚动余额。
 *
 * 期初余额与逐笔余额由宿主 /cash/journal 实时计算（总账期初 + 已过账凭证），
 * 页面只做分页展示与合计；只读页面，不提供写操作。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, ErrorBlock, Kpi, PageHeader, Pagination, Section, Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { date, money, periodLabel } from '../../format.js'

const ACCOUNT_CODE = '1001'
const MAX_ROWS = 500

function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  return String(row.year) + '-' + String(row.month).padStart(2, '0')
}

export default function CashJournalPage() {
  const { bootstrap, currentPeriod } = useErp()
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const [period, setPeriod] = useState(currentPeriod)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const printRef = useRef(null)
  useEffect(() => { setPeriod(currentPeriod) }, [currentPeriod])
  useEffect(() => { setPage(1) }, [period])

  const query = useQuery('/cash/journal', { accountCode: ACCOUNT_CODE, period, pageSize: MAX_ROWS }, { enabled: Boolean(period) })
  const data = query.data || null
  const rows = (data && Array.isArray(data.rows)) ? data.rows : []
  const total = data && Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length
  const truncated = total > rows.length
  const incomeTotal = rows.reduce((sum, row) => sum + Number(row.income || 0), 0)
  const expenseTotal = rows.reduce((sum, row) => sum + Number(row.expense || 0), 0)
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize)
  const periodRow = periods.find((item) => item.period === period) || null
  const closed = Boolean(periodRow && periodRow.status === 'closed')
  const account = data && data.account ? data.account : { code: ACCOUNT_CODE, name: '库存现金' }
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

  if (query.error) {
    return (
      <div>
        <PageHeader title="现金日记账" subtitle="库存现金逐笔收支与余额" />
        <ErrorBlock error={query.error} onRetry={() => query.reload()} />
      </div>
    )
  }

  return (
    <div ref={printRef}>
      <PageHeader
        title="现金日记账"
        badge={closed ? <Badge tone="neutral">已结账</Badge> : null}
        subtitle={(company.name || '公司') + ' · ' + account.name + '（科目 ' + account.code + '） · ' + periodLabel(period) + ' · 金额单位：元'}
        actions={(
          <>
            <FinanceReportActions title="现金日记账" period={period} orientation="landscape" includeKpi disabled={!data} filename={'现金日记账-' + period} />
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-small erp-muted">会计期间</span>
            <Select size="sm" value={period} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} placeholder="选择期间" />
            {closed ? <Badge tone="neutral" dot>已结账，账簿不可修改</Badge> : <Badge tone="success" dot>期间进行中</Badge>}
          </>
        )}
        right={<span className="erp-small erp-muted">日记账与总账同源，按凭证日期与行号排序</span>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="期初余额" value={data ? money(data.opening) : '—'} icon="wallet" foot={data ? '期初 ' + date(data.from) + ' 前账面余额' : ''} />
        <Kpi label="本期收入" value={data ? money(incomeTotal) : '—'} icon="arrow-down" foot="借方发生额（现金收入）" tone="accent" />
        <Kpi label="本期支出" value={data ? money(expenseTotal) : '—'} icon="arrow-up" foot="贷方发生额（现金支出）" />
        <Kpi label="期末余额" value={data ? money(data.closing) : '—'} icon="scale" foot={data ? '截至 ' + date(data.to) : ''} />
      </div>

      {truncated ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="alert-triangle" size={14} />
          <span>本期共 {total} 笔业务，页面仅加载前 {MAX_ROWS} 笔，收入合计与支出合计按已加载明细统计；请缩小期间范围后核对。</span>
        </div>
      ) : null}

      <Section
        title="库存现金日记账"
        icon="coins"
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
          loading={query.loading}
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
          emptyTitle="本期库存现金没有收支业务"
          emptyDescription="现金收付通过记账凭证登记；切换到其他期间可查看历史流水。"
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
