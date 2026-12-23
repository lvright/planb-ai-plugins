/**
 * 条码追溯：扫码或输入条码/单号查全链路，并为物料与单据生成可打印的 Code128B 标签。
 *
 * 页面只读宿主 /trace/* 接口：search 返回匹配列表，entity 返回实体摘要、时间线与关联单据；
 * 条码图形按 Code128B 的模块宽度表在前端绘制 SVG，不依赖第三方条码库。
 * 标签区域带 .erp-print，window.print() 时其余工作台区域由 erp-no-print 收起。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, EmptyState, ErrorBlock, Field, Input, LoadingBlock,
  PageHeader, RowActions, SearchInput, Section, Select, StatusBadge,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, money, qty } from '../../format.js'
import { DOCUMENT_PAGE_MAP, openDocumentDetail } from '../../focus.js'

/** 可追溯实体类型：中文名、Badge 色调与时间线图标，未知类型回退为通用单据。 */
const ENTITY_TYPES = {
  material: { label: '物料', tone: 'accent', icon: 'box' },
  work_order: { label: '生产工单', tone: 'amber', icon: 'factory' },
  sales_order: { label: '销售订单', tone: 'accent', icon: 'shopping-cart' },
  purchase_order: { label: '采购订单', tone: 'sky', icon: 'clipboard' },
  sales_outbound: { label: '销售出库', tone: 'sky', icon: 'truck' },
  purchase_inbound: { label: '采购入库', tone: 'sky', icon: 'package' },
  sales_invoice: { label: '销售发票', tone: 'violet', icon: 'receipt' },
  purchase_invoice: { label: '采购发票', tone: 'violet', icon: 'receipt' },
  receivable: { label: '应收单', tone: 'amber', icon: 'credit-card' },
  payable: { label: '应付单', tone: 'amber', icon: 'credit-card' },
  receipt: { label: '收款单', tone: 'success', icon: 'download' },
  payment: { label: '付款单', tone: 'success', icon: 'upload' },
  voucher: { label: '记账凭证', tone: 'neutral', icon: 'file-text' },
  mes_report: { label: '报工单', tone: 'sky', icon: 'clipboard' },
  mes_quality_event: { label: '质量事件', tone: 'danger', icon: 'shield' },
  quality_inspection: { label: '质检单', tone: 'amber', icon: 'shield' },
  mes_shipment: { label: '发货单', tone: 'sky', icon: 'truck' },
  sales_return: { label: '销售退货', tone: 'danger', icon: 'rotate-ccw' },
  purchase_return: { label: '采购退货', tone: 'danger', icon: 'rotate-ccw' },
  quality_event: { label: '质量事件', tone: 'danger', icon: 'shield' },
  inspection: { label: '质检单', tone: 'amber', icon: 'shield' },
  shipment: { label: '发货单', tone: 'sky', icon: 'truck' },
  inventory_movement: { label: '库存流水', tone: 'neutral', icon: 'history' },
  stock: { label: '库存', tone: 'neutral', icon: 'layers' },
  bom: { label: '物料清单', tone: 'neutral', icon: 'layers' },
  customer: { label: '客户', tone: 'neutral', icon: 'users' },
  supplier: { label: '供应商', tone: 'neutral', icon: 'truck' },
}

function entityTypeOf(type) {
  return ENTITY_TYPES[type] || { label: type || '单据', tone: 'neutral', icon: 'link' }
}

/** 标签可选实体：搜索路径直接复用各业务域列表接口，返回字段与 /trace/barcode 的 id 对齐。 */
const LABEL_TYPES = [
  { value: 'material', label: '物料', path: '/basedata/materials', hint: '支持条码、物料编码与名称' },
  { value: 'work_order', label: '生产工单', path: '/production/work-orders', hint: '支持工单号与成品名称' },
  { value: 'sales_order', label: '销售订单', path: '/sales/orders', hint: '支持订单号与客户名称' },
  { value: 'purchase_order', label: '采购订单', path: '/purchase/orders', hint: '支持订单号与供应商名称' },
]

