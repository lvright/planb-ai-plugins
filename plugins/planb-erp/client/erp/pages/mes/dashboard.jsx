/**
 * 车间看板：今日产出、在制工单、一次良品率、工作中心负荷与待处理异常。
 *
 * 数据取 /mes/dashboard 聚合结果；报工与处置动作在对应页面完成，本页只读展示，
 * 异常提醒按宿主给出的 route 直接跳转到需要处理的页面。
 */
import { useQuery, useErp } from '../../hooks.js'
import { BarChart } from '../../charts.jsx'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, EmptyState, ErrorBlock, Kpi, LoadingBlock, PageHeader, Progress, Section,
} from '../../ui.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'

const STATUS_TONES = {
  planned: 'neutral',
  released: 'accent',
  in_progress: 'amber',
  paused: 'danger',
  completed: 'success',
  closed: 'neutral',
}

/** 一次良品率可能是 0–1 的小数，也可能是 0–100 的百分数，统一成带 % 的文本。 */
function yieldText(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number <= 1 ? (number * 100).toFixed(1) + '%' : number.toFixed(1) + '%'
}

function toneOfStatus(status) {
  return STATUS_TONES[status] || 'neutral'
}

export default function MesDashboardPage() {
  const { currentPeriod, navigate, bootstrap } = useErp()
  const query = useQuery('/mes/dashboard', { period: currentPeriod })
  const data = query.data || {}
  const kpi = data.kpi || {}
  const trend = Array.isArray(data.trend) ? data.trend : []
  const statusCounts = Array.isArray(data.statusCounts) ? data.statusCounts : []
  const centers = Array.isArray(data.centers) ? data.centers : []
  const alerts = Array.isArray(data.alerts) ? data.alerts : []
  const recentReports = Array.isArray(data.recentReports) ? data.recentReports : []
  const company = (bootstrap && bootstrap.company) || {}
  const loaded = Boolean(query.data)
  const loading = query.loading && !loaded
  const today = trend.length ? trend[trend.length - 1] : null
  const goodTotal = trend.reduce((sum, item) => sum + Number(item.good || 0), 0)
  const defectTotal = trend.reduce((sum, item) => sum + Number(item.defect || 0), 0)
  const visibleStatusCounts = statusCounts.filter((item) => Number(item.count || 0) > 0)
  const maxStatus = visibleStatusCounts.reduce((max, item) => Math.max(max, Number(item.count || 0)), 1)
  const maxLoad = centers.reduce((max, item) => Math.max(max, Number(item.loadHours || 0)), 1)

  const reportColumns = [
    { key: 'number', title: '报工单号', width: 132, render: (row) => <span className="erp-strong">{row.number || row.report_number || '—'}</span> },
    { key: 'date', title: '日期', width: 92, render: (row) => date(row.date) },
    { key: 'work_order_number', title: '工单', width: 132, render: (row) => row.work_order_number || row.order_number || '—' },
    { key: 'operation_name', title: '工序', width: 128, render: (row) => row.operation_name || row.operation || '—' },
    { key: 'operator_name', title: '操作工', width: 92, render: (row) => row.operator_name || '—' },
    { key: 'good_qty', title: '良品', width: 76, align: 'right', render: (row) => qty(row.good_qty) },
    { key: 'defect_qty', title: '不良', width: 76, align: 'right', render: (row) => (Number(row.defect_qty) > 0 ? <span style={{ color: 'var(--danger)' }}>{qty(row.defect_qty)}</span> : qty(row.defect_qty)) },
    { key: 'piece_wage', title: '计件工资', width: 96, align: 'right', render: (row) => money(row.piece_wage) },
  ]

  return (
    <div>
      <PageHeader
        title="车间看板"
        badge={loaded ? <Badge tone={query.error ? 'danger' : 'success'}>{query.error ? '数据异常' : '实时'}</Badge> : null}
        subtitle={(company.short_name || company.name || '本公司') + ' · ' + periodLabel(currentPeriod) + ' · 车间执行 MES 实时汇总'}
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            <Button icon="factory" onClick={() => navigate('mes-orders')}>工单中心</Button>
            <Button icon="clipboard" variant="primary" onClick={() => navigate('mes-report')}>扫码报工</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi
          label="今日报工良品"
          value={loading ? '—' : qty(kpi.todayGood)}
          icon="trending-up"
          tone="accent"
          foot={<span>今日 {qty(today ? today.good : 0)} 件 · 近 7 天 {qty(goodTotal)} 件</span>}
        />
        <Kpi
          label="今日不良"
          value={loading ? '—' : qty(kpi.todayDefect)}
          icon="alert-triangle"
          foot={<span>近 7 天累计 {qty(defectTotal)} 件</span>}
        />
        <Kpi
          label="在制工单"
          value={loading ? '—' : qty(kpi.wipOrders, 0)}
          icon="factory"
          foot={<span>已下达与生产中的工单</span>}
        />
        <Kpi
          label="一次良品率"
          value={loading ? '—' : yieldText(kpi.firstPassYield)}
          icon="shield"
          foot={<span>按报工良品 /（良品 + 不良）计算</span>}
        />
        <Kpi
          label="待处理异常"
          value={loading ? '—' : qty(kpi.pendingQuality, 0)}
          icon="alert-circle"
          tone={Number(kpi.pendingQuality) > 0 ? 'warn' : undefined}
          foot={<span>质量事件待判定处置</span>}
        />
        <Kpi
          label="本期计件工资"
          value={loading ? '—' : money(kpi.pieceWages)}
          icon="coins"
          foot={<span>按良品报工 × 工序工价</span>}
        />
        <Kpi
          label="本期报工次数"
          value={loading ? '—' : qty(kpi.reportCount, 0)}
          icon="clipboard"
          foot={<span>含良品与不良报工</span>}
        />
      </div>

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section
          title="近 7 天良品与不良"
          icon="chart-bar"
          extra={<span className="erp-muted">合计 {qty(goodTotal)} 良品 / {qty(defectTotal)} 不良</span>}
        >
          {loading ? <LoadingBlock rows={4} /> : trend.length ? (
            <BarChart
              height={214}
              data={trend.map((item) => ({ label: String(item.date || '').slice(5), value: Number(item.good || 0), value2: Number(item.defect || 0) }))}
              legend={[{ label: '良品', color: 'var(--accent)' }, { label: '不良', color: 'var(--amber)' }]}
              formatter={(value) => qty(value)}
            />
          ) : (
            <EmptyState
              icon="chart-bar"
              title="本期还没有报工数据"
              description="在扫码报工页提交第一笔良品与不良数量后，这里会显示 7 天趋势。"
              action={<Button size="sm" variant="primary" icon="clipboard" onClick={() => navigate('mes-report')}>去扫码报工</Button>}
            />
          )}
        </Section>

        <Section title="工单状态分布" icon="factory" extra={<Badge tone="neutral">{visibleStatusCounts.reduce((sum, item) => sum + Number(item.count || 0), 0)} 张</Badge>}>
          {loading ? <LoadingBlock rows={4} /> : visibleStatusCounts.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {visibleStatusCounts.map((item) => {
                const count = Number(item.count || 0)
                return (
                  <div key={item.status}>
                    <div className="erp-row is-between" style={{ marginBottom: 4 }}>
                      <Badge tone={toneOfStatus(item.status)}>{item.label || item.status_label || statusLabel(item.status)}</Badge>
                      <span className="erp-small erp-num">{count} 张</span>
                    </div>
                    <Progress value={(count / maxStatus) * 100} tone={item.status === 'in_progress' ? 'warn' : item.status === 'completed' ? 'success' : undefined} />
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState icon="factory" title="暂无工单" description="在工单中心新建工单或从生产订单下达后，状态分布会出现在这里。" action={<Button size="sm" onClick={() => navigate('mes-orders')}>打开工单中心</Button>} />
          )}
        </Section>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="工作中心负荷" icon="activity" extra={<span className="erp-muted">未完工工序标准工时 / 周产能（日产能 × 5）</span>}>
          {loading ? <LoadingBlock rows={4} /> : centers.length ? (
            <div className="erp-mini-bars" style={{ gap: 11 }}>
              {centers.map((center) => {
                const loadHours = Number(center.loadHours || 0)
                const capacity = Number(center.capacity || 0)
                const loadRate = capacity > 0 ? loadHours / capacity * 100 : 0
                return (
                  <div key={center.id || center.name} style={{ fontSize: 11.5 }}>
                    <div className="erp-row is-between" style={{ marginBottom: 4 }}>
                      <span className="erp-strong">{center.name}</span>
                      <span className="erp-small erp-muted">
                        {qty(loadHours)} / {qty(capacity)} 小时 · {qty(center.taskCount, 0)} 道工序
                        {center.pendingTasks !== undefined ? '（待完工 ' + qty(center.pendingTasks, 0) + '）' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        <Progress value={Math.min(100, loadRate)} tone={loadRate > 100 ? 'danger' : loadRate > 80 ? 'warn' : undefined} />
                      </div>
                      <span className="erp-small erp-num" style={{ width: 42, textAlign: 'right' }}>{Math.max(0, loadRate).toFixed(0)}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState icon="activity" title="暂无工作中心" description="在车间基础页维护工作中心与日产能后，这里会按计划工时估算负荷。" action={<Button size="sm" onClick={() => navigate('mes-master')}>维护车间基础</Button>} />
          )}
        </Section>

        <Section title="异常与提醒" icon="alert-circle" extra={alerts.length ? <Badge tone="amber">{alerts.length} 项</Badge> : null}>
          {loading ? <LoadingBlock rows={3} /> : alerts.length ? (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {alerts.map((item, index) => (
                <button
                  key={String(item.label || index)}
                  type="button"
                  onClick={() => item.route && navigate(item.route)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 2px',
                    border: 0, borderBottom: index === alerts.length - 1 ? 0 : '1px solid var(--line)',
                    background: 'transparent', cursor: item.route ? 'pointer' : 'default', textAlign: 'left',
                  }}
                >
                  <span className="erp-dot-badge" style={{ background: Number(item.count) > 0 ? 'var(--amber)' : 'var(--success)' }} />
                  <span style={{ flex: 1, fontSize: 12, color: 'var(--ink-2)' }}>{item.label}</span>
                  <b className="erp-num" style={{ fontSize: 12.5 }}>{qty(item.count, 0)}</b>
                  {item.route ? <Icon name="chevron-right" size={12} /> : null}
                </button>
              ))}
            </div>
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '10px 0 14px' }}>当前没有超期工单、待处置质量事件等异常。</div>
          )}
        </Section>
      </div>

      <Section
        title="最近报工"
        icon="clipboard"
        extra={<Button size="xs" variant="link" onClick={() => navigate('mes-report')}>去报工</Button>}
        flush
      >
        <DataTable
          dense
          rows={recentReports}
          rowKey={(row) => row.id || row.number}
          columns={reportColumns}
          loading={loading}
          emptyTitle="本期还没有报工记录"
          emptyDescription="从扫码报工页提交良品与不良数量，报工会实时写入本地账套。"
          emptyAction={<Button size="sm" variant="primary" icon="clipboard" onClick={() => navigate('mes-report')}>扫码报工</Button>}
        />
      </Section>
    </div>
  )
}
