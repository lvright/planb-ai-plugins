/**
 * 抽样方案：按检验标准的抽样数与 AQL 计算接收数 Ac / 拒收数 Re 与抽检判定，并归档 / 查询抽检记录。
 *
 * 页面分两个页签：方案计算读取只读接口 /quality/sampling-plan（单条计算）与
 * /quality/sampling-plans（全量方案表）；抽检记录把一次判定写入 /quality/sampling-records，
 * 记录保留标准编码 / 名称、AQL 与 Ac / Re 快照，支持按标准、抽样日期与判定筛选并导出 CSV。
 * 样本量取 min(标准抽样数, 批量)，记录允许录入实际抽样数；Ac 为满足
 * P(X ≤ Ac | n, AQL%) ≥ 95% 的最小整数（二项 95% 分位），Re = Ac + 1，
 * 生产方风险 = 1 - 接收概率。判定只作抽检参考，不自动改变检验单结论规则。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, ErrorBlock, Field, FormGrid, Input, LoadingBlock,
  PageHeader, Pagination, Section, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, qty } from '../../format.js'
import { downloadCsv } from '../supply/kit.jsx'

const VERDICT_TONES = { accept: 'success', reject: 'danger', not_applicable: 'neutral' }

const TYPE_TONES = { incoming: 'sky', process: 'accent', final: 'violet', outgoing: 'amber' }

const TABS = [
  { key: 'plans', label: '方案计算' },
  { key: 'records', label: '抽检记录' },
]

const VERDICT_OPTIONS = [
  { value: '', label: '全部判定' },
  { value: 'accept', label: '接收' },
  { value: 'reject', label: '拒收' },
  { value: 'not_applicable', label: '不适用' },
]

function numOf(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function aqlText(value) {
  const number = Number(value)
  return Number.isFinite(number) ? String(number) : '—'
}

/** 概率统一从 0–1 转百分数，保留 2 位小数。 */
function percentText(value) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(value)
  return Number.isFinite(number) ? (number * 100).toFixed(2) + '%' : '—'
}

function verdictBadge(row) {
  return <Badge tone={VERDICT_TONES[row && row.verdict] || 'neutral'}>{(row && row.verdict_label) || '不适用'}</Badge>
}

/** 抽样数说明：录入抽样数优先，其次批量为空按标准抽样数，批量小于标准抽样数时按批量抽样。 */
function sampleSizeText(plan) {
  if (!plan) return '—'
  if (plan.custom_sample_size) {
    return qty(plan.sample_size, 0) + (plan.lot_size === null ? '（录入抽样数）' : '（录入抽样数，批量 ' + qty(plan.lot_size, 0) + '）')
  }
  if (plan.lot_size === null) return qty(plan.sample_size, 0) + '（按标准抽样数）'
  if (plan.lot_size < plan.standard_sample_size) return qty(plan.sample_size, 0) + '（按批量）'
  return qty(plan.sample_size, 0)
}

/**
 * 方案结果区：独立导出便于服务端渲染自测直接注入数据，不需要真实请求。
 * plan 为 /quality/sampling-plan 的响应体（standard + 抽样与判定字段）。
 */
