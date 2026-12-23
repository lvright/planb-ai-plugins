/**
 * 生产订单：按成品 BOM 下达工单、领料、倒冲领料、退料、补料、完工入库与关闭，详情展示用料进度与工序。
 *
 * 新建工单时选成品后自动匹配启用的 BOM 并展开标准用料预览；领料、倒冲领料、退料与完工由服务端
 * 按 BOM 成本与库存均价记账，补料只追加用料需求。工序进度与完工进度用进度条呈现，工单可打印纸面。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi,
  Modal, PageHeader, Pagination, Progress, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { DocumentPrintModal } from '../../doc-print.jsx'
import { date, dateTime, money, periodLabel, qty, statusLabel, today } from '../../format.js'
import {
  ClosedPeriodNotice, LinesTable, LinesTotal, PrintSheet, defaultDateOf, downloadCsv, labelOptions, round2,
  useLookups, usePeriodGuard,
} from '../supply/kit.jsx'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'planned', label: '已计划' },
  { key: 'released', label: '已下达' },
  { key: 'in_progress', label: '生产中' },
  { key: 'completed', label: '已完工' },
  { key: 'closed', label: '已关闭' },
]

const PRIORITY_OPTIONS = [
  { value: 'normal', label: '普通' },
  { value: 'high', label: '加急' },
  { value: 'urgent', label: '特急' },
]

const PRIORITY_LABELS = { normal: '普通', high: '加急', urgent: '特急' }

// 生效状态与宿主 bomEffectiveInfo 同一口径：日期边界含当天，未设置按长期有效处理
const EFFECTIVE_TONES = { effective: 'success', future: 'sky', expired: 'danger', unset: 'amber' }
const EFFECTIVE_LABELS = { effective: '生效中', future: '未生效', expired: '已失效', unset: '未设置' }

function bomEffectiveStatusOf(bom, asOf) {
  const from = bom && bom.effective_from ? String(bom.effective_from) : ''
  const to = bom && bom.effective_to ? String(bom.effective_to) : ''
  if (!from && !to) return 'unset'
  if (from && from > asOf) return 'future'
  if (to && to < asOf) return 'expired'
  return 'effective'
}

function bomEffectiveRangeOf(bom) {
  if (!bom) return '—'
  const from = bom.effective_from ? date(bom.effective_from) : ''
  const to = bom.effective_to ? date(bom.effective_to) : ''
  if (!from && !to) return '未设置（长期有效）'
  if (from && to) return from + ' ~ ' + to
  if (from) return from + ' 起'
  return '至 ' + to
}

function BomEffectiveBadge(props) {
  const status = (props && props.status) || 'unset'
  return <Badge tone={EFFECTIVE_TONES[status] || 'neutral'}>{EFFECTIVE_LABELS[status] || status}</Badge>
}

// 来源单据检验状态：成品报检置待检，完成检验后按结论回写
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

const MATERIAL_COLUMNS = [
  { key: 'material', title: '用料物料', width: 220, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  {
    key: 'operation_seq', title: '工序号', width: 84,
    render: (row) => (Number(row.operation_seq) > 0 ? '工序 ' + Number(row.operation_seq) : <span className="erp-dim">通用</span>),
  },
  { key: 'required_qty', title: '需求数量', width: 104, align: 'right', render: (row) => qty(row.required_qty) },
  { key: 'issued_qty', title: '已领数量', width: 104, align: 'right', render: (row) => qty(row.issued_qty) },
  { key: 'remaining_qty', title: '未领数量', width: 104, align: 'right', render: (row) => qty(row.remaining_qty) },
  { key: 'unit_cost', title: '单位成本', width: 110, align: 'right', render: (row) => money(row.unit_cost) },
  { key: 'amount', title: '金额', width: 118, align: 'right', render: (row) => money(row.amount) },
]

// 倒冲明细列：数量留空的行不参与本次倒冲，其余列只做展示
const BACKFLUSH_COLUMNS = [
  { kind: 'calc', key: 'material', title: '用料物料', width: 210, render: (line) => <span><span className="erp-strong">{line.code}</span> {line.material_name}</span> },
  { kind: 'calc', key: 'spec', title: '规格', width: 130, render: (line) => (line.spec ? <span className="erp-muted">{line.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'calc', key: 'unit', title: '单位', width: 52, render: (line) => line.unit || '—' },
  { kind: 'calc', key: 'issued_qty', title: '已领数量', width: 96, align: 'right', render: (line) => qty(line.issued_qty) },
  { kind: 'calc', key: 'remaining_qty', title: '未领数量', width: 96, align: 'right', render: (line) => qty(line.remaining_qty) },
  {
    kind: 'calc', key: 'operation_seq', title: '工序号', width: 86,
    render: (line) => (Number(line.operation_seq) > 0 ? '工序 ' + Number(line.operation_seq) : <span className="erp-dim">通用</span>),
  },
  { kind: 'number', key: 'qty', title: '本次倒冲数量', width: 122, min: 0, step: '0.01' },
  {
    kind: 'calc', key: 'estimate', title: '预计金额', width: 110, align: 'right',
    render: (line) => (Number(line.qty) > 0
      ? <b className="erp-num">{money(Number(line.qty) * Number(line.unit_cost))}</b>
      : <span className="erp-dim">—</span>),
  },
]

/** 倒冲弹窗初始化：列出工单全部用料，未领数量默认回填为本次倒冲数量，已领完的行数量留空。 */
function buildBackflushLines(materials) {
  return (Array.isArray(materials) ? materials : []).map((row) => {
    const remaining = round2(Number(row.required_qty) - Number(row.issued_qty))
    return {
      key: 'backflush-' + row.id,
      material_id: Number(row.material_id),
      code: row.code || '',
      material_name: row.material_name || '',
      spec: row.spec || '',
      unit: row.unit || '',
      issued_qty: round2(row.issued_qty),
      remaining_qty: remaining,
      operation_seq: Number(row.operation_seq) || 0,
      unit_cost: round2(row.unit_cost),
      qty: remaining > 0.004 ? String(remaining) : '',
    }
  })
}

