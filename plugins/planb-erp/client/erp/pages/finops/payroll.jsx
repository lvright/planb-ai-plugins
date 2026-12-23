/**
 * 工资核算：按期间查看工资明细、重算工资与计提过账。
 *
 * 工资口径由宿主按在职员工固定公式计算（基本工资 + 12% 奖金 + 800 津贴、
 * 社保 10.5%、公积金 7%、简化累进个税）；过账会生成计提、代扣、单位社保
 * 与发放凭证，已结账或已过账期间不能再重算。重算与计提过账按期间结账、权限与
 * 工资期间状态直接隐藏，只保留查看与导出。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Section,
  Select, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { money } from '../../format.js'
import {
  ClosedPeriodNotice, isPeriodClosed, printReport, ReportPaper, ReportSignature, todayText, yearOptionsOf,
} from '../reports/report-common.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const COST_ACCOUNT_LABELS = {
  '5001': '5001 生产成本',
  '660101': '660101 销售费用-工资',
  '660201': '660201 管理费用-工资',
  '660401': '660401 研发费用-人员人工',
}

function payrollStatusLabel(status) {
  if (status === 'posted') return '已过账'
  if (status === 'calculated') return '已计算'
  return '草稿'
}

function payrollStatusTone(status) {
  if (status === 'posted') return 'success'
  if (status === 'calculated') return 'accent'
  return 'neutral'
}

export default function PayrollPage() {
  const { bootstrap, currentPeriod, toast, confirm } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.business })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const company = (bootstrap && bootstrap.company) || {}
  const [year, setYear] = useState(() => Number(String(currentPeriod || '').slice(0, 4)) || new Date().getFullYear())
  const [selectedPeriod, setSelectedPeriod] = useState(currentPeriod || '')
  const [busy, setBusy] = useState('')

  const years = useMemo(() => yearOptionsOf(bootstrap, year), [bootstrap, year])
  const periodsQuery = useQuery('/payroll/periods', { year })
  const detailQuery = useQuery('/payroll/periods/' + selectedPeriod, {}, { enabled: Boolean(selectedPeriod) })

  const periodRows = (periodsQuery.data && Array.isArray(periodsQuery.data.rows)) ? periodsQuery.data.rows : []

  useEffect(() => {
    if (!periodRows.length) return
    if (!periodRows.some((row) => row.period === selectedPeriod)) {
      setSelectedPeriod(periodRows[0].period)
    }
  }, [periodsQuery.data, selectedPeriod, periodRows])

  const detail = detailQuery.data || {}
  const detailRows = Array.isArray(detail.rows) ? detail.rows : []
  const summary = detail.summary || {}
  const periodRow = detail.row || periodRows.find((row) => row.period === selectedPeriod) || null
  const closed = isPeriodClosed(bootstrap, selectedPeriod)
  const posted = Boolean(periodRow && periodRow.status === 'posted')
  const noDataError = detailQuery.error && String(detailQuery.error.message || '').includes('还没有工资数据')
  // 重算要求期间未结账、未过账且有写权限；计提过账还要求已有工资明细且应发合计大于 0
  const totalGross = Number(summary.total_gross) || 0
  const canRecalc = canWrite && !closed && !posted
  const canPost = canWrite && !closed && !posted && detailRows.length > 0 && totalGross > 0.004

  const recalculate = async () => {
    if (!canRecalc) return
    const ok = await confirm({
      title: '重算 ' + selectedPeriod + ' 工资',
      description: '将按在职员工重新计算工资明细（基本工资 + 12% 奖金 + 800 津贴，个人社保 10.5%、公积金 7%、简化累进个税），覆盖当前草稿数据。已过账的工资不能重算。',
      confirmText: '重算工资',
    })
    if (!ok) return
    setBusy('calculate')
    try {
      await api.post('/payroll/periods/' + selectedPeriod + '/calculate', {})
      toast(selectedPeriod + ' 工资已重新计算', 'success')
      periodsQuery.reload()
      detailQuery.reload()
    } catch (error) {
      toast(error.message || '重算失败', 'danger')
    } finally {
      setBusy('')
    }
  }

  const post = async () => {
    if (!canPost) return
    const ok = await confirm({
      title: '过账 ' + selectedPeriod + ' 工资',
      description: '将生成 4 张凭证：计提职工薪酬、代扣个人款项、计提单位社保、发放工资，并把工资期间标记为已过账。过账后不能重算，如需修改请先反过账。',
      confirmText: '确认过账',
    })
    if (!ok) return
    setBusy('post')
    try {
      const result = await api.post('/payroll/periods/' + selectedPeriod + '/post', {})
      const count = result && Array.isArray(result.voucherIds) ? result.voucherIds.length : 0
      toast('工资已过账，生成 ' + count + ' 张凭证', 'success')
      periodsQuery.reload()
      detailQuery.reload()
    } catch (error) {
      toast(error.message || '过账失败', 'danger')
    } finally {
      setBusy('')
    }
  }

  const header = (
    <PageHeader
      title="工资核算"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + (selectedPeriod || '未选择期间') + ' · 应发、代扣、实发与计提过账'}
      actions={(
        <>
          <FinanceReportActions title="工资表" period={selectedPeriod} orientation="landscape" disabled={!detailRows.length} filename={'工资表-' + selectedPeriod} />
          <Button icon="refresh" onClick={() => { periodsQuery.reload(); detailQuery.reload() }}>刷新</Button>
          {canRecalc ? <Button icon="calculator" onClick={recalculate} busy={busy === 'calculate'}>重算工资</Button> : null}
          {canPost ? <Button icon="check-circle" variant="primary" onClick={post} busy={busy === 'post'}>计提过账</Button> : null}
        </>
      )}
    />
  )

  const detailColumns = [
    { key: 'employee_code', title: '工号', width: 76 },
    { key: 'name', title: '姓名', width: 82 },
    { key: 'department_name', title: '部门', width: 90, render: (row) => row.department_name || '—' },
    { key: 'position', title: '岗位', width: 100, render: (row) => row.position || '—' },
    { key: 'base_salary', title: '基本工资', align: 'right', width: 112, render: (row) => money(row.base_salary) },
    { key: 'bonus', title: '奖金', align: 'right', width: 104, render: (row) => money(row.bonus) },
    { key: 'allowance', title: '津贴', align: 'right', width: 96, render: (row) => money(row.allowance) },
    { key: 'gross', title: '应发工资', align: 'right', width: 116, render: (row) => money(row.gross) },
    { key: 'social_insurance', title: '个人社保', align: 'right', width: 104, render: (row) => money(row.social_insurance) },
    { key: 'housing_fund', title: '公积金', align: 'right', width: 100, render: (row) => money(row.housing_fund) },
    { key: 'tax', title: '个人所得税', align: 'right', width: 106, render: (row) => money(row.tax) },
    { key: 'net_pay', title: '实发工资', align: 'right', width: 116, render: (row) => money(row.net_pay) },
    { key: 'account_code', title: '成本科目', width: 150, render: (row) => COST_ACCOUNT_LABELS[row.account_code] || row.account_code || '—' },
  ]

  const periodRail = (
    <div className="erp-no-print">
      <Section title="工资期间" icon="calendar" extra={<span className="erp-muted">{year} 年度</span>} flush>
        {periodsQuery.error ? (
          <div style={{ padding: 12 }}><ErrorBlock error={periodsQuery.error} onRetry={() => periodsQuery.reload()} /></div>
        ) : periodsQuery.loading && !periodsQuery.data ? (
          <div style={{ padding: 12 }}><LoadingBlock rows={5} label="读取工资期间…" /></div>
        ) : periodRows.length ? (
          <div style={{ padding: '4px 8px 8px' }}>
            {periodRows.map((row) => {
              const active = row.period === selectedPeriod
              return (
                <button
                  key={row.period}
                  type="button"
                  onClick={() => setSelectedPeriod(row.period)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 9px',
                    border: 0, borderRadius: 7, cursor: 'pointer', textAlign: 'left',
                    background: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent-strong)' : 'var(--ink-2)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 12, fontWeight: 500 }}>{row.period}</b>
                    <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                      {row.employee_count} 人 · 实发 {money(row.total_net)}
                    </span>
                  </div>
                  <Badge tone={payrollStatusTone(row.status)}>{payrollStatusLabel(row.status)}</Badge>
                </button>
              )
            })}
          </div>
        ) : (
          <div style={{ padding: 12 }}>
            <EmptyState
              title="该年度还没有工资数据"
              description="选择当前年度后可重算工资；计算会读取在职员工并按固定口径生成明细。"
              action={canRecalc ? <Button size="sm" variant="primary" icon="calculator" onClick={recalculate}>重算当前年度工资</Button> : undefined}
            />
          </div>
        )}
      </Section>
      <div style={{ height: 12 }} />
      <Section title="口径说明" icon="info">
        <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.8 }}>
          <div>应发 = 基本工资 + 12% 奖金 + 800 津贴。</div>
          <div>个人社保按应发 10.5%，公积金 7%，个税按简化累进公式估算。</div>
          <div>生产部门工资计入 5001 生产成本，其余按部门进入销售、管理、研发费用。</div>
          <div>单位社保按应发 16% 计提，并按生产工资占比分摊。</div>
        </div>
      </Section>
    </div>
  )

  const ring = (
    <div>
      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">年度</span>
            <Select value={String(year)} onChange={(event) => setYear(Number(event.target.value))}
              options={years.map((item) => ({ value: String(item), label: item + ' 年' }))} size="sm" />
            <span className="erp-toolbar-label">期间</span>
            <Select
              value={selectedPeriod}
              onChange={(event) => setSelectedPeriod(event.target.value)}
              options={periodRows.map((row) => ({ value: row.period, label: row.period + (row.status === 'posted' ? '（已过账）' : '') }))}
              size="sm"
            />
            <Button size="sm" icon="refresh" onClick={() => { periodsQuery.reload(); detailQuery.reload() }}>刷新</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            状态 <Badge tone={payrollStatusTone(periodRow ? periodRow.status : 'draft')}>{payrollStatusLabel(periodRow ? periodRow.status : 'draft')}</Badge>
            {detailRows.length ? <span style={{ marginLeft: 8 }}>{detailRows.length} 人</span> : null}
          </span>
        )}
      />
      <ClosedPeriodNotice period={selectedPeriod} closed={closed} />
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginTop: 8 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，重算工资与计提过账操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}
    </div>
  )

  if (periodsQuery.error && !periodsQuery.data) {
    return <div>{header}{ring}<ErrorBlock error={periodsQuery.error} onRetry={() => periodsQuery.reload()} /></div>
  }

  return (
    <div>
      {header}
      {ring}
      <div className="erp-split-2">
        <div>
          {detailQuery.error && !noDataError && !detailQuery.loading ? (
            <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} />
          ) : detailQuery.loading && !detailQuery.data ? (
            <Section><LoadingBlock label="正在加载工资明细…" rows={8} /></Section>
          ) : noDataError && !detailQuery.data ? (
            <Section>
              <EmptyState
                icon="users"
                title={selectedPeriod + ' 还没有工资数据'}
                description="点击「重算工资」按在职员工生成该期间工资明细，再执行计提过账。"
                action={canRecalc ? <Button size="sm" variant="primary" icon="calculator" onClick={recalculate}>重算工资</Button> : undefined}
              />
            </Section>
          ) : (
            <ReportPaper
              title="工资发放表"
              company={company.name || ''}
              meta={['工资期间：' + selectedPeriod, '在职人数：' + (summary.employee_count || detailRows.length), '制表日期：' + todayText()]}
            >
              <div className="erp-kpi-grid" style={{ marginBottom: 14 }}>
                <div className="erp-kpi is-accent">
                  <div className="erp-kpi-label">应发工资合计</div>
                  <div className="erp-kpi-value">{money(summary.total_gross)}</div>
                </div>
                <div className="erp-kpi">
                  <div className="erp-kpi-label">个人代扣合计</div>
                  <div className="erp-kpi-value">{money(summary.total_deduction)}</div>
                  <div className="erp-kpi-foot"><span>社保 {money(summary.social_insurance)} · 公积金 {money(summary.housing_fund)} · 个税 {money(summary.tax)}</span></div>
                </div>
                <div className="erp-kpi">
                  <div className="erp-kpi-label">实发工资合计</div>
                  <div className="erp-kpi-value">{money(summary.total_net)}</div>
                </div>
                <div className="erp-kpi">
                  <div className="erp-kpi-label">单位承担社保</div>
                  <div className="erp-kpi-value">{money(summary.employer_social)}</div>
                  <div className="erp-kpi-foot"><span>按应发 16% 计提</span></div>
                </div>
              </div>

              <DataTable
                dense
                columns={detailColumns}
                rows={detailRows}
                rowKey="id"
                loading={detailQuery.loading}
                maxHeight={480}
                summary={[
                  { label: '应发', value: money(summary.total_gross) },
                  { label: '代扣', value: money(summary.total_deduction) },
                  { label: '实发', value: money(summary.total_net) },
                ]}
                emptyTitle="该期间没有工资明细"
                emptyDescription="重算工资后会按在职员工生成明细。"
                emptyAction={canRecalc ? <Button size="sm" variant="primary" icon="calculator" onClick={recalculate}>重算工资</Button> : undefined}
              />
              <ReportSignature items={['制表：财务部', '复核：', '打印：' + todayText()]} />
            </ReportPaper>
          )}
        </div>
        {periodRail}
      </div>
    </div>
  )
}
