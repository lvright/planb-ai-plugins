import { useEffect, useRef } from 'react'

/**
 * 单据详情深链：跨页面点击关联 / 上下游 / 追溯单据时，记录目标页面与单据 id，
 * 目标页面挂载（或已挂载时收到事件）后直接打开详情抽屉；不再停留在列表。
 * 未接入详情的页面由 DataTable 降级为按编号筛选（仅兼容旧的非详情深链）。
 */
export const DOCUMENT_PAGE_MAP = {
  material: 'materials',
  bom: 'boms',
  work_order: 'work-orders',
  mes_report: 'mes-report',
  mes_quality_event: 'mes-quality',
  quality_event: 'mes-quality',
  quality_inspection: 'inspections',
  inspection: 'inspections',
  mes_shipment: 'mes-fulfillment',
  shipment: 'mes-fulfillment',
  sales_order: 'sales-orders',
  sales_quotation: 'sales-quotations',
  sales_contract: 'sales-contracts',
  sales_delivery: 'sales-deliveries',
  sales_outbound: 'sales-outbounds',
  sales_invoice: 'sales-invoices',
  sales_return: 'sales-returns',
  purchase_order: 'purchase-orders',
  purchase_requisition: 'purchase-requisitions',
  purchase_inquiry: 'purchase-inquiries',
  purchase_inbound: 'purchase-inbounds',
  purchase_invoice: 'purchase-invoices',
  purchase_return: 'purchase-returns',
  receivable: 'receivables',
  payable: 'payables',
  receipt: 'receipts',
  payment: 'payments',
  voucher: 'vouchers',
  rnd_project: 'rnd-projects',
  plm_document: 'plm-documents',
  document: 'plm-documents',
  engineering_change: 'engineering-changes',
  change: 'engineering-changes',
}

export const ENTITY_FOCUS_KEY = 'planb-erp.focus'
const FOCUS_EVENT = 'planb-erp:focus'
const FOCUS_TTL = 60000

export function pageOfDocumentType(type) {
  return DOCUMENT_PAGE_MAP[String(type || '')] || ''
}

export function setEntityFocus(entry) {
  if (!entry || !entry.page || !entry.id) return false
  if (typeof window === 'undefined') return false
  const focus = { ...entry, detail: true, at: Date.now() }
  try {
    window.sessionStorage.setItem(ENTITY_FOCUS_KEY, JSON.stringify(focus))
  } catch (error) {
    return false
  }
  // 目标页面已挂载（如从当前页跳同类型单据）时，由事件通知其立即打开详情；未挂载则由挂载后的消费兜底
  try {
    window.dispatchEvent(new CustomEvent(FOCUS_EVENT, { detail: focus }))
  } catch (error) { /* 自定义事件不可用时仍依赖挂载消费 */ }
  return true
}

export function readEntityFocus() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(ENTITY_FOCUS_KEY)
    const focus = raw ? JSON.parse(raw) : null
    if (!focus || !focus.page || !focus.id) return null
    if (Date.now() - (Number(focus.at) || 0) > FOCUS_TTL) return null
    return focus
  } catch (error) {
    return null
  }
}

export function clearEntityFocus() {
  if (typeof window === 'undefined') return
  try { window.sessionStorage.removeItem(ENTITY_FOCUS_KEY) } catch (error) { /* 忽略存储失败 */ }
}

export function consumeEntityFocus(page) {
  const focus = readEntityFocus()
  if (!focus) return null
  if (page && String(focus.page) !== String(page)) return null
  clearEntityFocus()
  return focus
}

/**
 * 页面挂载后消费一次深链；open(id, focus) 通常是 setDetailId / 打开详情抽屉。
 * 同时监听运行中的深链事件，同一页面内跳转（或目标页已挂载）也能直接打开详情。
 */
export function useFocusDetail(page, open) {
  const openRef = useRef(open)
  openRef.current = open
  useEffect(() => {
    const apply = () => {
      const focus = consumeEntityFocus(page)
      if (!focus) return
      const id = Number(focus.id)
      if (Number.isFinite(id) && id > 0 && typeof openRef.current === 'function') openRef.current(id, focus)
    }
    apply()
    const onFocus = () => apply()
    window.addEventListener(FOCUS_EVENT, onFocus)
    return () => window.removeEventListener(FOCUS_EVENT, onFocus)
  }, [page])
}

/** 统一深链入口：按单据类型映射页面，写入一次性详情定位后跳转；未登记类型返回 false。 */
export function openDocumentDetail(type, id, number, navigate, options = {}) {
  const page = options.page || pageOfDocumentType(type)
  if (!page || !id || typeof navigate !== 'function') return false
  setEntityFocus({ page, type, number: number || '', id })
  navigate(page)
  return true
}
