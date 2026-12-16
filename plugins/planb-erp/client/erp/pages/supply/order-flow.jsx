/**
 * 订单流程：销售 / 采购订单从确认、生产/入库、出库/开票到收付款的金蝶式下推视图。
 *
 * 列表取 /flow/orders，KPI 取 /flow/summary，详情取 /flow/orders/:type/:id；
 * 下推统一走 /flow/orders/:type/:id/push，由宿主调用既有销售、采购、生产与应收应付服务，
 * 页面只负责选择、确认与结果提示，不直接写业务表，保证库存与凭证勾稽仍由服务端负责。
 */
import { useState } from 'react'
import { setEntityFocus } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionColumns, Drawer, ErrorBlock, Kpi, PageHeader,
  Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, money, periodLabel, plain, qty, statusLabel, statusTone } from '../../format.js'

const TABS = [
  { key: 'sales', label: '销售履约' },
  { key: 'purchase', label: '采购履约' },
]

const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'confirmed', label: '已确认' },
  { value: 'closed', label: '已关闭' },
]

const DOC_TYPE_LABELS = {
  sales_order: '销售订单',
  sales_quotation: '销售报价单',
  sales_contract: '销售合同',
  purchase_order: '采购订单',
  purchase_requisition: '采购申请单',
  sales_delivery: '发货通知单',
  work_order: '生产工单',
  sales_outbound: '销售出库单',
  sales_invoice: '销售发票',
  sales_return: '销售退货',
  purchase_inbound: '采购入库单',
  purchase_invoice: '采购发票',
  purchase_return: '采购退货',
  receivable: '应收单',
  payable: '应付单',
  receipt: '收款单',
  payment: '付款单',
  voucher: '记账凭证',
}

const STEP_STATE_LABELS = {
  done: '已完成',
  active: '进行中',
  warning: '需关注',
  pending: '待处理',
}

const STEP_STATE_TONES = {
  done: 'success',
  active: 'accent',
  warning: 'amber',
  pending: 'neutral',
}

/** 订单整体下推状态：与宿主 push_status 对应，单据概要区展示。 */
const PUSH_STATE_META = {
  ready: { label: '可下推', tone: 'accent' },
  partial: { label: '部分下推', tone: 'amber' },
  done: { label: '已全部下推', tone: 'success' },
  waiting: { label: '待前置', tone: 'neutral' },
  draft: { label: '待过账', tone: 'amber' },
  blocked: { label: '已关闭', tone: 'neutral' },
}

function pushStateMeta(status) {
  return PUSH_STATE_META[String(status || '')] || { label: '待处理', tone: 'neutral' }
}

function stepStateLabel(state) {
  return STEP_STATE_LABELS[state] || '待处理'
}

function openDocDetail(type, id, number, navigate) {
  const page = DOC_PAGE[type]
  if (!page || !id || typeof navigate !== 'function') return false
  setEntityFocus({ page, type, id, number: number || '' })
  navigate(page)
  return true
}

function stepStateTone(state) {
  return STEP_STATE_TONES[state] || 'neutral'
}

function stepStateColor(state) {
  if (state === 'done') return 'var(--success)'
  if (state === 'active') return 'var(--accent)'
  if (state === 'warning') return 'var(--amber)'
  return 'var(--line-strong)'
}

function toneColor(tone) {
  if (tone === 'success') return 'var(--success)'
  if (tone === 'accent') return 'var(--accent)'
  if (tone === 'amber') return 'var(--amber)'
  if (tone === 'danger') return 'var(--danger)'
  return 'var(--ink-4)'
}

function docTypeLabel(type) {
  return DOC_TYPE_LABELS[String(type || '')] || ''
}

const DOC_PAGE = {
  sales_order: 'sales-orders', sales_quotation: 'sales-quotations', sales_contract: 'sales-contracts',
  sales_delivery: 'sales-deliveries', sales_outbound: 'sales-outbounds', sales_invoice: 'sales-invoices', receipt: 'receipts',
  purchase_order: 'purchase-orders', purchase_requisition: 'purchase-requisitions',
  purchase_inbound: 'purchase-inbounds', purchase_invoice: 'purchase-invoices', payment: 'payments',
  work_order: 'work-orders',
}

function docTitle(doc) {
  const label = docTypeLabel(doc.type)
  const number = doc.number || (doc.id === undefined || doc.id === null ? '' : '#' + doc.id)
  return (label ? label + ' ' : '') + (number || '单据')
}

