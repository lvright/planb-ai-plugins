/**
 * 检验标准：按检验类型维护可配置的检验方案（抽样数、AQL 与检查项）。
 *
 * 物料留空表示通用方案，绑定物料则只适用于该物料；新建/编辑抽屉一次提交
 * 基本信息、检查项与不良项清单。列表支持关键字、类型与状态筛选，被检验单
 * 引用的方案由服务端拒绝删除，页面只负责把原因提示出来。检验标准不属于
 * 期间凭证，不受会计结账限制。
 *
 * 不良项清单按编码 / 名称 / 严重度 / 说明维护，是完成检验时录入实际不良项
 * 的可选来源；清单保存在 quality_standards.defect_items_json，修改不回写历史检验单。
 * 表单支持从「设置 / 不良项模板」按检验类型导入，导入后与手工维护的条目合并去重。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton, Input,
  Kpi, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, qty } from '../../format.js'
import { downloadCsv, labelOptions, useLookups } from '../supply/kit.jsx'

const TYPE_OPTIONS = [
  { value: 'incoming', label: '来料检验 IQC' },
  { value: 'process', label: '过程检验 IPQC' },
  { value: 'final', label: '成品检验 FQC' },
  { value: 'outgoing', label: '出货检验 OQC' },
  { value: 'first_article', label: '首件检验 FAI' },
  { value: 'patrol', label: '巡检 PTI' },
]

const TYPE_LABELS = {
  incoming: '来料检验',
  process: '过程检验',
  final: '成品检验',
  outgoing: '出货检验',
  first_article: '首件检验',
  patrol: '巡检',
}

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

const ITEM_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'name', title: '检查项', width: 160, render: (row) => <span className="erp-strong">{row.name}</span> },
  { key: 'standard', title: '标准要求', width: 260, render: (row) => row.standard || '—' },
  { key: 'method', title: '检验方法', width: 120, render: (row) => row.method || <span className="erp-dim">—</span> },
  { key: 'lower', title: '下限', width: 76, align: 'right', render: (row) => (row.lower === undefined || row.lower === null ? <span className="erp-dim">—</span> : qty(row.lower)) },
  { key: 'upper', title: '上限', width: 76, align: 'right', render: (row) => (row.upper === undefined || row.upper === null ? <span className="erp-dim">—</span> : qty(row.upper)) },
]

// 不良项严重度：与宿主 quality.js 的 minor / major / critical 口径一致
const DEFECT_SEVERITY_OPTIONS = [
  { value: 'minor', label: '轻微' },
  { value: 'major', label: '严重' },
  { value: 'critical', label: '致命' },
]

const DEFECT_SEVERITY_LABELS = { minor: '轻微', major: '严重', critical: '致命' }

const DEFECT_SEVERITY_TONES = { minor: 'neutral', major: 'amber', critical: 'danger' }

function severityLabelOf(value) {
  return DEFECT_SEVERITY_LABELS[value] || value || '—'
}

function severityBadge(value) {
  const key = value || 'minor'
  return <Badge tone={DEFECT_SEVERITY_TONES[key] || 'neutral'}>{severityLabelOf(key)}</Badge>
}

// 标准不良项明细列：编码 / 名称 / 严重度 / 说明
const DEFECT_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'code', title: '不良编码', width: 110, render: (row) => (row.code ? <span className="erp-num">{row.code}</span> : <span className="erp-dim">—</span>) },
  { key: 'name', title: '不良项', width: 190, render: (row) => <span className="erp-strong">{row.name}</span> },
  { key: 'severity', title: '严重度', width: 84, render: (row) => severityBadge(row.severity) },
  { key: 'description', title: '说明', render: (row) => row.description || <span className="erp-dim">—</span> },
]

let itemSeed = 0

function newItem(patch) {
  itemSeed += 1
  return { key: 'item-' + itemSeed, name: '', standard: '', method: '', lower: '', upper: '', ...patch }
}

function itemFromRow(row) {
  itemSeed += 1
  return {
    key: 'item-' + itemSeed,
    name: row.name || '',
    standard: row.standard || '',
    method: row.method || '',
    lower: row.lower === undefined || row.lower === null ? '' : String(row.lower),
    upper: row.upper === undefined || row.upper === null ? '' : String(row.upper),
  }
}

let defectSeed = 0

function newDefect(patch) {
  defectSeed += 1
  return { key: 'defect-' + defectSeed, code: '', name: '', severity: 'minor', description: '', ...patch }
}

function defectFromRow(row) {
  defectSeed += 1
  return {
    key: 'defect-' + defectSeed,
    code: row.code || '',
    name: row.name || '',
    severity: row.severity || 'minor',
    description: row.description || '',
  }
}

function hasDefectContent(item) {
  const source = item || {}
  return Boolean(String(source.code || '').trim() || String(source.name || '').trim() || String(source.description || '').trim())
}

/**
 * 模板不良项合并：保留手工维护的行，按编码（无编码时按名称）去重后追加模板条目。
 * 返回合并后的编辑行、新增数量与跳过数量；原有行不改 key，避免打断正在编辑的行。
 */
