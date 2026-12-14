/**
 * 综合报表：本期经营 KPI、收入利润趋势、待办提醒与各报表入口。
 *
 * 数据来自 /reports/overview（已过账凭证与业务事实表的聚合），入口卡片
 * 只做导航，不额外请求；页面同时给出资金与往来占用结构。
 */
import React from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, ErrorBlock, LoadingBlock, PageHeader, Section,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { Donut, LineChart } from '../../charts.jsx'
import { money, periodLabel, pctRaw, shortPeriod } from '../../format.js'
import { printReport } from '../reports/report-common.jsx'

const REPORT_LINKS = [
  { page: 'sales-analysis', label: '销售分析', desc: '客户、产品与业务员维度', icon: 'chart-line' },
  { page: 'purchase-analysis', label: '采购分析', desc: '供应商与物料采购结构', icon: 'truck' },
  { page: 'inventory-analysis', label: '库存分析', desc: '仓库、类别与呆滞物料', icon: 'box' },
  { page: 'production-analysis', label: '生产分析', desc: '工单完工率与车间产能', icon: 'factory' },
  { page: 'profit-analysis', label: '利润分析', desc: '收入成本费用与利润率', icon: 'trending-up' },
  { page: 'cash-analysis', label: '资金分析', desc: '流入流出与应收应付占用', icon: 'coins' },
  { page: 'operations-analysis', label: '运营分析', desc: '审批效率与发货物流执行', icon: 'activity' },
  { page: 'tax-report', label: '税务报表', desc: '按月销项、进项与应纳增值税', icon: 'percent' },
  { page: 'cost-report', label: '成本报表', desc: '成本构成与工单成本分摊', icon: 'calculator' },
  { page: 'budget-execution', label: '预算执行', desc: '预算与实际发生对比', icon: 'target' },
  { page: 'ar-aging', label: '应收账龄', desc: '客户欠款与逾期结构', icon: 'clock' },
  { page: 'ap-aging', label: '应付账龄', desc: '供应商欠款与逾期结构', icon: 'clock' },
  { page: 'balance-sheet', label: '资产负债表', desc: '资产、负债与权益', icon: 'file-text' },
]

