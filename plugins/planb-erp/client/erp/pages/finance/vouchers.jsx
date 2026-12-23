/**
 * 凭证查询：按期间、状态、凭证字与关键词筛选凭证，查看打印版式并做审核/过账操作。
 *
 * 写操作按状态、期间结账、权限与凭证来源统一判定：不满足条件时直接不渲染按钮，
 * 只保留查看、复制与打印等只读动作。
 * 从明细账、结转等页面跳来时通过 sessionStorage 带上凭证字号与期间，
 * 打开列表后自动定位。
 */
import React, { useEffect, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, LoadingBlock, PageHeader,
  Pagination, RowActions, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import VoucherPaper from './voucher-paper.jsx'
import { date, money, periodLabel, rmbUpper, statusLabel } from '../../format.js'
import { downloadFinanceXlsx } from '../../finance-excel.js'
import { isolatePrintArea } from '../../doc-print.jsx'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const TYPE_OPTIONS = [
  { value: '记', label: '记账凭证' },
  { value: '收', label: '收款凭证' },
  { value: '付', label: '付款凭证' },
  { value: '转', label: '转账凭证' },
]

const STATUS_OPTIONS = [
  { value: 'draft', label: '草稿' },
  { value: 'audited', label: '已审核' },
  { value: 'posted', label: '已过账' },
]

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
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

function periodOf(voucher) {
  if (!voucher) return ''
  if (voucher.period) return voucher.period
  return String(voucher.date || '').slice(0, 7)
}

export default function VouchersPage() {
  const { bootstrap, currentPeriod, navigate, toast, confirm } = useErp()
  const periods = periodsOf(bootstrap)
  const company = (bootstrap && bootstrap.company) || {}
  const isClosed = (periodValue) => {
    const row = periods.find((item) => item.value === periodValue)
    return Boolean(row && row.status === 'closed')
  }
  // 手工凭证才允许凭证级写操作；自动凭证由业务单据或结转流程维护
  const isManualRow = (row) => Boolean(row) && (!row.source || row.source === 'manual')
  const { allow, canPermission } = useActionGate({
    permission: ACTION_PERMISSIONS.accounting,
    closedOf: (row) => isClosed(periodOf(row)),
  })
  const canWrite = canPermission(ACTION_PERMISSIONS.accounting)
  const [period, setPeriod] = useState(currentPeriod || '')
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [actionBusy, setActionBusy] = useState('')
  const [printData, setPrintData] = useState(null)
  const search = useDebounced(keyword)
  const listQuery = useQuery('/accounting/vouchers', { period, status, type, q: search, page, pageSize })
  const rows = listQuery.data && Array.isArray(listQuery.data.rows) ? listQuery.data.rows : []
  const summary = listQuery.data ? listQuery.data.summary : null
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0

  useEffect(() => {
    let savedKeyword = ''
    let savedPeriod = ''
    try {
      savedKeyword = window.sessionStorage.getItem('planb-erp.voucher-keyword') || ''
      savedPeriod = window.sessionStorage.getItem('planb-erp.voucher-period') || ''
      window.sessionStorage.removeItem('planb-erp.voucher-keyword')
      window.sessionStorage.removeItem('planb-erp.voucher-period')
    } catch { /* 会话存储不可用时使用默认筛选 */ }
    if (savedKeyword) setKeyword(savedKeyword)
    if (savedPeriod) setPeriod(savedPeriod)
  }, [currentPeriod])

  const resetPage = (updater) => { updater(); setPage(1) }
  const currentClosed = isClosed(period)

  const openDetail = async (row) => {
    setDrawerOpen(true)
    setDetail(null)
    setDetailError('')
    setDetailLoading(true)
    try {
      const data = await api.get('/accounting/vouchers/' + row.id)
      setDetail(data.voucher)
    } catch (error) {
      setDetailError(error.message || '读取凭证失败')
    } finally {
      setDetailLoading(false)
    }
  }

  useFocusDetail('vouchers', (id) => { void openDetail({ id }) })

  const closeDrawer = () => {
    if (actionBusy) return
    setDrawerOpen(false)
    setDetail(null)
    setDetailError('')
  }

  const editVoucher = (voucher) => {
    if (!voucher) return
    try {
      window.sessionStorage.setItem('planb-erp.voucher-edit', String(voucher.id))
      window.sessionStorage.removeItem('planb-erp.voucher-copy')
    } catch { /* 忽略存储异常 */ }
    navigate('voucher-entry')
  }

  const copyVoucher = (voucher) => {
    if (!voucher) return
    try {
      window.sessionStorage.setItem('planb-erp.voucher-copy', String(voucher.id))
      window.sessionStorage.removeItem('planb-erp.voucher-edit')
    } catch { /* 忽略存储异常 */ }
    navigate('voucher-entry')
    toast('已带入 ' + voucher.number + ' 的分录，可修改后保存为新凭证', 'success')
  }

  const runAction = async (voucher, kind) => {
    if (!voucher) return
    const titleMap = {
      audit: '审核凭证', unaudit: '取消审核', post: '凭证过账', unpost: '反过账',
    }
    const descriptionMap = {
      audit: '审核凭证 ' + voucher.number + '，审核后可以过账。',
      unaudit: '取消审核凭证 ' + voucher.number + '，凭证会回到草稿状态。',
      post: '凭证 ' + voucher.number + ' 过账后将进入账簿与报表，反过账会从账簿撤回。',
      unpost: '反过账凭证 ' + voucher.number + '，会从账簿与报表撤回，回到已审核状态。',
    }
    const ok = await confirm({
      title: titleMap[kind] || '确认操作',
      description: descriptionMap[kind] || '',
      confirmText: titleMap[kind] || '确认',
      danger: kind === 'unpost',
    })
    if (!ok) return
    setActionBusy(kind)
    try {
      const data = await api.post('/accounting/vouchers/' + voucher.id + '/' + kind, { auditor: '财务主管' })
      setDetail(data.voucher)
      toast(titleMap[kind] + ' ' + voucher.number + ' 成功', 'success')
      listQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    } finally {
      setActionBusy('')
    }
  }

  const removeVoucher = async (voucher) => {
    if (!voucher) return
    const ok = await confirm({
      title: '删除凭证',
      description: '确定删除草稿凭证 ' + voucher.number + ' 吗？删除后凭证号不会回收。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    setActionBusy('delete')
    try {
      await api.del('/accounting/vouchers/' + voucher.id)
      toast('凭证 ' + voucher.number + ' 已删除', 'success')
      closeDrawer()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    } finally {
      setActionBusy('')
    }
  }

  // 批量审核/过账复用宿主的批量接口（逐条返回成功与失败原因），删除草稿逐张调用删除接口；
  // 已结账期间的凭证不进入批量动作，避免宿主期间校验失败。
  const runBatch = async (kind, rowsToRun) => {
    if (!rowsToRun.length) return
    const labelMap = { audit: '审核', post: '过账', delete: '删除' }
    const label = labelMap[kind] || '处理'
    const ok = await confirm({
      title: '批量' + label + '凭证',
      description: '将对选中的 ' + rowsToRun.length + ' 张凭证执行「批量' + label + '」' +
        (kind === 'delete' ? '；删除后凭证号不会回收。' : '；服务端会逐张返回处理结果。'),
      confirmText: '批量' + label,
      danger: kind === 'delete',
    })
    if (!ok) return
    setActionBusy('batch-' + kind)
    let success = 0
    const failures = []
    if (kind === 'audit' || kind === 'post') {
      const ids = rowsToRun.map((row) => row.id)
      try {
        const data = await api.post('/accounting/vouchers/batch-' + kind, kind === 'audit' ? { ids, auditor: '财务主管' } : { ids })
        success = Number(data.processed) || 0
        for (const item of (Array.isArray(data.failed) ? data.failed : [])) failures.push('凭证 #' + item.id + '：' + item.error)
      } catch (error) {
        failures.push(error.message || '批量' + label + '失败')
      }
    } else {
      for (const row of rowsToRun) {
        try {
          await api.del('/accounting/vouchers/' + row.id)
          success += 1
        } catch (error) {
          failures.push(row.number + '：' + (error.message || '删除失败'))
        }
      }
    }
    setActionBusy('')
    toast(success ? '批量' + label + '完成 ' + success + ' 张' : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
  }

  const batchActions = (selectedRows, helpers) => {
    if (!canWrite) return []
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const openRows = list.filter((row) => isManualRow(row) && !isClosed(periodOf(row)))
    const drafts = openRows.filter((row) => row.status === 'draft')
    const audited = openRows.filter((row) => row.status === 'audited')
    const busy = Boolean(actionBusy)
    const items = []
    if (drafts.length) items.push({ key: 'audit', label: '批量审核 (' + drafts.length + ')', disabled: busy, onClick: async () => { await runBatch('audit', drafts); helpers.clear() } })
    if (audited.length) items.push({ key: 'post', label: '批量过账 (' + audited.length + ')', disabled: busy, onClick: async () => { await runBatch('post', audited); helpers.clear() } })
    if (drafts.length) items.push({ key: 'delete', label: '批量删除草稿 (' + drafts.length + ')', danger: true, disabled: busy, onClick: async () => { await runBatch('delete', drafts); helpers.clear() } })
    return items
  }

  const printVoucher = (voucher) => {
    setPrintData(voucher)
    setTimeout(() => {
      if (typeof window === 'undefined' || typeof window.print !== 'function') {
        setPrintData(null)
        return
      }
      const area = document.querySelector('.erp-voucher-print-area')
      const restore = isolatePrintArea(area)
      let restored = false
      let timer = null
      const finish = () => {
        if (restored) return
        restored = true
        if (timer) clearTimeout(timer)
        window.removeEventListener('afterprint', finish)
        window.removeEventListener('focus', onFocus)
        restore()
        setPrintData(null)
      }
      const onFocus = () => { setTimeout(finish, 1200) }
      timer = setTimeout(finish, 60000)
      window.addEventListener('afterprint', finish)
      window.addEventListener('focus', onFocus)
      try {
        window.print()
      } catch (error) {
        finish()
      }
    }, 80)
  }

  const exportCsv = async () => {
    try {
      const data = await api.get('/accounting/vouchers', { period, status, type, q: search, page: 1, pageSize: 500 })
      const list = Array.isArray(data.rows) ? data.rows : []
      const model = {
        title: '凭证列表',
        company: company.name || company.short_name || '',
        period: period || '全部期间',
        unit: '元',
        orientation: 'landscape',
        filename: '凭证列表-' + (period || '全部'),
        metaLines: [
          '编制单位：' + (company.name || company.short_name || '—'),
          '期间：' + (period || '全部期间'),
          '状态：' + (status || '全部') + ' · 凭证字：' + (type || '全部'),
          '打印日期：' + new Date().toISOString().slice(0, 10),
        ],
        tables: [{
          headers: ['凭证字号', '日期', '凭证类型', '摘要', '分录数', '金额', '制单', '审核', '状态'],
          rows: list.map((row) => ({
            cells: [
              { text: row.number || '' },
              { text: row.date || '' },
              { text: row.type_name || '' },
              { text: row.summary || '' },
              { text: String(row.entry_count || 0), numeric: true, value: Number(row.entry_count || 0), format: 'qty' },
              { text: money(row.amount || 0), numeric: true, value: Number(row.amount || 0), format: 'amount' },
              { text: row.maker || '' },
              { text: row.auditor || '' },
              { text: statusLabel(row.status) },
            ],
          })),
        }],
        signatures: ['制表：财务部', '审核：', '打印日期：' + new Date().toISOString().slice(0, 10)],
      }
      const filename = downloadFinanceXlsx(model)
      toast('已导出 Excel：' + filename + '（共 ' + list.length + ' 张凭证）', 'success')
    } catch (error) {
      toast(error.message || '导出失败', 'danger')
    }
  }

  const actionButtons = (voucher) => {
    if (!voucher) return null
    const canAudit = allow({ statuses: ['draft'], when: isManualRow }, voucher)
    const canEdit = allow({ statuses: ['draft'], when: isManualRow }, voucher)
    const canDelete = allow({ statuses: ['draft'], when: isManualRow }, voucher)
    const canPost = allow({ statuses: ['audited'], when: isManualRow }, voucher)
    const canUnaudit = allow({ statuses: ['audited'], when: isManualRow }, voucher)
    const canUnpost = allow({ statuses: ['posted'], when: (row) => isManualRow(row) && row.source !== 'closing' }, voucher)
    if (!canAudit && !canEdit && !canDelete && !canPost && !canUnaudit && !canUnpost) return null
    return (
      <>
        {canAudit ? <Button size="xs" variant="primary" icon="check" onClick={() => runAction(voucher, 'audit')} busy={actionBusy === 'audit'}>审核</Button> : null}
        {canEdit ? <Button size="xs" icon="edit" onClick={() => editVoucher(voucher)}>编辑</Button> : null}
        {canDelete ? <Button size="xs" icon="trash" variant="danger" onClick={() => removeVoucher(voucher)} busy={actionBusy === 'delete'}>删除</Button> : null}
        {canPost ? <Button size="xs" variant="primary" icon="check-circle" onClick={() => runAction(voucher, 'post')} busy={actionBusy === 'post'}>过账</Button> : null}
        {canUnaudit ? <Button size="xs" icon="rotate-ccw" onClick={() => runAction(voucher, 'unaudit')} busy={actionBusy === 'unaudit'}>反审核</Button> : null}
        {canUnpost ? <Button size="xs" icon="rotate-ccw" onClick={() => runAction(voucher, 'unpost')} busy={actionBusy === 'unpost'}>反过账</Button> : null}
      </>
    )
  }

  const columns = [
    { key: 'number', title: '凭证字号', width: 104 },
    { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
    { key: 'type_name', title: '凭证字', width: 92, render: (row) => row.type_name || row.type_code },
    { key: 'summary', title: '摘要', render: (row) => <span title={row.summary}>{row.summary}</span> },
    { key: 'entry_count', title: '分录', width: 52, align: 'right', render: (row) => row.entry_count || 0 },
    { key: 'amount', title: '金额', width: 132, align: 'right', render: (row) => <span className="erp-num">{money(row.amount)}</span> },
    { key: 'maker', title: '制单', width: 76, render: (row) => row.maker || <span className="erp-dim">—</span> },
    { key: 'auditor', title: '审核', width: 76, render: (row) => row.auditor || <span className="erp-dim">—</span> },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: '__actions', title: '操作', width: 176, align: 'center',
      render: (row) => {
        const items = [
          { key: 'view', icon: 'eye', label: '查看 ' + row.number, onClick: () => openDetail(row) },
          allow({ statuses: ['draft'], when: isManualRow }, row)
            ? { key: 'edit', icon: 'edit', label: '编辑 ' + row.number, onClick: () => editVoucher(row) }
            : null,
          { key: 'copy', icon: 'copy', label: '复制 ' + row.number, onClick: () => copyVoucher(row) },
        ]
        if (allow({ statuses: ['draft'], when: isManualRow }, row)) {
          items.push(
            { key: 'audit', icon: 'check', label: '审核', disabled: actionBusy === 'audit', onClick: () => runAction(row, 'audit') },
            { key: 'delete', icon: 'trash', label: '删除', danger: true, disabled: actionBusy === 'delete', onClick: () => removeVoucher(row) },
          )
        } else if (allow({ statuses: ['audited'], when: isManualRow }, row)) {
          items.push(
            { key: 'post', icon: 'check-circle', label: '过账', disabled: actionBusy === 'post', onClick: () => runAction(row, 'post') },
            { key: 'unaudit', icon: 'rotate-ccw', label: '反审核', danger: true, disabled: actionBusy === 'unaudit', onClick: () => runAction(row, 'unaudit') },
          )
        } else if (allow({ statuses: ['posted'], when: (item) => isManualRow(item) && item.source !== 'closing' }, row)) {
          items.push(
            { key: 'unpost', icon: 'rotate-ccw', label: '反过账', danger: true, disabled: actionBusy === 'unpost', onClick: () => runAction(row, 'unpost') },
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

  const pageContent = (
    <div className={printData ? 'erp-no-print' : undefined}>
      <PageHeader
        title="凭证查询"
        subtitle="按期间、状态、凭证字与关键词查询记账凭证；支持查看、复制、审核、过账、导出与打印。"
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 Excel</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={() => navigate('voucher-entry')}>录入凭证</Button> : null}
          </>
        )}
      />
      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">期间</span>
            <Select
              value={period}
              onChange={(event) => resetPage(() => setPeriod(event.target.value))}
              options={periods}
              placeholder="全部期间"
              size="sm"
            />
            <Select
              value={status}
              onChange={(event) => resetPage(() => setStatus(event.target.value))}
              options={STATUS_OPTIONS}
              placeholder="全部状态"
              size="sm"
            />
            <Select
              value={type}
              onChange={(event) => resetPage(() => setType(event.target.value))}
              options={TYPE_OPTIONS}
              placeholder="全部凭证字"
              size="sm"
            />
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="凭证号 / 摘要 / 科目" width={220} />
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
        right={(<span className="erp-small erp-muted">{!canWrite ? '当前账号无记账权限，写操作已隐藏' : currentClosed ? '当前期间已结账，写操作已隐藏' : '金额单位：元'}</span>)}
      />
      {currentClosed ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>{periodLabel(period)} 已结账，凭证只读；如需修改，请先在期末结账页反结账。</span>
        </div>
      ) : null}
      {summary ? (
        <div className="erp-row" style={{ margin: '2px 0 10px' }}>
          <Badge tone="neutral">共 {summary.count} 张</Badge>
          <Badge tone="amber">草稿 {summary.draft}</Badge>
          <Badge tone="accent">已审核 {summary.audited}</Badge>
          <Badge tone="success">已过账 {summary.posted}</Badge>
          <span className="erp-small erp-muted">借方发生额合计 {money(summary.amount)}</span>
        </div>
      ) : null}
      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : null}
      {!listQuery.data && !listQuery.error ? <LoadingBlock label="正在查询凭证…" rows={8} /> : null}
      {listQuery.data ? (
        <>
          <DataTable
            dense
            columns={columns}
            rows={rows}
            rowKey="id"
            loading={listQuery.loading && !rows.length}
            onRowClick={openDetail}
            batchActions={batchActions}
            footer={total > 0 ? (
              <Pagination
                page={listQuery.data.page || page}
                pageSize={listQuery.data.pageSize || pageSize}
                total={total}
                onChange={(next) => setPage(next)}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
              />
            ) : undefined}
            emptyTitle="没有符合条件的凭证"
            emptyDescription="调整期间、状态或关键词，或录入一张新的记账凭证。"
            emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={() => navigate('voucher-entry')}>录入凭证</Button> : undefined}
          />
        </>
      ) : null}

      <Drawer
        open={drawerOpen}
        title={detail ? detail.number + ' · ' + (detail.type_name || detail.type_code) : '凭证'}
        subtitle={detail ? '日期 ' + date(detail.date) + ' · 制单 ' + (detail.maker || '—') + ' · 附件 ' + (detail.attachment_count || 0) + ' 张' : ''}
        width="xl"
        onClose={closeDrawer}
        footer={detail ? (
          <>
            <Button variant="ghost" icon="printer" onClick={() => printVoucher(detail)}>打印</Button>
            <Button variant="ghost" icon="copy" onClick={() => copyVoucher(detail)}>复制为新凭证</Button>
            {actionButtons(detail)}
            <span style={{ flex: 1 }} />
            <Button variant="ghost" onClick={closeDrawer}>关闭</Button>
          </>
        ) : <Button variant="ghost" onClick={closeDrawer}>关闭</Button>}
      >
        {detailError ? <ErrorBlock error={detailError} /> : null}
        {detailLoading ? <LoadingBlock label="正在读取凭证…" rows={5} /> : null}
        {detail ? (
          <>
            <VoucherPaper voucher={detail} company={company} />
            {isClosed(periodOf(detail)) ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                <Icon name="lock" size={14} />
                <span>该凭证所属期间已结账，不能审核、过账或删除。</span>
              </div>
            ) : null}
          </>
        ) : null}
      </Drawer>
    </div>
  )

  return (
    <>
      {pageContent}
      {printData ? <div className="erp-voucher-print-area"><VoucherPaper voucher={printData} company={company} /></div> : null}
    </>
  )
}
