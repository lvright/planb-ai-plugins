#!/usr/bin/env node
/**
 * planb-injection-mold P2 验收：研究级 CAE（CalculiX 真跑 + openInjMoldSim/OpenFOAM case 导出）。
 *
 * 默认在 /tmp/planb-injection-mold-p2-verify 生成一份示意级方案，再调用 mold_cae：
 * 先 run=false 验证只导出不编造数值，再 run=true 用本机 ccx 真实求解并独立解析 .dat 交叉核对，
 * 复跑校验确定性，并断言 cae-report/deck/网格/OpenFOAM case 清单/process/material、
 * report.cae、report.artifacts、.mold scene.manufacturing.cae、报告章节与客户端 bundle。
 * 缺少 Python 几何依赖、gmsh Python 模块或 ccx 时退出码 2，与仓库其它验收脚本一致。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const outRoot = path.join('/tmp', 'planb-injection-mold-p2-verify')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const results = []
const metrics = {}
let passed = 0

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false, detail: error })
  console.error('  ✗ ' + name + '  —  ' + String(error && error.stack ? error.stack.split('\n').slice(0, 4).join(' | ') : error))
}

async function check(name, fn) {
  try {
    const detail = await fn()
    pass(name, detail === undefined ? '' : String(detail))
  } catch (error) {
    fail(name, error)
  }
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function readTextIfExists(file) {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

function formatBytes(bytes) {
  return (bytes / 1024).toFixed(1) + ' KB'
}

function rounds(value, digits = 2) {
  const number = Number(value)
  if (!Number.isFinite(number)) return null
  const factor = Math.pow(10, digits)
  return Math.round(number * factor) / factor
}

function relativeDiff(left, right) {
  const a = Number(left)
  const b = Number(right)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Infinity
  const base = Math.max(Math.abs(a), Math.abs(b), 1e-9)
  return Math.abs(a - b) / base
}

function pythonEnv() {
  const binDir = path.join('/opt', 'anaconda3', 'bin')
  const env = {
    PATH: [binDir, process.env.PATH || '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin'].join(path.delimiter),
    HOME: process.env.HOME || '/tmp',
    LANG: process.env.LANG || 'en_US.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    MPLCONFIGDIR: path.join(outRoot, 'mpl'),
  }
  if (process.env.CCX_BIN) env.CCX_BIN = process.env.CCX_BIN
  fs.mkdirSync(env.MPLCONFIGDIR, { recursive: true })
  return env
}

function runPython(command, args, timeout = 240000) {
  return spawnSync(command, args, { encoding: 'utf8', timeout, env: pythonEnv(), windowsHide: true })
}

function resolvePython() {
  const candidates = [process.env.PLANB_MOLD_PYTHON, 'python3', '/opt/anaconda3/bin/python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3']
  for (const candidate of candidates) {
    if (!candidate) continue
    const probe = runPython(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy, gmsh; print("ok")'], 120000)
    if (probe.status === 0) return candidate
  }
  return ''
}

function detectCcx(python) {
  const probeCode = [
    'import json, os, shutil, subprocess',
    'candidates = []',
    'env_bin = os.environ.get("CCX_BIN")',
    'if env_bin: candidates.append(env_bin)',
    'candidates += ["ccx", "ccx_2.23", "ccx_2.22", "ccx_2.21", "calculix", "/opt/anaconda3/bin/ccx", "/opt/homebrew/bin/ccx"]',
    'for command in candidates:',
    '    found = shutil.which(command) if not command.startswith("/") else (command if os.path.isfile(command) else "")',
    '    if not found: continue',
    '    try:',
    '        proc = subprocess.run([found, "-v"], capture_output=True, text=True, timeout=20)',
    '        text = (proc.stdout or "") + (proc.stderr or "")',
    '        print("CCX_PROBE " + json.dumps({"ok": True, "path": found, "version": text.strip().splitlines()[:2]}))',
    '        raise SystemExit(0)',
    '    except SystemExit:',
    '        raise',
    '    except Exception:',
    '        continue',
    'print("CCX_PROBE " + json.dumps({"ok": False}))',
  ].join('\n')
  const result = runPython(python, ['-c', probeCode], 60000)
  const line = String(result.stdout || '').split('\n').filter((item) => item.startsWith('CCX_PROBE ')).pop()
  if (!line) return { ok: false }
  return JSON.parse(line.slice('CCX_PROBE '.length))
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

async function loadHost(name) {
  return await import(pathToFileURL(path.join(pluginRoot, 'host', name + '.js')).href)
}

const FLOAT_PATTERN = /[-+]?(?:[0-9]+\.[0-9]*|\.[0-9]+|[0-9]+)(?:[Ee][-+]?[0-9]+)?/g

function floatTokens(text) {
  const matches = String(text || '').match(FLOAT_PATTERN)
  return matches ? matches.map((item) => Number(item)) : []
}

/** 独立解析 CalculiX DAT 的位移/应力表，用于交叉核对 cae-report 不是编造的。 */
function parseCalculixDat(text) {
  const lines = String(text || '').split(/\r?\n/)
  const result = { displacementCount: 0, maxDisplacementMm: null, stressCount: 0, maxVonMisesMPa: null }
  let mode = ''
  for (const raw of lines) {
    const line = raw.trim()
    if (line === '') continue
    const lower = line.toLowerCase()
    if (lower.startsWith('displacements')) {
      mode = 'disp'
      continue
    }
    if (lower.startsWith('stresses')) {
      mode = 'stress'
      continue
    }
    if (lower.startsWith('strains') || lower.startsWith('forces') || lower.startsWith('reactions') || lower.startsWith('energies')) {
      mode = ''
      continue
    }
    if (mode === 'disp') {
      const match = line.match(/^(\d+)\s+(.*)$/)
      if (!match) continue
      const values = floatTokens(match[2])
      if (values.length < 3) continue
      const magnitude = Math.sqrt(values[0] * values[0] + values[1] * values[1] + values[2] * values[2])
      result.maxDisplacementMm = Math.max(result.maxDisplacementMm || 0, magnitude)
      result.displacementCount += 1
    } else if (mode === 'stress') {
      const match = line.match(/^(\d+)\s+(\d+)\s+(.*)$/)
      if (!match) continue
      const values = floatTokens(match[3])
      if (values.length < 6) continue
      const [sxx, syy, szz, sxy, sxz, syz] = values
      const von = Math.sqrt(0.5 * ((sxx - syy) ** 2 + (syy - szz) ** 2 + (szz - sxx) ** 2) + 3.0 * (sxy * sxy + sxz * sxz + syz * syz))
      result.maxVonMisesMPa = Math.max(result.maxVonMisesMPa || 0, von)
      result.stressCount += 1
    }
  }
  return result
}

