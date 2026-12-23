#!/usr/bin/env node
/**
 * planb-injection-mold 工艺可行性闸门端到端验收。
 *
 * 按 gate-contract.md 第 7 节覆盖三档判定：正常塑料件 suitable 并生成方案；金属材料、
 * 轴类、钣金、多实体装配、微型件与低批量 not-recommended 且不产生任何模具产物；
 * 塑料小齿轮 conditional 并写入报告与报告章节；mold_reference 列出三档与替代工艺。
 * 缺少 Python 几何依赖时退出码 2，有断言失败退出码 1，全过退出码 0。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const hostDir = path.join(pluginRoot, 'host')
const outRoot = path.join('/tmp', 'planb-injection-mold-gate-verify')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const results = []
const verdictLog = []
let passed = 0

const PROCESS_FIT_SCHEMA = 'planb-mold/process-fit/v1'
const VERDICTS = ['suitable', 'conditional', 'not-recommended']
const MATERIAL_CLASSES = ['thermoplastic', 'metal', 'rubber', 'thermoset', 'ceramic-glass', 'composite-wood', 'unknown']
const CHECKLIST_STATUSES = ['ok', 'warn', 'block']
const EVIDENCE_KEYS = [
  'bboxMm', 'weightG', 'volumeMm3', 'projectedAreaCm2', 'wallMinMm', 'wallMeanMm',
  'draftMinDeg', 'holes', 'undercuts', 'solidCount', 'quantity', 'precision', 'sourceBase',
]
const PROCESS_FIT_EXPORTS = ['evaluateProcessFit', 'formatProcessFitText', 'formatRefusal', 'listProcessFitRules']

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
  return (bytes / 1024).toFixed(1) + ' KB'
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
  const candidates = [
    process.env.PLANB_MOLD_PYTHON,
    'python3',
    '/opt/anaconda3/bin/python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    'python',
  ].filter(Boolean)
  for (const candidate of candidates) {
    const probe = runPython(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy, fitz; print("ok")'], { timeout: 60000 })
    if (probe.status === 0) return candidate
  }
  return ''
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function readJsonIfExists(file) {
  if (!fs.existsSync(file)) return null
  try {
    return readJson(file)
  } catch {
    return null
  }
}

function readTextIfExists(file) {
  if (!fs.existsSync(file)) return ''
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

async function loadHostModule(name) {
  return await import(pathToFileURL(path.join(hostDir, name + '.js')).href)
}

async function loadModuleFile(file) {
  return await import(pathToFileURL(file).href)
}

function toPluginRelative(file) {
  return path.relative(pluginRoot, file).split(path.sep).join('/')
}

function folderOf(name) {
  return path.join(workspace, 'mold', name)
}

function analysisJsonOf(name) {
  return path.join(folderOf(name), 'input', 'analysis.json')
}

/** 规则数据文件可能在插件 data/ 或 host/data/，两处都认。 */
function resolveRulesFile() {
  const candidates = [
    path.join(hostDir, 'data', 'process-fit-rules.json'),
    path.join(pluginRoot, 'data', 'process-fit-rules.json'),
  ]
  return candidates.find((file) => fs.existsSync(file)) || ''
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
  } catch {
    entries = []
  }
  for (const entry of entries) {
    if (entry.toLowerCase().endsWith('.mold')) found.push(entry)
  }
  return found
}

function assertNoForbiddenArtifacts(label, folder) {
  const found = forbiddenArtifacts(folder)
  assert.deepEqual(found, [], label + ' 拒绝后仍存在模具产物：' + found.join('、'))
}

/**
 * 校验 process-fit/v1 字段契约（gate-contract.md §0），并返回 fit 方便继续断言。
 */
