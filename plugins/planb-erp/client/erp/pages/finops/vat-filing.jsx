/**
 * 增值税申报：按期间测算销项、进项与应纳增值税，生成申报记录并缴纳税款。
 *
 * 申报表数据来自 /tax/vat-summary，申报记录与缴款走 /tax/filings；
 * 缴款会生成银行付款凭证。生成申报与缴款按权限、期间结账与申报状态/税额直接隐藏。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, RowActions, Section,
  Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { Icon } from '../../icons.jsx'
import { money } from '../../format.js'
import {
  ClosedPeriodNotice, isPeriodClosed, periodOptionsOf, printReport, ReportPaper, ReportSignature, todayText,
} from '../reports/report-common.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const TAX_TYPE_LABELS = {
  vat: '增值税',
  surtax: '附加税费',
  city_tax: '城市维护建设税',
  education_surtax: '教育费附加',
  local_education_surtax: '地方教育附加',
  income_tax: '企业所得税',
}

function taxTypeLabel(type) {
  return TAX_TYPE_LABELS[type] || type || '—'
}

function filingStatusLabel(status) {
  if (status === 'paid') return '已缴纳'
  if (status === 'filed') return '已申报'
  return '已生成草稿'
}

function statusTone(status) {
  if (status === 'paid') return 'success'
  if (status === 'filed') return 'accent'
  return 'neutral'
}

export default function VatFilingPage() {
  const { bootstrap, currentPeriod, toast, confirm, navigate } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.business })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const [busy, setBusy] = useState('')

  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')
  const year = Number(String(targetPeriod).slice(0, 4)) || new Date().getFullYear()
  const closed = isPeriodClosed(bootstrap, targetPeriod)

  const vatQuery = useQuery('/tax/vat-summary', { period: targetPeriod })
  const filingsQuery = useQuery('/tax/filings', { year })

  const vat = vatQuery.data || {}
  const filings = (filingsQuery.data && Array.isArray(filingsQuery.data.rows)) ? filingsQuery.data.rows : []
  const currentFilings = filings.filter((row) => row.period === targetPeriod)
  const vatFiling = currentFilings.find((row) => row.tax_type === 'vat') || null
  const surtaxFiling = currentFilings.find((row) => row.tax_type === 'surtax') || null
  const payable = Number(vat.vat_payable) || 0
  const surtax = Number(vat.surtax) || 0
  const totalPayable = payable + surtax
  const vatPaid = Boolean(vatFiling && vatFiling.status === 'paid')
  const surtaxPaid = Boolean(surtaxFiling && surtaxFiling.status === 'paid')
  const canGenerateVat = canWrite && !closed && !vatPaid
  const canGenerateSurtax = canWrite && !closed && !surtaxPaid && surtax > 0
  // 行缴款按行期间结账状态、申报状态、税额与权限判断；不满足直接不渲染缴款动作
  const canPayRow = (row) => canWrite && row.status !== 'paid' && Number(row.tax_amount) > 0 && !isPeriodClosed(bootstrap, row.period)

  const reloadAll = () => {
    vatQuery.reload()
    filingsQuery.reload()
  }

  const generate = async (taxType) => {
    const isVat = taxType === 'vat'
    const taxAmount = isVat ? payable : surtax
    const taxable = isVat ? (Number(vat.output_amount) || 0) : payable
    const ok = await confirm({
      title: '生成' + (isVat ? '增值税' : '附加税费') + '申报',
      description: '将按 ' + targetPeriod + ' 的测算结果生成或更新申报记录：' +
        (isVat ? '计税金额 ' + money(taxable) + '，应纳税额 ' + money(taxAmount) : '计税依据 ' + money(taxable) + '，附加税费 ' + money(taxAmount)) +
        '。生成后可在此页面缴款。',
      confirmText: '生成申报',
    })
    if (!ok) return
    setBusy(taxType)
    try {
      await api.post('/tax/filings', {
        period: targetPeriod,
        tax_type: taxType,
        taxable,
        tax_amount: taxAmount,
        status: 'filed',
        remark: targetPeriod + ' ' + (isVat ? '增值税' : '附加税费') + '申报',
      })
      toast((isVat ? '增值税' : '附加税费') + '申报已生成', 'success')
      filingsQuery.reload()
    } catch (error) {
      toast(error.message || '生成申报失败', 'danger')
    } finally {
      setBusy('')
    }
  }

  const pay = async (row) => {
    const ok = await confirm({
      title: '缴纳' + taxTypeLabel(row.tax_type),
      description: '将缴纳 ' + row.period + ' ' + taxTypeLabel(row.tax_type) + ' ' + money(row.tax_amount) +
        '，系统按申报税种生成银行付款凭证。已结账期间不能缴款。',
      confirmText: '确认缴款',
    })
    if (!ok) return
    setBusy('pay-' + row.id)
    try {
      const result = await api.post('/tax/filings/' + row.id + '/pay', {})
      const voucher = result && result.voucher ? result.voucher : null
      toast('已缴款' + (voucher ? '，凭证 ' + voucher.number : ''), 'success')
      filingsQuery.reload()
    } catch (error) {
      toast(error.message || '缴款失败', 'danger')
    } finally {
      setBusy('')
    }
  }

  // 批量缴款逐条调用现有缴款接口：每笔都会生成一张银行付款凭证，失败条目汇总提示。
  const payBatch = async (rowsToRun) => {
    if (!rowsToRun.length) return
    const total = rowsToRun.reduce((sum, row) => sum + (Number(row.tax_amount) || 0), 0)
    const ok = await confirm({
      title: '批量缴纳税款',
      description: '将缴纳选中的 ' + rowsToRun.length + ' 条申报，合计 ' + money(total) + '；每条申报会生成一张银行付款凭证，已结账期间不能缴款。',
      confirmText: '批量缴款',
    })
    if (!ok) return
    setBusy('batch-pay')
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/tax/filings/' + row.id + '/pay', {})
        success += 1
      } catch (error) {
        failures.push(row.period + ' ' + taxTypeLabel(row.tax_type) + '：' + (error.message || '缴款失败'))
      }
    }
    setBusy('')
    toast(success ? '批量缴款完成 ' + success + ' 条' : '批量缴款失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    filingsQuery.reload()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const payableRows = list.filter((row) => canPayRow(row))
    if (!payableRows.length) return []
    return [{
      key: 'pay',
      label: '批量缴款 (' + payableRows.length + ')',
      disabled: Boolean(busy),
      onClick: async () => { await payBatch(payableRows); helpers.clear() },
    }]
  }

  const header = (
    <PageHeader
      title="增值税申报"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 增值税与附加税费测算及申报'}
      actions={(
        <>
          <FinanceReportActions title="增值税纳税申报表" period={period} orientation="landscape" disabled={!vatQuery.data} filename={'增值税申报表-' + period} />
          <Button icon="file-text" onClick={() => navigate('tax-invoices')}>发票管理</Button>
          <Button icon="refresh" onClick={reloadAll}>刷新</Button>
        </>
      )}
    />
  )

  if (vatQuery.error) {
    return <div>{header}<ErrorBlock error={vatQuery.error} onRetry={() => vatQuery.reload()} /></div>
  }
  if (vatQuery.loading && !vatQuery.data) {
    return <div>{header}<LoadingBlock label="正在测算增值税…" rows={6} /></div>
  }

  const filingRows = filings.slice().sort((a, b) => String(b.period).localeCompare(String(a.period)))

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">申报期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <Button size="sm" icon="refresh" onClick={reloadAll}>刷新</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            纳税人：{company.invoice_title || company.name || '—'} · 税号：{company.tax_no || '—'}
          </span>
        )}
      />

      <ClosedPeriodNotice period={targetPeriod} closed={closed} />
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，生成申报与缴款操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi">
          <div className="erp-kpi-label">销项税额</div>
          <div className="erp-kpi-value">{money(vat.output_tax)}</div>
          <div className="erp-kpi-foot"><span>销售额 {money(vat.output_amount)}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">进项税额</div>
          <div className="erp-kpi-value">{money(vat.input_tax)}</div>
          <div className="erp-kpi-foot"><span>进项金额 {money(vat.input_amount)}</span></div>
        </div>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">应纳增值税</div>
          <div className="erp-kpi-value">{money(payable)}</div>
          <div className="erp-kpi-foot"><span>{payable > 0 ? '销项减进项，需申报缴纳' : '进项大于销项，形成留抵税额'}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">附加税费合计</div>
          <div className="erp-kpi-value">{money(surtax)}</div>
          <div className="erp-kpi-foot"><span>城建 {money(vat.city_tax)} · 教育 {money(vat.education_surtax)} · 地方教育 {money(vat.local_education_surtax)}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">本期应缴合计</div>
          <div className="erp-kpi-value">{money(totalPayable)}</div>
          <div className="erp-kpi-foot"><span>增值税 + 附加税费</span></div>
        </div>
      </div>

      <ReportPaper
        title="增值税及附加税费申报表（简版）"
        company={company.invoice_title || company.name || ''}
        meta={['税款所属期间：' + targetPeriod, '纳税人识别号：' + (company.tax_no || '—'), '制表日期：' + todayText()]}
      >
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>序号</th>
              <th>项目</th>
              <th style={{ width: 130 }}>计税依据 / 税率</th>
              <th style={{ width: 150 }}>金额</th>
            </tr>
          </thead>
          <tbody>
            <tr className="is-section"><td colSpan={4}>一、增值税</td></tr>
            <tr><td>1</td><td>按适用税率计税销售额</td><td>—</td><td className="is-num">{money(vat.output_amount)}</td></tr>
            <tr><td>2</td><td>销项税额</td><td>13%</td><td className="is-num">{money(vat.output_tax)}</td></tr>
            <tr><td>3</td><td>进项金额</td><td>—</td><td className="is-num">{money(vat.input_amount)}</td></tr>
            <tr><td>4</td><td>进项税额</td><td>13%</td><td className="is-num">{money(vat.input_tax)}</td></tr>
            <tr className="is-total"><td>5</td><td>应纳增值税额</td><td>—</td><td className="is-num">{money(payable)}</td></tr>
            <tr className="is-section"><td colSpan={4}>二、附加税费（按应纳增值税计征）</td></tr>
            <tr><td>6</td><td>城市维护建设税</td><td>7%</td><td className="is-num">{money(vat.city_tax)}</td></tr>
            <tr><td>7</td><td>教育费附加</td><td>3%</td><td className="is-num">{money(vat.education_surtax)}</td></tr>
            <tr><td>8</td><td>地方教育附加</td><td>2%</td><td className="is-num">{money(vat.local_education_surtax)}</td></tr>
            <tr className="is-total"><td>9</td><td>附加税费合计</td><td>—</td><td className="is-num">{money(surtax)}</td></tr>
            <tr className="is-total"><td>10</td><td>本期应缴税费合计</td><td>—</td><td className="is-num">{money(totalPayable)}</td></tr>
          </tbody>
        </table>

        <div className="erp-row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
          <span className="erp-small erp-muted">
            申报状态：增值税 {vatFiling ? filingStatusLabel(vatFiling.status) : '未生成'} · 附加税费 {surtaxFiling ? filingStatusLabel(surtaxFiling.status) : '未生成'}
          </span>
          {canGenerateVat ? <Button size="sm" variant="soft" icon="file-plus" onClick={() => generate('vat')} busy={busy === 'vat'}>生成增值税申报</Button> : null}
          {canGenerateSurtax ? <Button size="sm" variant="soft" icon="file-plus" onClick={() => generate('surtax')} busy={busy === 'surtax'}>生成附加税费申报</Button> : null}
        </div>

        <ReportSignature items={['制表：财务部', '复核：', '打印：' + todayText()]} />
      </ReportPaper>

      <div style={{ height: 12 }} />

      <Section
        title="申报记录"
        icon="history"
        extra={<span className="erp-muted">{year} 年度 · 共 {filings.length} 条</span>}
        flush
      >
        {filingsQuery.error ? (
          <div style={{ padding: 12 }}><ErrorBlock error={filingsQuery.error} onRetry={() => filingsQuery.reload()} /></div>
        ) : (
          <DataTable
            dense
            rows={filingRows}
            rowKey="id"
            loading={filingsQuery.loading}
            batchActions={batchActions}
            columns={[
              { key: 'period', title: '所属期间', width: 96 },
              { key: 'tax_type', title: '税种', width: 140, render: (row) => taxTypeLabel(row.tax_type) },
              { key: 'taxable', title: '计税金额', align: 'right', width: 130, render: (row) => money(row.taxable) },
              { key: 'tax_amount', title: '税额', align: 'right', width: 130, render: (row) => money(row.tax_amount) },
              { key: 'status', title: '状态', width: 90, render: (row) => <Badge tone={statusTone(row.status)}>{row.status === 'paid' ? '已缴纳' : row.status === 'filed' ? '已申报' : '草稿'}</Badge> },
              { key: 'filed_at', title: '申报日期', width: 104, render: (row) => row.filed_at || '—' },
              { key: 'paid_at', title: '缴纳日期', width: 104, render: (row) => row.paid_at || '—' },
              {
                key: 'actions', title: '操作', align: 'center', width: 48,
                render: (row) => {
                  if (!canPayRow(row)) return <RowActions items={[]} />
                  return (
                    <RowActions items={[{
                      key: 'pay',
                      icon: 'check',
                      label: '缴款',
                      disabled: busy === 'pay-' + row.id,
                      onClick: () => pay(row),
                    }]} />
                  )
                },
              },
            ]}
            emptyTitle="还没有申报记录"
            emptyDescription="先在上方生成增值税或附加税费申报，再在这里缴款。"
            emptyAction={canGenerateVat ? <Button size="sm" variant="primary" icon="file-plus" onClick={() => generate('vat')}>生成增值税申报</Button> : undefined}
          />
        )}
      </Section>

      {closed ? <ClosedPeriodNotice period={targetPeriod} closed>如需调整申报，请先在期末结账页反结账。</ClosedPeriodNotice> : null}
      {!closed && payable <= 0 ? (
        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <Icon name="info" size={14} />
          <span>本期应纳增值税为 0（进项税额大于销项税额），可以形成零税额增值税申报；附加税费无需申报缴纳。</span>
        </div>
      ) : null}
    </div>
  )
}
