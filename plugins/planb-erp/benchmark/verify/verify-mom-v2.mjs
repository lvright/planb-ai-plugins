#!/usr/bin/env node
/**
 * AI MOM 插件 v1.8 增量验收：金蝶式订单下推、单据来源管控、工单排工与报工过站、
 * 单据就地审批数据契约、客户端 bundle 新页面与 AI 助手常显文字。
 *
 * 使用临时 PLANB_HOME 生成演示账套，经真实 /erp/api 回环接口验证；只动临时目录。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-mom-v2-' + process.pid)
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

function round(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

async function main() {
  console.log('AI MOM v1.8 增量验收开始')
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })
  process.env.PLANB_HOME = HOME

  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const host = await import(path.join(PLUGIN, 'host', 'index.js'))
  const routes = []
  const ctx = {
    dir: PLUGIN_DIR,
    logger,
    webServer: {
      register(input) { routes.push(input); return () => {} },
      tapIndex() { return () => {} },
    },
  }
  const cleanup = host.apply(ctx, {})
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = routes.find((item) => item.kind === 'prefix'
      ? pathname === item.path || pathname.startsWith(item.path + '/')
      : pathname === item.path)
    if (!route) { res.statusCode = 404; res.end(JSON.stringify({ ok: false, error: '接口不存在：' + pathname })); return }
    void route.handler(req, res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const base = 'http://127.0.0.1:' + port + '/erp/api'

  async function call(method, pathname, body) {
    const init = { method, headers: { accept: 'application/json' } }
    if (body !== undefined) {
      init.headers['content-type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    const response = await fetch(base + pathname, init)
    const text = await response.text()
    let data = null
    try { data = JSON.parse(text) } catch (error) { data = { raw: text } }
    return { status: response.status, ok: response.ok, data }
  }

  async function mustCall(method, pathname, body) {
    const result = await call(method, pathname, body)
    if (!result.ok || result.data.ok === false) {
      throw new Error(method + ' ' + pathname + ' → ' + result.status + ' ' + JSON.stringify(result.data).slice(0, 300))
    }
    return result.data
  }

  try {
    const login = await mustCall('POST', '/auth/login', { username: 'admin', password: '123456' })
    expect('管理员登录', Boolean(login.token) && Boolean(login.user) &&
      String(login.role && login.role.code) === 'admin', JSON.stringify({ token: Boolean(login.token), role: login.role && login.role.code }))

    const { ErpStore } = await import(path.join(PLUGIN, 'host', 'db', 'store.js'))
    const probe = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
    probe.open()
    const db = probe.requireDb()
    const one = (sql, params = []) => db.prepare(sql).get(...params) || null
    const all = (sql, params = []) => db.prepare(sql).all(...params)

    // ---------- 1. 金蝶式销售下推链：确认 → 生产备货 → 发货通知 → 出库 → 发票 → 收款 ----------
    const confirmedOrders = all("SELECT * FROM sales_orders WHERE status = 'confirmed' ORDER BY id")
    expect('演示账套存在已确认销售订单', confirmedOrders.length >= 2, '数量 ' + confirmedOrders.length)
    const order = confirmedOrders[0]
    const detail = await mustCall('GET', '/flow/orders/sales/' + order.id)
    const steps = Array.isArray(detail.row.steps) ? detail.row.steps : []
    expect('销售流程阶段顺序对齐金蝶', JSON.stringify(steps.map((step) => step.label)) === JSON.stringify([
      '订单确认', '生产/备货', '发货通知', '销售出库', '销售发票', '收款',
    ]), JSON.stringify(steps.map((step) => step.label)))
    expect('销售流程含发货通知下推动作', Array.isArray(detail.available_pushes) &&
      detail.available_pushes.some((item) => item.step === 'delivery'), JSON.stringify((detail.available_pushes || []).map((item) => item.step)))

    const secondOrder = confirmedOrders[1] || order
    const deliveryPush = await mustCall('POST', '/flow/orders/sales/' + secondOrder.id + '/push', { step: 'delivery' })
    const createdDelivery = Array.isArray(deliveryPush.created) ? deliveryPush.created.find((item) => item.type === 'sales_delivery') : null
    expect('下推发货通知生成 sales_delivery 草稿', Boolean(createdDelivery) && Boolean(createdDelivery.number), JSON.stringify(deliveryPush.created))
    if (createdDelivery) {
      const deliveryDetail = await mustCall('GET', '/sales/deliveries/' + createdDelivery.id)
      expect('发货通知草稿带订单与明细', Number(deliveryDetail.row.order_id) === Number(secondOrder.id) &&
        Array.isArray(deliveryDetail.lines) && deliveryDetail.lines.length > 0, '行数 ' + (deliveryDetail.lines || []).length)
      const draftGuard = await call('POST', '/flow/orders/sales/' + secondOrder.id + '/push', { step: 'outbound' })
      expect('存在草稿发货通知时拒绝直接出库', draftGuard.status === 400 && /发货通知/.test(draftGuard.data.error || ''), draftGuard.data.error || '')
      const shipped = await mustCall('POST', '/sales/deliveries/' + createdDelivery.id + '/ship', { carrier: '顺丰', tracking_number: 'SF-VERIFY-01' })
      const outboundId = shipped.row && (shipped.row.outbound_id || shipped.outbound_id)
      expect('发货生成销售出库单', Boolean(outboundId), JSON.stringify({ outbound_id: outboundId, outbound_number: shipped.row && shipped.row.outbound_number }))
      const afterShip = await mustCall('GET', '/flow/orders/sales/' + secondOrder.id)
      const outboundStep = (afterShip.row.steps || []).find((step) => step.key === 'outbound')
      expect('流程详情能看到发货生成的出库单', Boolean(outboundStep && Array.isArray(outboundStep.docs) &&
        outboundStep.docs.some((doc) => doc.type === 'sales_outbound')), JSON.stringify(outboundStep && outboundStep.docs))
      const links = all('SELECT * FROM document_links WHERE source_type = ? AND source_id = ? AND target_type = ?',
        ['sales_order', Number(secondOrder.id), 'sales_delivery'])
      expect('发货通知登记单据链路', links.length > 0)
    }

    // ---------- 2. 单据来源管控：默认策略、上游候选、必须下推拦截与采购申请引入 ----------
    const policy = await mustCall('GET', '/doc-policies')
    expect('来源管控默认策略为 suggest', policy.default_mode === 'suggest' &&
      policy.types.every((item) => item.mode === 'suggest'), policy.default_mode)
    const upstream = await mustCall('GET', '/doc-policies/upstream?type=purchase_order&page=1&pageSize=10')
    expect('采购申请单进入上游候选', Array.isArray(upstream.rows) && upstream.rows.length > 0 &&
      Array.isArray(upstream.rows[0].lines) && upstream.rows[0].lines.length > 0,
    '候选 ' + (upstream.rows || []).length + ' 张')
    const savedPolicy = await mustCall('PUT', '/doc-policies', {
      default_mode: 'suggest',
      types: { purchase_order: 'required' },
    })
    expect('保存采购订单必须下推策略', savedPolicy.policy.types.find((item) => item.type === 'purchase_order').mode === 'required')
    const baseSupplier = one('SELECT * FROM suppliers ORDER BY id LIMIT 1')
    const baseMaterial = one('SELECT * FROM materials WHERE purchase_price > 0 ORDER BY id LIMIT 1')
    const blockedOrder = await call('POST', '/purchase/orders', {
      date: '2026-12-08',
      supplier_id: Number(baseSupplier.id),
      lines: [{ material_id: Number(baseMaterial.id), qty: 1, price: Number(baseMaterial.purchase_price) || 10, tax_rate: 13 }],
    })
    expect('必须下推时拒绝独立创建采购订单', blockedOrder.status === 400 && /必须下推|来源管控/.test(blockedOrder.data.error || ''), blockedOrder.data.error || '')
    const requisition = await mustCall('GET', '/doc-policies/upstream?type=purchase_order&page=1&pageSize=1')
    const sourceRequisition = requisition.rows[0]
    const importedOrder = await mustCall('POST', '/purchase/orders', {
      date: '2026-12-08',
      supplier_id: Number(baseSupplier.id),
      requisition_id: Number(sourceRequisition.id),
      lines: sourceRequisition.lines.map((line) => ({
        material_id: Number(line.material_id), qty: Number(line.qty), price: Number(line.price), tax_rate: Number(line.tax_rate),
      })),
    })
    expect('从采购申请引入创建采购订单', Boolean(importedOrder.row && importedOrder.row.id))
    const converted = one('SELECT * FROM purchase_requisitions WHERE id = ?', [Number(sourceRequisition.id)])
    expect('采购申请置为已转单并回写订单号', converted && converted.status === 'converted' &&
      Number(converted.order_id) === Number(importedOrder.row.id) && converted.order_number === importedOrder.row.number,
    JSON.stringify({ status: converted && converted.status, order_id: converted && converted.order_id }))
    const importLink = all('SELECT * FROM document_links WHERE source_type = ? AND source_id = ? AND target_type = ?',
      ['purchase_requisition', Number(sourceRequisition.id), 'purchase_order'])
    expect('引入来源登记单据链路', importLink.length > 0)
    await mustCall('PUT', '/doc-policies', { default_mode: 'suggest', types: { purchase_order: 'suggest' } })

    // ---------- 3. 工单排工：工艺路线带入 / 自定义工序 / 排工保存 ----------
    const fg = one("SELECT * FROM materials WHERE code = 'FG-CTRL-101' ORDER BY id LIMIT 1")
    const bom = one("SELECT * FROM boms WHERE material_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1", [Number(fg.id)])
    expect('演示账套存在成品与启用 BOM', Boolean(fg && bom))
    const template = await mustCall('GET', '/production/work-orders/operation-template?materialId=' + Number(fg.id))
    expect('工艺路线工序模板可取', Array.isArray(template.operations) && template.operations.length > 0 &&
      Boolean(template.route && template.route.code), JSON.stringify({ route: template.route && template.route.code, ops: (template.operations || []).length }))
    const customWorkOrder = await mustCall('POST', '/production/work-orders', {
      date: '2026-12-08',
      material_id: Number(fg.id),
      bom_id: Number(bom.id),
      qty: 20,
      plan_start: '2026-12-08',
      plan_end: '2026-12-20',
      operations: [
        { seq: 1, name: '验证下料', work_center_id: template.operations[0] && template.operations[0].work_center_id, plan_hours: 2, piece_rate: 3 },
        { seq: 2, name: '验证装配', work_center_id: template.operations[0] && template.operations[0].work_center_id, plan_hours: 3, piece_rate: 4 },
      ],
    })
    const customDetail = await mustCall('GET', '/production/work-orders/' + customWorkOrder.row.id)
    expect('自定义排工工序保存成功', JSON.stringify((customDetail.operations || []).map((op) => op.name)) === JSON.stringify(['验证下料', '验证装配']) &&
      (customDetail.operations || []).every((op) => Number(op.piece_rate) > 0), JSON.stringify((customDetail.operations || []).map((op) => [op.name, op.piece_rate])))
    const autoWorkOrder = await mustCall('POST', '/production/work-orders', {
      date: '2026-12-08', material_id: Number(fg.id), bom_id: Number(bom.id), qty: 10,
    })
    const autoDetail = await mustCall('GET', '/production/work-orders/' + autoWorkOrder.row.id)
    expect('未传工序时按工艺路线自动带入', (autoDetail.operations || []).length === (template.operations || []).length &&
      (autoDetail.operations || []).every((op) => Boolean(op.name)), JSON.stringify((autoDetail.operations || []).map((op) => op.name)))

    // ---------- 4. 报工过站：逐工序过站、当前工序推进、超量/跨序拦截 ----------
    await mustCall('POST', '/production/work-orders/' + customWorkOrder.row.id + '/release')
    const passWorkOrder = customWorkOrder.row.id
    const workOrderDetail0 = await mustCall('GET', '/mes/work-orders/' + passWorkOrder)
    const ops = (workOrderDetail0.operations || []).slice().sort((a, b) => Number(a.seq) - Number(b.seq))
    expect('工单工序含工作中心与计件工价', ops.length === 2 && Boolean(ops[0].work_center) && Number(ops[0].piece_rate) === 3,
      JSON.stringify(ops.map((op) => [op.name, op.work_center, op.piece_rate])))
    const crossPass = await call('POST', '/mes/passes', {
      work_order_id: passWorkOrder, operation_id: Number(ops[1].id), qty: 1, result: 'pass',
    })
    expect('跨序过站被拒绝', crossPass.status === 400 && /工序/.test(crossPass.data.error || ''), crossPass.data.error || '')
    const overPass = await call('POST', '/mes/passes', {
      work_order_id: passWorkOrder, operation_id: Number(ops[0].id), qty: 999, result: 'pass',
    })
    expect('超量过站被拒绝', overPass.status === 400 && /超过|剩余/.test(overPass.data.error || ''), overPass.data.error || '')
    const firstPass = await mustCall('POST', '/mes/passes', {
      work_order_id: passWorkOrder, operation_id: Number(ops[0].id),
      work_center_id: ops[0].work_center_id, station: ops[0].work_center, qty: 20, result: 'pass', remark: '验证首站过站',
    })
    expect('首道工序过站记录成功', Boolean(firstPass.pass && firstPass.pass.id))
    const afterFirst = await mustCall('GET', '/mes/work-orders/' + passWorkOrder)
    const firstOp = (afterFirst.operations || []).find((op) => Number(op.id) === Number(ops[0].id))
    expect('过站数量与工序状态回写', Number(firstOp.pass_qty) === 20 && firstOp.status === 'done', JSON.stringify({ pass_qty: firstOp.pass_qty, status: firstOp.status }))
    const secondPass = await mustCall('POST', '/mes/passes', {
      work_order_id: passWorkOrder, operation_id: Number(ops[1].id),
      work_center_id: ops[1].work_center_id, station: ops[1].work_center, qty: 20, result: 'pass', remark: '验证末站过站',
    })
    expect('末道工序过站后工单完工', secondPass.row && secondPass.row.row && secondPass.row.row.status === 'completed',
      JSON.stringify({ status: secondPass.row && secondPass.row.row && secondPass.row.row.status }))
    const passList = await mustCall('GET', '/mes/passes?page=1&pageSize=20')
    expect('过站记录列表可取', Array.isArray(passList.rows) && passList.rows.length >= 2 &&
      passList.rows.every((row) => Boolean(row.work_order_number) && Boolean(row.operation_name)), '记录 ' + (passList.rows || []).length)
    const failurePass = await call('POST', '/mes/passes', {
      work_order_id: passWorkOrder, operation_id: Number(ops[1].id), qty: 1, result: 'fail', defect_type: '尺寸超差',
    })
    expect('已完工工单拒绝继续过站', failurePass.status === 400, failurePass.data.error || '')

    // ---------- 5. 单据就地审批数据契约：按单据查最新审批与节点进度 ----------
    const approvalDoc = all("SELECT * FROM approval_requests WHERE doc_type = 'sales_order' AND doc_id IS NOT NULL ORDER BY id DESC LIMIT 1")[0]
    if (approvalDoc) {
      const latest = await mustCall('GET', '/approvals/latest?docType=sales_order&docId=' + Number(approvalDoc.doc_id))
      const latestRow = latest.rows && latest.rows[0]
      expect('按单据查最新审批申请', Boolean(latestRow && latestRow.id), JSON.stringify(latestRow && { number: latestRow.number, status: latestRow.status }))
      if (latestRow) {
        const approvalDetail = await mustCall('GET', '/approvals/' + Number(latestRow.id))
        expect('审批详情含节点进度与审批日志', Boolean(approvalDetail.row.progress_label) &&
          Array.isArray(approvalDetail.row.nodes) && Array.isArray(approvalDetail.logs),
        JSON.stringify({ nodes: (approvalDetail.row.nodes || []).length, progress: approvalDetail.row.progress_label, logs: (approvalDetail.logs || []).length }))
      }
    } else {
      ok('按单据查最新审批申请（演示账套无销售订单审批，跳过）')
    }

    // ---------- 6. 单据详情统一接口：审批与联查按单据类型读取完整表头与明细 ----------
    const detailOrder = one("SELECT id FROM sales_orders ORDER BY id LIMIT 1")
    if (detailOrder) {
      const docDetail = await mustCall('GET', '/documents/detail?type=sales_order&id=' + Number(detailOrder.id))
      expect('单据详情返回父级字段与明细', docDetail.type === 'sales_order' && docDetail.fields.length >= 8 &&
        Array.isArray(docDetail.lines) && docDetail.lines.length > 0 && docDetail.type_label === '销售订单',
      JSON.stringify({ fields: (docDetail.fields || []).length, lines: (docDetail.lines || []).length }))
      const detailReq = one('SELECT id FROM purchase_requisitions ORDER BY id LIMIT 1')
      if (detailReq) {
        const reqDetail = await mustCall('GET', '/documents/detail?type=purchase_requisition&id=' + Number(detailReq.id))
        expect('采购申请单据详情可取', reqDetail.type_label === '采购申请单' && reqDetail.fields.length >= 6)
      }
      const badDetail = await call('GET', '/documents/detail?type=unknown_type&id=1')
      expect('未知单据类型中文拒绝', badDetail.status === 400 && /不支持的单据类型/.test(badDetail.data.error || ''), badDetail.data.error || '')
    }

    // ---------- 7. 业财一体勾稽：业务发生额与总账对账 ----------
    const finance = await mustCall('GET', '/business-finance/overview?period=2026-12')
    expect('业财一体返回期间与汇总', finance.period === '2026-12' && finance.summary &&
      Number(finance.summary.reconciliation_count) >= 8, JSON.stringify(finance.summary))
    const reconciliations = Array.isArray(finance.reconciliations) ? finance.reconciliations : []
    expect('业财一体勾稽项字段完整', reconciliations.length >= 8 && reconciliations.every((item) =>
      Boolean(item.key) && Boolean(item.label) && Number.isFinite(Number(item.business_amount)) &&
      Number.isFinite(Number(item.gl_amount)) && ['ok', 'warn'].includes(item.status)))
    expect('业财一体差异按业务-总账计算', reconciliations.slice(0, 8).every((item) =>
      Math.abs(round(Number(item.business_amount) - Number(item.gl_amount)) - round(item.difference)) <= 0.011),
    JSON.stringify(reconciliations.slice(0, 3).map((item) => [item.key, item.difference])))
    expect('业财一体返回主业务链与未生成凭证清单', Array.isArray(finance.chains) && finance.chains.length >= 4 &&
      Array.isArray(finance.unposted), JSON.stringify((finance.chains || []).map((item) => item.key)))

    // ---------- 7.5 全局打印设置：默认值、Logo / 公司信息保存、bootstrap 透传、权限与校验 ----------
    const initialPrint = await mustCall('GET', '/print-settings')
    expect('打印设置默认显示 Logo 与公司信息', initialPrint.settings.show_logo === true && initialPrint.settings.show_company === true &&
      initialPrint.settings.show_logo === true && initialPrint.settings.show_email === true && initialPrint.settings.logo === '',
    JSON.stringify({ show_logo: initialPrint.settings.show_logo, show_company: initialPrint.settings.show_company, logo: initialPrint.settings.logo }))
    const printLogo = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#0f3d7a"/></svg>').toString('base64')
    const savedPrint = await mustCall('PUT', '/print-settings', {
      logo: printLogo, logo_name: 'verify-logo.svg', show_logo: true, show_company: true, show_company_name: true,
      show_address: false, show_phone: true, show_tax_no: true, show_bank: true, show_email: true, show_website: true,
      address: '验证用打印地址', email: 'print@example.com', website: 'https://print.example', footer_text: '验证页脚：请核对后签收',
    })
    expect('保存打印 Logo、公司信息覆盖与页脚', savedPrint.settings.logo === printLogo && savedPrint.settings.logo_name === 'verify-logo.svg' &&
      savedPrint.settings.show_address === false && savedPrint.settings.address === '验证用打印地址' &&
      savedPrint.settings.email === 'print@example.com' && savedPrint.settings.footer_text === '验证页脚：请核对后签收' &&
      Boolean(savedPrint.settings.updated_at) && savedPrint.settings.updated_by === '张慧',
    JSON.stringify({ by: savedPrint.settings.updated_by, at: savedPrint.settings.updated_at, address: savedPrint.settings.address }))
    const bootPrint = await mustCall('GET', '/bootstrap')
    expect('bootstrap 透传打印设置供所有纸面使用', Boolean(bootPrint.printSettings) && bootPrint.printSettings.email === 'print@example.com' &&
      bootPrint.printSettings.logo === printLogo && bootPrint.printSettings.show_address === false)
    const settingsPrint = await mustCall('GET', '/settings')
    expect('系统设置接口返回打印设置', Boolean(settingsPrint.printSettings) && settingsPrint.printSettings.footer_text === '验证页脚：请核对后签收')
    const badLogo = await call('PUT', '/print-settings', { logo: 'data:text/html;base64,PHNjcmlwdD4=' })
    expect('非图片 Logo 被拒绝', badLogo.status === 400 && /Logo/.test(badLogo.data.error || ''), badLogo.data.error || '')
    const hugeLogo = await call('PUT', '/print-settings', { logo: 'data:image/png;base64,' + 'A'.repeat(700001) })
    expect('超大 Logo 被拒绝', hugeLogo.status === 400 && /Logo/.test(hugeLogo.data.error || ''), hugeLogo.data.error || '')
    const accountantLogin = await call('POST', '/auth/login', { username: 'accountant', password: '123456' })
    expect('会计账号可登录', accountantLogin.status === 200 && Boolean(accountantLogin.data.token))
    const deniedPrint = await call('PUT', '/print-settings', { footer_text: '越权修改' })
    expect('非管理员不能修改打印设置', deniedPrint.status === 403 && /系统设置/.test(deniedPrint.data.error || ''), deniedPrint.data.error || '')
    const adminAgain = await call('POST', '/auth/login', { username: 'admin', password: '123456' })
    expect('恢复管理员会话', adminAgain.status === 200 && String(adminAgain.data.role && adminAgain.data.role.code) === 'admin')

    // ---------- 8. 客户端 bundle：新页面、AI 助手常显文字、两列描述与就地审批组件 ----------
    const bundlePath = path.join(PLUGIN, 'client', 'index.js')
    const cssPath = path.join(PLUGIN, 'client', 'index.css')
    if (fs.existsSync(bundlePath)) {
      const bundle = fs.readFileSync(bundlePath, 'utf8')
      const css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : ''
      expect('bundle 含工艺流程页面', bundle.includes('工艺流程'))
      expect('bundle 含报工过站入口', bundle.includes('报工过站'))
      expect('bundle 含单据来源管控页面', bundle.includes('单据来源管控'))
      expect('bundle 含就地审批抽屉与审批流进度', bundle.includes('审批流') && bundle.includes('就地审批'))
      expect('bundle 含两列描述组件', bundle.includes('erp-desc-columns'))
      expect('bundle 含单据详情面板与审批完整详情', bundle.includes('单据详情') && bundle.includes('审批流进度'))
      expect('bundle 含业财一体与流程向导入口', bundle.includes('业财一体') && bundle.includes('流程向导'))
      expect('bundle 含 AI 助手常显文字', bundle.includes('AI 助手'))
      expect('bundle 含质量检验报告与 8D 报告入口', bundle.includes('质量检验报告') && bundle.includes('8D 报告'))
      expect('bundle 含 8D 继续下一步与分步编辑', bundle.includes('erp-8d-step-') && bundle.includes('继续'))
      expect('bundle 含扫码报工操作工记忆', bundle.includes('planb-erp.mes.operator-id'))
      expect('bundle 含现场键盘提交与全部剩余', bundle.includes('Ctrl/⌘ + Enter 提交') && bundle.includes('全部剩余'))
      expect('bundle 含检验完成一键全部合格', bundle.includes('全部合格') && bundle.includes('全部不合格'))
      expect('bundle 含过站全宽扫码栏布局', bundle.includes('待过站工单') && bundle.includes('erp-mes-layout'))
      expect('bundle 体积在 2.5 MB 以内', fs.statSync(bundlePath).size < 2.5 * 1024 * 1024,
        (fs.statSync(bundlePath).size / 1024).toFixed(1) + ' KB')
      expect('bundle 含库区规划与智能推荐入口', bundle.includes('库区规划') && bundle.includes('智能推荐上架'))
      expect('bundle 含 3D 库区视图与编辑入口', bundle.includes('erp-wh3d-stage') && bundle.includes('等轴视角') && bundle.includes('库位编辑'))
      expect('bundle 含单个新增库位与库区排序管理', bundle.includes('新增库位') && bundle.includes('3D 库区'))
      const shellSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'shell.jsx'), 'utf8')
      expect('确认弹窗兼容 message 文案，移出 / 删除提示不再为空', shellSource.includes('confirmState.options.message'))
      expect('bundle 含财务报表正式打印与 Excel 导出', bundle.includes('erp-fin-print-sheet') && bundle.includes('导出 Excel') && bundle.includes('erp-fin-print-ancestor'))
      const financeStyle = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'styles.js'), 'utf8')
      expect('打印样式仅输出 A4 纸面', financeStyle.includes('.erp-fin-print-chrome') && financeStyle.includes('.erp-fin-print-sheet') && financeStyle.includes('print-color-adjust: exact'))
      expect('bundle 含 3D 货架细节、悬停明细与浮标', bundle.includes('erp-wh3d-tip') && bundle.includes('实时库存驱动') && bundle.includes('已选 ') && bundle.includes('货架'))
      expect('3D 样式含浮层编辑面板与刻度提示', financeStyle.includes('.erp-wh3d-float') && financeStyle.includes('.erp-wh3d-tip') && financeStyle.includes('.erp-wh3d-compass') && financeStyle.includes('.erp-wh3d-zoom'))
      expect('bundle 含打印设置页、Logo 与公司信息配置', bundle.includes('打印设置') && bundle.includes('保存打印设置') && bundle.includes('erp-print-preview-sheet') && bundle.includes('erp-print-logo-input'))
      expect('bundle 含公共打印品牌与页脚样式', bundle.includes('erp-print-brand') && financeStyle.includes('.erp-print-brand-logo') && financeStyle.includes('.erp-print-brand-info') && financeStyle.includes('.erp-print-brand-footer'))
      expect('打印设置页纳入系统设置导航', bundle.includes('print-settings') && bundle.includes('Logo 与显示开关') && bundle.includes('公司抬头与信息项'))
      const brandSources = {
        finance: fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'finance-report.jsx'), 'utf8'),
        doc: fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'doc-print.jsx'), 'utf8'),
        report: fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'reports', 'report-common.jsx'), 'utf8'),
        kit: fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'supply', 'kit.jsx'), 'utf8'),
        voucher: fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'finance', 'voucher-paper.jsx'), 'utf8'),
        settings: fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'system', 'print-settings.jsx'), 'utf8'),
      }
      expect('财务 / 单据 / 报表纸面 / 生产纸面 / 凭证统一接入打印品牌',
        brandSources.finance.includes('PrintBrandHeader') && brandSources.doc.includes('PrintBrandHeader') &&
        brandSources.report.includes('PrintBrandHeader') && brandSources.kit.includes('PrintBrandHeader') &&
        brandSources.voucher.includes('PrintBrandHeader'))
      expect('打印设置页支持上传、移除 Logo 与显示开关', brandSources.settings.includes('logoFromFile') && brandSources.settings.includes('移除 Logo') &&
        brandSources.settings.includes('show_company') && brandSources.settings.includes('show_logo') && brandSources.settings.includes('footer_text'))
      const navSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'nav.js'), 'utf8')
      const registrySource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'registry.jsx'), 'utf8')
      expect('打印设置页已注册到导航与页面注册表', navSource.includes("id: 'print-settings'") && registrySource.includes("'print-settings': PrintSettingsPage"))
      expect('bundle 含年-月-日日期控件与日历面板', bundle.includes('erp-date-field') && bundle.includes('erp-date-pop') && bundle.includes('年 / 月 / 日') && bundle.includes('打开日历选择'))
      expect('日期控件样式按年 / 月 / 日与日历选中态实现', financeStyle.includes('.erp-date-field') && financeStyle.includes('.erp-date-pop') && financeStyle.includes('.erp-date-day.is-selected') && financeStyle.includes('.erp-date-trigger'))
      const dateInputSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'date-input.jsx'), 'utf8')
      const uiSourceForDate = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'ui.jsx'), 'utf8')
      expect('Input 统一接管 date 类型并接入年-月-日面板', uiSourceForDate.includes("if (type === 'date') return <DateInput {...props} />") &&
        dateInputSource.includes('todayParts()') && dateInputSource.includes('parseDateInputText(raw, today.year)') && dateInputSource.includes('createPortal'))
      const rowMenuSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'ui.jsx'), 'utf8')
      const rowMenuHelper = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'row-menu.js'), 'utf8')
      expect('行操作更多菜单 Portal 到 .erp-root 并按视口定位', rowMenuSource.includes("import { createPortal } from 'react-dom'") &&
        rowMenuSource.includes('collapsible && menu ? createPortal(') && rowMenuSource.includes('rowMenuPositionOf(rect') && rowMenuHelper.includes('export function rowMenuPositionOf'))
      expect('行操作菜单层级高于表格 / 抽屉且打印时隐藏', financeStyle.includes('.erp-tab-menu { position: fixed; z-index: 1000;') &&
        financeStyle.includes('max-height: min(420px, calc(100vh - 16px)); overflow-y: auto;') &&
        financeStyle.includes('.erp-table-foot, .erp-tab-menu, .erp-date-pop, .erp-search-select-pop { display: none !important; }'))
      const linkSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'focus.js'), 'utf8')
      const barcodeSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'supply', 'barcode-trace.jsx'), 'utf8')
      expect('单据深链统一映射并覆盖上下游 / 追溯类型', linkSource.includes("sales_quotation: 'sales-quotations'") &&
        linkSource.includes("material: 'materials'") && linkSource.includes("shipment: 'mes-fulfillment'") && linkSource.includes('CustomEvent(FOCUS_EVENT') &&
        linkSource.includes('useRef(open)'))
      expect('条码追溯已导入深链并定义 navigate，目标页接入详情消费', barcodeSource.includes("import { DOCUMENT_PAGE_MAP, openDocumentDetail } from '../../focus.js'") &&
        barcodeSource.includes('const { bootstrap, toast, navigate } = useErp()') &&
        fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'mes', 'fulfillment.jsx'), 'utf8').includes("useFocusDetail('mes-fulfillment'") &&
        fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'mes', 'report.jsx'), 'utf8').includes("useFocusDetail('mes-report'"))
      const visibilitySource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'action-visibility.js'), 'utf8')
      const salesOrderSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'supply', 'sales-orders.jsx'), 'utf8')
      const orderFlowSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', 'supply', 'order-flow.jsx'), 'utf8')
      const docFlowSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'doc-flow.jsx'), 'utf8')
      expect('单据操作可见性统一规则覆盖状态 / 权限 / 期间 / 审批', visibilitySource.includes('export function actionVisible') &&
        visibilitySource.includes('export function useActionGate') && visibilitySource.includes('finance.cash') && visibilitySource.includes('approvalRequired'))
      expect('订单下推入口按可下推动作 + 写权限显示，非可执行动作不再渲染按钮', salesOrderSource.includes('push_available_count') &&
        salesOrderSource.includes("approval: 'passed'") && docFlowSource.includes('flowActionablePushes') && orderFlowSource.includes('row.next_enabled') &&
        !salesOrderSource.includes('需审批通过后确认') && visibilitySource.includes('flowActionablePushes') === false)
      expect('财务 / MES / 生产 / 供应链页面接入统一可见性且隐藏无效写操作', [
        'finance/vouchers.jsx', 'finance/voucher-audit.jsx', 'finops/vat-filing.jsx', 'mes/fulfillment.jsx', 'mes/quality.jsx',
        'production/work-orders.jsx', 'production/order-changes.jsx', 'supply/sales-contracts.jsx', 'supply/purchase-requisitions.jsx',
      ].every((file) => {
        const source = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'pages', file), 'utf8')
        return source.includes('useActionGate') || source.includes('canPermission') || source.includes('usePermission')
      }))
      expect('bundle 含库位容量与上架弹窗', bundle.includes('erp-wh-planning') && bundle.includes('物料上架 / 移库'))
      expect('bundle 含未规划物料与容量口径', bundle.includes('未规划物料') && bundle.includes('容量按库存数量口径'))
      const styleSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'styles.js'), 'utf8')
      const topbarStyle = (styleSource.match(/\.erp-topbar\s*\{[\s\S]*?\}/) || [''])[0]
      expect('插件顶栏层级低于宿主侧栏拖动手柄', /z-index:\s*30/.test(topbarStyle), topbarStyle.slice(0, 120))
      expect('窄屏样式不再隐藏 AI 助手文字', !/\.erp-assistant-btn\s+span\s*\{[^}]*display:\s*none/.test(css))
      const uiSource = fs.readFileSync(path.join(PLUGIN, 'client', 'erp', 'ui.jsx'), 'utf8')
      expect('描述列表默认按两列拆分父级信息', uiSource.includes('autoSplit') && uiSource.includes('list.length >= 6'))
    } else {
      fail('客户端 bundle 已构建', '缺少 client/index.js，请先运行 scripts/build-client.mjs')
    }

    probe.close()
  } catch (error) {
    fail('验收执行异常', error && error.message ? error.message : String(error))
    console.error(error)
  } finally {
    try { if (typeof cleanup === 'function') cleanup() } catch (error) { /* 清理失败不覆盖验收结果 */ }
    server.close()
  }

  console.log('')
  if (failed) {
    console.log('增量验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  } else {
    console.log('增量验收通过：' + passed + ' 项全部通过')
  }
  fs.rmSync(HOME, { recursive: true, force: true })
}

main().catch((error) => {
  console.error('增量验收脚本异常：', error)
  process.exitCode = 1
})
