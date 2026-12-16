/**
 * 组织管理：多账套组织的列表、新建/编辑与切换。
 *
 * 组织列表以宿主 /organizations 为准；多组织能力可能尚未在当前宿主版本启用，
 * 此时页面显示宿主返回的错误而不是假数据。bootstrap 里的 organizations /
 * currentOrganization 作为兼容兜底（字段版本不同也可以展示），所有金额与
 * 空值都按缺省口径处理，不因后端字段缺失而崩溃。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, LoadingBlock,
  PageHeader, RowActions, Section, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { PAGES } from '../../nav.js'

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

function isEnabled(status) {
  return status === undefined || status === null || status === '' || status === 'active' || status === 'enabled'
}

/** 新建组织时的默认表单：本位币跟随当前账套公司，状态默认启用。 */
function blankForm(company) {
  const source = company && typeof company === 'object' ? company : {}
  return {
    id: '',
    code: '',
    name: '',
    short_name: '',
    parent_id: '',
    base_currency: source.base_currency || 'CNY',
    status: 'active',
    tax_no: '',
    legal_person: '',
    industry: '',
    phone: '',
    address: '',
  }
}

function companyOf(row) {
  return row && row.company && typeof row.company === 'object' ? row.company : {}
}

export default function OrganizationsPage() {
  const { bootstrap, navigate, toast, confirm, refreshBootstrap } = useErp()
  const query = useQuery('/organizations')
  // 账号、员工与组织的关系只读展示：用户与部门都属于当前账套，切换组织后要重新登录
  const accountsQuery = useQuery('/auth/accounts')
  const employeesQuery = useQuery('/basedata/employees', { pageSize: 1000 })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(() => blankForm((bootstrap && bootstrap.company) || {}))
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [switchingId, setSwitchingId] = useState('')
  const [pageError, setPageError] = useState('')

  const company = (bootstrap && bootstrap.company) || {}
  const payload = (query.data && typeof query.data === 'object') ? query.data : {}

  // 优先使用 /organizations；宿主尚未实现多组织时退回 bootstrap 里可能存在的组织字段。
  const { organizations, currentId } = useMemo(() => {
    const fromApi = Array.isArray(payload.organizations) ? payload.organizations : []
    const fromBootstrap = Array.isArray(bootstrap && bootstrap.organizations) ? bootstrap.organizations : []
    const bootstrapCurrent = bootstrap && bootstrap.currentOrganization && typeof bootstrap.currentOrganization === 'object'
      ? bootstrap.currentOrganization
      : null
    const list = fromApi.length ? fromApi : (fromBootstrap.length ? fromBootstrap : (bootstrapCurrent ? [bootstrapCurrent] : []))
    let resolved = payload.currentId !== undefined && payload.currentId !== null
      ? payload.currentId
      : (bootstrap && bootstrap.currentId !== undefined && bootstrap.currentId !== null ? bootstrap.currentId : '')
    if ((resolved === '' || resolved === undefined || resolved === null) && bootstrapCurrent && bootstrapCurrent.id !== undefined) {
      resolved = bootstrapCurrent.id
    }
    if (resolved === '' || resolved === undefined || resolved === null) {
      const marked = list.find((row) => row && (row.current === true || row.is_current === true))
      if (marked && marked.id !== undefined) resolved = marked.id
    }
    return { organizations: list, currentId: resolved }
  }, [payload, bootstrap])

  const rows = useMemo(() => organizations.map((row, index) => {
    const item = row && typeof row === 'object' ? row : {}
    const nested = companyOf(item)
    return {
      id: item.id === undefined || item.id === null ? 'org-' + index : item.id,
      code: item.code || nested.code || '',
      name: item.name || nested.name || '未命名组织',
      short_name: item.short_name || nested.short_name || '',
      parent_id: item.parent_id === undefined || item.parent_id === null ? '' : item.parent_id,
      base_currency: item.base_currency || nested.base_currency || 'CNY',
      status: item.status || 'active',
      company: Object.keys(nested).length ? nested : null,
    }
  }), [organizations])

  const nameById = useMemo(() => {
    const map = {}
    for (const row of rows) map[String(row.id)] = row.name
    return map
  }, [rows])
  const currentRow = rows.find((row) => String(row.id) === String(currentId)) || null
  const enabledCount = rows.filter((row) => isEnabled(row.status)).length
  const accountRows = accountsQuery.data && Array.isArray(accountsQuery.data.rows) ? accountsQuery.data.rows : []
  const employeeRows = employeesQuery.data && Array.isArray(employeesQuery.data.rows) ? employeesQuery.data.rows : []
  const enabledAccounts = accountRows.filter((row) => isEnabled(row.status)).length
  const linkedAccounts = accountRows.filter((row) => row.employee_id)
  const readOnlyRelation = currentRow ? currentRow.name : '未指定'

  const currencyOptions = useMemo(() => {
    const list = bootstrap && Array.isArray(bootstrap.currencies) ? bootstrap.currencies : []
    const options = list.map((item) => ({ value: item.code, label: item.code + (item.name ? ' ' + item.name : '') }))
    if (!options.some((item) => item.value === 'CNY')) options.unshift({ value: 'CNY', label: 'CNY 人民币' })
    return options
  }, [bootstrap])

  const parentOptions = useMemo(() => {
    const selfId = editing ? String(editing.id) : ''
    return rows
      .filter((row) => String(row.id) !== selfId)
      .filter((row) => !selfId || String(row.parent_id) !== selfId)
      .map((row) => ({ value: row.id, label: row.code ? row.code + ' ' + row.name : row.name }))
  }, [rows, editing])

  const openCreate = () => {
    setEditing(null)
    setForm(blankForm(company))
    setFormError('')
    setDrawerOpen(true)
  }

  const openEdit = (row) => {
    const nested = companyOf(row)
    setEditing(row)
    setForm({
      id: row.id,
      code: row.code || '',
      name: row.name || '',
      short_name: row.short_name || '',
      parent_id: row.parent_id === '' ? '' : String(row.parent_id),
      base_currency: row.base_currency || company.base_currency || 'CNY',
      status: row.status || 'active',
      tax_no: nested.tax_no || '',
      legal_person: nested.legal_person || '',
      industry: nested.industry || '',
      phone: nested.phone || '',
      address: nested.address || '',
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
    const code = String(form.code || '').trim()
    const name = String(form.name || '').trim()
    if (!name) {
      setFormError('请填写组织名称。')
      return
    }
    if (!editing && !code) {
      setFormError('请填写组织编码。')
      return
    }
    if (code && !/^[A-Za-z0-9_-]{1,32}$/.test(code)) {
      setFormError('组织编码只能包含字母、数字、下划线或短横线，最多 32 位。')
      return
    }
    const requestBody = {
      code,
      name,
      short_name: String(form.short_name || '').trim(),
      parent_id: form.parent_id === '' ? null : form.parent_id,
      base_currency: String(form.base_currency || 'CNY').trim() || 'CNY',
      status: form.status === 'inactive' ? 'inactive' : 'active',
      tax_no: String(form.tax_no || '').trim(),
      legal_person: String(form.legal_person || '').trim(),
      industry: String(form.industry || '').trim(),
      phone: String(form.phone || '').trim(),
      address: String(form.address || '').trim(),
    }
    setBusy(true)
    setFormError('')
    try {
      if (editing) {
        await api.put('/organizations/' + encodeURIComponent(editing.id), requestBody)
      } else {
        await api.post('/organizations', requestBody)
      }
      setDrawerOpen(false)
      setEditing(null)
      toast(editing ? '组织「' + name + '」已保存' : '已新增组织「' + name + '」', 'success')
      query.reload()
      refreshBootstrap()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存组织失败')
    } finally {
      setBusy(false)
    }
  }

  const switchTo = async (row) => {
    if (!row || String(row.id) === String(currentId)) return
    if (!isEnabled(row.status)) {
      toast('组织「' + row.name + '」已停用，不能切换。', 'warning')
      return
    }
    const ok = await confirm({
      title: '切换组织',
      description: '切换到「' + row.name + '」后，工作台、单据与报表都会读取该组织账套的数据。切换不会修改任何凭证。',
      confirmText: '切换',
    })
    if (!ok) return
    setSwitchingId(String(row.id))
    setPageError('')
    try {
      await api.post('/organizations/' + encodeURIComponent(row.id) + '/switch')
      toast('已切换到组织「' + (row.short_name || row.name) + '」', 'success')
      query.reload()
      refreshBootstrap()
      navigate('dashboard')
    } catch (error) {
      const message = error && error.message ? error.message : '切换组织失败'
      setPageError(message)
      toast(message, 'danger')
    } finally {
      setSwitchingId('')
    }
  }

  const subtitle = currentRow
    ? '当前组织：' + currentRow.name + (currentRow.base_currency ? ' · 本位币 ' + currentRow.base_currency : '') + ' · 共 ' + rows.length + ' 个组织'
    : '维护集团下的多个账套组织；切换组织后所有单据、账簿与报表按该组织口径显示。'

  const header = (
    <PageHeader
      title="组织管理"
      subtitle={subtitle}
      actions={(
        <>
          <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          <Button icon="plus" variant="primary" onClick={openCreate}>新建组织</Button>
        </>
      )}
    />
  )

  if (query.error && !rows.length) {
    return (
      <div>
        {header}
        <ErrorBlock title="组织列表读取失败" error={query.error} onRetry={() => query.reload()} />
        <div className="erp-small erp-muted" style={{ marginTop: 10, lineHeight: 1.8 }}>
          宿主多组织能力（GET /organizations）可能尚未启用；单组织账套仍可正常使用。
        </div>
      </div>
    )
  }
  if (query.loading && !rows.length) {
    return <div>{header}<LoadingBlock label="正在读取组织列表…" rows={5} /></div>
  }

  return (
    <div>
      {header}

      {pageError ? (
        <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
          <Icon name="alert-circle" size={14} />
          <span>{pageError}</span>
        </div>
      ) : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-card" style={{ padding: 12 }}>
          <div className="erp-kpi-label">组织总数</div>
          <div className="erp-kpi-value" style={{ fontSize: 20 }}>{rows.length}</div>
        </div>
        <div className="erp-card" style={{ padding: 12 }}>
          <div className="erp-kpi-label">启用组织</div>
          <div className="erp-kpi-value" style={{ fontSize: 20 }}>{enabledCount}</div>
        </div>
        <div className="erp-card" style={{ padding: 12 }}>
          <div className="erp-kpi-label">停用组织</div>
          <div className="erp-kpi-value" style={{ fontSize: 20 }}>{rows.length - enabledCount}</div>
        </div>
        <div className="erp-card" style={{ padding: 12 }}>
          <div className="erp-kpi-label">当前组织</div>
          <div className="erp-kpi-value" style={{ fontSize: 16, lineHeight: 1.4, marginTop: 3 }}>
            {currentRow ? currentRow.name : '未指定'}
          </div>
        </div>
      </div>

      <Toolbar
        left={<span className="erp-small erp-muted">「切换组织」会立即改变整个工作台的数据口径；账套之间的凭证与余额互相独立。</span>}
        right={PAGES.consolidated ? (
          <Button size="sm" icon="chart-bar" onClick={() => navigate('consolidated')}>查看合并报表</Button>
        ) : null}
      />

      <DataTable
        rows={rows}
        rowKey="id"
        columns={[
          { key: 'code', title: '组织编码', width: 120, render: (row) => <span className="erp-num">{row.code || <span className="erp-dim">—</span>}</span> },
          {
            key: 'name', title: '组织名称', width: 180,
            render: (row) => (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <b>{row.name}</b>
                {String(row.id) === String(currentId) ? <Badge tone="accent">当前</Badge> : null}
              </span>
            ),
          },
          { key: 'short_name', title: '简称', width: 110, render: (row) => row.short_name || <span className="erp-dim">—</span> },
          {
            key: 'parent_id', title: '上级组织', width: 130,
            render: (row) => (row.parent_id === '' ? <span className="erp-dim">—</span> : (nameById[String(row.parent_id)] || String(row.parent_id))),
          },
          { key: 'base_currency', title: '本位币', width: 88, align: 'center' },
          { key: 'status', title: '状态', width: 82, align: 'center', render: (row) => <StatusBadge status={isEnabled(row.status) ? 'active' : 'inactive'}>{isEnabled(row.status) ? '启用' : '停用'}</StatusBadge> },
          {
            key: 'actions', title: '操作', width: 120, align: 'center',
            render: (row) => {
              const isCurrent = String(row.id) === String(currentId)
              return (
                <RowActions items={[
                  {
                    key: 'switch', icon: 'check-circle', label: '切换组织',
                    disabled: isCurrent || !isEnabled(row.status) || Boolean(switchingId),
                    onClick: () => switchTo(row),
                  },
                  { key: 'edit', icon: 'edit', label: '编辑组织', onClick: () => openEdit(row) },
                ]} />
              )
            },
          },
        ]}
        emptyTitle="还没有组织"
        emptyDescription="新建组织后可以切换账套；合并报表会按组织汇总。宿主多组织能力未启用时，这里可能暂时为空。"
        emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建组织</Button>}
      />

      <div style={{ height: 12 }} />

      <Section title="多组织口径说明" icon="info">
        <div className="erp-small erp-muted" style={{ lineHeight: 1.9 }}>
          <div>1. 每个组织对应一个独立账套，凭证、科目余额与报表互不影响；切换组织只改变当前工作台的数据来源。</div>
          <div>2. 合并报表按所选期间汇总各组织的资产、负债、权益与收入费用，不自动抵消组织间内部交易。</div>
          <div>3. 组织编码建议与公司账套编码保持一致，便于在单据和报表中识别。</div>
        </div>
        <div className="erp-divider" />
        <div className="erp-row" style={{ gap: 8 }}>
          <Button size="sm" icon="building" onClick={() => navigate('company')}>公司信息</Button>
          <Button size="sm" icon="calendar" onClick={() => navigate('periods')}>会计期间</Button>
          {PAGES.consolidated ? <Button size="sm" icon="chart-bar" onClick={() => navigate('consolidated')}>合并报表</Button> : null}
        </div>
      </Section>

      <div style={{ height: 12 }} />

      <Section title="当前账套的账号与员工" icon="users" extra={<span className="erp-small erp-muted">只读关联说明</span>}>
        <div className="erp-small erp-muted" style={{ lineHeight: 1.9 }}>
          <div>当前组织「{readOnlyRelation}」是登录与账号归属的边界：用户、部门、员工与角色都保存在该组织自己的账套里。</div>
          <div>
            启用账户 {enabledAccounts} 个（其中 {linkedAccounts.length} 个已关联员工）· 员工档案 {employeeRows.length} 名。
            切换组织后需要用目标组织的账号重新登录，原组织的登录会话不会带到新账套。
          </div>
        </div>
        <div className="erp-row" style={{ gap: 8, marginTop: 10 }}>
          <Button size="sm" icon="users" onClick={() => navigate('system-users')}>用户与角色</Button>
          <Button size="sm" icon="user" onClick={() => navigate('employees')}>员工档案</Button>
          <Button size="sm" icon="briefcase" onClick={() => navigate('departments')}>部门</Button>
        </div>
      </Section>

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑组织' : '新建组织'}
        subtitle={editing ? '修改组织资料不会影响该账套已有凭证与余额。' : '新建组织会初始化一个独立账套，本位币与公司资料可在切换后继续完善。'}
        onClose={closeDrawer}
        width="normal"
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{editing ? '保存组织' : '创建组织'}</Button>
          </>
        )}
      >
        {formError ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
            <Icon name="alert-circle" size={14} />
            <span>{formError}</span>
          </div>
        ) : null}
        <div className="erp-card-title" style={{ marginBottom: 8 }}>组织信息</div>
        <FormGrid columns={2}>
          <Field label="组织编码" required hint={editing ? '编码用于单据与报表标识，修改后新单据使用新编码。' : '1-32 位字母、数字、下划线或短横线。'}>
            <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="如 SH01" />
          </Field>
          <Field label="组织名称" required>
            <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 上海分公司" />
          </Field>
          <Field label="组织简称">
            <Input value={form.short_name} onChange={(event) => setForm({ ...form, short_name: event.target.value })} placeholder="顶部切换按钮显示的名称" />
          </Field>
          <Field label="上级组织">
            <Select
              value={form.parent_id}
              onChange={(event) => setForm({ ...form, parent_id: event.target.value })}
              options={parentOptions}
              placeholder="无（集团顶层）"
            />
          </Field>
          <Field label="本位币">
            <Select value={form.base_currency} onChange={(event) => setForm({ ...form, base_currency: event.target.value })} options={currencyOptions} />
          </Field>
          <Field label="组织状态">
            <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
          </Field>
        </FormGrid>

        <div className="erp-divider" />
        <div className="erp-card-title" style={{ marginBottom: 8 }}>账套公司资料（可稍后在「公司信息」完善）</div>
        <FormGrid columns={2}>
          <Field label="纳税人识别号" span={2}>
            <Input value={form.tax_no} onChange={(event) => setForm({ ...form, tax_no: event.target.value })} />
          </Field>
          <Field label="法定代表人">
            <Input value={form.legal_person} onChange={(event) => setForm({ ...form, legal_person: event.target.value })} />
          </Field>
          <Field label="所属行业">
            <Input value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })} />
          </Field>
          <Field label="联系电话">
            <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          </Field>
          <Field label="注册地址" span={2}>
            <Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
          </Field>
        </FormGrid>
        <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
          新建组织后如需调整公司抬头、开票信息等，请切换到该组织后在「公司信息」页修改。
        </div>
      </Drawer>
    </div>
  )
}
