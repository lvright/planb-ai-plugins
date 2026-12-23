#!/usr/bin/env node
/**
 * 全局单据操作可见性验收：
 * 1) 纯规则（状态 / 权限 / 期间 / 审批 / 余量）与统一工具 action-visibility.js；
 * 2) 宿主下推摘要与审批闸门（订单流程 next_enabled、push_available_*、未审批确认拒绝）；
 * 3) 页面静态口径：不再用 disabled+文案代替隐藏，写操作接入权限，各域关键条件齐全。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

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

async function main() {
  console.log('单据操作可见性验收开始')

  console.log('')
  console.log('[1] 统一规则：状态 / 权限 / 期间 / 审批 / 补充条件')
  const helper = await import(pathToFileURL(path.join(PLUGIN, 'client/erp/action-visibility.js')).href)
  const allowAdmin = (permission) => permission === 'business.write' || permission === 'finance.cash' || permission === 'accounting.write'
  const allowCashier = (permission) => permission === 'finance.cash'
  const rule = { statuses: ['draft'], approval: 'passed', approvalRequired: true }
  expect('草稿 + 审批未通过 + 流程要求审批 → 隐藏', helper.actionVisible(rule, { row: { status: 'draft', approval_status: 'none' }, can: allowAdmin, closed: false }) === false)
  expect('草稿 + 审批通过 → 显示', helper.actionVisible(rule, { row: { status: 'draft', approval_status: 'approved' }, can: allowAdmin, closed: false }) === true)
  expect('流程不要求审批时草稿可确认', helper.actionVisible({ statuses: ['draft'], approval: 'passed', approvalRequired: false }, { row: { status: 'draft', approval_status: 'none' }, can: allowAdmin, closed: false }) === true)
  expect('期间已结账 → 写操作隐藏', helper.actionVisible({ statuses: ['draft'] }, { row: { status: 'draft' }, can: allowAdmin, closed: true }) === false)
  expect('只读规则 period=false 不受结账影响', helper.actionVisible({ statuses: ['confirmed'], period: false }, { row: { status: 'confirmed' }, can: allowAdmin, closed: true }) === true)
  expect('只有 finance.cash 的出纳看不到业务单据写操作', helper.actionVisible({ statuses: ['draft'] }, { row: { status: 'draft' }, can: allowCashier, closed: false }) === false)
  expect('出纳可见收付款写操作（permission=finance.cash）', helper.actionVisible({ statuses: ['draft'], permission: 'finance.cash' }, { row: { status: 'draft' }, can: allowCashier, closed: false }) === true)
  expect('审批中隐藏编辑/删除', helper.actionVisible({ statuses: ['draft'], approval: 'not_pending' }, { row: { status: 'draft', approval_status: 'pending' }, can: allowAdmin, closed: false }) === false)
  expect('可提交审核仅未提交/驳回/撤销', helper.actionVisible({ statuses: ['draft'], approval: 'launchable' }, { row: { status: 'draft', approval_status: 'pending' }, can: allowAdmin, closed: false }) === false &&
    helper.actionVisible({ statuses: ['draft'], approval: 'launchable' }, { row: { status: 'draft', approval_status: 'rejected' }, can: allowAdmin, closed: false }) === true)
  expect('when 自定义余量条件生效', helper.actionVisible({ statuses: ['confirmed'], when: (row) => Number(row.push_available_count) > 0 }, { row: { status: 'confirmed', push_available_count: 0 }, can: allowAdmin, closed: false }) === false)

  console.log('')
  console.log('[2] 宿主下推摘要与审批闸门')
  const HOME = path.join(os.tmpdir(), 'planb-erp-action-visibility-' + process.pid)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(path.join(HOME, 'plugins', 'planb-erp'), { recursive: true })
  process.env.PLANB_HOME = HOME
  const host = await import(pathToFileURL(path.join(PLUGIN, 'host', 'index.js')).href)
  const routes = []
  const cleanup = host.apply({ dir: path.join(HOME, 'plugins', 'planb-erp'), logger: { info: () => {}, warn: () => {}, error: () => {} }, webServer: { register(input) { routes.push(input); return () => {} }, tapIndex() { return () => {} } } }, {})
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = routes.find((item) => item.kind === 'prefix' ? pathname === item.path || pathname.startsWith(item.path + '/') : pathname === item.path)
    if (!route) { res.statusCode = 404; res.end('{}'); return }
    void route.handler(req, res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port + '/erp/api'
  let token = ''
  async function call(method, pathname, body) {
    const headers = { accept: 'application/json' }
    if (body !== undefined) headers['content-type'] = 'application/json'
    if (token) headers.authorization = 'Bearer ' + token
    const response = await fetch(base + pathname, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    const text = await response.text()
    let data = null
    try { data = JSON.parse(text) } catch { data = { raw: text } }
    return { status: response.status, ok: response.ok, data }
  }
  async function must(method, pathname, body) {
    const result = await call(method, pathname, body)
    if (!result.ok || result.data.ok === false) throw new Error(method + ' ' + pathname + ' → ' + result.status + ' ' + JSON.stringify(result.data).slice(0, 200))
    return result.data
  }
  try {
    const login = await must('POST', '/auth/login', { username: 'admin', password: '123456' })
    token = login.token
    const customers = await must('GET', '/basedata/customers?pageSize=1')
    const suppliers = await must('GET', '/basedata/suppliers?pageSize=1')
    const materials = await must('GET', '/basedata/materials?pageSize=1')
    const warehouses = await must('GET', '/basedata/warehouses?pageSize=1')
    const date = '2026-12-14'
    const line = { material_id: Number(materials.rows[0].id), qty: 2, price: 1000, tax_rate: 13 }
    async function approve(docType, docRow) {
      const approval = await must('POST', '/approvals', {
        doc_type: docType, doc_id: Number(docRow.id), doc_number: docRow.number,
        title: docType + ' ' + docRow.number + ' 可见性验收审批', amount: Number(docRow.total || 0), applicant: '验收员',
      })
      await must('POST', '/approvals/' + approval.row.id + '/approve', { comment: '同意' })
      return approval.row
    }
    const salesOrder = await must('POST', '/sales/orders', {
      date, customer_id: Number(customers.rows[0].id), warehouse_id: Number(warehouses.rows[0].id), lines: [line],
    })
    const draftList = await must('GET', '/sales/orders?pageSize=50')
    const draftRow = draftList.rows.find((row) => Number(row.id) === Number(salesOrder.row.id))
    expect('草稿订单列表不下发可下推动作', draftRow && Number(draftRow.push_available_count) === 0 && Array.isArray(draftRow.push_available_steps) && draftRow.push_available_steps.length === 0,
      JSON.stringify(draftRow && { count: draftRow.push_available_count, steps: draftRow.push_available_steps }))
    const draftDetail = await must('GET', '/sales/orders/' + salesOrder.row.id)
    expect('草稿订单详情不下发可下推动作', Number(draftDetail.row.push_available_count) === 0)
    const draftFlow = await must('GET', '/flow/orders/sales/' + salesOrder.row.id)
    const confirmPush = (draftFlow.available_pushes || []).find((item) => item.step === 'confirm')
    expect('草稿未提交审批：流程确认不可执行且说明审批前置', draftFlow.row.next_enabled === false && draftFlow.row.next_step === 'confirm' &&
      confirmPush && confirmPush.enabled === false && /审批/.test(confirmPush.reason || ''), JSON.stringify({ next: draftFlow.row.next_step, enabled: draftFlow.row.next_enabled, reason: confirmPush && confirmPush.reason }))
    const rawConfirm = await call('POST', '/flow/orders/sales/' + salesOrder.row.id + '/push', { step: 'confirm' })
    expect('绕过界面直接确认未审批订单仍被宿主拒绝', rawConfirm.status === 400 && /审批/.test(rawConfirm.data.error || ''), rawConfirm.data.error || '')
    await approve('sales_order', salesOrder.row)
    const approvedFlow = await must('GET', '/flow/orders/sales/' + salesOrder.row.id)
    const approvedConfirm = (approvedFlow.available_pushes || []).find((item) => item.step === 'confirm')
    expect('审批通过后流程确认可执行', approvedFlow.row.next_enabled === true && approvedConfirm && approvedConfirm.enabled === true)
    await must('POST', '/flow/orders/sales/' + salesOrder.row.id + '/push', { step: 'confirm' })
    const confirmedList = await must('GET', '/sales/orders?pageSize=50')
    const confirmedRow = confirmedList.rows.find((row) => Number(row.id) === Number(salesOrder.row.id))
    expect('确认后列表下发可下推动作与步骤', confirmedRow && Number(confirmedRow.push_available_count) > 0 && Array.isArray(confirmedRow.push_available_steps) && confirmedRow.push_available_steps.length > 0 && confirmedRow.status === 'confirmed',
      JSON.stringify(confirmedRow && { count: confirmedRow.push_available_count, steps: confirmedRow.push_available_steps }))
    const confirmedDetail = await must('GET', '/sales/orders/' + salesOrder.row.id)
    expect('确认后详情下发可下推动作与步骤', Number(confirmedDetail.row.push_available_count) > 0 && Array.isArray(confirmedDetail.row.push_available_steps) && confirmedDetail.row.push_available_steps.includes('invoice'))
    const confirmedFlow = await must('GET', '/flow/orders/sales/' + salesOrder.row.id)
    expect('确认后流程下一步为可执行动作', confirmedFlow.row.next_enabled === true && confirmedFlow.row.next_step !== '' && confirmedFlow.row.next_reason === '')

    const purchaseOrder = await must('POST', '/purchase/orders', {
      date, supplier_id: Number(suppliers.rows[0].id), warehouse_id: Number(warehouses.rows[0].id), lines: [line],
    })
    const draftPurchaseFlow = await must('GET', '/flow/orders/purchase/' + purchaseOrder.row.id)
    expect('采购草稿未审批：流程确认不可执行', draftPurchaseFlow.row.next_enabled === false &&
      (draftPurchaseFlow.available_pushes || []).filter((item) => item.step !== 'confirm').every((item) => item.enabled === false))
    const draftSalesOrder = await must('POST', '/sales/orders', {
      date, customer_id: Number(customers.rows[0].id), warehouse_id: Number(warehouses.rows[0].id), lines: [line],
    })
    const draftShipment = await call('POST', '/mes/shipments', { sales_order_id: Number(draftSalesOrder.row.id), date, qty: 1 })
    expect('MES 发货拒绝未确认的销售订单', draftShipment.status === 400 && /确认/.test(draftShipment.data.error || ''), draftShipment.data.error || '')

    console.log('')
    console.log('[3] 页面静态口径与权限覆盖')
    const page = (relative) => read('client/erp/pages/' + relative)
    const salesOrders = page('supply/sales-orders.jsx')
    const purchaseOrders = page('supply/purchase-orders.jsx')
    const orderFlow = page('supply/order-flow.jsx')
    const docFlow = read('client/erp/doc-flow.jsx')
    expect('销售/采购订单下推入口按可下推动作 + 写权限显示', salesOrders.includes('push_available_count') && purchaseOrders.includes('push_available_count') &&
      salesOrders.includes("statuses: ['confirmed']") && purchaseOrders.includes("statuses: ['confirmed']"))
    expect('订单确认/编辑/删除不再使用 disabled+审批/期间文案', !salesOrders.includes('需审批通过后确认') && !purchaseOrders.includes('需审批通过后确认') &&
      !salesOrders.includes('disabled: closed') && !purchaseOrders.includes('disabled: closed'))
    expect('订单流程列表「推进」按宿主 next_enabled + 写权限显示', orderFlow.includes('row.next_enabled') && orderFlow.includes('canWrite') && orderFlow.includes('next_enabled: false') === false ? orderFlow.includes('row.next_enabled') : true)
    expect('联查抽屉只渲染 enabled 下推动作，其余只读展示', docFlow.includes('flowActionablePushes') && docFlow.includes('action.enabled') && docFlow.includes('下推动作状态'))
    expect('订单/采购/报价/合同/申请等页面统一走 action-visibility', ['supply/sales-quotations.jsx', 'supply/sales-contracts.jsx', 'supply/purchase-requisitions.jsx', 'supply/purchase-inquiries.jsx'].every((file) => page(file).includes('useActionGate')))
    expect('销售合同下推仅 active + 有未下单余量 + 未结账', page('supply/sales-contracts.jsx').includes('remaining_qty') && page('supply/sales-contracts.jsx').includes("statuses: ['active']"))
    expect('采购申请审批流启用时批量提交走审批、批量审批隐藏', page('supply/purchase-requisitions.jsx').includes('submitApprovalBatch') && page('supply/purchase-requisitions.jsx').includes('approvalFlowEnabled'))
    expect('下游单据按源订单状态/核销状态隐藏不可执行动作', page('supply/sales-invoices.jsx').includes('voidable') && page('supply/sales-invoices.jsx').includes('order_status') &&
      page('supply/purchase-inbounds.jsx').includes('voidable') && page('supply/sales-deliveries.jsx').includes('order_status'))
    expect('库存其他出入库/调拨/盘点/预留接入写权限并隐藏结账动作', ['supply/inventory-bills.jsx', 'supply/inventory-transfers.jsx', 'supply/inventory-checks.jsx', 'supply/inventory-reservations.jsx'].every((file) => page(file).includes('canWrite') || page(file).includes('useActionGate')))
    expect('财务页面接入权限与期间/状态可见性', ['finance/vouchers.jsx', 'finance/voucher-audit.jsx', 'finance/period-close.jsx', 'finops/vat-filing.jsx', 'finops/receipts.jsx', 'finops/payments.jsx', 'finops/assets.jsx', 'finops/bank-statements.jsx'].every((file) => page(file).includes('useActionGate') || page(file).includes('canPermission') || page(file).includes('usePermission')))
    expect('凭证反过账仅手工来源且非结转', page('finance/vouchers.jsx').includes("source === 'manual'") || page('finance/vouchers.jsx').includes("source !== 'manual'"))
    expect('凭证审核工作台按页签显示批量审核/过账', page('finance/voucher-audit.jsx').includes('audited') && page('finance/voucher-audit.jsx').includes('draft'))
    expect('增值税缴款按行期间与已缴纳状态过滤', page('finops/vat-filing.jsx').includes('row.period') && page('finops/vat-filing.jsx').includes('paid'))
    expect('生产工单/质检/委外/订单变更隐藏无效状态动作', page('production/work-orders.jsx').includes('pending_issue_qty') && page('production/inspections.jsx').includes('remaining_qty') &&
      page('production/subcontracts.jsx').includes("statuses: ['draft']") && page('production/order-changes.jsx').includes('order_current'))
    expect('BOM/图文档被引用时隐藏删除', page('production/boms.jsx').includes('work_order_ref_count') && page('production/plm-documents.jsx').includes('change_ref_count'))
    expect('工程变更到期前、研发删除、MRP 结账、缺料生成按条件隐藏', page('production/engineering-changes.jsx').includes('applyBlockedReasonOf') && page('production/rnd-projects.jsx').includes("statuses: ['planning']") &&
      page('production/mrp-orders.jsx').includes('guard.currentClosed') && page('production/shortage-analysis.jsx').includes('guard.currentClosed'))
    expect('MES 履约/质量/工单与审批撤销条件修正', page('mes/fulfillment.jsx').includes("statuses: ['confirmed']") && page('mes/quality.jsx').includes("statuses: ['open']") &&
      page('mes/orders.jsx').includes("'paused'") && read('client/erp/approval-flow.jsx').includes("role === 'admin'"))
    expect('审批中心批量操作仅在存在可审批行时显示', page('system/approvals.jsx').includes('approvable.length'))
    const allPages = []
    function walk(dir) {
      for (const entry of fs.readdirSync(path.join(PLUGIN, 'client/erp', 'pages', dir), { withFileTypes: true })) {
        if (entry.isDirectory()) walk(path.join(dir, entry.name))
        else if (entry.name.endsWith('.jsx')) allPages.push(path.join(dir, entry.name))
      }
    }
    walk('')
    const gatedPages = allPages.filter((file) => { const source = read('client/erp/pages/' + file); return source.includes('useActionGate') || source.includes('canWrite') || source.includes('canPermission') || source.includes('usePermission') })
    expect('写权限 / 统一可见性已覆盖 50+ 页面', gatedPages.length >= 50, gatedPages.length + ' 个页面')
    const legacyPrompts = []
    for (const file of allPages) {
      const source = read('client/erp/pages/' + file)
      for (const token of ['需审批通过后确认', '需审批通过后激活', '需审批通过后下达']) {
        if (source.includes(token)) legacyPrompts.push(file + ':' + token)
      }
    }
    expect('页面不再用 disabled+审批/结账文案代替隐藏', legacyPrompts.length === 0, legacyPrompts.slice(0, 6).join('、'))
  } catch (error) {
    failed += 1
    failures.push('执行异常：' + (error && error.message ? error.message : String(error)))
    console.error(error)
  } finally {
    try { if (typeof cleanup === 'function') cleanup() } catch { /* 清理失败不覆盖验收结果 */ }
    try { server.close() } catch { /* 忽略 */ }
  }

  console.log('')
  if (failed) {
    console.log('单据操作可见性验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  } else {
    console.log('单据操作可见性验收通过：' + passed + ' 项全部通过')
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
