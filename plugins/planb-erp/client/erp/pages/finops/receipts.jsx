/**
 * 收款单：收款登记、按客户选择未收应收单核销、过账与反审核。
 *
 * 核销明细在客户端先做金额校验（单笔不超余额、合计不超收款金额），
 * 保存草稿后由宿主再次校验并过账；过账与反审核按行期间结账、单据状态与出纳权限
 * 直接隐藏，新增收款单同样按权限与当前期间开放状态隐藏；查看、打印与导出保留。
 */
import { useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid,
  Input, Kpi, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge,
  Toolbar,
} from '../../ui.jsx'
import { FinanceReportActions, listModelOf } from '../../finance-report.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { date, money, periodLabel, rmbUpper, statusLabel, today } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const STATUS_OPTIONS = ['draft', 'posted', 'void'].map((value) => ({ value, label: statusLabel(value) }))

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

export default function ReceiptsPage() {
  const { bootstrap, currentPeriod, toast, confirm, refreshBootstrap } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.cash })
  const canCash = canPermission(ACTION_PERMISSIONS.cash)
  const company = (bootstrap && bootstrap.company) || {}
  const periodStatus = periodMapOf(bootstrap && bootstrap.periods)
  const currentClosed = (periodStatus.get(currentPeriod) || 'open') === 'closed'
  const periodOpenOf = (period) => (periodStatus.get(period) || 'open') !== 'closed'
  const canCreate = canCash && !currentClosed

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [customerId, setCustomerId] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/ar/receipts', {
    q: search, customerId, status, from, to, page, pageSize,
  })
  const customersQuery = useQuery('/basedata/customers', { status: 'active', pageSize: 1000 })
  const banksQuery = useQuery('/basedata/bank_accounts', { status: 'active', pageSize: 1000 })
  const methodsQuery = useQuery('/basedata/settlement_methods', { status: 'active', pageSize: 1000 })

  const customers = (customersQuery.data && Array.isArray(customersQuery.data.rows)) ? customersQuery.data.rows : []
  const customerOptions = customers.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.short_name || row.name),
  }))
  const banks = (banksQuery.data && Array.isArray(banksQuery.data.rows)) ? banksQuery.data.rows : []
  const bankMap = {}
  for (const bank of banks) bankMap[String(bank.id)] = bank
  const bankNameOf = (id) => {
    const bank = bankMap[String(id)]
    return bank ? bank.name : '—'
  }
  const methodOptions = ((methodsQuery.data && Array.isArray(methodsQuery.data.rows)) ? methodsQuery.data.rows : [])
    .map((row) => ({ value: row.name, label: row.name }))
  if (!methodOptions.length) methodOptions.push({ value: '银行转账', label: '银行转账' })

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const loading = listQuery.loading && !listQuery.data

  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [picked, setPicked] = useState({})
  const [allocAmounts, setAllocAmounts] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('receipts', setDetailId)
  const [printId, setPrintId] = useState(0)
  const [actionBusy, setActionBusy] = useState(0)

  const detailQuery = useQuery('/ar/receipts/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data
  const openQuery = useQuery('/ar/receivables', { customerId: form ? form.customer_id : '', pageSize: 500 }, {
    enabled: createOpen && Boolean(form && form.customer_id),
  })
  const availableDocs = ((openQuery.data && Array.isArray(openQuery.data.rows)) ? openQuery.data.rows : [])
    .filter((row) => Number(row.balance) > 0.004)
  const docsById = {}
  for (const doc of availableDocs) docsById[String(doc.id)] = doc

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const amountValue = round2(Number(form && form.amount) || 0)
  const pickedIds = Object.keys(picked).filter((key) => picked[key])
  const allocatedTotal = round2(pickedIds.reduce((sum, key) => sum + (Number(allocAmounts[key]) || 0), 0))
  const remainder = round2(amountValue - allocatedTotal)
  const overAllocated = allocatedTotal > amountValue + 0.004
  const formPeriod = periodOfDate(form && form.date)
  const formPeriodClosed = Boolean(formPeriod) && !periodOpenOf(formPeriod)

  const openCreate = () => {
    if (!canCreate) return
    const inCurrent = today().slice(0, 7) === currentPeriod
    setForm({
      customer_id: '', date: inCurrent ? today() : (currentPeriod ? currentPeriod + '-01' : today()),
      bank_account_id: '', settlement_method: '银行转账', amount: '', remark: '',
    })
    setPicked({})
    setAllocAmounts({})
    setFormError('')
    setCreateOpen(true)
  }

  const closeCreate = () => {
    if (busy) return
    setCreateOpen(false)
    setForm(null)
    setPicked({})
    setAllocAmounts({})
    setFormError('')
  }

  const changeCustomer = (value) => {
    setForm({ ...form, customer_id: value })
    setPicked({})
    setAllocAmounts({})
  }

  const togglePick = (doc) => {
    const key = String(doc.id)
    if (picked[key]) {
      const nextPicked = { ...picked }
      delete nextPicked[key]
      setPicked(nextPicked)
      const nextAmounts = { ...allocAmounts }
      delete nextAmounts[key]
      setAllocAmounts(nextAmounts)
      return
    }
    const remaining = Math.max(0, amountValue - allocatedTotal)
    const initial = round2(Math.min(Number(doc.balance) || 0, remaining > 0 ? remaining : (Number(doc.balance) || 0)))
    setPicked({ ...picked, [key]: true })
    setAllocAmounts({ ...allocAmounts, [key]: initial > 0 ? String(initial) : '' })
  }

  const autoAllocate = () => {
    if (!availableDocs.length) { setFormError('该客户当前没有未结清的应收单，本次收款将全部计入预收账款。'); return }
    const sorted = availableDocs.slice().sort((left, right) => String(left.due_date || left.date).localeCompare(String(right.due_date || right.date)))
    let left = amountValue
    const nextPicked = {}
    const nextAmounts = {}
    for (const doc of sorted) {
      if (left <= 0.004) break
      const value = round2(Math.min(Number(doc.balance) || 0, left))
      if (value <= 0.004) continue
      nextPicked[String(doc.id)] = true
      nextAmounts[String(doc.id)] = String(value)
      left = round2(left - value)
    }
    setPicked(nextPicked)
    setAllocAmounts(nextAmounts)
    setFormError('')
  }

  const clearAllocations = () => {
    setPicked({})
    setAllocAmounts({})
  }

  const save = async () => {
    if (!form.customer_id) { setFormError('请选择客户。'); return }
    if (!form.date) { setFormError('请选择收款日期。'); return }
    const period = periodOfDate(form.date)
    if (!periodOpenOf(period)) { setFormError(period + ' 期间已结账，不能在该期间登记收款。'); return }
    if (!(Number(form.amount) > 0)) { setFormError('收款金额必须大于 0。'); return }
    const entries = []
    for (const key of pickedIds) {
      const doc = docsById[key]
      const value = round2(Number(allocAmounts[key]) || 0)
      if (!doc) { setFormError('核销的应收单不在当前未收列表中，请刷新后重试。'); return }
      if (value <= 0) { setFormError('应收单 ' + doc.number + ' 的核销金额必须大于 0，或取消勾选。'); return }
      if (value > round2(Number(doc.balance)) + 0.004) {
        setFormError('应收单 ' + doc.number + ' 的核销金额不能超过单据余额 ' + money(doc.balance) + '。')
        return
      }
      entries.push({ receivable_id: Number(key), amount: value })
    }
    const totalAlloc = round2(entries.reduce((sum, item) => sum + item.amount, 0))
    if (totalAlloc > amountValue + 0.004) { setFormError('核销金额合计不能大于本次收款金额。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/ar/receipts', {
        customer_id: Number(form.customer_id),
        date: form.date,
        bank_account_id: form.bank_account_id ? Number(form.bank_account_id) : undefined,
        settlement_method: form.settlement_method || undefined,
        amount: amountValue,
        remark: form.remark || undefined,
        allocations: entries,
      })
      const number = result && result.row ? result.row.number : ''
      toast('收款单 ' + number + ' 已保存为草稿，可在列表中过账', 'success')
      setCreateOpen(false)
      setForm(null)
      setPicked({})
      setAllocAmounts({})
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const postOne = async (row) => {
    const ok = await confirm({
      title: '过账收款单',
      description: '将收款单 ' + row.number + '（' + money(row.amount) + '）过账？系统会生成收款凭证并回写核销的应收余额。',
      confirmText: '过账',
    })
    if (!ok) return
    setActionBusy(row.id)
    try {
      const result = await api.post('/ar/receipts/' + row.id + '/post')
      const voucher = result && result.voucher ? result.voucher.number : ''
      toast('收款单 ' + row.number + ' 已过账' + (voucher ? '，凭证字号 ' + voucher : ''), 'success')
      listQuery.reload()
      if (detailId === row.id) detailQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '过账失败', 'danger')
    } finally {
      setActionBusy(0)
    }
  }

  const voidOne = async (row) => {
    const ok = await confirm({
      title: '反审核收款单',
      description: '将收款单 ' + row.number + ' 反审核？已核销的应收余额会回滚，对应自动凭证会被删除。只有已过账且未结账期间的单据允许反审核。',
      confirmText: '反审核',
      danger: true,
    })
    if (!ok) return
    setActionBusy(row.id)
    try {
      await api.post('/ar/receipts/' + row.id + '/void')
      toast('收款单 ' + row.number + ' 已反审核作废', 'success')
      listQuery.reload()
      if (detailId === row.id) detailQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '反审核失败', 'danger')
    } finally {
      setActionBusy(0)
    }
  }

  // 批量过账/反审核逐条复用现有单据接口：过账生成凭证并回写核销，反审核回滚余额并删除自动凭证。
  const runBatch = async (kind, rowsToRun) => {
    if (!rowsToRun.length) return
    const label = kind === 'post' ? '过账' : '反审核'
    const ok = await confirm({
      title: '批量' + label + '收款单',
      description: '将对选中的 ' + rowsToRun.length + ' 张收款单执行「批量' + label + '」' +
        (kind === 'post' ? '；过账后会生成收款凭证并回写核销的应收余额。' : '；反审核会回滚已核销的应收余额并删除对应自动凭证。'),
      confirmText: '批量' + label,
      danger: kind === 'void',
    })
    if (!ok) return
    setActionBusy('batch-' + kind)
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/ar/receipts/' + row.id + '/' + kind)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || label + '失败'))
      }
    }
    setActionBusy(0)
    toast(success ? '批量' + label + '完成 ' + success + ' 张' : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    refreshBootstrap()
  }

  const batchActions = (selectedRows, helpers) => {
    if (!canCash) return []
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const openRows = list.filter((row) => periodOpenOf(row.period))
    const drafts = openRows.filter((row) => row.status === 'draft')
    const posted = openRows.filter((row) => row.status === 'posted')
    const busy = Boolean(actionBusy)
    const items = []
    if (drafts.length) items.push({ key: 'post', label: '批量过账 (' + drafts.length + ')', disabled: busy, onClick: async () => { await runBatch('post', drafts); helpers.clear() } })
    if (posted.length) items.push({ key: 'void', label: '批量反审核 (' + posted.length + ')', danger: true, disabled: busy, onClick: async () => { await runBatch('void', posted); helpers.clear() } })
    return items
  }

  const fetchReportModel = async () => {
    const data = await api.get('/ar/receipts', { q: search, customerId, status, from, to, page: 1, pageSize: 500 })
    const list = (data && Array.isArray(data.rows)) ? data.rows : []
    return listModelOf({
      title: '收款单列表', company: company.name || company.short_name || '', period: currentPeriod,
      filename: '收款单列表-' + currentPeriod,
      headers: [{ label: '收款单号' }, { label: '收款日期' }, { label: '客户' }, { label: '结算方式' },
        { label: '收款金额', numeric: true }, { label: '已核销', numeric: true }, { label: '未核销', numeric: true }, { label: '状态' }],
      rows: list.map((row) => [row.number, row.date, row.customer_short_name || row.customer_name || '', row.settlement_method || '',
        Number(row.amount || 0), Number(row.allocated_amount || 0), Math.max(0, Number(row.amount || 0) - Number(row.allocated_amount || 0)), statusLabel(row.status)]),
    })
  }

  const columns = [
    { key: 'number', title: '收款单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '收款日期', width: 96, render: (row) => date(row.date) },
    {
      key: 'customer_name', title: '客户', width: 180,
      render: (row) => (
        <span title={row.customer_name || ''}>{row.customer_short_name || row.customer_name || '—'}</span>
      ),
    },
    { key: 'settlement_method', title: '结算方式', width: 96 },
    { key: 'bank_account_id', title: '收款账户', width: 140, render: (row) => bankNameOf(row.bank_account_id) },
    { key: 'amount', title: '收款金额', width: 112, align: 'right', render: (row) => money(row.amount) },
    {
      key: 'allocated_amount', title: '已核销', width: 112, align: 'right',
      render: (row) => (row.status === 'void' ? <span className="erp-dim">—</span> : money(row.allocated_amount)),
    },
    {
      key: 'unallocated', title: '未核销', width: 104, align: 'right',
      render: (row) => {
        if (row.status === 'void') return <span className="erp-dim">—</span>
        const value = round2(Number(row.amount) - Number(row.allocated_amount))
        return value > 0.004 ? <span className="erp-num">{money(value)}</span> : <span className="erp-dim">—</span>
      },
    },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 120, align: 'center',
      render: (row) => {
        const periodOpen = periodOpenOf(row.period)
        const busy = actionBusy === row.id
        const items = []
        if (canCash && row.status === 'draft' && periodOpen) {
          items.push({
            key: 'post', icon: 'check',
            label: '过账并生成凭证',
            disabled: busy,
            onClick: () => postOne(row),
          })
        }
        if (canCash && row.status === 'posted' && periodOpen) {
          items.push({
            key: 'void', icon: 'rotate-ccw', danger: true,
            label: '反审核并作废',
            disabled: busy,
            onClick: () => voidOne(row),
          })
        }
        items.push({ key: 'detail', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) })
        items.push({ key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) })
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={items} />
          </div>
        )
      },
    },
  ]

  const detailRow = detail && detail.row ? detail.row : null
  const allocations = (detail && Array.isArray(detail.allocations)) ? detail.allocations : []

  return (
    <div>
      <PageHeader
        title="收款单"
        subtitle={(company.short_name || company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 收款登记与应收核销'}
        actions={(
          <>
          <FinanceReportActions title="收款单列表" period={currentPeriod} orientation="landscape" hidePrint disabled={!rows.length} filename={'收款单列表-' + currentPeriod}  fetchModel={fetchReportModel} />
          {canCreate ? (
            <Button icon="plus" variant="primary" onClick={openCreate}>新增收款单</Button>
          ) : null}
          </>
        )}
      />
      {currentClosed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前期间 {currentPeriod} 已结账，新增收款单已隐藏；请在顶部期间菜单切换到开放期间。</span>
        </div>
      ) : null}
      {!canCash ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无出纳权限，新增收款单、过账与反审核已隐藏，仅可查看、打印与导出。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="收款合计" value={loading ? '—' : money(summary.amount)} icon="download"
          foot={<span>筛选范围内的收款总额</span>} />
        <Kpi label="已核销" value={loading ? '—' : money(summary.allocated)} icon="link"
          foot={<span>已冲减应收单的金额</span>} />
        <Kpi label="未核销（预收）" value={loading ? '—' : money(round2(Number(summary.amount) - Number(summary.allocated)))} icon="wallet"
          foot={<span>计入预收账款的部分</span>} />
        <Kpi label="单据张数" value={loading ? '—' : String(total)} icon="receipt"
          foot={<span>草稿与已过账合计</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、客户或备注" />
            <Select value={customerId} onChange={(event) => changeFilter(setCustomerId)(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="全部客户" size="sm" />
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
          batchActions={batchActions}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的收款单"
          emptyDescription="登记一笔客户收款并核销未结清的应收单，或调整筛选条件。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增收款单</Button> : undefined}
        />
      )}

      <Drawer
        open={createOpen}
        width="xl"
        title="登记收款单"
        subtitle="选择客户后按到期日自动列出未收应收单，可逐笔填写本次核销金额；保存为草稿后需过账才生成凭证。"
        onClose={closeCreate}
        footer={(
          <>
            <Button variant="ghost" onClick={closeCreate} disabled={busy}>取消</Button>
            {canCash && !formPeriodClosed ? <Button variant="primary" onClick={save} busy={busy}>保存草稿</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formPeriodClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />{formPeriod} 期间已结账，不能登记收款。</div> : null}
            <FormGrid columns={3}>
              <Field label="客户" required>
                <Select value={form.customer_id} onChange={(event) => changeCustomer(event.target.value)} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="请选择客户" />
              </Field>
              <Field label="收款日期" required>
                <Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </Field>
              <Field label="收款金额（元）" required>
                <Input type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} inputMode="decimal" placeholder="0.00" />
              </Field>
              <Field label="收款账户">
                <Select value={form.bank_account_id} onChange={(event) => setForm({ ...form, bank_account_id: event.target.value })}
                  options={banks.map((bank) => ({ value: String(bank.id), label: bank.name + (bank.account_no ? ' · ' + bank.account_no : '') }))}
                  placeholder="请选择银行账户" />
              </Field>
              <Field label="结算方式">
                <Select value={form.settlement_method} onChange={(event) => setForm({ ...form, settlement_method: event.target.value })} options={methodOptions} />
              </Field>
              <Field label="备注">
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="收款说明" />
              </Field>
            </FormGrid>

            <div className="erp-divider" />

            <div className="erp-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <b style={{ fontSize: 14 }}>核销未收应收单</b>
              <div className="erp-row" style={{ gap: 6 }}>
                <Button size="xs" icon="sort" onClick={autoAllocate} disabled={!form.customer_id || amountValue <= 0} title="按到期日先到期先核销，自动填满本次收款金额">自动核销</Button>
                <Button size="xs" variant="ghost" onClick={clearAllocations} disabled={!pickedIds.length}>清空</Button>
              </div>
            </div>

            {!form.customer_id ? (
              <div className="erp-small erp-muted" style={{ padding: '14px 0' }}>请先选择客户，系统会列出该客户未结清的应收单。</div>
            ) : openQuery.error ? (
              <ErrorBlock error={openQuery.error} onRetry={() => openQuery.reload()} />
            ) : openQuery.loading ? (
              <div className="erp-loading"><span className="erp-spinner" />正在读取客户未收应收单…</div>
            ) : availableDocs.length === 0 ? (
              <div className="erp-warning-box is-info">
                <Icon name="info" size={14} />
                <span>该客户当前没有未结清的应收单，本次收款未核销部分将计入预收账款（2203）。</span>
              </div>
            ) : (
              <table className="erp-voucher-lines">
                <thead>
                  <tr>
                    <th style={{ width: 34 }} aria-label="选择" />
                    <th>应收单号</th>
                    <th style={{ width: 96 }}>单据日期</th>
                    <th style={{ width: 96 }}>到期日</th>
                    <th style={{ width: 120, textAlign: 'right' }}>应收余额</th>
                    <th style={{ width: 130 }}>本次核销</th>
                  </tr>
                </thead>
                <tbody>
                  {availableDocs.map((doc) => (
                    <tr key={doc.id}>
                      <td style={{ textAlign: 'center' }}>
                        <input type="checkbox" checked={Boolean(picked[String(doc.id)])} onChange={() => togglePick(doc)} aria-label={'核销 ' + doc.number} />
                      </td>
                      <td>{doc.number}</td>
                      <td>{date(doc.date)}</td>
                      <td>{date(doc.due_date)}</td>
                      <td style={{ textAlign: 'right' }} className="erp-num">{money(doc.balance)}</td>
                      <td>
                        <Input
                          type="number"
                          className="is-num"
                          value={allocAmounts[String(doc.id)] === undefined ? '' : allocAmounts[String(doc.id)]}
                          disabled={!picked[String(doc.id)]}
                          onChange={(event) => setAllocAmounts({ ...allocAmounts, [String(doc.id)]: event.target.value })}
                          inputMode="decimal"
                          placeholder="0.00"
                          ariaLabel={'核销金额 ' + doc.number}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="erp-voucher-total">
              <span>本次核销合计 <b className={overAllocated ? 'erp-balance-warn' : ''}>{money(allocatedTotal)}</b></span>
              <span>收款金额 <b>{money(amountValue)}</b></span>
              <span>未核销（预收）<b>{money(Math.max(0, remainder))}</b></span>
            </div>
            {overAllocated ? <div className="erp-small" style={{ color: 'var(--danger)', marginTop: 6 }}>核销合计超过收款金额，请调整核销金额。</div> : null}
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? '收款单 ' + detailRow.number : '收款单详情'}
        subtitle={detailRow ? date(detailRow.date) + ' · ' + (detailRow.customer_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取单据'}
        onClose={() => setDetailId(0)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {detailRow ? <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>打印</Button> : null}
            {detailRow && canCash && detailRow.status === 'draft' && periodOpenOf(detailRow.period) ? (
              <Button variant="primary" onClick={() => postOne(detailRow)} busy={actionBusy === detailRow.id}>过账</Button>
            ) : null}
            {detailRow && canCash && detailRow.status === 'posted' && periodOpenOf(detailRow.period) ? (
              <Button onClick={() => voidOne(detailRow)} busy={actionBusy === detailRow.id}>反审核</Button>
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
              { label: '收款日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '客户', value: detailRow.customer_name || '—' },
              { label: '客户编码', value: detailRow.customer_code || '—' },
              { label: '结算方式', value: detailRow.settlement_method || '—' },
              { label: '收款账户', value: detailRow.bank_account_name || '—' },
              { label: '银行账号', value: detailRow.bank_account_no || '—' },
              { label: '收款金额', value: money(detailRow.amount) },
              { label: '已核销', value: money(detailRow.allocated_amount) },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '制单人', value: detailRow.maker || '—' },
              { label: '自动凭证', value: detailRow.voucher_id ? '#' + detailRow.voucher_id : '未生成（草稿或已作废）' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
              <Icon name="info" size={14} />
              <span>金额大写：{rmbUpper(detailRow.amount)}</span>
            </div>
            <div className="erp-divider" />
            <div className="erp-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
              <b style={{ fontSize: 14 }}>核销明细</b>
              <span className="erp-small erp-muted">共 {allocations.length} 笔</span>
            </div>
            <DataTable
              dense
              rows={allocations}
              rowKey="id"
              columns={[
                { key: 'receivable_number', title: '应收单号', width: 138 },
                { key: 'receivable_date', title: '单据日期', width: 96, render: (row) => date(row.receivable_date) },
                { key: 'amount', title: '本次核销', width: 110, align: 'right', render: (row) => money(row.amount) },
                { key: 'receivable_balance', title: '单据当前余额', width: 120, align: 'right', render: (row) => money(row.receivable_balance) },
                { key: 'receivable_status', title: '应收状态', width: 96, render: (row) => <StatusBadge status={row.receivable_status} /> },
              ]}
              emptyTitle="没有核销明细"
              emptyDescription="草稿可以没有核销明细，未核销金额过账后计入预收账款。"
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10, lineHeight: 1.8 }}>
              反审核会把已核销的应收余额回滚并删除对应自动凭证；草稿单当前版本未提供删除接口，请核对金额与明细后再过账。
            </div>
          </>
        ) : <ErrorBlock error="未返回单据数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="receipt"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
