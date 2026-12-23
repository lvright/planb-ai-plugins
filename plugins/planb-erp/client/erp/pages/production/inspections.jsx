/**
 * 质量检验：来料、过程、成品、出货、首件与巡检检验单的登记、编辑与检验完成录入。
 *
 * 列表按类型、状态与检验结论筛选；登记与编辑时可引用一条启用中的检验标准，
 * 下拉按检验类型与物料过滤，选中后展示方案检查项供现场执行参考。完成检验
 * 时录入合格 / 不合格数量与结论，服务端校验两者之和等于检验数量。已结账
 * 期间禁止新建、编辑与提交检验结果。
 *
 * 检验来源：来料检验从采购订单按订单行下推，生产检验从生产订单下推过程 /
 * 成品 / 首件 / 巡检检验。两个生成弹窗都支持勾选多行或多张工单批量生成，
 * 行尾也可单张生成；待检数量默认取订单行数量或工单数量，可逐行改为指定数量。
 * 销售订单来源已停用，页面不再提供入口，历史检验单仍按原来源读取展示。
 * 列表来源列显示采购订单 / 生产订单号，详情可打印检验单（单号、来源、物料、
 * 数量、检验项、不良项、结论、检验员、日期与签章）。
 *
 * 完成检验时可按检验标准的不良项清单登记实际不良项（名称 / 数量 / 严重度 / 备注），
 * 不合格数量大于零时至少录入一条；不良项随结论保存为快照，详情与打印按快照展示。
 */
import React, { useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import { useActionGate } from '../../action-visibility.js'
import {
  Badge, Button, Checkbox, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton,
  Input, Kpi, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, periodLabel, qty, statusLabel } from '../../format.js'
import {
  ClosedPeriodNotice, defaultDateOf, downloadCsv, labelOptions, PrintSheet, useLookups, usePeriodGuard,
} from '../supply/kit.jsx'
import { InspectionReportModal, InspectionReportPrintSheet } from './inspection-report.jsx'

const TYPE_OPTIONS = [
  { value: 'incoming', label: '来料检验 IQC' },
  { value: 'process', label: '过程检验 IPQC' },
  { value: 'final', label: '成品检验 FQC' },
  { value: 'outgoing', label: '出货检验 OQC' },
  { value: 'first_article', label: '首件检验 FAI' },
  { value: 'patrol', label: '巡检 PTI' },
]

const TYPE_LABELS = {
  incoming: '来料检验',
  process: '过程检验',
  final: '成品检验',
  outgoing: '出货检验',
  first_article: '首件检验',
  patrol: '巡检',
}

const STATUS_OPTIONS = [
  { value: 'draft', label: '草稿' },
  { value: 'completed', label: '已完成' },
]

const RESULT_OPTIONS = [
  { value: 'pending', label: '待检' },
  { value: 'pass', label: '合格' },
  { value: 'fail', label: '不合格' },
  { value: 'conditional', label: '让步接收' },
]

const RESULT_TONES = { pending: 'neutral', pass: 'success', fail: 'danger', conditional: 'amber' }

// 检验方案检查项：登记/编辑与详情共用同一套只读列
const STANDARD_ITEM_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'name', title: '检查项', width: 150, render: (row) => <span className="erp-strong">{row.name}</span> },
  { key: 'standard', title: '标准要求', width: 260, render: (row) => row.standard || '—' },
  { key: 'method', title: '检验方法', width: 118, render: (row) => row.method || <span className="erp-dim">—</span> },
  { key: 'lower', title: '下限', width: 74, align: 'right', render: (row) => (row.lower === undefined || row.lower === null ? <span className="erp-dim">—</span> : qty(row.lower)) },
  { key: 'upper', title: '上限', width: 74, align: 'right', render: (row) => (row.upper === undefined || row.upper === null ? <span className="erp-dim">—</span> : qty(row.upper)) },
]

// 检验项单项判定：与服务端规则一致，有上下限且实测为数字时按闭区间判定，
// 无上下限、无实测或文本实测一律不适用
const ITEM_RESULT_LABELS = { pass: '合格', fail: '不合格', na: '不适用' }

const ITEM_RESULT_TONES = { pass: 'success', fail: 'danger', na: 'neutral' }

function limitNumber(value) {
  if (value === undefined || value === null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function measuredNumber(value) {
  const source = String(value === undefined || value === null ? '' : value).trim()
  if (!source) return null
  const number = Number(source)
  return Number.isFinite(number) ? number : null
}

function judgeItemResult(row) {
  const lower = limitNumber(row && row.lower_limit)
  const upper = limitNumber(row && row.upper_limit)
  const value = measuredNumber(row && row.measured_value)
  if (value === null || (lower === null && upper === null)) return 'na'
  const withinLower = lower === null || value >= lower
  const withinUpper = upper === null || value <= upper
  return withinLower && withinUpper ? 'pass' : 'fail'
}

function itemResultBadge(result) {
  const key = result || 'na'
  return <Badge tone={ITEM_RESULT_TONES[key] || 'neutral'}>{ITEM_RESULT_LABELS[key] || key}</Badge>
}

// 方案检查项初始化：把方案 items 转成可录入的实测值行，item_index 与方案下标一致
function resultRowsOfStandard(standard) {
  const items = standard && Array.isArray(standard.items) ? standard.items : []
  return items.map((item, index) => ({
    item_index: index,
    item_name: (item && item.name) || '',
    standard: (item && item.standard) || '',
    method: (item && item.method) || '',
    lower_limit: item && item.lower !== undefined && item.lower !== null ? item.lower : null,
    upper_limit: item && item.upper !== undefined && item.upper !== null ? item.upper : null,
    measured_value: '',
    remark: '',
  }))
}

// 结果快照列：完成检验后回显实测值、单项判定与备注，方案内容不再回写
const RESULT_SNAPSHOT_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'item_name', title: '检查项', width: 150, render: (row) => <span className="erp-strong">{row.item_name || '—'}</span> },
  { key: 'standard', title: '标准要求', width: 240, render: (row) => row.standard || '—' },
  {
    key: 'limits', title: '公差', width: 132,
    render: (row) => {
      const parts = []
      if (row.lower_limit !== null && row.lower_limit !== undefined) parts.push('≥ ' + qty(row.lower_limit))
      if (row.upper_limit !== null && row.upper_limit !== undefined) parts.push('≤ ' + qty(row.upper_limit))
      return parts.length ? <span className="erp-small">{parts.join(' / ')}</span> : <span className="erp-dim">—</span>
    },
  },
  { key: 'measured_value', title: '实测值', width: 100, render: (row) => (row.measured_value ? <span className="erp-num">{row.measured_value}</span> : <span className="erp-dim">—</span>) },
  { key: 'result', title: '单项判定', width: 84, render: (row) => itemResultBadge(row.result) },
  { key: 'remark', title: '备注', width: 160, render: (row) => row.remark || <span className="erp-dim">—</span> },
]

const SOURCE_LABELS = {
  purchase_order: '采购订单',
  purchase_inbound: '采购入库',
  work_order: '生产订单',
  sales_order: '销售订单',
  sales_outbound: '销售出库',
  manual: '手工登记',
}

// 来源单据的检验状态：报检后待检，完成检验后按结论回写
const INSPECTION_STATUS_LABELS = {
  none: '未报检',
  pending: '待检',
  passed: '已合格',
  failed: '不合格',
  conditional: '让步接收',
}

// 不良处置进度：检验完成后按已提交处置数量回写
const DISPOSITION_STATUS_LABELS = { none: '未处置', partial: '部分处置', done: '已处置' }

const DISPOSITION_STATUS_TONES = { none: 'neutral', partial: 'amber', done: 'success' }

const DISPOSITION_PREFILL_KEY = 'planb-erp-quality-disposition-prefill'

function dispositionStatusBadge(row) {
  const status = (row && row.disposition_status) || 'none'
  return (
    <Badge tone={DISPOSITION_STATUS_TONES[status] || 'neutral'}>
      {(row && row.disposition_status_label) || DISPOSITION_STATUS_LABELS[status] || status}
    </Badge>
  )
}

/** 发起处置：把检验单 id 写入本地存储后跳转不良处置页，由目标页预填表单。 */
function startDisposition(row, navigate, toast) {
  try {
    window.localStorage.setItem(DISPOSITION_PREFILL_KEY, JSON.stringify({ inspection_id: row.id }))
  } catch {
    // 本地存储不可用时只跳转，目标页仍可手动选择检验单
  }
  navigate('quality-dispositions')
  toast('已跳转不良处置页，检验单 ' + row.number + ' 将自动预填', 'success')
}

function sourceLineOf(row, source) {
  if (!row || !row.source_type) return '手工登记'
  const label = SOURCE_LABELS[row.source_type] || row.source_type
  const number = (source && source.source_number) || row.source_number || ''
  // 采购订单与历史销售订单没有检验状态列，完成检验只把结论记录在检验单上
  if (row.source_type === 'purchase_order') {
    return label + (number ? ' ' + number : '') + '（采购订单不维护检验状态，检验结论只记录在检验单）'
  }
  if (row.source_type === 'sales_order') {
    return label + (number ? ' ' + number : '') + '（历史来源：销售订单生成入口已停用，仅保留检验单记录读取）'
  }
  const status = (source && source.inspection_status) || row.source_inspection_status || 'none'
  return label + (number ? ' ' + number : '') + '（来源检验状态：' + (INSPECTION_STATUS_LABELS[status] || status) + '）'
}

function resultBadge(row) {
  const key = row.result || 'pending'
  return <Badge tone={RESULT_TONES[key] || 'neutral'}>{row.result_label || RESULT_LABELS[key] || key}</Badge>
}

const RESULT_LABELS = { pending: '待检', pass: '合格', fail: '不合格', conditional: '让步接收' }

// 采购订单只能下推来料检验；生产订单支持过程 / 成品 / 首件 / 巡检检验
const PURCHASE_ORDER_TYPE_OPTIONS = [{ value: 'incoming', label: '来料检验 IQC' }]

const WORK_ORDER_TYPE_OPTIONS = [
  { value: 'process', label: '过程检验 IPQC' },
  { value: 'final', label: '成品检验 FQC' },
  { value: 'first_article', label: '首件检验 FAI' },
  { value: 'patrol', label: '巡检 PTI' },
]

// 不良项严重度：与宿主 quality.js 的 minor / major / critical 口径一致
const DEFECT_SEVERITY_OPTIONS = [
  { value: 'minor', label: '轻微' },
  { value: 'major', label: '严重' },
  { value: 'critical', label: '致命' },
]

const DEFECT_SEVERITY_LABELS = { minor: '轻微', major: '严重', critical: '致命' }

const DEFECT_SEVERITY_TONES = { minor: 'neutral', major: 'amber', critical: 'danger' }

// 不良项录入行：key 只用于表格渲染，提交时按名称 / 数量 / 严重度 / 备注组装
let defectRowSeed = 0

function newDefectRow(patch) {
  defectRowSeed += 1
  return { key: 'defect-row-' + defectRowSeed, code: '', name: '', severity: 'minor', qty: '', remark: '', ...patch }
}

