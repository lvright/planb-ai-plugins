/**
 * 生产材料单据：领料 / 补料 / 退料 / 倒冲各自生成独立单据，关联生产工单、库存流水与会计凭证。
 *
 * 四类单据都由生产工单动作自动生成，页面只读：类型页签 + 日期区间 + 关键字筛选列表，
 * 详情抽屉展示单据头、明细、逐行关联的库存流水与凭证分录；补料只追加需求不出库，
 * 页面明确标注不关联流水与凭证。支持 CSV 导出与打印纸面，空 / 加载 / 错误三态齐全。
 */
import React, { useMemo, useState } from 'react'
import { openDocumentDetail } from '../../focus.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Input, Kpi, PageHeader,
  Pagination, RowActions, SearchInput, Section, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { date, money, periodLabel, qty } from '../../format.js'
import { downloadCsv, PrintSheet } from '../supply/kit.jsx'

const TYPE_TABS = [
  { key: '', label: '全部' },
  { key: 'issue', label: '领料' },
  { key: 'supplement', label: '补料' },
  { key: 'return', label: '退料' },
  { key: 'backflush', label: '倒冲' },
]

const TYPE_LABELS = {
  issue: '生产领料', supplement: '生产补料', return: '生产退料', backflush: '生产倒冲',
}
const TYPE_TONES = { issue: 'accent', supplement: 'amber', return: 'success', backflush: 'violet' }
// 库存流水方向：领料/倒冲出库是生产出库，退料入库同样以工单为来源
const MOVEMENT_TYPE_LABELS = { production_out: '生产出库', production_in: '生产退料入库' }

/** 类型徽标：四种单据共用一个组件，避免每列各写一套映射。 */
function TypeBadge(props) {
  const type = (props && props.type) || ''
  return <Badge tone={TYPE_TONES[type] || 'neutral'}>{TYPE_LABELS[type] || type || '—'}</Badge>
}

/** 工序号：0 是通用工序，打印与明细都用同一口径。 */
function OperationText(props) {
  const seq = Number(props && props.seq)
  return <span>{seq > 0 ? '工序 ' + seq : '通用'}</span>
}

function MaterialDocPrint(props) {
  const { doc, company, onClose } = props || {}
  const row = (doc && doc.row) || {}
  const lines = doc && Array.isArray(doc.lines) ? doc.lines : []
  const label = TYPE_LABELS[row.doc_type] || '材料'
  return (
    <PrintSheet
      title={label + '单'}
      company={company}
      meta={[
        '单号：' + (row.number || ''),
        '日期：' + date(row.date),
        '工单：' + (row.work_order_number || '—'),
        '仓库：' + (row.warehouse_name || '—'),
        '凭证：' + (row.voucher_number || '—'),
      ]}
      onClose={onClose}
    >
      <div className="erp-report-meta" style={{ marginBottom: 8 }}>
        <span>{label} · {row.period || ''}</span>
        <span>状态：{row.status === 'posted' ? '已过账' : (row.status || '—')}</span>
        <span>经办人：{row.operator || '—'}</span>
        <span>备注：{row.remark || '—'}</span>
      </div>
      <table className="erp-report-table">
        <thead>
          <tr>
            <th style={{ width: 40 }}>行</th>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>规格</th>
            <th>单位</th>
            <th style={{ width: 88 }}>数量</th>
            <th style={{ width: 96 }}>单价</th>
            <th style={{ width: 104 }}>金额</th>
            <th style={{ width: 76 }}>工序号</th>
            <th style={{ width: 92 }}>库存流水</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={line.id || index}>
              <td style={{ textAlign: 'center' }}>{index + 1}</td>
              <td>{line.material_code || ''}</td>
              <td>{line.material_name || ''}</td>
              <td>{line.material_spec || ''}</td>
              <td>{line.material_unit || ''}</td>
              <td className="is-num">{qty(line.qty)}</td>
              <td className="is-num">{money(line.unit_cost)}</td>
              <td className="is-num">{money(line.amount)}</td>
              <td style={{ textAlign: 'center' }}>{Number(line.operation_seq) > 0 ? Number(line.operation_seq) : '通用'}</td>
              <td style={{ textAlign: 'center' }}>{line.stock_txn_id ? '#' + line.stock_txn_id : '无'}</td>
            </tr>
          ))}
          <tr className="is-total">
            <td colSpan={5}>合计</td>
            <td className="is-num">{qty(lines.reduce((sum, line) => sum + Number(line.qty || 0), 0))}</td>
            <td />
            <td className="is-num">{money(row.total_amount)}</td>
            <td colSpan={2} />
          </tr>
        </tbody>
      </table>
      <div className="erp-report-sign">
        <span>领料人：</span>
        <span>仓库：</span>
        <span>审核：</span>
        <span>日期：{date(row.date)}</span>
      </div>
    </PrintSheet>
  )
}

