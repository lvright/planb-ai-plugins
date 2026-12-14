/**
 * 审批流程设置：按单据类型配置是否启用、是否需要审核、审批节点与规则预审。
 *
 * 流程由宿主 /approval-flows 维护：列表展示启用状态、节点数、预审阈值与通知角色；
 * 编辑抽屉支持启用/需审核/AI 预审开关、金额阈值、通知角色多选与节点动态行
 * （节点名、角色或指定用户、上移下移删除添加），保存后新发起的审批按新流程生成待办。
 * 智能预审只在本地按规则判断，不调用模型；恢复默认把单类单据还原为内置配置。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, Checkbox, DataTable, Drawer, ErrorBlock, Field, FormGrid, IconButton, Input, Kpi,
  PageHeader, RowActions, Select, Switch, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, money } from '../../format.js'

const NODE_TYPE_OPTIONS = [
  { value: 'role', label: '按角色审批' },
  { value: 'user', label: '指定审批用户' },
]

function emptyForm(flow) {
  return {
    doc_type: flow.doc_type,
    doc_type_label: flow.doc_type_label,
    enabled: Boolean(flow.enabled),
    require_approval: Boolean(flow.require_approval),
    ai_precheck: Boolean(flow.ai_precheck),
    ai_amount_threshold: String(Number(flow.ai_amount_threshold) || 0),
    notify_roles: Array.isArray(flow.notify_roles) ? [...flow.notify_roles] : [],
    nodes: (Array.isArray(flow.nodes) ? flow.nodes : []).map((node) => ({
      label: node.label || '',
      role: node.role || '',
      user_id: node.user_id ? Number(node.user_id) : null,
    })),
  }
}

function nodeTypeOf(node) {
  return node && node.user_id ? 'user' : 'role'
}

function nodeAssigneeText(node, roles, users) {
  const source = node && typeof node === 'object' ? node : {}
  if (source.user_id) {
    const user = users.find((item) => Number(item.id) === Number(source.user_id))
    return user ? (user.display_name || user.username) : '指定用户 #' + source.user_id
  }
  const role = roles.find((item) => item.id === source.role)
  return role ? role.label : (source.role || '未指定')
}

function nodesSummary(row, roles, users) {
  const nodes = Array.isArray(row.nodes) ? row.nodes : []
  if (!nodes.length) return '未配置（未启用）'
  return nodes.map((node, index) => (index + 1) + '. ' + (node.label ? node.label + ' · ' : '') + nodeAssigneeText(node, roles, users)).join('　')
}

function thresholdText(value) {
  const threshold = Number(value) || 0
  return threshold > 0 ? money(threshold, { digits: 0 }) : '未设阈值'
}

export default function ApprovalFlowsPage() {
  const { toast, confirm, can } = useErp()
  const query = useQuery('/approval-flows')
  const canEdit = can('system.manage')

  const data = query.data || {}
  const rows = Array.isArray(data.rows) ? data.rows : []
  const roles = Array.isArray(data.roles) ? data.roles : []
  const users = Array.isArray(data.users) ? data.users : []

  const [editing, setEditing] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const summary = useMemo(() => {
    const enabled = rows.filter((row) => row.enabled).length
    const required = rows.filter((row) => row.enabled && row.require_approval).length
    const nodes = rows.reduce((sum, row) => sum + (Array.isArray(row.nodes) ? row.nodes.length : 0), 0)
    const precheck = rows.filter((row) => row.enabled && row.ai_precheck).length
    return { enabled, required, nodes, precheck }
  }, [rows])

  const openEdit = (row) => {
    setEditing(emptyForm(row))
    setFormError('')
  }

  const closeEdit = () => {
    if (busy) return
    setEditing(null)
    setFormError('')
  }

  const patchForm = (patch) => setEditing((prev) => (prev ? { ...prev, ...patch } : prev))

  const patchNode = (index, patch) => setEditing((prev) => {
    if (!prev) return prev
    return { ...prev, nodes: prev.nodes.map((node, position) => (position === index ? { ...node, ...patch } : node)) }
  })

  const changeNodeType = (index, type) => {
    const firstRole = roles[0] ? roles[0].id : 'accountant'
    const firstUser = users[0] ? Number(users[0].id) : null
    if (type === 'user') patchNode(index, { role: '', user_id: firstUser })
    else patchNode(index, { user_id: null, role: firstRole })
  }

  const moveNode = (index, delta) => setEditing((prev) => {
    if (!prev) return prev
    const target = index + delta
    if (target < 0 || target >= prev.nodes.length) return prev
    const nodes = [...prev.nodes]
    const [item] = nodes.splice(index, 1)
    nodes.splice(target, 0, item)
    return { ...prev, nodes }
  })

  const addNode = () => setEditing((prev) => (prev
    ? { ...prev, nodes: [...prev.nodes, { label: '', role: roles[0] ? roles[0].id : 'accountant', user_id: null }] }
    : prev))

  const removeNode = (index) => setEditing((prev) => (prev
    ? { ...prev, nodes: prev.nodes.filter((node, position) => position !== index) }
    : prev))

  const toggleNotifyRole = (roleId, checked) => setEditing((prev) => {
    if (!prev) return prev
    const rolesNext = checked
      ? [...prev.notify_roles.filter((item) => item !== roleId), roleId]
      : prev.notify_roles.filter((item) => item !== roleId)
    return { ...prev, notify_roles: rolesNext }
  })

  const save = async () => {
    if (!editing || busy) return
    const threshold = Number(editing.ai_amount_threshold)
    if (!Number.isFinite(threshold) || threshold < 0) { setFormError('预审金额阈值必须是大于等于 0 的数字。'); return }
    const nodes = editing.nodes.map((node) => {
      if (node.user_id) return { label: String(node.label || '').trim(), user_id: Number(node.user_id) }
      return { label: String(node.label || '').trim(), role: String(node.role || '') }
    })
    if (nodes.some((node) => !node.user_id && !node.role)) { setFormError('每个审批节点请选择审批角色或指定审批用户。'); return }
    if (editing.enabled && nodes.length < 1) { setFormError('启用审批流程时至少需要 1 个审批节点。'); return }
    setBusy(true)
    setFormError('')
    try {
      await api.put('/approval-flows/' + editing.doc_type, {
        enabled: editing.enabled,
        require_approval: editing.require_approval,
        nodes,
        ai_precheck: editing.ai_precheck,
        ai_amount_threshold: threshold,
        notify_roles: editing.notify_roles,
      })
      toast('审批流程已保存：' + editing.doc_type_label, 'success')
      setEditing(null)
      query.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存审批流程失败')
    } finally {
      setBusy(false)
    }
  }

  const resetFlow = async (row) => {
    const ok = await confirm({
      title: '恢复默认审批流程',
      description: '将「' + row.doc_type_label + '」恢复为内置默认配置：销售订单与采购订单默认启用会计审核，其它单据默认不启用；已发起的审批申请不受影响。',
      confirmText: '恢复默认',
      danger: true,
    })
    if (!ok) return
    try {
      await api.post('/approval-flows/' + row.doc_type + '/reset')
      toast('已恢复默认流程：' + row.doc_type_label, 'success')
      query.reload()
    } catch (error) {
      toast(error && error.message ? error.message : '恢复默认流程失败', 'danger')
    }
  }

  const columns = useMemo(() => [
    { key: 'doc_type', title: '单据类型', width: 108, render: (row) => <span className="erp-strong">{row.doc_type_label || row.doc_type}</span> },
    {
      key: 'enabled', title: '启用', width: 74, align: 'center',
      render: (row) => <Badge tone={row.enabled ? 'success' : 'neutral'}>{row.enabled ? '已启用' : '未启用'}</Badge>,
    },
    {
      key: 'require_approval', title: '需审核', width: 84, align: 'center',
      render: (row) => (row.enabled
        ? <Badge tone={row.require_approval ? 'amber' : 'neutral'}>{row.require_approval ? '需审核' : '免审核'}</Badge>
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'nodes', title: '审批节点', width: 250,
      render: (row) => <span className="erp-small" title={nodesSummary(row, roles, users)} style={{ display: 'inline-block', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>{nodesSummary(row, roles, users)}</span>,
    },
    {
      key: 'ai_precheck', title: '智能预审（规则）', width: 150,
      render: (row) => (row.ai_precheck
        ? <span className="erp-small">已开启 · 阈值 {thresholdText(row.ai_amount_threshold)}</span>
        : <span className="erp-dim erp-small">未开启</span>),
    },
    {
      key: 'notify_roles', title: '通知角色', width: 110,
      render: (row) => (Array.isArray(row.notify_role_labels) && row.notify_role_labels.length
        ? <span className="erp-small">{row.notify_role_labels.join('、')}</span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'updated_at', title: '更新时间', width: 132, render: (row) => <span className="erp-small erp-muted">{row.updated_at ? dateTime(row.updated_at) : '—'}</span> },
    {
      key: 'actions', title: '操作', width: 132, align: 'center', sticky: 'right',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', label: '编辑流程', icon: 'edit', onClick: () => openEdit(row), disabled: !canEdit },
            { key: 'reset', label: '恢复默认', onClick: () => resetFlow(row), disabled: !canEdit },
          ]} />
        </div>
      ),
    },
  ], [roles, users, canEdit])

  return (
    <div>
      <PageHeader
        title="审批流程"
        subtitle="按单据类型配置是否需要审核、审批节点与审批人（角色或指定用户），以及规则式智能预审阈值；保存后新发起的审批按流程生成待办。"
        actions={<Button icon="refresh" onClick={() => query.reload()}>刷新</Button>}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="启用流程" value={query.loading && !query.data ? '—' : summary.enabled} icon="check-circle" tone="accent" foot={<span>已启用的单据类型</span>} />
        <Kpi label="需先审批" value={query.loading && !query.data ? '—' : summary.required} icon="shield" tone="warn" foot={<span>确认/提交前必须审批通过</span>} />
        <Kpi label="审批节点" value={query.loading && !query.data ? '—' : summary.nodes} icon="list" foot={<span>全部流程节点合计</span>} />
        <Kpi label="规则预审" value={query.loading && !query.data ? '—' : summary.precheck} icon="alert-triangle" foot={<span>开启智能预审（规则）的流程</span>} />
      </div>

      <Toolbar
        left={<span className="erp-small erp-muted">{canEdit ? '修改流程属于系统设置权限；已发起的审批不受流程变更影响。' : '当前操作员没有系统设置权限，只能查看流程配置。'}</span>}
        right={<span className="erp-small erp-muted">共 {rows.length} 类单据</span>}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={query.loading && !query.data}
          onRowClick={(row) => { if (canEdit) openEdit(row) }}
          emptyTitle="还没有审批流程配置"
          emptyDescription="审批流程由宿主内置默认配置自动补齐；刷新后可编辑各单据类型的审核规则。"
          emptyAction={<Button size="sm" icon="refresh" onClick={() => query.reload()}>重新加载</Button>}
        />
      )}

      <Drawer
        open={Boolean(editing)}
        width="wide"
        title={editing ? '审批流程 · ' + editing.doc_type_label : '审批流程'}
        subtitle="节点按顺序逐级审批，最后一个节点通过后申请才算通过；申请人不能审批自己的单据；系统管理员可代批或自批。"
        onClose={closeEdit}
        footer={editing ? (
          <>
            <Button variant="ghost" onClick={closeEdit} disabled={busy}>取消</Button>
            <Button icon="rotate-ccw" onClick={() => { const row = rows.find((item) => item.doc_type === editing.doc_type); if (row) resetFlow(row) }} disabled={busy || !canEdit}>恢复默认</Button>
            <Button variant="primary" onClick={save} busy={busy} disabled={!canEdit}>保存流程</Button>
          </>
        ) : null}
      >
        {editing ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={2}>
              <Field label="启用审批流程" hint="启用后该类单据发起审批时按本流程生成节点">
                <Switch checked={editing.enabled} onChange={(value) => patchForm({ enabled: value })} disabled={!canEdit} />
              </Field>
              <Field label="启用后需要审核" hint="开启时单据确认/提交前必须审批通过，关闭表示只记录审批不阻断业务">
                <Switch checked={editing.require_approval} onChange={(value) => patchForm({ require_approval: value })} disabled={!canEdit} />
              </Field>
              <Field label="智能预审（规则）" hint="本地规则判断金额阈值、客户信用、重复待审批与金额一致性，不调用模型">
                <Switch checked={editing.ai_precheck} onChange={(value) => patchForm({ ai_precheck: value })} disabled={!canEdit} />
              </Field>
              <Field label="预审金额阈值" hint="审批金额超过该值时预审标记为「关注」，0 表示不按金额提示">
                <Input type="number" min="0" step="1000" value={editing.ai_amount_threshold} onChange={(event) => patchForm({ ai_amount_threshold: event.target.value })} disabled={!canEdit} />
              </Field>
              <Field label="通知角色" hint="待办提醒的目标角色（顶栏待办与审批中心按当前审批人统计，通知角色仅作配置留痕）" span={2}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', paddingTop: 2 }}>
                  {roles.map((role) => (
                    <Checkbox
                      key={role.id}
                      checked={editing.notify_roles.includes(role.id)}
                      disabled={!canEdit}
                      onChange={(checked) => toggleNotifyRole(role.id, checked)}
                    >{role.label}</Checkbox>
                  ))}
                </div>
              </Field>
            </FormGrid>

            <div className="erp-divider" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="erp-small erp-strong">审批节点（{editing.nodes.length} 个）</span>
              <span className="erp-small erp-muted">按顺序逐级审批</span>
              <span className="erp-tool-spacer" style={{ flex: 1 }} />
              <Button size="sm" icon="plus" onClick={addNode} disabled={!canEdit || editing.nodes.length >= 10}>添加节点</Button>
            </div>
            {editing.nodes.length ? editing.nodes.map((node, index) => (
              <div
                key={index}
                className="erp-card"
                style={{ padding: '8px 10px', marginBottom: 8, borderColor: 'var(--line)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <Badge tone="accent">{'第 ' + (index + 1) + ' 节点'}</Badge>
                  <span className="erp-small erp-muted">{nodeAssigneeText(node, roles, users)}</span>
                  <span style={{ flex: 1 }} />
                  <IconButton icon="arrow-up" label="上移" onClick={() => moveNode(index, -1)} disabled={!canEdit || index === 0} />
                  <IconButton icon="arrow-down" label="下移" onClick={() => moveNode(index, 1)} disabled={!canEdit || index === editing.nodes.length - 1} />
                  <IconButton icon="trash" label="删除节点" onClick={() => removeNode(index)} disabled={!canEdit} />
                </div>
                <FormGrid columns={3}>
                  <Field label="节点名称">
                    <Input value={node.label} onChange={(event) => patchNode(index, { label: event.target.value })} placeholder="如：会计复核" disabled={!canEdit} />
                  </Field>
                  <Field label="审批人类型">
                    <Select
                      value={nodeTypeOf(node)}
                      onChange={(event) => changeNodeType(index, event.target.value)}
                      options={NODE_TYPE_OPTIONS}
                      disabled={!canEdit}
                    />
                  </Field>
                  {nodeTypeOf(node) === 'user' ? (
                    <Field label="指定审批用户">
                      <Select
                        value={node.user_id ? String(node.user_id) : ''}
                        onChange={(event) => patchNode(index, { user_id: event.target.value ? Number(event.target.value) : null })}
                        options={users.map((user) => ({ value: String(user.id), label: (user.display_name || user.username) + '（' + (user.role_label || user.role) + '）' }))}
                        placeholder="选择用户"
                        disabled={!canEdit}
                      />
                    </Field>
                  ) : (
                    <Field label="审批角色">
                      <Select
                        value={node.role}
                        onChange={(event) => patchNode(index, { role: event.target.value })}
                        options={roles.map((role) => ({ value: role.id, label: role.label }))}
                        placeholder="选择角色"
                        disabled={!canEdit}
                      />
                    </Field>
                  )}
                </FormGrid>
              </div>
            )) : (
              <div className="erp-warning-box" style={{ marginBottom: 8 }}>
                <Icon name="alert-triangle" size={14} />
                未配置审批节点：未启用流程可以留空；启用流程时至少需要 1 个节点，否则不能保存。
              </div>
            )}
            <div className="erp-small erp-muted">
              审批人只允许具备业务写权限的角色（系统管理员 / 会计）或这些角色的启用账号；节点快照在发起审批时写入，
              之后修改流程不会改变已在途的审批申请。
            </div>
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
