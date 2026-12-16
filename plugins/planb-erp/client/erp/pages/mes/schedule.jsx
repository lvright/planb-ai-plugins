/**
 * 排产计划：按日期区间与工作中心查看 ERP 工单工序的周计划。
 *
 * 计划来源为未关闭工单的 work_order_operations（计划开始/结束落在区间内），
 * 按工作中心分组，用负荷条展示标准工时 / 日产能，帮助班组长判断本周产能。
 */
import { useEffect, useMemo, useState } from 'react'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, DataTable, EmptyState, ErrorBlock, Input, Kpi, LoadingBlock, PageHeader, Progress,
  Section, Select, Toolbar,
} from '../../ui.jsx'
import { date, periodLabel, qty } from '../../format.js'
import { addDays, pad2, todayText } from '../supply/kit.jsx'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** 当前自然周（周一至周日），作为排产页的默认区间。 */
function weekRangeOf(anchor) {
  const probe = new Date(String(anchor || todayText()) + 'T00:00:00')
  if (Number.isNaN(probe.getTime())) return { from: anchor || '', to: anchor || '' }
  const day = probe.getDay()
  const offset = (day + 6) % 7
  const monday = new Date(probe.getTime() - offset * 24 * 60 * 60 * 1000)
  const text = monday.getFullYear() + '-' + pad2(monday.getMonth() + 1) + '-' + pad2(monday.getDate())
  return { from: text, to: addDays(text, 6) }
}

function daysBetween(from, to) {
  const list = []
  if (!from || !to) return list
  let cursor = from
  let guard = 0
  while (cursor && cursor <= to && guard < 62) {
    const probe = new Date(cursor + 'T00:00:00')
    if (Number.isNaN(probe.getTime())) break
    list.push({ date: cursor, weekday: WEEKDAYS[probe.getDay()], label: cursor.slice(5) })
    cursor = addDays(cursor, 1)
    guard += 1
  }
  return list
}

function operationStatusTone(status) {
  if (status === 'done') return 'success'
  if (status === 'doing') return 'amber'
  return 'neutral'
}

