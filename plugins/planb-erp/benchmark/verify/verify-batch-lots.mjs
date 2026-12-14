#!/usr/bin/env node
/**
 * planb-erp 批次属性与条码管理验收。
 *
 * 覆盖：库存批次视图字段（生产日期 / 有效期 / 质检状态 / 条码 / 效期状态 / 临期天数）、
 * 批次属性更新与日期 / 状态白名单校验、批次唯一条码生成（69 + 10 位、幂等、冲突重试、唯一索引）、
 * 按条码精确查找、q / barcode / qualityStatus / expiryStatus 筛选与 summary 口径、
 * 回环接口与写权限 403、批次属性写审计、流水重放后批次属性与行 id 保持，以及批次台账页面 JSX 构建。
 * 只使用临时目录与临时账套，不触碰本机账套。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-batch-lots-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const BATCH_PREFIX = 'BATCHLOT-'
const PAGE_FILE = path.join('client', 'erp', 'pages', 'supply', 'inventory-aging.jsx')
const NEAR_EXPIRY_DAYS = 30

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

function pad2(value) {
  return (Number(value) < 10 ? '0' : '') + Number(value)
}

/** 相对今天的自然日日期，月份与日期都按本地时区补零。 */
function dateOfOffset(offset) {
  const probe = new Date()
  probe.setDate(probe.getDate() + Number(offset || 0))
  return probe.getFullYear() + '-' + pad2(probe.getMonth() + 1) + '-' + pad2(probe.getDate())
}

function errorOf(work) {
  try {
    work()
    return ''
  } catch (error) {
    return String(error && error.message ? error.message : error)
  }
}

