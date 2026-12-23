/**
 * 工程变更（ECN / ECO）：草稿 → 审批中 → 已批准 / 已驳回 → 已应用（或作废关闭）。
 *
 * 变更明细登记受影响的 BOM、图文档与物料；提交、批准、驳回、应用与作废都走宿主状态机。
 * 应用时宿主在事务内把 BOM / 图文档版本落到目标版本，物料只登记影响范围；应用不可撤销。
 * 类型、状态与对象类型字典优先取 /engineering/meta，请求失败时退回内置字典。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useFocusDetail } from '../../focus.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton,
  Input, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, qty, today } from '../../format.js'
import { PrintSheet, defaultDateOf, downloadCsv, materialOptionsOf } from '../supply/kit.jsx'
import { ApprovalLaunchModal } from '../supply/approval-launch.jsx'
import { ApprovalWorkflowDrawer } from '../../approval-flow.jsx'

const FALLBACK_TYPES = [
  { id: 'ECN', label: '设计变更通知' },
  { id: 'ECO', label: '工程变更单' },
]

const FALLBACK_STATUSES = [
  { id: 'draft', label: '草稿' },
  { id: 'reviewing', label: '审批中' },
  { id: 'approved', label: '已批准' },
  { id: 'rejected', label: '已驳回' },
  { id: 'applied', label: '已应用' },
  { id: 'cancelled', label: '已取消' },
]

const FALLBACK_ITEM_TYPES = [
  { id: 'bom', label: 'BOM' },
  { id: 'document', label: '图文档' },
  { id: 'material', label: '物料' },
]

const STATUS_TONES = {
  draft: 'neutral',
  reviewing: 'amber',
  approved: 'accent',
  rejected: 'danger',
  applied: 'success',
  cancelled: 'neutral',
}

const TYPE_TONES = {
  ECN: 'accent',
  ECO: 'sky',
}

const ITEM_TYPE_TONES = {
  bom: 'accent',
  document: 'sky',
  material: 'neutral',
}

/** 审批中心申请状态：流程启用后工程变更的最终结论由审批单回写。 */
const APPROVAL_STATUS_META = {
  pending: { label: '待审批', tone: 'amber' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  cancelled: { label: '已撤销', tone: 'neutral' },
}

const FOCUS_KEY = 'planb-erp.engineering-changes.focus'

/** 审批中心写入的一次性定位：跳转过来时直接打开对应工程变更详情。 */
function takeFocusId() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0
    const raw = window.localStorage.getItem(FOCUS_KEY)
    if (!raw) return 0
    window.localStorage.removeItem(FOCUS_KEY)
    const parsed = JSON.parse(raw)
    const id = Number(parsed && parsed.id)
    return Number.isFinite(id) && id > 0 ? id : 0
  } catch {
    return 0
  }
}

function approvalStatusMetaOf(row) {
  const status = row && row.status ? String(row.status) : ''
  return APPROVAL_STATUS_META[status] || { label: status || '—', tone: 'neutral' }
}

function metaListOf(meta, key, fallback) {
  const list = meta && Array.isArray(meta[key]) ? meta[key].filter((item) => item && item.id) : []
  return list.length ? list : fallback
}

function labelOf(list, id) {
  const found = (Array.isArray(list) ? list : []).find((item) => item.id === id)
  return found ? found.label : id || '—'
}

/**
 * 应用闸门：已批准且生效日期不晚于今天才可应用。
 *
 * 未来生效的变更提前应用会把目标 BOM 的生效日期写成未来，当前生效 BOM 会提前变为
 * 未生效，因此页面按钮禁用并给出原因；服务层同样拒绝，页面只做前置提示。
 */
function applyBlockedReasonOf(row) {
  if (!row || row.status !== 'approved') return ''
  const effective = String(row.effective_date || '')
  if (!effective || effective <= today()) return ''
  return '生效日期 ' + date(effective) + ' 晚于今天 ' + date(today()) + '，未来生效变更需到生效日再应用，不能提前应用。'
}

/** 已批准行的可应用状态：可应用 / 未到生效日；其他状态按状态给出说明。 */
function applyStateOf(row) {
  if (!row) return { label: '—', tone: 'neutral' }
  if (row.status === 'applied') return { label: '已应用', tone: 'success' }
  if (row.status === 'approved') {
    if (applyBlockedReasonOf(row)) return { label: '未到生效日', tone: 'amber' }
    return { label: '可应用', tone: 'success' }
  }
  if (row.status === 'reviewing') return { label: '待审批通过后应用', tone: 'neutral' }
  if (row.status === 'draft') return { label: '草稿，提交审批后可应用', tone: 'neutral' }
  if (row.status === 'rejected') return { label: '已驳回，不可应用', tone: 'danger' }
  if (row.status === 'cancelled') return { label: '已取消，不可应用', tone: 'neutral' }
  return { label: '不可应用', tone: 'neutral' }
}

/** 审批上下文：列表行用当前页最新审批申请，详情用最近一条申请，供 allow 的 approval 规则判定。 */
function approvalContextOf(row, latest) {
  const pending = Boolean(latest && latest.status === 'pending')
  return {
    approvalStatus: latest && latest.status ? latest.status : ((row && row.approval_status) || 'none'),
    approvalPending: pending,
  }
}

const VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,15}$/

/** 目标版本建议：单字母版本顺延一级（A→B），其他格式留空由用户填写。 */
function nextVersionOf(version) {
  const text = String(version || '').trim()
  if (!/^[A-Z]$/i.test(text)) return ''
  const code = text.toUpperCase().charCodeAt(0)
  return code >= 90 ? 'AA' : String.fromCharCode(code + 1)
}

/** 图文档状态字典：与 PLM 页同一套标签，详情与打印展示图纸变更前后状态。 */
const DOC_STATUS_LABELS = { draft: '草稿', released: '已发布', obsolete: '已作废' }
const DOC_STATUS_TONES = { draft: 'neutral', released: 'success', obsolete: 'danger' }

function documentStatusBadge(status) {
  const value = String(status || '')
  return <Badge tone={DOC_STATUS_TONES[value] || 'neutral'}>{DOC_STATUS_LABELS[value] || value || '—'}</Badge>
}

/** 版本前后展示：原版本 → 目标版本，图文档额外给出当前版本与文件版本。 */
function versionArrow(oldVersion, newVersion) {
  return (
    <span className="erp-small">
      <Badge tone="neutral">{oldVersion ? 'v' + oldVersion : '—'}</Badge>
      <span className="erp-muted"> → </span>
      <Badge tone="accent">{newVersion ? 'v' + newVersion : '—'}</Badge>
    </span>
  )
}

