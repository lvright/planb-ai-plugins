#!/usr/bin/env node
/**
 * 批量下推与单据下查跳转验收。
 *
 * 覆盖四块：
 * 1) 宿主 available_pushes：每个动作的业务状态（可下推 / 已完成 / 待前置 / 存在草稿 / 已关闭 / 无需下推）、
 *    可下推数量 / 已下推数量 / 合计（收付款为金额），以及行级 push_status、可下推动作计数；
 * 2) document_links 下查关系：双向扫描、返回目标单据路由类型（客户端 DOC_PAGES 可直接映射列表页）、
 *    已删除目标跳过；下推后链路与 created 单据一致；
 * 3) 批量下推的服务端口径：逐张调用现有 /flow/orders/:type/:id/push，重复下推 / 已存在草稿 /
 *    前置未完成 / 已关闭 / 未确认分别返回中文原因，成功失败可汇总且互不影响；
 * 4) 客户端源码与服务端渲染：销售 / 采购订单页面的批量下推入口与目标、宿主跳转接线、
 *    DocumentFlowDrawer 的 onOpenDocument / 可下推数量展示 / 不可跳转说明，以及三块页面的 SSR 冒烟。
 *
 * 只使用临时目录与本地回环服务，不触碰本机账套，不访问外部网络；不生成插件构建产物。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-flow-batch-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const ERP_DIR = path.join(PLUGIN, 'client', 'erp')
const HOST_DIR = path.join(PLUGIN, 'host')
const PERIOD = '2026-12'
const DAY = '2026-12-09'

let passed = 0
let failed = 0
const failures = []

function ok(label, detail) {
  passed += 1
  console.log('  ✓ ' + label + (detail ? '  ' + detail : ''))
}

function fail(label, detail) {
  failed += 1
  failures.push(label + (detail ? '：' + detail : ''))
  console.log('  ✗ ' + label + (detail ? '  ' + detail : ''))
}

function expect(label, condition, detail) {
  if (condition) ok(label, detail)
  else fail(label, detail)
}

function readSource(file) {
  return fs.readFileSync(file, 'utf8')
}

function round(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

/** 客户端 DOC_PAGES 必须覆盖宿主下查可能返回的全部单据类型。 */
const DOC_ROUTES = [
  { type: 'work_order', page: 'work-orders' },
  { type: 'sales_outbound', page: 'sales-outbounds' },
  { type: 'sales_invoice', page: 'sales-invoices' },
  { type: 'receipt', page: 'receipts' },
  { type: 'purchase_inbound', page: 'purchase-inbounds' },
  { type: 'purchase_invoice', page: 'purchase-invoices' },
  { type: 'payment', page: 'payments' },
  { type: 'receivable', page: 'receivables' },
  { type: 'payable', page: 'payables' },
  { type: 'sales_return', page: 'sales-returns' },
  { type: 'purchase_return', page: 'purchase-returns' },
]

const PUSH_STATUSES = ['ready', 'done', 'skipped', 'waiting', 'draft', 'blocked']
const ROW_PUSH_STATUSES = ['ready', 'partial', 'done', 'waiting', 'draft', 'blocked']

