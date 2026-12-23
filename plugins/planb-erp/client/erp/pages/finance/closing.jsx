/**
 * 期末结转：预览并执行结转损益，生成结转凭证。
 *
 * 结转分录由服务端按损益类科目发生额生成（收入转出、费用转入本年利润），
 * 页面展示结转账面、预计利润与结账检查项；重复执行会重建本期的结转凭证。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, DataTable, EmptyState, ErrorBlock, Kpi, LoadingBlock, PageHeader, Section, Select, Toolbar } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, periodLabel } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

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

export default function ClosingPage() {
  const { bootstrap, currentPeriod, navigate, toast, confirm, refreshBootstrap } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.accounting })
  const canWrite = canPermission(ACTION_PERMISSIONS.accounting)
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [actionError, setActionError] = useState('')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const query = useQuery('/accounting/closing/preview', { period }, { enabled: Boolean(period) })
  const data = query.data
  const row = periods.find((item) => item.value === period)
  const closed = Boolean(row && row.status === 'closed')
  const entries = data && Array.isArray(data.entries) ? data.entries : []
  const profitRows = data && Array.isArray(data.profitLossRows) ? data.profitLossRows : []
  const checks = data && Array.isArray(data.checks) ? data.checks : []
  const passCount = checks.filter((check) => check.ok).length
  const entryTotals = entries.reduce((acc, entry) => ({
    debit: round2(acc.debit + (Number(entry.debit) || 0)),
    credit: round2(acc.credit + (Number(entry.credit) || 0)),
  }), { debit: 0, credit: 0 })

  const execute = async () => {
    if (!data || closed) return
    const already = Boolean(data.closingVoucher)
    const ok = await confirm({
      title: already ? '重新生成结转损益凭证' : '执行结转损益',
      description: already
        ? '本期已存在结转凭证 ' + data.closingVoucher.number + '，继续执行会先删除该凭证再按当前损益重新生成。'
        : '将按本期损益类科目发生额生成结转凭证，预计利润 ' + money(data.profit) + '。执行后可重新预览并继续期末结账。',
      confirmText: already ? '重新生成' : '执行结转',
      danger: already,
    })
    if (!ok) return
    setBusy(true)
    setActionError('')
    try {
      const payload = await api.post('/accounting/closing/execute', { period })
      setResult(payload)
      toast('结转损益凭证 ' + payload.voucher.number + ' 已生成', 'success')
      query.reload()
      refreshBootstrap()
    } catch (error) {
      setActionError(error.message || '执行结转失败')
    } finally {
      setBusy(false)
    }
  }

  const openVoucher = (number) => {
    try {
      window.sessionStorage.setItem('planb-erp.voucher-keyword', number)
      window.sessionStorage.setItem('planb-erp.voucher-period', period)
    } catch { /* 忽略存储异常 */ }
    navigate('vouchers')
  }

  const entryColumns = [
    { key: 'account_code', title: '科目编码', width: 110 },
    { key: 'account_name', title: '科目名称' },
    { key: 'summary', title: '摘要' },
    { key: 'debit', title: '借方金额', width: 130, align: 'right', render: (entry) => (Math.abs(Number(entry.debit) || 0) < 0.005 ? <span className="erp-dim">—</span> : <span className="erp-num">{money(entry.debit)}</span>) },
    { key: 'credit', title: '贷方金额', width: 130, align: 'right', render: (entry) => (Math.abs(Number(entry.credit) || 0) < 0.005 ? <span className="erp-dim">—</span> : <span className="erp-num">{money(entry.credit)}</span>) },
  ]

  const profitColumns = [
    { key: 'account_code', title: '科目编码', width: 110 },
    { key: 'account_name', title: '科目名称' },
    { key: 'category', title: '类别', width: 72, render: (item) => <Badge tone={item.category === '收入' ? 'accent' : 'neutral'}>{item.category}</Badge> },
    { key: 'amount', title: '本期净发生额', width: 150, align: 'right', render: (item) => <span className="erp-num">{money(item.amount, { sign: true })}</span> },
  ]

  const header = (
    <PageHeader
      title="期末结转"
      subtitle="预览结转损益分录与结账检查项，执行后生成转账凭证，再进入期末结账。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新预览</Button>
          <Button icon="lock" onClick={() => navigate('period-close')}>期末结账</Button>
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
            <Select value={period} onChange={(event) => { setPeriod(event.target.value); setResult(null); setActionError('') }} options={periods} size="sm" />
            {row ? <Badge tone={closed ? 'neutral' : 'success'} dot>{closed ? '已结账' : '进行中'}</Badge> : null}
            <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">{query.loading ? '正在刷新…' : periodLabel(period)}</span>}
      />
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {actionError ? (
        <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
          <Icon name="alert-circle" size={14} />
          <span>{actionError}</span>
        </div>
      ) : null}
      {result ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 10, alignItems: 'center' }}>
          <Icon name="check-circle" size={14} />
          <span style={{ flex: 1 }}>
            已生成结转凭证 <b>{result.voucher.number}</b>，本期利润 {money(result.profit)}（收入 {money(result.income)}，费用 {money(result.expense)}）
            {result.regenerated ? '，原结转凭证已重建。' : '。'}
          </span>
          <Button size="sm" variant="outline" icon="external-link" onClick={() => openVoucher(result.voucher.number)}>查看凭证</Button>
        </div>
      ) : null}
      {!data && !query.error ? <LoadingBlock label="正在计算结转损益…" rows={8} /> : null}
      {data ? (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
            <Kpi label="本期营业收入" value={money(data.income)} icon="trending-up" foot={<span>损益类科目贷方净额</span>} />
            <Kpi label="本期成本费用" value={money(data.expense)} icon="trending-down" foot={<span>损益类科目借方净额</span>} />
            <Kpi label="预计结转利润" value={money(data.profit)} tone={data.profit >= 0 ? 'accent' : 'warn'} icon="calculator" foot={<span>转入本年利润（4103）</span>} />
            <Kpi label="结账检查" value={passCount + ' / ' + checks.length} tone={passCount === checks.length ? 'accent' : 'warn'} icon="check-circle" foot={<span>{data.canClose ? '满足结账条件' : (data.previousClosed === false ? '上一期间尚未结账' : '尚有检查项未通过')}</span>} />
          </div>

          {data.closingVoucher ? (
            <div className="erp-warning-box is-info" style={{ marginBottom: 12, alignItems: 'center' }}>
              <Icon name="receipt" size={14} />
              <span style={{ flex: 1 }}>
                本期已生成结转凭证 <b>{data.closingVoucher.number}</b>（{data.closingVoucher.status === 'posted' ? '已过账' : '未过账'}），记录利润 {money(data.closingVoucher.profit)}，本期重算利润 {money(data.profit)}。
              </span>
              <Button size="sm" variant="outline" icon="external-link" onClick={() => openVoucher(data.closingVoucher.number)}>查看凭证</Button>
            </div>
          ) : null}

          <div className="erp-split-2" style={{ marginBottom: 12 }}>
            <Section title="结账检查项" icon="check-circle" extra={<Badge tone={data.canClose ? 'success' : 'amber'}>{data.canClose ? '可以结账' : (data.previousClosed === false ? '上一期未结账' : '待处理')}</Badge>}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {checks.map((check) => (
                  <div className="erp-list-row" key={check.key}>
                    <Icon name={check.ok ? 'check-circle' : 'x-circle'} size={15} />
                    <div className="erp-list-main">
                      <b>{check.label}</b>
                      <span>{check.detail}</span>
                    </div>
                    <Badge tone={check.ok ? 'success' : 'amber'}>{check.ok ? '通过' : '未通过'}</Badge>
                  </div>
                ))}
              </div>
              {closed ? (
                <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                  <Icon name="lock" size={14} />
                  <span>本期已结账，不能再次执行结转或结账；如需调整请先在期末结账页反结账。</span>
                </div>
              ) : canWrite && entries.length ? (
                <div className="erp-row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
                  <Button
                    icon="rotate-ccw"
                    variant="primary"
                    onClick={execute}
                    busy={busy}
                  >
                    {data.closingVoucher ? '重新生成结转凭证' : '执行结转损益'}
                  </Button>
                </div>
              ) : !canWrite ? (
                <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
                  <Icon name="lock" size={14} />
                  <span>当前账号无记账权限，结转执行操作已隐藏。</span>
                </div>
              ) : null}
              {!entries.length ? (
                <div className="erp-small erp-muted" style={{ marginTop: 8 }}>本期损益类科目没有已过账发生额，无法生成结转凭证。</div>
              ) : null}
            </Section>

            <Section title="本期损益明细" icon="scale" extra={<span className="erp-small erp-muted">{profitRows.length} 个科目</span>}>
              <DataTable
                dense
                columns={profitColumns}
                rows={profitRows}
                rowKey="account_code"
                emptyTitle="本期没有损益发生额"
                emptyDescription="已过账凭证中没有收入或费用类科目发生额。"
              />
              <div className="erp-table-foot" style={{ marginTop: 0 }}>
                <div className="erp-table-summary">
                  <span>收入：<b>{money(data.income)}</b></span>
                  <span>费用：<b>{money(data.expense)}</b></span>
                  <span>利润：<b>{money(data.profit)}</b></span>
                </div>
              </div>
            </Section>
          </div>

          <Section title="结转账面" icon="receipt" extra={<span className="erp-small erp-muted">生成后为转账凭证</span>}>
            <DataTable
              dense
              columns={entryColumns}
              rows={entries}
              rowKey={(entry, index) => entry.account_code + '-' + index}
              emptyTitle="没有需要结转的分录"
              emptyDescription="本期损益类科目发生额为零，结转损益不会生成凭证。"
              summary={[
                { label: '借方合计', value: money(entryTotals.debit) },
                { label: '贷方合计', value: money(entryTotals.credit) },
                { label: '差额', value: money(round2(entryTotals.debit - entryTotals.credit)) },
              ]}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              结转顺序：收入类科目借方转出，费用类科目贷方转出，收支差额转入 4103 本年利润。
            </div>
          </Section>
        </>
      ) : null}
    </div>
  )
}
