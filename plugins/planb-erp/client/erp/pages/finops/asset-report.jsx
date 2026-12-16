/**
 * 固定资产报表：类别结构、净值分布、月度折旧趋势与资产清单，支持导出完整 Excel 与正式打印。
 *
 * 汇总取 /assets/summary（在册资产口径），趋势由 /assets/depreciations 的
 * 已过账记录按月聚合；资产清单走 /assets/assets 分页。所有金额两位小数。
 */
import React, { useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Donut, LineChart, MiniBars } from '../../charts.jsx'
import {
  Badge, Button, DataTable, ErrorBlock, Kpi, LoadingBlock, PageHeader, Pagination,
  Section, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { date, money, pct, periodLabel, today } from '../../format.js'

const PALETTE = [
  'var(--accent)',
  'var(--success)',
  'var(--amber)',
  'var(--danger)',
  'var(--violet, var(--accent-strong))',
  'var(--sky, var(--accent))',
]

function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  return String(row.year) + '-' + String(row.month).padStart(2, '0')
}

function downloadCsv(filename, headers, rows) {
  const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
  const lines = [headers.map(escape).join(',')]
  for (const row of rows) lines.push(row.map(escape).join(','))
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.documentElement.appendChild(link)
  link.click()
  document.documentElement.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 800)
}

