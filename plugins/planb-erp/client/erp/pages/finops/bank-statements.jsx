/**
 * 银行对账单：按银行账户与期间管理银行流水，支持手工新增、文本批量粘贴导入与对账标记。
 *
 * 流水取 /cash/bank-statements，导入走 POST /cash/bank-statements（宿主校验期间
 * 是否已结账），对账标记走 POST /cash/bank-statements/:id/reconcile。余额缺省时
 * 由宿主按上一条余额滚动计算。新增、导入与对账/取消对账按期间结账与出纳权限直接隐藏。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, ErrorBlock, Field, FormGrid, Input, Kpi, LoadingBlock,
  Modal, PageHeader, Pagination, RowActions, Section, Segmented, Select, Tabs,
  Textarea, Toolbar,
} from '../../ui.jsx'
import { date, money, today } from '../../format.js'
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

function normalizeDate(value) {
  const text = String(value || '').trim()
  const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text)
  if (!match) return ''
  return match[1] + '-' + match[2].padStart(2, '0') + '-' + match[3].padStart(2, '0')
}

function parseAmount(value) {
  const text = String(value === undefined || value === null ? '' : value).replace(/[¥￥,\s]/g, '')
  if (!text) return 0
  const number = Number(text)
  return Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) / 100 : null
}

function parseRows(text) {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const rows = []
  const errors = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (/^(日期|date)[\s,，\t]/.test(line.toLowerCase()) || line === '日期') continue
    const cells = line.includes('\t') ? line.split('\t') : line.split(/[,，]/)
    const parts = cells.map((cell) => String(cell || '').trim())
    if (parts.length < 4) {
      errors.push('第 ' + (index + 1) + ' 行：至少需要「日期、摘要、收入、支出」四列')
      continue
    }
    const rowDate = normalizeDate(parts[0])
    if (!rowDate) {
      errors.push('第 ' + (index + 1) + ' 行：日期「' + parts[0] + '」不是 YYYY-MM-DD 格式')
      continue
    }
    const income = parseAmount(parts[2])
    const expense = parseAmount(parts[3])
    if (income === null || expense === null) {
      errors.push('第 ' + (index + 1) + ' 行：收入或支出金额不是数字')
      continue
    }
    if (income < 0 || expense < 0) {
      errors.push('第 ' + (index + 1) + ' 行：收入与支出不能为负数')
      continue
    }
    if (income > 0.004 && expense > 0.004) {
      errors.push('第 ' + (index + 1) + ' 行：同一行不能同时有收入与支出')
      continue
    }
    if (income <= 0.004 && expense <= 0.004) {
      errors.push('第 ' + (index + 1) + ' 行：收入或支出必须填写一项')
      continue
    }
    const balance = parts[4] === undefined || parts[4] === '' ? null : parseAmount(parts[4])
    if (balance === null) {
      errors.push('第 ' + (index + 1) + ' 行：余额不是数字')
      continue
    }
    rows.push({
      date: rowDate,
      summary: parts[1] || '银行流水',
      income,
      expense,
      balance,
      counterparty: parts[5] || '',
      ref_no: parts[6] || '',
    })
  }
  return { rows, errors }
}

const SAMPLE_TEXT = [
  '日期\t摘要\t收入\t支出\t余额\t对方单位\t流水号',
  '2026-12-01\t收到客户货款\t120000\t0\t120000\t示例客户\tSK001',
  '2026-12-02\t支付材料款\t0\t56000\t64000\t示例供应商\tFK001',
].join('\n')

export default function BankStatementsPage() {
  const { bootstrap, currentPeriod, toast, confirm } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.cash })
  const canCash = canPermission(ACTION_PERMISSIONS.cash)
  const periods = useMemo(() => {
    const list = (bootstrap && Array.isArray(bootstrap.periods)) ? bootstrap.periods : []
    return list.map((row) => ({ ...row, period: periodOfRow(row), status: row.status || 'open' }))
  }, [bootstrap])
  const [period, setPeriod] = useState(currentPeriod)
  const [bankAccountId, setBankAccountId] = useState('')
  const [tab, setTab] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [modalMode, setModalMode] = useState('')
  const [manualForm, setManualForm] = useState({ date: '', summary: '', income: '', expense: '', balance: '', counterparty: '', ref_no: '' })
  const [manualError, setManualError] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => { setPeriod(currentPeriod) }, [currentPeriod])
  useEffect(() => { setPage(1) }, [period, bankAccountId, tab])

  const accountsQuery = useQuery('/cash/accounts', { period }, { enabled: Boolean(period) })
  const accounts = (accountsQuery.data && Array.isArray(accountsQuery.data.rows)) ? accountsQuery.data.rows : []

  useEffect(() => {
    if (!accounts.length) return
    if (accounts.some((row) => String(row.id) === String(bankAccountId))) return
    setBankAccountId(String(accounts[0].id))
  }, [accounts, bankAccountId])

  const accountOptions = accounts.map((row) => ({ value: row.id, label: row.name + ' · ' + row.account_no }))
  const account = accounts.find((row) => String(row.id) === String(bankAccountId)) || null
  const reconciled = tab === 'unrec' ? '0' : tab === 'rec' ? '1' : ''
  const statementsQuery = useQuery('/cash/bank-statements', { bankAccountId, period, reconciled, page, pageSize }, { enabled: Boolean(bankAccountId && period) })
  const data = statementsQuery.data || null
  const rows = (data && Array.isArray(data.rows)) ? data.rows : []
  const total = data && Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length
  const summary = data && data.summary ? data.summary : { income: 0, expense: 0, unreconciled: 0 }
  const periodRow = periods.find((item) => item.period === period) || null
  const closed = Boolean(periodRow && periodRow.status === 'closed')
  const canOperate = canCash && !closed

  const parsed = useMemo(() => parseRows(pasteText), [pasteText])

  const openModal = (mode) => {
    if (!canOperate) return
    if (!bankAccountId) {
      toast('请先选择银行账户。', 'warning')
      return
    }
    setModalMode(mode)
    setManualError('')
    if (mode === 'manual') {
      setManualForm({
        date: today().startsWith(period) ? today() : period + '-01',
        summary: '', income: '', expense: '', balance: '', counterparty: '', ref_no: '',
      })
    }
  }

  const closeModal = () => {
    if (saving) return
    setModalMode('')
    setManualError('')
  }

  const refreshAll = () => {
    statementsQuery.reload()
    accountsQuery.reload()
  }

  const saveManual = async () => {
    const rowDate = normalizeDate(manualForm.date)
    if (!rowDate) {
      setManualError('请填写正确的日期（YYYY-MM-DD）。')
      return
    }
    const income = parseAmount(manualForm.income)
    const expense = parseAmount(manualForm.expense)
    if (income === null || expense === null) {
      setManualError('收入与支出必须是数字。')
      return
    }
    if (income > 0.004 && expense > 0.004) {
      setManualError('同一行不能同时填写收入与支出。')
      return
    }
    if (income <= 0.004 && expense <= 0.004) {
      setManualError('收入或支出必须填写一项。')
      return
    }
    const balance = manualForm.balance === '' ? null : parseAmount(manualForm.balance)
    if (balance === null) {
      setManualError('余额必须是数字。')
      return
    }
    setSaving(true)
    setManualError('')
    try {
      const result = await api.post('/cash/bank-statements', {
        bank_account_id: Number(bankAccountId),
        rows: [{
          date: rowDate,
          summary: manualForm.summary || '银行流水',
          income,
          expense,
          balance,
          counterparty: manualForm.counterparty,
          ref_no: manualForm.ref_no,
        }],
      })
      toast('已新增 ' + (result.inserted || 1) + ' 条银行流水', 'success')
      setModalMode('')
      refreshAll()
    } catch (error) {
      setManualError(error.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const savePaste = async () => {
    if (!parsed.rows.length) {
      return
    }
    setSaving(true)
    try {
      const result = await api.post('/cash/bank-statements', { bank_account_id: Number(bankAccountId), rows: parsed.rows })
      toast('已导入 ' + (result.inserted || parsed.rows.length) + ' 条银行流水', 'success')
      setModalMode('')
      setPasteText('')
      refreshAll()
    } catch (error) {
      toast(error.message || '导入失败', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const toggleReconcile = async (row) => {
    if (!canOperate) return
    if (row.reconciled) {
      const ok = await confirm({
        title: '取消对账标记',
        description: '将把 ' + date(row.date) + '「' + row.summary + '」标记为未对账，余额调节表会重新纳入该笔未达账项。',
        confirmText: '取消对账',
      })
      if (!ok) return
    }
    setBusyId(row.id)
    try {
      await api.post('/cash/bank-statements/' + row.id + '/reconcile', { reconciled: !row.reconciled })
      toast(row.reconciled ? '已取消对账标记' : '已标记为已对账', 'success')
      refreshAll()
    } catch (error) {
      toast(error.message || '对账操作失败', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  // 批量对账标记逐条调用现有对账接口：标记已对账会从余额调节表的未达账项中移除，
  // 取消对账会重新纳入，失败条目汇总提示。
  const reconcileBatch = async (rowsToRun, reconciled) => {
    if (!rowsToRun.length) return
    const ok = await confirm({
      title: reconciled ? '批量标记已对账' : '批量取消对账',
      description: '将把选中的 ' + rowsToRun.length + ' 条银行流水' +
        (reconciled ? '标记为已对账，余额调节表不再把这些流水列为未达账项。' : '取消对账标记，余额调节表会重新纳入这些未达账项。'),
      confirmText: reconciled ? '批量标记' : '批量取消',
      danger: !reconciled,
    })
    if (!ok) return
    setBusyId('batch')
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/cash/bank-statements/' + row.id + '/reconcile', { reconciled })
        success += 1
      } catch (error) {
        failures.push(date(row.date) + '：' + (error.message || '对账操作失败'))
      }
    }
    setBusyId(null)
    toast(success ? '批量' + (reconciled ? '标记已对账' : '取消对账') + '完成 ' + success + ' 条' : '批量对账操作失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    refreshAll()
  }

  const batchActions = (selectedRows, helpers) => {
    if (!canOperate) return []
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const pending = list.filter((row) => !row.reconciled)
    const done = list.filter((row) => row.reconciled)
    const items = []
    if (pending.length) items.push({ key: 'reconcile', label: '批量标记已对账 (' + pending.length + ')', disabled: Boolean(busyId), onClick: async () => { await reconcileBatch(pending, true); helpers.clear() } })
    if (done.length) items.push({ key: 'unreconcile', label: '批量取消对账 (' + done.length + ')', danger: true, disabled: Boolean(busyId), onClick: async () => { await reconcileBatch(done, false); helpers.clear() } })
    return items
  }

  const periodOptions = periods.map((item) => ({
    value: item.period,
    label: periodLabelOf(item.period) + (item.status === 'closed' ? '（已结账）' : '（进行中）'),
  }))

  if (accountsQuery.error) {
    return (
      <div>
        <PageHeader title="银行对账单" subtitle="银行流水导入与对账" />
        <ErrorBlock error={accountsQuery.error} onRetry={() => accountsQuery.reload()} />
      </div>
    )
  }
  if (accountsQuery.loading && !accountsQuery.data) {
    return (
      <div>
        <PageHeader title="银行对账单" subtitle="银行流水导入与对账" />
        <LoadingBlock label="正在读取银行账户…" rows={5} />
      </div>
    )
  }
  if (!accounts.length) {
    return (
      <div>
        <PageHeader title="银行对账单" subtitle="银行流水导入与对账" />
        <Section>
          <div className="erp-empty">
            <b>还没有银行账户</b>
            <p>请先在基础资料里维护银行账户，再导入对应的银行流水。</p>
          </div>
        </Section>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="银行对账单"
        badge={closed ? <Badge tone="neutral">已结账只读</Badge> : <Badge tone="accent">{account ? account.name : '选择账户'}</Badge>}
        subtitle="导入银行流水并与账面核对；已对账流水不再计入余额调节表的未达账项。"
        actions={(
          <>
            <Button icon="refresh" onClick={refreshAll}>刷新</Button>
            {canOperate ? <Button icon="plus" variant="outline" onClick={() => openModal('manual')}>手工新增</Button> : null}
            {canOperate ? <Button icon="upload" variant="primary" onClick={() => openModal('paste')}>粘贴导入</Button> : null}
          </>
        )}
      />

      {closed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>{periodLabelOf(period)} 已结账，银行流水导入与对账标记已隐藏；请切换到进行中期间。</span>
        </div>
      ) : null}
      {!canCash ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无出纳权限，新增、导入与对账操作已隐藏，仅可查看与导出。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="对账单收入合计" value={money(summary.income)} icon="arrow-down" tone="accent" foot={'筛选结果 · ' + (account ? account.bank_name : '')} />
        <Kpi label="对账单支出合计" value={money(summary.expense)} icon="arrow-up" foot={'收入 - 支出 = ' + money(Number(summary.income) - Number(summary.expense))} />
        <Kpi label="未对账笔数" value={(summary.unreconciled || 0) + ' 笔'} icon="clock" tone={summary.unreconciled ? 'warn' : undefined}
          foot={summary.unreconciled ? '可在余额调节表核对未达账项' : '当前筛选下全部已对账'} />
        <Kpi label="账户对账单余额" value={account ? money(account.statement_balance) : '—'} icon="scale"
          foot={account ? '账面余额 ' + money(account.book_balance) : ''} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-small erp-muted">银行账户</span>
            <Select size="sm" value={bankAccountId} onChange={(event) => setBankAccountId(event.target.value)} options={accountOptions} placeholder="选择账户" />
            <span className="erp-small erp-muted">会计期间</span>
            <Select size="sm" value={period} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} placeholder="选择期间" />
            <Button size="sm" icon="refresh" onClick={refreshAll}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {total} 条流水</span>}
      />

      <Tabs
        items={[
          { key: 'all', label: '全部流水' },
          { key: 'unrec', label: '未对账', count: tab === 'all' ? (summary.unreconciled || 0) : (tab === 'unrec' ? total : undefined) },
          { key: 'rec', label: '已对账' },
        ]}
        value={tab}
        onChange={setTab}
      />

      <DataTable
        dense
        columns={[
          { key: 'date', title: '日期', width: 98, render: (row) => date(row.date) },
          { key: 'summary', title: '摘要', width: 180, render: (row) => <span title={row.summary}>{row.summary || '—'}</span> },
          { key: 'counterparty', title: '对方单位', width: 160, render: (row) => row.counterparty || <span className="erp-dim">—</span> },
          { key: 'ref_no', title: '流水号', width: 130, render: (row) => row.ref_no || <span className="erp-dim">—</span> },
          { key: 'income', title: '收入', width: 120, align: 'right', render: (row) => Number(row.income) > 0 ? money(row.income) : <span className="erp-dim">—</span> },
          { key: 'expense', title: '支出', width: 120, align: 'right', render: (row) => Number(row.expense) > 0 ? money(row.expense) : <span className="erp-dim">—</span> },
          { key: 'balance', title: '对账单余额', width: 130, align: 'right', render: (row) => <b className="erp-num">{money(row.balance)}</b> },
          {
            key: 'reconciled', title: '对账状态', width: 90,
            render: (row) => row.reconciled ? <Badge tone="success" dot>已对账</Badge> : <Badge tone="amber" dot>未对账</Badge>,
          },
          {
            key: 'actions', title: '操作', width: 48, align: 'center',
            render: (row) => {
              if (!canOperate) return <RowActions items={[]} />
              return (
                <RowActions items={[{
                  key: 'reconcile',
                  icon: row.reconciled ? 'rotate-ccw' : 'check',
                  label: row.reconciled ? '取消对账' : '标记已对账',
                  disabled: busyId === row.id,
                  onClick: () => toggleReconcile(row),
                }]} />
              )
            },
          },
        ]}
        rows={rows}
        rowKey="id"
        loading={statementsQuery.loading}
        error={statementsQuery.error}
        batchActions={batchActions}
        summary={[
          { label: '收入合计', value: money(summary.income) },
          { label: '支出合计', value: money(summary.expense) },
          { label: '未对账', value: (summary.unreconciled || 0) + ' 笔' },
        ]}
        footer={total > 0 ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          />
        ) : null}
        emptyTitle={tab === 'unrec' ? '没有未对账流水' : tab === 'rec' ? '还没有已对账流水' : '本期没有银行流水'}
        emptyDescription={closed
          ? '该期间已结账，银行流水以结账时数据为准。'
          : '可通过「手工新增」录入单笔流水，或把银行导出的文本粘贴到「粘贴导入」。'}
        emptyAction={canOperate ? <Button size="sm" variant="primary" icon="upload" onClick={() => openModal('paste')}>粘贴导入流水</Button> : undefined}
      />

      <Modal
        open={Boolean(modalMode)}
        title={modalMode === 'manual' ? '手工新增银行流水' : '批量导入银行流水'}
        size="lg"
        onClose={closeModal}
        footer={(
          <>
            <Button variant="ghost" onClick={closeModal} disabled={saving}>取消</Button>
            {!canOperate ? null : modalMode === 'manual'
              ? <Button variant="primary" onClick={saveManual} busy={saving}>保存流水</Button>
              : (
                <Button variant="primary" onClick={savePaste} busy={saving} disabled={!parsed.rows.length || parsed.errors.length > 0}>
                  导入 {parsed.rows.length} 条
                </Button>
              )}
          </>
        )}
      >
        <div className="erp-row" style={{ marginBottom: 12 }}>
          <Segmented
            options={[{ value: 'manual', label: '手工录入' }, { value: 'paste', label: '粘贴导入' }]}
            value={modalMode}
            onChange={(value) => { setManualError(''); setModalMode(value) }}
          />
          <span className="erp-small erp-muted">导入到：{account ? account.name + '（' + account.account_no + '）' : '未选择账户'} · {periodLabelOf(period)}</span>
        </div>

        {modalMode === 'manual' ? (
          <>
            {manualError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{manualError}</div> : null}
            <FormGrid columns={2}>
              <Field label="日期" required>
                <Input type="date" value={manualForm.date} onChange={(event) => setManualForm({ ...manualForm, date: event.target.value })} />
              </Field>
              <Field label="摘要" required>
                <Input value={manualForm.summary} onChange={(event) => setManualForm({ ...manualForm, summary: event.target.value })} placeholder="例如：收到客户货款" />
              </Field>
              <Field label="收入" hint="与支出只能填写一项。">
                <Input type="number" className="is-num" min="0" step="0.01" value={manualForm.income}
                  onChange={(event) => setManualForm({ ...manualForm, income: event.target.value })} placeholder="0.00" />
              </Field>
              <Field label="支出" hint="与收入只能填写一项。">
                <Input type="number" className="is-num" min="0" step="0.01" value={manualForm.expense}
                  onChange={(event) => setManualForm({ ...manualForm, expense: event.target.value })} placeholder="0.00" />
              </Field>
              <Field label="对账单余额" hint="留空时由宿主按上一条余额滚动计算。">
                <Input type="number" className="is-num" step="0.01" value={manualForm.balance}
                  onChange={(event) => setManualForm({ ...manualForm, balance: event.target.value })} placeholder="留空自动累计" />
              </Field>
              <Field label="对方单位">
                <Input value={manualForm.counterparty} onChange={(event) => setManualForm({ ...manualForm, counterparty: event.target.value })} />
              </Field>
              <Field label="流水号">
                <Input value={manualForm.ref_no} onChange={(event) => setManualForm({ ...manualForm, ref_no: event.target.value })} />
              </Field>
            </FormGrid>
          </>
        ) : (
          <>
            <Field label="粘贴银行流水" hint="每行一列用 Tab 或逗号分隔：日期、摘要、收入、支出、余额（选填）、对方单位（选填）、流水号（选填）。日期支持 YYYY-MM-DD / YYYY/MM/DD。">
              <Textarea rows={9} value={pasteText} onChange={(event) => setPasteText(event.target.value)} placeholder={SAMPLE_TEXT} />
            </Field>
            <div className="erp-row" style={{ marginTop: 8, justifyContent: 'space-between' }}>
              <span className="erp-small erp-muted">已解析 {parsed.rows.length} 条；金额为 0 的一侧自动视为无发生额。</span>
              <Button size="xs" variant="link" onClick={() => setPasteText(SAMPLE_TEXT)}>填入示例格式</Button>
            </div>
            {parsed.errors.length ? (
              <div className="erp-warning-box is-danger" style={{ marginTop: 10, display: 'block' }}>
                <div style={{ marginBottom: 4 }}><Icon name="alert-circle" size={13} /> 有 {parsed.errors.length} 行无法解析：</div>
                {parsed.errors.slice(0, 4).map((message, index) => <div key={index} className="erp-small">{message}</div>)}
              </div>
            ) : null}
            {parsed.rows.length ? (
              <div style={{ marginTop: 10 }}>
                <DataTable
                  dense
                  rows={parsed.rows.slice(0, 6)}
                  rowKey={(row, index) => row.date + '-' + index}
                  columns={[
                    { key: 'date', title: '日期', width: 96 },
                    { key: 'summary', title: '摘要', width: 170 },
                    { key: 'income', title: '收入', align: 'right', render: (row) => Number(row.income) > 0 ? money(row.income) : <span className="erp-dim">—</span> },
                    { key: 'expense', title: '支出', align: 'right', render: (row) => Number(row.expense) > 0 ? money(row.expense) : <span className="erp-dim">—</span> },
                    { key: 'balance', title: '余额', align: 'right', render: (row) => row.balance === null ? <span className="erp-dim">自动</span> : money(row.balance) },
                  ]}
                />
                {parsed.rows.length > 6 ? <div className="erp-small erp-muted" style={{ marginTop: 6 }}>仅预览前 6 条，导入时提交全部 {parsed.rows.length} 条。</div> : null}
              </div>
            ) : null}
          </>
        )}
      </Modal>
    </div>
  )
}
