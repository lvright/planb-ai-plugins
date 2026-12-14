/**
 * 工单成本：按期间把工单的材料、直接人工与制造费用归集为成本卡，并给出完工/在制与材料差异。
 *
 * 材料取工单库存流水净额，工单没有领料流水时按已领数量回退；人工与制造费用按工单工时
 * 占本期总工时比例分摊。列表可筛选、分页与导出，行详情展示成本构成、材料实际 vs 标准
 * 与分摊口径；全部为只读计算，不新增凭证。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery, useDebounced } from '../../hooks.js'
import {
  Button, DataTable, DescriptionList, Drawer, ErrorBlock, Kpi, PageHeader, Pagination,
  Progress, SearchInput, Section, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { date, money, pct, periodLabel, qty } from '../../format.js'
import { downloadCsv, periodOptionsOf } from '../supply/kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'planned', label: '已计划' },
  { key: 'released', label: '已下达' },
  { key: 'in_progress', label: '生产中' },
  { key: 'completed', label: '已完工' },
  { key: 'closed', label: '已关闭' },
]

const FOCUS_KEY = 'planb-erp.work-order-cost.focus'

const MATERIAL_SOURCE_LABELS = {
  movement: '库存流水净额',
  issued: '已领数量 × 领料单价',
  mixed: '流水净额与已领数量混合',
  none: '无领料',
}

const HOURS_SOURCE_LABELS = { actual: '实际工时', plan: '计划工时', none: '无工时' }

const OVERHEAD_SOURCE_LABELS = { voucher: '5101 结转', cost_allocation: '成本核算分配', none: '未归集' }

/**
 * 生产订单详情跳转过来时定位到指定工单：只读取一次并立即清除，避免下次进入误开抽屉。
 * 本地存储不可用时退化为打开当前期间列表。
 */
function takeFocusTarget() {
  try {
    const raw = window.localStorage.getItem(FOCUS_KEY)
    if (!raw) return null
    window.localStorage.removeItem(FOCUS_KEY)
    const parsed = JSON.parse(raw)
    const id = Number(parsed && parsed.id)
    if (!(id > 0)) return null
    const focusPeriod = String((parsed && parsed.period) || '')
    return { id, period: /^\d{4}-\d{2}$/.test(focusPeriod) ? focusPeriod : '' }
  } catch {
    return null
  }
}

const MATERIAL_COLUMNS = [
  { key: 'material', title: '物料', width: 210, render: (row) => <span>{row.code ? <span className="erp-strong">{row.code}</span> : null} {row.name || '—'}</span> },
  { key: 'spec', title: '规格', width: 140, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'required_qty', title: '需求数量', width: 96, align: 'right', render: (row) => qty(row.required_qty) },
  { key: 'issued_qty', title: '已领数量', width: 96, align: 'right', render: (row) => qty(row.issued_qty) },
  { key: 'unit_cost', title: '领料单价', width: 104, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'standard_cost', title: '标准成本', width: 112, align: 'right', render: (row) => money(row.standard_cost) },
  { key: 'actual_cost', title: '实际成本', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.actual_cost)}</b> },
  { key: 'variance', title: '差异', width: 104, align: 'right', render: (row) => money(row.variance, { sign: true }) },
]

