/**
 * 预算编制：按年度、期间、部门与费用科目维护预算，并查看执行进度。
 *
 * 列表数据来自 /budget/budgets 的实时归集（执行额由已过账凭证按科目与部门计算），
 * 新增与修改走 upsert，年 + 期间 + 部门 + 科目 唯一；已结账期间只读。
 * 行编辑/删除与新增/保存按行期间结账状态与写权限直接隐藏，无权限时只保留查看与导出。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, LoadingBlock,
  PageHeader, Pagination, Progress, RowActions, Select, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, pctRaw } from '../../format.js'
import {
  ClosedPeriodNotice, isPeriodClosed, monthOptionsOf, yearOptionsOf,
} from '../reports/report-common.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const CONTROL_OPTIONS = [
  { value: 'warn', label: '提示超支' },
  { value: 'stop', label: '控制超支' },
  { value: 'none', label: '不管控' },
]

function controlLabel(value) {
  const found = CONTROL_OPTIONS.find((item) => item.value === value)
  return found ? found.label : (value || '—')
}

function rateTone(rate) {
  const value = Number(rate) || 0
  if (value > 100.004) return 'danger'
  if (value > 90) return 'warn'
  return 'success'
}

function rateBadge(row) {
  const rate = Number(row.rate) || 0
  if (row.over || rate > 100.004) return <Badge tone="danger">超预算</Badge>
  if (rate > 90) return <Badge tone="amber">接近上限</Badge>
  return <Badge tone="neutral">正常</Badge>
}

export default function BudgetsPage() {
  const { bootstrap, currentPeriod, toast, confirm } = useErp()
  const { allow, canPermission } = useActionGate({
    permission: ACTION_PERMISSIONS.business,
    closedOf: (row) => isPeriodClosed(bootstrap, row && row.period),
  })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const company = (bootstrap && bootstrap.company) || {}
  const [year, setYear] = useState(() => Number(String(currentPeriod || '').slice(0, 4)) || new Date().getFullYear())
  const [period, setPeriod] = useState(currentPeriod || '')
  const [departmentId, setDepartmentId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ period: '', department_id: '', account_code: '', amount: '', control: 'warn', remark: '' })
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [batchBusy, setBatchBusy] = useState(false)

  const years = useMemo(() => yearOptionsOf(bootstrap, year), [bootstrap, year])
  const months = useMemo(() => monthOptionsOf(bootstrap, year), [bootstrap, year])
  const effectivePeriod = period === '' || months.some((item) => item.value === period)
    ? period
    : (months.length ? months[months.length - 1].value : '')
  const effectiveYear = Number(String(effectivePeriod || year).slice(0, 4)) || year

  const annualQuery = useQuery('/budget/budgets', { year: effectiveYear })
  const listQuery = useQuery('/budget/budgets', {
    year: effectiveYear,
    period: effectivePeriod,
    departmentId,
  })
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 1000 })
  const accountsQuery = useQuery('/basedata/accounts', { pageSize: 1000, status: 'active' })

  const departments = (departmentsQuery.data && Array.isArray(departmentsQuery.data.rows)) ? departmentsQuery.data.rows : []
  const accountRows = (accountsQuery.data && Array.isArray(accountsQuery.data.rows)) ? accountsQuery.data.rows : []
  const accountOptions = useMemo(
    () => accountRows
      .filter((row) => row.category === '费用' || row.category === '成本')
      .map((row) => ({ value: row.code, label: row.code + ' ' + row.name })),
    [accountRows],
  )
  const departmentOptions = useMemo(
    () => departments.map((row) => ({ value: String(row.id), label: row.name })),
    [departments],
  )

  useEffect(() => { setPage(1) }, [effectiveYear, effectivePeriod, departmentId])

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const summary = (listQuery.data && listQuery.data.summary) || {}
  const annualSummary = (annualQuery.data && annualQuery.data.summary) || {}
  const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize)
  const addClosed = isPeriodClosed(bootstrap, effectivePeriod)
  const canAdd = canWrite && !addClosed
  const canEditRow = (row) => allow({}, row)

  const openCreate = () => {
    setEditing(null)
    setForm({
      period: effectivePeriod || currentPeriod || '',
      department_id: '',
      account_code: '',
      amount: '',
      control: 'warn',
      remark: '',
    })
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      period: row.period,
      department_id: row.department_id === null || row.department_id === undefined ? '' : String(row.department_id),
      account_code: row.account_code,
      amount: row.amount,
      control: row.control || 'warn',
      remark: row.remark || '',
    })
    setFormError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setEditing(null)
    setFormError('')
  }

  const save = async () => {
    const targetPeriod = String(form.period || '')
    if (!targetPeriod) { setFormError('请选择预算期间。'); return }
    if (!form.account_code) { setFormError('请选择预算科目。'); return }
    const amount = Number(form.amount)
    if (!Number.isFinite(amount) || amount < 0) { setFormError('预算金额必须是不小于 0 的数字。'); return }
    if (isPeriodClosed(bootstrap, targetPeriod)) { setFormError(targetPeriod + ' 期间已结账，不能保存预算。'); return }
    setBusy(true)
    setFormError('')
    try {
      await api.post('/budget/budgets', {
        year: Number(targetPeriod.slice(0, 4)),
        period: targetPeriod,
        department_id: form.department_id === '' ? null : Number(form.department_id),
        account_code: form.account_code,
        amount,
        control: form.control,
        remark: form.remark,
      })
      toast(editing ? '预算已更新' : '预算已新增', 'success')
      setDrawerOpen(false)
      setEditing(null)
      listQuery.reload()
      annualQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除预算',
      description: '确定删除 ' + row.period + ' ' + (row.department_name || '全公司') + ' ' +
        (row.account_name || row.account_code) + ' 的预算记录吗？删除后不可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/budget/budgets/' + row.id)
      toast('预算记录已删除', 'success')
      listQuery.reload()
      annualQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量删除预算逐条调用现有删除接口；已结账期间的记录不进入批量动作。
  const removeBatch = async (rowsToRun) => {
    if (!rowsToRun.length) return
    const ok = await confirm({
      title: '批量删除预算',
      description: '将删除选中的 ' + rowsToRun.length + ' 条预算记录，删除后不可恢复。',
      confirmText: '批量删除',
      danger: true,
    })
    if (!ok) return
    setBatchBusy(true)
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.del('/budget/budgets/' + row.id)
        success += 1
      } catch (error) {
        failures.push(row.period + ' ' + (row.department_name || '全公司') + '：' + (error.message || '删除失败'))
      }
    }
    setBatchBusy(false)
    toast(success ? '已删除 ' + success + ' 条预算' : '批量删除失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    annualQuery.reload()
  }

  const batchActions = (selectedRows, helpers) => {
    if (!canWrite) return []
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const deletable = list.filter((row) => canEditRow(row))
    if (!deletable.length) return []
    return [{
      key: 'delete',
      label: '批量删除 (' + deletable.length + ')',
      danger: true,
      disabled: batchBusy,
      onClick: async () => { await removeBatch(deletable); helpers.clear() },
    }]
  }

  const columns = [
    {
      key: 'period', title: '期间', width: 92,
      render: (row) => (
        <span className="erp-row" style={{ gap: 4, flexWrap: 'nowrap' }}>
          {row.period}
          {isPeriodClosed(bootstrap, row.period) ? <Icon name="lock" size={11} className="erp-dim" /> : null}
        </span>
      ),
    },
    { key: 'department_name', title: '部门', width: 96, render: (row) => row.department_name || '全公司' },
    { key: 'account_code', title: '科目编码', width: 104 },
    { key: 'account_name', title: '科目名称', width: 150, render: (row) => row.account_name || '—' },
    { key: 'amount', title: '预算金额', align: 'right', width: 118, render: (row) => money(row.amount) },
    { key: 'actual', title: '已执行', align: 'right', width: 118, render: (row) => money(row.actual) },
    {
      key: 'rate', title: '执行率', align: 'right', width: 116,
      render: (row) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
          <span style={{ width: 42, display: 'inline-block' }}><Progress value={Math.min(100, Number(row.rate) || 0)} tone={rateTone(row.rate)} /></span>
          <span className="erp-num">{pctRaw(row.rate, 1)}</span>
        </span>
      ),
    },
    {
      key: 'remaining', title: '剩余额度', align: 'right', width: 118,
      render: (row) => (
        <span className="erp-num" style={{ color: Number(row.remaining) < 0 ? 'var(--danger)' : undefined }}>{money(row.remaining)}</span>
      ),
    },
    { key: 'control', title: '控制方式', width: 88, render: (row) => <Badge tone={row.control === 'stop' ? 'amber' : 'neutral'}>{controlLabel(row.control)}</Badge> },
    { key: 'warn', title: '预警', width: 90, render: (row) => rateBadge(row) },
    {
      key: 'actions', title: '操作', align: 'center', width: 80,
      render: (row) => {
        if (!canEditRow(row)) return <RowActions items={[]} />
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={[
              { key: 'edit', icon: 'edit', label: '编辑', onClick: () => openEdit(row) },
              { key: 'delete', icon: 'trash', label: '删除', danger: true, onClick: () => remove(row) },
            ]} />
          </div>
        )
      },
    },
  ]

  const header = (
    <PageHeader
      title="预算编制"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + effectiveYear + ' 年度预算 · 执行额按已过账凭证实时归集'}
      actions={(
        <>
          <Button icon="refresh" onClick={() => { annualQuery.reload(); listQuery.reload() }}>刷新</Button>
          {canAdd ? <Button icon="plus" variant="primary" onClick={openCreate}>新增预算</Button> : null}
        </>
      )}
    />
  )

  if (listQuery.error) {
    return <div>{header}<ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /></div>
  }
  if (listQuery.loading && !listQuery.data) {
    return <div>{header}<LoadingBlock label="正在读取预算数据…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">年度预算总额</div>
          <div className="erp-kpi-value">{annualQuery.data ? money(annualSummary.amount) : '—'}</div>
          <div className="erp-kpi-foot">
            <span>{annualSummary.count || 0} 条预算 · {months.length} 个期间</span>
            <span className="erp-kpi-icon"><Icon name="target" size={18} /></span>
          </div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">年度已执行</div>
          <div className="erp-kpi-value">{annualQuery.data ? money(annualSummary.actual) : '—'}</div>
          <div className="erp-kpi-foot">
            <span>{pctRaw(annualSummary.rate, 1)}</span>
            <span style={{ flex: 1, maxWidth: 110 }}><Progress value={Math.min(100, Number(annualSummary.rate) || 0)} tone={rateTone(annualSummary.rate)} /></span>
          </div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">年度剩余额度</div>
          <div className="erp-kpi-value">{annualQuery.data ? money(annualSummary.remaining) : '—'}</div>
          <div className="erp-kpi-foot"><span>按预算总额减已执行额计算</span></div>
        </div>
        <div className={'erp-kpi' + (Number(annualSummary.over) > 0 ? ' is-warn' : '')}>
          <div className="erp-kpi-label">超预算科目</div>
          <div className="erp-kpi-value">{annualQuery.data ? (annualSummary.over || 0) : '—'}</div>
          <div className="erp-kpi-foot"><span>{Number(annualSummary.over) > 0 ? '请到预算执行页面查看明细' : '当前全部科目在预算额度内'}</span></div>
        </div>
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">年度</span>
            <Select value={String(effectiveYear)} onChange={(event) => setYear(Number(event.target.value))}
              options={years.map((item) => ({ value: String(item), label: item + ' 年' }))} size="sm" />
            <span className="erp-toolbar-label">期间</span>
            <Select value={effectivePeriod} onChange={(event) => setPeriod(event.target.value)}
              options={[{ value: '', label: '全年' }].concat(months)} size="sm" />
            <span className="erp-toolbar-label">部门</span>
            <Select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}
              options={departmentOptions} placeholder="全部部门" size="sm" />
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {rows.length} 条 · 筛选合计 {money(summary.amount)}</span>}
      />

      <ClosedPeriodNotice period={effectivePeriod} closed={addClosed} />
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，新增、编辑与删除预算操作已隐藏。</span>
        </div>
      ) : null}

      <DataTable
        dense
        columns={columns}
        rows={pagedRows}
        rowKey="id"
        loading={listQuery.loading}
        onRowClick={(row) => { if (canEditRow(row)) openEdit(row) }}
        batchActions={batchActions}
        summary={[
          { label: '筛选预算合计', value: money(summary.amount) },
          { label: '已执行', value: money(summary.actual) },
          { label: '剩余', value: money(summary.remaining) },
          { label: '超预算', value: (summary.over || 0) + ' 条' },
        ]}
        footer={<Pagination page={page} pageSize={pageSize} total={rows.length} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />}
        emptyTitle="还没有预算记录"
        emptyDescription="按期间与费用科目录入预算后，系统会用已过账凭证自动归集执行数。"
        emptyAction={canAdd ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增预算</Button> : undefined}
      />

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑预算' : '新增预算'}
        subtitle={editing ? '期间、部门与科目为唯一键，编辑时不可修改' : '同一期间、部门与科目重复保存会覆盖原预算'}
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            {canWrite && !isPeriodClosed(bootstrap, form.period) ? (
              <Button variant="primary" onClick={save} busy={busy}>保存预算</Button>
            ) : null}
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <ClosedPeriodNotice period={form.period} closed={isPeriodClosed(bootstrap, form.period)} />
        <FormGrid columns={2}>
          <Field label="年度"><Input value={String(effectiveYear)} disabled /></Field>
          <Field label="期间" required hint={editing ? '唯一键，不可修改' : '只能选择已开放的会计期间'}>
            <Select
              value={form.period}
              disabled={Boolean(editing)}
              onChange={(event) => setForm({ ...form, period: event.target.value })}
              options={months}
              placeholder="请选择期间"
            />
          </Field>
          <Field label="部门" hint={editing ? '唯一键，不可修改' : '留空表示全公司口径'}>
            <Select
              value={form.department_id}
              disabled={Boolean(editing)}
              onChange={(event) => setForm({ ...form, department_id: event.target.value })}
              options={departmentOptions}
              placeholder="全公司"
            />
          </Field>
          <Field label="预算科目" required hint={editing ? '唯一键，不可修改' : '费用与成本类科目'}>
            <Select
              value={form.account_code}
              disabled={Boolean(editing)}
              onChange={(event) => setForm({ ...form, account_code: event.target.value })}
              options={accountOptions}
              placeholder={accountsQuery.loading ? '正在加载科目…' : '请选择科目'}
            />
          </Field>
          <Field label="预算金额" required hint="金额保留两位小数">
            <Input type="number" min="0" step="0.01" inputMode="decimal" value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" />
          </Field>
          <Field label="控制方式" hint="提示会在超支时提醒，控制会阻止超支单据">
            <Select value={form.control} onChange={(event) => setForm({ ...form, control: event.target.value })} options={CONTROL_OPTIONS} />
          </Field>
          <Field label="备注" span={2}>
            <Textarea rows={2} value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="预算说明，可选" />
          </Field>
        </FormGrid>
        {accountsQuery.error ? <div className="erp-warning-box is-danger" style={{ marginTop: 12 }}><Icon name="alert-circle" size={14} />预算科目加载失败：{accountsQuery.error.message || '未知错误'}</div> : null}
      </Drawer>
    </div>
  )
}
