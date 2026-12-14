/**
 * 单据套打打印：销售订单 / 采购订单的 A4 / A5 套打纸面与打印设置。
 *
 * 数据只读 /sales/orders/:id 与 /purchase/orders/:id；纸面包含公司抬头、单据标题、
 * 表头信息、明细行（单价 / 税额可按设置隐藏）、金额合计与人民币大写、制单 / 审核 / 签收栏。
 * 打印样式全部以 .erp-doc-print 前缀限定，不写 body 全局样式；打印时临时隐藏工作台其余节点，
 * 打印结束（afterprint / 窗口重新获得焦点）立即恢复。
 */
import { useContext, useEffect, useRef, useState } from 'react'
import { ErpContext, useLocalState, useQuery } from './hooks.js'
import { Button, Checkbox, EmptyState, ErrorBlock, IconButton, LoadingBlock, Segmented } from './ui.jsx'
import { Icon } from './icons.jsx'
import { date, isNum, numOf, plain, qty, rmbUpper, statusLabel } from './format.js'

/** 支持套打的单据类型；类型之外的调用只给提示，不发请求。 */
const DOC_META = {
  sales_order: {
    label: '销售订单',
    title: '销 售 订 单',
    path: '/sales/orders/',
    partyLabel: '客户',
    partyKeys: ['customer_name', 'customer_short_name'],
    partyCodeKey: 'customer_code',
    extraDateKey: 'delivery_date',
    extraDateLabel: '交货日期',
    ownerKey: 'salesman',
    ownerLabel: '业务员',
  },
  purchase_order: {
    label: '采购订单',
    title: '采 购 订 单',
    path: '/purchase/orders/',
    partyLabel: '供应商',
    partyKeys: ['supplier_name', 'supplier_short_name'],
    partyCodeKey: 'supplier_code',
    extraDateKey: 'arrival_date',
    extraDateLabel: '到货日期',
    ownerKey: 'buyer',
    ownerLabel: '采购员',
  },
  sales_outbound: {
    label: '销售出库单', title: '销 售 出 库 单', path: '/sales/outbounds/',
    partyLabel: '客户', partyKeys: ['customer_name', 'customer_short_name'], partyCodeKey: 'customer_code',
    ownerKey: 'salesman', ownerLabel: '业务员', extraDateKey: '', extraDateLabel: '', showTax: false
  },
  sales_invoice: {
    label: '销售发票', title: '销 售 发 票', path: '/sales/invoices/',
    partyLabel: '客户', partyKeys: ['customer_name', 'customer_short_name'], partyCodeKey: 'customer_code',
    ownerKey: 'salesman', ownerLabel: '业务员', extraDateKey: '', extraDateLabel: '',
  },
  sales_return: {
    label: '销售退货单', title: '销 售 退 货 单', path: '/sales/returns/',
    partyLabel: '客户', partyKeys: ['customer_name', 'customer_short_name'], partyCodeKey: 'customer_code',
    ownerKey: 'salesman', ownerLabel: '业务员', extraDateKey: '', extraDateLabel: '', showTax: false
  },
  purchase_inbound: {
    label: '采购入库单', title: '采 购 入 库 单', path: '/purchase/inbounds/',
    partyLabel: '供应商', partyKeys: ['supplier_name', 'supplier_short_name'], partyCodeKey: 'supplier_code',
    ownerKey: 'buyer', ownerLabel: '采购员', extraDateKey: '', extraDateLabel: '', showTax: false
  },
  purchase_invoice: {
    label: '采购发票', title: '采 购 发 票', path: '/purchase/invoices/',
    partyLabel: '供应商', partyKeys: ['supplier_name', 'supplier_short_name'], partyCodeKey: 'supplier_code',
    ownerKey: 'buyer', ownerLabel: '采购员', extraDateKey: '', extraDateLabel: '',
  },
  purchase_return: {
    label: '采购退货单', title: '采 购 退 货 单', path: '/purchase/returns/',
    partyLabel: '供应商', partyKeys: ['supplier_name', 'supplier_short_name'], partyCodeKey: 'supplier_code',
    ownerKey: 'buyer', ownerLabel: '采购员', extraDateKey: '', extraDateLabel: '', showTax: false
  },
  receipt: {
    label: '收款单', title: '收 款 单', path: '/ar/receipts/', lineMode: 'allocation', linesKey: 'allocations',
    partyLabel: '客户', partyKeys: ['customer_name', 'customer_short_name'], partyCodeKey: 'customer_code',
    ownerKey: 'maker', ownerLabel: '经办人', extraDateKey: '', extraDateLabel: '', showTax: false, showPrice: false,
  },
  payment: {
    label: '付款单', title: '付 款 单', path: '/ap/payments/', lineMode: 'allocation', linesKey: 'allocations',
    partyLabel: '供应商', partyKeys: ['supplier_name', 'supplier_short_name'], partyCodeKey: 'supplier_code',
    ownerKey: 'maker', ownerLabel: '经办人', extraDateKey: '', extraDateLabel: '', showTax: false, showPrice: false,
  },
  inventory_bill: {
    label: '库存单据', title: '库 存 单 据', path: '/inventory/bills/', lineMode: 'inventory', linesKey: 'lines',
    partyLabel: '往来单位', partyKeys: ['partner_name'], ownerKey: 'created_by', ownerLabel: '经办人',
    extraDateKey: '', extraDateLabel: '', showTax: false, showPrice: false,
  },
  inventory_transfer: {
    label: '调拨单', title: '调 拨 单', path: '/inventory/transfers/', lineMode: 'transfer', linesKey: 'lines',
    extraDateKey: '', extraDateLabel: '', showTax: false, showPrice: false,
  },
  inventory_check: {
    label: '盘点单', title: '盘 点 单', path: '/inventory/checks/', lineMode: 'check', linesKey: 'lines',
    extraDateKey: '', extraDateLabel: '', showTax: false, showPrice: false,
  },
  work_order: {
    label: '生产工单', title: '生 产 工 单', path: '/production/work-orders/', lineMode: 'workorder', linesKey: 'materials',
    partyLabel: '产品', partyKeys: ['material_name'], partyCodeKey: 'material_code',
    extraDateKey: 'plan_end', extraDateLabel: '计划完工', ownerKey: 'workshop', ownerLabel: '车间',
    showTax: false, showPrice: false,
  },
}

