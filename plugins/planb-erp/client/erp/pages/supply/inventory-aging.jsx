/**
 * 库存库龄：库龄分析与批次台账两个视图。
 *
 * 库龄分析按物料 + 仓库复盘库存流水的 FIFO 层龄；批次台账直接读批次库存表
 * （inventory_lots），展示各物料 + 仓库 + 批次的真实结存、成本金额、均价与库龄，
 * 入库按单据批次累加、出库先冲指定批次再 FIFO 补足。
 * 批次台账在结存之外维护生产日期、有效期、质检状态与批次唯一条码：
 * 效期状态由有效期与今天推算（临期阈值为 30 天），扫码框输入条码回车后按条码精确查找并高亮该批次。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, Checkbox, DataTable, ErrorBlock, Field, FormGrid, Input, LoadingBlock, Modal,
  PageHeader, RowActions, SearchInput, Select, Tabs, Textarea, Toolbar, copyText,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, qty, today } from '../../format.js'
import { downloadCsv, labelOptions, useLookups, usePeriodGuard } from './kit.jsx'

const TABS = [
  { key: 'aging', label: '库龄分析' },
  { key: 'lots', label: '批次台账' },
]

const BUCKET_OPTIONS = [
  { value: '', label: '全部账龄' },
  { value: '0-30', label: '0-30 天' },
  { value: '31-60', label: '31-60 天' },
  { value: '61-90', label: '61-90 天' },
  { value: '90+', label: '90 天以上' },
]

const BUCKET_COLUMNS = [
  { key: 'bucket_0_30', title: '0-30 天' },
  { key: 'bucket_31_60', title: '31-60 天' },
  { key: 'bucket_61_90', title: '61-90 天' },
  { key: 'bucket_90_plus', title: '90 天以上' },
]

// 与服务端口径一致：距有效期不超过 30 天按临期提示
const NEAR_EXPIRY_DAYS = 30

const QUALITY_OPTIONS = [
  { value: 'pending', label: '待检' },
  { value: 'pass', label: '合格' },
  { value: 'fail', label: '不合格' },
  { value: 'conditional', label: '让步接收' },
]

const EXPIRY_OPTIONS = [
  { value: 'fresh', label: '正常' },
  { value: 'near', label: '临期' },
  { value: 'expired', label: '已过期' },
  { value: 'no_expiry', label: '无有效期' },
]

const QUALITY_TONES = { pending: 'neutral', pass: 'success', fail: 'danger', conditional: 'amber' }
const EXPIRY_TONES = { fresh: 'success', near: 'amber', expired: 'danger', no_expiry: 'neutral' }

const ATTRIBUTE_OPTIONS = QUALITY_OPTIONS

function ageText(value) {
  if (value === undefined || value === null || value === '') return '—'
  return qty(value, 1) + ' 天'
}

function agingRowKey(row) {
  return String(row.material_id) + '-' + String(row.warehouse_id)
}

function isValidDateText(value) {
  const text = String(value || '')
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!match) return false
  const probe = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return !Number.isNaN(probe.getTime()) && probe.getFullYear() === Number(match[1]) &&
    probe.getMonth() === Number(match[2]) - 1 && probe.getDate() === Number(match[3])
}

function daysFromTodayOf(value) {
  if (!isValidDateText(value)) return null
  const target = new Date(String(value) + 'T00:00:00')
  const base = new Date(today() + 'T00:00:00')
  return Math.round((target.getTime() - base.getTime()) / 86400000)
}

/** 效期预览：编辑弹窗里按与服务端相同的 30 天阈值提示临期或已过期。 */
function expiryPreviewOf(value) {
  const days = daysFromTodayOf(value)
  if (days === null) return null
  if (days < 0) return { tone: 'danger', label: '已过期 ' + Math.abs(days) + ' 天', days }
  if (days <= NEAR_EXPIRY_DAYS) return { tone: 'amber', label: '临期 ' + days + ' 天', days }
  return { tone: 'success', label: '正常 ' + days + ' 天', days }
}

