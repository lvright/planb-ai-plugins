/**
 * 固定资产卡片：卡片列表、类别/状态/部门筛选、KPI、新增编辑、详情与处置。
 *
 * 原值、累计折旧与净值一律取宿主 /assets/assets 的实时计算值；新增卡片默认
 * 同步生成购入凭证，处置由 /assets/assets/:id/dispose 生成清理凭证。新增、编辑与处置
 * 按权限、当前期间结账与卡片状态直接隐藏；已处置卡片只保留查看。查看已
 * 结账期间时禁用所有写操作，避免宿主期间校验报错。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, Checkbox, DataTable, DescriptionList, Drawer, ErrorBlock, Field,
  FormGrid, Input, Kpi, LoadingBlock, Modal, PageHeader, Pagination, RowActions,
  SearchInput, Section, Select, StatusBadge, Textarea, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions, listModelOf } from '../../finance-report.jsx'
import { date, money, periodLabel, today } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const STATUS_OPTIONS = [
  { value: 'in_use', label: '使用中' },
  { value: 'idle', label: '闲置' },
  { value: 'disposed', label: '已处置' },
]

const METHOD_OPTIONS = [{ value: 'straight', label: '直线法' }]

const CHANGE_LABELS = { purchase: '购入', dispose: '处置', adjust: '调整', transfer: '调拨' }

function periodOfRow(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  return String(row.year) + '-' + String(row.month).padStart(2, '0')
}

function periodOfDate(value) {
  return String(value || '').slice(0, 7)
}

/** 期间列表来自 bootstrap；bootstrap.periods 是 periods 原表行，这里统一补出 period 字段。 */
function usePeriodInfo() {
  const { bootstrap, currentPeriod } = useErp()
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const row = periods.find((item) => item.period === currentPeriod) || null
  return { periods, periodRow: row, closed: Boolean(row && row.status === 'closed'), currentPeriod }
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

function defaultStartDate(currentPeriod) {
  const now = today()
  return now.startsWith(currentPeriod) ? now : (currentPeriod ? currentPeriod + '-01' : now)
}

function emptyForm(currentPeriod) {
  return {
    name: '', category: '机器设备', department_id: '', location: '',
    start_date: defaultStartDate(currentPeriod), original_value: '', salvage_rate: '5',
    useful_life_months: '60', method: 'straight',
    account_code: '1601', dep_account_code: '1602', expense_account_code: '660203',
    remark: '', status: 'in_use', create_voucher: true, bank_account_id: '',
  }
}

function formOf(asset) {
  if (!asset) return null
  return {
    name: asset.name || '',
    category: asset.category || '机器设备',
    department_id: asset.department_id === undefined || asset.department_id === null ? '' : String(asset.department_id),
    location: asset.location || '',
    start_date: asset.start_date || '',
    original_value: asset.original_value === undefined ? '' : String(asset.original_value),
    salvage_rate: asset.salvage_rate === undefined ? '5' : String(asset.salvage_rate),
    useful_life_months: asset.useful_life_months === undefined ? '60' : String(asset.useful_life_months),
    method: asset.method || 'straight',
    account_code: asset.account_code || '1601',
    dep_account_code: asset.dep_account_code || '1602',
    expense_account_code: asset.expense_account_code || '660203',
    remark: asset.remark || '',
    status: asset.status === 'disposed' ? 'in_use' : (asset.status || 'in_use'),
    create_voucher: true,
    bank_account_id: '',
  }
}

export default function AssetsPage() {
  const { bootstrap, toast, confirm, currentPeriod } = useErp()
  const { periods, closed } = usePeriodInfo()
  const { allow, canPermission } = useActionGate({
    permission: ACTION_PERMISSIONS.business,
    closedOf: () => closed,
  })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const canCreate = canWrite && !closed
  const canEditRow = (row) => allow({ notStatuses: ['disposed'] }, row)
  const [keyword, setKeyword] = useState('')
  const query = useDebounced(keyword)
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/assets/assets', {
    q: query, category, status, departmentId, page, pageSize,
  })
  const summaryQuery = useQuery('/assets/summary')
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 500 })

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data && Number.isFinite(Number(listQuery.data.total)) ? Number(listQuery.data.total) : rows.length
  const filtered = listQuery.data && listQuery.data.summary ? listQuery.data.summary : null
  const summary = summaryQuery.data || null
  const categories = useMemo(() => {
    const byCategory = summary && Array.isArray(summary.byCategory) ? summary.byCategory : []
    return byCategory.map((item) => item.category).filter(Boolean)
  }, [summary])
  const departments = (departmentsQuery.data && Array.isArray(departmentsQuery.data.rows)) ? departmentsQuery.data.rows : []
  const departmentOptions = departments.map((row) => ({ value: row.id, label: row.name }))

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(() => emptyForm(currentPeriod))
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [detailId, setDetailId] = useState(null)
  const detailQuery = useQuery('/assets/assets/' + detailId, {}, { enabled: Boolean(detailId) })
  const detail = detailQuery.data && detailQuery.data.row ? detailQuery.data : null

  const [disposeTarget, setDisposeTarget] = useState(null)
  const [disposeForm, setDisposeForm] = useState({ date: '', amount: '', bank_account_id: '' })
  const [disposeError, setDisposeError] = useState('')
  const [disposing, setDisposing] = useState(false)
  const [batchDisposeOpen, setBatchDisposeOpen] = useState(false)
  const [batchDisposeRows, setBatchDisposeRows] = useState([])
  const [batchDisposeForm, setBatchDisposeForm] = useState({ date: '', amount: '', bank_account_id: '' })
  const [batchDisposeError, setBatchDisposeError] = useState('')
  const [batchDisposing, setBatchDisposing] = useState(false)
  const batchDisposeClearRef = useRef(null)

  const banksQuery = useQuery('/cash/accounts', { period: currentPeriod }, { enabled: formOpen || Boolean(disposeTarget) || batchDisposeOpen })
  const banks = (banksQuery.data && Array.isArray(banksQuery.data.rows)) ? banksQuery.data.rows : []
  const bankOptions = banks.map((row) => ({ value: row.id, label: row.name + '（' + row.bank_name + '）' }))

  useEffect(() => {
    setPage(1)
  }, [query, category, status, departmentId])

  const reloadAll = () => {
    listQuery.reload()
    summaryQuery.reload()
    if (detailId) detailQuery.reload()
  }

  const openCreate = () => {
    if (closed) {
      toast(periodLabel(currentPeriod) + ' 已结账，不能新增固定资产。', 'warning')
      return
    }
    setEditing(null)
    setForm(emptyForm(currentPeriod))
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    if (closed) {
      toast(periodLabel(currentPeriod) + ' 已结账，不能修改固定资产。', 'warning')
      return
    }
    setEditing(row)
    setForm(formOf(row))
    setFormError('')
    setFormOpen(true)
  }

  const openDetail = (row) => {
    setDetailId(row.id)
  }

  const openDispose = (row) => {
    if (closed) {
      toast(periodLabel(currentPeriod) + ' 已结账，不能处置固定资产。', 'warning')
      return
    }
    const defaultDate = today().startsWith(currentPeriod) ? today() : (currentPeriod ? currentPeriod + '-01' : today())
    setDisposeTarget(row)
    setDisposeForm({ date: defaultDate, amount: '', bank_account_id: '' })
    setDisposeError('')
  }

  const save = async () => {
    if (!String(form.name || '').trim()) {
      setFormError('请填写资产名称。')
      return
    }
    const originalValue = Number(form.original_value)
    if (!Number.isFinite(originalValue) || originalValue <= 0) {
      setFormError('资产原值必须大于 0。')
      return
    }
    if (!form.start_date) {
      setFormError('请选择启用日期。')
      return
    }
    const startPeriod = periodOfDate(form.start_date)
    const startRow = periods.find((item) => item.period === startPeriod)
    if (!editing && form.create_voucher && startRow && startRow.status === 'closed') {
      setFormError('启用日期所在期间 ' + startPeriod + ' 已结账，无法生成购入凭证；可改用进行中日期或关闭「同步生成购入凭证」。')
      return
    }
    const payload = {
      name: String(form.name).trim(),
      category: String(form.category || '').trim() || '机器设备',
      department_id: form.department_id ? Number(form.department_id) : null,
      location: form.location,
      start_date: form.start_date,
      original_value: originalValue,
      salvage_rate: Number(form.salvage_rate),
      useful_life_months: Number(form.useful_life_months),
      method: form.method || 'straight',
      account_code: form.account_code,
      dep_account_code: form.dep_account_code,
      expense_account_code: form.expense_account_code,
      remark: form.remark,
    }
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        payload.status = form.status
        await api.put('/assets/assets/' + editing.id, payload)
        toast('固定资产卡片已保存', 'success')
      } else {
        payload.create_voucher = Boolean(form.create_voucher)
        if (payload.create_voucher && form.bank_account_id) payload.bank_account_id = Number(form.bank_account_id)
        const result = await api.post('/assets/assets', payload)
        toast('已新增固定资产' + (result.row ? '：' + result.row.code : ''), 'success')
      }
      setFormOpen(false)
      setEditing(null)
      reloadAll()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const dispose = async () => {
    if (!disposeTarget) return
    const amount = Number(disposeForm.amount)
    if (!Number.isFinite(amount) || amount < 0) {
      setDisposeError('处置收入必须是大于等于 0 的数字。')
      return
    }
    if (!disposeForm.date) {
      setDisposeError('请选择处置日期。')
      return
    }
    const disposePeriod = periodOfDate(disposeForm.date)
    const row = periods.find((item) => item.period === disposePeriod)
    if (row && row.status === 'closed') {
      setDisposeError('处置日期所在期间 ' + disposePeriod + ' 已结账，不能处置。')
      return
    }
    const ok = await confirm({
      title: '处置固定资产',
      description: '将处置「' + disposeTarget.name + '（' + disposeTarget.code + '）」，处置收入 ' + money(amount) +
        '，账面净值 ' + money(disposeTarget.net_value) + '。确认后宿主生成固定资产清理凭证，且卡片不可再修改。',
      confirmText: '确认处置',
      danger: true,
    })
    if (!ok) return
    setDisposing(true)
    setDisposeError('')
    try {
      const payload = { date: disposeForm.date, amount }
      if (disposeForm.bank_account_id) payload.bank_account_id = Number(disposeForm.bank_account_id)
      const result = await api.post('/assets/assets/' + disposeTarget.id + '/dispose', payload)
      toast('已处置 ' + disposeTarget.code + (result.voucher ? '，凭证 ' + result.voucher.number : ''), 'success')
      setDisposeTarget(null)
      reloadAll()
    } catch (error) {
      setDisposeError(error.message || '处置失败')
    } finally {
      setDisposing(false)
    }
  }

  // 批量处置复用单卡处置接口：统一处置日期与每项处置收入，逐张生成固定资产清理凭证。
  const openBatchDispose = (targets) => {
    if (!targets.length) return
    const defaultDate = today().startsWith(currentPeriod) ? today() : (currentPeriod ? currentPeriod + '-01' : today())
    setBatchDisposeRows(targets)
    setBatchDisposeForm({ date: defaultDate, amount: '', bank_account_id: '' })
    setBatchDisposeError('')
    setBatchDisposeOpen(true)
  }

  const disposeBatch = async () => {
    const targets = batchDisposeRows.filter((row) => row.status !== 'disposed')
    if (!targets.length) { setBatchDisposeError('选中的卡片都已处置，无需重复操作。'); return }
    const amount = batchDisposeForm.amount === '' ? 0 : Number(batchDisposeForm.amount)
    if (!Number.isFinite(amount) || amount < 0) { setBatchDisposeError('处置收入必须是大于等于 0 的数字。'); return }
    if (!batchDisposeForm.date) { setBatchDisposeError('请选择处置日期。'); return }
    const disposePeriod = periodOfDate(batchDisposeForm.date)
    const periodRow = periods.find((item) => item.period === disposePeriod)
    if (periodRow && periodRow.status === 'closed') { setBatchDisposeError('处置日期所在期间 ' + disposePeriod + ' 已结账，不能处置。'); return }
    setBatchDisposing(true)
    setBatchDisposeError('')
    let success = 0
    const failures = []
    for (const row of targets) {
      try {
        const payload = { date: batchDisposeForm.date, amount }
        if (batchDisposeForm.bank_account_id) payload.bank_account_id = Number(batchDisposeForm.bank_account_id)
        await api.post('/assets/assets/' + row.id + '/dispose', payload)
        success += 1
      } catch (error) {
        failures.push(row.code + '：' + (error.message || '处置失败'))
      }
    }
    setBatchDisposing(false)
    toast(success ? '已处置 ' + success + ' 项固定资产' : '批量处置失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    if (success) {
      setBatchDisposeOpen(false)
      setBatchDisposeRows([])
      if (batchDisposeClearRef.current) {
        batchDisposeClearRef.current()
        batchDisposeClearRef.current = null
      }
      reloadAll()
    }
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const eligible = list.filter((row) => row.status !== 'disposed')
    if (!canCreate || !eligible.length) return []
    return [{
      key: 'dispose',
      label: '批量处置 (' + eligible.length + ')',
      danger: true,
      disabled: batchDisposing,
      onClick: async () => { batchDisposeClearRef.current = helpers.clear; openBatchDispose(eligible) },
    }]
  }

  const exportCsv = () => {
    const headers = ['资产编码', '资产名称', '类别', '使用部门', '存放地点', '启用日期', '原值', '累计折旧', '净值', '月折旧额', '状态']
    const data = rows.map((row) => [
      row.code, row.name, row.category, row.department_name || '', row.location || '', date(row.start_date),
      Number(row.original_value || 0).toFixed(2), Number(row.accumulated_dep || 0).toFixed(2),
      Number(row.net_value || 0).toFixed(2), Number(row.monthly_dep || 0).toFixed(2),
      row.status === 'disposed' ? '已处置' : row.status === 'idle' ? '闲置' : '使用中',
    ])
    downloadCsv('固定资产卡片-' + date(today()) + '.csv', headers, data)
  }

  const fetchReportModel = async () => {
    const data = await api.get('/assets/assets', { q: query, category, status, departmentId, page: 1, pageSize: 500 })
    const list = (data && Array.isArray(data.rows)) ? data.rows : []
    return listModelOf({
      title: '固定资产卡片', company: (bootstrap && bootstrap.company && bootstrap.company.name) || '', period: currentPeriod,
      filename: '固定资产卡片-' + date(today()),
      headers: [{ label: '资产编码' }, { label: '资产名称' }, { label: '类别' }, { label: '使用部门' }, { label: '存放地点' }, { label: '启用日期' },
        { label: '原值', numeric: true }, { label: '累计折旧', numeric: true }, { label: '净值', numeric: true }, { label: '月折旧额', numeric: true }, { label: '状态' }],
      rows: list.map((row) => [row.code, row.name, row.category, row.department_name || '', row.location || '', date(row.start_date),
        Number(row.original_value || 0), Number(row.accumulated_dep || 0), Number(row.net_value || 0), Number(row.monthly_dep || 0),
        row.status === 'disposed' ? '已处置' : row.status === 'idle' ? '闲置' : '使用中']),
    })
  }

  const columns = [
    { key: 'code', title: '资产编码', width: 106 },
    { key: 'name', title: '资产名称', width: 150, render: (row) => <span title={row.name}>{row.name}</span> },
    { key: 'category', title: '类别', width: 84 },
    { key: 'department_name', title: '使用部门', width: 92, render: (row) => row.department_name || <span className="erp-dim">—</span> },
    { key: 'location', title: '存放地点', width: 136, render: (row) => row.location ? <span title={row.location}>{row.location}</span> : <span className="erp-dim">—</span> },
    { key: 'start_date', title: '启用日期', width: 96, render: (row) => date(row.start_date) },
    { key: 'original_value', title: '原值', width: 116, align: 'right', render: (row) => money(row.original_value) },
    { key: 'accumulated_dep', title: '累计折旧', width: 116, align: 'right', render: (row) => money(row.accumulated_dep) },
    { key: 'net_value', title: '账面净值', width: 116, align: 'right', render: (row) => <b className="erp-num">{money(row.net_value)}</b> },
    { key: 'monthly_dep', title: '月折旧额', width: 104, align: 'right', render: (row) => money(row.monthly_dep) },
    { key: 'status', title: '状态', width: 78, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 112, align: 'center',
      render: (row) => {
        const items = [{ key: 'detail', icon: 'eye', label: '查看详情', onClick: () => openDetail(row) }]
        if (canEditRow(row)) {
          items.push(
            { key: 'edit', icon: 'edit', label: '编辑卡片', onClick: () => openEdit(row) },
            { key: 'dispose', icon: 'corner-up-right', label: '处置资产', onClick: () => openDispose(row) },
          )
        }
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={items} />
          </div>
        )
      },
    },
  ]

  const detailRow = detail ? detail.row : null
  const depreciations = detail && Array.isArray(detail.depreciations) ? detail.depreciations : []
  const changes = detail && Array.isArray(detail.changes) ? detail.changes : []

  return (
    <div>
      <PageHeader
        title="固定资产卡片"
        badge={closed ? <Badge tone="neutral">已结账只读</Badge> : null}
        subtitle="按卡片管理原值、累计折旧与净值；购入与处置自动生成凭证，月折旧由折旧计提页统一过账。"
        actions={(
          <>
            <FinanceReportActions title="固定资产卡片" period={currentPeriod} orientation="landscape" disabled={!rows.length} filename={'固定资产卡片-' + currentPeriod}  fetchModel={fetchReportModel} />
            <Button icon="refresh" onClick={reloadAll}>刷新</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate}>新增资产</Button> : null}
          </>
        )}
      />

      {closed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>{periodLabel(currentPeriod)} 已结账，新增、修改与处置按钮已隐藏；请切换到进行中期间后再操作。</span>
        </div>
      ) : null}
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，新增、编辑与处置操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}
      {summaryQuery.error ? (
        <div style={{ marginBottom: 12 }}>
          <ErrorBlock title="固定资产汇总加载失败" error={summaryQuery.error} onRetry={() => summaryQuery.reload()} />
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="原值合计" value={summary ? money(summary.original) : '—'} icon="building" foot="在册资产（不含已处置）"
          tone="accent" />
        <Kpi label="累计折旧" value={summary ? money(summary.accumulated) : '—'} icon="trending-down" foot="含历史已过账折旧" />
        <Kpi label="账面净值" value={summary ? money(summary.net) : '—'} icon="scale" foot="原值减累计折旧" />
        <Kpi label="在册资产" value={summary ? String(summary.count) + ' 项' : '—'} icon="layers"
          foot={summary ? '其中月折旧 ' + money(summary.monthlyDep) : ''} />
        <Kpi label="筛选结果" value={filtered ? String(filtered.count) + ' 项' : '—'} icon="filter"
          foot={filtered ? '原值 ' + money(filtered.original) : '按当前筛选条件统计'} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索编码、名称、地点" />
            <Select size="sm" value={category} onChange={(event) => setCategory(event.target.value)} placeholder="全部类别"
              options={categories.map((item) => ({ value: item, label: item }))} />
            <Select size="sm" value={status} onChange={(event) => setStatus(event.target.value)} placeholder="全部状态"
              options={STATUS_OPTIONS} />
            <Select size="sm" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} placeholder="全部部门"
              options={departmentOptions} />
            <Button size="sm" icon="refresh" onClick={reloadAll}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {total} 张卡片</span>}
      />

      <DataTable
        columns={columns}
        rows={rows}
        rowKey="id"
        dense
        loading={listQuery.loading}
        error={listQuery.error}
        onRowClick={(row) => openDetail(row)}
        batchActions={batchActions}
        summary={filtered ? [
          { label: '筛选原值', value: money(filtered.original) },
          { label: '累计折旧', value: money(filtered.accumulated) },
          { label: '净值', value: money(filtered.net) },
        ] : []}
        footer={total > 0 ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          />
        ) : null}
        emptyTitle="还没有固定资产卡片"
        emptyDescription="新增卡片后，系统按期自动计算月折旧，并在折旧计提页汇总生成凭证。"
        emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增资产</Button> : undefined}
      />

      <Drawer
        open={formOpen}
        title={editing ? '编辑固定资产' : '新增固定资产'}
        subtitle={editing ? '编码、累计折旧由系统维护；修改原值或用年限会重算月折旧。' : '保存后立即入账；勾选同步生成购入凭证时由宿主创建凭证。'}
        width="wide"
        onClose={() => { if (!saving) { setFormOpen(false); setEditing(null) } }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setFormOpen(false); setEditing(null) }} disabled={saving}>取消</Button>
            {canCreate ? <Button variant="primary" onClick={save} busy={saving}>{editing ? '保存修改' : '创建卡片'}</Button> : null}
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <FormGrid columns={2}>
          <Field label="资产名称" required>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="例如：数控折弯机" />
          </Field>
          <Field label="资产类别">
            <Input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="机器设备 / 电子设备 / 运输设备" />
          </Field>
          <Field label="使用部门">
            <Select value={form.department_id} onChange={(event) => setForm({ ...form, department_id: event.target.value })}
              options={departmentOptions} placeholder="未指定部门" />
          </Field>
          <Field label="存放地点">
            <Input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="例如：一号厂房钣金区" />
          </Field>
          <Field label="启用日期" required hint="计提折旧从启用日期的下一个会计期间开始。">
            <Input type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} />
          </Field>
          <Field label="折旧方法">
            <Select value={form.method} onChange={(event) => setForm({ ...form, method: event.target.value })} options={METHOD_OPTIONS} />
          </Field>
          <Field label="资产原值" required>
            <Input type="number" className="is-num" min="0" step="0.01" value={form.original_value}
              onChange={(event) => setForm({ ...form, original_value: event.target.value })} placeholder="0.00" />
          </Field>
          <Field label="残值率（%）" hint="0 到 100 之间，默认 5%。">
            <Input type="number" className="is-num" min="0" max="99.99" step="0.01" value={form.salvage_rate}
              onChange={(event) => setForm({ ...form, salvage_rate: event.target.value })} />
          </Field>
          <Field label="使用年限（月）" hint="默认 60 个月；月折旧额 = 原值 ×（1 - 残值率）÷ 使用月数。">
            <Input type="number" className="is-num" min="1" step="1" value={form.useful_life_months}
              onChange={(event) => setForm({ ...form, useful_life_months: event.target.value })} />
          </Field>
          {editing ? (
            <Field label="卡片状态" hint="已处置资产不能修改；处置请使用详情里的处置操作。">
              <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}
                options={[{ value: 'in_use', label: '使用中' }, { value: 'idle', label: '闲置' }]} />
            </Field>
          ) : null}
          <Field label="固定资产科目" hint="默认 1601 固定资产。">
            <Input value={form.account_code} onChange={(event) => setForm({ ...form, account_code: event.target.value })} />
          </Field>
          <Field label="累计折旧科目" hint="默认 1602 累计折旧。">
            <Input value={form.dep_account_code} onChange={(event) => setForm({ ...form, dep_account_code: event.target.value })} />
          </Field>
          <Field label="折旧费用科目" hint="默认 660203 折旧费。">
            <Input value={form.expense_account_code} onChange={(event) => setForm({ ...form, expense_account_code: event.target.value })} />
          </Field>
          <Field label="备注" span={2}>
            <Textarea rows={2} value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="选填，记录资产来源或使用说明" />
          </Field>
        </FormGrid>
        {!editing ? (
          <>
            <div className="erp-divider" />
            <div className="erp-form-grid">
              <Field label="购入凭证" hint="关闭后只建卡片，不生成购入凭证；适合期初导入存量资产。">
                <Checkbox checked={form.create_voucher} onChange={(value) => setForm({ ...form, create_voucher: value })}>
                  同步生成购入凭证（借固定资产、贷银行存款）
                </Checkbox>
              </Field>
              <Field label="付款银行账户" hint={banksQuery.error ? '银行账户读取失败，将使用默认 100201 科目。' : '选择付款账户后凭证贷方取该账户的会计科目。'}>
                <Select value={form.bank_account_id} onChange={(event) => setForm({ ...form, bank_account_id: event.target.value })}
                  options={bankOptions} placeholder={banks.length ? '使用默认 100201 工商银行' : '暂无银行账户'} disabled={!form.create_voucher} />
              </Field>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(detailId)}
        title={detailRow ? detailRow.name : '资产详情'}
        subtitle={detailRow ? detailRow.code + ' · ' + (detailRow.department_name || '未指定部门') : '正在读取卡片与前 12 期折旧记录'}
        width="wide"
        onClose={() => setDetailId(null)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(null)}>关闭</Button>
            {canEditRow(detailRow) ? (
              <>
                <Button icon="corner-up-right" variant="outline" onClick={() => openDispose(detailRow)}>处置</Button>
                <Button icon="edit" variant="primary" onClick={() => openEdit(detailRow)}>编辑卡片</Button>
              </>
            ) : null}
          </>
        ) : <Button variant="ghost" onClick={() => setDetailId(null)}>关闭</Button>}
      >
        {detailQuery.loading && !detail ? <LoadingBlock label="正在读取资产卡片…" rows={6} /> : null}
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : null}
        {detailRow ? (
          <>
            <div className="erp-detail-head" style={{ marginBottom: 12 }}>
              <div>
                <div className="erp-doc-title">{detailRow.name}</div>
                <div className="erp-doc-no">{detailRow.code} · {detailRow.category}</div>
              </div>
              <StatusBadge status={detailRow.status} />
            </div>
            <DescriptionList
              items={[
                { label: '使用部门', value: detailRow.department_name || '—' },
                { label: '存放地点', value: detailRow.location || '—' },
                { label: '启用日期', value: date(detailRow.start_date) },
                { label: '折旧方法', value: detailRow.method === 'straight' ? '直线法' : detailRow.method },
                { label: '资产原值', value: money(detailRow.original_value) },
                { label: '累计折旧', value: money(detailRow.accumulated_dep) },
                { label: '账面净值', value: money(detailRow.net_value) },
                { label: '月折旧额', value: money(detailRow.monthly_dep) },
                { label: '残值率', value: String(detailRow.salvage_rate) + '%' },
                { label: '使用年限', value: String(detailRow.useful_life_months) + ' 个月' },
                { label: '固定资产科目', value: detailRow.account_code },
                { label: '累计折旧科目', value: detailRow.dep_account_code },
                { label: '折旧费用科目', value: detailRow.expense_account_code },
                { label: '处置日期', value: detailRow.disposed_date ? date(detailRow.disposed_date) : '—' },
                { label: '处置收入', value: detailRow.disposed_date ? money(detailRow.disposed_amount) : '—' },
                { label: '备注', value: detailRow.remark || '—' },
              ]}
            />
            <div className="erp-divider" />
            <Section title="折旧记录" icon="trending-down" extra={<span className="erp-muted erp-small">最近 12 期</span>}>
              {depreciations.length ? (
                <DataTable
                  dense
                  rows={depreciations.slice(0, 12)}
                  rowKey="id"
                  columns={[
                    { key: 'period', title: '期间', width: 84, render: (row) => periodLabel(row.period) },
                    { key: 'amount', title: '本期折旧', align: 'right', render: (row) => money(row.amount) },
                    { key: 'accumulated_after', title: '计提后累计', align: 'right', render: (row) => money(row.accumulated_after) },
                    { key: 'net_after', title: '计提后净值', align: 'right', render: (row) => money(row.net_after) },
                    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
                  ]}
                  emptyTitle="暂无折旧记录"
                />
              ) : <div className="erp-small erp-muted">该资产尚未计提折旧，可在折旧计提页按期执行。</div>}
            </Section>
            <div style={{ height: 12 }} />
            <Section title="变动记录" icon="history">
              {changes.length ? (
                <DataTable
                  dense
                  rows={changes}
                  rowKey="id"
                  columns={[
                    { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
                    { key: 'type', title: '变动类型', width: 90, render: (row) => CHANGE_LABELS[row.type] || row.type },
                    { key: 'amount', title: '金额', align: 'right', render: (row) => money(row.amount) },
                    { key: 'remark', title: '说明', render: (row) => row.remark || '—' },
                  ]}
                  emptyTitle="暂无变动记录"
                />
              ) : <div className="erp-small erp-muted">卡片创建后没有发生过购入、处置或其他变动。</div>}
            </Section>
          </>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(disposeTarget)}
        title="处置固定资产"
        size="sm"
        onClose={() => { if (!disposing) setDisposeTarget(null) }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDisposeTarget(null)} disabled={disposing}>取消</Button>
            <Button variant="danger" onClick={dispose} busy={disposing}>确认处置</Button>
          </>
        )}
      >
        {disposeError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{disposeError}</div> : null}
        {disposeTarget ? (
          <>
            <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
              <Icon name="alert-triangle" size={14} />
              <span>处置后卡片状态变为已处置且不可修改，宿主将生成固定资产清理凭证。</span>
            </div>
            <DescriptionList
              items={[
                { label: '资产', value: disposeTarget.name + '（' + disposeTarget.code + '）' },
                { label: '原值', value: money(disposeTarget.original_value) },
                { label: '累计折旧', value: money(disposeTarget.accumulated_dep) },
                { label: '账面净值', value: money(disposeTarget.net_value) },
              ]}
            />
            <div style={{ height: 12 }} />
            <FormGrid columns={1}>
              <Field label="处置日期" required>
                <Input type="date" value={disposeForm.date} onChange={(event) => setDisposeForm({ ...disposeForm, date: event.target.value })} />
              </Field>
              <Field label="处置收入" hint="没有处置收入时填 0；处置损益 = 处置收入 - 账面净值。">
                <Input type="number" className="is-num" min="0" step="0.01" value={disposeForm.amount}
                  onChange={(event) => setDisposeForm({ ...disposeForm, amount: event.target.value })} placeholder="0.00" />
              </Field>
              <Field label="收款银行账户" hint="不选时按默认 100201 工商银行基本户入账。">
                <Select value={disposeForm.bank_account_id} onChange={(event) => setDisposeForm({ ...disposeForm, bank_account_id: event.target.value })}
                  options={bankOptions} placeholder="使用默认账户" />
              </Field>
            </FormGrid>
            {disposeForm.amount !== '' && Number.isFinite(Number(disposeForm.amount)) ? (
              <div className="erp-small" style={{ marginTop: 10, color: 'var(--ink-2)' }}>
                预计处置损益：<b className="erp-num">{money(Number(disposeForm.amount) - Number(disposeTarget.net_value))}</b>
              </div>
            ) : null}
          </>
        ) : null}
      </Modal>

      <Modal
        open={batchDisposeOpen}
        title="批量处置固定资产"
        size="sm"
        onClose={() => { if (!batchDisposing) { setBatchDisposeOpen(false); setBatchDisposeRows([]); setBatchDisposeError('') } }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => { setBatchDisposeOpen(false); setBatchDisposeRows([]) }} disabled={batchDisposing}>取消</Button>
            <Button variant="danger" onClick={disposeBatch} busy={batchDisposing}>确认处置</Button>
          </>
        )}
      >
        {batchDisposeError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{batchDisposeError}</div> : null}
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="alert-triangle" size={14} />
          <span>将处置选中的 {batchDisposeRows.length} 项资产，账面净值合计 {money(batchDisposeRows.reduce((sum, row) => sum + (Number(row.net_value) || 0), 0))}；确认后逐张生成固定资产清理凭证，卡片不可再修改。</span>
        </div>
        <FormGrid columns={1}>
          <Field label="处置日期" required>
            <Input type="date" value={batchDisposeForm.date} onChange={(event) => setBatchDisposeForm({ ...batchDisposeForm, date: event.target.value })} />
          </Field>
          <Field label="处置收入（每项）" hint="留空按 0 处理；处置损益 = 处置收入 - 账面净值。">
            <Input type="number" className="is-num" min="0" step="0.01" value={batchDisposeForm.amount}
              onChange={(event) => setBatchDisposeForm({ ...batchDisposeForm, amount: event.target.value })} placeholder="0.00" />
          </Field>
          <Field label="收款银行账户" hint="不选时按默认 100201 工商银行基本户入账。">
            <Select value={batchDisposeForm.bank_account_id} onChange={(event) => setBatchDisposeForm({ ...batchDisposeForm, bank_account_id: event.target.value })}
              options={bankOptions} placeholder="使用默认账户" />
          </Field>
        </FormGrid>
      </Modal>
    </div>
  )
}