async function main() {
  console.log('planb-erp 批量下推与单据下查验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const flowSource = readSource(path.join(HOST_DIR, 'services', 'flow.js'))
  const routesSource = readSource(path.join(HOST_DIR, 'api', 'routes-flow.js'))
  const drawerSource = readSource(path.join(ERP_DIR, 'doc-flow.jsx'))
  const salesPageSource = readSource(path.join(ERP_DIR, 'pages', 'supply', 'sales-orders.jsx'))
  const purchasePageSource = readSource(path.join(ERP_DIR, 'pages', 'supply', 'purchase-orders.jsx'))
  const registrySource = readSource(path.join(ERP_DIR, 'pages', 'registry.jsx'))
  const navSource = readSource(path.join(ERP_DIR, 'nav.js'))
  const focusSource = readSource(path.join(ERP_DIR, 'focus.js'))

  console.log('\n[1] 源码断言：宿主 available_pushes 状态与可下推数量')
  for (const marker of ['PUSH_STATUS_LABELS', 'pushItem(', 'qtyMetrics(', 'amountMetrics(', 'pushStateOf(',
    'push_status', 'push_available_count', 'push_done_count', 'push_total_count', 'available_qty', 'pushed_qty',
    'available_amount', 'pushed_amount']) {
    expect('flow.js 含 ' + marker, flowSource.includes(marker))
  }
  expect('销售可下推动作包含状态文案', flowSource.includes("ready: '可下推'") && flowSource.includes("done: '已完成'") &&
    flowSource.includes("waiting: '待前置'") && flowSource.includes("draft: '存在草稿'") && flowSource.includes("blocked: '已关闭'"))
  expect('可下推动作按数量 / 金额区分口径', /qtyMetrics\(productionRemaining/.test(flowSource) &&
    /amountMetrics\(receivable\.open/.test(flowSource) && /amountMetrics\(payable\.open/.test(flowSource))
  expect('详情返回 available_pushes 与 links', flowSource.includes('available_pushes: row.available_pushes') &&
    flowSource.includes('links: row.links || []'))
  expect('列表行也带行级下推状态', /\.\.\.pushState,/.test(flowSource))
  expect('routes-flow.js 仍只有单张下推接口（无新增批量接口）',
    routesSource.includes("'/flow/orders/:type/:id/push'") && !/batch/i.test(routesSource))
  expect('下推接口保留审计', routesSource.includes("api.audit('flow.push'"))

  console.log('\n[2] 源码断言：document_links 下查关系返回目标单据路由类型')
  expect('flow.js 双向扫描 document_links', flowSource.includes("(source_type = ? AND source_id = ?) OR (target_type = ? AND target_id = ?)"))
  expect('下查关系返回 route_type / direction', flowSource.includes('route_type: otherType') && flowSource.includes("direction: orderIsSource ? 'down' : 'up'"))
  expect('下查关系保留链接两端类型与主键', flowSource.includes('source_type: text(link.source_type)') &&
    flowSource.includes('target_type: text(link.target_type)') && flowSource.includes('target_id: int(link.target_id)'))
  expect('已删除目标单据不会出现在下查关系', flowSource.includes('if (!target) continue'))
  const linkedTypes = ['work_order', 'sales_outbound', 'sales_invoice', 'receipt', 'purchase_inbound', 'purchase_invoice', 'payment', 'receivable', 'payable']
  expect('下查关系允许类型覆盖销售 / 采购链路', linkedTypes.every((type) => flowSource.includes(type + ':')))

  console.log('\n[3] 源码断言：DocumentFlowDrawer 可点击跳转与不可跳转说明')
  expect('组件支持 onOpenDocument 回调', drawerSource.includes('onOpenDocument') &&
    /if \(typeof onOpenDocument === 'function'\)/.test(drawerSource))
  expect('onOpenDocument 载荷含 type / id / number / page', ['type: docType', 'id: docId', 'number: String(doc.number', 'page,'].every((text) => drawerSource.includes(text)))
  expect('未传宿主回调时退回 navigate + focus', drawerSource.includes("import { setEntityFocus } from './focus.js'") &&
    drawerSource.includes('setEntityFocus({ page, type: docType, id: docId, number: payload.number })') &&
    drawerSource.includes('navigate(page)'))
  expect('关联单据行可键盘打开', drawerSource.includes("role={clickable ? 'button' : undefined}") &&
    drawerSource.includes("event.key === 'Enter'"))
  expect('不可跳转类型禁用点击并说明原因', drawerSource.includes('不可跳转') && drawerSource.includes('该单据类型暂未接入详情页') &&
    drawerSource.includes('aria-disabled'))
  expect('下查关系合并宿主 links 并去重', drawerSource.includes('flowData.links') && drawerSource.includes('seenDocs.has(key)'))
  expect('下查 / 上查分组展示', drawerSource.includes('下查（去向单据）') && drawerSource.includes('上查（来源单据）') &&
    drawerSource.includes('upstreamDocs'))
  expect('可下推数量与状态展示', drawerSource.includes('pushQuantityText') && drawerSource.includes('可下推 ') &&
    drawerSource.includes('已下推 ') && drawerSource.includes('PUSH_STATUS_META'))
  for (const item of DOC_ROUTES) {
    expect('DOC_PAGES 覆盖 ' + item.type + ' → ' + item.page,
      new RegExp(item.type + ":\\s*'" + item.page + "'").test(drawerSource))
  }

  console.log('\n[4] 源码断言：销售 / 采购批量下推入口')
  expect('销售订单页含批量下推动作', salesPageSource.includes("label: '批量下推 ('") && salesPageSource.includes('批量下推销售订单'))
  expect('销售批量入口只收已确认且未结账行', /const pushable = list\.filter\(\(row\) => row\.status === 'confirmed' && !guard\.isClosed\(row\.period\)\)/.test(salesPageSource))
  expect('销售批量下推逐张调用现有单张接口', salesPageSource.includes("api.post('/flow/orders/sales/' + row.id + '/push', { step })"))
  expect('销售批量目标覆盖生产工单 / 出库 / 发票 / 收款', ['work-order', 'outbound', 'invoice', 'receipt']
    .every((step) => new RegExp("value: '" + step + "'").test(salesPageSource)))
  expect('销售批量结果汇总成功 / 失败', salesPageSource.includes('成功 {batchPush.results.filter') &&
    salesPageSource.includes('失败 {batchPush.results.filter') && salesPageSource.includes('failures[0].message'))
  expect('销售页把 onOpenDocument 接到宿主跳转', salesPageSource.includes('onOpenDocument={openDocument}') &&
    salesPageSource.includes('setEntityFocus({ page: doc.page, type: doc.type, id: doc.id, number: doc.number'))
  expect('采购订单页含批量下推动作', purchasePageSource.includes("label: '批量下推 ('") && purchasePageSource.includes('批量下推采购订单'))
  expect('采购批量入口只收已确认且未结账行', /const pushable = list\.filter\(\(row\) => row\.status === 'confirmed' && !guard\.isClosed\(row\.period\)\)/.test(purchasePageSource))
  expect('采购批量下推逐张调用现有单张接口', purchasePageSource.includes("api.post('/flow/orders/purchase/' + row.id + '/push', { step })"))
  expect('采购批量目标覆盖入库 / 发票 / 付款', ['inbound', 'invoice', 'payment']
    .every((step) => new RegExp("value: '" + step + "'").test(purchasePageSource)))
  expect('采购页把 onOpenDocument 接到宿主跳转', purchasePageSource.includes('onOpenDocument={openDocument}') &&
    purchasePageSource.includes('setEntityFocus({ page: doc.page, type: doc.type, id: doc.id, number: doc.number'))
  expect('跳转定位沿用共享 focus 约定', focusSource.includes("const ENTITY_FOCUS_KEY = 'planb-erp.focus'") &&
    focusSource.includes('sessionStorage'))

  console.log('\n[5] 源码断言：目标列表页均已登记路由')
  for (const item of DOC_ROUTES) {
    expect('registry 登记 ' + item.page, new RegExp("'" + item.page + "':").test(registrySource) || new RegExp(item.page + ':').test(registrySource))
    expect('nav 含 ' + item.page, new RegExp("id: '" + item.page + "'").test(navSource))
  }

  console.log('\n[6] 临时账套与回环接口')
  const { ErpStore } = await import(path.join(PLUGIN, 'host', 'db', 'store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)
  const count = (sql, params = []) => {
    const row = one(sql, params)
    return row ? Number(Object.values(row)[0]) : 0
  }

  const schemaVersion = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
  expect('账套 schema 已初始化', Boolean(schemaVersion && Number(schemaVersion.value) >= 29), schemaVersion ? 'v' + schemaVersion.value : '')
  expect('document_links 表存在', Boolean(one("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'document_links'")))
  // 订单确认门槛默认要求审批；批量下推验收关注下推本身，临时账套内关闭订单审批门槛
  run("UPDATE approval_flows SET enabled = 0, ai_precheck = 0 WHERE doc_type IN ('sales_order', 'purchase_order')")
  const gateDisabled = all("SELECT doc_type, enabled FROM approval_flows WHERE doc_type IN ('sales_order', 'purchase_order')")
  expect('临时账套已关闭销售 / 采购订单确认审批门槛', gateDisabled.length >= 2 && gateDisabled.every((row) => Number(row.enabled) === 0),
    gateDisabled.map((row) => row.doc_type + ':' + row.enabled).join(','))

  const adminUser = one("SELECT id, username, display_name, role FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
  const cashierUser = one("SELECT id, username, display_name, role FROM users WHERE role = 'cashier' AND status = 'active' ORDER BY id LIMIT 1")
  expect('账套存在管理员与出纳账号', Boolean(adminUser) && Boolean(cashierUser))
  store.setCurrentUser(Number(adminUser.id))

  const { apply } = await import(path.join(PLUGIN, 'host', 'index.js'))
  const webRoutes = []
  const ctx = {
    dir: PLUGIN_DIR,
    logger,
    tools: { register() { return () => {} } },
    webServer: {
      register(input) { webRoutes.push(input); return () => {} },
      tapIndex() { return () => {} },
    },
  }
  const cleanup = apply(ctx, {})
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = webRoutes.find((item) => (item.kind === 'prefix'
      ? pathname === item.path || pathname.startsWith(item.path + '/')
      : pathname === item.path))
    if (!route) { res.statusCode = 404; res.end('not found'); return }
    void route.handler(req, res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  async function call(method, routePath, body) {
    const response = await fetch(base + routePath, {
      method,
      headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    let data = null
    try { data = await response.json() } catch { data = null }
    return { status: response.status, data }
  }
  const flowPath = (type, id) => '/erp/api/flow/orders/' + type + '/' + id
  const pushPath = (type, id) => flowPath(type, id) + '/push'

  const ping = await call('GET', '/erp/api/ping')
  expect('回环服务可用', ping.status === 200 && ping.data && ping.data.ok === true, ping.data && ping.data.error)

  console.log('\n[7] 夹具：临时账套内新建销售 / 采购订单')
  const customer = one("SELECT id, code FROM customers WHERE status = 'active' ORDER BY id LIMIT 1") || one('SELECT id, code FROM customers ORDER BY id LIMIT 1')
  const supplier = one("SELECT id, code FROM suppliers WHERE status = 'active' ORDER BY id LIMIT 1") || one('SELECT id, code FROM suppliers ORDER BY id LIMIT 1')
  const warehouse = one("SELECT id FROM warehouses WHERE status = 'active' ORDER BY id LIMIT 1") || one('SELECT id FROM warehouses ORDER BY id LIMIT 1')
  const bomMaterial = one("SELECT m.id, m.code FROM materials m JOIN boms b ON b.material_id = m.id AND b.status = 'active' ORDER BY m.id LIMIT 1")
  const plainMaterial = one("SELECT m.id, m.code FROM materials m WHERE m.status = 'active' AND m.id NOT IN (SELECT material_id FROM boms WHERE status = 'active') ORDER BY m.id LIMIT 1")
  expect('夹具：存在带启用 BOM 的成品物料与无 BOM 物料', Boolean(bomMaterial) && Boolean(plainMaterial),
    (bomMaterial && bomMaterial.code) + ' / ' + (plainMaterial && plainMaterial.code))

  async function createSalesOrder(options) {
    const body = {
      date: DAY,
      customer_id: Number(customer.id),
      salesman: '验收员',
      warehouse_id: Number(warehouse.id),
      delivery_date: '2026-12-20',
      remark: '批量下推验收夹具',
      lines: [{ material_id: Number(options.materialId), qty: options.qty, price: options.price, tax_rate: 13 }],
    }
    const created = await call('POST', '/erp/api/sales/orders', body)
    if (created.status !== 200 || !created.data || !created.data.ok) throw new Error('新建销售订单失败：' + JSON.stringify(created.data))
    let row = created.data.row
    if (options.confirm !== false) {
      const confirmed = await call('POST', '/erp/api/sales/orders/' + row.id + '/confirm')
      if (confirmed.status !== 200 || !confirmed.data || !confirmed.data.ok) throw new Error('确认销售订单失败：' + JSON.stringify(confirmed.data))
      row = confirmed.data.row || row
    }
    if (options.close) {
      const closed = await call('POST', '/erp/api/sales/orders/' + row.id + '/close')
      row = (closed.data && closed.data.row) || row
    }
    return row
  }

  async function createPurchaseOrder(options) {
    const body = {
      date: DAY,
      supplier_id: Number(supplier.id),
      buyer: '验收员',
      warehouse_id: Number(warehouse.id),
      arrival_date: '2026-12-20',
      remark: '批量下推验收夹具',
      lines: [{ material_id: Number(options.materialId), qty: options.qty, price: options.price, tax_rate: 13 }],
    }
    const created = await call('POST', '/erp/api/purchase/orders', body)
    if (created.status !== 200 || !created.data || !created.data.ok) throw new Error('新建采购订单失败：' + JSON.stringify(created.data))
    let row = created.data.row
    if (options.confirm !== false) {
      const confirmed = await call('POST', '/erp/api/purchase/orders/' + row.id + '/confirm')
      if (confirmed.status !== 200 || !confirmed.data || !confirmed.data.ok) throw new Error('确认采购订单失败：' + JSON.stringify(confirmed.data))
      row = confirmed.data.row || row
    }
    return row
  }

  const salesBom = await createSalesOrder({ materialId: bomMaterial.id, qty: 5, price: 1000 })
  const salesPlainA = await createSalesOrder({ materialId: plainMaterial.id, qty: 8, price: 500 })
  const salesPlainB = await createSalesOrder({ materialId: plainMaterial.id, qty: 3, price: 200 })
  const salesDraft = await createSalesOrder({ materialId: plainMaterial.id, qty: 2, price: 100, confirm: false })
  const salesClosed = await createSalesOrder({ materialId: plainMaterial.id, qty: 4, price: 100, close: true })
  const purchaseA = await createPurchaseOrder({ materialId: plainMaterial.id, qty: 100, price: 10 })
  const purchaseB = await createPurchaseOrder({ materialId: plainMaterial.id, qty: 50, price: 20 })
  const purchaseDraft = await createPurchaseOrder({ materialId: plainMaterial.id, qty: 5, price: 10, confirm: false })
  expect('夹具：3 张已确认销售订单与 1 张草稿 / 1 张已关闭',
    [salesBom, salesPlainA, salesPlainB].every((row) => row.status === 'confirmed') &&
    salesDraft.status === 'draft' && salesClosed.status === 'closed')
  expect('夹具：采购订单 2 张已确认 + 1 张草稿',
    purchaseA.status === 'confirmed' && purchaseB.status === 'confirmed' && purchaseDraft.status === 'draft')

  const vouchersBefore = count('SELECT COUNT(*) AS n FROM vouchers')
  const movementsBefore = count('SELECT COUNT(*) AS n FROM inventory_movements')
  const linksBefore = count('SELECT COUNT(*) AS n FROM document_links')

  console.log('\n[8] available_pushes：业务状态与可下推数量')
  const salesDetail = await call('GET', flowPath('sales', salesBom.id))
  expect('已确认销售订单流程详情返回', salesDetail.status === 200 && salesDetail.data && salesDetail.data.row)
  const salesRow = salesDetail.data.row
  const salesPushes = salesDetail.data.available_pushes || []
  expect('行级下推状态可下推', salesRow.push_status === 'ready' &&
    Number(salesRow.push_available_count) >= 2 && Number(salesRow.push_total_count) === 5,
  'status=' + salesRow.push_status + ' available=' + salesRow.push_available_count)
  expect('可下推动作共 6 个（含订单确认）', salesPushes.length === 6 &&
    salesPushes.map((item) => item.step).join('|') === 'confirm|work-order|delivery|outbound|invoice|receipt')
  const pushShapeOk = salesPushes.every((item) => 'step' in item && 'label' in item && 'enabled' in item &&
    'status' in item && 'status_label' in item && 'reason' in item)
  expect('可下推动作字段完整', pushShapeOk)
  expect('可下推动作状态取值合法', salesPushes.every((item) => PUSH_STATUSES.includes(item.status)) &&
    salesPushes.every((item) => item.enabled === (item.status === 'ready')))
  expect('不可下推动作带中文原因', salesPushes.every((item) => item.enabled || String(item.reason).length > 0))
  const pushOf = (step) => salesPushes.find((item) => item.step === step) || {}
  expect('销售出库可下推数量 = 订单数量', pushOf('outbound').available_qty === 5 &&
    pushOf('outbound').pushed_qty === 0 && pushOf('outbound').total_qty === 5)
  expect('销售发票可下推数量 = 订单数量', pushOf('invoice').available_qty === 5 && pushOf('invoice').total_qty === 5)
  expect('生产工单按 BOM 可下推数量', pushOf('work-order').status === 'ready' && pushOf('work-order').available_qty === 5)
  expect('收款动作前置未完成时给出待前置与金额口径', pushOf('receipt').status === 'waiting' &&
    pushOf('receipt').available_amount === 0 && pushOf('receipt').total_amount === 0)
  expect('订单确认动作已完成', pushOf('confirm').status === 'done' && pushOf('confirm').enabled === false)

  const draftDetail = await call('GET', flowPath('sales', salesDraft.id))
  const draftPushes = (draftDetail.data && draftDetail.data.available_pushes) || []
  const draftConfirm = draftPushes.find((item) => item.step === 'confirm') || {}
  const draftOutbound = draftPushes.find((item) => item.step === 'outbound') || {}
  expect('草稿订单：确认动作可下推', draftConfirm.enabled === true && draftConfirm.status === 'ready')
  expect('草稿订单：其余动作待前置并说明先确认', draftOutbound.status === 'waiting' && /请先确认销售订单/.test(draftOutbound.reason))
  expect('草稿订单行级状态为待前置', draftDetail.data.row.push_status === 'waiting' && Number(draftDetail.data.row.push_available_count) === 0)

  const closedDetail = await call('GET', flowPath('sales', salesClosed.id))
  const closedPushes = (closedDetail.data && closedDetail.data.available_pushes) || []
  expect('已关闭订单行级状态为已关闭', closedDetail.data.row.push_status === 'blocked' && Number(closedDetail.data.row.push_available_count) === 0)
  expect('已关闭订单全部动作禁用并说明原因', closedPushes.length === 6 &&
    closedPushes.every((item) => item.enabled === false && item.status === 'blocked' && /订单已关闭/.test(item.reason)))

  const draftPushDenied = await call('POST', pushPath('sales', salesDraft.id), { step: 'outbound' })
  expect('草稿订单直接下推被拒绝', draftPushDenied.status === 400 && /请先确认销售订单/.test(draftPushDenied.data && draftPushDenied.data.error),
    draftPushDenied.data && draftPushDenied.data.error)
  const closedPushDenied = await call('POST', pushPath('sales', salesClosed.id), { step: 'outbound' })
  expect('已关闭订单下推被拒绝', closedPushDenied.status === 400 && /订单已关闭/.test(closedPushDenied.data && closedPushDenied.data.error),
    closedPushDenied.data && closedPushDenied.data.error)
  expect('失败下推不写 document_links', count('SELECT COUNT(*) AS n FROM document_links') === linksBefore)

  console.log('\n[9] 单张下推与重复下推')
  const firstPush = await call('POST', pushPath('sales', salesBom.id), { step: 'outbound' })
  const outboundDoc = firstPush.data && Array.isArray(firstPush.data.created) ? firstPush.data.created[0] : null
  expect('销售出库下推成功并返回 created', firstPush.status === 200 && Boolean(outboundDoc) &&
    outboundDoc.type === 'sales_outbound' && /^CK-/.test(String(outboundDoc.number)), outboundDoc && outboundDoc.number)
  expect('下推后写入 document_links', count('SELECT COUNT(*) AS n FROM document_links WHERE source_type = ? AND source_id = ? AND target_type = ?',
    ['sales_order', Number(salesBom.id), 'sales_outbound']) === 1)
  expect('下推后出库单为草稿', one('SELECT status FROM sales_outbounds WHERE id = ?', [Number(outboundDoc.id)]).status === 'draft')
  const afterOutbound = await call('GET', flowPath('sales', salesBom.id))
  const afterOutboundPushes = afterOutbound.data.available_pushes || []
  const outboundAfter = afterOutboundPushes.find((item) => item.step === 'outbound') || {}
  expect('已存在草稿时出库动作变为存在草稿并说明原因', outboundAfter.enabled === false && outboundAfter.status === 'draft' &&
    /未过账的销售出库单草稿/.test(outboundAfter.reason), outboundAfter.reason)
  expect('草稿未过账不影响未出库数量口径', outboundAfter.available_qty === 5 && outboundAfter.pushed_qty === 0)
  expect('其余动作仍可下推（行级状态保持可下推）', afterOutbound.data.row.push_status === 'ready' &&
    Number(afterOutbound.data.row.push_available_count) >= 2)
  const repeated = await call('POST', pushPath('sales', salesBom.id), { step: 'outbound' })
  expect('重复下推同一订单被拒绝并返回中文原因', repeated.status === 400 &&
    /已存在未过账的销售出库单草稿/.test(repeated.data && repeated.data.error), repeated.data && repeated.data.error)
  expect('重复下推不新增单据与链路',
    count('SELECT COUNT(*) AS n FROM sales_outbounds WHERE order_id = ?', [Number(salesBom.id)]) === 1 &&
    count('SELECT COUNT(*) AS n FROM document_links WHERE source_type = ? AND source_id = ?', ['sales_order', Number(salesBom.id)]) === 1)

  console.log('\n[10] 批量下推服务端口径：成功 / 失败汇总，互不影响')
  const batchTargets = [salesBom, salesPlainA, salesPlainB]
  const batchResults = []
  for (const order of batchTargets) {
    const response = await call('POST', pushPath('sales', order.id), { step: 'outbound' })
    if (response.status === 200 && response.data && response.data.ok) {
      const created = Array.isArray(response.data.created) ? response.data.created : []
      batchResults.push({ number: order.number, ok: true, message: created.map((item) => item.number).join('、') })
    } else {
      batchResults.push({ number: order.number, ok: false, message: (response.data && response.data.error) || '下推失败' })
    }
  }
  const batchSuccess = batchResults.filter((item) => item.ok).length
  const batchFailures = batchResults.filter((item) => !item.ok)
  expect('批量下推 3 张：2 张成功 1 张失败', batchSuccess === 2 && batchFailures.length === 1,
    batchResults.map((item) => item.number + ':' + (item.ok ? '成功' : '失败')).join(','))
  expect('批量失败行返回可读原因', batchFailures.length === 1 && /未过账的销售出库单草稿/.test(batchFailures[0].message), batchFailures[0] && batchFailures[0].message)
  expect('批量成功行各自生成出库草稿', count("SELECT COUNT(*) AS n FROM sales_outbounds WHERE status = 'draft' AND order_id IN (?, ?)",
    [Number(salesPlainA.id), Number(salesPlainB.id)]) === 2)
  expect('批量失败行未重复生成出库草稿', count('SELECT COUNT(*) AS n FROM sales_outbounds WHERE order_id = ?', [Number(salesBom.id)]) === 1)

  const batchInvoice = []
  for (const order of [salesPlainA, salesPlainB]) {
    const response = await call('POST', pushPath('sales', order.id), { step: 'invoice' })
    batchInvoice.push(response.status === 200 && response.data && response.data.ok)
  }
  expect('批量下推销售发票：2 张全部成功', batchInvoice.every(Boolean))
  const invoiceDetail = await call('GET', flowPath('sales', salesPlainA.id))
  const invoicePush = (invoiceDetail.data.available_pushes || []).find((item) => item.step === 'invoice') || {}
  expect('开票后发票动作变为存在草稿', invoicePush.enabled === false && invoicePush.status === 'draft' && /未过账的销售发票草稿/.test(invoicePush.reason))

  console.log('\n[11] 生产工单下推与 available 状态推进')
  const workOrderPush = await call('POST', pushPath('sales', salesBom.id), { step: 'work-order' })
  const workOrderDoc = workOrderPush.data && Array.isArray(workOrderPush.data.created) ? workOrderPush.data.created[0] : null
  expect('销售订单下推生产工单成功', workOrderPush.status === 200 && Boolean(workOrderDoc) && workOrderDoc.type === 'work_order',
    workOrderDoc && workOrderDoc.number)
  const afterWorkOrder = await call('GET', flowPath('sales', salesBom.id))
  const workOrderAfter = (afterWorkOrder.data.available_pushes || []).find((item) => item.step === 'work-order') || {}
  expect('生产工单全部下达后可下推数量归零', workOrderAfter.enabled === false && workOrderAfter.status === 'done' &&
    workOrderAfter.available_qty === 0 && /已全部下达生产工单/.test(workOrderAfter.reason), workOrderAfter.reason)

  console.log('\n[12] 采购订单批量下推：入库 / 发票 / 付款失败汇总')
  const purchaseBatch = []
  for (const order of [purchaseA, purchaseB]) {
    const response = await call('POST', pushPath('purchase', order.id), { step: 'inbound' })
    purchaseBatch.push(response.status === 200 && response.data && response.data.ok)
  }
  expect('采购批量入库：2 张全部成功', purchaseBatch.every(Boolean))
  const purchaseRepeated = await call('POST', pushPath('purchase', purchaseA.id), { step: 'inbound' })
  expect('重复采购入库被拒绝', purchaseRepeated.status === 400 && /未过账的采购入库单草稿/.test(purchaseRepeated.data && purchaseRepeated.data.error),
    purchaseRepeated.data && purchaseRepeated.data.error)
  const purchaseInvoiceBatch = []
  for (const order of [purchaseA, purchaseB]) {
    const response = await call('POST', pushPath('purchase', order.id), { step: 'invoice' })
    purchaseInvoiceBatch.push(response.status === 200 && response.data && response.data.ok)
  }
  expect('采购批量开票：2 张全部成功', purchaseInvoiceBatch.every(Boolean))
  const paymentBatch = []
  for (const order of [purchaseA, purchaseB]) {
    const response = await call('POST', pushPath('purchase', order.id), { step: 'payment' })
    paymentBatch.push({ ok: response.status === 200, message: (response.data && response.data.error) || '' })
  }
  expect('付款动作前置未完成时批量全部失败并逐条给原因', paymentBatch.every((item) => !item.ok) &&
    paymentBatch.every((item) => /暂无未核销应付单|请先过账采购发票/.test(item.message)), paymentBatch.map((item) => item.message).join('；'))
  const purchaseDetail = await call('GET', flowPath('purchase', purchaseA.id))
  const purchaseRow = purchaseDetail.data.row
  expect('采购订单行级状态与数量口径', Number(purchaseRow.push_total_count) === 3 &&
    Number(purchaseRow.push_available_count) === 0 && purchaseRow.push_status === 'draft',
  'status=' + purchaseRow.push_status + ' available=' + purchaseRow.push_available_count)

  console.log('\n[13] document_links 下查关系：双向扫描与目标路由类型')
  const linkDetail = await call('GET', flowPath('sales', salesPlainA.id))
  const links = linkDetail.data.links || []
  expect('详情返回 links 下查关系', links.length >= 2)
  const outboundLink = links.find((link) => link.type === 'sales_outbound') || {}
  const invoiceLink = links.find((link) => link.type === 'sales_invoice') || {}
  expect('下推单据出现在下查关系且带路由类型', outboundLink.route_type === 'sales_outbound' &&
    invoiceLink.route_type === 'sales_invoice' && outboundLink.direction === 'down' && invoiceLink.direction === 'down',
  'routes=' + links.map((link) => link.type).join(','))
  expect('下查关系保留单据编号 / 状态 / 金额', /^CK-/.test(String(outboundLink.number)) && outboundLink.status === 'draft' &&
    Number(outboundLink.amount) > 0 && Boolean(outboundLink.id))
  expect('下查关系保留 document_links 两端类型与主键', outboundLink.source_type === 'sales_order' &&
    Number(outboundLink.source_id) === Number(salesPlainA.id) && outboundLink.target_type === 'sales_outbound' &&
    Number(outboundLink.target_id) === Number(outboundLink.id))
  expect('下查关系类型全部可映射到客户端列表页', links.every((link) => DOC_ROUTES.some((item) => item.type === link.type && item.page)))
  const workOrderLinkDetail = await call('GET', flowPath('sales', salesBom.id))
  const workOrderLinks = workOrderLinkDetail.data.links || []
  expect('生产工单下推后出现在下查关系', workOrderLinks.some((link) => link.type === 'work_order' &&
    link.route_type === 'work_order' && link.number === workOrderDoc.number))

  // 反向写入：从下游单据指回订单，验证下查关系不依赖方向
  const reverseWorkOrderId = Number(run('INSERT INTO work_orders (number, date, period, material_id, bom_id, qty, completed_qty, '
    + 'plan_start, plan_end, workshop, priority, remark, status, created_at) '
    + 'VALUES (?, ?, ?, ?, NULL, 1, 0, ?, ?, ?, ?, ?, ?, ?)',
  ['WO-FLOW-BATCH-REVERSE', DAY, PERIOD, Number(bomMaterial.id), DAY, DAY, '', 'normal', '反向链路验收', 'planned', DAY]).lastInsertRowid)
  run('INSERT INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['work_order', reverseWorkOrderId, 'sales_order', Number(salesPlainB.id), 'push', DAY + ' 10:00:00'])
  const reverseDetail = await call('GET', flowPath('sales', salesPlainB.id))
  const reverseLink = (reverseDetail.data.links || []).find((link) => link.type === 'work_order' && Number(link.id) === reverseWorkOrderId) || {}
  expect('document_links 反向写入也能解析成上查关系', reverseLink.route_type === 'work_order' && reverseLink.direction === 'up' &&
    reverseLink.number === 'WO-FLOW-BATCH-REVERSE', JSON.stringify(reverseLink.type || ''))
  run('INSERT INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ['sales_order', Number(salesPlainA.id), 'sales_outbound', 999999, 'push', DAY + ' 10:00:00'])
  const ghostDetail = await call('GET', flowPath('sales', salesPlainA.id))
  expect('已删除的目标单据不会出现在下查关系', !(ghostDetail.data.links || []).some((link) => Number(link.id) === 999999))

  console.log('\n[14] 列表行下推状态与汇总接口')
  const salesList = await call('GET', '/erp/api/flow/orders?type=sales&page=1&pageSize=50')
  const listRows = salesList.data.rows || []
  const confirmedRows = listRows.filter((row) => row.status === 'confirmed')
  expect('流程列表返回行级下推状态与计数', listRows.length > 0 && listRows.every((row) =>
    ROW_PUSH_STATUSES.includes(row.push_status) && Number(row.push_total_count) === 5 &&
    Number.isFinite(Number(row.push_available_count))))
  expect('已确认订单可下推计数大于零', confirmedRows.some((row) => Number(row.push_available_count) > 0))
  expect('草稿订单没有可下推动作', listRows.filter((row) => row.status === 'draft').every((row) => Number(row.push_available_count) === 0))
  expect('列表不返回完整 available_pushes（按需详情加载）', listRows.every((row) => row.available_pushes === undefined))
  const purchaseList = await call('GET', '/erp/api/flow/orders?type=purchase&page=1&pageSize=50')
  expect('采购流程列表返回下推状态', (purchaseList.data.rows || []).every((row) => Number(row.push_total_count) === 3))
  const summary = await call('GET', '/erp/api/flow/summary')
  expect('流程汇总接口仍可用', summary.status === 200 && summary.data.ok === true &&
    Number(summary.data.sales.total) >= 5 && Number(summary.data.purchase.total) >= 3)

  console.log('\n[15] 权限与事务边界')
  store.setCurrentUser(Number(cashierUser.id))
  const deniedPush = await call('POST', pushPath('sales', salesPlainB.id), { step: 'invoice' })
  expect('出纳无业务写权限：下推返回 403', deniedPush.status === 403 && /权限/.test(deniedPush.data && deniedPush.data.error),
    String(deniedPush.status) + ' ' + (deniedPush.data && deniedPush.data.error))
  const readAllowed = await call('GET', flowPath('sales', salesPlainB.id))
  expect('只读查看流程不受写权限限制', readAllowed.status === 200 && readAllowed.data && readAllowed.data.row)
  store.setCurrentUser(Number(adminUser.id))
  const vouchersAfter = count('SELECT COUNT(*) AS n FROM vouchers')
  const movementsAfter = count('SELECT COUNT(*) AS n FROM inventory_movements')
  const linksAfter = count('SELECT COUNT(*) AS n FROM document_links')
  expect('下推只生成草稿：不新增凭证', vouchersAfter === vouchersBefore, vouchersBefore + ' → ' + vouchersAfter)
  expect('下推只生成草稿：不新增库存流水', movementsAfter === movementsBefore, movementsBefore + ' → ' + movementsAfter)
  expect('每次成功下推都登记一条链路', linksAfter > linksBefore, linksBefore + ' → ' + linksAfter)
  const pushAudits = count("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'flow.push'")
  expect('下推动作写入审计', pushAudits >= 8, 'audit=' + pushAudits)
  const draftDocs = one("SELECT COUNT(*) AS n FROM sales_outbounds WHERE status = 'draft'")
  expect('生成的出库单全部保持草稿', Number(draftDocs.n) >= 3, 'drafts=' + draftDocs.n)

  server.closeAllConnections()
  server.close()
  store.close()
  try { cleanup() } catch { /* 清理失败不影响验收结论 */ }

  console.log('\n[16] 客户端跳转定位：focus 写入与消费')
  const focusStorage = new Map()
  global.window = {
    sessionStorage: {
      getItem: (key) => (focusStorage.has(String(key)) ? focusStorage.get(String(key)) : null),
      setItem: (key, value) => { focusStorage.set(String(key), String(value)) },
      removeItem: (key) => { focusStorage.delete(String(key)) },
    },
  }
  const focus = await import(path.join(ERP_DIR, 'focus.js'))
  expect('focus.js 的 DOCUMENT_PAGE_MAP 覆盖全部下查类型',
    DOC_ROUTES.every((item) => focus.DOCUMENT_PAGE_MAP[item.type] === item.page))
  for (const item of DOC_ROUTES) {
    focusStorage.clear()
    const written = focus.setEntityFocus({ page: item.page, type: item.type, id: 7, number: 'TEST-7' })
    const consumed = focus.consumeEntityFocus(item.page)
    expect('focus 深链 ' + item.type + ' → ' + item.page, written === true && Boolean(consumed) &&
      consumed.type === item.type && Number(consumed.id) === 7 && Number(consumed.detail) === 1 && consumed.number === 'TEST-7')
  }
  focusStorage.clear()
  let navigatedPage = ''
  const opened = focus.openDocumentDetail('sales_outbound', 9, 'CK-DEEP-LINK', (page) => { navigatedPage = String(page) })
  const openedFocus = focus.consumeEntityFocus('sales-outbounds')
  expect('openDocumentDetail 写定位并跳转对应列表页', opened === true && navigatedPage === 'sales-outbounds' &&
    Boolean(openedFocus) && Number(openedFocus.id) === 9 && openedFocus.type === 'sales_outbound')
  delete global.window

  console.log('\n[17] 客户端服务端渲染冒烟（不写插件构建产物）')
  let bundler = null
  try { bundler = await import(path.join(REPO, 'node_modules/esbuild/lib/main.js')) } catch { bundler = null }
  if (!bundler) {
    console.log('  - 跳过页面 JSX 构建与服务端渲染检查（未找到 esbuild）')
  } else {
    const ssrDir = path.join(HOME, 'ssr')
    fs.mkdirSync(ssrDir, { recursive: true })
    const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
    const entryFile = path.join(ssrDir, 'entry.jsx')
    fs.writeFileSync(entryFile, [
      "import React from 'react'",
      "import { renderToStaticMarkup } from 'react-dom/server'",
      "import { ErpContext } from '" + clientDir + "/hooks.js'",
      "import SalesOrdersPage from '" + clientDir + "/pages/supply/sales-orders.jsx'",
      "import PurchaseOrdersPage from '" + clientDir + "/pages/supply/purchase-orders.jsx'",
      "import { DocumentFlowDrawer } from '" + clientDir + "/doc-flow.jsx'",
      'const context = {',
      "  bootstrap: { company: { short_name: '启明精密' }, periods: [{ period: '2026-12', status: 'open' }] },",
      '  refreshBootstrap: () => {}, refreshTick: 0, page: "sales-orders", pageInfo: {}, navigate: () => {},',
      '  currentPeriod: "2026-12", setCurrentPeriod: () => {},',
      "  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },",
      "  role: 'admin', permissions: ['business.write'], can: () => true,",
      '  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},',
      '}',
      'const wrap = (node) => renderToStaticMarkup(React.createElement(ErpContext.Provider, { value: context }, node))',
      'export function renderSalesPage() { return wrap(React.createElement(SalesOrdersPage)) }',
      'export function renderPurchasePage() { return wrap(React.createElement(PurchaseOrdersPage)) }',
      "export function renderFlowDrawer() { return wrap(React.createElement(DocumentFlowDrawer, { open: true, type: 'sales_order', id: 1, onClose: () => {}, navigate: () => {}, onOpenDocument: () => {} })) }",
      '',
    ].join('\n'))
    const outfile = path.join(ssrDir, 'bundle.cjs')
    await bundler.build({
      entryPoints: [entryFile],
      bundle: true,
      outfile,
      platform: 'node',
      format: 'cjs',
      jsx: 'automatic',
      nodePaths: [path.join(REPO, 'node_modules')],
      logLevel: 'silent',
    })
    global.window = {
      __ERP_CONTEXT__: { page: 'sales-orders', user: '张慧', org: '默认组织' },
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
    }
    global.document = {
      addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {},
      head: {}, createElement: () => ({}), querySelector: () => null,
    }
    const { createRequire } = await import('node:module')
    const nodeRequire = createRequire(path.join(REPO, 'package.json'))
    const ssr = nodeRequire(outfile)
    const salesHtml = ssr.renderSalesPage()
    expect('销售订单页可服务端渲染', salesHtml.includes('销售订单') && salesHtml.includes('导出 CSV') &&
      salesHtml.includes('新增销售订单') && salesHtml.includes('价税合计'), String(salesHtml.length) + ' 字符')
    const purchaseHtml = ssr.renderPurchasePage()
    expect('采购订单页可服务端渲染', purchaseHtml.includes('采购订单') && purchaseHtml.includes('导出 CSV') &&
      purchaseHtml.includes('新增采购订单'), String(purchaseHtml.length) + ' 字符')
    const drawerHtml = ssr.renderFlowDrawer()
    expect('DocumentFlowDrawer 可服务端渲染', drawerHtml.includes('销售订单') && drawerHtml.includes('只读联查') &&
      drawerHtml.includes('正在读取'), String(drawerHtml.length) + ' 字符')
    delete global.window
    delete global.document
  }

  console.log('')
  if (failed) {
    console.log('验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  } else {
    console.log('验收通过：' + passed + ' 项全部通过')
  }
}

main().catch((error) => {
  console.error('验收异常：' + (error && error.stack ? error.stack : String(error)))
  process.exitCode = 1
})
