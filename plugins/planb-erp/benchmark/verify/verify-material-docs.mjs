#!/usr/bin/env node
/**
 * 生产材料单据验收：在临时账套内验证领料 / 补料 / 退料 / 倒冲四种动作都生成独立材料单据
 * 头与明细，单据金额、明细行、库存流水关联、补料无流水、凭证关联、失败回滚、
 * 列表/详情/工单下查询过滤、只读权限与页面服务端渲染。
 *
 * 只使用系统临时目录，不触碰本机账套；BOM 与工单全部通过接口新建，
 * 关键金额按库存加权均价在调用前独立推算，避免用实现结果验证实现。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
// 结构版本以 schema.js 为准，避免每次升级都要改验收脚本硬编码
const { SCHEMA_VERSION } = await import(path.join(PLUGIN, 'host', 'db', 'schema.js'))
const HOME = path.join(os.tmpdir(), 'planb-erp-verify-material-docs-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')

let passed = 0
let failed = 0
const failures = []
let activeServer = null
let activeStore = null
let activeDispose = null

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

function near(left, right, tolerance = 0.02) {
  return Math.abs(Number(left) - Number(right)) <= tolerance
}

function pad2(value) {
  return String(Number(value)).padStart(2, '0')
}

const DOC_TYPE_LABELS = { issue: '生产领料', supplement: '生产补料', return: '生产退料', backflush: '生产倒冲' }
const DOC_TYPE_PREFIXES = { issue: 'LL', supplement: 'BL', return: 'TL', backflush: 'DC' }

async function main() {
  console.log('planb-erp 生产材料单据验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  for (const file of [
    'host/services/production.js',
    'host/api/routes-production.js',
    'client/erp/pages/production/material-docs.jsx',
    'benchmark/verify/verify-material-docs.mjs',
  ]) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  activeStore = store
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  const seeded = one("SELECT value FROM app_meta WHERE key = 'seeded'")
  expect('临时账套已写入演示数据', Boolean(seeded) && String(seeded.value) === '1')

  // 结构：Lead 已在 schema v31 建好材料单据头/明细表，验收不改 schema，只校验可写
  const schemaVersion = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
  expect('账套结构版本为 ' + SCHEMA_VERSION, Boolean(schemaVersion) && String(schemaVersion.value) === String(SCHEMA_VERSION),
    schemaVersion ? String(schemaVersion.value) : '')
  const docColumns = all('SELECT name FROM pragma_table_info(?)', ['production_material_docs']).map((row) => row.name)
  const lineColumns = all('SELECT name FROM pragma_table_info(?)', ['production_material_doc_lines']).map((row) => row.name)
  expect('材料单据头表包含单号/类型/日期/工单/仓库/金额/凭证字段',
    ['number', 'doc_type', 'date', 'period', 'work_order_id', 'work_order_number', 'warehouse_id',
      'status', 'total_amount', 'voucher_id', 'voucher_number', 'operator', 'remark', 'created_at']
      .every((name) => docColumns.includes(name)), docColumns.join(','))
  expect('材料单据明细表包含物料/数量/单价/金额/工序/库存流水字段',
    ['doc_id', 'material_id', 'material_code', 'material_name', 'qty', 'unit_cost', 'amount',
      'operation_seq', 'stock_txn_id']
      .every((name) => lineColumns.includes(name)), lineColumns.join(','))

  const { apply } = await import(path.join(PLUGIN, 'host/index.js'))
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
  const dispose = apply(ctx, {})
  activeDispose = typeof dispose === 'function' ? dispose : null
  expect('宿主插件注册 ERP 回环路由', webRoutes.some((item) => item.kind === 'prefix' && item.path === '/erp/api'))
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0])
    const route = webRoutes.find((item) => (item.kind === 'prefix'
      ? pathname === item.path || pathname.startsWith(item.path + '/')
      : pathname === item.path))
    if (!route) { res.statusCode = 404; res.end('not found'); return }
    void route.handler(req, res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  activeServer = server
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

  const company = one('SELECT current_period FROM company WHERE id = 1')
  const OPEN_PERIOD = String(company && company.current_period ? company.current_period : '2026-12')
  const openPeriod = one('SELECT * FROM periods WHERE year = ? AND month = ?',
    [Number(OPEN_PERIOD.slice(0, 4)), Number(OPEN_PERIOD.slice(5, 7))])
  expect('当前会计期间存在且未结账', Boolean(openPeriod) && openPeriod.status === 'open', OPEN_PERIOD)
  const OPEN_DATE = OPEN_PERIOD + '-09'
  const PERIOD_KEY = OPEN_PERIOD.replace('-', '')
  const closedPeriod = one("SELECT year, month FROM periods WHERE status = 'closed' ORDER BY year DESC, month DESC LIMIT 1")
  const CLOSED_PERIOD = closedPeriod ? closedPeriod.year + '-' + pad2(closedPeriod.month) : '2026-11'
  const CLOSED_DATE = CLOSED_PERIOD + '-10'
  const firstWarehouse = one('SELECT id FROM warehouses ORDER BY id LIMIT 1')
  expect('演示账套存在仓库', Boolean(firstWarehouse))

  // 夹具：复用演示成品的启用 BOM 结构与 4 个非成品物料，BOM 与工单都通过接口新建
  const product = one("SELECT m.id, m.code, m.name FROM boms b JOIN materials m ON m.id = b.material_id" +
    " WHERE m.category = '成品' AND b.status = 'active' ORDER BY b.id LIMIT 1")
  const components = all("SELECT * FROM materials WHERE status = 'active' AND category <> '成品' ORDER BY id LIMIT 4")
  expect('夹具：找到演示成品与 4 个用料物料', Boolean(product) && components.length === 4,
    product ? product.code + ' ' + product.name : '')
  const productId = Number(product.id)
  const componentIds = components.map((row) => Number(row.id))

  const bomResult = await call('POST', '/erp/api/production/boms', {
    code: 'BOM-MD-' + process.pid,
    name: '材料单据验收 BOM',
    material_id: productId,
    version: 'T',
    qty: 10,
    lines: [
      { material_id: componentIds[0], qty: 2, unit_cost: 10, operation_seq: 0 },
      { material_id: componentIds[1], qty: 3, unit_cost: 20, operation_seq: 1 },
      { material_id: componentIds[2], qty: 1, unit_cost: 5, operation_seq: 2 },
    ],
  })
  expect('夹具：BOM 已创建', bomResult.status === 200 && bomResult.data.row && bomResult.data.row.id,
    bomResult.data && bomResult.data.error)
  const bomId = Number(bomResult.data.row.id)

  async function createWorkOrder(qty, workshop) {
    const created = await call('POST', '/erp/api/production/work-orders', {
      date: OPEN_DATE, material_id: productId, bom_id: bomId, qty, workshop: workshop || '材料单据验收车间',
    })
    if (!(created.status === 200 && created.data.row && created.data.row.id)) return null
    const released = await call('POST', '/erp/api/production/work-orders/' + created.data.row.id + '/release', {})
    if (released.status !== 200) return null
    return Number(created.data.row.id)
  }

  const workOrderId = await createWorkOrder(10)
  expect('夹具：生产工单已创建并下达', Boolean(workOrderId))
  const workOrder = one('SELECT * FROM work_orders WHERE id = ?', [workOrderId])

  /** 与领料服务同口径：按未领数量 × 仓库均价（无均价回退工单单价）推算本次出库。 */
  function pendingItemsOf(targetWorkOrderId) {
    const rows = all(`SELECT wm.*, m.code AS material_code, m.name AS material_name, m.default_warehouse_id
      FROM work_order_materials wm JOIN materials m ON m.id = wm.material_id
      WHERE wm.work_order_id = ? ORDER BY wm.id`, [Number(targetWorkOrderId)])
    const prepared = []
    for (const row of rows) {
      const remaining = round(Number(row.required_qty) - Number(row.issued_qty))
      if (remaining <= 0.004) continue
      const warehouseId = Number(row.default_warehouse_id) || Number(firstWarehouse.id)
      const stock = one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?',
        [Number(row.material_id), warehouseId])
      const unitCost = stock && Number(stock.avg_cost) > 0 ? round(stock.avg_cost) : round(row.unit_cost)
      prepared.push({
        row, materialId: Number(row.material_id), code: row.material_code, name: row.material_name,
        warehouseId, qty: remaining, unitCost, amount: round(remaining * unitCost),
        operationSeq: Number(row.operation_seq),
      })
    }
    return prepared
  }

  function stockOf(materialId, warehouseId) {
    return one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [materialId, warehouseId])
  }

  function movementCount() {
    return Number(one('SELECT COUNT(*) AS n FROM inventory_movements').n)
  }

  function voucherCount() {
    return Number(one('SELECT COUNT(*) AS n FROM vouchers').n)
  }

  function docCount() {
    return Number(one('SELECT COUNT(*) AS n FROM production_material_docs').n)
  }

  function docLineCount() {
    return Number(one('SELECT COUNT(*) AS n FROM production_material_doc_lines').n)
  }

  function auditCount(action) {
    return Number(one('SELECT COUNT(*) AS n FROM audit_logs WHERE action = ?', [action]).n)
  }

  const initialDocCount = docCount()
  const initialVouchers = voucherCount()
  expect('初始没有材料单据', initialDocCount === 0, String(initialDocCount))

  // 一、倒冲：全量倒冲生成 DC 单据，逐行关联生产出库流水与领料凭证
  const expectedBackflush = pendingItemsOf(workOrderId)
  expect('夹具：已下达工单存在待倒冲用料', expectedBackflush.length === 3, expectedBackflush.length + ' 行')
  const stockBeforeBackflush = new Map(expectedBackflush.map((item) => [item.materialId, stockOf(item.materialId, item.warehouseId)]))
  const movementsBeforeBackflush = movementCount()
  const vouchersBeforeBackflush = voucherCount()
  const backflushAuditBefore = auditCount('production.work_order.backflush')
  const backflush = await call('POST', '/erp/api/production/work-orders/' + workOrderId + '/backflush', { date: OPEN_DATE })
  const backflushData = backflush.data || {}
  expect('倒冲接口调用成功', backflush.status === 200 && backflushData.ok === true,
    backflushData.error || '')
  expect('倒冲返回材料单据号（DC-期间-流水）',
    /^DC-\d{6}-\d{4}$/.test(String(backflushData.material_doc_number || '')) &&
    String(backflushData.material_doc_number).includes(PERIOD_KEY),
    String(backflushData.material_doc_number))
  const backflushDocId = Number(backflushData.material_doc_id)
  expect('倒冲返回材料单据 id', backflushDocId > 0, String(backflushDocId))
  const backflushExpectedAmount = round(expectedBackflush.reduce((sum, item) => round(sum + item.amount), 0))
  expect('倒冲单据金额等于明细金额合计', near(backflushData.amount, backflushExpectedAmount),
    '预计 ' + backflushExpectedAmount + ' / 实际 ' + backflushData.amount)
  const dcDoc = one('SELECT * FROM production_material_docs WHERE id = ?', [backflushDocId])
  expect('倒冲单据头字段完整',
    Boolean(dcDoc) && dcDoc.doc_type === 'backflush' && dcDoc.date === OPEN_DATE &&
    dcDoc.period === OPEN_PERIOD && Number(dcDoc.work_order_id) === workOrderId &&
    dcDoc.work_order_number === workOrder.number && dcDoc.status === 'posted' &&
    near(dcDoc.total_amount, backflushExpectedAmount) && docColumns.includes('operator') &&
    Boolean(dcDoc.created_at) && Boolean(dcDoc.operator),
    dcDoc ? dcDoc.number + ' / ' + dcDoc.created_at + ' / ' + dcDoc.operator : '无单据')
  expect('倒冲单据头关联库存流水对应仓库',
    Number(dcDoc.warehouse_id) === expectedBackflush[0].warehouseId, String(dcDoc.warehouse_id))
  expect('倒冲单据凭证关联单据与凭证号',
    Number(dcDoc.voucher_id) === Number(backflushData.voucher_id) && dcDoc.voucher_number === backflushData.voucher_number &&
    /^转-\d{4}$/.test(String(dcDoc.voucher_number || '')),
    dcDoc.voucher_number)
  const dcLines = all('SELECT * FROM production_material_doc_lines WHERE doc_id = ? ORDER BY id', [backflushDocId])
  expect('倒冲单据明细行数等于倒冲行数', dcLines.length === expectedBackflush.length,
    dcLines.length + ' 行 / 预期 ' + expectedBackflush.length + ' 行')
  let dcLineBad = 0
  for (const item of expectedBackflush) {
    const line = dcLines.find((row) => Number(row.material_id) === item.materialId)
    if (!line) { dcLineBad += 1; continue }
    const material = components.find((row) => Number(row.id) === item.materialId)
    if (!material || line.material_code !== material.code || line.material_name !== material.name ||
      !near(line.qty, item.qty) || !near(line.unit_cost, item.unitCost) || !near(line.amount, item.amount) ||
      Number(line.operation_seq) !== item.operationSeq) dcLineBad += 1
  }
  expect('倒冲明细物料编码/名称/数量/单价/金额/工序号与预期一致', dcLineBad === 0, '异常 ' + dcLineBad + ' 行')
  let dcTxnBad = 0
  for (const line of dcLines) {
    const movement = line.stock_txn_id
      ? one('SELECT * FROM inventory_movements WHERE id = ?', [Number(line.stock_txn_id)]) : null
    if (!movement) { dcTxnBad += 1; continue }
    if (movement.type !== 'production_out' || movement.source_type !== 'work_order' ||
      Number(movement.source_id) !== workOrderId || movement.number !== workOrder.number ||
      !near(movement.qty, -Number(line.qty)) || !near(movement.amount, -Number(line.amount)) ||
      Number(movement.material_id) !== Number(line.material_id)) dcTxnBad += 1
  }
  expect('倒冲明细逐行关联生产出库库存流水（数量/金额反号一致）', dcTxnBad === 0,
    '异常 ' + dcTxnBad + ' 行，流水 ' + dcLines.map((row) => row.stock_txn_id).join(','))
  expect('倒冲同一单据内库存流水唯一', new Set(dcLines.map((row) => Number(row.stock_txn_id))).size === dcLines.length)
  let stockBad = 0
  for (const item of expectedBackflush) {
    const before = stockBeforeBackflush.get(item.materialId)
    const after = stockOf(item.materialId, item.warehouseId)
    if (!near(Number(after.qty), Number(before ? before.qty : 0) - item.qty) ||
      !near(Number(after.cost_amount), Number(before ? before.cost_amount : 0) - item.amount)) stockBad += 1
  }
  expect('倒冲出库后库存数量与金额同步扣减', stockBad === 0, '异常 ' + stockBad + ' 行')
  expect('倒冲生成一条库存流水与一张凭证',
    movementCount() === movementsBeforeBackflush + expectedBackflush.length &&
    voucherCount() === vouchersBeforeBackflush + 1)
  const dcVoucher = one('SELECT * FROM vouchers WHERE id = ?', [Number(dcDoc.voucher_id)])
  const dcVoucherSum = round(one('SELECT COALESCE(SUM(debit), 0) AS n FROM voucher_entries WHERE voucher_id = ?',
    [Number(dcDoc.voucher_id)]).n)
  expect('倒冲凭证已过账、来源正确且金额等于单据金额',
    Boolean(dcVoucher) && dcVoucher.status === 'posted' && dcVoucher.source === 'production_issue' &&
    String(dcVoucher.source_id) === String(workOrderId) && near(dcVoucherSum, dcDoc.total_amount),
    dcVoucher ? dcVoucher.number + ' ' + dcVoucherSum : '无凭证')
  expect('倒冲写入审计', auditCount('production.work_order.backflush') === backflushAuditBefore + 1)

  // 二、补料：BL 单据记录数量与金额，但不移动库存、没有库存流水与凭证
  const supplementBefore = {
    docs: docCount(), lines: docLineCount(), movements: movementCount(), vouchers: voucherCount(),
    stockA: stockOf(componentIds[0], Number(components[0].default_warehouse_id) || Number(firstWarehouse.id)),
    stockNew: one('SELECT * FROM inventory_movements WHERE material_id = ? ORDER BY id DESC LIMIT 1', [componentIds[3]]),
    issued0: round(one('SELECT issued_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
      [workOrderId, componentIds[0]]).issued_qty),
  }
  const required0Before = round(one('SELECT required_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
    [workOrderId, componentIds[0]]).required_qty)
  const movementsBeforeSupplement = movementCount()
  const supplementAuditBefore = auditCount('production.work_order.supplement')
  const supplement = await call('POST', '/erp/api/production/work-orders/' + workOrderId + '/supplement', {
    date: OPEN_DATE,
    remark: '验收补料',
    lines: [
      { material_id: componentIds[0], qty: 2, unit_cost: 5.5 },
      { material_id: componentIds[3], qty: 1, unit_cost: 3.2 },
    ],
  })
  const supplementData = supplement.data || {}
  expect('补料接口调用成功', supplement.status === 200 && supplementData.ok === true, supplementData.error || '')
  expect('补料返回材料单据号（BL-期间-流水）',
    /^BL-\d{6}-\d{4}$/.test(String(supplementData.material_doc_number || '')) &&
    String(supplementData.material_doc_number).includes(PERIOD_KEY),
    String(supplementData.material_doc_number))
  const supplementDocId = Number(supplementData.material_doc_id)
  const blDoc = one('SELECT * FROM production_material_docs WHERE id = ?', [supplementDocId])
  const blLines = all('SELECT * FROM production_material_doc_lines WHERE doc_id = ? ORDER BY id', [supplementDocId])
  expect('补料单据头记录金额、工单与备注',
    Boolean(blDoc) && blDoc.doc_type === 'supplement' && near(blDoc.total_amount, 14.2) &&
    Number(blDoc.work_order_id) === workOrderId && blDoc.remark === '验收补料' &&
    blDoc.voucher_id === null && blDoc.voucher_number === '', blDoc ? String(blDoc.total_amount) : '')
  expect('补料明细数量金额照记且没有库存流水',
    blLines.length === 2 && blLines.every((line) => line.stock_txn_id === null) &&
    near(blLines[0].qty, 2) && near(blLines[0].unit_cost, 5.5) && near(blLines[0].amount, 11) &&
    near(blLines[1].qty, 1) && near(blLines[1].unit_cost, 3.2) && near(blLines[1].amount, 3.2),
    blLines.map((line) => line.stock_txn_id).join(','))
  expect('补料不移动库存、不新增库存流水与凭证',
    movementCount() === movementsBeforeSupplement && voucherCount() === initialVouchers + 1 &&
    docCount() === supplementBefore.docs + 1 && docLineCount() === supplementBefore.lines + 2)
  const stockAAfterSupplement = stockOf(componentIds[0], Number(components[0].default_warehouse_id) || Number(firstWarehouse.id))
  expect('补料前后物料库存不变',
    near(stockAAfterSupplement.qty, supplementBefore.stockA.qty) &&
    near(stockAAfterSupplement.cost_amount, supplementBefore.stockA.cost_amount))
  const required0After = round(one('SELECT required_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
    [workOrderId, componentIds[0]]).required_qty)
  expect('补料追加工单已领数量口径的需求量',
    near(required0After, required0Before + 2) &&
    near(one('SELECT issued_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
      [workOrderId, componentIds[0]]).issued_qty, supplementBefore.issued0))
  expect('补料写入审计', auditCount('production.work_order.supplement') === supplementAuditBefore + 1)

  // 三、领料：LL 单据出库并关联生产出库流水与凭证
  const expectedIssue = pendingItemsOf(workOrderId)
  expect('夹具：补料后存在待领料数量', expectedIssue.length === 2,
    expectedIssue.map((item) => item.code + '×' + item.qty).join('，'))
  const stockBeforeIssue = new Map(expectedIssue.map((item) => [item.materialId, stockOf(item.materialId, item.warehouseId)]))
  const movementsBeforeIssue = movementCount()
  const vouchersBeforeIssue = voucherCount()
  const issueAuditBefore = auditCount('production.work_order.issue')
  const issue = await call('POST', '/erp/api/production/work-orders/' + workOrderId + '/issue', { date: OPEN_DATE })
  const issueData = issue.data || {}
  expect('领料接口调用成功', issue.status === 200 && issueData.ok === true, issueData.error || '')
  expect('领料返回材料单据号（LL-期间-流水）',
    /^LL-\d{6}-\d{4}$/.test(String(issueData.material_doc_number || '')) &&
    String(issueData.material_doc_number).includes(PERIOD_KEY),
    String(issueData.material_doc_number))
  const issueDocId = Number(issueData.material_doc_id)
  const llDoc = one('SELECT * FROM production_material_docs WHERE id = ?', [issueDocId])
  const llLines = all('SELECT * FROM production_material_doc_lines WHERE doc_id = ? ORDER BY id', [issueDocId])
  const issueExpectedAmount = round(expectedIssue.reduce((sum, item) => round(sum + item.amount), 0))
  expect('领料单据头金额等于出库金额且关联凭证',
    Boolean(llDoc) && llDoc.doc_type === 'issue' && near(llDoc.total_amount, issueExpectedAmount) &&
    Number(llDoc.voucher_id) === Number(issueData.voucher_id) && Boolean(llDoc.voucher_number),
    llDoc ? llDoc.number + ' ' + llDoc.total_amount : '')
  expect('领料明细行数等于出库行数', llLines.length === expectedIssue.length, llLines.length + ' 行')
  let llLineBad = 0
  for (const item of expectedIssue) {
    const line = llLines.find((row) => Number(row.material_id) === item.materialId)
    const movement = line && line.stock_txn_id
      ? one('SELECT * FROM inventory_movements WHERE id = ?', [Number(line.stock_txn_id)]) : null
    if (!line || !movement || !near(line.qty, item.qty) || !near(line.amount, item.amount) ||
      movement.type !== 'production_out' || !near(movement.qty, -item.qty) ||
      Number(movement.material_id) !== item.materialId) llLineBad += 1
  }
  expect('领料明细逐行匹配库存流水数量与金额', llLineBad === 0, '异常 ' + llLineBad + ' 行')
  let issueStockBad = 0
  for (const item of expectedIssue) {
    const before = stockBeforeIssue.get(item.materialId)
    const after = stockOf(item.materialId, item.warehouseId)
    if (!near(Number(after.qty), Number(before ? before.qty : 0) - item.qty)) issueStockBad += 1
  }
  expect('领料出库后库存同步扣减',
    issueStockBad === 0 && movementCount() === movementsBeforeIssue + expectedIssue.length &&
    voucherCount() === vouchersBeforeIssue + 1)
  expect('领料写入审计', auditCount('production.work_order.issue') === issueAuditBefore + 1)

  // 四、退料：TL 单据入库并关联生产入库流水与冲减凭证
  const returnMaterial = expectedIssue[0]
  const returnQty = 1
  const returnStockBefore = stockOf(returnMaterial.materialId, returnMaterial.warehouseId)
  const returnRow = one('SELECT * FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
    [workOrderId, returnMaterial.materialId])
  const returnUnitCost = returnStockBefore && Number(returnStockBefore.avg_cost) > 0
    ? round(returnStockBefore.avg_cost) : round(returnRow.unit_cost)
  const returnExpectedAmount = round(returnQty * returnUnitCost)
  const movementsBeforeReturn = movementCount()
  const vouchersBeforeReturn = voucherCount()
  const returnAuditBefore = auditCount('production.work_order.return')
  const returned = await call('POST', '/erp/api/production/work-orders/' + workOrderId + '/return', {
    date: OPEN_DATE,
    remark: '验收退料',
    lines: [{ material_id: returnMaterial.materialId, qty: returnQty }],
  })
  const returnData = returned.data || {}
  expect('退料接口调用成功', returned.status === 200 && returnData.ok === true, returnData.error || '')
  expect('退料返回材料单据号（TL-期间-流水）',
    /^TL-\d{6}-\d{4}$/.test(String(returnData.material_doc_number || '')) &&
    String(returnData.material_doc_number).includes(PERIOD_KEY),
    String(returnData.material_doc_number))
  const returnDocId = Number(returnData.material_doc_id)
  const tlDoc = one('SELECT * FROM production_material_docs WHERE id = ?', [returnDocId])
  const tlLines = all('SELECT * FROM production_material_doc_lines WHERE doc_id = ? ORDER BY id', [returnDocId])
  expect('退料单据头金额与凭证正确',
    Boolean(tlDoc) && tlDoc.doc_type === 'return' && near(tlDoc.total_amount, returnExpectedAmount) &&
    Number(tlDoc.voucher_id) === Number(returnData.voucher_id) && Boolean(tlDoc.voucher_number),
    tlDoc ? tlDoc.number + ' ' + tlDoc.total_amount : '')
  const tlLine = tlLines[0]
  const tlMovement = tlLine && tlLine.stock_txn_id
    ? one('SELECT * FROM inventory_movements WHERE id = ?', [Number(tlLine.stock_txn_id)]) : null
  expect('退料明细入库数量、金额与生产入库流水一致',
    tlLines.length === 1 && near(tlLine.qty, returnQty) && near(tlLine.amount, returnExpectedAmount) &&
    Boolean(tlMovement) && tlMovement.type === 'production_in' && near(tlMovement.qty, returnQty) &&
    near(tlMovement.amount, returnExpectedAmount) && Number(tlMovement.source_id) === workOrderId,
    tlMovement ? '流水 #' + tlMovement.id : '无流水')
  expect('退料入库后库存增加并生成冲减凭证',
    near(stockOf(returnMaterial.materialId, returnMaterial.warehouseId).qty,
      Number(returnStockBefore.qty) + returnQty) &&
    movementCount() === movementsBeforeReturn + 1 && voucherCount() === vouchersBeforeReturn + 1)
  expect('退料写入审计', auditCount('production.work_order.return') === returnAuditBefore + 1)

  // 五、列表 / 详情 / 工单下查询：只读接口与过滤条件
  const docsByWorkOrder = await call('GET', '/erp/api/production/work-orders/' + workOrderId + '/material-docs')
  expect('工单下材料单据接口可用',
    docsByWorkOrder.status === 200 && docsByWorkOrder.data.ok === true,
    docsByWorkOrder.data && docsByWorkOrder.data.error)
  const woDocs = docsByWorkOrder.data || {}
  const woDocRows = Array.isArray(woDocs.rows) ? woDocs.rows : []
  expect('工单下四种材料单据各一张',
    woDocs.total === 4 && woDocRows.length === 4 &&
    new Set(woDocRows.map((row) => row.doc_type)).size === 4 &&
    Object.keys(DOC_TYPE_LABELS).every((type) => Number(woDocs.by_type[type].count) === 1),
    woDocRows.map((row) => row.number).join('，'))
  expect('工单下单据按日期与 id 正序返回',
    woDocRows.map((row) => row.doc_type).join(',') === 'backflush,supplement,issue,return',
    woDocRows.map((row) => row.doc_type).join(','))
  const listAll = await call('GET', '/erp/api/production/material-docs')
  const listAllData = listAll.data || {}
  expect('材料单据列表返回四张单据与类型计数',
    listAll.status === 200 && listAllData.total === 4 &&
    Object.keys(DOC_TYPE_LABELS).every((type) => Number(listAllData.by_type[type].count) === 1) &&
    near(listAllData.summary.total_amount,
      round(dcDoc.total_amount + blDoc.total_amount + llDoc.total_amount + tlDoc.total_amount)),
    listAllData.total + ' 张 / 合计 ' + (listAllData.summary && listAllData.summary.total_amount))
  expect('列表行包含单号/日期/工单/仓库/金额/状态/凭证/明细行数',
    listAllData.rows.every((row) => row.number && row.date && row.work_order_number &&
      row.warehouse_name !== undefined && row.total_amount !== undefined && row.status === 'posted' &&
      row.voucher_number !== undefined && Number(row.line_count) > 0))
  const listByType = await call('GET', '/erp/api/production/material-docs?type=issue')
  expect('按类型过滤只返回领料单',
    listByType.status === 200 && listByType.data.total === 1 &&
    listByType.data.rows[0].doc_type === 'issue' && listByType.data.rows[0].number === llDoc.number)
  let typeFilterBad = 0
  for (const type of Object.keys(DOC_TYPE_LABELS)) {
    const filtered = await call('GET', '/erp/api/production/material-docs?type=' + type)
    if (filtered.status !== 200 || filtered.data.total !== 1 || filtered.data.rows[0].doc_type !== type) typeFilterBad += 1
  }
  expect('四种类型页签过滤各命中一张对应单据', typeFilterBad === 0, '异常 ' + typeFilterBad + ' 类')
  const listBadType = await call('GET', '/erp/api/production/material-docs?type=unknown')
  expect('未知类型被拒绝', listBadType.status === 400 && /未知的材料单据类型/.test(listBadType.data.error),
    listBadType.data && listBadType.data.error)
  const listByDate = await call('GET', '/erp/api/production/material-docs?from=' + OPEN_DATE + '&to=' + OPEN_DATE)
  expect('按单据日期区间过滤命中四张单据', listByDate.status === 200 && listByDate.data.total === 4)
  const listClosedDate = await call('GET', '/erp/api/production/material-docs?from=' + CLOSED_DATE + '&to=' + CLOSED_DATE)
  expect('日期区间无单据时返回空列表', listClosedDate.status === 200 && listClosedDate.data.total === 0)
  const listByWorkOrder = await call('GET', '/erp/api/production/material-docs?workOrderId=' + workOrderId)
  expect('按工单过滤命中四张单据', listByWorkOrder.status === 200 && listByWorkOrder.data.total === 4)
  const listByNumber = await call('GET', '/erp/api/production/material-docs?q=' + encodeURIComponent(workOrder.number))
  expect('关键字命中工单号时返回四张单据', listByNumber.status === 200 && listByNumber.data.total === 4)
  const listByDocNumber = await call('GET', '/erp/api/production/material-docs?q=' + encodeURIComponent(blDoc.number))
  expect('关键字命中补料单号时只返回一张', listByDocNumber.status === 200 && listByDocNumber.data.total === 1 &&
    listByDocNumber.data.rows[0].id === supplementDocId)
  const listByMaterial = await call('GET', '/erp/api/production/material-docs?q=' + encodeURIComponent(components[0].code))
  expect('关键字命中明细物料编码', listByMaterial.status === 200 && listByMaterial.data.total >= 1,
    String(listByMaterial.data && listByMaterial.data.total))
  const listByVoucher = await call('GET', '/erp/api/production/material-docs?q=' + encodeURIComponent(dcDoc.voucher_number))
  expect('关键字命中凭证号', listByVoucher.status === 200 && listByVoucher.data.total === 1 &&
    listByVoucher.data.rows[0].doc_type === 'backflush')
  const listPaged = await call('GET', '/erp/api/production/material-docs?page=2&pageSize=2')
  expect('分页返回第二页两行且总数不变',
    listPaged.status === 200 && listPaged.data.rows.length === 2 && listPaged.data.total === 4 &&
    listPaged.data.page === 2 && listPaged.data.pageSize === 2)
  const docsBeforeRead = docCount()

  async function detailOf(id) {
    const response = await call('GET', '/erp/api/production/material-docs/' + id)
    return response
  }
  const dcDetail = await detailOf(backflushDocId)
  expect('材料单据详情返回头/明细/库存流水/凭证',
    dcDetail.status === 200 && dcDetail.data.row && dcDetail.data.row.number === dcDoc.number &&
    Array.isArray(dcDetail.data.lines) && dcDetail.data.lines.length === 3 &&
    Array.isArray(dcDetail.data.movements) && dcDetail.data.movements.length === 3 &&
    Boolean(dcDetail.data.voucher) && Array.isArray(dcDetail.data.voucher.entries) &&
    dcDetail.data.voucher.entries.length === 2 &&
    dcDetail.data.links.work_order.id === workOrderId &&
    dcDetail.data.links.voucher.number === dcDoc.voucher_number,
    dcDetail.data && dcDetail.data.error)
  expect('详情逐行给出库存流水链接与物料规格单位',
    dcDetail.data.lines.every((line) => line.stock_txn_id && line.material_spec !== undefined &&
      line.material_unit !== undefined && line.material_code && line.material_name) &&
    dcDetail.data.movements.every((movement) => movement.line_id && movement.warehouse_name !== undefined))
  const blDetail = await detailOf(supplementDocId)
  expect('补料详情没有库存流水与凭证，数量金额照记',
    blDetail.status === 200 && blDetail.data.lines.length === 2 &&
    blDetail.data.lines.every((line) => line.stock_txn_id === null) &&
    blDetail.data.movements.length === 0 && blDetail.data.voucher === null &&
    near(blDetail.data.summary.total_amount, 14.2) && near(blDetail.data.summary.total_qty, 3))
  const llDetail = await detailOf(issueDocId)
  expect('领料详情流水与凭证链接正确',
    llDetail.status === 200 && llDetail.data.lines.length === 2 && llDetail.data.movements.length === 2 &&
    llDetail.data.voucher && llDetail.data.voucher.entries.length === 2)
  const tlDetail = await detailOf(returnDocId)
  expect('退料详情流水为入库方向',
    tlDetail.status === 200 && tlDetail.data.movements.length === 1 &&
    tlDetail.data.movements[0].qty > 0 && tlDetail.data.voucher)
  const missingDetail = await detailOf(999999)
  expect('不存在的材料单据返回 400', missingDetail.status === 400 && /材料单据不存在/.test(missingDetail.data.error))
  const missingWorkOrderDocs = await call('GET', '/erp/api/production/work-orders/999999/material-docs')
  expect('不存在的工单查询材料单据返回 400',
    missingWorkOrderDocs.status === 400 && /工单不存在/.test(missingWorkOrderDocs.data.error))
  expect('只读查询不产生新单据', docCount() === docsBeforeRead)

  // 六、失败回滚：先成功领料一次制造历史单据/凭证，再在事务内注入故障，
  // 验证本次动作整体回滚，且不会误删同一工单的历史凭证与历史单据
  const rollbackWorkOrderId = await createWorkOrder(5, '回滚验收车间')
  expect('夹具：回滚验收工单已下达', Boolean(rollbackWorkOrderId))
  const firstRollbackIssue = await call('POST', '/erp/api/production/work-orders/' + rollbackWorkOrderId + '/issue', { date: OPEN_DATE })
  const firstRollbackData = firstRollbackIssue.data || {}
  expect('夹具：回滚工单先成功领料一次',
    firstRollbackIssue.status === 200 && /^LL-\d{6}-\d{4}$/.test(String(firstRollbackData.material_doc_number || '')),
    firstRollbackData.error || firstRollbackData.material_doc_number)
  const firstRollbackDoc = one('SELECT * FROM production_material_docs WHERE id = ?', [Number(firstRollbackData.material_doc_id)])
  const firstRollbackVoucherId = Number(firstRollbackData.voucher_id)
  expect('夹具：历史领料单与凭证存在', Boolean(firstRollbackDoc) && firstRollbackVoucherId > 0)
  const rollbackSupplement = await call('POST', '/erp/api/production/work-orders/' + rollbackWorkOrderId + '/supplement', {
    date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: 2, unit_cost: 1.5 }],
  })
  expect('夹具：回滚工单补料成功', rollbackSupplement.status === 200 && rollbackSupplement.data.ok === true)
  function realtimeSnapshot() {
    return {
      docs: docCount(), lines: docLineCount(), movements: movementCount(), vouchers: voucherCount(),
      issued: round(one('SELECT COALESCE(SUM(issued_qty), 0) AS n FROM work_order_materials WHERE work_order_id = ?',
        [rollbackWorkOrderId]).n),
      issueDocs: Number(one("SELECT COUNT(*) AS n FROM production_material_docs WHERE work_order_id = ? AND doc_type = 'issue'",
        [rollbackWorkOrderId]).n),
    }
  }
  const beforeFailure = realtimeSnapshot()
  db.exec("CREATE TRIGGER md_fault_injection BEFORE INSERT ON production_material_doc_lines BEGIN SELECT RAISE(ABORT, 'fault injection'); END")
  let faultMessage = ''
  let faultStatus = 0
  try {
    const fault = await call('POST', '/erp/api/production/work-orders/' + rollbackWorkOrderId + '/issue', { date: OPEN_DATE })
    faultStatus = fault.status
    faultMessage = fault.data && fault.data.error ? fault.data.error : ''
  } finally {
    db.exec('DROP TRIGGER md_fault_injection')
  }
  const afterFailure = realtimeSnapshot()
  expect('单据写入失败时接口返回 400 与中文原因',
    faultStatus === 400 && /生产领料失败/.test(faultMessage) && /fault injection/.test(faultMessage),
    String(faultStatus) + ' ' + faultMessage)
  expect('失败回滚：材料单据头与明细不落库',
    afterFailure.docs === beforeFailure.docs && afterFailure.lines === beforeFailure.lines,
    JSON.stringify(afterFailure))
  expect('失败回滚：库存流水与凭证不落库',
    afterFailure.movements === beforeFailure.movements && afterFailure.vouchers === beforeFailure.vouchers)
  expect('失败回滚：工单已领数量不变',
    near(afterFailure.issued, beforeFailure.issued), String(afterFailure.issued))
  expect('失败回滚：历史材料单据与凭证都保留',
    Boolean(one('SELECT * FROM production_material_docs WHERE id = ?', [Number(firstRollbackDoc.id)])) &&
    Boolean(one('SELECT * FROM vouchers WHERE id = ?', [firstRollbackVoucherId])) &&
    Number(one("SELECT COUNT(*) AS n FROM vouchers WHERE source = 'production_issue' AND source_id = ?",
      [String(rollbackWorkOrderId)]).n) === 1,
    '历史凭证数 ' + Number(one("SELECT COUNT(*) AS n FROM vouchers WHERE source = 'production_issue' AND source_id = ?",
      [String(rollbackWorkOrderId)]).n))
  expect('失败回滚：该工单没有失败动作残留的领料单',
    afterFailure.issueDocs === beforeFailure.issueDocs, '领料单 ' + afterFailure.issueDocs + ' 张')
  const retry = await call('POST', '/erp/api/production/work-orders/' + rollbackWorkOrderId + '/issue', { date: OPEN_DATE })
  const retryData = retry.data || {}
  expect('移除故障后重试领料成功并生成新单号',
    retry.status === 200 && /^LL-\d{6}-\d{4}$/.test(String(retryData.material_doc_number || '')) &&
    retryData.material_doc_number !== firstRollbackDoc.number,
    retryData.error || retryData.material_doc_number)
  const retryDoc = one('SELECT * FROM production_material_docs WHERE id = ?', [Number(retryData.material_doc_id)])
  const retryLines = all('SELECT * FROM production_material_doc_lines WHERE doc_id = ?', [Number(retryData.material_doc_id)])
  expect('重试生成的材料单据明细关联库存流水',
    Boolean(retryDoc) && retryLines.length === 1 && retryLines.every((line) => line.stock_txn_id) &&
    near(retryDoc.total_amount, retryData.amount) && retryDoc.number !== firstRollbackDoc.number,
    retryDoc ? retryDoc.number + ' ' + retryDoc.total_amount : '无单据')
  expect('历史领料单与凭证在重试后仍然存在',
    Boolean(one('SELECT * FROM production_material_docs WHERE id = ?', [Number(firstRollbackDoc.id)])) &&
    Boolean(one('SELECT * FROM vouchers WHERE id = ?', [firstRollbackVoucherId])) &&
    Number(one("SELECT COUNT(*) AS n FROM vouchers WHERE source = 'production_issue' AND source_id = ?",
      [String(rollbackWorkOrderId)]).n) === 2)
  const allNumbers = all('SELECT number FROM production_material_docs').map((row) => row.number)
  expect('材料单据号全局唯一', new Set(allNumbers).size === allNumbers.length,
    allNumbers.join('，'))

  // 七、状态 / 期间 / 权限：失败动作不生成单据，只读接口不受写权限限制
  const plannedWo = await createWorkOrder(3, '状态验收车间')
  expect('夹具：另一张已下达工单', Boolean(plannedWo))
  // 计划状态工单不能领料：先把该工单改回 planned 不现实，改用已关闭工单覆盖状态限制
  const closeResult = await call('POST', '/erp/api/production/work-orders/' + plannedWo + '/close', {})
  expect('夹具：工单关闭成功', closeResult.status === 200)
  const docsBeforeRejects = docCount()
  const closedWoIssue = await call('POST', '/erp/api/production/work-orders/' + plannedWo + '/issue', { date: OPEN_DATE })
  expect('已关闭工单不能领料',
    closedWoIssue.status === 400 && /只有已下达或生产中/.test(closedWoIssue.data.error),
    closedWoIssue.data && closedWoIssue.data.error)
  const closedPeriodIssue = await call('POST', '/erp/api/production/work-orders/' + rollbackWorkOrderId + '/issue', { date: CLOSED_DATE })
  expect('已结账期间不能领料', closedPeriodIssue.status === 400 && /已结账/.test(closedPeriodIssue.data.error))
  expect('状态与期间拒绝不产生材料单据', docCount() === docsBeforeRejects)

  const cashier = one("SELECT * FROM users WHERE role = 'cashier' AND status = 'active' ORDER BY id LIMIT 1")
  const admin = one("SELECT * FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
  if (cashier && admin) {
    store.setCurrentUser(Number(cashier.id))
    const denied = await call('POST', '/erp/api/production/work-orders/' + rollbackWorkOrderId + '/issue', { date: OPEN_DATE })
    expect('出纳无业务写权限：领料返回 403', denied.status === 403 && /权限/.test(denied.data.error), String(denied.status))
    expect('权限拒绝不产生材料单据', docCount() === docsBeforeRejects)
    const cashierList = await call('GET', '/erp/api/production/material-docs')
    expect('出纳可以只读查询材料单据列表', cashierList.status === 200 && cashierList.data.total >= 5)
    const cashierDetail = await call('GET', '/erp/api/production/material-docs/' + issueDocId)
    expect('出纳可以只读查询材料单据详情', cashierDetail.status === 200 && cashierDetail.data.row.number === llDoc.number)
    store.setCurrentUser(Number(admin.id))
    const adminReject = await call('POST', '/erp/api/production/work-orders/' + plannedWo + '/issue', { date: OPEN_DATE })
    expect('管理员领料按工单状态拒绝而非权限',
      adminReject.status === 400 && /只有已下达或生产中/.test(adminReject.data.error), String(adminReject.status))
  } else {
    fail('权限验收：缺少出纳或管理员账号')
  }

  const auditDocMissing = ['production.work_order.backflush', 'production.work_order.supplement',
    'production.work_order.issue', 'production.work_order.return'].filter((action) => {
    const row = all('SELECT detail FROM audit_logs WHERE action = ? ORDER BY id DESC LIMIT 1', [action])[0]
    return !row || !/(LL|BL|TL|DC)-\d{6}-\d{4}/.test(String(row.detail))
  })
  expect('四类动作审计记录材料单据号', auditDocMissing.length === 0, auditDocMissing.join(','))

  // 八、凭证整体平衡
  const unbalanced = Number(one(`SELECT COUNT(*) AS n FROM (
    SELECT v.id, ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c
    FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id
    WHERE v.status = 'posted' GROUP BY v.id HAVING ABS(d - c) > 0.004)`).n)
  expect('全部已过账凭证借贷平衡', unbalanced === 0, '不平衡 ' + unbalanced + ' 张')

  // 九、源码约束：路由注册、服务实现与页面接入
  const routesSource = fs.readFileSync(path.join(PLUGIN, 'host/api/routes-production.js'), 'utf8')
  expect('路由注册材料单据列表/详情/工单下查询',
    routesSource.includes("'/production/material-docs'") &&
    routesSource.includes("'/production/material-docs/:id'") &&
    routesSource.includes("'/production/work-orders/:id/material-docs'") &&
    routesSource.includes('listMaterialDocs(api.store') &&
    routesSource.includes('getMaterialDoc(api.store') &&
    routesSource.includes('listWorkOrderMaterialDocs(api.store'))
  const serviceSource = fs.readFileSync(path.join(PLUGIN, 'host/services/production.js'), 'utf8')
  expect('服务内四种动作都创建材料单据并关联库存流水',
    serviceSource.includes('function createMaterialDoc') &&
    serviceSource.includes("doc_type: docType") &&
    serviceSource.includes("doc_type: 'return'") &&
    serviceSource.includes("doc_type: 'supplement'") &&
    serviceSource.includes('stockTxnIdOf(db') &&
    serviceSource.includes("'backflush'"))
  const pagePath = path.join(PLUGIN, 'client/erp/pages/production/material-docs.jsx')
  const pageSource = fs.readFileSync(pagePath, 'utf8')
  expect('页面接入四类页签、列表、详情、CSV 与打印',
    pageSource.includes("label: '领料'") && pageSource.includes("label: '补料'") &&
    pageSource.includes("label: '退料'") && pageSource.includes("label: '倒冲'") &&
    pageSource.includes('downloadCsv') && pageSource.includes('PrintSheet') &&
    pageSource.includes('/production/material-docs') && pageSource.includes('库存流水') &&
    pageSource.includes('会计凭证') && pageSource.includes('<Drawer') &&
    !pageSource.includes('<iframe'))
  expect('页面覆盖空/载/错三态',
    pageSource.includes('emptyTitle') && pageSource.includes('emptyDescription') &&
    pageSource.includes('erp-spinner') && pageSource.includes('ErrorBlock'))

  // 十、页面服务端渲染冒烟：只打包页面，不写插件构建产物
  const { build } = await import('esbuild')
  const ssrDir = path.join(HOME, 'ssr')
  fs.mkdirSync(ssrDir, { recursive: true })
  const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
  fs.writeFileSync(path.join(ssrDir, 'entry.jsx'), `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import MaterialDocsPage from '${clientDir}/pages/production/material-docs.jsx'
const context = {
  bootstrap: { company: { short_name: '启明精密' }, periods: [{ period: '${OPEN_PERIOD}', status: 'open' }] },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'material-docs', pageInfo: {}, navigate: () => {},
  currentPeriod: '${OPEN_PERIOD}', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
export function renderPage() {
  return renderToStaticMarkup(<ErpContext.Provider value={context}><MaterialDocsPage /></ErpContext.Provider>)
}
`)
  await build({
    entryPoints: [path.join(ssrDir, 'entry.jsx')],
    bundle: true,
    outfile: path.join(ssrDir, 'bundle.cjs'),
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    nodePaths: [path.join(PLUGIN, '..', '..', '..', 'node_modules')],
    logLevel: 'silent',
  })
  global.window = {
    __ERP_CONTEXT__: { page: 'material-docs', user: '张慧', org: '默认组织' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
  }
  global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
  const { createRequire } = await import('node:module')
  const nodeRequire = createRequire(path.join(PLUGIN, '..', '..', '..', 'package.json'))
  const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))
  const rendered = ssr.renderPage()
  expect('生产材料单据页可服务端渲染', rendered.includes('生产材料单据') && rendered.length > 1000,
    String(rendered.length) + ' 字符')
  expect('渲染含类型页签、筛选与导出入口',
    rendered.includes('领料') && rendered.includes('补料') && rendered.includes('退料') && rendered.includes('倒冲') &&
    rendered.includes('导出 CSV') && rendered.includes('搜索单据号、工单号、物料或凭证号'))
  expect('空数据态渲染骨架而不是假数据', rendered.includes('erp-skeleton') || rendered.includes('正在'))
  delete global.window
  delete global.document

  server.closeAllConnections()
  server.close()
  try { if (typeof dispose === 'function') dispose() } catch (error) { logger.warn('宿主插件清理失败：' + error) }
  store.close()
  console.log('')
  if (failed) {
    console.log('验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  } else {
    console.log('验收通过：' + passed + ' 项全部通过')
  }
  fs.rmSync(HOME, { recursive: true, force: true })
}

main().catch((error) => {
  console.error('验收脚本异常：', error)
  try { if (activeServer) { activeServer.closeAllConnections(); activeServer.close() } } catch (cleanupError) { /* 清理失败不覆盖原始错误 */ }
  try { if (activeDispose) activeDispose() } catch (cleanupError) { /* 清理失败不覆盖原始错误 */ }
  try { if (activeStore) activeStore.close() } catch (cleanupError) { /* 清理失败不覆盖原始错误 */ }
  try { fs.rmSync(HOME, { recursive: true, force: true }) } catch (cleanupError) { /* 临时目录清理失败可忽略 */ }
  process.exit(1)
})