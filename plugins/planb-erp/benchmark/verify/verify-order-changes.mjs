#!/usr/bin/env node
/**
 * planb-erp 订单变更验收：销售 / 采购 / 生产订单的变更单、前后快照对比、审批与应用。
 *
 * 覆盖：schema v30 新表与索引、路由注册、三种订单创建变更（before 快照、服务端重建 after、
 * 金额重算、明细新增 / 删除 / 数量 / 单价差异）、提交 / 批准 / 驳回 / 作废状态机、
 * 应用事务回写订单头与明细、重复应用拒绝、已关闭订单、已结账期间、已执行数量下限、
 * 变更单创建后订单被修改的乐观并发、作废后不可提交、字段校验、列表筛选与汇总、
 * 写权限 403、审计留痕、document_links 关联，以及页面静态检查、JSX 构建与服务端渲染。
 * 只使用临时目录与临时账套，不触碰本机账套。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
// 结构版本以 schema.js 为准，避免每次升级都要改验收脚本硬编码
const { SCHEMA_VERSION } = await import(path.join(PLUGIN, 'host', 'db', 'schema.js'))
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-order-changes-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const PAGE_FILE = path.join('client', 'erp', 'pages', 'production', 'order-changes.jsx')
const SERVICE_FILE = path.join('host', 'services', 'order-changes.js')
const ROUTE_FILE = path.join('host', 'api', 'routes-order-changes.js')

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
  console.log('planb-erp 订单变更验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  for (const file of [SERVICE_FILE, ROUTE_FILE, PAGE_FILE]) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const allRows = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  // 结构：schema 版本推进到 32，order_changes 表与三组索引由 SCHEMA_SQL 建好
  const schemaVersion = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
  expect('账套 schema 版本 ' + SCHEMA_VERSION, schemaVersion && String(schemaVersion.value) === String(SCHEMA_VERSION), schemaVersion ? String(schemaVersion.value) : '')
  const changeColumns = db.prepare('SELECT name FROM pragma_table_info(?)').all('order_changes').map((row) => row.name)
  const requiredColumns = ['id', 'number', 'order_type', 'order_id', 'order_number', 'title', 'reason', 'status',
    'before_json', 'after_json', 'applicant', 'approved_by', 'approved_at', 'applied_at', 'reject_reason', 'created_at', 'updated_at']
  expect('order_changes 表已建立且字段齐全', changeColumns.length > 0 && requiredColumns.every((name) => changeColumns.includes(name)),
    changeColumns.join(','))
  const changeIndexes = allRows("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'order_changes'").map((row) => row.name)
  expect('order_changes 含 order_type / order_id / status 索引',
    changeIndexes.some((name) => name.includes('order_changes_order')) &&
    changeIndexes.some((name) => name.includes('order_changes_status')) &&
    changeIndexes.some((name) => name.includes('order_changes_type')), changeIndexes.join(','))
  expect('order_changes 单号唯一', allRows("SELECT name FROM pragma_index_list('order_changes') WHERE \"unique\" = 1").length >= 1)

  // 路由模块与服务函数
  const routeModule = await import(path.join(PLUGIN, ROUTE_FILE))
  const routeKeys = routeModule.routes.map(([method, pattern]) => method + ' ' + pattern)
  for (const key of ['GET /order-changes', 'GET /order-changes/:id', 'POST /order-changes',
    'POST /order-changes/:id/submit', 'POST /order-changes/:id/approve', 'POST /order-changes/:id/reject',
    'POST /order-changes/:id/apply', 'POST /order-changes/:id/cancel']) {
    expect('已注册订单变更路由：' + key, routeKeys.includes(key), routeKeys.join(' | '))
  }
  const routerSource = fs.readFileSync(path.join(PLUGIN, 'host/api/router.js'), 'utf8')
  expect('路由器注册 routes-order-changes 模块', routerSource.includes('routes-order-changes.js') && routerSource.includes('orderChangeRoutes'))
  const serviceModule = await import(path.join(PLUGIN, SERVICE_FILE))
  for (const name of ['createOrderChange', 'listOrderChanges', 'getOrderChange', 'submitOrderChange',
    'approveOrderChange', 'rejectOrderChange', 'cancelOrderChange', 'applyOrderChange']) {
    expect('服务导出 ' + name, typeof serviceModule[name] === 'function')
  }

  const admin = one("SELECT * FROM users WHERE username = 'admin'")
  const cashier = one("SELECT * FROM users WHERE username = 'cashier'")
  expect('演示账套已生成管理员与出纳账号', Boolean(admin && cashier))
  store.setCurrentUser(Number(admin.id))

  let server = null
  try {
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

    const customers = allRows('SELECT * FROM customers ORDER BY id LIMIT 3')
    const suppliers = allRows('SELECT * FROM suppliers ORDER BY id LIMIT 2')
    const materials = allRows('SELECT * FROM materials ORDER BY id LIMIT 5')
    const mainWarehouse = one("SELECT id FROM warehouses WHERE code = 'WH-A'")
    expect('演示基础资料齐备', customers.length >= 2 && suppliers.length >= 1 && materials.length >= 5 && Boolean(mainWarehouse),
      '客户 ' + customers.length + ' / 供应商 ' + suppliers.length + ' / 物料 ' + materials.length)
    const materialIds = materials.map((row) => Number(row.id))

    /* -------------------- 销售订单变更：创建 / 对比 / 审批 / 应用 -------------------- */
    const salesCreated = await call('POST', '/erp/api/sales/orders', {
      date: '2026-12-09', customer_id: Number(customers[0].id), salesman: '陈峰', warehouse_id: Number(mainWarehouse.id),
      lines: [
        { material_id: materialIds[0], qty: 2, price: 100, tax_rate: 13, remark: '首行' },
        { material_id: materialIds[1], qty: 5, price: 20, tax_rate: 13 },
      ],
    })
    const salesOrder = salesCreated.data && salesCreated.data.row ? salesCreated.data.row : null
    const salesLines = salesCreated.data && Array.isArray(salesCreated.data.lines) ? salesCreated.data.lines : []
    expect('新建销售订单成功', salesCreated.status === 200 && Boolean(salesOrder) && salesLines.length === 2,
      salesCreated.data && salesCreated.data.error)
    expect('销售订单初始金额合计 339', salesOrder && round(salesOrder.total) === 339 && round(salesOrder.amount) === 300)
    const salesLine1 = salesLines[0]
    const salesLine2 = salesLines[1]

    const salesChangeCreated = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order',
      order_id: Number(salesOrder.id),
      title: '客户要求交期提前并增加数量',
      reason: '客户产线提前投产，要求提前交付并追加数量',
      header: { delivery_date: '2026-12-18', salesman: '陈峰', remark: '客户要求提前交付' },
      lines: [
        { line_id: Number(salesLine1.id), qty: 4, price: 110, tax_rate: 13, remark: '追加数量并调价' },
        { line_id: Number(salesLine2.id), qty: 5, price: 20, tax_rate: 13 },
        { material_id: materialIds[2], qty: 1, price: 50, tax_rate: 13, remark: '新增明细' },
      ],
    })
    const salesChange = salesChangeCreated.data && salesChangeCreated.data.row ? salesChangeCreated.data.row : null
    expect('销售订单变更单创建成功', salesChangeCreated.status === 200 && Boolean(salesChange) &&
      /^BG-XS-\d{6}-\d{4}$/.test(salesChange.number) && salesChange.status === 'draft',
    salesChangeCreated.data && salesChangeCreated.data.error)
    expect('变更单回开源订单号与类型', salesChange && salesChange.order_number === salesOrder.number &&
      salesChange.order_type === 'sales_order' && salesChange.order_type_label === '销售订单')
    expect('变更摘要统计头字段与明细差异', salesChange && salesChange.header_changed >= 3 &&
      salesChange.added === 1 && salesChange.modified === 1 && salesChange.removed === 0,
    JSON.stringify({ header: salesChange && salesChange.header_changed, added: salesChange && salesChange.added, modified: salesChange && salesChange.modified }))

    const salesDetail = await call('GET', '/erp/api/order-changes/' + salesChange.id)
    const salesDetailData = salesDetail.data || {}
    const beforeSnapshot = salesDetailData.before || null
    const afterSnapshot = salesDetailData.after || null
    expect('详情返回变更前后快照', salesDetail.status === 200 && Boolean(beforeSnapshot) && Boolean(afterSnapshot) &&
      beforeSnapshot.header.number === salesOrder.number && beforeSnapshot.lines.length === 2)
    expect('before 快照保留变更前金额', beforeSnapshot && round(beforeSnapshot.header.amount) === 300 &&
      round(beforeSnapshot.header.total) === 339)
    expect('after 快照由服务端重算金额', afterSnapshot && round(afterSnapshot.header.amount) === 590 &&
      round(afterSnapshot.header.tax_amount) === 76.7 && round(afterSnapshot.header.total) === 666.7,
    afterSnapshot ? JSON.stringify({ amount: afterSnapshot.header.amount, tax: afterSnapshot.header.tax_amount, total: afterSnapshot.header.total }) : '')
    const headerDiff = Array.isArray(salesDetailData.header_changes) ? salesDetailData.header_changes : []
    expect('头字段差异含交期与备注', headerDiff.some((row) => row.field === 'delivery_date' && row.before === '' && row.after === '2026-12-18') &&
      headerDiff.some((row) => row.field === 'remark' && row.after === '客户要求提前交付'))
    const salesLineDiff = Array.isArray(salesDetailData.line_changes) ? salesDetailData.line_changes : []
    const modifiedLine = salesLineDiff.find((row) => row.kind === 'modified')
    expect('明细差异含数量与单价变化', Boolean(modifiedLine) &&
      modifiedLine.fields.some((field) => field.field === 'qty' && Number(field.before) === 2 && Number(field.after) === 4) &&
      modifiedLine.fields.some((field) => field.field === 'price' && Number(field.before) === 100 && Number(field.after) === 110),
    modifiedLine ? modifiedLine.fields.map((field) => field.field).join(',') : '')
    expect('明细差异含新增行', salesLineDiff.some((row) => row.kind === 'added' &&
      row.fields.some((field) => field.field === 'qty' && Number(field.after) === 1)))
    expect('明细差异含未变行', salesLineDiff.some((row) => row.kind === 'unchanged' && row.fields.length === 0))
    const salesAfterCreate = await call('GET', '/erp/api/sales/orders/' + salesOrder.id)
    expect('创建变更单不改原销售订单', round(salesAfterCreate.data.row.total) === 339 &&
      salesAfterCreate.data.lines.length === 2 && salesAfterCreate.data.lines[0].qty === 2)

    // 状态机非法流转
    const approveBeforeSubmit = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/approve', {})
    expect('草稿不能直接批准', approveBeforeSubmit.status === 400 && /仅已提交/.test(approveBeforeSubmit.data.error),
      approveBeforeSubmit.data && approveBeforeSubmit.data.error)
    const applyBeforeApprove = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/apply')
    expect('未批准不能应用', applyBeforeApprove.status === 400 && /仅已批准/.test(applyBeforeApprove.data.error),
      applyBeforeApprove.data && applyBeforeApprove.data.error)
    const submitted = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/submit')
    expect('销售订单变更提交审批', submitted.status === 200 && submitted.data.row.status === 'submitted')
    const submitAgain = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/submit')
    expect('重复提交被拒绝', submitAgain.status === 400 && /仅草稿/.test(submitAgain.data.error), submitAgain.data && submitAgain.data.error)
    const rejectNoReason = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/reject', {})
    expect('驳回缺少原因被拒绝', rejectNoReason.status === 400 && /驳回原因/.test(rejectNoReason.data.error),
      rejectNoReason.data && rejectNoReason.data.error)
    const approved = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/approve', { comment: '同意变更，注意交期' })
    expect('销售订单变更批准', approved.status === 200 && approved.data.row.status === 'approved' &&
      approved.data.row.approved_by === '张慧' && Boolean(approved.data.row.approved_at))
    const applied = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/apply')
    const appliedData = applied.data && applied.data.applied ? applied.data.applied : null
    expect('销售订单变更应用成功', applied.status === 200 && applied.data.row.status === 'applied' &&
      Boolean(applied.data.row.applied_at) && appliedData && appliedData.lines_updated === 2 &&
      appliedData.lines_added === 1 && appliedData.lines_removed === 0,
    applied.data && applied.data.error)
    const salesFinal = await call('GET', '/erp/api/sales/orders/' + salesOrder.id)
    expect('应用后销售订单头回写', round(salesFinal.data.row.total) === 666.7 &&
      salesFinal.data.row.delivery_date === '2026-12-18' && salesFinal.data.row.remark === '客户要求提前交付' &&
      salesFinal.data.row.salesman === '陈峰', JSON.stringify({
      total: salesFinal.data.row.total, delivery: salesFinal.data.row.delivery_date,
    }))
    expect('应用后销售订单明细回写', salesFinal.data.lines.length === 3 &&
      round(salesFinal.data.lines[0].qty) === 4 && round(salesFinal.data.lines[0].price) === 110 &&
      round(salesFinal.data.lines[0].total) === 497.2 &&
      round(salesFinal.data.lines[2].qty) === 1 && round(salesFinal.data.lines[2].total) === 56.5,
    salesFinal.data.lines.map((line) => line.qty + 'x' + line.price).join(','))
    const applyAgain = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/apply')
    expect('应用后不能重复应用', applyAgain.status === 400 && /仅已批准/.test(applyAgain.data.error))
    const cancelApplied = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/cancel')
    expect('已应用变更不能作废', cancelApplied.status === 400 && /不能作废/.test(cancelApplied.data.error))
    const changeLink = one("SELECT * FROM document_links WHERE source_type = 'sales_order' AND source_id = ? AND target_type = 'order_change' AND target_id = ?",
      [Number(salesOrder.id), Number(salesChange.id)])
    expect('应用变更写入 document_links', Boolean(changeLink) && changeLink.relation === 'change')

    /* -------------------- 采购订单变更：驳回 / 作废 / 不落原单 -------------------- */
    const purchaseCreated = await call('POST', '/erp/api/purchase/orders', {
      date: '2026-12-09', supplier_id: Number(suppliers[0].id), buyer: '赵刚', warehouse_id: Number(mainWarehouse.id),
      lines: [{ material_id: materialIds[3], qty: 10, price: 10, tax_rate: 13 }],
    })
    const purchaseOrder = purchaseCreated.data.row
    const purchaseLine = purchaseCreated.data.lines[0]
    expect('新建采购订单成功', purchaseCreated.status === 200 && round(purchaseOrder.total) === 113)
    const purchaseChangeCreated = await call('POST', '/erp/api/order-changes', {
      order_type: 'purchase_order', order_id: Number(purchaseOrder.id), title: '采购到货日期与单价调整',
      header: { arrival_date: '2026-12-25' },
      lines: [{ line_id: Number(purchaseLine.id), qty: 12, price: 9 }],
    })
    const purchaseChange = purchaseChangeCreated.data.row
    expect('采购订单变更创建成功', purchaseChangeCreated.status === 200 && /^BG-CG-/.test(purchaseChange.number) &&
      purchaseChange.after === undefined)
    await call('POST', '/erp/api/order-changes/' + purchaseChange.id + '/submit')
    const rejected = await call('POST', '/erp/api/order-changes/' + purchaseChange.id + '/reject', { reason: '供应商无法按新交期供货' })
    expect('采购订单变更驳回成功', rejected.status === 200 && rejected.data.row.status === 'rejected' &&
      rejected.data.row.reject_reason === '供应商无法按新交期供货' && rejected.data.row.approved_by === '张慧')
    const purchaseApplyAfterReject = await call('POST', '/erp/api/order-changes/' + purchaseChange.id + '/apply')
    expect('已驳回变更不能应用', purchaseApplyAfterReject.status === 400 && /仅已批准/.test(purchaseApplyAfterReject.data.error))
    const purchaseSubmitAfterReject = await call('POST', '/erp/api/order-changes/' + purchaseChange.id + '/submit')
    expect('已驳回变更不能再次提交', purchaseSubmitAfterReject.status === 400 && /仅草稿/.test(purchaseSubmitAfterReject.data.error))
    const purchaseCancelAfterReject = await call('POST', '/erp/api/order-changes/' + purchaseChange.id + '/cancel')
    expect('已驳回变更不能再作废', purchaseCancelAfterReject.status === 400 && /不能作废/.test(purchaseCancelAfterReject.data.error))
    const purchaseAfter = await call('GET', '/erp/api/purchase/orders/' + purchaseOrder.id)
    expect('驳回后原采购订单不变', round(purchaseAfter.data.row.total) === 113 &&
      purchaseAfter.data.lines[0].qty === 10 && purchaseAfter.data.lines[0].price === 10)
    const purchaseDetail = await call('GET', '/erp/api/order-changes/' + purchaseChange.id)
    expect('采购变更详情返回税价重算与差异', round(purchaseDetail.data.after.header.total) === 122.04 &&
      purchaseDetail.data.header_changes.some((row) => row.field === 'arrival_date' && row.after === '2026-12-25') &&
      purchaseDetail.data.line_changes.some((row) => row.kind === 'modified' &&
        row.fields.some((field) => field.field === 'price' && Number(field.before) === 10 && Number(field.after) === 9)))

    // 另一张采购变更：提交后作废
    const cancelChange = await call('POST', '/erp/api/order-changes', {
      order_type: 'purchase_order', order_id: Number(purchaseOrder.id), title: '作废流程验证',
      header: { arrival_date: '2026-12-26' },
    })
    await call('POST', '/erp/api/order-changes/' + cancelChange.data.row.id + '/submit')
    const cancelled = await call('POST', '/erp/api/order-changes/' + cancelChange.data.row.id + '/cancel')
    expect('已提交变更可以作废', cancelled.status === 200 && cancelled.data.row.status === 'cancelled')
    const submitCancelled = await call('POST', '/erp/api/order-changes/' + cancelChange.data.row.id + '/submit')
    expect('已作废变更不能提交', submitCancelled.status === 400 && /仅草稿/.test(submitCancelled.data.error))
    const applyCancelled = await call('POST', '/erp/api/order-changes/' + cancelChange.data.row.id + '/apply')
    expect('已作废变更不能应用', applyCancelled.status === 400 && /仅已批准/.test(applyCancelled.data.error))

    /* -------------------- 已关闭订单 / 已结账期间 / 已执行数量 / 并发修改 -------------------- */
    const guardOrderCreated = await call('POST', '/erp/api/sales/orders', {
      date: '2026-12-09', customer_id: Number(customers[1].id),
      lines: [
        { material_id: materialIds[0], qty: 10, price: 30, tax_rate: 13 },
        { material_id: materialIds[1], qty: 4, price: 25, tax_rate: 13 },
      ],
    })
    const guardOrder = guardOrderCreated.data.row
    const guardLines = guardOrderCreated.data.lines
    const guardChangeCreated = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: Number(guardOrder.id), title: '交期顺延与执行校验',
      header: { delivery_date: '2026-12-30', remark: '顺延一周' },
      lines: guardLines.map((line) => ({
        line_id: Number(line.id), qty: Number(line.qty), price: Number(line.price), tax_rate: Number(line.tax_rate),
      })),
    })
    const guardChange = guardChangeCreated.data.row
    await call('POST', '/erp/api/order-changes/' + guardChange.id + '/submit')
    await call('POST', '/erp/api/order-changes/' + guardChange.id + '/approve', {})
    run("UPDATE sales_orders SET status = 'closed' WHERE id = ?", [Number(guardOrder.id)])
    const closedApply = await call('POST', '/erp/api/order-changes/' + guardChange.id + '/apply')
    expect('订单已关闭时应用被拒绝', closedApply.status === 400 && /已关闭/.test(closedApply.data.error),
      closedApply.data && closedApply.data.error)
    run("UPDATE sales_orders SET status = 'confirmed' WHERE id = ?", [Number(guardOrder.id)])
    run("UPDATE periods SET status = 'closed' WHERE year = 2026 AND month = 12")
    const closedPeriodApply = await call('POST', '/erp/api/order-changes/' + guardChange.id + '/apply')
    expect('会计期间已结账时应用被拒绝', closedPeriodApply.status === 400 && /已结账/.test(closedPeriodApply.data.error),
      closedPeriodApply.data && closedPeriodApply.data.error)
    run("UPDATE periods SET status = 'open' WHERE year = 2026 AND month = 12")
    run('UPDATE sales_order_lines SET delivered_qty = 999 WHERE id = ?', [Number(guardLines[0].id)])
    const executedApply = await call('POST', '/erp/api/order-changes/' + guardChange.id + '/apply')
    expect('变更后数量低于已执行数量时应用被拒绝', executedApply.status === 400 && /不能低于已执行数量/.test(executedApply.data.error),
      executedApply.data && executedApply.data.error)
    run('UPDATE sales_order_lines SET delivered_qty = 0 WHERE id = ?', [Number(guardLines[0].id)])
    run('UPDATE sales_orders SET delivery_date = ? WHERE id = ?', ['2027-01-05', Number(guardOrder.id)])
    const conflictApply = await call('POST', '/erp/api/order-changes/' + guardChange.id + '/apply')
    expect('创建后订单被修改时应用被拒绝', conflictApply.status === 400 && /变更单创建后已被修改/.test(conflictApply.data.error),
      conflictApply.data && conflictApply.data.error)
    run('UPDATE sales_orders SET delivery_date = ? WHERE id = ?', [guardOrder.delivery_date || '', Number(guardOrder.id)])
    const guardedApply = await call('POST', '/erp/api/order-changes/' + guardChange.id + '/apply')
    expect('解除阻塞后可以应用', guardedApply.status === 200 && guardedApply.data.row.status === 'applied',
      guardedApply.data && guardedApply.data.error)
    const guardFinal = await call('GET', '/erp/api/sales/orders/' + guardOrder.id)
    expect('阻塞解除后订单头已回写', guardFinal.data.row.delivery_date === '2026-12-30' &&
      guardFinal.data.row.remark === '顺延一周', guardFinal.data.row.delivery_date)

    // 创建阶段已执行数量校验
    run('UPDATE sales_order_lines SET delivered_qty = 8 WHERE id = ?', [Number(guardFinal.data.lines[0].id)])
    const belowExecuted = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: Number(guardOrder.id), title: '低于已执行数量',
      lines: [
        { line_id: Number(guardFinal.data.lines[0].id), qty: 5, price: 30, tax_rate: 13 },
        { line_id: Number(guardFinal.data.lines[1].id), qty: 4, price: 25, tax_rate: 13 },
      ],
    })
    expect('创建变更时数量低于已执行数量被拒绝', belowExecuted.status === 400 && /不能低于已执行数量/.test(belowExecuted.data.error),
      belowExecuted.data && belowExecuted.data.error)
    const removeExecuted = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: Number(guardOrder.id), title: '删除有执行记录明细',
      lines: [{ line_id: Number(guardFinal.data.lines[1].id), qty: 4, price: 25, tax_rate: 13 }],
    })
    expect('删除有执行记录明细被拒绝', removeExecuted.status === 400 && /不能删除/.test(removeExecuted.data.error),
      removeExecuted.data && removeExecuted.data.error)
    run('UPDATE sales_order_lines SET delivered_qty = 0 WHERE id = ?', [Number(guardFinal.data.lines[0].id)])

    /* -------------------- 生产订单变更：创建 / 对比 / 审批 / 应用与明细约束 -------------------- */
    const bomMaterial = one("SELECT * FROM materials WHERE code = 'FG-CTRL-101'")
    expect('演示成品 FG-CTRL-101 与 BOM 存在', Boolean(bomMaterial))
    const workOrderCreated = await call('POST', '/erp/api/production/work-orders', {
      date: '2026-12-09', material_id: Number(bomMaterial.id), qty: 10,
      plan_start: '2026-12-10', plan_end: '2026-12-20', workshop: '一号厂房装配线', priority: 'normal',
    })
    const workOrder = workOrderCreated.data.row
    const workMaterials = workOrderCreated.data.materials
    expect('新建生产订单成功', workOrderCreated.status === 200 && Boolean(workOrder) && workMaterials.length > 0,
      workOrderCreated.data && workOrderCreated.data.error)
    const workChangeCreated = await call('POST', '/erp/api/order-changes', {
      order_type: 'work_order', order_id: Number(workOrder.id), title: '生产计划调整与用料增加',
      header: { qty: 12, plan_start: '2026-12-12', plan_end: '2026-12-26', workshop: '二号厂房钣金线', priority: 'high', remark: '客户插单' },
      lines: workMaterials.map((line) => ({
        line_id: Number(line.id),
        required_qty: round(Number(line.required_qty) + 1),
        unit_cost: Number(line.unit_cost),
      })),
    })
    const workChange = workChangeCreated.data.row
    expect('生产订单变更创建成功', workChangeCreated.status === 200 && /^BG-SC-/.test(workChange.number) &&
      workChange.header_changed >= 4 && workChange.modified === workMaterials.length,
    workChangeCreated.data && workChangeCreated.data.error)
    await call('POST', '/erp/api/order-changes/' + workChange.id + '/submit')
    await call('POST', '/erp/api/order-changes/' + workChange.id + '/approve', {})
    const workApplied = await call('POST', '/erp/api/order-changes/' + workChange.id + '/apply')
    expect('生产订单变更应用成功', workApplied.status === 200 && workApplied.data.row.status === 'applied' &&
      workApplied.data.applied.lines_updated === workMaterials.length)
    const workFinal = await call('GET', '/erp/api/production/work-orders/' + workOrder.id)
    expect('应用后生产订单头与用料回写', round(workFinal.data.row.qty) === 12 &&
      workFinal.data.row.plan_start === '2026-12-12' && workFinal.data.row.plan_end === '2026-12-26' &&
      workFinal.data.row.workshop === '二号厂房钣金线' && workFinal.data.row.priority === 'high' &&
      round(workFinal.data.materials[0].required_qty) === round(Number(workMaterials[0].required_qty) + 1),
    JSON.stringify({ qty: workFinal.data.row.qty, start: workFinal.data.row.plan_start }))

    // 已领料数量下限与新增 / 删除明细限制
    run('UPDATE work_order_materials SET issued_qty = 5 WHERE id = ?', [Number(workMaterials[0].id)])
    const workBelowIssued = await call('POST', '/erp/api/order-changes', {
      order_type: 'work_order', order_id: Number(workOrder.id), title: '低于已领料数量',
      lines: workMaterials.map((line, index) => ({
        line_id: Number(line.id), required_qty: index === 0 ? 2 : Number(line.required_qty),
        unit_cost: Number(line.unit_cost),
      })),
    })
    expect('生产订单用料低于已领料数量被拒绝', workBelowIssued.status === 400 && /不能低于已执行数量/.test(workBelowIssued.data.error),
      workBelowIssued.data && workBelowIssued.data.error)
    const workAddLine = await call('POST', '/erp/api/order-changes', {
      order_type: 'work_order', order_id: Number(workOrder.id), title: '新增生产明细',
      lines: [{
        line_id: Number(workMaterials[0].id), required_qty: Number(workMaterials[0].required_qty) + 1,
        unit_cost: Number(workMaterials[0].unit_cost),
      }, { material_id: materialIds[0], required_qty: 1, unit_cost: 1 }],
    })
    expect('生产订单新增明细被拒绝', workAddLine.status === 400 && /不支持新增或删除/.test(workAddLine.data.error),
      workAddLine.data && workAddLine.data.error)
    run('UPDATE work_order_materials SET issued_qty = 0 WHERE id = ?', [Number(workMaterials[0].id)])
    run("UPDATE work_orders SET status = 'closed' WHERE id = ?", [Number(workOrder.id)])
    const workClosedCreate = await call('POST', '/erp/api/order-changes', {
      order_type: 'work_order', order_id: Number(workOrder.id), title: '已关闭工单变更',
      header: { qty: 15 },
    })
    expect('已关闭生产订单不能发起变更', workClosedCreate.status === 400 && /已关闭/.test(workClosedCreate.data.error),
      workClosedCreate.data && workClosedCreate.data.error)
    run("UPDATE work_orders SET status = 'planned' WHERE id = ?", [Number(workOrder.id)])

    /* -------------------- 校验 / 列表 / 权限 / 审计 -------------------- */
    const badType = await call('POST', '/erp/api/order-changes', {
      order_type: 'unknown_order', order_id: Number(guardOrder.id), title: '类型非法',
    })
    expect('非法订单类型被拒绝', badType.status === 400 && /订单类型不合法/.test(badType.data.error), badType.data && badType.data.error)
    const badTitle = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: Number(guardOrder.id), title: '',
    })
    expect('缺少变更标题被拒绝', badTitle.status === 400 && /变更标题不能为空/.test(badTitle.data.error))
    const noDiff = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: Number(salesOrder.id), title: '没有差异的变更',
    })
    expect('变更前后无差异被拒绝', noDiff.status === 400 && /没有差异/.test(noDiff.data.error), noDiff.data && noDiff.data.error)
    const missingOrder = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: 99999999, title: '源订单不存在',
    })
    expect('源订单不存在被拒绝', missingOrder.status === 400 && /销售订单不存在/.test(missingOrder.data.error))
    const missingDetail = await call('GET', '/erp/api/order-changes/99999999')
    expect('变更单不存在返回 400', missingDetail.status === 400 && /订单变更不存在/.test(missingDetail.data.error))
    const meta = await call('GET', '/erp/api/order-changes/meta')
    expect('类型与状态字典完整', meta.status === 200 && meta.data.types.length === 3 &&
      meta.data.statuses.length === 6 && meta.data.priorities.length === 3)

    const listAll = await call('GET', '/erp/api/order-changes?pageSize=100')
    expect('订单变更列表返回总数与状态汇总', listAll.status === 200 && listAll.data.total >= 5 &&
      listAll.data.summary.total === listAll.data.total && listAll.data.summary.applied >= 3 &&
      listAll.data.summary.rejected >= 1 && listAll.data.summary.cancelled >= 1,
    JSON.stringify(listAll.data.summary))
    expect('列表汇总按订单类型分组', listAll.data.summary.by_type.sales_order >= 2 &&
      listAll.data.summary.by_type.purchase_order >= 2 && listAll.data.summary.by_type.work_order >= 1)
    const listSalesApplied = await call('GET', '/erp/api/order-changes?orderType=sales_order&status=applied&pageSize=100')
    expect('列表按类型与状态筛选', listSalesApplied.status === 200 && listSalesApplied.data.rows.length >= 1 &&
      listSalesApplied.data.rows.every((row) => row.order_type === 'sales_order' && row.status === 'applied'))
    const listWork = await call('GET', '/erp/api/order-changes?orderType=work_order&pageSize=100')
    expect('列表按生产订单类型筛选', listWork.status === 200 && listWork.data.rows.every((row) => row.order_type === 'work_order') &&
      listWork.data.rows.some((row) => row.number === workChange.number))
    const listKeyword = await call('GET', '/erp/api/order-changes?q=' + encodeURIComponent(salesChange.number))
    expect('列表按变更编号搜索', listKeyword.status === 200 && listKeyword.data.rows.length === 1 &&
      listKeyword.data.rows[0].id === Number(salesChange.id))
    const listOrder = await call('GET', '/erp/api/order-changes?orderId=' + Number(salesOrder.id))
    expect('列表按源订单筛选', listOrder.status === 200 && listOrder.data.rows.every((row) => Number(row.order_id) === Number(salesOrder.id)))
    const badStatus = await call('GET', '/erp/api/order-changes?status=unknown')
    expect('非法状态筛选被拒绝', badStatus.status === 400 && /变更状态不合法/.test(badStatus.data.error))

    // 权限：出纳只读、无业务单据写权限
    store.setCurrentUser(Number(cashier.id))
    const cashierList = await call('GET', '/erp/api/order-changes')
    expect('出纳可只读订单变更列表', cashierList.status === 200 && cashierList.data.ok)
    const cashierDetail = await call('GET', '/erp/api/order-changes/' + salesChange.id)
    expect('出纳可只读订单变更详情', cashierDetail.status === 200 && cashierDetail.data.ok)
    const cashierCreate = await call('POST', '/erp/api/order-changes', {
      order_type: 'sales_order', order_id: Number(salesOrder.id), title: '出纳越权创建',
    })
    expect('出纳创建订单变更返回 403', cashierCreate.status === 403 && /业务单据/.test(cashierCreate.data.error),
      cashierCreate.data && cashierCreate.data.error)
    const cashierApply = await call('POST', '/erp/api/order-changes/' + salesChange.id + '/apply')
    expect('出纳应用订单变更返回 403', cashierApply.status === 403)
    store.setCurrentUser(Number(admin.id))

    // 旧账套升级：v29 账套没有 order_changes 表，打开后由 SCHEMA_SQL 补表并推进版本号
    const legacyDir = path.join(HOME, 'legacy', 'plugins', 'planb-erp')
    fs.mkdirSync(legacyDir, { recursive: true })
    const legacyStore = new ErpStore({ pluginDir: legacyDir, config: {}, logger })
    legacyStore.open()
    const legacyFile = legacyStore.settings.dbPath
    legacyStore.close()
    const { DatabaseSync } = await import('node:sqlite')
    const legacyRaw = new DatabaseSync(legacyFile)
    legacyRaw.exec('DROP TABLE IF EXISTS order_changes')
    legacyRaw.prepare("UPDATE app_meta SET value = '29' WHERE key = 'schema_version'").run()
    const legacyTables = legacyRaw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'order_changes'").all()
    legacyRaw.close()
    expect('旧账套夹具：已移除 order_changes 表并降级到 29', legacyTables.length === 0)
    const upgradedStore = new ErpStore({ pluginDir: legacyDir, config: {}, logger })
    upgradedStore.open()
    const upgradedDb = upgradedStore.requireDb()
    const upgradedVersion = upgradedDb.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").get()
    const upgradedTable = upgradedDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'order_changes'").get()
    const upgradedIndexes = upgradedDb.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'order_changes'").all().map((row) => row.name)
    expect('旧账套升级：结构版本推进到 ' + SCHEMA_VERSION + ' 并重建 order_changes',
      Boolean(upgradedVersion) && String(upgradedVersion.value) === String(SCHEMA_VERSION) && Boolean(upgradedTable) &&
      upgradedIndexes.some((name) => name.includes('order_changes_order')), upgradedIndexes.join(','))
    upgradedStore.close()

    // 审计：创建、提交、批准、驳回、应用、作废都留痕
    const auditActions = allRows("SELECT action FROM audit_logs WHERE entity = 'order_change'").map((row) => row.action)
    for (const action of ['order.change.create', 'order.change.submit', 'order.change.approve',
      'order.change.reject', 'order.change.apply', 'order.change.cancel']) {
      expect('写审计：' + action, auditActions.includes(action), '共 ' + auditActions.length + ' 条')
    }
    const applyAudit = one("SELECT detail FROM audit_logs WHERE action = 'order.change.apply' ORDER BY id DESC LIMIT 1")
    expect('应用审计包含明细更新数量', Boolean(applyAudit) && /明细更新/.test(String(applyAudit.detail)), applyAudit && applyAudit.detail)

    /* -------------------- 页面静态检查 / JSX 构建 / 服务端渲染 -------------------- */
    const pageSource = fs.readFileSync(path.join(PLUGIN, PAGE_FILE), 'utf8')
    expect('页面包含三种订单类型页签', pageSource.includes('销售订单') && pageSource.includes('采购订单') && pageSource.includes('生产订单') &&
      pageSource.includes('Tabs') && pageSource.includes('/order-changes/meta'))
    expect('页面新建变更加载源订单头与明细', pageSource.includes('/sales/orders') && pageSource.includes('/purchase/orders') &&
      pageSource.includes('/production/work-orders') && pageSource.includes('sourceRow') && pageSource.includes('applySourceDetail'))
    expect('页面可编辑交期 / 数量 / 单价 / 备注', pageSource.includes('delivery_date') && pageSource.includes('arrival_date') &&
      pageSource.includes('plan_start') && pageSource.includes('plan_end') && pageSource.includes('qty') &&
      pageSource.includes('price') && pageSource.includes('remark'))
    expect('页面详情展示变更前后头字段差异与明细差异', pageSource.includes('变更前') && pageSource.includes('变更后') &&
      pageSource.includes('header_changes') && pageSource.includes('line_changes') &&
      pageSource.includes('新增') && pageSource.includes('删除') && pageSource.includes('修改'))
    expect('页面明细差异显示数量与单价变化', pageSource.includes("'数量'") || pageSource.includes('数量：') ||
      pageSource.includes('数量变化') || pageSource.includes('数量 / 单价变化'))
    expect('页面提供提交 / 批准 / 驳回 / 应用 / 作废操作', pageSource.includes('/submit') && pageSource.includes('/approve') &&
      pageSource.includes('/reject') && pageSource.includes('/apply') && pageSource.includes('/cancel'))
    expect('页面具备空 / 载 / 错三态与 CSV 导出', pageSource.includes('emptyTitle') && pageSource.includes('loading') &&
      pageSource.includes('ErrorBlock') && pageSource.includes('downloadCsv'))
    const routeSource = fs.readFileSync(path.join(PLUGIN, ROUTE_FILE), 'utf8')
    expect('路由文件写审计并限制写权限由路由器统一拦截', routeSource.includes('api.audit') &&
      routeKeys.every((key) => key.startsWith('GET') || key.startsWith('POST')))

    let bundler = null
    try { bundler = await import(path.join(REPO, 'node_modules/esbuild/lib/main.js')) } catch { bundler = null }
    if (!bundler) {
      console.log('  - 跳过页面 JSX 构建与服务端渲染检查（未找到 esbuild）')
    } else {
      let buildError = ''
      try {
        await bundler.build({
          entryPoints: [path.join(PLUGIN, PAGE_FILE)],
          bundle: true,
          write: false,
          format: 'esm',
          platform: 'browser',
          jsx: 'automatic',
          loader: { '.js': 'jsx' },
          external: ['react', 'react/jsx-runtime', 'react-dom'],
          logLevel: 'silent',
        })
      } catch (error) {
        buildError = String(error && error.message ? error.message : error)
      }
      expect('订单变更页面 JSX 可构建', buildError === '', buildError)
      const ssrDir = path.join(HOME, 'ssr')
      fs.mkdirSync(ssrDir, { recursive: true })
      const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
      const entryFile = path.join(ssrDir, 'entry.jsx')
      fs.writeFileSync(entryFile, `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import OrderChangesPage from '${clientDir}/pages/production/order-changes.jsx'
const context = {
  bootstrap: { company: {}, periods: [], currentPeriod: '2026-12' },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'order-changes', pageInfo: {}, navigate: () => {},
  currentPeriod: '2026-12', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write', 'system.manage'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
export function renderAll() {
  return renderToStaticMarkup(<ErpContext.Provider value={context}><OrderChangesPage /></ErpContext.Provider>)
}
`)
      const ssrFile = path.join(ssrDir, 'bundle.cjs')
      let ssrHtml = ''
      let ssrError = ''
      try {
        await bundler.build({
          entryPoints: [entryFile], bundle: true, outfile: ssrFile, platform: 'node', format: 'cjs',
          jsx: 'automatic', nodePaths: [path.join(REPO, 'node_modules')], logLevel: 'silent',
        })
        global.window = {
          __ERP_CONTEXT__: { page: 'order-changes', user: '张慧', org: '默认组织' },
          localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
          addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
        }
        global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
        const nodeRequire = createRequire(path.join(REPO, 'package.json'))
        ssrHtml = String(nodeRequire(ssrFile).renderAll())
      } catch (error) {
        ssrError = String(error && error.stack ? error.stack : error)
      }
      expect('订单变更页面可服务端渲染', ssrError === '' && ssrHtml.includes('订单变更') &&
        ssrHtml.includes('新建变更') && ssrHtml.includes('销售订单') && ssrHtml.includes('采购订单') && ssrHtml.includes('生产订单'),
      ssrError ? ssrError.slice(0, 600) : 'HTML ' + ssrHtml.length + ' 字符')
    }
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve))
    try { store.close() } catch { /* 已关闭 */ }
    fs.rmSync(HOME, { recursive: true, force: true })
  }

  console.log('')
  if (failed) {
    console.log('验收失败：通过 ' + passed + ' 项，失败 ' + failed + ' 项')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
    return
  }
  console.log('验收通过：共 ' + passed + ' 项')
}

main().catch((error) => {
  console.error('验收脚本异常：' + String(error && error.stack ? error.stack : error))
  try { fs.rmSync(HOME, { recursive: true, force: true }) } catch { /* 清理失败不覆盖原始错误 */ }
  process.exitCode = 1
})