const LINE_COLUMNS = [
  {
    key: 'material', title: '物料', width: 230,
    render: (row) => (
      <span>
        <span className="erp-strong">{row.material_code || '—'}</span>
        {row.material_name ? ' ' + row.material_name : ''}
      </span>
    ),
  },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 58, render: (row) => row.material_unit || '—' },
  { key: 'qty', title: '数量', width: 90, align: 'right', render: (row) => qty(row.qty) },
  { key: 'unit_cost', title: '单价', width: 100, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'amount', title: '金额', width: 110, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
  { key: 'operation_seq', title: '工序号', width: 82, render: (row) => <OperationText seq={row.operation_seq} /> },
  {
    key: 'stock_txn_id', title: '库存流水', width: 100,
    render: (row) => (row.stock_txn_id ? '#' + row.stock_txn_id : <span className="erp-dim">无（补料）</span>),
  },
]

const MOVEMENT_COLUMNS = [
  { key: 'id', title: '流水号', width: 82, render: (row) => '#' + row.id },
  { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
  { key: 'type', title: '类型', width: 110, render: (row) => MOVEMENT_TYPE_LABELS[row.type] || row.type || '—' },
  {
    key: 'material', title: '物料', width: 200,
    render: (row) => (
      <span>
        <span className="erp-strong">{row.line_material_code || ''}</span>
        {row.line_material_name ? ' ' + row.line_material_name : ''}
      </span>
    ),
  },
  { key: 'qty', title: '数量', width: 92, align: 'right', render: (row) => <span className="erp-num">{qty(row.qty)}</span> },
  { key: 'unit_cost', title: '单价', width: 96, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'amount', title: '金额', width: 108, align: 'right', render: (row) => money(row.amount) },
  { key: 'warehouse', title: '仓库', width: 110, render: (row) => row.warehouse_name || '—' },
]

const VOUCHER_COLUMNS = [
  { key: 'line_no', title: '行', width: 44, align: 'right', render: (row) => row.line_no },
  { key: 'summary', title: '摘要', width: 220, render: (row) => row.summary || '—' },
  {
    key: 'account', title: '科目', width: 200,
    render: (row) => <span><span className="erp-strong">{row.account_code}</span> {row.account_name || ''}</span>,
  },
  { key: 'debit', title: '借方', width: 118, align: 'right', render: (row) => money(row.debit) },
  { key: 'credit', title: '贷方', width: 118, align: 'right', render: (row) => money(row.credit) },
]

export default function MaterialDocsPage() {
  const { bootstrap, navigate, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [typeTab, setTypeTab] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [detailId, setDetailId] = useState(0)
  const [printId, setPrintId] = useState(0)

  const listQuery = useQuery('/production/material-docs', {
    type: typeTab, from: fromDate, to: toDate, q: search, page, pageSize,
  })
  const detailQuery = useQuery('/production/material-docs/' + detailId, {}, { enabled: detailId > 0 })
  const printQuery = useQuery('/production/material-docs/' + printId, {}, { enabled: printId > 0 })

  const rows = listQuery.data && Array.isArray(listQuery.data.rows) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) || {}
  const byType = (listQuery.data && listQuery.data.by_type) || {}
  const totalCount = useMemo(() => TYPE_TABS.reduce((sum, tab) => {
    if (!tab.key) return sum
    return sum + Number((byType[tab.key] && byType[tab.key].count) || 0)
  }, 0), [byType])
  const tabItems = useMemo(() => TYPE_TABS.map((tab) => ({
    ...tab,
    count: tab.key ? Number((byType[tab.key] && byType[tab.key].count) || 0) : totalCount,
  })), [byType, totalCount])

  const detail = detailId > 0 ? detailQuery.data || null : null
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailMovements = detail && Array.isArray(detail.movements) ? detail.movements : []
  const detailVoucher = detail && detail.voucher ? detail.voucher : null
  const detailSummary = (detail && detail.summary) || {}

  const filterDate = (setter) => (event) => { setter(event.target.value); setPage(1) }
  const filterKeyword = (value) => { setKeyword(value); setPage(1) }

  const openLink = (kind, id, number) => {
    if (!id || typeof navigate !== 'function') return false
    const opened = openDocumentDetail(kind, id, number, navigate)
    if (opened) setDetailId(0)
    return opened
  }

  const exportCsv = () => {
    if (!rows.length) {
      toast('当前筛选没有可导出的材料单据', 'warning')
      return
    }
    downloadCsv('生产材料单据-' + (typeTab || '全部') + '.csv',
      ['单据号', '类型', '单据日期', '会计期间', '生产工单', '仓库', '明细行数', '金额', '状态', '凭证号', '经办人', '备注'],
      rows.map((row) => [
        row.number, TYPE_LABELS[row.doc_type] || row.doc_type, row.date, row.period,
        row.work_order_number || '', row.warehouse_name || '', row.line_count,
        Number(row.total_amount).toFixed(2), row.status === 'posted' ? '已过账' : row.status,
        row.voucher_number || '', row.operator || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张材料单据', 'success')
  }

  const columns = [
    { key: 'number', title: '单据号', width: 148, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'doc_type', title: '类型', width: 96, render: (row) => <TypeBadge type={row.doc_type} /> },
    { key: 'date', title: '单据日期', width: 96, render: (row) => date(row.date) },
    { key: 'work_order_number', title: '生产工单', width: 140, render: (row) => row.work_order_number || '—' },
    { key: 'warehouse', title: '仓库', width: 110, render: (row) => row.warehouse_name || '—' },
    { key: 'line_count', title: '明细', width: 70, align: 'right', render: (row) => qty(row.line_count, 0) + ' 行' },
    { key: 'total_amount', title: '金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.total_amount)}</b> },
    { key: 'status', title: '状态', width: 80, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'voucher_number', title: '凭证', width: 108, render: (row) => row.voucher_number || <span className="erp-dim">—</span> },
    {
      key: '动作', title: '操作', width: 116,
      render: (row) => (
        <RowActions items={[
          { key: 'view', text: '查看详情', onClick: (event) => { event.stopPropagation(); setDetailId(row.id) } },
          { key: 'print', text: '打印', onClick: (event) => { event.stopPropagation(); setPrintId(row.id) } },
        ]} />
      ),
    },
  ]

  if (printId > 0) {
    if (printQuery.error) {
      return (
        <div>
          <ErrorBlock error={printQuery.error} title="读取打印单据失败" onRetry={() => printQuery.reload()} />
          <div style={{ marginTop: 10 }}>
            <Button icon="arrow-left" onClick={() => setPrintId(0)}>返回列表</Button>
          </div>
        </div>
      )
    }
    if (!printQuery.data) {
      return <div className="erp-loading"><span className="erp-spinner" />正在准备打印纸面…</div>
    }
    return (
      <MaterialDocPrint
        doc={printQuery.data}
        company={company.short_name || company.name || '公司'}
        onClose={() => setPrintId(0)}
      />
    )
  }

  return (
    <div>
      <PageHeader
        title="生产材料单据"
        subtitle={(company.short_name || company.name || '公司') + ' · 领料 / 补料 / 退料 / 倒冲独立单据，关联库存流水与会计凭证'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="材料单据" value={listQuery.loading && !listQuery.data ? '—' : qty(totalCount, 0)}
          icon="file-text" foot={<span>筛选范围内单据数量</span>} />
        <Kpi label="领料与倒冲出库" value={money(summary.out_amount)} icon="box"
          foot={<span>领料单 + 倒冲单金额</span>} />
        <Kpi label="退料入库" value={money(summary.return_amount)} icon="rotate-ccw"
          foot={<span>冲减直接材料</span>} />
        <Kpi label="补料需求" value={money(summary.supplement_amount)} icon="plus" tone="warn"
          foot={<span>只追加需求，不移动库存</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={typeTab} onChange={(value) => { setTypeTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">单据日期</span>
            <Input type="date" size="sm" value={fromDate} onChange={filterDate(setFromDate)} ariaLabel="起始日期" />
            <span className="erp-muted">至</span>
            <Input type="date" size="sm" value={toDate} onChange={filterDate(setToDate)} ariaLabel="结束日期" />
            <SearchInput value={keyword} onChange={(event) => filterKeyword(event.target.value)}
              placeholder="搜索单据号、工单号、物料或凭证号" />
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            共 {total} 张 · 金额 {money(summary.total_amount)}
          </span>
        )}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => setDetailId(row.id)}
          footer={total > 0
            ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            : undefined}
          emptyTitle="所选条件下没有生产材料单据"
          emptyDescription="在「生产订单」里执行领料、补料、退料或倒冲后会自动生成对应单据；可调整类型页签、日期区间或关键字后重试。"
        />
      )}

      <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
        <span>
          口径：领料（LL）与倒冲（DC）按库存加权均价出库并生成已过账凭证，退料（TL）按退回仓库加权均价入库冲减直接材料；
          补料（BL）只追加工单用料需求，数量与金额照记但不移动库存，因此没有库存流水与凭证。
          单据、库存流水与凭证在同一事务内写入，任一失败整体回滚。
        </span>
      </div>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '材料单据详情'}
        subtitle={detailRow
          ? (TYPE_LABELS[detailRow.doc_type] || '材料单据') + ' · ' + date(detailRow.date) +
            (detailRow.work_order_number ? ' · 工单 ' + detailRow.work_order_number : '')
          : '正在读取单据详情'}
        onClose={() => setDetailId(0)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow ? <Button icon="printer" onClick={() => { setDetailId(0); setPrintId(detailRow.id) }}>打印单据</Button> : null}
          </>
        )}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : (detailQuery.loading && !detailRow) ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取材料单据…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '单据号', value: <span className="erp-strong">{detailRow.number}</span> },
              { label: '单据类型', value: <TypeBadge type={detailRow.doc_type} /> },
              { label: '单据日期', value: date(detailRow.date) },
              { label: '会计期间', value: periodLabel(detailRow.period) },
              {
                label: '生产工单',
                value: detailRow.work_order_id
                  ? (
                    <Button variant="link" size="xs"
                      onClick={() => openLink('work_order', detailRow.work_order_id, detailRow.work_order_number)}>
                      {detailRow.work_order_number || '#' + detailRow.work_order_id}
                    </Button>
                  )
                  : '—',
              },
              { label: '仓库', value: detailRow.warehouse_name || '—' },
              { label: '单据金额', value: <b className="erp-num">{money(detailRow.total_amount)}</b> },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              {
                label: '会计凭证',
                value: detailVoucher
                  ? (
                    <Button variant="link" size="xs"
                      onClick={() => openLink('voucher', detailVoucher.id, detailVoucher.number)}>
                      {detailVoucher.number}
                    </Button>
                  )
                  : <span className="erp-dim">{detailRow.doc_type === 'supplement' ? '补料不出库，无凭证' : '—'}</span>,
              },
              { label: '经办人', value: detailRow.operator || '—' },
              { label: '创建时间', value: detailRow.created_at || '—' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />

            <div className="erp-divider" />
            <Section title={'单据明细（' + detailLines.length + ' 行）'} icon="layers" flush
              extra={<span className="erp-muted">数量合计 {qty(detailSummary.total_qty)} · 金额合计 {money(detailSummary.total_amount)}</span>}>
              <DataTable
                dense
                rows={detailLines}
                rowKey="id"
                columns={LINE_COLUMNS}
                loading={false}
                summary={[
                  { label: '数量合计', value: qty(detailSummary.total_qty) },
                  { label: '金额合计', value: money(detailSummary.total_amount) },
                  { label: '明细行数', value: detailSummary.line_count },
                ]}
                emptyTitle="该单据没有明细"
                emptyDescription="材料单据至少应有一行明细；若出现空明细，请检查生成动作的返回结果。"
              />
            </Section>

            <div className="erp-divider" />
            <Section title={'库存流水（' + detailMovements.length + ' 条）'} icon="list" flush
              extra={<span className="erp-muted">明细逐行关联 inventory_movements</span>}>
              {detailMovements.length ? (
                <DataTable
                  dense
                  rows={detailMovements}
                  rowKey="id"
                  columns={MOVEMENT_COLUMNS}
                  loading={false}
                  emptyTitle="没有关联库存流水"
                  emptyDescription="补料只追加用料需求，不移动库存。"
                />
              ) : (
                <div className="erp-warning-box is-warn" style={{ margin: 10 }}>
                  <span>
                    {detailRow.doc_type === 'supplement'
                      ? '补料只追加工单用料需求，不移动库存，因此没有库存流水；执行领料后才会按补料数量出库。'
                      : '该单据没有关联到库存流水，请核对生成动作的库存写入结果。'}
                  </span>
                </div>
              )}
            </Section>

            <div className="erp-divider" />
            <Section title="会计凭证" icon="file-text" flush
              extra={detailVoucher ? <span className="erp-muted">{detailVoucher.summary || ''}</span> : null}>
              {detailVoucher ? (
                <div style={{ padding: '0 10px 12px' }}>
                  <DescriptionList items={[
                    { label: '凭证号', value: detailVoucher.number },
                    { label: '凭证日期', value: date(detailVoucher.date) },
                    { label: '会计期间', value: periodLabel(detailVoucher.period) },
                    { label: '凭证状态', value: <StatusBadge status={detailVoucher.status} /> },
                    { label: '摘要', value: detailVoucher.summary || '—' },
                    {
                      label: '凭证分录',
                      value: (Array.isArray(detailVoucher.entries) ? detailVoucher.entries.length : 0) + ' 行',
                    },
                  ]} />
                  <DataTable
                    dense
                    rows={Array.isArray(detailVoucher.entries) ? detailVoucher.entries : []}
                    rowKey="id"
                    columns={VOUCHER_COLUMNS}
                    loading={false}
                    emptyTitle="凭证没有分录"
                    emptyDescription="自动凭证至少应有两行分录。"
                  />
                </div>
              ) : (
                <div className="erp-warning-box is-warn" style={{ margin: 10 }}>
                  <span>
                    {detailRow.doc_type === 'supplement'
                      ? '补料不产生会计凭证；补料数量在领料出库时才归集直接材料并生成凭证。'
                      : '该单据没有关联会计凭证，请核对凭证生成结果。'}
                  </span>
                </div>
              )}
            </Section>
          </>
        ) : <ErrorBlock error="未返回材料单据数据" onRetry={() => detailQuery.reload()} />}
      </Drawer>
    </div>
  )
}