export default function AssetReportPage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const [period, setPeriod] = useState(currentPeriod)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [exporting, setExporting] = useState(false)
  const printRef = useRef(null)

  const summaryQuery = useQuery('/assets/summary')
  const depreciationsQuery = useQuery('/assets/depreciations')
  const assetsQuery = useQuery('/assets/assets', { page, pageSize })

  const summary = summaryQuery.data || null
  const assets = (assetsQuery.data && Array.isArray(assetsQuery.data.rows)) ? assetsQuery.data.rows : []
  const totalAssets = assetsQuery.data && Number.isFinite(Number(assetsQuery.data.total)) ? Number(assetsQuery.data.total) : assets.length
  const categories = summary && Array.isArray(summary.byCategory) ? summary.byCategory : []
  const company = (bootstrap && bootstrap.company) || {}

  const structure = categories.map((item, index) => ({
    label: item.category || '未分类',
    value: Number(item.original) || 0,
    color: PALETTE[index % PALETTE.length],
  }))
  const netBars = categories.map((item) => ({ label: item.category || '未分类', value: Number(item.net) || 0 }))

  const trend = useMemo(() => {
    const rows = (depreciationsQuery.data && Array.isArray(depreciationsQuery.data.rows)) ? depreciationsQuery.data.rows : []
    const map = new Map()
    for (const row of rows) {
      const key = String(row.period || '')
      if (!key || (period && key > period)) continue
      map.set(key, (map.get(key) || 0) + Number(row.amount || 0))
    }
    return Array.from(map.entries())
      .sort((left, right) => left[0].localeCompare(right[0]))
      .slice(-12)
      .map(([key, amount]) => ({ period: key, amount, label: Number(key.slice(5, 7)) + '月' }))
  }, [depreciationsQuery.data, period])

  const categoryColumns = [
    { key: 'category', title: '资产类别', width: 160 },
    { key: 'count', title: '数量', width: 72, align: 'right', render: (row) => row.count + ' 项' },
    { key: 'original', title: '原值', width: 132, align: 'right', render: (row) => money(row.original) },
    { key: 'accumulated', title: '累计折旧', width: 132, align: 'right', render: (row) => money(row.accumulated) },
    { key: 'net', title: '账面净值', width: 132, align: 'right', render: (row) => <b className="erp-num">{money(row.net)}</b> },
    {
      key: 'ratio', title: '净值占比', width: 96, align: 'right',
      render: (row) => {
        const base = Number(summary ? summary.net : 0) || 0
        return base > 0 ? pct(Number(row.net) / base) : '—'
      },
    },
  ]

  const assetColumns = [
    { key: 'code', title: '资产编码', width: 108 },
    { key: 'name', title: '资产名称', width: 168, render: (row) => <span title={row.name}>{row.name}</span> },
    { key: 'category', title: '类别', width: 88 },
    { key: 'department_name', title: '使用部门', width: 96, render: (row) => row.department_name || <span className="erp-dim">—</span> },
    { key: 'start_date', title: '启用日期', width: 96, render: (row) => date(row.start_date) },
    { key: 'original_value', title: '原值', width: 120, align: 'right', render: (row) => money(row.original_value) },
    { key: 'accumulated_dep', title: '累计折旧', width: 120, align: 'right', render: (row) => money(row.accumulated_dep) },
    { key: 'net_value', title: '账面净值', width: 120, align: 'right', render: (row) => money(row.net_value) },
    {
      key: 'net_rate', title: '净值率', width: 82, align: 'right',
      render: (row) => {
        const original = Number(row.original_value) || 0
        return original > 0 ? pct(Number(row.net_value) / original) : '—'
      },
    },
    { key: 'status', title: '状态', width: 80, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const exportCsv = async () => {
    setExporting(true)
    try {
      const result = await api.get('/assets/assets', { pageSize: 500 })
      const rows = (result && Array.isArray(result.rows)) ? result.rows : []
      if (!rows.length) {
        toast('没有可导出的资产数据', 'warning')
        return
      }
      const headers = ['资产编码', '资产名称', '类别', '使用部门', '存放地点', '启用日期', '原值', '累计折旧', '账面净值', '净值率', '月折旧额', '状态']
      const data = rows.map((row) => {
        const original = Number(row.original_value) || 0
        const rate = original > 0 ? (Number(row.net_value) / original * 100).toFixed(2) + '%' : ''
        return [
          row.code, row.name, row.category, row.department_name || '', row.location || '', date(row.start_date),
          Number(row.original_value || 0).toFixed(2), Number(row.accumulated_dep || 0).toFixed(2),
          Number(row.net_value || 0).toFixed(2), rate, Number(row.monthly_dep || 0).toFixed(2), row.status,
        ]
      })
      downloadCsv('固定资产明细表-' + today() + '.csv', headers, data)
      toast('已导出 ' + rows.length + ' 张资产卡片', 'success')
    } catch (error) {
      toast(error.message || '导出失败', 'danger')
    } finally {
      setExporting(false)
    }
  }

  const printReport = () => {
    const node = printRef.current
    if (node) node.classList.add('erp-print')
    window.print()
    setTimeout(() => { if (node) node.classList.remove('erp-print') }, 0)
  }

  const periodOptions = periods.map((item) => ({ value: item.period, label: periodLabel(item.period) + (item.status === 'closed' ? '（已结账）' : '（进行中）') }))

  if (summaryQuery.error) {
    return (
      <div>
        <PageHeader title="固定资产报表" subtitle="类别结构、净值分布与月度折旧趋势" />
        <ErrorBlock error={summaryQuery.error} onRetry={() => summaryQuery.reload()} />
      </div>
    )
  }
  if (summaryQuery.loading && !summary) {
    return (
      <div>
        <PageHeader title="固定资产报表" subtitle="类别结构、净值分布与月度折旧趋势" />
        <LoadingBlock label="正在汇总固定资产数据…" rows={6} />
      </div>
    )
  }

  return (
    <div ref={printRef}>
      <PageHeader
        title="固定资产报表"
        badge={<Badge tone="accent">截止 {periodLabel(period)}</Badge>}
        subtitle={(company.name || '公司') + ' · 在册资产 ' + (summary ? summary.count : 0) + ' 项 · 金额单位：人民币元'}
        actions={(
          <>
            <FinanceReportActions title="固定资产报表" period={'截止 ' + period} orientation="landscape" includeKpi disabled={!summary} filename={'固定资产报表-' + period} />
            <Button icon="refresh" onClick={() => { summaryQuery.reload(); depreciationsQuery.reload(); assetsQuery.reload() }}>刷新</Button>
            <Button icon="building" onClick={() => navigate('assets')}>资产卡片</Button>
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-small erp-muted">趋势截止期间</span>
            <Select size="sm" value={period} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} placeholder="选择期间" />
            <span className="erp-small erp-muted">月度折旧趋势按已过账折旧记录聚合</span>
          </>
        )}
        right={<span className="erp-small erp-muted">打印日期 {date(today())}</span>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="资产原值" value={summary ? money(summary.original) : '—'} icon="building" tone="accent" foot="在册资产合计" />
        <Kpi label="累计折旧" value={summary ? money(summary.accumulated) : '—'} icon="trending-down"
          foot={summary && summary.original > 0 ? '综合折旧率 ' + pct(summary.accumulated / summary.original) : ''} />
        <Kpi label="账面净值" value={summary ? money(summary.net) : '—'} icon="scale"
          foot={summary && summary.original > 0 ? '净值率 ' + pct(summary.net / summary.original) : ''} />
        <Kpi label="月折旧额" value={summary ? money(summary.monthlyDep) : '—'} icon="calendar" foot="使用中资产按月计提" />
        <Kpi label="在册资产" value={summary ? summary.count + ' 项' : '—'} icon="layers" foot={summary ? summary.byCategory.length + ' 个类别' : ''} />
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="资产类别结构" icon="chart-pie" extra={<span className="erp-muted erp-small">按原值占比</span>}>
          {structure.length ? (
            <Donut
              data={structure}
              centerValue={summary ? money(summary.original).replace('¥', '') : ''}
              centerLabel="原值合计"
            />
          ) : <div className="erp-small erp-muted">暂无在册资产，无法绘制结构图。</div>}
        </Section>
        <Section title="净值分布" icon="chart-bar" extra={<span className="erp-muted erp-small">按类别</span>}>
          {netBars.length ? (
            <MiniBars rows={netBars} formatter={(value) => money(value)} />
          ) : <div className="erp-small erp-muted">暂无在册资产，无法绘制净值分布。</div>}
          <div className="erp-divider" />
          <div className="erp-small erp-muted">
            折旧方法：直线法 · 残值率与使用年限按卡片设置逐项计算，月度折旧额 = 原值 ×（1 - 残值率）÷ 使用月数。
          </div>
        </Section>
      </div>

      <Section
        title="月度折旧趋势"
        icon="chart-line"
        extra={<span className="erp-muted erp-small">最近 {trend.length} 个已计提期间</span>}
      >
        {depreciationsQuery.error ? <ErrorBlock error={depreciationsQuery.error} onRetry={() => depreciationsQuery.reload()} /> : null}
        {depreciationsQuery.loading ? <LoadingBlock label="正在汇总折旧记录…" rows={3} /> : null}
        {!depreciationsQuery.loading && !depreciationsQuery.error ? (
          trend.length ? (
            <LineChart
              height={200}
              data={trend}
              series={[{ key: 'amount', label: '月折旧额', color: 'var(--accent)' }]}
              formatter={(value) => money(value)}
            />
          ) : <div className="erp-small erp-muted">暂无已过账的折旧记录，执行折旧计提后这里会显示趋势。</div>
        ) : null}
      </Section>

      <div style={{ height: 12 }} />

      <Section title="类别汇总" icon="table" flush>
        <DataTable
          dense
          rows={categories}
          rowKey="category"
          columns={categoryColumns}
          summary={summary ? [
            { label: '合计原值', value: money(summary.original) },
            { label: '合计净值', value: money(summary.net) },
          ] : []}
          emptyTitle="暂无类别数据"
          emptyDescription="新增固定资产卡片后，这里会按类别汇总原值、累计折旧与净值。"
        />
      </Section>

      <div style={{ height: 12 }} />

      <Section
        title="资产清单"
        icon="list"
        flush
        extra={<span className="erp-muted erp-small">共 {totalAssets} 张卡片</span>}
      >
        {assetsQuery.error ? <div style={{ padding: 12 }}><ErrorBlock error={assetsQuery.error} onRetry={() => assetsQuery.reload()} /></div> : (
          <DataTable
            dense
            columns={assetColumns}
            rows={assets}
            rowKey="id"
            loading={assetsQuery.loading}
            summary={assetsQuery.data && assetsQuery.data.summary ? [
              { label: '当前页原值', value: money(assetsQuery.data.summary.original) },
              { label: '当前页净值', value: money(assetsQuery.data.summary.net) },
            ] : []}
            footer={totalAssets > 0 ? (
              <Pagination
                page={page}
                pageSize={pageSize}
                total={totalAssets}
                onChange={setPage}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
              />
            ) : null}
            emptyTitle="还没有资产卡片"
            emptyDescription="先在固定资产卡片页新增资产，报表会自动汇总这些数据。"
            emptyAction={<Button size="sm" variant="primary" icon="building" onClick={() => navigate('assets')}>去新增资产</Button>}
          />
        )}
      </Section>
      <div className="erp-report-sign erp-small erp-muted" style={{ marginTop: 12 }}>
        <span>编制：财务部</span>
        <span>报表口径：在册固定资产（不含已处置）</span>
        <span>打印日期：{date(today())}</span>
      </div>
    </div>
  )
}
