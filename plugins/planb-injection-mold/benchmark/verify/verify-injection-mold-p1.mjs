#!/usr/bin/env node
/**
 * planb-injection-mold P1 验收：机构级滑块/斜顶、热流道、冷却与运动/间隙校核。
 *
 * 默认在 /tmp/planb-injection-mold-p1-verify 生成一份 detail=machining 方案后断言：
 * 机构触发与几何、行程/角度/全行程最小间隙、热喷嘴同轴与碰撞、隔水片/喷泉管/集水块、
 * 机构 BOM 一致性、3D 机构实体、2D 机构剖视、.mold 预算、校核器降级与 P0 旧回归兼容。
 * 也可用 --reuse <scheme-folder> 复用已生成目录（例如验收产物）。缺少 Python 几何依赖退出码 2。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { childEnv, resolvePython } from '../../host/python.js'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const args = process.argv.slice(2)
const reuseIndex = args.indexOf('--reuse')
const reuseFolder = reuseIndex >= 0 ? path.resolve(args[reuseIndex + 1] || '') : ''
const motionOnly = args.includes('--motion')
const defaultRoot = motionOnly && !reuseFolder
  ? fs.mkdtempSync(path.join(os.tmpdir(), 'planb-injection-motion-'))
  : path.join('/tmp', 'planb-injection-mold-p1-verify')
const outRoot = reuseFolder ? path.dirname(path.dirname(reuseFolder)) : defaultRoot
const results = []
const metrics = {}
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

function rounds(value, digits = 2) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  const factor = Math.pow(10, digits)
  return Math.round(number * factor) / factor
}

function runPython(command, scriptArgs, timeout = 300000) {
  const env = childEnv({ PYTHONDONTWRITEBYTECODE: '1' })
  return spawnSync(command, scriptArgs, { encoding: 'utf8', timeout, env, windowsHide: true })
}

function logger() {
  return { info() {}, warn() {}, error() {}, debug() {}, audit() {} }
}

async function loadHost(name) {
  return await import(pathToFileURL(path.join(pluginRoot, 'host', name + '.js')).href)
}

/** 组合夹具：深腔 100×80×150 提供冷却隔水片/集水块触发条件，侧孔 Φ8 + 横向凸台 Φ12 触发滑块与斜顶。 */
function writeFixtureScript() {
  const file = path.join(outRoot, 'make-p1-fixture.py')
  const code = [
    'import json',
    'import os',
    'import sys',
    '',
    'def build(path):',
    '    import cadquery as cq',
    '    outer = cq.Workplane("XY").box(100, 80, 150, centered=(True, True, False))',
    '    inner = cq.Workplane("XY").box(80, 60, 132, centered=(True, True, False)).translate((0, 0, 132))',
    '    part = outer.cut(inner)',
    '    side_hole = cq.Workplane("YZ").workplane(offset=-50).center(0, 75).circle(4).extrude(100)',
    '    part = part.cut(side_hole)',
    '    side_boss = (cq.Workplane("XZ").workplane(offset=0).center(0, 75).circle(6).extrude(-12).translate((0, 40, 0)))',
    '    part = part.union(side_boss)',
    '    cq.exporters.export(part, path)',
    '    box = part.val().BoundingBox()',
    '    return {"bbox": [box.xlen, box.ylen, box.zlen], "volume": part.val().Volume()}',
    '',
    'def main():',
    '    out_dir = os.path.abspath(sys.argv[1])',
    '    os.makedirs(out_dir, exist_ok=True)',
    '    path = os.path.join(out_dir, "product-p1.step")',
    '    print("P1_FIXTURE " + json.dumps({"ok": True, "path": path, **build(path)}, ensure_ascii=False))',
    '',
    'if __name__ == "__main__":',
    '    main()',
  ].join('\n')
  fs.writeFileSync(file, code, 'utf8')
  return file
}

async function generateScheme(python) {
  const workspace = path.join(defaultRoot, 'workspace')
  const fixtures = path.join(workspace, 'fixtures')
  if (!motionOnly) fs.rmSync(defaultRoot, { recursive: true, force: true })
  fs.mkdirSync(fixtures, { recursive: true })
  const fixtureScript = writeFixtureScript()
  const fixtureRun = runPython(python, [fixtureScript, fixtures], 240000)
  const marker = String(fixtureRun.stdout || '').lastIndexOf('P1_FIXTURE ')
  assert.ok(marker >= 0, '夹具生成失败：' + String(fixtureRun.stderr || '').slice(-500))
  const fixturePayload = JSON.parse(String(fixtureRun.stdout).slice(marker + 'P1_FIXTURE '.length).trim())
  assert.equal(fixturePayload.ok, true, '夹具生成异常：' + String(fixturePayload.error || ''))
  metrics.fixtureBbox = fixturePayload.bbox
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
  const scheme = await tools.mold_scheme_generate.run({
    path: 'fixtures/product-p1.step',
    name: 'p1-verify',
    material: 'ABS',
    quantity: 50000,
    cavityCount: 1,
    gateType: 'hot-runner',
    detail: 'machining',
    buildPdf: false,
    overwrite: true,
  }, runCtx)
  assert.equal(scheme.ok, true, '方案生成失败：' + scheme.error)
  metrics.schemeMs = Number(scheme.durationMs) || 0
  return { folder: path.join(workspace, 'mold', 'p1-verify'), scheme }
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
    '    texts = []',
    '    for entity in msp:',
    '        name = entity.dxftype()',
    '        counts[name] = counts.get(name, 0) + 1',
    '        if name == "TEXT":',
    '            texts.append(entity.dxf.text)',
    '        elif name == "MTEXT":',
    '            texts.append(entity.text)',
    '    auditor = doc.audit()',
    '    out.append({"id": item["id"], "counts": counts, "texts": "\\n".join(texts), "auditErrors": len(auditor.errors)})',
    'print("P1_DXF " + json.dumps({"ok": True, "files": out}, ensure_ascii=False))',
  ].join('\n')
  const scriptFile = path.join(outRoot, 'dxf-audit-p1.py')
  fs.writeFileSync(scriptFile, code, 'utf8')
  const result = runPython(python, [scriptFile, payload], 180000)
  assert.equal(result.status, 0, 'DXF 审核失败：' + String(result.stderr || '').slice(-500))
  const line = String(result.stdout || '').split('\n').filter((item) => item.startsWith('P1_DXF ')).pop()
  assert.ok(line, 'DXF 审核没有输出标记')
  return JSON.parse(line.slice('P1_DXF '.length))
}

