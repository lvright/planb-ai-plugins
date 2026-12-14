#!/usr/bin/env node
/**
 * 审批操作全局修正验收。
 *
 * 覆盖三块：
 * 1) 源码断言：提审文案改为提交审核（含 none 状态「未提交审核」）、审批中心的批量审核入口、
 *    业务列表批量提交审核入口、已通过 / 已驳回 / 已撤销单据不再显示「查看审批」等审批动作、
 *    管理员自批豁免与普通角色职责分离的前后端判断；
 * 2) 临时账套运行时：管理员自批（本人提交、本人通过 / 驳回）、普通角色不能自审但第二个会计
 *    可以审批、管理员可代批角色节点、审批结论回写订单 approval_status；
 * 3) 批量审批接口：按逐条 approve / reject 接口批量处理，已处理行再次提交被拒绝（客户端据此跳过，
 *    验收里验证宿主返回「仅待审批」），规则预审阻断返回中文原因可逐条提示。
 *
 * 只使用临时目录与本地回环服务，不触碰本机账套，不访问外部网络；模型服务由测试内 mock 提供。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-approval-ux-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const ERP_DIR = path.join(PLUGIN, 'client', 'erp')
const HOST_DIR = path.join(PLUGIN, 'host')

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

/** 业务列表页面：批量提交审核与「查看审批」只看待审批申请的源码断言。 */
const BUSINESS_PAGES = [
  { key: 'sales-orders', file: path.join(ERP_DIR, 'pages/supply/sales-orders.jsx'), label: '销售订单' },
  { key: 'purchase-orders', file: path.join(ERP_DIR, 'pages/supply/purchase-orders.jsx'), label: '采购订单' },
  { key: 'sales-quotations', file: path.join(ERP_DIR, 'pages/supply/sales-quotations.jsx'), label: '销售报价' },
  { key: 'sales-contracts', file: path.join(ERP_DIR, 'pages/supply/sales-contracts.jsx'), label: '销售合同' },
  { key: 'price-policies', file: path.join(ERP_DIR, 'pages/basedata/price-policies.jsx'), label: '价格政策', hasDetail: false },
  { key: 'subcontracts', file: path.join(ERP_DIR, 'pages/production/subcontracts.jsx'), label: '委外订单' },
]

const TEXT_FILES = [
  path.join(HOST_DIR, 'services/approvals.js'),
  path.join(HOST_DIR, 'services/approval-flows.js'),
  path.join(ERP_DIR, 'ui.jsx'),
  path.join(ERP_DIR, 'pages/supply/approval-launch.jsx'),
  path.join(ERP_DIR, 'pages/system/approvals.jsx'),
  ...BUSINESS_PAGES.map((item) => item.file),
]