/** 实体摘要常见字段的中文名；未登记的键直接显示原键，避免宿主扩展字段时页面报错。 */
const SUMMARY_LABELS = {
  barcode: '条码', code: '编码', name: '名称', spec: '规格', unit: '单位', qty: '数量', stock_qty: '库存数量',
  stock_value: '库存金额', amount: '金额', balance: '余额', date: '日期', status: '状态', category: '类别',
  customer: '客户', customer_name: '客户', supplier: '供应商', supplier_name: '供应商', material: '物料',
  material_name: '物料', warehouse: '仓库', warehouse_name: '仓库', safety_stock: '安全库存', avg_cost: '平均成本',
  cost_amount: '库存金额', work_order: '工单', work_order_number: '工单号', sales_order: '销售订单',
  purchase_order: '采购订单', order_count: '订单数', work_order_count: '工单数', count: '记录数', total: '合计',
  owner: '责任人', operator: '操作工', workshop: '车间', plan_qty: '计划数量', completed_qty: '完工数量',
  issued_qty: '领料数量', delivered_qty: '出库数量', received_qty: '入库数量', invoiced_qty: '开票数量',
  stock_movements: '库存流水', reports: '报工记录', quality_events: '质量事件', invoices: '发票', receipts: '收款',
  payments: '付款', shipments: '发货', period: '期间', delivery_date: '交期', due_date: '到期日',
}

const CODE128_START_B = 104
const CODE128_STOP = 106
const CODE128_QUIET = 10
const MAX_BARCODE_LENGTH = 64

/**
 * Code128 标准模块宽度表：索引即符号值 0–105，106 为终止符（13 模块）。
 * 每项为条/空交替的模块宽度（首位是条），终止符 7 段，其余 6 段。
 */
const CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312',
  '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222',
  '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131',
  '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321',
  '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121',
  '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321',
  '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224',
  '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114',
  '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112',
  '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113',
  '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412',
  '211214', '211232', '2331112',
]

/**
 * 把文本编码为 Code128B 的符号序列与条块几何。
 *
 * 返回 { ok, text, symbols, bars:[{x,width}], totalModules } 或 { ok:false, error }；
 * 纯函数便于构建验收时直接核对符号值、校验位与模块总数。
 */
export function encodeCode128B(input) {
  const text = String(input === undefined || input === null ? '' : input)
  if (!text) return { ok: false, error: '条码内容为空，无法生成。' }
  if (text.length > MAX_BARCODE_LENGTH) {
    return { ok: false, error: '条码内容超过 ' + MAX_BARCODE_LENGTH + ' 个字符，请缩短后重试。' }
  }
  const values = []
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code < 32 || code > 126) {
      return { ok: false, error: '条码内容包含 Code128B 不支持的字符「' + char + '」，仅支持可打印 ASCII。' }
    }
    values.push(code - 32)
  }
  const symbols = [CODE128_START_B, ...values]
  let checksum = CODE128_START_B
  for (let index = 0; index < values.length; index += 1) checksum += values[index] * (index + 1)
  symbols.push(checksum % 103, CODE128_STOP)

  const bars = []
  let x = 0
  for (const symbol of symbols) {
    const pattern = CODE128_PATTERNS[symbol]
    if (!pattern) return { ok: false, error: '条码符号表缺少符号值 ' + symbol + '，无法生成。' }
    for (let index = 0; index < pattern.length; index += 1) {
      const width = Number(pattern.charAt(index))
      if (index % 2 === 0) bars.push({ x, width })
      x += width
    }
  }
  return { ok: true, text, symbols, bars, totalModules: x }
}

/**
 * Code128B 条码 SVG。条码必须是纯黑白才能被扫描设备识别，
 * 因此这里有意识地使用固定黑白色值，不跟随深浅主题 token。
 */
export function Code128Barcode(props) {
  const { value, height = 58 } = props || {}
  const encoded = useMemo(() => encodeCode128B(value), [value])
  if (!encoded.ok) {
    return (
      <div className="erp-warning-box is-danger">
        <Icon name="alert-circle" size={14} />
        <span>{encoded.error}</span>
      </div>
    )
  }
  const moduleWidth = 2
  const width = (encoded.totalModules + CODE128_QUIET * 2) * moduleWidth
  const totalHeight = height + 20
  return (
    <svg
      viewBox={'0 0 ' + width + ' ' + totalHeight}
      width="100%"
      style={{ display: 'block', maxWidth: width, height: 'auto' }}
      role="img"
      aria-label={'Code128B 条码 ' + encoded.text}
    >
      <rect x="0" y="0" width={width} height={totalHeight} fill="#ffffff" />
      {encoded.bars.map((bar, index) => (
        <rect
          key={index}
          x={(bar.x + CODE128_QUIET) * moduleWidth}
          y="0"
          width={bar.width * moduleWidth}
          height={height}
          fill="#000000"
        />
      ))}
      <text
        x={width / 2}
        y={height + 14}
        textAnchor="middle"
        fontSize="12"
        letterSpacing="1"
        fill="#000000"
        style={{ fontFamily: 'var(--font-mono)' }}
      >{encoded.text}</text>
    </svg>
  )
}

function labelTextOf(label) {
  return label && label.value !== undefined && label.value !== null ? String(label.value) : ''
}

