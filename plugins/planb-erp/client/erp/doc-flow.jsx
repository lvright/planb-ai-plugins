/**
 * 单据联查抽屉：从任意业务单据查看上下游链路。
 *
 * 销售 / 采购订单优先走 /flow/orders/:type/:id：展示流程阶段、时间线与可下推动作
 * （含每个动作的业务状态与可下推 / 已下推数量）；其余可追溯单据走 /trace/entity：
 * 展示实体摘要、上查 / 下查关联单据与时间线。下游单据可点击打开对应列表页，优先交给
 * 宿主页面的 onOpenDocument 处理导航与详情定位，未传时退回组件内置的 navigate + focus；
 * 未登记列表页的单据类型保留摘要但禁用点击并说明原因。组件只负责查询、分组与导航，
 * 写操作全部由宿主服务校验，避免界面绕过业务规则。
 */
import { useEffect, useState } from 'react'
import { api } from './api.js'
import { setEntityFocus } from './focus.js'
import { useQuery } from './hooks.js'
import {
  Badge, Button, Checkbox, ConfirmDialog, DataTable, DescriptionColumns, DescriptionList, Drawer, EmptyState,
  ErrorBlock, Input, LoadingBlock, Modal, Section, StatusBadge,
} from './ui.jsx'
import { Icon } from './icons.jsx'
import { ApprovalInlinePanel } from './approval-flow.jsx'
import { date, dateTime, money, plain, qty, statusLabel } from './format.js'

/** 订单类单据类型 → 流程接口的 sales / purchase 口径。 */
const ORDER_FLOW_TYPES = { sales_order: 'sales', purchase_order: 'purchase' }

/** 数量输入回填：保留两位小数，避免浮点尾差出现在输入框。 */
function roundDisplay(value) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0
}

/** 下推数量口径：不同动作对应订单行上的累计 / 剩余字段。 */
const PUSH_LINE_SPECS = {
  'work-order': { pushed: 'pushed_work_qty', remaining: 'remaining_work_qty', label: '生产工单' },
  delivery: { pushed: 'pushed_out_qty', remaining: 'remaining_out_qty', label: '发货通知' },
  outbound: { pushed: 'pushed_out_qty', remaining: 'remaining_out_qty', label: '销售出库' },
  invoice: { pushed: 'pushed_inv_qty', remaining: 'remaining_inv_qty', label: '发票' },
  inbound: { pushed: 'pushed_in_qty', remaining: 'remaining_in_qty', label: '采购入库' },
}

const DOC_TYPE_LABELS = {
  material: '物料',
  bom: '物料清单',
  work_order: '生产工单',
  mes_report: '报工单',
  mes_quality_event: '质量事件',
  quality_inspection: '质检单',
  inspection: '质检单',
  mes_shipment: '发货单',
  shipment: '发货单',
  sales_order: '销售订单',
  sales_quotation: '销售报价单',
  sales_contract: '销售合同',
  purchase_order: '采购订单',
  purchase_requisition: '采购申请单',
  sales_delivery: '发货通知单',
  sales_outbound: '销售出库单',
  purchase_inbound: '采购入库单',
  sales_invoice: '销售发票',
  purchase_invoice: '采购发票',
  sales_return: '销售退货',
  purchase_return: '采购退货',
  receivable: '应收单',
  payable: '应付单',
  receipt: '收款单',
  payment: '付款单',
  voucher: '记账凭证',
  inventory_bill: '库存单据',
}

/** 可跳转的实体类型 → 页面路由 id；未登记的类型只展示，不提供跳转。 */
const DOC_PAGES = {
  material: 'materials',
  bom: 'boms',
  work_order: 'work-orders',
  mes_report: 'mes-report',
  mes_quality_event: 'mes-quality',
  quality_inspection: 'inspections',
  inspection: 'inspections',
  mes_shipment: 'mes-fulfillment',
  shipment: 'mes-fulfillment',
  sales_order: 'sales-orders',
  sales_quotation: 'sales-quotations',
  sales_contract: 'sales-contracts',
  purchase_order: 'purchase-orders',
  purchase_requisition: 'purchase-requisitions',
  sales_delivery: 'sales-deliveries',
  sales_outbound: 'sales-outbounds',
  purchase_inbound: 'purchase-inbounds',
  sales_invoice: 'sales-invoices',
  purchase_invoice: 'purchase-invoices',
  sales_return: 'sales-returns',
  purchase_return: 'purchase-returns',
  receivable: 'receivables',
  payable: 'payables',
  receipt: 'receipts',
  payment: 'payments',
  voucher: 'vouchers',
}

const DOC_TYPE_TONES = {
  sales_order: 'accent',
  work_order: 'amber',
  mes_report: 'amber',
  sales_outbound: 'sky',
  purchase_order: 'sky',
  purchase_inbound: 'sky',
  sales_invoice: 'violet',
  purchase_invoice: 'violet',
  receivable: 'amber',
  payable: 'amber',
  receipt: 'success',
  payment: 'success',
  sales_return: 'danger',
  purchase_return: 'danger',
  inspection: 'amber',
  quality_inspection: 'amber',
  mes_quality_event: 'danger',
}

/**
 * 业务链阶段序号：只用来判断上查 / 下查方向，不参与流程进度计算。
 * 物料、BOM、质检、质量事件跨多条链路，统一归入“关联单据”。
 */
const CHAIN_RANKS = {
  sales: {
    sales_quotation: 5,
    sales_contract: 6,
    sales_order: 10,
    work_order: 20,
    sales_delivery: 22,
    mes_report: 25,
    sales_outbound: 30,
    shipment: 35,
    mes_shipment: 35,
    sales_invoice: 40,
    receivable: 50,
    receipt: 60,
    sales_return: 70,
  },
  purchase: {
    purchase_requisition: 5,
    purchase_order: 10,
    purchase_inbound: 20,
    purchase_invoice: 40,
    payable: 50,
    payment: 60,
    purchase_return: 70,
  },
}

const STEP_STATES = {
  done: { label: '已完成', tone: 'success', color: 'var(--success)' },
  active: { label: '进行中', tone: 'accent', color: 'var(--accent)' },
  warning: { label: '需关注', tone: 'amber', color: 'var(--amber)' },
  pending: { label: '待处理', tone: 'neutral', color: 'var(--line-strong)' },
}

/** 单个下推动作的业务状态：与宿主 available_pushes[].status 对应。 */
const PUSH_STATUS_META = {
  ready: { label: '可下推', tone: 'accent' },
  done: { label: '已完成', tone: 'success' },
  skipped: { label: '无需下推', tone: 'neutral' },
  waiting: { label: '待前置', tone: 'neutral' },
  draft: { label: '存在草稿', tone: 'amber' },
  blocked: { label: '已关闭', tone: 'neutral' },
}

/** 订单整体下推状态：与宿主 push_status 对应，列表与详情共用同一套文案。 */
const PUSH_STATE_META = {
  ready: { label: '可下推', tone: 'accent' },
  partial: { label: '部分下推', tone: 'amber' },
  done: { label: '已全部下推', tone: 'success' },
  waiting: { label: '待前置', tone: 'neutral' },
  draft: { label: '待过账', tone: 'amber' },
  blocked: { label: '已关闭', tone: 'neutral' },
}

