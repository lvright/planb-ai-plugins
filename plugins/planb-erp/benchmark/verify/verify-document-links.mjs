#!/usr/bin/env node
/**
 * 单据深链验收：上下查 / 追溯点击上下游单据应直接打开目标页详情抽屉，而不是停在列表。
 * 校验统一映射、事件 + 挂载双通道消费、所有目标页接入、写入方统一走 openDocumentDetail。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const read = (relative) => fs.readFileSync(path.join(PLUGIN, relative), 'utf8')
let passed = 0
let failed = 0
const failures = []
const expect = (label, condition, detail) => {
  if (condition) { passed += 1; console.log('  ✓ ' + label + (detail ? '  ' + detail : '')) }
  else { failed += 1; failures.push(label); console.log('  ✗ ' + label + (detail ? '  ' + detail : '')) }
}

const focusSource = read('client/erp/focus.js')
const mapBlock = (focusSource.match(/export const DOCUMENT_PAGE_MAP = \{([\s\S]*?)\n\}/) || [])[1] || ''
const mapped = new Set(Array.from(mapBlock.matchAll(/([a-z_]+):\s*'([^']+)'/g)).map((match) => match[1]))

console.log('\n[1] 统一单据映射')
expect('深链映射覆盖上下游 / 追溯全部单据类型', [
  'material', 'bom', 'work_order', 'mes_report', 'mes_quality_event', 'quality_event', 'quality_inspection', 'inspection',
  'mes_shipment', 'shipment', 'sales_order', 'sales_quotation', 'sales_contract', 'sales_delivery', 'sales_outbound',
  'sales_invoice', 'sales_return', 'purchase_order', 'purchase_requisition', 'purchase_inbound', 'purchase_invoice',
  'purchase_return', 'receivable', 'payable', 'receipt', 'payment', 'voucher', 'rnd_project', 'document', 'change',
].every((type) => mapped.has(type)), mapped.size + ' 种')
const traceable = (read('host/services/trace.js').match(/const TRACEABLE_TYPES = \[([\s\S]*?)\]/) || [])[1] || ''
const traceableTypes = Array.from(traceable.matchAll(/'([a-z_]+)'/g)).map((match) => match[1])
const unmappedTrace = traceableTypes.filter((type) => !mapped.has(type))
expect('条码 / 工作台追溯的所有可追溯类型都有详情落点', unmappedTrace.length === 0, traceableTypes.length + ' 种' + (unmappedTrace.length ? '，缺 ' + unmappedTrace.join(',') : ''))
expect('上下查链路单据类型全部有落点', ['sales_quotation', 'sales_contract', 'work_order', 'sales_delivery', 'sales_outbound', 'sales_invoice', 'receivable', 'receipt', 'sales_return', 'purchase_requisition', 'purchase_inbound', 'purchase_invoice', 'payable', 'payment', 'purchase_return'].every((type) => mapped.has(type)))
expect('R&D 流程与图文档 / 工程变更 / 物料均有落点', ['rnd_project', 'document', 'change', 'material', 'bom'].every((type) => mapped.has(type)))

console.log('\n[2] 深链写入与消费')
expect('深链统一标记 detail=true 并写入 sessionStorage', focusSource.includes('detail: true') && focusSource.includes('ENTITY_FOCUS_KEY') && focusSource.includes('sessionStorage.setItem'))
expect('写入时同步派发事件，当前页 / 已挂载目标页也能立即打开详情', focusSource.includes('CustomEvent(FOCUS_EVENT') && focusSource.includes('window.addEventListener(FOCUS_EVENT, onFocus)'))
expect('useFocusDetail 挂载消费 + 事件续消费，open 通过 ref 保持最新', focusSource.includes('consumeEntityFocus(page)') && focusSource.includes('openRef.current = open'))
expect('openDocumentDetail 统一按类型映射并导航', focusSource.includes('export function openDocumentDetail') && focusSource.includes('pageOfDocumentType(type)') && focusSource.includes('setEntityFocus({ page, type, number: number || \'\', id })'))
expect('深链工具不写 document.body', !focusSource.includes('document.body'))

console.log('\n[3] 各入口不再跳到列表')
const docFlow = read('client/erp/doc-flow.jsx')
const orderFlow = read('client/erp/pages/supply/order-flow.jsx')
const dashboard = read('client/erp/pages/dashboard.jsx')
const barcode = read('client/erp/pages/supply/barcode-trace.jsx')
const mrp = read('client/erp/pages/production/mrp-orders.jsx')
const materialDocs = read('client/erp/pages/production/material-docs.jsx')
const rnd = read('client/erp/pages/production/rnd-projects.jsx')
expect('联查抽屉复用统一映射并走 openDocumentDetail', docFlow.includes('DOCUMENT_PAGE_MAP') && docFlow.includes('const DOC_PAGES = DOCUMENT_PAGE_MAP') && docFlow.includes('openDocumentDetail(docType, docId, payload.number, navigate'))
expect('订单流程页复用统一映射并走 openDocumentDetail', orderFlow.includes('const DOC_PAGE = DOCUMENT_PAGE_MAP') && orderFlow.includes('openDocumentDetail(type, id, number, navigate)') && !orderFlow.includes('const DOC_PAGE = {'))
expect('工作台追溯拓扑按统一映射跳转详情', dashboard.includes('openDocumentDetail(node.type, node.id, node.number, navigate') && dashboard.includes('pageOfDocumentType') && !dashboard.includes('const TRACE_PAGE_MAP'))
expect('条码追溯已正确导入映射 / 导航并保留 navigate', barcode.includes("import { DOCUMENT_PAGE_MAP, openDocumentDetail } from '../../focus.js'") &&
  barcode.includes('const { bootstrap, toast, navigate } = useErp()') && barcode.includes('openDocumentDetail(relatedTypeOf(doc), relatedIdOf(doc), doc.number, navigate)'))
expect('MRP 关联单据深链到工单 / 采购申请详情', mrp.includes("openDocumentDetail('work_order', row.work_order_id") && mrp.includes("openDocumentDetail('purchase_requisition', row.requisition_id"))
expect('材料单据与研发项目关联单据走统一深链', materialDocs.includes('openDocumentDetail(kind, id, number, navigate)') && rnd.includes('openDocumentDetail(doc.route_type, doc.id, doc.number, navigate'))

console.log('\n[4] 目标页面均消费深链并打开详情')
const hookChecks = [
  ['materials', 'client/erp/pages/basedata/entity-page.jsx', 'useFocusDetail(entity,'],
  ['sales-quotations', 'client/erp/pages/supply/sales-quotations.jsx', "useFocusDetail('sales-quotations'"],
  ['purchase-inquiries', 'client/erp/pages/supply/purchase-inquiries.jsx', "useFocusDetail('purchase-inquiries'"],
  ['plm-documents', 'client/erp/pages/production/plm-documents.jsx', "useFocusDetail('plm-documents'"],
  ['engineering-changes', 'client/erp/pages/production/engineering-changes.jsx', "useFocusDetail('engineering-changes'"],
  ['rnd-projects', 'client/erp/pages/production/rnd-projects.jsx', "useFocusDetail('rnd-projects'"],
  ['mes-report', 'client/erp/pages/mes/report.jsx', "useFocusDetail('mes-report'"],
  ['mes-quality', 'client/erp/pages/mes/quality.jsx', "useFocusDetail('mes-quality'"],
  ['mes-fulfillment', 'client/erp/pages/mes/fulfillment.jsx', "useFocusDetail('mes-fulfillment'"],
  ['sales-orders', 'client/erp/pages/supply/sales-orders.jsx', "useFocusDetail('sales-orders'"],
  ['purchase-orders', 'client/erp/pages/supply/purchase-orders.jsx', "useFocusDetail('purchase-orders'"],
  ['sales-contracts', 'client/erp/pages/supply/sales-contracts.jsx', "useFocusDetail('sales-contracts'"],
  ['sales-deliveries', 'client/erp/pages/supply/sales-deliveries.jsx', "useFocusDetail('sales-deliveries'"],
  ['sales-outbounds', 'client/erp/pages/supply/sales-outbounds.jsx', "useFocusDetail('sales-outbounds'"],
  ['sales-invoices', 'client/erp/pages/supply/sales-invoices.jsx', "useFocusDetail('sales-invoices'"],
  ['purchase-requisitions', 'client/erp/pages/supply/purchase-requisitions.jsx', "useFocusDetail('purchase-requisitions'"],
  ['purchase-inbounds', 'client/erp/pages/supply/purchase-inbounds.jsx', "useFocusDetail('purchase-inbounds'"],
  ['purchase-invoices', 'client/erp/pages/supply/purchase-invoices.jsx', "useFocusDetail('purchase-invoices'"],
  ['work-orders', 'client/erp/pages/production/work-orders.jsx', "useFocusDetail('work-orders'"],
  ['inspections', 'client/erp/pages/production/inspections.jsx', "useFocusDetail('inspections'"],
  ['boms', 'client/erp/pages/production/boms.jsx', "useFocusDetail('boms'"],
  ['vouchers', 'client/erp/pages/finance/vouchers.jsx', "useFocusDetail('vouchers'"],
]
const missingHooks = hookChecks.filter(([, file, token]) => !read(file).includes(token))
expect('销售 / 采购 / 生产 / 财务 / 基础资料 / MES 目标页均已接入详情深链', missingHooks.length === 0, hookChecks.length + ' 个页面' + (missingHooks.length ? '，缺 ' + missingHooks.map(([page]) => page).join(',') : ''))
const allJsx = []
function walk(dir) {
  for (const entry of fs.readdirSync(path.join(PLUGIN, 'client/erp', dir), { withFileTypes: true })) {
    if (entry.isDirectory()) walk(path.join(dir, entry.name))
    else if (entry.name.endsWith('.jsx')) allJsx.push(path.join(dir, entry.name))
  }
}
walk('pages')
const hookedPages = allJsx.filter((file) => read('client/erp/' + file).includes('useFocusDetail('))
expect('深链消费已覆盖 25+ 页面', hookedPages.length >= 25, hookedPages.length + ' 个页面')
expect('MES 报工 / 质量事件 / 发货记录提供只读详情抽屉承接追溯', read('client/erp/pages/mes/report.jsx').includes("'报工单 '") &&
  read('client/erp/pages/mes/quality.jsx').includes("'质量事件 '") && read('client/erp/pages/mes/fulfillment.jsx').includes("'发货记录 '"))
expect('物料追溯落点复用基础资料编辑抽屉并支持按主键补取', read('client/erp/pages/basedata/entity-page.jsx').includes("api.get('/basedata/' + apiEntity + '/' + encodeURIComponent(String(focusTarget)))"))

console.log('')
if (failed) {
  console.log('单据深链验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
  for (const item of failures) console.log('  - ' + item)
  process.exitCode = 1
} else {
  console.log('单据深链验收通过：' + passed + ' 项全部通过')
}