async function main() {
  console.log('planb-erp 审批操作全局验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  console.log('\n[1] 源码断言：文案统一为「提交审核」')
  for (const item of BUSINESS_PAGES) {
    const source = readSource(item.file)
    expect(item.label + '页面含「批量提交审核」批量入口', source.includes('批量提交审核') && source.includes('submitApprovalBatch'))
    expect(item.label + '页面不再出现「提审」写法', !source.includes('提审'))
    expect(item.label + '页面导出使用审批状态标签', /approvalStatusMeta\(row\.approval_status\)\.label/.test(source))
  }
  for (const file of TEXT_FILES) {
    expect('无「提审」残留：' + path.relative(PLUGIN, file), !readSource(file).includes('提审'))
  }
  const approvalsHost = readSource(path.join(HOST_DIR, 'services/approvals.js'))
  const flowsHost = readSource(path.join(HOST_DIR, 'services/approval-flows.js'))
  const launchClient = readSource(path.join(ERP_DIR, 'pages/supply/approval-launch.jsx'))
  const approvalsClient = readSource(path.join(ERP_DIR, 'pages/system/approvals.jsx'))
  const uiSource = readSource(path.join(ERP_DIR, 'ui.jsx'))
  expect('宿主审批状态 none 标签为「未提交审核」', approvalsHost.includes("none: '未提交审核'"))
  expect('宿主订单确认门槛 none 标签为「未提交审核」', flowsHost.includes("none: '未提交审核'"))
  expect('客户端审批状态 none 标签为「未提交审核」', launchClient.includes("none: { label: '未提交审核'"))
  expect('行操作短标签映射改为「提交审核」', uiSource.includes("'发起审批': '提交审核'"))

  console.log('\n[2] 源码断言：管理员自批豁免 / 普通角色职责分离')
  expect('宿主 assertDecidable 仅非管理员校验申请人回避',
    /if \(role !== 'admin' && isSamePerson\(row\.applicant, actor\)\)/.test(approvalsHost))
  expect('客户端 canApprove 仅非管理员排除本人提交',
    /role !== 'admin' && samePerson\(row, roleName\)/.test(approvalsClient))
  expect('客户端审批动作汇总跳过原因', approvalsClient.includes('approveBlockReason'))
  expect('客户端批量审核按钮文案「批量审核通过」', approvalsClient.includes("label: '批量审核通过'"))
  expect('客户端批量审核按钮文案「批量驳回」', approvalsClient.includes("label: '批量驳回'"))
  expect('审批中心 DataTable 接入 batchActions', approvalsClient.includes('batchActions={batchActions}'))
  expect('批量审核弹窗统一填写意见 / 驳回原因', approvalsClient.includes("batchState.action === 'reject' ? '驳回原因' : '审批意见'"))

  console.log('\n[3] 源码断言：已通过 / 已驳回 / 已撤销不再显示审批动作')
  for (const item of BUSINESS_PAGES) {
    const source = readSource(item.file)
    const hasDetail = item.hasDetail !== false
    const viewGuard = /if \(row\.approval_status === 'pending'\) \{\s*items\.push\(\{ key: 'approval-view'/
    const detailGuard = hasDetail ? /detailRow\.approval_status === 'pending' \? \(/ : true
    const oldRow = /row\.approval_status === 'pending' \|\| row\.approval_status === 'approved'/
    const oldDetail = /detailRow\.approval_status === 'pending' \|\| detailRow\.approval_status === 'approved'/
    const oldAny = /detailRow\.approval_status && detailRow\.approval_status !== 'none'/
    expect(item.label + '「查看审批」仅待审批申请显示', viewGuard.test(source) && detailGuard)
    expect(item.label + '不再对已通过 / 已驳回 / 已撤销显示审批动作', !oldRow.test(source) && !oldDetail.test(source) && !oldAny.test(source))
    expect(item.label + '提交审核动作仍按 canLaunchApproval 判断',
      /canLaunchApproval\(row\.approval_status\)/.test(source) &&
      (!hasDetail || /canLaunchApproval\(detailRow\.approval_status\)/.test(source)))
  }

  console.log('\n[4] 源码断言：批量提交审核复用同一份申请载荷')
  for (const name of ['approvalPayloadOf', 'launchApprovalBatch', 'toastApprovalBatchResult', 'submitApprovalBatch']) {
    expect('approval-launch.jsx 导出 ' + name, new RegExp('export (async )?function ' + name).test(launchClient))
  }
  expect('批量提交审核逐条提示失败原因', /for \(const item of failures\) toast/.test(launchClient))

  console.log('\n[5] 临时账套与回环接口')
  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  const flows = await import(path.join(PLUGIN, 'host/services/approval-flows.js'))
  flows.ensureApprovalFlowSeed(db)
  // 预审默认只跑本地规则；批量用例统一关闭，单独的规则阻断用例再打开销售订单预审
  run('UPDATE approval_flows SET ai_precheck = 0')

  const llm = { available: async () => false, complete: async () => '' }
  const { apply } = await import(path.join(PLUGIN, 'host/index.js'))
  const routes = []
  const ctx = {
    dir: PLUGIN_DIR,
    logger,
    llm: {
      available: () => llm.available(),
      complete: (input) => llm.complete(input),
    },
    tools: { register() { return () => {} } },
    webServer: {
      register(input) { routes.push(input); return () => {} },
      tapIndex() { return () => {} },
    },
  }
  const cleanup = apply(ctx, {})
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = routes.find((item) => item.kind === 'prefix' ? pathname === item.path || pathname.startsWith(item.path + '/') : pathname === item.path)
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

  const users = all("SELECT id, username, display_name, role FROM users WHERE status = 'active' ORDER BY id")
  const adminUser = users.find((row) => row.role === 'admin')
  const accountantUser = users.find((row) => row.role === 'accountant')
  expect('账套存在管理员与会计账号', Boolean(adminUser) && Boolean(accountantUser))
  const created2 = run("INSERT INTO users (username, display_name, role, status, created_at) VALUES (?, ?, 'accountant', 'active', ?)",
    ['accountant2', '李强', '2026-12-09 09:00:00'])
  const accountant2Id = Number(created2.lastInsertRowid)
  const accountant2 = one('SELECT id, username, display_name, role FROM users WHERE id = ?', [accountant2Id])
  expect('新增第二个会计账号用于职责分离', Boolean(accountant2) && accountant2.role === 'accountant')
  const asAdmin = () => store.setCurrentUser(Number(adminUser.id))
  const asAccountant = () => store.setCurrentUser(Number(accountantUser.id))
  const asAccountant2 = () => store.setCurrentUser(accountant2Id)
  asAdmin()

  const customerId = Number(one('SELECT id FROM customers ORDER BY id LIMIT 1').id)
  const materialId = Number(one('SELECT id FROM materials ORDER BY id LIMIT 1').id)
  const warehouseId = Number(one('SELECT id FROM warehouses ORDER BY id LIMIT 1').id)

  /** 新建一张小额草稿销售订单，供审批用例使用。 */
  async function createOrder() {
    const response = await call('POST', '/erp/api/sales/orders', {
      date: '2026-12-08',
      customer_id: customerId,
      salesman: '陈峰',
      warehouse_id: warehouseId,
      lines: [{ material_id: materialId, qty: 1, price: 1000, tax_rate: 13 }],
    })
    if (response.status !== 200 || !response.data || !response.data.ok) {
      throw new Error('新建销售订单失败：' + JSON.stringify(response.data))
    }
    return response.data.row
  }

  /** 以当前操作员身份为订单提交审核申请。 */
  async function launchApproval(order, amountOverride) {
    const response = await call('POST', '/erp/api/approvals', {
      doc_type: 'sales_order',
      doc_id: Number(order.id),
      doc_number: order.number,
      title: '销售订单 ' + order.number + ' 审批',
      amount: amountOverride === undefined ? Number(order.total) || 0 : amountOverride,
    })
    return response
  }

  async function approvalCountOf(orderId) {
    return all("SELECT id, status FROM approval_requests WHERE doc_type = 'sales_order' AND doc_id = ? ORDER BY id", [Number(orderId)])
  }

  console.log('\n[6] 管理员自批：本人提交的申请本人可以通过 / 驳回')
  asAdmin()
  const orderA = await createOrder()
  let launched = await launchApproval(orderA)
  expect('管理员提交本人销售订单审批成功', launched.status === 200 && launched.data && launched.data.ok, launched.data && launched.data.error)
  const requestA = launched.data && launched.data.row ? launched.data.row : null
  expect('提交后订单 approval_status=pending',
    one('SELECT approval_status FROM sales_orders WHERE id = ?', [Number(orderA.id)]).approval_status === 'pending')
  let decided = await call('POST', '/erp/api/approvals/' + requestA.id + '/approve', { comment: '管理员自批通过' })
  expect('管理员可以审批自己提交的申请（核心修正）',
    decided.status === 200 && decided.data && decided.data.ok && decided.data.row.status === 'approved',
    decided.data && decided.data.error)
  expect('自批通过后订单 approval_status=approved',
    one('SELECT approval_status FROM sales_orders WHERE id = ?', [Number(orderA.id)]).approval_status === 'approved')
  const confirmed = await call('POST', '/erp/api/sales/orders/' + Number(orderA.id) + '/confirm')
  expect('审批通过后订单可以确认', confirmed.status === 200 && confirmed.data && confirmed.data.ok,
    confirmed.data && confirmed.data.error)

  const orderB = await createOrder()
  launched = await launchApproval(orderB)
  const requestB = launched.data && launched.data.row
  decided = await call('POST', '/erp/api/approvals/' + requestB.id + '/reject', { reason: '管理员自驳回验收' })
  expect('管理员可以驳回自己提交的申请',
    decided.status === 200 && decided.data && decided.data.row.status === 'rejected',
    decided.data && decided.data.error)
  expect('自驳回后订单 approval_status=rejected',
    one('SELECT approval_status FROM sales_orders WHERE id = ?', [Number(orderB.id)]).approval_status === 'rejected')

  console.log('\n[7] 普通角色职责分离：申请人不能自审，其他会计可以审批')
  asAccountant()
  const orderC = await createOrder()
  launched = await launchApproval(orderC)
  const requestC = launched.data && launched.data.row
  expect('会计提交本人销售订单审批成功', launched.status === 200 && Boolean(requestC), launched.data && launched.data.error)
  const selfApprove = await call('POST', '/erp/api/approvals/' + requestC.id + '/approve', {})
  expect('普通角色审批自己提交的申请被拒绝',
    selfApprove.status === 400 && /申请人不能审批自己的单据/.test(selfApprove.data && selfApprove.data.error),
    selfApprove.data && selfApprove.data.error)
  asAccountant2()
  decided = await call('POST', '/erp/api/approvals/' + requestC.id + '/approve', { comment: '另一会计复核通过' })
  expect('第二个会计可以审批他人提交的申请',
    decided.status === 200 && decided.data && decided.data.row.status === 'approved',
    decided.data && decided.data.error)

  asAccountant()
  const orderD = await createOrder()
  launched = await launchApproval(orderD)
  const requestD = launched.data && launched.data.row
  asAdmin()
  decided = await call('POST', '/erp/api/approvals/' + requestD.id + '/approve', {})
  expect('管理员可以代批角色节点上的他人申请',
    decided.status === 200 && decided.data && decided.data.row.status === 'approved',
    decided.data && decided.data.error)

  console.log('\n[8] 批量审批接口：批量通过 / 批量驳回 / 已处理行跳过')
  asAdmin()
  const approveOrders = []
  const approveRequests = []
  for (let index = 0; index < 2; index += 1) {
    const order = await createOrder()
    const response = await launchApproval(order)
    approveOrders.push(order)
    approveRequests.push(response.data && response.data.row)
  }
  let batchSuccess = 0
  const batchFailures = []
  for (const request of approveRequests) {
    const response = await call('POST', '/erp/api/approvals/' + request.id + '/approve', { comment: '批量审核通过验收' })
    if (response.status === 200 && response.data && response.data.row.status === 'approved') batchSuccess += 1
    else batchFailures.push(response.data && response.data.error)
  }
  expect('批量通过接口：选中申请全部通过', batchSuccess === 2 && !batchFailures.length, batchFailures.join('；'))
  const approvedStatuses = approveOrders.map((order) => one('SELECT approval_status FROM sales_orders WHERE id = ?', [Number(order.id)]).approval_status)
  expect('批量通过后订单审批状态全部 approved', approvedStatuses.every((status) => status === 'approved'), approvedStatuses.join(','))
  const repeatApprove = await call('POST', '/erp/api/approvals/' + approveRequests[0].id + '/approve', {})
  expect('已通过申请再次审批被拒绝（批量时跳过不可批行）',
    repeatApprove.status === 400 && /仅待审批的申请可以处理/.test(repeatApprove.data && repeatApprove.data.error),
    repeatApprove.data && repeatApprove.data.error)

  const rejectOrders = []
  const rejectRequests = []
  for (let index = 0; index < 2; index += 1) {
    const order = await createOrder()
    const response = await launchApproval(order)
    rejectOrders.push(order)
    rejectRequests.push(response.data && response.data.row)
  }
  let rejectSuccess = 0
  for (const request of rejectRequests) {
    const response = await call('POST', '/erp/api/approvals/' + request.id + '/reject', { reason: '批量驳回验收原因' })
    if (response.status === 200 && response.data && response.data.row.status === 'rejected') rejectSuccess += 1
  }
  expect('批量驳回接口：选中申请全部驳回', rejectSuccess === 2)
  const rejectedRow = one('SELECT decision_comment FROM approval_requests WHERE id = ?', [Number(rejectRequests[0].id)])
  expect('批量驳回共用一次驳回原因', rejectedRow && rejectedRow.decision_comment === '批量驳回验收原因')
  const rejectedStatuses = rejectOrders.map((order) => one('SELECT approval_status FROM sales_orders WHERE id = ?', [Number(order.id)]).approval_status)
  expect('批量驳回后订单审批状态全部 rejected', rejectedStatuses.every((status) => status === 'rejected'), rejectedStatuses.join(','))
  const listAfterBatch = await call('GET', '/erp/api/approvals?docType=sales_order&pageSize=100')
  expect('审批中心列表返回批量处理后的申请与状态',
    listAfterBatch.status === 200 && Array.isArray(listAfterBatch.data.rows) &&
    listAfterBatch.data.rows.filter((row) => row.status === 'approved').length >= 2 &&
    listAfterBatch.data.rows.filter((row) => row.status === 'rejected').length >= 2)

  console.log('\n[9] 文案与状态查询：订单确认门槛提示「未提交审核」')
  asAdmin()
  const orderE = await createOrder()
  const gate = await call('POST', '/erp/api/sales/orders/' + Number(orderE.id) + '/confirm')
  expect('未提交审核订单确认被拒绝',
    gate.status === 400 && /需审批通过后才能确认/.test(gate.data && gate.data.error), gate.data && gate.data.error)
  expect('订单确认门槛报错文案使用「未提交审核」',
    /当前审批状态：未提交审核/.test(gate.data && gate.data.error), gate.data && gate.data.error)
  const latest = await call('GET', '/erp/api/approvals/latest?docType=sales_order&docId=' + Number(orderA.id))
  expect('最新审批查询返回已通过状态',
    latest.status === 200 && latest.data.rows.length === 1 && latest.data.rows[0].status === 'approved')
  const pendingRow = one("SELECT id FROM approval_requests WHERE status = 'pending' ORDER BY id DESC LIMIT 1")
  const detail = pendingRow ? await call('GET', '/erp/api/approvals/' + Number(pendingRow.id)) : null
  expect('审批详情返回状态中文标签', Boolean(detail) && detail.status === 200 && detail.data.row.status_label === '待审批',
    detail && detail.data && detail.data.row && detail.data.row.status_label)

  console.log('\n[10] 智能预检阻断：批量提交时逐条提示中文原因')
  run("UPDATE approval_flows SET ai_precheck = 1 WHERE doc_type = 'sales_order'")
  const orderF = await createOrder()
  const blocked = await launchApproval(orderF, (Number(orderF.total) || 0) + 1)
  expect('审批金额与单据金额不一致时规则预检阻断',
    blocked.status === 400 && /智能预审（规则）阻断/.test(blocked.data && blocked.data.error) &&
    /审批金额与单据金额不一致/.test(blocked.data && blocked.data.error), blocked.data && blocked.data.error)
  const noneRequests = await approvalCountOf(orderF.id)
  expect('被阻断的单据不生成审批申请', noneRequests.length === 0, JSON.stringify(noneRequests))
  run("UPDATE approval_flows SET ai_precheck = 0 WHERE doc_type = 'sales_order'")

  console.log('\n[11] 客户端批量提交审核逻辑：载荷 / 汇总 / 逐条失败提示')
  const { createRequire } = await import('node:module')
  const nodeRequire = createRequire(path.join(REPO, 'package.json'))
  const { build } = await import('esbuild')
  const smokeDir = path.join(HOME, 'client-smoke')
  fs.mkdirSync(smokeDir, { recursive: true })
  const clientDir = path.join(PLUGIN, 'client', 'erp').split(path.sep).join('/')
  const smokeEntry = path.join(smokeDir, 'entry.jsx')
  fs.writeFileSync(smokeEntry, "export * from '" + clientDir + "/pages/supply/approval-launch.jsx'\n")
  const smokeBundle = path.join(smokeDir, 'bundle.cjs')
  await build({
    entryPoints: [smokeEntry],
    bundle: true,
    outfile: smokeBundle,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    nodePaths: [path.join(REPO, 'node_modules')],
    logLevel: 'silent',
  })
  const client = nodeRequire(smokeBundle)
  expect('批量提交审核客户端模块导出完整',
    ['approvalPayloadOf', 'launchApprovalBatch', 'toastApprovalBatchResult', 'submitApprovalBatch']
      .every((name) => typeof client[name] === 'function'))
  const payload = client.approvalPayloadOf('sales_order', { id: 7, number: 'XS-202612-0099', total: 1130 })
  expect('审批申请载荷带单据类型 / 主键 / 编号 / 标题 / 金额',
    payload.doc_type === 'sales_order' && payload.doc_id === 7 && payload.doc_number === 'XS-202612-0099' &&
    payload.title.includes('销售订单') && payload.amount === 1130 && payload.approver_role === 'accountant',
    JSON.stringify(payload))
  const policyPayload = client.approvalPayloadOf('sales_price_policy', { id: 3 }, {
    numberOf: (row) => 'XSJ-' + row.id,
    amountOf: (row) => 88,
    applicant: '张慧',
  })
  expect('价格政策按 numberOf / amountOf 合成申请口径',
    policyPayload.doc_number === 'XSJ-3' && policyPayload.amount === 88 && policyPayload.applicant === '张慧' &&
    policyPayload.doc_id === 3, JSON.stringify(policyPayload))
  let missingNumberError = ''
  try {
    client.approvalPayloadOf('sales_order', { id: 9, total: 1 })
  } catch (error) {
    missingNumberError = String(error && error.message ? error.message : error)
  }
  expect('缺少单据编号时批量提交失败原因可读', /缺少单据编号/.test(missingNumberError), missingNumberError)

  const fetchCalls = []
  global.fetch = async (url, init) => {
    const target = String(url)
    if (target.includes('/ping')) return { ok: true, status: 200, json: async () => ({ ok: true }) }
    const body = init && init.body ? JSON.parse(init.body) : null
    fetchCalls.push(body)
    // 第二张单据模拟智能预检阻断，验证失败逐条返回且不影响其余单据
    if (fetchCalls.length === 2) {
      return { ok: false, status: 400, json: async () => ({ ok: false, error: '智能预审（规则）阻断：审批金额与单据金额不一致' }) }
    }
    return { ok: true, status: 200, json: async () => ({ ok: true, row: { id: fetchCalls.length, number: 'SP-202612-000' + fetchCalls.length } }) }
  }
  const batchResult = await client.launchApprovalBatch('sales_order', [
    { id: 1, number: 'XS-1', total: 10 },
    { id: 2, number: 'XS-2', total: 20 },
  ], { applicant: '张慧', remark: '批量提交审核' })
  expect('批量提交审核汇总成功 / 失败并继续处理其余单据',
    batchResult.total === 2 && batchResult.success === 1 && batchResult.failures.length === 1 &&
    batchResult.failures[0].number === 'XS-2' && /智能预审（规则）阻断/.test(batchResult.failures[0].message),
    JSON.stringify(batchResult))
  expect('批量提交审核按页面数据构造审批申请载荷',
    fetchCalls.length === 2 && fetchCalls.every((item) => item.doc_type === 'sales_order' && item.applicant === '张慧' && item.remark === '批量提交审核'),
    JSON.stringify(fetchCalls))
  const batchToasts = []
  client.toastApprovalBatchResult(batchResult, (message, tone) => batchToasts.push({ message: String(message), tone }), { label: '批量提交审核' })
  expect('批量提交审核提示汇总成功数',
    batchToasts.some((item) => /批量提交审核完成：成功 1 条，失败 1 条/.test(item.message) && item.tone === 'warning'))
  expect('智能预检失败逐条提示原因',
    batchToasts.some((item) => /^XS-2：智能预审（规则）阻断/.test(item.message) && item.tone === 'danger'))
  const cancelledBatch = await client.submitApprovalBatch({
    docType: 'sales_order',
    docs: [{ id: 5, number: 'XS-5', total: 1 }],
    confirm: async () => false,
    toast: () => {},
  })
  expect('取消确认时不创建审批申请', cancelledBatch === null && fetchCalls.length === 2)

  try { cleanup() } catch { /* 清理失败不改变验收结论 */ }
  await new Promise((resolve) => {
    server.close(resolve)
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
  })
  try { store.close() } catch { /* 数据库已关闭时忽略 */ }
  fs.rmSync(HOME, { recursive: true, force: true })

  console.log('\n审批操作全局验收：通过 ' + passed + ' 项，失败 ' + failed + ' 项')
  if (failures.length) {
    console.log('失败项：')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error('验收脚本异常：' + String(error && error.stack ? error.stack : error))
  process.exit(1)
})
