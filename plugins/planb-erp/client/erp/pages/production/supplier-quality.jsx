/**
 * 供应商质量：按会计期间或日期区间汇总来料检验（来源为采购入库）的供应商质量绩效。
 *
 * 数据来自只读接口 /quality/supplier-quality：合格率 = 合格单数 / 已检数，
 * 让步接收计入已检但不计合格；未关闭 CAPA 为关联供应商的当前存量，不随期间变化。
 * 表格可按不合格数量、合格率、检验单数与未关闭 CAPA 排序，行点击跳转供应商档案。
 */
import React, { useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Input, Kpi, LoadingBlock, PageHeader, Progress,
  Section, Segmented, Select, Toolbar,
} from '../../ui.jsx'
import { LineChart, MiniBars } from '../../charts.jsx'
import { Icon } from '../../icons.jsx'
import { date, monthRange, pctRaw, qty, shortPeriod } from '../../format.js'
import { downloadCsv, periodOptionsOf, periodsOf, todayText } from '../supply/kit.jsx'

const MODE_OPTIONS = [
  { value: 'period', label: '按会计期间' },
  { value: 'range', label: '按日期区间' },
]

const SORT_OPTIONS = [
  { value: 'unqualified', label: '不合格数量从高到低' },
  { value: 'pass_rate', label: '合格率从低到高' },
  { value: 'inspection', label: '检验单数从高到低' },
  { value: 'capa', label: '未关闭 CAPA 从多到少' },
  { value: 'code', label: '供应商编码升序' },
]

function numOf(value) {
  return Number(value) || 0
}

