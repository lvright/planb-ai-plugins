/**
 * 流程向导：按制造业流程体系把销售到回款、采购到付款、生产到入库、生产质量、
 * 库存进销存与财务结转串成主链路，并在顶部给出销售、计划、采购、生产、质量、库存、
 * 财务之间的大模块串联关系。
 *
 * 每条主链路左侧是链路说明和「去处理」入口，右侧是等宽对齐的环节轨道；每个环节
 * 显示当前待办或累计数量，点击直接打开对应页面。数据只来自只读汇总接口，并且每个
 * 接口独立查询，任一接口失败只让对应数字显示「—」，不影响其他卡片与跳转。
 */
import React from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, PageHeader, Section } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, plain } from '../../format.js'

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null
}

/** 汇总计数既可能是数字，也可能是 {count}/{pending}/{total} 对象；取不到返回 null。 */
function numeric(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const row = asObject(value)
  if (!row) return null
  for (const key of ['pending', 'count', 'total']) {
    if (typeof row[key] === 'number' && Number.isFinite(row[key])) return row[key]
  }
  return null
}

/** 订单流程的阶段待办：优先读 steps[key]，兼容宿主把阶段计数平铺在汇总对象上。 */
function stageCount(section, keys) {
  const summary = asObject(section)
  if (!summary) return null
  const steps = asObject(summary.steps) || {}
  for (const key of keys) {
    const fromSteps = numeric(steps[key])
    if (fromSteps !== null) return fromSteps
    const direct = numeric(summary[key])
    if (direct !== null) return direct
  }
  return null
}

/** 分页接口的 total；请求失败或数据未到时返回 null，由页面显示「—」。 */
function totalOf(query) {
  const data = asObject(query && query.data)
  if (!data) return null
  const total = numeric(data.total)
  return total === null ? 0 : total
}

/** 看板待办按类型取数；接口未返回待办列表时返回 null，避免把加载失败误判成 0。 */
function todoValue(dashboard, type) {
  const data = asObject(dashboard)
  const list = data && Array.isArray(data.todos) ? data.todos : null
  if (!list) return null
  const matched = list.find((item) => item && item.type === type)
  const count = matched ? numeric(matched.count) : 0
  return count === null ? 0 : count
}

/** 基础资料计数：优先 /dashboard 的 counts，失败时退回启动数据里的 bootstrap.counts。 */
function countsOf(dashboard, bootstrap) {
  const data = asObject(dashboard)
  const fromDashboard = data ? asObject(data.counts) : null
  if (fromDashboard) return fromDashboard
  const boot = asObject(bootstrap)
  return boot ? asObject(boot.counts) : null
}

function countOf(counts, key) {
  if (!counts) return null
  const value = numeric(counts[key])
  return value === null ? 0 : value
}

const STEP_TONES = {
  warn: { color: 'var(--amber)', background: 'var(--amber-soft)', border: 'color-mix(in srgb, var(--amber) 32%, var(--line))', dot: 'var(--amber)' },
  accent: { color: 'var(--accent-strong)', background: 'var(--accent-soft)', border: 'color-mix(in srgb, var(--accent) 26%, var(--line))', dot: 'var(--accent)' },
  muted: { color: 'var(--ink-4)', background: 'var(--surface-muted)', border: 'var(--line)', dot: 'var(--line-strong)' },
}

const MODULES = [
  { key: 'sales', label: '销售', subtitle: '报价 / 合同 / 订单', page: 'sales-orders', icon: 'shopping-cart' },
  { key: 'plan', label: '计划', subtitle: 'MRP / 计划订单', page: 'mrp-orders', icon: 'layers' },
  { key: 'purchase', label: '采购', subtitle: '申请 / 订单 / 入库', page: 'purchase-orders', icon: 'clipboard' },
  { key: 'production', label: '生产', subtitle: '工单 / 领料 / 报工过站', page: 'work-orders', icon: 'factory' },
  { key: 'quality', label: '质量', subtitle: '检验 / 处置 / CAPA / 8D', page: 'inspections', icon: 'shield' },
  { key: 'inventory', label: '库存', subtitle: '入出库 / 结存 / 成本', page: 'inventory-stock', icon: 'box' },
  { key: 'finance', label: '财务', subtitle: '凭证 / 应收应付 / 报表', page: 'business-finance', icon: 'wallet' },
]

