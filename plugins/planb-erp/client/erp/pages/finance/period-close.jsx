/**
 * 期末结账工作台：逐期查看状态、执行结账与反结账。
 *
 * 结账前从结转预览接口取检查项（凭证是否全部过账、损益是否结转、试算是否平衡），
 * 全部通过才能结账；结账后公司当前期间自动推进到下一期，反结账按从后往前的顺序。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, RowActions, Section, StatusBadge, Toolbar } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel } from '../../format.js'

function nextPeriodOf(period) {
  const year = Number(period.slice(0, 4))
  const month = Number(period.slice(5, 7))
  if (!year || !month) return ''
  return month === 12 ? String(year + 1) + '-01' : String(year) + '-' + String(month + 1).padStart(2, '0')
}

export default function PeriodClosePage() {
  const { navigate, toast, confirm, refreshBootstrap } = useErp()
  const periodsQuery = useQuery('/accounting/periods')
  const periods = periodsQuery.data && Array.isArray(periodsQuery.data.rows) ? periodsQuery.data.rows : []
  const currentPeriod = periodsQuery.data ? periodsQuery.data.currentPeriod : ''
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!periods.length) return
    setSelected((prev) => {
      if (prev && periods.some((row) => row.period === prev)) return prev
      if (currentPeriod && periods.some((row) => row.period === currentPeriod)) return currentPeriod
      return periods[periods.length - 1].period
    })
  }, [periodsQuery.data])

  const previewQuery = useQuery('/accounting/closing/preview', { period: selected }, { enabled: Boolean(selected) })
  const preview = previewQuery.data
  const row = periods.find((item) => item.period === selected)
  const checks = preview && Array.isArray(preview.checks) ? preview.checks : []
  const passCount = checks.filter((check) => check.ok).length
  const closed = Boolean(row && row.status === 'closed')

  const reloadAll = () => {
    periodsQuery.reload()
    previewQuery.reload()
    refreshBootstrap()
  }

  const closePeriod = async (target) => {
    const targetRow = target || row
    if (!targetRow) return
    const ok = await confirm({
      title: '结账 ' + targetRow.period,
      description: '结账后本期将变为只读，公司当前期间推进到 ' + nextPeriodOf(targetRow.period) + '。请确认本期凭证已全部审核过账、损益已结转且试算平衡。',
      confirmText: '确认结账',
      danger: false,
    })
    if (!ok) return
    setBusy('close')
    setActionError('')
    setNotice('')
    try {
      const result = await api.post('/accounting/periods/' + targetRow.year + '/' + targetRow.month + '/close', { closed_by: '财务主管' })
      setNotice(result.period.period + ' 已结账，下一期间 ' + result.nextPeriod.period + ' 已准备好；公司当前期间已推进。')
      toast(result.period.period + ' 已结账，当前期间 ' + result.nextPeriod.period, 'success')
      reloadAll()
    } catch (error) {
      setActionError(error.message || '结账失败')
    } finally {
      setBusy('')
    }
  }

  const reopenPeriod = async (target) => {
    const targetRow = target || row
    if (!targetRow) return
    const ok = await confirm({
      title: '反结账 ' + targetRow.period,
      description: '反结账会把 ' + targetRow.period + ' 恢复为可编辑期间，并回退公司当前期间。已生成的结转损益凭证保留，可重新执行结转损益。仅当下一期未结账时才能反结账。',
      confirmText: '确认反结账',
      danger: true,
    })
    if (!ok) return
    setBusy('reopen')
    setActionError('')
    setNotice('')
    try {
      const result = await api.post('/accounting/periods/' + targetRow.year + '/' + targetRow.month + '/reopen', { actor: '财务主管' })
      setNotice(result.period.period + ' 已反结账，恢复为可编辑期间。')
      toast(result.period.period + ' 已反结账', 'success')
      reloadAll()
    } catch (error) {
      setActionError(error.message || '反结账失败')
    } finally {
      setBusy('')
    }
  }

  // 批量结账/反结账按期间顺序逐期调用现有接口：结账从早到晚、反结账从晚到早，
  // 由宿主逐期校验结转与下一期状态；失败期间跳过并把原因提示出来。
  const runPeriodBatch = async (kind, rowsToRun) => {
    if (!rowsToRun.length) return
    const label = kind === 'close' ? '结账' : '反结账'
    const ordered = rowsToRun.slice().sort((left, right) => kind === 'close'
      ? String(left.period).localeCompare(String(right.period))
      : String(right.period).localeCompare(String(left.period)))
    const ok = await confirm({
      title: '批量' + label,
      description: '将按顺序对 ' + ordered.map((item) => item.period).join(' → ') + ' 共 ' + ordered.length + ' 个期间执行「批量' + label + '」。' +
        (kind === 'close'
          ? '结账后各期转为只读，公司当前期间逐期推进；检查项未通过的期间会跳过并继续下一期。'
          : '反结账后各期恢复可编辑，只有下一期未结账的期间才能反结账；失败期间会跳过。'),
      confirmText: '批量' + label,
      danger: kind === 'reopen',
    })
    if (!ok) return
    setBusy('batch-' + kind)
    setActionError('')
    setNotice('')
    let success = 0
    const failures = []
    for (const item of ordered) {
      try {
        await api.post('/accounting/periods/' + item.year + '/' + item.month + '/' + kind,
          kind === 'close' ? { closed_by: '财务主管' } : { actor: '财务主管' })
        success += 1
      } catch (error) {
        failures.push(item.period + '：' + (error.message || label + '失败'))
      }
    }
    setBusy('')
    if (success) setNotice('批量' + label + '完成 ' + success + ' 期' + (failures.length ? '，失败 ' + failures.length + ' 期' : ''))
    toast(success ? '批量' + label + '完成 ' + success + ' 期' : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    reloadAll()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const openPeriods = list.filter((item) => item.status !== 'closed')
    const closedPeriods = list.filter((item) => item.status === 'closed')
    const busyNow = Boolean(busy)
    const items = []
    if (openPeriods.length) items.push({ key: 'close', label: '批量结账 (' + openPeriods.length + ')', disabled: busyNow, onClick: async () => { await runPeriodBatch('close', openPeriods); helpers.clear() } })
    if (closedPeriods.length) items.push({ key: 'reopen', label: '批量反结账 (' + closedPeriods.length + ')', danger: true, disabled: busyNow, onClick: async () => { await runPeriodBatch('reopen', closedPeriods); helpers.clear() } })
    return items
  }

  const columns = [
    { key: 'period', title: '会计期间', width: 130, render: (item) => <span>{item.label}{item.period === currentPeriod ? <Badge tone="accent" >当前</Badge> : null}</span> },
    { key: 'range', title: '起止日期', width: 200, render: (item) => date(item.start_date) + ' 至 ' + date(item.end_date) },
    { key: 'status', title: '状态', width: 96, render: (item) => <StatusBadge status={item.status} /> },
    { key: 'closed_by', title: '结账人', width: 110, render: (item) => item.closed_by || <span className="erp-dim">—</span> },
    { key: 'closed_at', title: '结账时间', width: 160, render: (item) => item.closed_at || <span className="erp-dim">—</span> },
    {
      key: '__actions', title: '操作', width: 80, align: 'center',
      render: (item) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'inspect', icon: 'eye', label: '查看结账检查项', onClick: () => setSelected(item.period) },
            item.status === 'closed'
              ? { key: 'reopen', icon: 'unlock', label: '反结账 ' + item.period, onClick: () => { setSelected(item.period); reopenPeriod(item) } }
              : { key: 'close', icon: 'lock', label: '结账 ' + item.period, onClick: () => { setSelected(item.period); closePeriod(item) } },
          ]} />
        </div>
      ),
    },
  ]

  const header = (
    <PageHeader
      title="期末结账"
      subtitle="按顺序结账并推进公司当前会计期间；已结账期间只读，反结账后恢复可编辑。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => reloadAll()}>刷新</Button>
          <Button icon="rotate-ccw" onClick={() => navigate('closing')}>期末结转</Button>
        </>
      )}
    />
  )

  if (periodsQuery.error) {
    return (
      <div>
        {header}
        <ErrorBlock error={periodsQuery.error} onRetry={() => periodsQuery.reload()} />
      </div>
    )
  }
  if (!periodsQuery.data) {
    return (
      <div>
        {header}
        <LoadingBlock label="正在读取会计期间…" rows={6} />
      </div>
    )
  }

  return (
    <div>
      {header}
      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">当前期间</span>
            <Badge tone="accent">{currentPeriod ? periodLabel(currentPeriod) : '未开账'}</Badge>
            <span className="erp-small erp-muted">共 {periods.length} 期 · 已结账 {periods.filter((item) => item.status === 'closed').length} 期</span>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            {closed ? '所选期间已结账' : '所选期间可结账'} · {periodLabel(selected)}
          </span>
        )}
      />
      {actionError ? (
        <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
          <Icon name="alert-circle" size={14} /><span>{actionError}</span>
        </div>
      ) : null}
      {notice ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
          <Icon name="check-circle" size={14} /><span>{notice}</span>
        </div>
      ) : null}

      <div className="erp-split-2" style={{ alignItems: 'start' }}>
        <Section title="会计期间" icon="calendar" flush>
          <DataTable
            dense
            columns={columns}
            rows={periods}
            rowKey="id"
            selectedKey={row ? row.id : undefined}
            onRowClick={(item) => setSelected(item.period)}
            batchActions={batchActions}
            maxHeight={430}
            emptyTitle="尚未创建会计期间"
            emptyDescription="请在系统设置 · 会计期间中创建期间，或执行开账初始化。"
            emptyAction={<Button size="sm" icon="calendar" onClick={() => navigate('periods')}>会计期间设置</Button>}
          />
        </Section>

        <div className="erp-stack">
          <Section title={'结账检查 · ' + (selected ? periodLabel(selected) : '—')} icon="check-circle" extra={<Badge tone={preview && preview.canClose ? 'success' : 'amber'}>{preview && preview.canClose ? '全部通过' : passCount + ' / ' + checks.length + ' 通过'}</Badge>}>
            {previewQuery.error ? <ErrorBlock error={previewQuery.error} onRetry={() => previewQuery.reload()} /> : null}
            {!preview && !previewQuery.error ? <LoadingBlock label="正在检查…" rows={4} /> : null}
            {preview ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {checks.map((check) => (
                    <div className="erp-list-row" key={check.key}>
                      <Icon name={check.ok ? 'check-circle' : 'x-circle'} size={15} />
                      <div className="erp-list-main">
                        <b>{check.label}</b>
                        <span>{check.detail}</span>
                      </div>
                      <Badge tone={check.ok ? 'success' : 'amber'}>{check.ok ? '通过' : '待处理'}</Badge>
                    </div>
                  ))}
                </div>
                <div className="erp-divider" />
                <div className="erp-row" style={{ marginBottom: 8 }}>
                  <span className="erp-small erp-muted">本期损益：收入 {money(preview.income)} · 费用 {money(preview.expense)} · 利润 {money(preview.profit)}</span>
                </div>
                <div className="erp-row" style={{ justifyContent: 'flex-end' }}>
                  <Button
                    icon={closed ? 'unlock' : 'lock'}
                    variant={closed ? 'outline' : 'primary'}
                    busy={busy === (closed ? 'reopen' : 'close')}
                    onClick={closed ? () => reopenPeriod(row) : () => closePeriod(row)}
                    disabled={!closed && !preview.canClose}
                    title={!closed && !preview.canClose ? '请先处理未通过的检查项' : ''}
                  >
                    {closed ? '反结账 ' + selected : '结账 ' + selected}
                  </Button>
                </div>
                {!closed && !preview.canClose ? (
                  <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                    <Icon name="alert-triangle" size={14} />
                    <span>结账前需要先审核并过账本期全部凭证、执行结转损益，并保证试算平衡。</span>
                  </div>
                ) : null}
              </>
            ) : null}
          </Section>

          <Section title="下一期间" icon="calendar">
            <div className="erp-list-row">
              <div className="erp-list-main">
                <b>{selected ? nextPeriodOf(selected) : '—'}</b>
                <span>结账后公司当前期间推进到该期；若期间不存在会自动创建。</span>
              </div>
              <Badge tone={closed ? 'success' : 'neutral'}>{closed ? '已就绪' : '结账后启用'}</Badge>
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 6 }}>
              反结账只允许对“下一期尚未结账”的最近一期执行，且不会删除已生成的结转凭证。
            </div>
          </Section>
        </div>
      </div>
    </div>
  )
}