function compareCode(left, right) {
  return String(left || '').localeCompare(String(right || ''))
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

export default function SupplierQualityPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const periodRows = useMemo(() => periodsOf(bootstrap), [bootstrap])
  const initialRange = useMemo(() => initialRangeOf(bootstrap, currentPeriod), [bootstrap, currentPeriod])

  const [mode, setMode] = useState('period')
  const [period, setPeriod] = useState(currentPeriod || '')
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [sortKey, setSortKey] = useState('unqualified')

  const targetPeriod = periodOptions.some((item) => item.value === period)
    ? period
    : (periodOptions.length ? periodOptions[0].value : (currentPeriod || ''))
  const periodRow = periodRows.find((item) => item.period === targetPeriod)
  const closed = mode === 'period' && Boolean(periodRow && periodRow.status === 'closed')

  const params = mode === 'range' ? { from, to } : { period: targetPeriod }
  const query = useQuery('/quality/supplier-quality', params)
  const report = query.data || {}
  const summary = report.summary || {}
  const rows = Array.isArray(report.rows) ? report.rows : []
  const trend = Array.isArray(report.trend) ? report.trend : []

  const passRate = numOf(summary.pass_rate)
  const sortedRows = useMemo(() => {
    const list = rows.slice()
    const byUnqualified = (left, right) => numOf(right.unqualified_qty) - numOf(left.unqualified_qty) || numOf(left.pass_rate) - numOf(right.pass_rate) || compareCode(left.supplier_code, right.supplier_code)
    if (sortKey === 'pass_rate') {
      list.sort((left, right) => numOf(left.pass_rate) - numOf(right.pass_rate) || numOf(right.unqualified_qty) - numOf(left.unqualified_qty) || compareCode(left.supplier_code, right.supplier_code))
    } else if (sortKey === 'inspection') {
      list.sort((left, right) => numOf(right.inspection_count) - numOf(left.inspection_count) || byUnqualified(left, right))
    } else if (sortKey === 'capa') {
      list.sort((left, right) => numOf(right.capa_open) - numOf(left.capa_open) || byUnqualified(left, right))
    } else if (sortKey === 'code') {
      list.sort((left, right) => compareCode(left.supplier_code, right.supplier_code))
    } else {
      list.sort(byUnqualified)
    }
    return list
  }, [rows, sortKey])

  const trendRows = trend.map((item) => ({
    label: shortPeriod(item.month),
    inspected: numOf(item.inspected_count),
    passed: numOf(item.pass_count),
    failed: numOf(item.fail_count),
  }))
  const rateRows = trend.map((item) => ({
    label: shortPeriod(item.month),
    value: numOf(item.pass_rate),
    tone: numOf(item.pass_rate) >= 95 ? 'success' : numOf(item.pass_rate) >= 85 ? '' : 'warn',
  }))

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

  const openSupplier = () => navigate('suppliers')

  const exportCsv = () => {
    if (!query.data) {
      toast('供应商质量报表尚未加载完成，请稍后再导出。', 'warning')
      return
    }
    if (!sortedRows.length) {
      toast('当前统计范围没有供应商质量数据。', 'warning')
      return
    }
    downloadCsv('供应商质量-' + rangeLabel.replace(/\s+/g, '') + '.csv',
      ['供应商编码', '供应商名称', '检验单数', '已检数', '合格', '不合格', '让步接收', '合格率(%)',
        '不合格数量', '未关闭 CAPA', '关联 CAPA 总数', '最近检验日期', '主要不合格物料'],
      sortedRows.map((row) => [
        row.supplier_code, row.supplier_name, row.inspection_count, row.inspected_count,
        row.pass_count, row.fail_count, row.conditional_count, row.pass_rate, row.unqualified_qty,
        row.capa_open, row.capa_total, row.last_inspection_date,
        row.top_fail_material
          ? row.top_fail_material.material_code + ' ' + row.top_fail_material.material_name + '（' + qty(row.top_fail_material.unqualified_qty) + '）'
          : '',
      ]))
    toast('已导出 ' + sortedRows.length + ' 家供应商质量数据', 'success')
  }

  const header = (
    <PageHeader
      title="供应商质量"
      badge={<Badge tone={closed ? 'neutral' : 'success'}>{mode === 'range' ? '区间报表' : (closed ? '已结账' : '进行中')}</Badge>}
      subtitle={(company.short_name || company.name || '公司') + ' · ' + rangeLabel + ' · 来料检验（采购入库来源）供应商质量绩效'}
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
          <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
        </>
      )}
      right={(
        <>
          <span className="erp-toolbar-label">排序</span>
          <Select value={sortKey} onChange={(event) => setSortKey(event.target.value)} options={SORT_OPTIONS} size="sm" />
          <span className="erp-small erp-muted">合格率 = 合格单数 / 已检数，让步接收不计合格</span>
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
        <LoadingBlock label="正在汇总供应商质量数据…" rows={6} />
      </div>
    )
  }

  const columns = [
    {
      key: 'supplier_code', title: '供应商编码', width: 118,
      render: (row) => <span className="erp-strong">{row.supplier_code}</span>,
    },
    {
      key: 'supplier_name', title: '供应商名称', width: 176,
      render: (row) => <span title={row.supplier_name || ''}>{row.supplier_name}</span>,
    },
    {
      key: 'inspection_count', title: '检验单数', align: 'right', width: 84,
      render: (row) => <span className="erp-num">{qty(row.inspection_count, 0)}</span>,
    },
    {
      key: 'pass_fail', title: '合格 / 不合格', align: 'right', width: 112,
      render: (row) => (
        <span className="erp-num">
          <span style={{ color: 'var(--success)' }}>{qty(row.pass_count, 0)}</span>
          <span className="erp-dim"> / </span>
          <span style={{ color: numOf(row.fail_count) > 0 ? 'var(--danger)' : undefined }}>{qty(row.fail_count, 0)}</span>
        </span>
      ),
    },
    {
      key: 'pass_rate', title: '合格率', width: 154,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="erp-num" style={{ width: 46, textAlign: 'right' }}>{pctRaw(row.pass_rate)}</span>
          <span style={{ flex: 1, minWidth: 40 }}>
            <Progress value={numOf(row.pass_rate)} tone={numOf(row.pass_rate) >= 95 ? 'success' : undefined} />
          </span>
        </div>
      ),
    },
    {
      key: 'unqualified_qty', title: '不合格数量', align: 'right', width: 100,
      render: (row) => <span className="erp-num" style={{ color: numOf(row.unqualified_qty) > 0 ? 'var(--danger)' : undefined }}>{qty(row.unqualified_qty)}</span>,
    },
    {
      key: 'capa_open', title: '未关闭 CAPA', align: 'center', width: 108,
      render: (row) => (numOf(row.capa_open) > 0
        ? <Badge tone="warn">{qty(row.capa_open, 0)} / {qty(row.capa_total, 0)}</Badge>
        : <span className="erp-num erp-muted">0 / {qty(row.capa_total, 0)}</span>),
    },
    {
      key: 'last_inspection_date', title: '最近检验日期', width: 108,
      render: (row) => <span className="erp-num">{date(row.last_inspection_date)}</span>,
    },
    {
      key: 'top_fail_material', title: '主要不合格物料', width: 190,
      render: (row) => (row.top_fail_material ? (
        <span title={row.top_fail_material.material_name || ''}>
          <span className="erp-strong">{row.top_fail_material.material_code}</span>
          <span className="erp-small erp-muted" style={{ marginLeft: 6 }}>{qty(row.top_fail_material.unqualified_qty)}</span>
        </span>
      ) : <span className="erp-dim">—</span>),
    },
  ]

  return (
    <div>
      {header}
      {toolbar}

      <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
        <Icon name="info" size={14} />
        <span>
          统计口径：只看来源为采购入库的检验单，按入库单关联供应商；合格率 = 合格单数 / 已检数。
          未关闭 CAPA 为关联供应商的当前存量（不随统计范围变化）。趋势取截至查询末月的近 6 个自然月。
          数据于 {todayText()} 汇总。
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 12, marginBottom: 12 }}>
        <Kpi
          label="供应商数" value={qty(summary.supplier_count, 0)} icon="truck"
          foot={<span>统计范围内有来料检验的供应商</span>}
        />
        <Kpi
          label="检验单数" value={qty(summary.inspection_count, 0)} icon="shield"
          foot={<span>已检 {qty(summary.inspected_count, 0)} 张 · 不合格 {qty(summary.fail_count, 0)} 张</span>}
        />
        <Kpi
          label="总合格率" value={pctRaw(summary.pass_rate)} icon="percent"
          tone={passRate >= 95 ? 'accent' : 'warn'}
          foot={(
            <>
              <span>合格 {qty(summary.pass_count, 0)} / 已检 {qty(summary.inspected_count, 0)}</span>
              <span style={{ flex: 1, minWidth: 36 }}><Progress value={passRate} tone={passRate >= 95 ? 'success' : 'warn'} /></span>
            </>
          )}
        />
        <Kpi
          label="不合格数量" value={qty(summary.unqualified_qty)} icon="alert-triangle"
          tone={numOf(summary.unqualified_qty) > 0 ? 'warn' : undefined}
          foot={<span>不合格单 {qty(summary.fail_count, 0)} 张 · 让步接收 {qty(summary.conditional_count, 0)} 张</span>}
        />
        <Kpi
          label="未关闭 CAPA" value={qty(summary.capa_open, 0)} icon="clock"
          tone={numOf(summary.capa_open) > 0 ? 'warn' : undefined}
          foot={(
            <>
              <span>关联 CAPA 共 {qty(summary.capa_total, 0)} 条</span>
              <Button size="xs" variant="link" onClick={() => navigate('capa')}>查看 CAPA</Button>
            </>
          )}
        />
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="近 6 期检验趋势" icon="chart-line" extra={<span className="erp-muted">含查询末月，按月份升序</span>}>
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

        <Section title="近 6 期供应商总合格率" icon="percent" extra={<span className="erp-muted">合格单数 / 已检数</span>}>
          {rateRows.length ? (
            <>
              <MiniBars rows={rateRows} formatter={(value) => pctRaw(value)} />
              <div className="erp-divider" />
              <div className="erp-small erp-muted">
                当前统计范围总合格率 {pctRaw(summary.pass_rate)}；合格率低于 95% 的月份用琥珀条标记。
              </div>
            </>
          ) : <div className="erp-small erp-muted" style={{ padding: '18px 0' }}>暂无趋势数据。</div>}
        </Section>
      </div>

      <Section
        title="供应商质量绩效"
        icon="truck"
        extra={<span className="erp-muted">{sortedRows.length} 家供应商 · 点击行查看供应商档案</span>}
        flush
      >
        <DataTable
          dense
          rows={sortedRows}
          rowKey="supplier_id"
          columns={columns}
          loading={query.loading}
          onRowClick={openSupplier}
          emptyTitle="所选范围没有供应商来料检验数据"
          emptyDescription="来源为采购入库的检验单完成检验后，会按供应商汇总到这张表；可切换会计期间或调整日期区间。"
        />
      </Section>
    </div>
  )
}