/**
 * 条码标签纸面：固定白底黑字，按实物标签版式展示名称、编码、规格、数量与条码。
 * fallback 是生成标签时选中的实体，宿主 meta 缺字段时用于补齐展示信息。
 */
export function BarcodeLabelCard(props) {
  const { label, fallback, company } = props || {}
  const meta = (label && label.meta) || {}
  const fallbackMeta = (fallback && fallback.meta) || {}
  const value = labelTextOf(label)
  const typeInfo = entityTypeOf(fallback && fallback.type)
  const name = meta.name || fallbackMeta.name || (fallback && fallback.title) || (label && label.label) || '未命名实体'
  const code = meta.code || fallbackMeta.code || (fallback && fallback.number) || ''
  const spec = meta.spec || fallbackMeta.spec || ''
  const unit = meta.unit || fallbackMeta.unit || ''
  const qtyValue = meta.qty !== undefined && meta.qty !== null && meta.qty !== '' ? qty(meta.qty) : ''
  const dateValue = meta.date ? String(meta.date).slice(0, 10) : ''
  const fields = [
    { label: '编码', value: code },
    { label: '规格', value: spec },
    { label: '数量', value: (qtyValue || '—') + (qtyValue && unit ? ' ' + unit : '') },
    { label: '日期', value: dateValue },
  ]
  return (
    <div
      className="erp-print"
      style={{
        background: '#ffffff', color: '#111111', border: '1px dashed #c9d2de',
        borderRadius: 8, padding: '12px 14px 10px', display: 'flex', flexDirection: 'column', gap: 7,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 12, letterSpacing: '0.04em', color: '#5b6573' }}>{company || 'AI MOM'}</span>
        <span style={{ fontSize: 12, color: '#5b6573' }}>{typeInfo.label}标签</span>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.4, color: '#111111' }}>{name}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '2px 14px', fontSize: 12, color: '#333333' }}>
        {fields.map((field) => (
          <span key={field.label}>{field.label}：{field.value || '—'}</span>
        ))}
      </div>
      <div style={{ marginTop: 2 }}>
        <Code128Barcode value={value} height={58} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, borderTop: '1px solid #e3e8ef', paddingTop: 5, fontSize: 12, color: '#6a7381' }}>
        <span>AI MOM 条码标签</span>
        <span>CODE128B · {value.length} 位</span>
      </div>
    </div>
  )
}

function summaryValueOf(key, value) {
  if (value === null || value === undefined || value === '') return '—'
  if (Array.isArray(value)) return value.length + ' 条'
  if (typeof value === 'object') return '—'
  const numeric = Number(value)
  if (Number.isFinite(numeric) && String(value).trim() !== '') {
    if (/amount|balance|price|cost|value|total/i.test(key)) return money(numeric)
    if (/rate|ratio|percent/i.test(key)) return numeric + '%'
    return qty(numeric)
  }
  return String(value)
}

function summaryItemsOf(summary) {
  if (!summary || typeof summary !== 'object' || Array.isArray(summary)) return []
  const items = []
  for (const key of Object.keys(summary)) {
    const value = summary[key]
    if (value === undefined || value === null || value === '') continue
    if (typeof value === 'object' && !Array.isArray(value)) continue
    items.push({ label: SUMMARY_LABELS[key] || key, value: summaryValueOf(key, value) })
  }
  return items
}

function timelineIconOf(item) {
  const type = (item && (item.entity_type || item.kind)) || ''
  const known = ENTITY_TYPES[type]
  if (known) return known.icon
  if (/quality|defect|inspect/i.test(type)) return 'shield'
  if (/report|work/i.test(type)) return 'clipboard'
  if (/ship|deliver|outbound|inbound/i.test(type)) return 'truck'
  if (/invoice|voucher|receipt|payment/i.test(type)) return 'receipt'
  if (/stock|inventory|material/i.test(type)) return 'box'
  return 'history'
}

function relatedTypeOf(row) {
  return (row && (row.entity_type || row.type)) || ''
}

function relatedIdOf(row) {
  if (!row) return ''
  return row.entity_id !== undefined && row.entity_id !== null ? row.entity_id : (row.id === undefined || row.id === null ? '' : row.id)
}