let itemSeed = 0

function newItem(patch) {
  itemSeed += 1
  return { key: 'item-' + itemSeed, item_type: 'bom', item_id: '', old_version: '', new_version: '', change_note: '', ...patch }
}

function stopClick(event) {
  event.stopPropagation()
}

function ChangeItemsTable(props) {
  const { items, itemTypes, optionsFor, objectOf, onChange, disabled } = props || {}
  const update = (index, patch) => {
    if (disabled) return
    onChange(items.map((item, position) => (position === index ? { ...item, ...patch } : item)))
  }
  const remove = (index) => {
    if (disabled) return
    onChange(items.filter((item, position) => position !== index))
  }
  const changeItemType = (index, itemType) => {
    update(index, { item_type: itemType, item_id: '', old_version: '', new_version: '', change_note: '' })
  }
  const changeObject = (index, itemId, itemType) => {
    const target = objectOf(itemType, itemId)
    const currentVersion = target && target.version ? String(target.version) : ''
    update(index, {
      item_id: itemId,
      old_version: currentVersion,
      new_version: itemType === 'material' ? '' : nextVersionOf(currentVersion),
    })
  }
  const body = items.length ? items.map((item, index) => {
    const target = item.item_id ? objectOf(item.item_type, item.item_id) : null
    const isVersioned = item.item_type === 'bom' || item.item_type === 'document'
    const targetVersion = String(item.new_version || '').trim()
    const versionFormatBad = Boolean(targetVersion) && !VERSION_PATTERN.test(targetVersion)
    return (
      <tr key={item.key || index}>
        <td style={{ width: 30, textAlign: 'center', color: 'var(--ink-4)' }}>{index + 1}</td>
        <td style={{ width: 104 }}>
          <Select size="sm" value={item.item_type} disabled={disabled}
            options={itemTypes.map((type) => ({ value: type.id, label: type.label }))}
            onChange={(event) => changeItemType(index, event.target.value)} />
        </td>
        <td style={{ width: 250 }}>
          <Select size="sm" value={item.item_id} disabled={disabled} placeholder="选择对象"
            options={optionsFor(item.item_type)} onChange={(event) => changeObject(index, event.target.value, item.item_type)} />
          {item.item_type === 'document' && target ? (
            <div className="erp-small erp-muted" style={{ marginTop: 4, lineHeight: 1.5 }}>
              文件：{target.file_name || '未上传附件'}
              {target.has_file ? '（已上传附件）' : ''}
              {target.material_code ? ' · 物料 ' + target.material_code : ''}
            </div>
          ) : null}
        </td>
        <td style={{ width: 82 }}>
          <Input size="sm" value={item.old_version} disabled={disabled || item.item_type === 'material'} placeholder={isVersioned ? '原版本' : '不适用'}
            onChange={(event) => update(index, { old_version: event.target.value })} ariaLabel="原版本" />
        </td>
        <td style={{ width: 82 }}>
          <Input size="sm" value={item.new_version} disabled={disabled || item.item_type === 'material'} placeholder={item.item_type === 'material' ? '不适用' : '目标版本'}
            onChange={(event) => update(index, { new_version: event.target.value })} ariaLabel="目标版本" />
        </td>
        <td style={{ width: 128 }}>
          {isVersioned ? versionArrow(item.old_version, targetVersion) : <span className="erp-small erp-dim">仅登记影响</span>}
          {versionFormatBad ? <div className="erp-small" style={{ color: 'var(--danger)' }}>版本格式无效</div> : null}
        </td>
        <td>
          <Input size="sm" value={item.change_note} disabled={disabled} placeholder="变更说明，如：风扇由 2 台增至 3 台 / 图纸尺寸调整"
            onChange={(event) => update(index, { change_note: event.target.value })} ariaLabel="变更说明" />
        </td>
        <td style={{ width: 34, textAlign: 'center' }}>
          {disabled ? null : <IconButton icon="trash" label="删除变更项" size={13} danger onClick={() => remove(index)} />}
        </td>
      </tr>
    )
  }) : (
    <tr>
      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--ink-3)', padding: '22px 10px', fontSize: 12 }}>
        还没有变更项，点击下方按钮添加受影响的 BOM、图文档或物料。
      </td>
    </tr>
  )
  return (
    <div>
      <div className="erp-table-wrap" style={{ marginTop: 10 }}>
        <div className="erp-table-scroll">
          <table className="erp-voucher-lines">
            <thead>
              <tr>
                <th style={{ width: 30 }}>行</th>
                <th style={{ width: 104 }}>对象类型</th>
                <th style={{ width: 250 }}>受影响对象</th>
                <th style={{ width: 82 }}>原版本</th>
                <th style={{ width: 82 }}>目标版本</th>
                <th style={{ width: 128 }}>版本前后</th>
                <th>变更说明</th>
                <th style={{ width: 34 }} />
              </tr>
            </thead>
            <tbody>{body}</tbody>
          </table>
        </div>
      </div>
      {disabled ? null : (
        <div className="erp-row" style={{ marginTop: 8 }}>
          <Button size="xs" icon="plus" onClick={() => onChange([...items, newItem()])}>添加变更项</Button>
          <span className="erp-small erp-muted">
            BOM 与图文档必须填写与当前版本不同的目标版本（字母 / 数字 / 点 / 下划线 / 短横线，最多 16 位）；
            图文档应用时还会校验当前版本与文件版本，只允许版本升级；物料只登记影响范围。
          </span>
        </div>
      )}
    </div>
  )
}

