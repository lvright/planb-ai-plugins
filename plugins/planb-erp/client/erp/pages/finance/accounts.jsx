/**
 * 会计科目：树形科目表 + 期初/发生额/期末余额 + 抽屉维护。
 *
 * 科目树来自基础资料服务，余额来自账簿服务的同一口径（期初快照 + 已过账凭证）；
 * 新增与修改走 /basedata/accounts，删除前由宿主做引用校验，被凭证引用的科目无法删除。
 * 写操作按业务写权限直接隐藏，无权限时只保留树形查看与余额查询。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, LoadingBlock,
  PageHeader, RowActions, SearchInput, Select, StatusBadge, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { directionLabel, money, periodLabel } from '../../format.js'
import { ACTION_PERMISSIONS, useActionGate } from '../../action-visibility.js'

const CATEGORIES = ['资产', '负债', '权益', '成本', '收入', '费用']

function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows.map((row) => ({
    value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
    label: row.year + ' 年 ' + row.month + ' 月',
    status: row.status,
  }))
}

function emptyForm() {
  return {
    code: '', name: '', parent_code: '', category: '资产', direction: 'debit',
    auxiliary: '', status: 'active', remark: '',
  }
}

function defaultDirection(category) {
  return category === '资产' || category === '成本' || category === '费用' ? 'debit' : 'credit'
}

/** 依据同级科目最大编码推算下一个可用编码；子科目按上级编码加两位序号。 */
function suggestCode(allRows, parentCode) {
  if (parentCode) {
    const children = allRows.filter((row) => row.parent_code === parentCode)
    let last = 0
    for (const child of children) {
      const suffix = Number(String(child.code).slice(parentCode.length))
      if (Number.isFinite(suffix) && suffix > last) last = suffix
    }
    return parentCode + String(last + 1).padStart(2, '0')
  }
  let last = 0
  for (const row of allRows) {
    if (row.parent_code) continue
    const code = Number(row.code)
    if (Number.isFinite(code) && String(row.code).length === 4 && code > last) last = code
  }
  return String(last + 1).padStart(4, '0')
}

function balanceCell(value) {
  const number = Number(value) || 0
  if (Math.abs(number) < 0.005) return <span className="erp-dim">—</span>
  return (
    <span className="erp-num">
      {money(Math.abs(number))}
      <span className="erp-dim" style={{ marginLeft: 4, fontSize: 12 }}>{number > 0 ? '借' : '贷'}</span>
    </span>
  )
}

