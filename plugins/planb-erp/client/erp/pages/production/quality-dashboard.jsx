/**
 * 质量看板：按会计期间汇总质量检验、结论分布、类型结构、近 6 期趋势、
 * 不合格 Top 物料、供应商质量与逾期 CAPA。
 *
 * 数据全部来自 /quality/dashboard 的只读汇总；CAPA 未关闭与逾期是当前时点存量，
 * 不随期间变化。宿主样式会对带表格的列表页隐藏 .erp-kpi-grid，本页是看板页，
 * KPI 改用内联网格承载，避免统计卡被列表页规则隐藏。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Kpi, LoadingBlock, PageHeader, Progress, RowActions,
  Section, Select, Toolbar,
} from '../../ui.jsx'
import { Donut, LineChart, MiniBars } from '../../charts.jsx'
import { Icon } from '../../icons.jsx'
import { date, pctRaw, qty, shortPeriod } from '../../format.js'
import { downloadCsv, periodOptionsOf, periodsOf, todayText } from '../supply/kit.jsx'

const CAPA_PREFILL_KEY = 'planb-erp-capa-prefill'

const CAPA_STATUS_META = {
  open: { label: '待处理', tone: 'amber' },
  in_progress: { label: '进行中', tone: 'accent' },
  pending_verify: { label: '待验证', tone: 'sky' },
  closed: { label: '已关闭', tone: 'neutral' },
  cancelled: { label: '已作废', tone: 'danger' },
}

function numOf(value) {
  return Number(value) || 0
}

function capaStatusBadge(row) {
  const meta = CAPA_STATUS_META[row && row.status] || { label: (row && row.status_label) || '—', tone: 'neutral' }
  return <Badge tone={meta.tone}>{row && row.status_label ? row.status_label : meta.label}</Badge>
}

/** 看板点「查看」时把 CAPA id 写入本地存储，CAPA 页挂载后直接打开详情抽屉。 */
function openCapaDetail(row, navigate) {
  if (!row) return
  try {
    window.localStorage.setItem(CAPA_PREFILL_KEY, JSON.stringify({ id: row.id }))
  } catch {
    // 本地存储不可用时只跳转页面，不影响页面本身
  }
  navigate('capa')
}

