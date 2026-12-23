/**
 * 采购入库：从已确认采购订单带出待收明细，过账增加库存并生成暂估应付凭证。
 *
 * 采购入库以到货价入库，不等同于应付确认；发票到票后由采购发票冲暂估，
 * 因此列表只汇总入库金额，应付余额请到应付单或采购发票页面查看。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { useActionGate } from '../../action-visibility.js'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { DocumentPickerField } from '../../document-picker.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, defaultDateOf, downloadCsv, labelOptions,
  newLine, recalcStockLines, sumOf, todayText, useLookups, usePeriodGuard,
} from './kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'posted', label: '已过账' },
]

// 来源单据检验状态：报检置待检，完成检验后回写合格/不合格/让步接收
const INSPECTION_STATUS_LABELS = {
  none: '未报检',
  pending: '待检',
  passed: '已合格',
  failed: '不合格',
  conditional: '让步接收',
}

const INSPECTION_STATUS_TONES = {
  none: 'neutral',
  pending: 'amber',
  passed: 'success',
  failed: 'danger',
  conditional: 'amber',
}

function InspectionStatusBadge(props) {
  const status = (props && props.status) || 'none'
  return <Badge tone={INSPECTION_STATUS_TONES[status] || 'neutral'}>{INSPECTION_STATUS_LABELS[status] || status}</Badge>
}

const LINE_COLUMNS = [
  { kind: 'material', title: '物料', width: 220 },
  { kind: 'calc', key: 'spec', title: '规格', width: 160, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
  { kind: 'number', key: 'qty', title: '入库数量', width: 100, min: 0 },
  { kind: 'number', key: 'price', title: '到货单价', width: 108, min: 0 },
  { kind: 'text', key: 'batch', title: '批次', width: 118 },
  { kind: 'text', key: 'serial_nos', title: '序列号', width: 186, placeholder: '逗号分隔，可空' },
  { kind: 'calc', key: 'amount', title: '金额', width: 116, align: 'right', render: (line) => <b className="erp-num">{money(line.amount)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '物料', width: 220, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.material_spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '到货单价', width: 108, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 116, align: 'right', render: (row) => money(row.amount) },
  { key: 'batch', title: '批次', width: 110, render: (row) => row.batch || '—' },
  {
    key: 'serial_nos', title: '序列号', width: 200,
    render: (row) => (row.serial_nos
      ? <span className="erp-small" title={row.serial_nos}>{row.serial_nos}</span>
      : <span className="erp-dim">—</span>),
  },
]

const SOURCE_PICKER_COLUMNS = [
  { key: 'number', title: '订单号', width: 152, render: (row) => <span className="erp-strong">{row.number}</span> },
  { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
  { key: 'supplier', title: '供应商', width: 190, render: (row) => row.supplier_short_name || row.supplier_name || '—' },
  { key: 'total', title: '价税合计', width: 124, align: 'right', render: (row) => money(row.total) },
  { key: 'line_count', title: '明细行数', width: 88, align: 'right', render: (row) => qty(row.line_count, 0) },
]

/** 选单摘要：单号 · 供应商 · 价税合计，选中后与表单字段一起显示。 */
const sourceSummaryOf = (row) => [row.number, row.supplier_short_name || row.supplier_name, money(row.total)]
  .filter(Boolean).join(' · ')

