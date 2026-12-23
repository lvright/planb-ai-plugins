#!/usr/bin/env node
/**
 * 单据状态-操作一致性验收：校验宿主状态机与页面按钮条件在同一口径。
 *
 * 覆盖订单确认审批门槛、报价/合同/申请审批与作废、作废后禁止转单等关键状态流转，
 * 并对页面按钮条件做静态断言，避免宿主已拒绝但页面仍显示可点按钮。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-status-actions-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
let passed = 0
let failed = 0
const failures = []
const ok = (label, detail) => { passed += 1; console.log('  ✓ ' + label + (detail ? '  ' + detail : '')) }
const fail = (label, detail) => { failed += 1; failures.push(label + (detail ? '：' + detail : '')); console.log('  ✗ ' + label + (detail ? '  ' + detail : '')) }
const expect = (label, condition, detail) => { if (condition) ok(label, detail); else fail(label, detail) }

async function main() {
  console.log('单据状态-操作一致性验收开始')
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })
  process.env.PLANB_HOME = HOME
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const host = await import(path.join(PLUGIN, 'host', 'index.js'))
  const routes = []
  const cleanup = host.apply({ dir: PLUGIN_DIR, logger, webServer: { register(input) { routes.push(input); return () => {} }, tapIndex() { return () => {} } } }, {})
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = routes.find((item) => item.kind === 'prefix' ? pathname === item.path || pathname.startsWith(item.path + '/') : pathname === item.path)
    if (!route) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: '接口不存在：' + pathname })); return }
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
    if (!result.ok || result.data.ok === false) throw new Error(method + ' ' + pathname + ' → ' + result.status + ' ' + JSON.stringify(result.data).slice(0, 300))
    return result.data
  }
  async function rejected(label, method, pathname, body, pattern) {
    const result = await call(method, pathname, body)
    expect(label, result.status === 400 && pattern.test(result.data.error || ''), result.data.error || 'status=' + result.status)
    return result
  }
  try {
    const login = await must('POST', '/auth/login', { username: 'admin', password: '123456' })
    token = login.token
    const customers = await must('GET', '/basedata/customers?pageSize=1')
    const suppliers = await must('GET', '/basedata/suppliers?pageSize=1')
    const materials = await must('GET', '/basedata/materials?pageSize=2')
    const warehouses = await must('GET', '/basedata/warehouses?pageSize=1')
    const customer = customers.rows[0]
    const supplier = suppliers.rows[0]
    const material = materials.rows[0]
    const warehouse = warehouses.rows[0]
    const date = '2026-12-14'
    const line = { material_id: Number(material.id), qty: 1, price: 1000, tax_rate: 13 }
    async function approve(docType, docRow) {
      const approval = await must('POST', '/approvals', {
        doc_type: docType, doc_id: Number(docRow.id), doc_number: docRow.number,
        title: docType + ' ' + docRow.number + ' 状态验收审批', amount: Number(docRow.total || 0), applicant: '验收员',
      })
      await must('POST', '/approvals/' + approval.row.id + '/approve', { comment: '状态操作验收同意' })
      return approval.row
    }

    console.log('')
    console.log('[1] 销售 / 采购订单：审批通过前不可确认')
    const salesOrder = await must('POST', '/sales/orders', {
      date, customer_id: Number(customer.id), warehouse_id: Number(warehouse.id), lines: [line],
    })
    await rejected('销售订单未审批不能确认', 'POST', '/sales/orders/' + salesOrder.row.id + '/confirm', undefined, /需审批通过后才能确认/)
    await approve('sales_order', salesOrder.row)
    const salesConfirmed = await must('POST', '/sales/orders/' + salesOrder.row.id + '/confirm')
    expect('销售订单审批通过后可确认', salesConfirmed.row.status === 'confirmed')
    const purchaseOrder = await must('POST', '/purchase/orders', {
      date, supplier_id: Number(supplier.id), warehouse_id: Number(warehouse.id), lines: [line],
    })
    await rejected('采购订单未审批不能确认', 'POST', '/purchase/orders/' + purchaseOrder.row.id + '/confirm', undefined, /需审批通过后才能确认/)
    await approve('purchase_order', purchaseOrder.row)
    const purchaseConfirmed = await must('POST', '/purchase/orders/' + purchaseOrder.row.id + '/confirm')
    expect('采购订单审批通过后可确认', purchaseConfirmed.row.status === 'confirmed')

    console.log('')
    console.log('[2] 分批下推：部分数量、累计回写与金额分批')
    const flowOrder = await must('POST', '/purchase/orders', {
      date, supplier_id: Number(supplier.id), warehouse_id: Number(warehouse.id),
      lines: [{ material_id: Number(material.id), qty: 10, price: 1000, tax_rate: 13 }],
    })
    await approve('purchase_order', flowOrder.row)
    await must('POST', '/purchase/orders/' + flowOrder.row.id + '/confirm')
    const flowOrderDetail = await must('GET', '/purchase/orders/' + flowOrder.row.id)
    const flowLineId = flowOrderDetail.lines[0].id
    const firstInbound = await must('POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push', {
      step: 'inbound', lines: [{ line_id: Number(flowLineId), qty: 4 }],
    })
    const firstInboundRow = await must('GET', '/purchase/inbounds/' + firstInbound.created[0].id)
    expect('采购入库按指定 4 件下推', Number(firstInboundRow.lines[0].qty) === 4, String(firstInboundRow.lines[0].qty))
    await rejected('存在入库草稿时不能重复下推', 'POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push',
      { step: 'inbound', lines: [{ line_id: Number(flowLineId), qty: 6 }] }, /未过账/)
    await must('POST', '/purchase/inbounds/' + firstInbound.created[0].id + '/post')
    const afterFirstInbound = await must('GET', '/flow/orders/purchase/' + flowOrder.row.id)
    const firstInboundLink = (afterFirstInbound.links || []).find((link) =>
      link.type === 'purchase_inbound' && Number(link.id) === Number(firstInbound.created[0].id))
    expect('上下查链路记录本次下推 4 件及来源行', Boolean(firstInboundLink) &&
      Number(firstInboundLink.push_qty) === 4 && Number(firstInboundLink.push_line_count) === 1 &&
      Number(firstInboundLink.push_lines[0].source_line_id) === Number(flowLineId),
    JSON.stringify(firstInboundLink && { qty: firstInboundLink.push_qty, lines: firstInboundLink.push_lines }))
    const orderTraceAfterFirst = await must('GET', '/trace/entity?type=purchase_order&id=' + flowOrder.row.id)
    const traceInbound = (orderTraceAfterFirst.related || []).find((item) =>
      item.type === 'purchase_inbound' && Number(item.id) === Number(firstInbound.created[0].id))
    expect('订单追溯关联单据带本次下推数量', Boolean(traceInbound) && Number(traceInbound.push_qty) === 4,
    JSON.stringify(traceInbound && { qty: traceInbound.push_qty, amount: traceInbound.push_amount }))
    const inboundTrace = await must('GET', '/trace/entity?type=purchase_inbound&id=' + firstInbound.created[0].id)
    const traceOrder = (inboundTrace.related || []).find((item) =>
      item.type === 'purchase_order' && Number(item.id) === Number(flowOrder.row.id))
    expect('下游单据追溯来源订单带关联下推数量', Boolean(traceOrder) && Number(traceOrder.push_qty) === 4,
    JSON.stringify(traceOrder && { qty: traceOrder.push_qty, amount: traceOrder.push_amount }))
    expect('过账后累计已入库 4、剩余 6', Number(afterFirstInbound.lines[0].pushed_in_qty) === 4 &&
      Number(afterFirstInbound.lines[0].remaining_in_qty) === 6,
    JSON.stringify({ pushed: afterFirstInbound.lines[0].pushed_in_qty, remaining: afterFirstInbound.lines[0].remaining_in_qty }))
    await rejected('单行下推数量不能超过剩余', 'POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push',
      { step: 'inbound', lines: [{ line_id: Number(flowLineId), qty: 7 }] }, /超过剩余/)
    const secondInbound = await must('POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push', {
      step: 'inbound', lines: [{ line_id: Number(flowLineId), qty: 6 }],
    })
    await must('POST', '/purchase/inbounds/' + secondInbound.created[0].id + '/post')
    const afterSecondInbound = await must('GET', '/flow/orders/purchase/' + flowOrder.row.id)
    expect('第二次入库后累计 10、剩余 0', Number(afterSecondInbound.lines[0].pushed_in_qty) === 10 &&
      Number(afterSecondInbound.lines[0].remaining_in_qty) === 0,
    JSON.stringify({ pushed: afterSecondInbound.lines[0].pushed_in_qty, remaining: afterSecondInbound.lines[0].remaining_in_qty }))
    const inboundLinks = (afterSecondInbound.links || []).filter((link) => link.type === 'purchase_inbound')
    const inboundPushQty = inboundLinks.reduce((sum, link) => sum + Number(link.push_qty || 0), 0)
    expect('多次下推分别保留 4 / 6 两条链路台账', inboundLinks.length === 2 && Math.abs(inboundPushQty - 10) < 0.01,
      JSON.stringify(inboundLinks.map((link) => ({ number: link.number, qty: link.push_qty }))))

    const firstInvoice = await must('POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push', {
      step: 'invoice', lines: [{ line_id: Number(flowLineId), qty: 3 }],
    })
    const firstInvoiceRow = await must('GET', '/purchase/invoices/' + firstInvoice.created[0].id)
    expect('采购发票按 3 件重算金额 3390', Number(firstInvoiceRow.lines[0].qty) === 3 &&
      Math.abs(Number(firstInvoiceRow.row.total) - 3390) < 0.01,
    JSON.stringify({ qty: firstInvoiceRow.lines[0].qty, total: firstInvoiceRow.row.total }))
    await must('POST', '/purchase/invoices/' + firstInvoice.created[0].id + '/post')
    const afterFirstInvoice = await must('GET', '/flow/orders/purchase/' + flowOrder.row.id)
    expect('发票过账后累计已开票 3、剩余 7', Number(afterFirstInvoice.lines[0].pushed_inv_qty) === 3 &&
      Number(afterFirstInvoice.lines[0].remaining_inv_qty) === 7,
    JSON.stringify({ pushed: afterFirstInvoice.lines[0].pushed_inv_qty, remaining: afterFirstInvoice.lines[0].remaining_inv_qty }))
    const secondInvoice = await must('POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push', {
      step: 'invoice', lines: [{ line_id: Number(flowLineId), qty: 7 }],
    })
    await must('POST', '/purchase/invoices/' + secondInvoice.created[0].id + '/post')
    const afterSecondInvoice = await must('GET', '/flow/orders/purchase/' + flowOrder.row.id)
    expect('第二次开票后累计 10、剩余 0', Number(afterSecondInvoice.lines[0].pushed_inv_qty) === 10 &&
      Number(afterSecondInvoice.lines[0].remaining_inv_qty) === 0,
    JSON.stringify({ pushed: afterSecondInvoice.lines[0].pushed_inv_qty, remaining: afterSecondInvoice.lines[0].remaining_inv_qty }))

    const paymentPushBefore = (afterSecondInvoice.available_pushes || []).find((item) => item.step === 'payment')
    const payableTotal = Number(paymentPushBefore && paymentPushBefore.available_amount)
    expect('已开票后可按未核销金额分批付款', Boolean(paymentPushBefore) && payableTotal > 11300 - 0.01)
    const firstPayment = await must('POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push', {
      step: 'payment', amount: 1000,
    })
    const firstPaymentRow = await must('GET', '/ap/payments/' + firstPayment.created[0].id)
    expect('首笔付款按指定金额 1000 下推', Math.abs(Number(firstPaymentRow.row.amount) - 1000) < 0.01,
      String(firstPaymentRow.row.amount))
    await must('POST', '/ap/payments/' + firstPayment.created[0].id + '/post')
    const afterFirstPayment = await must('GET', '/flow/orders/purchase/' + flowOrder.row.id)
    const paymentAfter = (afterFirstPayment.available_pushes || []).find((item) => item.step === 'payment')
    expect('付款后累计已付 1000、剩余减少', Math.abs(Number(paymentAfter.pushed_amount) - 1000) < 0.01 &&
      Math.abs(Number(paymentAfter.available_amount) - (payableTotal - 1000)) < 0.01,
    JSON.stringify({ pushed: paymentAfter.pushed_amount, available: paymentAfter.available_amount }))
    const remainingPayment = await must('POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push', {
      step: 'payment', amount: Number(paymentAfter.available_amount),
    })
    await must('POST', '/ap/payments/' + remainingPayment.created[0].id + '/post')
    const afterFullPayment = await must('GET', '/flow/orders/purchase/' + flowOrder.row.id)
    const fullPayment = (afterFullPayment.available_pushes || []).find((item) => item.step === 'payment')
    expect('剩余金额付清后累计等于合计、剩余为 0', Math.abs(Number(fullPayment.available_amount)) < 0.01 &&
      Math.abs(Number(fullPayment.pushed_amount) - payableTotal) < 0.01,
    JSON.stringify({ pushed: fullPayment.pushed_amount, available: fullPayment.available_amount }))

    console.log('')
    console.log('[3] 多明细行：单行与多行不同数量下推')
    const multiMaterial = materials.rows[1]
    if (!multiMaterial) throw new Error('演示数据缺少第二种物料，无法验证多行下推。')
    const multiOrder = await must('POST', '/purchase/orders', {
      date, supplier_id: Number(supplier.id), warehouse_id: Number(warehouse.id),
      lines: [
        { material_id: Number(material.id), qty: 5, price: 1000, tax_rate: 13 },
        { material_id: Number(multiMaterial.id), qty: 8, price: 2000, tax_rate: 13 },
      ],
    })
    await approve('purchase_order', multiOrder.row)
    await must('POST', '/purchase/orders/' + multiOrder.row.id + '/confirm')
    const multiDetail = await must('GET', '/purchase/orders/' + multiOrder.row.id)
    const multiLines = multiDetail.lines.slice().sort((left, right) => Number(left.material_id) - Number(right.material_id))
    const firstMultiLine = multiLines[0]
    const secondMultiLine = multiLines[1]
    const multiInbound = await must('POST', '/flow/orders/purchase/' + multiOrder.row.id + '/push', {
      step: 'inbound',
      lines: [
        { line_id: Number(firstMultiLine.id), qty: 2 },
        { line_id: Number(secondMultiLine.id), qty: 5 },
      ],
    })
    const multiInboundRow = await must('GET', '/purchase/inbounds/' + multiInbound.created[0].id)
    const multiInboundQty = new Map(multiInboundRow.lines.map((line) => [Number(line.material_id), Number(line.qty)]))
    expect('多行按不同数量 2 / 5 同时下推', multiInboundQty.get(Number(firstMultiLine.material_id)) === 2 &&
      multiInboundQty.get(Number(secondMultiLine.material_id)) === 5,
    JSON.stringify([...multiInboundQty.entries()]))
    await must('POST', '/purchase/inbounds/' + multiInbound.created[0].id + '/post')
    const afterMultiInbound = await must('GET', '/flow/orders/purchase/' + multiOrder.row.id)
    const multiAfterLines = afterMultiInbound.lines.slice().sort((left, right) => Number(left.material_id) - Number(right.material_id))
    expect('多行分别累计 2 / 5、剩余 3 / 3', Number(multiAfterLines[0].pushed_in_qty) === 2 &&
      Number(multiAfterLines[1].pushed_in_qty) === 5 && Number(multiAfterLines[0].remaining_in_qty) === 3 &&
      Number(multiAfterLines[1].remaining_in_qty) === 3,
    JSON.stringify(multiAfterLines.map((line) => ({ pushed: line.pushed_in_qty, remaining: line.remaining_in_qty }))))
    const singleInbound = await must('POST', '/flow/orders/purchase/' + multiOrder.row.id + '/push', {
      step: 'inbound', lines: [{ line_id: Number(secondMultiLine.id), qty: 3 }],
    })
    const singleInboundRow = await must('GET', '/purchase/inbounds/' + singleInbound.created[0].id)
    expect('只勾选第二行时仅下推该行 3 件', singleInboundRow.lines.length === 1 &&
      Number(singleInboundRow.lines[0].material_id) === Number(secondMultiLine.material_id) &&
      Number(singleInboundRow.lines[0].qty) === 3,
    JSON.stringify(singleInboundRow.lines.map((line) => ({ material: line.material_id, qty: line.qty }))))
    await must('POST', '/purchase/inbounds/' + singleInbound.created[0].id + '/post')
    const afterSingleInbound = await must('GET', '/flow/orders/purchase/' + multiOrder.row.id)
    const singleAfterLines = afterSingleInbound.lines.slice().sort((left, right) => Number(left.material_id) - Number(right.material_id))
    expect('单行再推后该行累计 8，另一行保持 2 / 剩余 3', Number(singleAfterLines[0].pushed_in_qty) === 2 &&
      Number(singleAfterLines[1].pushed_in_qty) === 8 && Number(singleAfterLines[0].remaining_in_qty) === 3 &&
      Number(singleAfterLines[1].remaining_in_qty) === 0,
    JSON.stringify(singleAfterLines.map((line) => ({ pushed: line.pushed_in_qty, remaining: line.remaining_in_qty }))))

    console.log('[4] 销售报价：审批、作废与转单状态')
    const quotation = await must('POST', '/sales/quotations', { date, customer_id: Number(customer.id), warehouse_id: Number(warehouse.id), salesman: '验收员', lines: [line] })
    await rejected('报价未审批不能确认', 'POST', '/sales/quotations/' + quotation.row.id + '/confirm', undefined, /需审批通过后才能确认报价/)
    await approve('sales_quotation', quotation.row)
    const quoteConfirmed = await must('POST', '/sales/quotations/' + quotation.row.id + '/confirm')
    expect('报价审批通过后可确认', quoteConfirmed.row.status === 'confirmed')
    const quotePending = await must('POST', '/sales/quotations', { date, customer_id: Number(customer.id), warehouse_id: Number(warehouse.id), salesman: '验收员', lines: [line] })
    const pendingApproval = await must('POST', '/approvals', {
      doc_type: 'sales_quotation', doc_id: Number(quotePending.row.id), doc_number: quotePending.row.number,
      title: '报价作废审批', amount: Number(quotePending.row.total), applicant: '验收员',
    })
    await rejected('审批中的报价不能作废', 'POST', '/sales/quotations/' + quotePending.row.id + '/cancel', undefined, /审批中/)
    await must('POST', '/approvals/' + pendingApproval.row.id + '/approve', { comment: '同意' })
    const quoteCancelled = await must('POST', '/sales/quotations/' + quotePending.row.id + '/cancel')
    expect('报价审批结束后可作废', quoteCancelled.row.status === 'cancelled')
    await rejected('已作废报价不能转销售订单', 'POST', '/sales/quotations/' + quotePending.row.id + '/convert', { date }, /已作废/)

    console.log('')
    console.log('[5] 销售合同：审批通过前不可激活')
    const contract = await must('POST', '/sales/contracts', {
      date, customer_id: Number(customer.id), owner: '验收员', start_date: '2026-12-01', end_date: '2027-06-30', lines: [line],
    })
    await rejected('合同未审批不能激活', 'POST', '/sales/contracts/' + contract.row.id + '/activate', undefined, /需审批通过后才能激活合同/)
    await approve('sales_contract', contract.row)
    const contractActive = await must('POST', '/sales/contracts/' + contract.row.id + '/activate')
    expect('合同审批通过后可激活', contractActive.row.status === 'active')

    console.log('')
    console.log('[6] 采购申请：审批、作废与转单状态')
    const requisition = await must('POST', '/purchase/requisitions', {
      date, applicant: '验收员', required_date: date, lines: [line],
    })
    await must('POST', '/purchase/requisitions/' + requisition.row.id + '/submit')
    await must('POST', '/purchase/requisitions/' + requisition.row.id + '/approve', { approver: '验收员' })
    const reqCancelled = await must('POST', '/purchase/requisitions/' + requisition.row.id + '/cancel')
    expect('已审批采购申请可作废', reqCancelled.row.status === 'cancelled')
    await rejected('已作废采购申请不能转采购订单', 'POST', '/purchase/requisitions/' + requisition.row.id + '/convert', { supplier_id: Number(supplier.id) }, /已作废/)
    const reqPending = await must('POST', '/purchase/requisitions', { date, applicant: '验收员', required_date: date, lines: [line] })
    await must('POST', '/purchase/requisitions/' + reqPending.row.id + '/submit')
    const reqApproval = await must('POST', '/approvals', {
      doc_type: 'purchase_requisition', doc_id: Number(reqPending.row.id), doc_number: reqPending.row.number,
      title: '采购申请作废审批', amount: Number(reqPending.row.total), applicant: '验收员',
    })
    await rejected('审批中的采购申请不能作废', 'POST', '/purchase/requisitions/' + reqPending.row.id + '/cancel', undefined, /审批中/)
    await must('POST', '/approvals/' + reqApproval.row.id + '/approve', { comment: '同意' })
    const reqAfterApprove = await must('POST', '/purchase/requisitions/' + reqPending.row.id + '/cancel')
    expect('审批完成后采购申请可作废', reqAfterApprove.row.status === 'cancelled')

    console.log('')
    console.log('')
    console.log('[7] 下推规则矩阵与全局覆盖')
    const policy = await must('GET', '/flow/push-policy')
    const policyRows = Array.isArray(policy.rows) ? policy.rows : []
    const requiredPolicyIds = [
      'sales_order.work_order', 'sales_order.sales_delivery', 'sales_order.sales_outbound',
      'sales_order.sales_invoice', 'sales_order.receipt', 'purchase_order.purchase_inbound',
      'purchase_order.purchase_invoice', 'purchase_order.payment', 'sales_contract.sales_order',
      'sales_quotation.sales_order', 'purchase_requisition.purchase_order', 'purchase_inquiry.purchase_order',
      'sales_delivery.sales_outbound', 'mrp_order.work_order', 'mrp_order.purchase_requisition',
      'work_order.quality_inspection', 'purchase_order.quality_inspection', 'purchase_inbound.quality_inspection',
      'sales_invoice.receivable', 'purchase_invoice.payable', 'receivable.receipt', 'payable.payment',
      'receipt.voucher', 'payment.voucher', 'quality_inspection.quality_8d', 'quality_inspection.quality_disposition',
      'quality_inspection.inspection_report', 'quality_disposition.inventory_voucher',
    ]
    expect('下推规则矩阵覆盖 28 条来源 → 目标规则', policyRows.length === requiredPolicyIds.length &&
      requiredPolicyIds.every((id) => policyRows.some((row) => row.id === id)),
    JSON.stringify(policyRows.map((row) => row.id)))
    expect('每条规则都有来源目标、口径、上限与允许 / 禁止条件', policyRows.every((row) =>
      row.source_label && row.target_label && row.basis && row.max_rule && row.allowed && row.blocked && row.enforced))
    const flowPolicyRows = policyRows.filter((row) => row.enforced === 'flow')
    const flowSteps = new Set(flowPolicyRows.map((row) => row.step))
    expect('订单流程 8 个下推步骤全部有规则', flowPolicyRows.length === 8 &&
      ['work-order', 'delivery', 'outbound', 'invoice', 'receipt', 'inbound', 'payment'].every((step) => flowSteps.has(step)),
    JSON.stringify([...flowSteps]))
    const policyRouteSource = fs.readFileSync(path.join(PLUGIN, 'host', 'api', 'routes-flow.js'), 'utf8')
    expect('下推规则接口已注册', policyRouteSource.includes("'/flow/push-policy'"))
    const policyEndpoints = new Set(policyRows.map((row) => row.endpoint))
    const requiredPolicyEndpoints = [
      'POST /flow/orders/sales/:id/push', 'POST /flow/orders/purchase/:id/push',
      'POST /sales/quotations/:id/convert', 'POST /purchase/requisitions/:id/convert',
      'POST /purchase/inquiries/:id/convert', 'POST /sales/deliveries/:id/ship',
      'POST /production/mrp-orders/:id/release', 'POST /quality/inspections/from-source',
      'POST /quality/inspections/from-purchase-order', 'POST /quality/inspections/from-work-order',
      'POST /sales/invoices/:id/post', 'POST /purchase/invoices/:id/post', 'POST /ar/receipts',
      'POST /ap/payments', 'POST /ar/receipts/:id/post', 'POST /ap/payments/:id/post',
      'POST /quality/8d/from-inspection', 'POST /quality/dispositions',
      'POST /quality/inspections/:id/complete', 'POST /quality/dispositions/:id/post',
    ]
    expect('下推 / 转单 / 发货 / MRP / 报检入口全部纳入规则', requiredPolicyEndpoints.every((endpoint) => policyEndpoints.has(endpoint)),
      JSON.stringify([...policyEndpoints]))
    await rejected('订单流程拒绝不在矩阵内的步骤', 'POST', '/flow/orders/purchase/' + flowOrder.row.id + '/push',
      { step: 'delivery' }, /不支持下推步骤|不在下推规则/)
    await rejected('销售订单拒绝采购入库步骤', 'POST', '/flow/orders/sales/' + salesOrder.row.id + '/push',
      { step: 'inbound' }, /不支持下推步骤|不在下推规则/)
    const quotationDraft = await must('POST', '/sales/quotations', {
      date, customer_id: Number(customer.id), warehouse_id: Number(warehouse.id), salesman: '验收员', lines: [line],
    })
    await rejected('草稿报价单不能下推销售订单', 'POST', '/sales/quotations/' + quotationDraft.row.id + '/convert', { date }, /已确认/)
    const requisitionDraft = await must('POST', '/purchase/requisitions', { date, applicant: '验收员', required_date: date, lines: [line] })
    await rejected('未审批采购申请不能下推采购订单', 'POST', '/purchase/requisitions/' + requisitionDraft.row.id + '/convert',
      { supplier_id: Number(supplier.id) }, /审批通过/)

    console.log('[8] 页面按钮条件与宿主状态对齐（静态）')
    const read = (relative) => fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', relative), 'utf8')
    const salesSource = read('supply/sales-orders.jsx')
    const purchaseSource = read('supply/purchase-orders.jsx')
    const workOrderSource = read('production/work-orders.jsx')
    const quoteSource = read('supply/sales-quotations.jsx')
    const reqSource = read('supply/purchase-requisitions.jsx')
    const contractSource = read('supply/sales-contracts.jsx')
    const subcontractSource = read('production/subcontracts.jsx')
    const receivableSource = read('finops/receivables.jsx')
    const payableSource = read('finops/payables.jsx')
    expect('销售订单审批未通过时不显示确认，且走统一可见性判断', salesSource.includes('useActionGate') && salesSource.includes("approval: 'passed'") && !salesSource.includes('需审批通过后确认') && salesSource.includes('push_available_count'))
    expect('采购订单审批未通过时不显示确认，且走统一可见性判断', purchaseSource.includes('useActionGate') && purchaseSource.includes("approval: 'passed'") && !purchaseSource.includes('需审批通过后确认') && purchaseSource.includes('push_available_count'))
    expect('工单工序完工但未入库时仍显示完工入库', workOrderSource.includes("detailRow.status === 'completed'") && workOrderSource.includes('completed_qty'))
    expect('报价页提供作废且审批未通过不显示确认', quoteSource.includes('cancelQuotation') && quoteSource.includes('useActionGate') && !quoteSource.includes('需审批通过后确认'))
    expect('采购申请页提供作废与已作废页签', reqSource.includes('cancelRequisition') && reqSource.includes("key: 'cancelled'"))
    expect('合同激活按审批状态隐藏', contractSource.includes('useActionGate') && contractSource.includes('canActivate') && !contractSource.includes('需审批通过后激活'))
    expect('委外下达按审批状态隐藏', subcontractSource.includes('releaseBlockedByApproval') && subcontractSource.includes("approval: 'passed'"))
    expect('应收已结清时不再显示登记收款', receivableSource.includes('Number(detailRow.balance) > 0.004'))
    expect('应付已结清时不再显示登记付款', payableSource.includes('Number(detailRow.balance) > 0.004'))
    const flowSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'doc-flow.jsx'), 'utf8')
    expect('订单流程支持逐行分批下推', flowSource.includes('PUSH_LINE_SPECS') && flowSource.includes('分批下推'))
    expect('下推动作展示累计与剩余', flowSource.includes('累计已下推') && flowSource.includes('剩余'))
    expect('分批下推支持单行 / 多行勾选', flowSource.includes('setAllPushLines') && flowSource.includes('已选 '))
    expect('上下查单据卡展示关联下推数量', flowSource.includes('关联下推') && flowSource.includes('pushQty'))
    expect('流程抽屉提供全局下推规则入口', flowSource.includes('下推规则') && flowSource.includes('/flow/push-policy'))
  } catch (error) {
    fail('验收执行异常', error && error.message ? error.message : String(error))
    console.error(error)
  } finally {
    try { if (typeof cleanup === 'function') cleanup() } catch { /* 清理失败不覆盖验收结果 */ }
    server.close()
  }
  console.log('')
  if (failed) {
    console.log('状态-操作验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  } else {
    console.log('状态-操作验收通过：' + passed + ' 项全部通过')
  }
  fs.rmSync(HOME, { recursive: true, force: true })
}

main().catch((error) => { console.error('状态-操作验收脚本异常：', error); process.exitCode = 1 })
