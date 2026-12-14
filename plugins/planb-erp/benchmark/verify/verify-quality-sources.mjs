#!/usr/bin/env node
/**
 * planb-erp 质量检验来源重构验收：采购订单下推来料检验、生产订单下推生产检验、
 * 首件 / 巡检检验类型，以及销售订单生成入口移除。
 *
 * 覆盖：销售订单生成接口与来源新建移除、历史销售订单来源读取兼容；
 * 采购订单批量 / 单行生成，默认待检数量与指定数量，行归属 / 重复 / 期间 / 类型校验，
 * 来源单号显示与不回写不存在列；生产订单多张批量 / 单张生成，过程 / 成品 /
 * 首件 / 巡检类型，单张工单多工序 / 多物料批量，工单检验状态回写与完成回写；
 * 检验类型下拉、列表筛选、详情与打印；检验标准新类型；写权限 403 与页面 SSR。
 * 只使用临时目录与临时账套。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-quality-sources-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const INSPECTIONS_PAGE = path.join('client', 'erp', 'pages', 'production', 'inspections.jsx')
const STANDARDS_PAGE = path.join('client', 'erp', 'pages', 'production', 'quality-standards.jsx')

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
  const number = Number(value)
  return Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) / 100 : 0
}

async function main() {
  console.log('planb-erp 质量检验来源重构验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'))
  expect('插件清单', manifest.id === 'planb-erp' && Boolean(manifest.host) && Boolean(manifest.client))
  const checkedFiles = ['host/services/quality.js', 'host/api/routes-production.js', INSPECTIONS_PAGE, STANDARDS_PAGE,
    path.join('benchmark', 'verify', 'verify-quality-sources.mjs')]
  for (const file of checkedFiles) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const quality = await import(path.join(PLUGIN, 'host/services/quality.js'))

  const columnsOf = (table) => {
    try {
      return all('SELECT name FROM pragma_table_info(?)', [table]).map((row) => row.name)
    } catch {
      return []
    }
  }

  let server = null
  try {
    // 来源与类型：采购订单 / 生产订单下推接口存在，销售订单生成接口已移除
    expect('质量服务提供采购订单下推接口', typeof quality.createInspectionsFromPurchaseOrder === 'function')
    expect('质量服务提供生产订单下推接口', typeof quality.createInspectionsFromWorkOrder === 'function')
    expect('质量服务移除销售订单下推接口', quality.createInspectionsFromSalesOrder === undefined)
    expect('采购订单没有检验状态列（不回写不存在列）', !columnsOf('purchase_orders').includes('inspection_status'),
      columnsOf('purchase_orders').join(','))
    expect('生产订单保留检验状态列（继续回写）', columnsOf('work_orders').includes('inspection_status'))

    const { createApi } = await import(path.join(PLUGIN, 'host/api/router.js'))
    const api = createApi({ store, ctx: { dir: PLUGIN_DIR, logger } })
    server = http.createServer((req, res) => { void api(req, res) })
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

    // 销售订单生成接口与来源新建：路由 404、手工新建拒绝 sales_order，历史记录仍可读取
    const salesRoute = await call('POST', '/erp/api/quality/inspections/from-sales-order', {
      order_id: 1, mode: 'single', line_id: 1, type: 'outgoing',
    })
    expect('销售订单生成路由已移除（404）', salesRoute.status === 404,
      String(salesRoute.status) + ' ' + (salesRoute.data && salesRoute.data.error))
    const manualSales = await call('POST', '/erp/api/quality/inspections', {
      type: 'incoming', date: '2026-12-09', qty: 1, source_type: 'sales_order', source_id: 1,
    })
    expect('手工新建检验单拒绝销售订单来源',
      manualSales.status === 400 && /来源类型只能是采购订单、采购入库或生产订单/.test(manualSales.data.error),
      manualSales.data && manualSales.data.error)

    const salesOrder = one("SELECT * FROM sales_orders WHERE status <> 'cancelled' ORDER BY id LIMIT 1")
    expect('存在销售订单用于历史来源读取', Boolean(salesOrder), salesOrder ? salesOrder.number : '缺少销售订单')
    let legacyInspectionId = 0
    if (salesOrder) {
      legacyInspectionId = Number(db.prepare('INSERT INTO quality_inspections (number, date, period, type, source_type, source_id, ' +
        'material_id, qty, qualified_qty, unqualified_qty, result, inspector, status, remark, created_at) ' +
        "VALUES ('OQC-HIST-9001', '2026-12-08', '2026-12', 'outgoing', 'sales_order', ?, NULL, 6, 6, 0, 'pass', '吴芳', 'completed', '', '')")
        .run(salesOrder.id).lastInsertRowid)
    }
    const legacyList = await call('GET', '/erp/api/quality/inspections?sourceType=sales_order&sourceId=' + (salesOrder ? salesOrder.id : 0))
    const legacyRow = legacyList.status === 200 && Array.isArray(legacyList.data.rows)
      ? legacyList.data.rows.find((row) => Number(row.id) === legacyInspectionId) : null
    expect('历史销售订单来源检验单可读取',
      Boolean(legacyRow) && legacyRow.source_type === 'sales_order' && legacyRow.source_type_label === '销售订单' &&
      legacyRow.source_number === salesOrder.number, JSON.stringify({ rows: legacyList.data && legacyList.data.rows && legacyList.data.rows.length }))
    const legacyKeyword = await call('GET', '/erp/api/quality/inspections?q=' + encodeURIComponent(salesOrder.number))
    expect('关键字仍可匹配历史销售订单号',
      legacyKeyword.status === 200 && legacyKeyword.data.rows.some((row) => Number(row.id) === legacyInspectionId))
    if (legacyInspectionId) {
      const legacyDetail = await call('GET', '/erp/api/quality/inspections/' + legacyInspectionId)
      expect('历史销售订单来源详情可读取',
        legacyDetail.status === 200 && legacyDetail.data.row.source_type_label === '销售订单' &&
        legacyDetail.data.source && legacyDetail.data.source.source_number === salesOrder.number)
    }

    // 采购订单生成来料检验：种子订单两行做批量
    const poRow = one("SELECT o.* FROM purchase_orders o WHERE o.status = 'confirmed' " +
      'AND (SELECT COUNT(*) FROM purchase_order_lines l WHERE l.order_id = o.id) >= 2 ORDER BY o.id LIMIT 1')
    const poLines = poRow ? all('SELECT * FROM purchase_order_lines WHERE order_id = ? ORDER BY id', [poRow.id]) : []
    expect('存在多行采购订单用于批量生成', Boolean(poRow), poRow ? poRow.number : '缺少采购订单')
    const batchPurchase = poRow ? await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id,
      mode: 'batch',
      type: 'incoming',
      date: '2026-12-09',
      inspector: '吴芳',
      lineIds: poLines.map((line) => line.id),
    }) : { status: 0, data: null }
    expect('采购订单批量生成返回 200', batchPurchase.status === 200 && batchPurchase.data && batchPurchase.data.ok,
      String(batchPurchase.status) + ' ' + (batchPurchase.data && batchPurchase.data.error))
    const purchaseBatch = (batchPurchase.data && batchPurchase.data.ok) ? batchPurchase.data : {}
    expect('批量按订单行各生成一张',
      purchaseBatch.mode === 'batch' && purchaseBatch.count === 2 && Array.isArray(purchaseBatch.rows) &&
      purchaseBatch.rows.length === 2 && purchaseBatch.numbers.length === 2 &&
      /^IQC-\d{6}-\d{4}$/.test(purchaseBatch.numbers[0] || '') && purchaseBatch.numbers[0] !== purchaseBatch.numbers[1],
      JSON.stringify(purchaseBatch.numbers))
    expect('待检数量默认取订单行数量且合计一致',
      purchaseBatch.rows && round(purchaseBatch.rows[0].qty) === round(poLines[0].qty) &&
      round(purchaseBatch.rows[1].qty) === round(poLines[1].qty) &&
      round(purchaseBatch.total_qty) === round(Number(poLines[0].qty) + Number(poLines[1].qty)),
      JSON.stringify(purchaseBatch.rows && purchaseBatch.rows.map((row) => row.qty)))
    expect('来源映射为采购订单并带单号',
      purchaseBatch.source && purchaseBatch.source.source_type === 'purchase_order' &&
      purchaseBatch.source.source_type_label === '采购订单' && purchaseBatch.source.source_number === poRow.number,
      JSON.stringify(purchaseBatch.source))
    expect('采购订单没有检验状态列时不回写来源状态',
      purchaseBatch.source && purchaseBatch.source.inspection_status === 'none' &&
      !Object.prototype.hasOwnProperty.call(purchaseBatch, 'source_status'),
      JSON.stringify(purchaseBatch.source))
    expect('采购订单批量自动匹配启用来料检验标准',
      purchaseBatch.matched_standard_count === 2 && purchaseBatch.unmatched_standard_count === 0 &&
      purchaseBatch.rows.every((row) => Number(row.standard_id) > 0 && row.standard_code === 'QS-0001'),
      JSON.stringify({ codes: purchaseBatch.rows && purchaseBatch.rows.map((row) => row.standard_code), matched: purchaseBatch.matched_standard_count }))
    expect('采购订单生成的检验单为来料草稿并回填来源',
      purchaseBatch.type === 'incoming' && purchaseBatch.type_label === '来料检验' &&
      purchaseBatch.rows.every((row) => row.status === 'draft' && row.result === 'pending' &&
        row.type === 'incoming' && row.source_type === 'purchase_order' &&
        Number(row.source_id) === Number(poRow.id) && row.source_number === poRow.number &&
        row.source_type_label === '采购订单'))
    const purchaseIds = purchaseBatch.rows ? purchaseBatch.rows.map((row) => Number(row.id)) : []

    const purchaseList = await call('GET', '/erp/api/quality/inspections?sourceType=purchase_order&sourceId=' + poRow.id + '&pageSize=20')
    expect('列表按采购订单来源过滤并显示订单号',
      purchaseList.status === 200 && purchaseList.data.rows.length === 2 &&
      purchaseList.data.rows.every((row) => row.source_type === 'purchase_order' && row.source_number === poRow.number &&
        row.source_type_label === '采购订单'),
      JSON.stringify({ status: purchaseList.status, rows: purchaseList.data && purchaseList.data.rows && purchaseList.data.rows.length }))
    const purchaseKeyword = await call('GET', '/erp/api/quality/inspections?q=' + encodeURIComponent(poRow.number))
    expect('关键字可匹配采购订单号', purchaseKeyword.status === 200 && purchaseKeyword.data.rows.length >= 2,
      String(purchaseKeyword.data && purchaseKeyword.data.rows && purchaseKeyword.data.rows.length))
    const purchaseDetail = purchaseIds.length ? await call('GET', '/erp/api/quality/inspections/' + purchaseIds[0]) : { data: null }
    expect('来料检验详情返回采购订单来源与标准',
      purchaseDetail.data && purchaseDetail.data.row.source_type_label === '采购订单' &&
      purchaseDetail.data.row.source_number === poRow.number &&
      purchaseDetail.data.source && purchaseDetail.data.source.source_number === poRow.number &&
      purchaseDetail.data.standard && purchaseDetail.data.standard.code === 'QS-0001' &&
      Array.isArray(purchaseDetail.data.row.defect_items))
    expect('来料检验详情来源检验状态为未报检且不报错',
      purchaseDetail.data && purchaseDetail.data.row.source_inspection_status === 'none' &&
      purchaseDetail.data.row.source_inspection_status_label === '未报检')

    // 采购订单类型 / 方式 / 期间 / 行归属 / 重复校验
    const poBadType = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'batch', type: 'process', lineIds: [poLines[0].id],
    })
    expect('采购订单只能生成来料检验',
      poBadType.status === 400 && /采购订单只能生成来料检验/.test(poBadType.data.error), poBadType.data && poBadType.data.error)
    const poBadMode = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'all', lineIds: [poLines[0].id],
    })
    expect('生成方式只能是批量或单行（采购订单）',
      poBadMode.status === 400 && /生成方式只能是批量或单行/.test(poBadMode.data.error), poBadMode.data && poBadMode.data.error)
    const poClosedPeriod = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'batch', date: '2026-11-15', type: 'incoming', lineIds: [poLines[0].id],
    })
    expect('已结账期间不能生成来料检验',
      poClosedPeriod.status === 400 && /已结账/.test(poClosedPeriod.data.error), poClosedPeriod.data && poClosedPeriod.data.error)
    const poBadDate = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'batch', date: '2026/12/09', type: 'incoming', lineIds: [poLines[0].id],
    })
    expect('检验日期格式校验（采购订单）',
      poBadDate.status === 400 && /日期格式/.test(poBadDate.data.error), poBadDate.data && poBadDate.data.error)
    const poDuplicate = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'batch', type: 'incoming', lineIds: [poLines[0].id],
    })
    expect('同一采购订单已有未完成检验单时拒绝重复生成',
      poDuplicate.status === 400 && /已有未完成的来料检验单/.test(poDuplicate.data.error), poDuplicate.data && poDuplicate.data.error)
    const poDuplicateLine = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'batch', type: 'incoming', lineIds: [poLines[0].id, poLines[0].id],
    })
    expect('批量勾选重复采购订单行被拒绝',
      poDuplicateLine.status === 400 && /明细行重复/.test(poDuplicateLine.data.error), poDuplicateLine.data && poDuplicateLine.data.error)
    const otherPo = one('SELECT o.* FROM purchase_orders o WHERE o.id <> ? ORDER BY o.id LIMIT 1', [poRow.id])
    const otherPoLines = otherPo ? all('SELECT * FROM purchase_order_lines WHERE order_id = ? ORDER BY id', [otherPo.id]) : []
    const poWrongLine = otherPoLines.length ? await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'single', type: 'incoming', lineIds: [otherPoLines[0].id],
    }) : { status: 0, data: null }
    expect('采购订单行不属于当前订单被拒绝',
      poWrongLine.status === 400 && /不属于当前订单/.test(poWrongLine.data.error), poWrongLine.data && poWrongLine.data.error)
    const poMissingOrder = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: 99999999, mode: 'single', type: 'incoming', lineId: 1,
    })
    expect('采购订单不存在被拒绝',
      poMissingOrder.status === 400 && /采购订单不存在/.test(poMissingOrder.data.error), poMissingOrder.data && poMissingOrder.data.error)

    // 自定义采购订单：覆盖默认 / 指定数量、小数量、空行、关闭状态
    const materialRow = one('SELECT id FROM materials ORDER BY id LIMIT 1')
    const supplierRow = one('SELECT id FROM suppliers ORDER BY id LIMIT 1')
    const makePurchaseOrder = (number, qtyList, status) => {
      const orderId = Number(db.prepare("INSERT INTO purchase_orders (number, date, period, supplier_id, amount, tax_amount, " +
        "total, status, created_at, updated_at) VALUES (?, '2026-12-09', '2026-12', ?, 0, 0, 0, ?, '', '')")
        .run(number, supplierRow ? Number(supplierRow.id) : 1, status || 'confirmed').lastInsertRowid)
      const lineIds = []
      for (const qty of qtyList) {
        lineIds.push(Number(db.prepare('INSERT INTO purchase_order_lines (order_id, material_id, qty, price, tax_rate, ' +
          "amount, tax_amount, total, remark) VALUES (?, ?, ?, 10, 13, 0, 0, 0, '')")
          .run(orderId, materialRow ? Number(materialRow.id) : 1, qty).lastInsertRowid))
      }
      return { orderId, lineIds }
    }

    const allLinesOrder = makePurchaseOrder('CG-QS-9001', [10, 20], 'confirmed')
    const allLines = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: allLinesOrder.orderId, mode: 'batch', type: 'incoming', date: '2026-12-09',
    })
    expect('批量模式未指定行时按全部订单行生成',
      allLines.status === 200 && allLines.data.count === 2 &&
      round(allLines.data.rows[0].qty) === 10 && round(allLines.data.rows[1].qty) === 20,
      allLines.data && String(allLines.status))
    const qtyOrder = makePurchaseOrder('CG-QS-9002', [5], 'confirmed')
    const zeroQty = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: qtyOrder.orderId, mode: 'single', type: 'incoming', lines: [{ line_id: qtyOrder.lineIds[0], qty: 0 }],
    })
    expect('待检数量为零被拒绝',
      zeroQty.status === 400 && /待检数量必须大于零/.test(zeroQty.data.error), zeroQty.data && zeroQty.data.error)
    const negativeQty = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: qtyOrder.orderId, mode: 'single', type: 'incoming', lines: [{ line_id: qtyOrder.lineIds[0], qty: -3 }],
    })
    expect('待检数量为负数被拒绝',
      negativeQty.status === 400 && /待检数量必须大于零/.test(negativeQty.data.error), negativeQty.data && negativeQty.data.error)
    const decimalQty = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: qtyOrder.orderId, mode: 'single', type: 'incoming', lines: [{ line_id: qtyOrder.lineIds[0], qty: 2.5 }],
    })
    expect('指定小数待检数量按两位小数保存',
      decimalQty.status === 200 && decimalQty.data.count === 1 && round(decimalQty.data.rows[0].qty) === 2.5,
      String(decimalQty.data && decimalQty.data.rows && decimalQty.data.rows[0] && decimalQty.data.rows[0].qty))
    const bodyQtyOrder = makePurchaseOrder('CG-QS-9005', [7], 'confirmed')
    const bodyQty = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: bodyQtyOrder.orderId, mode: 'single', lineId: bodyQtyOrder.lineIds[0], qty: 4.5, type: 'incoming', date: '2026-12-09',
    })
    expect('单行模式可用 body.qty 覆盖待检数量',
      bodyQty.status === 200 && bodyQty.data.mode === 'single' && round(bodyQty.data.rows[0].qty) === 4.5,
      String(bodyQty.data && bodyQty.data.rows && bodyQty.data.rows[0] && bodyQty.data.rows[0].qty))
    const emptyPo = makePurchaseOrder('CG-QS-9003', [], 'confirmed')
    const emptyLines = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: emptyPo.orderId, mode: 'batch', type: 'incoming',
    })
    expect('没有明细行的采购订单被拒绝',
      emptyLines.status === 400 && /没有明细行/.test(emptyLines.data.error), emptyLines.data && emptyLines.data.error)
    const closedPo = makePurchaseOrder('CG-QS-9004', [5], 'closed')
    const closedOrder = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: closedPo.orderId, mode: 'single', type: 'incoming', lineId: closedPo.lineIds[0],
    })
    expect('已关闭的采购订单不能生成检验单',
      closedOrder.status === 400 && /已关闭/.test(closedOrder.data.error), closedOrder.data && closedOrder.data.error)

    // 完成采购订单来料检验：不回写不存在的列，完成后可重新生成
    const purchaseCompleted = purchaseIds.length ? await call('POST', '/erp/api/quality/inspections/' + purchaseIds[0] + '/complete', {
      qualified_qty: Number(poLines[0].qty), unqualified_qty: 0, result: 'pass', inspector: '吴芳',
    }) : { status: 0, data: null }
    expect('采购订单来料检验可完成', purchaseCompleted.status === 200 && purchaseCompleted.data.ok, String(purchaseCompleted.status))
    expect('完成检验不回写采购订单不存在的状态列',
      purchaseCompleted.data && purchaseCompleted.data.source === null &&
      !columnsOf('purchase_orders').includes('inspection_status'))
    if (purchaseIds.length > 1) {
      const secondComplete = await call('POST', '/erp/api/quality/inspections/' + purchaseIds[1] + '/complete', {
        qualified_qty: Number(poLines[1].qty), unqualified_qty: 0, result: 'pass',
      })
      expect('采购订单第二张来料检验可完成', secondComplete.status === 200 && secondComplete.data.ok, String(secondComplete.status))
    }
    const regeneratedPurchase = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
      orderId: poRow.id, mode: 'batch', type: 'incoming', date: '2026-12-09', lineIds: poLines.map((line) => line.id),
    })
    expect('采购订单检验全部完成后可重新生成',
      regeneratedPurchase.status === 200 && regeneratedPurchase.data.count === 2, String(regeneratedPurchase.status))

    const poSourceWritten = one('SELECT COUNT(*) AS n FROM quality_inspections WHERE source_type = ?', ['purchase_order'])
    expect('采购订单来源检验单已落库', Number(poSourceWritten.n) >= 4, String(poSourceWritten.n))

    // 生产订单生成生产检验：多张工单批量
    const woA = one("SELECT * FROM work_orders WHERE number = 'WO-202612-0001'")
    const woB = one("SELECT * FROM work_orders WHERE number = 'WO-202612-0002'")
    const woC = one("SELECT * FROM work_orders WHERE number = 'WO-202612-0003'")
    expect('存在多张生产订单用于批量生成', Boolean(woA) && Boolean(woB) && Boolean(woC),
      JSON.stringify({ a: woA && woA.number, b: woB && woB.number, c: woC && woC.number }))
    const batchWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      mode: 'batch', workOrderIds: [woA.id, woB.id], type: 'process', date: '2026-12-09', inspector: '吴芳',
    })
    expect('生产订单批量生成返回 200', batchWork.status === 200 && batchWork.data && batchWork.data.ok,
      String(batchWork.status) + ' ' + (batchWork.data && batchWork.data.error))
    const workBatch = (batchWork.data && batchWork.data.ok) ? batchWork.data : {}
    expect('批量按工单各生成一张（多张生产订单）',
      workBatch.mode === 'batch' && workBatch.count === 2 && workBatch.rows.length === 2 &&
      /^IPQC-\d{6}-\d{4}$/.test(workBatch.numbers[0] || '') && workBatch.numbers[0] !== workBatch.numbers[1],
      JSON.stringify(workBatch.numbers))
    expect('生产订单默认待检数量取工单计划数量',
      round(workBatch.rows[0].qty) === round(woA.qty) && round(workBatch.rows[1].qty) === round(woB.qty) &&
      round(workBatch.total_qty) === round(Number(woA.qty) + Number(woB.qty)),
      JSON.stringify(workBatch.rows && workBatch.rows.map((row) => row.qty)))
    expect('生产订单来源类型与单号正确',
      workBatch.type === 'process' && workBatch.type_label === '过程检验' &&
      workBatch.sources.length === 2 &&
      workBatch.sources.every((source) => source.source_type === 'work_order' && source.source_type_label === '生产订单') &&
      workBatch.rows.every((row) => row.source_type === 'work_order' && row.status === 'draft' && row.result === 'pending'),
      JSON.stringify(workBatch.sources))
    expect('生产订单生成后来源检验状态置为待检',
      workBatch.sources.every((source) => source.inspection_status === 'pending' && source.inspection_status_label === '待检'))
    expect('生产订单工单检验状态已回写待检',
      one('SELECT inspection_status FROM work_orders WHERE id = ?', [woA.id]).inspection_status === 'pending' &&
      one('SELECT inspection_status FROM work_orders WHERE id = ?', [woB.id]).inspection_status === 'pending')
    const processIds = workBatch.rows ? workBatch.rows.map((row) => Number(row.id)) : []

    const workDuplicate = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      mode: 'batch', workOrderIds: [woA.id], type: 'process', date: '2026-12-09',
    })
    expect('同一生产订单同一类型已有未完成检验单时拒绝重复生成',
      workDuplicate.status === 400 && /已有未完成的过程检验单/.test(workDuplicate.data.error),
      workDuplicate.data && workDuplicate.data.error)
    const workList = await call('GET', '/erp/api/quality/inspections?sourceType=work_order&sourceId=' + woA.id + '&pageSize=20')
    expect('列表按生产订单来源过滤并显示订单号',
      workList.status === 200 && workList.data.rows.length === 1 &&
      workList.data.rows[0].source_number === woA.number && workList.data.rows[0].source_type_label === '生产订单',
      JSON.stringify(workList.data && workList.data.rows && workList.data.rows.length))

    const processCompleted = processIds.length ? await call('POST', '/erp/api/quality/inspections/' + processIds[0] + '/complete', {
      qualified_qty: Number(woA.qty), unqualified_qty: 0, result: 'pass', inspector: '吴芳',
    }) : { status: 0, data: null }
    expect('生产订单过程检验可完成', processCompleted.status === 200 && processCompleted.data.ok, String(processCompleted.status))
    expect('完成检验后生产订单检验状态回写已合格',
      one('SELECT inspection_status FROM work_orders WHERE id = ?', [woA.id]).inspection_status === 'passed')

    const singleFinal = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woB.id, mode: 'single', type: 'final', date: '2026-12-09', inspector: '吴芳',
    })
    expect('生产订单单张生成成品检验',
      singleFinal.status === 200 && singleFinal.data.mode === 'single' && singleFinal.data.count === 1 &&
      singleFinal.data.type_label === '成品检验' && round(singleFinal.data.rows[0].qty) === round(woB.qty) &&
      singleFinal.data.source.source_number === woB.number && singleFinal.data.source.inspection_status === 'pending',
      String(singleFinal.status) + ' ' + JSON.stringify(singleFinal.data && singleFinal.data.numbers))
    const finalId = singleFinal.data && singleFinal.data.rows ? Number(singleFinal.data.rows[0].id) : 0

    // 检验标准新增首件 / 巡检类型：标准类型下拉与匹配
    const faiStandardCreate = await call('POST', '/erp/api/quality/standards', {
      name: '首件检验标准', type: 'first_article', sample_size: 5, aql: 0.5,
      items: [{ name: '首件尺寸', standard: '首件关键尺寸符合图纸' }],
    })
    expect('检验标准支持首件检验类型',
      faiStandardCreate.status === 200 && faiStandardCreate.data.row.type === 'first_article' &&
      faiStandardCreate.data.row.type_label === '首件检验', JSON.stringify(faiStandardCreate.data && faiStandardCreate.data.row && faiStandardCreate.data.row.type))
    const faiStandard = (faiStandardCreate.data && faiStandardCreate.data.row) || {}
    const patrolStandardCreate = await call('POST', '/erp/api/quality/standards', {
      name: '巡检标准', type: 'patrol', sample_size: 8, aql: 1,
      items: [{ name: '巡检外观', standard: '无异常' }],
    })
    expect('检验标准支持巡检类型',
      patrolStandardCreate.status === 200 && patrolStandardCreate.data.row.type === 'patrol' &&
      patrolStandardCreate.data.row.type_label === '巡检', JSON.stringify(patrolStandardCreate.data && patrolStandardCreate.data.row && patrolStandardCreate.data.row.type))
    const patrolStandard = (patrolStandardCreate.data && patrolStandardCreate.data.row) || {}
    const badStandardType = await call('POST', '/erp/api/quality/standards', {
      name: '非法类型标准', type: 'inspection', sample_size: 5, aql: 1,
      items: [{ name: '外观', standard: '无异常' }],
    })
    expect('检验标准类型校验覆盖首件 / 巡检',
      badStandardType.status === 400 && /首件/.test(badStandardType.data.error) && /巡检/.test(badStandardType.data.error),
      badStandardType.data && badStandardType.data.error)
    const faiStandardList = await call('GET', '/erp/api/quality/standards?type=first_article&pageSize=20')
    expect('检验标准列表可按首件检验类型筛选',
      faiStandardList.status === 200 && faiStandardList.data.rows.length >= 1 &&
      faiStandardList.data.rows.every((row) => row.type === 'first_article' && row.type_label === '首件检验'),
      String(faiStandardList.data && faiStandardList.data.rows && faiStandardList.data.rows.length))

    const firstArticle = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woC.id, mode: 'single', type: 'first_article', date: '2026-12-09', inspector: '吴芳',
    })
    expect('生产订单可生成首件检验',
      firstArticle.status === 200 && firstArticle.data.count === 1 &&
      firstArticle.data.type_label === '首件检验' && /^FAI-\d{6}-\d{4}$/.test(firstArticle.data.numbers[0] || '') &&
      firstArticle.data.rows[0].standard_code === faiStandard.code &&
      firstArticle.data.matched_standard_count === 1,
      JSON.stringify(firstArticle.data && { numbers: firstArticle.data.numbers, standard: firstArticle.data.rows && firstArticle.data.rows[0].standard_code }))
    const firstArticleId = firstArticle.data && firstArticle.data.rows ? Number(firstArticle.data.rows[0].id) : 0
    expect('首件检验生成后生产订单检验状态待检',
      one('SELECT inspection_status FROM work_orders WHERE id = ?', [woC.id]).inspection_status === 'pending')
    const firstArticleDuplicate = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woC.id, mode: 'single', type: 'first_article', date: '2026-12-09',
    })
    expect('首件检验重复生成被拒绝',
      firstArticleDuplicate.status === 400 && /已有未完成的首件检验单/.test(firstArticleDuplicate.data.error),
      firstArticleDuplicate.data && firstArticleDuplicate.data.error)

    const patrolWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woB.id, mode: 'single', type: 'patrol', date: '2026-12-09', inspector: '吴芳',
    })
    expect('生产订单可生成巡检',
      patrolWork.status === 200 && patrolWork.data.count === 1 &&
      patrolWork.data.type_label === '巡检' && /^PTI-\d{6}-\d{4}$/.test(patrolWork.data.numbers[0] || '') &&
      patrolWork.data.rows[0].standard_code === patrolStandard.code,
      JSON.stringify(patrolWork.data && { numbers: patrolWork.data.numbers, standard: patrolWork.data.rows && patrolWork.data.rows[0].standard_code }))
    const patrolId = patrolWork.data && patrolWork.data.rows ? Number(patrolWork.data.rows[0].id) : 0

    // 单张工单多工序 / 多物料批量：一次调用按工单 + 物料 / 工序生成多张
    const woMaterials = all('SELECT * FROM work_order_materials WHERE work_order_id = ? ORDER BY id', [woC.id])
    const woOperations = all('SELECT * FROM work_order_operations WHERE work_order_id = ? ORDER BY seq', [woC.id])
    expect('生产订单有用料与工序用于多工序 / 多物料批量', woMaterials.length >= 1 && woOperations.length >= 1,
      JSON.stringify({ materials: woMaterials.length, operations: woOperations.length }))
    const multiItems = [
      { work_order_id: woC.id, material_id: Number(woC.material_id), qty: 12 },
      { work_order_id: woC.id, material_id: Number(woMaterials[0].material_id) },
      { work_order_id: woC.id, operation_seq: Number(woOperations[0].seq) },
    ]
    const multiWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      mode: 'batch', type: 'patrol', date: '2026-12-09', items: multiItems,
    })
    expect('单张生产订单多工序 / 多物料批量生成',
      multiWork.status === 200 && multiWork.data.count === 3 && multiWork.data.rows.length === 3 &&
      multiWork.data.matched_standard_count === 3,
      String(multiWork.status) + ' ' + JSON.stringify(multiWork.data && multiWork.data.numbers))
    const multiRows = multiWork.data && Array.isArray(multiWork.data.rows) ? multiWork.data.rows : []
    expect('多物料批量按用量带出默认数量并回填物料',
      multiRows[0] && multiRows[1] &&
      round(multiRows[1].qty) === round(woMaterials[0].required_qty) &&
      Number(multiRows[1].material_id) === Number(woMaterials[0].material_id) &&
      multiRows[1].material_code === (one('SELECT code FROM materials WHERE id = ?', [woMaterials[0].material_id]) || {}).code,
      JSON.stringify({ qty: multiRows[1] && multiRows[1].qty, required: woMaterials[0].required_qty }))
    expect('多工序批量在备注记录工序名称且默认取工单数量',
      multiRows[2] && /工序：/.test(multiRows[2].remark || '') && (multiRows[2].remark || '').includes(woOperations[0].name) &&
      round(multiRows[2].qty) === round(woC.qty),
      multiRows[2] && JSON.stringify({ qty: multiRows[2].qty, remark: multiRows[2].remark }))
    const patrolDuplicate = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woC.id, mode: 'single', type: 'patrol', date: '2026-12-09',
    })
    expect('巡检重复生成被拒绝',
      patrolDuplicate.status === 400 && /已有未完成的巡检单/.test(patrolDuplicate.data.error),
      patrolDuplicate.data && patrolDuplicate.data.error)

    // 生产订单生成校验：类型 / 方式 / 数量 / 期间 / 工序 / 物料 / 状态 / 不存在
    const workBadType = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woB.id, mode: 'single', type: 'incoming', date: '2026-12-09',
    })
    expect('生产订单检验类型只能是过程 / 成品 / 首件 / 巡检',
      workBadType.status === 400 && /过程、成品、首件或巡检/.test(workBadType.data.error),
      workBadType.data && workBadType.data.error)
    const workBadMode = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woB.id, mode: 'all', type: 'process', date: '2026-12-09',
    })
    expect('生成方式只能是批量或单行（生产订单）',
      workBadMode.status === 400 && /生成方式只能是批量或单行/.test(workBadMode.data.error),
      workBadMode.data && workBadMode.data.error)
    const zeroWorkQty = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woC.id, mode: 'single', type: 'final', qty: 0, date: '2026-12-09',
    })
    expect('生产订单待检数量为零被拒绝',
      zeroWorkQty.status === 400 && /待检数量必须大于零/.test(zeroWorkQty.data.error),
      zeroWorkQty.data && zeroWorkQty.data.error)
    const closedPeriodWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: woB.id, mode: 'single', type: 'process', date: '2026-11-15',
    })
    expect('已结账期间不能生成生产检验',
      closedPeriodWork.status === 400 && /已结账/.test(closedPeriodWork.data.error),
      closedPeriodWork.data && closedPeriodWork.data.error)
    const badOperation = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      mode: 'batch', type: 'final', date: '2026-12-09',
      items: [{ work_order_id: woC.id, operation_seq: 9999, qty: 1 }],
    })
    expect('工序不属于当前生产订单被拒绝',
      badOperation.status === 400 && /工序不属于该生产订单/.test(badOperation.data.error),
      badOperation.data && badOperation.data.error)
    const unrelatedMaterial = one('SELECT id FROM materials WHERE id <> ? AND id NOT IN ' +
      '(SELECT material_id FROM work_order_materials WHERE work_order_id = ?) ORDER BY id LIMIT 1', [woC.material_id, woC.id])
    const badMaterial = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      mode: 'batch', type: 'final', date: '2026-12-09',
      items: [{ work_order_id: woC.id, material_id: unrelatedMaterial ? Number(unrelatedMaterial.id) : 1, qty: 1 }],
    })
    expect('物料不属于当前生产订单被拒绝',
      badMaterial.status === 400 && /物料不属于该生产订单/.test(badMaterial.data.error),
      badMaterial.data && badMaterial.data.error)
    const defaultMaterial = one("SELECT id FROM materials WHERE code = 'FG-CTRL-101'")
    const makeWorkOrder = (number, qty, status) => Number(db.prepare('INSERT INTO work_orders (number, date, period, material_id, ' +
      'qty, completed_qty, status, inspection_status, priority, workshop, remark, created_at) ' +
      "VALUES (?, '2026-12-09', '2026-12', ?, ?, 0, ?, 'none', 'normal', '一号厂房装配线', '', '')")
      .run(number, defaultMaterial ? Number(defaultMaterial.id) : 1, qty, status || 'released').lastInsertRowid)
    const closedWoId = makeWorkOrder('WO-QS-9001', 5, 'closed')
    const closedWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: closedWoId, mode: 'single', type: 'process', date: '2026-12-09',
    })
    expect('已关闭的生产订单不能生成检验单',
      closedWork.status === 400 && /已关闭的生产订单/.test(closedWork.data.error), closedWork.data && closedWork.data.error)
    const missingWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      workOrderId: 99999999, mode: 'single', type: 'process', date: '2026-12-09',
    })
    expect('生产订单不存在被拒绝',
      missingWork.status === 400 && /生产订单不存在/.test(missingWork.data.error), missingWork.data && missingWork.data.error)
    const singleModeMulti = await call('POST', '/erp/api/quality/inspections/from-work-order', {
      mode: 'single', type: 'patrol', date: '2026-12-09', workOrderIds: [woA.id, woB.id],
    })
    expect('单行模式只生成第一张生产订单',
      singleModeMulti.status === 200 && singleModeMulti.data.mode === 'single' && singleModeMulti.data.count === 1 &&
      singleModeMulti.data.source.source_id === Number(woA.id),
      String(singleModeMulti.status))
    const woApatrolId = singleModeMulti.data && singleModeMulti.data.rows ? Number(singleModeMulti.data.rows[0].id) : 0

    // 完成首件检验（含不良项）与巡检：完成回写生产订单状态，打印数据可用
    const firstArticleComplete = firstArticleId ? await call('POST', '/erp/api/quality/inspections/' + firstArticleId + '/complete', {
      qualified_qty: 29, unqualified_qty: 1, result: 'fail', inspector: '吴芳',
      defect_items: [{ code: 'D-F1', name: '首件尺寸超差', qty: 1, severity: 'major', remark: '首件确认退修' }],
    }) : { status: 0, data: null }
    expect('首件检验可完成并记录不良项',
      firstArticleComplete.status === 200 && firstArticleComplete.data.row.defect_item_count === 1 &&
      firstArticleComplete.data.row.defect_items[0].name === '首件尺寸超差' &&
      firstArticleComplete.data.row.defect_items[0].severity_label === '严重',
      String(firstArticleComplete.status))
    expect('首件检验完成后生产订单检验状态回写不合格',
      one('SELECT inspection_status FROM work_orders WHERE id = ?', [woC.id]).inspection_status === 'failed')
    const patrolComplete = patrolId ? await call('POST', '/erp/api/quality/inspections/' + patrolId + '/complete', {
      qualified_qty: Number(woB.qty), unqualified_qty: 0, result: 'pass', inspector: '吴芳',
    }) : { status: 0, data: null }
    expect('巡检可完成', patrolComplete.status === 200 && patrolComplete.data.ok, String(patrolComplete.status))
    const finalComplete = finalId ? await call('POST', '/erp/api/quality/inspections/' + finalId + '/complete', {
      qualified_qty: Number(woB.qty), unqualified_qty: 0, result: 'pass',
    }) : { status: 0, data: null }
    expect('生产订单成品检验可完成', finalComplete.status === 200 && finalComplete.data.ok, String(finalComplete.status))
    if (woApatrolId) {
      // 巡检表头存在即说明单行模式只落一张；完成它以保持来源状态可读
      await call('POST', '/erp/api/quality/inspections/' + woApatrolId + '/complete', {
        qualified_qty: Number(woA.qty), unqualified_qty: 0, result: 'pass',
      })
    }

    // 手工登记覆盖首件 / 巡检类型、列表筛选与打印
    const manualFirst = await call('POST', '/erp/api/quality/inspections', {
      type: 'first_article', date: '2026-12-09', qty: 3, material_id: Number(woC.material_id), inspector: '吴芳',
    })
    expect('手工登记首件检验',
      manualFirst.status === 200 && manualFirst.data.row.type === 'first_article' &&
      manualFirst.data.row.type_label === '首件检验' && /^FAI-/.test(manualFirst.data.row.number),
      manualFirst.data && manualFirst.data.row && manualFirst.data.row.type_label)
    const manualPatrol = await call('POST', '/erp/api/quality/inspections', {
      type: 'patrol', date: '2026-12-09', qty: 4, inspector: '吴芳',
    })
    expect('手工登记巡检',
      manualPatrol.status === 200 && manualPatrol.data.row.type === 'patrol' &&
      manualPatrol.data.row.type_label === '巡检' && /^PTI-/.test(manualPatrol.data.row.number),
      manualPatrol.data && manualPatrol.data.row && manualPatrol.data.row.type_label)
    const badManualType = await call('POST', '/erp/api/quality/inspections', { type: 'inspection', date: '2026-12-09', qty: 1 })
    expect('检验类型校验覆盖首件 / 巡检',
      badManualType.status === 400 && /首件/.test(badManualType.data.error) && /巡检/.test(badManualType.data.error),
      badManualType.data && badManualType.data.error)
    const patrolList = await call('GET', '/erp/api/quality/inspections?type=patrol&pageSize=50')
    expect('列表可按巡检类型筛选',
      patrolList.status === 200 && patrolList.data.rows.length >= 2 &&
      patrolList.data.rows.every((row) => row.type === 'patrol' && row.type_label === '巡检'),
      String(patrolList.data && patrolList.data.rows && patrolList.data.rows.length))
    const faiList = await call('GET', '/erp/api/quality/inspections?type=first_article&pageSize=50')
    expect('列表可按首件检验类型筛选',
      faiList.status === 200 && faiList.data.rows.length >= 2 &&
      faiList.data.rows.every((row) => row.type === 'first_article' && row.type_label === '首件检验'),
      String(faiList.data && faiList.data.rows && faiList.data.rows.length))

    // 写权限：出纳不能生成检验单，只读查询不受限
    const cashier = one("SELECT id FROM users WHERE role = 'cashier' AND status = 'active' ORDER BY id LIMIT 1")
    const admin = one("SELECT id FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
    expect('存在出纳与管理员账号用于权限验收', Boolean(cashier) && Boolean(admin))
    if (cashier && admin) {
      store.setCurrentUser(Number(cashier.id))
      const deniedPurchase = await call('POST', '/erp/api/quality/inspections/from-purchase-order', {
        orderId: poRow.id, mode: 'single', type: 'incoming', lineId: poLines[0].id,
      })
      expect('出纳没有业务写权限：采购订单生成检验返回 403',
        deniedPurchase.status === 403 && /权限/.test(deniedPurchase.data.error), String(deniedPurchase.status))
      const deniedWork = await call('POST', '/erp/api/quality/inspections/from-work-order', {
        workOrderId: woB.id, mode: 'single', type: 'process', date: '2026-12-09',
      })
      expect('出纳没有业务写权限：生产订单生成检验返回 403',
        deniedWork.status === 403 && /权限/.test(deniedWork.data.error), String(deniedWork.status))
      const readAllowed = await call('GET', '/erp/api/quality/inspections?sourceType=work_order')
      expect('只读查询不受写权限限制', readAllowed.status === 200 && Array.isArray(readAllowed.data.rows))
      store.setCurrentUser(Number(admin.id))
    }

    // 打印与页面服务端渲染：esbuild 打包页面后用 react-dom/server 渲染静态 HTML
    const firstArticleDetail = firstArticleId ? (await call('GET', '/erp/api/quality/inspections/' + firstArticleId)).data : null
    const patrolDetail = patrolId ? (await call('GET', '/erp/api/quality/inspections/' + patrolId)).data : null
    const { build } = await import('esbuild')
    const ssrDir = path.join(HOME, 'ssr')
    fs.mkdirSync(ssrDir, { recursive: true })
    const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
    const entryLines = [
      "import React from 'react'",
      "import { renderToStaticMarkup } from 'react-dom/server'",
      "import { ErpContext } from '" + clientDir + "/hooks.js'",
      "import InspectionsPage, { InspectionPrintSheet } from '" + clientDir + "/pages/production/inspections.jsx'",
      "import QualityStandardsPage from '" + clientDir + "/pages/production/quality-standards.jsx'",
      'const firstArticle = ' + JSON.stringify(firstArticleDetail),
      'const patrol = ' + JSON.stringify(patrolDetail),
      'const context = {',
      "  bootstrap: { company: { name: '深圳启明精密制造有限公司', short_name: '启明精密' }, periods: [{ period: '2026-12', status: 'open' }] },",
      "  refreshBootstrap: () => {}, refreshTick: 0, page: 'inspections', pageInfo: {}, navigate: () => {},",
      "  currentPeriod: '2026-12', setCurrentPeriod: () => {},",
      "  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },",
      "  role: 'admin', permissions: ['business.write'], can: () => true,",
      '  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},',
      '}',
      'const wrap = (node) => renderToStaticMarkup(React.createElement(ErpContext.Provider, { value: context }, node))',
      'export function renderInspections() { return wrap(React.createElement(InspectionsPage)) }',
      'export function renderStandards() { return wrap(React.createElement(QualityStandardsPage)) }',
      "export function renderPrintFirst() { return renderToStaticMarkup(React.createElement(InspectionPrintSheet, { detail: firstArticle, company: '深圳启明精密制造有限公司', onClose: () => {} })) }",
      "export function renderPrintPatrol() { return renderToStaticMarkup(React.createElement(InspectionPrintSheet, { detail: patrol, company: '深圳启明精密制造有限公司', onClose: () => {} })) }",
    ]
    fs.writeFileSync(path.join(ssrDir, 'entry.jsx'), entryLines.join('\n'))
    await build({
      entryPoints: [path.join(ssrDir, 'entry.jsx')],
      bundle: true,
      outfile: path.join(ssrDir, 'bundle.cjs'),
      platform: 'node',
      format: 'cjs',
      jsx: 'automatic',
      nodePaths: [path.join(REPO, 'node_modules')],
      logLevel: 'silent',
    })
    global.window = {
      __ERP_CONTEXT__: { page: 'inspections', user: '张慧', org: '默认组织' },
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
    }
    global.document = {
      addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {},
      createElement: () => ({}), querySelector: () => null,
    }
    const nodeRequire = createRequire(path.join(REPO, 'package.json'))
    const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))

    const firstPrintHtml = ssr.renderPrintFirst()
    const firstPrintTokens = [
      ['打印标题', '质量检验单'],
      ['检验单号', firstArticleDetail && firstArticleDetail.row ? firstArticleDetail.row.number : ''],
      ['首件检验类型', '首件检验'],
      ['生产订单号', woC.number],
      ['检验项', '一、检验项'],
      ['不良项', '二、不良项'],
      ['不良名称', '首件尺寸超差'],
      ['检验结论', '三、检验结论'],
      ['签章', '签章'],
    ]
    for (const [label, token] of firstPrintTokens) {
      expect('首件检验打印包含' + label, firstPrintHtml.includes(token), String(firstPrintHtml.length) + ' 字符')
    }
    const patrolPrintHtml = ssr.renderPrintPatrol()
    expect('巡检打印包含检验类型与单号',
      patrolPrintHtml.includes('巡检') && patrolPrintHtml.includes(patrolDetail && patrolDetail.row ? patrolDetail.row.number : '') &&
      patrolPrintHtml.includes('二、不良项') && !patrolPrintHtml.includes('<iframe'),
      String(patrolPrintHtml.length) + ' 字符')

    const inspectionsHtml = ssr.renderInspections()
    const inspectionsTokens = [
      ['页面标题', '质量检验'],
      ['采购订单生成入口', '从采购订单生成来料检验'],
      ['生产订单生成入口', '从生产订单生成生产检验'],
      ['首件检验类型下拉', '首件检验 FAI'],
      ['巡检类型下拉', '巡检 PTI'],
      ['新建检验单', '新建检验单'],
      ['导出 CSV', '导出 CSV'],
    ]
    for (const [label, token] of inspectionsTokens) {
      expect('质量检验页 SSR 包含' + label, inspectionsHtml.includes(token), String(inspectionsHtml.length) + ' 字符')
    }
    expect('质量检验页 SSR 不再包含销售订单生成入口',
      !inspectionsHtml.includes('从销售订单生成') && !inspectionsHtml.includes('from-sales-order'))
    const standardsHtml = ssr.renderStandards()
    expect('检验标准页 SSR 包含首件 / 巡检类型与不良项',
      standardsHtml.includes('首件检验 FAI') && standardsHtml.includes('巡检 PTI') &&
      standardsHtml.includes('检验标准') && standardsHtml.includes('不良项'),
      String(standardsHtml.length) + ' 字符')
    delete global.window
    delete global.document

    // 源码级检查：页面接入两个新入口、移除销售订单入口，打印与不良项保留
    const inspectionsSource = fs.readFileSync(path.join(PLUGIN, INSPECTIONS_PAGE), 'utf8')
    expect('质量检验页接入采购订单与生产订单生成接口',
      inspectionsSource.includes('/quality/inspections/from-purchase-order') &&
      inspectionsSource.includes('/quality/inspections/from-work-order'))
    expect('质量检验页移除销售订单生成接口与文案',
      !inspectionsSource.includes('/quality/inspections/from-sales-order') &&
      !inspectionsSource.includes('从销售订单生成') &&
      !inspectionsSource.includes('SALES_ORDER_TYPE_OPTIONS'))
    expect('质量检验页保留单行 / 批量 / 单张生成与默认数量',
      inspectionsSource.includes("'single'") && inspectionsSource.includes("'batch'") &&
      inspectionsSource.includes('单行生成') && inspectionsSource.includes('单张生成') &&
      inspectionsSource.includes("pgQty[row.id] === undefined ? String(row.qty)") &&
      inspectionsSource.includes("wgQty[row.id] === undefined ? String(row.qty)"))
    expect('质量检验页按来源显示采购订单 / 生产订单号',
      inspectionsSource.includes("sourceType: 'purchase_order'") &&
      inspectionsSource.includes("sourceType: 'work_order'") &&
      inspectionsSource.includes("purchase_order: '采购订单'") &&
      inspectionsSource.includes("work_order: '生产订单'"))
    expect('质量检验页类型与打印覆盖首件 / 巡检',
      inspectionsSource.includes("first_article") && inspectionsSource.includes("patrol") &&
      inspectionsSource.includes('首件检验 FAI') && inspectionsSource.includes('巡检 PTI') &&
      inspectionsSource.includes('InspectionPrintSheet') && inspectionsSource.includes('打印检验单'))
    expect('质量检验页保留不良项录入与详情', inspectionsSource.includes('completeDefects') &&
      inspectionsSource.includes('defect_items') && inspectionsSource.includes('不良项记录'))
    expect('质量检验页不使用 iframe', !/<iframe/i.test(inspectionsSource))
    const standardsSource = fs.readFileSync(path.join(PLUGIN, STANDARDS_PAGE), 'utf8')
    expect('检验标准页类型下拉增加首件 / 巡检',
      standardsSource.includes("value: 'first_article'") && standardsSource.includes("value: 'patrol'") &&
      standardsSource.includes('首件检验 FAI') && standardsSource.includes('巡检 PTI'))
    expect('检验标准页不使用 iframe', !/iframe/i.test(standardsSource))
    const qualitySource = fs.readFileSync(path.join(PLUGIN, 'host/services/quality.js'), 'utf8')
    expect('质量服务源码包含新来源与新类型',
      qualitySource.includes('createInspectionsFromPurchaseOrder') &&
      qualitySource.includes('createInspectionsFromWorkOrder') &&
      qualitySource.includes("purchase_order") && qualitySource.includes("first_article") &&
      qualitySource.includes("patrol") && qualitySource.includes('FAI') && qualitySource.includes('PTI'))
    expect('质量服务源码移除销售订单生成实现',
      !qualitySource.includes('createInspectionsFromSalesOrder') && !qualitySource.includes('SALES_ORDER_SOURCE_TYPE'))
    const routesSource = fs.readFileSync(path.join(PLUGIN, 'host/api/routes-production.js'), 'utf8')
    expect('生产路由包含两个新生成接口并移除销售订单接口',
      routesSource.includes('/quality/inspections/from-purchase-order') &&
      routesSource.includes('/quality/inspections/from-work-order') &&
      !routesSource.includes('/quality/inspections/from-sales-order'))

    // 审计：两个新来源写入审计，销售订单生成不再产生审计
    const purchaseAudit = one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.inspection.from_purchase_order'")
    expect('采购订单生成检验写入审计', Number(purchaseAudit.n) >= 1, String(purchaseAudit.n))
    const purchaseAuditDetail = one("SELECT detail FROM audit_logs WHERE action = 'quality.inspection.from_purchase_order' ORDER BY id DESC LIMIT 1")
    expect('采购订单审计记录含订单号与生成张数',
      purchaseAuditDetail && purchaseAuditDetail.detail.includes(poRow.number) && /生成 \d+ 张/.test(purchaseAuditDetail.detail),
      purchaseAuditDetail && purchaseAuditDetail.detail)
    const workAudit = one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.inspection.from_work_order'")
    expect('生产订单生成检验写入审计', Number(workAudit.n) >= 1, String(workAudit.n))
    const workAuditDetail = one("SELECT detail FROM audit_logs WHERE action = 'quality.inspection.from_work_order' ORDER BY id DESC LIMIT 1")
    expect('生产订单审计记录含工单号与生成张数',
      workAuditDetail && workAuditDetail.detail.includes(woA.number) && /生成 \d+ 张/.test(workAuditDetail.detail),
      workAuditDetail && workAuditDetail.detail)
    const salesAudit = one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.inspection.from_sales_order'")
    expect('销售订单生成检验不再产生审计', Number(salesAudit.n) === 0, String(salesAudit.n))

    // 收尾一致性：校验过的来源计数与凭证借贷平衡
    const sourceCounts = one("SELECT COALESCE(SUM(CASE WHEN source_type = 'purchase_order' THEN 1 ELSE 0 END), 0) AS purchase, " +
      "COALESCE(SUM(CASE WHEN source_type = 'work_order' THEN 1 ELSE 0 END), 0) AS work, " +
      "COALESCE(SUM(CASE WHEN source_type = 'sales_order' THEN 1 ELSE 0 END), 0) AS sales FROM quality_inspections")
    expect('采购订单 / 生产订单 / 历史销售订单来源检验单均已落库',
      Number(sourceCounts.purchase) >= 4 && Number(sourceCounts.work) >= 4 && Number(sourceCounts.sales) >= 1,
      JSON.stringify(sourceCounts))
    const unbalanced = one('SELECT COUNT(*) AS n FROM (SELECT v.id, ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c ' +
      'FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id WHERE v.status = \'posted\' GROUP BY v.id ' +
      'HAVING ABS(d - c) > 0.004)')
    expect('验收后已过账凭证仍全部借贷平衡', Number(unbalanced.n) === 0, '不平衡 ' + unbalanced.n + ' 张')

    server.closeAllConnections()
    server.close()
  } finally {
    if (server) {
      try { server.closeAllConnections() } catch { /* 端口已关闭时忽略 */ }
      try { server.close() } catch { /* 端口已关闭时忽略 */ }
    }
    try { store.close() } catch { /* 账套已关闭时忽略 */ }
  }

  fs.rmSync(HOME, { recursive: true, force: true })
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
  console.error('验收脚本异常：', error)
  process.exitCode = 1
})
