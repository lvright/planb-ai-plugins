#!/usr/bin/env node
/**
 * planb-erp 宿主与客户端构建验收。
 *
 * 覆盖：插件清单、演示数据勾稽（凭证借贷、试算平衡、应收应付与总账、库存与总账）、
 * 凭证引擎主流程、期间校验、备份/恢复、存储迁移、回环接口、AQL 抽检记录（方案一致、边界校验、
 * 关联检验单、筛选分页与 summary）、PLM 图文档附件（类型白名单、文件头签名、2 MB 上限、
 * 文件读写与清除）、旧账套补表补列与客户端 bundle / 页面服务端渲染。
 * 只使用临时目录，不触碰本机账套。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-verify-' + process.pid)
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
  console.log('planb-erp 验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'))
  expect('plugin.json 清单', manifest.id === 'planb-erp' && manifest.host && manifest.client)
  const files = ['host/index.js', 'host/db/store.js', 'host/db/schema.js', 'host/services/voucher.js', 'client/index.js', 'client/client.jsx', 'scripts/build-client.mjs', 'README.md']
  for (const file of files) expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  const counts = store.counts()
  expect('演示账套已生成', counts.vouchers > 150 && counts.customers >= 8, JSON.stringify(counts))

  const unbalanced = one(`SELECT COUNT(*) AS n FROM (
    SELECT v.id, ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c
    FROM vouchers v JOIN voucher_entries e ON e.voucher_id = v.id
    WHERE v.status = 'posted' GROUP BY v.id HAVING ABS(d - c) > 0.004)`)
  expect('已过账凭证全部借贷平衡', unbalanced.n === 0, '不平衡 ' + unbalanced.n + ' 张')

  const opening = one('SELECT ROUND(SUM(debit), 2) AS d, ROUND(SUM(credit), 2) AS c FROM opening_balances')
  expect('期初余额平衡', Math.abs(opening.d - opening.c) < 0.005, opening.d + ' / ' + opening.c)

  const periods = all("SELECT DISTINCT v.period FROM vouchers v WHERE v.status = 'posted' ORDER BY v.period")
  let periodBad = 0
  for (const row of periods) {
    const totals = one(`SELECT ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c FROM voucher_entries e
      JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND v.period = ?`, [row.period])
    if (!totals || Math.abs(totals.d - totals.c) > 0.004) periodBad += 1
  }
  expect('各期间借方合计 = 贷方合计', periodBad === 0, '异常期间 ' + periodBad + ' 个')

  const arGl = one(`SELECT ROUND(COALESCE(SUM(e.debit - e.credit), 0), 2) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND e.account_code = '1122'`)
  const arOpen = one("SELECT ROUND(COALESCE(SUM(debit - credit), 0), 2) AS n FROM opening_balances WHERE account_code = '1122'")
  const arRows = one('SELECT ROUND(COALESCE(SUM(balance), 0), 2) AS n FROM receivables')
  expect('应收明细与总账一致', Math.abs(round(arGl.n + arOpen.n) - arRows.n) < 0.02, round(arGl.n + arOpen.n) + ' / ' + arRows.n)

  const apGl = one(`SELECT ROUND(COALESCE(SUM(e.credit - e.debit), 0), 2) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND e.account_code = '2202'`)
  const apOpen = one("SELECT ROUND(COALESCE(SUM(credit - debit), 0), 2) AS n FROM opening_balances WHERE account_code = '2202'")
  const apRows = one('SELECT ROUND(COALESCE(SUM(balance), 0), 2) AS n FROM payables')
  expect('应付明细与总账一致', Math.abs(round(apGl.n + apOpen.n) - apRows.n) < 0.02, round(apGl.n + apOpen.n) + ' / ' + apRows.n)

  const invGl = one(`SELECT ROUND(COALESCE(SUM(e.debit - e.credit), 0), 2) AS n FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND e.account_code IN ('1403', '1405')`)
  const invOpen = one("SELECT ROUND(COALESCE(SUM(debit - credit), 0), 2) AS n FROM opening_balances WHERE account_code IN ('1403', '1405')")
  const stock = one('SELECT ROUND(COALESCE(SUM(cost_amount), 0), 2) AS n FROM inventory_stock')
  expect('库存金额与总账一致', Math.abs(round(invGl.n + invOpen.n) - stock.n) < 0.05, round(invGl.n + invOpen.n) + ' / ' + stock.n)

  const closeInfo = await import(path.join(PLUGIN, 'host/services/voucher.js'))
  const closedPeriod = '2026-01'
  let closedBlocked = false
  try {
    closeInfo.createVoucher(db, {
      date: closedPeriod + '-15', type_code: '记', summary: '验收：结账期间不可录入',
      entries: [
        { account_code: '1001', debit: 1, summary: '现金' },
        { account_code: '2241', credit: 1, summary: '其他应付' },
      ],
    })
  } catch (error) {
    closedBlocked = /结账/.test(String(error && error.message))
  }
  expect('已结账期间拒绝录入凭证', closedBlocked)

  let unbalancedBlocked = false
  try {
    closeInfo.createVoucher(db, {
      date: '2026-12-08', type_code: '记', summary: '验收：不平衡',
      entries: [
        { account_code: '1001', debit: 10, summary: '现金' },
        { account_code: '2241', credit: 9, summary: '其他应付' },
      ],
    })
  } catch (error) {
    unbalancedBlocked = /借贷不平衡/.test(String(error && error.message))
  }
  expect('不平衡凭证被拒绝', unbalancedBlocked)

  const draft = closeInfo.createVoucher(db, {
    date: '2026-12-08', type_code: '记', summary: '验收：凭证引擎主流程',
    entries: [
      { account_code: '1001', debit: 1000, summary: '现金' },
      { account_code: '2241', credit: 1000, summary: '其他应付' },
    ],
  })
  const audited = closeInfo.auditVoucher(db, draft.id, '验收员')
  const posted = closeInfo.postVoucher(db, audited.id)
  expect('凭证创建→审核→过账', posted.status === 'posted' && posted.number, posted.number)
  const trial = one(`SELECT ROUND(SUM(e.debit), 2) AS d, ROUND(SUM(e.credit), 2) AS c FROM voucher_entries e
    JOIN vouchers v ON v.id = e.voucher_id WHERE v.status = 'posted' AND v.period = '2026-12'`)
  expect('过账后试算仍然平衡', Math.abs(trial.d - trial.c) < 0.004)
  const unposted = closeInfo.unpostVoucher(db, posted.id)
  expect('反过账回到已审核', unposted.status === 'audited')
  closeInfo.removeAutoVouchers(db, 'verify', 'none')

  const backup = await store.backup({ dir: path.join(HOME, 'backups'), name: 'verify' })
  expect('创建数据库备份', fs.existsSync(backup.file) && backup.size > 0, backup.file)
  const list = store.listBackups(path.join(HOME, 'backups'))
  expect('备份列表可读取', list.rows.length >= 1)
  const switched = await store.switchDatabase({ path: path.join(HOME, 'moved', 'planb-erp.sqlite'), mode: 'move' })
  expect('迁移数据库到新位置', switched.changed && store.info().dbPath.indexOf('moved') >= 0)
  const movedCounts = store.counts()
  expect('迁移后数据完整', movedCounts.vouchers === counts.vouchers + 1, JSON.stringify(movedCounts))
  const restored = await store.restore(backup.file)
  expect('从备份恢复数据库', restored.storage.exists && fs.existsSync(restored.storage.dbPath))

  const { apply } = await import(path.join(PLUGIN, 'host/index.js'))
  const routes = []
  const toolNames = []
  const ctx = {
    dir: PLUGIN_DIR,
    logger,
    tools: { register({ definition }) { toolNames.push(definition.name); return () => {} } },
    webServer: {
      register(input) { routes.push(input); return () => {} },
      tapIndex() { return () => {} },
    },
  }
  const cleanup = apply(ctx, {})
  expect('AI 工具已注册', toolNames.includes('erp_query') && toolNames.includes('erp_manage'), toolNames.join(','))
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
  const ping = await call('GET', '/erp/api/ping')
  expect('回环服务 ping', ping.status === 200 && ping.data.ok)
  const bootstrap = await call('GET', '/erp/api/bootstrap')
  expect('bootstrap 返回公司与期间', bootstrap.data.ok && bootstrap.data.company && bootstrap.data.periods.length >= 12)
  const customers = await call('GET', '/erp/api/basedata/customers?pageSize=1000')
  expect('客户列表接口', customers.data.ok && Array.isArray(customers.data.rows) && customers.data.rows.length >= 8)
  const accounts = await call('GET', '/erp/api/basedata/accounts/tree?withBalance=1&period=2026-12')
  expect('会计科目树接口', accounts.data.ok && Array.isArray(accounts.data.rows) && accounts.data.rows.length > 0)
  const created = await call('POST', '/erp/api/basedata/customers', { code: 'VERIFY-01', name: '验收客户', status: 'active' })
  expect('新增基础资料', created.data.ok && created.data.row.code === 'VERIFY-01')
  const removed = await call('DELETE', '/erp/api/basedata/customers/' + created.data.row.id)
  expect('删除基础资料', removed.data.ok && removed.data.deleted)
  const storageInfo = await call('GET', '/erp/api/storage')
  expect('存储信息接口', storageInfo.data.ok && storageInfo.data.storage.dbPath)
  const backupApi = await call('POST', '/erp/api/storage/backup', { name: 'verify-api' })
  expect('备份接口', backupApi.data.ok && backupApi.data.backup.file)
  const dashboard = await call('GET', '/erp/api/dashboard?period=2026-12')
  expect('看板接口', dashboard.data.ok && dashboard.data.kpi)
  const trialBalance = await call('GET', '/erp/api/accounting/trial-balance?period=2026-12')
  expect('科目余额表接口', trialBalance.data.ok && Array.isArray(trialBalance.data.rows))
  const balanceSheet = await call('GET', '/erp/api/accounting/balance-sheet?period=2026-12')
  expect('资产负债表接口', balanceSheet.data.ok && balanceSheet.data.totals)
  const periodsApi = await call('GET', '/erp/api/accounting/periods')
  expect('会计期间接口', periodsApi.data.ok && Array.isArray(periodsApi.data.rows))

  const flowSummary = await call('GET', '/erp/api/flow/summary')
  expect('订单流程汇总接口', flowSummary.data.ok && flowSummary.data.sales && flowSummary.data.purchase)
  const flowSales = await call('GET', '/erp/api/flow/orders?type=sales&pageSize=10')
  expect('销售订单链路列表', flowSales.data.ok && Array.isArray(flowSales.data.rows) && flowSales.data.rows.length > 0 && Array.isArray(flowSales.data.rows[0].steps))
  const flowPurchase = await call('GET', '/erp/api/flow/orders?type=purchase&pageSize=10')
  expect('采购订单链路列表', flowPurchase.data.ok && Array.isArray(flowPurchase.data.rows) && flowPurchase.data.rows.length > 0)
  const flowDetail = await call('GET', '/erp/api/flow/orders/sales/' + flowSales.data.rows[0].id)
  expect('订单链路详情与可下推步骤', flowDetail.data.ok && Array.isArray(flowDetail.data.available_pushes) && flowDetail.data.available_pushes.length > 0 && Array.isArray(flowDetail.data.timeline))
  const traceSearch = await call('GET', '/erp/api/trace/search?q=' + encodeURIComponent('FG-CTRL-101'))
  expect('条码搜索接口', traceSearch.data.ok && Array.isArray(traceSearch.data.matches) && traceSearch.data.matches.length > 0)
  const traceMaterial = traceSearch.data.matches.find((item) => item.type === 'material') || traceSearch.data.matches[0]
  const traceEntity = await call('GET', '/erp/api/trace/entity?type=' + traceMaterial.type + '&id=' + traceMaterial.id)
  expect('全链路追溯实体', traceEntity.data.ok && traceEntity.data.entity && Array.isArray(traceEntity.data.timeline) && Array.isArray(traceEntity.data.related))
  const traceBarcode = await call('GET', '/erp/api/trace/barcode?type=material&id=' + traceMaterial.id)
  expect('条码标签数据', traceBarcode.data.ok && traceBarcode.data.format === 'CODE128' && Boolean(traceBarcode.data.value))
  const traceLookup = await call('GET', '/erp/api/trace/lookup?code=' + encodeURIComponent(traceBarcode.data.value))
  expect('条码精确查找', traceLookup.data.ok && traceLookup.data.found !== false && traceLookup.data.entity)

  const mesDashboard = await call('GET', '/erp/api/mes/dashboard?period=2026-12')
  expect('MES 看板接口', mesDashboard.data.ok && mesDashboard.data.kpi && mesDashboard.data.trend.length > 0)
  const mesWorkOrders = await call('GET', '/erp/api/mes/work-orders?page=1&pageSize=20')
  expect('MES 工单列表', mesWorkOrders.data.ok && Array.isArray(mesWorkOrders.data.rows) && mesWorkOrders.data.rows.length > 0)
  const mesSchedule = await call('GET', '/erp/api/mes/schedule')
  expect('MES 排产接口', mesSchedule.data.ok && Array.isArray(mesSchedule.data.centers) && mesSchedule.data.centers.length > 0)
  const mesQuality = await call('GET', '/erp/api/mes/quality?period=2026-12')
  expect('MES 质量追溯接口', mesQuality.data.ok && Array.isArray(mesQuality.data.rows) && Array.isArray(mesQuality.data.pareto))
  const mesPayroll = await call('GET', '/erp/api/mes/payroll?period=2026-12')
  expect('MES 计件工资接口', mesPayroll.data.ok && Array.isArray(mesPayroll.data.rows) && mesPayroll.data.rows.length > 0)
  const mesFulfillment = await call('GET', '/erp/api/mes/fulfillment')
  expect('MES 订单履约接口', mesFulfillment.data.ok && Array.isArray(mesFulfillment.data.sales) && Array.isArray(mesFulfillment.data.shipments))
  const mesMaster = await call('GET', '/erp/api/mes/master')
  expect('MES 车间基础接口', mesMaster.data.ok && mesMaster.data.workCenters.length > 0 && mesMaster.data.routes.length > 0)

  const mesWorkOrder = await call('POST', '/erp/api/mes/work-orders', {
    date: '2026-12-08', material_id: 13, bom_id: 3, qty: 3,
    plan_start: '2026-12-08', plan_end: '2026-12-12', workshop: '装配线', priority: 'normal', remark: '验收 MES 工单',
  })
  expect('MES 新建工单', mesWorkOrder.data.ok && mesWorkOrder.data.row && mesWorkOrder.data.row.number, mesWorkOrder.data.row && mesWorkOrder.data.row.number)
  const duplicateNumber = await call('GET', '/erp/api/mes/work-orders?q=' + encodeURIComponent(mesWorkOrder.data.row.number))
  expect('MES 工单号不重复', duplicateNumber.data.ok && duplicateNumber.data.rows.filter((row) => row.number === mesWorkOrder.data.row.number).length === 1)
  if (mesWorkOrder.data && mesWorkOrder.data.row) {
    await call('POST', '/erp/api/mes/work-orders/' + mesWorkOrder.data.row.id + '/release')
    const mesDetail = await call('GET', '/erp/api/mes/work-orders/' + mesWorkOrder.data.row.id)
    const firstOperation = mesDetail.data.ok && mesDetail.data.operations[0]
    expect('MES 工单详情带工序', Boolean(firstOperation) && mesDetail.data.operations.length >= 3)
    if (firstOperation) {
      const mesReport = await call('POST', '/erp/api/mes/reports', {
        work_order_id: mesWorkOrder.data.row.id, operation_id: firstOperation.id, operator_id: 10,
        good_qty: 2, defect_qty: 1, defect_type: '外观划伤', defect_reason: '搬运', hours: 1.5, remark: '验收报工',
      })
      expect('MES 扫码报工', mesReport.data.ok && mesReport.data.report && mesReport.data.report.id, mesReport.data.error)
      expect('MES 报工联动领料', mesReport.data.ok && Number(mesReport.data.materialCost) > 0, 'materialCost=' + (mesReport.data.materialCost || 0))
      const mesStock = await call('GET', '/erp/api/inventory/stock?pageSize=500')
      const mesAccounts = await call('GET', '/erp/api/accounting/accounts?period=2026-12')
      const mesBalance = (code) => {
        const row = mesAccounts.data.rows.find((item) => item.code === code)
        return row ? Number(row.balance) : 0
      }
      const mesStockAmount = mesStock.data.rows.reduce((sum, row) => sum + Number(row.cost_amount), 0)
      expect('MES 报工后库存=总账', Math.abs(mesStockAmount - (mesBalance('1403') + mesBalance('1405'))) < 0.05, mesStockAmount + ' / ' + (mesBalance('1403') + mesBalance('1405')))
      const mesQualityAfter = await call('GET', '/erp/api/mes/quality?period=2026-12')
      expect('MES 不良生成质量事件', mesQualityAfter.data.ok && mesQualityAfter.data.rows.some((row) => Number(row.qty) === 1 && row.defect_type === '外观划伤'))
      const mesPending = mesQualityAfter.data.rows.find((row) => row.disposition === 'pending')
      if (mesPending) {
        const disposed = await call('POST', '/erp/api/mes/quality/' + mesPending.id + '/disposition', { disposition: 'rework', handler: '验收员', remark: '返修' })
        expect('MES 质量处置', disposed.data.ok && disposed.data.row && disposed.data.row.disposition === 'rework')
      }
      const mesTrial = await call('GET', '/erp/api/accounting/trial-balance?period=2026-12')
      expect('MES 报工后试算平衡', mesTrial.data.ok && mesTrial.data.balanced === true)
    }
  }

  const domainGets = [
    ['应收单列表', '/erp/api/ar/receivables?page=1&pageSize=10'],
    ['收款单列表', '/erp/api/ar/receipts?page=1'],
    ['应收账龄', '/erp/api/ar/aging'],
    ['应付单列表', '/erp/api/ap/payables?page=1'],
    ['付款单列表', '/erp/api/ap/payments?page=1'],
    ['应付账龄', '/erp/api/ap/aging'],
    ['固定资产卡片', '/erp/api/assets/assets?page=1'],
    ['固定资产汇总', '/erp/api/assets/summary'],
    ['折旧预览', '/erp/api/assets/depreciation/preview?period=2026-12'],
    ['出纳账户', '/erp/api/cash/accounts?period=2026-12'],
    ['现金日记账', '/erp/api/cash/journal?accountCode=1001&period=2026-12'],
    ['银行对账单', '/erp/api/cash/bank-statements?period=2026-12'],
    ['余额调节表', '/erp/api/cash/reconciliation?period=2026-12&bankAccountId=1'],
    ['预算编制', '/erp/api/budget/budgets?year=2026&period=2026-12'],
    ['预算执行', '/erp/api/budget/execution?year=2026&period=2026-12'],
    ['发票管理', '/erp/api/tax/invoices?period=2026-12'],
    ['增值税汇总', '/erp/api/tax/vat-summary?period=2026-12'],
    ['税务申报', '/erp/api/tax/filings?year=2026'],
    ['成本汇总', '/erp/api/cost/summary?period=2026-12'],
    ['工资期间', '/erp/api/payroll/periods?year=2026'],
    ['工资明细', '/erp/api/payroll/periods/2026-12'],
    ['销售订单', '/erp/api/sales/orders?page=1'],
    ['采购订单', '/erp/api/purchase/orders?page=1'],
    ['库存查询', '/erp/api/inventory/stock'],
    ['库存预警', '/erp/api/inventory/warnings'],
    ['出入库流水', '/erp/api/inventory/movements?page=1'],
    ['物料清单', '/erp/api/production/boms'],
    ['生产订单', '/erp/api/production/work-orders?page=1'],
    ['质量检验', '/erp/api/quality/inspections?page=1'],
    ['综合报表', '/erp/api/reports/overview?period=2026-12'],
    ['销售分析', '/erp/api/reports/sales?from=2026-01&to=2026-12'],
    ['采购分析', '/erp/api/reports/purchase?from=2026-01&to=2026-12'],
    ['库存分析', '/erp/api/reports/inventory'],
    ['生产分析', '/erp/api/reports/production?period=2026-12'],
    ['利润分析', '/erp/api/reports/profit?period=2026-12'],
    ['资金分析', '/erp/api/reports/cash?period=2026-12'],
    ['税务报表', '/erp/api/reports/tax?year=2026'],
    ['结转预览', '/erp/api/accounting/closing/preview?period=2026-12'],
    ['财务分析', '/erp/api/accounting/financial-analysis?period=2026-12'],
    ['总账', '/erp/api/accounting/general-ledger?period=2026-12'],
    ['明细账', '/erp/api/accounting/detail-ledger?account=1001&period=2026-12'],
    ['现金流量表', '/erp/api/accounting/cash-flow?period=2026-12'],
  ]
  for (const [label, routePath] of domainGets) {
    const result = await call('GET', routePath)
    expect('接口：' + label, result.status === 200 && result.data && result.data.ok)
  }

  // 原有用例：销售订单确认改为先按审批流程审批通过再确认
  // 备份/迁移会重建数据库连接，这里用 store 当前连接查询，避免使用验收开始时的旧句柄
  const liveOne = (sql, params = []) => store.requireDb().prepare(sql).get(...params) || null
  const liveRun = (sql, params = []) => store.requireDb().prepare(sql).run(...params)
  const adminUser = liveOne("SELECT id, display_name FROM users WHERE username = 'admin'")
  const accountantUser = liveOne("SELECT id, display_name FROM users WHERE username = 'accountant'")

  // AQL 抽检记录：方案一致、边界校验、关联检验单、列表筛选分页、summary、审计与写权限
  const samplingModule = await import(path.join(PLUGIN, 'host/services/quality-sampling.js'))
  const samplingPlans = await call('GET', '/erp/api/quality/sampling-plans?lotSize=500&defectives=2')
  expect('抽样记录：方案表返回检验标准', samplingPlans.status === 200 && samplingPlans.data.ok &&
    Array.isArray(samplingPlans.data.rows) && samplingPlans.data.rows.length >= 3)
  const samplingStandard = samplingPlans.data.rows.find((row) => row.standard_code === 'QS-0001') || samplingPlans.data.rows[0]
  const samplingStandardId = Number(samplingStandard.standard_id)
  const basePlan = await call('GET', '/erp/api/quality/sampling-plan?standardId=' + samplingStandardId + '&lotSize=500&defectives=2')
  expect('抽样记录：方案接口返回 Ac / Re 与判定', basePlan.data.ok &&
    basePlan.data.accept_number >= 0 && basePlan.data.reject_number === basePlan.data.accept_number + 1 &&
    basePlan.data.sample_size === samplingStandard.sample_size, JSON.stringify({
      sample: basePlan.data.sample_size, ac: basePlan.data.accept_number, verdict: basePlan.data.verdict }))
  const baseRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 2,
  })
  const baseRecordRow = baseRecord.data && baseRecord.data.row
  expect('抽样记录：默认按标准抽样数归档且与方案一致', baseRecord.data.ok && Boolean(baseRecordRow) &&
    baseRecordRow.sample_size === basePlan.data.sample_size && baseRecordRow.aql === basePlan.data.aql &&
    baseRecordRow.accept_number === basePlan.data.accept_number &&
    baseRecordRow.reject_number === basePlan.data.reject_number &&
    baseRecordRow.verdict === basePlan.data.verdict &&
    baseRecordRow.standard_code === samplingStandard.standard_code &&
    baseRecordRow.inspector === adminUser.display_name,
  JSON.stringify(baseRecordRow && { sample: baseRecordRow.sample_size, ac: baseRecordRow.accept_number,
    verdict: baseRecordRow.verdict, inspector: baseRecordRow.inspector }))

  const customPlan = await call('GET', '/erp/api/quality/sampling-plan?standardId=' + samplingStandardId +
    '&lotSize=500&sampleSize=40&defectives=3')
  const customRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, sampleSize: 40, defectives: 3, remark: '验收自定义抽样数',
  })
  expect('抽样记录：抽样数可改且与方案计算一致', customPlan.data.ok && customRecord.data.ok &&
    customRecord.data.row.sample_size === 40 &&
    customRecord.data.row.accept_number === customPlan.data.accept_number &&
    customRecord.data.row.reject_number === customPlan.data.reject_number &&
    customRecord.data.row.verdict === customPlan.data.verdict &&
    customRecord.data.row.aql === customPlan.data.aql,
  JSON.stringify(customRecord.data.row && { sample: customRecord.data.row.sample_size, ac: customRecord.data.row.accept_number,
    verdict: customRecord.data.row.verdict }))

  const rejectRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, sampleSize: 20, defectives: 5,
  })
  expect('抽样记录：不合格数超过 Ac 判定拒收', rejectRecord.data.ok &&
    rejectRecord.data.row.verdict === 'reject' && rejectRecord.data.row.accept_number < 5,
  JSON.stringify(rejectRecord.data.row && { ac: rejectRecord.data.row.accept_number, verdict: rejectRecord.data.row.verdict }))
  const notApplicableRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, sampleSize: 0, defectives: 0,
  })
  expect('抽样记录：抽样数为 0 判定不适用', notApplicableRecord.data.ok &&
    notApplicableRecord.data.row.verdict === 'not_applicable' && notApplicableRecord.data.row.sample_size === 0)

  const overLot = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 10, sampleSize: 20, defectives: 0,
  })
  expect('抽样记录：抽样数超过批量 400', overLot.status === 400 && /不能大于批量/.test(overLot.data.error), overLot.data.error)
  const overSample = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, sampleSize: 10, defectives: 20,
  })
  expect('抽样记录：不合格数超过抽样数 400', overSample.status === 400 && /不能超过抽样数/.test(overSample.data.error), overSample.data.error)
  const missingDefectives = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500,
  })
  expect('抽样记录：缺少实测不合格数 400', missingDefectives.status === 400 &&
    /请填写实测不合格数/.test(missingDefectives.data.error), missingDefectives.data.error)
  const badLot = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 0, defectives: 0,
  })
  expect('抽样记录：批量必须大于零 400', badLot.status === 400 && /批量必须是大于零的整数/.test(badLot.data.error), badLot.data.error)
  const missingStandard = await call('POST', '/erp/api/quality/sampling-records', { lotSize: 500, defectives: 0 })
  expect('抽样记录：缺少检验标准 400', missingStandard.status === 400 && /请选择检验标准/.test(missingStandard.data.error), missingStandard.data.error)
  const unknownStandard = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: 99999999, lotSize: 500, defectives: 0,
  })
  expect('抽样记录：检验标准不存在 400', unknownStandard.status === 400 &&
    /检验标准不存在/.test(unknownStandard.data.error), unknownStandard.data.error)
  const mismatchedAql = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 0, aql: 9,
  })
  expect('抽样记录：AQL 与标准不一致 400', mismatchedAql.status === 400 &&
    /AQL 与检验标准不一致/.test(mismatchedAql.data.error), mismatchedAql.data.error)
  const mismatchedAc = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 0, acceptNumber: 99,
  })
  expect('抽样记录：接收数与方案不一致 400', mismatchedAc.status === 400 &&
    /接收数 Ac 与当前抽样方案不一致/.test(mismatchedAc.data.error), mismatchedAc.data.error)
  const badSampledAt = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 0, sampledAt: '2026-02-31',
  })
  expect('抽样记录：非法抽样时间 400', badSampledAt.status === 400 &&
    /抽样时间不是合法日期/.test(badSampledAt.data.error), badSampledAt.data.error)

  // 关联检验单：标准一致才允许，标准冲突与不存在的检验单都拒绝
  const linkedInspection = liveOne(`SELECT i.id, i.number, i.standard_id FROM quality_inspections i
    JOIN quality_standards s ON s.id = i.standard_id ORDER BY i.id LIMIT 1`)
  const otherStandard = samplingPlans.data.rows.find((row) => Number(row.standard_id) !== Number(linkedInspection.standard_id))
  const linkedRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: Number(linkedInspection.standard_id), lotSize: 500, defectives: 0, inspectionId: Number(linkedInspection.id),
  })
  expect('抽样记录：关联检验单记录检验单号', linkedRecord.data.ok &&
    linkedRecord.data.row.inspection_id === Number(linkedInspection.id) &&
    linkedRecord.data.row.inspection_number === linkedInspection.number,
  JSON.stringify(linkedRecord.data.row && { inspection: linkedRecord.data.row.inspection_number }))
  const conflictRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: Number(otherStandard.standard_id), lotSize: 500, defectives: 0, inspectionId: Number(linkedInspection.id),
  })
  expect('抽样记录：检验单标准不一致 400', conflictRecord.status === 400 &&
    /引用的检验标准与记录不一致/.test(conflictRecord.data.error), conflictRecord.data.error)
  const missingInspection = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 0, inspectionId: 99999999,
  })
  expect('抽样记录：检验单不存在 400', missingInspection.status === 400 &&
    /检验单不存在/.test(missingInspection.data.error), missingInspection.data.error)
  const looseInspection = liveOne('SELECT id FROM quality_inspections WHERE standard_id IS NULL ORDER BY id LIMIT 1')
  const looseRecord = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 0, inspectionId: Number(looseInspection.id),
  })
  expect('抽样记录：未引用标准的检验单可关联', looseRecord.data.ok &&
    looseRecord.data.row.inspection_id === Number(looseInspection.id))

  // 列表：分页、标准 / 日期 / 判定筛选、summary 与非法参数
  const samplingList = await call('GET', '/erp/api/quality/sampling-records?page=1&pageSize=3')
  expect('抽样记录：列表返回分页与总数', samplingList.data.ok && samplingList.data.rows.length === 3 &&
    samplingList.data.total >= 5 && samplingList.data.page === 1 && samplingList.data.pageSize === 3,
  'total=' + samplingList.data.total)
  const samplingPageTwo = await call('GET', '/erp/api/quality/sampling-records?page=2&pageSize=3')
  expect('抽样记录：翻页不重复', samplingPageTwo.data.ok && samplingPageTwo.data.rows.length > 0 &&
    !samplingPageTwo.data.rows.some((row) => samplingList.data.rows.some((first) => first.id === row.id)))
  const byStandard = await call('GET', '/erp/api/quality/sampling-records?standardId=' + samplingStandardId + '&pageSize=200')
  expect('抽样记录：按标准筛选', byStandard.data.ok && byStandard.data.rows.length > 0 &&
    byStandard.data.rows.every((row) => Number(row.standard_id) === samplingStandardId))
  const samplingDay = String(baseRecordRow.sampled_at || '').slice(0, 10)
  const byDate = await call('GET', '/erp/api/quality/sampling-records?from=' + samplingDay + '&to=' + samplingDay + '&pageSize=200')
  expect('抽样记录：按抽样日期筛选', byDate.data.ok && byDate.data.rows.length > 0 &&
    byDate.data.rows.every((row) => String(row.sampled_at).slice(0, 10) === samplingDay))
  const byReject = await call('GET', '/erp/api/quality/sampling-records?verdict=reject&pageSize=200')
  expect('抽样记录：按判定筛选', byReject.data.ok && byReject.data.rows.length >= 1 &&
    byReject.data.rows.every((row) => row.verdict === 'reject'))
  const byNotApplicable = await call('GET', '/erp/api/quality/sampling-records?verdict=not_applicable&pageSize=200')
  expect('抽样记录：按不适用筛选', byNotApplicable.data.ok && byNotApplicable.data.rows.length >= 1 &&
    byNotApplicable.data.rows.every((row) => row.verdict === 'not_applicable'))
  const samplingSummary = byStandard.data.summary || {}
  expect('抽样记录：summary 记录数与接收拒收', Number(samplingSummary.total) === Number(byStandard.data.total) &&
    Number(samplingSummary.total) === Number(samplingSummary.accept) + Number(samplingSummary.reject) +
      Number(samplingSummary.not_applicable), JSON.stringify(samplingSummary))
  const expectedRate = Number(samplingSummary.sample_size) > 0
    ? Math.round(Number(samplingSummary.defectives) / Number(samplingSummary.sample_size) * 100 * 10000) / 10000
    : 0
  expect('抽样记录：summary 平均不合格率', Math.abs(Number(samplingSummary.avg_defect_rate) - expectedRate) < 0.0002,
    samplingSummary.avg_defect_rate + ' / ' + expectedRate)
  expect('抽样记录：返回检验标准下拉选项', Array.isArray(byStandard.data.standards) &&
    byStandard.data.standards.length >= 3 && byStandard.data.standards.some((row) => row.code === 'QS-0001'))
  const badVerdict = await call('GET', '/erp/api/quality/sampling-records?verdict=bogus')
  expect('抽样记录：非法判定 400', badVerdict.status === 400 && /判定只能是接收、拒收或不适用/.test(badVerdict.data.error), badVerdict.data.error)
  const badPage = await call('GET', '/erp/api/quality/sampling-records?page=0')
  expect('抽样记录：非法页码 400', badPage.status === 400 && /页码必须是大于零的整数/.test(badPage.data.error), badPage.data.error)
  const badPageSize = await call('GET', '/erp/api/quality/sampling-records?pageSize=999')
  expect('抽样记录：非法每页条数 400', badPageSize.status === 400 && /每页条数必须是 1 到 500/.test(badPageSize.data.error), badPageSize.data.error)
  const badFrom = await call('GET', '/erp/api/quality/sampling-records?from=2026-02-31')
  expect('抽样记录：非法日期 400', badFrom.status === 400 && /开始日期不是合法日期/.test(badFrom.data.error), badFrom.data.error)
  const badRange = await call('GET', '/erp/api/quality/sampling-records?from=2026-12-31&to=2026-01-01')
  expect('抽样记录：日期区间倒置 400', badRange.status === 400 && /开始日期不能晚于结束日期/.test(badRange.data.error), badRange.data.error)
  const badStandardId = await call('GET', '/erp/api/quality/sampling-records?standardId=abc')
  expect('抽样记录：非法标准 ID 400', badStandardId.status === 400 && /检验标准 ID\s*必须是/.test(badStandardId.data.error), badStandardId.data.error)

  // 归档写审计；只读列表对出纳开放，写接口按业务单据权限拦截
  const samplingAudit = liveOne("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.sampling.create'")
  expect('抽样记录：归档写入审计', Number(samplingAudit.n) >= 5, '审计 ' + (samplingAudit && samplingAudit.n) + ' 条')
  const cashierUserRow = liveOne("SELECT id FROM users WHERE username = 'cashier'")
  store.setCurrentUser(Number(cashierUserRow.id))
  const cashierSamplingList = await call('GET', '/erp/api/quality/sampling-records?pageSize=5')
  expect('抽样记录：出纳可只读查询', cashierSamplingList.status === 200 && cashierSamplingList.data.ok)
  const cashierSamplingWrite = await call('POST', '/erp/api/quality/sampling-records', {
    standardId: samplingStandardId, lotSize: 500, defectives: 0,
  })
  expect('抽样记录：出纳写记录被 403 拦截', cashierSamplingWrite.status === 403 &&
    /业务单据/.test(cashierSamplingWrite.data.error), cashierSamplingWrite.data.error)
  store.setCurrentUser(Number(adminUser.id))

  // CAPA 措施日志：增删改与完成 / 重新打开、逾期口径、关闭后限制、非法参数、权限与审计
  const qmsModule = await import(path.join(PLUGIN, 'host/services/qms.js'))
  const dayTextOf = (offset) => {
    const probe = new Date()
    probe.setDate(probe.getDate() + offset)
    const pad = (value) => (value < 10 ? '0' : '') + value
    return probe.getFullYear() + '-' + pad(probe.getMonth() + 1) + '-' + pad(probe.getDate())
  }
  const actionCapa = await call('POST', '/erp/api/quality/capa', {
    title: '验收：CAPA 措施跟踪', problem: '验收问题描述', root_cause: '验收根本原因',
    corrective_action: '验收纠正措施', owner: '吴芳', due_date: dayTextOf(10),
  })
  const actionCapaRow = actionCapa.data && actionCapa.data.row
  expect('CAPA 措施：准备一条待处理 CAPA', actionCapa.data.ok && Boolean(actionCapaRow) &&
    actionCapaRow.status === 'open' && /^CAPA-\d{6}-\d{4}$/.test(String(actionCapaRow.number)),
  actionCapa.data && actionCapa.data.error)
  const actionCapaId = actionCapaRow ? actionCapaRow.id : 0
  const capaActionsPath = '/erp/api/quality/capa/' + actionCapaId + '/actions'

  const emptyActions = await call('GET', capaActionsPath)
  expect('CAPA 措施：空列表返回 CAPA 与零汇总', emptyActions.data.ok && emptyActions.data.rows.length === 0 &&
    emptyActions.data.capa.id === actionCapaId && emptyActions.data.capa.status === 'open' &&
    emptyActions.data.summary.total === 0 && emptyActions.data.summary.open === 0 &&
    emptyActions.data.summary.done === 0 && emptyActions.data.summary.overdue === 0,
  JSON.stringify(emptyActions.data && emptyActions.data.summary))
  const missingCapaActions = await call('GET', '/erp/api/quality/capa/99999999/actions')
  expect('CAPA 措施：CAPA 不存在 400', missingCapaActions.status === 400 &&
    /CAPA 记录不存在/.test(missingCapaActions.data.error), missingCapaActions.data.error)
  const badCapaIdActions = await call('GET', '/erp/api/quality/capa/abc/actions')
  expect('CAPA 措施：非法 CAPA id 400', badCapaIdActions.status === 400 &&
    /CAPA 记录不存在/.test(badCapaIdActions.data.error), badCapaIdActions.data.error)
  const blankAction = await call('POST', capaActionsPath, { owner: '吴芳' })
  expect('CAPA 措施：措施内容必填 400', blankAction.status === 400 &&
    /请填写措施内容/.test(blankAction.data.error), blankAction.data.error)
  const blankWhitespaceAction = await call('POST', capaActionsPath, { action: '   ' })
  expect('CAPA 措施：空白措施内容 400', blankWhitespaceAction.status === 400 &&
    /请填写措施内容/.test(blankWhitespaceAction.data.error), blankWhitespaceAction.data.error)
  const badActionDate = await call('POST', capaActionsPath, { action: '验收：非法日期', due_date: '2026-02-31' })
  expect('CAPA 措施：非法计划完成日期 400', badActionDate.status === 400 &&
    /计划完成日期不是合法日期/.test(badActionDate.data.error), badActionDate.data.error)
  const missingCapaCreate = await call('POST', '/erp/api/quality/capa/99999999/actions', { action: '不存在的 CAPA' })
  expect('CAPA 措施：CAPA 不存在时新增 400', missingCapaCreate.status === 400 &&
    /CAPA 记录不存在/.test(missingCapaCreate.data.error), missingCapaCreate.data.error)

  const overdueAction = await call('POST', capaActionsPath, {
    action: '  返工本批不良品并复核首件  ', due_date: dayTextOf(-2), remark: '返工后全检',
  })
  const overdueActionRow = overdueAction.data && overdueAction.data.row
  expect('CAPA 措施：新增措施缺省责任人为当前操作员', overdueAction.data.ok && Boolean(overdueActionRow) &&
    overdueActionRow.action === '返工本批不良品并复核首件' && overdueActionRow.owner === adminUser.display_name &&
    overdueActionRow.status === 'open' && overdueActionRow.status_label === '未完成' &&
    overdueActionRow.completed_at === '' && overdueActionRow.remark === '返工后全检' &&
    overdueActionRow.capa_number === actionCapaRow.number, JSON.stringify(overdueActionRow && {
      owner: overdueActionRow.owner, status: overdueActionRow.status }))
  expect('CAPA 措施：逾期措施带逾期天数', Boolean(overdueActionRow) && overdueActionRow.is_overdue === 1 &&
    overdueActionRow.overdue_days === 2, JSON.stringify(overdueActionRow && {
      due: overdueActionRow.due_date, overdue: overdueActionRow.overdue_days }))
  const futureAction = await call('POST', capaActionsPath, {
    action: '压接参数纳入工装点检表', owner: '张慧', due_date: dayTextOf(10),
  })
  const futureActionRow = futureAction.data && futureAction.data.row
  expect('CAPA 措施：未到期措施不记逾期且保存责任人', futureAction.data.ok && Boolean(futureActionRow) &&
    futureActionRow.owner === '张慧' && futureActionRow.due_date === dayTextOf(10) &&
    futureActionRow.is_overdue === 0 && futureActionRow.overdue_days === 0,
  JSON.stringify(futureActionRow && { owner: futureActionRow.owner, overdue: futureActionRow.is_overdue }))
  const noDueAction = await call('POST', capaActionsPath, { action: '首件确认纳入压接工序 SOP', owner: '吴芳' })
  const noDueActionRow = noDueAction.data && noDueAction.data.row
  expect('CAPA 措施：计划完成日期可空', noDueAction.data.ok && Boolean(noDueActionRow) &&
    noDueActionRow.due_date === '' && noDueActionRow.is_overdue === 0, noDueAction.data && noDueAction.data.error)

  const actionList = await call('GET', capaActionsPath)
  expect('CAPA 措施：列表汇总未完成与逾期', actionList.data.ok && actionList.data.rows.length === 3 &&
    actionList.data.summary.total === 3 && actionList.data.summary.open === 3 &&
    actionList.data.summary.done === 0 && actionList.data.summary.overdue === 1,
  JSON.stringify(actionList.data && actionList.data.summary))
  expect('CAPA 措施：逾期未完成措施排在最前', actionList.data.ok && actionList.data.rows.length === 3 &&
    actionList.data.rows[0].id === overdueActionRow.id, actionList.data.rows && actionList.data.rows.map((row) => row.id).join(','))

  const completeAction = await call('POST', '/erp/api/quality/capa-actions/' + futureActionRow.id + '/complete')
  expect('CAPA 措施：标记完成写入完成时间', completeAction.data.ok && completeAction.data.row.status === 'done' &&
    completeAction.data.row.status_label === '已完成' && Boolean(completeAction.data.row.completed_at) &&
    completeAction.data.row.is_overdue === 0,
  JSON.stringify(completeAction.data && completeAction.data.row && {
    status: completeAction.data.row.status, at: completeAction.data.row.completed_at }))
  const completeAgain = await call('POST', '/erp/api/quality/capa-actions/' + futureActionRow.id + '/complete')
  expect('CAPA 措施：重复完成 400', completeAgain.status === 400 &&
    /只有未完成的措施可以标记完成/.test(completeAgain.data.error), completeAgain.data.error)
  const reopenAction = await call('POST', '/erp/api/quality/capa-actions/' + futureActionRow.id + '/reopen')
  expect('CAPA 措施：重新打开清空完成时间', reopenAction.data.ok && reopenAction.data.row.status === 'open' &&
    reopenAction.data.row.status_label === '未完成' && reopenAction.data.row.completed_at === '',
  JSON.stringify(reopenAction.data && reopenAction.data.row && {
    status: reopenAction.data.row.status, at: reopenAction.data.row.completed_at }))
  const reopenOpen = await call('POST', '/erp/api/quality/capa-actions/' + futureActionRow.id + '/reopen')
  expect('CAPA 措施：未完成措施不可重新打开 400', reopenOpen.status === 400 &&
    /只有已完成的措施可以重新打开/.test(reopenOpen.data.error), reopenOpen.data.error)
  await call('POST', '/erp/api/quality/capa-actions/' + futureActionRow.id + '/complete')
  const deleteDone = await call('DELETE', '/erp/api/quality/capa-actions/' + futureActionRow.id)
  expect('CAPA 措施：已完成措施不可删除 400', deleteDone.status === 400 &&
    /只有未完成的措施可以删除/.test(deleteDone.data.error), deleteDone.data.error)
  const deleteOpen = await call('DELETE', '/erp/api/quality/capa-actions/' + noDueActionRow.id)
  expect('CAPA 措施：删除未完成措施', deleteOpen.data.ok && deleteOpen.data.deleted === true &&
    deleteOpen.data.capa_id === actionCapaId && deleteOpen.data.capa_number === actionCapaRow.number,
  JSON.stringify(deleteOpen.data))
  const afterDeleteActions = await call('GET', capaActionsPath)
  expect('CAPA 措施：删除后列表与汇总同步', afterDeleteActions.data.ok && afterDeleteActions.data.rows.length === 2 &&
    afterDeleteActions.data.summary.total === 2 && afterDeleteActions.data.summary.open === 1 &&
    afterDeleteActions.data.summary.done === 1, JSON.stringify(afterDeleteActions.data && afterDeleteActions.data.summary))
  const missingActionComplete = await call('POST', '/erp/api/quality/capa-actions/99999999/complete')
  expect('CAPA 措施：措施不存在时完成 400', missingActionComplete.status === 400 &&
    /措施记录不存在/.test(missingActionComplete.data.error), missingActionComplete.data.error)
  const missingActionDelete = await call('DELETE', '/erp/api/quality/capa-actions/99999999')
  expect('CAPA 措施：措施不存在时删除 400', missingActionDelete.status === 400 &&
    /措施记录不存在/.test(missingActionDelete.data.error), missingActionDelete.data.error)

  // 关闭后的 CAPA 只允许查看：新增与完成被拒绝，措施行保持原状态
  const pendingAction = await call('POST', capaActionsPath, {
    action: '供应商 8D 报告跟踪至关闭', owner: '张慧', due_date: dayTextOf(5),
  })
  const pendingActionRow = pendingAction.data && pendingAction.data.row
  await call('POST', '/erp/api/quality/capa/' + actionCapaId + '/start')
  await call('POST', '/erp/api/quality/capa/' + actionCapaId + '/submit')
  const closedCapa = await call('POST', '/erp/api/quality/capa/' + actionCapaId + '/verify', { comment: '验收关闭 CAPA' })
  expect('CAPA 措施：准备已关闭 CAPA', closedCapa.data.ok && closedCapa.data.row.status === 'closed')
  const closedCreate = await call('POST', capaActionsPath, { action: '关闭后新增措施' })
  expect('CAPA 措施：已关闭 CAPA 拒绝新增 400', closedCreate.status === 400 &&
    /已关闭或已作废，不能新增措施/.test(closedCreate.data.error), closedCreate.data.error)
  const closedComplete = await call('POST', '/erp/api/quality/capa-actions/' + pendingActionRow.id + '/complete')
  expect('CAPA 措施：已关闭 CAPA 拒绝完成 400', closedComplete.status === 400 &&
    /已关闭或已作废，不能完成措施/.test(closedComplete.data.error), closedComplete.data.error)
  const closedList = await call('GET', capaActionsPath)
  expect('CAPA 措施：已关闭 CAPA 仍可查看措施', closedList.data.ok && closedList.data.rows.length === 3 &&
    closedList.data.capa.status === 'closed' && closedList.data.summary.open === 2 &&
    closedList.data.summary.done === 1, JSON.stringify(closedList.data && closedList.data.summary))

  // 写权限按 business.write 拦截：出纳可只读查询，新增 / 完成 / 删除 403
  store.setCurrentUser(Number(cashierUserRow.id))
  const cashierCapaActions = await call('GET', capaActionsPath)
  expect('CAPA 措施：出纳可只读查询', cashierCapaActions.status === 200 && cashierCapaActions.data.ok)
  const cashierCreateAction = await call('POST', capaActionsPath, { action: '出纳新增措施' })
  expect('CAPA 措施：出纳新增措施 403', cashierCreateAction.status === 403 &&
    /业务单据/.test(cashierCreateAction.data.error), cashierCreateAction.data.error)
  const cashierCompleteAction = await call('POST', '/erp/api/quality/capa-actions/' + pendingActionRow.id + '/complete')
  expect('CAPA 措施：出纳完成措施 403', cashierCompleteAction.status === 403)
  const cashierDeleteAction = await call('DELETE', '/erp/api/quality/capa-actions/' + pendingActionRow.id)
  expect('CAPA 措施：出纳删除措施 403', cashierDeleteAction.status === 403)
  store.setCurrentUser(Number(adminUser.id))

  const actionAudit = liveOne(`SELECT
      COALESCE(SUM(CASE WHEN action = 'quality.capa.action.create' THEN 1 ELSE 0 END), 0) AS created,
      COALESCE(SUM(CASE WHEN action = 'quality.capa.action.complete' THEN 1 ELSE 0 END), 0) AS completed,
      COALESCE(SUM(CASE WHEN action = 'quality.capa.action.reopen' THEN 1 ELSE 0 END), 0) AS reopened,
      COALESCE(SUM(CASE WHEN action = 'quality.capa.action.delete' THEN 1 ELSE 0 END), 0) AS deleted
    FROM audit_logs WHERE action LIKE 'quality.capa.action.%'`)
  expect('CAPA 措施：新增 / 完成 / 重新打开 / 删除写审计', Number(actionAudit.created) >= 4 &&
    Number(actionAudit.completed) >= 2 && Number(actionAudit.reopened) >= 1 && Number(actionAudit.deleted) >= 1,
  JSON.stringify(actionAudit))
  // 直接调用服务层同样可用（旧账套升级后的迁移测试会复用这份服务）
  const serviceActionList = qmsModule.listCapaActions(store, actionCapaId)
  expect('CAPA 措施：服务层列表与接口一致', serviceActionList.rows.length === 3 &&
    serviceActionList.summary.total === 3 && serviceActionList.capa.status === 'closed')

  const salesOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, salesman: '陈峰', warehouse_id: 2,
    lines: [{ material_id: 11, qty: 1, price: 46000, tax_rate: 13 }],
  })
  expect('新建销售订单', salesOrder.data.ok && salesOrder.data.row && salesOrder.data.row.number, salesOrder.data.row && salesOrder.data.row.number)
  if (salesOrder.data && salesOrder.data.row) {
    const salesConfirmBefore = await call('POST', '/erp/api/sales/orders/' + salesOrder.data.row.id + '/confirm')
    expect('未审批销售订单确认被拒绝', salesConfirmBefore.status === 400 && /需审批通过后才能确认/.test(salesConfirmBefore.data.error), salesConfirmBefore.data.error)
    const salesApproval = await call('POST', '/erp/api/approvals', {
      doc_type: 'sales_order', doc_id: salesOrder.data.row.id, doc_number: salesOrder.data.row.number,
      title: '销售订单确认审批', amount: salesOrder.data.row.total,
    })
    expect('销售订单审批申请提交', salesApproval.data.ok && salesApproval.data.row.node_count === 1 && salesApproval.data.row.ai_precheck_status === 'pass', salesApproval.data.error)
    store.setCurrentUser(Number(accountantUser.id))
    const salesApproved = await call('POST', '/erp/api/approvals/' + salesApproval.data.row.id + '/approve', { comment: '验收通过' })
    expect('销售订单审批通过', salesApproved.data.ok && salesApproved.data.row.status === 'approved')
    store.setCurrentUser(Number(adminUser.id))
    const confirmed = await call('POST', '/erp/api/sales/orders/' + salesOrder.data.row.id + '/confirm')
    expect('确认销售订单', confirmed.data.ok && confirmed.data.row && confirmed.data.row.status === 'confirmed')
  }

  // 审批流程：默认种子、校验、多节点流程保存与订单确认门槛
  const flowList = await call('GET', '/erp/api/approval-flows')
  expect('审批流程列表接口', flowList.status === 200 && flowList.data.ok && Array.isArray(flowList.data.rows) && flowList.data.rows.length === 12,
    'rows=' + (flowList.data.rows ? flowList.data.rows.length : 0))
  expect('审批流程返回角色与用户选项', Array.isArray(flowList.data.roles) && flowList.data.roles.length === 2 &&
    Array.isArray(flowList.data.users) && flowList.data.users.length >= 3)
  const salesFlowRow = flowList.data.rows.find((row) => row.doc_type === 'sales_order')
  expect('销售订单默认流程启用会计审核', Boolean(salesFlowRow) && salesFlowRow.enabled === true && salesFlowRow.require_approval === true &&
    salesFlowRow.node_count === 1 && salesFlowRow.nodes[0].role === 'accountant')
  expect('销售订单默认开启规则预审 50 万阈值', Boolean(salesFlowRow) && salesFlowRow.ai_precheck === true && salesFlowRow.ai_amount_threshold === 500000)
  expect('付款单默认未启用审批流程', (flowList.data.rows.find((row) => row.doc_type === 'payment') || {}).enabled === false)
  const ecnFlowRow = flowList.data.rows.find((row) => row.doc_type === 'engineering_change')
  expect('工程变更默认流程启用会计审核', Boolean(ecnFlowRow) && ecnFlowRow.enabled === true &&
    ecnFlowRow.require_approval === true && ecnFlowRow.node_count === 1 && ecnFlowRow.nodes[0].role === 'accountant',
  JSON.stringify(ecnFlowRow && ecnFlowRow.nodes))
  expect('工程变更默认流程不启用规则预审且阈值为 0', Boolean(ecnFlowRow) &&
    ecnFlowRow.ai_precheck === false && ecnFlowRow.ai_amount_threshold === 0)
  expect('审批流程单据类型选项含工程变更', flowList.data.doc_types.some((item) => item.value === 'engineering_change' && item.label === '工程变更'))
  const flowNoNodes = await call('PUT', '/erp/api/approval-flows/sales_order', { nodes: [] })
  expect('流程校验：启用流程无节点被拒绝', flowNoNodes.status === 400 && /至少需要 1 个审批节点/.test(flowNoNodes.data.error), flowNoNodes.data.error)
  const flowBadRole = await call('PUT', '/erp/api/approval-flows/sales_order', { nodes: [{ role: 'cashier' }] })
  expect('流程校验：非法审批角色被拒绝', flowBadRole.status === 400 && /角色不合法/.test(flowBadRole.data.error), flowBadRole.data.error)
  const flowSaved = await call('PUT', '/erp/api/approval-flows/sales_order', {
    enabled: true, require_approval: true,
    nodes: [{ label: '管理员初审', user_id: Number(adminUser.id) }, { label: '管理员终审', user_id: Number(adminUser.id) }],
    ai_precheck: true, ai_amount_threshold: 500000, notify_roles: ['accountant'],
  })
  expect('保存多节点审批流程', flowSaved.status === 200 && flowSaved.data.ok && flowSaved.data.flow.node_count === 2 &&
    flowSaved.data.flow.notify_roles.join(',') === 'accountant', flowSaved.data.error)
  const flowReadBack = await call('GET', '/erp/api/approval-flows/sales_order')
  expect('单类流程读取回显节点', flowReadBack.data.ok && flowReadBack.data.flow.nodes.length === 2 && flowReadBack.data.flow.nodes[0].label === '管理员初审')

  // 多节点逐级审批：会计越权被拒，管理员逐级通过后订单才能确认
  const gatedOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, salesman: '陈峰', warehouse_id: 2,
    lines: [{ material_id: 11, qty: 1, price: 1000, tax_rate: 13 }],
  })
  expect('多节点验收：新建销售订单', gatedOrder.data.ok && gatedOrder.data.row && gatedOrder.data.row.number, gatedOrder.data.row && gatedOrder.data.row.number)
  const gatedConfirm = await call('POST', '/erp/api/sales/orders/' + gatedOrder.data.row.id + '/confirm')
  expect('订单确认门槛：未提审订单拒绝确认', gatedConfirm.status === 400 && /需审批通过后才能确认/.test(gatedConfirm.data.error), gatedConfirm.data.error)
  // 申请人用会计（非审批人），两个节点都指定管理员，逐级审批与越权校验才互不干扰
  store.setCurrentUser(Number(accountantUser.id))
  const multiRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: gatedOrder.data.row.id, doc_number: gatedOrder.data.row.number,
    title: '多节点逐级审批验收', amount: gatedOrder.data.row.total,
  })
  expect('多节点申请按流程生成节点', multiRequest.data.ok && multiRequest.data.row.node_count === 2 &&
    multiRequest.data.row.current_node_index === 0 && multiRequest.data.row.ai_precheck_status === 'pass', multiRequest.data.error)
  const accountantTodo = await call('GET', '/erp/api/approvals?assigned=1&page=1&pageSize=100')
  expect('assigned=1 不返回非当前节点待办', accountantTodo.data.ok && !accountantTodo.data.rows.some((row) => row.id === multiRequest.data.row.id))
  const crossApprove = await call('POST', '/erp/api/approvals/' + multiRequest.data.row.id + '/approve', {})
  expect('跨节点越权审批被拒绝', crossApprove.status === 400 && /指定审批人/.test(crossApprove.data.error), crossApprove.data.error)
  store.setCurrentUser(Number(adminUser.id))
  const adminTodo = await call('GET', '/erp/api/approvals?assigned=1&page=1&pageSize=100')
  expect('assigned=1 命中当前节点待办', adminTodo.data.ok && adminTodo.data.rows.some((row) => row.id === multiRequest.data.row.id))
  const approveNode1 = await call('POST', '/erp/api/approvals/' + multiRequest.data.row.id + '/approve', { comment: '初审通过' })
  expect('第一节点通过推进到第二节点', approveNode1.data.ok && approveNode1.data.row.status === 'pending' &&
    approveNode1.data.row.current_node_index === 1, approveNode1.data.error)
  const approveNode2 = await call('POST', '/erp/api/approvals/' + multiRequest.data.row.id + '/approve', { comment: '终审通过' })
  expect('最后节点通过申请才 approved', approveNode2.data.ok && approveNode2.data.row.status === 'approved' &&
    approveNode2.data.row.nodes.every((node) => node.status === 'approved'), approveNode2.data.error)
  const orderAfterApproval = await call('GET', '/erp/api/sales/orders/' + gatedOrder.data.row.id)
  expect('多节点通过后订单审批状态 approved', orderAfterApproval.data.ok && orderAfterApproval.data.row.approval_status === 'approved')
  const confirmAfterApproval = await call('POST', '/erp/api/sales/orders/' + gatedOrder.data.row.id + '/confirm')
  expect('审批通过后订单可确认', confirmAfterApproval.data.ok && confirmAfterApproval.data.row.status === 'confirmed')
  const approvalDetail = await call('GET', '/erp/api/approvals/' + multiRequest.data.row.id)
  expect('审批详情返回节点进度与日志', approvalDetail.data.ok && approvalDetail.data.row.nodes.length === 2 &&
    approvalDetail.data.logs.filter((row) => row.action === 'approve').length === 2)
  const flowReset = await call('POST', '/erp/api/approval-flows/sales_order/reset')
  expect('恢复默认审批流程', flowReset.data.ok && flowReset.data.flow.node_count === 1 &&
    flowReset.data.flow.nodes[0].role === 'accountant' && flowReset.data.flow.ai_amount_threshold === 500000)

  // 采购订单确认门槛：默认流程要求先审批
  const gatedPurchase = await call('POST', '/erp/api/purchase/orders', {
    date: '2026-12-08', supplier_id: 1, buyer: '周涛',
    lines: [{ material_id: 11, qty: 1, price: 200, tax_rate: 13 }],
  })
  expect('验收：新建采购订单', gatedPurchase.data.ok && gatedPurchase.data.row && gatedPurchase.data.row.number, gatedPurchase.data.row && gatedPurchase.data.row.number)
  const purchaseConfirmDirect = await call('POST', '/erp/api/purchase/orders/' + gatedPurchase.data.row.id + '/confirm')
  expect('采购订单确认门槛：未提审拒绝确认', purchaseConfirmDirect.status === 400 && /需审批通过后才能确认/.test(purchaseConfirmDirect.data.error), purchaseConfirmDirect.data.error)
  const purchaseRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'purchase_order', doc_id: gatedPurchase.data.row.id, doc_number: gatedPurchase.data.row.number,
    title: '采购订单审批验收', amount: gatedPurchase.data.row.total,
  })
  expect('采购订单按流程生成审批申请', purchaseRequest.data.ok && purchaseRequest.data.row.node_count === 1 && purchaseRequest.data.row.ai_precheck_status === 'pass', purchaseRequest.data.error)
  store.setCurrentUser(Number(accountantUser.id))
  const purchaseApproved = await call('POST', '/erp/api/approvals/' + purchaseRequest.data.row.id + '/approve', { comment: '采购审批通过' })
  expect('采购订单审批通过', purchaseApproved.data.ok && purchaseApproved.data.row.status === 'approved')
  store.setCurrentUser(Number(adminUser.id))
  const purchaseConfirmAfter = await call('POST', '/erp/api/purchase/orders/' + gatedPurchase.data.row.id + '/confirm')
  expect('采购订单审批通过后可确认', purchaseConfirmAfter.data.ok && purchaseConfirmAfter.data.row.status === 'confirmed')

  // 规则式 AI 预审：pass 已由上面的审批申请覆盖，这里验证 warn 与三类 block
  const aiWarnOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, lines: [{ material_id: 11, qty: 1, price: 600000, tax_rate: 13 }],
  })
  const aiWarnRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: aiWarnOrder.data.row.id, doc_number: aiWarnOrder.data.row.number,
    title: '预审关注验收', amount: aiWarnOrder.data.row.total,
  })
  expect('AI 预审：金额超阈值标记关注', aiWarnRequest.data.ok && aiWarnRequest.data.row.ai_precheck_status === 'warn' &&
    aiWarnRequest.data.row.ai_precheck.hits.some((hit) => hit.code === 'amount_threshold'), aiWarnRequest.data.error)
  await call('POST', '/erp/api/approvals/' + aiWarnRequest.data.row.id + '/cancel', {})
  const aiDupOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, lines: [{ material_id: 11, qty: 1, price: 1000, tax_rate: 13 }],
  })
  const aiDupRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: aiDupOrder.data.row.id, doc_number: aiDupOrder.data.row.number,
    title: '重复提审验收', amount: aiDupOrder.data.row.total,
  })
  const aiDupAgain = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: aiDupOrder.data.row.id, doc_number: aiDupOrder.data.row.number,
    title: '重复提审验收 2', amount: aiDupOrder.data.row.total,
  })
  expect('AI 预审：重复待审批被阻断', aiDupRequest.data.ok && aiDupAgain.status === 400 && /重复待审批/.test(aiDupAgain.data.error), aiDupAgain.data.error)
  await call('POST', '/erp/api/approvals/' + aiDupRequest.data.row.id + '/cancel', {})
  const aiMismatchOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, lines: [{ material_id: 11, qty: 1, price: 1000, tax_rate: 13 }],
  })
  const aiMismatch = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: aiMismatchOrder.data.row.id, doc_number: aiMismatchOrder.data.row.number,
    title: '金额不一致验收', amount: 1,
  })
  expect('AI 预审：审批金额与单据金额不一致被阻断', aiMismatch.status === 400 && /金额不一致/.test(aiMismatch.data.error), aiMismatch.data.error)
  const creditCustomer = liveOne('SELECT * FROM customers WHERE id = 2')
  liveRun('UPDATE customers SET credit_limit = 1000 WHERE id = 2')
  const aiCreditOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 2, lines: [{ material_id: 11, qty: 1, price: 5000, tax_rate: 13 }],
  })
  const aiCredit = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: aiCreditOrder.data.row.id, doc_number: aiCreditOrder.data.row.number,
    title: '客户信用验收', amount: aiCreditOrder.data.row.total,
  })
  expect('AI 预审：销售订单客户信用超额被阻断', aiCredit.status === 400 && /信用额度不足/.test(aiCredit.data.error), aiCredit.data.error)
  const aiForced = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: aiCreditOrder.data.row.id, doc_number: aiCreditOrder.data.row.number,
    title: '客户信用管理员强制提交', amount: aiCreditOrder.data.row.total, force: true,
  })
  expect('AI 预审：管理员可确认风险后强制提交', aiForced.data.ok && aiForced.data.row.ai_precheck_status === 'block' &&
    aiForced.data.row.ai_precheck.forced === true, aiForced.data.error)
  await call('POST', '/erp/api/approvals/' + aiForced.data.row.id + '/cancel', {})
  liveRun('UPDATE customers SET credit_limit = ? WHERE id = 2', [creditCustomer.credit_limit])

  // 驳回与撤销终态，以及关闭流程后的旧单节点兼容
  const rejectOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, lines: [{ material_id: 11, qty: 1, price: 2000, tax_rate: 13 }],
  })
  const rejectRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: rejectOrder.data.row.id, doc_number: rejectOrder.data.row.number,
    title: '驳回验收', amount: rejectOrder.data.row.total,
  })
  store.setCurrentUser(Number(accountantUser.id))
  const rejected = await call('POST', '/erp/api/approvals/' + rejectRequest.data.row.id + '/reject', { reason: '账期不符合' })
  expect('第一节点驳回为终态并回写订单', rejected.data.ok && rejected.data.row.status === 'rejected' &&
    rejected.data.row.nodes[0].status === 'rejected', rejected.data.error)
  const rejectOrderAfter = await call('GET', '/erp/api/sales/orders/' + rejectOrder.data.row.id)
  expect('驳回后订单审批状态 rejected', rejectOrderAfter.data.ok && rejectOrderAfter.data.row.approval_status === 'rejected')
  const rejectConfirm = await call('POST', '/erp/api/sales/orders/' + rejectOrder.data.row.id + '/confirm')
  expect('驳回后订单确认被拒绝', rejectConfirm.status === 400 && /当前审批状态：已驳回/.test(rejectConfirm.data.error), rejectConfirm.data.error)
  store.setCurrentUser(Number(adminUser.id))
  const cancelRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: rejectOrder.data.row.id, doc_number: rejectOrder.data.row.number,
    title: '撤销验收', amount: rejectOrder.data.row.total,
  })
  const cancelled = await call('POST', '/erp/api/approvals/' + cancelRequest.data.row.id + '/cancel', { comment: '信息有误' })
  expect('撤销为终态并回写订单', cancelled.data.ok && cancelled.data.row.status === 'cancelled')
  const flowDisabled = await call('PUT', '/erp/api/approval-flows/sales_order', { enabled: false })
  const flowFreeOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, lines: [{ material_id: 11, qty: 1, price: 300, tax_rate: 13 }],
  })
  const flowFreeConfirm = await call('POST', '/erp/api/sales/orders/' + flowFreeOrder.data.row.id + '/confirm')
  expect('关闭流程后订单确认恢复旧行为', flowDisabled.data.ok && flowFreeConfirm.data.ok && flowFreeConfirm.data.row.status === 'confirmed')
  const legacyRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_number: flowFreeOrder.data.row.number,
    title: '旧单节点兼容验收', amount: 100, approver_role: 'accountant',
  })
  expect('流程关闭时发起申请保持旧单节点', legacyRequest.data.ok && legacyRequest.data.row.node_count === 1 &&
    legacyRequest.data.row.nodes.length === 0 && legacyRequest.data.row.assigned_role === 'accountant', legacyRequest.data.error)
  store.setCurrentUser(Number(accountantUser.id))
  const legacyApproved = await call('POST', '/erp/api/approvals/' + legacyRequest.data.row.id + '/approve', { comment: '旧流程通过' })
  expect('旧单节点申请可直接通过', legacyApproved.data.ok && legacyApproved.data.row.status === 'approved')
  store.setCurrentUser(Number(adminUser.id))
  const flowEnableAgain = await call('POST', '/erp/api/approval-flows/sales_order/reset')
  expect('流程恢复默认以便后续用例', flowEnableAgain.data.ok && flowEnableAgain.data.flow.enabled === true)

  // 审批流程写接口权限：会计只能查看不能修改
  store.setCurrentUser(Number(accountantUser.id))
  const flowDenied = await call('PUT', '/erp/api/approval-flows/purchase_order', { notify_roles: ['admin'] })
  expect('会计修改审批流程返回 403', flowDenied.status === 403 && /系统设置/.test(flowDenied.data.error), flowDenied.data.error)
  store.setCurrentUser(Number(adminUser.id))

  // 工程变更接入统一审批流：发起审批、通过 / 驳回 / 撤销回写、状态保护与审批中心联动
  const todayText = (() => {
    const now = new Date()
    const two = (value) => String(value).padStart(2, '0')
    return now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate())
  })()
  const versionTargetOf = (version) => (String(version || 'A') === 'ZZ' ? 'ZY' : 'ZZ')
  async function createEcnForApproval(title) {
    const bom = liveOne('SELECT * FROM boms ORDER BY id LIMIT 1')
    const currentVersion = String(bom && bom.version ? bom.version : '')
    return call('POST', '/erp/api/engineering/changes', {
      title, type: 'ECN', effective_date: todayText,
      items: [{
        item_type: 'bom', item_id: Number(bom.id), old_version: currentVersion,
        new_version: versionTargetOf(currentVersion), change_note: '审批流验收变更',
      }],
    })
  }

  store.setCurrentUser(Number(adminUser.id))
  const ecnApprove = await createEcnForApproval('验收：ECN 审批通过回写')
  expect('工程变更创建为草稿', ecnApprove.data.ok && ecnApprove.data.row && ecnApprove.data.row.status === 'draft', ecnApprove.data.error)
  const ecnRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnApprove.data.row.id, doc_number: ecnApprove.data.row.number,
    title: '工程变更审批验收', amount: 0,
  })
  expect('工程变更发起审批按默认流程生成节点', ecnRequest.data.ok && ecnRequest.data.row.node_count === 1 &&
    ecnRequest.data.row.doc_type === 'engineering_change' && ecnRequest.data.row.doc_type_label === '工程变更' &&
    ecnRequest.data.row.status === 'pending', ecnRequest.data.error)
  const ecnAfterLaunch = await call('GET', '/erp/api/engineering/changes/' + ecnApprove.data.row.id)
  expect('发起审批后工程变更进入审批中', ecnAfterLaunch.data.ok && ecnAfterLaunch.data.row.status === 'reviewing')
  const ecnDuplicate = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnApprove.data.row.id, doc_number: ecnApprove.data.row.number,
    title: '重复发起审批验收', amount: 0,
  })
  expect('工程变更重复发起审批被拒绝', ecnDuplicate.status === 400 && /已有待审批申请/.test(ecnDuplicate.data.error), ecnDuplicate.data.error)
  const ecnLatest = await call('GET', '/erp/api/approvals/latest?docType=engineering_change&docIds=' + ecnApprove.data.row.id)
  expect('工程变更可查询最新审批申请', ecnLatest.data.ok && ecnLatest.data.rows.length === 1 &&
    ecnLatest.data.rows[0].id === ecnRequest.data.row.id, ecnLatest.data.error)
  store.setCurrentUser(Number(accountantUser.id))
  const ecnApproved = await call('POST', '/erp/api/approvals/' + ecnRequest.data.row.id + '/approve', { comment: '变更评审通过' })
  expect('工程变更审批通过', ecnApproved.data.ok && ecnApproved.data.row.status === 'approved', ecnApproved.data.error)
  const ecnAfterApprove = await call('GET', '/erp/api/engineering/changes/' + ecnApprove.data.row.id)
  expect('审批通过回写 ECN 已批准与审批人意见', ecnAfterApprove.data.ok && ecnAfterApprove.data.row.status === 'approved' &&
    ecnAfterApprove.data.row.reviewer === accountantUser.display_name &&
    Boolean(ecnAfterApprove.data.row.reviewed_at) &&
    ecnAfterApprove.data.row.review_comment === '变更评审通过')
  store.setCurrentUser(Number(adminUser.id))
  const ecnApplied = await call('POST', '/erp/api/engineering/changes/' + ecnApprove.data.row.id + '/apply', { effective_date: todayText })
  expect('已批准工程变更可应用', ecnApplied.data.ok && ecnApplied.data.row.status === 'applied', ecnApplied.data.error)
  const ecnAppliedAgain = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnApprove.data.row.id, doc_number: ecnApprove.data.row.number,
    title: '已应用变更重复审批', amount: 0,
  })
  expect('已应用工程变更拒绝再次发起审批', ecnAppliedAgain.status === 400 &&
    /只有草稿或审批中的工程变更可以发起审批/.test(ecnAppliedAgain.data.error), ecnAppliedAgain.data.error)

  const ecnReject = await createEcnForApproval('验收：ECN 审批驳回回写')
  const ecnRejectRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnReject.data.row.id, doc_number: ecnReject.data.row.number,
    title: '工程变更驳回验收', amount: 0,
  })
  store.setCurrentUser(Number(accountantUser.id))
  const ecnRejected = await call('POST', '/erp/api/approvals/' + ecnRejectRequest.data.row.id + '/reject', { reason: '目标版本与在制版本冲突' })
  expect('工程变更审批驳回', ecnRejected.data.ok && ecnRejected.data.row.status === 'rejected', ecnRejected.data.error)
  const ecnAfterReject = await call('GET', '/erp/api/engineering/changes/' + ecnReject.data.row.id)
  expect('审批驳回回写 ECN 已驳回与审批人原因', ecnAfterReject.data.ok && ecnAfterReject.data.row.status === 'rejected' &&
    ecnAfterReject.data.row.reviewer === accountantUser.display_name &&
    ecnAfterReject.data.row.review_comment === '目标版本与在制版本冲突')

  store.setCurrentUser(Number(adminUser.id))
  const ecnRollback = await createEcnForApproval('验收：ECN 撤销审批回退草稿')
  const ecnRollbackRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnRollback.data.row.id, doc_number: ecnRollback.data.row.number,
    title: '工程变更撤销审批验收', amount: 0,
  })
  const ecnRollbackCancelled = await call('POST', '/erp/api/approvals/' + ecnRollbackRequest.data.row.id + '/cancel', { comment: '补充资料后再提' })
  expect('撤销工程变更审批申请', ecnRollbackCancelled.data.ok && ecnRollbackCancelled.data.row.status === 'cancelled', ecnRollbackCancelled.data.error)
  const ecnAfterRollback = await call('GET', '/erp/api/engineering/changes/' + ecnRollback.data.row.id)
  expect('撤销审批后工程变更回退草稿并清空审批信息', ecnAfterRollback.data.ok && ecnAfterRollback.data.row.status === 'draft' &&
    ecnAfterRollback.data.row.reviewer === '' && ecnAfterRollback.data.row.review_comment === '')

  const ecnGuard = await createEcnForApproval('验收：ECN 作废后审批保护')
  const ecnGuardRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnGuard.data.row.id, doc_number: ecnGuard.data.row.number,
    title: '工程变更作废审批验收', amount: 0,
  })
  const ecnCancelled = await call('POST', '/erp/api/engineering/changes/' + ecnGuard.data.row.id + '/cancel', { reason: '需求取消' })
  expect('审批中工程变更可作废', ecnCancelled.data.ok && ecnCancelled.data.row.status === 'cancelled', ecnCancelled.data.error)
  store.setCurrentUser(Number(accountantUser.id))
  const ecnGuardApprove = await call('POST', '/erp/api/approvals/' + ecnGuardRequest.data.row.id + '/approve', {})
  expect('工程变更已作废时审批通过被拒绝且申请保持待审批', ecnGuardApprove.status === 400 &&
    /只有审批中的工程变更可以回写审批结论/.test(ecnGuardApprove.data.error), ecnGuardApprove.data.error)
  const ecnGuardStill = await call('GET', '/erp/api/approvals/' + ecnGuardRequest.data.row.id)
  expect('回写保护失败后审批申请保持待审批', ecnGuardStill.data.ok && ecnGuardStill.data.row.status === 'pending')
  store.setCurrentUser(Number(adminUser.id))
  const ecnCancelledAgain = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnGuard.data.row.id, doc_number: ecnGuard.data.row.number,
    title: '已取消变更重复审批', amount: 0,
  })
  expect('已取消工程变更拒绝再次发起审批', ecnCancelledAgain.status === 400 &&
    /只有草稿或审批中的工程变更可以发起审批/.test(ecnCancelledAgain.data.error), ecnCancelledAgain.data.error)
  const ecnGuardCancel = await call('POST', '/erp/api/approvals/' + ecnGuardRequest.data.row.id + '/cancel', { comment: '工程变更已作废' })
  expect('作废工程变更后的待审批申请可撤销', ecnGuardCancel.data.ok && ecnGuardCancel.data.row.status === 'cancelled')
  const ecnNoDoc = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_number: 'ECN-202601-9999', title: '未关联变更审批', amount: 0,
  })
  expect('工程变更审批必须关联工程变更 ID', ecnNoDoc.status === 400 && /必须关联工程变更 ID/.test(ecnNoDoc.data.error), ecnNoDoc.data.error)

  const ecnApprovalList = await call('GET', '/erp/api/approvals?docType=engineering_change&pageSize=100')
  expect('审批中心可按工程变更筛选', ecnApprovalList.data.ok && ecnApprovalList.data.rows.length >= 3 &&
    ecnApprovalList.data.rows.every((row) => row.doc_type === 'engineering_change'))
  expect('审批中心显示工程变更单据类型标签', ecnApprovalList.data.ok &&
    ecnApprovalList.data.rows.every((row) => row.doc_type_label === '工程变更'))
  const ecnLatestBatch = await call('GET', '/erp/api/approvals/latest?docType=engineering_change&docIds=' +
    [ecnApprove.data.row.id, ecnReject.data.row.id].join(','))
  expect('批量查询每张工程变更最新审批申请', ecnLatestBatch.data.ok && ecnLatestBatch.data.rows.length === 2,
    JSON.stringify(ecnLatestBatch.data && ecnLatestBatch.data.rows && ecnLatestBatch.data.rows.map((row) => row.doc_id)))

  // 工程变更多节点流程：中间节点通过只推进审批，最后节点通过才回写 ECN
  const ecnFlowApi = await call('GET', '/erp/api/approval-flows/engineering_change')
  expect('工程变更流程读取接口', ecnFlowApi.data.ok && ecnFlowApi.data.flow.doc_type === 'engineering_change' &&
    ecnFlowApi.data.flow.enabled === true, ecnFlowApi.data.error)
  const ecnFlowSaved = await call('PUT', '/erp/api/approval-flows/engineering_change', {
    enabled: true, require_approval: true, ai_precheck: false, ai_amount_threshold: 0,
    nodes: [{ label: '会计初审', role: 'accountant' }, { label: '管理员终审', role: 'admin' }],
  })
  expect('工程变更流程可配置多节点', ecnFlowSaved.data.ok && ecnFlowSaved.data.flow.node_count === 2, ecnFlowSaved.data.error)
  const ecnMulti = await createEcnForApproval('验收：ECN 多节点流程')
  const ecnMultiRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'engineering_change', doc_id: ecnMulti.data.row.id, doc_number: ecnMulti.data.row.number,
    title: '工程变更多节点审批验收', amount: 0, applicant: '王磊',
  })
  expect('工程变更多节点申请生成两个节点', ecnMultiRequest.data.ok && ecnMultiRequest.data.row.node_count === 2, ecnMultiRequest.data.error)
  store.setCurrentUser(Number(accountantUser.id))
  const ecnNode1 = await call('POST', '/erp/api/approvals/' + ecnMultiRequest.data.row.id + '/approve', { comment: '初审通过' })
  const ecnMultiAfterNode1 = await call('GET', '/erp/api/engineering/changes/' + ecnMulti.data.row.id)
  expect('工程变更首节点通过仅推进审批', ecnNode1.data.ok && ecnNode1.data.row.status === 'pending' &&
    ecnNode1.data.row.current_node_index === 1 && ecnMultiAfterNode1.data.row.status === 'reviewing', ecnNode1.data.error)
  store.setCurrentUser(Number(adminUser.id))
  const ecnNode2 = await call('POST', '/erp/api/approvals/' + ecnMultiRequest.data.row.id + '/approve', { comment: '终审通过' })
  const ecnMultiAfterNode2 = await call('GET', '/erp/api/engineering/changes/' + ecnMulti.data.row.id)
  expect('工程变更最后节点通过回写已批准', ecnNode2.data.ok && ecnNode2.data.row.status === 'approved' &&
    ecnMultiAfterNode2.data.row.status === 'approved' && ecnMultiAfterNode2.data.row.reviewer === adminUser.display_name,
  ecnNode2.data.error)
  const ecnFlowReset = await call('POST', '/erp/api/approval-flows/engineering_change/reset')
  expect('恢复工程变更默认单节点流程', ecnFlowReset.data.ok && ecnFlowReset.data.flow.node_count === 1 &&
    ecnFlowReset.data.flow.nodes[0].role === 'accountant' && ecnFlowReset.data.flow.enabled === true)


  // 站内消息中心：审批通知触发、角色匹配、去重、未读计数、分页筛选、已读动作、非法参数
  store.setCurrentUser(Number(adminUser.id))
  const cashierUser = liveOne("SELECT id, display_name FROM users WHERE username = 'cashier'")
  const notifyFlowSaved = await call('PUT', '/erp/api/approval-flows/sales_order', { notify_roles: ['accountant'] })
  expect('消息验收：审批流程保存通知角色', notifyFlowSaved.data.ok &&
    notifyFlowSaved.data.flow.notify_roles.join(',') === 'accountant', notifyFlowSaved.data.error)

  const notifyOrder = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, salesman: '陈峰', warehouse_id: 2,
    lines: [{ material_id: 11, qty: 1, price: 1200, tax_rate: 13 }],
  })
  expect('消息验收：新建销售订单', notifyOrder.data.ok && notifyOrder.data.row && notifyOrder.data.row.number, notifyOrder.data.error)
  const notifyRequest = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: notifyOrder.data.row.id, doc_number: notifyOrder.data.row.number,
    title: '审批通知验收', amount: notifyOrder.data.row.total,
  })
  expect('消息验收：发起审批生成待办通知', notifyRequest.data.ok && notifyRequest.data.row.id, notifyRequest.data.error)
  const notifyRequestId = notifyRequest.data.row.id

  // 会计：待办通知按第一节点审批角色投递，标题含单据类型 / 编号 / 申请人
  store.setCurrentUser(Number(accountantUser.id))
  const accountantApprovalNotices = await call('GET', '/erp/api/notifications?unread=1&type=approval&pageSize=200')
  const pendingNotice = accountantApprovalNotices.data.rows.find((row) => Number(row.link_id) === Number(notifyRequestId))
  expect('消息验收：审批待办通知按角色投递', accountantApprovalNotices.data.ok && Boolean(pendingNotice) &&
    pendingNotice.type === 'approval' && pendingNotice.link_page === 'approvals' &&
    pendingNotice.level === 'warning' && pendingNotice.is_read === false, JSON.stringify(pendingNotice))
  expect('消息验收：待办通知标题含单据类型 / 编号 / 申请人', Boolean(pendingNotice) &&
    pendingNotice.title.includes('销售订单') && pendingNotice.title.includes(notifyOrder.data.row.number) &&
    pendingNotice.title.includes(adminUser.display_name), pendingNotice && pendingNotice.title)
  const accountantUnread = await call('GET', '/erp/api/notifications/unread-count')
  const accountantUnreadList = await call('GET', '/erp/api/notifications?unread=1&pageSize=1')
  expect('消息验收：未读计数与未读列表同口径', accountantUnread.data.ok && accountantUnreadList.data.ok &&
    Number(accountantUnread.data.unread_count) === Number(accountantUnreadList.data.total) &&
    Number(accountantUnread.data.unread_count) > 0,
  accountantUnread.data.unread_count + ' / ' + accountantUnreadList.data.total)

  // 申请人：提交回执按指定用户投递；审批待办按角色广播，不投递给其他角色
  store.setCurrentUser(Number(adminUser.id))
  const adminSubmitNotices = await call('GET', '/erp/api/notifications?type=submit&pageSize=200')
  const submitNotice = adminSubmitNotices.data.rows.find((row) => Number(row.link_id) === Number(notifyRequestId))
  expect('消息验收：提交回执按指定用户投递', adminSubmitNotices.data.ok && Boolean(submitNotice) &&
    submitNotice.type === 'submit' && submitNotice.level === 'info' && submitNotice.is_read === false,
  JSON.stringify(submitNotice))
  const adminApprovalNotices = await call('GET', '/erp/api/notifications?type=approval&pageSize=200')
  expect('消息验收：角色广播消息不投递给其他角色', adminApprovalNotices.data.ok &&
    !adminApprovalNotices.data.rows.some((row) => Number(row.link_id) === Number(notifyRequestId)))

  // 审批通过：通知流程「通知角色」（会计），级别为提示
  store.setCurrentUser(Number(accountantUser.id))
  const notifyApprove = await call('POST', '/erp/api/approvals/' + notifyRequestId + '/approve', { comment: '通知验收通过' })
  expect('消息验收：审批通过', notifyApprove.data.ok && notifyApprove.data.row.status === 'approved', notifyApprove.data.error)
  const approveNotices = await call('GET', '/erp/api/notifications?type=approve&pageSize=200')
  const approveNotice = approveNotices.data.rows.find((row) => Number(row.link_id) === Number(notifyRequestId))
  expect('消息验收：审批通过通知流程通知角色', Boolean(approveNotice) && approveNotice.level === 'info' &&
    approveNotice.title.includes('审批通过') && approveNotice.title.includes(notifyOrder.data.row.number),
  approveNotice && approveNotice.title)

  // 驳回 / 撤销：流程未配置通知角色时默认通知管理员
  store.setCurrentUser(Number(adminUser.id))
  const notifyFlowCleared = await call('PUT', '/erp/api/approval-flows/sales_order', { notify_roles: [] })
  expect('消息验收：清空通知角色', notifyFlowCleared.data.ok && notifyFlowCleared.data.flow.notify_roles.length === 0)
  const rejectOrderNotify = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, salesman: '陈峰', warehouse_id: 2,
    lines: [{ material_id: 11, qty: 1, price: 800, tax_rate: 13 }],
  })
  const rejectRequestNotify = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: rejectOrderNotify.data.row.id, doc_number: rejectOrderNotify.data.row.number,
    title: '驳回通知验收', amount: rejectOrderNotify.data.row.total,
  })
  store.setCurrentUser(Number(accountantUser.id))
  const rejectedNotify = await call('POST', '/erp/api/approvals/' + rejectRequestNotify.data.row.id + '/reject', { reason: '通知验收驳回' })
  expect('消息验收：驳回审批申请', rejectedNotify.data.ok && rejectedNotify.data.row.status === 'rejected', rejectedNotify.data.error)
  store.setCurrentUser(Number(adminUser.id))
  const rejectNotices = await call('GET', '/erp/api/notifications?type=reject&pageSize=200')
  const rejectNotice = rejectNotices.data.rows.find((row) => Number(row.link_id) === Number(rejectRequestNotify.data.row.id))
  expect('消息验收：驳回通知默认通知管理员且级别预警', Boolean(rejectNotice) && rejectNotice.level === 'danger' &&
    rejectNotice.title.includes('审批驳回'), JSON.stringify(rejectNotice))

  const cancelOrderNotify = await call('POST', '/erp/api/sales/orders', {
    date: '2026-12-08', customer_id: 1, salesman: '陈峰', warehouse_id: 2,
    lines: [{ material_id: 11, qty: 1, price: 500, tax_rate: 13 }],
  })
  const cancelRequestNotify = await call('POST', '/erp/api/approvals', {
    doc_type: 'sales_order', doc_id: cancelOrderNotify.data.row.id, doc_number: cancelOrderNotify.data.row.number,
    title: '撤销通知验收', amount: cancelOrderNotify.data.row.total,
  })
  const cancelledNotify = await call('POST', '/erp/api/approvals/' + cancelRequestNotify.data.row.id + '/cancel', { comment: '通知验收撤销' })
  expect('消息验收：撤销审批申请', cancelledNotify.data.ok && cancelledNotify.data.row.status === 'cancelled', cancelledNotify.data.error)
  const cancelNotices = await call('GET', '/erp/api/notifications?type=cancel&pageSize=200')
  const cancelNotice = cancelNotices.data.rows.find((row) => Number(row.link_id) === Number(cancelRequestNotify.data.row.id))
  expect('消息验收：撤销通知默认通知管理员且级别关注', Boolean(cancelNotice) && cancelNotice.level === 'warning' &&
    cancelNotice.title.includes('审批撤销'), JSON.stringify(cancelNotice))

  // 服务层去重：同一接收人、同一事件重复投递只保留一条
  const notificationsService = await import(path.join(PLUGIN, 'host/services/notifications.js'))
  const notifyDb = store.requireDb()
  const dedupePayload = {
    type: 'system', level: 'info', title: '去重验收通知', content: '同一接收人同一事件只保留一条',
    link_page: 'approvals', link_id: 990001,
  }
  const dedupeFirst = notificationsService.notifyRoles(notifyDb, ['accountant'], dedupePayload)
  const dedupeSecond = notificationsService.notifyRoles(notifyDb, ['accountant'], dedupePayload)
  expect('消息验收：同人同事件重复投递去重', dedupeFirst.inserted === 1 && dedupeSecond.inserted === 0 &&
    dedupeSecond.skipped === 1, JSON.stringify({ first: dedupeFirst.inserted, second: dedupeSecond.inserted }))
  store.setCurrentUser(Number(accountantUser.id))
  const dedupeList = await call('GET', '/erp/api/notifications?type=system&pageSize=200')
  expect('消息验收：去重后同一事件只有一条消息',
    dedupeList.data.ok && dedupeList.data.rows.filter((row) => row.title === '去重验收通知').length === 1)

  // 分页与筛选
  const noticePageOne = await call('GET', '/erp/api/notifications?page=1&pageSize=2')
  const noticePageTwo = await call('GET', '/erp/api/notifications?page=2&pageSize=2')
  expect('消息验收：分页返回页码与不重复行', noticePageOne.data.ok && noticePageTwo.data.ok &&
    noticePageOne.data.rows.length <= 2 && noticePageOne.data.page === 1 && noticePageOne.data.pageSize === 2 &&
    noticePageTwo.data.page === 2 && noticePageOne.data.total === noticePageTwo.data.total &&
    !noticePageTwo.data.rows.some((row) => noticePageOne.data.rows.some((first) => first.id === row.id)),
  noticePageOne.data.total + ' 条')
  const noticeTypeFilter = await call('GET', '/erp/api/notifications?type=approval&pageSize=200')
  expect('消息验收：类型筛选只返回指定类型', noticeTypeFilter.data.ok && noticeTypeFilter.data.rows.length > 0 &&
    noticeTypeFilter.data.rows.every((row) => row.type === 'approval'))
  const noticeUnreadFilter = await call('GET', '/erp/api/notifications?unread=1&pageSize=200')
  expect('消息验收：未读筛选只返回未读', noticeUnreadFilter.data.ok && noticeUnreadFilter.data.rows.length > 0 &&
    noticeUnreadFilter.data.rows.every((row) => row.is_read === false))

  // 非法参数与越权标记已读
  const badNoticeType = await call('GET', '/erp/api/notifications?type=bogus')
  expect('消息验收：非法通知类型 400', badNoticeType.status === 400 && /通知类型不合法/.test(badNoticeType.data.error), badNoticeType.data.error)
  const badNoticeUnread = await call('GET', '/erp/api/notifications?unread=maybe')
  expect('消息验收：非法未读筛选 400', badNoticeUnread.status === 400 && /未读筛选参数不合法/.test(badNoticeUnread.data.error), badNoticeUnread.data.error)
  const badNoticePage = await call('GET', '/erp/api/notifications?page=0')
  expect('消息验收：非法页码 400', badNoticePage.status === 400 && /分页参数不合法/.test(badNoticePage.data.error), badNoticePage.data.error)
  const badNoticePageSize = await call('GET', '/erp/api/notifications?pageSize=999')
  expect('消息验收：非法每页条数 400', badNoticePageSize.status === 400 && /分页参数不合法/.test(badNoticePageSize.data.error), badNoticePageSize.data.error)
  const badNoticeId = await call('POST', '/erp/api/notifications/abc/read')
  expect('消息验收：非法消息编号 400', badNoticeId.status === 400 && /消息编号不合法/.test(badNoticeId.data.error), badNoticeId.data.error)
  const missingNotice = await call('POST', '/erp/api/notifications/99999999/read')
  expect('消息验收：不存在的消息 400', missingNotice.status === 400 && /消息不存在/.test(missingNotice.data.error), missingNotice.data.error)
  store.setCurrentUser(Number(cashierUser.id))
  const cashierNoticeList = await call('GET', '/erp/api/notifications?pageSize=200')
  expect('消息验收：记账出纳可读本人消息且看不到会计角色消息', cashierNoticeList.data.ok &&
    !cashierNoticeList.data.rows.some((row) => Number(row.link_id) === Number(notifyRequestId)))
  const notMineRead = await call('POST', '/erp/api/notifications/' + pendingNotice.id + '/read')
  expect('消息验收：非本人消息标记已读 400 且不受写权限拦截', notMineRead.status === 400 &&
    /不属于当前操作员/.test(notMineRead.data.error), notMineRead.data.error)

  // 单条已读 / 全部已读
  store.setCurrentUser(Number(accountantUser.id))
  const unreadBeforeRead = await call('GET', '/erp/api/notifications/unread-count')
  const readNotice = await call('POST', '/erp/api/notifications/' + pendingNotice.id + '/read')
  expect('消息验收：单条标记已读', readNotice.data.ok && readNotice.data.row.is_read === true &&
    Boolean(readNotice.data.row.read_at), readNotice.data.error)
  const unreadAfterRead = await call('GET', '/erp/api/notifications/unread-count')
  expect('消息验收：已读后未读数减一', Number(unreadBeforeRead.data.unread_count) ===
    Number(unreadAfterRead.data.unread_count) + 1,
  unreadBeforeRead.data.unread_count + ' → ' + unreadAfterRead.data.unread_count)
  const readNoticeAgain = await call('POST', '/erp/api/notifications/' + pendingNotice.id + '/read')
  expect('消息验收：重复标记已读幂等', readNoticeAgain.data.ok && readNoticeAgain.data.row.is_read === true)
  const markedAll = await call('POST', '/erp/api/notifications/read-all')
  expect('消息验收：全部标记已读', markedAll.data.ok && Number(markedAll.data.updated) > 0 &&
    Number(markedAll.data.unread_count) === 0, JSON.stringify(markedAll.data))
  const unreadAfterAll = await call('GET', '/erp/api/notifications/unread-count')
  expect('消息验收：全部已读后未读数为 0', unreadAfterAll.data.ok && Number(unreadAfterAll.data.unread_count) === 0)
  const markedAllAgain = await call('POST', '/erp/api/notifications/read-all')
  expect('消息验收：无未读时全部已读幂等', markedAllAgain.data.ok && Number(markedAllAgain.data.updated) === 0)
  store.setCurrentUser(Number(adminUser.id))

  // PLM 图文档附件：类型白名单、base64/文件头校验、2 MB 上限、文件接口与附件不泄露
  const plmModule = await import(path.join(PLUGIN, 'host/services/plm.js'))
  const pngBytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 7)])
  const jpegBytes = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(48, 8), Buffer.from([0xff, 0xd9])])
  const webpBytes = Buffer.concat([Buffer.from('RIFF'), Buffer.from([36, 0, 0, 0]), Buffer.from('WEBP'), Buffer.from('VP8 '), Buffer.alloc(24, 9)])
  const gifBytes = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(32, 10)])
  const pdfBytes = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(96, 11), Buffer.from('\n%%EOF\n')])
  const attachmentPayload = (bytes, fileName, mime) => ({
    file_name: fileName, file_type: mime, file_size: bytes.length, file_data: bytes.toString('base64'),
  })
  const plmAttachments = {}
  const plmAttachmentCases = [
    ['PNG', pngBytes, 'verify.png', 'image/png'],
    ['JPEG', jpegBytes, 'verify.jpg', 'image/jpeg'],
    ['WEBP', webpBytes, 'verify.webp', 'image/webp'],
    ['GIF', gifBytes, 'verify.gif', 'image/gif'],
    ['PDF', pdfBytes, 'verify.pdf', 'application/pdf'],
  ]
  for (const [label, bytes, fileName, mime] of plmAttachmentCases) {
    const created = await call('POST', '/erp/api/plm/documents', {
      name: '附件验收-' + label, doc_type: 'drawing', ...attachmentPayload(bytes, fileName, mime),
    })
    const row = created.data && created.data.row ? created.data.row : null
    plmAttachments[label] = row
    expect('图文档附件：上传 ' + label + ' 成功', Boolean(row) && row.has_file === true &&
      row.file_type === mime && Number(row.file_size) === bytes.length && row.file_data === undefined,
    created.data && created.data.error)
  }
  const pngList = await call('GET', '/erp/api/plm/documents?q=' + encodeURIComponent('附件验收-PNG'))
  expect('图文档附件：列表只回是否有附件不是 base64', pngList.data.ok && pngList.data.rows.length === 1 &&
    pngList.data.rows[0].has_file === true && pngList.data.rows[0].file_data === undefined &&
    !JSON.stringify(pngList.data).includes(pngBytes.toString('base64')),
  pngList.data && pngList.data.error)
  if (plmAttachments.PNG && plmAttachments.JPEG && plmAttachments.WEBP && plmAttachments.GIF && plmAttachments.PDF) {
    const pngFile = await call('GET', '/erp/api/plm/documents/' + plmAttachments.PNG.id + '/file')
    expect('图文档附件：文件接口返回 data URL 与元数据', pngFile.status === 200 && pngFile.data.ok &&
      pngFile.data.file_name === 'verify.png' && pngFile.data.file_type === 'image/png' &&
      Number(pngFile.data.file_size) === pngBytes.length &&
      pngFile.data.data_url === 'data:image/png;base64,' + pngBytes.toString('base64'),
    pngFile.data && pngFile.data.error)
    const pdfFile = await call('GET', '/erp/api/plm/documents/' + plmAttachments.PDF.id + '/file')
    expect('图文档附件：PDF 文件接口生成 PDF data URL', pdfFile.status === 200 && pdfFile.data.ok &&
      pdfFile.data.data_url.startsWith('data:application/pdf;base64,'))
    const pngDetail = await call('GET', '/erp/api/plm/documents/' + plmAttachments.PNG.id)
    expect('图文档附件：详情只回类型/大小/是否有文件', pngDetail.data.ok && pngDetail.data.row.has_file === true &&
      pngDetail.data.row.file_data === undefined && pngDetail.data.row.file_type === 'image/png' &&
      Number(pngDetail.data.row.file_size) === pngBytes.length)

    const fakeSignature = await call('POST', '/erp/api/plm/documents', {
      name: '伪造附件', file_name: 'fake.png', file_type: 'image/png',
      file_data: Buffer.from('this is not a png file at all........').toString('base64'),
    })
    expect('图文档附件：文件签名伪造 400', fakeSignature.status === 400 &&
      /文件头无法识别/.test(fakeSignature.data.error), fakeSignature.data.error)
    const unsupportedType = await call('POST', '/erp/api/plm/documents', {
      name: '不支持类型', file_name: 'x.svg', file_type: 'image/svg+xml', file_data: pngBytes.toString('base64'),
    })
    expect('图文档附件：不支持类型 400', unsupportedType.status === 400 &&
      /不支持|仅允许/.test(unsupportedType.data.error), unsupportedType.data.error)
    const mismatchMime = await call('POST', '/erp/api/plm/documents', {
      name: 'MIME 不一致', file_name: 'x.png', file_type: 'application/pdf', file_data: pngBytes.toString('base64'),
    })
    expect('图文档附件：MIME 与文件头不一致 400', mismatchMime.status === 400 &&
      /类型与文件内容不一致/.test(mismatchMime.data.error), mismatchMime.data.error)
    const mismatchExtension = await call('POST', '/erp/api/plm/documents', {
      name: '扩展名不一致', file_name: 'x.pdf', file_type: 'image/png', file_data: pngBytes.toString('base64'),
    })
    expect('图文档附件：扩展名与文件头不一致 400', mismatchExtension.status === 400 &&
      /扩展名与文件内容不一致/.test(mismatchExtension.data.error), mismatchExtension.data.error)
    const badBase64 = await call('POST', '/erp/api/plm/documents', {
      name: '坏 base64', file_name: 'x.png', file_type: 'image/png', file_data: '!!!!',
    })
    expect('图文档附件：非法 base64 400', badBase64.status === 400 &&
      /base64/.test(badBase64.data.error), badBase64.data.error)
    const oversizeBytes = Buffer.concat([pngBytes, Buffer.alloc(2 * 1024 * 1024, 3)])
    const oversize = await call('POST', '/erp/api/plm/documents', {
      name: '超限附件', ...attachmentPayload(oversizeBytes, 'big.png', 'image/png'),
    })
    expect('图文档附件：解码后超过 2 MB 400', oversize.status === 400 &&
      /2 MB/.test(oversize.data.error), oversize.data.error)

    const replaced = await call('PUT', '/erp/api/plm/documents/' + plmAttachments.JPEG.id, {
      file_name: 'verify.pdf', ...attachmentPayload(pdfBytes, 'verify.pdf', 'application/pdf'),
    })
    expect('图文档附件：编辑替换附件类型', replaced.data.ok && replaced.data.row.has_file === true &&
      replaced.data.row.file_type === 'application/pdf' && Number(replaced.data.row.file_size) === pdfBytes.length,
    replaced.data && replaced.data.error)
    const metadataKept = await call('PUT', '/erp/api/plm/documents/' + plmAttachments.GIF.id, { name: '附件验收-GIF 改名' })
    expect('图文档附件：编辑元数据保留原附件', metadataKept.data.ok && metadataKept.data.row.has_file === true &&
      metadataKept.data.row.file_type === 'image/gif', metadataKept.data && metadataKept.data.error)

    const released = await call('POST', '/erp/api/plm/documents/' + plmAttachments.WEBP.id + '/release', {})
    const clearReleased = await call('DELETE', '/erp/api/plm/documents/' + plmAttachments.WEBP.id + '/file')
    expect('图文档附件：已发布文档清除附件 400', released.data.ok && clearReleased.status === 400 &&
      /仅草稿/.test(clearReleased.data.error), clearReleased.data.error)

    const plainDoc = await call('POST', '/erp/api/plm/documents', { name: '无附件验收图' })
    const plainFile = plainDoc.data && plainDoc.data.row
      ? await call('GET', '/erp/api/plm/documents/' + plainDoc.data.row.id + '/file') : null
    expect('图文档附件：无附件图文档读取文件 400', plainDoc.data.ok &&
      plainDoc.data.row.has_file === false && plainFile && plainFile.status === 400 &&
      /没有上传附件/.test(plainFile.data.error), plainFile && plainFile.data.error)
    const missingFile = await call('GET', '/erp/api/plm/documents/99999999/file')
    expect('图文档附件：不存在的图文档文件接口 400', missingFile.status === 400 &&
      /图文档不存在/.test(missingFile.data.error), missingFile.data.error)

    store.setCurrentUser(Number(cashierUser.id))
    const cashierFileRead = await call('GET', '/erp/api/plm/documents/' + plmAttachments.GIF.id + '/file')
    expect('图文档附件：出纳可只读附件', cashierFileRead.status === 200 && cashierFileRead.data.ok &&
      cashierFileRead.data.file_type === 'image/gif')
    const cashierClear = await call('DELETE', '/erp/api/plm/documents/' + plmAttachments.GIF.id + '/file')
    expect('图文档附件：出纳清除附件被 403 拦截', cashierClear.status === 403)
    store.setCurrentUser(Number(adminUser.id))

    const cleared = await call('DELETE', '/erp/api/plm/documents/' + plmAttachments.PNG.id + '/file')
    expect('图文档附件：清除附件成功', cleared.data.ok && cleared.data.row.has_file === false &&
      cleared.data.row.file_type === '' && Number(cleared.data.row.file_size) === 0,
    cleared.data && cleared.data.error)
    const afterClearDetail = await call('GET', '/erp/api/plm/documents/' + plmAttachments.PNG.id)
    expect('图文档附件：清除后详情无附件', afterClearDetail.data.ok &&
      afterClearDetail.data.row.has_file === false && Number(afterClearDetail.data.row.file_size) === 0)
    const afterClearFile = await call('GET', '/erp/api/plm/documents/' + plmAttachments.PNG.id + '/file')
    expect('图文档附件：清除后文件接口 400', afterClearFile.status === 400 &&
      /没有上传附件/.test(afterClearFile.data.error), afterClearFile.data.error)
    const doubleClear = await call('DELETE', '/erp/api/plm/documents/' + plmAttachments.PNG.id + '/file')
    expect('图文档附件：重复清除 400', doubleClear.status === 400 &&
      /没有附件可清除/.test(doubleClear.data.error), doubleClear.data.error)
  }

  const defaultList = await call('GET', '/erp/api/basedata/customers')
  expect('基础资料默认分页不再只返回 1 条', defaultList.data.ok && defaultList.data.rows.length >= 8, 'rows=' + (defaultList.data.rows ? defaultList.data.rows.length : 0))
  expect('bootstrap 期间带 period/label', bootstrap.data.ok && bootstrap.data.periods[0] && bootstrap.data.periods[0].period, bootstrap.data.periods && bootstrap.data.periods[0] && bootstrap.data.periods[0].period)

  const pageRoot = path.join(PLUGIN, 'client/erp/pages')
  const placeholderFiles = []
  function walkPages(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walkPages(full)
      else if (entry.name.endsWith('.jsx')) {
        const content = fs.readFileSync(full, 'utf8')
        if (content.includes('页面开发中') || content.includes('模块开发中，页面将很快替换')) {
          placeholderFiles.push(path.relative(PLUGIN, full))
        }
      }
    }
  }
  walkPages(pageRoot)
  expect('客户端页面均已实现（无占位页）', placeholderFiles.length === 0, placeholderFiles.slice(0, 8).join(', ') + (placeholderFiles.length > 8 ? ' 等 ' + placeholderFiles.length + ' 个' : ''))

  const openAr = await call('GET', '/erp/api/ar/receivables?status=open&page=1&pageSize=10')
  const openRow = openAr.data && Array.isArray(openAr.data.rows)
    ? openAr.data.rows.find((row) => Number(row.balance) >= 1000)
    : null
  const receipt = await call('POST', '/erp/api/ar/receipts', {
    customer_id: openRow ? openRow.customer_id : 1, date: '2026-12-08', bank_account_id: 1, settlement_method: '银行转账', amount: 1000,
    allocations: openRow ? [{ receivable_id: openRow.id, amount: 1000 }] : [], remark: '验收收款',
  })
  expect('新建收款单', receipt.data.ok && receipt.data.row && receipt.data.row.id, receipt.data && receipt.data.row && receipt.data.row.number)
  if (receipt.data && receipt.data.row) {
    const postedReceipt = await call('POST', '/erp/api/ar/receipts/' + receipt.data.row.id + '/post')
    expect('收款单过账核销', postedReceipt.data.ok && postedReceipt.data.receipt && postedReceipt.data.receipt.status === 'posted')
  }

  const clientFile = path.join(PLUGIN, 'client/index.js')
  const clientCode = fs.readFileSync(clientFile, 'utf8')
  const clientSize = fs.statSync(clientFile).size
  expect('客户端 bundle 在 2.5 MB 以内', clientSize < 2.5 * 1024 * 1024, (clientSize / 1024).toFixed(1) + ' KB')
  expect('客户端不注入 iframe', !clientCode.includes('<iframe'))
  expect('客户端不写 document.body', !clientCode.includes('document.body'))
  expect('客户端包含消息中心页面与顶栏未读入口', clientCode.includes('消息中心') &&
    clientCode.includes('planb-erp.approvals.focus') && clientCode.includes('notifications/unread-count'))
  expect('客户端包含图文档附件上传与预览', clientCode.includes('选择附件') &&
    clientCode.includes('plm/documents/') && clientCode.includes('file_data') && clientCode.includes('清除附件'))

  const vm = await import('node:vm')
  const { createRequire } = await import('node:module')
  const nodeRequire = createRequire(path.join(REPO, 'package.json'))
  let spec = null
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { spec = value } } },
    document: {},
    console: { log: () => {}, warn: () => {}, error: () => {} },
    setTimeout,
    clearTimeout,
    URL,
  }
  vm.createContext(sandbox)
  vm.runInContext(clientCode, sandbox, { filename: 'planb-erp/client/index.js' })
  expect('客户端脚本可被模块加载器解析', Boolean(spec && spec.id === 'planb-erp' && typeof spec.factory === 'function'))
  if (spec) {
    const React = nodeRequire('react')
    const jsxRuntime = nodeRequire('react/jsx-runtime')
    const requireShim = (name) => {
      if (name === 'react') return React
      if (name === 'react/jsx-runtime' || name === 'react/jsx-dev-runtime') return jsxRuntime
      throw new Error('验收环境不提供模块：' + name)
    }
    const moduleExports = spec.factory(requireShim)
    const registrations = []
    const pluginCtx = {
      slots: { register(options, component) { registrations.push({ options, component }); return () => {} } },
      locale: { register: () => {} },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
    }
    const dispose = moduleExports.apply(pluginCtx)
    expect('客户端注册侧栏入口', registrations.some((item) => item.options.name === 'sidebar.panellist'))
    expect('客户端注册整页入口', registrations.some((item) => item.options.name === 'main' && item.options.key === 'planb-erp'))
    expect('客户端 apply 返回清理函数', typeof dispose === 'function')
    dispose()
  }

  // 审批流程页 / 审批中心页面服务端渲染冒烟：esbuild 打包页面后用 react-dom/server 渲染静态 HTML
  const { build } = await import('esbuild')
  const ssrDir = path.join(HOME, 'ssr')
  fs.mkdirSync(ssrDir, { recursive: true })
  const ssrEntry = path.join(ssrDir, 'entry.jsx')
  const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
  fs.writeFileSync(ssrEntry, `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import ApprovalsPage from '${clientDir}/pages/system/approvals.jsx'
import ApprovalFlowsPage from '${clientDir}/pages/system/approval-flows.jsx'
import EngineeringChangesPage from '${clientDir}/pages/production/engineering-changes.jsx'
import PlmDocumentsPage from '${clientDir}/pages/production/plm-documents.jsx'
import SamplingPlansPage, { SamplingRecordsPanel } from '${clientDir}/pages/production/sampling-plans.jsx'
import CapaPage, { CapaActionsPanel } from '${clientDir}/pages/production/capa.jsx'
import { ApprovalLaunchModal } from '${clientDir}/pages/supply/approval-launch.jsx'
import NotificationsPage, { openApprovalFocus } from '${clientDir}/pages/system/notifications.jsx'
import { getPageComponent } from '${clientDir}/pages/registry.jsx'
import { PAGES } from '${clientDir}/nav.js'
const context = {
  bootstrap: { company: {}, periods: [], currentPeriod: '2026-12' },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'approvals', pageInfo: {}, navigate: () => {},
  currentPeriod: '2026-12', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write', 'system.manage'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
const render = (element) => renderToStaticMarkup(<ErpContext.Provider value={context}>{element}</ErpContext.Provider>)
const capaActionData = {
  capa: { id: 1, number: 'CAPA-202612-0001', title: '线束成品导通不良纠正预防措施', status: 'in_progress', status_label: '进行中' },
  rows: [
    { id: 11, action: '隔离并返工本批不良品', owner: '吴芳', due_date: '2026-12-01', status: 'open', status_label: '未完成', completed_at: '', remark: '返工完成待复检', is_overdue: 1, overdue_days: 8 },
    { id: 12, action: '压接参数纳入工装点检表', owner: '张慧', due_date: '2026-12-20', status: 'done', status_label: '已完成', completed_at: '2026-12-06 10:20:00', remark: '', is_overdue: 0, overdue_days: 0 },
  ],
  summary: { total: 2, done: 1, open: 1, overdue: 1 },
}
const capaNoop = () => Promise.resolve()
export function renderAll() {
  const storage = {
    key: '',
    value: '',
    setItem(key, value) { this.key = key; this.value = value },
    getItem() { return null },
    removeItem() {},
  }
  const previousStorage = global.window.localStorage
  global.window.localStorage = storage
  const navigations = []
  const focusOk = openApprovalFocus(42, (target) => navigations.push(target))
  global.window.localStorage = previousStorage
  return {
    flows: render(<ApprovalFlowsPage />),
    approvals: render(<ApprovalsPage />),
    launch: render(<ApprovalLaunchModal open docType="sales_order" doc={{ id: 1, number: 'XS-2026-0001', total: 1000, approval_status: 'none' }} onClose={() => {}} onCreated={() => {}} />),
    changes: render(<EngineeringChangesPage />),
    plm: render(<PlmDocumentsPage />),
    ecnLaunch: render(<ApprovalLaunchModal open docType="engineering_change" doc={{ id: 1, number: 'ECN-202612-0001', total: 0, approval_status: 'none' }} onClose={() => {}} onCreated={() => {}} />),
    notifications: render(<NotificationsPage />),
    nav: Boolean(PAGES['approval-flows']) && Boolean(getPageComponent('approval-flows')) &&
      Boolean(PAGES['notifications']) && Boolean(getPageComponent('notifications')),
    plmNav: Boolean(PAGES['plm-documents']) && Boolean(getPageComponent('plm-documents')),
    sampling: render(<SamplingPlansPage />),
    samplingRecords: render(<SamplingRecordsPanel />),
    samplingNav: Boolean(PAGES['quality-sampling']) && Boolean(getPageComponent('quality-sampling')),
    capa: render(<CapaPage />),
    capaPanel: render(<CapaActionsPanel data={capaActionData} loading={false} error={null} onRetry={() => {}} canWrite onCreate={capaNoop} onComplete={capaNoop} onReopen={capaNoop} onDelete={capaNoop} />),
    capaPanelClosed: render(<CapaActionsPanel data={{ ...capaActionData, capa: { ...capaActionData.capa, status: 'closed', status_label: '已关闭' } }} loading={false} error={null} onRetry={() => {}} canWrite onCreate={capaNoop} onComplete={capaNoop} onReopen={capaNoop} onDelete={capaNoop} />),
    capaPanelEmpty: render(<CapaActionsPanel data={{ capa: capaActionData.capa, rows: [], summary: { total: 0, done: 0, open: 0, overdue: 0 } }} loading={false} error={null} onRetry={() => {}} canWrite onCreate={capaNoop} onComplete={capaNoop} onReopen={capaNoop} onDelete={capaNoop} />),
    capaNav: Boolean(PAGES['capa']) && Boolean(getPageComponent('capa')),
    focus: {
      ok: focusOk,
      key: storage.key,
      id: storage.value ? JSON.parse(storage.value).id : 0,
      target: navigations[0] || '',
    },
  }
}
`)
  await build({
    entryPoints: [ssrEntry],
    bundle: true,
    outfile: path.join(ssrDir, 'bundle.cjs'),
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    nodePaths: [path.join(REPO, 'node_modules')],
    logLevel: 'silent',
  })
  global.window = {
    __ERP_CONTEXT__: { page: 'approvals', user: '张慧', org: '默认组织' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
  }
  global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
  const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))
  const rendered = ssr.renderAll()
  expect('审批流程页导航与注册可达', rendered.nav === true)
  expect('审批流程页可服务端渲染', rendered.flows.includes('审批流程') && rendered.flows.includes('智能预审（规则）'))
  expect('审批中心可服务端渲染并含待我审批', rendered.approvals.includes('待我审批') && rendered.approvals.includes('逐节点处理'))
  expect('发起审批弹窗可服务端渲染', rendered.launch.includes('发起审批') && rendered.launch.includes('XS-2026-0001'))
  expect('工程变更页可服务端渲染', rendered.changes.includes('工程变更') && rendered.changes.includes('新建变更') &&
    rendered.changes.includes('已应用'))
  expect('工程变更发起审批弹窗显示工程变更标签与金额不适用', rendered.ecnLaunch.includes('工程变更') &&
    rendered.ecnLaunch.includes('ECN-202612-0001') && rendered.ecnLaunch.includes('不适用'))
  expect('审批中心单据类型选项含工程变更', rendered.approvals.includes('工程变更'))
  expect('消息中心页可服务端渲染', rendered.notifications.includes('消息中心') &&
    rendered.notifications.includes('全部已读') && rendered.notifications.includes('未读') &&
    rendered.notifications.includes('全部类型'))
  expect('消息中心导航与注册可达', rendered.nav === true)
  expect('审批消息跳转写入审批中心定位', rendered.focus.ok === true &&
    rendered.focus.key === 'planb-erp.approvals.focus' && rendered.focus.id === 42 &&
    rendered.focus.target === 'approvals', JSON.stringify(rendered.focus))
  expect('图文档页可服务端渲染并含附件入口', rendered.plm.includes('图文档') &&
    rendered.plm.includes('新建图文档') && rendered.plm.includes('图片 / PDF 附件'))
  expect('图文档页导航与注册可达', rendered.plmNav === true)
  expect('抽样方案页可服务端渲染并含抽检记录页签', rendered.sampling.includes('抽样方案') &&
    rendered.sampling.includes('方案计算') && rendered.sampling.includes('抽检记录'))
  expect('抽检记录表单与列表可服务端渲染', rendered.samplingRecords.includes('登记抽检记录') &&
    rendered.samplingRecords.includes('实测不合格数') && rendered.samplingRecords.includes('抽样人') &&
    rendered.samplingRecords.includes('导出 CSV'))
  expect('抽样方案页导航与注册可达', rendered.samplingNav === true)
  expect('CAPA 页可服务端渲染', rendered.capa.includes('纠正预防措施') &&
    rendered.capa.includes('新建 CAPA') && rendered.capa.includes('状态流转'))
  expect('CAPA 措施跟踪区可服务端渲染汇总与行', rendered.capaPanel.includes('措施跟踪') &&
    rendered.capaPanel.includes('已完成 1') && rendered.capaPanel.includes('未完成 1') &&
    rendered.capaPanel.includes('逾期 1') && rendered.capaPanel.includes('隔离并返工本批不良品') &&
    rendered.capaPanel.includes('吴芳') && rendered.capaPanel.includes('完成时间') &&
    rendered.capaPanel.includes('重新打开') && rendered.capaPanel.includes('保存措施'))
  expect('CAPA 措施跟踪区渲染完成时间与备注', rendered.capaPanel.includes('2026-12-06') &&
    rendered.capaPanel.includes('返工完成待复检'))
  expect('CAPA 措施跟踪区已关闭时只读', !rendered.capaPanelClosed.includes('保存措施') &&
    rendered.capaPanelClosed.includes('只能查看历史措施'))
  expect('CAPA 措施跟踪区空态', rendered.capaPanelEmpty.includes('还没有措施记录'))
  expect('CAPA 页导航与注册可达', rendered.capaNav === true)

  cleanup()
  server.close()

  // 旧账套升级：补审批列、补流程种子、回填待办角色（放最后，会关闭并重开账套）
  const migratePath = store.info().dbPath
  store.close()
  const rawDb = new DatabaseSync(migratePath)
  try {
    rawDb.exec('DROP TABLE IF EXISTS approval_flows')
    rawDb.exec('DROP TABLE IF EXISTS notifications')
    for (const column of ['nodes_json', 'current_node_index', 'assigned_role', 'assigned_user_id', 'ai_precheck_status', 'ai_precheck_json']) {
      rawDb.exec('ALTER TABLE approval_requests DROP COLUMN ' + column)
    }
    rawDb.exec("UPDATE app_meta SET value = '20' WHERE key = 'schema_version'")
  } finally {
    rawDb.close()
  }
  const migrated = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  migrated.open()
  const migratedDb = migrated.requireDb()
  const migrateOne = (sql, params = []) => migratedDb.prepare(sql).get(...params) || null
  const migrateAll = (sql, params = []) => migratedDb.prepare(sql).all(...params)
  expect('旧账套升级：结构版本推进到 37', String(migrateOne("SELECT value FROM app_meta WHERE key = 'schema_version'").value) === '37')
  const migratedColumns = migrateAll('SELECT name FROM pragma_table_info(?)', ['approval_requests']).map((row) => row.name)
  expect('旧账套升级：补齐审批节点与预审列', ['nodes_json', 'current_node_index', 'assigned_role', 'assigned_user_id', 'ai_precheck_status', 'ai_precheck_json'].every((name) => migratedColumns.includes(name)))
  expect('旧账套升级：补齐 12 类默认审批流程', migrateAll('SELECT * FROM approval_flows').length === 12)
  const migratedEcnFlow = migrateOne("SELECT * FROM approval_flows WHERE doc_type = 'engineering_change'")
  expect('旧账套升级：工程变更流程默认启用会计审核', Boolean(migratedEcnFlow) &&
    Number(migratedEcnFlow.enabled) === 1 && Number(migratedEcnFlow.ai_precheck) === 0)
  const migratedEcn = migrateOne("SELECT * FROM engineering_changes WHERE number = 'ECN-202612-0001'")
  const migratedEcnRequests = migratedEcn
    ? migrateAll("SELECT * FROM approval_requests WHERE doc_type = 'engineering_change' AND doc_id = ?", [migratedEcn.id])
    : []
  expect('旧账套升级：审批中演示 ECN 补齐待审批申请', Boolean(migratedEcn) && migratedEcnRequests.length >= 1 &&
    migratedEcnRequests.some((row) => row.status === 'pending'), migratedEcnRequests.map((row) => row.number).join(','))
  const migratedPending = migrateAll("SELECT * FROM approval_requests WHERE status = 'pending'")
  expect('旧账套升级：待审批申请回填待办角色', migratedPending.length > 0 && migratedPending.every((row) => String(row.assigned_role || '').length > 0),
    migratedPending.map((row) => row.number + ':' + row.assigned_role).join(','))
  const migratedNotifyColumns = migrateAll('SELECT name FROM pragma_table_info(?)', ['notifications']).map((row) => row.name)
  expect('旧账套升级：自动补建 notifications 表', ['id', 'user_id', 'role', 'type', 'title', 'content', 'link_page', 'link_id', 'level', 'read_at', 'created_at']
    .every((name) => migratedNotifyColumns.includes(name)), migratedNotifyColumns.join(','))
  const migratedNotifyIndexes = migrateAll("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'notifications'").map((row) => row.name)
  expect('旧账套升级：notifications 索引 role/read_at 与 user_id/read_at', migratedNotifyIndexes.includes('idx_notifications_role_read') &&
    migratedNotifyIndexes.includes('idx_notifications_user_read'), migratedNotifyIndexes.join(','))
  migrated.close()

  // 版本 22 账套升级：缺 notifications 表时由 SCHEMA_SQL 的 IF NOT EXISTS 补建，版本推进到 37
  const rawDb22 = new DatabaseSync(migratePath)
  try {
    rawDb22.exec('DROP TABLE IF EXISTS notifications')
    rawDb22.exec("UPDATE app_meta SET value = '22' WHERE key = 'schema_version'")
  } finally {
    rawDb22.close()
  }
  const migrated22 = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  migrated22.open()
  const migrated22Db = migrated22.requireDb()
  const migrate22One = (sql, params = []) => migrated22Db.prepare(sql).get(...params) || null
  const migrate22All = (sql, params = []) => migrated22Db.prepare(sql).all(...params)
  expect('旧账套升级：版本 22 账套推进到 37', String(migrate22One("SELECT value FROM app_meta WHERE key = 'schema_version'").value) === '37')
  const notifyColumnCount = migrate22All('SELECT name FROM pragma_table_info(?)', ['notifications']).length
  expect('旧账套升级：版本 22 账套自动补建 notifications 表', notifyColumnCount === 11, '列数 ' + notifyColumnCount)
  migrated22.close()

  // 版本 23 账套升级：图文档缺附件三列时由 APPENDED_COLUMNS 补齐并推进到 37，原图文档保留
  const plmKeepCode = plmAttachments.GIF ? plmAttachments.GIF.code : 'WB-202612-0001'
  const rawDb23 = new DatabaseSync(migratePath)
  try {
    for (const column of ['file_data', 'file_type', 'file_size']) {
      rawDb23.exec('ALTER TABLE plm_documents DROP COLUMN ' + column)
    }
    rawDb23.exec("UPDATE app_meta SET value = '23' WHERE key = 'schema_version'")
  } finally {
    rawDb23.close()
  }
  const migrated23 = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  migrated23.open()
  const migrated23Db = migrated23.requireDb()
  const migrate23One = (sql, params = []) => migrated23Db.prepare(sql).get(...params) || null
  const migrate23All = (sql, params = []) => migrated23Db.prepare(sql).all(...params)
  expect('旧账套升级：版本 23 账套推进到 37', String(migrate23One("SELECT value FROM app_meta WHERE key = 'schema_version'").value) === '37')
  const plmColumns23 = migrate23All('SELECT name FROM pragma_table_info(?)', ['plm_documents']).map((row) => row.name)
  expect('旧账套升级：补齐图文档附件三列', ['file_data', 'file_type', 'file_size']
    .every((name) => plmColumns23.includes(name)), plmColumns23.join(','))
  const keptDocument = migrate23One('SELECT * FROM plm_documents WHERE code = ?', [plmKeepCode])
  expect('旧账套升级：原图文档保留且新列默认无附件', Boolean(keptDocument) &&
    String(keptDocument.file_data || '') === '' && String(keptDocument.file_type || '') === '' &&
    Number(keptDocument.file_size) === 0, plmKeepCode)
  const upgradedAttachment = plmModule.createPlmDocument(migrated23Db, {
    name: '升级后附件', file_name: 'upgrade.png', file_type: 'image/png',
    file_size: pngBytes.length, file_data: pngBytes.toString('base64'),
  })
  expect('旧账套升级：升级后仍可写入图文档附件', upgradedAttachment.row.has_file === true &&
    upgradedAttachment.row.file_type === 'image/png' && Number(upgradedAttachment.row.file_size) === pngBytes.length)
  migrated23.close()

  // 版本 24 账套升级：缺 quality_sampling_records 表时由 SCHEMA_SQL 的 IF NOT EXISTS 补建并推进到 37
  const rawDb24 = new DatabaseSync(migratePath)
  try {
    rawDb24.exec('DROP TABLE IF EXISTS quality_sampling_records')
    rawDb24.exec("UPDATE app_meta SET value = '24' WHERE key = 'schema_version'")
  } finally {
    rawDb24.close()
  }
  const migrated24 = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  migrated24.open()
  const migrated24Db = migrated24.requireDb()
  const migrate24One = (sql, params = []) => migrated24Db.prepare(sql).get(...params) || null
  const migrate24All = (sql, params = []) => migrated24Db.prepare(sql).all(...params)
  expect('旧账套升级：版本 24 账套推进到 37', String(migrate24One("SELECT value FROM app_meta WHERE key = 'schema_version'").value) === '37')
  const samplingColumns = migrate24All('SELECT name FROM pragma_table_info(?)', ['quality_sampling_records']).map((row) => row.name)
  expect('旧账套升级：补建 quality_sampling_records 表', ['id', 'inspection_id', 'standard_id', 'standard_code', 'standard_name',
    'lot_size', 'sample_size', 'aql', 'accept_number', 'reject_number', 'defectives', 'verdict', 'inspector',
    'sampled_at', 'remark', 'created_at'].every((name) => samplingColumns.includes(name)), samplingColumns.join(','))
  const samplingIndexes = migrate24All("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'quality_sampling_records'")
    .map((row) => row.name)
  expect('旧账套升级：quality_sampling_records 索引 inspection / sampled_at 与 standard / sampled_at',
    samplingIndexes.includes('idx_quality_sampling_records_inspection') &&
    samplingIndexes.includes('idx_quality_sampling_records_standard'), samplingIndexes.join(','))
  const upgradedRecord = samplingModule.createSamplingRecord(migrated24, {
    standardId: 1, lotSize: 500, sampleSize: 20, defectives: 1,
  })
  expect('旧账套升级：升级后仍可归档抽检记录', Boolean(upgradedRecord.row.id) &&
    upgradedRecord.row.sample_size === 20 && upgradedRecord.row.standard_code === 'QS-0001',
  JSON.stringify({ id: upgradedRecord.row.id, verdict: upgradedRecord.row.verdict }))
  migrated24.close()

  // 版本 25 账套升级：缺 capa_actions 表时由 SCHEMA_SQL 的 IF NOT EXISTS 补建并推进到 37
  const rawDb25 = new DatabaseSync(migratePath)
  try {
    rawDb25.exec('DROP TABLE IF EXISTS capa_actions')
    rawDb25.exec("UPDATE app_meta SET value = '25' WHERE key = 'schema_version'")
  } finally {
    rawDb25.close()
  }
  const migrated25 = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  migrated25.open()
  const migrated25Db = migrated25.requireDb()
  const migrate25One = (sql, params = []) => migrated25Db.prepare(sql).get(...params) || null
  const migrate25All = (sql, params = []) => migrated25Db.prepare(sql).all(...params)
  expect('旧账套升级：版本 25 账套推进到 37', String(migrate25One("SELECT value FROM app_meta WHERE key = 'schema_version'").value) === '37')
  const actionColumns = migrate25All('SELECT name FROM pragma_table_info(?)', ['capa_actions']).map((row) => row.name)
  expect('旧账套升级：补建 capa_actions 表', ['id', 'capa_id', 'action', 'owner', 'due_date', 'status',
    'completed_at', 'remark', 'created_by', 'created_at'].every((name) => actionColumns.includes(name)), actionColumns.join(','))
  const actionIndexes = migrate25All("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'capa_actions'")
    .map((row) => row.name)
  expect('旧账套升级：capa_actions 索引 capa_id 与 status', actionIndexes.includes('idx_capa_actions_capa') &&
    actionIndexes.includes('idx_capa_actions_status'), actionIndexes.join(','))
  const upgradedCapa = migrate25One("SELECT id FROM capa_records WHERE status IN ('open', 'in_progress', 'pending_verify') ORDER BY id LIMIT 1")
  const upgradedAction = qmsModule.createCapaAction(migrated25, Number(upgradedCapa.id), {
    action: '升级后补登措施', owner: '张慧', due_date: '2026-12-31',
  })
  expect('旧账套升级：升级后仍可登记措施', Boolean(upgradedAction.row.id) && upgradedAction.row.status === 'open' &&
    upgradedAction.row.capa_id === Number(upgradedCapa.id) && upgradedAction.row.owner === '张慧',
  JSON.stringify({ id: upgradedAction.row.id, status: upgradedAction.row.status }))
  migrated25.close()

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
