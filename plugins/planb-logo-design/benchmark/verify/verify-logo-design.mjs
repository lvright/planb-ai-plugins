#!/usr/bin/env node
/**
 * Logo 设计插件端到端验收。
 *
 * 覆盖清单与上游资产完整性、11 个工具注册与回环路由、指南/参考库/审查/渲染/测试页/概念提案/
 * 客户提案/变体导出/视觉复核（模拟模型）/方案保存、路径越界与只读拒绝、回环 API、.logo 预览与
 * 宿主核心接入。不需要 Electron 或真实模型；缺少 Python 3.8+ 时以退出码 2 结束。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const repoRoot = path.resolve(pluginRoot, '../../..')
const fixtures = path.join(pluginRoot, 'benchmark/fixtures')
const outRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-logo-design-verify-'))
const workspace = path.join(outRoot, 'workspace')
const homeDir = path.join(outRoot, 'home')
const projectDir = path.join(workspace, 'logo-design/星野咖啡')
fs.mkdirSync(projectDir, { recursive: true })
fs.mkdirSync(homeDir, { recursive: true })

function copyFixture(name, targetName = name) {
  fs.copyFileSync(path.join(fixtures, name), path.join(projectDir, targetName))
}
for (const name of ['mark-a.svg', 'mark-b.svg', 'lockup-a.svg', 'bad-mark.svg', 'presentation-spec.json']) copyFixture(name)

const logger = { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
const config = { pythonPath: '', outputSubdir: 'logo-design' }
const runCtx = { workspacePath: workspace, permission: 'workspace-write', sessionId: 'verify-session' }
const readonlyCtx = { workspacePath: workspace, permission: 'readonly', sessionId: 'verify-session' }

const hostUrl = (name) => pathToFileURL(path.join(pluginRoot, 'host', name)).href
const { createTools, TOOL_DEFINITIONS, PLUGIN_VERSION } = await import(hostUrl('tools.js'))
const { apply } = await import(hostUrl('index.js'))
const { resolvePython, readPngSize, PLUGIN_DIR } = await import(hostUrl('runner.js'))
const sceneModule = await import(pathToFileURL(path.join(pluginRoot, 'client/scene.js')).href)

const results = []
function pass(name, detail = '') {
  results.push({ name, ok: true })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}
function fail(name, error) {
  results.push({ name, ok: false, error })
  console.log('  ✗ ' + name + '  —  ' + (error && error.message ? error.message : String(error)))
}
async function check(name, fn) {
  try {
    const value = await fn()
    pass(name, value === undefined || value === null ? '' : String(value))
  } catch (error) {
    fail(name, error)
  }
}

console.log('Logo 设计插件验收')
console.log('')

if (!resolvePython(config, logger)) {
  console.log('  未找到 Python 3.8+，无法运行技能脚本；请安装 Python 或配置 PLANB_LOGO_PYTHON 后重试。')
  process.exit(2)
}

function makeFakeLlm(options = {}) {
  const calls = []
  const models = options.models || [
    { key: 'vision-test', name: '测试视觉模型', providerLabel: '测试服务', vision: true, allowImages: true, available: true },
  ]
  return {
    calls,
    llm: {
      available: async () => models.length > 0,
      models: () => models,
      complete: async (input) => {
        calls.push(input)
        return options.respond || '评审：方窗在小尺寸下仍清晰；右下角与左边距略不平衡，建议把内窗向右移 4 个单位后再检查 16px 版本。'
      },
    },
  }
}

function makeMockCtx(extra = {}) {
  const tools = new Map()
  const routes = new Map()
  let tap = null
  const ctx = {
    logger,
    homeDir,
    config: {},
    tools: {
      register(tool) {
        const name = tool.definition.name
        tools.set(name, tool.run)
        return () => tools.delete(name)
      },
    },
    webServer: {
      register(entry) {
        routes.set(entry.path, entry.handler)
        return () => routes.delete(entry.path)
      },
      tapIndex(fn) {
        tap = fn
        return () => { tap = null }
      },
    },
    get(name) {
      if (name === 'llm') return extra.llm || null
      return undefined
    },
    ...(extra.llm ? { llm: extra.llm } : {}),
  }
  return { ctx, tools, routes, tapFn: () => tap }
}

function makeHandlers(ctx) {
  const entries = createTools({ ctx, config, logger })
  return Object.fromEntries(entries.map((entry) => [entry.definition.name, entry.run]))
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function pngSize(file) {
  const size = readPngSize(file)
  assert.ok(size && size.width > 0 && size.height > 0, 'PNG 尺寸无效：' + file)
  return size
}

async function callRoute(handler, method, url, body) {
  return new Promise((resolve, reject) => {
    const chunks = body !== undefined ? [Buffer.from(JSON.stringify(body), 'utf8')] : []
    const req = Readable.from(chunks)
    req.method = method
    req.url = url
    req.headers = {}
    let status = 0
    let headers = {}
    const chunksOut = []
    const res = {
      headersSent: false,
      writeHead(code, head) {
        status = code
        headers = head || {}
        this.headersSent = true
        return this
      },
      end(chunk) {
        if (chunk) chunksOut.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
        resolve({ status, headers, body: Buffer.concat(chunksOut).toString('utf8'), raw: Buffer.concat(chunksOut) })
      },
      on() {},
      once() {},
    }
    Promise.resolve(handler(req, res)).catch(reject)
  })
}

console.log('① 清单、结构与上游资产')
const pluginJson = readJson(path.join(pluginRoot, 'plugin.json'))
const packageJson = readJson(path.join(pluginRoot, 'package.json'))
const catalog = readJson(path.join(pluginRoot, 'host/skill/assets/library/catalog.json'))
await check('插件清单与 npm 元数据一致', () => {
  assert.equal(pluginJson.schemaVersion, 1)
  assert.equal(pluginJson.id, 'planb-logo-design')
  assert.equal(pluginJson.version, PLUGIN_VERSION)
  assert.equal(packageJson.version, pluginJson.version)
  assert.ok(pluginJson.capabilities.includes('tools') && pluginJson.capabilities.includes('client'))
  assert.ok(fs.existsSync(path.join(pluginRoot, pluginJson.host.entry)))
  assert.ok(fs.existsSync(path.join(pluginRoot, pluginJson.client.entry)))
  assert.equal(pluginJson.configFields.length, 2)
  assert.deepEqual(pluginJson.scopes, ['global'])
  return pluginJson.version
})
await check('上游技能与参考库完整', () => {
  assert.ok(fs.existsSync(path.join(pluginRoot, 'host/skill/SKILL.md')))
  const refs = fs.readdirSync(path.join(pluginRoot, 'host/skill/references')).filter((name) => name.endsWith('.md'))
  assert.ok(refs.length >= 14, '参考章节数量不足：' + refs.length)
  assert.ok(fs.existsSync(path.join(pluginRoot, 'host/skill/templates/brand-guidelines-template.md')))
  assert.equal(catalog.length, 1432)
  const missing = []
  for (const entry of catalog) {
    if (!fs.existsSync(path.join(pluginRoot, 'host/skill/assets/library/svg', entry.file))) missing.push(entry.file)
  }
  assert.equal(missing.length, 0, '缺少参考库文件：' + missing.slice(0, 3).join('、'))
  for (const name of ['LICENSE', 'TRADEMARKS.md', 'THIRD_PARTY_NOTICES.md', 'README.md']) {
    assert.ok(fs.existsSync(path.join(pluginRoot, name)), '缺少 ' + name)
  }
  const notices = fs.readFileSync(path.join(pluginRoot, 'THIRD_PARTY_NOTICES.md'), 'utf8')
  assert.ok(notices.includes('kaankiziltug/logo-design-skill') && notices.includes('MIT License') && notices.includes('TRADEMARKS.md'))
  return catalog.length + ' 个参考标识 / ' + refs.length + ' 个参考章节'
})
await check('运行规模在宿主安装上限内', () => {
  let files = 0
  let bytes = 0
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else {
        files += 1
        bytes += fs.statSync(full).size
      }
    }
  }
  walk(pluginRoot)
  assert.ok(files <= 5000, '文件数超过宿主上限：' + files)
  assert.ok(bytes <= 128 * 1024 * 1024, '体积超过宿主上限：' + bytes)
  return files + ' 个文件 / ' + (bytes / 1024 / 1024).toFixed(1) + ' MB'
})

console.log('')
console.log('② 宿主注册、指南与参考库')
const baseCtx = makeMockCtx()
const disposer = apply(baseCtx.ctx, config)
await check('apply 注册 11 个工具、5 条回环路由与 ping 注入', () => {
  assert.equal(baseCtx.tools.size, 11)
  assert.deepEqual([...baseCtx.tools.keys()].sort(), Object.keys(TOOL_DEFINITIONS).sort())
  assert.equal(baseCtx.routes.size, 5)
  for (const route of ['/logo/api/ping.js', '/logo/api/status', '/logo/api/library', '/logo/api/library/svg', '/logo/api/projects']) {
    assert.ok(baseCtx.routes.has(route), '缺少路由 ' + route)
  }
  const tap = baseCtx.tapFn()
  assert.equal(typeof tap, 'function')
  const html = tap('<!doctype html><html><body></body></html>')
  assert.ok(html.includes('<script src="/logo/api/ping.js"></script>'))
  assert.equal(tap(html), html)
  assert.deepEqual(Object.keys(TOOL_DEFINITIONS).sort(), Object.keys(TOOL_DEFINITIONS).filter((name) => name.startsWith('logo_')).sort())
  return '11 tools / 5 routes'
})
await check('dispose 释放工具与路由', () => {
  disposer()
  assert.equal(baseCtx.tools.size, 0)
  assert.equal(baseCtx.routes.size, 0)
  assert.equal(baseCtx.tapFn(), null)
})

const noLlmCtx = makeMockCtx()
const H = makeHandlers(noLlmCtx.ctx)
const vision = makeFakeLlm()
const visionCtx = makeMockCtx({ llm: vision.llm })
const HV = makeHandlers(visionCtx.ctx)
const noVision = makeFakeLlm({ models: [] })
const noVisionCtx = makeMockCtx({ llm: noVision.llm })
const HNV = makeHandlers(noVisionCtx.ctx)

await check('logo_guide 返回正文、参考、模板并拒绝未知主题', async () => {
  const overview = await H.logo_guide({ topic: 'overview' }, runCtx)
  assert.equal(overview.ok, true)
  assert.ok(overview.output.includes('Logo Design') || overview.output.includes('Logo 设计'))
  assert.ok(overview.output.includes('概念检查点'))
  const svgRef = await H.logo_guide({ topic: 'svg-construction' }, runCtx)
  assert.equal(svgRef.ok, true)
  assert.ok(svgRef.output.includes('SVG'))
  const template = await H.logo_guide({ topic: 'brand-guidelines-template' }, runCtx)
  assert.equal(template.ok, true)
  assert.ok(template.output.length > 200)
  const bad = await H.logo_guide({ topic: '../SKILL' }, runCtx)
  assert.equal(bad.ok, false)
  assert.ok(bad.error.includes('未知的指南主题'))
})
await check('logo_library 搜索、统计、读取与筛选值', async () => {
  const search = await H.logo_library({ action: 'search', type: 'letterform', limit: 2 }, runCtx)
  assert.equal(search.ok, true)
  const jsonText = search.output.slice(search.output.indexOf('['), search.output.lastIndexOf(']') + 1)
  const rows = JSON.parse(jsonText)
  assert.ok(Array.isArray(rows) && rows.length === 2)
  assert.ok(rows.every((row) => row.file && row.mark_type === 'letterform'))
  const summary = await H.logo_library({ action: 'summary', industry: 'payments-fintech' }, runCtx)
  assert.equal(summary.ok, true)
  assert.ok(summary.output.includes('logos match'))
  assert.ok(summary.output.includes('Techniques'))
  const read = await H.logo_library({ action: 'read', file: 'stripe.svg' }, runCtx)
  assert.equal(read.ok, true)
  assert.ok(read.output.includes('<svg'))
  assert.ok(read.output.includes('禁止复制'))
  const values = await H.logo_library({ action: 'list-values' }, runCtx)
  assert.equal(values.ok, true)
  assert.ok(values.output.includes('mark_type:'))
  const badFile = await H.logo_library({ action: 'read', file: '../SKILL.md' }, runCtx)
  assert.equal(badFile.ok, false)
  const missing = await H.logo_library({ action: 'read', file: 'not-a-real-logo.svg' }, runCtx)
  assert.equal(missing.ok, false)
})
await check('logo_status 如实报告环境与视觉模型可用性', async () => {
  const status = await H.logo_status({}, runCtx)
  assert.equal(status.ok, true)
  assert.ok(status.output.includes('1432'))
  assert.ok(status.output.includes('Python'))
  assert.ok(status.output.includes('不可用'))
  assert.ok(status.output.includes(workspace))
  const statusV = await HV.logo_status({}, runCtx)
  assert.equal(statusV.ok, true)
  assert.ok(statusV.output.includes('可用'))
  assert.ok(statusV.output.includes('测试视觉模型'))
})

console.log('')
console.log('③ 审查、渲染、测试页与概念提案')
await check('logo_audit 识别活文字等规则问题并给评分', async () => {
  const good = await H.logo_audit({ files: ['logo-design/星野咖啡/mark-a.svg'] }, runCtx)
  assert.equal(good.ok, true)
  assert.ok(good.output.includes('未发现规则化问题') || !good.output.includes('FAIL）1'))
  const bad = await H.logo_audit({ files: ['logo-design/星野咖啡/bad-mark.svg'], background: '#ffffff' }, runCtx)
  assert.equal(bad.ok, true)
  assert.ok(bad.output.includes('live-text'))
  assert.ok(bad.output.includes('必需修复（FAIL）'))
  const missing = await H.logo_audit({ files: ['logo-design/星野咖啡/nope.svg'] }, runCtx)
  assert.equal(missing.ok, false)
  const escape = await H.logo_audit({ files: ['../../etc/passwd'] }, runCtx)
  assert.equal(escape.ok, false)
})
await check('logo_render 渲染 SVG 与 HTML 并校验路径', async () => {
  const svgOut = path.join(projectDir, '渲染/mark-a.png')
  const svg = await H.logo_render({ files: ['logo-design/星野咖啡/mark-a.svg'], out: 'logo-design/星野咖啡/渲染/mark-a.png', size: 64 }, runCtx)
  assert.equal(svg.ok, true)
  assert.ok(fs.existsSync(svgOut))
  const size = pngSize(svgOut)
  assert.deepEqual([size.width, size.height], [64, 64])
  fs.writeFileSync(path.join(projectDir, 'render-probe.html'), '<!doctype html><html><body><h1>Logo</h1></body></html>')
  const html = await H.logo_render({ files: ['logo-design/星野咖啡/render-probe.html'], out: 'logo-design/星野咖啡/渲染/probe.png', width: 640, height: 360 }, runCtx)
  assert.equal(html.ok, true)
  const htmlSize = pngSize(path.join(projectDir, '渲染/probe.png'))
  assert.equal(htmlSize.width, 640)
  const escape = await H.logo_render({ files: ['logo-design/星野咖啡/mark-a.svg'], out: '../escape.png' }, runCtx)
  assert.equal(escape.ok, false)
  const readonly = await H.logo_render({ files: ['logo-design/星野咖啡/mark-a.svg'], out: 'logo-design/星野咖啡/渲染/x.png' }, readonlyCtx)
  assert.equal(readonly.ok, false)
})
await check('logo_preview_sheet 生成自包含测试页', async () => {
  const result = await H.logo_preview_sheet({
    files: ['logo-design/星野咖啡/mark-a.svg', 'logo-design/星野咖啡/mark-b.svg'],
    name: '星野咖啡',
    refsIndustry: 'developer-tools',
    refsCount: 4,
    out: 'logo-design/星野咖啡/测试页.html',
  }, runCtx)
  assert.equal(result.ok, true)
  const file = path.join(projectDir, '测试页.html')
  assert.ok(fs.existsSync(file))
  const html = fs.readFileSync(file, 'utf8')
  assert.ok(html.includes('data:image/svg+xml'))
  assert.ok(html.includes('Shelf test'))
  assert.ok(html.length > 10000)
  const refs = await H.logo_preview_sheet({ files: ['logo-design/星野咖啡/mark-a.svg'], refs: ['stripe.svg'], out: 'logo-design/星野咖啡/测试页-参考.html' }, runCtx)
  assert.equal(refs.ok, true)
  assert.ok(fs.readFileSync(path.join(projectDir, '测试页-参考.html'), 'utf8').includes('Shelf test'))
})
await check('logo_concept_sheet 生成 PNG + SVG 与交付物', async () => {
  const result = await H.logo_concept_sheet({
    files: ['logo-design/星野咖啡/mark-a.svg', 'logo-design/星野咖啡/mark-b.svg'],
    lockups: ['logo-design/星野咖啡/lockup-a.svg'],
    names: ['方窗', '圆日'],
    notes: ['一扇方窗，一杯日常。', '圆日与托盘。'],
    title: '星野咖啡 — 标识概念提案',
    recommend: 1,
    out: 'logo-design/星野咖啡/概念提案.png',
  }, runCtx)
  assert.equal(result.ok, true)
  assert.ok(fs.existsSync(path.join(projectDir, '概念提案.png')))
  assert.ok(fs.existsSync(path.join(projectDir, '概念提案.svg')))
  assert.equal(result.deliverables.length, 2)
  assert.ok(pngSize(path.join(projectDir, '概念提案.png')).width >= 1200)
  const tooMany = await H.logo_concept_sheet({
    files: ['logo-design/星野咖啡/mark-a.svg'],
    lockups: ['logo-design/星野咖啡/lockup-a.svg', 'logo-design/星野咖啡/lockup-a.svg'],
    out: 'logo-design/星野咖啡/x.png',
  }, runCtx)
  assert.equal(tooMany.ok, false)
})

console.log('')
console.log('④ 客户提案与变体导出')
let boardSlides = []
await check('logo_presentation_board 可用场景、内联规格与逐页 PNG', async () => {
  const list = await H.logo_presentation_board({ listMockups: true }, runCtx)
  assert.equal(list.ok, true)
  assert.ok(list.output.includes("industry 'coffee'"))
  assert.ok(list.output.includes('aliases:'))
  const inline = await H.logo_presentation_board({
    spec: {
      brand: '星野咖啡',
      tagline: '城市里的山野',
      brief: '社区精品咖啡店的新标识。',
      adjectives: ['温暖', '自然', '克制'],
      industry: 'coffee',
      alternates: [],
      greyscale: false,
      final: true,
      concepts: [{
        name: '方窗',
        symbol: 'logo-design/星野咖啡/mark-a.svg',
        lockup: 'logo-design/星野咖啡/lockup-a.svg',
        idea: '一扇方窗，一杯日常。',
        rationale: ['取景框意象', '小尺寸清晰'],
      }],
      recommendation: '方窗最贴近品牌气质。',
    },
  }, runCtx)
  assert.equal(inline.ok, true)
  assert.ok(fs.existsSync(path.join(projectDir, '品牌提案.html')))
  assert.ok(fs.existsSync(path.join(projectDir, '提案配置.json')))
  assert.ok(inline.output.includes('每页 PNG') || inline.output.includes('未导出幻灯片 PNG'))
  const slidesDir = path.join(projectDir, '幻灯片')
  boardSlides = fs.existsSync(slidesDir) ? fs.readdirSync(slidesDir).filter((name) => /^slide-\d+\.png$/.test(name)).sort().map((name) => 'logo-design/星野咖啡/幻灯片/' + name) : []
  if (boardSlides.length) {
    assert.ok(boardSlides.length >= 4)
    pngSize(path.join(workspace, boardSlides[0]))
  }
  copyFixture('presentation-spec.json', '提案规格.json')
  const fromPath = await H.logo_presentation_board({ specPath: 'logo-design/星野咖啡/提案规格.json', out: 'logo-design/星野咖啡/品牌提案-文件规格.html', exportSlides: false }, runCtx)
  assert.equal(fromPath.ok, true)
  assert.ok(fs.existsSync(path.join(projectDir, '品牌提案-文件规格.html')))
  const escape = await H.logo_presentation_board({ spec: { brand: 'x', concepts: [{ name: 'x', symbol: '../../outside.svg' }] } }, runCtx)
  assert.equal(escape.ok, false)
  return boardSlides.length ? boardSlides.length + ' 页 PNG' : 'HTML 可用（无 Chrome）'
})
const variantDir = path.join(projectDir, '品牌变体')
await check('logo_export_variants 导出中文变体与 Web 图标集', async () => {
  const result = await H.logo_export_variants({
    master: 'logo-design/星野咖啡/mark-a.svg',
    name: '星野标识',
    title: '星野咖啡标识',
    mono: ['#7A5C3E'],
    iconBg: '#7A5C3E',
    png: [64],
    webIcons: true,
  }, runCtx)
  assert.equal(result.ok, true)
  const expected = [
    '星野标识-单色黑.svg', '星野标识-反白.svg', '星野标识-单色-7a5c3e.svg',
    '星野标识-方形头像.svg', '星野标识-站点图标.svg', '星野标识-应用图标.svg',
    '星野标识-单色黑-64.png', 'favicon.ico', 'favicon.svg', 'icon-192.png', 'site.webmanifest', 'head-snippet.html',
  ]
  for (const name of expected) assert.ok(fs.existsSync(path.join(variantDir, name)), '缺少变体 ' + name)
  assert.ok(fs.existsSync(path.join(projectDir, '品牌变体/星野标识-app-icon.svg')) === false, '英文 app-icon 变体应已重命名')
  const mono = fs.readFileSync(path.join(variantDir, '星野标识-单色-7a5c3e.svg'), 'utf8')
  assert.ok(/#7a5c3e/i.test(mono))
  const badName = await H.logo_export_variants({ master: 'logo-design/星野咖啡/mark-a.svg', name: 'a/b' }, runCtx)
  assert.equal(badName.ok, false)
  const escape = await H.logo_export_variants({ master: 'logo-design/星野咖啡/mark-a.svg', outDir: '../escape' }, runCtx)
  assert.equal(escape.ok, false)
  return expected.length + ' 个关键文件'
})

console.log('')
console.log('⑤ 视觉复核与方案保存')
await check('logo_visual_review 在无模型时明确拒绝，配置模型后审阅真实渲染图', async () => {
  const none = await H.logo_visual_review({ files: ['logo-design/星野咖啡/mark-a.svg'] }, runCtx)
  assert.equal(none.ok, false)
  assert.ok(none.error.includes('视觉模型') || none.error.includes('模型服务'))
  const noVisionModels = await HNV.logo_visual_review({ files: ['logo-design/星野咖啡/mark-a.svg'] }, runCtx)
  assert.equal(noVisionModels.ok, false)
  assert.ok(noVisionModels.error.includes('没有支持图片'))
  const reviewed = await HV.logo_visual_review({ files: ['logo-design/星野咖啡/mark-a.svg'], focus: '重点看方窗在 16px 是否仍然清楚' }, runCtx)
  assert.equal(reviewed.ok, true)
  assert.ok(reviewed.output.includes('测试视觉模型'))
  assert.ok(reviewed.output.includes('评审：方窗'))
  assert.equal(vision.calls.length, 1)
  const call = vision.calls[0]
  assert.equal(call.images.length, 1)
  assert.ok(fs.existsSync(call.images[0].path), '渲染图应真实存在')
  assert.equal(pngSize(call.images[0].path).width, 512)
  assert.ok(call.prompt.includes('重点看方窗'))
  assert.ok(call.prompt.includes('商标'))
  assert.ok(fs.existsSync(path.join(projectDir, '审阅渲染/mark-a-512.png')))
})
let conceptScene = null
await check('logo_project_save 校验概念检查点与推荐标记', async () => {
  const noRecommended = await H.logo_project_save({
    name: '校验项目',
    stage: 'concepts',
    concepts: [{ name: '方窗', symbol: 'logo-design/星野咖啡/mark-a.svg' }],
  }, runCtx)
  assert.equal(noRecommended.ok, false)
  assert.ok(noRecommended.error.includes('推荐'))
  const twoRecommended = await H.logo_project_save({
    name: '校验项目',
    stage: 'concepts',
    concepts: [
      { name: '方窗', symbol: 'logo-design/星野咖啡/mark-a.svg', recommended: true },
      { name: '圆日', symbol: 'logo-design/星野咖啡/mark-b.svg', recommended: true },
    ],
  }, runCtx)
  assert.equal(twoRecommended.ok, false)
  const missingSvg = await H.logo_project_save({
    name: '校验项目',
    stage: 'concepts',
    concepts: [{ name: '方窗', symbol: 'logo-design/星野咖啡/nope.svg', recommended: true }],
  }, runCtx)
  assert.equal(missingSvg.ok, false)
  const readonly = await H.logo_project_save({
    name: '校验项目',
    stage: 'concepts',
    concepts: [{ name: '方窗', symbol: 'logo-design/星野咖啡/mark-a.svg', recommended: true }],
  }, readonlyCtx)
  assert.equal(readonly.ok, false)
  const escape = await H.logo_project_save({
    name: '校验项目',
    stage: 'concepts',
    output: '../outside.logo',
    concepts: [{ name: '方窗', symbol: 'logo-design/星野咖啡/mark-a.svg', recommended: true }],
  }, runCtx)
  assert.equal(escape.ok, false)
})
await check('logo_project_save 生成概念阶段 .logo、说明书与检查记录', async () => {
  const result = await H.logo_project_save({
    name: '星野咖啡',
    stage: 'concepts',
    brief: {
      brand: '星野咖啡', tagline: '城市里的山野', industry: '社区精品咖啡', audience: '社区上班族与邻里',
      adjectives: ['温暖', '自然', '克制'], constraints: ['用于门店招牌与杯套'], summary: '社区咖啡店的新标识。',
    },
    recommendation: '推荐 A 方窗：在社区咖啡语境里更安静、更有取景框的记忆点。',
    concepts: [
      {
        name: '方窗', markType: 'letterform', idea: '一扇方窗，一杯日常。',
        rationale: ['取景框意象', '小尺寸清晰'], recommended: true,
        symbol: 'logo-design/星野咖啡/mark-a.svg', lockup: 'logo-design/星野咖啡/lockup-a.svg',
        audit: { score: 100, findings: [] },
      },
      {
        name: '圆日', markType: 'pictorial', idea: '圆日与托盘。', rationale: ['温暖'],
        symbol: 'logo-design/星野咖啡/mark-b.svg',
      },
    ],
    artifacts: ['logo-design/星野咖啡/概念提案.png', 'logo-design/星野咖啡/概念提案.svg', 'logo-design/星野咖啡/mark-a.svg', 'logo-design/星野咖啡/mark-b.svg', 'logo-design/星野咖啡/lockup-a.svg'],
    tests: {
      conceptSheet: 'logo-design/星野咖啡/概念提案.png',
      previewSheet: 'logo-design/星野咖啡/测试页.html',
      audits: [{ file: 'mark-a.svg', score: 100, findings: [] }, { file: 'bad-mark.svg', score: 63, findings: [{ level: 'FAIL', code: 'live-text', message: 'Contains text' }] }],
      slides: boardSlides,
      visualReviews: [{ files: ['mark-a.svg'], model: '测试视觉模型', review: '方窗在小尺寸下仍清晰，建议微调内窗位置。' }],
    },
    assumptions: ['假设品牌主要面向社区日常客流'],
    limitations: ['本次未做真实物料打样'],
    openQuestions: ['是否需要英文副标'],
  }, runCtx)
  assert.equal(result.ok, true)
  const scenePath = path.join(projectDir, '星野咖啡.logo')
  assert.ok(fs.existsSync(scenePath))
  conceptScene = readJson(scenePath)
  assert.equal(conceptScene.schema, 'planb-logo/v1')
  assert.equal(conceptScene.stage, 'concepts')
  assert.equal(conceptScene.concepts.length, 2)
  assert.equal(conceptScene.concepts[0].recommended, true)
  assert.ok(conceptScene.concepts[0].svgs.symbol.includes('<svg'))
  assert.equal(conceptScene.selectedConceptId, conceptScene.concepts[0].id)
  assert.equal(conceptScene.artifacts.length, 5)
  assert.ok(conceptScene.artifacts[0].previewSvg === undefined)
  assert.ok(conceptScene.artifacts[2].previewSvg.includes('<svg'))
  assert.equal(conceptScene.tests.visualReviews.length, 1)
  assert.equal(conceptScene.tests.slides.length, boardSlides.length)
  assert.ok(conceptScene.limitations.length >= 5)
  const report = fs.readFileSync(path.join(projectDir, '方案说明书.md'), 'utf8')
  assert.ok(report.includes('概念检查点'))
  assert.ok(report.includes('推荐 A 方窗'))
  assert.ok(report.includes('规则化审查'))
  assert.ok(report.includes('视觉复核摘要'))
  assert.ok(report.includes('本次未做真实物料打样'))
  assert.ok(report.includes('未进行商标检索'))
  assert.ok(result.deliverables.some((item) => item.name === '星野咖啡.logo'))
  assert.ok(result.deliverables.some((item) => item.name === '方案说明书.md'))
  return (fs.statSync(scenePath).size / 1024).toFixed(1) + ' KB'
})
await check('logo_project_save 生成完整套件、使用规范与变体预览并限制体积', async () => {
  const variantFiles = fs.readdirSync(variantDir).filter((name) => /\.svg$/.test(name)).map((name) => 'logo-design/星野咖啡/品牌变体/' + name)
  const result = await H.logo_project_save({
    name: '星野咖啡',
    stage: 'kit',
    brief: { brand: '星野咖啡', tagline: '城市里的山野', industry: '社区精品咖啡', adjectives: ['温暖', '自然', '克制'] },
    recommendation: '方窗为最终选定方向；完整套件已补齐色彩、字体、头像与图标资产。',
    concepts: [
      {
        name: '方窗', markType: 'letterform', idea: '一扇方窗，一杯日常。', selected: true,
        rationale: ['取景框意象', '小尺寸清晰'],
        symbol: 'logo-design/星野咖啡/mark-a.svg', lockup: 'logo-design/星野咖啡/lockup-a.svg',
        audit: { score: 100, findings: [] },
      },
    ],
    palette: [
      { name: '山野棕', hex: '#7A5C3E', role: '主色', usage: '招牌、杯套与主视觉' },
      { name: '米白', hex: '#F4EFE6', role: '辅助色', usage: '包装底色' },
      { name: '墨黑', hex: '#161616', role: '文字色', usage: '正文与单色印刷' },
    ],
    typography: {
      families: [{ name: '思源黑体', usage: '中文店名与说明', license: 'SIL OFL 1.1（需核对具体字重）' }],
      customLettering: '无；标识主体为转曲路径，不依赖本机字体。',
      notes: '店名横版用于招牌，竖版用于杯套；间距按标识高度 0.5 倍留白。',
    },
    artifacts: [
      'logo-design/星野咖啡/概念提案.png',
      'logo-design/星野咖啡/mark-a.svg',
      'logo-design/星野咖啡/lockup-a.svg',
      ...variantFiles,
      'logo-design/星野咖啡/品牌提案.html',
    ],
    tests: {
      conceptSheet: 'logo-design/星野咖啡/概念提案.png',
      previewSheet: 'logo-design/星野咖啡/测试页.html',
      board: 'logo-design/星野咖啡/品牌提案.html',
      slides: boardSlides,
      audits: [{ file: 'mark-a.svg', score: 100, findings: [] }],
      visualReviews: [{ files: ['mark-a.svg'], model: '测试视觉模型', review: '复核通过，建议在真实招牌上再检查 16px 远视效果。' }],
    },
    guidelines: '# 星野咖啡品牌使用规范\n\n## 标识\n\n- 主标识：方窗；最小尺寸 16px。\n- 反白版本用于深色背景。\n\n## 色彩\n\n- 主色 #7A5C3E，辅助色 #F4EFE6。\n\n## 禁止\n\n- 不拉伸、不描边、不更换内窗比例。\n',
    assumptions: ['商用前需完成商标检索与字体授权确认'],
    limitations: ['未做真实招牌打样与商标检索'],
  }, runCtx)
  assert.equal(result.ok, true)
  const scene = readJson(path.join(projectDir, '星野咖啡.logo'))
  assert.equal(scene.stage, 'kit')
  assert.equal(scene.concepts[0].selected, true)
  assert.equal(scene.selectedConceptId, scene.concepts[0].id)
  assert.equal(scene.palette.length, 3)
  assert.equal(scene.typography.families.length, 1)
  assert.ok(scene.artifacts.some((item) => item.name === '星野标识-反白.svg' && item.previewSvg))
  assert.equal(scene.files.guidelines, '品牌使用规范.md')
  assert.ok(fs.existsSync(path.join(projectDir, '品牌使用规范.md')))
  const report = fs.readFileSync(path.join(projectDir, '方案说明书.md'), 'utf8')
  assert.ok(report.includes('完整品牌套件'))
  assert.ok(report.includes('色彩规范'))
  assert.ok(report.includes('思源黑体'))
  assert.ok(report.includes('星野标识-单色黑.svg'))
  assert.ok(result.deliverables.some((item) => item.name === '品牌使用规范.md'))
  assert.ok(fs.statSync(path.join(projectDir, '星野咖啡.logo')).size < 1800 * 1024)
})

console.log('')
console.log('⑥ 回环 API 与项目读取')
const apiCtx = makeMockCtx({ llm: vision.llm })
const apiDispose = apply(apiCtx.ctx, config)
await check('回环路由：ping / status / library / svg / projects / 错误分支', async () => {
  const ping = await callRoute(apiCtx.routes.get('/logo/api/ping.js'), 'GET', '/logo/api/ping.js')
  assert.equal(ping.status, 200)
  assert.ok(ping.body.includes('__PLANB_LOGO_BOOT__'))
  assert.ok((ping.headers['content-type'] || '').includes('javascript'))

  const status = await callRoute(apiCtx.routes.get('/logo/api/status'), 'GET', '/logo/api/status?workspace=' + encodeURIComponent(workspace))
  assert.equal(status.status, 200)
  const statusJson = JSON.parse(status.body)
  assert.equal(statusJson.ok, true)
  assert.equal(statusJson.library.count, 1432)
  assert.equal(statusJson.python.available, true)
  assert.ok(Array.isArray(statusJson.backends))
  assert.equal(statusJson.vision.available, true)
  assert.equal(statusJson.workspace, workspace)
  assert.ok(statusJson.library.options || statusJson.library.markTypes)

  const library = await callRoute(apiCtx.routes.get('/logo/api/library'), 'POST', '/logo/api/library', { type: 'letterform', industry: 'payments-fintech', pageSize: 5, page: 0 })
  assert.equal(library.status, 200)
  const libraryJson = JSON.parse(library.body)
  assert.equal(libraryJson.ok, true)
  assert.ok(libraryJson.total >= 1)
  assert.ok(libraryJson.rows.length >= 1 && libraryJson.rows.length <= 5)
  assert.ok(fs.existsSync(libraryJson.rows[0].previewPath), '参考图预览路径应存在')

  const svg = await callRoute(apiCtx.routes.get('/logo/api/library/svg'), 'GET', '/logo/api/library/svg?file=stripe.svg')
  assert.equal(svg.status, 200)
  assert.ok((svg.headers['content-type'] || '').includes('image/svg+xml'))
  assert.ok(svg.body.startsWith('<svg'))
  const svgBad = await callRoute(apiCtx.routes.get('/logo/api/library/svg'), 'GET', '/logo/api/library/svg?file=..%2FSKILL.md')
  assert.equal(svgBad.status, 404)

  const projects = await callRoute(apiCtx.routes.get('/logo/api/projects'), 'GET', '/logo/api/projects?workspace=' + encodeURIComponent(workspace))
  assert.equal(projects.status, 200)
  const projectsJson = JSON.parse(projects.body)
  assert.equal(projectsJson.ok, true)
  const project = projectsJson.projects.find((item) => item.name === '星野咖啡')
  assert.ok(project, '应列出已保存的星野咖啡方案')
  assert.equal(project.stage, 'kit')
  assert.ok(project.thumbSvg.includes('<svg'))
  assert.ok(project.path.endsWith('星野咖啡.logo'))

  const badWorkspace = await callRoute(apiCtx.routes.get('/logo/api/projects'), 'GET', '/logo/api/projects?workspace=' + encodeURIComponent(path.join(outRoot, 'not-exist')))
  assert.equal(badWorkspace.status, 400)
  const wrongMethod = await callRoute(apiCtx.routes.get('/logo/api/status'), 'POST', '/logo/api/status')
  assert.equal(wrongMethod.status, 405)
})
apiDispose()

console.log('')
console.log('⑦ 客户端 bundle、方案解析与宿主核心接入')
await check('客户端 bundle 与关键注册标记', () => {
  const file = path.join(pluginRoot, 'client/index.js')
  assert.ok(fs.existsSync(file))
  const text = fs.readFileSync(file, 'utf8')
  assert.ok(fs.statSync(file).size <= 2.5 * 1024 * 1024)
  for (const marker of ['__ModuleLoader__.load', "id: 'planb-logo-design'", 'logo-preview', 'sidebar.panellist', 'planb-logo-design-page', 'flogo-scope', 'planb-logo/v1']) {
    assert.ok(text.includes(marker), 'bundle 缺少标记：' + marker)
  }
})
await check('client/scene 解析方案并拒绝损坏内容', () => {
  const scene = sceneModule.parseLogoScene(fs.readFileSync(path.join(projectDir, '星野咖啡.logo'), 'utf8'))
  assert.equal(scene.schema, 'planb-logo/v1')
  assert.equal(scene.stage, 'kit')
  assert.ok(scene.concepts[0].svgs.symbol.includes('<svg'))
  assert.ok(scene.artifacts.some((item) => item.previewSvg))
  assert.ok(sceneModule.svgDataUri('<svg xmlns="http://www.w3.org/2000/svg"></svg>').startsWith('data:image/svg+xml'))
  assert.throws(() => sceneModule.parseLogoScene('{bad json'), /JSON/)
  assert.throws(() => sceneModule.parseLogoScene(JSON.stringify({ schema: 'other/v1' })), /未知的方案格式/)
  const summary = sceneModule.conceptArtworkOf(scene.concepts[0], 'symbol')
  assert.ok(summary.includes('<svg'))
})
await check('宿主核心已接入 .logo 预览、工具提示词与插件目录', () => {
  const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8')
  assert.ok(read('packages/shared/src/types.ts').includes("| 'logo' |"))
  assert.ok(read('apps/server/src/preview.ts').includes("const LOGO = new Set(['logo'])"))
  assert.ok(read('apps/server/src/preview.ts').includes("kind: 'logo'"))
  const previewUi = read('apps/web/src/features/preview/DocumentPreview.tsx')
  assert.ok(previewUi.includes("logo: 'Logo 品牌方案'") && previewUi.includes("if (ext === 'logo') return 'logo'"))
  assert.ok(previewUi.includes("kind === 'logo'"))
  assert.ok(read('apps/web/src/lib/fileVisuals.ts').includes('(logo)$/i') && read('apps/web/src/lib/fileVisuals.ts').includes('Logo 品牌方案'))
  assert.ok(read('apps/web/src/lib/web-artifacts.ts').includes("ext === 'logo'"))
  assert.ok(read('apps/web/src/stores/app.ts').includes('hmold|logo'))
  assert.ok(read('apps/web/src/lib/host.ts').includes("add('planb-logo-design')"))
  assert.ok(read('apps/server/src/types.ts').includes("case 'logo_project_save'"))
  assert.ok(read('apps/server/src/prompt.ts').includes('planb-logo-design') && read('apps/server/src/prompt.ts').includes('概念检查点'))
  assert.ok(read('apps/server/src/decision-policy.ts').includes("'logo_guide'") && read('apps/server/src/decision-policy.ts').includes("return ['logo_']"))
  assert.ok(read('apps/server/src/users/catalog.ts').includes("'planb-logo-design'"))
  assert.ok(read('apps/web/src/features/chat/lib/richText.ts').includes('pack|logo'))
  assert.ok(read('apps/web/src/features/chat/parts/PresentFileCard.tsx').includes('hmold|logo'))
})

console.log('')
const failed = results.filter((item) => !item.ok)
console.log('结果：' + (results.length - failed.length) + ' / ' + results.length + ' 项通过')
if (failed.length) {
  console.log('未通过项：')
  for (const item of failed) console.log('  - ' + item.name + '：' + (item.error && item.error.message ? item.error.message : String(item.error)))
  console.log('调试产物保留在：' + outRoot)
  process.exitCode = 1
} else {
  fs.rmSync(outRoot, { recursive: true, force: true })
}
