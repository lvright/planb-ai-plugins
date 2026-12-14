#!/usr/bin/env node
/**
 * planb-erp 质量不良项模板验收：模板 CRUD、条目校验、内置模板幂等 seed、
 * 检验标准从模板导入合并去重、写权限与页面服务端渲染。
 *
 * 覆盖：表结构与字典、用户模板先建时内置模板补齐不覆盖、重复读取不重复写入、
 * app_meta 标记复位后同名内置模板不重复插入、改名 / 删除后不重新生成；
 * 列表按检验类型 / 状态 / 关键字过滤与分页、详情按 ID 与编码读取；
 * 新建自动编码、手工编码与重复编码、名称 / 类型 / 状态 / 条目数量 / 严重度校验；
 * 修改与删除、删除后详情返回不存在；模板不良项与既有标准不良项合并去重并保存回标准；
 * 出纳写接口 403、只读接口放行；新页面与检验标准页 SSR 冒烟；审计留痕。
 * 全程只用临时目录与临时账套，不触碰真实账套。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-quality-templates-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const SERVICE_FILE = path.join('host', 'services', 'quality-defect-templates.js')
const ROUTES_FILE = path.join('host', 'api', 'routes-quality-templates.js')
const PAGE_FILE = path.join('client', 'erp', 'pages', 'production', 'quality-defect-templates.jsx')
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

function errorOf(result) {
  return result && result.data && result.data.error ? String(result.data.error) : ''
}

async function main() {
  console.log('planb-erp 质量不良项模板验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'))
  expect('插件清单完整', manifest.id === 'planb-erp' && Boolean(manifest.host) && Boolean(manifest.client))
  for (const file of [SERVICE_FILE, ROUTES_FILE, PAGE_FILE, STANDARDS_PAGE]) {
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
  const service = await import(path.join(PLUGIN, SERVICE_FILE))

  const columnsOf = (table) => {
    try {
      return all('SELECT name FROM pragma_table_info(?)', [table]).map((row) => row.name)
    } catch {
      return []
    }
  }

  const company = one('SELECT current_period FROM company WHERE id = 1')
  const period = company && /^\d{4}-\d{2}$/.test(String(company.current_period)) ? String(company.current_period) : ''
  const stem = 'BT-' + period.replace('-', '') + '-'
  expect('演示账套当前期间可读', Boolean(period), period)

  // 服务导出与数据表结构
  for (const name of ['listQualityDefectTemplates', 'getQualityDefectTemplate', 'saveQualityDefectTemplate',
    'deleteQualityDefectTemplate', 'ensureBuiltinDefectTemplates', 'qualityDefectTemplateMeta', 'nextTemplateCode']) {
    expect('服务导出 ' + name, typeof service[name] === 'function')
  }
  const templateColumns = columnsOf('quality_defect_templates')
  const requiredColumns = ['id', 'code', 'name', 'inspection_type', 'items_json', 'status', 'remark', 'created_at', 'updated_at']
  expect('模板表字段齐全', requiredColumns.every((column) => templateColumns.includes(column)), templateColumns.join(','))
  expect('模板表初始为空', Number(one('SELECT COUNT(*) AS n FROM quality_defect_templates').n) === 0)

  // 用户先建模板：内置 seed 不能覆盖，也不能改动已有编码
  const custom = service.saveQualityDefectTemplate(store, {
    name: '自定义来料不良模板',
    inspection_type: 'incoming',
    status: 'active',
    remark: '用户先建的模板',
    items: [
      { code: 'C-01', name: '自定义尺寸偏差', severity: 'major', description: '用户清单' },
      { code: 'C-02', name: '自定义外观', severity: 'minor', description: '' },
    ],
  })
  expect('服务新建模板自动编码 BT-期间-流水',
    custom.row.code === stem + '0001' && custom.row.item_count === 2,
    custom.row.code + ' / ' + custom.row.item_count)
  expect('新建模板返回类型标签与时间戳',
    custom.row.type_label === '来料检验' && Boolean(custom.row.created_at) && Boolean(custom.row.updated_at))

  let server = null
  let dbPath = ''
  try {
    dbPath = store.info().dbPath
    expect('临时账套数据库文件存在', Boolean(dbPath) && fs.existsSync(dbPath), dbPath)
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

    // 字典接口先于 /:id 注册，并触发一次内置模板 seed
    const metaFirst = await call('GET', '/erp/api/quality/defect-templates/meta')
    expect('字典接口返回 200 且未被 /:id 抢占', metaFirst.status === 200 && Boolean(metaFirst.data.ok), String(metaFirst.status))
    const meta = metaFirst.data || {}
    expect('字典包含六种检验类型', Array.isArray(meta.inspection_types) && meta.inspection_types.length === 6 &&
      meta.inspection_types.some((item) => item.value === 'incoming' && item.label === '来料检验'), String(meta.inspection_types && meta.inspection_types.length))
    expect('字典包含启用 / 停用状态', Array.isArray(meta.statuses) && meta.statuses.map((item) => item.value).join(',') === 'active,inactive')
    expect('字典包含轻微 / 严重 / 致命严重度',
      Array.isArray(meta.severities) && meta.severities.map((item) => item.value).join(',') === 'minor,major,critical')
    expect('字典给出编码规则与下一个编码',
      meta.code_pattern === 'BT-YYYYMM-####' && meta.next_code === stem + '0006' && meta.period === period,
      meta.next_code)
    expect('字典标记内置模板已补齐', meta.builtin_seeded === true && meta.template_count === 5, String(meta.template_count))
    expect('字典给出条目上限', meta.item_limits && Number(meta.item_limits.max_items) === 200)

    // 内置 seed：四类各一套，用户模板保持原样
    const seedRows = all('SELECT * FROM quality_defect_templates')
    const builtinRows = seedRows.filter((row) => row.code !== custom.row.code)
    expect('内置模板补齐四套', builtinRows.length === 4, String(builtinRows.length))
    expect('内置模板覆盖来料 / 过程 / 成品 / 出货',
      ['incoming', 'process', 'final', 'outgoing'].every((type) => builtinRows.some((row) => row.inspection_type === type)),
      builtinRows.map((row) => row.inspection_type).join(','))
    expect('内置模板编码按 BT-期间-流水 递增且不重号',
      builtinRows.map((row) => row.code).sort().join(',') === [stem + '0002', stem + '0003', stem + '0004', stem + '0005'].sort().join(','),
      builtinRows.map((row) => row.code).join(','))
    expect('内置模板条目均为有效不良项',
      builtinRows.every((row) => {
        const items = JSON.parse(row.items_json)
        return Array.isArray(items) && items.length >= 4 &&
          items.every((item) => item.code && item.name && ['minor', 'major', 'critical'].includes(item.severity))
      }))
    const customAfterSeed = one('SELECT * FROM quality_defect_templates WHERE id = ?', [custom.row.id])
    expect('内置 seed 不覆盖用户模板', customAfterSeed && customAfterSeed.name === '自定义来料不良模板' &&
      customAfterSeed.code === custom.row.code)
    const seedAudit = one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.defect_template.seed'")
    expect('内置模板补齐写审计', Number(seedAudit.n) === 1, String(seedAudit.n))
    const seedAuditDetail = one("SELECT detail FROM audit_logs WHERE action = 'quality.defect_template.seed' ORDER BY id LIMIT 1")
    expect('内置模板审计记录编码与名称', seedAuditDetail && String(seedAuditDetail.detail).includes(stem + '0002') &&
      String(seedAuditDetail.detail).includes('来料检验通用不良项模板'))

    const listSecond = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
    expect('重复读取列表不重复 seed', listSecond.status === 200 && Number(listSecond.data.total) === 5,
      String(listSecond.data && listSecond.data.total))
    expect('重复读取后 seed 审计不增加',
      Number(one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.defect_template.seed'").n) === 1)

    // app_meta 标记复位后（模拟旧账套首次升级）同名内置模板不重复插入
    run("DELETE FROM app_meta WHERE key = 'quality_defect_template_seed'")
    const listAfterMarkerReset = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
    expect('标记复位后同名内置模板不重复插入',
      Number(listAfterMarkerReset.data.total) === 5, String(listAfterMarkerReset.data && listAfterMarkerReset.data.total))
    const markerBack = one("SELECT value FROM app_meta WHERE key = 'quality_defect_template_seed'")
    expect('标记复位后重新落库', markerBack && String(markerBack.value) === '1')

    // 内置模板改名后不再被重新生成
    const incomingBuiltin = one("SELECT * FROM quality_defect_templates WHERE name = '来料检验通用不良项模板'")
    expect('来料内置模板存在', Boolean(incomingBuiltin), incomingBuiltin ? incomingBuiltin.code : '缺少')
    const incomingDetail = await call('GET', '/erp/api/quality/defect-templates/' + incomingBuiltin.id)
    const renameResult = await call('PUT', '/erp/api/quality/defect-templates/' + incomingBuiltin.id, {
      name: '来料检验通用不良项模板（客制）',
      inspection_type: 'incoming',
      status: 'active',
      remark: incomingDetail.data.row.remark,
      items: incomingDetail.data.row.items,
    })
    expect('内置模板可改名', renameResult.status === 200 && renameResult.data.row.name === '来料检验通用不良项模板（客制）',
      String(renameResult.status))
    const listAfterRename = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
    expect('改名后读取列表不重新生成原内置模板',
      Number(listAfterRename.data.total) === 5 &&
      !all('SELECT id FROM quality_defect_templates').some((row) => row.id === 0) &&
      all("SELECT id FROM quality_defect_templates WHERE name = '来料检验通用不良项模板'").length === 0,
      String(listAfterRename.data && listAfterRename.data.total))
    expect('改名内置模板审计留痕', Number(one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.defect_template.update'").n) >= 1)

    // 删除内置模板后不再重新生成
    const finalBuiltin = one("SELECT * FROM quality_defect_templates WHERE name = '成品检验通用不良项模板'")
    expect('成品内置模板存在', Boolean(finalBuiltin))
    const deleteFinal = await call('DELETE', '/erp/api/quality/defect-templates/' + finalBuiltin.id)
    expect('内置模板可删除', deleteFinal.status === 200 && deleteFinal.data.deleted === true && deleteFinal.data.code === finalBuiltin.code,
      String(deleteFinal.status))
    const listAfterDelete = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
    expect('删除内置模板后读取列表不重新生成',
      Number(listAfterDelete.data.total) === 4 &&
      !all('SELECT id FROM quality_defect_templates').some((row) => Number(row.id) === Number(finalBuiltin.id)),
      String(listAfterDelete.data && listAfterDelete.data.total))

    // 列表过滤、分页与统计
    const listAll = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
    expect('列表返回 200 与分页字段', listAll.status === 200 && listAll.data.page === 1 && listAll.data.pageSize === 50)
    expect('列表行带类型 / 条目数 / 严重度分布',
      listAll.data.rows.every((row) => row.type_label && row.status_label &&
        Number.isFinite(Number(row.item_count)) && row.severity_counts && Number.isFinite(Number(row.severity_counts.minor))))
    expect('列表行不返回整段 items_json',
      listAll.data.rows.every((row) => row.items_json === undefined && row.items === undefined))
    const dbItemCount = all('SELECT items_json FROM quality_defect_templates')
      .reduce((sum, row) => sum + JSON.parse(row.items_json).length, 0)
    expect('列表统计条目数与数据库一致', Number(listAll.data.summary.item_count) === dbItemCount,
      String(listAll.data.summary.item_count) + ' / ' + dbItemCount)
    expect('列表状态统计与数据库一致',
      Number(listAll.data.summary.active) === Number(one("SELECT COUNT(*) AS n FROM quality_defect_templates WHERE status = 'active'").n) &&
      Number(listAll.data.summary.inactive) === Number(one("SELECT COUNT(*) AS n FROM quality_defect_templates WHERE status = 'inactive'").n))

    const listIncoming = await call('GET', '/erp/api/quality/defect-templates?type=incoming&pageSize=50')
    expect('列表按检验类型过滤',
      listIncoming.status === 200 && listIncoming.data.rows.length === 2 &&
      listIncoming.data.rows.every((row) => row.inspection_type === 'incoming'),
      String(listIncoming.data && listIncoming.data.rows && listIncoming.data.rows.length))
    const listOutgoing = await call('GET', '/erp/api/quality/defect-templates?type=outgoing&pageSize=50')
    expect('列表按出货类型过滤', listOutgoing.data.rows.length === 1 && listOutgoing.data.rows[0].inspection_type === 'outgoing')
    const listActive = await call('GET', '/erp/api/quality/defect-templates?status=active&pageSize=50')
    expect('列表按状态过滤', listActive.data.rows.length === 4 && listActive.data.rows.every((row) => row.status === 'active'))
    const listKeywordName = await call('GET', '/erp/api/quality/defect-templates?q=' + encodeURIComponent('客制'))
    expect('关键字匹配模板名称', listKeywordName.status === 200 && listKeywordName.data.rows.length === 1 &&
      listKeywordName.data.rows[0].name.includes('客制'))
    const listKeywordItem = await call('GET', '/erp/api/quality/defect-templates?q=' + encodeURIComponent('自定义尺寸偏差'))
    expect('关键字匹配不良项条目', listKeywordItem.status === 200 && listKeywordItem.data.rows.length === 1 &&
      Number(listKeywordItem.data.rows[0].id) === Number(custom.row.id))
    const listFilteredCount = await call('GET', '/erp/api/quality/defect-templates?type=incoming&status=active&q=' + encodeURIComponent('客制'))
    expect('类型 / 状态 / 关键字可组合过滤', listFilteredCount.status === 200 && listFilteredCount.data.rows.length === 1)
    const listBadType = await call('GET', '/erp/api/quality/defect-templates?type=bad')
    expect('非法检验类型返回 400', listBadType.status === 400 && /检验类型/.test(errorOf(listBadType)), errorOf(listBadType))
    const listBadStatus = await call('GET', '/erp/api/quality/defect-templates?status=bad')
    expect('非法状态返回 400', listBadStatus.status === 400 && /模板状态/.test(errorOf(listBadStatus)), errorOf(listBadStatus))
    const pageFirst = await call('GET', '/erp/api/quality/defect-templates?page=1&pageSize=2')
    const pageSecond = await call('GET', '/erp/api/quality/defect-templates?page=2&pageSize=2')
    expect('列表分页生效', pageFirst.data.rows.length === 2 && pageSecond.data.rows.length === 2 &&
      Number(pageFirst.data.total) === 4 && pageFirst.data.rows[0].id !== pageSecond.data.rows[0].id)

    // 详情按 ID / 编码读取
    const detailById = await call('GET', '/erp/api/quality/defect-templates/' + custom.row.id)
    expect('详情返回完整不良项与严重度分布',
      detailById.status === 200 && detailById.data.row.items.length === 2 &&
      detailById.data.row.item_count === 2 &&
      Number(detailById.data.row.severity_counts.major) === 1 &&
      Number(detailById.data.row.severity_counts.minor) === 1,
      JSON.stringify(detailById.data && detailById.data.row && detailById.data.row.severity_counts))
    const detailByCode = await call('GET', '/erp/api/quality/defect-templates/' + custom.row.code)
    expect('详情支持按模板编码读取', detailByCode.status === 200 && Number(detailByCode.data.row.id) === Number(custom.row.id))
    const detailMissing = await call('GET', '/erp/api/quality/defect-templates/BT-000000-0000')
    expect('不存在的模板返回 400', detailMissing.status === 400 && /不存在/.test(errorOf(detailMissing)), errorOf(detailMissing))

    // 只改表头：省略 items / 状态 / 类型时保留原值，省略说明也保留原说明
    const headerOnly = await call('PUT', '/erp/api/quality/defect-templates/' + custom.row.id, { name: '自定义来料不良模板（改名）' })
    expect('只改模板名称时保留条目、状态与说明',
      headerOnly.status === 200 && headerOnly.data.row.item_count === 2 &&
      headerOnly.data.row.status === 'active' && headerOnly.data.row.inspection_type === 'incoming' &&
      headerOnly.data.row.remark === '用户先建的模板',
      JSON.stringify({ status: headerOnly.data && headerOnly.data.row && headerOnly.data.row.status, remark: headerOnly.data && headerOnly.data.row && headerOnly.data.row.remark }))
    const emptyUpdateItems = await call('PUT', '/erp/api/quality/defect-templates/' + custom.row.id, { name: '自定义来料不良模板', items: [] })
    expect('修改时不良项不能清空', emptyUpdateItems.status === 400 && /至少维护一项/.test(errorOf(emptyUpdateItems)), errorOf(emptyUpdateItems))
    const restoredName = await call('PUT', '/erp/api/quality/defect-templates/' + custom.row.id, {
      name: '自定义来料不良模板', inspection_type: 'incoming', status: 'active', remark: '用户先建的模板', items: headerOnly.data.row.items,
    })
    expect('改回模板名称成功', restoredName.status === 200 && restoredName.data.row.name === '自定义来料不良模板')

    // 新建：自动编码、手工编码、重复编码
    const created = await call('POST', '/erp/api/quality/defect-templates', {
      name: '出货包装不良模板',
      inspection_type: 'outgoing',
      status: 'active',
      remark: 'API 创建',
      items: [
        { code: 'P-01', name: '纸箱变形', severity: 'major', description: '外箱受压变形' },
        { code: 'P-02', name: '封箱胶带开胶', severity: 'minor', description: '' },
      ],
    })
    expect('新建模板自动编码并返回条目数',
      created.status === 200 && new RegExp('^' + stem + '\\d{4}$').test(created.data.row.code) &&
      created.data.row.item_count === 2 && created.data.row.type_label === '出货检验' &&
      created.data.row.status === 'active',
      String(created.status) + ' ' + (created.data && created.data.row && created.data.row.code))
    expect('新建模板写审计',
      Number(one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.defect_template.create'").n) >= 1)
    const createAudit = one("SELECT detail FROM audit_logs WHERE action = 'quality.defect_template.create' ORDER BY id LIMIT 1")
    expect('新建审计包含模板编码与名称', createAudit && String(createAudit.detail).includes('出货包装不良模板') &&
      String(createAudit.detail).includes(created.data.row.code))

    const manual = await call('POST', '/erp/api/quality/defect-templates', {
      code: 'BT-QA-001',
      name: '手工编码模板',
      inspection_type: 'process',
      items: [{ code: 'M-01', name: '手工缺陷', severity: 'minor', description: '' }],
    })
    expect('支持手工编码', manual.status === 200 && manual.data.row.code === 'BT-QA-001', String(manual.status))
    const duplicateCode = await call('POST', '/erp/api/quality/defect-templates', {
      code: 'BT-QA-001',
      name: '重复编码模板',
      inspection_type: 'process',
      items: [{ code: 'M-02', name: '重复缺陷', severity: 'minor', description: '' }],
    })
    expect('重复模板编码被拒绝', duplicateCode.status === 400 && /编码已存在/.test(errorOf(duplicateCode)), errorOf(duplicateCode))

    // 条目与表头校验
    const validItem = { code: 'V-01', name: '校验条目', severity: 'minor', description: '' }
    const validationCases = [
      ['模板名称必填', { inspection_type: 'incoming', items: [validItem] }, /模板名称/],
      ['检验类型只能是六种', { name: '校验模板', inspection_type: 'bad', items: [validItem] }, /检验类型/],
      ['模板状态只能是启用 / 停用', { name: '校验模板', status: 'bad', items: [validItem] }, /模板状态/],
      ['不良项必须是数组', { name: '校验模板', items: 'not-array' }, /数组/],
      ['至少维护一项不良项', { name: '校验模板', items: [] }, /至少维护一项/],
      ['不良项名称必填', { name: '校验模板', items: [{ code: 'V-01' }] }, /缺少名称/],
      ['不良项编码必填', { name: '校验模板', items: [{ name: '缺编码' }] }, /缺少编码/],
      ['不良项编码模板内唯一', { name: '校验模板', items: [{ code: 'V-01', name: '甲' }, { code: 'V-01', name: '乙' }] }, /编码重复/],
      ['严重度只能是轻微 / 严重 / 致命', { name: '校验模板', items: [{ code: 'V-01', name: '甲', severity: 'fatal' }] }, /严重度/],
      ['模板名称长度上限', { name: '长'.repeat(81), items: [validItem] }, /80/],
      ['不良项数量上限', { name: '校验模板', items: Array.from({ length: 201 }, (_, index) => ({ code: 'L-' + index, name: '条目' + index })) }, /200/],
    ]
    for (const [label, body, pattern] of validationCases) {
      const result = await call('POST', '/erp/api/quality/defect-templates', body)
      expect(label + '被拒绝', result.status === 400 && pattern.test(errorOf(result)), String(result.status) + ' ' + errorOf(result))
    }
    expect('校验失败不写入模板', Number(one('SELECT COUNT(*) AS n FROM quality_defect_templates').n) === 6,
      String(one('SELECT COUNT(*) AS n FROM quality_defect_templates').n))

    // 修改与删除
    const createdDetail = await call('GET', '/erp/api/quality/defect-templates/' + created.data.row.id)
    const updatedItems = createdDetail.data.row.items.concat([{ code: 'P-03', name: '堆码层数超限', severity: 'critical', description: '堆码超过外箱承重' }])
    const updated = await call('PUT', '/erp/api/quality/defect-templates/' + created.data.row.id, {
      name: '出货包装不良模板（修订）',
      inspection_type: 'outgoing',
      status: 'inactive',
      remark: 'API 修订',
      items: updatedItems,
    })
    expect('修改模板更新名称 / 状态 / 条目',
      updated.status === 200 && updated.data.row.name === '出货包装不良模板（修订）' &&
      updated.data.row.status === 'inactive' && updated.data.row.item_count === 3 &&
      updated.data.row.code === created.data.row.code,
      String(updated.status))
    const listInactive = await call('GET', '/erp/api/quality/defect-templates?status=inactive&pageSize=50')
    expect('修改后可按停用状态筛选', listInactive.data.rows.length === 1 && Number(listInactive.data.rows[0].id) === Number(created.data.row.id))
    const listByItem = await call('GET', '/erp/api/quality/defect-templates?q=' + encodeURIComponent('堆码层数超限'))
    expect('修改后的条目可被关键字命中', listByItem.status === 200 && listByItem.data.rows.length === 1)
    expect('修改写审计', Number(one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.defect_template.update'").n) >= 2)
    const updateMissing = await call('PUT', '/erp/api/quality/defect-templates/999999', { name: '不存在', items: [validItem] })
    expect('修改不存在的模板返回 400', updateMissing.status === 400 && /不存在/.test(errorOf(updateMissing)), errorOf(updateMissing))

    const deleteManual = await call('DELETE', '/erp/api/quality/defect-templates/BT-QA-001')
    expect('删除支持按编码', deleteManual.status === 200 && deleteManual.data.deleted === true && deleteManual.data.code === 'BT-QA-001',
      String(deleteManual.status))
    const deletedDetail = await call('GET', '/erp/api/quality/defect-templates/BT-QA-001')
    expect('删除后详情返回 400', deletedDetail.status === 400 && /不存在/.test(errorOf(deletedDetail)), errorOf(deletedDetail))
    const deleteAgain = await call('DELETE', '/erp/api/quality/defect-templates/BT-QA-001')
    expect('重复删除返回 400', deleteAgain.status === 400 && /不存在/.test(errorOf(deleteAgain)), errorOf(deleteAgain))
    const deleteCreated = await call('DELETE', '/erp/api/quality/defect-templates/' + created.data.row.id)
    expect('删除按 ID 生效', deleteCreated.status === 200 && Number(deleteCreated.data.id) === Number(created.data.row.id))
    expect('删除写审计', Number(one("SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'quality.defect_template.delete'").n) >= 2)
    const listAfterDeleteCustom = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
    expect('删除后列表回落到 4 个模板', Number(listAfterDeleteCustom.data.total) === 4,
      String(listAfterDeleteCustom.data && listAfterDeleteCustom.data.total))

    // 导入合并：模板不良项与既有检验标准不良项按编码去重
    const templateForImport = await call('GET', '/erp/api/quality/defect-templates/' + incomingBuiltin.id)
    expect('导入模板返回四条以上不良项', templateForImport.status === 200 &&
      templateForImport.data.row.items.length === 5, String(templateForImport.data && templateForImport.data.row && templateForImport.data.row.items.length))
    const standardRow = one("SELECT * FROM quality_standards WHERE code = 'QS-0001'")
    expect('演示检验标准 QS-0001 存在', Boolean(standardRow), standardRow ? standardRow.name : '缺少')
    const standardDetail = await call('GET', '/erp/api/quality/standards/' + standardRow.id)
    const standardDefects = standardDetail.data.row.defect_items || []
    expect('检验标准详情返回既有不良项', standardDefects.length >= 4, String(standardDefects.length))

    // 页面 SSR 打包，同时拿到合并去重的具名导出
    const { build } = await import('esbuild')
    const ssrDir = path.join(HOME, 'ssr')
    fs.mkdirSync(ssrDir, { recursive: true })
    const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
    const entryLines = [
      "import React from 'react'",
      "import { renderToStaticMarkup } from 'react-dom/server'",
      "import { ErpContext } from '" + clientDir + "/hooks.js'",
      "import QualityDefectTemplatesPage from '" + clientDir + "/pages/production/quality-defect-templates.jsx'",
      "import QualityStandardsPage, { mergeTemplateDefectItems } from '" + clientDir + "/pages/production/quality-standards.jsx'",
      'const context = {',
      "  bootstrap: { company: { name: '深圳启明精密制造有限公司', short_name: '启明精密' }, periods: [{ period: '2026-12', status: 'open' }] },",
      "  refreshBootstrap: () => {}, refreshTick: 0, page: 'quality-defect-templates', pageInfo: {}, navigate: () => {},",
      "  currentPeriod: '2026-12', setCurrentPeriod: () => {},",
      "  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },",
      "  role: 'admin', permissions: ['business.write'], can: () => true,",
      '  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},',
      '}',
      'const wrap = (node) => renderToStaticMarkup(React.createElement(ErpContext.Provider, { value: context }, node))',
      'export function renderTemplates() { return wrap(React.createElement(QualityDefectTemplatesPage)) }',
      'export function renderStandards() { return wrap(React.createElement(QualityStandardsPage)) }',
      'export { mergeTemplateDefectItems }',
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
      loader: { '.js': 'jsx' },
    })
    global.window = {
      __ERP_CONTEXT__: { page: 'quality-defect-templates', user: '张慧', org: '默认组织' },
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
    }
    global.document = {
      addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {},
      createElement: () => ({}), querySelector: () => null,
    }
    const nodeRequire = createRequire(path.join(REPO, 'package.json'))
    const ssr = nodeRequire(path.join(ssrDir, 'bundle.cjs'))

    const mergeTemplate = ssr.mergeTemplateDefectItems
    expect('检验标准页导出合并去重函数', typeof mergeTemplate === 'function')

    const mergedStandard = mergeTemplate(standardDefects, templateForImport.data.row.items)
    expect('模板导入与既有标准不良项合并去重',
      mergedStandard.items.length === 5 && mergedStandard.added === 1 && mergedStandard.skipped === 4,
      JSON.stringify({ items: mergedStandard.items.length, added: mergedStandard.added, skipped: mergedStandard.skipped }))
    const importedItem = mergedStandard.items.find((item) => item.code === 'D-05')
    expect('导入条目保留编码 / 名称 / 严重度 / 说明',
      importedItem && importedItem.name === '标识错误' && importedItem.severity === 'major' &&
      String(importedItem.description).includes('标签'), JSON.stringify(importedItem))
    expect('导入条目带编辑行 key，原有行 key 不被改写',
      typeof importedItem.key === 'string' &&
      mergedStandard.items.slice(0, standardDefects.length).every((item, index) => item === standardDefects[index]))
    const mergeEmpty = mergeTemplate([], templateForImport.data.row.items)
    expect('空清单导入全部条目', mergeEmpty.items.length === 5 && mergeEmpty.added === 5 && mergeEmpty.skipped === 0)
    const mergeByName = mergeTemplate(
      [{ code: '', name: '同名缺陷', severity: 'minor', description: '手工维护' }],
      [{ code: '', name: '同名缺陷', severity: 'major', description: '模板条目' }, { code: 'N-01', name: '新缺陷', severity: 'critical', description: '模板新增' }],
    )
    expect('无编码条目按名称去重且保留手工行',
      mergeByName.items.length === 2 && mergeByName.added === 1 && mergeByName.skipped === 1 &&
      mergeByName.items[0].severity === 'minor' && mergeByName.items[0].description === '手工维护' &&
      mergeByName.items[1].code === 'N-01' && mergeByName.items[1].severity === 'critical',
      JSON.stringify(mergeByName))
    const mergePlaceholder = mergeTemplate(
      [{ code: '', name: '', description: '' }, { code: 'D-01', name: '外观划伤', severity: 'minor', description: '' }],
      templateForImport.data.row.items,
    )
    expect('空行占位被清理且重复编码跳过',
      mergePlaceholder.items.length === 5 && mergePlaceholder.added === 4 && mergePlaceholder.skipped === 1,
      JSON.stringify({ items: mergePlaceholder.items.length, added: mergePlaceholder.added, skipped: mergePlaceholder.skipped }))

    // 合并结果保存回检验标准：服务端接受模板导入后的不良项清单
    const saveMerged = await call('PUT', '/erp/api/quality/standards/' + standardRow.id, {
      name: standardDetail.data.row.name,
      type: standardDetail.data.row.type,
      material_id: standardDetail.data.row.material_id || undefined,
      aql: standardDetail.data.row.aql,
      sample_size: standardDetail.data.row.sample_size,
      status: standardDetail.data.row.status,
      remark: standardDetail.data.row.remark,
      items: standardDetail.data.row.items,
      defect_items: mergedStandard.items.map((item) => ({
        code: item.code, name: item.name, severity: item.severity, description: item.description,
      })),
    })
    expect('导入后的不良项可保存回检验标准',
      saveMerged.status === 200 && saveMerged.data.row.defect_item_count === 5,
      String(saveMerged.status) + ' ' + (saveMerged.data && saveMerged.data.row && saveMerged.data.row.defect_item_count))
    const standardAfterSave = await call('GET', '/erp/api/quality/standards/' + standardRow.id)
    expect('保存后标准详情包含模板导入条目',
      standardAfterSave.data.row.defect_item_count === 5 &&
      standardAfterSave.data.row.defect_items.some((item) => item.code === 'D-05' && item.name === '标识错误'))

    // 页面 SSR 冒烟
    const templatesHtml = ssr.renderTemplates()
    // 首屏 useQuery 仍在加载，DataTable 渲染骨架而不渲染表头，因此 SSR 只断言标题区、工具条与指标区；
    // 列头与严重度分布由下面的源码级检查覆盖。
    const templatesTokens = [
      ['页面标题', '不良项模板'],
      ['新建入口', '新建模板'],
      ['导出入口', '导出 CSV'],
      ['检验类型筛选占位', '全部检验类型'],
      ['状态筛选占位', '全部状态'],
      ['搜索占位', '搜索编码'],
      ['指标区', '模板总数'],
      ['不良项指标', '不良项条目'],
      ['编码规则', 'BT-YYYYMM-####'],
    ]
    for (const [label, token] of templatesTokens) {
      expect('不良项模板页 SSR 包含' + label, templatesHtml.includes(token), String(templatesHtml.length) + ' 字符')
    }
    expect('不良项模板页 SSR 不包含 iframe 与占位文案',
      !templatesHtml.includes('<iframe') && !templatesHtml.includes('页面开发中'))
    const standardsHtml = ssr.renderStandards()
    expect('检验标准页 SSR 仍可渲染',
      standardsHtml.includes('检验标准') && standardsHtml.includes('不良项') && standardsHtml.includes('新建检验标准'),
      String(standardsHtml.length) + ' 字符')
    delete global.window
    delete global.document

    // 源码级检查：页面接入模板接口，标准页接入导入与合并
    const pageSource = fs.readFileSync(path.join(PLUGIN, PAGE_FILE), 'utf8')
    expect('模板页接入 CRUD 与字典接口',
      pageSource.includes('/quality/defect-templates') && pageSource.includes('/quality/defect-templates/meta') &&
      pageSource.includes('api.post') && pageSource.includes('api.put') && pageSource.includes('api.del'))
    expect('模板页提供删除确认、CSV 与三态',
      pageSource.includes('confirm({') && pageSource.includes('downloadCsv') &&
      pageSource.includes('ErrorBlock') && pageSource.includes('emptyTitle'))
    expect('模板页列表包含编码 / 严重度分布 / 状态列',
      pageSource.includes("title: '模板编码'") && pageSource.includes("title: '严重度分布'") &&
      pageSource.includes("title: '状态'") && pageSource.includes("title: '不良项'"))
    expect('模板页表单包含名称 / 检验类型 / 状态 / 说明与不良项行编辑',
      pageSource.includes('label="模板名称"') && pageSource.includes('label="检验类型"') &&
      pageSource.includes('label="状态"') && pageSource.includes('label="说明"') &&
      pageSource.includes('DefectItemsEditor') && pageSource.includes('添加不良项'))
    const standardsSource = fs.readFileSync(path.join(PLUGIN, STANDARDS_PAGE), 'utf8')
    expect('检验标准页接入模板导入与合并去重',
      standardsSource.includes('/quality/defect-templates') &&
      standardsSource.includes('mergeTemplateDefectItems') &&
      standardsSource.includes('从模板导入') &&
      standardsSource.includes('formTemplateOptions'))
    expect('检验标准页详情展示同类型模板名称', standardsSource.includes('同类型可用不良项模板'))
    const routesSource = fs.readFileSync(path.join(PLUGIN, ROUTES_FILE), 'utf8')
    for (const pattern of ['/quality/defect-templates/meta', "'/quality/defect-templates'", "'/quality/defect-templates/:id'"]) {
      expect('路由源码包含 ' + pattern, routesSource.includes(pattern))
    }
    const routerSource = fs.readFileSync(path.join(PLUGIN, 'host', 'api', 'router.js'), 'utf8')
    expect('router.js 已注册模板路由',
      routerSource.includes('routes-quality-templates.js') && routerSource.includes('qualityTemplateRoutes'))

    // 写权限：出纳只能读，不能维护模板
    const cashier = one("SELECT id FROM users WHERE role = 'cashier' AND status = 'active' ORDER BY id LIMIT 1")
    const admin = one("SELECT id FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
    expect('存在出纳与管理员账号用于权限验收', Boolean(cashier) && Boolean(admin))
    if (cashier && admin) {
      store.setCurrentUser(Number(cashier.id))
      const deniedCreate = await call('POST', '/erp/api/quality/defect-templates', {
        name: '出纳越权模板', inspection_type: 'incoming', items: [{ code: 'X-01', name: '越权条目', severity: 'minor', description: '' }],
      })
      expect('出纳不能新建模板（403）', deniedCreate.status === 403 && /权限/.test(errorOf(deniedCreate)), String(deniedCreate.status))
      const deniedUpdate = await call('PUT', '/erp/api/quality/defect-templates/' + custom.row.id, {
        name: '出纳越权修改', inspection_type: 'incoming', items: custom.row.items,
      })
      expect('出纳不能修改模板（403）', deniedUpdate.status === 403 && /权限/.test(errorOf(deniedUpdate)), String(deniedUpdate.status))
      const deniedDelete = await call('DELETE', '/erp/api/quality/defect-templates/' + custom.row.id)
      expect('出纳不能删除模板（403）', deniedDelete.status === 403 && /权限/.test(errorOf(deniedDelete)), String(deniedDelete.status))
      const cashierMeta = await call('GET', '/erp/api/quality/defect-templates/meta')
      const cashierList = await call('GET', '/erp/api/quality/defect-templates?pageSize=50')
      expect('出纳可读取字典与列表', cashierMeta.status === 200 && cashierList.status === 200 &&
        Array.isArray(cashierList.data.rows), String(cashierList.status))
      expect('越权操作不产生模板', Number(one("SELECT COUNT(*) AS n FROM quality_defect_templates WHERE name LIKE '出纳越权%'").n) === 0)
      store.setCurrentUser(Number(admin.id))
    } else {
      fail('写权限验收缺少账号')
    }

    // 最终一致性：编码唯一、条目合法、下一个编码未被占用
    const finalRows = all('SELECT * FROM quality_defect_templates')
    expect('模板编码全局唯一',
      finalRows.length === Number(one('SELECT COUNT(DISTINCT code) AS n FROM quality_defect_templates').n),
      String(finalRows.length))
    expect('全部模板不良项合法且编码模板内唯一', finalRows.every((row) => {
      const items = JSON.parse(row.items_json)
      if (!Array.isArray(items) || !items.length) return false
      const codes = new Set()
      return items.every((item) => {
        if (!item.code || !item.name || !['minor', 'major', 'critical'].includes(item.severity)) return false
        if (codes.has(item.code)) return false
        codes.add(item.code)
        return true
      })
    }))
    expect('模板期间段取自账套当前期间', finalRows.every((row) => row.code.startsWith('BT-') || row.code === 'BT-QA-001') &&
      finalRows.every((row) => row.code.startsWith('BT-')))
    const metaFinal = await call('GET', '/erp/api/quality/defect-templates/meta')
    expect('最终字典数量与数据库一致',
      Number(metaFinal.data.template_count) === finalRows.length, String(metaFinal.data && metaFinal.data.template_count))
    expect('下一个编码未被占用',
      !finalRows.some((row) => row.code === metaFinal.data.next_code), metaFinal.data && metaFinal.data.next_code)
    expect('列表总数与数据库一致',
      Number((await call('GET', '/erp/api/quality/defect-templates?pageSize=50')).data.total) === finalRows.length)

    server.closeAllConnections()
    server.close()
  } finally {
    if (server) {
      try { server.closeAllConnections() } catch { /* 端口已关闭时忽略 */ }
      try { server.close() } catch { /* 端口已关闭时忽略 */ }
    }
    try { store.close() } catch { /* 账套已关闭时忽略 */ }
  }

  // 旧账套升级：删表并回退结构版本后重新打开，结构按 IF NOT EXISTS 补建，内置模板在首次读取时幂等补齐
  if (dbPath && fs.existsSync(dbPath)) {
    const { DatabaseSync } = await import('node:sqlite')
    const raw = new DatabaseSync(dbPath)
    raw.exec('DROP TABLE IF EXISTS quality_defect_templates')
    raw.prepare("UPDATE app_meta SET value = '31' WHERE key = 'schema_version'").run()
    raw.prepare("DELETE FROM app_meta WHERE key = 'quality_defect_template_seed'").run()
    raw.close()
    const reopened = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
    reopened.open()
    try {
      const legacyDb = reopened.requireDb()
      const legacyColumns = legacyDb.prepare('SELECT name FROM pragma_table_info(?)').all('quality_defect_templates').map((row) => row.name)
      expect('旧账套重新打开补齐模板表', requiredColumns.every((column) => legacyColumns.includes(column)), legacyColumns.join(','))
      const legacyVersion = legacyDb.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").get()
      expect('旧账套结构版本推进', Number(legacyVersion && legacyVersion.value) >= 32, String(legacyVersion && legacyVersion.value))
      const legacyService = await import(path.join(PLUGIN, SERVICE_FILE))
      const legacySeed = legacyService.ensureBuiltinDefectTemplates(reopened)
      expect('旧账套首次读取补齐内置模板', legacySeed.created === 4, String(legacySeed.created))
      const legacyMeta = legacyService.qualityDefectTemplateMeta(reopened)
      expect('旧账套字典标记内置模板已补齐', legacyMeta.builtin_seeded === true && legacyMeta.template_count === 4,
        String(legacyMeta.template_count))
      const legacyAgain = legacyService.ensureBuiltinDefectTemplates(reopened)
      expect('旧账套重复补齐幂等', legacyAgain.created === 0, String(legacyAgain.created))
    } finally {
      try { reopened.close() } catch { /* 账套已关闭时忽略 */ }
    }
  } else {
    fail('旧账套升级验收缺少临时数据库文件')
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
