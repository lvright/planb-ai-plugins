/**
 * 运营分析：按会计期间或日期区间汇总审批效率、发货物流执行与 CAPA 存量。
 *
 * 数据来自只读接口 /reports/operations：审批平均决策时长 = decided_at - created_at
 * （已决策），待办账龄为当前积压存量；发货物流按发货日期统计，运单号覆盖率与
 * 平均发货时长只算已发货单据；CAPA 为当前存量。页面分审批效率 / 物流跟踪 / CAPA
 * 三个区块，并给出近 6 期审批完成与发货趋势。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Input, Kpi, LoadingBlock, PageHeader, Progress,
  Section, Segmented, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { LineChart, MiniBars } from '../../charts.jsx'
import { Icon } from '../../icons.jsx'
import { monthRange, pctRaw, qty, shortPeriod } from '../../format.js'
import {
  downloadCsv, periodOptionsOf, periodsOf, printReport, ReportPaper, ReportSignature, todayText,
} from './report-common.jsx'

const MODE_OPTIONS = [
  { value: 'period', label: '按会计期间' },
  { value: 'range', label: '按日期区间' },
]

const AGING_ROWS = [
  { key: 'lt_1d', label: '不足 1 天', tone: '' },
  { key: 'd1_3', label: '1–3 天', tone: '' },
  { key: 'd3_7', label: '3–7 天', tone: 'warn' },
  { key: 'gt_7', label: '超过 7 天', tone: 'danger' },
]

const LOGISTICS_ROWS = [
  { key: 'pending', label: '待发运' },
  { key: 'in_transit', label: '运输中' },
  { key: 'delivered', label: '已签收' },
  { key: 'exception', label: '异常' },
]

const DELIVERY_ROWS = [
  { key: 'draft', label: '草稿', tone: '' },
  { key: 'shipped', label: '已发货', tone: 'success' },
  { key: 'cancelled', label: '已作废', tone: 'warn' },
]

function numOf(value) {
  return Number(value) || 0
}

/** 时长展示：不足 48 小时按小时，超过按天，保留 1 位小数。 */
function hoursLabel(value) {
  const hours = numOf(value)
  if (hours >= 48) return (hours / 24).toFixed(1) + ' 天'
  return hours.toFixed(1) + ' 小时'
}

/** 默认区间取当前会计期间的自然月；没有期间档案时回退到当前自然月。 */
function initialRangeOf(bootstrap, currentPeriod) {
  const rows = periodsOf(bootstrap)
  if (!rows.length) {
    const range = monthRange(currentPeriod)
    return { from: range.from, to: range.to }
  }
  const current = rows.find((row) => row.period === currentPeriod) || rows[rows.length - 1]
  return { from: current.start_date || '', to: current.end_date || '' }
}

