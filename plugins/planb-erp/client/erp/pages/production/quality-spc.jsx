/**
 * SPC 分析：基于已记录的检验项实测结果，按「检验标准 + 检查项」汇总过程能力（Cp / Cpk）
 * 与按检验日期的实测均值趋势。
 *
 * 数据来自只读接口 /quality/spc：均值、极值、样本标准差（n-1）只统计能解析出数值的实测值；
 * Cp 需要上下限同时存在，Cpk 只计算存在的一侧，σ = 0 时不计算；判定阈值
 * Cpk >= 1.33 充足、1.0–1.33 临界、< 1 不足。页面支持期间 / 日期区间切换、
 * 标准与物料筛选、趋势检查项过滤、CSV 导出，加载 / 空 / 错误三态齐全。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Input, Kpi, LoadingBlock, PageHeader, Progress,
  Section, Segmented, Select, Toolbar,
} from '../../ui.jsx'
import { LineChart, MiniBars } from '../../charts.jsx'
import { Icon } from '../../icons.jsx'
import { date, monthRange, pctRaw, qty } from '../../format.js'
import { downloadCsv, periodOptionsOf, periodsOf, todayText } from '../supply/kit.jsx'

const MODE_OPTIONS = [
  { value: 'period', label: '按会计期间' },
  { value: 'range', label: '按日期区间' },
]

const CAPABILITY_TONE = {
  sufficient: 'success',
  marginal: 'amber',
  insufficient: 'danger',
}

function numOf(value) {
  return Number(value) || 0
}

/** 数值展示：无样本 / 无规格限 / σ = 0 时显示 —，不把缺失值误显示成 0。 */
function decimalOf(value, digits = 3) {
  if (value === null || value === undefined || value === '') return '—'
  return qty(value, digits)
}

/** 默认日期区间取当前会计期间的自然月；没有期间档案时回退当前自然月。 */
function initialRangeOf(bootstrap, currentPeriod) {
  const rows = periodsOf(bootstrap)
  if (!rows.length) {
    const range = monthRange(currentPeriod)
    return { from: range.from, to: range.to }
  }
  const current = rows.find((row) => row.period === currentPeriod) || rows[rows.length - 1]
  return { from: current.start_date || '', to: current.end_date || '' }
}

/** 趋势检查项下拉：同一检查项序号只保留一项，避免跨标准出现重复选项。 */
export function itemOptionsOf(items) {
  const list = Array.isArray(items) ? items : []
  const options = [{ value: '', label: '全部检查项' }]
  const seen = new Set()
  for (const item of list) {
    if (!item) continue
    const index = String(item.item_index)
    if (seen.has(index)) continue
    seen.add(index)
    options.push({
      value: index,
      label: (item.item_name || '检查项 ' + (Number(item.item_index) + 1)) + (item.standard_code ? '（' + item.standard_code + '）' : ''),
    })
  }
  return options
}

/** 规格限文案：双侧显示区间，单侧显示 ≤ / ≥，没有规格限时给出「无规格限」。 */
export function limitTextOf(row) {
  if (!row) return '无规格限'
  const lower = row.lower_limit === null || row.lower_limit === undefined ? null : Number(row.lower_limit)
  const upper = row.upper_limit === null || row.upper_limit === undefined ? null : Number(row.upper_limit)
  if (lower === null && upper === null) return '无规格限'
  if (lower !== null && upper !== null) return qty(lower, 3) + ' ~ ' + qty(upper, 3)
  return lower !== null ? '≥ ' + qty(lower, 3) : '≤ ' + qty(upper, 3)
}

/** CSV 导出数据：过程能力行 + 检验日期趋势行；页面与渲染自测共用同一份口径。 */
export function buildSpcCsv(report) {
  const source = report && typeof report === 'object' ? report : {}
  const headers = ['分类', '标准编码', '标准名称', '检查项序号', '检查项', '规格下限', '规格上限',
    '样本数', '均值', '标准差', '最小值', '最大值', 'Cp', 'Cpk', '判定',
    '合格数', '不合格数', '合格率(%)', '超规格数']
  const rows = []
  for (const row of Array.isArray(source.rows) ? source.rows : []) {
    if (!row) continue
    rows.push(['过程能力', row.standard_code, row.standard_name, row.item_index, row.item_name,
      row.lower_limit, row.upper_limit, row.sample_count, row.avg, row.stddev, row.min, row.max,
      row.cp, row.cpk, row.capability_label || '', row.pass_count, row.fail_count, row.pass_rate, row.out_of_spec])
  }
  for (const point of Array.isArray(source.trend) ? source.trend : []) {
    if (!point) continue
    rows.push(['检验日期趋势', '', '', '', date(point.date), '', '', point.sample_count, point.avg,
      '', '', '', '', '', '', '', '', '', ''])
  }
  return { headers, rows }
}

