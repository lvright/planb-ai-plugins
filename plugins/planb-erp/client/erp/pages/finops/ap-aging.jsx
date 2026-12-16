/**
 * 应付账龄：按供应商汇总截至某日的未结清应付余额与 30/60/90 天分档。
 *
 * 账龄口径与宿主一致：以到期日为基准，未到期单列；只统计已入库/开票且未结清余额，
 * 已结清、已作废单据不计入；点击供应商可查看单据明细或跳转对账单。
 */
import { useState } from 'react'
import { useQuery, useErp } from '../../hooks.js'
import { BarChart } from '../../charts.jsx'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Kpi, LoadingBlock, PageHeader,
  RowActions, Section, StatusBadge, Toolbar, Input,
} from '../../ui.jsx'
import { FinanceReportActions } from '../../finance-report.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, pct, today } from '../../format.js'

const STATEMENT_KEY = 'planb-erp.finops.ap-statement.supplier'

/** 与明细抽屉联动：把供应商带到对账单页面（对账单以本地存储记住上次选择的供应商）。 */
function openStatement(navigate, supplierId) {
  try { window.localStorage.setItem(STATEMENT_KEY, JSON.stringify(String(supplierId))) } catch { /* 存储不可用时只切换页面 */ }
  navigate('ap-statement')
}

function daysBetween(from, to) {
  const start = new Date(String(from || '') + 'T00:00:00')
  const end = new Date(String(to || '') + 'T00:00:00')
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
  return Math.round((end.getTime() - start.getTime()) / 86400000)
}

function bucketOf(days) {
  if (days <= 0) return '未到期'
  if (days <= 30) return '1-30 天'
  if (days <= 60) return '31-60 天'
  if (days <= 90) return '61-90 天'
  return '90 天以上'
}

