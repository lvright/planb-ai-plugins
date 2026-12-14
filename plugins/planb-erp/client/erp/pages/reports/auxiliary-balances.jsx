/**
 * 辅助核算余额表：按部门/客户/供应商/项目/员工列示期初、本期发生与期末余额。
 *
 * 数据来自 GET /reports/auxiliary-balances，只统计已过账凭证分录：
 * 期初取期间之前借贷净额并按方向拆分，本期借/贷为期间发生额，
 * 期末 = 期初 + 本期借 - 本期贷（正数记借方、负数记贷方）；维度为空显示「未指定」。
 * 报表只读，支持维度页签切换、科目编码精确/前缀过滤、CSV 导出与打印。
 */
import React, { useMemo, useState } from 'react'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, SearchInput, Section, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from './report-common.jsx'

const DIMENSIONS = [
  { key: 'department', label: '部门' },
  { key: 'customer', label: '客户' },
  { key: 'supplier', label: '供应商' },
  { key: 'project', label: '项目' },
  { key: 'employee', label: '员工' },
]

function targetPeriodOf(periodOptions, preferred) {
  if (periodOptions.some((item) => item.value === preferred)) return preferred
  return periodOptions.length ? periodOptions[0].value : ''
}

function amountText(value) {
  return Math.abs(Number(value) || 0) < 0.005 ? <span className="erp-dim">—</span> : money(value)
}

function amountCell(row, key) {
  if (row.isTotal) {
    return <b className="erp-num">{Math.abs(Number(row[key]) || 0) < 0.005 ? '—' : money(row[key])}</b>
  }
  return amountText(row[key])
}

