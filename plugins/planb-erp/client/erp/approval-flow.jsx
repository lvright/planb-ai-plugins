/**
 * 单据就地审批：在单据详情 / 联查抽屉里直接查看审批流进度并通过、驳回或撤销，
 * 不再跳到审批中心的总列表；审批中心仍作为全量待办与历史查询入口。
 *
 * 数据来自 /approvals/latest 与 /approvals/:id，审批规则（节点、角色、指定审批人、
 * 申请人回避）与宿主 approvals.js 的 assertDecidable 保持同一口径；提交动作只调用
 * 审批接口，单据状态回写仍由宿主完成。
 */
import React, { useMemo, useState } from 'react'
import { api, describeError } from './api.js'
import { useErp, useQuery } from './hooks.js'
import {
  Badge, Button, DescriptionColumns, Drawer, ErrorBlock, Field, StatusBadge, Textarea,
} from './ui.jsx'
import { Icon } from './icons.jsx'
import { dateTime, money, roleLabel, statusLabel } from './format.js'
import { ACTION_PERMISSIONS, usePermission } from './action-visibility.js'
import { DocumentDetailPanel } from './document-detail.jsx'
import { APPROVAL_STATUS_META, DOC_TYPE_LABELS, approvalStatusMeta } from './pages/supply/approval-launch.jsx'