export default function QualityDashboardPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const periodRows = useMemo(() => periodsOf(bootstrap), [bootstrap])
  const [period, setPeriod] = useState(currentPeriod || '')
  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : (currentPeriod || ''))
  const periodRow = periodRows.find((item) => item.period === targetPeriod)
  const closed = Boolean(periodRow && periodRow.status === 'closed')

  const query = useQuery('/quality/dashboard', { period: targetPeriod })
  const dashboard = query.data || {}
  const summary = dashboard.summary || {}
  const overview = Array.isArray(dashboard.by_type) ? dashboard.by_type : []
  const byResult = dashboard.by_result || {}
  const trends = Array.isArray(dashboard.trends) ? dashboard.trends : []
  const topMaterials = Array.isArray(dashboard.top_materials) ? dashboard.top_materials : []
  const supplierQuality = Array.isArray(dashboard.supplier_quality) ? dashboard.supplier_quality : []
  const overdueCapa = Array.isArray(dashboard.overdue_capa) ? dashboard.overdue_capa : []

  const passRate = numOf(summary.pass_rate)
  const resultTotal = numOf(byResult.pending) + numOf(byResult.pass) + numOf(byResult.fail) + numOf(byResult.conditional)
  const trendRows = trends.map((item) => ({
    label: shortPeriod(item.month),
    inspected: numOf(item.inspected),
    passed: numOf(item.passed),
    failed: numOf(item.failed),
  }))
  const rateRows = trends.map((item) => ({
    label: shortPeriod(item.month),
    value: numOf(item.pass_rate),
    tone: numOf(item.pass_rate) >= 95 ? 'success' : numOf(item.pass_rate) >= 85 ? '' : 'warn',
  }))
  const resultData = [
    { label: '合格', value: numOf(byResult.pass), color: 'var(--success)' },
    { label: '不合格', value: numOf(byResult.fail), color: 'var(--danger)' },
    { label: '让步接收', value: numOf(byResult.conditional), color: 'var(--amber)' },
    { label: '待检验', value: numOf(byResult.pending), color: 'var(--ink-4)' },
  ]

  const exportCsv = () => {
    if (!query.data) {
      toast('质量看板尚未加载完成，请稍后再导出。', 'warning')
      return
    }
    const rows = []
    for (const row of overview) {
      rows.push(['检验类型', row.type + ' ' + row.label, row.inspections, row.inspected, row.passed,
        row.failed, row.conditional, row.unqualified_qty, row.pass_rate, '', '', ''])
    }
    for (const row of trends) {
      rows.push(['近 6 期趋势', row.month, row.inspections, row.inspected, row.passed, row.failed,
        '', '', row.pass_rate, '', '', ''])
    }
    for (const row of topMaterials) {
      rows.push(['不合格 Top 物料', row.material_code + ' ' + row.material_name, row.inspections,
        row.inspected, row.passed, row.failed, '', row.unqualified_qty, row.pass_rate, '', '', ''])
    }
    for (const row of supplierQuality) {
      rows.push(['供应商质量', row.supplier_code + ' ' + row.supplier_name, row.inspections, row.inspected,
        row.passed, row.failed, row.conditional, row.unqualified_qty, row.pass_rate, '', '', ''])
    }
    for (const row of overdueCapa) {
      rows.push(['逾期 CAPA', row.number + ' ' + row.title, '', '', '', '', '', '', '',
        row.owner || '', row.due_date || '', row.status_label || row.status || ''])
    }
    if (!rows.length) {
      toast('当前期间没有可导出的质量数据。', 'warning')
      return
    }
    downloadCsv('质量看板-' + targetPeriod + '.csv',
      ['分类', '项目', '检验数', '已检', '合格', '不合格', '让步接收', '不合格数量', '合格率(%)', '责任人', '截止日期', '状态'],
      rows)
    toast('已导出 ' + rows.length + ' 行质量看板数据', 'success')
  }

  const header = (
    <PageHeader
      title="质量看板"
      badge={<Badge tone={closed ? 'neutral' : 'success'}>{closed ? '已结账' : '进行中'}</Badge>}
      subtitle={(company.short_name || company.name || '公司') + ' · ' + targetPeriod + ' · 质量检验、不良处置与 CAPA 期间汇总'}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
          <Button icon="printer" onClick={() => { try { window.print() } catch { /* 打印被阻止时保持页面 */ } }}>打印</Button>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
    />
  )

  const toolbar = (
    <Toolbar
      left={(
        <>
          <span className="erp-toolbar-label">会计期间</span>
          <Select value={targetPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
          <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
      right={<span className="erp-small erp-muted">合格率 = 合格单数 / 已检数，让步接收不计合格；CAPA 指标为当前存量</span>}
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
        <LoadingBlock label="正在汇总质量看板数据…" rows={6} />
      </div>
    )
  }

  const typeColumns = [
    {
      key: 'type', title: '检验类型', width: 150,
      render: (row) => (
        <span>
          <Badge tone="accent">{row.type}</Badge>
          <span className="erp-small erp-muted" style={{ marginLeft: 6 }}>{row.label}</span>
        </span>
      ),
    },
    { key: 'inspections', title: '检验数', align: 'right', width: 76, render: (row) => <span className="erp-num">{qty(row.inspections, 0)}</span> },
    { key: 'inspected', title: '已检', align: 'right', width: 70, render: (row) => <span className="erp-num">{qty(row.inspected, 0)}</span> },
    { key: 'passed', title: '合格', align: 'right', width: 70, render: (row) => <span className="erp-num">{qty(row.passed, 0)}</span> },
    {
      key: 'failed', title: '不合格', align: 'right', width: 76,
      render: (row) => <span className="erp-num" style={{ color: numOf(row.failed) > 0 ? 'var(--danger)' : undefined }}>{qty(row.failed, 0)}</span>,
    },
    { key: 'conditional', title: '让步接收', align: 'right', width: 84, render: (row) => <span className="erp-num">{qty(row.conditional, 0)}</span> },
    { key: 'unqualified_qty', title: '不合格数量', align: 'right', width: 98, render: (row) => <span className="erp-num">{qty(row.unqualified_qty)}</span> },
    {
      key: 'pass_rate', title: '合格率', width: 150,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="erp-num" style={{ width: 46, textAlign: 'right' }}>{pctRaw(row.pass_rate)}</span>
          <span style={{ flex: 1, minWidth: 40 }}><Progress value={numOf(row.pass_rate)} tone={numOf(row.pass_rate) >= 95 ? 'success' : undefined} /></span>
        </div>
      ),
    },
  ]

  const materialColumns = [
    {
      key: 'material_code', title: '物料', width: 190,
      render: (row) => (
        <span title={row.material_name || ''}>
          <span className="erp-strong">{row.material_code}</span>
          <span className="erp-small erp-muted" style={{ marginLeft: 6 }}>{row.material_name}</span>
        </span>
      ),
    },
    { key: 'unqualified_qty', title: '不合格数量', align: 'right', width: 100, render: (row) => <span className="erp-num" style={{ color: 'var(--danger)' }}>{qty(row.unqualified_qty)}</span> },
    { key: 'inspections', title: '检验数', align: 'right', width: 76, render: (row) => <span className="erp-num">{qty(row.inspections, 0)}</span> },
    { key: 'failed', title: '不合格单', align: 'right', width: 82, render: (row) => <span className="erp-num">{qty(row.failed, 0)}</span> },
    { key: 'pass_rate', title: '合格率', align: 'right', width: 84, render: (row) => <span className="erp-num">{pctRaw(row.pass_rate)}</span> },
  ]

  const supplierColumns = [
    {
      key: 'supplier_code', title: '供应商', width: 190,
      render: (row) => (
        <span title={row.supplier_name || ''}>
          <span className="erp-strong">{row.supplier_code}</span>
          <span className="erp-small erp-muted" style={{ marginLeft: 6 }}>{row.supplier_name}</span>
        </span>
      ),
    },
    { key: 'inspections', title: '检验数', align: 'right', width: 76, render: (row) => <span className="erp-num">{qty(row.inspections, 0)}</span> },
    { key: 'passed', title: '合格', align: 'right', width: 70, render: (row) => <span className="erp-num">{qty(row.passed, 0)}</span> },
    { key: 'failed', title: '不合格', align: 'right', width: 76, render: (row) => <span className="erp-num" style={{ color: numOf(row.failed) > 0 ? 'var(--danger)' : undefined }}>{qty(row.failed, 0)}</span> },
    {
      key: 'pass_rate', title: '合格率', width: 150,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="erp-num" style={{ width: 46, textAlign: 'right' }}>{pctRaw(row.pass_rate)}</span>
          <span style={{ flex: 1, minWidth: 40 }}><Progress value={numOf(row.pass_rate)} tone={numOf(row.pass_rate) >= 95 ? 'success' : undefined} /></span>
        </div>
      ),
    },
  ]

  const overdueColumns = [
    { key: 'number', title: '编号', width: 140, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'title', title: '标题', width: 220, render: (row) => <span title={row.title || ''}>{row.title}</span> },
    {
      key: 'source', title: '来源', width: 150,
      render: (row) => (
        <span className="erp-small">
          {row.source_type_label || '—'}
          {row.source_number ? <span className="erp-muted"> · {row.source_number}</span> : null}
        </span>
      ),
    },
    {
      key: 'object', title: '物料 / 供应商', width: 170,
      render: (row) => (row.material_code
        ? <span title={row.material_name || ''}><span className="erp-strong">{row.material_code}</span> <span className="erp-small">{row.material_name}</span></span>
        : (row.supplier_code
          ? <span title={row.supplier_name || ''}><span className="erp-strong">{row.supplier_code}</span> <span className="erp-small">{row.supplier_name}</span></span>
          : <span className="erp-dim">—</span>)),
    },
    { key: 'owner', title: '责任人', width: 84, render: (row) => row.owner || <span className="erp-dim">—</span> },
    {
      key: 'due_date', title: '截止日期', width: 92, optional: false,
      render: (row) => <span className="erp-num" style={{ color: 'var(--danger)' }}>{date(row.due_date)}</span>,
    },
    {
      key: 'overdue_days', title: '逾期', width: 76, align: 'center',
      render: (row) => <Badge tone="danger">+{qty(row.overdue_days, 0)} 天</Badge>,
    },
    { key: 'status', title: '状态', width: 84, render: (row) => capaStatusBadge(row) },
    {
      key: 'actions', title: '操作', width: 76, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[{ key: 'view', label: '查看', onClick: () => openCapaDetail(row, navigate) }]} />
        </div>
      ),
    },
  ]

  return (
    <div>
      {header}
      {toolbar}

      <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
        <Icon name="info" size={14} />
        <span>
          检验类指标按 quality_inspections.period 归属期间；CAPA 未关闭 {qty(summary.capa_open, 0)} 条、
          逾期 {qty(summary.capa_overdue, 0)} 条为当前时点存量，不随所查期间变化。
          数据于 {todayText()} 汇总。
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 12, marginBottom: 12 }}>
        <Kpi
          label="检验单数" value={qty(summary.inspections, 0)} icon="shield"
          foot={<span>已检 {qty(summary.inspected, 0)} 张 · 不合格 {qty(summary.failed, 0)} 张</span>}
        />
        <Kpi
          label="合格率" value={pctRaw(summary.pass_rate)} icon="percent"
          tone={passRate >= 95 ? 'accent' : 'warn'}
          foot={(
            <>
              <span>合格 {qty(summary.passed, 0)} / 已检 {qty(summary.inspected, 0)}</span>
              <span style={{ flex: 1, minWidth: 36 }}><Progress value={passRate} tone={passRate >= 95 ? 'success' : 'warn'} /></span>
            </>
          )}
        />
        <Kpi
          label="不合格数量" value={qty(summary.unqualified_qty)} icon="alert-triangle"
          tone={numOf(summary.unqualified_qty) > 0 ? 'warn' : undefined}
          foot={<span>不合格单 {qty(summary.failed, 0)} 张 · 让步接收 {qty(summary.conditional, 0)} 张</span>}
        />
        <Kpi
          label="待处置" value={qty(summary.pending_disposition, 0)} icon="archive"
          tone={numOf(summary.pending_disposition) > 0 ? 'warn' : undefined}
          foot={<span>不合格且处置状态为未处置 / 部分处置</span>}
        />
        <Kpi
          label="未关闭 CAPA" value={qty(summary.capa_open, 0)} icon="shield"
          tone={numOf(summary.capa_open) > 0 ? 'warn' : undefined}
          foot={(
            <>
              <span>其中逾期 {qty(summary.capa_overdue, 0)} 条</span>
              <Button size="xs" variant="link" onClick={() => navigate('capa')}>查看 CAPA</Button>
            </>
          )}
        />
        <Kpi
          label="逾期 CAPA" value={qty(summary.capa_overdue, 0)} icon="clock"
          tone={numOf(summary.capa_overdue) > 0 ? 'warn' : undefined}
          foot={<span>未关闭且截止日期早于今天</span>}
        />
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section
          title="按检验类型"
          icon="table"
          extra={<span className="erp-muted">IQC / IPQC / FQC / OQC</span>}
          flush
        >
          <DataTable
            dense
            rows={overview}
            rowKey="type"
            columns={typeColumns}
            loading={query.loading}
            emptyTitle="所选期间没有检验类型数据"
            emptyDescription="质量检验单完成检验后会按类型计入这里。"
          />
        </Section>

        <Section
          title="检验结论分布"
          icon="chart-pie"
          extra={<span className="erp-muted">共 {qty(resultTotal, 0)} 张</span>}
        >
          {resultTotal > 0 ? (
            <>
              <Donut data={resultData} centerValue={qty(resultTotal, 0)} centerLabel="检验单" />
              <div className="erp-divider" />
              <div className="erp-row" style={{ gap: 18, flexWrap: 'wrap' }}>
                <span className="erp-small erp-muted">合格 {qty(byResult.pass, 0)}</span>
                <span className="erp-small erp-muted">不合格 {qty(byResult.fail, 0)}</span>
                <span className="erp-small erp-muted">让步接收 {qty(byResult.conditional, 0)}</span>
                <span className="erp-small erp-muted">待检验 {qty(byResult.pending, 0)}</span>
              </div>
            </>
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '18px 0' }}>
              所选期间还没有检验单。完成质量检验后，合格 / 不合格 / 让步接收 / 待检验的分布会显示在这里。
            </div>
          )}
        </Section>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="近 6 期检验趋势" icon="chart-line" extra={<span className="erp-muted">含本期，按月份升序</span>}>
          <LineChart
            height={220}
            data={trendRows}
            series={[
              { key: 'inspected', label: '已检', color: 'var(--accent)' },
              { key: 'passed', label: '合格', color: 'var(--success)' },
              { key: 'failed', label: '不合格', color: 'var(--danger)' },
            ]}
            formatter={(value) => qty(value, 0)}
          />
        </Section>

        <Section title="近 6 期合格率" icon="percent" extra={<span className="erp-muted">合格单数 / 已检数</span>}>
          {rateRows.length ? (
            <>
              <MiniBars rows={rateRows} formatter={(value) => pctRaw(value)} />
              <div className="erp-divider" />
              <div className="erp-small erp-muted">
                本期合格率 {pctRaw(summary.pass_rate)}；近 6 期中位 {pctRaw(medianOf(rateRows.map((row) => row.value)))}。
                合格率低于 95% 的月份用琥珀条标记。
              </div>
            </>
          ) : <div className="erp-small erp-muted" style={{ padding: '18px 0' }}>暂无趋势数据。</div>}
        </Section>
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="不合格 Top 物料" icon="archive" extra={<span className="erp-muted">按不合格数量倒序前 10</span>} flush>
          <DataTable
            dense
            rows={topMaterials}
            rowKey="material_id"
            columns={materialColumns}
            loading={query.loading}
            emptyTitle="所选期间没有不合格物料"
            emptyDescription="检验不合格数量大于 0 的物料会出现在这里。"
          />
        </Section>

        <Section title="供应商质量合格率" icon="truck" extra={<span className="erp-muted">采购入库来源检验前 10</span>} flush>
          <DataTable
            dense
            rows={supplierQuality}
            rowKey="supplier_id"
            columns={supplierColumns}
            loading={query.loading}
            emptyTitle="所选期间没有供应商检验数据"
            emptyDescription="来源为采购入库的检验单会按供应商汇总合格率。"
          />
        </Section>
      </div>

      <Section
        title="逾期 CAPA"
        icon="alert-triangle"
        extra={<Button size="xs" variant="link" onClick={() => navigate('capa')}>全部纠正预防措施</Button>}
        flush
      >
        <DataTable
          dense
          rows={overdueCapa}
          rowKey="id"
          columns={overdueColumns}
          loading={query.loading}
          onRowClick={(row) => openCapaDetail(row, navigate)}
          emptyTitle="当前没有逾期 CAPA"
          emptyDescription="未关闭且截止日期早于今天的 CAPA 会列在这里，可在纠正预防措施页处理。"
        />
      </Section>
    </div>
  )
}

/** 近 6 期合格率中位数，用于补充说明；空数组返回 0。 */
function medianOf(values) {
  const list = (Array.isArray(values) ? values : []).filter((value) => Number.isFinite(Number(value))).map(Number).sort((a, b) => a - b)
  if (!list.length) return 0
  const middle = Math.floor(list.length / 2)
  return list.length % 2 === 0 ? (list[middle - 1] + list[middle]) / 2 : list[middle]
}
