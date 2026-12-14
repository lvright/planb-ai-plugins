/**
 * 会计期间：期间列表、新增期间、结账与反结账。
 *
 * 结账是顺序操作：必须本期损益结转、凭证全部过账后才能关期；
 * 反结账只能从最后一个已结账期间开始，页面把服务端校验结果原样提示。
 */
import React, { useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, DataTable, ErrorBlock, Field, Input, LoadingBlock, Modal, PageHeader, RowActions, Section, StatusBadge, Toolbar } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime } from '../../format.js'

export default function PeriodsPage() {
  const { toast, confirm, refreshBootstrap } = useErp()
  const query = useQuery('/accounting/periods')
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ year: new Date().getFullYear(), month: 1 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const rows = (query.data && Array.isArray(query.data.rows)) ? query.data.rows : []
  const closed = rows.filter((row) => row.status === 'closed').length
  const open = rows.length - closed

  const runAction = async (row, action) => {
    const isClose = action === 'close'
    const ok = await confirm({
      title: isClose ? '期末结账' : '反结账',
      description: isClose
        ? '将 ' + row.period + ' 期间结账？结账后该期凭证只读，且会推进当前会计期间。请先完成期末结转并确认凭证已全部过账。'
        : '将 ' + row.period + ' 反结账？反结账后该期恢复可编辑，下一期必须尚未结账。',
      confirmText: isClose ? '结账' : '反结账',
      danger: !isClose,
    })
    if (!ok) return
    setBusy(true)
    setError('')
    try {
      await api.post('/accounting/periods/' + row.year + '/' + row.month + '/' + action)
      toast(isClose ? row.period + ' 已结账' : row.period + ' 已反结账', 'success')
      query.reload()
      refreshBootstrap()
    } catch (err) {
      setError(err.message || '操作失败')
      toast(err.message || '操作失败', 'danger')
    } finally {
      setBusy(false)
    }
  }

  const addPeriod = async () => {
    setBusy(true)
    setError('')
    try {
      await api.post('/accounting/periods', { year: Number(form.year), month: Number(form.month) })
      toast('会计期间已创建', 'success')
      setAddOpen(false)
      query.reload()
      refreshBootstrap()
    } catch (err) {
      setError(err.message || '创建失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="会计期间"
        subtitle="期间是账务的开关：只有开放期间允许录入、审核与过账；结账顺序从最早未结期间开始。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            <Button icon="plus" variant="primary" onClick={() => setAddOpen(true)}>新增期间</Button>
          </>
        )}
      />
      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-card" style={{ padding: 12 }}><div className="erp-kpi-label">期间总数</div><div className="erp-kpi-value" style={{ fontSize: 20 }}>{rows.length}</div></div>
        <div className="erp-card" style={{ padding: 12 }}><div className="erp-kpi-label">已结账</div><div className="erp-kpi-value" style={{ fontSize: 20 }}>{closed}</div></div>
        <div className="erp-card" style={{ padding: 12 }}><div className="erp-kpi-label">开放期间</div><div className="erp-kpi-value" style={{ fontSize: 20 }}>{open}</div></div>
      </div>
      {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : query.loading ? <LoadingBlock rows={6} /> : (
        <DataTable
          rows={rows}
          rowKey="id"
          columns={[
            { key: 'period', title: '会计期间', width: 120, render: (row) => <b>{row.year} 年 {row.month} 月</b> },
            { key: 'start_date', title: '开始日期', width: 110 },
            { key: 'end_date', title: '结束日期', width: 110 },
            { key: 'status', title: '状态', width: 100, render: (row) => <StatusBadge status={row.status} /> },
            { key: 'closed_at', title: '结账时间', render: (row) => dateTime(row.closed_at) },
            { key: 'closed_by', title: '结账人', width: 90 },
            {
              key: 'actions', title: '操作', width: 48, align: 'center',
              render: (row) => {
                const items = row.status === 'closed'
                  ? [{ key: 'reopen', icon: 'rotate-ccw', label: '反结账', danger: true, disabled: busy, onClick: () => runAction(row, 'reopen') }]
                  : [{ key: 'close', icon: 'check', label: '结账', disabled: busy, onClick: () => runAction(row, 'close') }]
                return <RowActions items={items} />
              },
            },
          ]}
          emptyTitle="还没有会计期间"
          emptyDescription="先创建第一个会计期间，才能录入凭证。"
          emptyAction={<Button size="sm" variant="primary" onClick={() => setAddOpen(true)}>新增期间</Button>}
        />
      )}
      <Section title="结账检查清单" icon="shield" className="erp-stack" style={{ marginTop: 12 }}>
        <div className="erp-small erp-muted" style={{ lineHeight: 1.9 }}>
          1. 本期所有凭证完成审核与过账；<br />
          2. 执行「期末结转」，把损益类科目余额转入本年利润；<br />
          3. 核对资产负债表平衡、现金银行与出纳账一致；<br />
          4. 对已审核未过账、未审核凭证先处理，再结账。
        </div>
      </Section>

      <Modal
        open={addOpen}
        title="新增会计期间"
        size="sm"
        onClose={() => setAddOpen(false)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={addPeriod} busy={busy}>创建</Button>
          </>
        )}
      >
        <div className="erp-form-grid">
          <Field label="年份" required><Input type="number" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></Field>
          <Field label="月份" required><Input type="number" min={1} max={12} value={form.month} onChange={(event) => setForm({ ...form, month: event.target.value })} /></Field>
        </div>
        <div className="erp-small erp-muted" style={{ marginTop: 10 }}>已存在的期间会返回错误，不会重复创建。</div>
      </Modal>
    </div>
  )
}