export default function EngineeringChangesPage() {
  const { toast, confirm, currentPeriod, bootstrap, refreshBootstrap } = useErp()
  // 工程变更主数据不校验会计期间结账；操作可见性按写权限、状态机、审批申请与生效日判断
  const { allow, canWrite } = useActionGate({})
  const company = (bootstrap && bootstrap.company) || {}
  const companyLabel = company.short_name || company.name || '公司'

  const [tab, setTab] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const metaQuery = useQuery('/engineering/meta')
  const types = metaListOf(metaQuery.data, 'types', FALLBACK_TYPES)
  const statuses = metaListOf(metaQuery.data, 'statuses', FALLBACK_STATUSES)
  const itemTypes = metaListOf(metaQuery.data, 'itemTypes', FALLBACK_ITEM_TYPES)

  const listQuery = useQuery('/engineering/changes', {
    status: tab, type, q: search, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  // 审批流程：默认启用会计节点。流程读取失败或未启用时退回旧单人审批，避免页面不可用
  const flowQuery = useQuery('/approval-flows/engineering_change')
  const approvalFlow = flowQuery.data && flowQuery.data.flow ? flowQuery.data.flow : null
  const approvalFlowEnabled = Boolean(approvalFlow && approvalFlow.enabled &&
    Array.isArray(approvalFlow.nodes) && approvalFlow.nodes.length)

  // 每行最新审批申请：批量按当前页单据 ID 查询，用于展示审批单号 / 状态与「查看审批」
  const rowIds = rows.map((row) => row.id).join(',')
  const latestQuery = useQuery('/approvals/latest',
    { docType: 'engineering_change', docIds: rowIds },
    { enabled: approvalFlowEnabled && Boolean(rowIds) })
  const latestById = useMemo(() => {
    const map = {}
    const list = latestQuery.data && Array.isArray(latestQuery.data.rows) ? latestQuery.data.rows : []
    for (const item of list) map[Number(item.doc_id)] = item
    return map
  }, [latestQuery.data])

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(takeFocusId)
  useFocusDetail('engineering-changes', setDetailId)
  const [printing, setPrinting] = useState(false)
  const [actionId, setActionId] = useState(0)
  const [launchDoc, setLaunchDoc] = useState(null)
  // 就地审批目标：只记单据类型与主键，抽屉自己按 /approvals/latest 查申请
  const [approvalTarget, setApprovalTarget] = useState(null)
  const [opinion, setOpinion] = useState(null)
  const [opinionText, setOpinionText] = useState('')
  const [opinionBusy, setOpinionBusy] = useState(false)

  const detailQuery = useQuery('/engineering/changes/' + detailId, {}, { enabled: detailId > 0 })
  // 详情最近一条审批申请：流程启用时展示审批单号、状态、进度与审批人，并支持跳转审批中心
  const detailApprovalQuery = useQuery('/approvals/latest',
    { docType: 'engineering_change', docId: detailId },
    { enabled: approvalFlowEnabled && detailId > 0 })
  const detailApproval = detailApprovalQuery.data && Array.isArray(detailApprovalQuery.data.rows)
    ? (detailApprovalQuery.data.rows[0] || null)
    : null

  // 变更项下拉只在校验表单时加载，避免列表页多做三次主数据请求。
  const bomsQuery = useQuery('/production/boms', { pageSize: 500 }, { enabled: formOpen })
  const docsQuery = useQuery('/plm/documents', { pageSize: 500 }, { enabled: formOpen })
  const materialsQuery = useQuery('/basedata/materials', { pageSize: 1000 }, { enabled: formOpen })
  const boms = (bomsQuery.data && Array.isArray(bomsQuery.data.rows)) ? bomsQuery.data.rows : []
  const documents = (docsQuery.data && Array.isArray(docsQuery.data.rows)) ? docsQuery.data.rows : []
  const materials = (materialsQuery.data && Array.isArray(materialsQuery.data.rows)) ? materialsQuery.data.rows : []
  const materialOptions = useMemo(() => materialOptionsOf(materials), [materials])

  const itemsOfType = (itemType) => {
    if (itemType === 'bom') return boms
    if (itemType === 'document') return documents
    return materials
  }

  const objectOf = (itemType, itemId) => itemsOfType(itemType)
    .find((row) => String(row.id) === String(itemId)) || null

  const optionsFor = (itemType) => itemsOfType(itemType).map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.name || '') +
      (row.version ? ' · 版本 ' + row.version : '') +
      (itemType !== 'material' ? '' : ' · ' + (row.unit || '')),
  }))

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  /** 工程变更与审批单联动刷新：流程启用时同时刷新当前页与详情的最新审批申请。 */
  const reloadAll = () => {
    listQuery.reload()
    if (detailId) {
      detailQuery.reload()
      if (approvalFlowEnabled) detailApprovalQuery.reload()
    }
    if (approvalFlowEnabled) latestQuery.reload()
  }

  const openCreate = () => {
    setForm({
      id: 0, title: '', type: types[0] ? types[0].id : 'ECN', material_id: '', reason: '', description: '',
      effective_date: defaultDateOf(currentPeriod), items: [newItem()],
    })
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = async (row) => {
    if (!row) return
    let detail = detailId === row.id ? detailQuery.data : null
    if (!detail) {
      try {
        detail = await api.get('/engineering/changes/' + row.id)
      } catch (error) {
        toast(error.message || '读取工程变更失败', 'danger')
        return
      }
    }
    const header = (detail && detail.row) ? detail.row : row
    const items = (detail && Array.isArray(detail.items)) ? detail.items : []
    setForm({
      id: header.id,
      title: header.title || '',
      type: header.type || 'ECN',
      material_id: header.material_id === null || header.material_id === undefined ? '' : String(header.material_id),
      reason: header.reason || '',
      description: header.description || '',
      effective_date: header.effective_date || defaultDateOf(currentPeriod),
      items: items.length
        ? items.map((item) => newItem({
          item_type: item.item_type,
          item_id: String(item.item_id),
          old_version: item.old_version || '',
          new_version: item.new_version || '',
          change_note: item.change_note || '',
        }))
        : [newItem()],
    })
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
    if (!form) return
    if (!String(form.title || '').trim()) { setFormError('请填写变更标题。'); return }
    if (!form.effective_date) { setFormError('请选择变更生效日期。'); return }
    const items = (form.items || []).filter((item) => item.item_type && item.item_id)
    if (!items.length) { setFormError('请至少填写一项受影响的 BOM、图文档或物料。'); return }
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index]
      const isVersioned = item.item_type === 'bom' || item.item_type === 'document'
      if (isVersioned && !String(item.new_version || '').trim()) {
        setFormError('第 ' + (index + 1) + ' 行 BOM / 图文档需要填写目标版本。')
        return
      }
      if (isVersioned && String(item.old_version || '').trim() === String(item.new_version || '').trim()) {
        setFormError('第 ' + (index + 1) + ' 行目标版本必须与原版本不同。')
        return
      }
      if (isVersioned && !VERSION_PATTERN.test(String(item.new_version || '').trim())) {
        setFormError('第 ' + (index + 1) + ' 行目标版本格式无效：只能包含字母、数字、点、下划线与短横线，最多 16 位。')
        return
      }
    }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        title: String(form.title).trim(),
        type: form.type || 'ECN',
        material_id: form.material_id ? Number(form.material_id) : undefined,
        reason: form.reason || undefined,
        description: form.description || undefined,
        effective_date: form.effective_date,
        items: items.map((item) => ({
          item_type: item.item_type,
          item_id: Number(item.item_id),
          old_version: item.old_version || undefined,
          new_version: item.new_version || undefined,
          change_note: item.change_note || undefined,
        })),
      }
      const data = form.id
        ? await api.put('/engineering/changes/' + form.id, payload)
        : await api.post('/engineering/changes', payload)
      const saved = data && data.row ? data.row : null
      toast((form.id ? '工程变更已保存' : '工程变更已创建') + (saved ? '：' + saved.number : ''), 'success')
      setFormOpen(false)
      setForm(null)
      reloadAll()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runSubmit = async (row) => {
    const ok = await confirm({
      title: '提交工程变更审批',
      description: '提交后变更单进入审批中，草稿阶段结束，审批前不能再修改变更项。',
      confirmText: '提交审批',
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.post('/engineering/changes/' + row.id + '/submit')
      toast('工程变更已提交审批', 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '提交失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  // 流程启用时「提交审批」走审批中心：宿主创建审批申请时把草稿置为审批中，结论由审批单回写
  const openLaunchApproval = (row) => {
    if (!row) return
    setLaunchDoc(row)
  }

  const closeLaunchApproval = () => {
    setLaunchDoc(null)
  }

  const onApprovalCreated = () => {
    setLaunchDoc(null)
    reloadAll()
  }

  /** 就地打开当前工程变更的审批流抽屉，不再跳审批中心总列表。 */
  const openApprovalFor = (row) => {
    if (!row) return
    setApprovalTarget({ docType: 'engineering_change', docId: Number(row.id) || 0, number: row.number || '' })
  }

  /** 审批结论由审批单回写变更状态，操作后刷新列表、详情、审批进度与顶栏待办角标。 */
  const onApprovalChanged = () => { reloadAll(); refreshBootstrap() }

  const openOpinion = (mode, row) => {
    setOpinion({ mode, row })
    setOpinionText('')
  }

  const closeOpinion = () => {
    if (opinionBusy) return
    setOpinion(null)
    setOpinionText('')
  }

  const submitOpinion = async () => {
    if (!opinion || !opinion.row) return
    const { mode, row } = opinion
    const text = String(opinionText || '').trim()
    if (mode === 'reject' && !text) { toast('请填写驳回原因', 'warning'); return }
    setOpinionBusy(true)
    try {
      if (mode === 'approve') {
        await api.post('/engineering/changes/' + row.id + '/approve', { comment: text || undefined })
        toast('工程变更已批准，可在详情中确认应用', 'success')
      } else {
        await api.post('/engineering/changes/' + row.id + '/reject', { reason: text })
        toast('工程变更已驳回', 'success')
      }
      setOpinion(null)
      setOpinionText('')
      reloadAll()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    } finally {
      setOpinionBusy(false)
    }
  }

  const runApply = async (row) => {
    const blocked = applyBlockedReasonOf(row)
    if (blocked) { toast(blocked, 'warning'); return }
    const ok = await confirm({
      title: '应用工程变更',
      description: '应用后宿主会在事务内把 BOM 版本更新为目标版本并置为启用、图文档版本更新为目标版本并置为已发布（生效日期为空时补写变更生效日期）；物料明细只登记影响范围。应用不可撤销，任一对象缺失将整体回滚。' +
        '生效日期晚于今天的变更不能提前应用，需到生效日再应用。',
      confirmText: '应用变更',
    })
    if (!ok) return
    setActionId(row.id)
    try {
      const data = await api.post('/engineering/changes/' + row.id + '/apply', { effective_date: row.effective_date || undefined })
      const applied = data && data.applied ? data.applied : null
      toast('工程变更已应用' + (applied
        ? '：BOM ' + (applied.boms || 0) + ' 项、图文档 ' + (applied.documents || 0) + ' 项、物料 ' + (applied.materials || 0) + ' 项'
        : ''), 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '应用失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const runCancel = async (row) => {
    const ok = await confirm({
      title: '作废工程变更',
      description: '作废后变更单状态变为「已取消」，不再接受审批与应用；已应用的变更不能作废。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.post('/engineering/changes/' + row.id + '/cancel')
      toast('工程变更已作废', 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '作废失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const removeChange = async (row) => {
    const ok = await confirm({
      title: '删除工程变更',
      description: '确定删除草稿「' + (row.number || '') + ' · ' + (row.title || '') + '」吗？只有草稿可以删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.del('/engineering/changes/' + row.id)
      toast('工程变更已删除', 'success')
      setDetailId(0)
      reloadAll()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的工程变更', 'warning'); return }
    downloadCsv('工程变更-' + date(defaultDateOf(currentPeriod)) + '.csv',
      ['变更编号', '标题', '类型', '主物料', '申请人', '生效日期', '状态', '变更项数', '审批人', '审批意见'],
      rows.map((row) => [
        row.number, row.title, row.type, row.material_code || '', row.applicant || '',
        row.effective_date || '', labelOf(statuses, row.status), row.item_count || 0,
        row.reviewer || '', row.review_comment || '',
      ]))
    toast('已导出 ' + rows.length + ' 条工程变更', 'success')
  }

  const rowActions = (row) => {
    const busyRow = actionId === row.id
    const latest = latestById[Number(row.id)] || null
    const approvalCtx = approvalContextOf(row, latest)
    // 流程启用时以审批中心结论为准；流程启用前已进入审批中的历史变更没有审批单，退回旧单人审批
    const legacyReviewing = row.status === 'reviewing' && (!approvalFlowEnabled || !latest)
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    // 查看审批是只读动作：流程启用且已发起过审批时始终保留
    if (approvalFlowEnabled && latest) {
      items.push({ key: 'approval', label: '查看审批', disabled: busyRow, onClick: () => openApprovalFor(row) })
    }
    if (!canWrite) return items
    if (row.status === 'draft') {
      if (allow({ statuses: ['draft'], approval: 'not_pending' }, row, approvalCtx)) {
        items.push({ key: 'edit', label: '编辑', disabled: busyRow, onClick: () => openEdit(row) })
      }
      // 已有待审批 / 已通过申请时不再显示提交，避免重复发起
      if (allow({ statuses: ['draft'], approval: 'launchable' }, row, approvalCtx)) {
        items.push({
          key: 'submit',
          label: '提交审批',
          disabled: busyRow,
          onClick: () => (approvalFlowEnabled ? openLaunchApproval(row) : runSubmit(row)),
        })
      }
      if (allow({ statuses: ['draft'] }, row, approvalCtx)) {
        items.push({ key: 'cancel', label: '作废', danger: true, disabled: busyRow, onClick: () => runCancel(row) })
      }
    } else if (row.status === 'reviewing') {
      if (legacyReviewing && allow({ statuses: ['reviewing'], approval: 'not_pending' }, row, approvalCtx)) {
        items.push({ key: 'approve', label: '批准', disabled: busyRow, onClick: () => openOpinion('approve', row) })
        items.push({ key: 'reject', label: '驳回', danger: true, disabled: busyRow, onClick: () => openOpinion('reject', row) })
      }
      if (allow({ statuses: ['reviewing'] }, row, approvalCtx)) {
        items.push({ key: 'cancel', label: '作废', danger: true, disabled: busyRow, onClick: () => runCancel(row) })
      }
    } else if (row.status === 'approved') {
      // 未到生效日直接不显示应用，生效日与未到生效日状态保留在列表「生效日期」列与详情
      if (allow({ statuses: ['approved'], when: (item) => !applyBlockedReasonOf(item) }, row, approvalCtx)) {
        items.push({ key: 'apply', label: '应用', disabled: busyRow, onClick: () => runApply(row) })
      }
      if (allow({ statuses: ['approved'] }, row, approvalCtx)) {
        items.push({ key: 'cancel', label: '作废', danger: true, disabled: busyRow, onClick: () => runCancel(row) })
      }
    }
    return items
  }

  const columns = [
    { key: 'number', title: '变更编号', width: 140, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'title', title: '标题', width: 210, render: (row) => <span title={row.title || ''}>{row.title}</span> },
    {
      key: 'type', title: '类型', width: 88,
      render: (row) => <Badge tone={TYPE_TONES[row.type] || 'neutral'}>{row.type}</Badge>,
    },
    {
      key: 'material', title: '主物料', width: 160,
      render: (row) => (row.material_code
        ? <span title={row.material_name || ''}><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <span className="erp-dim">未关联物料</span>),
    },
    { key: 'status', title: '状态', width: 82, render: (row) => <Badge tone={STATUS_TONES[row.status] || 'neutral'}>{labelOf(statuses, row.status)}</Badge> },
    {
      key: 'effective_date', title: '生效日期', width: 152,
      render: (row) => {
        if (!row.effective_date) return <span className="erp-dim">未设置</span>
        const blocked = Boolean(applyBlockedReasonOf(row))
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {date(row.effective_date)}
            {blocked ? <Badge tone="amber">未到生效日</Badge> : null}
          </span>
        )
      },
    },
    approvalFlowEnabled ? {
      key: 'approval', title: '审批单', width: 136,
      render: (row) => {
        const latest = latestById[Number(row.id)]
        if (!latest) return <span className="erp-dim">未发起</span>
        const meta = approvalStatusMetaOf(latest)
        return (
          <span className="erp-small" title={latest.number + ' · ' + meta.label}>
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <span className="erp-muted"> {latest.number}</span>
          </span>
        )
      },
    } : null,
    {
      key: 'actions', title: '操作', width: 170, sticky: 'right',
      render: (row) => (
        <div onClick={stopClick}><RowActions items={rowActions(row)} /></div>
      ),
    },
  ].filter(Boolean)

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailItems = (detail && Array.isArray(detail.items)) ? detail.items : []

  /** 图文档变更项：详情与打印单独展示变更前后版本、当前版本、文件版本与附件。 */
  const documentItems = detailItems.filter((item) => item.item_type === 'document')
  const itemColumns = [
    {
      key: 'item_type', title: '对象类型', width: 92,
      render: (item) => <Badge tone={ITEM_TYPE_TONES[item.item_type] || 'neutral'}>{labelOf(itemTypes, item.item_type)}</Badge>,
    },
    {
      key: 'object', title: '受影响对象', width: 230,
      render: (item) => (item.exists === false
        ? <span><span className="erp-strong">{item.item_code}</span> <Badge tone="danger">对象已删除</Badge></span>
        : <span title={item.item_name || ''}><span className="erp-strong">{item.item_code}</span> {item.item_name || ''}</span>),
    },
    { key: 'old_version', title: '变更前版本', width: 92, render: (item) => (item.old_version ? <Badge tone="neutral">v{item.old_version}</Badge> : <span className="erp-dim">—</span>) },
    { key: 'new_version', title: '变更后版本', width: 92, render: (item) => (item.new_version ? <Badge tone="accent">v{item.new_version}</Badge> : <span className="erp-dim">—</span>) },
    {
      key: 'current_version', title: '当前版本', width: 96,
      render: (item) => (item.current_version ? <Badge tone="neutral">v{item.current_version}</Badge> : <span className="erp-dim">—</span>),
    },
    {
      key: 'file', title: '图纸文件', width: 200,
      render: (item) => (item.item_type !== 'document'
        ? <span className="erp-dim">—</span>
        : <span className="erp-small" title={item.file_name || ''}>
          {item.file_name || (item.has_file ? '已上传附件' : '未上传附件')}
          <span className="erp-muted">{item.file_version ? ' · 文件 v' + item.file_version : ''}</span>
        </span>),
    },
    { key: 'change_note', title: '变更说明', width: 220, render: (item) => item.change_note || <span className="erp-dim">—</span> },
    { key: 'applied_at', title: '应用时间', width: 114, render: (item) => (item.applied_at ? dateTime(item.applied_at) : <span className="erp-dim">未应用</span>) },
  ]

  const tabItems = [{ key: '', label: '全部', count: summary.total }].concat(
    statuses.map((item) => ({ key: item.id, label: item.label, count: summary[item.id] })),
  )

  // 打印纸面：复用详情数据，纸面展示受影响对象与图纸变更前后，打印结束回到详情
  if (printing) {
    if (detailQuery.error) {
      return (
        <div>
          <ErrorBlock error={detailQuery.error} title="读取变更单失败" onRetry={() => detailQuery.reload()} />
          <div style={{ marginTop: 10 }}>
            <Button icon="arrow-left" onClick={() => setPrinting(false)}>返回详情</Button>
          </div>
        </div>
      )
    }
    if (!detailRow) return <div className="erp-loading"><span className="erp-spinner" />正在准备打印纸面…</div>
    return (
      <PrintSheet
        title={detailRow.type === 'ECO' ? '工程变更单（ECO）' : '工程变更通知单（ECN）'}
        company={companyLabel}
        meta={[
          detailRow.number || '',
          detailRow.type || 'ECN',
          labelOf(statuses, detailRow.status),
          '生效日期 ' + (detailRow.effective_date ? date(detailRow.effective_date) : '—'),
        ]}
        onClose={() => setPrinting(false)}
      >
        <table className="erp-report-table" style={{ marginBottom: 14 }}>
          <tbody>
            <tr>
              <th style={{ width: 96 }}>变更编号</th>
              <td>{detailRow.number || '—'}</td>
              <th style={{ width: 96 }}>变更类型</th>
              <td>{detailRow.type + ' · ' + labelOf(types, detailRow.type)}</td>
            </tr>
            <tr>
              <th>主物料</th>
              <td>{detailRow.material_code ? detailRow.material_code + ' · ' + (detailRow.material_name || '') : '未关联'}</td>
              <th>申请人</th>
              <td>{detailRow.applicant || '—'}</td>
            </tr>
            <tr>
              <th>变更原因</th>
              <td colSpan={3}>{detailRow.reason || '—'}</td>
            </tr>
            <tr>
              <th>变更说明</th>
              <td colSpan={3}>{detailRow.description || '—'}</td>
            </tr>
            <tr>
              <th>审批结论</th>
              <td>{detailRow.reviewer ? detailRow.reviewer + ' · ' + labelOf(statuses, detailRow.status) : '尚未审批'}</td>
              <th>审批时间</th>
              <td>{detailRow.reviewed_at ? dateTime(detailRow.reviewed_at) : '—'}</td>
            </tr>
          </tbody>
        </table>
        <div className="erp-report-title" style={{ fontSize: 14, margin: '4px 0 8px' }}>受影响对象与版本</div>
        <table className="erp-report-table">
          <thead>
            <tr>
              <th>类型</th>
              <th>受影响对象</th>
              <th>变更前版本</th>
              <th>变更后版本</th>
              <th>当前版本</th>
              <th>变更说明</th>
            </tr>
          </thead>
          <tbody>
            {detailItems.map((item) => (
              <tr key={item.id}>
                <td>{labelOf(itemTypes, item.item_type)}</td>
                <td>{item.item_code + ' ' + (item.item_name || '')}</td>
                <td>{item.old_version || '—'}</td>
                <td>{item.new_version || '—'}</td>
                <td>{item.current_version || '—'}</td>
                <td>{item.change_note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {documentItems.length ? (
          <>
            <div className="erp-report-title" style={{ fontSize: 14, margin: '16px 0 8px' }}>图纸变更前后</div>
            <table className="erp-report-table">
              <thead>
                <tr>
                  <th>图纸编号</th>
                  <th>图纸名称</th>
                  <th>变更前</th>
                  <th>变更后</th>
                  <th>当前版本</th>
                  <th>文件版本</th>
                  <th>文件名</th>
                </tr>
              </thead>
              <tbody>
                {documentItems.map((item) => (
                  <tr key={'print-doc-' + item.id}>
                    <td>{item.item_code}</td>
                    <td>{item.item_name || '—'}</td>
                    <td>{item.old_version || '—'}</td>
                    <td>{item.new_version || '—'}</td>
                    <td>{item.current_version || '—'}</td>
                    <td>{item.file_version ? '文件 v' + item.file_version : (item.has_file ? '待生成' : '无附件')}</td>
                    <td>{item.file_name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : null}
        <div className="erp-small" style={{ marginTop: 12, color: 'var(--ink-3)' }}>
          说明：应用后 BOM 版本更新为目标版本并置为启用；图文档更新为目标版本并置为已发布，
          应用时校验当前版本与文件版本，只允许版本升级；物料明细只登记影响范围。
        </div>
      </PrintSheet>
    )
  }

  return (
    <div>
      <PageHeader
        title="工程变更"
        subtitle={(canWrite ? 'ECN 设计变更通知 / ECO 工程变更单' : '只读查看 ECN 设计变更通知 / ECO 工程变更单') +
          ' · 草稿 → 审批中 → 已批准 → 已应用；应用后 BOM 与图文档版本生效'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新建变更</Button> : null}
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={tabItems} value={tab} onChange={(value) => { setTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder="搜索变更编号、标题、原因或物料" />
            <Select value={type} onChange={(event) => changeFilter(setType)(event.target.value)}
              options={types.map((item) => ({ value: item.id, label: item.id + ' ' + item.label }))} placeholder="全部类型" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 条</span>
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
          emptyTitle={tab || type || search ? '没有匹配的工程变更' : '还没有工程变更'}
          emptyDescription="登记受影响的 BOM、图文档或物料，提交审批；批准后应用即可让目标版本生效。"
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建变更</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑工程变更' : '新建工程变更'}
        subtitle="填写标题、类型与生效日期，并至少登记一项受影响的 BOM、图文档或物料；保存为草稿后再提交审批。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '创建变更'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="变更标题" required span={2}><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="如：控制柜散热方案变更（风冷升级）" /></Field>
              <Field label="变更类型" required>
                <Select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}
                  options={types.map((item) => ({ value: item.id, label: item.id + ' ' + item.label }))} />
              </Field>
              <Field label="主物料" hint="可空；影响范围以变更项为准">
                <Select value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })}
                  options={materialOptions} placeholder="不关联主物料" />
              </Field>
              <Field label="生效日期" required hint="晚于今天的变更需到生效日才能应用">
                <Input type="date" value={form.effective_date} onChange={(event) => setForm({ ...form, effective_date: event.target.value })} />
              </Field>
              <Field label="变更原因" span={3}><Textarea rows={2} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="变更背景与触发原因" /></Field>
              <Field label="变更说明" span={3}><Textarea rows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="变更范围、影响评估与实施要求" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">受影响的变更项</div>
              <div className="erp-small erp-muted">同一对象在同一变更内只能出现一次</div>
            </div>
            <ChangeItemsTable
              items={form.items || []}
              itemTypes={itemTypes}
              optionsFor={optionsFor}
              objectOf={objectOf}
              onChange={(items) => setForm({ ...form, items })}
            />
            <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
              <Icon name="info" size={14} />
              <span>保存为草稿后可继续修改；提交进入审批中后不能再改，审批通过后由“应用”把 BOM / 图文档版本落到目标版本，物料只登记影响范围。变更单与明细不锁定对象版本，应用前请确认目标版本仍可用；生效日期晚于今天的变更需到生效日才能应用，避免当前生效 BOM 被提前改期。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '工程变更详情'}
        subtitle={detailRow ? (detailRow.title || '') + ' · ' + (detailRow.type || '') + ' · ' + labelOf(statuses, detailRow.status) : '正在读取工程变更'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrinting(true)}>打印变更单</Button>
            {approvalFlowEnabled && detailApproval ? (
              <Button icon="check-circle" onClick={() => openApprovalFor(detailRow)} disabled={actionId === detailRow.id}>
                查看审批 {detailApproval.number}
              </Button>
            ) : null}
            {allow({ statuses: ['draft'], approval: 'not_pending' }, detailRow, approvalContextOf(detailRow, detailApproval)) ? (
              <>
                <Button icon="trash" variant="outline" onClick={() => removeChange(detailRow)} disabled={actionId === detailRow.id}>删除</Button>
                <Button icon="archive" variant="danger" onClick={() => runCancel(detailRow)} disabled={actionId === detailRow.id}>作废</Button>
                <Button icon="edit" onClick={() => openEdit(detailRow)} disabled={actionId === detailRow.id}>编辑</Button>
              </>
            ) : null}
            {allow({ statuses: ['draft'], approval: 'launchable' }, detailRow, approvalContextOf(detailRow, detailApproval)) ? (
              <>
                <Button icon="send" variant="primary"
                  onClick={() => (approvalFlowEnabled ? openLaunchApproval(detailRow) : runSubmit(detailRow))}
                  disabled={actionId === detailRow.id}>提交审批</Button>
              </>
            ) : null}
            {allow({ statuses: ['reviewing'] }, detailRow, approvalContextOf(detailRow, detailApproval)) ? (
              <>
                <Button icon="archive" variant="danger" onClick={() => runCancel(detailRow)} disabled={actionId === detailRow.id}>作废</Button>
                {approvalFlowEnabled && detailApproval ? null : (
                  <>
                    <Button icon="x-circle" variant="outline" onClick={() => openOpinion('reject', detailRow)} disabled={actionId === detailRow.id}>驳回</Button>
                    <Button icon="check-circle" variant="primary" onClick={() => openOpinion('approve', detailRow)} disabled={actionId === detailRow.id}>批准</Button>
                  </>
                )}
              </>
            ) : null}
            {allow({ statuses: ['approved'] }, detailRow, approvalContextOf(detailRow, detailApproval)) ? (
              <>
                <Button icon="archive" variant="danger" onClick={() => runCancel(detailRow)} disabled={actionId === detailRow.id}>作废</Button>
                {allow({ statuses: ['approved'], when: (item) => !applyBlockedReasonOf(item) }, detailRow, approvalContextOf(detailRow, detailApproval)) ? (
                  <Button icon="play" variant="primary" onClick={() => runApply(detailRow)} disabled={actionId === detailRow.id}>
                    应用变更
                  </Button>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取工程变更…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '变更编号', value: detailRow.number },
              { label: '标题', value: detailRow.title },
              { label: '类型', value: <Badge tone={TYPE_TONES[detailRow.type] || 'neutral'}>{detailRow.type + ' ' + labelOf(types, detailRow.type)}</Badge> },
              { label: '状态', value: <Badge tone={STATUS_TONES[detailRow.status] || 'neutral'}>{labelOf(statuses, detailRow.status)}</Badge> },
              { label: '主物料', value: detailRow.material_code ? detailRow.material_code + ' · ' + (detailRow.material_name || '') : '未关联主物料' },
              {
                label: '生效日期',
                value: detailRow.effective_date ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {date(detailRow.effective_date)}
                    {detailRow.effective_reached === false ? <Badge tone="amber">未到生效日</Badge> : null}
                  </span>
                ) : '—',
              },
              {
                label: '可应用状态',
                value: (() => {
                  const state = applyStateOf(detailRow)
                  return <Badge tone={state.tone}>{state.label}</Badge>
                })(),
              },
              { label: '变更原因', value: detailRow.reason || '—' },
              { label: '变更说明', value: detailRow.description || '—' },
            ]} />

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>受影响对象（{detailItems.length} 项）</div>
            <DataTable dense rows={detailItems} rowKey="id" columns={itemColumns} loading={false}
              selectable={false} filterable={false} emptyTitle="没有变更项"
              emptyDescription="草稿可编辑补充受影响的 BOM、图文档或物料。" />

            {documentItems.length ? (
              <>
                <div className="erp-divider" />
                <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                  <div className="erp-small erp-strong">图纸变更前后（{documentItems.length} 项）</div>
                  <div className="erp-small erp-muted">应用时校验当前版本 / 文件版本，只允许版本升级</div>
                </div>
                <table className="erp-report-table">
                  <thead>
                    <tr>
                      <th>图纸编号</th>
                      <th>图纸名称</th>
                      <th>变更前</th>
                      <th>变更后</th>
                      <th>当前版本</th>
                      <th>文件版本</th>
                      <th>文件名</th>
                      <th>图纸状态</th>
                      <th>应用时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentItems.map((item) => (
                      <tr key={item.id}>
                        <td>{item.item_code}</td>
                        <td>{item.item_name || '—'}</td>
                        <td>{item.old_version ? <Badge tone="neutral">v{item.old_version}</Badge> : '—'}</td>
                        <td>{item.new_version ? <Badge tone="accent">v{item.new_version}</Badge> : '—'}</td>
                        <td>{item.current_version ? <Badge tone="neutral">v{item.current_version}</Badge> : '—'}</td>
                        <td>{item.file_version ? '文件 v' + item.file_version : (item.has_file ? '待生成' : '无附件')}</td>
                        <td>{item.file_name || '—'}</td>
                        <td>{documentStatusBadge(item.item_status)}</td>
                        <td>{item.applied_at ? dateTime(item.applied_at) : <span className="erp-dim">未应用</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="erp-small erp-muted" style={{ marginTop: 6 }}>
                  「变更前」为登记变更时的版本，「变更后」为应用后的目标版本；应用成功后当前版本应等于目标版本，
                  有附件的图纸会追加一条文件版本快照，可在「图文档 · 文件版本历史」中下载追溯。
                </div>
              </>
            ) : null}

            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>审批记录</div>
            <DescriptionList items={[
              { label: '申请人', value: detailRow.applicant || '—' },
              { label: '申请时间', value: dateTime(detailRow.created_at) },
              { label: '审批人', value: detailRow.reviewer || '尚未审批' },
              { label: '审批时间', value: detailRow.reviewed_at ? dateTime(detailRow.reviewed_at) : '—' },
              { label: '审批意见', value: detailRow.review_comment || '—' },
              { label: '应用时间', value: detailRow.applied_at ? dateTime(detailRow.applied_at) : '未应用' },
            ]} />

            {approvalFlowEnabled ? (
              <>
                <div className="erp-divider" />
                <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                  <div className="erp-small erp-strong">审批申请</div>
                  {detailApproval ? (
                    <Button size="xs" icon="check-circle" onClick={() => openApprovalFor(detailRow)}>就地查看审批流</Button>
                  ) : null}
                </div>
                {detailApprovalQuery.error ? (
                  <div className="erp-small erp-muted">
                    审批申请读取失败：{detailApprovalQuery.error.message || '未知错误'}；可刷新重试，或到审批中心按工程变更筛选查看。
                  </div>
                ) : detailApproval ? (
                  <DescriptionList items={[
                    { label: '审批单号', value: detailApproval.number },
                    {
                      label: '审批状态',
                      value: <Badge tone={approvalStatusMetaOf(detailApproval).tone}>{approvalStatusMetaOf(detailApproval).label}</Badge>,
                    },
                    { label: '审批进度', value: detailApproval.progress_label || ('第 ' + (Number(detailApproval.current_node_no) || 1) + '/' + (Number(detailApproval.node_count) || 1) + ' 节点') },
                    { label: '当前审批人', value: detailApproval.assigned_label || '—' },
                    { label: '审批申请人', value: detailApproval.applicant || '—' },
                    { label: '发起时间', value: detailApproval.created_at ? dateTime(detailApproval.created_at) : '—' },
                    { label: '审批时间', value: detailApproval.decided_at ? dateTime(detailApproval.decided_at) : '—' },
                    { label: '审批意见', value: detailApproval.decision_comment || '—' },
                  ]} />
                ) : (
                  <div className="erp-small erp-muted">
                    {detailApprovalQuery.loading
                      ? '正在读取审批申请…'
                      : '尚未关联审批申请；流程启用前的历史审批中变更可继续用单人批准 / 驳回，或作废后重新登记。'}
                  </div>
                )}
                <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                  <Icon name="info" size={14} />
                  <span>审批流程已启用：提交后按「系统设置 · 审批流程」配置的节点逐级审批，可直接在本单据内处理；最终通过 / 驳回由审批单回写本变更状态；审批中不再提供单人批准 / 驳回按钮。</span>
                </div>
              </>
            ) : null}

            {detailRow.status === 'approved' && applyBlockedReasonOf(detailRow) ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>
                  已批准但未到生效日：{applyBlockedReasonOf(detailRow)}
                  变更在生效日当天及之后才能应用，当前 BOM 生效版本不会被提前改期。
                </span>
              </div>
            ) : null}
            {detailRow.status === 'approved' && !applyBlockedReasonOf(detailRow) ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="info" size={14} />
                <span>已批准且已到生效日：点「应用变更」后宿主在事务内更新 BOM / 图文档版本并写入生效日期，物料只登记影响范围；应用不可撤销，请先确认目标版本。</span>
              </div>
            ) : null}
            {detailRow.status === 'applied' ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="check-circle" size={14} />
                <span>已应用：BOM 与图文档版本已更新并生效，物料主数据不变；如需再次变更请新建工程变更。</span>
              </div>
            ) : null}
            {detailRow.status === 'draft' ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="info" size={14} />
                <span>草稿可修改与删除；提交审批后进入「审批中」，审批通过后必须再点「应用」才会更新 BOM / 图文档版本。</span>
              </div>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回工程变更数据" />}
      </Drawer>

      <ApprovalLaunchModal
        open={Boolean(launchDoc)}
        docType="engineering_change"
        doc={launchDoc ? {
          id: launchDoc.id,
          number: launchDoc.number,
          total: 0,
          approval_status: latestById[Number(launchDoc.id)] ? latestById[Number(launchDoc.id)].status : 'none',
        } : null}
        onClose={closeLaunchApproval}
        onCreated={onApprovalCreated}
      />

      <ApprovalWorkflowDrawer
        open={Boolean(approvalTarget)}
        docType="engineering_change"
        docId={approvalTarget ? approvalTarget.docId : 0}
        docLabel="工程变更"
        docNumber={approvalTarget ? approvalTarget.number : ''}
        onClose={() => setApprovalTarget(null)}
        onChanged={onApprovalChanged}
      />

      <Modal
        open={Boolean(opinion)}
        title={opinion && opinion.mode === 'reject' ? '驳回工程变更' : '批准工程变更'}
        size="sm"
        onClose={closeOpinion}
        footer={(
          <>
            <Button variant="ghost" onClick={closeOpinion} disabled={opinionBusy}>取消</Button>
            <Button variant={opinion && opinion.mode === 'reject' ? 'danger' : 'primary'} onClick={submitOpinion} busy={opinionBusy}>
              {opinion && opinion.mode === 'reject' ? '确认驳回' : '确认批准'}
            </Button>
          </>
        )}
      >
        {opinion && opinion.row ? (
          <>
            <div className="erp-small erp-muted" style={{ marginBottom: 8 }}>{opinion.row.number + ' · ' + (opinion.row.title || '')}</div>
            <Field label={opinion.mode === 'reject' ? '驳回原因' : '审批意见（可选）'} required={opinion.mode === 'reject'}>
              <Textarea rows={3} value={opinionText} onChange={(event) => setOpinionText(event.target.value)}
                placeholder={opinion.mode === 'reject' ? '填写驳回原因，例如：目标版本与在产版本冲突' : '填写审批意见，留空也可批准'} />
            </Field>
            {opinion.mode === 'reject' ? (
              <div className="erp-small erp-muted" style={{ marginTop: 6 }}>驳回后不可再次提交，需要新建工程变更。</div>
            ) : null}
          </>
        ) : null}
      </Modal>
    </div>
  )
}
