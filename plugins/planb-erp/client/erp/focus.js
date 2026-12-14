import { useEffect } from 'react'

/**
 * 单据详情深链：跨页面点击关联单据时，记录目标页面/单据 id，
 * 目标页面挂载后直接打开详情抽屉；未接入详情的列表由 DataTable 降级为按编号筛选。
 */
export const DOCUMENT_PAGE_MAP = {
  material: 'materials', bom: 'boms', work_order: 'work-orders', mes_report: 'mes-report',
  mes_quality_event: 'mes-quality', quality_inspection: 'inspections', inspection: 'inspections',
  mes_shipment: 'mes-fulfillment', shipment: 'mes-fulfillment',
  sales_order: 'sales-orders', purchase_order: 'purchase-orders',
  sales_outbound: 'sales-outbounds', purchase_inbound: 'purchase-inbounds',
  sales_invoice: 'sales-invoices', purchase_invoice: 'purchase-invoices',
  sales_return: 'sales-returns', purchase_return: 'purchase-returns',
  receivable: 'receivables', payable: 'payables', receipt: 'receipts', payment: 'payments', voucher: 'vouchers',
}

export const ENTITY_FOCUS_KEY = 'planb-erp.focus'
const FOCUS_TTL = 60000

export function setEntityFocus(entry) {
  if (!entry || !entry.page || !entry.id) return false
  try {
    window.sessionStorage.setItem(ENTITY_FOCUS_KEY, JSON.stringify({ ...entry, detail: true, at: Date.now() }))
    return true
  } catch (error) {
    return false
  }
}

export function readEntityFocus() {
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
  try { window.sessionStorage.removeItem(ENTITY_FOCUS_KEY) } catch (error) { /* 忽略存储失败 */ }
}

export function consumeEntityFocus(page) {
  const focus = readEntityFocus()
  if (!focus) return null
  if (page && String(focus.page) !== String(page)) return null
  clearEntityFocus()
  return focus
}

/** 页面挂载后消费一次深链；open(id) 通常是 setDetailId。 */
export function useFocusDetail(page, open) {
  useEffect(() => {
    const focus = consumeEntityFocus(page)
    if (!focus) return
    const id = Number(focus.id)
    if (Number.isFinite(id) && id > 0 && typeof open === 'function') open(id)
  }, [])
}

export function openDocumentDetail(type, id, number, navigate) {
  const page = DOCUMENT_PAGE_MAP[String(type || '')]
  if (!page || !id || typeof navigate !== 'function') return false
  setEntityFocus({ page, type, id, number: number || '' })
  navigate(page)
  return true
}