const LINE_COLUMNS = {
  material: [
    { label: '行号', width: 34, center: true, value: (_line, index) => index + 1 },
    { label: '物料编码', width: '16%', value: (line) => line.material_code || line.code || '' },
    { label: '物料名称', value: (line) => line.material_name || line.name || '' },
    { label: '规格型号', width: '17%', value: (line) => line.material_spec || line.spec || '' },
    { label: '单位', width: 44, center: true, value: (line) => line.unit || '' },
    { label: '数量', width: 70, num: true, value: (line) => qty(line.qty) },
    { label: '单价', width: 84, num: true, price: true, value: (line) => plain(line.price) },
    { label: '金额', width: 96, num: true, price: true, value: (line) => plain(line.amount) },
    { label: '税率', width: 54, num: true, tax: true, value: (line) => (isNum(line.tax_rate) ? numOf(line.tax_rate) + '%' : '—') },
    { label: '税额', width: 88, num: true, tax: true, value: (line) => plain(line.tax_amount) },
    { label: '价税合计', width: 104, num: true, total: true, value: (line) => plain(line.total) },
  ],
  allocation: [
    { label: '行号', width: 34, center: true, value: (_line, index) => index + 1 },
    { label: '核销单据', value: (line) => line.receivable_number || line.payable_number || '' },
    { label: '单据日期', width: 110, value: (line) => date(line.receivable_date || line.payable_date) },
    { label: '核销金额', width: 120, num: true, value: (line) => plain(line.amount) },
    { label: '单据余额', width: 120, num: true, value: (line) => plain(line.receivable_balance || line.payable_balance) },
  ],
  inventory: [
    { label: '行号', width: 34, center: true, value: (_line, index) => index + 1 },
    { label: '物料编码', width: '16%', value: (line) => line.material_code || line.code || '' },
    { label: '物料名称', value: (line) => line.material_name || line.name || '' },
    { label: '规格型号', width: '18%', value: (line) => line.spec || '' },
    { label: '单位', width: 44, center: true, value: (line) => line.unit || '' },
    { label: '数量', width: 80, num: true, value: (line) => qty(line.qty) },
    { label: '单位成本', width: 100, num: true, value: (line) => plain(line.unit_cost) },
    { label: '金额', width: 110, num: true, value: (line) => plain(line.amount) },
  ],
  transfer: [
    { label: '行号', width: 34, center: true, value: (_line, index) => index + 1 },
    { label: '物料编码', width: '16%', value: (line) => line.material_code || line.code || '' },
    { label: '物料名称', value: (line) => line.material_name || line.name || '' },
    { label: '规格型号', width: '18%', value: (line) => line.spec || '' },
    { label: '单位', width: 44, center: true, value: (line) => line.unit || '' },
    { label: '数量', width: 80, num: true, value: (line) => qty(line.qty) },
    { label: '成本金额', width: 110, num: true, value: (line) => plain(line.cost_amount || line.amount) },
  ],
  check: [
    { label: '行号', width: 34, center: true, value: (_line, index) => index + 1 },
    { label: '物料编码', width: '16%', value: (line) => line.material_code || line.code || '' },
    { label: '物料名称', value: (line) => line.material_name || line.name || '' },
    { label: '规格型号', width: '18%', value: (line) => line.spec || '' },
    { label: '单位', width: 44, center: true, value: (line) => line.unit || '' },
    { label: '账面数量', width: 88, num: true, value: (line) => qty(line.book_qty) },
    { label: '实盘数量', width: 88, num: true, value: (line) => qty(line.actual_qty) },
    { label: '差异', width: 80, num: true, value: (line) => qty(line.diff_qty) },
    { label: '成本单价', width: 90, num: true, value: (line) => plain(line.cost_price || line.unit_cost) },
    { label: '差异金额', width: 100, num: true, value: (line) => plain(line.diff_amount || numOf(line.diff_qty) * numOf(line.unit_cost)) },
  ],
  workorder: [
    { label: '行号', width: 34, center: true, value: (_line, index) => index + 1 },
    { label: '物料编码', width: '16%', value: (line) => line.code || line.material_code || '' },
    { label: '物料名称', value: (line) => line.material_name || line.name || '' },
    { label: '规格型号', width: '18%', value: (line) => line.spec || '' },
    { label: '单位', width: 44, center: true, value: (line) => line.unit || '' },
    { label: '需求数量', width: 84, num: true, value: (line) => qty(line.required_qty) },
    { label: '已领数量', width: 84, num: true, value: (line) => qty(line.issued_qty) },
    { label: '未领数量', width: 84, num: true, value: (line) => qty(line.remaining_qty) },
    { label: '金额', width: 100, num: true, value: (line) => plain(line.amount) },
  ],
}

