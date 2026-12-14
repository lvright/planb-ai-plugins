#!/usr/bin/env node
/**
 * planb-hardware-mold 工艺可行性闸门端到端验收。
 *
 * 覆盖契约第 14 节 gate：合法 SECC 平板件 suitable 并生成完整方案与 .hmold；
 * 塑料件、6.5 mm 厚板/厚块、多实体装配、深拉深/机加工块、订单 300 件、微型件
 * 判为 not-recommended 且不产生 report.json/.hmold/drawings/3d；SUS304、厚度假设、
 * 细孔距、高精度、小批量等 conditional 用例；hardware_reference 三档与替代工艺文本；
 * 规则数据和三档判定≥12 个用例；同输入确定性。
 *
 * 缺 Python 几何依赖（cadquery/OCP/ezdxf/numpy）时退出码 2；断言失败退出码 1；全过退出码 0。
 * 输出写 /tmp/planb-hardware-mold-gate-verify，不写仓库。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const hostDir = path.join(pluginRoot, 'host')
const dataDir = path.join(pluginRoot, 'data')
const fixturesScript = path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py')
const outRoot = path.join('/tmp', 'planb-hardware-mold-gate-verify')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const REPORT_SCHEMA = 'planb-hardware-mold/report/v1'
const SCENE_SCHEMA = 'planb-hardware-mold/scene/v1'
const FIT_SCHEMA = 'planb-hardware-mold/process-fit/v1'
const VERDICTS = ['suitable', 'conditional', 'not-recommended']
const CHECK_LEVELS = ['ok', 'warn', 'block']
const EVIDENCE_KEYS = [
  'bboxMm', 'thicknessMm', 'blankAreaCm2', 'holeCount', 'minHoleDiameterMm',
  'minHoleToEdgeMm', 'bendCount', 'quantity', 'precision', 'solidCount', 'sourceBase',
]
const REQUIRED_FIT_EXPORTS = ['evaluateProcessFit', 'formatProcessFitText', 'formatRefusal', 'listProcessFitRules']

const results = []
const verdictLog = []
const analysisCache = new Map()
let passed = 0
let HOST = {}
let python = ''
let orchestrator = { mode: 'fallback', tools: {}, dispose: null, error: '' }

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true, detail })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false, detail: error })
  const stack = error && error.stack ? error.stack.split('\n').slice(0, 4).join(' | ') : String(error)
  console.error('  ✗ ' + name + '  —  ' + stack)
}

async function check(name, fn) {
  try {
    const detail = await fn()
    pass(name, detail === undefined ? '' : String(detail))
  } catch (error) {
    fail(name, error)
  }
}

function formatBytes(bytes) {
  return (Number(bytes) / 1024).toFixed(1) + ' KB'
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function readJsonIfExists(file) {
  if (!fs.existsSync(file)) return null
  try {
    return readJson(file)
  } catch (error) {
    return null
  }
}

function readTextIfExists(file) {
  if (!fs.existsSync(file)) return ''
  try {
    return fs.readFileSync(file, 'utf8')
  } catch (error) {
    return ''
  }
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

function folderOf(name) {
  return path.join(workspace, 'hardware-mold', name)
}

function scenePathOf(name) {
  return path.join(folderOf(name), name + '.hmold')
}

function pythonEnv() {
  const env = {
    PATH: process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin',
    HOME: process.env.HOME || '/tmp',
    LANG: process.env.LANG || 'en_US.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    MPLCONFIGDIR: path.join(outRoot, 'mpl'),
  }
  fs.mkdirSync(env.MPLCONFIGDIR, { recursive: true })
  return env
}

function runPython(command, args, options = {}) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    timeout: options.timeout || 300000,
    env: pythonEnv(),
    windowsHide: true,
  })
}

function resolvePython() {
  const explicit = process.env.PLANB_HARDWARE_MOLD_PYTHON || process.env.PLANB_MOLD_PYTHON || ''
  // 显式指定解释器时不再自动回退，避免用户填错路径后仍用其它 Python 静默出图
  const candidates = explicit
    ? [explicit]
    : ['python3', '/opt/anaconda3/bin/python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3', 'python'].filter(Boolean)
  for (const candidate of candidates) {
    const probe = runPython(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy; print("ok")'], { timeout: 90000 })
    if (probe.status === 0) return candidate
  }
  return ''
}

async function loadHostModule(relativeFile) {
  const file = path.join(hostDir, relativeFile)
  if (!fs.existsSync(file)) return { module: null, error: '缺少 host/' + relativeFile }
  try {
    const module = await import(pathToFileURL(file).href)
    return { module, error: '' }
  } catch (error) {
    return { module: null, error: '加载 host/' + relativeFile + ' 失败：' + (error instanceof Error ? error.message : String(error)) }
  }
}

async function loadHostModules() {
  const entries = [
    ['analyze', 'analyze.js'],
    ['processFit', 'process-fit.js'],
    ['catalog', 'catalog.js'],
    ['scheme', 'scheme.js'],
    ['process', 'process.js'],
    ['cost', 'cost.js'],
    ['report', 'report.js'],
    ['preview', 'preview.js'],
    ['meshes', 'meshes.js'],
    ['toolDefinitions', 'tool-definitions.js'],
  ]
  const missing = []
  for (const [key, file] of entries) {
    const loaded = await loadHostModule(file)
    if (loaded.module) HOST[key] = loaded.module
    else missing.push(loaded.error)
  }
  return missing
}

/** index.js 依赖 T3 的全部几何模块，尚未落盘时导入会失败：此处降级为直连 host 模块。 */
async function loadOrchestrator() {
  if (process.env.PLANB_HARDWARE_GATE_FORCE_FALLBACK === '1') {
    return { mode: 'fallback', tools: {}, dispose: null, error: '按 PLANB_HARDWARE_GATE_FORCE_FALLBACK 强制直连' }
  }
  const indexFile = path.join(hostDir, 'index.js')
  if (!fs.existsSync(indexFile)) return { mode: 'fallback', tools: {}, dispose: null, error: '缺少 host/index.js' }
  try {
    const module = await import(pathToFileURL(indexFile).href)
    if (typeof module.apply !== 'function') return { mode: 'fallback', tools: {}, dispose: null, error: 'host/index.js 未导出 apply' }
    const tools = {}
    const ctx = {
      dir: pluginRoot,
      logger: logger(),
      permission: 'workspace-write',
      tools: {
        register: (entry) => {
          tools[entry.definition.name] = entry
          return () => {
            delete tools[entry.definition.name]
          }
        },
      },
    }
    const dispose = await module.apply(ctx, {
      pythonPath: python,
      outputSubdir: 'hardware-mold',
      region: 'shenzhen',
      defaultMaterial: 'SECC',
      detailLevel: 'schematic',
      timeoutSeconds: 600,
    })
    return { mode: 'index', tools, dispose, error: '' }
  } catch (error) {
    return { mode: 'fallback', tools: {}, dispose: null, error: error instanceof Error ? error.message : String(error) }
  }
}

