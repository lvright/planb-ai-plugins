/**
 * 不良处置：把质量检验的不合格数量按返工 / 报废 / 让步接收 / 退货落地。
 *
 * 列表按状态页签、检验单号 / 物料 / 日期筛选；新建抽屉只列出「已完成且仍有
 * 待处置数量」的检验单并显示剩余数量，报废会按仓库均价出库，其余处置只记
 * 状态。提交后回写检验单处置状态（未处置 / 部分处置 / 已处置）；处置单提交后
 * 不能再修改，只能作废草稿。质量检验页的「发起处置」通过本地存储预填检验单。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input,
  PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, periodLabel, qty } from '../../format.js'
import {
  ClosedPeriodNotice, defaultDateOf, downloadCsv, usePeriodGuard,
} from '../supply/kit.jsx'

const PREFILL_KEY = 'planb-erp-quality-disposition-prefill'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'posted', label: '已提交' },
  { key: 'cancelled', label: '已作废' },
]

const DISPOSITION_OPTIONS = [
  { value: 'rework', label: '返工（不移动库存）' },
  { value: 'scrap', label: '报废（按仓库均价出库）' },
  { value: 'concession', label: '让步接收（不移动库存）' },
  { value: 'return', label: '退货（不移动库存）' },
]

const DISPOSITION_META = {
  rework: { label: '返工', tone: 'accent' },
  scrap: { label: '报废', tone: 'danger' },
  concession: { label: '让步接收', tone: 'amber' },
  return: { label: '退货', tone: 'sky' },
}

const STATUS_META = {
  draft: { label: '草稿', tone: 'neutral' },
  posted: { label: '已提交', tone: 'success' },
  cancelled: { label: '已作废', tone: 'danger' },
}

const DISPOSITION_STATUS_META = {
  none: { label: '未处置', tone: 'neutral' },
  partial: { label: '部分处置', tone: 'amber' },
  done: { label: '已处置', tone: 'success' },
}

function metaOf(map, value) {
  return map[value] || { label: value || '—', tone: 'neutral' }
}

function dispositionBadge(row) {
  const meta = metaOf(DISPOSITION_META, row && row.disposition)
  return <Badge tone={meta.tone}>{row && row.disposition_label ? row.disposition_label : meta.label}</Badge>
}

function statusBadge(row) {
  const meta = metaOf(STATUS_META, row && row.status)
  return <Badge tone={meta.tone}>{row && row.status_label ? row.status_label : meta.label}</Badge>
}

function dispositionStatusBadge(status) {
  const meta = metaOf(DISPOSITION_STATUS_META, status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

function takePrefill() {
  try {
    const raw = window.localStorage.getItem(PREFILL_KEY)
    if (!raw) return null
    window.localStorage.removeItem(PREFILL_KEY)
    const data = JSON.parse(raw)
    const inspectionId = Number(data && data.inspection_id)
    return inspectionId > 0 ? { inspection_id: inspectionId } : null
  } catch {
    return null
  }
}

function stopClick(event) {
  event.stopPropagation()
}

export default function QualityDispositionsPage() {
  const { currentPeriod, toast, confirm } = useErp()
  const guard = usePeriodGuard()
  // 写操作统一按状态 + 权限 + 期间判断：不满足条件的按钮直接不渲染
  const { allow } = useActionGate({
    closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed,
  })
  const canCreate = allow({}, null)

  const [tab, setTab] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [materialId, setMaterialId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const lookups = useQuery('/basedata/materials', { status: 'active', pageSize: 1000 })
  const materials = (lookups.data && Array.isArray(lookups.data.rows)) ? lookups.data.rows : []
  const materialOptions = useMemo(() => materials.map((row) => ({
    value: String(row.id), label: (row.code ? row.code + ' ' : '') + row.name,
  })), [materials])

  const warehousesQuery = useQuery('/basedata/warehouses', { status: 'active', pageSize: 500 })
  const warehouses = (warehousesQuery.data && Array.isArray(warehousesQuery.data.rows)) ? warehousesQuery.data.rows : []
  const warehouseOptions = useMemo(() => warehouses.map((row) => ({
    value: String(row.id), label: row.name + (row.code ? ' · ' + row.code : ''),
  })), [warehouses])

  const listQuery = useQuery('/quality/dispositions', {
    status: tab, q: search, materialId, from, to, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const statusCounts = summary.status_counts || {}

  const [detailId, setDetailId] = useState(0)
  const detailQuery = useQuery('/quality/dispositions/' + detailId, {}, { enabled: detailId > 0 })

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [prefillId, setPrefillId] = useState(0)

  const pendingQuery = useQuery('/quality/dispositions/pending-inspections', { pageSize: 200 },
    { enabled: formOpen })
  const pendingRows = (pendingQuery.data && Array.isArray(pendingQuery.data.rows)) ? pendingQuery.data.rows : []

  const selectedInspection = useMemo(() => {
    if (!form || !form.inspection_id) return null
    return pendingRows.find((row) => String(row.id) === String(form.inspection_id)) || null
  }, [pendingRows, form])

  const inspectionOptions = useMemo(() => pendingRows.map((row) => ({
    value: String(row.id),
    label: row.number + ' · ' + (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '') +
      ' · 不合格 ' + qty(row.unqualified_qty) + ' · 待处置 ' + qty(row.remaining_qty),
  })), [pendingRows])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const applyInspection = (row) => {
    if (!row) return
    setForm((prev) => ({
      ...(prev || {}),
      inspection_id: String(row.id),
      qty: String(roundQty(row.remaining_qty)),
      warehouse_id: row.default_warehouse_id ? String(row.default_warehouse_id) : (warehouses[0] ? String(warehouses[0].id) : ''),
    }))
    setFormError('')
  }

  useEffect(() => {
    const data = takePrefill()
    if (!data) return
    // 无写权限或当前期间已结账时不自动打开新建抽屉，避免绕过新建入口
    if (!canCreate) return
    setPrefillId(data.inspection_id)
    setForm({
      inspection_id: String(data.inspection_id), disposition: 'rework', qty: '',
      warehouse_id: '', date: defaultDateOf(currentPeriod), remark: '',
    })
    setFormError('')
    setFormOpen(true)
  }, [])

  // 从质量检验页跳转过来时，等待候选检验单加载后再带入剩余数量与默认仓
  useEffect(() => {
    if (!prefillId || !formOpen || pendingQuery.loading || !pendingQuery.data) return
    const row = pendingRows.find((item) => String(item.id) === String(prefillId))
    setPrefillId(0)
    if (!row) {
      setFormError('该检验单没有待处置的不合格数量：可能尚未完成检验或已全部处置。')
      return
    }
    applyInspection(row)
  }, [prefillId, formOpen, pendingQuery.data, pendingQuery.loading])

  const openCreate = () => {
    setForm({
      inspection_id: '', disposition: 'rework', qty: '', warehouse_id: '',
      date: defaultDateOf(currentPeriod), remark: '',
    })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
    setPrefillId(0)
  }

  const changeInspection = (value) => {
    const row = pendingRows.find((item) => String(item.id) === String(value))
    if (!row) {
      setForm({ ...form, inspection_id: value, qty: '' })
      return
    }
    applyInspection(row)
  }

  const formClosed = Boolean(form && form.date) && guard.isClosed(String(form.date).slice(0, 7))
  // 表单保存与新建同口径：无写权限或期间已结账时不显示保存按钮
  const canSaveForm = Boolean(form && allow({}, { period: String(form.date || '').slice(0, 7) }))

  const save = async () => {
    if (!form.inspection_id) { setFormError('请选择需要处置的检验单。'); return }
    const remaining = selectedInspection ? roundQty(selectedInspection.remaining_qty) : 0
    const value = roundQty(form.qty)
    if (!(value > 0)) { setFormError('处置数量必须大于零。'); return }
    if (selectedInspection && value > remaining + 0.004) {
      setFormError('处置数量不能超过待处置数量 ' + qty(remaining) + '。')
      return
    }
    if (form.disposition === 'scrap' && !form.warehouse_id) {
      setFormError('报废需要选择出库仓库。')
      return
    }
    if (!form.date) { setFormError('请选择处置日期。'); return }
    if (guard.isClosed(String(form.date).slice(0, 7))) {
      setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新建不良处置。')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const data = await api.post('/quality/dispositions', {
        inspection_id: Number(form.inspection_id),
        qty: value,
        disposition: form.disposition,
        warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : undefined,
        date: form.date,
        remark: form.remark || undefined,
      })
      const saved = data && data.row ? data.row : null
      toast('不良处置已保存为草稿' + (saved ? '：' + saved.number : '') + '，请在详情中提交', 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runPost = async (row) => {
    const scrap = row.disposition === 'scrap'
    const ok = await confirm({
      title: scrap ? '提交报废处置' : '提交不良处置',
      description: scrap
        ? '提交后按「' + (row.warehouse_name || '物料默认仓库') + '」当前库存均价出库 ' + qty(row.qty) +
          ' 并写库存流水，库存不足会被拒绝；处置单提交后不可修改。'
        : '提交后只登记处置结果、不移动库存，并回写检验单处置状态；处置单提交后不可修改。',
      confirmText: '提交处置',
    })
    if (!ok) return
    try {
      const data = await api.post('/quality/dispositions/' + row.id + '/post')
      const stock = data && data.stock
      toast('处置单已提交' + (stock ? '：' + (stock.warehouse_name || '') + ' 出库 ' + qty(stock.qty) + '，成本 ' + (stock.amount) : ''), 'success')
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      toast(error.message || '提交失败', 'danger')
    }
  }

  const runCancel = async (row) => {
    const ok = await confirm({
      title: '作废不良处置单',
      description: '作废后释放该处置占用的不合格数量，仅草稿状态可以作废。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/quality/dispositions/' + row.id + '/cancel')
      toast('不良处置单已作废', 'success')
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      toast(error.message || '作废失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的不良处置单', 'warning'); return }
    downloadCsv('不良处置-' + defaultDateOf(currentPeriod) + '.csv',
      ['处置单号', '日期', '期间', '检验单号', '物料编码', '物料名称', '处置数量', '处置方式', '仓库', '状态', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.inspection_number || '', row.material_code || '', row.material_name || '',
        row.qty, row.disposition_label || row.disposition, row.warehouse_name || '',
        row.status_label || row.status, row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张不良处置单', 'success')
  }

  const rowActions = (row) => {
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    if (allow({ statuses: ['draft'] }, row)) {
      items.push({ key: 'post', label: '提交处置', onClick: () => runPost(row) })
      items.push({ key: 'cancel', label: '作废', danger: true, onClick: () => runCancel(row) })
    }
    return items
  }

  const columns = [
    { key: 'number', title: '处置单号', width: 140, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'inspection', title: '检验单号', width: 152,
      render: (row) => (row.inspection_number
        ? <span title={row.inspection_type_label || ''}><span className="erp-strong">{row.inspection_number}</span></span>
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'material', title: '物料', width: 190,
      render: (row) => (row.material_code
        ? <span title={row.material_name || ''}><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <span className="erp-dim">未关联物料</span>),
    },
    { key: 'qty', title: '处置数量', width: 96, align: 'right', render: (row) => <span className="erp-num">{qty(row.qty)}</span> },
    { key: 'disposition', title: '处置方式', width: 104, render: (row) => dispositionBadge(row) },
    { key: 'warehouse_name', title: '仓库', width: 120, render: (row) => row.warehouse_name || <span className="erp-dim">—</span> },
    { key: 'status', title: '状态', width: 88, render: (row) => statusBadge(row) },
    { key: 'date', title: '日期', width: 100, render: (row) => date(row.date) },
    {
      key: 'actions', title: '操作', width: 160, sticky: 'right', render: (row) => (
        <div onClick={stopClick}><RowActions items={rowActions(row)} /></div>
      ),
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailInspection = detail && detail.inspection ? detail.inspection : null
  const detailClosed = detailRow ? (guard.isClosed(detailRow.period) || guard.currentClosed) : false
  const canEditDraft = Boolean(detailRow && allow({ statuses: ['draft'] }, detailRow))

  return (
    <div>
      <PageHeader
        title="不良处置"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) +
          ' · 检验不合格数量的返工 / 报废 / 让步接收 / 退货处置；报废提交时按库存均价出库'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate}>新建不良处置</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS.map((item) => ({ ...item, count: statusCounts[item.key === '' ? 'all' : item.key] }))}
          value={tab} onChange={(value) => { setTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder="搜索处置单号、检验单号或物料" />
            <Select value={materialId} onChange={(event) => changeFilter(setMaterialId)(event.target.value)}
              options={materialOptions} placeholder="全部物料" size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFilter(setFrom)(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => changeFilter(setTo)(event.target.value)} ariaLabel="结束日期" /></div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张 · 已提交报废 {qty(summary.posted_scrap_qty, 0)}</span>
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
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的不良处置单"
          emptyDescription="对已完成检验且仍有不合格数量的检验单登记处置；报废提交时会自动扣减库存。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建不良处置</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        title="新建不良处置"
        subtitle="只列出已完成且仍有待处置数量的检验单；保存为草稿后在详情中提交，报废按仓库均价出库。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            {canSaveForm ? <Button variant="primary" onClick={save} busy={busy}>保存草稿</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />处置日期所在期间已结账，不能新建不良处置。</div> : null}
            <FormGrid columns={2}>
              <Field label="检验单" required hint="已完成检验且仍有待处置不合格数量">
                <Select value={form.inspection_id} onChange={(event) => changeInspection(event.target.value)}
                  options={inspectionOptions} placeholder={pendingQuery.loading ? '正在读取检验单…' : '请选择检验单'} />
              </Field>
              <Field label="处置方式" required>
                <Select value={form.disposition} onChange={(event) => setForm({ ...form, disposition: event.target.value })}
                  options={DISPOSITION_OPTIONS} />
              </Field>
              <Field label="待处置数量">
                <div className="erp-small" style={{ lineHeight: '30px' }}>
                  {selectedInspection
                    ? <span>不合格 {qty(selectedInspection.unqualified_qty)} · 已提交 {qty(selectedInspection.posted_qty)} · 待处置 <b>{qty(selectedInspection.remaining_qty)}</b></span>
                    : <span className="erp-dim">选择检验单后显示</span>}
                </div>
              </Field>
              <Field label="处置数量" required hint={selectedInspection ? '不超过待处置数量 ' + qty(selectedInspection.remaining_qty) : undefined}>
                <Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })}
                  inputMode="decimal" min="0" step="0.01" />
              </Field>
              <Field label="仓库" hint={form.disposition === 'scrap' ? '报废提交时按该仓库存均价出库' : '非报废处置只记录，不移动库存'}>
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })}
                  options={warehouseOptions} placeholder="按物料默认仓" />
              </Field>
              <Field label="处置日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="不合格描述、处理要求或责任说明" /></Field>
            </FormGrid>
            <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
              <Icon name="info" size={14} />
              <span>报废提交时会按仓库均价出库并写库存流水（库存不足拒绝）；返工、让步接收与退货只登记处置，不移动库存。处置数量合计不能超过检验单的不合格数量。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '不良处置详情'}
        subtitle={detailRow ? (detailRow.disposition_label || '') + ' · ' + (detailRow.status_label || detailRow.status) : '正在读取处置单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            {canEditDraft ? (
              <>
                <Button icon="archive" variant="danger" onClick={() => runCancel(detailRow)}>作废</Button>
                <Button icon="check-circle" variant="primary" onClick={() => runPost(detailRow)}>提交处置</Button>
              </>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取不良处置单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '处置单号', value: detailRow.number },
              { label: '状态', value: statusBadge(detailRow) },
              { label: '处置方式', value: dispositionBadge(detailRow) },
              { label: '处置数量', value: qty(detailRow.qty) },
              { label: '处置日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '仓库', value: detailRow.warehouse_name || '未指定' },
              { label: '物料', value: detailRow.material_code ? detailRow.material_code + ' · ' + detailRow.material_name : '未关联物料' },
              { label: '检验单号', value: detailRow.inspection_number || '—' },
              { label: '创建时间', value: dateTime(detailRow.created_at) },
              { label: '提交时间', value: detailRow.posted_at ? dateTime(detailRow.posted_at) : '未提交' },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />

            {detailInspection ? (
              <>
                <div className="erp-divider" />
                <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>检验单处置进度</div>
                <DescriptionList items={[
                  { label: '检验单号', value: detailInspection.number },
                  { label: '检验类型', value: detailInspection.type_label || detailInspection.type },
                  { label: '检验数量', value: qty(detailInspection.qty) },
                  { label: '不合格数量', value: <span style={{ color: Number(detailInspection.unqualified_qty) > 0 ? 'var(--danger)' : 'var(--ink-2)' }}>{qty(detailInspection.unqualified_qty)}</span> },
                  { label: '已提交处置', value: qty(detailInspection.posted_qty) },
                  { label: '未处置数量', value: qty(detailInspection.remaining_qty) },
                  { label: '检验单处置状态', value: dispositionStatusBadge(detailInspection.disposition_status) },
                  { label: '检验结论', value: detailInspection.result_label || detailInspection.result || '—' },
                ]} />
              </>
            ) : null}

            {detailRow.status === 'draft' ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
                <Icon name="info" size={14} />
                <span>{detailRow.disposition === 'scrap'
                  ? '草稿尚未出库：提交时按「' + (detailRow.warehouse_name || '物料默认仓库') + '」当前库存均价扣减库存并写流水；库存不足会被拒绝。'
                  : '草稿尚未生效：提交后只登记处置结果、不移动库存，并回写检验单处置状态。'}</span>
              </div>
            ) : null}

            {detailClosed ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                <Icon name="lock" size={14} />{guard.currentClosed ? currentPeriod + ' 期间已结账' : detailRow.period + ' 期间已结账'}，不能提交或作废不良处置。
              </div>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回不良处置单数据" />}
      </Drawer>
    </div>
  )
}

function roundQty(value) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) / 100 : 0
}