/** 关联单据表：类型优先用宿主 type_label，金额兼容 related.meta 里的中文「金额」字段。 */
const RELATED_COLUMNS = [
  {
    key: 'type', title: '类型', width: 100,
    render: (row) => {
      const info = entityTypeOf(relatedTypeOf(row))
      return <Badge tone={info.tone}>{row.type_label || info.label}</Badge>
    },
  },
  { key: 'number', title: '单号', width: 150, render: (row) => (row.number ? <span className="erp-strong">{row.number}</span> : <span className="erp-dim">—</span>) },
  { key: 'title', title: '摘要', width: 160, render: (row) => row.title || row.description || '—' },
  { key: 'subtitle', title: '说明', render: (row) => (row.subtitle ? <span className="erp-muted">{row.subtitle}</span> : <span className="erp-dim">—</span>) },
  { key: 'status', title: '状态', width: 92, render: (row) => (row.status ? <StatusBadge status={row.status} /> : <span className="erp-dim">—</span>) },
  {
    key: 'amount', title: '金额', width: 112, align: 'right',
    render: (row) => {
      if (row.amount !== undefined && row.amount !== null && row.amount !== '') return money(row.amount)
      if (row.meta && typeof row.meta['金额'] === 'string') return row.meta['金额']
      return <span className="erp-dim">—</span>
    },
  },
]

/**
 * 追溯信息面板：实体摘要 + 时间线 + 关联单据。
 * 由页面传入 trail 用于回退到上一级实体；关联单据行可继续追溯。
 */