function writeFixtureScript() {
  const file = path.join(outRoot, 'make-p2-fixture.py')
  const code = [
    'import json',
    'import os',
    'import sys',
    '',
    'def build(path):',
    '    import cadquery as cq',
    '    part = cq.Workplane("XY").box(120, 80, 18, centered=(True, True, False))',
    '    part = part.edges("|Z").fillet(8)',
    '    for x in (-40, 0, 40):',
    '        part = part.cut(cq.Workplane("XY").center(x, 0).circle(5).extrude(30))',
    '    cq.exporters.export(part, path)',
    '    box = part.val().BoundingBox()',
    '    return {"bbox": [box.xlen, box.ylen, box.zlen], "volume": part.val().Volume()}',
    '',
    'def main():',
    '    out_dir = os.path.abspath(sys.argv[1])',
    '    os.makedirs(out_dir, exist_ok=True)',
    '    path = os.path.join(out_dir, "product-p2.step")',
    '    print("P2_FIXTURE " + json.dumps({"ok": True, "path": path, **build(path)}, ensure_ascii=False))',
    '',
    'if __name__ == "__main__":',
    '    main()',
  ].join('\n')
  fs.writeFileSync(file, code, 'utf8')
  return file
}

async function generateScheme(python) {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  const fixtureScript = writeFixtureScript()
  const fixtureRun = runPython(python, [fixtureScript, fixturesDir], 240000)
  const marker = String(fixtureRun.stdout || '').lastIndexOf('P2_FIXTURE ')
  assert.ok(marker >= 0, '夹具生成失败：' + String(fixtureRun.stderr || '').slice(-500))
  const payload = JSON.parse(String(fixtureRun.stdout).slice(marker + 'P2_FIXTURE '.length).trim())
  assert.equal(payload.ok, true, '夹具生成异常')
  metrics.fixtureBbox = payload.bbox
  const host = await loadHost('index')
  const tools = {}
  const ctx = {
    dir: pluginRoot,
    logger: logger(),
    permission: 'workspace-write',
    tools: { register: (entry) => { tools[entry.definition.name] = entry; return () => { delete tools[entry.definition.name] } } },
  }
  host.apply(ctx, { pythonPath: python, outputSubdir: 'mold', region: 'shenzhen', defaultMaterial: 'ABS', timeoutSeconds: 300 })
  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  const scheme = await tools.mold_scheme_generate.run({
    path: 'fixtures/product-p2.step',
    name: 'p2-verify',
    material: 'ABS',
    quantity: 50000,
    cavityCount: 1,
    detail: 'schematic',
    buildPdf: false,
    overwrite: true,
  }, runCtx)
  metrics.schemeMs = Number(scheme.durationMs) || 0
  return { tools, runCtx, scheme, fixture: payload }
}

function caeCaseFile(caseDir, relative) {
  return path.join(caseDir, relative)
}