export function SamplingResult(props) {
  const { plan, loading, error, onRetry } = props || {}
  if (error) return <ErrorBlock error={error} onRetry={onRetry} />
  if (loading && !plan) return <LoadingBlock label="正在计算抽样方案…" rows={2} />
  if (!plan) {
    return (
      <div className="erp-warning-box is-info">
        <Icon name="info" size={14} />
        <span>选择检验标准并填写批量与实测不合格数后，这里显示抽样数、AQL、接收数 Ac、拒收数 Re 与判定结果。</span>
      </div>
    )
  }
  const reject = plan.verdict === 'reject'
  return (
    <div>
      <div className="erp-row is-between" style={{ marginBottom: 8 }}>
        <span className="erp-strong">{plan.standard.code} · {plan.standard.name}</span>
        {verdictBadge(plan)}
      </div>
      <DescriptionList items={[
        { label: '抽样数', value: sampleSizeText(plan) },
        { label: 'AQL', value: aqlText(plan.aql) },
        { label: '接收数 Ac', value: qty(plan.accept_number, 0) },
        { label: '拒收数 Re', value: qty(plan.reject_number, 0) },
        { label: '接收概率', value: percentText(plan.acceptance_probability) },
        { label: '生产方风险', value: percentText(plan.producer_risk) },
        { label: '实测不合格数', value: plan.defectives === null || plan.defectives === undefined ? '未填写' : qty(plan.defectives, 0) },
        { label: '判定', value: verdictBadge(plan) },
      ]} />
      {reject ? (
        <div className="erp-warning-box is-danger" style={{ marginTop: 10 }}>
          <Icon name="alert-triangle" size={14} />
          <span>
            实测不合格数 {qty(plan.defectives, 0)} 大于接收数 Ac {qty(plan.accept_number, 0)}，按抽样方案判定拒收。
            {plan.note ? ' ' + plan.note + '。' : ''}
            该提示仅作抽检参考，不改变检验单的合格 / 不合格结论规则。
          </span>
        </div>
      ) : (
        <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
          <Icon name="info" size={14} />
          <span>{plan.note || '抽样方案已计算，未填写实测不合格数。'}</span>
        </div>
      )}
    </div>
  )
}

/** 方案 CSV 导出数据：全量标准方案表；页面与服务端渲染自测共用同一份口径。 */
export function buildSamplingCsv(report) {
  const source = report && typeof report === 'object' ? report : {}
  const headers = ['标准编码', '标准名称', '检验类型', '适用物料', '批量', '样本数', 'AQL',
    '接收数 Ac', '拒收数 Re', '接收概率(%)', '生产方风险(%)', '实测不合格数', '判定', '说明']
  const rows = (Array.isArray(source.rows) ? source.rows : []).map((row) => [
    row.standard_code,
    row.standard_name,
    row.type_label,
    row.material_code ? row.material_code + ' ' + row.material_name : '通用',
    row.lot_size === null || row.lot_size === undefined ? '' : row.lot_size,
    row.sample_size,
    row.aql,
    row.accept_number,
    row.reject_number,
    row.acceptance_probability === null || row.acceptance_probability === undefined ? '' : (numOf(row.acceptance_probability) * 100).toFixed(2),
    row.producer_risk === null || row.producer_risk === undefined ? '' : (numOf(row.producer_risk) * 100).toFixed(2),
    row.defectives === null || row.defectives === undefined ? '' : row.defectives,
    row.verdict_label || '',
    row.note || '',
  ])
  return { headers, rows }
}

/** 抽检记录 CSV 导出数据：列与页面表格一致，供点击导出与自测共用。 */
export function buildSamplingRecordsCsv(report) {
  const source = report && typeof report === 'object' ? report : {}
  const headers = ['抽样时间', '标准编码', '标准名称', '批量', '抽样数', 'AQL', '接收数 Ac', '拒收数 Re',
    '实测不合格数', '不合格率(%)', '判定', '抽样人', '检验单', '备注']
  const rows = (Array.isArray(source.rows) ? source.rows : []).map((row) => [
    row.sampled_at || '',
    row.standard_code || '',
    row.standard_name || '',
    row.lot_size === null || row.lot_size === undefined ? '' : row.lot_size,
    row.sample_size,
    row.aql,
    row.accept_number,
    row.reject_number,
    row.defectives,
    (numOf(row.defect_rate)).toFixed(2),
    row.verdict_label || '',
    row.inspector || '',
    row.inspection_number || '',
    row.remark || '',
  ])
  return { headers, rows }
}

