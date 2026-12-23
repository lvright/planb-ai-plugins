/**
 * 应付单：供应商应付单据查询、手工开单、逾期跟踪与导出。
 *
 * 列表由 /ap/payables 驱动；手工应付单可指定借方存货或费用科目，
 * 保存后按价税合计立即生成应付凭证。新增开单按业务写权限与当前期间开放状态
 * 直接隐藏；详情「去登记付款」另需余额未结清、出纳权限且无未过账付款草稿。
 */
import { useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid,
  Input, Kpi, PageHeader, Pagination, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions, listModelOf } from '../../finance-report.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel, statusLabel, today } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const STATUS_OPTIONS = ['open', 'partial', 'settled', 'overdue'].map((value) => ({
  value,
  label: value === 'overdue' ? '逾期未付' : statusLabel(value),
}))

const SOURCE_LABELS = {
  purchase_invoice: '采购发票',
  opening: '期初结转',
  manual: '手工开单',
}

/** 借方科目候选排除货币资金与往来科目，避免手工应付单记错方向。 */
const DEBIT_ACCOUNT_EXCLUDE = ['1001', '1002', '100201', '1122', '1123', '2202', '2203']

function pad(value) {
  return String(value).padStart(2, '0')
}

function round2(value) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) / 100 : 0
}

function periodKeyOf(row) {
  if (!row) return ''
  if (row.period) return String(row.period)
  if (row.year) return String(row.year) + '-' + pad(row.month)
  return ''
}

function periodMapOf(periods) {
  const map = new Map()
  for (const item of Array.isArray(periods) ? periods : []) {
    const key = periodKeyOf(item)
    if (key) map.set(key, item.status || 'open')
  }
  return map
}

function periodOfDate(value) {
  const text = String(value || '')
  return /^\d{4}-\d{2}/.test(text) ? text.slice(0, 7) : ''
}