export default function OperationsAnalysisPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const periodRows = useMemo(() => periodsOf(bootstrap), [bootstrap])
  const initialRange = useMemo(() => initialRangeOf(bootstrap, currentPeriod), [bootstrap, currentPeriod])

  const [mode, setMode] = useState('period')
  const [period, setPeriod] = useState(currentPeriod || '')
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [tab, setTab] = useState('approval')

  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : (currentPeriod || ''))
  const periodRow = periodRows.find((item) => item.period === targetPeriod)
  const closed = mode === 'period' && Boolean(periodRow && periodRow.status === 'closed')

  const params = mode === 'range' ? { from, to } : { period: targetPeriod }
  const query = useQuery('/reports/operations', params)
  const report = query.data || {}
  const approval = report.approval || {}
  const logistics = report.logistics || {}
  const capa = report.capa || {}
  const trend = Array.isArray(report.trend) ? report.trend : []
  const aging = approval.pending_aging || {}
  const byDocType = Array.isArray(approval.by_doc_type) ? approval.by_doc_type : []
  const byCarrier = Array.isArray(logistics.by_carrier) ? logistics.by_carrier : []
  const logisticsStatus = logistics.logistics_status || {}

  const rangeLabel = mode === 'range'
    ? (from || '—') + ' 至 ' + (to || '—')
    : (targetPeriod || '—')
  const isEmpty = !query.loading && Boolean(query.data) &&
    numOf(approval.total) === 0 && numOf(logistics.delivery_total) === 0 && numOf(capa.total) === 0

  const agingRows = AGING_ROWS.map((item) => ({ label: item.label, value: numOf(aging[item.key]), tone: item.tone }))
  const logisticsRows = LOGISTICS_ROWS.map((item) => ({ label: item.label, value: numOf(logisticsStatus[item.key]), tone: item.key === 'exception' ? 'danger' : item.key === 'delivered' ? 'success' : '' }))
  const deliveryRows = DELIVERY_ROWS.map((item) => ({ label: item.label, value: numOf(logistics[item.key]), tone: item.tone }))

  const trendData = trend.map((item) => ({
    label: shortPeriod(item.month),
    approval: numOf(item.approval_completed),
    delivery: numOf(item.delivery_shipped),
  }))

  const switchMode = (next) => {
    if (next === mode) return
    setMode(next)
    if (next === 'range') {
      const range = monthRange(targetPeriod)
      setFrom(range.from || (targetPeriod ? targetPeriod + '-01' : ''))
      setTo(range.to || '')
    }
  }

  const resetRange = () => {
    const range = monthRange(targetPeriod)
    setFrom(range.from || initialRange.from)
    setTo(range.to || initialRange.to)
  }

  const exportCsv = () => {
    if (!query.data) {
      toast('运营分析报表尚未加载完成，请稍后再导出。', 'warning')
      return
    }
    const rows = [
      ['审批效率', '申请合计', numOf(approval.total), '按申请创建日期统计'],
      ['审批效率', '待审批', numOf(approval.pending), ''],
      ['审批效率', '已通过', numOf(approval.approved), ''],
      ['审批效率', '已驳回', numOf(approval.rejected), ''],
      ['审批效率', '已撤销', numOf(approval.cancelled), ''],
      ['审批效率', '平均决策时长(小时)', numOf(approval.avg_decision_hours), '已决策 ' + numOf(approval.decided) + ' 单'],
    ]
    for (const item of AGING_ROWS) {
      rows.push(['审批效率·待办账龄', item.label, numOf(aging[item.key]), '当前积压 ' + numOf(aging.total) + ' 单'])
    }
    for (const item of byDocType) {
      rows.push(['审批效率·单据类型', (item.label || item.doc_type) + ' 申请数', numOf(item.total),
        '已通过 ' + numOf(item.approved) + ' / 已驳回 ' + numOf(item.rejected) + '，平均 ' + hoursLabel(item.avg_hours)])
    }
    rows.push(['发货物流', '发货单合计', numOf(logistics.delivery_total), '按发货日期统计'])
    for (const item of DELIVERY_ROWS) {
      rows.push(['发货物流·单据状态', item.label, numOf(logistics[item.key]), ''])
    }
    for (const item of LOGISTICS_ROWS) {
      rows.push(['发货物流·物流状态', item.label, numOf(logisticsStatus[item.key]), ''])
    }
    rows.push(['发货物流', '运单号覆盖率(%)', numOf(logistics.tracking_rate), '已发货 ' + numOf(logistics.shipped) + ' 单'])
    rows.push(['发货物流', '平均发货时长(小时)', numOf(logistics.avg_ship_hours), 'shipped_at - created_at'])
    for (const item of byCarrier) {
      rows.push(['发货物流·承运商', item.carrier + ' 发货单', numOf(item.shipped),
        '已签收 ' + numOf(item.delivered) + '，签收率 ' + pctRaw(item.delivered_rate)])
    }
    rows.push(['CAPA', '未关闭', numOf(capa.open), '待处理 / 进行中 / 待验证，当前存量'])
    rows.push(['CAPA', '其中逾期', numOf(capa.overdue), '计划完成日期早于今天'])
    rows.push(['CAPA', '已关闭', numOf(capa.closed), ''])
    rows.push(['CAPA', '平均关闭时长(小时)', numOf(capa.avg_close_hours), 'verified_at - created_at'])
    for (const item of trend) {
      rows.push(['近 6 期趋势', item.month + ' 审批完成', numOf(item.approval_completed), '按 decided_at 月份'])
      rows.push(['近 6 期趋势', item.month + ' 发货', numOf(item.delivery_shipped), '按 shipped_at 月份'])
    }
    downloadCsv('运营分析-' + rangeLabel.replace(/\s+/g, '') + '.csv', ['分类', '项目', '数值', '说明'], rows)
    toast('已导出运营分析数据', 'success')
  }

  const header = (
    <PageHeader
      title="运营分析"
      badge={<Badge tone={closed ? 'neutral' : 'success'}>{mode === 'range' ? '区间报表' : (closed ? '已结账' : '进行中')}</Badge>}
      subtitle={(company.short_name || company.name || '公司') + ' · ' + rangeLabel + ' · 审批效率与发货物流执行'}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
          <Button icon="printer" onClick={printReport}>打印</Button>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
    />
  )

  const toolbar = (
    <Toolbar
      left={(
        <>
          <Segmented options={MODE_OPTIONS} value={mode} onChange={switchMode} />
          {mode === 'period' ? (
            <>
              <span className="erp-toolbar-label">会计期间</span>
              <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            </>
          ) : (
            <>
              <span className="erp-toolbar-label">起始日期</span>
              <span style={{ width: 148 }}><Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></span>
              <span className="erp-toolbar-label">截止日期</span>
              <span style={{ width: 148 }}><Input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></span>
              <Button size="sm" onClick={resetRange}>重置区间</Button>
            </>
          )}
          <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
      right={<span className="erp-small erp-muted">审批按申请创建日期、发货物流按发货日期、CAPA 为当前存量</span>}
    />
  )

  if (query.error) {
    return (
      <div>
        {header}
        {toolbar}
        <ErrorBlock error={query.error} onRetry={() => query.reload()} />
      </div>
    )
  }
  if (query.loading && !query.data) {
    return (
      <div>
        {header}
        {toolbar}
        <LoadingBlock label="正在汇总运营数据…" rows={7} />
      </div>
    )
  }

  const docTypeColumns = [
    {
      key: 'label', title: '单据类型', width: 150,
      render: (row) => <span className="erp-strong">{row.label || row.doc_type}</span>,
    },
    { key: 'total', title: '申请数', align: 'right', width: 84, render: (row) => <span className="erp-num">{qty(row.total, 0)}</span> },
    { key: 'approved', title: '已通过', align: 'right', width: 84, render: (row) => <span className="erp-num" style={{ color: 'var(--success)' }}>{qty(row.approved, 0)}</span> },
    { key: 'rejected', title: '已驳回', align: 'right', width: 84, render: (row) => <span className="erp-num" style={{ color: numOf(row.rejected) > 0 ? 'var(--danger)' : undefined }}>{qty(row.rejected, 0)}</span> },
    { key: 'pending', title: '待审批', align: 'right', width: 84, render: (row) => <span className="erp-num">{qty(row.pending, 0)}</span> },
    { key: 'avg_hours', title: '平均决策时长', align: 'right', width: 128, render: (row) => <span className="erp-num">{numOf(row.avg_hours) > 0 ? hoursLabel(row.avg_hours) : '—'}</span> },
  ]

  const carrierColumns = [
    { key: 'carrier', title: '承运商', width: 150, render: (row) => <span className="erp-strong">{row.carrier || '未填写'}</span> },
    { key: 'shipped', title: '发货单', align: 'right', width: 88, render: (row) => <span className="erp-num">{qty(row.shipped, 0)}</span> },
    { key: 'delivered', title: '已签收', align: 'right', width: 88, render: (row) => <span className="erp-num">{qty(row.delivered, 0)}</span> },
    {
      key: 'delivered_rate', title: '签收率', width: 170,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="erp-num" style={{ width: 48, textAlign: 'right' }}>{pctRaw(row.delivered_rate)}</span>
          <span style={{ flex: 1, minWidth: 40 }}>
            <Progress value={numOf(row.delivered_rate)} tone={numOf(row.delivered_rate) >= 90 ? 'success' : undefined} />
          </span>
        </div>
      ),
    },
  ]

  const capaColumns = [
    { key: 'item', title: '指标', width: 160, render: (row) => <span className="erp-strong">{row.item}</span> },
    { key: 'value', title: '数值', align: 'right', width: 120, render: (row) => <span className="erp-num">{row.value}</span> },
    { key: 'desc', title: '口径', render: (row) => <span className="erp-small erp-muted">{row.desc}</span> },
  ]

  const capaRows = [
    { item: '未关闭 CAPA', value: qty(capa.open, 0), desc: '待处理 / 进行中 / 待验证（当前存量）' },
    { item: '其中逾期', value: qty(capa.overdue, 0), desc: '计划完成日期早于今天' },
    { item: '已关闭', value: qty(capa.closed, 0), desc: '验证通过并关闭' },
    { item: '平均关闭时长', value: hoursLabel(capa.avg_close_hours), desc: 'verified_at - created_at，只算已关闭记录' },
    { item: 'CAPA 总数', value: qty(capa.total, 0), desc: '含已作废记录' },
  ]

  const approvalBlock = (
    <div className="erp-split-2">
      <Section title="按单据类型" icon="table" extra={<span className="erp-muted">{byDocType.length} 类单据</span>} flush>
        <DataTable
          dense
          rows={byDocType}
          rowKey="doc_type"
          columns={docTypeColumns}
          loading={query.loading}
          emptyTitle="统计范围没有审批申请"
          emptyDescription="销售订单、采购订单、付款单等单据发起审批后，会按单据类型汇总到这里。"
        />
      </Section>
      <Section title="待办账龄" icon="clock" extra={<span className="erp-muted">当前积压 {qty(aging.total, 0)} 单</span>}>
        <MiniBars rows={agingRows} formatter={(value) => qty(value, 0) + ' 单'} />
        <div className="erp-divider" />
        <div className="erp-small erp-muted">
          待审批 {qty(approval.pending, 0)} 单（统计范围内）· 待办账龄为当前积压存量，不随统计范围变化；
          超过 7 天的待办用琥珀条标记。
        </div>
      </Section>
    </div>
  )

  const logisticsBlock = (
    <div className="erp-split-2">
      <Section title="物流状态分布" icon="truck">
        <MiniBars rows={logisticsRows} formatter={(value) => qty(value, 0) + ' 单'} />
        <div className="erp-divider" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <span className="erp-small erp-muted" style={{ width: 96 }}>运单号覆盖率</span>
          <span style={{ flex: 1 }}><Progress value={numOf(logistics.tracking_rate)} tone={numOf(logistics.tracking_rate) >= 90 ? 'success' : 'warn'} /></span>
          <span className="erp-num" style={{ width: 52, textAlign: 'right' }}>{pctRaw(logistics.tracking_rate)}</span>
        </div>
        <div className="erp-small erp-muted">
          已发货 {qty(logistics.shipped, 0)} 单 · 平均发货时长 {hoursLabel(logistics.avg_ship_hours)}（shipped_at - created_at）
        </div>
        <div className="erp-divider" />
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          {deliveryRows.map((item) => (
            <span key={item.label} className="erp-small" style={{ color: 'var(--ink-3)' }}>
              {item.label} <b className="erp-num" style={{ color: 'var(--ink)' }}>{qty(item.value, 0)}</b>
            </span>
          ))}
        </div>
      </Section>
      <Section title="承运商跟踪" icon="package" extra={<span className="erp-muted">{byCarrier.length} 家承运商</span>} flush>
        <DataTable
          dense
          rows={byCarrier}
          rowKey="carrier"
          columns={carrierColumns}
          loading={query.loading}
          emptyTitle="统计范围没有已发货单据"
          emptyDescription="发货通知单发货后，承运商与物流状态会汇总到这里；草稿与已作废单据不计入签收率。"
        />
      </Section>
    </div>
  )

  const capaBlock = (
    <div>
      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="未关闭 CAPA" value={qty(capa.open, 0)} icon="alert-circle" tone={numOf(capa.open) > 0 ? 'warn' : undefined} foot={<span>待处理 / 进行中 / 待验证</span>} />
        <Kpi label="逾期 CAPA" value={qty(capa.overdue, 0)} icon="clock" tone={numOf(capa.overdue) > 0 ? 'warn' : undefined} foot={<span>计划完成日期早于今天</span>} />
        <Kpi label="已关闭" value={qty(capa.closed, 0)} icon="check-circle" foot={<span>验证通过并关闭</span>} />
        <Kpi label="平均关闭时长" value={hoursLabel(capa.avg_close_hours)} icon="activity" foot={<span>verified_at - created_at</span>} />
      </div>
      <Section title="CAPA 指标" icon="shield" extra={<span className="erp-muted">当前时点存量</span>} flush>
        <DataTable dense rows={capaRows} rowKey="item" columns={capaColumns} loading={query.loading} emptyTitle="暂无 CAPA 数据" emptyDescription="质量问题登记 CAPA 后，未关闭、逾期与关闭情况会汇总到这里。" />
      </Section>
    </div>
  )

  return (
    <div>
      {header}
      {toolbar}

      <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
        <Icon name="info" size={14} />
        <span>
          统计口径：审批效率按申请创建日期落在统计范围内统计，平均决策时长 = decided_at - created_at（已决策）；
          待办账龄是当前积压存量；发货物流按发货日期过滤，运单号覆盖率 = 有运单号 / 已发货；CAPA 为当前存量。
          趋势取截至查询结束月的近 6 个自然月，审批完成按 decided_at 月份、发货按 shipped_at 月份。
          数据于 {report.generated_at ? String(report.generated_at).slice(0, 19) : todayText()} 汇总。
        </span>
      </div>

      {isEmpty ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="alert-triangle" size={14} />
          <span>所选统计范围没有审批申请、发货通知与 CAPA 记录，请调整会计期间或日期区间。</span>
        </div>
      ) : null}

      <ReportPaper
        title="运营分析表"
        company={company.name || ''}
        meta={['统计范围：' + rangeLabel, '制表日期：' + todayText()]}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 12, marginBottom: 12 }}>
          <Kpi
            label="审批平均时长" value={hoursLabel(approval.avg_decision_hours)} icon="clock"
            foot={<span>已决策 {qty(approval.decided, 0)} 单 · 区间申请 {qty(approval.total, 0)} 单</span>}
          />
          <Kpi
            label="待审批" value={qty(approval.pending, 0)} icon="check-circle"
            tone={numOf(aging.gt_7) > 0 ? 'warn' : undefined}
            foot={<span>当前积压 {qty(aging.total, 0)} 单 · 超 7 天 {qty(aging.gt_7, 0)} 单</span>}
          />
          <Kpi
            label="发货单" value={qty(logistics.shipped, 0)} icon="truck"
            foot={<span>发货单合计 {qty(logistics.delivery_total, 0)} · 草稿 {qty(logistics.draft, 0)}</span>}
          />
          <Kpi
            label="物流异常" value={qty(logisticsStatus.exception, 0)} icon="alert-triangle"
            tone={numOf(logisticsStatus.exception) > 0 ? 'warn' : undefined}
            foot={<span>已签收 {qty(logisticsStatus.delivered, 0)} 单 · 运输中 {qty(logisticsStatus.in_transit, 0)} 单</span>}
          />
        </div>

        <Section title="近 6 期审批完成与发货趋势" icon="chart-line" extra={<span className="erp-muted">按月份升序，含查询结束月</span>}>
          {trendData.length ? (
            <LineChart
              height={220}
              data={trendData}
              series={[
                { key: 'approval', label: '审批完成', color: 'var(--accent)' },
                { key: 'delivery', label: '发货', color: 'var(--success)' },
              ]}
              formatter={(value) => qty(value, 0)}
            />
          ) : <div className="erp-small erp-muted" style={{ padding: '22px 0' }}>暂无趋势数据。</div>}
        </Section>

        <div style={{ height: 12 }} />

        <Tabs
          items={[
            { key: 'approval', label: '审批效率', count: numOf(approval.total) },
            { key: 'logistics', label: '物流跟踪', count: numOf(logistics.delivery_total) },
            { key: 'capa', label: 'CAPA', count: numOf(capa.open) },
          ]}
          value={tab}
          onChange={setTab}
        />
        <div style={{ marginTop: 12 }}>
          {tab === 'approval' ? approvalBlock : tab === 'logistics' ? logisticsBlock : capaBlock}
        </div>

        <div style={{ height: 12 }} />
        <div className="erp-warning-box is-info">
          <span>
            数据来源：审批申请（approval_requests）、销售发货通知（sales_deliveries）与 CAPA 记录（capa_records），
            全部为只读聚合，不写业务数据与审计；统计范围外或将来到期的单据不参与当前口径。
          </span>
        </div>
        <ReportSignature items={['制表：运营管理部', '复核：财务部', '打印：' + todayText()]} />
      </ReportPaper>
    </div>
  )
}
