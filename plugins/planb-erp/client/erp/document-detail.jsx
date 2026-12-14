/**
 * 单据详情通用面板：审批流抽屉与联查抽屉按单据类型 + 主键展示完整父级字段与明细，
 * 数据来自宿主 GET /documents/detail，避免审批时只能看到审批单摘要。
 */
import React from 'react'
import { useQuery } from './hooks.js'
import { Badge, DataTable, DescriptionColumns, ErrorBlock, StatusBadge } from './ui.jsx'
import { Icon } from './icons.jsx'
import { date, money, qty } from './format.js'

const LINE_COLUMNS = [
  { key: 'seq', title: '行', width: 42, render: (row) => row.seq },
  { key: 'material', title: '物料', width: 220, render: (row) => row.material || '—' },
  { key: 'spec', title: '规格', width: 130, render: (row) => row.spec || <span className="erp-dim">—</span> },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 88, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '单价', width: 100, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 108, align: 'right', render: (row) => money(row.amount) },
  { key: 'tax_amount', title: '税额', width: 96, align: 'right', render: (row) => money(row.tax_amount) },
  { key: 'total', title: '价税合计', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  { key: 'remark', title: '备注', width: 130, render: (row) => row.remark || <span className="erp-dim">—</span> },
]

const STATUS_TONES = {
  draft: 'neutral', confirmed: 'accent', closed: 'neutral', submitted: 'amber', approved: 'success',
  rejected: 'danger', converted: 'success', cancelled: 'neutral', active: 'success', inactive: 'neutral',
  reviewing: 'amber', applied: 'success', audited: 'amber', posted: 'success', shipped: 'success',
  completed: 'success', released: 'accent', in_progress: 'accent', planned: 'neutral', pending: 'amber',
  terminated: 'neutral', executing: 'amber',
}

function fieldValueOf(field) {
  const value = field ? field.value : ''
  if (value === '' || value === undefined || value === null) return <span className="erp-dim">—</span>
  if (field.kind === 'money') return <b className="erp-num">{money(value)}</b>
  if (field.kind === 'number') return <span className="erp-num">{qty(value)}</span>
  if (field.kind === 'date') return date(value)
  return String(value)
}

/**
 * 单据详情面板：父级字段两列 + 明细行 + 收付款核销明细（如有）。
 * 加载 / 错误 / 无数据三态齐全，审批抽屉与联查抽屉可直接复用。
 */
export function DocumentDetailPanel(props) {
  const { type, id, title = '单据详情', compact } = props || {}
  const enabled = Boolean(type) && Number(id) > 0
  const query = useQuery('/documents/detail', { type, id }, { enabled })
  const data = query.data || null
  const fields = data && Array.isArray(data.fields) ? data.fields : []
  const lines = data && Array.isArray(data.lines) ? data.lines : []
  const allocations = data && Array.isArray(data.allocations) ? data.allocations : []
  const items = fields.map((field) => ({ label: field.label, value: fieldValueOf(field) }))

  if (!enabled) return <div className="erp-small erp-muted">该审批单没有关联单据，无法展示单据详情。</div>
  if (query.error) return <ErrorBlock title="读取单据详情失败" error={query.error} onRetry={() => query.reload()} />
  if (query.loading && !data) return <div className="erp-loading"><span className="erp-spinner" />正在读取单据详情…</div>
  if (!data) return <div className="erp-small erp-muted">没有返回单据详情。</div>

  return (
    <div className="erp-card" style={{ padding: compact ? '10px 12px' : '12px 14px' }}>
      <div className="erp-row is-between" style={{ gap: 8, marginBottom: 8 }}>
        <span className="erp-row" style={{ gap: 6, minWidth: 0 }}>
          <Icon name="receipt" size={14} />
          <b className="erp-small">{title}</b>
          <span className="erp-small erp-strong">{data.number}</span>
          <Badge tone={STATUS_TONES[data.status] || 'neutral'}>{data.status_label}</Badge>
        </span>
        <span className="erp-small erp-muted">
          {data.type_label}
          {data.line_count ? ' · 明细 ' + data.line_count + ' 行' : ''}
        </span>
      </div>
      {items.length ? <DescriptionColumns items={items} count={2} /> : <div className="erp-small erp-muted">宿主未返回单据字段。</div>}
      {lines.length ? (
        <>
          <div className="erp-divider" />
          <div className="erp-small erp-strong" style={{ marginBottom: 4 }}>单据明细（{lines.length} 行）</div>
          <DataTable dense rows={lines} rowKey={(row) => String(row.id)} columns={LINE_COLUMNS} loading={false} />
        </>
      ) : null}
      {allocations.length ? (
        <>
          <div className="erp-divider" />
          <div className="erp-small erp-strong" style={{ marginBottom: 4 }}>核销明细（{allocations.length} 条）</div>
          <div>
            {allocations.map((item) => (
              <div className="erp-list-row" key={item.id}>
                <div className="erp-list-main">
                  <b>{item.number || '核销记录'}</b>
                  <span>核销金额 {money(item.amount)} · 剩余 {money(item.balance)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

export default DocumentDetailPanel
