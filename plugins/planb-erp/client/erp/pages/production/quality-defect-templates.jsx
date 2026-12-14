/**
 * 不良项模板（设置）：质量检验常用不良项清单维护。
 *
 * 模板按检验类型维护不良项编码、名称、严重度与说明，检验标准编辑时可从模板
 * 导入条目并合并去重；导入只复制条目快照，模板后续修改不回写已有标准。
 * 内置来料 / 过程 / 成品 / 出货四套模板由宿主首次读取时幂等补齐，用户修改、
 * 停用或删除后不再重新生成。模板不是期间凭证，已结账期间也可以维护。
 *
 * 页面结构：标题栏 → 内置模板提示 → 指标 → 工具条（搜索 / 类型 / 状态）→
 * 模板列表 → 分页；新建与编辑用抽屉维护表头与不良项行，删除走确认框。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton, Input,
  Kpi, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, qty } from '../../format.js'
import { downloadCsv } from '../supply/kit.jsx'

// 字典兜底：宿主 /meta 未返回时页面仍可维护，编码与 host/services/quality.js 保持一致
const TYPE_OPTIONS = [
  { value: 'incoming', label: '来料检验', short: 'IQC' },
  { value: 'process', label: '过程检验', short: 'IPQC' },
  { value: 'final', label: '成品检验', short: 'FQC' },
  { value: 'outgoing', label: '出货检验', short: 'OQC' },
  { value: 'first_article', label: '首件检验', short: 'FAI' },
  { value: 'patrol', label: '巡检', short: 'PTI' },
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

const SEVERITY_OPTIONS = [
  { value: 'minor', label: '轻微' },
  { value: 'major', label: '严重' },
  { value: 'critical', label: '致命' },
]

const SEVERITY_LABELS = { minor: '轻微', major: '严重', critical: '致命' }

const SEVERITY_TONES = { minor: 'neutral', major: 'amber', critical: 'danger' }

function severityLabelOf(value) {
  return SEVERITY_LABELS[value] || value || '—'
}

function severityBadge(value) {
  const key = SEVERITY_LABELS[value] ? value : 'minor'
  return <Badge tone={SEVERITY_TONES[key] || 'neutral'}>{severityLabelOf(key)}</Badge>
}

// 不良项明细列：编码 / 名称 / 严重度 / 说明，编辑与详情共用同一顺序
const ITEM_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'code', title: '不良编码', width: 110, render: (row) => (row.code ? <span className="erp-num">{row.code}</span> : <span className="erp-dim">—</span>) },
  { key: 'name', title: '不良项', width: 190, render: (row) => <span className="erp-strong">{row.name}</span> },
  { key: 'severity', title: '严重度', width: 84, render: (row) => severityBadge(row.severity) },
  { key: 'description', title: '说明', render: (row) => row.description || <span className="erp-dim">—</span> },
]

let itemSeed = 0

function newItem(patch) {
  itemSeed += 1
  return { key: 'item-' + itemSeed, code: '', name: '', severity: 'minor', description: '', ...patch }
}

function itemFromRow(row) {
  itemSeed += 1
  return {
    key: 'item-' + itemSeed,
    code: row && row.code ? row.code : '',
    name: row && row.name ? row.name : '',
    severity: row && SEVERITY_LABELS[row.severity] ? row.severity : 'minor',
    description: row && row.description ? row.description : '',
  }
}

function hasContent(item) {
  const code = String(item.code || '').trim()
  const name = String(item.name || '').trim()
  const description = String(item.description || '').trim()
  return Boolean(code || name || description)
}

/** 不良项动态行：编码与名称必填，编码在本模板内唯一，严重度取轻微 / 严重 / 致命。 */
function DefectItemsEditor(props) {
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
                  <td><Select size="sm" value={item.severity} onChange={(event) => update(index, { severity: event.target.value })} options={SEVERITY_OPTIONS} ariaLabel="严重度" /></td>
                  <td><Input size="sm" value={item.description} onChange={(event) => update(index, { description: event.target.value })} placeholder="判定说明或常见原因" ariaLabel="不良项说明" /></td>
                  <td style={{ width: 34, textAlign: 'center' }}><IconButton icon="trash" label="删除不良项" size={13} danger onClick={() => remove(index)} /></td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-3)', padding: '22px 10px', fontSize: 12 }}>
                    还没有不良项，点击下方「添加不良项」维护常用不良清单。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="erp-row" style={{ marginTop: 8 }}>
        <Button size="xs" icon="plus" onClick={add}>添加不良项</Button>
        <span className="erp-small erp-muted">编码与名称必填，编码在本模板内唯一；检验标准导入时按该顺序追加条目。</span>
      </div>
    </div>
  )
}

