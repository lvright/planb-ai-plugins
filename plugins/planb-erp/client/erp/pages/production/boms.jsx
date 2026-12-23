/**
 * BOM 管理（物料清单）：成品配方列表、BOM 明细编辑、多级结构与反查用途。
 *
 * 列表由 /production/boms 驱动；编辑抽屉一次提交表头与用料行，服务端按
 * 用量、损耗率与单位成本重算 BOM 成本。结构与反查是只读视图：结构树从
 * /production/boms/:id/tree 展开启用 BOM 并标记循环 / 截断，反查从
 * /production/boms/where-used 查直接或逐级父 BOM；两者都带基准日（默认今天），
 * 同一成品多个启用版本只认基准日生效且生效日期最新的一版，未生效 / 已失效版本
 * 不参与，全部不生效时展示宿主返回的中文 warning。BOM 不属于期间凭证，
 * 因此不受结账限制。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useFocusDetail } from '../../focus.js'
import { useActionGate } from '../../action-visibility.js'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, Checkbox, DataTable, DescriptionList, Drawer, ErrorBlock, Field, FormGrid, IconButton,
  Input, Kpi, Modal, PageHeader, Pagination, RowActions, SearchInput, Select, StatusBadge, Tabs, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, dateTime, money, pct, qty, today } from '../../format.js'
import {
  LinesTable, LinesTotal, MaterialSearchSelect, downloadCsv, labelOptions, materialOptionsOf, newLine,
  recalcBomLines, sumOf, useLookups, usePeriodGuard,
} from '../supply/kit.jsx'

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

const VIEW_TABS = [
  { key: 'list', label: 'BOM 列表' },
  { key: 'tree', label: '多级结构' },
  { key: 'where-used', label: '反查用途' },
]

// 生效状态与宿主 bomEffectiveInfo 保持同一口径：日期边界含当天，未设置按长期有效处理
const EFFECTIVE_TONES = { effective: 'success', future: 'sky', expired: 'danger', unset: 'amber' }
const EFFECTIVE_LABELS = { effective: '生效中', future: '未生效', expired: '已失效', unset: '未设置' }

/** 生产工单引用数：宿主列表 / 详情回 work_order_ref_count 与 referenced，被引用的 BOM 不能删除。 */
function bomWorkOrderRefCount(row) {
  if (!row) return 0
  return Number(row.work_order_ref_count) || 0
}

function bomReferenced(row) {
  return Boolean(row && (row.referenced === true || bomWorkOrderRefCount(row) > 0))
}

/** 「去下达工单」只在启用且基准日生效的 BOM 上出现；停用 / 未生效 / 已失效 / 未设置由只读说明解释。 */
function bomEffectiveForWorkOrder(row) {
  return Boolean(row) && row.status === 'active' && row.effective_status === 'effective'
}

function effectiveStatusOf(from, to, asOf) {
  const fromText = from ? String(from) : ''
  const toText = to ? String(to) : ''
  if (!fromText && !toText) return 'unset'
  if (fromText && fromText > asOf) return 'future'
  if (toText && toText < asOf) return 'expired'
  return 'effective'
}

function EffectiveBadge(props) {
  const status = (props && props.row && props.row.effective_status) || 'unset'
  const label = (props && props.row && props.row.effective_label) || EFFECTIVE_LABELS[status] || status
  return <Badge tone={EFFECTIVE_TONES[status] || 'neutral'}>{label}</Badge>
}

function effectiveRangeText(row) {
  if (!row) return '—'
  const from = row.effective_from ? date(row.effective_from) : ''
  const to = row.effective_to ? date(row.effective_to) : ''
  if (!from && !to) return '未设置（长期有效）'
  if (from && to) return from + ' ~ ' + to
  if (from) return from + ' 起'
  return '至 ' + to
}

/** 工序号展示：0 与留空都表示通用工序，非零按「工序 N」显示。 */
function operationSeqLabel(value) {
  const seq = Number(value)
  return seq > 0 ? '工序 ' + seq : '通用'
}

/** 工序号录入解析：留空返回 0，非负整数原样返回，其余返回 null 交给页面报错。 */
function parseOperationSeq(value) {
  const raw = String(value === undefined || value === null ? '' : value).trim()
  if (!raw) return 0
  const seq = Number(raw)
  return Number.isInteger(seq) && seq >= 0 ? seq : null
}

const LINE_COLUMNS = [
  { kind: 'material', title: '用料物料', width: 230 },
  { kind: 'calc', key: 'spec', title: '规格', width: 150, render: (line, material) => (material && material.spec ? <span className="erp-muted">{material.spec}</span> : <span className="erp-dim">—</span>) },
  { kind: 'calc', key: 'unit', title: '单位', width: 56, render: (line, material) => (material ? material.unit : '—') },
  { kind: 'number', key: 'operation_seq', title: '工序号', width: 84, min: 0, step: '1' },
  { kind: 'number', key: 'qty', title: '标准用量', width: 104, min: 0 },
  { kind: 'number', key: 'scrap_rate', title: '损耗率', width: 92, min: 0, step: '0.001' },
  { kind: 'number', key: 'unit_cost', title: '单位成本', width: 110, min: 0 },
  { kind: 'calc', key: 'amount', title: '金额', width: 118, align: 'right', render: (line) => <b className="erp-num">{money(line.amount)}</b> },
]

