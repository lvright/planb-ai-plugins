/**
 * 科目余额表：按科目类别分组列示期初、本期发生额与期末余额，并做借贷平衡校验。
 *
 * 数据来自试算平衡接口，只包含有期初、发生额或期末余额的明细科目；
 * 分组小计与总计都在前端由同一批行累加，便于用户核对报表口径。
 */
import React, { useEffect, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Select, Toolbar } from '../../ui.jsx'
import { money, periodLabel } from '../../format.js'

const CATEGORY_ORDER = ['资产', '负债', '权益', '成本', '收入', '费用']

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
}

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

function downloadCsv(filename, headers, rows) {
  const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
  const lines = [headers.map(escape).join(',')]
  for (const row of rows) lines.push(row.map(escape).join(','))
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.documentElement.appendChild(link)
  link.click()
  document.documentElement.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 800)
}

function amountText(value) {
  return Math.abs(Number(value) || 0) < 0.005 ? '—' : money(value)
}

export default function TrialBalancePage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const query = useQuery('/accounting/trial-balance', { period }, { enabled: Boolean(period) })
  const company = (bootstrap && bootstrap.company) || {}
  const data = query.data
  const rows = data && Array.isArray(data.rows) ? data.rows : []

  const groups = []
  for (const category of CATEGORY_ORDER) {
    const list = rows.filter((row) => row.category === category)
    if (list.length) groups.push({ category, rows: list })
  }
  const known = new Set(CATEGORY_ORDER)
  const others = rows.filter((row) => !known.has(row.category))
  if (others.length) groups.push({ category: '其他', rows: others })
  const groupTotals = groups.map((group) => {
    const totals = { debit: 0, credit: 0, opening_debit: 0, opening_credit: 0, end_debit: 0, end_credit: 0 }
    for (const row of group.rows) {
      for (const key of Object.keys(totals)) totals[key] = round2(totals[key] + (Number(row[key]) || 0))
    }
    return { category: group.category, totals }
  })
  const totals = data ? data.totals : null
  const openingBalanced = totals ? Math.abs(totals.opening_debit - totals.opening_credit) < 0.01 : false
  const periodBalanced = totals ? Math.abs(totals.debit - totals.credit) < 0.01 : false
  const endBalanced = totals ? Math.abs(totals.end_debit - totals.end_credit) < 0.01 : false

  const exportCsv = () => {
    if (!data) return
    const lines = []
    for (const group of groups) {
      for (const row of group.rows) {
        lines.push([
          row.account_code, row.account_name, row.category, row.direction === 'credit' ? '贷' : '借',
          row.opening_debit, row.opening_credit, row.debit, row.credit, row.end_debit, row.end_credit,
        ])
      }
    }
    lines.push(['', '合计', '', '', totals.opening_debit, totals.opening_credit, totals.debit, totals.credit, totals.end_debit, totals.end_credit])
    downloadCsv(
      '科目余额表-' + data.period + '.csv',
      ['科目编码', '科目名称', '类别', '方向', '期初借方', '期初贷方', '本期借方', '本期贷方', '期末借方', '期末贷方'],
      lines,
    )
    toast('已导出科目余额表 CSV', 'success')
  }

  const header = (
    <PageHeader
      title="科目余额表"
      subtitle="按科目类别列示期初、本期发生额与期末余额，只含有发生额或余额的明细科目。"
      actions={(
        <>
          <Button icon="download" onClick={exportCsv} disabled={!rows.length}>导出 CSV</Button>
          <Button icon="printer" onClick={() => window.print()} disabled={!data}>打印</Button>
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
        right={<span className="erp-small erp-muted">{query.loading ? '正在刷新…' : '共 ' + rows.length + ' 个科目 · 金额单位：元'}</span>}
      />
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!data && !query.error ? <LoadingBlock label="正在计算科目余额…" rows={8} /> : null}
      {data && !rows.length ? (
        <EmptyState
          icon="archive"
          title="本期没有发生额的明细科目"
          description="该期间没有已过账凭证，且期初快照也没有余额。请先录入凭证并过账，或切换到其他期间。"
          action={<Button icon="refresh" onClick={() => query.reload()}>重新查询</Button>}
        />
      ) : null}
      {data && rows.length ? (
        <>
          <div className="erp-row" style={{ margin: '2px 0 10px' }}>
            <Badge tone={periodBalanced ? 'success' : 'danger'} dot>本期借贷{periodBalanced ? '平衡' : '不平衡'}</Badge>
            <Badge tone={endBalanced ? 'success' : 'danger'} dot>期末借贷{endBalanced ? '平衡' : '不平衡'}</Badge>
            <Badge tone={openingBalanced ? 'neutral' : 'danger'}>期初借贷{openingBalanced ? '平衡' : '不平衡'}</Badge>
            <span className="erp-small erp-muted">试算结论：{data.balanced ? '全部平衡' : '存在差额，请检查凭证'}</span>
          </div>
          <div className="erp-report-paper">
            <div className="erp-report-title">科目余额表</div>
            <div className="erp-report-meta">
              <span>编制单位：{company.name || '—'}</span>
              <span>{periodLabel(data.period)}</span>
              <span>单位：元</span>
            </div>
            <table className="erp-report-table erp-trial-balance-table">
              <thead>
                <tr>
                  <th style={{ width: 104, textAlign: 'left' }}>科目编码</th>
                  <th style={{ width: 190, textAlign: 'left' }}>科目名称</th>
                  <th style={{ width: 80 }}>类别</th>
                  <th style={{ width: 56 }}>方向</th>
                  <th style={{ width: 100 }}>期初借方</th>
                  <th style={{ width: 100 }}>期初贷方</th>
                  <th style={{ width: 100 }}>本期借方</th>
                  <th style={{ width: 100 }}>本期贷方</th>
                  <th style={{ width: 100 }}>期末借方</th>
                  <th style={{ width: 100 }}>期末贷方</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group, groupIndex) => (
                  <React.Fragment key={group.category}>
                    <tr className="is-section">
                      <td colSpan={10}>{group.category}类</td>
                    </tr>
                    {group.rows.map((row) => (
                      <tr key={row.account_code}>
                        <td className="erp-num">{row.account_code}</td>
                        <td>{row.account_name}</td>
                        <td>{row.category}</td>
                        <td>{row.direction === 'credit' ? '贷' : '借'}</td>
                        <td className="is-num">{amountText(row.opening_debit)}</td>
                        <td className="is-num">{amountText(row.opening_credit)}</td>
                        <td className="is-num">{amountText(row.debit)}</td>
                        <td className="is-num">{amountText(row.credit)}</td>
                        <td className="is-num">{amountText(row.end_debit)}</td>
                        <td className="is-num">{amountText(row.end_credit)}</td>
                      </tr>
                    ))}
                    <tr className="is-total">
                      <td colSpan={4}>{groupTotals[groupIndex].category}小计</td>
                      <td className="is-num">{amountText(groupTotals[groupIndex].totals.opening_debit)}</td>
                      <td className="is-num">{amountText(groupTotals[groupIndex].totals.opening_credit)}</td>
                      <td className="is-num">{amountText(groupTotals[groupIndex].totals.debit)}</td>
                      <td className="is-num">{amountText(groupTotals[groupIndex].totals.credit)}</td>
                      <td className="is-num">{amountText(groupTotals[groupIndex].totals.end_debit)}</td>
                      <td className="is-num">{amountText(groupTotals[groupIndex].totals.end_credit)}</td>
                    </tr>
                  </React.Fragment>
                ))}
                <tr className="is-total">
                  <td colSpan={4}>合计</td>
                  <td className="is-num">{money(totals.opening_debit)}</td>
                  <td className="is-num">{money(totals.opening_credit)}</td>
                  <td className="is-num">{money(totals.debit)}</td>
                  <td className="is-num">{money(totals.credit)}</td>
                  <td className="is-num">{money(totals.end_debit)}</td>
                  <td className="is-num">{money(totals.end_credit)}</td>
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