export function TracePanel(props) {
  const { trace, trail = [], onTrailJump, onOpenRelated, onOpenDocument, onReload } = props || {}
  if (!trace) return null
  const entity = trace.entity || {}
  const info = entityTypeOf(entity.type)
  const entityLabel = entity.type_label || info.label
  const summaryItems = summaryItemsOf(trace.summary)
  const metaItems = summaryItems.length ? [] : summaryItemsOf(entity.meta)
  const timeline = Array.isArray(trace.timeline) ? trace.timeline : []
  const related = Array.isArray(trace.related) ? trace.related : []
  const relatedColumns = RELATED_COLUMNS.concat([{
    key: 'actions', title: '操作', width: 108, align: 'center',
    render: (row) => (
      <RowActions items={[
        { key: 'detail', label: '详情', hidden: !onOpenDocument || !DOCUMENT_PAGE_MAP[relatedTypeOf(row)] || !relatedIdOf(row), onClick: () => onOpenDocument && onOpenDocument(row) },
        { key: 'trace', label: '追溯', hidden: !relatedTypeOf(row) || !relatedIdOf(row), onClick: () => onOpenRelated && onOpenRelated(row) },
      ]} />
    ),
  }])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Section
        title={'追溯结果 · ' + (entity.number || entity.title || entityLabel)}
        icon={info.icon}
        extra={entity.status ? <StatusBadge status={entity.status} /> : <span className="erp-muted">{entityLabel}</span>}
      >
        <div className="erp-row" style={{ alignItems: 'flex-start', gap: 10 }}>
          <div style={{ flex: '1 1 auto', minWidth: 0 }}>
            <div className="erp-doc-title">{entity.title || entity.number || entityLabel}</div>
            <div className="erp-doc-no">
              {entity.number || ('ID ' + (entity.id === undefined || entity.id === null ? '—' : entity.id))}
              {' · '}{entityLabel}
            </div>
            {entity.subtitle ? <div className="erp-page-sub" style={{ marginTop: 2 }}>{entity.subtitle}</div> : null}
          </div>
          {onReload ? <Button size="sm" icon="refresh" onClick={onReload}>刷新追溯</Button> : null}
        </div>
        {trail.length ? (
          <div className="erp-row" style={{ gap: 6, marginTop: 10 }}>
            <span className="erp-small erp-muted">追溯路径</span>
            {trail.map((item, index) => (
              <Button key={index} size="xs" variant="ghost" onClick={() => onTrailJump && onTrailJump(index)}>
                {item.number || item.title || entityTypeOf(item.type).label}
              </Button>
            ))}
            <Button size="xs" variant="link" onClick={() => onTrailJump && onTrailJump(trail.length - 1)}>返回上一级</Button>
          </div>
        ) : null}
      </Section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'stretch' }}>
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <Section title="实体摘要" icon="hash" extra={<span className="erp-muted">{entityLabel}</span>} style={{ height: '100%' }}>
            {summaryItems.length || metaItems.length ? (
              <DescriptionList items={summaryItems.length ? summaryItems : metaItems} />
            ) : (
              <div className="erp-small erp-muted">宿主未返回摘要字段，可参考上方实体编号与状态。</div>
            )}
          </Section>
        </div>
        <div style={{ flex: '1 1 380px', minWidth: 0 }}>
          <Section
            title="时间线"
            icon="history"
            extra={<span className="erp-muted">{timeline.length ? '共 ' + timeline.length + ' 条，按时间正序' : '暂无事件'}</span>}
            style={{ height: '100%' }}
          >
            {timeline.length ? (
              <div className="erp-table-scroll" style={{ maxHeight: 360 }}>
                <div className="erp-divider-list">
                  {timeline.map((item, index) => (
                    <div className="erp-list-row" key={index} style={{ alignItems: 'flex-start' }}>
                      <span style={{
                        display: 'inline-flex', flex: '0 0 auto', width: 24, height: 24, borderRadius: 999,
                        alignItems: 'center', justifyContent: 'center', background: 'var(--surface-muted)',
                        border: '1px solid var(--line)', color: 'var(--ink-3)',
                      }}>
                        <Icon name={timelineIconOf(item)} size={13} />
                      </span>
                      <div className="erp-list-main">
                        <b>{item.title || item.number || '业务事件'}{item.number && item.title ? ' · ' + item.number : ''}</b>
                        {item.description ? <span>{item.description}</span> : null}
                        {relatedTypeOf(item) ? <span>{item.type_label || entityTypeOf(relatedTypeOf(item)).label}</span> : null}
                      </div>
                      <div style={{ flex: '0 0 auto', textAlign: 'right' }}>
                        <div className="erp-small erp-muted">{dateTime(item.at)}</div>
                        {item.status ? <StatusBadge status={item.status} /> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState icon="history" title="暂无时间线事件" description="该实体还没有可追溯的业务事件，或宿主未返回时间线。" />
            )}
          </Section>
        </div>
      </div>

      <Section
        title="关联单据"
        icon="link"
        extra={<span className="erp-muted">{related.length ? '共 ' + related.length + ' 条' : '暂无关联'}</span>}
        flush
      >
        <DataTable
          dense
          rows={related}
          rowKey={(row) => String(relatedTypeOf(row)) + '-' + String(relatedIdOf(row))}
          columns={relatedColumns}
          loading={false}
          maxHeight={320}
          emptyTitle="没有关联单据"
          emptyDescription="该实体还没有产生上下游单据，或宿主未返回关联数据。"
        />
      </Section>
    </div>
  )
}

/** 标签生成候选行：把各业务域列表行统一成条码标签可用的编号/名称/状态。 */
function candidateOf(type, row) {
  if (!row) return null
  const base = {
    id: row.id,
    type,
    status: row.status || '',
    meta: row,
  }
  if (type === 'material') {
    return {
      ...base,
      number: row.barcode || row.code || '',
      title: row.name || '未命名物料',
      subtitle: [row.code, row.spec, row.unit].filter(Boolean).join(' · '),
    }
  }
  if (type === 'work_order') {
    return {
      ...base,
      number: row.number || '',
      title: row.material_name || row.material_code || '生产工单',
      subtitle: [row.workshop, row.plan_qty || row.qty ? '计划 ' + qty(row.plan_qty || row.qty) : '', row.plan_start || ''].filter(Boolean).join(' · '),
    }
  }
  if (type === 'sales_order') {
    return {
      ...base,
      number: row.number || '',
      title: row.customer_short_name || row.customer_name || '销售订单',
      subtitle: [row.date, row.total !== undefined ? '价税合计 ' + money(row.total) : ''].filter(Boolean).join(' · '),
    }
  }
  return {
    ...base,
    number: row.number || '',
    title: row.supplier_short_name || row.supplier_name || '采购订单',
    subtitle: [row.date, row.total !== undefined ? '价税合计 ' + money(row.total) : ''].filter(Boolean).join(' · '),
  }
}

/** 扫描/单号查询的匹配行。 */
function matchColumnsOf(onTrace) {
  return [
    {
      key: 'type', title: '类型', width: 100,
      render: (row) => {
        const info = entityTypeOf(row.type)
        return <Badge tone={info.tone}>{row.type_label || info.label}</Badge>
      },
    },
    { key: 'number', title: '条码 / 单号', width: 168, render: (row) => (row.number ? <span className="erp-strong">{row.number}</span> : <span className="erp-dim">—</span>) },
    { key: 'title', title: '名称', width: 170, render: (row) => row.title || '—' },
    { key: 'subtitle', title: '摘要', render: (row) => (row.subtitle ? <span className="erp-muted">{row.subtitle}</span> : <span className="erp-dim">—</span>) },
    { key: 'status', title: '状态', width: 92, render: (row) => (row.status ? <StatusBadge status={row.status} /> : <span className="erp-dim">—</span>) },
    {
      key: 'actions', title: '操作', width: 62, align: 'center',
      render: (row) => (
        <RowActions items={[{
          key: 'trace',
          label: '追溯',
          onClick: () => onTrace(row),
        }]} />
      ),
    },
  ]
}

const LABEL_CANDIDATE_COLUMNS = [
  { key: 'number', title: '条码 / 单号', width: 158, render: (row) => (row.number ? <span className="erp-strong">{row.number}</span> : <span className="erp-dim">请维护条码</span>) },
  { key: 'title', title: '名称', render: (row) => row.title },
  { key: 'status', title: '状态', width: 74, render: (row) => (row.status ? <StatusBadge status={row.status} /> : <span className="erp-dim">—</span>) },
]

export default function BarcodeTracePage() {
  const { bootstrap, toast, navigate } = useErp()
  const company = bootstrap && bootstrap.company ? (bootstrap.company.short_name || bootstrap.company.name) : ''

  const [scanText, setScanText] = useState('')
  const [searchState, setSearchState] = useState({ loading: false, error: null, results: [], query: '' })
  const [recent, setRecent] = useState([])
  const [selected, setSelected] = useState(null)
  const [trail, setTrail] = useState([])

  const [labelType, setLabelType] = useState('material')
  const [labelKeyword, setLabelKeyword] = useState('')
  const [labelPick, setLabelPick] = useState(null)
  const [labelData, setLabelData] = useState(null)
  const [labelError, setLabelError] = useState('')
  const [labelLoading, setLabelLoading] = useState(false)

  const labelSearch = useDebounced(labelKeyword)
  const labelTypeInfo = LABEL_TYPES.find((item) => item.value === labelType) || LABEL_TYPES[0]
  const candidateQuery = useQuery(labelTypeInfo.path, { q: labelSearch.trim(), pageSize: 20 }, { enabled: labelSearch.trim().length > 0 })
  const entityQuery = useQuery(
    '/trace/entity',
    { type: selected ? selected.type : '', id: selected ? selected.id : '' },
    { enabled: Boolean(selected && selected.type && selected.id !== undefined && selected.id !== null) },
  )

  const candidates = useMemo(() => {
    const rows = candidateQuery.data && Array.isArray(candidateQuery.data.rows) ? candidateQuery.data.rows : []
    return rows.map((row) => candidateOf(labelType, row)).filter(Boolean)
  }, [candidateQuery.data, labelType])

  const labelValue = labelTextOf(labelData)
  const labelEncoded = useMemo(() => encodeCode128B(labelValue), [labelValue])

  const selectEntity = (next) => {
    if (!next || !next.type) return
    if (next.id === undefined || next.id === null || next.id === '') {
      toast('该记录缺少实体编号，无法追溯。', 'warning')
      return
    }
    if (selected && (selected.type !== next.type || String(selected.id) !== String(next.id))) {
      setTrail((prev) => prev.slice(-5).concat([{
        type: selected.type, id: selected.id, number: selected.number, title: selected.title,
      }]))
    }
    setSelected({ type: next.type, id: next.id, number: next.number, title: next.title })
  }

  const runSearch = async (text) => {
    const keyword = String(text === undefined || text === null ? scanText : text).trim()
    if (!keyword) {
      setSearchState({ loading: false, error: null, results: [], query: '' })
      setSelected(null)
      setTrail([])
      return
    }
    setSearchState({ loading: true, error: null, results: [], query: keyword })
    setSelected(null)
    setTrail([])
    setRecent((prev) => [keyword, ...prev.filter((item) => item !== keyword)].slice(0, 5))
    try {
      const data = await api.get('/trace/search', { q: keyword })
      const matches = data && Array.isArray(data.matches) ? data.matches : []
      setSearchState({ loading: false, error: null, results: matches, query: keyword })
      if (matches.length === 1) {
        selectEntity(matches[0])
      } else if (!matches.length) {
        toast('没有找到与「' + keyword + '」匹配的条码或单号', 'warning')
      }
    } catch (error) {
      setSearchState({ loading: false, error, results: [], query: keyword })
      toast('追溯查询失败：' + (error && error.message ? error.message : '请稍后重试'), 'danger')
    }
  }

  const clearSearch = () => {
    setScanText('')
    setSearchState({ loading: false, error: null, results: [], query: '' })
    setSelected(null)
    setTrail([])
  }

  const jumpTrail = (index) => {
    const target = trail[index]
    if (!target) return
    setTrail((prev) => prev.slice(0, Math.max(0, index)))
    setSelected(target)
  }

  const openRelated = (row) => {
    if (!row) return
    const type = relatedTypeOf(row)
    const id = relatedIdOf(row)
    selectEntity({ type, id, number: row.number, title: row.title || row.description })
  }

  const changeLabelType = (value) => {
    setLabelType(value)
    setLabelPick(null)
    setLabelData(null)
    setLabelError('')
  }

  const generateLabel = async () => {
    if (!labelPick) {
      setLabelError('请先搜索并选择要生成标签的物料或单据。')
      return
    }
    setLabelLoading(true)
    setLabelError('')
    try {
      const data = await api.get('/trace/barcode', { type: labelType, id: labelPick.id })
      const label = data && data.value ? data : (data && data.barcode && typeof data.barcode === 'object' ? data.barcode : null)
      if (!label || !labelTextOf(label)) {
        throw new Error('宿主未返回条码值，该实体可能没有条码且单号为空。')
      }
      setLabelData({ ...label, type: labelType })
      toast('已生成条码标签：' + labelTextOf(label), 'success')
    } catch (error) {
      setLabelData(null)
      setLabelError(error && error.message ? error.message : '生成条码标签失败，请重试。')
    } finally {
      setLabelLoading(false)
    }
  }

  const printLabel = () => {
    if (!labelData || !labelEncoded.ok) {
      toast('当前没有可打印的条码标签。', 'warning')
      return
    }
    try {
      window.print()
    } catch (error) {
      toast('浏览器阻止了打印，请检查系统打印设置。', 'danger')
    }
  }

  const matchColumns = matchColumnsOf(selectEntity)
  const selectedKey = selected ? String(selected.type) + '-' + String(selected.id) : undefined
  const traceLoading = entityQuery.loading
  const traceError = entityQuery.error

  return (
    <div>
      <div className="erp-no-print">
        <PageHeader
          title="条码追溯"
          subtitle={(company || '本公司') + ' · 扫描条码或输入单号，追溯物料与单据从采购、生产到出库、开票的完整链路；可生成 Code128B 标签'}
          actions={(
            <>
              <Button icon="hash" onClick={() => { setLabelType('material'); setLabelKeyword(''); setLabelPick(null) }}>标签生成</Button>
              <Button icon="refresh" onClick={() => { entityQuery.reload(); candidateQuery.reload() }}>刷新</Button>
            </>
          )}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'stretch', marginBottom: 12 }}>
        <div className="erp-no-print" style={{ flex: '1 1 300px', minWidth: 0 }}>
          <Section title="扫码查询" icon="search" extra={<span className="erp-muted">条码 / 单号</span>}>
            <Field label="扫描或输入" hint="扫描枪按键盘输入后回车；也支持物料编码、工单号、订单号与凭证号">
              <Input
                value={scanText}
                onChange={(event) => setScanText(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); runSearch() } }}
                placeholder="扫描条码，或输入单号后回车"
                autoFocus
              />
            </Field>
            <div className="erp-row" style={{ marginTop: 10 }}>
              <Button variant="primary" icon="search" onClick={() => runSearch()} busy={searchState.loading} disabled={!scanText.trim()}>查询</Button>
              <Button icon="x" onClick={clearSearch} disabled={!scanText && !searchState.query}>清空</Button>
            </div>
            {searchState.query && !searchState.loading && !searchState.error ? (
              <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
                「{searchState.query}」匹配 {searchState.results.length} 条{selected ? '，已在下方展示选中实体的追溯信息。' : '，点击结果查看全链路。'}
              </div>
            ) : null}
            {recent.length ? (
              <div className="erp-row" style={{ marginTop: 8, gap: 2 }}>
                <span className="erp-small erp-muted">最近查询</span>
                {recent.map((item, index) => (
                  <Button key={'recent-' + item + '-' + index} size="xs" variant="ghost" onClick={() => { setScanText(item); runSearch(item) }}>{item}</Button>
                ))}
              </div>
            ) : (
              <div className="erp-small erp-muted" style={{ marginTop: 8 }}>还没有查询记录；扫一张标签开始追溯。</div>
            )}
          </Section>
        </div>

        <div className="erp-no-print" style={{ flex: '1 1 340px', minWidth: 0 }}>
          <Section title="常用条码标签" icon="hash" extra={<span className="erp-muted">{labelTypeInfo.label}</span>}>
            <Field label="实体类型">
              <Select value={labelType} onChange={(event) => changeLabelType(event.target.value)} options={LABEL_TYPES} />
            </Field>
            <div style={{ marginTop: 8 }}>
              <Field label="搜索实体" hint={labelTypeInfo.hint}>
                <SearchInput value={labelKeyword} onChange={(event) => setLabelKeyword(event.target.value)} placeholder="输入编码、名称或单号" />
              </Field>
            </div>
            <div style={{ marginTop: 10 }}>
              {labelSearch.trim() ? (
                candidateQuery.error ? (
                  <ErrorBlock error={candidateQuery.error} onRetry={() => candidateQuery.reload()} />
                ) : (
                  <DataTable
                    dense
                    rows={candidates}
                    rowKey="id"
                    columns={LABEL_CANDIDATE_COLUMNS}
                    loading={candidateQuery.loading}
                    maxHeight={196}
                    onRowClick={setLabelPick}
                    selectedKey={labelPick ? labelPick.id : undefined}
                    emptyTitle="没有匹配的实体"
                    emptyDescription="换一个关键字；物料可输入条码或编码，单据可输入单号。"
                  />
                )
              ) : (
                <EmptyState icon="search" title="输入关键字搜索实体" description={'选择' + labelTypeInfo.label + '后，按编码或名称搜索并生成标签。'} />
              )}
            </div>
            <div className="erp-row" style={{ marginTop: 10 }}>
              <Button variant="primary" icon="printer" onClick={generateLabel} busy={labelLoading} disabled={!labelPick}>生成标签</Button>
              <span className="erp-small erp-muted">{labelPick ? '已选：' + (labelPick.number || labelPick.title) : '先选择一条记录'}</span>
            </div>
            {labelError ? (
              <div className="erp-warning-box is-danger" style={{ marginTop: 8 }}>
                <Icon name="alert-circle" size={14} />
                <span>{labelError}</span>
              </div>
            ) : null}
          </Section>
        </div>

        <div className="erp-card" style={{ flex: '1 1 360px', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div className="erp-card-head erp-no-print">
            <span className="erp-card-title"><Icon name="printer" size={14} />条码标签预览</span>
            <span className="erp-card-extra">{labelData ? 'CODE128B' : '待生成'}</span>
          </div>
          {labelData ? (
            <>
              <div style={{ flex: '1 1 auto' }}>
                <BarcodeLabelCard label={labelData} fallback={labelPick} company={company} />
              </div>
              <div className="erp-toolbar erp-no-print" style={{ marginTop: 10, padding: 0, background: 'transparent' }}>
                <Button size="sm" icon="printer" variant="primary" onClick={printLabel} disabled={!labelEncoded.ok}>打印标签</Button>
                <Button size="sm" icon="x" onClick={() => { setLabelData(null); setLabelError('') }}>清除</Button>
                <span className="erp-small erp-muted">打印时只输出标签区域</span>
              </div>
            </>
          ) : (
            <div className="erp-no-print" style={{ flex: '1 1 auto', display: 'flex' }}>
              <EmptyState
                icon="printer"
                title="未生成标签"
                description="在左侧选择物料、生产工单、销售订单或采购订单，生成条码标签后在这里预览与打印。"
              />
            </div>
          )}
        </div>
      </div>

      <div className="erp-no-print">
        <Section
          title="查询结果"
          icon="search"
          extra={<span className="erp-muted">{searchState.query ? '「' + searchState.query + '」· ' + searchState.results.length + ' 条匹配' : '等待查询'}</span>}
          flush
          style={{ marginBottom: 12 }}
        >
          {searchState.loading ? (
            <LoadingBlock label="正在匹配条码与单号…" rows={3} />
          ) : searchState.error ? (
            <div style={{ padding: 12 }}>
              <ErrorBlock error={searchState.error} title="追溯查询失败" onRetry={() => runSearch(searchState.query)} />
            </div>
          ) : searchState.query ? (
            <DataTable
              dense
              rows={searchState.results}
              rowKey={(row) => String(row.type) + '-' + String(row.id)}
              columns={matchColumns}
              loading={false}
              onRowClick={selectEntity}
              selectedKey={selectedKey}
              maxHeight={280}
              emptyTitle="没有匹配的条码或单号"
              emptyDescription="确认条码是否已在物料档案维护，或改用物料编码、工单号、订单号、凭证号查询。"
              emptyAction={<Button size="sm" onClick={clearSearch}>清空查询</Button>}
            />
          ) : (
            <EmptyState
              icon="hash"
              title="还没有查询"
              description="在上方扫码或输入条码/单号后回车，匹配结果会显示在这里，选中后展示全链路追溯。"
            />
          )}
        </Section>

        {selected ? (
          traceLoading ? (
            <Section><LoadingBlock label="正在读取追溯链路…" rows={5} /></Section>
          ) : traceError ? (
            <ErrorBlock error={traceError} title="追溯链路读取失败" onRetry={() => entityQuery.reload()} />
          ) : entityQuery.data ? (
            <TracePanel
              trace={entityQuery.data}
              trail={trail}
              onTrailJump={jumpTrail}
              onOpenRelated={openRelated}
              onOpenDocument={(doc) => openDocumentDetail(relatedTypeOf(doc), relatedIdOf(doc), doc.number, navigate)}
              onReload={() => entityQuery.reload()}
            />
          ) : null
        ) : null}
      </div>
    </div>
  )
}