function attributesOf(row) {
  return {
    productionDate: row.production_date || '',
    expiryDate: row.expiry_date || '',
    qualityStatus: row.quality_status || 'pending',
    remark: '',
  }
}

export default function InventoryAgingPage() {
  const { toast, can } = useErp()
  const canWrite = can('business.write')
  const guard = usePeriodGuard()
  const lookups = useLookups({ materials: true, warehouses: true })

  const [tab, setTab] = useState('aging')
  const [warehouseId, setWarehouseId] = useState('')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [batchKeyword, setBatchKeyword] = useState('')
  const batchFilter = useDebounced(batchKeyword)
  const [barcodeKeyword, setBarcodeKeyword] = useState('')
  const barcodeFilter = useDebounced(barcodeKeyword, 320)
  const [qualityStatus, setQualityStatus] = useState('')
  const [expiryStatus, setExpiryStatus] = useState('')
  const [asOf, setAsOf] = useState(today())
  const [category, setCategory] = useState('')
  const [bucket, setBucket] = useState('')
  const [materialId, setMaterialId] = useState('')
  const [onlyBalance, setOnlyBalance] = useState(true)
  const [highlightId, setHighlightId] = useState(null)
  const [scanBusy, setScanBusy] = useState(false)
  const [barcodeBusyId, setBarcodeBusyId] = useState(null)
  const [attrRow, setAttrRow] = useState(null)
  const [attrForm, setAttrForm] = useState(null)
  const [attrError, setAttrError] = useState('')
  const [attrBusy, setAttrBusy] = useState(false)

  const agingQuery = useQuery('/inventory/aging', { asOf, warehouseId, category, q: search, bucket }, {
    enabled: tab === 'aging',
  })
  const lotsQuery = useQuery('/inventory/lots', {
    warehouseId, materialId, batch: batchFilter, barcode: barcodeFilter, q: search,
    qualityStatus, expiryStatus, onlyBalance: onlyBalance ? 1 : 0,
  }, {
    enabled: tab === 'lots',
  })

  const agingRows = (agingQuery.data && Array.isArray(agingQuery.data.rows)) ? agingQuery.data.rows : []
  const agingTotals = (agingQuery.data && agingQuery.data.totals) ? agingQuery.data.totals : {}
  const lotRows = (lotsQuery.data && Array.isArray(lotsQuery.data.rows)) ? lotsQuery.data.rows : []
  const lotTotals = (lotsQuery.data && lotsQuery.data.totals) ? lotsQuery.data.totals : {}
  const lotSummary = (lotsQuery.data && lotsQuery.data.summary) ? lotsQuery.data.summary : {}
  const agingLoading = agingQuery.loading && !agingQuery.data
  const lotsLoading = lotsQuery.loading && !lotsQuery.data

  const warehouseOptions = useMemo(() => labelOptions(lookups.warehouses, (row) => row.name), [lookups.warehouses])
  const materialOptions = useMemo(
    () => labelOptions(lookups.materials, (row) => (row.code ? row.code + ' ' : '') + row.name),
    [lookups.materials],
  )
  const categoryOptions = useMemo(() => {
    const seen = new Set()
    for (const row of lookups.materials) {
      if (row.category && !seen.has(row.category)) seen.add(row.category)
    }
    return Array.from(seen).map((item) => ({ value: item, label: item }))
  }, [lookups.materials])

  const clearHighlight = () => setHighlightId(null)

  const resetFilters = () => {
    setKeyword('')
    setBatchKeyword('')
    setBarcodeKeyword('')
    setWarehouseId('')
    setCategory('')
    setBucket('')
    setMaterialId('')
    setQualityStatus('')
    setExpiryStatus('')
    setOnlyBalance(true)
    setAsOf(today())
    setHighlightId(null)
  }

  const exportAging = () => {
    if (!agingRows.length) { toast('当前筛选没有可导出的库龄数据', 'warning'); return }
    const lines = agingRows.map((row) => [
      row.code, row.name, row.spec || '', row.warehouse_name || '', row.qty, row.amount, row.avg_age,
      row.bucket_0_30, row.bucket_31_60, row.bucket_61_90, row.bucket_90_plus,
    ])
    lines.push(['合计', '', '', '', agingTotals.qty, agingTotals.amount, '',
      agingTotals.bucket_0_30, agingTotals.bucket_31_60, agingTotals.bucket_61_90, agingTotals.bucket_90_plus])
    downloadCsv('库存库龄-' + asOf + '.csv',
      ['物料编码', '物料名称', '规格', '仓库', '库存数量', '库存金额', '平均库龄（天）', '0-30 天', '31-60 天', '61-90 天', '90 天以上'],
      lines)
    toast('已导出 ' + agingRows.length + ' 条库龄数据', 'success')
  }

  const exportLots = () => {
    if (!lotRows.length) { toast('当前筛选没有可导出的批次库存', 'warning'); return }
    const lines = lotRows.map((row) => [
      row.batch_name, row.code, row.name, row.spec || '', row.warehouse_name || '', row.qty,
      row.cost_amount, row.avg_cost, row.first_in_date || '', row.last_movement_date || '', row.age_days,
      row.production_date || '', row.expiry_date || '', row.quality_status_label || '',
      row.barcode || '', row.expiry_status_label || '',
      row.days_to_expiry === null || row.days_to_expiry === undefined ? '' : row.days_to_expiry,
    ])
    lines.push(['合计', '', '', '', '', lotTotals.qty, lotTotals.amount, '', '', '', '', '', '', '', '', '', ''])
    downloadCsv('批次库存台账-' + today() + '.csv',
      ['批次', '物料编码', '物料名称', '规格', '仓库', '结存数量', '成本金额', '均价', '首次入库', '最后变动',
        '库龄（天）', '生产日期', '有效期', '质检状态', '批次条码', '效期状态', '临期天数'],
      lines)
    toast('已导出 ' + lotRows.length + ' 个批次', 'success')
  }

  /** 扫码定位：先按条码精确查找，命中后清掉其他筛选并高亮该批次；未命中只提示，不改当前列表。 */
  const locateByBarcode = async (explicit) => {
    const code = String(explicit === undefined ? barcodeKeyword : explicit).trim()
    if (!code) { toast('请输入或扫描批次条码', 'warning'); return }
    setScanBusy(true)
    try {
      const result = await api.get('/inventory/lots/by-barcode/' + encodeURIComponent(code))
      if (!result || result.found !== true || !result.row) {
        setHighlightId(null)
        toast('未找到条码「' + code + '」对应的批次库存', 'warning')
        return
      }
      setKeyword('')
      setBatchKeyword('')
      setWarehouseId('')
      setMaterialId('')
      setQualityStatus('')
      setExpiryStatus('')
      setOnlyBalance(false)
      setBarcodeKeyword(code)
      setHighlightId(Number(result.row.id))
      toast('已定位批次 ' + (result.row.batch_name || '未指定批次') + ' · ' + (result.row.code || ''), 'success')
    } catch (error) {
      setHighlightId(null)
      toast(error.message || '条码查找失败', 'danger')
    } finally {
      setScanBusy(false)
    }
  }

  const openAttributes = (row) => {
    if (!canWrite) { toast('当前操作员没有业务单据写权限', 'warning'); return }
    setAttrRow(row)
    setAttrForm(attributesOf(row))
    setAttrError('')
  }

  const closeAttributes = () => {
    if (attrBusy) return
    setAttrRow(null)
    setAttrForm(null)
    setAttrError('')
  }

  const saveAttributes = async () => {
    if (!attrRow || !attrForm) return
    const productionDate = String(attrForm.productionDate || '').trim()
    const expiryDate = String(attrForm.expiryDate || '').trim()
    if (productionDate && !isValidDateText(productionDate)) { setAttrError('生产日期必须是有效日期（YYYY-MM-DD）。'); return }
    if (expiryDate && !isValidDateText(expiryDate)) { setAttrError('有效期必须是有效日期（YYYY-MM-DD）。'); return }
    if (productionDate && expiryDate && productionDate > expiryDate) { setAttrError('生产日期不能晚于有效期。'); return }
    if (!ATTRIBUTE_OPTIONS.some((item) => item.value === attrForm.qualityStatus)) { setAttrError('请选择有效的质检状态。'); return }
    setAttrBusy(true)
    setAttrError('')
    try {
      const result = await api.post('/inventory/lots/' + attrRow.id + '/attributes', {
        productionDate,
        expiryDate,
        qualityStatus: attrForm.qualityStatus,
        remark: attrForm.remark || undefined,
      })
      toast('批次属性已保存' + (result && result.row ? '：' + result.row.batch_name : ''), 'success')
      setHighlightId(attrRow.id)
      setAttrRow(null)
      setAttrForm(null)
      lotsQuery.reload()
    } catch (error) {
      setAttrError(error.message || '保存批次属性失败')
    } finally {
      setAttrBusy(false)
    }
  }

  const generateBarcode = async (row) => {
    if (!canWrite) { toast('当前操作员没有业务单据写权限', 'warning'); return }
    setBarcodeBusyId(row.id)
    try {
      const result = await api.post('/inventory/lots/' + row.id + '/barcode', {})
      const barcode = result && result.row ? String(result.row.barcode || '') : ''
      const copied = barcode ? await copyText(barcode) : false
      toast(copied ? '已生成批次条码并复制：' + barcode : '已生成批次条码：' + (barcode || '—'), 'success')
      setHighlightId(row.id)
      lotsQuery.reload()
    } catch (error) {
      toast(error.message || '生成批次条码失败', 'danger')
    } finally {
      setBarcodeBusyId(null)
    }
  }

  const copyBarcode = async (row) => {
    if (!row.barcode) { toast('该批次还没有条码，请先生成', 'warning'); return }
    const copied = await copyText(row.barcode)
    toast(copied ? '已复制批次条码：' + row.barcode : '复制失败，请检查剪贴板权限后重试', copied ? 'success' : 'danger')
  }

  const agingColumns = [
    {
      key: 'code', title: '物料', width: 230,
      render: (row) => (
        <span title={[row.code, row.name, row.spec].filter(Boolean).join(' ')}>
          <span className="erp-strong">{row.code}</span> {row.name}
          {row.spec ? <span className="erp-muted"> · {row.spec}</span> : null}
        </span>
      ),
    },
    { key: 'warehouse_name', title: '仓库', width: 110, render: (row) => row.warehouse_name || '—' },
    { key: 'qty', title: '库存数量', width: 104, align: 'right', render: (row) => <span className="erp-num">{qty(row.qty)}</span> },
    { key: 'amount', title: '库存金额', width: 118, align: 'right', render: (row) => <b className="erp-num">{money(row.amount)}</b> },
    { key: 'avg_age', title: '平均库龄', width: 96, align: 'right', render: (row) => <span className="erp-num">{ageText(row.avg_age)}</span> },
    ...BUCKET_COLUMNS.map((column) => ({
      key: column.key,
      title: column.title,
      width: 92,
      align: 'right',
      render: (row) => {
        const value = Number(row[column.key]) || 0
        if (value <= 0.004) return <span className="erp-dim">—</span>
        if (column.key === 'bucket_90_plus') return <b className="erp-num" style={{ color: 'var(--amber)' }}>{qty(value)}</b>
        return <span className="erp-num">{qty(value)}</span>
      },
    })),
  ]

  const lotColumns = [
    {
      key: 'batch_name', title: '批次', width: 138,
      render: (row) => (row.batch ? <span className="erp-strong">{row.batch_name}</span> : <span className="erp-dim">{row.batch_name}</span>),
    },
    {
      key: 'code', title: '物料', width: 196,
      render: (row) => (
        <span title={[row.code, row.name, row.spec].filter(Boolean).join(' ')}>
          <span className="erp-strong">{row.code}</span> {row.name}
          {row.spec ? <span className="erp-muted"> · {row.spec}</span> : null}
        </span>
      ),
    },
    { key: 'warehouse_name', title: '仓库', width: 96, render: (row) => row.warehouse_name || '—' },
    { key: 'qty', title: '结存数量', width: 96, align: 'right', render: (row) => <b className="erp-num">{qty(row.qty)}</b> },
    { key: 'cost_amount', title: '成本金额', width: 112, align: 'right', render: (row) => <b className="erp-num">{money(row.cost_amount)}</b> },
    { key: 'avg_cost', title: '均价', width: 92, align: 'right', render: (row) => <span className="erp-num">{money(row.avg_cost)}</span> },
    { key: 'first_in_date', title: '首次入库', width: 96, render: (row) => (row.first_in_date ? date(row.first_in_date) : <span className="erp-dim">—</span>) },
    { key: 'last_movement_date', title: '最后变动', width: 96, render: (row) => (row.last_movement_date ? date(row.last_movement_date) : <span className="erp-dim">—</span>) },
    {
      key: 'age_days', title: '库龄', width: 84, align: 'right',
      render: (row) => (Number(row.age_days) > 90
        ? <Badge tone="amber">{row.age_days} 天</Badge>
        : <span className="erp-num">{row.age_days} 天</span>),
    },
    {
      key: 'production_date', title: '生产日期', width: 96,
      render: (row) => (row.production_date ? date(row.production_date) : <span className="erp-dim">未登记</span>),
    },
    {
      key: 'expiry_date', title: '有效期', width: 96,
      render: (row) => {
        if (!row.expiry_date) return <span className="erp-dim">未登记</span>
        const tone = row.expiry_status === 'expired' ? 'var(--danger)' : row.expiry_status === 'near' ? 'var(--amber)' : undefined
        return <span style={tone ? { color: tone } : undefined}>{date(row.expiry_date)}</span>
      },
    },
    {
      key: 'quality_status_label', title: '质检状态', width: 92,
      render: (row) => <Badge tone={QUALITY_TONES[row.quality_status] || 'neutral'}>{row.quality_status_label || '待检'}</Badge>,
    },
    {
      key: 'barcode', title: '批次条码', width: 158, copyable: true,
      render: (row) => (row.barcode
        ? <span>{row.barcode}</span>
        : <span className="erp-dim">未生成</span>),
    },
    {
      key: 'expiry_days', title: '临期天数', width: 100, align: 'right',
      render: (row) => {
        const days = row.days_to_expiry
        if (days === null || days === undefined) return <span className="erp-dim">—</span>
        const value = Number(days) || 0
        if (value < 0) return <b className="erp-num" style={{ color: 'var(--danger)' }}>过期 {Math.abs(value)} 天</b>
        if (value <= NEAR_EXPIRY_DAYS) return <b className="erp-num" style={{ color: 'var(--amber)' }}>{value} 天</b>
        return <span className="erp-num">{value} 天</span>
      },
    },
    {
      key: 'actions', title: '操作', width: 174, align: 'center',
      render: (row) => {
        const items = []
        if (canWrite) items.push({ key: 'attributes', label: '编辑批次属性', onClick: () => openAttributes(row) })
        if (row.barcode) items.push({ key: 'copy-barcode', label: '复制条码', onClick: () => copyBarcode(row) })
        else if (canWrite) items.push({ key: 'barcode', label: '生成条码', onClick: () => generateBarcode(row), disabled: barcodeBusyId === row.id })
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={items} />
          </div>
        )
      },
    },
  ]

  const agingSummary = [
    { label: '库存数量', value: qty(agingTotals.qty) },
    { label: '库存金额', value: money(agingTotals.amount) },
    ...BUCKET_COLUMNS.map((column) => ({ label: column.title, value: qty(agingTotals[column.key]) })),
  ]

  const lotSummaryItems = [
    { label: '批次数', value: qty(lotTotals.count, 0) },
    { label: '结存数量', value: qty(lotTotals.qty) },
    { label: '成本金额', value: money(lotTotals.amount) },
    { label: '临期', value: qty(lotSummary.near_expiry_count, 0) },
    { label: '过期', value: qty(lotSummary.expired_count, 0) },
    { label: '待检', value: qty(lotSummary.pending_quality_count, 0) },
  ]

  const attrPreview = attrForm ? expiryPreviewOf(attrForm.expiryDate) : null
  const attrRangeBad = Boolean(attrForm && attrForm.productionDate && attrForm.expiryDate &&
    isValidDateText(attrForm.productionDate) && isValidDateText(attrForm.expiryDate) &&
    attrForm.productionDate > attrForm.expiryDate)
  const attrDatesClear = Boolean(attrForm && !String(attrForm.productionDate || '').trim() && !String(attrForm.expiryDate || '').trim())

  return (
    <div>
      <PageHeader
        title="库存库龄"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · 库龄分析按库存流水复盘 FIFO 层龄；批次台账读取批次库存表的批次结存，维护生产日期、有效期与质检状态，并支持批次唯一条码与扫码定位'}
        actions={(
          <>
            <Button icon="download" onClick={tab === 'aging' ? exportAging : exportLots}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => { if (tab === 'aging') agingQuery.reload(); else lotsQuery.reload() }}>刷新</Button>
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={TABS} value={tab} onChange={setTab} />
      </div>

      {tab === 'aging' ? (
        <>
          <Toolbar
            left={(
              <>
                <span className="erp-toolbar-label">截止日期</span>
                <div style={{ width: 150 }}>
                  <Input type="date" size="sm" value={asOf} onChange={(event) => setAsOf(event.target.value || today())} ariaLabel="库龄截止日期" />
                </div>
                <Button size="sm" onClick={() => setAsOf(today())}>今天</Button>
                <Select value={warehouseId} onChange={(event) => setWarehouseId(event.target.value)} options={warehouseOptions} placeholder="全部仓库" size="sm" />
                <Select value={category} onChange={(event) => setCategory(event.target.value)} options={categoryOptions} placeholder="全部类别" size="sm" />
                <Select value={bucket} onChange={(event) => setBucket(event.target.value)} options={BUCKET_OPTIONS} size="sm" />
                <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索物料编码、名称或规格" />
              </>
            )}
            right={<span className="erp-small erp-muted">共 {agingRows.length} 行 · 截止 {asOf}</span>}
          />
          <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
            <Icon name="info" size={14} />
            <span>库龄口径：读取截止日期（含当天）之前的库存流水，按「日期 + 流水 id」顺序把入库数量视为一层、出库依次冲减最早一层；剩余层按「截止日 - 入库日」分档 0-30 / 31-60 / 61-90 / 90 天以上，金额为各层入库成本合计。截止日之后入库不参与，无剩余层的物料与仓库不返回。</span>
          </div>
          {agingQuery.error ? <ErrorBlock error={agingQuery.error} onRetry={() => agingQuery.reload()} /> : agingLoading ? <LoadingBlock rows={8} /> : (
            <DataTable
              dense
              rows={agingRows}
              rowKey={agingRowKey}
              columns={agingColumns}
              summary={agingSummary}
              emptyTitle="该截止日没有库存层"
              emptyDescription="截止日期之前没有库存流水，或所有物料与仓库的结存已冲减完；调整截止日期或清除筛选后再看。"
              emptyAction={<Button size="sm" onClick={resetFilters}>清除筛选</Button>}
            />
          )}
          <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
            平均库龄按剩余数量加权；批次信息不参与库龄层拆分，需要按批次查看时切换到「批次台账」。
          </div>
        </>
      ) : (
        <>
          <Toolbar
            left={(
              <>
                <Select value={warehouseId} onChange={(event) => { setWarehouseId(event.target.value); clearHighlight() }} options={warehouseOptions} placeholder="全部仓库" size="sm" />
                <Select value={materialId} onChange={(event) => { setMaterialId(event.target.value); clearHighlight() }} options={materialOptions} placeholder="全部物料" size="sm" />
                <div style={{ width: 132 }}>
                  <Input size="sm" value={batchKeyword} onChange={(event) => { setBatchKeyword(event.target.value); clearHighlight() }} placeholder="批次号" ariaLabel="批次号" />
                </div>
                <div style={{ width: 228 }}>
                  <Input
                    size="sm"
                    value={barcodeKeyword}
                    onChange={(event) => { setBarcodeKeyword(event.target.value); clearHighlight() }}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter') return
                      event.preventDefault()
                      void locateByBarcode()
                    }}
                    placeholder="扫码/输入批次条码，回车定位"
                    ariaLabel="批次条码扫码定位"
                  />
                </div>
                <Button size="sm" icon="search" onClick={() => locateByBarcode()} busy={scanBusy}>定位</Button>
                <Select value={qualityStatus} onChange={(event) => { setQualityStatus(event.target.value); clearHighlight() }} options={QUALITY_OPTIONS} placeholder="全部质检状态" size="sm" />
                <Select value={expiryStatus} onChange={(event) => { setExpiryStatus(event.target.value); clearHighlight() }} options={EXPIRY_OPTIONS} placeholder="全部效期状态" size="sm" />
                <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); clearHighlight() }} placeholder="搜索物料、批次或条码" />
                <Checkbox checked={onlyBalance} onChange={(value) => { setOnlyBalance(value); clearHighlight() }}>只看有结存</Checkbox>
              </>
            )}
            right={(
              <span className="erp-small erp-muted">
                共 {lotRows.length} 个批次 · 临期 {qty(lotSummary.near_expiry_count, 0)} · 过期 {qty(lotSummary.expired_count, 0)} · 待检 {qty(lotSummary.pending_quality_count, 0)}
                {highlightId !== null ? <Button size="xs" variant="ghost" icon="x" onClick={clearHighlight}>清除定位</Button> : null}
              </span>
            )}
          />
          <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
            <Icon name="info" size={14} />
            <span>批次台账口径：直接读取批次库存台账（物料 + 仓库 + 批次唯一），入库按单据批次累加数量与成本、均价按批次余额重算；出库先冲减指定批次，不足部分按首次入库日 FIFO 冲减其余批次，空批次直接 FIFO。生产日期 / 有效期 / 质检状态与条码是批次属性，只改属性、不动结存与成本；有效期距今不超过 {NEAR_EXPIRY_DAYS} 天为临期、已过有效期当日为已过期。扫码框回车按批次条码精确查找并高亮，条码列可点击复制。</span>
          </div>
          {highlightId !== null ? (
            <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
              <Icon name="search" size={14} />
              <span>
                已定位批次（行 ID {highlightId}）。
                {String(barcodeKeyword || '').trim()
                  ? '当前列表只显示条码包含「' + barcodeKeyword.trim() + '」的批次，点击右侧「清除定位」恢复完整列表。'
                  : '点击右侧「清除定位」取消高亮。'}
              </span>
            </div>
          ) : null}
          {lotsQuery.error ? <ErrorBlock error={lotsQuery.error} onRetry={() => lotsQuery.reload()} /> : lotsLoading ? <LoadingBlock rows={8} /> : (
            <DataTable
              dense
              rows={lotRows}
              rowKey="id"
              selectedKey={highlightId === null ? undefined : highlightId}
              columns={lotColumns}
              summary={lotSummaryItems}
              emptyTitle="没有匹配的批次库存"
              emptyDescription="调整仓库、物料、批次号、条码、质检或效期筛选；默认只显示还有结存的批次，取消「只看有结存」可以查看已清空批次。"
              emptyAction={<Button size="sm" onClick={resetFilters}>清除筛选</Button>}
            />
          )}
          <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
            批次结存随单据出入库维护；成本金额为批次层成本余额，与按移动加权平均维护的库存主表金额可能有差异，数量口径一致。质检状态与效期只作为批次属性留痕，不自动冻结或释放库存。
          </div>
        </>
      )}

      <Modal
        open={Boolean(attrRow)}
        title={attrRow ? '批次属性 · ' + attrRow.batch_name : '批次属性'}
        onClose={closeAttributes}
        footer={(
          <>
            <Button variant="ghost" onClick={closeAttributes} disabled={attrBusy}>取消</Button>
            <Button variant="primary" onClick={saveAttributes} busy={attrBusy} disabled={!attrForm || attrRangeBad}>保存属性</Button>
          </>
        )}
      >
        {attrRow && attrForm ? (
          <>
            {attrError ? (
              <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
                <Icon name="alert-circle" size={14} />{attrError}
              </div>
            ) : null}
            <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
              <Icon name="info" size={14} />
              <span>
                {(attrRow.code || '') + ' ' + (attrRow.name || '')} · 仓库 {attrRow.warehouse_name || '—'} · 结存 {qty(attrRow.qty)}{attrRow.unit ? ' ' + attrRow.unit : ''}；
                属性只做留痕，不影响结存、成本与库龄首入日。
              </span>
            </div>
            <FormGrid columns={2}>
              <Field label="生产日期" hint="留空表示未登记">
                <Input type="date" value={attrForm.productionDate} ariaLabel="生产日期"
                  onChange={(event) => setAttrForm({ ...attrForm, productionDate: event.target.value })} />
              </Field>
              <Field label="有效期" hint="留空表示无有效期">
                <Input type="date" value={attrForm.expiryDate} ariaLabel="有效期"
                  onChange={(event) => setAttrForm({ ...attrForm, expiryDate: event.target.value })} />
              </Field>
              <Field label="质检状态" required hint="待检是入库默认状态">
                <Select value={attrForm.qualityStatus} options={ATTRIBUTE_OPTIONS} ariaLabel="质检状态"
                  onChange={(event) => setAttrForm({ ...attrForm, qualityStatus: event.target.value })} />
              </Field>
              <Field label="备注" hint="随本次修改写入操作日志，不保存到批次表" span={2}>
                <Textarea rows={2} value={attrForm.remark} placeholder="如：让步接收需质量部签字"
                  onChange={(event) => setAttrForm({ ...attrForm, remark: event.target.value })} />
              </Field>
            </FormGrid>
            {attrRangeBad ? (
              <div className="erp-warning-box is-danger" style={{ marginTop: 10 }}>
                <Icon name="alert-circle" size={14} />
                <span>生产日期不能晚于有效期，请调整日期后再保存。</span>
              </div>
            ) : attrDatesClear ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                <Icon name="alert-triangle" size={14} />
                <span>生产日期与有效期都留空：保存后该批次按「无有效期」展示。</span>
              </div>
            ) : attrPreview ? (
              <div className={'erp-warning-box ' + (attrPreview.tone === 'danger' ? 'is-danger' : attrPreview.tone === 'amber' ? 'is-warn' : 'is-info')} style={{ marginTop: 10 }}>
                <Icon name={attrPreview.tone === 'success' ? 'check-circle' : attrPreview.tone === 'amber' ? 'clock' : 'alert-circle'} size={14} />
                <span>按当前有效期推算：{attrPreview.label}（临期阈值 {NEAR_EXPIRY_DAYS} 天）。</span>
              </div>
            ) : null}
            {!canWrite ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                <Icon name="lock" size={14} />
                <span>当前操作员没有业务单据写权限，只能查看批次属性。</span>
              </div>
            ) : null}
          </>
        ) : null}
      </Modal>
    </div>
  )
}
