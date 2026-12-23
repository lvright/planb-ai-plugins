/**
 * 质量追溯：不良 Pareto、趋势与待处置质量事件。
 *
 * 报工产生的不良会写入 mes_quality_events，本页按期间查看并按返工 / 报废 / 让步接收处置；
 * 处置只更新事件状态与处理人，不回写报工数量与库存。
 */
import React from 'react'
import { useQuery, useErp } from '../../hooks.js'
import { api } from '../../api.js'
import { BarChart, LineChart } from '../../charts.jsx'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, EmptyState, ErrorBlock, Field, FormGrid, Input, Kpi, Modal, PageHeader,
  Pagination, RowActions, Section, Select, StatusBadge, Tabs, Textarea,
} from '../../ui.jsx'
import { useFocusDetail } from '../../focus.js'
import { date, dateTime, periodLabel, qty } from '../../format.js'
import { useActionGate } from '../../action-visibility.js'
import { usePeriodGuard } from '../supply/kit.jsx'

const DISPOSITION_LABELS = { pending: '待处置', rework: '返工', scrap: '报废', concession: '让步接收' }
const DISPOSITION_TONES = { pending: 'amber', rework: 'amber', scrap: 'danger', concession: 'accent' }
const DISPOSITION_OPTIONS = [
  { value: 'rework', label: '返工' },
  { value: 'scrap', label: '报废' },
  { value: 'concession', label: '让步接收' },
]

function dispositionLabel(value) {
  return DISPOSITION_LABELS[value] || value || '待处置'
}

function dispositionTone(value) {
  return DISPOSITION_TONES[value] || 'neutral'
}

function periodOptionsOf(bootstrap) {
  const rows = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
  return rows
    .map((row) => ({ value: row.period, label: row.period + (row.status === 'closed' ? '（已结账）' : ''), closed: row.status === 'closed' }))
    .sort((a, b) => String(b.value).localeCompare(String(a.value)))
}

