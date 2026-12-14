/**
 * iuniva PCB 工程插件 · 宿主入口。
 *
 * 注册对话工具（扫描/解析/BOM/网络表/检查/报价）与页面用的回环 HTTP 接口 /pcb/api/*。
 * 所有读写限定在当前会话工作区内；只读原生工程文件，产物写入 <工作区>/pcb/<工程名>/。
 * 解析与规则都在同目录的领域模块里，本文件只做参数校验、缓存、输出与响应。
 */
import fs from 'node:fs'
import path from 'node:path'
import { loadProjectModel, resolveProjectTarget, scanWorkspace } from './model.js'
import { buildQuote, quoteInputsFromModel } from './quote.js'
import {
  summaryText, projectReport, bomMarkdown, bomCsv, netlistMarkdown, checksMarkdown,
  quoteMarkdown, quoteCsv,
} from './report.js'
import { GENERATE_DEFINITION, runGenerate } from './generate.js'
import { CIRCUIT_DEFINITION, runCircuitGenerate } from './circuit-tool.js'
import { FAB_DEFINITION, runFabExport } from './fab-export.js'
import { EPRJ3_DEFINITION, runEprj3Export } from './eprj3/tool.js'
import { resolveEprj3Target } from './eprj3/read.js'
import { ROUTE_DEFINITION, runRoute } from './freerouting.js'
import { SEARCH_DEFINITION, IMPORT_DEFINITION, EXPORT_DEFINITION, runPartSearch, runPartImport, runPartExport } from './parts-tool.js'
import { BOM_HEALTH_DEFINITION, runBomHealth } from './bom-tool.js'
import { SIMULATE_DEFINITION, MODEL_IMPORT_DEFINITION, runSimulate, runSimulation, runSimModelImport, importModelFile, deleteModelFile, simulationInfo } from './simulation.js'

const PLUGIN_ID = 'planb-pcb'
const OUTPUT_ROOT = 'pcb'
const MAX_JSON_BYTES = 8 * 1024 * 1024
const CACHE_TTL_MS = 30000
const CACHE_LIMIT = 8

const cache = new Map()

function loggerOf(ctx) {
  const logger = ctx && ctx.logger
  if (logger && typeof logger.info === 'function') return logger
  return { info: () => undefined, warn: () => undefined, error: () => undefined }
}

function isInside(root, target) {
  const relative = path.relative(root, target)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

function realInside(workspace, target) {
  let realWorkspace
  try {
    realWorkspace = fs.realpathSync(workspace)
  } catch {
    return false
  }
  let probe = target
  const rest = []
  while (!fs.existsSync(probe)) {
    const parent = path.dirname(probe)
    if (parent === probe) return false
    rest.unshift(path.basename(probe))
    probe = parent
  }
  let realProbe
  try {
    realProbe = fs.realpathSync(probe)
  } catch {
    return false
  }
  return isInside(realWorkspace, path.join(realProbe, ...rest))
}

function workspaceOf(runCtx) {
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (!workspace) throw new Error('缺少会话工作区，无法读取工程。')
  return path.resolve(workspace)
}

function settingsOf(config) {
  const source = config && typeof config === 'object' ? config : {}
  const number = (key, fallback) => {
    const value = Number(source[key])
    return Number.isFinite(value) && value > 0 ? value : fallback
  }
  return {
    currency: typeof source.currency === 'string' ? source.currency.toUpperCase() : 'CNY',
    defaultQuantity: Math.round(number('defaultQuantity', 10)),
    defaultLayers: Math.round(number('defaultLayers', 2)),
    minTraceWidthMm: number('minTraceWidthMm', 0.15),
    minDrillMm: number('minDrillMm', 0.2),
    maxBoardMm: number('maxBoardMm', 600),
  }
}

function parseOptions(settings) {
  return {
    currency: settings.currency,
    qty: settings.defaultQuantity,
    layers: settings.defaultLayers,
    minTraceWidthMm: settings.minTraceWidthMm,
    minDrillMm: settings.minDrillMm,
    maxBoardMm: settings.maxBoardMm,
  }
}

function modelFor(workspace, projectArg, settings) {
  const target = resolveProjectTarget(workspace, projectArg)
  let realTarget
  try {
    realTarget = fs.realpathSync(target.targetPath)
  } catch {
    throw new Error('工程路径不可读：' + projectArg)
  }
  if (!realInside(workspace, realTarget)) throw new Error('工程路径越出当前工作区，已拒绝读取。')
  const stat = fs.statSync(realTarget)
  const key = realTarget + ':' + stat.mtimeMs + ':' + settings.currency
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.model
  const model = loadProjectModel(target, parseOptions(settings))
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value)
  cache.set(key, { at: Date.now(), model })
  return model
}

