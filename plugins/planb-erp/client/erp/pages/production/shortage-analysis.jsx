/**
 * 缺料分析：销售订单 / 生产工单 → 多级 BOM 毛需求 → 净需求冲减 → 计划订单清单。
 *
 * 分析调用宿主 POST /production/shortage-analysis，可切换多级展开（默认开）与最大层级（默认 5）；
 * 缺口表按「需求 / 库存 / 在途 / 净需求 / 计划订单 / 供应方式」展示毛需求与净需求差异：
 * 宿主先汇总各物料毛需求，再用库存 + 在途抵扣得到净需求，自制件按净需求逐层展开子件并保留
 * 计划行，采购件进入采购建议。缺口行按供应方式（make 自制 / buy 采购）分别生成生产工单
 * （POST /production/work-orders）与采购申请草稿（POST /purchase/requisitions），本页不新增
 * 宿主接口；生成数量沿用 suggested_order_qty（等于净需求），不会按毛需求多下单。自制行逐行生成
 * 工单并用本地状态记下已生成的工单号，避免重复生成；采购申请沿用原批量生成流程，只提交采购行，
 * 缺口行仍可调整本单采购数量（不超过净需求）。
 */
import React, { useMemo, useState } from 'react'
import { api, describeError } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, Checkbox, DataTable, Drawer, EmptyState, ErrorBlock, Field, FormGrid, Input,
  PageHeader, SearchInput, Segmented, Select, StatusBadge, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel, qty, today } from '../../format.js'
import { defaultDateOf, labelOptions, round2, useLookups, usePeriodGuard } from '../supply/kit.jsx'

const TYPE_OPTIONS = [
  { value: 'sales_order', label: '销售订单' },
  { value: 'work_order', label: '生产工单' },
]

const WORK_ORDER_REMARK = '缺料计划生成'

/** 建议下单数量：宿主回传 suggested_order_qty（等于净需求），旧宿主没有该字段时退回缺口数量。 */
export function suggestedQtyOf(row) {
  const value = row && row.suggested_order_qty !== undefined && row.suggested_order_qty !== null
    ? row.suggested_order_qty
    : (row ? row.shortage_qty : 0)
  return round2(value)
}

/** 净需求数量：宿主回传 net_requirement_qty，旧宿主没有该字段时退回缺口数量。 */
export function netRequirementQtyOf(row) {
  if (row && row.net_requirement_qty !== undefined && row.net_requirement_qty !== null) {
    return round2(row.net_requirement_qty)
  }
  return round2(row ? row.shortage_qty : 0)
}

/** 计划订单数量：宿主回传 planned_qty（等于净需求），旧宿主没有该字段时按建议下单数量展示。 */
export function plannedQtyOf(row) {
  if (row && row.planned_qty !== undefined && row.planned_qty !== null) return round2(row.planned_qty)
  return suggestedQtyOf(row)
}

/** 计划订单量合计：summary.planned_order_qty；旧宿主没有该字段时退回净需求合计。 */
export function plannedOrderQtyOf(summary) {
  const value = summary && summary.planned_order_qty !== undefined && summary.planned_order_qty !== null
    ? summary.planned_order_qty
    : (summary ? summary.shortage_qty : 0)
  return round2(value)
}

/**
 * 把勾选的缺口行拆成可执行建议：自制行生成生产工单（本次已生成过的跳过，防重复点击），
 * 采购行进入采购申请；供应方式缺失（旧宿主）按采购处理，保持原采购申请流程可用。
 */
export function planRowsOf(rows, checkedIds, generated = {}) {
  const checked = new Set((Array.isArray(checkedIds) ? checkedIds : []).map(String))
  const checkedRows = (Array.isArray(rows) ? rows : []).filter((row) => checked.has(String(row.material_id)))
  const makeRows = checkedRows.filter((row) => row.supply_type === 'make')
  const generatedMap = generated && typeof generated === 'object' ? generated : {}
  return {
    checkedRows,
    makeRows,
    workOrderRows: makeRows.filter((row) => !generatedMap[String(row.material_id)]),
    buyRows: checkedRows.filter((row) => row.supply_type !== 'make'),
  }
}

/** 缺料计划生成生产工单的请求体：数量取建议下单数量，计划完工日取需求日期，BOM 取建议 BOM。 */
export function workOrderBodyOf(row, dateText) {
  return {
    material_id: Number(row.material_id),
    qty: suggestedQtyOf(row),
    date: dateText,
    plan_end: row.due_date || undefined,
    bom_id: row.bom_id ? Number(row.bom_id) : undefined,
    remark: WORK_ORDER_REMARK,
  }
}

