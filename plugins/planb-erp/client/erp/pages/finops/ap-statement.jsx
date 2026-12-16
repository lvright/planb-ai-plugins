/**
 * 应付对账单：选择供应商与日期区间，按账面记录生成正式版式的供应商对账单。
 *
 * 期初余额取区间开始前的应付减已过账付款；区间内应付单计入贷方、已过账付款单计入借方；
 * 账龄页面点击供应商会通过本地存储把供应商带到本页。打印走宿主 @media print 规则。
 */
import { useState } from 'react'
import { useQuery, useErp, useLocalState } from '../../hooks.js'
import {
  Button, EmptyState, ErrorBlock, Input, LoadingBlock, PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { Icon } from '../../icons.jsx'
import { amount, monthRange, rmbUpper, today } from '../../format.js'

const STATEMENT_SUPPLIER_KEY = 'planb-erp.finops.ap-statement.supplier'

export default function ApStatementPage() {
  const { bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const users = (bootstrap && Array.isArray(bootstrap.users)) ? bootstrap.users : []
  const [supplierId, setSupplierId] = useLocalState(STATEMENT_SUPPLIER_KEY, '')
  const month = monthRange(currentPeriod)
  const year = String(currentPeriod || today()).slice(0, 4) || today().slice(0, 4)
  const [from, setFrom] = useState(year + '-01-01')
  const [to, setTo] = useState(month.to || today())

  const suppliersQuery = useQuery('/basedata/suppliers', { pageSize: 1000 })
  const suppliers = (suppliersQuery.data && Array.isArray(suppliersQuery.data.rows)) ? suppliersQuery.data.rows : []
  const supplierOptions = suppliers.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.short_name || row.name) + (row.status === 'inactive' ? '（停用）' : ''),
  }))
  const selectedSupplier = suppliers.find((row) => String(row.id) === String(supplierId)) || null
  const rangeInvalid = Boolean(from && to && from > to)
  const statementQuery = useQuery('/ap/statement', { supplierId, from, to }, {
    enabled: Boolean(supplierId) && !rangeInvalid,
  })
  const statement = statementQuery.data
  const partner = (statement && (statement.supplier || statement.partner)) || selectedSupplier || null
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
        title="应付对账单"
        subtitle="按供应商生成正式对账单：期初余额、逐笔应付与付款、期末余额与盖章位。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => { suppliersQuery.reload(); if (supplierId) statementQuery.reload() }}>刷新</Button>
            <FinanceReportActions title="供应商对账单" period={from + ' 至 ' + to} orientation="landscape" disabled={!statement} filename={'供应商对账单-' + from + '-' + to} />
          </>
        )}
      />

      <Toolbar
        className="erp-no-print"
        left={(
          <>
            <span className="erp-toolbar-label">供应商</span>
            <div style={{ width: 260 }}>
              <Select value={supplierId} onChange={(event) => setSupplierId(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="请选择供应商" size="sm" />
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

      {suppliersQuery.error ? <ErrorBlock error={suppliersQuery.error} onRetry={() => suppliersQuery.reload()} /> : null}
      {rangeInvalid ? (
        <div className="erp-warning-box is-warn erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="alert-triangle" size={14} />
          <span>开始日期不能晚于结束日期，请调整对账期间。</span>
        </div>
      ) : null}

      {!supplierId ? (
        <Section>
          <EmptyState
            icon="file-text"
            title="请选择供应商"
            description="选择供应商与对账期间后，系统按账面记录生成正式对账单，可直接打印或另存 PDF。"
          />
        </Section>
      ) : statementQuery.error ? (
        <ErrorBlock error={statementQuery.error} onRetry={() => statementQuery.reload()} />
      ) : loading ? (
        <LoadingBlock label="正在生成供应商对账单…" rows={8} />
      ) : statement ? (
        <div className="erp-report-paper erp-print">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: '0.04em' }}>{company.name || '公司名称'}</div>
            <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
              {[company.address, company.phone ? '电话 ' + company.phone : '', company.tax_no ? '税号 ' + company.tax_no : ''].filter(Boolean).join(' · ')}
            </div>
          </div>
          <div className="erp-report-title" style={{ marginTop: 12 }}>供应商对账单</div>
          <div className="erp-report-meta">
            <span>供应商：{(partner && (partner.short_name || partner.name)) || '—'}{partner && partner.code ? '（' + partner.code + '）' : ''}</span>
            <span>对账期间：{from} 至 {to}</span>
          </div>
          <div className="erp-report-meta" style={{ marginTop: -6 }}>
            <span>供应商地址：{(selectedSupplier && selectedSupplier.address) || (partner && partner.address) || '—'}</span>
            <span>打印日期：{today()}</span>
          </div>
          <table className="erp-report-table">
            <thead>
              <tr>
                <th style={{ width: 96 }}>日期</th>
                <th style={{ width: 150 }}>单据编号</th>
                <th style={{ width: 84 }}>类型</th>
                <th>摘要</th>
                <th style={{ width: 108 }}>借方（付款）</th>
                <th style={{ width: 108 }}>贷方（应付）</th>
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
            说明：本对账单由本系统账面记录生成，应付单计入贷方、已过账付款单计入借方；草稿与已作废单据不参与对账。若与贵司记录不一致，请于收到后 7 日内联系本司采购部与财务部核对。
          </div>
          <div className="erp-report-sign">
            <span>供应商确认（盖章）：____________________</span>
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