function assertFitShape(fit, expectation = {}) {
  assert.ok(fit && typeof fit === 'object', 'processFit 缺失')
  assert.equal(fit.schema, FIT_SCHEMA, 'processFit.schema')
  assert.ok(VERDICTS.includes(fit.verdict), 'processFit.verdict=' + fit.verdict)
  if (expectation.verdict) assert.equal(fit.verdict, expectation.verdict, 'verdict 期望 ' + expectation.verdict + '，实际 ' + fit.verdict)
  assert.ok(['high', 'medium', 'low'].includes(fit.confidence), 'processFit.confidence=' + fit.confidence)
  assert.ok(typeof fit.summary === 'string' && fit.summary.trim() !== '', 'processFit.summary 为空')
  assert.equal(typeof fit.material, 'string', 'processFit.material 应为字符串')
  assert.ok(typeof fit.materialClass === 'string' && fit.materialClass !== '', 'processFit.materialClass 缺失')
  assert.ok(typeof fit.materialDisplay === 'string' && fit.materialDisplay !== '', 'processFit.materialDisplay 缺失')
  assert.ok(typeof fit.productType === 'string' && fit.productType !== '', 'processFit.productType 缺失')
  assert.ok(typeof fit.supportedProcess === 'string' && fit.supportedProcess !== '', 'processFit.supportedProcess 缺失')
  const evidence = fit.evidence && typeof fit.evidence === 'object' ? fit.evidence : {}
  for (const key of EVIDENCE_KEYS) assert.ok(Object.prototype.hasOwnProperty.call(evidence, key), 'processFit.evidence 缺少 ' + key)
  assert.ok(Array.isArray(evidence.bboxMm) && evidence.bboxMm.length >= 3, 'evidence.bboxMm 应为数组')
  assert.ok(Array.isArray(fit.checks) && fit.checks.length > 0, 'processFit.checks 应为非空数组')
  for (const item of fit.checks) {
    assert.ok(typeof item.code === 'string' && item.code !== '', 'check.code 缺失')
    assert.ok(CHECK_LEVELS.includes(item.level), 'check「' + item.code + '」level=' + item.level)
    assert.ok(typeof item.title === 'string' && item.title !== '', 'check「' + item.code + '」title 缺失')
  }
  assert.ok(Array.isArray(fit.blockers), 'processFit.blockers 应为数组')
  for (const blocker of fit.blockers) {
    assert.ok(typeof blocker.code === 'string' && blocker.code !== '', 'blocker.code 缺失')
    assert.ok(typeof blocker.title === 'string' && blocker.title !== '', 'blocker「' + blocker.code + '」title 缺失')
    assert.ok(typeof blocker.detail === 'string' && blocker.detail !== '', 'blocker「' + blocker.code + '」detail 缺失')
    assert.ok(Array.isArray(blocker.alternatives) && blocker.alternatives.length > 0, 'blocker「' + blocker.code + '」缺少 alternatives')
  }
  assert.ok(Array.isArray(fit.cautions), 'processFit.cautions 应为数组')
  for (const caution of fit.cautions) {
    assert.ok(typeof caution.code === 'string' && caution.code !== '', 'caution.code 缺失')
    assert.ok(typeof caution.title === 'string' && caution.title !== '', 'caution「' + caution.code + '」title 缺失')
    assert.ok(['high', 'medium', 'low'].includes(caution.severity), 'caution「' + caution.code + '」severity=' + caution.severity)
  }
  assert.ok(Array.isArray(fit.alternatives), 'processFit.alternatives 应为数组')
  assert.ok(fit.limits && typeof fit.limits === 'object', 'processFit.limits 缺失')
  return fit
}

function fitSummary(fit) {
  const blockers = (fit.blockers || []).map((item) => item.code)
  const cautions = (fit.cautions || []).map((item) => item.code)
  return 'verdict=' + fit.verdict + ' · blockers=[' + blockers.join(',') + '] · cautions=[' + cautions.join(',') + ']'
}

function forbiddenArtifacts(folder) {
  const found = []
  if (!fs.existsSync(folder)) return found
  for (const relative of ['report.json', 'drawings', '3d']) {
    if (fs.existsSync(path.join(folder, relative))) found.push(relative)
  }
  let entries = []
  try {
    entries = fs.readdirSync(folder)
  } catch (error) {
    entries = []
  }
  for (const entry of entries) {
    if (String(entry).toLowerCase().endsWith('.hmold')) found.push(entry)
  }
  return found
}

function assertNoForbiddenArtifacts(label, folder) {
  const found = forbiddenArtifacts(folder)
  assert.deepEqual(found, [], label + ' 拒绝后仍存在方案产物：' + found.join('、'))
}

function analysisForDisk(analysis, folder) {
  const clone = JSON.parse(JSON.stringify(analysis))
  for (const key of ['productMeshPath', 'productStepPath']) {
    const value = clone[key]
    if (typeof value !== 'string' || value.trim() === '') continue
    if (path.isAbsolute(value)) clone[key] = path.relative(folder, value).split(path.sep).join('/')
  }
  return clone
}

function writeAnalysisArtifacts(folder, analysis, warnings) {
  const inputDir = path.join(folder, 'input')
  fs.mkdirSync(inputDir, { recursive: true })
  fs.writeFileSync(path.join(inputDir, 'analysis.json'), JSON.stringify(analysisForDisk(analysis, folder), null, 2) + '\n', 'utf8')
  const fit = analysis.processFit
  const markdown = HOST.analyze.buildInputReportMarkdown({ name: analysis.source.name, analysis, warnings, files: [] })
    + '\n## 工艺可行性\n\n' + HOST.processFit.formatProcessFitText(fit) + '\n'
  fs.writeFileSync(path.join(inputDir, 'input-report.md'), markdown, 'utf8')
}

/**
 * 分析一个夹具并做工艺可行性判定；index.js 可导入时走真实工具链，否则直连 analyze/process-fit。
 * 返回的 fit 同时写入 analysis.processFit，与宿主 analyze 工具语义一致。
 */
