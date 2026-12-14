/**
 * 计量单位：单位编码、符号、分组与换算率维护。
 *
 * 单位走基础资料通用 CRUD（/basedata/units），物料等主数据引用这里的单位符号；
 * 换算率表示 1 个该单位等于多少个基本单位。宿主接口未就绪时页面按空值兜底：
 * 缺字段、空行、接口错误与加载态都只影响展示，不阻塞其他页面。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, LoadingBlock,
  PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Switch, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { qty } from '../../format.js'

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

const DEFAULT_GROUPS = ['数量', '重量', '长度', '面积', '体积', '时间', '其他']

const EMPTY_FORM = {
  code: '', name: '', symbol: '', group_name: '', rate: '1', is_base: false, status: 'active', remark: '',
}

function textOf(value) {
  return value === undefined || value === null ? '' : String(value)
}

function groupOf(row) {
  const name = textOf(row && row.group_name).trim()
  return name || '未分组'
}

function isBaseOf(row) {
  const value = row && row.is_base
  return value === true || value === '1' || Number(value) === 1
}

function rateOf(row) {
  const value = Number(row && row.rate)
  return Number.isFinite(value) && value > 0 ? value : 1
}

function keyOf(row) {
  if (!row) return ''
  const id = row.id
  return id === undefined || id === null || id === '' ? textOf(row.code) : id
}

function downloadCsv(filename, headers, rows) {
  const escape = (value) => '"' + textOf(value).replace(/"/g, '""') + '"'
  const lines = [headers.map(escape).join(',')]
  for (const row of rows) lines.push(row.map(escape).join(','))
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.documentElement.appendChild(link)
  link.click()
  document.documentElement.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 800)
}

export default function UnitsPage() {
  const { toast, confirm } = useErp()
  const listQuery = useQuery('/basedata/units', { pageSize: 1000 })
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [group, setGroup] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [lastGenerated, setLastGenerated] = useState(null)

  const rows = (() => {
    const data = listQuery.data
    if (!data) return []
    if (Array.isArray(data.rows)) return data.rows.filter(Boolean)
    if (Array.isArray(data)) return data.filter(Boolean)
    return []
  })()

  const groups = useMemo(() => {
    const names = new Set(DEFAULT_GROUPS)
    for (const row of rows) {
      const name = groupOf(row)
      if (name && name !== '未分组') names.add(name)
    }
    return [...names]
  }, [rows])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (status && textOf(row.status) !== status) return false
      if (group && groupOf(row) !== group) return false
      if (needle) {
        const haystack = [row.code, row.name, row.symbol, row.group_name, row.remark]
          .map((value) => textOf(value).toLowerCase()).join(' ')
        if (!haystack.includes(needle)) return false
      }
      return true
    })
  }, [rows, status, group, search])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { setPage(1) }, [search, status, group, pageSize])
  useEffect(() => { if (page > pages) setPage(pages) }, [page, pages])

  const pagedRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const activeCount = rows.filter((row) => textOf(row.status) === 'active').length
  const baseCount = rows.filter((row) => isBaseOf(row)).length
  const groupCount = new Set(rows.map((row) => groupOf(row))).size
  const errorMessage = listQuery.error && listQuery.error.message ? String(listQuery.error.message) : ''
  const backendMissing = Boolean(listQuery.error) && /未知的基础资料实体|接口不存在|404/.test(errorMessage)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, group_name: group && group !== '未分组' ? group : '' })
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      code: textOf(row.code),
      name: textOf(row.name),
      symbol: textOf(row.symbol),
      group_name: textOf(row.group_name),
      rate: String(rateOf(row)),
      is_base: isBaseOf(row),
      status: textOf(row.status) || 'active',
      remark: textOf(row.remark),
    })
    setFormError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setEditing(null)
    setFormError('')
  }

  const save = async () => {
    const name = textOf(form.name).trim()
    if (!name) {
      setFormError('请填写单位名称。')
      return
    }
    const rate = Number(form.rate)
    if (!Number.isFinite(rate) || rate <= 0) {
      setFormError('换算率必须是大于 0 的数字。基本单位填 1。')
      return
    }
    const payload = {
      code: textOf(form.code).trim(),
      name,
      symbol: textOf(form.symbol).trim(),
      group_name: textOf(form.group_name).trim(),
      rate,
      is_base: form.is_base ? 1 : 0,
      status: textOf(form.status) || 'active',
      remark: textOf(form.remark).trim(),
    }
    // 编码留空时交给宿主按编码规则生成，不提交空字符串，避免覆盖自动编码。
    if (!payload.code) delete payload.code
    setBusy(true)
    setFormError('')
    try {
      const result = editing
        ? await api.put('/basedata/units/' + encodeURIComponent(keyOf(editing)), payload)
        : await api.post('/basedata/units', payload)
      const savedRow = result && result.row ? result.row : null
      const generatedCode = !editing && !payload.code && savedRow ? textOf(savedRow.code) : ''
      if (editing) {
        toast('单位已保存', 'success')
      } else if (generatedCode) {
        toast('已新增单位，编码 ' + generatedCode, 'success')
        setLastGenerated({ label: name, code: generatedCode })
      } else {
        toast('已新增单位', 'success')
      }
      setDrawerOpen(false)
      setEditing(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const base = isBaseOf(row)
    const ok = await confirm({
      title: '删除计量单位',
      description: '确定删除「' + (textOf(row.name) || textOf(row.code)) + '」吗？' +
        (base ? '这是基本单位，删除后同分组的换算会失去基准；' : '') +
        '已被物料引用的单位无法删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/basedata/units/' + encodeURIComponent(keyOf(row)))
      toast('单位已删除', 'success')
      listQuery.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除失败', 'danger')
    }
  }

  const exportCsv = () => {
    const headers = ['单位编码', '单位名称', '符号', '分组', '换算率', '基本单位', '状态', '备注']
    const lines = filtered.map((row) => [
      textOf(row.code), textOf(row.name), textOf(row.symbol), groupOf(row), rateOf(row),
      isBaseOf(row) ? '是' : '否', textOf(row.status) === 'active' ? '启用' : '停用', textOf(row.remark),
    ])
    downloadCsv('计量单位-' + new Date().toISOString().slice(0, 10) + '.csv', headers, lines)
  }

  const columns = [
    { key: 'code', title: '单位编码', width: 100, render: (row) => textOf(row.code) || <span className="erp-dim">—</span> },
    {
      key: 'name', title: '单位名称', width: 140,
      render: (row) => <b>{textOf(row.name) || <span className="erp-dim">—</span>}</b>,
    },
    { key: 'symbol', title: '符号', width: 76, render: (row) => textOf(row.symbol) || <span className="erp-dim">—</span> },
    { key: 'group_name', title: '分组', width: 92, render: (row) => groupOf(row) },
    {
      key: 'rate', title: '换算率', width: 96, align: 'right',
      render: (row) => <span className="erp-num">{qty(rateOf(row), 4)}</span>,
    },
    {
      key: 'is_base', title: '基本单位', width: 84, align: 'center',
      render: (row) => (isBaseOf(row) ? <Badge tone="accent">基本单位</Badge> : <span className="erp-dim">—</span>),
    },
    { key: 'status', title: '状态', width: 68, render: (row) => <StatusBadge status={textOf(row.status) || 'active'} /> },
    { key: 'remark', title: '备注', optional: true, render: (row) => textOf(row.remark) || <span className="erp-dim">—</span> },
    {
      key: 'actions', title: '操作', width: 96, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', icon: 'edit', label: '编辑', onClick: () => openEdit(row) },
            { key: 'delete', icon: 'trash', label: '删除', danger: true, onClick: () => remove(row) },
          ]} />
        </div>
      ),
    },
  ]

  const header = (
    <PageHeader
      title="计量单位"
      subtitle="单位档案定义物料的计量口径与换算关系；新增时编码留空会按单位编码规则自动生成。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          <Button icon="download" onClick={exportCsv} disabled={!filtered.length}>导出</Button>
          <Button icon="plus" variant="primary" onClick={openCreate}>新增单位</Button>
        </>
      )}
    />
  )

  if (listQuery.error) {
    return (
      <div>
        {header}
        {backendMissing ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
            <Icon name="alert-triangle" size={14} />
            <span>宿主尚未提供计量单位的基础资料实体。本页已做空值兜底，待后端创建 units 表并接入 /basedata/units 后即可自动恢复。</span>
          </div>
        ) : null}
        <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} />
      </div>
    )
  }
  if (listQuery.loading && !listQuery.data) {
    return <div>{header}<LoadingBlock label="正在读取计量单位…" rows={6} /></div>
  }

  return (
    <div>
      {header}

      {lastGenerated ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="check-circle" size={14} />
          <span>已新增「{lastGenerated.label}」，宿主按编码规则生成编码：<b>{lastGenerated.code}</b>。</span>
          <Button size="xs" variant="ghost" style={{ marginLeft: 'auto' }} onClick={() => setLastGenerated(null)}>知道了</Button>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="单位总数" value={rows.length} foot="含停用单位" icon="scale" />
        <Kpi label="启用单位" value={activeCount} foot="可被物料与单据引用" icon="check-circle" />
        <Kpi label="基本单位" value={baseCount} foot="换算率的基准口径" icon="flag" />
        <Kpi label="单位分组" value={groupCount} foot={groups.slice(0, 3).join(' / ') + (groups.length > 3 ? ' 等' : '')} icon="list" />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索单位编码 / 名称 / 符号" />
            <Select value={status} onChange={(event) => setStatus(event.target.value)} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
            <Select
              value={group}
              onChange={(event) => setGroup(event.target.value)}
              options={groups.map((name) => ({ value: name, label: name }))}
              placeholder="全部分组"
              size="sm"
            />
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {rows.length} 个 · 筛选 {filtered.length} 个</span>}
      />

      <DataTable
        dense
        columns={columns}
        rows={pagedRows}
        rowKey={(row) => keyOf(row)}
        loading={listQuery.loading}
        onRowClick={openEdit}
        summary={[
          { label: '筛选合计', value: filtered.length + ' 个' },
          { label: '基本单位', value: filtered.filter((row) => isBaseOf(row)).length + ' 个' },
        ]}
        footer={<Pagination page={page} pageSize={pageSize} total={filtered.length} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />}
        emptyTitle="还没有计量单位"
        emptyDescription="单位档案用于物料、库存与单据的计量口径；新增后即可在物料中选择，支持按分组与换算率维护。"
        emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增单位</Button>}
      />

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑计量单位' : '新增计量单位'}
        subtitle={editing ? '修改单位档案后，引用该单位的物料保持原有文本口径' : '编码留空时由宿主按单位编码规则生成'}
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存修改' : '创建单位'}</Button>
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <FormGrid columns={2}>
          <Field label="单位编码" hint={editing ? '编码唯一，已被引用的单位建议不要修改' : '留空时按编码规则自动生成，保存后显示生成结果'}>
            <Input
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value })}
              placeholder={editing ? '如 UNIT-01' : '留空自动生成'}
            />
          </Field>
          <Field label="单位名称" required hint="如 件、千克、米、箱">
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 件" />
          </Field>
          <Field label="单位符号" hint="物料与单据展示使用，如 pcs、kg、m">
            <Input value={form.symbol} onChange={(event) => setForm({ ...form, symbol: event.target.value })} placeholder="如 pcs" />
          </Field>
          <Field label="单位分组" hint="同组内应只有一个基本单位">
            <Select
              value={form.group_name}
              onChange={(event) => setForm({ ...form, group_name: event.target.value })}
              options={groups.map((name) => ({ value: name, label: name }))}
              placeholder="请选择分组"
            />
          </Field>
          <Field label="换算率" hint="1 个该单位等于多少基本单位；基本单位填 1">
            <Input type="number" min="0" step="0.0001" value={form.rate} onChange={(event) => setForm({ ...form, rate: event.target.value })} placeholder="1" inputMode="decimal" />
          </Field>
          <Field label="基本单位" hint="分组内的换算基准">
            <div style={{ display: 'flex', alignItems: 'center', height: 30 }}>
              <Switch checked={form.is_base} onChange={(value) => { setForm({ ...form, is_base: value, rate: value ? '1' : form.rate }) }} label={form.is_base ? '是' : '否'} />
            </div>
          </Field>
          <Field label="启用状态">
            <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
          </Field>
          <Field label="备注" span={2}>
            <Textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} rows={2} placeholder="换算说明等" />
          </Field>
        </FormGrid>
      </Drawer>
    </div>
  )
}