const NODE_STATUS_META = {
  pending: { label: '待审批', tone: 'amber' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  skipped: { label: '已跳过', tone: 'neutral' },
}

const AI_PRECHECK_META = {
  pass: { label: '预审通过', tone: 'success' },
  warn: { label: '预审关注', tone: 'amber' },
  block: { label: '预审阻断', tone: 'danger' },
}

const ACTION_LABELS = {
  create: '提交申请',
  approve: '审批通过',
  reject: '驳回申请',
  cancel: '撤销申请',
}

const NODE_COLORS = {
  pending: 'var(--amber)',
  approved: 'var(--success)',
  rejected: 'var(--danger)',
  skipped: 'var(--ink-4)',
}

/** 申请人匹配与宿主 isSamePerson 同口径：同时比对显示名与登录名。 */
function samePerson(applicant, user) {
  const target = String(applicant || '').trim().toLowerCase()
  if (!target) return false
  const source = user && typeof user === 'object' ? user : {}
  return [source.display_name, source.username]
    .map((value) => String(value || '').trim().toLowerCase())
    .filter(Boolean)
    .includes(target)
}

function docLabelOf(row, fallback) {
  if (!row) return fallback || '单据'
  return DOC_TYPE_LABELS[row.doc_type] || row.doc_type_label || fallback || '单据'
}

function statusMeta(status) {
  return APPROVAL_STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function nodeMeta(status) {
  return NODE_STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

function aiPrecheckMeta(row) {
  const status = row && row.ai_precheck_status ? String(row.ai_precheck_status) : ''
  if (!status) return null
  return AI_PRECHECK_META[status] || { label: status, tone: 'neutral' }
}

export function approvalDocLabel(row, fallback) {
  return docLabelOf(row, fallback)
}

/** 审批申请查询：优先按申请 id，其次按单据类型 + 主键查最新一条，返回详情与日志。 */
export function useApprovalRequest(options = {}) {
  const { docType = '', docId = 0, requestId = 0, enabled = true } = options || {}
  const wantLatest = Boolean(enabled && !requestId && docType && docId)
  const latestQuery = useQuery(
    '/approvals/latest',
    { docType, docId },
    { enabled: wantLatest },
  )
  const latest = latestQuery.data && Array.isArray(latestQuery.data.rows) && latestQuery.data.rows.length
    ? latestQuery.data.rows[0]
    : null
  const targetId = Number(requestId) > 0 ? Number(requestId) : Number(latest && latest.id) || 0
  const detailQuery = useQuery('/approvals/' + targetId, {}, { enabled: Boolean(enabled && targetId > 0) })
  const detail = detailQuery.data && detailQuery.data.row ? detailQuery.data.row : null
  const logs = detailQuery.data && Array.isArray(detailQuery.data.logs) ? detailQuery.data.logs : []
  const row = detail || latest
  const reload = () => {
    if (wantLatest) latestQuery.reload()
    if (targetId > 0) detailQuery.reload()
  }
  return {
    latest,
    row,
    logs,
    loading: Boolean(latestQuery.loading || detailQuery.loading),
    error: latestQuery.error || detailQuery.error,
    reload,
    hasRequest: Boolean(row),
  }
}

/**
 * 当前操作员对审批单的可执行动作：与宿主 assertDecidable 同口径。
 * 返回 canApprove / canCancel 与不可审批原因，页面据此隐藏按钮或提示。
 */
export function useApprovalActions(row) {
  const { currentUser, role } = useErp()
  const canWrite = usePermission(ACTION_PERMISSIONS.business)
  return useMemo(() => {
    if (!row) {
      return { canApprove: false, canCancel: false, reason: '该单据还没有提交审批' }
    }
    if (row.status !== 'pending') {
      return { canApprove: false, canCancel: false, reason: '审批状态为「' + statusMeta(row.status).label + '」，无需处理' }
    }
    const isApplicant = samePerson(row.applicant, currentUser)
    // 撤销条件与宿主 cancelApprovalRequest 一致：待审批且申请人本人或管理员；写接口仍需业务单据写权限。
    const canCancel = canWrite && (role === 'admin' || isApplicant)
    if (!canWrite) return { canApprove: false, canCancel: false, reason: '当前操作员没有业务单据写权限' }
    if (role !== 'admin' && isApplicant) {
      return { canApprove: false, canCancel, reason: '申请由本人提交，需由其他审批人处理' }
    }
    const assignedUserId = Number(row.assigned_user_id) || 0
    if (assignedUserId) {
      const sameUser = Number(currentUser && currentUser.id) === assignedUserId
      return {
        canApprove: sameUser,
        canCancel,
        reason: sameUser ? '' : '当前节点由指定审批人「' + (row.assigned_label || '—') + '」处理',
      }
    }
    const assignedRole = String(row.assigned_role || row.approver_role || '')
    const canApprove = role === 'admin' || (assignedRole && role === assignedRole)
    return {
      canApprove,
      canCancel,
      reason: canApprove ? '' : '当前节点需「' + roleLabel(assignedRole) + '」审批',
    }
  }, [row, currentUser, role, canWrite])
}

/** 审批流程进度条：节点圆点 + 连线 + 当前节点高亮，详情与抽屉共用。 */
export function ApprovalFlowProgress(props) {
  const { row, compact } = props || {}
  if (!row) return null
  const nodes = Array.isArray(row.nodes) && row.nodes.length
    ? row.nodes
    : [{
      index: 1,
      label: '',
      status: row.status === 'published' ? row.status : row.status,
      assignee_label: row.assigned_label || approverLabelOf(row),
      approved_by: row.decided_by || '',
    }]
  const activeIndex = Math.max(0, Math.min(nodes.length - 1, Number(row.current_node_index) || 0))
  const finalStatus = String(row.status || '')
  return (
    <div className={'erp-approval-progress' + (compact ? ' is-compact' : '')} aria-label="审批流程进度">
      {nodes.map((node, index) => {
        const status = String(node.status || 'pending')
        const meta = nodeMeta(status)
        const current = finalStatus === 'pending' && index === activeIndex
        const isLast = index === nodes.length - 1
        return (
          <div className={'erp-approval-node' + (current ? ' is-current' : '')} key={node.index === undefined ? index : node.index}>
            <div className="erp-approval-node-head">
              <span className="erp-approval-dot" style={{ background: current ? 'var(--accent)' : (NODE_COLORS[status] || 'var(--ink-4)') }}>
                {status === 'approved' ? <Icon name="check" size={10} /> : (status === 'rejected' ? <Icon name="x" size={10} /> : index + 1)}
              </span>
              {!isLast ? <span className="erp-approval-line" style={{ background: status === 'approved' ? 'var(--success)' : 'var(--line)' }} /> : null}
            </div>
            <div className="erp-approval-node-body">
              <div className="erp-approval-node-title">
                第 {node.index || index + 1} 节点{node.label ? ' · ' + node.label : ''}
              </div>
              <div className="erp-approval-node-meta">
                {node.assignee_label || ''}
                {node.approved_by ? ' · ' + node.approved_by : ''}
              </div>
              <div className="erp-approval-node-state">
                <Badge tone={meta.tone}>{current ? '当前节点' : meta.label}</Badge>
                {node.approved_at ? <span className="erp-small erp-muted">{dateTime(node.approved_at)}</span> : null}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function approverLabelOf(row) {
  return row.assigned_label || row.approver_role_label || row.approver_role || ''
}

/** 审批状态徽标：与审批列表同一口径。 */
export function ApprovalStateBadge(props) {
  const meta = statusMeta(props && props.status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

/** 审批日志列表：提交、通过、驳回与撤销逐条留痕。 */
export function ApprovalLogList(props) {
  const { logs = [] } = props || {}
  const list = Array.isArray(logs) ? logs : []
  if (!list.length) return <div className="erp-small erp-muted">暂无审批日志。</div>
  return (
    <div>
      {list.map((log) => (
        <div className="erp-list-row" key={log.id}>
          <div className="erp-list-main">
            <b>{log.action_label || ACTION_LABELS[log.action] || log.action}</b>
            <span>{[log.actor, log.comment].filter(Boolean).join(' · ') || '—'}</span>
          </div>
          <div className="erp-small erp-muted">{dateTime(log.at)}</div>
        </div>
      ))}
    </div>
  )
}

/** 审批单关联的业务单据类型：与宿主 GET /documents/detail 的支持范围一致，其他类型不请求接口。 */
const APPROVAL_DOC_DETAIL_TYPES = new Set([
  'sales_order', 'purchase_order', 'purchase_requisition', 'sales_quotation', 'sales_contract',
  'subcontract_order', 'engineering_change', 'sales_price_policy', 'purchase_price_policy',
  'receipt', 'payment',
])

/** 无单据可展示时的说明卡片：与单据详情面板同样带标题，避免审批抽屉里只留一段空白。 */
function documentDetailHint(hint) {
  return (
    <div className="erp-card" style={{ padding: '10px 12px' }}>
      <div className="erp-row" style={{ gap: 6 }}>
        <Icon name="receipt" size={14} />
        <b className="erp-small">单据详情</b>
      </div>
      <div className="erp-small erp-muted" style={{ marginTop: 6 }}>{hint}</div>
    </div>
  )
}

/**
 * 审批单关联单据详情：审批时直接核对业务单据的表头字段、明细行与核销明细，
 * 不再只有审批单摘要；类型为「其他单据」或没有单据主键时给出说明。
 * 审批状态或审批时间变化后按单据主键重建，保证批准 / 驳回后重新拉取详情。
 */
export function ApprovalDocumentDetail(props) {
  const { row } = props || {}
  const docType = row ? String(row.doc_type || '') : ''
  const docId = Number(row && row.doc_id) || 0
  if (!docType) {
    return documentDetailHint('该审批单没有登记单据类型，无法定位业务单据；审批结论仍按审批流记录。')
  }
  if (docType === 'other') {
    return documentDetailHint('该审批单类型为「其他单据」，没有可展示的业务单据详情；审批结论仍按审批流记录。')
  }
  if (!APPROVAL_DOC_DETAIL_TYPES.has(docType)) {
    return documentDetailHint('暂不支持展示该类型单据的详情；审批结论仍按审批流记录。')
  }
  if (!docId) {
    return documentDetailHint('该审批单没有关联单据主键，无法定位业务单据；补录单据 ID 后可查看完整详情。')
  }
  return (
    <DocumentDetailPanel
      key={docType + ':' + docId + ':' + String(row.status || '') + ':' + String(row.decided_at || '')}
      type={docType}
      id={docId}
    />
  )
}

/**
 * 单据就地审批抽屉：单据详情、订单流程与列表行都可以打开它。
 * 关闭时不丢失审批状态，操作成功后通过 onChanged 通知宿主页面刷新单据与审批状态。
 */
export function ApprovalWorkflowDrawer(props) {
  const {
    open, docType = '', docId = 0, requestId = 0, docLabel = '', docNumber = '',
    onClose, onChanged,
  } = props || {}
  const { toast } = useErp()
  const { row, logs, loading, error, reload } = useApprovalRequest({
    docType, docId, requestId, enabled: Boolean(open),
  })
  const actions = useApprovalActions(row)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')

  const runAction = async (kind) => {
    if (!row) return
    const text = String(comment || '').trim()
    if (kind === 'reject' && !text) { setActionError('请填写驳回原因，申请人据此补充资料。'); return }
    setBusy(kind)
    setActionError('')
    try {
      if (kind === 'approve') await api.post('/approvals/' + row.id + '/approve', { comment: text || undefined })
      else if (kind === 'reject') await api.post('/approvals/' + row.id + '/reject', { reason: text })
      else await api.post('/approvals/' + row.id + '/cancel')
      toast(kind === 'approve' ? '审批已通过：' + row.number : kind === 'reject' ? '审批已驳回：' + row.number : '审批申请已撤销：' + row.number, 'success')
      setComment('')
      reload()
      if (typeof onChanged === 'function') onChanged()
    } catch (err) {
      setActionError(describeError(err))
    } finally {
      setBusy('')
    }
  }

  const label = docLabel || docLabelOf(row)
  const number = docNumber || (row && row.doc_number) || ''
  const precheck = aiPrecheckMeta(row)
  const items = row ? [
    { label: '审批编号', value: row.number },
    { label: '单据类型', value: label },
    { label: '单据编号', value: number || '—' },
    { label: '单据 ID', value: row.doc_id || '—' },
    { label: '审批标题', value: row.title || '—' },
    { label: '金额', value: <b className="erp-num">{money(row.amount)}</b> },
    { label: '申请人', value: row.applicant || '—' },
    { label: '审批状态', value: <ApprovalStateBadge status={row.status} /> },
    { label: '当前节点', value: (row.progress_label || '第 1/1 节点') + (row.assigned_label ? ' · ' + row.assigned_label : '') },
    { label: '创建时间', value: row.created_at ? dateTime(row.created_at) : '—' },
    { label: '审批时间', value: row.decided_at ? dateTime(row.decided_at) : '—' },
    { label: '审批意见', value: row.decision_comment || '—' },
  ] : []

  return (
    <Drawer
      open={Boolean(open)}
      width="wide"
      title={label + '审批流'}
      subtitle={[number, row ? statusMeta(row.status).label : '未提交审批', row && row.progress_label].filter(Boolean).join(' · ')}
      onClose={onClose}
      footer={(
        <>
          <span className="erp-small erp-muted" style={{ marginRight: 'auto' }}>当前单据就地审批，审批中心仍可查询全部申请</span>
          <Button variant="ghost" onClick={onClose}>关闭</Button>
          {actions.canCancel ? <Button icon="history" onClick={() => runAction('cancel')} busy={busy === 'cancel'} disabled={Boolean(busy)}>撤销申请</Button> : null}
          {actions.canApprove ? (
            <>
              <Button icon="x" variant="outline" onClick={() => runAction('reject')} busy={busy === 'reject'} disabled={Boolean(busy)}>驳回</Button>
              <Button icon="check" variant="primary" onClick={() => runAction('approve')} busy={busy === 'approve'} disabled={Boolean(busy)}>批准</Button>
            </>
          ) : null}
        </>
      )}
    >
      {error ? <ErrorBlock error={error} onRetry={reload} /> : loading && !row ? (
        <div className="erp-loading"><span className="erp-spinner" />正在读取审批流…</div>
      ) : !row ? (
        <div className="erp-empty">
          <b>该单据还没有提交审批</b>
          <p>提交审核后可在这里查看审批流进度，并由当前节点审批人直接批准或驳回。</p>
        </div>
      ) : (
        <div className="erp-stack">
          <DescriptionColumns items={items} count={2} />
          <div className="erp-divider" />
          <ApprovalDocumentDetail row={row} />
          <div className="erp-divider" />
          <div className="erp-row is-between">
            <span className="erp-small erp-strong">审批流进度</span>
            <span className="erp-row" style={{ gap: 6 }}>
              {precheck ? <Badge tone={precheck.tone}>{precheck.label}</Badge> : null}
              <ApprovalStateBadge status={row.status} />
            </span>
          </div>
          <ApprovalFlowProgress row={row} />
          {row.status === 'pending' ? (
            <>
              <div className="erp-divider" />
              {actions.canApprove ? (
                <>
                  <div className="erp-small erp-strong">当前节点处理</div>
                  <div className="erp-warning-box is-info" style={{ marginTop: 6 }}>
                    <Icon name="info" size={14} />
                    <span>当前节点：{row.progress_label || '第 1/1 节点'} · 审批人 {row.assigned_label || approverLabelOf(row)}；审批意见会写入审批日志。</span>
                  </div>
                  <Field label="审批意见 / 驳回原因" hint="批准时可选；驳回时必填。">
                    <Textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} placeholder="如：金额与合同已核对，同意；驳回时说明需补充的资料" />
                  </Field>
                </>
              ) : (
                <div className="erp-warning-box is-warn">
                  <Icon name="lock" size={14} />
                  <span>{actions.reason}</span>
                </div>
              )}
              {actionError ? <div className="erp-warning-box is-danger"><Icon name="x" size={14} /><span>{actionError}</span></div> : null}
            </>
          ) : null}
          <div className="erp-divider" />
          <div className="erp-small erp-strong">审批记录（{logs.length} 条）</div>
          <ApprovalLogList logs={logs} />
        </div>
      )}
    </Drawer>
  )
}

/**
 * 单据内嵌审批流卡片：详情抽屉里展示状态、进度与当前审批人，并提供就地审批入口。
 * 未提交审批时给出引导，不占用大块版面。
 */
export function ApprovalInlinePanel(props) {
  const { docType, docId, title = '审批流', onChanged } = props || {}
  const [open, setOpen] = useState(false)
  const { row, loading } = useApprovalRequest({ docType, docId })
  const actions = useApprovalActions(row)
  if (loading && !row) {
    return <div className="erp-small erp-muted">正在读取审批流…</div>
  }
  if (!row) {
    return (
      <div className="erp-card" style={{ padding: '10px 12px' }}>
        <div className="erp-row is-between">
          <span className="erp-row" style={{ gap: 6 }}><Icon name="shield" size={14} /><b className="erp-small">{title}</b></span>
          <Badge tone="neutral">未提交审批</Badge>
        </div>
        <div className="erp-small erp-muted" style={{ marginTop: 6 }}>提交审核后可在这里查看审批流进度，并直接在当前节点批准或驳回。</div>
      </div>
    )
  }
  return (
    <div className="erp-card" style={{ padding: '10px 12px' }}>
      <div className="erp-row is-between" style={{ gap: 8 }}>
        <span className="erp-row" style={{ gap: 6 }}>
          <Icon name="shield" size={14} />
          <b className="erp-small">{title}</b>
          <ApprovalStateBadge status={row.status} />
          {actions.canApprove ? <Badge tone="accent">待我审批</Badge> : null}
        </span>
        <Button size="sm" icon="check" variant={actions.canApprove ? 'primary' : 'secondary'} onClick={() => setOpen(true)}>
          {actions.canApprove ? '就地审批' : '查看审批流'}
        </Button>
      </div>
      <div style={{ marginTop: 8 }}>
        <ApprovalFlowProgress row={row} compact />
      </div>
      <div className="erp-row is-between" style={{ marginTop: 6 }}>
        <span className="erp-small erp-muted">
          {row.progress_label || '第 1/1 节点'} · {row.assigned_label ? '当前审批人 ' + row.assigned_label : (actions.reason || '')}
        </span>
        <span className="erp-small erp-muted">申请：{row.applicant || '—'} · {row.created_at ? dateTime(row.created_at) : ''}</span>
      </div>
      <ApprovalWorkflowDrawer
        open={open}
        docType={docType}
        docId={docId}
        onClose={() => setOpen(false)}
        onChanged={() => { if (typeof onChanged === 'function') onChanged() }}
      />
    </div>
  )
}

/** 列表行 / 工具栏的审批流按钮：自己管理抽屉，不需要页面维护申请 id。 */
export function ApprovalFlowButton(props) {
  const { docType, docId, label = '审批流', size = 'sm', variant = 'secondary', icon = 'shield', onChanged, disabled } = props || {}
  const [open, setOpen] = useState(false)
  const { row } = useApprovalRequest({ docType, docId, enabled: Boolean(docType && docId) })
  const meta = row ? statusMeta(row.status) : null
  return (
    <>
      <Button size={size} variant={variant} icon={icon} disabled={disabled || !docType || !docId} onClick={() => setOpen(true)}>
        {label}
        {meta ? ' · ' + meta.label : ''}
      </Button>
      <ApprovalWorkflowDrawer
        open={open}
        docType={docType}
        docId={docId}
        onClose={() => setOpen(false)}
        onChanged={() => { if (typeof onChanged === 'function') onChanged() }}
      />
    </>
  )
}
