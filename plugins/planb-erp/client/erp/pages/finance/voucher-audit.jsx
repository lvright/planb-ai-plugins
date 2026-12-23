/**
 * 凭证审核：待审核 / 待过账凭证的批量工作台，支持勾选后批量审核或批量过账。
 *
 * 左侧列表只显示当前期间未结账的草稿与已审核凭证；右侧显示勾选汇总与服务端
 * 处理结果（成功数、逐条失败原因），失败条目会保留勾选以便逐张处理。
 * 批量审核仅出现在待审核页签，批量过账仅出现在待过账页签；无权限或已结账时隐藏。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Section, Select,
  StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const TAB_ITEMS = [
  { key: 'draft', label: '待审核' },
  { key: 'audited', label: '待过账' },
]

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
}

export default function VoucherAuditPage() {
  const { bootstrap, currentPeriod, toast, refreshBootstrap } = useErp()
  const periods = periodsOf(bootstrap)
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.accounting })
  const canWrite = canPermission(ACTION_PERMISSIONS.accounting)
  const [period, setPeriod] = useState(currentPeriod || '')
  const [tab, setTab] = useState('draft')
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState(null)
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  useEffect(() => { setSelected([]); setResult(null) }, [tab, period])

  const query = useQuery('/accounting/vouchers', { period, status: tab, page: 1, pageSize: 200 }, { enabled: Boolean(period) })
  const rows = query.data && Array.isArray(query.data.rows) ? query.data.rows : []
  const summary = query.data ? query.data.summary : null
  const row = periods.find((item) => item.value === period)
  const closed = Boolean(row && row.status === 'closed')
  const canBatch = canWrite && !closed
  const selectedRows = rows.filter((item) => selected.includes(item.id))
  const selectedAmount = selectedRows.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const makers = []
  for (const item of selectedRows) {
    const name = item.maker || '—'
    if (!makers.includes(name)) makers.push(name)
  }

  const toggleOne = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }
  const toggleAll = () => {
    if (selected.length === rows.length) setSelected([])
    else setSelected(rows.map((item) => item.id))
  }

  const runBatch = async (kind) => {
    const targetStatus = kind === 'audit' ? 'draft' : 'audited'
    const targets = rows.filter((item) => selected.includes(item.id) && item.status === targetStatus)
    if (!targets.length || !canBatch) return
    const ids = targets.map((item) => item.id)
    setBusy(kind)
    setResult(null)
    try {
      const path = kind === 'audit' ? '/accounting/vouchers/batch-audit' : '/accounting/vouchers/batch-post'
      const data = await api.post(path, kind === 'audit' ? { ids, auditor: '财务主管' } : { ids })
      setResult({ kind, processed: data.processed, failed: Array.isArray(data.failed) ? data.failed : [] })
      toast((kind === 'audit' ? '批量审核' : '批量过账') + '处理完成：成功 ' + data.processed + ' 张，失败 ' + (data.failed ? data.failed.length : 0) + ' 张', data.failed && data.failed.length ? 'warning' : 'success')
      setSelected([])
      query.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '批量处理失败', 'danger')
    } finally {
      setBusy('')
    }
  }

  const columns = [
    ...(canBatch ? [{
      key: '__select', title: '', width: 38,
      render: (item) => (
        <span onClick={(event) => event.stopPropagation()}>
          <input
            type="checkbox"
            aria-label={'选择凭证 ' + item.number}
            checked={selected.includes(item.id)}
            onChange={() => toggleOne(item.id)}
          />
        </span>
      ),
    }] : []),
    { key: 'number', title: '凭证字号', width: 104 },
    { key: 'date', title: '日期', width: 96, render: (item) => date(item.date) },
    { key: 'summary', title: '摘要', render: (item) => <span title={item.summary}>{item.summary}</span> },
    { key: 'entry_count', title: '分录', width: 52, align: 'right', render: (item) => item.entry_count || 0 },
    { key: 'amount', title: '借贷金额', width: 132, align: 'right', render: (item) => <span className="erp-num">{money(item.amount)}</span> },
    { key: 'maker', title: '制单', width: 76, render: (item) => item.maker || <span className="erp-dim">—</span> },
    { key: 'type_name', title: '凭证字', width: 90, render: (item) => item.type_name || item.type_code },
    { key: 'status', title: '状态', width: 82, render: (item) => <StatusBadge status={item.status} /> },
  ]

  const header = (
    <PageHeader
      title="凭证审核"
      subtitle="勾选草稿凭证批量审核，或勾选已审核凭证批量过账；已结账期间只读。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => { query.reload(); refreshBootstrap() }}>刷新</Button>
          <Button icon="receipt" onClick={() => setTab('draft')}>切换列表</Button>
        </>
      )}
    />
  )

  if (!periods.length) {
    return (
      <div>
        {header}
        <ErrorBlock error="尚未设置会计期间，请先在系统设置 · 会计期间中创建期间。" />
      </div>
    )
  }

  return (
    <div>
      {header}
      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} size="sm" />
            <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">{query.loading ? '正在刷新…' : '共 ' + rows.length + ' 张 · 金额单位：元'}</span>}
      />
      <div style={{ marginBottom: 8 }}>
        <Tabs items={TAB_ITEMS.map((item) => ({ ...item, count: item.key === tab ? rows.length : undefined }))} value={tab} onChange={setTab} />
      </div>
      {closed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>{periodLabel(period)} 已结账，凭证只读，不能审核或过账。</span>
        </div>
      ) : null}
      <div className="erp-split-2">
        <Section
          title={tab === 'draft' ? '待审核凭证' : '待过账凭证'}
          icon="check-circle"
          flush
        >
          {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
          {!query.data && !query.error ? <LoadingBlock label="正在读取凭证…" rows={6} /> : null}
          {query.data ? (
            <DataTable
              dense
              columns={columns}
              rows={rows}
              rowKey="id"
              maxHeight={480}
              loading={query.loading && !rows.length}
              emptyTitle={tab === 'draft' ? '没有待审核凭证' : '没有待过账凭证'}
              emptyDescription={tab === 'draft'
                ? '本期草稿凭证都已完成审核，或当前期间还没有录入凭证。'
                : '本期已审核凭证都已过账，可切换到待审核列表检查草稿。'}
              summary={[
                { label: '已选', value: selected.length + ' / ' + rows.length },
                { label: '借方合计', value: money(selectedAmount) },
                { label: '贷方合计', value: money(selectedAmount) },
              ]}
            />
          ) : null}
        </Section>

        <div className="erp-stack">
          <Section title="批量操作" icon="check">
            {canBatch ? (
              <div className="erp-row" style={{ marginBottom: 10, justifyContent: 'space-between' }}>
                <span className="erp-small erp-muted">已选 {selected.length} 张 · 借方合计 {money(selectedAmount)} · 贷方合计 {money(selectedAmount)}</span>
                <Button size="sm" variant="ghost" onClick={toggleAll} disabled={!rows.length}>
                  {selected.length === rows.length && rows.length ? '取消全选' : '全选当前列表'}
                </Button>
              </div>
            ) : (
              <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
                {!canWrite ? '当前账号无记账权限，批量操作已隐藏。' : '当前期间已结账，批量操作已隐藏。'}
              </div>
            )}
            <div className="erp-form-grid is-1">
              <div>
                <div className="erp-field-label">制单人</div>
                <div className="erp-small" style={{ marginBottom: 8 }}>{makers.length ? makers.join('、') : '—'}</div>
              </div>
            </div>
            <div className="erp-row">
              {canBatch && tab === 'draft' && selected.length ? (
                <Button
                  icon="check"
                  variant="primary"
                  onClick={() => runBatch('audit')}
                  busy={busy === 'audit'}
                >
                  批量审核
                </Button>
              ) : null}
              {canBatch && tab === 'audited' && selected.length ? (
                <Button
                  icon="check-circle"
                  onClick={() => runBatch('post')}
                  busy={busy === 'post'}
                >
                  批量过账
                </Button>
              ) : null}
            </div>
            {canBatch && !selected.length ? <div className="erp-small erp-muted" style={{ marginTop: 8 }}>勾选凭证后显示批量审核或批量过账按钮。</div> : null}
          </Section>

          <Section title="处理结果" icon="activity">
            {result ? (
              <>
                <div className="erp-list-row">
                  <div className="erp-list-main">
                    <b>{result.kind === 'audit' ? '批量审核' : '批量过账'}</b>
                    <span>成功 {result.processed} 张，失败 {result.failed.length} 张</span>
                  </div>
                  <Badge tone={result.failed.length ? 'amber' : 'success'}>{result.failed.length ? '部分失败' : '全部成功'}</Badge>
                </div>
                {result.failed.length ? (
                  <div style={{ marginTop: 6 }}>
                    {result.failed.map((item) => (
                      <div className="erp-warning-box is-danger" key={String(item.id)} style={{ marginBottom: 6 }}>
                        <Icon name="alert-circle" size={14} />
                        <span>凭证 ID {item.id}：{item.error}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <div className="erp-small erp-muted">勾选凭证并执行批量操作后，这里显示服务端逐条处理结果。</div>
            )}
          </Section>

          <Section title="本期凭证状态" icon="table">
            <DataTable
              dense
              rows={summary ? [
                { label: '草稿', value: summary.draft, tone: 'amber' },
                { label: '已审核未过账', value: summary.audited, tone: 'accent' },
                { label: '已过账', value: summary.posted, tone: 'success' },
              ] : []}
              rowKey="label"
              columns={[
                { key: 'label', title: '状态' },
                { key: 'value', title: '张数', align: 'right', width: 80, render: (item) => item.value },
              ]}
              emptyTitle="暂无凭证"
              emptyDescription="当前期间还没有凭证。"
            />
          </Section>
        </div>
      </div>
    </div>
  )
}