const OPERATION_COLUMNS = [
  { key: 'seq', title: '序', width: 40, render: (row) => row.seq },
  { key: 'name', title: '工序', width: 160, render: (row) => row.name },
  { key: 'work_center', title: '工作中心', width: 120, render: (row) => row.work_center || '—' },
  { key: 'plan_hours', title: '计划工时', width: 92, align: 'right', render: (row) => qty(row.plan_hours) },
  { key: 'actual_hours', title: '实际工时', width: 92, align: 'right', render: (row) => qty(row.actual_hours) },
  {
    key: 'reported_qty', title: '报工数量', width: 118, align: 'right',
    render: (row) => {
      const good = Number(row.good_qty || 0)
      const defect = Number(row.defect_qty || 0)
      if (!good && !defect) return <span className="erp-dim">—</span>
      return <span className="erp-num">良 {qty(good)} / 不良 {qty(defect)}</span>
    },
  },
  {
    key: 'pass_qty', title: '过站数量', width: 96, align: 'right',
    render: (row) => (Number(row.pass_qty || 0) > 0
      ? <span className="erp-num">{qty(row.pass_qty)}</span>
      : <span className="erp-dim">—</span>),
  },
  {
    key: 'last_pass', title: '最近过站', width: 176,
    render: (row) => {
      if (!row.last_pass_at) return <span className="erp-dim">—</span>
      const station = row.last_pass_station || row.work_center || ''
      return (
        <span>
          <span className="erp-num">{dateTime(row.last_pass_at)}</span>
          {station ? <span className="erp-muted"> · {station}</span> : null}
        </span>
      )
    },
  },
  { key: 'operator', title: '操作员', width: 92, render: (row) => row.operator || '—' },
  { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
]

let planOperationSeed = 0

/** 工单工序排工行：默认从工艺流程带入，也可手工增补；保存时按顺序整理成 operations 数组。 */
function newPlanOperation(patch) {
  planOperationSeed += 1
  return {
    key: 'wo-plan-op-' + planOperationSeed,
    seq: '',
    name: '',
    work_center_id: '',
    plan_hours: '',
    piece_rate: '',
    ...patch,
  }
}

/** 把工艺流程的工序行转成工单排工行：标准工时映射到计划工时，计件工价原样带入。 */
function planOperationsOfRoute(route) {
  const list = (route && Array.isArray(route.operations) ? route.operations : []).slice()
    .sort((left, right) => Number(left.seq) - Number(right.seq))
  return list.map((operation, index) => newPlanOperation({
    seq: String(operation.seq === undefined || operation.seq === null ? index + 1 : operation.seq),
    name: operation.name || '',
    work_center_id: operation.work_center_id === undefined || operation.work_center_id === null ? '' : String(operation.work_center_id),
    plan_hours: String(operation.standard_hours === undefined || operation.standard_hours === null ? 1 : operation.standard_hours),
    piece_rate: String(operation.piece_rate === undefined || operation.piece_rate === null ? 0 : operation.piece_rate),
  }))
}

/** 产出物料的启用工艺流程：多张同时启用时取最新一张，与宿主排工回退口径一致。 */
function activeRoutesOf(routes, materialId) {
  return (Array.isArray(routes) ? routes : [])
    .filter((route) => String(route.material_id) === String(materialId) && String(route.status || 'active') === 'active')
    .slice()
    .sort((left, right) => Number(right.id) - Number(left.id))
}

export default function WorkOrdersPage() {
  const { currentPeriod, toast, confirm, navigate, currentUser } = useErp()
  const guard = usePeriodGuard()
  // 写操作统一按状态 + 权限 + 期间 + 剩余量判断：不满足条件的按钮直接不渲染
  const { allow } = useActionGate({
    closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed,
  })
  const canCreate = allow({}, null)
  const lookups = useLookups({ materials: true, warehouses: true })

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [statusTab, setStatusTab] = useState('')
  const [workshop, setWorkshop] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/production/work-orders', { q: search, status: statusTab, workshop, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const plannedQty = Number(summary.planned_qty || 0)
  const completedQty = Number(summary.completed_qty || 0)
  const completeRate = plannedQty + completedQty > 0 ? completedQty / (plannedQty + completedQty) * 100 : 0

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('work-orders', setDetailId)
  const [completeTarget, setCompleteTarget] = useState(null)
  const [completeQty, setCompleteQty] = useState('')
  const [completeError, setCompleteError] = useState('')
  const [completeBusy, setCompleteBusy] = useState(false)
  // 退料与补料各自一个抽屉：退料列出已领用料，补料自己选物料与数量，保存后刷新列表与详情。
  const [returnForm, setReturnForm] = useState(null)
  const [returnError, setReturnError] = useState('')
  const [returnBusy, setReturnBusy] = useState(false)
  const [supplementForm, setSupplementForm] = useState(null)
  const [supplementError, setSupplementError] = useState('')
  const [supplementBusy, setSupplementBusy] = useState(false)
  // 倒冲弹窗：先按工单 ID 重新读取用料（已领/未领/工序号），再在弹窗内按工序过滤、全选并修改本次数量
  const [backflushTarget, setBackflushTarget] = useState(null)
  const [backflushForm, setBackflushForm] = useState(null)
  const [backflushError, setBackflushError] = useState('')
  const [backflushBusy, setBackflushBusy] = useState(false)
  const [backflushLoading, setBackflushLoading] = useState(false)
  // 每次打开弹窗递增会话号，关闭或在途请求返回时只认最后一次打开，避免旧工单用料串到新弹窗
  const backflushSessionRef = useRef(0)
  const [printData, setPrintData] = useState(null)
  const [printId, setPrintId] = useState(0)
  // 工序排工：选成品后按启用工艺流程带入工序行，随工单一起提交；留空时宿主按工艺路线回退
  const [planOperations, setPlanOperations] = useState([])
  const [planHint, setPlanHint] = useState('')

  const detailQuery = useQuery('/production/work-orders/' + detailId, {}, { enabled: detailId > 0 })
  const bomsQuery = useQuery('/production/boms', { status: 'active', pageSize: 500 }, { enabled: formOpen })
  const bomDetailQuery = useQuery('/production/boms/' + (form && form.bom_id ? form.bom_id : 0), {},
    { enabled: Boolean(form && form.bom_id) })
  // 工艺流程与工作中心只在新建抽屉打开时读取，避免主列表页多一次 /mes/master 请求
  const masterQuery = useQuery('/mes/master', {}, { enabled: formOpen })
  const masterData = masterQuery.data || {}
  const masterRoutes = Array.isArray(masterData.routes) ? masterData.routes : []
  const workCenters = Array.isArray(masterData.workCenters) ? masterData.workCenters : []

  const activeBoms = (bomsQuery.data && Array.isArray(bomsQuery.data.rows)) ? bomsQuery.data.rows : []
  const formAsOf = (form && form.date) || defaultDateOf(currentPeriod)
  const workCenterOptions = useMemo(() => workCenters.map((row) => ({
    value: String(row.id),
    label: row.name || row.code,
  })), [workCenters])
  // 同一物料的启用工艺流程：取最新一张带入，工艺未维护时允许手工排工
  const routesOfProduct = useMemo(() => {
    const materialId = form && form.material_id
    if (!materialId) return []
    return activeRoutesOf(masterRoutes, materialId)
  }, [masterRoutes, form && form.material_id])
  const routeOfProduct = routesOfProduct[0] || null
  // 同一成品的启用 BOM 按工单日期挑出生效版本：未生效 / 已失效版本只用于提示，不进入下拉选项
  const candidatesOf = (materialId, asOf) => activeBoms
    .filter((bom) => String(bom.material_id) === String(materialId))
    .map((bom) => ({ bom, status: bomEffectiveStatusOf(bom, asOf) }))
    .sort((left, right) => {
      const leftFrom = String(left.bom.effective_from || '')
      const rightFrom = String(right.bom.effective_from || '')
      if (leftFrom !== rightFrom) {
        if (!leftFrom) return 1
        if (!rightFrom) return -1
        return leftFrom < rightFrom ? 1 : -1
      }
      return Number(right.bom.id) - Number(left.bom.id)
    })
  const bomsOfProduct = useMemo(() => candidatesOf(form && form.material_id, formAsOf), [activeBoms, form && form.material_id, formAsOf])
  const usableBoms = bomsOfProduct.filter((item) => item.status === 'effective' || item.status === 'unset')
  const ignoredBoms = bomsOfProduct.filter((item) => item.status !== 'effective' && item.status !== 'unset')
  const bomOptions = usableBoms.map((item) => ({
    value: String(item.bom.id),
    label: item.bom.code + ' · ' + (item.bom.name || '') + '（v' + (item.bom.version || 'A') + '）' +
      (item.bom.effective_from ? ' · ' + date(item.bom.effective_from) + ' 起' : ' · 未设置生效日期'),
  }))
  const productOptions = useMemo(() => {
    const seen = new Map()
    for (const bom of activeBoms) {
      const key = String(bom.material_id)
      if (!seen.has(key)) {
        const hasEffective = activeBoms.some((item) => String(item.material_id) === key &&
          ['effective', 'unset'].includes(bomEffectiveStatusOf(item, formAsOf)))
        seen.set(key, {
          value: key,
          label: (bom.material_code ? bom.material_code + ' ' : '') + bom.material_name +
            (hasEffective ? '' : '（该日期无生效 BOM）'),
        })
      }
    }
    return Array.from(seen.values())
  }, [activeBoms, formAsOf])
  const workshopOptions = useMemo(() => {
    const names = []
    for (const row of rows) {
      if (row.workshop && !names.includes(row.workshop)) names.push(row.workshop)
    }
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const previewLines = (() => {
    const bom = bomDetailQuery.data
    if (!bom || !Array.isArray(bom.lines) || !form) return []
    const orderQty = Number(form.qty) || 0
    const outputQty = Number(bom.row && bom.row.qty) > 0 ? Number(bom.row.qty) : 1
    return bom.lines.map((line) => ({
      ...line,
      required_qty: Math.round(line.qty * orderQty / outputQty * (1 + Number(line.scrap_rate || 0)) * 100) / 100,
      amount: Math.round(line.qty * orderQty / outputQty * (1 + Number(line.scrap_rate || 0)) * Number(line.unit_cost || 0) * 100) / 100,
    }))
  })()
  const previewCost = previewLines.reduce((sum, line) => sum + Number(line.amount || 0), 0)
  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      date: defaultDateOf(currentPeriod), material_id: '', bom_id: '', qty: '1',
      plan_start: defaultDateOf(currentPeriod), plan_end: '', workshop: '', priority: 'normal', remark: '',
    })
    setPlanOperations([])
    setPlanHint('')
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setPlanOperations([])
    setPlanHint('')
    setFormError('')
  }

  // 选成品后默认带出工单日期下生效且生效日期最新的 BOM；同时按启用工艺流程自动带入工序排工行
  const changeProduct = (value) => {
    const asOf = form.date || today()
    const candidates = candidatesOf(value, asOf).filter((item) => item.status === 'effective' || item.status === 'unset')
    setForm({ ...form, material_id: value, bom_id: candidates.length ? String(candidates[0].bom.id) : '' })
    const matched = activeRoutesOf(masterRoutes, value)
    if (matched.length) {
      const lines = planOperationsOfRoute(matched[0])
      setPlanOperations(lines)
      setPlanHint('已按工艺流程「' + (matched[0].code || '') + (matched[0].name ? ' · ' + matched[0].name : '') + '」带入 ' + lines.length + ' 道工序')
    } else {
      setPlanOperations([])
      setPlanHint(value ? '该成品没有启用的工艺流程，可「添加工序」手工排工；留空时宿主按工艺路线回退。' : '')
    }
  }

  // 改下单日期时重算可用 BOM：当前选择仍生效就保留，否则自动切到该日期下最新的生效版本
  const changeDate = (value) => {
    const asOf = value || today()
    const candidates = candidatesOf(form.material_id, asOf).filter((item) => item.status === 'effective' || item.status === 'unset')
    const currentUsable = candidates.some((item) => String(item.bom.id) === String(form.bom_id))
    setForm({
      ...form,
      date: value,
      bom_id: currentUsable ? form.bom_id : (candidates.length ? String(candidates[0].bom.id) : ''),
    })
  }

  // 工艺路线晚于成品选择返回时补一次带入，避免用户选完成品还要再点一次按钮
  useEffect(() => {
    if (!formOpen || !form || !form.material_id) return
    if (planOperations.length) return
    const matched = activeRoutesOf(masterRoutes, form.material_id)
    if (!matched.length) return
    const lines = planOperationsOfRoute(matched[0])
    setPlanOperations(lines)
    setPlanHint('已按工艺流程「' + (matched[0].code || '') + (matched[0].name ? ' · ' + matched[0].name : '') + '」带入 ' + lines.length + ' 道工序')
  }, [masterQuery.data, formOpen, form && form.material_id])

  // 从工艺路线带入：按当前成品匹配到的启用流程整单替换排工行；工艺流程未维护时提示手工排工
  const applyRouteOperations = () => {
    if (!routeOfProduct) {
      toast(form && form.material_id ? '该成品没有启用的工艺流程，可手工添加工序。' : '请先选择成品。', 'warning')
      return
    }
    const lines = planOperationsOfRoute(routeOfProduct)
    setPlanOperations(lines)
    setPlanHint('已按工艺流程「' + (routeOfProduct.code || '') + (routeOfProduct.name ? ' · ' + routeOfProduct.name : '') + '」带入 ' + lines.length + ' 道工序')
  }

  const addPlanOperation = () => {
    setPlanOperations((previous) => [...previous, newPlanOperation({ seq: String(previous.length + 1) })])
  }

  const updatePlanOperation = (key, patch) => {
    setPlanOperations((previous) => previous.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const removePlanOperation = (key) => {
    setPlanOperations((previous) => previous.filter((line) => line.key !== key))
  }

  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))
  // 表单保存与新建同口径：无写权限、当前期间或单据日期所在期间已结账时不显示保存按钮
  const canSaveForm = Boolean(form && allow({}, { period: String(form.date || '').slice(0, 7) }))

  const save = async () => {
    if (!form.material_id) { setFormError('请选择工单成品。'); return }
    if (!form.bom_id) {
      const ignored = ignoredBoms.map((item) => item.bom.code + '（' + EFFECTIVE_LABELS[item.status] +
        (item.status === 'future' && item.bom.effective_from ? '，' + date(item.bom.effective_from) + ' 起' : '') +
        (item.status === 'expired' && item.bom.effective_to ? '，' + date(item.bom.effective_to) + ' 失效' : '') + '）')
      setFormError('该成品在工单日期 ' + form.date + ' 没有生效的启用 BOM' +
        (ignored.length ? '：' + ignored.join('、') : '') + '；请调整工单日期或 BOM 生效区间后重试。')
      return
    }
    if (!(Number(form.qty) > 0)) { setFormError('工单数量必须大于零。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) { setFormError(form.date.slice(0, 7) + ' 期间已结账，不能新建生产订单。'); return }
    if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) { setFormError('计划完工日期不能早于计划开工日期。'); return }
    // 排工行为空允许保存（宿主按工艺路线回退）；有行时逐行校验名称、工时与工价
    for (let index = 0; index < planOperations.length; index += 1) {
      const line = planOperations[index]
      if (!String(line.name || '').trim()) { setFormError('第 ' + (index + 1) + ' 道工序名称不能为空。'); return }
      if (!(Number(line.plan_hours) >= 0)) { setFormError('第 ' + (index + 1) + ' 道工序计划工时不能为负数。'); return }
      if (!(Number(line.piece_rate) >= 0)) { setFormError('第 ' + (index + 1) + ' 道工序计件工价不能为负数。'); return }
    }
    setBusy(true)
    setFormError('')
    try {
      const result = await api.post('/production/work-orders', {
        date: form.date,
        material_id: Number(form.material_id),
        bom_id: Number(form.bom_id),
        qty: Number(form.qty),
        plan_start: form.plan_start || undefined,
        plan_end: form.plan_end || undefined,
        workshop: form.workshop || undefined,
        priority: form.priority || undefined,
        remark: form.remark || undefined,
        operations: planOperations.map((line, index) => ({
          seq: Number(line.seq) > 0 ? Number(line.seq) : index + 1,
          name: String(line.name || '').trim(),
          work_center_id: line.work_center_id ? Number(line.work_center_id) : undefined,
          plan_hours: round2(Number(line.plan_hours) || 0),
          piece_rate: round2(Number(line.piece_rate) || 0),
        })),
      })
      const warnings = result && Array.isArray(result.warnings) ? result.warnings : []
      if (warnings.length) {
        toast('生产订单已创建' + (result.row ? '：' + result.row.number : '') + '；' + warnings[0], 'warning')
      } else {
        toast('生产订单已创建' + (result && result.row ? '：' + result.row.number : '') + '，下达后可领料生产', 'success')
      }
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const runAction = async (row, action) => {
    const labels = {
      release: { title: '下达生产订单', confirmText: '下达', description: '下达后工单进入待领料状态，可执行领料与完工入库。', done: '生产订单已下达' },
      issue: { title: '生产领料', confirmText: '领料', description: '按 BOM 未领数量出库并归集直接材料成本；缺料时按 BOM 单价记账并允许负库存。', done: '生产领料已完成' },
      backflush: { title: '一键全量倒冲领料', confirmText: '倒冲领料', description: '按 BOM 未领数量一次性倒冲全部未领用料（跳过已领完的行），按库存均价出库并归集直接材料成本；缺料时按 BOM 单价记账并允许负库存。需要只倒冲部分数量或按工序倒冲时，请用「倒冲领料」明细弹窗。', done: '倒冲领料已完成' },
      close: { title: '关闭生产订单', confirmText: '关闭', description: '关闭后工单不能再领料或完工，仅用于归档。', done: '生产订单已关闭' },
    }
    const config = labels[action]
    const ok = await confirm({ title: config.title, description: config.description, confirmText: config.confirmText, danger: action === 'close' })
    if (!ok) return
    try {
      const result = await api.post('/production/work-orders/' + row.id + '/' + action)
      const amount = result && result.amount !== undefined ? result.amount : (result && result.issued ? result.issued.reduce((sum, item) => sum + Number(item.amount || 0), 0) : 0)
      const lines = action === 'backflush' && result && Number(result.line_count) > 0 ? '，倒冲 ' + Number(result.line_count) + ' 行' : ''
      toast(config.done + lines + (amount ? '，金额 ' + money(amount) : ''), 'success')
      // 领料结果会改变详情里的已领料金额与列表进度，两处一起刷新；成本卡页每次打开都按库存流水实时归集
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '操作失败', 'danger')
    }
  }

  // 成品报检：按工单成品与计划数量生成成品检验（FQC）草稿，来源检验状态由宿主置为待检
  const reportFinishedInspection = async (row) => {
    const ok = await confirm({
      title: '成品报检',
      description: '为工单 ' + row.number + ' 的成品生成成品检验（FQC）草稿，检验数量取工单计划数量，来源检验状态置为待检。',
      confirmText: '生成检验单',
    })
    if (!ok) return
    try {
      const result = await api.post('/quality/inspections/from-source', {
        source_type: 'work_order',
        source_id: Number(row.id),
        type: 'final',
        inspector: currentUser ? (currentUser.display_name || currentUser.username) : undefined,
      })
      toast('已生成成品检验单' + (result && result.row ? '：' + result.row.number : '') + '，请到「质量检验」完成判定', 'success')
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      toast(error.message || '成品报检失败', 'danger')
    }
  }

  const openComplete = (row) => {
    const remaining = Math.max(0, Number(row.qty) - Number(row.completed_qty))
    setCompleteTarget(row)
    setCompleteQty(String(remaining))
    setCompleteError('')
  }

  const submitComplete = async () => {
    const qtyValue = Number(completeQty)
    if (!(qtyValue > 0)) { setCompleteError('完工数量必须大于零。'); return }
    setCompleteBusy(true)
    setCompleteError('')
    try {
      const result = await api.post('/production/work-orders/' + completeTarget.id + '/complete', {
        qty: qtyValue, date: today(),
      })
      const completion = result && result.completion ? result.completion : null
      toast('完工入库完成' + (completion ? '，入库金额 ' + money(completion.amount) : ''), 'success')
      setCompleteTarget(null)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setCompleteError(error.message || '完工入库失败')
    } finally {
      setCompleteBusy(false)
    }
  }

  // 退料默认列出已领用料并回填可退数量；补料从物料档案选料，两者都按选择日期所在期间校验结账状态。
  const openReturn = () => {
    if (!detailRow) return
    const lines = detailMaterials
      .filter((row) => Number(row.issued_qty) > 0.004)
      .map((row) => ({
        key: 'return-' + row.id,
        material_id: Number(row.material_id),
        code: row.code,
        material_name: row.material_name,
        spec: row.spec,
        unit: row.unit,
        issued_qty: round2(row.issued_qty),
        qty: String(round2(row.issued_qty)),
        unit_cost: round2(row.unit_cost),
      }))
    setReturnForm({
      workOrderId: Number(detailRow.id), number: detailRow.number,
      date: defaultDateOf(currentPeriod), warehouse_id: '', remark: '', lines,
    })
    setReturnError('')
  }

  const openSupplement = () => {
    if (!detailRow) return
    setSupplementForm({
      workOrderId: Number(detailRow.id), number: detailRow.number,
      date: defaultDateOf(currentPeriod), remark: '', lines: [],
    })
    setSupplementError('')
  }

  // 退料数量留空的行走视为放弃退料；有数量时逐行校验大于零且不超过该物料已领数量。
  const submitReturn = async () => {
    if (!returnForm) return
    const period = returnForm.date ? returnForm.date.slice(0, 7) : ''
    if (!returnForm.date) { setReturnError('请选择退料日期。'); return }
    if (guard.isClosed(period)) { setReturnError(period + ' 期间已结账，不能办理退料。'); return }
    const lines = []
    for (let index = 0; index < returnForm.lines.length; index += 1) {
      const line = returnForm.lines[index]
      const raw = String(line.qty === undefined || line.qty === null ? '' : line.qty).trim()
      if (!raw) continue
      const value = Number(raw)
      if (!(value > 0)) { setReturnError('第 ' + (index + 1) + ' 行退料数量必须大于零。'); return }
      if (value - Number(line.issued_qty) > 0.004) {
        setReturnError('第 ' + (index + 1) + ' 行退料数量超过已领数量 ' + qty(line.issued_qty) + '。')
        return
      }
      lines.push({ material_id: Number(line.material_id), qty: value })
    }
    if (!lines.length) { setReturnError('请至少填写一行退料数量。'); return }
    setReturnBusy(true)
    setReturnError('')
    try {
      const result = await api.post('/production/work-orders/' + returnForm.workOrderId + '/return', {
        date: returnForm.date,
        warehouse_id: returnForm.warehouse_id ? Number(returnForm.warehouse_id) : undefined,
        remark: returnForm.remark || undefined,
        lines,
      })
      toast('生产退料完成，退回成本 ' + money(result && result.amount ? result.amount : 0), 'success')
      setReturnForm(null)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setReturnError(error.message || '生产退料失败')
    } finally {
      setReturnBusy(false)
    }
  }

  // 补料空行直接忽略；选了物料就必须填大于零的数量，预计单价留空时由服务端按库存均价取值。
  const submitSupplement = async () => {
    if (!supplementForm) return
    const period = supplementForm.date ? supplementForm.date.slice(0, 7) : ''
    if (!supplementForm.date) { setSupplementError('请选择补料日期。'); return }
    if (guard.isClosed(period)) { setSupplementError(period + ' 期间已结账，不能办理补料。'); return }
    const lines = []
    for (let index = 0; index < supplementForm.lines.length; index += 1) {
      const line = supplementForm.lines[index]
      const rawQty = String(line.qty === undefined || line.qty === null ? '' : line.qty).trim()
      if (!line.material_id && !rawQty) continue
      if (!line.material_id) { setSupplementError('第 ' + (index + 1) + ' 行请选择补料物料。'); return }
      const value = Number(rawQty)
      if (!(value > 0)) { setSupplementError('第 ' + (index + 1) + ' 行补料数量必须大于零。'); return }
      const unitCost = Number(line.unit_cost)
      lines.push({
        material_id: Number(line.material_id),
        qty: value,
        unit_cost: Number.isFinite(unitCost) && unitCost > 0 ? unitCost : undefined,
      })
    }
    if (!lines.length) { setSupplementError('请至少填写一行补料明细。'); return }
    setSupplementBusy(true)
    setSupplementError('')
    try {
      const result = await api.post('/production/work-orders/' + supplementForm.workOrderId + '/supplement', {
        date: supplementForm.date,
        remark: supplementForm.remark || undefined,
        lines,
      })
      const rows = result && Array.isArray(result.supplemented) ? result.supplemented.length : lines.length
      toast('生产补料已登记 ' + rows + ' 行，金额 ' + money(result && result.amount ? result.amount : 0) + '；需再领料才会出库', 'success')
      setSupplementForm(null)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setSupplementError(error.message || '生产补料失败')
    } finally {
      setSupplementBusy(false)
    }
  }

  // 打开倒冲弹窗：按工单重新读取一次用料，默认全选未领数量并回填本次倒冲数量
  const openBackflush = async (row) => {
    if (!row) return
    const workOrderId = Number(row.id)
    backflushSessionRef.current += 1
    const session = backflushSessionRef.current
    setBackflushTarget({ id: workOrderId, number: row.number })
    setBackflushForm(null)
    setBackflushError('')
    setBackflushLoading(true)
    try {
      const data = await api.get('/production/work-orders/' + workOrderId)
      if (backflushSessionRef.current !== session) return
      setBackflushForm({
        workOrderId,
        number: data && data.row ? data.row.number : row.number,
        date: defaultDateOf(currentPeriod),
        warehouse_id: '',
        operation: '',
        lines: buildBackflushLines(data ? data.materials : []),
      })
    } catch (error) {
      if (backflushSessionRef.current === session) setBackflushError(error.message || '读取工单用料失败')
    } finally {
      if (backflushSessionRef.current === session) setBackflushLoading(false)
    }
  }

  const closeBackflush = () => {
    if (backflushBusy) return
    backflushSessionRef.current += 1
    setBackflushTarget(null)
    setBackflushForm(null)
    setBackflushError('')
    setBackflushLoading(false)
  }

  // 弹窗内按工序过滤只影响展示，修改数量时把可见行合并回全部用料，隐藏行保持原值
  const changeBackflushLines = (visibleLines) => {
    setBackflushForm((previous) => {
      if (!previous) return previous
      const byKey = new Map((Array.isArray(visibleLines) ? visibleLines : []).map((line) => [line.key, line]))
      return { ...previous, lines: previous.lines.map((line) => byKey.get(line.key) || line) }
    })
  }

  // 切换工序过滤：当前工序的未领行重新回填数量，其余工序清空，避免误倒冲其他工序的用料
  const changeBackflushOperation = (value) => {
    setBackflushForm((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        operation: value,
        lines: previous.lines.map((line) => {
          const visible = value === '' || String(line.operation_seq) === value
          if (!visible) return { ...line, qty: '' }
          if (Number(line.remaining_qty) <= 0.004) return line
          return { ...line, qty: String(line.remaining_qty) }
        }),
      }
    })
  }

  // 全选口径：all 回填全部未领数量，operation 只回填当前工序过滤下的未领数量
  const selectBackflushLines = (scope) => {
    setBackflushForm((previous) => {
      if (!previous) return previous
      return {
        ...previous,
        lines: previous.lines.map((line) => {
          const inScope = scope === 'all' || previous.operation === '' || String(line.operation_seq) === previous.operation
          if (!inScope || Number(line.remaining_qty) <= 0.004) return line
          return { ...line, qty: String(line.remaining_qty) }
        }),
      }
    })
  }

  const clearBackflushLines = () => {
    setBackflushForm((previous) => previous ? {
      ...previous,
      lines: previous.lines.map((line) => ({ ...line, qty: '' })),
    } : previous)
  }

  // 确认倒冲：只提交数量大于零的行，逐行校验不超过未领数量；成功后刷新详情、列表与成本口径
  const submitBackflush = async () => {
    if (!backflushForm) return
    if (!backflushForm.date) { setBackflushError('请选择倒冲日期。'); return }
    const period = backflushForm.date.slice(0, 7)
    if (guard.isClosed(period)) { setBackflushError(period + ' 期间已结账，不能办理倒冲领料。'); return }
    const lines = []
    for (let index = 0; index < backflushForm.lines.length; index += 1) {
      const line = backflushForm.lines[index]
      const raw = String(line.qty === undefined || line.qty === null ? '' : line.qty).trim()
      if (!raw) continue
      const value = Number(raw)
      if (!(value > 0)) { setBackflushError('第 ' + (index + 1) + ' 行本次倒冲数量必须大于零。'); return }
      if (value - Number(line.remaining_qty) > 0.004) {
        setBackflushError('第 ' + (index + 1) + ' 行本次倒冲数量超过未领数量 ' + qty(line.remaining_qty) + '。')
        return
      }
      lines.push({ material_id: Number(line.material_id), qty: value })
    }
    if (!lines.length) { setBackflushError('请至少填写一行本次倒冲数量；可点「全选未领」按未领数量一键回填。'); return }
    setBackflushBusy(true)
    setBackflushError('')
    try {
      const result = await api.post('/production/work-orders/' + backflushForm.workOrderId + '/backflush', {
        date: backflushForm.date,
        warehouse_id: backflushForm.warehouse_id ? Number(backflushForm.warehouse_id) : undefined,
        lines,
      })
      const amount = result && result.amount !== undefined ? Number(result.amount) : 0
      const lineCount = result && result.line_count !== undefined ? Number(result.line_count) : lines.length
      toast('倒冲领料完成，倒冲 ' + lineCount + ' 行' + (amount ? '，金额 ' + money(amount) : ''), 'success')
      setBackflushTarget(null)
      setBackflushForm(null)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setBackflushError(error.message || '倒冲领料失败')
    } finally {
      setBackflushBusy(false)
    }
  }

  // 一键全量倒冲：仍需兼容原快捷入口，关闭弹窗后按全部未领数量倒冲（不传明细）
  const runBackflushAll = async () => {
    const row = backflushTarget
    if (!row) return
    setBackflushTarget(null)
    setBackflushForm(null)
    setBackflushError('')
    await runAction(row, 'backflush')
  }

  // 批量操作复用单条接口：下达、领料、关闭逐张执行；完工按各行剩余数量入库。
  const batchAction = async (action, rowsToRun, label) => {
    const notes = {
      release: '下达后工单进入待领料状态，可执行领料与完工入库。',
      issue: '将按 BOM 未领数量逐张领料并归集直接材料成本，缺料时按 BOM 单价记账并允许负库存。',
      backflush: '将按 BOM 未领数量逐张一次性倒冲领料并归集直接材料成本，已领完的工单会记为失败。',
      complete: '完工将按各行剩余数量入库并结转生产成本。',
      close: '关闭后工单不能再领料或完工，仅用于归档。',
    }
    const ok = await confirm({
      title: '批量' + label,
      description: notes[action] + ' 将对选中的 ' + rowsToRun.length + ' 张生产订单逐张处理并汇总结果。',
      confirmText: '批量' + label,
      danger: action === 'close',
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        if (action === 'complete') {
          const remaining = Math.round((Number(row.qty) - Number(row.completed_qty)) * 100) / 100
          await api.post('/production/work-orders/' + row.id + '/complete', { qty: remaining, date: today() })
        } else {
          await api.post('/production/work-orders/' + row.id + '/' + action)
        }
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量' + label + '完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量' + label + '失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    detailQuery.reload()
    listQuery.reload()
    return true
  }

  // 批量动作与行动作同口径：按每行状态、权限、期间、待领量与未完工数量过滤，不满足条件的行不进入批量队列。
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    const planned = list.filter((row) => allow({ statuses: ['planned'] }, row))
    const issueable = list.filter((row) => allow({
      statuses: ['released', 'in_progress'],
      when: (item) => pendingIssueOf(item) > 0.004,
    }, row))
    const completable = list.filter((row) => allow({
      statuses: ['released', 'in_progress', 'completed'],
      when: (item) => remainingCompleteOf(item) > 0.004,
    }, row))
    const closeable = list.filter((row) => allow({ statuses: ['released', 'in_progress', 'completed'] }, row))
    const items = []
    if (planned.length) items.push({ key: 'release', label: '批量下达 (' + planned.length + ')', onClick: async () => { if (await batchAction('release', planned, '下达')) helpers.clear() } })
    if (issueable.length) items.push({ key: 'issue', label: '批量领料 (' + issueable.length + ')', onClick: async () => { if (await batchAction('issue', issueable, '领料')) helpers.clear() } })
    if (issueable.length) items.push({ key: 'backflush', label: '批量倒冲领料 (' + issueable.length + ')', onClick: async () => { if (await batchAction('backflush', issueable, '倒冲领料')) helpers.clear() } })
    if (completable.length) items.push({ key: 'complete', label: '批量完工 (' + completable.length + ')', onClick: async () => { if (await batchAction('complete', completable, '完工入库')) helpers.clear() } })
    if (closeable.length) items.push({ key: 'close', label: '批量关闭 (' + closeable.length + ')', danger: true, onClick: async () => { if (await batchAction('close', closeable, '关闭')) helpers.clear() } })
    return items
  }

  // 成本卡入口：把工单与期间交给「工单成本」页，跳转后由该页读取一次定位目标并打开详情。
  const openCostCard = (row) => {
    if (!row) return
    try {
      window.localStorage.setItem('planb-erp.work-order-cost.focus', JSON.stringify({
        id: Number(row.id), period: row.period || '', at: Date.now(),
      }))
    } catch {
      // 本地存储不可用时只做页面跳转，不阻塞操作
    }
    setDetailId(0)
    navigate('work-order-costs')
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的生产订单', 'warning'); return }
    downloadCsv('生产订单-' + defaultDateOf(currentPeriod) + '.csv',
      ['工单号', '日期', '期间', '成品编码', '成品名称', 'BOM', '计划数量', '完工数量', '计划开工', '计划完工', '车间', '优先级', '状态'],
      rows.map((row) => [
        row.number, row.date, row.period, row.material_code || '', row.material_name || '', row.bom_code || '',
        row.qty, row.completed_qty, row.plan_start || '', row.plan_end || '', row.workshop || '',
        PRIORITY_LABELS[row.priority] || row.priority || '', statusLabel(row.status),
      ]))
    toast('已导出 ' + rows.length + ' 张生产订单', 'success')
  }

  // 列表行待领 / 待倒冲用料数量与未完工数量：与宿主领料、倒冲、完工校验同口径
  const pendingIssueOf = (row) => Number(row && row.pending_issue_qty) || 0
  const remainingCompleteOf = (row) => Math.max(0, Number(row && row.qty) - Number(row && row.completed_qty))

  const columns = [
    { key: 'number', title: '工单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '下单日期', width: 96, render: (row) => date(row.date) },
    { key: 'product', title: '成品', width: 210, render: (row) => <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span> },
    { key: 'bom_code', title: 'BOM', width: 128, render: (row) => row.bom_code || <span className="erp-dim">—</span> },
    { key: 'qty', title: '计划数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
    { key: 'completed_qty', title: '完工数量', width: 96, align: 'right', render: (row) => qty(row.completed_qty) },
    {
      key: 'progress', title: '完工进度', width: 138,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ flex: 1 }}><Progress value={row.progress} tone={Number(row.progress) >= 100 ? 'success' : undefined} /></div>
          <span className="erp-small erp-num" style={{ color: 'var(--ink-3)' }}>{Number(row.progress || 0).toFixed(0)}%</span>
        </div>
      ),
    },
    { key: 'workshop', title: '车间', width: 130, render: (row) => row.workshop || <span className="erp-dim">—</span> },
    { key: 'priority', title: '优先级', width: 76, render: (row) => (row.priority === 'high' || row.priority === 'urgent' ? <Badge tone="amber">{PRIORITY_LABELS[row.priority]}</Badge> : <Badge tone="neutral">{PRIORITY_LABELS[row.priority] || '普通'}</Badge>) },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 168, align: 'center',
      render: (row) => {
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'print', icon: 'printer', label: '打印', onClick: () => setPrintId(row.id) },
        ]
        if (allow({ statuses: ['planned'] }, row)) {
          items.push({ key: 'release', icon: 'send', label: '下达工单', onClick: () => runAction(row, 'release') })
        }
        if (allow({ statuses: ['released', 'in_progress'], when: (item) => pendingIssueOf(item) > 0.004 }, row)) {
          items.push({ key: 'issue', icon: 'package', label: '生产领料', onClick: () => runAction(row, 'issue') })
          items.push({ key: 'backflush', icon: 'rotate-ccw', label: '倒冲领料', onClick: () => openBackflush(row) })
        }
        if (allow({
          statuses: ['released', 'in_progress', 'completed'],
          when: (item) => remainingCompleteOf(item) > 0.004,
        }, row)) {
          items.push({ key: 'complete', icon: 'check-circle', label: '完工入库', onClick: () => openComplete(row) })
        }
        if (allow({ statuses: ['released', 'in_progress', 'completed'] }, row)) {
          items.push({ key: 'close', icon: 'lock', label: '关闭工单', onClick: () => runAction(row, 'close') })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailMaterials = detail && Array.isArray(detail.materials) ? detail.materials : []
  const detailOperations = detail && Array.isArray(detail.operations) ? detail.operations : []
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false
  // 报工/过站把工序全部做完时工单可能已变为 completed，但成品尚未入库；
  // 与宿主 completeWorkOrder 的 operationsFinished 规则对齐，仍允许继续完工入库。
  const completedPendingReceipt = Boolean(detailRow && detailRow.status === 'completed' &&
    Number(detailRow.qty) - Number(detailRow.completed_qty) > 0.004)
  const canRelease = Boolean(detailRow && allow({ statuses: ['planned'] }, detailRow))
  const canIssue = Boolean(detailRow && allow({
    statuses: ['released', 'in_progress'],
    when: () => detailMaterials.some((line) => round2(Number(line.required_qty) - Number(line.issued_qty)) > 0.004),
  }, detailRow))
  const canBackflush = canIssue
  const canReturn = Boolean(detailRow && allow({ statuses: ['released', 'in_progress'] }, detailRow) &&
    detailMaterials.some((row) => Number(row.issued_qty) > 0.004))
  const canSupplement = Boolean(detailRow && allow({ statuses: ['released', 'in_progress'] }, detailRow))
  const canComplete = Boolean(detailRow && (allow({
    statuses: ['released', 'in_progress'],
    when: (row) => Number(row.qty) - Number(row.completed_qty) > 0.004,
  }, detailRow) || (completedPendingReceipt && allow({ statuses: ['completed'], when: () => completedPendingReceipt }, detailRow))))
  const canClose = Boolean(detailRow && allow({ statuses: ['released', 'in_progress', 'completed'] }, detailRow))
  // 成品报检只在生效生产阶段（已下达 / 生产中 / 已完工）且未报检待检、未结账、有写权限时显示
  const canReportInspection = Boolean(detailRow && allow({
    statuses: ['released', 'in_progress', 'completed'],
    when: (row) => String(row.inspection_status || 'none') !== 'pending',
  }, detailRow))
  const remainingQty = detailRow ? Math.max(0, Number(detailRow.qty) - Number(detailRow.completed_qty)) : 0
  const issuedAmount = detailMaterials.reduce((sum, row) => sum + Number(row.issued_qty || 0) * Number(row.unit_cost || 0), 0)
  const returnClosed = Boolean(returnForm && returnForm.date) && guard.isClosed(returnForm.date.slice(0, 7))
  const returnTotal = returnForm
    ? returnForm.lines.reduce((sum, line) => sum + (Number(line.qty) > 0 ? Number(line.qty) * Number(line.unit_cost) : 0), 0)
    : 0
  const supplementClosed = Boolean(supplementForm && supplementForm.date) && guard.isClosed(supplementForm.date.slice(0, 7))
  const supplementTotal = supplementForm
    ? supplementForm.lines.reduce((sum, line) => sum + (Number(line.qty) > 0 && Number(line.unit_cost) > 0 ? Number(line.qty) * Number(line.unit_cost) : 0), 0)
    : 0
  const backflushLines = backflushForm && Array.isArray(backflushForm.lines) ? backflushForm.lines : []
  const backflushOperations = useMemo(() => {
    const seen = new Map()
    for (const line of backflushLines) {
      if (seen.has(line.operation_seq)) continue
      seen.set(line.operation_seq, line.operation_seq === 0 ? '通用工序' : '工序 ' + line.operation_seq)
    }
    return Array.from(seen.entries())
      .sort((left, right) => left[0] - right[0])
      .map(([value, label]) => ({ value: String(value), label }))
  }, [backflushLines])
  const backflushVisibleLines = backflushForm && backflushForm.operation !== ''
    ? backflushLines.filter((line) => String(line.operation_seq) === backflushForm.operation)
    : backflushLines
  const backflushSelected = backflushLines.filter((line) => Number(line.qty) > 0)
  const backflushTotalQty = round2(backflushSelected.reduce((sum, line) => round2(sum + Number(line.qty)), 0))
  const backflushTotalAmount = round2(backflushSelected.reduce((sum, line) => round2(sum + Number(line.qty) * Number(line.unit_cost)), 0))
  const backflushClosed = Boolean(backflushForm && backflushForm.date) && guard.isClosed(backflushForm.date.slice(0, 7))

  if (printData) {
    const printRow = printData.row || {}
    const printMaterials = Array.isArray(printData.materials) ? printData.materials : []
    const printOperations = Array.isArray(printData.operations) ? printData.operations : []
    return (
      <PrintSheet
        title="生产工单"
        company={guard.company.name}
        meta={['工单号：' + (printRow.number || ''), '成品：' + (printRow.material_code || '') + ' ' + (printRow.material_name || ''), '计划数量：' + qty(printRow.qty), '计划交期：' + (printRow.plan_end ? date(printRow.plan_end) : '—'), '状态：' + statusLabel(printRow.status)]}
        onClose={() => setPrintData(null)}
      >
        <div className="erp-report-meta" style={{ marginBottom: 8 }}>
          <span>车间：{printRow.workshop || '—'}</span>
          <span>BOM：{printRow.bom_code || '—'}</span>
          <span>计划开工：{printRow.plan_start ? date(printRow.plan_start) : '—'}</span>
          <span>已完成：{qty(printRow.completed_qty)}</span>
          <span>优先级：{PRIORITY_LABELS[printRow.priority] || '普通'}</span>
        </div>
        <div className="erp-small erp-strong" style={{ margin: '10px 0 6px' }}>一、用料清单</div>
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>行</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>规格</th>
              <th>单位</th>
              <th style={{ width: 88 }}>需求数量</th>
              <th style={{ width: 88 }}>已领数量</th>
              <th style={{ width: 96 }}>单位成本</th>
              <th style={{ width: 104 }}>金额</th>
            </tr>
          </thead>
          <tbody>
            {printMaterials.map((row, index) => (
              <tr key={row.id || index}>
                <td style={{ textAlign: 'center' }}>{index + 1}</td>
                <td>{row.code || ''}</td>
                <td>{row.material_name || ''}</td>
                <td>{row.spec || ''}</td>
                <td>{row.unit || ''}</td>
                <td className="is-num">{qty(row.required_qty)}</td>
                <td className="is-num">{qty(row.issued_qty)}</td>
                <td className="is-num">{money(row.unit_cost)}</td>
                <td className="is-num">{money(row.amount)}</td>
              </tr>
            ))}
            <tr className="is-total">
              <td colSpan={8}>材料成本合计</td>
              <td className="is-num">{money(printMaterials.reduce((sum, row) => sum + Number(row.amount || 0), 0))}</td>
            </tr>
          </tbody>
        </table>
        <div className="erp-small erp-strong" style={{ margin: '14px 0 6px' }}>二、工序安排</div>
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 40 }}>序</th>
              <th>工序</th>
              <th>工作中心</th>
              <th style={{ width: 88 }}>计划工时</th>
              <th style={{ width: 88 }}>实际工时</th>
              <th style={{ width: 96 }}>操作员</th>
              <th style={{ width: 88 }}>状态</th>
            </tr>
          </thead>
          <tbody>
            {printOperations.map((row) => (
              <tr key={row.id}>
                <td style={{ textAlign: 'center' }}>{row.seq}</td>
                <td>{row.name}</td>
                <td>{row.work_center || ''}</td>
                <td className="is-num">{qty(row.plan_hours)}</td>
                <td className="is-num">{qty(row.actual_hours)}</td>
                <td>{row.operator || ''}</td>
                <td>{statusLabel(row.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="erp-report-sign"><span>计划员：</span><span>车间主任：</span><span>领料人：</span><span>完工确认：</span></div>
      </PrintSheet>
    )
  }

  return (
    <div>
      <PageHeader
        title="生产订单"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 按 BOM 下达、领料与完工入库'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? <Button icon="plus" variant="primary" onClick={openCreate}>新建生产订单</Button> : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="生产订单" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="factory" foot={<span>筛选范围内工单</span>} />
        <Kpi label="待完工数量" value={listQuery.loading && !listQuery.data ? '—' : qty(plannedQty)} icon="activity" foot={<span>已计划与已下达数量</span>} />
        <Kpi label="累计完工数量" value={listQuery.loading && !listQuery.data ? '—' : qty(completedQty)} icon="check-circle" tone="accent" foot={<span>已完工入库数量</span>} />
        <Kpi label="完工率" value={listQuery.loading && !listQuery.data ? '—' : completeRate.toFixed(1) + '%'} icon="chart-line"
          foot={<Progress value={completeRate} tone={completeRate >= 100 ? 'success' : undefined} />} />
      </div>

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={STATUS_TABS} value={statusTab} onChange={(value) => { setStatusTab(value); setPage(1) }} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索工单号、成品编码或车间" />
            <Select value={workshop} onChange={(event) => changeFilter(setWorkshop)(event.target.value)} options={workshopOptions} placeholder="全部车间" size="sm" />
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
          emptyTitle="没有匹配的生产订单"
          emptyDescription="选择成品与启用的 BOM 下达生产订单，系统会按标准用量展开领料计划。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建生产订单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title="新建生产订单"
        subtitle="选择成品后自动匹配启用的 BOM 并展开用料预览；保存后为已计划状态。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            {canSaveForm ? <Button variant="primary" onClick={save} busy={busy}>保存工单</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />下单日期所在期间已结账，不能新建生产订单。</div> : null}
            {form.material_id && !usableBoms.length ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>
                  该成品在工单日期 {form.date} 没有生效的启用 BOM
                  {ignoredBoms.length ? '：' + ignoredBoms.map((item) => item.bom.code + '（' + EFFECTIVE_LABELS[item.status] + '）').join('、') : ''}
                  。请调整下单日期，或先在「研发 · 物料清单」维护生效区间。
                </span>
              </div>
            ) : null}
            <FormGrid columns={3}>
              <Field label="下单日期" required hint="BOM 生效状态与可用版本按该日期判断"><Input type="date" value={form.date} onChange={(event) => changeDate(event.target.value)} /></Field>
              <Field label="成品" required>
                <Select value={form.material_id} onChange={(event) => changeProduct(event.target.value)} options={productOptions} placeholder={bomsQuery.loading ? '正在读取 BOM…' : '请选择成品'} />
              </Field>
              <Field label="BOM" required hint={usableBoms.length > 1 ? '只列出下单日期生效的版本，默认最新生效版本' : '按成品自动匹配下单日期生效的 BOM'}>
                <Select value={form.bom_id} onChange={(event) => setForm({ ...form, bom_id: event.target.value })} options={bomOptions}
                  placeholder={form.material_id ? (bomOptions.length ? '请选择 BOM' : '该日期没有生效 BOM') : '先选择成品'} />
              </Field>
              <Field label="计划数量" required><Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} inputMode="decimal" /></Field>
              <Field label="计划开工"><Input type="date" value={form.plan_start} onChange={(event) => setForm({ ...form, plan_start: event.target.value })} /></Field>
              <Field label="计划完工"><Input type="date" value={form.plan_end} onChange={(event) => setForm({ ...form, plan_end: event.target.value })} /></Field>
              <Field label="车间"><Input value={form.workshop} onChange={(event) => setForm({ ...form, workshop: event.target.value })} placeholder="如 一号厂房装配线" /></Field>
              <Field label="优先级">
                <Select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} options={PRIORITY_OPTIONS} />
              </Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="生产说明" /></Field>
            </FormGrid>
            {form.bom_id ? (() => {
              const picked = usableBoms.find((item) => String(item.bom.id) === String(form.bom_id))
              if (!picked) return null
              return (
                <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
                  已选 BOM：<b>{picked.bom.code}</b> · 版本 {picked.bom.version || 'A'} · 生效区间 {bomEffectiveRangeOf(picked.bom)} · 状态
                  {' '}<BomEffectiveBadge status={picked.status} />
                </div>
              )
            })() : null}
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">BOM 用料预览</div>
              <div className="erp-small erp-muted">{previewLines.length ? '预计材料成本 ' + money(previewCost) : '选择成品与 BOM 后展开'}</div>
            </div>
            {bomDetailQuery.error ? <ErrorBlock error={bomDetailQuery.error} onRetry={() => bomDetailQuery.reload()} /> : (
              <DataTable
                dense
                rows={previewLines}
                rowKey="id"
                loading={bomDetailQuery.loading}
                columns={[
                  { key: 'material', title: '用料物料', width: 220, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '') },
                  { key: 'spec', title: '规格', width: 150, render: (row) => row.spec || '—' },
                  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
                  { key: 'scrap_rate', title: '损耗率', width: 84, align: 'right', render: (row) => (Number(row.scrap_rate) * 100).toFixed(1) + '%' },
                  { key: 'required_qty', title: '需求数量', width: 104, align: 'right', render: (row) => qty(row.required_qty) },
                  { key: 'unit_cost', title: '单位成本', width: 110, align: 'right', render: (row) => money(row.unit_cost) },
                  { key: 'amount', title: '金额', width: 118, align: 'right', render: (row) => money(row.amount) },
                ]}
                emptyTitle={form.bom_id ? '正在展开用料' : '尚未选择 BOM'}
                emptyDescription={form.bom_id ? '读取 BOM 明细中。' : '先选择成品与 BOM，系统会按计划数量展开标准用料。'}
              />
            )}
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <div style={{ minWidth: 0 }}>
                <span className="erp-small erp-strong">工序排工（{planOperations.length} 道）</span>
                <span className="erp-small erp-muted" style={{ marginLeft: 8 }}>
                  {planHint || (form.material_id ? '选择成品后自动带入启用工艺流程的工序。' : '先选择成品，系统自动匹配启用的工艺流程。')}
                </span>
              </div>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <Button size="xs" icon="download" onClick={applyRouteOperations} disabled={!routeOfProduct}
                  title={routeOfProduct ? '按工艺流程重新带入工序' : '该成品没有启用的工艺流程'}>从工艺路线带入</Button>
                <Button size="xs" icon="plus" onClick={addPlanOperation}>添加工序</Button>
              </span>
            </div>
            {masterQuery.error ? <ErrorBlock error={masterQuery.error} onRetry={() => masterQuery.reload()} /> : (
              <div className="erp-table-wrap">
                <div className="erp-table-scroll">
                  <table className="erp-voucher-lines">
                    <thead>
                      <tr>
                        <th style={{ width: 52 }}>序号</th>
                        <th style={{ width: 176 }}>工序名称</th>
                        <th style={{ width: 156 }}>工作中心</th>
                        <th style={{ width: 96 }}>计划工时</th>
                        <th style={{ width: 96 }}>计件工价</th>
                        <th style={{ width: 40 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {planOperations.length ? planOperations.map((line) => (
                        <tr key={line.key}>
                          <td><Input size="sm" className="is-num" type="number" value={line.seq} onChange={(event) => updatePlanOperation(line.key, { seq: event.target.value })} ariaLabel="工序序号" min="1" step="1" /></td>
                          <td><Input size="sm" value={line.name} onChange={(event) => updatePlanOperation(line.key, { name: event.target.value })} ariaLabel="工序名称" placeholder="如 钣金下料" /></td>
                          <td>
                            <Select size="sm" value={line.work_center_id} onChange={(event) => updatePlanOperation(line.key, { work_center_id: event.target.value })} options={workCenterOptions} placeholder={workCenters.length ? '选择工作中心' : '先维护工作中心'} ariaLabel="工作中心" />
                          </td>
                          <td><Input size="sm" className="is-num" type="number" value={line.plan_hours} onChange={(event) => updatePlanOperation(line.key, { plan_hours: event.target.value })} ariaLabel="计划工时" min="0" step="0.1" /></td>
                          <td><Input size="sm" className="is-num" type="number" value={line.piece_rate} onChange={(event) => updatePlanOperation(line.key, { piece_rate: event.target.value })} ariaLabel="计件工价" min="0" step="0.01" /></td>
                          <td style={{ textAlign: 'center' }}>
                            <RowActions items={[{ key: 'delete', icon: 'trash', label: '删除工序', danger: true, onClick: () => removePlanOperation(line.key) }]} />
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-4)', padding: '14px 8px' }}>
                            还没有排工工序；选择成品自动带入，或点「添加工序」手工维护。留空时宿主按该成品的启用工艺流程回退生成工序。
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              工序随工单一并保存（序号 / 名称 / 工作中心 / 计划工时 / 计件工价）；未维护排工行时由宿主按工艺路线回退。
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '生产订单详情'}
        subtitle={detailRow ? (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '') + ' · ' + statusLabel(detailRow.status) : '正在读取工单'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintId(detailRow.id)}>套打打印</Button>
            <Button icon="printer" onClick={() => setPrintData(detail)}>打印工单</Button>
            <Button icon="calculator" onClick={() => openCostCard(detailRow)}>成本卡</Button>
            {canReportInspection ? <Button icon="shield" onClick={() => reportFinishedInspection(detailRow)} title="按工单成品生成成品检验单">成品报检</Button> : null}
            {canIssue ? <Button icon="package" onClick={() => runAction(detailRow, 'issue')}>领料</Button> : null}
            {canBackflush ? <Button icon="rotate-ccw" onClick={() => openBackflush(detailRow)} title="打开倒冲明细：默认全选未领数量，可修改本次数量或按工序筛选">倒冲领料</Button> : null}
            {canBackflush ? <Button icon="rotate-ccw" variant="ghost" onClick={() => runAction(detailRow, 'backflush')} title="一键按全部未领数量倒冲领料（不打开明细）">一键全量倒冲</Button> : null}
            {canReturn ? <Button icon="download" onClick={openReturn}>退料</Button> : null}
            {canSupplement ? <Button icon="plus" onClick={openSupplement}>补料</Button> : null}
            {canComplete ? <Button icon="check-circle" variant="soft" onClick={() => openComplete(detailRow)}>完工入库</Button> : null}
            <Button icon="edit" onClick={() => navigate('order-changes')}>变更单</Button>
            {canRelease ? <Button icon="play" variant="primary" onClick={() => runAction(detailRow, 'release')}>下达工单</Button> : null}
            {canClose ? <Button icon="lock" variant="warning" onClick={() => runAction(detailRow, 'close')}>关闭工单</Button> : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取工单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '工单号', value: detailRow.number },
              { label: '下单日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '成品', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
              { label: 'BOM', value: detailRow.bom_code || '—' },
              {
                label: 'BOM 生效状态',
                value: detailRow.bom_effective_status ? (
                  <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    <BomEffectiveBadge status={detailRow.bom_effective_status} />
                    <span className="erp-small erp-muted">按工单日期 {date(detailRow.bom_effective_as_of)}</span>
                  </span>
                ) : '—',
              },
              { label: '计划数量', value: qty(detailRow.qty) },
              { label: '完工数量', value: qty(detailRow.completed_qty) },
              { label: '未完工数量', value: qty(remainingQty) },
              { label: '计划开工 / 完工', value: (detailRow.plan_start ? date(detailRow.plan_start) : '—') + ' ~ ' + (detailRow.plan_end ? date(detailRow.plan_end) : '—') },
              { label: '实际开工 / 完工', value: (detailRow.actual_start ? date(detailRow.actual_start) : '—') + ' ~ ' + (detailRow.actual_end ? date(detailRow.actual_end) : '—') },
              { label: '车间', value: detailRow.workshop || '—' },
              { label: '优先级', value: PRIORITY_LABELS[detailRow.priority] || detailRow.priority || '普通' },
              { label: '单位材料成本', value: money(detailRow.unit_cost) },
              { label: '已领料金额', value: money(issuedAmount) },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '检验状态', value: <InspectionStatusBadge status={detailRow.inspection_status} /> },
            ]} />
            <div style={{ margin: '12px 0 4px' }} className="erp-row is-between">
              <span className="erp-small erp-strong">完工进度</span>
              <span className="erp-small erp-num">{Number(detailRow.progress || 0).toFixed(1)}%</span>
            </div>
            <Progress value={detailRow.progress} tone={Number(detailRow.progress) >= 100 ? 'success' : undefined} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>用料明细（{detailMaterials.length} 行）</div>
            <DataTable dense rows={detailMaterials} rowKey="id" columns={MATERIAL_COLUMNS} loading={false}
              summary={[{ label: '预计材料成本', value: money(detailMaterials.reduce((sum, row) => sum + Number(row.amount || 0), 0)) }]} />
            <div className="erp-small erp-strong" style={{ margin: '12px 0 6px' }}>工序与过站（{detailOperations.length} 道）</div>
            <DataTable dense rows={detailOperations} rowKey="id" columns={OPERATION_COLUMNS} loading={false} />
            {detailClosed ? <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{detailRow.period} 期间已结账，该工单只读。</div> : null}
          </>
        ) : <ErrorBlock error="未返回工单数据" />}
      </Drawer>

      <Drawer
        open={Boolean(returnForm)}
        width="wide"
        title="生产退料"
        subtitle={returnForm ? returnForm.number + ' · 把已领用料退回仓库，冲减已领数量并生成材料成本冲减凭证' : '生产退料'}
        onClose={() => { if (!returnBusy) { setReturnForm(null); setReturnError('') } }}
        footer={returnForm ? (
          <>
            <Button variant="ghost" onClick={() => { setReturnForm(null); setReturnError('') }} disabled={returnBusy}>取消</Button>
            <Button variant="primary" onClick={submitReturn} busy={returnBusy} disabled={returnClosed}>确认退料</Button>
          </>
        ) : null}
      >
        {returnForm ? (
          <>
            {returnError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{returnError}</div> : null}
            {returnClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />退料日期所在期间已结账，不能办理退料。</div> : null}
            <FormGrid columns={3}>
              <Field label="退料日期" required><Input type="date" value={returnForm.date} onChange={(event) => setReturnForm({ ...returnForm, date: event.target.value })} /></Field>
              <Field label="退回仓库" hint="留空按物料默认仓退回"><Select value={returnForm.warehouse_id} onChange={(event) => setReturnForm({ ...returnForm, warehouse_id: event.target.value })} options={warehouseOptions} placeholder="物料默认仓" /></Field>
              <Field label="备注"><Input value={returnForm.remark} onChange={(event) => setReturnForm({ ...returnForm, remark: event.target.value })} placeholder="退料原因，如余料退回" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 2 }}>
              <span className="erp-small erp-strong">可退物料（{returnForm.lines.length} 行）</span>
              <span className="erp-small erp-muted">退料成本按退回仓库当前加权平均价，预计退回成本 {money(returnTotal)}</span>
            </div>
            <LinesTable
              lines={returnForm.lines}
              columns={[
                { kind: 'calc', key: 'material', title: '退料物料', width: 220, render: (line) => <span><span className="erp-strong">{line.code}</span> {line.material_name}</span> },
                { kind: 'calc', key: 'spec', title: '规格', width: 140, render: (line) => (line.spec ? <span className="erp-muted">{line.spec}</span> : <span className="erp-dim">—</span>) },
                { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line) => line.unit || '—' },
                { kind: 'calc', key: 'issued_qty', title: '已领数量', width: 104, align: 'right', render: (line) => qty(line.issued_qty) },
                { kind: 'number', key: 'qty', title: '本次退料数量', width: 128, min: 0, step: '0.01' },
                { kind: 'calc', key: 'unit_cost', title: '参考单位成本', width: 118, align: 'right', render: (line) => money(line.unit_cost) },
                { kind: 'calc', key: 'amount', title: '预计退回成本', width: 128, align: 'right', render: (line) => <b className="erp-num">{money(Number(line.qty) > 0 ? Number(line.qty) * Number(line.unit_cost) : 0)}</b> },
              ]}
              materials={[]}
              canAdd={false}
              canRemove={false}
              disabled={returnClosed}
              emptyHint="该工单还没有已领用料，不能退料。"
              footer={<LinesTotal items={[{ label: '预计退回成本合计', value: money(returnTotal) }]} />}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              退料按退回仓库当前库存均价入库并冲减直接材料（借 1403 原材料 / 贷 5001 直接材料）；数量留空的行不参与退料。
            </div>
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={Boolean(supplementForm)}
        width="wide"
        title="生产补料"
        subtitle={supplementForm ? supplementForm.number + ' · 追加用料需求，不改变已领数量，也不生成凭证' : '生产补料'}
        onClose={() => { if (!supplementBusy) { setSupplementForm(null); setSupplementError('') } }}
        footer={supplementForm ? (
          <>
            <Button variant="ghost" onClick={() => { setSupplementForm(null); setSupplementError('') }} disabled={supplementBusy}>取消</Button>
            <Button variant="primary" onClick={submitSupplement} busy={supplementBusy} disabled={supplementClosed}>保存补料</Button>
          </>
        ) : null}
      >
        {supplementForm ? (
          <>
            {supplementError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{supplementError}</div> : null}
            {supplementClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />补料日期所在期间已结账，不能办理补料。</div> : null}
            <FormGrid columns={3}>
              <Field label="补料日期" required><Input type="date" value={supplementForm.date} onChange={(event) => setSupplementForm({ ...supplementForm, date: event.target.value })} /></Field>
              <Field label="备注" span={2}><Input value={supplementForm.remark} onChange={(event) => setSupplementForm({ ...supplementForm, remark: event.target.value })} placeholder="补料原因，如不良补投、工艺追加" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 2 }}>
              <span className="erp-small erp-strong">补料明细（{supplementForm.lines.length} 行）</span>
              <span className="erp-small erp-muted">已有物料累加需求数量，新物料插入工单用料；预计金额 {money(supplementTotal)}</span>
            </div>
            <LinesTable
              lines={supplementForm.lines}
              columns={[
                { kind: 'material', title: '补料物料', width: 220 },
                { kind: 'calc', key: 'spec', title: '规格', width: 140, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
                { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
                { kind: 'number', key: 'qty', title: '补料数量', width: 110, min: 0, step: '0.01' },
                { kind: 'number', key: 'unit_cost', title: '预计单价', width: 116, min: 0, step: '0.01' },
                { kind: 'calc', key: 'amount', title: '预计金额', width: 116, align: 'right', render: (line) => (Number(line.unit_cost) > 0 ? <b className="erp-num">{money(Number(line.qty) * Number(line.unit_cost))}</b> : <span className="erp-dim">—</span>) },
              ]}
              materials={lookups.materials}
              disabled={supplementClosed}
              addLabel="添加补料行"
              addPatch={{ qty: '1', unit_cost: '' }}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              预计单价留空时由服务端按库存均价、无库存价时按物料参考进价确定；补料只登记需求，需再执行领料才会出库并归集直接材料成本。
            </div>
          </>
        ) : null}
      </Drawer>

      <Modal
        open={Boolean(completeTarget)}
        title="完工入库"
        size="sm"
        onClose={() => { if (!completeBusy) setCompleteTarget(null) }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setCompleteTarget(null)} disabled={completeBusy}>取消</Button>
            <Button variant="primary" onClick={submitComplete} busy={completeBusy}>确认完工</Button>
          </>
        )}
      >
        {completeTarget ? (
          <>
            {completeError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{completeError}</div> : null}
            <FormGrid columns={1}>
              <Field label="完工数量" required hint={'未完工数量 ' + qty(Math.max(0, Number(completeTarget.qty) - Number(completeTarget.completed_qty)))}>
                <Input type="number" value={completeQty} onChange={(event) => setCompleteQty(event.target.value)} inputMode="decimal" />
              </Field>
            </FormGrid>
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              完工数量按 BOM 单位材料成本结转库存商品，并冲减生产成本；入库仓库取成品默认仓。
            </div>
          </>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(backflushTarget)}
        size="xl"
        title={backflushTarget ? '倒冲领料 · ' + backflushTarget.number : '倒冲领料'}
        onClose={closeBackflush}
        footer={backflushForm ? (
          <>
            <Button variant="ghost" onClick={closeBackflush} disabled={backflushBusy}>取消</Button>
            <Button icon="rotate-ccw" onClick={runBackflushAll} disabled={backflushBusy} title="不按明细，一键倒冲全部未领数量">
              一键全量倒冲
            </Button>
            <Button variant="primary" onClick={submitBackflush} busy={backflushBusy}
              disabled={backflushClosed || backflushSelected.length === 0}>
              确认倒冲（{backflushSelected.length} 行）
            </Button>
          </>
        ) : <Button variant="ghost" onClick={closeBackflush}>关闭</Button>}
      >
        {backflushError && !backflushForm ? (
          <ErrorBlock error={backflushError}
            onRetry={() => { const target = backflushTarget; if (target) openBackflush(target) }} />
        ) : backflushLoading ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取工单用料…</div>
        ) : backflushForm ? (
          <>
            {backflushError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{backflushError}</div> : null}
            {backflushClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />倒冲日期所在期间已结账，不能办理倒冲领料。</div> : null}
            <FormGrid columns={3}>
              <Field label="倒冲日期" required hint="按该日期所在期间校验结账并记账">
                <Input type="date" value={backflushForm.date}
                  onChange={(event) => setBackflushForm({ ...backflushForm, date: event.target.value })} />
              </Field>
              <Field label="出库仓库" hint="留空按物料默认仓出库">
                <Select value={backflushForm.warehouse_id}
                  onChange={(event) => setBackflushForm({ ...backflushForm, warehouse_id: event.target.value })}
                  options={warehouseOptions} placeholder="物料默认仓" />
              </Field>
              <Field label="工序过滤" hint="切换过滤会按当前工序重新回填数量；选「全部工序」恢复全部未领">
                <Select value={backflushForm.operation}
                  onChange={(event) => changeBackflushOperation(event.target.value)}
                  options={[{ value: '', label: '全部工序' }, ...backflushOperations]} placeholder="全部工序" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 2 }}>
              <span className="erp-small erp-strong">
                工单用料（{backflushVisibleLines.length} 行，已填数量 {backflushSelected.length} 行）
              </span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <Button size="xs" onClick={() => selectBackflushLines('all')} disabled={backflushClosed}>全选未领</Button>
                <Button size="xs" onClick={() => selectBackflushLines('operation')}
                  disabled={backflushClosed || backflushForm.operation === ''}>全选当前工序</Button>
                <Button size="xs" variant="ghost" onClick={clearBackflushLines} disabled={backflushClosed}>清空数量</Button>
              </span>
            </div>
            <LinesTable
              lines={backflushVisibleLines}
              columns={BACKFLUSH_COLUMNS}
              materials={[]}
              canAdd={false}
              canRemove={false}
              disabled={backflushClosed}
              onChange={changeBackflushLines}
              emptyHint={backflushForm.operation === '' ? '该工单还没有用料明细。' : '当前工序没有用料，请切换工序过滤或选择全部工序。'}
              footer={(
                <LinesTotal items={[
                  { label: '本次倒冲数量', value: qty(backflushTotalQty) },
                  { label: '预计倒冲金额', value: money(backflushTotalAmount) },
                ]} />
              )}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              默认按未领数量全选并回填本次数量，可逐行修改；切换工序过滤会清空其他工序数量并回填当前工序未领数量，便于按工序倒冲。
              数量留空的行不参与倒冲，只提交数量大于零的行。
              出库成本按仓库当前加权平均价、缺料时按工单用料单价记账并允许负库存；确认后按本次数量冲减未领数量并生成
              「借 5001 直接材料 / 贷 1403 原材料」凭证。
            </div>
          </>
        ) : <ErrorBlock error="未返回工单用料" />}
      </Modal>

      <DocumentPrintModal
        open={printId > 0}
        type="work_order"
        id={printId}
        onClose={() => setPrintId(0)}
      />
    </div>
  )
}
