/**
 * 发票管理：销项与进项发票登记、查询与税额汇总。
 *
 * 发票只做登记，不直接生成凭证（凭证由销售、采购业务产生）；登记时校验
 * 开票日期所在期间是否已结账。登记入口按业务写权限隐藏，保存按钮在开票日期
 * 所在期间已结账时隐藏，仅保留查看与导出。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, LoadingBlock,
  PageHeader, Pagination, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, statusLabel, today } from '../../format.js'
import {
  ClosedPeriodNotice, isPeriodClosed, periodOptionsOf,
} from '../reports/report-common.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const TAX_RATES = [
  { value: '13', label: '13%' },
  { value: '9', label: '9%' },
  { value: '6', label: '6%' },
  { value: '3', label: '3%' },
  { value: '1', label: '1%' },
  { value: '0', label: '0%' },
]

const SOURCE_LABELS = {
  sales_invoice: '销售发票',
  purchase_invoice: '采购发票',
  sales_return: '销售退货',
  purchase_return: '采购退货',
  manual: '手工登记',
}

function typeLabel(type) {
  return type === 'output' ? '销项' : type === 'input' ? '进项' : '—'
}

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export default function TaxInvoicesPage() {
  const { bootstrap, currentPeriod, toast } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.business })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const company = (bootstrap && bootstrap.company) || {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])
  const defaultPeriod = periodOptions.some((item) => item.value === currentPeriod)
    ? currentPeriod
    : (periodOptions.length ? periodOptions[0].value : currentPeriod || '')

  const [period, setPeriod] = useState(defaultPeriod)
  const [type, setType] = useState('')
  const [keyword, setKeyword] = useState('')
  const q = useDebounced(keyword)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [form, setForm] = useState({ type: 'output', date: today(), partner_id: '', invoice_no: '', amount: '', tax_rate: '13', tax_amount: '', remark: '' })
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { setPage(1) }, [period, type, q])

  const listQuery = useQuery('/tax/invoices', { period, type, q, page, pageSize })
  const summaryQuery = useQuery('/tax/invoices', { period, pageSize: 1 })
  const customersQuery = useQuery('/basedata/customers', { pageSize: 1000, status: 'active' })
  const suppliersQuery = useQuery('/basedata/suppliers', { pageSize: 1000, status: 'active' })

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (summaryQuery.data && summaryQuery.data.summary) || {}
  const customers = (customersQuery.data && Array.isArray(customersQuery.data.rows)) ? customersQuery.data.rows : []
  const suppliers = (suppliersQuery.data && Array.isArray(suppliersQuery.data.rows)) ? suppliersQuery.data.rows : []
  const vatPayable = Math.max(0, round2((Number(summary.outputTax) || 0) - (Number(summary.inputTax) || 0)))

  const openCreate = () => {
    if (!canWrite) return
    setForm({ type: 'output', date: today(), partner_id: '', invoice_no: '', amount: '', tax_rate: '13', tax_amount: '', remark: '' })
    setFormError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setFormError('')
  }

  const updateAmount = (nextForm) => {
    const amount = Number(nextForm.amount) || 0
    const rate = Number(nextForm.tax_rate) || 0
    setForm({ ...nextForm, tax_amount: amount > 0 ? String(round2(amount * rate / 100)) : '' })
  }

  const save = async () => {
    if (!form.partner_id) { setFormError(form.type === 'output' ? '请选择开票客户。' : '请选择开票供应商。'); return }
    const amount = Number(form.amount)
    if (!Number.isFinite(amount) || amount <= 0) { setFormError('发票金额必须大于 0。'); return }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(form.date || ''))) { setFormError('请选择开票日期。'); return }
    const invoicePeriod = String(form.date).slice(0, 7)
    if (isPeriodClosed(bootstrap, invoicePeriod)) { setFormError(invoicePeriod + ' 期间已结账，不能登记该日期的发票。'); return }
    const taxAmount = form.tax_amount === '' ? round2(amount * Number(form.tax_rate) / 100) : round2(form.tax_amount)
    if (taxAmount < 0) { setFormError('税额不能为负数。'); return }
    setBusy(true)
    setFormError('')
    try {
      await api.post('/tax/invoices', {
        type: form.type,
        date: form.date,
        partner_id: Number(form.partner_id),
        invoice_no: form.invoice_no,
        amount,
        tax_rate: Number(form.tax_rate),
        tax_amount: taxAmount,
        remark: form.remark,
      })
      toast('发票已登记', 'success')
      setDrawerOpen(false)
      listQuery.reload()
      summaryQuery.reload()
    } catch (error) {
      setFormError(error.message || '登记失败')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'number', title: '发票号', width: 158 },
    { key: 'date', title: '开票日期', width: 100 },
    {
      key: 'type', title: '类型', width: 76,
      render: (row) => <Badge tone={row.type === 'output' ? 'accent' : 'sky'}>{typeLabel(row.type)}</Badge>,
    },
    { key: 'partner_name', title: '对方单位', width: 220, render: (row) => row.partner_name || '—' },
    { key: 'invoice_no', title: '税务发票号', width: 116, render: (row) => row.invoice_no || '—' },
    { key: 'amount', title: '金额（不含税）', align: 'right', width: 128, render: (row) => money(row.amount) },
    { key: 'tax_rate', title: '税率', align: 'right', width: 70, render: (row) => Number(row.tax_rate) + '%' },
    { key: 'tax_amount', title: '税额', align: 'right', width: 112, render: (row) => money(row.tax_amount) },
    { key: 'total', title: '价税合计', align: 'right', width: 126, render: (row) => money(row.total) },
    { key: 'source_type', title: '来源', width: 92, render: (row) => SOURCE_LABELS[row.source_type] || row.source_type || '—' },
    { key: 'status', title: '状态', width: 84, render: (row) => <Badge tone={row.status === 'posted' ? 'success' : 'neutral'}>{statusLabel(row.status)}</Badge> },
  ]

  const header = (
    <PageHeader
      title="发票管理"
      subtitle={(company.short_name || company.name || '公司') + ' · ' + '销项与进项发票登记与查询'}
      actions={(
        <>
          <Button icon="refresh" onClick={() => { listQuery.reload(); summaryQuery.reload() }}>刷新</Button>
          {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>登记发票</Button> : null}
        </>
      )}
    />
  )

  if (listQuery.error) {
    return <div>{header}<ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /></div>
  }
  if (listQuery.loading && !listQuery.data) {
    return <div>{header}<LoadingBlock label="正在读取发票数据…" rows={6} /></div>
  }

  const partnerOptions = (form.type === 'output' ? customers : suppliers).map((row) => ({
    value: String(row.id),
    label: row.name + (row.tax_no ? '（' + row.tax_no + '）' : ''),
  }))
  const invoicePeriod = String(form.date || '').slice(0, 7)
  const invoiceClosed = isPeriodClosed(bootstrap, invoicePeriod)

  return (
    <div>
      {header}

      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，登记发票操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-kpi">
          <div className="erp-kpi-label">销项金额（不含税）</div>
          <div className="erp-kpi-value">{money(summary.outputAmount)}</div>
          <div className="erp-kpi-foot"><span>销项税额 {money(summary.outputTax)}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">进项金额（不含税）</div>
          <div className="erp-kpi-value">{money(summary.inputAmount)}</div>
          <div className="erp-kpi-foot"><span>进项税额 {money(summary.inputTax)}</span></div>
        </div>
        <div className="erp-kpi is-accent">
          <div className="erp-kpi-label">应纳增值税</div>
          <div className="erp-kpi-value">{money(vatPayable)}</div>
          <div className="erp-kpi-foot"><span>{vatPayable > 0 ? '销项税额减进项税额' : '进项大于销项，形成留抵'}</span></div>
        </div>
        <div className="erp-kpi">
          <div className="erp-kpi-label">发票张数</div>
          <div className="erp-kpi-value">{total}</div>
          <div className="erp-kpi-foot"><span>{period || '全部期间'} · {type ? typeLabel(type) + '发票' : '全部类型'}</span></div>
        </div>
      </div>

      <Tabs
        items={[{ key: '', label: '全部发票' }, { key: 'output', label: '销项发票' }, { key: 'input', label: '进项发票' }]}
        value={type}
        onChange={setType}
      />

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)}
              options={[{ value: '', label: '全部期间' }].concat(periodOptions)} size="sm" />
            <div className="erp-search-input">
              <Icon name="search" size={13} />
              <Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索发票号 / 对方单位" />
            </div>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {total} 张</span>}
      />

      <DataTable
        dense
        columns={columns}
        rows={rows}
        rowKey="id"
        loading={listQuery.loading}
        footer={<Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />}
        emptyTitle="还没有发票记录"
        emptyDescription="登记销项或进项发票后，可按期间与类型查询，并用于增值税测算。"
        emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>登记发票</Button> : undefined}
      />

      <Drawer
        open={drawerOpen}
        title="登记发票"
        subtitle="销项开票给客户，进项由供应商开入；日期决定所属会计期间"
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            {canWrite && !invoiceClosed ? <Button variant="primary" onClick={save} busy={busy}>登记发票</Button> : null}
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <ClosedPeriodNotice period={invoicePeriod} closed={invoiceClosed} />
        <FormGrid columns={2}>
          <Field label="发票类型" required>
            <Select
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value, partner_id: '' })}
              options={[{ value: 'output', label: '销项发票' }, { value: 'input', label: '进项发票' }]}
            />
          </Field>
          <Field label="开票日期" required hint={'所属期间：' + (invoicePeriod || '—')}>
            <Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          </Field>
          <Field label={form.type === 'output' ? '开票客户' : '开票供应商'} required span={2}>
            <Select
              value={form.partner_id}
              onChange={(event) => setForm({ ...form, partner_id: event.target.value })}
              options={partnerOptions}
              placeholder={form.type === 'output' ? (customersQuery.loading ? '正在加载客户…' : '请选择客户') : (suppliersQuery.loading ? '正在加载供应商…' : '请选择供应商')}
            />
          </Field>
          <Field label="税务发票号" hint="纸质或数电发票号码，可选">
            <Input value={form.invoice_no} onChange={(event) => setForm({ ...form, invoice_no: event.target.value })} placeholder="如 0440025" />
          </Field>
          <Field label="税率" required>
            <Select value={form.tax_rate} onChange={(event) => updateAmount({ ...form, tax_rate: event.target.value })} options={TAX_RATES} />
          </Field>
          <Field label="金额（不含税）" required hint="按不含税金额登记，税额可自动计算">
            <Input type="number" min="0" step="0.01" inputMode="decimal" value={form.amount}
              onChange={(event) => updateAmount({ ...form, amount: event.target.value })} placeholder="0.00" />
          </Field>
          <Field label="税额" hint="修改金额或税率会自动重算，也可手工调整">
            <Input type="number" min="0" step="0.01" inputMode="decimal" value={form.tax_amount}
              onChange={(event) => setForm({ ...form, tax_amount: event.target.value })} placeholder="0.00" />
          </Field>
          <Field label="价税合计">
            <Input value={money(round2((Number(form.amount) || 0) + (form.tax_amount === '' ? (Number(form.amount) || 0) * (Number(form.tax_rate) || 0) / 100 : Number(form.tax_amount))))} disabled />
          </Field>
          <Field label="备注" span={2}>
            <Textarea rows={2} value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="业务说明，可选" />
          </Field>
        </FormGrid>
      </Drawer>
    </div>
  )
}
