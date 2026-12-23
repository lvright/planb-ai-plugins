#!/usr/bin/env node
/**
 * planb-injection-mold 端到端验收。
 *
 * 覆盖：数据目录、STEP/DXF 产品分析、八工具注册（含 mold_cae）与全链路方案、设计/BOM/工艺/报价自洽
 *（含规则区间、置信度、成本驱动项、估算假设与供应商询价包的自洽与确定性）、
 * 2D 图纸 DXF 可读、3D STEP/STL 可重新导入、.mold schema 与体积、错误分支与只读权限、
 * 客户端 bundle 注册与体积。缺少 Python 几何依赖时退出码 2，与仓库其它验收脚本一致。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { auditDrawingFolder } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const hostDir = path.join(pluginRoot, 'host')
const outRoot = path.join('/tmp', 'planb-injection-mold-verify')
const workspace = path.join(outRoot, 'workspace')
const fixturesDir = path.join(workspace, 'fixtures')
const results = []
let passed = 0

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true, detail })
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

function formatBytes(bytes) {
  return (bytes / 1024).toFixed(1) + ' KB'
}

function runPython(command, args, options = {}) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    timeout: options.timeout || 300000,
    env: pythonEnv(),
    windowsHide: true,
  })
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

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

async function loadHostModule(name) {
  return await import(pathToFileURL(path.join(hostDir, name + '.js')).href)
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8')
}

function pythonEval(command, code, args = []) {
  const scriptFile = path.join(outRoot, 'python-eval-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '.py')
  fs.writeFileSync(scriptFile, code, 'utf8')
  const result = runPython(command, [scriptFile, ...args], { timeout: 240000 })
  fs.rmSync(scriptFile, { force: true })
  return result
}

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
  fs.mkdirSync(fixturesDir, { recursive: true })
  console.log('planb-injection-mold 验收 · 输出目录 ' + outRoot)

  const python = resolvePython()
  if (!python) {
    console.error('[mold] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy / fitz），退出码 2')
    process.exit(2)
  }
  console.log('[mold] Python: ' + python)

  // 夹具
  const fixtureScript = path.join(pluginRoot, 'benchmark', 'fixtures', 'make-fixtures.py')
  const fixtureRun = runPython(python, [fixtureScript, fixturesDir])
  const marker = String(fixtureRun.stdout || '').lastIndexOf('PLANB_MOLD_FIXTURES ')
  assert.ok(marker >= 0, '夹具生成失败：' + (fixtureRun.stderr || '').slice(-500))
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(marker + 'PLANB_MOLD_FIXTURES '.length).split('\n')[0])
  assert.ok(fixturePayload.ok, '夹具生成失败：' + JSON.stringify(fixturePayload))
  pass('夹具生成', 'STEP ' + fixturePayload.step.bbox.join('×') + ' mm / DXF ' + formatBytes(fixturePayload.dxf.size))

  const catalog = await loadHostModule('catalog')
  const schemeModule = await loadHostModule('scheme')
  const analyzeModule = await loadHostModule('analyze')
  const previewModule = await loadHostModule('preview')
  const host = await loadHostModule('index')

  const env = {
    workspacePath: workspace,
    pluginDir: pluginRoot,
    pythonPath: python,
    timeoutMs: 300000,
    logger: logger(),
    workDir: path.join(workspace, 'mold', 'analyze-only'),
  }

  // 分析：STEP
  const stepPath = fixturePayload.step.path
  const analysisStep = await analyzeModule.analyzeInput({ path: stepPath, material: 'ABS', name: 'verify-step' }, env)
  await check('STEP 产品分析', () => {
    assert.equal(analysisStep.ok, true, analysisStep.error)
    const product = analysisStep.analysis.product
    assert.ok(product.bboxMm.x > 115 && product.bboxMm.x < 125, 'bbox.x=' + product.bboxMm.x)
    assert.ok(product.bboxMm.y > 75 && product.bboxMm.y < 85, 'bbox.y=' + product.bboxMm.y)
    assert.ok(product.bboxMm.z > 15 && product.bboxMm.z < 21, 'bbox.z=' + product.bboxMm.z)
    assert.ok(product.volumeMm3 > 50000, 'volume=' + product.volumeMm3)
    assert.ok(product.holes.length >= 4, 'holes=' + product.holes.length)
    assert.ok(product.wallThicknessMm.mean > 0)
    assert.ok(Array.isArray(analysisStep.analysis.risks))
    assert.ok(analysisStep.analysis.productMeshPath && fs.existsSync(analysisStep.analysis.productMeshPath), 'product mesh missing')
    return 'bbox ' + product.bboxMm.x.toFixed(1) + '×' + product.bboxMm.y.toFixed(1) + '×' + product.bboxMm.z.toFixed(1) +
      ' mm · ' + product.holes.length + ' 孔 · 壁厚 ' + product.wallThicknessMm.mean.toFixed(2) + ' mm · ' + analysisStep.analysis.risks.length + ' 风险'
  })

  // 分析：DXF（带厚度）
  const dxfPath = fixturePayload.dxf.path
  const analysisDxf = await analyzeModule.analyzeInput({ path: dxfPath, material: 'ABS', thicknessMm: 3, name: 'verify-dxf' }, { ...env, workDir: path.join(workspace, 'mold', 'analyze-dxf') })
  await check('DXF 图纸分析', () => {
    assert.equal(analysisDxf.ok, true, analysisDxf.error)
    assert.equal(analysisDxf.analysis.source.base, '2d')
    assert.ok(analysisDxf.analysis.drawing && analysisDxf.analysis.drawing.outline.length >= 4, 'outer outline missing')
    assert.ok(analysisDxf.analysis.product.bboxMm.z > 2.5 && analysisDxf.analysis.product.bboxMm.z < 3.5, 'thickness=' + analysisDxf.analysis.product.bboxMm.z)
    assert.ok(analysisDxf.analysis.drawing.holes.length >= 4, 'holes=' + analysisDxf.analysis.drawing.holes.length)
    return '轮廓 ' + analysisDxf.analysis.drawing.outline.length + ' 点 · ' + analysisDxf.analysis.drawing.holes.length + ' 孔 · 厚度 ' + analysisDxf.analysis.product.bboxMm.z.toFixed(2) + ' mm'
  })

  // 分析：DXF 无厚度 → 2.5 mm 假设
  const analysisDxfAssume = await analyzeModule.analyzeInput({ path: dxfPath, name: 'verify-dxf-assume' }, { ...env, workDir: path.join(workspace, 'mold', 'analyze-dxf-assume') })
  await check('DXF 厚度缺失按 2.5 mm 假设并警告', () => {
    assert.equal(analysisDxfAssume.ok, true, analysisDxfAssume.error)
    const warnings = [...(analysisDxfAssume.warnings || []), ...((analysisDxfAssume.analysis.source && analysisDxfAssume.analysis.source.warnings) || [])]
    assert.ok(warnings.some((item) => String(item).includes('2.5')), 'no 2.5mm warning: ' + warnings.join(' / '))
    return warnings.find((item) => String(item).includes('2.5'))
  })

  // 工具注册与全链路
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
  const dispose = host.apply(ctx, { pythonPath: python, outputSubdir: 'mold', region: 'shenzhen', defaultMaterial: 'ABS' })
  await check('注册 8 个模具工具（含 mold_cae）', () => {
    const names = Object.keys(tools).sort()
    assert.deepEqual(names, ['mold_2d_drawings', 'mold_3d_build', 'mold_cae', 'mold_input_analyze', 'mold_quote', 'mold_reference', 'mold_scheme_generate', 'mold_standard_parts'])
    return names.join('、')
  })

  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  const schemeResult = await tools.mold_scheme_generate.run({
    path: 'fixtures/product-plate.step',
    name: 'verify-step',
    material: 'ABS',
    detail: 'schematic',
    quantity: 50000,
    region: 'shenzhen',
    overwrite: true,
  }, runCtx)
  await check('全链路生成模具方案', () => {
    assert.equal(schemeResult.ok, true, schemeResult.error)
    assert.match(String(schemeResult.output), /模具方案已生成/)
    assert.ok(Array.isArray(schemeResult.deliverables) && schemeResult.deliverables.length >= 6, 'deliverables=' + (schemeResult.deliverables || []).length)
    return String(schemeResult.output).split('\n').slice(0, 3).join(' / ')
  })

  const folder = path.join(workspace, 'mold', 'verify-step')
  const sceneFile = path.join(folder, '模具方案.mold')
  const reportFile = path.join(folder, 'report.json')
  const report = fs.existsSync(reportFile) ? readJson(reportFile) : null
  const scene = fs.existsSync(sceneFile) ? readJson(sceneFile) : null

  await check('交付文件名统一中文，不含旧英文文件名与内部实现措辞', () => {
    const expectedFiles = [
      '模具方案.mold', '方案说明书.md', '方案报告.html', '工艺说明.md', '报价单.md', '供应商询价包.md',
      '物料清单.csv', '标准件清单.csv', '工艺路线.csv', '报价明细.csv', 'input/产品分析说明.md',
      '3d/模具装配.step', '3d/模具装配.stl', '3d/等轴测图.svg',
    ]
    for (const relative of expectedFiles) {
      assert.ok(fs.existsSync(path.join(folder, relative)), '缺少中文交付名：' + relative)
    }
    for (const oldName of ['scheme.md', 'report.html', 'process.md', 'quote.md', 'rfq.md', 'bom.csv', 'standard-parts.csv', 'process.csv', 'quote.csv', 'input/input-report.md', '3d/mold-assembly.step', '3d/mold-assembly.stl', '3d/isometric.svg']) {
      assert.ok(!fs.existsSync(path.join(folder, oldName)), '仍生成旧英文文件名：' + oldName)
    }
    const deliverables = (schemeResult.deliverables || []).map((item) => item.name)
    for (const name of ['模具方案.mold', '方案说明书.md', '方案报告.html', '报价单.md', '物料清单.csv', '工艺路线.csv']) {
      assert.ok(deliverables.includes(name), '交付物列表缺少：' + name)
    }
    for (const forbidden of ['report.json', 'machining-plan.json', 'assembly-report.json', 'parts-manifest.json', 'input/analysis.json']) {
      assert.ok(!deliverables.includes(forbidden), '交付物列表误把内部文件当交付物：' + forbidden)
    }
    const docs = ['方案说明书.md', '方案报告.html', '工艺说明.md', '报价单.md', '供应商询价包.md', 'input/产品分析说明.md']
    for (const file of docs) {
      const content = fs.readFileSync(path.join(folder, file), 'utf8')
      assert.doesNotMatch(content, /\bPython\b|\bJSON\b|schema|HLR|XCAF|report\.json|machining-plan\.json|assembly-report\.json|detail=/i, file + ' 含内部实现措辞')
    }
    assert.doesNotMatch(String(schemeResult.output || ''), /\bPython\b|\bJSON\b|schema|HLR|XCAF|report\.json|machining-plan\.json|assembly-report\.json|mold_scheme_generate/, '工具返回文本含技术实现措辞')
    return expectedFiles.length + ' 个中文交付文件 · 交付物列表无内部文件'
  })

  await check('方案报告与设计自洽', () => {
    assert.ok(report, 'report.json missing')
    assert.equal(report.schema, 'planb-mold/report/v1')
    const design = report.design
    assert.ok(design.cavity.count >= 1)
    assert.ok(design.moldBase && design.moldBase.wMm >= 150 && design.moldBase.lMm >= 150, 'mold base missing')
    assert.ok(design.moldBase.plateStack.cavityPlateMm >= 20)
    assert.ok(design.inserts.length >= 2, 'inserts=' + design.inserts.length)
    assert.ok(design.cooling.circuits.length >= 1)
    assert.ok(design.ejection.pinSummary.count >= 4, 'ejector pins=' + design.ejection.pinSummary.count)
    assert.ok(design.standardParts.length >= 10, 'BOM=' + design.standardParts.length)
    assert.ok(report.process.route.length >= 12, 'process=' + report.process.route.length)
    assert.ok(report.process.leadTimeDays >= 15 && report.process.leadTimeDays <= 70, 'leadTime=' + report.process.leadTimeDays)
    return design.cavity.count + ' 腔 · ' + design.moldBase.code + ' · BOM ' + design.standardParts.length + ' 项 · ' + report.process.route.length + ' 工序 / ' + report.process.leadTimeDays + ' 天'
  })

  await check('BOM 金额与工艺金额自洽', () => {
    const parts = report.design.standardParts
    for (const item of parts) {
      assert.ok(Math.abs(Number(item.amountCny) - Number(item.qty) * Number(item.unitPriceCny)) < 0.02, 'BOM amount mismatch: ' + item.name)
    }
    const route = report.process.route
    for (const item of route) {
      assert.ok(Math.abs(Number(item.amountCny) - (Number(item.setupHours) + Number(item.runHours)) * Number(item.rateCnyPerHour)) < 0.5, 'process amount mismatch: ' + item.operation)
    }
    const bomTotal = parts.reduce((sum, item) => sum + Number(item.amountCny), 0)
    return 'BOM ¥' + bomTotal.toFixed(0) + ' · 工艺 ¥' + report.process.totalAmountCny.toFixed(0)
  })

  await check('报价明细求和等于总价', () => {
    const cost = report.cost
    const lineSum = cost.lines.reduce((sum, item) => sum + Number(item.amountCny), 0)
    const groupSum = cost.groups.reduce((sum, group) => sum + Number(group.amountCny), 0)
    assert.ok(cost.totalCny > 10000, 'total too low: ' + cost.totalCny)
    const explained = Number(cost.directCostCny) + Number(cost.managementCny) + Number(cost.riskReserveCny) + Number(cost.profitCny) + Number(cost.taxCny)
    assert.ok(Math.abs(explained - Number(cost.totalCny)) < 1, 'breakdown ' + explained + ' != total ' + cost.totalCny)
    assert.ok(Math.abs(lineSum - Number(cost.directCostCny)) < 1, 'lines ' + lineSum + ' != direct ' + cost.directCostCny)
    assert.ok(Math.abs(groupSum - Number(cost.totalCny)) < 1, 'groups ' + groupSum + ' != total ' + cost.totalCny)
    assert.ok(cost.sensitivity.length >= 3, 'sensitivity=' + cost.sensitivity.length)

    // 规则区间、置信度、成本驱动、估算假设与供应商询价包（确定性，不随机）
    const range = cost.estimateRange
    assert.ok(range && typeof range === 'object', 'estimateRange 缺失')
    assert.ok(Number.isFinite(Number(range.lowCny)) && Number(range.lowCny) > 0, 'range.lowCny=' + range.lowCny)
    assert.ok(Number.isFinite(Number(range.highCny)) && Number(range.highCny) > Number(range.lowCny), 'range.highCny=' + range.highCny)
    assert.ok(Math.abs(Number(range.typicalCny) - Number(cost.totalCny)) < 0.01, 'typical ' + range.typicalCny + ' != total ' + cost.totalCny)
    assert.ok(Number(range.lowCny) < Number(range.typicalCny) && Number(range.typicalCny) < Number(range.highCny), 'range not ordered')
    assert.equal(range.method, '规则区间')
    assert.ok(['low', 'medium', 'high'].includes(String(range.confidence)), 'confidence=' + range.confidence)
    assert.ok(Array.isArray(range.basis) && range.basis.length >= 3, 'range.basis=' + (range.basis || []).length)
    assert.ok(Array.isArray(range.factors) && range.factors.length >= 1, 'range.factors=' + (range.factors || []).length)
    const drivers = cost.drivers
    assert.ok(Array.isArray(drivers) && drivers.length >= 6, 'drivers=' + (drivers || []).length)
    for (const driver of drivers) {
      assert.ok(driver.id && driver.name, 'driver id/name missing')
      assert.ok(Number.isFinite(Number(driver.amountCny)) && Number.isFinite(Number(driver.sharePct)), 'driver amount/share invalid: ' + JSON.stringify(driver))
      assert.ok(typeof driver.note === 'string' && driver.note.length > 0, 'driver note missing: ' + driver.id)
    }
    for (const id of ['material', 'standard-parts', 'machining', 'design', 'trial', 'overhead', 'profit', 'tax']) {
      assert.ok(drivers.some((driver) => driver.id === id), 'drivers 缺少 ' + id)
    }
    for (let index = 1; index < drivers.length; index += 1) {
      assert.ok(Number(drivers[index - 1].amountCny) >= Number(drivers[index].amountCny), 'drivers 未按金额降序')
    }
    assert.ok(Array.isArray(cost.assumptions) && cost.assumptions.length >= 6, 'assumptions=' + (cost.assumptions || []).length)
    const rfq = cost.rfq
    assert.ok(rfq && typeof rfq === 'object', 'rfq 缺失')
    assert.equal(rfq.schema, 'planb-mold/rfq/v1')
    assert.ok(Array.isArray(rfq.parts) && rfq.parts.length >= 6, 'rfq.parts=' + (rfq.parts || []).length)
    for (const row of rfq.parts) {
      assert.ok(row.item && Number.isFinite(Number(row.amountCny)), 'rfq part row invalid: ' + JSON.stringify(row))
    }
    assert.ok(Array.isArray(rfq.keyRequirements) && rfq.keyRequirements.length >= 6, 'rfq.keyRequirements=' + (rfq.keyRequirements || []).length)
    assert.ok(Array.isArray(rfq.quoteBasis.scopeIncludes) && rfq.quoteBasis.scopeIncludes.length >= 3, 'rfq scopeIncludes missing')
    assert.ok(Array.isArray(rfq.quoteBasis.scopeExcludes) && rfq.quoteBasis.scopeExcludes.length >= 3, 'rfq scopeExcludes missing')
    assert.equal(rfq.quoteBasis.currency, 'CNY')
    assert.ok(Number(rfq.delivery.leadTimeDays) >= 1, 'rfq delivery missing')
    assert.ok(typeof rfq.markdown === 'string' && rfq.markdown.includes('模具询价包') && rfq.markdown.includes('供应商报价表'), 'rfq markdown invalid')
    assert.deepEqual(JSON.parse(JSON.stringify(rfq)), rfq, 'rfq 不可 JSON 序列化')
    const quoteMd = fs.readFileSync(path.join(folder, '报价单.md'), 'utf8')
    for (const marker of ['估算区间与置信度', '成本驱动项', '估算假设', '置信度', '规则估算，不是厂商报价']) {
      assert.ok(quoteMd.includes(marker), '报价单.md 缺少 ' + marker)
    }
    const quoteHtml = fs.readFileSync(path.join(folder, '方案报告.html'), 'utf8')
    assert.ok(quoteHtml.includes('估算区间与置信度') && quoteHtml.includes('成本驱动项') && quoteHtml.includes('估算假设'), '方案报告.html 缺少报价新区间章节')
    return '¥' + Number(cost.totalCny).toFixed(0) + ' · 直接成本 ¥' + Number(cost.directCostCny).toFixed(0) + ' · ' + cost.sensitivity.length + ' 组敏感性' +
      ' · 区间 ' + Number(range.lowCny).toFixed(0) + '–' + Number(range.highCny).toFixed(0) + '（' + range.confidence + '）' +
      ' · ' + drivers.length + ' 驱动项 · RFQ ' + rfq.parts.length + ' 行'
  })

  await check('2D 图纸文件齐全并包含 SVG', () => {
    assert.ok(Array.isArray(report.drawings) && report.drawings.length === 5, 'drawings=' + (report.drawings || []).length)
    for (const sheet of report.drawings) {
      const dxf = path.join(folder, sheet.dxf)
      const svg = path.join(folder, sheet.svg)
      assert.ok(fs.existsSync(dxf), 'missing ' + sheet.dxf)
      assert.ok(fs.existsSync(svg), 'missing ' + sheet.svg)
      const dxfStat = fs.statSync(dxf)
      const svgText = fs.readFileSync(svg, 'utf8')
      assert.ok(dxfStat.size > 5000, sheet.id + ' dxf too small ' + dxfStat.size)
      assert.ok(svgText.includes('<svg') && svgText.includes('<text'), sheet.id + ' svg invalid')
    }
    return report.drawings.map((sheet) => sheet.id).join('、')
  })

  await check('排版审计（P0 warning）：互压/压线/越界/字号', () => {
    return auditDrawingFolder(python, [path.join(folder, 'drawings')], {
      requireZero: ['text-line', 'text-overlap', 'outside-frame', 'small-font'],
    })
  })

  await check('2D 图纸 DXF 可被 ezdxf 读取且图层/实体有效', () => {
    const code = [
      'import json, sys',
      'import ezdxf',
      'files = json.loads(sys.argv[1])',
      'report = []',
      'for item in files:',
      '    doc = ezdxf.readfile(item["path"])',
      '    msp = doc.modelspace()',
      '    layers = sorted(layer.dxf.name for layer in doc.layers)',
      '    report.append({"id": item["id"], "entities": len(msp), "layers": layers})',
      'print("DXF_CHECK " + json.dumps(report, ensure_ascii=False))',
    ].join('\n')
    const payload = report.drawings.map((sheet) => ({ id: sheet.id, path: path.join(folder, sheet.dxf) }))
    const result = pythonEval(python, code, [JSON.stringify(payload)])
    const index = String(result.stdout || '').lastIndexOf('DXF_CHECK ')
    assert.ok(index >= 0, 'ezdxf check failed: ' + (result.stderr || '').slice(-500))
    const parsed = JSON.parse(String(result.stdout).slice(index + 'DXF_CHECK '.length).split('\n')[0])
    for (const item of parsed) {
      assert.ok(item.entities > 60, item.id + ' entities=' + item.entities)
      for (const layer of ['OUTLINE', 'FRAME', 'TITLE', 'DIM']) {
        assert.ok(item.layers.includes(layer), item.id + ' missing layer ' + layer)
      }
    }
    return parsed.map((item) => item.id + ':' + item.entities).join(' · ')
  })

  await check('3D 装配 STEP/STL 可重新导入', () => {
    const stepFile = path.join(folder, '3d', '模具装配.step')
    const stlFile = path.join(folder, '3d', '模具装配.stl')
    assert.ok(fs.existsSync(stepFile), 'STEP missing')
    assert.ok(fs.existsSync(stlFile), 'STL missing')
    assert.ok(fs.statSync(stlFile).size > 5000, 'STL too small')
    const code = [
      'import json, sys',
      'import cadquery as cq',
      'shape = cq.importers.importStep(sys.argv[1]).val()',
      'box = shape.BoundingBox()',
      'print("STEP_CHECK " + json.dumps({"x": box.xlen, "y": box.ylen, "z": box.zlen, "volume": shape.Volume()}))',
    ].join('\n')
    const result = pythonEval(python, code, [stepFile])
    const index = String(result.stdout || '').lastIndexOf('STEP_CHECK ')
    assert.ok(index >= 0, 'STEP re-import failed: ' + (result.stderr || '').slice(-500))
    const box = JSON.parse(String(result.stdout).slice(index + 'STEP_CHECK '.length).split('\n')[0])
    const design = report.design
    assert.ok(box.x > design.moldBase.wMm * 0.5 && box.x < design.moldBase.wMm * 2, 'STEP x=' + box.x)
    assert.ok(box.y > design.moldBase.lMm * 0.5 && box.y < design.moldBase.lMm * 2, 'STEP y=' + box.y)
    assert.ok(box.z > 50, 'STEP z=' + box.z)
    return 'STEP ' + box.x.toFixed(0) + '×' + box.y.toFixed(0) + '×' + box.z.toFixed(0) + ' mm · STL ' + formatBytes(fs.statSync(stlFile).size)
  })

  await check('.mold 预览 schema、网格与体积上限', () => {
    assert.ok(scene, '.mold missing')
    assert.equal(scene.schema, 'planb-mold/scene/v1')
    assert.ok(scene.summary.cavityCount >= 1)
    assert.ok(Array.isArray(scene.parts) && scene.parts.length >= 6, 'parts=' + (scene.parts || []).length)
    const totalVertices = scene.parts.reduce((sum, part) => sum + Number(part.mesh.vertexCount || 0), 0)
    assert.ok(totalVertices > 200, 'vertices=' + totalVertices)
    assert.ok(Array.isArray(scene.drawings) && scene.drawings.length >= 1, 'drawings=' + (scene.drawings || []).length)
    assert.ok(scene.drawings[0].svg.includes('<svg'))
    assert.ok(Array.isArray(scene.bom) && scene.bom.length >= 15)
    assert.ok(Array.isArray(scene.process) && scene.process.length >= 12)
    assert.ok(Number(scene.cost.totalCny) > 10000)
    const bytes = fs.statSync(sceneFile).size
    assert.ok(bytes <= 2 * 1024 * 1024, 'scene too large ' + formatBytes(bytes))
    return formatBytes(bytes) + ' · ' + scene.parts.length + ' 零件 · ' + totalVertices + ' 顶点 · 图纸 ' + scene.drawings.length
  })

  await check('mold_3d_build 重建 3D', async () => {
    const result = await tools.mold_3d_build.run({ scheme: 'mold/verify-step/模具方案.mold' }, runCtx)
    assert.equal(result.ok, true, result.error)
    assert.ok((result.deliverables || []).length >= 1)
    const sceneAfter = readJson(sceneFile)
    assert.ok(sceneAfter.parts.length >= 6)
    return (result.deliverables || []).map((item) => item.name).join('、')
  })

  await check('mold_2d_drawings 重出图纸', async () => {
    const result = await tools.mold_2d_drawings.run({ scheme: 'mold/verify-step/模具方案.mold' }, runCtx)
    assert.equal(result.ok, true, result.error)
    assert.ok((result.deliverables || []).length >= 8, 'drawings deliverables=' + (result.deliverables || []).length)
    return (result.deliverables || []).length + ' 个图纸交付物'
  })

  const quoteA = await tools.mold_quote.run({ scheme: 'mold/verify-step/模具方案.mold', quantity: 200000, region: 'suzhou' }, runCtx)
  const reportAfterQuote = readJson(reportFile)
  const totalA = Number(reportAfterQuote.cost.totalCny)
  const quotedRange = reportAfterQuote.cost.estimateRange
  await check('mold_quote 按数量/地区重算报价', () => {
    assert.equal(quoteA.ok, true, quoteA.error)
    assert.notEqual(Math.round(totalA), Math.round(Number(report.cost.totalCny)), '报价没有变化')
    assert.equal(reportAfterQuote.options.region, 'suzhou')
    assert.equal(Number(reportAfterQuote.options.quantity), 200000)
    assert.ok(quotedRange && Number(quotedRange.lowCny) > 0 && Number(quotedRange.highCny) > Number(quotedRange.lowCny), '重算后区间缺失')
    assert.ok(Math.abs(Number(quotedRange.typicalCny) - totalA) < 0.01, '重算后区间典型值与总价不一致')
    assert.ok(Math.round(Number(quotedRange.typicalCny)) !== Math.round(Number(report.cost.estimateRange.typicalCny)), '区间未随数量/地区变化')
    return '新总价 ¥' + totalA.toFixed(0) + '（原 ¥' + Number(report.cost.totalCny).toFixed(0) + '）· 区间 ' +
      Number(quotedRange.lowCny).toFixed(0) + '–' + Number(quotedRange.highCny).toFixed(0) + '（' + quotedRange.confidence + '）'
  })

  await check('报价确定性（同参数两次结果一致）', async () => {
    const quoteB = await tools.mold_quote.run({ scheme: 'mold/verify-step/模具方案.mold', quantity: 200000, region: 'suzhou' }, runCtx)
    assert.equal(quoteB.ok, true, quoteB.error)
    const reportB = readJson(reportFile)
    assert.equal(Math.round(Number(reportB.cost.totalCny)), Math.round(totalA))
    assert.deepEqual(reportB.cost.estimateRange, quotedRange, '区间不确定：同参数两次结果不一致')
    assert.deepEqual(reportB.cost.drivers, reportAfterQuote.cost.drivers, '驱动项不确定：同参数两次结果不一致')
    assert.deepEqual(reportB.cost.rfq, reportAfterQuote.cost.rfq, '询价包不确定：同参数两次结果不一致')
    const quoteMdB = fs.readFileSync(path.join(folder, '报价单.md'), 'utf8')
    assert.ok(quoteMdB.includes(totalA.toFixed(2)), '报价单.md 未写入重算后的总价')
    assert.ok(quoteMdB.includes('成本驱动项') && quoteMdB.includes('估算假设'), '报价单.md 重算后缺少新区间章节')
    return '¥' + Math.round(totalA) + ' · 区间 ' + Number(quotedRange.lowCny).toFixed(0) + '–' + Number(quotedRange.highCny).toFixed(0) + ' 完全一致'
  })

  await check('mold_standard_parts 与 mold_reference', async () => {
    const parts = await tools.mold_standard_parts.run({ category: 'ejector-pin', diameterMm: 4, limit: 5 }, runCtx)
    assert.equal(parts.ok, true, parts.error)
    assert.ok(String(parts.output).includes('|'), 'no table')
    const reference = await tools.mold_reference.run({}, runCtx)
    assert.equal(reference.ok, true, reference.error)
    assert.ok(String(reference.output).includes('输入格式'))
    assert.ok(String(reference.output).includes('能力边界'))
    return '目录 ' + String(parts.output).split('\n').length + ' 行 · 参考 ' + String(reference.output).length + ' 字'
  })

  await check('错误分支与只读权限', async () => {
    const missing = await tools.mold_scheme_generate.run({ path: 'fixtures/not-exist.step' }, runCtx)
    assert.equal(missing.ok, false)
    assert.match(String(missing.error), /找不到/)
    const nothing = await tools.mold_scheme_generate.run({ name: 'x' }, runCtx)
    assert.equal(nothing.ok, false)
    assert.match(String(nothing.error), /产品图纸|产品分析结果/)
    assert.doesNotMatch(String(nothing.error), /\bpath\b|\banalysis\b|\bPython\b|\bJSON\b|schema/i)
    const badScheme = await tools.mold_3d_build.run({ scheme: 'mold/none.mold' }, runCtx)
    assert.equal(badScheme.ok, false)
    const readonly = await tools.mold_input_analyze.run({ path: 'fixtures/product-plate.step' }, { workspacePath: workspace, permission: 'readonly' })
    assert.equal(readonly.ok, false)
    assert.match(String(readonly.error), /只读/)
    return '缺文件 / 缺参数 / 非法方案 / 只读 均按预期失败'
  })

  await check('客户端 bundle 注册与体积', () => {
    const bundle = path.join(pluginRoot, 'client', 'index.js')
    assert.ok(fs.existsSync(bundle), 'client/index.js missing（先运行构建脚本）')
    const stat = fs.statSync(bundle)
    assert.ok(stat.size < 2 * 1024 * 1024, 'bundle too large ' + formatBytes(stat.size))
    const text = fs.readFileSync(bundle, 'utf8')
    assert.ok(text.includes('__ModuleLoader__.load'), 'missing module loader registration')
    assert.ok(text.includes("id: 'planb-injection-mold'") || text.includes('id:"planb-injection-mold"'), 'missing plugin id')
    assert.ok(text.includes('mold-preview'), 'missing preview provider id')
    const syntax = spawnSync(process.execPath, ['--check', bundle], { encoding: 'utf8' })
    assert.equal(syntax.status, 0, 'client bundle syntax error: ' + String(syntax.stderr).slice(-300))
    return formatBytes(stat.size)
  })

  await check('清理工具注册', () => {
    if (typeof dispose === 'function') dispose()
    assert.equal(Object.keys(tools).length, 0)
    return 'disposer 已释放全部工具'
  })

  const failures = results.filter((item) => !item.ok)
  console.log('')
  console.log('planb-injection-mold 验收：' + passed + ' 通过 / ' + failures.length + ' 失败')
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
