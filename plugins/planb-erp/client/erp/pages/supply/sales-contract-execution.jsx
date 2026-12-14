/**
 * 合同执行：按销售合同汇总已下单、已发货、已开票、已回款与执行率，并跟踪回款。
 *
 * 只读页面，数据由 /sales/contract-execution 与 /sales/contracts/:id/execution 驱动：
 * 仅已过账的销售出库、销售发票与收款核销计入实绩，非 cancelled 订单的价税合计计入已下单。
 * 列表支持期间/客户/状态/关键字筛选、分页与 CSV 导出；行详情展示四段执行进度与关联订单。
 */
import React, { useMemo, useState } from 'react'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, PageHeader, Pagination,
  Progress, SearchInput, Section, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { date, money, pctRaw, periodLabel, statusLabel } from '../../format.js'
import { downloadCsv, labelOptions, periodOptionsOf, useLookups } from './kit.jsx'

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  active: { label: '执行中', tone: 'success' },
  completed: { label: '已完成', tone: 'accent' },
  terminated: { label: '已终止', tone: 'danger' },
}

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'active', label: '执行中' },
  { key: 'completed', label: '已完成' },
  { key: 'terminated', label: '已终止' },
]

// 四段执行进度：金额与比率都来自接口，比率统一以合同金额为分母。
const STAGES = [
  { key: 'order_rate', amountKey: 'ordered_amount', label: '已下单', icon: 'shopping-cart' },
  { key: 'delivery_rate', amountKey: 'delivered_amount', label: '已发货', icon: 'truck' },
  { key: 'invoice_rate', amountKey: 'invoiced_amount', label: '已开票', icon: 'receipt' },
  { key: 'collection_rate', amountKey: 'received_amount', label: '已回款', icon: 'download' },
]

