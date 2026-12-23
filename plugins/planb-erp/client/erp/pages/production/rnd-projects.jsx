/**
 * 研发项目：项目主档、任务清单、阶段里程碑、交付物关联与销售订单全流程。
 *
 * 列表按状态 / 阶段 / 负责人 / 关键字过滤，顶部 KPI 展示进行中项目、逾期项目、本月里程碑
 * 与完成率；新建项目可选研发项目模板与已确认销售订单：模板带出阶段、任务与里程碑，
 * 订单作为来源写入「来源与流程」。详情抽屉按页签拆分为项目概览、来源与流程、任务清单、
 * 里程碑时间线与交付物关联：任务可就地改状态与进度、上下移动顺序并逐条保存，里程碑可
 * 新增、编辑、达成与删除，交付物关联在 BOM / 图文档 / 工程变更 / 物料之间维护 links_json。
 * 来源与流程页签展示「销售订单 → 研发项目 → BOM/图文档/变更 → 工单/出库/发票」链路节点
 * 与阶段进度，节点可跳转到对应单据页面。风险提示完全按宿主返回的规则展示（逾期任务、
 * 逾期里程碑、缺 BOM、缺图文档、缺工程变更、源订单已关闭 / 交期已过），页面不重复判定。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, EmptyState, ErrorBlock, Field, FormGrid,
  IconButton, Input, Kpi, LoadingBlock, PageHeader, Pagination, Progress, RowActions, SearchInput,
  Section, Select, Switch, Tabs, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { openDocumentDetail, useFocusDetail } from '../../focus.js'
import { date, dateTime, money, pct, today } from '../../format.js'
import { downloadCsv } from '../supply/kit.jsx'

const FALLBACK_META = {
  statuses: [
    { id: 'planning', label: '规划' }, { id: 'in_progress', label: '进行中' },
    { id: 'paused', label: '暂停' }, { id: 'completed', label: '完成' },
    { id: 'cancelled', label: '取消' },
  ],
  phases: [
    { id: 'concept', label: '概念' }, { id: 'design', label: '设计' },
    { id: 'prototype', label: '样机' }, { id: 'verification', label: '验证' },
    { id: 'release', label: '量产导入' },
  ],
  taskStatuses: [
    { id: 'todo', label: '待开始' }, { id: 'doing', label: '进行中' },
    { id: 'done', label: '已完成' }, { id: 'blocked', label: '受阻' },
  ],
  milestoneStatuses: [{ id: 'pending', label: '待达成' }, { id: 'achieved', label: '已达成' }],
  linkTypes: [
    { id: 'material', label: '物料' }, { id: 'bom', label: 'BOM' },
    { id: 'document', label: '图文档' }, { id: 'change', label: '工程变更' },
  ],
  sourceOrderStatuses: [
    { id: 'draft', label: '草稿' }, { id: 'confirmed', label: '已确认' }, { id: 'closed', label: '已关闭' },
  ],
  flowStages: [
    { id: 'sales_order', label: '销售订单' }, { id: 'rnd_project', label: '研发项目' },
    { id: 'design', label: 'BOM / 图文档 / 变更' }, { id: 'work_order', label: '生产工单' },
    { id: 'sales_outbound', label: '销售出库' }, { id: 'sales_invoice', label: '销售发票' },
  ],
  owners: [],
}

const PROJECT_STATUS_TONES = {
  planning: 'neutral', in_progress: 'amber', paused: 'violet', completed: 'success', cancelled: 'neutral',
}
/** 任务 / 里程碑 / 交付物关联属于项目结构：只在未取消、未完成时允许结构变更。 */
const STRUCTURE_EDITABLE_STATUSES = ['planning', 'in_progress', 'paused']
const TASK_STATUS_TONES = { todo: 'neutral', doing: 'amber', done: 'success', blocked: 'danger' }
const LINK_TONES = { material: 'neutral', bom: 'accent', document: 'sky', change: 'violet' }
const SOURCE_STATUS_TONES = { draft: 'neutral', confirmed: 'accent', closed: 'neutral', missing: 'danger' }
const FLOW_STATE_TONES = { done: 'success', doing: 'amber', warning: 'danger', pending: 'neutral' }

const EMPTY_CANDIDATES = { scoped_by_product: false, boms: [], documents: [], changes: [] }

function metaListOf(meta, key, fallback) {
  const list = meta && Array.isArray(meta[key]) ? meta[key].filter((item) => item && item.id) : []
  return list.length ? list : fallback
}

function periodText(start, end) {
  if (!start && !end) return '—'
  return (start ? date(start) : '—') + ' ~ ' + (end ? date(end) : '—')
}

function emptyProjectForm(currentUser) {
  return {
    id: 0,
    name: '',
    owner: currentUser && currentUser.display_name ? currentUser.display_name : '',
    status: 'planning',
    phase: 'concept',
    start_date: today(),
    end_date: '',
    budget: '',
    description: '',
    product_material_id: '',
    product_label: '',
    template_id: '',
    template_label: '',
    sales_order_id: '',
    sales_order_label: '',
    allow_duplicate_order: false,
  }
}

function projectFormOf(row) {
  return {
    id: row.id,
    name: row.name || '',
    owner: row.owner || '',
    status: row.status || 'planning',
    phase: row.phase || 'concept',
    start_date: row.start_date || '',
    end_date: row.end_date || '',
    budget: row.budget === undefined || row.budget === null ? '' : String(row.budget),
    description: row.description || '',
    product_material_id: row.product_material_id ? String(row.product_material_id) : '',
    product_label: row.product_code ? row.product_code + ' ' + (row.product_name || '') : '',
    template_id: row.template_id ? String(row.template_id) : '',
    template_label: row.template_code ? row.template_code + ' ' + (row.template_name || '') : '',
    sales_order_id: row.sales_order_id ? String(row.sales_order_id) : '',
    sales_order_label: row.sales_order_number ? row.sales_order_number + ' · ' + (row.sales_order_customer || '') : '',
    allow_duplicate_order: false,
  }
}

function emptyTaskForm() {
  return { name: '', owner: '', start_date: '', end_date: '', status: 'todo', progress: '', deliverable: '', remark: '' }
}

function emptyMilestoneForm() {
  return { name: '', plan_date: '', gate_role: '', deliverable: '', remark: '' }
}

function stopClick(event) {
  event.stopPropagation()
}

