#!/usr/bin/env node
/**
 * 部分 / 按工序倒冲领料验收：在临时账套内验证 BOM 工序号保存与工单继承、
 * 全量倒冲兼容、按物料数量部分倒冲、按工序倒冲、超量与非法参数拒绝、
 * 状态与结账限制、库存 / 凭证平衡、审计留痕与旧账套补列。
 *
 * 只使用系统临时目录，不触碰本机账套；演示数据只用于取成品与当前期间，
 * 验收用 BOM 与工单全部通过接口新建。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
// 结构版本以 schema.js 为准，避免每次升级都要改验收脚本硬编码
const { SCHEMA_VERSION } = await import(path.join(PLUGIN, 'host', 'db', 'schema.js'))
const HOME = path.join(os.tmpdir(), 'planb-erp-verify-backflush-partial-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')

let passed = 0
let failed = 0
const failures = []
let activeServer = null
let activeStore = null
let activeDispose = null

function ok(label, detail) {
  passed += 1
  console.log('  \u2713 ' + label + (detail ? '  ' + detail : ''))
}

function fail(label, detail) {
  failed += 1
  failures.push(label + (detail ? '\uff1a' + detail : ''))
  console.log('  \u2717 ' + label + (detail ? '  ' + detail : ''))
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

async function main() {
  console.log('planb-erp 部分 / 按工序倒冲领料验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  for (const file of [
    'host/db/schema.js',
    'host/db/store.js',
    'host/services/production.js',
    'client/erp/pages/production/boms.jsx',
    'client/erp/pages/production/work-orders.jsx',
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

  // 结构与迁移：新表定义、旧账套补列与结构版本
  const schemaVersion = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
  expect('账套结构版本为 ' + SCHEMA_VERSION, Boolean(schemaVersion) && String(schemaVersion.value) === String(SCHEMA_VERSION),
    schemaVersion ? String(schemaVersion.value) : '')
  const bomLineColumns = all('SELECT name FROM pragma_table_info(?)', ['bom_lines']).map((row) => row.name)
  const workOrderMaterialColumns = all('SELECT name FROM pragma_table_info(?)', ['work_order_materials']).map((row) => row.name)
  expect('bom_lines 含 operation_seq 列', bomLineColumns.includes('operation_seq'), bomLineColumns.join(','))
  expect('work_order_materials 含 operation_seq 列', workOrderMaterialColumns.includes('operation_seq'), workOrderMaterialColumns.join(','))
  const seededBomLine = one('SELECT operation_seq FROM bom_lines ORDER BY id LIMIT 1')
  const seededWorkOrderMaterial = one('SELECT operation_seq FROM work_order_materials ORDER BY id LIMIT 1')
  expect('演示数据旧行上 operation_seq 默认为 0',
    Boolean(seededBomLine) && Number(seededBomLine.operation_seq) === 0 &&
    Boolean(seededWorkOrderMaterial) && Number(seededWorkOrderMaterial.operation_seq) === 0)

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
  const closedPeriod = one("SELECT year, month FROM periods WHERE status = 'closed' ORDER BY year DESC, month DESC LIMIT 1")
  const CLOSED_PERIOD = closedPeriod ? closedPeriod.year + '-' + pad2(closedPeriod.month) : '2026-11'
  const CLOSED_DATE = CLOSED_PERIOD + '-10'

  // 夹具：成品取演示启用 BOM 的成品，用工单数量 10 让各工序用料需求便于核对
  const product = one("SELECT m.id, m.code, m.name FROM boms b JOIN materials m ON m.id = b.material_id" +
    " WHERE m.category = '成品' AND b.status = 'active' ORDER BY b.id LIMIT 1")
  expect('夹具：找到演示成品', Boolean(product), product ? product.code : '')
  const components = all("SELECT * FROM materials WHERE status = 'active' AND category <> '成品'" +
    " ORDER BY id LIMIT 4")
  expect('夹具：找到 4 个非成品用料物料', components.length === 4, components.map((row) => row.code).join(','))
  const operationSequence = [0, 1, 1, 2]
  const lineQuantities = [2, 3, 1, 5]
  const ORDER_QTY = 10
  const componentIds = components.map((row) => Number(row.id))
  const productId = Number(product.id)

  const bomBody = {
    code: 'BOM-PBF-' + process.pid,
    name: '部分倒冲验收 BOM',
    material_id: productId,
    version: 'T',
    qty: 1,
    status: 'active',
    effective_from: '2026-01-01',
    effective_to: '',
    remark: '临时验收 BOM',
    lines: components.map((material, index) => ({
      material_id: Number(material.id),
      qty: lineQuantities[index],
      scrap_rate: 0,
      unit_cost: round(material.purchase_price) || 10,
      operation_seq: operationSequence[index],
    })),
  }
  const bomSave = await call('POST', '/erp/api/production/boms', bomBody)
  const bomRow = bomSave.data && bomSave.data.row ? bomSave.data.row : null
  expect('BOM 保存成功并返回工序号明细', bomSave.status === 200 && Boolean(bomRow) &&
    Array.isArray(bomSave.data.lines) && bomSave.data.lines.length === 4 &&
    bomSave.data.lines.map((line) => Number(line.operation_seq)).join(',') === operationSequence.join(','),
    bomSave.data && bomSave.data.error ? bomSave.data.error : JSON.stringify(bomSave.data && bomSave.data.lines ? bomSave.data.lines.map((line) => line.operation_seq) : null))
  const bomId = bomRow ? Number(bomRow.id) : 0

  const badSeqNegative = await call('POST', '/erp/api/production/boms', {
    ...bomBody, code: bomBody.code + '-BAD1',
    lines: [{ material_id: componentIds[0], qty: 1, scrap_rate: 0, unit_cost: 1, operation_seq: -1 }],
  })
  expect('BOM 工序号为负数被拒绝',
    badSeqNegative.status === 400 && /工序号/.test(String(badSeqNegative.data && badSeqNegative.data.error)),
    badSeqNegative.data && badSeqNegative.data.error)
  const badSeqFraction = await call('POST', '/erp/api/production/boms', {
    ...bomBody, code: bomBody.code + '-BAD2',
    lines: [{ material_id: componentIds[0], qty: 1, scrap_rate: 0, unit_cost: 1, operation_seq: 1.5 }],
  })
  expect('BOM 工序号为小数被拒绝',
    badSeqFraction.status === 400 && /工序号/.test(String(badSeqFraction.data && badSeqFraction.data.error)),
    badSeqFraction.data && badSeqFraction.data.error)

  const bomDetail = await call('GET', '/erp/api/production/boms/' + bomId)
  expect('BOM 详情返回工序号',
    bomDetail.status === 200 && Array.isArray(bomDetail.data.lines) &&
    bomDetail.data.lines.map((line) => Number(line.operation_seq)).join(',') === operationSequence.join(','))
  const bomTree = await call('GET', '/erp/api/production/boms/' + bomId + '/tree')
  expect('BOM 多级结构接口在补列后仍可用', bomTree.status === 200 && Array.isArray(bomTree.data.children))

  const workOrderBodyA = {
    date: OPEN_DATE, material_id: productId, bom_id: bomId, qty: ORDER_QTY,
    workshop: '验收车间', priority: 'normal', remark: '部分倒冲验收 A',
  }
  const workOrderA = await call('POST', '/erp/api/production/work-orders', workOrderBodyA)
  const workOrderARow = workOrderA.data && workOrderA.data.row ? workOrderA.data.row : null
  expect('工单 A 创建成功', workOrderA.status === 200 && Boolean(workOrderARow),
    workOrderA.data && workOrderA.data.error ? workOrderA.data.error : '')
  const workOrderB = await call('POST', '/erp/api/production/work-orders', {
    ...workOrderBodyA, remark: '部分倒冲验收 B',
  })
  const workOrderBRow = workOrderB.data && workOrderB.data.row ? workOrderB.data.row : null
  expect('工单 B 创建成功', workOrderB.status === 200 && Boolean(workOrderBRow))
  const workOrderAId = workOrderARow ? Number(workOrderARow.id) : 0
  const workOrderBId = workOrderBRow ? Number(workOrderBRow.id) : 0

  const inheritedA = all('SELECT material_id, operation_seq FROM work_order_materials' +
    ' WHERE work_order_id = ? ORDER BY id', [workOrderAId])
  expect('工单用料继承 BOM 工序号',
    inheritedA.length === 4 &&
    inheritedA.map((row) => Number(row.material_id)).join(',') === componentIds.join(',') &&
    inheritedA.map((row) => Number(row.operation_seq)).join(',') === operationSequence.join(','),
    inheritedA.map((row) => row.operation_seq).join(','))
  const requiredOfA = all('SELECT material_id, required_qty FROM work_order_materials' +
    ' WHERE work_order_id = ? ORDER BY id', [workOrderAId])
  expect('工单用料需求数量按 BOM 与工单数量展开',
    requiredOfA.map((row) => round(row.required_qty)).join(',') ===
      lineQuantities.map((qty) => round(qty * ORDER_QTY)).join(','),
    requiredOfA.map((row) => row.required_qty).join(','))

  const releaseA = await call('POST', '/erp/api/production/work-orders/' + workOrderAId + '/release', {})
  expect('工单 A 已下达', releaseA.status === 200 && releaseA.data.row.status === 'released')

  function planOf(workOrderId) {
    const rows = all("SELECT wm.*, m.code AS material_code, m.name AS material_name, m.unit, m.default_warehouse_id" +
      " FROM work_order_materials wm JOIN materials m ON m.id = wm.material_id" +
      ' WHERE wm.work_order_id = ? ORDER BY wm.id', [Number(workOrderId)])
    const firstWarehouse = one('SELECT id FROM warehouses ORDER BY id LIMIT 1')
    const plan = []
    for (const row of rows) {
      const remaining = round(Number(row.required_qty) - Number(row.issued_qty))
      const warehouseId = Number(row.default_warehouse_id) || Number(firstWarehouse.id)
      const stock = one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?',
        [Number(row.material_id), warehouseId])
      const unitCost = stock && Number(stock.avg_cost) > 0 ? round(stock.avg_cost) : round(row.unit_cost)
      plan.push({
        row, materialId: Number(row.material_id), code: row.material_code, name: row.material_name,
        operationSeq: Number(row.operation_seq), remaining, warehouseId, unitCost,
        amount: round(remaining * unitCost),
      })
    }
    return plan
  }

  function movementsOf(workOrderId) {
    return all("SELECT * FROM inventory_movements WHERE source_type = 'work_order' AND source_id = ?" +
      " AND type = 'production_out' ORDER BY id", [Number(workOrderId)])
  }

  function vouchersOf(workOrderId) {
    return all("SELECT * FROM vouchers WHERE source = 'production_issue' AND source_id = ? ORDER BY id",
      [String(workOrderId)])
  }

  function entriesOf(voucherId) {
    return all('SELECT * FROM voucher_entries WHERE voucher_id = ? ORDER BY line_no', [Number(voucherId)])
  }

  function auditCount(action) {
    return Number(one('SELECT COUNT(*) AS n FROM audit_logs WHERE action = ?', [action]).n)
  }

  function unbalancedVouchers() {
    return Number(one("SELECT COUNT(*) AS n FROM (SELECT v.id, ROUND(SUM(e.debit), 2) AS d," +
      " ROUND(SUM(e.credit), 2) AS c FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id" +
      " WHERE v.status = 'posted' GROUP BY v.id HAVING ABS(d - c) > 0.004)").n)
  }

  function mutationFingerprint() {
    return JSON.stringify({
      vouchers: Number(one('SELECT COUNT(*) AS n FROM vouchers').n),
      movements: Number(one('SELECT COUNT(*) AS n FROM inventory_movements').n),
      audits: auditCount('production.work_order.backflush'),
      issued: all('SELECT id, issued_qty FROM work_order_materials WHERE work_order_id IN (?, ?) ORDER BY id',
        [workOrderAId, workOrderBId]),
    })
  }

  async function expectRejected(label, workOrderId, body, pattern) {
    const response = await call('POST', '/erp/api/production/work-orders/' + Number(workOrderId) + '/backflush', body)
    const message = response.data && response.data.error ? String(response.data.error) : ''
    expect(label, response.status === 400 && pattern.test(message), message || String(response.status))
    return response
  }

  const auditAction = 'production.work_order.backflush'
  const fingerprintBeforeInvalid = mutationFingerprint()
  const planBeforeA = planOf(workOrderAId)

  // 非法参数：全部在记账前拒绝，不能产生凭证、流水、审计或已领数量变化
  await expectRejected('同时指定 lines 与 operationSeq 被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: 1 }], operationSeq: 1 }, /二选一/)
  await expectRejected('lines 非数组被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: { material_id: componentIds[0], qty: 1 } }, /格式不正确/)
  await expectRejected('lines 为空数组被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [] }, /至少填写一行/)
  await expectRejected('工序号为非数字被拒绝', workOrderAId,
    { date: OPEN_DATE, operationSeq: 'abc' }, /工序号/)
  await expectRejected('工序号为负数被拒绝', workOrderAId,
    { date: OPEN_DATE, operationSeq: -1 }, /工序号/)
  await expectRejected('倒冲数量为零被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: 0 }] }, /必须大于零/)
  await expectRejected('倒冲数量为负数被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: -2 }] }, /必须大于零/)
  await expectRejected('倒冲数量超过未领数量被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: round(planBeforeA[0].remaining + 1) }] }, /超过未领数量/)
  await expectRejected('物料不属于本工单被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: productId, qty: 1 }] }, /不在本工单用料/)
  await expectRejected('物料不存在被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: 999999, qty: 1 }] }, /物料不存在/)
  await expectRejected('倒冲明细物料重复被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: 1 }, { material_id: componentIds[0], qty: 1 }] }, /物料重复/)
  await expectRejected('明细行缺物料被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ qty: 1 }] }, /请选择倒冲物料/)
  await expectRejected('不存在的工序没有待倒冲用料', workOrderAId,
    { date: OPEN_DATE, operationSeq: 99 }, /没有待倒冲/)
  expect('非法参数不写凭证、流水、审计与已领数量', mutationFingerprint() === fingerprintBeforeInvalid)

  const completedWorkOrder = one("SELECT id, number FROM work_orders WHERE status = 'completed'" +
    ' AND id NOT IN (?, ?) ORDER BY id LIMIT 1', [workOrderAId, workOrderBId])
  await expectRejected('已计划工单不能倒冲领料', workOrderBId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[0], qty: 1 }] }, /只有已下达或生产中/)
  if (completedWorkOrder) {
    await expectRejected('已完工工单不能倒冲领料', completedWorkOrder.id, { date: OPEN_DATE }, /只有已下达或生产中/)
  } else {
    fail('已完工工单不能倒冲领料：缺少已完工演示工单')
  }
  await expectRejected('不存在的工单被拒绝', 999999, { date: OPEN_DATE }, /工单不存在/)
  await expectRejected('已结账期间不能倒冲领料', workOrderAId, { date: CLOSED_DATE }, /已结账/)
  expect('状态与期间拒绝不写凭证、流水、审计与已领数量', mutationFingerprint() === fingerprintBeforeInvalid)

  // 成功调用核对：口径、行数、金额、库存、凭证、审计逐项验证
  async function runBackflush(label, workOrderId, body, selectedItems, expectedMode, expectedOperation) {
    const planBefore = planOf(workOrderId)
    const remainingBefore = round(planBefore.reduce((sum, item) => round(sum + item.remaining), 0))
    const stockBefore = new Map(selectedItems.map((item) => [item.materialId,
      one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [item.materialId, item.warehouseId])]))
    const movementCountBefore = movementsOf(workOrderId).length
    const voucherCountBefore = Number(one('SELECT COUNT(*) AS n FROM vouchers').n)
    const auditBefore = auditCount(auditAction)
    const response = await call('POST', '/erp/api/production/work-orders/' + Number(workOrderId) + '/backflush', body)
    const data = response.data || {}
    expect(label + '：调用成功', response.status === 200 && data.ok === true, data.error || '')
    if (response.status !== 200) return data
    const expectedQty = round(selectedItems.reduce((sum, item) => round(sum + item.qty), 0))
    const expectedAmount = round(selectedItems.reduce((sum, item) => round(sum + item.amount), 0))
    expect(label + '：口径、行数与工序号',
      data.mode === expectedMode && Number(data.line_count) === selectedItems.length &&
      (expectedMode === 'operation' ? Number(data.operation_seq) === Number(expectedOperation) : data.operation_seq === null),
      JSON.stringify({ mode: data.mode, line_count: data.line_count, operation_seq: data.operation_seq }))
    expect(label + '：数量、金额与剩余待倒冲数量',
      near(data.amount, expectedAmount) && near(data.pending_qty, expectedQty) &&
      near(data.remaining_pending_qty, round(remainingBefore - expectedQty)),
      JSON.stringify({ amount: data.amount, expectedAmount, pending_qty: data.pending_qty,
        remaining: data.remaining_pending_qty, expectedRemaining: round(remainingBefore - expectedQty) }))
    const issuedByMaterial = new Map((Array.isArray(data.issued) ? data.issued : [])
      .map((row) => [Number(row.material_id), row]))
    let issuedBad = 0
    for (const item of selectedItems) {
      const issued = issuedByMaterial.get(item.materialId)
      if (!issued) { issuedBad += 1; continue }
      if (!near(issued.qty, item.qty) || !near(issued.unit_cost, item.unitCost) ||
        !near(issued.amount, item.amount) || Number(issued.warehouse_id) !== item.warehouseId ||
        Number(issued.operation_seq) !== item.operationSeq) issuedBad += 1
    }
    expect(label + '：倒冲行明细逐行一致', issuedBad === 0 && issuedByMaterial.size === selectedItems.length,
      '异常 ' + issuedBad + ' 行')
    const rowsAfter = planOf(workOrderId)
    let remainingBad = 0
    for (const item of selectedItems) {
      const after = rowsAfter.find((row) => Number(row.row.id) === Number(item.row.id))
      if (!after || !near(after.remaining, round(item.remaining - item.qty))) remainingBad += 1
    }
    expect(label + '：已领数量按本次数量回写', remainingBad === 0, '异常 ' + remainingBad + ' 行')
    expect(label + '：工单用料详情带工序号',
      Array.isArray(data.materials) && data.materials.length === 4 &&
      data.materials.every((row) => Number.isFinite(Number(row.operation_seq))))
    const newMovements = movementsOf(workOrderId).slice(movementCountBefore)
    const movementByMaterial = new Map(newMovements.map((row) => [Number(row.material_id), row]))
    let movementBad = 0
    for (const item of selectedItems) {
      const movement = movementByMaterial.get(item.materialId)
      if (!movement || !near(Number(movement.qty), -item.qty) || !near(Math.abs(Number(movement.amount)), item.amount) ||
        String(movement.number) !== String(data.number)) movementBad += 1
    }
    expect(label + '：按本次数量写生产出库流水',
      newMovements.length === selectedItems.length && movementBad === 0,
      '流水 ' + newMovements.length + ' 条，异常 ' + movementBad + ' 行')
    let stockBad = 0
    for (const item of selectedItems) {
      const before = stockBefore.get(item.materialId)
      const after = one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?',
        [item.materialId, item.warehouseId])
      const beforeQty = before ? Number(before.qty) : 0
      const beforeCost = before ? Number(before.cost_amount) : 0
      if (!near(Number(after.qty), round(beforeQty - item.qty), 0.005) ||
        !near(Number(after.cost_amount), round(beforeCost - item.amount))) stockBad += 1
    }
    expect(label + '：库存数量与金额按本次数量扣减', stockBad === 0, '异常 ' + stockBad + ' 行')
    const voucher = data.voucher_id ? one('SELECT * FROM vouchers WHERE id = ?', [Number(data.voucher_id)]) : null
    const entries = voucher ? entriesOf(voucher.id) : []
    const debit = round(entries.reduce((sum, row) => round(sum + Number(row.debit)), 0))
    const credit = round(entries.reduce((sum, row) => round(sum + Number(row.credit)), 0))
    const directMaterial = entries.find((row) => row.account_code === '5001')
    const rawMaterial = entries.find((row) => row.account_code === '1403')
    expect(label + '：生成一张已过账生产领料凭证且借贷平衡',
      Boolean(voucher) && voucher.source === 'production_issue' && voucher.status === 'posted' &&
      String(voucher.source_id) === String(workOrderId) && near(debit, expectedAmount) &&
      near(credit, expectedAmount) && near(directMaterial && directMaterial.debit, expectedAmount) &&
      near(rawMaterial && rawMaterial.credit, expectedAmount) && Number(voucher.id) === Number(data.voucher_id),
      voucher ? voucher.number + ' / ' + debit + ' vs ' + credit : '无凭证')
    expect(label + '：本次只新增一张凭证', Number(one('SELECT COUNT(*) AS n FROM vouchers').n) === voucherCountBefore + 1)
    expect(label + '：返回凭证号与凭证一致',
      Boolean(voucher) && String(data.voucher_number) === String(voucher.number),
      voucher ? voucher.number : '')
    expect(label + '：写入一条倒冲审计',
      auditCount(auditAction) === auditBefore + 1 &&
      all("SELECT detail FROM audit_logs WHERE action = ? ORDER BY id DESC LIMIT 1", [auditAction])
        .every((row) => String(row.detail).includes(String(data.number)) &&
          String(row.detail).includes(String(data.line_count)) &&
          String(row.detail).includes(String(expectedAmount))), '')
    const statusAfter = String(one('SELECT status FROM work_orders WHERE id = ?', [Number(workOrderId)]).status)
    expect(label + '：工单状态推进为生产中', statusAfter === 'in_progress' || statusAfter === data.row.status)
    return data
  }

  // 按物料数量部分倒冲：只动指定行，其余行保持未领
  let plan = planOf(workOrderAId)
  let selected = plan.filter((item) => item.materialId === componentIds[1]).map((item) => ({ ...item, qty: 7, amount: round(7 * item.unitCost) }))
  expect('夹具：工序 1 物料有未领数量', selected.length === 1 && selected[0].remaining >= 7)
  plan = planOf(workOrderAId)
  selected = plan.filter((item) => item.materialId === componentIds[1]).map((item) => ({ ...item, qty: 7, amount: round(7 * item.unitCost) }))
  const partialOne = await runBackflush('按物料部分倒冲（单行）', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[1], qty: 7 }] }, selected, 'lines', null)
  expect('部分倒冲未触及其他工序用料',
    near(one('SELECT issued_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
      [workOrderAId, componentIds[0]]).issued_qty, 0) &&
    near(one('SELECT issued_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
      [workOrderAId, componentIds[2]]).issued_qty, 0))
  expect('部分倒冲响应明细带工序号', Number(partialOne.issued && partialOne.issued[0] ? partialOne.issued[0].operation_seq : -1) === 1)

  plan = planOf(workOrderAId)
  selected = plan.filter((item) => item.materialId === componentIds[0] || item.materialId === componentIds[2])
    .map((item) => ({ ...item, qty: item.materialId === componentIds[0] ? 5 : 4,
      amount: round((item.materialId === componentIds[0] ? 5 : 4) * item.unitCost) }))
  await runBackflush('按物料部分倒冲（多行）', workOrderAId,
    { date: OPEN_DATE, lines: [
      { material_id: componentIds[0], qty: 5 },
      { material_id: componentIds[2], qty: 4 },
    ] }, selected, 'lines', null)
  expect('多行部分倒冲后各行已领数量正确',
    near(one('SELECT issued_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
      [workOrderAId, componentIds[0]]).issued_qty, 5) &&
    near(one('SELECT issued_qty FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
      [workOrderAId, componentIds[2]]).issued_qty, 4))

  const fingerprintBeforeOver = mutationFingerprint()
  await expectRejected('部分倒冲后剩余量不足仍被拒绝', workOrderAId,
    { date: OPEN_DATE, lines: [{ material_id: componentIds[1], qty: round(planOf(workOrderAId)
      .find((item) => item.materialId === componentIds[1]).remaining + 0.5) }] }, /超过未领数量/)
  expect('超量拒绝不改变已领数量', mutationFingerprint() === fingerprintBeforeOver)

  // 按工序倒冲：只倒冲该工序号的未领用料
  plan = planOf(workOrderAId)
  selected = plan.filter((item) => item.operationSeq === 2 && item.remaining > 0.004)
    .map((item) => ({ ...item, qty: item.remaining, amount: item.amount }))
  await runBackflush('按工序倒冲（工序 2）', workOrderAId, { date: OPEN_DATE, operationSeq: 2 },
    selected, 'operation', 2)
  expect('工序 2 倒冲不动工序 1 的剩余未领',
    planOf(workOrderAId).filter((item) => item.operationSeq === 1).every((item) => item.remaining > 0.004))

  plan = planOf(workOrderAId)
  selected = plan.filter((item) => item.operationSeq === 0 && item.remaining > 0.004)
    .map((item) => ({ ...item, qty: item.remaining, amount: item.amount }))
  await runBackflush('按工序倒冲（通用工序 0）', workOrderAId, { date: OPEN_DATE, operationSeq: 0 },
    selected, 'operation', 0)

  plan = planOf(workOrderAId)
  selected = plan.filter((item) => item.operationSeq === 1 && item.remaining > 0.004)
    .map((item) => ({ ...item, qty: item.remaining, amount: item.amount }))
  expect('工序 1 剩余未领覆盖两行', selected.length === 2, selected.map((item) => item.code).join(','))
  await runBackflush('按工序倒冲（工序 1）', workOrderAId, { date: OPEN_DATE, operationSeq: 1 },
    selected, 'operation', 1)
  expect('按工序倒冲后工单用料全部领完',
    planOf(workOrderAId).every((item) => item.remaining <= 0.004))

  const fingerprintBeforeRepeat = mutationFingerprint()
  await expectRejected('全部领完后重复倒冲被拒绝', workOrderAId, { date: OPEN_DATE }, /没有待倒冲/)
  const closeA = await call('POST', '/erp/api/production/work-orders/' + workOrderAId + '/close', {})
  expect('夹具：工单 A 已关闭', closeA.status === 200 && closeA.data.row.status === 'closed')
  await expectRejected('已关闭工单不能倒冲领料', workOrderAId, { date: OPEN_DATE }, /工单已关闭/)
  expect('重复与关闭拒绝不写凭证与已领数量', mutationFingerprint() === fingerprintBeforeRepeat)

  // 全量倒冲兼容：不传 lines / operationSeq 时仍按全部未领数量一次倒冲
  const releaseB = await call('POST', '/erp/api/production/work-orders/' + workOrderBId + '/release', {})
  expect('工单 B 已下达', releaseB.status === 200 && releaseB.data.row.status === 'released')
  plan = planOf(workOrderBId)
  selected = plan.map((item) => ({ ...item, qty: item.remaining, amount: item.amount }))
  const fullResult = await runBackflush('全量倒冲兼容', workOrderBId, { date: OPEN_DATE }, selected, 'full', null)
  expect('全量倒冲返回明细数量等于工单用料行数',
    Number(fullResult.line_count) === plan.length && Array.isArray(fullResult.issued) &&
    fullResult.issued.length === plan.length)
  expect('全量倒冲后工单用料全部领完',
    planOf(workOrderBId).every((item) => item.remaining <= 0.004))
  await expectRejected('全量倒冲后重复倒冲被拒绝', workOrderBId, { date: OPEN_DATE }, /没有待倒冲/)

  // 汇总：凭证平衡、直接材料归集与审计次数
  expect('全部已过账凭证借贷平衡', unbalancedVouchers() === 0, '不平衡 ' + unbalancedVouchers() + ' 张')
  const materialsTotal = one("SELECT COALESCE(SUM(e.debit), 0) AS n FROM voucher_entries e" +
    " JOIN vouchers v ON v.id = e.voucher_id WHERE v.source = 'production_issue'" +
    ' AND v.source_id IN (?, ?) AND e.account_code = ?', [String(workOrderAId), String(workOrderBId), '5001'])
  const issuedAmountTotal = round(vouchersOf(workOrderAId).reduce((sum, voucher) => round(sum +
    entriesOf(voucher.id).reduce((inner, entry) => round(inner + Number(entry.debit)), 0)), 0) +
    vouchersOf(workOrderBId).reduce((sum, voucher) => round(sum +
    entriesOf(voucher.id).reduce((inner, entry) => round(inner + Number(entry.debit)), 0)), 0))
  expect('倒冲金额全部计入直接材料 5001', near(materialsTotal.n, issuedAmountTotal),
    '5001 借方 ' + round(materialsTotal.n) + ' / 倒冲合计 ' + issuedAmountTotal)
  expect('两张工单倒冲凭证数量与成功调用一致',
    vouchersOf(workOrderAId).length + vouchersOf(workOrderBId).length === 6,
    vouchersOf(workOrderAId).length + ' + ' + vouchersOf(workOrderBId).length)
  expect('成功倒冲写入 6 条审计', auditCount(auditAction) === 6, String(auditCount(auditAction)))

  // 页面接入：弹窗按工序过滤 / 全选 / 修改数量 / 明细提交，BOM 行可编辑工序号，原快捷入口保留
  const workOrderPage = fs.readFileSync(path.join(PLUGIN, 'client/erp/pages/production/work-orders.jsx'), 'utf8')
  expect('倒冲弹窗覆盖用料明细、工序过滤、全选与数量修改',
    workOrderPage.includes('BACKFLUSH_COLUMNS') && workOrderPage.includes('工序过滤') &&
    workOrderPage.includes('全选未领') && workOrderPage.includes('全选当前工序') &&
    workOrderPage.includes('本次倒冲数量') && workOrderPage.includes('buildBackflushLines'))
  expect('倒冲弹窗默认回填未领数量并按明细行调用 backflush',
    workOrderPage.includes('remaining_qty') && workOrderPage.includes('/backflush') &&
    workOrderPage.includes('lines,'))
  expect('保留一键全量倒冲快捷入口',
    workOrderPage.includes('一键全量倒冲') && workOrderPage.includes("runAction(row, 'backflush')") &&
    workOrderPage.includes("runAction(detailRow, 'backflush')"))
  const bomPage = fs.readFileSync(path.join(PLUGIN, 'client/erp/pages/production/boms.jsx'), 'utf8')
  expect('BOM 用料行可编辑工序号并随保存提交',
    bomPage.includes("key: 'operation_seq', title: '工序号'") &&
    bomPage.includes('parseOperationSeq') && bomPage.includes('operation_seq: parseOperationSeq'))
  const serviceSource = fs.readFileSync(path.join(PLUGIN, 'host/services/production.js'), 'utf8')
  expect('服务端支持 lines / operationSeq 二选一与工序继承',
    serviceSource.includes('lines 与 operationSeq 只能二选一') &&
    serviceSource.includes('operationSeq') && serviceSource.includes('operation_seq: Math.max(0, int(line.operation_seq))') &&
    serviceSource.includes("mode: 'full'"))

  // 服务端渲染冒烟：打包两个页面到临时目录，确认新弹窗与工序号列可编译渲染
  const { build } = await import('esbuild')
  const ssrDir = path.join(HOME, 'ssr')
  fs.mkdirSync(ssrDir, { recursive: true })
  const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
  fs.writeFileSync(path.join(ssrDir, 'entry.jsx'), [
    "import React from 'react'",
    "import { renderToStaticMarkup } from 'react-dom/server'",
    "import { ErpContext } from '" + clientDir + "/hooks.js'",
    "import WorkOrdersPage from '" + clientDir + "/pages/production/work-orders.jsx'",
    "import BomsPage from '" + clientDir + "/pages/production/boms.jsx'",
    'const context = {',
    "  bootstrap: { company: { short_name: '启明精密' }, periods: [{ period: '" + OPEN_PERIOD + "', status: 'open' }] },",
    "  refreshBootstrap: () => {}, refreshTick: 0, page: 'work-orders', pageInfo: {}, navigate: () => {},",
    "  currentPeriod: '" + OPEN_PERIOD + "', setCurrentPeriod: () => {},",
    "  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },",
    "  role: 'admin', permissions: ['business.write'], can: () => true,",
    "  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},",
    '}',
    'export function renderWorkOrders() {',
    '  return renderToStaticMarkup(<ErpContext.Provider value={context}><WorkOrdersPage /></ErpContext.Provider>)',
    '}',
    'export function renderBoms() {',
    '  return renderToStaticMarkup(<ErpContext.Provider value={context}><BomsPage /></ErpContext.Provider>)',
    '}',
  ].join('\n'))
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
    __ERP_CONTEXT__: { page: 'work-orders', user: '张慧', org: '默认组织' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
  }
  global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
  const { createRequire } = await import('node:module')
  const nodeRequire = createRequire(path.join(PLUGIN, '..', '..', '..', 'package.json'))
  const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))
  const workOrderMarkup = ssr.renderWorkOrders()
  const bomMarkup = ssr.renderBoms()
  expect('生产订单页可服务端渲染', workOrderMarkup.includes('生产订单') && workOrderMarkup.includes('新建生产订单'),
    String(workOrderMarkup.length) + ' 字符')
  expect('BOM 管理页可服务端渲染', bomMarkup.includes('BOM 管理') && bomMarkup.includes('新建 BOM'),
    String(bomMarkup.length) + ' 字符')
  delete global.window
  delete global.document

  server.closeAllConnections()
  server.close()

  // 旧账套升级：删掉补列并把结构版本退回 28，重新打开后应补列并推进到 32
  const legacyHome = path.join(HOME, 'legacy')
  fs.mkdirSync(legacyHome, { recursive: true })
  const legacyPluginDir = path.join(legacyHome, 'plugin')
  const legacyStore = new ErpStore({ pluginDir: legacyPluginDir, config: {}, logger })
  legacyStore.open()
  const legacyFile = legacyStore.settings.dbPath
  legacyStore.close()
  const legacyRaw = new DatabaseSync(legacyFile)
  legacyRaw.exec('ALTER TABLE bom_lines DROP COLUMN operation_seq')
  legacyRaw.exec('ALTER TABLE work_order_materials DROP COLUMN operation_seq')
  legacyRaw.prepare("UPDATE app_meta SET value = '28' WHERE key = 'schema_version'").run()
  const downgradedBomColumns = legacyRaw.prepare('SELECT name FROM pragma_table_info(?)').all('bom_lines').map((row) => row.name)
  legacyRaw.close()
  expect('旧账套夹具：已移除 operation_seq 补列', !downgradedBomColumns.includes('operation_seq'))
  const migratedStore = new ErpStore({ pluginDir: legacyPluginDir, config: {}, logger })
  migratedStore.open()
  const migratedDb = migratedStore.requireDb()
  const migratedVersion = migratedDb.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").get()
  const migratedBomColumns = migratedDb.prepare('SELECT name FROM pragma_table_info(?)').all('bom_lines').map((row) => row.name)
  const migratedMaterialColumns = migratedDb.prepare('SELECT name FROM pragma_table_info(?)').all('work_order_materials').map((row) => row.name)
  const migratedBomLine = migratedDb.prepare('SELECT operation_seq FROM bom_lines ORDER BY id LIMIT 1').get()
  const migratedWorkOrderMaterial = migratedDb.prepare('SELECT operation_seq FROM work_order_materials ORDER BY id LIMIT 1').get()
  expect('旧账套升级：结构版本推进到 ' + SCHEMA_VERSION,
    Boolean(migratedVersion) && String(migratedVersion.value) === String(SCHEMA_VERSION),
    migratedVersion ? String(migratedVersion.value) : '')
  expect('旧账套升级：补出 bom_lines.operation_seq',
    migratedBomColumns.includes('operation_seq'), migratedBomColumns.join(','))
  expect('旧账套升级：补出 work_order_materials.operation_seq',
    migratedMaterialColumns.includes('operation_seq'), migratedMaterialColumns.join(','))
  expect('旧账套补列默认 0',
    Boolean(migratedBomLine) && Number(migratedBomLine.operation_seq) === 0 &&
    Boolean(migratedWorkOrderMaterial) && Number(migratedWorkOrderMaterial.operation_seq) === 0)
  migratedStore.close()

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