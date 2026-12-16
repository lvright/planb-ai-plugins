/**
 * 应收对账单：选择客户与日期区间，按账面记录生成正式版式的客户对账单。
 *
 * 期初余额取区间开始前的应收减已过账收款；区间内应收单计入借方、已过账收款单计入贷方；
 * 账龄页面点击客户会通过本地存储把客户带到本页。打印走宿主 @media print 规则。
 */
import { useState } from 'react'
import { useQuery, useErp, useLocalState } from '../../hooks.js'
import {
  Button, EmptyState, ErrorBlock, Input, LoadingBlock, PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { Icon } from '../../icons.jsx'
import { amount, monthRange, rmbUpper, today } from '../../format.js'

const STATEMENT_CUSTOMER_KEY = 'planb-erp.finops.ar-statement.customer'

export default function ArStatementPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const users = (bootstrap && Array.isArray(bootstrap.users)) ? bootstrap.users : []
  const [customerId, setCustomerId] = useLocalState(STATEMENT_CUSTOMER_KEY, '')
  const month = monthRange(currentPeriod)
  const year = String(currentPeriod || today()).slice(0, 4) || today().slice(0, 4)
  const [from, setFrom] = useState(year + '-01-01')
  const [to, setTo] = useState(month.to || today())

  const customersQuery = useQuery('/basedata/customers', { pageSize: 1000 })
  const customers = (customersQuery.data && Array.isArray(customersQuery.data.rows)) ? customersQuery.data.rows : []
  const customerOptions = customers.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.short_name || row.name) + (row.status === 'inactive' ? '（停用）' : ''),
  }))
  const selectedCustomer = customers.find((row) => String(row.id) === String(customerId)) || null
  const rangeInvalid = Boolean(from && to && from > to)
  const statementQuery = useQuery('/ar/statement', { customerId, from, to }, {
    enabled: Boolean(customerId) && !rangeInvalid,
  })
  const statement = statementQuery.data
  const partner = (statement && (statement.customer || statement.partner)) || selectedCustomer || null
  const rows = (statement && Array.isArray(statement.rows)) ? statement.rows : []
  const opening = Number(statement && statement.opening) || 0
  const closing = Number(statement && statement.closing) || 0
  const debitTotal = rows.reduce((sum, row) => sum + (Number(row.debit) || 0), 0)
  const creditTotal = rows.reduce((sum, row) => sum + (Number(row.credit) || 0), 0)
  const loading = statementQuery.loading && !statement

  const print = () => { window.print() }

  return (
    <div>
      <PageHeader
        title="应收对账单"
        subtitle="按客户生成正式对账单：期初余额、逐笔开票与收款、期末余额与盖章位。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => { customersQuery.reload(); if (customerId) statementQuery.reload() }}>刷新</Button>
            <FinanceReportActions title="客户对账单" period={from + ' 至 ' + to} orientation="landscape" disabled={!statement} filename={'客户对账单-' + from + '-' + to} />
          </>
        )}
      />

      <Toolbar
        className="erp-no-print"
        left={(
          <>
            <span className="erp-toolbar-label">客户</span>
            <div style={{ width: 260 }}>
              <Select value={customerId} onChange={(event) => setCustomerId(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" size="sm" />
            </div>
            <span className="erp-toolbar-label">期间</span>
            <div style={{ width: 142 }}><Input type="date" size="sm" value={from} onChange={(event) => setFrom(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 142 }}><Input type="date" size="sm" value={to} onChange={(event) => setTo(event.target.value)} ariaLabel="结束日期" /></div>
            <Button size="sm" onClick={() => { setFrom(month.from); setTo(month.to) }}>本月</Button>
            <Button size="sm" onClick={() => { setFrom(year + '-01-01'); setTo(year + '-12-31') }}>本年</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">金额单位：元</span>}
      />

      {customersQuery.error ? <ErrorBlock error={customersQuery.error} onRetry={() => customersQuery.reload()} /> : null}
      {rangeInvalid ? (
        <div className="erp-warning-box is-warn erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="alert-triangle" size={14} />
          <span>开始日期不能晚于结束日期，请调整对账期间。</span>
        </div>
      ) : null}

      {!customerId ? (
        <Section>
          <EmptyState
            icon="file-text"
            title="请选择客户"
            description="选择客户与对账期间后，系统按账面记录生成正式对账单，可直接打印或另存 PDF。"
          />
        </Section>
      ) : statementQuery.error ? (
        <ErrorBlock error={statementQuery.error} onRetry={() => statementQuery.reload()} />
      ) : loading ? (
        <LoadingBlock label="正在生成客户对账单…" rows={8} />
      ) : statement ? (
        <div className="erp-report-paper erp-print">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: '0.04em' }}>{company.name || '公司名称'}</div>
            <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
              {[company.address, company.phone ? '电话 ' + company.phone : '', company.tax_no ? '税号 ' + company.tax_no : ''].filter(Boolean).join(' · ')}
            </div>
          </div>
          <div className="erp-report-title" style={{ marginTop: 12 }}>客户对账单</div>
          <div className="erp-report-meta">
            <span>客户：{(partner && (partner.short_name || partner.name)) || '—'}{partner && partner.code ? '（' + partner.code + '）' : ''}</span>
            <span>对账期间：{from} 至 {to}</span>
          </div>
          <div className="erp-report-meta" style={{ marginTop: -6 }}>
            <span>客户地址：{(selectedCustomer && selectedCustomer.address) || (partner && partner.address) || '—'}</span>
            <span>打印日期：{today()}</span>
          </div>
          <table className="erp-report-table">
            <thead>
              <tr>
                <th style={{ width: 96 }}>日期</th>
                <th style={{ width: 150 }}>单据编号</th>
                <th style={{ width: 84 }}>类型</th>
                <th>摘要</th>
                <th style={{ width: 108 }}>借方（应收）</th>
                <th style={{ width: 108 }}>贷方（收款）</th>
                <th style={{ width: 116 }}>余额</th>
              </tr>
            </thead>
            <tbody>
              <tr className="is-section">
                <td colSpan={4}>期初余额（{from} 之前）</td>
                <td className="is-num" />
                <td className="is-num" />
                <td className="is-num">{amount(opening)}</td>
              </tr>
              {rows.length ? rows.map((row, index) => (
                <tr key={String(row.number) + '-' + index}>
                  <td>{row.date}</td>
                  <td>{row.number}</td>
                  <td>{row.type}</td>
                  <td>{row.summary || row.type}</td>
                  <td className="is-num">{amount(row.debit)}</td>
                  <td className="is-num">{amount(row.credit)}</td>
                  <td className="is-num">{amount(row.balance)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center' }} className="erp-dim">本期没有往来发生</td>
                </tr>
              )}
              <tr className="is-total">
                <td colSpan={4}>本期合计 / 期末余额</td>
                <td className="is-num">{amount(debitTotal)}</td>
                <td className="is-num">{amount(creditTotal)}</td>
                <td className="is-num">{amount(closing)}</td>
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 10, fontSize: 12 }}>
            期末余额（大写）：{rmbUpper(closing)}
          </div>
          <div className="erp-small erp-muted" style={{ marginTop: 6, lineHeight: 1.8 }}>
            说明：本对账单由本系统账面记录生成，应收单计入借方、已过账收款单计入贷方；草稿与已作废单据不参与对账。若与贵司记录不一致，请于收到后 7 日内联系本司财务部核对。
          </div>
          <div className="erp-report-sign">
            <span>客户确认（盖章）：____________________</span>
            <span>编制：{(users[0] && users[0].display_name) || '财务部'}　日期：{today()}</span>
          </div>
          <div className="erp-report-sign">
            <span>本司财务专用章（盖章位）：____________________</span>
            <span>第 1 页 / 共 1 页</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}
