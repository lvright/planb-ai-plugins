/**
 * 银行存款余额调节表：对比企业账面余额与银行对账单余额，列出双方未达账项，
 * 支持调整项手工录入、保存编制结果与打印。
 *
 * 数据取 /cash/reconciliation：宿主按金额与方向配对当月流水与账面分录，
 * 剩余部分即未达账项；保存走 POST /cash/reconciliation。保存按期间结账与出纳权限
 * 直接隐藏，只保留查看与导出。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, ErrorBlock, Field, FormGrid, Input, Kpi, LoadingBlock,
  PageHeader, Section, Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { date, dateTime, money, statusLabel } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  return String(row.year) + '-' + String(row.month).padStart(2, '0')
}

function periodLabelOf(period) {
  const text = String(period || '')
  if (!/^\d{4}-\d{2}$/.test(text)) return text || '—'
  return text.slice(0, 4) + ' 年 ' + Number(text.slice(5, 7)) + ' 月'
}

function round2(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.round((number + Number.EPSILON) * 100) / 100
}

export default function ReconciliationPage() {
  const { bootstrap, currentPeriod, toast, confirm } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.cash })
  const canWrite = canPermission(ACTION_PERMISSIONS.cash)
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const [period, setPeriod] = useState(currentPeriod)
  const [bankAccountId, setBankAccountId] = useState('')
  const [adjustIn, setAdjustIn] = useState('0')
  const [adjustOut, setAdjustOut] = useState('0')
  const [remark, setRemark] = useState('')
  const [saving, setSaving] = useState(false)
  const printRef = useRef(null)

  useEffect(() => { setPeriod(currentPeriod) }, [currentPeriod])

  const accountsQuery = useQuery('/cash/accounts', { period }, { enabled: Boolean(period) })
  const accounts = (accountsQuery.data && Array.isArray(accountsQuery.data.rows)) ? accountsQuery.data.rows : []

  useEffect(() => {
    if (!accounts.length) return
    if (accounts.some((row) => String(row.id) === String(bankAccountId))) return
    setBankAccountId(String(accounts[0].id))
  }, [accounts, bankAccountId])

  const query = useQuery('/cash/reconciliation', { bankAccountId, period }, { enabled: Boolean(bankAccountId && period) })
  const data = query.data || null

  useEffect(() => {
    if (!data) return
    setAdjustIn(data.adjust_in === undefined || data.adjust_in === null ? '0' : String(data.adjust_in))
    setAdjustOut(data.adjust_out === undefined || data.adjust_out === null ? '0' : String(data.adjust_out))
    setRemark(data.saved && data.saved.remark ? data.saved.remark : '')
  }, [data])

  const periodRow = periods.find((item) => item.period === period) || null
  const closed = Boolean(periodRow && periodRow.status === 'closed')
  const canSave = canWrite && !closed && Boolean(data)
  const locked = closed || !canWrite
  const company = (bootstrap && bootstrap.company) || {}
  const accountOptions = accounts.map((row) => ({ value: row.id, label: row.name + ' · ' + row.account_no }))

  const bookBalance = data ? Number(data.book_balance) || 0 : 0
  const bankBalance = data ? Number(data.bank_balance) || 0 : 0
  const bankAdjustIn = data
    ? (data.book_adjust_in === undefined || data.book_adjust_in === null
      ? (Array.isArray(data.unreconciled_book) ? data.unreconciled_book.reduce((sum, row) => sum + Number(row.debit || 0), 0) : 0)
      : Number(data.book_adjust_in))
    : 0
  const bankAdjustOut = data
    ? (data.book_adjust_out === undefined || data.book_adjust_out === null
      ? (Array.isArray(data.unreconciled_book) ? data.unreconciled_book.reduce((sum, row) => sum + Number(row.credit || 0), 0) : 0)
      : Number(data.book_adjust_out))
    : 0
  const manualIn = Number(adjustIn)
  const manualOut = Number(adjustOut)
  const adjustedBook = round2(bookBalance + (Number.isFinite(manualIn) ? manualIn : 0) - (Number.isFinite(manualOut) ? manualOut : 0))
  const adjustedBank = round2(bankBalance + bankAdjustIn - bankAdjustOut)
  const difference = round2(adjustedBook - adjustedBank)
  const balanced = Math.abs(difference) < 0.005
  const unreconciledStatement = data && Array.isArray(data.unreconciled_statement) ? data.unreconciled_statement : []
  const unreconciledBook = data && Array.isArray(data.unreconciled_book) ? data.unreconciled_book : []
  const saved = data && data.saved ? data.saved : null

  const periodOptions = periods.map((item) => ({
    value: item.period,
    label: periodLabelOf(item.period) + (item.status === 'closed' ? '（已结账）' : '（进行中）'),
  }))

  const save = async () => {
    if (!canSave) return
    if (!bankAccountId) {
      toast('请先选择银行账户', 'warning')
      return
    }
    if (!balanced) {
      const ok = await confirm({
        title: '调节后仍有差额',
        description: '调节后账面余额 ' + money(adjustedBook) + ' 与银行余额 ' + money(adjustedBank) +
          ' 相差 ' + money(difference) + '。仍要保存本次调整项吗？',
        confirmText: '仍然保存',
      })
      if (!ok) return
    }
    setSaving(true)
    try {
      await api.post('/cash/reconciliation', {
        bank_account_id: Number(bankAccountId),
        period,
        adjust_in: Number.isFinite(manualIn) ? manualIn : 0,
        adjust_out: Number.isFinite(manualOut) ? manualOut : 0,
        remark,
      })
      toast('余额调节表已保存', 'success')
      query.reload()
    } catch (error) {
      toast(error.message || '保存失败', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const printReport = () => {
    const node = printRef.current
    if (node) node.classList.add('erp-print')
    window.print()
    setTimeout(() => { if (node) node.classList.remove('erp-print') }, 0)
  }

  if (accountsQuery.error) {
    return (
      <div>
        <PageHeader title="余额调节表" subtitle="银行存款余额调节" />
        <ErrorBlock error={accountsQuery.error} onRetry={() => accountsQuery.reload()} />
      </div>
    )
  }
  if (accountsQuery.loading && !accountsQuery.data) {
    return (
      <div>
        <PageHeader title="余额调节表" subtitle="银行存款余额调节" />
        <LoadingBlock label="正在读取银行账户…" rows={5} />
      </div>
    )
  }
  if (!accounts.length) {
    return (
      <div>
        <PageHeader title="余额调节表" subtitle="银行存款余额调节" />
        <Section>
          <div className="erp-empty">
            <b>还没有银行账户</b>
            <p>请先在基础资料里维护银行账户，再编制余额调节表。</p>
          </div>
        </Section>
      </div>
    )
  }

  return (
    <div ref={printRef}>
      <PageHeader
        title="余额调节表"
        badge={closed
          ? <Badge tone="neutral">已结账只读</Badge>
          : saved
            ? <Badge tone="success" dot>{statusLabel(saved.status) || '已编制'}</Badge>
            : <Badge tone="amber" dot>未编制</Badge>}
        subtitle="核对银行存款账面余额与银行对账单余额；未达账项按金额与方向自动配对，调整项可手工录入。"
        actions={(
          <>
            <FinanceReportActions title="银行存款余额调节表" period={period} orientation="landscape" disabled={!data} filename={'银行存款余额调节表-' + period} />
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            {canSave ? <Button icon="save" variant="primary" onClick={save} busy={saving}>保存</Button> : null}
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-small erp-muted">银行账户</span>
            <Select size="sm" value={bankAccountId} onChange={(event) => setBankAccountId(event.target.value)} options={accountOptions} placeholder="选择账户" />
            <span className="erp-small erp-muted">会计期间</span>
            <Select size="sm" value={period} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} placeholder="选择期间" />
            {data
              ? (balanced
                ? <Badge tone="success" dot>调节平衡</Badge>
                : <Badge tone="danger" dot>差额 {money(difference)}</Badge>)
              : null}
          </>
        )}
        right={<span className="erp-small erp-muted">{saved ? '上次保存 ' + dateTime(saved.created_at) : '尚未保存编制结果'}</span>}
      />

      {closed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>{periodLabelOf(period)} 已结账，保存按钮已隐藏；调节表以结账时数据为准。</span>
        </div>
      ) : null}
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无出纳权限，保存操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {query.loading && !data ? <LoadingBlock label="正在核对银行流水与账面分录…" rows={6} /> : null}

      {data ? (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
            <Kpi label="企业账面余额" value={money(bookBalance)} icon="book" foot={periodLabelOf(period) + ' 期末'} />
            <Kpi label="银行对账单余额" value={money(bankBalance)} icon="bank" foot={'本期流水 ' + (data.statement_count || 0) + ' 笔'} />
            <Kpi label="未达账项（银行侧）" value={money(Number(data.adjust_in || 0) - Number(data.adjust_out || 0))} icon="scale"
              foot={'银行已收 ' + money(data.adjust_in) + ' · 银行已付 ' + money(data.adjust_out)} />
            <Kpi label="未达账项（企业侧）" value={money(bankAdjustIn - bankAdjustOut)} icon="scale"
              foot={'企业已收 ' + money(bankAdjustIn) + ' · 企业已付 ' + money(bankAdjustOut)} />
          </div>

          <div className="erp-report-paper" style={{ marginBottom: 12 }}>
            <div className="erp-report-title">银行存款余额调节表</div>
            <div className="erp-report-meta">
              <span>编制单位：{company.name || '—'}</span>
              <span>账户：{data.account ? data.account.name + '（' + data.account.account_no + '）' : '—'}</span>
              <span>会计期间：{periodLabelOf(period)}</span>
              <span>编制日期：{date(new Date().toISOString())}</span>
            </div>

            <div className="erp-split-2 is-equal">
              <div>
                <div className="erp-card-title" style={{ marginBottom: 8 }}>银行对账单余额调节</div>
                <table className="erp-report-table">
                  <tbody>
                    <tr>
                      <td>银行对账单余额</td>
                      <td className="is-num">{money(bankBalance)}</td>
                    </tr>
                    <tr>
                      <td>加：企业已收、银行未收</td>
                      <td className="is-num">{money(bankAdjustIn)}</td>
                    </tr>
                    <tr>
                      <td>减：企业已付、银行未付</td>
                      <td className="is-num">{money(bankAdjustOut)}</td>
                    </tr>
                    <tr className="is-total">
                      <td>调节后银行对账单余额</td>
                      <td className="is-num">{money(adjustedBank)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="erp-small erp-muted" style={{ marginTop: 6 }}>
                  加项为企业已记银行未记的收款，减项为企业已记银行未记的付款。
                </div>
              </div>
              <div>
                <div className="erp-card-title" style={{ marginBottom: 8 }}>企业账面余额调节</div>
                <table className="erp-report-table">
                  <tbody>
                    <tr>
                      <td>企业银行存款账面余额</td>
                      <td className="is-num">{money(bookBalance)}</td>
                    </tr>
                    <tr>
                      <td>加：银行已收、企业未收</td>
                      <td className="is-num" style={{ padding: '2px 6px' }}>
                        <Input type="number" className="is-num" step="0.01" value={adjustIn}
                          disabled={locked}
                          onChange={(event) => setAdjustIn(event.target.value)} />
                      </td>
                    </tr>
                    <tr>
                      <td>减：银行已付、企业未付</td>
                      <td className="is-num" style={{ padding: '2px 6px' }}>
                        <Input type="number" className="is-num" step="0.01" value={adjustOut}
                          disabled={locked}
                          onChange={(event) => setAdjustOut(event.target.value)} />
                      </td>
                    </tr>
                    <tr className="is-total">
                      <td>调节后企业账面余额</td>
                      <td className="is-num">{money(adjustedBook)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="erp-small" style={{ marginTop: 6, color: balanced ? 'var(--success)' : 'var(--danger)' }}>
                  {balanced ? '调节后双方余额一致，调节平衡。' : '调节后仍有差额 ' + money(difference) + '，请核对未达账项与调整项。'}
                </div>
                <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
                  调整项默认为宿主按未达账项自动汇总值，可按实际核对结果修正后保存。
                </div>
              </div>
            </div>

            <div className="erp-divider" />
            <FormGrid columns={2}>
              <Field label="编制说明" hint="保存后随调节表一并留存。">
                <Input value={remark} onChange={(event) => setRemark(event.target.value)} disabled={locked}
                  placeholder="例如：期末未达账项已与银行流水逐笔核对" />
              </Field>
              <Field label="差额校验">
                <div className="erp-row" style={{ minHeight: 30 }}>
                  {balanced
                    ? <Badge tone="success" dot>调节平衡</Badge>
                    : <Badge tone="danger" dot>差额 {money(difference)}</Badge>}
                  <span className="erp-small erp-muted">调节后账面 {money(adjustedBook)} · 调节后银行 {money(adjustedBank)}</span>
                </div>
              </Field>
            </FormGrid>
            {saved ? (
              <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
                上次保存：{dateTime(saved.created_at)} · 状态 {statusLabel(saved.status) || saved.status} ·
                调整项 加 {money(saved.adjust_in)} / 减 {money(saved.adjust_out)}
                {saved.remark ? ' · 说明：' + saved.remark : ''}
              </div>
            ) : null}
            <div className="erp-report-sign">
              <span>编制：财务部</span>
              <span>复核：财务负责人</span>
              <span>打印日期：{date(new Date().toISOString())}</span>
            </div>
          </div>

          <div className="erp-split-2">
            <Section
              title="银行已记、企业未记"
              icon="bank"
              flush
              extra={<span className="erp-muted erp-small">{unreconciledStatement.length} 笔</span>}
            >
              <DataTable
                dense
                rows={unreconciledStatement}
                rowKey="id"
                columns={[
                  { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
                  { key: 'summary', title: '摘要', render: (row) => <span title={row.summary}>{row.summary || '—'}</span> },
                  { key: 'income', title: '收入', width: 112, align: 'right', render: (row) => Number(row.income) > 0 ? money(row.income) : <span className="erp-dim">—</span> },
                  { key: 'expense', title: '支出', width: 112, align: 'right', render: (row) => Number(row.expense) > 0 ? money(row.expense) : <span className="erp-dim">—</span> },
                ]}
                summary={[{ label: '合计影响', value: money(Number(data.adjust_in || 0) - Number(data.adjust_out || 0)) }]}
                emptyTitle="没有银行已记企业未记的款项"
                emptyDescription="当月银行流水与账面分录按金额和方向全部配对成功。"
              />
            </Section>
            <Section
              title="企业已记、银行未记"
              icon="book"
              flush
              extra={<span className="erp-muted erp-small">{unreconciledBook.length} 笔</span>}
            >
              <DataTable
                dense
                rows={unreconciledBook}
                rowKey="id"
                columns={[
                  { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
                  { key: 'number', title: '凭证字号', width: 104 },
                  { key: 'summary', title: '摘要', render: (row) => <span title={row.summary}>{row.summary || '—'}</span> },
                  { key: 'debit', title: '借方', width: 112, align: 'right', render: (row) => Number(row.debit) > 0 ? money(row.debit) : <span className="erp-dim">—</span> },
                  { key: 'credit', title: '贷方', width: 112, align: 'right', render: (row) => Number(row.credit) > 0 ? money(row.credit) : <span className="erp-dim">—</span> },
                ]}
                summary={[{ label: '合计影响', value: money(bankAdjustIn - bankAdjustOut) }]}
                emptyTitle="没有企业已记银行未记的款项"
                emptyDescription="当月账面分录已全部在银行流水中找到对应记录。"
              />
            </Section>
          </div>
        </>
      ) : null}
    </div>
  )
}