function pickProject(workspace, settings) {
  const projects = scanWorkspace(workspace)
  if (!projects.length) {
    throw new Error('工作区里没有找到 .kicad_pro / .kicad_pcb / .kicad_sch / .eprj3 工程；请先把工程放进工作区。')
  }
  if (projects.length === 1) return projects[0].proFile || projects[0].boardFile || projects[0].dir
  throw new Error('工作区里有 ' + projects.length + ' 个工程，请在 project 参数里指定其中之一：' + projects.map((item) => item.name).join('、'))
}

function safeName(value, fallback) {
  const text = String(value || fallback || 'project').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || 'project').slice(0, 80)
}

function outputDir(workspace, model, name) {
  // eprj3 工程常与同名 tscircuit 工程相邻，报告目录加后缀，避免写进源工程目录。
  const suffix = !name && model.project && model.project.sourceFormat === 'eprj3' ? '-eprj3' : ''
  const dir = path.join(workspace, OUTPUT_ROOT, safeName(name || model.project.name) + suffix)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function writeText(dir, file, text) {
  const target = path.join(dir, file)
  fs.writeFileSync(target, text, 'utf8')
  return target
}

function deliverable(file, description) {
  try {
    const stat = fs.statSync(file)
    return {
      id: 'pcb-' + Math.random().toString(36).slice(2, 10),
      name: path.basename(file),
      path: file,
      kind: 'other',
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

function dedupeDeliverables(list) {
  return list.filter(Boolean)
}

function jsonResponse(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(body)
}

function queryOf(req) {
  try {
    return new URL(req.url || '/', 'http://127.0.0.1').searchParams
  } catch {
    return new URLSearchParams()
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_JSON_BYTES) {
        reject(new Error('请求体超过上限。'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      if (!text.trim()) return resolve({})
      try {
        resolve(JSON.parse(text))
      } catch {
        reject(new Error('请求体不是合法 JSON。'))
      }
    })
    req.on('error', reject)
  })
}

/**
 * 页面请求的工作区：显式传入时用它做包含性校验；只给工程路径时退到文件所在目录，
 * 这样右侧预览可以直接用 document.path 打开，不需要页面再传工作区。
 */
function routeWorkspace(query, targetPath) {
  const workspace = query.get('workspace') || ''
  if (workspace) return path.resolve(workspace)
  const target = String(targetPath || '').trim()
  if (!target) throw new Error('缺少 workspace 参数。')
  const absolute = path.resolve(target)
  // eprj3 的页/板源文件在 sch/、pcb/ 子目录里，默认工作区要退到工程根，否则会被判为越出工作区。
  if (/\.(esch2|epcb2|epan2)$/i.test(absolute)) {
    const resolved = resolveEprj3Target(absolute)
    if (resolved) return resolved.dir
  }
  return path.dirname(absolute)
}

function createApi(settings) {
  return async (req, res, kind) => {
    try {
      if (kind === 'ping') return jsonResponse(res, 200, { ok: true, plugin: PLUGIN_ID, version: '0.1.0' })
      if (kind === 'pingjs') {
        // 渲染层只对注入过脚本的宿主插件重写回环路径；这段脚本负责让 /pcb/api 前缀进入映射表。
        res.statusCode = 200
        res.setHeader('content-type', 'application/javascript; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        res.end('window.__PLANB_PCB_BOOT__=Date.now();')
        return undefined
      }
      const query = queryOf(req)
      if (kind === 'projects') {
        const workspace = routeWorkspace(query)
        const projects = scanWorkspace(workspace)
        return jsonResponse(res, 200, { ok: true, workspace, projects })
      }
      if (kind === 'project') {
        const projectPath = query.get('path') || ''
        if (!projectPath) throw new Error('缺少 path 参数。')
        const workspace = routeWorkspace(query, projectPath)
        const model = modelFor(workspace, projectPath, settings)
        return jsonResponse(res, 200, { ok: true, model })
      }
      if (kind === 'quote') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('报价接口只接受 POST。')
        const body = await readBody(req)
        const projectPath = String(body.path || '')
        if (!projectPath) throw new Error('缺少 path。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '')
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : path.dirname(path.resolve(projectPath))
        const model = modelFor(workspace, projectPath, settings)
        const inputs = body.inputs && typeof body.inputs === 'object' ? body.inputs : {}
        const merged = { ...quoteInputsFromModel(model), layers: settings.defaultLayers, qty: settings.defaultQuantity, ...inputs }
        const quote = buildQuote(merged, { currency: settings.currency })
        return jsonResponse(res, 200, { ok: true, quote })
      }
      if (kind === 'sim-info') {
        const rawPath = String(query.get('path') || '').trim()
        if (!rawPath) throw new Error('缺少 path 参数。')
        const explicitWorkspace = String(query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : projectDir
        if (!realInside(workspace, projectDir)) throw new Error('工程路径越出当前工作区，已拒绝读取。')
        const info = simulationInfo(projectDir)
        return jsonResponse(res, 200, { ok: true, info })
      }
      if (kind === 'sim-model-import') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('模型导入接口只接受 POST。')
        const body = await readBody(req)
        const rawPath = String(body.path || '').trim()
        if (!rawPath) throw new Error('缺少 path。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : projectDir
        if (!realInside(workspace, projectDir)) throw new Error('工程路径越出当前工作区，已拒绝写入。')
        const filename = String(body.filename || 'model.lib')
        const content = String(body.content || '')
        const imported = importModelFile(projectDir, filename, content)
        return jsonResponse(res, 200, { ok: true, models: imported.store.models, bindings: imported.store.bindings, imported: imported.imported })
      }
      if (kind === 'sim-model-delete') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('模型删除接口只接受 POST。')
        const body = await readBody(req)
        const rawPath = String(body.path || '').trim()
        if (!rawPath) throw new Error('缺少 path。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        if (!explicitWorkspace || !realInside(path.resolve(explicitWorkspace), projectDir)) throw new Error('工程路径越出当前工作区，已拒绝写入。')
        const store = deleteModelFile(projectDir, String(body.filename || ''))
        return jsonResponse(res, 200, { ok: true, models: store.models, bindings: store.bindings })
      }
      if (kind === 'simulate') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('仿真接口只接受 POST。')
        const body = await readBody(req)
        const rawPath = String(body.path || '').trim()
        if (!rawPath) throw new Error('缺少 path。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : projectDir
        if (!realInside(workspace, projectDir)) throw new Error('工程路径越出当前工作区，已拒绝读取。')
        const result = runSimulation(projectDir, {
          analysis: body.analysis,
          sources: body.sources,
          tran: body.tran,
          ac: body.ac,
          dc: body.dc,
          maxPoints: body.maxPoints,
        })
        return jsonResponse(res, 200, { ok: true, result })
      }
      return jsonResponse(res, 404, { ok: false, error: '未知接口。' })
    } catch (error) {
      const message = error && error.message ? String(error.message) : String(error)
      return jsonResponse(res, 400, { ok: false, error: message })
    }
  }
}

function toolContext(runCtx, settings) {
  const workspace = workspaceOf(runCtx)
  return { workspace, settings }
}

function projectArgOf(args, workspace, settings) {
  const value = args && typeof args.project === 'string' ? args.project.trim() : ''
  return value || pickProject(workspace, settings)
}

function outputNameOf(args) {
  return args && typeof args.name === 'string' ? args.name.trim() : ''
}

function toolDefinitions(settings) {
  const commonProject = { type: 'string', description: '工程路径：.kicad_pro / .kicad_pcb / .kicad_sch 或工程目录（相对工作区或工作区内绝对路径）；省略时要求工作区里只有一个工程。' }
  const commonName = { type: 'string', description: '输出子目录名（默认工程名），产物写到 <工作区>/pcb/<名字>/。' }
  return [
    {
      definition: CIRCUIT_DEFINITION,
      run: () => async (args, runCtx) => runCircuitGenerate(args, runCtx),
    },
    {
      definition: FAB_DEFINITION,
      run: () => async (args, runCtx) => runFabExport(args, runCtx),
    },
    {
      definition: EPRJ3_DEFINITION,
      run: () => async (args, runCtx) => runEprj3Export(args, runCtx, settings),
    },
    {
      definition: ROUTE_DEFINITION,
      run: () => async (args, runCtx) => runRoute(args, runCtx),
    },
    {
      definition: SEARCH_DEFINITION,
      run: () => async (args, runCtx) => runPartSearch(args, runCtx),
    },
    {
      definition: IMPORT_DEFINITION,
      run: () => async (args, runCtx) => runPartImport(args, runCtx),
    },
    {
      definition: EXPORT_DEFINITION,
      run: () => async (args, runCtx) => runPartExport(args, runCtx),
    },
    {
      definition: BOM_HEALTH_DEFINITION,
      run: () => async (args, runCtx) => runBomHealth(args, runCtx),
    },
    {
      definition: SIMULATE_DEFINITION,
      run: () => async (args, runCtx) => runSimulate(args, runCtx),
    },
    {
      definition: MODEL_IMPORT_DEFINITION,
      run: () => async (args, runCtx) => runSimModelImport(args, runCtx),
    },
    {
      definition: GENERATE_DEFINITION,
      run: () => async (args, runCtx) => runGenerate(args, runCtx, settings),
    },
    {
      definition: {
        name: 'pcb_project_scan',
        description: '扫描当前会话工作区里的原生 PCB 工程（.kicad_pro / .kicad_pcb / .kicad_sch 与立创EDA 专业版 .eprj3），返回工程列表与是否含原理图/PCB。不写文件。',
        parameters: { type: 'object', properties: {}, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const workspace = workspaceOf(runCtx)
          const projects = scanWorkspace(workspace)
          if (!projects.length) return { ok: true, output: '工作区里没有找到 PCB 工程。把 .kicad_pro（连同 .kicad_pcb / .kicad_sch）或 .eprj3 工程放进工作区后再扫描。', durationMs: Date.now() - started }
          const lines = ['工作区里的 PCB 工程（' + projects.length + ' 个）：', '']
          for (const item of projects) {
            lines.push('- **' + item.name + '** ' + (item.kind === 'eprj3' ? '· eprj3 ' : '') + (item.hasBoard ? '· PCB ' : '') + (item.hasSchematic ? '· 原理图' : ''))
            lines.push('  ' + item.dir)
          }
          lines.push('', '用法：pcb_project_inspect 传 project 参数即可生成报告与预览数据。')
          return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started }
        }
      },
    },
    {
      definition: {
        name: 'pcb_project_inspect',
        description: '解析一个 PCB 工程并生成完整报告与页面预览数据：板框/层叠/器件/焊盘/网络/BOM/检查/报价摘要。产物写到 <工作区>/pcb/<工程名>/project.json 与 report.md。',
        parameters: { type: 'object', properties: { project: commonProject, name: commonName }, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const jsonFile = writeText(dir, 'project.json', JSON.stringify(model, null, 2) + '\n')
          const reportFile = writeText(dir, 'report.md', projectReport(model))
          const files = dedupeDeliverables([
            deliverable(jsonFile, '页面预览数据（PcbProjectModel）'),
            deliverable(reportFile, '工程报告（Markdown）'),
          ])
          return {
            ok: true,
            output: summaryText(model) + '\n\n产物目录：' + path.relative(workspace, dir).split(path.sep).join('/') + '/',
            durationMs: Date.now() - started,
            deliverables: files,
            deliverable: files[0],
          }
        }
      },
    },
    {
      definition: {
        name: 'pcb_bom',
        description: '从原理图生成 BOM（按 值+封装 分组，含位号、数量、DNP），写到 <工作区>/pcb/<工程名>/bom.csv 与 bom.md。',
        parameters: { type: 'object', properties: { project: commonProject, name: commonName }, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const bom = model.bom || { rows: [], totals: {} }
          const csvFile = writeText(dir, 'bom.csv', bomCsv(model))
          const mdFile = writeText(dir, 'bom.md', bomMarkdown(model))
          const files = dedupeDeliverables([
            deliverable(csvFile, 'BOM（CSV）'),
            deliverable(mdFile, 'BOM（Markdown）'),
          ])
          const lines = ['## BOM · ' + (model.project.title || model.project.name), '', '共 ' + ((bom.totals && bom.totals.lines) || 0) + ' 行 / ' + ((bom.totals && bom.totals.components) || 0) + ' 件（DNP ' + ((bom.totals && bom.totals.dnp) || 0) + ' 件）。', '', '| 值 | 封装 | 数量 | 位号 |', '| --- | --- | --- | --- |']
          for (const row of (bom.rows || []).slice(0, 40)) lines.push('| ' + (row.value || '-') + ' | ' + (row.footprint || '-') + ' | ' + (row.qty || 0) + ' | ' + (row.refs || []).join('、') + ' |')
          if ((bom.rows || []).length > 40) lines.push('| …… | | | 其余 ' + ((bom.rows || []).length - 40) + ' 行见 CSV |')
          return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
        }
      },
    },
    {
      definition: {
        name: 'pcb_netlist',
        description: '导出网络表（网络 → 焊盘归属），写到 <工作区>/pcb/<工程名>/netlist.md。',
        parameters: { type: 'object', properties: { project: commonProject, name: commonName }, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const file = writeText(dir, 'netlist.md', netlistMarkdown(model))
          const files = dedupeDeliverables([deliverable(file, '网络表（Markdown）')])
          const nets = model.nets || []
          const top = nets.slice(0, 5).map((net) => net.name + '（' + (net.pinCount || 0) + '）').join('、')
          return {
            ok: true,
            output: '## 网络表 · ' + (model.project.title || model.project.name) + '\n\n共 ' + nets.length + ' 个网络。焊盘最多的网络：' + (top || '无') + '。\n\n完整网络表：' + path.join('pcb', safeName(outputNameOf(args) || model.project.name), 'netlist.md'),
            durationMs: Date.now() - started,
            deliverables: files,
            deliverable: files[0],
          }
        }
      },
    },
    {
      definition: {
        name: 'pcb_check',
        description: '做 PCB 设计检查（板框闭合、器件越界、线宽/孔径、单端网络、重复位号、缺封装等），写到 <工作区>/pcb/<工程名>/checks.md 与 checks.json。',
        parameters: { type: 'object', properties: { project: commonProject, name: commonName }, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const mdFile = writeText(dir, 'checks.md', checksMarkdown(model))
          const jsonFile = writeText(dir, 'checks.json', JSON.stringify(model.checks || { items: [], summary: {} }, null, 2) + '\n')
          const files = dedupeDeliverables([
            deliverable(mdFile, '设计检查（Markdown）'),
            deliverable(jsonFile, '设计检查（JSON）'),
          ])
          const summary = (model.checks && model.checks.summary) || {}
          return {
            ok: true,
            output: checksMarkdown(model),
            durationMs: Date.now() - started,
            deliverables: files,
            deliverable: files[0],
            resultMeta: { error: summary.error || 0, warn: summary.warn || 0, info: summary.info || 0 },
          }
        }
      },
    },
    {
      definition: {
        name: 'pcb_quote',
        description: '按板框尺寸/层数/数量/板厚/铜厚/表面处理/交期做规则化报价估算（不是厂商正式报价），写到 <工作区>/pcb/<工程名>/quote.md 与 quote.csv。',
        parameters: {
          type: 'object',
          properties: {
            project: commonProject,
            name: commonName,
            quantity: { type: 'number', description: '数量（片），默认取插件配置。' },
            layers: { type: 'number', description: '层数，默认取工程铜层数或插件配置。' },
            thicknessMm: { type: 'number', description: '板厚 mm，默认 1.6。' },
            copperOz: { type: 'number', description: '铜厚 oz（1/2/3），默认 1。' },
            surface: { type: 'string', description: '表面处理：HASL / LeadFree-HASL / ENIG / OSP / Immersion-Silver，默认 HASL。' },
            leadTimeDays: { type: 'number', description: '交期（天），默认 5。' },
          },
          additionalProperties: false,
        },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const inputs = {
            ...quoteInputsFromModel(model),
            qty: Number(args.quantity) || local.defaultQuantity,
            layers: Number(args.layers) || (model.board && model.board.copperLayerCount) || local.defaultLayers,
            thicknessMm: Number(args.thicknessMm) || (model.board && model.board.thicknessMm) || 1.6,
            copperOz: Number(args.copperOz) || 1,
            surface: typeof args.surface === 'string' ? args.surface : 'HASL',
            leadTimeDays: Number(args.leadTimeDays) || 5,
          }
          const quote = buildQuote(inputs, { currency: local.currency })
          const dir = outputDir(workspace, model, outputNameOf(args))
          const mdFile = writeText(dir, 'quote.md', quoteMarkdown(quote))
          const csvFile = writeText(dir, 'quote.csv', quoteCsv(quote))
          const files = dedupeDeliverables([
            deliverable(mdFile, '报价估算（Markdown）'),
            deliverable(csvFile, '报价估算（CSV）'),
          ])
          return { ok: true, output: quoteMarkdown(quote), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
        }
      },
    },
  ]
}

export function apply(ctx, config) {
  const settings = settingsOf(config)
  const logger = loggerOf(ctx)
  const disposers = []
  const registerTool = (item) => {
    // 工具定义里 run 返回真正的处理函数；宿主只接受 (args, runCtx) 形态。
    const run = async (args, runCtx) => {
      const handler = await item.run()
      if (typeof handler !== 'function') throw new Error('PCB 工具处理器无效：' + item.definition.name)
      return handler(args || {}, runCtx || {})
    }
    disposers.push(ctx.tools.register({ definition: item.definition, run }))
  }
  for (const item of toolDefinitions(settings)) registerTool(item)

  if (ctx.webServer) {
    const api = createApi(settings)
    const routes = {
      '/pcb/api/ping': 'ping',
      '/pcb/api/ping.js': 'pingjs',
      '/pcb/api/projects': 'projects',
      '/pcb/api/project': 'project',
      '/pcb/api/quote': 'quote',
      '/pcb/api/sim-info': 'sim-info',
      '/pcb/api/simulate': 'simulate',
      '/pcb/api/sim-model-import': 'sim-model-import',
      '/pcb/api/sim-model-delete': 'sim-model-delete',
    }
    for (const [routePath, kind] of Object.entries(routes)) {
      try {
        disposers.push(ctx.webServer.register({ kind: 'exact', path: routePath, handler: (req, res) => api(req, res, kind) }))
      } catch (error) {
        logger.warn('PCB 接口注册失败：' + routePath + ' ' + String(error))
      }
    }
    // 渲染层通过注入脚本感知回环前缀；没有它，页面 fetch('/pcb/api/*') 不会被重写。
    if (typeof ctx.webServer.tapIndex === 'function') {
      try {
        disposers.push(ctx.webServer.tapIndex((html) => {
          const source = String(html)
          if (source.includes('/pcb/api/ping.js')) return source
          const tag = '<script src="/pcb/api/ping.js"></script>'
          return source.includes('</body>') ? source.replace('</body>', tag + '</body>') : source + tag
        }))
      } catch (error) {
        logger.warn('PCB 回环前缀注入失败：' + String(error))
      }
    }
  } else {
    logger.warn('宿主未提供 webServer，页面回环接口不可用；对话工具仍可用。')
  }

  logger.info('PCB 工程插件已就绪：' + (toolDefinitions(settings).length) + ' 个工具 + /pcb/api 接口')
  return () => {
    for (const dispose of disposers) {
      try { if (typeof dispose === 'function') dispose() } catch (error) { logger.warn('PCB 插件清理失败：' + String(error)) }
    }
  }
}

export default { apply }