const SETTINGS_KEY = 'planb-erp.doc-print-settings'
const DEFAULT_SETTINGS = { paper: 'A4', showPrice: true, showTax: true, showSign: true }

const PAGE_STYLE = {
  A4: '@page { size: A4 portrait; margin: 12mm 14mm; }',
  A5: '@page { size: A5 portrait; margin: 8mm 9mm; }',
}

const BASE_STYLE = [
  '.erp-doc-print-mask { padding: 16px; }',
  '.erp-doc-print-dialog { width: 1000px; max-width: 100%; max-height: 94vh; display: flex; flex-direction: column;',
  '  background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow-lg); overflow: hidden; }',
  '.erp-doc-print-head { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--line); flex: 0 0 auto; }',
  '.erp-doc-print-head-main { flex: 1 1 auto; min-width: 0; }',
  '.erp-doc-print-head-title { font-size: 13.5px; font-weight: 600; }',
  '.erp-doc-print-head-sub { margin-top: 2px; font-size: 11.5px; color: var(--ink-3); }',
  '.erp-doc-print-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; padding: 0; }',
  '.erp-doc-print-state { padding: 22px; }',
  '.erp-doc-print-settings { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 16px; padding: 9px 16px;',
  '  border-bottom: 1px solid var(--line); background: var(--surface-muted); flex: 0 0 auto; }',
  '.erp-doc-print-settings-label { font-size: 11.5px; color: var(--ink-3); }',
  '.erp-doc-print-settings-hint { margin-left: auto; font-size: 10.5px; color: var(--ink-3); }',
  '.erp-doc-print-preview { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px; background: var(--surface-muted); }',
  '.erp-doc-print-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 11px 16px;',
  '  border-top: 1px solid var(--line); background: var(--surface-muted); flex: 0 0 auto; }',
  '.erp-doc-print-foot-hint { margin-right: auto; font-size: 11px; color: var(--ink-3); }',
  '.erp-doc-print-sheet { background: #fff; color: #111; box-sizing: border-box; margin: 0 auto; width: 210mm; min-height: 297mm;',
  '  padding: 12mm 14mm; border: 1px solid #e3e8ef; box-shadow: var(--shadow-md); font-size: 12px; line-height: 1.5; }',
  '.erp-doc-print-sheet.is-a5 { width: 148mm; min-height: 210mm; padding: 8mm 9mm; font-size: 10.5px; }',
  '.erp-doc-print-company { text-align: center; }',
  '.erp-doc-print-company-name { font-size: 1.4em; font-weight: 650; letter-spacing: 0.06em; }',
  '.erp-doc-print-company-sub { margin-top: 3px; font-size: 0.72em; color: #555; }',
  '.erp-doc-print-rule { margin: 8px 0 0; border: 0; border-top: 2px solid #111; }',
  '.erp-doc-print-title { margin: 12px 0; text-align: center; font-size: 1.55em; font-weight: 650; letter-spacing: 0.3em; }',
  '.erp-doc-print-meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 20px; margin-bottom: 10px; font-size: 0.88em; }',
  '.erp-doc-print-meta-item { display: flex; gap: 6px; min-width: 0; }',
  '.erp-doc-print-meta-label { flex: 0 0 auto; color: #555; }',
  '.erp-doc-print-meta-value { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
  '.erp-doc-print-table { width: 100%; border-collapse: collapse; font-size: 0.87em; }',
  '.erp-doc-print-table th, .erp-doc-print-table td { border: 1px solid #9aa4b2; padding: 3px 5px; vertical-align: middle; }',
  '.erp-doc-print-table th { background: #f2f4f7; font-weight: 600; text-align: center; white-space: nowrap; }',
  '.erp-doc-print-table td.is-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }',
  '.erp-doc-print-table td.is-center { text-align: center; }',
  '.erp-doc-print-table tbody tr { break-inside: avoid; }',
  '.erp-doc-print-lines-empty { text-align: center; color: #666; padding: 14px 0; }',
  '.erp-doc-print-totals { display: flex; justify-content: flex-end; margin-top: 7px; }',
  '.erp-doc-print-totals-box { width: 48%; min-width: 210px; font-size: 0.88em; }',
  '.erp-doc-print-total-row { display: flex; justify-content: space-between; gap: 16px; padding: 2px 0; }',
  '.erp-doc-print-total-row.is-strong { margin-top: 3px; border-top: 1px solid #9aa4b2; padding-top: 5px; font-weight: 650; }',
  '.erp-doc-print-upper { margin-top: 8px; border: 1px solid #9aa4b2; padding: 5px 8px; font-size: 0.88em; }',
  '.erp-doc-print-remark { margin-top: 8px; font-size: 0.82em; color: #333; }',
  '.erp-doc-print-sign { display: flex; justify-content: space-between; gap: 16px; margin-top: 24px; font-size: 0.88em; }',
  '.erp-doc-print-foot-note { display: flex; justify-content: space-between; gap: 16px; margin-top: 16px; padding-top: 6px;',
  '  border-top: 1px dashed #b6bfca; font-size: 0.7em; color: #666; }',
  '@media print {',
  '  .erp-doc-print-hidden { display: none !important; }',
  '  .erp-doc-print-mask { position: static !important; inset: auto !important; display: block !important; padding: 0 !important;',
  '    background: none !important; min-height: 0 !important; }',
  '  .erp-doc-print-dialog { width: auto !important; max-width: none !important; max-height: none !important; border: 0 !important;',
  '    border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; background: #fff !important; }',
  '  .erp-doc-print-chrome { display: none !important; }',
  '  .erp-doc-print-body { display: block !important; overflow: visible !important; }',
  '  .erp-doc-print-preview { overflow: visible !important; padding: 0 !important; background: #fff !important; }',
  '  .erp-doc-print-sheet { width: auto !important; min-height: auto !important; padding: 0 !important; border: 0 !important;',
  '    box-shadow: none !important; margin: 0 !important; font-size: 10.5px; }',
  '  .erp-doc-print-sheet.is-a5 { font-size: 9.5px; }',
  '  .erp-doc-print-sign { break-inside: avoid; }',
  '}',
].join('\n')