function severityLabelOf(value) {
  return DEFECT_SEVERITY_LABELS[value] || value || '—'
}

function severityBadge(value) {
  const key = value || 'minor'
  return <Badge tone={DEFECT_SEVERITY_TONES[key] || 'neutral'}>{severityLabelOf(key)}</Badge>
}

// 已完成检验单的不良项快照列：编码 / 名称 / 严重度 / 数量 / 备注
const DEFECT_SNAPSHOT_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'code', title: '不良编码', width: 100, render: (row) => (row.code ? <span className="erp-num">{row.code}</span> : <span className="erp-dim">—</span>) },
  { key: 'name', title: '不良项', width: 180, render: (row) => <span className="erp-strong">{row.name}</span> },
  { key: 'severity', title: '严重度', width: 84, render: (row) => severityBadge(row.severity) },
  { key: 'qty', title: '数量', width: 82, align: 'right', render: (row) => <span className="erp-num">{qty(row.qty)}</span> },
  { key: 'remark', title: '备注', width: 180, render: (row) => row.remark || <span className="erp-dim">—</span> },
]

// 检验标准不良项参考列：标准维护的常见不良清单，完成检验时从中选择
const STANDARD_DEFECT_COLUMNS = [
  { key: 'code', title: '不良编码', width: 110, render: (row) => (row.code ? <span className="erp-num">{row.code}</span> : <span className="erp-dim">—</span>) },
  { key: 'name', title: '不良项', width: 180, render: (row) => <span className="erp-strong">{row.name}</span> },
  { key: 'severity', title: '严重度', width: 84, render: (row) => severityBadge(row.severity) },
  { key: 'description', title: '说明', render: (row) => row.description || <span className="erp-dim">—</span> },
]

/**
 * 完成检验区的抽样提示：显示当前检验标准的抽样数与 AQL 对应的接收数 Ac / 拒收数 Re，
 * 不合格数量大于 Ac 时提示按抽样方案将拒收；仅提示，不自动修改结论、不阻断提交，
 * 结论规则仍由服务端按现有合格 / 不合格数量校验。
 */
export function SamplingHint(props) {
  const { plan, defectives } = props || {}
  if (!plan || !plan.standard) return null
  const raw = defectives === undefined || defectives === null ? '' : String(defectives)
  const count = Number(raw)
  const hasCount = raw !== '' && Number.isFinite(count)
  const over = hasCount && count > Number(plan.accept_number)
  return (
    <div className={'erp-warning-box ' + (over ? 'is-danger' : 'is-info')} style={{ marginBottom: 10 }}>
      <Icon name={over ? 'alert-triangle' : 'info'} size={14} />
      <span>
        抽样建议：检验标准抽样数 {qty(plan.sample_size, 0)}、AQL {plan.aql}（%），
        接收数 Ac = {qty(plan.accept_number, 0)}、拒收数 Re = {qty(plan.reject_number, 0)}。
        {hasCount
          ? (over
            ? ' 当前不合格数量 ' + qty(count, 0) + ' 大于接收数 Ac，按抽样方案将拒收（仅提示，不改变检验结论规则，不阻断提交）。'
            : ' 当前不合格数量 ' + qty(count, 0) + ' 未超过接收数 Ac，按抽样方案可接收。')
          : ''}
      </span>
    </div>
  )
}

/** 公差文本：下限 / 上限至少一个时拼成可读区间，没有时返回空串。 */
function limitTextOf(lower, upper) {
  const parts = []
  if (lower !== undefined && lower !== null && lower !== '') parts.push('≥ ' + qty(lower))
  if (upper !== undefined && upper !== null && upper !== '') parts.push('≤ ' + qty(upper))
  return parts.join(' / ')
}

/**
 * 检验单打印纸面：单号、订单、物料、数量、检验项、不良项、结论、检验员、日期与签章。
 *
 * 复用供应链 kit 的 PrintSheet（挂载后自动 window.print，不使用内嵌框架）；已完成
 * 检验单按结果快照打印，草稿按引用方案的检查项与标准不良项参考打印。
 */
