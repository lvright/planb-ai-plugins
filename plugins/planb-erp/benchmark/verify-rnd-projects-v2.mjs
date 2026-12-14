#!/usr/bin/env node
/**
 * planb-erp 研发项目 v2 验收：项目模板 + 销售订单绑定 + 全流程链路。
 *
 * 覆盖：schema v32 的 rnd_project_templates 表与 rnd_projects.template_id / sales_order_id 补列、
 * 模板 meta / CRUD / RT-期间-流水编码 / 标准 NPI 模板幂等 seed、模板套用生成任务与里程碑
 * （按工期顺序排期、里程碑相对天数）与套用后调整、销售订单绑定与重复绑定禁止、解绑 / 改绑、
 * 来源快照 links_json、源订单已关闭 / 交期已过风险、销售订单 → 研发项目 → BOM/图文档/变更 →
 * 生产工单/销售出库/发票的流程聚合与阶段进度、单据联查跳转字段、权限 403、审计留痕、
 * 空账套、旧库补表升级、页面静态检查、JSX 构建与服务端渲染（列表 / 详情「来源与流程」页签）。
 * 只使用临时目录与临时账套，不触碰本机账套，也不运行插件客户端打包与 verify-erp。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..')
const { SCHEMA_VERSION } = await import(path.join(PLUGIN, 'host', 'db', 'schema.js'))
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-rnd-v2-' + process.pid)
const HOME_EMPTY = path.join(os.tmpdir(), 'planb-erp-rnd-v2-empty-' + process.pid)
const HOME_OLD = path.join(os.tmpdir(), 'planb-erp-rnd-v2-old-' + process.pid)
const PAGE_FILE = path.join('client', 'erp', 'pages', 'production', 'rnd-projects.jsx')
const TEMPLATE_PAGE_FILE = path.join('client', 'erp', 'pages', 'production', 'rnd-project-templates.jsx')
const SERVICE_FILE = path.join('host', 'services', 'rnd-projects.js')
const TEMPLATE_SERVICE_FILE = path.join('host', 'services', 'rnd-project-templates.js')
const ROUTE_FILE = path.join('host', 'api', 'routes-rnd-projects.js')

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

function pad(value) {
  return String(value).padStart(2, '0')
}

function fmtDate(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
}

function addDaysText(base, days) {
  const probe = new Date(String(base) + 'T00:00:00')
  probe.setDate(probe.getDate() + days)
  return fmtDate(probe)
}

function scalar(db, sql, params = []) {
  const row = db.prepare(sql).get(...params)
  return row ? Number(Object.values(row)[0]) || 0 : 0
}

function textOf(value) {
  return value === undefined || value === null ? '' : String(value)
}

async function main() {
  console.log('planb-erp 研发项目 v2 验收开始')
  console.log('临时目录：' + HOME)
  for (const dir of [HOME, HOME_EMPTY, HOME_OLD]) fs.rmSync(dir, { recursive: true, force: true })
  const pluginDir = path.join(HOME, 'plugins', 'planb-erp')
  fs.mkdirSync(pluginDir, { recursive: true })

  const today = fmtDate(new Date())
  const period = today.slice(0, 7).replace('-', '')
  const futureDate = addDaysText(today, 30)
  const farEnd = addDaysText(today, 400)
  const pastDate = addDaysText(today, -20)

  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'))
  expect('插件清单完整', manifest.id === 'planb-erp' && Boolean(manifest.host) && Boolean(manifest.client))
  for (const file of [SERVICE_FILE, TEMPLATE_SERVICE_FILE, ROUTE_FILE, PAGE_FILE, TEMPLATE_PAGE_FILE]) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const service = await import(path.join(PLUGIN, SERVICE_FILE))
  const templateService = await import(path.join(PLUGIN, TEMPLATE_SERVICE_FILE))

  let server = null
  let storeEmpty = null
  let storeOld = null
  let projectMetaFixture = null
  let projectListFixture = null
  let templateMetaFixture = null
  let templateListFixture = null
  let detailFixture = null
  let chainProjectId = 0

  try {
    console.log('\n[1] 表结构、补列、路由注册与服务导出')
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name)
    for (const table of ['rnd_project_templates', 'rnd_projects', 'rnd_project_tasks', 'rnd_project_milestones']) {
      expect('数据表已建立：' + table, tables.includes(table))
    }
    const templateColumns = db.prepare('SELECT name FROM pragma_table_info(?)').all('rnd_project_templates').map((row) => row.name)
    expect('模板主档字段完整',
      ['code', 'name', 'description', 'phase', 'tasks_json', 'milestones_json', 'status', 'created_at', 'updated_at']
        .every((column) => templateColumns.includes(column)), templateColumns.join(','))
    const projectColumns = db.prepare('SELECT name FROM pragma_table_info(?)').all('rnd_projects').map((row) => row.name)
    expect('项目主档补充模板与来源订单列', projectColumns.includes('template_id') && projectColumns.includes('sales_order_id'))
    expect('结构版本为 ' + SCHEMA_VERSION, db.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").get().value === String(SCHEMA_VERSION))

    const routeModule = await import(path.join(PLUGIN, ROUTE_FILE))
    const routeKeys = routeModule.routes.map(([method, pattern]) => method + ' ' + pattern)
    const requiredTemplateRoutes = [
      'GET /rnd-project-templates/meta', 'GET /rnd-project-templates', 'POST /rnd-project-templates',
      'GET /rnd-project-templates/:id', 'PUT /rnd-project-templates/:id', 'DELETE /rnd-project-templates/:id',
    ]
    expect('模板路由全部注册', requiredTemplateRoutes.every((item) => routeKeys.includes(item)),
      requiredTemplateRoutes.filter((item) => !routeKeys.includes(item)).join(' | '))
    expect('模板 meta 路由排在 /:id 之前',
      routeKeys.indexOf('GET /rnd-project-templates/meta') < routeKeys.indexOf('GET /rnd-project-templates/:id'))
    expect('项目 meta 路由仍排在 /:id 之前', routeKeys.indexOf('GET /rnd-projects/meta') < routeKeys.indexOf('GET /rnd-projects/:id'))
    expect('项目任务 / 里程碑路由保留',
      ['POST /rnd-projects/:id/tasks', 'PUT /rnd-projects/tasks/:taskId', 'DELETE /rnd-projects/tasks/:taskId',
        'POST /rnd-projects/:id/milestones', 'PUT /rnd-projects/milestones/:id', 'DELETE /rnd-projects/milestones/:id',
        'POST /rnd-projects/milestones/:id/complete'].every((item) => routeKeys.includes(item)),
      routeKeys.length + ' 条路由')
    expect('模板服务导出 CRUD / seed / meta',
      ['listTemplates', 'getTemplate', 'getTemplateForApply', 'createTemplate', 'saveTemplate', 'deleteTemplate',
        'ensureTemplateSeed', 'RND_TEMPLATE_META', 'RND_TEMPLATE_STATUSES'].every((name) => typeof templateService[name] !== 'undefined'),
      Object.keys(templateService).length + ' 个导出')
    expect('项目服务导出模板 / 订单 / 流程接口',
      ['createProject', 'getProject', 'saveProject', 'listProjects', 'RND_PROJECT_META', 'SALES_ORDER_STATUSES']
        .every((name) => typeof service[name] !== 'undefined'))

    const admin = db.prepare("SELECT * FROM users WHERE username = 'admin'").get()
    const cashier = db.prepare("SELECT * FROM users WHERE username = 'cashier'").get()
    const accountant = db.prepare("SELECT * FROM users WHERE username = 'accountant'").get()
    const material = db.prepare("SELECT * FROM materials WHERE code = 'FG-CTRL-101'").get()
    const bom = db.prepare('SELECT * FROM boms WHERE material_id = ? ORDER BY id LIMIT 1').get(material.id)
    const document = db.prepare('SELECT * FROM plm_documents WHERE material_id = ? ORDER BY id LIMIT 1').get(material.id)
    const change = db.prepare('SELECT * FROM engineering_changes WHERE material_id = ? ORDER BY id LIMIT 1').get(material.id)
    expect('演示数据包含账号、物料、BOM、图文档与工程变更',
      Boolean(admin && cashier && accountant && material && bom && document && change))
    if (!admin || !cashier || !accountant || !material || !bom || !document || !change) {
      throw new Error('临时账套演示数据不足，无法继续验收')
    }
    store.setCurrentUser(Number(admin.id))

    const { createApi } = await import(path.join(PLUGIN, 'host/api/router.js'))
    const api = createApi({ store, ctx: { dir: pluginDir, logger } })
    server = http.createServer((req, res) => { void api(req, res) })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const origin = 'http://127.0.0.1:' + server.address().port
    async function call(method, routePath, body) {
      const response = await fetch(origin + routePath, {
        method,
        headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      })
      let data = null
      try { data = await response.json() } catch { data = null }
      return { status: response.status, data }
    }

    console.log('\n[2] 模板字典与标准 NPI 模板幂等 seed')
    const templateMeta = await call('GET', '/erp/api/rnd-project-templates/meta')
    expect('模板 meta 返回 200', templateMeta.status === 200 && templateMeta.data && templateMeta.data.ok)
    expect('模板状态为启用 / 停用',
      templateMeta.data.statuses.map((item) => item.id).join(',') === 'active,inactive')
    expect('模板阶段 5 个且与项目阶段一致',
      templateMeta.data.phases.map((item) => item.id).join(',') === 'concept,design,prototype,verification,release')
    expect('任务字段含名称 / 负责人 / 工期 / 交付物',
      templateMeta.data.taskFields.map((item) => item.key).join(',') === 'name,owner,duration_days,deliverable')
    expect('里程碑字段含名称 / 阶段门 / 相对天数 / 交付物',
      templateMeta.data.milestoneFields.map((item) => item.key).join(',') === 'name,gate,offset_days,deliverable')
    expect('meta 说明模板用于创建项目', /模板用于创建研发项目/.test(templateMeta.data.note || ''))
    expect('meta 返回负责人候选数组', Array.isArray(templateMeta.data.owners))
    templateMetaFixture = templateMeta.data

    const seedList = await call('GET', '/erp/api/rnd-project-templates')
    expect('首次列表读取自动补齐标准 NPI 模板', seedList.status === 200 && seedList.data.total === 1,
      seedList.data && String(seedList.data.total))
    const npiRow = seedList.data.rows[0] || null
    expect('模板编码为 RT-期间-流水', Boolean(npiRow) && npiRow.code === 'RT-' + period + '-0001',
      npiRow && npiRow.code)
    expect('标准 NPI 模板内容完整', Boolean(npiRow) && npiRow.name === '标准 NPI 研发项目模板' &&
      npiRow.task_total === 10 && npiRow.milestone_total === 5 && npiRow.task_days === 75 && npiRow.plan_days === 75 &&
      npiRow.phase === 'concept' && npiRow.status === 'active' && npiRow.status_label === '启用',
      npiRow && JSON.stringify({ tasks: npiRow.task_total, milestones: npiRow.milestone_total, plan: npiRow.plan_days }))
    if (!npiRow) throw new Error('标准 NPI 模板未生成，无法继续验收')
    const npiDetail = await call('GET', '/erp/api/rnd-project-templates/' + npiRow.id)
    expect('模板详情返回任务清单', npiDetail.status === 200 && npiDetail.data.row.tasks.length === 10 &&
      npiDetail.data.row.tasks.every((task) => task.name && task.owner && task.duration_days >= 1 && Object.prototype.hasOwnProperty.call(task, 'deliverable')))
    expect('模板详情返回里程碑清单', npiDetail.data.row.milestones.length === 5 &&
      npiDetail.data.row.milestones.every((item) => item.name && item.gate && Number.isInteger(item.offset_days) && item.offset_days >= 0))
    expect('NPI 任务首条与里程碑首条内容正确',
      npiDetail.data.row.tasks[0].name === '市场需求与竞品分析' && npiDetail.data.row.tasks[0].owner === '产品经理' &&
      npiDetail.data.row.milestones[0].name === '概念评审通过' && npiDetail.data.row.milestones[0].gate === '概念评审' &&
      npiDetail.data.row.milestones[0].offset_days === 8)
    const seedAgain = templateService.ensureTemplateSeed(db)
    expect('重复调用 seed 幂等', seedAgain.seeded === false &&
      scalar(db, 'SELECT COUNT(*) FROM rnd_project_templates') === 1,
      JSON.stringify(seedAgain))
    expect('NPI 模板任务工期合计与计划跨度一致', templateService.getTemplate(db, npiRow.id).task_days === 75 &&
      templateService.getTemplate(db, npiRow.id).plan_days === 75)

    console.log('\n[3] 模板 CRUD、校验、筛选与编码流水')
    const createdTemplate = await call('POST', '/erp/api/rnd-project-templates', {
      name: '定制样机研发模板', description: '样机阶段快速验证用模板', phase: 'prototype',
      tasks: [
        { name: '方案设计', owner: '李工', duration_days: 6, deliverable: '方案设计书' },
        { name: '样机装配', duration_days: 4, deliverable: '样机与装配记录' },
      ],
      milestones: [{ name: '方案评审', gate: '设计评审', offset_days: 5, deliverable: '方案评审记录' }],
    })
    const customTemplate = createdTemplate.data && createdTemplate.data.row ? createdTemplate.data.row : null
    expect('创建模板返回 200 与 RT 流水号', createdTemplate.status === 200 && Boolean(customTemplate) &&
      customTemplate.code === 'RT-' + period + '-0002', customTemplate && customTemplate.code)
    expect('创建模板返回任务 / 里程碑计数与计划跨度', Boolean(customTemplate) && customTemplate.task_total === 2 &&
      customTemplate.milestone_total === 1 && customTemplate.task_days === 10 && customTemplate.plan_days === 10,
      customTemplate && JSON.stringify({ tasks: customTemplate.task_total, plan: customTemplate.plan_days }))
    if (!customTemplate) throw new Error('模板创建失败，无法继续验收')

    const templateErrors = [
      ['模板名称为空', { name: '  ' }, /请填写模板名称/],
      ['阶段非法', { name: '非法阶段模板', phase: 'unknown' }, /模板阶段不合法/],
      ['状态非法', { name: '非法状态模板', status: 'archived' }, /模板状态不合法/],
      ['任务清单不是数组', { name: '任务格式错误', tasks: 'x' }, /任务清单必须是数组/],
      ['里程碑清单不是数组', { name: '里程碑格式错误', milestones: {} }, /里程碑清单必须是数组/],
      ['任务缺少名称', { name: '任务缺名', tasks: [{ owner: '李工', duration_days: 3 }] }, /缺少任务名称/],
      ['任务工期为 0', { name: '工期非法', tasks: [{ name: '零工期', duration_days: 0 }] }, /工期天数必须是/],
      ['里程碑相对天数为负', { name: '相对天数非法', milestones: [{ name: '负天数', offset_days: -1 }] }, /相对天数必须是/],
    ]
    for (const [label, body, pattern] of templateErrors) {
      const result = await call('POST', '/erp/api/rnd-project-templates', body)
      expect(label + '返回 400', result.status === 400 && pattern.test(result.data && result.data.error ? result.data.error : ''),
        result.data && result.data.error)
    }

    const updatedTemplate = await call('PUT', '/erp/api/rnd-project-templates/' + customTemplate.id, {
      name: '定制样机研发模板（修订）', phase: 'verification',
      tasks: [{ name: '方案复核', owner: '王工', duration_days: 4, deliverable: '复核记录' }],
      milestones: [],
    })
    expect('模板可修改名称 / 阶段并整体替换任务与里程碑', updatedTemplate.status === 200 &&
      updatedTemplate.data.row.name === '定制样机研发模板（修订）' && updatedTemplate.data.row.phase === 'verification' &&
      updatedTemplate.data.row.task_total === 1 && updatedTemplate.data.row.milestone_total === 0,
      updatedTemplate.data && JSON.stringify({ tasks: updatedTemplate.data.row && updatedTemplate.data.row.task_total }))
    const templateDetail = await call('GET', '/erp/api/rnd-project-templates/' + customTemplate.id)
    expect('模板详情返回替换后的任务', templateDetail.data.row.tasks.length === 1 &&
      templateDetail.data.row.tasks[0].name === '方案复核' && templateDetail.data.row.tasks[0].owner === '王工')
    const emptyTemplateName = await call('PUT', '/erp/api/rnd-project-templates/' + customTemplate.id, { name: ' ' })
    expect('修改模板时名称不能为空', emptyTemplateName.status === 400 && /请填写模板名称/.test(emptyTemplateName.data.error))
    const missingTemplate = await call('GET', '/erp/api/rnd-project-templates/999999')
    expect('不存在的模板返回 400', missingTemplate.status === 400 && /研发项目模板不存在/.test(missingTemplate.data.error))

    const filteredTemplates = await call('GET', '/erp/api/rnd-project-templates?status=active&phase=verification')
    expect('模板支持状态 / 阶段筛选', filteredTemplates.status === 200 && filteredTemplates.data.total === 1 &&
      filteredTemplates.data.rows[0].id === customTemplate.id)
    const searchedTemplates = await call('GET', '/erp/api/rnd-project-templates?q=' + encodeURIComponent('NPI'))
    expect('模板支持关键字搜索', searchedTemplates.data.total === 1 && searchedTemplates.data.rows[0].id === npiRow.id)
    const pagedTemplates = await call('GET', '/erp/api/rnd-project-templates?pageSize=1&page=2')
    expect('模板列表分页', pagedTemplates.status === 200 && pagedTemplates.data.rows.length === 1 &&
      pagedTemplates.data.total === 2 && pagedTemplates.data.pageSize === 1)
    const badTemplateStatus = await call('GET', '/erp/api/rnd-project-templates?status=unknown')
    expect('非法模板状态筛选返回 400', badTemplateStatus.status === 400 && /模板状态不合法/.test(badTemplateStatus.data.error))

    const removableTemplate = await call('POST', '/erp/api/rnd-project-templates', { name: '临时删除模板' })
    expect('可创建不带任务与里程碑的空模板', removableTemplate.status === 200 &&
      removableTemplate.data.row.task_total === 0 && removableTemplate.data.row.milestone_total === 0)
    const removedTemplate = await call('DELETE', '/erp/api/rnd-project-templates/' + removableTemplate.data.row.id)
    expect('未被引用的模板可删除', removedTemplate.status === 200 && removedTemplate.data.id === removableTemplate.data.row.id)
    const removedDetail = await call('GET', '/erp/api/rnd-project-templates/' + removableTemplate.data.row.id)
    expect('删除后的模板详情返回 400', removedDetail.status === 400 && /研发项目模板不存在/.test(removedDetail.data.error))

    console.log('\n[4] 项目创建套用模板与套用后调整')
    const createdByTemplate = await call('POST', '/erp/api/rnd-projects', {
      name: 'NPI 模板套用项目', template_id: npiRow.id, start_date: futureDate, end_date: farEnd,
    })
    const npiProject = createdByTemplate.data && createdByTemplate.data.row ? createdByTemplate.data.row : null
    expect('套用模板创建项目返回 200', createdByTemplate.status === 200 && Boolean(npiProject),
      createdByTemplate.data && createdByTemplate.data.error)
    expect('项目记录模板来源并带出模板阶段', Boolean(npiProject) && npiProject.template_id === npiRow.id &&
      npiProject.template_code === npiRow.code && npiProject.template_name === npiRow.name && npiProject.phase === 'concept',
      npiProject && JSON.stringify({ template: npiProject.template_code, phase: npiProject.phase }))
    expect('套用模板自动生成 10 个任务与 5 个里程碑', Boolean(npiProject) &&
      createdByTemplate.data.summary.task_total === 10 && createdByTemplate.data.summary.milestone_total === 5,
      createdByTemplate.data && JSON.stringify(createdByTemplate.data.summary))
    if (!npiProject) throw new Error('模板套用项目创建失败，无法继续验收')
    const npiTasks = createdByTemplate.data.tasks
    const npiMilestones = createdByTemplate.data.milestones
    expect('任务按工期顺序排期且带默认负责人 / 交付物', npiTasks[0].start_date === futureDate &&
      npiTasks[0].end_date === addDaysText(futureDate, 4) && npiTasks[1].start_date === addDaysText(futureDate, 5) &&
      npiTasks[1].end_date === addDaysText(futureDate, 7) && npiTasks[0].owner === '产品经理' &&
      npiTasks[0].deliverable === '市场需求说明书' && npiTasks[0].status === 'todo' &&
      /模板/.test(npiTasks[0].remark),
      npiTasks[0].start_date + '~' + npiTasks[0].end_date + ' / ' + npiTasks[1].start_date)
    expect('里程碑按相对天数排期并写入阶段门', npiMilestones[0].plan_date === addDaysText(futureDate, 8) &&
      npiMilestones[0].gate_role === '概念评审' && npiMilestones[4].plan_date === addDaysText(futureDate, 65) &&
      npiMilestones[0].status === 'pending', npiMilestones[0].plan_date + ' / ' + npiMilestones[4].plan_date)
    expect('项目详情返回模板信息与六阶段流程', createdByTemplate.data.row.template &&
      createdByTemplate.data.row.template.code === npiRow.code &&
      createdByTemplate.data.row.flow.total_stages === 6 && Array.isArray(createdByTemplate.data.row.flow.stages) &&
      createdByTemplate.data.row.flow.stages.length === 6)
    expect('套用模板后不再提示缺任务 / 缺里程碑',
      !createdByTemplate.data.warnings.some((item) => /还没有拆分任务|还没有设置阶段里程碑/.test(item)),
      JSON.stringify(createdByTemplate.data.warnings))
    expect('审计记录项目创建含模板信息',
      scalar(db, "SELECT COUNT(*) FROM audit_logs WHERE action = 'rnd.project.create' AND detail LIKE '%模板%' AND entity_id = ?",
        [String(npiProject.id)]) === 1)

    const createdByCamel = await call('POST', '/erp/api/rnd-projects', {
      name: '驼峰模板参数项目', templateId: customTemplate.id, start_date: futureDate, end_date: farEnd,
    })
    expect('create 支持 camelCase templateId', createdByCamel.status === 200 &&
      createdByCamel.data.row.template_id === customTemplate.id && createdByCamel.data.summary.task_total === 1,
      createdByCamel.data && createdByCamel.data.error)
    const badTemplateId = await call('POST', '/erp/api/rnd-projects', { name: '模板不存在项目', template_id: 999999 })
    expect('套用不存在的模板返回 400', badTemplateId.status === 400 && /研发项目模板不存在/.test(badTemplateId.data.error))
    const badTemplateIdText = await call('POST', '/erp/api/rnd-projects', { name: '模板 ID 非法', template_id: 'abc' })
    expect('模板 ID 非法返回 400', badTemplateIdText.status === 400 && /ID 不合法/.test(badTemplateIdText.data.error))
    await call('PUT', '/erp/api/rnd-project-templates/' + customTemplate.id, { status: 'inactive' })
    const inactiveTemplate = await call('POST', '/erp/api/rnd-projects', { name: '停用模板项目', template_id: customTemplate.id })
    expect('停用模板不能用于创建项目', inactiveTemplate.status === 400 && /已停用/.test(inactiveTemplate.data.error),
      inactiveTemplate.data && inactiveTemplate.data.error)
    await call('PUT', '/erp/api/rnd-project-templates/' + customTemplate.id, { status: 'active' })

    const adjustedTask = await call('PUT', '/erp/api/rnd-projects/tasks/' + npiTasks[0].id, { status: 'doing', progress: 30 })
    expect('模板生成的任务可调整状态与进度', adjustedTask.status === 200 && adjustedTask.data.row.status === 'doing' &&
      adjustedTask.data.row.progress === 30)
    const extraTask = await call('POST', '/erp/api/rnd-projects/' + npiProject.id + '/tasks', {
      name: '临时补充任务', owner: '张慧', start_date: futureDate, end_date: addDaysText(futureDate, 2),
    })
    expect('模板套用后可新增任务', extraTask.status === 200 && extraTask.data.row.seq === 11)
    const removedTask = await call('DELETE', '/erp/api/rnd-projects/tasks/' + extraTask.data.row.id)
    expect('模板套用后可删除任务', removedTask.status === 200)
    const removedMilestone = await call('DELETE', '/erp/api/rnd-projects/milestones/' + npiMilestones[4].id)
    expect('模板套用后可删除里程碑', removedMilestone.status === 200)
    const renamedMilestone = await call('PUT', '/erp/api/rnd-projects/milestones/' + npiMilestones[0].id, {
      name: '概念评审（修订）', plan_date: addDaysText(futureDate, 10),
    })
    expect('模板套用后可调整里程碑名称与日期', renamedMilestone.status === 200 &&
      renamedMilestone.data.row.name === '概念评审（修订）' && renamedMilestone.data.row.plan_date === addDaysText(futureDate, 10))
    const adjustedDetail = await call('GET', '/erp/api/rnd-projects/' + npiProject.id)
    expect('调整后任务 10 个、里程碑 4 个', adjustedDetail.data.summary.task_total === 10 &&
      adjustedDetail.data.summary.milestone_total === 4,
      JSON.stringify({ tasks: adjustedDetail.data.summary.task_total, milestones: adjustedDetail.data.summary.milestone_total }))
    const usedTemplateDelete = await call('DELETE', '/erp/api/rnd-project-templates/' + npiRow.id)
    expect('被项目引用的模板禁止删除并提示停用', usedTemplateDelete.status === 400 &&
      /已被 \d+ 个研发项目引用/.test(usedTemplateDelete.data.error), usedTemplateDelete.data && usedTemplateDelete.data.error)

    console.log('\n[5] 销售订单绑定、重复禁止与来源快照')
    const salesOrder = db.prepare("SELECT * FROM sales_orders WHERE status = 'confirmed' ORDER BY id LIMIT 1").get()
    const salesCustomer = salesOrder ? db.prepare('SELECT * FROM customers WHERE id = ?').get(salesOrder.customer_id) : null
    expect('演示数据包含已确认销售订单与客户', Boolean(salesOrder && salesCustomer), salesOrder && salesOrder.number)
    if (!salesOrder || !salesCustomer) throw new Error('临时账套缺少已确认销售订单，无法继续验收')
    const originalOrderStatus = salesOrder.status
    const originalDeliveryDate = salesOrder.delivery_date

    const boundCreate = await call('POST', '/erp/api/rnd-projects', {
      name: '销售订单来源项目', sales_order_id: Number(salesOrder.id), product_material_id: Number(material.id),
      start_date: futureDate, end_date: farEnd,
    })
    const boundProject = boundCreate.data && boundCreate.data.row ? boundCreate.data.row : null
    expect('绑定销售订单创建项目返回 200', boundCreate.status === 200 && Boolean(boundProject),
      boundCreate.data && boundCreate.data.error)
    expect('项目行带出来源订单号 / 客户 / 状态 / 交期 / 金额', Boolean(boundProject) &&
      boundProject.sales_order_id === Number(salesOrder.id) && boundProject.sales_order_number === salesOrder.number &&
      boundProject.sales_order_customer === salesCustomer.name && boundProject.sales_order_status === 'confirmed' &&
      boundProject.sales_order_status_label === '已确认' && boundProject.sales_order_delivery_date === salesOrder.delivery_date &&
      boundProject.sales_order_amount === Number(salesOrder.total),
      boundProject && JSON.stringify({ order: boundProject.sales_order_number, customer: boundProject.sales_order_customer }))
    if (!boundProject) throw new Error('销售订单绑定项目创建失败，无法继续验收')
    const boundDetail = await call('GET', '/erp/api/rnd-projects/' + boundProject.id)
    const boundSource = boundDetail.data.source
    expect('详情返回来源销售订单完整信息', Boolean(boundSource) && boundSource.id === Number(salesOrder.id) &&
      boundSource.number === salesOrder.number && boundSource.customer === salesCustomer.name &&
      boundSource.order_date === salesOrder.date && boundSource.salesman === salesOrder.salesman &&
      boundSource.delivery_date === salesOrder.delivery_date && boundSource.total === Number(salesOrder.total) &&
      boundSource.status === 'confirmed' && boundSource.status_label === '已确认' &&
      boundSource.overdue === false && boundSource.missing === false,
      boundSource && JSON.stringify({ number: boundSource.number, total: boundSource.total }))
    const storedLinks = JSON.parse(db.prepare('SELECT links_json FROM rnd_projects WHERE id = ?').get(boundProject.id).links_json)
    const sourceEntry = storedLinks.find((item) => item.type === 'sales_order')
    expect('来源快照写入 links_json 的 sales_order 条目', Boolean(sourceEntry) &&
      sourceEntry.id === Number(salesOrder.id) && sourceEntry.number === salesOrder.number &&
      sourceEntry.customer === salesCustomer.name && sourceEntry.amount === Number(salesOrder.total) &&
      sourceEntry.delivery_date === salesOrder.delivery_date && Boolean(sourceEntry.note),
      JSON.stringify(sourceEntry))
    expect('来源订单不占用手工交付物关联计数', boundDetail.data.row.link_count === 0 &&
      Array.isArray(boundDetail.data.row.links) && boundDetail.data.row.links.length === 0)
    const boundFlow = boundDetail.data.flow
    const orderStage = boundFlow.stages.find((stage) => stage.key === 'sales_order')
    expect('流程首节点为已完成销售订单', orderStage && orderStage.state === 'done' &&
      orderStage.docs.length === 1 && orderStage.docs[0].number === salesOrder.number &&
      orderStage.docs[0].route_page === 'sales-orders' && orderStage.docs[0].status_label === '已确认',
      orderStage && JSON.stringify(orderStage.docs))
    expect('新建项目流程为六阶段', boundFlow.total_stages === 6 && boundFlow.stages.length === 6)

    const invalidOrder = await call('POST', '/erp/api/rnd-projects', { name: '订单不存在项目', sales_order_id: 999999 })
    expect('绑定不存在的销售订单返回 400', invalidOrder.status === 400 && /销售订单不存在/.test(invalidOrder.data.error))
    const invalidOrderId = await call('POST', '/erp/api/rnd-projects', { name: '订单 ID 非法', sales_order_id: 'abc' })
    expect('销售订单 ID 非法返回 400', invalidOrderId.status === 400 && /正整数|ID 不合法/.test(invalidOrderId.data.error))

    const duplicateOrder = await call('POST', '/erp/api/rnd-projects', {
      name: '重复订单项目', sales_order_id: Number(salesOrder.id),
    })
    expect('默认禁止同一销售订单重复绑定', duplicateOrder.status === 400 && /已绑定研发项目/.test(duplicateOrder.data.error),
      duplicateOrder.data && duplicateOrder.data.error)
    const duplicateAllowed = await call('POST', '/erp/api/rnd-projects', {
      name: '允许重复订单项目', sales_order_id: Number(salesOrder.id), allow_duplicate_order: true,
    })
    expect('显式允许后可重复绑定同一订单', duplicateAllowed.status === 200 &&
      duplicateAllowed.data.row.sales_order_id === Number(salesOrder.id))
    await call('DELETE', '/erp/api/rnd-projects/' + duplicateAllowed.data.row.id)

    const manualLinkAdded = await call('PUT', '/erp/api/rnd-projects/' + boundProject.id, {
      links: [{ type: 'bom', id: Number(bom.id) }],
    })
    expect('项目可同时维护手工交付物关联', manualLinkAdded.status === 200 && manualLinkAdded.data.row.link_count === 1)
    const unbound = await call('PUT', '/erp/api/rnd-projects/' + boundProject.id, { sales_order_id: '' })
    expect('解绑销售订单清空来源字段与流程节点', unbound.status === 200 &&
      unbound.data.row.sales_order_id === null && unbound.data.source === null &&
      unbound.data.row.flow.stages.find((stage) => stage.key === 'sales_order').state === 'pending')
    expect('解绑保留手工交付物关联', unbound.data.row.link_count === 1 && boundProject.id &&
      JSON.parse(db.prepare('SELECT links_json FROM rnd_projects WHERE id = ?').get(boundProject.id).links_json)
        .every((item) => item.type !== 'sales_order'))
    const rebound = await call('PUT', '/erp/api/rnd-projects/' + boundProject.id, { sales_order_id: Number(salesOrder.id) })
    expect('项目可重新绑定销售订单', rebound.status === 200 &&
      rebound.data.row.sales_order_id === Number(salesOrder.id) && rebound.data.source.number === salesOrder.number &&
      rebound.data.row.link_count === 1)
    expect('改绑时来源快照重新写回 links_json',
      JSON.parse(db.prepare('SELECT links_json FROM rnd_projects WHERE id = ?').get(boundProject.id).links_json)
        .some((item) => item.type === 'sales_order' && item.id === Number(salesOrder.id)))

    db.prepare('UPDATE sales_orders SET status = ? WHERE id = ?').run('closed', Number(salesOrder.id))
    const closedDetail = await call('GET', '/erp/api/rnd-projects/' + boundProject.id)
    expect('源订单已关闭进入风险提示',
      closedDetail.data.risks.some((risk) => risk.code === 'order_closed') &&
      closedDetail.data.warnings.some((item) => /来源销售订单已关闭/.test(item)),
      JSON.stringify(closedDetail.data.risk_codes || []))
    expect('源订单已关闭时流程节点标记需关注',
      closedDetail.data.flow.stages.find((stage) => stage.key === 'sales_order').state === 'warning')
    const completedForRisk = await call('PUT', '/erp/api/rnd-projects/' + boundProject.id, { status: 'completed' })
    expect('项目完成后不再提示源订单关闭风险',
      !completedForRisk.data.risks.some((risk) => risk.code === 'order_closed'))
    await call('PUT', '/erp/api/rnd-projects/' + boundProject.id, { status: 'in_progress' })
    db.prepare('UPDATE sales_orders SET status = ?, delivery_date = ? WHERE id = ?')
      .run('confirmed', pastDate, Number(salesOrder.id))
    const overdueDetail = await call('GET', '/erp/api/rnd-projects/' + boundProject.id)
    expect('源订单交期已过进入风险提示',
      overdueDetail.data.risks.some((risk) => risk.code === 'order_overdue') &&
      overdueDetail.data.warnings.some((item) => /交期已过/.test(item)),
      JSON.stringify(overdueDetail.data.risk_codes || []))
    expect('源订单交期状态标记 overdue', overdueDetail.data.source.overdue === true)
    db.prepare('UPDATE sales_orders SET status = ?, delivery_date = ? WHERE id = ?')
      .run(originalOrderStatus, originalDeliveryDate, Number(salesOrder.id))

    const deletedOrderNow = today.slice(0, 7) + '-01 00:00:00'
    const ghostOrderId = Number(db.prepare('INSERT INTO sales_orders (number, date, period, customer_id, salesman, amount, tax_amount, total, status, delivery_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      'XS-VERIFY-DEL-01', today, today.slice(0, 7), Number(salesOrder.customer_id), '验收', 1000, 130, 1130, 'confirmed', farEnd, deletedOrderNow, deletedOrderNow,
    ).lastInsertRowid)
    const ghostProject = await call('POST', '/erp/api/rnd-projects', {
      name: '订单删除后回退快照项目', sales_order_id: ghostOrderId,
    })
    db.prepare('DELETE FROM sales_orders WHERE id = ?').run(ghostOrderId)
    const ghostDetail = await call('GET', '/erp/api/rnd-projects/' + ghostProject.data.row.id)
    expect('来源订单被删除时回退绑定快照', ghostDetail.status === 200 && ghostDetail.data.source &&
      ghostDetail.data.source.missing === true && ghostDetail.data.source.number === 'XS-VERIFY-DEL-01' &&
      ghostDetail.data.source.status_label === '订单已删除')
    expect('来源订单被删除时流程节点标记需关注',
      ghostDetail.data.flow.stages.find((stage) => stage.key === 'sales_order').state === 'warning')
    await call('DELETE', '/erp/api/rnd-projects/' + ghostProject.data.row.id)

    console.log('\n[6] 流程聚合：订单 → 项目 → 设计 → 工单 / 出库 / 发票')
    const chainOrder = db.prepare("SELECT * FROM sales_orders WHERE status = 'confirmed' AND id NOT IN (SELECT order_id FROM sales_outbounds WHERE order_id IS NOT NULL) ORDER BY id LIMIT 1").get()
    expect('存在用于全链路验收的已确认订单', Boolean(chainOrder), chainOrder && chainOrder.number)
    if (!chainOrder) throw new Error('缺少可下推的已确认销售订单，无法继续验收')
    const chainCreate = await call('POST', '/erp/api/rnd-projects', {
      name: '全链路聚合项目', sales_order_id: Number(chainOrder.id), status: 'in_progress',
      product_material_id: Number(material.id), start_date: futureDate, end_date: farEnd,
    })
    expect('全链路项目创建成功', chainCreate.status === 200 && Boolean(chainCreate.data.row),
      chainCreate.data && chainCreate.data.error)
    chainProjectId = chainCreate.data.row.id
    const chainLinked = await call('PUT', '/erp/api/rnd-projects/' + chainProjectId, {
      links: [{ type: 'bom', id: Number(bom.id) }, { type: 'document', id: Number(document.id) }, { type: 'change', id: Number(change.id) }],
    })
    const designStage = chainLinked.data.flow.stages.find((stage) => stage.key === 'design')
    expect('设计节点聚合 BOM / 图文档 / 工程变更', designStage.state === 'done' && designStage.count === 3 &&
      designStage.docs.map((doc) => doc.type).join(',') === 'bom,document,change' &&
      designStage.docs.map((doc) => doc.route_page).join(',') === 'boms,plm-documents,engineering-changes',
      designStage && JSON.stringify(designStage.docs.map((doc) => doc.route_page)))
    expect('设计节点带出编号与状态标签', designStage.docs.every((doc) => doc.number && doc.status_label),
      designStage.docs.map((doc) => doc.number + ':' + doc.status_label).join(' | '))
    const beforePush = await call('GET', '/erp/api/rnd-projects/' + chainProjectId)
    const workStageBefore = beforePush.data.flow.stages.find((stage) => stage.key === 'work_order')
    expect('按项目产品物料聚合研发工单', workStageBefore.docs.length >= 1 &&
      workStageBefore.docs.some((doc) => /^WO-/.test(doc.number)) && workStageBefore.state === 'doing',
      beforePush.data.flow.stages.find((stage) => stage.key === 'work_order').detail)

    const pushWorkOrder = await call('POST', '/erp/api/flow/orders/sales/' + chainOrder.id + '/push', { step: 'work-order' })
    expect('销售订单可下推生产工单', pushWorkOrder.status === 200 && Array.isArray(pushWorkOrder.data.created) &&
      pushWorkOrder.data.created.length >= 1 && pushWorkOrder.data.created.every((item) => item.type === 'work_order'),
      pushWorkOrder.data && pushWorkOrder.data.error)
    const pushedWorkOrderNumbers = pushWorkOrder.status === 200 ? pushWorkOrder.data.created.map((item) => item.number) : []
    const pushOutbound = await call('POST', '/erp/api/flow/orders/sales/' + chainOrder.id + '/push', { step: 'outbound' })
    expect('销售订单可下推销售出库草稿', pushOutbound.status === 200 &&
      pushOutbound.data.created.some((item) => item.type === 'sales_outbound'),
      pushOutbound.data && pushOutbound.data.error)
    const pushInvoice = await call('POST', '/erp/api/flow/orders/sales/' + chainOrder.id + '/push', { step: 'invoice' })
    expect('销售订单可下推销售发票草稿', pushInvoice.status === 200 &&
      pushInvoice.data.created.some((item) => item.type === 'sales_invoice'),
      pushInvoice.data && pushInvoice.data.error)

    const chainDetail = await call('GET', '/erp/api/rnd-projects/' + chainProjectId)
    const chainFlow = chainDetail.data.flow
    const stageOf = (key) => chainFlow.stages.find((stage) => stage.key === key)
    expect('流程节点顺序为订单 → 项目 → 设计 → 工单 → 出库 → 发票',
      chainFlow.stages.map((stage) => stage.key).join(',') === 'sales_order,rnd_project,design,work_order,sales_outbound,sales_invoice',
      chainFlow.stages.map((stage) => stage.label).join(' → '))
    expect('流程节点带出生产工单并关联下推单据',
      stageOf('work_order').docs.every((doc) => doc.route_page === 'work-orders' && doc.status_label) &&
      pushedWorkOrderNumbers.every((number) => stageOf('work_order').docs.some((doc) => doc.number === number)),
      stageOf('work_order').docs.map((doc) => doc.number).join(','))
    expect('流程节点带出销售出库与销售发票',
      stageOf('sales_outbound').docs.length >= 1 && stageOf('sales_outbound').state === 'doing' &&
      stageOf('sales_outbound').docs.every((doc) => doc.route_page === 'sales-outbounds') &&
      stageOf('sales_invoice').docs.length >= 1 && stageOf('sales_invoice').state === 'doing' &&
      stageOf('sales_invoice').docs.every((doc) => doc.route_page === 'sales-invoices'),
      JSON.stringify({ outbounds: stageOf('sales_outbound').docs.length, invoices: stageOf('sales_invoice').docs.length }))
    expect('流程阶段进度按完成节点计算', chainFlow.completed_stages === 2 && chainFlow.total_stages === 6 &&
      chainFlow.progress === 33.33, JSON.stringify({ completed: chainFlow.completed_stages, progress: chainFlow.progress }))
    expect('项目阶段节点状态与项目状态一致', stageOf('rnd_project').state === 'doing' &&
      /进度/.test(stageOf('rnd_project').detail))
    expect('流程节点文档金额与日期字段可展示', stageOf('sales_outbound').docs.every((doc) => Number.isFinite(Number(doc.amount))) &&
      stageOf('work_order').docs.every((doc) => Boolean(doc.date)))
    const completedChain = await call('PUT', '/erp/api/rnd-projects/' + chainProjectId, { status: 'completed' })
    expect('项目完成后流程项目节点标记已完成',
      completedChain.data.flow.stages.find((stage) => stage.key === 'rnd_project').state === 'done' &&
      completedChain.data.flow.completed_stages === 3 && completedChain.data.flow.progress === 50,
      JSON.stringify({ completed: completedChain.data.flow.completed_stages, progress: completedChain.data.flow.progress }))
    const finalChainDetail = await call('GET', '/erp/api/rnd-projects/' + chainProjectId)
    detailFixture = finalChainDetail.data
    const noOrderProject = await call('GET', '/erp/api/rnd-projects/' + npiProject.id)
    expect('未绑定订单的项目流程首节点为待处理',
      noOrderProject.data.flow.stages.find((stage) => stage.key === 'sales_order').state === 'pending' &&
      noOrderProject.data.flow.stages.find((stage) => stage.key === 'sales_order').docs.length === 0)

    console.log('\n[7] 项目字典、列表来源字段与风险汇总')
    const projectMeta = await call('GET', '/erp/api/rnd-projects/meta')
    expect('项目 meta 返回 200', projectMeta.status === 200 && projectMeta.data && projectMeta.data.ok)
    expect('风险字典扩展源订单已关闭 / 交期已过',
      projectMeta.data.risks.map((risk) => risk.code).join(',') ===
        'overdue_task,overdue_milestone,missing_bom,missing_doc,missing_change,order_closed,order_overdue',
      projectMeta.data.risks.map((risk) => risk.code).join(','))
    expect('项目 meta 增加来源订单状态与流程阶段字典',
      projectMeta.data.sourceOrderStatuses.map((item) => item.id).join(',') === 'draft,confirmed,closed' &&
      projectMeta.data.flowStages.map((item) => item.id).join(',') ===
        'sales_order,rnd_project,design,work_order,sales_outbound,sales_invoice')
    projectMetaFixture = projectMeta.data

    const listAll = await call('GET', '/erp/api/rnd-projects?pageSize=200')
    expect('项目列表返回 200 且有数据', listAll.status === 200 && listAll.data.total >= 3, String(listAll.data && listAll.data.total))
    const listBoundRow = listAll.data.rows.find((row) => row.id === boundProject.id)
    expect('列表行带出来源销售订单与客户', Boolean(listBoundRow) &&
      listBoundRow.sales_order_number === salesOrder.number &&
      listBoundRow.sales_order_customer === salesCustomer.name && listBoundRow.sales_order_status_label === '已确认')
    const listTemplateRow = listAll.data.rows.find((row) => row.id === npiProject.id)
    expect('列表行带出套用模板编码与名称', Boolean(listTemplateRow) &&
      listTemplateRow.template_code === npiRow.code && listTemplateRow.template_name === npiRow.name)
    db.prepare('UPDATE sales_orders SET status = ? WHERE id = ?').run('closed', Number(salesOrder.id))
    const listClosed = await call('GET', '/erp/api/rnd-projects?q=' + encodeURIComponent('销售订单来源项目'))
    const closedRow = listClosed.data.rows.find((row) => row.id === boundProject.id)
    expect('列表风险含源订单已关闭', Boolean(closedRow) && closedRow.risk_codes.includes('order_closed'),
      closedRow && closedRow.risk_codes.join(','))
    db.prepare('UPDATE sales_orders SET status = ? WHERE id = ?').run(originalOrderStatus, Number(salesOrder.id))
    const projectListRefresh = await call('GET', '/erp/api/rnd-projects?pageSize=200')
    projectListFixture = projectListRefresh.data
    const templatesAll = await call('GET', '/erp/api/rnd-project-templates?pageSize=200')
    expect('模板列表包含标准模板与自定义模板', templatesAll.status === 200 && templatesAll.data.total >= 2)
    templateListFixture = templatesAll.data

    console.log('\n[8] 权限与审计')
    store.setCurrentUser(Number(cashier.id))
    const cashierTemplates = await call('GET', '/erp/api/rnd-project-templates')
    const cashierProjects = await call('GET', '/erp/api/rnd-projects')
    expect('出纳可只读模板与项目列表', cashierTemplates.status === 200 && cashierTemplates.data.ok &&
      cashierProjects.status === 200)
    const cashierCreateTemplate = await call('POST', '/erp/api/rnd-project-templates', { name: '出纳不应能建模板' })
    expect('出纳创建模板被 403 拦截', cashierCreateTemplate.status === 403 && /权限/.test(cashierCreateTemplate.data.error))
    const cashierUpdateTemplate = await call('PUT', '/erp/api/rnd-project-templates/' + npiRow.id, { name: '出纳改模板' })
    expect('出纳修改模板被 403 拦截', cashierUpdateTemplate.status === 403)
    const cashierDeleteTemplate = await call('DELETE', '/erp/api/rnd-project-templates/' + customTemplate.id)
    expect('出纳删除模板被 403 拦截', cashierDeleteTemplate.status === 403)
    const cashierCreateProject = await call('POST', '/erp/api/rnd-projects', { name: '出纳不应能建项目' })
    expect('出纳创建项目被 403 拦截', cashierCreateProject.status === 403)
    const cashierUpdateProject = await call('PUT', '/erp/api/rnd-projects/' + boundProject.id, { status: 'paused' })
    expect('出纳更新项目被 403 拦截', cashierUpdateProject.status === 403)

    store.setCurrentUser(Number(accountant.id))
    const accountantTemplate = await call('POST', '/erp/api/rnd-project-templates', {
      name: '会计维护的研发模板', tasks: [{ name: '会计模板任务', duration_days: 2 }],
    })
    expect('会计有业务写权限可创建模板', accountantTemplate.status === 200 && Boolean(accountantTemplate.data.row))
    const accountantProject = await call('POST', '/erp/api/rnd-projects', {
      name: '会计套用模板项目', template_id: Number(accountantTemplate.data.row.id), start_date: futureDate, end_date: farEnd,
    })
    expect('会计可套用模板创建项目并生成任务', accountantProject.status === 200 &&
      accountantProject.data.summary.task_total === 1)
    const accountantDeleteProject = await call('DELETE', '/erp/api/rnd-projects/' + accountantProject.data.row.id)
    expect('会计可删除自己的项目', accountantDeleteProject.status === 200)
    const accountantDeleteTemplate = await call('DELETE', '/erp/api/rnd-project-templates/' + accountantTemplate.data.row.id)
    expect('会计可删除未被引用的模板', accountantDeleteTemplate.status === 200)
    store.setCurrentUser(Number(admin.id))

    const auditActions = db.prepare("SELECT action, COUNT(*) AS n FROM audit_logs WHERE action LIKE 'rnd.%' GROUP BY action").all()
    const auditMap = Object.fromEntries(auditActions.map((row) => [row.action, Number(row.n)]))
    for (const action of ['rnd.template.create', 'rnd.template.update', 'rnd.template.delete',
      'rnd.project.create', 'rnd.project.update']) {
      expect('审计已记录：' + action, (auditMap[action] || 0) >= 1)
    }
    expect('审计记录项目创建中的模板信息',
      scalar(db, "SELECT COUNT(*) FROM audit_logs WHERE action = 'rnd.project.create' AND detail LIKE '%模板%'") >= 1)
    expect('审计记录项目创建中的销售订单来源',
      scalar(db, "SELECT COUNT(*) FROM audit_logs WHERE action = 'rnd.project.create' AND detail LIKE '%销售订单%'") >= 1)

    console.log('\n[9] 空账套')
    const emptyDir = path.join(HOME_EMPTY, 'plugins', 'planb-erp')
    fs.mkdirSync(emptyDir, { recursive: true })
    storeEmpty = new ErpStore({ pluginDir: emptyDir, config: {}, logger })
    storeEmpty.open()
    const emptyDb = storeEmpty.requireDb()
    const emptyProjects = service.listProjects(emptyDb, {})
    expect('空账套项目列表为空且汇总归零', emptyProjects.total === 0 && emptyProjects.rows.length === 0 &&
      emptyProjects.summary.total === 0 && emptyProjects.summary.overdue_projects === 0)
    const emptyTemplates = templateService.listTemplates(emptyDb, {})
    expect('空账套首次读取模板自动 seed 标准 NPI 模板',
      emptyTemplates.total === 1 && emptyTemplates.rows[0].name === '标准 NPI 研发项目模板' &&
      emptyTemplates.rows[0].task_total === 10)
    const emptyTemplate = templateService.createTemplate(emptyDb, {
      name: '空账套模板', tasks: [{ name: '空账套任务', duration_days: 2, deliverable: '任务输出' }],
    })
    expect('空账套可新建模板', emptyTemplate.task_total === 1 && /^RT-\d{6}-\d{4}$/.test(emptyTemplate.code),
      emptyTemplate.code)
    const emptyProject = service.createProject(emptyDb, {
      name: '空账套研发项目', template_id: emptyTemplate.id, start_date: today,
    }, admin)
    expect('空账套可按模板创建项目', Boolean(emptyProject.row) && emptyProject.tasks.length === 1 &&
      emptyProject.row.template_code === emptyTemplate.code)

    console.log('\n[10] 旧库升级补表与补列')
    const oldDir = path.join(HOME_OLD, 'plugins', 'planb-erp')
    fs.mkdirSync(oldDir, { recursive: true })
    const oldSeedStore = new ErpStore({ pluginDir: oldDir, config: {}, logger })
    oldSeedStore.open()
    const oldDbPath = oldSeedStore.info().dbPath
    const oldCustomerCount = scalar(oldSeedStore.requireDb(), 'SELECT COUNT(*) FROM customers')
    oldSeedStore.close()
    const { DatabaseSync } = await import('node:sqlite')
    const rawOld = new DatabaseSync(oldDbPath)
    rawOld.exec('DROP TABLE rnd_project_tasks; DROP TABLE rnd_project_milestones; DROP TABLE rnd_projects; DROP TABLE rnd_project_templates;')
    rawOld.prepare("UPDATE app_meta SET value = '30' WHERE key = 'schema_version'").run()
    rawOld.close()
    storeOld = new ErpStore({ pluginDir: oldDir, config: {}, logger })
    storeOld.open()
    const upgradedDb = storeOld.requireDb()
    const upgradedTables = upgradedDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'rnd_%'").all().map((row) => row.name)
    expect('旧库打开时补建研发模板与项目四张表',
      ['rnd_project_templates', 'rnd_projects', 'rnd_project_tasks', 'rnd_project_milestones']
        .every((name) => upgradedTables.includes(name)), upgradedTables.join(','))
    expect('旧库结构版本推进到 ' + SCHEMA_VERSION,
      upgradedDb.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").get().value === String(SCHEMA_VERSION))
    const upgradedColumns = upgradedDb.prepare('SELECT name FROM pragma_table_info(?)').all('rnd_projects').map((row) => row.name)
    expect('旧库补列 template_id / sales_order_id',
      upgradedColumns.includes('template_id') && upgradedColumns.includes('sales_order_id'))
    expect('旧库原有业务数据不受影响', scalar(upgradedDb, 'SELECT COUNT(*) FROM customers') === oldCustomerCount)
    const upgradedSeed = templateService.ensureTemplateSeed(upgradedDb)
    expect('旧库升级后可补齐标准 NPI 模板', upgradedSeed.seeded === true && Boolean(upgradedSeed.template_id))
    const upgradedTemplate = templateService.getTemplate(upgradedDb, upgradedSeed.template_id)
    const upgradedMaterial = upgradedDb.prepare("SELECT id FROM materials WHERE code = 'FG-CTRL-101'").get()
    const upgradedOrder = upgradedDb.prepare("SELECT id FROM sales_orders WHERE status = 'confirmed' ORDER BY id LIMIT 1").get()
    const upgradedProject = service.createProject(upgradedDb, {
      name: '旧库升级模板项目', template_id: upgradedTemplate.id, sales_order_id: upgradedOrder ? Number(upgradedOrder.id) : undefined,
      product_material_id: upgradedMaterial ? Number(upgradedMaterial.id) : undefined, start_date: today,
    }, admin)
    expect('旧库升级后可套用模板并绑定订单创建项目',
      Boolean(upgradedProject.row) && upgradedProject.tasks.length === 10 &&
      (!upgradedOrder || Boolean(upgradedProject.row.sales_order_number)),
      upgradedProject.row && upgradedProject.row.number)

    console.log('\n[11] 页面静态检查')
    const pageSource = fs.readFileSync(path.join(PLUGIN, PAGE_FILE), 'utf8')
    const templatePageSource = fs.readFileSync(path.join(PLUGIN, TEMPLATE_PAGE_FILE), 'utf8')
    expect('项目页接入模板列表与已确认销售订单选单',
      pageSource.includes('/rnd-project-templates') && pageSource.includes('/sales/orders') &&
      pageSource.includes('template_id') && pageSource.includes('sales_order_id') &&
      pageSource.includes('allow_duplicate_order') && pageSource.includes('templateMap') &&
      pageSource.includes('orderOptions'))
    expect('项目页新建抽屉支持模板选择与订单选单',
      pageSource.includes('研发项目模板') && pageSource.includes('来源销售订单') &&
      pageSource.includes('不套用模板') && pageSource.includes('不绑定销售订单'))
    expect('项目页新增来源与流程页签',
      pageSource.includes('来源与流程') && pageSource.includes("detailTab === 'flow'") &&
      pageSource.includes('renderFlow') && pageSource.includes('jumpToDoc') &&
      pageSource.includes('单据流程链路') && pageSource.includes('流程阶段') &&
      pageSource.includes('源订单金额') && pageSource.includes('关联工单'))
    expect('项目页流程节点可跳转单据页面',
      pageSource.includes('setEntityFocus') && pageSource.includes('navigate(doc.route_page)'))
    expect('项目页保留任务 / 里程碑 / 交付物页签与调整能力',
      ['项目概览', '任务清单', '里程碑时间线', '交付物关联', '新增任务', '达成'].every((token) => pageSource.includes(token)))
    expect('项目页提示模板套用后可调整', pageSource.includes('模板生成的任务可调整') ||
      pageSource.includes('创建后仍可逐条调整') || pageSource.includes('可在对应页签继续调整'))
    expect('模板设置页接入模板 CRUD 接口',
      templatePageSource.includes('/rnd-project-templates/meta') &&
      templatePageSource.includes('/rnd-project-templates') &&
      templatePageSource.includes("api.post('/rnd-project-templates'") &&
      templatePageSource.includes("api.put('/rnd-project-templates/'") &&
      templatePageSource.includes("api.del('/rnd-project-templates/'"))
    expect('模板设置页支持任务 / 里程碑行编辑',
      templatePageSource.includes('任务清单') && templatePageSource.includes('里程碑清单') &&
      templatePageSource.includes('默认负责人') && templatePageSource.includes('工期') &&
      templatePageSource.includes('相对天数') && templatePageSource.includes('交付物') &&
      templatePageSource.includes('addTask') && templatePageSource.includes('removeMilestone'))
    expect('模板设置页说明模板用于项目创建与被引用模板限制',
      templatePageSource.includes('研发项目创建时可套用的阶段') &&
      templatePageSource.includes('已被项目引用') && templatePageSource.includes('新建模板'))

    console.log('\n[12] 页面 JSX 构建与服务端渲染')
    const materialsFixture = { rows: db.prepare("SELECT * FROM materials WHERE status = 'active' ORDER BY id LIMIT 20").all() }
    const ordersFixture = { rows: db.prepare("SELECT o.*, c.name AS customer_name FROM sales_orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE o.status = 'confirmed' ORDER BY o.id LIMIT 20").all() }
    let bundler = null
    try { bundler = await import(path.join(REPO, 'node_modules/esbuild/lib/main.js')) } catch { bundler = null }
    if (!bundler) {
      console.log('  - 跳过页面 JSX 构建与服务端渲染检查（未找到 esbuild）')
    } else {
      for (const pageFile of [PAGE_FILE, TEMPLATE_PAGE_FILE]) {
        let buildError = ''
        try {
          await bundler.build({
            entryPoints: [path.join(PLUGIN, pageFile)],
            bundle: true, write: false, format: 'esm', platform: 'browser', jsx: 'automatic',
            loader: { '.js': 'jsx' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent',
          })
        } catch (error) { buildError = String(error && error.message ? error.message : error) }
        expect('页面 JSX 可构建：' + pageFile, buildError === '', buildError.slice(0, 600))
      }
      const ssrDir = path.join(HOME, 'ssr')
      fs.mkdirSync(ssrDir, { recursive: true })
      const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
      const mockHooksFile = path.join(ssrDir, 'mock-hooks.js')
      fs.writeFileSync(mockHooksFile, [
        `import { useContext } from 'react'`,
        `import { ErpContext as RealContext } from '${clientDir}/hooks.js'`,
        'const META = ' + JSON.stringify(projectMetaFixture || {}),
        'const LIST = ' + JSON.stringify(projectListFixture || {}),
        'const TEMPLATES = ' + JSON.stringify(templateListFixture || {}),
        'const TEMPLATE_META = ' + JSON.stringify(templateMetaFixture || {}),
        'const MATERIALS = ' + JSON.stringify(materialsFixture),
        'const ORDERS = ' + JSON.stringify(ordersFixture),
        'const DETAIL = ' + JSON.stringify(detailFixture || {}),
        `export const ErpContext = RealContext`,
        `export function useErp() { return useContext(RealContext) }`,
        `export function useQuery(path) {`,
        `  if (path === '/rnd-projects/meta') return { data: META, loading: false, error: null, reload: () => {} }`,
        `  if (path === '/rnd-projects') return { data: LIST, loading: false, error: null, reload: () => {} }`,
        `  if (path.startsWith('/rnd-projects/')) return { data: DETAIL, loading: false, error: null, reload: () => {} }`,
        `  if (path === '/rnd-project-templates/meta') return { data: TEMPLATE_META, loading: false, error: null, reload: () => {} }`,
        `  if (path === '/rnd-project-templates') return { data: TEMPLATES, loading: false, error: null, reload: () => {} }`,
        `  if (path === '/basedata/materials') return { data: MATERIALS, loading: false, error: null, reload: () => {} }`,
        `  if (path === '/sales/orders') return { data: ORDERS, loading: false, error: null, reload: () => {} }`,
        `  return { data: null, loading: false, error: null, reload: () => {} }`,
        `}`,
        `export function useDebounced(value) { return value }`,
      ].join('\n'))
      const entryFile = path.join(ssrDir, 'entry.jsx')
      fs.writeFileSync(entryFile, [
        `import React from 'react'`,
        `import { renderToStaticMarkup } from 'react-dom/server'`,
        `import { ErpContext } from '${clientDir}/hooks.js'`,
        `import RndProjectsPage from '${clientDir}/pages/production/rnd-projects.jsx'`,
        `import RndProjectTemplatesPage from '${clientDir}/pages/production/rnd-project-templates.jsx'`,
        'const DETAIL_ID = ' + Number(chainProjectId),
        `const context = {`,
        `  bootstrap: { company: {}, periods: [], currentPeriod: '2026-12' },`,
        `  refreshBootstrap: () => {}, refreshTick: 0, page: 'rnd-projects', pageInfo: {},`,
        `  navigate: () => {}, currentPeriod: '2026-12', setCurrentPeriod: () => {},`,
        `  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },`,
        `  role: 'admin', permissions: ['business.write'], can: () => true,`,
        `  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},`,
        `}`,
        `export function renderProjects() {`,
        `  return renderToStaticMarkup(<ErpContext.Provider value={context}><RndProjectsPage /></ErpContext.Provider>)`,
        `}`,
        `export function renderTemplates() {`,
        `  return renderToStaticMarkup(<ErpContext.Provider value={context}><RndProjectTemplatesPage /></ErpContext.Provider>)`,
        `}`,
        `export function renderFlow() {`,
        `  return renderToStaticMarkup(<ErpContext.Provider value={context}><RndProjectsPage initialDetailId={DETAIL_ID} initialDetailTab={'flow'} /></ErpContext.Provider>)`,
        `}`,
      ].join('\n'))
      const ssrFile = path.join(ssrDir, 'bundle.cjs')
      const installGlobals = () => {
        const localStore = new Map()
        const sessionStore = new Map()
        global.window = {
          __ERP_CONTEXT__: { page: 'rnd-projects', user: '张慧', org: '默认组织' },
          localStorage: { getItem: (key) => (localStore.has(key) ? localStore.get(key) : null), setItem: (key, value) => { localStore.set(key, String(value)) }, removeItem: (key) => { localStore.delete(key) } },
          sessionStorage: { getItem: (key) => (sessionStore.has(key) ? sessionStore.get(key) : null), setItem: (key, value) => { sessionStore.set(key, String(value)) }, removeItem: (key) => { sessionStore.delete(key) } },
          addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
        }
        global.document = {
          addEventListener: () => {}, removeEventListener: () => {}, querySelector: () => null,
          createElement: () => ({ style: {}, setAttribute: () => {}, select: () => {}, click: () => {} }),
          documentElement: { appendChild: () => {}, removeChild: () => {} }, body: {},
        }
        return { localStore, sessionStore }
      }
      installGlobals()
      let ssrError = ''
      let ssrProjects = ''
      let ssrTemplates = ''
      let ssrFlow = ''
      try {
        await bundler.build({
          entryPoints: [entryFile], bundle: true, outfile: ssrFile, platform: 'node', format: 'cjs',
          jsx: 'automatic', nodePaths: [path.join(REPO, 'node_modules')], logLevel: 'silent',
          plugins: [{
            name: 'mock-rnd-hooks',
            setup(build) {
              build.onResolve({ filter: /\/hooks\.js$/ }, (args) => {
                const importer = String(args.importer || '')
                if (importer.endsWith('rnd-projects.jsx') || importer.endsWith('rnd-project-templates.jsx')) {
                  return { path: mockHooksFile }
                }
                return null
              })
            },
          }],
        })
        const mod = createRequire(path.join(REPO, 'package.json'))(ssrFile)
        ssrProjects = String(mod.renderProjects())
        ssrTemplates = String(mod.renderTemplates())
        ssrFlow = String(mod.renderFlow())
      } catch (error) { ssrError = String(error && error.stack ? error.stack : error) }
      const listRows = projectListFixture && Array.isArray(projectListFixture.rows) ? projectListFixture.rows : []
      const listRow = listRows.find((row) => row.sales_order_number) || listRows[0] || null
      const listTokens = ['研发项目', '新建项目', '进行中项目', '逾期项目', '本月里程碑', '完成率', '来源', '导出 CSV']
      if (listRow) {
        listTokens.push(listRow.number)
        listTokens.push(listRow.name)
        if (listRow.sales_order_number) listTokens.push(listRow.sales_order_number)
      }
      expect('项目列表页可服务端渲染并输出 KPI 与来源列',
        ssrError === '' && listTokens.every((token) => ssrProjects.includes(token)),
        ssrError ? ssrError.slice(0, 600) : 'HTML ' + ssrProjects.length + ' 字符')
      const templateRows = templateListFixture && Array.isArray(templateListFixture.rows) ? templateListFixture.rows : []
      const templateRow = templateRows[0] || null
      const templateTokens = ['研发项目模板', '新建模板', '启用模板', '任务条目', '里程碑条目', '模板用于创建研发项目']
      if (templateRow) {
        templateTokens.push(templateRow.code)
        templateTokens.push(templateRow.name)
      }
      expect('模板设置页可服务端渲染并输出模板统计',
        ssrError === '' && templateTokens.every((token) => ssrTemplates.includes(token)),
        ssrError ? ssrError.slice(0, 600) : 'HTML ' + ssrTemplates.length + ' 字符')
      const flowTokens = ['来源与流程', '来源销售订单', '单据流程链路', '流程阶段', '源订单金额', '关联工单',
        '销售订单', '研发项目', 'BOM / 图文档 / 变更', '生产工单', '销售出库', '销售发票', '查看销售订单']
      if (detailFixture && detailFixture.row && detailFixture.row.sales_order_number) {
        flowTokens.push(detailFixture.row.sales_order_number)
      }
      expect('项目详情「来源与流程」页签可服务端渲染链路节点',
        ssrError === '' && flowTokens.every((token) => ssrFlow.includes(token)),
        ssrError ? ssrError.slice(0, 600) : 'HTML ' + ssrFlow.length + ' 字符')
    }
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve))
    try { store.close() } catch { /* 已关闭 */ }
    try { if (storeEmpty) storeEmpty.close() } catch { /* 已关闭 */ }
    try { if (storeOld) storeOld.close() } catch { /* 已关闭 */ }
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
  process.exitCode = 1
}).finally(() => {
  for (const dir of [HOME, HOME_EMPTY, HOME_OLD]) {
    try { fs.rmSync(dir, { recursive: true, force: true }) } catch { /* 清理失败不覆盖原始错误 */ }
  }
})

