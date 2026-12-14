#!/usr/bin/env node
/**
 * 生产倒冲领料验收：在临时账套内验证按 BOM 未领数量一次性倒冲、跳过已领完行、数量与金额口径、
 * 库存流水与凭证平衡、重复倒冲拒绝、结账与状态限制、写权限与审计留痕。
 *
 * 只使用系统临时目录，不触碰本机账套；工单、BOM、库存与用户全部来自演示数据，
 * 仅直接补一条「已领完」的用料行，用于覆盖跳过 0 的场景。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-verify-backflush-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')

let passed = 0
let failed = 0
const failures = []
// 出错时也要断开回环端口与账套连接，否则 SQLite 与 HTTP 长连接会让脚本挂住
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

async function main() {
  console.log('planb-erp 生产倒冲领料验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  for (const file of ['host/services/production.js', 'host/api/routes-production.js', 'client/erp/pages/production/work-orders.jsx']) {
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

  const workOrders = all('SELECT * FROM work_orders ORDER BY id')
  const releasedWo = workOrders.find((row) => row.status === 'released')
  const progressingWo = workOrders.find((row) => row.status === 'in_progress')
  const plannedWo = workOrders.find((row) => row.status === 'planned')
  const completedWo = workOrders.find((row) => row.status === 'completed')
  expect('演示工单覆盖已下达、生产中、已计划与已完工',
    Boolean(releasedWo) && Boolean(progressingWo) && Boolean(plannedWo) && Boolean(completedWo),
    workOrders.map((row) => row.number + ':' + row.status).join(', '))

  /** 与 issueWorkOrder 同一口径：按工单用料剩余数量、默认仓均价（无均价回退用工单单价）推算本次倒冲。 */
  function pendingOf(workOrderId) {
    const rows = all(`SELECT wm.*, m.code AS material_code, m.name AS material_name, m.unit,
        m.default_warehouse_id
      FROM work_order_materials wm JOIN materials m ON m.id = wm.material_id
      WHERE wm.work_order_id = ? ORDER BY wm.id`, [Number(workOrderId)])
    const firstWarehouse = one('SELECT id FROM warehouses ORDER BY id LIMIT 1')
    const prepared = []
    for (const row of rows) {
      const remaining = round(Number(row.required_qty) - Number(row.issued_qty))
      if (remaining <= 0.004) continue
      const warehouseId = Number(row.default_warehouse_id) || Number(firstWarehouse.id)
      const stock = one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?',
        [Number(row.material_id), warehouseId])
      const unitCost = stock && Number(stock.avg_cost) > 0 ? round(stock.avg_cost) : round(row.unit_cost)
      prepared.push({
        row, materialId: Number(row.material_id), code: row.material_code, warehouseId,
        remaining, unitCost, amount: round(remaining * unitCost), stock,
      })
    }
    return {
      rows,
      prepared,
      qty: round(prepared.reduce((sum, item) => round(sum + item.remaining), 0)),
      amount: round(prepared.reduce((sum, item) => round(sum + item.amount), 0)),
    }
  }

  function stockOf(item) {
    return one('SELECT * FROM inventory_stock WHERE material_id = ? AND warehouse_id = ?', [item.materialId, item.warehouseId])
  }

  function issuedSnapshot(workOrderId) {
    return all('SELECT id, material_id, required_qty, issued_qty FROM work_order_materials WHERE work_order_id = ? ORDER BY id',
      [Number(workOrderId)])
  }

  function outMovementsOf(workOrderId) {
    return all(`SELECT * FROM inventory_movements
      WHERE source_type = 'work_order' AND source_id = ? AND type = 'production_out' ORDER BY id`, [Number(workOrderId)])
  }

  function voucherCount() {
    return Number(one('SELECT COUNT(*) AS n FROM vouchers').n)
  }

  function voucherNumberOf(workOrderId) {
    return all(`SELECT * FROM vouchers WHERE source = 'production_issue' AND source_id = ? ORDER BY id`, [String(workOrderId)])
  }

  function auditCount(action) {
    return Number(one('SELECT COUNT(*) AS n FROM audit_logs WHERE action = ?', [action]).n)
  }

  /** 通用凭证平衡检查：一条分录不平衡就会让整张凭证借贷差额超过 0.004。 */
  function unbalancedVouchers() {
    return Number(one(`SELECT COUNT(*) AS n FROM (
      SELECT v.id, ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c
      FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id
      WHERE v.status = 'posted' GROUP BY v.id HAVING ABS(d - c) > 0.004)`).n)
  }

  const initialVouchers = voucherCount()
  const initialMovements = Number(one('SELECT COUNT(*) AS n FROM inventory_movements').n)
  expect('初始没有本工单的生产领料凭证与流水',
    voucherNumberOf(releasedWo.id).length === 0 && outMovementsOf(releasedWo.id).length === 0)
  expect('已下达工单存在未领用料', pendingOf(releasedWo.id).prepared.length > 0,
    pendingOf(releasedWo.id).prepared.length + ' 行')

  // 状态与期间限制：失败必须发生在记账之前，不能产生凭证或改动已领数量
  const plannedReject = await call('POST', '/erp/api/production/work-orders/' + plannedWo.id + '/backflush', { date: OPEN_DATE })
  expect('已计划工单不能倒冲领料', plannedReject.status === 400 && /只有已下达或生产中/.test(plannedReject.data.error),
    plannedReject.data && plannedReject.data.error)
  const completedReject = await call('POST', '/erp/api/production/work-orders/' + completedWo.id + '/backflush', { date: OPEN_DATE })
  expect('已完工工单不能倒冲领料', completedReject.status === 400 && /只有已下达或生产中/.test(completedReject.data.error))
  const missingReject = await call('POST', '/erp/api/production/work-orders/999999/backflush', { date: OPEN_DATE })
  expect('不存在的工单被拒绝', missingReject.status === 400 && /工单不存在/.test(missingReject.data.error))
  const progressingPending = pendingOf(progressingWo.id)
  const issuedBeforeCheckedPeriod = issuedSnapshot(progressingWo.id)
  const closedPeriodReject = await call('POST', '/erp/api/production/work-orders/' + progressingWo.id + '/backflush', { date: CLOSED_DATE })
  expect('已结账期间不能倒冲领料',
    closedPeriodReject.status === 400 && /已结账/.test(closedPeriodReject.data.error),
    CLOSED_DATE + '：' + (closedPeriodReject.data && closedPeriodReject.data.error))
  const unchangedAfterReject = issuedSnapshot(progressingWo.id)
    .every((row, index) => Number(row.issued_qty) === Number(issuedBeforeCheckedPeriod[index].issued_qty))
  expect('结账拒绝不写凭证、流水与已领数量',
    voucherCount() === initialVouchers &&
    Number(one('SELECT COUNT(*) AS n FROM inventory_movements').n) === initialMovements &&
    unchangedAfterReject && progressingPending.prepared.length > 0)

  // 第一次倒冲：已下达工单整单倒冲，校验数量、金额、库存与凭证
  const expectedFirst = pendingOf(releasedWo.id)
  const stockBeforeFirst = expectedFirst.prepared.map((item) => ({ item, row: stockOf(item) }))
  const movementsBeforeFirst = outMovementsOf(releasedWo.id).length
  const vouchersBeforeFirst = voucherCount()
  const auditBeforeFirst = auditCount('production.work_order.backflush')
  const first = await call('POST', '/erp/api/production/work-orders/' + releasedWo.id + '/backflush', { date: OPEN_DATE })
  const firstData = first.data || {}
  expect('倒冲领料接口调用成功', first.status === 200 && firstData.ok === true,
    firstData.error || (firstData.row ? firstData.row.number : ''))
  expect('返回金额、行数与单据号',
    near(firstData.amount, expectedFirst.amount) && Number(firstData.line_count) === expectedFirst.prepared.length &&
    firstData.number === releasedWo.number && /^转-\d{4}$/.test(String(firstData.voucher_number || '')),
    JSON.stringify({ amount: firstData.amount, line_count: firstData.line_count, number: firstData.number, voucher: firstData.voucher_number }))
  expect('倒冲金额按库存均价与未领数量计算', near(firstData.amount, expectedFirst.amount) &&
    near(firstData.pending_qty, expectedFirst.qty),
    '预计 ' + expectedFirst.amount + ' / 实际 ' + firstData.amount + '，数量 ' + expectedFirst.qty)
  expect('工单状态由已下达推进为生产中',
    firstData.row && firstData.row.status === 'in_progress' &&
    String(one('SELECT status FROM work_orders WHERE id = ?', [releasedWo.id]).status) === 'in_progress')
  const firstMaterials = Array.isArray(firstData.materials) ? firstData.materials : []
  expect('倒冲后工单用料全部领完',
    firstMaterials.length === expectedFirst.rows.length &&
    firstMaterials.every((row) => near(row.required_qty, row.issued_qty) && near(row.remaining_qty, 0)),
    firstMaterials.map((row) => row.remaining_qty).join(','))
  const issuedByMaterial = new Map((Array.isArray(firstData.issued) ? firstData.issued : [])
    .map((row) => [Number(row.material_id), row]))
  let issuedBad = 0
  for (const item of expectedFirst.prepared) {
    const issued = issuedByMaterial.get(item.materialId)
    if (!issued) { issuedBad += 1; continue }
    if (!near(issued.qty, item.remaining) || !near(issued.unit_cost, item.unitCost) ||
      !near(issued.amount, item.amount) || Number(issued.warehouse_id) !== item.warehouseId) issuedBad += 1
  }
  expect('倒冲明细逐行数量、单价与金额一致且无 0 行', issuedBad === 0 &&
    issuedByMaterial.size === expectedFirst.prepared.length, '异常 ' + issuedBad + ' 行')

  const firstMovements = outMovementsOf(releasedWo.id).slice(movementsBeforeFirst)
  expect('每行未领用料生成一条生产出库流水',
    firstMovements.length === expectedFirst.prepared.length &&
    firstMovements.every((row) => Number(row.qty) < 0 && row.number === releasedWo.number &&
      row.period === OPEN_PERIOD && Number(row.source_id) === Number(releasedWo.id)))
  const firstMovementAmounts = new Map(firstMovements.map((row) => [Number(row.material_id), round(Math.abs(row.amount))]))
  let movementBad = 0
  for (const item of expectedFirst.prepared) {
    if (!near(firstMovementAmounts.get(item.materialId), item.amount)) movementBad += 1
  }
  expect('出库流水金额与倒冲金额一致', movementBad === 0, '异常 ' + movementBad + ' 行')

  let stockBad = 0
  for (const snap of stockBeforeFirst) {
    const after = stockOf(snap.item)
    // 演示数据里个别物料没有期初库存，倒冲会新建负库存行，起始数量与金额按 0 处理
    const beforeQty = snap.row ? Number(snap.row.qty) : 0
    const beforeCost = snap.row ? Number(snap.row.cost_amount) : 0
    if (!near(Number(after.qty), beforeQty - snap.item.remaining, 0.005)) stockBad += 1
    if (!near(Number(after.cost_amount), beforeCost - snap.item.amount)) stockBad += 1
  }
  expect('库存数量与金额按倒冲结果扣减', stockBad === 0, '异常 ' + stockBad + ' 行')

  const firstVoucher = firstData.voucher_id
    ? one('SELECT * FROM vouchers WHERE id = ?', [Number(firstData.voucher_id)]) : null
  const firstEntries = firstVoucher
    ? all('SELECT * FROM voucher_entries WHERE voucher_id = ? ORDER BY line_no', [Number(firstVoucher.id)]) : []
  const firstDebit = round(firstEntries.reduce((sum, row) => round(sum + Number(row.debit)), 0))
  const firstCredit = round(firstEntries.reduce((sum, row) => round(sum + Number(row.credit)), 0))
  const directMaterial = firstEntries.find((row) => row.account_code === '5001')
  const rawMaterial = firstEntries.find((row) => row.account_code === '1403')
  expect('倒冲生成一张已过账生产领料凭证',
    Boolean(firstVoucher) && firstVoucher.source === 'production_issue' &&
    String(firstVoucher.source_id) === String(releasedWo.id) && firstVoucher.status === 'posted' &&
    firstVoucher.period === OPEN_PERIOD && String(firstVoucher.summary).includes(releasedWo.number),
    firstVoucher ? firstVoucher.number + ' / ' + firstVoucher.summary : '无凭证')
  expect('倒冲金额 = 返回金额（借方 5001 / 贷方 1403）',
    near(firstDebit, firstData.amount) && near(firstCredit, firstData.amount) &&
    near(directMaterial && directMaterial.debit, firstData.amount) &&
    near(rawMaterial && rawMaterial.credit, firstData.amount))
  expect('凭证号与接口返回一致', Boolean(firstVoucher) && String(firstVoucher.number) === String(firstData.voucher_number),
    firstVoucher ? firstVoucher.number : '')
  const vouchersAfterFirst = voucherNumberOf(releasedWo.id)
  expect('倒冲只生成一张凭证', vouchersAfterFirst.length === 1 && voucherCount() - vouchersBeforeFirst === 1)
  expect('倒冲写入审计',
    auditCount('production.work_order.backflush') === auditBeforeFirst + 1 &&
    all("SELECT detail FROM audit_logs WHERE action = 'production.work_order.backflush' ORDER BY id DESC LIMIT 1")
      .every((row) => String(row.detail).includes(releasedWo.number) &&
        String(row.detail).includes(String(expectedFirst.prepared.length)) &&
        String(row.detail).includes(String(firstData.voucher_number))))

  // 重复倒冲：没有剩余数量时必须在记账前拒绝，不能产生第二张凭证或第二条流水
  const stockAfterFirst = expectedFirst.prepared.map((item) => ({ item, row: stockOf(item) }))
  const repeat = await call('POST', '/erp/api/production/work-orders/' + releasedWo.id + '/backflush', { date: OPEN_DATE })
  expect('重复倒冲被拒绝', repeat.status === 400 && /没有待倒冲|重复倒冲/.test(repeat.data.error),
    repeat.data && repeat.data.error)
  let stockChanged = false
  for (const snap of stockAfterFirst) {
    const after = stockOf(snap.item)
    if (!near(after.qty, snap.row.qty, 0.0001) || !near(after.cost_amount, snap.row.cost_amount, 0.0001)) stockChanged = true
  }
  expect('重复倒冲不新增凭证、流水与库存变动',
    voucherCount() === vouchersBeforeFirst + 1 &&
    outMovementsOf(releasedWo.id).length === movementsBeforeFirst + expectedFirst.prepared.length &&
    !stockChanged && auditCount('production.work_order.backflush') === auditBeforeFirst + 1)
  expect('重复倒冲后工单用料仍为全部领完',
    issuedSnapshot(releasedWo.id).every((row) => near(row.required_qty, row.issued_qty)))

  // 部分已领 + 已领完行：只倒冲未领数量，已领完的用料行跳过
  const usedMaterials = new Set(all('SELECT material_id FROM work_order_materials WHERE work_order_id = ?', [progressingWo.id])
    .map((row) => Number(row.material_id)))
  const zeroMaterial = all("SELECT * FROM materials WHERE status = 'active' ORDER BY id")
    .find((row) => !usedMaterials.has(Number(row.id)))
  expect('夹具：可找到一条未使用的物料', Boolean(zeroMaterial), zeroMaterial ? zeroMaterial.code : '')
  const zeroUnitCost = round(zeroMaterial.purchase_price)
  run(`INSERT INTO work_order_materials (work_order_id, material_id, required_qty, issued_qty, unit_cost, amount)
    VALUES (?, ?, ?, ?, ?, ?)`, [progressingWo.id, zeroMaterial.id, 5, 5, zeroUnitCost, round(5 * zeroUnitCost)])
  const zeroRow = one('SELECT * FROM work_order_materials WHERE work_order_id = ? AND material_id = ?',
    [progressingWo.id, zeroMaterial.id])
  expect('夹具：已领完的用料行已写入', Boolean(zeroRow) && near(zeroRow.required_qty, zeroRow.issued_qty))

  const expectedSecond = pendingOf(progressingWo.id)
  expect('已领完的行不进入倒冲计划',
    !expectedSecond.prepared.some((item) => item.materialId === Number(zeroMaterial.id)) &&
    expectedSecond.rows.length === expectedSecond.prepared.length + 1,
    '用料 ' + expectedSecond.rows.length + ' 行 / 待倒冲 ' + expectedSecond.prepared.length + ' 行')
  const movementsBeforeSecond = outMovementsOf(progressingWo.id).length
  const vouchersBeforeSecond = voucherCount()
  const second = await call('POST', '/erp/api/production/work-orders/' + progressingWo.id + '/backflush', { date: OPEN_DATE })
  const secondData = second.data || {}
  expect('部分已领工单按未领数量倒冲成功', second.status === 200 && secondData.ok === true,
    secondData.error || '')
  expect('跳过已领完行后行数、数量与金额一致',
    Number(secondData.line_count) === expectedSecond.prepared.length &&
    near(secondData.amount, expectedSecond.amount) && near(secondData.pending_qty, expectedSecond.qty),
    '行数 ' + secondData.line_count + '，金额 ' + secondData.amount + '，数量 ' + secondData.pending_qty)
  const secondIssued = Array.isArray(secondData.issued) ? secondData.issued : []
  expect('倒冲明细不包含已领完的物料',
    secondIssued.length === expectedSecond.prepared.length &&
    !secondIssued.some((row) => Number(row.material_id) === Number(zeroMaterial.id)))
  expect('已领完行数量保持不动',
    near(one('SELECT issued_qty FROM work_order_materials WHERE id = ?', [zeroRow.id]).issued_qty, 5))
  const secondMovements = outMovementsOf(progressingWo.id).slice(movementsBeforeSecond)
  expect('只对未领行生成出库流水',
    secondMovements.length === expectedSecond.prepared.length &&
    !secondMovements.some((row) => Number(row.material_id) === Number(zeroMaterial.id)))
  expect('二次倒冲后工单用料全部领完',
    pendingOf(progressingWo.id).prepared.length === 0 &&
    issuedSnapshot(progressingWo.id).every((row) => near(row.required_qty, row.issued_qty)))
  expect('二次倒冲凭证金额一致',
    voucherCount() === vouchersBeforeSecond + 1 &&
    near(one('SELECT COALESCE(SUM(e.debit), 0) AS n FROM voucher_entries e JOIN vouchers v ON v.id = e.voucher_id WHERE v.source = ? AND v.source_id = ?',
      ['production_issue', String(progressingWo.id)]).n, expectedSecond.amount))
  expect('生产中状态的工单倒冲后仍为生产中',
    String(one('SELECT status FROM work_orders WHERE id = ?', [progressingWo.id]).status) === 'in_progress')

  // 关闭后拒绝
  const closeResult = await call('POST', '/erp/api/production/work-orders/' + progressingWo.id + '/close', {})
  expect('夹具：工单已关闭', closeResult.status === 200 && closeResult.data.row.status === 'closed')
  const vouchersBeforeClosedReject = voucherCount()
  const closedReject = await call('POST', '/erp/api/production/work-orders/' + progressingWo.id + '/backflush', { date: OPEN_DATE })
  expect('已关闭工单不能倒冲领料', closedReject.status === 400 && /工单已关闭/.test(closedReject.data.error),
    closedReject.data && closedReject.data.error)
  expect('关闭拒绝不产生凭证', voucherCount() === vouchersBeforeClosedReject)

  // 工单成本卡：材料实际成本取自倒冲产生的库存流水
  const firstCost = await call('GET', '/erp/api/production/work-orders/' + releasedWo.id + '/cost')
  expect('成本卡按倒冲流水归集材料成本',
    firstCost.status === 200 && near(firstCost.data.row.material_cost, firstData.amount) &&
    near(firstCost.data.material_flow.out_amount, firstData.amount),
    firstCost.data && firstCost.data.row ? JSON.stringify({
      material_cost: firstCost.data.row.material_cost, out_amount: firstCost.data.material_flow.out_amount,
    }) : '')

  // 写权限：倒冲走业务单据写权限，出纳被拦截，管理员按状态校验
  const cashier = one("SELECT * FROM users WHERE role = 'cashier' AND status = 'active' ORDER BY id LIMIT 1")
  const admin = one("SELECT * FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
  if (cashier && admin) {
    store.setCurrentUser(Number(cashier.id))
    const denied = await call('POST', '/erp/api/production/work-orders/' + plannedWo.id + '/backflush', { date: OPEN_DATE })
    expect('出纳无业务写权限：倒冲返回 403', denied.status === 403 && /权限/.test(denied.data.error), String(denied.status))
    const readAllowed = await call('GET', '/erp/api/production/work-orders/' + plannedWo.id)
    expect('只读查询不受写权限限制', readAllowed.status === 200 && readAllowed.data.row.number === plannedWo.number)
    store.setCurrentUser(Number(admin.id))
    const adminPlanned = await call('POST', '/erp/api/production/work-orders/' + plannedWo.id + '/backflush', { date: OPEN_DATE })
    expect('管理员倒冲按工单状态拒绝而非权限',
      adminPlanned.status === 400 && /只有已下达或生产中/.test(adminPlanned.data.error), String(adminPlanned.status))
  } else {
    fail('权限验收：缺少出纳或管理员账号')
  }

  expect('全部已过账凭证借贷平衡', unbalancedVouchers() === 0, '不平衡 ' + unbalancedVouchers() + ' 张')
  const totalBackflushed = round(Number(firstData.amount) + Number(secondData.amount))
  const directMaterialTotal = one(`SELECT COALESCE(SUM(e.debit), 0) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id
    WHERE v.source = 'production_issue' AND v.source_id IN (?, ?) AND e.account_code = '5001'`,
  [String(releasedWo.id), String(progressingWo.id)])
  expect('两张工单倒冲金额全部计入直接材料',
    near(directMaterialTotal.n, totalBackflushed),
    '倒冲合计 ' + totalBackflushed + ' / 5001 借方 ' + round(directMaterialTotal.n))
  expect('成功倒冲写入两条审计', auditCount('production.work_order.backflush') === 2)

  // 页面接入：源码断言覆盖列表行操作、详情按钮、批量入口与确认提示
  const pageFile = path.join(PLUGIN, 'client/erp/pages/production/work-orders.jsx')
  const pageSource = fs.readFileSync(pageFile, 'utf8')
  expect('列表行操作与详情按钮接入倒冲领料',
    pageSource.includes("label: '倒冲领料'") && pageSource.includes("runAction(row, 'backflush')") &&
    pageSource.includes("runAction(detailRow, 'backflush')"),
    '出现 ' + (pageSource.match(/倒冲领料/g) || []).length + ' 次')
  expect('批量倒冲入口与提示存在',
    pageSource.includes('批量倒冲领料') && pageSource.includes("batchAction('backflush'") &&
    pageSource.includes("done: '倒冲领料已完成'") && pageSource.includes('confirm({'))
  const runActionSource = pageSource.slice(pageSource.indexOf('const runAction = async'), pageSource.indexOf('// 成品报检'))
  expect('倒冲后刷新详情（已领料金额）、列表与成本口径',
    runActionSource.includes('detailQuery.reload()') && runActionSource.includes('listQuery.reload()') &&
    runActionSource.includes('已领料金额') && runActionSource.includes('成本卡'))
  const routesSource = fs.readFileSync(path.join(PLUGIN, 'host/api/routes-production.js'), 'utf8')
  expect('路由注册 POST /production/work-orders/:id/backflush 并写审计',
    routesSource.includes("'/production/work-orders/:id/backflush'") &&
    routesSource.includes("'production.work_order.backflush'") &&
    routesSource.includes('backflushWorkOrder(api.store'))
  const serviceSource = fs.readFileSync(path.join(PLUGIN, 'host/services/production.js'), 'utf8')
  const backflushSource = serviceSource.slice(serviceSource.indexOf('export function backflushWorkOrder'))
  expect('服务新增 backflushWorkOrder 并复用 issueWorkOrder',
    serviceSource.includes('export function backflushWorkOrder') &&
    backflushSource.includes('issueWorkOrder(store') &&
    backflushSource.includes('assertPeriodOpen'))

  // 服务端渲染冒烟：只打包页面，不写插件构建产物，确认列表与空状态仍可渲染
  const { build } = await import('esbuild')
  const ssrDir = path.join(HOME, 'ssr')
  fs.mkdirSync(ssrDir, { recursive: true })
  const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
  fs.writeFileSync(path.join(ssrDir, 'entry.jsx'), `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import WorkOrdersPage from '${clientDir}/pages/production/work-orders.jsx'
const context = {
  bootstrap: { company: { short_name: '启明精密' }, periods: [{ period: '${OPEN_PERIOD}', status: 'open' }] },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'work-orders', pageInfo: {}, navigate: () => {},
  currentPeriod: '${OPEN_PERIOD}', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
export function renderPage() {
  return renderToStaticMarkup(<ErpContext.Provider value={context}><WorkOrdersPage /></ErpContext.Provider>)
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
    __ERP_CONTEXT__: { page: 'work-orders', user: '张慧', org: '默认组织' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
  }
  global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
  const { createRequire } = await import('node:module')
  const nodeRequire = createRequire(path.join(PLUGIN, '..', '..', '..', 'package.json'))
  const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))
  const renderedPage = ssr.renderPage()
  expect('生产订单页可服务端渲染', renderedPage.includes('生产订单') && renderedPage.includes('新建生产订单'),
    String(renderedPage.length) + ' 字符')
  expect('渲染含页头、KPI 与工具栏', renderedPage.includes('新建生产订单') && renderedPage.includes('待完工数量') &&
    renderedPage.includes('搜索工单号'))
  delete global.window
  delete global.document

  server.closeAllConnections()
  server.close()
  // 关闭宿主插件实例（含第二个账套连接），再关闭直连实例，保证临时目录可整体删除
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
