#!/usr/bin/env node
/**
 * planb-hardware-mold 加工级（detail=machining）端到端验收。
 *
 * 覆盖契约第 14 节 verify-hardware-mold-l3：加工计划（板件开孔/冲头/凹模/导向/弹簧/紧固件）、
 * 板件孔系与装配报告一致、XCAF 命名着色装配 STEP 与逐件 STEP、干涉/间隙报告（非预期 0）、
 * 4 张 HLR 加工图（DXF DIMENSION / SVG / PDF 页幅 / PNG）、.hmold 加工级预览三角形预算与客户端解码、
 * 重复重建确定性、降级路径与性能预算。
 *
 * 缺 Python 几何依赖（cadquery/OCP/ezdxf/numpy/matplotlib，PDF 页幅校验另需 fitz）时退出码 2；
 * 断言失败退出码 1；全过退出码 0。输出写 /tmp/planb-hardware-mold-l3-verify，不写仓库。
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkMotionPreview } from './check-motion-preview.mjs'
import { auditDrawingFolder } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const hostDir = path.join(pluginRoot, 'host')
const clientDir = path.join(pluginRoot, 'client')
const fixturesScript = path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py')
// 允许用环境变量隔离验收目录，避免与并行运行的其它 agent 共用 /tmp 目录互相清理。
const outRoot = process.env.PLANB_HARDWARE_MOLD_L3_OUT
  ? path.resolve(process.env.PLANB_HARDWARE_MOLD_L3_OUT)
  : path.join('/tmp', 'planb-hardware-mold-l3-verify')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const SCENE_SCHEMA = 'planb-hardware-mold/scene/v1'
const REPORT_SCHEMA = 'planb-hardware-mold/report/v1'
const ASSEMBLY_SCHEMA = 'planb-hardware-mold/assembly-report/v1'
const DRAWINGS_SCHEMA = 'planb-hardware-mold/drawings-report/v1'
const MACHINING_SCHEMA = 'planb-hardware-mold/machining/v1'
const MANIFEST_SCHEMA = 'planb-hardware-mold/parts/v1'
const SHEET_SIZES = { '01-die-assembly': ['A1', 841, 594], '02-strip-layout': ['A3', 420, 297], '03-punch-die-plate': ['A2', 594, 420], '04-parts-detail': ['A2', 594, 420] }
const LAYER_WHITELIST = ['OUTLINE', 'FRAME', 'TITLE', 'DIM']

const results = []
let passed = 0
let python = ''
let HOST = {}
let orchestrator = { mode: 'fallback', tools: {}, dispose: null, error: '' }
const state = { name: 'verify-l3', folder: '', report: null, scene: null, plan: null, manifest: null, assembly: null, durations: {} }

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

function finite(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function approx(actual, expected, tolerance, label) {
  assert.ok(Math.abs(finite(actual) - finite(expected)) <= tolerance, label + '：' + actual + ' 与 ' + expected + ' 相差超过 ' + tolerance)
}

function absFrom(relative) {
  if (!relative || typeof relative !== 'string') return ''
  return path.isAbsolute(relative) ? relative : path.resolve(workspace, relative)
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
    timeout: options.timeout || 600000,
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
    const probe = runPython(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy, matplotlib; print("ok")'], { timeout: 120000 })
    if (probe.status === 0) return candidate
  }
  return ''
}

let pythonEvalSeq = 0
function pythonEval(code, args = [], timeout = 480000) {
  pythonEvalSeq += 1
  const scriptFile = path.join(outRoot, 'python-l3-' + pythonEvalSeq + '.py')
  fs.writeFileSync(scriptFile, code, 'utf8')
  try {
    return runPython(python, [scriptFile, ...args], { timeout })
  } finally {
    fs.rmSync(scriptFile, { force: true })
  }
}

function pythonJson(marker, code, args = [], timeout = 480000) {
  const result = pythonEval(code, args, timeout)
  const stdout = String(result.stdout || '')
  const index = stdout.lastIndexOf(marker + ' ')
  assert.ok(index >= 0, 'Python 校验失败：' + String(result.stderr || result.stdout || '').slice(-800))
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
      defaultDieType: 'compound',
      timeoutSeconds: 600,
    })
    return { mode: 'index', tools, dispose, error: '' }
  } catch (error) {
    return { mode: 'fallback', tools: {}, dispose: null, error: error instanceof Error ? error.message : String(error) }
  }
}

function toolRun(name, args) {
  const entry = orchestrator.tools[name]
  assert.ok(entry && typeof entry.run === 'function', '工具未注册：' + name)
  return entry.run(args, { workspacePath: workspace, permission: 'workspace-write' })
}

const DXF_STATS_CODE = [
  'import json, sys',
  'import ezdxf',
  'files = json.loads(sys.argv[1])',
  'out = []',
  'for item in files:',
  '    try:',
  '        doc = ezdxf.readfile(item["path"])',
  '        msp = doc.modelspace()',
  '        out.append({',
  '            "id": item["id"], "ok": True,',
  '            "dxfversion": doc.dxfversion,',
  '            "insunits": doc.header.get("$INSUNITS"),',
  '            "dimensions": len(msp.query("DIMENSION")),',
  '            "entities": len(msp),',
  '            "layers": sorted(layer.dxf.name for layer in doc.layers),',
  '        })',
  '    except Exception as error:',
  '        out.append({"id": item["id"], "ok": False, "error": str(error)})',
  'print("DXFSTATS " + json.dumps(out, ensure_ascii=False))',
].join('\n')

const INTERFERENCE_CODE = `
import json
import sys
from unittest.mock import patch

sys.path.insert(0, sys.argv[1])
import hmold_assembly as assembly

cq = assembly.import_cadquery()
body = cq.Workplane("XY").box(10, 10, 10).val()


def inspect_pair(kind, offset):
    parts = [{"id": "a", "name": "甲", "shape": body}]
    if offset is not None:
        parts.append({"id": "b", "name": "乙", "shape": body.translate((offset, 0, 0))})
    return assembly.check_interference(cq, parts, [("a", "b", kind)], [])


def verify_review(result, reason):
    assert result["summary"]["status"] == "review", result
    assert [row["reason"] for row in result["needsReview"]] == [reason], result
    assert not any(result[key] for key in ["expectedContacts", "intendedPairs", "clearPairs", "unexpected"])


assert inspect_pair("contact", 10)["summary"]["status"] == "ok"
verify_review(inspect_pair("contact", None), "missing-part")
verify_review(inspect_pair("clear", 10), "clear-pair-touching")
for kind in ("contact", "guided", "fastener", "clear"):
    deviation = inspect_pair(kind, 8)
    assert deviation["summary"]["status"] == "deviation", deviation
    assert deviation["unexpected"][0]["overlapMm3"] == 200, deviation
    with patch.object(assembly, "BRepAlgoAPI_Common", side_effect=RuntimeError("求交失败")):
        failed = inspect_pair(kind, 8)
        verify_review(failed, "overlap-unavailable")
        assert failed["summary"]["overlapUnverifiedPairs"] == 1
        assert failed["summary"]["byKind"][kind]["expected"] == 0
    with patch.object(assembly, "BRepGProp") as measure:
        measure.VolumeProperties_s.side_effect = RuntimeError("体积计算失败")
        verify_review(inspect_pair(kind, 8), "overlap-unavailable")
    with patch.object(assembly, "pair_min_distance", return_value=None):
        verify_review(inspect_pair(kind, 10), "distance-unavailable")
        assert inspect_pair(kind, 8)["unexpected"][0]["overlapMm3"] == 200
print("PAIRTEST", json.dumps({"kinds": len(assembly.PAIR_RULES), "overlap": deviation["unexpected"][0]["overlapMm3"]}))
`

const STEP_INSPECT_CODE = [
  'import json, sys',
  'import cadquery as cq',
  'from OCP.TopExp import TopExp_Explorer',
  'from OCP.TopAbs import TopAbs_FACE',
  'from OCP.TopoDS import TopoDS',
  'from OCP.BRepAdaptor import BRepAdaptor_Surface',
  'from OCP.GeomAbs import GeomAbs_Cylinder',
  'shape = cq.importers.importStep(sys.argv[1]).val()',
  'box = shape.BoundingBox()',
  'solids = len(shape.Solids()) if hasattr(shape, "Solids") else 1',
  'cylinders = 0',
  'explorer = TopExp_Explorer(shape.wrapped, TopAbs_FACE)',
  'while explorer.More():',
  '    face = TopoDS.Face_s(explorer.Current())',
  '    surface = BRepAdaptor_Surface(face, True)',
  '    if surface.GetType() == GeomAbs_Cylinder:',
  '        cylinders += 1',
  '    explorer.Next()',
  'print("STEPINSPECT " + json.dumps({"x": box.xlen, "y": box.ylen, "z": box.zlen, "volume": shape.Volume(), "solids": solids, "cylinderFaces": cylinders}))',
].join('\n')

const PDF_CHECK_CODE = [
  'import json, sys',
  'files = json.loads(sys.argv[1])',
  'out = []',
  'try:',
  '    import fitz',
  'except Exception as error:',
  '    print("PDFCHECK " + json.dumps({"fitz": False, "error": str(error), "files": []}))',
  '    sys.exit(0)',
  'for item in files:',
  '    doc = fitz.open(item["path"])',
  '    page = doc[0]',
  '    out.append({"id": item["id"], "pages": len(doc), "widthMm": page.rect.width / 72 * 25.4, "heightMm": page.rect.height / 72 * 25.4})',
  '    doc.close()',
  'print("PDFCHECK " + json.dumps({"fitz": True, "files": out}))',
].join('\n')

function safeSvgText(text, label) {
  assert.ok(/^(<\?xml[^>]*>\s*)?<svg/.test(text.trim()), label + ' 不是合法 SVG 根节点')
  assert.ok(!/<script/i.test(text), label + ' 含脚本')
  assert.ok(!/\son[a-z]+\s*=/i.test(text), label + ' 含内联事件')
  assert.ok(!/\b(?:href|src)\s*=\s*["']https?:/i.test(text), label + ' 含外部引用')
}

// 找到 manifest 里某块板的逐件 STEP
function manifestPartOf(plateId) {
  const parts = Array.isArray(state.manifest && state.manifest.parts) ? state.manifest.parts : []
  const direct = parts.find((part) => String(part.id || '') === plateId || String(part.id || '') === 'plate-' + plateId)
  if (direct) return direct
  return parts.find((part) => String(part.id || '').endsWith('-' + plateId) || String(part.id || '').endsWith(plateId)) || null
}

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  console.log('planb-hardware-mold 加工级验收 · 输出目录 ' + outRoot)

  python = resolvePython()
  if (!python) {
    console.error('[hardware-mold-l3] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy / matplotlib），退出码 2')
    process.exit(2)
  }
  console.log('[hardware-mold-l3] Python: ' + python)

  const missingModules = await loadHostModules()
  if (missingModules.length) {
    console.error('[hardware-mold-l3] host 模块缺失：' + missingModules.join('；'))
    process.exit(1)
  }
  orchestrator = await loadOrchestrator()
  console.log('[hardware-mold-l3] 编排模式：' + (orchestrator.mode === 'index' ? 'host/index.js apply 工具链' : '直连 host 模块（' + orchestrator.error + '）'))
  try {
    state.decodeModule = await import(pathToFileURL(path.join(clientDir, 'decode.js')).href)
  } catch (error) {
    console.error('[hardware-mold-l3] 客户端 decode.js 加载失败：' + (error instanceof Error ? error.message : String(error)))
    process.exit(1)
  }

  const fixtureRun = runPython(python, [fixturesScript, fixturesDir], { timeout: 240000 })
  const fixtureMarker = String(fixtureRun.stdout || '').lastIndexOf('PLANB_HARDWARE_MOLD_FIXTURES ')
  if (fixtureMarker < 0) {
    console.error('[hardware-mold-l3] 夹具生成失败：' + String(fixtureRun.stderr || '').slice(-800))
    process.exit(1)
  }
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(fixtureMarker + 'PLANB_HARDWARE_MOLD_FIXTURES '.length).split('\n')[0])
  assert.ok(fixturePayload.ok, '夹具生成失败：' + JSON.stringify(fixturePayload))

  await check('前置 · Python 依赖（cadquery/OCP/ezdxf/numpy/matplotlib）与夹具生成', () => {
    assert.ok(fixturePayload.secPlate && fs.existsSync(fixturePayload.secPlate.path), 'SECC DXF 夹具缺失')
    assert.ok(fixturePayload.thinPlateStep && fs.existsSync(fixturePayload.thinPlateStep.path), '薄板 STEP 夹具缺失')
    const probe = runPython(python, ['-c', 'import cadquery, OCP, ezdxf, numpy, matplotlib; print("ok")'], { timeout: 120000 })
    assert.equal(probe.status, 0, 'Python 依赖探测失败：' + String(probe.stderr || '').slice(-400))
    const fitzProbe = runPython(python, ['-c', 'import fitz; print("ok")'], { timeout: 60000 })
    return 'cadquery/OCP/ezdxf/numpy/matplotlib 就绪 · fitz ' + (fitzProbe.status === 0 ? '可用于 PDF 页幅校验' : '缺失（PDF 只校验文件头）') + ' · SECC DXF ' + formatBytes(fixturePayload.secPlate.size)
  })

  await check('实体干涉、接触与计算失败分级', () => {
    const result = pythonJson('PAIRTEST', INTERFERENCE_CODE, [path.join(hostDir, 'python')])
    assert.equal(result.overlap, 200)
    return result.kinds + ' 类配对 · 已知重叠 ' + result.overlap + ' mm³ · 缺件、求交或测量失败进入待复核'
  })

  await check('前置 · 八工具 apply 假 ctx 注册与 disposer', () => {
    assert.equal(orchestrator.mode, 'index', 'host/index.js apply 不可用：' + orchestrator.error)
    const expected = ['hardware_2d_drawings', 'hardware_3d_build', 'hardware_input_analyze', 'hardware_quote', 'hardware_reference', 'hardware_scheme_generate', 'hardware_simulation', 'hardware_standard_parts']
    assert.deepEqual(Object.keys(orchestrator.tools).sort(), expected, '工具名不符')
    assert.equal(typeof orchestrator.dispose, 'function', 'apply 未返回 disposer')
    return expected.length + ' 个工具已注册'
  })

  // 加工级全链路（复合模：契约 §4 示例，避免连续模自动选型带来的额外工位变量）
  await check('默认加工级全链路生成（复合模 / 性能预算 < 600 s）', async () => {
    assert.ok(fs.existsSync(path.join(workspace, 'fixtures', 'sec-plate.dxf')), '前置夹具被清理：fixtures/sec-plate.dxf 不存在')
    const result = await toolRun('hardware_scheme_generate', {
      path: 'fixtures/sec-plate.dxf',
      name: state.name,
      material: 'SECC',
      quantity: 20000,
      region: 'shenzhen',
      dieType: 'compound',
      build2d: true,
      build3d: true,
      buildPdf: true,
      overwrite: true,
    })
    assert.equal(result.ok, true, '加工级方案生成失败：' + (result.error || ''))
    state.durations.schemeMs = finite(result.durationMs)
    assert.ok(state.durations.schemeMs > 0 && state.durations.schemeMs < 600000, '方案耗时 ' + state.durations.schemeMs + ' ms 超出 600 s 预算')
    const output = String(result.output || '')
    assert.match(output, /五金模具方案已生成/, '输出缺少生成成功提示')
    assert.match(output, /加工级/, '输出未标注加工级')
    assert.match(output, /干涉检查/, '输出缺少干涉检查摘要')
    assert.match(output, /非预期 0 对，待复核 0 对/, '输出缺少干涉检查复核数量')
    assert.ok((result.deliverables || []).length >= 10, 'deliverables 不足：' + (result.deliverables || []).length)
    state.folder = path.join(workspace, 'hardware-mold', state.name)
    state.report = readJson(path.join(state.folder, 'report.json'))
    state.scene = readJson(path.join(state.folder, '五金模具方案.hmold'))
    assert.equal(state.report.detail, 'machining', 'report.detail 应为 machining（实际 ' + state.report.detail + '）')
    assert.equal(state.report.requestedDetail, 'machining', 'requestedDetail 应为 machining')
    assert.equal(state.report.manufacturing.assembly.degraded, false, '有效装配报告不应降级')
    assert.equal(state.scene.manufacturing.interference.degraded, false, '有效预览不应降级')
    assert.deepEqual(state.scene.manufacturing.interference.needsReview, [], '预览应保留干涉待复核列表')
    assert.match(state.scene.manufacturing.summary, /待复核 0 对/, '预览缺少干涉待复核数量')
    assert.equal(state.report.design.dieType.id, 'compound', '指定复合模后 dieType 应为 compound')
    const fallbackWarnings = (state.report.warnings || []).filter((warning) => String(warning).includes('回退示意'))
    assert.deepEqual(fallbackWarnings, [], '加工级生成出现回退示意警告：' + fallbackWarnings.join('；'))
    const assemblyFile = path.join(state.folder, '3d', 'assembly-report.json')
    assert.ok(fs.existsSync(assemblyFile), '缺少 3d/assembly-report.json')
    state.assembly = readJson(assemblyFile)
    return '耗时 ' + (state.durations.schemeMs / 1000).toFixed(1) + ' s · deliverables ' + result.deliverables.length + ' · 加工级 detail'
  })

  await check('基孔制配合、导向圆柱面、刃口间隙与二维标注回读', () => {
    const script = path.resolve(pluginRoot, '../planb-cadquery/benchmark/scripts/verify_mold_geometry.py')
    const result = runPython(python, [script, state.folder])
    assert.equal(result.status, 0, result.stderr || result.stdout)
    return result.stdout.trim()
  })

  await check('加工计划 machining-plan.json：schema/板件/冲头/导向/弹簧/紧固件/布局', () => {
    const planFile = absFrom(state.report.manufacturing && state.report.manufacturing.machiningPlan)
    assert.ok(planFile && fs.existsSync(planFile), '加工计划文件缺失：' + planFile)
    state.plan = readJson(planFile)
    const plan = state.plan
    assert.equal(plan.schema, MACHINING_SCHEMA, '加工计划 schema')
    assert.ok(typeof plan.name === 'string' && plan.name.length > 0, '加工计划缺少 name')
    assert.ok(plan.coordinate && plan.coordinate.zUp === true, '加工计划坐标系缺少 zUp')
    assert.ok(String(plan.coordinate.origin || '').includes('lower-shoe'), '加工计划原点应取下模座底面')
    const planPlates = Array.isArray(plan.plates) ? plan.plates : []
    assert.ok(planPlates.length >= 6, '加工板件数不足：' + planPlates.length)
    for (const plate of planPlates) {
      assert.ok(plate.id && plate.name && plate.thicknessMm > 0, '板件字段不完整：' + JSON.stringify(plate).slice(0, 100))
      assert.ok(plate.z1Mm > plate.z0Mm, plate.id + ' 的 z0/z1 顺序异常')
      assert.ok(finite(plate.z1Mm) - finite(plate.z0Mm) <= plate.thicknessMm + 0.01, plate.id + ' 厚度与 z 区间不一致')
      for (const feature of ['holes', 'counterbores', 'threads', 'pockets', 'openings']) {
        if (plate[feature] !== undefined) assert.ok(Array.isArray(plate[feature]), plate.id + '.' + feature + ' 应为数组')
      }
    }
    const layout = plan.layout || {}
    assert.ok(layout.widthMm > 0 && layout.lengthMm > 0 && layout.heightMm > 50, '加工计划布局尺寸异常')
    assert.ok(finite(layout.materialThicknessMm) > 0, '加工计划缺少板厚')
    assert.ok(plan.dieInsert && plan.dieInsert.id && finite(plan.dieInsert.thicknessMm) > 0, '凹模镶块缺失')
    assert.ok(Array.isArray(plan.punches) && plan.punches.length >= 1, '冲头计划缺失')
    for (const punch of plan.punches) {
      assert.ok(punch.id && punch.kind && finite(punch.lengthMm) > 0, '冲头字段不完整：' + JSON.stringify(punch).slice(0, 100))
    }
    const stats = plan.stats || {}
    assert.equal(stats.totalHoles, planPlates.reduce((sum, plate) => sum + (Array.isArray(plate.holes) ? plate.holes.length : 0), 0) + (Array.isArray(plan.dieInsert.holes) ? plan.dieInsert.holes.length : 0), '计划 totalHoles 与板件/镶块孔数求和不一致')
    assert.ok(finite(stats.totalHoles) >= 30, '加工孔数不足：' + stats.totalHoles)
    assert.ok(finite(stats.punchCount) >= 4, '冲头计划数不足：' + stats.punchCount)
    assert.ok(finite(stats.guidePostCount) >= 2, '导柱数不足：' + stats.guidePostCount)
    assert.ok(finite(stats.springCount) >= 2, '弹簧数不足：' + stats.springCount)
    assert.ok(finite(stats.screwCount) >= 4, '螺钉数不足：' + stats.screwCount)
    assert.ok(finite(stats.dowelCount) >= 2, '销钉数不足：' + stats.dowelCount)
    assert.ok(finite(stats.dieOpeningCount) >= 1, '落料/冲孔开口缺失')
    assert.ok(plan.guides && Array.isArray(plan.guides.posts) && plan.guides.posts.length >= 2, '导向件计划缺失')
    assert.equal(plan.guides.posts.length, finite(state.report.design.dieBase.guidePostCount), '导柱数与模架参数不一致')
    assert.ok(plan.strip && typeof plan.strip === 'object', '条料计划缺失')
    assert.equal(plan.strip.mode, state.report.design.strip.mode, '条料模式与设计不一致')
    return planPlates.length + ' 板 · 孔 ' + stats.totalHoles + ' · 冲头 ' + stats.punchCount + ' · 导柱 ' + stats.guidePostCount + ' · 弹簧 ' + stats.springCount + ' · 紧固件 ' + (finite(stats.screwCount) + finite(stats.dowelCount) + finite(stats.stripperBoltCount)) + ' · 布局 ' + layout.widthMm + '×' + layout.lengthMm + '×' + layout.heightMm
  })

  await check('板件孔系：加工计划/装配报告/设计孔数一致，lower-shoe STEP 圆柱面 ≥ 孔数', () => {
    if (!state.manifest) state.manifest = readJson(path.join(state.folder, '3d', 'parts-manifest.json'))
    const plan = state.plan
    const assembly = state.assembly
    const planHoles = plan.plates.reduce((sum, plate) => sum + (Array.isArray(plate.holes) ? plate.holes.length : 0), 0) + (Array.isArray(plan.dieInsert.holes) ? plan.dieInsert.holes.length : 0)
    const plateHoles = Object.values(assembly.machining.plateFeatures || {}).reduce((sum, item) => sum + finite(item && item.holes), 0)
    assert.equal(finite(assembly.machining.holes), planHoles, '装配报告 machining.holes 与加工计划孔数不一致')
    assert.equal(plateHoles, planHoles, '装配报告 plateFeatures 孔数求和与加工计划不一致')
    for (const plate of plan.plates) {
      const features = assembly.machining.plateFeatures[plate.id]
      assert.ok(features, '装配报告缺少板件孔系：' + plate.id)
      assert.equal(finite(features.holes), (plate.holes || []).length, plate.id + ' 孔数与加工计划不一致')
      assert.equal(finite(features.counterbores), (plate.counterbores || []).length, plate.id + ' 沉孔数与加工计划不一致')
      assert.equal(finite(features.threads), (plate.threads || []).length, plate.id + ' 螺纹孔数与加工计划不一致')
    }
    const lowerShoe = plan.plates.find((plate) => plate.id === 'lower-shoe')
    assert.ok(lowerShoe, '加工计划缺少下模座')
    const manifestPart = manifestPartOf('lower-shoe')
    assert.ok(manifestPart && manifestPart.file, '逐件 STEP 清单缺少下模座')
    const partFile = absFrom(manifestPart.file ? (path.isAbsolute(manifestPart.file) ? manifestPart.file : path.join(state.folder, '3d', manifestPart.file)) : '')
    assert.ok(partFile && fs.existsSync(partFile), '下模座逐件 STEP 缺失：' + partFile)
    const inspected = pythonJson('STEPINSPECT', STEP_INSPECT_CODE, [partFile])
    assert.ok(inspected.solids >= 1, '下模座 STEP 实体数异常')
    assert.ok(inspected.cylinderFaces >= (lowerShoe.holes || []).length, '下模座 STEP 圆柱面 ' + inspected.cylinderFaces + ' < 孔数 ' + (lowerShoe.holes || []).length)
    approx(inspected.z, lowerShoe.thicknessMm, 0.5, '下模座 STEP 厚度')
    approx(inspected.x, lowerShoe.wMm, 1, '下模座 STEP 宽度')
    approx(inspected.y, lowerShoe.lMm, 1, '下模座 STEP 长度')
    return '板件孔 ' + planHoles + ' 与装配一致 · 下模座 STEP ' + inspected.cylinderFaces + ' 圆柱面 / ' + inspected.solids + ' solid'
  })

  await check('装配报告 assembly-report.json：schema/坐标系/零件与实体数/板件/包围盒/耗时', () => {
    const assembly = state.assembly
    assert.equal(assembly.schema, ASSEMBLY_SCHEMA, '装配报告 schema')
    assert.equal(assembly.detail, 'machining', '装配报告 detail')
    assert.ok(assembly.coordinate && assembly.coordinate.zUp === true, '装配坐标系缺少 zUp')
    assert.equal(assembly.coordinate.origin, 'lower-shoe-bottom-die-center', '装配原点约定不符')
    assert.ok(finite(assembly.partsCount) >= 30, '装配零件数不足：' + assembly.partsCount)
    assert.equal(finite(assembly.solidCount), finite(assembly.partsCount), 'solidCount 应等于 partsCount')
    assert.ok(Array.isArray(assembly.plates) && assembly.plates.length >= 6, '装配报告板件数不足')
    for (const plate of assembly.plates) assert.ok(plate.id && plate.name && finite(plate.thicknessMm) > 0, '装配板件字段不完整：' + JSON.stringify(plate).slice(0, 100))
    const bbox = assembly.bbox || {}
    assert.ok(finite(bbox.xMm) > 100 && finite(bbox.yMm) > 100 && finite(bbox.zMm) > 100, '装配包围盒异常：' + JSON.stringify(bbox))
    const timings = assembly.timings || {}
    state.durations.assemblyMs = finite(timings.totalMs)
    assert.ok(state.durations.assemblyMs > 0 && state.durations.assemblyMs < 480000, '装配耗时 ' + state.durations.assemblyMs + ' ms 超出 480 s 预算')
    assert.ok(Array.isArray(assembly.warnings), '装配报告 warnings 应为数组')
    return assembly.partsCount + ' 零件 / ' + assembly.solidCount + ' solid · 板件 ' + assembly.plates.length + ' · bbox ' + finite(bbox.xMm).toFixed(0) + '×' + finite(bbox.yMm).toFixed(0) + '×' + finite(bbox.zMm).toFixed(0) + ' mm · ' + (state.durations.assemblyMs / 1000).toFixed(1) + ' s'
  })

  await check('干涉与间隙报告：非预期 0 / 待确认 0 / 检查对数与预期接触达标', () => {
    const interference = state.assembly.interference
    assert.ok(interference && typeof interference === 'object', '装配报告缺少 interference')
    const unexpected = Array.isArray(interference.unexpected) ? interference.unexpected : []
    const needsReview = Array.isArray(interference.needsReview) ? interference.needsReview : []
    const expectedContacts = Array.isArray(interference.expectedContacts) ? interference.expectedContacts : []
    const intendedPairs = Array.isArray(interference.intendedPairs) ? interference.intendedPairs : []
    const clearPairs = Array.isArray(interference.clearPairs) ? interference.clearPairs : []
    assert.equal(unexpected.length, 0, '存在非预期干涉/偏差 ' + unexpected.length + ' 对：' + JSON.stringify(unexpected.slice(0, 3)))
    assert.equal(needsReview.length, 0, '存在待确认配对 ' + needsReview.length + ' 对')
    assert.ok(finite(interference.checkedPairs) >= 60, '检查对数不足：' + interference.checkedPairs)
    assert.ok(expectedContacts.length >= 20, '预期接触对数不足：' + expectedContacts.length)
    assert.ok(intendedPairs.length >= 20, '配合意图对数不足：' + intendedPairs.length)
    assert.ok(clearPairs.length >= 10, '应有间隙对数不足：' + clearPairs.length)
    const summary = interference.summary && typeof interference.summary === 'object' ? interference.summary : {}
    assert.equal(summary.status, 'ok', '干涉摘要状态应为 ok（实际 ' + summary.status + '）')
    assert.ok(String(summary.criterion || '').includes('contact'), '干涉判据文本缺失')
    assert.ok(String(summary.text || '').includes('非预期 0'), '干涉摘要文本未写明非预期 0：' + String(summary.text).slice(0, 200))
    for (const pair of expectedContacts) {
      assert.ok(pair.a && pair.b, '预期接触对缺少 a/b')
      assert.ok(pair.kind || pair.minDistMm !== undefined, '预期接触对缺少判定字段')
    }
    const toleranceWarnings = (state.report.warnings || []).filter((warning) => String(warning).includes('配合间隙超出类别容差'))
    assert.deepEqual(toleranceWarnings, [], '干涉容差偏差警告：' + toleranceWarnings.slice(0, 3).join('；'))
    return '检查 ' + interference.checkedPairs + ' 对（预期接触 ' + expectedContacts.length + ' / 配合 ' + intendedPairs.length + ' / 间隙 ' + clearPairs.length + ' / 非预期 0 / 待确认 0）'
  })

  await check('XCAF 装配 STEP：命名/着色/可重导入 solid 数与包围盒', () => {
    const stepFile = path.join(state.folder, '3d', '模具装配.step')
    assert.ok(fs.existsSync(stepFile), '3d/模具装配.step 缺失')
    assert.ok(fs.statSync(stepFile).size > 100 * 1024, '装配 STEP 过小：' + formatBytes(fs.statSync(stepFile).size))
    const text = readText(stepFile)
    assert.ok(text.startsWith('ISO-10303-21'), 'STEP 文件头非法')
    assert.ok((text.match(/COLOUR_RGB/g) || []).length >= 3, 'STEP COLOUR_RGB 数量不足：' + (text.match(/COLOUR_RGB/g) || []).length)
    assert.match(text, /[\u4e00-\u9fa5]{2,}/, 'STEP 没有中文组件名')
    assert.match(text, /iuniva/, 'STEP 缺少根组件名 iuniva')
    assert.ok((text.match(/MANIFOLD_SOLID_BREP/g) || []).length >= 20, 'STEP MANIFOLD_SOLID_BREP 数量不足')
    const inspected = pythonJson('STEPINSPECT', STEP_INSPECT_CODE, [stepFile])
    assert.ok(inspected.solids >= 30, '装配 STEP 重导入 solid 数=' + inspected.solids + '（要求 ≥30）')
    assert.ok(inspected.volume > 0, '装配 STEP 体积为 0')
    assert.ok(inspected.cylinderFaces >= 30, '装配 STEP 圆柱面数不足：' + inspected.cylinderFaces)
    const bbox = state.assembly.bbox || {}
    approx(inspected.x, bbox.xMm, 1, 'STEP 重导入 X 与装配报告包围盒')
    approx(inspected.y, bbox.yMm, 1, 'STEP 重导入 Y 与装配报告包围盒')
    approx(inspected.z, bbox.zMm, 1, 'STEP 重导入 Z 与装配报告包围盒')
    return formatBytes(fs.statSync(stepFile).size) + ' · 重导入 ' + inspected.solids + ' solid / ' + inspected.cylinderFaces + ' 圆柱面 · COLOUR_RGB ' + (text.match(/COLOUR_RGB/g) || []).length
  })

  await check('逐件 STEP：parts-manifest.json 完整、文件存在、下模座尺寸匹配', () => {
    const manifestFile = path.join(state.folder, '3d', 'parts-manifest.json')
    assert.ok(fs.existsSync(manifestFile), 'parts-manifest.json 缺失')
    state.manifest = readJson(manifestFile)
    const manifest = state.manifest
    assert.equal(manifest.schema, MANIFEST_SCHEMA, '逐件清单 schema')
    const parts = Array.isArray(manifest.parts) ? manifest.parts : []
    assert.ok(parts.length >= 30, '逐件清单零件数不足：' + parts.length)
    assert.equal(parts.length, finite(state.assembly.partsCount), '逐件清单零件数与装配报告不一致')
    let chineseNames = 0
    const missingFiles = []
    for (const part of parts) {
      assert.ok(part.id && part.name && part.category, '逐件清单条目字段不完整：' + JSON.stringify(part).slice(0, 100))
      if (/[\u4e00-\u9fa5]/.test(String(part.name))) chineseNames += 1
      const file = part.file ? (path.isAbsolute(part.file) ? part.file : path.join(state.folder, '3d', part.file)) : ''
      if (!file || !fs.existsSync(file) || fs.statSync(file).size < 200) missingFiles.push(part.id)
    }
    assert.deepEqual(missingFiles, [], '逐件 STEP 缺失或过小：' + missingFiles.slice(0, 5).join(','))
    assert.ok(chineseNames >= Math.floor(parts.length * 0.5), '逐件清单中文名过少：' + chineseNames + '/' + parts.length)
    const lowerShoe = manifestPartOf('lower-shoe')
    assert.ok(lowerShoe && lowerShoe.file, '逐件清单缺少下模座')
    const lowerFile = path.isAbsolute(lowerShoe.file) ? lowerShoe.file : path.join(state.folder, '3d', lowerShoe.file)
    const inspected = pythonJson('STEPINSPECT', STEP_INSPECT_CODE, [lowerFile])
    const planPlate = state.plan.plates.find((plate) => plate.id === 'lower-shoe')
    approx(inspected.z, planPlate.thicknessMm, 0.5, '下模座 STEP 厚度')
    approx(inspected.x, planPlate.wMm, 1, '下模座 STEP 宽度')
    approx(inspected.y, planPlate.lMm, 1, '下模座 STEP 长度')
    return parts.length + ' 件逐件 STEP · 中文名 ' + chineseNames + ' · 下模座 ' + inspected.x.toFixed(0) + '×' + inspected.y.toFixed(0) + '×' + inspected.z.toFixed(0) + ' mm'
  })

  await check('HLR 4 张加工图：文件齐全、SVG 安全、PDF 页幅、PNG 非空', () => {
    const sheets = Array.isArray(state.report.drawings) ? state.report.drawings : []
    assert.equal(sheets.length, 4, '加工图数量应为 4，实际 ' + sheets.length)
    const pdfFiles = []
    for (const sheet of sheets) {
      const spec = SHEET_SIZES[sheet.id]
      assert.ok(spec, '未知图纸 id：' + sheet.id)
      assert.equal(sheet.sheetSize, spec[0], sheet.id + ' 图幅应为 ' + spec[0])
      approx(sheet.widthMm, spec[1], 1, sheet.id + ' 图幅宽')
      approx(sheet.heightMm, spec[2], 1, sheet.id + ' 图幅高')
      const dxf = absFrom(sheet.dxf)
      const svg = absFrom(sheet.svg)
      const pdf = absFrom(sheet.pdf)
      const png = absFrom(sheet.png)
      assert.ok(/[\u4e00-\u9fa5]/.test(path.basename(dxf)) && /[\u4e00-\u9fa5]/.test(path.basename(svg)), sheet.id + ' 图纸文件名应为中文：' + path.basename(dxf))
      for (const [kind, file] of [['DXF', dxf], ['SVG', svg], ['PDF', pdf], ['PNG', png]]) {
        assert.ok(file && fs.existsSync(file), sheet.id + ' ' + kind + ' 缺失')
      }
      assert.ok(fs.statSync(dxf).size > 5000, sheet.id + ' DXF 过小')
      const svgText = readText(svg)
      safeSvgText(svgText, sheet.id + ' SVG')
      assert.ok((svgText.match(/<text\b/gi) || []).length >= 3, sheet.id + ' SVG 文字标注过少')
      assert.equal(readText(pdf).slice(0, 4), '%PDF', sheet.id + ' PDF 文件头非法')
      assert.ok(fs.statSync(pdf).size > 10000, sheet.id + ' PDF 过小')
      assert.ok(fs.statSync(png).size > 10000, sheet.id + ' PNG 过小')
      pdfFiles.push({ id: sheet.id, path: pdf })
    }
    const pdfCheck = pythonJson('PDFCHECK', PDF_CHECK_CODE, [JSON.stringify(pdfFiles)])
    if (pdfCheck.fitz) {
      for (const item of pdfCheck.files) {
        const spec = SHEET_SIZES[item.id]
        assert.equal(item.pages, 1, item.id + ' PDF 页数应为 1')
        approx(item.widthMm, spec[1], 2, item.id + ' PDF 页宽')
        approx(item.heightMm, spec[2], 2, item.id + ' PDF 页高')
      }
    }
    return sheets.map((sheet) => sheet.id + '(' + sheet.sheetSize + ')').join('、') + ' · PDF 页幅 ' + (pdfCheck.fitz ? '已核对' : '仅校验文件头（fitz 缺失）') + ' · PNG 白底黑线已生成'
  })

  await check('HLR 加工图排版审计（P0 warning）：互压/压线/越界/字号', () => {
    // P1 验收：容器文本不越界（长文本 0 越界）；其余规则仍按 warning 记录
    return auditDrawingFolder(python, [path.join(state.folder, 'drawings')],
      { requireZero: ['outside-frame'], requireZeroErrors: ['text-overlap', 'text-line'] })
  })

  await check('P2 标注求解：尺寸文字/视图标题/引线标签重排', () => {
    const sheets = ((state.report.manufacturing || {}).drawings || {}).sheets || []
    let moved = 0
    let unresolved = 0
    let enabled = 0
    for (const sheet of sheets) {
      const annotations = (sheet.layout || {}).annotations || {}
      if (annotations.enabled) enabled += 1
      moved += Number(annotations.moved || 0)
      unresolved += (annotations.unresolved || []).length
    }
    let crossings = 0
    for (const sheet of sheets) {
      const annotations = (sheet.layout || {}).annotations || {}
      crossings += Number(annotations.leaderViewCrossings || 0)
    }
    assert.equal(enabled, sheets.length, '每张图都应运行标注求解')
    assert.ok(moved > 0, '标注求解应至少移动一处')
    assert.equal(crossings, 0, '引线穿视图次数应为 0，实际 ' + crossings)
    return '求解 ' + sheets.length + ' 图 · 移动 ' + moved + ' 处 · 未收敛 ' + unresolved
      + ' · 引线穿视图 ' + crossings
  })

  await check('P3 SVG/DXF/PDF 文本 bbox DIFF：0 差异', async () => {
    const script = path.resolve(here, '../../../planb-cadquery/benchmark/scripts/layout_output_diff.py')
    assert.ok(fs.existsSync(script), '缺少 DIFF 脚本 ' + script)
    const schemeRel = path.relative(workspace, path.join(state.folder, '五金模具方案.hmold')).split(path.sep).join('/')
    const rerun = await toolRun('hardware_2d_drawings', { scheme: schemeRel, formats: ['dxf', 'svg', 'pdf'] })
    assert.equal(rerun.ok, true, '重出 PDF 失败：' + (rerun.error || ''))
    const outputs = (rerun.deliverables || []).map((item) => item.path)
    assert.equal(outputs.length, new Set(outputs).size, '重绘重复登记同一文件')
    assert.ok(outputs.length && outputs.every((file) => fs.statSync(file).size > 0), '重绘文件为空或不存在')
    for (const extension of ['.dxf', '.svg', '.pdf']) {
      assert.ok(outputs.some((file) => file.endsWith(extension)), '重绘未返回 ' + extension)
    }
    assert.match(rerun.output, /加工级/, '重绘意外降级到示意图纸')
    const result = spawnSync(python, [script, path.join(state.folder, 'drawings'), '--json'], { encoding: 'utf8', timeout: 120000 })
    const stdout = String(result.stdout || '').trim()
    assert.ok(stdout, 'DIFF 无输出：' + String(result.stderr || '').slice(-300))
    const payload = JSON.parse(stdout.slice(stdout.indexOf('{')))
    const totals = payload.totals || {}
    const total = Number(totals.matched || 0) + Number(totals.mismatched || 0)
    assert.ok(total > 0, '没有可比较文本')
    assert.equal(Number(totals.mismatched || 0), 0,
      'SVG/DXF 文本 bbox 差异 ' + totals.mismatched + ' 处：'
      + JSON.stringify((payload.files || []).flatMap((item) => item.unmatched || []).slice(0, 5)))
    assert.equal(Number(totals.pdfMissing || 0), 0,
      'PDF 文本在 SVG bbox 位置缺失 ' + totals.pdfMissing + ' 处：'
      + JSON.stringify((payload.files || []).flatMap((item) => (item.pdf || {}).missingTexts || []).slice(0, 6)))
    assert.equal(Number(totals.pdfBboxMismatches || 0), 0,
      'PDF 文本 bbox 与 SVG 不一致 ' + totals.pdfBboxMismatches + ' 处')
    const pdfMode = ((payload.files || [])[0] && payload.files[0].pdf && payload.files[0].pdf.mode) || '-'
    return '匹配 ' + totals.matched + ' / bbox 差异 0 · PDF ' + pdfMode + ' 缺失 0 · DXF DIMENSION ' + totals.dxfDimensions
  })

  await check('P1 排版容器：保留区 0 重叠、容器 0 裁切', () => {
    const drawings = state.report.manufacturing.drawings || {}
    const checks = drawings.checks || {}
    assert.equal(checks.layoutOk, true, 'manufacturing.drawings.checks.layoutOk')
    assert.equal(Number(checks.layoutReservedOverlaps), 0,
      '保留区重叠应为 0，实际 ' + checks.layoutReservedOverlaps)
    assert.equal(Number(checks.layoutClipped), 0, '容器裁切应为 0，实际 ' + checks.layoutClipped)
    const sheets = Array.isArray(drawings.sheets) ? drawings.sheets : []
    assert.equal(sheets.length, 4, '排版诊断图纸数=' + sheets.length)
    for (const sheet of sheets) {
      assert.ok(sheet.layout && typeof sheet.layout === 'object', sheet.id + ' 缺少 layout 诊断')
      assert.ok(Array.isArray(sheet.layout.warnings), sheet.id + ' layout.warnings 不是数组')
      assert.ok(sheet.layout.stats && typeof sheet.layout.stats === 'object', sheet.id + ' 缺少 layout.stats')
      assert.equal(Number(sheet.layout.stats.clipped || 0), 0, sheet.id + ' 容器裁切数应 0')
      assert.equal(Number(sheet.layout.stats.reservedOverlaps || 0), 0, sheet.id + ' 保留区重叠应 0')
    }
    return sheets.length + ' 图 · 保留区 0 重叠 · 告警 ' + Number(checks.layoutWarnings || 0)
      + ' · 裁切 ' + Number(checks.layoutClipped || 0)
  })

  await check('图纸确定性：同输入两次出图 SVG/DXF 字节一致', async () => {
    const dir = path.join(state.folder, 'drawings')
    const snapshot = () => {
      const hashes = {}
      for (const name of fs.readdirSync(dir).sort()) {
        if (!/\.(svg|dxf)$/i.test(name)) continue
        hashes[name] = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, name))).digest('hex')
      }
      return hashes
    }
    const schemeRel = path.relative(workspace, path.join(state.folder, '五金模具方案.hmold')).split(path.sep).join('/')
    const rerunA = await toolRun('hardware_2d_drawings', { scheme: schemeRel, formats: ['dxf', 'svg'] })
    assert.equal(rerunA.ok, true, '重出图纸失败：' + (rerunA.error || ''))
    const before = snapshot()
    const rerunB = await toolRun('hardware_2d_drawings', { scheme: schemeRel, formats: ['dxf', 'svg'] })
    assert.equal(rerunB.ok, true, '重出图纸失败：' + (rerunB.error || ''))
    const after = snapshot()
    const changed = Object.keys(before).filter((name) => before[name] !== after[name])
    assert.deepEqual(changed, [], '以下图纸两次输出不一致：' + changed.join('、'))
    return Object.keys(after).length + ' 个 SVG/DXF 字节一致'
  })

  await check('HLR DXF：R2010 + $INSUNITS=4 + 每图 DIMENSION ≥4 / 全模 ≥20 + 图层', () => {
    const sheets = state.report.drawings
    const payload = sheets.map((sheet) => ({ id: sheet.id, path: absFrom(sheet.dxf) }))
    const stats = pythonJson('DXFSTATS', DXF_STATS_CODE, [JSON.stringify(payload)])
    assert.equal(stats.length, 4, 'DXF 检查数量')
    let totalDimensions = 0
    let totalEntities = 0
    for (const item of stats) {
      assert.equal(item.ok, true, item.id + ' DXF 读取失败：' + item.error)
      assert.equal(item.dxfversion, 'AC1024', item.id + ' 不是 R2010 DXF')
      assert.equal(Number(item.insunits), 4, item.id + ' $INSUNITS 不是 4')
      assert.ok(Number(item.dimensions) >= 4, item.id + ' DIMENSION 实体=' + item.dimensions + '（要求 ≥4）')
      assert.ok(Number(item.entities) > 60, item.id + ' 实体过少：' + item.entities)
      for (const layer of LAYER_WHITELIST) assert.ok(item.layers.includes(layer), item.id + ' 缺少图层 ' + layer)
      totalDimensions += Number(item.dimensions)
      totalEntities += Number(item.entities)
    }
    assert.ok(totalDimensions >= 20, '全模 DIMENSION 实体=' + totalDimensions + '（要求 ≥20）')
    const reportSum = sheets.reduce((sum, sheet) => sum + finite(sheet.dimCount), 0)
    assert.equal(reportSum, totalDimensions, 'report.drawings dimCount 求和与 DXF DIMENSION 不一致')
    const totals = state.report.manufacturing.drawings.totals || {}
    assert.equal(finite(totals.dimensionEntities), totalDimensions, '加工图报告 dimensionEntities 与 DXF 统计不一致')
    return 'DIMENSION ' + totalDimensions + ' 个（' + sheets.map((sheet) => sheet.id + ':' + sheet.dimCount).join(' ') + '）· 实体 ' + totalEntities
  })

  await check('加工图报告：schema/totals/timings 与预算', () => {
    const drawings = state.report.manufacturing.drawings
    assert.ok(drawings && typeof drawings === 'object', 'report.manufacturing.drawings 缺失')
    assert.equal(drawings.schema, DRAWINGS_SCHEMA, '加工图报告 schema')
    assert.equal(drawings.detail, 'machining', '加工图报告 detail')
    const totals = drawings.totals || {}
    assert.equal(finite(totals.sheets), 4, '加工图 sheets 总数')
    assert.ok(finite(totals.entities) > 500, '加工图实体总数异常：' + totals.entities)
    assert.ok(finite(totals.dxfBytes) > 100 * 1024, 'DXF 总字节异常')
    assert.ok(finite(totals.pdfBytes) > 100 * 1024, 'PDF 总字节异常')
    const timings = drawings.timings || {}
    state.durations.drawingsMs = finite(timings.totalMs)
    assert.ok(state.durations.drawingsMs > 0 && state.durations.drawingsMs < 360000, '出图耗时 ' + state.durations.drawingsMs + ' ms 超出 360 s 预算')
    const checks = drawings.checks && typeof drawings.checks === 'object' ? drawings.checks : {}
    assert.ok(Object.keys(checks).length >= 1 || Array.isArray(drawings.warnings), '加工图报告缺少 checks/warnings')
    assert.ok(Array.isArray(drawings.boundaries) && drawings.boundaries.length >= 1, '加工图报告缺少能力边界')
    return '4 图 · 实体 ' + totals.entities + ' · DIMENSION ' + totals.dimensionEntities + ' · ' + (state.durations.drawingsMs / 1000).toFixed(1) + ' s'
  })

  await check('多开口加工级：加工计划/装配/BOM 保留 profile 冲头（非预期 0 / needsReview 0）', async () => {
    const name = 'verify-l3-multi'
    const multiStart = Date.now()
    const result = await toolRun('hardware_scheme_generate', {
      path: 'fixtures/multi-opening.dxf',
      name,
      material: 'SECC',
      quantity: 20000,
      region: 'shenzhen',
      detail: 'machining',
      dieType: 'compound',
      build2d: true,
      build3d: true,
      buildPdf: true,
      overwrite: true,
    })
    assert.equal(result.ok, true, '多开口加工级方案生成失败：' + (result.error || ''))
    state.durations.multiSchemeMs = Date.now() - multiStart
    const folder = path.join(workspace, 'hardware-mold', name)
    const report = readJson(path.join(folder, 'report.json'))
    const plan = readJson(path.join(folder, '3d', 'machining-plan.json'))
    const assembly = readJson(path.join(folder, '3d', 'assembly-report.json'))
    const scene = readJson(path.join(folder, '五金模具方案.hmold'))
    assert.equal(report.detail, 'machining', '多开口方案 detail 应为 machining')
    const planPunches = Array.isArray(plan.punches) ? plan.punches : []
    const profilePunches = planPunches.filter((punch) => punch.kind === 'profile')
    assert.ok(profilePunches.length >= 4, '加工计划 profile 冲头不足：' + profilePunches.length)
    const profileShapes = new Set(profilePunches.map((punch) => punch.shape))
    assert.ok(profileShapes.has('rect') && profileShapes.has('slot'), '加工计划异形冲头形状未覆盖 rect/slot：' + Array.from(profileShapes).join(','))
    for (const punch of profilePunches) {
      assert.ok(finite(punch.widthMm) > 0 && finite(punch.heightMm) > 0, '加工计划异形冲头尺寸缺失：' + punch.id)
    }
    assert.ok(finite(plan.stats.punchCount) >= 9, '加工计划冲头总数不足：' + plan.stats.punchCount)
    assert.equal(finite(assembly.machining.punches), finite(plan.stats.punchCount), '装配报告冲头数与加工计划不一致')
    assert.equal(finite(assembly.machining.holes), finite(plan.stats.totalHoles), '装配报告孔数与加工计划不一致')
    const interference = assembly.interference || {}
    const unexpected = Array.isArray(interference.unexpected) ? interference.unexpected : []
    const needsReview = Array.isArray(interference.needsReview) ? interference.needsReview : []
    assert.equal(unexpected.length, 0, '多开口装配存在非预期干涉/偏差 ' + unexpected.length + ' 对：' + JSON.stringify(unexpected.slice(0, 2)))
    assert.equal(needsReview.length, 0, '多开口装配存在待确认配对 ' + needsReview.length + ' 对：' + JSON.stringify(needsReview.slice(0, 2)))
    assert.ok(finite(interference.checkedPairs) >= 60, '多开口装配检查对数不足：' + interference.checkedPairs)
    assert.equal(interference.summary && interference.summary.status, 'ok', '多开口装配干涉摘要状态应为 ok')
    const sceneProfiles = (scene.design.punches || []).filter((punch) => punch.kind === 'profile')
    assert.ok(sceneProfiles.length >= 1, '.hmold design.punches 缺少 profile 冲头')
    assert.ok(scene.bom.some((row) => row.group === 'punch' && /异形/.test(row.name)), '.hmold BOM 未保留异形冲头')
    assert.equal(scene.drawings.length, 4, '多开口 .hmold 图纸数应为 4')
    return 'profile 冲头 ' + profilePunches.length + ' 个（' + Array.from(profileShapes).join('/') + '）· 冲头总数 ' + plan.stats.punchCount + ' · 孔 ' + plan.stats.totalHoles + ' · 检查 ' + interference.checkedPairs + ' 对 / 非预期 0 / 待确认 0 · 耗时 ' + (state.durations.multiSchemeMs / 1000).toFixed(1) + ' s'
  })

  await check('多开口加工级图纸与 .hmold：DIMENSION≥20、.hmold 含开口/profile 并客户端解码', () => {
    const name = 'verify-l3-multi'
    const folder = path.join(workspace, 'hardware-mold', name)
    const report = readJson(path.join(folder, 'report.json'))
    const scene = readJson(path.join(folder, '五金模具方案.hmold'))
    const sheets = Array.isArray(report.drawings) ? report.drawings : []
    assert.equal(sheets.length, 4, '多开口加工图数量应为 4')
    const payload = sheets.map((sheet) => ({ id: sheet.id, path: absFrom(sheet.dxf) }))
    const stats = pythonJson('DXFSTATS', DXF_STATS_CODE, [JSON.stringify(payload)])
    let totalDimensions = 0
    for (const item of stats) {
      assert.equal(item.ok, true, item.id + ' DXF 读取失败：' + item.error)
      assert.equal(item.dxfversion, 'AC1024', item.id + ' 不是 R2010 DXF')
      assert.equal(Number(item.insunits), 4, item.id + ' $INSUNITS 不是 4')
      assert.ok(Number(item.dimensions) >= 4, item.id + ' DIMENSION 实体=' + item.dimensions + '（要求 ≥4）')
      totalDimensions += Number(item.dimensions)
    }
    assert.ok(totalDimensions >= 20, '多开口全模 DIMENSION 实体=' + totalDimensions + '（要求 ≥20）')
    const totals = report.manufacturing.drawings.totals || {}
    assert.equal(finite(totals.dimensionEntities), totalDimensions, '多开口图纸报告 DIMENSION 与 DXF 统计不一致')
    assert.equal(scene.detail, 'machining', '多开口 .hmold detail 应为 machining')
    assert.ok(scene.parts.length >= 30, '多开口 .hmold 零件数不足：' + scene.parts.length)
    const sceneFile = path.join(folder, '五金模具方案.hmold')
    assert.ok(fs.statSync(sceneFile).size <= 1900 * 1024, '多开口 .hmold 超过 1900 KB 预算')
    const decodeModule = state.decodeModule
    assert.ok(decodeModule, '客户端 decode.js 未加载')
    const decoded = decodeModule.decodeScene(readText(sceneFile))
    checkMotionPreview(decoded, readJson(path.join(folder, '3d', 'assembly-report.json')))
    assert.equal(decoded.product.openingStats.total, 8, '客户端解码开口数应为 8')
    assert.equal(decoded.product.openingStats.profile, 4, '客户端解码异形开口数应为 4')
    assert.ok(decoded.stats.profilePunchCount >= 1, '客户端统计缺少 profile 冲头')
    assert.ok(decoded.stats.partProfilePunchCount >= 1, '客户端零件列表缺少异形冲头')
    return '4 图 · DIMENSION ' + totalDimensions + ' · .hmold ' + formatBytes(fs.statSync(sceneFile).size) + ' · ' + scene.parts.length + ' 零件 · 客户端解码 8 开口/异形 4'
  })

  await check('.hmold 加工级预览：detail/零件/三角形预算/manufacturing 摘要/体积/相对路径', () => {
    const scene = state.scene
    assert.equal(scene.schema, SCENE_SCHEMA, '.hmold schema')
    assert.equal(scene.detail, 'machining', '.hmold detail 应为 machining')
    // 加工级预览受 2 MB 预算裁剪：小标准件（导向/弹簧/紧固件）优先裁掉，模板/凹模/冲头必须保留。
    assert.ok(Array.isArray(scene.parts) && scene.parts.length >= 20, '加工级 preview 零件数不足：' + (scene.parts || []).length)
    const keptPunchParts = scene.parts.filter((part) => part.category === 'punch').length
    assert.ok(keptPunchParts >= Math.min(5, state.report.design.punches.length), '加工级 preview 冲头零件被过度裁剪：' + keptPunchParts)
    let triangles = 0
    for (const part of scene.parts) {
      assert.ok(part.mesh && part.mesh.scale > 0 && part.mesh.vertexCount > 0 && part.mesh.positions, '零件网格字段缺失：' + part.id)
      triangles += finite(part.mesh.indexCount) / 3
      assert.ok(['plate', 'punch', 'die', 'guide', 'spring', 'fastener', 'strip', 'other'].includes(part.category), '未知零件类别：' + part.category)
    }
    assert.ok(triangles >= 3000, '预览三角形过少：' + triangles)
    assert.ok(triangles <= 90000, '预览三角形超过 9 万预算：' + triangles)
    assert.equal(scene.drawings.length, 4, '加工级预览图纸数')
    const manufacturing = scene.manufacturing
    assert.ok(manufacturing && typeof manufacturing === 'object', '.hmold 缺少 manufacturing 摘要')
    assert.ok(finite(manufacturing.partsCount) >= 30, '.hmold manufacturing.partsCount 不足')
    assert.equal(finite(manufacturing.solidCount), finite(manufacturing.partsCount), '.hmold manufacturing solidCount 不一致')
    assert.ok(finite(manufacturing.holes) >= 30, '.hmold manufacturing.holes 不足')
    assert.ok(finite(manufacturing.interferencePairs) >= 60, '.hmold manufacturing.interferencePairs 不足')
    assert.equal(finite(manufacturing.unexpectedInterference), 0, '.hmold manufacturing.unexpectedInterference 应为 0')
    assert.ok(String(manufacturing.summary || '').length > 0, '.hmold manufacturing.summary 为空')
    const sceneFile = path.join(state.folder, '五金模具方案.hmold')
    const bytes = fs.statSync(sceneFile).size
    assert.ok(bytes <= 1900 * 1024, '.hmold 超过 1900 KB 预算：' + formatBytes(bytes))
    assert.ok(bytes <= 2 * 1024 * 1024, '.hmold 超过宿主 2 MB 上限')
    assert.ok(!readText(sceneFile).includes(workspace), '.hmold 含工作区绝对路径')
    return formatBytes(bytes) + ' · ' + scene.parts.length + ' 零件 · ' + Math.round(triangles) + ' 三角形 · 图纸 4 · 干涉 ' + manufacturing.interferencePairs + ' 对/非预期 0'
  })

  await check('客户端 decode.js 解码加工级 .hmold：可渲染零件/三角形/制造摘要', async () => {
    const decode = await import(pathToFileURL(path.join(clientDir, 'decode.js')).href)
    const scene = decode.decodeScene(readText(path.join(state.folder, '五金模具方案.hmold')))
    assert.equal(scene.detail, 'machining', '客户端解码 detail')
    checkMotionPreview(scene, state.assembly)
    assert.equal(scene.stats.renderableParts, state.scene.parts.length, '可渲染零件数')
    assert.equal(scene.stats.meshErrors, 0, '存在缺网格零件：' + scene.stats.meshErrors)
    assert.ok(scene.stats.triangleCount >= 3000 && scene.stats.triangleCount <= 90000, '客户端三角面数异常：' + scene.stats.triangleCount)
    assert.equal(scene.stats.drawingCount, 4, '客户端图纸数')
    assert.ok(scene.manufacturing && finite(scene.manufacturing.partsCount) >= 30, '客户端 manufacturing 摘要缺失')
    assert.equal(scene.manufacturing.interference.unexpectedPairs, 0, '客户端非预期干涉应为 0')
    assert.equal(scene.processFit.verdict, state.report.processFit.verdict, '客户端判定与报告不一致')
    return '可渲染 ' + scene.stats.renderableParts + ' 零件 · ' + scene.stats.triangleCount + ' 三角形 · 图纸 4 · 制造摘要 ' + scene.manufacturing.partsCount + ' 件'
  })

  await check('重复重建确定性（hardware_3d_build detail=machining 两次）', async () => {
    const schemeRel = path.relative(workspace, path.join(state.folder, '五金模具方案.hmold')).split(path.sep).join('/')
    const first = await toolRun('hardware_3d_build', { scheme: schemeRel, detail: 'machining' })
    assert.equal(first.ok, true, '第一次重建失败：' + (first.error || ''))
    const firstReport = readJson(path.join(state.folder, '3d', 'assembly-report.json'))
    const firstPlan = readJson(path.join(state.folder, '3d', 'machining-plan.json'))
    const firstScene = readJson(path.join(state.folder, '五金模具方案.hmold'))
    const firstTris = firstScene.parts.reduce((sum, part) => sum + (part.mesh ? finite(part.mesh.indexCount) / 3 : 0), 0)
    const secondStart = Date.now()
    const second = await toolRun('hardware_3d_build', { scheme: schemeRel, detail: 'machining' })
    state.durations.rebuildMs = Date.now() - secondStart
    assert.equal(second.ok, true, '第二次重建失败：' + (second.error || ''))
    assert.match(String(second.output || ''), /加工级/, '重建输出未标注加工级')
    const secondReport = readJson(path.join(state.folder, '3d', 'assembly-report.json'))
    const secondPlan = readJson(path.join(state.folder, '3d', 'machining-plan.json'))
    const secondScene = readJson(path.join(state.folder, '五金模具方案.hmold'))
    const secondTris = secondScene.parts.reduce((sum, part) => sum + (part.mesh ? finite(part.mesh.indexCount) / 3 : 0), 0)
    assert.equal(finite(secondReport.partsCount), finite(firstReport.partsCount), '两次装配零件数不一致')
    assert.equal(finite(secondReport.solidCount), finite(firstReport.solidCount), '两次实体数不一致')
    assert.equal(finite(secondReport.machining.holes), finite(firstReport.machining.holes), '两次孔数不一致')
    assert.equal(finite(secondReport.machining.punches), finite(firstReport.machining.punches), '两次冲头数不一致')
    assert.equal(finite(secondReport.interference.checkedPairs), finite(firstReport.interference.checkedPairs), '两次干涉检查对数不一致')
    assert.equal((secondReport.interference.unexpected || []).length, (firstReport.interference.unexpected || []).length, '两次非预期干涉数不一致')
    assert.deepEqual(secondPlan.stats, firstPlan.stats, '两次加工计划统计不一致')
    assert.equal(secondScene.parts.length, firstScene.parts.length, '两次预览零件数不一致')
    assert.equal(Math.round(secondTris), Math.round(firstTris), '两次预览三角形数不一致')
    approx(secondReport.bbox.xMm, firstReport.bbox.xMm, 0.5, '两次装配包围盒 X')
    approx(secondReport.bbox.yMm, firstReport.bbox.yMm, 0.5, '两次装配包围盒 Y')
    approx(secondReport.bbox.zMm, firstReport.bbox.zMm, 0.5, '两次装配包围盒 Z')
    state.report = readJson(path.join(state.folder, 'report.json'))
    state.scene = secondScene
    return '两次一致：' + firstReport.partsCount + ' 零件/' + firstReport.solidCount + ' solid/' + firstReport.machining.holes + ' 孔 · 三角形 ' + Math.round(secondTris) + ' · 重建 ' + (state.durations.rebuildMs / 1000).toFixed(1) + ' s'
  })

  await check('降级路径：缺 design / 缺 Python 模块 / 示意回退均返回结构化结果', async () => {
    const noDesign = await HOST.exporters.build3dAssembly({ detail: 'machining' })
    assert.equal(noDesign.ok, false, '缺少 design 时应 ok:false')
    assert.match(String(noDesign.error), /设计方案/, '缺少 design 的错误文案异常')
    const noModules = await HOST.exporters.build3dAssembly({
      detail: 'machining',
      design: state.report.design,
      analysis: state.report.analysis,
      name: 'l3-degraded',
      outDir: path.join(outRoot, 'degraded-3d'),
      pythonPath: python,
      pythonModules: { cadquery: false, OCP: false, ezdxf: false, numpy: false },
      timeoutMs: 30000,
    })
    assert.equal(noModules.ok, false, '缺 cadquery/OCP 时应 ok:false')
    assert.match(String(noModules.error), /三维几何|几何组件|缺少三维/, '缺模块错误文案异常')
    const noOutDir = await HOST.manufacturingDrawings.buildManufacturingDrawings({ design: state.report.design })
    assert.equal(noOutDir.ok, false, '加工图缺少 outDir 时应 ok:false')
    const noDrawingModules = await HOST.manufacturingDrawings.buildManufacturingDrawings({
      design: state.report.design,
      analysis: state.report.analysis,
      outDir: path.join(outRoot, 'degraded-drawings'),
      pythonPath: python,
      pythonModules: {},
      timeoutMs: 30000,
    })
    assert.equal(noDrawingModules.ok, false, '加工图缺 OCP/ezdxf 时应 ok:false')
    const schemeRel = path.relative(workspace, path.join(state.folder, '五金模具方案.hmold')).split(path.sep).join('/')
    const schematic = await toolRun('hardware_3d_build', { scheme: schemeRel, detail: 'schematic' })
    assert.equal(schematic.ok, true, '示意回退失败：' + (schematic.error || ''))
    assert.match(String(schematic.output || ''), /示意级/, '示意回退输出未标注示意级')
    const sceneAfter = readJson(path.join(state.folder, '五金模具方案.hmold'))
    assert.equal(sceneAfter.detail, 'schematic', '示意回退后 .hmold detail 应为 schematic')
    return '缺 design / 缺 cadquery+OCP / 缺 outDir / 缺 OCP+ezdxf / detail=schematic 回退 均返回结构化结果'
  })

  await check('清理工具注册（disposer）', () => {
    if (typeof orchestrator.dispose !== 'function') return '直连模式无需清理'
    orchestrator.dispose()
    assert.equal(Object.keys(orchestrator.tools).length, 0, 'disposer 未释放工具')
    return '8 个工具全部释放'
  })

  const failures = results.filter((item) => !item.ok)
  console.log('')
  console.log('planb-hardware-mold 加工级验收：' + passed + ' 通过 / ' + failures.length + ' 失败')
  console.log('耗时记录：方案 ' + (state.durations.schemeMs / 1000).toFixed(1) + ' s · 装配 ' + (state.durations.assemblyMs / 1000).toFixed(1) + ' s · 出图 ' + (state.durations.drawingsMs / 1000).toFixed(1) + ' s · 重建 ' + ((state.durations.rebuildMs || 0) / 1000).toFixed(1) + ' s')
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