/**
 * 过程能力区块：统计口径说明、四张 KPI、过程能力表与检验日期趋势。
 * 独立导出便于服务端渲染自测直接注入数据，不需要真实请求。
 */
export function SpcReport(props) {
  const { report, loading } = props || {}
  const summary = (report && report.summary) || {}
  const rows = Array.isArray(report && report.rows) ? report.rows : []
  const trend = Array.isArray(report && report.trend) ? report.trend : []
  const counts = summary.capability_counts || {}
  const sampleCount = numOf(summary.sample_count)
  const passRate = numOf(summary.pass_rate)
  const outOfSpec = numOf(summary.out_of_spec)
  const outOfSpecRate = sampleCount > 0 ? Math.round(outOfSpec / sampleCount * 1000) / 10 : 0
  const capabilityCount = numOf(summary.capability_item_count)
  const avgCpk = summary.avg_cpk === null || summary.avg_cpk === undefined ? null : Number(summary.avg_cpk)
  const avgCpkText = capabilityCount && avgCpk !== null ? Number(avgCpk).toFixed(2) : '—'
  const trendRows = trend.map((item) => ({
    label: item && item.label ? item.label : date(item && item.date).slice(5),
    avg: numOf(item && item.avg),
    sample_count: numOf(item && item.sample_count),
  }))
  const sampleRows = trend.map((item) => ({
    label: item && item.label ? item.label : date(item && item.date).slice(5),
    value: numOf(item && item.sample_count),
  }))
  const trendSampleTotal = sampleRows.reduce((total, item) => total + item.value, 0)

  const columns = [
    {
      key: 'item', title: '标准 / 检查项', width: 220,
      render: (row) => (
        <span title={row.item_standard || ''}>
          <span className="erp-strong">{row.item_name || '检查项 ' + (numOf(row.item_index) + 1)}</span>
          {row.standard_code ? <span className="erp-small erp-muted" style={{ marginLeft: 6 }}>{row.standard_code}</span> : null}
        </span>
      ),
    },
    {
      key: 'item_index', title: '序号', align: 'right', width: 56,
      render: (row) => <span className="erp-num">{numOf(row.item_index) + 1}</span>,
    },
    {
      key: 'sample_count', title: '样本数', align: 'right', width: 78,
      render: (row) => <span className="erp-num">{qty(row.sample_count, 0)}</span>,
    },
    {
      key: 'avg', title: '均值', align: 'right', width: 88,
      render: (row) => <span className="erp-num">{decimalOf(row.avg)}</span>,
    },
    {
      key: 'stddev', title: '标准差', align: 'right', width: 88,
      render: (row) => <span className="erp-num">{decimalOf(row.stddev)}</span>,
    },
    {
      key: 'min_max', title: '最小 / 最大', align: 'right', width: 116,
      render: (row) => <span className="erp-num">{decimalOf(row.min)} / {decimalOf(row.max)}</span>,
    },
    {
      key: 'limits', title: '规格限', width: 122, optional: true,
      render: (row) => (row.has_limits
        ? <span className="erp-num">{limitTextOf(row)}</span>
        : <span className="erp-dim">无规格限</span>),
    },
    {
      key: 'cp', title: 'Cp', align: 'right', width: 76,
      render: (row) => <span className="erp-num">{decimalOf(row.cp)}</span>,
    },
    {
      key: 'cpk', title: 'Cpk', align: 'right', width: 76,
      render: (row) => (
        <span className="erp-num" style={{
          color: row.capability === 'insufficient' ? 'var(--danger)'
            : row.capability === 'marginal' ? 'var(--amber)' : undefined,
        }}>
          {decimalOf(row.cpk)}
        </span>
      ),
    },
    {
      key: 'capability', title: '判定', width: 82,
      render: (row) => (row.capability_label
        ? <Badge tone={CAPABILITY_TONE[row.capability] || 'neutral'}>{row.capability_label}</Badge>
        : <span className="erp-dim">—</span>),
    },
  ]

  return (
    <div>
      <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
        <Icon name="info" size={14} />
        <span>
          统计口径：按「检验标准 + 检查项」聚合，均值 / 极值 / 样本标准差（n-1）只统计可解析为数值的实测值；
          Cp = (USL - LSL) / (6σ)，Cpk = min(USL - 均值, 均值 - LSL) / (3σ)，只有单侧规格限时只计算存在的一侧；
          σ = 0 或样本不足 2 个时 Cp / Cpk 为空，无规格上下限只给均值与极值。
          判定：Cpk ≥ 1.33 充足、1.0–1.33 临界、&lt; 1 不足。数据于 {todayText()} 汇总。
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 12, marginBottom: 12 }}>
        <Kpi
          label="样本数" value={qty(summary.sample_count, 0)} icon="shield"
          foot={<span>检验单 {qty(summary.inspection_count, 0)} 张 · 检查项 {qty(summary.item_count, 0)} 项</span>}
        />
        <Kpi
          label="合格率" value={pctRaw(passRate)} icon="percent"
          tone={passRate >= 95 ? 'accent' : 'warn'}
          foot={(
            <>
              <span>合格 {qty(summary.pass_count, 0)} / 不合格 {qty(summary.fail_count, 0)}</span>
              <span style={{ flex: 1, minWidth: 36 }}><Progress value={passRate} tone={passRate >= 95 ? 'success' : 'warn'} /></span>
            </>
          )}
        />
        <Kpi
          label="平均 Cpk" value={avgCpkText} icon="chart-line"
          tone={capabilityCount ? (avgCpk !== null && avgCpk >= 1.33 ? 'accent' : 'warn') : undefined}
          foot={(
            <span>
              充足 {qty(counts.sufficient, 0)} · 临界 {qty(counts.marginal, 0)} · 不足 {qty(counts.insufficient, 0)}
              （有规格上下限 {qty(summary.limit_item_count, 0)} 项）
            </span>
          )}
        />
        <Kpi
          label="超规格数" value={qty(summary.out_of_spec, 0)} icon="alert-triangle"
          tone={outOfSpec > 0 ? 'warn' : undefined}
          foot={<span>占数值实测 {pctRaw(outOfSpecRate)}（共 {qty(sampleCount, 0)} 个样本）</span>}
        />
      </div>

      <Section
        title="过程能力"
        icon="table"
        extra={<span className="erp-muted">{rows.length} 个检查项 · Cp / Cpk 仅按数值实测计算</span>}
        flush
        style={{ marginBottom: 12 }}
      >
        <DataTable
          dense
          rows={rows}
          rowKey={(row) => String(row.standard_id || 0) + ':' + row.item_index}
          columns={columns}
          loading={loading}
          emptyTitle="所选范围没有可解析为数值的检验项结果"
          emptyDescription="完成质量检验并录入检查项实测值后，会按检验标准与检查项汇总过程能力；可切换期间、日期区间或调整标准 / 物料筛选。"
        />
      </Section>

      <div className="erp-split-2">
        <Section
          title="实测均值趋势"
          icon="chart-line"
          extra={<span className="erp-muted">按检验日期升序 · 共 {trendRows.length} 天</span>}
        >
          {trendRows.length ? (
            <LineChart
              height={220}
              data={trendRows}
              series={[{ key: 'avg', label: '实测均值', color: 'var(--accent)' }]}
              formatter={(value) => decimalOf(value)}
            />
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '18px 0' }}>
              所选范围没有可解析为数值的实测值。录入实测值（如「1000」「998.5 mm」）后，这里按检验日期展示均值趋势。
            </div>
          )}
        </Section>

        <Section
          title="样本数趋势"
          icon="chart-bar"
          extra={<span className="erp-muted">每个检验日期的数值实测数</span>}
        >
          {sampleRows.length ? (
            <>
              <MiniBars rows={sampleRows} formatter={(value) => qty(value, 0)} />
              <div className="erp-divider" />
              <div className="erp-small erp-muted">
                共 {trendRows.length} 个检验日期、{qty(trendSampleTotal, 0)} 个数值实测样本；
                检查项筛选只影响趋势，过程能力表始终按全部检查项汇总。
              </div>
            </>
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '18px 0' }}>暂无趋势数据。</div>
          )}
        </Section>
      </div>
    </div>
  )
}