function round(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

async function main() {
  console.log('planb-erp 批次属性与条码验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'))
  expect('插件清单', manifest.id === 'planb-erp' && Boolean(manifest.host) && Boolean(manifest.client))
  for (const file of ['host/services/inventory.js', 'host/api/routes-inventory.js', PAGE_FILE]) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const inventory = await import(path.join(PLUGIN, 'host/services/inventory.js'))

  let server = null
  try {
    const material = db.prepare('SELECT * FROM materials ORDER BY id LIMIT 1').get()
    const warehouse = db.prepare('SELECT * FROM warehouses ORDER BY id LIMIT 1').get()
    expect('临时账套已生成演示数据', Boolean(material && warehouse),
      material ? material.code + ' / ' + warehouse.name : '缺少物料或仓库')

    // 用真实入库流水造 5 个批次：临期、已过期、正常、无有效期、条码冲突占位
    const batchNames = ['NEAR', 'EXPIRED', 'FRESH', 'PENDING', 'BCONFLICT']
    for (const name of batchNames) {
      inventory.stockIn(db, {
        material_id: Number(material.id), warehouse_id: Number(warehouse.id),
        qty: 10, unit_cost: 3, batch: BATCH_PREFIX + name, date: dateOfOffset(0),
      })
    }
    const lotsOf = (query) => inventory.listInventoryLots(store, { materialId: Number(material.id), batch: BATCH_PREFIX, ...query })
    const byBatch = new Map()
    for (const row of lotsOf({}).rows) byBatch.set(row.batch, row)
    const lotA = byBatch.get(BATCH_PREFIX + 'NEAR')
    const lotB = byBatch.get(BATCH_PREFIX + 'EXPIRED')
    const lotC = byBatch.get(BATCH_PREFIX + 'FRESH')
    const lotD = byBatch.get(BATCH_PREFIX + 'PENDING')
    const lotE = byBatch.get(BATCH_PREFIX + 'BCONFLICT')
    expect('入库生成 5 个批次结存', Boolean(lotA && lotB && lotC && lotD && lotE),
      lotsOf({}).rows.map((row) => row.batch).join(','))
    expect('批次视图默认质检状态为待检', lotA.quality_status === 'pending' && lotA.quality_status_label === '待检',
      lotA.quality_status + ' / ' + lotA.quality_status_label)
    expect('批次视图默认无有效期', lotA.expiry_status === 'no_expiry' && lotA.days_to_expiry === null,
      lotA.expiry_status + ' / ' + String(lotA.days_to_expiry))
    expect('批次视图返回条码与生产日期字段',
      Object.prototype.hasOwnProperty.call(lotA, 'barcode') && Object.prototype.hasOwnProperty.call(lotA, 'production_date'),
      JSON.stringify({ barcode: lotA.barcode, production_date: lotA.production_date }))

    // 属性更新：临期 / 已过期 / 正常 / 待检四种口径
    const updateA = inventory.updateLotAttributes(store, lotA.id, {
      productionDate: dateOfOffset(-60), expiryDate: dateOfOffset(10), qualityStatus: 'pass', remark: '验收：临期批次',
    })
    expect('属性更新返回合格标签与生产日期', updateA.row.quality_status === 'pass' && updateA.row.quality_status_label === '合格' &&
      updateA.row.production_date === dateOfOffset(-60), JSON.stringify({ quality: updateA.row.quality_status, production: updateA.row.production_date }))
    expect('临期批次按 10 天换算', updateA.row.expiry_status === 'near' && updateA.row.expiry_status_label === '临期' &&
      updateA.row.days_to_expiry === 10, updateA.row.expiry_status + ' / ' + String(updateA.row.days_to_expiry))
    expect('属性更新原样返回备注用于审计', updateA.remark === '验收：临期批次', updateA.remark)
    const updateB = inventory.updateLotAttributes(store, lotB.id, {
      productionDate: dateOfOffset(-90), expiryDate: dateOfOffset(-5), qualityStatus: 'fail',
    })
    expect('已过期批次按负天数换算', updateB.row.expiry_status === 'expired' && updateB.row.days_to_expiry === -5,
      updateB.row.expiry_status + ' / ' + String(updateB.row.days_to_expiry))
    const updateC = inventory.updateLotAttributes(store, lotC.id, {
      productionDate: dateOfOffset(-10), expiryDate: dateOfOffset(120), qualityStatus: 'conditional',
    })
    expect('正常效期批次', updateC.row.expiry_status === 'fresh' && updateC.row.quality_status === 'conditional',
      updateC.row.expiry_status + ' / ' + updateC.row.quality_status)
    const dbRowA = db.prepare('SELECT production_date, expiry_date, quality_status, barcode FROM inventory_lots WHERE id = ?').get(lotA.id)
    expect('批次属性落库到 inventory_lots', dbRowA.production_date === dateOfOffset(-60) &&
      dbRowA.expiry_date === dateOfOffset(10) && dbRowA.quality_status === 'pass', JSON.stringify(dbRowA))

    // 临期阈值边界：30 天临期、31 天正常
    const boundary30 = inventory.updateLotAttributes(store, lotA.id, { expiryDate: dateOfOffset(NEAR_EXPIRY_DAYS) })
    expect('有效期第 30 天仍按临期', boundary30.row.expiry_status === 'near' && boundary30.row.days_to_expiry === NEAR_EXPIRY_DAYS,
      boundary30.row.expiry_status + ' / ' + String(boundary30.row.days_to_expiry))
    const boundary31 = inventory.updateLotAttributes(store, lotA.id, { expiryDate: dateOfOffset(NEAR_EXPIRY_DAYS + 1) })
    expect('有效期第 31 天按正常', boundary31.row.expiry_status === 'fresh', boundary31.row.expiry_status)
    inventory.updateLotAttributes(store, lotA.id, { expiryDate: dateOfOffset(10) })
    const sameDay = inventory.updateLotAttributes(store, lotA.id, { productionDate: dateOfOffset(10) })
    expect('生产日期与有效期同一天允许', sameDay.row.production_date === dateOfOffset(10))
    inventory.updateLotAttributes(store, lotA.id, { productionDate: dateOfOffset(-60) })

    // 清除日期
    const cleared = inventory.updateLotAttributes(store, lotD.id, { productionDate: '', expiryDate: '' })
    expect('留空可清除批次日期', cleared.row.production_date === '' && cleared.row.expiry_date === '' &&
      cleared.row.expiry_status === 'no_expiry' && cleared.row.days_to_expiry === null)

    // 校验分支
    expect('伪造日历日被拒绝', /不是合法日期/.test(errorOf(() =>
      inventory.updateLotAttributes(store, lotA.id, { productionDate: '2026-02-30' }))))
    expect('非法日期格式被拒绝', /YYYY-MM-DD/.test(errorOf(() =>
      inventory.updateLotAttributes(store, lotA.id, { expiryDate: '2026/12/01' }))))
    expect('生产日期晚于有效期被拒绝', /生产日期不能晚于有效期/.test(errorOf(() =>
      inventory.updateLotAttributes(store, lotA.id, { productionDate: dateOfOffset(1), expiryDate: dateOfOffset(0) }))))
    expect('非法质检状态被拒绝', /质检状态只能是/.test(errorOf(() =>
      inventory.updateLotAttributes(store, lotA.id, { qualityStatus: 'good' }))))
    expect('空质检状态被拒绝', /质检状态只能是/.test(errorOf(() =>
      inventory.updateLotAttributes(store, lotA.id, { qualityStatus: '' }))))
    expect('不存在的批次被拒绝', /批次库存不存在/.test(errorOf(() =>
      inventory.updateLotAttributes(store, 99999999, { qualityStatus: 'pass' }))))
    const untouched = db.prepare('SELECT production_date, expiry_date, quality_status FROM inventory_lots WHERE id = ?').get(lotA.id)
    expect('校验失败不写入脏数据', untouched.production_date === dateOfOffset(-60) && untouched.quality_status === 'pass',
      JSON.stringify(untouched))

    // 条码生成：格式、幂等、唯一、冲突重试、唯一索引
    const barcodeA = inventory.generateLotBarcode(store, lotA.id)
    expect('批次条码为 69 + 10 位数字', /^69\d{10}$/.test(barcodeA.row.barcode), barcodeA.row.barcode)
    expect('首次生成标记 generated', barcodeA.generated === true)
    const barcodeA2 = inventory.generateLotBarcode(store, lotA.id)
    expect('已有条码不重复生成', barcodeA2.generated === false && barcodeA2.row.barcode === barcodeA.row.barcode,
      barcodeA2.row.barcode)
    const barcodeB = inventory.generateLotBarcode(store, lotB.id)
    expect('不同批次条码互不相同', barcodeB.row.barcode !== barcodeA.row.barcode,
      barcodeA.row.barcode + ' / ' + barcodeB.row.barcode)
    const occupied = inventory.lotBarcodeCandidate(lotC.id, 0)
    db.prepare('UPDATE inventory_lots SET barcode = ? WHERE id = ?').run(occupied, lotE.id)
    const barcodeC = inventory.generateLotBarcode(store, lotC.id)
    expect('条码冲突时重试下一个候选码', barcodeC.row.barcode === inventory.lotBarcodeCandidate(lotC.id, 1) &&
      barcodeC.row.barcode !== occupied, occupied + ' -> ' + barcodeC.row.barcode)
    let duplicateBlocked = ''
    try {
      db.prepare('UPDATE inventory_lots SET barcode = ? WHERE id = ?').run(barcodeA.row.barcode, lotE.id)
    } catch (error) {
      duplicateBlocked = String(error && error.message ? error.message : error)
    }
    expect('唯一索引拦截重复条码', /UNIQUE/i.test(duplicateBlocked), duplicateBlocked)

    // 按条码查找
    const found = inventory.findLotByBarcode(store, barcodeA.row.barcode)
    expect('按条码查找命中批次', found.found === true && found.row.batch === BATCH_PREFIX + 'NEAR' &&
      found.row.quality_status === 'pass', JSON.stringify({ found: found.found, batch: found.row && found.row.batch }))
    const missing = inventory.findLotByBarcode(store, '690000000000')
    expect('未命中条码返回 found=false', missing.found === false && missing.row === null)
    expect('空条码查找被拒绝', /请输入批次条码/.test(errorOf(() => inventory.findLotByBarcode(store, ' '))))
    expect('条码查找忽略首尾空格', inventory.findLotByBarcode(store, '  ' + barcodeA.row.barcode + '  ').found === true)
    expect('不存在批次生成条码被拒绝', /批次库存不存在/.test(errorOf(() => inventory.generateLotBarcode(store, 99999999))))

    // 筛选与 summary
    const allLots = lotsOf({})
    const summary = allLots.summary
    expect('summary 统计临期数量', summary.near_expiry_count === 1, String(summary.near_expiry_count))
    expect('summary 统计过期数量', summary.expired_count === 1, String(summary.expired_count))
    // 只有 NEAR / EXPIRED / FRESH 三个批次维护过质检状态，其余两个批次保持默认待检
    expect('summary 统计待检数量', summary.pending_quality_count === 2, String(summary.pending_quality_count))
    expect('summary 统计已生成条码数量', summary.barcode_count === 4, String(summary.barcode_count))
    expect('summary 小计与批次行一致', summary.count === 5 && summary.qty === 50 && summary.amount === 150,
      JSON.stringify({ count: summary.count, qty: summary.qty, amount: summary.amount }))
    const passOnly = lotsOf({ qualityStatus: 'pass' })
    expect('质检状态筛选只返回合格批次', passOnly.rows.length === 1 && passOnly.rows[0].batch === BATCH_PREFIX + 'NEAR' &&
      passOnly.totals.count === 1, passOnly.rows.map((row) => row.batch).join(','))
    expect('状态筛选后 summary 与列表同口径', passOnly.summary.count === 1 && passOnly.summary.near_expiry_count === 1 &&
      passOnly.summary.expired_count === 0 && passOnly.summary.pending_quality_count === 0,
      JSON.stringify(passOnly.summary))
    const expiredOnly = lotsOf({ expiryStatus: 'expired' })
    expect('效期状态筛选只返回已过期批次', expiredOnly.rows.length === 1 && expiredOnly.rows[0].batch === BATCH_PREFIX + 'EXPIRED',
      expiredOnly.rows.map((row) => row.batch).join(','))
    expect('效期筛选后 summary 只统计已过期', expiredOnly.summary.count === 1 && expiredOnly.summary.expired_count === 1 &&
      expiredOnly.summary.near_expiry_count === 0, JSON.stringify(expiredOnly.summary))
    const noExpiryOnly = lotsOf({ expiryStatus: 'no_expiry' })
    const noExpiryBatches = noExpiryOnly.rows.map((row) => row.batch).sort()
    expect('无有效期筛选返回未登记有效期的批次', noExpiryOnly.rows.length === 2 &&
      noExpiryBatches[0] === BATCH_PREFIX + 'BCONFLICT' && noExpiryBatches[1] === BATCH_PREFIX + 'PENDING',
      noExpiryBatches.join(','))
    const byBarcodeFilter = lotsOf({ barcode: barcodeA.row.barcode })
    expect('条码筛选命中唯一批次', byBarcodeFilter.rows.length === 1 && byBarcodeFilter.rows[0].batch === BATCH_PREFIX + 'NEAR')
    const byKeyword = lotsOf({ q: barcodeB.row.barcode })
    expect('关键字 q 支持匹配条码', byKeyword.rows.length === 1 && byKeyword.rows[0].batch === BATCH_PREFIX + 'EXPIRED')
    expect('非法质检筛选被拒绝', /质检状态只能是/.test(errorOf(() => lotsOf({ qualityStatus: 'good' }))))
    expect('非法效期筛选被拒绝', /效期状态只能是/.test(errorOf(() => lotsOf({ expiryStatus: 'soon' }))))

    // 回环接口：筛选透传、按码查找、属性更新、条码生成、错误分支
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
    const lotsApi = await call('GET', '/erp/api/inventory/lots?materialId=' + Number(material.id) +
      '&batch=' + encodeURIComponent(BATCH_PREFIX) + '&qualityStatus=pass')
    expect('接口按质检状态筛选批次', lotsApi.status === 200 && Array.isArray(lotsApi.data.rows) && lotsApi.data.rows.length === 1 &&
      lotsApi.data.rows[0].batch === BATCH_PREFIX + 'NEAR', JSON.stringify(lotsApi.data && lotsApi.data.rows && lotsApi.data.rows.length))
    expect('接口返回批次 summary', Boolean(lotsApi.data.summary) && lotsApi.data.summary.near_expiry_count === 1,
      JSON.stringify(lotsApi.data && lotsApi.data.summary))
    const filteredApi = await call('GET', '/erp/api/inventory/lots?materialId=' + Number(material.id) +
      '&batch=' + encodeURIComponent(BATCH_PREFIX) + '&expiryStatus=expired&barcode=' + encodeURIComponent(barcodeB.row.barcode))
    expect('接口透传效期与条码筛选', filteredApi.status === 200 && filteredApi.data.rows.length === 1 &&
      filteredApi.data.rows[0].batch === BATCH_PREFIX + 'EXPIRED')
    const badFilterApi = await call('GET', '/erp/api/inventory/lots?expiryStatus=soon')
    expect('接口拒绝非法效期筛选', badFilterApi.status === 400 && /效期状态只能是/.test(badFilterApi.data.error),
      badFilterApi.data && badFilterApi.data.error)
    const byBarcodeApi = await call('GET', '/erp/api/inventory/lots/by-barcode/' + encodeURIComponent(barcodeA.row.barcode))
    expect('接口按条码返回批次', byBarcodeApi.status === 200 && byBarcodeApi.data.found === true &&
      byBarcodeApi.data.row.batch === BATCH_PREFIX + 'NEAR')
    const missingBarcodeApi = await call('GET', '/erp/api/inventory/lots/by-barcode/690000000000')
    expect('接口未命中条码返回 found=false', missingBarcodeApi.status === 200 && missingBarcodeApi.data.found === false)
    const postAttributes = await call('POST', '/erp/api/inventory/lots/' + lotD.id + '/attributes', {
      productionDate: dateOfOffset(-3), expiryDate: dateOfOffset(45), qualityStatus: 'conditional', remark: '接口验收',
    })
    expect('接口更新批次属性', postAttributes.status === 200 && postAttributes.data.row.quality_status === 'conditional' &&
      postAttributes.data.row.expiry_status === 'fresh' && postAttributes.data.row.days_to_expiry === 45,
      JSON.stringify(postAttributes.data && postAttributes.data.row && {
        quality: postAttributes.data.row.quality_status, expiry: postAttributes.data.row.expiry_status,
      }))
    const badAttributesApi = await call('POST', '/erp/api/inventory/lots/' + lotD.id + '/attributes', { productionDate: '2026-02-30' })
    expect('接口拒绝非法日期', badAttributesApi.status === 400 && /不是合法日期/.test(badAttributesApi.data.error),
      badAttributesApi.data && badAttributesApi.data.error)
    const postBarcode = await call('POST', '/erp/api/inventory/lots/' + lotD.id + '/barcode', {})
    expect('接口生成批次条码', postBarcode.status === 200 && /^69\d{10}$/.test(postBarcode.data.row.barcode) &&
      postBarcode.data.generated === true, postBarcode.data && postBarcode.data.row && postBarcode.data.row.barcode)
    const postBarcodeAgain = await call('POST', '/erp/api/inventory/lots/' + lotD.id + '/barcode', {})
    expect('接口生成条码幂等', postBarcodeAgain.status === 200 && postBarcodeAgain.data.generated === false &&
      postBarcodeAgain.data.row.barcode === postBarcode.data.row.barcode)

    // 写权限：出纳只读，写批次属性 / 条码 返回 403
    const cashier = db.prepare("SELECT id, username FROM users WHERE username = 'cashier'").get()
    const admin = db.prepare("SELECT id, username FROM users WHERE username = 'admin'").get()
    if (!cashier || !admin) {
      fail('临时账套包含出纳与管理员账号', '缺少演示账号')
    } else {
      store.setCurrentUser(Number(cashier.id))
      const deniedAttributes = await call('POST', '/erp/api/inventory/lots/' + lotA.id + '/attributes', { qualityStatus: 'pass' })
      expect('出纳写批次属性返回 403', deniedAttributes.status === 403 && /业务单据/.test(deniedAttributes.data.error),
        deniedAttributes.data && deniedAttributes.data.error)
      const deniedBarcode = await call('POST', '/erp/api/inventory/lots/' + lotD.id + '/barcode', {})
      expect('出纳生成条码返回 403', deniedBarcode.status === 403 && /业务单据/.test(deniedBarcode.data.error),
        deniedBarcode.data && deniedBarcode.data.error)
      const cashierRead = await call('GET', '/erp/api/inventory/lots?materialId=' + Number(material.id) +
        '&batch=' + encodeURIComponent(BATCH_PREFIX))
      expect('出纳可只读批次台账', cashierRead.status === 200 && cashierRead.data.rows.length === 5)
      const cashierLookup = await call('GET', '/erp/api/inventory/lots/by-barcode/' + encodeURIComponent(barcodeA.row.barcode))
      expect('出纳可使用扫码定位接口', cashierLookup.status === 200 && cashierLookup.data.found === true)
      store.setCurrentUser(Number(admin.id))
      const adminUpdate = await call('POST', '/erp/api/inventory/lots/' + lotD.id + '/attributes', { qualityStatus: 'pending' })
      expect('管理员写批次属性通过', adminUpdate.status === 200 && adminUpdate.data.row.quality_status === 'pending')
    }

    // 审计留痕
    const attributesAudit = db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'inventory.lot.attributes'").get()
    expect('批次属性修改写审计', Number(attributesAudit.n) >= 2, '审计 ' + Number(attributesAudit.n) + ' 条')
    const barcodeAudit = db.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'inventory.lot.barcode'").get()
    expect('批次条码生成写审计', Number(barcodeAudit.n) >= 2, '审计 ' + Number(barcodeAudit.n) + ' 条')

    // 流水重放：直接写流水模拟采购/销售绕过批次增量后，列表追平台账也要保留属性、条码与行 id
    const beforeRows = db.prepare(`SELECT id, batch, barcode, production_date, expiry_date, quality_status
      FROM inventory_lots WHERE material_id = ? AND batch LIKE ? ORDER BY id`).all(Number(material.id), BATCH_PREFIX + '%')
    db.prepare(`INSERT INTO inventory_movements (number, date, period, type, material_id, warehouse_id, qty, unit_cost,
      amount, source_type, source_id, batch, remark, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      'VERIFY-BATCH-REPLAY', dateOfOffset(0), dateOfOffset(0).slice(0, 7), 'purchase_in',
      Number(material.id), Number(warehouse.id), 5, 3, 15, 'purchase_inbound', 990001,
      BATCH_PREFIX + 'EXPIRED', '', dateOfOffset(0),
    )
    const replayed = lotsOf({})
    const afterRows = db.prepare(`SELECT id, batch, barcode, production_date, expiry_date, quality_status
      FROM inventory_lots WHERE material_id = ? AND batch LIKE ? ORDER BY id`).all(Number(material.id), BATCH_PREFIX + '%')
    expect('流水重放保留批次属性、条码与行 id', JSON.stringify(beforeRows) === JSON.stringify(afterRows),
      '行数 ' + beforeRows.length + ' / ' + afterRows.length)
    const replayedExpired = replayed.rows.find((row) => row.batch === BATCH_PREFIX + 'EXPIRED')
    expect('重放后批次结存增加 5', Boolean(replayedExpired) && replayedExpired.qty === 15,
      replayedExpired ? String(replayedExpired.qty) : '缺少批次')
    expect('重放后质检状态仍为不合格', Boolean(replayedExpired) && replayedExpired.quality_status === 'fail')
    expect('台账金额与批次结存合计一致', round(replayed.summary.amount) === round(replayed.totals.amount),
      round(replayed.summary.amount) + ' / ' + round(replayed.totals.amount))

    // 页面静态检查：新列、扫码、接口调用与 JSX 构建
    const pageSource = fs.readFileSync(path.join(PLUGIN, PAGE_FILE), 'utf8')
    expect('批次台账包含新列', ['生产日期', '有效期', '质检状态', '批次条码', '临期天数'].every((label) => pageSource.includes(label)))
    expect('批次台账包含扫码定位与条码接口', pageSource.includes('by-barcode') &&
      pageSource.includes('/attributes') && pageSource.includes('/barcode'))
    expect('批次台账包含质检与效期筛选', pageSource.includes('qualityStatus') && pageSource.includes('expiryStatus'))
    expect('批次台账包含空载错三态', pageSource.includes('LoadingBlock') && pageSource.includes('ErrorBlock') &&
      pageSource.includes('emptyTitle'))
    let bundler = null
    try {
      bundler = await import(path.join(REPO, 'node_modules/esbuild/lib/main.js'))
    } catch {
      bundler = null
    }
    if (!bundler) {
      console.log('  - 跳过页面 JSX 构建检查（未找到 esbuild）')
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
      expect('批次台账页面 JSX 可构建', buildError === '', buildError)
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
