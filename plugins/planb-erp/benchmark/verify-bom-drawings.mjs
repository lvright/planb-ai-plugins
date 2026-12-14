#!/usr/bin/env node
/**
 * BOM 树状展示 / 图纸绑定 / 工程变更图纸验收。
 *
 * 覆盖五块：
 * 1) 源码断言：BOM 用料保存与读取的图纸字段、多级树图纸回填、快照 / 回滚保留 document_id、
 *    ECN 图文档变更校验与文件版本、页面图纸选择 / 树状展开 / 打印入口均已接线；
 * 2) 临时账套与回环接口：BOM 用料行绑定图纸的保存校验（非图纸 / 已作废 / 不存在拒绝）、
 *    详情与多级结构树返回图纸编号 / 版本 / 文件名 / 来源 BOM 版本、BOM 级关联图纸；
 * 3) 版本快照与回滚：快照 JSON 带 document_id、清空绑定后回滚恢复、图纸被删除时回滚降级为未绑定；
 * 4) ECN 图纸变更：登记 → 提交 → 批准 → 应用后图文档版本 / 状态更新、文件版本追加；
 *    原版本不一致 / 版本降级 / 已作废图纸拒绝应用；BOM 版本变更仍正常应用；
 * 5) 页面 SSR 冒烟：BOM 管理页与工程变更页可服务端渲染，文件版本变更联动可见。
 *
 * 只使用临时目录与本地回环服务，不触碰本机账套，不访问外部网络；不生成插件构建产物。
 */
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..')
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-bom-drawings-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const HOST_DIR = path.join(PLUGIN, 'host')
const ERP_DIR = path.join(PLUGIN, 'client', 'erp')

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

function readSource(file) {
  return fs.readFileSync(file, 'utf8')
}

function todayText() {
  const now = new Date()
  const two = (value) => String(value).padStart(2, '0')
  return now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate())
}