/**
 * 宿主真实返回的 progress 是 0–100 的整数；这里额外兼容 0–1 的比例值，
 * 避免接口口径变化时进度条被放大或压扁。
 */
function progressPercent(progress, steps) {
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  const number = Number(progress)
  if (Number.isFinite(number) && number >= 0) {
    const percent = Number.isInteger(number) ? number : (number <= 1 ? number * 100 : number)
    return Math.max(0, Math.min(100, Math.round(percent)))
  }
  if (!list.length) return null
  const done = list.filter((step) => step.state === 'done').length
  return Math.round((done / list.length) * 100)
}

function findStepLabel(steps, key) {
  const list = Array.isArray(steps) ? steps : []
  const target = String(key || '')
  const found = list.find((step) => step && String(step.key) === target)
  return found && found.label ? found.label : ''
}

function pushIcon(step) {
  const key = String(step || '')
  if (key.includes('work')) return 'factory'
  if (key.includes('outbound')) return 'truck'
  if (key.includes('inbound')) return 'package'
  if (key.includes('invoice')) return 'receipt'
  if (key.includes('receipt')) return 'download'
  if (key.includes('payment')) return 'upload'
  if (key.includes('confirm')) return 'check-circle'
  return 'arrow-right'
}

/** 顶部步骤条：每个阶段一段色条，悬停可看阶段名称与状态。 */
function StepTrack(props) {
  const { steps, progress } = props || {}
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  if (!list.length) return <span className="erp-dim">—</span>
  const percent = progressPercent(progress, list)
  return (
    <div>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 2 }}
        title={list.map((step) => (step.label || '阶段') + '：' + stepStateLabel(step.state)).join('；')}
      >
        {list.map((step, index) => (
          <span
            key={(step.key || 'step') + '-' + index}
            aria-label={step.label ? step.label + ' ' + stepStateLabel(step.state) : undefined}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 999,
              background: stepStateColor(step.state),
              opacity: step.state === 'pending' ? 0.75 : 1,
            }}
          />
        ))}
      </div>
      {percent === null ? null : (
        <div className="erp-small erp-num" style={{ marginTop: 4, textAlign: 'right', color: 'var(--ink-3)' }}>{percent}%</div>
      )}
    </div>
  )
}