export function mergeTemplateDefectItems(current, incoming) {
  const items = []
  const seen = new Set()
  const keyOf = (item) => {
    const code = String(item && item.code ? item.code : '').trim()
    if (code) return 'code:' + code
    const name = String(item && item.name ? item.name : '').trim()
    return name ? 'name:' + name : ''
  }
  for (const item of Array.isArray(current) ? current : []) {
    if (!hasDefectContent(item)) continue
    items.push(item)
    seen.add(keyOf(item))
  }
  let added = 0
  let skipped = 0
  for (const item of Array.isArray(incoming) ? incoming : []) {
    if (!hasDefectContent(item)) continue
    const key = keyOf(item)
    if (seen.has(key)) { skipped += 1; continue }
    seen.add(key)
    items.push(defectFromRow(item))
    added += 1
  }
  return { items, added, skipped }
}

/** 不良项动态行：名称必填，编码可选且在本标准内不重复，严重度取轻微 / 严重 / 致命。 */
function DefectItemsEditor(props) {
  const { items = [], onChange } = props || {}
  const update = (index, patch) => onChange(items.map((item, position) => (position === index ? { ...item, ...patch } : item)))
  const remove = (index) => onChange(items.filter((item, position) => position !== index))
  const add = () => onChange([...items, newDefect()])
  return (
    <div>
      <div className="erp-table-wrap" style={{ marginTop: 10 }}>
        <div className="erp-table-scroll">
          <table className="erp-voucher-lines">
            <thead>
              <tr>
                <th style={{ width: 34 }}>行</th>
                <th style={{ width: 118 }}>不良编码</th>
                <th style={{ width: 190 }}>不良项名称</th>
                <th style={{ width: 116 }}>严重度</th>
                <th>说明</th>
                <th style={{ width: 34 }} />
              </tr>
            </thead>
            <tbody>
              {items.length ? items.map((item, index) => (
                <tr key={item.key || index}>
                  <td style={{ textAlign: 'center', color: 'var(--ink-4)', fontVariantNumeric: 'tabular-nums' }}>{index + 1}</td>
                  <td><Input size="sm" value={item.code} onChange={(event) => update(index, { code: event.target.value })} placeholder="如 D-01" ariaLabel="不良编码" /></td>
                  <td><Input size="sm" value={item.name} onChange={(event) => update(index, { name: event.target.value })} placeholder="如 外壳划伤" ariaLabel="不良项名称" /></td>
                  <td><Select size="sm" value={item.severity} onChange={(event) => update(index, { severity: event.target.value })} options={DEFECT_SEVERITY_OPTIONS} ariaLabel="严重度" /></td>
                  <td><Input size="sm" value={item.description} onChange={(event) => update(index, { description: event.target.value })} placeholder="判定说明或常见原因" ariaLabel="不良项说明" /></td>
                  <td style={{ width: 34, textAlign: 'center' }}><IconButton icon="trash" label="删除不良项" size={13} danger onClick={() => remove(index)} /></td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-3)', padding: '22px 10px', fontSize: 12 }}>
                    还没有不良项，点击下方「添加不良项」维护常见不良清单。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="erp-row" style={{ marginTop: 8 }}>
        <Button size="xs" icon="plus" onClick={add}>添加不良项</Button>
        <span className="erp-small erp-muted">不良项名称必填，编码可选且不能重复；完成检验时按该清单选择实际不良项。</span>
      </div>
    </div>
  )
}

function aqlText(value) {
  const number = Number(value)
  return Number.isFinite(number) ? String(number) : '—'
}

/** 检查项动态行：检查项与标准要求必填，方法可选，上下限可选且为数值区间。 */
function ItemsEditor(props) {
  const { items = [], onChange } = props || {}
  const update = (index, patch) => onChange(items.map((item, position) => (position === index ? { ...item, ...patch } : item)))
  const remove = (index) => onChange(items.filter((item, position) => position !== index))
  const add = () => onChange([...items, newItem()])
  return (
    <div>
      <div className="erp-table-wrap" style={{ marginTop: 10 }}>
        <div className="erp-table-scroll">
          <table className="erp-voucher-lines">
            <thead>
              <tr>
                <th style={{ width: 34 }}>行</th>
                <th style={{ width: 176 }}>检查项</th>
                <th>标准要求</th>
                <th style={{ width: 128 }}>检验方法</th>
                <th style={{ width: 88 }} className="erp-th-num">下限</th>
                <th style={{ width: 88 }} className="erp-th-num">上限</th>
                <th style={{ width: 34 }} />
              </tr>
            </thead>
            <tbody>
              {items.length ? items.map((item, index) => (
                <tr key={item.key || index}>
                  <td style={{ textAlign: 'center', color: 'var(--ink-4)', fontVariantNumeric: 'tabular-nums' }}>{index + 1}</td>
                  <td><Input size="sm" value={item.name} onChange={(event) => update(index, { name: event.target.value })} placeholder="如 外观检查" ariaLabel="检查项" /></td>
                  <td><Input size="sm" value={item.standard} onChange={(event) => update(index, { standard: event.target.value })} placeholder="如 无划伤、氧化、变形" ariaLabel="标准要求" /></td>
                  <td><Input size="sm" value={item.method} onChange={(event) => update(index, { method: event.target.value })} placeholder="目视 / 卡尺" ariaLabel="检验方法" /></td>
                  <td><Input size="sm" className="is-num" type="number" step="0.01" value={item.lower} onChange={(event) => update(index, { lower: event.target.value })} ariaLabel="下限" /></td>
                  <td><Input size="sm" className="is-num" type="number" step="0.01" value={item.upper} onChange={(event) => update(index, { upper: event.target.value })} ariaLabel="上限" /></td>
                  <td style={{ width: 34, textAlign: 'center' }}><IconButton icon="trash" label="删除检查项" size={13} danger onClick={() => remove(index)} /></td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--ink-3)', padding: '22px 10px', fontSize: 12 }}>
                    还没有检查项，点击下方「添加检查项」维护检验项目。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="erp-row" style={{ marginTop: 8 }}>
        <Button size="xs" icon="plus" onClick={add}>添加检查项</Button>
        <span className="erp-small erp-muted">检查项与标准要求必填；上下限可选，填写后表示数值判定区间，下限不能大于上限。</span>
      </div>
    </div>
  )
}

export default function QualityStandardsPage() {
  const { bootstrap, toast, confirm } = useErp()
  const lookups = useLookups({ materials: true })
  const company = (bootstrap && bootstrap.company) || {}

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/quality/standards', { q: search, type, status, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [importTemplateId, setImportTemplateId] = useState('')
  const [importing, setImporting] = useState(false)
  const [importNote, setImportNote] = useState('')
  const [detailId, setDetailId] = useState(0)
  const detailQuery = useQuery('/quality/standards/' + detailId, {}, { enabled: detailId > 0 })
  // 不良项模板按当前表单的检验类型过滤：「设置 / 不良项模板」里维护的启用模板才能导入
  const formTemplateType = form && form.type ? form.type : ''
  const formTemplatesQuery = useQuery('/quality/defect-templates',
    { type: formTemplateType, status: 'active', page: 1, pageSize: 200 },
    { enabled: Boolean(formOpen && formTemplateType) })
  const formTemplates = (formTemplatesQuery.data && Array.isArray(formTemplatesQuery.data.rows)) ? formTemplatesQuery.data.rows : []
  const formTemplateOptions = formTemplates.map((row) => ({
    value: String(row.id),
    label: row.name + '（' + (row.item_count || 0) + ' 项）',
  }))
  // 详情里列出同类型启用模板名称：标准不持久化来源模板，只提示可参考的模板
  const detailTemplateType = detailQuery.data && detailQuery.data.row && detailQuery.data.row.type ? detailQuery.data.row.type : ''
  const detailTemplatesQuery = useQuery('/quality/defect-templates',
    { type: detailTemplateType, status: 'active', page: 1, pageSize: 200 },
    { enabled: Boolean(detailTemplateType) })
  const detailTemplates = (detailTemplatesQuery.data && Array.isArray(detailTemplatesQuery.data.rows)) ? detailTemplatesQuery.data.rows : []

  const materialOptions = useMemo(() => labelOptions(lookups.materials, (row) => (row.code ? row.code + ' ' : '') + row.name), [lookups.materials])
  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      id: 0, code: '', name: '', type: 'incoming', material_id: '', sample_size: '20', aql: '1.0',
      status: 'active', remark: '', items: [newItem()], defect_items: [newDefect()],
    })
    setDetailId(0)
    setFormError('')
    setImportTemplateId('')
    setImportNote('')
    setFormOpen(true)
  }

  const openEdit = async (row) => {
    setFormError('')
    try {
      const data = await api.get('/quality/standards/' + row.id)
      const detail = data && data.row ? data.row : null
      if (!detail) throw new Error('未返回检验标准数据')
      const items = Array.isArray(detail.items) && detail.items.length ? detail.items.map(itemFromRow) : [newItem()]
      const defects = Array.isArray(detail.defect_items) && detail.defect_items.length ? detail.defect_items.map(defectFromRow) : []
      setForm({
        id: detail.id,
        code: detail.code || '',
        name: detail.name || '',
        type: detail.type || 'incoming',
        material_id: detail.material_id ? String(detail.material_id) : '',
        sample_size: String(detail.sample_size === undefined ? 20 : detail.sample_size),
        aql: String(detail.aql === undefined ? 0 : detail.aql),
        status: detail.status || 'active',
        remark: detail.remark || '',
        items,
        defect_items: defects,
      })
      setDetailId(0)
      setImportTemplateId('')
      setImportNote('')
      setFormOpen(true)
    } catch (error) {
      toast(error.message || '读取检验标准失败', 'danger')
    }
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
    setImportTemplateId('')
    setImportNote('')
  }

  /** 从模板导入：取模板整份不良项，与当前手工维护的条目合并去重后写回表单。 */
  const importFromTemplate = async () => {
    if (!form || !importTemplateId) { setFormError('请先选择要导入的不良项模板。'); return }
    setImporting(true)
    setFormError('')
    try {
      const data = await api.get('/quality/defect-templates/' + importTemplateId)
      const template = data && data.row ? data.row : null
      if (!template) throw new Error('未返回不良项模板数据')
      const merged = mergeTemplateDefectItems(form.defect_items, template.items)
      setForm({ ...form, defect_items: merged.items })
      setImportTemplateId('')
      const skipText = merged.skipped ? '，跳过 ' + merged.skipped + ' 项重复' : ''
      if (merged.added) {
        setImportNote('已从模板「' + template.name + '」导入 ' + merged.added + ' 项不良项' + skipText + '。')
        toast('已导入 ' + merged.added + ' 项不良项', 'success')
      } else {
        setImportNote('模板「' + template.name + '」的条目已全部存在' + (merged.skipped ? '（' + merged.skipped + ' 项重复）' : '') + '，未新增。')
        toast('模板不良项已全部存在，未新增', 'warning')
      }
    } catch (error) {
      setFormError(error.message || '导入不良项模板失败')
    } finally {
      setImporting(false)
    }
  }

  const save = async () => {
    if (!form.name.trim()) { setFormError('请填写检验标准名称。'); return }
    if (!TYPE_LABELS[form.type]) { setFormError('请选择检验类型。'); return }
    const sampleSize = Number(form.sample_size)
    if (!Number.isInteger(sampleSize) || sampleSize <= 0) { setFormError('抽样数必须是大于零的整数。'); return }
    const aql = Number(form.aql)
    if (!Number.isFinite(aql) || aql < 0 || aql > 100) { setFormError('AQL 必须是 0 到 100 之间的数字。'); return }
    const items = form.items
      .filter((item) => item.name.trim() || item.standard.trim())
      .map((item) => ({
        name: item.name.trim(),
        standard: item.standard.trim(),
        method: item.method.trim() || undefined,
        lower: item.lower === '' ? undefined : Number(item.lower),
        upper: item.upper === '' ? undefined : Number(item.upper),
      }))
    if (!items.length) { setFormError('请至少填写一项检查项。'); return }
    const missing = items.findIndex((item) => !item.name || !item.standard)
    if (missing >= 0) { setFormError('第 ' + (missing + 1) + ' 项检查项缺少名称或标准要求。'); return }
    const invalid = items.findIndex((item) => (item.lower !== undefined && !Number.isFinite(item.lower)) || (item.upper !== undefined && !Number.isFinite(item.upper)))
    if (invalid >= 0) { setFormError('第 ' + (invalid + 1) + ' 项检查项的上下限必须是数字。'); return }
    const reversed = items.findIndex((item) => item.lower !== undefined && item.upper !== undefined && item.lower > item.upper)
    if (reversed >= 0) { setFormError('第 ' + (reversed + 1) + ' 项检查项下限不能大于上限。'); return }
    // 不良项清单可留空；填写时名称必填、编码不能重复，严重度取轻微 / 严重 / 致命
    const defects = (Array.isArray(form.defect_items) ? form.defect_items : [])
      .filter((item) => item.code.trim() || item.name.trim() || item.description.trim())
      .map((item) => ({
        code: item.code.trim(),
        name: item.name.trim(),
        severity: item.severity || 'minor',
        description: item.description.trim(),
      }))
    const missingDefect = defects.findIndex((item) => !item.name)
    if (missingDefect >= 0) { setFormError('第 ' + (missingDefect + 1) + ' 项不良项缺少名称。'); return }
    const defectCodes = new Set()
    const duplicateDefect = defects.findIndex((item) => {
      if (!item.code) return false
      if (defectCodes.has(item.code)) return true
      defectCodes.add(item.code)
      return false
    })
    if (duplicateDefect >= 0) { setFormError('第 ' + (duplicateDefect + 1) + ' 项不良项编码重复。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        material_id: form.material_id ? Number(form.material_id) : undefined,
        aql,
        sample_size: sampleSize,
        status: form.status,
        remark: form.remark || undefined,
        items,
        defect_items: defects,
      }
      if (form.code.trim()) payload.code = form.code.trim()
      const result = form.id
        ? await api.put('/quality/standards/' + form.id, payload)
        : await api.post('/quality/standards', payload)
      toast((form.id ? '检验标准已保存' : '检验标准已创建') + (result && result.row ? '：' + result.row.code : ''), 'success')
      setFormOpen(false)
      setForm(null)
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const removeStandard = async (row) => {
    const ok = await confirm({
      title: '删除检验标准',
      description: '确定删除「' + (row.code || '') + ' · ' + (row.name || '') + '」吗？已被检验单引用的方案不能删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/quality/standards/' + row.id)
      toast('检验标准已删除', 'success')
      setDetailId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的检验标准', 'warning'); return }
    downloadCsv('检验标准.csv',
      ['编码', '名称', '检验类型', '适用物料', '抽样数', 'AQL', '检查项数', '不良项数', '状态', '备注'],
      rows.map((row) => [
        row.code, row.name, row.type_label || TYPE_LABELS[row.type] || row.type,
        row.material_code ? row.material_code + ' ' + row.material_name : '通用',
        row.sample_size, aqlText(row.aql), row.item_count || 0, row.defect_item_count || 0,
        row.status === 'active' ? '启用' : '停用', row.remark || '',
      ]))
    toast('已导出 ' + rows.length + ' 个检验标准', 'success')
  }

  const columns = [
    { key: 'code', title: '编码', width: 120, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '标准名称', width: 200, render: (row) => row.name },
    { key: 'type_label', title: '检验类型', width: 104, render: (row) => <Badge tone="sky">{row.type_label || TYPE_LABELS[row.type] || row.type}</Badge> },
    {
      key: 'material', title: '适用物料', width: 210,
      render: (row) => (row.material_code
        ? <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <Badge tone="neutral">通用</Badge>),
    },
    { key: 'sample_size', title: '抽样数', width: 80, align: 'right', render: (row) => qty(row.sample_size, 0) },
    { key: 'aql', title: 'AQL', width: 68, align: 'right', render: (row) => <span className="erp-num">{aqlText(row.aql)}</span> },
    { key: 'item_count', title: '检查项', width: 70, align: 'right', render: (row) => qty(row.item_count, 0) },
    { key: 'defect_item_count', title: '不良项', width: 76, align: 'right', render: (row) => qty(row.defect_item_count, 0) },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 90, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', label: '编辑', onClick: () => openEdit(row) },
            { key: 'delete', label: '删除', danger: true, onClick: () => removeStandard(row) },
          ]} />
        </div>
      ),
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailItems = detailRow && Array.isArray(detailRow.items) ? detailRow.items : []
  const detailDefects = detailRow && Array.isArray(detailRow.defect_items) ? detailRow.defect_items : []

  return (
    <div>
      <PageHeader
        title="检验标准"
        subtitle={(company.short_name || company.name || '公司') + ' · 按检验类型维护抽样数、AQL 与检查项，检验单登记时引用'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate}>新建检验标准</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="检验标准" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="clipboard" foot={<span>筛选范围内方案数</span>} />
        <Kpi label="启用" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.active, 0)} icon="check-circle" foot={<span>可供检验单引用</span>} />
        <Kpi label="停用" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.inactive, 0)} icon="x-circle" foot={<span>保留历史，不再引用</span>} />
        <Kpi label="检查项" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.item_count, 0)} icon="list" tone="accent" foot={<span>筛选范围内检查项合计</span>} />
        <Kpi label="不良项" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.defect_item_count, 0)} icon="alert-triangle" foot={<span>筛选范围内不良项合计</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索编码、名称、备注或物料" />
            <Select value={type} onChange={(event) => changeFilter(setType)(event.target.value)} options={TYPE_OPTIONS} placeholder="全部检验类型" size="sm" />
            <Select value={status} onChange={(event) => changeFilter(setStatus)(event.target.value)} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 个</span>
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
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="还没有检验标准"
          emptyDescription="按来料、过程、成品、出货、首件或巡检检验维护抽样数与检查项，登记检验单时即可引用。"
          emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建检验标准</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑检验标准' : '新建检验标准'}
        subtitle="物料留空表示通用方案；启用中的方案才能在检验单里被引用，检查项至少一项。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '创建检验标准'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="标准编码" hint="留空自动生成 QS-0001 形式编码">
                <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="自动生成" />
              </Field>
              <Field label="标准名称" required>
                <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 来料检验通用标准" />
              </Field>
              <Field label="检验类型" required>
                <Select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} options={TYPE_OPTIONS} />
              </Field>
              <Field label="适用物料" hint="留空表示通用方案">
                <Select value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })} options={materialOptions} placeholder="通用（不限物料）" />
              </Field>
              <Field label="抽样数" required hint="单位：件/批">
                <Input type="number" value={form.sample_size} onChange={(event) => setForm({ ...form, sample_size: event.target.value })} inputMode="numeric" />
              </Field>
              <Field label="AQL" required hint="0 到 100 之间的接收质量限">
                <Input type="number" value={form.aql} onChange={(event) => setForm({ ...form, aql: event.target.value })} step="0.01" inputMode="decimal" />
              </Field>
              <Field label="状态">
                <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
              </Field>
              <Field label="备注">
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="适用范围或抽样说明" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">检查项（{(form.items || []).length} 项）</div>
              <div className="erp-small erp-muted">检查项与标准要求用于检验单详情展示</div>
            </div>
            <ItemsEditor items={form.items || []} onChange={(next) => setForm({ ...form, items: next })} />
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">不良项（{(form.defect_items || []).length} 项）</div>
              <div className="erp-row" style={{ gap: 8 }}>
                <span className="erp-small erp-muted">从模板导入</span>
                <div style={{ width: 230 }}>
                  <Select
                    size="sm"
                    value={importTemplateId}
                    onChange={(event) => setImportTemplateId(event.target.value)}
                    options={formTemplateOptions}
                    disabled={!formTemplates.length || importing}
                    placeholder={formTemplatesQuery.loading ? '正在读取模板…' : (formTemplates.length ? '选择不良项模板' : '当前类型暂无启用的模板')}
                    ariaLabel="选择不良项模板"
                  />
                </div>
                <Button size="xs" icon="download" onClick={importFromTemplate} disabled={!importTemplateId || importing} busy={importing}>导入</Button>
              </div>
            </div>
            {importNote ? <div className="erp-warning-box is-info" style={{ marginTop: 8 }}><Icon name="info" size={14} /><span>{importNote}</span></div> : null}
            <div className="erp-small erp-muted" style={{ marginTop: 6 }}>完成检验时按该清单选择实际不良项，可留空；模板导入只复制条目快照，不记录来源。</div>
            <DefectItemsEditor items={form.defect_items || []} onChange={(next) => setForm({ ...form, defect_items: next })} />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.code + ' · ' + detailRow.name : '检验标准详情'}
        subtitle={detailRow ? (detailRow.type_label || TYPE_LABELS[detailRow.type] || '') + ' · ' + (detailRow.status === 'active' ? '启用' : '停用') : '正在读取检验标准'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="trash" variant="outline" onClick={() => removeStandard(detailRow)}>删除</Button>
            <Button icon="edit" variant="primary" onClick={() => openEdit(detailRow)}>编辑标准</Button>
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取检验标准…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '标准编码', value: detailRow.code },
              { label: '标准名称', value: detailRow.name },
              { label: '检验类型', value: detailRow.type_label || TYPE_LABELS[detailRow.type] || '—' },
              { label: '适用物料', value: detailRow.material_code ? detailRow.material_code + ' · ' + detailRow.material_name : '通用（不限物料）' },
              { label: '抽样数', value: qty(detailRow.sample_size, 0) },
              { label: 'AQL', value: aqlText(detailRow.aql) },
              { label: '检查项', value: detailItems.length + ' 项' },
              { label: '不良项', value: detailDefects.length + ' 项' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '创建时间', value: date(detailRow.created_at) },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>检查项明细（{detailItems.length} 项）</div>
            <DataTable dense rows={detailItems} rowKey={(row, index) => index} columns={ITEM_COLUMNS} loading={false} selectable={false} filterable={false} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>不良项明细（{detailDefects.length} 项）</div>
            {(detailDefects.length
              ? <DataTable dense rows={detailDefects} rowKey={(row, index) => index} columns={DEFECT_COLUMNS} loading={false} selectable={false} filterable={false} />
              : <div className="erp-warning-box is-info"><Icon name="info" size={14} /><span>该标准未维护不良项清单，完成检验时可手工填写不良项。</span></div>)}
            {detailTemplates.length ? (
              <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
                同类型可用不良项模板：{detailTemplates.map((row) => row.name + '（' + (row.item_count || 0) + ' 项）').join('、')}；编辑标准时可在不良项区从模板导入。
              </div>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回检验标准数据" />}
      </Drawer>
    </div>
  )
}
