/**
 * 折旧计提：按会计期间预览各资产的本期折旧额，确认后一次性生成折旧凭证。
 *
 * 预览数据取 /assets/depreciation/preview，执行走 /assets/depreciation/run；
 * 已计提资产由宿主标记 posted，执行结果带回凭证号。计提按钮仅在期间开放、有写权限且
 * 存在待计提行时显示，已结账或无权限时只保留查看与导出。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, ErrorBlock, Kpi, PageHeader, Section, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { money, periodLabel } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  return String(row.year) + '-' + String(row.month).padStart(2, '0')
}

function periodLabelOf(period) {
  const text = String(period || '')
  if (!/^\d{4}-\d{2}$/.test(text)) return text || '—'
  return text.slice(0, 4) + ' 年 ' + Number(text.slice(5, 7)) + ' 月'
}

export default function DepreciationPage() {
  const { toast, confirm, bootstrap, currentPeriod, navigate } = useErp()
  const { canPermission, allow } = useActionGate({ permission: ACTION_PERMISSIONS.business })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const [period, setPeriod] = useState(currentPeriod)
  useEffect(() => { setPeriod(currentPeriod) }, [currentPeriod])
  const periodRow = periods.find((item) => item.period === period) || null
  const closed = Boolean(periodRow && periodRow.status === 'closed')

  const previewQuery = useQuery('/assets/depreciation/preview', { period }, { enabled: Boolean(period) })
  const historyQuery = useQuery('/assets/depreciations')
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState(null)

  const preview = previewQuery.data || null
  const rows = preview && Array.isArray(preview.rows) ? preview.rows : []
  const total = preview ? Number(preview.total) || 0 : 0
  const postedRows = rows.filter((row) => row.posted)
  const pendingRows = rows.filter((row) => !row.posted)
  const pendingTotal = pendingRows.reduce((sum, row) => sum + Number(row.amount || 0), 0)
  // 计提本期折旧：期间开放 + 有写权限 + 存在待计提行，由 allow 统一口径判定
  const canRun = allow({ period: false, when: () => !closed && pendingRows.length > 0 }, {}, { closed })

  const history = useMemo(() => {
    const list = (historyQuery.data && Array.isArray(historyQuery.data.rows)) ? historyQuery.data.rows : []
    const map = new Map()
    for (const row of list) {
      const key = row.period
      const item = map.get(key) || { period: key, count: 0, total: 0, posted: 0 }
      item.count += 1
      item.total += Number(row.amount || 0)
      if (row.status === 'posted') item.posted += 1
      map.set(key, item)
    }
    return Array.from(map.values()).sort((left, right) => String(right.period).localeCompare(String(left.period))).slice(0, 6)
  }, [historyQuery.data])

  const periodOptions = periods.map((item) => ({
    value: item.period,
    label: periodLabelOf(item.period) + (item.status === 'closed' ? '（已结账）' : '（进行中）'),
  }))

  const run = async () => {
    if (!canRun) return
    const ok = await confirm({
      title: '计提 ' + periodLabel(period) + ' 折旧',
      description: '将为 ' + pendingRows.length + ' 项资产计提折旧 ' + money(pendingTotal) +
        '，并生成一张转账凭证（借折旧费用、贷累计折旧）。计提后不能在本页重复执行，请在凭证查询中反审核处理。',
      confirmText: '确认计提',
    })
    if (!ok) return
    setRunning(true)
    setRunResult(null)
    try {
      const result = await api.post('/assets/depreciation/run', { period })
      setRunResult(result)
      if (result && result.count > 0) {
        toast('已计提 ' + result.count + ' 项资产折旧 ' + money(result.total) +
          (result.voucher ? '，凭证 ' + result.voucher.number : ''), 'success')
      } else {
        toast('本期没有需要计提的折旧记录', 'warning')
      }
      previewQuery.reload()
      historyQuery.reload()
    } catch (error) {
      toast(error.message || '折旧计提失败', 'danger')
    } finally {
      setRunning(false)
    }
  }

  const statusText = rows.length
    ? (pendingRows.length === 0 ? '本期已全部计提' : pendingRows.length === rows.length ? '尚未计提' : '部分计提')
    : '无计提对象'

  return (
    <div>
      <PageHeader
        title="折旧计提"
        badge={closed ? <Badge tone="neutral">已结账只读</Badge> : <Badge tone={pendingRows.length ? 'amber' : 'success'}>{statusText}</Badge>}
        subtitle="按期汇总计提固定资产折旧；执行后生成转账凭证，凭证号在结果区展示。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => { previewQuery.reload(); historyQuery.reload() }}>刷新</Button>
            {canRun ? (
              <Button icon="play" variant="primary" onClick={run} busy={running}>计提本期折旧</Button>
            ) : null}
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-small erp-muted">会计期间</span>
            <Select size="sm" value={period} onChange={(event) => { setPeriod(event.target.value); setRunResult(null) }}
              options={periodOptions} placeholder="选择期间" />
            {closed ? <Badge tone="neutral" dot>期间已结账，仅可查看</Badge> : <Badge tone="success" dot>期间进行中</Badge>}
          </>
        )}
        right={<span className="erp-small erp-muted">{periodLabel(period)} 应计提 {rows.length} 项</span>}
      />

      {closed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>{periodLabel(period)} 已结账，折旧计提按钮已隐藏；如需补提，请先在期末结账页反结账或切换到进行中期间。</span>
        </div>
      ) : null}
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，折旧计提操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}

      {runResult && runResult.count > 0 ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="check-circle" size={14} />
          <span>
            {periodLabel(runResult.period)} 折旧计提完成：{runResult.count} 项资产，合计 {money(runResult.total)}
            {runResult.voucher ? '，凭证号 ' + runResult.voucher.number : '（未生成凭证）'}。
          </span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="本期折旧合计" value={preview ? money(total) : '—'} icon="trending-down" tone="accent"
          foot="按直线法逐项计算" />
        <Kpi label="应计提资产" value={rows.length ? rows.length + ' 项' : '—'} icon="building"
          foot={rows.length ? '启用日期早于本期期初且使用中' : '没有符合条件的资产'} />
        <Kpi label="待计提" value={rows.length ? pendingRows.length + ' 项' : '—'} icon="clock"
          tone={pendingRows.length ? 'warn' : undefined}
          foot={pendingRows.length ? '待计提金额 ' + money(pendingTotal) : '本期无需再计提'} />
        <Kpi label="已计提" value={rows.length ? postedRows.length + ' 项' : '—'} icon="check-circle"
          foot={postedRows.length ? '已生成折旧凭证' : '尚未执行计提'} />
      </div>

      <Section
        title="本期折旧明细"
        icon="table"
        flush
        extra={<span className="erp-muted erp-small">{periodLabel(period)} · 共 {rows.length} 项 · 合计 {money(total)}</span>}
      >
        {previewQuery.error ? <div style={{ padding: 12 }}><ErrorBlock error={previewQuery.error} onRetry={() => previewQuery.reload()} /></div> : (
          <DataTable
            dense
            columns={[
              { key: 'code', title: '资产编码', width: 110 },
              { key: 'name', title: '资产名称', width: 170, render: (row) => <span title={row.name}>{row.name}</span> },
              { key: 'category', title: '类别', width: 90 },
              { key: 'department_name', title: '使用部门', width: 96, render: (row) => row.department_name || <span className="erp-dim">—</span> },
              { key: 'amount', title: '本期折旧额', width: 120, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
              { key: 'accumulated_after', title: '计提后累计折旧', width: 132, align: 'right', render: (row) => money(row.accumulated_after) },
              { key: 'net_after', title: '计提后净值', width: 124, align: 'right', render: (row) => money(row.net_after) },
              {
                key: 'posted', title: '状态', width: 88,
                render: (row) => row.posted
                  ? <Badge tone="success" dot>已计提</Badge>
                  : <Badge tone="amber" dot>待计提</Badge>,
              },
            ]}
            rows={rows}
            rowKey="asset_id"
            loading={previewQuery.loading}
            summary={[
              { label: '本期合计', value: money(total) },
              { label: '待计提合计', value: money(pendingTotal) },
            ]}
            emptyTitle="本期没有需要计提折旧的资产"
            emptyDescription={closed
              ? '该期间已结账；折旧明细以结账时数据为准。'
              : '只有启用日期早于本期期初且状态为使用中的资产才会计提；可先新增固定资产或切换到其他期间查看。'}
            emptyAction={<Button size="sm" variant="primary" icon="building" onClick={() => navigate('assets')}>查看固定资产卡片</Button>}
          />
        )}
      </Section>

      <div style={{ height: 12 }} />
      <Section title="最近计提记录" icon="history" extra={<span className="erp-muted erp-small">最近 6 期</span>}>
        {historyQuery.error ? <ErrorBlock error={historyQuery.error} onRetry={() => historyQuery.reload()} /> : (
          <DataTable
            dense
            rows={history}
            rowKey="period"
            loading={historyQuery.loading}
            columns={[
              { key: 'period', title: '会计期间', width: 130, render: (row) => periodLabel(row.period) },
              { key: 'count', title: '资产笔数', width: 100, align: 'right', render: (row) => row.count + ' 项' },
              { key: 'total', title: '计提金额', align: 'right', render: (row) => money(row.total) },
              {
                key: 'status', title: '状态', width: 100,
                render: (row) => row.posted >= row.count
                  ? <StatusBadge status="posted">{row.posted} 笔已过账</StatusBadge>
                  : <StatusBadge status="draft">{row.posted}/{row.count} 已过账</StatusBadge>,
              },
            ]}
            emptyTitle="还没有折旧计提记录"
            emptyDescription="在当前期间执行一次计提后，这里会显示最近各期的计提金额。"
          />
        )}
      </Section>
    </div>
  )
}