export default function MesQualityPage() {
  const { bootstrap, currentPeriod, toast, confirm, navigate } = useErp()
  const guard = usePeriodGuard()
  const periods = periodOptionsOf(bootstrap)
  const [period, setPeriod] = React.useState(currentPeriod)
  const [dispositionTab, setDispositionTab] = React.useState('')
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)
  const [handleTarget, setHandleTarget] = React.useState(null)
  const [handleDisposition, setHandleDisposition] = React.useState('rework')
  const [handleHandler, setHandleHandler] = React.useState('')
  const [handleRemark, setHandleRemark] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const [focusEvent, setFocusEvent] = React.useState(null)

  const query = useQuery('/mes/quality', { period, disposition: dispositionTab, page, pageSize })
  const data = query.data || {}
  const rows = Array.isArray(data.rows) ? data.rows : []
  const total = Number(data.total) || 0
  const summary = data.summary || {}
  const pareto = Array.isArray(data.pareto) ? data.pareto : []
  const trend = Array.isArray(data.trend) ? data.trend : []
  const users = (bootstrap && Array.isArray(bootstrap.users)) ? bootstrap.users : []
  const defaultHandler = users.length ? (users[0].display_name || users[0].username || '') : ''
  const loading = query.loading && !query.data
  const periodClosed = guard.isClosed(period)
  // 处置动作按事件状态、事件期间与写权限统一判断：已处置、已结账或无权限时只保留只读查看。
  const eventClosed = (row) => {
    if (periodClosed) return true
    const rowPeriod = row && (row.report_period || row.period) ? String(row.report_period || row.period) : period
    return guard.isClosed(rowPeriod)
  }
  const { allow, canWrite } = useActionGate({ closedOf: eventClosed })

  // 追溯 / 上下查深链：按主键定位质量事件并打开只读详情，不改变当前筛选与分页
  useFocusDetail('mes-quality', async (id) => {
    try {
      const result = await api.get('/mes/quality', { page: 1, pageSize: 500 })
      const row = (Array.isArray(result.rows) ? result.rows : []).find((item) => Number(item.id) === Number(id))
      if (row) setFocusEvent(row)
      else toast('未找到质量事件', 'warning')
    } catch (focusError) {
      toast('读取质量事件失败：' + (focusError && focusError.message ? focusError.message : '请稍后重试'), 'danger')
    }
  })

  const openHandle = (row) => {
    if (!row || row.status !== 'open' || eventClosed(row) || !canWrite) return
    setHandleTarget(row)
    setHandleDisposition('rework')
    setHandleHandler(defaultHandler)
    setHandleRemark('')
    setError('')
  }

  const closeHandle = () => {
    if (busy) return
    setHandleTarget(null)
    setError('')
  }

  const submitHandle = async () => {
    if (!handleTarget) return
    if (!handleDisposition) { setError('请选择处置方式。'); return }
    setBusy(true)
    setError('')
    try {
      await api.post('/mes/quality/' + handleTarget.id + '/disposition', {
        disposition: handleDisposition,
        handler: handleHandler || undefined,
        remark: handleRemark || undefined,
      })
      toast('质量事件已处置：' + dispositionLabel(handleDisposition), 'success')
      setHandleTarget(null)
      query.reload()
    } catch (submitError) {
      setError(submitError.message || '处置失败')
    } finally {
      setBusy(false)
    }
  }

  // 批量处置复用单条接口：统一按返工判定并写入默认处理人，逐张执行并汇总失败项。
  const batchDisposition = async (rowsToRun) => {
    const ok = await confirm({
      title: '批量处置为返工',
      description: '将把选中的 ' + rowsToRun.length + ' 条待处置质量事件统一判定为返工，处理人默认取当前首个用户。处置只更新事件状态，不回写报工数量与库存。',
      confirmText: '批量处置',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/mes/quality/' + row.id + '/disposition', {
          disposition: 'rework',
          handler: defaultHandler || undefined,
        })
        success += 1
      } catch (submitError) {
        failures.push((row.report_number || row.number || ('事件 #' + row.id)) + '：' + (submitError.message || '失败'))
      }
    }
    toast(success ? '批量处置完成 ' + success + ' 条' + (failures.length ? '，失败 ' + failures.length + ' 条' : '') : '批量处置失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    query.reload()
    return true
  }

  // 已处置、已结账或无写权限的事件不进入批量队列。
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const pending = list.filter((row) => allow({ statuses: ['open'] }, row))
    if (!pending.length) return []
    return [{ key: 'disposition', label: '批量处置为返工 (' + pending.length + ')', onClick: async () => { if (await batchDisposition(pending)) helpers.clear() } }]
  }

  const rowActionItems = (row) => {
    if (!allow({ statuses: ['open'] }, row)) return []
    return [{ key: 'dispose', icon: 'corner-up-right', label: '处置质量事件', onClick: () => openHandle(row) }]
  }

  const columns = [
    { key: 'created_at', title: '发生日期', width: 106, render: (row) => date(row.report_date || row.date || row.created_at) },
    { key: 'report', title: '报工单', width: 124, render: (row) => row.report_number || row.number || (row.report_id ? '报工 #' + row.report_id : '—') },
    { key: 'work_order', title: '工单', width: 128, render: (row) => row.work_order_number || (row.work_order_id ? '#' + row.work_order_id : '—') },
    { key: 'operation', title: '工序', width: 116, render: (row) => row.operation_name || (row.operation_id ? '工序 #' + row.operation_id : '—') },
    { key: 'material', title: '物料', width: 150, render: (row) => row.material_name || (row.material_id ? '物料 #' + row.material_id : '—') },
    { key: 'qty', title: '不良数量', width: 88, align: 'right', render: (row) => <span style={{ color: 'var(--danger)' }}>{qty(row.qty)}</span> },
    { key: 'defect_type', title: '不良类型', width: 108, render: (row) => row.defect_type || '—' },
    { key: 'reason', title: '原因', width: 190, render: (row) => <span title={row.reason || ''}>{row.reason || '—'}</span> },
    { key: 'disposition', title: '处置', width: 94, render: (row) => <Badge tone={dispositionTone(row.disposition)}>{dispositionLabel(row.disposition)}</Badge> },
    { key: 'status', title: '状态', width: 82, render: (row) => <Badge tone={row.status === 'open' ? 'amber' : 'neutral'}>{row.status_label || (row.status === 'open' ? '待处理' : '已处置')}</Badge> },
    { key: 'handled', title: '处理人 / 时间', width: 156, render: (row) => row.status === 'closed' ? ((row.handler || '—') + ' · ' + dateTime(row.handled_at)) : <span className="erp-dim">—</span> },
    { key: 'actions', title: '操作', width: 64, align: 'center', render: (row) => <RowActions items={rowActionItems(row)} /> },
  ]

  const tabs = [
    { key: '', label: '全部', count: total },
    { key: 'pending', label: '待处置', count: Number(summary.pending || 0) },
    { key: 'rework', label: '返工', count: Number(summary.rework || 0) },
    { key: 'scrap', label: '报废', count: Number(summary.scrap || 0) },
    { key: 'concession', label: '让步接收', count: Number(summary.concession || 0) },
  ]

  const paretoRows = pareto.map((item) => ({ label: item.type || item.label || '其他', value: Number(item.count || 0) }))

  return (
    <div>
      <PageHeader
        title="质量追溯"
        subtitle={periodLabel(period) + ' · 不良 Pareto 与质量事件处置'}
        actions={(
          <>
            <Button icon="clipboard" onClick={() => navigate('mes-report')}>扫码报工</Button>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />
      {periodClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}><Icon name="lock" size={14} />{period} 期间已结账，质量事件只读，不能处置。</div> : null}
      {!canWrite ? <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}><Icon name="lock" size={14} />当前操作员没有业务单据写权限，质量事件只读。</div> : null}

      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi label="待处置事件" value={loading ? '—' : qty(summary.pending, 0)} icon="alert-circle" tone={Number(summary.pending) > 0 ? 'warn' : undefined} foot={<span>需要判定返工 / 报废 / 让步接收</span>} />
        <Kpi label="未关闭事件" value={loading ? '—' : qty(summary.open, 0)} icon="alert-triangle" foot={<span>状态为 open 的质量事件</span>} />
        <Kpi label="返工" value={loading ? '—' : qty(summary.rework, 0)} icon="rotate-ccw" foot={<span>已判定返工处理</span>} />
        <Kpi label="报废" value={loading ? '—' : qty(summary.scrap, 0)} icon="x-circle" foot={<span>已判定报废处理</span>} />
        <Kpi label="让步接收" value={loading ? '—' : qty(summary.concession, 0)} icon="check-circle" foot={<span>客户或工程让步放行</span>} />
        <Kpi label="不良数量" value={loading ? '—' : qty(summary.defectQty)} icon="shield" tone="accent" foot={<span>期间内质量事件数量合计</span>} />
      </div>

      <div className="erp-split-2" style={{ marginBottom: 12 }}>
        <Section title="不良 Pareto" icon="chart-bar" extra={<span className="erp-muted">按不良类型统计</span>}>
          {loading ? <div className="erp-loading"><span className="erp-spinner" />正在汇总…</div> : paretoRows.length ? (
            <BarChart height={220} data={paretoRows} color="var(--danger)" formatter={(value) => qty(value, 0) + ' 件'} />
          ) : (
            <EmptyState icon="chart-bar" title="本期没有不良记录" description="报工填写不良数量后，会按不良类型汇总到这里。" />
          )}
        </Section>
        <Section title="不良趋势" icon="chart-line" extra={<span className="erp-muted">按日期</span>}>
          {loading ? <div className="erp-loading"><span className="erp-spinner" />正在汇总…</div> : trend.length ? (
            <LineChart
              height={220}
              data={trend.map((item) => ({ label: String(item.date || '').slice(5), value: Number(item.count || 0) }))}
              series={[{ key: 'value', label: '不良事件数', color: 'var(--danger)' }]}
              formatter={(value) => qty(value, 0) + ' 件'}
            />
          ) : (
            <EmptyState icon="chart-line" title="本期没有不良趋势" description="有不良报工后，这里按日期展示事件数量。" />
          )}
        </Section>
      </div>

      <div className="erp-row is-between" style={{ marginBottom: 10 }}>
        <div><Tabs items={tabs} value={dispositionTab} onChange={(value) => { setDispositionTab(value); setPage(1) }} /></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 10 }}>
          <span className="erp-small erp-muted">期间</span>
          <div style={{ width: 156 }}>
            <Select size="sm" value={period} onChange={(event) => { setPeriod(event.target.value); setPage(1) }} options={periods} placeholder="选择期间" />
          </div>
        </div>
      </div>

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={query.loading}
          batchActions={batchActions}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle={dispositionTab ? '该处置状态下没有质量事件' : '本期没有质量事件'}
          emptyDescription="报工填写不良数量后会自动生成待处置质量事件；切换处置状态或期间查看。"
        />
      )}

      <Modal
        open={Boolean(handleTarget)}
        title="质量事件处置"
        size="sm"
        onClose={closeHandle}
        footer={(
          <>
            <Button variant="ghost" onClick={closeHandle} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={submitHandle} busy={busy}>确认处置</Button>
          </>
        )}
      >
        {handleTarget ? (
          <>
            {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
            <FormGrid columns={1}>
              <Field label="不良类型 / 数量">
                <div style={{ fontSize: 14, color: 'var(--ink-2)' }}>
                  {(handleTarget.defect_type || '未分类') + ' · ' + qty(handleTarget.qty) + ' 件'}
                  {handleTarget.reason ? <div className="erp-small erp-muted" style={{ marginTop: 4 }}>原因：{handleTarget.reason}</div> : null}
                </div>
              </Field>
              <Field label="处置方式" required>
                <Select value={handleDisposition} onChange={(event) => setHandleDisposition(event.target.value)} options={DISPOSITION_OPTIONS} />
              </Field>
              <Field label="处理人">
                <Input value={handleHandler} onChange={(event) => setHandleHandler(event.target.value)} placeholder="默认当前操作员" />
              </Field>
              <Field label="处置说明">
                <Textarea value={handleRemark} onChange={(event) => setHandleRemark(event.target.value)} placeholder="如：返工后复检合格；报废需填写责任判定" rows={3} />
              </Field>
            </FormGrid>
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              处置后事件状态置为已关闭并记录处理时间；报废与返工不会自动调整报工数量与库存。
            </div>
          </>
        ) : null}
      </Modal>

      <Drawer
        open={Boolean(focusEvent)}
        title={focusEvent ? '质量事件 ' + (focusEvent.report_number || '#' + focusEvent.id) : '质量事件详情'}
        subtitle="报工不良质量事件（只读，来自上下查 / 追溯）"
        onClose={() => setFocusEvent(null)}
        footer={<Button variant="ghost" onClick={() => setFocusEvent(null)}>关闭</Button>}
      >
        {focusEvent ? (
          <>
            <DescriptionList items={[
              { label: '不良类型', value: focusEvent.defect_type || '未分类' },
              { label: '不良数量', value: qty(focusEvent.qty) },
              { label: '工单号', value: focusEvent.work_order_number || '—' },
              { label: '工序', value: focusEvent.operation_name || '—' },
              { label: '物料', value: [focusEvent.material_code, focusEvent.material_name].filter(Boolean).join(' ') || '—' },
              { label: '报工单', value: focusEvent.report_number || '—' },
              { label: '报工日期', value: focusEvent.report_date ? date(focusEvent.report_date) : (focusEvent.created_at ? dateTime(focusEvent.created_at) : '—') },
              { label: '处置方式', value: <Badge tone={dispositionTone(focusEvent.disposition)}>{focusEvent.disposition_label || dispositionLabel(focusEvent.disposition)}</Badge> },
              { label: '状态', value: <StatusBadge status={focusEvent.status} /> },
              { label: '处理人', value: focusEvent.handler || '—' },
              { label: '处理时间', value: focusEvent.handled_at ? dateTime(focusEvent.handled_at) : '—' },
              { label: '不良原因', value: focusEvent.reason || '—', span: 2 },
              { label: '处置说明', value: focusEvent.remark || '—', span: 2 },
            ]} />
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
