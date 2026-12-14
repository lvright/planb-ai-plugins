/**
 * 订单 / 采购申请 / 工程变更 / 报价 / 合同 / 价格政策 / 委外订单共用的审批联动弹窗与状态徽标。
 *
 * 弹窗按单据行自动带出单据类型、编号、金额与申请人（采购申请取申请单申请人），并读取该单据类型的
 * 审批流程配置：流程启用时展示配置好的审批节点（角色或指定用户），不再手选固定角色；
 * 流程未启用或读取失败时回退旧逻辑手选审批角色。提交 POST /approvals 后宿主按流程
 * 生成多节点待办并回写单据状态（approval_status / 采购申请 status / 工程变更状态），
 * 智能预审（规则 + 大模型）结论随申请返回并提示来源与回退原因。
 *
 * 业务页用 businessApprovalGate 判断流程是否要求审批通过：流程启用且要求审核时，确认报价 /
 * 激活合同 / 启用价格 / 下达委外等动作先校验 approval_status，未通过就引导到提交审核弹窗。
 *
 * 业务列表的「批量提交审核」复用与弹窗相同的申请载荷（approvalPayloadOf）：逐张提交、
 * 智能预检阻断等失败逐条返回，页面汇总成功 / 失败后刷新列表与审批状态。
 */
import React, { useEffect, useState } from 'react'
import { api, describeError } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DescriptionList, Field, FormGrid, Modal, Select, Textarea,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, statusLabel } from '../../format.js'

export const DOC_TYPE_LABELS = {
  sales_order: '销售订单',
  purchase_order: '采购订单',
  purchase_requisition: '采购申请',
  engineering_change: '工程变更',
  sales_quotation: '销售报价单',
  sales_contract: '销售合同',
  sales_price_policy: '销售价格政策',
  purchase_price_policy: '采购价格政策',
  subcontract_order: '委外订单',
}

/** 审批通过后的业务口径提示：审批只回写 approval_status，业务动作仍在各自页面完成。 */
export const DOC_TYPE_APPROVAL_HINTS = {
  sales_order: '审批通过只回写销售订单的审批状态；订单确认、关闭等业务推进仍在订单页面完成。',
  purchase_order: '审批通过只回写采购订单的审批状态；订单确认、关闭等业务推进仍在订单页面完成。',
  purchase_requisition: '审批申请按当前采购申请单自动带出编号与金额；审批通过后回写采购申请为「已审批」，可继续下推采购订单草稿；驳回回写驳回原因，撤销后申请保持已提交、可重新发起。',
  engineering_change: '审批申请按当前工程变更自动带出编号与申请人；审批最终通过或驳回由审批中心回写工程变更状态，版本应用仍在工程变更页完成。',
  sales_quotation: '审批通过后报价单的审批状态变为「已通过」，确认报价才可执行；审批只回写审批状态，报价明细修改与确认仍在报价页完成。',
  sales_contract: '审批通过后合同的审批状态变为「已通过」，激活合同才可执行；审批只回写审批状态，激活与终止仍在合同页完成。',
  sales_price_policy: '审批通过后销售价格政策的审批状态变为「已通过」，才允许把价格政策改为「启用」；审批只回写审批状态，价格维护仍在价格政策页完成。',
  purchase_price_policy: '审批通过后采购价格政策的审批状态变为「已通过」，才允许把价格政策改为「启用」；审批只回写审批状态，价格维护仍在价格政策页完成。',
  subcontract_order: '审批通过后委外订单的审批状态变为「已通过」，下达委外才可执行；审批只回写审批状态，下达、发料与收货仍在委外订单页完成。',
}

/** 采购申请没有 approval_status 列，审批结论直接回写申请单状态，提示文案单独说明。 */
const REQUISITION_HINT = '审批申请按当前采购申请单自动带出编号与金额；审批通过后回写采购申请为「已审批」，可继续下推采购订单草稿；驳回回写驳回原因，撤销后申请保持已提交、可重新发起。'

