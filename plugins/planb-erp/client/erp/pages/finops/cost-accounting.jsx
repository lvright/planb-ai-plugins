/**
 * 成本核算：材料、人工与制造费用归集，完工成本与在产品计算。
 *
 * 归集数都来自宿主对已过账凭证与工资表的汇总；成本计算是显式的写操作，
 * 会把结果 upsert 到 cost_allocations，已结账期间禁止重算。成本计算按钮按期间结账、
 * 权限与成本状态直接隐藏，只保留查看与跳转。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Progress, Section,
  Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { Donut } from '../../charts.jsx'
import { money, qty } from '../../format.js'
import {
  ClosedPeriodNotice, isPeriodClosed, periodOptionsOf,
} from '../reports/report-common.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

function costStatusOf(status) {
  if (status === 'calculated') return { label: '已计算', tone: 'success' }
  if (status === 'posted') return { label: '已结转', tone: 'accent' }
  return { label: '未计算', tone: 'neutral' }
}

function completionRate(row) {
  const planned = Number(row.qty) || 0
  const completed = Number(row.completed_qty) || 0
  return planned > 0 ? Math.min(100, completed / planned * 100) : 0
}

export default function CostAccountingPage() {
  const { bootstrap, currentPeriod, toast, confirm, navigate } = useErp()
  const { allow, canPermission } = useActionGate({
    permission: ACTION_PERMISSIONS.business,
    closedOf: () => closed,
  })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const company = (bootstrap && bootstrap.company) || {}
  const [period, setPeriod] = useState(currentPeriod || '')
  const [busy, setBusy] = useState(false)

  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')
  const closed = isPeriodClosed(bootstrap, targetPeriod)

  const summaryQuery = useQuery('/cost/summary', { period: targetPeriod })
  const collectionQuery = useQuery('/cost/collection', { period: targetPeriod })

  const summary = summaryQuery.data || {}
  const collectionRows = (collectionQuery.data && Array.isArray(collectionQuery.data.rows)) ? collectionQuery.data.rows : []
  const collectionTotal = collectionQuery.data ? Number(collectionQuery.data.total) || 0 : 0
  const workOrders = Array.isArray(summary.work_orders) ? summary.work_orders : []
  const statusInfo = costStatusOf(summary.status)
  // 已结转（posted）后不能再重算；已结账与无权限由 allow 一并拦截
  const canCalculate = allow({ when: () => summary.status !== 'posted' }, {})
  const totalCost = Number(summary.total_cost) || 0
  const structure = [
    { label: '材料成本', value: Number(summary.material_cost) || 0, color: 'var(--accent)' },
    { label: '人工成本', value: Number(summary.labor_cost) || 0, color: 'var(--amber)' },
    { label: '制造费用', value: Number(summary.overhead_cost) || 0, color: 'var(--success)' },
  ]

  const calculate = async () => {
    if (!canCalculate) return
    const ok = await confirm({
      title: '计算 ' + targetPeriod + ' 成本',
      description: '将按本期已过账凭证与工资表重新归集材料、人工与制造费用，并覆盖保存该期间的成本计算结果。已结账期间不能计算。',
      confirmText: '开始计算',
    })
    if (!ok) return
    setBusy(true)
    try {
      await api.post('/cost/calculate', { period: targetPeriod })
      toast(targetPeriod + ' 成本已计算', 'success')
      summaryQuery.reload()
      collectionQuery.reload()
    } catch (error) {
      toast(error.message || '成本计算失败', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const header = (
    <PageHeader
      title="成本核算"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 移动加权平均口径的生产成本归集'}
      actions={(
        <>
          <Button icon="refresh" onClick={() => { summaryQuery.reload(); collectionQuery.reload() }}>刷新</Button>
          {canCalculate ? <Button icon="calculator" variant="primary" onClick={calculate} busy={busy}>计算成本</Button> : null}
        </>
      )}
    />
  )

  if (summaryQuery.error) {
    return <div>{header}<ErrorBlock error={summaryQuery.error} onRetry={() => summaryQuery.reload()} /></div>
  }
  if (summaryQuery.loading && !summaryQuery.data) {
    return <div>{header}<LoadingBlock label="正在归集成本数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => { summaryQuery.reload(); collectionQuery.reload() }}>刷新</Button>
            <Button size="sm" icon="file-text" onClick={() => navigate('cost-report')}>成本报表</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">成本状态 <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge></span>}
      />

      <ClosedPeriodNotice period={targetPeriod} closed={closed} />
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginTop: 8 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，成本计算操作已隐藏，仅可查看。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">本期总成本</div>
          <div className="erp-kpi-value">{money(totalCost)}</div>
          <div className="erp-kpi-foot"><span>材料 + 人工 + 制造费用</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">材料成本</div>
          <div className="erp-kpi-value">{money(summary.material_cost)}</div>
          <div className="erp-kpi-foot"><span>按移动加权平均出库</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">人工成本</div>
          <div className="erp-kpi-value">{money(summary.labor_cost)}</div>
          <div className="erp-kpi-foot"><span>生产工资 + 单位社保分摊</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">制造费用</div>
          <div className="erp-kpi-value">{money(summary.overhead_cost)}</div>
          <div className="erp-kpi-foot"><span>5101 制造费用结转到 5001</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">完工成本</div>
          <div className="erp-kpi-value">{money(summary.finished_cost)}</div>
          <div className="erp-kpi-foot"><span>本期 5001 贷方结转数</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">期末在产品</div>
          <div className="erp-kpi-value">{money(summary.wip)}</div>
          <div className="erp-kpi-foot"><span>总成本减完工成本</span></div>
        </div>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="成本构成" icon="chart-pie" extra={<span className="erp-muted">{targetPeriod}</span>}>
          {totalCost > 0 ? (
            <Donut
              data={structure}
              size={156}
              centerValue={totalCost > 0 ? (totalCost / 10000).toFixed(2) + ' 万' : '0.00 万'}
              centerLabel="本期总成本"
            />
          ) : (
            <div className="erp-empty" style={{ padding: '26px 12px' }}>
              <b>本期成本为 0</b>
              <p style={{ margin: '4px 0 0', fontSize: 12 }}>本期还没有归集到生产成本，先确认生产领料、工资与制造费用凭证已过账，再点击「计算成本」。</p>
            </div>
          )}
        </Section>
        <Section title="核算口径" icon="info">
          <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.8 }}>
            <div>材料成本：本期 5001 借方发生额扣除人工与制造费用后，由存货按移动加权平均成本出库形成。</div>
            <div>人工成本：工资表中生产成本科目（5001）的应发工资，加按 16% 计提的单位社保分摊。</div>
            <div>制造费用：本期 5101 结转到 5001 的金额。</div>
            <div>完工成本：本期 5001 贷方发生额；总成本与完工成本的差额为期末在产品。</div>
          </div>
          {totalCost <= 0 ? (
            <div className="erp-warning-box is-warn" style={{ marginTop: 12 }}>
              <Icon name="alert-triangle" size={14} />
              <span>当前期间尚未计算或没有生产领料凭证，成本数据可能为 0。</span>
            </div>
          ) : null}
        </Section>
      </div>

      <Section
        title="成本归集来源"
        icon="receipt"
        extra={<span className="erp-muted">本期 5001 生产成本已过账分录 · 合计 {money(collectionTotal)}</span>}
        flush
      >
        {collectionQuery.error ? (
          <div style={{ padding: 12 }}><ErrorBlock error={collectionQuery.error} onRetry={() => collectionQuery.reload()} /></div>
        ) : (
          <DataTable
            dense
            rows={collectionRows}
            rowKey={(row) => row.voucher_id + '-' + row.number}
            loading={collectionQuery.loading}
            columns={[
              { key: 'number', title: '凭证字号', width: 110 },
              { key: 'date', title: '日期', width: 104 },
              { key: 'source', title: '摘要' },
              { key: 'account_code', title: '科目', width: 150, render: (row) => row.account_code + ' ' + (row.account_name || '') },
              { key: 'amount', title: '金额', align: 'right', width: 130, render: (row) => money(row.amount) },
            ]}
            emptyTitle="本期没有生产成本归集凭证"
            emptyDescription="生产领料、工资计提与制造费用结转过账后，这里会列出来源凭证。"
            emptyAction={<Button size="sm" onClick={() => navigate('vouchers')}>去凭证查询</Button>}
          />
        )}
      </Section>

      <div style={{ height: 12 }} />

      <Section
        title="生产工单"
        icon="factory"
        extra={<span className="erp-muted">本期 {workOrders.length} 张工单 · 完工数量按工单统计</span>}
        flush
      >
        <DataTable
          dense
          rows={workOrders}
          rowKey="id"
          columns={[
            { key: 'number', title: '工单号', width: 128 },
            { key: 'material_code', title: '产品编码', width: 130 },
            { key: 'material_name', title: '产品名称' },
            { key: 'qty', title: '计划数量', align: 'right', width: 96, render: (row) => qty(row.qty) },
            { key: 'completed_qty', title: '完工数量', align: 'right', width: 96, render: (row) => qty(row.completed_qty) },
            {
              key: 'rate', title: '完工率', align: 'right', width: 120,
              render: (row) => (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                  <span style={{ width: 46, display: 'inline-block' }}><Progress value={completionRate(row)} tone={completionRate(row) >= 100 ? 'success' : 'accent'} /></span>
                  <span className="erp-num">{completionRate(row).toFixed(1)}%</span>
                </span>
              ),
            },
            { key: 'workshop', title: '车间', width: 140 },
            { key: 'status', title: '状态', width: 88, render: (row) => <StatusBadge status={row.status} /> },
          ]}
          emptyTitle="本期没有生产工单"
          emptyDescription="生产订单页下达工单后，成本核算会按工单跟踪完工进度。"
          emptyAction={<Button size="sm" onClick={() => navigate('work-orders')}>查看生产订单</Button>}
        />
      </Section>
    </div>
  )
}
