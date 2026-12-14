/**
 * 合并报表：跨组织汇总的利润表与资产负债表。
 *
 * 数据来自宿主 GET /reports/consolidated?period=YYYY-MM；组织行由各组织独立
 * 账套汇总。宿主未返回合计或个别数字为空时，页面按组织行求和/按会计恒等式
 * 兜底（利润 = 收入 - 成本 - 费用，权益 = 资产 - 负债），只做展示口径，
 * 不回写任何数据；多组织尚未启用时给出错误态与说明。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { isNum, money, numOf, pctRaw } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from './report-common.jsx'

function ratioOf(part, base) {
  const numerator = Number(part) || 0
  const denominator = Number(base) || 0
  if (denominator <= 0) return null
  return numerator / denominator * 100
}

/** 行内的空值兜底：收入/成本/费用缺省为 0，利润与权益缺失时按恒等式推算。 */
function normalizeRow(row, index) {
  const source = row && typeof row === 'object' ? row : {}
  const revenue = numOf(source.revenue)
  const cost = numOf(source.cost)
  const expense = numOf(source.expense)
  const profit = isNum(source.profit) ? Number(source.profit) : revenue - cost - expense
  const assets = numOf(source.assets)
  const liabilities = numOf(source.liabilities)
  const equity = isNum(source.equity) ? Number(source.equity) : assets - liabilities
  return {
    id: source.id === undefined || source.id === null ? 'org-' + index : source.id,
    code: source.code || '',
    name: source.name || source.short_name || '未命名组织',
    revenue,
    cost,
    expense,
    profit,
    assets,
    liabilities,
    equity,
    margin: ratioOf(profit, revenue),
    debtRatio: ratioOf(liabilities, assets),
    available: source.available !== false,
    unavailableReason: source.error ? String(source.error) : '',
  }
}

function amountCell(text, negative) {
  return <span className="erp-num" style={negative ? { color: 'var(--danger)' } : undefined}>{text}</span>
}

function percentCell(value) {
  if (!isNum(value)) return <span className="erp-dim">—</span>
  return <span className="erp-num">{pctRaw(value, 2)}</span>
}