function styleTextOf(paper) {
  return BASE_STYLE + '\n' + (PAGE_STYLE[paper] || PAGE_STYLE.A4)
}

function metaOf(type) {
  return DOC_META[String(type || '')] || null
}

function partyNameOf(row, meta) {
  if (!row || !meta) return '—'
  for (const key of Array.isArray(meta.partyKeys) ? meta.partyKeys : []) {
    const value = row[key]
    if (value !== undefined && value !== null && String(value).trim()) return String(value)
  }
  return '—'
}

function sumOfLines(lines, key) {
  let total = 0
  for (const line of lines) total += numOf(line[key])
  return total
}

/** 表头金额优先用单据合计；缺失时按明细回算，保证纸面合计与明细一致。 */
function amountsOf(row, lines) {
  const net = isNum(row && row.amount) ? numOf(row.amount) : sumOfLines(lines, 'amount')
  const tax = isNum(row && row.tax_amount) ? numOf(row.tax_amount) : sumOfLines(lines, 'tax_amount')
  const total = isNum(row && row.total) ? numOf(row.total) : net + tax
  return { net, tax, total }
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function printTimeText() {
  const now = new Date()
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
    + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes())
}

function statusTextOf(status) {
  return status ? statusLabel(status) : '—'
}

/**
 * 打印期间隐藏工作台其他节点：从弹层向上逐层给兄弟节点加 .erp-doc-print-hidden，
 * 打印结束立即移除。这样无需在共享样式里写全局打印规则，也不改页面结构。
 */
