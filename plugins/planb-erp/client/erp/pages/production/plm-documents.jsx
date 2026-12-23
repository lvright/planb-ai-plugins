/**
 * 图文档：按物料挂接的图纸、规范与 3D 模型档案。
 *
 * 元数据登记文件名与本地路径 / 链接；也可选附件本体（PNG / JPEG / WEBP / GIF / PDF，
 * 单个不超过 2 MB）。附件在表单里本地校验类型与大小并读为 DataURL，随保存一起写入账套；
 * 详情里图片直接预览，PDF 显示文件卡，支持重新拉取文件接口生成 blob URL 下载与确认清除。
 * 状态由发布 / 作废动作推进，草稿可改可删，发布写生效日期，作废保留历史。
 * 图文档可选关联物料与 BOM：物料沿用图文档的 material_id，BOM 下拉按已选物料过滤，选择 BOM
 * 时会带出它的成品物料。附件每次新建 / 替换或文档版本变化都由宿主追加一条文件版本快照，
 * 详情打开「版本历史」抽屉可按版本下载历史文件，草稿还能把任意历史版本恢复为当前附件。
 * 类型与状态字典优先取 /plm/meta，字典请求失败时退回内置字典，页面仍可用。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useFocusDetail } from '../../focus.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input,
  PageHeader, Pagination, RowActions, SearchInput, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime } from '../../format.js'
import { downloadCsv, materialOptionsOf, todayText } from '../supply/kit.jsx'

const FALLBACK_DOC_TYPES = [
  { id: 'drawing', label: '图纸' },
  { id: 'specification', label: '规范' },
  { id: '3d', label: '3D 模型' },
  { id: 'other', label: '其他' },
]

const FALLBACK_STATUSES = [
  { id: 'draft', label: '草稿' },
  { id: 'released', label: '已发布' },
  { id: 'obsolete', label: '已作废' },
]

const FALLBACK_ATTACHMENT = {
  max_bytes: 2 * 1024 * 1024,
  types: [
    { mime: 'image/png', ext: 'png' },
    { mime: 'image/jpeg', ext: 'jpg' },
    { mime: 'image/webp', ext: 'webp' },
    { mime: 'image/gif', ext: 'gif' },
    { mime: 'application/pdf', ext: 'pdf' },
  ],
}

const STATUS_TONES = {
  draft: 'neutral',
  released: 'success',
  obsolete: 'danger',
}

const TYPE_TONES = {
  drawing: 'sky',
  specification: 'neutral',
  '3d': 'violet',
  other: 'neutral',
}

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const ATTACHMENT_MIME_BY_EXTENSION = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
}
const ATTACHMENT_MIME_LABELS = {
  'image/png': 'PNG 图片',
  'image/jpeg': 'JPEG 图片',
  'image/webp': 'WEBP 图片',
  'image/gif': 'GIF 图片',
  'application/pdf': 'PDF 文档',
}

/** 选择文件时优先用浏览器 MIME，缺失时按扩展名推断，与宿主白名单保持一致。 */
function attachmentMimeOfFile(file) {
  if (!file) return ''
  const declared = String(file.type || '').toLowerCase()
  if (ATTACHMENT_MIME_LABELS[declared]) return declared
  const name = String(file.name || '')
  const index = name.lastIndexOf('.')
  const extension = index >= 0 ? name.slice(index + 1).toLowerCase() : ''
  return ATTACHMENT_MIME_BY_EXTENSION[extension] || ''
}

function attachmentTypeLabel(mime) {
  return ATTACHMENT_MIME_LABELS[mime] || mime || '附件'
}

function attachmentSizeText(bytes) {
  const size = Number(bytes) || 0
  if (size >= 1024 * 1024) return (size / 1024 / 1024).toFixed(2) + ' MB'
  if (size >= 1024) return (size / 1024).toFixed(1) + ' KB'
  return size + ' B'
}

function maxAttachmentText(meta) {
  const bytes = Number(meta && meta.max_bytes) || FALLBACK_ATTACHMENT.max_bytes
  return attachmentSizeText(bytes)
}

function attachmentAccept(meta) {
  const types = meta && Array.isArray(meta.types) && meta.types.length ? meta.types : FALLBACK_ATTACHMENT.types
  const extensions = types.map((item) => '.' + item.ext)
  return extensions.concat(types.map((item) => item.mime)).join(',')
}

function metaListOf(meta, key, fallback) {
  const list = meta && Array.isArray(meta[key]) ? meta[key].filter((item) => item && item.id) : []
  return list.length ? list : fallback
}

function labelOf(list, id) {
  const found = (Array.isArray(list) ? list : []).find((item) => item.id === id)
  return found ? found.label : id || '—'
}