export default function MesSchedulePage() {
  const { currentPeriod, navigate } = useErp()
  const initialWeek = weekRangeOf(todayText())
  const [from, setFrom] = useState(initialWeek.from)
  const [to, setTo] = useState(initialWeek.to)
  const [workCenterId, setWorkCenterId] = useState('')

  const query = useQuery('/mes/schedule', { from, to, workCenterId })
  const centers = (query.data && Array.isArray(query.data.centers)) ? query.data.centers : []
  const days = useMemo(() => daysBetween(query.data ? query.data.from || from : from, query.data ? query.data.to || to : to), [query.data, from, to])
  const loading = query.loading && !query.data

  // 宿主的 capacity 已按区间工作日折算为阶段产能（日产能 × 工作日），这里直接使用。
  const totalOrders = centers.reduce((sum, center) => sum + Number(center.taskCount || 0), 0)
  const totalOperations = centers.reduce((sum, center) => sum + Number(center.operationCount || (Array.isArray(center.operations) ? center.operations.length : 0)), 0)
  const totalHours = centers.reduce((sum, center) => sum + Number(center.loadHours || 0), 0)
  const totalCapacity = centers.reduce((sum, center) => sum + Number(center.capacity || 0), 0)
  const utilization = totalCapacity > 0 ? totalHours / totalCapacity * 100 : 0

  // 工作中心筛选后接口只返回选中的中心，这里记住未筛选时的完整列表，避免下拉选项收窄后无法切换。
  const [knownCenters, setKnownCenters] = useState([])
  useEffect(() => {
    const list = (query.data && Array.isArray(query.data.centers)) ? query.data.centers : []
    if (workCenterId || !list.length) return
    setKnownCenters(list.map((center) => ({ value: String(center.id), label: center.name })))
  }, [query.data, workCenterId])
  const centerOptions = knownCenters.length
    ? knownCenters
    : centers.map((center) => ({ value: String(center.id), label: center.name }))

  const moveWeek = (weeks) => {
    const nextFrom = addDays(from, weeks * 7)
    setFrom(nextFrom)
    setTo(addDays(nextFrom, 6))
  }

  const resetWeek = () => {
    const week = weekRangeOf(todayText())
    setFrom(week.from)
    setTo(week.to)
  }

  const changeFrom = (value) => {
    setFrom(value)
    if (value && to && to < value) setTo(addDays(value, 6))
  }

  const hoursOfDay = (operations, day) => operations.filter((op) => String(op.plan_start || '').slice(0, 10) === day)

  const operationColumns = [
    { key: 'number', title: '工单号', width: 132, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'material_name', title: '产品', width: 168, render: (row) => row.material_name || '—' },
    { key: 'operation', title: '工序', width: 138, render: (row) => qty(row.seq, 0) + ' · ' + (row.name || '—') },
    { key: 'qty', title: '计划数量', width: 82, align: 'right', render: (row) => qty(row.qty) },
    { key: 'plan_start', title: '计划开始', width: 96, render: (row) => date(row.plan_start) },
    { key: 'plan_end', title: '计划结束', width: 96, render: (row) => date(row.plan_end) },
    { key: 'plan_hours', title: '标准工时', width: 88, align: 'right', render: (row) => qty(row.plan_hours) },
    { key: 'status', title: '状态', width: 80, render: (row) => <Badge tone={operationStatusTone(row.status)}>{row.status_label || (row.status === 'done' ? '已完成' : row.status === 'doing' ? '进行中' : '待开工')}</Badge> },
  ]

  return (
    <div>
      <PageHeader
        title="排产计划"
        subtitle={periodLabel(currentPeriod) + ' · 按工作中心查看工单工序的周计划与负荷'}
        actions={(
          <>
            <Button icon="factory" onClick={() => navigate('mes-orders')}>工单中心</Button>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      <Toolbar
        left={(
          <>
            <Button size="sm" icon="chevron-left" onClick={() => moveWeek(-1)}>上一周</Button>
            <Button size="sm" onClick={resetWeek}>本周</Button>
            <Button size="sm" icon="chevron-right" onClick={() => moveWeek(1)}>下一周</Button>
            <span className="erp-toolbar-label">区间</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFrom(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => setTo(event.target.value)} ariaLabel="结束日期" /></div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">工作中心</span>
            <div style={{ width: 150 }}>
              <Select size="sm" value={workCenterId} onChange={(event) => setWorkCenterId(event.target.value)} options={centerOptions} placeholder="全部工作中心" />
            </div>
          </>
        )}
      />

      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi label="计划工序" value={loading ? '—' : qty(totalOperations, 0)} icon="calendar" foot={<span>区间内 {qty(totalOrders, 0)} 张未关闭工单</span>} />
        <Kpi label="标准工时合计" value={loading ? '—' : qty(totalHours) + ' h'} icon="clock" foot={<span>按工艺路线标准工时估算</span>} />
        <Kpi label="工作中心" value={loading ? '—' : qty(centers.length, 0)} icon="factory" foot={<span>参与排产的工作中心</span>} />
        <Kpi
          label="产能负荷"
          value={loading ? '—' : utilization.toFixed(0) + '%'}
          icon="activity"
          tone={utilization > 100 ? 'warn' : undefined}
          foot={<span>{qty(totalHours)} h / 区间产能 {qty(totalCapacity)} h（按工作日折算）</span>}
        />
      </div>

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : loading ? <LoadingBlock rows={6} /> : centers.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="所选区间没有排产任务"
          description="工单的计划开始与结束日期落在区间内才会出现在排产表；调整日期区间，或到工单中心维护计划日期。"
          action={<Button size="sm" variant="primary" icon="factory" onClick={() => navigate('mes-orders')}>去工单中心</Button>}
        />
      ) : (
        <div className="erp-stack">
          {centers.map((center) => {
            const loadHours = Number(center.loadHours || 0)
            const capacity = Number(center.capacity || 0)
            const operations = Array.isArray(center.operations) ? center.operations : []
            const operationCount = Number(center.operationCount || operations.length)
            const loadRate = capacity > 0 ? loadHours / capacity * 100 : 0
            return (
              <Section
                key={center.id || center.name}
                title={center.name}
                icon="factory"
                extra={(
                  <span className="erp-small erp-muted">
                    {qty(center.taskCount, 0)} 张工单 · {qty(operationCount, 0)} 道工序 · 负荷 {qty(loadHours)} h / 区间产能 {qty(capacity)} h
                  </span>
                )}
              >
                <div className="erp-row is-between" style={{ marginBottom: 10 }}>
                  <div className="erp-small erp-muted">负荷率</div>
                  <div className="erp-small erp-num">
                    <span style={{ color: loadRate > 100 ? 'var(--danger)' : 'var(--ink-2)' }}>{loadRate.toFixed(0)}%</span>
                  </div>
                </div>
                <Progress value={Math.min(100, Math.max(0, loadRate))} tone={loadRate > 100 ? 'danger' : loadRate > 80 ? 'warn' : undefined} />
                {days.length <= 7 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + Math.max(1, days.length) + ', minmax(0, 1fr))', gap: 6, margin: '10px 0 4px' }}>
                    {days.map((day) => {
                      const dayOps = hoursOfDay(operations, day.date)
                      const dayHours = dayOps.reduce((sum, op) => sum + Number(op.plan_hours || 0), 0)
                      const isToday = day.date === todayText()
                      return (
                        <div
                          key={day.date}
                          title={day.date + ' · ' + dayOps.length + ' 道工序 · ' + qty(dayHours) + ' 小时'}
                          style={{
                            border: '1px solid ' + (isToday ? 'var(--accent)' : 'var(--line)'),
                            borderRadius: 7, padding: '5px 6px', textAlign: 'center',
                            background: isToday ? 'var(--accent-soft)' : 'var(--surface-muted)',
                          }}
                        >
                          <div className="erp-small" style={{ color: isToday ? 'var(--accent-strong)' : 'var(--ink-3)' }}>{day.weekday}</div>
                          <div className="erp-small erp-dim" style={{ fontSize: 12 }}>{day.label}</div>
                          <div className="erp-num" style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{dayOps.length}</div>
                          <div className="erp-small erp-dim" style={{ fontSize: 12 }}>{qty(dayHours)} h</div>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
                <DataTable
                  dense
                  rows={operations}
                  rowKey={(row) => row.work_order_id + '-' + row.seq + '-' + (row.name || '')}
                  columns={operationColumns}
                  loading={false}
                  maxHeight={320}
                  emptyTitle="该工作中心在区间内没有计划任务"
                  emptyDescription="工单工序的计划开始日期落在区间内才会显示；调整区间或到工单中心维护计划日期。"
                />
              </Section>
            )
          })}
        </div>
      )}

      <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
        负荷按未完工工序的标准工时估算，与有限产能排产不同；报工后的实际工时只回写工序，不自动重排计划。
      </div>
    </div>
  )
}