async function main() {
  console.log('planb-erp BOM 树状 / 图纸绑定 / 工程变更图纸验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const productionSource = readSource(path.join(HOST_DIR, 'services', 'production.js'))
  const bomsSource = readSource(path.join(HOST_DIR, 'services', 'boms.js'))
  const changesSource = readSource(path.join(HOST_DIR, 'services', 'engineering-changes.js'))
  const routesSource = readSource(path.join(HOST_DIR, 'api', 'routes-production.js'))
  const bomsPageSource = readSource(path.join(ERP_DIR, 'pages', 'production', 'boms.jsx'))
  const changesPageSource = readSource(path.join(ERP_DIR, 'pages', 'production', 'engineering-changes.jsx'))

  console.log('\n[1] 源码断言：图纸字段、树回填、快照回滚与 ECN 图纸变更')
  for (const marker of ['lineDocumentOf', "doc_type) !== 'drawing'", "'obsolete'", 'LINE_DOCUMENT_SELECT',
    'bomDocumentListOf', 'bomTreeWithDocuments', 'attachTreeNodeDocuments', 'source_bom_version', 'document_summary']) {
    expect('production.js 含 ' + marker, productionSource.includes(marker))
  }
  expect('production.js 树节点回填图纸编号 / 名称 / 版本 / 文件名',
    /document_code/.test(productionSource) && /document_name/.test(productionSource) &&
    /document_version/.test(productionSource) && /document_file_name/.test(productionSource))
  expect('boms.js 快照明细带 document_id', /l\.document_id/.test(bomsSource) && /document_id: line\.document_id/.test(bomsSource))
  expect('boms.js 回滚恢复并写入 document_id',
    /line\.document_id/.test(bomsSource) && /documentBound/.test(bomsSource) && /document_id\b/.test(bomsSource))
  expect('routes-production.js 结构树改走带图纸的包装函数', routesSource.includes('bomTreeWithDocuments') &&
    /'\/production\/boms\/:id\/tree'/.test(routesSource))
  for (const marker of ['prepareDocumentChange', 'versionRankOf', 'appendDocumentFileVersion', 'fileVersionNumberOf',
    'document_files', 'plm_document_versions', '只允许版本升级', '当前版本已变为']) {
    expect('engineering-changes.js 含 ' + marker, changesSource.includes(marker))
  }
  for (const marker of ['/plm/documents', 'DrawingPreviewModal', 'DrawingBadge', 'DocumentLineSelect',
    '展开全部', '收起全部', '展开到层数', 'source_bom_version', '图纸未绑定', 'BOM 级关联图纸']) {
    expect('boms.jsx 含 ' + marker, bomsPageSource.includes(marker))
  }
  for (const marker of ['图纸变更前后', '打印变更单', 'versionArrow', 'file_version', '图纸文件', '变更前版本', '变更后版本']) {
    expect('engineering-changes.jsx 含 ' + marker, changesPageSource.includes(marker))
  }
  expect('boms.jsx 用料保存提交 document_id 且编辑回填', /document_id: line\.document_id/.test(bomsPageSource) &&
    /document_id: line\.document_id \? String/.test(bomsPageSource))
  expect('engineering-changes.jsx 保存校验版本格式', /VERSION_PATTERN\.test/.test(changesPageSource))

  console.log('\n[2] 临时账套与服务启动')
  const { ErpStore } = await import(path.join(PLUGIN, 'host', 'db', 'store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()
  const one = (sql, params = []) => db.prepare(sql).get(...params) || null
  const all = (sql, params = []) => db.prepare(sql).all(...params)
  const run = (sql, params = []) => db.prepare(sql).run(...params)

  const schemaVersion = one("SELECT value FROM app_meta WHERE key = 'schema_version'")
  expect('账套 schema 已初始化', Boolean(schemaVersion && Number(schemaVersion.value) >= 32), schemaVersion ? 'v' + schemaVersion.value : '')
  expect('bom_lines 表已补 document_id 列', all('SELECT name FROM pragma_table_info(?)', ['bom_lines']).some((row) => row.name === 'document_id'))
  expect('plm_documents 表已有 bom_id / material_id 关联列',
    ['bom_id', 'material_id', 'version', 'status'].every((name) =>
      all('SELECT name FROM pragma_table_info(?)', ['plm_documents']).some((row) => row.name === name)))
  expect('plm_document_versions 文件版本表存在', Boolean(one("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'plm_document_versions'")))
  // 本轮不让工程变更审批流挡住状态机，直接走提交 / 批准 / 应用
  run("UPDATE approval_flows SET enabled = 0, ai_precheck = 0 WHERE doc_type = 'engineering_change'")

  const admin = one("SELECT * FROM users WHERE role = 'admin' AND status = 'active' ORDER BY id LIMIT 1")
  expect('账套存在管理员账号', Boolean(admin))
  store.setCurrentUser(Number(admin.id))

  const { apply } = await import(path.join(PLUGIN, 'host', 'index.js'))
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
  const cleanup = apply(ctx, {})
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
  const ping = await call('GET', '/erp/api/ping')
  expect('回环服务可用', ping.status === 200 && ping.data && ping.data.ok === true, ping.data && ping.data.error)

  console.log('\n[3] 图纸与 BOM 夹具')
  const pngBytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 7)])
  const multiLevelBom = one("SELECT b.* FROM boms b WHERE EXISTS (SELECT 1 FROM bom_lines l JOIN boms c ON c.material_id = l.material_id AND c.status = 'active' WHERE l.bom_id = b.id) ORDER BY b.id LIMIT 1")
  const bom = multiLevelBom || one('SELECT * FROM boms ORDER BY id LIMIT 1')
  expect('存在可用于多级展开的 BOM', Boolean(bom), bom ? bom.code : '')
  const detailBefore = await call('GET', '/erp/api/production/boms/' + bom.id)
  expect('BOM 详情接口可用', detailBefore.status === 200 && detailBefore.data.ok && Array.isArray(detailBefore.data.lines) &&
    detailBefore.data.lines.length > 0, detailBefore.data && detailBefore.data.error)
  expect('BOM 详情返回 BOM 级图纸列表与图纸汇总',
    Array.isArray(detailBefore.data.documents) && Boolean(detailBefore.data.document_summary) &&
    typeof detailBefore.data.document_summary.line_bound === 'number')
  const bomLines = detailBefore.data.lines
  const product = bomLines.length
    ? (one('SELECT * FROM materials WHERE id = ?', [Number(detailBefore.data.row.material_id)]) || {})
    : {}
  const child = one('SELECT * FROM materials WHERE id = ?', [Number(bomLines[0].material_id)])

  const drawingWithFile = await call('POST', '/erp/api/plm/documents', {
    name: '子件机加工图纸',
    code: 'WB-BD-0001',
    material_id: Number(child.id),
    doc_type: 'drawing',
    version: 'A',
    file_name: 'child-drawing.png',
    file_type: 'image/png',
    file_size: pngBytes.length,
    file_data: pngBytes.toString('base64'),
  })
  const docA = drawingWithFile.data && drawingWithFile.data.row ? drawingWithFile.data.row : null
  expect('新建带附件的子件图纸', drawingWithFile.status === 200 && Boolean(docA) && docA.has_file === true &&
    docA.file_type === 'image/png', drawingWithFile.data && drawingWithFile.data.error)
  const releasedA = await call('POST', '/erp/api/plm/documents/' + docA.id + '/release', {})
  expect('子件图纸发布', releasedA.data && releasedA.data.ok && releasedA.data.row.status === 'released')
  const drawingPlain = await call('POST', '/erp/api/plm/documents', {
    name: '子件尺寸简图', code: 'WB-BD-0002', material_id: Number(child.id), doc_type: 'drawing', version: 'A',
  })
  const docPlain = drawingPlain.data && drawingPlain.data.row ? drawingPlain.data.row : null
  const specDoc = await call('POST', '/erp/api/plm/documents', {
    name: '子件检验规范', code: 'WB-BD-0003', material_id: Number(child.id), doc_type: 'specification',
  })
  const obsoleteDoc = await call('POST', '/erp/api/plm/documents', {
    name: '旧版子件图纸', code: 'WB-BD-0004', material_id: Number(child.id), doc_type: 'drawing', version: 'A',
  })
  const obsoleteRow = obsoleteDoc.data && obsoleteDoc.data.row ? obsoleteDoc.data.row : null
  await call('POST', '/erp/api/plm/documents/' + obsoleteRow.id + '/release', {})
  const obsoleteSet = await call('POST', '/erp/api/plm/documents/' + obsoleteRow.id + '/obsolete', {})
  expect('作废图纸夹具就绪', obsoleteSet.data && obsoleteSet.data.ok && obsoleteSet.data.row.status === 'obsolete')
  const bomDoc = await call('POST', '/erp/api/plm/documents', {
    name: 'BOM 总装配图', code: 'WB-BD-0005', bom_id: bom.id, material_id: Number(product.id || bom.material_id),
    doc_type: 'drawing', version: 'A',
  })
  const docBom = bomDoc.data && bomDoc.data.row ? bomDoc.data.row : null
  expect('新建 BOM 级装配图纸', Boolean(docBom) && Number(docBom.bom_id) === Number(bom.id), bomDoc.data && bomDoc.data.error)

  const bomPayload = (lines) => ({
    id: bom.id,
    material_id: Number(detailBefore.data.row.material_id),
    name: detailBefore.data.row.name,
    version: detailBefore.data.row.version,
    qty: detailBefore.data.row.qty,
    status: detailBefore.data.row.status,
    effective_from: detailBefore.data.row.effective_from || '',
    effective_to: detailBefore.data.row.effective_to || '',
    remark: detailBefore.data.row.remark || '',
    lines: lines.map((line) => ({
      material_id: Number(line.material_id),
      qty: Number(line.qty),
      scrap_rate: Number(line.scrap_rate) || 0,
      unit_cost: Number(line.unit_cost) || 0,
      operation_seq: Number(line.operation_seq) || 0,
      document_id: line.document_id ? Number(line.document_id) : null,
    })),
  })
  const bindLines = bomLines.map((line, index) => ({ ...line, document_id: index === 0 ? docA.id : null }))
  const saved = await call('POST', '/erp/api/production/boms', bomPayload(bindLines))
  expect('BOM 用料行保存图纸成功', saved.status === 200 && saved.data.ok, saved.data && saved.data.error)
  const savedLine = saved.data && Array.isArray(saved.data.lines) ? saved.data.lines[0] : null
  expect('保存结果回传图纸编号 / 版本 / 文件信息',
    Boolean(savedLine) && Number(savedLine.document_id) === Number(docA.id) &&
    savedLine.document_code === 'WB-BD-0001' && savedLine.document_version === 'A' &&
    savedLine.document_file_name === 'child-drawing.png' && savedLine.document_has_file === true &&
    savedLine.document_status === 'released',
  savedLine ? JSON.stringify(savedLine) : '')

  const specLine = bomLines.map((line, index) => ({ ...line, document_id: index === 0 ? specDoc.data.row.id : null }))
  const specSaved = await call('POST', '/erp/api/production/boms', bomPayload(specLine))
  expect('非图纸类型文档绑定被拒绝', specSaved.status === 400 && /只能绑定图纸类型/.test(specSaved.data.error), specSaved.data && specSaved.data.error)
  const obsoleteSaved = await call('POST', '/erp/api/production/boms', bomPayload(
    bomLines.map((line, index) => ({ ...line, document_id: index === 0 ? obsoleteRow.id : null }))))
  expect('已作废图纸绑定被拒绝', obsoleteSaved.status === 400 && /已作废/.test(obsoleteSaved.data.error), obsoleteSaved.data && obsoleteSaved.data.error)
  const missingSaved = await call('POST', '/erp/api/production/boms', bomPayload(
    bomLines.map((line, index) => ({ ...line, document_id: index === 0 ? 999999 : null }))))
  expect('不存在图纸绑定被拒绝', missingSaved.status === 400 && /图纸不存在/.test(missingSaved.data.error), missingSaved.data && missingSaved.data.error)

  console.log('\n[4] BOM 详情 / 多级结构树的图纸字段')
  const detailBound = await call('GET', '/erp/api/production/boms/' + bom.id)
  const boundLine = detailBound.data.lines[0]
  expect('BOM 详情用料行带图纸编号 / 版本 / 文件名', Number(boundLine.document_id) === Number(docA.id) &&
    boundLine.document_code === 'WB-BD-0001' && boundLine.document_version === 'A' &&
    boundLine.document_file_name === 'child-drawing.png', JSON.stringify(boundLine))
  expect('BOM 详情返回 BOM 级关联图纸', detailBound.data.documents.some((row) => Number(row.id) === Number(docBom.id)))
  expect('BOM 图纸汇总统计已绑定 / 未绑定行', detailBound.data.document_summary.line_bound >= 1 &&
    detailBound.data.document_summary.line_missing === detailBound.data.lines.length - detailBound.data.document_summary.line_bound)

  const tree = await call('GET', '/erp/api/production/boms/' + bom.id + '/tree?depth=5')
  expect('多级结构树接口可用', tree.status === 200 && tree.data.ok && Array.isArray(tree.data.children), tree.data && tree.data.error)
  const firstNode = tree.data.children && tree.data.children[0]
  expect('树节点返回图谱字段（document_id / code / name / version / file_name）', Boolean(firstNode) &&
    Number(firstNode.document_id) === Number(docA.id) && firstNode.document_code === 'WB-BD-0001' &&
    firstNode.document_name === '子件机加工图纸' && firstNode.document_version === 'A' &&
    firstNode.document_file_name === 'child-drawing.png' && firstNode.document_has_file === true,
  firstNode ? JSON.stringify(firstNode) : '')
  expect('树节点返回来源 BOM 版本', Boolean(firstNode) && firstNode.source_bom_id === Number(bom.id) &&
    firstNode.source_bom_code === bom.code && firstNode.source_bom_version === detailBound.data.row.version,
  firstNode ? firstNode.source_bom_code + ' v' + firstNode.source_bom_version : '')
  expect('结构树返回图纸与节点汇总', tree.data.document_summary.nodes >= 1 &&
    tree.data.document_summary.with_document >= 1 &&
    tree.data.document_summary.nodes === tree.data.document_summary.with_document + tree.data.document_summary.without_document &&
    tree.data.document_summary.bom_documents >= 1)
  expect('结构树返回 BOM 级图纸', Array.isArray(tree.data.documents) && tree.data.documents.some((row) => Number(row.id) === Number(docBom.id)))
  expect('未绑定图纸的节点字段为空', tree.data.children.length > 1 && tree.data.children[1].document_id === null &&
    tree.data.children[1].source_bom_version === detailBound.data.row.version)

  console.log('\n[5] 版本快照与回滚保留 document_id')
  const versions = await call('GET', '/erp/api/production/boms/' + bom.id + '/versions')
  expect('版本列表接口可用', versions.status === 200 && versions.data.ok && Array.isArray(versions.data.rows), versions.data && versions.data.error)
  const currentVersion = versions.data.rows[0]
  const snapshotRow = one('SELECT snapshot_json FROM bom_versions WHERE id = ?', [Number(currentVersion.id)])
  const snapshot = JSON.parse(snapshotRow.snapshot_json)
  expect('BOM 版本快照保留用料行 document_id', snapshot.lines[0].document_id === Number(docA.id), JSON.stringify(snapshot.lines[0]))
  const cleared = await call('POST', '/erp/api/production/boms', bomPayload(bomLines.map((line) => ({ ...line, document_id: null }))))
  expect('清空图纸绑定保存成功', cleared.data && cleared.data.ok && cleared.data.lines[0].document_id === null)
  const rollback = await call('POST', '/erp/api/production/boms/' + bom.id + '/versions/' + currentVersion.id + '/rollback', {})
  expect('回滚到带图纸快照成功', rollback.status === 200 && rollback.data.ok, rollback.data && rollback.data.error)
  const restoredLine = rollback.data.lines && rollback.data.lines[0]
  expect('回滚恢复用料行 document_id', Number(restoredLine.document_id) === Number(docA.id), restoredLine ? String(restoredLine.document_id) : '')

  // 图纸被删除时回滚降级为未绑定：历史快照不应阻塞 BOM 回滚
  const draftDoc = await call('POST', '/erp/api/plm/documents', {
    name: '临时草稿图纸', code: 'WB-BD-0006', material_id: Number(child.id), doc_type: 'drawing', version: 'A',
  })
  const draftDocRow = draftDoc.data && draftDoc.data.row ? draftDoc.data.row : null
  const draftBound = await call('POST', '/erp/api/production/boms', bomPayload(
    bomLines.map((line, index) => ({ ...line, document_id: index === 0 ? draftDocRow.id : null }))))
  expect('临时草稿图纸绑定成功', draftBound.data && draftBound.data.ok)
  const draftVersions = await call('GET', '/erp/api/production/boms/' + bom.id + '/versions')
  const draftSnapshot = draftVersions.data.rows[0]
  const draftRemoved = await call('DELETE', '/erp/api/plm/documents/' + draftDocRow.id)
  expect('草稿图纸删除成功', draftRemoved.data && draftRemoved.data.ok)
  const degradedRollback = await call('POST', '/erp/api/production/boms/' + bom.id + '/versions/' + draftSnapshot.id + '/rollback', {})
  expect('图纸删除后回滚成功并降级为未绑定', degradedRollback.status === 200 && degradedRollback.data.ok &&
    degradedRollback.data.lines[0].document_id === null, degradedRollback.data && degradedRollback.data.error)
  await call('POST', '/erp/api/production/boms', bomPayload(bindLines))

  console.log('\n[6] ECN 图纸变更：登记 / 版本校验 / 文件版本 / 状态')
  const ecnDoc = await call('POST', '/erp/api/plm/documents', {
    name: 'ECN 图纸变更夹具',
    code: 'WB-BD-0007',
    material_id: Number(child.id),
    doc_type: 'drawing',
    version: 'A',
    file_name: 'ecn-drawing.png',
    file_type: 'image/png',
    file_size: pngBytes.length,
    file_data: pngBytes.toString('base64'),
  })
  const ecnDocRow = ecnDoc.data && ecnDoc.data.row ? ecnDoc.data.row : null
  await call('POST', '/erp/api/plm/documents/' + ecnDocRow.id + '/release', {})
  const ecnCreate = await call('POST', '/erp/api/engineering/changes', {
    title: '验收：子件图纸尺寸变更',
    type: 'ECN',
    effective_date: todayText(),
    items: [{
      item_type: 'document',
      item_id: Number(ecnDocRow.id),
      old_version: 'A',
      new_version: 'B',
      change_note: '子件安装孔距由 60 调整为 65',
    }],
  })
  const ecn = ecnCreate.data && ecnCreate.data.row ? ecnCreate.data.row : null
  expect('ECN 图纸变更登记成功', ecnCreate.status === 200 && Boolean(ecn) && ecn.status === 'draft', ecnCreate.data && ecnCreate.data.error)
  const ecnDetail = await call('GET', '/erp/api/engineering/changes/' + ecn.id)
  const ecnItem = ecnDetail.data.items[0]
  expect('变更明细带图纸文件 / 文件版本字段', ecnItem.item_type === 'document' && ecnItem.old_version === 'A' &&
    ecnItem.new_version === 'B' && ecnItem.file_name === 'ecn-drawing.png' && ecnItem.has_file === true &&
    Number(ecnItem.file_version) === 1 && ecnItem.current_version === 'A', JSON.stringify(ecnItem))
  await call('POST', '/erp/api/engineering/changes/' + ecn.id + '/submit', {})
  const ecnApproved = await call('POST', '/erp/api/engineering/changes/' + ecn.id + '/approve', { comment: '图纸变更评审通过' })
  expect('ECN 图纸变更审批通过', ecnApproved.data && ecnApproved.data.ok && ecnApproved.data.row.status === 'approved')
  const ecnApplied = await call('POST', '/erp/api/engineering/changes/' + ecn.id + '/apply', {})
  expect('ECN 图纸变更应用成功', ecnApplied.status === 200 && ecnApplied.data.ok && ecnApplied.data.row.status === 'applied' &&
    ecnApplied.data.applied.documents === 1 && ecnApplied.data.applied.document_files === 1,
  JSON.stringify(ecnApplied.data && ecnApplied.data.applied))
  const docAfter = await call('GET', '/erp/api/plm/documents/' + ecnDocRow.id)
  expect('应用后图文档版本更新为目标版本并置为已发布', docAfter.data.row.version === 'B' && docAfter.data.row.status === 'released')
  const fileVersions = await call('GET', '/erp/api/plm/documents/' + ecnDocRow.id + '/versions')
  expect('应用后追加文件版本快照', fileVersions.data.rows.length === 2 &&
    fileVersions.data.rows[0].version === 'B' && fileVersions.data.rows[0].change_note.includes('工程变更'),
  fileVersions.data.rows.map((row) => row.version + ':' + row.change_note).join(' | '))
  const appliedDetail = await call('GET', '/erp/api/engineering/changes/' + ecn.id)
  expect('详情回显图纸变更前后（当前版本 = 目标版本）', appliedDetail.data.items[0].current_version === 'B' &&
    appliedDetail.data.items[0].applied_at !== '')

  // ECN 应用后的版本要能通过 BOM 树读到：把首行改绑到刚升级的图纸，树节点应显示新版本 B
  const bindAfterEcn = await call('POST', '/erp/api/production/boms', bomPayload(
    bomLines.map((line, index) => ({ ...line, document_id: index === 0 ? ecnDocRow.id : null }))))
  expect('ECN 应用后重绑图纸保存成功', bindAfterEcn.data && bindAfterEcn.data.ok, bindAfterEcn.data && bindAfterEcn.data.error)
  const treeAfter = await call('GET', '/erp/api/production/boms/' + bom.id + '/tree?depth=5')
  expect('图纸版本变更联动到 BOM 结构树节点', Number(treeAfter.data.children[0].document_id) === Number(ecnDocRow.id) &&
    treeAfter.data.children[0].document_code === 'WB-BD-0007' && treeAfter.data.children[0].document_version === 'B')

  async function createEcn(items) {
    return call('POST', '/erp/api/engineering/changes', {
      title: '验收：图纸变更冲突用例', type: 'ECN', effective_date: todayText(), items,
    })
  }
  async function driveToApply(created) {
    const id = created.data.row.id
    await call('POST', '/erp/api/engineering/changes/' + id + '/submit', {})
    await call('POST', '/erp/api/engineering/changes/' + id + '/approve', { comment: '同意' })
    return call('POST', '/erp/api/engineering/changes/' + id + '/apply', {})
  }
  // 无附件图纸：版本 / 状态照常更新，但不追加文件版本快照
  const plainEcn = await createEcn([{
    item_type: 'document', item_id: Number(docPlain.id), old_version: 'A', new_version: 'B', change_note: '无附件图纸版本变更',
  }])
  const plainApplied = await driveToApply(plainEcn)
  expect('无附件图纸变更应用成功且不追加文件版本', plainApplied.status === 200 && plainApplied.data.ok &&
    plainApplied.data.applied.documents === 1 && plainApplied.data.applied.document_files === 0,
  plainApplied.data && JSON.stringify(plainApplied.data.applied))
  const plainDocAfter = await call('GET', '/erp/api/plm/documents/' + docPlain.id)
  expect('无附件图纸版本更新并置为已发布', plainDocAfter.data.row.version === 'B' && plainDocAfter.data.row.status === 'released')
  const plainVersions = await call('GET', '/erp/api/plm/documents/' + docPlain.id + '/versions')
  expect('无附件图纸没有文件版本快照', Array.isArray(plainVersions.data.rows) && plainVersions.data.rows.length === 0)

  const conflict = await createEcn([{ item_type: 'document', item_id: Number(ecnDocRow.id), old_version: 'A', new_version: 'C', change_note: '过期登记' }])
  const conflictApplied = await driveToApply(conflict)
  expect('应用时原版本与当前版本不一致被拒绝', conflictApplied.status === 400 && /不一致/.test(conflictApplied.data.error), conflictApplied.data && conflictApplied.data.error)
  const downgrade = await createEcn([{ item_type: 'document', item_id: Number(ecnDocRow.id), old_version: 'B', new_version: 'A', change_note: '回退版本' }])
  const downgradeApplied = await driveToApply(downgrade)
  expect('应用时版本降级被拒绝', downgradeApplied.status === 400 && /只允许版本升级/.test(downgradeApplied.data.error), downgradeApplied.data && downgradeApplied.data.error)
  const obsoleteTarget = await call('POST', '/erp/api/plm/documents', {
    name: '待作废图纸', code: 'WB-BD-0008', material_id: Number(child.id), doc_type: 'drawing', version: 'A',
  })
  const obsoleteTargetRow = obsoleteTarget.data.row
  await call('POST', '/erp/api/plm/documents/' + obsoleteTargetRow.id + '/release', {})
  const obsoleteEcn = await createEcn([{ item_type: 'document', item_id: Number(obsoleteTargetRow.id), old_version: 'A', new_version: 'B', change_note: '作废后应用' }])
  await call('POST', '/erp/api/plm/documents/' + obsoleteTargetRow.id + '/obsolete', {})
  const obsoleteApplied = await driveToApply(obsoleteEcn)
  expect('应用已作废图纸被拒绝', obsoleteApplied.status === 400 && /已作废/.test(obsoleteApplied.data.error), obsoleteApplied.data && obsoleteApplied.data.error)

  const bomEcn = await call('POST', '/erp/api/engineering/changes', {
    title: '验收：BOM 版本变更回归',
    type: 'ECN',
    effective_date: todayText(),
    items: [{ item_type: 'bom', item_id: Number(bom.id), old_version: detailBound.data.row.version, new_version: 'ZZ', change_note: 'BOM 版本升级回归' }],
  })
  const bomApplied = await driveToApply(bomEcn)
  expect('BOM 变更仍可正常应用（回归）', bomApplied.status === 200 && bomApplied.data.ok &&
    bomApplied.data.applied.boms === 1 && bomApplied.data.row.status === 'applied', bomApplied.data && bomApplied.data.error)

  console.log('\n[7] 页面 SSR 冒烟')
  const { build } = await import('esbuild')
  const ssrDir = path.join(HOME, 'ssr')
  fs.mkdirSync(ssrDir, { recursive: true })
  const ssrEntry = path.join(ssrDir, 'entry.jsx')
  const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
  fs.writeFileSync(ssrEntry, `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import BomsPage from '${clientDir}/pages/production/boms.jsx'
import EngineeringChangesPage from '${clientDir}/pages/production/engineering-changes.jsx'
const context = {
  bootstrap: { company: {}, periods: [], currentPeriod: '2026-12' },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'boms', pageInfo: {}, navigate: () => {},
  currentPeriod: '2026-12', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write', 'system.manage'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
const render = (element) => renderToStaticMarkup(<ErpContext.Provider value={context}>{element}</ErpContext.Provider>)
export function renderAll() {
  return { boms: render(<BomsPage />), changes: render(<EngineeringChangesPage />) }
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
    __ERP_CONTEXT__: { page: 'boms', user: '张慧', org: '默认组织' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
  }
  global.document = {
    addEventListener: () => {}, removeEventListener: () => {},
    body: {}, documentElement: {}, head: {}, createElement: () => ({}),
  }
  const ssr = await import(path.join(ssrDir, 'bundle.cjs') + '?t=' + Date.now())
  const rendered = ssr.renderAll()
  expect('BOM 管理页可服务端渲染', rendered.boms.includes('BOM 管理') && rendered.boms.includes('新建 BOM') &&
    rendered.boms.includes('多级结构'), String(rendered.boms.length))
  expect('工程变更页可服务端渲染', rendered.changes.includes('工程变更') && rendered.changes.includes('新建变更') &&
    rendered.changes.includes('已应用'), String(rendered.changes.length))

  cleanup()
  store.close()
  server.close()
  console.log('\n验收结果：通过 ' + passed + ' 项，失败 ' + failed + ' 项')
  if (failed) {
    console.log('失败项：')
    for (const item of failures) console.log('  - ' + item)
    process.exitCode = 1
  }
  fs.rmSync(HOME, { recursive: true, force: true })
}

main().catch((error) => {
  console.error('验收异常终止：' + (error && error.stack ? error.stack : error))
  process.exitCode = 1
})