function assertProcessFitShape(fit, expectation = {}) {
  assert.ok(fit && typeof fit === 'object', 'processFit 缺失')
  assert.equal(fit.schema, PROCESS_FIT_SCHEMA, 'processFit.schema')
  assert.ok(VERDICTS.includes(fit.verdict), 'processFit.verdict=' + fit.verdict)
  if (expectation.verdict) {
    assert.equal(fit.verdict, expectation.verdict,
      'processFit.verdict 期望 ' + expectation.verdict + '，实际 ' + fit.verdict)
  }
  assert.ok(['high', 'medium', 'low'].includes(fit.confidence), 'processFit.confidence=' + fit.confidence)
  assert.equal(fit.process, 'injection-molding', 'processFit.process')
  assert.ok(typeof fit.summary === 'string' && fit.summary.trim() !== '', 'processFit.summary 为空')
  const material = fit.material && typeof fit.material === 'object' ? fit.material : {}
  assert.equal(typeof material.input, 'string', 'processFit.material.input 应为字符串')
  assert.equal(typeof material.resolved, 'string', 'processFit.material.resolved 应为字符串')
  assert.equal(typeof material.thermoplastic, 'boolean', 'processFit.material.thermoplastic 应为布尔值')
  assert.ok(MATERIAL_CLASSES.includes(material.class), 'processFit.material.class=' + material.class)
  assert.equal(typeof fit.productType, 'string', 'processFit.productType 应为字符串')
  assert.ok(Array.isArray(fit.blockers), 'processFit.blockers 应为数组')
  for (const blocker of fit.blockers) {
    assert.ok(typeof blocker.code === 'string' && blocker.code !== '', 'blocker.code 缺失')
    assert.ok(typeof blocker.title === 'string' && blocker.title !== '', 'blocker ' + blocker.code + ' title 缺失')
    assert.ok(typeof blocker.detail === 'string' && blocker.detail !== '', 'blocker ' + blocker.code + ' detail 缺失')
    assert.ok(Array.isArray(blocker.alternatives) && blocker.alternatives.length > 0,
      'blocker ' + blocker.code + ' 缺少 alternatives 替代工艺')
  }
  assert.ok(Array.isArray(fit.cautions), 'processFit.cautions 应为数组')
  for (const caution of fit.cautions) {
    assert.ok(typeof caution.code === 'string' && caution.code !== '', 'caution.code 缺失')
    assert.ok(typeof caution.title === 'string' && caution.title !== '', 'caution ' + caution.code + ' title 缺失')
    assert.ok(typeof caution.detail === 'string' && caution.detail !== '', 'caution ' + caution.code + ' detail 缺失')
    assert.ok(['high', 'medium', 'low'].includes(caution.severity), 'caution ' + caution.code + ' severity=' + caution.severity)
  }
  assert.ok(Array.isArray(fit.alternatives), 'processFit.alternatives 应为数组')
  const evidence = fit.evidence && typeof fit.evidence === 'object' ? fit.evidence : {}
  for (const key of EVIDENCE_KEYS) {
    assert.ok(Object.prototype.hasOwnProperty.call(evidence, key), 'processFit.evidence 缺少 ' + key)
  }
  assert.ok(Array.isArray(fit.checklist) && fit.checklist.length > 0, 'processFit.checklist 应为非空数组')
  for (const item of fit.checklist) {
    assert.ok(typeof item.item === 'string' && item.item !== '', 'checklist.item 缺失')
    assert.ok(CHECKLIST_STATUSES.includes(item.status), 'checklist「' + item.item + '」status=' + item.status)
    assert.ok(typeof item.detail === 'string', 'checklist「' + item.item + '」detail 缺失')
  }
  assert.ok(typeof fit.rulesVersion === 'string' && fit.rulesVersion.trim() !== '', 'processFit.rulesVersion 缺失')
  if (expectation.sourceBase) {
    assert.equal(evidence.sourceBase, expectation.sourceBase, 'processFit.evidence.sourceBase')
  }
  return fit
}

