/**
 * 研发项目模板设置：维护项目创建时可套用的阶段、任务清单与里程碑清单。
 *
 * 模板不保存日期：任务只填工期天数、里程碑只填相对项目开始日期的天数，创建项目时
 * 由宿主按项目计划开始日期推算任务起止与里程碑计划日期。列表按状态 / 阶段 / 关键字过滤，
 * 新建与编辑走同一个抽屉，任务与里程碑在抽屉内逐行编辑；被项目引用的模板只能停用不能删除。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, IconButton, Input, Kpi,
  LoadingBlock, PageHeader, Pagination, RowActions, SearchInput, Section, Select, StatusBadge,
  Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime } from '../../format.js'

const FALLBACK_META = {
  statuses: [{ id: 'active', label: '启用' }, { id: 'inactive', label: '停用' }],
  phases: [
    { id: 'concept', label: '概念' }, { id: 'design', label: '设计' },
    { id: 'prototype', label: '样机' }, { id: 'verification', label: '验证' },
    { id: 'release', label: '量产导入' },
  ],
  note: '模板用于创建研发项目：套用后按模板阶段、任务工期与里程碑相对天数生成任务与里程碑，生成后仍可在项目内调整。',
}

const TASK_GRID = '26px minmax(150px, 2fr) minmax(90px, 1fr) 84px minmax(130px, 1.4fr) 32px'
const MILESTONE_GRID = '26px minmax(150px, 1.6fr) minmax(100px, 1fr) 84px minmax(130px, 1.3fr) 32px'

function metaListOf(meta, key, fallback) {
  const list = meta && Array.isArray(meta[key]) ? meta[key].filter((item) => item && item.id) : []
  return list.length ? list : fallback
}

function emptyTaskRow() {
  return { name: '', owner: '', duration_days: '5', deliverable: '' }
}

function emptyMilestoneRow() {
  return { name: '', gate: '', offset_days: '10', deliverable: '' }
}

function emptyForm() {
  return {
    id: 0,
    name: '',
    description: '',
    phase: 'concept',
    status: 'active',
    tasks: [emptyTaskRow()],
    milestones: [emptyMilestoneRow()],
  }
}

function formOf(template) {
  return {
    id: template.id,
    name: template.name || '',
    description: template.description || '',
    phase: template.phase || 'concept',
    status: template.status || 'active',
    tasks: Array.isArray(template.tasks) && template.tasks.length
      ? template.tasks.map((task) => ({
        name: task.name || '',
        owner: task.owner || '',
        duration_days: String(task.duration_days === undefined ? 1 : task.duration_days),
        deliverable: task.deliverable || '',
      }))
      : [emptyTaskRow()],
    milestones: Array.isArray(template.milestones) && template.milestones.length
      ? template.milestones.map((milestone) => ({
        name: milestone.name || '',
        gate: milestone.gate || '',
        offset_days: String(milestone.offset_days === undefined ? 0 : milestone.offset_days),
        deliverable: milestone.deliverable || '',
      }))
      : [emptyMilestoneRow()],
  }
}

function textOf(value) {
  return value === undefined || value === null ? '' : String(value)
}

/** 去掉完全空白的行；只要填了任一字段就必须有名称，避免保存出没有名字的条目。 */
function cleanTasksOf(rows) {
  const result = []
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index] || {}
    const name = textOf(row.name).trim()
    const touched = textOf(row.owner).trim() !== '' || textOf(row.deliverable).trim() !== '' || Number(row.duration_days) > 0
    if (!name) {
      if (touched) return { error: '第 ' + (index + 1) + ' 条模板任务缺少任务名称。' }
      continue
    }
    const duration = Number(row.duration_days === '' ? 1 : row.duration_days)
    if (!Number.isInteger(duration) || duration < 1) {
      return { error: '第 ' + (index + 1) + ' 条模板任务的工期天数必须是正整数。' }
    }
    result.push({ name, owner: textOf(row.owner).trim(), duration_days: duration, deliverable: textOf(row.deliverable).trim() })
  }
  return { tasks: result }
}

function cleanMilestonesOf(rows) {
  const result = []
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index] || {}
    const name = textOf(row.name).trim()
    const touched = textOf(row.gate).trim() !== '' || textOf(row.deliverable).trim() !== '' || Number(row.offset_days) > 0
    if (!name) {
      if (touched) return { error: '第 ' + (index + 1) + ' 条模板里程碑缺少名称。' }
      continue
    }
    const offset = Number(row.offset_days === '' ? 0 : row.offset_days)
    if (!Number.isInteger(offset) || offset < 0) {
      return { error: '第 ' + (index + 1) + ' 条模板里程碑的相对天数必须是非负整数。' }
    }
    result.push({ name, gate: textOf(row.gate).trim(), offset_days: offset, deliverable: textOf(row.deliverable).trim() })
  }
  return { milestones: result }
}

