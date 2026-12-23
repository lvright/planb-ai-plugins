/**
 * 凭证录入：凭证头 + 多行分录的记账凭证编辑，实时校验借贷平衡。
 *
 * 分录行支持科目选择（只列明细科目）、借贷金额、部门/客户/供应商/项目
 * 辅助核算与现金流量项目；保存走 /accounting/vouchers，保存后可继续审核、
 * 过账。从凭证查询页“复制/编辑”跳转时通过 sessionStorage 带入原凭证。
 * 保存与删除等写操作按权限、目标期间结账与凭证状态直接隐藏，只读场景保留查看。
 */
import React, { useEffect, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, ErrorBlock, Field, FormGrid, IconButton, Input, LoadingBlock, Modal,
  PageHeader, Section, Select, StatusBadge,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel, rmbUpper, today } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const VOUCHER_TYPES = [
  { value: '记', label: '记账凭证（记）' },
  { value: '收', label: '收款凭证（收）' },
  { value: '付', label: '付款凭证（付）' },
  { value: '转', label: '转账凭证（转）' },
]

const VOUCHER_WORDS = [
  { value: '记', label: '记' },
  { value: '收', label: '收' },
  { value: '付', label: '付' },
  { value: '转', label: '转' },
]

const AMOUNT_DIGITS = ['亿', '千', '百', '十', '万', '千', '百', '十', '元', '角', '分']

const SHORTCUTS = [
  ['Ctrl / ⌘ + Enter', '保存草稿'],
  ['Alt + A', '新增分录行'],
  ['Alt + ←', '删除末行分录'],
]

const EMPTY_AUX = {
  department_id: '', customer_id: '', supplier_id: '', project_id: '', cash_flow_item: '',
}

let lineSeq = 0

function blankLine(patch) {
  lineSeq += 1
  return {
    key: 'line-' + lineSeq,
    summary: '',
    account_code: '',
    debit: '',
    credit: '',
    department_id: '',
    customer_id: '',
    supplier_id: '',
    project_id: '',
    cash_flow_item: '',
    ...(patch || {}),
  }
}

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
}

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

function auxCount(line) {
  if (!line) return 0
  let count = 0
  for (const key of Object.keys(EMPTY_AUX)) {
    if (line[key]) count += 1
  }
  return count
}