export default function WorkOrderCostsPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [focus] = useState(takeFocusTarget)
  const [period, setPeriod] = useState(() => (focus && focus.period ? focus.period : currentPeriod || ''))
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : period)

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [detailId, setDetailId] = useState(focus ? focus.id : 0)

  const listQuery = useQuery('/production/work-order-costs', {
    period: targetPeriod, q: search, status: statusTab, page, pageSize,
  })
  const detailQuery = useQuery('/production/work-orders/' + detailId + '/cost', {}, { enabled: detailId > 0 })

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const pools = (listQuery.data && listQuery.data.pools) ? listQuery.data.pools : {}

  const detail = detailId > 0 ? detailQuery.data || null : null
  const detailRow = detail && detail.row ? detail.row : null
  const detailMaterials = (detail && Array.isArray(detail.materials)) ? detail.materials : []
  const detailSummary = (detail && detail.summary) ? detail.summary : {}
  const detailHours = (detail && detail.hours) ? detail.hours : {}
  const detailAllocation = (detail && detail.allocation) ? detail.allocation : {}
  const detailFlow = (detail && detail.material_flow) ? detail.material_flow : {}

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的工单成本', 'warning'); return }
    downloadCsv('工单成本-' + targetPeriod + '.csv',
      ['工单号', '下单日期', '会计期间', '成品编码', '成品名称', '计划数量', '完工数量', '状态',
        '材料成本', '直接人工', '制造费用', '工单总成本', '完工成本', '在产品', '单位成本',
        '标准材料成本', '材料差异', '工时', '工时占比'],
      rows.map((row) => [
        row.number, row.date, row.period, row.material_code || '', row.material_name || '',
        row.qty, row.completed_qty, row.status,
        Number(row.material_cost).toFixed(2), Number(row.labor_cost).toFixed(2),
        Number(row.overhead_cost).toFixed(2), Number(row.total_cost).toFixed(2),
        Number(row.completed_cost).toFixed(2), Number(row.wip_cost).toFixed(2),
        Number(row.unit_cost).toFixed(2), Number(row.standard_material_cost).toFixed(2),
        Number(row.material_variance).toFixed(2), Number(row.hours).toFixed(2),
        (Number(row.hours_share) * 100).toFixed(2) + '%',
      ]))
    toast('已导出 ' + rows.length + ' 张工单成本', 'success')
  }

  const columns = [
    { key: 'number', title: '工单号', width: 142, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'product', title: '成品', width: 200,
      render: (row) => <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>,
    },
    {
      key: 'qty', title: '计划 / 完工', width: 120, align: 'right',
      render: (row) => <span className="erp-num">{qty(row.qty)} / {qty(row.completed_qty)}</span>,
    },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'material_cost', title: '材料成本', width: 112, align: 'right', render: (row) => money(row.material_cost) },
    {
      key: 'total_cost', title: '总成本', width: 120, align: 'right',
      render: (row) => <b className="erp-num">{money(row.total_cost)}</b>,
    },
    { key: 'unit_cost', title: '单位成本', width: 108, align: 'right', render: (row) => money(row.unit_cost) },
  ]

  const detailFootnote = (() => {
    const sourceText = MATERIAL_SOURCE_LABELS[detailRow && detailRow.material_source] || '—'
    if (!detailRow) return ''
    if (detailRow.material_source === 'movement') {
      return '材料成本按库存流水归集：领料 ' + money(detailFlow.out_amount) + '，退料 ' + money(detailFlow.return_amount) + '，净额 ' + money(detailSummary.material_cost) + '。'
    }
    if (detailRow.material_source === 'issued' || detailRow.material_source === 'mixed') {
      return '工单没有完整的领料流水（如 MES 报工领料），材料成本按已领数量 × 领料单价回退估算，口径：' + sourceText + '。'
    }
    return '工单尚未领料，材料成本为 0；标准材料成本仅表示按 BOM 展开的计划用料金额。'
  })()

  return (
    <div>
      <PageHeader
        title="工单成本"
        subtitle={(company.short_name || company.name || '公司') + ' · ' + periodLabel(targetPeriod) + ' · 按工单归集材料、人工与制造费用'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => { setPeriod(event.target.value); setPage(1) }}
              options={periodOptions} size="sm" />
            <SearchInput value={keyword} onChange={(event) => changeFilter(setKeyword)(event.target.value)}
              placeholder="搜索工单号、成品或车间" />
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            共 {total} 张 · 总成本 {money(summary.total_cost)} · 在产品 {money(summary.wip_cost)}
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
          emptyTitle="所选期间没有生产工单"
          emptyDescription="切换会计期间，或调整状态与关键字；工单下达并领料后，这里会归集实际材料、人工与制造费用。"
        />
      )}

      <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
        <span>
          口径：材料 = 工单库存流水净额（领料减退料，无流水时按已领数量 × 领料单价回退）；
          人工 = 本期 5001 应发工资 + 16% 单位社保，制造费用 = 本期 5101 结转到 5001 的金额；
          两者按本工单工时占本期全部工单总工时比例分摊（无实际工时时用计划工时），
          分摊范围为 {pools.total_hours ? qty(pools.total_hours) + ' h' : '无'} 总工时、人工池 {money(pools.labor_pool)}、制造费用池 {money(pools.overhead_pool)}。
          材料差异 = 实际材料成本 - 标准材料成本，金额保留两位小数。
        </span>
      </div>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number + ' 成本卡' : '工单成本卡'}
        subtitle={detailRow
          ? (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '') + ' · ' + detailRow.period
          : '正在读取工单成本'}
        onClose={() => setDetailId(0)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow ? (
              <Button icon="download" onClick={() => exportCsv()} disabled={!rows.length}>导出列表</Button>
            ) : null}
          </>
        )}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : (detailQuery.loading && !detailRow) ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取工单成本…</div>
        ) : detailRow ? (
          <>
            <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
              <Kpi label="材料成本" value={money(detailSummary.material_cost)} icon="box"
                foot={<span>{MATERIAL_SOURCE_LABELS[detailRow.material_source] || '—'}</span>} />
              <Kpi label="直接人工" value={money(detailSummary.labor_cost)} icon="users"
                foot={<span>工时占比 {pct(detailHours.share || 0, 2)}</span>} />
              <Kpi label="制造费用" value={money(detailSummary.overhead_cost)} icon="factory"
                foot={<span>{OVERHEAD_SOURCE_LABELS[detailAllocation.overhead_source] || '—'}</span>} />
              <Kpi label="工单总成本" value={money(detailSummary.total_cost)} icon="calculator" tone="accent"
                foot={<span>计划数量 {qty(detailRow.qty)}</span>} />
              <Kpi label="完工成本" value={money(detailSummary.completed_cost)} icon="check-circle"
                foot={<span>完工 {qty(detailRow.completed_qty)} / {qty(detailRow.qty)}</span>} />
              <Kpi label="在产品" value={money(detailSummary.wip_cost)} icon="clock"
                foot={<span>完工进度 {Number(detailRow.progress || 0).toFixed(1)}%</span>} />
            </div>
            <DescriptionList items={[
              { label: '会计期间', value: detailRow.period },
              { label: '下单日期', value: date(detailRow.date) },
              { label: '成品', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
              { label: 'BOM', value: detailRow.bom_code || '—' },
              { label: '计划数量 / 完工数量', value: qty(detailRow.qty) + ' / ' + qty(detailRow.completed_qty) },
              { label: '单位成本', value: <b className="erp-num">{money(detailSummary.unit_cost)}</b> },
              { label: '标准材料成本', value: money(detailRow.standard_material_cost) },
              { label: '材料差异（实际 - 标准）', value: money(detailRow.material_variance, { sign: true }) },
              { label: '工单工时', value: qty(detailHours.hours) + ' h · ' + (HOURS_SOURCE_LABELS[detailHours.source] || '—') },
              { label: '本期总工时', value: qty(detailHours.total_hours) + ' h' },
              { label: '工时占比', value: pct(detailHours.share || 0, 2) },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '车间', value: detailRow.workshop || '—' },
            ]} />

            <div className="erp-divider" />
            <Section title="材料明细（实际 vs 标准）" icon="layers"
              extra={<span className="erp-muted">差异 = 实际成本 - 标准成本</span>} flush>
              <DataTable
                dense
                rows={detailMaterials}
                rowKey={(row, index) => (row.id ? row.id : 'material-' + row.material_id + '-' + index)}
                columns={MATERIAL_COLUMNS}
                loading={false}
                summary={[
                  { label: '标准材料成本', value: money(detailRow.standard_material_cost) },
                  { label: '实际材料成本', value: money(detailRow.material_cost) },
                  { label: '材料差异', value: money(detailRow.material_variance, { sign: true }) },
                ]}
                emptyTitle="该工单没有材料明细"
                emptyDescription="工单用料为空，或尚未领料；成本卡只含人工与制造费用。"
              />
            </Section>

            <div className="erp-divider" />
            <Section title="工时与分摊口径" icon="clock">
              {Number(detailRow.progress || 0) > 0 ? (
                <div style={{ marginBottom: 10 }}>
                  <div className="erp-row is-between" style={{ marginBottom: 4 }}>
                    <span className="erp-small erp-strong">完工进度</span>
                    <span className="erp-small erp-num">{Number(detailRow.progress || 0).toFixed(1)}%</span>
                  </div>
                  <Progress value={detailRow.progress} tone={Number(detailRow.progress) >= 100 ? 'success' : undefined} />
                </div>
              ) : null}
              <DescriptionList items={[
                { label: '直接人工池', value: money(detailAllocation.labor_pool) },
                { label: '其中：生产成本应发工资', value: money(detailAllocation.labor_wage) },
                { label: '其中：单位社保（16%）', value: money(detailAllocation.labor_social) },
                { label: '制造费用池', value: money(detailAllocation.overhead_pool) },
                { label: '制造费用来源', value: OVERHEAD_SOURCE_LABELS[detailAllocation.overhead_source] || '—' },
                { label: '本期全部工单总工时', value: qty(detailAllocation.total_hours) + ' h' },
                { label: '本工单工时占比', value: pct(detailAllocation.share || 0, 2) },
                { label: '人工分摊', value: money(detailSummary.labor_cost) },
                { label: '制造费用分摊', value: money(detailSummary.overhead_cost) },
                { label: '材料归集口径', value: MATERIAL_SOURCE_LABELS[detailRow.material_source] || '—' },
              ]} />
              <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
                <span>
                  {detailFootnote}
                  {' '}
                  人工与制造费用按本期全部工单工时占比分摊（过滤与分页不改变分摊基础），
                  金额保留两位小数；工单没有实际工时时用计划工时参与分摊。
                </span>
              </div>
            </Section>
          </>
        ) : <ErrorBlock error="未返回工单成本数据" onRetry={() => detailQuery.reload()} />}
      </Drawer>
    </div>
  )
}
