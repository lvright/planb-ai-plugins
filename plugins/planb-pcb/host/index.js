/**
 * iuniva PCB 工程插件 · 宿主入口。
 *
 * 注册对话工具（扫描/解析/BOM/网络表/检查/报价）与页面用的回环 HTTP 接口 /pcb/api/*。
 * 预览只读源板，手工补线另存为独立副本。解析和规则位于同目录的领域模块。
 */
import fs from 'node:fs'
import path from 'node:path'
import { loadProjectModel, resolveProjectTarget, scanWorkspace } from './model.js'
import { routeCopy } from './route-copy.js'
import { schematicCopy } from './schematic-copy.js'
import { assemblyModels } from './assembly-models.js'
import { projectSync } from './project-sync.js'
import { builtinErc, nativeErc } from './native-erc.js'
import { networkSync } from './network-sync.js'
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
import { kicadRuntimeInfo } from './kicad-runtime.js'
import { ensureKicadRuntime, kicadInstallInfo } from './kicad-install.js'
import { inspectProject, strictField } from './acceptance.js'
import { KNOWLEDGE_DEFINITION, queryDesignKnowledge } from './design-knowledge.js'
import { drcCheckItems, readKiCadDrcReport } from './drc-report.js'
import { ASSEMBLY_PROFILES, assemblyProfileOf } from './assembly-profile.js'
import { SNAPSHOT_DEFINITION, runPcbSnapshot } from './pcb-snapshot.js'
import { CONTRACT_DEFINITION, runContractGenerate } from './contract-tool.js'
import { CAPABILITIES_DEFINITION, runCompilerCapabilities } from './compiler-capabilities.js'
import { SKIDL_DEFINITION, runSkidlContract } from './skidl-tool.js'
import { PLACEMENT_CANDIDATE_DEFINITION, runPlacementCandidate } from './placement-candidate.js'
import { CANDIDATE_GATE_DEFINITION, runCandidateGate } from './candidate-gate.js'
import { DRC_REPAIR_LOOP_DEFINITION, runDrcRepairLoop } from './drc-repair-loop.js'

const PLUGIN_ID = 'planb-pcb'
const OUTPUT_ROOT = 'pcb'
const MAX_JSON_BYTES = 8 * 1024 * 1024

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