export function InspectionPrintSheet(props) {
  const { detail, company, onClose } = props || {}
  const row = (detail && detail.row) ? detail.row : {}
  const standard = detail && detail.standard ? detail.standard : null
  const results = detail && Array.isArray(detail.results) ? detail.results : []
  const defectItems = Array.isArray(row.defect_items) ? row.defect_items : []
  const standardDefects = standard && Array.isArray(standard.defect_items) ? standard.defect_items : []
  const standardItems = standard && Array.isArray(standard.items) ? standard.items : []
  const sourceText = row.source_type
    ? (SOURCE_LABELS[row.source_type] || row.source_type) + (row.source_number ? ' ' + row.source_number : '')
    : '手工登记'
  const typeText = row.type_label || TYPE_LABELS[row.type] || '—'
  const materialText = row.material_code ? row.material_code + ' ' + (row.material_name || '') : '未关联物料'
  const resultText = row.result_label || RESULT_LABELS[row.result] || '待检'
  const itemRows = results.length
    ? results.map((item, index) => ({
      key: 'result-' + (item.id || index),
      name: item.item_name || '—',
      standard: item.standard || '',
      method: item.method || '',
      limit: limitTextOf(item.lower_limit, item.upper_limit),
      measured: item.measured_value || '',
      judge: item.result_label || ITEM_RESULT_LABELS[item.result] || item.result || '—',
      remark: item.remark || '',
    }))
    : standardItems.map((item, index) => ({
      key: 'standard-' + index,
      name: (item && item.name) || '—',
      standard: (item && item.standard) || '',
      method: (item && item.method) || '',
      limit: limitTextOf(item && item.lower, item && item.upper),
      measured: '',
      judge: '待检',
      remark: '',
    }))
  return (
    <PrintSheet
      title="质量检验单"
      company={company}
      meta={[
        '检验单号：' + (row.number || ''),
        '订单：' + sourceText,
        '检验日期：' + (row.date ? date(row.date) : '—'),
        '检验类型：' + typeText,
      ]}
      onClose={onClose}
    >
      <div className="erp-report-meta" style={{ marginBottom: 10 }}>
        <span>物料：{materialText}</span>
        <span>规格：{row.spec || '—'}</span>
        <span>单位：{row.unit || '—'}</span>
        <span>检验数量：{qty(row.qty)}</span>
        <span>合格 / 不合格：{qty(row.qualified_qty)} / {qty(row.unqualified_qty)}</span>
        <span>检验员：{row.inspector || '—'}</span>
      </div>

      <div className="erp-small erp-strong" style={{ margin: '12px 0 6px' }}>一、检验项</div>
      {itemRows.length ? (
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>行</th>
              <th>检验项目</th>
              <th>标准要求</th>
              <th style={{ width: 92 }}>检验方法</th>
              <th style={{ width: 104 }}>公差</th>
              <th style={{ width: 78 }}>实测值</th>
              <th style={{ width: 72 }}>判定</th>
              <th style={{ width: 120 }}>备注</th>
            </tr>
          </thead>
          <tbody>
            {itemRows.map((item, index) => (
              <tr key={item.key}>
                <td style={{ textAlign: 'center' }}>{index + 1}</td>
                <td>{item.name}</td>
                <td>{item.standard || '—'}</td>
                <td>{item.method || '—'}</td>
                <td>{item.limit || '—'}</td>
                <td className="is-num">{item.measured || '—'}</td>
                <td>{item.judge}</td>
                <td>{item.remark || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="erp-warning-box is-info"><Icon name="info" size={14} /><span>本单未引用检验标准，未录入检验项。</span></div>
      )}

      <div className="erp-small erp-strong" style={{ margin: '14px 0 6px' }}>二、不良项</div>
      {defectItems.length ? (
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>行</th>
              <th style={{ width: 108 }}>不良编码</th>
              <th>不良项</th>
              <th style={{ width: 84 }}>严重度</th>
              <th style={{ width: 82 }}>数量</th>
              <th style={{ width: 160 }}>备注</th>
            </tr>
          </thead>
          <tbody>
            {defectItems.map((item, index) => (
              <tr key={'defect-' + index}>
                <td style={{ textAlign: 'center' }}>{index + 1}</td>
                <td>{item.code || '—'}</td>
                <td>{item.name}</td>
                <td>{item.severity_label || severityLabelOf(item.severity)}</td>
                <td className="is-num">{qty(item.qty)}</td>
                <td>{item.remark || '—'}</td>
              </tr>
            ))}
            <tr className="is-total">
              <td colSpan={4}>不良数量合计</td>
              <td className="is-num">{qty(defectItems.reduce((sum, item) => sum + Number(item.qty || 0), 0))}</td>
              <td />
            </tr>
          </tbody>
        </table>
      ) : standardDefects.length ? (
        <>
          <div className="erp-small erp-muted" style={{ marginBottom: 6 }}>本单未录入不良项明细，以下为检验标准维护的常见不良参考。</div>
          <table className="erp-report-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>行</th>
                <th style={{ width: 108 }}>不良编码</th>
                <th>不良项</th>
                <th style={{ width: 84 }}>严重度</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {standardDefects.map((item, index) => (
                <tr key={'standard-defect-' + index}>
                  <td style={{ textAlign: 'center' }}>{index + 1}</td>
                  <td>{item.code || '—'}</td>
                  <td>{item.name}</td>
                  <td>{severityLabelOf(item.severity)}</td>
                  <td>{item.description || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <div className="erp-warning-box is-info"><Icon name="info" size={14} /><span>本单未录入不良项。</span></div>
      )}

      <div className="erp-small erp-strong" style={{ margin: '14px 0 6px' }}>三、检验结论</div>
      <table className="erp-report-table">
        <tbody>
          <tr>
            <th style={{ width: 96 }}>检验结论</th>
            <td style={{ width: 130 }}>{resultText}</td>
            <th style={{ width: 96 }}>检验日期</th>
            <td>{row.date ? date(row.date) : '—'}</td>
          </tr>
          <tr>
            <th>检验数量</th>
            <td className="is-num">{qty(row.qty)}</td>
            <th>合格数量</th>
            <td className="is-num">{qty(row.qualified_qty)}</td>
          </tr>
          <tr>
            <th>不合格数量</th>
            <td className="is-num">{qty(row.unqualified_qty)}</td>
            <th>检验员</th>
            <td>{row.inspector || '—'}</td>
          </tr>
          <tr>
            <th>备注</th>
            <td colSpan={3}>{row.remark || '—'}</td>
          </tr>
        </tbody>
      </table>

      <div className="erp-report-sign">
        <span>检验员：{row.inspector || '—'}</span>
        <span>审核：</span>
        <span>批准：</span>
        <span>检验日期：{row.date ? date(row.date) : '—'}</span>
      </div>
      <div className="erp-small erp-muted" style={{ marginTop: 6 }}>签章：检验专用章 / 质量部门（盖章有效）</div>
    </PrintSheet>
  )
}

export default function InspectionsPage() {
  const { currentPeriod, toast, confirm, navigate } = useErp()
  const guard = usePeriodGuard()
  // 写操作统一按状态 + 权限 + 期间 + 剩余量判断：不满足条件的按钮直接不渲染
  const { allow } = useActionGate({
    closedOf: (row) => guard.isClosed(row && row.period) || guard.currentClosed,
  })
  const canCreate = allow({}, null)
  const lookups = useLookups({ materials: true, employees: true })
  // 检验标准供登记/编辑时选择；列表只返回启用的方案，检查项按需读取详情
  const standardsQuery = useQuery('/quality/standards', { status: 'active', pageSize: 500 })
  const standards = (standardsQuery.data && Array.isArray(standardsQuery.data.rows)) ? standardsQuery.data.rows : []
  const [standardItems, setStandardItems] = useState([])
  const loadStandardItems = (standardId) => {
    if (!standardId) { setStandardItems([]); return }
    api.get('/quality/standards/' + standardId)
      .then((data) => setStandardItems(data && data.row && Array.isArray(data.row.items) ? data.row.items : []))
      .catch(() => setStandardItems([]))
  }

  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [result, setResult] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/quality/inspections', { q: search, type, status, result, from, to, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const summary = (listQuery.data && listQuery.data.summary) ? listQuery.data.summary : {}

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('inspections', setDetailId)
  const detailQuery = useQuery('/quality/inspections/' + detailId, {}, { enabled: detailId > 0 })
  // 当前检验单引用方案的抽样建议：只读接口按标准抽样数与 AQL 计算 Ac / Re，供完成区提示使用
  const detailForSampling = (detailQuery.data && detailQuery.data.row) ? detailQuery.data.row : null
  const samplingStandardId = detailForSampling && detailForSampling.standard_id ? String(detailForSampling.standard_id) : ''
  const samplingQuery = useQuery('/quality/sampling-plan', { standardId: samplingStandardId },
    { enabled: detailId > 0 && Boolean(samplingStandardId) })
  const samplingPlan = (samplingQuery.data && samplingQuery.data.standard &&
    samplingQuery.data.accept_number !== undefined && samplingQuery.data.accept_number !== null)
    ? samplingQuery.data
    : null
  const [completeForm, setCompleteForm] = useState(null)
  const [completeRows, setCompleteRows] = useState([])
  const [completeRowsLoading, setCompleteRowsLoading] = useState(false)
  const [completeError, setCompleteError] = useState('')
  const [completeBusy, setCompleteBusy] = useState(false)
  // 完成检验区的不良项录入：名称取标准不良项，数量 / 严重度 / 备注由检验员填写
  const [completeDefects, setCompleteDefects] = useState([])
  const [completeDefectOptions, setCompleteDefectOptions] = useState([])

  // 采购订单生成来料检验弹窗：订单、订单行、逐行待检数量与来源已有检验单
  const [pgOpen, setPgOpen] = useState(false)
  const [pgOrderId, setPgOrderId] = useState('')
  const [pgType, setPgType] = useState('incoming')
  const [pgDate, setPgDate] = useState('')
  const [pgInspector, setPgInspector] = useState('')
  const [pgSelected, setPgSelected] = useState([])
  const [pgQty, setPgQty] = useState({})
  const [pgError, setPgError] = useState('')
  const [pgBusy, setPgBusy] = useState(false)
  // 生产订单生成生产检验弹窗：多张工单勾选、逐张待检数量与已有未完成检验单
  const [wgOpen, setWgOpen] = useState(false)
  const [wgType, setWgType] = useState('process')
  const [wgDate, setWgDate] = useState('')
  const [wgInspector, setWgInspector] = useState('')
  const [wgSelected, setWgSelected] = useState([])
  const [wgQty, setWgQty] = useState({})
  const [wgError, setWgError] = useState('')
  const [wgBusy, setWgBusy] = useState(false)
  // 打印纸面数据：详情抽屉点「打印检验单」时用当前详情渲染 PrintSheet
  const [printData, setPrintData] = useState(null)
  // 质量检验报告：检验完成时宿主自动生成，弹窗预览后可打印或另存 PDF
  const [reportData, setReportData] = useState(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportLoading, setReportLoading] = useState(false)
  const [printReport, setPrintReport] = useState(null)
  const [eightDBusy, setEightDBusy] = useState(false)

  // 采购订单生成检验：弹窗打开后才加载订单，选中订单后加载订单行与来源检验单
  const purchaseOrdersQuery = useQuery('/purchase/orders', { pageSize: 200 }, { enabled: pgOpen })
  const purchaseOrders = (purchaseOrdersQuery.data && Array.isArray(purchaseOrdersQuery.data.rows)) ? purchaseOrdersQuery.data.rows : []
  const pgDetailQuery = useQuery('/purchase/orders/' + pgOrderId, {}, { enabled: pgOpen && Number(pgOrderId) > 0 })
  const pgOrder = (pgDetailQuery.data && pgDetailQuery.data.row) ? pgDetailQuery.data.row : null
  const pgLines = (pgDetailQuery.data && Array.isArray(pgDetailQuery.data.lines)) ? pgDetailQuery.data.lines : []
  const pgExistingQuery = useQuery('/quality/inspections', { sourceType: 'purchase_order', sourceId: pgOrderId, pageSize: 100 },
    { enabled: pgOpen && Number(pgOrderId) > 0 })
  const pgExistingRows = (pgExistingQuery.data && Array.isArray(pgExistingQuery.data.rows)) ? pgExistingQuery.data.rows : []
  const pgUnfinished = pgExistingRows.filter((row) => row.status !== 'completed')

  // 生产订单生成检验：弹窗打开后加载工单列表，并读取工单来源检验单用于重复提示
  const workOrdersQuery = useQuery('/production/work-orders', { pageSize: 200 }, { enabled: wgOpen })
  const workOrders = (workOrdersQuery.data && Array.isArray(workOrdersQuery.data.rows)) ? workOrdersQuery.data.rows : []
  const wgExistingQuery = useQuery('/quality/inspections', { sourceType: 'work_order', pageSize: 300 },
    { enabled: wgOpen })
  const wgExistingRows = (wgExistingQuery.data && Array.isArray(wgExistingQuery.data.rows)) ? wgExistingQuery.data.rows : []
  // 同一生产订单同一类型已有未完成检验单时不能重复生成：按「工单 id + 类型」建索引
  const wgUnfinishedMap = useMemo(() => {
    const map = new Map()
    for (const row of wgExistingRows) {
      if (row.status === 'completed') continue
      const key = Number(row.source_id) + ':' + row.type
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(row.number)
    }
    return map
  }, [wgExistingRows])
  const wgUnfinishedOf = (workOrder, type) => (workOrder
    ? (wgUnfinishedMap.get(Number(workOrder.id) + ':' + type) || [])
    : [])

  const materialOptions = useMemo(() => labelOptions(lookups.materials, (row) => (row.code ? row.code + ' ' : '') + row.name), [lookups.materials])
  const employeeOptions = useMemo(() => lookups.employees.map((row) => ({ value: row.name, label: row.name + (row.position ? ' · ' + row.position : '') })), [lookups.employees])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const openCreate = () => {
    setStandardItems([])
    setCompleteDefects([])
    setCompleteDefectOptions([])
    setForm({
      id: 0, type: 'incoming', date: defaultDateOf(currentPeriod), material_id: '', qty: '1', standard_id: '',
      inspector: lookups.employees.length ? lookups.employees[0].name : '', remark: '',
    })
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    if (!row) return
    loadStandardItems(row.standard_id)
    setDetailId(0)
    setCompleteForm(null)
    setCompleteRows([])
    setCompleteDefects([])
    setCompleteDefectOptions([])
    setForm({
      id: row.id,
      type: row.type || 'incoming',
      date: row.date || defaultDateOf(currentPeriod),
      material_id: row.material_id ? String(row.material_id) : '',
      qty: String(row.qty === undefined ? 1 : row.qty),
      standard_id: row.standard_id ? String(row.standard_id) : '',
      inspector: row.inspector || '',
      remark: row.remark || '',
    })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setStandardItems([])
    setCompleteDefects([])
    setCompleteDefectOptions([])
    setFormError('')
  }

  const formClosed = Boolean(form && form.date) && guard.isClosed(form.date.slice(0, 7))
  // 表单保存与新建 / 编辑同口径：无写权限或期间已结账时不显示保存按钮
  const canSaveForm = Boolean(form && allow({}, { period: String(form.date || '').slice(0, 7) }))

  // 方案下拉按当前检验类型与物料过滤：通用方案始终可选，绑定物料的方案只对同物料可见
  const standardOptions = useMemo(() => {
    if (!form) return []
    return standards
      .filter((row) => row.type === form.type)
      .filter((row) => !row.material_id || (form.material_id && String(row.material_id) === String(form.material_id)))
      .map((row) => ({
        value: String(row.id),
        label: row.code + ' ' + row.name + (row.material_code ? ' · ' + row.material_code : ' · 通用'),
      }))
  }, [standards, form])

  // 改变类型或物料后，已选方案可能不再匹配，这里清空选择并重新展示检查项
  const changeFormField = (patch) => {
    if (!form) return
    const next = { ...form, ...patch }
    const picked = standards.find((row) => String(row.id) === String(next.standard_id))
    if (picked) {
      const typeOk = picked.type === next.type
      const materialOk = !picked.material_id || (next.material_id && String(picked.material_id) === String(next.material_id))
      if (!typeOk || !materialOk) {
        next.standard_id = ''
        setStandardItems([])
      }
    }
    setForm(next)
  }

  const changeStandard = (value) => {
    setForm({ ...form, standard_id: value })
    loadStandardItems(value)
  }

  // 采购订单生成来料检验：打开弹窗时重置订单、行勾选与数量，日期默认当前期间
  const openPurchaseGenerator = () => {
    setPgOpen(true)
    setPgOrderId('')
    setPgType('incoming')
    setPgDate(defaultDateOf(currentPeriod))
    setPgInspector(lookups.employees.length ? lookups.employees[0].name : '')
    setPgSelected([])
    setPgQty({})
    setPgError('')
  }

  const closePurchaseGenerator = () => {
    if (pgBusy) return
    setPgOpen(false)
    setPgError('')
  }

  const changePgOrder = (value) => {
    setPgOrderId(value)
    setPgSelected([])
    setPgQty({})
    setPgError('')
  }

  const togglePgLine = (lineId, checked) => {
    setPgSelected((previous) => (checked
      ? Array.from(new Set([...previous, lineId]))
      : previous.filter((id) => id !== lineId)))
  }

  // 由采购订单生成来料检验：mode=batch 按勾选行各生成一张，single 只生成当前行；
  // 待检数量留空时取订单行数量，服务端再校验期间、行归属与重复未完成来源
  const generateFromPurchaseOrder = async (mode, lineIds) => {
    if (!pgOrder) { setPgError('请先选择采购订单。'); return }
    const ids = (Array.isArray(lineIds) ? lineIds : []).map((id) => Number(id)).filter((id) => id > 0)
    if (!ids.length) { setPgError('请至少选择一行采购订单明细。'); return }
    if (!pgDate) { setPgError('请选择检验日期。'); return }
    if (guard.isClosed(pgDate.slice(0, 7))) {
      setPgError(pgDate.slice(0, 7) + ' 期间已结账，不能生成检验单。')
      return
    }
    const lines = []
    for (const lineId of ids) {
      const line = pgLines.find((row) => Number(row.id) === lineId)
      if (!line) { setPgError('采购订单明细行不存在，请重新加载订单后再试。'); return }
      const rawQty = pgQty[lineId]
      const pendingQty = rawQty === undefined || rawQty === '' ? Number(line.qty) : Number(rawQty)
      if (!(pendingQty > 0)) { setPgError('第 ' + (lines.length + 1) + ' 行待检数量必须大于零。'); return }
      lines.push({ line_id: lineId, qty: pendingQty })
    }
    setPgBusy(true)
    setPgError('')
    try {
      const result = await api.post('/quality/inspections/from-purchase-order', {
        orderId: Number(pgOrderId),
        mode,
        type: pgType || 'incoming',
        date: pgDate,
        inspector: pgInspector || undefined,
        lines,
      })
      toast('已从采购订单 ' + (result.order ? result.order.number : '') + ' 生成 ' + result.count + ' 张' +
        (result.type_label || '来料检验') + '单：' + (Array.isArray(result.numbers) ? result.numbers.join('、') : '') +
        '，合计待检数量 ' + qty(result.total_qty) +
        (result.unmatched_standard_count ? '，' + result.unmatched_standard_count + ' 张未匹配检验标准' : ''), 'success')
      setPgOpen(false)
      setPgSelected([])
      setPgQty({})
      listQuery.reload()
      detailQuery.reload()
    } catch (error) {
      setPgError(error.message || '从采购订单生成检验失败')
    } finally {
      setPgBusy(false)
    }
  }

  // 生产订单生成生产检验：打开弹窗时重置类型、工单勾选与数量，日期默认当前期间
  const openWorkGenerator = () => {
    setWgOpen(true)
    setWgType('process')
    setWgDate(defaultDateOf(currentPeriod))
    setWgInspector(lookups.employees.length ? lookups.employees[0].name : '')
    setWgSelected([])
    setWgQty({})
    setWgError('')
  }

  const closeWorkGenerator = () => {
    if (wgBusy) return
    setWgOpen(false)
    setWgError('')
  }

  const toggleWgOrder = (workOrderId, checked) => {
    setWgSelected((previous) => (checked
      ? Array.from(new Set([...previous, workOrderId]))
      : previous.filter((id) => id !== workOrderId)))
  }

  // 由生产订单生成生产检验：mode=batch 按勾选工单各生成一张，single 只生成当前工单；
  // 待检数量留空时取工单计划数量，服务端再校验期间、类型与重复未完成来源
  const generateFromWorkOrder = async (mode, workOrderIds) => {
    const ids = (Array.isArray(workOrderIds) ? workOrderIds : []).map((id) => Number(id)).filter((id) => id > 0)
    if (!ids.length) { setWgError('请至少选择一张生产订单。'); return }
    if (!wgDate) { setWgError('请选择检验日期。'); return }
    if (guard.isClosed(wgDate.slice(0, 7))) {
      setWgError(wgDate.slice(0, 7) + ' 期间已结账，不能生成检验单。')
      return
    }
    const items = []
    for (const workOrderId of ids) {
      const workOrder = workOrders.find((row) => Number(row.id) === workOrderId)
      if (!workOrder) { setWgError('生产订单不存在，请重新加载后再试。'); return }
      const rawQty = wgQty[workOrderId]
      const pendingQty = rawQty === undefined || rawQty === '' ? Number(workOrder.qty) : Number(rawQty)
      if (!(pendingQty > 0)) { setWgError('第 ' + (items.length + 1) + ' 张生产订单待检数量必须大于零。'); return }
      items.push({ work_order_id: workOrderId, qty: pendingQty })
    }
    setWgBusy(true)
    setWgError('')
    try {
      const result = await api.post('/quality/inspections/from-work-order', {
        mode,
        workOrderIds: ids,
        type: wgType,
        date: wgDate,
        inspector: wgInspector || undefined,
        items,
      })
      const orderNumbers = Array.isArray(result.work_orders) ? result.work_orders.map((row) => row.number).join('、') : ''
      toast('已从生产订单 ' + orderNumbers + ' 生成 ' + result.count + ' 张' + (result.type_label || '生产检验') +
        '单：' + (Array.isArray(result.numbers) ? result.numbers.join('、') : '') +
        '，合计待检数量 ' + qty(result.total_qty) +
        (result.unmatched_standard_count ? '，' + result.unmatched_standard_count + ' 张未匹配检验标准' : ''), 'success')
      setWgOpen(false)
      setWgSelected([])
      setWgQty({})
      listQuery.reload()
      detailQuery.reload()
    } catch (error) {
      setWgError(error.message || '从生产订单生成检验失败')
    } finally {
      setWgBusy(false)
    }
  }

  // 不良项录入行：从标准不良项选择时自动带出编码与严重度，数量由检验员填写
  const changeDefectRow = (index, patch) => {
    setCompleteDefects((previous) => previous.map((row, position) => (position === index ? { ...row, ...patch } : row)))
  }

  const addDefectRow = () => {
    const first = completeDefectOptions[0]
    setCompleteDefects((previous) => [...previous, newDefectRow(first
      ? { name: first.name, code: first.code || '', severity: first.severity || 'minor' }
      : {})])
  }

  const removeDefectRow = (index) => {
    setCompleteDefects((previous) => previous.filter((row, position) => position !== index))
  }

  const pickDefectRow = (index, name) => {
    const picked = completeDefectOptions.find((item) => item.name === name)
    changeDefectRow(index, picked
      ? { name: picked.name, code: picked.code || '', severity: picked.severity || 'minor' }
      : { name })
  }

  const save = async () => {
    if (!form.date) { setFormError('请选择检验日期。'); return }
    if (!(Number(form.qty) > 0)) { setFormError('检验数量必须大于零。'); return }
    if (guard.isClosed(form.date.slice(0, 7))) {
      setFormError(form.date.slice(0, 7) + ' 期间已结账，不能' + (form.id ? '修改' : '新建') + '检验单。')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        type: form.type,
        date: form.date,
        material_id: form.material_id ? Number(form.material_id) : 0,
        standard_id: form.standard_id ? Number(form.standard_id) : 0,
        qty: Number(form.qty),
        inspector: form.inspector || undefined,
        remark: form.remark || undefined,
      }
      const resultData = form.id
        ? await api.put('/quality/inspections/' + form.id, payload)
        : await api.post('/quality/inspections', payload)
      const saved = resultData && resultData.row ? resultData.row : null
      toast((form.id ? '检验单已保存' : '检验单已创建') + (saved ? '：' + saved.number + (saved.standard_code ? '，检验方案 ' + saved.standard_code : '') : '') +
        (form.id ? '' : '，请完成检验录入'), 'success')
      setFormOpen(false)
      setForm(null)
      setStandardItems([])
      listQuery.reload()
      if (detailId) detailQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  // 打开录入区时把方案检查项转成可编辑行；详情已加载时直接复用，
  // 从列表行操作进入时再拉一次详情，避免详情尚未返回时漏掉检查项
  const openComplete = (row, standard) => {
    setCompleteForm({
      qualified_qty: String(row.qty), unqualified_qty: '0',
      result: 'pass', inspector: row.inspector || (lookups.employees.length ? lookups.employees[0].name : ''),
    })
    setCompleteError('')
    setCompleteDefects([])
    // 方案检查项与标准不良项同一次加载：详情已带方案时直接复用，避免重复请求
    const applyStandard = (source) => {
      setCompleteRows(resultRowsOfStandard(source))
      setCompleteDefectOptions(source && Array.isArray(source.defect_items) ? source.defect_items : [])
    }
    if (standard !== undefined) {
      applyStandard(standard)
      setCompleteRowsLoading(false)
      return
    }
    setCompleteRows([])
    setCompleteDefectOptions([])
    setCompleteRowsLoading(true)
    api.get('/quality/inspections/' + row.id)
      .then((data) => applyStandard(data && data.standard))
      .catch(() => { setCompleteRows([]); setCompleteDefectOptions([]) })
      .finally(() => setCompleteRowsLoading(false))
  }

  const changeQualified = (value) => {
    const row = detailRow
    const totalQty = row ? Number(row.qty) : 0
    const qualified = Number(value) || 0
    const unqualified = Math.max(0, Math.round((totalQty - qualified) * 100) / 100)
    const hasFail = completeRows.some((item) => judgeItemResult(item) === 'fail')
    setCompleteForm({
      ...completeForm, qualified_qty: value, unqualified_qty: String(unqualified),
      result: unqualified > 0 || hasFail ? 'fail' : 'pass',
    })
  }

  // 车间快速判定：按检验数量一键填全部合格/不合格，再按实际调整
  const fillCompleteQuantity = (pass) => {
    const total = detailRow ? Number(detailRow.qty) || 0 : 0
    const hasFail = completeRows.some((item) => judgeItemResult(item) === 'fail')
    setCompleteForm({
      ...completeForm,
      qualified_qty: pass ? String(total) : '0',
      unqualified_qty: pass ? '0' : String(total),
      result: pass && !hasFail ? 'pass' : 'fail',
    })
  }

  // 实测值/备注变更后即时重算单项判定；出现不合格项时整体结论自动改为不合格
  const changeResultRow = (index, patch) => {
    const next = completeRows.map((row, position) => (position === index ? { ...row, ...patch } : row))
    setCompleteRows(next)
    if (completeForm && completeForm.result === 'pass' && next.some((row) => judgeItemResult(row) === 'fail')) {
      setCompleteForm({ ...completeForm, result: 'fail' })
    }
  }

  const completeHasFail = completeRows.some((row) => judgeItemResult(row) === 'fail')
  const completeResultOptions = RESULT_OPTIONS.filter((item) => item.value !== 'pending' && !(item.value === 'pass' && completeHasFail))

  // 录入检查项表：标准/公差只读，实测值与备注可编辑，单项判定即时显示
  const completeColumns = [
    { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
    { key: 'item_name', title: '检查项', width: 140, render: (row) => <span className="erp-strong">{row.item_name || '—'}</span> },
    {
      key: 'standard', title: '标准 / 公差', width: 250,
      render: (row) => {
        const parts = []
        if (row.lower_limit !== null && row.lower_limit !== undefined) parts.push('≥ ' + qty(row.lower_limit))
        if (row.upper_limit !== null && row.upper_limit !== undefined) parts.push('≤ ' + qty(row.upper_limit))
        return (
          <span>
            {row.standard || '—'}
            {parts.length ? <span className="erp-small erp-muted"> · {parts.join(' / ')}</span> : null}
          </span>
        )
      },
    },
    {
      key: 'measured_value', title: '实测值', width: 120,
      render: (row, index) => (
        <Input size="sm" value={row.measured_value} placeholder="实测值" ariaLabel={row.item_name + ' 实测值'}
          onChange={(event) => changeResultRow(index, { measured_value: event.target.value })} />
      ),
    },
    { key: 'result', title: '单项判定', width: 84, render: (row) => itemResultBadge(judgeItemResult(row)) },
    {
      key: 'remark', title: '备注', width: 150,
      render: (row, index) => (
        <Input size="sm" value={row.remark} placeholder="备注" ariaLabel={row.item_name + ' 备注'}
          onChange={(event) => changeResultRow(index, { remark: event.target.value })} />
      ),
    },
  ]

  // 不良项录入表：名称优先取标准不良项下拉，标准未维护时可手工填写；数量必须大于零
  const completeDefectColumns = [
    { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
    {
      key: 'name', title: '不良项', width: 210,
      render: (row, index) => (completeDefectOptions.length ? (
        <Select size="sm" value={row.name} onChange={(event) => pickDefectRow(index, event.target.value)}
          options={completeDefectOptions.map((item) => ({
            value: item.name,
            label: (item.code ? item.code + ' ' : '') + item.name + ' · ' + severityLabelOf(item.severity),
          }))} placeholder="选择标准不良项" />
      ) : (
        <Input size="sm" value={row.name} onChange={(event) => changeDefectRow(index, { name: event.target.value })}
          placeholder="填写不良项名称" ariaLabel="不良项名称" />
      )),
    },
    {
      key: 'qty', title: '数量', width: 96,
      render: (row, index) => (
        <Input size="sm" type="number" className="is-num" min="0" step="0.01" value={row.qty}
          onChange={(event) => changeDefectRow(index, { qty: event.target.value })} placeholder="0" ariaLabel="不良数量" />
      ),
    },
    {
      key: 'severity', title: '严重度', width: 112,
      render: (row, index) => (
        <Select size="sm" value={row.severity} onChange={(event) => changeDefectRow(index, { severity: event.target.value })}
          options={DEFECT_SEVERITY_OPTIONS} />
      ),
    },
    {
      key: 'remark', title: '备注', width: 168,
      render: (row, index) => (
        <Input size="sm" value={row.remark} onChange={(event) => changeDefectRow(index, { remark: event.target.value })}
          placeholder="不良描述或处置建议" ariaLabel="不良备注" />
      ),
    },
    {
      key: 'actions', title: '', width: 44, align: 'center',
      render: (row, index) => <IconButton icon="trash" label="删除不良项" size={13} danger onClick={() => removeDefectRow(index)} />,
    },
  ]

  const submitComplete = async (row) => {
    const qualified = Number(completeForm.qualified_qty)
    const unqualified = Number(completeForm.unqualified_qty)
    if (qualified < 0 || unqualified < 0) { setCompleteError('合格与不合格数量不能为负数。'); return }
    if (Math.abs(qualified + unqualified - Number(row.qty)) > 0.01) {
      setCompleteError('合格数量与不合格数量之和必须等于检验数量 ' + qty(row.qty) + '。')
      return
    }
    if (!completeForm.result) { setCompleteError('请选择检验结论。'); return }
    if (completeHasFail && completeForm.result === 'pass') {
      setCompleteError('存在不合格检查项，整体结论不能为合格。')
      return
    }
    // 不良项：不合格数量大于零时至少录入一条，数量合计不能超过不合格数量；
    // 与服务端校验保持同一口径，避免提交后才在服务端报错
    const defectRows = completeDefects.filter((item) => String(item.name || '').trim() || String(item.qty || '').trim() || String(item.remark || '').trim())
    if (unqualified > 0 && !defectRows.length) {
      setCompleteError('不合格数量大于零，请至少录入一条不良项（名称与数量），或把不合格数量改为 0。')
      return
    }
    const defectPayload = []
    let defectTotal = 0
    for (let index = 0; index < defectRows.length; index += 1) {
      const item = defectRows[index]
      const name = String(item.name || '').trim()
      const itemQty = Number(item.qty)
      if (!name) { setCompleteError('第 ' + (index + 1) + ' 条不良项缺少名称。'); return }
      if (!(itemQty > 0)) { setCompleteError('第 ' + (index + 1) + ' 条不良项数量必须大于零。'); return }
      defectTotal += itemQty
      defectPayload.push({
        code: item.code || '',
        name,
        qty: itemQty,
        severity: item.severity || 'minor',
        remark: item.remark || '',
      })
    }
    if (defectTotal > unqualified + 0.004) {
      setCompleteError('不良项数量合计 ' + qty(defectTotal) + ' 不能大于不合格数量 ' + qty(unqualified) + '。')
      return
    }
    // 检查项快照随整体结论一起提交；没有方案检查项时不传，保持旧接口兼容
    const resultPayload = completeRows.length
      ? completeRows.map((item) => ({
        item_index: item.item_index,
        item_name: item.item_name,
        standard: item.standard,
        method: item.method,
        lower_limit: item.lower_limit,
        upper_limit: item.upper_limit,
        measured_value: item.measured_value,
        result: judgeItemResult(item),
        remark: item.remark,
      }))
      : undefined
    setCompleteBusy(true)
    setCompleteError('')
    try {
      const response = await api.post('/quality/inspections/' + row.id + '/complete', {
        qualified_qty: qualified,
        unqualified_qty: unqualified,
        result: completeForm.result,
        inspector: completeForm.inspector || undefined,
        results: resultPayload,
        defect_items: defectPayload.length ? defectPayload : undefined,
      })
      const generatedReport = response && response.report ? response.report : null
      toast('检验结果已保存：' + (RESULT_LABELS[completeForm.result] || completeForm.result) +
        (completeRows.length ? '，检查项 ' + completeRows.length + ' 项' : '') +
        (defectPayload.length ? '，不良项 ' + defectPayload.length + ' 条' : '') +
        (generatedReport ? '；检验报告已自动生成 ' + generatedReport.report_number : ''), 'success')
      if (generatedReport) {
        setReportData(generatedReport)
        setReportOpen(true)
      }
      setCompleteForm(null)
      setCompleteRows([])
      setCompleteDefects([])
      setCompleteDefectOptions([])
      detailQuery.reload()
      listQuery.reload()
    } catch (error) {
      setCompleteError(error.message || '提交检验结果失败')
    } finally {
      setCompleteBusy(false)
    }
  }

  // 查看自动生成的检验报告：已完成检验单直接取快照；历史数据第一次查看时由宿主补齐生成
  const openReport = async (row) => {
    if (!row) return
    if (row.status !== 'completed') {
      toast('检验完成时系统会自动生成检验报告，请先录入检验结果。', 'warning')
      return
    }
    setReportLoading(true)
    try {
      const data = await api.get('/quality/inspections/' + row.id + '/report')
      if (data && data.report) {
        setReportData(data.report)
        setReportOpen(true)
      }
    } catch (error) {
      toast(error.message || '读取检验报告失败', 'danger')
    } finally {
      setReportLoading(false)
    }
  }

  // 从已完成不合格检验单发起 8D：生成后带报告 id 跳到 8D 页面直接打开
  const startEightD = async (row) => {
    if (!row) return
    setEightDBusy(true)
    try {
      const result = await api.post('/quality/8d/from-inspection', { inspection_id: row.id })
      toast('已发起 8D 报告：' + result.row.number, 'success')
      try { localStorage.setItem('planb-erp-8d-open', String(result.row.id)) } catch { /* 本地存储不可用时仍跳转列表 */ }
      navigate('quality-8d')
    } catch (error) {
      toast(error.message || '发起 8D 失败', 'danger')
    } finally {
      setEightDBusy(false)
    }
  }

  // 查看在途 8D：把报告 id 写入本地存储后跳转 8D 页面直接打开，避免同一检验单重复发起
  const openEightDReport = (id) => {
    const reportId = Number(id) || 0
    if (!(reportId > 0)) return
    try { localStorage.setItem('planb-erp-8d-open', String(reportId)) } catch { /* 本地存储不可用时仍跳转列表 */ }
    navigate('quality-8d')
  }

  // 批量判定复用单条提交接口：按各检验单数量全额判定合格，逐张处理并汇总失败项。
  const batchComplete = async (rowsToRun) => {
    const ok = await confirm({
      title: '批量判定合格',
      description: '将按各检验单的检验数量全额判定为合格（合格数量等于检验数量、不合格为零），写入检验结论与检验员。逐张处理并汇总结果。',
      confirmText: '批量判定合格',
    })
    if (!ok) return false
    const defaultInspector = lookups.employees.length ? lookups.employees[0].name : ''
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.post('/quality/inspections/' + row.id + '/complete', {
          qualified_qty: Number(row.qty),
          unqualified_qty: 0,
          result: 'pass',
          inspector: row.inspector || defaultInspector || undefined,
        })
        success += 1
      } catch (error) {
        failures.push(row.number + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量判定合格完成 ' + success + ' 张' + (failures.length ? '，失败 ' + failures.length + ' 张' : '') : '批量判定合格失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    detailQuery.reload()
    return true
  }

  // 批量判定与行录入同口径：只对草稿、可写且未结账期间的检验单开放。
  const batchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    const pending = list.filter((row) => allow({ statuses: ['draft'] }, row))
    if (!pending.length) return []
    return [{ key: 'pass', label: '批量判定合格 (' + pending.length + ')', onClick: async () => { if (await batchComplete(pending)) helpers.clear() } }]
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的检验单', 'warning'); return }
    downloadCsv('质量检验-' + defaultDateOf(currentPeriod) + '.csv',
      ['检验单号', '检验日期', '期间', '检验类型', '来源单据', '检验方案', '物料编码', '物料名称', '检验数量', '合格数量', '不合格数量', '合格率', '检验结论', '处置状态', '状态', '检验员'],
      rows.map((row) => [
        row.number, row.date, row.period, row.type_label || TYPE_LABELS[row.type] || row.type,
        row.source_type ? (SOURCE_LABELS[row.source_type] || row.source_type) + (row.source_number ? ' ' + row.source_number : '') : '手工登记',
        row.standard_code || '',
        row.material_code || '', row.material_name || '', row.qty, row.qualified_qty, row.unqualified_qty,
        Number(row.qty) > 0 ? (Number(row.qualified_qty) / Number(row.qty) * 100).toFixed(1) + '%' : '—',
        row.result_label || RESULT_LABELS[row.result] || '',
        row.status === 'completed'
          ? (row.disposition_status_label || DISPOSITION_STATUS_LABELS[row.disposition_status || 'none'] || '未处置')
          : '—',
        statusLabel(row.status), row.inspector || '',
      ]))
    toast('已导出 ' + rows.length + ' 张检验单', 'success')
  }

  const columns = [
    { key: 'number', title: '检验单号', width: 138, render: (row) => <span className="erp-strong">{row.number}</span> },
    { key: 'type_label', title: '类型', width: 84, render: (row) => <Badge tone="sky">{row.type_label || TYPE_LABELS[row.type] || row.type}</Badge> },
    {
      key: 'source', title: '来源单据', width: 150,
      render: (row) => (row.source_type
        ? (
          <span title={SOURCE_LABELS[row.source_type] || row.source_type}>
            <span className="erp-small">{SOURCE_LABELS[row.source_type] || row.source_type}</span>
            {row.source_number ? <span className="erp-small erp-muted"> · {row.source_number}</span> : null}
          </span>
        )
        : <span className="erp-dim">手工登记</span>),
    },
    {
      key: 'material', title: '检验物料', width: 150,
      render: (row) => (row.material_code
        ? <span title={row.material_name || ''}><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <span className="erp-dim">未关联物料</span>),
    },
    {
      key: 'qty', title: '检验 / 合格 / 不合格', width: 154, align: 'right',
      render: (row) => <span className="erp-num">{qty(row.qty)} / {qty(row.qualified_qty)} / {qty(row.unqualified_qty)}</span>,
    },
    { key: 'result_label', title: '检验结论', width: 92, render: (row) => resultBadge(row) },
    {
      key: 'disposition_status', title: '处置状态', width: 96,
      render: (row) => (row.status === 'completed'
        ? dispositionStatusBadge(row)
        : <span className="erp-dim">—</span>),
    },
    {
      key: 'actions', title: '操作', width: 152, align: 'center',
      render: (row) => {
        const items = [
          { key: 'view', icon: 'eye', label: '查看详情', onClick: () => setDetailId(row.id) },
        ]
        if (allow({ statuses: ['draft'] }, row)) {
          items.push({ key: 'edit', label: '编辑检验单', onClick: () => openEdit(row) })
          items.push({
            key: 'complete', icon: 'check-circle', label: '录入检验结果',
            onClick: () => { setDetailId(row.id); openComplete(row) },
          })
        }
        // 已完成且仍有待处置数量（与 pending-inspections 同口径）的检验单可直接发起不良处置
        if (allow({ statuses: ['completed'], when: (item) => Number(item.remaining_qty) > 0.004 }, row)) {
          items.push({
            key: 'dispose', icon: 'archive', label: '发起处置',
            onClick: () => startDisposition(row, navigate, toast),
          })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  // 采购订单生成来料检验弹窗：订单下拉只列未关闭订单，行勾选与逐行待检数量
  const purchaseOrderOptions = purchaseOrders
    .filter((row) => row.status !== 'closed')
    .map((row) => ({
      value: String(row.id),
      label: row.number + ' · ' + (row.supplier_name || row.supplier_short_name || '供应商') + ' · ' + statusLabel(row.status),
    }))

  const pgLineColumns = [
    {
      key: 'select', title: '', width: 44,
      render: (row) => (
        <Checkbox checked={pgSelected.includes(Number(row.id))} disabled={pgUnfinished.length > 0}
          onChange={(checked) => togglePgLine(Number(row.id), checked)} />
      ),
    },
    {
      key: 'material', title: '物料', width: 230,
      render: (row) => (row.material_code
        ? <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <span className="erp-dim">未关联物料</span>),
    },
    { key: 'spec', title: '规格', width: 120, render: (row) => row.material_spec || <span className="erp-dim">—</span> },
    { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
    { key: 'qty', title: '订单数量', width: 92, align: 'right', render: (row) => <span className="erp-num">{qty(row.qty)}</span> },
    { key: 'received_qty', title: '已入库', width: 86, align: 'right', render: (row) => <span className="erp-num">{qty(row.received_qty)}</span> },
    {
      key: 'inspect_qty', title: '待检数量', width: 116,
      render: (row) => (
        <Input size="sm" type="number" className="is-num" min="0" step="0.01"
          value={pgQty[row.id] === undefined ? String(row.qty) : pgQty[row.id]}
          ariaLabel={'第 ' + row.id + ' 行待检数量'}
          onChange={(event) => setPgQty({ ...pgQty, [row.id]: event.target.value })} />
      ),
    },
    {
      key: 'actions', title: '单行生成', width: 100, align: 'center',
      render: (row) => (pgUnfinished.length > 0
        ? <span className="erp-dim">—</span>
        : <Button size="xs" variant="outline" disabled={pgBusy}
          onClick={() => generateFromPurchaseOrder('single', [Number(row.id)])}>单行生成</Button>),
    },
  ]

  // 生产订单生成生产检验弹窗：工单勾选、逐张待检数量与单张生成；
  // 同一工单同一类型已有未完成检验单时禁用勾选并提示单号
  const wgColumns = [
    {
      key: 'select', title: '', width: 44,
      render: (row) => {
        const unfinished = wgUnfinishedOf(row, wgType)
        return (
          <Checkbox checked={wgSelected.includes(Number(row.id))}
            disabled={row.status === 'closed' || unfinished.length > 0}
            onChange={(checked) => toggleWgOrder(Number(row.id), checked)} />
        )
      },
    },
    { key: 'number', title: '生产订单号', width: 132, render: (row) => <span className="erp-strong">{row.number}</span> },
    {
      key: 'material', title: '产出物料', width: 220,
      render: (row) => (row.material_code
        ? <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span>
        : <span className="erp-dim">未关联物料</span>),
    },
    { key: 'qty', title: '工单数量', width: 90, align: 'right', render: (row) => <span className="erp-num">{qty(row.qty)}</span> },
    { key: 'completed_qty', title: '已完工', width: 86, align: 'right', render: (row) => <span className="erp-num">{qty(row.completed_qty)}</span> },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'existing', title: '未完成检验', width: 132,
      render: (row) => {
        const unfinished = wgUnfinishedOf(row, wgType)
        return unfinished.length
          ? <span className="erp-small" style={{ color: 'var(--amber)' }}>{unfinished.join('、')}</span>
          : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'inspect_qty', title: '待检数量', width: 112,
      render: (row) => (
        <Input size="sm" type="number" className="is-num" min="0" step="0.01"
          disabled={wgUnfinishedOf(row, wgType).length > 0}
          value={wgQty[row.id] === undefined ? String(row.qty) : wgQty[row.id]}
          ariaLabel={'生产订单 ' + row.number + ' 待检数量'}
          onChange={(event) => setWgQty({ ...wgQty, [row.id]: event.target.value })} />
      ),
    },
    {
      key: 'actions', title: '单张生成', width: 100, align: 'center',
      render: (row) => (row.status === 'closed' || wgUnfinishedOf(row, wgType).length > 0
        ? <span className="erp-dim">—</span>
        : <Button size="xs" variant="outline" disabled={wgBusy}
          onClick={() => generateFromWorkOrder('single', [Number(row.id)])}>单张生成</Button>),
    },
  ]

  // 可批量勾选的生产订单：未关闭且当前检验类型没有未完成检验单
  const selectableWorkOrders = workOrders
    .filter((row) => row.status !== 'closed' && wgUnfinishedOf(row, wgType).length === 0)

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailClosed = detailRow ? guard.isClosed(detailRow.period) : false
  const canEditInspection = Boolean(detailRow && allow({ statuses: ['draft'] }, detailRow))
  const canStartDisposition = Boolean(detailRow && allow({
    statuses: ['completed'],
    when: (row) => Number(row.remaining_qty) > 0.004,
  }, detailRow))
  const openEightDReportId = detailRow && detailRow.status === 'completed' && Number(detailRow.open_8d_id) > 0
    ? Number(detailRow.open_8d_id)
    : 0
  const canStartEightD = Boolean(detailRow && !openEightDReportId && allow({
    statuses: ['completed'],
    when: (row) => Number(row.unqualified_qty) > 0,
  }, detailRow))

  // 检验报告打印纸面：与「打印检验单」一样替换整页内容，挂载后自动调起打印
  if (printReport) {
    return (
      <InspectionReportPrintSheet
        report={printReport}
        onClose={() => setPrintReport(null)}
      />
    )
  }

  // 打印纸面替换整页内容：PrintSheet 挂载后自动调起打印，关闭即返回列表
  if (printData) {
    return (
      <InspectionPrintSheet
        detail={printData}
        company={guard.company.name || guard.company.short_name || ''}
        onClose={() => setPrintData(null)}
      />
    )
  }

  return (
    <div>
      <PageHeader
        title="质量检验"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(currentPeriod) + ' · 来料、过程、成品、出货、首件与巡检检验记录'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canCreate ? (
              <>
                <Button icon="clipboard" onClick={openPurchaseGenerator}>从采购订单生成来料检验</Button>
                <Button icon="factory" onClick={openWorkGenerator}>从生产订单生成生产检验</Button>
                <Button icon="plus" variant="primary" onClick={openCreate}>新建检验单</Button>
              </>
            ) : null}
          </>
        )}
      />
      <ClosedPeriodNotice period={currentPeriod} closed={guard.currentClosed} />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="检验单数" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="shield" foot={<span>筛选范围内检验单</span>} />
        <Kpi label="待检" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.pending, 0)} icon="clock" tone={Number(summary.pending) > 0 ? 'warn' : undefined} foot={<span>尚未提交检验结果</span>} />
        <Kpi label="合格" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.pass, 0)} icon="check-circle" foot={<span>结论为合格的检验单</span>} />
        <Kpi label="不合格" value={listQuery.loading && !listQuery.data ? '—' : qty(summary.fail, 0)} icon="x-circle" foot={<span>结论为不合格的检验单</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索单号、检验员或物料" />
            <Select value={type} onChange={(event) => changeFilter(setType)(event.target.value)} options={TYPE_OPTIONS} placeholder="全部检验类型" size="sm" />
            <Select value={status} onChange={(event) => changeFilter(setStatus)(event.target.value)} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
            <Select value={result} onChange={(event) => changeFilter(setResult)(event.target.value)} options={RESULT_OPTIONS} placeholder="全部结论" size="sm" />
            <span className="erp-toolbar-label">日期</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={from} onChange={(event) => changeFilter(setFrom)(event.target.value)} ariaLabel="开始日期" /></div>
            <span className="erp-toolbar-label">至</span>
            <div style={{ width: 138 }}><Input type="date" size="sm" value={to} onChange={(event) => changeFilter(setTo)(event.target.value)} ariaLabel="结束日期" /></div>
          </>
        )}
        right={(
          <>
            <span className="erp-small erp-muted">共 {total} 张</span>
            <Button size="sm" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={listQuery.loading}
          onRowClick={(row) => { setDetailId(row.id); setCompleteForm(null); setCompleteRows([]) }}
          batchActions={batchActions}
          footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
          emptyTitle="没有匹配的检验单"
          emptyDescription="从采购订单下推来料检验，或从生产订单下推过程 / 成品 / 首件 / 巡检检验；完成后录入合格与不合格数量。"
          emptyAction={canCreate ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建检验单</Button> : undefined}
        />
      )}

      <Drawer
        open={formOpen}
        title={form && form.id ? '编辑检验单' : '新建检验单'}
        subtitle={form && form.id
          ? '修改草稿表头与检验方案；已完成检验的单据不可修改，类型固定不变。'
          : '选择检验类型、日期与物料，可引用启用的检验方案，保存后为草稿；在详情里完成检验录入。'}
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            {canSaveForm ? <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '保存草稿'}</Button> : null}
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {formClosed ? <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}><Icon name="lock" size={14} />检验日期所在期间已结账，不能{form.id ? '修改' : '新建'}检验单。</div> : null}
            <FormGrid columns={2}>
              <Field label="检验类型" required hint={form.id ? '单据类型创建后不可修改' : undefined}>
                <Select value={form.type} onChange={(event) => changeFormField({ type: event.target.value })} options={TYPE_OPTIONS} disabled={Boolean(form.id)} />
              </Field>
              <Field label="检验日期" required><Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
              <Field label="检验物料">
                <Select value={form.material_id} onChange={(event) => changeFormField({ material_id: event.target.value })} options={materialOptions} placeholder="不关联物料" />
              </Field>
              <Field label="检验方案" hint="按检验类型与物料过滤，留空表示不引用方案">
                <Select value={form.standard_id} onChange={(event) => changeStandard(event.target.value)} options={standardOptions} placeholder="不引用检验方案" />
              </Field>
              <Field label="检验数量" required><Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} inputMode="decimal" /></Field>
              <Field label="检验员">
                <Select value={form.inspector} onChange={(event) => setForm({ ...form, inspector: event.target.value })} options={employeeOptions} placeholder="请选择检验员" />
              </Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="异常描述或补充说明" /></Field>
            </FormGrid>
            {form.standard_id ? (
              <>
                <div className="erp-divider" />
                <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>方案检查项（{standardItems.length} 项）</div>
                {standardItems.length ? (
                  <DataTable dense rows={standardItems} rowKey={(row, index) => index} loading={false}
                    selectable={false} filterable={false} columns={STANDARD_ITEM_COLUMNS} />
                ) : (
                  <div className="erp-warning-box is-info"><Icon name="info" size={14} /><span>正在读取检验方案检查项…</span></div>
                )}
              </>
            ) : null}
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.number : '检验单详情'}
        subtitle={detailRow ? (detailRow.type_label || TYPE_LABELS[detailRow.type] || '') + ' · ' + statusLabel(detailRow.status) : '正在读取检验单'}
        onClose={() => { setDetailId(0); setCompleteForm(null); setCompleteRows([]) }}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => {
              setDetailId(0)
              setCompleteForm(null)
              setCompleteRows([])
              setCompleteDefects([])
              setCompleteDefectOptions([])
            }}>关闭</Button>
            <Button icon="printer" onClick={() => setPrintData(detail)}>打印检验单</Button>
            {detailRow.status === 'completed' ? (
              <Button icon="clipboard" busy={reportLoading} onClick={() => openReport(detailRow)}>检验报告</Button>
            ) : null}
            {openEightDReportId > 0 ? (
              <Button icon="file-text" onClick={() => openEightDReport(openEightDReportId)}>查看 8D</Button>
            ) : canStartEightD ? (
              <Button icon="file-text" busy={eightDBusy} onClick={() => startEightD(detailRow)}>发起 8D</Button>
            ) : null}
            {canEditInspection && !completeForm ? <Button icon="edit" onClick={() => openEdit(detailRow)}>编辑检验单</Button> : null}
            {canEditInspection ? (
              completeForm
                ? <Button variant="primary" onClick={() => submitComplete(detailRow)} busy={completeBusy}>提交检验结果</Button>
                : <Button icon="check-circle" variant="primary" onClick={() => openComplete(detailRow, detail && detail.standard)}>录入检验结果</Button>
            ) : null}
            {canStartDisposition ? <Button icon="archive" onClick={() => startDisposition(detailRow, navigate, toast)}>发起处置</Button> : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取检验单…</div>
        ) : detailRow ? (
          <>
            <DescriptionList items={[
              { label: '检验单号', value: detailRow.number },
              { label: '检验类型', value: detailRow.type_label || TYPE_LABELS[detailRow.type] || '—' },
              { label: '检验日期', value: date(detailRow.date) },
              { label: '会计期间', value: detailRow.period },
              { label: '物料', value: detailRow.material_code ? detailRow.material_code + ' · ' + detailRow.material_name : '未关联物料' },
              { label: '检验方案', value: detailRow.standard_code ? detailRow.standard_code + ' · ' + detailRow.standard_name : '未引用' },
              { label: '检验数量', value: qty(detailRow.qty) },
              { label: '合格数量', value: <span style={{ color: 'var(--success)' }}>{qty(detailRow.qualified_qty)}</span> },
              { label: '不合格数量', value: <span style={{ color: Number(detailRow.unqualified_qty) > 0 ? 'var(--danger)' : 'var(--ink-2)' }}>{qty(detailRow.unqualified_qty)}</span> },
              { label: '合格率', value: Number(detailRow.qty) > 0 ? (Number(detailRow.qualified_qty) / Number(detailRow.qty) * 100).toFixed(1) + '%' : '—' },
              { label: '检验结论', value: resultBadge(detailRow) },
              { label: '不良项', value: Number(detailRow.defect_item_count) > 0 ? detailRow.defect_item_count + ' 条' : '—' },
              { label: '处置状态', value: detailRow.status === 'completed' ? dispositionStatusBadge(detailRow) : '—' },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '检验员', value: detailRow.inspector || '—' },
              { label: '来源', value: sourceLineOf(detailRow, detail && detail.source) },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />

            {detailRow.source_type ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
                <Icon name="info" size={14} />
                <span>
                  来源单据：{sourceLineOf(detailRow, detail && detail.source)}。
                  {detailRow.source_type === 'purchase_order'
                    ? '可在左侧「采购 → 采购订单」页按单号查看原单；采购订单不维护检验状态，完成检验只把结论记录在检验单上。'
                    : detailRow.source_type === 'sales_order'
                      ? '历史销售订单来源：生成入口已停用，仅保留检验单记录与来源读取。'
                      : '可在左侧「采购 → 采购入库」或「生产 → 生产订单」页按来源单号查看原单，来源单据的检验状态随本单结论回写。'}
                </span>
              </div>
            ) : null}

            {detailRow.status === 'completed' && Number(detailRow.unqualified_qty) > 0 ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
                <Icon name="archive" size={14} />
                <span>
                  不合格数量 {qty(detailRow.unqualified_qty)}，当前处置状态：{dispositionStatusBadge(detailRow)}。
                  可在「质量 → 不良处置」登记返工 / 报废 / 让步接收 / 退货；报废提交时会按库存均价出库。
                </span>
              </div>
            ) : null}

            {detail && detail.standard && Array.isArray(detail.standard.items) && detail.standard.items.length ? (
              <>
                <div className="erp-divider" />
                <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                  <div className="erp-small erp-strong">方案检查项（{detail.standard.items.length} 项）</div>
                  <div className="erp-small erp-muted">
                    {detail.standard.code} · 抽样数 {qty(detail.standard.sample_size, 0)} · AQL {detail.standard.aql}
                    {samplingPlan ? ' · Ac ' + qty(samplingPlan.accept_number, 0) + ' / Re ' + qty(samplingPlan.reject_number, 0) : ''}
                  </div>
                </div>
                <DataTable dense rows={detail.standard.items} rowKey={(row, index) => index} loading={false}
                  selectable={false} filterable={false} columns={STANDARD_ITEM_COLUMNS} />
              </>
            ) : null}

            {/* 已完成检验单回显提交时的检查项快照：实测值、单项判定与备注 */}
            {detail && Array.isArray(detail.results) && detail.results.length ? (
              <>
                <div className="erp-divider" />
                <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                  <div className="erp-small erp-strong">检验项结果（{detail.results.length} 项）</div>
                  <div className="erp-small erp-muted">
                    提交时的快照，方案后续调整不回写历史记录
                  </div>
                </div>
                <DataTable dense rows={detail.results} rowKey="id" loading={false}
                  selectable={false} filterable={false} columns={RESULT_SNAPSHOT_COLUMNS} />
              </>
            ) : null}

            {/* 不良项快照：完成检验时按实际不良录入，详情与检验单打印共用同一份数据 */}
            {detailRow && Array.isArray(detailRow.defect_items) && detailRow.defect_items.length ? (
              <>
                <div className="erp-divider" />
                <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                  <div className="erp-small erp-strong">不良项记录（{detailRow.defect_items.length} 条）</div>
                  <div className="erp-small erp-muted">
                    不良合计 {qty(detailRow.defect_items.reduce((sum, item) => sum + Number(item.qty || 0), 0))}，
                    完成检验时按快照保存
                  </div>
                </div>
                <DataTable dense rows={detailRow.defect_items} rowKey={(row, index) => index} loading={false}
                  selectable={false} filterable={false} columns={DEFECT_SNAPSHOT_COLUMNS} />
              </>
            ) : null}

            {/* 标准不良项：完成检验录入时的可选项参考，方案后续调整不回写历史检验单 */}
            {detail && detail.standard && Array.isArray(detail.standard.defect_items) && detail.standard.defect_items.length ? (
              <>
                <div className="erp-divider" />
                <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>
                  检验标准不良项（{detail.standard.defect_items.length} 项，录入参考）
                </div>
                <DataTable dense rows={detail.standard.defect_items} rowKey={(row, index) => index} loading={false}
                  selectable={false} filterable={false} columns={STANDARD_DEFECT_COLUMNS} />
              </>
            ) : null}

            {canEditInspection ? (
              <>
                <div className="erp-divider" />
                {completeForm ? (
                  <>
                    <div className="erp-row is-between" style={{ marginBottom: 8 }}>
                      <div className="erp-small erp-strong">录入检验结果</div>
                      <div className="erp-row" style={{ gap: 6 }}>
                        <Button size="xs" variant="outline" onClick={() => fillCompleteQuantity(true)}>全部合格</Button>
                        <Button size="xs" variant="outline" onClick={() => fillCompleteQuantity(false)}>全部不合格</Button>
                      </div>
                    </div>
                    <SamplingHint plan={samplingPlan} defectives={completeForm.unqualified_qty} />
                    {completeError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{completeError}</div> : null}
                    {completeRowsLoading ? (
                      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}><Icon name="info" size={14} /><span>正在读取检验方案检查项…</span></div>
                    ) : completeRows.length ? (
                      <>
                        <div className="erp-row is-between" style={{ marginBottom: 6 }}>
                          <div className="erp-small erp-strong">方案检查项（{completeRows.length} 项）</div>
                          <div className="erp-small erp-muted">录入实测值后即时判定；存在不合格项时整体结论不能为合格</div>
                        </div>
                        <div style={{ marginBottom: 10 }}>
                          <DataTable dense rows={completeRows} rowKey="item_index" loading={false}
                            selectable={false} filterable={false} columns={completeColumns} />
                        </div>
                        {completeHasFail ? (
                          <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
                            <Icon name="alert-circle" size={14} />
                            <span>存在不合格检查项，整体结论已自动改为「不合格」，不能选择「合格」。</span>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <div className="erp-warning-box is-info" style={{ marginBottom: 10 }}>
                        <Icon name="info" size={14} />
                        <span>该检验单未引用检验方案，本次只录入合格/不合格数量与整体结论。</span>
                      </div>
                    )}
                    <FormGrid columns={2}>
                      <Field label="合格数量" required hint={'检验数量 ' + qty(detailRow.qty)}>
                        <Input type="number" value={completeForm.qualified_qty} onChange={(event) => changeQualified(event.target.value)} inputMode="decimal" />
                      </Field>
                      <Field label="不合格数量" required>
                        <Input type="number" value={completeForm.unqualified_qty}
                          onChange={(event) => setCompleteForm({ ...completeForm, unqualified_qty: event.target.value })} inputMode="decimal" />
                      </Field>
                      <Field label="检验结论" required>
                        <Select value={completeForm.result} onChange={(event) => setCompleteForm({ ...completeForm, result: event.target.value })} options={completeResultOptions} />
                      </Field>
                      <Field label="检验员">
                        <Select value={completeForm.inspector} onChange={(event) => setCompleteForm({ ...completeForm, inspector: event.target.value })} options={employeeOptions} placeholder="请选择检验员" />
                      </Field>
                    </FormGrid>
                    <div className="erp-row is-between" style={{ marginTop: 12, marginBottom: 6 }}>
                      <div className="erp-small erp-strong">不良项录入（{completeDefects.length} 条）</div>
                      <div className="erp-small erp-muted">
                        {completeDefectOptions.length
                          ? '从检验标准不良项中选择名称，填写数量、严重度与备注'
                          : '该检验单未维护标准不良项，可手工填写不良项名称'}
                      </div>
                    </div>
                    {Number(completeForm.unqualified_qty) > 0 && !completeDefects.length ? (
                      <div className="erp-warning-box is-warn" style={{ marginBottom: 8 }}>
                        <Icon name="alert-triangle" size={14} />
                        <span>不合格数量大于零，请至少录入一条不良项；不良项数量合计不能大于不合格数量。</span>
                      </div>
                    ) : null}
                    {completeDefects.length ? (
                      <div style={{ marginBottom: 8 }}>
                        <DataTable dense rows={completeDefects} rowKey="key" loading={false}
                          selectable={false} filterable={false} columns={completeDefectColumns} />
                      </div>
                    ) : null}
                    <div className="erp-row" style={{ marginBottom: 6 }}>
                      <Button size="xs" icon="plus" onClick={addDefectRow}>添加不良项</Button>
                      <span className="erp-small erp-muted">标准不良项可快速选择，严重度按轻微 / 严重 / 致命记录。</span>
                    </div>
                    <div className="erp-row" style={{ marginTop: 10 }}>
                      <span className="erp-small erp-muted">合格与不合格数量之和必须等于检验数量；有不合格品时结论通常为不合格或让步接收。</span>
                      <span className="erp-tool-spacer" />
                      <Button size="sm" variant="ghost" onClick={() => {
                        setCompleteForm(null)
                        setCompleteRows([])
                        setCompleteDefects([])
                        setCompleteDefectOptions([])
                      }}>取消录入</Button>
                    </div>
                  </>
                ) : (
                  <div className="erp-warning-box is-info">
                    <Icon name="info" size={14} />
                    <span>该检验单尚未完成检验；点击右下角「录入检验结果」填写合格与不合格数量。</span>
                  </div>
                )}
              </>
            ) : null}
            {detailClosed || guard.currentClosed ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}><Icon name="lock" size={14} />{guard.currentClosed ? currentPeriod + ' 期间已结账' : detailRow.period + ' 期间已结账'}，不能提交检验结果。</div>
            ) : null}
          </>
        ) : <ErrorBlock error="未返回检验单数据" />}
      </Drawer>

      <Modal
        open={pgOpen}
        size="xl"
        title="从采购订单生成来料检验"
        onClose={closePurchaseGenerator}
        footer={(
          <>
            <Button variant="ghost" onClick={closePurchaseGenerator} disabled={pgBusy}>取消</Button>
            {pgUnfinished.length === 0 ? (
              <Button variant="primary" busy={pgBusy}
                disabled={!pgOrder || !pgSelected.length}
                onClick={() => generateFromPurchaseOrder('batch', pgSelected)}>
                {pgSelected.length ? '批量生成 ' + pgSelected.length + ' 张' : '批量生成检验单'}
              </Button>
            ) : null}
          </>
        )}
      >
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="info" size={14} />
          <span>
            勾选采购订单行后生成来料检验草稿：批量生成按勾选行各生成一张，行尾「单行生成」只生成该行。
            待检数量默认取订单行数量，可改为指定数量；服务端按来料检验与物料自动匹配启用中的检验标准。
            同一采购订单已有未完成来料检验单时拒绝重复生成；采购订单不维护检验状态，来源状态不回写。
          </span>
        </div>
        {pgError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{pgError}</div> : null}
        {purchaseOrdersQuery.error ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
            <Icon name="alert-circle" size={14} />
            <span>读取采购订单失败：{purchaseOrdersQuery.error.message || '请稍后重试'}。可关闭弹窗后重新打开。</span>
          </div>
        ) : null}
        {!purchaseOrdersQuery.loading && !purchaseOrdersQuery.error && !purchaseOrderOptions.length ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
            <Icon name="alert-triangle" size={14} />
            <span>当前账套没有可生成检验的采购订单，请先在「采购 → 采购订单」创建订单并确认。</span>
          </div>
        ) : null}
        <FormGrid columns={2}>
          <Field label="采购订单" required hint="只列出未关闭的采购订单">
            <Select value={pgOrderId} onChange={(event) => changePgOrder(event.target.value)} options={purchaseOrderOptions}
              placeholder={purchaseOrdersQuery.loading ? '正在加载采购订单…' : '请选择采购订单'} />
          </Field>
          <Field label="检验类型" required hint="采购订单只能下推来料检验">
            <Select value={pgType} onChange={(event) => setPgType(event.target.value)} options={PURCHASE_ORDER_TYPE_OPTIONS} />
          </Field>
          <Field label="检验日期" required>
            <Input type="date" value={pgDate} onChange={(event) => setPgDate(event.target.value)} />
          </Field>
          <Field label="检验员">
            <Select value={pgInspector} onChange={(event) => setPgInspector(event.target.value)} options={employeeOptions} placeholder="请选择检验员" />
          </Field>
        </FormGrid>
        {pgOrder ? (
          <div className="erp-warning-box is-info" style={{ marginTop: 10, marginBottom: 10 }}>
            <Icon name="info" size={14} />
            <span>
              采购订单 {pgOrder.number} · 供应商 {pgOrder.supplier_name || pgOrder.supplier_short_name || '—'} ·
              订单日期 {date(pgOrder.date)} · 状态 {statusLabel(pgOrder.status)} · 明细 {pgLines.length} 行。
              生成后可在质量检验列表查看，来源单据显示该采购订单号。
            </span>
          </div>
        ) : null}
        {pgUnfinished.length ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
            <Icon name="alert-triangle" size={14} />
            <span>
              该采购订单已有未完成来料检验单：{pgUnfinished.map((row) => row.number).join('、')}。
              请先完成检验后再生成，系统会拒绝重复生成。
            </span>
          </div>
        ) : null}
        {pgDetailQuery.loading && !pgOrder ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取采购订单明细…</div>
        ) : null}
        {pgOrder && pgLines.length ? (
          <>
            <div className="erp-row is-between" style={{ marginTop: 4, marginBottom: 6 }}>
              <div className="erp-small erp-strong">采购订单明细（{pgLines.length} 行，已选 {pgSelected.length} 行）</div>
              <Checkbox
                checked={pgLines.length > 0 && pgSelected.length === pgLines.length}
                disabled={pgUnfinished.length > 0}
                onChange={(checked) => setPgSelected(checked ? pgLines.map((row) => Number(row.id)) : [])}
              >全选</Checkbox>
            </div>
            <DataTable dense rows={pgLines} rowKey="id" loading={false}
              selectable={false} filterable={false} columns={pgLineColumns} />
          </>
        ) : null}
        {pgOrder && !pgLines.length ? (
          <div className="erp-warning-box is-warn"><Icon name="alert-triangle" size={14} /><span>该采购订单没有明细行，不能生成检验单。</span></div>
        ) : null}
      </Modal>

      <Modal
        open={wgOpen}
        size="xl"
        title="从生产订单生成生产检验"
        onClose={closeWorkGenerator}
        footer={(
          <>
            <Button variant="ghost" onClick={closeWorkGenerator} disabled={wgBusy}>取消</Button>
            <Button variant="primary" busy={wgBusy}
              disabled={!wgSelected.length}
              onClick={() => generateFromWorkOrder('batch', wgSelected)}>
              {wgSelected.length ? '批量生成 ' + wgSelected.length + ' 张' : '批量生成检验单'}
            </Button>
          </>
        )}
      >
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="info" size={14} />
          <span>
            勾选一张或多张生产订单后生成生产检验草稿：批量生成按勾选工单各生成一张，行尾「单张生成」只生成该工单。
            待检数量默认取工单计划数量，可改为指定数量；类型支持过程、成品、首件与巡检检验。
            服务端按类型与物料自动匹配启用中的检验标准；同一生产订单同一类型已有未完成检验单时拒绝重复生成，
            生成后工单检验状态置为待检，完成检验按结论回写。
          </span>
        </div>
        {wgError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{wgError}</div> : null}
        {workOrdersQuery.error ? (
          <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}>
            <Icon name="alert-circle" size={14} />
            <span>读取生产订单失败：{workOrdersQuery.error.message || '请稍后重试'}。可关闭弹窗后重新打开。</span>
          </div>
        ) : null}
        {!workOrdersQuery.loading && !workOrdersQuery.error && !workOrders.length ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
            <Icon name="alert-triangle" size={14} />
            <span>当前账套没有生产订单，请先在「生产 → 生产订单」下达工单。</span>
          </div>
        ) : null}
        <FormGrid columns={2}>
          <Field label="检验类型" required hint="过程 / 成品 / 首件 / 巡检检验">
            <Select value={wgType} onChange={(event) => setWgType(event.target.value)} options={WORK_ORDER_TYPE_OPTIONS} />
          </Field>
          <Field label="检验日期" required>
            <Input type="date" value={wgDate} onChange={(event) => setWgDate(event.target.value)} />
          </Field>
          <Field label="检验员">
            <Select value={wgInspector} onChange={(event) => setWgInspector(event.target.value)} options={employeeOptions} placeholder="请选择检验员" />
          </Field>
          <Field label="生成方式" hint="勾选多张即批量生成，行尾可单张生成">
            <Input value={wgSelected.length ? '已选 ' + wgSelected.length + ' 张生产订单' : '请勾选生产订单'} disabled />
          </Field>
        </FormGrid>
        <div className="erp-row is-between" style={{ marginTop: 10, marginBottom: 6 }}>
          <div className="erp-small erp-strong">生产订单（共 {workOrders.length} 张，已选 {wgSelected.length} 张）</div>
          <Checkbox
            checked={selectableWorkOrders.length > 0 && wgSelected.length === selectableWorkOrders.length}
            onChange={(checked) => setWgSelected(checked ? selectableWorkOrders.map((row) => Number(row.id)) : [])}
          >全选可生成</Checkbox>
        </div>
        <DataTable dense rows={workOrders} rowKey="id" loading={workOrdersQuery.loading}
          selectable={false} filterable={false} columns={wgColumns} />
      </Modal>

      <InspectionReportModal
        open={reportOpen}
        report={reportData}
        onClose={() => setReportOpen(false)}
        onPrint={() => {
          if (!reportData) return
          setReportOpen(false)
          setPrintReport(reportData)
        }}
      />
    </div>
  )
}
