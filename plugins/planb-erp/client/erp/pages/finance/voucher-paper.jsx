/**
 * 凭证纸面预览：查询、详情与打印共用同一套只读凭证样式。
 *
 * 结构与凭证录入页保持同一版式：公司抬头、凭证标题、表头信息、分录网格、
 * 借贷合计、金额大写与签章栏。只渲染数据，不包含任何编辑控件。
 */
import React from 'react'
import { Badge, StatusBadge } from '../../ui.jsx'
import { date, money, periodLabel, rmbUpper, statusLabel } from '../../format.js'
import { usePrintBrand, PrintBrandHeader, PrintFooterNote, brandHasContent } from '../../print-brand.jsx'

const TITLES = { '记': '记账凭证', '收': '收款凭证', '付': '付款凭证', '转': '转账凭证' }

function auxText(entry) {
  const aux = String(entry.aux || '').trim()
  if (aux) return aux
  const count = ['department_id', 'customer_id', 'supplier_id', 'project_id', 'employee_id'].filter((key) => entry[key]).length
  return count ? '辅助' + count : ''
}

export default function VoucherPaper(props) {
  const { voucher, company, className } = props || {}
  const brand = usePrintBrand({ company: company && typeof company === 'object' ? company : undefined })
  if (!voucher) return null
  const entries = Array.isArray(voucher.entries) ? voucher.entries : []
  let debitTotal = 0
  let creditTotal = 0
  for (const entry of entries) {
    debitTotal += Number(entry.debit) || 0
    creditTotal += Number(entry.credit) || 0
  }
  debitTotal = Math.round(debitTotal * 100) / 100
  creditTotal = Math.round(creditTotal * 100) / 100
  const balanced = Math.abs(debitTotal - creditTotal) < 0.005
  const title = TITLES[voucher.type_code] || voucher.type_name || '记账凭证'
  return (
    <div className={'erp-voucher-paper is-readonly ' + (className || '')}>
      <div className="erp-voucher-paper-head">
        {brandHasContent(brand) ? (
          <div className="erp-voucher-brand">
            <PrintBrandHeader brand={brand} variant="voucher" />
          </div>
        ) : null}
        <div className="erp-voucher-title">{title}</div>
        <div className="erp-voucher-paper-status">
          {voucher.period ? <Badge tone="neutral">{periodLabel(voucher.period)}</Badge> : null}
          {voucher.status ? <StatusBadge status={voucher.status} /> : null}
        </div>
        <div className="erp-voucher-meta-row">
          <span>凭证日期：{date(voucher.date)}</span>
          <span>凭证字号：{voucher.number || '—'}</span>
          <span>附单据：{voucher.attachment_count || 0} 张</span>
          <span className="erp-voucher-meta-number">凭证编号：{voucher.number || '—'}</span>
        </div>
      </div>

      <div className="erp-voucher-summary-line">
        <span>凭证摘要</span>
        <div className="erp-voucher-print-text">{voucher.summary || (entries[0] && entries[0].summary) || '—'}</div>
      </div>

      <table className="erp-voucher-lines erp-voucher-paper-table">
        <thead>
          <tr>
            <th style={{ width: 42 }}>行次</th>
            <th style={{ width: '27%' }}>摘要</th>
            <th>会计科目</th>
            <th style={{ width: '14%' }}>借方金额</th>
            <th style={{ width: '14%' }}>贷方金额</th>
            <th style={{ width: 92 }}>辅助核算</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, index) => (
            <tr key={entry.id || index}>
              <td className="erp-voucher-row-no">{entry.line_no || index + 1}</td>
              <td>{entry.summary || ''}</td>
              <td><span className="erp-voucher-account-code">{entry.account_code}</span> {entry.account_name || ''}</td>
              <td className="is-num">{Number(entry.debit) ? money(entry.debit) : ''}</td>
              <td className="is-num">{Number(entry.credit) ? money(entry.credit) : ''}</td>
              <td className="erp-align-center erp-small erp-muted">{auxText(entry)}</td>
            </tr>
          ))}
          {!entries.length ? (
            <tr><td colSpan={6} className="erp-align-center erp-muted">该凭证没有分录</td></tr>
          ) : null}
        </tbody>
        <tfoot>
          <tr className="erp-voucher-total-row">
            <td colSpan={3}>合计</td>
            <td className="is-num">{money(debitTotal)}</td>
            <td className="is-num">{money(creditTotal)}</td>
            <td className={balanced ? 'erp-voucher-balance is-balanced' : 'erp-voucher-balance'}>{balanced ? '已平衡' : '差额 ' + money(debitTotal - creditTotal)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="erp-voucher-amount-words">金额大写：{rmbUpper(debitTotal)}</div>

      <div className="erp-voucher-sign">
        <span>制单：{voucher.maker || '—'}</span>
        <span>审核：{voucher.auditor || '______________'}</span>
        <span>记账：{voucher.post_time ? voucher.post_by || '—' : '______________'}</span>
        <span>出纳：______________</span>
        <span>附件：{voucher.attachment_count || 0} 张</span>
      </div>
      <PrintFooterNote brand={brand} className="erp-voucher-footer-note" />
    </div>
  )
}