/** 详情里的阶段卡片：序号、状态与已生成单据数量。 */
function StepFlow(props) {
  const { steps } = props || {}
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  if (!list.length) return <div className="erp-small erp-muted">宿主未返回流程阶段信息。</div>
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {list.map((step, index) => {
        const state = step.state || 'pending'
        const docs = Array.isArray(step.docs) ? step.docs : []
        return (
          <div
            key={(step.key || 'step') + '-' + index}
            style={{
              flex: '1 1 160px',
              minWidth: 150,
              border: '1px solid var(--line)',
              borderRadius: 9,
              padding: '8px 10px',
              background: state === 'done' ? 'var(--surface-muted)' : 'var(--surface)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: '0 0 auto',
                  background: stepStateColor(state),
                  color: state === 'pending' ? 'var(--ink-3)' : '#fff',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {state === 'done' ? <Icon name="check" size={10} /> : index + 1}
              </span>
              <b style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {step.label || '阶段 ' + (index + 1)}
              </b>
            </div>
            <div className="erp-small" style={{ marginTop: 5, color: 'var(--ink-3)' }}>
              <span style={{ color: state === 'pending' ? 'var(--ink-3)' : stepStateColor(state) }}>{stepStateLabel(state)}</span>
              {docs.length ? ' · ' + docs.length + ' 张单据' : ''}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** 单据链路：按阶段分组列出已生成的下游单据。 */
function DocumentChain(props) {
  const { steps, navigate } = props || {}
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  const groups = list.filter((step) => Array.isArray(step.docs) && step.docs.length)
  if (!groups.length) {
    return <div className="erp-small erp-muted">该订单还没有生成下游单据；可使用上方「可下推动作」推进流程。</div>
  }
  return (
    <div>
      {groups.map((step, index) => (
        <div key={(step.key || 'step') + '-' + index} style={{ marginBottom: index === groups.length - 1 ? 0 : 8 }}>
          <div className="erp-row" style={{ marginBottom: 2 }}>
            <Badge tone={stepStateTone(step.state)}>{stepStateLabel(step.state)}</Badge>
            <b className="erp-small">{step.label || '阶段'}</b>
          </div>
          {step.docs.map((doc, docIndex) => (
            <div className="erp-list-row" key={(doc.type || 'doc') + '-' + (doc.id === undefined || doc.id === null ? docIndex : doc.id)}>
              <button
                type="button"
                className="erp-doc-link"
                onClick={() => openDocDetail(doc.type, doc.id, doc.number, navigate)}
                title={DOC_PAGE[doc.type] ? (docTypeLabel(doc.type) || '单据') + '详情' : undefined}
              >
                <b>{docTitle(doc)}</b>
                <span>{statusLabel(doc.status)}{doc.date ? ' · ' + date(doc.date) : ''}</span>
              </button>
              <div className="erp-num erp-small">{money(doc.amount)}</div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/** 流转时间线：按宿主返回顺序展示下推、审核、过账等节点。 */
function Timeline(props) {
  const { items, navigate } = props || {}
  const list = Array.isArray(items) ? items.filter(Boolean) : []
  if (!list.length) {
    return <div className="erp-small erp-muted">还没有流转记录；下推、审核或过账后，时间线会记录单据节点。</div>
  }
  return (
    <div>
      {list.map((item, index) => {
        const tone = item.status ? statusTone(item.status) : (String(item.kind || '').includes('push') ? 'accent' : 'neutral')
        const typeLabel = docTypeLabel(item.entity_type)
        return (
          <div key={index} style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '0 0 10px' }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: toneColor(tone), marginTop: 6, flex: '0 0 auto' }} />
              {index < list.length - 1 ? <span style={{ width: 1, flex: '1 1 auto', background: 'var(--line)', marginTop: 3 }} /> : null}
            </div>
            <div style={{ paddingBottom: index < list.length - 1 ? 10 : 0, minWidth: 0 }}>
              <div className="erp-row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="erp-doc-link"
                  onClick={() => openDocDetail(item.entity_type, item.entity_id, item.number, navigate)}
                  title={DOC_PAGE[item.entity_type] ? (docTypeLabel(item.entity_type) || '单据') + '详情' : undefined}
                >
                  <b style={{ fontSize: 12 }}>{item.title || '流程节点'}</b>
                </button>
                {item.number ? <span className="erp-doc-no">{item.number}</span> : null}
                {item.status ? <StatusBadge status={item.status} /> : null}
              </div>
              <div className="erp-small erp-muted">
                {dateTime(item.at)}
                {item.description ? ' · ' + item.description : ''}
                {typeLabel ? ' · ' + typeLabel : ''}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function lineColumnsOf(type) {
  const columns = [
    { key: 'seq', title: '行', width: 40, render: (row, index) => index + 1 },
    {
      key: 'material', title: '物料', width: 220,
      render: (row) => {
        const code = row.material_code || row.code || ''
        const name = row.material_name || row.name || ''
        const text = (code + ' ' + name).trim()
        return text || '—'
      },
    },
    { key: 'spec', title: '规格', width: 140, render: (row) => row.material_spec || row.spec || '—' },
    { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
    { key: 'qty', title: '数量', width: 90, align: 'right', render: (row) => qty(row.qty) },
    { key: 'price', title: '单价', width: 100, align: 'right', render: (row) => money(row.price) },
    { key: 'amount', title: '金额', width: 110, align: 'right', render: (row) => money(row.amount) },
    { key: 'tax_amount', title: '税额', width: 100, align: 'right', render: (row) => money(row.tax_amount) },
    { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  ]
  columns.push(type === 'purchase'
    ? { key: 'remaining_in_qty', title: '未入库', width: 86, align: 'right', render: (row) => qty(row.remaining_in_qty) }
    : { key: 'remaining_out_qty', title: '未出库', width: 86, align: 'right', render: (row) => qty(row.remaining_out_qty) })
  columns.push({ key: 'remaining_inv_qty', title: '未开票', width: 86, align: 'right', render: (row) => qty(row.remaining_inv_qty) })
  return columns
}

function sectionOf(summary, key) {
  if (!summary || typeof summary !== 'object') return null
  const value = summary[key]
  if (value && typeof value === 'object' && !Array.isArray(value)) return value
  return null
}

/** 汇总计数既可能是数字，也可能是 {count}/{pending}/{total} 对象，统一取数字。 */
function pendingCount(section, keys) {
  if (!section || typeof section !== 'object') return null
  for (const key of keys) {
    const value = section[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (value && typeof value === 'object') {
      if (typeof value.count === 'number') return value.count
      if (typeof value.pending === 'number') return value.pending
      if (typeof value.total === 'number') return value.total
    }
  }
  return 0
}

function sumCounts(values) {
  let total = null
  for (const value of values) {
    if (value === null || value === undefined) continue
    total = (total === null ? 0 : total) + Number(value || 0)
  }
  return total
}

function countText(value) {
  return value === null || value === undefined ? '—' : plain(value, 0)
}

const CONFIRM_KEYS = ['confirm', 'confirmed', 'confirming']
const WORK_ORDER_KEYS = ['work-order', 'work_order', 'workOrder', 'work-orders', 'production', 'produce']
const INBOUND_KEYS = ['inbound', 'purchase_inbound', 'receive', 'receiving']
const OUTBOUND_KEYS = ['outbound', 'sales_outbound', 'delivery', 'ship']
const INVOICE_KEYS = ['invoice', 'sales_invoice', 'purchase_invoice', 'invoicing']
const RECEIPT_KEYS = ['receipt', 'receipts', 'collection', 'receive_payment']
const PAYMENT_KEYS = ['payment', 'payments', 'pay']

export default function OrderFlowPage() {
  const { toast, confirm, navigate, bootstrap, currentPeriod } = useErp()
  const company = (bootstrap && bootstrap.company) || {}

  const [tab, setTab] = useState('sales')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [detail, setDetail] = useState(null)
  const [busyKey, setBusyKey] = useState('')

  const listQuery = useQuery('/flow/orders', { type: tab, q: search, status, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0

  const summaryQuery = useQuery('/flow/summary')
  const summaryData = summaryQuery.data
  const summaryRoot = summaryData && typeof summaryData === 'object'
    ? (summaryData.counts && typeof summaryData.counts === 'object' ? summaryData.counts : summaryData)
    : null
  const hasSummarySections = Boolean(summaryRoot && (sectionOf(summaryRoot, 'sales') || sectionOf(summaryRoot, 'purchase')))
  const needsTypedSummary = Boolean(summaryRoot) && !hasSummarySections
  const salesSummaryQuery = useQuery('/flow/summary', { type: 'sales' }, { enabled: needsTypedSummary })
  const purchaseSummaryQuery = useQuery('/flow/summary', { type: 'purchase' }, { enabled: needsTypedSummary })

  const typedSalesPart = salesSummaryQuery.data
    ? (sectionOf(salesSummaryQuery.data, 'sales') || salesSummaryQuery.data)
    : null
  const typedPurchasePart = purchaseSummaryQuery.data
    ? (sectionOf(purchaseSummaryQuery.data, 'purchase') || purchaseSummaryQuery.data)
    : null
  const salesPart = sectionOf(summaryRoot, 'sales') || typedSalesPart
  const purchasePart = sectionOf(summaryRoot, 'purchase') || typedPurchasePart

  const confirmSales = pendingCount(salesPart, CONFIRM_KEYS)
  const confirmPurchase = pendingCount(purchasePart, CONFIRM_KEYS)
  const workSales = pendingCount(salesPart, WORK_ORDER_KEYS)
  const inboundPurchase = pendingCount(purchasePart, INBOUND_KEYS)
  const outboundSales = pendingCount(salesPart, OUTBOUND_KEYS)
  const invoiceSales = pendingCount(salesPart, INVOICE_KEYS)
  const invoicePurchase = pendingCount(purchasePart, INVOICE_KEYS)
  const receiptSales = pendingCount(salesPart, RECEIPT_KEYS)
  const paymentPurchase = pendingCount(purchasePart, PAYMENT_KEYS)

  const kpiConfirm = sumCounts([confirmSales, confirmPurchase])
  const kpiProduce = sumCounts([workSales, inboundPurchase])
  const kpiOutbound = sumCounts([outboundSales, invoiceSales, invoicePurchase])
  const kpiCollect = sumCounts([receiptSales, paymentPurchase])

  const detailQuery = useQuery(
    '/flow/orders/' + (detail ? detail.type + '/' + detail.id : ''),
    {},
    { enabled: Boolean(detail) },
  )
  const detailData = detailQuery.data || null
  const detailRow = detailData
    ? (detailData.row && typeof detailData.row === 'object' && !Array.isArray(detailData.row) ? detailData.row : detailData)
    : null
  const detailLines = detailData && Array.isArray(detailData.lines) ? detailData.lines : []
  const detailTimeline = detailData && Array.isArray(detailData.timeline) ? detailData.timeline : []
  const detailSteps = detailRow && Array.isArray(detailRow.steps) ? detailRow.steps : []
  const detailType = detailRow
    ? (detailRow.type || (detail && detail.type) || tab)
    : (detail ? detail.type : tab)
  const detailClosed = Boolean(detailRow && detailRow.status === 'closed')
  // 来源单据（父级）：document_links 中方向为 up 的一端；销售 / 采购订单通常没有上游
  const detailLinks = detailData && Array.isArray(detailData.links) ? detailData.links : []
  const detailUpstream = detailLinks.filter((link) => link && link.direction === 'up')
  const detailPushState = pushStateMeta(detailRow && detailRow.push_status)

  let detailPushes = detailData && Array.isArray(detailData.available_pushes) ? detailData.available_pushes : []
  if (!detailPushes.length && detailRow && detailRow.next_step) {
    detailPushes = [{
      step: detailRow.next_step,
      label: findStepLabel(detailSteps, detailRow.next_step) || '推进流程',
      enabled: !detailClosed,
      reason: detailClosed ? '订单已关闭，不能再推进' : '',
    }]
  }
  const disabledPushes = detailPushes.filter((item) => item && item.enabled !== true)

  const reloadAll = () => {
    listQuery.reload()
    summaryQuery.reload()
  }

  const changeTab = (value) => {
    setTab(value)
    setPage(1)
  }

  const reload = () => {
    reloadAll()
    if (detail) detailQuery.reload()
  }

  const runPush = async (type, id, step, label) => {
    if (!step) {
      toast('当前订单没有可推进的下一步', 'warning')
      return
    }
    const isConfirm = String(step).includes('confirm')
    const ok = await confirm({
      title: isConfirm ? '确认订单' : '推进订单流程',
      description: isConfirm
        ? '确认后订单状态变为「已确认」，之后才能继续下推生产/入库、出库/开票与收付款。'
        : '将调用现有销售 / 采购服务生成「' + (label || '下游单据') + '」草稿，并登记单据链路；草稿仍需在对应页面审核或过账。',
      confirmText: isConfirm ? '确认订单' : '生成下游草稿',
    })
    if (!ok) return
    const key = type + '-' + id + '-' + step
    setBusyKey(key)
    try {
      const result = await api.post('/flow/orders/' + type + '/' + id + '/push', { step })
      const created = result && Array.isArray(result.created) ? result.created : []
      if (created.length) {
        toast('已生成：' + created.map((item) => {
          const typeLabel = docTypeLabel(item.type) || '单据'
          const number = item.number || (item.id === undefined ? '' : '#' + item.id)
          return typeLabel + ' ' + number
        }).join('、'), 'success')
      } else {
        const next = result && result.row ? result.row : null
        toast('流程已推进' + (next && next.step_label ? '，当前阶段：' + next.step_label : ''), 'success')
      }
      reloadAll()
      if (detail) detailQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '下推失败，请稍后重试', 'danger')
    } finally {
      setBusyKey('')
    }
  }

  const columns = [
    { key: 'number', title: '单号', width: 138, render: (row) => <span className="erp-strong">{row.number || '—'}</span> },
    { key: 'date', title: '日期', width: 96, optional: true, render: (row) => date(row.date) },
    {
      key: 'party_name', title: tab === 'sales' ? '客户' : '供应商', width: 190,
      render: (row) => (row.party_name ? <span title={row.party_name}>{row.party_name}</span> : <span className="erp-dim">—</span>),
    },
    { key: 'amount', title: '金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
    {
      key: 'step_label', title: '当前阶段', width: 132, optional: true,
      render: (row) => (
        <span title={row.step_label || row.step || ''}>
          <Badge tone={row.complete || row.status === 'closed' || (row.step && String(row.step).includes('confirm')) ? 'neutral' : 'accent'}>
            {row.step_label || '—'}
          </Badge>
        </span>
      ),
    },
    { key: 'progress', title: '流程进度', width: 150, minWidth: 160, render: (row) => <StepTrack steps={row.steps} progress={row.progress} /> },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 112, align: 'center',
      render: (row) => {
        const type = row.type || tab
        const nextStep = row.next_step || ''
        const nextLabel = row.next_label || findStepLabel(row.steps, nextStep)
        const closed = row.status === 'closed' || Boolean(row.complete)
        const items = [
          {
            key: 'view', icon: 'eye', label: '查看',
            onClick: () => setDetail({ type, id: row.id }),
          },
          {
            key: 'push', icon: pushIcon(nextStep), label: '推进',
            disabled: !nextStep || closed || Boolean(busyKey),
            onClick: () => runPush(type, row.id, nextStep, nextLabel),
          },
        ]
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const listError = listQuery.error
  const summaryError = summaryQuery.error
  const detailColumns = lineColumnsOf(detailType)
  const drawerTitle = detailRow ? detailRow.number || '订单流程详情' : '订单流程详情'
  const drawerSubtitle = detailRow
    ? (detailRow.party_name || '—')
      + ' · ' + date(detailRow.date)
      + ' · 金额 ' + money(detailRow.amount)
      + ' · ' + statusLabel(detailRow.status)
      + ' · 当前阶段 ' + (detailRow.step_label || '—')
    : (detail ? '正在读取' + (detailType === 'purchase' ? '采购' : '销售') + '订单流程…' : '')

  return (
    <div>
      <PageHeader
        title="订单流程"
        subtitle={(company.short_name || company.name || '本公司') + ' · ' + periodLabel(currentPeriod) + ' · 销售 / 采购从订单到收款 / 付款的金蝶式下推'}
        actions={<Button icon="refresh" onClick={reload}>刷新</Button>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi
          label="待确认"
          value={countText(kpiConfirm)}
          icon="clock"
          foot={<span>销售 {countText(confirmSales)} · 采购 {countText(confirmPurchase)}</span>}
        />
        <Kpi
          label="待生产 / 入库"
          value={countText(kpiProduce)}
          icon="factory"
          foot={<span>销售待生产 {countText(workSales)} · 采购待入库 {countText(inboundPurchase)}</span>}
        />
        <Kpi
          label="待出库 / 开票"
          value={countText(kpiOutbound)}
          icon="truck"
          tone="warn"
          foot={<span>销售待出库/开票 {countText(sumCounts([outboundSales, invoiceSales]))} · 采购待开票 {countText(invoicePurchase)}</span>}
        />
        <Kpi
          label="待收款 / 付款"
          value={countText(kpiCollect)}
          icon="wallet"
          tone="accent"
          foot={<span>销售待收款 {countText(receiptSales)} · 采购待付款 {countText(paymentPurchase)}</span>}
        />
      </div>

      {summaryError ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="alert-circle" size={14} />
          <span>流程汇总暂不可用（{summaryError.message || '接口未返回'}），KPI 显示为 —；列表与下推不受影响。</span>
        </div>
      ) : null}

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={TABS} value={tab} onChange={changeTab} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput
              value={keyword}
              placeholder="搜索单号、客户 / 供应商或备注"
              onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
            />
            <Select
              size="sm"
              value={status}
              options={STATUS_OPTIONS}
              onChange={(event) => { setStatus(event.target.value); setPage(1) }}
            />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张</span>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      {listError ? <ErrorBlock error={listError} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey={(row) => (row.type || tab) + '-' + row.id}
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => setDetail({ type: row.type || tab, id: row.id })}
          footer={total > 0 ? (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            />
          ) : undefined}
          emptyTitle={'没有匹配的' + (tab === 'sales' ? '销售' : '采购') + '订单流程'}
          emptyDescription="调整搜索、状态或切换页签；订单确认后即可在详情中下推生产/入库、出库/开票与收付款。"
          emptyAction={(
            <Button size="sm" icon="arrow-right" onClick={() => navigate(tab === 'sales' ? 'sales-orders' : 'purchase-orders')}>
              去{tab === 'sales' ? '销售订单' : '采购订单'}
            </Button>
          )}
        />
      )}

      <Drawer
        open={Boolean(detail)}
        width="xl"
        title={drawerTitle}
        subtitle={drawerSubtitle}
        onClose={() => setDetail(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetail(null)}>关闭</Button>
            <Button icon="refresh" onClick={() => detailQuery.reload()}>刷新链路</Button>
          </>
        )}
      >
        {detailQuery.error ? (
          <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} />
        ) : !detailRow && detailQuery.loading ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取订单流程…</div>
        ) : detailRow ? (
          <>
            {detailClosed ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
                <Icon name="lock" size={14} />
                <span>订单已关闭，只能查看流程与单据链路，不能再下推。</span>
              </div>
            ) : null}
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>单据概要</div>
            <DescriptionColumns total={4} items={[
              { label: '单号', value: detailRow.number || '—' },
              { label: '单据日期', value: date(detailRow.date) },
              { label: detailType === 'purchase' ? '供应商' : '客户', value: detailRow.party_name || '—' },
              { label: '价税合计', value: <b className="erp-num">{money(detailRow.amount)}</b> },
              { label: '单据状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '当前阶段', value: detailRow.step_label || '—' },
              { label: '下推状态', value: <Badge tone={detailPushState.tone}>{detailPushState.label}</Badge> },
              { label: '明细行数', value: (Number(detailRow.line_count) || detailLines.length) + ' 行' },
            ]} />

            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <div className="erp-small erp-strong">来源单据（父级）</div>
              <span className="erp-small erp-muted">{detailUpstream.length ? '共 ' + detailUpstream.length + ' 张' : '上游来源'}</span>
            </div>
            {detailUpstream.length ? (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {detailUpstream.map((doc, index) => (
                  <div className="erp-list-row" key={(doc.type || 'doc') + '-' + (doc.id === undefined || doc.id === null ? index : doc.id)}>
                    <button
                      type="button"
                      className="erp-doc-link"
                      disabled={!DOC_PAGE[doc.type]}
                      onClick={() => openDocDetail(doc.type, doc.id, doc.number, navigate)}
                      title={DOC_PAGE[doc.type] ? (docTypeLabel(doc.type) || '单据') + '详情' : '该单据类型暂未接入详情页'}
                    >
                      <b>{docTitle(doc)}</b>
                      <span>
                        {[statusLabel(doc.status), doc.date ? date(doc.date) : '', DOC_PAGE[doc.type] ? '' : '不可跳转'].filter(Boolean).join(' · ')}
                      </span>
                    </button>
                    <div className="erp-num erp-small">{money(doc.amount)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="erp-small erp-muted">
                {detailType === 'purchase' ? '采购订单' : '销售订单'}是业务流程起点，没有来源单据；
                需要继续追溯时，可在对应单据的「联查」抽屉中查看完整上下游链路。
              </div>
            )}

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>流程阶段</div>
            <StepFlow steps={detailSteps} />

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>可下推动作</div>
            {detailPushes.length ? (
              <div className="erp-row">
                {detailPushes.map((action, index) => {
                  const step = action && action.step
                  const label = (action && action.label) || '推进'
                  const key = detailType + '-' + (detailRow.id === undefined ? '' : detailRow.id) + '-' + (step || index)
                  const enabled = Boolean(action && action.enabled) && !detailClosed
                  const blocked = Boolean(busyKey) && busyKey !== key
                  return (
                    <Button
                      key={key}
                      icon={pushIcon(step)}
                      variant={enabled ? 'primary' : 'secondary'}
                      disabled={!enabled || blocked}
                      busy={busyKey === key}
                      title={!enabled ? (action && action.reason ? action.reason : '当前不可下推') : label}
                      onClick={() => runPush(detailType, detailRow.id, step, label)}
                    >
                      {label}
                    </Button>
                  )
                })}
              </div>
            ) : <div className="erp-small erp-muted">当前没有可下推动作。</div>}
            {disabledPushes.length ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 8 }}>
                <Icon name="info" size={13} />
                <span>
                  暂不可下推：
                  {disabledPushes.map((action) => (action.label || action.step || '动作') + '（' + (action.reason || '条件未满足') + '）').join('；')}
                </span>
              </div>
            ) : null}

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>单据链路</div>
            <DocumentChain steps={detailSteps} navigate={navigate} />

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>流转时间线</div>
            <Timeline items={detailTimeline} navigate={navigate} />

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>订单明细（{detailLines.length} 行）</div>
            <DataTable
              dense
              rows={detailLines}
              rowKey="id"
              columns={detailColumns}
              loading={false}
              emptyTitle="没有订单明细"
              emptyDescription="宿主未返回明细行，或该订单没有明细数据。"
            />
          </>
        ) : (
          <ErrorBlock error="未返回订单流程数据" onRetry={() => detailQuery.reload()} />
        )}
      </Drawer>
    </div>
  )
}
