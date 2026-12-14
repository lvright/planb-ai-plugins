#!/usr/bin/env node
/**
 * planb-erp 图文档文件版本历史与物料 / BOM 关联验收。
 *
 * 覆盖：新建附件写入 v1 快照、附件替换与版本变化追加版本、同一文件同版本去重、
 * 旧账套首次读取版本列表回填且幂等、历史版本下载、草稿恢复（文件 + 文档版本 + 文件名）、
 * 非草稿恢复拒绝、BOM 关联校验与列表 / 详情回显、列表与版本列表不泄露 base64、
 * 审计留痕、出纳只读与写权限 403，以及图文档页面版本历史抽屉的静态检查与 JSX 构建。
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
const REPO = path.resolve(PLUGIN, '..', '..', '..')
const HOME = path.join(os.tmpdir(), 'planb-erp-plm-versions-' + process.pid)
const PLUGIN_DIR = path.join(HOME, 'plugins', 'planb-erp')
const PAGE_FILE = path.join('client', 'erp', 'pages', 'production', 'plm-documents.jsx')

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

/** 统一附件报文：显式带大小便于服务端发现传输截断。 */
function attachmentPayload(bytes, fileName, mime) {
  return { file_name: fileName, file_type: mime, file_size: bytes.length, file_data: bytes.toString('base64') }
}

function countOf(db, sql, params = []) {
  const row = db.prepare(sql).get(...params)
  return row ? Number(Object.values(row)[0]) || 0 : 0
}

