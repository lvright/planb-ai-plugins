/**
 * 员工档案：在基础资料员工列表上补齐「登录账户关联」与当前组织说明。
 *
 * 员工数据来自 /basedata/employees；账户映射来自 /auth/employee-accounts（一人一账户）。
 * 关联账户会同时写 users.employee_id 与 employees.user_id，两个方向保持一致；
 * 关联与解除需要系统管理员权限，其他角色只读展示。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, PageHeader,
  RowActions, SearchInput, Select, StatusBadge, Textarea, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, roleLabel } from '../../format.js'

function blankForm() {
  return {
    code: '',
    name: '',
    department_id: '',
    position: '',
    phone: '',
    id_no: '',
    join_date: '',
    leave_date: '',
    bank_account: '',
    base_salary: '',
    status: 'active',
    remark: '',
    user_id: '',
  }
}

export default function EmployeesPage() {
  const { bootstrap, can, toast, confirm } = useErp()
  const canManageAccount = can('system.manage')
  const [keyword, setKeyword] = useState('')
  const query = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const employeesQuery = useQuery('/basedata/employees', { q: query, status, pageSize: 1000 })
  const linksQuery = useQuery('/auth/employee-accounts')
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 1000 })

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankForm)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const employees = (employeesQuery.data && Array.isArray(employeesQuery.data.rows)) ? employeesQuery.data.rows : []
  const departments = (departmentsQuery.data && Array.isArray(departmentsQuery.data.rows)) ? departmentsQuery.data.rows : []
  const linkData = linksQuery.data && typeof linksQuery.data === 'object' ? linksQuery.data : {}
  const linkRows = Array.isArray(linkData.rows) ? linkData.rows : []
  const accountUsers = Array.isArray(linkData.users) ? linkData.users : []

  const linkByEmployee = useMemo(() => {
    const map = new Map()
    for (const row of linkRows) {
      if (row.user_id) map.set(String(row.employee_id), row)
    }
    return map
  }, [linkRows])

  const departmentOptions = useMemo(() => departments.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.name || ''),
  })), [departments])

  // 一人一账户：已被其他员工关联的账户不出现在下拉里，编辑时保留自己当前的账户
  const userOptions = useMemo(() => {
    const selfId = editing && editing.id !== undefined && editing.id !== null ? String(editing.id) : ''
    return accountUsers
      .filter((user) => !user.employee_id || String(user.employee_id) === selfId)
      .map((user) => ({
        value: String(user.id),
        label: user.username + '（' + (user.display_name || '未命名') + ' · ' + (user.role_label || roleLabel(user.role)) + '）',
      }))
  }, [accountUsers, editing])

  const activeLink = useMemo(() => {
    if (!editing) return null
    return linkByEmployee.get(String(editing.id)) || null
  }, [editing, linkByEmployee])

  const orgLabel = bootstrap && bootstrap.currentOrganization
    ? String(bootstrap.currentOrganization.short_name || bootstrap.currentOrganization.name || '')
    : ''

  const rows = useMemo(() => employees.map((row) => ({
    ...row,
    account: linkByEmployee.get(String(row.id)) || null,
  })), [employees, linkByEmployee])

  const reload = () => {
    employeesQuery.reload()
    linksQuery.reload()
  }

  const openCreate = () => {
    setEditing(null)
    setForm(blankForm())
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    const account = row.account
    setEditing(row)
    setForm({
      code: row.code || '',
      name: row.name || '',
      department_id: row.department_id === undefined || row.department_id === null ? '' : String(row.department_id),
      position: row.position || '',
      phone: row.phone || '',
      id_no: row.id_no || '',
      join_date: row.join_date || '',
      leave_date: row.leave_date || '',
      bank_account: row.bank_account || '',
      base_salary: row.base_salary === undefined || row.base_salary === null ? '' : String(row.base_salary),
      status: row.status || 'active',
      remark: row.remark || '',
      user_id: account && account.user_id ? String(account.user_id) : '',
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
    if (busy) return
    const code = String(form.code || '').trim()
    const name = String(form.name || '').trim()
    if (!code) { setFormError('请填写工号。'); return }
    if (!name) { setFormError('请填写姓名。'); return }
    const payload = {
      code,
      name,
      department_id: form.department_id === '' ? null : form.department_id,
      position: String(form.position || '').trim(),
      phone: String(form.phone || '').trim(),
      id_no: String(form.id_no || '').trim(),
      join_date: String(form.join_date || '').trim(),
      leave_date: form.leave_date ? String(form.leave_date).trim() : null,
      bank_account: String(form.bank_account || '').trim(),
      base_salary: form.base_salary === '' ? 0 : Number(form.base_salary),
      status: form.status === 'inactive' ? 'inactive' : 'active',
      remark: String(form.remark || '').trim(),
    }
    if (Number.isNaN(payload.base_salary)) { setFormError('基本工资必须是数字。'); return }
    setBusy(true)
    setFormError('')
    let employeeSaved = false
    try {
      let savedRow = null
      if (editing) {
        savedRow = (await api.put('/basedata/employees/' + encodeURIComponent(editing.id), payload)).row
      } else {
        savedRow = (await api.post('/basedata/employees', payload)).row
      }
      employeeSaved = true
      const employeeId = savedRow && savedRow.id ? savedRow.id : (editing ? editing.id : null)
      if (canManageAccount && employeeId) {
        const currentUserId = activeLink && activeLink.user_id ? String(activeLink.user_id) : ''
        const nextUserId = String(form.user_id || '')
        if (nextUserId && nextUserId !== currentUserId) {
          await api.post('/auth/employee-accounts', { employee_id: employeeId, user_id: nextUserId })
        } else if (!nextUserId && currentUserId) {
          await api.del('/auth/employee-accounts/' + encodeURIComponent(employeeId))
        }
      }
      toast(editing ? '已保存员工「' + name + '」' : '已新增员工「' + name + '」', 'success')
      setDrawerOpen(false)
      setEditing(null)
      reload()
    } catch (error) {
      const message = error && error.message ? error.message : '保存员工失败'
      if (employeeSaved) {
        setFormError('员工档案已保存，但账户关联失败：' + message)
        reload()
      } else {
        setFormError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const account = rows.find((item) => String(item.id) === String(row.id))
    const ok = await confirm({
      title: '删除员工',
      description: '确定删除员工「' + row.name + '」吗？被工资、工单等单据引用的员工无法删除；删除前会先解除登录账户关联。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      if (account && account.account) {
        try { await api.del('/auth/employee-accounts/' + encodeURIComponent(row.id)) } catch { /* 员工删除后仍会尝试删除档案 */ }
      }
      await api.del('/basedata/employees/' + encodeURIComponent(row.id))
      toast('已删除员工「' + row.name + '」', 'success')
      reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除员工失败', 'danger')
    }
  }

  const columns = [
    { key: 'code', title: '工号', width: 76, render: (row) => <span className="erp-num">{row.code}</span> },
    { key: 'name', title: '姓名', width: 88 },
    {
      key: 'department_name', title: '部门', width: 104,
      render: (row) => row.department_name || <span className="erp-dim">—</span>,
    },
    { key: 'position', title: '岗位', width: 104, render: (row) => row.position || <span className="erp-dim">—</span> },
    { key: 'phone', title: '电话', width: 118, render: (row) => row.phone || <span className="erp-dim">—</span> },
    {
      key: 'account', title: '关联账户', width: 168,
      render: (row) => {
        const account = row.account
        if (!account || !account.user_id) return <span className="erp-dim">未关联</span>
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <b className="erp-num">{account.username}</b>
            <Badge tone="sky">{account.role_label || roleLabel(account.role)}</Badge>
          </span>
        )
      },
    },
    {
      key: 'join_date', title: '入职日期', width: 96,
      render: (row) => (row.join_date ? date(row.join_date) : <span className="erp-dim">—</span>),
    },
    {
      key: 'status', title: '状态', width: 72, align: 'center',
      render: (row) => <StatusBadge status={row.status}>{row.status === 'inactive' ? '离职' : '在职'}</StatusBadge>,
    },
    {
      key: 'actions', title: '操作', width: 108, align: 'center',
      render: (row) => (
        <RowActions items={[
          { key: 'edit', icon: 'edit', label: '编辑员工', onClick: () => openEdit(row) },
          { key: 'delete', icon: 'trash', label: '删除员工', danger: true, onClick: () => remove(row) },
        ]} />
      ),
    },
  ]

  const subtitle = (orgLabel ? '当前组织：' + orgLabel + ' · ' : '')
    + '员工档案与登录账户一一对应，部门与账户归属当前账套。'

  return (
    <div>
      <PageHeader
        title="员工"
        subtitle={subtitle}
        actions={(
          <>
            <Button icon="refresh" onClick={reload}>刷新</Button>
            <Button icon="plus" variant="primary" onClick={openCreate}>新增员工</Button>
          </>
        )}
      />

      {!canManageAccount ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>关联登录账户需要系统管理员权限；当前只展示已有账户关联。员工的部门、岗位与工资等档案仍可按业务写权限维护。</span>
        </div>
      ) : null}

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索工号、姓名、岗位或电话" />
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              options={[{ value: 'active', label: '在职' }, { value: 'inactive', label: '离职' }]}
              placeholder="全部状态"
              size="sm"
            />
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            共 {rows.length} 名员工 · 已关联账户 {rows.filter((row) => row.account && row.account.user_id).length} 个
          </span>
        )}
      />

      {employeesQuery.error ? (
        <ErrorBlock title="员工列表读取失败" error={employeesQuery.error} onRetry={() => employeesQuery.reload()} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey="id"
          loading={employeesQuery.loading}
          onRowClick={openEdit}
          emptyTitle="还没有员工"
          emptyDescription="新增员工后可在此关联登录账户；工资核算、费用与工时都引用员工档案。"
          emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新增员工</Button>}
        />
      )}

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑员工' : '新增员工'}
        subtitle={editing ? '修改员工档案不会改变历史工资与单据留痕。' : '员工档案用于工资、部门归集与登录账户关联。'}
        onClose={closeDrawer}
        width="normal"
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存员工' : '创建员工'}</Button>
          </>
        )}
      >
        {formError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
            <Icon name="alert-circle" size={14} />
            <span>{formError}</span>
          </div>
        ) : null}
        <FormGrid columns={2}>
          <Field label="工号" required hint="工号唯一，用于工资与单据识别。">
            <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="如 E019" />
          </Field>
          <Field label="姓名" required>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 李婷" />
          </Field>
          <Field label="所属部门">
            <Select
              value={form.department_id}
              onChange={(event) => setForm({ ...form, department_id: event.target.value })}
              options={departmentOptions}
              placeholder="未指定部门"
            />
          </Field>
          <Field label="岗位">
            <Input value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} placeholder="如 总账会计" />
          </Field>
          <Field label="联系电话">
            <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          </Field>
          <Field label="身份证号">
            <Input value={form.id_no} onChange={(event) => setForm({ ...form, id_no: event.target.value })} />
          </Field>
          <Field label="入职日期">
            <Input type="date" value={form.join_date} onChange={(event) => setForm({ ...form, join_date: event.target.value })} />
          </Field>
          <Field label="离职日期">
            <Input type="date" value={form.leave_date} onChange={(event) => setForm({ ...form, leave_date: event.target.value })} />
          </Field>
          <Field label="工资卡号">
            <Input value={form.bank_account} onChange={(event) => setForm({ ...form, bank_account: event.target.value })} />
          </Field>
          <Field label="基本工资（元）">
            <Input type="number" value={form.base_salary} onChange={(event) => setForm({ ...form, base_salary: event.target.value })} />
          </Field>
          <Field label="在职状态">
            <Select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
              options={[{ value: 'active', label: '在职' }, { value: 'inactive', label: '离职' }]}
            />
          </Field>
          <Field label="备注">
            <Textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} rows={2} />
          </Field>
        </FormGrid>

        <div className="erp-divider" />
        <div className="erp-card-title" style={{ marginBottom: 8 }}>
          <Icon name="user" size={13} style={{ display: 'inline-block', marginRight: 6 }} />
          登录账户关联
        </div>
        {canManageAccount ? (
          <Field
            label="关联账户"
            hint="一人一账户：一个员工最多关联一个登录账户；已被其他员工关联的账户不会出现在下拉里。"
          >
            <Select
              value={form.user_id}
              onChange={(event) => setForm({ ...form, user_id: event.target.value })}
              options={userOptions}
              placeholder="不关联账户"
            />
          </Field>
        ) : (
          <Field label="关联账户" hint="需要系统管理员权限才能调整关联。">
            <Input value={activeLink && activeLink.user_id ? activeLink.username + '（' + (activeLink.display_name || '') + '）' : '未关联'} disabled />
          </Field>
        )}
        <div className="erp-small erp-muted" style={{ marginTop: 8, lineHeight: 1.8 }}>
          关联后该账户可在登录页选择「{orgLabel || '当前账套'}」登录；修改关联不会修改账户密码与角色。
        </div>
      </Drawer>
    </div>
  )
}