export default function AccountsPage() {
  const { bootstrap, currentPeriod, navigate, toast, confirm } = useErp()
  const { canPermission } = useActionGate({ permission: ACTION_PERMISSIONS.business })
  const canWrite = canPermission(ACTION_PERMISSIONS.business)
  const periods = periodsOf(bootstrap)
  const [period, setPeriod] = useState(currentPeriod || '')
  useEffect(() => { setPeriod(currentPeriod || '') }, [currentPeriod])
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')
  const [expanded, setExpanded] = useState({})
  const initializedRef = useRef(false)

  const treeQuery = useQuery('/basedata/accounts/tree', { withBalance: '1', period }, { enabled: Boolean(period) })
  const balanceQuery = useQuery('/accounting/accounts', { period }, { enabled: Boolean(period) })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [batchBusy, setBatchBusy] = useState(false)

  const roots = treeQuery.data && Array.isArray(treeQuery.data.rows) ? treeQuery.data.rows : []
  const balanceRows = balanceQuery.data && Array.isArray(balanceQuery.data.rows) ? balanceQuery.data.rows : []
  const balanceByCode = useMemo(() => {
    const map = {}
    for (const row of balanceRows) map[row.code] = row
    return map
  }, [balanceRows])

  const allFlat = useMemo(() => {
    const rows = []
    const walk = (nodes, level) => {
      for (const node of nodes) {
        rows.push({ ...node, __level: level })
        if (Array.isArray(node.children) && node.children.length) walk(node.children, level + 1)
      }
    }
    walk(roots, 1)
    return rows
  }, [roots])

  useEffect(() => {
    if (initializedRef.current || !allFlat.length) return
    initializedRef.current = true
    const next = {}
    for (const row of allFlat) {
      if (Array.isArray(row.children) && row.children.length) next[row.code] = true
    }
    setExpanded(next)
  }, [allFlat])

  const visibleRows = useMemo(() => {
    const text = keyword.trim().toLowerCase()
    if (text) {
      return allFlat.filter((row) => {
        const matched = String(row.code).includes(text) || String(row.name).toLowerCase().includes(text)
        const categoryOk = !category || row.category === category
        return matched && categoryOk
      })
    }
    const rows = []
    const walk = (nodes, level) => {
      for (const node of nodes) {
        if (category && node.category !== category) continue
        rows.push({ ...node, __level: level })
        if (Array.isArray(node.children) && node.children.length && expanded[node.code]) walk(node.children, level + 1)
      }
    }
    walk(roots, 1)
    return rows
  }, [roots, allFlat, expanded, keyword, category])

  const leafCount = allFlat.filter((row) => row.is_leaf).length
  const totalDebit = balanceRows.reduce((sum, row) => sum + (Number(row.end_debit) || 0), 0)
  const totalCredit = balanceRows.reduce((sum, row) => sum + (Number(row.end_credit) || 0), 0)

  const openCreate = () => {
    if (!canWrite) return
    const base = emptyForm()
    base.code = suggestCode(allFlat, '')
    setForm(base)
    setEditing(null)
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    if (!canWrite) return
    setForm({
      code: row.code,
      name: row.name,
      parent_code: row.parent_code || '',
      category: row.category || '资产',
      direction: row.direction || defaultDirection(row.category),
      auxiliary: row.auxiliary || '',
      status: row.status || 'active',
      remark: row.remark || '',
    })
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

  const parentOptions = allFlat
    .filter((row) => !editing || (row.code !== editing.code && !String(row.code).startsWith(String(editing.code))))
    .map((row) => ({
      value: row.code,
      label: '　'.repeat(Math.max(0, (Number(row.level) || 1) - 1)) + row.code + ' ' + row.name,
    }))

  const changeParent = (value) => {
    const next = { ...form, parent_code: value }
    if (!editing) next.code = suggestCode(allFlat, value)
    setForm(next)
  }

  const save = async () => {
    const code = String(form.code || '').trim()
    const name = String(form.name || '').trim()
    if (!/^[0-9]{4,10}$/.test(code)) {
      setFormError('会计科目编码必须是 4-10 位数字。')
      return
    }
    if (!name) {
      setFormError('请填写会计科目名称。')
      return
    }
    if (!CATEGORIES.includes(form.category)) {
      setFormError('请选择科目类别。')
      return
    }
    if (!editing && allFlat.some((row) => row.code === code)) {
      setFormError('会计科目编码已存在：' + code + '，请换一个编码。')
      return
    }
    if (editing && form.parent_code && String(form.parent_code).startsWith(code)) {
      setFormError('上级科目不能是自身或其下级科目。')
      return
    }
    const payload = {
      code,
      name,
      parent_code: form.parent_code || '',
      category: form.category,
      direction: form.direction || defaultDirection(form.category),
      auxiliary: form.auxiliary || '',
      status: form.status || 'active',
      remark: form.remark || '',
    }
    setBusy(true)
    setFormError('')
    try {
      if (editing) {
        await api.put('/basedata/accounts/' + encodeURIComponent(editing.code), payload)
      } else {
        await api.post('/basedata/accounts', payload)
      }
      toast(editing ? '科目「' + code + ' ' + name + '」已保存' : '已新增科目「' + code + ' ' + name + '」', 'success')
      setDrawerOpen(false)
      setEditing(null)
      initializedRef.current = false
      treeQuery.reload()
      balanceQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存科目失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除会计科目',
      description: '确定删除「' + row.code + ' ' + row.name + '」吗？被下级科目、期初余额或凭证分录引用的科目无法删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/basedata/accounts/' + encodeURIComponent(row.code))
      toast('科目「' + row.code + ' ' + row.name + '」已删除', 'success')
      initializedRef.current = false
      treeQuery.reload()
      balanceQuery.reload()
    } catch (error) {
      toast(error.message || '删除科目失败', 'danger')
    }
  }

  // 批量删除科目：宿主逐条校验下级科目、期初余额与凭证引用，删除失败的条目汇总提示。
  const removeBatch = async (rowsToRun) => {
    if (!rowsToRun.length) return
    const ok = await confirm({
      title: '批量删除会计科目',
      description: '将删除选中的 ' + rowsToRun.length + ' 个科目；被下级科目、期初余额或凭证分录引用的科目会删除失败。删除后不可恢复。',
      confirmText: '批量删除',
      danger: true,
    })
    if (!ok) return
    setBatchBusy(true)
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.del('/basedata/accounts/' + encodeURIComponent(row.code))
        success += 1
      } catch (error) {
        failures.push(row.code + '：' + (error.message || '删除失败'))
      }
    }
    setBatchBusy(false)
    toast(success ? '已删除 ' + success + ' 个科目' : '批量删除失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    initializedRef.current = false
    treeQuery.reload()
    balanceQuery.reload()
  }

  const batchActions = (selectedRows, helpers) => {
    if (!canWrite) return []
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    return [{
      key: 'delete',
      label: '批量删除 (' + list.length + ')',
      danger: true,
      disabled: batchBusy,
      onClick: async () => { await removeBatch(list); helpers.clear() },
    }]
  }

  const toggle = (event, code) => {
    event.stopPropagation()
    setExpanded((prev) => ({ ...prev, [code]: !prev[code] }))
  }

  const columns = [
    {
      key: 'code', title: '科目编码', width: 220,
      render: (row) => {
        const hasChildren = Array.isArray(row.children) && row.children.length > 0
        const searching = Boolean(keyword.trim())
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', paddingLeft: Math.max(0, (row.__level || 1) - 1) * 14 }}>
            {hasChildren && !searching ? (
              <button
                type="button"
                className="erp-tree-toggle"
                aria-label={expanded[row.code] ? '折叠下级' : '展开下级'}
                onClick={(event) => toggle(event, row.code)}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, padding: 0, border: 0, background: 'transparent', color: 'var(--ink-3)', cursor: 'pointer' }}
              >
                <Icon name={expanded[row.code] ? 'chevron-down' : 'chevron-right'} size={12} />
              </button>
            ) : <span style={{ width: 18, display: 'inline-block' }} />}
            <span className="erp-num">{row.code}</span>
          </span>
        )
      },
    },
    {
      key: 'name', title: '科目名称',
      render: (row) => (
        <span>
          {row.name}
          {row.is_leaf ? null : <Badge tone="neutral">汇总</Badge>}
        </span>
      ),
    },
    { key: 'category', title: '类别', width: 60 },
    { key: 'direction', title: '方向', width: 52, render: (row) => directionLabel(row.direction) },
    { key: 'level', title: '级次', width: 48, align: 'right', render: (row) => row.__level || row.level || 1 },
    {
      key: 'opening', title: '期初余额', width: 120, align: 'right',
      render: (row) => {
        const balance = balanceByCode[row.code]
        return balance ? balanceCell(balance.opening) : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'debit', title: '本期借方', width: 118, align: 'right',
      render: (row) => {
        const balance = balanceByCode[row.code]
        return balance && Math.abs(Number(balance.debit) || 0) > 0.004 ? <span className="erp-num">{money(balance.debit)}</span> : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'credit', title: '本期贷方', width: 118, align: 'right',
      render: (row) => {
        const balance = balanceByCode[row.code]
        return balance && Math.abs(Number(balance.credit) || 0) > 0.004 ? <span className="erp-num">{money(balance.credit)}</span> : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'end', title: '期末余额', width: 128, align: 'right',
      render: (row) => {
        const balance = balanceByCode[row.code]
        const value = balance ? balance.balance : row.balance
        return balanceCell(value)
      },
    },
    { key: 'status', title: '状态', width: 68, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: '__actions', title: '操作', width: 80, align: 'center',
      render: (row) => {
        if (!canWrite) return <RowActions items={[]} />
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={[
              { key: 'edit', icon: 'edit', label: '编辑 ' + row.code, onClick: () => openEdit(row) },
              { key: 'delete', icon: 'trash', label: '删除 ' + row.code, danger: true, onClick: () => remove(row) },
            ]} />
          </div>
        )
      },
    },
  ]

  const header = (
    <PageHeader
      title="会计科目"
      subtitle="维护科目编码、类别与余额方向；期初/发生额/期末余额按当前期间实时计算。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => { treeQuery.reload(); balanceQuery.reload() }}>刷新</Button>
          <Button icon="table" onClick={() => navigate('trial-balance')}>科目余额表</Button>
          {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新增科目</Button> : null}
        </>
      )}
    />
  )

  if (!periods.length) {
    return (
      <div>
        {header}
        <ErrorBlock error="尚未设置会计期间，请先在系统设置 · 会计期间中创建期间。" />
      </div>
    )
  }

  return (
    <div>
      {header}
      {!canWrite ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="lock" size={14} />
          <span>当前账号无业务写权限，新增、编辑与删除科目操作已隐藏，仅可查看。</span>
        </div>
      ) : null}
      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索科目编码或名称" />
            <Select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              options={CATEGORIES.map((item) => ({ value: item, label: item }))}
              placeholder="全部类别"
              size="sm"
            />
            <span className="erp-toolbar-label">期间</span>
            <Select value={period} onChange={(event) => setPeriod(event.target.value)} options={periods} size="sm" />
            <Button size="sm" onClick={() => {
              const next = {}
              for (const row of allFlat) if (Array.isArray(row.children) && row.children.length) next[row.code] = true
              setExpanded(next)
            }}>展开全部</Button>
            <Button size="sm" onClick={() => setExpanded({})}>折叠全部</Button>
            <Button size="sm" icon="refresh" onClick={() => { treeQuery.reload(); balanceQuery.reload() }}>刷新</Button>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            共 {allFlat.length} 个科目 · 明细 {leafCount} 个 · 期末借方 {money(totalDebit)} / 贷方 {money(totalCredit)}
          </span>
        )}
      />
      {treeQuery.error ? <ErrorBlock error={treeQuery.error} onRetry={() => treeQuery.reload()} /> : null}
      {!treeQuery.data && !treeQuery.error ? <LoadingBlock label="正在加载会计科目…" rows={8} /> : null}
      {treeQuery.data ? (
        <DataTable
          dense
          columns={columns}
          rows={visibleRows}
          rowKey="code"
          maxHeight={560}
          onRowClick={canWrite ? openEdit : undefined}
          batchActions={batchActions}
          emptyTitle="没有匹配的会计科目"
          emptyDescription={keyword ? '没有科目编码或名称匹配「' + keyword + '」。' : '当前筛选条件下没有科目，请调整类别或先新增科目。'}
          emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增科目</Button> : undefined}
          summary={[
            { label: '期间', value: periodLabel(period) },
            { label: '科目数', value: allFlat.length },
            { label: '明细科目', value: leafCount },
            { label: '期末借方合计', value: money(totalDebit) },
            { label: '期末贷方合计', value: money(totalCredit) },
          ]}
        />
      ) : null}

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑会计科目' : '新增会计科目'}
        subtitle={editing ? '编码创建后不可修改；修改上级科目会重算级次。' : '编码 4-10 位数字，上级科目自动决定级次。'}
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            {canWrite ? <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存修改' : '创建科目'}</Button> : null}
          </>
        )}
      >
        {formError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
            <Icon name="alert-circle" size={14} /><span>{formError}</span>
          </div>
        ) : null}
        <FormGrid columns={2}>
          <Field label="科目编码" required hint={editing ? '已创建的科目编码不允许修改' : '4-10 位数字，按上级编码拓展'}>
            <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} disabled={Boolean(editing)} placeholder="如 1001" />
          </Field>
          <Field label="科目名称" required>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 库存现金" />
          </Field>
          <Field label="上级科目" span={2} hint="留空为一级科目；选择上级后自动成为其明细科目">
            <Select
              value={form.parent_code}
              onChange={(event) => changeParent(event.target.value)}
              options={parentOptions}
              placeholder="无（一级科目）"
            />
          </Field>
          <Field label="科目类别" required>
            <Select
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value, direction: defaultDirection(event.target.value) })}
              options={CATEGORIES.map((item) => ({ value: item, label: item }))}
            />
          </Field>
          <Field label="余额方向" hint="资产/成本/费用默认借方，其他默认贷方">
            <Select
              value={form.direction}
              onChange={(event) => setForm({ ...form, direction: event.target.value })}
              options={[{ value: 'debit', label: '借方' }, { value: 'credit', label: '贷方' }]}
            />
          </Field>
          <Field label="辅助核算" hint="如：部门、客户、供应商、项目，多个用逗号分隔">
            <Input value={form.auxiliary} onChange={(event) => setForm({ ...form, auxiliary: event.target.value })} placeholder="选填" />
          </Field>
          <Field label="状态">
            <Select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
              options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]}
            />
          </Field>
          <Field label="备注" span={2}>
            <Textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} rows={2} placeholder="选填" />
          </Field>
        </FormGrid>
      </Drawer>
    </div>
  )
}
