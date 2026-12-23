/**
 * 库存预留/锁库：把有效预留从库存可用量中占用，支持新建、调整、单个/批量释放与导出。
 *
 * 可用量 = 现存量 - 有效预留合计；页面读取库存查询接口的 available_qty 展示与校验，
 * 与服务端口径一致。释放只改状态留档，不再占用可用量；库存主表与成本算法不受影响。
 * 预留不属于会计凭证，不受会计结账限制。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input,
  Kpi, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { useActionGate } from '../../action-visibility.js'
import { dateTime, qty, statusLabel } from '../../format.js'
import { downloadCsv, labelOptions, useLookups } from './kit.jsx'

const STATUS_LABELS = { active: '有效预留', released: '已释放' }

const SOURCE_TYPE_OPTIONS = [
  { value: 'manual', label: '手工预留' },
  { value: 'sales_order', label: '销售订单' },
  { value: 'work_order', label: '生产工单' },
  { value: 'purchase_request', label: '采购申请' },
  { value: 'other', label: '其他' },
]

const PAGE_SIZE_OPTIONS = [20, 50, 100]

function emptyForm() {
  return {
    material_id: '', warehouse_id: '', qty: '1', source_type: 'manual', source_id: '',
    reserved_for: '', remark: '',
  }
}

function stockRowOf(data, materialId, warehouseId) {
  const rows = data && Array.isArray(data.rows) ? data.rows : []
  return rows.find((row) => Number(row.material_id) === Number(materialId) &&
    Number(row.warehouse_id) === Number(warehouseId)) || null
}

function stockInfoOf(query, materialId, warehouseId, fallbackUnit) {
  if (!materialId || !warehouseId) return null
  if (query.loading) return { loading: true }
  if (query.error) return { error: query.error }
  const row = stockRowOf(query.data, materialId, warehouseId)
  if (!row) return { qty: 0, reserved: 0, available: 0, unit: fallbackUnit || '' }
  return {
    qty: Number(row.qty) || 0,
    reserved: Number(row.reserved_qty) || 0,
    available: Number(row.available_qty) || 0,
    unit: row.unit || fallbackUnit || '',
  }
}

export default function InventoryReservationsPage() {
  const { bootstrap, toast, confirm } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  // 预留不涉及会计期间，仅按有效状态与业务写权限决定是否显示调整 / 释放 / 新建
  const { allow, canWrite } = useActionGate({})
  const lookups = useLookups({ materials: true, warehouses: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [statusTab, setStatusTab] = useState('')
  const [materialId, setMaterialId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/inventory/reservations', {
    q: search, status: statusTab, materialId, warehouseId, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const activeCount = Number(summary.active_count) || 0
  const releasedCount = Number(summary.released_count) || 0
  const activeQty = Number(summary.active_qty) || 0

  const materialOptions = useMemo(() => labelOptions(lookups.materials,
    (row) => (row.code ? row.code + ' ' : '') + row.name), [lookups.materials])
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses,
    (row) => (row.code ? row.code + ' ' : '') + row.name), [lookups.warehouses])
  const materialMap = useMemo(() => {
    const map = new Map()
    for (const row of lookups.materials) map.set(String(row.id), row)
    return map
  }, [lookups.materials])

  const tabItems = [
    { key: '', label: '全部', count: activeCount + releasedCount },
    { key: 'active', label: '有效预留', count: activeCount },
    { key: 'released', label: '已释放', count: releasedCount },
  ]

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const formMaterial = form && form.material_id ? materialMap.get(String(form.material_id)) : null
  const formStockQuery = useQuery('/inventory/stock', {
    q: formMaterial ? formMaterial.code : '',
    warehouseId: form ? form.warehouse_id : '',
    pageSize: 200,
  }, { enabled: Boolean(formOpen && form && form.material_id && form.warehouse_id) })
  const formStock = form
    ? stockInfoOf(formStockQuery, form.material_id, form.warehouse_id, formMaterial ? formMaterial.unit : '')
    : null
  const formQty = form ? Number(form.qty) : 0
  const formOver = Boolean(formStock && !formStock.loading && !formStock.error &&
    Number.isFinite(formQty) && formQty > formStock.available + 0.004)
  const formUnit = (formStock && formStock.unit) || (formMaterial ? formMaterial.unit : '') || ''

  const [adjustRow, setAdjustRow] = useState(null)
  const [adjustQty, setAdjustQty] = useState('')
  const [adjustError, setAdjustError] = useState('')
  const adjustQuery = useQuery('/inventory/stock', {
    q: adjustRow ? adjustRow.material_code : '',
    warehouseId: adjustRow ? adjustRow.warehouse_id : '',
    pageSize: 200,
  }, { enabled: Boolean(adjustRow) })
  const adjustStock = adjustRow
    ? stockInfoOf(adjustQuery, adjustRow.material_id, adjustRow.warehouse_id, adjustRow.unit)
    : null

  const openCreate = () => {
    setForm(emptyForm())
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const save = async () => {
    if (!form || !form.material_id) { setFormError('请选择物料。'); return }
    if (!form.warehouse_id) { setFormError('请选择仓库。'); return }
    if (!(Number(form.qty) > 0)) { setFormError('预留数量必须是大于零的数字。'); return }
    if (form.source_id !== '' && !/^\d+$/.test(String(form.source_id).trim())) {
      setFormError('来源单据 ID 必须是正整数，可留空。')
      return
    }
    if (formStockQuery.loading) { setFormError('正在计算可用量，请稍候再提交。'); return }
    if (formStock && !formStock.error && formQty > formStock.available + 0.004) {
      setFormError('本次预留 ' + qty(formQty) + ' 超过可用量 ' + qty(formStock.available) + '，请减少数量或先释放其他预留。')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/inventory/reservations', {
        material_id: Number(form.material_id),
        warehouse_id: Number(form.warehouse_id),
        qty: Number(form.qty),
        source_type: form.source_type || 'manual',
        source_id: form.source_id === '' ? undefined : Number(form.source_id),
        reserved_for: form.reserved_for || undefined,
        remark: form.remark || undefined,
      })
      toast('库存预留已创建' + (result && result.row ? '：' + result.row.number : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '创建预留失败')
    } finally {
      setBusy(false)
    }
  }

  const releaseOne = async (row) => {
    const ok = await confirm({
      title: '释放库存预留',
      description: '确定释放「' + row.number + ' · ' + (row.material_code || '') + ' ' + (row.material_name || '') +
        '」的 ' + qty(row.qty) + ' 预留数量吗？释放后不再占用可用库存，记录保留为已释放状态。',
      confirmText: '释放预留',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/inventory/reservations/' + row.id + '/release')
      toast('库存预留已释放：' + row.number, 'success')
      listQuery.reload()
    } catch (error) {
      toast(error.message || '释放失败', 'danger')
    }
  }

  const openAdjust = (row) => {
    setAdjustRow(row)
    setAdjustQty(String(row.qty))
    setAdjustError('')
  }

  const closeAdjust = () => {
    if (busy) return
    setAdjustRow(null)
    setAdjustQty('')
    setAdjustError('')
  }

  const saveAdjust = async () => {
    if (!adjustRow) return
    const nextQty = Number(adjustQty)
    if (!(nextQty > 0)) { setAdjustError('调整后的预留数量必须是大于零的数字；如需取消预留请使用释放。'); return }
    if (!adjustQuery.loading && adjustStock && !adjustStock.error) {
      const increase = nextQty - Number(adjustRow.qty)
      if (increase > 0.004 && increase > adjustStock.available + 0.004) {
        setAdjustError('最多只能增加到 ' + qty(Number(adjustRow.qty) + adjustStock.available) +
          '（当前可用量 ' + qty(adjustStock.available) + '）。')
        return
      }
    }
    setBusy(true)
    setAdjustError('')
    try {
      const result = await api.post('/inventory/reservations/' + adjustRow.id + '/adjust', { qty: nextQty })
      toast('预留数量已调整为 ' + qty(result && result.row ? result.row.qty : nextQty), 'success')
      setAdjustRow(null)
      setAdjustQty('')
      listQuery.reload()
    } catch (error) {
      setAdjustError(error.message || '调整失败')
    } finally {
      setBusy(false)
    }
  }

  const batchActions = (selectedRows, helpers) => {
    const list = (Array.isArray(selectedRows) ? selectedRows : []).filter((row) => allow({ statuses: ['active'] }, row))
    if (!list.length) return []
    return [{
      key: 'release',
      label: '批量释放 (' + list.length + ')',
      danger: true,
      onClick: async () => {
        const ok = await confirm({
          title: '批量释放库存预留',
          description: '将释放选中的 ' + list.length + ' 笔有效预留，释放后不再占用可用库存并保留已释放记录。已释放的预留会被跳过。',
          confirmText: '批量释放',
          danger: true,
        })
        if (!ok) return
        let success = 0
        const failures = []
        for (const row of list) {
          try {
            await api.post('/inventory/reservations/' + row.id + '/release')
            success += 1
          } catch (error) {
            failures.push(row.number + '：' + (error.message || '失败'))
          }
        }
        toast(success
          ? '已释放 ' + success + ' 笔预留' + (failures.length ? '，失败 ' + failures.length + ' 笔' : '')
          : '批量释放失败', failures.length ? 'warning' : 'success')
        if (failures.length) toast(failures[0], 'danger')
        listQuery.reload()
        helpers.clear()
      },
    }]
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的库存预留', 'warning'); return }
    downloadCsv('库存预留-' + new Date().toISOString().slice(0, 10) + '.csv',
      ['预留编号', '物料编码', '物料名称', '规格', '仓库', '预留数量', '单位', '用途', '来源类型', '来源单据ID', '状态', '创建人', '创建时间', '释放人', '释放时间', '备注'],
      rows.map((row) => [
        row.number, row.material_code || '', row.material_name || '', row.material_spec || '',
        row.warehouse_name || '', row.qty, row.unit || '', row.reserved_for || '',
        row.source_type_label || (row.source_type || '手工预留'), row.source_id === null || row.source_id === undefined ? '' : row.source_id,
        STATUS_LABELS[row.status] || statusLabel(row.status), row.created_by || '', row.created_at || '',
        row.released_by || '', row.released_at || '', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 条库存预留', 'success')
  }

  const columns = [
    {
      key: 'number', title: '预留编号', width: 136, optional: false,
      render: (row) => <span className="erp-strong">{row.number}</span>,
    },
    {
      key: 'material', title: '物料', width: 220, optional: false,
      render: (row) => (
        <span>
          <span className="erp-strong">{row.material_code || '—'}</span>
          {row.material_name ? ' ' + row.material_name : ''}
          {row.material_spec ? <span className="erp-muted"> · {row.material_spec}</span> : null}
        </span>
      ),
    },
    { key: 'warehouse_name', title: '仓库', width: 108, optional: false, render: (row) => row.warehouse_name || '—' },
    {
      key: 'qty', title: '预留数量', width: 108, align: 'right', optional: false,
      render: (row) => <b className="erp-num">{qty(row.qty)}{row.unit ? ' ' + row.unit : ''}</b>,
    },
    {
      key: 'reserved_for', title: '用途', width: 168, optional: true,
      render: (row) => (row.reserved_for ? <span title={row.reserved_for}>{row.reserved_for}</span> : <span className="erp-dim">—</span>),
    },
    {
      key: 'source', title: '来源', width: 140, optional: true,
      render: (row) => (row.source_type
        ? <span>{row.source_type_label || row.source_type}{row.source_id ? ' #' + row.source_id : ''}</span>
        : <span className="erp-dim">手工预留</span>),
    },
    {
      key: 'status', title: '状态', width: 88, optional: false,
      render: (row) => <Badge tone={row.status === 'active' ? 'success' : 'neutral'}>{STATUS_LABELS[row.status] || statusLabel(row.status)}</Badge>,
    },
    {
      key: 'created_at', title: '创建时间', width: 132, optional: true,
      render: (row) => <span className="erp-muted">{dateTime(row.created_at)}</span>,
    },
    {
      key: 'released_at', title: '释放时间', width: 132, optional: true,
      render: (row) => (row.released_at
        ? <span className="erp-muted">{dateTime(row.released_at)}</span>
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'actions', title: '操作', width: 96, align: 'center', optional: false,
      render: (row) => {
        const visible = allow({ statuses: ['active'] }, row)
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={visible ? [
              { key: 'adjust', label: '调整数量', onClick: () => openAdjust(row) },
              { key: 'release', label: '释放预留', danger: true, onClick: () => releaseOne(row) },
            ] : []} />
          </div>
        )
      },
    },
  ]

  return (
    <div>
      <PageHeader
        title="库存预留"
        subtitle={(company.short_name || company.name || '公司') + ' · 有效预留占用可用库存，可用量 = 现存量 - 有效预留；不改变库存结存与移动加权平均成本'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新建预留</Button> : null}
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="有效预留" value={listQuery.loading && !listQuery.data ? '—' : qty(activeCount, 0)} icon="lock"
          foot={<span>占用的可用库存笔数</span>} />
        <Kpi label="预留数量" value={listQuery.loading && !listQuery.data ? '—' : qty(activeQty)} icon="package" tone="accent"
          foot={<span>按当前物料/仓库/关键字筛选</span>} />
        <Kpi label="已释放" value={listQuery.loading && !listQuery.data ? '—' : qty(releasedCount, 0)} icon="unlock"
          foot={<span>保留记录，不再占用可用量</span>} />
        <Kpi label="记录数" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="list"
          foot={<span>当前状态页签与筛选范围</span>} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder="搜索编号、物料、用途或备注" />
            <Select value={materialId} onChange={(event) => changeFilter(setMaterialId)(event.target.value)}
              options={materialOptions} placeholder="全部物料" size="sm" />
            <Select value={warehouseId} onChange={(event) => changeFilter(setWarehouseId)(event.target.value)}
              options={warehouseOptions} placeholder="全部仓库" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 条</span>
            <Select value={String(pageSize)} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1) }}
              size="sm" options={PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: size + ' 条/页' }))} />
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
          batchActions={batchActions}
          footer={total > 0
            ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            : undefined}
          emptyTitle={statusTab === 'released' ? '没有已释放的预留' : '还没有库存预留'}
          emptyDescription={statusTab === 'released'
            ? '释放后的预留会保留在这里，便于追溯锁库历史。'
            : '为销售订单、生产工单或客户承诺锁定可用库存；可用量 = 现存量 - 有效预留。'}
          emptyAction={statusTab === '' && canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建预留</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="normal"
        title="新建库存预留"
        subtitle="有效预留会从可用量中占用；超过可用量的预留会被拒绝，库存在未结账期间同样适用。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy} disabled={formStockQuery.loading}>创建预留</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? (
              <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
                <Icon name="alert-circle" size={14} />{formError}
              </div>
            ) : null}
            <FormGrid columns={2}>
              <Field label="物料" required>
                <Select value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })}
                  options={materialOptions} placeholder="选择物料" />
              </Field>
              <Field label="仓库" required>
                <Select value={form.warehouse_id} onChange={(event) => setForm({ ...form, warehouse_id: event.target.value })}
                  options={warehouseOptions} placeholder="选择仓库" />
              </Field>
              <Field label="预留数量" required hint="不能超过当前可用量">
                <Input type="number" step="0.01" min="0" value={form.qty} inputMode="decimal"
                  onChange={(event) => setForm({ ...form, qty: event.target.value })} ariaLabel="预留数量" />
              </Field>
              <Field label="预留对象 / 用途" hint="如 客户 A 订单锁库、工单备料、售后备件">
                <Input value={form.reserved_for} onChange={(event) => setForm({ ...form, reserved_for: event.target.value })}
                  placeholder="记录为谁锁定这笔库存" />
              </Field>
              <Field label="来源类型">
                <Select value={form.source_type} onChange={(event) => setForm({ ...form, source_type: event.target.value })}
                  options={SOURCE_TYPE_OPTIONS} />
              </Field>
              <Field label="来源单据 ID" hint="填对应单据的内部 ID，可留空">
                <Input type="number" min="1" value={form.source_id} inputMode="numeric"
                  onChange={(event) => setForm({ ...form, source_id: event.target.value })} ariaLabel="来源单据 ID" />
              </Field>
              <Field label="备注" span={2}>
                <Textarea rows={2} value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })}
                  placeholder="补充锁库原因或约定" />
              </Field>
            </FormGrid>
            {!form.material_id || !form.warehouse_id ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="lock" size={14} />
                <span>选择物料与仓库后，这里显示现存量、有效预留与可用量。</span>
              </div>
            ) : formStock && formStock.loading ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="clock" size={14} /><span>正在计算当前可用量…</span>
              </div>
            ) : formStock && formStock.error ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>读取可用量失败：{formStock.error.message || '请求失败'}；仍可提交，由服务端按同一口径校验。</span>
              </div>
            ) : formStock ? (
              <div className={'erp-warning-box ' + (formOver ? 'is-danger' : 'is-info')} style={{ marginTop: 12 }}>
                <Icon name={formOver ? 'alert-circle' : 'lock'} size={14} />
                <span>
                  现存量 {qty(formStock.qty)}{formUnit ? ' ' + formUnit : ''}，
                  有效预留 {qty(formStock.reserved)}，
                  可用量 <b>{qty(formStock.available)}</b>。
                  {formOver ? ' 本次预留超过可用量，会被服务端拒绝。' : ' 提交时服务端会按同一口径再次校验。'}
                </span>
              </div>
            ) : null}
          </>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(adjustRow)}
        size="sm"
        title="调整预留数量"
        onClose={closeAdjust}
        footer={(
          <>
            <Button variant="ghost" onClick={closeAdjust} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={saveAdjust} busy={busy} disabled={adjustQuery.loading}>保存调整</Button>
          </>
        )}
      >
        {adjustRow ? (
          <>
            {adjustError ? (
              <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
                <Icon name="alert-circle" size={14} />{adjustError}
              </div>
            ) : null}
            <DescriptionList items={[
              { label: '预留编号', value: adjustRow.number },
              { label: '物料', value: (adjustRow.material_code || '') + ' ' + (adjustRow.material_name || '') },
              { label: '仓库', value: adjustRow.warehouse_name || '—' },
              { label: '当前预留数量', value: qty(adjustRow.qty) },
              { label: '现存数量', value: adjustStock && !adjustStock.loading && !adjustStock.error ? qty(adjustStock.qty) : '…' },
              { label: '有效预留合计', value: adjustStock && !adjustStock.loading && !adjustStock.error ? qty(adjustStock.reserved) : '…' },
              { label: '当前可用量', value: adjustStock && !adjustStock.loading && !adjustStock.error ? qty(adjustStock.available) : '…' },
            ]} />
            <div className="erp-divider" />
            <Field label="调整后预留数量" required
              hint={adjustStock && !adjustStock.loading && !adjustStock.error
                ? '最多可增加到 ' + qty(Number(adjustRow.qty) + adjustStock.available) + '；减少预留不受可用量限制'
                : '正在读取可用量，保存时由服务端校验'}>
              <Input type="number" step="0.01" min="0" value={adjustQty} autoFocus inputMode="decimal"
                onChange={(event) => setAdjustQty(event.target.value)} ariaLabel="调整后预留数量" />
            </Field>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
