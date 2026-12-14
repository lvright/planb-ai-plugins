#!/usr/bin/env node
/**
 * MRP 计划订单验收：临时账套内验证计划运行生成、幂等、字段口径、下达与状态机。
 *
 * 覆盖：初始空数据、来源候选、生成计划运行与计划订单行字段、与缺料分析结果逐字段一致性、
 * 同来源同基准日幂等、工单与采购申请回链、单行 / 批量下达、失败汇总、取消与运行状态推进、
 * 空缺料与非法来源拒绝、写权限 403、审计留痕、MRP 不产生凭证。
 * 全程只使用临时目录，不触碰本机账套；夹具只在这个临时库内补一个半成品与 BOM，用于覆盖自制（make）行。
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
const HOME = path.join(os.tmpdir(), 'planb-erp-verify-mrp-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const AS_OF = '2026-12-09'
const DELIVERY_DATE = '2026-12-20'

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

/** 汇总计划行计划量：生成响应与列表 summary 的口径核对共用。 */
function sumPlanned(rows) {
  return round((Array.isArray(rows) ? rows : []).reduce((sum, row) => round(sum + Number(row.planned_qty || 0)), 0))
}

async function main() {
  console.log('planb-erp MRP 计划订单验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  for (const file of ['host/services/mrp.js', 'host/api/routes-mrp.js', 'client/erp/pages/production/mrp-orders.jsx']) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  const schemaVersion = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
  expect('账套 schema 版本 ' + SCHEMA_VERSION, schemaVersion && String(schemaVersion.value) === String(SCHEMA_VERSION), schemaVersion ? String(schemaVersion.value) : '')
  expect('mrp_runs 与 mrp_orders 表已建', Boolean(one("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'mrp_runs'")) &&
    Boolean(one("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'mrp_orders'")))
  expect('初始没有计划运行与计划订单', Number(one('SELECT COUNT(*) AS n FROM mrp_runs').n) === 0 &&
    Number(one('SELECT COUNT(*) AS n FROM mrp_orders').n) === 0)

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
  apply(ctx, {})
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

  const emptyRuns = await call('GET', '/erp/api/production/mrp-runs')
  expect('初始计划运行列表为空', emptyRuns.status === 200 && emptyRuns.data.rows.length === 0 && emptyRuns.data.total === 0)
  const emptyOrders = await call('GET', '/erp/api/production/mrp-orders')
  expect('初始计划订单列表为空', emptyOrders.status === 200 && emptyOrders.data.rows.length === 0 && emptyOrders.data.total === 0)

  // 夹具：补一个半成品及其 BOM，并挂到 FG-CTRL-101 的 BOM 上，让净需求分析能产出自制（make）计划行
  const nowStamp = '2026-12-09 08:00:00'
  const mainWarehouse = one("SELECT id FROM warehouses WHERE code = 'WH-A'")
  const fixtureMaterialId = Number(run(`INSERT INTO materials (code, name, spec, category, unit, safety_stock, max_stock,
    purchase_price, sale_price, tax_rate, cost_method, default_warehouse_id, barcode, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ['SF-CTRL-01', '控制柜半成品', '半成品', '半成品', '套', 0, 0, 100, 150, 13, 'weighted', mainWarehouse.id, '6900000000001', 'active']).lastInsertRowid)
  const fixtureBomId = Number(run(`INSERT INTO boms (code, name, material_id, version, qty, status, cost, remark, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, ['BOM-SF-CTRL-01', '控制柜半成品 BOM', fixtureMaterialId, 'A', 1, 'active', 60, '', nowStamp]).lastInsertRowid)
  const aluminum = one("SELECT id FROM materials WHERE code = 'RM-AL-001'")
  run('INSERT INTO bom_lines (bom_id, material_id, qty, scrap_rate, unit_cost) VALUES (?, ?, ?, ?, ?)',
    [fixtureBomId, aluminum.id, 2, 0, 30])
  const controlCabinet = one("SELECT id FROM materials WHERE code = 'FG-CTRL-101'")
  const controlCabinetBom = one("SELECT id FROM boms WHERE material_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1", [controlCabinet.id])
  run('INSERT INTO bom_lines (bom_id, material_id, qty, scrap_rate, unit_cost) VALUES (?, ?, ?, ?, ?)',
    [controlCabinetBom.id, fixtureMaterialId, 1, 0, 100])
  expect('夹具：半成品与其 BOM 已挂到成品 BOM', fixtureMaterialId > 0 && fixtureBomId > 0 &&
    Number(one('SELECT COUNT(*) AS n FROM bom_lines WHERE bom_id = ? AND material_id = ?', [controlCabinetBom.id, fixtureMaterialId]).n) === 1)

  const sources = await call('GET', '/erp/api/production/shortage-sources?type=sales_order')
  expect('来源候选接口返回未完成销售订单', sources.status === 200 && Array.isArray(sources.data.rows) && sources.data.rows.length >= 3,
    '候选 ' + (sources.data && sources.data.rows ? sources.data.rows.length : 0) + ' 张')

  const customer = one('SELECT id FROM customers ORDER BY id LIMIT 1')
  const orderCreated = await call('POST', '/erp/api/sales/orders', {
    date: AS_OF,
    customer_id: customer.id,
    delivery_date: DELIVERY_DATE,
    salesman: '陈峰',
    remark: 'MRP 验收夹具订单',
    lines: [{ material_id: controlCabinet.id, qty: 200, price: 46000 }],
  })
  const orderId = orderCreated.data && orderCreated.data.row ? Number(orderCreated.data.row.id) : 0
  expect('夹具：销售订单创建为草稿', orderCreated.status === 200 && orderId > 0 &&
    orderCreated.data.row.status === 'draft', orderCreated.data && orderCreated.data.row ? orderCreated.data.row.number : '')

  const vouchersBefore = Number(one('SELECT COUNT(*) AS n FROM vouchers').n)
  const generated = await call('POST', '/erp/api/production/mrp-runs', {
    sourceType: 'sales_order', sourceId: orderId, asOf: AS_OF, multiLevel: true,
  })
  const runRow = generated.data ? generated.data.run : null
  const runOrders = generated.data && Array.isArray(generated.data.orders) ? generated.data.orders : []
  expect('生成 MRP 计划运行', generated.status === 200 && Boolean(runRow) && runOrders.length > 0,
    runRow ? runRow.number : (generated.data && generated.data.error))
  expect('运行编号 MRP-期间-流水', Boolean(runRow) && /^MRP-202612-\d{4}$/.test(runRow.number), runRow ? runRow.number : '')
  expect('运行状态待发布且非幂等复用', Boolean(runRow) && runRow.status === 'planned' && generated.data.reused === false)
  expect('运行回显来源与基准日', Boolean(runRow) && runRow.source_type === 'sales_order' &&
    Number(runRow.source_id) === orderId && runRow.source_number === orderCreated.data.row.number && runRow.as_of === AS_OF,
  runRow ? runRow.source_number + ' / ' + runRow.as_of : '')
  expect('计划运行产出自制与采购两类计划行', runOrders.some((row) => row.type === 'make') && runOrders.some((row) => row.type === 'buy'),
    '自制 ' + runOrders.filter((row) => row.type === 'make').length + ' 行，采购 ' + runOrders.filter((row) => row.type === 'buy').length + ' 行')
  expect('生成响应汇总与行一致', generated.data.summary.orders === runOrders.length &&
    generated.data.summary.make_orders === runOrders.filter((row) => row.type === 'make').length &&
    generated.data.summary.buy_orders === runOrders.filter((row) => row.type === 'buy').length &&
    Math.abs(generated.data.summary.planned_qty - sumPlanned(runOrders)) < 0.005,
  JSON.stringify(generated.data.summary))

  let fieldBad = 0
  let lineNoBad = 0
  const orderNumbers = new Set()
  runOrders.forEach((row, index) => {
    if (!/^MP-202612-\d{4}$/.test(String(row.number))) fieldBad += 1
    orderNumbers.add(String(row.number))
    if (Number(row.line_no) !== index + 1) lineNoBad += 1
    if (!['make', 'buy'].includes(row.type)) fieldBad += 1
    if (!(Number(row.required_qty) > 0)) fieldBad += 1
    if (!(Number(row.planned_qty) > 0)) fieldBad += 1
    if (Math.abs(Number(row.net_qty) - Number(row.planned_qty)) > 0.004) fieldBad += 1
    if (Math.abs(Number(row.net_qty) - Math.max(0, round(Number(row.required_qty) - Number(row.stock_qty) - Number(row.in_transit_qty)))) > 0.02) fieldBad += 1
    if (!row.material_code || !row.material_name) fieldBad += 1
    if (row.due_date !== DELIVERY_DATE) fieldBad += 1
    if (row.type === 'make' && (!row.bom_id || !row.bom_code)) fieldBad += 1
    if (row.type === 'buy' && row.bom_code) fieldBad += 1
    if (row.status !== 'planned') fieldBad += 1
  })
  expect('计划订单行字段完整且计划量 = 净需求', fieldBad === 0, '异常字段 ' + fieldBad + ' 个')
  expect('计划订单行号连续且编号唯一', lineNoBad === 0 && orderNumbers.size === runOrders.length,
    '行号异常 ' + lineNoBad + ' 行，编号 ' + orderNumbers.size + '/' + runOrders.length)

  const analysis = await call('POST', '/erp/api/production/shortage-analysis', {
    type: 'sales_order', ids: [orderId], multi_level: true, as_of: AS_OF,
  })
  const analysisRows = analysis.data && Array.isArray(analysis.data.rows) ? analysis.data.rows : []
  const analysisById = new Map(analysisRows.map((row) => [Number(row.material_id), row]))
  let mismatch = 0
  for (const row of runOrders) {
    const source = analysisById.get(Number(row.material_id))
    if (!source) { mismatch += 1; continue }
    if (Math.abs(Number(source.required_qty) - Number(row.required_qty)) > 0.004) mismatch += 1
    if (Math.abs(Number(source.stock_qty) - Number(row.stock_qty)) > 0.004) mismatch += 1
    if (Math.abs(Number(source.in_transit_qty) - Number(row.in_transit_qty)) > 0.004) mismatch += 1
    if (Math.abs(Number(source.net_requirement_qty) - Number(row.net_qty)) > 0.004) mismatch += 1
    if (Number(source.level) !== Number(row.level)) mismatch += 1
    if (String(source.due_date || '') !== String(row.due_date || '')) mismatch += 1
    if ((source.supply_type || '') !== row.type) mismatch += 1
  }
  expect('计划行与缺料分析结果逐字段一致', mismatch === 0 && analysisRows.length === runOrders.length,
    '不一致 ' + mismatch + ' 项，分析 ' + analysisRows.length + ' 行 / 计划 ' + runOrders.length + ' 行')

  const duplicate = await call('POST', '/erp/api/production/mrp-runs', {
    sourceType: 'sales_order', sourceId: orderId, asOf: AS_OF, multiLevel: true,
  })
  const runsAfterDuplicate = await call('GET', '/erp/api/production/mrp-runs')
  expect('同来源同基准日幂等返回既有运行', duplicate.status === 200 && duplicate.data.reused === true &&
    Number(duplicate.data.run.id) === Number(runRow.id) && duplicate.data.orders.length === runOrders.length)
  expect('幂等不新增计划运行', runsAfterDuplicate.data.total === 1, '运行总数 ' + runsAfterDuplicate.data.total)

  const omittedAsOf = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'sales_order', sourceId: orderId })
  expect('不传基准日时按来源单据日期推断并命中幂等', omittedAsOf.status === 200 && omittedAsOf.data.reused === true &&
    omittedAsOf.data.run.as_of === AS_OF, omittedAsOf.data && omittedAsOf.data.run ? omittedAsOf.data.run.as_of : '')
  const alternateAsOf = await call('POST', '/erp/api/production/mrp-runs', {
    sourceType: 'sales_order', sourceId: orderId, asOf: '2026-12-08', multiLevel: true,
  })
  expect('同来源不同基准日生成新的计划运行', alternateAsOf.status === 200 && alternateAsOf.data.reused === false &&
    Number(alternateAsOf.data.run.id) !== Number(runRow.id) && alternateAsOf.data.run.as_of === '2026-12-08',
  alternateAsOf.data && alternateAsOf.data.run ? alternateAsOf.data.run.number : '')

  const runListById = await call('GET', '/erp/api/production/mrp-runs?sourceId=' + orderId + '&status=planned')
  const listedRun = runListById.data && Array.isArray(runListById.data.rows)
    ? runListById.data.rows.find((row) => Number(row.id) === Number(runRow.id)) : null
  expect('计划运行按来源与状态筛选', runListById.status === 200 && runListById.data.total === 2 && Boolean(listedRun) &&
    listedRun.order_count === runOrders.length && listedRun.planned_count === runOrders.length,
  JSON.stringify(runListById.data.summary))
  const runListByQ = await call('GET', '/erp/api/production/mrp-runs?q=' + encodeURIComponent(runRow.number))
  expect('计划运行关键字检索', runListByQ.status === 200 && runListByQ.data.total === 1)
  const badRunStatus = await call('GET', '/erp/api/production/mrp-runs?status=unknown')
  expect('非法运行状态筛选被拒绝', badRunStatus.status === 400 && /状态/.test(badRunStatus.data.error))

  const ordersOfRun = await call('GET', '/erp/api/production/mrp-orders?runId=' + runRow.id)
  expect('计划订单按运行筛选', ordersOfRun.status === 200 && ordersOfRun.data.total === runOrders.length &&
    ordersOfRun.data.summary.orders === runOrders.length &&
    Math.abs(ordersOfRun.data.summary.planned_qty - sumPlanned(runOrders)) < 0.005)
  const makeRow = runOrders.find((row) => row.type === 'make')
  const buyRow = runOrders.find((row) => row.type === 'buy')
  const makeList = await call('GET', '/erp/api/production/mrp-orders?runId=' + runRow.id + '&type=make')
  expect('计划订单按类型筛选', makeList.status === 200 && makeList.data.rows.length === 1 &&
    makeList.data.rows[0].id === makeRow.id)
  const materialList = await call('GET', '/erp/api/production/mrp-orders?runId=' + runRow.id +
    '&q=' + encodeURIComponent(makeRow.material_code))
  expect('计划订单关键字检索物料编码', materialList.status === 200 && materialList.data.total >= 1 &&
    materialList.data.rows.some((row) => Number(row.id) === Number(makeRow.id)))
  const materialFilter = await call('GET', '/erp/api/production/mrp-orders?materialId=' + makeRow.material_id)
  expect('计划订单按物料筛选', materialFilter.status === 200 && materialFilter.data.total >= 1 &&
    materialFilter.data.rows.every((row) => Number(row.material_id) === Number(makeRow.material_id)),
  '物料行 ' + materialFilter.data.total)
  const badOrderStatus = await call('GET', '/erp/api/production/mrp-orders?status=unknown')
  expect('非法计划订单状态筛选被拒绝', badOrderStatus.status === 400 && /状态/.test(badOrderStatus.data.error))

  const releasedMake = await call('POST', '/erp/api/production/mrp-orders/' + makeRow.id + '/release', { warehouseId: 1 })
  const releasedMakeOrder = releasedMake.data ? releasedMake.data.order : null
  expect('自制计划订单下达生成生产工单', releasedMake.status === 200 && releasedMakeOrder && releasedMakeOrder.status === 'converted' &&
    releasedMakeOrder.work_order_id > 0 && releasedMake.data.doc.type === 'work_order' &&
    /^WO-202612-\d{4}$/.test(releasedMake.data.doc.number) && releasedMake.data.warehouse_id === 1,
  releasedMake.data && releasedMake.data.doc ? releasedMake.data.doc.number : (releasedMake.data && releasedMake.data.error))
  const workOrder = await call('GET', '/erp/api/production/work-orders/' + releasedMake.data.doc.id)
  expect('工单回链字段与计划订单一致', workOrder.status === 200 &&
    Number(workOrder.data.row.material_id) === Number(makeRow.material_id) &&
    Math.abs(Number(workOrder.data.row.qty) - Number(makeRow.planned_qty)) < 0.005 &&
    Number(workOrder.data.row.bom_id) === Number(makeRow.bom_id) &&
    workOrder.data.row.plan_end === makeRow.due_date && workOrder.data.row.status === 'planned',
  JSON.stringify({ qty: workOrder.data.row.qty, plan_end: workOrder.data.row.plan_end }))

  const releaseAgain = await call('POST', '/erp/api/production/mrp-orders/' + makeRow.id + '/release', {})
  expect('已转单计划订单不能重复下达', releaseAgain.status === 400 && /只有待发布/.test(releaseAgain.data.error))
  const cancelConverted = await call('POST', '/erp/api/production/mrp-orders/' + makeRow.id + '/cancel')
  expect('已转单计划订单不能取消', cancelConverted.status === 400 && /只有待发布/.test(cancelConverted.data.error))

  const releasedBuy = await call('POST', '/erp/api/production/mrp-orders/' + buyRow.id + '/release', {})
  const releasedBuyOrder = releasedBuy.data ? releasedBuy.data.order : null
  expect('采购计划订单下达生成采购申请', releasedBuy.status === 200 && releasedBuyOrder && releasedBuyOrder.status === 'converted' &&
    releasedBuyOrder.requisition_id > 0 && releasedBuy.data.doc.type === 'purchase_requisition' &&
    /^SQ-202612-\d{4}$/.test(releasedBuy.data.doc.number),
  releasedBuy.data && releasedBuy.data.doc ? releasedBuy.data.doc.number : (releasedBuy.data && releasedBuy.data.error))
  const requisition = await call('GET', '/erp/api/purchase/requisitions/' + releasedBuy.data.doc.id)
  const requisitionLine = requisition.data && Array.isArray(requisition.data.lines) ? requisition.data.lines[0] : null
  expect('采购申请回链物料、数量、需求日期', requisition.status === 200 && requisition.data.row.status === 'draft' &&
    requisitionLine && Number(requisitionLine.material_id) === Number(buyRow.material_id) &&
    Math.abs(Number(requisitionLine.qty) - Number(buyRow.planned_qty)) < 0.005 &&
    requisition.data.row.required_date === buyRow.due_date,
  requisition.data && requisition.data.row ? requisition.data.row.number + ' / ' + requisition.data.row.required_date : '')

  const remainingIds = runOrders.filter((row) => ![makeRow.id, buyRow.id].includes(row.id)).map((row) => row.id)
  const bulkOk = await call('POST', '/erp/api/production/mrp-orders/bulk-release', { ids: remainingIds })
  expect('批量下达剩余计划订单', bulkOk.status === 200 && bulkOk.data.processed === remainingIds.length &&
    bulkOk.data.converted.length === remainingIds.length && bulkOk.data.failed.length === 0,
  '下达 ' + (bulkOk.data ? bulkOk.data.converted.length : 0) + ' 张')
  const runAfterRelease = await call('GET', '/erp/api/production/mrp-runs?q=' + encodeURIComponent(runRow.number))
  expect('全部转单后运行状态推进为已转单', runAfterRelease.data.total === 1 &&
    runAfterRelease.data.rows[0].status === 'converted' &&
    runAfterRelease.data.rows[0].converted_count === runOrders.length &&
    runAfterRelease.data.rows[0].planned_count === 0)
  const bulkAgain = await call('POST', '/erp/api/production/mrp-orders/bulk-release', { ids: remainingIds })
  expect('批量下达重复行计入失败明细', bulkAgain.status === 200 && bulkAgain.data.converted.length === 0 &&
    bulkAgain.data.failed.length === remainingIds.length &&
    /只有待发布/.test(bulkAgain.data.failed[0].error))
  const releaseMissing = await call('POST', '/erp/api/production/mrp-orders/999999/release', {})
  expect('不存在的计划订单下达被拒绝', releaseMissing.status === 400 && /不存在/.test(releaseMissing.data.error))
  const bulkEmpty = await call('POST', '/erp/api/production/mrp-orders/bulk-release', { ids: [] })
  expect('批量下达空选择被拒绝', bulkEmpty.status === 400 && /至少/.test(bulkEmpty.data.error))

  const orderTwo = await call('POST', '/erp/api/sales/orders', {
    date: AS_OF, customer_id: customer.id, delivery_date: DELIVERY_DATE,
    salesman: '陈峰', remark: 'MRP 验收取消与部分转单',
    lines: [{ material_id: controlCabinet.id, qty: 200, price: 46000 }],
  })
  const orderTwoId = orderTwo.data && orderTwo.data.row ? Number(orderTwo.data.row.id) : 0
  const runTwoGenerated = await call('POST', '/erp/api/production/mrp-runs', {
    sourceType: 'sales_order', sourceId: orderTwoId, asOf: AS_OF, multiLevel: true,
  })
  const runTwo = runTwoGenerated.data ? runTwoGenerated.data.run : null
  const runTwoOrders = runTwoGenerated.data && Array.isArray(runTwoGenerated.data.orders) ? runTwoGenerated.data.orders : []
  expect('第二张销售订单生成计划运行', runTwoGenerated.status === 200 && runTwoOrders.length >= 3,
    runTwo ? runTwo.number + ' / ' + runTwoOrders.length + ' 行' : '')
  const cancelOne = await call('POST', '/erp/api/production/mrp-orders/' + runTwoOrders[0].id + '/cancel', {})
  expect('取消待发布计划订单', cancelOne.status === 200 && cancelOne.data.order.status === 'cancelled' &&
    cancelOne.data.run_status === 'planned')
  const cancelAgain = await call('POST', '/erp/api/production/mrp-orders/' + runTwoOrders[0].id + '/cancel', {})
  expect('已取消计划订单不能重复取消', cancelAgain.status === 400 && /只有待发布/.test(cancelAgain.data.error))
  const releaseCancelled = await call('POST', '/erp/api/production/mrp-orders/' + runTwoOrders[0].id + '/release', {})
  expect('已取消计划订单不能下达', releaseCancelled.status === 400 && /只有待发布/.test(releaseCancelled.data.error))
  await call('POST', '/erp/api/production/mrp-orders/' + runTwoOrders[1].id + '/release', {})
  for (const row of runTwoOrders.slice(2)) {
    await call('POST', '/erp/api/production/mrp-orders/' + row.id + '/cancel', {})
  }
  const runTwoAfter = await call('GET', '/erp/api/production/mrp-runs?sourceId=' + orderTwoId)
  expect('部分转单与部分取消后运行状态为部分转单', runTwoAfter.data.rows[0].status === 'partial' &&
    runTwoAfter.data.rows[0].converted_count === 1 &&
    runTwoAfter.data.rows[0].cancelled_count === runTwoOrders.length - 1 &&
    runTwoAfter.data.rows[0].planned_count === 0,
  JSON.stringify({ status: runTwoAfter.data.rows[0].status, converted: runTwoAfter.data.rows[0].converted_count, cancelled: runTwoAfter.data.rows[0].cancelled_count }))

  const workOrderSource = one("SELECT id FROM work_orders WHERE status = 'planned' ORDER BY id LIMIT 1")
  const runThreeGenerated = workOrderSource
    ? await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'work_order', sourceId: Number(workOrderSource.id), multiLevel: true })
    : null
  const runThree = runThreeGenerated && runThreeGenerated.data ? runThreeGenerated.data.run : null
  const runThreeOrders = runThreeGenerated && runThreeGenerated.data && Array.isArray(runThreeGenerated.data.orders)
    ? runThreeGenerated.data.orders : []
  expect('生产工单来源可生成计划运行', Boolean(runThree) && runThree.source_type === 'work_order' &&
    runThreeOrders.length > 0, runThree ? runThree.number + ' / ' + runThreeOrders.length + ' 行' : '')
  for (const row of runThreeOrders) {
    await call('POST', '/erp/api/production/mrp-orders/' + row.id + '/release', {})
  }
  const runThreeAfter = runThree ? await call('GET', '/erp/api/production/mrp-runs?sourceId=' +
    Number(workOrderSource.id) + '&sourceType=work_order') : null
  expect('工单来源运行全部转单后状态为已转单', Boolean(runThreeAfter) && runThreeAfter.data.rows[0].status === 'converted' &&
    runThreeAfter.data.rows[0].planned_count === 0,
  runThreeAfter && runThreeAfter.data.rows[0] ? '状态 ' + runThreeAfter.data.rows[0].status : '')

  const noShortageOrder = await call('POST', '/erp/api/sales/orders', {
    date: AS_OF, customer_id: customer.id, delivery_date: DELIVERY_DATE,
    salesman: '陈峰', remark: 'MRP 验收无缺料',
    lines: [{ material_id: controlCabinet.id, qty: 1, price: 46000 }],
  })
  const noShortageOrderId = noShortageOrder.data && noShortageOrder.data.row ? Number(noShortageOrder.data.row.id) : 0
  const runsBeforeEmpty = await call('GET', '/erp/api/production/mrp-runs')
  const emptyGenerate = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'sales_order', sourceId: noShortageOrderId, asOf: AS_OF })
  const runsAfterEmpty = await call('GET', '/erp/api/production/mrp-runs')
  expect('无缺料单据不生成空运行', emptyGenerate.status === 400 && /没有缺料/.test(emptyGenerate.data.error) &&
    runsAfterEmpty.data.total === runsBeforeEmpty.data.total)
  const badSourceType = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'unknown', sourceId: orderId })
  expect('非法来源类型被拒绝', badSourceType.status === 400 && /来源类型/.test(badSourceType.data.error))
  const missingSource = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'sales_order' })
  expect('未选择来源单据被拒绝', missingSource.status === 400 && /来源单据/.test(missingSource.data.error))
  const ghostSource = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'sales_order', sourceId: 999999 })
  expect('不存在的来源单据被拒绝', ghostSource.status === 400 && /销售订单不存在/.test(ghostSource.data.error))
  const badAsOf = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'sales_order', sourceId: orderTwoId, asOf: '2026-13-40' })
  expect('非法分析基准日被拒绝', badAsOf.status === 400 && /日期/.test(badAsOf.data.error))

  const vouchersAfter = Number(one('SELECT COUNT(*) AS n FROM vouchers').n)
  expect('MRP 生成与下达不产生凭证', vouchersAfter === vouchersBefore, vouchersBefore + ' → ' + vouchersAfter)
  const mrpWorkOrders = all("SELECT status FROM work_orders WHERE remark LIKE 'MRP 计划订单%'")
  const mrpRequisitions = all("SELECT status FROM purchase_requisitions WHERE remark LIKE 'MRP 计划订单%'")
  expect('MRP 生成的工单与采购申请均为草稿', mrpWorkOrders.length > 0 && mrpWorkOrders.every((row) => row.status === 'planned') &&
    mrpRequisitions.length > 0 && mrpRequisitions.every((row) => row.status === 'draft'),
  '工单 ' + mrpWorkOrders.length + ' 张，采购申请 ' + mrpRequisitions.length + ' 张')
  const unbalanced = one(`SELECT COUNT(*) AS n FROM (
    SELECT v.id, ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c
    FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id
    WHERE v.status = 'posted' GROUP BY v.id HAVING ABS(d - c) > 0.004)`)
  expect('验收后已过账凭证仍全部借贷平衡', Number(unbalanced.n) === 0, '不平衡 ' + unbalanced.n + ' 张')

  const auditRows = all("SELECT action, COUNT(*) AS n FROM audit_logs WHERE action LIKE 'mrp.%' GROUP BY action")
  const auditMap = new Map(auditRows.map((row) => [row.action, Number(row.n)]))
  expect('MRP 写操作均写入审计', Number(auditMap.get('mrp.run.create') || 0) >= 3 &&
    Number(auditMap.get('mrp.order.release') || 0) >= 2 &&
    Number(auditMap.get('mrp.order.bulk_release') || 0) >= 1 &&
    Number(auditMap.get('mrp.order.cancel') || 0) >= 1,
  JSON.stringify(Array.from(auditMap.entries())))

  // 客户端页面：源码级检查接口调用与文案，再用 esbuild 打包页面做服务端渲染冒烟（不写插件构建产物）
  const pageFile = path.join(PLUGIN, 'client/erp/pages/production/mrp-orders.jsx')
  const pageSource = fs.readFileSync(pageFile, 'utf8')
  expect('页面接入生成、列表与批量下达接口', pageSource.includes("api.post('/production/mrp-runs'") &&
    pageSource.includes("'/production/mrp-orders'") && pageSource.includes("'/production/mrp-orders/bulk-release'") &&
    pageSource.includes('/release') && pageSource.includes('/cancel'))
  expect('页面含筛选、状态页签与空错载三态', pageSource.includes('RUN_STATUS_TABS') && pageSource.includes('ORDER_STATUS_TABS') &&
    pageSource.includes('ErrorBlock') && pageSource.includes('emptyTitle') && pageSource.includes('loading={'))
  const shortageSource = fs.readFileSync(path.join(PLUGIN, 'client/erp/pages/production/shortage-analysis.jsx'), 'utf8')
  expect('缺料分析页提供 MRP 计划入口', shortageSource.includes("navigate('mrp-orders')"))
  const { build } = await import('esbuild')
  const ssrDir = path.join(HOME, 'ssr')
  fs.mkdirSync(ssrDir, { recursive: true })
  const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
  fs.writeFileSync(path.join(ssrDir, 'entry.jsx'), `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import MrpOrdersPage from '${clientDir}/pages/production/mrp-orders.jsx'
const context = {
  bootstrap: { company: { short_name: '启明精密' }, periods: [{ period: '2026-12', status: 'open' }] },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'mrp-orders', pageInfo: {}, navigate: () => {},
  currentPeriod: '2026-12', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
export function renderPage() {
  return renderToStaticMarkup(<ErpContext.Provider value={context}><MrpOrdersPage /></ErpContext.Provider>)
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
    __ERP_CONTEXT__: { page: 'mrp-orders', user: '张慧', org: '默认组织' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
  }
  global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
  const { createRequire } = await import('node:module')
  const nodeRequire = createRequire(path.join(PLUGIN, '..', '..', '..', 'package.json'))
  const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))
  const renderedPage = ssr.renderPage()
  expect('MRP 计划订单页可服务端渲染', renderedPage.includes('MRP 计划订单') && renderedPage.includes('生成 MRP 计划') &&
    renderedPage.includes('销售订单') && renderedPage.includes('计划量 = 净需求'), String(renderedPage.length) + ' 字符')
  expect('页面渲染含运行与计划订单空状态与批量下达', renderedPage.includes('批量下达') &&
    renderedPage.includes('计划运行') && renderedPage.includes('计划订单'))
  delete global.window
  delete global.document

  const cashier = one("SELECT id FROM users WHERE role = 'cashier' AND status = 'active' ORDER BY id LIMIT 1")
  const admin = one("SELECT id FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
  if (cashier && admin) {
    store.setCurrentUser(Number(cashier.id))
    const denied = await call('POST', '/erp/api/production/mrp-runs', { sourceType: 'sales_order', sourceId: orderId, asOf: AS_OF })
    expect('出纳无业务写权限：生成计划返回 403', denied.status === 403 && /权限/.test(denied.data.error), String(denied.status))
    const deniedRelease = await call('POST', '/erp/api/production/mrp-orders/' + makeRow.id + '/release', {})
    expect('出纳无业务写权限：下达计划返回 403', deniedRelease.status === 403)
    const readAllowed = await call('GET', '/erp/api/production/mrp-runs')
    expect('只读查询不受写权限限制', readAllowed.status === 200 && Array.isArray(readAllowed.data.rows))
    store.setCurrentUser(Number(admin.id))
  } else {
    fail('权限验收：缺少出纳或管理员账号')
  }

  const finalRuns = await call('GET', '/erp/api/production/mrp-runs?page=1&pageSize=2')
  expect('计划运行列表分页', finalRuns.status === 200 && finalRuns.data.page === 1 && finalRuns.data.pageSize === 2 &&
    finalRuns.data.rows.length <= 2 && finalRuns.data.total >= 3, '总数 ' + finalRuns.data.total)
  const finalOrders = await call('GET', '/erp/api/production/mrp-orders?page=1&pageSize=3')
  expect('计划订单列表分页', finalOrders.status === 200 && finalOrders.data.pageSize === 3 &&
    finalOrders.data.rows.length === 3 && finalOrders.data.total >= 5)
  const runStatusStats = all('SELECT status, COUNT(*) AS n FROM mrp_runs GROUP BY status')
  const convertedRuns = runStatusStats.find((row) => row.status === 'converted')
  const partialRuns = runStatusStats.find((row) => row.status === 'partial')
  expect('计划运行状态覆盖已转单与部分转单', Boolean(convertedRuns) && Boolean(partialRuns),
    runStatusStats.map((row) => row.status + ':' + row.n).join(','))

  // 回环端口有 fetch keep-alive 连接，先断开全部连接再关闭，避免脚本挂在不等待的回调上
  server.closeAllConnections()
  server.close()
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
  process.exitCode = 1
})