const RELATIONS = [
  {
    from: '销售', to: '计划 / 生产',
    title: '销售订单下推生产工单',
    description: '订单确认后按 BOM 生成生产工单；MRP 也可以工单或销售订单为来源生成计划订单，再下达为生产工单或采购申请。',
    page: 'order-flow',
  },
  {
    from: '生产', to: '库存 / 质量',
    title: '工单领料、报工过站与完工入库',
    description: '工单下达后领料出库，按工序报工过站，完工检验合格后成品入库；材料成本与完工成本回写工单。',
    page: 'work-orders',
  },
  {
    from: '销售', to: '库存 / 财务',
    title: '发货通知、销售出库、开票与回款',
    description: '发货通知生成销售出库草稿，出库过账结转销售成本，发票过账生成应收，收款核销应收并回写资金。',
    page: 'order-flow',
  },
  {
    from: '采购', to: '库存 / 财务',
    title: '采购申请、订单、入库、发票与付款',
    description: '采购申请审批后引入或下推采购订单，入库暂估、到票冲暂估，生成应付，付款核销应付。',
    page: 'purchase-requisitions',
  },
  {
    from: '业务过账', to: '财务',
    title: '业务单据自动生成记账凭证',
    description: '销售、采购、库存、生产、质量处置、工资、资产、收付款过账时自动生成凭证并登记来源，总账与报表实时汇总。',
    page: 'business-finance',
  },
  {
    from: '库存', to: '财务',
    title: '库存金额与总账勾稽',
    description: '库存结存按移动加权平均核算，期初期末与 1403 / 1405 科目实时对账；出库成本结转 6401 主营业务成本。',
    page: 'business-finance',
  },
]

/** 环节数量的展示口径：待办用琥珀色突出，累计数保持中性，金额用品牌色。 */
function metricOf(step) {
  const value = step ? step.value : null
  if (step && step.kind === 'money' && typeof value === 'number' && Number.isFinite(value)) {
    return { text: money(value), tone: value > 0 ? 'accent' : 'muted' }
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) return { text: '—', tone: 'muted' }
  if (step.kind === 'pending') {
    if (value <= 0) return { text: '暂无待办', tone: 'muted' }
    return { text: (step.hint || '待办') + ' ' + plain(value, 0), tone: 'warn' }
  }
  return { text: '共 ' + plain(value, 0), tone: 'muted' }
}

/** 单条主链路：统计待办总数，并把「去处理」定位到待办最多的环节。 */
function buildChain(options) {
  const steps = Array.isArray(options.steps) ? options.steps : []
  const pendingEntries = steps
    .filter((step) => step.kind === 'pending' && typeof step.value === 'number' && step.value > 0)
    .sort((a, b) => b.value - a.value)
  const focusStep = pendingEntries[0] || steps[0] || null
  return {
    title: options.title,
    icon: options.icon,
    description: options.description,
    steps,
    pendingTotal: pendingEntries.reduce((sum, step) => sum + step.value, 0),
    focusStep,
    focusCount: pendingEntries[0] ? pendingEntries[0].value : 0,
  }
}

/** 顶部模块串联：一条等宽的主线，箭头表达上下游，点击模块进入对应单据页面。 */
function ModuleChain(props) {
  const { navigate } = props || {}
  return (
    <div className="erp-guide-modules" role="list" aria-label="大模块串联">
      {MODULES.map((module, index) => (
        <React.Fragment key={module.key}>
          {index > 0 ? (
            <span className="erp-guide-module-arrow" aria-hidden="true">
              <Icon name="chevron-right" size={14} />
            </span>
          ) : null}
          <button
            type="button"
            role="listitem"
            className="erp-guide-module"
            onClick={() => navigate(module.page)}
            title={module.label + '：' + module.subtitle}
            aria-label={module.label + '：' + module.subtitle}
          >
            <span className="erp-guide-module-icon"><Icon name={module.icon} size={15} /></span>
            <span className="erp-guide-module-main">
              <b>{module.label}</b>
              <span>{module.subtitle}</span>
            </span>
          </button>
        </React.Fragment>
      ))}
      <span className="erp-guide-module-arrow" aria-hidden="true"><Icon name="arrow-right" size={14} /></span>
    </div>
  )
}