function planNozzles(plan) {
  const hot = (plan && plan.hotRunner) || {}
  const nozzles = []
  for (const nozzle of Array.isArray(hot.nozzles) ? hot.nozzles : []) nozzles.push(nozzle)
  for (const manifold of Array.isArray(hot.manifolds) ? hot.manifolds : []) {
    for (const nozzle of (manifold && manifold.nozzles) || []) nozzles.push(nozzle)
  }
  return nozzles
}

function planCoolingParts(plan) {
  const cooling = (plan && plan.cooling) || {}
  const circuits = Array.isArray(cooling.circuits) ? cooling.circuits : []
  const baffles = Array.isArray(cooling.baffles) && cooling.baffles.length > 0
    ? cooling.baffles
    : circuits.flatMap((item) => (item && item.baffles) || [])
  const bubblers = Array.isArray(cooling.bubblers) && cooling.bubblers.length > 0
    ? cooling.bubblers
    : circuits.flatMap((item) => (item && item.bubblers) || [])
  return { cooling, circuits, baffles, bubblers }
}

function checkById(validation, id) {
  assert.ok(validation && Array.isArray(validation.checks), 'mechanismValidation.checks 缺失')
  const item = validation.checks.find((entry) => entry && entry.id === id)
  assert.ok(item, '缺少机构校核项 ' + id)
  return item
}

function manifestParts(folder) {
  const file = path.join(folder, '3d', 'parts-manifest.json')
  if (!fs.existsSync(file)) return []
  const payload = readJson(file)
  return Array.isArray(payload.parts) ? payload.parts : []
}

function partNames(parts) {
  return parts.map((part) => String((part && part.name) || '')).join('|')
}

