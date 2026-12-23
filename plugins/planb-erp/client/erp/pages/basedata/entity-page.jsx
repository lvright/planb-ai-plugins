/**
 * 基础资料通用页面：列表 + 搜索 + 抽屉表单 + 删除引用校验。
 *
 * 页面完全由 basedata/configs.js 驱动，新增一类主数据只需要加配置与导航项。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useFocusDetail } from '../../focus.js'
import { ENTITY_PAGES } from './configs.js'
import {
  Badge, Button, DataTable, Drawer, EmptyState, ErrorBlock, Field, FormGrid,
  Input, PageHeader, RowActions, SearchInput, Select, StatusBadge, Textarea, Toolbar, cn,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, qty, statusLabel, roleLabel } from '../../format.js'

function downloadCsv(filename, headers, rows) {
  const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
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

function renderCell(column, row) {
  const value = row[column.key]
  if (column.render) return column.render(row)
  if (value === undefined || value === null || value === '') return <span className="erp-dim">—</span>
  switch (column.fmt) {
    case 'money':
      return <span className="erp-num">{money(value)}</span>
    case 'qty':
      return <span className="erp-num">{qty(value)}</span>
    case 'days':
      return <span className="erp-num">{qty(value, 0)} 天</span>
    case 'rate':
      return <span className="erp-num">{Number(value).toFixed(2)}</span>
    case 'date':
      return date(value)
    case 'status':
      return <StatusBadge status={value} />
    case 'role':
      return <Badge tone="sky">{roleLabel(value)}</Badge>
    case 'base':
      return Number(value) === 1 ? <Badge tone="accent">本位币</Badge> : <span className="erp-dim">—</span>
    case 'badge':
      return <Badge tone="neutral">{value}</Badge>
    default:
      return value
  }
}

function suggestCode(config, rows) {
  if (!config.codeField) return ''
  const list = Array.isArray(rows) ? rows : []
  let prefix = ''
  let last = 0
  for (const row of list) {
    const code = String(row[config.codeField] || '')
    const match = /^(.*?)(\d+)$/.exec(code)
    if (!match) continue
    const number = Number(match[2])
    if (number > last) {
      last = number
      prefix = match[1]
    }
  }
  if (!prefix) return ''
  return prefix + String(last + 1).padStart(2, '0')
}

function formValuesOf(config, row, related) {
  const values = {}
  for (const field of config.fields) {
    const actualKey = (config.fieldKey && config.fieldKey[field.key]) || field.key
    let value = row ? row[actualKey] : undefined
    if (value === undefined && row) value = row[field.key]
    if (value === undefined || value === null) value = field.default !== undefined ? field.default : ''
    values[field.key] = value
  }
  return values
}

export default function EntityPage(props) {
  const { entity } = props || {}
  const config = ENTITY_PAGES[entity]
  const apiEntity = (config && config.entity) || entity
  const { toast, confirm } = useErp()
  const [keyword, setKeyword] = useState('')
  const query = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const listQuery = useQuery('/basedata/' + apiEntity, { q: query, status, pageSize: 1000 }, { enabled: Boolean(config) })
  const warehousesQuery = useQuery('/basedata/warehouses', { pageSize: 1000 }, { enabled: Boolean(config) && config.fields.some((field) => field.optionsEntity === 'warehouses') })
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 1000 }, { enabled: Boolean(config) && config.fields.some((field) => field.optionsEntity === 'departments') })
  const customersQuery = useQuery('/basedata/customers', { pageSize: 1000 }, { enabled: Boolean(config) && config.fields.some((field) => field.optionsEntity === 'customers') })
  // 单位档案是可选增强：接口未就绪时物料单位退回手工输入，不阻塞基础资料维护。
  const hasUnitField = Boolean(config) && config.fields.some((field) => field.key === 'unit')
  const unitsQuery = useQuery('/basedata/units', { pageSize: 1000, status: 'active' }, { enabled: hasUnitField })
  const related = {
    warehouses: warehousesQuery.data,
    departments: departmentsQuery.data,
    customers: customersQuery.data,
    units: unitsQuery.data,
  }
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [lastGenerated, setLastGenerated] = useState(null)
  const [focusTarget, setFocusTarget] = useState(0)
  useFocusDetail(entity, (id) => setFocusTarget(Number(id) || 0))

  // 编码留空时按宿主编码规则自动生成；币别等以 code 为主键的实体保持手工编码。
  const autoCode = Boolean(config && config.codeField === 'code' && config.keyField !== 'code')
  const unitOptions = useMemo(() => {
    if (!config || !config.fields.some((field) => field.key === 'unit')) return []
    const data = unitsQuery.data
    const list = data && Array.isArray(data.rows) ? data.rows : []
    const options = []
    const seen = new Set()
    for (const unit of list) {
      if (!unit) continue
      const value = String(unit.symbol || unit.name || unit.code || '').trim()
      if (!value || seen.has(value)) continue
      seen.add(value)
      const name = String(unit.name || unit.code || value)
      options.push({ value, label: unit.symbol && unit.symbol !== unit.name ? name + '（' + unit.symbol + '）' : name })
    }
    const current = form.unit === undefined || form.unit === null ? '' : String(form.unit).trim()
    if (current && !seen.has(current)) options.push({ value: current, label: current })
    return options
  }, [config, unitsQuery.data, form.unit])

  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data && Number.isFinite(Number(listQuery.data.total)) ? Number(listQuery.data.total) : rows.length

  // 跨页面深链（如追溯里的物料 / 上下游单据）：列表已加载就直接打开该行编辑抽屉，未命中再按主键补取
  useEffect(() => {
    if (!config || !focusTarget) return undefined
    const keyField = config.keyField || 'id'
    const row = rows.find((item) => Number(item.id) === focusTarget || String(item[keyField]) === String(focusTarget))
    if (row) {
      setForm(formValuesOf(config, row, related))
      setEditing(row)
      setFormError('')
      setDrawerOpen(true)
      setFocusTarget(0)
      return undefined
    }
    if (listQuery.loading) return undefined
    let alive = true
    api.get('/basedata/' + apiEntity + '/' + encodeURIComponent(String(focusTarget))).then((data) => {
      if (!alive) return
      const fetched = data && data.row
      if (fetched) {
        setForm(formValuesOf(config, fetched, related))
        setEditing(fetched)
        setFormError('')
        setDrawerOpen(true)
      }
      setFocusTarget(0)
    }).catch(() => { if (alive) setFocusTarget(0) })
    return () => { alive = false }
  }, [focusTarget, rows, listQuery.loading])

  if (!config) return <ErrorBlock error={'未知基础资料：' + entity} />

  const openCreate = () => {
    const defaults = formValuesOf(config, null, related)
    // 自动编码实体不再预填建议编码，留空交给宿主编码规则生成；手工编码实体保留递增建议。
    if (config.codeField && !autoCode && !defaults[config.codeField]) defaults[config.codeField] = suggestCode(config, rows)
    setForm(defaults)
    setEditing(null)
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    setForm(formValuesOf(config, row, related))
    setEditing(row)
    setFormError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setEditing(null)
    setFormError('')
  }

  const fieldOptions = (field) => {
    if (Array.isArray(field.options)) {
      return field.options.map((item) => (typeof item === 'string' ? { value: item, label: item } : item))
    }
    if (field.optionsEntity) {
      const data = related[field.optionsEntity]
      const list = data && Array.isArray(data.rows) ? data.rows : []
      return list.map((row) => ({ value: row[field.optionsValue || 'id'], label: row[field.optionsLabel || 'name'] }))
    }
    return []
  }

  const save = async () => {
    const payload = {}
    const codeKey = config.codeField
    for (const field of config.fields) {
      const actualKey = (config.fieldKey && config.fieldKey[field.key]) || field.key
      let value = form[field.key]
      const autoCodeField = Boolean(autoCode && codeKey && field.key === codeKey && !editing)
      if (field.required && !autoCodeField && (value === undefined || value === null || String(value).trim() === '')) {
        setFormError('请填写「' + field.label + '」。')
        return
      }
      // 新增自动编码实体且编码留空：不提交 code，让宿主按编码规则生成。
      if (autoCodeField && (value === undefined || value === null || String(value).trim() === '')) continue
      if (field.type === 'number' || field.optionsEntity) {
        value = value === '' || value === undefined || value === null ? null : Number(value)
        if (field.optionsEntity && !Number.isFinite(value)) continue
      }
      payload[actualKey] = value
    }
    if (editing) {
      const key = config.keyField === 'code' ? editing[config.codeField] : editing.id
      payload[config.keyField || 'id'] = key
    }
    setBusy(true)
    setFormError('')
    try {
      let saved = null
      if (editing) {
        const key = config.keyField === 'code' ? editing[config.codeField] : editing.id
        saved = await api.put('/basedata/' + apiEntity + '/' + encodeURIComponent(key), payload)
      } else {
        saved = await api.post('/basedata/' + apiEntity, payload)
      }
      const savedRow = saved && saved.row ? saved.row : null
      const submittedCode = !editing && codeKey
        ? String(form[codeKey] === undefined || form[codeKey] === null ? '' : form[codeKey]).trim()
        : ''
      const generatedCode = !editing && !submittedCode && savedRow && codeKey
        ? String(savedRow[codeKey] === undefined || savedRow[codeKey] === null ? '' : savedRow[codeKey]).trim()
        : ''
      if (editing) {
        toast('已保存「' + config.label + '」', 'success')
      } else if (generatedCode) {
        toast('已新增「' + config.label + '」，编码 ' + generatedCode, 'success')
        setLastGenerated({ label: config.label, code: generatedCode })
      } else {
        toast('已新增「' + config.label + '」', 'success')
      }
      setDrawerOpen(false)
      setEditing(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除' + config.label,
      description: '确定删除「' + (row[config.titleField] || row[config.codeField] || '') + '」吗？被单据引用的记录无法删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      const key = config.keyField === 'code' ? row[config.codeField] : row.id
      await api.del('/basedata/' + apiEntity + '/' + encodeURIComponent(key))
      toast('已删除', 'success')
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const exportCsv = () => {
    const headers = config.columns.map((column) => column.title)
    const lines = rows.map((row) => config.columns.map((column) => {
      const value = row[column.key]
      return value === undefined || value === null ? '' : value
    }))
    downloadCsv(config.label + '-' + date(new Date().toISOString()) + '.csv', headers, lines)
  }

  const tableColumns = [
    ...config.columns.map((column) => ({ ...column, render: (row) => renderCell(column, row) })),
    {
      key: '__actions', title: '操作', width: 132, align: 'center',
      render: (row) => {
        const items = [
          { key: 'delete', icon: 'trash', label: '删除' + config.label, danger: true, onClick: () => remove(row) },
        ]
        // 行点击会打开编辑抽屉，操作列必须阻止冒泡，否则删除确认与编辑抽屉会同时弹出。
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  return (
    <div>
      <PageHeader
        title={config.label}
        subtitle={config.description}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出</Button>
            <Button icon="plus" variant="primary" onClick={openCreate}>新增{config.label}</Button>
          </>
        )}
      />
      {lastGenerated ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="check-circle" size={14} />
          <span>已新增「{lastGenerated.label}」，宿主按编码规则生成编码：<b>{lastGenerated.code}</b>。</span>
          <Button size="xs" variant="ghost" style={{ marginLeft: 'auto' }} onClick={() => setLastGenerated(null)}>知道了</Button>
        </div>
      ) : null}
      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={'搜索' + config.label} />
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]}
              placeholder="全部状态"
              size="sm"
            />
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {total} 条</span>}
      />
      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          columns={tableColumns}
          rows={rows}
          rowKey={config.keyField === 'code' ? config.codeField : 'id'}
          loading={listQuery.loading}
          onRowClick={openEdit}
          emptyTitle={'还没有' + config.label}
          emptyDescription={'点击右上角「新增' + config.label + '」开始维护主数据。'}
          emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增{config.label}</Button>}
        />
      )}

      <Drawer
        open={drawerOpen}
        title={(editing ? '编辑' : '新增') + config.label}
        subtitle={editing
          ? '修改后立即保存到本地账套'
          : autoCode
            ? '编码留空会按编码规则自动生成，保存后可被业务单据引用'
            : '编码唯一，保存后可被业务单据引用'}
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存修改' : '创建'}</Button>
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <FormGrid columns={2}>
          {config.fields.map((field) => {
            const wide = field.span === 2
            const isCodeField = Boolean(config.codeField && field.key === config.codeField)
            const autoCodeCreate = Boolean(isCodeField && autoCode && !editing)
            const unitSelect = field.key === 'unit' && unitOptions.length > 0
            const required = field.required && !autoCodeCreate
            const hint = autoCodeCreate
              ? (field.hint || '留空时按「' + config.label + '」编码规则生成，保存后显示生成结果')
              : field.key === 'unit' && !unitSelect
                ? '单位档案未就绪，可直接输入单位符号（如 kg、pcs）'
                : field.hint
            if (field.type === 'textarea') {
              return (
                <Field key={field.key} label={field.label} required={required} span={wide ? 2 : undefined}>
                  <Textarea value={form[field.key] === undefined ? '' : form[field.key]} onChange={(event) => setForm({ ...form, [field.key]: event.target.value })} rows={2} />
                </Field>
              )
            }
            if (field.type === 'select' || field.optionsEntity || unitSelect) {
              return (
                <Field key={field.key} label={field.label} required={required} span={wide ? 2 : undefined} hint={hint}>
                  <Select
                    value={form[field.key] === undefined ? '' : form[field.key]}
                    onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                    options={unitSelect ? unitOptions : fieldOptions(field)}
                    placeholder={unitSelect ? '请选择计量单位（来自单位档案）' : '请选择' + field.label}
                  />
                </Field>
              )
            }
            return (
              <Field key={field.key} label={field.label} required={required} span={wide ? 2 : undefined} hint={hint}>
                <Input
                  type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                  value={form[field.key] === undefined ? '' : form[field.key]}
                  onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                  placeholder={autoCodeCreate ? '留空自动生成' : field.placeholder}
                  inputMode={field.type === 'number' ? 'decimal' : undefined}
                />
              </Field>
            )
          })}
        </FormGrid>
        {editing ? <div className="erp-small erp-muted" style={{ marginTop: 14 }}>记录 ID：{editing.id || editing.code}</div> : null}
      </Drawer>
    </div>
  )
}