export function settingsOf(config) {
  const source = config && typeof config === 'object' ? config : {}
  const number = (key, fallback) => {
    const value = Number(source[key])
    return Number.isFinite(value) && value > 0 ? value : fallback
  }
  const profile = assemblyProfileOf(source.assemblyProfile)
  const threshold = (key) => {
    const value = Number(source[key])
    if (!Number.isFinite(value) || value <= 0) return profile.thresholds[key]
    if (profile.key === 'machine' && Math.abs(value - ASSEMBLY_PROFILES.hand.thresholds[key]) < 1e-9) return profile.thresholds[key]
    return value
  }
  return {
    currency: typeof source.currency === 'string' ? source.currency.toUpperCase() : 'CNY',
    defaultQuantity: Math.round(number('defaultQuantity', 10)),
    defaultLayers: Math.round(number('defaultLayers', 2)),
    assemblyProfile: profile.key,
    strict: source.acceptance === 'strict',
    minTraceWidthMm: threshold('minTraceWidthMm'),
    minDrillMm: number('minDrillMm', 0.2),
    minClearanceMm: threshold('minClearanceMm'),
    minViaPadClearanceMm: threshold('minViaPadClearanceMm'),
    minTracePadClearanceMm: threshold('minTracePadClearanceMm'),
    connectorReworkClearanceMm: threshold('connectorReworkClearanceMm'),
    minAnnularRingMm: threshold('minAnnularRingMm'),
    minEdgeClearanceMm: threshold('minEdgeClearanceMm'),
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
    minClearanceMm: settings.minClearanceMm,
    minViaPadClearanceMm: settings.minViaPadClearanceMm,
    minTracePadClearanceMm: settings.minTracePadClearanceMm,
    connectorReworkClearanceMm: settings.connectorReworkClearanceMm,
    minAnnularRingMm: settings.minAnnularRingMm,
    minEdgeClearanceMm: settings.minEdgeClearanceMm,
    maxBoardMm: settings.maxBoardMm,
    assemblyProfile: settings.assemblyProfile,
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
  // 工程索引的时间戳不能代表附属板文件和图纸的版本。
  return loadProjectModel(target, parseOptions(settings))
}

function pickProject(workspace, settings) {
  const projects = scanWorkspace(workspace)
  if (!projects.length) {
    throw new Error('工作区里没有找到可用的 PCB 工程；请先把 KiCad 工程或立创EDA 专业版工程放进工作区。')
  }
  if (projects.length === 1) return projects[0].proFile || projects[0].boardFile || projects[0].dir
  throw new Error('工作区里有 ' + projects.length + ' 个工程，请指定要处理的工程：' + projects.map((item) => item.name).join('、'))
}

function safeName(value, fallback) {
  const text = String(value || fallback || '电路板工程').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || '电路板工程').slice(0, 80)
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
        reject(new Error('提交的内容无法识别，请重试。'))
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
      const query = queryOf(req)
      if (kind === 'ping') return jsonResponse(res, 200, { ok: true, plugin: PLUGIN_ID, version: '0.13.0' })
      if (kind === 'kicad-runtime') return jsonResponse(res, 200, { ok: true, runtime: { ...kicadRuntimeInfo(query.get('workspace') || ''), install: kicadInstallInfo() } })
      if (kind === 'kicad-runtime-prepare') {
        if (req.method !== 'POST') throw new Error('KiCad 运行时准备请求未正确处理。')
        const body = await readBody(req)
        return jsonResponse(res, 200, { ok: true, runtime: await ensureKicadRuntime({ force: body?.force === true }) })
      }
      if (kind === 'pingjs') {
        // 渲染层只对注入过脚本的宿主插件重写回环路径；这段脚本负责让 /pcb/api 前缀进入映射表。
        res.statusCode = 200
        res.setHeader('content-type', 'application/javascript; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        res.end('window.__PLANB_PCB_BOOT__=Date.now();')
        return undefined
      }
      if (kind === 'projects') {
        const workspace = routeWorkspace(query)
        const projects = scanWorkspace(workspace)
        return jsonResponse(res, 200, { ok: true, workspace, projects })
      }
      if (kind === 'project') {
        const projectPath = query.get('path') || ''
        if (!projectPath) throw new Error('缺少工程路径。')
        const workspace = routeWorkspace(query, projectPath)
        const model = modelFor(workspace, projectPath, settings)
        return jsonResponse(res, 200, { ok: true, model })
      }
      if (kind === 'erc' || kind === 'network-sync') {
        if (req.method !== 'POST' || req.headers?.['x-pcb-edit'] !== '1' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
          throw new Error('请通过工作台提交原生检查请求。')
        }
        const body = await readBody(req)
        const ext = kind === 'erc' ? /\.kicad_sch$/i : /\.kicad_pcb$/i
        if (typeof body?.path !== 'string' || !path.isAbsolute(body.path) || !ext.test(body.path)) throw new Error('工程路径无效。')
        const source = modelFor(path.dirname(body.path), body.path, settings)
        if (!source.project.nativeRevision || source.project.nativeRevision !== body.nativeRevision) throw new Error('工程已变化或子图不完整，请重新解析。')
        // 原生检查依赖 KiCad CLI。准备过程可下载到用户目录，不改系统安装，也不会阻塞插件初始化。
        await ensureKicadRuntime()
        let result
        if (kind === 'erc') {
          try {
            result = { report: await nativeErc(source.project) }
          } catch (error) {
            // 没有 KiCad CLI 时返回可审计的基础检查结果，让用户能看到未连接、重复位号和封装缺失。
            // builtinErc 明确标注 native=false，绝不把降级结果伪装成原生 ERC。
            if (!/未找到 KiCad 命令行工具/.test(String(error?.message || error))) throw error
            result = { report: builtinErc(source.project), nativeError: String(error.message || error) }
          }
        } else {
          result = await networkSync(body, source, parseOptions(settings))
        }
        return jsonResponse(res, 200, { ok: true, ...result })
      }
      if (kind === 'assembly-models') {
        if (req.method !== 'POST' || req.headers?.['x-pcb-edit'] !== '1' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
          throw new Error('请通过工作台加载本地装配模型。')
        }
        const body = await readBody(req)
        if (typeof body?.path !== 'string' || !path.isAbsolute(body.path) || !/\.(kicad_pcb|epcb2)$/i.test(body.path)) throw new Error('请指定已打开的 PCB 文件。')
        const source = modelFor(routeWorkspace(new URLSearchParams(), body.path), body.path, settings)
        const result = await assemblyModels(source, body.revision)
        return jsonResponse(res, 200, { ok: true, ...result })
      }
      if (kind === 'project-sync') {
        if (req.method !== 'POST' || req.headers?.['x-pcb-edit'] !== '1' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
          throw new Error('请通过图板核对页提交请求。')
        }
        const body = await readBody(req)
        if (typeof body?.path !== 'string' || !path.isAbsolute(body.path) || !/\.kicad_pcb$/i.test(body.path)) throw new Error('请指定已打开的 PCB 文件。')
        const source = modelFor(path.dirname(body.path), body.path, settings)
        return jsonResponse(res, 200, { ok: true, ...projectSync(body, source, parseOptions(settings)) })
      }
      if (kind === 'schematic-copy') {
        if (req.method !== 'POST' || req.headers?.['x-pcb-edit'] !== '1' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
          throw new Error('请通过原理图工作台提交修改。')
        }
        const body = await readBody(req)
        if (typeof body?.path !== 'string' || !path.isAbsolute(body.path) || !/\.kicad_sch$/i.test(body.path)) throw new Error('请指定已打开的原理图文件。')
        const source = modelFor(path.dirname(body.path), body.path, settings)
        return jsonResponse(res, 200, { ok: true, model: schematicCopy(body, source, parseOptions(settings)) })
      }
      if (kind === 'route-copy' || kind === 'pair-route') {
        if (req.method !== 'POST' || req.headers?.['x-pcb-edit'] !== '1' || !/^application\/json\b/i.test(req.headers['content-type'] || '')) {
          throw new Error('请通过 PCB 工作台发送补线请求。')
        }
        const body = await readBody(req)
        if (typeof body?.path !== 'string' || !path.isAbsolute(body.path) || !/\.(kicad_pcb|epcb2)$/i.test(body.path)) throw new Error('请指定已打开的板文件。')
        const model = modelFor(routeWorkspace(new URLSearchParams(), body.path), body.path, settings)
        if (kind === 'pair-route' && (body.preview !== true || !body.plan)) throw new Error('差分规划只接受带参数的预检。')
        const result = routeCopy(body, model, parseOptions(settings), kind === 'pair-route')
        return jsonResponse(res, 200, { ok: true, ...result })
      }
      if (kind === 'quote') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('报价请求未正确处理，请重试。')
        const body = await readBody(req)
        const projectPath = String(body.path || '')
        if (!projectPath) throw new Error('缺少工程路径。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '')
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : path.dirname(path.resolve(projectPath))
        const model = modelFor(workspace, projectPath, settings)
        const inputs = body.inputs && typeof body.inputs === 'object' ? body.inputs : {}
        const merged = { ...quoteInputsFromModel(model), layers: model.board?.copperLayerCount || settings.defaultLayers, qty: settings.defaultQuantity, ...inputs }
        const quote = buildQuote(merged, { currency: settings.currency })
        return jsonResponse(res, 200, { ok: true, quote })
      }
      if (kind === 'sim-info') {
        const rawPath = String(query.get('path') || '').trim()
        if (!rawPath) throw new Error('缺少工程路径。')
        const explicitWorkspace = String(query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : projectDir
        if (!realInside(workspace, projectDir)) throw new Error('工程路径越出当前工作区，已拒绝读取。')
        const info = simulationInfo(projectDir)
        return jsonResponse(res, 200, { ok: true, info })
      }
      if (kind === 'sim-model-import') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('模型导入请求未正确处理，请重试。')
        const body = await readBody(req)
        const rawPath = String(body.path || '').trim()
        if (!rawPath) throw new Error('缺少工程路径。')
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
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('模型删除请求未正确处理，请重试。')
        const body = await readBody(req)
        const rawPath = String(body.path || '').trim()
        if (!rawPath) throw new Error('缺少工程路径。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        if (!explicitWorkspace || !realInside(path.resolve(explicitWorkspace), projectDir)) throw new Error('工程路径越出当前工作区，已拒绝写入。')
        const store = deleteModelFile(projectDir, String(body.filename || ''))
        return jsonResponse(res, 200, { ok: true, models: store.models, bindings: store.bindings })
      }
      if (kind === 'simulate') {
        if ((req.method || 'GET').toUpperCase() !== 'POST') throw new Error('仿真请求未正确处理，请重试。')
        const body = await readBody(req)
        const rawPath = String(body.path || '').trim()
        if (!rawPath) throw new Error('缺少工程路径。')
        const explicitWorkspace = String(body.workspace || query.get('workspace') || '').trim()
        const resolved = explicitWorkspace ? path.resolve(explicitWorkspace, rawPath) : path.resolve(rawPath)
        const projectDir = path.extname(resolved) ? path.dirname(resolved) : resolved
        const workspace = explicitWorkspace ? path.resolve(explicitWorkspace) : projectDir
        if (!realInside(workspace, projectDir)) throw new Error('工程路径越出当前工作区，已拒绝读取。')
        const result = runSimulation(projectDir, {
          analysis: body.analysis,
          sources: body.sources,
          bindings: body.bindings,
          tran: body.tran,
          ac: body.ac,
          dc: body.dc,
          maxPoints: body.maxPoints,
          bindings: body.bindings,
        })
        return jsonResponse(res, 200, { ok: true, result })
      }
      return jsonResponse(res, 404, { ok: false, error: '请求无法处理。' })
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
  const commonProject = { type: 'string', description: '工程路径：KiCad 工程文件、立创EDA 专业版工程文件或工程目录（相对工作区或工作区内绝对路径）；省略时要求工作区里只有一个工程。' }
  const commonName = { type: 'string', description: '输出子目录名（默认工程名，建议用中文命名），产物写到 <工作区>/pcb/<名字>/。' }
  return [
    {
      definition: KNOWLEDGE_DEFINITION,
      run: async () => async (args) => queryDesignKnowledge(args),
    },
    {
      definition: CIRCUIT_DEFINITION,
      run: () => async (args, runCtx) => runCircuitGenerate(args, runCtx, settings),
    },
    {
      definition: CONTRACT_DEFINITION,
      run: () => async (args, runCtx) => runContractGenerate(args, runCtx, settings),
    },
    {
      definition: CAPABILITIES_DEFINITION,
      run: async () => async (args, runCtx) => runCompilerCapabilities(runCtx),
    },
    {
      definition: SKIDL_DEFINITION,
      run: () => async (args, runCtx) => runSkidlContract(args, runCtx),
    },
    {
      definition: PLACEMENT_CANDIDATE_DEFINITION,
      run: () => async (args, runCtx) => runPlacementCandidate(args, runCtx),
    },
    {
      definition: CANDIDATE_GATE_DEFINITION,
      run: () => async (args, runCtx) => runCandidateGate(args, runCtx, settings),
    },
    {
      definition: DRC_REPAIR_LOOP_DEFINITION,
      run: () => async (args, runCtx) => runDrcRepairLoop(args, runCtx),
    },
    {
      definition: FAB_DEFINITION,
      run: () => async (args, runCtx) => runFabExport(args, runCtx, settings),
    },
    {
      definition: EPRJ3_DEFINITION,
      run: () => async (args, runCtx) => runEprj3Export(args, runCtx, settings),
    },
    {
      definition: ROUTE_DEFINITION,
      run: () => async (args, runCtx) => runRoute(args, runCtx, settings),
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
        description: '扫描当前会话工作区里的 PCB 工程（KiCad 工程与立创EDA 专业版工程），返回工程列表与是否含原理图/PCB。不写文件。',
        parameters: { type: 'object', properties: {}, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const workspace = workspaceOf(runCtx)
          const projects = scanWorkspace(workspace)
          if (!projects.length) return { ok: true, output: '工作区里没有找到 PCB 工程。把 KiCad 工程（含原理图与 PCB）或立创EDA 专业版工程放进工作区后再扫描。', durationMs: Date.now() - started }
          const lines = ['工作区里的 PCB 工程（' + projects.length + ' 个）：', '']
          for (const item of projects) {
            lines.push('- **' + item.name + '** ' + (item.kind === 'eprj3' ? '· 立创EDA 专业版工程 ' : '') + (item.hasBoard ? '· PCB ' : '') + (item.hasSchematic ? '· 原理图' : ''))
            lines.push('  ' + item.dir)
          }
          lines.push('', '下一步：用 pcb_project_inspect 指定上面的工程，即可生成工程报告与预览数据。')
          return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started }
        }
      },
    },
    {
  definition: {
        name: 'pcb_project_inspect',
        description: '解析一个 PCB 工程并生成工程报告与页面预览数据：板框/层叠/器件/焊盘/网络/BOM/检查/报价摘要。交付物写到 <工作区>/pcb/<工程名>/，主文件为 工程报告.md。',
        parameters: {
          type: 'object',
          properties: {
            project: commonProject,
            name: commonName,
          },
          additionalProperties: false,
        },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          writeText(dir, 'project.json', JSON.stringify(model, null, 2) + '\n')
          const reportFile = writeText(dir, '工程报告.md', projectReport(model))
          const files = dedupeDeliverables([
            deliverable(reportFile, '工程报告（含板框、器件、检查与报价摘要）'),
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
        description: '从原理图生成物料清单，按值、封装、料号、规格及装配状态分组，核对 PCB 位号及属性差异。输出物料清单表格与说明。',
        parameters: { type: 'object', properties: { project: commonProject, name: commonName }, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const bom = model.bom || { rows: [], totals: {} }
          const csvFile = writeText(dir, '物料清单.csv', bomCsv(model))
          const mdFile = writeText(dir, '物料清单.md', bomMarkdown(model))
          const files = dedupeDeliverables([
            deliverable(csvFile, '物料清单（表格）'),
            deliverable(mdFile, '物料清单（说明）'),
          ])
          const { components = 0, dnp = 0 } = bom.totals
          const pending = (bom.audit || []).filter((item) => item.issues.length)
          const lines = ['## BOM · ' + (model.project.title || model.project.name), '',
            '共 ' + bom.rows.length + ' 行，' + components + ' 件，含不贴装 ' + dnp + ' 件。']
          if (pending.length) lines.push('', '有 ' + pending.length + ' 个位号待核对，涉及 ' + pending.slice(0, 12).map((item) => item.ref).join('、') +
            (pending.length > 12 ? ' 等' : '') + '。请查看清单说明后再采购。')
          lines.push('', '| 位号 | 数量 | 值与规格 | 封装 | 制造商料号 | 供应商料号 | 装配与核对 |', '| --- | --- | --- | --- | --- | --- | --- |')
          for (const row of bom.rows.slice(0, 40)) {
            const fields = [row.refs.join('、'), row.qty, [row.value, row.tolerance, row.voltage, row.power].filter(Boolean).join(' '),
              row.footprint, row.mpn, row.supplierCode, [row.dnp ? '不贴装' : '', row.onBoard === false ? '不上板' : '', row.review].filter(Boolean).join('、')]
            lines.push('| ' + fields.map((field) => String(field || '—').replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ')).join(' | ') + ' |')
          }
          if (bom.rows.length > 40) lines.push('', '其余 ' + (bom.rows.length - 40) + ' 行见物料清单表格。')
          return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
        }
      },
    },
    {
      definition: {
        name: 'pcb_netlist',
        description: '导出网络表（网络 → 焊盘归属），写到 <工作区>/pcb/<工程名>/网络表.md。',
        parameters: { type: 'object', properties: { project: commonProject, name: commonName }, additionalProperties: false },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const file = writeText(dir, '网络表.md', netlistMarkdown(model))
          const files = dedupeDeliverables([deliverable(file, '网络表（网络与焊盘归属）')])
          const nets = model.nets || []
          const top = nets.slice(0, 5).map((net) => net.name + '（' + (net.pinCount || 0) + '）').join('、')
          return {
            ok: true,
            output: '## 网络表 · ' + (model.project.title || model.project.name) + '\n\n共 ' + nets.length + ' 个网络。焊盘最多的网络：' + (top || '无') + '。\n\n完整网络表：' + path.join('pcb', safeName(outputNameOf(args) || model.project.name), '网络表.md'),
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
        description: 'PCB 设计检查，定位短路、异网间距、未连通焊盘与飞线、孔环、铜到板边、线宽和孔径；同时检查射频模组下方铜、过孔到焊盘、走线到焊盘、电源线宽、连接器返修空间和位号丝印位置，输出 <工作区>/pcb/<工程名>/检查报告.md。默认执行原生 ERC、DRC 和图板一致性检查，未通过必须修复后重新检查，外部报告不作为签收依据，也可用 drcReport 导入已有 KiCad DRC JSON；原生 DRC 与内置检查不能互相替代。',
        parameters: {
          type: 'object',
          properties: {
            project: commonProject,
            name: commonName,
            strict: strictField,
            drcReport: { type: 'string', description: '可选：KiCad DRC JSON 路径（绝对路径或工作区内相对路径）；导入后合并到检查报告，并校验报告对应同一块板。' },
            nativeDrc: { type: 'boolean', description: '默认 true：本机找到 KiCad CLI 时运行原生 DRC 并合并；设为 false 可跳过。' },
          },
          additionalProperties: false,
        },
      },
      run: async () => {
        return async (args, runCtx) => {
          const started = Date.now()
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          const imported = args.drcReport ? drcCheckItems(readKiCadDrcReport(path.resolve(workspace, args.drcReport)), model.project) : undefined
          const acceptance = await inspectProject(model, { workspace, dir, imported, strict: local.strict || args.strict === true, enabled: args.nativeDrc !== false })
          const mdFile = writeText(dir, '检查报告.md', checksMarkdown(model))
          writeText(dir, 'checks.json', JSON.stringify(model.checks || { items: [], summary: {} }, null, 2) + '\n')
          const files = dedupeDeliverables([
            deliverable(mdFile, '设计检查报告'),
          ])
          const summary = (model.checks && model.checks.summary) || {}
          return {
            ok: acceptance.accepted,
            output: checksMarkdown(model),
            durationMs: Date.now() - started,
            deliverables: files,
            deliverable: files[0],
            resultMeta: { ...acceptance, error: summary.error || 0, warn: summary.warn || 0, info: summary.info || 0 },
          }
        }
      },
    },
    {
      definition: {
        name: 'pcb_quote',
        description: '按板框尺寸/层数/数量/板厚/铜厚/表面处理/交期做规则化报价估算（不是厂商正式报价），写到 <工作区>/pcb/<工程名>/报价单.md 与 报价明细.csv。',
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
          const mdFile = writeText(dir, '报价单.md', quoteMarkdown(quote))
          const csvFile = writeText(dir, '报价明细.csv', quoteCsv(quote))
          const files = dedupeDeliverables([
            deliverable(mdFile, '报价单'),
            deliverable(csvFile, '报价明细表'),
          ])
          return { ok: true, output: quoteMarkdown(quote), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
        }
      },
    },
    {
      definition: SNAPSHOT_DEFINITION,
      run: async () => {
        return async (args, runCtx) => {
          const { workspace, settings: local } = toolContext(runCtx, settings)
          const model = modelFor(workspace, projectArgOf(args, workspace, local), local)
          const dir = outputDir(workspace, model, outputNameOf(args))
          return runPcbSnapshot({ workspace, dir, model, args })
        }
      },
    },
  ]
}

export function apply(ctx, config) {
  const settings = settingsOf(config)
  const logger = loggerOf(ctx)
  const disposers = []
  // 启用插件时后台准备 KiCad CLI。已有系统或缓存运行时会立即返回，缺失时不阻塞宿主启动。
  void ensureKicadRuntime().then((status) => {
    if (status.status === 'failed' || status.status === 'unsupported') logger.warn('KiCad CLI 未能自动准备：' + status.message)
  }).catch((error) => logger.warn('KiCad CLI 准备异常：' + String(error?.message || error)))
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
      '/pcb/api/kicad-runtime': 'kicad-runtime',
      '/pcb/api/kicad-runtime-prepare': 'kicad-runtime-prepare',
      '/pcb/api/projects': 'projects',
      '/pcb/api/project': 'project',
      '/pcb/api/route-copy': 'route-copy',
      '/pcb/api/pair-route': 'pair-route',
      '/pcb/api/schematic-copy': 'schematic-copy',
      '/pcb/api/assembly-models': 'assembly-models',
      '/pcb/api/project-sync': 'project-sync',
      '/pcb/api/network-sync': 'network-sync',
      '/pcb/api/erc': 'erc',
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