function addDays(value, days) {
  const probe = new Date(String(value || '') + 'T00:00:00')
  if (Number.isNaN(probe.getTime())) return ''
  probe.setDate(probe.getDate() + Number(days || 0))
  return probe.getFullYear() + '-' + pad(probe.getMonth() + 1) + '-' + pad(probe.getDate())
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

export default function PayablesPage() {
  const { bootstrap, currentPeriod, toast, refreshBootstrap, navigate } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.business })
  const canBusiness = canPermission(ACTION_PERMISSIONS.business)
  const canCash = canPermission(ACTION_PERMISSIONS.cash)
  const company = (bootstrap && bootstrap.company) || {}
  const periodStatus = periodMapOf(bootstrap && bootstrap.periods)
  const currentClosed = (periodStatus.get(currentPeriod) || 'open') === 'closed'
  const canCreate = canBusiness && !currentClosed

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [supplierId, setSupplierId] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/ap/payables', {
    q: search, supplierId, status, from, to, page, pageSize,
  })
  const suppliersQuery = useQuery('/basedata/suppliers', { status: 'active', pageSize: 1000 })
  const suppliers = (suppliersQuery.data && Array.isArray(suppliersQuery.data.rows)) ? suppliersQuery.data.rows : []
  const supplierOptions = suppliers.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.short_name || row.name),
  }))

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const loading = listQuery.loading && !listQuery.data

  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('payables', setDetailId)
  const [exporting, setExporting] = useState(false)

  const detailQuery = useQuery('/ap/payables/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data
  const accountsQuery = useQuery('/basedata/accounts', { status: 'active', pageSize: 1000 }, { enabled: createOpen })
  const accountRows = (accountsQuery.data && Array.isArray(accountsQuery.data.rows)) ? accountsQuery.data.rows : []
  const accountOptions = accountRows
    .filter((row) => Number(row.is_leaf) === 1 && ['资产', '成本', '费用'].includes(row.category) && !DEBIT_ACCOUNT_EXCLUDE.includes(row.code))
    .map((row) => ({ value: row.code, label: row.code + ' ' + row.name }))
  if (!accountOptions.some((item) => item.value === '1403')) accountOptions.push({ value: '1403', label: '1403 原材料' })

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    if (!canCreate) return
    const inCurrent = today().slice(0, 7) === currentPeriod
    setForm({
      supplier_id: '', date: inCurrent ? today() : (currentPeriod ? currentPeriod + '-01' : today()),
      amount: '', tax_rate: '13', due_date: '', account_code: '1403', buyer: '', remark: '',
    })
    setFormError('')
    setCreateOpen(true)
  }

  const closeCreate = () => {
    if (busy) return
    setCreateOpen(false)
    setForm(null)
    setFormError('')
  }

  const changeSupplier = (value) => {
    const supplier = suppliers.find((item) => String(item.id) === String(value))
    const days = supplier ? (Number(supplier.payment_days) || 30) : 30
    setForm({
      ...form,
      supplier_id: value,
      buyer: supplier && supplier.buyer ? supplier.buyer : form.buyer,
      due_date: addDays(form.date, days),
    })
  }

  const changeDate = (value) => {
    const supplier = suppliers.find((item) => String(item.id) === String(form.supplier_id))
    const days = supplier ? (Number(supplier.payment_days) || 30) : 30
    setForm({ ...form, date: value, due_date: addDays(value, days) })
  }

  const amountValue = Number(form && form.amount) || 0
  const rateValue = Number(form && form.tax_rate) || 0
  const taxPreview = amountValue > 0 && rateValue >= 0 ? round2(amountValue * rateValue / (100 + rateValue)) : 0
  const netPreview = round2(amountValue - taxPreview)
  const formPeriod = periodOfDate(form && form.date)
  const formPeriodClosed = Boolean(formPeriod) && (periodStatus.get(formPeriod) || 'open') === 'closed'

  const save = async () => {
    if (!form.supplier_id) { setFormError('请选择供应商。'); return }
    if (!form.date) { setFormError('请选择单据日期。'); return }
    const period = periodOfDate(form.date)
    if ((periodStatus.get(period) || 'open') === 'closed') {
      setFormError(period + ' 期间已结账，不能在该期间开单，请修改单据日期。')
      return
    }
    if (!(Number(form.amount) > 0)) { setFormError('应付金额必须大于 0。'); return }
    if (Number(form.tax_rate) < 0 || Number(form.tax_rate) > 100) { setFormError('税率必须在 0 到 100 之间。'); return }
    if (!form.account_code) { setFormError('请选择借方科目。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/ap/payables', {
        supplier_id: Number(form.supplier_id),
        date: form.date,
        amount: round2(Number(form.amount)),
        tax_rate: Number(form.tax_rate),
        due_date: form.due_date || undefined,
        account_code: form.account_code,
        buyer: form.buyer || undefined,
        remark: form.remark || undefined,
      })
      const number = result && result.row ? result.row.number : ''
      toast('应付单 ' + number + ' 已创建并生成凭证', 'success')
      setCreateOpen(false)
      setForm(null)
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const data = await api.get('/ap/payables', { q: search, supplierId, status, from, to, page: 1, pageSize: 500 })
      const list = (data && Array.isArray(data.rows)) ? data.rows : []
      if (!list.length) { toast('当前筛选没有可导出的应付单', 'warning'); return }
      downloadCsv('应付单-' + today() + '.csv',
        ['单号', '日期', '期间', '供应商', '供应商编码', '到期日', '金额', '税额', '已付', '未付', '逾期天数', '状态'],
        list.map((row) => [
          row.number, row.date, row.period, row.supplier_name || '', row.supplier_code || '',
          row.due_date, Number(row.amount).toFixed(2), Number(row.tax_amount).toFixed(2),
          Number(row.paid_amount).toFixed(2), Number(row.balance).toFixed(2),
          row.overdue_days || 0, statusLabel(row.status),
        ]))
      const totalAll = Number(data.total) || list.length
      toast(totalAll > list.length ? '已导出前 ' + list.length + ' 条（共 ' + totalAll + ' 条，单次上限 500 条）' : '已导出 ' + list.length + ' 条应付单', 'success')
    } catch (error) {
      toast(error.message || '导出失败', 'danger')
    } finally {
      setExporting(false)
    }
  }

  const fetchReportModel = async () => {
    const data = await api.get('/ap/payables', { q: search, supplierId, status, from, to, page: 1, pageSize: 500 })
    const list = (data && Array.isArray(data.rows)) ? data.rows : []
    return listModelOf({
      title: '应付单列表', company: company.name || company.short_name || '', period: currentPeriod,
      filename: '应付单列表-' + today(),
      headers: [{ label: '应付单号' }, { label: '单据日期' }, { label: '供应商' }, { label: '到期日' },
        { label: '价税合计', numeric: true }, { label: '已付', numeric: true }, { label: '未付余额', numeric: true }, { label: '逾期天数', numeric: true, format: 'qty' }, { label: '状态' }],
      rows: list.map((row) => [row.number, row.date, ((row.supplier_short_name || row.supplier_name || '') + (row.supplier_code ? ' · ' + row.supplier_code : '')), row.due_date,
        Number(row.amount || 0), Number(row.received_amount || 0), Number(row.balance || 0), row.is_overdue ? Number(row.overdue_days || 0) : 0, statusLabel(row.status)]),
    })
  }

  const columns = [
    { key: 'number', title: '应付单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '单据日期', width: 96, render: (row) => date(row.date) },
    {
      key: 'supplier_name', title: '供应商', width: 190,
      render: (row) => (
        <span title={(row.supplier_code ? row.supplier_code + ' ' : '') + (row.supplier_name || '')}>
          {row.supplier_short_name || row.supplier_name || '—'}
          {row.supplier_code ? <span className="erp-small erp-muted"> · {row.supplier_code}</span> : null}
        </span>
      ),
    },
    { key: 'due_date', title: '到期日', width: 96, render: (row) => date(row.due_date) },
    { key: 'amount', title: '价税合计', width: 112, align: 'right', render: (row) => money(row.amount) },
    { key: 'paid_amount', title: '已付', width: 104, align: 'right', render: (row) => money(row.paid_amount) },
    {
      key: 'balance', title: '未付余额', width: 112, align: 'right',
      render: (row) => <span className="erp-strong erp-num">{money(row.balance)}</span>,
    },
    {
      key: 'overdue_days', title: '逾期', width: 88, align: 'right',
      render: (row) => (row.is_overdue
        ? <Badge tone="danger">{Number(row.overdue_days) || 0} 天</Badge>
        : <span className="erp-dim">—</span>),
    },
    { key: 'status', title: '状态', width: 88, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const detailRow = detail && detail.row ? detail.row : null
  const detailSupplier = detail && detail.supplier ? detail.supplier : null
  const detailDraftCount = detail ? Number(detail.open_draft_count) || 0 : 0
  // 登记付款按出纳权限、当前期间开放、余额未结清与无未过账付款草稿判定
  const canRegisterPayment = Boolean(detailRow) && canCash && !currentClosed
    && Number(detailRow.balance) > 0.004 && detailDraftCount === 0
  const registerHint = !detailRow ? ''
    : !canCash ? '当前账号无出纳权限，无法登记付款'
      : currentClosed ? '当前期间已结账，暂不能登记付款'
        : detailDraftCount > 0 ? '该应付单已有未过账的付款草稿，请先在付款单过账'
          : ''

  return (
    <div>
      <PageHeader
        title="应付单"
        subtitle={(company.short_name || company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 供应商往来与账期管理'}
        actions={(
          <>
            <FinanceReportActions title="应付单列表" period={currentPeriod} orientation="landscape" disabled={!rows.length} filename={'应付单列表-' + currentPeriod}  fetchModel={fetchReportModel} />
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate}>新增应付单</Button> : null}
          </>
        )}
      />
      {currentClosed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前期间 {currentPeriod} 已结账，新增应付单已隐藏；请在顶部期间菜单切换到开放期间。</span>
        </div>
      ) : null}
      {!canBusiness ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，新增应付单已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="应付总额" value={loading ? '—' : money(summary.amount)} icon="credit-card"
          foot={<span>筛选范围内的应付单合计</span>} />
        <Kpi label="已支付" value={loading ? '—' : money(summary.paid)} icon="upload"
          foot={<span>累计核销的付款金额</span>} />
        <Kpi label="未付余额" value={loading ? '—' : money(summary.balance)} icon="wallet"
          foot={<span>尚未结清的应付余额</span>} />
        <Kpi label="逾期未付" value={loading ? '—' : money(summary.overdue)} icon="alert-triangle" tone={Number(summary.overdue) > 0 ? 'warn' : undefined}
          foot={<span>已过到期日仍未支付</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、供应商或备注" />
            <Select value={supplierId} onChange={(event) => changeFilter(setSupplierId)(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="全部供应商" size="sm" />
            <Select value={status} onChange={(event) => changeFilter(setStatus)(event.target.value)} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFilter(setFrom)(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => changeFilter(setTo)(event.target.value)} ariaLabel="结束日期" /></div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张</span>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => setDetailId(row.id)}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的应付单"
          emptyDescription="调整筛选条件，或为已入库未收票业务补录一张手工应付单。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增应付单</Button> : undefined}
        />
      )}

      <Drawer
        open={createOpen}
        title="新增手工应付单"
        subtitle="按价税合计入账，保存后立即生成应付凭证；到期日默认按供应商账期推算。"
        onClose={closeCreate}
        footer={(
          <>
            <Button variant="ghost" onClick={closeCreate} disabled={busy}>取消</Button>
            {canCreate && !formPeriodClosed ? <Button variant="primary" onClick={save} busy={busy}>保存并生成凭证</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formPeriodClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />{formPeriod} 期间已结账，不能开单。</div> : null}
            <FormGrid columns={2}>
              <Field label="供应商" required>
                <Select value={form.supplier_id} onChange={(event) => changeSupplier(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="请选择供应商" />
              </Field>
              <Field label="单据日期" required>
                <Input type="date" value={form.date} onChange={(event) => changeDate(event.target.value)} />
              </Field>
              <Field label="价税合计（元）" required hint="含税金额，税额由税率拆分。">
                <Input type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} inputMode="decimal" placeholder="0.00" />
              </Field>
              <Field label="税率（%）">
                <Select value={form.tax_rate} onChange={(event) => setForm({ ...form, tax_rate: event.target.value })}
                  options={[{ value: '0', label: '0%' }, { value: '6', label: '6%' }, { value: '9', label: '9%' }, { value: '13', label: '13%' }]} />
              </Field>
              <Field label="到期日" hint="默认按供应商付款天数计算，可手工调整。">
                <Input type="date" value={form.due_date} onChange={(event) => setForm({ ...form, due_date: event.target.value })} />
              </Field>
              <Field label="借方科目" hint="存货采购记原材料，费用类支出按实际类别选择。">
                <Select value={form.account_code} onChange={(event) => setForm({ ...form, account_code: event.target.value })} options={accountOptions} />
              </Field>
              <Field label="采购员">
                <Input value={form.buyer} onChange={(event) => setForm({ ...form, buyer: event.target.value })} placeholder="默认取供应商档案采购员" />
              </Field>
              <Field label="备注">
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="业务摘要，会写入凭证摘要" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row" style={{ gap: 22 }}>
              <span className="erp-small erp-muted">不含税金额 <b className="erp-num">{money(netPreview)}</b></span>
              <span className="erp-small erp-muted">进项税额 <b className="erp-num">{money(taxPreview)}</b></span>
              <span className="erp-small erp-muted">价税合计 <b className="erp-num">{money(amountValue)}</b></span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        title={detailRow ? detailRow.number : '应付单详情'}
        subtitle={detailSupplier ? (detailSupplier.code ? detailSupplier.code + ' · ' : '') + (detailSupplier.short_name || detailSupplier.name) : '正在读取单据'}
        onClose={() => setDetailId(0)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow && Number(detailRow.balance) <= 0.004 ? (
              <span className="erp-small erp-muted" style={{ marginLeft: 'auto' }}>该应付单已结清，无需登记付款</span>
            ) : canRegisterPayment ? (
              <Button icon="upload" onClick={() => { setDetailId(0); navigate('payments') }}>去登记付款</Button>
            ) : detailRow ? (
              <span className="erp-small erp-muted" style={{ marginLeft: 'auto' }}>{registerHint}</span>
            ) : null}
          </>
        )}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取单据…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '单据编号', value: detailRow.number },
              { label: '单据日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '到期日', value: date(detailRow.due_date) },
              { label: '供应商', value: (detailSupplier && (detailSupplier.short_name || detailSupplier.name)) || '—' },
              { label: '供应商编码', value: (detailSupplier && detailSupplier.code) || '—' },
              { label: '来源', value: SOURCE_LABELS[detailRow.source_type] || detailRow.source_type || '—' },
              { label: '采购员', value: detailRow.buyer || '—' },
              { label: '价税合计', value: money(detailRow.amount) },
              { label: '其中税额', value: money(detailRow.tax_amount) },
              { label: '已付金额', value: money(detailRow.paid_amount) },
              { label: '未付余额', value: <b className="erp-num">{money(detailRow.balance)}</b> },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-muted" style={{ lineHeight: 1.8 }}>
              该应付单的付款核销流水记录在付款单中；未付余额随付款单过账自动更新，已结清单据不再出现在账龄分析里。
            </div>
          </>
        ) : <ErrorBlock error="未返回单据数据" />}
      </Drawer>
    </div>
  )
}