const DETAIL_COLUMNS = [
  { key: 'line', title: '行', width: 40, render: (row, index) => index + 1 },
  { key: 'material', title: '用料物料', width: 230, render: (row) => (row.code ? row.code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 150, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  {
    key: 'operation_seq', title: '工序号', width: 84,
    render: (row) => (operationSeqLabel(row.operation_seq) === '通用'
      ? <span className="erp-dim">通用</span> : operationSeqLabel(row.operation_seq)),
  },
  { key: 'qty', title: '标准用量', width: 104, align: 'right', render: (row) => qty(row.qty) },
  { key: 'scrap_rate', title: '损耗率', width: 92, align: 'right', render: (row) => (Number(row.scrap_rate) * 100).toFixed(1) + '%' },
  { key: 'unit_cost', title: '单位成本', width: 110, align: 'right', render: (row) => money(row.unit_cost) },
  {
    key: 'amount', title: '金额', width: 118, align: 'right',
    render: (row) => <b className="erp-num">{money(Number(row.qty) * (1 + Number(row.scrap_rate)) * Number(row.unit_cost))}</b>,
  },
]

/** 详情明细列：基础列之后追加图纸列，图纸编号 / 版本可点开预览。 */
function detailColumnsOf(onPreview) {
  return DETAIL_COLUMNS.concat([{
    key: 'document', title: '图纸', width: 230,
    render: (row) => <DrawingBadge drawing={drawingOfNode(row)} onPreview={onPreview} />,
  }])
}

/** BOM 级关联图纸列：图文档通过 plm_documents.bom_id 关联整份 BOM，与用料行绑定并列展示。 */
function bomDocumentColumnsOf(onPreview) {
  return [
    { key: 'code', title: '图纸编号', width: 132, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '图纸名称', width: 180, render: (row) => row.name || '—' },
    { key: 'version', title: '版本', width: 64, render: (row) => <Badge tone="neutral">{row.version || 'A'}</Badge> },
    {
      key: 'status', title: '状态', width: 78,
      render: (row) => <Badge tone={DOC_STATUS_TONES[row.status] || 'neutral'}>{DOC_STATUS_LABELS[row.status] || row.status || '—'}</Badge>,
    },
    { key: 'file_name', title: '文件名', width: 200, render: (row) => row.file_name || <span className="erp-dim">未上传附件</span> },
    { key: 'actions', title: '操作', width: 92, render: (row) => <Button size="xs" icon="eye" onClick={() => onPreview(row)}>预览</Button> },
  ]
}

const WHERE_USED_COLUMNS = [
  {
    key: 'level', title: '层级', width: 72,
    render: (row) => <Badge tone={row.level === 1 ? 'accent' : 'neutral'}>{row.level === 1 ? '直接' : '第 ' + row.level + ' 级'}</Badge>,
  },
  { key: 'code', title: '使用 BOM', width: 148, render: (row) => <span className="erp-strong">{row.code}</span> },
  { key: 'name', title: 'BOM 名称', width: 180, render: (row) => row.name || <span className="erp-dim">—</span> },
  { key: 'version', title: '版本', width: 62, render: (row) => <Badge tone="neutral">{row.bom_version || row.version || '—'}</Badge> },
  {
    key: 'effective_range', title: '生效区间', width: 168,
    render: (row) => (row.effective_from || row.effective_to ? (
      <span className="erp-small">{(row.effective_from ? date(row.effective_from) : '—') +
        (row.effective_to ? ' 至 ' + date(row.effective_to) : ' 起')}</span>
    ) : <span className="erp-dim">未设置</span>),
  },
  { key: 'status', title: '状态', width: 78, render: (row) => <StatusBadge status={row.status} /> },
  { key: 'product', title: '产出成品', width: 190, render: (row) => (row.material_code || '') + ' ' + (row.material_name || '') },
  { key: 'line_qty', title: '行用量', width: 90, align: 'right', render: (row) => qty(row.line_qty) },
  { key: 'scrap_rate', title: '损耗率', width: 82, align: 'right', render: (row) => ((Number(row.scrap_rate) || 0) * 100).toFixed(1) + '%' },
  { key: 'parent_bom', title: '上级 BOM', width: 140, render: (row) => row.parent_bom || <span className="erp-dim">—</span> },
]

const HEADER_DIFF_COLUMNS = [
  { key: 'label', title: '头字段', width: 132 },
  { key: 'from', title: '基准版本', width: 230, render: (row) => formatHeaderValue(row.field, row.from) },
  { key: 'to', title: '对比版本', width: 230, render: (row) => formatHeaderValue(row.field, row.to) },
]

const LINE_DIFF_COLUMNS = [
  { key: 'material', title: '物料', width: 210, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  { key: 'spec', title: '规格', width: 140, render: (row) => row.spec || '—' },
  { key: 'unit', title: '单位', width: 56, render: (row) => row.unit || '—' },
  { key: 'qty', title: '标准用量', width: 100, align: 'right', render: (row) => qty(row.qty) },
  { key: 'scrap_rate', title: '损耗率', width: 90, align: 'right', render: (row) => pct(row.scrap_rate) },
  { key: 'unit_cost', title: '单位成本', width: 110, align: 'right', render: (row) => money(row.unit_cost) },
]

const CHANGED_DIFF_COLUMNS = [
  { key: 'material', title: '物料', width: 210, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '—') },
  {
    key: 'changes', title: '变化内容', width: 430,
    render: (row) => (row.changes || []).map((item) =>
      item.label + ' ' + formatLineValue(item.type, item.from) + ' → ' + formatLineValue(item.type, item.to)).join('；'),
  },
]

function formatHeaderValue(field, value) {
  if (value === undefined || value === null || value === '') return <span className="erp-dim">—</span>
  if (field === 'status') return value === 'active' ? '启用' : value === 'inactive' ? '停用' : String(value)
  if (field === 'qty') return qty(value)
  if (field === 'cost') return money(value)
  return String(value)
}

function formatLineValue(type, value) {
  if (type === 'money') return money(value)
  if (type === 'percent') return pct(value)
  if (type === 'number') return qty(value)
  return value === undefined || value === null || value === '' ? '—' : String(value)
}

/** 图纸状态字典：与 PLM 图文档页保持同一套标签与色调。 */
const DOC_STATUS_TONES = { draft: 'neutral', released: 'success', obsolete: 'danger' }
const DOC_STATUS_LABELS = { draft: '草稿', released: '已发布', obsolete: '已作废' }
const DRAWING_IMAGE_TYPE = /^image\/(png|jpeg|webp|gif)$/

function documentLabelOf(doc) {
  if (!doc) return '—'
  return (doc.code || '') + (doc.name ? ' · ' + doc.name : '') + ' · v' + (doc.version || 'A')
}

/** 结构树节点 / 用料行上的图纸摘要：BOM 接口字段带 document_ 前缀，统一成预览用的结构。 */
function drawingOfNode(node) {
  if (!node || !node.document_id) return null
  return {
    id: Number(node.document_id),
    code: node.document_code || '',
    name: node.document_name || '',
    version: node.document_version || '',
    status: node.document_status || '',
    file_name: node.document_file_name || '',
    file_type: node.document_file_type || '',
    has_file: Boolean(node.document_has_file),
  }
}

/** 图纸徽标：编号 + 版本，带预览入口；未绑定图纸时显示弱化提示。 */
function DrawingBadge(props) {
  const { drawing, onPreview } = props || {}
  if (!drawing) return <span className="erp-small erp-dim">图纸未绑定</span>
  return (
    <span className="erp-row" style={{ gap: 4 }}>
      <Badge tone="sky"><Icon name="file-text" size={11} />{' '}{drawing.code || '图纸'}</Badge>
      <Badge tone="neutral">v{drawing.version || '—'}</Badge>
      {onPreview ? (
        <IconButton icon="eye" size={12} label={'预览图纸 ' + (drawing.code || '')} onClick={() => onPreview(drawing)} />
      ) : null}
    </span>
  )
}

/**
 * 图纸预览：图片附件直接展示，PDF 等文档给出文件卡与下载；未上传附件或文件读取失败时
 * 保留图纸登记信息并说明原因，不退化为空白弹窗。附件只走下发的文件接口，不进列表响应。
 */
function DrawingPreviewModal(props) {
  const { drawing, onClose } = props || {}
  const [state, setState] = useState({ loading: false, error: null, file: null, empty: false })
  useEffect(() => {
    if (!drawing || !drawing.id) return undefined
    if (drawing.has_file === false) {
      setState({ loading: false, error: null, file: null, empty: true })
      return undefined
    }
    let cancelled = false
    setState({ loading: true, error: null, file: null, empty: false })
    api.get('/plm/documents/' + drawing.id + '/file')
      .then((data) => { if (!cancelled) setState({ loading: false, error: null, file: data, empty: false }) })
      .catch((error) => {
        if (!cancelled) setState({ loading: false, error: (error && error.message) || '图纸文件读取失败', file: null, empty: false })
      })
    return () => { cancelled = true }
  }, [drawing && drawing.id, drawing && drawing.has_file])
  const file = state.file
  const isImage = file && DRAWING_IMAGE_TYPE.test(String(file.file_type || ''))
  const download = () => {
    if (!file || typeof document === 'undefined') return
    const link = document.createElement('a')
    link.href = file.data_url
    link.download = file.file_name || ((drawing && drawing.code) || '图纸')
    link.click()
  }
  return (
    <Modal
      open={Boolean(drawing)}
      size="lg"
      title={drawing ? '图纸预览 · ' + (drawing.code || '') : '图纸预览'}
      onClose={onClose}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>关闭</Button>
          <Button icon="download" onClick={download} disabled={!file}>下载文件</Button>
        </>
      )}
    >
      {drawing ? (
        <>
          <DescriptionList items={[
            { label: '图纸编号', value: drawing.code || '—' },
            { label: '图纸名称', value: drawing.name || '—' },
            { label: '图纸版本', value: drawing.version ? <Badge tone="neutral">v{drawing.version}</Badge> : '—' },
            { label: '状态', value: <Badge tone={DOC_STATUS_TONES[drawing.status] || 'neutral'}>{DOC_STATUS_LABELS[drawing.status] || drawing.status || '—'}</Badge> },
            { label: '文件名', value: drawing.file_name || '—' },
            { label: '附件', value: drawing.has_file ? '已上传，可直接预览或下载' : '未上传附件' },
          ]} />
          <div className="erp-divider" />
          {state.loading ? <div className="erp-loading"><span className="erp-spinner" />正在读取图纸文件…</div> : state.error ? (
            <div className="erp-warning-box is-warn">
              <Icon name="alert-triangle" size={14} />
              <span>{state.error}。图纸登记信息仍有效，可在「图文档」页重新上传附件后预览。</span>
            </div>
          ) : state.empty ? (
            <div className="erp-warning-box is-info">
              <Icon name="info" size={14} />
              <span>该图纸只登记了编号 / 名称 / 版本，还没有上传附件；上传后可在 BOM 详情与多级结构里直接预览。</span>
            </div>
          ) : isImage ? (
            <img
              src={file.data_url}
              alt={file.file_name || '图纸预览'}
              style={{ display: 'block', maxWidth: '100%', maxHeight: 520, borderRadius: 8, border: '1px solid var(--line)', background: 'var(--surface-muted)' }}
            />
          ) : (
            <div className="erp-warning-box is-info">
              <Icon name="file-text" size={14} />
              <span>该图纸为 {file.file_name || 'PDF 等文档'} 文件，点「下载文件」查看全文。</span>
            </div>
          )}
        </>
      ) : null}
    </Modal>
  )
}

/** 用料行图纸下拉：按用料物料过滤图纸，保留已绑定但不在当前物料范围内的历史图纸。 */
function DocumentLineSelect(props) {
  const { line, drawings, onChange, disabled } = props || {}
  const materialId = line && line.material_id ? String(line.material_id) : ''
  const list = Array.isArray(drawings) ? drawings : []
  const current = line && line.document_id ? String(line.document_id) : ''
  const options = list.map((doc) => ({ value: String(doc.id), label: documentLabelOf(doc) }))
  if (current && !options.some((option) => option.value === current)) {
    options.unshift({ value: current, label: '已绑定图纸 #' + current })
  }
  return (
    <Select
      size="sm"
      ariaLabel="绑定图纸"
      value={current}
      disabled={disabled}
      placeholder={!materialId ? '先选物料' : (list.length ? '选择图纸（可空）' : '该物料暂无图纸')}
      options={options}
      onChange={(event) => onChange(line.key, event.target.value)}
    />
  )
}