function downloadCsv(filename, headers, lines) {
  const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
  const text = [headers.map(escape).join(',')].concat(lines.map((line) => line.map(escape).join(','))).join('\r\n')
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' })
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

export default function ApAgingPage() {
  const { bootstrap, toast, navigate } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [asOf, setAsOf] = useState(today())
  const [detailPartner, setDetailPartner] = useState(null)
  const query = useQuery('/ap/aging', { asOf })
  const data = query.data || {}
  const buckets = Array.isArray(data.buckets) ? data.buckets : []
  const rows = Array.isArray(data.rows) ? data.rows : []
  const total = Number(data.total) || 0
  const currentBucket = buckets.find((item) => item.key === 'current')
  const overdue = buckets.filter((item) => item.key !== 'current').reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const supplierCount = rows.length
  const loading = query.loading && !query.data
  const firstNameOf = (row) => row.supplier_name || row.partner_name || ''

  const detailQuery = useQuery('/ap/payables', { supplierId: detailPartner ? detailPartner.partner_id : '', pageSize: 500 }, {
    enabled: Boolean(detailPartner),
  })
  const detailDocs = ((detailQuery.data && Array.isArray(detailQuery.data.rows)) ? detailQuery.data.rows : [])
    .filter((row) => Number(row.balance) > 0.004 && String(row.date) <= asOf)
    .map((row) => ({
      ...row,
      age_days: Math.max(0, daysBetween(row.due_date || row.date, asOf)),
      bucket: bucketOf(daysBetween(row.due_date || row.date, asOf)),
    }))
    .sort((left, right) => String(left.due_date || left.date).localeCompare(String(right.due_date || right.date)))

  const columns = [
    {
      key: 'supplier_name', title: '供应商', width: 220,
      render: (row) => (
        <span className="erp-strong" title={firstNameOf(row)}>{firstNameOf(row)}</span>
      ),
    },
    { key: 'total', title: '应付余额', width: 130, align: 'right', render: (row) => <span className="erp-strong erp-num">{money(row.total)}</span> },
    { key: 'current', title: '未到期', width: 120, align: 'right', render: (row) => money(row.current) },
    { key: 'd30', title: '逾期 1-30 天', width: 128, align: 'right', render: (row) => money(row.d30) },
    { key: 'd60', title: '逾期 31-60 天', width: 128, align: 'right', render: (row) => money(row.d60) },
    { key: 'd90', title: '逾期 61-90 天', width: 128, align: 'right', render: (row) => money(row.d90) },
    { key: 'over90', title: '逾期 90 天以上', width: 132, align: 'right', render: (row) => money(row.over90) },
    {
      key: 'overdue', title: '逾期合计', width: 122, align: 'right',
      render: (row) => {
        const value = (Number(row.d30) || 0) + (Number(row.d60) || 0) + (Number(row.d90) || 0) + (Number(row.over90) || 0)
        return value > 0.004 ? <Badge tone="danger">{money(value)}</Badge> : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'ratio', title: '逾期占比', width: 96, align: 'right',
      render: (row) => {
        const rowTotal = Number(row.total) || 0
        const value = (Number(row.d30) || 0) + (Number(row.d60) || 0) + (Number(row.d90) || 0) + (Number(row.over90) || 0)
        return rowTotal > 0 ? <span className="erp-num">{pct(value / rowTotal)}</span> : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'actions', title: '操作', width: 48, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'statement', icon: 'file-text', label: '查看对账单', onClick: () => openStatement(navigate, row.partner_id) },
          ]} />
        </div>
      ),
    },
  ]

  const exportCsv = () => {
    if (!rows.length) { toast('当前截止日没有可导出的账龄数据', 'warning'); return }
    downloadCsv('应付账龄-' + asOf + '.csv',
      ['供应商', '应付余额', '未到期', '1-30天', '31-60天', '61-90天', '90天以上'],
      rows.map((row) => [firstNameOf(row), Number(row.total).toFixed(2), Number(row.current).toFixed(2),
        Number(row.d30).toFixed(2), Number(row.d60).toFixed(2), Number(row.d90).toFixed(2), Number(row.over90).toFixed(2)]))
    toast('已导出 ' + rows.length + ' 个供应商的账龄数据', 'success')
  }

  return (
    <div>
      <PageHeader
        title="应付账龄"
        subtitle={(company.short_name || company.name || '公司') + ' · 截至 ' + asOf + ' 的供应商未结清应付分档'}
        actions={(
          <>
            <FinanceReportActions title="应付账龄表" period={'截至 ' + asOf} orientation="landscape" includeKpi disabled={!rows.length} filename={'应付账龄-' + asOf} />
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">截止日期</span>
            <div style={{ width: 150 }}><Input type="date" size="sm" value={asOf} onChange={(event) => setAsOf(event.target.value || today())} ariaLabel="账龄截止日期" /></div>
            <Button size="sm" onClick={() => setAsOf(today())}>今天</Button>
            <Button size="sm" icon="file-text" onClick={() => openStatement(navigate, rows.length ? rows[0].partner_id : '')} disabled={!rows.length}>最大供应商对账单</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {supplierCount} 个供应商 · 余额 {money(total)}</span>}
      />
      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
        <Icon name="info" size={14} />
        <span>账龄口径：以单据到期日为基准，未到期单独列示；1-30 / 31-60 / 61-90 / 90 天以上按逾期天数分档；只统计截至截止日已开单且未结清的应付余额，已结清与已作废单据不计入，截止日之后开单不参与。</span>
      </div>

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : loading ? <LoadingBlock rows={8} /> : (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
            <Kpi label="应付余额合计" value={money(total)} icon="credit-card" foot={<span>{supplierCount} 个供应商 · 截至 {asOf}</span>} />
            <Kpi label="逾期合计" value={money(overdue)} icon="alert-triangle" tone={overdue > 0 ? 'warn' : undefined}
              foot={<span>已过到期日未支付</span>} />
            <Kpi label="未到期余额" value={money(currentBucket ? currentBucket.amount : 0)} icon="clock"
              foot={<span>{currentBucket ? currentBucket.count : 0} 张单据尚未到期</span>} />
            <Kpi label="逾期供应商数" value={String(rows.filter((row) => (Number(row.d30) || 0) + (Number(row.d60) || 0) + (Number(row.d90) || 0) + (Number(row.over90) || 0) > 0.004).length)}
              icon="users" foot={<span>存在逾期余额的供应商</span>} />
          </div>

          {rows.length ? (
            <div className="erp-split-2" style={{ marginBottom: 10 }}>
              <Section title="账龄结构" icon="chart-bar" extra={<span className="erp-muted">单位：元</span>}>
                <BarChart
                  height={200}
                  data={buckets.map((item) => ({ label: item.label, value: item.amount }))}
                  formatter={(value) => money(value)}
                  legend={[{ label: '应付余额', color: 'var(--accent)' }]}
                />
              </Section>
              <Section title="分档说明" icon="info">
                <div className="erp-list-row">
                  <div className="erp-list-main"><b>未到期</b><span>到期日不早于截止日，尚未形成逾期</span></div>
                  <span className="erp-num">{money(currentBucket ? currentBucket.amount : 0)}</span>
                </div>
                {buckets.filter((item) => item.key !== 'current').map((item) => (
                  <div className="erp-list-row" key={item.key}>
                    <div className="erp-list-main"><b>{item.label}</b><span>{item.count} 张单据 · 逾期 {item.days === 999 ? '90 天以上' : item.days + ' 天内'}</span></div>
                    <span className="erp-num">{money(item.amount)}</span>
                  </div>
                ))}
                <div className="erp-divider" />
                <Button size="sm" icon="file-text" onClick={() => openStatement(navigate, rows[0].partner_id)}>查看最大欠款供应商对账单</Button>
              </Section>
            </div>
          ) : null}

          <DataTable
            dense
            rows={rows}
            rowKey="partner_id"
            columns={columns}
            onRowClick={(row) => setDetailPartner(row)}
            summary={[
              { label: '余额合计', value: money(total) },
              { label: '逾期合计', value: money(overdue) },
            ]}
            emptyTitle="该截止日没有未结清应付"
            emptyDescription="可能已全部付款，或截止日之前没有入库/开票业务。调整截止日期，或到应付单页面补录业务。"
            emptyAction={<Button size="sm" onClick={() => navigate('payables')}>查看应付单</Button>}
          />
        </>
      )}

      <Drawer
        open={Boolean(detailPartner)}
        width="wide"
        title={detailPartner ? (firstNameOf(detailPartner) + ' · 应付明细') : '供应商应付明细'}
        subtitle={detailPartner ? '截至 ' + asOf + ' 未结清应付余额 ' + money(detailPartner.total) : ''}
        onClose={() => setDetailPartner(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetailPartner(null)}>关闭</Button>
            <Button
              icon="file-text"
              onClick={() => { const target = detailPartner; setDetailPartner(null); if (target) openStatement(navigate, target.partner_id) }}
            >查看对账单</Button>
          </>
        )}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailQuery.data ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取应付单明细…</div>
        ) : (
          <>
            <DataTable
              dense
              rows={detailDocs}
              rowKey="id"
              maxHeight={420}
              columns={[
                { key: 'number', title: '应付单号', width: 138 },
                { key: 'date', title: '单据日期', width: 96, render: (row) => date(row.date) },
                { key: 'due_date', title: '到期日', width: 96, render: (row) => date(row.due_date) },
                { key: 'balance', title: '未付余额', width: 120, align: 'right', render: (row) => money(row.balance) },
                {
                  key: 'age_days', title: '逾期天数', width: 96, align: 'right',
                  render: (row) => row.age_days > 0 ? <Badge tone="danger">{row.age_days} 天</Badge> : <span className="erp-dim">未到期</span>,
                },
                { key: 'bucket', title: '账龄分档', width: 96 },
                { key: 'status', title: '状态', width: 88, render: (row) => <StatusBadge status={row.status} /> },
              ]}
              emptyTitle="没有未结清的应付单"
              emptyDescription="该供应商在截止日之前的单据已全部结清。"
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10, lineHeight: 1.8 }}>
              此处按单据到期日重算账龄，与账龄汇总表口径一致；单据状态为未结清或部分结清时才会出现在明细中。
            </div>
          </>
        )}
      </Drawer>
    </div>
  )
}