function isolatePrintArea(mask) {
  if (!mask || typeof document === 'undefined') return function restoreNoop() { return undefined }
  const hidden = []
  let node = mask
  while (node && node.parentElement) {
    const parent = node.parentElement
    if (parent === document.documentElement) break
    for (const sibling of Array.from(parent.children)) {
      if (sibling === node) continue
      const tag = sibling.tagName
      if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'LINK') continue
      try {
        sibling.classList.add('erp-doc-print-hidden')
        hidden.push(sibling)
      } catch (error) {
        // 兄弟节点可能不是元素节点，忽略即可
      }
    }
    node = parent
  }
  return function restorePrintedNodes() {
    for (const element of hidden) {
      try { element.classList.remove('erp-doc-print-hidden') } catch (error) { /* 被卸载时忽略 */ }
    }
  }
}

export function DocumentPrintModal(props) {
  const { open, type, id, onClose } = props || {}
  const meta = metaOf(type)
  const hasId = id !== undefined && id !== null && id !== ''
  const erp = useContext(ErpContext) || {}
  const company = erp && erp.bootstrap && erp.bootstrap.company ? erp.bootstrap.company : {}
  const [saved, setSaved] = useLocalState(SETTINGS_KEY, DEFAULT_SETTINGS)
  const settings = { ...DEFAULT_SETTINGS, ...(saved && typeof saved === 'object' ? saved : {}) }
  const paper = settings.paper === 'A5' ? 'A5' : 'A4'
  const [printing, setPrinting] = useState(false)
  const [printError, setPrintError] = useState('')
  const maskRef = useRef(null)
  const restoreRef = useRef(null)

  const orderQuery = useQuery(
    meta ? meta.path + (hasId ? id : '') : '/sales/orders/',
    {},
    { enabled: Boolean(open && meta && hasId) },
  )
  const order = orderQuery.data && orderQuery.data.row && typeof orderQuery.data.row === 'object'
    ? orderQuery.data.row
    : null
  const lineKey = meta && meta.linesKey ? meta.linesKey : 'lines'
  const lines = orderQuery.data && Array.isArray(orderQuery.data[lineKey]) ? orderQuery.data[lineKey] : []
  const docNumber = order && order.number ? order.number : (hasId ? '#' + id : '')

  const updateSettings = (patch) => {
    setSaved({ ...settings, ...patch })
  }

  const finishPrint = () => {
    if (restoreRef.current) {
      restoreRef.current()
      restoreRef.current = null
    }
    setPrinting(false)
  }

  useEffect(() => {
    if (!open) {
      finishPrint()
      setPrintError('')
    }
    return undefined
  }, [open])

  useEffect(() => () => {
    if (restoreRef.current) {
      restoreRef.current()
      restoreRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape' && typeof onClose === 'function') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const handlePrint = () => {
    if (printing) return
    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      setPrintError('当前运行环境不支持打印，请改用导出或截图。')
      return
    }
    setPrintError('')
    setPrinting(true)
    restoreRef.current = isolatePrintArea(maskRef.current)
    let restored = false
    let timer = null
    const finish = () => {
      if (restored) return
      restored = true
      if (timer) clearTimeout(timer)
      window.removeEventListener('afterprint', finish)
      window.removeEventListener('focus', onFocus)
      finishPrint()
    }
    const onFocus = () => {
      // 部分 Electron 版本不会触发 afterprint，窗口重新获得焦点后兜底恢复。
      setTimeout(finish, 1200)
    }
    timer = setTimeout(finish, 60000)
    window.addEventListener('afterprint', finish)
    window.addEventListener('focus', onFocus)
    try {
      window.print()
    } catch (error) {
      finish()
      setPrintError(error && error.message ? error.message : '浏览器阻止了打印，请检查系统打印设置。')
    }
  }

  if (!open) return null

  const close = () => { if (typeof onClose === 'function') onClose() }
  const titlePrefix = meta ? meta.label : '单据'
  const headLabel = meta && meta.label === '库存单据' && order && order.type_name
    ? order.type_name + (String(order.type_name).endsWith('单') ? '' : '单')
    : titlePrefix
  const headTitle = '套打打印 · ' + headLabel + (docNumber ? ' ' + docNumber : '')

  let body = null
  if (!meta) {
    body = (
      <div className="erp-doc-print-state">
        <EmptyState
          icon="printer"
          title="暂不支持该单据套打"
          description="当前套打模板支持销售/采购订单、出入库、发票、退货、收付款、库存单据与生产工单；其他单据可在对应页面导出或直接打印列表。"
          action={<Button size="sm" onClick={close}>关闭</Button>}
        />
      </div>
    )
  } else if (!hasId) {
    body = (
      <div className="erp-doc-print-state">
        <EmptyState
          icon="file-text"
          title="缺少单据编号"
          description="套打需要单据 id，请从列表行或详情抽屉重新打开打印。"
          action={<Button size="sm" onClick={close}>关闭</Button>}
        />
      </div>
    )
  } else if (orderQuery.error) {
    body = (
      <div className="erp-doc-print-state">
        <ErrorBlock error={orderQuery.error} title="读取单据失败" onRetry={() => orderQuery.reload()} />
      </div>
    )
  } else if (orderQuery.loading && !order) {
    body = (
      <div className="erp-doc-print-state">
        <LoadingBlock label={'正在读取' + titlePrefix + '…'} rows={5} />
      </div>
    )
  } else if (!order) {
    body = (
      <div className="erp-doc-print-state">
        <EmptyState
          icon="inbox"
          title="没有可打印的单据"
          description="宿主未返回该单据的数据；请刷新重试，或确认单据是否已被删除。"
          action={<Button size="sm" icon="refresh" onClick={() => orderQuery.reload()}>刷新重试</Button>}
        />
      </div>
    )
  } else {
    const amounts = amountsOf(order, lines)
    const partyName = partyNameOf(order, meta)
    const partyCode = order[meta.partyCodeKey] ? String(order[meta.partyCodeKey]) : ''
    const extraDate = meta.extraDateKey && order[meta.extraDateKey] ? date(order[meta.extraDateKey]) : ''
    const owner = (meta.ownerKey && order[meta.ownerKey]) ? String(order[meta.ownerKey]) : (order.maker || order.created_by || order.operator || '')
    const metaItems = [
      { label: '单据编号', value: docNumber || '—' },
      { label: '单据日期', value: date(order.date) },
    ]
    if (meta.partyLabel && partyName && partyName !== '—') metaItems.push({ label: meta.partyLabel, value: partyName + (partyCode ? '（' + partyCode + '）' : '') })
    if (meta.extraDateKey && extraDate) metaItems.push({ label: meta.extraDateLabel || '日期', value: extraDate })
    if (meta.ownerKey && owner) metaItems.push({ label: meta.ownerLabel || '经办人', value: owner })
    if (order.from_warehouse_name) metaItems.push({ label: '调出仓库', value: order.from_warehouse_name })
    if (order.to_warehouse_name) metaItems.push({ label: '调入仓库', value: order.to_warehouse_name })
    if (order.warehouse_name) metaItems.push({ label: '仓库', value: order.warehouse_name })
    if (order.type_name) metaItems.push({ label: '单据类型', value: order.type_name })
    const bankAccountText = order.bank_account || order.bank_account_name || order.account_name || order.account_no || ''
    if (bankAccountText) metaItems.push({ label: '银行账户', value: String(bankAccountText) })
    if (order.currency) metaItems.push({ label: '币别', value: order.currency })
    metaItems.push({ label: '单据状态', value: statusTextOf(order.status) })
    const companyName = company.invoice_title || company.name || company.short_name || '本公司'
    const companySub = [
      company.address ? String(company.address) : '',
      company.phone ? '电话 ' + String(company.phone) : '',
      company.tax_no ? '纳税人识别号 ' + String(company.tax_no) : '',
    ].filter(Boolean).join(' · ')
    const bankText = [
      company.bank_name ? '开户行 ' + String(company.bank_name) : '',
      company.bank_account ? '账号 ' + String(company.bank_account) : '',
    ].filter(Boolean).join(' · ')
    const supportsPrice = meta.showPrice !== false
    const supportsTax = meta.showTax !== false
    const showPrice = supportsPrice && Boolean(settings.showPrice)
    const showTax = supportsTax && Boolean(settings.showTax)
    const showSign = Boolean(settings.showSign)
    const lineMode = meta.lineMode || 'material'
    const lineColumns = (LINE_COLUMNS[lineMode] || LINE_COLUMNS.material)
      .filter((column) => (column.price ? supportsPrice : true) && (column.tax ? supportsTax : true) && (column.total ? supportsTax : true))
    const materialAmount = lines.reduce((sum, line) => {
      if (isNum(line.amount)) return sum + numOf(line.amount)
      if (isNum(line.cost_amount)) return sum + numOf(line.cost_amount)
      return sum + numOf(line.required_qty) * numOf(line.unit_cost)
    }, 0)
    const checkDiffAmount = lineMode === 'check' ? lines.reduce((sum, line) => sum + numOf(line.diff_amount), 0) : 0
    const isTaxDoc = supportsTax
    const totalLabel = isTaxDoc ? '价税合计' : '金额合计'
    const totalAmount = isTaxDoc ? amounts.total : (amounts.total || (lineMode === 'check' ? checkDiffAmount : materialAmount))
    const docTitle = meta.label === '库存单据' && order.type_name ? order.type_name + (String(order.type_name).endsWith('单') ? '' : '单') : meta.title
    body = (
      <>
        <div className="erp-doc-print-settings erp-doc-print-chrome">
          <span className="erp-doc-print-settings-label">纸张</span>
          <Segmented
            options={[{ value: 'A4', label: 'A4' }, { value: 'A5', label: 'A5' }]}
            value={paper}
            onChange={(value) => updateSettings({ paper: value })}
          />
          {supportsPrice ? <Checkbox checked={showPrice} onChange={(checked) => updateSettings({ showPrice: checked })}>显示单价</Checkbox> : null}
          {supportsTax ? <Checkbox checked={showTax} onChange={(checked) => updateSettings({ showTax: checked })}>显示税额</Checkbox> : null}
          <Checkbox checked={showSign} onChange={(checked) => updateSettings({ showSign: checked })}>显示签章栏</Checkbox>
          <span className="erp-doc-print-settings-hint">打印时自动隐藏工作台其余区域，只输出本纸面</span>
        </div>
        <div className="erp-doc-print-preview">
          <div className={'erp-doc-print-sheet' + (paper === 'A5' ? ' is-a5' : '')}>
            <div className="erp-doc-print-company">
              <div className="erp-doc-print-company-name">{companyName}</div>
              {companySub ? <div className="erp-doc-print-company-sub">{companySub}</div> : null}
              <hr className="erp-doc-print-rule" />
            </div>
            <div className="erp-doc-print-title">{docTitle}</div>
            <div className="erp-doc-print-meta">
              {metaItems.map((item) => (
                <div className="erp-doc-print-meta-item" key={item.label}>
                  <span className="erp-doc-print-meta-label">{item.label}：</span>
                  <span className="erp-doc-print-meta-value">{item.value}</span>
                </div>
              ))}
            </div>
            <table className="erp-doc-print-table">
              <thead>
                <tr>
                  {lineColumns.map((column) => (
                    <th key={column.label} style={column.width ? { width: column.width } : undefined}>{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.length ? lines.map((line, index) => (
                  <tr key={line.id === undefined || line.id === null ? index : line.id}>
                    {lineColumns.map((column) => (
                      <td key={column.label} className={column.center ? 'is-center' : column.num ? 'is-num' : ''}>
                        {column.value(line, index)}
                      </td>
                    ))}
                  </tr>
                )) : (
                  <tr>
                    <td className="erp-doc-print-lines-empty" colSpan={lineColumns.length}>
                      该单据没有可套打的明细行。
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="erp-doc-print-totals">
              <div className="erp-doc-print-totals-box">
                {isTaxDoc && showPrice ? (
                  <div className="erp-doc-print-total-row">
                    <span>不含税金额</span>
                    <span>{plain(amounts.net)}</span>
                  </div>
                ) : null}
                {isTaxDoc && showTax ? (
                  <div className="erp-doc-print-total-row">
                    <span>税额</span>
                    <span>{plain(amounts.tax)}</span>
                  </div>
                ) : null}
                <div className="erp-doc-print-total-row is-strong">
                  <span>{totalLabel}</span>
                  <span>{plain(totalAmount)}</span>
                </div>
              </div>
            </div>
            <div className="erp-doc-print-upper">{totalLabel}（大写）：{rmbUpper(totalAmount)}</div>
            {order.remark ? <div className="erp-doc-print-remark">备注：{String(order.remark)}</div> : null}
            {showSign ? (
              <div className="erp-doc-print-sign">
                <span>制单：________________</span>
                <span>审核：________________</span>
                <span>签收：________________</span>
                <span>日期：________________</span>
              </div>
            ) : null}
            <div className="erp-doc-print-foot-note">
              <span>{bankText || '—'}</span>
              <span>打印时间：{printTimeText()}</span>
            </div>
          </div>
        </div>
      </>
    )
  }

  const canPrint = Boolean(meta && hasId && order && !orderQuery.error)
  return (
    <div
      className="erp-mask erp-doc-print-mask"
      ref={maskRef}
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <style>{styleTextOf(paper)}</style>
      <div className="erp-modal is-xl erp-doc-print-dialog" role="dialog" aria-modal="true" aria-label="单据套打打印">
        <div className="erp-doc-print-head erp-doc-print-chrome">
          <div className="erp-doc-print-head-main">
            <div className="erp-doc-print-head-title">{headTitle}</div>
            <div className="erp-doc-print-head-sub">
              {meta ? 'A4 / A5 套打版式 · 支持显示单价、税额与签章栏设置' : '套打模板暂不支持该单据类型'}
            </div>
          </div>
          <IconButton icon="x" label="关闭打印预览" onClick={close} />
        </div>
        <div className="erp-modal-body erp-doc-print-body">{body}</div>
        <div className="erp-doc-print-foot erp-doc-print-chrome">
          <span className="erp-doc-print-foot-hint">
            <Icon name="info" size={12} />{' '}
            打印对话框中选择对应纸张；勾选「背景图形」可保留表头底色
          </span>
          <Button variant="ghost" onClick={close}>关闭</Button>
          <Button
            icon="printer"
            variant="primary"
            busy={printing}
            disabled={!canPrint}
            onClick={handlePrint}
          >打印</Button>
        </div>
      </div>
      {printError ? (
        <div className="erp-doc-print-chrome" style={{
          position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 130,
          background: 'var(--danger)', color: '#fff', borderRadius: 8, padding: '8px 14px', fontSize: 12,
          boxShadow: 'var(--shadow-lg)',
        }}>{printError}</div>
      ) : null}
    </div>
  )
}

export default DocumentPrintModal