export default function AuxiliaryBalancesPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = targetPeriodOf(periodOptions, period || currentPeriod || '')
  const [dimension, setDimension] = useState('customer')
  const [account, setAccount] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const dimensionLabel = (DIMENSIONS.find((item) => item.key === dimension) || DIMENSIONS[0]).label

  const accountsQuery = useQuery('/accounting/accounts', { period: targetPeriod }, { enabled: Boolean(targetPeriod) })
  const reportQuery = useQuery('/reports/auxiliary-balances', {
    period: targetPeriod, dimension, account, q: search,
  }, { enabled: Boolean(targetPeriod) })

  const report = reportQuery.data || {}
  const rows = Array.isArray(report.rows) ? report.rows : []
  const totals = report.totals || {}
  const accountOptions = useMemo(() => (
    (accountsQuery.data && Array.isArray(accountsQuery.data.rows) ? accountsQuery.data.rows : [])
      .filter((row) => row.is_leaf !== false)
      .map((row) => ({ value: row.code, label: row.code + ' ' + row.name }))
  ), [accountsQuery.data])
  const tableRows = rows.length ? [...rows, { id: '__total', isTotal: true, name: '合计', ...totals }] : []
  const openingNet = (Number(totals.opening_debit) || 0) - (Number(totals.opening_credit) || 0)
  const closingNet = (Number(totals.closing_debit) || 0) - (Number(totals.closing_credit) || 0)

  const columns = [
    {
      key: 'name', title: '辅助项名称', width: 210,
      render: (row) => (row.isTotal
        ? <b>合计</b>
        : (row.key === '' || row.key === null || row.key === undefined
          ? <span className="erp-dim" title="凭证分录未填写该辅助核算维度">{row.name}</span>
          : row.name)),
    },
    { key: 'opening_debit', title: '期初借方', width: 112, align: 'right', render: (row) => amountCell(row, 'opening_debit') },
    { key: 'opening_credit', title: '期初贷方', width: 112, align: 'right', render: (row) => amountCell(row, 'opening_credit') },
    { key: 'debit', title: '本期借方', width: 112, align: 'right', render: (row) => amountCell(row, 'debit') },
    { key: 'credit', title: '本期贷方', width: 112, align: 'right', render: (row) => amountCell(row, 'credit') },
    { key: 'closing_debit', title: '期末借方', width: 118, align: 'right', render: (row) => amountCell(row, 'closing_debit') },
    { key: 'closing_credit', title: '期末贷方', width: 118, align: 'right', render: (row) => amountCell(row, 'closing_credit') },
  ]

  const resetFilters = () => {
    setAccount('')
    setKeyword('')
  }

  const exportCsv = () => {
    if (!rows.length) {
      toast('所选期间没有可导出的辅助核算余额', 'warning')
      return
    }
    const lines = rows.map((row) => [
      row.name, row.opening_debit, row.opening_credit, row.debit, row.credit, row.closing_debit, row.closing_credit,
    ])
    lines.push(['合计', totals.opening_debit, totals.opening_credit, totals.debit, totals.credit, totals.closing_debit, totals.closing_credit])
    downloadCsv('辅助核算余额-' + dimensionLabel + '-' + (report.period || targetPeriod) + '.csv', [
      dimensionLabel, '期初借方', '期初贷方', '本期借方', '本期贷方', '期末借方', '期末贷方',
    ], lines)
    toast('已导出 ' + rows.length + ' 个' + dimensionLabel + '的辅助核算余额', 'success')
  }

  const header = (
    <PageHeader
      title="辅助核算余额"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + (report.period || targetPeriod || '未选择期间') + ' · 按' + dimensionLabel + '汇总已过账凭证的期初、本期发生与期末余额'}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv} disabled={!rows.length}>导出 CSV</Button>
          <Button icon="printer" onClick={printReport} disabled={!rows.length}>打印</Button>
          <Button icon="refresh" onClick={() => reportQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  if (reportQuery.error) {
    return <div>{header}<ErrorBlock error={reportQuery.error} onRetry={() => reportQuery.reload()} /></div>
  }
  if (reportQuery.loading && !reportQuery.data) {
    return <div>{header}<LoadingBlock label="正在汇总辅助核算余额…" rows={8} /></div>
  }

  return (
    <div>
      {header}

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={DIMENSIONS.map((item) => ({ key: item.key, label: item.label }))} value={dimension} onChange={setDimension} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <Select value={account} onChange={(event) => setAccount(event.target.value)} options={accountOptions} placeholder="全部科目" size="sm" />
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={'搜索' + dimensionLabel + '名称'} />
            <Button size="sm" onClick={resetFilters}>清除筛选</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">共 {rows.length} 个{dimensionLabel} · 期末净额 {money(closingNet)}</span>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">期初净额</div>
          <div className="erp-kpi-value">{money(openingNet)}</div>
          <div className="erp-kpi-foot"><span>借方余额为正 · 贷方余额为负</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">本期借方发生</div>
          <div className="erp-kpi-value">{money(totals.debit)}</div>
          <div className="erp-kpi-foot"><span>仅已过账凭证</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">本期贷方发生</div>
          <div className="erp-kpi-value">{money(totals.credit)}</div>
          <div className="erp-kpi-foot"><span>仅已过账凭证</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">期末净额</div>
          <div className="erp-kpi-value">{money(closingNet)}</div>
          <div className="erp-kpi-foot"><span>期末借 - 期末贷 · 辅助项 {rows.length} 个</span></div>
        </div>
      </div>

      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
        <Icon name="info" size={14} />
        <span>口径说明：只统计已过账凭证分录；期初为所选期间之前分录的借贷净额并按方向拆分为期初借/贷，本期借/贷为期间发生额；期末 = 期初 + 本期借 - 本期贷，正数记期末借方、负数记期末贷方。科目按编码精确或前缀过滤；维度为空的分录归入「未指定」。金额保留两位小数，单位：元。</span>
      </div>

      <ReportPaper
        title={dimensionLabel + '辅助核算余额表'}
        company={company.name || ''}
        meta={['期间：' + (report.period || targetPeriod || '—'), '单位：元', '制表日期：' + todayText()]}
      >
        <Section
          title={dimensionLabel + '明细'}
          icon="scale"
          flush
          extra={<span className="erp-muted">期末借方 {money(totals.closing_debit)} · 期末贷方 {money(totals.closing_credit)}</span>}
        >
          <DataTable
            dense
            rows={tableRows}
            rowKey={(row) => (row.isTotal ? '__total' : String(row.key) + '-' + String(row.name))}
            selectable={false}
            filterable={false}
            loading={reportQuery.loading}
            maxHeight={520}
            columns={columns}
            summary={rows.length ? [
              { label: '辅助项', value: String(rows.length) },
              { label: '本期借方', value: money(totals.debit) },
              { label: '本期贷方', value: money(totals.credit) },
              { label: '期末借方', value: money(totals.closing_debit) },
              { label: '期末贷方', value: money(totals.closing_credit) },
            ] : undefined}
            emptyTitle="所选期间没有辅助核算余额"
            emptyDescription="该期间及之前没有已过账凭证分录，或科目、关键字筛选过窄；可切换期间、维度或清除筛选后再看。"
            emptyAction={<Button size="sm" onClick={resetFilters}>清除筛选</Button>}
          />
        </Section>
        <div style={{ marginTop: 12, fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.9 }}>
          <div>辅助核算维度来自凭证分录的辅助字段，只有记账时填写了对应维度才会归集；未填写统一进入「未指定」。</div>
          <div>演示账套只在往来分录填写客户维度，部门、供应商、项目与员工维度需要录入凭证时手工填写。</div>
        </div>
        <ReportSignature items={['制表：财务部', '复核：', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