/** 与宿主 approval-flows.js 的 APPROVER_ROLES 一致：只有业务写权限角色可以担任审批人。 */
const APPROVER_ROLE_OPTIONS = [
  { value: 'accountant', label: '会计' },
  { value: 'admin', label: '系统管理员' },
]

export const APPROVAL_STATUS_META = {
  none: { label: '未提交审核', tone: 'neutral' },
  pending: { label: '待审批', tone: 'amber' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
  cancelled: { label: '已撤销', tone: 'neutral' },
}

const AI_PRECHECK_META = {
  pass: { label: '预审通过', tone: 'success' },
  warn: { label: '预审关注', tone: 'amber' },
  block: { label: '预审阻断', tone: 'danger' },
}

/** 只有未提交审核、已驳回与已撤销的单据可以提交审核，待审批与已通过不再重复提交。 */
export function canLaunchApproval(status) {
  return ['none', 'rejected', 'cancelled'].includes(String(status || 'none'))
}

export function approvalStatusMeta(status) {
  return APPROVAL_STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
}

export function ApprovalStatusBadge(props) {
  const { status } = props || {}
  const meta = approvalStatusMeta(status)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

/** 审批中心定位键：业务页「查看审批」写入，审批中心挂载后按 id 打开对应申请。 */
export const APPROVALS_FOCUS_KEY = 'planb-erp.approvals.focus'

/** 跳到审批中心并定位到指定审批申请（没有 id 时只跳页面）。 */
export function openApprovalCenter(navigate, requestId) {
  if (requestId) {
    try {
      window.localStorage.setItem(APPROVALS_FOCUS_KEY, JSON.stringify({ id: Number(requestId), at: Date.now() }))
    } catch {
      // 本地存储不可用时只做页面跳转
    }
  }
  if (typeof navigate === 'function') navigate('approvals')
}

/**
 * 业务动作的审批闸门：流程未启用或不需要审核时放行（保持旧行为）；启用审核时只有
 * approval_status=approved 放行。返回 required / allowed / status / statusLabel 供页面展示与引导。
 */
export function businessApprovalGate(flow, row) {
  const required = Boolean(flow && flow.enabled && flow.require_approval)
  const status = String((row && row.approval_status) || 'none')
  const meta = APPROVAL_STATUS_META[status] || { label: statusLabel(status), tone: 'neutral' }
  return {
    required,
    allowed: !required || status === 'approved',
    status,
    statusLabel: meta.label,
    flow,
  }
}

/**
 * 业务动作前置检查：不通过时给出中文原因并引导——可重新提交审核的单据直接打开提交审核弹窗，
 * 审批中的单据提示去审批中心。返回 true 表示可以继续执行业务动作。
 */
export function requireBusinessApproval(options) {
  const source = options && typeof options === 'object' ? options : {}
  const gate = businessApprovalGate(source.flow, source.row)
  if (gate.allowed) return true
  const actionLabel = source.actionLabel || '继续操作'
  const docLabel = DOC_TYPE_LABELS[source.docType] || '单据'
  const prefix = '该' + docLabel + '审批状态为「' + gate.statusLabel + '」，需审批通过后才能' + actionLabel + '。'
  if (canLaunchApproval(gate.status)) {
    if (typeof source.toast === 'function') source.toast(prefix + '已为你打开提交审核。', 'warning')
    if (typeof source.onLaunch === 'function') source.onLaunch()
  } else {
    if (typeof source.toast === 'function') source.toast(prefix + '请先在审批中心处理。', 'warning')
    if (typeof source.onView === 'function') source.onView()
  }
  return false
}

function aiPrecheckMeta(row) {
  const status = row && row.ai_precheck_status ? String(row.ai_precheck_status) : ''
  if (!status) return null
  return AI_PRECHECK_META[status] || { label: status, tone: 'neutral' }
}

function applicantNameOf(user) {
  const source = user && typeof user === 'object' ? user : {}
  return source.display_name || source.username || '系统管理员'
}

/**
 * 审批申请载荷：与提交审核弹窗同一口径（单据类型 / 主键 / 编号 / 标题 / 金额 / 申请人），
 * 供业务列表批量提交审核复用。价格政策等没有单号或总金额的单据由页面通过 numberOf / amountOf
 * 传入合成口径；编号为空时直接抛错，由批量调用方计入失败原因。
 */
export function approvalPayloadOf(docType, doc, options = {}) {
  const source = options && typeof options === 'object' ? options : {}
  const row = doc && typeof doc === 'object' ? doc : {}
  const typeLabel = DOC_TYPE_LABELS[docType] || '单据'
  const rawNumber = typeof source.numberOf === 'function' ? source.numberOf(row) : row.number
  const number = String(rawNumber === undefined || rawNumber === null ? '' : rawNumber).trim()
  if (!number) throw new Error(typeLabel + '缺少单据编号，不能提交审核。')
  const rawAmount = typeof source.amountOf === 'function' ? source.amountOf(row) : row.total
  const amount = Number(rawAmount)
  const payload = {
    doc_type: docType,
    doc_number: number,
    title: typeLabel + ' ' + number + ' 审批',
    amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
    // 流程未启用时宿主按旧单节点逻辑校验审批角色；流程启用时按节点快照生成、忽略该字段
    approver_role: 'accountant',
    remark: String(source.remark || '批量提交审核'),
  }
  const docId = Number(row.id)
  if (Number.isInteger(docId) && docId > 0) payload.doc_id = docId
  const applicant = String(source.applicant || '').trim()
  if (applicant) payload.applicant = applicant
  return payload
}

/**
 * 逐张创建审批申请（批量提交审核）：单张失败（智能预检阻断、重复待审批、已通过、业务状态不允许）
 * 只记入 failures 并继续处理其余单据，页面按成功数 / 失败原因汇总提示，不因一张失败中断整批。
 */
export async function launchApprovalBatch(docType, docs, options = {}) {
  const source = options && typeof options === 'object' ? options : {}
  const list = (Array.isArray(docs) ? docs : []).filter(Boolean)
  const result = { total: list.length, success: 0, requests: [], failures: [] }
  for (const doc of list) {
    let payload = null
    try {
      payload = approvalPayloadOf(docType, doc, source)
    } catch (error) {
      result.failures.push({ number: String((doc && doc.number) || '未编号单据'), message: describeError(error) })
      continue
    }
    try {
      const created = await api.post('/approvals', payload)
      result.success += 1
      if (created && created.row) result.requests.push(created.row)
    } catch (error) {
      result.failures.push({ number: payload.doc_number, message: describeError(error) })
    }
  }
  return result
}

/** 批量提交审核结果提示：成功数汇总一次，失败单据逐条给出宿主原文原因（如智能预检阻断）。 */
export function toastApprovalBatchResult(result, toast, options = {}) {
  if (typeof toast !== 'function') return
  const source = result && typeof result === 'object' ? result : {}
  const success = Number(source.success) || 0
  const failures = Array.isArray(source.failures) ? source.failures : []
  const label = String((options && options.label) || '批量提交审核')
  if (success > 0) {
    toast(label + '完成：成功 ' + success + ' 条' + (failures.length ? '，失败 ' + failures.length + ' 条' : ''), failures.length ? 'warning' : 'success')
  } else {
    toast(label + '失败：' + failures.length + ' 条单据未生成审批申请', 'danger')
  }
  for (const item of failures) toast((item.number || '单据') + '：' + item.message, 'danger')
}

/**
 * 业务列表批量提交审核：确认一次后逐张创建审批申请，成功后由页面刷新列表与审批状态。
 * options 需带 docType / docs，可选 applicant / remark / numberOf / amountOf 覆盖页面口径。
 */
export async function submitApprovalBatch(options = {}) {
  const source = options && typeof options === 'object' ? options : {}
  const docs = (Array.isArray(source.docs) ? source.docs : []).filter(Boolean)
  if (!docs.length) return null
  const label = String(source.label || '批量提交审核')
  if (typeof source.confirm === 'function') {
    const ok = await source.confirm({
      title: label,
      description: '将对选中的 ' + docs.length + ' 张单据逐张创建审批申请；智能预检阻断或业务状态不允许的单据会跳过并逐条提示原因。是否继续？',
      confirmText: label,
    })
    if (!ok) return null
  }
  const result = await launchApprovalBatch(source.docType, docs, source)
  toastApprovalBatchResult(result, source.toast, { label })
  return result
}

function nodeLabelOf(node) {
  const source = node && typeof node === 'object' ? node : {}
  return source.assignee_label || source.label || '未指定审批人'
}

/**
 * 共用发起审批弹窗：doc 传业务单据行（需 id / number / total / approval_status），
 * 价格政策等没有单号 / 总金额的单据由页面传入合成的 number 与金额；
 * 成功后调用 onCreated(result) 供页面刷新列表，onClose 关闭弹窗。
 * amountLabel / description 可覆盖金额标题与说明文案，缺省按单据类型取通用口径。
 */
export function ApprovalLaunchModal(props) {
  const { open, docType, doc, onClose, onCreated } = props || {}
  const { toast, currentUser } = useErp()
  // 采购申请等业务单据的申请人取单据上的申请人；缺省用当前操作员
  const applicantOverride = String((props || {}).applicant || '').trim()
  const [approverRole, setApproverRole] = useState('accountant')
  const [remark, setRemark] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const docId = doc && doc.id !== undefined && doc.id !== null ? String(doc.id) : ''
  const isEngineeringChange = docType === 'engineering_change'
  const isPurchaseRequisition = docType === 'purchase_requisition'
  const applicantName = applicantOverride || applicantNameOf(currentUser)

  const flowPath = '/approval-flows/' + (docType || 'sales_order')
  const flowQuery = useQuery(flowPath, {}, { enabled: Boolean(open && docType) })
  const flow = flowQuery.data && flowQuery.data.flow ? flowQuery.data.flow : null
  const flowNodes = flow && Array.isArray(flow.nodes) ? flow.nodes : []
  const flowEnabled = Boolean(flow && flow.enabled && flowNodes.length)

  useEffect(() => {
    if (!open) return
    setApproverRole('accountant')
    setRemark('')
    setError('')
    setBusy(false)
  }, [open, docId])

  const close = () => { if (!busy && onClose) onClose() }

  const submit = async () => {
    if (!doc || busy) return
    const number = String(doc.number || '').trim()
    if (!number) { setError('单据编号为空，不能发起审批。'); return }
    setBusy(true)
    setError('')
    try {
      const typeLabel = DOC_TYPE_LABELS[docType] || '单据'
      const payload = {
        doc_type: docType,
        doc_id: Number(doc.id) || undefined,
        doc_number: number,
        title: typeLabel + ' ' + number + ' 审批',
        amount: Number(doc.total) || 0,
        applicant: applicantName,
        remark: remark.trim() || undefined,
      }
      // 流程启用时审批人由宿主按节点快照生成，手选角色只在无流程时作为旧逻辑兜底
      if (!flowEnabled) payload.approver_role = approverRole
      const result = await api.post('/approvals', payload)
      const requestNumber = result && result.row ? result.row.number : ''
      const aiMeta = aiPrecheckMeta(result && result.row)
      const precheck = result && result.row && result.row.ai_precheck ? result.row.ai_precheck : null
      const aiSummary = precheck ? precheck.summary : ''
      const engineLabel = precheck && precheck.engine === 'llm' ? '大模型+规则' : '规则'
      const fallbackText = precheck && precheck.fallback_reason ? '；' + precheck.fallback_reason : ''
      const stateText = isEngineeringChange
        ? '工程变更状态更新为审批中'
        : (isPurchaseRequisition ? '采购申请已提交并进入审批中心' : '单据状态更新为待审批')
      const base = '审批申请已提交' + (requestNumber ? '：' + requestNumber : '') + '，' + stateText
      if (aiMeta && aiMeta.tone === 'amber') toast(base + '；智能预审（' + engineLabel + '）关注：' + (aiSummary || '存在待复核风险项') + fallbackText, 'warning')
      else if (aiMeta && aiMeta.tone === 'success') toast(base + '；智能预审（' + engineLabel + '）通过' + fallbackText, 'success')
      else toast(base, 'success')
      if (onCreated) onCreated(result)
      if (onClose) onClose()
    } catch (err) {
      setError(err && err.message ? err.message : '提交审批申请失败')
    } finally {
      setBusy(false)
    }
  }

  const typeLabel = DOC_TYPE_LABELS[docType] || '单据'
  const number = doc ? String(doc.number || '').trim() : ''
  const amountLabel = String((props || {}).amountLabel || '单据金额')
  const description = String((props || {}).description || DOC_TYPE_APPROVAL_HINTS[docType] || '审批申请按当前单据自动带出编号与金额；审批通过只回写单据的审批状态，业务动作仍在单据页面完成。')

  return (
    <Modal
      open={Boolean(open && doc)}
      size="sm"
      title="发起审批"
      onClose={close}
      footer={(
        <>
          <Button variant="ghost" onClick={close} disabled={busy}>取消</Button>
          <Button variant="primary" icon="send" onClick={submit} busy={busy}>提交审批</Button>
        </>
      )}
    >
      {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
      <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>{description}</div>
      <DescriptionList items={[
        { label: '单据类型', value: typeLabel },
        { label: '单据编号', value: number || '—' },
        isEngineeringChange
          ? { label: amountLabel, value: '不适用（工程变更没有金额）' }
          : { label: amountLabel, value: <b className="erp-num">{money(doc && doc.total)}</b> },
        { label: '申请人', value: applicantName },
        { label: '当前审批状态', value: <ApprovalStatusBadge status={doc && doc.approval_status} /> },
      ]} />
      <div className="erp-divider" />
      {flowQuery.error ? (
        <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}>
          <Icon name="alert-circle" size={14} />
          审批流程读取失败：{flowQuery.error.message || '未知错误'}；提交时以宿主当前流程配置为准。
        </div>
      ) : null}
      <FormGrid columns={1}>
        {flowEnabled ? (
          <Field label="审批流程" hint="按「系统设置 · 审批流程」配置的节点顺序逐级审批，最后一个节点通过后申请才通过">
            <div className="erp-warning-box" style={{ margin: 0 }}>
              <Icon name="check-circle" size={14} />
              <span>
                {(flow.nodes || []).map((node, index) => '第 ' + (index + 1) + ' 节点 ' + nodeLabelOf(node)).join(' → ')}
              </span>
            </div>
          </Field>
        ) : (
          <Field label="审批角色" required hint="该单据类型未启用审批流程，按旧逻辑手选审批角色">
            <Select value={approverRole} onChange={(event) => setApproverRole(event.target.value)} options={APPROVER_ROLE_OPTIONS} />
          </Field>
        )}
        {flowEnabled && flow.ai_precheck ? (
          <div className="erp-small erp-muted" style={{ marginTop: -4 }}>
            该流程已开启智能预审：本地规则检查金额阈值、客户信用、重复待审批与金额一致性，规则阻断需系统管理员确认；
            宿主模型可用时补充预审摘要、建议与关注项（模型只提示关注，不能阻断），模型不可用或超过 8 秒自动回退规则。
          </div>
        ) : null}
        <Field label="备注">
          <Textarea value={remark} onChange={(event) => setRemark(event.target.value)} rows={3} placeholder="审批背景或需说明的事项，如金额与账期已核对" />
        </Field>
      </FormGrid>
    </Modal>
  )
}
