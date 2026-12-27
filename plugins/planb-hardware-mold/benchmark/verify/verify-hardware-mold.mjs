#!/usr/bin/env node
/**
 * planb-hardware-mold 示意级端到端验收。
 *
 * 覆盖五金模具数据目录与目录 API、八个工具的注册与释放、
 * 真实 DXF/STEP 板件分析（夹具 make-fixtures.py，DXF 必须 $INSUNITS=4）、
 * detail=schematic 全链路方案、设计/BOM/工艺/报价自洽与模块级确定性、4 张 2D 图纸 SVG/DXF 可解析、
 * 3D STEP/STL 可重导入、.hmold schema/体积/量化网格（用客户端 decode.js 解码）、
 * 错误分支与只读权限、not-recommended 拒绝不产生产物、客户端 bundle 标记与体积。
 *
 * 缺 Python 几何依赖（cadquery/OCP/ezdxf/numpy）时退出码 2；断言失败退出码 1；全过退出码 0。
 * 输出写 /tmp/planb-hardware-mold-verify，不写仓库。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { auditDrawingFolder } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const hostDir = path.join(pluginRoot, 'host')
const dataDir = path.join(pluginRoot, 'data')
const clientDir = path.join(pluginRoot, 'client')
const fixturesScript = path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py')
const { normalizeAnalysis } = await import(pathToFileURL(path.join(hostDir, 'analyze.js')).href)
// 允许用环境变量隔离验收目录，避免与并行运行的其它 agent 共用 /tmp 目录互相清理。
const outRoot = process.env.PLANB_HARDWARE_MOLD_VERIFY_OUT
  ? path.resolve(process.env.PLANB_HARDWARE_MOLD_VERIFY_OUT)
  : path.join('/tmp', 'planb-hardware-mold-verify')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const SCENE_SCHEMA = 'planb-hardware-mold/scene/v1'
const REPORT_SCHEMA = 'planb-hardware-mold/report/v1'
const FIT_SCHEMA = 'planb-hardware-mold/process-fit/v1'
const categoryEnum = ['plate', 'punch', 'die', 'guide', 'spring', 'fastener', 'strip', 'other']

const results = []
let passed = 0
let python = ''
let HOST = {}
let orchestrator = { mode: 'fallback', tools: {}, dispose: null, error: '' }
const schemeState = { name: 'verify-schematic', folder: '', report: null, scene: null }

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true, detail })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false, detail: error })
  console.error('  ✗ ' + name + '  —  ' + String(error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error))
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

function readText(file) {
  return fs.readFileSync(file, 'utf8')
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

function folderOf(name) {
  return path.join(workspace, 'hardware-mold', name)
}

function rel(target) {
  return path.relative(workspace, target).split(path.sep).join('/')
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
    process.env.PLANB_HARDWARE_MOLD_PYTHON,
    process.env.PLANB_MOLD_PYTHON,
    'python3',
    '/opt/anaconda3/bin/python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    'python',
  ].filter(Boolean)
  for (const candidate of candidates) {
    const probe = runPython(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy; print("ok")'], { timeout: 90000 })
    if (probe.status === 0) return candidate
  }
  return ''
}

let pythonEvalSeq = 0
function pythonEval(code, args = [], timeout = 240000) {
  pythonEvalSeq += 1
  const scriptFile = path.join(outRoot, 'python-eval-' + pythonEvalSeq + '.py')
  fs.writeFileSync(scriptFile, code, 'utf8')
  try {
    const result = runPython(python, [scriptFile, ...args], { timeout })
    return result
  } finally {
    fs.rmSync(scriptFile, { force: true })
  }
}

function pythonJson(marker, code, args = [], timeout = 240000) {
  const result = pythonEval(code, args, timeout)
  const stdout = String(result.stdout || '')
  const index = stdout.lastIndexOf(marker + ' ')
  assert.ok(index >= 0, 'Python 校验失败：' + String(result.stderr || '').slice(-600))
  return JSON.parse(stdout.slice(index + marker.length + 1).split('\n')[0])
}

async function loadHostModule(file) {
  return await import(pathToFileURL(path.join(hostDir, file)).href)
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
    ['exporters', 'exporters.js'],
    ['drawing', 'drawing.js'],
    ['manufacturingDrawings', 'manufacturing-drawings.js'],
    ['pythonBridge', 'python.js'],
    ['toolDefinitions', 'tool-definitions.js'],
  ]
  const missing = []
  for (const [key, file] of entries) {
    const resolved = path.join(hostDir, file)
    if (!fs.existsSync(resolved)) {
      missing.push(file)
      continue
    }
    try {
      HOST[key] = await loadHostModule(file)
    } catch (error) {
      missing.push(file + '（' + (error instanceof Error ? error.message : String(error)) + '）')
    }
  }
  return missing
}

async function loadOrchestrator() {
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
          return () => { delete tools[entry.definition.name] }
        },
      },
    }
    const dispose = await module.apply(ctx, {
      pythonPath: python,
      outputSubdir: 'hardware-mold',
      region: 'shenzhen',
      defaultMaterial: 'SECC',
      defaultDieType: 'auto',
      detailLevel: 'schematic',
      timeoutSeconds: 600,
    })
    return { mode: 'index', tools, dispose, error: '' }
  } catch (error) {
    return { mode: 'fallback', tools: {}, dispose: null, error: error instanceof Error ? error.message : String(error) }
  }
}

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function approx(actual, expected, tolerance, label) {
  assert.ok(Math.abs(finite(actual) - finite(expected)) <= tolerance, label + '：' + actual + ' 与 ' + expected + ' 相差超过 ' + tolerance)
}

function toolRun(name, args) {
  const entry = orchestrator.tools[name]
  assert.ok(entry && typeof entry.run === 'function', '工具未注册：' + name)
  return entry.run(args, { workspacePath: workspace, permission: 'workspace-write' })
}

const DXF_CHECK_CODE = [
  'import json, sys',
  'import ezdxf',
  'files = json.loads(sys.argv[1])',
  'out = []',
  'for item in files:',
  '    doc = ezdxf.readfile(item["path"])',
  '    layers = sorted(layer.dxf.name for layer in doc.layers)',
  '    out.append({',
  '        "id": item["id"],',
  '        "insunits": doc.header.get("$INSUNITS"),',
  '        "acadver": doc.header.get("$ACADVER"),',
  '        "entities": len(doc.modelspace()),',
  '        "layers": layers,',
  '        "dimensions": len(doc.modelspace().query("DIMENSION")),',
  '    })',
  'print("DXFCHECK " + json.dumps(out, ensure_ascii=False))',
].join('\n')

const STEP_CHECK_CODE = [
  'import json, sys',
  'import cadquery as cq',
  'shape = cq.importers.importStep(sys.argv[1]).val()',
  'box = shape.BoundingBox()',
  'solids = len(shape.Solids()) if hasattr(shape, "Solids") else 1',
  'print("STEPCHECK " + json.dumps({"x": box.xlen, "y": box.ylen, "z": box.zlen, "volume": shape.Volume(), "solids": solids}))',
].join('\n')

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  console.log('planb-hardware-mold 示意级验收 · 输出目录 ' + outRoot)

  python = resolvePython()
  if (!python) {
    console.error('[hardware-mold] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy），退出码 2')
    process.exit(2)
  }
  console.log('[hardware-mold] Python: ' + python)

  const missingModules = await loadHostModules()
  if (missingModules.length) {
    console.error('[hardware-mold] host 模块缺失：' + missingModules.join('；'))
    process.exit(1)
  }
  orchestrator = await loadOrchestrator()
  console.log('[hardware-mold] 编排模式：' + (orchestrator.mode === 'index' ? 'host/index.js apply 工具链' : '直连 host 模块（' + orchestrator.error + '）'))

  const fixtureRun = runPython(python, [fixturesScript, fixturesDir], { timeout: 240000 })
  const markerIndex = String(fixtureRun.stdout || '').lastIndexOf('PLANB_HARDWARE_MOLD_FIXTURES ')
  if (markerIndex < 0) {
    console.error('[hardware-mold] 夹具生成失败：' + String(fixtureRun.stderr || '').slice(-800))
    process.exit(1)
  }
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(markerIndex + 'PLANB_HARDWARE_MOLD_FIXTURES '.length).split('\n')[0])
  assert.ok(fixturePayload.ok, '夹具生成失败：' + JSON.stringify(fixturePayload))

  const FIXTURE_KEYS = ['secPlate', 'susPlate', 'noThickness', 'fineHole', 'thickPlate', 'plasticPlate', 'thinPlateStep', 'thickBlock', 'assembly', 'micro']
  const dxfFixtures = ['secPlate', 'susPlate', 'noThickness', 'fineHole', 'thickPlate', 'plasticPlate']

  await check('夹具生成：10 个夹具，DXF 为毫米单位（$INSUNITS=4）且可被 ezdxf 读取', () => {
    for (const key of FIXTURE_KEYS) {
      assert.ok(fixturePayload[key] && fixturePayload[key].path, '夹具缺少 ' + key)
      assert.ok(fs.existsSync(fixturePayload[key].path), '夹具文件不存在：' + key)
    }
    assert.ok(fixturePayload.secPlate.size > 1000, 'sec-plate.dxf 过小')
    assert.equal(fixturePayload.secPlate.thicknessMm, 1.5, 'SECC 夹具板厚')
    assert.equal(fixturePayload.secPlate.holes, 4, 'SECC 夹具孔数')
    assert.equal(fixturePayload.secPlate.bends, 1, 'SECC 夹具折弯数')
    assert.equal(fixturePayload.thinPlateStep.holes, 4, 'thin-plate.step 孔数')
    assert.equal(fixturePayload.assembly.solidCount, 2, 'assembly-pair.step 实体数')
    const payload = dxfFixtures.map((key) => ({ id: key, path: fixturePayload[key].path }))
    const checked = pythonJson('DXFCHECK', DXF_CHECK_CODE, [JSON.stringify(payload)])
    assert.equal(checked.length, dxfFixtures.length, 'DXF 检查数量')
    for (const item of checked) {
      assert.equal(item.insunits, 4, item.id + ' 的 $INSUNITS 不是 4（实际 ' + item.insunits + '）')
      assert.equal(item.acadver, 'AC1024', item.id + ' 的 $ACADVER 不是 AC1024（实际 ' + item.acadver + '）')
      assert.ok(item.entities >= 3, item.id + ' 实体过少：' + item.entities)
    }
    const totalEntities = checked.reduce((sum, item) => sum + item.entities, 0)
    return '10 个夹具 · 6 个 DXF 均 $INSUNITS=4 / AC1024 · 实体合计 ' + totalEntities + ' · SECC DXF ' + formatBytes(fixturePayload.secPlate.size)
  })

  await check('数据目录：板材/模具钢/模架/标准件/规则/工艺/费率齐备且 schema 正确', () => {
    const files = ['materials.json', 'die-bases.json', 'standard-parts.json', 'stamp-rules.json', 'processes.json', 'rates.json', 'process-fit-rules.json']
    const schemas = {}
    for (const file of files) {
      const target = path.join(dataDir, file)
      assert.ok(fs.existsSync(target), '缺少 data/' + file)
      const data = readJson(target)
      assert.ok(typeof data.schema === 'string' && data.schema.startsWith('planb-hardware-mold/'), file + ' schema=' + data.schema)
      assert.ok(typeof data.disclaimer === 'string' && data.disclaimer.length > 10, file + ' 缺少 disclaimer')
      schemas[file] = data.schema
    }
    const materials = readJson(path.join(dataDir, 'materials.json'))
    assert.ok(Array.isArray(materials.sheets) && materials.sheets.length >= 12, 'sheets=' + (materials.sheets || []).length)
    assert.ok(Array.isArray(materials.dieSteels) && materials.dieSteels.length >= 6, 'dieSteels=' + (materials.dieSteels || []).length)
    for (const sheet of materials.sheets) {
      assert.ok(sheet.id && sheet.densityGCm3 > 0 && finite(sheet.shearStrengthMPa) > 0, '板材参数不完整：' + JSON.stringify(sheet).slice(0, 120))
      assert.ok(finite(sheet.priceCnyPerKg) > 0, '板材 ' + sheet.id + ' 缺少参考价')
    }
    const bases = HOST.catalog.listDieBases()
    assert.ok(Array.isArray(bases) && bases.length >= 48, '模架档位数=' + (bases || []).length)
    const bySeries = new Map()
    for (const entry of bases) bySeries.set(entry.seriesId, (bySeries.get(entry.seriesId) || 0) + 1)
    assert.ok(bySeries.size >= 4, '模架系列数=' + bySeries.size)
    for (const [seriesId, count] of bySeries) assert.ok(count >= 12, '系列 ' + seriesId + ' 只有 ' + count + ' 档')
    for (const entry of bases) {
      assert.ok(entry.wMm > 0 && entry.lMm > 0 && entry.hMm > 0 && finite(entry.priceCny) > 0, '模架参数不完整：' + entry.id)
      assert.ok(entry.guidePostCount >= 2 && entry.guidePostDiaMm > 0, '模架导柱参数不完整：' + entry.id)
    }
    const categories = HOST.catalog.listPartCategories()
    assert.ok(Array.isArray(categories) && categories.length >= 10, '标准件类别数=' + (categories || []).length)
    for (const category of categories) assert.ok(category.count >= 4, '类别 ' + category.id + ' 只有 ' + category.count + ' 条')
    const rules = HOST.catalog.getStampRules()
    assert.ok(rules && typeof rules === 'object', 'stamp-rules 缺失')
    assert.ok(Array.isArray(rules.presses) && rules.presses.length >= 8, '压力机系列数=' + (rules.presses || []).length)
    assert.ok(rules.clearance && rules.clearance.byMaterialClass && Object.keys(rules.clearance.byMaterialClass).length >= 4, '间隙规则缺失')
    assert.ok(rules.clearance.bendingFactor && rules.clearance.bendingFactor.min > 1, '折弯间隙系数缺失')
    assert.ok(rules.force && rules.force.shearing && rules.force.shearing.formula, '冲裁力规则缺失')
    assert.ok(rules.force.stripping && rules.force.bending, '卸料/折弯力规则缺失')
    const template = HOST.catalog.getProcessTemplate()
    assert.ok(Array.isArray(template.steps) && template.steps.length >= 9, '工序模板数=' + (template.steps || []).length)
    assert.ok(Array.isArray(template.stages) && template.stages.length >= 6, '工艺阶段数=' + (template.stages || []).length)
    assert.equal(HOST.catalog.getProcessStep('design-dfm').id, 'design-dfm', 'getProcessStep 查询失败')
    const regions = HOST.catalog.listRegions()
    assert.ok(Array.isArray(regions) && regions.length >= 8, '地区数=' + (regions || []).length)
    assert.ok(finite(HOST.catalog.getRates('shenzhen').laborCnyPerHour) > 0, '深圳费率缺失')
    const fitRules = HOST.catalog.getProcessFitRules()
    assert.ok(fitRules && fitRules.limits, 'process-fit-rules 缺失')
    return '数据 7 个 · 板材 ' + materials.sheets.length + ' / 模具钢 ' + materials.dieSteels.length + ' · 模架 ' + bases.length + ' 档/' + bySeries.size + ' 系列 · 标准件 ' + categories.length + ' 类 · 工序 ' + template.steps.length
  })

  await check('目录 API：板材匹配、模架/模具钢选择与兜底', () => {
    const secc = HOST.catalog.getSheetMaterial('SECC')
    assert.equal(secc.matched, true, 'getSheetMaterial(SECC) 应匹配')
    assert.equal(secc.id, 'SECC')
    const unknown = HOST.catalog.getSheetMaterial('NOT-A-MATERIAL')
    assert.equal(unknown.matched, false, '未知板材应 matched:false 而不是抛异常')
    const steel = HOST.catalog.selectDieSteel({ purpose: 'punch', quantity: 20000, precision: 'standard', materialId: 'SECC', thicknessMm: 1.5 })
    assert.ok(steel && steel.id && steel.matched === true, 'selectDieSteel 未返回匹配的模具钢')
    assert.ok(steel.heatTreatment && steel.hardnessHRC, 'selectDieSteel 缺少热处理/硬度')
    const base = HOST.catalog.selectDieBase({ blankWMm: 180, blankLMm: 95, dieType: 'compound', thicknessMm: 1.5, quantity: 20000 })
    assert.ok(base && base.entry && base.entry.wMm >= 180 && base.entry.lMm >= 95, 'selectDieBase 未返回合适模架')
    assert.ok(Array.isArray(base.warnings), 'selectDieBase 缺少 warnings')
    const found = HOST.catalog.findParts('guide-post', { diameterMm: 25, limit: 3 })
    assert.ok(Array.isArray(found) && found.length >= 1, 'findParts 未返回导柱')
    assert.ok(found.every((item) => item.priceCny > 0 && item.id && item.spec), '标准件字段不完整')
    assert.ok(HOST.catalog.getPart(found[0].id), 'getPart 查询失败')
    return 'SECC 匹配 · 模具钢 ' + steel.id + ' · 模架 ' + base.entry.code + ' · 导柱 ' + found.length + ' 条'
  })

  await check('精密二维坐标保真：窄槽/偏心孔/异形轮廓保留到 0.0001 mm', () => {
    const analysis = normalizeAnalysis({
      source: { base: '2d', warnings: [] },
      product: {
        bboxMm: { x: 10.123456, y: 8.654321, z: 1.234567 },
        outline: [[0.123456, 0.654321], [10.123456, 0.654321], [10.123456, 8.654321]],
        holes: [{ id: 'H1', xMm: 1.234567, yMm: 2.345678, diameterMm: 0.876543 }],
        openings: [{ id: 'O1', shape: 'slot', xMm: 4.567891, yMm: 5.678912,
          widthMm: 1.234567, heightMm: 6.789123, pointsMm: [[4, 2], [5, 2], [5, 8]] }],
      },
    }, { ext: 'dxf', args: {}, sourcePath: 'precision.dxf', workspace: '' })
    assert.equal(analysis.product.outline[0][0], 0.1235)
    assert.equal(analysis.product.holes[0].xMm, 1.2346)
    assert.equal(analysis.product.openings[0].xMm, 4.5679)
    assert.equal(analysis.product.openings[0].pointsMm[0][0], 4)
    return '轮廓、孔位和异形开口保留四位小数'
  })

  await check('八工具注册（apply 假 ctx）：名称/参数 schema/disposer', () => {
    assert.equal(orchestrator.mode, 'index', 'host/index.js apply 不可用：' + orchestrator.error)
    const expected = ['hardware_2d_drawings', 'hardware_3d_build', 'hardware_input_analyze', 'hardware_quote', 'hardware_reference', 'hardware_scheme_generate', 'hardware_simulation', 'hardware_standard_parts']
    assert.deepEqual(Object.keys(orchestrator.tools).sort(), expected, '工具名与契约 §1 不一致')
    for (const name of expected) {
      const entry = orchestrator.tools[name]
      assert.equal(typeof entry.run, 'function', name + ' 缺少 run')
      assert.equal(entry.definition.name, name, name + ' definition.name 不一致')
      assert.ok(entry.definition.parameters && entry.definition.parameters.type === 'object', name + ' 缺少 object parameters')
      assert.ok(entry.definition.description.length > 20, name + ' description 过短')
    }
    const analyzeParams = orchestrator.tools.hardware_input_analyze.definition.parameters.properties || {}
    assert.ok(analyzeParams.path && analyzeParams.material && analyzeParams.quantity, 'hardware_input_analyze 参数不完整')
    const schemeParams = orchestrator.tools.hardware_scheme_generate.definition.parameters.properties || {}
    assert.ok(schemeParams.path && schemeParams.analysis && schemeParams.overwrite && schemeParams.options, 'hardware_scheme_generate 参数不完整')
    assert.deepEqual(schemeParams.detail.enum, ['schematic', 'machining'], 'detail 枚举不符')
    assert.equal(schemeParams.detail.default, 'machining', '五金方案默认加工级')
    const quoteParams = orchestrator.tools.hardware_quote.definition.parameters || {}
    assert.deepEqual(quoteParams.required, ['scheme'], 'hardware_quote required 应为 scheme')
    assert.equal(typeof orchestrator.dispose, 'function', 'apply 未返回 disposer')
    return expected.length + ' 个工具 · 参数 schema 与契约一致'
  })

  // 真实 DXF 分析
  let dxfAnalysis = null
  let dxfFit = null
  await check('真实 DXF 分析：SECC 1.5 mm 平板件（4 孔 1 折弯）→ suitable', async () => {
    const result = await toolRun('hardware_input_analyze', { path: 'fixtures/sec-plate.dxf', material: 'SECC', quantity: 20000, name: 'verify-analyze-dxf' })
    assert.equal(result.ok, true, 'analyze 失败：' + (result.error || ''))
    assert.match(String(result.output || ''), /工艺可行性/, 'analyze 输出缺少工艺可行性')
    assert.ok((result.deliverables || []).length >= 1, 'analyze 未返回 deliverable')
    const analysisFile = path.join(folderOf('verify-analyze-dxf'), 'input', 'analysis.json')
    assert.ok(fs.existsSync(analysisFile), '未写出 input/analysis.json')
    dxfAnalysis = readJson(analysisFile)
    dxfFit = dxfAnalysis.processFit
    assert.equal(dxfAnalysis.source.base, '2d', 'DXF 输入 base 应为 2d')
    assert.equal(dxfAnalysis.source.format, 'dxf', 'source.format 应为 dxf')
    assert.equal(dxfAnalysis.source.pythonUsed, true, 'DXF 分析应使用 Python')
    assert.ok(dxfAnalysis.drawing && Array.isArray(dxfAnalysis.drawing.outline) && dxfAnalysis.drawing.outline.length >= 4, '未解析出主视图外轮廓')
    assert.equal(dxfAnalysis.product.thicknessSource, 'drawing', '板厚来源应为 drawing')
    approx(dxfAnalysis.product.thicknessMm, 1.5, 0.01, '板厚')
    assert.equal(dxfAnalysis.product.holes.length, 4, '孔数应为 4，实际 ' + dxfAnalysis.product.holes.length)
    assert.ok(dxfAnalysis.product.bends.length >= 1, '未识别折弯注记')
    approx(dxfAnalysis.product.bboxMm.x, 180, 0.5, '外形 X')
    approx(dxfAnalysis.product.bboxMm.y, 95, 0.5, '外形 Y')
    assert.ok(dxfAnalysis.product.flatAreaMm2 > 15000, '展开面积异常：' + dxfAnalysis.product.flatAreaMm2)
    assert.ok(Array.isArray(dxfAnalysis.risks), 'analysis.risks 应为数组')
    assert.equal(dxfFit.schema, FIT_SCHEMA, 'processFit schema')
    assert.equal(dxfFit.verdict, 'suitable', 'judgment：' + dxfFit.verdict + ' · ' + dxfFit.summary)
    assert.ok(fs.existsSync(path.join(folderOf('verify-analyze-dxf'), 'input', '板件分析报告.md')), '未写出板件分析报告.md')
    return 'bbox ' + dxfAnalysis.product.bboxMm.x.toFixed(1) + '×' + dxfAnalysis.product.bboxMm.y.toFixed(1) + '×' + dxfAnalysis.product.thicknessMm + ' mm · 4 孔 · ' + dxfAnalysis.product.bends.length + ' 折弯 · 判定 ' + dxfFit.verdict
  })

  await check('真实 STEP 分析：薄板件包围盒/厚度/实体数', async () => {
    const result = await toolRun('hardware_input_analyze', { path: 'fixtures/thin-plate.step', material: 'SECC', quantity: 20000, name: 'verify-analyze-step' })
    assert.equal(result.ok, true, 'STEP analyze 失败：' + (result.error || ''))
    const analysis = readJson(path.join(folderOf('verify-analyze-step'), 'input', 'analysis.json'))
    assert.equal(analysis.source.base, '3d', 'STEP 输入 base 应为 3d')
    assert.equal(analysis.source.format, 'step', 'source.format 应为 step')
    assert.equal(analysis.product.solidCount, 1, '实体数应为 1')
    approx(analysis.product.bboxMm.x, 180, 1, 'STEP bbox.x')
    approx(analysis.product.bboxMm.y, 95, 1, 'STEP bbox.y')
    approx(analysis.product.thicknessMm, 1.5, 0.25, 'STEP 板厚')
    assert.ok(Array.isArray(analysis.product.holes), 'holes 应为数组')
    assert.equal(analysis.product.holes.length, 4, 'STEP 孔数应为 4，实际 ' + analysis.product.holes.length)
    assert.ok(analysis.product.faceCount > 0, 'faceCount 异常')
    assert.ok(analysis.productMeshPath && fs.existsSync(path.join(folderOf('verify-analyze-step'), 'input', 'product-mesh.json')), 'STEP 未输出预览网格')
    const fit = analysis.processFit
    assert.ok(['suitable', 'conditional'].includes(fit.verdict), 'STEP 薄板判定异常：' + fit.verdict)
    return 'bbox ' + analysis.product.bboxMm.x.toFixed(1) + '×' + analysis.product.bboxMm.y.toFixed(1) + '×' + analysis.product.thicknessMm + ' mm · ' + analysis.product.holes.length + ' 孔 · 判定 ' + fit.verdict
  })

  await check('多开口平板 DXF 分析：8 个开口（4 圆 / 2 矩形 / 2 长槽）+ flat-view 展开毛坯', async () => {
    const result = await toolRun('hardware_input_analyze', { path: 'fixtures/multi-opening.dxf', material: 'SECC', quantity: 20000, name: 'verify-analyze-multi' })
    assert.equal(result.ok, true, '多开口 DXF analyze 失败：' + (result.error || ''))
    const analysis = readJson(path.join(folderOf('verify-analyze-multi'), 'input', 'analysis.json'))
    const product = analysis.product
    assert.equal(product.openings.length, 8, '开口数应为 8，实际 ' + product.openings.length)
    const shapeCounts = product.openings.reduce((acc, opening) => {
      acc[opening.shape] = (acc[opening.shape] || 0) + 1
      return acc
    }, {})
    assert.deepEqual(shapeCounts, { circle: 4, rect: 2, slot: 2 }, '开口形状分布不符：' + JSON.stringify(shapeCounts))
    assert.equal(product.holes.length, 4, '圆孔清单应保留 4 个圆孔')
    for (const opening of product.openings) {
      assert.ok(opening.widthMm > 0 && opening.heightMm > 0 && opening.areaMm2 > 0 && opening.perimeterMm > 0, '开口尺寸字段不完整：' + JSON.stringify(opening).slice(0, 120))
      if (opening.shape !== 'circle') assert.ok(Array.isArray(opening.pointsMm) && opening.pointsMm.length >= 4, '异形开口缺少轮廓点：' + opening.id)
    }
    const flat = product.flatPattern
    assert.equal(flat.mode, 'flat-view', '平板件展开模式应为 flat-view')
    approx(flat.lengthMm, 180, 0.5, '展开毛坯长度')
    approx(flat.widthMm, 95, 0.5, '展开毛坯宽度')
    approx(flat.thicknessMm, 1.5, 0.05, '展开毛坯板厚')
    assert.ok(product.openingPerimeterMm > 300, '开口总周长异常：' + product.openingPerimeterMm)
    assert.equal(product.features.opening, 8, 'features.opening 应为 8')
    assert.equal(analysis.processFit.evidence.openingCount, 8, 'processFit.evidence.openingCount 应为 8')
    return '8 开口（圆 4 / 矩形 2 / 长槽 2）· 展开 ' + flat.lengthMm + '×' + flat.widthMm + '×' + flat.thicknessMm + ' mm · 开口周长 ' + product.openingPerimeterMm + ' mm'
  })

  // 全链路示意级
  let schemeOutput = null
  let schemeDurationMs = 0
  await check('全链路生成示意级方案（detail=schematic，含 2D/3D/报价）', async () => {
    assert.ok(fs.existsSync(path.join(workspace, 'fixtures', 'sec-plate.dxf')), '前置夹具被清理：fixtures/sec-plate.dxf 不存在')
    const result = await toolRun('hardware_scheme_generate', {
      path: 'fixtures/sec-plate.dxf',
      name: schemeState.name,
      material: 'SECC',
      quantity: 20000,
      region: 'shenzhen',
      detail: 'schematic',
      build2d: true,
      build3d: true,
      buildPdf: false,
      overwrite: true,
    })
    assert.equal(result.ok, true, '方案生成失败：' + (result.error || ''))
    schemeOutput = String(result.output || '')
    schemeDurationMs = finite(result.durationMs)
    assert.match(schemeOutput, /五金模具方案已生成/, '输出缺少生成成功提示')
    assert.match(schemeOutput, /工艺可行性/, '输出缺少工艺可行性')
    assert.ok(String(result.deliverables || []).length >= 8, 'deliverables=' + (result.deliverables || []).length)
    assert.ok(schemeDurationMs > 0 && schemeDurationMs < 300000, '方案生成耗时异常：' + schemeDurationMs)
    schemeState.folder = folderOf(schemeState.name)
    assert.ok(fs.existsSync(path.join(schemeState.folder, 'report.json')), '未生成 report.json')
    assert.ok(fs.existsSync(path.join(schemeState.folder, '五金模具方案.hmold')), '未生成 .hmold')
    schemeState.report = readJson(path.join(schemeState.folder, 'report.json'))
    schemeState.scene = readJson(path.join(schemeState.folder, '五金模具方案.hmold'))
    return '耗时 ' + (schemeDurationMs / 1000).toFixed(1) + ' s · deliverables ' + result.deliverables.length + ' · 目录 ' + rel(schemeState.folder)
  })

  await check('方案产物齐全：报告/说明书/HTML/工艺卡/报价单/4 CSV/4 图纸/3D', () => {
    const folder = schemeState.folder
    const required = [
      'report.json', '五金模具方案.hmold', '方案说明书.md', '方案报告.html', '工艺说明.md', '报价单.md',
      '物料清单.csv', '标准件清单.csv', '工艺路线.csv', '报价明细.csv',
    ]
    for (const file of required) {
      const target = path.join(folder, file)
      assert.ok(fs.existsSync(target), '缺少 ' + file)
      assert.ok(fs.statSync(target).size > 100, file + ' 内容为空')
    }
    for (const legacy of ['scheme.md', 'report.html', 'process.md', 'quote.md', 'bom.csv', 'standard-parts.csv', 'process.csv', 'quote.csv', schemeState.name + '.hmold']) {
      assert.ok(!fs.existsSync(path.join(folder, legacy)), '仍存在英文交付名：' + legacy)
    }
    const drawings = schemeState.report.drawings
    assert.ok(Array.isArray(drawings) && drawings.length === 4, '图纸数量应为 4，实际 ' + (drawings || []).length)
    for (const sheet of drawings) {
      assert.ok(sheet.id && sheet.title && sheet.sheetSize, '图纸元数据不完整：' + JSON.stringify(sheet).slice(0, 120))
      assert.ok(fs.existsSync(path.join(folder, sheet.dxf)), '缺少 ' + sheet.dxf)
      assert.ok(fs.existsSync(path.join(folder, sheet.svg)), '缺少 ' + sheet.svg)
      assert.ok(fs.statSync(path.join(folder, sheet.dxf)).size > 1000, sheet.dxf + ' 过小')
      assert.ok(fs.statSync(path.join(folder, sheet.svg)).size > 500, sheet.svg + ' 过小')
      assert.ok(sheet.widthMm > 0 && sheet.heightMm > 0, sheet.id + ' 图幅尺寸缺失')
    }
    const stepPath = path.join(folder, '3d', '模具装配.step')
    const stlPath = path.join(folder, '3d', '模具装配.stl')
    assert.ok(fs.existsSync(stepPath) && fs.statSync(stepPath).size > 20000, '3D STEP 缺失或过小')
    assert.ok(fs.existsSync(stlPath) && fs.statSync(stlPath).size > 5000, '3D STL 缺失或过小')
    assert.ok(fs.existsSync(path.join(folder, '3d', '等轴测图.svg')), '等轴测 SVG 缺失')
    return '报告/说明书/HTML/工艺/报价/4 CSV · 4 图纸 · STEP ' + formatBytes(fs.statSync(stepPath).size) + ' · STL ' + formatBytes(fs.statSync(stlPath).size)
  })

  await check('设计自洽：模具类型/排样/间隙/冲裁折弯力/压力机/模架/板件/冲头/BOM 合计', () => {
    const design = schemeState.report.design
    assert.equal(design.schema, 'planb-hardware-mold/design/v1', 'design schema')
    assert.equal(design.dieType.id, schemeState.report.design.dieType.id)
    assert.ok(['single', 'compound', 'progressive'].includes(design.dieType.id), '模具类型非法：' + design.dieType.id)
    assert.ok(design.dieType.reason.length > 4, '模具类型缺少选择理由')
    assert.ok(design.dieType.stationCount >= 1, 'stationCount 异常')
    assert.equal(design.processPlan.schema || 'planb-hardware-mold/process-plan/v1', 'planb-hardware-mold/process-plan/v1')
    assert.ok(Array.isArray(design.processPlan.operations) && design.processPlan.operations.length >= 2, 'processPlan.operations 不足')
    const strip = design.strip
    if (design.dieType.id === 'progressive') {
      assert.notEqual(strip.mode, 'none', '连续模必须有排样')
      assert.ok(strip.widthMm > 0 && strip.pitchMm > 0, '排样条宽/步距缺失')
      assert.ok(strip.utilizationPct > 0, '排样材料利用率缺失')
    } else {
      assert.equal(strip.mode, 'none', '非连续模 strip.mode 应为 none')
    }
    const clearance = design.clearance
    assert.ok(clearance.punchingMm > 0 && clearance.punchingMm < 0.4, '冲裁间隙异常：' + clearance.punchingMm)
    assert.ok(clearance.factorPct >= 4 && clearance.factorPct <= 14, '间隙系数异常：' + clearance.factorPct)
    assert.ok(clearance.bendingMm > 0, '折弯间隙缺失')
    const force = design.force
    assert.ok(force.shearingKn > 0, '冲裁力缺失')
    approx(force.totalKn, force.shearingKn + force.strippingKn + force.bendingKn, 1, '总冲压力')
    assert.ok(force.pressTonnageT > 0, '压力机吨位缺失')
    assert.ok([25, 40, 63, 80, 100, 125, 160, 200, 250, 315, 400].includes(force.pressSeriesT), '压力机系列不在标准档：' + force.pressSeriesT)
    const dieBase = design.dieBase
    assert.ok(dieBase.wMm > 0 && dieBase.lMm > 0 && dieBase.hMm > 0, '模架尺寸缺失')
    assert.ok(dieBase.wMm >= 180 && dieBase.lMm >= 95, '模架小于板件展开尺寸')
    assert.ok(dieBase.guidePostCount >= 2 && dieBase.guidePostDiaMm > 0, '模架导柱参数缺失')
    const roles = new Set(design.plates.map((plate) => plate.role))
    for (const role of ['upper-shoe', 'die-plate', 'lower-shoe', 'punch-holder', 'stripper-plate']) {
      assert.ok(roles.has(role) || design.plates.some((plate) => String(plate.role || '').includes(role.split('-')[0])), '模板结构缺少角色 ' + role + '；实际 ' + Array.from(roles).join(','))
    }
    assert.ok(design.plates.length >= 6, '模板数量不足：' + design.plates.length)
    for (const plate of design.plates) {
      assert.ok(plate.thicknessMm > 0 && plate.materialName, '模板字段不完整：' + plate.id)
      // 上下模座随标准模架成套采购（memo:true，价格计入标准件行），自制板才有独立金额。
      if (plate.memo !== true) assert.ok(finite(plate.priceCny) > 0, '自制模板缺少金额：' + plate.id)
    }
    assert.ok(design.plates.some((plate) => plate.memo === true), '模架成套采购的模座应标记 memo，避免重复计价')
    const punchQty = design.punches.reduce((sum, punch) => sum + finite(punch.quantity, 1), 0)
    assert.ok(design.punches.length >= 1 && punchQty >= 4, '冲头数量不足：' + punchQty)
    for (const punch of design.punches) assert.ok(punch.name && punch.materialName && punch.priceCny >= 0, '冲头字段不完整：' + punch.id)
    assert.equal(design.bends.length >= 0, true)
    assert.ok(Array.isArray(design.standardParts) && design.standardParts.length >= 5, '外购标准件不足：' + (design.standardParts || []).length)
    for (const part of design.standardParts) {
      assert.ok(part.name && part.spec && part.standard && finite(part.priceCny) > 0, '标准件字段不完整：' + part.id)
    }
    assert.ok(design.press.shutHeightMm > 0 && design.press.tableWMm > 0 && design.press.model, '压力机参数不完整')
    const partSum = design.plates.reduce((sum, item) => sum + finite(item.priceCny), 0)
      + design.punches.reduce((sum, item) => sum + finite(item.priceCny), 0)
      + design.standardParts.reduce((sum, item) => sum + finite(item.priceCny), 0)
    approx(design.bomTotalCny, partSum, 1, 'BOM 合计')
    assert.ok(design.keySpecs.length >= 5, '关键规格不足')
    assert.ok(design.assumptions.length >= 3, '设计假设不足')
    return design.dieType.name + ' · 模架 ' + dieBase.code + ' · ' + design.plates.length + ' 模板/' + punchQty + ' 冲头/' + design.standardParts.length + ' 标准件 · BOM ¥' + finite(design.bomTotalCny).toFixed(2)
  })

  await check('BOM 自洽：三类自制件/冲头/外购件金额求和等于 bomTotalCny 与 .hmold', () => {
    const design = schemeState.report.design
    const plates = design.plates.reduce((sum, item) => sum + finite(item.priceCny), 0)
    const punches = design.punches.reduce((sum, item) => sum + finite(item.priceCny), 0)
    const standards = design.standardParts.reduce((sum, item) => sum + finite(item.priceCny), 0)
    assert.ok(plates > 0 && punches > 0 && standards > 0, 'BOM 三类金额应为正')
    approx(design.bomTotalCny, plates + punches + standards, 1, '三类 BOM 求和')
    const sceneBom = schemeState.scene.bom
    assert.ok(Array.isArray(sceneBom), '.hmold bom 应为数组')
    assert.equal(sceneBom.length, design.plates.length + design.punches.length + design.standardParts.length, '.hmold BOM 行数应等于设计三类合计')
    const groups = new Set(sceneBom.map((row) => row.group))
    for (const group of ['plate', 'punch', 'standard']) assert.ok(groups.has(group), '.hmold BOM 缺少分组 ' + group)
    const sceneSum = sceneBom.reduce((sum, row) => sum + finite(row.priceCny, finite(row.quantity) * finite(row.unitPriceCny)), 0)
    approx(sceneSum, design.bomTotalCny, 1, '.hmold BOM 金额与设计 BOM 合计')
    return '自制 ¥' + plates.toFixed(0) + ' / 冲头 ¥' + punches.toFixed(0) + ' / 外购 ¥' + standards.toFixed(0) + ' = ¥' + finite(design.bomTotalCny).toFixed(2)
  })

  await check('工艺自洽：13 道工序覆盖阶段、工时×费率、交期与合计', () => {
    const processInfo = schemeState.report.process
    assert.equal(processInfo.schema, 'planb-hardware-mold/process/v1', 'process schema')
    const route = processInfo.route
    assert.ok(Array.isArray(route) && route.length >= 9, '工序数不足：' + (route || []).length)
    const stages = Array.from(new Set(route.map((row) => row.stage)))
    for (const stage of ['设计', '备料', '热处理', '装配', '试模']) assert.ok(stages.includes(stage), '工艺缺少阶段 ' + stage + '；实际 ' + stages.join(','))
    assert.ok(stages.length >= 6, '工艺阶段数不足：' + stages.length)
    let hoursSum = 0
    for (const row of route) {
      assert.ok(row.seq > 0 && row.id && row.name && row.stage, '工序字段不完整：' + JSON.stringify(row).slice(0, 100))
      const hours = finite(row.hours, finite(row.setupHours) + finite(row.runHours))
      assert.ok(hours > 0, row.name + ' 工时缺失')
      hoursSum += hours
      approx(row.amountCny, hours * finite(row.rateCnyPerHour), 0.5, row.id + ' 金额=工时×费率')
      assert.ok(finite(row.rateCnyPerHour) > 0, row.id + ' 费率缺失')
    }
    approx(processInfo.totalHours, hoursSum, 0.1, '工艺总工时')
    assert.ok(finite(processInfo.totalAmountCny) > 0, '工艺总金额缺失')
    assert.ok(processInfo.leadTimeDays >= 5 && processInfo.leadTimeDays <= 90, '交期异常：' + processInfo.leadTimeDays)
    assert.ok(Array.isArray(processInfo.milestones), 'milestones 缺失')
    return route.length + ' 道工序 · ' + stages.length + ' 阶段(' + stages.join('/') + ') · ' + finite(processInfo.totalHours).toFixed(1) + ' h · ' + processInfo.leadTimeDays + ' 天'
  })

  await check('报价自洽：明细/分组/区间/敏感性/驱动/假设/询价包与 CSV/Markdown', () => {
    const cost = schemeState.report.cost
    assert.equal(cost.schema, 'planb-hardware-mold/cost/v1', 'cost schema')
    assert.equal(cost.currency, 'CNY')
    assert.ok(cost.totalCny > 10000, '总价异常：' + cost.totalCny)
    approx(cost.perPartCny, cost.totalCny / finite(cost.quantity, schemeState.report.options.quantity), 0.02, '单件摊销')
    const fields = ['materialCny', 'standardPartsCny', 'machiningCny', 'heatTreatmentCny', 'tryoutCny', 'designCny', 'managementCny', 'riskReserveCny', 'profitCny', 'taxCny']
    const fieldsSum = fields.reduce((sum, key) => sum + finite(cost[key]), 0)
    approx(fieldsSum, cost.totalCny, 1, '成本字段求和=总价')
    const linesSum = cost.lines.reduce((sum, line) => sum + finite(line.amountCny), 0)
    approx(linesSum, cost.directCostCny, 1, '报价明细求和=直接成本')
    const groupSum = cost.groups.reduce((sum, group) => sum + finite(group.amountCny), 0)
    approx(groupSum, cost.totalCny, 1, '报价分组合计=总价')
    const shareSum = cost.groups.reduce((sum, group) => sum + finite(group.pct, finite(group.sharePct)), 0)
    assert.ok(shareSum > 90 && shareSum < 110, '分组占比合计异常：' + shareSum)
    for (const line of cost.lines) assert.ok(line.name && line.unit && finite(line.qty) > 0 && finite(line.unitPriceCny) >= 0, '报价明细字段不完整')
    const sensitivityIds = new Set(cost.sensitivity.map((item) => item.id))
    assert.ok(cost.sensitivity.length >= 4, '敏感性条数不足：' + cost.sensitivity.length)
    for (const id of ['quantity', 'precision']) assert.ok(sensitivityIds.has(id), '敏感性缺少 ' + id + '；实际 ' + Array.from(sensitivityIds).join(','))
    assert.ok(sensitivityIds.has('die-type') || sensitivityIds.has('dieType'), '敏感性缺少模具类型项；实际 ' + Array.from(sensitivityIds).join(','))
    assert.ok(sensitivityIds.has('expedite') || sensitivityIds.has('lead-time'), '敏感性缺少交期项；实际 ' + Array.from(sensitivityIds).join(','))
    for (const item of cost.sensitivity) {
      assert.ok(item.label && Number.isFinite(Number(item.deltaPct)) && Number.isFinite(Number(item.totalCny)), '敏感性字段不完整：' + JSON.stringify(item).slice(0, 100))
    }
    const range = cost.estimateRange
    assert.ok(range && finite(range.lowCny) > 0 && finite(range.highCny) > finite(range.lowCny), '估算区间无效')
    approx(range.typicalCny, cost.totalCny, 0.02, '区间典型值=总价')
    assert.ok(finite(range.lowCny) < finite(range.typicalCny) && finite(range.typicalCny) < finite(range.highCny), '区间未按低/典型/高排序')
    assert.equal(range.method, '规则区间', '区间 method 应为「规则区间」')
    assert.ok(['low', 'medium', 'high'].includes(String(range.confidence)), '置信度非法：' + range.confidence)
    assert.ok(Array.isArray(range.basis) && range.basis.length >= 3, '区间依据不足')
    assert.ok(Array.isArray(range.factors) && range.factors.length >= 1, '区间因子缺失')
    assert.ok(Array.isArray(cost.drivers) && cost.drivers.length >= 3, '成本驱动不足')
    for (let index = 1; index < cost.drivers.length; index += 1) {
      assert.ok(finite(cost.drivers[index - 1].amountCny) >= finite(cost.drivers[index].amountCny), '成本驱动未按金额降序')
    }
    for (const driver of cost.drivers) assert.ok(driver.id && driver.label && driver.note && ['high', 'medium', 'low'].includes(driver.impact), '成本驱动字段不完整：' + JSON.stringify(driver).slice(0, 100))
    assert.ok(cost.assumptions.length >= 3, '报价假设不足')
    assert.equal(cost.rfq.schema, 'planb-hardware-mold/rfq/v1', 'rfq schema')
    assert.ok(typeof cost.rfq.markdown === 'string' && cost.rfq.markdown.length > 500, '询价包 markdown 过短')
    assert.ok(cost.rfq.markdown.includes('询价'), '询价包缺少询价标题')
    const quoteMd = readText(path.join(schemeState.folder, '报价单.md'))
    assert.ok(quoteMd.length > 500 && /报价|总价/.test(quoteMd), 'quote.md 缺少报价内容')
    return '总价 ¥' + finite(cost.totalCny).toFixed(2) + ' · 单件 ¥' + finite(cost.perPartCny).toFixed(2) + ' · 区间 ' + finite(range.lowCny).toFixed(0) + '–' + finite(range.highCny).toFixed(0) + '（' + range.confidence + '）· ' + cost.sensitivity.length + ' 敏感性/' + cost.drivers.length + ' 驱动'
  })

  await check('报告文本：scheme.md 章节齐全、report.html 自包含可打印', () => {
    const markdown = readText(path.join(schemeState.folder, '方案说明书.md'))
    assert.ok(markdown.length > 3000, 'scheme.md 过短：' + markdown.length)
    for (const token of ['工艺可行性', '排样', '模架', '冲裁', '折弯', '压力机', 'BOM', '工艺', '交期', '报价', '风险', '假设', '边界']) {
      assert.ok(markdown.includes(token), 'scheme.md 缺少章节/关键词：' + token)
    }
    const html = readText(path.join(schemeState.folder, '方案报告.html'))
    assert.ok(html.length > 3000, 'report.html 过短')
    assert.ok(html.includes('<html') && html.includes('</html>'), 'report.html 不是完整 HTML')
    assert.ok(!/<(?:script|link)[^>]+(?:src|href)="https?:/i.test(html), 'report.html 含外链资源，不满足自包含')
    assert.ok(!/https?:\/\//i.test(html.replace(/<a\b[^>]*>/gi, '')), 'report.html 正文含外部 URL')
    assert.ok(html.includes('工艺可行性'), 'report.html 缺少工艺可行性章节')
    const processMd = readText(path.join(schemeState.folder, '工艺说明.md'))
    assert.ok(processMd.length > 300 && processMd.includes('工序'), 'process.md 内容异常')
    return '方案说明书.md ' + formatBytes(markdown.length) + ' · 方案报告.html ' + formatBytes(html.length) + ' · 自包含'
  })

  await check('多开口示意方案：design.punches 含 profile、关键规格体现开口、BOM/.hmold 保留异形冲头', async () => {
    const name = 'verify-multi'
    const result = await toolRun('hardware_scheme_generate', {
      path: 'fixtures/multi-opening.dxf',
      name,
      material: 'SECC',
      quantity: 20000,
      region: 'shenzhen',
      detail: 'schematic',
      build2d: true,
      build3d: false,
      buildPdf: false,
      overwrite: true,
    })
    assert.equal(result.ok, true, '多开口方案生成失败：' + (result.error || ''))
    const folder = folderOf(name)
    const report = readJson(path.join(folder, 'report.json'))
    const scene = readJson(path.join(folder, '五金模具方案.hmold'))
    const profilePunches = report.design.punches.filter((punch) => punch.kind === 'profile')
    assert.ok(profilePunches.length >= 1, 'design.punches 缺少 kind=profile 的异形冲头')
    const profileQuantity = profilePunches.reduce((sum, punch) => sum + finite(punch.quantity, 1), 0)
    assert.ok(profileQuantity >= 4, '异形冲头数量不足：' + profileQuantity)
    const profileShapes = new Set(profilePunches.map((punch) => punch.shape))
    assert.ok(profileShapes.has('rect') && profileShapes.has('slot'), '异形冲头形状未覆盖 rect/slot：' + Array.from(profileShapes).join(','))
    for (const punch of profilePunches) {
      assert.ok(punch.name && punch.widthMm > 0 && punch.heightMm > 0, '异形冲头字段不完整：' + JSON.stringify(punch).slice(0, 120))
      assert.ok(finite(punch.perimeterMm) > 0, '异形冲头缺少周长：' + punch.id)
    }
    assert.equal(report.design.part.openingCount, 8, 'design.part.openingCount 应为 8')
    assert.equal(report.design.part.holeCount, 4, 'design.part 圆孔数应保留 4')
    assert.ok((report.design.keySpecs || []).some((item) => String(item).includes('开口 8')), 'keySpecs 未写明开口 8 个')
    assert.equal(scene.schema, SCENE_SCHEMA, '多开口 .hmold schema')
    assert.ok(Array.isArray(scene.design.punches) && scene.design.punches.some((punch) => punch.kind === 'profile'), '.hmold design.punches 缺少 profile 冲头')
    const bomProfileRows = scene.bom.filter((row) => row.group === 'punch' && /异形/.test(row.name))
    assert.ok(bomProfileRows.length >= 1, '.hmold BOM 未保留异形冲头行')
    const decode = await import(pathToFileURL(path.join(clientDir, 'decode.js')).href)
    const decoded = decode.decodeScene(readText(path.join(folder, '五金模具方案.hmold')))
    assert.equal(decoded.product.openingStats.total, 8, '客户端解码开口数应为 8')
    assert.equal(decoded.product.openingStats.circle, 4, '客户端解码圆孔数应为 4')
    assert.equal(decoded.product.openingStats.profile, 4, '客户端解码异形开口数应为 4')
    assert.equal(decoded.product.flatPattern.mode, 'flat-view', '客户端解码展开模式')
    approx(decoded.product.flatPattern.lengthMm, 180, 0.5, '客户端展开毛坯长度')
    assert.ok(decoded.stats.profilePunchCount >= 1, '客户端统计缺少 profile 冲头')
    assert.ok(decoded.stats.bomProfilePunchCount >= 1, '客户端 BOM 统计缺少异形冲头')
    assert.ok(decoded.bom.filter((row) => row.profile).every((row) => row.kindLabel.includes('异形')), '客户端 BOM 异形冲头缺少中文类别')
    return 'profile 冲头 ' + profilePunches.length + ' 组 / 数量 ' + profileQuantity + ' · 开口 8（圆 4 / 异形 4）· BOM 异形 ' + bomProfileRows.length + ' 行 · 客户端解码通过'
  })

  await check('旧 4 圆平板不回归：openings=4 圆孔、无 profile 冲头', () => {
    const analysis = readJson(path.join(folderOf('verify-analyze-dxf'), 'input', 'analysis.json'))
    assert.equal(analysis.product.openings.length, 4, '旧平板 openings 应仍为 4')
    assert.ok(analysis.product.openings.every((opening) => opening.shape === 'circle'), '旧平板开口应全部为圆孔')
    assert.equal(analysis.product.flatPattern.mode, 'flat-view', '旧平板展开模式应为 flat-view')
    const design = schemeState.report.design
    assert.equal(design.punches.filter((punch) => punch.kind === 'profile').length, 0, '旧平板不应生成异形冲头')
    const punchKinds = new Set(design.punches.map((punch) => punch.kind))
    assert.ok(!punchKinds.has('profile'), '旧平板冲头类别出现 profile：' + Array.from(punchKinds).join(','))
    assert.equal(schemeState.scene.bom.filter((row) => row.group === 'punch' && /异形/.test(row.name)).length, 0, '旧平板 BOM 不应出现异形冲头')
    assert.equal(schemeState.report.design.part.openingCount, 4, '旧平板 design.part.openingCount 应为 4')
    return 'openings=4 圆孔 · 冲头类别 ' + Array.from(punchKinds).join('/') + ' · 无异形冲头'
  })

  await check('.hmold schema 与摘要/产品/设计/图纸/BOM/工艺/报价/风险/交付文件', () => {
    const scene = schemeState.scene
    assert.equal(scene.schema, SCENE_SCHEMA, '.hmold schema')
    assert.equal(scene.version, '1.0.0', 'version')
    assert.equal(scene.detail, 'schematic', 'detail 应为 schematic')
    assert.ok(scene.name && scene.id, 'id/name 缺失')
    assert.ok(!String(scene.generatedAt || '').includes(workspace), 'generatedAt 异常')
    const summary = scene.summary
    assert.ok(summary.partName && summary.material && summary.thicknessMm > 0, 'summary 基础字段缺失')
    assert.ok(summary.dieType && summary.dieBase, 'summary 缺少模具类型/模架')
    assert.ok(summary.stations >= 1 && summary.pressTonnageT > 0, 'summary 缺少工位/压力机')
    assert.ok(summary.leadTimeDays >= 5 && summary.totalCny > 0, 'summary 缺少交期/总价')
    assert.equal(summary.currency, 'CNY')
    assert.ok(scene.product && scene.product.bboxMm.length === 3, 'product.bboxMm 缺失')
    assert.ok(scene.design && scene.design.dieType && scene.design.plates.length >= 6, 'design 缺失')
    assert.ok(Array.isArray(scene.parts) && scene.parts.length >= 6, 'parts 数量不足：' + (scene.parts || []).length)
    for (const part of scene.parts) {
      assert.ok(part.id && part.name && categoryEnum.includes(part.category), '零件字段非法：' + JSON.stringify(part).slice(0, 100))
      assert.ok(part.mesh && part.mesh.scale > 0 && part.mesh.vertexCount > 0 && part.mesh.positions, '零件网格字段缺失：' + part.id)
    }
    assert.ok(Array.isArray(scene.drawings) && scene.drawings.length === 4, 'drawings 数量')
    assert.ok(Array.isArray(scene.bom) && scene.bom.length >= 10, 'bom 数量')
    assert.ok(Array.isArray(scene.process) && scene.process.length >= 9, 'process 数量')
    assert.ok(scene.cost.totalCny > 0 && scene.cost.groups.length >= 8, 'cost 缺失')
    assert.ok(Array.isArray(scene.risks) && scene.risks.length >= 1, 'risks 缺失')
    assert.equal(scene.processFit.schema, FIT_SCHEMA, '.hmold processFit schema')
    assert.ok(Array.isArray(scene.assumptions) && scene.assumptions.length >= 3, 'assumptions 缺失')
    assert.ok(Array.isArray(scene.boundaries) && scene.boundaries.length >= 3, 'boundaries 缺失')
    assert.ok(Array.isArray(scene.artifacts) && scene.artifacts.length >= 8, 'artifacts 不足：' + (scene.artifacts || []).length)
    assert.ok(Array.isArray(scene.warnings), 'warnings 应为数组')
    const text = readText(path.join(schemeState.folder, '五金模具方案.hmold'))
    assert.ok(!text.includes(workspace), '.hmold 含工作区绝对路径')
    const bytes = Buffer.byteLength(text, 'utf8')
    assert.ok(bytes <= 1900 * 1024, '.hmold 超过 1900 KB 预算：' + formatBytes(bytes))
    assert.ok(bytes <= 2 * 1024 * 1024, '.hmold 超过宿主 2 MB 上限')
    return formatBytes(bytes) + ' · ' + scene.parts.length + ' 零件 · 图纸 ' + scene.drawings.length + ' · BOM ' + scene.bom.length + ' · 工序 ' + scene.process.length
  })

  await check('.hmold 量化网格（int16/uint16 base64）可被客户端 decode.js 解码', async () => {
    const decode = await import(pathToFileURL(path.join(clientDir, 'decode.js')).href)
    const scene = decode.decodeScene(readText(path.join(schemeState.folder, '五金模具方案.hmold')))
    assert.equal(scene.schema, SCENE_SCHEMA, '客户端解码 schema')
    assert.equal(scene.detail, 'schematic', '客户端解码 detail')
    assert.equal(scene.stats.renderableParts, schemeState.scene.parts.length, '可渲染零件数')
    assert.equal(scene.stats.drawings, undefined)
    assert.equal(scene.stats.drawingCount, 4, '客户端解码图纸数')
    assert.ok(scene.stats.triangleCount > 100 && scene.stats.triangleCount <= 90000, '三角面数异常：' + scene.stats.triangleCount)
    assert.equal(scene.stats.bomCount, schemeState.scene.bom.length, 'BOM 数')
    assert.equal(scene.stats.processCount, schemeState.scene.process.length, '工序数')
    assert.equal(scene.processFit.verdict, schemeState.report.processFit.verdict, '客户端判定与报告不一致')
    assert.ok(scene.summary.totalCny > 0, '客户端总价缺失')
    for (const part of scene.parts) {
      assert.ok(part.positions === null || part.positions.length >= 9, '客户端网格解码异常：' + part.id)
    }
    return '客户端解码通过 · 可渲染 ' + scene.stats.renderableParts + ' 零件 · ' + scene.stats.triangleCount + ' 三角形 · 图纸 ' + scene.stats.drawingCount + ' · BOM ' + scene.stats.bomCount
  })

  await check('4 张 2D 图纸：内联 SVG 无脚本/外链，DXF 为 R2010 + $INSUNITS=4 且含图层', () => {
    const drawings = schemeState.report.drawings
    const sheets = []
    for (const sheet of drawings) {
      const svg = readText(path.join(schemeState.folder, sheet.svg))
      assert.ok(/^(<\?xml[^>]*>\s*)?<svg/.test(svg.trim()), sheet.id + ' SVG 不是以 <svg 开头')
      assert.ok(svg.includes('</svg>'), sheet.id + ' SVG 不完整')
      assert.ok(!/<script/i.test(svg), sheet.id + ' SVG 含脚本')
      assert.ok(!/\b(?:href|src)\s*=\s*["']https?:/i.test(svg), sheet.id + ' SVG 含外部引用')
      assert.ok(!/<image\b/i.test(svg), sheet.id + ' SVG 含位图外链')
      assert.ok(svg.includes('<text'), sheet.id + ' SVG 缺少文字标注')
      assert.ok(['A1', 'A2', 'A3'].includes(sheet.sheetSize), sheet.id + ' 图幅非法：' + sheet.sheetSize)
      sheets.push({ id: sheet.id, path: path.join(schemeState.folder, sheet.dxf) })
    }
    const checked = pythonJson('DXFCHECK', DXF_CHECK_CODE, [JSON.stringify(sheets)])
    assert.equal(checked.length, 4, 'DXF 数量')
    let entitySum = 0
    for (const item of checked) {
      assert.equal(item.insunits, 4, item.id + ' $INSUNITS 不是 4')
      assert.equal(item.acadver, 'AC1024', item.id + ' 不是 R2010 DXF')
      assert.ok(item.entities > 40, item.id + ' 实体过少：' + item.entities)
      for (const layer of ['OUTLINE', 'FRAME', 'TITLE', 'DIM']) assert.ok(item.layers.includes(layer), item.id + ' 缺少图层 ' + layer)
      assert.equal(typeof item.dimensions, 'number', item.id + ' DIMENSION 统计异常')
      entitySum += item.entities
    }
    const dimSum = drawings.reduce((sum, sheet) => sum + finite(sheet.dimCount), 0)
    assert.ok(dimSum >= 8, '示意图纸参考尺寸过少：' + dimSum)
    return drawings.map((sheet) => sheet.id + '(' + sheet.sheetSize + ')').join('、') + ' · DXF 实体 ' + entitySum + ' · 参考尺寸 ' + dimSum
  })

  await check('示意图纸排版审计：互压/压线/越界/字号', () => {
    return auditDrawingFolder(python, [path.join(schemeState.folder, 'drawings'), path.join(folderOf('verify-multi'), 'drawings')], {
      requireZero: ['text-line', 'text-overlap', 'outside-frame', 'small-font'],
    })
  })

  await check('铝板双排用料、旋转方向、排距与偏心圆孔', async () => {
    const input = structuredClone(schemeState.report)
    input.options = { ...input.options, material: 'AL5052', dieType: 'progressive', stripMode: 'double-row' }
    const { design } = HOST.scheme.buildScheme(input)
    const strip = design.strip
    assert.equal(strip.rowCount, 2)
    const across = strip.rotationDeg === 90 ? design.part.blankLengthMm : design.part.blankWidthMm
    approx(strip.widthMm, 2 * (strip.edgeMm + across) + strip.bridgeMm, 0.02, '条宽')
    approx(strip.materialWeightPer1000Kg, strip.widthMm * strip.pitchMm * design.part.thicknessMm * 2.68 / 2000, 0.05, '双排用料')
    input.design = design
    Object.assign(strip, { widthMm: 380, pitchMm: 97, bridgeMm: 2, edgeMm: 9, rotationDeg: 90, rowSpacingMm: 182 })
    input.analysis.product.openings = [input.analysis.product.openings[0]]
    input.analysis.product.holes = [input.analysis.product.holes[0]]
    const { buildDrawings } = await import('../../host/drawing.js')
    const sheet = buildDrawings(input).sheets.find((item) => item.id === '02-strip-layout')
    const file = path.join(outRoot, 'double-row.dxf')
    fs.writeFileSync(file, sheet.dxf)
    const result = pythonEval([
      'import sys, ezdxf',
      'm = ezdxf.readfile(sys.argv[1]).modelspace()',
      'circles = [c for c in m.query("CIRCLE") if c.dxf.layer == "PUNCH"]',
      'assert len(circles) == 2 * int(sys.argv[2]), len(circles)',
      'scale = circles[0].dxf.radius / 4',
      'pts = [v for line in m.query("LINE") if line.dxf.layer == "STRIP" for v in [line.dxf.start, line.dxf.end]]',
      'x0, y0 = min(p.x for p in pts), min(p.y for p in pts)',
      'actual = sorted((round((c.dxf.center.x-x0)/scale, 2), round((c.dxf.center.y-y0)/scale, 2)) for c in circles)',
      'expected = [(97*i + 48.5 + 17.5, y - 60) for i in range(int(sys.argv[2])) for y in [99, 281]]',
      'assert actual == expected, (actual, expected)',
    ].join('\n'), [file, String(strip.stages.length)])
    assert.equal(result.status, 0, result.stderr)
    return strip.stages.length + ' 工位，双排孔位逐个核对'
  })

  await check('3D 示意装配：STEP 可重导入、STL 体积、等轴测 SVG', () => {
    const folder = schemeState.folder
    const stepPath = path.join(folder, '3d', '模具装配.step')
    const stlPath = path.join(folder, '3d', '模具装配.stl')
    const isoPath = path.join(folder, '3d', '等轴测图.svg')
    const checked = pythonJson('STEPCHECK', STEP_CHECK_CODE, [stepPath])
    const design = schemeState.report.design
    const dieBase = design.dieBase
    assert.ok(checked.solids >= 1, 'STEP 实体数异常：' + checked.solids)
    assert.ok(checked.volume > 10000, 'STEP 体积异常：' + checked.volume)
    assert.ok(checked.x > dieBase.wMm * 0.6 && checked.x < dieBase.wMm * 1.6, 'STEP X 尺寸异常：' + checked.x)
    assert.ok(checked.y > dieBase.lMm * 0.6 && checked.y < dieBase.lMm * 1.6, 'STEP Y 尺寸异常：' + checked.y)
    assert.ok(checked.z > 40, 'STEP Z 尺寸异常：' + checked.z)
    assert.ok(fs.statSync(stlPath).size > 5000, 'STL 过小')
    const iso = readText(isoPath)
    assert.ok(iso.trim().startsWith('<svg') && !/<script/i.test(iso), '等轴测 SVG 非法')
    assert.equal(schemeState.report.manufacturing.detail, 'schematic', '示意级 manufacturing.detail 应为 schematic')
    return 'STEP ' + checked.x.toFixed(1) + '×' + checked.y.toFixed(1) + '×' + checked.z.toFixed(1) + ' mm / ' + checked.solids + ' 实体 · STL ' + formatBytes(fs.statSync(stlPath).size) + ' · 等轴测 ' + formatBytes(fs.statSync(isoPath).size)
  })

  await check('4 个 CSV 可解析：BOM / 标准件 / 工艺 / 报价行数合理', () => {
    const folder = schemeState.folder
    const expectations = [
      ['物料清单.csv', 10, '名称'],
      ['标准件清单.csv', 5, '标准'],
      ['工艺路线.csv', 9, '阶段'],
      ['报价明细.csv', 8, '费用组'],
    ]
    const details = []
    for (const [file, minRows, token] of expectations) {
      const text = readText(path.join(folder, file))
      const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '')
      assert.ok(lines.length >= minRows, file + ' 行数不足：' + lines.length)
      assert.ok(lines[0].length > 4, file + ' 表头异常')
      assert.ok(text.includes(token), file + ' 缺少列/关键词「' + token + '」')
      details.push(file + ':' + (lines.length - 1))
    }
    const rows = details.join(' · ')
    return rows
  })

  await check('确定性：同分析重复 buildScheme/Process/Cost/Preview 结果一致', () => {
    const analysis = readJson(path.join(schemeState.folder, 'input', 'analysis.json'))
    const options = HOST.scheme.normalizeOptions({ ...schemeState.report.options })
    const first = {
      design: HOST.scheme.buildScheme({ analysis, options, catalog: HOST.catalog }).design,
      process: HOST.process.buildProcess({ analysis, design: HOST.scheme.buildScheme({ analysis, options, catalog: HOST.catalog }).design, options, catalog: HOST.catalog }).process,
    }
    const designAgain = HOST.scheme.buildScheme({ analysis, options, catalog: HOST.catalog }).design
    assert.equal(JSON.stringify(first.design), JSON.stringify(designAgain), '两次 buildScheme 结果不一致')
    const processAgain = HOST.process.buildProcess({ analysis, design: designAgain, options, catalog: HOST.catalog }).process
    assert.equal(JSON.stringify(first.process), JSON.stringify(processAgain), '两次 buildProcess 结果不一致')
    const costA = HOST.cost.buildCost({ analysis, design: designAgain, process: processAgain, options, catalog: HOST.catalog }).cost
    const costB = HOST.cost.buildCost({ analysis, design: designAgain, process: processAgain, options, catalog: HOST.catalog }).cost
    assert.equal(JSON.stringify(costA), JSON.stringify(costB), '两次 buildCost 结果不一致')
    const sceneOf = (cost) => {
      const scene = HOST.preview.buildPreview({
        id: schemeState.name, name: schemeState.name, options, analysis, design: designAgain, process: processAgain, cost,
        risks: [], parts: [], drawings: [], artifacts: [], detail: 'schematic', processFit: schemeState.report.processFit,
        manufacturing: {}, warnings: [], boundaries: [],
      }).preview
      delete scene.generatedAt
      return JSON.stringify(scene)
    }
    assert.equal(sceneOf(costA), sceneOf(costB), '两次 buildPreview 结果不一致')
    return '设计/工艺/报价/预览主体均一致'
  })

  await check('hardware_quote 重算报价：数量/地区生效且两次结果一致', async () => {
    const schemeRel = rel(path.join(schemeState.folder, '五金模具方案.hmold'))
    const before = readJson(path.join(schemeState.folder, 'report.json'))
    const first = await toolRun('hardware_quote', { scheme: schemeRel, quantity: 50000, region: 'suzhou' })
    assert.equal(first.ok, true, 'hardware_quote 失败：' + (first.error || ''))
    assert.match(String(first.output || ''), /报价已重算/, '输出缺少报价重算提示')
    const after = readJson(path.join(schemeState.folder, 'report.json'))
    assert.equal(Number(after.options.quantity), 50000, 'report.options.quantity 未更新')
    assert.equal(after.options.region, 'suzhou', 'report.options.region 未更新')
    assert.notEqual(Math.round(after.cost.totalCny), Math.round(before.cost.totalCny), '重算后总价未变化')
    approx(after.cost.perPartCny, after.cost.totalCny / 50000, 0.02, '重算后单件摊销')
    assert.ok(after.cost.estimateRange && Math.abs(after.cost.estimateRange.typicalCny - after.cost.totalCny) < 0.02, '重算后区间典型值不等于总价')
    assert.ok(readText(path.join(schemeState.folder, '报价单.md')).length > 500, 'quote.md 未更新')
    const second = await toolRun('hardware_quote', { scheme: schemeRel, quantity: 50000, region: 'suzhou' })
    assert.equal(second.ok, true, '第二次报价失败')
    const afterAgain = readJson(path.join(schemeState.folder, 'report.json'))
    assert.equal(Math.round(afterAgain.cost.totalCny), Math.round(after.cost.totalCny), '报价不确定')
    assert.deepEqual(afterAgain.cost.sensitivity, after.cost.sensitivity, '敏感性不确定')
    return '新总价 ¥' + finite(after.cost.totalCny).toFixed(2) + '（原 ¥' + finite(before.cost.totalCny).toFixed(2) + '）· 苏州/50000 件 · 两次一致'
  })

  await check('hardware_3d_build 按 .hmold 重建示意装配', async () => {
    const schemeRel = rel(path.join(schemeState.folder, '五金模具方案.hmold'))
    const result = await toolRun('hardware_3d_build', { scheme: schemeRel })
    assert.equal(result.ok, true, 'hardware_3d_build 失败：' + (result.error || ''))
    assert.match(String(result.output || ''), /模具 3D 装配已重建/, '输出缺少重建提示')
    assert.ok((result.deliverables || []).length >= 3, '3D deliverables 不足：' + (result.deliverables || []).length)
    const scene = readJson(path.join(schemeState.folder, '五金模具方案.hmold'))
    assert.ok(Array.isArray(scene.parts) && scene.parts.length >= 6, '重建后 .hmold parts 丢失')
    assert.equal(scene.detail, 'schematic', '重建后 detail')
    return (result.deliverables || []).length + ' 个交付物 · 零件 ' + scene.parts.length + ' · ' + (finite(result.durationMs) / 1000).toFixed(1) + ' s'
  })

  await check('hardware_2d_drawings 按 .hmold 重建 4 张图纸', async () => {
    const schemeRel = rel(path.join(schemeState.folder, '五金模具方案.hmold'))
    const result = await toolRun('hardware_2d_drawings', { scheme: schemeRel, formats: ['dxf', 'svg'] })
    assert.equal(result.ok, true, 'hardware_2d_drawings 失败：' + (result.error || ''))
    assert.match(String(result.output || ''), /模具 2D 图纸已重建/, '输出缺少重建提示')
    assert.ok((result.deliverables || []).length >= 8, '2D deliverables 不足：' + (result.deliverables || []).length)
    const report = readJson(path.join(schemeState.folder, 'report.json'))
    assert.equal(report.drawings.length, 4, '重建后图纸数量')
    for (const sheet of report.drawings) {
      assert.ok(fs.existsSync(path.join(schemeState.folder, sheet.dxf)), '重建后缺少 ' + sheet.dxf)
      assert.ok(fs.existsSync(path.join(schemeState.folder, sheet.svg)), '重建后缺少 ' + sheet.svg)
    }
    return (result.deliverables || []).length + ' 个图纸交付物 · 4 张 DXF/SVG'
  })

  await check('hardware_standard_parts 与 hardware_reference 文本', async () => {
    const parts = await toolRun('hardware_standard_parts', { category: 'guide-post', limit: 5 })
    assert.equal(parts.ok, true, 'standard_parts 失败：' + (parts.error || ''))
    assert.ok(String(parts.output || '').includes('|'), '标准件输出缺少表格')
    assert.ok(String(parts.output || '').includes('导柱'), '标准件输出缺少导柱')
    const reference = await toolRun('hardware_reference', {})
    assert.equal(reference.ok, true, 'reference 失败')
    for (const token of ['输入格式', '能力边界', '工艺可行性', '替代工艺', '不建议']) {
      assert.ok(String(reference.output || '').includes(token), 'reference 缺少「' + token + '」')
    }
    const fitSection = await toolRun('hardware_reference', { section: 'process-fit' })
    assert.equal(fitSection.ok, true, 'reference process-fit 失败')
    assert.ok(String(fitSection.output || '').length > 200, 'reference process-fit 内容过短')
    return '标准件表 ' + String(parts.output).split('\n').length + ' 行 · reference ' + String(reference.output).length + ' 字'
  })

  await check('not-recommended 拒绝且不写方案文件（塑料件）', async () => {
    const name = 'verify-refusal'
    const result = await toolRun('hardware_scheme_generate', { path: 'fixtures/plastic-plate.dxf', name, material: 'ABS', quantity: 20000, overwrite: true })
    assert.equal(result.ok, false, '塑料件不应生成方案')
    const errorText = String(result.error || '')
    for (const token of ['不建议生成五金模具方案', '判定：', '原因：', '建议工艺：', '未生成任何模具方案文件']) {
      assert.ok(errorText.includes(token), '拒绝文案缺少「' + token + '」：' + errorText.slice(0, 300))
    }
    assert.ok(result.processFit && result.processFit.verdict === 'not-recommended', '拒绝结果缺少 processFit')
    const folder = folderOf(name)
    for (const artifact of ['report.json', 'drawings', '3d']) assert.ok(!fs.existsSync(path.join(folder, artifact)), '拒绝后仍存在 ' + artifact)
    const files = fs.existsSync(folder) ? fs.readdirSync(folder) : []
    assert.ok(!files.some((file) => String(file).toLowerCase().endsWith('.hmold')), '拒绝后仍存在 .hmold')
    return 'verdict=not-recommended · 拒绝文案 5 段齐全 · 方案目录无产物'
  })

  await check('错误分支：缺文件/缺参数/非法方案/只读权限/不支持格式', async () => {
    const missing = await toolRun('hardware_scheme_generate', { path: 'fixtures/not-exist.dxf' })
    assert.equal(missing.ok, false, '缺少图纸应失败')
    assert.match(String(missing.error), /找不到/, '缺少图纸错误文案异常')
    const noArgs = await toolRun('hardware_scheme_generate', { name: 'verify-empty' })
    assert.equal(noArgs.ok, false, '缺少 path/analysis 应失败')
    assert.match(String(noArgs.error), /板件图纸|分析结果/, '缺少参数错误文案异常')
    const badScheme = await toolRun('hardware_3d_build', { scheme: 'hardware-mold/not-exist/not-exist.hmold' })
    assert.equal(badScheme.ok, false, '非法方案应失败')
    assert.match(String(badScheme.error), /找不到|不是|缺少|不存在/, '非法方案错误文案异常')
    const readonly = await orchestrator.tools.hardware_input_analyze.run({ path: 'fixtures/sec-plate.dxf' }, { workspacePath: workspace, permission: 'readonly' })
    assert.equal(readonly.ok, false, '只读权限应拒绝')
    assert.match(String(readonly.error), /只读/, '只读错误文案异常')
    const weirdDir = path.join(workspace, 'parts')
    fs.mkdirSync(weirdDir, { recursive: true })
    const weird = path.join(weirdDir, 'weird.xyz')
    fs.writeFileSync(weird, 'not a drawing', 'utf8')
    const unsupported = await toolRun('hardware_input_analyze', { path: 'parts/weird.xyz', name: 'verify-weird' })
    assert.equal(unsupported.ok, false, '不支持格式应失败')
    assert.match(String(unsupported.error), /不支持|格式|无法解析/, '不支持格式错误文案异常')
    return '缺文件/缺参数/非法方案/只读/不支持格式 均按预期失败'
  })

  await check('客户端 bundle：存在、<2 MB、注册标记与 preview provider、语法通过', () => {
    const bundle = path.join(clientDir, 'index.js')
    assert.ok(fs.existsSync(bundle), 'client/index.js 缺失（先运行 scripts/build-client.mjs）')
    const stat = fs.statSync(bundle)
    assert.ok(stat.size < 2 * 1024 * 1024, 'bundle 超过 2 MB：' + formatBytes(stat.size))
    const text = readText(bundle)
    for (const token of ['__ModuleLoader__.load', "id: 'planb-hardware-mold'", 'hardware-mold-preview', 'hmold', 'fhmold-root', 'planb-hardware-mold-style']) {
      assert.ok(text.includes(token), 'bundle 缺少标记：' + token)
    }
    const syntax = spawnSync(process.execPath, ['--check', bundle], { encoding: 'utf8' })
    assert.equal(syntax.status, 0, 'bundle 语法错误：' + String(syntax.stderr).slice(-300))
    const styles = readText(path.join(clientDir, 'styles.js'))
    assert.ok(styles.includes('.fhmold-root'), 'styles.js 缺少样式根类')
    return formatBytes(stat.size) + ' · 6 个注册标记 · --check 通过'
  })

  await check('清理工具注册（disposer）', () => {
    if (typeof orchestrator.dispose !== 'function') return '直连模式无需清理'
    orchestrator.dispose()
    assert.equal(Object.keys(orchestrator.tools).length, 0, 'disposer 未释放工具')
    return '8 个工具全部释放'
  })

  void dxfFit
  const failures = results.filter((item) => !item.ok)
  console.log('')
  console.log('planb-hardware-mold 示意级验收：' + passed + ' 通过 / ' + failures.length + ' 失败')
  console.log('编排模式：' + (orchestrator.mode === 'index' ? 'host/index.js 真实工具链' : '直连 host 模块'))
  if (failures.length > 0) {
    for (const item of failures) console.error('  ✗ ' + item.name + ' — ' + item.detail)
    process.exit(1)
  }
  process.exit(0)
}

main().catch((error) => {
  console.error('验收异常终止：' + (error && error.stack ? error.stack : error))
  process.exit(1)
})
