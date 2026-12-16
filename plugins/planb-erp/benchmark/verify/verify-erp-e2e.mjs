#!/usr/bin/env node
/**
 * 制造业全流程 E2E 验收：真实 /erp/api 回环接口 + 临时账套，
 * 按报价 → 合同 → 销售订单 → 审批 → 生产工单 → 领料 → 报工过站 → 检验 → 完工入库 →
 * 发货通知 → 销售出库 → 销售发票 → 应收 → 收款，以及采购申请 → 审批 → 采购订单 →
 * 收料检验 → 采购入库 → 采购发票 → 应付 → 付款、MRP 计划、质量处置 / CAPA、期末结账的
 * 顺序逐环节调用接口并断言状态、数量、金额、单据链路与凭证科目，最后核对库存 / 应收应付
 * 与总账勾稽。发现的断点集中在两处：
 *   1) 报工过站把全部工序完成后工单状态为 completed，原完工入库只认 released / in_progress；
 *   2) 不良处置报废只出库不生成凭证，库存金额与总账 1403 / 1405 差距等于报废成本。
 * 两处均已在服务端修复，本脚本同时覆盖修复后的正向链路与拦截分支。
 *
 * 只使用 /tmp 临时目录与本地回环服务，不触碰本机账套，不访问外部网络，不生成构建产物。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-e2e-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const PERIOD = '2026-12'
// 演示账套固定把 2026-12 作为当前开放期间，全部业务日期显式指定，避免依赖运行机器的系统时钟
const DATE = '2026-12-12'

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

function near(left, right, tolerance = 0.01) {
  return Math.abs(round(left) - round(right)) <= tolerance
}

function money(value) {
  return round(value).toFixed(2)
}

async function main() {
  console.log('planb-erp 制造业全流程 E2E 验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })
  process.env.PLANB_HOME = HOME

  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const host = await import(path.join(PLUGIN, 'host', 'index.js'))
  const routes = []
  const ctx = {
    dir: PLUGIN_DIR,
    logger,
    tools: { register() { return () => {} } },
    webServer: {
      register(input) { routes.push(input); return () => {} },
      tapIndex() { return () => {} },
    },
  }
  const cleanup = host.apply(ctx, {})
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = routes.find((item) => (item.kind === 'prefix'
      ? pathname === item.path || pathname.startsWith(item.path + '/')
      : pathname === item.path))
    if (!route) {
      res.statusCode = 404
      res.end(JSON.stringify({ ok: false, error: '接口不存在：' + pathname }))
      return
    }
    void route.handler(req, res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port + '/erp/api'

  async function call(method, pathname, body) {
    const init = { method, headers: { accept: 'application/json' } }
    if (body !== undefined) {
      init.headers['content-type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    const response = await fetch(base + pathname, init)
    const text = await response.text()
    let data = null
    try { data = JSON.parse(text) } catch { data = { raw: text } }
    return { status: response.status, ok: response.ok, data }
  }

  async function mustCall(method, pathname, body) {
    const result = await call(method, pathname, body)
    if (!result.ok || result.data.ok === false) {
      throw new Error(method + ' ' + pathname + ' → ' + result.status + ' ' +
        JSON.stringify(result.data).slice(0, 500))
    }
    return result.data
  }

  /** 负向断言：接口必须以 400 + 中文原因拒绝，避免把业务闸门改松后验收假通过。 */
  async function rejected(label, method, pathname, body, pattern) {
    const result = await call(method, pathname, body)
    const message = result.data && result.data.error
      ? String(result.data.error)
      : JSON.stringify(result.data).slice(0, 200)
    expect(label, result.status === 400 && (!pattern || pattern.test(message)), result.status + ' ' + message)
    return result
  }

  let probe = null
  try {
    // ---------- 0. 登录 / 账套 / 夹具 ----------
    console.log('\n[0] 登录与临时账套')
    const login = await mustCall('POST', '/auth/login', { username: 'admin', password: '123456' })
    expect('管理员登录返回 token 与角色对象', Boolean(login.token) && Boolean(login.user) &&
      String(login.role && login.role.code) === 'admin',
    JSON.stringify({ token: Boolean(login.token), role: login.role && login.role.code }))
    const ping = await mustCall('GET', '/ping')
    expect('回环服务可用', ping.ok === true)

    const { ErpStore } = await import(path.join(PLUGIN, 'host', 'db', 'store.js'))
    probe = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
    probe.open()
    const db = probe.requireDb()
    const one = (sql, params = []) => db.prepare(sql).get(...params) || null
    const all = (sql, params = []) => db.prepare(sql).all(...params)
    const count = (sql, params = []) => {
      const row = one(sql, params)
      return row ? Number(Object.values(row)[0]) || 0 : 0
    }

    const schemaRow = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
    expect('账套 schema 已初始化且不低于 v33', Boolean(schemaRow) && Number(schemaRow.value) >= 33,
      schemaRow ? 'v' + schemaRow.value : '缺失')
    const periodRow = one('SELECT * FROM periods WHERE year = 2026 AND month = 12')
    expect('2026-12 为开放会计期间', Boolean(periodRow) && periodRow.status === 'open', periodRow && periodRow.status)
    const salesFlow = one("SELECT * FROM approval_flows WHERE doc_type = 'sales_order'")
    const purchaseFlow = one("SELECT * FROM approval_flows WHERE doc_type = 'purchase_order'")
    expect('销售 / 采购订单默认启用确认前审批', Boolean(salesFlow && purchaseFlow) &&
      Number(salesFlow.enabled) === 1 && Number(salesFlow.require_approval) === 1 &&
      Number(purchaseFlow.enabled) === 1 && Number(purchaseFlow.require_approval) === 1,
    JSON.stringify({ sales: salesFlow && [salesFlow.enabled, salesFlow.require_approval], purchase: purchaseFlow && [purchaseFlow.enabled, purchaseFlow.require_approval] }))

    const customer = one("SELECT * FROM customers WHERE code = 'C-006' AND status = 'active'")
    const supplier = one("SELECT * FROM suppliers WHERE code = 'S-001' AND status = 'active'")
    const warehouseA = one("SELECT * FROM warehouses WHERE code = 'WH-A'")
    const warehouseB = one("SELECT * FROM warehouses WHERE code = 'WH-B'")
    const fgCtrl = one("SELECT * FROM materials WHERE code = 'FG-CTRL-101'")
    const fgCab = one("SELECT * FROM materials WHERE code = 'FG-CAB-106'")
    const fgHarness = one("SELECT * FROM materials WHERE code = 'FG-HARNESS-104'")
    const rmAl = one("SELECT * FROM materials WHERE code = 'RM-AL-001'")
    const rmCable = one("SELECT * FROM materials WHERE code = 'RM-CABLE-008'")
    const bomCtrl = one("SELECT * FROM boms WHERE code = 'BOM-CTRL-01' AND status = 'active'")
    const department = one("SELECT * FROM departments WHERE code = 'D04'")
    expect('夹具：客户 / 供应商 / 仓库 / 成品 / BOM / 申请部门齐全', Boolean(customer && supplier &&
      warehouseA && warehouseB && fgCtrl && fgCab && fgHarness && rmAl && rmCable && bomCtrl && department),
    JSON.stringify({ customer: customer && customer.code, supplier: supplier && supplier.code, bom: bomCtrl && bomCtrl.code }))

    /** 读取某科目在指定期间的余额（借方为正、贷方为负）。 */
    async function accountRows() {
      const result = await mustCall('GET', '/accounting/accounts?period=' + PERIOD)
      return result.rows || []
    }
    function balanceOf(rows, code) {
      const row = (rows || []).find((item) => String(item.code) === code)
      return row ? round(row.balance) : 0
    }
    async function stockRows() {
      const result = await mustCall('GET', '/inventory/stock')
      return result.rows || []
    }
    function stockCostRows(rows) {
      return round((rows || []).reduce((sum, row) => round(sum + Number(row.cost_amount || 0)), 0))
    }

    const baselineAccounts = await accountRows()
    const baselineStock = stockCostRows(await stockRows())
    expect('初始账套库存金额与总账 1403+1405 一致',
      near(baselineStock, balanceOf(baselineAccounts, '1403') + balanceOf(baselineAccounts, '1405'), 0.05),
      money(baselineStock) + ' / ' + money(balanceOf(baselineAccounts, '1403') + balanceOf(baselineAccounts, '1405')))

    /** 按来源取已过账凭证（含分录），用于核对业务单据与总账的对应关系。 */
    function voucherOf(source, sourceId) {
      const voucher = one('SELECT * FROM vouchers WHERE source = ? AND source_id = ? ORDER BY id DESC LIMIT 1',
        [String(source), String(sourceId)])
      if (!voucher) return null
      voucher.entries = all('SELECT * FROM voucher_entries WHERE voucher_id = ? ORDER BY line_no', [Number(voucher.id)])
      return voucher
    }

    /** 断言凭证存在、已过账、借贷平衡，并按「科目:借方/贷方」逐条核对金额。 */
    function expectVoucher(label, voucher, expectedEntries) {
      if (!voucher) {
        fail(label + '：凭证存在', '凭证缺失')
        return null
      }
      expect(label + '：凭证已过账', voucher.status === 'posted', String(voucher.number))
      const entries = (voucher.entries || []).map((entry) => ({
        account: String(entry.account_code), debit: round(entry.debit), credit: round(entry.credit),
      }))
      const debit = round(entries.reduce((sum, entry) => round(sum + entry.debit), 0))
      const credit = round(entries.reduce((sum, entry) => round(sum + entry.credit), 0))
      expect(label + '：借贷平衡', near(debit, credit) && debit > 0, money(debit) + ' / ' + money(credit))
      if (expectedEntries) {
        const actual = entries.map((entry) => entry.account + ':' + money(entry.debit) + '/' + money(entry.credit)).sort()
        const expected = expectedEntries
          .map(([account, entryDebit, entryCredit]) => account + ':' + money(entryDebit) + '/' + money(entryCredit))
          .sort()
        expect(label + '：科目与金额', JSON.stringify(actual) === JSON.stringify(expected), 'actual=' + JSON.stringify(actual))
      }
      return voucher
    }

    /** 业务单据只允许生成一张来源凭证，防止重复过账造成凭证多记。 */
    function expectSingleVoucher(label, source, sourceId) {
      const total = count('SELECT COUNT(*) AS n FROM vouchers WHERE source = ? AND source_id = ?', [String(source), String(sourceId)])
      expect(label + '：来源凭证唯一', total === 1, 'count=' + total)
    }

    function expectLink(label, sourceType, sourceId, targetType) {
      const total = count('SELECT COUNT(*) AS n FROM document_links WHERE source_type = ? AND source_id = ? AND target_type = ?',
        [sourceType, Number(sourceId), targetType])
      expect(label, total >= 1, 'links=' + total)
    }

    function stockRow(materialId, warehouseId) {
      return one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [Number(materialId), Number(warehouseId)])
    }
    function stockQty(materialId, warehouseId) {
      const row = stockRow(materialId, warehouseId)
      return row ? round(row.qty) : 0
    }

    /** 提交并审批通过一张订单：先发起审批，再由管理员审批通过，供业务确认前调用。 */
    async function submitAndApprove(docType, docRow) {
      const approvalDocLabels = {
        sales_order: '销售订单', purchase_order: '采购订单', sales_quotation: '销售报价单',
        sales_contract: '销售合同', subcontract_order: '委外订单',
      }
      const approval = await mustCall('POST', '/approvals', {
        doc_type: docType,
        doc_id: Number(docRow.id),
        doc_number: docRow.number,
        title: (approvalDocLabels[docType] || '单据') + ' ' + docRow.number + ' 验收审批',
        amount: Number(docRow.total),
        applicant: '张慧',
      })
      expect(docType + ' ' + docRow.number + ' 提交审批', Boolean(approval.row && approval.row.id) &&
        approval.row.status === 'pending', JSON.stringify({ id: approval.row && approval.row.id, status: approval.row && approval.row.status }))
      const approved = await mustCall('POST', '/approvals/' + approval.row.id + '/approve', { comment: 'E2E 验收同意' })
      expect(docType + ' ' + docRow.number + ' 审批通过', approved.row && approved.row.status === 'approved',
        approved.row && approved.row.status)
      return { approval: approval.row, approved: approved.row }
    }

    // ---------- 1. 售前：报价 → 确认 → 转销售订单 ----------
    console.log('\n[1] 销售：报价 → 确认 → 转销售订单')
    const quotation = await mustCall('POST', '/sales/quotations', {
      date: DATE,
      customer_id: Number(customer.id),
      warehouse_id: Number(warehouseB.id),
      salesman: '验收员',
      remark: 'E2E 验收报价',
      lines: [{ material_id: Number(fgCtrl.id), qty: 1, price: 46000, tax_rate: 13 }],
    })
    expect('销售报价创建为草稿并服务端重算金额', quotation.row.status === 'draft' &&
      near(quotation.row.amount, 46000) && near(quotation.row.tax_amount, 5980) && near(quotation.row.total, 51980),
    JSON.stringify({ number: quotation.row.number, amount: quotation.row.amount, total: quotation.row.total }))
    expect('报价单号按期间生成', /^BJ-202612-\d{4}$/.test(String(quotation.row.number)), quotation.row.number)

    await rejected('报价未审批通过不能确认', 'POST', '/sales/quotations/' + quotation.row.id + '/confirm', undefined, /需审批通过后才能确认报价/)
    await submitAndApprove('sales_quotation', quotation.row)
    const quotationConfirmed = await mustCall('POST', '/sales/quotations/' + quotation.row.id + '/confirm')
    expect('销售报价审批通过后确认成功', quotationConfirmed.row.status === 'confirmed', quotationConfirmed.row.status)

    const quotationConverted = await mustCall('POST', '/sales/quotations/' + quotation.row.id + '/convert',
      { date: DATE, warehouse_id: Number(warehouseB.id) })
    expect('报价转销售订单返回订单号', Boolean(quotationConverted.order_id) &&
      /^XS-202612-\d{4}$/.test(String(quotationConverted.order_number)), quotationConverted.order_number)
    const quotationOrder = await mustCall('GET', '/sales/orders/' + quotationConverted.order_id)
    expect('转单生成的销售订单为草稿且带报价来源', quotationOrder.row.status === 'draft' &&
      Number(quotationOrder.row.quotation_id) === Number(quotation.row.id) &&
      near(quotationOrder.row.total, 51980),
    JSON.stringify({ status: quotationOrder.row.status, quotation_id: quotationOrder.row.quotation_id, total: quotationOrder.row.total }))
    expectLink('报价 → 销售订单登记单据链路', 'sales_quotation', quotation.row.id, 'sales_order')
    await rejected('报价重复转单被拒绝', 'POST', '/sales/quotations/' + quotation.row.id + '/convert', { date: DATE }, /已转销售订单/)

    // ---------- 2. 售前：合同 → 激活 → 用合同创建销售订单 ----------
    console.log('\n[2] 销售：合同 → 激活 → 用合同创建销售订单')
    const contract = await mustCall('POST', '/sales/contracts', {
      date: DATE,
      customer_id: Number(customer.id),
      owner: '验收员',
      start_date: '2026-12-01',
      end_date: '2027-06-30',
      terms: 'E2E 验收合同：控制柜分批交付',
      lines: [{ material_id: Number(fgCtrl.id), qty: 3, price: 45500, tax_rate: 13 }],
    })
    expect('销售合同创建为草稿并重算价税合计', contract.row.status === 'draft' && near(contract.row.total, 3 * 45500 * 1.13),
      JSON.stringify({ number: contract.row.number, total: contract.row.total }))
    await rejected('合同未审批通过不能激活', 'POST', '/sales/contracts/' + contract.row.id + '/activate', undefined, /需审批通过后才能激活合同/)
    await submitAndApprove('sales_contract', contract.row)
    const contractActivated = await mustCall('POST', '/sales/contracts/' + contract.row.id + '/activate')
    expect('销售合同审批通过后激活成功', contractActivated.row.status === 'active' && Boolean(contractActivated.row.activated_at),
      contractActivated.row.status)

    const contractOrder = await mustCall('POST', '/sales/orders', {
      date: DATE,
      customer_id: Number(customer.id),
      warehouse_id: Number(warehouseB.id),
      contract_id: Number(contract.row.id),
      remark: 'E2E 验收合同订单',
      lines: [{ material_id: Number(fgCtrl.id), qty: 2, price: 45500, tax_rate: 13 }],
    })
    expect('用合同创建销售订单并保留合同来源', contractOrder.row.status === 'draft' &&
      Number(contractOrder.row.contract_id) === Number(contract.row.id) && near(contractOrder.row.total, 2 * 45500 * 1.13),
    JSON.stringify({ number: contractOrder.row.number, contract_id: contractOrder.row.contract_id, total: contractOrder.row.total }))
    await rejected('超过合同剩余数量下单被拒绝', 'POST', '/sales/orders', {
      date: DATE,
      customer_id: Number(customer.id),
      warehouse_id: Number(warehouseB.id),
      contract_id: Number(contract.row.id),
      lines: [{ material_id: Number(fgCtrl.id), qty: 5, price: 45500, tax_rate: 13 }],
    }, /合同剩余可下单数量不足/)
    const contractDetail = await mustCall('GET', '/sales/contracts/' + contract.row.id)
    expect('合同详情能查到关联销售订单', Array.isArray(contractDetail.orders) &&
      contractDetail.orders.some((row) => Number(row.id) === Number(contractOrder.row.id)),
    '订单数 ' + (contractDetail.orders || []).length)

    // ---------- 3. 销售订单审批闸门 → 确认 ----------
    console.log('\n[3] 销售订单：审批闸门 → 审批通过 → 确认')
    await rejected('未审批的销售订单不能直接确认', 'POST', '/sales/orders/' + quotationOrder.row.id + '/confirm',
      undefined, /需审批通过后才能确认/)
    const quotationApproval = await submitAndApprove('sales_order', quotationOrder.row)
    const quotationOrderConfirmed = await mustCall('POST', '/sales/orders/' + quotationOrder.row.id + '/confirm')
    expect('审批通过后销售订单确认成功', quotationOrderConfirmed.row.status === 'confirmed' &&
      quotationOrderConfirmed.row.approval_status === 'approved',
    JSON.stringify({ status: quotationOrderConfirmed.row.status, approval_status: quotationOrderConfirmed.row.approval_status }))
    await rejected('已审批通过的销售订单不能重复发起审批', 'POST', '/approvals', {
      doc_type: 'sales_order', doc_id: Number(quotationOrder.row.id), doc_number: quotationOrder.row.number,
      title: '重复审批', amount: Number(quotationOrder.row.total), applicant: '张慧',
    }, /已审批通过/)

    await rejected('合同订单未审批时不能确认', 'POST', '/sales/orders/' + contractOrder.row.id + '/confirm',
      undefined, /需审批通过后才能确认/)
    await submitAndApprove('sales_order', contractOrder.row)
    const contractOrderConfirmed = await mustCall('POST', '/sales/orders/' + contractOrder.row.id + '/confirm')
    expect('合同订单审批通过后确认成功', contractOrderConfirmed.row.status === 'confirmed',
      contractOrderConfirmed.row.status)

    // ---------- 4. 销售订单下推生产工单（工艺路线排工） ----------
    console.log('\n[4] 生产：销售订单下推生产工单')
    const workOrderPush = await mustCall('POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'work-order', date: DATE })
    const workOrderCreated = Array.isArray(workOrderPush.created)
      ? workOrderPush.created.find((item) => item.type === 'work_order')
      : null
    expect('销售订单下推生成生产工单', Boolean(workOrderCreated) &&
      /^WO-202612-\d{4}$/.test(String(workOrderCreated.number)), JSON.stringify(workOrderPush.created))
    const workOrderId = workOrderCreated.id
    expectLink('销售订单 → 生产工单登记单据链路', 'sales_order', quotationOrder.row.id, 'work_order')

    const workOrder = await mustCall('GET', '/production/work-orders/' + workOrderId)
    expect('工单带 BOM 用料与工艺路线工序', workOrder.row.status === 'planned' &&
      near(workOrder.row.qty, 1) && Array.isArray(workOrder.materials) && workOrder.materials.length > 0 &&
      Array.isArray(workOrder.operations) && workOrder.operations.length >= 3,
    JSON.stringify({
      status: workOrder.row.status, qty: workOrder.row.qty,
      materials: (workOrder.materials || []).length, operations: (workOrder.operations || []).length,
    }))
    expect('工单工序按启用工艺路线排工并带工作中心 / 计件工价',
      (workOrder.operations || []).every((operation) => Boolean(operation.name) && Boolean(operation.work_center)) &&
      (workOrder.operations || []).some((operation) => Number(operation.piece_rate) > 0),
    JSON.stringify((workOrder.operations || []).map((operation) => [operation.seq, operation.name, operation.work_center, operation.piece_rate])))
    const salesFlowAfterPush = await mustCall('GET', '/flow/orders/sales/' + quotationOrder.row.id)
    expect('销售流程详情显示生产工单步骤完成', (salesFlowAfterPush.row.steps || []).some((step) =>
      step.key === 'work-order' && step.state === 'done'), JSON.stringify((salesFlowAfterPush.row.steps || []).map((step) => [step.key, step.state])))

    // ---------- 5. 生产：下达 → 领料 → 报工过站 → 报检 → 完工入库 ----------
    console.log('\n[5] 生产：下达 → 领料 → 报工过站 → 检验 → 完工入库')
    const releasedWorkOrder = await mustCall('POST', '/production/work-orders/' + workOrderId + '/release',
      { actual_start: DATE })
    expect('生产工单下达成功', releasedWorkOrder.row.status === 'released', releasedWorkOrder.row.status)

    const materialQtyBeforeIssue = new Map()
    for (const material of workOrder.materials || []) materialQtyBeforeIssue.set(Number(material.material_id), stockQty(material.material_id, warehouseA.id))
    const issued = await mustCall('POST', '/production/work-orders/' + workOrderId + '/issue', { date: DATE })
    expect('生产领料成功并生成材料单据', Number(issued.amount) > 0 &&
      /^LL-202612-\d{4}$/.test(String(issued.material_doc_number)) && issued.row.status === 'in_progress',
    JSON.stringify({ amount: issued.amount, doc: issued.material_doc_number, status: issued.row.status }))
    expect('领料写入已发数量与库存流水', (issued.materials || []).every((material) => Number(material.issued_qty) > 0) &&
      count("SELECT COUNT(*) AS n FROM inventory_movements WHERE source_type = 'work_order' AND source_id = ? AND type = 'production_out'", [workOrderId]) >= 1)
    const issueVoucher = voucherOf('production_issue', workOrderId)
    expectVoucher('生产领料凭证（借生产成本 / 贷原材料）', issueVoucher,
      [['5001', issued.amount, 0], ['1403', 0, issued.amount]])
    expectSingleVoucher('生产领料', 'production_issue', workOrderId)
    for (const item of issued.issued || []) {
      const materialId = Number(item.material_id)
      const before = materialQtyBeforeIssue.get(materialId)
      const after = stockQty(materialId, item.warehouse_id)
      expect('领料扣减库存 ' + (item.code || materialId),
        before === undefined || near(after, before - Number(item.qty), 0.05), (before === undefined ? '?' : before) + ' → ' + after)
    }
    expect('领料行数覆盖 BOM 用料', (issued.issued || []).length === (workOrder.materials || []).length,
      (issued.issued || []).length + ' / ' + (workOrder.materials || []).length)

    const mesDetail = await mustCall('GET', '/mes/work-orders/' + workOrderId)
    const operations = (mesDetail.operations || []).slice().sort((left, right) => Number(left.seq) - Number(right.seq))
    expect('报工过站取到工单工序与工作中心', operations.length >= 3 &&
      operations.every((operation) => Boolean(operation.work_center_id)), JSON.stringify(operations.map((operation) => [operation.seq, operation.work_center_id])))
    await rejected('跨序过站被拒绝', 'POST', '/mes/passes', {
      work_order_id: workOrderId, operation_id: Number(operations[1].id), qty: 1, result: 'pass', date: DATE,
    }, /工序/)
    await rejected('超量过站被拒绝', 'POST', '/mes/passes', {
      work_order_id: workOrderId, operation_id: Number(operations[0].id),
      qty: Number(workOrder.row.qty) + 100, result: 'pass', date: DATE,
    }, /超过|剩余/)
    let lastPass = null
    for (const operation of operations) {
      lastPass = await mustCall('POST', '/mes/passes', {
        work_order_id: workOrderId,
        operation_id: Number(operation.id),
        work_center_id: operation.work_center_id,
        station: operation.work_center,
        qty: Number(workOrder.row.qty),
        result: 'pass',
        date: DATE,
        remark: 'E2E 验收过站',
      })
      expect('工序 ' + operation.seq + ' 过站成功并回写数量', Boolean(lastPass.pass && lastPass.pass.id) &&
        Boolean(lastPass.row && lastPass.row.row), String(operation.name))
    }
    const afterPasses = await mustCall('GET', '/production/work-orders/' + workOrderId)
    expect('全部工序过站后工单状态为已完成、成品尚未入库', afterPasses.row.status === 'completed' &&
      near(afterPasses.row.completed_qty, 0), JSON.stringify({ status: afterPasses.row.status, completed_qty: afterPasses.row.completed_qty }))
    expect('过站记录写入最近过站与当前工序',
      (afterPasses.operations || []).every((operation) => operation.status === 'done' && Number(operation.pass_qty) === Number(workOrder.row.qty)),
    JSON.stringify((afterPasses.operations || []).map((operation) => [operation.seq, operation.status, operation.pass_qty])))
    await rejected('已完工（工序全部过站）工单拒绝继续过站', 'POST', '/mes/passes', {
      work_order_id: workOrderId, operation_id: Number(operations[0].id), qty: 1, result: 'fail', date: DATE,
    }, /已完工|全部完成/)

    const workInspection = await mustCall('POST', '/quality/inspections/from-work-order', {
      workOrderId: workOrderId, type: 'final', qty: Number(workOrder.row.qty), date: DATE, inspector: '吴芳',
    })
    expect('生产工单下推成品检验草稿', workInspection.count === 1 && Array.isArray(workInspection.rows) &&
      workInspection.rows[0].source_type === 'work_order' && Number(workInspection.rows[0].source_id) === Number(workOrderId),
    JSON.stringify({ count: workInspection.count, numbers: workInspection.numbers }))
    const checkWorkOrder = await mustCall('GET', '/production/work-orders/' + workOrderId)
    expect('报检后工单检验状态置为待检', checkWorkOrder.row.inspection_status === 'pending', checkWorkOrder.row.inspection_status)
    const inspectionDone = await mustCall('POST', '/quality/inspections/' + workInspection.rows[0].id + '/complete', {
      qualified_qty: Number(workOrder.row.qty), unqualified_qty: 0, result: 'pass', inspector: '吴芳',
    })
    expect('成品检验完成并判合格', inspectionDone.row.status === 'completed' && inspectionDone.row.result === 'pass',
      JSON.stringify({ status: inspectionDone.row.status, result: inspectionDone.row.result }))
    expect('成品检验完成自动生成检验报告', Boolean(inspectionDone.report) &&
      /^JYBG-\d{6}-\d{4}$/.test(inspectionDone.report.report_number || ''),
    inspectionDone.report && inspectionDone.report.report_number)
    const passReport = await mustCall('GET', '/quality/inspections/' + workInspection.rows[0].id + '/report')
    expect('检验报告接口返回同一份快照', passReport.report && inspectionDone.report &&
      passReport.report.report_number === inspectionDone.report.report_number &&
      passReport.report.conclusion.result === 'pass' && passReport.report.company,
    JSON.stringify({ number: passReport.report && passReport.report.report_number }))
    const checkedWorkOrder = await mustCall('GET', '/production/work-orders/' + workOrderId)
    expect('检验结论回写工单检验状态', checkedWorkOrder.row.inspection_status === 'passed', checkedWorkOrder.row.inspection_status)

    const fgStockBeforeComplete = stockQty(fgCtrl.id, warehouseB.id)
    const completed = await mustCall('POST', '/production/work-orders/' + workOrderId + '/complete',
      { qty: Number(workOrder.row.qty), date: DATE })
    expect('工序完工后仍可完工入库并置为已完工', completed.row.status === 'completed' &&
      near(completed.row.completed_qty, workOrder.row.qty) && completed.completion && completed.completion.finished === true,
    JSON.stringify({ status: completed.row.status, completed_qty: completed.row.completed_qty, amount: completed.completion && completed.completion.amount }))
    const completeVoucher = voucherOf('production_complete', workOrderId)
    expectVoucher('完工入库凭证（借库存商品 / 贷生产成本）', completeVoucher,
      [['1405', completed.completion.amount, 0], ['5001', 0, completed.completion.amount]])
    expectSingleVoucher('完工入库', 'production_complete', workOrderId)
    expect('完工入库增加成品库存', near(stockQty(fgCtrl.id, warehouseB.id), fgStockBeforeComplete + Number(workOrder.row.qty), 0.05),
      fgStockBeforeComplete + ' → ' + stockQty(fgCtrl.id, warehouseB.id))
    const materialDocs = await mustCall('GET', '/production/work-orders/' + workOrderId + '/material-docs')
    expect('工单材料单据可查且领料单与凭证关联', materialDocs.total >= 1 &&
      (materialDocs.rows || []).some((row) => row.doc_type === 'issue' && String(row.voucher_number) === String(issueVoucher.number)),
    JSON.stringify((materialDocs.rows || []).map((row) => [row.doc_type, row.number, row.voucher_number])))

    // ---------- 6. 销售：发货通知 → 发货 → 出库 → 发票 → 应收 → 收款 ----------
    console.log('\n[6] 销售：发货通知 → 发货 → 出库过账 → 发票过账 → 应收 → 收款核销')
    const deliveryPush = await mustCall('POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'delivery', date: DATE })
    const deliveryCreated = (deliveryPush.created || []).find((item) => item.type === 'sales_delivery')
    expect('销售订单下推发货通知草稿', Boolean(deliveryCreated) && /^FH-202612-\d{4}$/.test(String(deliveryCreated.number)),
      JSON.stringify(deliveryPush.created))
    expectLink('销售订单 → 发货通知登记单据链路', 'sales_order', quotationOrder.row.id, 'sales_delivery')
    const deliveryId = deliveryCreated.id
    const deliveryDetail = await mustCall('GET', '/sales/deliveries/' + deliveryId)
    expect('发货通知草稿带订单与明细', deliveryDetail.row.status === 'draft' &&
      Number(deliveryDetail.row.order_id) === Number(quotationOrder.row.id) &&
      Array.isArray(deliveryDetail.lines) && deliveryDetail.lines.length === 1,
    JSON.stringify({ status: deliveryDetail.row.status, lines: (deliveryDetail.lines || []).length }))
    await rejected('存在草稿发货通知时不能直接下推出库', 'POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'outbound', date: DATE }, /发货通知/)
    await rejected('重复下推发货通知被拒绝', 'POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'delivery', date: DATE }, /未发货的发货通知/)

    const fgStockBeforeShip = stockQty(fgCtrl.id, warehouseB.id)
    const shipped = await mustCall('POST', '/sales/deliveries/' + deliveryId + '/ship',
      { carrier: '顺捷物流', tracking_number: 'SF-E2E-001', date: DATE })
    const outboundId = shipped.row && shipped.row.outbound_id
    expect('发货生成销售出库单草稿并回写单号', shipped.row.status === 'shipped' && Boolean(outboundId) &&
      /^CK-202612-\d{4}$/.test(String(shipped.row.outbound_number)),
    JSON.stringify({ status: shipped.row.status, outbound: shipped.row.outbound_number }))
    expectLink('发货通知 → 销售出库登记单据链路', 'sales_delivery', deliveryId, 'sales_outbound')
    expectLink('销售订单 → 销售出库登记单据链路', 'sales_order', quotationOrder.row.id, 'sales_outbound')

    const outboundDetail = await mustCall('GET', '/sales/outbounds/' + outboundId)
    expect('销售出库单草稿明细与订单一致', outboundDetail.row.status === 'draft' &&
      Number(outboundDetail.row.order_id) === Number(quotationOrder.row.id) &&
      near(outboundDetail.row.amount, 46000) && (outboundDetail.lines || []).length === 1,
    JSON.stringify({ status: outboundDetail.row.status, amount: outboundDetail.row.amount }))
    const outboundPosted = await mustCall('POST', '/sales/outbounds/' + outboundId + '/post')
    expect('销售出库过账成功并回写成本', outboundPosted.row.status === 'posted' &&
      Number(outboundPosted.row.cost_amount) > 0,
    JSON.stringify({ status: outboundPosted.row.status, cost: outboundPosted.row.cost_amount }))
    expectVoucher('销售出库凭证（借主营业务成本 / 贷库存商品）', outboundPosted.voucher,
      [['6401', outboundPosted.row.cost_amount, 0], ['1405', 0, outboundPosted.row.cost_amount]])
    expectSingleVoucher('销售出库', 'sales_outbound', outboundId)
    expect('销售出库扣减成品库存', near(stockQty(fgCtrl.id, warehouseB.id), fgStockBeforeShip - 1, 0.05),
      fgStockBeforeShip + ' → ' + stockQty(fgCtrl.id, warehouseB.id))
    await rejected('销售出库重复过账被拒绝', 'POST', '/sales/outbounds/' + outboundId + '/post', undefined, /只有草稿/)

    const invoicePush = await mustCall('POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'invoice', date: DATE })
    const invoiceCreated = (invoicePush.created || []).find((item) => item.type === 'sales_invoice')
    expect('销售订单下推销售发票草稿', Boolean(invoiceCreated) && /^FP-XS-202612-\d{4}$/.test(String(invoiceCreated.number)),
      JSON.stringify(invoicePush.created))
    const invoiceId = invoiceCreated.id
    const invoicePosted = await mustCall('POST', '/sales/invoices/' + invoiceId + '/post')
    expect('销售发票过账生成应收单', invoicePosted.row.status === 'posted' &&
      near(invoicePosted.row.total, 51980) && Boolean(invoicePosted.row.receivable_id),
    JSON.stringify({ total: invoicePosted.row.total, receivable: invoicePosted.row.receivable_id }))
    expectVoucher('销售发票凭证（借应收 / 贷收入与销项税）', invoicePosted.voucher,
      [['1122', 51980, 0], ['6001', 0, 46000], ['22210102', 0, 5980]])
    expectSingleVoucher('销售发票', 'sales_invoice', invoiceId)
    const receivable = await mustCall('GET', '/ar/receivables/' + invoicePosted.row.receivable_id)
    expect('应收单金额与余额等于发票价税合计', near(receivable.row.amount, 51980) &&
      near(receivable.row.balance, 51980) && receivable.row.status === 'open' &&
      receivable.row.source_type === 'sales_invoice',
    JSON.stringify({ amount: receivable.row.amount, balance: receivable.row.balance, status: receivable.row.status }))
    expect('税务发票台账同步销售发票', count("SELECT COUNT(*) AS n FROM tax_invoices WHERE source_type = 'sales_invoice' AND source_id = ?", [invoiceId]) === 1)

    const receiptPush = await mustCall('POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'receipt', date: DATE })
    const receiptCreated = (receiptPush.created || []).find((item) => item.type === 'receipt')
    expect('销售订单下推收款单并核销应收', Boolean(receiptCreated) && /^SK-202612-\d{4}$/.test(String(receiptCreated.number)),
      JSON.stringify(receiptPush.created))
    const receiptId = receiptCreated.id
    const receiptPosted = await mustCall('POST', '/ar/receipts/' + receiptId + '/post')
    expect('收款过账并核销应收', receiptPosted.receipt.status === 'posted' &&
      (receiptPosted.receipt.allocations || []).length === 1 &&
      near((receiptPosted.receipt.allocations || [])[0].amount, 51980),
    JSON.stringify({ status: receiptPosted.receipt.status, allocations: (receiptPosted.receipt.allocations || []).length }))
    expectVoucher('收款凭证（借银行存款 / 贷应收）', receiptPosted.voucher,
      [['100201', 51980, 0], ['1122', 0, 51980]])
    const settledReceivable = await mustCall('GET', '/ar/receivables/' + invoicePosted.row.receivable_id)
    expect('应收单收款后余额归零并结清', near(settledReceivable.row.balance, 0) && settledReceivable.row.status === 'settled',
      JSON.stringify({ balance: settledReceivable.row.balance, status: settledReceivable.row.status }))
    await rejected('应收已结清后重复下推收款被拒绝', 'POST', '/flow/orders/sales/' + quotationOrder.row.id + '/push',
      { step: 'receipt', date: DATE }, /应收单已全部收款/)
    expectLink('销售订单 → 销售发票登记单据链路', 'sales_order', quotationOrder.row.id, 'sales_invoice')
    expectLink('销售订单 → 收款登记单据链路', 'sales_order', quotationOrder.row.id, 'receipt')

    const salesFlowFinished = await mustCall('GET', '/flow/orders/sales/' + quotationOrder.row.id)
    const salesStepStates = (salesFlowFinished.row.steps || []).map((step) => [step.key, step.state])
    expect('销售全链步骤全部完成', salesFlowFinished.row.complete === true &&
      Number(salesFlowFinished.row.progress) === 100 &&
      (salesFlowFinished.row.steps || []).every((step) => step.state === 'done' || step.state === 'skipped'),
    JSON.stringify(salesStepStates))
    expect('销售全链完成后无待下推动作', (salesFlowFinished.available_pushes || [])
      .filter((item) => item.step !== 'confirm').every((item) => item.enabled === false),
    JSON.stringify((salesFlowFinished.available_pushes || []).map((item) => [item.step, item.status])))

    // ---------- 7. 采购：申请 → 审批 → 采购订单 → 审批确认 ----------
    console.log('\n[7] 采购：申请 → 审批 → 转采购订单 → 审批 → 确认')
    const requisition = await mustCall('POST', '/purchase/requisitions', {
      date: DATE,
      applicant: '验收员',
      department_id: Number(department.id),
      required_date: '2026-12-20',
      remark: 'E2E 验收采购申请',
      lines: [{ material_id: Number(rmAl.id), qty: 100, price: 26.5, tax_rate: 13 }],
    })
    expect('采购申请创建为草稿并重算价税合计', requisition.row.status === 'draft' && near(requisition.row.total, 2994.5),
      JSON.stringify({ number: requisition.row.number, total: requisition.row.total }))
    await rejected('未审批的采购申请不能直接转采购订单', 'POST', '/purchase/requisitions/' + requisition.row.id + '/convert',
      { supplier_id: Number(supplier.id), date: DATE }, /只有审批通过/)
    const submittedRequisition = await mustCall('POST', '/purchase/requisitions/' + requisition.row.id + '/submit')
    expect('采购申请提交成功', submittedRequisition.row.status === 'submitted', submittedRequisition.row.status)
    const approvedRequisition = await mustCall('POST', '/purchase/requisitions/' + requisition.row.id + '/approve',
      { approver: '张慧' })
    expect('采购申请审批通过', approvedRequisition.row.status === 'approved' && approvedRequisition.row.approved_by === '张慧',
      JSON.stringify({ status: approvedRequisition.row.status, by: approvedRequisition.row.approved_by }))
    const requisitionConverted = await mustCall('POST', '/purchase/requisitions/' + requisition.row.id + '/convert', {
      supplier_id: Number(supplier.id), date: DATE, warehouse_id: Number(warehouseA.id),
    })
    const purchaseOrder = await mustCall('GET', '/purchase/orders/' + requisitionConverted.order_id)
    expect('采购申请转采购订单并保留申请来源', purchaseOrder.row.status === 'draft' &&
      near(purchaseOrder.row.total, 2994.5) && Number(purchaseOrder.row.requisition_id) === Number(requisition.row.id),
    JSON.stringify({ number: purchaseOrder.row.number, requisition_id: purchaseOrder.row.requisition_id, total: purchaseOrder.row.total }))
    expectLink('采购申请 → 采购订单登记单据链路', 'purchase_requisition', requisition.row.id, 'purchase_order')
    const purchaseOrderId = purchaseOrder.row.id
    await rejected('未审批的采购订单不能直接确认', 'POST', '/purchase/orders/' + purchaseOrderId + '/confirm',
      undefined, /需审批通过后才能确认/)
    await submitAndApprove('purchase_order', purchaseOrder.row)
    const purchaseConfirmed = await mustCall('POST', '/purchase/orders/' + purchaseOrderId + '/confirm')
    expect('审批通过后采购订单确认成功', purchaseConfirmed.row.status === 'confirmed',
      purchaseConfirmed.row.status)

    // ---------- 8. 采购：入库 → 收料检验 → 不良处置 / CAPA → 发票 → 应付 → 付款 ----------
    console.log('\n[8] 采购：入库过账 → 收料检验 → 不良处置 / CAPA → 发票 → 应付 → 付款')
    const rawStockBeforeInbound = stockQty(rmAl.id, warehouseA.id)
    const inboundPush = await mustCall('POST', '/flow/orders/purchase/' + purchaseOrderId + '/push',
      { step: 'inbound', date: DATE })
    const inboundCreated = (inboundPush.created || []).find((item) => item.type === 'purchase_inbound')
    expect('采购订单下推采购入库草稿', Boolean(inboundCreated) && /^RK-202612-\d{4}$/.test(String(inboundCreated.number)),
      JSON.stringify(inboundPush.created))
    const inboundId = inboundCreated.id
    const inboundPosted = await mustCall('POST', '/purchase/inbounds/' + inboundId + '/post')
    expect('采购入库过账成功并回写金额', inboundPosted.row.status === 'posted' && near(inboundPosted.row.amount, 2650),
      JSON.stringify({ status: inboundPosted.row.status, amount: inboundPosted.row.amount }))
    expectVoucher('采购入库暂估凭证（借原材料 / 贷暂估应付）', inboundPosted.voucher,
      [['1403', 2650, 0], ['2202', 0, 2650]])
    expectSingleVoucher('采购入库', 'purchase_inbound', inboundId)
    const rawStockAfterInbound = stockQty(rmAl.id, warehouseA.id)
    expect('采购入库增加原材料库存', near(rawStockAfterInbound, rawStockBeforeInbound + 100, 0.05),
      rawStockBeforeInbound + ' → ' + rawStockAfterInbound)
    await rejected('采购入库重复过账被拒绝', 'POST', '/purchase/inbounds/' + inboundId + '/post', undefined, /只有草稿/)

    const iqc = await mustCall('POST', '/quality/inspections/from-purchase-order', {
      orderId: purchaseOrderId, type: 'incoming', date: DATE, inspector: '吴芳',
    })
    expect('采购订单下推来料检验草稿', iqc.count === 1 && iqc.rows[0].type === 'incoming' &&
      iqc.rows[0].source_type === 'purchase_order' && Number(iqc.rows[0].source_id) === Number(purchaseOrderId),
    JSON.stringify({ count: iqc.count, numbers: iqc.numbers }))
    const iqcId = iqc.rows[0].id
    const iqcDone = await mustCall('POST', '/quality/inspections/' + iqcId + '/complete', {
      qualified_qty: 98, unqualified_qty: 2, result: 'fail', inspector: '吴芳',
      defect_items: [{ name: '尺寸超差', qty: 2 }],
    })
    expect('来料检验完成并判不合格', iqcDone.row.status === 'completed' && iqcDone.row.result === 'fail' &&
      near(iqcDone.row.unqualified_qty, 2),
    JSON.stringify({ status: iqcDone.row.status, result: iqcDone.row.result, unqualified: iqcDone.row.unqualified_qty }))
    expect('不合格检验完成自动生成检验报告', Boolean(iqcDone.report) && iqcDone.report.conclusion &&
      iqcDone.report.conclusion.result === 'fail' && iqcDone.report.defect_items.length === 1 &&
      iqcDone.report.quantity.unqualified_qty === 2,
    iqcDone.report && JSON.stringify({ number: iqcDone.report.report_number, defects: iqcDone.report.defect_items.length }))
    const failReport = await mustCall('GET', '/quality/inspections/' + iqcId + '/report')
    expect('不合格报告号幂等并带不良项快照', failReport.report && failReport.report.report_number === iqcDone.report.report_number &&
      failReport.report.defect_items.length === 1, failReport.report && failReport.report.report_number)
    const eightD = await mustCall('POST', '/quality/8d/from-inspection', {
      inspection_id: iqcId, created_by: '吴芳', due_date: DATE,
    })
    expect('不合格检验单可发起 8D 报告', Boolean(eightD.row) && /^8D-\d{6}-\d{4}$/.test(eightD.row.number || '') &&
      eightD.row.source_number === iqcDone.row.number && eightD.row.steps.length === 8,
    eightD.row && JSON.stringify({ number: eightD.row.number, source: eightD.row.source_number }))
    expect('8D 自动带入 D2/D3 内容', eightD.row.steps.find((step) => step.phase === 'd2').content.includes(iqcDone.row.number) &&
      eightD.row.steps.find((step) => step.phase === 'd3').content.includes('隔离'),
    eightD.row.steps.find((step) => step.phase === 'd2').content.slice(0, 60))
    const duplicateEightD = await call('POST', '/quality/8d/from-inspection', { inspection_id: iqcId })
    expect('同一检验单未关闭 8D 时拒绝重复发起', duplicateEightD.status === 400 && /未关闭的 8D/.test(duplicateEightD.data.error || ''),
      duplicateEightD.data.error || '')
    const eightDId = Number(eightD.row.id)
    const closeTooEarly = await call('POST', '/quality/8d/' + eightDId + '/close', {})
    expect('8D 八步未完成时拒绝关闭', closeTooEarly.status === 400 && /未完成/.test(closeTooEarly.data.error || ''),
      closeTooEarly.data.error || '')
    for (const phase of ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8']) {
      await mustCall('POST', '/quality/8d/' + eightDId + '/steps/' + phase, {
        content: phase.toUpperCase() + ' E2E 验收内容', owner: '吴芳', due_date: DATE, status: 'done',
      })
    }
    const eightDDetail = await mustCall('GET', '/quality/8d/' + eightDId)
    expect('8D 八步保存后进度 100%', eightDDetail.row.done_count === 8 && eightDDetail.row.progress === 100 &&
      eightDDetail.row.status === 'in_progress', JSON.stringify({ done: eightDDetail.row.done_count, status: eightDDetail.row.status }))
    const eightDClosed = await mustCall('POST', '/quality/8d/' + eightDId + '/close', { remark: 'E2E 验收关闭' })
    expect('8D 八步完成后可关闭', eightDClosed.row.status === 'closed' && Boolean(eightDClosed.row.closed_at), eightDClosed.row.number)
    const eightDList = await mustCall('GET', '/quality/8d?q=' + encodeURIComponent(eightD.row.number))
    expect('8D 列表可检索到报告并带进度', eightDList.rows.some((row) => Number(row.id) === eightDId && row.done_count === 8),
      'total=' + eightDList.total)
    const inspectionDetail = await mustCall('GET', '/quality/inspections/' + iqcId)
    const defectItems = (inspectionDetail.row && inspectionDetail.row.defect_items) || []
    expect('检验单保存不良项快照', defectItems.length === 1 && defectItems[0].name === '尺寸超差' &&
      near(defectItems[0].qty, 2), JSON.stringify(defectItems))

    const disposition = await mustCall('POST', '/quality/dispositions', {
      inspection_id: iqcId, disposition: 'scrap', qty: 2, warehouse_id: Number(warehouseA.id), date: DATE,
      remark: 'E2E 验收不良报废',
    })
    expect('不良处置草稿创建成功', disposition.row.status === 'draft' && disposition.row.disposition === 'scrap',
      JSON.stringify({ number: disposition.row.number, disposition: disposition.row.disposition }))
    const dispositionPosted = await mustCall('POST', '/quality/dispositions/' + disposition.row.id + '/post')
    expect('报废处置过账并扣减库存', dispositionPosted.row.status === 'posted' &&
      Boolean(dispositionPosted.stock) && near(dispositionPosted.stock.amount, 52),
    JSON.stringify({ status: dispositionPosted.row.status, stock: dispositionPosted.stock && dispositionPosted.stock.amount }))
    expectVoucher('报废处置凭证（借营业外支出 / 贷原材料）', dispositionPosted.voucher,
      [['6711', 52, 0], ['1403', 0, 52]])
    expect('报废出库扣减原材料库存', near(stockQty(rmAl.id, warehouseA.id), rawStockAfterInbound - 2, 0.05),
      rawStockAfterInbound + ' → ' + stockQty(rmAl.id, warehouseA.id))
    const iqcAfterDisposition = await mustCall('GET', '/quality/inspections/' + iqcId)
    expect('检验单处置状态回写为已处置', iqcAfterDisposition.row.disposition_status === 'done',
      iqcAfterDisposition.row.disposition_status)

    const capa = await mustCall('POST', '/quality/capa', {
      title: 'E2E 来料尺寸超差 CAPA',
      problem: '来料 2 件尺寸超差报废',
      root_cause: '供应商折弯模具磨损',
      corrective_action: '供应商更换模具并全检',
      preventive_action: '加严来料抽检',
      owner: '吴芳',
      due_date: '2026-12-25',
      source_type: 'inspection',
      source_id: Number(iqcId),
    })
    expect('CAPA 登记成功并关联检验来源', capa.row.status === 'open' && Boolean(capa.row.source_number),
      JSON.stringify({ number: capa.row.number, status: capa.row.status, source: capa.row.source_number }))
    const capaAction = await mustCall('POST', '/quality/capa/' + capa.row.id + '/actions', {
      action: '更换供应商折弯模具并全检', owner: '赵刚', due_date: '2026-12-20',
    })
    expect('CAPA 措施可写', Boolean(capaAction.row && capaAction.row.id) && capaAction.row.status === 'open',
      JSON.stringify({ id: capaAction.row && capaAction.row.id, status: capaAction.row && capaAction.row.status }))
    const capaActionDone = await mustCall('POST', '/quality/capa-actions/' + capaAction.row.id + '/complete')
    expect('CAPA 措施完成', capaActionDone.row.status === 'done', capaActionDone.row.status)
    const startedCapa = await mustCall('POST', '/quality/capa/' + capa.row.id + '/start')
    expect('CAPA 启动进入进行中', startedCapa.row.status === 'in_progress', startedCapa.row.status)
    const submittedCapa = await mustCall('POST', '/quality/capa/' + capa.row.id + '/submit')
    expect('CAPA 提交验证', submittedCapa.row.status === 'pending_verify', submittedCapa.row.status)
    const verifiedCapa = await mustCall('POST', '/quality/capa/' + capa.row.id + '/verify', { comment: 'E2E 验收通过' })
    expect('CAPA 验证关闭', verifiedCapa.row.status === 'closed' && Boolean(verifiedCapa.row.verified_at),
      JSON.stringify({ status: verifiedCapa.row.status, verified_at: verifiedCapa.row.verified_at }))

    const purchaseInvoicePush = await mustCall('POST', '/flow/orders/purchase/' + purchaseOrderId + '/push',
      { step: 'invoice', date: DATE })
    const purchaseInvoiceCreated = (purchaseInvoicePush.created || []).find((item) => item.type === 'purchase_invoice')
    expect('采购订单下推采购发票草稿', Boolean(purchaseInvoiceCreated) &&
      /^FP-CG-202612-\d{4}$/.test(String(purchaseInvoiceCreated.number)), JSON.stringify(purchaseInvoicePush.created))
    const purchaseInvoiceId = purchaseInvoiceCreated.id
    const purchaseInvoicePosted = await mustCall('POST', '/purchase/invoices/' + purchaseInvoiceId + '/post')
    expect('采购发票过账并生成应付单', purchaseInvoicePosted.row.status === 'posted' &&
      near(purchaseInvoicePosted.row.total, 2994.5) && Boolean(purchaseInvoicePosted.row.payable_id) &&
      Number(purchaseInvoicePosted.reversedInbounds) === 1,
    JSON.stringify({ total: purchaseInvoicePosted.row.total, payable: purchaseInvoicePosted.row.payable_id, reversed: purchaseInvoicePosted.reversedInbounds }))
    expectVoucher('采购发票凭证（冲暂估 + 借原材料 / 进项税 / 贷应付）', purchaseInvoicePosted.voucher,
      [['2202', 2650, 0], ['1403', 0, 2650], ['1403', 2650, 0], ['22210101', 344.5, 0], ['2202', 0, 2994.5]])
    expectSingleVoucher('采购发票', 'purchase_invoice', purchaseInvoiceId)
    const inboundAfterInvoice = one('SELECT * FROM purchase_inbounds WHERE id = ?', [inboundId])
    expect('入库单凭证关联改指向冲暂估发票凭证', Number(inboundAfterInvoice.voucher_id) === Number(purchaseInvoicePosted.voucher.id),
      JSON.stringify({ inbound_voucher: inboundAfterInvoice.voucher_id, invoice_voucher: purchaseInvoicePosted.voucher.id }))
    const payable = await mustCall('GET', '/ap/payables/' + purchaseInvoicePosted.row.payable_id)
    expect('应付单金额与余额等于发票价税合计', near(payable.row.amount, 2994.5) &&
      near(payable.row.balance, 2994.5) && payable.row.status === 'open',
    JSON.stringify({ amount: payable.row.amount, balance: payable.row.balance }))

    const paymentPush = await mustCall('POST', '/flow/orders/purchase/' + purchaseOrderId + '/push',
      { step: 'payment', date: DATE })
    const paymentCreated = (paymentPush.created || []).find((item) => item.type === 'payment')
    expect('采购订单下推付款单并核销应付', Boolean(paymentCreated) && /^FK-202612-\d{4}$/.test(String(paymentCreated.number)),
      JSON.stringify(paymentPush.created))
    const paymentPosted = await mustCall('POST', '/ap/payments/' + paymentCreated.id + '/post')
    expect('付款过账并核销应付', paymentPosted.payment.status === 'posted' &&
      (paymentPosted.payment.allocations || []).length === 1 &&
      near((paymentPosted.payment.allocations || [])[0].amount, 2994.5),
    JSON.stringify({ status: paymentPosted.payment.status, allocations: (paymentPosted.payment.allocations || []).length }))
    expectVoucher('付款凭证（借应付 / 贷银行存款）', paymentPosted.voucher,
      [['2202', 2994.5, 0], ['100201', 0, 2994.5]])
    const settledPayable = await mustCall('GET', '/ap/payables/' + purchaseInvoicePosted.row.payable_id)
    expect('应付单付款后余额归零并结清', near(settledPayable.row.balance, 0) && settledPayable.row.status === 'settled',
      JSON.stringify({ balance: settledPayable.row.balance, status: settledPayable.row.status }))
    await rejected('应付已结清后重复下推付款被拒绝', 'POST', '/flow/orders/purchase/' + purchaseOrderId + '/push',
      { step: 'payment', date: DATE }, /应付单已全部付款/)
    expectLink('采购订单 → 采购入库登记单据链路', 'purchase_order', purchaseOrderId, 'purchase_inbound')
    expectLink('采购订单 → 采购发票登记单据链路', 'purchase_order', purchaseOrderId, 'purchase_invoice')
    expectLink('采购订单 → 付款登记单据链路', 'purchase_order', purchaseOrderId, 'payment')

    const purchaseFlowFinished = await mustCall('GET', '/flow/orders/purchase/' + purchaseOrderId)
    expect('采购全链步骤全部完成', purchaseFlowFinished.row.complete === true &&
      Number(purchaseFlowFinished.row.progress) === 100 &&
      (purchaseFlowFinished.row.steps || []).every((step) => step.state === 'done' || step.state === 'skipped'),
    JSON.stringify((purchaseFlowFinished.row.steps || []).map((step) => [step.key, step.state])))
    expect('采购全链完成后无待下推动作', (purchaseFlowFinished.available_pushes || [])
      .filter((item) => item.step !== 'confirm').every((item) => item.enabled === false),
    JSON.stringify((purchaseFlowFinished.available_pushes || []).map((item) => [item.step, item.status])))

    // ---------- 9. 计划：MRP 生成 → 计划订单下达 → 采购申请 / 生产工单 ----------
    console.log('\n[9] 计划：MRP 生成 → 计划订单下达 → 采购申请 / 生产工单')
    const newBom = await mustCall('POST', '/production/boms', {
      material_id: Number(fgCab.id),
      code: 'BOM-E2E-CAB',
      name: 'E2E 机柜组件 BOM',
      version: 'A',
      qty: 1,
      status: 'active',
      remark: 'E2E 验收 BOM',
      lines: [
        { material_id: Number(fgHarness.id), qty: 10, scrap_rate: 0, unit_cost: 496 },
        { material_id: Number(rmCable.id), qty: 5, scrap_rate: 0.01, unit_cost: 16 },
      ],
    })
    expect('为计划链路新建多级 BOM', Boolean(newBom.row && newBom.row.id) && Number(newBom.row.cost) > 0,
      JSON.stringify({ code: newBom.row && newBom.row.code, cost: newBom.row && newBom.row.cost }))
    const bigWorkOrder = await mustCall('POST', '/production/work-orders', {
      date: DATE,
      material_id: Number(fgCab.id),
      bom_id: Number(newBom.row.id),
      qty: 200,
      plan_start: DATE,
      plan_end: '2026-12-25',
      workshop: '二号厂房线束线',
      remark: 'E2E 验收缺料工单',
    })
    expect('创建触发缺料的生产工单', bigWorkOrder.row.status === 'planned' && near(bigWorkOrder.row.qty, 200),
      JSON.stringify({ number: bigWorkOrder.row.number, qty: bigWorkOrder.row.qty }))

    const mrpRun = await mustCall('POST', '/production/mrp-runs', {
      sourceType: 'work_order', sourceId: Number(bigWorkOrder.row.id),
    })
    expect('MRP 按生产工单生成计划运行', mrpRun.run.status === 'planned' &&
      mrpRun.run.source_type === 'work_order' && Number(mrpRun.run.source_id) === Number(bigWorkOrder.row.id),
    JSON.stringify({ number: mrpRun.run.number, source: mrpRun.run.source_type, orders: (mrpRun.orders || []).length }))
    const planOrders = Array.isArray(mrpRun.orders) ? mrpRun.orders : []
    const makePlan = planOrders.find((row) => row.type === 'make')
    const buyPlan = planOrders.find((row) => row.type === 'buy')
    expect('MRP 计划订单同时包含自制与采购并只保存缺口行', planOrders.length >= 2 &&
      Boolean(makePlan) && Boolean(buyPlan) &&
      planOrders.every((row) => Number(row.net_qty) > 0 && Number(row.planned_qty) === Number(row.net_qty) &&
        Number(row.required_qty) > Number(row.stock_qty)),
    JSON.stringify(planOrders.map((row) => [row.type, row.material_code, row.required_qty, row.stock_qty, row.net_qty])))
    expect('MRP 对半成品识别为自制计划', Boolean(makePlan) && makePlan.material_code === fgHarness.code,
      makePlan && makePlan.material_code)
    expect('MRP 对原材料识别为采购计划', Boolean(buyPlan) && buyPlan.material_code === rmCable.code,
      buyPlan && buyPlan.material_code)
    const reusedRun = await mustCall('POST', '/production/mrp-runs', {
      sourceType: 'work_order', sourceId: Number(bigWorkOrder.row.id),
    })
    expect('同来源同日重复跑 MRP 幂等复用既有运行', reusedRun.reused === true &&
      Number(reusedRun.run.id) === Number(mrpRun.run.id), 'reused=' + reusedRun.reused)

    const releasedMake = await mustCall('POST', '/production/mrp-orders/' + makePlan.id + '/release', { date: DATE })
    expect('自制计划订单下达生成生产工单', releasedMake.doc && releasedMake.doc.type === 'work_order' &&
      releasedMake.order.status === 'converted' && Number(releasedMake.order.work_order_id) === Number(releasedMake.doc.id),
    JSON.stringify({ doc: releasedMake.doc, status: releasedMake.order.status }))
    const generatedWorkOrder = await mustCall('GET', '/production/work-orders/' + releasedMake.doc.id)
    expect('MRP 生成的生产工单数量与计划一致', generatedWorkOrder.row.status === 'planned' &&
      near(generatedWorkOrder.row.qty, makePlan.planned_qty), JSON.stringify({ qty: generatedWorkOrder.row.qty, plan: makePlan.planned_qty }))

    const releasedBuy = await mustCall('POST', '/production/mrp-orders/' + buyPlan.id + '/release', { date: DATE })
    expect('采购计划订单下达生成采购申请', releasedBuy.doc && releasedBuy.doc.type === 'purchase_requisition' &&
      releasedBuy.order.status === 'converted' && Number(releasedBuy.order.requisition_id) === Number(releasedBuy.doc.id),
    JSON.stringify({ doc: releasedBuy.doc, status: releasedBuy.order.status }))
    const generatedRequisition = await mustCall('GET', '/purchase/requisitions/' + releasedBuy.doc.id)
    expect('MRP 生成的采购申请带计划订单来源与数量',
      near(generatedRequisition.lines[0].qty, buyPlan.planned_qty) &&
      String(generatedRequisition.row.remark).includes('MRP 计划订单 ' + releasedBuy.order.number || ''),
    JSON.stringify({ qty: generatedRequisition.lines[0].qty, remark: generatedRequisition.row.remark }))
    const runAfterRelease = all('SELECT * FROM mrp_orders WHERE run_id = ?', [Number(mrpRun.run.id)])
    expect('计划运行下全部计划订单已转单', runAfterRelease.length === planOrders.length &&
      runAfterRelease.every((row) => row.status === 'converted'),
    JSON.stringify(runAfterRelease.map((row) => [row.number, row.status])))
    await mustCall('POST', '/purchase/requisitions/' + releasedBuy.doc.id + '/submit')
    const mrpRequisitionApproved = await mustCall('POST', '/purchase/requisitions/' + releasedBuy.doc.id + '/approve',
      { approver: '张慧' })
    expect('MRP 生成的采购申请按流程提交并审批通过', mrpRequisitionApproved.row.status === 'approved',
      mrpRequisitionApproved.row.status)
    const mrpRequisitionConverted = await mustCall('POST', '/purchase/requisitions/' + releasedBuy.doc.id + '/convert', {
      supplier_id: Number(supplier.id), date: DATE, warehouse_id: Number(warehouseA.id),
    })
    const mrpPurchaseOrder = await mustCall('GET', '/purchase/orders/' + mrpRequisitionConverted.order_id)
    expect('MRP 来源链补齐到采购订单（工单 → MRP → 计划订单 → 申请 → 订单）',
      mrpPurchaseOrder.row.requisition_id !== null &&
      Number(mrpPurchaseOrder.row.requisition_id) === Number(releasedBuy.doc.id) &&
      near(mrpPurchaseOrder.row.total, Number(buyPlan.planned_qty) * 16 * 1.13),
    JSON.stringify({ order: mrpPurchaseOrder.row.number, requisition: mrpPurchaseOrder.row.requisition_id, total: mrpPurchaseOrder.row.total }))
    expectLink('MRP 生成的采购申请 → 采购订单登记单据链路', 'purchase_requisition', releasedBuy.doc.id, 'purchase_order')
    const noShortageWorkOrder = await mustCall('POST', '/production/work-orders', {
      date: DATE, material_id: Number(fgCab.id), bom_id: Number(newBom.row.id), qty: 1,
      plan_start: DATE, plan_end: '2026-12-25', remark: 'E2E 无缺口工单',
    })
    await rejected('无缺料时拒绝生成 MRP 运行', 'POST', '/production/mrp-runs', {
      sourceType: 'work_order', sourceId: Number(noShortageWorkOrder.row.id),
    }, /没有缺料/)
    await rejected('MRP 来源类型只接受销售订单与生产工单', 'POST', '/production/mrp-runs', {
      sourceType: 'purchase_order', sourceId: 1,
    }, /来源类型只能/)

    // 销售订单来源的 MRP：订单标的需求展开后同样能生成计划订单并下达采购申请
    const mrpSalesOrder = await mustCall('POST', '/sales/orders', {
      date: DATE,
      customer_id: Number(customer.id),
      warehouse_id: Number(warehouseB.id),
      remark: 'E2E 验收 MRP 销售订单',
      lines: [{ material_id: Number(fgCab.id), qty: 200, price: 2200, tax_rate: 13 }],
    })
    await submitAndApprove('sales_order', mrpSalesOrder.row)
    const mrpSalesOrderConfirmed = await mustCall('POST', '/sales/orders/' + mrpSalesOrder.row.id + '/confirm')
    expect('MRP 销售订单来源夹具确认成功', mrpSalesOrderConfirmed.row.status === 'confirmed',
      mrpSalesOrderConfirmed.row.status)
    const salesMrpRun = await mustCall('POST', '/production/mrp-runs', {
      sourceType: 'sales_order', sourceId: Number(mrpSalesOrder.row.id),
    })
    expect('MRP 按销售订单生成计划运行', salesMrpRun.run.source_type === 'sales_order' &&
      Number(salesMrpRun.run.source_id) === Number(mrpSalesOrder.row.id) &&
      (salesMrpRun.orders || []).length >= 1,
    JSON.stringify({ number: salesMrpRun.run.number, source: salesMrpRun.run.source_type, orders: (salesMrpRun.orders || []).length }))
    const salesMrpBuyPlan = (salesMrpRun.orders || []).find((row) => row.type === 'buy')
    const releasedSalesBuy = await mustCall('POST', '/production/mrp-orders/' + salesMrpBuyPlan.id + '/release', { date: DATE })
    expect('销售订单来源计划订单下达生成采购申请', releasedSalesBuy.doc &&
      releasedSalesBuy.doc.type === 'purchase_requisition' && releasedSalesBuy.order.status === 'converted',
    JSON.stringify({ doc: releasedSalesBuy.doc, status: releasedSalesBuy.order.status }))
    expect('销售订单 → MRP 计划订单 → 采购申请来源链完整',
      Number(salesMrpRun.run.source_id) === Number(mrpSalesOrder.row.id) &&
      Number(releasedSalesBuy.order.requisition_id) === Number(releasedSalesBuy.doc.id))

    // ---------- 10. 财务：凭证 / 三表 / 库存与往来勾稽 ----------
    console.log('\n[10] 财务：凭证平衡 → 三表 → 库存 / 应收应付勾稽')
    const unbalanced = count(`SELECT COUNT(*) AS n FROM (
      SELECT v.id, ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c
      FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id
      WHERE v.status = 'posted' GROUP BY v.id HAVING ABS(d - c) > 0.01)`)
    expect('期间内已过账凭证全部借贷平衡', unbalanced === 0, '不平衡 ' + unbalanced + ' 张')
    const accounts = await accountRows()
    const trial = await mustCall('GET', '/accounting/trial-balance?period=' + PERIOD)
    expect('试算平衡', trial.balanced === true && near(trial.totals.debit, trial.totals.credit),
      money(trial.totals.debit) + ' / ' + money(trial.totals.credit))
    const balanceSheet = await mustCall('GET', '/accounting/balance-sheet?period=' + PERIOD)
    expect('资产负债表可读取且平衡', balanceSheet.balanced === true && near(balanceSheet.totals.difference, 0) &&
      Array.isArray(balanceSheet.rows) && balanceSheet.rows.length > 0,
    JSON.stringify(balanceSheet.totals))
    const income = await mustCall('GET', '/accounting/income-statement?period=' + PERIOD)
    expect('利润表可读取且收入 / 利润有发生额', Array.isArray(income.rows) && income.rows.length > 0 &&
      Number(income.totals.revenue) > 0 && Number(income.totals.netProfit) !== 0,
    JSON.stringify({ revenue: income.totals.revenue, netProfit: income.totals.netProfit }))
    const cashFlow = await mustCall('GET', '/accounting/cash-flow?period=' + PERIOD)
    expect('现金流量表可读取且与现金增减一致', cashFlow.consistent === true && Array.isArray(cashFlow.rows) &&
      cashFlow.rows.length > 0, JSON.stringify(cashFlow.totals))

    const stockRowsNow = await stockRows()
    const stockAmountNow = stockCostRows(stockRowsNow)
    const inventoryGl = round(balanceOf(accounts, '1403') + balanceOf(accounts, '1405'))
    const inventoryDifference = round(stockAmountNow - inventoryGl)
    expect('库存金额与总账 1403+1405 一致', near(stockAmountNow, inventoryGl, 0.05),
      money(stockAmountNow) + ' / ' + money(inventoryGl) + '，差异 ' + money(inventoryDifference))
    expect('库存进销存有本期发生额', count('SELECT COUNT(*) AS n FROM inventory_movements WHERE period = ?', [PERIOD]) > 0)
    const receivableRows = await mustCall('GET', '/ar/receivables?page=1&pageSize=500')
    const receivableBalance = round((receivableRows.rows || []).reduce((sum, row) => round(sum + Number(row.balance || 0)), 0))
    expect('应收单余额与总账 1122 一致', near(receivableBalance, balanceOf(accounts, '1122'), 0.05),
      money(receivableBalance) + ' / ' + money(balanceOf(accounts, '1122')))
    const payableRows = await mustCall('GET', '/ap/payables?page=1&pageSize=500')
    const payableBalance = round((payableRows.rows || []).reduce((sum, row) => round(sum + Number(row.balance || 0)), 0))
    expect('应付单余额与总账 2202 一致', near(payableBalance, -balanceOf(accounts, '2202'), 0.05),
      money(payableBalance) + ' / ' + money(-balanceOf(accounts, '2202')))
    expect('销售 / 采购全链凭证覆盖库存、收入、应收、现金、应付',
      count("SELECT COUNT(DISTINCT source) AS n FROM vouchers WHERE source IN ('sales_outbound','sales_invoice','purchase_inbound','purchase_invoice','production_issue','production_complete','quality_scrap')") >= 7)

    // ---------- 11. 期末：结转损益 → 结账 → 结账后期间只读 ----------
    console.log('\n[11] 财务：结转损益 → 结账 → 结账后只读闸门')
    const previewBefore = await mustCall('GET', '/accounting/closing/preview?period=' + PERIOD)
    expect('结账检查返回四项检查与未结账状态', Array.isArray(previewBefore.checks) && previewBefore.checks.length === 4 &&
      previewBefore.canClose === false, JSON.stringify(previewBefore.checks.map((check) => [check.key, check.ok])))
    const draftVouchers = await mustCall('GET', '/accounting/vouchers?period=' + PERIOD + '&status=draft&pageSize=200')
    let postedDrafts = 0
    for (const voucher of draftVouchers.rows || []) {
      await mustCall('POST', '/accounting/vouchers/' + voucher.id + '/audit', { auditor: '张慧' })
      await mustCall('POST', '/accounting/vouchers/' + voucher.id + '/post')
      postedDrafts += 1
    }
    expect('期间内草稿凭证全部审核过账', draftVouchers.total === postedDrafts &&
      count("SELECT COUNT(*) AS n FROM vouchers WHERE period = ? AND status <> 'posted'", [PERIOD]) === 0,
    '处理草稿 ' + postedDrafts + ' 张')
    const previewReady = await mustCall('GET', '/accounting/closing/preview?period=' + PERIOD)
    expect('结转前凭证 / 试算检查通过，等待结转损益', previewReady.checks.filter((check) => check.key !== 'closing').every((check) => check.ok) &&
      previewReady.canClose === false, JSON.stringify(previewReady.checks.map((check) => [check.key, check.ok])))
    // 补记草稿凭证会改变本期损益，结转前重新取利润表口径再核对结转利润
    const incomeBeforeClosing = await mustCall('GET', '/accounting/income-statement?period=' + PERIOD)
    const closingExecute = await mustCall('POST', '/accounting/closing/execute', { period: PERIOD })
    expect('结转损益生成已过账结转凭证', Boolean(closingExecute.voucher && closingExecute.voucher.id) &&
      Boolean(closingExecute.voucher.number), JSON.stringify({ number: closingExecute.voucher && closingExecute.voucher.number, profit: closingExecute.profit }))
    expectVoucher('结转损益凭证借贷平衡', closingExecute.voucher)
    expect('结转利润与利润表净利润一致', near(closingExecute.profit, incomeBeforeClosing.totals.netProfit, 0.05),
      money(closingExecute.profit) + ' / ' + money(incomeBeforeClosing.totals.netProfit))
    const previewCanClose = await mustCall('GET', '/accounting/closing/preview?period=' + PERIOD)
    expect('结转后结账检查全部通过', previewCanClose.canClose === true,
      JSON.stringify(previewCanClose.checks.map((check) => [check.key, check.ok])))
    const closedPeriod = await mustCall('POST', '/accounting/periods/2026/12/close', { closed_by: '张慧' })
    expect('2026-12 结账成功并推进到下一期间', closedPeriod.period && closedPeriod.period.status === 'closed' &&
      closedPeriod.nextPeriod && closedPeriod.nextPeriod.period === '2027-01',
    JSON.stringify({ status: closedPeriod.period && closedPeriod.period.status, next: closedPeriod.nextPeriod && closedPeriod.nextPeriod.period }))
    await rejected('已结账期间不能重复结账', 'POST', '/accounting/periods/2026/12/close', { closed_by: '张慧' }, /已结账/)
    await rejected('已结账期间拒绝新增业务单据', 'POST', '/sales/orders', {
      date: '2026-12-20',
      customer_id: Number(customer.id),
      warehouse_id: Number(warehouseB.id),
      lines: [{ material_id: Number(fgCtrl.id), qty: 1, price: 46000, tax_rate: 13 }],
    }, /已结账/)
    const trialAfterClose = await mustCall('GET', '/accounting/trial-balance?period=' + PERIOD)
    expect('结账后试算仍平衡', trialAfterClose.balanced === true)
    const balanceSheetAfterClose = await mustCall('GET', '/accounting/balance-sheet?period=' + PERIOD)
    expect('结账后资产负债表仍可读取且平衡', balanceSheetAfterClose.balanced === true &&
      near(balanceSheetAfterClose.totals.difference, 0))
    const cashFlowAfterClose = await mustCall('GET', '/accounting/cash-flow?period=' + PERIOD)
    expect('结账后现金流量表仍可读取', cashFlowAfterClose.consistent === true && Array.isArray(cashFlowAfterClose.rows))

    // 收尾再核对一次结账后的链路完整性：业务单据凭证唯一，避免结账后被重复生成
    expect('结账后业务单据凭证未重复生成',
      count("SELECT COUNT(*) AS n FROM (SELECT source, source_id, COUNT(*) AS n FROM vouchers "
        + "WHERE period = ? AND source IN ('sales_outbound','sales_invoice','purchase_inbound','purchase_invoice',"
        + "'production_issue','production_complete','quality_scrap') GROUP BY source, source_id HAVING n > 1)", [PERIOD]) === 0)
    expectSingleVoucher('收款单', 'cash', 'receipt:' + receiptId)
    expectSingleVoucher('付款单', 'cash', 'payment:' + paymentCreated.id)

    // ---------- 11. 智能仓储：库区 / 库位规划、物料归位与容量监控 ----------
    console.log('\n[11] 智能仓储：库区规划 → 库位生成 → 物料归位 → 智能推荐')
    const zone = await mustCall('POST', '/inventory/zones', {
      warehouse_id: Number(warehouseA.id), code: 'E2E-A', name: 'E2E 原料区', zone_type: 'raw', color: '#2f6fed',
    })
    expect('创建自定义库区', Boolean(zone.zone) && zone.zone.code === 'E2E-A', zone.zone && zone.zone.name)
    const generated = await mustCall('POST', '/inventory/zones/' + zone.zone.id + '/locations/generate', {
      rows: 1, cols: 2, capacity_qty: 1000, prefix: 'E2E-A',
    })
    expect('按行列批量生成库位', generated.created === 2 && generated.codes[0] === 'E2E-A-01-01', JSON.stringify(generated.codes))
    const planEmpty = await mustCall('GET', '/inventory/planning?warehouseId=' + Number(warehouseA.id))
    expect('规划页返回库区、库位与容量汇总', planEmpty.zones.some((row) => Number(row.id) === Number(zone.zone.id) && row.locations.length === 2) &&
      planEmpty.summary.location_count >= 2 && planEmpty.summary.capacity_qty >= 2000,
    JSON.stringify({ zones: planEmpty.summary.zone_count, locations: planEmpty.summary.location_count, capacity: planEmpty.summary.capacity_qty }))
    const singleLocation = await mustCall('POST', '/inventory/zones/' + zone.zone.id + '/locations', {
      code: 'E2E-A-01-03', name: '补画库位', capacity_qty: 500, status: 'active', remark: '单个新增',
    })
    expect('单个新增库位并回写容量', Boolean(singleLocation.location) && singleLocation.location.code === 'E2E-A-01-03' &&
      Number(singleLocation.location.capacity_qty) === 500 && Number(singleLocation.location.zone_id) === Number(zone.zone.id),
    JSON.stringify({ code: singleLocation.location && singleLocation.location.code, capacity: singleLocation.location && singleLocation.location.capacity_qty }))
    const zoneB = await mustCall('POST', '/inventory/zones', {
      warehouse_id: Number(warehouseA.id), code: 'E2E-B', name: 'E2E 成品区', zone_type: 'finished', color: '#1f7a55',
    })
    await mustCall('PUT', '/inventory/zones/' + zone.zone.id, { sort_order: 9 })
    const planOrdered = await mustCall('GET', '/inventory/planning?warehouseId=' + Number(warehouseA.id))
    const e2eZones = planOrdered.zones.filter((row) => ['E2E-A', 'E2E-B'].includes(row.code))
    expect('库区前后排序写入并影响 3D 排布顺序', e2eZones.length === 2 && e2eZones[0].code === 'E2E-B' &&
      Number(e2eZones[0].sort_order) < Number(e2eZones[1].sort_order),
    JSON.stringify(e2eZones.map((row) => ({ code: row.code, sort: row.sort_order }))))
    expect('单个新增库位计入规划汇总', planOrdered.zones.find((row) => Number(row.id) === Number(zone.zone.id)).locations.length === 3 &&
      planOrdered.summary.location_count >= 3)
    const unassignedMaterial = (planEmpty.unassigned || [])[0]
    expect('未规划物料带当前库存数量', Boolean(unassignedMaterial) && Number(unassignedMaterial.qty) > 0,
      unassignedMaterial ? unassignedMaterial.code + ' ' + unassignedMaterial.qty : '无库存物料')
    let assignedLocation = null
    if (unassignedMaterial) {
      const targetLocation = planEmpty.zones.find((row) => Number(row.id) === Number(zone.zone.id)).locations[0]
      const assigned = await mustCall('POST', '/inventory/locations/' + targetLocation.id + '/assign', {
        material_id: Number(unassignedMaterial.material_id), created_by: 'E2E',
      })
      expect('物料归位到库位', Boolean(assigned.assignment) && Number(assigned.assignment.location_id) === Number(targetLocation.id))
      const planAssigned = await mustCall('GET', '/inventory/planning?warehouseId=' + Number(warehouseA.id))
      assignedLocation = planAssigned.zones.find((row) => Number(row.id) === Number(zone.zone.id)).locations[0]
      expect('库位显示物料数量与容量利用率', assignedLocation.materials.length === 1 &&
        near(assignedLocation.used_qty, unassignedMaterial.qty) && assignedLocation.utilization > 0,
      JSON.stringify({ used: assignedLocation.used_qty, capacity: assignedLocation.capacity_qty, utilization: assignedLocation.utilization }))
    }
    const autoSlot = await mustCall('POST', '/inventory/planning/auto-slot', { warehouseId: Number(warehouseA.id), created_by: 'E2E' })
    expect('智能推荐上架返回分配与跳过统计', typeof autoSlot.assigned_count === 'number' && typeof autoSlot.skipped_count === 'number' &&
      autoSlot.assigned_count + autoSlot.skipped_count === autoSlot.total_candidates,
    JSON.stringify({ assigned: autoSlot.assigned_count, skipped: autoSlot.skipped_count }))
    const cleared = await mustCall('POST', '/inventory/planning/clear', { warehouseId: Number(warehouseA.id) })
    const planCleared = await mustCall('GET', '/inventory/planning?warehouseId=' + Number(warehouseA.id))
    expect('清空规划后归位清零且库区保留', cleared.removed >= 1 && planCleared.summary.assigned_material_count === 0 &&
      planCleared.zones.some((row) => Number(row.id) === Number(zone.zone.id)), 'removed=' + cleared.removed)
  } catch (error) {
    fail('验收执行异常', error && error.message ? error.message : String(error))
    console.error(error)
  } finally {
    try { if (probe) probe.close() } catch { /* 关闭失败不覆盖验收结果 */ }
    try { if (typeof cleanup === 'function') cleanup() } catch { /* 清理失败不覆盖验收结果 */ }
    if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
    server.close()
  }

  console.log('')
  if (failed) {
    console.log('E2E 验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  } else {
    console.log('E2E 验收通过：' + passed + ' 项全部通过')
  }
  fs.rmSync(HOME, { recursive: true, force: true })
}

main().catch((error) => {
  console.error('验收脚本异常：', error)
  process.exitCode = 1
})
