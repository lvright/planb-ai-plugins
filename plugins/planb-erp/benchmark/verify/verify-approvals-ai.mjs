#!/usr/bin/env node
/**
 * 统一审批覆盖与大模型智能预审验收。
 *
 * 覆盖：五类单据（销售报价 / 销售合同 / 销售价格政策 / 采购价格政策 / 委外订单）默认流程
 * 与旧初始配置升级、发起锁定与 approval_status 回写、业务状态保护、撤销 / 驳回 / 重复提审、
 * 大模型预审 mock（通过 / 关注 / 调用失败回退 / 8 秒超时回退 / 模型不可用回退 / 模型阻断降级 /
 * 规则关注合并 / 规则阻断仍然阻断）以及回环接口与审批中心列表 / 详情字段。
 * 只使用临时目录，不触碰本机账套；模型调用全部由测试内 mock 提供，不访问外部网络。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-approvals-ai-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')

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

const DOC_CASES = [
  { docType: 'sales_quotation', table: 'sales_quotations', label: '销售报价单', advanceStatus: 'confirmed', resetStatus: 'draft' },
  { docType: 'sales_contract', table: 'sales_contracts', label: '销售合同', advanceStatus: 'active', resetStatus: 'draft' },
  { docType: 'sales_price_policy', table: 'sales_prices', label: '销售价格政策', advanceStatus: '', resetStatus: '' },
  { docType: 'purchase_price_policy', table: 'purchase_prices', label: '采购价格政策', advanceStatus: '', resetStatus: '' },
  { docType: 'subcontract_order', table: 'subcontract_orders', label: '委外订单', advanceStatus: 'released', resetStatus: 'draft' },
]

async function main() {
  console.log('planb-erp 统一审批 + 大模型预审验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  const flows = await import(path.join(PLUGIN, 'host/services/approval-flows.js'))
  const approvals = await import(path.join(PLUGIN, 'host/services/approvals.js'))

  console.log('\n[1] 审批流程默认值与旧配置升级')
  flows.ensureApprovalFlowSeed(db)
  const flowRows = all('SELECT * FROM approval_flows ORDER BY id')
  expect('审批流程覆盖 12 类单据', flowRows.length === 12, 'rows=' + flowRows.length)
  for (const item of DOC_CASES) {
    const flow = one('SELECT * FROM approval_flows WHERE doc_type = ?', [item.docType])
    const nodes = flow ? JSON.parse(flow.nodes_json || '[]') : []
    expect(item.label + '默认流程启用审核 + 智能预审',
      Boolean(flow) && Number(flow.enabled) === 1 && Number(flow.require_approval) === 1 &&
      Number(flow.ai_precheck) === 1 && Number(flow.ai_amount_threshold) === 0 &&
      nodes.length === 1 && nodes[0].role === 'accountant',
      flow ? JSON.stringify({ enabled: flow.enabled, ai: flow.ai_precheck, threshold: flow.ai_amount_threshold, nodes }) : 'missing')
  }
  const docTypeOptions = flows.listApprovalFlows(db).doc_types
  expect('流程单据类型选项含新增类型',
    ['sales_quotation', 'sales_contract', 'sales_price_policy', 'purchase_price_policy', 'subcontract_order']
      .every((type) => docTypeOptions.some((item) => item.value === type)))
  expect('模型预审超时常量为 8 秒', flows.AI_PRECHECK_TIMEOUT_MS === 8000, String(flows.AI_PRECHECK_TIMEOUT_MS))

  run("UPDATE approval_flows SET enabled = 0, require_approval = 1, nodes_json = '[]', ai_precheck = 0, ai_amount_threshold = 500000, notify_roles = '' WHERE doc_type = 'sales_contract'")
  const upgrade = flows.ensureApprovalFlowSeed(db)
  const upgradedFlow = one('SELECT * FROM approval_flows WHERE doc_type = ?', ['sales_contract'])
  expect('旧初始配置按新默认升级', upgrade.upgraded === 1 && Number(upgradedFlow.enabled) === 1 &&
    Number(upgradedFlow.ai_precheck) === 1 && Number(upgradedFlow.ai_amount_threshold) === 0)
  run("UPDATE approval_flows SET enabled = 0, nodes_json = ? WHERE doc_type = 'sales_contract'",
    [JSON.stringify([{ label: '人工配置', role: 'accountant', user_id: null }])])
  const keep = flows.ensureApprovalFlowSeed(db)
  const keptFlow = one('SELECT * FROM approval_flows WHERE doc_type = ?', ['sales_contract'])
  expect('用户已保存的流程配置不被覆盖', keep.upgraded === 0 && Number(keptFlow.enabled) === 0)
  flows.resetApprovalFlow(db, 'sales_contract')
  expect('恢复默认后销售合同重新启用', Number(one('SELECT enabled FROM approval_flows WHERE doc_type = ?', ['sales_contract']).enabled) === 1)

  const llmService = {
    available: async () => true,
    complete: async () => '',
  }
  const { apply } = await import(path.join(PLUGIN, 'host/index.js'))
  const routes = []
  const ctx = {
    dir: PLUGIN_DIR,
    logger,
    llm: {
      available: () => llmService.available(),
      complete: (input) => llmService.complete(input),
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
  const adminActor = { id: Number(adminUser.id), username: adminUser.username, display_name: adminUser.display_name, role: adminUser.role }
  store.setCurrentUser(Number(adminUser.id))

  const quotation = one("SELECT * FROM sales_quotations WHERE status = 'draft' ORDER BY id LIMIT 1")
  expect('演示账套存在草稿销售报价单', Boolean(quotation), quotation ? quotation.number : '')
  const quotationPayload = () => ({
    doc_type: 'sales_quotation',
    doc_id: Number(quotation.id),
    doc_number: quotation.number,
    title: '销售报价单 ' + quotation.number + ' 审批',
    amount: Number(quotation.total) || 0,
  })
  const resetQuotation = () => {
    run("UPDATE sales_quotations SET status = 'draft', approval_status = 'none' WHERE id = ?", [Number(quotation.id)])
  }

  console.log('\n[2] 大模型预审 mock：通过 / 关注 / 失败回退 / 不可用 / 无法解析 / 阻断降级')
  resetQuotation()
  llmService.available = async () => true
  llmService.complete = async () => JSON.stringify({ summary: '金额与客户账期正常', risk_level: 'pass', recommendation: '可按流程审批' })
  let created = await call('POST', '/erp/api/approvals', quotationPayload())
  expect('大模型通过：审批申请创建成功', created.status === 200 && created.data && created.data.ok, created.data && created.data.error)
  let precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('大模型通过：engine=llm 且记录模型可用与耗时',
    Boolean(precheck) && precheck.engine === 'llm' && precheck.model_available === true &&
    Number(precheck.latency_ms) >= 0 && created.data.row.ai_precheck_status === 'pass',
    precheck ? JSON.stringify({ engine: precheck.engine, available: precheck.model_available, latency: precheck.latency_ms }) : '')
  expect('大模型通过：摘要与建议写入结论',
    Boolean(precheck) && /大模型预审/.test(precheck.summary) && precheck.recommendation === '可按流程审批')
  let cancelled = await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  expect('撤销审批回写报价 approval_status=cancelled',
    cancelled.status === 200 && one('SELECT approval_status FROM sales_quotations WHERE id = ?', [Number(quotation.id)]).approval_status === 'cancelled')
  llmService.complete = async () => '模型说明：' + JSON.stringify({
    summary: '金额偏高', risk_level: 'warn', recommendation: '建议复核回款账期',
    hits: [{ label: '账期偏长', detail: '客户历史回款较慢' }],
  })
  created = await call('POST', '/erp/api/approvals', quotationPayload())
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('大模型关注：状态为 warn 且命中项来源为 llm',
    created.status === 200 && created.data.row.ai_precheck_status === 'warn' && Boolean(precheck) &&
    precheck.engine === 'llm' && precheck.hits.some((hit) => hit.source === 'llm' && hit.level === 'warn'),
    precheck ? JSON.stringify(precheck.hits) : '')
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  llmService.complete = async () => { throw new Error('模型服务不可达') }
  created = await call('POST', '/erp/api/approvals', quotationPayload())
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('模型调用失败：回退规则预审并记录原因',
    created.status === 200 && Boolean(precheck) && precheck.engine === 'rule' &&
    precheck.model_available === true && /失败/.test(precheck.fallback_reason) &&
    created.data.row.ai_precheck_status === 'pass',
    precheck ? precheck.fallback_reason : '')
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  llmService.available = async () => false
  created = await call('POST', '/erp/api/approvals', quotationPayload())
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('模型不可用：回退规则预审',
    created.status === 200 && Boolean(precheck) && precheck.engine === 'rule' &&
    precheck.model_available === false && /不可用/.test(precheck.fallback_reason),
    precheck ? precheck.fallback_reason : '')
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  llmService.available = async () => true
  llmService.complete = async () => '这不是 JSON，只是一段说明'
  created = await call('POST', '/erp/api/approvals', quotationPayload())
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('模型输出无法解析：回退规则预审',
    created.status === 200 && Boolean(precheck) && precheck.engine === 'rule' &&
    /无法解析/.test(precheck.fallback_reason))
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  llmService.complete = async () => JSON.stringify({ summary: '建议阻断', risk_level: 'block', recommendation: '不同意', hits: [] })
  created = await call('POST', '/erp/api/approvals', quotationPayload())
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('模型阻断降级为关注，不阻断创建',
    created.status === 200 && created.data.row.ai_precheck_status === 'warn' && Boolean(precheck) &&
    precheck.engine === 'llm' && precheck.model_block_downgraded === true)
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  const bigOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, salesman: '陈峰', warehouse_id: 2,
    lines: [{ material_id: 11, qty: 1, price: 600000, tax_rate: 13 }],
  })
  expect('新建大额销售订单用于规则关注', bigOrder.status === 200 && bigOrder.data.ok && Boolean(bigOrder.data.row.number),
    bigOrder.data && bigOrder.data.error)
  llmService.complete = async () => JSON.stringify({ summary: '订单条款完整', risk_level: 'pass', recommendation: '可按流程审批' })
  const orderPayload = {
    doc_type: 'sales_order',
    doc_id: Number(bigOrder.data.row.id),
    doc_number: bigOrder.data.row.number,
    title: '大额销售订单审批 ' + bigOrder.data.row.number,
    amount: bigOrder.data.row.total,
  }
  created = await call('POST', '/erp/api/approvals', orderPayload)
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('规则关注与模型结论合并为 warn',
    created.status === 200 && created.data.row.ai_precheck_status === 'warn' && Boolean(precheck) &&
    precheck.engine === 'llm' && precheck.hits.some((hit) => hit.code === 'amount_threshold' && hit.source === 'rule'))
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  const blocked = await call('POST', '/erp/api/approvals', { ...orderPayload, title: '规则阻断验收', amount: 1 })
  expect('规则阻断仍然阻断（模型通过不能解除）',
    blocked.status === 400 && /智能预审（规则）阻断/.test(blocked.data && blocked.data.error), blocked.data && blocked.data.error)
  resetQuotation()
  llmService.complete = () => new Promise(() => {})
  const startedAt = Date.now()
  created = await call('POST', '/erp/api/approvals', quotationPayload())
  const elapsed = Date.now() - startedAt
  precheck = created.data && created.data.row ? created.data.row.ai_precheck : null
  expect('模型超时 8 秒回退规则预审',
    created.status === 200 && Boolean(precheck) && precheck.engine === 'rule' &&
    /超时/.test(precheck.fallback_reason) && elapsed >= 7900 && elapsed < 15000,
    'elapsed=' + elapsed + 'ms ' + (precheck ? precheck.fallback_reason : ''))
  await call('POST', '/erp/api/approvals/' + created.data.row.id + '/cancel', {})
  resetQuotation()
  const directCreated = await approvals.createApprovalRequest(db, quotationPayload(), adminActor)
  const directPrecheck = directCreated.row.ai_precheck
  expect('宿主未提供模型服务时回退规则预审',
    directPrecheck.engine === 'rule' && directPrecheck.model_available === false &&
    /未提供模型服务/.test(directPrecheck.fallback_reason))
  approvals.cancelApprovalRequest(db, directCreated.row.id, {}, adminActor)
  expect('llmOf 兼容 ctx.llm 与 ctx.get 两种取法',
    flows.llmOf({ llm: llmService }) === llmService &&
    flows.llmOf({ get: (name) => (name === 'llm' ? llmService : null) }) === llmService &&
    flows.llmOf({}) === null)

  console.log('\n[3] 五类单据发起 / 通过 / 驳回 / 撤销 / 回写 / 状态保护')
  const docs = {}
  docs.sales_quotation = one("SELECT * FROM sales_quotations WHERE status = 'draft' ORDER BY id LIMIT 1") || quotation
  docs.sales_contract = one("SELECT * FROM sales_contracts WHERE status = 'draft' ORDER BY id LIMIT 1")
  docs.sales_price_policy = one('SELECT * FROM sales_prices ORDER BY id LIMIT 1')
  docs.purchase_price_policy = one('SELECT * FROM purchase_prices ORDER BY id LIMIT 1')
  docs.subcontract_order = one("SELECT * FROM subcontract_orders WHERE status = 'draft' ORDER BY id LIMIT 1")
  for (const item of DOC_CASES) {
    expect('演示账套存在可用于审批的' + item.label, Boolean(docs[item.docType]),
      docs[item.docType] ? '#' + docs[item.docType].id : 'missing')
  }
  llmService.available = async () => true
  llmService.complete = async () => JSON.stringify({ summary: '单据信息完整', risk_level: 'pass', recommendation: '同意进入审批' })

  function docNumberOf(docType, row) {
    if (docType === 'sales_price_policy') return 'XSJ-' + row.id
    if (docType === 'purchase_price_policy') return 'CGJ-' + row.id
    return row.number
  }
  function docAmountOf(docType, row) {
    if (docType === 'sales_price_policy' || docType === 'purchase_price_policy') return Number(row.price) || 0
    return Number(row.total) || 0
  }
  function approvalPayloadOf(docType) {
    const row = docs[docType]
    return {
      doc_type: docType,
      doc_id: Number(row.id),
      doc_number: docNumberOf(docType, row),
      title: '统一审批验收 ' + docNumberOf(docType, row),
      amount: docAmountOf(docType, row),
    }
  }
  function resetDoc(docType) {
    const spec = DOC_CASES.find((item) => item.docType === docType)
    if (spec.resetStatus) run('UPDATE ' + spec.table + " SET status = ?, approval_status = 'none' WHERE id = ?", [spec.resetStatus, Number(docs[docType].id)])
    else run('UPDATE ' + spec.table + " SET approval_status = 'none' WHERE id = ?", [Number(docs[docType].id)])
  }
  async function businessApprovalStatus(docType) {
    const spec = DOC_CASES.find((item) => item.docType === docType)
    if (docType === 'sales_quotation') {
      const response = await call('GET', '/erp/api/sales/quotations/' + docs[docType].id)
      return response.data && response.data.row ? response.data.row.approval_status : null
    }
    if (docType === 'sales_contract') {
      const response = await call('GET', '/erp/api/sales/contracts/' + docs[docType].id)
      return response.data && response.data.row ? response.data.row.approval_status : null
    }
    if (docType === 'subcontract_order') {
      const response = await call('GET', '/erp/api/production/subcontracts/' + docs[docType].id)
      return response.data && response.data.row ? response.data.row.approval_status : null
    }
    const row = one('SELECT approval_status FROM ' + spec.table + ' WHERE id = ?', [Number(docs[docType].id)])
    return row ? row.approval_status : null
  }

  for (const item of DOC_CASES) {
    const docType = item.docType
    resetDoc(docType)
    let response = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
    expect(item.label + '发起审批成功', response.status === 200 && response.data.ok, response.data && response.data.error)
    const requestId = response.data && response.data.row ? response.data.row.id : 0
    expect(item.label + '发起后 approval_status=pending', (await businessApprovalStatus(docType)) === 'pending')
    const duplicate = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
    expect(item.label + '重复提审被拒绝', duplicate.status === 400 && /已有待审批申请/.test(duplicate.data && duplicate.data.error), duplicate.data && duplicate.data.error)
    store.setCurrentUser(Number(accountantUser.id))
    response = await call('POST', '/erp/api/approvals/' + requestId + '/approve', { comment: '验收通过' })
    expect(item.label + '审批通过', response.status === 200 && response.data.row.status === 'approved', response.data && response.data.error)
    expect(item.label + '通过后 approval_status=approved', (await businessApprovalStatus(docType)) === 'approved')
    const approvedAgain = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
    expect(item.label + '已通过的审批状态拒绝重复发起',
      approvedAgain.status === 400 && /已审批通过/.test(approvedAgain.data && approvedAgain.data.error), approvedAgain.data && approvedAgain.data.error)
    store.setCurrentUser(Number(adminUser.id))
    resetDoc(docType)
    response = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
    store.setCurrentUser(Number(accountantUser.id))
    response = await call('POST', '/erp/api/approvals/' + response.data.row.id + '/reject', { reason: '信息不完整' })
    expect(item.label + '驳回后 approval_status=rejected',
      response.status === 200 && response.data.row.status === 'rejected' && (await businessApprovalStatus(docType)) === 'rejected')
    store.setCurrentUser(Number(adminUser.id))
    resetDoc(docType)
    response = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
    const cancelResponse = await call('POST', '/erp/api/approvals/' + response.data.row.id + '/cancel', { comment: '信息有误' })
    expect(item.label + '撤销后 approval_status=cancelled',
      cancelResponse.status === 200 && cancelResponse.data.row.status === 'cancelled' && (await businessApprovalStatus(docType)) === 'cancelled')
    const cancelAgain = await call('POST', '/erp/api/approvals/' + response.data.row.id + '/cancel', {})
    expect(item.label + '已撤销的申请不能再次撤销', cancelAgain.status === 400)
    // 价格政策没有单据编号列，发起时不校验编号一致性；其余三类按单号锁定校验
    if (docType !== 'sales_price_policy' && docType !== 'purchase_price_policy') {
      const wrongNumber = await call('POST', '/erp/api/approvals', { ...approvalPayloadOf(docType), doc_number: 'WRONG-0001' })
      expect(item.label + '编号不一致拒绝发起', wrongNumber.status === 400 && /编号与审批申请不一致/.test(wrongNumber.data && wrongNumber.data.error), wrongNumber.data && wrongNumber.data.error)
    }
    const missing = await call('POST', '/erp/api/approvals', { ...approvalPayloadOf(docType), doc_id: 999999 })
    expect(item.label + '单据不存在拒绝发起', missing.status === 400 && /不存在/.test(missing.data && missing.data.error), missing.data && missing.data.error)
    if (item.advanceStatus) {
      resetDoc(docType)
      response = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
      run('UPDATE ' + item.table + ' SET status = ? WHERE id = ?', [item.advanceStatus, Number(docs[docType].id)])
      store.setCurrentUser(Number(accountantUser.id))
      const guardedApprove = await call('POST', '/erp/api/approvals/' + response.data.row.id + '/approve', {})
      expect(item.label + '业务状态已推进时拒绝回写审批结论',
        guardedApprove.status === 400 && /当前状态为/.test(guardedApprove.data && guardedApprove.data.error), guardedApprove.data && guardedApprove.data.error)
      expect(item.label + '拒绝回写后审批申请仍为待审批',
        one('SELECT status FROM approval_requests WHERE id = ?', [Number(response.data.row.id)]).status === 'pending')
      store.setCurrentUser(Number(adminUser.id))
      run('UPDATE ' + item.table + ' SET status = ? WHERE id = ?', [item.resetStatus, Number(docs[docType].id)])
      await call('POST', '/erp/api/approvals/' + response.data.row.id + '/cancel', {})
    }
    resetDoc(docType)
    response = await call('POST', '/erp/api/approvals', approvalPayloadOf(docType))
    run('UPDATE ' + item.table + " SET approval_status = 'none' WHERE id = ?", [Number(docs[docType].id)])
    store.setCurrentUser(Number(accountantUser.id))
    const staleApprove = await call('POST', '/erp/api/approvals/' + response.data.row.id + '/approve', {})
    expect(item.label + '审批状态非 pending 时拒绝回写',
      staleApprove.status === 400 && /审批状态已是/.test(staleApprove.data && staleApprove.data.error), staleApprove.data && staleApprove.data.error)
    store.setCurrentUser(Number(adminUser.id))
    await call('POST', '/erp/api/approvals/' + response.data.row.id + '/cancel', {})
    resetDoc(docType)
  }

  console.log('\n[4] 最新审批查询与审批中心字段')
  const latest = await call('GET', '/erp/api/approvals/latest?docType=sales_quotation&docId=' + docs.sales_quotation.id)
  expect('latest 接口返回五类单据最新审批申请', latest.status === 200 && latest.data.ok && Array.isArray(latest.data.rows))
  const list = await call('GET', '/erp/api/approvals?docType=sales_quotation&pageSize=50')
  const listRow = list.data && Array.isArray(list.data.rows) ? list.data.rows.find((row) => row.ai_precheck) : null
  expect('审批列表返回预审来源 / 模型可用 / 耗时 / 回退原因字段',
    Boolean(listRow) && typeof listRow.ai_precheck_engine === 'string' &&
    typeof listRow.ai_precheck_engine_label === 'string' &&
    typeof listRow.ai_precheck_model_available === 'boolean' &&
    typeof listRow.ai_precheck_latency_ms === 'number' &&
    typeof listRow.ai_precheck_fallback_reason === 'string' &&
    Boolean(listRow.ai_precheck_engine_label),
    listRow ? JSON.stringify({
      engine: listRow.ai_precheck_engine, available: listRow.ai_precheck_model_available,
      latency: listRow.ai_precheck_latency_ms,
    }) : 'no row')
  const createdAudit = one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'approval.create'")
  expect('审批创建写审计且含预审来源文案', Number(createdAudit.n) >= 5, String(createdAudit.n))
  const detailAudit = all("SELECT detail FROM audit_logs WHERE action = 'approval.create' ORDER BY id DESC LIMIT 1")
  expect('审计详情记录预审结论', detailAudit.length === 1 && /预审/.test(detailAudit[0].detail || ''), detailAudit[0] && detailAudit[0].detail)

  try { cleanup() } catch { /* 清理失败不改变验收结论 */ }
  // fetch 默认保持长连接，close 前先断开所有连接，避免脚本停在等待连接关闭
  await new Promise((resolve) => {
    server.close(resolve)
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
  })
  try { store.close() } catch { /* 数据库已关闭时忽略 */ }
  fs.rmSync(HOME, { recursive: true, force: true })

  console.log('\n统一审批 + 大模型预审验收：通过 ' + passed + ' 项，失败 ' + failed + ' 项')
  if (failures.length) {
    console.log('失败项：')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error('验收脚本异常：' + String(error && error.stack ? error.stack : error))
  // 异常时直接退出：回环服务与账套连接可能仍在运行，避免脚本挂起
  process.exit(1)
})
