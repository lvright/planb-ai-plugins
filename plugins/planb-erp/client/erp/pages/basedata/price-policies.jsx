/**
 * 价格政策：销售价与采购价两套口径，按客户/供应商 + 物料 + 生效日期维护有效期价格。
 *
 * 宿主对「客户/供应商 + 物料 + 生效日期」做唯一校验，重复保存返回中文原因，页面在提交前
 * 先本地查重；失效与未生效状态直接标在列表上，报价单/采购申请明细单价留空时宿主按
 * 单据日期从这里带出。列表数据量小，一次取回后在前端筛选与分页。
 * 价格政策纳入统一审批：列表展示审批状态与审批单号，可提交审核 / 查看审批，支持多选批量提交审核；
 * 审批流程启用且要求审核时，把政策改为「启用」必须先审批通过，否则保存时提示先停用保存再提交审核。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, PageHeader,
  Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { ApprovalWorkflowDrawer } from '../../approval-flow.jsx'
import { date, money, qty } from '../../format.js'
import {
  ApprovalLaunchModal, ApprovalStatusBadge, approvalStatusMeta, businessApprovalGate, canLaunchApproval,
  submitApprovalBatch,
} from '../supply/approval-launch.jsx'
import { downloadCsv, labelOptions, materialOptionsOf, todayText, useLookups } from '../supply/kit.jsx'

const KINDS = [
  { key: 'sales', label: '销售价', path: '/sales/prices', partnerKey: 'customer_id', partnerLabel: '客户', partnerOptionsKey: 'customers', fileLabel: '销售价格政策' },
  { key: 'purchase', label: '采购价', path: '/purchase/prices', partnerKey: 'supplier_id', partnerLabel: '供应商', partnerOptionsKey: 'suppliers', fileLabel: '采购价格政策' },
]

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

const VALIDITY_OPTIONS = [
  { value: 'valid', label: '生效中' },
  { value: 'future', label: '未生效' },
  { value: 'expired', label: '已失效' },
]

function kindDefOf(kind) {
  return KINDS.find((item) => item.key === kind) || KINDS[0]
}

/** 生效情况由生效 / 失效日期与今天比较得出，状态字段只表示启用或停用。 */
function validityOf(row, today) {
  const from = row && row.effective_from ? String(row.effective_from) : ''
  const to = row && row.effective_to ? String(row.effective_to) : ''
  if (!from) return { key: 'unknown', label: '待完善', tone: 'neutral' }
  if (to && to < today) return { key: 'expired', label: '已失效', tone: 'danger' }
  if (from > today) return { key: 'future', label: '未生效', tone: 'sky' }
  return { key: 'valid', label: '生效中', tone: 'success' }
}

function emptyForm(today) {
  return {
    id: 0, partner_id: '', material_id: '', price: '', tax_rate: '13',
    effective_from: today, effective_to: '', status: 'active', remark: '',
  }
}

/** 价格政策没有单号，审批申请用口径前缀 + 主键作为可追溯编号，金额取单价。 */
function approvalDocOf(row, kind) {
  if (!row) return null
  return {
    ...row,
    number: (kind === 'sales' ? 'XSJ-' : 'CGJ-') + row.id,
    total: Number(row.price) || 0,
  }
}

function priceDocTypeOf(kind) {
  return kind === 'sales' ? 'sales_price_policy' : 'purchase_price_policy'
}

