/**
 * 经营看板：本期经营指标、趋势、资金与往来、待办和近期凭证。
 *
 * 数据优先取 /dashboard 的聚合结果；报表服务不可用时回退到 /reports/overview，
 * 两者缺失时只展示基础资料计数，保证页面不会空白。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../api.js'
import { useQuery, useErp } from '../hooks.js'
import { BarChart, LineChart, Donut, MiniBars } from '../charts.jsx'
import { Icon } from '../icons.jsx'
import { Button, Input, Kpi, PageHeader, Section, DataTable, Badge, StatusBadge, Progress, Modal, DescriptionList } from '../ui.jsx'
import { money, compact, date, periodLabel, qty, statusLabel } from '../format.js'

function valueOf(source, keys, fallback = 0) {
  if (!source) return fallback
  for (const key of keys) {
    const value = source[key]
    if (value !== undefined && value !== null && Number.isFinite(Number(value))) return Number(value)
  }
  return fallback
}

const APPROVAL_DOC_LABELS = {
  sales_order: '销售订单', purchase_order: '采购订单', purchase_requisition: '采购申请',
  sales_contract: '销售合同', payment: '付款单', receipt: '收款单', other: '其他单据',
}

const QUICK_LINKS = [
  { page: 'order-flow', label: '订单流程', icon: 'link', tone: 'accent' },
  { page: 'barcode-trace', label: '条码追溯', icon: 'hash' },
  { page: 'mes-report', label: '扫码报工', icon: 'clipboard' },
  { page: 'mes-dashboard', label: '车间看板', icon: 'activity' },
  { page: 'voucher-entry', label: '录入凭证', icon: 'file-plus' },
  { page: 'sales-orders', label: '销售订单', icon: 'shopping-cart' },
  { page: 'purchase-orders', label: '采购订单', icon: 'clipboard' },
  { page: 'receipts', label: '登记收款', icon: 'download' },
  { page: 'assets', label: '固定资产', icon: 'building' },
  { page: 'inventory-stock', label: '库存查询', icon: 'box' },
  { page: 'balance-sheet', label: '资产负债表', icon: 'file-text' },
  { page: 'vat-filing', label: '增值税申报', icon: 'percent' },
]

const TRACE_PAGE_MAP = {
  sales_order: 'sales-orders', purchase_order: 'purchase-orders', sales_outbound: 'sales-outbounds',
  purchase_inbound: 'purchase-inbounds', sales_invoice: 'sales-invoices', purchase_invoice: 'purchase-invoices',
  receipt: 'receipts', payment: 'payments', receivable: 'receivables', payable: 'payables',
  work_order: 'work-orders', inspection: 'inspections', quality_inspection: 'inspections',
  bom: 'boms', material: 'materials', purchase_requisition: 'purchase-requisitions',
}

const TRACE_ROLE_LABELS = {
  source: '源头单据', current: '当前单据', upstream: '上游单据', downstream: '下游单据', related: '关联单据',
}

function traceNodeLabel(node) {
  return [node && node.number, node && node.title].filter(Boolean).join(' · ') || (node && node.type_label) || '单据'
}

function TraceTopology(props) {
  const { graph, selectedKey, onSelect, onOpen } = props || {}
  const nodes = graph && Array.isArray(graph.nodes) ? graph.nodes : []
  const edges = graph && Array.isArray(graph.edges) ? graph.edges : []
  const layout = useMemo(() => {
    if (!nodes.length) return { positions: {}, width: 620, height: 260 }
    const upstream = nodes.filter((node) => node.role === 'upstream')
    const downstream = nodes.filter((node) => node.role === 'downstream')
    const current = nodes.find((node) => node.role === 'current') || nodes[0]
    const source = nodes.find((node) => node.key === (graph && graph.source && graph.source.key)) || nodes.find((node) => node.role === 'source')
    const maxUp = upstream.reduce((max, node) => Math.max(max, Number(node.depth) || 0), 0)
    const colOf = (node) => {
      if (node === current) return maxUp + 1
      if (node === source) return 0
      if (node.role === 'upstream') return Math.max(1, maxUp - (Number(node.depth) || 0) + 1)
      if (node.role === 'downstream') return maxUp + 2 + (Number(node.depth) || 1)
      return maxUp + 1
    }
    const cols = new Map()
    for (const node of nodes) {
      const col = Math.max(0, colOf(node))
      if (!cols.has(col)) cols.set(col, [])
      cols.get(col).push(node)
    }
    const maxCount = Math.max(...Array.from(cols.values()).map((list) => list.length), 1)
    const rowHeight = 78
    const height = Math.max(290, maxCount * rowHeight + 70)
    const positions = {}
    for (const [col, list] of cols.entries()) {
      const startY = (height - list.length * rowHeight) / 2
      list.forEach((node, index) => {
        positions[node.key] = { left: 22 + col * 208, top: Math.max(22, startY + index * rowHeight), width: 170, height: 54 }
      })
    }
    return { positions, width: Math.max(620, (Math.max(...cols.keys(), 0) + 1) * 208 + 32), height }
  }, [graph, nodes])
  const edgePaths = edges.map((edge) => {
    const from = layout.positions[edge.from]
    const to = layout.positions[edge.to]
    if (!from || !to) return null
    const x1 = from.left + from.width
    const y1 = from.top + from.height / 2
    const x2 = to.left
    const y2 = to.top + to.height / 2
    const mid = (x1 + x2) / 2
    return { key: edge.from + '>' + edge.to, d: 'M ' + x1 + ' ' + y1 + ' C ' + mid + ' ' + y1 + ', ' + mid + ' ' + y2 + ', ' + x2 + ' ' + y2 }
  }).filter(Boolean)
  return (
    <div className="erp-trace-graph" style={{ width: layout.width, height: layout.height }}>
      <svg className="erp-trace-edges" width={layout.width} height={layout.height} aria-hidden="true">
        <defs>
          <marker id="erp-trace-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--line-strong)" />
          </marker>
        </defs>
        {edgePaths.map((edge) => <path key={edge.key} d={edge.d} fill="none" stroke="var(--line-strong)" strokeWidth="1.4" markerEnd="url(#erp-trace-arrow)" />)}
      </svg>
      {nodes.map((node) => {
        const pos = layout.positions[node.key]
        if (!pos) return null
        const isActive = node.key === selectedKey
        return (
          <button
            key={node.key}
            type="button"
            className={'erp-trace-node is-' + node.role + (isActive ? ' is-active' : '')}
            style={{ left: pos.left, top: pos.top, width: pos.width, height: pos.height }}
            onClick={() => onSelect(node)}
            onDoubleClick={() => onOpen(node)}
            title={traceNodeLabel(node)}
          >
            <span className="erp-trace-node-type">{node.key === (graph && graph.source && graph.source.key) ? (node.role === 'current' ? '当前 / 源头单据' : '源头单据') : (TRACE_ROLE_LABELS[node.role] || node.type_label)}</span>
            <b>{node.number || node.title || node.type_label}</b>
            <span className="erp-trace-node-title">{node.title || node.type_label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default function DashboardPage() {
  const { bootstrap, currentPeriod, navigate } = useErp()
  const [traceCode, setTraceCode] = useState('')
  const [traceBusy, setTraceBusy] = useState(false)
  const [traceResult, setTraceResult] = useState(null)
  const [traceError, setTraceError] = useState('')
  const [traceGraph, setTraceGraph] = useState(null)
  const [traceGraphLoading, setTraceGraphLoading] = useState(false)
  const [traceGraphError, setTraceGraphError] = useState('')
  const [traceModalOpen, setTraceModalOpen] = useState(false)
  const [traceSelectedKey, setTraceSelectedKey] = useState('')
  const runTrace = async () => {
    const code = traceCode.trim()
    if (!code) { setTraceError('请输入条码或单号。'); return }
    setTraceBusy(true)
    setTraceError('')
    try {
      const result = await api.get('/trace/lookup?code=' + encodeURIComponent(code))
      setTraceResult(result)
      const match = result && (result.entity || result.match)
      if (result && result.found && match && match.type && match.id) {
        setTraceModalOpen(true)
        setTraceGraph(null)
        setTraceGraphError('')
        setTraceSelectedKey('')
        setTraceGraphLoading(true)
        try {
          const graph = await api.get('/trace/graph?type=' + encodeURIComponent(match.type) + '&id=' + encodeURIComponent(match.id))
          setTraceGraph(graph)
          setTraceSelectedKey(graph && graph.current ? graph.current.key : '')
        } catch (graphFailure) {
          setTraceGraphError(graphFailure.message || '无法读取上下游拓扑')
        } finally {
          setTraceGraphLoading(false)
        }
      }
    } catch (error) {
      setTraceError(error.message || '追溯查询失败')
    } finally {
      setTraceBusy(false)
    }
  }
  const dashboardQuery = useQuery('/dashboard', { period: currentPeriod })
  const overviewQuery = useQuery('/reports/overview', { period: currentPeriod })
  const dashboard = dashboardQuery.data || {}
  const overview = overviewQuery.data || {}
  const kpi = dashboard.kpi || overview.kpi || {}
  const counts = dashboard.counts || bootstrap.counts || {}
  const trends = Array.isArray(dashboard.trends) && dashboard.trends.length ? dashboard.trends
    : Array.isArray(overview.trends) ? overview.trends : []
  const todos = Array.isArray(dashboard.todos) ? dashboard.todos : Array.isArray(overview.todos) ? overview.todos : []
  const alerts = Array.isArray(dashboard.alerts) ? dashboard.alerts : []
  const recent = dashboard.recent || {}
  const approvalData = dashboard.approvals || {}
  const approvalRows = Array.isArray(approvalData.rows) ? approvalData.rows : []
  const vouchers = Array.isArray(recent.vouchers) ? recent.vouchers : []
  const dueReceivables = Array.isArray(recent.dueReceivables) ? recent.dueReceivables : []
  const company = bootstrap.company || {}
  const periodRow = (bootstrap.periods || []).find((item) => item.period === currentPeriod)
  const revenue = valueOf(kpi, ['revenue', 'income'])
  const profit = valueOf(kpi, ['profit', 'netProfit'])
  const cost = valueOf(kpi, ['cost'])
  const expense = valueOf(kpi, ['expense'])
  const receivable = valueOf(kpi, ['receivable', 'ar'])
  const payable = valueOf(kpi, ['payable', 'ap'])
  const cash = valueOf(kpi, ['cash'])
  const inventory = valueOf(kpi, ['inventory'])
  const revenueMargin = revenue > 0 ? Math.max(0, Math.min(100, profit / revenue * 100)) : 0
  const ratioOf = (value) => (revenue > 0 ? Math.max(0, Math.min(100, value / revenue * 100)) : 0)
  const costPct = ratioOf(cost)
  const expensePct = ratioOf(expense)
  const profitPct = ratioOf(profit)
  const inventoryPct = revenue > 0 ? inventory / revenue * 100 : 0
  const receivablePct = revenue > 0 ? receivable / revenue * 100 : 0
  const payablePct = revenue > 0 ? payable / revenue * 100 : 0
  const netCash = cash + receivable - payable
  const selectedTraceNode = traceGraph && Array.isArray(traceGraph.nodes)
    ? (traceGraph.nodes.find((node) => node.key === traceSelectedKey) || traceGraph.current || null)
    : null
  const openTraceNode = (node) => {
    if (!node) return
    const page = TRACE_PAGE_MAP[node.type]
    if (!page) return
    try {
      window.sessionStorage.setItem('planb-erp.focus', JSON.stringify({ page, number: node.number || '', id: node.id, detail: true, at: Date.now() }))
    } catch (error) { /* 存储不可用时仍跳转页面 */ }
    setTraceModalOpen(false)
    navigate(page)
  }
  const traceMetaEntries = selectedTraceNode && selectedTraceNode.meta && typeof selectedTraceNode.meta === 'object'
    ? Object.entries(selectedTraceNode.meta).filter((entry) => entry[1] !== '' && entry[1] !== null && entry[1] !== undefined).slice(0, 10)
    : []

  return (
    <div>
      <PageHeader
        title="工作台"
        badge={periodRow ? <Badge tone={periodRow.status === 'closed' ? 'neutral' : 'success'}>{periodRow.status === 'closed' ? '已结账' : '进行中'}</Badge> : null}
        subtitle={(company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 数据来自本地 SQLite 账套'}
        actions={(
          <>
            <Button icon="refresh" onClick={() => { dashboardQuery.reload(); overviewQuery.reload() }}>刷新</Button>
            <Button icon="plus" variant="primary" onClick={() => navigate('voucher-entry')}>录入凭证</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid is-3" style={{ marginBottom: 12 }}>
        <Kpi label="本期营业收入" value={money(revenue)} icon="trending-up" tone="accent"
          foot={<><span>利润率 {revenueMargin.toFixed(1)}%</span><Progress value={revenueMargin} /></>} />
        <Kpi label="本期净利润" value={money(profit)} icon="chart-line"
          foot={<span style={{ color: profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>{profit >= 0 ? '盈利' : '亏损'} · 含成本费用与税金</span>} />
        <Kpi label="应收账款余额" value={money(receivable)} icon="credit-card" tone={receivable > 0 ? 'warn' : undefined}
          foot={<span>客户 {(counts.customers || 0)} 家 · 未结清按账龄分析</span>} />
        <Kpi label="应付账款余额" value={money(payable)} icon="credit-card"
          foot={<span>供应商 {(counts.suppliers || 0)} 家</span>} />
        <Kpi label="货币资金" value={money(cash)} icon="coins" foot={<span>库存现金 + 银行存款</span>} />
        <Kpi label="存货金额" value={money(inventory)} icon="box" foot={<span>物料 {(counts.materials || 0)} 个 · 移动加权平均</span>} />
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section
          title="审批待办"
          icon="check-circle"
          extra={<Button size="xs" variant="link" onClick={() => navigate('approvals')}>全部待办{approvalData.pending_count ? '（' + approvalData.pending_count + '）' : ''}</Button>}
        >
          {approvalRows.length ? approvalRows.slice(0, 5).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate('approvals')}
              style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '7px 2px', border: 0, borderBottom: '1px solid var(--line)', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
            >
              <Badge tone={item.doc_type === 'payment' ? 'warn' : 'accent'}>{APPROVAL_DOC_LABELS[item.doc_type] || '审批'}</Badge>
              <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: 'var(--ink-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title || item.number}</span>
              <span className="erp-small erp-muted">{item.applicant || '—'}</span>
              <b className="erp-num" style={{ fontSize: 12 }}>{money(item.amount)}</b>
              <Icon name="chevron-right" size={12} />
            </button>
          )) : <div className="erp-small erp-muted" style={{ padding: '10px 0 14px' }}>当前没有待审批单据。审批中心发起或单据提交审批后会出现在这里。</div>}
        </Section>

        <Section
          title="单据追溯"
          icon="hash"
          extra={<Button size="xs" variant="link" onClick={() => navigate('barcode-trace')}>完整追溯</Button>}
        >
          <form onSubmit={(event) => { event.preventDefault(); runTrace() }} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Input value={traceCode} onChange={(event) => setTraceCode(event.target.value)} placeholder="输入物料条码、工单号、销售/采购订单号" ariaLabel="追溯条码或单号" />
            </div>
            <Button type="submit" size="sm" variant="primary" busy={traceBusy}>追溯</Button>
          </form>
          {traceError ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="alert-circle" size={14} /><span>{traceError}</span></div> : null}
          {traceResult && !traceError ? (
            traceResult.found ? (
              <div style={{ marginTop: 12 }}>
                <div className="erp-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <Badge tone="sky">{traceResult.match && traceResult.match.type_label ? traceResult.match.type_label : traceResult.entity && traceResult.entity.type_label || '单据'}</Badge>
                  <b style={{ fontSize: 12.5 }}>{traceResult.match && (traceResult.match.number || traceResult.match.label) ? (traceResult.match.number || traceResult.match.label) : traceResult.query}</b>
                  {traceResult.entity && traceResult.entity.status ? <StatusBadge status={traceResult.entity.status} /> : null}
                </div>
                <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
                  {traceResult.timeline && traceResult.timeline.length ? '链路节点 ' + traceResult.timeline.length + ' 个' : '暂无链路节点'}
                  {traceResult.related && traceResult.related.length ? ' · 关联单据 ' + traceResult.related.length + ' 张' : ''}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <Button size="xs" variant="primary" icon="link" onClick={() => {
                    const match = traceResult && (traceResult.entity || traceResult.match)
                    if (!match) return
                    setTraceModalOpen(true)
                    if (!traceGraph) {
                      setTraceGraphLoading(true)
                      api.get('/trace/graph?type=' + encodeURIComponent(match.type) + '&id=' + encodeURIComponent(match.id))
                        .then((graph) => { setTraceGraph(graph); setTraceSelectedKey(graph && graph.current ? graph.current.key : '') })
                        .catch((graphFailure) => setTraceGraphError(graphFailure.message || '无法读取上下游拓扑'))
                        .finally(() => setTraceGraphLoading(false))
                    }
                  }}>查看拓扑</Button>
                  <Button size="xs" variant="link" style={{ paddingLeft: 0 }} onClick={() => navigate('barcode-trace')}>完整追溯</Button>
                </div>
              </div>
            ) : <div className="erp-small erp-muted" style={{ marginTop: 10 }}>未找到「{traceResult.query || traceCode}」对应的单据或条码，请检查后重试。</div>
          ) : null}
          {!traceResult && !traceError ? <div className="erp-small erp-muted" style={{ marginTop: 10 }}>追溯范围：物料、生产工单、销售订单、采购订单及其库存、报工、质检、收付款链路。</div> : null}
        </Section>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <div className="erp-stack">
        <Section
          title="收入与利润趋势"
          icon="chart-line"
          extra={<span className="erp-muted">近 6 期</span>}
        >
          {trends.length ? (
            <LineChart
              height={220}
              data={trends.slice(-6).map((item) => ({ label: String(item.period || '').slice(5) + '月', revenue: valueOf(item, ['revenue', 'income']), profit: valueOf(item, ['profit', 'netProfit']) }))}
              series={[
                { key: 'revenue', label: '营业收入', color: 'var(--accent)' },
                { key: 'profit', label: '净利润', color: 'var(--success)' },
              ]}
              formatter={(value) => money(value)}
            />
          ) : (
            <BarChart
              height={220}
              data={[
                { label: '收入', value: revenue },
                { label: '成本', value: valueOf(kpi, ['cost']) },
                { label: '费用', value: valueOf(kpi, ['expense']) },
                { label: '利润', value: profit },
              ]}
              formatter={(value) => money(value)}
              color="var(--accent)"
            />
          )}
          <div className="erp-divider" />
          <div className="erp-row" style={{ gap: 20 }}>
            <span className="erp-small erp-muted">销售订单 <b className="erp-strong erp-num">{counts.sales_orders || 0}</b></span>
            <span className="erp-small erp-muted">采购订单 <b className="erp-strong erp-num">{counts.purchase_orders || 0}</b></span>
            <span className="erp-small erp-muted">生产工单 <b className="erp-strong erp-num">{counts.work_orders || 0}</b></span>
            <span className="erp-small erp-muted">凭证 <b className="erp-strong erp-num">{counts.vouchers || 0}</b></span>
          </div>
        </Section>

        <Section title="经营结构与资金" icon="wallet" extra={<span className="erp-muted">经营质量与资金占用</span>}>
          <div className="erp-dash-insight-head">
            <span className="erp-small erp-strong">本期经营结构</span>
            <span className="erp-small erp-muted">收入 {money(revenue)} · 净利润 {money(profit)}</span>
          </div>
          {revenue > 0 ? (
            <>
              <div className="erp-dash-structure-bar" title={'成本 ' + money(cost) + ' / 费用 ' + money(expense) + ' / 利润 ' + money(profit)}>
                <span className="is-cost" style={{ width: costPct + '%' }} />
                <span className="is-expense" style={{ width: expensePct + '%' }} />
                <span className="is-profit" style={{ width: profitPct + '%' }} />
              </div>
              <div className="erp-dash-structure-legend">
                <span><i className="is-cost" />成本 {money(cost)} · {costPct.toFixed(1)}%</span>
                <span><i className="is-expense" />费用 {money(expense)} · {expensePct.toFixed(1)}%</span>
                <span><i className="is-profit" />利润 {money(profit)} · {profitPct.toFixed(1)}%</span>
              </div>
            </>
          ) : (
            <div className="erp-small erp-muted">本期还没有确认收入，录入销售发票或收款后显示经营结构。</div>
          )}
          <div className="erp-dash-metrics">
            <div className="erp-dash-metric">
              <span>现金余额</span>
              <b>{money(cash)}</b>
              <small>净现金头寸 {money(netCash)}</small>
            </div>
            <div className="erp-dash-metric">
              <span>库存金额</span>
              <b>{money(inventory)}</b>
              <small>{revenue > 0 ? '占收入 ' + inventoryPct.toFixed(1) + '%' : '按库存均价'}</small>
            </div>
            <div className="erp-dash-metric">
              <span>应收账款</span>
              <b>{money(receivable)}</b>
              <small>{revenue > 0 ? '占收入 ' + receivablePct.toFixed(1) + '%' : '客户未结清余额'}</small>
            </div>
            <div className="erp-dash-metric">
              <span>应付账款</span>
              <b>{money(payable)}</b>
              <small>{revenue > 0 ? '占收入 ' + payablePct.toFixed(1) + '%' : '供应商未结清余额'}</small>
            </div>
          </div>
        </Section>
      </div>

        <div className="erp-stack">
          <Section title="待办与提醒" icon="alert-circle" extra={todos.length ? <Badge tone="amber">{todos.length} 项</Badge> : null}>
            {todos.length ? (
              <div>
                {todos.slice(0, 6).map((item, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => item.route && navigate(item.route)}
                    style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '7px 2px', border: 0, borderBottom: index === Math.min(5, todos.length - 1) ? 0 : '1px solid var(--line)', background: 'transparent', cursor: item.route ? 'pointer' : 'default', textAlign: 'left' }}
                  >
                    <span className="erp-dot-badge" style={{ background: item.tone === 'danger' ? 'var(--danger)' : item.tone === 'accent' ? 'var(--accent)' : 'var(--amber)' }} />
                    <span style={{ flex: 1, fontSize: 12, color: 'var(--ink-2)' }}>{item.label}</span>
                    <b className="erp-num" style={{ fontSize: 12.5 }}>{item.count}</b>
                    <Icon name="chevron-right" size={12} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="erp-small erp-muted" style={{ padding: '10px 0 14px' }}>当前期间没有待处理事项。凭证审核、应收逾期与库存预警会出现在这里。</div>
            )}
            {alerts.length ? (
              <>
                <div className="erp-divider" />
                <MiniBars rows={alerts.slice(0, 5).map((item) => ({ label: item.label, value: item.count, tone: item.tone }))} formatter={(value) => qty(value, 0)} />
              </>
            ) : null}
          </Section>

          <Section title="快捷入口" icon="grid">
            <div className="erp-quick-grid">
              {QUICK_LINKS.map((item) => (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => navigate(item.page)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6,
                    height: 62, borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface-muted)',
                    color: 'var(--ink-2)', cursor: 'pointer', fontSize: 10.5,
                  }}
                  title={item.label}
                >
                  <Icon name={item.icon} size={16} />
                  {item.label}
                </button>
              ))}
            </div>
          </Section>
        </div>
      </div>

      <div className="erp-split-2">
        <Section title="近期凭证" icon="receipt" extra={<Button size="xs" variant="link" onClick={() => navigate('vouchers')}>查看全部</Button>} flush>
          <DataTable
            dense
            rows={vouchers}
            rowKey="id"
            columns={[
              { key: 'number', title: '凭证字号', width: 110 },
              { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
              { key: 'summary', title: '摘要', render: (row) => <span title={row.summary}>{row.summary}</span> },
              { key: 'amount', title: '金额', align: 'right', render: (row) => money(row.amount) },
              { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
            ]}
            onRowClick={(row) => navigate('vouchers')}
            emptyTitle="还没有凭证"
            emptyDescription="录入第一张记账凭证后，这里会显示最近的业务。"
            emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={() => navigate('voucher-entry')}>录入凭证</Button>}
          />
        </Section>

        <Section title="到期应收" icon="clock" extra={<Button size="xs" variant="link" onClick={() => navigate('ar-aging')}>账龄分析</Button>} flush>
          <DataTable
            dense
            rows={dueReceivables}
            rowKey="id"
            columns={[
              { key: 'customer_name', title: '客户', render: (row) => row.customer_name || row.number },
              { key: 'due_date', title: '到期日', width: 96, render: (row) => date(row.due_date) },
              { key: 'balance', title: '未收金额', align: 'right', render: (row) => money(row.balance) },
              { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
            ]}
            emptyTitle="没有待收款项"
            emptyDescription="销售开票后形成的应收会按到期日排序显示。"
            emptyAction={<Button size="sm" onClick={() => navigate('receivables')}>查看应收单</Button>}
          />
        </Section>
      </div>

      <Modal
        open={traceModalOpen}
        title={traceGraph && traceGraph.current ? '单据追溯拓扑 · ' + (traceGraph.current.number || traceGraph.current.title) : '单据追溯拓扑'}
        size="xl"
        className="erp-trace-modal"
        onClose={() => setTraceModalOpen(false)}
        footer={(
          <>
            <span className="erp-small erp-muted">点击节点查看详细信息，双击或点「打开单据」跳转；源头单据优先标记为销售订单。</span>
            <span style={{ flex: 1 }} />
            {selectedTraceNode && TRACE_PAGE_MAP[selectedTraceNode.type] ? <Button variant="primary" icon="external-link" onClick={() => openTraceNode(selectedTraceNode)}>打开单据</Button> : null}
            <Button variant="ghost" onClick={() => setTraceModalOpen(false)}>关闭</Button>
          </>
        )}
      >
        {traceGraphLoading ? <div className="erp-loading"><span className="erp-spinner" />正在读取上下游单据…</div> : null}
        {traceGraphError ? <div className="erp-warning-box is-danger"><Icon name="alert-circle" size={14} /><span>{traceGraphError}</span></div> : null}
        {traceGraph && !traceGraphLoading ? (
          <div className="erp-trace-layout">
            <div className="erp-trace-canvas">
              <div className="erp-trace-legend">
                <span><i className="is-source" />源头</span>
                <span><i className="is-current" />当前</span>
                <span><i className="is-upstream" />上游</span>
                <span><i className="is-downstream" />下游</span>
              </div>
              <TraceTopology graph={traceGraph} selectedKey={traceSelectedKey} onSelect={(node) => setTraceSelectedKey(node.key)} onOpen={openTraceNode} />
            </div>
            <aside className="erp-trace-detail">
              {selectedTraceNode ? (
                <>
                  <div className="erp-trace-detail-head">
                    <Badge tone={selectedTraceNode.role === 'current' ? 'accent' : selectedTraceNode.role === 'source' ? 'amber' : 'sky'}>{TRACE_ROLE_LABELS[selectedTraceNode.role] || selectedTraceNode.type_label}</Badge>
                    {selectedTraceNode.status ? <StatusBadge status={selectedTraceNode.status} /> : null}
                  </div>
                  <div className="erp-trace-detail-title">{selectedTraceNode.number || selectedTraceNode.title || selectedTraceNode.type_label}</div>
                  <div className="erp-trace-detail-sub">{selectedTraceNode.type_label}{selectedTraceNode.title ? ' · ' + selectedTraceNode.title : ''}</div>
                  {traceMetaEntries.length ? (
                    <DescriptionList items={traceMetaEntries.map(([key, value]) => ({ label: key, value: String(value) }))} />
                  ) : <div className="erp-small erp-muted">该节点没有更多摘要字段。</div>}
                  {TRACE_PAGE_MAP[selectedTraceNode.type] ? <Button size="sm" variant="primary" icon="external-link" onClick={() => openTraceNode(selectedTraceNode)}>打开单据</Button> : null}
                </>
              ) : <div className="erp-small erp-muted">点击拓扑节点查看详细信息。</div>}
            </aside>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