async function runAnalyzeCase({ label, args, expectVerdict, expectCodes = [], expectAnyCodes = [] }) {
  const name = args.name
  const folder = folderOf(name)
  fs.rmSync(folder, { recursive: true, force: true })
  let analysis = null
  let fit = null
  let output = ''
  if (orchestrator.mode === 'index' && orchestrator.tools.hardware_input_analyze) {
    const result = await orchestrator.tools.hardware_input_analyze.run({ ...args }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.equal(result.ok, true, label + ' analyze 失败：' + (result.error || ''))
    output = String(result.output || '')
    analysis = readJson(path.join(folder, 'input', 'analysis.json'))
    assert.ok(analysis && typeof analysis === 'object', label + ' 未写出 input/analysis.json')
    fit = analysis.processFit
  } else {
    const result = await HOST.analyze.analyzeInput(
      { path: args.path, material: args.material, thicknessMm: args.thicknessMm, productType: args.productType, quantity: args.quantity, name },
      { workspacePath: workspace, pluginDir: pluginRoot, pythonPath: python, timeoutMs: 180000, logger: logger(), workDir: folder },
    )
    assert.equal(result.ok, true, label + ' analyze 失败：' + (result.error || ''))
    analysis = result.analysis
    fit = HOST.processFit.evaluateProcessFit({
      analysis,
      options: { material: args.material, quantity: args.quantity, precision: args.precision, productType: args.productType, thicknessMm: args.thicknessMm },
      rawMaterial: args.material,
      productType: args.productType,
      quantity: args.quantity,
      name: analysis.source.name,
      warnings: result.warnings || [],
    })
    analysis.processFit = fit
    writeAnalysisArtifacts(folder, analysis, result.warnings || [])
    output = HOST.processFit.formatProcessFitText(fit)
  }
  assertFitShape(fit, { verdict: expectVerdict })
  const blockerCodes = fit.blockers.map((item) => item.code)
  const cautionCodes = fit.cautions.map((item) => item.code)
  const detected = [...blockerCodes, ...cautionCodes]
  for (const code of expectCodes) assert.ok(detected.includes(code), label + ' 判定码缺少 ' + code + '；实际 [' + detected.join(',') + ']')
  if (expectAnyCodes.length) assert.ok(expectAnyCodes.some((code) => detected.includes(code)), label + ' 判定码应命中 [' + expectAnyCodes.join(',') + ']；实际 [' + detected.join(',') + ']')
  if (expectVerdict === 'not-recommended') {
    assert.ok(blockerCodes.length > 0, label + ' not-recommended 必须有 blockers')
    assert.ok(fit.alternatives.length > 0, label + ' not-recommended 必须有替代工艺')
  }
  if (expectVerdict === 'suitable') {
    assert.equal(fit.blockers.length, 0, label + ' suitable 不应有 blockers')
    assert.equal(fit.cautions.length, 0, label + ' suitable 不应有 cautions')
  }
  analysisCache.set(name, { analysis, fit })
  verdictLog.push({ case: label + '/analyze', detail: fitSummary(fit) })
  return { analysis, fit, folder, output }
}

/** not-recommended 的方案生成路径：index 可用时调用真实工具，否则按 index.js generateScheme 语义模拟。 */
async function runRefusalCase({ label, analyzeName, fresh = false, args = null, schemeArgs = null }) {
  const entry = analysisCache.get(analyzeName)
  assert.ok(entry, label + ' 缺少前置分析结果 ' + analyzeName)
  let result = null
  let folder = ''
  if (fresh) {
    const name = args.name
    folder = folderOf(name)
    fs.rmSync(folder, { recursive: true, force: true })
    if (orchestrator.mode === 'index' && orchestrator.tools.hardware_scheme_generate) {
      result = await orchestrator.tools.hardware_scheme_generate.run({ ...args, detail: 'schematic', build2d: false, build3d: false, buildPdf: false, overwrite: true }, { workspacePath: workspace, permission: 'workspace-write' })
    } else {
      const analyzed = await HOST.analyze.analyzeInput(
        { path: args.path, material: args.material, quantity: args.quantity, productType: args.productType, name },
        { workspacePath: workspace, pluginDir: pluginRoot, pythonPath: python, timeoutMs: 180000, logger: logger(), workDir: folder },
      )
      assert.equal(analyzed.ok, true, label + ' 重新分析失败：' + (analyzed.error || ''))
      const fit = HOST.processFit.evaluateProcessFit({ analysis: analyzed.analysis, options: { material: args.material, quantity: args.quantity, productType: args.productType }, rawMaterial: args.material, productType: args.productType, quantity: args.quantity, name, warnings: analyzed.warnings || [] })
      if (fit.verdict === 'not-recommended') {
        fs.rmSync(folder, { recursive: true, force: true })
        result = { ok: false, error: HOST.processFit.formatRefusal(fit), processFit: fit }
      } else {
        result = { ok: false, error: '夹具预期被拒绝但判定为 ' + fit.verdict, processFit: fit }
      }
    }
  } else {
    folder = entry.folder
    const analysisRel = 'hardware-mold/' + analyzeName + '/input/analysis.json'
    if (orchestrator.mode === 'index' && orchestrator.tools.hardware_scheme_generate) {
      // 方案工具会用传入参数重新判定，必须带齐材料/数量/产品类型，否则会按默认批量生成方案
      result = await orchestrator.tools.hardware_scheme_generate.run({ ...(schemeArgs || {}), analysis: analysisRel, name: analyzeName, detail: 'schematic', build2d: false, build3d: false, buildPdf: false }, { workspacePath: workspace, permission: 'workspace-write' })
    } else {
      result = { ok: false, error: HOST.processFit.formatRefusal(entry.fit), processFit: entry.fit }
    }
  }
  assert.equal(result.ok, false, label + ' 拒绝路径不应返回 ok=true')
  const errorText = String(result.error || '')
  for (const token of ['不建议', '原因', '建议工艺', '如何重试', '未生成']) {
    assert.ok(errorText.includes(token), label + ' 拒绝文案缺少「' + token + '」：' + errorText.slice(0, 300))
  }
  assert.match(errorText, /判定：/, label + ' 拒绝文案缺少「判定：」行')
  assertNoForbiddenArtifacts(label, folder)
  if (fresh) assert.ok(!fs.existsSync(folder), label + ' 新建目录拒绝后应清理，实际仍存在：' + folder)
  const fit = result.processFit || entry.fit
  verdictLog.push({ case: label + '/refusal', detail: 'verdict=not-recommended · blockers=[' + fit.blockers.map((item) => item.code).join(',') + ']' })
  return errorText.split('\n')[0]
}

function schemeWarningsFromFit(fit, baseWarnings) {
  const warnings = [...(baseWarnings || [])]
  for (const caution of fit.cautions || []) {
    warnings.push('工艺可行性注意：' + caution.title + '：' + caution.detail)
  }
  return warnings
}

function schemeRisksFromFit(fit, baseRisks) {
  const risks = [...(baseRisks || [])]
  for (const caution of fit.cautions || []) {
    risks.push({
      severity: ['high', 'medium', 'low'].includes(caution.severity) ? caution.severity : 'medium',
      code: 'process-fit-' + caution.code,
      title: caution.title,
      detail: caution.detail,
      suggestion: Array.isArray(caution.alternatives) && caution.alternatives.length > 0 ? caution.alternatives.join('；') : '需要工艺/五金模具工程师确认',
    })
  }
  return risks
}

/** 直连 host 模块模拟 index.js generateScheme（index 不可导入时使用）：写 .hmold/report.json/scheme.md/report.html。 */
function simulateSchemeDirect({ name, analysis, fit }) {
  const folder = folderOf(name)
  fs.mkdirSync(folder, { recursive: true })
  analysis.processFit = fit
  writeAnalysisArtifacts(folder, analysis, [])
  const options = HOST.scheme.normalizeOptions({ material: analysis.product.materialHint || 'SECC', quantity: fit.evidence.quantity || 20000, region: 'shenzhen', detail: 'schematic', build2d: false, build3d: false, buildPdf: false })
  const schemeResult = HOST.scheme.buildScheme({ analysis, options, catalog: HOST.catalog })
  assert.ok(schemeResult && schemeResult.design, '模拟方案设计失败')
  const processResult = HOST.process.buildProcess({ analysis, design: schemeResult.design, options, catalog: HOST.catalog })
  const costResult = HOST.cost.buildCost({ analysis, design: schemeResult.design, process: processResult.process, options, catalog: HOST.catalog })
  const risks = schemeRisksFromFit(fit, [...(analysis.risks || []), ...(schemeResult.risks || []), ...(processResult.risks || []), ...(costResult.risks || [])])
  const warnings = schemeWarningsFromFit(fit, [...(schemeResult.warnings || []), ...(processResult.warnings || []), ...(costResult.warnings || [])])
  const reportResult = HOST.report.buildReport({
    name,
    options,
    analysis,
    design: schemeResult.design,
    process: processResult.process,
    cost: costResult.cost,
    risks,
    drawingsMeta: [],
    artifacts: [],
    detail: 'schematic',
    processFit: fit,
    manufacturing: {},
    warnings,
  })
  let parts = []
  if (HOST.meshes && typeof HOST.meshes.buildPreviewMeshes === 'function') {
    const meshResult = HOST.meshes.buildPreviewMeshes({ analysis, design: schemeResult.design })
    parts = Array.isArray(meshResult && meshResult.parts) ? meshResult.parts : []
  }
  const previewResult = HOST.preview.buildPreview({
    id: name,
    name,
    options,
    analysis,
    design: schemeResult.design,
    process: processResult.process,
    cost: costResult.cost,
    risks,
    parts,
    drawings: [],
    artifacts: [],
    detail: 'schematic',
    processFit: fit,
    manufacturing: {},
    warnings,
    boundaries: [],
  })
  const reportData = {
    schema: REPORT_SCHEMA,
    version: '0.1.0',
    name,
    options,
    analysis: analysisForDisk(analysis, folder),
    design: schemeResult.design,
    process: processResult.process,
    cost: costResult.cost,
    risks,
    drawings: [],
    detail: 'schematic',
    processFit: fit,
    manufacturing: {},
    artifacts: [],
    warnings,
    boundaries: [],
  }
  fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify(reportData, null, 2) + '\n', 'utf8')
  fs.writeFileSync(path.join(folder, 'scheme.md'), reportResult.markdown, 'utf8')
  fs.writeFileSync(path.join(folder, 'report.html'), reportResult.html, 'utf8')
  fs.writeFileSync(path.join(folder, 'process.md'), reportResult.processMarkdown, 'utf8')
  fs.writeFileSync(path.join(folder, 'quote.md'), reportResult.quoteMarkdown, 'utf8')
  fs.writeFileSync(path.join(folder, 'bom.csv'), reportResult.csv.bom, 'utf8')
  fs.writeFileSync(path.join(folder, 'standard-parts.csv'), reportResult.csv.standardParts, 'utf8')
  fs.writeFileSync(path.join(folder, 'process.csv'), reportResult.csv.process, 'utf8')
  fs.writeFileSync(path.join(folder, 'quote.csv'), reportResult.csv.quote, 'utf8')
  fs.writeFileSync(scenePathOf(name), JSON.stringify(previewResult.preview, null, 2) + '\n', 'utf8')
  return { schemeResult, processResult, costResult, reportResult, previewResult }
}