export default function PricePoliciesPage() {
  const { toast, confirm, currentUser, refreshBootstrap } = useErp()
  const lookups = useLookups({ customers: true, suppliers: true, materials: true })
  const [kind, setKind] = useState('sales')
  const kindDef = kindDefOf(kind)

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [partnerId, setPartnerId] = useState('')
  const [materialId, setMaterialId] = useState('')
  const [status, setStatus] = useState('')
  const [validity, setValidity] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery(kindDef.path, { pageSize: 500 })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows.filter(Boolean) : []
  const errorMessage = listQuery.error && listQuery.error.message ? String(listQuery.error.message) : ''
  const backendMissing = Boolean(listQuery.error) && /接口不存在|404/.test(errorMessage)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm(todayText()))
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const customerOptions = useMemo(() => labelOptions(lookups.customers, (row) => ((row.code ? row.code + ' ' : '') + (row.short_name || row.name))), [lookups.customers])
  const supplierOptions = useMemo(() => labelOptions(lookups.suppliers, (row) => ((row.code ? row.code + ' ' : '') + (row.short_name || row.name))), [lookups.suppliers])
  const materialOptions = useMemo(() => materialOptionsOf(lookups.materials), [lookups.materials])
  const partnerOptions = kindDef.partnerOptionsKey === 'customers' ? customerOptions : supplierOptions

  const today = todayText()
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (partnerId && String(row[kindDef.partnerKey]) !== String(partnerId)) return false
      if (materialId && String(row.material_id) !== String(materialId)) return false
      if (status && String(row.status || 'active') !== status) return false
      if (validity && validityOf(row, today).key !== validity) return false
      if (needle) {
        const haystack = [row.partner_code, row.partner_name, row.material_code, row.material_name, row.material_spec, row.remark]
          .map((value) => (value === undefined || value === null ? '' : String(value)).toLowerCase()).join(' ')
        if (!haystack.includes(needle)) return false
      }
      return true
    })
  }, [rows, partnerId, materialId, status, validity, search, kind, today, kindDef.partnerKey])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pages)
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const activeNowCount = rows.filter((row) => validityOf(row, today).key === 'valid').length
  const expiredCount = rows.filter((row) => validityOf(row, today).key === 'expired').length
  const stoppedCount = rows.filter((row) => String(row.status || 'active') === 'inactive').length

  // 审批流程与当前页每张价格政策的最新审批申请：流程决定「启用」是否要审批通过
  const [approvalRow, setApprovalRow] = useState(null)
  // 就地审批目标：销售价 / 采购价两套单据类型共用同一个审批流抽屉
  const [approvalTarget, setApprovalTarget] = useState(null)
  const flowDocType = priceDocTypeOf(kind)
  const flowsQuery = useQuery('/approval-flows')
  const priceFlow = useMemo(() => {
    const list = flowsQuery.data && Array.isArray(flowsQuery.data.rows) ? flowsQuery.data.rows : []
    return list.find((flow) => flow.doc_type === flowDocType) || null
  }, [flowsQuery.data, flowDocType])
  const latestQuery = useQuery('/approvals/latest', {
    docType: flowDocType,
    docIds: pagedRows.map((row) => row.id).join(','),
  }, { enabled: pagedRows.length > 0 })
  const latestMap = useMemo(() => {
    const map = new Map()
    const list = latestQuery.data && Array.isArray(latestQuery.data.rows) ? latestQuery.data.rows : []
    for (const row of list) map.set(String(row.doc_id), row)
    return map
  }, [latestQuery.data])
  const latestOf = (row) => (row ? latestMap.get(String(row.id)) || null : null)
  const reloadApprovals = () => { latestQuery.reload() }
  /** 就地打开当前价格政策的审批流抽屉；政策没有单号，用「XSJ-/CGJ- + 主键」合成编号。 */
  const openApprovalFor = (row) => {
    if (!row) return
    const doc = approvalDocOf(row, kind)
    setApprovalTarget({ docType: flowDocType, docId: Number(row.id) || 0, number: doc ? doc.number : '' })
  }
  /** 审批结论会回写政策审批状态，操作后刷新列表、审批进度与顶栏待办角标。 */
  const onApprovalChanged = () => { listQuery.reload(); reloadApprovals(); refreshBootstrap() }

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }
  const changeKind = (next) => {
    setKind(next)
    setPartnerId('')
    setMaterialId('')
    setStatus('')
    setValidity('')
    setPage(1)
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm(todayText()))
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      id: row.id,
      partner_id: String(row[kindDef.partnerKey] || ''),
      material_id: String(row.material_id || ''),
      price: String(row.price === undefined || row.price === null ? '' : row.price),
      tax_rate: String(row.tax_rate === undefined || row.tax_rate === null ? 13 : row.tax_rate),
      effective_from: row.effective_from || '',
      effective_to: row.effective_to || '',
      status: row.status || 'active',
      remark: row.remark || '',
    })
    setFormError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setEditing(null)
    setFormError('')
  }

  const save = async () => {
    if (!form.partner_id) { setFormError('请选择' + kindDef.partnerLabel + '。'); return }
    if (!form.material_id) { setFormError('请选择物料。'); return }
    if (!form.effective_from) { setFormError('请选择生效日期。'); return }
    const price = Number(form.price)
    if (!Number.isFinite(price) || price < 0) { setFormError('价格必须是不小于 0 的数字。'); return }
    const taxRate = Number(form.tax_rate)
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) { setFormError('税率应在 0 到 100 之间。'); return }
    if (form.effective_to && form.effective_to < form.effective_from) { setFormError('失效日期不能早于生效日期。'); return }
    // 审批闸门：流程要求审核时，把政策改为「启用」必须先审批通过；停用维护保持旧行为
    const gate = businessApprovalGate(priceFlow, editing)
    if (gate.required && form.status === 'active' && !(editing && String(editing.approval_status) === 'approved')) {
      setFormError('该价格政策需审批通过后才能启用：可先以「停用」状态保存，在列表点「提交审核」，审批通过后再编辑为「启用」。当前审批状态：' + gate.statusLabel + '。')
      return
    }
    // 宿主按唯一键约束重复政策；先本地拦一次，给出更直接的编辑提示。
    const duplicate = rows.find((row) => String(row[kindDef.partnerKey]) === String(form.partner_id) &&
      String(row.material_id) === String(form.material_id) &&
      String(row.effective_from || '') === String(form.effective_from) &&
      (!editing || Number(row.id) !== Number(editing.id)))
    if (duplicate) {
      setFormError('该' + kindDef.partnerLabel + '、物料与生效日期的价格政策已存在，请直接编辑原记录。')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        [kindDef.partnerKey]: Number(form.partner_id),
        material_id: Number(form.material_id),
        price,
        tax_rate: taxRate,
        effective_from: form.effective_from,
        effective_to: form.effective_to || '',
        status: form.status || 'active',
        remark: form.remark || '',
      }
      if (editing) await api.put(kindDef.path + '/' + editing.id, payload)
      else await api.post(kindDef.path, payload)
      toast((editing ? '价格政策已保存' : '价格政策已新增') + '（' + kindDef.label + '）', 'success')
      setDrawerOpen(false)
      setEditing(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除价格政策',
      description: '确定删除「' + (row.partner_name || '—') + ' / ' + (row.material_name || '—') + ' / 生效 ' + date(row.effective_from) +
        '」的' + kindDef.label + '政策吗？删除后报价单与采购申请不再带出该价格。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del(kindDef.path + '/' + row.id)
      toast('价格政策已删除', 'success')
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!filtered.length) { toast('当前筛选没有可导出的价格政策', 'warning'); return }
    downloadCsv(kindDef.fileLabel + '-' + todayText() + '.csv',
      [kindDef.partnerLabel + '编码', kindDef.partnerLabel, '物料编码', '物料名称', '规格', '单位', '单价', '税率%', '生效日期', '失效日期', '状态', '生效情况', '审批状态', '审批单号', '备注'],
      filtered.map((row) => [
        row.partner_code || '', row.partner_name || '', row.material_code || '', row.material_name || '', row.material_spec || '', row.unit || '',
        row.price, row.tax_rate, row.effective_from || '', row.effective_to || '',
        String(row.status || 'active') === 'inactive' ? '停用' : '启用', validityOf(row, today).label,
        approvalStatusMeta(row.approval_status).label, (latestOf(row) || {}).number || '', row.remark || '',
      ]))
    toast('已导出 ' + filtered.length + ' 条' + kindDef.label + '政策', 'success')
  }

  const columns = [
    {
      key: 'partner_name', title: kindDef.partnerLabel, width: 190,
      render: (row) => (
        <span title={(row.partner_code ? row.partner_code + ' ' : '') + (row.partner_name || '')}>
          {row.partner_name || <span className="erp-dim">—</span>}
          {row.partner_code ? <span className="erp-small erp-muted"> · {row.partner_code}</span> : null}
        </span>
      ),
    },
    {
      key: 'material_name', title: '物料', width: 190,
      render: (row) => (
        <span title={[row.material_code, row.material_name, row.material_spec].filter(Boolean).join(' ')}>
          {row.material_name || <span className="erp-dim">—</span>}
          {row.material_code ? <span className="erp-small erp-muted"> · {row.material_code}</span> : null}
        </span>
      ),
    },
    { key: 'price', title: '单价', width: 100, align: 'right', render: (row) => <b className="erp-num">{money(row.price)}</b> },
    { key: 'tax_rate', title: '税率%', width: 72, align: 'right', render: (row) => qty(row.tax_rate) },
    { key: 'effective_from', title: '生效日期', width: 96, render: (row) => date(row.effective_from) },
    { key: 'effective_to', title: '失效日期', width: 96, render: (row) => (row.effective_to ? date(row.effective_to) : <span className="erp-small erp-muted">长期有效</span>) },
    {
      key: 'status', title: '状态', width: 116,
      render: (row) => {
        const validity = validityOf(row, today)
        return (
          <span className="erp-tag-list">
            <StatusBadge status={String(row.status || 'active')} />
            {validity.key === 'expired' ? <Badge tone="danger">已失效</Badge> : null}
            {validity.key === 'future' ? <Badge tone="sky">未生效</Badge> : null}
            {validity.key === 'unknown' ? <Badge tone="amber">待完善</Badge> : null}
          </span>
        )
      },
    },
    { key: 'approval_status', title: '审批', width: 76, align: 'center', render: (row) => <ApprovalStatusBadge status={row.approval_status} /> },
    { key: 'remark', title: '备注', optional: true, render: (row) => row.remark || <span className="erp-dim">—</span> },
    {
      key: 'actions', title: '操作', width: 150, align: 'center',
      render: (row) => {
        const items = [
          { key: 'edit', label: '编辑', onClick: () => openEdit(row) },
          { key: 'delete', label: '删除', danger: true, onClick: () => remove(row) },
        ]
        // 未提交审核 / 已驳回 / 已撤销可再次提交审核
        if (canLaunchApproval(row.approval_status)) {
          items.push({ key: 'approval-launch', label: '提交审核', onClick: () => setApprovalRow(approvalDocOf(row, kind)) })
        }
        // 「查看审批」仅待审批申请显示；已通过 / 已驳回 / 已撤销只保留审批状态徽标，不再提供审批动作
        if (row.approval_status === 'pending') {
          items.push({ key: 'approval-view', label: '查看审批', onClick: () => openApprovalFor(row) })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  /** 批量提交审核：价格政策没有单号 / 总金额，按「XSJ-/CGJ- + 主键」与单价合成申请口径。 */
  const runApprovalBatch = async (rowsToRun, helpers) => {
    const result = await submitApprovalBatch({
      docType: flowDocType,
      docs: rowsToRun.map((row) => approvalDocOf(row, kind)),
      confirm,
      toast,
      applicant: (currentUser && (currentUser.display_name || currentUser.username)) || '',
      remark: kindDef.fileLabel + '批量提交审核',
    })
    if (!result) return
    if (helpers && typeof helpers.clear === 'function') helpers.clear()
    listQuery.reload()
    reloadApprovals()
  }

  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const launchers = list.filter((row) => canLaunchApproval(row.approval_status))
    if (!launchers.length) return []
    return [{ key: 'approval-launch', label: '批量提交审核', onClick: async () => { await runApprovalBatch(launchers, helpers) } }]
  }

  const header = (
    <PageHeader
      title="价格政策"
      subtitle="按客户销售价与供应商采购价分别维护有效期价格；报价单、采购申请明细单价留空时按单据日期自动带出。同一口径、物料与生效日期只能有一条政策。"
      actions={(
        <>
          <Button icon="download" onClick={exportCsv} disabled={!filtered.length}>导出</Button>
          <Button icon="plus" variant="primary" onClick={openCreate}>新增{kindDef.label}政策</Button>
        </>
      )}
    />
  )

  if (listQuery.error) {
    return (
      <div>
        {header}
        {backendMissing ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
            <Icon name="alert-triangle" size={14} />
            <span>宿主尚未提供价格政策接口。本页已做空值兜底，待宿主接入 {kindDef.path} 后即可自动恢复。</span>
          </div>
        ) : null}
        <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} />
      </div>
    )
  }

  return (
    <div>
      {header}

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={KINDS.map((item) => ({ key: item.key, label: item.label }))} value={kind} onChange={changeKind} />
      </div>

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label={kindDef.label + '政策'} value={listQuery.loading && !listQuery.data ? '—' : qty(rows.length, 0)} icon="dollar" foot={<span>当前口径全部政策</span>} />
        <Kpi label="生效中" value={listQuery.loading && !listQuery.data ? '—' : qty(activeNowCount, 0)} icon="check-circle" foot={<span>单据日期落在生效区间内</span>} />
        <Kpi label="已失效" value={listQuery.loading && !listQuery.data ? '—' : qty(expiredCount, 0)} icon="alert-triangle" tone="warn" foot={<span>失效日期早于今天</span>} />
        <Kpi label="已停用" value={listQuery.loading && !listQuery.data ? '—' : qty(stoppedCount, 0)} icon="x-circle" foot={<span>启用状态为停用</span>} />
      </div>

      {expiredCount > 0 ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="alert-triangle" size={14} />
          <span>
            当前口径有 <b>{expiredCount}</b> 条价格政策已失效，报价单与采购申请按单据日期不会再带出这些价格；
            如需继续使用，请编辑对应的失效日期。
          </span>
          <Button size="xs" variant="ghost" style={{ marginLeft: 'auto' }} onClick={() => changeFilter(setValidity)('expired')}>只看已失效</Button>
        </div>
      ) : null}

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder={'搜索' + kindDef.partnerLabel + '、物料或备注'} />
            <Select value={partnerId} onChange={(event) => changeFilter(setPartnerId)(event.target.value)} options={partnerOptions} placeholder={'全部' + kindDef.partnerLabel} size="sm" />
            <Select value={materialId} onChange={(event) => changeFilter(setMaterialId)(event.target.value)} options={materialOptions} placeholder="全部物料" size="sm" />
            <Select value={status} onChange={(event) => changeFilter(setStatus)(event.target.value)} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
            <Select value={validity} onChange={(event) => changeFilter(setValidity)(event.target.value)} options={VALIDITY_OPTIONS} placeholder="全部有效期" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {rows.length} 条 · 筛选 {filtered.length} 条</span>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      <DataTable
        dense
        rows={pagedRows}
        rowKey="id"
        columns={columns}
        loading={listQuery.loading}
        batchActions={batchActions}
        footer={filtered.length > 0 ? (
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={filtered.length}
            onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          />
        ) : undefined}
        emptyTitle={'还没有' + kindDef.label + '政策'}
        emptyDescription={'价格政策用于在' + (kind === 'sales' ? '报价单' : '采购申请') + '明细单价留空时按单据日期带出价格；新增后立即生效。'}
        emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增{kindDef.label}政策</Button>}
      />

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑' + kindDef.label + '政策' : '新增' + kindDef.label + '政策'}
        subtitle={'同一' + kindDef.partnerLabel + '、物料与生效日期只能有一条政策；失效日期留空表示长期有效。'}
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存修改' : '创建政策'}</Button>
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        {form.effective_to && form.effective_to < todayText() ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
            <Icon name="alert-triangle" size={14} />
            <span>失效日期早于今天，保存后该政策不会在{kind === 'sales' ? '报价单' : '采购申请'}中带出价格。</span>
          </div>
        ) : null}
        <FormGrid columns={2}>
          <Field label={kindDef.partnerLabel} required>
            <Select value={form.partner_id} onChange={(event) => setForm({ ...form, partner_id: event.target.value })} options={partnerOptions} placeholder={'请选择' + kindDef.partnerLabel} />
          </Field>
          <Field label="物料" required>
            <Select value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })} options={materialOptions} placeholder="请选择物料" />
          </Field>
          <Field label="单价" required hint="不含税单价，报价 / 申请明细留空时按此价格带出">
            <Input type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0.00" inputMode="decimal" />
          </Field>
          <Field label="税率%" hint="0 到 100，默认 13">
            <Input type="number" min="0" max="100" step="0.01" value={form.tax_rate} onChange={(event) => setForm({ ...form, tax_rate: event.target.value })} placeholder="13" inputMode="decimal" />
          </Field>
          <Field label="生效日期" required>
            <Input type="date" value={form.effective_from} onChange={(event) => setForm({ ...form, effective_from: event.target.value })} />
          </Field>
          <Field label="失效日期" hint="留空表示长期有效">
            <Input type="date" value={form.effective_to} onChange={(event) => setForm({ ...form, effective_to: event.target.value })} />
          </Field>
          <Field label="状态">
            <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
          </Field>
          <Field label="备注">
            <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="如年度协议价、促销价" />
          </Field>
        </FormGrid>
        {lookups.loading ? <div className="erp-small erp-muted" style={{ marginTop: 10 }}>正在读取客户、供应商与物料档案…</div> : null}
        {lookups.error ? <div className="erp-small erp-muted" style={{ marginTop: 10 }}>部分基础档案读取失败，下拉选项可能不完整。</div> : null}
      </Drawer>

      <ApprovalWorkflowDrawer
        open={Boolean(approvalTarget)}
        docType={approvalTarget ? approvalTarget.docType : flowDocType}
        docId={approvalTarget ? approvalTarget.docId : 0}
        docLabel={kind === 'sales' ? '销售价格政策' : '采购价格政策'}
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />

      <ApprovalLaunchModal
        open={Boolean(approvalRow)}
        docType={flowDocType}
        doc={approvalRow}
        amountLabel="审批金额（单价）"
        description={kind === 'sales'
          ? '审批申请按当前销售价格政策带出审批金额（单价）；审批通过后回写审批状态，才允许把政策改为「启用」。'
          : '审批申请按当前采购价格政策带出审批金额（单价）；审批通过后回写审批状态，才允许把政策改为「启用」。'}
        onClose={() => setApprovalRow(null)}
        onCreated={() => { listQuery.reload(); reloadApprovals() }}
      />
    </div>
  )
}