/** 方案计算页签：单条即时计算 + 全量标准方案表。 */
function SamplingPlansPanel() {
  const { toast } = useErp()

  const [standardId, setStandardId] = useState('')
  const [lotSize, setLotSize] = useState('')
  const [defectives, setDefectives] = useState('')
  const searchLotSize = useDebounced(lotSize)
  const searchDefectives = useDebounced(defectives)

  // 列表与单条计算共用批量 / 实测不合格数；输入防抖后再请求，避免每次按键都打接口
  const listParams = useMemo(() => {
    const next = {}
    if (searchLotSize !== '') next.lotSize = searchLotSize
    if (searchDefectives !== '') next.defectives = searchDefectives
    return next
  }, [searchLotSize, searchDefectives])
  const listQuery = useQuery('/quality/sampling-plans', listParams)
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const standardOptions = useMemo(
    () => rows.map((row) => ({ value: String(row.standard_id), label: row.standard_code + ' ' + row.standard_name })),
    [rows],
  )

  // 默认选中第一个检验标准，页面打开即可看到一条真实方案
  useEffect(() => {
    if (standardId || !rows.length) return
    setStandardId(String(rows[0].standard_id))
  }, [rows, standardId])

  const planParams = useMemo(() => {
    const next = { standardId }
    if (searchLotSize !== '') next.lotSize = searchLotSize
    if (searchDefectives !== '') next.defectives = searchDefectives
    return next
  }, [standardId, searchLotSize, searchDefectives])
  const planQuery = useQuery('/quality/sampling-plan', planParams, { enabled: Boolean(standardId) })
  const plan = (planQuery.data && planQuery.data.standard) ? planQuery.data : null

  const reloadAll = () => {
    listQuery.reload()
    planQuery.reload()
  }

  const exportCsv = () => {
    if (!listQuery.data) { toast('抽样方案尚未加载完成，请稍后再导出。', 'warning'); return }
    const csv = buildSamplingCsv(listQuery.data)
    if (!csv.rows.length) { toast('当前没有可导出的抽样方案。', 'warning'); return }
    downloadCsv('抽样方案.csv', csv.headers, csv.rows)
    toast('已导出 ' + csv.rows.length + ' 个检验标准的抽样方案', 'success')
  }

  const columns = [
    {
      key: 'standard_code', title: '检验标准', width: 220,
      render: (row) => (
        <span title={row.standard_name}>
          <span className="erp-strong">{row.standard_code}</span> {row.standard_name}
          {row.material_code ? <span className="erp-small erp-muted"> · {row.material_code}</span> : null}
        </span>
      ),
    },
    {
      key: 'type_label', title: '类型', width: 92,
      render: (row) => <Badge tone={TYPE_TONES[row.standard_type] || 'neutral'}>{row.type_label}</Badge>,
    },
    {
      key: 'lot_size', title: '批量', width: 78, align: 'right',
      render: (row) => (row.lot_size === null || row.lot_size === undefined
        ? <span className="erp-dim">—</span>
        : <span className="erp-num">{qty(row.lot_size, 0)}</span>),
    },
    { key: 'sample_size', title: '样本数', width: 78, align: 'right', render: (row) => <span className="erp-num">{qty(row.sample_size, 0)}</span> },
    { key: 'aql', title: 'AQL', width: 66, align: 'right', render: (row) => <span className="erp-num">{aqlText(row.aql)}</span> },
    { key: 'accept_number', title: '接收数 Ac', width: 88, align: 'right', render: (row) => <span className="erp-num">{qty(row.accept_number, 0)}</span> },
    { key: 'reject_number', title: '拒收数 Re', width: 88, align: 'right', render: (row) => <span className="erp-num">{qty(row.reject_number, 0)}</span> },
    {
      key: 'verdict', title: '判定', width: 78,
      render: (row) => (row.defectives === null || row.defectives === undefined
        ? <span className="erp-dim">—</span>
        : verdictBadge(row)),
    },
    {
      key: 'note', title: '说明', width: 260,
      render: (row) => <span className="erp-small erp-muted">{row.note}</span>,
    },
  ]

  const listExtra = (
    <span className="erp-muted">
      {searchDefectives === ''
        ? '共 ' + qty(summary.total, 0) + ' 个检验标准'
        : '共 ' + qty(summary.total, 0) + ' 个标准 · 接收 ' + qty(summary.accept, 0) + ' / 拒收 ' + qty(summary.reject, 0)}
    </span>
  )

  const calculator = (
    <Section title="抽检判定" icon="percent" style={{ marginBottom: 12 }}>
      <FormGrid columns={3}>
        <Field label="检验标准" required hint="取检验标准的类型、抽样数与 AQL">
          <Select value={standardId} onChange={(event) => setStandardId(event.target.value)} options={standardOptions} placeholder="请选择检验标准" />
        </Field>
        <Field label="批量" hint="留空按标准抽样数；样本数取 min(标准抽样数, 批量)">
          <Input type="number" min="1" step="1" value={lotSize} onChange={(event) => setLotSize(event.target.value)} placeholder="如 200" inputMode="numeric" />
        </Field>
        <Field label="实测不合格数" hint="留空只计算方案；不能超过抽样数">
          <Input type="number" min="0" step="1" value={defectives} onChange={(event) => setDefectives(event.target.value)} placeholder="如 2" inputMode="numeric" />
        </Field>
      </FormGrid>
      <div className="erp-divider" />
      <SamplingResult
        plan={plan}
        loading={planQuery.loading}
        error={planQuery.error}
        onRetry={() => planQuery.reload()}
      />
    </Section>
  )

  if (listQuery.error) {
    return (
      <div>
        {calculator}
        <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} />
      </div>
    )
  }
  if (listQuery.loading && !listQuery.data) {
    return (
      <div>
        {calculator}
        <LoadingBlock label="正在读取检验标准与抽样方案…" rows={5} />
      </div>
    )
  }

  return (
    <div>
      {calculator}
      <Toolbar
        left={listExtra}
        right={(
          <>
            <Button size="sm" icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button size="sm" icon="refresh" onClick={reloadAll}>刷新</Button>
          </>
        )}
      />
      <Section title="全部标准方案" icon="table" flush>
        <DataTable
          dense
          rows={rows}
          rowKey={(row) => row.standard_id}
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => setStandardId(String(row.standard_id))}
          emptyTitle="还没有检验标准"
          emptyDescription="先在「质量 → 检验标准」维护抽样数与 AQL，这里会按标准自动生成接收数 Ac / 拒收数 Re。"
        />
      </Section>
      <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
        判定口径：样本数取 min(标准抽样数, 批量)；接收数 Ac 为满足 P(X ≤ Ac | n, AQL%) ≥ 95% 的最小整数，拒收数 Re = Ac + 1，
        生产方风险 = 1 - 接收概率；AQL = 0 时 Ac = 0。抽检判定只作现场提示，不自动改变检验单结论。
      </div>
    </div>
  )
}

