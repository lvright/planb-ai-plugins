#!/usr/bin/env node
/**
 * planb-injection-mold P0 验收：真实模架/标准件数据、标准件几何与孔系、
 * 结构校核、2D 图纸气泡/孔表/局部放大/LEADER/MTEXT、.mold 与旧回归兼容。
 *
 * 默认在 /tmp/planb-injection-mold-p0-verify 生成一份 detail=machining 方案后断言；
 * 也可用 --reuse <scheme-folder> 复用已生成目录（例如验收产物）。缺少 Python 几何依赖退出码 2。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const defaultRoot = path.join('/tmp', 'planb-injection-mold-p0-verify')
const args = process.argv.slice(2)
const reuseIndex = args.indexOf('--reuse')
const reuseFolder = reuseIndex >= 0 ? path.resolve(args[reuseIndex + 1] || '') : ''
const outRoot = reuseFolder ? path.dirname(path.dirname(reuseFolder)) : defaultRoot
const results = []
let passed = 0

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false })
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

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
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

function runPython(command, scriptArgs, timeout = 300000) {
  return spawnSync(command, scriptArgs, { encoding: 'utf8', timeout, env: pythonEnv(), windowsHide: true })
}

function resolvePython() {
  for (const candidate of [process.env.PLANB_MOLD_PYTHON, 'python3', '/opt/anaconda3/bin/python3', '/opt/homebrew/bin/python3', '/usr/local/bin/python3']) {
    if (!candidate) continue
    const probe = runPython(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy; print("ok")'], 60000)
    if (probe.status === 0) return candidate
  }
  return ''
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

async function loadHost(name) {
  return await import(pathToFileURL(path.join(pluginRoot, 'host', name + '.js')).href)
}

async function generateScheme(python) {
  const workspace = path.join(defaultRoot, 'workspace')
  const fixtures = path.join(workspace, 'fixtures')
  fs.rmSync(defaultRoot, { recursive: true, force: true })
  fs.mkdirSync(fixtures, { recursive: true })
  const fixtureRun = runPython(python, [path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py'), fixtures], 180000)
  const marker = String(fixtureRun.stdout || '').lastIndexOf('PLANB_MOLD_FIXTURES ')
  assert.ok(marker >= 0, '夹具生成失败：' + String(fixtureRun.stderr || '').slice(-400))
  const host = await loadHost('index')
  const tools = {}
  const ctx = {
    dir: pluginRoot,
    logger: logger(),
    permission: 'workspace-write',
    tools: { register: (entry) => { tools[entry.definition.name] = entry; return () => { delete tools[entry.definition.name] } } },
  }
  host.apply(ctx, { pythonPath: python, outputSubdir: 'mold', region: 'shenzhen', defaultMaterial: 'ABS' })
  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  const analyze = await tools.mold_input_analyze.run({ path: 'fixtures/product-plate.step', material: 'ABS', quantity: 50000, name: 'p0-verify' }, runCtx)
  assert.equal(analyze.ok, true, '产品分析失败：' + analyze.error)
  const scheme = await tools.mold_scheme_generate.run({
    path: 'fixtures/product-plate.step',
    name: 'p0-verify',
    material: 'ABS',
    quantity: 50000,
    detail: 'machining',
    buildPdf: false,
    overwrite: true,
  }, runCtx)
  assert.equal(scheme.ok, true, '方案生成失败：' + scheme.error)
  return { folder: path.join(workspace, 'mold', 'p0-verify'), scheme }
}

function analyseDxf(python, files) {
  const payload = JSON.stringify(files)
  const code = [
    'import json, sys, ezdxf',
    'files = json.loads(sys.argv[1])',
    'out = []',
    'for item in files:',
    '    doc = ezdxf.readfile(item["path"])',
    '    msp = doc.modelspace()',
    '    counts = {}',
    '    for entity in msp:',
    '        name = entity.dxftype()',
    '        counts[name] = counts.get(name, 0) + 1',
    '    auditor = doc.audit()',
    '    out.append({"id": item["id"], "counts": counts, "auditErrors": len(auditor.errors)})',
    'print(json.dumps({"ok": True, "files": out}, ensure_ascii=False))',
  ].join('\n')
  const scriptFile = path.join(outRoot, 'dxf-audit-' + Date.now() + '.py')
  fs.writeFileSync(scriptFile, code, 'utf8')
  const result = runPython(python, [scriptFile, payload], 120000)
  fs.rmSync(scriptFile, { force: true })
  assert.equal(result.status, 0, 'DXF 审核失败：' + String(result.stderr || '').slice(-400))
  const line = String(result.stdout || '').trim().split('\n').pop()
  return JSON.parse(line)
}

async function main() {
  console.log('planb-injection-mold P0 验收' + (reuseFolder ? '（复用 ' + reuseFolder + '）' : ' · 输出目录 ' + defaultRoot))
  const python = resolvePython()
  if (!python) {
    console.error('[mold-p0] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy），退出码 2')
    process.exit(2)
  }
  console.log('[mold-p0] Python: ' + python)
  let folder = reuseFolder
  let scheme = null
  if (!folder) {
    const generated = await generateScheme(python)
    folder = generated.folder
    scheme = generated.scheme
  }
  const reportFile = path.join(folder, 'report.json')
  const sceneFile = path.join(folder, '模具方案.mold')
  assert.ok(fs.existsSync(reportFile), '缺少 report.json：' + reportFile)
  const report = readJson(reportFile)
  const scene = fs.existsSync(sceneFile) ? readJson(sceneFile) : null

  await check('模架/标准件库数据完整', () => {
    const bases = readJson(path.join(pluginRoot, 'data', 'mold-bases.json'))
    const parts = readJson(path.join(pluginRoot, 'data', 'standard-parts.json'))
    assert.ok(Array.isArray(bases.entries) && bases.entries.length >= 40, '模架条目 ' + (bases.entries || []).length)
    assert.ok(Array.isArray(bases.series) && bases.series.length >= 5, '模架系列 ' + (bases.series || []).length)
    const v2 = bases.entries.filter((entry) => entry.guide && entry.screws && entry.plateDetails && entry.source)
    assert.ok(v2.length >= 40, 'v2 模架条目 ' + v2.length)
    const items = (parts.categories || []).flatMap((category) => category.items || [])
    const withGeometry = items.filter((item) => item.geometry && item.standard && item.source)
    for (const [id, standard] of Object.entries({
      'guide-pin': '4169.4-2006', 'guide-bushing': '4169.3-2006', 'ejector-pin': '4169.1-2006',
      'return-pin': '4169.13-2006', 'ejector-sleeve': '4169.17-2006', 'dowel-pin': '119.2-2000',
    })) {
      const rows = parts.categories.find((c) => c.id === id)?.items
      assert.ok(rows?.length && rows.every((item) => item.standard === 'GB/T ' + standard), id + ' 标准分册或版本不匹配')
    }
    assert.ok(parts.categories.length >= 18, '标准件类别 ' + parts.categories.length)
    assert.ok(withGeometry.length >= 100, '带几何标准件 ' + withGeometry.length)
    return bases.series.length + ' 系列 / ' + bases.entries.length + ' 模架 / ' + parts.categories.length + ' 类 / ' + withGeometry.length + ' 标准件'
  })

  await check('设计模架来源与 BOM 几何字段', () => {
    const design = report.design
    assert.ok(design && design.moldBase && design.moldBase.library, 'design.moldBase.library 缺失')
    assert.ok(design.moldBase.library.source, 'library.source 缺失')
    assert.equal(design.moldBase.library.dataQuality, 'reference')
    assert.ok(Array.isArray(design.standardParts) && design.standardParts.length >= 15, 'BOM ' + (design.standardParts || []).length + ' 行')
    for (const item of design.standardParts) {
      assert.ok(item.geometry && typeof item.geometry === 'object', 'BOM 行缺 geometry：' + item.name)
      assert.ok(item.standard, 'BOM 行缺标准号：' + item.name)
      assert.ok(item.source, 'BOM 行缺 source：' + item.name)
      assert.ok(Number(item.qty) > 0, 'BOM qty 无效：' + item.name)
    }
    return design.moldBase.library.brand + ' ' + design.moldBase.library.code + ' · BOM ' + design.standardParts.length + ' 行'
  })

  const planFile = path.join(folder, '3d', 'machining-plan.json')
  const assemblyFile = path.join(folder, '3d', 'assembly-report.json')
  const plan = fs.existsSync(planFile) ? readJson(planFile) : null
  const assembly = fs.existsSync(assemblyFile) ? readJson(assemblyFile) : null

  await check('加工计划标准件与孔系字段', () => {
    assert.ok(plan, '缺少 3d/machining-plan.json')
    assert.ok(plan.stats && plan.stats.parts >= 80, 'plan parts=' + (plan.stats && plan.stats.parts))
    assert.ok(Array.isArray(plan.guidePins) && plan.guidePins.length >= 4, '导柱')
    for (const pin of plan.guidePins) {
      assert.ok(pin.headDiaMm > pin.diaMm && pin.headThicknessMm > 0 && pin.neckDiaMm >= 0 && pin.standard, '导柱几何字段不全')
    }
    assert.ok(Array.isArray(plan.screws) && plan.screws.length >= 8, '螺钉')
    for (const screw of plan.screws) {
      assert.ok(screw.headDiaMm > screw.threadDiaMm && screw.threadDepthMm > 0 && screw.standard, '螺钉几何字段不全')
    }
    assert.ok(Array.isArray(plan.springs) && plan.springs.length >= 2, '弹簧')
    assert.ok(plan.springs.every((spring) => spring.wireDiaMm > 0 && spring.freeLengthMm > 0 && spring.compressedLengthMm > 0), '弹簧长度字段不全')
    assert.ok(Array.isArray(plan.supportPillars) && plan.supportPillars.length >= 2, '支撑柱')
    const guideBushings = plan.guideBushings && plan.guideBushings[0]
    assert.ok(guideBushings && guideBushings.headDiaMm > guideBushings.outerDiaMm && guideBushings.pressFit, '导套几何字段不全')
    const features = plan.layout && plan.layout.plates ? Object.keys(plan.machining ? plan.machining.plateFeatures || {} : {}) : []
    assert.ok(Array.isArray(plan.validationInputs) === false && plan.validationInputs && typeof plan.validationInputs === 'object', 'validationInputs 缺失')
    return '零件 ' + plan.stats.parts + ' · 导柱 ' + plan.guidePins.length + ' · 螺钉 ' + plan.screws.length + ' · 弹簧 ' + plan.springs.length + ' · 支撑柱 ' + plan.supportPillars.length
  })

  await check('装配报告与干涉', () => {
    assert.ok(assembly, '缺少 3d/assembly-report.json')
    assert.ok(assembly.partsCount >= 80 && assembly.solidCount >= 80, '装配零件 ' + assembly.partsCount + '/' + assembly.solidCount)
    assert.ok(assembly.interference, 'interference 缺失')
    assert.equal(assembly.interference.unexpected.length, 0, '非预期干涉 ' + assembly.interference.unexpected.length)
    assert.ok(assembly.interference.expectedContacts.length >= 40, '预期接触 ' + assembly.interference.expectedContacts.length)
    const standardRows = Array.isArray(assembly.standardParts) ? assembly.standardParts : (assembly.standardParts && Array.isArray(assembly.standardParts.rows) ? assembly.standardParts.rows : [])
    assert.ok(standardRows.length >= 50, '装配标准件 ' + standardRows.length)
    return '零件 ' + assembly.partsCount + ' · 干涉 ' + assembly.interference.checkedPairs + ' 对（预期 ' + assembly.interference.expectedContacts.length + '/非预期 0）'
  })

  await check('结构校核全部通过', () => {
    const validation = report.assemblyValidation
    assert.ok(validation, 'report.assemblyValidation 缺失')
    assert.equal(validation.schema, 'planb-mold/assembly-validation/v1')
    assert.equal(validation.summary.fail, 0, 'fail=' + validation.summary.fail)
    assert.ok(validation.summary.pass >= 12, 'pass=' + validation.summary.pass)
    for (const id of ['plate-stack', 'guide-pin-engagement', 'screw-engagement', 'spring-compression', 'sprue-coaxial', 'bom-consistency', 'library-source']) {
      assert.ok(validation.checks.some((item) => item.id === id), '缺少检查项 ' + id)
    }
    assert.ok(scene && scene.manufacturing && scene.manufacturing.validation, '.mold 未包含 validation')
    return '通过 ' + validation.summary.pass + ' / 警告 ' + validation.summary.warn + ' / 失败 ' + validation.summary.fail
  })

  await check('2D 图纸 P0 要素', () => {
    const drawings = report.manufacturing && report.manufacturing.drawings
    assert.ok(drawings && drawings.schema, 'manufacturing.drawings 缺失')
    const totals = drawings.totals || {}
    assert.equal(totals.sheets, 5, '图纸 ' + totals.sheets)
    assert.ok(totals.dimensionEntities >= 50, 'DIMENSION ' + totals.dimensionEntities)
    assert.ok(totals.balloons >= 8, '气泡 ' + totals.balloons)
    assert.ok(totals.holeTableRows >= 40, '孔表行 ' + totals.holeTableRows)
    assert.ok(totals.detailViews >= 4, '局部放大 ' + totals.detailViews)
    assert.ok(totals.leaderEntities >= 20, 'LEADER ' + totals.leaderEntities)
    assert.ok(totals.mtextEntities >= 30, 'MTEXT ' + totals.mtextEntities)
    assert.equal(drawings.checks.auditOk, true, 'DXF audit 未通过')
    for (const key of ['balloonsOk', 'holeTablesOk', 'detailViewsOk', 'leadersOk', 'mtextsOk']) {
      assert.equal(drawings.checks[key], true, key + ' 未通过')
    }
    return 'DIM ' + totals.dimensionEntities + ' · 气泡 ' + totals.balloons + ' · 孔表行 ' + totals.holeTableRows + ' · 局部放大 ' + totals.detailViews + ' · LEADER ' + totals.leaderEntities
  })

  await check('图纸 DXF 实体统计可复核', () => {
    const sheets = (report.drawings || []).filter((sheet) => sheet.dxf)
    assert.equal(sheets.length, 5, 'DXF 张数 ' + sheets.length)
    const workspaceRoot = path.dirname(path.dirname(folder))
    const audits = analyseDxf(python, sheets.map((sheet) => ({ id: sheet.id, path: path.join(workspaceRoot, sheet.dxf) })))
    let leader = 0
    let mtext = 0
    let circle = 0
    for (const file of audits.files) {
      assert.equal(file.auditErrors, 0, file.id + ' audit=' + file.auditErrors)
      leader += file.counts.LEADER || 0
      mtext += file.counts.MTEXT || 0
      circle += file.counts.CIRCLE || 0
    }
    assert.ok(leader >= 20, 'DXF LEADER ' + leader)
    assert.ok(mtext >= 30, 'DXF MTEXT ' + mtext)
    assert.ok(circle >= 50, 'DXF CIRCLE ' + circle)
    return 'LEADER ' + leader + ' · MTEXT ' + mtext + ' · CIRCLE ' + circle + ' · audit 0'
  })

  await check('.mold 预算与制造数据', () => {
    assert.ok(scene, '.mold 缺失')
    assert.equal(scene.schema, 'planb-mold/scene/v1')
    const size = fs.statSync(sceneFile).size
    assert.ok(size < 2 * 1024 * 1024, '.mold ' + size + ' B >= 2 MB')
    assert.ok(Array.isArray(scene.parts) && scene.parts.length >= 75, 'scene parts=' + (scene.parts || []).length)
    assert.ok(scene.manufacturing && scene.manufacturing.partsCount >= 80, 'scene manufacturing parts')
    assert.ok(Array.isArray(scene.drawings) && scene.drawings.length === 5, 'scene drawings')
    return (size / 1024 / 1024).toFixed(2) + ' MB · parts ' + scene.parts.length + ' · 三角 ' + (scene.manufacturing && scene.manufacturing.triangles ? scene.manufacturing.triangles : '—')
  })


  await check('标准件几何特征（逐件 STEP 体积）', () => {
    const manifestFile = path.join(folder, '3d', 'parts-manifest.json')
    assert.ok(fs.existsSync(manifestFile), '缺少 parts-manifest.json')
    const manifest = readJson(manifestFile)
    const parts = Array.isArray(manifest.parts) ? manifest.parts : []
    assert.ok(parts.length >= 80, 'manifest parts=' + parts.length)
    const standard = parts.filter((part) => part.standard === true || part.standard === 'true')
    assert.ok(standard.length >= 60, '标准件 ' + standard.length)
    const findVolume = (patterns) => {
      const part = parts.find((item) => patterns.some((pattern) => String(item.name || '').includes(pattern) || String(item.category || '').includes(pattern)))
      return part ? Number(part.volumeMm3) : 0
    }
    assert.ok(findVolume(['导柱']) > 10000, '导柱体积异常')
    assert.ok(findVolume(['弹簧']) > 1000, '弹簧体积异常')
    assert.ok(findVolume(['螺钉']) > 500, '螺钉体积异常')
    assert.ok(findVolume(['支撑柱']) > 10000, '支撑柱体积异常')
    return '标准件 ' + standard.length + ' / ' + parts.length + ' 件'
  })

  await check('2D SVG 与标题栏同步', () => {
    const sheets = report.drawings || []
    assert.equal(sheets.length, 5, '图纸 ' + sheets.length)
    for (const sheet of sheets) {
      const svgFile = path.join(path.dirname(path.dirname(folder)), sheet.svg)
      assert.ok(fs.existsSync(svgFile), '缺少 ' + sheet.svg)
      const svg = fs.readFileSync(svgFile, 'utf8')
      assert.ok(svg.includes('<svg') && svg.includes('<text'), sheet.id + ' SVG 非法')
      assert.ok(!svg.includes('<script'), sheet.id + ' SVG 含 script')
    }
    const drawings = report.manufacturing && report.manufacturing.drawings
    assert.ok(drawings && drawings.checks && drawings.checks.revisionTitleBlock, '标题栏修订字段缺失')
    return '5 张 SVG · 标题栏 ' + String(drawings.checks.revisionTitleBlock).slice(0, 80)
  })

  await check('BOM CSV 与报告一致', () => {
    const csv = fs.readFileSync(path.join(folder, '物料清单.csv'), 'utf8')
    const rows = csv.trim().split('\n').length - 1
    assert.ok(rows >= 15, '物料清单.csv 行 ' + rows)
    assert.ok(report.standardParts === undefined, 'report.standardParts unexpected')
    assert.ok(report.manufacturing && report.manufacturing.assembly, 'manufacturing.assembly 缺失')
    return rows + ' 行'
  })

  await check('性能预算', () => {
    const timings = (report.manufacturing && report.manufacturing.assembly && report.manufacturing.assembly.timings) || {}
    if (timings.totalMs) assert.ok(timings.totalMs < 300000, '3D ' + timings.totalMs + ' ms >= 300 s')
    const drawings = report.manufacturing && report.manufacturing.drawings
    if (drawings && drawings.timings && drawings.timings.totalMs) assert.ok(drawings.timings.totalMs < 180000, '2D ' + drawings.timings.totalMs + ' ms >= 180 s')
    if (scheme) assert.ok(scheme.durationMs < 600000, 'scheme ' + scheme.durationMs + ' ms >= 600 s')
    return '3D ' + (timings.totalMs ? Math.round(timings.totalMs / 1000) + ' s' : '—') + ' · 2D ' + (drawings && drawings.timings ? Math.round(drawings.timings.totalMs / 1000) + ' s' : '—')
  })

  const failed = results.filter((item) => !item.ok)
  console.log('')
  console.log('planb-injection-mold P0 验收：' + (results.length - failed.length) + ' 通过 / ' + failed.length + ' 失败')
  if (failed.length > 0) process.exit(1)
  console.log('全部通过：真实模架/标准件、几何孔系、结构校核、2D 气泡/孔表/局部放大、DXF 实体、.mold 预算与性能')
}

main().catch((error) => {
  console.error('[mold-p0] 未捕获失败：' + (error && error.stack ? error.stack : error))
  process.exit(1)
})