async function main() {
  console.log('planb-erp 图文档文件版本与 BOM 关联验收开始')
  console.log('临时目录：' + HOME)
  fs.rmSync(HOME, { recursive: true, force: true })
  fs.mkdirSync(PLUGIN_DIR, { recursive: true })

  const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'))
  expect('插件清单', manifest.id === 'planb-erp' && Boolean(manifest.host) && Boolean(manifest.client))
  for (const file of ['host/services/plm.js', 'host/api/routes-plm.js', PAGE_FILE]) {
    expect('文件存在：' + file, fs.existsSync(path.join(PLUGIN, file)))
  }

  const { ErpStore } = await import(path.join(PLUGIN, 'host/db/store.js'))
  const logger = { info: () => {}, warn: () => {}, error: () => {} }
  const store = new ErpStore({ pluginDir: PLUGIN_DIR, config: {}, logger })
  store.open()
  const db = store.requireDb()

  let server = null
  try {
    // 数据表与列：版本表由 schema 建好，bom_id 由 APPENDED_COLUMNS 补列
    const versionColumns = db.prepare('SELECT name FROM pragma_table_info(?)').all('plm_document_versions').map((row) => row.name)
    expect('版本表 plm_document_versions 已建立', versionColumns.length > 0)
    expect('版本表包含快照字段', ['document_id', 'version', 'file_name', 'file_type', 'file_size', 'file_data',
      'change_note', 'created_by', 'created_at'].every((name) => versionColumns.includes(name)),
    versionColumns.join(','))
    const documentColumns = db.prepare('SELECT name FROM pragma_table_info(?)').all('plm_documents').map((row) => row.name)
    expect('图文档已补 bom_id 列', documentColumns.includes('bom_id'), documentColumns.join(','))

    // 版本路由：列表 / 历史文件 / 恢复三条，供回环接口与页面调用
    const routeModule = await import(path.join(PLUGIN, 'host/api/routes-plm.js'))
    const routeKeys = routeModule.routes.map(([method, pattern]) => method + ' ' + pattern)
    for (const key of ['GET /plm/documents/:id/versions',
      'GET /plm/documents/:id/versions/:versionId/file',
      'POST /plm/documents/:id/versions/:versionId/restore']) {
      expect('已注册版本路由：' + key, routeKeys.includes(key), routeKeys.filter((item) => item.includes('/versions')).join(' | '))
    }

    const material = db.prepare('SELECT * FROM materials ORDER BY id LIMIT 1').get()
    const bom = db.prepare('SELECT * FROM boms ORDER BY id LIMIT 1').get()
    const otherBom = db.prepare('SELECT * FROM boms WHERE id <> ? ORDER BY id LIMIT 1').get(bom.id)
    const admin = db.prepare("SELECT * FROM users WHERE username = 'admin'").get()
    const cashier = db.prepare("SELECT * FROM users WHERE username = 'cashier'").get()
    expect('临时账套已生成物料、BOM 与账号', Boolean(material && bom && otherBom && admin && cashier),
      material ? material.code + ' / ' + bom.code : '缺少演示资料')
    if (!material || !bom || !otherBom || !admin || !cashier) throw new Error('临时账套演示数据不足，无法继续验收')
    store.setCurrentUser(Number(admin.id))

    // 附件夹具：只要求文件头通过白名单，足够验证 base64 往返与版本链
    const pngBytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(48, 7)])
    const pdfBytes = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(72, 11), Buffer.from('\n%%EOF\n')])
    const gifBytes = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(24, 10)])
    const pngBase64 = pngBytes.toString('base64')
    const pdfBase64 = pdfBytes.toString('base64')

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

    // 新建附件文档：同时关联物料与 BOM，响应回显 bom_code / material_code
    const created = await call('POST', '/erp/api/plm/documents', {
      name: '版本验收-控制柜装配图', doc_type: 'drawing', version: 'A',
      material_id: Number(material.id), bom_id: Number(bom.id), owner: '张慧', remark: '验收：文件版本历史',
      ...attachmentPayload(pngBytes, 'assy.png', 'image/png'),
    })
    const doc = created.data && created.data.row ? created.data.row : null
    expect('新建带附件图文档成功', created.status === 200 && Boolean(doc) && doc.has_file === true, created.data && created.data.error)
    expect('新建附件写入第一条版本快照 v1', Boolean(doc) && created.data.version && created.data.version.recorded === true &&
      created.data.version.file_version === 1 && created.data.version.version === 'A',
    JSON.stringify(created.data && created.data.version))
    expect('新建图文档回显关联 BOM 与物料', Boolean(doc) && Number(doc.bom_id) === Number(bom.id) &&
      doc.bom_code === bom.code && doc.bom_name === bom.name && doc.material_code === material.code,
    JSON.stringify({ bom: doc && doc.bom_code, material: doc && doc.material_code }))
    expect('新建响应不返回附件 base64', Boolean(doc) && doc.file_data === undefined &&
      !JSON.stringify(created.data).includes(pngBase64))

    const detail = await call('GET', '/erp/api/plm/documents/' + doc.id)
    expect('详情回显 BOM 且不泄露 base64', detail.data.ok && detail.data.row.bom_code === bom.code &&
      detail.data.row.bom_id === Number(bom.id) && detail.data.row.file_data === undefined &&
      !JSON.stringify(detail.data).includes(pngBase64))

    // 版本列表：首次读取即有 1 条，重复读取不重复回填
    const versions1 = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    const firstRows = versions1.data && Array.isArray(versions1.data.rows) ? versions1.data.rows : []
    expect('首次读取版本列表返回 1 条快照', versions1.status === 200 && versions1.data.total === 1 &&
      firstRows.length === 1 && firstRows[0].file_version === 1 && firstRows[0].is_current === true &&
      firstRows[0].file_name === 'assy.png' && firstRows[0].file_type === 'image/png' &&
      firstRows[0].change_note === '新建图文档附件' && firstRows[0].created_by === '张慧',
    JSON.stringify(firstRows[0]))
    expect('版本列表带出图文档与恢复能力标记', versions1.data.document && versions1.data.document.code === doc.code &&
      versions1.data.document.status === 'draft' && versions1.data.can_restore === true, versions1.data && versions1.data.document && versions1.data.document.status)
    expect('版本列表不泄露 base64', versions1.data.rows.every((row) => row.file_data === undefined) &&
      !JSON.stringify(versions1.data).includes(pngBase64))
    const versionsAgain = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    expect('重复读取版本列表不重复回填', versionsAgain.data.ok && versionsAgain.data.total === 1)

    // 替换附件：追加 v2，旧快照保留
    const replaced = await call('PUT', '/erp/api/plm/documents/' + doc.id, {
      ...attachmentPayload(pdfBytes, 'assy.pdf', 'application/pdf'),
    })
    expect('替换附件写入 v2 快照', replaced.data.ok && replaced.data.version.recorded === true &&
      replaced.data.version.file_version === 2 && replaced.data.row.file_type === 'application/pdf' &&
      Number(replaced.data.row.file_size) === pdfBytes.length, JSON.stringify(replaced.data && replaced.data.version))
    const versions2 = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    expect('替换后版本数为 2 且最新为当前版本', versions2.data.total === 2 &&
      versions2.data.rows[0].file_version === 2 && versions2.data.rows[0].file_name === 'assy.pdf' &&
      versions2.data.rows[0].change_note === '替换附件' && versions2.data.rows[0].is_current === true &&
      versions2.data.rows[1].file_version === 1 && versions2.data.rows[1].is_current === false,
    versions2.data.rows.map((row) => 'v' + row.file_version).join(','))

    // 去重：同文档版本 + 同文件内容重复保存不追加
    const duplicated = await call('PUT', '/erp/api/plm/documents/' + doc.id, {
      ...attachmentPayload(pdfBytes, 'assy.pdf', 'application/pdf'),
    })
    expect('相同文件与版本再次保存按内容去重', duplicated.data.ok && duplicated.data.version.recorded === false &&
      duplicated.data.version.deduped === true && duplicated.data.version.file_version === 2,
    JSON.stringify(duplicated.data && duplicated.data.version))
    const versions2b = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    expect('去重后版本数仍为 2', versions2b.data.ok && versions2b.data.total === 2)

    // 版本变化与文件名修改各自追加一条快照
    const versionChanged = await call('PUT', '/erp/api/plm/documents/' + doc.id, { version: 'B' })
    expect('只改文档版本也追加 v3 快照', versionChanged.data.ok && versionChanged.data.version.recorded === true &&
      versionChanged.data.version.file_version === 3 && versionChanged.data.version.version === 'B' &&
      /版本变更 A→B/.test(versionChanged.data.version.change_note || ''),
    JSON.stringify(versionChanged.data && versionChanged.data.version))
    const renamed = await call('PUT', '/erp/api/plm/documents/' + doc.id, { file_name: 'assy-B.pdf' })
    expect('只改文件名追加 v4 快照', renamed.data.ok && renamed.data.version.recorded === true &&
      renamed.data.version.file_version === 4 && /修改文件名/.test(renamed.data.version.change_note || ''),
    JSON.stringify(renamed.data && renamed.data.version))

    // 历史版本下载
    const versions3 = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    const oldPng = versions3.data.rows.find((row) => row.file_version === 1)
    const oldPdf = versions3.data.rows.find((row) => row.file_version === 2)
    const pngFile = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions/' + oldPng.id + '/file')
    expect('历史版本下载返回第一版 PNG', pngFile.status === 200 && pngFile.data.file_version === 1 &&
      pngFile.data.version === 'A' && pngFile.data.file_name === 'assy.png' &&
      pngFile.data.file_type === 'image/png' && Number(pngFile.data.file_size) === pngBytes.length &&
      pngFile.data.data_url === 'data:image/png;base64,' + pngBase64, pngFile.data && pngFile.data.error)
    const pdfFile = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions/' + oldPdf.id + '/file')
    expect('历史版本下载返回第二版 PDF', pdfFile.status === 200 &&
      pdfFile.data.data_url === 'data:application/pdf;base64,' + pdfBase64)
    const missingVersion = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions/99999999/file')
    expect('不存在的版本记录下载 400', missingVersion.status === 400 &&
      /版本记录不存在/.test(missingVersion.data.error), missingVersion.data.error)

    // 跨文档版本：另一份图文档的快照不能被当前文档下载或恢复
    const otherDocCreated = await call('POST', '/erp/api/plm/documents', {
      name: '版本验收-另一份图', ...attachmentPayload(gifBytes, 'other.gif', 'image/gif'),
    })
    const otherDoc = otherDocCreated.data.row
    const otherVersions = await call('GET', '/erp/api/plm/documents/' + otherDoc.id + '/versions')
    const otherVersionId = otherVersions.data.rows[0].id
    const crossDownload = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions/' + otherVersionId + '/file')
    expect('跨图文档下载历史版本 400', crossDownload.status === 400 &&
      /不属于该图文档/.test(crossDownload.data.error), crossDownload.data.error)
    const crossRestore = await call('POST', '/erp/api/plm/documents/' + doc.id + '/versions/' + otherVersionId + '/restore')
    expect('跨图文档恢复历史版本 400', crossRestore.status === 400 &&
      /不属于该图文档/.test(crossRestore.data.error), crossRestore.data.error)

    // 草稿恢复：文件 + 文档版本 + 文件名一起回到 v1，再追加一条恢复快照
    const restored = await call('POST', '/erp/api/plm/documents/' + doc.id + '/versions/' + oldPng.id + '/restore')
    expect('草稿恢复历史版本成功', restored.status === 200 && restored.data.ok &&
      restored.data.row.file_name === 'assy.png' && restored.data.row.file_type === 'image/png' &&
      Number(restored.data.row.file_size) === pngBytes.length && restored.data.row.version === 'A' &&
      restored.data.source.file_version === 1 && restored.data.restore.file_version === 5,
    JSON.stringify({ version: restored.data && restored.data.row && restored.data.row.version, restore: restored.data && restored.data.restore }))
    expect('恢复后当前附件回到第一版内容', (await call('GET', '/erp/api/plm/documents/' + doc.id + '/file')).data.data_url ===
      'data:image/png;base64,' + pngBase64)
    const versions4 = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    expect('恢复后版本数为 5 且最新为恢复记录', versions4.data.total === 5 &&
      versions4.data.rows[0].file_version === 5 && versions4.data.rows[0].version === 'A' &&
      versions4.data.rows[0].file_name === 'assy.png' && /恢复历史版本 v1/.test(versions4.data.rows[0].change_note) &&
      versions4.data.rows[0].created_by === '张慧',
    versions4.data.rows.map((row) => 'v' + row.file_version + ':' + row.change_note).join(' | '))

    // BOM 关联：修改、解除、重新关联与非法 ID
    const rebind = await call('PUT', '/erp/api/plm/documents/' + doc.id, { bom_id: Number(otherBom.id) })
    expect('修改关联 BOM 回显新编码', rebind.data.ok && rebind.data.row.bom_id === Number(otherBom.id) &&
      rebind.data.row.bom_code === otherBom.code)
    const unlink = await call('PUT', '/erp/api/plm/documents/' + doc.id, { bom_id: null })
    expect('传 null 解除 BOM 关联', unlink.data.ok && unlink.data.row.bom_id === null && unlink.data.row.bom_code === '')
    const relink = await call('PUT', '/erp/api/plm/documents/' + doc.id, { bom_id: Number(bom.id) })
    expect('重新关联 BOM', relink.data.ok && relink.data.row.bom_id === Number(bom.id) && relink.data.row.bom_code === bom.code)
    const badBom = await call('POST', '/erp/api/plm/documents', {
      name: '版本验收-非法 BOM', bom_id: 99999999,
    })
    expect('关联不存在的 BOM 被拒绝', badBom.status === 400 && /BOM 不存在/.test(badBom.data.error), badBom.data.error)
    const badBomScale = await call('PUT', '/erp/api/plm/documents/' + doc.id, { bom_id: 'abc' })
    expect('BOM ID 非法被拒绝', badBomScale.status === 400 && /ID 不合法/.test(badBomScale.data.error), badBomScale.data.error)
    const docAfterBadBom = await call('GET', '/erp/api/plm/documents/' + doc.id)
    expect('非法 BOM 不污染原关联', docAfterBadBom.data.row.bom_id === Number(bom.id) && docAfterBadBom.data.row.bom_code === bom.code)

    // 无附件图文档不产出版本，后续上传附件才从 v1 开始
    const plainCreated = await call('POST', '/erp/api/plm/documents', { name: '版本验收-无附件图' })
    const plainDoc = plainCreated.data.row
    const plainVersions = await call('GET', '/erp/api/plm/documents/' + plainDoc.id + '/versions')
    expect('无附件图文档版本数为 0', plainVersions.data.ok && plainVersions.data.total === 0 &&
      plainVersions.data.document.has_file === false)
    const plainAttached = await call('PUT', '/erp/api/plm/documents/' + plainDoc.id, {
      ...attachmentPayload(gifBytes, 'plain.gif', 'image/gif'),
    })
    expect('无附件文档后续上传附件写 v1', plainAttached.data.ok && plainAttached.data.version.recorded === true &&
      plainAttached.data.version.file_version === 1, JSON.stringify(plainAttached.data && plainAttached.data.version))
    const plainVersions2 = await call('GET', '/erp/api/plm/documents/' + plainDoc.id + '/versions')
    expect('后上传附件版本列表为 1 条', plainVersions2.data.total === 1 &&
      plainVersions2.data.rows[0].change_note === '上传附件', JSON.stringify(plainVersions2.data.rows[0] && plainVersions2.data.rows[0].change_note))

    // 旧账套回填：直接写一条带附件、没有版本记录的图文档，首次读取补一条且幂等
    const nowText = '2026-12-01 09:30:00'
    const backfillInserted = db.prepare(`INSERT INTO plm_documents
      (code, name, material_id, bom_id, doc_type, version, status, file_name, file_path,
        file_data, file_type, file_size, owner, effective_date, remark, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'drawing', 'C', 'draft', ?, ?, ?, 'image/png', ?, '张慧', '', '', ?, ?)`).run(
      'WB-VERIFY-BACKFILL', '版本验收-历史附件图', Number(material.id), Number(bom.id),
      'legacy.png', '', pngBase64, pngBytes.length, nowText, nowText,
    )
    const legacyId = Number(backfillInserted.lastInsertRowid)
    const backfilled = await call('GET', '/erp/api/plm/documents/' + legacyId + '/versions')
    expect('旧账套首次读取回填当前附件', backfilled.data.ok && backfilled.data.total === 1 &&
      backfilled.data.rows[0].file_version === 1 && backfilled.data.rows[0].version === 'C' &&
      backfilled.data.rows[0].change_note === '历史回填' && backfilled.data.rows[0].created_by === '系统' &&
      backfilled.data.rows[0].file_name === 'legacy.png', JSON.stringify(backfilled.data.rows[0]))
    const backfilledAgain = await call('GET', '/erp/api/plm/documents/' + legacyId + '/versions')
    expect('回填幂等：再次读取不重复写入', backfilledAgain.data.ok && backfilledAgain.data.total === 1)
    expect('回填快照沿用图文档更新时间', backfilled.data.rows[0].created_at === nowText)

    // 列表口径与不泄露：列表带 BOM 编码、无 base64
    const listApi = await call('GET', '/erp/api/plm/documents?q=' + encodeURIComponent('版本验收'))
    expect('图文档列表带 BOM 编码且不泄露 base64', listApi.data.ok && Array.isArray(listApi.data.rows) &&
      listApi.data.rows.length >= 3 && listApi.data.rows.some((row) => row.bom_code === bom.code) &&
      listApi.data.rows.every((row) => row.file_data === undefined) &&
      !JSON.stringify(listApi.data).includes(pngBase64), JSON.stringify(listApi.data.summary))

    // 权限：出纳可读版本列表与历史文件，恢复被 403 拦截
    store.setCurrentUser(Number(cashier.id))
    const cashierList = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    expect('出纳可只读版本历史', cashierList.status === 200 && cashierList.data.ok && cashierList.data.total === 5)
    const cashierDownload = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions/' + oldPng.id + '/file')
    expect('出纳可下载历史版本文件', cashierDownload.status === 200 && cashierDownload.data.ok)
    const cashierRestore = await call('POST', '/erp/api/plm/documents/' + doc.id + '/versions/' + oldPng.id + '/restore')
    expect('出纳恢复历史版本返回 403', cashierRestore.status === 403 && /业务单据/.test(cashierRestore.data.error),
      cashierRestore.data && cashierRestore.data.error)
    store.setCurrentUser(Number(admin.id))

    // 发布后：版本列表可只读，但不能恢复
    const released = await call('POST', '/erp/api/plm/documents/' + doc.id + '/release', {})
    expect('图文档发布成功', released.data.ok && released.data.row.status === 'released')
    const releasedVersions = await call('GET', '/erp/api/plm/documents/' + doc.id + '/versions')
    expect('已发布文档版本历史仍可读且标记不可恢复', releasedVersions.data.ok && releasedVersions.data.total === 5 &&
      releasedVersions.data.can_restore === false && releasedVersions.data.rows.every((row) => row.can_restore === false))
    const releasedRestore = await call('POST', '/erp/api/plm/documents/' + doc.id + '/versions/' + oldPng.id + '/restore')
    expect('已发布图文档恢复历史版本 400', releasedRestore.status === 400 &&
      /仅草稿/.test(releasedRestore.data.error), releasedRestore.data.error)
    const releasedEdit = await call('PUT', '/erp/api/plm/documents/' + doc.id, { bom_id: Number(otherBom.id) })
    expect('已发布图文档修改关联 BOM 400', releasedEdit.status === 400 && /仅草稿/.test(releasedEdit.data.error))

    // 审计留痕：恢复动作与版本更新都有记录
    const restoreAudit = countOf(db, "SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'plm.document.version.restore'")
    expect('恢复历史版本写入审计', restoreAudit >= 1, '审计 ' + restoreAudit + ' 条')
    const updateAudit = countOf(db, "SELECT COUNT(*) AS n FROM audit_logs WHERE action = 'plm.document.update'")
    expect('图文档保存写入审计', updateAudit >= 1, '审计 ' + updateAudit + ' 条')
    const restoreAuditRow = db.prepare("SELECT detail FROM audit_logs WHERE action = 'plm.document.version.restore' ORDER BY id DESC LIMIT 1").get()
    expect('恢复审计包含版本号', Boolean(restoreAuditRow) && /恢复文件版本 v1/.test(String(restoreAuditRow.detail)),
      restoreAuditRow && restoreAuditRow.detail)

    // 删除草稿图文档同时清理版本快照
    const deletable = await call('POST', '/erp/api/plm/documents', {
      name: '版本验收-待删除图', ...attachmentPayload(gifBytes, 'del.gif', 'image/gif'),
    })
    const deletableId = deletable.data.row.id
    await call('GET', '/erp/api/plm/documents/' + deletableId + '/versions')
    const removed = await call('DELETE', '/erp/api/plm/documents/' + deletableId)
    const orphanVersions = countOf(db, 'SELECT COUNT(*) AS n FROM plm_document_versions WHERE document_id = ?', [deletableId])
    expect('删除草稿图文档同时清理版本快照', removed.data.ok && removed.data.deleted && orphanVersions === 0)

    // 页面静态检查：BOM 下拉、版本历史抽屉、下载 / 恢复、空载错三态与 JSX 构建
    const pageSource = fs.readFileSync(path.join(PLUGIN, PAGE_FILE), 'utf8')
    expect('图文档表单包含关联 BOM', pageSource.includes('关联 BOM') && pageSource.includes('bomOptions') &&
      pageSource.includes('bom_id'))
    expect('图文档详情包含版本历史抽屉', pageSource.includes('版本历史') && pageSource.includes('/versions') &&
      pageSource.includes('restore'))
    expect('版本历史包含下载、变更说明与操作人列', ['下载', '变更说明', '操作人', '文件名'].every((label) => pageSource.includes(label)))
    expect('版本历史抽屉调用历史文件与恢复接口', pageSource.includes("'/versions/' + row.id + '/file'") &&
      pageSource.includes("'/versions/' + row.id + '/restore'"))
    expect('页面提交 bom_id 与附件变更说明', pageSource.includes('bom_id: form.bom_id') && pageSource.includes('change_note:'))
    expect('版本历史包含空载错三态', pageSource.includes('ErrorBlock') && pageSource.includes('emptyTitle') &&
      pageSource.includes('loading'))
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
      expect('图文档页面 JSX 可构建', buildError === '', buildError)
      // 实际执行一次页面渲染：能构建不代表能渲染，hooks 顺序 / 未初始化变量只有运行才暴露
      const ssrDir = path.join(HOME, 'ssr')
      fs.mkdirSync(ssrDir, { recursive: true })
      const clientDir = path.join(PLUGIN, 'client', 'erp').replace(/\\/g, '/')
      const entryFile = path.join(ssrDir, 'entry.jsx')
      fs.writeFileSync(entryFile, `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ErpContext } from '${clientDir}/hooks.js'
import PlmDocumentsPage from '${clientDir}/pages/production/plm-documents.jsx'
const context = {
  bootstrap: { company: {}, periods: [], currentPeriod: '2026-12' },
  refreshBootstrap: () => {}, refreshTick: 0, page: 'plm-documents', pageInfo: {}, navigate: () => {},
  currentPeriod: '2026-12', setCurrentPeriod: () => {},
  currentUser: { id: 1, username: 'admin', display_name: '张慧', role: 'admin' },
  role: 'admin', permissions: ['business.write', 'system.manage'], can: () => true,
  toast: () => {}, confirm: () => Promise.resolve(false), storage: {},
}
export function renderAll() {
  return renderToStaticMarkup(<ErpContext.Provider value={context}><PlmDocumentsPage /></ErpContext.Provider>)
}
`)
      const ssrFile = path.join(ssrDir, 'bundle.cjs')
      let ssrHtml = ''
      let ssrError = ''
      try {
        await bundler.build({
          entryPoints: [entryFile],
          bundle: true,
          outfile: ssrFile,
          platform: 'node',
          format: 'cjs',
          jsx: 'automatic',
          nodePaths: [path.join(REPO, 'node_modules')],
          logLevel: 'silent',
        })
        global.window = {
          __ERP_CONTEXT__: { page: 'plm-documents', user: '张慧', org: '默认组织' },
          localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
          addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 1440, innerHeight: 900,
        }
        global.document = { addEventListener: () => {}, removeEventListener: () => {}, body: {}, documentElement: {}, head: {}, createElement: () => ({}) }
        const nodeRequire = createRequire(path.join(REPO, 'package.json'))
        ssrHtml = String(nodeRequire(ssrFile).renderAll())
      } catch (error) {
        ssrError = String(error && error.stack ? error.stack : error)
      }
      expect('图文档页面可服务端渲染', ssrError === '' && ssrHtml.includes('图文档') &&
        ssrHtml.includes('新建图文档') && ssrHtml.includes('图片 / PDF 附件'),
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
