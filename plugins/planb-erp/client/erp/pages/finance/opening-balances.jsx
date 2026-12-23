/**
 * 期初余额：查看各期间期初借贷余额，并在账套启用期间录入/保存期初。
 *
 * 期初余额来自 opening_balances 快照：启用期间可直接按明细科目录入并整批保存，
 * 宿主负责校验借贷平衡；启用期间结账或已有过账凭证后页面转为只读，后续期间的
 * 期初由快照加已过账凭证推导。编辑与保存另需记账写权限，不满足时直接隐藏。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, EmptyState, ErrorBlock, Input, LoadingBlock, PageHeader, SearchInput,
  Section, Select, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, periodLabel } from '../../format.js'
import { FinanceReportActions } from '../../finance-report.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const CATEGORY_OPTIONS = ['资产', '负债', '权益', '成本', '收入', '费用'].map((value) => ({ value, label: value }))

function periodsOf(bootstrap, startPeriod) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  const options = rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月' + (row.status === 'closed' ? '（已结账）' : ''),
  }))
  // 启用期间可能不在已建期列表里（跨年或尚未建期），补一项保证默认可进入该期间
  if (startPeriod && !options.some((item) => item.value === startPeriod)) {
    options.unshift({ value: startPeriod, label: periodLabel(startPeriod) + '（启用期间）' })
  }
  return options
}

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

function parseAmount(value) {
  const raw = value === undefined || value === null ? '' : String(value).trim()
  if (raw === '') return 0
  const number = Number(raw)
  return Number.isFinite(number) ? number : NaN
}

function amountText(value) {
  return Math.abs(Number(value) || 0) < 0.005 ? '—' : money(value)
}

function draftOf(drafts, code) {
  return drafts[code] || { debit: '', credit: '' }
}

export default function OpeningBalancesPage() {
  const { bootstrap, currentPeriod, toast, confirm } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.accounting })
  const canWrite = canPermission(ACTION_PERMISSIONS.accounting)
  const company = (bootstrap && bootstrap.company) || {}
  const startPeriod = String(company.start_period || '')
  const periods = useMemo(() => periodsOf(bootstrap, startPeriod), [bootstrap, startPeriod])
  const [period, setPeriod] = useState('')
  const [editing, setEditing] = useState(false)
  const [drafts, setDrafts] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')
  const [showZero, setShowZero] = useState(false)

  useEffect(() => {
    setPeriod(startPeriod || currentPeriod || '')
  }, [startPeriod, currentPeriod])

  const query = useQuery('/accounting/opening-balances', { period }, { enabled: Boolean(period) })
  const data = query.data
  const rows = useMemo(() => (data && Array.isArray(data.rows) ? data.rows : []), [data])

  // 期间切换时丢弃未保存的草稿：不同期间的期初口径不同，残留草稿会误导录入
  useEffect(() => {
    setEditing(false)
    setDrafts({})
    setSaveError('')
  }, [period])

  const canEdit = Boolean(data && data.editable) && canWrite
  const filteredRows = useMemo(() => {
    const needle = keyword.trim().toLowerCase()
    return rows.filter((row) => {
      if (category && row.category !== category) return false
      if (!needle) return true
      return String(row.account_code).toLowerCase().includes(needle)
        || String(row.account_name || '').toLowerCase().includes(needle)
    })
  }, [rows, keyword, category])

  // 只读态默认只看有余额的科目，避免整表 80 多行空行；编辑态必须显示全部明细科目
  const displayRows = useMemo(() => {
    if (editing || showZero) return filteredRows
    return filteredRows.filter((row) => Math.abs(Number(row.debit) || 0) > 0.004 || Math.abs(Number(row.credit) || 0) > 0.004)
  }, [editing, showZero, filteredRows])

  const draftState = useMemo(() => {
    const state = { debit: 0, credit: 0, invalid: 0, errors: {} }
    if (!editing) return state
    for (const row of rows) {
      const draft = draftOf(drafts, row.account_code)
      const debit = parseAmount(draft.debit)
      const credit = parseAmount(draft.credit)
      let message = ''
      if (Number.isNaN(debit) || Number.isNaN(credit)) message = '金额必须是数字'
      else if (debit < 0 || credit < 0) message = '金额不能为负数'
      else if (debit > 0 && credit > 0) message = '借方和贷方不能同时有金额'
      if (message) {
        state.invalid += 1
        state.errors[row.account_code] = message
        continue
      }
      state.debit = round2(state.debit + debit)
      state.credit = round2(state.credit + credit)
    }
    return state
  }, [editing, rows, drafts])

  const totals = editing
    ? { debit: draftState.debit, credit: draftState.credit }
    : ((data && data.totals) || { debit: 0, credit: 0 })
  const difference = round2(totals.debit - totals.credit)
  const balanced = Math.abs(difference) < 0.01
  const hasFilters = Boolean(keyword.trim() || category)

  // 与宿主快照比对，用于取消编辑前确认是否真的改过；金额统一量化到分
  const serverSignature = useMemo(
    () => rows.map((row) => row.account_code + ':' + round2(row.debit) + ':' + round2(row.credit)).join('|'),
    [rows],
  )
  const draftSignature = useMemo(() => {
    if (!editing) return ''
    return rows.map((row) => {
      const draft = draftOf(drafts, row.account_code)
      const debit = parseAmount(draft.debit)
      const credit = parseAmount(draft.credit)
      return row.account_code + ':' + (Number.isNaN(debit) ? 'x' : round2(debit)) + ':' + (Number.isNaN(credit) ? 'x' : round2(credit))
    }).join('|')
  }, [editing, rows, drafts])
  const dirty = editing && draftSignature !== serverSignature

  const beginEdit = () => {
    if (!data || !data.editable || !canWrite) return
    const next = {}
    for (const row of rows) {
      next[row.account_code] = {
        debit: Number(row.debit) > 0 ? String(round2(row.debit)) : '',
        credit: Number(row.credit) > 0 ? String(round2(row.credit)) : '',
      }
    }
    setDrafts(next)
    setSaveError('')
    setEditing(true)
  }

  const setAmount = (code, side, value) => {
    setDrafts((previous) => {
      const current = { ...draftOf(previous, code), [side]: value }
      // 同一科目只允许一个方向：录入一侧金额时清空另一侧，保存时不会被宿主拒绝
      if (value !== '') current[side === 'debit' ? 'credit' : 'debit'] = ''
      return { ...previous, [code]: current }
    })
  }

  const cancelEdit = async () => {
    if (saving) return
    if (dirty) {
      const ok = await confirm({
        title: '放弃期初修改',
        description: '期初余额尚未保存，确定放弃本次修改吗？',
        confirmText: '放弃修改',
        danger: true,
      })
      if (!ok) return
    }
    setEditing(false)
    setDrafts({})
    setSaveError('')
  }

  const save = async () => {
    if (!data || !data.editable || !canWrite || saving) return
    if (draftState.invalid > 0) {
      setSaveError('存在未通过校验的明细行，请先修正金额。')
      return
    }
    if (!balanced) {
      setSaveError('期初借贷不平衡，不能保存。')
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      const payload = rows.map((row) => {
        const draft = draftOf(drafts, row.account_code)
        const debit = parseAmount(draft.debit)
        const credit = parseAmount(draft.credit)
        return {
          account_code: row.account_code,
          debit: Number.isNaN(debit) ? 0 : round2(debit),
          credit: Number.isNaN(credit) ? 0 : round2(credit),
        }
      })
      const result = await api.put('/accounting/opening-balances', { period, rows: payload })
      const nextTotals = (result && result.totals) || { debit: draftState.debit, credit: draftState.credit }
      setEditing(false)
      setDrafts({})
      query.reload()
      toast('期初余额已保存：借方 ' + money(nextTotals.debit) + ' / 贷方 ' + money(nextTotals.credit), 'success')
    } catch (error) {
      const message = error && error.message ? error.message : '保存期初余额失败'
      setSaveError(message)
      toast(message, 'danger')
    } finally {
      setSaving(false)
    }
  }

  const saveBlocked = draftState.invalid > 0 || !balanced
  const saveTitle = draftState.invalid > 0
    ? '存在未通过校验的明细行，不能保存'
    : !balanced ? '借贷不平衡，不能保存' : '保存并整批替换启用期间期初余额'

  const header = (
    <PageHeader
      title="期初余额"
      subtitle="新账套开账时按明细科目录入期初借贷余额；启用期间结账或出现已过账凭证后转为只读。"
      actions={editing && canEdit ? (
        <>
          <Button icon="x" onClick={cancelEdit} disabled={saving}>取消</Button>
          <Button
            icon="save"
            variant="primary"
            onClick={save}
            busy={saving}
            disabled={saveBlocked}
            title={saveTitle}
          >
            保存期初
          </Button>
        </>
      ) : (
        <>
          {canEdit && rows.length ? <Button icon="edit" variant="primary" onClick={beginEdit}>编辑期初</Button> : null}
          <Button icon="refresh" onClick={() => query.reload()} disabled={!period}>刷新</Button>
          <FinanceReportActions title="期初余额表" period={period} orientation="landscape" disabled={!data || !rows.length} />
        </>
      )}
    />
  )

  if (!periods.length) {
    return (
      <div>
        {header}
        <EmptyState icon="calendar" title="尚未设置会计期间" description="请先在系统设置 · 会计期间中创建期间，或执行开账初始化。" />
      </div>
    )
  }

  return (
    <div>
      {header}
      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">查看期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} size="sm" disabled={editing} />
            {startPeriod && period !== startPeriod ? (
              <Button size="sm" icon="calendar" onClick={() => setPeriod(startPeriod)}>回到启用期间</Button>
            ) : null}
            <span className="erp-toolbar-label">科目</span>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="筛选科目编码 / 名称" width={180} />
            <span className="erp-toolbar-label">类别</span>
            <Select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              options={CATEGORY_OPTIONS}
              placeholder="全部类别"
              size="sm"
            />
            {editing ? (
              <span className="erp-small erp-muted">编辑态显示全部启用明细科目</span>
            ) : (
              <label className="erp-check">
                <input type="checkbox" checked={showZero} onChange={(event) => setShowZero(event.target.checked)} />
                <span>显示零余额科目</span>
              </label>
            )}
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            {query.loading ? '正在刷新…' : displayRows.length + ' / ' + rows.length + ' 个明细科目'}
            {' · 启用期间：' + (startPeriod || '—')}
          </span>
        )}
      />
      {editing && canEdit ? (
        <div className="erp-warning-box is-info erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="info" size={14} />
          <span>编辑态：金额单位元，仅账套启用期间可录入；借方合计与贷方合计必须相等，保存后按期间整批替换期初快照，空白行按 0 处理。</span>
        </div>
      ) : canEdit ? (
        <div className="erp-warning-box is-info erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="info" size={14} />
          <span>启用期间尚未结账且没有已过账凭证，可点击「编辑期初」录入或调整期初余额。</span>
        </div>
      ) : data && data.editable && !canWrite ? (
        <div className="erp-warning-box is-warn erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无记账权限，期初编辑操作已隐藏，仅可查看与打印。</span>
        </div>
      ) : data && data.editable_reason ? (
        <div className="erp-warning-box is-warn erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>{data.editable_reason}</span>
        </div>
      ) : null}
      {saveError ? (
        <div className="erp-warning-box is-danger erp-no-print" style={{ marginBottom: 10 }}>
          <Icon name="alert-circle" size={14} />
          <span>{saveError}</span>
        </div>
      ) : null}
      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : null}
      {!data && !query.error ? <LoadingBlock label="正在读取期初余额…" rows={7} /> : null}
      {data && !rows.length ? (
        <EmptyState
          icon="layers"
          title="没有可用的明细科目"
          description="请先在基础资料 · 会计科目中维护启用状态的明细科目，再录入期初余额。"
        />
      ) : null}
      {data && rows.length ? (
        <>
          <div className="erp-row erp-no-print" style={{ margin: '2px 0 10px' }}>
            <Badge tone={balanced ? 'success' : 'danger'} dot>
              期初借贷{balanced ? '平衡' : '不平衡'}
            </Badge>
            <Badge tone="neutral">期初借方 {money(totals.debit)}</Badge>
            <Badge tone="neutral">期初贷方 {money(totals.credit)}</Badge>
            {editing ? <Badge tone="amber">编辑中 · 未保存</Badge> : null}
            {!editing && Math.abs(difference) >= 0.01 ? (
              <span className="erp-small" style={{ color: 'var(--danger)' }}>借贷差额 {money(difference)}</span>
            ) : null}
            <span className="erp-small erp-muted">期初快照：{data.snapshot || '—'}</span>
          </div>
          {!displayRows.length ? (
            <EmptyState
              icon={hasFilters ? 'filter' : 'layers'}
              title={hasFilters ? '没有匹配的明细科目' : '尚未录入期初余额'}
              description={hasFilters
                ? '调整科目关键字或类别筛选后再试。'
                : (canEdit
                  ? '账套启用期间还没有期初余额，点击「编辑期初」按明细科目录入，保存后自动进入试算平衡。'
                  : '该期间没有期初余额；只读期间仍可查看与打印。')}
              action={hasFilters ? (
                <Button size="sm" onClick={() => { setKeyword(''); setCategory('') }}>清除筛选</Button>
              ) : (canEdit ? (
                <Button size="sm" variant="primary" icon="edit" onClick={beginEdit}>编辑期初</Button>
              ) : null)}
            />
          ) : editing && canEdit ? (
            <Section
              title="期初余额录入"
              icon="edit"
              extra={<span className="erp-small erp-muted">{displayRows.length} 个明细科目 · 金额单位：元</span>}
            >
              <div className="erp-table-wrap">
                <table className="erp-table erp-voucher-lines">
                  <thead>
                    <tr>
                      <th style={{ width: 112, textAlign: 'left' }}>科目编码</th>
                      <th style={{ textAlign: 'left' }}>科目名称</th>
                      <th style={{ width: 64 }}>类别</th>
                      <th style={{ width: 48 }}>方向</th>
                      <th style={{ width: 150 }}>借方期初</th>
                      <th style={{ width: 150 }}>贷方期初</th>
                      <th style={{ width: 150, textAlign: 'left' }}>校验</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayRows.map((row) => {
                      const draft = draftOf(drafts, row.account_code)
                      const error = draftState.errors[row.account_code]
                      return (
                        <tr key={row.account_code}>
                          <td className="erp-num">{row.account_code}</td>
                          <td>{row.account_name}</td>
                          <td>{row.category}</td>
                          <td>{row.direction === 'credit' ? '贷' : '借'}</td>
                          <td>
                            <Input
                              className="is-num"
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              value={draft.debit}
                              onChange={(event) => setAmount(row.account_code, 'debit', event.target.value)}
                              placeholder="0.00"
                            />
                          </td>
                          <td>
                            <Input
                              className="is-num"
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              value={draft.credit}
                              onChange={(event) => setAmount(row.account_code, 'credit', event.target.value)}
                              placeholder="0.00"
                            />
                          </td>
                          <td>
                            {error
                              ? <span className="erp-small" style={{ color: 'var(--danger)' }}>{error}</span>
                              : <span className="erp-small erp-muted">—</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="erp-row" style={{ marginTop: 10, justifyContent: 'space-between' }}>
                <div className="erp-row">
                  <Badge tone={balanced ? 'success' : 'danger'} dot>{balanced ? '借贷平衡' : '借贷不平衡'}</Badge>
                  <span className="erp-small">借方合计 <b className="erp-num">{money(totals.debit)}</b></span>
                  <span className="erp-small">贷方合计 <b className="erp-num">{money(totals.credit)}</b></span>
                  <span className="erp-small">差额 <b className="erp-num" style={{ color: balanced ? 'var(--ink-2)' : 'var(--danger)' }}>{money(difference)}</b></span>
                  {draftState.invalid ? <span className="erp-small" style={{ color: 'var(--danger)' }}>{draftState.invalid} 行待修正</span> : null}
                </div>
                <div className="erp-row">
                  <Button icon="x" onClick={cancelEdit} disabled={saving}>取消</Button>
                  <Button
                    icon="save"
                    variant="primary"
                    onClick={save}
                    busy={saving}
                    disabled={saveBlocked}
                    title={saveTitle}
                  >
                    保存期初
                  </Button>
                </div>
              </div>
            </Section>
          ) : (
            <div className="erp-report-paper">
              <div className="erp-report-title">期初余额表</div>
              <div className="erp-report-meta">
                <span>编制单位：{company.name || '—'}</span>
                <span>{periodLabel(data.period)}</span>
                <span>单位：元</span>
              </div>
              <table className="erp-report-table">
                <thead>
                  <tr>
                    <th style={{ width: 110, textAlign: 'left' }}>科目编码</th>
                    <th style={{ textAlign: 'left' }}>科目名称</th>
                    <th style={{ width: 72 }}>类别</th>
                    <th style={{ width: 56 }}>方向</th>
                    <th style={{ width: 140 }}>期初借方余额</th>
                    <th style={{ width: 140 }}>期初贷方余额</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.map((row) => (
                    <tr key={row.account_code}>
                      <td className="erp-num">{row.account_code}</td>
                      <td>{row.account_name}</td>
                      <td>{row.category}</td>
                      <td>{row.direction === 'credit' ? '贷' : '借'}</td>
                      <td className="is-num">{amountText(row.debit)}</td>
                      <td className="is-num">{amountText(row.credit)}</td>
                    </tr>
                  ))}
                  <tr className="is-total">
                    <td colSpan={4}>合计</td>
                    <td className="is-num">{money(totals.debit)}</td>
                    <td className="is-num">{money(totals.credit)}</td>
                  </tr>
                </tbody>
              </table>
              <div className="erp-report-sign">
                <span>单位负责人：{company.legal_person || '—'}</span>
                <span>主管会计：—</span>
                <span>制表：系统</span>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