/** initialDetailId / initialDetailTab 供外部深链与验收渲染直接打开某个项目的指定页签。 */
export default function RndProjectsPage({ initialDetailId = 0, initialDetailTab = 'overview' }) {
  const { toast, confirm, currentUser, navigate } = useErp()
  // 研发项目主数据不校验会计期间结账；操作可见性按写权限、项目状态与删除范围判断
  const { allow, canWrite } = useActionGate({})

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [phase, setPhase] = useState('')
  const [owner, setOwner] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const metaQuery = useQuery('/rnd-projects/meta')
  const meta = metaQuery.data || {}
  const statuses = metaListOf(meta, 'statuses', FALLBACK_META.statuses)
  const phases = metaListOf(meta, 'phases', FALLBACK_META.phases)
  const taskStatuses = metaListOf(meta, 'taskStatuses', FALLBACK_META.taskStatuses)
  const linkTypes = metaListOf(meta, 'linkTypes', FALLBACK_META.linkTypes)
  const owners = Array.isArray(meta.owners) ? meta.owners : []

  const listQuery = useQuery('/rnd-projects', { status, phase, owner, q: search, page, pageSize })
  const rows = listQuery.data && Array.isArray(listQuery.data.rows) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = listQuery.data && listQuery.data.summary ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [formBusy, setFormBusy] = useState(false)

  const [detailId, setDetailId] = useState(() => Math.max(0, Number(initialDetailId) || 0))
  useFocusDetail('rnd-projects', setDetailId)
  const [detailTab, setDetailTab] = useState(initialDetailTab || 'overview')
  // 首次挂载沿用外部指定的页签，之后切换项目恢复默认概览页签
  const initialTabRef = useRef(initialDetailTab || 'overview')
  const [statusBusy, setStatusBusy] = useState(false)

  const detailQuery = useQuery('/rnd-projects/' + detailId, {}, { enabled: detailId > 0 })
  const detail = detailQuery.data || null
  const detailRow = detail && detail.row ? detail.row : null
  const tasks = detail && Array.isArray(detail.tasks) ? detail.tasks : []
  const milestones = detail && Array.isArray(detail.milestones) ? detail.milestones : []
  const candidates = detail && detail.candidates ? detail.candidates : EMPTY_CANDIDATES
  const detailSummary = detail && detail.summary ? detail.summary : {}
  const risks = detail && Array.isArray(detail.risks) ? detail.risks : []
  const warnings = detail && Array.isArray(detail.warnings) ? detail.warnings : []
  const sourceOrder = detail && detail.source ? detail.source : (detailRow && detailRow.source ? detailRow.source : null)
  const detailFlow = detail && detail.flow ? detail.flow : (detailRow && detailRow.flow ? detailRow.flow : null)
  const flowStages = detailFlow && Array.isArray(detailFlow.stages) ? detailFlow.stages : []
  const detailTemplate = detail && detail.template ? detail.template : (detailRow && detailRow.template ? detailRow.template : null)
  // 结构变更（任务 / 里程碑 / 交付物关联）可见性：写权限 + 项目未取消未完成；取消与完成项目保留只读说明
  const structureEditable = Boolean(detailRow) && allow({ statuses: STRUCTURE_EDITABLE_STATUSES }, detailRow)
  const structureLocked = Boolean(detailRow) && !STRUCTURE_EDITABLE_STATUSES.includes(String(detailRow.status || ''))
  const structureLockedText = detailRow && detailRow.status === 'cancelled'
    ? '项目已取消：任务、里程碑与交付物关联只读，不能再新增、编辑、删除或达成。'
    : '项目已完成：任务、里程碑与交付物关联只读，不能调整结构；如需继续维护请先「重新打开」项目。'

  const [taskEdits, setTaskEdits] = useState({})
  const [taskSavingId, setTaskSavingId] = useState(0)
  const [taskForm, setTaskForm] = useState(null)
  const [taskError, setTaskError] = useState('')
  const [taskBusy, setTaskBusy] = useState(false)

  const [milestoneForm, setMilestoneForm] = useState(null)
  const [milestoneEdit, setMilestoneEdit] = useState(null)
  const [milestoneError, setMilestoneError] = useState('')
  const [milestoneBusy, setMilestoneBusy] = useState(false)

  const [linkType, setLinkType] = useState('bom')
  const [linkTarget, setLinkTarget] = useState('')
  const [linkBusy, setLinkBusy] = useState(false)

  const needMaterials = formOpen || (detailId > 0 && detailTab === 'links')
  const materialsQuery = useQuery('/basedata/materials', { status: 'active', pageSize: 1000 }, { enabled: needMaterials })
  const materials = materialsQuery.data && Array.isArray(materialsQuery.data.rows) ? materialsQuery.data.rows : []

  // 模板只在新建时可选；销售订单只列确认状态，编辑时按 id 回填当前绑定
  const needTemplates = formOpen && !(form && form.id)
  const templatesQuery = useQuery('/rnd-project-templates', { status: 'active', pageSize: 200 }, { enabled: needTemplates })
  const templates = templatesQuery.data && Array.isArray(templatesQuery.data.rows) ? templatesQuery.data.rows : []
  const ordersQuery = useQuery('/sales/orders', { status: 'confirmed', pageSize: 200 }, { enabled: formOpen })
  const orders = ordersQuery.data && Array.isArray(ordersQuery.data.rows) ? ordersQuery.data.rows : []

  useEffect(() => {
    setTaskEdits({})
    setTaskForm(null)
    setTaskError('')
    setMilestoneForm(null)
    setMilestoneEdit(null)
    setMilestoneError('')
    setDetailTab(initialTabRef.current)
    initialTabRef.current = 'overview'
    setLinkTarget('')
  }, [detailId])

  const reloadAll = () => {
    listQuery.reload()
    metaQuery.reload()
    if (detailId) detailQuery.reload()
  }

  const materialOptions = useMemo(() => {
    const options = materials.map((row) => ({ value: String(row.id), label: (row.code ? row.code + ' ' : '') + (row.name || '') }))
    if (form && form.product_material_id && !options.some((item) => item.value === String(form.product_material_id))) {
      options.unshift({ value: String(form.product_material_id), label: form.product_label || ('物料 #' + form.product_material_id) })
    }
    return options
  }, [materials, form])

  const materialMap = useMemo(() => {
    const map = new Map()
    for (const row of materials) map.set(String(row.id), row)
    return map
  }, [materials])

  const templateMap = useMemo(() => {
    const map = new Map()
    for (const row of templates) map.set(String(row.id), row)
    return map
  }, [templates])

  const templateOptions = useMemo(() => {
    const options = templates.map((row) => ({ value: String(row.id), label: row.code + ' ' + row.name }))
    if (form && form.template_id && !options.some((item) => item.value === String(form.template_id))) {
      options.unshift({ value: String(form.template_id), label: form.template_label || ('模板 #' + form.template_id) })
    }
    return options
  }, [templates, form])

  const orderOptions = useMemo(() => {
    const options = orders.map((row) => ({
      value: String(row.id),
      label: row.number + ' · ' + (row.customer_name || '客户') + ' · ' + money(row.total) +
        (row.delivery_date ? ' · 交期 ' + date(row.delivery_date) : ''),
    }))
    if (form && form.sales_order_id && !options.some((item) => item.value === String(form.sales_order_id))) {
      options.unshift({ value: String(form.sales_order_id), label: form.sales_order_label || ('销售订单 #' + form.sales_order_id) })
    }
    return options
  }, [orders, form])

  const openCreate = () => {
    setForm(emptyProjectForm(currentUser))
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    setForm(projectFormOf(row))
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (formBusy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const updateForm = (field, value) => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev))
  }

  const submitForm = async () => {
    if (!form) return
    if (!String(form.name || '').trim()) { setFormError('请填写项目名称。'); return }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      setFormError('计划完成日期不能早于计划开始日期。')
      return
    }
    const payload = {
      name: String(form.name).trim(),
      owner: form.owner || '',
      status: form.status,
      phase: form.phase,
      start_date: form.start_date || '',
      end_date: form.end_date || '',
      budget: Number(form.budget || 0),
      description: form.description || '',
      product_material_id: form.product_material_id ? Number(form.product_material_id) : '',
      sales_order_id: form.sales_order_id ? Number(form.sales_order_id) : '',
      allow_duplicate_order: Boolean(form.allow_duplicate_order),
    }
    // 模板只在创建时套用，编辑项目不重新生成任务与里程碑
    if (!form.id && form.template_id) payload.template_id = Number(form.template_id)
    setFormBusy(true)
    setFormError('')
    try {
      const saved = form.id
        ? await api.put('/rnd-projects/' + form.id, payload)
        : await api.post('/rnd-projects', payload)
      const savedRow = saved && saved.row ? saved.row : null
      const generated = !form.id && saved && saved.summary
        ? '，已按模板生成任务 ' + (saved.summary.task_total || 0) + ' 个、里程碑 ' + (saved.summary.milestone_total || 0) + ' 个'
        : ''
      toast((form.id ? '研发项目已保存' : '研发项目已创建') + (savedRow ? '：' + savedRow.number : '') + generated, 'success')
      setFormOpen(false)
      setForm(null)
      if (savedRow) setDetailId(savedRow.id)
      reloadAll()
    } catch (error) {
      setFormError(error.message || '保存研发项目失败')
    } finally {
      setFormBusy(false)
    }
  }

  const runDelete = async (row) => {
    const ok = await confirm({
      title: '删除研发项目',
      description: '删除后项目的任务、里程碑与交付物关联一并删除，不可恢复。已开始执行的项目建议先标记取消而不是删除。',
      confirmText: '删除项目',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/rnd-projects/' + row.id)
      toast('研发项目已删除：' + row.number, 'success')
      if (detailId === row.id) setDetailId(0)
      reloadAll()
    } catch (error) {
      toast(error.message || '删除研发项目失败', 'danger')
    }
  }

  const runStatus = async (nextStatus, labelText) => {
    if (!detailRow) return
    setStatusBusy(true)
    try {
      await api.put('/rnd-projects/' + detailRow.id, { status: nextStatus })
      toast('项目状态已更新为「' + labelText + '」', 'success')
      reloadAll()
    } catch (error) {
      toast(error.message || '更新项目状态失败', 'danger')
    } finally {
      setStatusBusy(false)
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的研发项目', 'warning'); return }
    downloadCsv('研发项目-' + date(today()) + '.csv',
      ['项目编号', '项目名称', '产品编码', '产品名称', '来源销售订单', '来源模板', '负责人', '状态', '阶段',
        '计划开始', '计划完成', '预算', '进度%', '任务完成/总数', '里程碑达成/总数', '风险', '更新时间'],
      rows.map((row) => [
        row.number, row.name, row.product_code || '', row.product_name || '',
        row.sales_order_number || '', row.template_name || '', row.owner || '',
        row.status_label, row.phase_label, row.start_date || '', row.end_date || '', row.budget,
        row.progress, (row.task_done || 0) + '/' + (row.task_total || 0),
        (row.milestone_achieved || 0) + '/' + (row.milestone_total || 0),
        (row.risks || []).map((risk) => risk.label).join('、'), row.updated_at || '',
      ]))
    toast('已导出 ' + rows.length + ' 个研发项目', 'success')
  }

  const rowActions = (row) => {
    const items = [{ key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) }]
    if (allow({}, row)) items.push({ key: 'edit', label: '编辑项目', onClick: () => openEdit(row) })
    // 删除项目只在规划状态显示：已开始执行的项目应先取消或完成，避免误删任务与里程碑
    if (allow({ statuses: ['planning'] }, row)) {
      items.push({ key: 'delete', label: '删除项目', danger: true, onClick: () => runDelete(row) })
    }
    return items
  }

  const taskRows = tasks.map((task) => {
    const editState = taskEdits[task.id] || {}
    return {
      ...task,
      edit_status: editState.status === undefined ? task.status : editState.status,
      edit_progress: editState.progress === undefined ? String(task.progress) : editState.progress,
    }
  })

  const taskDirtyOf = (task) => {
    const editState = taskEdits[task.id]
    if (!editState) return false
    const nextStatus = editState.status === undefined ? task.status : editState.status
    const nextProgress = editState.progress === undefined ? Number(task.progress) : Number(editState.progress)
    return nextStatus !== task.status || nextProgress !== Number(task.progress)
  }

  const updateTaskEdit = (taskId, patch) => {
    setTaskEdits((prev) => ({ ...prev, [taskId]: { ...(prev[taskId] || {}), ...patch } }))
  }

  const saveTask = async (task) => {
    const editState = taskEdits[task.id]
    if (!editState) return
    const payload = {}
    if (editState.status !== undefined) payload.status = editState.status
    if (editState.progress !== undefined) payload.progress = Number(editState.progress)
    if (!Object.keys(payload).length) return
    setTaskSavingId(task.id)
    try {
      await api.put('/rnd-projects/tasks/' + task.id, payload)
      toast('任务已更新：' + task.name, 'success')
      setTaskEdits((prev) => {
        const next = { ...prev }
        delete next[task.id]
        return next
      })
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '更新任务失败', 'danger')
    } finally {
      setTaskSavingId(0)
    }
  }

  // 任务排序：按当前顺序整体重排序号，向上/向下与前一条互换后统一写回
  const moveTask = async (task, direction) => {
    const index = tasks.findIndex((item) => item.id === task.id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= tasks.length) return
    const order = tasks.slice()
    const moved = order.splice(index, 1)[0]
    order.splice(target, 0, moved)
    setTaskSavingId(task.id)
    try {
      for (let position = 0; position < order.length; position += 1) {
        if (Number(order[position].seq) === position + 1) continue
        await api.put('/rnd-projects/tasks/' + order[position].id, { seq: position + 1 })
      }
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '调整任务顺序失败', 'danger')
    } finally {
      setTaskSavingId(0)
    }
  }

  const removeTask = async (task) => {
    const ok = await confirm({
      title: '删除项目任务',
      description: '删除任务「' + task.name + '」后不可恢复，项目进度会按剩余任务重新计算。',
      confirmText: '删除任务',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/rnd-projects/tasks/' + task.id)
      toast('任务已删除：' + task.name, 'success')
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除任务失败', 'danger')
    }
  }

  const submitTaskForm = async () => {
    if (!taskForm || !detailRow) return
    if (!String(taskForm.name || '').trim()) { setTaskError('请填写任务名称。'); return }
    if (taskForm.start_date && taskForm.end_date && taskForm.end_date < taskForm.start_date) {
      setTaskError('任务完成日期不能早于开始日期。')
      return
    }
    setTaskBusy(true)
    setTaskError('')
    try {
      await api.post('/rnd-projects/' + detailRow.id + '/tasks', {
        name: String(taskForm.name).trim(),
        owner: taskForm.owner || '',
        start_date: taskForm.start_date || '',
        end_date: taskForm.end_date || '',
        status: taskForm.status,
        progress: taskForm.progress === '' ? 0 : Number(taskForm.progress),
        deliverable: taskForm.deliverable || '',
        remark: taskForm.remark || '',
      })
      toast('任务已新增：' + String(taskForm.name).trim(), 'success')
      setTaskForm(null)
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setTaskError(error.message || '新增任务失败')
    } finally {
      setTaskBusy(false)
    }
  }

  const submitMilestoneForm = async () => {
    if (!milestoneForm || !detailRow) return
    if (!String(milestoneForm.name || '').trim()) { setMilestoneError('请填写里程碑名称。'); return }
    if (!milestoneForm.plan_date) { setMilestoneError('请填写里程碑计划日期。'); return }
    setMilestoneBusy(true)
    setMilestoneError('')
    try {
      await api.post('/rnd-projects/' + detailRow.id + '/milestones', {
        name: String(milestoneForm.name).trim(),
        plan_date: milestoneForm.plan_date,
        gate_role: milestoneForm.gate_role || '',
        deliverable: milestoneForm.deliverable || '',
        remark: milestoneForm.remark || '',
      })
      toast('里程碑已新增：' + String(milestoneForm.name).trim(), 'success')
      setMilestoneForm(null)
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setMilestoneError(error.message || '新增里程碑失败')
    } finally {
      setMilestoneBusy(false)
    }
  }

  const startMilestoneEdit = (milestone) => {
    setMilestoneError('')
    setMilestoneEdit({
      id: milestone.id,
      name: milestone.name,
      plan_date: milestone.plan_date || '',
      gate_role: milestone.gate_role || '',
      deliverable: milestone.deliverable || '',
      remark: milestone.remark || '',
    })
  }

  const saveMilestoneEdit = async () => {
    if (!milestoneEdit) return
    if (!String(milestoneEdit.name || '').trim()) { setMilestoneError('请填写里程碑名称。'); return }
    if (!milestoneEdit.plan_date) { setMilestoneError('请填写里程碑计划日期。'); return }
    setMilestoneBusy(true)
    setMilestoneError('')
    try {
      await api.put('/rnd-projects/milestones/' + milestoneEdit.id, {
        name: String(milestoneEdit.name).trim(),
        plan_date: milestoneEdit.plan_date,
        gate_role: milestoneEdit.gate_role || '',
        deliverable: milestoneEdit.deliverable || '',
        remark: milestoneEdit.remark || '',
      })
      toast('里程碑已更新', 'success')
      setMilestoneEdit(null)
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setMilestoneError(error.message || '更新里程碑失败')
    } finally {
      setMilestoneBusy(false)
    }
  }

  const completeMilestoneOf = async (milestone) => {
    const ok = await confirm({
      title: '确认里程碑达成',
      description: '达成后记录实际达成日期（默认今天），状态变为已达成；已达成里程碑如需修正日期请直接编辑。',
      confirmText: '确认达成',
    })
    if (!ok) return
    setMilestoneBusy(true)
    try {
      await api.post('/rnd-projects/milestones/' + milestone.id + '/complete', {})
      toast('里程碑已达成：' + milestone.name, 'success')
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '里程碑达成失败', 'danger')
    } finally {
      setMilestoneBusy(false)
    }
  }

  const removeMilestone = async (milestone) => {
    const ok = await confirm({
      title: '删除项目里程碑',
      description: '删除里程碑「' + milestone.name + '」后不可恢复，项目里程碑达成率会重新计算。',
      confirmText: '删除里程碑',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/rnd-projects/milestones/' + milestone.id)
      toast('里程碑已删除：' + milestone.name, 'success')
      await detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除里程碑失败', 'danger')
    }
  }

  const linkOptionsOf = (type) => {
    if (type === 'material') {
      return materials.map((row) => ({ value: String(row.id), label: (row.code ? row.code + ' ' : '') + (row.name || '') + (row.spec ? ' / ' + row.spec : '') }))
    }
    if (type === 'bom') {
      return candidates.boms.map((row) => ({ value: String(row.id), label: row.code + ' ' + (row.name || '') + ' v' + (row.version || '') }))
    }
    if (type === 'document') {
      return candidates.documents.map((row) => ({ value: String(row.id), label: row.code + ' ' + (row.name || '') + ' v' + (row.version || '') }))
    }
    return candidates.changes.map((row) => ({ value: String(row.id), label: row.number + ' ' + (row.title || '') }))
  }

  const currentLinks = detailRow && Array.isArray(detailRow.links) ? detailRow.links : []
  const linkOptions = linkOptionsOf(linkType)

  const saveLinks = async (nextLinks) => {
    if (!detailRow) return
    setLinkBusy(true)
    try {
      await api.put('/rnd-projects/' + detailRow.id, {
        links: nextLinks.map((link) => ({ type: link.type, id: link.id, note: link.note || '' })),
      })
      await detailQuery.reload()
      listQuery.reload()
      return true
    } catch (error) {
      toast(error.message || '保存交付物关联失败', 'danger')
      return false
    } finally {
      setLinkBusy(false)
    }
  }

  const addLink = async () => {
    if (!structureEditable) return
    if (!linkTarget) { toast('请选择要关联的对象', 'warning'); return }
    const exists = currentLinks.some((link) => link.type === linkType && String(link.id) === String(linkTarget))
    if (exists) { toast('该对象已经关联到当前项目', 'warning'); return }
    const ok = await saveLinks(currentLinks.concat([{ type: linkType, id: Number(linkTarget), note: '' }]))
    if (ok) {
      toast('已关联' + (linkTypes.find((item) => item.id === linkType) || {}).label + '，风险提示同步刷新', 'success')
      setLinkTarget('')
    }
  }

  const removeLink = async (link) => {
    if (!structureEditable) return
    const nextLinks = currentLinks.filter((item) => !(item.type === link.type && item.id === link.id))
    const ok = await saveLinks(nextLinks)
    if (ok) toast('已移除关联：' + link.type_label + ' ' + link.code, 'success')
  }

  const columns = [
    { key: 'number', title: '项目编号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'name', title: '项目名称', width: 216,
      render: (row) => (
        <span>
          <span className="erp-strong">{row.name}</span>
          {row.product_code ? <span className="erp-small erp-muted" style={{ display: 'block' }}>{row.product_code} {row.product_name || ''}</span> : null}
        </span>
      ),
    },
    {
      key: 'source', title: '来源', width: 172,
      render: (row) => {
        if (row.sales_order_number) {
          return (
            <span>
              <span className="erp-small erp-strong">{row.sales_order_number}</span>
              <span className="erp-small erp-muted" style={{ display: 'block' }}>
                {row.sales_order_customer || ''}{row.sales_order_status_label ? ' · ' + row.sales_order_status_label : ''}
              </span>
            </span>
          )
        }
        if (row.template_name) return <span className="erp-small erp-muted">模板 {row.template_name}</span>
        return <span className="erp-dim">—</span>
      },
    },
    { key: 'phase_label', title: '阶段', width: 74, render: (row) => <Badge tone="neutral">{row.phase_label}</Badge> },
    {
      key: 'status', title: '状态', width: 82,
      render: (row) => <Badge tone={PROJECT_STATUS_TONES[row.status] || 'neutral'}>{row.status_label}</Badge>,
    },
    { key: 'owner', title: '负责人', width: 76, render: (row) => row.owner || <span className="erp-dim">—</span> },
    { key: 'period', title: '计划周期', width: 156, render: (row) => <span className="erp-small">{periodText(row.start_date, row.end_date)}</span> },
    {
      key: 'progress', title: '进度', width: 132,
      render: (row) => (
        <span style={{ display: 'block' }}>
          <Progress value={row.progress} tone={row.status === 'completed' ? 'success' : row.progress > 0 ? undefined : 'warn'} />
          <span className="erp-small erp-muted">{row.progress}%</span>
        </span>
      ),
    },
    {
      key: 'tasks', title: '任务', width: 96,
      render: (row) => (
        <span className="erp-small">
          {row.task_done || 0}/{row.task_total || 0}
          {row.task_overdue ? <Badge tone="danger">逾期 {row.task_overdue}</Badge> : null}
        </span>
      ),
    },
    {
      key: 'milestones', title: '里程碑', width: 96,
      render: (row) => (
        <span className="erp-small">
          {row.milestone_achieved || 0}/{row.milestone_total || 0}
          {row.milestone_overdue ? <Badge tone="danger">逾期 {row.milestone_overdue}</Badge> : null}
        </span>
      ),
    },
    {
      key: 'risks', title: '风险', width: 150,
      render: (row) => {
        const list = Array.isArray(row.risks) ? row.risks : []
        if (!list.length) return <Badge tone="success">正常</Badge>
        return (
          <span className="erp-tag-list">
            {list.slice(0, 2).map((risk) => <Badge key={risk.code} tone={risk.tone}>{risk.label}</Badge>)}
            {list.length > 2 ? <Badge tone="neutral">+{list.length - 2}</Badge> : null}
          </span>
        )
      },
    },
    { key: 'updated_at', title: '更新时间', width: 122, render: (row) => <span className="erp-small">{dateTime(row.updated_at)}</span> },
    { key: 'actions', title: '操作', width: 148, sticky: 'right', render: (row) => <div onClick={stopClick}><RowActions items={rowActions(row)} /></div> },
  ]

  // 任务行操作只在项目结构可编辑时出现；上移 / 下移在首尾边界直接不显示，避免出现可点但无效的按钮
  const taskActionItems = (row) => {
    if (!structureEditable) return []
    const index = tasks.findIndex((item) => item.id === row.id)
    const items = []
    if (index > 0) items.push({ key: 'up', label: '上移', disabled: taskSavingId === row.id, onClick: () => moveTask(row, -1) })
    if (index >= 0 && index < tasks.length - 1) items.push({ key: 'down', label: '下移', disabled: taskSavingId === row.id, onClick: () => moveTask(row, 1) })
    items.push({ key: 'save', label: '保存', disabled: !taskDirtyOf(row) || taskSavingId === row.id, onClick: () => saveTask(row) })
    items.push({ key: 'delete', label: '删除', danger: true, disabled: taskSavingId === row.id, onClick: () => removeTask(row) })
    return items
  }

  const taskColumns = [
    { key: 'seq', title: '序号', width: 46, align: 'center' },
    { key: 'name', title: '任务名称', width: 190, render: (row) => <span className={row.overdue ? 'erp-strong' : ''}>{row.name}{row.overdue ? <Badge tone="danger">逾期</Badge> : null}</span> },
    { key: 'owner', title: '负责人', width: 70, render: (row) => row.owner || <span className="erp-dim">—</span> },
    { key: 'period', title: '计划周期', width: 148, render: (row) => <span className="erp-small">{periodText(row.start_date, row.end_date)}</span> },
    {
      key: 'status', title: '状态', width: 104,
      render: (row) => (structureEditable ? (
        <Select size="sm" value={row.edit_status} disabled={taskSavingId === row.id}
          options={taskStatuses.map((item) => ({ value: item.id, label: item.label }))}
          onChange={(event) => updateTaskEdit(row.id, { status: event.target.value })} />
      ) : <Badge tone="neutral">{row.status_label || row.status}</Badge>),
    },
    {
      key: 'progress', title: '进度', width: 132,
      render: (row) => (structureEditable ? (
        <span className="erp-row" style={{ gap: 6 }}>
          <Input size="sm" type="number" min="0" max="100" value={row.edit_progress}
            disabled={taskSavingId === row.id} ariaLabel="任务进度"
            onChange={(event) => updateTaskEdit(row.id, { progress: event.target.value })} />
          <Progress value={Number(row.edit_progress) || 0} />
        </span>
      ) : (
        <span className="erp-row" style={{ gap: 6 }}>
          <Progress value={Number(row.progress) || 0} />
          <span className="erp-small erp-muted">{row.progress}%</span>
        </span>
      )),
    },
    { key: 'deliverable', title: '交付物', width: 130, render: (row) => row.deliverable || <span className="erp-dim">—</span> },
    {
      key: 'actions', title: '操作', width: 150, sticky: 'right',
      render: (row) => (
        <div onClick={stopClick}>
          <RowActions items={taskActionItems(row)} />
        </div>
      ),
    },
  ]

  const milestoneActions = (milestone) => {
    if (!structureEditable) return []
    const items = []
    if (milestone.status !== 'achieved') {
      items.push({ key: 'complete', label: '达成', disabled: milestoneBusy, onClick: () => completeMilestoneOf(milestone) })
    }
    items.push({ key: 'edit', label: '编辑', disabled: milestoneBusy, onClick: () => startMilestoneEdit(milestone) })
    items.push({ key: 'delete', label: '删除', danger: true, disabled: milestoneBusy, onClick: () => removeMilestone(milestone) })
    return items
  }

  const detailTabItems = [
    { key: 'overview', label: '项目概览' },
    { key: 'flow', label: '来源与流程' },
    { key: 'tasks', label: '任务清单', count: tasks.length },
    { key: 'milestones', label: '里程碑', count: milestones.length },
    { key: 'links', label: '交付物关联', count: currentLinks.length },
  ]

  const detailStatusButtons = () => {
    if (!detailRow) return null
    const items = []
    // 项目状态操作严格按当前状态显示，并受写权限约束
    if (allow({ statuses: ['planning'] }, detailRow)) items.push({ key: 'start', label: '开始项目', icon: 'play', next: 'in_progress', variant: 'primary' })
    if (allow({ statuses: ['paused'] }, detailRow)) items.push({ key: 'resume', label: '恢复项目', icon: 'play', next: 'in_progress', variant: 'primary' })
    if (allow({ statuses: ['in_progress'] }, detailRow)) {
      items.push({ key: 'pause', label: '暂停', icon: 'pause', next: 'paused', variant: 'outline' })
      items.push({ key: 'finish', label: '完成项目', icon: 'check-circle', next: 'completed', variant: 'primary' })
    }
    if (allow({ statuses: ['completed'] }, detailRow)) items.push({ key: 'reopen', label: '重新打开', icon: 'rotate-ccw', next: 'in_progress', variant: 'outline' })
    return items.map((item) => (
      <Button key={item.key} icon={item.icon} variant={item.variant} busy={statusBusy}
        onClick={() => runStatus(item.next, (statuses.find((entry) => entry.id === item.next) || {}).label || item.next)}>
        {item.label}
      </Button>
    ))
  }

  const detailFooter = detailRow ? (
    <>
      <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
      {allow({}, detailRow) ? <Button icon="edit" onClick={() => openEdit(detailRow)}>编辑项目</Button> : null}
      {detailStatusButtons()}
    </>
  ) : null

  const renderOverview = () => {
    if (!detailRow) return null
    return (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 10, marginBottom: 12 }}>
          <Kpi label="项目进度" value={detailSummary.progress + '%'} icon="activity" foot={<span>{detailSummary.task_done || 0}/{detailSummary.task_total || 0} 个任务已完成</span>} />
          <Kpi label="里程碑达成" value={(detailSummary.milestone_achieved || 0) + '/' + (detailSummary.milestone_total || 0)} icon="flag" foot={<span>待达成 {detailSummary.milestone_pending || 0} 个</span>} />
          <Kpi label="逾期任务" value={detailSummary.task_overdue || 0} icon="clock" tone={detailSummary.task_overdue > 0 ? 'warn' : undefined} foot={<span>任务计划完成日期已过</span>} />
          <Kpi label="项目预算" value={money(detailRow.budget)} icon="dollar"
            foot={<span>{detailSummary.days_left === null ? '未设置计划完成日期'
              : detailSummary.days_left < 0 ? '已超期 ' + Math.abs(detailSummary.days_left) + ' 天'
                : '剩余 ' + detailSummary.days_left + ' 天'}</span>} />
        </div>
        <DescriptionList items={[
          { label: '项目编号', value: detailRow.number },
          { label: '项目名称', value: detailRow.name },
          { label: '产品', value: detailRow.product_code ? detailRow.product_code + ' ' + (detailRow.product_name || '') : '未关联产品' },
          { label: '研发模板', value: detailTemplate ? (detailTemplate.code ? detailTemplate.code + ' ' : '') + detailTemplate.name : '未套用模板' },
          { label: '来源销售订单', value: sourceOrder
            ? (sourceOrder.number || '订单已删除') + (sourceOrder.customer ? ' · ' + sourceOrder.customer : '') +
              (sourceOrder.missing ? '（订单已删除）' : ' · ' + sourceOrder.status_label) +
              (!sourceOrder.missing && sourceOrder.delivery_date ? ' · 交期 ' + date(sourceOrder.delivery_date) : '')
            : '未绑定销售订单' },
          { label: '负责人', value: detailRow.owner || '未指定' },
          { label: '状态', value: <Badge tone={PROJECT_STATUS_TONES[detailRow.status] || 'neutral'}>{detailRow.status_label}</Badge> },
          { label: '阶段', value: detailRow.phase_label },
          { label: '计划周期', value: periodText(detailRow.start_date, detailRow.end_date) },
          { label: '预算', value: money(detailRow.budget) },
          { label: '创建时间', value: dateTime(detailRow.created_at) },
          { label: '更新时间', value: dateTime(detailRow.updated_at) },
          { label: '项目描述', value: detailRow.description || '—' },
        ]} />
        <div className="erp-divider" />
        <Section title="风险提示" icon="alert-triangle" flush>
          {risks.length ? risks.map((risk) => (
            <div className="erp-list-row" key={risk.code}>
              <Badge tone={risk.tone}>{risk.label}</Badge>
              <div className="erp-list-main"><span style={{ display: 'block', color: 'var(--ink-2)' }}>{risk.detail}</span></div>
            </div>
          )) : (
            <div className="erp-warning-box is-info" style={{ margin: '4px 14px 10px' }}>
              <Icon name="check-circle" size={14} />
              <span>当前没有规则化风险：任务与里程碑按计划推进，交付物关联完整。</span>
            </div>
          )}
        </Section>
        {warnings.length ? (
          <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
            <Icon name="alert-triangle" size={14} />
            <span style={{ display: 'block' }}>
              {warnings.map((item, index) => <span key={index} style={{ display: 'block' }}>{item}</span>)}
            </span>
          </div>
        ) : null}
        {detailSummary.next_milestone ? (
          <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
            <Icon name="flag" size={14} />
            <span>下一个里程碑：{detailSummary.next_milestone.name} · 计划 {date(detailSummary.next_milestone.plan_date)}
              {detailSummary.next_milestone.overdue ? '（已逾期）' : ''}</span>
          </div>
        ) : null}
      </>
    )
  }

  const jumpToDoc = (doc) => {
    if (!doc || !doc.id || typeof navigate !== 'function') return
    if (openDocumentDetail(doc.route_type, doc.id, doc.number, navigate, { page: doc.route_page || '' })) return
    if (!doc.route_page) return
    setEntityFocus({ page: doc.route_page, type: doc.route_type, id: doc.id, number: doc.number })
    navigate(doc.route_page)
  }

  // 来源与流程：销售订单 → 研发项目 → 设计输出 → 工单 / 出库 / 发票，节点状态完全由宿主聚合
  const renderFlow = () => {
    if (!detailRow) return null
    const completed = detailFlow ? Number(detailFlow.completed_stages) || 0 : 0
    const totalStages = detailFlow ? Number(detailFlow.total_stages) || 0 : 0
    const docsOf = (key) => {
      const stage = flowStages.find((item) => item.key === key)
      return stage && Array.isArray(stage.docs) ? stage.docs : []
    }
    const workOrderDocs = docsOf('work_order')
    const outboundDocs = docsOf('sales_outbound')
    const invoiceDocs = docsOf('sales_invoice')
    return (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))', gap: 10, marginBottom: 12 }}>
          <Kpi label="流程阶段" value={completed + '/' + (totalStages || 6)} icon="link"
            foot={<span>阶段完成度 {detailFlow ? detailFlow.progress : 0}%</span>} />
          <Kpi label="源订单金额" value={sourceOrder && !sourceOrder.missing ? money(sourceOrder.total) : '—'} icon="shopping-cart"
            foot={<span>{sourceOrder ? sourceOrder.number + ' · ' + (sourceOrder.missing ? '订单已删除' : sourceOrder.status_label) : '未绑定销售订单'}</span>} />
          <Kpi label="关联工单" value={workOrderDocs.length} icon="factory"
            foot={<span>进入项目链路的生产工单</span>} />
          <Kpi label="出库 / 发票" value={outboundDocs.length + ' / ' + invoiceDocs.length} icon="receipt"
            foot={<span>销售出库单与销售发票张数</span>} />
        </div>
        <Section title="来源销售订单" icon="shopping-cart" flush>
          {sourceOrder ? (
            <div className="erp-list-row">
              <Badge tone={sourceOrder.missing ? 'danger' : (SOURCE_STATUS_TONES[sourceOrder.status] || 'neutral')}>
                {sourceOrder.missing ? '订单已删除' : sourceOrder.status_label}
              </Badge>
              <div className="erp-list-main">
                <b>{sourceOrder.number || '（无订单编号）'}{sourceOrder.customer ? ' · ' + sourceOrder.customer : ''}</b>
                {sourceOrder.missing ? (
                  <span>销售订单已被删除，仅保留创建项目时写入的绑定快照，请核对订单来源。</span>
                ) : (
                  <>
                    <span>订单日期 {date(sourceOrder.order_date)} · 交期 {sourceOrder.delivery_date ? date(sourceOrder.delivery_date) : '未设置'} · 销售员 {sourceOrder.salesman || '—'}</span>
                    <span>价税合计 {money(sourceOrder.total)} · 不含税 {money(sourceOrder.amount)} · 税额 {money(sourceOrder.tax_amount)}</span>
                  </>
                )}
              </div>
              {sourceOrder.missing ? null : (
                <Button size="xs" icon="arrow-right" onClick={() => jumpToDoc({
                  route_page: 'sales-orders', route_type: 'sales_order', id: sourceOrder.id, number: sourceOrder.number,
                })}>查看销售订单</Button>
              )}
            </div>
          ) : (
            <EmptyState icon="shopping-cart" title="项目未绑定销售订单"
              description="在项目编辑里选择已确认的销售订单，来源订单与生产工单、销售出库、销售发票就会进入流程链路。" />
          )}
        </Section>
        <div className="erp-divider" />
        <Section title="单据流程链路" icon="link" flush>
          {flowStages.length ? flowStages.map((stage) => (
            <div className="erp-list-row" key={stage.key} style={{ alignItems: 'flex-start' }}>
              <Badge tone={FLOW_STATE_TONES[stage.state] || 'neutral'}>{stage.state_label}</Badge>
              <div className="erp-list-main">
                <b>{stage.label}</b>
                <span>{stage.detail}</span>
                {stage.docs && stage.docs.length ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {stage.docs.map((doc) => (
                      <Button key={stage.key + '-' + doc.type + '-' + doc.id} size="xs" variant="outline" icon="arrow-right"
                        onClick={() => jumpToDoc(doc)}>
                        {doc.type_label} {doc.number || '#' + doc.id}{doc.status_label ? ' · ' + doc.status_label : ''}
                      </Button>
                    ))}
                  </div>
                ) : <span className="erp-small erp-muted">暂无关联单据</span>}
              </div>
            </div>
          )) : (
            <EmptyState icon="link" title="暂无流程链路"
              description="绑定销售订单并关联 BOM、图文档、工程变更后，这里会展示研发到生产、出库、开票的链路节点。" />
          )}
        </Section>
        <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
          <Icon name="info" size={14} />
          <span>{detailTemplate
            ? '当前项目套用模板「' + detailTemplate.name + '」，生成的任务与里程碑可在对应页签继续调整；'
            : '当前项目未套用研发项目模板；'}流程节点状态由宿主按关联单据状态聚合，页面不重复判定。</span>
        </div>
      </>
    )
  }

  const renderTasks = () => {
    if (!detailRow) return null
    return (
      <Section
        title="任务清单"
        icon="list"
        flush
        extra={structureEditable ? <Button size="xs" icon="plus" onClick={() => { setTaskError(''); setTaskForm(taskForm ? null : emptyTaskForm()) }}>{taskForm ? '收起新增' : '新增任务'}</Button> : undefined}
      >
        {structureLocked ? (
          <div className="erp-warning-box is-warn" style={{ margin: '0 14px 10px' }}>
            <Icon name="info" size={14} />
            <span>{structureLockedText}</span>
          </div>
        ) : null}
        {structureEditable && taskForm ? (
          <div style={{ padding: '0 14px 10px' }}>
            {taskError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 8 }}><Icon name="alert-circle" size={14} /><span>{taskError}</span></div> : null}
            <FormGrid columns={3}>
              <Field label="任务名称" required><Input value={taskForm.name} onChange={(event) => setTaskForm({ ...taskForm, name: event.target.value })} placeholder="如：结构方案评审" /></Field>
              <Field label="负责人"><Input value={taskForm.owner} onChange={(event) => setTaskForm({ ...taskForm, owner: event.target.value })} placeholder="任务负责人" /></Field>
              <Field label="状态">
                <Select value={taskForm.status} onChange={(event) => setTaskForm({ ...taskForm, status: event.target.value })}
                  options={taskStatuses.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="计划开始"><Input type="date" value={taskForm.start_date} onChange={(event) => setTaskForm({ ...taskForm, start_date: event.target.value })} /></Field>
              <Field label="计划完成"><Input type="date" value={taskForm.end_date} onChange={(event) => setTaskForm({ ...taskForm, end_date: event.target.value })} /></Field>
              <Field label="进度 %"><Input type="number" min="0" max="100" value={taskForm.progress} onChange={(event) => setTaskForm({ ...taskForm, progress: event.target.value })} /></Field>
              <Field label="交付物"><Input value={taskForm.deliverable} onChange={(event) => setTaskForm({ ...taskForm, deliverable: event.target.value })} placeholder="如：设计评审记录" /></Field>
              <Field label="备注" span={2}><Input value={taskForm.remark} onChange={(event) => setTaskForm({ ...taskForm, remark: event.target.value })} /></Field>
            </FormGrid>
            <div className="erp-row" style={{ marginTop: 8 }}>
              <Button size="sm" variant="primary" icon="save" busy={taskBusy} onClick={submitTaskForm}>保存任务</Button>
              <Button size="sm" variant="ghost" onClick={() => { setTaskForm(null); setTaskError('') }} disabled={taskBusy}>取消</Button>
            </div>
          </div>
        ) : null}
        <DataTable dense rows={taskRows} rowKey="id" columns={taskColumns} loading={false}
          selectable={false} filterable={false}
          emptyTitle="还没有拆分任务"
          emptyDescription={structureLocked ? '项目已取消或完成，任务清单只读；如需调整请先重新打开项目。' : '按阶段补充任务、负责人与计划日期；任务完成进度会汇总成项目进度。'}
          emptyAction={structureEditable ? <Button size="sm" variant="primary" icon="plus" onClick={() => { setTaskError(''); setTaskForm(emptyTaskForm()) }}>新增任务</Button> : undefined} />
      </Section>
    )
  }

  const renderMilestones = () => {
    if (!detailRow) return null
    return (
      <Section
        title="里程碑时间线"
        icon="flag"
        flush
        extra={structureEditable ? <Button size="xs" icon="plus" onClick={() => { setMilestoneError(''); setMilestoneForm(milestoneForm ? null : emptyMilestoneForm()) }}>{milestoneForm ? '收起新增' : '新增里程碑'}</Button> : undefined}
      >
        {structureLocked ? (
          <div className="erp-warning-box is-warn" style={{ margin: '0 14px 10px' }}>
            <Icon name="info" size={14} />
            <span>{structureLockedText}</span>
          </div>
        ) : null}
        {structureEditable && milestoneForm ? (
          <div style={{ padding: '0 14px 10px' }}>
            {milestoneError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 8 }}><Icon name="alert-circle" size={14} /><span>{milestoneError}</span></div> : null}
            <FormGrid columns={3}>
              <Field label="里程碑名称" required><Input value={milestoneForm.name} onChange={(event) => setMilestoneForm({ ...milestoneForm, name: event.target.value })} placeholder="如：方案冻结" /></Field>
              <Field label="计划日期" required><Input type="date" value={milestoneForm.plan_date} onChange={(event) => setMilestoneForm({ ...milestoneForm, plan_date: event.target.value })} /></Field>
              <Field label="阶段关口"><Input value={milestoneForm.gate_role} onChange={(event) => setMilestoneForm({ ...milestoneForm, gate_role: event.target.value })} placeholder="如：设计评审" /></Field>
              <Field label="交付物"><Input value={milestoneForm.deliverable} onChange={(event) => setMilestoneForm({ ...milestoneForm, deliverable: event.target.value })} placeholder="如：方案评审记录" /></Field>
              <Field label="备注" span={2}><Input value={milestoneForm.remark} onChange={(event) => setMilestoneForm({ ...milestoneForm, remark: event.target.value })} /></Field>
            </FormGrid>
            <div className="erp-row" style={{ marginTop: 8 }}>
              <Button size="sm" variant="primary" icon="save" busy={milestoneBusy} onClick={submitMilestoneForm}>保存里程碑</Button>
              <Button size="sm" variant="ghost" onClick={() => { setMilestoneForm(null); setMilestoneError('') }} disabled={milestoneBusy}>取消</Button>
            </div>
          </div>
        ) : null}
        {structureEditable && milestoneEdit ? (
          <div style={{ padding: '0 14px 10px' }}>
            {milestoneError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 8 }}><Icon name="alert-circle" size={14} /><span>{milestoneError}</span></div> : null}
            <FormGrid columns={3}>
              <Field label="里程碑名称" required><Input value={milestoneEdit.name} onChange={(event) => setMilestoneEdit({ ...milestoneEdit, name: event.target.value })} /></Field>
              <Field label="计划日期" required><Input type="date" value={milestoneEdit.plan_date} onChange={(event) => setMilestoneEdit({ ...milestoneEdit, plan_date: event.target.value })} /></Field>
              <Field label="阶段关口"><Input value={milestoneEdit.gate_role} onChange={(event) => setMilestoneEdit({ ...milestoneEdit, gate_role: event.target.value })} /></Field>
              <Field label="交付物"><Input value={milestoneEdit.deliverable} onChange={(event) => setMilestoneEdit({ ...milestoneEdit, deliverable: event.target.value })} /></Field>
              <Field label="备注" span={2}><Input value={milestoneEdit.remark} onChange={(event) => setMilestoneEdit({ ...milestoneEdit, remark: event.target.value })} /></Field>
            </FormGrid>
            <div className="erp-row" style={{ marginTop: 8 }}>
              <Button size="sm" variant="primary" icon="save" busy={milestoneBusy} onClick={saveMilestoneEdit}>保存修改</Button>
              <Button size="sm" variant="ghost" onClick={() => { setMilestoneEdit(null); setMilestoneError('') }} disabled={milestoneBusy}>取消</Button>
            </div>
          </div>
        ) : null}
        {milestones.length ? (
          <div style={{ margin: '0 14px 12px', borderLeft: '2px solid var(--line)', paddingLeft: 12 }}>
            {milestones.map((milestone) => (
              <div key={milestone.id} className="erp-list-row" style={{ alignItems: 'flex-start', gap: 10 }}>
                <span style={{ width: 9, height: 9, marginTop: 5, borderRadius: 999, flex: '0 0 auto', background: milestone.status === 'achieved' ? 'var(--success)' : milestone.overdue ? 'var(--danger)' : 'var(--line-strong)' }} />
                <div className="erp-list-main">
                  <b>{milestone.seq}. {milestone.name}{milestone.gate_role ? ' · ' + milestone.gate_role : ''}</b>
                  <span>计划 {date(milestone.plan_date)} · 实际 {milestone.actual_date ? date(milestone.actual_date) : '未达成'}{milestone.status === 'achieved' && milestone.delay_days > 0 ? ' · 延期 ' + milestone.delay_days + ' 天' : ''}</span>
                  {milestone.deliverable ? <span>交付物：{milestone.deliverable}</span> : null}
                </div>
                <Badge tone={milestone.status === 'achieved' ? 'success' : milestone.overdue ? 'danger' : 'neutral'}>{milestone.status_label}</Badge>
                <RowActions items={milestoneActions(milestone)} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="flag" title="还没有阶段里程碑"
            description="设置方案冻结、样机试制、设计验证、量产导入等阶段里程碑，达成后记录实际日期。" />
        )}
        <div className="erp-small erp-muted" style={{ padding: '0 14px 12px' }}>
          计划日期早于今天且未达成的里程碑会标记为逾期，并计入项目风险提示。
        </div>
      </Section>
    )
  }

  const renderLinks = () => {
    if (!detailRow) return null
    return (
      <Section title="交付物关联" icon="link" flush>
        {structureLocked ? (
          <div className="erp-warning-box is-warn" style={{ margin: '0 14px 10px' }}>
            <Icon name="info" size={14} />
            <span>{structureLockedText}</span>
          </div>
        ) : null}
        {currentLinks.length ? currentLinks.map((link) => (
          <div className="erp-list-row" key={link.type + '-' + link.id}>
            <Badge tone={LINK_TONES[link.type] || 'neutral'}>{link.type_label}</Badge>
            <div className="erp-list-main">
              <b>{link.code} {link.name}</b>
              <span>{[link.version ? '版本 ' + link.version : '', link.doc_type_label, link.change_type_label, '状态 ' + link.status_label].filter(Boolean).join(' · ')}</span>
            </div>
            {structureEditable ? (
              <IconButton icon="x" label={'移除关联：' + link.code} onClick={() => removeLink(link)} disabled={linkBusy} />
            ) : null}
          </div>
        )) : (
          <EmptyState icon="link" title="还没有关联交付物"
            description="把项目与 BOM、图文档、工程变更或关键物料关联起来，风险提示会按关联结果刷新。" />
        )}
        {structureEditable ? (
          <div style={{ padding: '10px 14px 14px', borderTop: '1px solid var(--line)' }}>
            <div className="erp-row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <Select size="sm" value={linkType} onChange={(event) => { setLinkType(event.target.value); setLinkTarget('') }}
                options={linkTypes.map((item) => ({ value: item.id, label: item.label }))} />
              <Select size="sm" searchable value={linkTarget} onChange={(event) => setLinkTarget(event.target.value)}
                options={linkOptions} placeholder={linkOptions.length ? '选择要关联的对象' : '暂无可选对象'} />
              <Button size="sm" icon="plus" variant="primary" disabled={!linkTarget || linkBusy} onClick={addLink}>关联</Button>
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              {candidates.scoped_by_product
                ? '候选对象按项目的产品物料过滤；' + (detailRow.product_code ? '当前产品 ' + detailRow.product_code : '当前产品') + ' 下没有的 BOM / 图文档 / 工程变更不会出现在候选里。'
                : '项目还没有关联产品物料，候选为全部 BOM / 图文档 / 工程变更；先在项目编辑里选择产品可收窄候选。'}
            </div>
          </div>
        ) : null}
      </Section>
    )
  }

  return (
    <div>
      <PageHeader
        title="研发项目"
        subtitle={(canWrite ? '' : '只读查看 · ') + '制造业研发项目管理：项目主档、任务分解、阶段里程碑与 BOM / 图文档 / 工程变更交付物关联'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新建项目</Button> : null}
          </>
        )}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 10 }}>
        <Kpi label="进行中项目" value={listQuery.loading && !listQuery.data ? '—' : (summary.in_progress || 0)} icon="activity"
          foot={<span>规划 {summary.planning || 0} · 暂停 {summary.paused || 0}</span>} />
        <Kpi label="逾期项目" value={listQuery.loading && !listQuery.data ? '—' : (summary.overdue_projects || 0)} icon="clock"
          tone={summary.overdue_projects > 0 ? 'warn' : undefined} foot={<span>存在逾期任务或里程碑的项目</span>} />
        <Kpi label="本月里程碑" value={listQuery.loading && !listQuery.data ? '—' : (summary.milestones_this_month || 0)} icon="flag"
          foot={<span>计划日期在本月内的里程碑</span>} />
        <Kpi label="完成率" value={listQuery.loading && !listQuery.data ? '—' : pct(summary.completion_rate || 0)} icon="check-circle"
          foot={<span>已完成 {summary.completed || 0} / 共 {summary.total || 0} 个项目</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }}
              placeholder="搜索项目编号、名称、负责人、产品或描述" />
            <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} size="sm"
              options={[{ value: '', label: '全部状态' }].concat(statuses.map((item) => ({ value: item.id, label: item.label })))} />
            <Select value={phase} onChange={(event) => { setPhase(event.target.value); setPage(1) }} size="sm"
              options={[{ value: '', label: '全部阶段' }].concat(phases.map((item) => ({ value: item.id, label: item.label })))} />
            <Select value={owner} onChange={(event) => { setOwner(event.target.value); setPage(1) }} size="sm"
              options={[{ value: '', label: '全部负责人' }].concat(owners.map((name) => ({ value: name, label: name })))} />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 个研发项目 · 预算合计 {money(summary.budget_total || 0)}</span>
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
          emptyTitle={status || phase || owner || search ? '没有匹配的研发项目' : '还没有研发项目'}
          emptyDescription={'按产品维护研发项目，拆分任务、设置阶段里程碑，并关联 BOM、图文档与工程变更跟踪设计输出。'}
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建项目</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑研发项目' : '新建研发项目'}
        subtitle="项目主档维护产品、负责人、阶段、周期、预算与描述；新建时可套用研发项目模板并绑定销售订单，任务与里程碑在项目详情里维护。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={formBusy}>取消</Button>
            <Button variant="primary" icon="save" onClick={submitForm} busy={formBusy}>{form && form.id ? '保存项目' : '创建项目'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} /><span>{formError}</span></div> : null}
            <FormGrid columns={3}>
              <Field label="项目名称" required span={2}>
                <Input value={form.name} onChange={(event) => updateForm('name', event.target.value)} placeholder="如：智能控制柜二代研发" />
              </Field>
              <Field label="负责人">
                <Input value={form.owner} onChange={(event) => updateForm('owner', event.target.value)} placeholder="项目负责人" />
              </Field>
              <Field label="研发项目模板" span={2}
                hint={form.id ? '模板只在创建项目时套用，编辑不会重新生成任务与里程碑' : '套用后按模板生成任务与里程碑，创建后仍可逐条调整'}>
                <Select searchable value={form.template_id} disabled={Boolean(form.id)}
                  onChange={(event) => {
                    const value = event.target.value
                    const template = templateMap.get(String(value))
                    setForm((prev) => (prev ? {
                      ...prev,
                      template_id: value,
                      template_label: template ? template.code + ' ' + template.name : '',
                      phase: !prev.id && template && template.phase ? template.phase : prev.phase,
                    } : prev))
                  }}
                  options={templateOptions}
                  placeholder={form.id ? (form.template_label || '未套用模板') : '不套用模板'}
                  searchPlaceholder="按模板编码或名称搜索" />
              </Field>
              <Field label="阶段" hint={form.template_id && !form.id ? '已按模板初始阶段带出，可调整' : '项目当前阶段'}>
                <Select value={form.phase} onChange={(event) => updateForm('phase', event.target.value)}
                  options={phases.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="产品" span={2}>
                <Select searchable value={form.product_material_id}
                  onChange={(event) => {
                    const value = event.target.value
                    const material = materialMap.get(String(value))
                    setForm((prev) => (prev ? {
                      ...prev,
                      product_material_id: value,
                      product_label: material ? (material.code || '') + ' ' + (material.name || '') : '',
                    } : prev))
                  }}
                  options={materialOptions} placeholder="不关联产品" searchPlaceholder="按物料编码或名称搜索" />
              </Field>
              <Field label="状态">
                <Select value={form.status} onChange={(event) => updateForm('status', event.target.value)}
                  options={statuses.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="来源销售订单" span={2}
                hint={form.id ? '可改绑或解绑：留空表示不绑定销售订单' : '只列出已确认的销售订单；绑定后可在详情「来源与流程」查看全链路'}>
                <Select searchable value={form.sales_order_id}
                  onChange={(event) => {
                    const value = event.target.value
                    const order = orders.find((item) => String(item.id) === String(value))
                    setForm((prev) => (prev ? {
                      ...prev,
                      sales_order_id: value,
                      sales_order_label: order ? order.number + ' · ' + (order.customer_name || '') : '',
                    } : prev))
                  }}
                  options={orderOptions} placeholder="不绑定销售订单" searchPlaceholder="按订单号或客户搜索" />
              </Field>
              <Field label="重复绑定" hint="默认禁止同一销售订单绑定多个研发项目">
                <div style={{ display: 'flex', alignItems: 'center', height: 30 }}>
                  <Switch checked={Boolean(form.allow_duplicate_order)}
                    onChange={(value) => updateForm('allow_duplicate_order', value)}
                    label={form.allow_duplicate_order ? '允许' : '禁止'} />
                </div>
              </Field>
              <Field label="计划开始"><Input type="date" value={form.start_date} onChange={(event) => updateForm('start_date', event.target.value)} /></Field>
              <Field label="计划完成"><Input type="date" value={form.end_date} onChange={(event) => updateForm('end_date', event.target.value)} /></Field>
              <Field label="项目预算"><Input type="number" min="0" value={form.budget} onChange={(event) => updateForm('budget', event.target.value)} placeholder="0.00" /></Field>
              <Field label="项目描述" span={3}>
                <Textarea rows={3} value={form.description} onChange={(event) => updateForm('description', event.target.value)}
                  placeholder="研发目标、目标市场与关键约束" />
              </Field>
            </FormGrid>
            <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
              <Icon name="info" size={14} />
              <span>项目编号按 RD-年月-流水 自动生成；套用模板会按计划开始日期与任务工期生成任务、按里程碑相对天数生成里程碑，绑定销售订单后可查看来源与全流程链路。状态支持规划、进行中、暂停、完成与取消，完成的项目仍可重新打开。</span>
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="xl"
        title={detailRow ? detailRow.number + ' · ' + detailRow.name : '研发项目详情'}
        subtitle={detailRow
          ? [detailRow.product_code ? detailRow.product_code + ' ' + (detailRow.product_name || '') : '未关联产品',
            '负责人 ' + (detailRow.owner || '未指定'),
            detailRow.phase_label + ' / ' + detailRow.status_label,
            detailRow.sales_order_number ? '销售订单 ' + detailRow.sales_order_number
              : (detailTemplate ? '模板 ' + detailTemplate.name : '未绑定销售订单')].join(' · ')
          : '正在读取研发项目'}
        onClose={() => setDetailId(0)}
        footer={detailFooter}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <LoadingBlock label="正在读取研发项目详情…" rows={4} />
        ) : detailRow ? (
          <>
            <Tabs items={detailTabItems} value={detailTab} onChange={setDetailTab} />
            <div style={{ marginTop: 12 }}>
              {detailTab === 'overview' ? renderOverview() : null}
              {detailTab === 'flow' ? renderFlow() : null}
              {detailTab === 'tasks' ? renderTasks() : null}
              {detailTab === 'milestones' ? renderMilestones() : null}
              {detailTab === 'links' ? renderLinks() : null}
            </div>
          </>
        ) : <ErrorBlock error="未返回研发项目数据" />}
      </Drawer>
    </div>
  )
}