/**
 * 抽检记录页签：登记表单 + 筛选列表 + CSV 导出。
 * 表单只随批量 / 抽样数 / 不合格数变化重算方案（防抖），保存后重新拉取当前页；
 * 列表支持标准、抽样日期区间与判定筛选，空 / 载 / 错三态齐全。
 */
export function SamplingRecordsPanel() {
  const { toast, can } = useErp()
  const canWrite = typeof can === 'function' ? can('business.write') : true

  const [filterStandardId, setFilterStandardId] = useState('')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo, setFilterTo] = useState('')
  const [filterVerdict, setFilterVerdict] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/quality/sampling-records', {
    standardId: filterStandardId, from: filterFrom, to: filterTo, verdict: filterVerdict, page, pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}
  const standards = (listQuery.data && Array.isArray(listQuery.data.standards)) ? listQuery.data.standards : []
  const standardOptions = useMemo(
    () => standards.map((row) => ({ value: String(row.id), label: row.code + ' ' + row.name })),
    [standards],
  )
  const filterStandardOptions = useMemo(() => [{ value: '', label: '全部标准' }].concat(standardOptions), [standardOptions])

  // 检验单候选：只作为可选关联，不强制；选择后自动带出检验单引用的标准与抽样数
  const inspectionsQuery = useQuery('/quality/inspections', { pageSize: 200 })
  const inspections = (inspectionsQuery.data && Array.isArray(inspectionsQuery.data.rows)) ? inspectionsQuery.data.rows : []
  const inspectionOptions = useMemo(() => inspections.map((row) => ({
    value: String(row.id),
    label: row.number + (row.standard_code ? ' · ' + row.standard_code : '') +
      (row.material_name ? ' · ' + row.material_name : ''),
  })), [inspections])

  const [form, setForm] = useState({
    standardId: '', lotSize: '', sampleSize: '', defectives: '', inspectionId: '', inspector: '', remark: '',
  })
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const previewParams = useMemo(() => {
    const next = {}
    if (form.standardId) next.standardId = form.standardId
    if (form.lotSize !== '') next.lotSize = form.lotSize
    if (form.sampleSize !== '') next.sampleSize = form.sampleSize
    if (form.defectives !== '') next.defectives = form.defectives
    return next
  }, [form.standardId, form.lotSize, form.sampleSize, form.defectives])
  const debouncedPreview = useDebounced(previewParams)
  const planQuery = useQuery('/quality/sampling-plan', debouncedPreview, { enabled: Boolean(debouncedPreview.standardId) })
  const plan = (planQuery.data && planQuery.data.standard) ? planQuery.data : null

  const standardOf = (id) => standards.find((row) => String(row.id) === String(id)) || null

  const changeStandard = (value) => {
    const standard = standardOf(value)
    setForm((prev) => ({
      ...prev,
      standardId: value,
      sampleSize: standard ? String(standard.sample_size) : '',
    }))
    setFormError('')
  }

  const changeInspection = (value) => {
    setForm((prev) => {
      const next = { ...prev, inspectionId: value }
      if (!value) return next
      const inspection = inspections.find((row) => String(row.id) === String(value))
      // 检验单引用的标准与当前选择不一致时以检验单为准，避免保存时被服务端的标准一致性校验拒绝
      if (inspection && inspection.standard_id) {
        const standard = standardOf(inspection.standard_id)
        next.standardId = String(inspection.standard_id)
        next.sampleSize = standard ? String(standard.sample_size) : ''
      }
      return next
    })
    setFormError('')
  }

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const save = async () => {
    if (!form.standardId) { setFormError('请选择检验标准。'); return }
    const lotSize = Number(form.lotSize)
    if (form.lotSize === '' || !Number.isSafeInteger(lotSize) || lotSize <= 0) {
      setFormError('请填写大于零的整数批量。')
      return
    }
    if (form.defectives === '' || !Number.isSafeInteger(Number(form.defectives)) || Number(form.defectives) < 0) {
      setFormError('请填写不小于 0 的整数实测不合格数。')
      return
    }
    const defectives = Number(form.defectives)
    if (form.sampleSize !== '') {
      const sampleSize = Number(form.sampleSize)
      if (!Number.isSafeInteger(sampleSize) || sampleSize < 0) { setFormError('抽样数必须是不小于 0 的整数。'); return }
      if (sampleSize > lotSize) { setFormError('抽样数不能大于批量 ' + lotSize + '。'); return }
      if (defectives > sampleSize) { setFormError('实测不合格数不能超过抽样数 ' + sampleSize + '。'); return }
    }
    setBusy(true)
    setFormError('')
    try {
      const payload = { standardId: Number(form.standardId), lotSize, defectives }
      if (form.sampleSize !== '') payload.sampleSize = Number(form.sampleSize)
      if (form.inspectionId) payload.inspectionId = Number(form.inspectionId)
      if (form.inspector.trim()) payload.inspector = form.inspector.trim()
      if (form.remark.trim()) payload.remark = form.remark.trim()
      const data = await api.post('/quality/sampling-records', payload)
      const saved = data && data.row ? data.row : null
      toast('抽检记录已保存' + (saved ? '：' + saved.standard_code + ' 判定' + saved.verdict_label : ''), 'success')
      setForm((prev) => ({ ...prev, defectives: '', inspectionId: '', remark: '' }))
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const exportCsv = () => {
    if (!listQuery.data) { toast('抽检记录尚未加载完成，请稍后再导出。', 'warning'); return }
    const csv = buildSamplingRecordsCsv(listQuery.data)
    if (!csv.rows.length) { toast('当前筛选没有可导出的抽检记录。', 'warning'); return }
    downloadCsv('抽检记录.csv', csv.headers, csv.rows)
    toast('已导出 ' + csv.rows.length + ' 条抽检记录', 'success')
  }

  const columns = [
    { key: 'sampled_at', title: '抽样时间', width: 148, render: (row) => <span className="erp-nowrap">{dateTime(row.sampled_at)}</span> },
    {
      key: 'standard_code', title: '检验标准', width: 210,
      render: (row) => (
        <span title={row.standard_name}><span className="erp-strong">{row.standard_code}</span> {row.standard_name}</span>
      ),
    },
    {
      key: 'lot_size', title: '批量', width: 78, align: 'right',
      render: (row) => (row.lot_size === null || row.lot_size === undefined
        ? <span className="erp-dim">—</span>
        : <span className="erp-num">{qty(row.lot_size, 0)}</span>),
    },
    { key: 'sample_size', title: '抽样数', width: 78, align: 'right', render: (row) => <span className="erp-num">{qty(row.sample_size, 0)}</span> },
    { key: 'aql', title: 'AQL', width: 64, align: 'right', render: (row) => <span className="erp-num">{aqlText(row.aql)}</span> },
    { key: 'accept_number', title: 'Ac', width: 56, align: 'right', render: (row) => <span className="erp-num">{qty(row.accept_number, 0)}</span> },
    { key: 'reject_number', title: 'Re', width: 56, align: 'right', render: (row) => <span className="erp-num">{qty(row.reject_number, 0)}</span> },
    {
      key: 'defectives', title: '不合格', width: 78, align: 'right',
      render: (row) => (
        <span className={row.verdict === 'reject' ? 'erp-num erp-row-text is-danger' : 'erp-num'}>{qty(row.defectives, 0)}</span>
      ),
    },
    { key: 'verdict', title: '判定', width: 78, render: (row) => verdictBadge(row) },
    { key: 'inspector', title: '抽样人', width: 96, render: (row) => row.inspector || <span className="erp-dim">—</span> },
    {
      key: 'inspection_number', title: '检验单', width: 140,
      render: (row) => (row.inspection_number
        ? <span className="erp-strong" title={row.inspection_type_label || ''}>{row.inspection_number}</span>
        : <span className="erp-dim">独立抽检</span>),
    },
  ]

  const listExtra = (
    <span className="erp-muted">
      共 {qty(summary.total, 0)} 条 · 接收 {qty(summary.accept, 0)} / 拒收 {qty(summary.reject, 0)}
      {Number(summary.not_applicable) ? ' / 不适用 ' + qty(summary.not_applicable, 0) : ''}
      {Number(summary.sample_size) ? ' · 平均不合格率 ' + numOf(summary.avg_defect_rate).toFixed(2) + '%' : ''}
    </span>
  )

  return (
    <div>
      <Section title="登记抽检记录" icon="clipboard" style={{ marginBottom: 12 }}>
        {formError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
            <Icon name="alert-circle" size={14} />{formError}
          </div>
        ) : null}
        <FormGrid columns={3}>
          <Field label="检验标准" required hint="AQL 与默认抽样数取自检验标准">
            <Select value={form.standardId} onChange={(event) => changeStandard(event.target.value)}
              options={standardOptions} placeholder="请选择检验标准" />
          </Field>
          <Field label="批量" required hint="本次抽检对应的检验批量">
            <Input type="number" min="1" step="1" value={form.lotSize} inputMode="numeric"
              onChange={(event) => { setForm({ ...form, lotSize: event.target.value }); setFormError('') }} placeholder="如 500" />
          </Field>
          <Field label="抽样数" hint="默认标准抽样数，可改成实际抽样数；不能大于批量">
            <Input type="number" min="0" step="1" value={form.sampleSize} inputMode="numeric"
              onChange={(event) => { setForm({ ...form, sampleSize: event.target.value }); setFormError('') }} placeholder="默认标准抽样数" />
          </Field>
          <Field label="实测不合格数" required hint="不小于 0 且不能超过抽样数">
            <Input type="number" min="0" step="1" value={form.defectives} inputMode="numeric"
              onChange={(event) => { setForm({ ...form, defectives: event.target.value }); setFormError('') }} placeholder="如 1" />
          </Field>
          <Field label="关联检验单" hint="可选；检验单引用的标准必须与所选标准一致">
            <Select value={form.inspectionId} onChange={(event) => changeInspection(event.target.value)}
              options={inspectionOptions} placeholder={inspectionsQuery.loading ? '正在读取检验单…' : '不关联检验单'} />
          </Field>
          <Field label="抽样人" hint="留空按当前操作员记录">
            <Input value={form.inspector} onChange={(event) => setForm({ ...form, inspector: event.target.value })} placeholder="当前操作员" />
          </Field>
          <Field label="备注" span={3}>
            <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="不合格描述、批次号或处理说明" />
          </Field>
        </FormGrid>
        <div className="erp-divider" />
        <SamplingResult plan={plan} loading={planQuery.loading} error={planQuery.error} onRetry={() => planQuery.reload()} />
        <div className="erp-row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
          <Button icon="check" variant="primary" busy={busy} onClick={save}
            disabled={!canWrite} title={canWrite ? '保存抽检记录' : '当前操作员没有业务单据写权限'}>
            保存抽检记录
          </Button>
        </div>
      </Section>

      <Toolbar
        left={(
          <>
            <Select value={filterStandardId} size="sm" options={filterStandardOptions}
              onChange={(event) => changeFilter(setFilterStandardId)(event.target.value)} />
            <span className="erp-toolbar-label">抽样日期</span>
            <div style={{ width: 138 }}>
              <Input type="date" size="sm" value={filterFrom} ariaLabel="开始日期"
                onChange={(event) => changeFilter(setFilterFrom)(event.target.value)} />
            </div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}>
              <Input type="date" size="sm" value={filterTo} ariaLabel="结束日期"
                onChange={(event) => changeFilter(setFilterTo)(event.target.value)} />
            </div>
            <Select value={filterVerdict} size="sm" options={VERDICT_OPTIONS}
              onChange={(event) => changeFilter(setFilterVerdict)(event.target.value)} />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">{listExtra}</span>
            <Button size="sm" icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />
      <Section title="抽检记录" icon="archive" flush>
        {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
          <DataTable
            dense
            rows={rows}
            rowKey="id"
            columns={columns}
            loading={listQuery.loading}
            footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
            emptyTitle="还没有抽检记录"
            emptyDescription="在上方登记一次 AQL 抽检判定后，记录会按抽样时间归档，可按标准、日期与判定筛选。"
          />
        )}
      </Section>
      <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
        记录口径：批量与抽样数按登记值归档；接收数 Ac 与 AQL 由归档时的检验标准计算，标准后续修改不回写历史记录。
        平均不合格率 = 不合格数合计 ÷ 抽样数合计，仅统计当前筛选范围的记录。
      </div>
    </div>
  )
}

export default function SamplingPlansPage() {
  const { bootstrap } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const [tab, setTab] = useState('plans')
  return (
    <div>
      <PageHeader
        title="抽样方案"
        subtitle={(company.short_name || company.name || '公司') + ' · AQL 抽样方案计算与抽检记录归档'}
      />
      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={TABS} value={tab} onChange={setTab} />
      </div>
      {tab === 'records' ? <SamplingRecordsPanel /> : <SamplingPlansPanel />}
    </div>
  )
}