function statusMeta(status) {
  return STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function StatusTag(props) {
  const meta = statusMeta(props && props.status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function RateText(props) {
  const rate = Number(props && props.value) || 0
  return (
    <span className="erp-num" style={rate >= 100 ? { color: 'var(--success)', fontWeight: 550 } : undefined}>
      {pctRaw(rate)}
    </span>
  )
}

const ORDER_COLUMNS = [
  { key: 'number', title: '订单编号', width: 150, render: (row) => <span className="erp-strong">{row.number}</span> },
  { key: 'date', title: '订单日期', width: 96, render: (row) => date(row.date) },
  { key: 'status', title: '状态', width: 82, render: (row) => <StatusTag status={row.status} /> },
  { key: 'total', title: '订单金额', width: 116, align: 'right', render: (row) => <b className="erp-num">{money(row.total)}</b> },
  { key: 'delivered_amount', title: '已发货', width: 110, align: 'right', render: (row) => money(row.delivered_amount) },
  { key: 'invoiced_amount', title: '已开票', width: 110, align: 'right', render: (row) => money(row.invoiced_amount) },
  { key: 'received_amount', title: '已回款', width: 110, align: 'right', render: (row) => <b className="erp-num">{money(row.received_amount)}</b> },
]

export default function SalesContractExecutionPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const lookups = useLookups({ customers: true })

  const [period, setPeriod] = useState(currentPeriod || '')
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap, '全部期间'), [bootstrap])
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : period)

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [detailId, setDetailId] = useState(0)

  const listQuery = useQuery('/sales/contract-execution', {
    period: targetPeriod, customerId, status: statusTab, q: search, page, pageSize,
  })
  const detailQuery = useQuery('/sales/contracts/' + detailId + '/execution', {}, { enabled: detailId > 0 })

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const customerOptions = useMemo(
    () => labelOptions(lookups.customers, (row) => ((row.code ? row.code + ' ' : '') + (row.short_name || row.name))),
    [lookups.customers],
  )

  const detail = detailId > 0 ? detailQuery.data || null : null
  const detailRow = detail && detail.row ? detail.row : null
  const detailOrders = (detail && Array.isArray(detail.orders)) ? detail.orders : []
  const detailSummary = (detail && detail.summary) ? detail.summary : {}

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const tabItems = useMemo(() => STATUS_TABS.map((item) => {
    if (item.key === 'active') return { ...item, count: Number(summary.active_count) || 0 }
    if (item.key === 'completed') return { ...item, count: Number(summary.completed_count) || 0 }
    if (item.key === 'terminated') return { ...item, count: Number(summary.terminated_count) || 0 }
    if (item.key === '') {
      return { ...item, count: (Number(summary.active_count) || 0) + (Number(summary.completed_count) || 0) + (Number(summary.terminated_count) || 0) }
    }
    return item
  }), [summary])

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的合同执行数据', 'warning'); return }
    downloadCsv('合同执行-' + (targetPeriod || '全部期间') + '.csv',
      ['合同编号', '合同日期', '期间', '客户编码', '客户', '合同金额', '已下单', '下单执行率',
        '已发货', '发货率', '已开票', '开票率', '已回款', '回款率', '状态'],
      rows.map((row) => [
        row.number, row.date, row.period, row.customer_code || '', row.customer_short_name || row.customer_name || '',
        Number(row.total).toFixed(2), Number(row.ordered_amount).toFixed(2), pctRaw(row.order_rate),
        Number(row.delivered_amount).toFixed(2), pctRaw(row.delivery_rate),
        Number(row.invoiced_amount).toFixed(2), pctRaw(row.invoice_rate),
        Number(row.received_amount).toFixed(2), pctRaw(row.collection_rate),
        statusMeta(row.status).label,
      ]))
    toast('已导出 ' + rows.length + ' 张合同的执行数据', 'success')
  }

  const columns = [
    { key: 'number', title: '合同编号', width: 140, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'customer', title: '客户', width: 160,
      render: (row) => (
        <span title={(row.customer_code ? row.customer_code + ' ' : '') + (row.customer_name || '')}>
          {row.customer_short_name || row.customer_name || '—'}
          {row.customer_code ? <span className="erp-small erp-muted"> · {row.customer_code}</span> : null}
        </span>
      ),
    },
    {
      key: 'total', title: '合同金额', width: 120, align: 'right',
      render: (row) => <b className="erp-num">{money(row.total)}</b>,
    },
    { key: 'ordered_amount', title: '已下单', width: 110, align: 'right', render: (row) => money(row.ordered_amount) },
    { key: 'received_amount', title: '已回款', width: 110, align: 'right', render: (row) => <b className="erp-num">{money(row.received_amount)}</b> },
    {
      key: 'rate', title: '下单 / 回款执行率', width: 150, align: 'right',
      render: (row) => <span className="erp-small"><RateText value={row.order_rate} /> / <RateText value={row.collection_rate} /></span>,
    },
    { key: 'status', title: '状态', width: 80, render: (row) => <StatusTag status={row.status} /> },
  ]

  const orderTotals = detailOrders.reduce((sum, order) => ({
    total: sum.total + Number(order.total || 0),
    delivered: sum.delivered + Number(order.delivered_amount || 0),
    invoiced: sum.invoiced + Number(order.invoiced_amount || 0),
    received: sum.received + Number(order.received_amount || 0),
  }), { total: 0, delivered: 0, invoiced: 0, received: 0 })

  return (
    <div>
      <PageHeader
        title="合同执行"
        subtitle={(company.short_name || company.name || '公司') + ' · ' + (targetPeriod ? periodLabel(targetPeriod) : '全部期间') +
          ' · 按销售合同跟踪下单 / 发货 / 开票 / 回款，实绩只取已过账单据'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => changeFilter(setPeriod)(event.target.value)}
              options={periodOptions} size="sm" />
            <Select value={customerId} onChange={(event) => changeFilter(setCustomerId)(event.target.value)}
              searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="全部客户" size="sm" />
            <SearchInput value={keyword} onChange={(event) => changeFilter(setKeyword)(event.target.value)}
              placeholder="搜索合同编号、客户或负责人" />
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            共 {total} 张 · 合同金额 {money(summary.total)} · 已回款 {money(summary.received_amount)}
          </span>
        )}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="contract_id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => setDetailId(row.contract_id)}
          footer={total > 0
            ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            : undefined}
          emptyTitle="当前筛选没有合同执行数据"
          emptyDescription="调整期间、客户或状态筛选；销售合同需激活并由销售订单关联后才会进入执行视图。"
          emptyAction={<Button size="sm" variant="primary" icon="arrow-right" onClick={() => navigate('sales-contracts')}>去销售合同</Button>}
        />
      )}

      <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
        <span>
          口径：合同金额 = 合同价税合计；已下单 = 关联非取消销售订单的价税合计；已发货 = 已过账销售出库单的不含税金额；
          已开票 = 已过账销售发票的价税合计；已回款 = 合同发票对应应收单上已过账收款单的核销金额。
          执行率 = 金额 / 合同金额（百分比保留一位小数，合同金额为 0 时为 0）；默认只统计执行中、已完成与已终止合同。
        </span>
      </div>

      <Drawer
        open={detailId > 0}
        width="xl"
        title={detailRow ? detailRow.number : '合同执行详情'}
        subtitle={detailRow
          ? (detailRow.customer_code ? detailRow.customer_code + ' · ' : '') +
            (detailRow.customer_short_name || detailRow.customer_name || '') + ' · ' + statusMeta(detailRow.status).label
          : '正在读取合同执行数据'}
        onClose={() => setDetailId(0)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow ? <Button icon="arrow-right" onClick={() => { setDetailId(0); navigate('sales-orders') }}>去销售订单</Button> : null}
          </>
        )}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : (detailQuery.loading && !detailRow) ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取合同执行数据…</div>
        ) : detailRow ? (
          <>
            <Section title="执行进度" icon="activity" extra={<span className="erp-muted">比率 = 金额 / 合同金额</span>}>
              <div style={{ display: 'grid', gap: 12 }}>
                {STAGES.map((stage) => {
                  const rate = Number(detailSummary[stage.key]) || 0
                  return (
                    <div key={stage.key}>
                      <div className="erp-row is-between" style={{ marginBottom: 4 }}>
                        <span className="erp-small erp-strong">{stage.label}</span>
                        <span className="erp-small">
                          <b className="erp-num">{money(detailSummary[stage.amountKey])}</b>
                          <span className="erp-muted"> · {pctRaw(rate)}</span>
                        </span>
                      </div>
                      <Progress value={rate} tone={rate >= 100 ? 'success' : undefined} />
                    </div>
                  )
                })}
              </div>
              <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
                <span>
                  已发货取已过账销售出库单的不含税金额，其余金额为价税合计；未过账出库、发票与草稿收款单不计入实绩。
                  按已开票口径的回款率为 {pctRaw(detailSummary.invoice_collection_rate)}，未回款 {money(detailSummary.unreceived_amount)}。
                </span>
              </div>
            </Section>

            <div className="erp-divider" />

            <DescriptionList items={[
              { label: '合同编号', value: detailRow.number },
              { label: '客户', value: (detailRow.customer_short_name || detailRow.customer_name || '—') + (detailRow.customer_code ? '（' + detailRow.customer_code + '）' : '') },
              { label: '合同日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '负责人', value: detailRow.owner || '—' },
              { label: '有效期', value: date(detailRow.start_date) + ' ~ ' + date(detailRow.end_date) },
              { label: '状态', value: <StatusTag status={detailRow.status} /> },
              { label: '合同金额', value: <b className="erp-num">{money(detailRow.total)}</b> },
              { label: '不含税金额', value: money(detailRow.amount) },
              { label: '税额', value: money(detailRow.tax_amount) },
              { label: '已下单 / 未下单', value: money(detailRow.ordered_amount) + ' / ' + money(Number(detailRow.total) - Number(detailRow.ordered_amount)) },
              { label: '已回款 / 未回款', value: money(detailRow.received_amount) + ' / ' + money(detailSummary.unreceived_amount) },
              { label: '合同条款', value: detailRow.terms || '—' },
              ...(detailRow.status === 'terminated' ? [{ label: '终止理由', value: detailRow.terminated_reason || '—' }] : []),
            ]} />

            <div className="erp-divider" />
            <div className="erp-row" style={{ marginBottom: 6 }}>
              <div className="erp-small erp-strong">关联销售订单（{detailOrders.length} 张）</div>
              <span className="erp-tool-spacer" />
              <span className="erp-small erp-muted">只统计非取消订单；金额为价税合计，发货 / 开票 / 回款只计已过账单据</span>
            </div>
            <DataTable
              dense
              rows={detailOrders}
              rowKey="id"
              columns={ORDER_COLUMNS}
              loading={false}
              summary={[
                { label: '订单金额', value: money(orderTotals.total) },
                { label: '已发货', value: money(orderTotals.delivered) },
                { label: '已开票', value: money(orderTotals.invoiced) },
                { label: '已回款', value: money(orderTotals.received) },
              ]}
              emptyTitle="合同下没有关联销售订单"
              emptyDescription="在「销售订单」新建或编辑时选择本合同，订单即回挂并进入执行统计。"
            />
          </>
        ) : <ErrorBlock error="未返回合同执行数据" onRetry={() => detailQuery.reload()} />}
      </Drawer>
    </div>
  )
}