export default function RndProjectTemplatesPage() {
  const { toast, confirm } = useErp()
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [phase, setPhase] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const metaQuery = useQuery('/rnd-project-templates/meta')
  const meta = metaQuery.data || {}
  const statuses = metaListOf(meta, 'statuses', FALLBACK_META.statuses)
  const phases = metaListOf(meta, 'phases', FALLBACK_META.phases)
  const note = meta.note || FALLBACK_META.note

  const listQuery = useQuery('/rnd-project-templates', { status, phase, q: search, page, pageSize })
  const rows = listQuery.data && Array.isArray(listQuery.data.rows) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = listQuery.data && listQuery.data.summary ? listQuery.data.summary : {}

  useEffect(() => { setPage(1) }, [search, status, phase])

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [formBusy, setFormBusy] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = async (row) => {
    setEditing(row)
    setForm(null)
    setFormError('')
    setDrawerOpen(true)
    try {
      const data = await api.get('/rnd-project-templates/' + row.id)
      const template = data && data.row ? data.row : null
      if (!template) throw new Error('宿主未返回模板详情')
      setForm(formOf(template))
    } catch (error) {
      setFormError(error && error.message ? error.message : '读取模板详情失败')
    }
  }

  const closeDrawer = () => {
    if (formBusy) return
    setDrawerOpen(false)
    setEditing(null)
    setForm(null)
    setFormError('')
  }

  const updateForm = (field, value) => setForm((prev) => (prev ? { ...prev, [field]: value } : prev))

  const updateTask = (index, field, value) => setForm((prev) => {
    if (!prev) return prev
    const tasks = prev.tasks.slice()
    tasks[index] = { ...tasks[index], [field]: value }
    return { ...prev, tasks }
  })

  const addTask = () => setForm((prev) => (prev ? { ...prev, tasks: [...prev.tasks, emptyTaskRow()] } : prev))
  const removeTask = (index) => setForm((prev) => (prev ? { ...prev, tasks: prev.tasks.filter((item, position) => position !== index) } : prev))
  const updateMilestone = (index, field, value) => setForm((prev) => {
    if (!prev) return prev
    const milestones = prev.milestones.slice()
    milestones[index] = { ...milestones[index], [field]: value }
    return { ...prev, milestones }
  })
  const addMilestone = () => setForm((prev) => (prev ? { ...prev, milestones: [...prev.milestones, emptyMilestoneRow()] } : prev))
  const removeMilestone = (index) => setForm((prev) => (prev ? { ...prev, milestones: prev.milestones.filter((item, position) => position !== index) } : prev))

  const submit = async () => {
    if (!form) return
    const name = textOf(form.name).trim()
    if (!name) { setFormError('请填写模板名称。'); return }
    const taskResult = cleanTasksOf(form.tasks)
    if (taskResult.error) { setFormError(taskResult.error); return }
    const milestoneResult = cleanMilestonesOf(form.milestones)
    if (milestoneResult.error) { setFormError(milestoneResult.error); return }
    const payload = {
      name,
      description: textOf(form.description).trim(),
      phase: form.phase,
      status: form.status,
      tasks: taskResult.tasks,
      milestones: milestoneResult.milestones,
    }
    setFormBusy(true)
    setFormError('')
    try {
      const saved = editing
        ? await api.put('/rnd-project-templates/' + editing.id, payload)
        : await api.post('/rnd-project-templates', payload)
      const savedRow = saved && saved.row ? saved.row : null
      toast((editing ? '研发项目模板已保存' : '研发项目模板已创建') + (savedRow ? '：' + savedRow.code : ''), 'success')
      setDrawerOpen(false)
      setEditing(null)
      setForm(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存研发项目模板失败')
    } finally {
      setFormBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除研发项目模板',
      description: '删除模板「' + row.name + '」后不可恢复；已被研发项目引用的模板不能删除，可改为停用。',
      confirmText: '删除模板',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/rnd-project-templates/' + row.id)
      toast('研发项目模板已删除：' + row.code, 'success')
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除研发项目模板失败', 'danger')
    }
  }

  const columns = [
    { key: 'code', title: '模板编码', width: 138, render: (row) => <span className="erp-strong">{row.code}</span> },
    {
      key: 'name', title: '模板名称', width: 230,
      render: (row) => (
        <span>
          <span className="erp-strong">{row.name}</span>
          {row.description ? <span className="erp-small erp-muted" style={{ display: 'block' }}>{row.description}</span> : null}
        </span>
      ),
    },
    { key: 'phase_label', title: '初始阶段', width: 90, render: (row) => <Badge tone="neutral">{row.phase_label}</Badge> },
    { key: 'tasks', title: '任务', width: 76, render: (row) => <span className="erp-small">{row.task_total} 条</span> },
    { key: 'milestones', title: '里程碑', width: 80, render: (row) => <span className="erp-small">{row.milestone_total} 条</span> },
    { key: 'plan_days', title: '计划跨度', width: 90, render: (row) => <span className="erp-small">{row.plan_days} 天</span> },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'updated_at', title: '更新时间', width: 128, render: (row) => <span className="erp-small">{dateTime(row.updated_at)}</span> },
    {
      key: 'actions', title: '操作', width: 132, sticky: 'right',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', label: '编辑模板', onClick: () => { void openEdit(row) } },
            { key: 'delete', label: '删除模板', danger: true, onClick: () => { void remove(row) } },
          ]} />
        </div>
      ),
    },
  ]

  const renderTasks = () => {
    if (!form) return null
    return (
      <Section
        title="任务清单"
        icon="list"
        flush
        extra={<Button size="xs" icon="plus" onClick={addTask}>添加任务</Button>}
      >
        <div style={{ padding: '8px 14px 14px' }}>
          <div className="erp-row erp-small erp-muted" style={{ display: 'grid', gridTemplateColumns: TASK_GRID, gap: 8, marginBottom: 6 }}>
            <span>#</span><span>任务名称</span><span>默认负责人</span><span>工期（天）</span><span>交付物</span><span />
          </div>
          {form.tasks.length ? form.tasks.map((task, index) => (
            <div key={index} style={{ display: 'grid', gridTemplateColumns: TASK_GRID, gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <span className="erp-small erp-muted">{index + 1}</span>
              <Input size="sm" value={task.name} placeholder="如：结构详细设计"
                onChange={(event) => updateTask(index, 'name', event.target.value)} />
              <Input size="sm" value={task.owner} placeholder="如：结构工程师"
                onChange={(event) => updateTask(index, 'owner', event.target.value)} />
              <Input size="sm" type="number" min="1" value={task.duration_days} ariaLabel="工期天数"
                onChange={(event) => updateTask(index, 'duration_days', event.target.value)} />
              <Input size="sm" value={task.deliverable} placeholder="如：3D 模型与工程图"
                onChange={(event) => updateTask(index, 'deliverable', event.target.value)} />
              <IconButton icon="trash" label={'删除第 ' + (index + 1) + ' 条任务'} onClick={() => removeTask(index)} />
            </div>
          )) : (
            <div className="erp-warning-box is-info" style={{ margin: 0 }}>
              <Icon name="info" size={14} /><span>当前没有任务条目；套用模板创建项目时不会生成任务。</span>
            </div>
          )}
          <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
            任务按清单顺序与工期天数依次排期，项目创建后仍可调整日期、负责人与进度。
          </div>
        </div>
      </Section>
    )
  }

  const renderMilestones = () => {
    if (!form) return null
    return (
      <Section
        title="里程碑清单"
        icon="flag"
        flush
        extra={<Button size="xs" icon="plus" onClick={addMilestone}>添加里程碑</Button>}
      >
        <div style={{ padding: '8px 14px 14px' }}>
          <div className="erp-row erp-small erp-muted" style={{ display: 'grid', gridTemplateColumns: MILESTONE_GRID, gap: 8, marginBottom: 6 }}>
            <span>#</span><span>里程碑名称</span><span>阶段门</span><span>相对天数</span><span>交付物</span><span />
          </div>
          {form.milestones.length ? form.milestones.map((milestone, index) => (
            <div key={index} style={{ display: 'grid', gridTemplateColumns: MILESTONE_GRID, gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <span className="erp-small erp-muted">{index + 1}</span>
              <Input size="sm" value={milestone.name} placeholder="如：设计冻结"
                onChange={(event) => updateMilestone(index, 'name', event.target.value)} />
              <Input size="sm" value={milestone.gate} placeholder="如：设计评审"
                onChange={(event) => updateMilestone(index, 'gate', event.target.value)} />
              <Input size="sm" type="number" min="0" value={milestone.offset_days} ariaLabel="相对天数"
                onChange={(event) => updateMilestone(index, 'offset_days', event.target.value)} />
              <Input size="sm" value={milestone.deliverable} placeholder="如：设计冻结清单"
                onChange={(event) => updateMilestone(index, 'deliverable', event.target.value)} />
              <IconButton icon="trash" label={'删除第 ' + (index + 1) + ' 条里程碑'} onClick={() => removeMilestone(index)} />
            </div>
          )) : (
            <div className="erp-warning-box is-info" style={{ margin: 0 }}>
              <Icon name="info" size={14} /><span>当前没有里程碑条目；套用模板创建项目时不会生成里程碑。</span>
            </div>
          )}
          <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
            相对天数从项目计划开始日期起算，0 表示开始当天；阶段门用于项目里程碑的阶段评审标记。
          </div>
        </div>
      </Section>
    )
  }

  return (
    <div>
      <PageHeader
        title="研发项目模板"
        subtitle="维护研发项目创建时可套用的阶段、任务清单与里程碑清单；模板只保存工期与相对天数，不绑定具体日期。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
            <Button icon="plus" variant="primary" onClick={openCreate}>新建模板</Button>
          </>
        )}
      />

      <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
        <Icon name="info" size={14} />
        <span>{note}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 10 }}>
        <Kpi label="模板总数" value={listQuery.loading && !listQuery.data ? '—' : (summary.total || 0)} icon="layers"
          foot={<span>研发项目创建时可选用</span>} />
        <Kpi label="启用模板" value={listQuery.loading && !listQuery.data ? '—' : (summary.active || 0)} icon="check-circle"
          foot={<span>停用 {summary.inactive || 0} 个</span>} />
        <Kpi label="任务条目" value={listQuery.loading && !listQuery.data ? '—' : (summary.task_items || 0)} icon="list"
          foot={<span>所有模板的任务合计</span>} />
        <Kpi label="里程碑条目" value={listQuery.loading && !listQuery.data ? '—' : (summary.milestone_items || 0)} icon="flag"
          foot={<span>所有模板的里程碑合计</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索模板编码、名称或说明" />
            <Select value={status} onChange={(event) => setStatus(event.target.value)} size="sm"
              options={[{ value: '', label: '全部状态' }].concat(statuses.map((item) => ({ value: item.id, label: item.label })))} />
            <Select value={phase} onChange={(event) => setPhase(event.target.value)} size="sm"
              options={[{ value: '', label: '全部阶段' }].concat(phases.map((item) => ({ value: item.id, label: item.label })))} />
          </>
        )}
        right={<span className="erp-small erp-muted">共 {total} 个研发项目模板</span>}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => { void openEdit(row) }}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle={status || phase || search ? '没有匹配的研发项目模板' : '还没有研发项目模板'}
          emptyDescription="模板定义项目阶段、任务清单与里程碑清单；新建研发项目时选择模板即可自动生成任务与里程碑。"
          emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建模板</Button>}
        />
      )}

      <Drawer
        open={drawerOpen}
        width="xl"
        title={editing ? '编辑研发项目模板' : '新建研发项目模板'}
        subtitle="模板保存阶段、任务清单（名称 / 默认负责人 / 工期天数 / 交付物）与里程碑清单（名称 / 阶段门 / 相对天数 / 交付物）。"
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={formBusy}>取消</Button>
            <Button variant="primary" icon="save" onClick={submit} busy={formBusy} disabled={!form}>
              {editing ? '保存模板' : '创建模板'}
            </Button>
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} /><span>{formError}</span></div> : null}
        {!form ? <LoadingBlock label="正在读取研发项目模板详情…" rows={4} /> : (
          <>
            <FormGrid columns={3}>
              <Field label="模板名称" required span={2}>
                <Input value={form.name} onChange={(event) => updateForm('name', event.target.value)} placeholder="如：标准 NPI 研发项目模板" />
              </Field>
              <Field label="启用状态">
                <Select value={form.status} onChange={(event) => updateForm('status', event.target.value)}
                  options={statuses.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="初始阶段" hint="套用模板创建项目时带出的项目阶段">
                <Select value={form.phase} onChange={(event) => updateForm('phase', event.target.value)}
                  options={phases.map((item) => ({ value: item.id, label: item.label }))} />
              </Field>
              <Field label="模板说明" span={2}>
                <Input value={form.description} onChange={(event) => updateForm('description', event.target.value)}
                  placeholder="适用场景、产品线或流程约束" />
              </Field>
            </FormGrid>
            <div style={{ marginTop: 12 }}>{renderTasks()}</div>
            <div style={{ marginTop: 12 }}>{renderMilestones()}</div>
            <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
              已创建的项目不会随模板修改而变化；已被项目引用的模板只能停用，不能删除。
            </div>
          </>
        )}
      </Drawer>
    </div>
  )
}