function BomCompareContent(props) {
  const { data } = props || {}
  if (!data) return null
  const fromVersion = data.from || {}
  const toVersion = data.to || {}
  const headerChanges = Array.isArray(data.header_changes) ? data.header_changes : []
  const lines = data.lines && typeof data.lines === 'object' ? data.lines : {}
  const added = Array.isArray(lines.added) ? lines.added : []
  const removed = Array.isArray(lines.removed) ? lines.removed : []
  const changed = Array.isArray(lines.changed) ? lines.changed : []
  const summary = data.summary || {}
  return (
    <div>
      <div className="erp-warning-box" style={{ marginBottom: 12 }}>
        <Icon name="history" size={14} />
        <span>
          基准版本 v{fromVersion.version || '—'}（{dateTime(fromVersion.created_at)}）对比
          v{toVersion.version || '—'}（{dateTime(toVersion.created_at)}）：
          头字段变化 {headerChanges.length} 项，明细新增 {added.length} 行、删除 {removed.length} 行、
          变化 {changed.length} 行，相同 {summary.unchanged || 0} 行。
        </span>
      </div>

      <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>头字段差异（{headerChanges.length} 项）</div>
      {headerChanges.length ? (
        <DataTable dense rows={headerChanges} rowKey="field" columns={HEADER_DIFF_COLUMNS}
          loading={false} selectable={false} filterable={false} />
      ) : (
        <div className="erp-small erp-muted" style={{ marginBottom: 12 }}>两个版本的头字段完全一致。</div>
      )}

      <div className="erp-divider" />
      <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>
        明细新增（{added.length} 行）{summary.from_lines !== undefined ? ' · 基准 ' + summary.from_lines + ' 行 / 对比 ' + summary.to_lines + ' 行' : ''}
      </div>
      <DataTable dense rows={added} rowKey="material_id" columns={LINE_DIFF_COLUMNS}
        loading={false} selectable={false} filterable={false}
        emptyTitle="没有新增明细" emptyDescription="对比版本没有比基准版本多出的物料行。" />

      <div className="erp-divider" />
      <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>明细删除（{removed.length} 行）</div>
      <DataTable dense rows={removed} rowKey="material_id" columns={LINE_DIFF_COLUMNS}
        loading={false} selectable={false} filterable={false}
        emptyTitle="没有删除明细" emptyDescription="对比版本没有比基准版本少掉的物料行。" />

      <div className="erp-divider" />
      <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>明细变化（{changed.length} 行）</div>
      <DataTable dense rows={changed} rowKey="material_id" columns={CHANGED_DIFF_COLUMNS}
        loading={false} selectable={false} filterable={false}
        emptyTitle="没有数量或单价变化" emptyDescription="相同物料行在标准用量、单位成本与损耗率上完全一致。" />

      <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
        明细按物料 ID 对比，仅比较标准用量、单位成本与损耗率；相同明细 {summary.unchanged || 0} 行，
        其余字段（如物料名称、规格）不单独列为差异。
      </div>
    </div>
  )
}

function countTreeNodes(nodes) {
  let count = 0
  for (const node of Array.isArray(nodes) ? nodes : []) {
    count += 1
    count += countTreeNodes(node.children)
  }
  return count
}

/**
 * 结构树可展开节点：pathKey 用下标路径（0.1.2）而不是物料 / BOM id，
 * 同一物料在多层重复出现时展开状态互不影响；depth 从 1 开始作为「展开到第几层」的口径。
 */
function collectExpandableNodes(nodes, parentKey, depth, result) {
  const list = Array.isArray(nodes) ? nodes : []
  list.forEach((node, index) => {
    const pathKey = parentKey ? parentKey + '.' + index : String(index)
    const children = Array.isArray(node.children) ? node.children : []
    if (!children.length) return
    result.push({ key: pathKey, depth })
    collectExpandableNodes(children, pathKey, depth + 1, result)
  })
  return result
}

function expandableNodesOf(children) {
  return collectExpandableNodes(children, '', 1, [])
}

/** 展开到指定层数：depth 小于层数的可展开节点加入展开集合，例如 2 表示展开第一层子件。 */
function expandKeysToLayer(children, layer) {
  const keys = new Set()
  for (const item of expandableNodesOf(children)) {
    if (item.depth < layer) keys.add(item.key)
  }
  return keys
}