export default function QualitySpcPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const periodRows = useMemo(() => periodsOf(bootstrap), [bootstrap])
  const initialRange = useMemo(() => initialRangeOf(bootstrap, currentPeriod), [bootstrap, currentPeriod])

  const [mode, setMode] = useState('period')
  const [period, setPeriod] = useState(currentPeriod || '')
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [standardId, setStandardId] = useState('')
  const [materialId, setMaterialId] = useState('')
  const [itemIndex, setItemIndex] = useState('')

  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : (currentPeriod || ''))
  const periodRow = periodRows.find((item) => item.period === targetPeriod)
  const closed = mode === 'period' && Boolean(periodRow && periodRow.status === 'closed')

  const params = useMemo(() => {
    const next = mode === 'range' ? { from, to } : { period: targetPeriod }
    if (standardId) next.standardId = standardId
    if (materialId) next.materialId = materialId
    if (itemIndex !== '') next.itemIndex = itemIndex
    return next
  }, [mode, from, to, targetPeriod, standardId, materialId, itemIndex])
  const query = useQuery('/quality/spc', params)
  const report = query.data || {}
  const standards = Array.isArray(report.standards) ? report.standards : []
  const materials = Array.isArray(report.materials) ? report.materials : []
  const itemOptions = useMemo(() => itemOptionsOf(report.items), [report.items])
  const standardOptions = useMemo(() => [
    { value: '', label: '全部检验标准' },
    ...standards.map((row) => ({ value: String(row.id), label: row.code + ' ' + row.name })),
  ], [standards])
  const materialOptions = useMemo(() => [
    { value: '', label: '全部物料' },
    ...materials.map((row) => ({ value: String(row.id), label: row.code + ' ' + row.name })),
  ], [materials])
  // 趋势检查项下拉只保留当前结果里出现的序号；筛选变化后旧选项仍可选，服务端按序号过滤
  const trendOptions = itemOptions.length > 1 ? itemOptions : [{ value: '', label: '全部检查项' }]

  const rangeLabel = mode === 'range'
    ? (from || '—') + ' 至 ' + (to || '—')
    : (targetPeriod || '—')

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
      toast('SPC 分析尚未加载完成，请稍后再导出。', 'warning')
      return
    }
    const csv = buildSpcCsv(query.data)
    if (!csv.rows.length) {
      toast('当前统计范围没有可导出的 SPC 数据。', 'warning')
      return
    }
    downloadCsv('过程能力分析-' + rangeLabel.replace(/\s+/g, '') + '.csv', csv.headers, csv.rows)
    toast('已导出 ' + csv.rows.length + ' 行 SPC 数据', 'success')
  }

  const header = (
    <PageHeader
      title="SPC 分析"
      badge={<Badge tone={closed ? 'neutral' : 'success'}>{mode === 'range' ? '区间分析' : (closed ? '已结账' : '进行中')}</Badge>}
      subtitle={(company.short_name || company.name || '公司') + ' · ' + rangeLabel + ' · 检验项实测结果的过程能力（Cp / Cpk）与均值趋势'}
      actions={(
        <>
          <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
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
          <span className="erp-toolbar-label">检验标准</span>
          <Select value={standardId} onChange={(event) => { setStandardId(event.target.value); setItemIndex('') }} options={standardOptions} size="sm" />
          <span className="erp-toolbar-label">物料</span>
          <Select value={materialId} onChange={(event) => setMaterialId(event.target.value)} options={materialOptions} size="sm" />
          <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
      right={(
        <>
          <span className="erp-toolbar-label">趋势检查项</span>
          <Select value={itemIndex} onChange={(event) => setItemIndex(event.target.value)} options={trendOptions} size="sm" />
          <span className="erp-small erp-muted">样本标准差按 n-1 计算</span>
        </>
      )}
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
        <LoadingBlock label="正在汇总过程能力数据…" rows={6} />
      </div>
    )
  }

  return (
    <div>
      {header}
      {toolbar}
      <SpcReport report={query.data} loading={query.loading} />
    </div>
  )
}