export default function ConsolidatedPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const organization = bootstrap && bootstrap.currentOrganization && typeof bootstrap.currentOrganization === 'object'
    ? bootstrap.currentOrganization
    : null
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : (currentPeriod || ''))

  const query = useQuery('/reports/consolidated', { period: targetPeriod }, { enabled: Boolean(targetPeriod) })
  const report = (query.data && typeof query.data === 'object') ? query.data : {}
  const resolvedPeriod = report.period || targetPeriod

  const rows = useMemo(() => {
    const source = Array.isArray(report.rows) ? report.rows : []
    return source.map(normalizeRow)
  }, [report.rows])

  const serverTotals = report.totals && typeof report.totals === 'object' ? report.totals : {}
  const totals = useMemo(() => {
    const sumOf = (key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)
    const pick = (key) => (isNum(serverTotals[key]) ? Number(serverTotals[key]) : sumOf(key))
    const revenue = pick('revenue')
    const cost = pick('cost')
    const expense = pick('expense')
    const profit = pick('profit')
    const assets = pick('assets')
    const liabilities = pick('liabilities')
    const equity = pick('equity')
    return {
      revenue, cost, expense, profit, assets, liabilities, equity,
      margin: ratioOf(profit, revenue),
      debtRatio: ratioOf(liabilities, assets),
    }
  }, [rows, serverTotals])

  const difference = totals.assets - totals.liabilities - totals.equity
  const balanced = Math.abs(difference) < 0.01
  const profitRows = useMemo(() => (
    rows.length ? [...rows, { id: '__profit_total', code: '', name: '合计', isTotal: true, ...totals }] : []
  ), [rows, totals])
  const balanceRows = useMemo(() => (
    rows.length ? [...rows, { id: '__balance_total', code: '', name: '合计', isTotal: true, ...totals, difference }] : []
  ), [rows, totals, difference])

  const companyLabel = (company.short_name || company.name || '集团') + ' · 合并范围：全部组织'

  const exportCsv = () => {
    if (!rows.length) {
      toast('当前期间没有可导出的合并数据', 'warning')
      return
    }
    const headers = ['组织编码', '组织名称', '营业收入', '营业成本', '期间费用', '利润总额', '资产总计', '负债合计', '所有者权益']
    const body = rows.map((row) => [row.code, row.name, row.revenue.toFixed(2), row.cost.toFixed(2), row.expense.toFixed(2), row.profit.toFixed(2), row.assets.toFixed(2), row.liabilities.toFixed(2), row.equity.toFixed(2)])
    body.push(['', '合计', totals.revenue.toFixed(2), totals.cost.toFixed(2), totals.expense.toFixed(2), totals.profit.toFixed(2), totals.assets.toFixed(2), totals.liabilities.toFixed(2), totals.equity.toFixed(2)])
    downloadCsv('合并报表-' + resolvedPeriod + '.csv', headers, body)
  }

  const header = (
    <PageHeader
      title="合并报表"
      subtitle={companyLabel + ' · ' + (resolvedPeriod || '未选择期间') + (rows.length ? ' · ' + rows.length + ' 个组织汇总' : '')}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
          <Button icon="printer" onClick={printReport}>打印</Button>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
    />
  )

  const toolbar = (
    <Toolbar
      left={(
        <>
          <span className="erp-toolbar-label">会计期间</span>
          <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
          <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
      right={<span className="erp-small erp-muted">口径：各组织独立账套已过账凭证汇总，不抵消组织间内部交易</span>}
    />
  )

  if (query.error) {
    return (
      <div>
        {header}
        {toolbar}
        <ErrorBlock title="合并报表读取失败" error={query.error} onRetry={() => query.reload()} />
        <div className="erp-small erp-muted" style={{ marginTop: 10, lineHeight: 1.8 }}>
          宿主多组织与合并报表接口（GET /reports/consolidated）可能尚未启用；单组织报表可在「财务报表」中查看。
        </div>
      </div>
    )
  }

  if (query.loading && !query.data) {
    return <div>{header}{toolbar}<LoadingBlock label="正在汇总跨组织报表…" rows={7} /></div>
  }

  if (!rows.length) {
    return (
      <div>
        {header}
        {toolbar}
        <Section title="合并报表" icon="chart-bar">
          <EmptyState
            icon="chart-bar"
            title="当前期间没有可合并的组织数据"
            description={targetPeriod
              ? '请确认所选期间内各组织已录入并过账凭证；多组织能力未启用时该接口不可用。'
              : '请先在「会计期间」中开账，再查看合并报表。'}
            action={(
              <div className="erp-row" style={{ gap: 8, justifyContent: 'center' }}>
                <Button size="sm" icon="refresh" onClick={() => query.reload()}>重新加载</Button>
                <Button size="sm" icon="calendar" onClick={() => navigate('periods')}>会计期间</Button>
              </div>
            )}
          />
        </Section>
      </div>
    )
  }

  return (
    <div>
      {header}
      {toolbar}

      <ReportPaper
        title="合并报表"
        company={company.name || companyLabel}
        meta={[
          '期间：' + resolvedPeriod,
          '单位：人民币元',
          '组织数：' + rows.length,
          '制表日期：' + todayText(),
        ]}
      >
        <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
          <div className="erp-kpi is-accent">
            <div className="erp-kpi-label">营业收入合计</div>
            <div className="erp-kpi-value">{money(totals.revenue)}</div>
            <div className="erp-kpi-foot"><span>{rows.length} 个组织合并</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">利润总额合计</div>
            <div className="erp-kpi-value" style={totals.profit < 0 ? { color: 'var(--danger)' } : undefined}>{money(totals.profit)}</div>
            <div className="erp-kpi-foot"><span>净利率 {percentCell(totals.margin)}</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">资产总计</div>
            <div className="erp-kpi-value">{money(totals.assets)}</div>
            <div className="erp-kpi-foot"><span>各组织资产合计</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">负债合计</div>
            <div className="erp-kpi-value">{money(totals.liabilities)}</div>
            <div className="erp-kpi-foot"><span>资产负债率 {percentCell(totals.debtRatio)}</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">所有者权益合计</div>
            <div className="erp-kpi-value">{money(totals.equity)}</div>
            <div className="erp-kpi-foot"><span>资产 − 负债</span></div>
          </div>
          <div className="erp-kpi">
            <div className="erp-kpi-label">报表勾稽</div>
            <div className="erp-kpi-value" style={{ fontSize: 18 }}>
              <Badge tone={balanced ? 'success' : 'danger'} dot>{balanced ? '平衡' : '不平衡'}</Badge>
            </div>
            <div className="erp-kpi-foot"><span>差额 {money(difference)}</span></div>
          </div>
        </div>

        <Section
          title="利润表汇总（按组织）"
          icon="chart-line"
          extra={<span className="erp-muted">组织明细与合计</span>}
          flush
        >
          <DataTable
            dense
            rows={profitRows}
            rowKey="id"
            selectable={false}
            filterable={false}
            columns={[
              { key: 'code', title: '组织编码', width: 110, render: (row) => (row.isTotal ? <span className="erp-dim">—</span> : <span className="erp-num">{row.code || '—'}</span>) },
              {
                key: 'name', title: '组织名称', width: 180,
                render: (row) => (row.isTotal
                  ? <b>合计</b>
                  : <span title={row.unavailableReason || undefined}>{row.name}{row.available === false ? <span className="erp-badge is-danger" style={{ marginLeft: 6 }}>账套不可用</span> : null}</span>),
              },
              { key: 'revenue', title: '营业收入', align: 'right', width: 132, render: (row) => amountCell(money(row.revenue)) },
              { key: 'cost', title: '营业成本', align: 'right', width: 132, render: (row) => amountCell(money(row.cost)) },
              { key: 'expense', title: '期间费用', align: 'right', width: 132, render: (row) => amountCell(money(row.expense)) },
              { key: 'profit', title: '利润总额', align: 'right', width: 132, render: (row) => amountCell(money(row.profit), row.profit < 0) },
              { key: 'margin', title: '净利率', align: 'right', width: 96, render: (row) => percentCell(row.margin) },
            ]}
            emptyTitle="当前期间没有组织利润数据"
            emptyDescription="确认组织已建账，并且该期间凭证已过账。"
          />
        </Section>

        <div style={{ height: 12 }} />

        <Section
          title="资产负债表汇总（按组织）"
          icon="scale"
          extra={<Badge tone={balanced ? 'success' : 'danger'}>资产 = 负债 + 权益 {balanced ? '已平衡' : '差额 ' + money(difference)}</Badge>}
          flush
        >
          <DataTable
            dense
            rows={balanceRows}
            rowKey="id"
            selectable={false}
            filterable={false}
            columns={[
              { key: 'code', title: '组织编码', width: 110, render: (row) => (row.isTotal ? <span className="erp-dim">—</span> : <span className="erp-num">{row.code || '—'}</span>) },
              {
                key: 'name', title: '组织名称', width: 180,
                render: (row) => (row.isTotal
                  ? <b>合计</b>
                  : <span title={row.unavailableReason || undefined}>{row.name}{row.available === false ? <span className="erp-badge is-danger" style={{ marginLeft: 6 }}>账套不可用</span> : null}</span>),
              },
              { key: 'assets', title: '资产总计', align: 'right', width: 136, render: (row) => amountCell(money(row.assets)) },
              { key: 'liabilities', title: '负债合计', align: 'right', width: 136, render: (row) => amountCell(money(row.liabilities)) },
              { key: 'equity', title: '所有者权益', align: 'right', width: 136, render: (row) => amountCell(money(row.equity)) },
              { key: 'debtRatio', title: '资产负债率', align: 'right', width: 106, render: (row) => percentCell(row.debtRatio) },
              {
                key: 'difference', title: '勾稽差额', align: 'right', width: 110,
                render: (row) => {
                  const value = row.difference === undefined ? row.assets - row.liabilities - row.equity : row.difference
                  return Math.abs(value) < 0.01
                    ? <Badge tone="success">平衡</Badge>
                    : <span className="erp-num" style={{ color: 'var(--danger)' }}>{money(value)}</span>
                },
              },
            ]}
            emptyTitle="当前期间没有组织资产负债数据"
            emptyDescription="确认组织已建账，并且该期间损益已结转。"
          />
        </Section>

        <div className="erp-warning-box is-info" style={{ marginTop: 14 }}>
          <span>
            合并口径：各组织独立账套中已过账凭证与报表直接相加，不抵消组织间内部交易、内部往来与未实现利润；
            汇总金额与各组织单体报表之和一致。宿主未返回合计时，本页按组织行自动求和。
          </span>
        </div>

        <ReportSignature items={['制表：财务部', '审核：', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