function BomTreeNode(props) {
  const { node, depth, pathKey, openKeys, onToggle, onPreview } = props || {}
  const children = Array.isArray(node.children) ? node.children : []
  const hasChildren = children.length > 0
  const open = openKeys.has(pathKey)
  const drawing = drawingOfNode(node)
  const sourceLabel = node.source_bom_version
    ? '来源 ' + (node.source_bom_code || 'BOM') + ' v' + node.source_bom_version
    : ''
  return (
    <div>
      <div className="erp-tree-row" style={{ paddingLeft: 8 }}
        title={(node.code || '') + ' ' + (node.name || '') + (node.material_spec ? ' · ' + node.material_spec : '')}>
        <span className="erp-tree-toggle">
          {hasChildren ? (
            <IconButton icon={open ? 'chevron-down' : 'chevron-right'} size={12}
              label={(open ? '收起 ' : '展开 ') + (node.material_code || node.code || '')}
              onClick={() => onToggle(pathKey)} />
          ) : <span aria-hidden="true" style={{ display: 'inline-block', width: 4, height: 4, borderRadius: 2, background: 'var(--line-strong)', margin: '0 6px' }} />}
        </span>
        <span className="erp-strong">{node.code || node.material_code}</span>
        <span className="erp-muted">{node.name || node.material_name}</span>
        {node.version ? (
          <span title={node.bom_id ? '子件启用 BOM 版本 · 生效区间 ' + effectiveRangeText(node) : '该子件的启用 BOM 在基准日未生效'}>
            <Badge tone="neutral">BOM v{node.version}</Badge>
          </span>
        ) : null}
        <Badge tone={node.has_bom ? 'accent' : 'neutral'}>{node.has_bom ? '自制' : '采购'}</Badge>
        {node.cycle ? <Badge tone="danger">循环</Badge> : null}
        {node.truncated ? <Badge tone="amber">已截断</Badge> : null}
        <DrawingBadge drawing={drawing} onPreview={onPreview} />
        {sourceLabel ? <span className="erp-small erp-muted" title="该用料行来自的 BOM 版本">{sourceLabel}</span> : null}
        <span style={{ flex: 1 }} />
        <span className="erp-tree-num">用量 {qty(node.qty)} {node.unit || ''}</span>
        <span className="erp-tree-num">累计 {qty(node.total_qty)}</span>
      </div>
      {hasChildren && open ? (
        <div style={{ position: 'relative' }}>
          {children.map((child, index) => {
            const childKey = pathKey + '.' + index
            const last = index === children.length - 1
            return (
              <div key={childKey} style={{ position: 'relative', paddingLeft: 20 }}>
                {/* 连接线：竖线贯穿非末尾子节点，短横线指向当前节点，形成树状层级 */}
                <span aria-hidden="true" style={{
                  position: 'absolute', left: 9, top: 0, bottom: last ? '50%' : 0, width: 1, background: 'var(--line-strong)',
                }} />
                <span aria-hidden="true" style={{
                  position: 'absolute', left: 9, top: '50%', width: 11, height: 1, background: 'var(--line-strong)',
                }} />
                <BomTreeNode node={child} depth={depth + 1} pathKey={childKey}
                  openKeys={openKeys} onToggle={onToggle} onPreview={onPreview} />
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function BomTreeContent(props) {
  const { query, rootRow, onPreview } = props || {}
  const data = query.data
  const children = data && Array.isArray(data.children) ? data.children : []
  const dataKey = data ? String(data.as_of) + '|' + (data.row && data.row.id) + '|' + data.depth : ''
  const [openKeys, setOpenKeys] = useState(() => new Set())
  const [layerInput, setLayerInput] = useState('2')
  useEffect(() => {
    if (!data) return
    setOpenKeys(expandKeysToLayer(Array.isArray(data.children) ? data.children : [], 2))
    setLayerInput('2')
  }, [dataKey])
  if (query.error) return <ErrorBlock error={query.error} onRetry={() => query.reload()} />
  if (query.loading && !query.data) return <div className="erp-loading"><span className="erp-spinner" />正在展开 BOM 结构…</div>
  if (!data) return <div className="erp-table-empty"><b>请选择要展开的 BOM</b><span>结构树只读，按启用 BOM 逐级展开直接子件。</span></div>
  const root = rootRow || data.row || null
  const cycles = Array.isArray(data.cycles) ? data.cycles : []
  const warnings = Array.isArray(data.warnings) ? data.warnings : []
  const nodeCount = countTreeNodes(children)
  const expandable = expandableNodesOf(children)
  const bomDocuments = Array.isArray(data.documents) ? data.documents : []
  const docSummary = data.document_summary || null
  const toggle = (key) => setOpenKeys((prev) => {
    const next = new Set(prev)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    return next
  })
  const expandAll = () => setOpenKeys(new Set(expandable.map((item) => item.key)))
  const collapseAll = () => setOpenKeys(new Set())
  const expandToLayer = () => {
    const layer = Math.max(1, Math.min(20, Number(layerInput) || 1))
    setLayerInput(String(layer))
    setOpenKeys(expandKeysToLayer(children, layer))
  }
  return (
    <div>
      {warnings.length ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="alert-triangle" size={14} />
          <div style={{ display: 'grid', gap: 4 }}>
            {warnings.map((item, index) => <span key={index}>{item}</span>)}
          </div>
        </div>
      ) : null}
      {cycles.length ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
          <Icon name="alert-triangle" size={14} />
          <span>检测到 {cycles.length} 处循环引用（{cycles.map((item) => item.code || item.bom_id).join('、')}），循环节点不再继续展开；请检查 BOM 用料是否成环。</span>
        </div>
      ) : null}
      <div className="erp-row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <Button size="xs" icon="chevron-down" onClick={expandAll} disabled={!expandable.length}>展开全部</Button>
        <Button size="xs" icon="chevron-right" onClick={collapseAll} disabled={!openKeys.size}>收起全部</Button>
        <span className="erp-small erp-muted">展开到</span>
        <div style={{ width: 66 }}>
          <Input type="number" size="sm" min="1" max="20" value={layerInput}
            onChange={(event) => setLayerInput(event.target.value)} ariaLabel="展开到层数" />
        </div>
        <span className="erp-small erp-muted">层</span>
        <Button size="xs" onClick={expandToLayer}>应用</Button>
        <span style={{ flex: 1 }} />
        <span className="erp-small erp-muted">可展开 {expandable.length} 个节点 · 当前展开 {openKeys.size} 个</span>
      </div>
      <div className="erp-tree">
        {root ? (
          <div className="erp-tree-row" style={{ paddingLeft: 6, background: 'var(--surface-muted)', cursor: 'default' }}>
            <span className="erp-tree-toggle" />
            <span className="erp-strong">{root.code}</span>
            <span className="erp-muted">{root.name}</span>
            <Badge tone="neutral">版本 {root.bom_version || root.version || 'A'}</Badge>
            <EffectiveBadge row={root} />
            <StatusBadge status={root.status} />
            {bomDocuments.length ? (
              <span title={bomDocuments.map((item) => item.code + ' v' + item.version).join('、')}>
                <Badge tone="sky"><Icon name="file-text" size={11} />{' '}BOM 图纸 {bomDocuments.length}</Badge>
              </span>
            ) : null}
            <span style={{ flex: 1 }} />
            <span className="erp-tree-num">产出 {qty(root.qty)} · 直接子件 {children.length} 项</span>
          </div>
        ) : null}
        {children.length ? children.map((child, index) => (
          <div key={index} style={{ position: 'relative', paddingLeft: 20 }}>
            <span aria-hidden="true" style={{ position: 'absolute', left: 9, top: 0, bottom: '50%', width: 1, background: 'var(--line-strong)' }} />
            <span aria-hidden="true" style={{ position: 'absolute', left: 9, top: '50%', width: 11, height: 1, background: 'var(--line-strong)' }} />
            <BomTreeNode node={child} depth={1} pathKey={String(index)} openKeys={openKeys}
              onToggle={toggle} onPreview={onPreview} />
          </div>
        )) : (
          <div className="erp-small erp-muted" style={{ padding: '14px 8px' }}>该 BOM 还没有用料明细，或全部子件都没有基准日生效的启用 BOM。</div>
        )}
      </div>
      <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
        基准日 {data.as_of}；根 BOM 生效区间 {effectiveRangeText(root)}，版本 v{root && (root.bom_version || root.version) || '—'}。
        展开 {nodeCount} 个用料节点，深度上限 {data.depth}；子件只展开基准日生效且生效日期最新的启用 BOM，
        草稿、停用、未生效与已失效版本不进入结构。
        {docSummary ? ' 图纸绑定：' + docSummary.with_document + ' / ' + docSummary.nodes + ' 个用料节点已绑定图纸，BOM 级图纸 ' +
          docSummary.bom_documents + ' 份' + (docSummary.without_document ? '，' + docSummary.without_document + ' 个节点未绑定' : '') + '。' : ''}
      </div>
    </div>
  )
}

export default function BomsPage() {
  const { toast, confirm, navigate } = useErp()
  const guard = usePeriodGuard()
  // BOM 属于主数据，不受会计期间结账限制（宿主 saveBom / deleteBom 也不校验期间），
  // 因此只按写权限、BOM 状态、工单引用与生效状态判断操作可见性。
  const { allow, canWrite } = useActionGate({})
  const lookups = useLookups({ materials: true })

  const [view, setView] = useState('list')
  const [keyword, setKeyword] = useState('')
  const search = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const listQuery = useQuery('/production/boms', { q: search, status, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const pageLines = rows.reduce((sum, row) => sum + Number(row.line_count || 0), 0)
  const avgCost = rows.length ? rows.reduce((sum, row) => sum + Number(row.unit_cost || 0), 0) / rows.length : 0

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [detailId, setDetailId] = useState(0)
  useFocusDetail('boms', setDetailId)
  const detailQuery = useQuery('/production/boms/' + detailId, {}, { enabled: detailId > 0 })

  // 图纸选择：用料编辑抽屉打开时加载图纸列表，只保留未作废图纸并按物料分组供行内过滤
  const [previewDrawing, setPreviewDrawing] = useState(null)
  const drawingsQuery = useQuery('/plm/documents', { docType: 'drawing', pageSize: 500 }, { enabled: formOpen })
  const drawings = useMemo(() => {
    const rows = (drawingsQuery.data && Array.isArray(drawingsQuery.data.rows)) ? drawingsQuery.data.rows : []
    return rows.filter((row) => row.status !== 'obsolete')
  }, [drawingsQuery.data])
  const drawingsByMaterial = useMemo(() => {
    const map = {}
    for (const doc of drawings) {
      const key = doc.material_id === null || doc.material_id === undefined ? '' : String(doc.material_id)
      if (!map[key]) map[key] = []
      map[key].push(doc)
    }
    return map
  }, [drawings])

  const [versionBom, setVersionBom] = useState(null)
  const [versionPicked, setVersionPicked] = useState([])
  const versionQuery = useQuery('/production/boms/' + (versionBom ? versionBom.id : 0) + '/versions', {},
    { enabled: Boolean(versionBom) })
  const [compareOpen, setCompareOpen] = useState(false)
  const [compareState, setCompareState] = useState({ loading: false, error: null, data: null })
  const [rollbackVersionId, setRollbackVersionId] = useState(0)

  const [treeDrawerId, setTreeDrawerId] = useState(0)
  const [treeDrawerDepth, setTreeDrawerDepth] = useState('10')
  const [treeDrawerAsOf, setTreeDrawerAsOf] = useState(today())
  const treeDrawerQuery = useQuery('/production/boms/' + treeDrawerId + '/tree',
    { depth: treeDrawerDepth, asOf: treeDrawerAsOf }, { enabled: treeDrawerId > 0 })

  const [treeBomId, setTreeBomId] = useState('')
  const [treeDepth, setTreeDepth] = useState('10')
  const [treeAsOf, setTreeAsOf] = useState(today())
  const allBomsQuery = useQuery('/production/boms', { status: 'active', pageSize: 500 }, { enabled: view === 'tree' })
  const allBoms = (allBomsQuery.data && Array.isArray(allBomsQuery.data.rows)) ? allBomsQuery.data.rows : []
  const bomOptions = useMemo(() => allBoms.map((row) => ({
    value: String(row.id),
    label: row.code + ' · ' + (row.name || '') + ' · v' + (row.version || 'A'),
  })), [allBoms])
  const treeQuery = useQuery('/production/boms/' + treeBomId + '/tree',
    { depth: treeDepth, asOf: treeAsOf }, { enabled: view === 'tree' && Number(treeBomId) > 0 })

  useEffect(() => {
    if (view !== 'tree' || treeBomId || !allBoms.length) return
    setTreeBomId(String(allBoms[0].id))
  }, [view, treeBomId, allBoms])

  const [whereMaterialId, setWhereMaterialId] = useState('')
  const [whereMulti, setWhereMulti] = useState(true)
  const [whereSubmitted, setWhereSubmitted] = useState(false)
  const [whereAsOf, setWhereAsOf] = useState(today())
  const whereQuery = useQuery('/production/boms/where-used',
    { materialId: whereMaterialId, multi: whereMulti ? '1' : '', asOf: whereAsOf },
    { enabled: Boolean(whereMaterialId) && whereSubmitted })

  const [whereDrawerRow, setWhereDrawerRow] = useState(null)
  const drawerWhereQuery = useQuery('/production/boms/where-used',
    { materialId: whereDrawerRow && whereDrawerRow.material_id ? whereDrawerRow.material_id : '', multi: '1', asOf: whereAsOf },
    { enabled: Boolean(whereDrawerRow && whereDrawerRow.material_id) })

  const finished = useMemo(() => lookups.materials.filter((row) => row.category === '成品'), [lookups.materials])
  const materialFilterOptions = useMemo(() => materialOptionsOf(lookups.materials), [lookups.materials])

  const changeFilter = (setter) => (value) => { setter(value); setPage(1) }

  const runWhereUsed = () => {
    if (!whereMaterialId) { toast('请选择要反查的物料', 'warning'); return }
    if (!whereSubmitted) setWhereSubmitted(true)
    else whereQuery.reload()
  }

  const openCreate = () => {
    setForm({
      id: 0, code: '', name: '', material_id: '', version: 'A', qty: '1', status: 'active', remark: '',
      effective_from: '', effective_to: '',
      lines: [newLine({ price: '', unit_cost: '', scrap_rate: '0', operation_seq: '' })],
    })
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setFormError('')
  }

  const openEdit = (row, lines) => {
    setForm({
      id: row.id,
      code: row.code || '',
      name: row.name || '',
      material_id: String(row.material_id || ''),
      version: row.version || 'A',
      qty: row.qty,
      status: row.status || 'active',
      effective_from: row.effective_from || '',
      effective_to: row.effective_to || '',
      remark: row.remark || '',
      lines: recalcBomLines((lines || []).map((line) => newLine({
        material_id: String(line.material_id), qty: line.qty, scrap_rate: line.scrap_rate, unit_cost: line.unit_cost,
        operation_seq: Number(line.operation_seq) > 0 ? String(line.operation_seq) : '',
        document_id: line.document_id ? String(line.document_id) : '',
      }))),
    })
    setDetailId(0)
    setFormError('')
    setFormOpen(true)
  }

  const changeProduct = (value) => {
    if (!form) return
    const next = lookups.materials.find((row) => String(row.id) === String(value)) || null
    const current = lookups.materials.find((row) => String(row.id) === String(form.material_id)) || null
    const autoName = !form.name || (current && form.name === current.name + ' BOM')
    setForm({ ...form, material_id: value, name: autoName && next ? next.name + ' BOM' : form.name })
  }

  /** 用料行图纸更新：按行 key 定位，增删行后不会按 index 更新错行。 */
  const updateLineDocument = (lineKey, documentId) => {
    setForm((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        lines: (prev.lines || []).map((line) => (line.key === lineKey ? { ...line, document_id: documentId } : line)),
      }
    })
  }

  // 图纸列插在单位成本之前：按用料物料过滤，已绑定但物料不匹配的历史图纸仍保留在选项中
  const lineColumns = useMemo(() => {
    const columns = LINE_COLUMNS.slice()
    const at = columns.findIndex((column) => column.key === 'unit_cost')
    columns.splice(at < 0 ? columns.length : at, 0, {
      kind: 'calc', key: 'document_id', title: '图纸', width: 230,
      render: (line) => (
        <DocumentLineSelect
          line={line}
          drawings={drawingsByMaterial[line.material_id ? String(line.material_id) : ''] || []}
          onChange={updateLineDocument}
        />
      ),
    })
    return columns
  }, [drawingsByMaterial])

  const lines = (form && form.lines) || []
  const lineCost = sumOf(lines, 'amount')
  const outputQty = Number(form && form.qty) || 1
  const unitCost = outputQty > 0 ? lineCost / outputQty : 0

  const save = async () => {
    if (!form.material_id) { setFormError('请选择 BOM 产出的成品物料。'); return }
    if (!(Number(form.qty) > 0)) { setFormError('BOM 产出数量必须大于零。'); return }
    if (form.effective_from && form.effective_to && form.effective_from > form.effective_to) {
      setFormError('生效日期不能晚于失效日期。')
      return
    }
    const validLines = lines.filter((line) => line.material_id)
    if (!validLines.length) { setFormError('至少需要一行 BOM 用料明细。'); return }
    if (validLines.some((line) => !(Number(line.qty) > 0))) { setFormError('用料数量必须大于零。'); return }
    const badSeqIndex = validLines.findIndex((line) => parseOperationSeq(line.operation_seq) === null)
    if (badSeqIndex >= 0) {
      setFormError('第 ' + (badSeqIndex + 1) + ' 行工序号必须是非负整数；留空表示通用工序。')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        name: form.name || undefined,
        version: form.version || 'A',
        material_id: Number(form.material_id),
        qty: Number(form.qty),
        status: form.status || 'active',
        effective_from: form.effective_from || '',
        effective_to: form.effective_to || '',
        remark: form.remark || undefined,
        lines: validLines.map((line) => ({
          material_id: Number(line.material_id),
          qty: Number(line.qty),
          scrap_rate: Number(line.scrap_rate) || 0,
          unit_cost: Number(line.unit_cost) || 0,
          operation_seq: parseOperationSeq(line.operation_seq),
          document_id: line.document_id ? Number(line.document_id) : null,
        })),
      }
      if (form.code) payload.code = form.code
      if (form.id) payload.id = form.id
      const result = await api.post('/production/boms', payload)
      toast((form.id ? 'BOM 已保存' : 'BOM 已创建') + (result && result.row ? '：' + result.row.code : ''), 'success')
      setFormOpen(false)
      setForm(null)
      listQuery.reload()
    } catch (error) {
      setFormError(error.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const removeBom = async (row) => {
    const ok = await confirm({
      title: '删除物料清单',
      description: '确定删除 BOM「' + (row.code || '') + ' · ' + (row.name || '') + '」吗？已被生产工单引用的 BOM 不能删除。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await api.del('/production/boms/' + row.id)
      toast('BOM 已删除', 'success')
      setDetailId(0)
      setTreeDrawerId(0)
      listQuery.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  const openVersionHistory = (row) => {
    setVersionBom(row || null)
    setVersionPicked([])
    setCompareOpen(false)
    setCompareState({ loading: false, error: null, data: null })
  }

  const closeVersionHistory = () => {
    setVersionBom(null)
    setVersionPicked([])
    setCompareOpen(false)
    setCompareState({ loading: false, error: null, data: null })
    setRollbackVersionId(0)
  }

  const toggleVersionPick = (versionId) => {
    const key = Number(versionId)
    if (versionPicked.includes(key)) {
      setVersionPicked(versionPicked.filter((item) => item !== key))
      return
    }
    if (versionPicked.length >= 2) {
      toast('最多选择两个版本进行对比，请先取消已选版本。', 'warning')
      return
    }
    setVersionPicked([...versionPicked, key])
  }

  const runVersionCompare = async () => {
    if (!versionBom) { toast('请先打开 BOM 的版本历史', 'warning'); return }
    if (versionPicked.length !== 2) { toast('请勾选两个版本后再对比', 'warning'); return }
    setCompareOpen(true)
    setCompareState({ loading: true, error: null, data: null })
    try {
      const data = await api.get('/production/boms/' + versionBom.id + '/versions/compare',
        { from: versionPicked[0], to: versionPicked[1] })
      setCompareState({ loading: false, error: null, data })
    } catch (error) {
      setCompareState({ loading: false, error: error.message || '版本对比失败', data: null })
    }
  }

  // 回滚：确认后用历史快照覆盖当前 BOM；成功后刷新版本列表、BOM 列表与已打开的详情
  const runRollbackVersion = async (row) => {
    if (!versionBom) { toast('请先打开 BOM 的版本历史', 'warning'); return }
    const sourceVersion = row.version || '—'
    const ok = await confirm({
      title: '回滚 BOM 版本',
      description: '将用版本 v' + sourceVersion + '（' + dateTime(row.created_at) + '）的头与明细快照覆盖当前 BOM「' +
        (versionBom.code || '') + ' · ' + (versionBom.name || '') + '」：版本、产出物料、数量、状态、成本、' +
        '生效区间、审批人与备注按快照恢复，用料明细整体重建。历史版本全部保留，并新增一条「回滚到版本 v' +
        sourceVersion + '」快照。是否继续？',
      confirmText: '回滚并生成快照',
      danger: true,
    })
    if (!ok) return
    setRollbackVersionId(Number(row.id))
    try {
      const result = await api.post('/production/boms/' + versionBom.id + '/versions/' + row.id + '/rollback')
      const restoredVersion = result && result.rollback && result.rollback.version ? result.rollback.version : sourceVersion
      toast('已回滚到版本 v' + restoredVersion +
        (result && result.rollback_id ? '，新增快照 #' + result.rollback_id : ''), 'success')
      versionQuery.reload()
      listQuery.reload()
      if (detailId > 0) detailQuery.reload()
    } catch (error) {
      toast(error.message || '回滚失败', 'danger')
    } finally {
      setRollbackVersionId(0)
    }
  }

  // 批量删除复用单条删除接口：逐张执行并汇总失败项，被工单引用的 BOM 会保留并提示。
  const batchRemove = async (rowsToRun) => {
    const ok = await confirm({
      title: '批量删除物料清单',
      description: '将删除选中的 ' + rowsToRun.length + ' 个可删 BOM（未被生产工单引用）；被引用 BOM 不纳入批量删除。删除后不可恢复。',
      confirmText: '批量删除',
      danger: true,
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await api.del('/production/boms/' + row.id)
        success += 1
      } catch (error) {
        failures.push((row.code || row.name || 'BOM') + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量删除完成 ' + success + ' 个 BOM' + (failures.length ? '，失败 ' + failures.length + ' 个' : '') : '批量删除失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    listQuery.reload()
    return true
  }

  const batchActions = (selectedRows, helpers) => {
    // 批量只纳入可删 BOM：无写权限或已被生产工单引用的行不进入批量删除
    const list = (Array.isArray(selectedRows) ? selectedRows : [])
      .filter((row) => allow({ when: (item) => !bomReferenced(item) }, row))
    if (!list.length) return []
    return [{ key: 'delete', label: '批量删除 (' + list.length + ')', danger: true, onClick: async () => { if (await batchRemove(list)) helpers.clear() } }]
  }

  const exportCsv = () => {
    if (!rows.length) { toast('当前筛选没有可导出的 BOM', 'warning'); return }
    downloadCsv('物料清单-' + guard.currentPeriod + '.csv',
      ['BOM 编码', 'BOM 名称', '成品编码', '成品名称', '版本', '状态', '生效状态', '生效日期', '失效日期', '产出数量', '用料行数', '单位材料成本'],
      rows.map((row) => [
        row.code, row.name, row.material_code || '', row.material_name || '', row.version,
        row.status === 'active' ? '启用' : '停用', row.effective_label || '', row.effective_from || '',
        row.effective_to || '', row.qty, row.line_count || 0, row.unit_cost,
      ]))
    toast('已导出 ' + rows.length + ' 个 BOM', 'success')
  }

  const columns = [
    { key: 'code', title: 'BOM 编码', width: 120, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: 'BOM 名称', width: 150, render: (row) => row.name },
    { key: 'product', title: '产出成品', width: 165, render: (row) => <span><span className="erp-strong">{row.material_code}</span> {row.material_name}</span> },
    { key: 'version', title: '版本', width: 54, render: (row) => <Badge tone="neutral">{row.version || 'A'}</Badge> },
    { key: 'effective_status', title: '生效状态', width: 78, render: (row) => <span title={effectiveRangeText(row)}><EffectiveBadge row={row} /></span> },
    { key: 'effective_range', title: '生效区间', width: 150, optional: true, render: (row) => <span title={effectiveRangeText(row)}>{effectiveRangeText(row)}</span> },
    { key: 'qty', title: '产出数量', width: 90, align: 'right', optional: true, render: (row) => qty(row.qty) },
    { key: 'line_count', title: '用料行数', width: 86, align: 'right', optional: true, render: (row) => row.line_count || 0 },
    { key: 'unit_cost', title: '单位材料成本', width: 106, align: 'right', render: (row) => <b className="erp-num">{money(row.unit_cost)}</b> },
    { key: 'cost', title: 'BOM 总成本', width: 116, align: 'right', optional: true, render: (row) => money(row.cost) },
    { key: 'status', title: '状态', width: 66, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 150, sticky: 'right',
      render: (row) => {
        const items = [
          { key: 'view', label: '查看详情', onClick: () => setDetailId(row.id) },
          { key: 'tree', label: '多级结构', onClick: () => setTreeDrawerId(row.id) },
          { key: 'where-used', label: '反查用途', onClick: () => setWhereDrawerRow(row) },
        ]
        // 删除仅在具备写权限且未被生产工单引用时显示；被引用 BOM 的只读说明见详情
        if (allow({ when: (item) => !bomReferenced(item) }, row)) {
          items.push({ key: 'delete', label: '删除 BOM', danger: true, onClick: () => removeBom(row) })
        }
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ]

  const detail = detailQuery.data
  const detailRow = detail && detail.row ? detail.row : null
  const detailLines = detail && Array.isArray(detail.lines) ? detail.lines : []
  const detailDocuments = (detail && Array.isArray(detail.documents)) ? detail.documents : []
  const detailDocumentSummary = (detail && detail.document_summary) ? detail.document_summary : null
  const detailColumns = useMemo(() => detailColumnsOf(setPreviewDrawing), [])
  const bomDocumentColumns = useMemo(() => bomDocumentColumnsOf(setPreviewDrawing), [])

  const whereRows = (whereQuery.data && Array.isArray(whereQuery.data.rows)) ? whereQuery.data.rows : []
  const whereWarnings = (whereQuery.data && Array.isArray(whereQuery.data.warnings)) ? whereQuery.data.warnings : []
  const drawerWhereRows = (drawerWhereQuery.data && Array.isArray(drawerWhereQuery.data.rows)) ? drawerWhereQuery.data.rows : []
  const drawerWhereWarnings = (drawerWhereQuery.data && Array.isArray(drawerWhereQuery.data.warnings)) ? drawerWhereQuery.data.warnings : []

  const versionRows = (versionQuery.data && Array.isArray(versionQuery.data.rows)) ? versionQuery.data.rows : []
  const versionColumns = [
    {
      key: 'pick', title: '对比', width: 56,
      render: (row) => (
        <span onClick={(event) => event.stopPropagation()}>
          <Checkbox checked={versionPicked.includes(Number(row.id))} onChange={() => toggleVersionPick(row.id)} />
        </span>
      ),
    },
    {
      key: 'version', title: '版本', width: 76,
      render: (row) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Badge tone={row.is_current ? 'accent' : 'neutral'}>{row.version || 'A'}</Badge>
          {row.is_current ? <span className="erp-small erp-muted">当前</span> : null}
        </span>
      ),
    },
    {
      key: 'effective', title: '生效区间', width: 186,
      render: (row) => {
        if (!row.effective_from && !row.effective_to) return <span className="erp-dim">未设置</span>
        return (row.effective_from ? date(row.effective_from) : '—') +
          (row.effective_to ? ' 至 ' + date(row.effective_to) : ' 起')
      },
    },
    { key: 'status', title: '状态', width: 76, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'line_count', title: '明细行数', width: 82, align: 'right', render: (row) => qty(row.line_count, 0) },
    {
      key: 'change_reason', title: '变更原因', width: 220,
      render: (row) => row.change_reason || <span className="erp-dim">—</span>,
    },
    { key: 'created_by', title: '操作人', width: 92, render: (row) => row.created_by || <span className="erp-dim">—</span> },
    { key: 'created_at', title: '记录时间', width: 138, render: (row) => dateTime(row.created_at) },
    {
      key: 'rollback', title: '操作', width: 132, sticky: 'right',
      render: (row) => {
        // 当前版本无需回滚，直接不显示回滚动作；历史版本还需具备写权限
        if (row.is_current) return <span className="erp-small erp-muted">当前版本</span>
        if (!allow({ when: (item) => !item.is_current }, row)) return <span className="erp-dim">—</span>
        return (
          <span onClick={(event) => event.stopPropagation()}>
            <RowActions items={[{
              key: 'rollback', label: '回滚', onClick: () => runRollbackVersion(row),
              disabled: rollbackVersionId === Number(row.id),
            }]} />
          </span>
        )
      },
    },
  ]
  const compareData = compareState.data

  return (
    <div>
      <PageHeader
        title="BOM 管理"
        subtitle={(guard.company.short_name || guard.company.name || '公司') +
          ' · BOM 即物料清单：按成品维护版本与生效区间，支持多级结构展开与反查用途，标准材料成本随用料行重算'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreate}>新建 BOM</Button> : null}
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs items={VIEW_TABS} value={view} onChange={setView} />
      </div>

      {view === 'list' ? (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
            <Kpi label="BOM 数量" value={listQuery.loading && !listQuery.data ? '—' : qty(total, 0)} icon="layers" foot={<span>筛选范围内物料清单</span>} />
            <Kpi label="本页用料行数" value={listQuery.loading && !listQuery.data ? '—' : qty(pageLines, 0)} icon="list" foot={<span>当前页 BOM 明细合计</span>} />
            <Kpi label="本页平均单位成本" value={listQuery.loading && !listQuery.data ? '—' : money(avgCost)} icon="calculator" tone="accent" foot={<span>按当前页 BOM 平均</span>} />
            <Kpi label="本页生效中" value={listQuery.loading && !listQuery.data ? '—' : qty(rows.filter((row) => row.effective_status === 'effective' || row.effective_status === 'unset').length, 0)} icon="check-circle" foot={<span>含未设置（按长期有效）</span>} />
          </div>

          <Toolbar
            left={(
              <>
                <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索 BOM 编码、名称或产出物料" />
                <Select value={status} onChange={(event) => changeFilter(setStatus)(event.target.value)} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
              </>
            )}
            right={(
              <>
                <span className="erp-small erp-muted">共 {total} 个</span>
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
              onRowClick={(row) => setDetailId(row.id)}
              batchActions={batchActions}
              footer={total > 0 ? <Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} /> : undefined}
              emptyTitle={search || status ? '没有匹配的物料清单' : '还没有物料清单'}
              emptyDescription="为成品维护 BOM 后才能下达生产工单并自动展开用料；行操作可直接查看多级结构与反查用途。"
              emptyAction={canWrite ? <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建 BOM</Button> : undefined}
            />
          )}
        </>
      ) : null}

      {view === 'tree' ? (
        <div className="erp-card" style={{ padding: '14px 16px' }}>
          <div className="erp-card-head">
            <span className="erp-card-title"><Icon name="layers" size={14} />BOM 多级结构</span>
            <span className="erp-card-extra">只读 · 按基准日生效版本逐级展开 · 深度上限 20</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <span className="erp-small erp-muted">BOM</span>
            <div style={{ width: 320 }}>
              <Select value={treeBomId} onChange={(event) => setTreeBomId(event.target.value)}
                options={bomOptions} placeholder={allBomsQuery.loading ? '正在读取 BOM…' : '请选择 BOM'} size="sm" />
            </div>
            <span className="erp-small erp-muted">展开深度</span>
            <div style={{ width: 82 }}>
              <Input type="number" size="sm" min="1" max="20" value={treeDepth}
                onChange={(event) => setTreeDepth(event.target.value)} ariaLabel="展开深度" />
            </div>
            <span className="erp-small erp-muted">生效基准日</span>
            <div style={{ width: 140 }}>
              <Input type="date" size="sm" value={treeAsOf}
                onChange={(event) => setTreeAsOf(event.target.value)} ariaLabel="生效基准日" />
            </div>
            <Button size="sm" icon="refresh" onClick={() => treeQuery.reload()} disabled={!treeBomId}>刷新</Button>
            <span style={{ flex: 1 }} />
            <span className="erp-small erp-muted">共 {allBoms.length} 个启用 BOM · 基准日缺省今天</span>
          </div>
          {treeBomId ? <BomTreeContent query={treeQuery} onPreview={setPreviewDrawing} /> : (
            <div className="erp-table-empty">
              <b>请选择要展开的 BOM</b>
              <span>结构树从成品向下展开直接子件；子件有基准日生效的启用 BOM 时继续递归，否则为物料叶子。</span>
            </div>
          )}
        </div>
      ) : null}

      {view === 'where-used' ? (
        <div className="erp-card" style={{ padding: '14px 16px' }}>
          <div className="erp-card-head">
            <span className="erp-card-title"><Icon name="search" size={14} />BOM 反查用途</span>
            <span className="erp-card-extra">只读 · 按基准日生效版本 · 可逐级追溯父 BOM · 循环数据去重</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <span className="erp-small erp-muted">物料</span>
            <div style={{ width: 300 }}>
              <MaterialSearchSelect materials={lookups.materials} value={whereMaterialId}
                onPick={(material) => { setWhereMaterialId(String(material.id)); setWhereSubmitted(false) }}
                placeholder="选择要反查的物料" size="sm" />
            </div>
            <Checkbox checked={whereMulti} onChange={setWhereMulti}>追溯多级父 BOM</Checkbox>
            <span className="erp-small erp-muted">生效基准日</span>
            <div style={{ width: 140 }}>
              <Input type="date" size="sm" value={whereAsOf}
                onChange={(event) => setWhereAsOf(event.target.value)} ariaLabel="生效基准日" />
            </div>
            <Button size="sm" icon="search" variant="primary" onClick={runWhereUsed} disabled={!whereMaterialId}>反查</Button>
            <Button size="sm" icon="refresh" onClick={() => whereQuery.reload()} disabled={!whereSubmitted}>刷新</Button>
            {whereSubmitted && whereQuery.data && whereQuery.data.material ? (
              <span className="erp-small erp-muted">
                物料 <b>{whereQuery.data.material.code}</b> {whereQuery.data.material.name} · 共 {whereQuery.data.total} 处使用
                · 基准日 {whereQuery.data.as_of || '—'}
              </span>
            ) : null}
          </div>
          {!whereSubmitted ? (
            <div className="erp-table-empty">
              <b>选择物料后点反查</b>
              <span>默认只查直接使用该物料的生效 BOM；勾选「追溯多级父 BOM」后沿成品物料向上找父 BOM。同一成品多个启用版本只认基准日生效且生效日期最新的一版。</span>
            </div>
          ) : whereQuery.error ? <ErrorBlock error={whereQuery.error} onRetry={() => whereQuery.reload()} /> : (
            <>
              {whereWarnings.length ? (
                <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
                  <Icon name="alert-triangle" size={14} />
                  <div style={{ display: 'grid', gap: 4 }}>
                    {whereWarnings.map((item, index) => <span key={index}>{item}</span>)}
                  </div>
                </div>
              ) : null}
              <DataTable dense rows={whereRows} rowKey={(row) => row.code + '-' + row.level + '-' + (row.parent_bom_id || '')}
                columns={WHERE_USED_COLUMNS} loading={whereQuery.loading} selectable={false} filterable={false}
                emptyTitle="该物料没有被任何生效 BOM 使用"
                emptyDescription="反查只读 bom_lines 实时数据，按基准日只认生效且生效日期最新的启用 BOM；未生效 / 已失效版本不参与。" />
            </>
          )}
        </div>
      ) : null}

      <Drawer
        open={formOpen}
        width="wide"
        title={form && form.id ? '编辑物料清单' : '新建物料清单'}
        subtitle="选择产出成品与版本，填写用料、损耗率与单位成本，单位材料成本按产出数量折算。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>{form && form.id ? '保存修改' : '创建 BOM'}</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            <FormGrid columns={3}>
              <Field label="产出成品" required>
                <MaterialSearchSelect materials={finished.length ? finished : lookups.materials} value={form.material_id}
                  onPick={(material) => changeProduct(material.id)} placeholder="请选择成品物料" />
              </Field>
              <Field label="BOM 名称"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="默认取成品名称 + BOM" /></Field>
              <Field label="版本"><Input value={form.version} onChange={(event) => setForm({ ...form, version: event.target.value })} placeholder="A" /></Field>
              <Field label="产出数量" required hint="每份 BOM 对应的成品数量"><Input type="number" value={form.qty} onChange={(event) => setForm({ ...form, qty: event.target.value })} inputMode="decimal" /></Field>
              <Field label="状态">
                <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
              </Field>
              <Field label="生效日期" hint="留空表示未设置，按长期有效处理">
                <Input type="date" value={form.effective_from} onChange={(event) => setForm({ ...form, effective_from: event.target.value })} />
              </Field>
              <Field label="失效日期" hint="留空表示长期有效；工单与缺料分析按日期判断版本">
                <Input type="date" value={form.effective_to} onChange={(event) => setForm({ ...form, effective_to: event.target.value })} />
              </Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="工艺说明" /></Field>
            </FormGrid>
            <div className="erp-small erp-muted" style={{ marginTop: 6 }}>
              当前生效状态（按今天 {today()}）：
              <b>{EFFECTIVE_LABELS[effectiveStatusOf(form.effective_from, form.effective_to, today())]}</b>
              。生产工单只在工单日期生效的版本上展开，缺料分析按分析基准日选择生效中且生效日期最新的启用 BOM。
            </div>
            <div className="erp-divider" />
            <div className="erp-row is-between">
              <div className="erp-small erp-strong">BOM 用料明细</div>
              <div className="erp-small erp-muted">损耗率按比例填写（3% 填 0.03）；工序号对应工单工序序号，留空表示通用工序，倒冲时可据此按工序筛选</div>
            </div>
            <LinesTable
              lines={lines}
              columns={lineColumns}
              materials={lookups.materials}
              addLabel="添加用料行"
              materialPatch={(material) => ({ unit_cost: material.purchase_price || '', scrap_rate: '0', document_id: '' })}
              addPatch={() => ({ unit_cost: '', scrap_rate: '0', operation_seq: '', document_id: '' })}
              onChange={(next) => setForm({ ...form, lines: recalcBomLines(next) })}
              footer={(
                <LinesTotal items={[
                  { label: 'BOM 总成本', value: money(lineCost) },
                  { label: '单位材料成本', value: money(unitCost) },
                ]} />
              )}
            />
          </>
        ) : null}
      </Drawer>

      <Drawer
        open={detailId > 0}
        width="wide"
        title={detailRow ? detailRow.code : 'BOM 详情'}
        subtitle={detailRow ? (detailRow.name || '') + ' · 版本 ' + (detailRow.version || 'A') + ' · ' + (detailRow.material_name || '') : '正在读取 BOM'}
        onClose={() => setDetailId(0)}
        footer={detailRow ? (
          <>
            <Button variant="ghost" onClick={() => setDetailId(0)}>关闭</Button>
            <Button icon="layers" onClick={() => { setTreeDrawerId(detailRow.id) }}>多级结构</Button>
            <Button icon="history" onClick={() => openVersionHistory(detailRow)}>版本历史</Button>
            <Button icon="search" onClick={() => setWhereDrawerRow(detailRow)}>反查用途</Button>
            {allow({ when: (item) => !bomReferenced(item) }, detailRow) ? (
              <Button icon="trash" variant="outline" onClick={() => removeBom(detailRow)}>删除</Button>
            ) : null}
            {allow({ when: (item) => bomEffectiveForWorkOrder(item) }, detailRow) ? (
              <Button icon="factory" onClick={() => { setDetailId(0); navigate('work-orders') }}>去下达工单</Button>
            ) : null}
            {allow({}, detailRow) ? (
              <Button icon="edit" variant="primary" onClick={() => openEdit(detailRow, detailLines)}>编辑 BOM</Button>
            ) : null}
          </>
        ) : null}
      >
        {detailQuery.error ? <ErrorBlock error={detailQuery.error} onRetry={() => detailQuery.reload()} /> : detailQuery.loading && !detailRow ? (
          <div className="erp-loading"><span className="erp-spinner" />正在读取 BOM…</div>
        ) : detailRow ? (
          <>
            {detailRow.status === 'inactive' ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>该 BOM 已停用：不参与生产工单选版与缺料分析，也不提供「去下达工单」；如需继续使用，请编辑 BOM 恢复启用。</span>
              </div>
            ) : null}
            {bomReferenced(detailRow) ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="info" size={14} />
                <span>该 BOM 已被 {bomWorkOrderRefCount(detailRow)} 张生产工单引用，不提供删除；如需停止使用，请编辑 BOM 将状态改为停用。</span>
              </div>
            ) : null}
            {detailRow.effective_status !== 'effective' && detailRow.effective_status !== 'unset' ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                <span>
                  该 BOM 按基准日 {detailRow.effective_as_of} {detailRow.effective_label}：
                  {detailRow.effective_status === 'future' ? ' 生效日期 ' + date(detailRow.effective_from) + ' 之前不会参与生产工单与缺料分析，也不显示「去下达工单」；到达生效日后自动恢复。' : ''}
                  {detailRow.effective_status === 'expired' ? ' 失效日期 ' + date(detailRow.effective_to) + ' 之后不再参与生产工单与缺料分析，也不显示「去下达工单」；如需继续使用，请在「编辑 BOM」中调整生效区间。' : ''}
                </span>
              </div>
            ) : null}
            {detailRow.effective_status === 'unset' ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="info" size={14} />
                <span>该 BOM 未设置生效日期，不显示「去下达工单」；请先编辑 BOM 补充生效日期（不晚于今天），再下达生产工单；同时便于工程变更按日期切换版本。</span>
              </div>
            ) : null}
            <DescriptionList items={[
              { label: 'BOM 编码', value: detailRow.code },
              { label: 'BOM 名称', value: detailRow.name },
              { label: '产出成品', value: (detailRow.material_code ? detailRow.material_code + ' · ' : '') + (detailRow.material_name || '—') },
              { label: '规格', value: detailRow.material_spec || '—' },
              { label: '版本', value: detailRow.version || 'A' },
              { label: '产出数量', value: qty(detailRow.qty) },
              { label: '状态', value: <StatusBadge status={detailRow.status} /> },
              { label: '生效状态', value: <EffectiveBadge row={detailRow} /> },
              { label: '生效区间', value: effectiveRangeText(detailRow) },
              { label: '生效基准日', value: detailRow.effective_as_of || '—' },
              { label: '审批人', value: detailRow.approved_by || '—' },
              { label: '审批时间', value: detailRow.approved_at ? dateTime(detailRow.approved_at) : '—' },
              { label: 'BOM 总成本', value: money(detailRow.cost) },
              { label: '单位材料成本', value: <b className="erp-num">{money(detailRow.unit_cost)}</b> },
              {
                label: '图纸绑定',
                value: detailDocumentSummary
                  ? detailDocumentSummary.line_bound + ' 行已绑定 / ' + detailDocumentSummary.line_missing + ' 行未绑定，BOM 级图纸 ' +
                    detailDocumentSummary.bom_documents + ' 份'
                  : '—',
              },
              { label: '备注', value: detailRow.remark || '—' },
            ]} />
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <div className="erp-small erp-strong">BOM 级关联图纸（{detailDocuments.length}）</div>
              <div className="erp-small erp-muted">图文档在「图文档」页关联本 BOM 后显示；用料行图纸在下方明细中维护</div>
            </div>
            {detailDocuments.length ? (
              <DataTable dense rows={detailDocuments} rowKey="id" columns={bomDocumentColumns} loading={false}
                selectable={false} filterable={false} />
            ) : (
              <div className="erp-small erp-muted" style={{ padding: '6px 0 10px' }}>
                还没有关联到本 BOM 的图纸；可到「图文档」页新建图纸并将「关联 BOM」选为本 BOM。
              </div>
            )}
            <div className="erp-divider" />
            <div className="erp-small erp-strong" style={{ marginBottom: 6 }}>用料明细（{detailLines.length} 行）</div>
            <DataTable dense rows={detailLines} rowKey="id" columns={detailColumns} loading={false}
              summary={[{ label: 'BOM 总成本', value: money(detailRow.cost) }]} />
          </>
        ) : <ErrorBlock error="未返回 BOM 数据" />}
      </Drawer>

      <Drawer
        open={treeDrawerId > 0}
        width="wide"
        title="BOM 多级结构"
        subtitle="只读：按启用 BOM 逐级展开，循环与超深节点会标记；修改 BOM 明细请用「编辑 BOM」。"
        onClose={() => setTreeDrawerId(0)}
        footer={<Button variant="ghost" onClick={() => setTreeDrawerId(0)}>关闭</Button>}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <span className="erp-small erp-muted">展开深度</span>
          <div style={{ width: 82 }}>
            <Input type="number" size="sm" min="1" max="20" value={treeDrawerDepth}
              onChange={(event) => setTreeDrawerDepth(event.target.value)} ariaLabel="展开深度" />
          </div>
          <span className="erp-small erp-muted">生效基准日</span>
          <div style={{ width: 140 }}>
            <Input type="date" size="sm" value={treeDrawerAsOf}
              onChange={(event) => setTreeDrawerAsOf(event.target.value)} ariaLabel="生效基准日" />
          </div>
          <Button size="xs" icon="refresh" onClick={() => treeDrawerQuery.reload()}>刷新</Button>
        </div>
        <BomTreeContent query={treeDrawerQuery} onPreview={setPreviewDrawing} />
      </Drawer>

      <Drawer
        open={Boolean(whereDrawerRow)}
        width="wide"
        title={whereDrawerRow ? '反查用途 · ' + whereDrawerRow.code : '反查用途'}
        subtitle={whereDrawerRow
          ? '成品「' + (whereDrawerRow.material_code || '') + ' ' + (whereDrawerRow.material_name || '') + '」被哪些直接 / 上级 BOM 使用'
          : ''}
        onClose={() => setWhereDrawerRow(null)}
        footer={<Button variant="ghost" onClick={() => setWhereDrawerRow(null)}>关闭</Button>}
      >
        {drawerWhereQuery.error ? <ErrorBlock error={drawerWhereQuery.error} onRetry={() => drawerWhereQuery.reload()} /> : (
          <>
            {drawerWhereWarnings.length ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
                <Icon name="alert-triangle" size={14} />
                <div style={{ display: 'grid', gap: 4 }}>
                  {drawerWhereWarnings.map((item, index) => <span key={index}>{item}</span>)}
                </div>
              </div>
            ) : null}
            <DataTable dense rows={drawerWhereRows} rowKey={(row) => row.code + '-' + row.level + '-' + (row.parent_bom_id || '')}
              columns={WHERE_USED_COLUMNS} loading={drawerWhereQuery.loading} selectable={false} filterable={false}
              emptyTitle="该成品物料没有被其他生效 BOM 使用"
              emptyDescription="反查按 bom_lines 实时计算，按基准日只认生效且生效日期最新的启用 BOM，多级模式沿成品物料向上追溯父 BOM。" />
          </>
        )}
      </Drawer>

      <Drawer
        open={Boolean(versionBom)}
        width="xl"
        title={versionBom ? '版本历史 · ' + versionBom.code : 'BOM 版本历史'}
        subtitle="BOM 新建 / 编辑保存 / 状态变更与工程变更应用后自动记录头与明细快照；历史版本（非当前版本）可回滚，勾选两个版本可对比差异。"
        onClose={closeVersionHistory}
        footer={(
          <>
            <Button variant="ghost" onClick={closeVersionHistory}>关闭</Button>
            <Button icon="refresh" onClick={() => versionQuery.reload()} disabled={versionQuery.loading}>刷新</Button>
            <Button icon="history" variant="primary" onClick={runVersionCompare} disabled={versionPicked.length !== 2}>
              对比选中版本（{versionPicked.length}/2）
            </Button>
          </>
        )}
      >
        <div className="erp-small erp-muted" style={{ marginBottom: 10 }}>
          版本快照只追加不修改，记录当时的头字段与用料明细；同一版本内容未变化时不会重复记录，
          内容变化会另记一条。「当前」为最近一次写入的快照，无需回滚；历史版本可回滚：
          按快照恢复 BOM 头与用料明细后追加一条「回滚到版本 vX」记录，历史版本与回滚前状态都保留。
        </div>
        {versionQuery.error ? <ErrorBlock error={versionQuery.error} onRetry={() => versionQuery.reload()} /> : (
          <DataTable
            dense
            rows={versionRows}
            rowKey="id"
            columns={versionColumns}
            loading={versionQuery.loading}
            selectable={false}
            filterable={false}
            emptyTitle="还没有版本记录"
            emptyDescription="新建或保存 BOM 后会写入第一条快照；旧账套首次打开版本历史时按当前 BOM 回填一条历史快照。"
          />
        )}
      </Drawer>

      <Modal
        open={compareOpen}
        size="xl"
        title={versionBom ? '版本对比 · ' + versionBom.code : 'BOM 版本对比'}
        onClose={() => setCompareOpen(false)}
        footer={<Button variant="ghost" onClick={() => setCompareOpen(false)}>关闭</Button>}
      >
        {compareState.loading ? (
          <div className="erp-loading"><span className="erp-spinner" />正在对比版本…</div>
        ) : compareState.error ? (
          <ErrorBlock error={compareState.error} onRetry={runVersionCompare} />
        ) : compareData ? (
          <BomCompareContent data={compareData} />
        ) : (
          <div className="erp-table-empty">
            <b>请选择两个版本</b>
            <span>勾选两条版本记录后点击「对比选中版本」，基准版本为第一个勾选的版本。</span>
          </div>
        )}
      </Modal>

      <DrawingPreviewModal drawing={previewDrawing} onClose={() => setPreviewDrawing(null)} />
    </div>
  )
}