async function main() {
  console.log('planb-injection-mold P1 验收' + (reuseFolder ? '（复用 ' + reuseFolder + '）' : ' · 输出目录 ' + defaultRoot))
  const { command: python } = resolvePython()
  if (!python) {
    console.error('[mold-p1] 缺少 Python 几何依赖（cadquery / OCP / ezdxf / numpy），退出码 2')
    process.exitCode = 2
    return
  }
  console.log('[mold-p1] Python: ' + python)
  let folder = reuseFolder
  let scheme = null
  if (!folder) {
    const generated = await generateScheme(python)
    folder = generated.folder
    scheme = generated.scheme
  }
  if (motionOnly) {
    const result = runPython(python, [path.join(here, 'verify-injection-motion.py'), path.join(folder, '3d')])
    if (result.error) throw result.error
    process.stdout.write(result.stdout)
    process.stderr.write(result.stderr)
    process.exitCode = result.status ?? 1
    return
  }
  const reportFile = path.join(folder, 'report.json')
  const sceneFile = path.join(folder, '模具方案.mold')
  assert.ok(fs.existsSync(reportFile), '缺少 report.json：' + reportFile)
  const report = readJson(reportFile)
  const scene = fs.existsSync(sceneFile) ? readJson(sceneFile) : null
  const planFile = path.join(folder, '3d', 'machining-plan.json')
  const assemblyFile = path.join(folder, '3d', 'assembly-report.json')
  const plan = fs.existsSync(planFile) ? readJson(planFile) : null
  const assembly = fs.existsSync(assemblyFile) ? readJson(assemblyFile) : null
  const design = report.design || {}
  const validation = report.mechanismValidation
  const mechanism = validation && validation.mechanism ? validation.mechanism : {}

  await check('1 · 机构触发与设计字段', () => {
    assert.ok(plan, '缺少 3d/machining-plan.json')
    const undercuts = (((report.analysis || {}).product || {}).undercuts) || []
    assert.ok(Array.isArray(undercuts) && undercuts.length >= 2, '倒扣候选 ' + undercuts.length)
    assert.ok(undercuts.some((item) => String(item.kind) === 'side-hole'), '未识别侧向孔倒扣')
    assert.ok(Array.isArray(plan.sliders) && plan.sliders.length >= 1, 'plan.sliders=' + ((plan.sliders || []).length))
    assert.ok(Array.isArray(plan.lifters) && plan.lifters.length >= 1, 'plan.lifters=' + ((plan.lifters || []).length))
    const summary = design.mechanismSummary || {}
    assert.ok(summary.sliderCount === plan.sliders.length, 'mechanismSummary.sliderCount=' + summary.sliderCount)
    assert.ok(summary.lifterCount === plan.lifters.length, 'mechanismSummary.lifterCount=' + summary.lifterCount)
    assert.ok(Array.isArray(design.sliders) && design.sliders.length >= 1, 'design.sliders 缺失')
    metrics.sliders = plan.sliders.length
    metrics.lifters = plan.lifters.length
    metrics.undercuts = undercuts.length
    return '倒扣 ' + undercuts.length + ' · 滑块 ' + plan.sliders.length + ' · 斜顶 ' + plan.lifters.length
  })

  await check('2 · 加工计划机构几何字段', () => {
    const slider = plan.sliders[0]
    assert.ok(Number(slider.strokeMm) > 0, 'slider.strokeMm 无效')
    assert.ok(Number(slider.angleDeg) >= 12 && Number(slider.angleDeg) <= 20, '滑块角度 ' + slider.angleDeg)
    for (const key of ['bodySize', 'center', 'insert', 'anglePin', 'slot', 'motion']) {
      assert.ok(slider[key] && typeof slider[key] === 'object', 'slider.' + key + ' 缺失')
    }
    const pin = slider.anglePin
    assert.ok(pin.diaMm > 0 && pin.lengthMm > 0 && pin.plateId, '斜导柱字段不全')
    assert.ok(Array.isArray(pin.holePlateIds) || pin.plateId, '斜导柱模板字段缺失')
    assert.ok(Number(pin.zTopMm) > Number(pin.zBottomMm), '斜导柱孔 Z 范围无效')
    assert.ok(Array.isArray(slider.wearPlates) && slider.wearPlates.length >= 2, '耐磨板 ' + (slider.wearPlates || []).length)
    const samples = (slider.motion && slider.motion.samples) || []
    assert.ok(samples.length >= 5, '滑块运动采样 ' + samples.length + '（要求 ≥5）')
    const lifter = plan.lifters[0]
    assert.ok(Number(lifter.strokeMm) > 0 && Number(lifter.angleDeg) >= 3 && Number(lifter.angleDeg) <= 8, '斜顶行程/角度无效')
    assert.ok(lifter.lifterPin && lifter.lifterPin.diaMm > 0 && lifter.lifterPin.lengthMm > 0, '斜顶杆字段缺失')
    assert.ok(lifter.guideSlot && typeof lifter.guideSlot === 'object', '斜顶导滑槽缺失')
    assert.ok(((lifter.motion && lifter.motion.samples) || []).length >= 5, '斜顶运动采样不足')
    assert.ok(plan.mechanismInputs && Number(plan.mechanismInputs.sliderCount) === plan.sliders.length, 'plan.mechanismInputs 缺失')
    metrics.sliderStroke = Number(slider.strokeMm)
    metrics.sliderAngle = Number(slider.angleDeg)
    metrics.lifterStroke = Number(lifter.strokeMm)
    metrics.lifterAngle = Number(lifter.angleDeg)
    return '滑块 ' + slider.strokeMm + ' mm / ' + slider.angleDeg + '° · 斜顶 ' + lifter.strokeMm + ' mm / ' + lifter.angleDeg + '°'
  })

  await check('3 · 行程与角度校核（倒扣初筛、侧孔抽芯、斜顶顶出）', () => {
    const sliderCheck = checkById(validation, 'slider-stroke')
    assert.equal(sliderCheck.status, 'pass', 'slider-stroke ' + sliderCheck.status + '：' + sliderCheck.detail)
    const lifterCheck = checkById(validation, 'lifter-stroke')
    assert.equal(lifterCheck.status, 'pass', 'lifter-stroke ' + lifterCheck.status + '：' + lifterCheck.detail)
    for (const slider of plan.sliders) {
      const required = Number(slider.undercut && slider.undercut.sizeMm || 0) + 3
      assert.ok(Number(slider.strokeMm) >= required, '滑块 ' + slider.id + ' 行程 ' + slider.strokeMm + ' < ' + required)
      assert.ok(Number(slider.angleDeg) >= 12 && Number(slider.angleDeg) <= 20, '滑块 ' + slider.id + ' 角度超区间')
    }
    const ejectionStroke = Number(((plan.mechanismInputs || {}).strokes || {}).ejectionStrokeMm) || 0
    for (const lifter of plan.lifters) {
      assert.ok(Number(lifter.angleDeg) >= 3 && Number(lifter.angleDeg) <= 8, '斜顶角度超区间')
      if (ejectionStroke > 0) assert.ok(Number(lifter.strokeMm) >= ejectionStroke, '斜顶行程小于顶出行程')
    }
    const slider = plan.sliders[0]
    assert.equal(slider.strokeMm, 15)
    assert.equal(slider.insert.axisVerified, true)
    assert.equal(slider.insert.engagementMm, 100.1158)
    assert.equal(slider.insert.strokeInsufficient, true)
    const engagement = checkById(validation, 'slider-engagement')
    assert.equal(validation.summary.fail, 1)
    assert.deepEqual(validation.checks.filter((item) => item.status === 'fail').map((item) => item.id), ['slider-engagement'])
    assert.equal(engagement.value, slider.strokeMm)
    assert.equal(engagement.limit, slider.insert.engagementMm)
    assert.match(engagement.detail, /15 mm.*100\.1158 mm.*85\.1158 mm.*禁止按当前方案开模/)
    for (const result of [assembly, report.manufacturing.assembly]) {
      assert.equal(result.degraded, true)
      assert.deepEqual(result.sideCoreReview, [slider.id])
    }
    assert.ok(report.manufacturing.review.includes(engagement.detail), '缺少侧型芯复核结论')
    for (const file of ['方案说明书.md', '方案报告.html']) {
      const text = fs.readFileSync(path.join(folder, file), 'utf8')
      assert.ok(text.includes(engagement.detail), file + ' 未写入侧型芯复核结论')
    }
    if (scheme) assert.ok(scheme.output.includes(engagement.detail), '工具未明确禁止开模')
    assert.equal(checkById(scene.manufacturing.mechanismValidation, 'slider-engagement').status, 'fail')
    assert.equal(scene.manufacturing.interference.degraded, true)
    metrics.engagementMm = slider.insert.engagementMm
    return engagement.detail + ' · 斜顶行程 ' + metrics.lifterStroke + ' mm'
  })

  await check('4 · 滑块全行程最小间隙', () => {
    const clearanceCheck = checkById(validation, 'slider-clearance')
    assert.equal(clearanceCheck.status, 'pass', 'slider-clearance ' + clearanceCheck.status + '：' + clearanceCheck.detail)
    const clearances = plan.sliders.map((slider) => Number(slider.motion && slider.motion.minClearanceMm)).filter((value) => Number.isFinite(value))
    assert.ok(clearances.length > 0, '缺少 motion.minClearanceMm')
    const minClearance = Math.min(...clearances)
    assert.ok(minClearance >= 0.5, '全行程最小间隙 ' + minClearance + ' < 0.5 mm')
    assert.ok(Number(mechanism.minSliderClearanceMm) >= 0.5, '.mold 机构最小间隙 ' + mechanism.minSliderClearanceMm)
    for (const slider of plan.sliders) {
      const samples = (slider.motion && slider.motion.samples) || []
      let travel = 0
      for (const sample of samples) {
        const dx = Number(sample.xMm) - Number(samples[0].xMm)
        const dy = Number(sample.yMm) - Number(samples[0].yMm)
        const dz = Number(sample.zMm) - Number(samples[0].zMm)
        travel = Math.max(travel, Math.sqrt(dx * dx + dy * dy + dz * dz))
      }
      assert.ok(Math.abs(travel - Number(slider.strokeMm)) <= Math.max(1, Number(slider.strokeMm) * 0.1), '运动采样未覆盖全行程')
    }
    metrics.minClearance = rounds(minClearance, 3)
    return '最小间隙 ' + rounds(minClearance, 3) + ' mm（阈值 0.5）'
  })

  await check('5 · 斜导柱角度与模板孔间隙', () => {
    const pinCheck = checkById(validation, 'angle-pin-clearance')
    assert.equal(pinCheck.status, 'pass', 'angle-pin-clearance ' + pinCheck.status + '：' + pinCheck.detail)
    const plates = {}
    for (const plate of ((plan.layout || {}).plates || [])) plates[String(plate.id)] = plate
    for (const slider of plan.sliders) {
      const pin = slider.anglePin || {}
      assert.ok(Number(pin.angleDeg) >= 12 && Number(pin.angleDeg) <= 20, '斜导柱角度 ' + pin.angleDeg)
      const plate = plates[String(pin.plateId)]
      assert.ok(plate, '斜导柱模板 ' + pin.plateId + ' 不在板叠')
      assert.ok(Number(pin.zTopMm) <= Number(plate.zTopMm) + 1 && Number(pin.zBottomMm) >= Number(plate.zBottomMm) - 1, '斜导柱孔 Z 超出模板')
      for (const [x, y] of [[Number(pin.entryX), Number(pin.entryY)], [Number(pin.exitX), Number(pin.exitY)]]) {
        assert.ok(Math.abs(x) <= Number(plate.widthMm) / 2 + 1 && Math.abs(y) <= Number(plate.lengthMm) / 2 + 1, '斜导柱孔超出模板外框')
      }
      const span = Math.sqrt(Math.pow(Number(pin.entryX) - Number(pin.exitX), 2) + Math.pow(Number(pin.entryY) - Number(pin.exitY), 2) + Math.pow(Number(pin.zTopMm) - Number(pin.zBottomMm), 2))
      assert.ok(Number(pin.lengthMm) >= span, '斜导柱长度 ' + pin.lengthMm + ' < 跨度 ' + rounds(span, 1))
    }
    return '斜导柱 ' + plan.sliders.length + ' 支，角度 ' + metrics.sliderAngle + '°，模板孔不越界'
  })

  await check('6 · 热流道喷嘴同轴与碰撞', () => {
    const hot = plan.hotRunner || {}
    const manifolds = Array.isArray(hot.manifolds) ? hot.manifolds : []
    const nozzles = []
    for (const manifold of manifolds) {
      for (const nozzle of (manifold && manifold.nozzles) || []) nozzles.push(nozzle)
    }
    for (const nozzle of Array.isArray(hot.nozzles) ? hot.nozzles : []) nozzles.push(nozzle)
    assert.ok(hot.enabled === true, '热流道未启用')
    assert.ok(nozzles.length >= 1, '热喷嘴数量 ' + nozzles.length)
    assert.ok(Array.isArray(hot.thermocouples) && hot.thermocouples.length >= 1, '热电偶缺失')
    assert.ok(hot.connectorBox && typeof hot.connectorBox === 'object', '接线盒缺失')
    assert.ok(Array.isArray(hot.plateCuts) && hot.plateCuts.length >= 2, '热流道模板切除 ' + ((hot.plateCuts || []).length))
    const gates = ((plan.gating || {}).gates) || []
    assert.ok(gates.length >= nozzles.length, '浇口数 ' + gates.length + ' < 喷嘴 ' + nozzles.length)
    let maxDeviation = 0
    for (const nozzle of nozzles) {
      assert.ok(Number(nozzle.tipDiaMm) > 0 && Number(nozzle.gateDiaMm) > 0, '喷嘴浇口直径缺失')
      assert.ok(Number(nozzle.zTipMm) > 0, '喷嘴 zTipMm 缺失')
      assert.ok(nozzle.insertId, '喷嘴 insertId 缺失')
      const gate = gates.find((item) => String(item.cavityLabel) === String(nozzle.insertId)) || gates[nozzles.indexOf(nozzle)]
      assert.ok(gate, '找不到喷嘴对应浇口')
      const deviation = Math.sqrt(Math.pow(Number(nozzle.xMm) - Number(gate.xMm), 2) + Math.pow(Number(nozzle.yMm) - Number(gate.yMm), 2))
      maxDeviation = Math.max(maxDeviation, deviation)
      assert.ok(deviation <= 0.2, '喷嘴 ' + nozzle.id + ' 偏心 ' + rounds(deviation, 3) + ' mm > 0.2')
    }
    const coaxial = checkById(validation, 'hot-runner-nozzle-coaxial')
    assert.equal(coaxial.status, 'pass', 'hot-runner-nozzle-coaxial ' + coaxial.status)
    const clash = checkById(validation, 'hot-runner-clash')
    assert.equal(clash.status, 'pass', 'hot-runner-clash ' + clash.status + '：' + clash.detail)
    const clearances = hot.clearances || {}
    assert.ok(Number(clearances.nozzleToInsertMm) >= 0, '喷嘴/镶件间隙为负')
    assert.ok(Number(clearances.valvePinToNozzleMm) >= 0.02, '阀针/喷嘴间隙 ' + clearances.valvePinToNozzleMm)
    assert.ok(Number(clearances.manifoldToScrewMm) >= 0.5, '分流板/螺钉间隙 ' + clearances.manifoldToScrewMm)
    metrics.nozzles = nozzles.length
    metrics.nozzleDeviation = rounds(maxDeviation, 3)
    return '热喷嘴 ' + nozzles.length + ' · 最大偏心 ' + rounds(maxDeviation, 3) + ' mm · 阀针间隙 ' + clearances.valvePinToNozzleMm + ' mm'
  })

  await check('7 · 冷却隔水片 / 喷泉管 / 集水块与间隙', () => {
    const cooling = plan.cooling || {}
    const circuits = Array.isArray(cooling.circuits) ? cooling.circuits : []
    const baffles = Array.isArray(cooling.baffles) ? cooling.baffles : circuits.flatMap((item) => (item && item.baffles) || [])
    const bubblers = Array.isArray(cooling.bubblers) ? cooling.bubblers : circuits.flatMap((item) => (item && item.bubblers) || [])
    assert.ok(circuits.length >= 1, '冷却回路缺失')
    assert.ok(baffles.length + bubblers.length >= 1, '隔水片/喷泉管未生成')
    for (const item of baffles.concat(bubblers)) {
      assert.ok(Number(item.diaMm) > 0, '隔水片/喷泉管直径缺失')
      assert.ok(Number(item.zTopMm) > Number(item.zBottomMm), '隔水片/喷泉管 Z 范围无效')
    }
    const junction = cooling.junctionBlock || {}
    assert.ok(junction.id && Number(junction.widthMm) > 0 && Number(junction.lengthMm) > 0 && Number(junction.heightMm) > 0, '集水块几何缺失')
    assert.ok(Array.isArray(junction.ports) && junction.ports.length >= 2, '集水块接口 ' + ((junction.ports || []).length))
    assert.ok(Number(cooling.clearanceToInsertsMm) >= 0.5, '冷却与镶件间隙 ' + cooling.clearanceToInsertsMm)
    const coolingCheck = checkById(validation, 'cooling-baffle-clearance')
    assert.equal(coolingCheck.status, 'pass', 'cooling-baffle-clearance ' + coolingCheck.status + '：' + coolingCheck.detail)
    metrics.baffles = baffles.length
    metrics.bubblers = bubblers.length
    metrics.junctionBlocks = junction.id ? 1 : 0
    return '回路 ' + circuits.length + ' · 隔水片 ' + baffles.length + ' · 喷泉管 ' + bubblers.length + ' · 集水块 1 · 间隙 ' + cooling.clearanceToInsertsMm + ' mm'
  })

  await check('8 · 机构 BOM 一致性', () => {
    const bom = Array.isArray(design.standardParts) ? design.standardParts : []
    assert.ok(bom.length >= 15, 'BOM 行 ' + bom.length)
    const keywords = ['滑块', '斜顶', '热流道', '隔水片', '集水块']
    for (const keyword of keywords) {
      assert.ok(bom.some((item) => String(item.name || '').includes(keyword)), 'BOM 缺少 ' + keyword + ' 行')
    }
    for (const item of bom) {
      if (!keywords.some((keyword) => String(item.name || '').includes(keyword))) continue
      assert.ok(item.standard, '机构 BOM 行缺标准号：' + item.name)
      assert.ok(item.source, '机构 BOM 行缺来源：' + item.name)
      assert.ok(Number(item.qty) > 0, '机构 BOM 行数量无效：' + item.name)
    }
    const bomCheck = checkById(validation, 'mechanism-bom-consistency')
    assert.equal(bomCheck.status, 'pass', 'mechanism-bom-consistency ' + bomCheck.status + '：' + bomCheck.detail)
    return 'BOM ' + bom.length + ' 行 · 机构行 ' + bom.filter((item) => keywords.some((keyword) => String(item.name || '').includes(keyword))).length
  })

  await check('9 · 3D 装配机构实体与干涉', () => {
    assert.ok(assembly, '缺少 3d/assembly-report.json')
    assert.ok(Number(assembly.partsCount) >= 80, '装配零件 ' + assembly.partsCount)
    assert.ok(Number(assembly.solidCount) >= 80, '装配实体 ' + assembly.solidCount)
    const manifest = manifestParts(folder)
    assert.ok(manifest.length >= 80, '逐件 STEP ' + manifest.length)
    const names = partNames(manifest)
    for (const keyword of ['滑块', '斜顶', '隔水片', '集水块']) {
      assert.ok(names.includes(keyword), '逐件 STEP 缺少机构件：' + keyword)
    }
    assert.ok(/分流板|热喷嘴|热流道/.test(names), '逐件 STEP 缺少热流道实体')
    const standard = manifest.filter((part) => part.standard === true || part.standard === 'true')
    assert.ok(standard.length >= 60, '标准件 ' + standard.length)
    const interference = assembly.interference || {}
    const unexpected = Array.isArray(interference.unexpected) ? interference.unexpected.length : 0
    assert.equal(unexpected, 0, '非预期干涉 ' + unexpected)
    assert.deepEqual(interference.needsReview, [], '装配存在未核实的静态干涉')
    const sliding = interference.intendedPairs.find((p) => p.a === 'lifter-1-wear' && p.b === 'lifter-1-rod')
    const seat = interference.expectedContacts.find((p) => p.a === 'lifter-1-wear' && p.b === 'plate-support-plate')
    assert.equal(sliding?.minDistMm, plan.lifters[0].guideSlot.clearanceMm, '斜顶杆与耐磨板间隙应与设计一致')
    assert.equal(seat?.minDistMm, 0, '斜顶耐磨板应贴合支承板槽壁')
    assert.deepEqual(assembly.springSelectionReview, plan.springs.map((s) => s.id), '弹簧变径后必须重选')
    assert.ok(plan.springs.every((s) => s.outerDiaMm - 2 * s.wireDiaMm >= plan.returnPins[0].diaMm + 0.5))
    assert.deepEqual(plan.layout.plates.find((p) => p.role === 'spacer').features.map((f) => f.purpose),
      ['顶出机构通窗'], '方铁通窗内不可重复列过孔')
    const expected = Array.isArray(interference.expectedContacts) ? interference.expectedContacts.length : 0
    assert.ok(expected >= 40, '预期接触 ' + expected)
    for (const pair of interference.expectedContacts || []) {
      const label = String(pair.aName || pair.a || '') + String(pair.bName || pair.b || '')
      if (!/滑块|斜顶|热流道|分流板|喷嘴|阀针|隔水片|喷泉管|集水块/.test(label)) continue
      assert.ok(['slide', 'guided', 'contact', 'cooling', 'fastener'].includes(String(pair.kind)), '机构干涉类别异常：' + pair.kind + ' / ' + label)
    }
    metrics.parts = Number(assembly.partsCount)
    metrics.standardParts = standard.length
    metrics.interferencePairs = Number(interference.checkedPairs || 0)
    return '零件 ' + assembly.partsCount + ' · 标准件 ' + standard.length + ' · 干涉 ' + metrics.interferencePairs + ' 对（非预期 0）'
  })

  await check('10 · .mold 预算与机构数据', () => {
    assert.ok(scene, '.mold 缺失')
    assert.equal(scene.schema, 'planb-mold/scene/v1')
    const size = fs.statSync(sceneFile).size
    assert.ok(size < 2 * 1024 * 1024, '.mold ' + size + ' B >= 2 MB')
    assert.ok(Array.isArray(scene.parts) && scene.parts.length >= 50, 'scene 零件 ' + ((scene.parts || []).length))
    assert.deepEqual(scene.parts.map((part) => part.id).sort(), manifestParts(folder).map((part) => part.id).sort(),
      '机构预览与逐件 STEP 清单不一致')
    assert.equal(scene.drawings.length, 5, '机构预览应保留全部图纸')
    assert.ok(scene.manufacturing, 'scene.manufacturing 缺失')
    assert.ok(scene.manufacturing.mechanismValidation, '.mold 未内联 mechanismValidation')
    const sceneMechanism = scene.manufacturing.mechanismValidation.mechanism || {}
    const sceneNozzles = planNozzles(plan)
    const sceneCooling = planCoolingParts(plan)
    assert.equal(Number(sceneMechanism.sliderCount), plan.sliders.length, '.mold 滑块数不一致')
    assert.equal(Number(sceneMechanism.lifterCount), plan.lifters.length, '.mold 斜顶数不一致')
    assert.equal(Number(sceneMechanism.nozzleCount), sceneNozzles.length, '.mold 热喷嘴数不一致')
    assert.equal(Number(sceneMechanism.baffleCount), sceneCooling.baffles.length, '.mold 隔水片数不一致')
    assert.equal(Number(sceneMechanism.junctionBlockCount), sceneCooling.cooling.junctionBlock ? 1 : 0, '.mold 集水块数不一致')
    assert.equal(scene.detail, 'machining', 'scene.detail=' + scene.detail)
    assert.ok(Array.isArray(scene.drawings) && scene.drawings.length === 5, 'scene 图纸 ' + ((scene.drawings || []).length))
    metrics.sceneBytes = size
    metrics.sceneParts = (scene.parts || []).length
    return (size / 1024 / 1024).toFixed(2) + ' MB · 零件 ' + metrics.sceneParts + ' · 机构校核已内联'
  })

  await check('11 · 2D 机构剖视与标注', () => {
    const drawings = report.manufacturing && report.manufacturing.drawings
    assert.ok(drawings && drawings.mechanism, '图纸报告缺少 mechanism 统计')
    const mechTotals = drawings.mechanism.totals || {}
    const mechChecks = drawings.mechanism.checks || {}
    const drawingNozzles = planNozzles(plan)
    const drawingCooling = planCoolingParts(plan)
    assert.equal(Number(mechTotals.sliderCount), plan.sliders.length, '2D 滑块统计不一致')
    assert.equal(Number(mechTotals.lifterCount), plan.lifters.length, '2D 斜顶统计不一致')
    assert.equal(Number(mechTotals.hotRunnerNozzles), drawingNozzles.length, '2D 热喷嘴统计不一致')
    assert.equal(Number(mechTotals.baffles), drawingCooling.baffles.length, '2D 隔水片统计不一致')
    assert.equal(Number(mechTotals.bubblers), drawingCooling.bubblers.length, '2D 喷泉管统计不一致')
    assert.equal(Number(mechTotals.junctionBlocks), drawingCooling.cooling.junctionBlock ? 1 : 0, '2D 集水块统计')
    for (const key of ['sliderViewOk', 'lifterViewOk', 'hotRunnerViewOk', 'coolingBaffleViewOk', 'junctionBlockViewOk', 'sliderStrokeAnnotated', 'lifterStrokeAnnotated', 'mechanismViewsOk']) {
      assert.equal(mechChecks[key], true, '2D 机构视图 ' + key + ' 未通过')
    }
    const sheets = (report.drawings || []).filter((sheet) => sheet.dxf)
    assert.equal(sheets.length, 5, 'DXF 张数 ' + sheets.length)
    const workspaceRoot = path.dirname(path.dirname(folder))
    const audits = analyseDxf(python, sheets.map((sheet) => ({ id: sheet.id, path: path.join(workspaceRoot, sheet.dxf) })))
    const a1 = audits.files.find((file) => file.id === '01-模具总装图')
    const a3 = audits.files.find((file) => file.id === '05-冷却水路图')
    assert.ok(a1 && a3, '缺少 A1/A3 DXF 结果')
    for (const file of audits.files) assert.equal(file.auditErrors, 0, file.id + ' audit=' + file.auditErrors)
    for (const keyword of ['滑块', '斜顶', '热流道', '分流板', '行程', '斜导柱']) {
      assert.ok(a1.texts.includes(keyword), 'A1 DXF 缺少机构注记：' + keyword)
    }
    for (const keyword of ['隔水片', '喷泉管', '集水块']) {
      assert.ok(a3.texts.includes(keyword), 'A3 DXF 缺少冷却机构注记：' + keyword)
    }
    const totalDims = audits.files.reduce((sum, file) => sum + (file.counts.DIMENSION || 0), 0)
    assert.ok(totalDims >= 50, '全模 DIMENSION ' + totalDims + '（要求 ≥50）')
    const geometry = path.resolve(pluginRoot, '../planb-cadquery/benchmark/scripts/verify_mold_geometry.py')
    const readback = runPython(python, ['-B', geometry, folder])
    assert.equal(readback.status, 0, readback.stderr || readback.stdout || String(readback.error))
    metrics.drawingDims = totalDims
    metrics.detailViews = Number(mechTotals.sliderCount) + Number(mechTotals.lifterCount) + 1
    return 'A1/A3 机构视图通过 · 热浇口套和定位圈剖面核对通过 · ' + readback.stdout.trim() + ' · audit 0'
  })

  await check('12 · UI 制造页机构卡（客户端 bundle）', async () => {
    const clientFile = path.join(pluginRoot, 'client', 'index.js')
    assert.ok(fs.existsSync(clientFile), 'client/index.js 缺失')
    const text = fs.readFileSync(clientFile, 'utf8')
    assert.ok(text.includes('机构校核'), '客户端 bundle 缺少机构校核文案')
    assert.ok(text.includes('data-mold-mechanism'), '客户端 bundle 缺少机构卡标记')
    assert.ok(text.includes('mechanismValidation'), '客户端 bundle 未消费 mechanismValidation')
    return 'client bundle ' + (fs.statSync(clientFile).size / 1024).toFixed(0) + ' KB 含机构卡'
  })

  await check('13 · 旧回归兼容（P0 结构校核 / 5 张图 / BOM）', () => {
    const assemblyValidation = report.assemblyValidation
    assert.ok(assemblyValidation, 'report.assemblyValidation 缺失')
    assert.equal(assemblyValidation.schema, 'planb-mold/assembly-validation/v1')
    assert.equal(assemblyValidation.summary.fail, 0, 'P0 结构校核 fail=' + assemblyValidation.summary.fail)
    assert.ok(assemblyValidation.summary.pass >= 12, 'P0 结构校核 pass=' + assemblyValidation.summary.pass)
    assert.equal(report.detail, 'machining', 'detail=' + report.detail)
    assert.equal((report.drawings || []).length, 5, '图纸张数 ' + ((report.drawings || []).length))
    const manufacturing = report.manufacturing || {}
    assert.ok(manufacturing.assembly && manufacturing.drawings, 'manufacturing 摘要缺失')
    assert.equal(manufacturing.validation && manufacturing.validation.schema, 'planb-mold/assembly-validation/v1', 'manufacturing.validation 缺失')
    assert.ok(manufacturing.mechanismValidation && manufacturing.mechanismValidation.schema === 'planb-mold/mechanism-validation/v1', 'manufacturing.mechanismValidation 缺失')
    const bomCsv = fs.readFileSync(path.join(folder, '物料清单.csv'), 'utf8').trim().split('\n')
    assert.ok(bomCsv.length - 1 >= 15, 'BOM CSV 行 ' + (bomCsv.length - 1))
    return 'P0 结构校核 ' + assemblyValidation.summary.pass + ' pass/0 fail · 5 张图 · BOM ' + (bomCsv.length - 1) + ' 行'
  })

  await check('14 · 机构校核器降级与失败判定', async () => {
    const mechModule = await loadHost('mechanism-check')
    const empty = mechModule.validateMechanism({ design: {}, plan: {}, assemblyReport: {} })
    assert.equal(empty.schema, 'planb-mold/mechanism-validation/v1')
    assert.equal(empty.summary.fail, 0, '空方案不应 fail')
    assert.ok(empty.summary.warn >= 2, '空方案应降级 warn（实际 ' + empty.summary.warn + '）')
    assert.equal(empty.checks.length, 9, '机构检查项 ' + empty.checks.length)
    assert.equal(checkById(empty, 'slider-engagement').status, 'pass')
    const engagementStatus = (strokeMm, axisVerified, strokeInsufficient) => {
      const insert = { axisVerified, engagementMm: 15, strokeInsufficient }
      const result = mechModule.validateMechanism({ plan: { sliders: [{ id: 'SLD-Y', insert, strokeMm }] } })
      return checkById(result, 'slider-engagement').status
    }
    assert.equal(engagementStatus(15, false, false), 'warn')
    assert.equal(engagementStatus(15, true, false), 'pass')
    assert.equal(engagementStatus(14.9999, true, false), 'fail')
    assert.equal(engagementStatus(16, true, true), 'fail')
    const syntheticDesign = { product: { heightMm: 20 }, gating: { type: 'hot-runner' } }
    const syntheticPlan = {
      sliders: [{
        id: 'SLD-X', direction: '+X', undercut: { axis: [1, 0, 0], sizeMm: 8, kind: 'side-hole' }, strokeMm: 5, angleDeg: 15,
        bodySize: { xMm: 60, yMm: 70, zMm: 50 }, center: { xMm: 80, yMm: 0, zMm: -20 }, insert: { xMm: 20, yMm: 20, zMm: 15 },
        anglePin: { diaMm: 16, angleDeg: 15, lengthMm: 10, headDiaMm: 24, headThicknessMm: 12, plateId: 'missing-plate', entryX: 0, entryY: 0, exitX: 0, exitY: 0, zTopMm: 0, zBottomMm: 0 },
        wearPlates: [], slot: {}, motion: { samples: [{ t: 0, xMm: 0, yMm: 0, zMm: 0 }], minClearanceMm: 0.1, status: 'block' },
      }],
    }
    const bad = mechModule.validateMechanism({ design: syntheticDesign, plan: syntheticPlan, assemblyReport: {} })
    assert.ok(bad.summary.fail >= 1, '行程不足/间隙过小应 fail')
    const ids = bad.checks.filter((item) => item.status === 'fail').map((item) => item.id)
    assert.ok(ids.includes('slider-stroke'), '缺 slider-stroke fail：' + ids.join(','))
    assert.ok(ids.includes('slider-clearance'), '缺 slider-clearance fail：' + ids.join(','))
    return '空方案 warn ' + empty.summary.warn + ' · 合成不符数据 fail ' + bad.summary.fail + '（' + ids.join(' / ') + '）'
  })

  await check('15 · 性能预算', () => {
    const assemblyTimings = (report.manufacturing && report.manufacturing.assembly && report.manufacturing.assembly.timings) || {}
    const drawingsReport = (report.manufacturing && report.manufacturing.drawings) || {}
    const drawingsTimings = drawingsReport.timings || {}
    if (assemblyTimings.totalMs) assert.ok(Number(assemblyTimings.totalMs) < 300000, '3D ' + assemblyTimings.totalMs + ' ms')
    if (drawingsTimings.totalMs) assert.ok(Number(drawingsTimings.totalMs) < 180000, '2D ' + drawingsTimings.totalMs + ' ms')
    if (scheme) assert.ok(Number(scheme.durationMs) < 600000, 'scheme ' + scheme.durationMs + ' ms')
    metrics.assemblySeconds = assemblyTimings.totalMs ? (Number(assemblyTimings.totalMs) / 1000).toFixed(1) : '—'
    metrics.drawingsSeconds = drawingsTimings.totalMs ? (Number(drawingsTimings.totalMs) / 1000).toFixed(1) : '—'
    metrics.schemeSeconds = scheme ? (Number(scheme.durationMs) / 1000).toFixed(1) : '—'
    return 'scheme ' + metrics.schemeSeconds + ' s · 3D ' + metrics.assemblySeconds + ' s · 2D ' + metrics.drawingsSeconds + ' s'
  })

  const failed = results.filter((item) => !item.ok)
  console.log('')
  console.log('planb-injection-mold P1 验收：' + (results.length - failed.length) + ' 通过 / ' + failed.length + ' 失败')
  console.log('指标：' + JSON.stringify(metrics))
  fs.writeFileSync(path.join(folder, 'p1-verify-metrics.json'), JSON.stringify(metrics, null, 2) + '\n', 'utf8')
  if (failed.length > 0) process.exit(1)
  console.log('全部通过：机构触发/几何/行程/角度/间隙/热流道/冷却/机构BOM/3D实体/2D机构视图/.mold预算/UI/旧回归')
}

main().catch((error) => {
  console.error('[mold-p1] 未捕获失败：' + (error && error.stack ? error.stack : error))
  process.exitCode = 1
}).finally(() => {
  if (motionOnly && !reuseFolder) fs.rmSync(defaultRoot, { recursive: true, force: true })
})