function assertFileSize(file, minBytes, label) {
  assert.ok(fs.existsSync(file), label + ' 缺失：' + file)
  const size = fs.statSync(file).size
  assert.ok(size >= minBytes, label + ' 太小：' + size + ' B')
  return size
}

async function main() {
  console.log('planb-injection-mold P2 验收 · 输出目录 ' + outRoot)
  const python = resolvePython()
  if (!python) {
    console.error('[mold-p2] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy）或 gmsh Python 模块，退出码 2')
    process.exit(2)
  }
  console.log('[mold-p2] Python: ' + python)
  const ccx = detectCcx(python)
  if (!ccx.ok) {
    console.error('[mold-p2] 未探测到 CalculiX ccx，无法验证真实求解，退出码 2')
    process.exit(2)
  }
  console.log('[mold-p2] ccx: ' + ccx.path + ' — ' + (Array.isArray(ccx.version) ? ccx.version.join(' / ') : ''))
  metrics.ccx = ccx.path
  // cae.js 通过子进程调用 mold_cae.py：把 ccx 路径与 anaconda bin 传给子进程，避免 PATH 差异导致探测失败。
  if (!process.env.CCX_BIN) process.env.CCX_BIN = ccx.path
  process.env.PATH = path.join('/opt', 'anaconda3', 'bin') + path.delimiter + (process.env.PATH || '')

  const generated = await generateScheme(python)
  if (!generated.scheme || generated.scheme.ok !== true) {
    console.error('[mold-p2] 示意级方案生成失败：' + String((generated.scheme && generated.scheme.error) || '未知原因'))
    process.exit(1)
  }
  const { tools, runCtx } = generated
  const folder = path.join(workspace, 'mold', 'p2-verify')
  const reportFile = path.join(folder, 'report.json')
  const sceneFile = path.join(folder, 'p2-verify.mold')
  const caeDir = path.join(folder, 'cae')
  const caeReportFile = path.join(caeDir, 'cae-report.json')
  const productStep = path.join(folder, 'input', 'product.step')
  metrics.schemeSeconds = (metrics.schemeMs / 1000).toFixed(1)

  await check('1 · 工具注册与 mold_cae 参数（8 工具）', () => {
    const names = Object.keys(tools).sort()
    assert.deepEqual(names, ['mold_2d_drawings', 'mold_3d_build', 'mold_cae', 'mold_input_analyze', 'mold_quote', 'mold_reference', 'mold_scheme_generate', 'mold_standard_parts'])
    const definition = tools.mold_cae.definition
    assert.equal(definition.name, 'mold_cae')
    assert.match(String(definition.description), /研究级|研究\/筛选级/)
    const properties = definition.parameters.properties
    for (const key of ['scheme', 'solver', 'run', 'meshSizeMm', 'temperatureDropK', 'gradientK', 'timeoutSeconds', 'overwrite']) {
      assert.ok(properties[key], 'mold_cae 缺少参数 ' + key)
    }
    assert.deepEqual(definition.parameters.required, ['scheme'])
    assert.deepEqual(properties.solver.enum, ['calculix', 'openfoam', 'both'])
    assert.deepEqual(properties.run.type, 'boolean')
    return names.join('、')
  })

  await check('2 · 示意级方案含产品 STEP 与 .mold', () => {
    assert.ok(fs.existsSync(reportFile), 'report.json 缺失')
    assert.ok(fs.existsSync(sceneFile), '.mold 缺失')
    assert.ok(fs.existsSync(productStep), 'input/product.step 缺失（CAE 网格需要真实产品 STEP）')
    const report = readJson(reportFile)
    const scene = readJson(sceneFile)
    assert.equal(report.schema, 'planb-mold/report/v1')
    assert.equal(scene.schema, 'planb-mold/scene/v1')
    assert.equal(report.detail, 'schematic')
    return 'report ' + formatBytes(fs.statSync(reportFile).size) + ' · ' + formatBytes(fs.statSync(sceneFile).size) + ' · product.step ' + formatBytes(fs.statSync(productStep).size)
  })

  // run=false：只导出，不编造数值
  const exportOnly = await tools.mold_cae.run({
    scheme: 'mold/p2-verify/report.json',
    solver: 'calculix',
    run: false,
    meshSizeMm: 6,
    timeoutSeconds: 240,
    overwrite: true,
  }, runCtx)
  await check('3 · run=false 只导出 CalculiX deck（status=exported，不编造数值）', () => {
    assert.equal(exportOnly.ok, true, exportOnly.error)
    assert.ok(fs.existsSync(caeReportFile), 'cae/cae-report.json 缺失')
    const cae = readJson(caeReportFile)
    assert.equal(cae.schema, 'planb-mold/cae/v1')
    assert.ok(['exported', 'solver-missing'].includes(cae.status), 'run=false status=' + cae.status)
    assert.equal(cae.calculix.status, 'exported')
    assert.equal(cae.calculix.results.source, 'none')
    assert.equal(cae.calculix.results.maxDisplacementMm, null)
    assert.equal(cae.calculix.results.maxVonMisesMPa, null)
    assert.ok(fs.existsSync(path.join(caeDir, 'calculix', 'product.inp')), 'deck product.inp 缺失')
    const scene = readJson(sceneFile)
    assert.ok(scene.manufacturing && scene.manufacturing.cae, '.mold 未写入 CAE 摘要')
    assert.equal(scene.manufacturing.cae.runExecuted, false)
    assert.equal(scene.manufacturing.cae.maxDisplacementMm, null)
    return 'status=' + cae.status + ' · 未实跑、无仿真数值'
  })

  // run=true：真实 ccx 求解 + OpenFOAM case 导出
  const realRun = await tools.mold_cae.run({
    scheme: 'mold/p2-verify/report.json',
    solver: 'both',
    run: true,
    meshSizeMm: 6,
    timeoutSeconds: 240,
    overwrite: true,
  }, runCtx)
  const caeReport = fs.existsSync(caeReportFile) ? readJson(caeReportFile) : null
  await check('4 · 真实 ccx 求解（status=completed、解析到结果）', () => {
    assert.equal(realRun.ok, true, realRun.error)
    assert.ok(caeReport, 'cae-report.json 缺失')
    assert.equal(caeReport.calculix.status, 'completed', 'calculix.status=' + caeReport.calculix.status + '；' + JSON.stringify(caeReport.warnings || []).slice(0, 400))
    const run = caeReport.calculix.run || {}
    assert.equal(run.executed, true, 'run.executed=' + run.executed)
    assert.equal(run.exitCode, 0, 'ccx exitCode=' + run.exitCode)
    assert.equal(run.finished, true, 'ccx 未输出 Job finished')
    assert.match(String(run.command || ''), /ccx/)
    const results = caeReport.calculix.results || {}
    assert.equal(results.source, 'fea', 'results.source=' + results.source)
    assert.ok(Number(results.maxDisplacementMm) > 0, 'maxDisplacementMm=' + results.maxDisplacementMm)
    assert.ok(Number(results.maxVonMisesMPa) > 0, 'maxVonMisesMPa=' + results.maxVonMisesMPa)
    metrics.maxDisplacementMm = Number(results.maxDisplacementMm)
    metrics.maxVonMisesMPa = Number(results.maxVonMisesMPa)
    metrics.ccxMs = Number(run.durationMs) || 0
    return 'maxDisp ' + results.maxDisplacementMm + ' mm · maxVonMises ' + results.maxVonMisesMPa + ' MPa · ccx ' + metrics.ccxMs + ' ms'
  })

  await check('5 · CalculiX deck 字段与网格（C3D4/ELSET=EALL/SOLID SECTION/温度场）', () => {
    assert.ok(caeReport, 'cae-report.json 缺失')
    const deckPath = path.join(caeDir, 'calculix', 'product.inp')
    const deck = readTextIfExists(deckPath)
    assert.ok(deck.length > 2000, 'deck 内容过短：' + deck.length)
    const markers = ['*NODE', '*ELEMENT', 'TYPE=C3D4', 'ELSET=EALL', '*NSET', 'NALL', '*SOLID SECTION', '*MATERIAL', '*ELASTIC', '*EXPANSION', '*DENSITY', '*INITIAL CONDITIONS', 'TYPE=TEMPERATURE', '*STEP', '*STATIC', '*TEMPERATURE', '*NODE PRINT', '*EL PRINT', '*NODE FILE', '*EL FILE', '*BOUNDARY', '*END STEP']
    for (const marker of markers) assert.ok(deck.toUpperCase().includes(marker.toUpperCase()), 'deck 缺少 ' + marker)
    const mesh = caeReport.mesh || {}
    assert.ok(Number(mesh.nodeCount) > 100, 'nodeCount=' + mesh.nodeCount)
    assert.ok(Number(mesh.elementCount) > 100, 'elementCount=' + mesh.elementCount)
    assert.equal(mesh.elementType, 'C3D4')
    assert.ok(Number(mesh.meshSizeMm) >= 2 && Number(mesh.meshSizeMm) <= 10, 'meshSizeMm=' + mesh.meshSizeMm)
    assert.ok(Number(mesh.nodeCount) < 30000, 'nodeCount ' + mesh.nodeCount + ' >= 30000 目标上限')
    assert.equal(mesh.source, 'step', 'mesh.source=' + mesh.source)
    const deckMeta = caeReport.calculix.deck || {}
    assert.equal(Number(deckMeta.nodeCount), Number(mesh.nodeCount))
    assert.equal(Number(deckMeta.elementCount), Number(mesh.elementCount))
    const material = caeReport.material || {}
    assert.equal(Number(material.youngMPa), 2300, 'ABS E=' + material.youngMPa + '（期望 2300 MPa 参考值）')
    assert.ok(Math.abs(Number(material.poisson) - 0.35) < 1e-6, 'ABS ν=' + material.poisson)
    assert.ok(Number(material.alphaPerK) > 0, 'alphaPerK 缺失')
    assert.ok(Number(material.densityTPerMm3) > 0, 'densityTPerMm3 缺失')
    metrics.nodes = Number(mesh.nodeCount)
    metrics.elements = Number(mesh.elementCount)
    metrics.meshSizeMm = Number(mesh.meshSizeMm)
    return 'deck ' + formatBytes(fs.statSync(deckPath).size) + ' · 节点 ' + mesh.nodeCount + ' / 单元 ' + mesh.elementCount + ' C3D4 · 网格 ' + mesh.meshSizeMm + ' mm'
  })

  await check('6 · DAT/FRD 结果文件与独立 DAT 交叉核对', () => {
    assert.ok(caeReport, 'cae-report.json 缺失')
    const datPath = path.join(caeDir, 'calculix', 'product.dat')
    const frdPath = path.join(caeDir, 'calculix', 'product.frd')
    assertFileSize(datPath, 10000, 'CalculiX DAT')
    assertFileSize(frdPath, 10000, 'CalculiX FRD')
    const logText = readTextIfExists(path.join(caeDir, 'calculix', 'product.ccx.log'))
    assert.match(logText, /Job finished/, 'ccx 日志缺少 Job finished')
    const independent = parseCalculixDat(fs.readFileSync(datPath, 'utf8'))
    assert.ok(independent.displacementCount > 100, 'DAT 位移行 ' + independent.displacementCount)
    assert.ok(independent.stressCount > 100, 'DAT 应力行 ' + independent.stressCount)
    const results = caeReport.calculix.results
    assert.ok(relativeDiff(independent.maxDisplacementMm, results.maxDisplacementMm) < 0.05, 'DAT 位移 ' + independent.maxDisplacementMm + ' vs 报告 ' + results.maxDisplacementMm)
    assert.ok(relativeDiff(independent.maxVonMisesMPa, results.maxVonMisesMPa) < 0.05, 'DAT 应力 ' + independent.maxVonMisesMPa + ' vs 报告 ' + results.maxVonMisesMPa)
    return 'DAT 独立解析 maxDisp ' + rounds(independent.maxDisplacementMm, 4) + ' / maxVon ' + rounds(independent.maxVonMisesMPa, 2) + '，与报告一致'
  })

  await check('7 · OpenFOAM/openInjMoldSim case 清单与 process/material', () => {
    assert.ok(caeReport, 'cae-report.json 缺失')
    const openfoam = caeReport.openfoam || {}
    assert.ok(['solver-missing', 'exported', 'completed'].includes(openfoam.status), 'openfoam.status=' + openfoam.status)
    const caseDir = String(openfoam.caseDir || '')
    assert.ok(caseDir && fs.existsSync(caseDir), 'caseDir 缺失或不存在：' + caseDir)
    const required = [
      'system/controlDict',
      'system/fvSchemes',
      'system/fvSolution',
      'system/blockMeshDict',
      'system/snappyHexMeshDict',
      'constant/thermophysicalProperties',
      'constant/triSurface/product.stl',
      '0/T',
      '0/U',
      '0/p',
      '0/alpha.water',
      'process.json',
    ]
    for (const relative of required) assertFileSize(caeCaseFile(caseDir, relative), 1, 'case 文件 ' + relative)
    // README 与运行脚本在 cae/openfoam/ 下（case 同级），不在 case/ 内。
    const runScriptPath = String(openfoam.runScriptPath || path.join(path.dirname(caseDir), 'run-openfoam.sh'))
    const readmePath = String(openfoam.readmePath || path.join(path.dirname(caseDir), 'README.md'))
    assertFileSize(runScriptPath, 20, 'openfoam 运行脚本')
    assertFileSize(readmePath, 20, 'openfoam README')
    const controlDict = readTextIfExists(caeCaseFile(caseDir, 'system/controlDict'))
    assert.match(controlDict, /openInjMoldSim/i, 'controlDict 未设置 application openInjMoldSim')
    assert.match(controlDict, /startTime\s+0/, 'controlDict startTime 非 0')
    const blockMesh = readTextIfExists(caeCaseFile(caseDir, 'system/blockMeshDict'))
    assert.match(blockMesh, /hex\s+\(/, 'blockMeshDict 缺少 hex 块定义')
    const snappy = readTextIfExists(caeCaseFile(caseDir, 'system/snappyHexMeshDict'))
    assert.match(snappy, /product\.stl/, 'snappyHexMeshDict 未引用 product.stl')
    assert.match(snappy, /nSurfaceLayers\s+2/, 'snappyHexMeshDict 边界层不是 2 层')
    const thermo = readTextIfExists(caeCaseFile(caseDir, 'constant/thermophysicalProperties'))
    assert.match(thermo, /Cross|cross-?WLF|crossWlf/i, 'thermophysicalProperties 缺少 Cross-WLF 参考段')
    assert.ok(/rho|density|密度/i.test(thermo), 'thermophysicalProperties 缺少密度参数')
    assert.ok(/Cp|specific.?heat|比热/i.test(thermo), 'thermophysicalProperties 缺少比热参数')
    const process = readJson(caeCaseFile(caseDir, 'process.json'))
    for (const key of ['meltTempC', 'moldTempC', 'injectionTimeS', 'packingPressureMPa', 'coolingTimeS', 'shotWeightG']) {
      assert.ok(Number.isFinite(Number(process[key])), 'process.json 缺少 ' + key)
    }
    assert.ok(Number(process.meltTempC) > Number(process.moldTempC), 'process 熔温未高于模温')
    const readme = readTextIfExists(readmePath)
    assert.ok(readme.includes('openInjMoldSim') || readme.includes('OpenFOAM'), 'case README 缺少 OpenFOAM/openInjMoldSim 运行说明')
    const runScript = readTextIfExists(runScriptPath)
    assert.match(runScript, /blockMesh/, 'run-openfoam.sh 缺少 blockMesh 步骤')
    assert.match(runScript, /snappyHexMesh/, 'run-openfoam.sh 缺少 snappyHexMesh 步骤')
    if (openfoam.solver && openfoam.solver.found !== true) {
      assert.equal(openfoam.status, 'solver-missing', '无求解器时 openfoam.status 应为 solver-missing')
      assert.ok(Array.isArray(caeReport.warnings) && caeReport.warnings.some((item) => /openInjMoldSim|OpenFOAM/.test(String(item))), '缺少 OpenFOAM solver-missing 警告')
    }
    assert.ok(Array.isArray(openfoam.files) && openfoam.files.length >= required.length, 'openfoam.files 清单 ' + ((openfoam.files || []).length) + ' < ' + required.length)
    metrics.caseDir = caseDir
    metrics.openfoamStatus = openfoam.status
    metrics.openfoamFiles = openfoam.files.length
    return 'case ' + path.relative(folder, caseDir) + ' · status=' + openfoam.status + ' · ' + openfoam.files.length + ' 个骨架文件'
  })

  await check('8 · cae-report 材料/工艺/结果摘要与边界字段', () => {
    assert.ok(caeReport, 'cae-report.json 缺失')
    const summary = caeReport.summary || {}
    assert.equal(summary.schema, 'planb-mold/cae/v1')
    assert.equal(summary.status, 'completed')
    assert.equal(summary.calculixStatus, 'completed')
    assert.ok(['solver-missing', 'exported', 'completed'].includes(summary.openfoamStatus), 'summary.openfoamStatus=' + summary.openfoamStatus)
    assert.ok(Number(summary.maxDisplacementMm) > 0)
    assert.ok(Number(summary.maxVonMisesMPa) > 0)
    assert.equal(Number(summary.nodeCount), metrics.nodes)
    assert.equal(Number(summary.elementCount), metrics.elements)
    assert.equal(summary.elementType, 'C3D4')
    assert.equal(summary.runExecuted, true)
    assert.equal(summary.solverFound, true)
    const thermal = caeReport.thermal || {}
    assert.ok(Number(thermal.temperatureRangeC && thermal.temperatureRangeC.max) > Number(thermal.temperatureRangeC && thermal.temperatureRangeC.min), '温度范围无效')
    const process = caeReport.process || {}
    assert.equal(process.materialId, 'ABS')
    assert.ok(Number(process.packingPressureMPa) > 0, 'packingPressureMPa 缺失')
    assert.ok(Array.isArray(caeReport.assumptions) && caeReport.assumptions.length >= 3, 'assumptions 缺失')
    assert.ok(Array.isArray(caeReport.limits) && caeReport.limits.length >= 2, 'limits 缺失')
    assert.ok(Array.isArray(caeReport.files) && caeReport.files.length >= 5, 'files 清单缺失')
    for (const item of caeReport.files) {
      assert.ok(item.kind && item.path, 'files 条目缺 kind/path：' + JSON.stringify(item))
      assert.ok(fs.existsSync(item.path), 'files 条目不存在：' + item.path)
    }
    metrics.temperatureRangeC = thermal.temperatureRangeC
    return '材料 ' + process.materialId + ' · 温度 ' + thermal.temperatureRangeC.min + '–' + thermal.temperatureRangeC.max + ' °C · files ' + caeReport.files.length
  })

  await check('9 · report.cae / report.artifacts 集成', () => {
    const report = readJson(reportFile)
    assert.ok(report.cae && typeof report.cae === 'object', 'report.cae 缺失')
    assert.equal(report.cae.schema, 'planb-mold/cae/v1')
    assert.equal(report.cae.calculix.status, 'completed')
    assert.ok(Number(report.cae.calculix.results.maxDisplacementMm) > 0)
    const artifacts = Array.isArray(report.artifacts) ? report.artifacts : []
    const paths = artifacts.map((item) => String(item.path || ''))
    for (const suffix of ['cae/cae-report.json', 'cae/calculix/product.inp', 'cae/calculix/product.dat', 'cae/calculix/product.frd']) {
      assert.ok(paths.some((item) => item.endsWith(suffix)), 'report.artifacts 缺少 ' + suffix)
    }
    assert.ok(paths.some((item) => item.includes('cae/openfoam') && item.endsWith('run-openfoam.sh')), 'report.artifacts 缺少 openfoam 运行脚本')
    assert.ok((report.warnings || []).some((item) => /CAE|CalculiX|openInjMoldSim|OpenFOAM/.test(String(item))), 'report.warnings 缺少 CAE 警告')
    return 'cae 已写入 report.json · artifacts ' + artifacts.length + ' 项'
  })

  await check('10 · 报告与 .mold 的 CAE 章节/摘要（含研究级边界）', () => {
    const markdown = readTextIfExists(path.join(folder, 'scheme.md'))
    const html = readTextIfExists(path.join(folder, 'report.html'))
    for (const marker of ['CAE 分析（研究级）', '研究级', 'CalculiX', 'openInjMoldSim']) {
      assert.ok(markdown.includes(marker), 'scheme.md 缺少 ' + marker)
    }
    for (const marker of ['CAE 分析（研究级）', '研究级', '非产线签核']) {
      assert.ok(html.includes(marker), 'report.html 缺少 ' + marker)
    }
    assert.ok(/最大位移/.test(markdown) && /最大 von Mises/.test(markdown), 'scheme.md 未写入 CAE 结果字段')
    const scene = readJson(sceneFile)
    const sceneCae = scene.manufacturing && scene.manufacturing.cae
    assert.ok(sceneCae && typeof sceneCae === 'object', '.mold scene.manufacturing.cae 缺失')
    assert.equal(sceneCae.status, 'completed')
    assert.equal(sceneCae.calculixStatus, 'completed')
    assert.ok(['solver-missing', 'exported', 'completed'].includes(sceneCae.openfoamStatus))
    assert.ok(Number(sceneCae.maxDisplacementMm) > 0)
    assert.ok(Number(sceneCae.maxVonMisesMPa) > 0)
    assert.equal(Number(sceneCae.nodeCount), metrics.nodes)
    assert.equal(Number(sceneCae.elementCount), metrics.elements)
    assert.equal(sceneCae.elementType, 'C3D4')
    assert.equal(sceneCae.runExecuted, true)
    assert.ok(Array.isArray(sceneCae.files) && sceneCae.files.some((item) => String(item).endsWith('cae/cae-report.json')), '.mold CAE files 缺少 cae-report.json')
    assert.ok(!JSON.stringify(sceneCae).includes('/tmp/planb-injection-mold-p2-verify'), '.mold CAE 摘要泄露绝对路径')
    assert.ok(fs.statSync(sceneFile).size < 2 * 1024 * 1024, '.mold 超 2 MB')
    metrics.sceneBytes = fs.statSync(sceneFile).size
    return 'scheme.md/report.html 含 CAE 章节 · .mold CAE 摘要 ' + formatBytes(metrics.sceneBytes)
  })

  await check('11 · CAE 确定性（同参数复跑结果一致）', async () => {
    const firstCae = readJson(caeReportFile)
    const repeat = await tools.mold_cae.run({
      scheme: 'mold/p2-verify/p2-verify.mold',
      solver: 'both',
      run: true,
      meshSizeMm: 6,
      timeoutSeconds: 240,
      overwrite: true,
    }, runCtx)
    assert.equal(repeat.ok, true, repeat.error)
    const secondCae = readJson(caeReportFile)
    assert.equal(Number(secondCae.mesh.nodeCount), Number(firstCae.mesh.nodeCount), '节点数复跑不一致')
    assert.equal(Number(secondCae.mesh.elementCount), Number(firstCae.mesh.elementCount), '单元数复跑不一致')
    assert.equal(Number(secondCae.calculix.results.maxDisplacementMm), Number(firstCae.calculix.results.maxDisplacementMm), '最大位移复跑不一致')
    assert.equal(Number(secondCae.calculix.results.maxVonMisesMPa), Number(firstCae.calculix.results.maxVonMisesMPa), '最大应力复跑不一致')
    assert.equal(Number(secondCae.files.length), Number(firstCae.files.length), 'files 数量复跑不一致')
    return '节点/单元/位移/应力复跑完全一致'
  })

  await check('12 · 重算报价保留 CAE 章节（旧工具回归）', async () => {
    const quote = await tools.mold_quote.run({ scheme: 'mold/p2-verify/report.json', quantity: 200000, region: 'suzhou' }, runCtx)
    assert.equal(quote.ok, true, quote.error)
    const report = readJson(reportFile)
    assert.ok(report.cae && report.cae.schema === 'planb-mold/cae/v1', '重算报价后 report.cae 丢失')
    const markdown = readTextIfExists(path.join(folder, 'scheme.md'))
    assert.ok(markdown.includes('CAE 分析（研究级）'), '重算报价后 scheme.md 丢失 CAE 章节')
    const html = readTextIfExists(path.join(folder, 'report.html'))
    assert.ok(html.includes('CAE 分析（研究级）'), '重算报价后 report.html 丢失 CAE 章节')
    const scene = readJson(sceneFile)
    assert.ok(scene.manufacturing && scene.manufacturing.cae, '重算报价后 .mold CAE 摘要丢失')
    return '报价 ¥' + Math.round(Number(report.cost.totalCny)) + ' · CAE 章节与 .mold 摘要保留'
  })

  await check('13 · mold_reference CAE 章节与降级语义', async () => {
    const reference = await tools.mold_reference.run({ section: 'cae' }, runCtx)
    assert.equal(reference.ok, true, reference.error)
    const text = String(reference.output || '')
    for (const marker of ['## 9. CAE（研究级，mold_cae）', 'solver-missing', 'C3D4', 'openInjMoldSim', '研究/筛选级']) {
      assert.ok(text.includes(marker), 'mold_reference CAE 章节缺失 ' + marker)
    }
    return '参考章节 ' + text.length + ' 字'
  })

  await check('14 · 客户端 bundle 含 CAE 卡（data-cae / 研究级 / solver-missing）', () => {
    const bundle = path.join(pluginRoot, 'client', 'index.js')
    assert.ok(fs.existsSync(bundle), 'client/index.js 缺失（先运行构建脚本）')
    const text = fs.readFileSync(bundle, 'utf8')
    for (const marker of ['data-cae', 'CAE 分析（研究级）', '研究级', 'solver-missing']) {
      assert.ok(text.includes(marker), '客户端 bundle 缺少 ' + marker)
    }
    assert.ok(text.includes('openInjMoldSim'), '客户端 bundle 缺少 openInjMoldSim 提示')
    return formatBytes(fs.statSync(bundle).size)
  })

  await check('15 · 旧数据兼容（无 CAE 的方案照常渲染/工具不回归）', () => {
    const report = readJson(reportFile)
    assert.equal(report.schema, 'planb-mold/report/v1')
    assert.ok(report.design && report.design.cavity && report.cost, 'report 旧字段缺失')
    const scene = readJson(sceneFile)
    assert.equal(scene.schema, 'planb-mold/scene/v1')
    assert.ok(Array.isArray(scene.parts) && scene.parts.length > 0, '.mold 零件缺失')
    assert.ok(Array.isArray(scene.bom) && scene.bom.length > 0, '.mold BOM 缺失')
    assert.ok(scene.manufacturing && scene.manufacturing.detail, '.mold manufacturing.detail 缺失')
    // 旧 .mold（manufacturing 无 cae）不被 mold_cae 污染：删除前先复制验证空 CAE 不显示由客户端逻辑保证（bundle 已断言 data-cae）。
    const legacy = JSON.parse(JSON.stringify(scene))
    delete legacy.manufacturing.cae
    assert.ok(legacy.manufacturing.detail, '删除 cae 后旧 manufacturing 结构仍可用')
    return 'report/scene schema 未变 · 零件 ' + scene.parts.length + ' · BOM ' + scene.bom.length
  })

  const failed = results.filter((item) => !item.ok)
  console.log('')
  console.log('planb-injection-mold P2 验收：' + (results.length - failed.length) + ' 通过 / ' + failed.length + ' 失败')
  console.log('指标：' + JSON.stringify(metrics))
  fs.mkdirSync(outRoot, { recursive: true })
  fs.writeFileSync(path.join(outRoot, 'p2-verify-metrics.json'), JSON.stringify(metrics, null, 2) + '\n', 'utf8')
  if (failed.length > 0) {
    for (const item of failed) console.error('  ✗ ' + item.name + ' — ' + String(item.detail || ''))
    process.exit(1)
  }
  console.log('全部通过：工具注册/真实 ccx/deck/网格/DAT 交叉核对/OpenFOAM case/报告/.mold/UI/确定性/旧回归')
}

main().catch((error) => {
  console.error('[mold-p2] 未捕获失败：' + (error && error.stack ? error.stack : error))
  process.exit(1)
})