function severitySummaryOf(counts) {
  const source = counts && typeof counts === 'object' ? counts : {}
  return '轻微 ' + (Number(source.minor) || 0) + ' / 严重 ' + (Number(source.major) || 0) + ' / 致命 ' + (Number(source.critical) || 0)
}

export default function QualityDefectTemplatesPage() {
  const { bootstrap, toast, confirm } = useErp()
  const company = (bootstrap && bootstrap.company) || {}
  const metaQuery = useQuery('/quality/defect-templates/meta', {})
  const meta = metaQuery.data && typeof metaQuery.data === 'object' ? metaQuery.data : {}
  const typeOptions = Array.isArray(meta.inspection_types) && meta.inspection_types.length ? meta.inspection_types : TYPE_OPTIONS
  const statusOptions = Array.isArray(meta.statuses) && meta.statuses.length ? meta.statuses : STATUS_OPTIONS
  const typeLabels = useMemo(() => {
    const map = { ...TYPE_LABELS }
    for (const option of typeOptions) map[option.value] = option.label
    return map
  }, [typeOptions])

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/quality/defect-templates', { q: search, type, status, page, pageSize })
  const rows = listQuery.data && Array.isArray(listQuery.data.rows) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = listQuery.data && listQuery.data.summary ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  const detailQuery = useQuery('/quality/defect-templates/' + detailId, {}, { enabled: detailId > 0 })

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setForm({
      id: 0, code: '', name: '', inspection_type: 'incoming', status: 'active', remark: '',
      items: [newItem()],
    })
    setDetailId(0)
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = async (row) => {
    setFormError('')
    try {
      const data = await api.get('/quality/defect-templates/' + row.id)
      const detail = data && data.row ? data.row : null
      if (!detail) throw new Error('未返回不良项模板数据')
      setForm({
        id: detail.id,
        code: detail.code || '',
        name: detail.name || '',
        inspection_type: detail.inspection_type || 'incoming',
        status: detail.status || 'active',
        remark: detail.remark || '',
        items: Array.isArray(detail.items) && detail.items.length ? detail.items.map(itemFromRow) : [newItem()],
      })
      setDetailId(0)
      setFormOpen(true)
    } catch (error) {
      toast(error.message || '读取不良项模板失败', 'danger')
    }
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const save = async () => {
    if (!form.name.trim()) { setFormError('请填写模板名称。'); return }
    if (!typeLabels[form.inspection_type]) { setFormError('请选择检验类型。'); return }
    // 不良项先按填写内容过滤空行，再逐项校验编码 / 名称与编码唯一
    const items = (Array.isArray(form.items) ? form.items : [])
      .filter(hasContent)
      .map((item) => ({
        code: String(item.code || '').trim(),
        name: String(item.name || '').trim(),
        severity: item.severity || 'minor',
        description: String(item.description || '').trim(),
      }))
    if (!items.length) { setFormError('请至少维护一项不良项。'); return }
    const missingName = items.findIndex((item) => !item.name)
    if (missingName >= 0) { setFormError('第 ' + (missingName + 1) + ' 行不良项缺少名称。'); return }
    const missingCode = items.findIndex((item) => !item.code)
    if (missingCode >= 0) { setFormError('第 ' + (missingCode + 1) + ' 行不良项缺少编码。'); return }
    const codes = new Set()
    const duplicate = items.findIndex((item) => {
      if (codes.has(item.code)) return true
      codes.add(item.code)
      return false
    })
    if (duplicate >= 0) { setFormError('第 ' + (duplicate + 1) + ' 行不良项编码重复。'); return }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        name: form.name.trim(),
        inspection_type: form.inspection_type,
        status: form.status,
        remark: form.remark ? form.remark.trim() : '',
        items,
      }
      if (form.code.trim()) payload.code = form.code.trim()
      const result = form.id
        ? await api.put('/quality/defect-templates/' + form.id, payload)
        : await api.post('/quality/defect-templates', payload)
      toast((form.id ? '不良项模板已保存' : '不良项模板已创建') +
        (result && result.row ? '：' + result.row.code : ''), 'success')
      setFormOpen(false)
      setForm(null)
      detailQuery.reload()
      listQuery.reload()
      metaQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const removeTemplate = async (row) => {
    const ok = await confirm({
      title: '删除不良项模板',
      description: '确定删除「' + (row.code || '') + ' · ' + (row.name || '') + '」吗？已导入检验标准的不良项不受影响；内置模板删除后不会重新生成。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/quality/defect-templates/' + row.id)
      toast('不良项模板已删除', 'success')
      setDetailId(0)
      listQuery.reload()
      metaQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的不良项模板', 'warning'); return }
    downloadCsv('不良项模板.csv',
      ['模板编码', '模板名称', '检验类型', '状态', '不良项数', '严重度分布', '说明', '更新时间'],
      rows.map((row) => [
        row.code,
        row.name,
        row.type_label || typeLabels[row.inspection_type] || row.inspection_type,
        row.status === 'active' ? '启用' : '停用',
        row.item_count || 0,
        severitySummaryOf(row.severity_counts),
        row.remark || '',
        row.updated_at || '',
      ]))
    toast('已导出 ' + rows.length + ' 个不良项模板', 'success')
  }

  const columns = [
    { key: 'code', title: '模板编码', width: 132, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '模板名称', width: 220, render: (row) => row.name },
    {
      key: 'type_label', title: '检验类型', width: 104,
      render: (row) => <Badge tone="sky">{row.type_label || typeLabels[row.inspection_type] || row.inspection_type}</Badge>,
    },
    { key: 'item_count', title: '不良项', width: 76, align: 'right', render: (row) => qty(row.item_count, 0) },
    { key: 'severity', title: '严重度分布', width: 150, render: (row) => <span className="erp-small erp-muted">{severitySummaryOf(row.severity_counts)}</span> },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'updated_at', title: '更新时间', width: 150, render: (row) => dateTime(row.updated_at) || <span className="erp-dim">—</span> },
    {
      key: 'actions', title: '操作', width: 90, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', label: '编辑', onClick: () => openEdit(row) },
            { key: 'delete', label: '删除', danger: true, onClick: () => removeTemplate(row) },
          ]} />
        </div>
      ),
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailItems = detailRow && Array.isArray(detailRow.items) ? detailRow.items : []

  return (
    <div>
      <PageHeader
        title="不良项模板"
        subtitle={(company.short_name || company.name || '公司') + ' · 维护各类检验的常用不良项清单，检验标准编辑时可按检验类型从模板导入'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="plus" variant="primary" onClick={openCreate}>新建模板</Button>
          </>
        )}
      />

      {meta.builtin_seeded ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
          <Icon name="info" size={14} />
          <span>内置来料 / 过程 / 成品 / 出货四套常用模板已补齐，可修改、停用或删除；修改与删除后不会重新生成。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="模板总数" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="clipboard" foot={<span>筛选范围内模板数</span>} />
        <Kpi label="启用" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.active, 0)} icon="check-circle" foot={<span>可供检验标准导入</span>} />
        <Kpi label="停用" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.inactive, 0)} icon="x-circle" foot={<span>保留历史，不再导入</span>} />
        <Kpi label="不良项条目" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.item_count, 0)} icon="alert-triangle" tone="accent" foot={<span>筛选范围内条目合计</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索编码、名称、说明或不良项" />
            <Select value={type} onChange={(event) => changeFilter(setType)(event.target.value)} options={typeOptions} placeholder="全部检验类型" size="sm" />
            <Select value={status} onChange={(event) => changeFilter(setStatus)(event.target.value)} options={statusOptions} placeholder="全部状态" size="sm" />
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">编码规则 {meta.code_pattern || 'BT-YYYYMM-####'}{meta.next_code ? ' · 下一个 ' + meta.next_code : ''}</span>
            <span className="erp-small erp-muted">共 {total} 个</span>
            <Button size="sm" icon="refresh" onClick={() => { listQuery.reload(); metaQuery.reload() }}>刷新</Button>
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
          emptyTitle="还没有不良项模板"
          emptyDescription="按来料、过程、成品、出货等检验类型维护常用不良项清单，检验标准表单即可一键导入并合并去重。"
          emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建模板</Button>}
        />
      )}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑不良项模板' : '新建不良项模板'}
        subtitle="模板按检验类型维护；编码留空自动生成 BT-期间-流水，检验标准导入只复制条目快照。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '创建模板'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="模板编码" hint={'留空自动生成 ' + (meta.code_pattern || 'BT-YYYYMM-####')}>
                <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="自动生成" />
              </Field>
              <Field label="模板名称" required>
                <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 来料检验通用不良项模板" />
              </Field>
              <Field label="检验类型" required>
                <Select value={form.inspection_type} onChange={(event) => setForm({ ...form, inspection_type: event.target.value })} options={typeOptions} />
              </Field>
              <Field label="状态">
                <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={statusOptions} />
              </Field>
              <Field label="说明" span={2}>
                <Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="适用范围或维护说明" />
              </Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">不良项（{(form.items || []).length} 项）</div>
              <div className="erp-small erp-muted">导入检验标准时按当前顺序追加，编码重复的条目会被跳过</div>
            </div>
            <DefectItemsEditor items={form.items || []} onChange={(next) => setForm({ ...form, items: next })} />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.code + ' · ' + detailRow.name : '不良项模板详情'}
        subtitle={detailRow ? (detailRow.type_label || typeLabels[detailRow.inspection_type] || '') + ' · ' + (detailRow.status === 'active' ? '启用' : '停用') : '正在读取不良项模板'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="trash" variant="outline" onClick={() => removeTemplate(detailRow)}>删除</Button>
            <Button icon="edit" variant="primary" onClick={() => openEdit(detailRow)}>编辑模板</Button>
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取不良项模板…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '模板编码', value: detailRow.code },
              { label: '模板名称', value: detailRow.name },
              { label: '检验类型', value: detailRow.type_label || typeLabels[detailRow.inspection_type] || '—' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '不良项', value: detailRow.item_count + ' 项' },
              { label: '严重度分布', value: severitySummaryOf(detailRow.severity_counts) },
              { label: '创建时间', value: dateTime(detailRow.created_at) },
              { label: '更新时间', value: dateTime(detailRow.updated_at) },
              { label: '说明', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>不良项明细（{detailItems.length} 项）</div>
            {(detailItems.length
              ? <DataTable dense rows={detailItems} rowKey={(row, index) => index} columns={ITEM_COLUMNS} loading={false} selectable={false} filterable={false} />
              : <div className="erp-warning-box is-warning"><Icon name="alert-triangle" size={14} /><span>该模板没有不良项条目，请在编辑里至少维护一项。</span></div>)}
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              检验标准编辑时可在不良项区选择本模板导入；导入只复制条目快照，不记录来源，也不回写已有标准。
            </div>
          </>
        ) : <ErrorBlock error="未返回不良项模板数据" />}
      </Drawer>
    </div>
  )
}