const PUSH_STEP_ICONS = {
  confirm: 'check-circle',
  'work-order': 'factory',
  inbound: 'package',
  outbound: 'truck',
  invoice: 'receipt',
  receipt: 'download',
  payment: 'upload',
}

const AMOUNT_META_KEYS = ['价税合计', '金额', '余额', '合计', '数量']

function flowTypeOf(type) {
  return ORDER_FLOW_TYPES[String(type || '')] || ''
}

function docTypeLabel(type) {
  const key = String(type || '')
  return DOC_TYPE_LABELS[key] || key || '单据'
}

function docTypeTone(type) {
  return DOC_TYPE_TONES[String(type || '')] || 'neutral'
}

function pageOfDocType(type) {
  return DOC_PAGES[String(type || '')] || ''
}

function docIconOf(type) {
  const key = String(type || '')
  if (DOC_PAGES[key] === 'work-orders') return 'factory'
  if (key.includes('invoice')) return 'receipt'
  if (key.includes('receipt') || key.includes('payment')) return 'wallet'
  if (key.includes('inbound') || key.includes('outbound') || key.includes('shipment')) return 'truck'
  if (key.includes('order')) return 'clipboard'
  if (key === 'material' || key === 'bom') return 'box'
  return 'file-text'
}

function pushStepIcon(step) {
  const key = String(step || '')
  return PUSH_STEP_ICONS[key] || 'arrow-right'
}

function stepStateOf(state) {
  return STEP_STATES[String(state || '')] || STEP_STATES.pending
}

/** 兼容宿主 0–100 与 0–1 两种进度口径，缺失时按已完成阶段数推算。 */
function progressPercentOf(progress, steps) {
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  const number = Number(progress)
  if (Number.isFinite(number) && number >= 0) {
    const percent = Number.isInteger(number) ? number : (number <= 1 ? number * 100 : number)
    return Math.max(0, Math.min(100, Math.round(percent)))
  }
  if (!list.length) return 0
  const done = list.filter((step) => step.state === 'done').length
  return Math.round(done / list.length * 100)
}

function dateTextOf(value) {
  const text = String(value || '')
  if (!text) return ''
  return text.replace('T', ' ').slice(0, 10)
}

function chainOf(type) {
  const key = String(type || '')
  if (CHAIN_RANKS.sales[key] !== undefined) return 'sales'
  if (CHAIN_RANKS.purchase[key] !== undefined) return 'purchase'
  return ''
}

/**
 * 关联单据的上下游方向：同一条业务链按阶段序号比较；
 * 跨链、物料 / BOM / 质检等共享实体没有先后关系，归入关联单据。
 */
function directionOf(entityType, docType) {
  const chain = chainOf(entityType)
  if (!chain) return 'related'
  const ranks = CHAIN_RANKS[chain]
  const entityRank = ranks[String(entityType || '')]
  const docRank = ranks[String(docType || '')]
  if (entityRank === undefined || docRank === undefined) return 'related'
  if (docRank < entityRank) return 'up'
  if (docRank > entityRank) return 'down'
  return 'related'
}

function amountTextOf(node, meta) {
  if (node && node.amount !== undefined && node.amount !== null && node.amount !== '') {
    const number = Number(node.amount)
    if (Number.isFinite(number)) return money(number)
    return String(node.amount)
  }
  for (const key of AMOUNT_META_KEYS) {
    const value = meta[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return ''
}

/** 把流程接口的 docItems 与追溯接口的 docRef 统一成同一种展示结构。 */
function normalizeDoc(doc) {
  if (!doc) return null
  const type = String(doc.type || doc.entity_type || '')
  const meta = doc.meta && typeof doc.meta === 'object' && !Array.isArray(doc.meta) ? doc.meta : {}
  const id = doc.id !== undefined && doc.id !== null ? doc.id : (doc.entity_id !== undefined ? doc.entity_id : '')
  const subtitle = String(doc.subtitle || doc.description || '')
  let day = dateTextOf(doc.date)
  if (!day) {
    const matched = subtitle.match(/(\d{4}-\d{2}-\d{2})/)
    day = matched ? matched[1] : ''
  }
  return {
    id,
    type,
    typeLabel: doc.type_label || docTypeLabel(type),
    number: String(doc.number || ''),
    title: String(doc.title || ''),
    subtitle,
    status: String(doc.status || ''),
    date: day,
    amount: amountTextOf(doc, meta),
    pushQty: Number(doc.push_qty) || 0,
    pushAmount: Number(doc.push_amount) || 0,
    pushLineCount: Number(doc.push_line_count) || 0,
  }
}

/** 追溯 time_line 与流程 timeline 字段一致，统一取展示需要的字段。 */
function normalizeTimelineItem(item) {
  if (!item) return null
  return {
    at: String(item.at || ''),
    type: String(item.entity_type || item.kind || ''),
    title: String(item.title || ''),
    number: String(item.number || ''),
    status: String(item.status || ''),
    description: String(item.description || ''),
    entityId: item.entity_id === undefined || item.entity_id === null ? '' : item.entity_id,
  }
}

/** 追溯摘要与实体 meta 的键本身就是中文，直接转成描述列表；数组 / 对象跳过。 */
function summaryItemsOf(summary) {
  if (!summary || typeof summary !== 'object' || Array.isArray(summary)) return []
  const items = []
  for (const key of Object.keys(summary)) {
    const value = summary[key]
    if (value === undefined || value === null || value === '') continue
    if (typeof value === 'object') continue
    items.push({ label: key, value: typeof value === 'number' ? plain(value) : String(value) })
  }
  return items
}

function pushItemStatusMeta(status) {
  return PUSH_STATUS_META[String(status || '')] || { label: '待处理', tone: 'neutral' }
}

function pushStateMeta(status) {
  return PUSH_STATE_META[String(status || '')] || { label: '待处理', tone: 'neutral' }
}

/** 可下推 / 已下推 / 合计：数量类动作与收付款金额类动作分开展示。 */
function pushQuantityText(item) {
  if (!item || typeof item !== 'object') return ''
  const parts = []
  if (item.available_amount !== undefined && item.available_amount !== null) {
    parts.push('剩余 ' + money(item.available_amount))
    parts.push('累计已下推 ' + money(item.pushed_amount))
    parts.push('合计 ' + money(item.total_amount))
  } else if (item.total_qty !== undefined && item.total_qty !== null) {
    parts.push('剩余 ' + qty(item.available_qty))
    parts.push('累计已下推 ' + qty(item.pushed_qty))
    parts.push('合计 ' + qty(item.total_qty))
  }
  return parts.join(' · ')
}

/** 下推动作状态说明：数量与不可下推原因都要让用户看得到。 */
function pushMetricText(item) {
  if (!item) return ''
  return [pushQuantityText(item), item.enabled ? '' : item.reason].filter(Boolean).join(' · ')
}

function DocTypeBadge(props) {
  const { type, label } = props || {}
  return <Badge tone={docTypeTone(type)}>{label || docTypeLabel(type)}</Badge>
}

/**
 * 关联单据行：能映射到列表页的类型可点击跳转；未登记的类型保留摘要但禁用点击，
 * 并在 title 与右侧文案里说明原因，避免用户以为点不动是界面故障。
 */
function DocRow(props) {
  const { doc, onOpen } = props || {}
  if (!doc) return null
  const page = pageOfDocType(doc.type)
  const clickable = Boolean(page) && doc.id !== '' && doc.id !== undefined && doc.id !== null
  const hint = clickable ? '' : '该单据类型暂未接入详情页，只能查看摘要'
  const open = () => { if (clickable) onOpen(doc) }
  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? '打开' + doc.typeLabel + ' ' + (doc.number || '') : doc.typeLabel + ' 不可跳转'}
      aria-disabled={clickable ? undefined : true}
      title={clickable ? '打开' + doc.typeLabel + ' ' + (doc.number || '') : hint}
      onClick={clickable ? open : undefined}
      onKeyDown={clickable ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open() }
      } : undefined}
      style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 8px',
        borderBottom: '1px solid var(--line)', borderRadius: 6,
        cursor: clickable ? 'pointer' : 'not-allowed',
        opacity: clickable ? 1 : 0.72,
      }}
    >
      <span style={{ color: 'var(--ink-4)', display: 'inline-flex', flex: '0 0 auto' }}>
        <Icon name={docIconOf(doc.type)} size={15} />
      </span>
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        <div className="erp-row" style={{ gap: 6 }}>
          <DocTypeBadge type={doc.type} label={doc.typeLabel} />
          <b style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {doc.number || '未编号'}
          </b>
          {doc.status ? <StatusBadge status={doc.status} /> : null}
        </div>
        <div className="erp-small erp-muted" style={{ marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {[doc.date, doc.title || doc.subtitle].filter(Boolean).join(' · ') || '暂无摘要'}
        </div>
        {doc.pushQty > 0 || doc.pushAmount > 0 ? (
          <div className="erp-small erp-muted" style={{ marginTop: 2 }}>
            {'关联下推：' + (doc.pushQty > 0 ? qty(doc.pushQty) : '') +
              (doc.pushQty > 0 && doc.pushAmount > 0 ? ' · ' : '') +
              (doc.pushAmount > 0 ? money(doc.pushAmount) : '')}
            {doc.pushLineCount > 1 ? ' · ' + doc.pushLineCount + ' 行' : ''}
          </div>
        ) : null}
      </div>
      <div style={{ flex: '0 0 auto', textAlign: 'right' }}>
        {doc.amount ? <div className="erp-num erp-small erp-strong">{doc.amount}</div> : null}
        <span className="erp-small erp-muted">{clickable ? '查看 ›' : '不可跳转'}</span>
      </div>
    </div>
  )
}