function statusBadge(status, statuses) {
  return <Badge tone={STATUS_TONES[status] || 'neutral'}>{labelOf(statuses, status)}</Badge>
}

function typeBadge(docType, docTypes) {
  return <Badge tone={TYPE_TONES[docType] || 'neutral'}>{labelOf(docTypes, docType)}</Badge>
}

function stopClick(event) {
  event.stopPropagation()
}

/** 被未取消 / 未驳回的工程变更引用时不能删除；宿主列表 / 详情回 referenced、change_ref_count 与首个变更单号。 */
function docReferenced(row) {
  if (!row) return false
  return row.referenced === true || Number(row.change_ref_count) > 0
}

function docChangeRefText(row) {
  if (!row) return ''
  if (row.change_ref_number) return ' ' + row.change_ref_number
  const count = Number(row.change_ref_count) || 0
  return count > 1 ? '（' + count + ' 条）' : ''
}

export default function PlmDocumentsPage() {
  const { toast, confirm } = useErp()
  // 图文档属于 PLM 主数据，宿主发布 / 作废 / 删除都不校验会计期间，这里只按写权限与状态控制操作可见性
  const { allow, canWrite } = useActionGate({})
  const fileInputRef = useRef(null)

  const [tab, setTab] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [docType, setDocType] = useState('')
  const [materialId, setMaterialId] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const metaQuery = useQuery('/plm/meta')
  const docTypes = metaListOf(metaQuery.data, 'docTypes', FALLBACK_DOC_TYPES)
  const statuses = metaListOf(metaQuery.data, 'statuses', FALLBACK_STATUSES)
  const attachmentMeta = (metaQuery.data && metaQuery.data.attachment) || FALLBACK_ATTACHMENT
  const maxAttachment = maxAttachmentText(attachmentMeta)
  const acceptAttachment = attachmentAccept(attachmentMeta)

  const materialQuery = useQuery('/basedata/materials', { pageSize: 1000 })
  const materials = (materialQuery.data && Array.isArray(materialQuery.data.rows)) ? materialQuery.data.rows : []
  const materialOptions = useMemo(() => materialOptionsOf(materials), [materials])

  const listQuery = useQuery('/plm/documents', {
    status: tab, docType, materialId, q: search, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('plm-documents', setDetailId)
  const [actionId, setActionId] = useState(0)
  const [fileData, setFileData] = useState(null)
  const [fileLoading, setFileLoading] = useState(false)
  const [fileError, setFileError] = useState('')
  const [fileBusy, setFileBusy] = useState(false)
  const [fileTick, setFileTick] = useState(0)

  // 关联 BOM 选项：表单打开时一次取全量，按已选物料过滤；未选物料时允许挂总图 / 通用 BOM
  const bomsQuery = useQuery('/production/boms', { pageSize: 500 }, { enabled: formOpen })
  const allBoms = (bomsQuery.data && Array.isArray(bomsQuery.data.rows)) ? bomsQuery.data.rows : []
  const bomOptions = useMemo(() => {
    const selectedMaterial = form && form.material_id ? String(form.material_id) : ''
    const list = selectedMaterial
      ? allBoms.filter((row) => String(row.material_id) === selectedMaterial)
      : allBoms
    return list.map((row) => ({
      value: String(row.id),
      label: row.code + ' · ' + (row.name || '') + ' · v' + (row.version || 'A') +
        (row.status && row.status !== 'active' ? '（停用）' : ''),
    }))
  }, [allBoms, form && form.material_id])

  const detailQuery = useQuery('/plm/documents/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const hasImageAttachment = Boolean(detailRow && detailRow.has_file && IMAGE_TYPES.includes(detailRow.file_type))

  // 版本历史抽屉：只读列表 + 历史文件下载，草稿可把任意历史版本恢复为当前附件
  const [versionDoc, setVersionDoc] = useState(null)
  const [versionBusyId, setVersionBusyId] = useState(0)
  const versionQuery = useQuery('/plm/documents/' + (versionDoc ? versionDoc.id : 0) + '/versions', {},
    { enabled: Boolean(versionDoc) })
  const versionRows = (versionQuery.data && Array.isArray(versionQuery.data.rows)) ? versionQuery.data.rows : []
  const versionMeta = (versionQuery.data && versionQuery.data.document) ? versionQuery.data.document : null
  const versionStatus = versionMeta ? versionMeta.status : (versionDoc ? versionDoc.status : '')

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  // 图片附件在详情打开时读取一次 data URL；PDF 只显示文件卡，下载时再拉取文件接口
  useEffect(() => {
    let cancelled = false
    setFileData(null)
    setFileError('')
    if (!detailId || !hasImageAttachment) {
      setFileLoading(false)
      return undefined
    }
    setFileLoading(true)
    api.get('/plm/documents/' + detailId + '/file')
      .then((data) => {
        if (cancelled) return
        setFileData(data)
        setFileLoading(false)
      })
      .catch((error) => {
        if (cancelled) return
        setFileError(error.message || '读取附件失败')
        setFileLoading(false)
      })
    return () => { cancelled = true }
  }, [detailId, hasImageAttachment, detailRow ? detailRow.updated_at : '', fileTick])

  const openCreate = () => {
    setForm({
      id: 0, code: '', name: '', material_id: '', bom_id: '', doc_type: 'drawing', version: 'A',
      file_name: '', file_path: '', owner: '', effective_date: '', remark: '', changeNote: '',
      attachment: null, existingFile: null,
    })
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    if (!row) return
    setForm({
      id: row.id,
      code: row.code || '',
      name: row.name || '',
      material_id: row.material_id === null || row.material_id === undefined ? '' : String(row.material_id),
      bom_id: row.bom_id === null || row.bom_id === undefined ? '' : String(row.bom_id),
      doc_type: row.doc_type || 'drawing',
      version: row.version || 'A',
      file_name: row.file_name || '',
      file_path: row.file_path || '',
      owner: row.owner || '',
      effective_date: row.effective_date || '',
      remark: row.remark || '',
      changeNote: '',
      attachment: null,
      existingFile: row.has_file
        ? { file_name: row.file_name || '', file_type: row.file_type || '', file_size: Number(row.file_size) || 0 }
        : null,
    })
    setFormError('')
    setFormOpen(true)
  }

  // 切换物料时清掉属于其他成品 BOM 的选择，避免图文档同时挂错成品与 BOM
  const changeMaterial = (value) => {
    setForm((previous) => {
      if (!previous) return previous
      let bomId = previous.bom_id
      if (bomId) {
        const current = allBoms.find((row) => String(row.id) === String(bomId))
        if (current && value && String(current.material_id) !== String(value)) bomId = ''
      }
      return { ...previous, material_id: value, bom_id: bomId }
    })
  }

  // 选择 BOM 且尚未关联物料时按 BOM 的成品物料带出，减少重复选择
  const changeBom = (value) => {
    setForm((previous) => {
      if (!previous) return previous
      const next = { ...previous, bom_id: value }
      const picked = allBoms.find((row) => String(row.id) === String(value))
      if (picked && picked.material_id && !previous.material_id) next.material_id = String(picked.material_id)
      return next
    })
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const chooseAttachment = () => {
    if (fileInputRef.current) fileInputRef.current.click()
  }

  const pickAttachment = (event) => {
    const file = event.target.files && event.target.files[0]
    // 允许再次选择同一个文件，选择后清空原生输入值
    event.target.value = ''
    if (!file) return
    const mime = attachmentMimeOfFile(file)
    if (!mime) {
      setFormError('仅支持 PNG / JPEG / WEBP / GIF 图片或 PDF 文件。')
      return
    }
    if (Number(file.size) > Number(attachmentMeta.max_bytes || FALLBACK_ATTACHMENT.max_bytes)) {
      setFormError('附件超过 ' + maxAttachment + ' 上限（当前 ' + attachmentSizeText(file.size) + '）。')
      return
    }
    if (typeof FileReader === 'undefined') {
      setFormError('当前环境不支持读取本地文件，请改用文件名与路径登记。')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result === undefined || reader.result === null ? '' : reader.result)
      const comma = dataUrl.indexOf(',')
      const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : ''
      if (!base64) {
        setFormError('读取附件失败，请重新选择文件。')
        return
      }
      setFormError('')
      setForm((previous) => (previous ? {
        ...previous,
        file_name: file.name,
        attachment: { file_name: file.name, file_type: mime, file_size: Number(file.size), file_data: base64 },
      } : previous))
    }
    reader.onerror = () => setFormError('读取附件失败，请重新选择文件。')
    reader.readAsDataURL(file)
  }

  const removePickedAttachment = () => {
    setForm((previous) => (previous ? { ...previous, attachment: null } : previous))
  }

  const save = async () => {
    if (!form) return
    if (!String(form.name || '').trim()) { setFormError('请填写图文档名称。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        name: String(form.name).trim(),
        doc_type: form.doc_type || 'drawing',
        version: form.version || 'A',
        // 空串按 null 提交，编辑时可解除物料 / BOM 关联
        material_id: form.material_id ? Number(form.material_id) : null,
        bom_id: form.bom_id ? Number(form.bom_id) : null,
        file_path: form.file_path || undefined,
        owner: form.owner || undefined,
        effective_date: form.effective_date || undefined,
        remark: form.remark || undefined,
        change_note: form.changeNote ? String(form.changeNote).trim() : undefined,
      }
      if (form.attachment) {
        payload.file_name = form.attachment.file_name
        payload.file_type = form.attachment.file_type
        payload.file_size = form.attachment.file_size
        payload.file_data = form.attachment.file_data
      } else {
        payload.file_name = form.file_name || undefined
      }
      if (form.code) payload.code = String(form.code).trim()
      const data = form.id
        ? await api.put('/plm/documents/' + form.id, payload)
        : await api.post('/plm/documents', payload)
      const saved = data && data.row ? data.row : null
      toast((form.id ? '图文档已保存' : '图文档已登记') + (saved ? '：' + saved.code : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
      setFileTick((value) => value + 1)
      if (detailId) detailQuery.reload()
      if (versionDoc) versionQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const downloadAttachment = async () => {
    if (!detailRow || !detailRow.has_file) return
    setFileBusy(true)
    try {
      const data = await api.get('/plm/documents/' + detailRow.id + '/file')
      const response = await fetch(data.data_url)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = data.file_name || detailRow.file_name || '附件'
      link.rel = 'noopener'
      document.documentElement.appendChild(link)
      link.click()
      document.documentElement.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(url), 800)
    } catch (error) {
      toast(error.message || '下载附件失败', 'danger')
    } finally {
      setFileBusy(false)
    }
  }

  const clearAttachment = async () => {
    if (!detailRow) return
    const ok = await confirm({
      title: '清除附件',
      description: '将删除「' + (detailRow.code || '') + '」的附件本体（' + attachmentSizeText(detailRow.file_size) +
        '），文件名与路径 / 链接保留。清除后不可恢复，是否继续？',
      confirmText: '清除附件',
      danger: true,
    })
    if (!ok) return
    setFileBusy(true)
    try {
      await api.del('/plm/documents/' + detailRow.id + '/file')
      toast('附件已清除', 'success')
      setFileTick((value) => value + 1)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '清除附件失败', 'danger')
    } finally {
      setFileBusy(false)
    }
  }

  const openVersionHistory = (row) => {
    if (!row) return
    setVersionBusyId(0)
    setVersionDoc(row)
  }

  const closeVersionHistory = () => {
    setVersionDoc(null)
    setVersionBusyId(0)
  }

  const downloadVersionFile = async (row) => {
    if (!versionDoc || !row) return
    setVersionBusyId(Number(row.id))
    try {
      const data = await api.get('/plm/documents/' + versionDoc.id + '/versions/' + row.id + '/file')
      const response = await fetch(data.data_url)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = data.file_name || '文档-版本' + row.file_version
      link.rel = 'noopener'
      document.documentElement.appendChild(link)
      link.click()
      document.documentElement.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(url), 800)
    } catch (error) {
      toast(error.message || '下载历史版本失败', 'danger')
    } finally {
      setVersionBusyId(0)
    }
  }

  const restoreVersion = async (row) => {
    if (!versionDoc || !row) return
    const ok = await confirm({
      title: '恢复历史版本',
      description: '将把图文档「' + (versionDoc.code || '') + '」的附件、文档版本与文件名恢复到 v' + row.file_version +
        '（文档版本 ' + (row.version || 'A') + '，' + dateTime(row.created_at) + '），并在版本历史追加一条恢复快照。' +
        '历史版本全部保留，是否继续？',
      confirmText: '恢复该版本',
    })
    if (!ok) return
    setVersionBusyId(Number(row.id))
    try {
      const data = await api.post('/plm/documents/' + versionDoc.id + '/versions/' + row.id + '/restore')
      const saved = data && data.row ? data.row : null
      toast('已恢复文件版本 v' + (data && data.restore ? data.restore.file_version : row.file_version) +
        (saved ? '，文档版本 ' + saved.version : ''), 'success')
      setVersionDoc((previous) => (previous && saved ? { ...previous, ...saved } : previous))
      versionQuery.reload()
      detailQuery.reload()
      listQuery.reload()
      setFileTick((value) => value + 1)
    } catch (error) {
      toast(error.message || '恢复历史版本失败', 'danger')
    } finally {
      setVersionBusyId(0)
    }
  }

  const versionActions = (row) => {
    const items = [{
      key: 'download',
      label: '下载历史文件',
      shortLabel: '下载',
      disabled: versionBusyId === Number(row.id),
      onClick: () => downloadVersionFile(row),
    }]
    // 只有草稿且具备写权限时可把历史版本恢复为当前附件；已发布 / 已作废仅保留下载
    if (allow({ statuses: ['draft'] }, { status: versionStatus })) {
      items.push({
        key: 'restore',
        label: '恢复该历史版本',
        shortLabel: '恢复',
        disabled: versionBusyId === Number(row.id),
        onClick: () => restoreVersion(row),
      })
    }
    return items
  }

  const versionColumns = [
    {
      key: 'file_version',
      title: '版本',
      width: 94,
      render: (row) => (
        <span className="erp-row" style={{ gap: 6, flexWrap: 'nowrap' }}>
          <Badge tone={row.is_current ? 'accent' : 'neutral'}>v{row.file_version}</Badge>
          {row.is_current ? <span className="erp-small erp-muted">当前</span> : null}
        </span>
      ),
    },
    { key: 'version', title: '文档版本', width: 84, render: (row) => <Badge tone="neutral">{row.version || 'A'}</Badge> },
    {
      key: 'file_name', title: '文件名', width: 170,
      render: (row) => (row.file_name ? <span title={row.file_name}>{row.file_name}</span> : <span className="erp-dim">—</span>),
    },
    { key: 'file_type', title: '类型', width: 96, render: (row) => attachmentTypeLabel(row.file_type) },
    { key: 'file_size', title: '大小', width: 86, align: 'right', render: (row) => attachmentSizeText(row.file_size) },
    {
      key: 'change_note', title: '变更说明', width: 176,
      render: (row) => (row.change_note ? row.change_note : <span className="erp-dim">—</span>),
    },
    { key: 'created_by', title: '操作人', width: 84, render: (row) => row.created_by || '—' },
    {
      key: 'created_at', title: '时间', width: 142,
      render: (row) => <span className="erp-small erp-muted">{dateTime(row.created_at)}</span>,
    },
    {
      key: 'actions', title: '操作', width: 118, sticky: 'right',
      render: (row) => (<div onClick={stopClick}><RowActions items={versionActions(row)} /></div>),
    },
  ]

  const runRelease = async (row) => {
    const effectiveDate = row.effective_date || todayText()
    const ok = await confirm({
      title: '发布图文档',
      description: '发布后图文档状态变为「已发布」，生效日期写 ' + effectiveDate +
        '；已发布文档不能再修改版本或附件，只能作废。',
      confirmText: '发布',
    })
    if (!ok) return
    setActionId(row.id)
    try {
      const data = await api.post('/plm/documents/' + row.id + '/release', { effective_date: effectiveDate })
      toast('图文档已发布' + (data && data.row ? '：' + data.row.code + '（' + data.row.effective_date + '）' : ''), 'success')
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      toast(error.message || '发布失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const runObsolete = async (row) => {
    const ok = await confirm({
      title: '作废图文档',
      description: '作废后状态变为「已作废」，保留编号、版本、附件与文件路径供追溯，不能恢复与修改。',
      confirmText: '作废',
      danger: true,
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.post('/plm/documents/' + row.id + '/obsolete')
      toast('图文档已作废', 'success')
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      toast(error.message || '作废失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const removeDocument = async (row) => {
    const ok = await confirm({
      title: '删除图文档',
      description: '确定删除草稿「' + (row.code || '') + ' · ' + (row.name || '') + '」吗？附件会一并删除，被有效工程变更引用的图文档不能删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    setActionId(row.id)
    try {
      await api.del('/plm/documents/' + row.id)
      toast('图文档已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    } finally {
      setActionId(0)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的图文档', 'warning'); return }
    downloadCsv('图文档-' + todayText() + '.csv',
      ['文档编码', '文档名称', '物料编码', '物料名称', '类型', '版本', '状态', '负责人', '生效日期', '文件名', '文件路径', '附件', '备注'],
      rows.map((row) => [
        row.code, row.name, row.material_code || '', row.material_name || '',
        labelOf(docTypes, row.doc_type), row.version, labelOf(statuses, row.status),
        row.owner || '', row.effective_date || '', row.file_name || '', row.file_path || '',
        row.has_file ? attachmentTypeLabel(row.file_type) + ' ' + attachmentSizeText(row.file_size) : '无', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 份图文档', 'success')
  }

  const rowActions = (row) => {
    const busyRow = actionId === row.id
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    if (allow({ statuses: ['draft'] }, row)) {
      items.push({ key: 'edit', label: '编辑', disabled: busyRow, onClick: () => openEdit(row) })
      items.push({ key: 'release', label: '发布', disabled: busyRow, onClick: () => runRelease(row) })
      // 被有效工程变更引用的草稿不能删除，直接不显示删除按钮
      if (allow({ statuses: ['draft'], when: (doc) => !docReferenced(doc) }, row)) {
        items.push({ key: 'delete', label: '删除', danger: true, disabled: busyRow, onClick: () => removeDocument(row) })
      }
    } else if (allow({ statuses: ['released'] }, row)) {
      items.push({ key: 'obsolete', label: '作废', danger: true, disabled: busyRow, onClick: () => runObsolete(row) })
    }
    return items
  }

  const columns = [
    { key: 'code', title: '文档编码', width: 140, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '文档名称', width: 180, render: (row) => row.name },
    {
      key: 'material', title: '关联物料', width: 176,
      render: (row) => (row.material_code
        ? <span title={row.material_name || ''}><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <span className="erp-dim">未关联物料</span>),
    },
    { key: 'doc_type', title: '类型', width: 88, render: (row) => typeBadge(row.doc_type, docTypes) },
    { key: 'version', title: '版本', width: 60, render: (row) => <Badge tone="neutral">{row.version || 'A'}</Badge> },
    { key: 'status', title: '状态', width: 84, render: (row) => statusBadge(row.status, statuses) },
    {
      key: 'actions', title: '操作', width: 136, sticky: 'right',
      render: (row) => (
        <div onClick={stopClick}><RowActions items={rowActions(row)} /></div>
      ),
    },
  ]

  const tabItems = [{ key: '', label: '全部', count: summary.total }].concat(
    statuses.map((item) => ({ key: item.id, label: item.label, count: summary[item.id] })),
  )

  return (
    <div>
      <PageHeader
        title="图文档"
        subtitle={(canWrite ? '图纸、规范与 3D 模型档案' : '只读查看图纸、规范与 3D 模型档案') +
          ' · 登记文件名与路径，或上传 ' + maxAttachment + ' 以内的图片 / PDF 附件'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新建图文档</Button> : null}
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
              placeholder="搜索文档编码、名称、文件名或物料" />
            <Select value={docType} onChange={(event) => changeFilter(setDocType)(event.target.value)}
              options={docTypes.map((item) => ({ value: item.id, label: item.label }))} placeholder="全部类型" size="sm" />
            <Select value={materialId} onChange={(event) => changeFilter(setMaterialId)(event.target.value)}
              options={materialOptions} placeholder="全部物料" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 份</span>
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
          emptyTitle={tab || docType || materialId || search ? '没有匹配的图文档' : '还没有图文档'}
          emptyDescription="登记图纸、规范或 3D 模型的元数据，可上传图片 / PDF 附件，发布后生效并纳入工程变更。"
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建图文档</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑图文档' : '新建图文档'}
        subtitle={'登记文件名与路径 / 链接，或上传 ' + maxAttachment + ' 以内的图片 / PDF 附件；编码留空时由宿主按 WB-YYYYMM-序号 生成。'}
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '登记图文档'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="文档编码" hint="留空自动生成；手工编码只含字母、数字、点、下划线与短横线">
                <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="留空自动生成" />
              </Field>
              <Field label="文档名称" required><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如：智能控制柜装配图" /></Field>
              <Field label="类型" required>
                <Select value={form.doc_type} onChange={(event) => setForm({ ...form, doc_type: event.target.value })}
                  options={docTypes.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="关联物料" hint="总图 / 通用规范可以留空">
                <Select value={form.material_id} onChange={(event) => changeMaterial(event.target.value)}
                  options={materialOptions} placeholder="不关联物料" />
              </Field>
              <Field label="关联 BOM" hint="按已选物料过滤；选择 BOM 会带出其成品物料，可留空">
                <Select value={form.bom_id} onChange={(event) => changeBom(event.target.value)}
                  options={bomOptions} placeholder="不关联 BOM" searchable={true} searchPlaceholder="搜索 BOM 编码或名称" />
              </Field>
              <Field label="版本" hint="字母、数字、点、下划线与短横线，最多 16 位"><Input value={form.version} onChange={(event) => setForm({ ...form, version: event.target.value })} placeholder="A" /></Field>
              <Field label="负责人"><Input value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} placeholder="缺省为当前操作员" /></Field>
              <Field label="文件名" hint="选择附件后自动使用附件文件名"><Input value={form.file_name} onChange={(event) => setForm({ ...form, file_name: event.target.value })} placeholder="FG-CTRL-101-装配图.pdf" /></Field>
              <Field label="文件路径 / 链接" span={2} hint="本地相对路径或 http(s) 链接；宿主不校验文件是否存在">
                <Input value={form.file_path} onChange={(event) => setForm({ ...form, file_path: event.target.value })} placeholder="drawings/FG-CTRL-101-装配图.pdf" />
              </Field>
              <Field label="附件" span={3} hint={'支持 PNG / JPEG / WEBP / GIF 图片与 PDF，单个不超过 ' + maxAttachment + '；选择后保存时随图文档写入账套。'}>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="erp-file-input"
                  accept={acceptAttachment}
                  aria-label="选择图文档附件"
                  onChange={pickAttachment}
                />
                <div className="erp-row" style={{ gap: 8 }}>
                  <Button size="sm" icon="upload" onClick={chooseAttachment} disabled={busy}>选择附件</Button>
                  {form.attachment ? (
                    <>
                      <span className="erp-small"><span className="erp-strong">{form.attachment.file_name}</span> · {attachmentTypeLabel(form.attachment.file_type)} · {attachmentSizeText(form.attachment.file_size)}</span>
                      <Button size="xs" variant="ghost" icon="x" onClick={removePickedAttachment} disabled={busy}>移除</Button>
                    </>
                  ) : form.existingFile ? (
                    <span className="erp-small erp-muted">现有附件：{attachmentTypeLabel(form.existingFile.file_type)} · {attachmentSizeText(form.existingFile.file_size)}（选择新文件可替换，清除请到详情）</span>
                  ) : (
                    <span className="erp-small erp-muted">未选择附件，可只登记文件名与路径 / 链接</span>
                  )}
                </div>
              </Field>
              <Field label="附件变更说明" span={3} hint="随本次上传 / 替换附件或版本变化写入文件版本快照；留空按动作自动生成（如「替换附件」「版本变更 A→B」）">
                <Input value={form.changeNote} onChange={(event) => setForm({ ...form, changeNote: event.target.value })} placeholder="如：按工程变更单 ECN-202612-0001 更新装配图" />
              </Field>
              <Field label="生效日期"><Input type="date" value={form.effective_date} onChange={(event) => setForm({ ...form, effective_date: event.target.value })} /></Field>
              <Field label="备注" span={2}><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="版本说明、适用机型或审批依据" /></Field>
            </FormGrid>
            <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
              <Icon name="info" size={14} />
              <span>附件随账套保存在本机，不复制到外部目录；草稿可修改、替换附件与删除，发布后只能作废。上传前会按 MIME、扩展名与文件头三方校验，非白名单内容不会入库。替换附件或修改文档版本会写入文件版本快照，详情「版本历史」里可下载或恢复（仅草稿）。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.code : '图文档详情'}
        subtitle={detailRow ? (detailRow.name || '') + ' · ' + labelOf(docTypes, detailRow.doc_type) + ' · 版本 ' + (detailRow.version || 'A') : '正在读取图文档'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="history" onClick={() => openVersionHistory(detailRow)}>版本历史</Button>
            {allow({ statuses: ['draft'] }, detailRow) ? (
              <>
                {allow({ statuses: ['draft'], when: (doc) => !docReferenced(doc) }, detailRow) ? (
                  <Button icon="trash" variant="danger" onClick={() => removeDocument(detailRow)} disabled={actionId === detailRow.id}>删除</Button>
                ) : null}
                <Button icon="upload" onClick={() => runRelease(detailRow)} disabled={actionId === detailRow.id}>发布</Button>
                <Button icon="edit" variant="primary" onClick={() => openEdit(detailRow)} disabled={actionId === detailRow.id}>编辑</Button>
              </>
            ) : null}
            {allow({ statuses: ['released'] }, detailRow) ? (
              <Button icon="archive" variant="danger" onClick={() => runObsolete(detailRow)} disabled={actionId === detailRow.id}>作废</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取图文档…</div>
        ) : detailRow ? (
          <>
            {detailRow.status === 'draft' && docReferenced(detailRow) ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="info" size={14} />
                <span>该图文档已被工程变更{docChangeRefText(detailRow)}引用，不提供删除；如需移除，请先修改或作废对应工程变更。</span>
              </div>
            ) : null}
            <DescriptionList items={[
              { label: '文档编码', value: detailRow.code },
              { label: '文档名称', value: detailRow.name },
              { label: '类型', value: typeBadge(detailRow.doc_type, docTypes) },
              { label: '状态', value: statusBadge(detailRow.status, statuses) },
              { label: '版本', value: detailRow.version || 'A' },
              { label: '关联物料', value: detailRow.material_code ? detailRow.material_code + ' · ' + (detailRow.material_name || '') : '未关联物料' },
              {
                label: '关联 BOM',
                value: detailRow.bom_code
                  ? detailRow.bom_code + ' · ' + (detailRow.bom_name || '') + (detailRow.bom_version ? '（v' + detailRow.bom_version + '）' : '')
                  : '未关联 BOM',
              },
              { label: '负责人', value: detailRow.owner || '—' },
              { label: '生效日期', value: detailRow.effective_date ? date(detailRow.effective_date) : '未生效' },
              { label: '文件名', value: detailRow.file_name || '—' },
              { label: '文件路径 / 链接', value: detailRow.file_path ? <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, wordBreak: 'break-all' }}>{detailRow.file_path}</span> : '—' },
              { label: '附件', value: detailRow.has_file ? attachmentTypeLabel(detailRow.file_type) + ' · ' + attachmentSizeText(detailRow.file_size) : '未上传附件' },
              { label: '备注', value: detailRow.remark || '—' },
              { label: '创建时间', value: dateTime(detailRow.created_at) },
              { label: '更新时间', value: dateTime(detailRow.updated_at) },
            ]} />
            <div className="erp-card" style={{ marginTop: 12 }}>
              <div className="erp-card-head" style={{ marginBottom: detailRow.has_file ? 10 : 0 }}>
                <span className="erp-card-title"><Icon name="paperclip" size={14} />附件</span>
                {detailRow.has_file ? (
                  <span className="erp-row" style={{ gap: 6 }}>
                    <Button size="xs" icon="download" onClick={downloadAttachment} busy={fileBusy}>下载</Button>
                    {allow({ statuses: ['draft'] }, detailRow) ? (
                      <Button size="xs" icon="trash" variant="ghost" onClick={clearAttachment} disabled={fileBusy}>清除附件</Button>
                    ) : null}
                  </span>
                ) : null}
              </div>
              {detailRow.has_file ? (
                hasImageAttachment ? (
                  fileLoading ? (
                    <div className="erp-loading" style={{ padding: '24px 0' }}><span className="erp-spinner" />正在读取附件…</div>
                  ) : fileError ? (
                    <ErrorBlock error={fileError} onRetry={() => setFileTick((value) => value + 1)} />
                  ) : fileData ? (
                    <img
                      src={fileData.data_url}
                      alt={fileData.file_name || '图文档附件预览'}
                      style={{ display: 'block', maxWidth: '100%', maxHeight: 420, borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface-muted)' }}
                    />
                  ) : null
                ) : (
                  <div className="erp-list-row">
                    <div className="erp-list-main" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Icon name="file-text" size={22} />
                      <div style={{ minWidth: 0 }}>
                        <b>{detailRow.file_name || 'PDF 附件'}</b>
                        <span>{attachmentTypeLabel(detailRow.file_type)} · {attachmentSizeText(detailRow.file_size)} · 下载后查看全文</span>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="erp-small erp-muted" style={{ padding: '10px 0' }}>未上传附件；文件名与路径 / 链接仍按原方式登记。</div>
              )}
            </div>
            <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
              <Icon name="info" size={14} />
              <span>附件随账套保存在本机，读取与下载走文件接口、不进入列表与详情响应；草稿可替换或清除附件，工程变更应用时宿主会把该图文档的版本更新为目标版本并置为已发布。</span>
            </div>
          </>
        ) : <ErrorBlock error="未返回图文档数据" />}
      </Drawer>

      <Drawer
        open={Boolean(versionDoc)}
        width="wide"
        title={versionDoc ? '文件版本历史 · ' + versionDoc.code : '文件版本历史'}
        subtitle="每次新建 / 替换附件或文档版本变化都会追加一条写时快照；同文件同版本重复保存按内容去重，历史版本可下载，草稿可恢复为当前附件。"
        onClose={closeVersionHistory}
        footer={(
          <>
            <Button variant="ghost" onClick={closeVersionHistory}>关闭</Button>
            <Button icon="refresh" onClick={() => versionQuery.reload()} disabled={versionQuery.loading}>刷新</Button>
          </>
        )}
      >
        {versionQuery.error ? <ErrorBlock error={versionQuery.error} onRetry={() => versionQuery.reload()} /> : (
          <>
            <div className="erp-small erp-muted" style={{ marginBottom: 10, lineHeight: 1.7 }}>
              {versionMeta
                ? '文档版本 ' + (versionMeta.version || 'A') + ' · ' +
                  (versionMeta.bom_code ? '关联 BOM ' + versionMeta.bom_code : '未关联 BOM') + ' · '
                : ''}
              共 {versionRows.length} 个版本。历史文件走版本文件接口读取，列表与详情响应不含附件 base64。
              {versionStatus === 'draft'
                ? (canWrite
                  ? '恢复会把当前附件、文档版本与文件名改写为所选快照，并新增一条「恢复历史版本」快照；历史版本全部保留。'
                  : '当前账号没有业务单据写权限，只能下载历史版本；恢复需由有权限的操作员在草稿状态执行。')
                : '已发布 / 已作废图文档只能下载历史版本，不能恢复。'}
            </div>
            <DataTable
              dense
              rows={versionRows}
              rowKey="id"
              columns={versionColumns}
              loading={versionQuery.loading}
              selectable={false}
              filterable={false}
              emptyTitle="还没有文件版本"
              emptyDescription="新建图文档并上传附件、或替换附件 / 修改文档版本后，宿主会写入第一条文件版本快照；无附件图文档不产出版本记录。"
            />
          </>
        )}
      </Drawer>
    </div>
  )
}