export default function PurchaseInboundsPage() {
  const { currentPeriod, toast, confirm, refreshBootstrap, currentUser } = useErp()
  const guard = usePeriodGuard()
  const { allow, canWrite } = useActionGate({ closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed })
  const lookups = useLookups({ suppliers: true, materials: true, warehouses: true })
  const canCreate = canWrite && !guard.currentClosed
  // 关联采购订单关闭后不能过账；已被发票冲暂估的入库单不能作废，均由宿主返回字段判定
  const orderPostable = (row) => !row || !row.order_id || row.order_status === undefined || row.order_status === 'confirmed'
  const voidable = (row) => Boolean(row) && row.voidable !== 0 && row.voidable !== false
  const canPost = (row) => allow({ statuses: ['draft'], when: orderPostable }, row)
  const canDelete = (row) => allow({ statuses: ['draft'] }, row)
  const canVoid = (row) => allow({ statuses: ['posted'], when: voidable }, row)
  // 报检由宿主按当天所属期间校验期间，因此这里按「当前期间 + 当天期间」开放与写权限判断
  const inspectionClosed = guard.currentClosed || guard.isClosed(todayText().slice(0, 7))
  const canInspect = (row) => allow({
    statuses: ['draft', 'posted'],
    when: (item) => (item.inspection_status || 'none') !== 'pending',
  }, row, { closed: inspectionClosed })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [supplierId, setSupplierId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/purchase/inbounds', { q: search, supplierId, status: statusTab, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('purchase-inbounds', setDetailId)
  const [printId, setPrintId] = useState(0)
  const detailQuery = useQuery('/purchase/inbounds/' + detailId, {}, { enabled: detailId > 0 })
  const ordersQuery = useQuery('/purchase/orders', { status: 'confirmed', pageSize: 500 }, { enabled: formOpen })
  const confirmedOrders = (ordersQuery.data && Array.isArray(ordersQuery.data.rows)) ? ordersQuery.data.rows : []

  const supplierOptions = useMemo(() => labelOptions(lookups.suppliers, (row) => (row.code ? row.code + ' ' : '') + (row.short_name || row.name)), [lookups.suppliers])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({ date: defaultDateOf(currentPeriod), order_id: '', supplier_id: '', warehouse_id: '', remark: '', lines: [newLine({ price: '', serial_nos: '' })] })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const pickOrder = async (orderId) => {
    if (!orderId) {
      setForm({ ...form, order_id: '', lines: [newLine({ price: '' })] })
      return
    }
    try {
      const order = confirmedOrders.find((row) => String(row.id) === String(orderId))
      const detail = await api.get('/purchase/orders/' + orderId)
      const orderLines = Array.isArray(detail.lines) ? detail.lines : []
      const lines = orderLines
        .map((line) => {
          const remaining = Number(line.qty) - Number(line.received_qty || 0)
          if (remaining <= 0.004) return null
          return newLine({ material_id: String(line.material_id), qty: remaining, price: line.price, batch: '', serial_nos: '' })
        })
        .filter(Boolean)
      setForm({
        ...form,
        order_id: String(orderId),
        supplier_id: order ? String(order.supplier_id) : form.supplier_id,
        warehouse_id: order && order.warehouse_id ? String(order.warehouse_id) : form.warehouse_id,
        lines: recalcStockLines(lines.length ? lines : [newLine({ price: '' })]),
      })
      if (!lines.length) toast('该采购订单已全部入库，没有待收数量', 'warning')
    } catch (error) {
      setFormError(error.message || '读取采购订单失败')
    }
  }

  const lines = (form && form.lines) || []
  const lineAmount = sumOf(lines, 'amount')
  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))

  const save = async () => {
    if (!form.supplier_id) { setFormError('请选择供应商。'); return }
    if (!form.warehouse_id) { setFormError('请选择入库仓库。'); return }
    if (!form.date) { setFormError('请选择入库日期。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新建采购入库单。'); return }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行已选物料的明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('入库数量必须大于零。'); return }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/purchase/inbounds', {
        date: form.date,
        order_id: form.order_id ? Number(form.order_id) : undefined,
        supplier_id: Number(form.supplier_id),
        warehouse_id: Number(form.warehouse_id),
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          price: Number(line.price) || 0,
          batch: line.batch || undefined,
          serial_nos: line.serial_nos || undefined,
        })),
      })
      toast('采购入库单已创建' + (result && result.row ? '：' + result.row.number : '') + '，过账后增加库存', 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runAction = async (row, action) => {
    const isPost = action === 'post'
    const ok = await confirm({
      title: isPost ? '过账采购入库单' : '作废采购入库单',
      description: isPost
        ? '过账将按到货价增加 ' + (row.warehouse_name || '仓库') + ' 库存，并生成暂估应付凭证（借原材料 / 贷暂估应付）。'
        : '作废将回滚入库数量与暂估凭证；已被采购发票冲暂估的入库单需要先作废对应发票。',
      confirmText: isPost ? '过账' : '作废',
      danger: !isPost,
    })
    if (!ok) return
    try {
      await api.post('/purchase/inbounds/' + row.id + '/' + action)
      toast(isPost ? '采购入库单已过账' : '采购入库单已作废', 'success')
      detailQuery.reload()
      listQuery.reload()
      refreshBootstrap()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  // 报检：按入库单第一行物料与数量生成来料检验（IQC）草稿，来源检验状态由宿主置为待检
  const reportInspection = async (row) => {
    const ok = await confirm({
      title: '采购入库报检',
      description: '按入库单 ' + row.number + ' 第一行物料与入库数量生成来料检验（IQC）草稿，来源检验状态置为待检；已入库或已过账的入库单仍可报检。',
      confirmText: '生成检验单',
    })
    if (!ok) return
    try {
      const result = await api.post('/quality/inspections/from-source', {
        source_type: 'purchase_inbound',
        source_id: Number(row.id),
        type: 'incoming',
        inspector: currentUser ? (currentUser.display_name || currentUser.username) : undefined,
      })
      toast('已生成来料检验单' + (result && result.row ? '：' + result.row.number : '') + '，请到「质量检验」完成判定', 'success')
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      toast(error.message || '报检失败', 'danger')
    }
  }

  const removeRow = async (row) => {
    const ok = await confirm({ title: '删除采购入库单', description: '确定删除草稿 ' + row.number + ' 吗？已过账单据请先作废。', confirmText: '删除', danger: true })
    if (!ok) return
    try {
      await api.del('/purchase/inbounds/' + row.id)
      toast('采购入库单已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量操作复用单条的过账、作废与删除接口：逐张执行，单张失败只记录不打断整批。
  const batchAction = async (action, rowsToRun, label) => {
    const note = action === 'post' ? '过账将按到货价增加库存并生成暂估应付凭证。' : action === 'void' ? '作废将回滚入库数量与暂估凭证。' : '删除草稿后将不可恢复。'
    const ok = await confirm({
      title: '批量' + label,
      description: note + ' 将对选中的 ' + rowsToRun.length + ' 张采购入库单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action !== 'post',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'delete') await api.del('/purchase/inbounds/' + row.id)
        else await api.post('/purchase/inbounds/' + row.id + '/' + action)
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    refreshBootstrap()
    return true
  }

  // 已结账期间的单据不进入批量队列，避免逐张因期间锁定失败。
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const postable = list.filter(canPost)
    const deletable = list.filter(canDelete)
    const posted = list.filter(canVoid)
    const items = []
    if (postable.length) items.push({ key: 'post', label: '批量过账 (' + postable.length + ')', onClick: async () => { if (await batchAction('post', postable, '过账')) helpers.clear() } })
    if (posted.length) items.push({ key: 'void', label: '批量作废 (' + posted.length + ')', danger: true, onClick: async () => { if (await batchAction('void', posted, '作废')) helpers.clear() } })
    if (deletable.length) items.push({ key: 'delete', label: '批量删除 (' + deletable.length + ')', danger: true, onClick: async () => { if (await batchAction('delete', deletable, '删除草稿')) helpers.clear() } })
    return items
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的采购入库单', 'warning'); return }
    downloadCsv('采购入库-' + defaultDateOf(currentPeriod) + '.csv',
      ['单号', '日期', '期间', '采购订单', '供应商', '仓库', '入库金额', '状态', '过账时间', '备注'],
      rows.map((row) => [
        row.number, row.date, row.period, row.order_number || '', row.supplier_name || '', row.warehouse_name || '',
        row.amount, statusLabel(row.status), row.posted_at || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 张采购入库单', 'success')
  }

  const columns = [
    { key: 'number', title: '入库单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '入库日期', width: 96, render: (row) => date(row.date) },
    { key: 'order_number', title: '采购订单', width: 136, render: (row) => row.order_number || <span className="erp-dim">手工入库</span> },
    { key: 'supplier', title: '供应商', width: 190, render: (row) => row.supplier_short_name || row.supplier_name || '—' },
    { key: 'warehouse_name', title: '仓库', width: 96, render: (row) => row.warehouse_name || '—' },
    { key: 'amount', title: '入库金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'inspection_status', title: '检验状态', width: 100, align: 'center', render: (row) => <InspectionStatusBadge status={row.inspection_status} /> },
    {
      key: 'actions', title: '操作', width: 170, align: 'center',
      render: (row) => {
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) },
        ]
        // 已存在待检单时禁止重复报检；已入库、已过账的单据仍可补报来料检验
        if (canInspect(row)) items.push({ key: 'inspect', icon: 'shield', label: '报检', onClick: () => reportInspection(row) })
        if (canPost(row)) items.push({ key: 'post', icon: 'check', label: '过账', onClick: () => runAction(row, 'post') })
        if (canDelete(row)) items.push({ key: 'delete', icon: 'trash', danger: true, label: '删除草稿', onClick: () => removeRow(row) })
        if (canVoid(row)) {
          items.push({ key: 'void', icon: 'rotate-ccw', danger: true, label: '作废', onClick: () => runAction(row, 'void') })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false

  return (
    <div>
      <PageHeader
        title="采购入库"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 到货入库与暂估应付'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate} title="新增采购入库单">新增入库单</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="入库金额" value={listQuery.loading && !listQuery.data ? '—' : money(summary.amount)} icon="package" foot={<span>按到货价汇总</span>} />
        <Kpi label="入库单数" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.count, 0)} icon="list" foot={<span>筛选范围内单据</span>} />
        <Kpi label="本页已过账" value={listQuery.loading && !listQuery.data ? '—' : qty(rows.filter((row) => row.status === 'posted').length, 0)} icon="check-circle" foot={<span>已入库并生成暂估凭证</span>} />
        <Kpi label="本页草稿" value={listQuery.loading && !listQuery.data ? '—' : qty(rows.filter((row) => row.status === 'draft').length, 0)} icon="file-text" foot={<span>待核对到货价后过账</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、供应商或备注" />
            <Select value={supplierId} onChange={(event) => changeFilter(setSupplierId)(event.target.value)} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="全部供应商" size="sm" />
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
          emptyTitle="没有匹配的采购入库单"
          emptyDescription="从已确认采购订单选单带入待收入库数量；保存后核对到货价再过账。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增入库单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新增采购入库单"
        subtitle="从已确认采购订单选单可带入待收数量；不选单即手工入库，直接选择供应商、仓库与物料。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy} disabled={formClosed}>保存草稿</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />入库日期所在期间已结账，不能保存采购入库单。</div> : null}
            <FormGrid columns={3}>
              <Field label="入库日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="源采购订单" hint="选单后带入供应商、仓库与待收数量；清除选单即手工入库">
                <DocumentPickerField
                  value={form.order_id}
                  rows={confirmedOrders}
                  columns={SOURCE_PICKER_COLUMNS}
                  loading={ordersQuery.loading}
                  title="选单：确认的采购订单"
                  placeholder="手工入库（不关联订单）"
                  searchPlaceholder="搜索订单号、供应商或日期"
                  emptyTitle="没有可选的采购订单"
                  emptyDescription="只有已确认的采购订单可以下推入库；先到采购订单页面确认订单，再回来选单。"
                  summaryOf={sourceSummaryOf}
                  onPick={(row) => pickOrder(row ? String(row.id) : '')}
                />
              </Field>
              <Field label="供应商" required>
                <Select value={form.supplier_id} onChange={(event) => setForm({ ...form, supplier_id: event.target.value })} searchable searchPlaceholder="搜索供应商名称或编码" options={supplierOptions} placeholder="请选择供应商" />
              </Field>
              <Field label="入库仓库" required>
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="请选择仓库" />
              </Field>
              <Field label="备注" span={2}><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="到货说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>入库明细</div>
            <LinesTable
              lines={lines}
              columns={LINE_COLUMNS}
              materials={lookups.materials}
              disabled={formClosed}
              addLabel="添加入库明细"
              materialPatch={(material) => ({ price: material.purchase_price || '' })}
              addPatch={() => ({ price: '', serial_nos: '' })}
              onChange={(next) => setForm({ ...form, lines: recalcStockLines(next) })}
              footer={<LinesTotal items={[{ label: '入库金额合计', value: money(lineAmount) }]} />}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              入库单过账按到货价增加库存；采购发票过账时会冲回暂估并生成应付单，因此入库金额与应付余额可能短暂不一致。
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 4 }}>
              序列号按逗号或换行分隔：填写时每行个数必须等于入库数量，且全局唯一；草稿只存文本，过账后才在「序列号台账」创建在库记录。
              作废入库单会删除本单仍在库的序列号，序列号已出库或报废时需先作废引用它的出库单。
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '采购入库单详情'}
        subtitle={detailRow ? (detailRow.supplier_name || '') + ' · ' + (detailRow.warehouse_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取单据'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>打印</Button>
            {canInspect(detailRow) ? (
              <Button icon="shield" onClick={() => reportInspection(detailRow)} title="按入库明细生成来料检验单">报检</Button>
            ) : null}
            {canDelete(detailRow) ? <Button icon="trash" variant="outline" onClick={() => removeRow(detailRow)}>删除</Button> : null}
            {canPost(detailRow) ? <Button icon="check-circle" variant="primary" onClick={() => runAction(detailRow, 'post')}>过账</Button> : null}
            {canVoid(detailRow) ? (
              <Button icon="rotate-ccw" variant="warning" onClick={() => runAction(detailRow, 'void')}>作废</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取入库单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '入库单号', value: detailRow.number },
              { label: '入库日期', value: date(detailRow.date) },
              { label: '源订单', value: detailRow.order_number || '手工入库' },
              { label: '供应商', value: (detailRow.supplier_code ? detailRow.supplier_code + ' · ' : '') + (detailRow.supplier_name || '—') },
              { label: '入库仓库', value: detailRow.warehouse_name || '—' },
              { label: '入库金额', value: money(detailRow.amount) },
              { label: '过账时间', value: detailRow.posted_at || '未过账' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '检验状态', value: <InspectionStatusBadge status={detailRow.inspection_status} /> },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>入库明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={DETAIL_COLUMNS} loading={false}
              summary={[{ label: '入库金额', value: money(detailRow.amount) }]} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该入库单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回入库单数据" />}
      </Drawer>

      <DocumentPrintModal
        open={printId > 0}
        type="purchase_inbound"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