export default function VoucherEntryPage() {
  const { bootstrap, currentPeriod, navigate, toast, confirm, currentUser } = useErp()
  const periods = periodsOf(bootstrap)
  const company = (bootstrap && bootstrap.company) || {}
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.accounting })
  const canWrite = canPermission(ACTION_PERMISSIONS.accounting)
  const [form, setForm] = useState(() => ({
    date: today(), type_code: '记', attachment_count: '0', summary: '',
  }))
  const [lines, setLines] = useState(() => [blankLine(), blankLine()])
  const [editingId, setEditingId] = useState(null)
  const [sourceNumber, setSourceNumber] = useState('')
  const [sourceStatus, setSourceStatus] = useState('')
  const [sourceKind, setSourceKind] = useState('manual')
  const [loadError, setLoadError] = useState('')
  const [loadingVoucher, setLoadingVoucher] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveResult, setSaveResult] = useState(null)
  const [busy, setBusy] = useState('')
  const [shortcutOpen, setShortcutOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [auxKey, setAuxKey] = useState(null)
  const [auxDraft, setAuxDraft] = useState(EMPTY_AUX)
  const loadedRef = useRef(false)

  const formPeriod = form.date ? String(form.date).slice(0, 7) : currentPeriod
  const accountsQuery = useQuery('/accounting/accounts', { period: formPeriod || currentPeriod })
  const cashFlowQuery = useQuery('/accounting/cash-flow-items')
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 1000 })
  const customersQuery = useQuery('/basedata/customers', { pageSize: 1000 })
  const suppliersQuery = useQuery('/basedata/suppliers', { pageSize: 1000 })
  const projectsQuery = useQuery('/basedata/projects', { pageSize: 1000 })
  const recentQuery = useQuery('/accounting/vouchers', { period: formPeriod || currentPeriod, pageSize: 6 }, { enabled: Boolean(formPeriod || currentPeriod) })

  const accounts = accountsQuery.data && Array.isArray(accountsQuery.data.rows) ? accountsQuery.data.rows : []
  const leafAccounts = accounts.filter((row) => row.is_leaf)
  const accountOptions = leafAccounts
    .slice()
    .sort((left, right) => String(left.code).localeCompare(String(right.code)))
    .map((row) => ({ value: row.code, label: row.code + ' ' + row.name }))
  const accountNameOf = (code) => {
    const found = accounts.find((row) => row.code === code)
    return found ? found.name : ''
  }
  const cashFlowOptions = (cashFlowQuery.data && Array.isArray(cashFlowQuery.data.rows) ? cashFlowQuery.data.rows : [])
    .map((row) => ({ value: row.code, label: row.code + ' ' + row.name }))
  const departmentOptions = (departmentsQuery.data && Array.isArray(departmentsQuery.data.rows) ? departmentsQuery.data.rows : [])
    .map((row) => ({ value: row.id, label: row.name }))
  const customerOptions = (customersQuery.data && Array.isArray(customersQuery.data.rows) ? customersQuery.data.rows : [])
    .map((row) => ({ value: row.id, label: row.code + ' ' + row.name }))
  const supplierOptions = (suppliersQuery.data && Array.isArray(suppliersQuery.data.rows) ? suppliersQuery.data.rows : [])
    .map((row) => ({ value: row.id, label: row.code + ' ' + row.name }))
  const projectOptions = (projectsQuery.data && Array.isArray(projectsQuery.data.rows) ? projectsQuery.data.rows : [])
    .map((row) => ({ value: row.id, label: row.code + ' ' + row.name }))
  const recentRows = recentQuery.data && Array.isArray(recentQuery.data.rows) ? recentQuery.data.rows : []
  const commonSummaries = []
  for (const item of recentRows) {
    const text = String(item.summary || '').trim()
    if (text && !commonSummaries.includes(text)) commonSummaries.push(text)
  }

  const periodRow = periods.find((item) => item.value === formPeriod)
  const closed = Boolean(periodRow && periodRow.status === 'closed')
  const readOnly = sourceStatus === 'audited' || sourceStatus === 'posted'
  const autoVoucher = sourceKind !== 'manual'
  const locked = closed || readOnly || !canWrite || autoVoucher
  // 写动作统一可见性：无权限、目标期间已结账、非草稿或自动凭证时不渲染保存 / 删除
  const canSave = canWrite && !closed && !readOnly && !autoVoucher
  const canDelete = canWrite && !closed && Boolean(editingId) && sourceStatus === 'draft' && !autoVoucher
  const saveBlockReason = !canWrite
    ? '当前账号没有记账权限，保存操作已隐藏。'
    : autoVoucher
      ? '自动凭证由业务单据或结转流程生成，不能在此修改。'
      : closed
        ? '当前凭证期间已结账，不能保存。'
        : '已审核或已过账凭证不能在录入页修改。'

  let debitTotal = 0
  let creditTotal = 0
  for (const line of lines) {
    debitTotal += Number(line.debit) || 0
    creditTotal += Number(line.credit) || 0
  }
  debitTotal = round2(debitTotal)
  creditTotal = round2(creditTotal)
  const difference = round2(debitTotal - creditTotal)
  const balanced = lines.length >= 2 && Math.abs(difference) < 0.005 && debitTotal > 0

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const updateLine = (key, patch) => {
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const setDebit = (key, value) => {
    updateLine(key, { debit: value, credit: value === '' ? undefined : '' })
  }
  const setCredit = (key, value) => {
    updateLine(key, { credit: value, debit: value === '' ? undefined : '' })
  }

  const setAccount = (key, code) => {
    const name = accountNameOf(code)
    setLines((prev) => prev.map((line) => {
      if (line.key !== key) return line
      return { ...line, account_code: code, summary: line.summary || name }
    }))
  }

  const addLine = () => {
    setLines((prev) => [...prev, blankLine()])
  }

  const removeLine = (key) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.key !== key)))
  }

  const openAux = (line) => {
    setAuxDraft({
      department_id: line.department_id || '',
      customer_id: line.customer_id || '',
      supplier_id: line.supplier_id || '',
      project_id: line.project_id || '',
      cash_flow_item: line.cash_flow_item || '',
    })
    setAuxKey(line.key)
  }

  const applyAux = () => {
    setLines((prev) => prev.map((line) => (line.key === auxKey ? { ...line, ...auxDraft } : line)))
    setAuxKey(null)
  }

  const resetForm = (result) => {
    setEditingId(null)
    setSourceNumber('')
    setSourceStatus('')
    setSourceKind('manual')
    setForm({ date: today(), type_code: '记', attachment_count: '0', summary: '' })
    setLines([blankLine(), blankLine()])
    setSaveError('')
    setSaveResult(result || null)
  }

  const saveAndNew = async () => {
    if (!canSave) { setSaveError(saveBlockReason); return }
    if (!balanced) { setSaveError('借贷不平衡或金额为零，不能保存凭证。'); return }
    const payload = buildPayload()
    if (!payload) return
    setBusy('draft-new')
    setSaveError('')
    try {
      const created = await api.post('/accounting/vouchers', editingId ? { ...payload, id: editingId } : payload)
      toast('凭证 ' + created.voucher.number + ' 已保存，继续录入下一张', 'success')
      recentQuery.reload()
      resetForm(null)
    } catch (error) {
      setSaveError(error.message || '保存凭证失败')
    } finally {
      setBusy('')
    }
  }

  const goAdjacent = (direction) => {
    const rows = recentRows
    if (!rows.length) return
    let index = rows.findIndex((row) => row.id === editingId)
    if (index < 0) index = direction > 0 ? -1 : 0
    const target = rows[index + direction]
    if (target) loadVoucher(target.id, 'edit')
  }

  const applyTemplate = (text) => {
    setForm((prev) => ({ ...prev, summary: text }))
    setLines((prev) => prev.map((line, index) => (index === 0 && !line.summary ? { ...line, summary: text } : line)))
    setTemplateOpen(false)
  }

  const setAmountDigit = (line, field, position, digit) => {
    const cents = Math.round((Number(line[field]) || 0) * 100)
    const chars = String(cents).padStart(11, '0').slice(-11).split('')
    chars[position] = digit && /\d/.test(digit) ? digit : '0'
    const next = Number(chars.join('')) / 100
    updateLine(line.key, { [field]: next ? next.toFixed(2) : '' })
    if (digit && /\d/.test(digit) && position < 10) {
      const nextCell = document.querySelector('[data-voucher-digit="' + field + '-' + line.key + '-' + (position + 1) + '"]')
      if (nextCell) nextCell.focus()
    }
  }

  const amountDigitAt = (value, position) => {
    const cents = Math.round((Number(value) || 0) * 100)
    if (!cents) return ''
    const chars = String(cents).padStart(11, '0').slice(-11)
    let first = 0
    while (first < chars.length - 1 && chars[first] === '0') first += 1
    return position < first ? '' : chars[position]
  }

  const fillFromVoucher = (voucher, mode) => {
    setSourceNumber(voucher.number || '')
    setSourceStatus(mode === 'edit' ? voucher.status : '')
    setSourceKind(mode === 'edit' ? (voucher.source || 'manual') : 'manual')
    setEditingId(mode === 'edit' ? voucher.id : null)
    setForm({
      date: mode === 'edit' ? voucher.date : today(),
      type_code: voucher.type_code || '记',
      attachment_count: String(voucher.attachment_count || 0),
      summary: voucher.summary || '',
    })
    const entries = Array.isArray(voucher.entries) ? voucher.entries : []
    setLines(entries.length
      ? entries.map((item) => blankLine({
        summary: item.summary || '',
        account_code: item.account_code || '',
        debit: Number(item.debit) ? String(item.debit) : '',
        credit: Number(item.credit) ? String(item.credit) : '',
        department_id: item.department_id || '',
        customer_id: item.customer_id || '',
        supplier_id: item.supplier_id || '',
        project_id: item.project_id || '',
        cash_flow_item: item.cash_flow_item || '',
      }))
      : [blankLine(), blankLine()])
  }

  const loadVoucher = async (id, mode) => {
    setLoadingVoucher(true)
    setLoadError('')
    try {
      const data = await api.get('/accounting/vouchers/' + id)
      if (!data || !data.voucher) throw new Error('凭证不存在。')
      fillFromVoucher(data.voucher, mode)
      if (mode === 'edit' && data.voucher.status !== 'draft') {
        setSaveError('该凭证当前为「' + (data.voucher.status === 'posted' ? '已过账' : '已审核') + '」状态，只能查看；如需修改请先反审核或反过账。')
      }
    } catch (error) {
      setLoadError(error.message || '读取凭证失败')
    } finally {
      setLoadingVoucher(false)
    }
  }

  useEffect(() => {
    if (loadedRef.current) return
    loadedRef.current = true
    let editId = 0
    let copyId = 0
    try {
      editId = Number(window.sessionStorage.getItem('planb-erp.voucher-edit') || 0)
      copyId = Number(window.sessionStorage.getItem('planb-erp.voucher-copy') || 0)
      window.sessionStorage.removeItem('planb-erp.voucher-edit')
      window.sessionStorage.removeItem('planb-erp.voucher-copy')
    } catch { /* 会话存储不可用时从空白凭证开始 */ }
    const id = editId || copyId
    if (!id) return
    loadVoucher(id, editId ? 'edit' : 'copy')
  }, [])

  const buildPayload = () => {
    const entries = []
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index]
      const code = String(line.account_code || '').trim()
      const debit = round2(line.debit)
      const credit = round2(line.credit)
      if (!code && debit === 0 && credit === 0) continue
      if (!code) {
        setSaveError('第 ' + (index + 1) + ' 行请选择会计科目。')
        return null
      }
      if (debit <= 0 && credit <= 0) {
        setSaveError('第 ' + (index + 1) + ' 行借贷金额不能同时为零。')
        return null
      }
      if (debit > 0 && credit > 0) {
        setSaveError('第 ' + (index + 1) + ' 行借贷金额不能同时填写。')
        return null
      }
      entries.push({
        summary: String(line.summary || '').trim() || form.summary || accountNameOf(code),
        account_code: code,
        debit,
        credit,
        department_id: line.department_id || null,
        customer_id: line.customer_id || null,
        supplier_id: line.supplier_id || null,
        project_id: line.project_id || null,
        cash_flow_item: line.cash_flow_item || '',
      })
    }
    if (entries.length < 2) {
      setSaveError('凭证至少需要两条分录。')
      return null
    }
    if (Math.abs(difference) > 0.004 || debitTotal === 0) {
      setSaveError('借贷不平衡：借方 ' + debitTotal.toFixed(2) + '，贷方 ' + creditTotal.toFixed(2) + '。')
      return null
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(form.date || ''))) {
      setSaveError('请填写正确的凭证日期。')
      return null
    }
    const summary = String(form.summary || '').trim() || entries[0].summary
    if (!summary) {
      setSaveError('请填写凭证摘要。')
      return null
    }
    return {
      date: form.date,
      period: String(form.date).slice(0, 7),
      type_code: form.type_code || '记',
      attachment_count: Number(form.attachment_count) || 0,
      summary,
      entries,
    }
  }

  const saveVoucher = async (mode) => {
    if (!canSave) { setSaveError(saveBlockReason); return }
    if (!balanced) {
      setSaveError('借贷不平衡或金额为零，不能保存凭证。')
      return
    }
    const payload = buildPayload()
    if (!payload) return
    setBusy(mode)
    setSaveError('')
    setSaveResult(null)
    try {
      const created = await api.post('/accounting/vouchers', editingId ? { ...payload, id: editingId } : payload)
      let voucher = created.voucher
      if (mode !== 'draft') {
        const audited = await api.post('/accounting/vouchers/' + voucher.id + '/audit', { auditor: '财务主管' })
        voucher = audited.voucher
      }
      if (mode === 'posted') {
        const posted = await api.post('/accounting/vouchers/' + voucher.id + '/post', {})
        voucher = posted.voucher
      }
      const label = mode === 'draft' ? '草稿' : mode === 'audited' ? '已审核' : '已过账'
      toast('凭证 ' + voucher.number + ' 已保存为' + label, 'success')
      accountsQuery.reload()
      recentQuery.reload()
      if (mode === 'draft') {
        setEditingId(voucher.id)
        setSourceNumber(voucher.number)
        setSourceStatus('draft')
        setSaveResult(voucher)
      } else {
        resetForm(voucher)
      }
    } catch (error) {
      setSaveError(error.message || '保存凭证失败')
    } finally {
      setBusy('')
    }
  }

  const deleteVoucher = async () => {
    if (!canDelete) return
    const ok = await confirm({
      title: '删除凭证',
      description: '确定删除草稿凭证 ' + (sourceNumber || '') + ' 吗？删除后不可恢复。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    setBusy('delete')
    try {
      await api.del('/accounting/vouchers/' + editingId)
      toast('凭证 ' + (sourceNumber || '') + ' 已删除', 'success')
      resetForm(null)
      recentQuery.reload()
    } catch (error) {
      setSaveError(error.message || '删除凭证失败')
    } finally {
      setBusy('')
    }
  }

  useEffect(() => {
    if (!moreOpen && !templateOpen) return undefined
    const onDown = (event) => {
      if (event.target && event.target.closest && event.target.closest('.erp-voucher-entry-menu-wrap')) return
      setMoreOpen(false)
      setTemplateOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    return () => window.removeEventListener('mousedown', onDown)
  }, [moreOpen, templateOpen])

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault()
        if (canSave) saveVoucher('draft')
        return
      }
      if (event.altKey && (event.key === 'a' || event.key === 'A') && !typing) {
        event.preventDefault()
        addLine()
        return
      }
      if (event.altKey && event.key === 'ArrowLeft' && !typing) {
        event.preventDefault()
        setLines((prev) => (prev.length <= 1 ? prev : prev.slice(0, -1)))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const auxLine = auxKey ? lines.find((line) => line.key === auxKey) : null

  const voucherTitle = ({ '记': '记账凭证', '收': '收款凭证', '付': '付款凭证', '转': '转账凭证' })[form.type_code] || '记账凭证'

  if (loadingVoucher) {
    return (
      <div className="erp-voucher-entry-page">
        <div className="erp-voucher-entry-sheet"><LoadingBlock label="正在读取凭证…" rows={6} /></div>
      </div>
    )
  }

  const recentIndex = recentRows.findIndex((row) => row.id === editingId)
  const canPrev = recentRows.length > 0 && (recentIndex > 0 || (recentIndex < 0 && recentRows.length > 0))
  const canNext = recentRows.length > 0 && (recentIndex < 0 || recentIndex < recentRows.length - 1)
  const owner = (currentUser && (currentUser.display_name || currentUser.username)) || '—'
  const sequenceNo = sourceNumber ? (String(sourceNumber).match(/(\d+)$/) || [])[1] || sourceNumber : ''

  const amountCells = (line, field) => (
    <td colSpan={11} className={'erp-voucher-amount-group' + (locked ? ' is-locked' : '')}>
      <div className="erp-voucher-digit-grid" aria-hidden="true">
        {AMOUNT_DIGITS.map((label, position) => (
          <span key={position} className={'erp-voucher-digit' + (label === '元' ? ' is-yuan' : label === '万' ? ' is-wan' : '')}>
            {amountDigitAt(line[field], position)}
          </span>
        ))}
      </div>
      <input
        className="erp-voucher-amount-native"
        value={line[field] === undefined || line[field] === null ? '' : line[field]}
        onChange={(event) => (field === 'debit' ? setDebit(line.key, event.target.value) : setCredit(line.key, event.target.value))}
        disabled={locked}
        inputMode="decimal"
        aria-label={field === 'debit' ? '借方金额' : '贷方金额'}
        placeholder=""
      />
    </td>
  )

  return (
    <>
      <div className="erp-voucher-entry-page">
        <h1 className="erp-page-title erp-voucher-hidden-title">凭证录入</h1>
        {loadError ? <ErrorBlock error={loadError} /> : null}
        {closed ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 8 }}>
            <Icon name="lock" size={14} />
            <span>{periodLabel(formPeriod)} 已结账，凭证只读；请先反结账或选择其他日期。</span>
          </div>
        ) : null}
        {readOnly ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 8 }}>
            <Icon name="alert-triangle" size={14} />
            <span>该凭证为{sourceStatus === 'posted' ? '已过账' : '已审核'}状态，只读；如需修改请先在凭证查询页反审核或反过账。</span>
          </div>
        ) : null}
        {!canWrite ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 8 }}>
            <Icon name="lock" size={14} />
            <span>当前账号没有记账权限，保存与删除等写操作已隐藏，仅可查看凭证。</span>
          </div>
        ) : null}
        {autoVoucher ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 8 }}>
            <Icon name="lock" size={14} />
            <span>自动凭证由业务单据或结转流程生成，只读；如需调整请回到来源业务单据或反结账处理。</span>
          </div>
        ) : null}
        {saveError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 8 }}>
            <Icon name="alert-circle" size={14} />
            <span>{saveError}</span>
          </div>
        ) : null}
        {saveResult ? (
          <div className="erp-warning-box is-info" style={{ marginBottom: 8, alignItems: 'center' }}>
            <Icon name="check-circle" size={14} />
            <span style={{ flex: 1 }}>凭证 <b>{saveResult.number}</b> 已保存（{saveResult.status === 'draft' ? '草稿' : saveResult.status === 'audited' ? '已审核' : '已过账'}）。</span>
            <Button size="sm" variant="outline" icon="receipt" onClick={() => navigate('vouchers')}>凭证查询</Button>
          </div>
        ) : null}

        <div className="erp-voucher-entry-sheet">
          <div className="erp-voucher-entry-title">{voucherTitle}</div>

          <div className="erp-voucher-entry-toolbar">
            <div className="erp-voucher-entry-tools">
              {canSave ? <Button size="sm" variant="primary" icon="plus" onClick={saveAndNew} busy={busy === 'draft-new'} disabled={!balanced}>保存并新增</Button> : null}
              {canSave ? <Button size="sm" variant="primary" icon="save" onClick={() => saveVoucher('draft')} busy={busy === 'draft'} disabled={!balanced}>保存</Button> : null}
              <Button size="sm" variant="secondary" icon="command" onClick={() => setShortcutOpen(true)}>快捷键</Button>
              <div className="erp-voucher-entry-menu-wrap">
                <Button size="sm" variant="secondary" icon="file-text" className="erp-voucher-template-btn" onClick={() => setTemplateOpen((value) => !value)}>模板 <Icon name="chevron-down" size={11} /></Button>
                {templateOpen ? (
                  <div className="erp-voucher-entry-menu">
                    <div className="erp-voucher-entry-menu-title">摘要模板</div>
                    {commonSummaries.length ? commonSummaries.slice(0, 10).map((text) => (
                      <button key={text} type="button" className="erp-voucher-entry-menu-item" onClick={() => applyTemplate(text)}>{text}</button>
                    )) : <div className="erp-voucher-entry-menu-empty">当前期间还没有可参考的摘要。</div>}
                  </div>
                ) : null}
              </div>
              <div className="erp-voucher-entry-menu-wrap">
                <Button size="sm" variant="secondary" icon="more-horizontal" onClick={() => setMoreOpen((value) => !value)}>更多</Button>
                {moreOpen ? (
                  <div className="erp-voucher-entry-menu">
                    {canSave ? <button type="button" className="erp-voucher-entry-menu-item" disabled={!balanced} onClick={() => { setMoreOpen(false); saveVoucher('audited') }}>保存并审核</button> : null}
                    {canSave ? <button type="button" className="erp-voucher-entry-menu-item" disabled={!balanced} onClick={() => { setMoreOpen(false); saveVoucher('posted') }}>保存并过账</button> : null}
                    {canWrite ? <button type="button" className="erp-voucher-entry-menu-item" disabled={Boolean(busy)} onClick={() => { setMoreOpen(false); resetForm(null) }}>新增空白凭证</button> : null}
                    <button type="button" className="erp-voucher-entry-menu-item" onClick={() => { setMoreOpen(false); navigate('vouchers') }}>凭证查询</button>
                    {canDelete ? <button type="button" className="erp-voucher-entry-menu-item is-danger" disabled={Boolean(busy)} onClick={() => { setMoreOpen(false); deleteVoucher() }}>删除当前凭证</button> : null}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="erp-voucher-entry-nav">
              {sourceStatus ? <Badge tone={sourceStatus === 'posted' ? 'success' : sourceStatus === 'audited' ? 'amber' : 'neutral'}>{sourceStatus === 'draft' ? '草稿' : sourceStatus === 'audited' ? '已审核' : '已过账'}</Badge> : null}
              <button type="button" className="erp-voucher-page-arrow" title="上一张凭证" aria-label="上一张凭证" disabled={!canPrev || Boolean(busy)} onClick={() => goAdjacent(-1)}><Icon name="chevron-left" size={16} /></button>
              <button type="button" className="erp-voucher-page-arrow" title="下一张凭证" aria-label="下一张凭证" disabled={!canNext || Boolean(busy)} onClick={() => goAdjacent(1)}><Icon name="chevron-right" size={16} /></button>
            </div>
          </div>

          <div className="erp-voucher-entry-meta">
            <Select className="erp-voucher-word-select" value={form.type_code} onChange={(event) => setField('type_code', event.target.value)} options={VOUCHER_WORDS} disabled={locked} ariaLabel="凭证字" />
            <span className="erp-voucher-number">{sequenceNo || '新凭证'}</span>
            {sequenceNo ? <span className="erp-voucher-meta-sep">号</span> : null}
            <label className="erp-voucher-date">日期：<Input type="date" value={form.date} onChange={(event) => setField('date', event.target.value)} disabled={locked} /></label>
            <span className="erp-voucher-entry-hint">按回车键或 Tab 键能快速选择单元格</span>
            <span className="erp-voucher-attach"><span>附单据</span><Input type="number" min="0" value={form.attachment_count} onChange={(event) => setField('attachment_count', event.target.value)} disabled={locked} /><span>张</span><Icon name="paperclip" size={13} /></span>
          </div>

          <div className="erp-voucher-entry-table-wrap">
          <table className="erp-voucher-entry-table">
            <colgroup>
              <col style={{ width: 44 }} />
              <col style={{ width: '26%' }} />
              <col style={{ width: '24%' }} />
              {AMOUNT_DIGITS.map((label, index) => <col key={'d' + index} style={{ width: 16 }} />)}
              {AMOUNT_DIGITS.map((label, index) => <col key={'c' + index} style={{ width: 16 }} />)}
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2} className="erp-voucher-th-index">#</th>
                <th rowSpan={2} className="erp-voucher-th-summary">摘要 <Icon name="edit" size={12} /></th>
                <th rowSpan={2}>会计科目</th>
                <th colSpan={11}>借方金额</th>
                <th colSpan={11}>贷方金额</th>
              </tr>
              <tr>
                {AMOUNT_DIGITS.map((label, index) => <th key={'dh' + index} className="erp-voucher-digit-head">{label}</th>)}
                {AMOUNT_DIGITS.map((label, index) => <th key={'ch' + index} className="erp-voucher-digit-head">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => {
                const count = auxCount(line)
                return (
                  <tr key={line.key}>
                    <td className="erp-voucher-row-index">
                      <span>{index + 1}</span>
                      {!locked && lines.length > 1 ? (
                        <button type="button" className="erp-voucher-row-remove" title={'删除第 ' + (index + 1) + ' 行'} aria-label={'删除第 ' + (index + 1) + ' 行'} onClick={() => removeLine(line.key)}><Icon name="x" size={11} /></button>
                      ) : null}
                    </td>
                    <td className="erp-voucher-summary-cell">
                      <Input
                        value={line.summary}
                        onChange={(event) => updateLine(line.key, { summary: event.target.value })}
                        placeholder={form.summary || '摘要'}
                        disabled={locked}
                        ariaLabel="分录摘要"
                      />
                    </td>
                    <td className="erp-voucher-account-cell">
                      <Select
                        value={line.account_code}
                        onChange={(event) => setAccount(line.key, event.target.value)}
                        options={accountOptions}
                        placeholder={accountsQuery.loading ? '加载科目…' : '选择科目'}
                        disabled={locked}
                        ariaLabel="会计科目"
                      />
                      <button type="button" className={'erp-voucher-aux-link' + (count ? ' is-on' : '')} onClick={() => openAux(line)} disabled={locked} title="辅助核算与现金流量项目">辅助{count ? count : ''}</button>
                    </td>
                    {amountCells(line, 'debit')}
                    {amountCells(line, 'credit')}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="erp-voucher-entry-total">
                <td colSpan={3}>合计：{rmbUpper(debitTotal)}</td>
                <td colSpan={11}>借方 {money(debitTotal)}</td>
                <td colSpan={11} className={balanced ? 'is-balanced' : 'is-unbalanced'}>贷方 {money(creditTotal)}{balanced ? ' · 已平衡' : ' · 差额 ' + money(difference)}</td>
              </tr>
            </tfoot>
          </table>
          </div>

          <div className="erp-voucher-entry-under">
            <button type="button" className="erp-voucher-addline" onClick={addLine} disabled={locked}><Icon name="plus" size={12} /> 新增分录</button>
            <span className="erp-small erp-muted">{lines.length} 行 · 明细科目 {leafAccounts.length} 个</span>
          </div>

          <div className="erp-voucher-entry-foot">
            <div className="erp-voucher-maker">制单人：<span>{owner}</span> <Icon name="edit" size={13} /></div>
            <div className="erp-voucher-entry-foot-actions">
              {canSave ? <Button size="sm" variant="primary" onClick={saveAndNew} busy={busy === 'draft-new'} disabled={!balanced}>保存并新增</Button> : null}
              {canSave ? <Button size="sm" variant="primary" onClick={() => saveVoucher('draft')} busy={busy === 'draft'} disabled={!balanced}>保存</Button> : null}
              <Button size="sm" variant="secondary" onClick={() => resetForm(null)} disabled={Boolean(busy)}>清除</Button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={shortcutOpen}
        title="快捷键"
        size="sm"
        onClose={() => setShortcutOpen(false)}
        footer={<Button variant="ghost" onClick={() => setShortcutOpen(false)}>关闭</Button>}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {SHORTCUTS.map((item) => (
            <div className="erp-list-row" key={item[0]}>
              <div className="erp-list-main"><b>{item[0]}</b></div>
              <span className="erp-small erp-muted">{item[1]}</span>
            </div>
          ))}
        </div>
        <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
          <Icon name="info" size={14} />
          <span>不平衡时保存按钮禁用；无权限、期间已结账或非草稿时保存按钮隐藏。保存草稿后可继续编辑，审核/过账后只读。金额单元格可直接输入完整金额，自动按亿至分对齐。</span>
        </div>
      </Modal>

      <Modal
        open={Boolean(auxLine)}
        title="辅助核算与现金流量项目"
        size="sm"
        onClose={() => setAuxKey(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setAuxDraft(EMPTY_AUX)}>清空</Button>
            <span style={{ flex: 1 }} />
            <Button variant="ghost" onClick={() => setAuxKey(null)}>取消</Button>
            <Button variant="primary" onClick={applyAux}>确定</Button>
          </>
        )}
      >
        {auxLine ? (
          <div>
            <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
              第 {lines.findIndex((line) => line.key === auxLine.key) + 1} 行 · {auxLine.account_code ? auxLine.account_code + ' ' + accountNameOf(auxLine.account_code) : '未选择科目'}
            </div>
            <FormGrid columns={2}>
              <Field label="部门">
                <Select value={auxDraft.department_id} onChange={(event) => setAuxDraft({ ...auxDraft, department_id: event.target.value })} options={departmentOptions} placeholder="不指定" />
              </Field>
              <Field label="项目">
                <Select value={auxDraft.project_id} onChange={(event) => setAuxDraft({ ...auxDraft, project_id: event.target.value })} options={projectOptions} placeholder="不指定" />
              </Field>
              <Field label="客户">
                <Select value={auxDraft.customer_id} onChange={(event) => setAuxDraft({ ...auxDraft, customer_id: event.target.value })} searchable searchPlaceholder="搜索客户名称或编码" options={customerOptions} placeholder="不指定" />
              </Field>
              <Field label="供应商">
                <Select value={auxDraft.supplier_id} onChange={(event) => setAuxDraft({ ...auxDraft, supplier_id: event.target.value })} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="不指定" />
              </Field>
              <Field label="现金流量项目" span={2} hint="仅现金类科目的分录需要指定，用于生成现金流量表">
                <Select value={auxDraft.cash_flow_item} onChange={(event) => setAuxDraft({ ...auxDraft, cash_flow_item: event.target.value })} options={cashFlowOptions} placeholder="不指定" />
              </Field>
            </FormGrid>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