/** 按单据类型分组展示一批关联单据，空组不渲染；columns>1 时按列宽均分排成网格。 */
function DocGroups(props) {
  const { docs = [], onOpen, columns = 1 } = props || {}
  const groups = new Map()
  for (const doc of docs) {
    if (!doc) continue
    if (!groups.has(doc.type)) groups.set(doc.type, [])
    groups.get(doc.type).push(doc)
  }
  if (!groups.size) return null
  const columnCount = Math.max(1, Number(columns) || 1)
  // 上查来源用两列网格，单据类型少时也不会被拉成整行；单列保持原来的纵向堆叠
  const groupStyle = columnCount > 1
    ? { display: 'grid', gridTemplateColumns: 'repeat(' + columnCount + ',minmax(0,1fr))', gap: 10, alignItems: 'start' }
    : { display: 'flex', flexDirection: 'column', gap: 10 }
  return (
    <div style={groupStyle}>
      {Array.from(groups.entries()).map(([type, list]) => (
        <div key={type || 'unknown'}>
          <div className="erp-row" style={{ gap: 6, marginBottom: 2 }}>
            <DocTypeBadge type={type} />
            <span className="erp-small erp-muted">共 {list.length} 张</span>
          </div>
          <div>
            {list.map((doc, index) => (
              <DocRow key={String(type) + '-' + String(doc.id) + '-' + index} doc={doc} onOpen={onOpen} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/** 流程阶段色条：每个阶段一段，悬停可看名称与状态。 */
function StageTrack(props) {
  const { steps, progress } = props || {}
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  if (!list.length) return <span className="erp-dim">—</span>
  const percent = progressPercentOf(progress, list)
  return (
    <div className="erp-row" style={{ gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flex: '1 1 220px' }}>
        {list.map((step, index) => (
          <span
            key={(step.key || 'step') + '-' + index}
            title={(step.label || '阶段') + '：' + stepStateOf(step.state).label}
            style={{
              flex: 1, height: 6, borderRadius: 999, background: stepStateOf(step.state).color,
              opacity: step.state === 'pending' ? 0.7 : 1,
            }}
          />
        ))}
      </div>
      <span className="erp-small erp-num erp-muted">{percent}%</span>
    </div>
  )
}

/** 阶段卡片：序号、状态与已生成单据数量。 */
function StageCards(props) {
  const { steps } = props || {}
  const list = Array.isArray(steps) ? steps.filter(Boolean) : []
  if (!list.length) return <div className="erp-small erp-muted">宿主未返回流程阶段信息。</div>
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {list.map((step, index) => {
        const state = stepStateOf(step.state)
        const docs = Array.isArray(step.docs) ? step.docs : []
        return (
          <div
            key={(step.key || 'stage') + '-' + index}
            style={{
              flex: '1 1 150px', minWidth: 140, border: '1px solid var(--line)', borderRadius: 9,
              padding: '8px 10px', background: step.state === 'done' ? 'var(--surface-muted)' : 'var(--surface)',
            }}
          >
            <div className="erp-row" style={{ gap: 6 }}>
              <span style={{
                width: 18, height: 18, borderRadius: 999, display: 'inline-flex', alignItems: 'center',
                justifyContent: 'center', flex: '0 0 auto', background: state.color,
                color: step.state === 'pending' ? 'var(--ink-3)' : '#fff', fontSize: 12, fontWeight: 600,
              }}>
                {step.state === 'done' ? <Icon name="check" size={10} /> : index + 1}
              </span>
              <b style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {step.label || '阶段 ' + (index + 1)}
              </b>
            </div>
            <div className="erp-small" style={{ marginTop: 5, color: 'var(--ink-3)' }}>
              <span style={{ color: step.state === 'pending' ? 'var(--ink-3)' : state.color }}>{state.label}</span>
              {docs.length ? ' · ' + docs.length + ' 张单据' : ''}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** 流程时间线：按宿主返回顺序逐节点展示，节点可跳转到对应单据页面。 */
function Timeline(props) {
  const { items = [], onOpen } = props || {}
  const list = items.filter(Boolean)
  if (!list.length) {
    return <div className="erp-small erp-muted">还没有流转记录；下推、审核或过账后，时间线会记录单据节点。</div>
  }
  return (
    <div>
      {list.map((item, index) => {
        const page = pageOfDocType(item.type)
        const clickable = Boolean(page) && item.entityId !== '' && item.entityId !== undefined && item.entityId !== null
        return (
          <div key={(item.type || 'node') + '-' + item.entityId + '-' + index} style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '0 0 10px' }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--accent)', marginTop: 6, flex: '0 0 auto' }} />
              {index < list.length - 1 ? <span style={{ width: 1, flex: '1 1 auto', background: 'var(--line)', marginTop: 3 }} /> : null}
            </div>
            <div style={{ paddingBottom: index < list.length - 1 ? 10 : 0, minWidth: 0 }}>
              <div className="erp-row" style={{ gap: 6 }}>
                <b style={{ fontSize: 12 }}>{item.title || '流程节点'}</b>
                {item.number ? <span className="erp-doc-no">{item.number}</span> : null}
                {item.status ? <StatusBadge status={item.status} /> : null}
                {clickable ? (
                  <button
                    type="button"
                    className="erp-row-text"
                    aria-label={'打开' + docTypeLabel(item.type) + (item.number ? ' ' + item.number : '')}
                    onClick={() => onOpen({ type: item.type, id: item.entityId, number: item.number })}
                  >查看</button>
                ) : null}
              </div>
              <div className="erp-small erp-muted">
                {dateTime(item.at)}
                {item.description ? ' · ' + item.description : ''}
                {item.type ? ' · ' + docTypeLabel(item.type) : ''}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function lineColumnsOf(flowType) {
  const columns = [
    { key: 'line_no', title: '行', width: 42, render: (row, index) => row.line_no || index + 1 },
    {
      key: 'material', title: '物料', width: 200,
      render: (row) => [row.material_code, row.material_name].filter(Boolean).join(' ') || '—',
    },
    { key: 'material_spec', title: '规格', width: 120, render: (row) => row.material_spec || row.spec || '—' },
    { key: 'unit', title: '单位', width: 52, render: (row) => row.unit || '—' },
    { key: 'qty', title: '数量', width: 76, align: 'right', render: (row) => qty(row.qty) },
    { key: 'price', title: '单价', width: 84, align: 'right', render: (row) => money(row.price) },
    { key: 'amount', title: '金额', width: 96, align: 'right', render: (row) => money(row.amount) },
    { key: 'tax_amount', title: '税额', width: 88, align: 'right', render: (row) => money(row.tax_amount) },
    { key: 'total', title: '价税合计', width: 100, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  ]
  if (flowType === 'purchase') {
    columns.push({ key: 'pushed_in_qty', title: '已入库', width: 72, align: 'right', render: (row) => qty(row.pushed_in_qty) })
    columns.push({ key: 'remaining_in_qty', title: '未入库', width: 72, align: 'right', render: (row) => qty(row.remaining_in_qty) })
  } else {
    columns.push({ key: 'pushed_work_qty', title: '已下达生产', width: 88, align: 'right', render: (row) => qty(row.pushed_work_qty) })
    columns.push({ key: 'remaining_work_qty', title: '未下达生产', width: 88, align: 'right', render: (row) => qty(row.remaining_work_qty) })
    columns.push({ key: 'pushed_out_qty', title: '已出库', width: 72, align: 'right', render: (row) => qty(row.pushed_out_qty) })
    columns.push({ key: 'remaining_out_qty', title: '未出库', width: 72, align: 'right', render: (row) => qty(row.remaining_out_qty) })
  }
  columns.push({ key: 'pushed_inv_qty', title: '已开票', width: 72, align: 'right', render: (row) => qty(row.pushed_inv_qty) })
  columns.push({ key: 'remaining_inv_qty', title: '未开票', width: 72, align: 'right', render: (row) => qty(row.remaining_inv_qty) })
  return columns
}

export function DocumentFlowDrawer(props) {
  const { open, type, id, onClose, navigate, onOpenDocument } = props || {}
  const flowType = flowTypeOf(type)
  const isFlow = Boolean(flowType)
  const hasTarget = Boolean(type) && id !== undefined && id !== null && id !== ''
  const flowQuery = useQuery(
    '/flow/orders/' + (flowType || 'sales') + '/' + (hasTarget ? id : ''),
    {},
    { enabled: Boolean(open && isFlow && hasTarget) },
  )
  const traceQuery = useQuery(
    '/trace/entity',
    { type, id },
    { enabled: Boolean(open && !isFlow && hasTarget) },
  )
  const activeQuery = isFlow ? flowQuery : traceQuery
  const [pushBusy, setPushBusy] = useState('')
  const [confirmAction, setConfirmAction] = useState(null)
  const [pushForm, setPushForm] = useState(null)
  const [pushResult, setPushResult] = useState(null)
  const [policyOpen, setPolicyOpen] = useState(false)
  const policyQuery = useQuery('/flow/push-policy', {}, { enabled: Boolean(open && policyOpen) })

  // 换单据或重新打开时清掉上一次的下推确认与结果提示，避免误导。
  useEffect(() => {
    setPushBusy('')
    setConfirmAction(null)
    setPushForm(null)
    setPushResult(null)
    setPolicyOpen(false)
  }, [type, id, open])

  /**
   * 打开关联单据：优先交给宿主页面的 onOpenDocument（页面负责跳转并写一次性详情定位），
   * 未传时退回组件内置的 navigate + focus；目标类型没有登记列表页时保持禁用。
   */
  const openDoc = (doc) => {
    if (!doc || typeof doc !== 'object') return false
    const docType = String(doc.type || '')
    const page = pageOfDocType(docType)
    const docId = doc.id === undefined || doc.id === null ? '' : doc.id
    if (!page || docId === '') return false
    if (typeof onClose === 'function') onClose()
    const payload = {
      type: docType,
      id: docId,
      number: String(doc.number || ''),
      page,
      label: doc.typeLabel || docTypeLabel(docType),
      status: String(doc.status || ''),
      date: String(doc.date || ''),
      amount: doc.amount === undefined || doc.amount === null ? '' : String(doc.amount),
    }
    if (typeof onOpenDocument === 'function') {
      onOpenDocument(payload)
      return true
    }
    if (typeof navigate !== 'function') return false
    setEntityFocus({ page, type: docType, id: docId, number: payload.number })
    navigate(page)
    return true
  }

  const flowData = isFlow && flowQuery.data && typeof flowQuery.data === 'object' ? flowQuery.data : null
  const flowRow = flowData && flowData.row && typeof flowData.row === 'object' ? flowData.row : null
  const flowSteps = flowRow && Array.isArray(flowRow.steps) ? flowRow.steps : []
  const flowLines = flowData && Array.isArray(flowData.lines) ? flowData.lines : []
  const flowTimeline = (flowData && Array.isArray(flowData.timeline) ? flowData.timeline : []).map(normalizeTimelineItem).filter(Boolean)
  let flowPushes = flowData && Array.isArray(flowData.available_pushes) ? flowData.available_pushes : []
  if (!flowPushes.length && flowRow && flowRow.next_step) {
    // 老版本宿主只给 next_step，这里补一个等价动作，保证下推入口不丢。
    const nextStep = String(flowRow.next_step)
    flowPushes = [{
      step: nextStep,
      label: flowRow.next_label || '推进流程',
      enabled: flowRow.status !== 'closed',
      status: flowRow.status === 'closed' ? 'blocked' : 'ready',
      reason: flowRow.status === 'closed' ? '订单已关闭，不能再推进' : '',
    }]
  }
  const flowClosed = Boolean(flowRow && flowRow.status === 'closed')
  // 可下推动作里的数量与状态：确认动作没有数量口径，单独排除
  const pushMetrics = flowPushes.filter((item) => item && item.step !== 'confirm')
  const flowPushState = pushStateMeta(flowRow && flowRow.push_status)
  // 下查关系以宿主 links 为准：links 已把 document_links 的另一端解析成目标单据类型与编号，
  // 步骤 docs 作为补充；按“类型:主键”去重，避免同一张单据出现两遍。
  const downstreamDocs = []
  const upstreamDocs = []
  const seenDocs = new Set()
  const pushDownDoc = (doc) => {
    if (!doc || !doc.type) return
    const key = String(doc.type) + ':' + String(doc.id)
    if (seenDocs.has(key)) {
      // 流程阶段与 links 会指向同一张下游单；用 links 的分批台账补全本次下推数量
      const existing = downstreamDocs.find((item) => String(item.type) + ':' + String(item.id) === key)
      if (existing && !existing.pushQty && !existing.pushAmount && (doc.pushQty || doc.pushAmount)) {
        existing.pushQty = doc.pushQty
        existing.pushAmount = doc.pushAmount
        existing.pushLineCount = doc.pushLineCount
      }
      return
    }
    seenDocs.add(key)
    downstreamDocs.push(doc)
  }
  for (const step of flowSteps) {
    const docs = Array.isArray(step.docs) ? step.docs : []
    for (const doc of docs) {
      const normalized = normalizeDoc(doc)
      if (normalized) pushDownDoc(normalized)
    }
  }
  const seenUpstream = new Set()
  for (const link of (flowData && Array.isArray(flowData.links) ? flowData.links : [])) {
    const normalized = normalizeDoc(link)
    if (!normalized || !normalized.type) continue
    if (link && link.direction === 'up') {
      const key = String(normalized.type) + ':' + String(normalized.id)
      if (seenUpstream.has(key)) continue
      seenUpstream.add(key)
      upstreamDocs.push(normalized)
    } else {
      pushDownDoc(normalized)
    }
  }

  const traceData = !isFlow && traceQuery.data && typeof traceQuery.data === 'object' ? traceQuery.data : null
  const traceEntity = traceData && traceData.entity && typeof traceData.entity === 'object' ? traceData.entity : null
  const traceSummary = traceData && traceData.summary && typeof traceData.summary === 'object' ? traceData.summary : {}
  const traceTimelineSource = traceData && Array.isArray(traceData.timeline) ? traceData.timeline : []
  const traceTimeline = traceTimelineSource.map(normalizeTimelineItem).filter(Boolean)
  const traceRelated = (traceData && Array.isArray(traceData.related) ? traceData.related : [])
    .map(normalizeDoc)
    .filter(Boolean)
  const traceGroups = { up: [], down: [], related: [] }
  for (const doc of traceRelated) {
    const direction = directionOf(traceEntity ? traceEntity.type : type, doc.type)
    traceGroups[direction].push(doc)
  }
  const traceSummaryItems = summaryItemsOf(traceSummary)
  const traceMetaItems = traceSummaryItems.length ? [] : summaryItemsOf(traceEntity ? traceEntity.meta : null)

  /** 打开下推表单：数量类动作逐行填本次数量，收付款类动作填本次金额。 */
  const requestPush = (action) => {
    if (!action || !action.step || action.enabled !== true || flowClosed) return
    const step = String(action.step)
    setPushResult(null)
    if (step.includes('confirm')) {
      setConfirmAction(action)
      return
    }
    if (step === 'receipt' || step === 'payment') {
      const available = Number(action.available_amount) || 0
      setPushForm({
        action, mode: 'amount', available,
        amount: String(roundDisplay(available)),
        pushedAmount: Number(action.pushed_amount) || 0,
        totalAmount: Number(action.total_amount) || 0,
        error: '',
      })
      return
    }
    const spec = PUSH_LINE_SPECS[step]
    if (!spec) {
      setConfirmAction(action)
      return
    }
    const rows = flowLines.map((line) => {
      const remaining = Math.max(0, Number(line[spec.remaining]) || 0)
      return {
        id: line.id,
        lineNo: line.line_no,
        material: [line.material_code, line.material_name].filter(Boolean).join(' ') || '—',
        spec: line.material_spec || line.spec || '',
        unit: line.unit || '',
        qty: Number(line.qty) || 0,
        pushed: Math.max(0, Number(line[spec.pushed]) || 0),
        remaining,
        input: String(roundDisplay(remaining)),
        selected: true,
      }
    }).filter((line) => line.remaining > 0)
    if (!rows.length) {
      setPushResult({ tone: 'warning', message: '该动作已经没有可下推数量，请刷新链路或先处理下游草稿。' })
      return
    }
    setPushForm({ action, mode: 'qty', spec, lines: rows, error: '' })
  }

  const submitPushForm = () => {
    if (!pushForm) return
    if (pushForm.mode === 'amount') {
      const amount = Number(pushForm.amount)
      if (!Number.isFinite(amount) || amount <= 0) {
        setPushForm({ ...pushForm, error: '本次金额必须大于 0。' })
        return
      }
      if (amount - pushForm.available > 0.004) {
        setPushForm({ ...pushForm, error: '本次金额不能超过剩余未核销金额。' })
        return
      }
      void runPush({ amount: Math.round(amount * 100) / 100 })
      return
    }
    const selected = pushForm.lines.filter((line) => line.selected)
    if (!selected.length) {
      setPushForm({ ...pushForm, error: '请至少勾选一行明细进行下推。' })
      return
    }
    const lines = selected
      .map((line) => ({ line_id: Number(line.id), qty: Number(line.input) }))
      .filter((line) => Number.isFinite(line.qty) && line.qty > 0)
    if (!lines.length) {
      setPushForm({ ...pushForm, error: '已勾选明细的本次下推数量必须大于 0。' })
      return
    }
    for (const line of selected) {
      const qtyValue = Number(line.input)
      if (!Number.isFinite(qtyValue) || qtyValue <= 0) {
        setPushForm({ ...pushForm, error: '已勾选的第 ' + line.lineNo + ' 行数量必须大于 0。' })
        return
      }
      if (qtyValue - line.remaining > 0.004) {
        setPushForm({ ...pushForm, error: '第 ' + line.lineNo + ' 行本次数量不能超过剩余 ' + line.remaining + '。' })
        return
      }
    }
    void runPush({ lines })
  }

  const updatePushLine = (index, patch) => {
    setPushForm((previous) => {
      if (!previous || previous.mode !== 'qty') return previous
      const lines = previous.lines.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line))
      return { ...previous, lines, error: '' }
    })
  }

  const setAllPushLines = (selected) => {
    setPushForm((previous) => {
      if (!previous || previous.mode !== 'qty') return previous
      return { ...previous, lines: previous.lines.map((line) => ({ ...line, selected })), error: '' }
    })
  }

  const fillPushLines = (fill) => {
    setPushForm((previous) => {
      if (!previous || previous.mode !== 'qty') return previous
      const lines = previous.lines.map((line) => ({
        ...line,
        input: fill === 'full' ? String(roundDisplay(line.remaining)) : '0',
      }))
      return { ...previous, lines, error: '' }
    })
  }

  const runPush = async (payload) => {
    const action = (pushForm && pushForm.action) || confirmAction
    if (!action || !action.step || !flowRow) return
    const extra = payload && typeof payload === 'object' && !payload.nativeEvent ? payload : {}
    setConfirmAction(null)
    setPushForm(null)
    setPushBusy(String(action.step))
    setPushResult(null)
    try {
      const body = { step: action.step }
      if (extra.amount !== undefined) body.amount = extra.amount
      if (Array.isArray(extra.lines)) body.lines = extra.lines
      const result = await api.post('/flow/orders/' + flowType + '/' + flowRow.id + '/push', body)
      const created = result && Array.isArray(result.created) ? result.created : []
      const items = created.map(normalizeDoc).filter(Boolean)
      let message = created.length ? '已生成下游草稿：' : '流程已推进'
      if (!created.length) {
        const label = result && result.row && result.row.step_label ? result.row.step_label : ''
        message = '流程已推进' + (label ? '，当前阶段：' + label : '')
      }
      setPushResult({ tone: 'success', message, items })
      flowQuery.reload()
    } catch (error) {
      setPushResult({ tone: 'danger', message: error && error.message ? error.message : '下推失败，请稍后重试' })
    } finally {
      setPushBusy('')
    }
  }

  const isLoading = Boolean(open && hasTarget && ((isFlow && flowQuery.loading) || (!isFlow && traceQuery.loading)))
  const error = activeQuery.error
  const drawerTitle = docTypeLabel(type)
  const drawerSubtitle = (() => {
    if (!hasTarget) return '缺少单据类型或编号'
    if (isFlow && flowRow) {
      return [
        flowRow.number,
        flowRow.party_name,
        date(flowRow.date),
        statusLabel(flowRow.status),
        flowRow.step_label ? '当前阶段 ' + flowRow.step_label : '',
      ].filter(Boolean).join(' · ')
    }
    if (!isFlow && traceEntity) {
      return [traceEntity.number, traceEntity.type_label, traceEntity.status ? statusLabel(traceEntity.status) : '']
        .filter(Boolean).join(' · ')
    }
    return isLoading ? '正在读取' + drawerTitle + '链路…' : '单据联查'
  })()

  let body = null
  if (!hasTarget) {
    body = (
      <EmptyState
        icon="link"
        title="缺少单据信息"
        description="联查需要单据类型与编号；请从列表行或详情抽屉重新打开。"
      />
    )
  } else if (error) {
    body = <ErrorBlock error={error} title="读取单据链路失败" onRetry={() => activeQuery.reload()} />
  } else if (isLoading && !(isFlow ? flowRow : traceEntity)) {
    body = <LoadingBlock label={'正在读取' + drawerTitle + '链路…'} rows={6} />
  } else if (isFlow) {
    if (!flowRow) {
      body = (
        <EmptyState
          icon="inbox"
          title="没有返回订单流程数据"
          description="宿主可能未返回该订单的流程详情；可刷新重试，或到订单流程页面查看。"
          action={(
            <Button size="sm" icon="refresh" onClick={() => flowQuery.reload()}>刷新重试</Button>
          )}
        />
      )
    } else {
      const partyLabel = type === 'purchase_order' ? '供应商' : '客户'
      const summaryItems = [
        { label: partyLabel, value: flowRow.party_name || '—' },
        { label: '单据日期', value: date(flowRow.date) },
        { label: '不含税金额', value: money(flowRow.net_amount) },
        { label: '税额', value: money(flowRow.tax_amount) },
        { label: '价税合计', value: <b className="erp-num">{money(flowRow.amount || flowRow.total)}</b> },
        { label: '单据状态', value: <StatusBadge status={flowRow.status} /> },
        { label: '当前阶段', value: flowRow.step_label || '—' },
        { label: '下推状态', value: <Badge tone={flowPushState.tone}>{flowPushState.label}</Badge> },
        {
          label: '可下推动作',
          value: flowRow.push_total_count === undefined || flowRow.push_total_count === null
            ? '—'
            : '可下推 ' + (Number(flowRow.push_available_count) || 0) + ' 项 / 共 ' + Number(flowRow.push_total_count) + ' 项',
        },
        { label: '明细行数', value: (Number(flowRow.line_count) || flowLines.length) + ' 行' },
      ]
      body = (
        <div className="erp-stack">
          <Section title="单据概要" icon="file-text" extra={<StageTrack steps={flowSteps} progress={flowRow.progress} />}>
            <DescriptionColumns items={summaryItems} total={5} />
          </Section>

          <Section title="审批流" icon="shield" extra={<span className="erp-muted erp-small">就地查看与审批</span>}>
            <ApprovalInlinePanel docType={type} docId={flowRow.id} onChanged={() => flowQuery.reload()} />
          </Section>

          <Section title="流程阶段" icon="activity" extra={<span className="erp-muted erp-small">共 {flowSteps.length} 个阶段</span>}>
            <StageCards steps={flowSteps} />
          </Section>

          <Section title="可下推动作" icon="corner-up-right" extra={<span className="erp-muted erp-small">{flowClosed ? '订单已关闭' : '下推只生成下游草稿'}</span>}>
            {flowClosed ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
                <Icon name="lock" size={14} />
                <span>订单已关闭，只能查看流程与单据链路，不能再下推。</span>
              </div>
            ) : null}
            {flowPushes.length ? (
              <div className="erp-row">
                {flowPushes.map((action, index) => {
                  const step = action && action.step
                  const label = (action && action.label) || '推进'
                  const enabled = Boolean(action && action.enabled) && !flowClosed
                  return (
                    <Button
                      key={(step || 'push') + '-' + index}
                      icon={pushStepIcon(step)}
                      variant={enabled ? 'primary' : 'secondary'}
                      disabled={!enabled || Boolean(pushBusy)}
                      busy={pushBusy === String(step)}
                      title={!enabled ? ((action && action.reason) || '当前不可下推') : label}
                      onClick={() => requestPush(action)}
                    >{label}</Button>
                  )
                })}
              </div>
            ) : <div className="erp-small erp-muted">当前没有可下推动作；订单确认后可按阶段继续下推。</div>}
            {pushMetrics.length ? (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column' }} aria-label="可下推数量与业务状态">
                {pushMetrics.map((item, index) => {
                  const meta = pushItemStatusMeta(item.status)
                  return (
                    <div
                      key={(item.step || 'push') + '-metric-' + index}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
                        padding: '6px 0', borderTop: index === 0 ? 'none' : '1px solid var(--line)',
                      }}
                    >
                      <span className="erp-small erp-strong" style={{ minWidth: 96 }}>{item.label || item.step}</span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="erp-small erp-muted">{pushMetricText(item) || '—'}</span>
                    </div>
                  )
                })}
              </div>
            ) : null}
            {pushResult ? (
              <div className={'erp-warning-box ' + (pushResult.tone === 'danger' ? 'is-danger' : 'is-info')} style={{ marginTop: 10 }}>
                <Icon name={pushResult.tone === 'danger' ? 'alert-circle' : 'check-circle'} size={14} />
                <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                  <div>{pushResult.message}</div>
                  {pushResult.items && pushResult.items.length ? (
                    <div className="erp-row" style={{ marginTop: 6, gap: 6 }}>
                      {pushResult.items.map((item, index) => (
                        <Button
                          key={(item.type || 'doc') + '-' + String(item.id) + '-' + index}
                          size="xs"
                          variant="ghost"
                          icon={pageOfDocType(item.type) ? 'external-link' : undefined}
                          disabled={!pageOfDocType(item.type)}
                          onClick={() => openDoc(item)}
                        >
                          {item.typeLabel} {item.number || (item.id === '' ? '' : '#' + item.id)}
                        </Button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </Section>

          <Section
            title="上查（来源单据）"
            icon="arrow-up"
            extra={<span className="erp-muted erp-small">{upstreamDocs.length ? '共 ' + upstreamDocs.length + ' 张' : '上游来源'}</span>}
          >
            {upstreamDocs.length ? (
              <DocGroups docs={upstreamDocs} onOpen={openDoc} columns={2} />
            ) : (
              <div className="erp-small erp-muted">
                {type === 'purchase_order' ? '采购订单' : '销售订单'}是业务流程起点，没有上游来源单据；
                需要继续追溯其他单据时，可在对应页面打开联查查看来源。
              </div>
            )}
          </Section>

          <Section
            title="下查（去向单据）"
            icon="arrow-down"
            extra={<span className="erp-muted erp-small">{downstreamDocs.length ? '共 ' + downstreamDocs.length + ' 张' : '暂无下游单据'}</span>}
          >
            {downstreamDocs.length ? (
              <DocGroups docs={downstreamDocs} onOpen={openDoc} />
            ) : (
              <EmptyState
                icon="link"
                title="还没有下游单据"
                description="使用上方「可下推动作」推进流程后，生成的生产工单、出库 / 入库、发票与收付款会出现在这里。"
              />
            )}
          </Section>

          <Section title="流转时间线" icon="history" extra={<span className="erp-muted erp-small">按时间正序</span>}>
            <Timeline items={flowTimeline} onOpen={openDoc} />
          </Section>

          <Section
            title="订单明细"
            icon="list"
            flush
            extra={<span className="erp-muted erp-small">共 {flowLines.length} 行</span>}
          >
            <DataTable
              dense
              rows={flowLines}
              rowKey="id"
              columns={lineColumnsOf(flowType)}
              loading={false}
              emptyTitle="没有订单明细"
              emptyDescription="宿主未返回明细行，或该订单没有明细数据。"
            />
          </Section>
        </div>
      )
    }
  } else if (!traceEntity) {
    body = (
      <EmptyState
        icon="inbox"
        title="没有返回追溯数据"
        description="该单据类型可能不支持全链路追溯；可改用条码追溯页面，或刷新重试。"
        action={<Button size="sm" icon="refresh" onClick={() => traceQuery.reload()}>刷新重试</Button>}
      />
    )
  } else {
    const entityLabel = traceEntity.type_label || docTypeLabel(traceEntity.type)
    body = (
      <div className="erp-stack">
        <Section
          title="实体概要"
          icon={docIconOf(traceEntity.type)}
          extra={<StatusBadge status={traceEntity.status} />}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ flex: '1 1 auto', minWidth: 0 }}>
              <div className="erp-doc-title">{traceEntity.title || traceEntity.number || entityLabel}</div>
              <div className="erp-doc-no">
                {traceEntity.number || ('ID ' + (traceEntity.id === undefined || traceEntity.id === null ? '—' : traceEntity.id))}
                {' · '}{entityLabel}
              </div>
              {traceEntity.subtitle ? <div className="erp-page-sub">{traceEntity.subtitle}</div> : null}
            </div>
            <Button size="sm" icon="refresh" onClick={() => traceQuery.reload()}>刷新</Button>
          </div>
          {traceSummaryItems.length || traceMetaItems.length ? (
            <div style={{ marginTop: 12 }}>
              <DescriptionList items={traceSummaryItems.length ? traceSummaryItems : traceMetaItems} />
            </div>
          ) : (
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              宿主未返回摘要字段，可参考上方实体编号、状态与下方时间线。
            </div>
          )}
        </Section>

        <Section
          title="上查（来源单据）"
          icon="arrow-up"
          extra={<span className="erp-muted erp-small">{traceGroups.up.length ? '共 ' + traceGroups.up.length + ' 张' : '暂无来源单据'}</span>}
        >
          {traceGroups.up.length ? (
            <DocGroups docs={traceGroups.up} onOpen={openDoc} columns={2} />
          ) : (
            <div className="erp-small erp-muted">没有识别到上游来源单据；时间线中较早的节点通常是来源事件。</div>
          )}
        </Section>

        <Section
          title="下查（去向单据）"
          icon="arrow-down"
          extra={<span className="erp-muted erp-small">{traceGroups.down.length ? '共 ' + traceGroups.down.length + ' 张' : '暂无去向单据'}</span>}
        >
          {traceGroups.down.length ? (
            <DocGroups docs={traceGroups.down} onOpen={openDoc} />
          ) : (
            <div className="erp-small erp-muted">没有识别到下游去向单据；时间线中较晚的节点通常是去向事件。</div>
          )}
        </Section>

        {traceGroups.related.length ? (
          <Section
            title="关联单据"
            icon="link"
            extra={<span className="erp-muted erp-small">{'共 ' + traceGroups.related.length + ' 张'}</span>}
          >
            <DocGroups docs={traceGroups.related} onOpen={openDoc} />
          </Section>
        ) : null}

        <Section title="时间线" icon="history" extra={<span className="erp-muted erp-small">{traceTimeline.length ? '共 ' + traceTimeline.length + ' 条，按时间正序' : '暂无事件'}</span>}>
          {traceTimeline.length ? (
            <Timeline items={traceTimeline} onOpen={openDoc} />
          ) : (
            <EmptyState
              icon="history"
              title="暂无时间线事件"
              description="该实体还没有可追溯的业务事件，或宿主未返回时间线。"
            />
          )}
        </Section>
      </div>
    )
  }

  return (
    <>
      <Drawer
        open={Boolean(open)}
        width="xl"
        title={drawerTitle}
        subtitle={drawerSubtitle}
        onClose={onClose}
        footer={(
          <>
            <span className="erp-small erp-muted" style={{ marginRight: 'auto' }}>只读联查 · 下推生成下游草稿</span>
            <Button icon="list" onClick={() => setPolicyOpen(true)}>下推规则</Button>
            <Button variant="ghost" onClick={onClose}>关闭</Button>
            <Button icon="refresh" onClick={() => activeQuery.reload()} disabled={!hasTarget}>刷新链路</Button>
          </>
        )}
      >
        {body}
      </Drawer>
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction && String(confirmAction.step).includes('confirm') ? '确认订单' : '推进订单流程'}
        description={confirmAction ? buildConfirmDescription(confirmAction, flowRow) : ''}
        confirmText={confirmAction && String(confirmAction.step).includes('confirm') ? '确认订单' : '生成下游草稿'}
        busy={Boolean(pushBusy)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runPush}
      />
      <Modal
        open={Boolean(pushForm)}
        size="lg"
        title={pushForm ? '分批下推 · ' + (pushForm.action.label || '下游单据') : '分批下推'}
        onClose={() => { if (!pushBusy) setPushForm(null) }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPushForm(null)} disabled={Boolean(pushBusy)}>取消</Button>
            <Button variant="primary" onClick={submitPushForm} busy={Boolean(pushBusy)}>确认下推</Button>
          </>
        )}
      >
        {pushForm ? (
          <div className="erp-stack">
            {pushForm.error ? <div className="erp-warning-box is-danger">{pushForm.error}</div> : null}
            {pushForm.mode === 'amount' ? (
              <>
                <div className="erp-small erp-muted">
                  本次按金额分批下推，剩余未核销 {money(pushForm.available)}，累计已下推 {money(pushForm.pushedAmount)}，合计 {money(pushForm.totalAmount)}；
                  系统按到期日从早到晚自动核销，未核销部分下次可继续下推。
                </div>
                <div className="erp-field">
                  <div className="erp-field-label">本次下推金额</div>
                  <Input
                    type="number" min="0" max={pushForm.available} step="0.01"
                    value={pushForm.amount}
                    onChange={(event) => setPushForm({ ...pushForm, amount: event.target.value, error: '' })}
                    ariaLabel="本次下推金额"
                  />
                  <div className="erp-field-hint">不能超过剩余未核销金额 {money(pushForm.available)}。</div>
                </div>
              </>
            ) : (
              <>
                <div className="erp-small erp-muted">
                  勾选本次要下推的一行或多行，可分别填写不同数量；未勾选的行不下推。
                  生成 {pushForm.spec.label} 后需在对应页面审核或过账，过账后累计数量才会回写，未推完的部分下次可继续下推。
                </div>
                <div className="erp-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span className="erp-small erp-muted">
                    {'已选 ' + pushForm.lines.filter((line) => line.selected).length + ' / ' + pushForm.lines.length + ' 行，本次合计 ' +
                      qty(pushForm.lines.filter((line) => line.selected).reduce((sum, line) => sum + (Number(line.input) || 0), 0))}
                  </span>
                  <div className="erp-row" style={{ gap: 6 }}>
                    <Button size="xs" variant="ghost" onClick={() => setAllPushLines(true)}>全选</Button>
                    <Button size="xs" variant="ghost" onClick={() => setAllPushLines(false)}>清空选择</Button>
                    <Button size="xs" variant="ghost" onClick={() => fillPushLines('full')}>全部剩余</Button>
                    <Button size="xs" variant="ghost" onClick={() => fillPushLines('zero')}>全部清零</Button>
                  </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="erp-table erp-table-dense">
                    <thead>
                      <tr>
                        <th style={{ width: 36 }} />
                        <th style={{ width: 44 }}>行</th>
                        <th>物料</th>
                        <th style={{ width: 104 }}>订单数量</th>
                        <th style={{ width: 104 }}>累计已下推</th>
                        <th style={{ width: 88 }}>剩余</th>
                        <th style={{ width: 128 }}>本次下推</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pushForm.lines.map((line, index) => (
                        <tr key={line.id} style={{ opacity: line.selected ? 1 : 0.55 }}>
                          <td>
                            <Checkbox
                              checked={line.selected}
                              onChange={(checked) => updatePushLine(index, { selected: checked })}
                              ariaLabel={'选择第 ' + (line.lineNo || index + 1) + ' 行'}
                            />
                          </td>
                          <td>{line.lineNo || index + 1}</td>
                          <td>
                            <span className="erp-strong">{line.material}</span>
                            {line.spec ? <span className="erp-small erp-muted"> / {line.spec}</span> : null}
                            {line.unit ? <span className="erp-small erp-muted"> · {line.unit}</span> : null}
                          </td>
                          <td className="erp-num" style={{ textAlign: 'right' }}>{qty(line.qty)}</td>
                          <td className="erp-num" style={{ textAlign: 'right' }}>{qty(line.pushed)}</td>
                          <td className="erp-num" style={{ textAlign: 'right' }}>{qty(line.remaining)}</td>
                          <td>
                            <Input
                              type="number" min="0" max={line.remaining} step="0.01"
                              value={line.input}
                              disabled={!line.selected}
                              onChange={(event) => updatePushLine(index, { input: event.target.value })}
                              ariaLabel={'第 ' + (line.lineNo || index + 1) + ' 行本次下推数量'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Modal>
      <Modal
        open={Boolean(policyOpen)}
        size="xl"
        title="下推规则"
        onClose={() => setPolicyOpen(false)}
        footer={<Button variant="ghost" onClick={() => setPolicyOpen(false)}>关闭</Button>}
      >
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
          规则由宿主统一校验：按钮不可用时会在动作下方显示具体原因；数量类按剩余数量控制，金额类按未核销余额控制，整单转换类不拆数量。
        </div>
        {policyQuery.error ? <ErrorBlock error={policyQuery.error} onRetry={() => policyQuery.reload()} /> : policyQuery.loading && !policyQuery.data ? (
          <LoadingBlock label="正在读取下推规则…" rows={5} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {((policyQuery.data && Array.isArray(policyQuery.data.rows)) ? policyQuery.data.rows : []).map((row) => (
              <div key={row.id} style={{ padding: '9px 10px', border: '1px solid var(--line)', borderRadius: 8, background: 'var(--surface-muted)' }}>
                <div className="erp-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <span className="erp-strong">{row.source_label}</span>
                  <span className="erp-muted">→</span>
                  <span className="erp-strong">{row.target_label}</span>
                  <Badge tone={row.basis === '金额' ? 'amber' : row.basis === '整单' ? 'sky' : 'accent'}>{row.basis}</Badge>
                  <span className="erp-small erp-muted">{row.action}</span>
                </div>
                <div className="erp-small" style={{ marginTop: 4 }}><span className="erp-muted">上限：</span>{row.max_rule}</div>
                <div className="erp-small" style={{ marginTop: 2 }}><span className="erp-muted">允许：</span>{row.allowed}</div>
                <div className="erp-small" style={{ marginTop: 2 }}><span className="erp-muted">禁止：</span>{row.blocked}</div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  )
}

/** 下推确认文案：确认与生成草稿两种动作的后果不同，分开说明。 */
function buildConfirmDescription(action, row) {
  const step = String(action && action.step ? action.step : '')
  if (step.includes('confirm')) {
    return '确认后订单状态变为「已确认」，之后才能继续下推生产/入库、出库/开票与收付款。'
  }
  const label = (action && action.label) || '下游单据'
  const number = row && row.number ? ' ' + row.number : ''
  return '将为订单' + number + '调用现有业务服务生成「' + label + '」草稿，并登记单据链路；'
    + '草稿仍需在对应页面审核或过账，库存、往来与凭证以过账结果为准。'
}

export default DocumentFlowDrawer