/** 单条主链路：标题与去处理同行，说明与环节轨道通栏排布，避免窄列文字被挤压。 */
function ChainRow(props) {
  const { chain, navigate } = props || {}
  const focus = chain.focusStep
  return (
    <div className="erp-card erp-guide-chain">
      <div className="erp-guide-chain-head">
        <div className="erp-guide-chain-title">
          <span className="erp-guide-chain-icon"><Icon name={chain.icon} size={15} /></span>
          <b>{chain.title}</b>
          {chain.pendingTotal > 0 ? <Badge tone="amber">{chain.pendingTotal} 项待办</Badge> : null}
        </div>
        <Button
          size="sm"
          variant={chain.focusCount > 0 ? 'primary' : 'outline'}
          icon="arrow-right"
          title={focus ? '打开' + focus.label : undefined}
          onClick={() => { if (focus) navigate(focus.page) }}
        >
          去处理
        </Button>
      </div>
      <div className="erp-guide-chain-desc">{chain.description}</div>
      <div className="erp-guide-chain-focus">
        {chain.focusCount > 0 && focus
          ? <span>最需要处理：<b>{focus.label}</b>（{chain.focusCount} 项）</span>
          : <span className="erp-muted">当前没有待处理事项</span>}
      </div>
      <div className="erp-guide-steps-wrap">
        <div className="erp-guide-steps">
          {chain.steps.map((step, index) => {
            const metric = metricOf(step)
            const tone = STEP_TONES[metric.tone] || STEP_TONES.muted
            const title = step.label + '：' + metric.text + '，点击打开'
            return (
              <React.Fragment key={step.label + '-' + index}>
                {index > 0 ? (
                  <span className="erp-guide-step-arrow" aria-hidden="true">
                    <Icon name="chevron-right" size={12} />
                  </span>
                ) : null}
                <button
                  type="button"
                  className="erp-guide-step-btn"
                  style={{ borderColor: tone.border, background: tone.background }}
                  onClick={() => navigate(step.page)}
                  title={title}
                  aria-label={title}
                >
                  <span className="erp-guide-step-title">{step.label}</span>
                  <span className="erp-guide-step-metric" style={{ color: tone.color }}>{metric.text}</span>
                </button>
              </React.Fragment>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** 跨模块串联说明：用源模块 → 目标模块的方式把大模块之间的数据流讲清楚。 */
function RelationCard(props) {
  const { relation, navigate } = props || {}
  return (
    <div className="erp-guide-relation">
      <div className="erp-guide-relation-head">
        <span className="erp-badge is-neutral">{relation.from}</span>
        <Icon name="arrow-right" size={12} />
        <span className="erp-badge is-accent">{relation.to}</span>
      </div>
      <b className="erp-small">{relation.title}</b>
      <div className="erp-small erp-muted" style={{ lineHeight: 1.7 }}>{relation.description}</div>
      <div>
        <Button size="xs" variant="ghost" icon="external-link" onClick={() => navigate(relation.page)}>打开</Button>
      </div>
    </div>
  )
}

export default function ProcessGuidePage() {
  const { navigate, bootstrap, currentPeriod } = useErp()
  const flowQuery = useQuery('/flow/summary')
  const dashboardQuery = useQuery('/dashboard', { period: currentPeriod })
  const workOrderQuery = useQuery('/mes/work-orders', { pageSize: 1 })
  const passQuery = useQuery('/mes/passes', { pageSize: 1 })
  const materialDocQuery = useQuery('/production/material-docs', { type: 'issue', pageSize: 1 })
  const inspectionQuery = useQuery('/quality/inspections', { status: 'draft', pageSize: 1 })
  const requisitionQuery = useQuery('/purchase/requisitions', { status: 'draft', pageSize: 1 })
  const inboundQuery = useQuery('/inventory/bills', { type: 'other_in', status: 'draft', pageSize: 1 })
  const outboundQuery = useQuery('/inventory/bills', { type: 'other_out', status: 'draft', pageSize: 1 })
  const queries = [
    flowQuery, dashboardQuery, workOrderQuery, passQuery, materialDocQuery,
    inspectionQuery, requisitionQuery, inboundQuery, outboundQuery,
  ]
  const loading = queries.some((query) => query.loading)
  const hasError = queries.some((query) => Boolean(query.error))
  const reloadAll = () => { for (const query of queries) query.reload() }

  const flow = asObject(flowQuery.data)
  const sales = flow ? asObject(flow.sales) : null
  const purchase = flow ? asObject(flow.purchase) : null
  const dashboard = asObject(dashboardQuery.data)
  const counts = countsOf(dashboard, bootstrap)
  const kpi = dashboard ? (asObject(dashboard.kpi) || {}) : {}

  const chains = [
    buildChain({
      title: '销售到回款',
      icon: 'shopping-cart',
      description: '接单后安排生产或备货，发货出库、开票并跟踪回款。',
      steps: [
        { label: '销售订单', page: 'sales-orders', kind: 'pending', hint: '待确认', value: stageCount(sales, ['confirm']) },
        { label: '生产工单', page: 'work-orders', kind: 'pending', hint: '待生成', value: stageCount(sales, ['work-order', 'work_order']) },
        { label: '领料', page: 'material-docs', kind: 'total', value: totalOf(materialDocQuery) },
        { label: '报工/过站', page: 'mes-report', kind: 'total', value: totalOf(passQuery) },
        { label: '完工入库', page: 'work-orders', kind: 'none', value: null },
        { label: '发货通知', page: 'sales-deliveries', kind: 'pending', hint: '待发货', value: stageCount(sales, ['delivery']) },
        { label: '销售出库', page: 'sales-outbounds', kind: 'pending', hint: '待出库', value: stageCount(sales, ['outbound']) },
        { label: '销售发票', page: 'sales-invoices', kind: 'pending', hint: '待开票', value: stageCount(sales, ['invoice']) },
        { label: '应收', page: 'receivables', kind: 'total', value: countOf(counts, 'receivables') },
        { label: '收款', page: 'receipts', kind: 'pending', hint: '待收款', value: stageCount(sales, ['receipt']) },
      ],
    }),
    buildChain({
      title: '采购到付款',
      icon: 'clipboard',
      description: '从采购申请、订单、到货检验与入库，到发票应付与付款。',
      steps: [
        { label: '采购申请', page: 'purchase-requisitions', kind: 'pending', hint: '待提交', value: totalOf(requisitionQuery) },
        { label: '采购订单', page: 'purchase-orders', kind: 'pending', hint: '待确认', value: stageCount(purchase, ['confirm']) },
        { label: '收检', page: 'inspections', kind: 'pending', hint: '待检验', value: totalOf(inspectionQuery) },
        { label: '采购入库', page: 'purchase-inbounds', kind: 'pending', hint: '待入库', value: stageCount(purchase, ['inbound']) },
        { label: '采购发票', page: 'purchase-invoices', kind: 'pending', hint: '待开票', value: stageCount(purchase, ['invoice']) },
        { label: '应付', page: 'payables', kind: 'total', value: countOf(counts, 'payables') },
        { label: '付款', page: 'payments', kind: 'pending', hint: '待付款', value: stageCount(purchase, ['payment']) },
      ],
    }),
    buildChain({
      title: '生产到入库',
      icon: 'factory',
      description: '下达工单、领料报工，完工后办理成品入库。',
      steps: [
        { label: '生产工单', page: 'work-orders', kind: 'total', value: totalOf(workOrderQuery) },
        { label: '领料', page: 'material-docs', kind: 'total', value: totalOf(materialDocQuery) },
        { label: '报工/过站', page: 'mes-report', kind: 'total', value: totalOf(passQuery) },
        { label: '完工入库', page: 'work-orders', kind: 'none', value: null },
      ],
    }),
    buildChain({
      title: '生产质量',
      icon: 'shield',
      description: '工单执行中的报工过站、检验判定与完工确认。',
      steps: [
        { label: '工单', page: 'work-orders', kind: 'total', value: totalOf(workOrderQuery) },
        { label: '报工', page: 'mes-report', kind: 'total', value: totalOf(passQuery) },
        { label: '检验', page: 'inspections', kind: 'pending', hint: '待检验', value: totalOf(inspectionQuery) },
        { label: '完工', page: 'mes-orders', kind: 'none', value: null },
      ],
    }),
    buildChain({
      title: '库存进销存',
      icon: 'box',
      description: '其他出入库单据过账后形成结存，关注待处理单据。',
      steps: [
        { label: '入库', page: 'inventory-in', kind: 'pending', hint: '待过账', value: totalOf(inboundQuery) },
        { label: '出库', page: 'inventory-out', kind: 'pending', hint: '待过账', value: totalOf(outboundQuery) },
        { label: '结存', page: 'inventory-stock', kind: 'money', value: numeric(kpi.inventory) },
      ],
    }),
    buildChain({
      title: '财务结转',
      icon: 'wallet',
      description: '业务单据过账生成凭证，审核记账后出具财务报表。',
      steps: [
        { label: '业务过账', page: 'business-finance', kind: 'none', value: null },
        { label: '凭证审核', page: 'voucher-audit', kind: 'pending', hint: '待审核', value: todoValue(dashboard, 'voucher_draft') },
        { label: '凭证过账', page: 'vouchers', kind: 'pending', hint: '待过账', value: todoValue(dashboard, 'voucher_audited') },
        { label: '报表', page: 'balance-sheet', kind: 'none', value: null },
      ],
    }),
  ]

  return (
    <div>
      <PageHeader
        title="流程向导"
        subtitle="销售、计划、采购、生产、质量、库存与财务的主链路与跨模块串联"
        actions={(
          <>
            <Button icon="refresh" busy={loading} onClick={reloadAll}>刷新</Button>
            <Button variant="primary" icon="link" onClick={() => navigate('order-flow')}>订单流程</Button>
          </>
        )}
      />
      {hasError ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="alert-circle" size={14} />
          <span style={{ flex: '1 1 auto' }}>部分统计接口暂不可用，对应数量显示为「—」；其他链路与页面跳转不受影响。</span>
          <Button size="xs" variant="outline" onClick={reloadAll}>重试</Button>
        </div>
      ) : null}

      <Section
        title="大模块串联"
        icon="link"
        extra={<span className="erp-muted erp-small">点击模块进入对应单据，下方为跨模块数据流</span>}
        style={{ marginBottom: 12 }}
      >
        <ModuleChain navigate={navigate} />
      </Section>

      <div className="erp-small erp-muted" style={{ margin: '2px 0 8px' }}>
        主业务链路：链路说明与「去处理」在上，环节轨道通栏等宽排布；点击环节进入对应页面。
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {chains.map((chain) => <ChainRow key={chain.title} chain={chain} navigate={navigate} />)}
      </div>

      <div style={{ marginTop: 14 }}>
        <Section title="跨模块串联" icon="layers" extra={<span className="erp-muted erp-small">从业务单据到库存、质量与财务的流转说明</span>}>
          <div className="erp-guide-relations">
            {RELATIONS.map((relation) => <RelationCard key={relation.title} relation={relation} navigate={navigate} />)}
          </div>
        </Section>
      </div>

      <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
        数量口径：订单流程按当前阶段待办统计；生产工单、领料与过站为累计单据数；库存结存为移动加权平均金额。
        数据来自只读汇总接口，进入对应页面后即可继续处理；看板与勾稽差异请到「财务 · 业财一体」核对。
      </div>
    </div>
  )
}