export default function ReportCenterPage() {
  const { bootstrap, currentPeriod, navigate } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const overviewQuery = useQuery('/reports/overview', { period: currentPeriod })
  const data = overviewQuery.data || {}
  const kpi = data.kpi || {}
  const trends = Array.isArray(data.trends) ? data.trends : []
  const todos = Array.isArray(data.todos) ? data.todos : []
  const alerts = Array.isArray(data.alerts) ? data.alerts : []
  const pendingTodos = todos.filter((item) => Number(item.count) > 0)

  const trendData = trends.map((item) => ({
    label: shortPeriod(item.period),
    revenue: Number(item.revenue) || 0,
    profit: Number(item.profit) || 0,
  }))
  const assetStructure = [
    { label: '货币资金', value: Number(kpi.cash) || 0, color: 'var(--accent)' },
    { label: '存货', value: Number(kpi.inventory) || 0, color: 'var(--amber)' },
    { label: '应收账款', value: Number(kpi.receivable) || 0, color: 'var(--success)' },
  ]
  const totalAsset = assetStructure.reduce((sum, item) => sum + item.value, 0)

  const header = (
    <PageHeader
      title="综合报表"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 经营指标与报表入口'}
      actions={(
        <>
          <Button icon="printer" onClick={printReport}>打印</Button>
          <Button icon="refresh" onClick={() => overviewQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  if (overviewQuery.error) {
    return <div>{header}<ErrorBlock error={overviewQuery.error} onRetry={() => overviewQuery.reload()} /></div>
  }
  if (overviewQuery.loading && !overviewQuery.data) {
    return <div>{header}<LoadingBlock label="正在汇总经营数据…" rows={7} /></div>
  }

  return (
    <div>
      {header}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">营业收入</div>
          <div className="erp-kpi-value">{money(kpi.revenue)}</div>
          <div className="erp-kpi-foot"><span>已过账凭证收入类科目</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">营业成本</div>
          <div className="erp-kpi-value">{money(kpi.cost)}</div>
          <div className="erp-kpi-foot"><span>主营业务成本与其他业务成本</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">期间费用</div>
          <div className="erp-kpi-value">{money(kpi.expense)}</div>
          <div className="erp-kpi-foot"><span>销售、管理、研发与财务费用</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">净利润</div>
          <div className="erp-kpi-value">{money(kpi.profit)}</div>
          <div className="erp-kpi-foot"><span>净利率 {pctRaw(kpi.margin, 2)}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">本月订单</div>
          <div className="erp-kpi-value">{kpi.orders || 0}</div>
          <div className="erp-kpi-foot"><span>下单客户 {kpi.customers || 0} 家</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">资金余额</div>
          <div className="erp-kpi-value">{money(kpi.cash)}</div>
          <div className="erp-kpi-foot"><span>库存现金 + 银行存款</span></div>
        </div>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="收入与利润趋势" icon="chart-line" extra={<span className="erp-muted">近 12 期</span>}>
          {trendData.length ? (
            <LineChart
              height={228}
              data={trendData}
              series={[
                { key: 'revenue', label: '营业收入', color: 'var(--accent)' },
                { key: 'profit', label: '净利润', color: 'var(--success)' },
              ]}
              formatter={(value) => money(value)}
            />
          ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>暂无可展示的趋势数据。</div>}
        </Section>
        <Section
          title="待办事项"
          icon="alert-circle"
          extra={pendingTodos.length ? <Badge tone="amber">{pendingTodos.length} 项</Badge> : <Badge tone="success">全部处理</Badge>}
        >
          {pendingTodos.length ? (
            <div>
              {pendingTodos.slice(0, 8).map((item, index) => (
                <button
                  key={item.type || index}
                  type="button"
                  onClick={() => item.route && navigate(item.route)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 2px',
                    border: 0, borderBottom: index === Math.min(7, pendingTodos.length - 1) ? 0 : '1px solid var(--line)',
                    background: 'transparent', cursor: item.route ? 'pointer' : 'default', textAlign: 'left',
                  }}
                >
                  <span className="erp-dot-badge" />
                  <span style={{ flex: 1, fontSize: 12, color: 'var(--ink-2)' }}>{item.label}</span>
                  <b className="erp-num" style={{ fontSize: 12.5 }}>{item.count}</b>
                  <Icon name="chevron-right" size={12} />
                </button>
              ))}
            </div>
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '10px 0 14px' }}>当前期间没有待处理事项。</div>
          )}
          {alerts.length ? (
            <>
              <div className="erp-divider" />
              {alerts.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => item.route && navigate(item.route)}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 2px', border: 0, background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
                >
                  <Icon name="alert-triangle" size={13} />
                  <span style={{ flex: 1, fontSize: 11.5, color: 'var(--ink-2)' }}>{item.label}</span>
                  <Badge tone={item.tone === 'danger' ? 'danger' : 'amber'}>{item.count}</Badge>
                </button>
              ))}
            </>
          ) : null}
        </Section>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="资金与资产占用" icon="chart-pie" extra={<span className="erp-muted">合计 {money(totalAsset)}</span>}>
          {totalAsset > 0 ? (
            <Donut data={assetStructure} size={156} centerValue={(totalAsset / 10000).toFixed(2) + ' 万'} centerLabel="合计占用" />
          ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>暂无资金与资产占用数据。</div>}
          <div className="erp-divider" />
          <div className="erp-report-meta" style={{ margin: 0 }}>
            <span>应收账款 {money(kpi.receivable)}</span>
            <span>应付账款 {money(kpi.payable)}</span>
          </div>
        </Section>
        <Section title="报表说明" icon="info">
          <div style={{ fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.9 }}>
            <div>综合报表按会计期间汇总已过账凭证与业务事实表，未过账单据不计入。</div>
            <div>趋势展示最近 12 个会计期间的收入与净利润，便于对比月度经营波动。</div>
            <div>各分析报表按期间或日期区间进入，均可打印与导出 CSV。</div>
            <div>资金余额为库存现金与银行存款的累计余额，应收应付为未结清余额。</div>
          </div>
        </Section>
      </div>

      <Section title="报表入口" icon="grid">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(212px, 1fr))', gap: 8 }}>
          {REPORT_LINKS.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => navigate(item.page)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 9, padding: '11px 12px',
                border: '1px solid var(--line)', borderRadius: 9, background: 'var(--surface-muted)',
                cursor: 'pointer', textAlign: 'left', color: 'var(--ink-2)',
              }}
            >
              <span style={{ color: 'var(--accent-strong)', marginTop: 1 }}><Icon name={item.icon} size={16} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 12.5, fontWeight: 550, color: 'var(--ink)' }}>{item.label}</b>
                <span style={{ fontSize: 10.5, color: 'var(--ink-3)' }}>{item.desc}</span>
              </span>
              <Icon name="chevron-right" size={13} />
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}
