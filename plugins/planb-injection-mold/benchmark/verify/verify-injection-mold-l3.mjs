#!/usr/bin/env node
/**
 * planb-injection-mold L3-A 加工级端到端验收（build/l3-contract.md 第 6 节 1–9 条）。
 *
 * 链路：夹具 STEP → mold_scheme_generate{detail:'machining'} → 加工计划 / 加工级装配报告 /
 * XCAF 装配 STEP / 逐件 STEP / HLR 加工图（DXF DIMENSION、PDF 页幅、SVG）/.mold 预览预算，
 * 再重复 mold_3d_build 校验确定性，最后用 detail='schematic' 与 Python 失败场景校验降级不崩溃。
 *
 * 只读插件产物、不改插件运行时代码；所有生成物写 /tmp，不写仓库。
 * 缺少 Python 几何依赖（cadquery/OCP/ezdxf/numpy/fitz/matplotlib）时退出码 2。
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { auditDrawingFolder } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const hostDir = path.join(pluginRoot, 'host')
const fixtureScript = path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py')
const outRoot = process.env.PLANB_INJECTION_MOLD_L3_OUT
  ? path.resolve(process.env.PLANB_INJECTION_MOLD_L3_OUT)
  : path.join('/tmp', 'planb-injection-mold-verify-l3')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const schemeName = 'verify-l3'
const schemeRel = 'mold/verify-l3/模具方案.mold'
const schematicName = 'verify-l3-schematic'
const pythonModules = ['cadquery', 'OCP', 'ezdxf', 'numpy', 'fitz', 'matplotlib']
const checkIds = ['01-模具总装图', '02-型腔镶件图', '03-型芯镶件图', '04-顶针布置图', '05-冷却水路图']
const sheetSizeMm = { A1: [841, 594], A2: [594, 420], A3: [420, 297] }
const requiredGlobalLayers = ['FRAME', 'TITLE', 'OUTLINE', 'HIDDEN', 'CENTER', 'DIM', 'TEXT', 'HATCH', 'BOM']

const results = []
const metrics = {}
const runStarted = Date.now()
let passed = 0
let python = ''
let dispose = null

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true, detail })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false, detail: String(error && error.stack ? error.stack.split('\n').slice(0, 5).join(' | ') : error) })
  console.error('  ✗ ' + name + '  —  ' + String(error && error.stack ? error.stack.split('\n').slice(0, 4).join(' | ') : error))
}

async function check(name, fn) {
  const started = Date.now()
  try {
    const detail = await fn()
    pass(name, detail === undefined ? '' : String(detail))
  } catch (error) {
    fail(name, error)
  }
  results[results.length - 1].ms = Date.now() - started
}

function formatBytes(bytes) {
  const value = Number(bytes) || 0
  if (value >= 1024 * 1024) return (value / 1024 / 1024).toFixed(2) + ' MB'
  return (value / 1024).toFixed(1) + ' KB'
}

function round(value, digits = 1) {
  const factor = Math.pow(10, digits)
  return Math.round((Number(value) || 0) * factor) / factor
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

/** 找到同时具备 OCP 几何、ezdxf 图纸与 PyMuPDF 页面检查能力的 Python */
function resolvePython() {
  const candidates = [
    process.env.PLANB_MOLD_PYTHON,
    process.env.PLANB_CADQUERY_PYTHON,
    'python3',
    '/opt/anaconda3/bin/python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
    '/usr/bin/python3',
    'python',
  ].filter(Boolean)
  const probe = 'import importlib.util as u, json; mods=' + JSON.stringify(pythonModules) + '; print(json.dumps([m for m in mods if u.find_spec(m) is None]))'
  let lastMissing = pythonModules
  for (const candidate of candidates) {
    const result = runPython(candidate, ['-c', probe], { timeout: 60000 })
    if (result.status !== 0) continue
    const line = String(result.stdout || '').trim().split('\n').pop()
    let missing = pythonModules
    try {
      missing = JSON.parse(line)
    } catch {
      missing = pythonModules
    }
    lastMissing = Array.isArray(missing) ? missing : pythonModules
    if (lastMissing.length === 0) return candidate
  }
  if (lastMissing.length > 0) console.error('[mold-l3] Python 缺少模块：' + lastMissing.join('、'))
  return ''
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function readJsonSafe(file) {
  try {
    return readJson(file)
  } catch {
    return null
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8')
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

async function loadHostModule(name) {
  return await import(pathToFileURL(path.join(hostDir, name + '.js')).href)
}

/** 把 Python 辅助脚本写到 /tmp 再执行，避免把验证脚本拼进仓库文件 */
function pythonEval(code, args = [], timeout = 300000) {
  const scriptFile = path.join(outRoot, 'python-eval-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '.py')
  fs.writeFileSync(scriptFile, code, 'utf8')
  const result = runPython(python, [scriptFile, ...args], { timeout })
  fs.rmSync(scriptFile, { force: true })
  return result
}

function parseMarker(stdout, marker) {
  const text = String(stdout || '')
  const index = text.lastIndexOf(marker)
  if (index < 0) return null
  const line = text.slice(index + marker.length).split('\n')[0]
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}

function resolveWorkspaceRel(rel) {
  const raw = String(rel || '').trim()
  if (!raw) return ''
  return path.isAbsolute(raw) ? raw : path.resolve(workspace, raw)
}

/** 图纸路径在 report.drawings 里可能是工作区相对或方案目录相对，两套都试 */
function resolveSheetFile(folder, value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (path.isAbsolute(raw)) return fs.existsSync(raw) ? raw : ''
  const candidates = [path.resolve(folder, raw), path.resolve(workspace, raw)]
  return candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0]
}

/** 从报告 artifacts 里取产物绝对路径，缺失时按契约固定目录回退 */
function artifactFile(report, id, fallback) {
  const items = report && Array.isArray(report.artifacts) ? report.artifacts : []
  const found = items.find((item) => item && item.id === id && item.path)
  const raw = found ? found.path : ''
  const resolved = resolveWorkspaceRel(raw)
  if (resolved && fs.existsSync(resolved)) return resolved
  return fallback || ''
}

const STEP_STATS_CODE = [
  'import json',
  'import sys',
  '',
  'from OCP.BRepAdaptor import BRepAdaptor_Surface',
  'from OCP.BRepBndLib import BRepBndLib',
  'from OCP.BRepGProp import BRepGProp',
  'from OCP.Bnd import Bnd_Box',
  'from OCP.GeomAbs import GeomAbs_Cone, GeomAbs_Cylinder, GeomAbs_Plane, GeomAbs_Sphere, GeomAbs_Torus',
  'from OCP.GProp import GProp_GProps',
  'from OCP.IFSelect import IFSelect_RetDone',
  'from OCP.STEPControl import STEPControl_Reader',
  'from OCP.TopAbs import TopAbs_FACE, TopAbs_SOLID',
  'from OCP.TopExp import TopExp_Explorer',
  'from OCP.TopoDS import TopoDS',
  '',
  '',
  'def inspect(path):',
  '    reader = STEPControl_Reader()',
  '    status = reader.ReadFile(path)',
  '    if status != IFSelect_RetDone:',
  '        return {"ok": False, "error": "STEP 读取失败，状态码 " + str(status)}',
  '    reader.TransferRoots()',
  '    shape = reader.OneShape()',
  '    solids = 0',
  '    explorer = TopExp_Explorer(shape, TopAbs_SOLID)',
  '    while explorer.More():',
  '        solids += 1',
  '        explorer.Next()',
  '    faces = {"cylinder": 0, "plane": 0, "cone": 0, "torus": 0, "sphere": 0, "other": 0}',
  '    explorer = TopExp_Explorer(shape, TopAbs_FACE)',
  '    while explorer.More():',
  '        face = TopoDS.Face_s(explorer.Current())',
  '        try:',
  '            surface = BRepAdaptor_Surface(face, True)',
  '            kind = surface.GetType()',
  '        except Exception:',
  '            kind = None',
  '        if kind == GeomAbs_Cylinder:',
  '            faces["cylinder"] += 1',
  '        elif kind == GeomAbs_Plane:',
  '            faces["plane"] += 1',
  '        elif kind == GeomAbs_Cone:',
  '            faces["cone"] += 1',
  '        elif kind == GeomAbs_Torus:',
  '            faces["torus"] += 1',
  '        elif kind == GeomAbs_Sphere:',
  '            faces["sphere"] += 1',
  '        else:',
  '            faces["other"] += 1',
  '        explorer.Next()',
  '    props = GProp_GProps()',
  '    BRepGProp.VolumeProperties_s(shape, props)',
  '    box = Bnd_Box()',
  '    BRepBndLib.Add_s(shape, box)',
  '    xmin, ymin, zmin, xmax, ymax, zmax = box.Get()',
  '    return {',
  '        "ok": True,',
  '        "solids": solids,',
  '        "volume": props.Mass(),',
  '        "faces": faces,',
  '        "bbox": [xmax - xmin, ymax - ymin, zmax - zmin],',
  '    }',
  '',
  '',
  'def main():',
  '    files = json.loads(sys.argv[1])',
  '    out = []',
  '    for item in files:',
  '        try:',
  '            stats = inspect(item["path"])',
  '        except Exception as error:',
  '            stats = {"ok": False, "error": str(error)}',
  '        stats["id"] = item.get("id", "")',
  '        out.append(stats)',
  '    print("STEP_STATS " + json.dumps(out, ensure_ascii=False))',
  '',
  '',
  'if __name__ == "__main__":',
  '    main()',
].join('\n')

const DXF_STATS_CODE = [
  'import json',
  'import sys',
  '',
  'import ezdxf',
  '',
  '',
  'def main():',
  '    files = json.loads(sys.argv[1])',
  '    out = []',
  '    for item in files:',
  '        stats = {"id": item.get("id", ""), "ok": False}',
  '        try:',
  '            doc = ezdxf.readfile(item["path"])',
  '            modelspace = doc.modelspace()',
  '            stats.update({',
  '                "ok": True,',
  '                "entities": len(modelspace),',
  '                "dimensions": len(modelspace.query("DIMENSION")),',
  '                "layers": sorted(layer.dxf.name for layer in doc.layers),',
  '                "insunits": doc.header.get("$INSUNITS"),',
  '                "dxfversion": doc.dxfversion,',
  '            })',
  '        except Exception as error:',
  '            stats["error"] = str(error)',
  '        out.append(stats)',
  '    print("DXF_STATS " + json.dumps(out, ensure_ascii=False))',
  '',
  '',
  'if __name__ == "__main__":',
  '    main()',
].join('\n')

const PDF_STATS_CODE = [
  'import json',
  'import sys',
  '',
  'import fitz',
  '',
  '',
  'def main():',
  '    files = json.loads(sys.argv[1])',
  '    out = []',
  '    for item in files:',
  '        stats = {"id": item.get("id", ""), "ok": False}',
  '        try:',
  '            doc = fitz.open(item["path"])',
  '            page = doc[0]',
  '            stats.update({',
  '                "ok": True,',
  '                "pages": len(doc),',
  '                "widthMm": page.rect.width * 25.4 / 72.0,',
  '                "heightMm": page.rect.height * 25.4 / 72.0,',
  '            })',
  '        except Exception as error:',
  '            stats["error"] = str(error)',
  '        out.append(stats)',
  '    print("PDF_STATS " + json.dumps(out, ensure_ascii=False))',
  '',
  '',
  'if __name__ == "__main__":',
  '    main()',
].join('\n')

/** 批量用 OCP 重新导入 STEP，返回按 id 归类的结果表 */
function inspectStepFiles(files) {
  const result = pythonEval(STEP_STATS_CODE, [JSON.stringify(files)], 300000)
  const parsed = parseMarker(result.stdout, 'STEP_STATS ')
  assert.ok(Array.isArray(parsed), 'STEP 重导入检查失败：' + String(result.stderr || '').slice(-500))
  const map = new Map(parsed.map((item) => [String(item.id || ''), item]))
  for (const file of files) {
    const stats = map.get(String(file.id))
    assert.ok(stats, '缺少 STEP 检查结果：' + file.id)
    assert.equal(stats.ok, true, 'STEP 读取失败 ' + file.id + '：' + String(stats.error || ''))
  }
  return map
}

function manifestPartsOf(manifest) {
  return manifest && Array.isArray(manifest.parts) ? manifest.parts : []
}

function resolvePartPath(threeDir, partsDir, file) {
  const raw = String(file || '').trim()
  if (!raw) return ''
  const candidates = path.isAbsolute(raw)
    ? [raw]
    : [path.resolve(threeDir, raw), path.resolve(threeDir, 'parts', raw), path.resolve(partsDir, path.basename(raw))]
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate
    } catch {
      continue
    }
  }
  return ''
}

/** 加工图 SVG 不允许脚本和外链，.mold 内联的图纸同样要过这条 */
function assertSafeSvg(svg, label) {
  const text = String(svg || '')
  assert.ok(text.includes('<svg'), label + ' 不是 SVG')
  assert.ok(!/<script/i.test(text), label + ' 含 script')
  assert.ok(!/javascript:/i.test(text), label + ' 含 javascript: 协议')
  assert.ok(!/xlink:href\s*=\s*["']https?:/i.test(text), label + ' 含外部链接')
  assert.ok(!/<iframe/i.test(text), label + ' 含 iframe')
}

function svgPrimitiveCount(svg) {
  const text = String(svg || '')
  const matches = text.match(/<(?:line|path|polyline|polygon|circle|arc)\b/gi)
  return matches ? matches.length : 0
}

/** 相对误差，用于总体积这类允许浮点误差的统计 */
function relativeDiff(a, b) {
  const left = Number(a)
  const right = Number(b)
  const base = Math.max(Math.abs(left), Math.abs(right), 1e-9)
  return Math.abs(left - right) / base
}

function finish(extra = {}) {
  const failures = results.filter((item) => !item.ok)
  const durationMs = Date.now() - runStarted
  console.log('')
  console.log('planb-injection-mold L3-A 验收：' + passed + ' 通过 / ' + failures.length + ' 失败 · 总耗时 ' + (durationMs / 1000).toFixed(1) + ' s')
  if (Object.keys(metrics).length > 0) {
    console.log('关键指标：')
    for (const [key, value] of Object.entries(metrics)) console.log('  · ' + key + '：' + value)
  }
  try {
    writeJson(path.join(outRoot, 'summary.json'), {
      generatedAt: new Date().toISOString(),
      durationMs,
      passed,
      failed: failures.length,
      checks: results,
      metrics,
      ...extra,
    })
  } catch {
    /* summary 写失败不影响验收结论 */
  }
  if (typeof dispose === 'function') {
    try {
      dispose()
    } catch {
      /* 清理失败不影响验收结论 */
    }
  }
  if (failures.length > 0) {
    for (const item of failures) console.error('  ✗ ' + item.name + ' — ' + item.detail)
    process.exit(1)
  }
  process.exit(0)
}

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  console.log('planb-injection-mold L3-A 验收 · 输出目录 ' + outRoot)

  python = resolvePython()
  if (!python) {
    console.error('[mold-l3] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy / fitz / matplotlib），退出码 2')
    process.exit(2)
  }
  console.log('[mold-l3] Python: ' + python)

  // 夹具沿用 L1 验收的 STEP 板件（含 4 个通孔与凸台），保证口径可比
  const fixtureRun = runPython(python, [fixtureScript, fixturesDir], { timeout: 240000 })
  const markerIndex = String(fixtureRun.stdout || '').lastIndexOf('PLANB_MOLD_FIXTURES ')
  assert.ok(markerIndex >= 0, '夹具生成失败：' + String(fixtureRun.stderr || '').slice(-500))
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(markerIndex + 'PLANB_MOLD_FIXTURES '.length).split('\n')[0])
  assert.ok(fixturePayload.ok, '夹具生成失败：' + JSON.stringify(fixturePayload))
  pass('前置 · 夹具生成', 'STEP ' + fixturePayload.step.bbox.map((value) => round(value)).join('×') + ' mm / DXF ' + formatBytes(fixturePayload.dxf.size))

  const host = await loadHostModule('index')
  const exporters = await loadHostModule('exporters')
  const pythonBridge = await loadHostModule('python')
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
  dispose = host.apply(ctx, { pythonPath: python, outputSubdir: 'mold', region: 'shenzhen', defaultMaterial: 'ABS' })
  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  await check('前置 · 注册模具工具', () => {
    const names = Object.keys(tools).sort()
    for (const expected of ['mold_scheme_generate', 'mold_3d_build', 'mold_2d_drawings']) {
      assert.ok(names.includes(expected), '缺少工具 ' + expected)
    }
    return names.length + ' 个工具可用'
  })

  // 一次加工级全链路：3D 装配、加工计划、逐件 STEP、HLR 加工图、.mold 全部由这次生成
  const schemeStarted = Date.now()
  const schemeResult = await tools.mold_scheme_generate.run({
    path: 'fixtures/product-plate.step',
    name: schemeName,
    material: 'ABS',
    detail: 'machining',
    quantity: 50000,
    region: 'shenzhen',
    overwrite: true,
  }, runCtx)
  const schemeDurationMs = Date.now() - schemeStarted
  const folder = path.join(workspace, 'mold', schemeName)
  const reportFile = path.join(folder, 'report.json')
  const sceneFile = path.join(folder, '模具方案.mold')
  const threeDir = path.join(folder, '3d')
  const partsDir = path.join(threeDir, 'parts')
  const report = readJsonSafe(reportFile)
  const scene = readJsonSafe(sceneFile)
  const design = report && report.design && typeof report.design === 'object' ? report.design : {}
  const analysis = report && report.analysis && typeof report.analysis === 'object' ? report.analysis : {}
  const manufacturing = report && report.manufacturing && typeof report.manufacturing === 'object' ? report.manufacturing : {}
  const planFile = resolveWorkspaceRel(manufacturing.machiningPlan) || path.join(threeDir, 'machining-plan.json')
  const plan = readJsonSafe(planFile)
  const assemblyReport = manufacturing.assembly && typeof manufacturing.assembly === 'object' ? manufacturing.assembly : null
  await check('基孔制配合、导向圆柱面、型腔体积与二维标注回读', () => {
    const script = path.resolve(pluginRoot, '../planb-cadquery/benchmark/scripts/verify_mold_geometry.py')
    const result = runPython(python, [script, path.dirname(threeDir)])
    assert.equal(result.status, 0, result.stderr || result.stdout)
    return result.stdout.trim()
  })
  const manifestFile = artifactFile(report, 'parts-manifest', path.join(threeDir, 'parts-manifest.json'))
  const manifest = readJsonSafe(manifestFile)
  const stepFile = artifactFile(report, '3d-step', path.join(threeDir, '模具装配.step'))
  const planStats = plan && plan.stats && typeof plan.stats === 'object' ? plan.stats : {}
  const designPlates = design.moldBase && Array.isArray(design.moldBase.plates) ? design.moldBase.plates : []
  const layout = plan && plan.layout && typeof plan.layout === 'object' ? plan.layout : {}
  const plateFeatures = assemblyReport && assemblyReport.machining && assemblyReport.machining.plateFeatures && typeof assemblyReport.machining.plateFeatures === 'object'
    ? assemblyReport.machining.plateFeatures
    : {}
  const manifestParts = manifestPartsOf(manifest)
  const partEntry = (predicate) => manifestParts.find((item) => item && predicate(item)) || null
  const insertPart = (kind) => partEntry((item) => ['insert-' + kind, kind].includes(String(item.id || '').toLowerCase()))
    || partEntry((item) => String(item.name || '').includes(kind === 'cavity' ? '型腔' : '型芯'))
  const productPart = partEntry((item) => String(item.category || '').toLowerCase() === 'product')
    || partEntry((item) => String(item.id || '').toLowerCase().startsWith('product-'))
  // 装配里板件 id 带 plate- 前缀，计划/报告里用裸板件 id，两套都要认
  const platePart = (id) => partEntry((item) => String(item.id || '') === id || String(item.id || '') === 'plate-' + id)

  metrics.schemeDurationMs = schemeDurationMs
  metrics.python = python

  await check('1 · 加工级全链路生成（detail=machining，耗时 < 600 s）', () => {
    assert.equal(schemeResult.ok, true, schemeResult.error)
    assert.match(String(schemeResult.output || ''), /加工级/)
    assert.ok(schemeDurationMs < 600000, '全链路耗时 ' + (schemeDurationMs / 1000).toFixed(1) + ' s 超过 600 s')
    // 主要交付物（.mold/报告/主图纸/STEP/BOM/报价/工艺）是精选清单，完整产物在 report.artifacts
    assert.ok(Array.isArray(schemeResult.deliverables) && schemeResult.deliverables.length >= 6, 'deliverables=' + (schemeResult.deliverables || []).length + '：' + (schemeResult.deliverables || []).map((item) => item.name).join('、'))
    assert.ok(Array.isArray(report.artifacts) && report.artifacts.length >= 30, 'report.artifacts=' + (report.artifacts || []).length + '（加工级完整产物清单应 ≥30）')
    const artifactPaths = (report.artifacts || []).map((item) => String((item && item.path) || ''))
    for (const suffix of ['drawings/01-模具总装图.dxf', '3d/模具装配.step', '方案说明书.md', '报价单.md', '物料清单.csv']) {
      assert.ok(artifactPaths.some((artifactPath) => artifactPath.endsWith(suffix)), 'report.artifacts 缺少 ' + suffix)
    }
    assert.ok(report, 'report.json 缺失')
    assert.equal(report.detail, 'machining')
    assert.ok(report.requestedDetail === undefined || report.requestedDetail === 'machining')
    const boundaries = Array.isArray(report.boundaries) ? report.boundaries.map((item) => String(item)) : []
    assert.ok(boundaries.some((item) => item.includes('模流') && (item.includes('CAE') || item.includes('CAM'))), '报告未写清模流/CAE/CAM 边界')
    assert.ok(boundaries.some((item) => item.includes('mold_cae') || item.includes('Moldflow') || item.includes('签核')), '报告未写清 CAE 研究级/签核边界')
    assert.ok(assemblyReport, '缺少加工级装配报告')
    assert.ok(fs.existsSync(planFile), '加工计划缺失：' + planFile)
    const timings = assemblyReport && assemblyReport.timings ? assemblyReport.timings : {}
    const totalMs = Number(timings.totalMs)
    assert.ok(Number.isFinite(totalMs) && totalMs > 0, '装配报告 timings.totalMs 缺失')
    assert.ok(totalMs <= 240000, '加工级 3D 装配 timings.totalMs=' + totalMs + ' 超过 240 s 预算')
    metrics.schemeSeconds = (schemeDurationMs / 1000).toFixed(1)
    metrics.assemblySeconds = (totalMs / 1000).toFixed(1)
    return '全链路 ' + (schemeDurationMs / 1000).toFixed(1) + ' s · 3D ' + (totalMs / 1000).toFixed(1) + ' s · 交付 ' + schemeResult.deliverables.length + ' 项'
  })

  if (schemeResult.ok !== true || !report) {
    console.error('')
    console.error('加工级全链路未生成，后续 L3 断言无法执行；先修插件实现，不要放宽验收脚本断言。')
    finish({ blocked: 'scheme-generate' })
  }

  await check('2 · 加工计划（8 板 / 孔≥30 / 水路≥8 / 浇口≥1 / 导柱 4 / 顶针=design）', () => {
    assert.ok(plan, 'machining-plan.json 缺失')
    assert.equal(plan.schema, 'planb-mold/machining/v1')
    assert.ok(plan.coordinate && plan.coordinate.origin === 'mold-center-parting-plane', 'coordinate.origin 不符')
    assert.equal(plan.coordinate.zUp, true)
    assert.equal(plan.coordinate.units, 'mm')

    // 板叠按 design.moldBase.plates 自下而上，分型面在 core/cavity 板交界面 Z=0
    const plates = Array.isArray(layout.plates) ? layout.plates : []
    assert.equal(plates.length, 8, '板数=' + plates.length)
    assert.equal(designPlates.length, 8, 'design 模架板数=' + designPlates.length)
    assert.equal(Number(planStats.plates), 8, 'plan.stats.plates=' + planStats.plates)
    let thicknessSum = 0
    for (let index = 0; index < plates.length; index += 1) {
      const plate = plates[index]
      const thickness = Number(plate.thicknessMm)
      assert.ok(Number.isFinite(thickness) && thickness > 0, '板 ' + plate.id + ' 厚度非法')
      assert.ok(Math.abs(Number(plate.zTopMm) - Number(plate.zBottomMm) - thickness) < 0.01, '板 ' + plate.id + ' zTop-zBottom 与厚度不一致')
      thicknessSum += thickness
      if (index > 0) assert.ok(Math.abs(Number(plate.zBottomMm) - Number(plates[index - 1].zTopMm)) < 0.01, '板叠不连续：' + plate.id)
      const designPlate = designPlates[index]
      if (designPlate) assert.ok(Math.abs(thickness - Number(designPlate.thicknessMm)) < 0.01, '板 ' + plate.id + ' 厚度与 design 不一致')
    }
    assert.ok(Math.abs(thicknessSum - Number(layout.heightMm)) < 0.01, '板厚合计 ' + thicknessSum + ' ≠ layout.heightMm ' + layout.heightMm)
    const cavityPlate = plates.find((item) => item.role === 'cavity')
    const corePlate = plates.find((item) => item.role === 'core')
    assert.ok(cavityPlate && corePlate, '缺少 A/B 板')
    assert.ok(Math.abs(Number(cavityPlate.zBottomMm)) < 0.01, '分型面未在 Z=0：A 板 zBottom=' + cavityPlate.zBottomMm)
    assert.ok(Math.abs(Number(corePlate.zTopMm)) < 0.01, '分型面未在 Z=0：B 板 zTop=' + corePlate.zTopMm)
    assert.ok(Math.abs(Number(layout.widthMm) - Number(design.moldBase.wMm)) < 0.01, 'layout.widthMm 与模架 wMm 不一致')
    assert.ok(Math.abs(Number(layout.lengthMm) - Number(design.moldBase.lMm)) < 0.01, 'layout.lengthMm 与模架 lMm 不一致')

    // 镶件开框：body 通框 + flange 沉台 + backing
    const inserts = Array.isArray(plan.inserts) ? plan.inserts : []
    assert.ok(inserts.length >= 2, '镶件数=' + inserts.length)
    for (const insert of inserts) {
      assert.ok(insert.size && Number(insert.size.xMm) > 0 && Number(insert.size.yMm) > 0 && Number(insert.size.zMm) > 0, '镶件尺寸非法：' + insert.id)
      assert.ok(insert.pocket && insert.pocket.body && insert.pocket.flange, '镶件缺少 pocket.body/flange：' + insert.id)
      assert.ok(Number(insert.pocket.backingMm) > 0, '镶件缺少 backing：' + insert.id)
      assert.equal((insert.instances || []).length, Number(design.cavity.count), '镶件腔位实例数≠design.cavity.count：' + insert.id)
    }

    // 标准件与孔系统计
    assert.ok(Number(planStats.holes) >= 30, 'plan.stats.holes=' + planStats.holes)
    assert.ok(Number(planStats.coolingBores) >= 8, 'plan.stats.coolingBores=' + planStats.coolingBores)
    assert.ok(Number(planStats.gates) >= 1, 'plan.stats.gates=' + planStats.gates)
    assert.ok(Number(planStats.pockets) >= 2, 'plan.stats.pockets=' + planStats.pockets)
    assert.ok(Number(planStats.counterbores) >= 1, 'plan.stats.counterbores=' + planStats.counterbores)

    // 导柱 4 支、距板边 ≥ 1.5D、动模压入 + 定模导套
    const guidePins = Array.isArray(plan.guidePins) ? plan.guidePins : []
    assert.equal(guidePins.length, 4, '导柱数=' + guidePins.length)
    const halfWidth = Number(layout.widthMm) / 2
    const halfLength = Number(layout.lengthMm) / 2
    for (const pin of guidePins) {
      const dia = Number(pin.diaMm)
      assert.ok(dia > 0 && Number(pin.shaftLengthMm) > 0, '导柱尺寸非法：' + pin.id)
      assert.ok(Math.abs(Number(pin.xMm)) <= halfWidth - dia * 1.5 + 0.01, '导柱 ' + pin.id + ' 距板边不足 1.5D（x=' + pin.xMm + '）')
      assert.ok(Math.abs(Number(pin.yMm)) <= halfLength - dia * 1.5 + 0.01, '导柱 ' + pin.id + ' 距板边不足 1.5D（y=' + pin.yMm + '）')
      const fits = (Array.isArray(pin.plates) ? pin.plates : []).map((item) => String(item.fit || ''))
      assert.ok(fits.includes('press'), '导柱 ' + pin.id + ' 缺少动模侧 press 配合')
      assert.ok(Array.isArray(pin.plates) && Number(pin.headDiaMm) > dia, '导柱 ' + pin.id + ' 缺少台阶头')
    }
    const guideBushings = Array.isArray(plan.guideBushings) ? plan.guideBushings : []
    assert.equal(guideBushings.length, 4, '导套数=' + guideBushings.length)
    for (const bushing of guideBushings) {
      assert.ok(Number(bushing.boreDiaMm) > 0 && Number(bushing.outerDiaMm) > Number(bushing.boreDiaMm), '导套尺寸非法：' + bushing.id)
      const plate = plates.find((item) => item.id === bushing.plateId)
      assert.ok(plate && plate.role === 'cavity', '导套 ' + bushing.id + ' 未装在定模侧（plateId=' + bushing.plateId + '）')
    }

    // 回针 4、顶针与 design 一致、KO 孔、螺钉、弹簧、吊环
    assert.equal((plan.returnPins || []).length, 4, '回针数=' + (plan.returnPins || []).length)
    const designPins = Array.isArray(design.ejection && design.ejection.pins) ? design.ejection.pins : []
    const ejected = Array.isArray(plan.ejectorPins) ? plan.ejectorPins : []
    assert.equal(ejected.length, designPins.length, '顶针数 ' + ejected.length + ' ≠ design ' + designPins.length)
    assert.equal(ejected.length, Number(design.ejection.pinSummary && design.ejection.pinSummary.count), '顶针数与 design.pinSummary.count 不一致')
    for (const pin of ejected) {
      assert.ok(Number(pin.diaMm) > 0 && Number(pin.lengthMm) > 0, '顶针尺寸非法：' + pin.id)
      assert.ok(Number(pin.headDiaMm) > Number(pin.diaMm), '顶针 ' + pin.id + ' 缺少台阶帽')
      // 加工计划里顶针的板件配合在 plateIds（契约名），兼容旧字段 plates
      const pinPlates = Array.isArray(pin.plateIds) ? pin.plateIds : (Array.isArray(pin.plates) ? pin.plates : [])
      const fits = pinPlates.map((item) => String((item && item.fit) || ''))
      assert.ok(fits.includes('clearance'), '顶针 ' + pin.id + ' 缺少 clearance 孔（fits=' + fits.join(',') + '）')
    }
    assert.equal((plan.koHoles || []).length, Number(design.ejection.koHole && design.ejection.koHole.count), 'KO 孔数与 design 不一致')
    assert.ok((plan.screws || []).length >= 12, '内六角螺钉数=' + (plan.screws || []).length + '（要求 ≥12）')
    const screwGroups = new Set()
    for (const screw of plan.screws || []) {
      assert.ok(Number(screw.threadDiaMm) > 0 && Number(screw.lengthMm) > 0, '螺钉尺寸非法：' + screw.id)
      assert.ok(Number(screw.headDiaMm) > Number(screw.threadDiaMm), '螺钉 ' + screw.id + ' 缺少沉头')
      screwGroups.add(String(screw.fromPlateId) + '>' + String(screw.toPlateId))
    }
    assert.ok(screwGroups.size >= 3, '螺钉板叠组数=' + screwGroups.size + '（要求 ≥3）')
    assert.ok((plan.springs || []).length >= 4, '复位弹簧数=' + (plan.springs || []).length)
    assert.ok((plan.eyeBolts || []).length >= 1, '吊环缺失')
    assert.ok(plan.locatingRing && Number(plan.locatingRing.outerDiaMm) > 0, '定位圈缺失')
    assert.ok(plan.sprueBushing && Number(plan.sprueBushing.boreMm) > 0 && Number(plan.sprueBushing.lengthMm) > 0, '浇口套缺失')

    // 水路：真实直线钻孔，进水/出水/水嘴；统计与 circuits 一致
    const circuits = Array.isArray(plan.cooling && plan.cooling.circuits) ? plan.cooling.circuits : []
    assert.ok(circuits.length >= 2, '冷却回路数=' + circuits.length)
    let coolingBores = 0
    for (const circuit of circuits) {
      const bores = Array.isArray(circuit.bores) ? circuit.bores : []
      assert.ok(bores.length >= 1, '回路 ' + circuit.id + ' 没有钻孔')
      coolingBores += bores.length
      for (const bore of bores) {
        const length = Math.hypot(Number(bore.x2Mm) - Number(bore.x1Mm), Number(bore.y2Mm) - Number(bore.y1Mm), Number(bore.z2Mm) - Number(bore.z1Mm))
        assert.ok(length > 1, '回路 ' + circuit.id + ' 存在零长度钻孔')
      }
      assert.ok(circuit.inlet && circuit.outlet, '回路 ' + circuit.id + ' 缺少进/出水口')
      assert.ok(['+Y', '-Y', '+X', '-X'].includes(String(circuit.inlet.face)), '回路 ' + circuit.id + ' 进水口不在模板侧面')
    }
    assert.equal(coolingBores, Number(planStats.coolingBores), '水路钻孔合计 ' + coolingBores + ' ≠ plan.stats.coolingBores ' + planStats.coolingBores)
    assert.ok((plan.waterFittings || []).length >= 2, '水嘴数=' + (plan.waterFittings || []).length)

    // 浇注：主流道在中心、分流道/浇口真实切除
    const gating = plan.gating && typeof plan.gating === 'object' ? plan.gating : {}
    assert.ok(Math.abs(Number(plan.sprue && plan.sprue.xMm)) < 0.01 && Math.abs(Number(plan.sprue && plan.sprue.yMm)) < 0.01, '主流道不在模具中心')
    assert.ok(Number(plan.sprue.bigRadiusMm) > Number(plan.sprue.smallRadiusMm), '主流道锥度非法')
    const gates = Array.isArray(gating.gates) ? gating.gates : []
    assert.equal(gates.length, Number(planStats.gates), '浇口数 ' + gates.length + ' ≠ plan.stats.gates ' + planStats.gates)
    for (const gate of gates) {
      assert.ok(Number(gate.widthMm) > 0 && Number(gate.depthMm) > 0 && Number(gate.landMm) > 0, '浇口尺寸非法')
      assert.ok(Array.isArray(gate.direction) && gate.direction.length === 2, '浇口方向非法')
    }
    const runnerSegments = Array.isArray(gating.runnerSegments) ? gating.runnerSegments : []
    assert.equal(runnerSegments.length, Number(planStats.runnerSegments), '分流道段数 ' + runnerSegments.length + ' ≠ plan.stats.runnerSegments ' + planStats.runnerSegments)
    assert.ok(runnerSegments.length >= 1, '分流道缺失')
    assert.ok(Number(gating.runnerRadiusMm) > 0, '分流道半径非法')

    // 滑块：design 无滑块时为空
    assert.ok(Array.isArray(plan.sliders), 'sliders 不是数组')
    assert.equal(plan.sliders.length, (design.sliders || []).length, '滑块数与 design 不一致')
    assert.ok(Array.isArray(plan.warnings), 'plan.warnings 不是数组')

    metrics.plateCount = plates.length
    metrics.holes = planStats.holes
    metrics.counterbores = planStats.counterbores
    metrics.pockets = planStats.pockets
    metrics.coolingBores = coolingBores
    metrics.gates = gates.length
    metrics.runnerSegments = runnerSegments.length
    metrics.guidePins = guidePins.length
    metrics.ejectorPins = ejected.length
    metrics.screws = (plan.screws || []).length
    metrics.planParts = planStats.parts
    return '8 板 · 孔 ' + planStats.holes + ' / 沉头 ' + planStats.counterbores + ' / 沉台 ' + planStats.pockets +
      ' · 水路 ' + coolingBores + ' 孔 · 浇口 ' + gates.length + ' · 导柱 4 · 顶针 ' + ejected.length + ' · 螺钉 ' + (plan.screws || []).length
  })

  await check('3 · 装配报告（partsCount≥35 / 干涉 unexpected=0 / expected≥15 / 特征与 plan 一致）', () => {
    assert.ok(assemblyReport, 'assembly-report.json 缺失')
    assert.equal(assemblyReport.schema, 'planb-mold/assembly-report/v1')
    assert.equal(assemblyReport.detail, 'machining')
    assert.ok(Number(assemblyReport.partsCount) >= 35, 'partsCount=' + assemblyReport.partsCount)
    assert.ok(Number(assemblyReport.solidCount) >= 25, 'solidCount=' + assemblyReport.solidCount)
    assert.ok(Number(assemblyReport.totalVolumeMm3) > 0, 'totalVolumeMm3=' + assemblyReport.totalVolumeMm3)
    assert.equal((assemblyReport.plates || []).length, 8, '报告板件数=' + (assemblyReport.plates || []).length)
    for (const plate of assemblyReport.plates || []) {
      assert.ok(Number(plate.solidCount) >= 1, '板 ' + plate.id + ' solidCount=' + plate.solidCount)
      assert.ok(Number(plate.volumeMm3) > 0, '板 ' + plate.id + ' volumeMm3=' + plate.volumeMm3)
    }
    // 装配 bbox 是含标准件凸出（水嘴/吊环）的包络，不应小于模架外形，也不应大出两倍
    const bbox = assemblyReport.bbox && typeof assemblyReport.bbox === 'object' ? assemblyReport.bbox : {}
    const envelope = [
      ['xMm', Number(layout.widthMm)],
      ['yMm', Number(layout.lengthMm)],
      ['zMm', Number(layout.heightMm)],
    ]
    for (const [key, expected] of envelope) {
      const actual = Number(bbox[key])
      assert.ok(Number.isFinite(actual) && actual >= expected * 0.9, '装配 bbox.' + key + '=' + bbox[key] + ' 小于模架外形 ' + expected + '（bbox 语义应为装配包络）')
      assert.ok(actual <= expected * 2, '装配 bbox.' + key + '=' + bbox[key] + ' 超过模架外形 ' + expected + ' 的两倍')
    }

    // 板件特征计数必须与加工计划一致（图纸/验证都依赖这组数字）
    const plateIds = (Array.isArray(layout.plates) ? layout.plates : []).map((item) => item.id)
    const summed = { holes: 0, pockets: 0, counterbores: 0 }
    for (const plateId of plateIds) {
      const features = plateFeatures[plateId]
      assert.ok(features && typeof features === 'object', '报告缺少板件特征：' + plateId)
      summed.holes += Number(features.holes) || 0
      summed.pockets += Number(features.pockets) || 0
      summed.counterbores += Number(features.counterbores) || 0
    }
    assert.equal(summed.holes, Number(planStats.holes), '板件孔数合计 ' + summed.holes + ' ≠ plan.stats.holes ' + planStats.holes)
    assert.equal(summed.pockets, Number(planStats.pockets), '板件沉台合计 ' + summed.pockets + ' ≠ plan.stats.pockets ' + planStats.pockets)
    assert.equal(summed.counterbores, Number(planStats.counterbores), '板件沉头合计 ' + summed.counterbores + ' ≠ plan.stats.counterbores ' + planStats.counterbores)
    const machining = assemblyReport.machining && typeof assemblyReport.machining === 'object' ? assemblyReport.machining : {}
    assert.equal(Number(machining.coolingBores), Number(planStats.coolingBores), '报告水路钻孔数与 plan 不一致')
    assert.equal(Number(machining.gates), Number(planStats.gates), '报告浇口数与 plan 不一致')
    assert.ok(Number(machining.runnerLengthMm) > 0, '报告缺少分流道长度')
    assert.ok(machining.sprue && Number.isFinite(Number(machining.sprue.partingZmm)) && Number(machining.sprue.bigRadiusMm) > 0, '报告缺少主流道几何')

    // 干涉/间隙：>=30 对检查，预期接触 0–0.1 mm，非预期重叠必须为 0
    const interference = assemblyReport.interference && typeof assemblyReport.interference === 'object' ? assemblyReport.interference : null
    assert.ok(interference, '装配报告缺少 interference')
    assert.ok(Number(interference.checkedPairs) >= 30, '干涉检查对数=' + interference.checkedPairs)
    assert.ok(Array.isArray(interference.unexpected), 'interference.unexpected 不是数组')
    assert.equal(interference.unexpected.length, 0, '存在非预期干涉：' + JSON.stringify(interference.unexpected.slice(0, 3)))
    assert.ok(Array.isArray(interference.expectedContacts) && interference.expectedContacts.length >= 15, 'expectedContacts=' + (interference.expectedContacts || []).length)
    for (const contact of interference.expectedContacts || []) {
      assert.ok(contact && contact.a && contact.b, 'expectedContacts 缺少零件对')
      const distance = Number(contact.minDistMm)
      assert.ok(Number.isFinite(distance), 'expectedContacts.minDistMm 非法：' + JSON.stringify(contact))
      assert.ok(distance >= -0.02 && distance <= 0.12, 'expectedContact ' + contact.a + '/' + contact.b + ' minDist=' + distance + ' 超出 0–0.1 mm 配合区间')
    }
    assert.ok(String(interference.summary || '').length > 0, 'interference.summary 为空')
    assert.ok(Array.isArray(assemblyReport.warnings), 'assembly-report.warnings 不是数组')

    metrics.partsCount = assemblyReport.partsCount
    metrics.solidCount = assemblyReport.solidCount
    metrics.totalVolumeMm3 = Math.round(Number(assemblyReport.totalVolumeMm3))
    metrics.interferencePairs = interference.checkedPairs
    metrics.expectedContacts = interference.expectedContacts.length
    metrics.unexpectedInterference = interference.unexpected.length
    return '零件 ' + assemblyReport.partsCount + ' / solid ' + assemblyReport.solidCount + ' · 体积 ' + round(Number(assemblyReport.totalVolumeMm3) / 1000, 1) + ' cm³ · 干涉 ' +
      interference.checkedPairs + ' 对（预期 ' + interference.expectedContacts.length + ' / 非预期 ' + interference.unexpected.length + '）'
  })

  await check('4 · XCAF 装配 STEP（中文命名 / COLOUR_RGB / 重导入 ≥25 solid）+ HLR 等轴测', () => {
    assert.ok(stepFile && fs.existsSync(stepFile), '模具装配.step 缺失：' + stepFile)
    const stepStat = fs.statSync(stepFile)
    assert.ok(stepStat.size > 100 * 1024, '装配 STEP 过小：' + formatBytes(stepStat.size))
    const stepText = fs.readFileSync(stepFile, 'utf8')
    assert.ok(stepText.startsWith('ISO-10303-21'), 'STEP 文件头非法')
    const colourCount = (stepText.match(/COLOUR_RGB/g) || []).length
    assert.ok(colourCount >= 3, 'COLOUR_RGB 数量=' + colourCount)
    assert.match(stepText, /[\u4e00-\u9fa5]{2,}/, 'STEP 文本没有中文组件名')
    assert.match(stepText, /iuniva/, 'STEP 缺少根组件名 iuniva')
    assert.match(stepText, /PRODUCT\(/, 'STEP 缺少 PRODUCT 实体')

    const assemblyStats = inspectStepFiles([{ id: 'assembly', path: stepFile }]).get('assembly')
    assert.ok(Number(assemblyStats.solids) >= 25, '装配 STEP 重导入 solid 数=' + assemblyStats.solids + '（要求 ≥25）')
    assert.ok(Number(assemblyStats.volume) > 0, '装配 STEP 总体积=' + assemblyStats.volume)
    assert.ok(Number(assemblyStats.faces.cylinder) >= 30, '装配 STEP 圆柱面数=' + assemblyStats.faces.cylinder)

    // A/B 板是孔系最密集的板，用 OCP 面类型统计验证孔确实切进了实体
    const cavityPlateEntry = platePart('cavity-plate')
    const corePlateEntry = platePart('core-plate')
    assert.ok(cavityPlateEntry && corePlateEntry, 'parts-manifest 缺少 A/B 板')
    const cavityPlateFile = resolvePartPath(threeDir, partsDir, cavityPlateEntry.file)
    const corePlateFile = resolvePartPath(threeDir, partsDir, corePlateEntry.file)
    assert.ok(cavityPlateFile && corePlateFile, 'A/B 板逐件 STEP 缺失')
    const plateStats = inspectStepFiles([
      { id: 'cavity-plate', path: cavityPlateFile },
      { id: 'core-plate', path: corePlateFile },
    ])
    const cylinderExpect = {
      'cavity-plate': Number((plateFeatures['cavity-plate'] || {}).holes) || 0,
      'core-plate': Number((plateFeatures['core-plate'] || {}).holes) || 0,
    }
    for (const plateId of ['cavity-plate', 'core-plate']) {
      const stats = plateStats.get(plateId)
      assert.ok(Number(stats.faces.cylinder) >= cylinderExpect[plateId], plateId + ' 圆柱面 ' + stats.faces.cylinder + ' < 孔数 ' + cylinderExpect[plateId])
      assert.ok(Number(stats.faces.cylinder) >= 4, plateId + ' 圆柱面过少：' + stats.faces.cylinder)
    }

    // 等轴测 SVG 必须是真实 HLR 投影（线数远多于示意盒体的十几条线）
    const isometricFile = artifactFile(report, '3d-svg', path.join(threeDir, '等轴测图.svg'))
    assert.ok(isometricFile && fs.existsSync(isometricFile), '3d/等轴测图.svg 缺失')
    const isometricSvg = fs.readFileSync(isometricFile, 'utf8')
    assertSafeSvg(isometricSvg, '等轴测 SVG')
    const primitiveCount = svgPrimitiveCount(isometricSvg)
    assert.ok(primitiveCount >= 100, '等轴测 SVG 线数=' + primitiveCount + ' 过少，疑似凸包/示意投影而非 HLR')

    metrics.stepBytes = formatBytes(stepStat.size)
    metrics.stepSolids = assemblyStats.solids
    metrics.stepCylinders = assemblyStats.faces.cylinder
    metrics.abCylinders = plateStats.get('cavity-plate').faces.cylinder + '/' + plateStats.get('core-plate').faces.cylinder
    metrics.hlrPrimitives = primitiveCount
    return 'STEP ' + formatBytes(stepStat.size) + ' · 重导入 ' + assemblyStats.solids + ' solid / ' + assemblyStats.faces.cylinder +
      ' 圆柱面 · A/B 孔面 ' + metrics.abCylinders + ' · HLR ' + primitiveCount + ' 线'
  })

  await check('5 · 逐件 STEP（cavity/core/A/B/product 体积与含收缩尺寸）', () => {
    assert.ok(manifest, 'parts-manifest.json 缺失')
    assert.equal(manifest.schema, 'planb-mold/parts/v1')
    assert.ok(manifestParts.length >= 35, 'parts-manifest 零件数=' + manifestParts.length)
    const missing = []
    for (const part of manifestParts) {
      const file = resolvePartPath(threeDir, partsDir, part.file)
      if (!file) missing.push(String(part.id || '?'))
    }
    assert.equal(missing.length, 0, '缺少逐件 STEP：' + missing.slice(0, 6).join('、') + (missing.length > 6 ? ' 等 ' + missing.length + ' 个' : ''))
    assert.ok(manifestParts.some((item) => String(item.standard) === 'true' || item.standard === true), 'parts-manifest 未标记标准件')

    const cavityEntry = insertPart('cavity')
    const coreEntry = insertPart('core')
    assert.ok(cavityEntry && coreEntry, 'parts-manifest 缺少型腔/型芯镶件')
    assert.ok(productPart, 'parts-manifest 缺少产品零件')
    const cavityDesign = (design.inserts || []).find((item) => item.kind === 'cavity')
    const coreDesign = (design.inserts || []).find((item) => item.kind === 'core')
    assert.ok(cavityDesign && coreDesign, 'design.inserts 缺少 cavity/core')

    const cavityPlateEntry = platePart('cavity-plate')
    const corePlateEntry = platePart('core-plate')
    const inspectList = [
      { id: 'cavity', path: resolvePartPath(threeDir, partsDir, cavityEntry.file) },
      { id: 'core', path: resolvePartPath(threeDir, partsDir, coreEntry.file) },
      { id: 'product', path: resolvePartPath(threeDir, partsDir, productPart.file) },
      { id: 'cavity-plate', path: resolvePartPath(threeDir, partsDir, cavityPlateEntry.file) },
      { id: 'core-plate', path: resolvePartPath(threeDir, partsDir, corePlateEntry.file) },
    ]
    const stats = inspectStepFiles(inspectList)
    const blankVolume = (insert) => Number(insert.size.xMm) * Number(insert.size.yMm) * Number(insert.size.zMm)
    const cavityStats = stats.get('cavity')
    const coreStats = stats.get('core')
    assert.ok(Number(cavityStats.solids) >= 1 && Number(cavityStats.volume) > 0, '型腔镶件 STEP 无实体')
    assert.ok(Number(coreStats.solids) >= 1 && Number(coreStats.volume) > 0, '型芯镶件 STEP 无实体')
    assert.ok(Number(cavityStats.volume) < blankVolume(cavityDesign) * 0.999, '型腔镶件体积 ' + round(Number(cavityStats.volume) / 1000, 1) + ' cm³ 未小于毛坯 ' + round(blankVolume(cavityDesign) / 1000, 1) + ' cm³')
    assert.ok(Number(coreStats.volume) < blankVolume(coreDesign) * 0.999, '型芯镶件体积 ' + round(Number(coreStats.volume) / 1000, 1) + ' cm³ 未小于毛坯 ' + round(blankVolume(coreDesign) / 1000, 1) + ' cm³')
    assert.ok(Number(cavityStats.volume) > blankVolume(cavityDesign) * 0.05, '型腔镶件体积异常小：' + cavityStats.volume)
    assert.ok(Number(coreStats.volume) > blankVolume(coreDesign) * 0.05, '型芯镶件体积异常小：' + coreStats.volume)

    // 产品按 cavity.scaleFactor 放大后再导出，bbox 应等于含收缩尺寸
    const scaleFactor = Number(design.cavity && design.cavity.scaleFactor) || 1
    assert.ok(scaleFactor > 1, 'cavity.scaleFactor=' + scaleFactor + ' 不是含收缩的放大系数')
    const expectedDims = [design.product.lengthMm, design.product.widthMm, design.product.heightMm].map((value) => Number(value)).sort((a, b) => a - b)
    const actualDims = (stats.get('product').bbox || []).map((value) => Number(value)).sort((a, b) => a - b)
    for (let index = 0; index < 3; index += 1) {
      const tolerance = Math.max(0.6, expectedDims[index] * 0.02)
      assert.ok(Math.abs(actualDims[index] - expectedDims[index]) <= tolerance, '产品 STEP 尺寸 ' + actualDims.map((value) => round(value)).join('×') + ' 与含收缩设计尺寸 ' + expectedDims.map((value) => round(value)).join('×') + ' 不符')
    }
    const rawBbox = analysis.product && analysis.product.bboxMm ? analysis.product.bboxMm : {}
    assert.ok(Math.abs(Number(design.product.lengthMm) - Number(rawBbox.x || 0) * scaleFactor) < 0.3, 'design.product.lengthMm 未按 scaleFactor 放大')
    assert.ok(Math.abs(Number(design.product.widthMm) - Number(rawBbox.y || 0) * scaleFactor) < 0.3, 'design.product.widthMm 未按 scaleFactor 放大')

    // A/B 板是真实切除后的实体，体积必须小于毛坯
    for (const plateId of ['cavity-plate', 'core-plate']) {
      const designPlate = designPlates.find((item) => item.id === plateId)
      const plateStats = stats.get(plateId)
      const blank = Number(designPlate.wMm) * Number(designPlate.lMm) * Number(designPlate.thicknessMm)
      assert.ok(Number(plateStats.volume) > 0 && Number(plateStats.volume) < blank * 0.999, plateId + ' 体积 ' + plateStats.volume + ' ≥ 毛坯 ' + blank)
      assert.ok(Number(plateStats.faces.cylinder) >= 4, plateId + ' 圆柱孔面过少：' + plateStats.faces.cylinder)
    }
    metrics.insertVolumesCm3 = round(Number(cavityStats.volume) / 1000, 1) + ' / ' + round(Number(coreStats.volume) / 1000, 1)
    metrics.productBbox = actualDims.map((value) => round(value)).join('×')
    metrics.scaleFactor = scaleFactor
    return '镶件 ' + metrics.insertVolumesCm3 + ' cm³（毛坯 ' + round(blankVolume(cavityDesign) / 1000, 1) + ' / ' + round(blankVolume(coreDesign) / 1000, 1) + '）· 产品 bbox ' + metrics.productBbox + ' mm（含收缩）'
  })

  await check('6 · 5 张加工图（DXF DIMENSION≥20 / 图层 / SVG 无脚本 / PDF 页幅 / PNG）', () => {
    const sheets = Array.isArray(report.drawings) ? report.drawings : []
    assert.equal(sheets.length, 5, 'drawings=' + sheets.length)
    const ids = sheets.map((sheet) => String(sheet.id || ''))
    for (const expected of checkIds) assert.ok(ids.includes(expected), '缺少图纸 ' + expected + '（实际 ' + ids.join(',') + '）')
    assert.ok(manufacturing.drawings && typeof manufacturing.drawings === 'object', 'report.manufacturing.drawings 缺失')
    assert.equal(manufacturing.drawings.schema, 'planb-mold/drawings-report/v1')
    const drawingsTimings = manufacturing.drawings.timings && typeof manufacturing.drawings.timings === 'object' ? manufacturing.drawings.timings : {}
    const drawingsTotalMs = Number(drawingsTimings.totalMs)
    assert.ok(Number.isFinite(drawingsTotalMs) && drawingsTotalMs > 0, '图纸报告 timings.totalMs 缺失')
    assert.ok(drawingsTotalMs <= 180000, '加工图 timings.totalMs=' + drawingsTotalMs + ' 超过 180 s 预算')
    metrics.drawingsSeconds = (drawingsTotalMs / 1000).toFixed(1)

    const dxfFiles = []
    const pdfFiles = []
    const pngFiles = []
    const svgFiles = []
    for (const sheet of sheets) {
      const dxf = resolveSheetFile(folder, sheet.dxf)
      const svg = resolveSheetFile(folder, sheet.svg)
      const pdf = resolveSheetFile(folder, sheet.pdf)
      const png = resolveSheetFile(folder, sheet.png)
      assert.ok(dxf && fs.existsSync(dxf), sheet.id + ' DXF 缺失')
      assert.ok(fs.statSync(dxf).size > 5000, sheet.id + ' DXF 过小：' + fs.statSync(dxf).size)
      assert.ok(svg && fs.existsSync(svg), sheet.id + ' SVG 缺失')
      const svgText = fs.readFileSync(svg, 'utf8')
      assertSafeSvg(svgText, sheet.id + ' SVG')
      assert.ok(!/on(?:load|error|click)\s*=/i.test(svgText), sheet.id + ' SVG 含内联事件')
      assert.ok((svgText.match(/<text\b/gi) || []).length >= 3, sheet.id + ' SVG 中文文字过少')
      assert.ok(pdf && fs.existsSync(pdf), sheet.id + ' PDF 缺失')
      assert.equal(fs.readFileSync(pdf).subarray(0, 4).toString('ascii'), '%PDF', sheet.id + ' PDF 文件头非法')
      assert.ok(png && fs.existsSync(png), sheet.id + ' PNG 缺失')
      assert.ok(fs.statSync(png).size > 1000, sheet.id + ' PNG 过小')
      assert.ok(['A1', 'A2', 'A3'].includes(String(sheet.sheetSize)), sheet.id + ' sheetSize=' + sheet.sheetSize)
      assert.ok(Number(sheet.dimCount) >= 4, sheet.id + ' report.dimCount=' + sheet.dimCount)
      dxfFiles.push({ id: sheet.id, path: dxf })
      pdfFiles.push({ id: sheet.id, path: pdf })
      pngFiles.push({ id: sheet.id, path: png })
      svgFiles.push({ id: sheet.id, path: svg })
    }
    assert.equal(dxfFiles.length, 5)
    assert.equal(pngFiles.length, 5)
    assert.equal(svgFiles.length, 5)

    // DXF：ezdxf 可读、R2010、$INSUNITS=4、DIMENSION 实体 ≥20、图层齐全
    const dxfResult = pythonEval(DXF_STATS_CODE, [JSON.stringify(dxfFiles)], 180000)
    const dxfStats = parseMarker(dxfResult.stdout, 'DXF_STATS ')
    assert.ok(Array.isArray(dxfStats), 'ezdxf 读取失败：' + String(dxfResult.stderr || '').slice(-500))
    let totalDimensions = 0
    let totalEntities = 0
    let reportedDimensions = 0
    const globalLayers = new Set()
    for (const stats of dxfStats) {
      assert.equal(stats.ok, true, stats.id + ' DXF 读取失败：' + stats.error)
      assert.equal(String(stats.dxfversion), 'AC1024', stats.id + ' 不是 R2010 DXF（' + stats.dxfversion + '）')
      assert.equal(Number(stats.insunits), 4, stats.id + ' $INSUNITS=' + stats.insunits + '（应为 4=mm）')
      assert.ok(Number(stats.dimensions) >= 4, stats.id + ' DIMENSION 实体=' + stats.dimensions + '（要求 ≥4）')
      totalDimensions += Number(stats.dimensions)
      totalEntities += Number(stats.entities)
      const layers = new Set(stats.layers || [])
      for (const layer of layers) globalLayers.add(layer)
      for (const required of ['FRAME', 'TITLE', 'OUTLINE', 'DIM']) {
        assert.ok(layers.has(required), stats.id + ' 缺少图层 ' + required)
      }
      const sheet = sheets.find((item) => item.id === stats.id)
      reportedDimensions += Number(sheet.dimCount) || 0
      const reportedEntities = Number(sheet.entityCount) || 0
      assert.ok(reportedEntities > 0, stats.id + ' report.entityCount 缺失')
      assert.ok(Math.abs(reportedEntities - Number(stats.entities)) <= Math.max(5, Number(stats.entities) * 0.05), stats.id + ' report.entityCount=' + reportedEntities + ' 与 ezdxf=' + stats.entities + ' 差异过大')
    }
    assert.ok(totalDimensions >= 20, '全模 DIMENSION 实体=' + totalDimensions + '（要求 ≥20）')
    assert.equal(reportedDimensions, totalDimensions, 'report.dimCount 合计 ' + reportedDimensions + ' 与 DXF 实际 ' + totalDimensions + ' 不一致')
    for (const layer of requiredGlobalLayers) assert.ok(globalLayers.has(layer), '全部图纸缺少图层 ' + layer)

    // PDF：页幅必须等于图幅 A1/A2/A3
    const pdfResult = pythonEval(PDF_STATS_CODE, [JSON.stringify(pdfFiles)], 180000)
    const pdfStats = parseMarker(pdfResult.stdout, 'PDF_STATS ')
    assert.ok(Array.isArray(pdfStats), 'PDF 检查失败：' + String(pdfResult.stderr || '').slice(-500))
    const pdfSizes = []
    for (const stats of pdfStats) {
      assert.equal(stats.ok, true, stats.id + ' PDF 读取失败：' + stats.error)
      assert.ok(Number(stats.pages) >= 1, stats.id + ' PDF 无页面')
      const sheet = sheets.find((item) => item.id === stats.id)
      const expected = sheetSizeMm[String(sheet.sheetSize)] || sheetSizeMm.A3
      const actualSorted = [Number(stats.widthMm), Number(stats.heightMm)].sort((a, b) => a - b)
      const expectedSorted = expected.slice().sort((a, b) => a - b)
      assert.ok(Math.abs(actualSorted[0] - expectedSorted[0]) <= 3 && Math.abs(actualSorted[1] - expectedSorted[1]) <= 3, sheet.id + ' PDF 页幅 ' + actualSorted.map((value) => round(value)).join('×') + ' mm 与 ' + sheet.sheetSize + ' ' + expected.join('×') + ' mm 不符')
      assert.ok(Number(sheet.widthMm) > 0 && Number(sheet.heightMm) > 0, sheet.id + ' 图幅尺寸缺失')
      pdfSizes.push(sheet.sheetSize + ' ' + round(Number(stats.widthMm)) + '×' + round(Number(stats.heightMm)))
    }

    metrics.drawings = sheets.length
    metrics.dimensions = totalDimensions
    metrics.drawingsEntities = totalEntities
    metrics.pdfSizes = pdfSizes.join(' / ')
    return '5 张 · DIMENSION ' + totalDimensions + ' 个 · 实体 ' + totalEntities + ' · PDF ' + pdfSizes.join(' / ')
  })

  await check('6b · 加工图排版审计（P0 warning）：互压/压线/越界/字号', () => {
    // P1 验收：容器文本不越界（长文本 0 越界）；其余规则仍按 warning 记录
    return auditDrawingFolder(python, [path.join(folder, 'drawings')],
      { requireZero: ['outside-frame'], requireZeroErrors: ['text-overlap', 'text-line'] })
  })

  await check('6d · P2 标注求解：尺寸文字/视图标题/引线标签重排', () => {
    const sheets = (manufacturing.drawings || {}).sheets || []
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

  await check('6f · P3 SVG/DXF/PDF 文本 bbox DIFF：0 差异', async () => {
    const script = path.resolve(here, '../../../planb-cadquery/benchmark/scripts/layout_output_diff.py')
    assert.ok(fs.existsSync(script), '缺少 DIFF 脚本 ' + script)
    const rerun = await tools.mold_2d_drawings.run(
      { scheme: 'mold/verify-l3/模具方案.mold', formats: ['dxf', 'svg', 'pdf'] }, runCtx)
    assert.equal(rerun.ok, true, '重出 PDF 失败：' + (rerun.error || ''))
    const outputs = (rerun.deliverables || []).map((item) => item.path)
    assert.equal(outputs.length, new Set(outputs).size, '重绘重复登记同一文件')
    assert.ok(outputs.length && outputs.every((file) => fs.statSync(file).size > 0), '重绘文件为空或不存在')
    for (const extension of ['.dxf', '.svg', '.pdf']) {
      assert.ok(outputs.some((file) => file.endsWith(extension)), '重绘未返回 ' + extension)
    }
    assert.match(rerun.output, /加工级/, '重绘意外降级到示意图纸')
    const result = spawnSync(python, [script, path.join(folder, 'drawings'), '--json'], { encoding: 'utf8', timeout: 120000 })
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

  await check('6c · P1 排版容器：保留区 0 重叠、容器 0 裁切', () => {
    const drawings = manufacturing.drawings || {}
    const checks = drawings.checks || {}
    assert.equal(checks.layoutOk, true, 'manufacturing.drawings.checks.layoutOk')
    assert.equal(Number(checks.layoutReservedOverlaps), 0,
      '保留区重叠应为 0，实际 ' + checks.layoutReservedOverlaps + '（见 report warnings）')
    assert.equal(Number(checks.layoutClipped), 0, '容器裁切应为 0，实际 ' + checks.layoutClipped)
    const sheets = Array.isArray(drawings.sheets) ? drawings.sheets : []
    assert.equal(sheets.length, 5, '排版诊断图纸数=' + sheets.length)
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

  await check('6e · 图纸确定性：同输入两次出图 SVG/DXF 字节一致', async () => {
    const dir = path.join(folder, 'drawings')
    const snapshot = () => {
      const hashes = {}
      for (const name of fs.readdirSync(dir).sort()) {
        if (!/\.(svg|dxf)$/i.test(name)) continue
        hashes[name] = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, name))).digest('hex')
      }
      return hashes
    }
    const rerunA = await tools.mold_2d_drawings.run({ scheme: 'mold/verify-l3/模具方案.mold' }, runCtx)
    assert.equal(rerunA.ok, true, '重出图纸失败：' + (rerunA.error || ''))
    const before = snapshot()
    const rerunB = await tools.mold_2d_drawings.run({ scheme: 'mold/verify-l3/模具方案.mold' }, runCtx)
    assert.equal(rerunB.ok, true, '重出图纸失败：' + (rerunB.error || ''))
    const after = snapshot()
    const changed = Object.keys(before).filter((name) => before[name] !== after[name])
    assert.deepEqual(changed, [], '以下图纸两次输出不一致：' + changed.join('、'))
    return Object.keys(after).length + ' 个 SVG/DXF 字节一致'
  })

  await check('7 · .mold 加工级预览（三角形 10k–200k / <2 MB / 图纸 5 / manufacturing 摘要）', () => {
    assert.ok(scene, '.mold 缺失')
    assert.equal(scene.schema, 'planb-mold/scene/v1')
    assert.equal(scene.detail, 'machining')
    const parts = Array.isArray(scene.parts) ? scene.parts : []
    assert.ok(parts.length >= 10, '.mold 预览零件数=' + parts.length)
    const manifest = readJson(path.join(folder, '3d', 'parts-manifest.json'))
    assert.deepEqual(parts.map((part) => part.id).sort(), manifest.parts.map((part) => part.id).sort(),
      '加工级预览未覆盖逐件 STEP 清单')
    const categories = new Set(parts.map((part) => String(part.category || '')))
    for (const category of ['plate', 'insert']) assert.ok(categories.has(category), '.mold 预览缺少 ' + category + ' 类别')
    const triangles = parts.reduce((sum, part) => sum + Math.floor((Number(part.mesh && part.mesh.indexCount) || 0) / 3), 0)
    assert.ok(triangles >= 10000, '预览三角形=' + triangles + '（要求 ≥10000）')
    assert.ok(triangles <= 200000, '预览三角形=' + triangles + '（要求 ≤200000）')
    const sceneBytes = fs.statSync(sceneFile).size
    assert.ok(sceneBytes < 2 * 1024 * 1024, '.mold 体积=' + formatBytes(sceneBytes) + '（要求 <2 MB）')
    const drawings = Array.isArray(scene.drawings) ? scene.drawings : []
    assert.equal(drawings.length, 5, '.mold 内联图纸数=' + drawings.length)
    for (const drawing of drawings) assertSafeSvg(drawing.svg, '.mold 图纸 ' + drawing.id)

    const summary = scene.manufacturing && typeof scene.manufacturing === 'object' ? scene.manufacturing : null
    assert.ok(summary, '.mold 缺少 manufacturing 摘要')
    assert.ok(Number(summary.partsCount) >= 35, '.mold manufacturing.partsCount=' + summary.partsCount)
    assert.ok(Number(summary.interferencePairs) >= 30, '.mold manufacturing.interferencePairs=' + summary.interferencePairs)
    assert.ok(String(summary.summary || '').length > 0, '.mold manufacturing.summary 为空')
    assert.equal(Number(summary.unexpectedInterference), 0, '.mold manufacturing.unexpectedInterference=' + summary.unexpectedInterference)

    metrics.sceneBytes = formatBytes(sceneBytes)
    metrics.sceneTriangles = triangles
    metrics.sceneParts = parts.length
    metrics.sceneDrawings = drawings.length
    return formatBytes(sceneBytes) + ' · 三角形 ' + triangles + ' · 零件 ' + parts.length + ' · 图纸 ' + drawings.length
  })

  await check('8 · 确定性（重复 mold_3d_build 两次，统计一致 ±0.5%）', async () => {
    const snapshot = () => {
      const current = readJsonSafe(reportFile)
      const assembly = current && current.manufacturing && current.manufacturing.assembly ? current.manufacturing.assembly : null
      assert.ok(assembly, '重跑后缺少装配报告')
      const planPath = resolveWorkspaceRel(current.manufacturing.machiningPlan) || planFile
      const currentPlan = readJsonSafe(planPath)
      assert.ok(currentPlan, '重跑后缺少加工计划')
      const featureSum = { holes: 0, pockets: 0, counterbores: 0 }
      for (const plate of Object.values(assembly.machining && assembly.machining.plateFeatures ? assembly.machining.plateFeatures : {})) {
        featureSum.holes += Number(plate.holes) || 0
        featureSum.pockets += Number(plate.pockets) || 0
        featureSum.counterbores += Number(plate.counterbores) || 0
      }
      assert.ok(Number(assembly.timings && assembly.timings.totalMs) <= 240000, '重跑 3D timings.totalMs=' + (assembly.timings && assembly.timings.totalMs) + ' 超过 240 s')
      return {
        partsCount: Number(assembly.partsCount),
        solidCount: Number(assembly.solidCount),
        totalVolumeMm3: Number(assembly.totalVolumeMm3),
        featureSum,
        planStats: currentPlan.stats,
        timings: assembly.timings,
      }
    }
    const firstRun = await tools.mold_3d_build.run({ scheme: schemeRel, detail: 'machining' }, runCtx)
    assert.equal(firstRun.ok, true, '第一次重建失败：' + firstRun.error)
    const first = snapshot()
    const secondRun = await tools.mold_3d_build.run({ scheme: schemeRel, detail: 'machining' }, runCtx)
    assert.equal(secondRun.ok, true, '第二次重建失败：' + secondRun.error)
    const second = snapshot()
    assert.equal(first.partsCount, second.partsCount, 'partsCount 不一致：' + first.partsCount + ' / ' + second.partsCount)
    assert.equal(first.solidCount, second.solidCount, 'solidCount 不一致：' + first.solidCount + ' / ' + second.solidCount)
    assert.ok(relativeDiff(first.totalVolumeMm3, second.totalVolumeMm3) <= 0.005, '总体积差异超过 ±0.5%：' + first.totalVolumeMm3 + ' / ' + second.totalVolumeMm3)
    assert.deepEqual(first.featureSum, second.featureSum, '板件特征计数不一致：' + JSON.stringify(first.featureSum) + ' / ' + JSON.stringify(second.featureSum))
    assert.deepEqual(first.planStats, second.planStats, '加工计划 stats 不一致：' + JSON.stringify(first.planStats) + ' / ' + JSON.stringify(second.planStats))
    metrics.rebuildSeconds = [round(Number(first.timings && first.timings.totalMs) / 1000, 1), round(Number(second.timings && second.timings.totalMs) / 1000, 1)].join(' / ')
    metrics.rebuildDeltaPct = round(relativeDiff(first.totalVolumeMm3, second.totalVolumeMm3) * 100, 3)
    return '两轮 ' + metrics.rebuildSeconds + ' s · parts ' + first.partsCount + ' · solid ' + first.solidCount +
      ' · 体积差 ' + metrics.rebuildDeltaPct + '% · 特征 ' + JSON.stringify(first.featureSum)
  })

  await check('9 · 降级（detail=schematic 走 L1 / Python 失败返回结构化错误不崩溃）', async () => {
    // schematic：仍走 L1 盒体示意装配与 JS 参数化图纸
    const schematicResult = await tools.mold_scheme_generate.run({
      path: 'fixtures/product-plate.step',
      name: schematicName,
      material: 'ABS',
      detail: 'schematic',
      quantity: 50000,
      region: 'shenzhen',
      overwrite: true,
    }, runCtx)
    assert.equal(schematicResult.ok, true, schematicResult.error)
    assert.match(String(schematicResult.output || ''), /示意级/)
    const schematicFolder = path.join(workspace, 'mold', schematicName)
    const schematicReport = readJsonSafe(path.join(schematicFolder, 'report.json'))
    assert.ok(schematicReport, 'schematic report.json 缺失')
    assert.equal(schematicReport.detail, 'schematic')
    assert.equal((schematicReport.drawings || []).length, 5, 'schematic 图纸数=' + (schematicReport.drawings || []).length)
    assert.ok(fs.existsSync(path.join(schematicFolder, '3d', '模具装配.step')), 'schematic 装配 STEP 缺失')
    const schematicScene = readJsonSafe(path.join(schematicFolder, '模具方案.mold'))
    assert.ok(schematicScene, 'schematic .mold 缺失')
    assert.equal(schematicScene.detail, 'schematic')
    for (const sheet of schematicReport.drawings) {
      const svg = resolveSheetFile(schematicFolder, sheet.svg)
      assert.ok(svg && fs.existsSync(svg), 'schematic 图纸 SVG 缺失：' + sheet.id)
      assertSafeSvg(fs.readFileSync(svg, 'utf8'), 'schematic ' + sheet.id)
    }

    // L3 环境失败：导出器必须返回 ok:false 而不是抛异常
    const noDesign = await exporters.build3dAssembly({ detail: 'machining' })
    assert.equal(noDesign.ok, false, '缺少 design 时 build3dAssembly 应返回 ok:false')
    assert.match(String(noDesign.error), /设计方案/)
    assert.ok(Array.isArray(noDesign.warnings))

    const badOutDir = await exporters.build3dAssembly({
      detail: 'machining',
      design,
      analysis,
      name: 'degraded',
      outDir: '/proc/planb-injection-mold-l3-no-write/3d',
      workDir: folder,
      pythonPath: python,
      timeoutMs: 60000,
      logger: logger(),
    })
    assert.equal(badOutDir.ok, false, '不可写输出目录时 build3dAssembly 应返回 ok:false')
    assert.match(String(badOutDir.error), /[\u4e00-\u9fa5]/)

    // Python 子进程无结果（模拟依赖缺失/崩溃）：桥接层返回结构化失败，不抛异常
    const brokenHelper = path.join(outRoot, 'python-missing-dependency.py')
    fs.writeFileSync(brokenHelper, 'import sys\nsys.exit(2)\n', 'utf8')
    const bridge = await pythonBridge.runPythonHelper({ helperPath: brokenHelper, request: {}, pythonPath: python, timeoutMs: 30000 })
    assert.equal(bridge.ok, false, 'Python 进程退出码 2 时 runPythonHelper 应返回 ok:false')
    assert.equal(bridge.payload, null, 'Python 进程退出码 2 时 payload 应为 null')
    assert.match(String(bridge.error || ''), /几何计算依赖缺失|几何计算/, '桥接失败应给出可执行的业务提示')
    assert.doesNotMatch(String(bridge.error || ''), /Python|Traceback|stderr/i, '桥接错误不应暴露实现细节')

    // 加工图编排：输出目录不可写时返回 ok:false + 中文错误，不抛异常
    const drawingsModule = await loadHostModule('manufacturing-drawings')
    assert.equal(typeof drawingsModule.buildManufacturingDrawings, 'function', 'manufacturing-drawings.js 未导出 buildManufacturingDrawings')
    const blockedOutDir = path.join(outRoot, 'drawings-outdir-is-a-file')
    fs.writeFileSync(blockedOutDir, 'not a directory', 'utf8')
    const blockedDrawings = await drawingsModule.buildManufacturingDrawings({
      name: 'degraded-drawings',
      design,
      analysis,
      options: report.options || {},
      machiningPlanPath: planFile,
      partsDir,
      assemblyStepPath: '',
      outDir: blockedOutDir,
      pythonPath: python,
      timeoutMs: 60000,
      logger: logger(),
    })
    assert.equal(blockedDrawings.ok, false, '输出目录不可写时 buildManufacturingDrawings 应返回 ok:false')
    assert.match(String(blockedDrawings.error), /[\u4e00-\u9fa5]/)

    // 加工计划缺失时允许回退到设计参数推导，但必须给出降级警告而不是崩溃
    const degraded = await drawingsModule.buildManufacturingDrawings({
      name: 'degraded-drawings-plan',
      design,
      analysis,
      options: report.options || {},
      machiningPlanPath: path.join(outRoot, 'not-exist-machining-plan.json'),
      partsDir,
      assemblyStepPath: '',
      outDir: path.join(outRoot, 'degraded-drawings-plan'),
      pythonPath: python,
      timeoutMs: 120000,
      logger: logger(),
    })
    assert.equal(typeof degraded.ok, 'boolean', 'buildManufacturingDrawings 必须返回结构化结果')
    if (degraded.ok === true) {
      assert.ok((degraded.warnings || []).length > 0, '加工计划缺失而仍出图时必须有降级警告')
    } else {
      assert.match(String(degraded.error), /[\u4e00-\u9fa5]/)
    }

    return 'schematic 5 图纸 / 缺 design、不可写目录、Python 退出码 2、缺加工计划均返回结构化结果（不抛异常）'
  })

  finish()
}

main().catch((error) => {
  console.error('验收异常终止：' + (error && error.stack ? error.stack : error))
  if (typeof dispose === 'function') {
    try {
      dispose()
    } catch {
      /* 清理失败不影响退出码 */
    }
  }
  process.exit(1)
})