function fitSummary(fit) {
  const blockers = (fit.blockers || []).map((item) => item.code)
  const cautions = (fit.cautions || []).map((item) => item.code)
  return 'verdict=' + fit.verdict + ' · blockers=[' + blockers.join(',') + '] · cautions=[' + cautions.join(',') + ']'
}

/**
 * 场景定义：每个拒绝场景先在 analyze 阶段取证，再验证 scheme 拒绝与产物清理。
 */
const REFUSAL_SCENARIOS = [
  {
    label: '金属材料 45钢',
    blocker: 'material-not-thermoplastic',
    materialClass: 'metal',
    analyzeArgs: { path: 'fixtures/product-plate.step', material: '45钢', quantity: 50000, name: 'gate-analyze-metal' },
    analyzeFolder: 'gate-analyze-metal',
    schemeArgs: { path: 'fixtures/product-plate.step', name: 'gate-refuse-metal', material: '45钢', quantity: 50000, detail: 'schematic', buildPdf: false },
    schemeFolder: 'gate-refuse-metal',
  },
  {
    label: 'productType=shaft',
    blocker: 'product-type-unsuitable',
    analyzeArgs: { path: 'fixtures/product-plate.step', material: 'ABS', productType: 'shaft', quantity: 50000, name: 'gate-analyze-shaft' },
    analyzeFolder: 'gate-analyze-shaft',
    schemeArgs: { path: 'fixtures/product-plate.step', name: 'gate-refuse-shaft', material: 'ABS', productType: 'shaft', quantity: 50000, detail: 'schematic', buildPdf: false },
    schemeFolder: 'gate-refuse-shaft',
  },
  {
    label: 'productType=sheet-metal',
    blocker: 'product-type-unsuitable',
    analyzeArgs: { path: 'fixtures/product-plate.step', material: 'ABS', productType: 'sheet-metal', quantity: 50000, name: 'gate-analyze-sheet-metal' },
    analyzeFolder: 'gate-analyze-sheet-metal',
    schemeArgs: { path: 'fixtures/product-plate.step', name: 'gate-refuse-sheet-metal', material: 'ABS', productType: 'sheet-metal', quantity: 50000, detail: 'schematic', buildPdf: false },
    schemeFolder: 'gate-refuse-sheet-metal',
  },
  {
    label: '双实体装配体',
    blocker: 'multi-body-assembly',
    analyzeArgs: { path: 'fixtures/assembly-pair.step', material: 'ABS', quantity: 50000, name: 'gate-analyze-assembly' },
    analyzeFolder: 'gate-analyze-assembly',
    schemeArgs: { path: 'fixtures/assembly-pair.step', name: 'gate-refuse-assembly', material: 'ABS', quantity: 50000, detail: 'schematic', buildPdf: false },
    schemeFolder: 'gate-refuse-assembly',
  },
  {
    label: '微型件 2×2×0.5',
    blocker: 'micro-part',
    analyzeArgs: { path: 'fixtures/micro-part.step', material: 'ABS', quantity: 50000, name: 'gate-analyze-micro' },
    analyzeFolder: 'gate-analyze-micro',
    schemeArgs: { path: 'fixtures/micro-part.step', name: 'gate-refuse-micro', material: 'ABS', quantity: 50000, detail: 'schematic', buildPdf: false },
    schemeFolder: 'gate-refuse-micro',
  },
  {
    label: '低批量 quantity=50',
    blocker: 'low-volume',
    analyzeArgs: null,
    analyzeFolder: '',
    schemeArgs: { path: 'fixtures/product-plate.step', name: 'gate-refuse-low-volume', material: 'ABS', quantity: 50, detail: 'schematic', buildPdf: false },
    schemeFolder: 'gate-refuse-low-volume',
  },
]

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  console.log('planb-injection-mold 工艺可行性闸门验收 · 输出目录 ' + outRoot)

  const python = resolvePython()
  if (!python) {
    console.error('[mold-gate] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy / fitz），退出码 2')
    process.exit(2)
  }
  console.log('[mold-gate] Python: ' + python)

  // 夹具：product-plate 保持既有输出，新增 gear / assembly / micro 三个 STEP
  const fixtureScript = path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py')
  const fixtureRun = runPython(python, [fixtureScript, fixturesDir])
  const marker = String(fixtureRun.stdout || '').lastIndexOf('PLANB_MOLD_FIXTURES ')
  assert.ok(marker >= 0, '夹具生成失败：' + String(fixtureRun.stderr || '').slice(-500))
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(marker + 'PLANB_MOLD_FIXTURES '.length).split('\n')[0])
  assert.ok(fixturePayload.ok, '夹具生成失败：' + JSON.stringify(fixturePayload))
  for (const key of ['step', 'dxf', 'gear', 'assembly', 'micro']) {
    assert.ok(fixturePayload[key] && fixturePayload[key].path, '夹具缺少 ' + key)
    assert.ok(fs.existsSync(fixturePayload[key].path), '夹具文件不存在：' + fixturePayload[key].path)
  }

  await check('夹具生成（product-plate 不变 + gear/assembly/micro 真实几何）', () => {
    const plate = fixturePayload.step
    assert.ok(plate.bbox[0] > 115 && plate.bbox[0] < 125, 'product-plate bbox.x=' + plate.bbox[0])
    assert.ok(plate.bbox[1] > 75 && plate.bbox[1] < 85, 'product-plate bbox.y=' + plate.bbox[1])
    assert.ok(plate.bbox[2] > 15 && plate.bbox[2] < 21, 'product-plate bbox.z=' + plate.bbox[2])
    assert.ok(plate.volume > 50000, 'product-plate volume=' + plate.volume)
    assert.equal(plate.holes, 4)
    assert.ok(fixturePayload.dxf.size > 5000, 'product-plate.dxf 过小')
    const gear = fixturePayload.gear
    assert.ok(Math.abs(gear.bbox[0] - 10) < 0.05 && Math.abs(gear.bbox[1] - 10) < 0.05 && Math.abs(gear.bbox[2] - 3) < 0.05,
      'tiny-gear bbox=' + gear.bbox.join('×'))
    assert.ok(gear.volume > 40, 'tiny-gear volume=' + gear.volume)
    assert.equal(gear.teeth, 12)
    const assembly = fixturePayload.assembly
    assert.deepEqual(assembly.bbox.map((value) => Math.round(value)), [50, 20, 10])
    assert.equal(assembly.solidCount, 2)
    const micro = fixturePayload.micro
    assert.deepEqual(micro.bbox.map((value) => Math.round(value * 100) / 100), [2, 2, 0.5])
    return 'gear ' + gear.bbox.join('×') + ' mm / ' + Math.round(gear.volume) + ' mm³ · assembly solidCount=2 · micro ' + micro.bbox.join('×') + ' mm · DXF ' + formatBytes(fixturePayload.dxf.size)
  })

  // 模块与规则数据接线（gate-contract.md §6）
  let processFitModule = null
  await check('process-fit 模块与规则数据可加载', async () => {
    const moduleFile = path.join(hostDir, 'process-fit.js')
    assert.ok(fs.existsSync(moduleFile), '缺少 host/process-fit.js')
    const rulesFile = resolveRulesFile()
    assert.ok(rulesFile, '缺少 data/process-fit-rules.json（host/data 或插件 data）')
    const rules = readJson(rulesFile)
    assert.ok(rules && typeof rules === 'object' && Object.keys(rules).length > 0, '规则数据为空')
    assert.ok(rules.limits && typeof rules.limits === 'object', '规则数据缺少 limits')
    assert.ok(Array.isArray(rules.supportedPlastics) && rules.supportedPlastics.length >= 12, '规则数据 supportedPlastics 不完整')
    assert.ok(Array.isArray(rules.productTypes) && rules.productTypes.length >= 10, '规则数据 productTypes 不完整')
    const module = await loadModuleFile(moduleFile)
    processFitModule = module
    for (const name of PROCESS_FIT_EXPORTS) {
      assert.equal(typeof module[name], 'function', 'process-fit.js 缺少导出 ' + name)
    }
    const listed = module.listProcessFitRules()
    assert.ok(listed && typeof listed === 'object', 'listProcessFitRules() 未返回对象')
    return toPluginRelative(rulesFile) + ' · 导出 ' + PROCESS_FIT_EXPORTS.length + ' 个 · 规则版本 ' + String(listed.version || '—')
  })

  // 宿主工具注册（fake ctx 与 verify-mold 一致）
  const tools = {}
  const ctx = {
    dir: pluginRoot,
    logger: logger(),
    permission: 'workspace-write',
    tools: {
      register: (entry) => {
        tools[entry.definition.name] = entry
        return () => { delete tools[entry.definition.name] }
      },
    },
  }
  const dispose = (await loadHostModule('index')).apply(ctx, {
    pythonPath: python,
    outputSubdir: 'mold',
    region: 'shenzhen',
    defaultMaterial: 'ABS',
  })
  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }

  await check('工具定义接入 productType 参数', () => {
    const analyzeParams = (tools.mold_input_analyze && tools.mold_input_analyze.definition.parameters.properties) || {}
    const schemeParams = (tools.mold_scheme_generate && tools.mold_scheme_generate.definition.parameters.properties) || {}
    assert.ok(analyzeParams.productType, 'mold_input_analyze 缺少 productType 参数')
    assert.ok(schemeParams.productType, 'mold_scheme_generate 缺少 productType 参数')
    assert.ok(analyzeParams.quantity, 'mold_input_analyze 缺少 quantity 参数（闸门需要订单量）')
    return 'mold_input_analyze / mold_scheme_generate 均声明 productType'
  })

  // 规则数据必须驱动契约 §2 的 thick-wall 判定：数据文件漏阈值会让规则静默失效
  await check('规则数据阈值驱动契约 §2 判定（thick-wall）', () => {
    assert.ok(processFitModule, 'process-fit 模块未加载')
    const analysis = {
      source: { base: '3d', name: 'thick-wall-probe' },
      product: {
        bboxMm: { x: 100, y: 80, z: 20 },
        volumeMm3: 50000,
        weightG: 60,
        projectedAreaMm2: 4000,
        wallThicknessMm: { min: 5, mean: 18, method: 'ray-sample' },
        draftDeg: { min: 0, mean: 0, weightedMean: 0 },
        holes: [],
        undercuts: [],
        solidCount: 1,
        materialHint: 'ABS',
      },
    }
    const fit = processFitModule.evaluateProcessFit({
      analysis,
      options: { material: 'ABS', quantity: 50000, precision: 'standard' },
      rawMaterial: 'ABS',
      quantity: 50000,
      precision: 'standard',
    })
    assert.equal(fit.verdict, 'conditional', '平均壁厚 18 mm / 最小 5 mm 应为 conditional，实际 ' + fit.verdict)
    const codes = fit.cautions.map((item) => item.code)
    assert.ok(codes.includes('thick-wall'), 'cautions=[' + codes.join(',') + '] 缺少 thick-wall（检查 data/process-fit-rules.json 的 limits.thickMeanWallMm）')
    return '平均壁厚 18 / 最小 5 mm → caution thick-wall'
  })

  // 正常塑料件：analyze suitable
  let suitableFit = null
  await check('正常塑料件 · analyze verdict=suitable 且 processFit 字段齐全', async () => {
    const result = await tools.mold_input_analyze.run(
      { path: 'fixtures/product-plate.step', material: 'ABS', quantity: 50000, name: 'gate-analyze-suitable' },
      runCtx,
    )
    assert.equal(result.ok, true, 'analyze 失败：' + result.error)
    const output = String(result.output || '')
    assert.match(output, /工艺可行性/, 'analyze output 未显示工艺可行性判定')
    assert.match(output, /适合|可以做/, 'analyze output 未显示「适合/可以做」')
    const analysis = readJson(analysisJsonOf('gate-analyze-suitable'))
    const fit = assertProcessFitShape(analysis.processFit, { verdict: 'suitable', sourceBase: '3d' })
    assert.equal(fit.blockers.length, 0, 'suitable 不应有 blockers：' + JSON.stringify(fit.blockers.map((item) => item.code)))
    assert.equal(fit.cautions.length, 0, 'suitable 不应有 cautions：' + JSON.stringify(fit.cautions.map((item) => item.code)))
    assert.equal(fit.material.class, 'thermoplastic')
    assert.equal(fit.material.thermoplastic, true)
    assert.equal(fit.evidence.quantity, 50000, 'evidence.quantity=' + fit.evidence.quantity)
    assert.equal(fit.evidence.solidCount, 1)
    const report = readTextIfExists(path.join(folderOf('gate-analyze-suitable'), 'input', '产品分析说明.md'))
    assert.match(report, /工艺可行性/, '产品分析说明.md 未写入工艺可行性章节')
    suitableFit = fit
    verdictLog.push({ case: '正常塑料件/analyze', detail: fitSummary(fit) })
    return fitSummary(fit)
  })

  // 正常塑料件：scheme ok=true 且 report.processFit=suitable
  await check('正常塑料件 · scheme ok=true 且 report.processFit 判定 suitable', async () => {
    const result = await tools.mold_scheme_generate.run({
      path: 'fixtures/product-plate.step',
      name: 'gate-scheme-suitable',
      material: 'ABS',
      quantity: 50000,
      detail: 'schematic',
      buildPdf: false,
      overwrite: true,
    }, runCtx)
    assert.equal(result.ok, true, 'scheme 失败：' + result.error)
    assert.match(String(result.output || ''), /模具方案已生成/)
    const folder = folderOf('gate-scheme-suitable')
    const report = readJson(path.join(folder, 'report.json'))
    const fit = assertProcessFitShape(report.processFit, { verdict: 'suitable' })
    assert.equal(fit.blockers.length, 0)
    verdictLog.push({ case: '正常塑料件/scheme', detail: fitSummary(fit) })
    return 'report.processFit ' + fitSummary(fit) + ' · 方案文件与方案数据已生成'
  })

  // 拒绝场景：analyze 取证 + scheme 拒绝 + 目录清理
  for (const scenario of REFUSAL_SCENARIOS) {
    if (scenario.analyzeArgs) {
      await check(scenario.label + ' · analyze 判定 not-recommended（' + scenario.blocker + '）', async () => {
        const result = await tools.mold_input_analyze.run(scenario.analyzeArgs, runCtx)
        assert.equal(result.ok, true, 'analyze 失败：' + result.error)
        const output = String(result.output || '')
        assert.match(output, /工艺可行性/, 'analyze output 未显示工艺可行性判定')
        assert.match(output, /不建议/, 'analyze output 未显示「不建议」')
        assert.match(output, /替代工艺|建议工艺|替代方案/, 'analyze output 未给出替代工艺')
        assert.match(output, /不会生成模具方案|不会再生成方案/, 'analyze output 未提示后续不会生成模具方案')
        assert.match(output, /未生成|不会.*生成|拒绝生成/, 'analyze output 未提示不会生成方案')
        assert.doesNotMatch(output, /mold_scheme_generate|\bPython\b|\bJSON\b|schema/i, 'analyze output 含工具名或实现措辞')
        const analysis = readJson(analysisJsonOf(scenario.analyzeFolder))
        const fit = assertProcessFitShape(analysis.processFit, { verdict: 'not-recommended', sourceBase: '3d' })
        const codes = fit.blockers.map((item) => item.code)
        assert.ok(codes.includes(scenario.blocker), 'blockers=[' + codes.join(',') + '] 缺少 ' + scenario.blocker)
        if (scenario.materialClass) {
          assert.equal(fit.material.class, scenario.materialClass, 'material.class=' + fit.material.class)
          assert.equal(fit.material.thermoplastic, false)
        }
        verdictLog.push({ case: scenario.label + '/analyze', detail: fitSummary(fit) })
        return fitSummary(fit)
      })
    }
    await check(scenario.label + ' · scheme 拒绝且 error 含拒绝文案与替代工艺', async () => {
      const result = await tools.mold_scheme_generate.run(scenario.schemeArgs, runCtx)
      assert.equal(result.ok, false, '拒绝路径不应返回 ok=true')
      const error = String(result.error || '')
      for (const token of ['不建议', '建议工艺', '未生成']) {
        assert.ok(error.includes(token), '拒绝文案缺少「' + token + '」：' + error.slice(0, 240))
      }
      assert.match(error, /不建议生成注塑模方案/, '拒绝文案缺少标题行')
      assert.match(error, /判定：/, '拒绝文案缺少「判定：」行')
      assert.match(error, /原因：/, '拒绝文案缺少「原因：」行')
      assert.match(error, /如何重试：/, '拒绝文案缺少「如何重试：」行')
      assertNoForbiddenArtifacts(scenario.label, folderOf(scenario.schemeFolder))
      verdictLog.push({ case: scenario.label + '/scheme', detail: 'verdict=not-recommended · blocker=' + scenario.blocker })
      return error.split('\n')[0]
    })
  }

  // 小齿轮：analyze conditional
  await check('小齿轮 · analyze 判定 conditional（precision-gear）', async () => {
    const result = await tools.mold_input_analyze.run(
      { path: 'fixtures/tiny-gear.step', material: 'POM', productType: 'gear', quantity: 50000, name: 'gate-analyze-gear' },
      runCtx,
    )
    assert.equal(result.ok, true, 'analyze 失败：' + result.error)
    const output = String(result.output || '')
    assert.match(output, /工艺可行性/, 'analyze output 未显示工艺可行性判定')
    assert.match(output, /有条件/, 'analyze output 未显示「有条件」')
    const analysis = readJson(analysisJsonOf('gate-analyze-gear'))
    const fit = assertProcessFitShape(analysis.processFit, { verdict: 'conditional', sourceBase: '3d' })
    assert.equal(fit.blockers.length, 0, '齿轮不应有 blockers')
    assert.equal(fit.productType, 'gear')
    assert.equal(fit.material.class, 'thermoplastic')
    const codes = fit.cautions.map((item) => item.code)
    assert.ok(codes.includes('precision-gear'), 'cautions=[' + codes.join(',') + '] 缺少 precision-gear')
    verdictLog.push({ case: '小齿轮/analyze', detail: fitSummary(fit) })
    return fitSummary(fit)
  })

  // 小齿轮：scheme 有条件通过 + report.processFit + 报告章节
  await check('小齿轮 · scheme 有条件通过并写入 report.processFit 与工艺可行性章节', async () => {
    const result = await tools.mold_scheme_generate.run({
      path: 'fixtures/tiny-gear.step',
      name: 'gate-gear-scheme',
      material: 'POM',
      productType: 'gear',
      quantity: 50000,
      detail: 'schematic',
      buildPdf: false,
      overwrite: true,
    }, runCtx)
    assert.equal(result.ok, true, 'scheme 失败：' + result.error)
    const output = String(result.output || '')
    assert.match(output, /模具方案已生成/)
    assert.match(output, /有条件/, 'scheme output 未显示「有条件」')
    assert.match(output, /工艺可行性/, 'scheme output 未显示工艺可行性行')
    const folder = folderOf('gate-gear-scheme')
    const report = readJson(path.join(folder, 'report.json'))
    const fit = assertProcessFitShape(report.processFit, { verdict: 'conditional' })
    const cautionCodes = fit.cautions.map((item) => item.code)
    assert.ok(cautionCodes.includes('precision-gear'), 'report.processFit cautions 缺少 precision-gear')
    // §5：conditional 时 warnings 加入 cautions、risks 加入至少 high/medium 风险项
    const warnings = Array.isArray(report.warnings) ? report.warnings : []
    assert.ok(
      fit.cautions.some((caution) => warnings.some((warning) => String(warning).includes(String(caution.title)))),
      'report.warnings 未写入 cautions：' + JSON.stringify(warnings.slice(-4)),
    )
    const risks = Array.isArray(report.risks) ? report.risks : []
    assert.ok(
      fit.cautions.some((caution) => risks.some((risk) =>
        ['high', 'medium'].includes(String(risk.severity)) &&
        (String(risk.code || '').includes(String(caution.code)) || String(risk.title || '').includes(String(caution.title))))),
      'report.risks 未加入 caution 对应的 high/medium 风险项',
    )
    // 报告文本（Markdown 与 HTML）都应有工艺可行性章节
    const markdown = readTextIfExists(path.join(folder, '方案说明书.md'))
    const html = readTextIfExists(path.join(folder, '方案报告.html'))
    assert.match(markdown, /工艺可行性/, '方案说明书.md 缺少工艺可行性章节')
    assert.match(html, /工艺可行性/, '方案报告.html 缺少工艺可行性章节')
    verdictLog.push({ case: '小齿轮/scheme', detail: fitSummary(fit) })
    return fitSummary(fit) + ' · 方案说明书.md/方案报告.html 含工艺可行性章节'
  })

  // mold_reference 三档与替代工艺
  await check('mold_reference 输出可以做/有条件/不建议与替代工艺', async () => {
    const result = await tools.mold_reference.run({}, runCtx)
    assert.equal(result.ok, true, 'mold_reference 失败：' + result.error)
    const output = String(result.output || '')
    for (const token of ['可以做', '有条件', '不建议']) {
      assert.ok(output.includes(token), 'mold_reference 输出缺少「' + token + '」')
    }
    assert.match(output, /替代工艺|替代方案|CNC/, 'mold_reference 输出缺少替代工艺')
    return '三档说明 + 替代工艺均已列出（' + output.length + ' 字）'
  })

  // 所有拒绝路径的产物汇总复核（gate-contract.md §7 最后一条）
  await check('所有拒绝路径都没有方案文件/方案数据/图纸/三维目录', () => {
    const findings = []
    for (const scenario of REFUSAL_SCENARIOS) {
      const folder = folderOf(scenario.schemeFolder)
      for (const relative of forbiddenArtifacts(folder)) findings.push(scenario.label + ' → ' + relative)
    }
    assert.deepEqual(findings, [], '拒绝路径仍残留模具产物：' + findings.join('；'))
    return REFUSAL_SCENARIOS.length + ' 个拒绝场景的目录均无模具产物'
  })

  await check('清理工具注册', () => {
    if (typeof dispose === 'function') dispose()
    assert.equal(Object.keys(tools).length, 0)
    return 'disposer 已释放全部工具'
  })

  const failures = results.filter((item) => !item.ok)
  console.log('')
  console.log('判定记录：')
  for (const record of verdictLog) console.log('  · ' + record.case + ' → ' + record.detail)
  console.log('')
  console.log('planb-injection-mold 工艺可行性闸门验收：' + passed + ' 通过 / ' + failures.length + ' 失败')
  if (failures.length > 0) {
    for (const item of failures) console.error('  ✗ ' + item.name + ' — ' + item.detail)
    process.exit(1)
  }
  console.log('全部通过：suitable / conditional / not-recommended 三档与拒绝产物清理符合 gate-contract.md 第 7 节')
  process.exit(0)
}

main().catch((error) => {
  console.error('验收异常终止：' + (error && error.stack ? error.stack : error))
  process.exit(1)
})
