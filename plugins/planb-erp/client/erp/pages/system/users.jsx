/**
 * 用户与角色：账户列表、新建 / 编辑 / 重置密码 / 删除，以及只读角色权限矩阵。
 *
 * 账户数据来自宿主 /auth/accounts（含部门、关联员工、最后登录与当前登录标记），
 * 角色矩阵来自 /auth/roles；只有系统管理员可以维护账户，其他角色只读。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useDebounced, useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, Modal,
  PageHeader, RowActions, SearchInput, Section, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, roleLabel } from '../../format.js'

const ROLE_TONES = { admin: 'accent', accountant: 'sky', cashier: 'amber', viewer: 'neutral' }

function blankForm() {
  return {
    id: '',
    username: '',
    display_name: '',
    role: 'viewer',
    department_id: '',
    employee_id: '',
    email: '',
    mobile: '',
    status: 'active',
    password: '',
  }
}

export default function UsersPage() {
  const { bootstrap, can, currentUser, toast, confirm, navigate, refreshBootstrap } = useErp()
  const canManage = can('system.manage')
  const [keyword, setKeyword] = useState('')
  const query = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const accountsQuery = useQuery('/auth/accounts', { q: query, status })
  const rolesQuery = useQuery('/auth/roles')
  const departmentsQuery = useQuery('/basedata/departments', { pageSize: 1000 })
  const employeesQuery = useQuery('/basedata/employees', { pageSize: 1000 })

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankForm)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [resetTarget, setResetTarget] = useState(null)
  const [resetPassword, setResetPassword] = useState('')
  const [resetBusy, setResetBusy] = useState(false)
  const [resetError, setResetError] = useState('')

  const accounts = (accountsQuery.data && Array.isArray(accountsQuery.data.rows)) ? accountsQuery.data.rows : []
  const summary = (accountsQuery.data && accountsQuery.data.summary) || {}
  const roles = (rolesQuery.data && Array.isArray(rolesQuery.data.rows)) ? rolesQuery.data.rows : []
  const departments = (departmentsQuery.data && Array.isArray(departmentsQuery.data.rows)) ? departmentsQuery.data.rows : []
  const employees = (employeesQuery.data && Array.isArray(employeesQuery.data.rows)) ? employeesQuery.data.rows : []

  const roleOptions = useMemo(() => roles.map((role) => ({
    value: role.code,
    label: role.name + (role.code ? '（' + role.code + '）' : ''),
  })), [roles])

  const departmentOptions = useMemo(() => departments.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.name || ''),
  })), [departments])

  // 一人一账户：已被其他账户关联的员工不再出现在下拉里，编辑时保留自己当前的关联
  const employeeOptions = useMemo(() => {
    const selfId = editing && editing.id !== undefined && editing.id !== null ? String(editing.id) : ''
    const linkedByOthers = new Set()
    for (const account of accounts) {
      if (!account.employee_id) continue
      if (selfId && String(account.id) === selfId) continue
      linkedByOthers.add(String(account.employee_id))
    }
    return employees
      .filter((row) => !linkedByOthers.has(String(row.id)))
      .map((row) => ({
        value: String(row.id),
        label: (row.code ? row.code + ' ' : '') + (row.name || ''),
      }))
  }, [accounts, employees, editing])

  const orgLabel = bootstrap && bootstrap.currentOrganization
    ? String(bootstrap.currentOrganization.short_name || bootstrap.currentOrganization.name || '')
    : ''

  const reload = () => {
    accountsQuery.reload()
    rolesQuery.reload()
    refreshBootstrap()
  }

  const openCreate = () => {
    const firstRole = roleOptions.length ? roleOptions[0].value : 'viewer'
    setEditing(null)
    setForm({ ...blankForm(), role: firstRole })
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      id: row.id,
      username: row.username || '',
      display_name: row.display_name || '',
      role: row.role || 'viewer',
      department_id: row.department_id === undefined || row.department_id === null ? '' : String(row.department_id),
      employee_id: row.employee_id === undefined || row.employee_id === null ? '' : String(row.employee_id),
      email: row.email || '',
      mobile: row.mobile || '',
      status: row.status || 'active',
      password: '',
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
    const username = String(form.username || '').trim()
    const displayName = String(form.display_name || '').trim()
    if (!username) { setFormError('请填写登录账号。'); return }
    if (!displayName) { setFormError('请填写姓名。'); return }
    if (!form.role) { setFormError('请选择角色。'); return }
    if (!editing && form.password && String(form.password).length < 6) { setFormError('初始密码至少 6 位，留空则使用演示密码。'); return }
    if (!editing && !form.password && !roles.length) { setFormError('角色数据尚未就绪，请稍后重试。'); return }
    const payload = {
      username,
      display_name: displayName,
      role: form.role,
      department_id: form.department_id === '' ? null : form.department_id,
      employee_id: form.employee_id === '' ? null : form.employee_id,
      email: String(form.email || '').trim(),
      mobile: String(form.mobile || '').trim(),
      status: form.status === 'inactive' ? 'inactive' : 'active',
    }
    if (!editing && form.password) payload.password = String(form.password)
    setBusy(true)
    setFormError('')
    try {
      if (editing) {
        await api.put('/auth/accounts/' + encodeURIComponent(editing.id), payload)
        toast('已保存账户「' + displayName + '」', 'success')
      } else {
        await api.post('/auth/accounts', payload)
        toast('已创建账户「' + username + '」', 'success')
      }
      setDrawerOpen(false)
      setEditing(null)
      reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存账户失败')
    } finally {
      setBusy(false)
    }
  }

  const openReset = (row) => {
    setResetTarget(row)
    setResetPassword('')
    setResetError('')
  }

  const submitReset = async () => {
    if (!resetTarget || resetBusy) return
    const password = String(resetPassword || '')
    if (password && password.length < 6) { setResetError('新密码至少 6 位，留空则重置为演示密码。'); return }
    setResetBusy(true)
    setResetError('')
    try {
      const result = await api.post('/auth/accounts/' + encodeURIComponent(resetTarget.id) + '/reset-password', password ? { password } : {})
      setResetTarget(null)
      toast('已重置「' + resetTarget.username + '」的密码' + (result && result.usedDefault ? '为演示密码 123456' : ''), 'success')
    } catch (error) {
      setResetError(error && error.message ? error.message : '重置密码失败')
    } finally {
      setResetBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除账户',
      description: '确定删除账户「' + (row.display_name || row.username) + '」吗？删除后该账号无法登录，员工档案上的关联会一并解除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/auth/accounts/' + encodeURIComponent(row.id))
      toast('已删除账户「' + (row.display_name || row.username) + '」', 'success')
      reload()
    } catch (error) {
      toast(error && error.message ? error.message : '删除账户失败', 'danger')
    }
  }

  const columns = [
    {
      key: 'username', title: '登录账号', width: 132,
      render: (row) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <b className="erp-num">{row.username}</b>
          {row.current ? <Badge tone="success">当前登录</Badge> : null}
        </span>
      ),
    },
    { key: 'display_name', title: '姓名', width: 96 },
    {
      key: 'role', title: '角色', width: 118,
      render: (row) => <Badge tone={ROLE_TONES[row.role] || 'neutral'}>{row.role_label || roleLabel(row.role)}</Badge>,
    },
    {
      key: 'department_name', title: '部门', width: 110,
      render: (row) => row.department_name || <span className="erp-dim">—</span>,
    },
    {
      key: 'employee_name', title: '关联员工', width: 150,
      render: (row) => row.employee_name
        ? <span>{row.employee_code ? row.employee_code + ' ' : ''}{row.employee_name}</span>
        : <span className="erp-dim">未关联</span>,
    },
    {
      key: 'contact', title: '联系方式', width: 156,
      render: (row) => {
        const value = row.mobile || row.email || ''
        return value ? <span title={[row.mobile, row.email].filter(Boolean).join(' / ')}>{value}</span> : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'status', title: '状态', width: 76, align: 'center',
      render: (row) => <StatusBadge status={row.status}>{row.status === 'active' ? '启用' : '停用'}</StatusBadge>,
    },
    {
      key: 'last_login', title: '最后登录', width: 132,
      render: (row) => row.last_login ? dateTime(row.last_login) : <span className="erp-dim">从未登录</span>,
    },
  ]

  if (canManage) {
    columns.push({
      key: 'actions', title: '操作', width: 148, align: 'center',
      render: (row) => (
        <RowActions items={[
          { key: 'edit', icon: 'edit', label: '编辑账户', onClick: () => openEdit(row) },
          { key: 'reset', icon: 'lock', label: '重置密码', onClick: () => openReset(row) },
          { key: 'delete', icon: 'trash', label: '删除账户', danger: true, onClick: () => remove(row) },
        ]} />
      ),
    })
  }

  const subtitle = (orgLabel ? '当前组织：' + orgLabel + ' · ' : '')
    + '账户与角色属于当前账套；系统管理员可维护账号，其他角色只读。'

  return (
    <div>
      <PageHeader
        title="用户与角色"
        subtitle={subtitle}
        actions={(
          <>
            <Button icon="refresh" onClick={reload}>刷新</Button>
            {canManage ? <Button icon="user-plus" variant="primary" onClick={openCreate}>新建账户</Button> : null}
          </>
        )}
      />

      {!canManage ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="shield" size={14} />
          <span>当前角色只能查看账户列表与角色矩阵；新建、编辑、重置密码与删除需要系统管理员权限。</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi label="账户总数" value={summary.total || accounts.length} icon="users" />
        <Kpi label="启用账户" value={summary.active || 0} icon="check-circle" />
        <Kpi label="停用账户" value={summary.inactive || 0} icon="lock" />
        <Kpi label="已关联员工" value={summary.linked || 0} icon="user" />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索账号、姓名、部门或员工" />
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]}
              placeholder="全部状态"
              size="sm"
            />
          </>
        )}
        right={<span className="erp-small erp-muted">共 {accounts.length} 个账户 · 当前操作员：{(currentUser && (currentUser.display_name || currentUser.username)) || '—'}</span>}
      />

      {accountsQuery.error ? (
        <ErrorBlock title="账户列表读取失败" error={accountsQuery.error} onRetry={() => accountsQuery.reload()} />
      ) : (
        <DataTable
          columns={columns}
          rows={accounts}
          rowKey="id"
          loading={accountsQuery.loading}
          onRowClick={canManage ? openEdit : undefined}
          emptyTitle="还没有账户"
          emptyDescription={canManage ? '新建第一个账户后，团队成员即可用账号密码登录当前账套。' : '当前账套没有可查看的账户。'}
          emptyAction={canManage ? <Button size="sm" variant="primary" icon="user-plus" onClick={openCreate}>新建账户</Button> : null}
        />
      )}

      <div style={{ height: 12 }} />

      <Section
        title="角色与权限矩阵"
        icon="shield"
        extra={<span className="erp-small erp-muted">只读 · 权限由宿主最小权限矩阵控制</span>}
      >
        {rolesQuery.error ? (
          <ErrorBlock title="角色读取失败" error={rolesQuery.error} onRetry={() => rolesQuery.reload()} />
        ) : roles.length ? (
          <div className="erp-role-grid">
            {roles.map((role) => (
              <div className="erp-role-card" key={role.code}>
                <div className="erp-role-card-head">
                  <Badge tone={ROLE_TONES[role.code] || 'neutral'}>{role.name}</Badge>
                  <span className="erp-role-code">{role.code}</span>
                  <span className="erp-small erp-muted" style={{ marginLeft: 'auto' }}>{role.user_count || 0} 个账户</span>
                </div>
                <div className="erp-small erp-muted" style={{ lineHeight: 1.7 }}>{role.description || '—'}</div>
                <div className="erp-role-perms">
                  {Array.isArray(role.permissions) && role.permissions.length
                    ? role.permissions.map((permission) => <Badge key={permission.key} tone="sky">{permission.label}</Badge>)
                    : <span className="erp-dim">无写权限（只读角色）</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="erp-small erp-muted">角色数据尚未就绪。</div>
        )}
        <div className="erp-small erp-muted" style={{ marginTop: 10, lineHeight: 1.8 }}>
          角色决定写接口权限：查看者只能读取列表与报表；出纳只有收付款权限；会计可录入凭证与业务单据；系统管理员额外拥有系统设置与账户维护权限。
          删除或停用最后一个启用的系统管理员会被宿主拒绝。
        </div>
        <div className="erp-divider" />
        <div className="erp-row" style={{ gap: 8 }}>
          <Button size="sm" icon="user" onClick={() => navigate('employees')}>员工档案</Button>
          <Button size="sm" icon="building" onClick={() => navigate('organizations')}>组织管理</Button>
          <Button size="sm" icon="history" onClick={() => navigate('audit-logs')}>操作日志</Button>
        </div>
      </Section>

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑账户' : '新建账户'}
        subtitle={editing ? '修改账号资料不会影响该账号的历史审计与业务留痕。' : '新账户建立后可用账号密码登录当前账套；密码使用加盐哈希保存。'}
        onClose={closeDrawer}
        width="normal"
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存账户' : '创建账户'}</Button>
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
          <Field label="登录账号" required hint={editing ? '登录账号创建后不支持修改。' : '2-32 位字母、数字、下划线、点或短横线。'}>
            <Input
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
              placeholder="如 admin"
              disabled={Boolean(editing)}
            />
          </Field>
          <Field label="姓名" required>
            <Input value={form.display_name} onChange={(event) => setForm({ ...form, display_name: event.target.value })} placeholder="如 张慧" />
          </Field>
          <Field label="角色" required hint="角色决定该账号可用的写接口">
            <Select
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
              options={roleOptions}
              placeholder="请选择角色"
            />
          </Field>
          <Field label="所属部门">
            <Select
              value={form.department_id}
              onChange={(event) => setForm({ ...form, department_id: event.target.value })}
              options={departmentOptions}
              placeholder="未指定部门"
            />
          </Field>
          <Field label="关联员工" hint="一人一账户：已被其他账户关联的员工不会出现在这里">
            <Select
              value={form.employee_id}
              onChange={(event) => setForm({ ...form, employee_id: event.target.value })}
              options={employeeOptions}
              placeholder="不关联员工"
            />
          </Field>
          <Field label="账号状态">
            <Select
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value })}
              options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]}
            />
          </Field>
          <Field label="手机号码">
            <Input value={form.mobile} onChange={(event) => setForm({ ...form, mobile: event.target.value })} placeholder="可选" />
          </Field>
          <Field label="电子邮箱">
            <Input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="可选" />
          </Field>
          {!editing ? (
            <Field label="初始密码" span={2} hint="留空使用演示密码 123456；填写时至少 6 位。登录后可在用户菜单修改。">
              <Input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="留空为演示密码" />
            </Field>
          ) : (
            <Field label="重置密码" span={2} hint="密码不在这里修改；请在列表行操作里使用「重置密码」。">
              <Input value="密码使用加盐哈希保存" disabled />
            </Field>
          )}
        </FormGrid>
        <div className="erp-small erp-muted" style={{ marginTop: 12, lineHeight: 1.8 }}>
          账户归属当前组织账套（{orgLabel || '当前账套'}）；切换组织后需要用该组织的账号重新登录。
        </div>
      </Drawer>

      <Modal
        open={Boolean(resetTarget)}
        title="重置密码"
        size="sm"
        onClose={() => { if (!resetBusy) setResetTarget(null) }}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setResetTarget(null)} disabled={resetBusy}>取消</Button>
            <Button variant="primary" onClick={submitReset} busy={resetBusy}>重置密码</Button>
          </>
        )}
      >
        {resetError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
            <Icon name="alert-circle" size={14} />
            <span>{resetError}</span>
          </div>
        ) : null}
        <div style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.7, marginBottom: 10 }}>
          将重置账户「{resetTarget ? (resetTarget.display_name || resetTarget.username) : ''}」的登录密码。
        </div>
        <Field label="新密码" hint="留空重置为演示密码 123456；填写时至少 6 位。">
          <Input type="password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} placeholder="留空为演示密码" />
        </Field>
      </Modal>
    </div>
  )
}