const DEMAND_COLUMNS = [
  { key: 'material', title: '物料', width: 200, render: (row) => (row.code ? row.code + ' ' : '') + row.name },
  { key: 'spec', title: '规格', width: 130, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '采购数量', width: 92, align: 'right', render: (row) => qty(row.qty) },
  { key: 'price', title: '单价', width: 96, align: 'right', render: (row) => money(row.price) },
  { key: 'amount', title: '金额', width: 104, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
]

function stopClick(event) {
  event.stopPropagation()
}

export default function ShortageAnalysisPage() {
  const { toast, navigate, currentUser } = useErp()
  const guard = usePeriodGuard()
  // 生成生产工单 / 生成采购申请属于写操作：仅业务写权限且当前期间未结账时显示；
  // 缺料分析本身与结果查看、导出保持只读，不受影响。
  const { allow, canWrite } = useActionGate({ closedOf: () => guard.currentClosed })
  const canGenerate = allow({})
  const lookups = useLookups({ departments: true })

  const [type, setType] = useState('sales_order')
  // 多级展开参数只在点「分析缺料」时提交；结果区按宿主回传的 multi_level/max_level 展示本次口径。
  const [multiLevel, setMultiLevel] = useState(true)
  const [maxLevel, setMaxLevel] = useState('5')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [selectedIds, setSelectedIds] = useState([])
  const [analysisData, setAnalysisData] = useState(null)
  const [analysisError, setAnalysisError] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [checkedMaterialIds, setCheckedMaterialIds] = useState([])
  const [purchaseQty, setPurchaseQty] = useState({})
  // 已生成工单的物料 → 工单号：只存在本页状态里，用于标记行并阻止重复生成。
  const [generatedWorkOrders, setGeneratedWorkOrders] = useState({})
  const [generatingWorkOrders, setGeneratingWorkOrders] = useState(false)
  const [createdRequisition, setCreatedRequisition] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerError, setDrawerError] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(null)

  const sourcesQuery = useQuery('/production/shortage-sources', { type, q: search })
  const candidates = (sourcesQuery.data && Array.isArray(sourcesQuery.data.rows)) ? sourcesQuery.data.rows : []
  const selectedSet = useMemo(() => new Set(selectedIds.map(String)), [selectedIds])
  const resultRows = (analysisData && Array.isArray(analysisData.rows)) ? analysisData.rows : []
  const checkedSet = useMemo(() => new Set(checkedMaterialIds.map(String)), [checkedMaterialIds])

  const bomSelections = (analysisData && Array.isArray(analysisData.bom_selections)) ? analysisData.bom_selections : []
  const bomSelectionLabel = (item) => item.bom_code + ' v' + (item.version || 'A') +
    '（' + (item.material_name || '—') + '，' +
    (item.effective_from ? date(item.effective_from) + ' 起' : '未设置生效日期') +
    (item.effective_to ? ' 至 ' + date(item.effective_to) : '') + '）'
  const departmentOptions = useMemo(
    () => labelOptions(lookups.departments, (row) => (row.code ? row.code + ' ' : '') + row.name),
    [lookups.departments],
  )

  const candidateIds = candidates.map((row) => Number(row.id))
  const allCandidatesChecked = candidateIds.length > 0 && candidateIds.every((id) => selectedSet.has(String(id)))
  const allResultChecked = resultRows.length > 0 && resultRows.every((row) => checkedSet.has(String(row.material_id)))

  const makeRows = resultRows.filter((row) => row.supply_type === 'make')
  const buyRows = resultRows.filter((row) => row.supply_type !== 'make')
  const selectedPlan = planRowsOf(resultRows, checkedMaterialIds, generatedWorkOrders)
  const allMakeChecked = makeRows.length > 0 && makeRows.every((row) => checkedSet.has(String(row.material_id)))
  const allBuyChecked = buyRows.length > 0 && buyRows.every((row) => checkedSet.has(String(row.material_id)))

  // 采购申请只提交采购行：自制行缺失 BOM 或已转生产工单时不进入请购明细。
  const demandLines = selectedPlan.buyRows
    .map((row) => {
      const raw = purchaseQty[String(row.material_id)]
      const value = raw === undefined || raw === '' ? 0 : Number(raw)
      const lineQty = Number.isFinite(value) ? value : 0
      const price = Number(row.last_price) || 0
      return {
        material_id: row.material_id, code: row.code, name: row.name, spec: row.spec, unit: row.unit,
        shortage_qty: netRequirementQtyOf(row), price, qty: lineQty, amount: round2(lineQty * price),
      }
    })
  const demandAmount = round2(demandLines.reduce((sum, line) => round2(sum + line.amount), 0))
  const demandQuantity = round2(demandLines.reduce((sum, line) => round2(sum + line.qty), 0))

  const changeType = (value) => {
    setType(value)
    setSelectedIds([])
    setAnalysisData(null)
    setAnalysisError('')
    setCheckedMaterialIds([])
    setPurchaseQty({})
    setGeneratedWorkOrders({})
    setCreatedRequisition('')
  }

  const toggleCandidate = (row, checked) => {
    const id = Number(row.id)
    setSelectedIds((previous) => (checked
      ? (previous.includes(id) ? previous : [...previous, id])
      : previous.filter((item) => Number(item) !== id)))
  }

  const toggleCandidatesAll = (checked) => {
    setSelectedIds((previous) => {
      const current = new Set(previous.map(Number))
      if (checked) {
        for (const id of candidateIds) current.add(id)
      } else {
        for (const id of candidateIds) current.delete(id)
      }
      return Array.from(current)
    })
  }

  const toggleResultRow = (row, checked) => {
    const id = Number(row.material_id)
    setCheckedMaterialIds((previous) => (checked
      ? (previous.includes(id) ? previous : [...previous, id])
      : previous.filter((item) => Number(item) !== id)))
  }

  const toggleResultAll = (checked) => {
    setCheckedMaterialIds(checked ? resultRows.map((row) => Number(row.material_id)) : [])
  }

  /** 按供应方式分组全选：只增删本组物料，不影响另一组已勾选的行。 */
  const toggleSupplyAll = (rows, checked) => {
    setCheckedMaterialIds((previous) => {
      const current = new Set(previous.map(Number))
      for (const row of rows) {
        const id = Number(row.material_id)
        if (checked) current.add(id)
        else current.delete(id)
      }
      return Array.from(current)
    })
  }

  /** 最大展开层级限制在 1-10，与宿主校验一致；留空时分析按默认 5 提交。 */
  const updateMaxLevel = (value) => {
    let next = value
    if (next !== '') {
      const number = Number(next)
      if (!Number.isFinite(number)) next = ''
      else if (number < 1) next = '1'
      else if (number > 10) next = '10'
    }
    setMaxLevel(next)
  }

  const updatePurchaseQty = (row, value) => {
    const limit = netRequirementQtyOf(row)
    let next = value
    if (next !== '') {
      const number = Number(next)
      if (!Number.isFinite(number)) next = ''
      else if (number < 0) next = '0'
      else if (number > limit) next = String(limit)
    }
    setPurchaseQty((previous) => ({ ...previous, [String(row.material_id)]: next }))
  }

  const runAnalysis = async () => {
    if (!selectedIds.length) {
      toast('请先选择至少一张销售订单或生产工单', 'warning')
      return
    }
    setAnalyzing(true)
    setAnalysisError('')
    setCreatedRequisition('')
    try {
      const levelLimit = Math.min(10, Math.max(1, Math.round(Number(maxLevel) || 5)))
      const body = { type, ids: selectedIds.map(Number), multi_level: multiLevel }
      if (multiLevel) body.max_level = levelLimit
      const data = await api.post('/production/shortage-analysis', body)
      const rows = (data && Array.isArray(data.rows)) ? data.rows : []
      setAnalysisData({ ...data, rows })
      setCheckedMaterialIds(rows.map((row) => Number(row.material_id)))
      setPurchaseQty(Object.fromEntries(rows.map((row) => [String(row.material_id), String(suggestedQtyOf(row))])))
    } catch (error) {
      setAnalysisData(null)
      setCheckedMaterialIds([])
      setPurchaseQty({})
      setAnalysisError(describeError(error) || '缺料分析失败，请重试')
    } finally {
      setAnalyzing(false)
    }
  }

  /**
   * 自制缺口行逐行生成生产工单：数量取建议下单数量，计划完工日取需求日期，
   * 成功后把工单号记到本地状态，已生成的行不再允许重复生成；失败按行汇总提示。
   */
  const generateWorkOrders = async () => {
    if (!selectedPlan.workOrderRows.length) {
      toast(selectedPlan.makeRows.length ? '所选自制缺口行都已生成生产工单' : '请先勾选要生成工单的自制缺口行', 'warning')
      return
    }
    if (guard.currentClosed) {
      toast('当前期间 ' + guard.currentPeriod + ' 已结账，不能生成生产工单', 'warning')
      return
    }
    setGeneratingWorkOrders(true)
    const created = []
    const failures = []
    for (const row of selectedPlan.workOrderRows.slice()) {
      try {
        const result = await api.post('/production/work-orders', workOrderBodyOf(row, today()))
        const number = result && result.row && result.row.number ? result.row.number : ''
        created.push(number || '#' + row.material_id)
        setGeneratedWorkOrders((previous) => ({ ...previous, [String(row.material_id)]: number || '已生成' }))
      } catch (error) {
        failures.push((row.code ? row.code + ' ' : '') + (row.name || '') + '：' + describeError(error))
      }
    }
    setGeneratingWorkOrders(false)
    if (created.length) {
      const createdText = created.length <= 3 ? '：' + created.join('、') : ''
      const failureText = failures.length ? '；失败 ' + failures.length + ' 行：' + failures.slice(0, 2).join('；') : ''
      toast('已生成 ' + created.length + ' 张生产工单' + createdText + failureText, failures.length ? 'warning' : 'success')
    } else if (failures.length) {
      toast('生成生产工单失败：' + failures.slice(0, 2).join('；'), 'danger')
    }
  }

  const openRequisition = () => {
    if (!selectedPlan.buyRows.length) {
      toast(selectedPlan.checkedRows.length ? '所选缺口行都是自制行，请勾选采购行后再生成采购申请' : '请先勾选要请购的采购缺口行', 'warning')
      return
    }
    const zeroLine = demandLines.find((line) => !(line.qty > 0))
    if (zeroLine) {
      toast('物料「' + zeroLine.name + '」的本单采购数量必须大于零', 'warning')
      return
    }
    const overflow = demandLines.find((line) => line.qty > line.shortage_qty + 0.004)
    if (overflow) {
      toast('物料「' + overflow.name + '」的采购数量不能超过缺口 ' + qty(overflow.shortage_qty), 'warning')
      return
    }
    if (guard.currentClosed) {
      toast('当前期间 ' + guard.currentPeriod + ' 已结账，不能生成采购申请草稿', 'warning')
      return
    }
    const dueDates = selectedPlan.buyRows.map((row) => row.due_date).filter(Boolean).sort()
    setForm({
      date: defaultDateOf(guard.currentPeriod),
      applicant: currentUser.display_name || currentUser.username || '',
      department_id: '',
      required_date: dueDates.length ? dueDates[0] : '',
      remark: '',
    })
    setDrawerError('')
    setDrawerOpen(true)
  }

  const closeRequisition = () => {
    if (saving) return
    setDrawerOpen(false)
    setDrawerError('')
  }

  const submitRequisition = async () => {
    if (!form) return
    if (!form.date) { setDrawerError('请选择申请日期。'); return }
    if (!String(form.applicant || '').trim()) { setDrawerError('请填写申请人。'); return }
    if (!demandLines.length) { setDrawerError('没有可请购的采购明细行。'); return }
    if (demandLines.some((line) => !(line.qty > 0))) { setDrawerError('本单采购数量必须大于零。'); return }
    if (demandLines.some((line) => line.qty > line.shortage_qty + 0.004)) { setDrawerError('本单采购数量不能超过缺口数量。'); return }
    setSaving(true)
    setDrawerError('')
    try {
      const result = await api.post('/purchase/requisitions', {
        date: form.date,
        applicant: String(form.applicant).trim(),
        department_id: form.department_id ? Number(form.department_id) : undefined,
        required_date: form.required_date || undefined,
        remark: form.remark || undefined,
        lines: demandLines.map((line) => ({
          material_id: Number(line.material_id), qty: Number(line.qty), price: Number(line.price),
        })),
      })
      const number = (result && result.row && result.row.number) ? result.row.number : ''
      setCreatedRequisition(number)
      setDrawerOpen(false)
      toast('已生成采购申请草稿' + (number ? '：' + number : ''), 'success')
    } catch (error) {
      setDrawerError(error && error.message ? error.message : '生成采购申请失败')
    } finally {
      setSaving(false)
    }
  }

  const pickColumn = (checked, onChange) => ({
    key: 'pick', title: '', width: 44, align: 'center',
    render: (row) => (
      <span onClick={stopClick} style={{ display: 'inline-flex' }}>
        <Checkbox checked={checked(row)} onChange={(value) => onChange(row, value)} />
      </span>
    ),
  })

  const candidateColumns = [
    pickColumn((row) => selectedSet.has(String(row.id)), toggleCandidate),
    type === 'sales_order'
      ? { key: 'number', title: '销售订单', width: 150, render: (row) => <span className="erp-strong">{row.number}</span> }
      : { key: 'number', title: '生产工单', width: 150, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'date', title: '日期', width: 96, render: (row) => date(row.date) },
    type === 'sales_order'
      ? { key: 'party', title: '客户', width: 220, render: (row) => row.party || <span className="erp-dim">—</span> }
      : { key: 'material', title: '成品', width: 220, render: (row) => row.material || <span className="erp-dim">—</span> },
    type === 'sales_order'
      ? { key: 'total', title: '订单金额', width: 120, align: 'right', render: (row) => money(row.total) }
      : { key: 'qty', title: '计划数量', width: 96, align: 'right', render: (row) => qty(row.qty) },
    type === 'sales_order'
      ? { key: 'delivery_date', title: '交货日期', width: 100, optional: true, render: (row) => (row.delivery_date ? date(row.delivery_date) : '—') }
      : { key: 'completed_qty', title: '已完工', width: 90, align: 'right', render: (row) => qty(row.completed_qty) },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
  ]

  const resultColumns = [
    pickColumn((row) => checkedSet.has(String(row.material_id)), toggleResultRow),
    {
      key: 'material', title: '物料', width: 200,
      render: (row) => (
        <div>
          <div className="erp-strong" title={row.bom_path || undefined}>{row.code}</div>
          <div className="erp-small erp-muted" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span>{row.name}</span>
            {row.has_bom === false ? <Badge tone="amber">按成品</Badge> : null}
          </div>
        </div>
      ),
    },
    {
      key: 'level', title: '层级', width: 56, align: 'center',
      render: (row) => {
        const level = Number(row.level)
        if (!Number.isFinite(level)) return <span className="erp-dim">—</span>
        if (level <= 0) return <Badge tone="neutral">成品</Badge>
        return <span className="erp-small" title={'BOM 第 ' + level + ' 层'}>{'L' + level}</span>
      },
    },
    {
      key: 'bom_path', title: 'BOM 路径', width: 236, optional: true,
      render: (row) => {
        const path = row.bom_path
        if (!path) return <span className="erp-dim">—</span>
        return (
          <span
            className="erp-small erp-muted"
            title={path}
            style={{ display: 'inline-block', maxWidth: 228, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' }}
          >
            {path}
          </span>
        )
      },
    },
    { key: 'spec', title: '规格', width: 128, optional: true, render: (row) => row.spec || <span className="erp-dim">—</span> },
    {
      key: 'required_qty', title: '需求', width: 92, align: 'right',
      render: (row) => (
        <span title="毛需求：上层净需求按 BOM 用量与损耗率逐层展开后汇总到本物料">{qty(row.required_qty)}</span>
      ),
    },
    { key: 'stock_qty', title: '库存', width: 84, align: 'right', render: (row) => qty(row.stock_qty) },
    { key: 'in_transit_qty', title: '在途', width: 82, align: 'right', render: (row) => qty(row.in_transit_qty) },
    {
      key: 'net_requirement_qty', title: '净需求', width: 96, align: 'right',
      render: (row) => (
        <b
          className="erp-num"
          style={{ color: 'var(--danger)' }}
          title={'毛需求 ' + qty(row.required_qty) + ' − 可用 ' + qty(row.available_qty) + '（库存 + 在途）'}
        >{qty(netRequirementQtyOf(row))}</b>
      ),
    },
    {
      key: 'planned_qty', title: '计划订单', width: 96, align: 'right',
      render: (row) => (
        <b className="erp-num" title="计划订单量 = 净需求；生成生产工单 / 采购申请沿用该数量，不会按毛需求多下单">
          {qty(plannedQtyOf(row))}
        </b>
      ),
    },
    {
      key: 'supply_type', title: '供应方式', width: 100,
      render: (row) => {
        const generated = generatedWorkOrders[String(row.material_id)]
        if (row.supply_type === 'make') {
          return (
            <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
              <span title={row.bom_code ? '存在启用 BOM ' + row.bom_code + '，按自制建议' : '存在启用 BOM，按自制建议'}>
                <Badge tone="accent">自制</Badge>
              </span>
              {generated ? <span title={'已生成生产工单 ' + generated}><Badge tone="success">已生成</Badge></span> : null}
            </span>
          )
        }
        return <span title="没有启用 BOM，按采购建议"><Badge tone="sky">采购</Badge></span>
      },
    },
    {
      key: 'bom_version', title: '生效 BOM', width: 168, optional: true,
      render: (row) => (row.supply_type === 'make' && row.bom_code
        ? (
          <span className="erp-small" title={'按分析基准日选用的生效 BOM：' + row.bom_code + ' v' + (row.bom_version || 'A')}>
            <b>{row.bom_code}</b> v{row.bom_version || 'A'}
          </span>
        )
        : <span className="erp-dim">—</span>),
    },
    { key: 'due_date', title: '需求日期', width: 100, render: (row) => (row.due_date ? date(row.due_date) : <span className="erp-dim">—</span>) },
    { key: 'supplier_name', title: '建议供应商', width: 170, render: (row) => (row.supplier_name ? row.supplier_name : <span className="erp-dim">未指定</span>) },
    { key: 'last_price', title: '最近价', width: 98, align: 'right', render: (row) => money(row.last_price) },
    {
      key: 'purchase_qty', title: '本单采购', width: 116,
      render: (row) => {
        if (row.supply_type === 'make') return <span className="erp-dim">—</span>
        const disabled = !checkedSet.has(String(row.material_id))
        const value = purchaseQty[String(row.material_id)]
        return (
          <span onClick={stopClick} style={{ display: 'block' }}>
            <Input
              size="sm"
              className="is-num"
              type="number"
              step="0.01"
              min="0"
              max={String(netRequirementQtyOf(row))}
              value={value === undefined ? '' : value}
              onChange={(event) => updatePurchaseQty(row, event.target.value)}
              disabled={disabled}
              ariaLabel={'本单采购数量 ' + row.code}
            />
          </span>
        )
      },
    },
    {
      key: 'amount', title: '金额', width: 108, align: 'right',
      render: (row) => (row.supply_type === 'make'
        ? <span className="erp-dim">—</span>
        : <b className="erp-num">{money(round2((Number(purchaseQty[String(row.material_id)]) || 0) * (Number(row.last_price) || 0)))}</b>),
    },
  ]

  const warningsBox = (analysisData && Array.isArray(analysisData.warnings) && analysisData.warnings.length) ? (
    <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
      <Icon name="info" size={14} />
      <div>
        {analysisData.warnings.map((item, index) => <div key={index}>{item}</div>)}
      </div>
    </div>
  ) : null

  return (
    <div>
      <PageHeader
        title="缺料分析"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(guard.currentPeriod) +
          ' · 销售订单 / 生产工单按多级 BOM 汇总毛需求并按净需求逐层展开（可切回单层），库存与在途抵扣后给出计划订单与采购建议'}
        actions={(
          <>
            <Button icon="layers" onClick={() => navigate('mrp-orders')}>MRP 计划订单</Button>
            <Button icon="refresh" onClick={() => sourcesQuery.reload()}>刷新候选单据</Button>
          </>
        )}
      />

      {!canWrite || guard.currentClosed ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
          <Icon name={guard.currentClosed ? 'lock' : 'info'} size={14} />
          <span>
            {guard.currentClosed
              ? '当前期间 ' + guard.currentPeriod + ' 已结账，只能查看缺料分析结果，不能生成生产工单或采购申请。'
              : '当前账号没有「业务单据」写权限，只能查看缺料分析结果，不能生成生产工单或采购申请。'}
          </span>
        </div>
      ) : null}

      <div className="erp-card" style={{ padding: '8px 10px', marginBottom: 10 }}>
        <Toolbar
          left={(
            <>
              <Segmented options={TYPE_OPTIONS} value={type} onChange={changeType} />
              <SearchInput
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder={type === 'sales_order' ? '搜索订单号、客户' : '搜索工单号、成品或车间'}
              />
              <span className="erp-small erp-muted">候选 {candidates.length} 张</span>
              <span style={{ width: 1, height: 16, background: 'var(--line)' }} />
              <Checkbox checked={multiLevel} onChange={setMultiLevel}>多级展开</Checkbox>
              <span className="erp-small erp-muted" style={{ whiteSpace: 'nowrap' }}>最大层级</span>
              <span style={{ width: 62, display: 'inline-flex' }}>
                <Input
                  size="sm"
                  className="is-num"
                  type="number"
                  min="1"
                  max="10"
                  step="1"
                  value={maxLevel}
                  onChange={(event) => updateMaxLevel(event.target.value)}
                  disabled={!multiLevel}
                  ariaLabel="最大展开层级"
                />
              </span>
            </>
          )}
          right={(
            <>
              <Checkbox checked={allCandidatesChecked} onChange={toggleCandidatesAll}>全选候选</Checkbox>
              <span className="erp-small erp-muted">已选 {selectedIds.length} 张</span>
              <Button variant="primary" icon="search" busy={analyzing} onClick={runAnalysis}>分析缺料</Button>
            </>
          )}
        />
      </div>

      {sourcesQuery.error ? <ErrorBlock error={sourcesQuery.error} onRetry={() => sourcesQuery.reload()} /> : (
        <DataTable
          selectable={false}
          dense
          rows={candidates}
          rowKey="id"
          columns={candidateColumns}
          loading={sourcesQuery.loading}
          maxHeight={250}
          onRowClick={(row) => toggleCandidate(row, !selectedSet.has(String(row.id)))}
          emptyTitle="没有可分析的未完成单据"
          emptyDescription={type === 'sales_order'
            ? '销售订单只有草稿与已确认状态会参与缺料分析，已关闭订单请先确认或新建。'
            : '生产工单只有已计划、已下达与生产中状态会参与缺料分析，已完工/关闭工单不参与。'}
        />
      )}

      <div className="erp-row is-between" style={{ margin: '14px 0 8px' }}>
        <div className="erp-small erp-strong">缺料清单</div>
        {resultRows.length ? (
          <div className="erp-row" style={{ gap: 12 }}>
            <Checkbox checked={allResultChecked} onChange={toggleResultAll}>全选缺口行（{resultRows.length}）</Checkbox>
            <Checkbox checked={allMakeChecked} onChange={(checked) => toggleSupplyAll(makeRows, checked)}>
              全选自制（{makeRows.length}）
            </Checkbox>
            <Checkbox checked={allBuyChecked} onChange={(checked) => toggleSupplyAll(buyRows, checked)}>
              全选采购（{buyRows.length}）
            </Checkbox>
          </div>
        ) : null}
      </div>

      {analysisError ? (
        <ErrorBlock error={analysisError} title="缺料分析失败" onRetry={runAnalysis} />
      ) : analyzing ? (
        <div className="erp-card" style={{ padding: 12 }}>
          <div className="erp-loading"><span className="erp-spinner" />正在按多级 BOM 汇总毛需求、逐层冲减库存与在途采购并生成净需求…</div>
        </div>
      ) : !analysisData ? (
        <div className="erp-card" style={{ padding: '18px 14px' }}>
          <EmptyState
            icon="search"
            title="还没有分析结果"
            description="勾选上方的销售订单或生产工单，点击「分析缺料」查看物料毛需求、库存、在途、净需求与供应方式建议；开启多级展开会先汇总毛需求、用库存与在途抵扣得到净需求，再按净需求逐层展开有启用 BOM 的子件，中间自制件保留计划行并可生成生产工单，叶子物料可生成采购申请草稿。"
          />
        </div>
      ) : resultRows.length === 0 ? (
        <div className="erp-card" style={{ padding: '18px 14px' }}>
          {warningsBox}
          <EmptyState
            icon="check"
            title="所选单据没有缺料"
            description={'参与分析的 ' + analysisData.summary.materials + ' 项物料均能由现有库存与在途采购满足，无需生成生产工单或采购申请。'}
          />
        </div>
      ) : (
        <>
          {Object.keys(generatedWorkOrders).length ? (
            <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
              <Icon name="check" size={14} />
              <span>
                已生成生产工单 {Object.keys(generatedWorkOrders).length} 张：{Object.values(generatedWorkOrders).join('、')}
              </span>
              <Button size="xs" variant="outline" onClick={() => navigate('work-orders')}>去生产订单</Button>
            </div>
          ) : null}
          {createdRequisition ? (
            <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
              <Icon name="check" size={14} />
              <span>已生成采购申请草稿：{createdRequisition}</span>
              <Button size="xs" variant="outline" onClick={() => navigate('purchase-requisitions')}>去采购申请</Button>
            </div>
          ) : null}
          {warningsBox}
          <div className="erp-warning-box is-warn" style={{ marginBottom: 8 }}>
            <Icon name="layers" size={14} />
            <span>
              分析基准日 {date(analysisData.as_of)}：BOM 版本按该日期选择——只取启用且生效中的版本，多个版本时取生效日期最新的一条，已失效 / 未生效版本不参与展开与自制判断。
              {bomSelections.length
                ? ' 本次选用 ' + bomSelections.length + ' 个生效 BOM：' + bomSelections.slice(0, 6).map(bomSelectionLabel).join('；') + (bomSelections.length > 6 ? ' 等 ' + bomSelections.length + ' 个' : '') + '。'
                : ' 本次没有命中生效 BOM，相关物料按采购建议处理。'}
            </span>
          </div>
          <div className="erp-small erp-muted" style={{ marginBottom: 8 }}>
            {analysisData.multi_level === false
              ? '本次口径：单层 BOM 毛需求，仅展开成品直接子件，子件自身 BOM 不再展开；库存与在途只抵扣各行自身需求。'
              : '本次口径：多级 BOM 净需求展开至第 ' + qty(analysisData.max_level, 0) + ' 层；先汇总毛需求，再用库存与在途抵扣得到净需求。自制件按净需求逐层展开，库存/在途抵扣后生成计划订单；采购件给出采购建议。'}
            {' '}生产工单来源不递归，按工单未领料明细计入。
          </div>
          <DataTable
            selectable={false}
            filterable={false}
            dense
            rows={resultRows}
            rowKey="material_id"
            columns={resultColumns}
            maxHeight={460}
            onRowClick={(row) => toggleResultRow(row, !checkedSet.has(String(row.material_id)))}
            summary={[
              { label: '参与物料', value: qty(analysisData.summary.materials, 0) + ' 项' },
              { label: '缺口物料', value: qty(analysisData.summary.shortage_materials, 0) + ' 项' },
              { label: '净需求总量', value: qty(analysisData.summary.shortage_qty) },
              { label: '计划订单量', value: qty(plannedOrderQtyOf(analysisData.summary)) },
              { label: '预估金额', value: money(analysisData.summary.estimated_amount) },
              { label: '自制/采购', value: qty(analysisData.summary.make_materials, 0) + ' / ' + qty(analysisData.summary.buy_materials, 0) + ' 项' },
              { label: '自制净需求', value: qty(analysisData.summary.make_qty) },
              { label: '采购净需求', value: qty(analysisData.summary.buy_qty) },
              { label: '本单请购行', value: selectedPlan.buyRows.length + ' 行' },
              { label: '本单采购量', value: qty(demandQuantity) },
              { label: '本单金额', value: money(demandAmount) },
            ]}
            footer={canGenerate ? (
              <div className="erp-row" style={{ gap: 8 }}>
                <Button
                  variant="secondary"
                  icon="factory"
                  onClick={generateWorkOrders}
                  busy={generatingWorkOrders}
                  disabled={!selectedPlan.workOrderRows.length}
                >生成生产工单（{selectedPlan.workOrderRows.length}）</Button>
                <Button
                  variant="primary"
                  icon="file-plus"
                  onClick={openRequisition}
                  disabled={!selectedPlan.buyRows.length}
                >生成采购申请（{selectedPlan.buyRows.length}）</Button>
              </div>
            ) : undefined}
          />
        </>
      )}

      <Drawer
        open={drawerOpen && canGenerate}
        width="wide"
        title="生成采购申请"
        subtitle={'按勾选的采购缺口行生成采购申请草稿，数量默认取净需求（计划订单量）；自制缺口行（含多级展开出的中间自制件）请走「生成生产工单」；单价取最近采购价（无采购历史时取物料参考进价）。'}
        onClose={closeRequisition}
        footer={(
          <>
            <Button variant="ghost" onClick={closeRequisition} disabled={saving}>取消</Button>
            <Button variant="primary" onClick={submitRequisition} busy={saving}>生成采购申请草稿</Button>
          </>
        )}
      >
        {form ? (
          <>
            {drawerError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="info" size={14} />{drawerError}</div> : null}
            <FormGrid columns={2}>
              <Field label="申请日期" required>
                <Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </Field>
              <Field label="申请人" required>
                <Input value={form.applicant} onChange={(event) => setForm({ ...form, applicant: event.target.value })} placeholder="如 赵刚" />
              </Field>
              <Field label="申请部门">
                <Select
                  value={form.department_id}
                  onChange={(event) => setForm({ ...form, department_id: event.target.value })}
                  options={departmentOptions}
                  placeholder="请选择部门"
                />
              </Field>
              <Field label="需求日期">
                <Input type="date" value={form.required_date} onChange={(event) => setForm({ ...form, required_date: event.target.value })} />
              </Field>
              <Field label="备注" span={2}>
                <Textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} rows={2} placeholder="缺料原因或到货要求" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 2 }}>申请明细（{demandLines.length} 行）</div>
            <DataTable
              selectable={false}
              filterable={false}
              dense
              rows={demandLines}
              rowKey="material_id"
              columns={DEMAND_COLUMNS}
              summary={[
                { label: '采购数量', value: qty(demandQuantity) },
                { label: '不含税金额', value: money(demandAmount) },
              ]}
            />
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              申请单以草稿保存，可在「采购 · 采购申请」中提交审批；税额与价税合计由宿主按物料税率重算。
            </div>
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