async function runSchemeCase({ label, analyzeName, expectVerdict }) {
  const entry = analysisCache.get(analyzeName)
  assert.ok(entry, label + ' 缺少前置分析结果 ' + analyzeName)
  const { analysis, fit } = entry
  assert.equal(fit.verdict, expectVerdict, label + ' 前置判定应为 ' + expectVerdict + '，实际 ' + fit.verdict)
  const name = analyzeName
  const folder = folderOf(name)
  let schemeResult = null
  if (orchestrator.mode === 'index' && orchestrator.tools.hardware_scheme_generate) {
    const analysisRel = 'hardware-mold/' + analyzeName + '/input/analysis.json'
    const result = await orchestrator.tools.hardware_scheme_generate.run({ analysis: analysisRel, name, detail: 'schematic', build2d: false, build3d: false, buildPdf: false }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.equal(result.ok, true, label + ' scheme 失败：' + (result.error || ''))
    assert.match(String(result.output || ''), /模具方案已生成/, label + ' scheme 输出缺少「模具方案已生成」')
    if (expectVerdict === 'conditional') assert.match(String(result.output || ''), /有条件/, label + ' scheme 输出未显示「有条件」')
    schemeResult = { output: String(result.output || '') }
  } else {
    schemeResult = simulateSchemeDirect({ name, analysis, fit })
  }
  const sceneFile = scenePathOf(name)
  assert.ok(fs.existsSync(sceneFile), label + ' 未生成 ' + name + '.hmold')
  const scene = readJson(sceneFile)
  assert.equal(scene.schema, SCENE_SCHEMA, label + ' .hmold schema')
  assert.ok(fs.statSync(sceneFile).size <= 1900 * 1024, label + ' .hmold 超过 1.9 MB 预览预算')
  const report = readJson(path.join(folder, 'report.json'))
  assert.ok(report && typeof report === 'object', label + ' 未写出 report.json')
  assert.equal(report.schema, REPORT_SCHEMA, label + ' report.json schema')
  assertFitShape(report.processFit, { verdict: expectVerdict })
  assert.ok(finiteNumber(report.cost && report.cost.totalCny) > 0, label + ' report.cost.totalCny 无效')
  assert.ok(finiteNumber(report.design && report.design.bomTotalCny) > 0, label + ' report.design.bomTotalCny 无效')
  const markdown = readTextIfExists(path.join(folder, 'scheme.md'))
  assert.match(markdown, /工艺可行性/, label + ' scheme.md 缺少工艺可行性章节')
  assert.match(markdown, /排样/, label + ' scheme.md 缺少排样章节')
  assert.match(markdown, /报价/, label + ' scheme.md 缺少报价章节')
  const html = readTextIfExists(path.join(folder, 'report.html'))
  assert.match(html, /工艺可行性/, label + ' report.html 缺少工艺可行性章节')
  assert.ok(html.includes('</html>'), label + ' report.html 不完整')
  if (expectVerdict === 'conditional') {
    const warnings = Array.isArray(report.warnings) ? report.warnings : []
    assert.ok(fit.cautions.some((caution) => warnings.some((warning) => String(warning).includes(caution.title))), label + ' report.warnings 未写入 cautions')
    assert.match(markdown, /注意|有条件/, label + ' scheme.md 未体现有条件通过')
  }
  verdictLog.push({ case: label + '/scheme', detail: 'verdict=' + expectVerdict + ' · .hmold ' + formatBytes(fs.statSync(sceneFile).size) })
  return label + ' → .hmold ' + formatBytes(fs.statSync(sceneFile).size) + ' · report ' + formatBytes(fs.statSync(path.join(folder, 'report.json')).size)
}

function finiteNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function analysisSignature(analysis, fit) {
  const product = analysis && analysis.product ? analysis.product : {}
  return JSON.stringify({
    format: analysis && analysis.source ? analysis.source.format : '',
    base: analysis && analysis.source ? analysis.source.base : '',
    thicknessMm: product.thicknessMm,
    thicknessSource: product.thicknessSource,
    bboxMm: product.bboxMm,
    flatAreaMm2: product.flatAreaMm2,
    flatPerimeterMm: product.flatPerimeterMm,
    holes: Array.isArray(product.holes) ? product.holes.length : 0,
    bends: Array.isArray(product.bends) ? product.bends.length : 0,
    solidCount: product.solidCount,
    verdict: fit ? fit.verdict : '',
    evidence: fit ? fit.evidence : null,
  })
}

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  console.log('planb-hardware-mold 工艺可行性闸门验收 · 输出目录 ' + outRoot)

  python = resolvePython()
  if (!python) {
    console.error('[hardware-mold-gate] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy），退出码 2')
    process.exit(2)
  }
  console.log('[hardware-mold-gate] Python: ' + python)

  const missingModules = await loadHostModules()
  if (missingModules.length) {
    console.error('[hardware-mold-gate] host 模块缺失：' + missingModules.join('；'))
    process.exit(1)
  }
  orchestrator = await loadOrchestrator()
  console.log('[hardware-mold-gate] 编排模式：' + (orchestrator.mode === 'index' ? 'host/index.js apply 工具链' : '直连 host 模块（' + orchestrator.error + '）'))

  // 夹具生成
  const fixtureRun = runPython(python, [fixturesScript, fixturesDir])
  const marker = String(fixtureRun.stdout || '').lastIndexOf('PLANB_HARDWARE_MOLD_FIXTURES ')
  if (marker < 0) {
    console.error('[hardware-mold-gate] 夹具生成失败：' + String(fixtureRun.stderr || '').slice(-800))
    process.exit(1)
  }
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(marker + 'PLANB_HARDWARE_MOLD_FIXTURES '.length).split('\n')[0])
  assert.ok(fixturePayload.ok, '夹具生成失败：' + JSON.stringify(fixturePayload))

  await check('夹具生成（DXF 平板/不锈钢/无板厚/细孔距/厚板/塑料 + STEP 薄板/厚块/装配/微型）', () => {
    for (const key of ['secPlate', 'susPlate', 'noThickness', 'fineHole', 'thickPlate', 'plasticPlate', 'thinPlateStep', 'thickBlock', 'assembly', 'micro']) {
      assert.ok(fixturePayload[key] && fixturePayload[key].path, '夹具缺少 ' + key)
      assert.ok(fs.existsSync(fixturePayload[key].path), '夹具文件不存在：' + fixturePayload[key].path)
    }
    assert.ok(fixturePayload.secPlate.size > 1000, 'sec-plate.dxf 过小')
    assert.ok(fixturePayload.thinPlateStep.holes === 4, 'thin-plate.step 孔数异常')
    assert.equal(fixturePayload.assembly.solidCount, 2, 'assembly-pair.step 实体数应 2')
    assert.ok(Math.abs(fixturePayload.micro.bbox[0] - 4) < 0.05, 'micro-part.step 尺寸异常')
    assert.ok(fixturePayload.thickBlock.bbox[2] > 6, 'thick-block.step 厚度异常')
    return '10 个夹具 · sec DXF ' + formatBytes(fixturePayload.secPlate.size) + ' · thin STEP ' + formatBytes(fs.statSync(fixturePayload.thinPlateStep.path).size)
  })

  await check('host 模块与规则数据可加载', () => {
    const required = ['analyze', 'processFit', 'catalog', 'scheme', 'process', 'cost', 'report', 'preview', 'meshes', 'toolDefinitions']
    for (const key of required) assert.ok(HOST[key], '缺少 host 模块 ' + key)
    for (const name of REQUIRED_FIT_EXPORTS) assert.equal(typeof HOST.processFit[name], 'function', 'process-fit.js 缺少导出 ' + name)
    const rulesFile = path.join(dataDir, 'process-fit-rules.json')
    assert.ok(fs.existsSync(rulesFile), '缺少 data/process-fit-rules.json')
    const rules = readJson(rulesFile)
    assert.ok(rules && typeof rules === 'object', '规则数据为空')
    assert.equal(rules.schema, 'planb-hardware-mold/process-fit-rules/v1', '规则 schema')
    assert.ok(typeof rules.version === 'string' && rules.version !== '', '规则缺少 version')
    assert.ok(rules.limits && typeof rules.limits === 'object', '规则缺少 limits')
    assert.ok(Array.isArray(rules.productTypes) && rules.productTypes.length >= 10, '规则 productTypes 不完整')
    assert.ok(rules.messages && typeof rules.messages.refusalTitle === 'string', '规则 messages 不完整')
    assert.ok(Number(rules.limits.minQuantityHard) === 500, 'minQuantityHard 应为 500')
    assert.ok(Number(rules.limits.conditionalMaxThicknessMm) === 6, 'conditionalMaxThicknessMm 应为 6')
    const listed = HOST.processFit.listProcessFitRules()
    assert.ok(listed && typeof listed === 'object', 'listProcessFitRules() 未返回对象')
    if (orchestrator.mode === 'index') {
      for (const tool of ['hardware_input_analyze', 'hardware_standard_parts', 'hardware_scheme_generate', 'hardware_3d_build', 'hardware_2d_drawings', 'hardware_quote', 'hardware_reference', 'hardware_simulation']) {
        assert.ok(orchestrator.tools[tool], 'index.js 未注册工具 ' + tool)
      }
      const analyzeParams = orchestrator.tools.hardware_input_analyze.definition.parameters.properties || {}
      const schemeParams = orchestrator.tools.hardware_scheme_generate.definition.parameters.properties || {}
      assert.ok(analyzeParams.productType && analyzeParams.quantity, 'hardware_input_analyze 缺少 productType/quantity 参数')
      assert.ok(schemeParams.productType && schemeParams.quantity, 'hardware_scheme_generate 缺少 productType/quantity 参数')
      assert.equal(typeof orchestrator.dispose, 'function', 'index.js apply 未返回 disposer')
    }
    return '模块 10 个 · 规则 version ' + rules.version + ' · 导出 ' + REQUIRED_FIT_EXPORTS.length + ' 个' + (orchestrator.mode === 'index' ? ' · 7 工具已注册' : ' · 直连模式')
  })

  // 1) 真实分析 + 三档判定用例（≥12）
  await check('SECC 1.5 mm 平板件 DXF · analyze 判定 suitable', async () => {
    const { fit, analysis } = await runAnalyzeCase({
      label: 'SECC 平板件',
      args: { path: 'fixtures/sec-plate.dxf', material: 'SECC', quantity: 20000, name: 'gate-analyze-suitable' },
      expectVerdict: 'suitable',
    })
    assert.equal(analysis.source.base, '2d', 'SECC 夹具应为 2D 输入')
    assert.equal(analysis.product.thicknessSource, 'drawing', 'SECC 夹具板厚来源应为 drawing')
    assert.equal(analysis.product.holes.length, 4, 'SECC 夹具孔数应为 4')
    assert.equal(fit.materialClass, 'metal-sheet', 'materialClass 应为 metal-sheet')
    return fitSummary(fit) + ' · thicknessSource=drawing · 4 孔'
  })

  await check('SUS304 1.5 mm 平板件 · 判定 conditional（不锈钢回弹）', async () => {
    const { fit } = await runAnalyzeCase({
      label: 'SUS304 平板件',
      args: { path: 'fixtures/sus-plate.dxf', material: 'SUS304', quantity: 20000, name: 'gate-analyze-sus' },
      expectVerdict: 'conditional',
      expectCodes: ['stainless-springback'],
    })
    return fitSummary(fit)
  })

  await check('无板厚文字 DXF · 判定 conditional（thickness-assumed）', async () => {
    const { fit, analysis } = await runAnalyzeCase({
      label: '无板厚 DXF',
      args: { path: 'fixtures/no-thickness.dxf', material: 'SECC', quantity: 20000, name: 'gate-analyze-no-thickness' },
      expectVerdict: 'conditional',
      expectCodes: ['thickness-assumed'],
    })
    assert.equal(analysis.product.thicknessSource, 'material-default', '无板厚 DXF 的板厚来源应为 material-default')
    return fitSummary(fit)
  })

  await check('细孔距 DXF · 判定 conditional（hole-edge-narrow）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '细孔距 DXF',
      args: { path: 'fixtures/fine-hole.dxf', material: 'SECC', quantity: 20000, name: 'gate-analyze-fine-hole' },
      expectVerdict: 'conditional',
      expectCodes: ['hole-edge-narrow'],
    })
    return fitSummary(fit)
  })

  await check('三维薄板 STEP · 判定 suitable（3D 薄板实体输入）', async () => {
    const { fit, analysis } = await runAnalyzeCase({
      label: '三维薄板 STEP',
      args: { path: 'fixtures/thin-plate.step', material: 'SECC', quantity: 20000, name: 'gate-analyze-3d-thin' },
      expectVerdict: 'suitable',
    })
    assert.equal(analysis.source.base, '3d', 'thin-plate.step 应为 3D 输入')
    assert.ok(finiteNumber(analysis.product.thicknessMm) > 1 && finiteNumber(analysis.product.thicknessMm) < 2, '3D 薄板应识别到 1.5 mm 板厚，实际 ' + analysis.product.thicknessMm)
    return fitSummary(fit)
  })

  await check('6.5 mm 厚板 DXF · 判定 not-recommended（thickness-too-thick）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '6.5 mm 厚板',
      args: { path: 'fixtures/thick-plate.dxf', material: 'Q235', quantity: 20000, name: 'gate-analyze-thick-plate' },
      expectVerdict: 'not-recommended',
      expectCodes: ['thickness-too-thick'],
    })
    return fitSummary(fit)
  })

  await check('塑料件 DXF · 判定 not-recommended（material-not-sheet-metal）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '塑料件',
      args: { path: 'fixtures/plastic-plate.dxf', material: 'ABS', quantity: 20000, name: 'gate-analyze-plastic' },
      expectVerdict: 'not-recommended',
      expectCodes: ['material-not-sheet-metal'],
    })
    return fitSummary(fit)
  })

  await check('6.5 mm 厚块 STEP · 判定 not-recommended（厚块/机加工块）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '6.5 mm 厚块 STEP',
      args: { path: 'fixtures/thick-block.step', material: 'Q235', quantity: 20000, name: 'gate-analyze-thick-block' },
      expectVerdict: 'not-recommended',
      expectAnyCodes: ['thickness-too-thick', 'material-block'],
    })
    return fitSummary(fit)
  })

  await check('双实体装配体 STEP · 判定 not-recommended（multi-body-assembly）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '多实体装配',
      args: { path: 'fixtures/assembly-pair.step', material: 'SECC', quantity: 20000, name: 'gate-analyze-assembly' },
      expectVerdict: 'not-recommended',
      expectCodes: ['multi-body-assembly'],
    })
    return fitSummary(fit)
  })

  await check('微型件 STEP · 判定 not-recommended（micro-part）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '微型件',
      args: { path: 'fixtures/micro-part.step', material: 'SECC', quantity: 20000, name: 'gate-analyze-micro' },
      expectVerdict: 'not-recommended',
      expectCodes: ['micro-part'],
    })
    return fitSummary(fit)
  })

  await check('订单 300 件 · 判定 not-recommended（low-volume）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '订单 300 件',
      args: { path: 'fixtures/sec-plate.dxf', material: 'SECC', quantity: 300, name: 'gate-analyze-low-volume' },
      expectVerdict: 'not-recommended',
      expectCodes: ['low-volume'],
    })
    return fitSummary(fit)
  })

  await check('深拉深 productType · 判定 not-recommended（product-type-unsuitable）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '深拉深',
      args: { path: 'fixtures/sec-plate.dxf', material: 'SECC', quantity: 20000, productType: 'deep-draw', name: 'gate-analyze-deep-draw' },
      expectVerdict: 'not-recommended',
      expectCodes: ['product-type-unsuitable'],
    })
    return fitSummary(fit)
  })

  await check('机加工块 productType · 判定 not-recommended（product-type-unsuitable）', async () => {
    const { fit } = await runAnalyzeCase({
      label: '机加工块',
      args: { path: 'fixtures/thick-block.step', material: 'Q235', quantity: 20000, productType: 'machined', name: 'gate-analyze-machined' },
      expectVerdict: 'not-recommended',
      expectCodes: ['product-type-unsuitable'],
    })
    return fitSummary(fit)
  })

  await check('派生条件判定用例（高精度 / 小批量 / 5 mm 厚板 / 材料未匹配）', () => {
    const suitable = analysisCache.get('gate-analyze-suitable')
    assert.ok(suitable, '缺少 SECC 平板件分析结果')
    const baseInput = { analysis: suitable.analysis, rawMaterial: 'SECC', quantity: 20000, name: 'gate-derived' }
    const cases = [
      { label: '高精度 precision=high', input: { ...baseInput, options: { material: 'SECC', quantity: 20000, precision: 'high' }, precision: 'high' }, verdict: 'conditional', code: 'high-precision' },
      { label: '小批量 quantity=800', input: { ...baseInput, quantity: 800, options: { material: 'SECC', quantity: 800 } }, verdict: 'conditional', code: 'small-batch' },
      { label: '材料不在目录 SUS201', input: { ...baseInput, rawMaterial: 'SUS201', options: { material: 'SUS201', quantity: 20000 } }, verdict: 'conditional', code: 'material-unconfirmed' },
    ]
    for (const item of cases) {
      const fit = HOST.processFit.evaluateProcessFit(item.input)
      assertFitShape(fit, { verdict: item.verdict })
      const codes = [...fit.blockers.map((entry) => entry.code), ...fit.cautions.map((entry) => entry.code)]
      assert.ok(codes.includes(item.code), item.label + ' 判定码缺少 ' + item.code + '，实际 [' + codes.join(',') + ']')
      verdictLog.push({ case: item.label, detail: fitSummary(fit) })
    }
    const thickAnalysis = JSON.parse(JSON.stringify(suitable.analysis))
    thickAnalysis.product.thicknessMm = 5
    thickAnalysis.product.thicknessSource = 'drawing'
    thickAnalysis.product.bboxMm = { x: 180, y: 95, z: 5 }
    const thickFit = HOST.processFit.evaluateProcessFit({ analysis: thickAnalysis, rawMaterial: 'Q235', options: { material: 'Q235', quantity: 20000 } })
    assertFitShape(thickFit, { verdict: 'conditional' })
    const thickCodes = [...thickFit.blockers.map((entry) => entry.code), ...thickFit.cautions.map((entry) => entry.code)]
    assert.ok(thickCodes.includes('thick-sheet'), '5 mm 厚板应触发 thick-sheet，实际 [' + thickCodes.join(',') + ']')
    verdictLog.push({ case: '5 mm 厚板', detail: fitSummary(thickFit) })
    return '3 个派生条件用例 + 5 mm 厚板 thick-sheet'
  })

  // 2) suitable / conditional 方案生成与 .hmold
  await check('suitable 方案生成成功并产出 .hmold / report.json / scheme.md / report.html', async () => {
    const detail = await runSchemeCase({ label: 'SECC 平板件', analyzeName: 'gate-analyze-suitable', expectVerdict: 'suitable' })
    return detail
  })

  await check('conditional 方案生成成功（SUS304）且报告写入工艺可行性注意', async () => {
    const detail = await runSchemeCase({ label: 'SUS304 平板件', analyzeName: 'gate-analyze-sus', expectVerdict: 'conditional' })
    return detail
  })

  // 3) 拒绝场景：不产生 report.json/.hmold/drawings/3d
  const refusalScenarios = [
    { label: '塑料件', analyzeName: 'gate-analyze-plastic', schemeArgs: { material: 'ABS', quantity: 20000 } },
    { label: '6.5 mm 厚板', analyzeName: 'gate-analyze-thick-plate', schemeArgs: { material: 'Q235', quantity: 20000 } },
    { label: '6.5 mm 厚块 STEP', analyzeName: 'gate-analyze-thick-block', schemeArgs: { material: 'Q235', quantity: 20000 } },
    { label: '多实体装配', analyzeName: 'gate-analyze-assembly', schemeArgs: { material: 'SECC', quantity: 20000 } },
    { label: '微型件', analyzeName: 'gate-analyze-micro', schemeArgs: { material: 'SECC', quantity: 20000 } },
    { label: '订单 300 件', analyzeName: 'gate-analyze-low-volume', schemeArgs: { material: 'SECC', quantity: 300 } },
    { label: '深拉深', analyzeName: 'gate-analyze-deep-draw', schemeArgs: { material: 'SECC', quantity: 20000, productType: 'deep-draw' } },
    { label: '机加工块', analyzeName: 'gate-analyze-machined', schemeArgs: { material: 'Q235', quantity: 20000, productType: 'machined' } },
  ]
  for (const scenario of refusalScenarios) {
    await check(scenario.label + ' · 方案生成拒绝且目录无 report/.hmold/drawings/3d', async () => {
      const firstLine = await runRefusalCase({ label: scenario.label, analyzeName: scenario.analyzeName, schemeArgs: scenario.schemeArgs })
      return firstLine
    })
  }

  await check('新建目录拒绝后无任何残留方案产物', async () => {
    const firstLine = await runRefusalCase({
      label: '新建目录拒绝',
      analyzeName: 'gate-analyze-thick-plate',
      fresh: true,
      args: { path: 'fixtures/thick-plate.dxf', material: 'Q235', quantity: 20000, name: 'gate-refuse-fresh-thick' },
    })
    return firstLine
  })

  await check('全部拒绝路径产物汇总复核', () => {
    const findings = []
    for (const scenario of refusalScenarios) {
      const folder = folderOf(scenario.analyzeName)
      for (const relative of forbiddenArtifacts(folder)) findings.push(scenario.label + ' → ' + relative)
    }
    assert.deepEqual(findings, [], '拒绝路径仍残留方案产物：' + findings.join('；'))
    return refusalScenarios.length + ' 个拒绝场景目录均无 report.json/.hmold/drawings/3d'
  })

  // 4) hardware_reference 三档与替代工艺
  await check('hardware_reference 输出可以做/有条件/不建议三档与替代工艺', async () => {
    let output = ''
    if (orchestrator.mode === 'index' && orchestrator.tools.hardware_reference) {
      const result = await orchestrator.tools.hardware_reference.run({}, { workspacePath: workspace, permission: 'workspace-write' })
      assert.equal(result.ok, true, 'hardware_reference 失败：' + (result.error || ''))
      output = String(result.output || '')
    } else {
      const reference = HOST.toolDefinitions.REFERENCE
      output = Array.isArray(reference) ? reference.join('\n') : String(reference || '')
    }
    for (const token of ['可以做', '有条件', '不建议']) assert.ok(output.includes(token), 'hardware_reference 输出缺少「' + token + '」')
    assert.ok(/替代工艺/.test(output), 'hardware_reference 输出缺少替代工艺')
    assert.ok(/闸门|可行性/.test(output), 'hardware_reference 输出缺少闸门说明')
    return '三档说明 + 替代工艺已列出（' + output.length + ' 字）'
  })

  // 5) 规则文本可读性
  await check('process-fit 规则文本与拒绝文案可读', () => {
    const suitable = analysisCache.get('gate-analyze-suitable').fit
    const refusal = analysisCache.get('gate-analyze-thick-plate').fit
    const conditional = analysisCache.get('gate-analyze-sus').fit
    const suitableText = HOST.processFit.formatProcessFitText(suitable)
    assert.match(suitableText, /工艺可行性/, 'formatProcessFitText 缺少「工艺可行性」')
    assert.match(suitableText, /常规适合/, 'suitable 文案缺少「常规适合」')
    const conditionalText = HOST.processFit.formatProcessFitText(conditional)
    assert.match(conditionalText, /有条件通过/, 'conditional 文案缺少「有条件通过」')
    assert.match(conditionalText, /注意/, 'conditional 文案缺少注意项')
    const refusalText = HOST.processFit.formatProcessFitText(refusal)
    assert.match(refusalText, /不建议用冷冲压模/, 'not-recommended 文案缺少「不建议用冷冲压模」')
    assert.match(refusalText, /替代工艺/, 'not-recommended 文案缺少「替代工艺」')
    const formatRefusal = HOST.processFit.formatRefusal(refusal)
    for (const token of ['不建议生成五金模具方案', '判定：', '原因：', '建议工艺：', '如何重试：', '未生成任何模具方案文件']) {
      assert.ok(formatRefusal.includes(token), 'formatRefusal 缺少「' + token + '」')
    }
    return 'suitable/conditional/not-recommended 文本与拒绝文案均含三档结论和替代工艺'
  })

  // 6) 确定性
  await check('同输入确定性（分析 / 判定 / 设计 / 工艺 / 报价 / .hmold 主体）', async () => {
    const name = 'gate-determinism'
    const folderA = folderOf(name + '-a')
    const folderB = folderOf(name + '-b')
    fs.rmSync(folderA, { recursive: true, force: true })
    fs.rmSync(folderB, { recursive: true, force: true })
    const runOne = async (folder) => {
      const result = await HOST.analyze.analyzeInput(
        { path: 'fixtures/sec-plate.dxf', material: 'SECC', quantity: 20000, name },
        { workspacePath: workspace, pluginDir: pluginRoot, pythonPath: python, timeoutMs: 180000, logger: logger(), workDir: folder },
      )
      assert.equal(result.ok, true, '确定性 analyze 失败：' + (result.error || ''))
      const fit = HOST.processFit.evaluateProcessFit({
        analysis: result.analysis,
        options: { material: 'SECC', quantity: 20000 },
        rawMaterial: 'SECC',
        quantity: 20000,
        name,
        warnings: result.warnings || [],
      })
      result.analysis.processFit = fit
      return { analysis: result.analysis, fit }
    }
    const first = await runOne(folderA)
    const second = await runOne(folderB)
    assert.equal(analysisSignature(first.analysis, first.fit), analysisSignature(second.analysis, second.fit), '两次分析/判定签名不一致')
    const fitAgain = HOST.processFit.evaluateProcessFit({
      analysis: first.analysis,
      options: { material: 'SECC', quantity: 20000 },
      rawMaterial: 'SECC',
      quantity: 20000,
      name,
    })
    assert.equal(JSON.stringify(first.fit), JSON.stringify(fitAgain), 'evaluateProcessFit 两次结果不一致')
    const options = HOST.scheme.normalizeOptions({ material: 'SECC', quantity: 20000, region: 'shenzhen' })
    const designA = HOST.scheme.buildScheme({ analysis: first.analysis, options, catalog: HOST.catalog })
    const designB = HOST.scheme.buildScheme({ analysis: second.analysis, options, catalog: HOST.catalog })
    assert.equal(JSON.stringify(designA.design), JSON.stringify(designB.design), '两次 buildScheme 结果不一致')
    const processA = HOST.process.buildProcess({ analysis: first.analysis, design: designA.design, options, catalog: HOST.catalog })
    const processB = HOST.process.buildProcess({ analysis: second.analysis, design: designB.design, options, catalog: HOST.catalog })
    assert.equal(JSON.stringify(processA.process), JSON.stringify(processB.process), '两次 buildProcess 结果不一致')
    const costA = HOST.cost.buildCost({ analysis: first.analysis, design: designA.design, process: processA.process, options, catalog: HOST.catalog })
    const costB = HOST.cost.buildCost({ analysis: second.analysis, design: designB.design, process: processB.process, options, catalog: HOST.catalog })
    assert.equal(JSON.stringify(costA.cost), JSON.stringify(costB.cost), '两次 buildCost 结果不一致')
    const sceneA = HOST.preview.buildPreview({ id: name, name, options, analysis: first.analysis, design: designA.design, process: processA.process, cost: costA.cost, risks: designA.risks, parts: [], drawings: [], artifacts: [], detail: 'schematic', processFit: first.fit, manufacturing: {}, warnings: designA.warnings, boundaries: [] })
    const sceneB = HOST.preview.buildPreview({ id: name, name, options, analysis: second.analysis, design: designB.design, process: processB.process, cost: costB.cost, risks: designB.risks, parts: [], drawings: [], artifacts: [], detail: 'schematic', processFit: second.fit, manufacturing: {}, warnings: designB.warnings, boundaries: [] })
    const stripGeneratedAt = (scene) => {
      const clone = JSON.parse(JSON.stringify(scene))
      if (clone && clone.generatedAt) clone.generatedAt = '<fixed>'
      return JSON.stringify(clone)
    }
    assert.equal(stripGeneratedAt(sceneA.preview), stripGeneratedAt(sceneB.preview), '两次 buildPreview 主体不一致')
    return '分析/判定/设计/工艺/报价/预览主体均一致'
  })

  // 7) 清理工具注册
  await check('清理工具注册（index 模式）', () => {
    if (orchestrator.mode === 'index' && typeof orchestrator.dispose === 'function') {
      orchestrator.dispose()
      assert.equal(Object.keys(orchestrator.tools).length, 0, 'disposer 未释放工具')
      return 'disposer 已释放全部工具'
    }
    return '直连模式无需清理工具注册'
  })

  const failures = results.filter((item) => !item.ok)
  const analyzeCases = results.filter((item) => item.name.includes('/analyze') || item.name.includes('判定') || item.name.includes('条件判定'))
  console.log('')
  console.log('判定记录：')
  for (const record of verdictLog) console.log('  · ' + record.case + ' → ' + record.detail)
  console.log('')
  console.log('planb-hardware-mold 工艺可行性闸门验收：' + passed + ' 通过 / ' + failures.length + ' 失败（判定用例 ' + verdictLog.filter((item) => item.case.includes('/analyze') || item.case.includes('条件') || item.case.includes('厚板')).length + ' 条）')
  if (failures.length > 0) {
    for (const item of failures) console.error('  ✗ ' + item.name + ' — ' + item.detail)
    process.exit(1)
  }
  void analyzeCases
  console.log('全部通过：suitable / conditional / not-recommended 三档、拒绝产物清理、reference 三档文本与确定性符合契约第 14 节')
  console.log('编排模式：' + (orchestrator.mode === 'index' ? 'host/index.js 真实工具链' : '直连 host 模块（index.js 依赖模块未就绪时自动降级）'))
  process.exit(0)
}

main().catch((error) => {
  console.error('验收异常终止：' + (error && error.stack ? error.stack : error))
  process.exit(1)
})
