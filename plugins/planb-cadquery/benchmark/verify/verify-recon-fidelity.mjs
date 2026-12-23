#!/usr/bin/env node
/**
 * 还原精度验收（cad-fidelity/v1）
 *
 * 与 verify-drawing-recon 的分工：
 *   - verify-drawing-recon 验「工具链是否跑通、有没有伪造毫米」（走插件 host 工具）；
 *   - 本脚本验「还原得有多准」，走重建核心 CLI + 解析式度量，不依赖 Electron / 插件宿主。
 *
 * 每个用例：
 *   1) 用 make-fidelity-fixtures.py 造真值 STEP 与三视图 DXF（图纸由真值 HLR 投影得到，圆弧为 ARC/CIRCLE）；
 *   2) ir_from_dxf.py 解析成 cad-ir/v1；
 *   3) reconstruct.py 确定性重建 → STEP；
 *   4) fidelity_metrics.py 算解析式指标：双向边线距离 P50/P95/max（不缩放、不栅格化）、
 *      bbox 尺寸误差、体积误差、孔位/孔径对账、3D 面距离；
 *   5) 与 benchmark/recon-fidelity-baseline.json 比对，变差即失败。
 *
 * 用法：
 *   node plugins/planb/planb-cadquery/benchmark/verify/verify-recon-fidelity.mjs
 *   node ... --case=plate            # 只跑一个用例
 *   node ... --update-baseline       # 重写基线（改阈值/首次建立时用）
 *   node ... --json                  # 只输出汇总 JSON
 *
 * 退出码：0 = 全部达标；1 = 有失败；2 = 环境缺依赖。
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const ROOT = path.resolve(PLUGIN, '..', '..', '..')
const CORE = path.join(PLUGIN, 'host/drawing/recon_core')
const METRICS = path.join(PLUGIN, 'benchmark/scripts/fidelity_metrics.py')
const FIXTURE_SCRIPT = path.join(HERE, 'fixtures/make-fidelity-fixtures.py')
const BASELINE_PATH = path.join(PLUGIN, 'benchmark/recon-fidelity-baseline.json')
const BUILD_DIR = path.join(ROOT, 'build/verify-recon-fidelity')
const FIXTURE_DIR = path.join(BUILD_DIR, 'fixtures')

const CASES = ['plate', 'counterbore', 'stepped', 'flange', 'noisy', 'bracket', 'counterbore-nohidden', 'counterbore-note', 'ellipse', 'spline']
// 已知缺口：阈值不达标但已定位原因，先记为 expected-fail，避免长期红灯掩盖新回归；
// 用例达标后脚本会提示移除，以免缺口被忘记
const KNOWN_GAPS = {}
const THRESHOLDS = {
  p95Mm: 0.5,
  surfaceP95Mm: 0.5,
  hausdorffMm: 1.5,
  sizeMm: 0.2,
  volumePct: 2.0,
  holeDiameterMm: 0.2,
  holeCenterMm: 0.6,
}

const argv = process.argv.slice(2)
const flagValue = (name) => {
  const hit = argv.find((item) => item === '--' + name || item.startsWith('--' + name + '='))
  if (!hit) return undefined
  return hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true
}
const UPDATE_BASELINE = argv.includes('--update-baseline')
const JSON_ONLY = argv.includes('--json')
const ONLY_CASE = typeof flagValue('case') === 'string' ? flagValue('case') : ''

const checks = []
const rows = []
let pythonCache = null
let currentGap = ''

const round = (value, digits = 3) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number * 10 ** digits) / 10 ** digits : null
}
const tail = (text, limit = 700) => String(text || '').trim().split(/\r?\n/).slice(-6).join('\n').slice(0, limit)

function check(label, ok, detail = '') {
  const expected = Boolean(currentGap) && !ok
  checks.push({ label, ok: Boolean(ok), detail, expected, gap: expected ? currentGap : '' })
  if (!JSON_ONLY) {
    const mark = ok ? '✓' : (expected ? '✗(已知缺口)' : '✗')
    console.log('   ' + mark + ' ' + label + (detail ? '  —  ' + detail : ''))
  }
  return Boolean(ok)
}

function resolvePython() {
  if (pythonCache !== null) return pythonCache
  const candidates = [
    process.env.PLANB_CADQUERY_PYTHON,
    'python3',
    '/opt/anaconda3/bin/python3',
    '/opt/homebrew/bin/python3',
    '/usr/local/bin/python3',
  ].filter((item) => typeof item === 'string' && item.trim() !== '')
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['-c', 'import cadquery, OCP, ezdxf, numpy, scipy, PIL; print("ok")'], { encoding: 'utf8', timeout: 90000 })
    if (probe.status === 0 && String(probe.stdout).includes('ok')) {
      pythonCache = candidate
      return candidate
    }
  }
  pythonCache = null
  return null
}

function run(python, script, args, timeout = 300000) {
  return spawnSync(python, [script, ...args], { encoding: 'utf8', timeout, cwd: ROOT, maxBuffer: 32 * 1024 * 1024 })
}

function readMarker(stdout, marker) {
  const line = String(stdout || '').split(/\r?\n/).reverse().find((entry) => entry.startsWith(marker))
  if (!line) return null
  try {
    return JSON.parse(line.slice(marker.length))
  } catch {
    return null
  }
}

function ensureFixtures(python) {
  fs.rmSync(FIXTURE_DIR, { recursive: true, force: true })
  const result = run(python, FIXTURE_SCRIPT, ['--outdir', FIXTURE_DIR], 180000)
  if (result.status !== 0) throw new Error('夹具生成失败：' + tail(result.stderr || result.stdout))
  const payload = readMarker(result.stdout, 'FIDELITY_FIXTURE_RESULT ')
  if (!payload || !payload.ok) throw new Error('夹具脚本没有返回 FIDELITY_FIXTURE_RESULT')
  return new Map(payload.cases.map((item) => [item.case, item]))
}

function evaluateCase(python, name, fixture) {
  const workdir = path.join(BUILD_DIR, name)
  fs.rmSync(workdir, { recursive: true, force: true })
  fs.mkdirSync(workdir, { recursive: true })
  const irDir = path.join(workdir, 'ir')
  const reconDir = path.join(workdir, 'recon')
  const fidelityDir = path.join(workdir, 'fidelity')

  const ir = run(python, path.join(CORE, 'ir_from_dxf.py'), ['--input', fixture.dxf, '--outdir', irDir])
  if (ir.status !== 0) return { name, ok: false, stage: 'ir', error: tail(ir.stderr || ir.stdout) }
  const recon = run(python, path.join(CORE, 'reconstruct.py'), ['--ir', path.join(irDir, 'ir.json'), '--outdir', reconDir])
  const reconPayload = readMarker(recon.stdout, 'CORE_RECON_RESULT ')
  if (recon.status !== 0 || !reconPayload || reconPayload.ok !== true) {
    return { name, ok: false, stage: 'recon', error: tail(recon.stderr || recon.stdout) }
  }
  const stepPath = reconPayload.files && reconPayload.files.step
  if (!stepPath || !fs.existsSync(stepPath)) {
    return { name, ok: false, stage: 'recon', error: '重建没有输出 STEP' }
  }
  const metrics = run(python, METRICS, ['--step', stepPath, '--truth', fixture.step,
    '--ir', path.join(irDir, 'ir.json'), '--outdir', fidelityDir])
  const payload = readMarker(metrics.stdout, 'FIDELITY_RESULT ')
  if (metrics.status !== 0 || !payload) {
    return { name, ok: false, stage: 'fidelity', error: tail(metrics.stderr || metrics.stdout) }
  }
  const reconJson = JSON.parse(fs.readFileSync(path.join(reconDir, 'recon.json'), 'utf8'))
  return { name, ok: true, metrics: payload, recon: reconJson, stepPath }
}

function summarize(name, evaluated) {
  if (!evaluated.ok) return { name, ok: false, stage: evaluated.stage, error: evaluated.error }
  const metrics = evaluated.metrics
  const solid = metrics.solid || {}
  const distance = solid.distance || {}
  const holes = solid.holes || {}
  return {
    name,
    ok: true,
    strategy: evaluated.recon.strategy,
    needsReview: evaluated.recon.needsReview,
    viewCount: metrics.viewCount,
    p95Mm: round(metrics.p95DrawingToModelMmMax),
    p95ModelToDrawingMm: round(metrics.p95ModelToDrawingMmMax),
    p95MeanMm: round(metrics.p95ModelToDrawingMmMean),
    sizeMm: round(metrics.sizeErrorMmMax),
    volumePct: round(solid.volumeErrorPct),
    bboxMaxMm: round(solid.bboxMaxErrorMm),
    surfaceP95Mm: round(distance.modelToTruth ? distance.modelToTruth.p95Mm : null),
    surfaceMaxMm: round(distance.hausdorffMm),
    holeDiameterMm: round(holes.diameterErrorMaxMm),
    holeCenterMm: round(holes.centerErrorMaxMm),
    holeCountModel: holes.modelCount,
    holeCountTruth: holes.truthCount,
    holeMissing: holes.missing,
    holeDiameterMaxMm: holes.diameterErrorMaxMm,
    holeCenterMaxMm: holes.centerErrorMaxMm,
    distance,
    solid,
    views: metrics.views,
  }
}

function compareBaseline(row, baselineCase) {
  if (!baselineCase) return { worse: false, notes: [] }
  const notes = []
  const pairs = [
    ['p95Mm', THRESHOLDS.p95Mm, 0.3],
    ['surfaceP95Mm', THRESHOLDS.surfaceP95Mm, 0.3],
    ['sizeMm', THRESHOLDS.sizeMm, 0.15],
    ['volumePct', THRESHOLDS.volumePct, 1.0],
    ['holeDiameterMaxMm', THRESHOLDS.holeDiameterMm, 0.15],
    ['holeCenterMaxMm', THRESHOLDS.holeCenterMm, 0.3],
  ]
  let worse = false
  for (const [key, threshold, slack] of pairs) {
    const actual = row[key]
    if (actual === null || actual === undefined) continue
    const allowed = Math.max(threshold, Number(baselineCase[key] ?? 0) + slack)
    if (Math.abs(actual) > allowed + 1e-9) {
      worse = true
      notes.push(key + ' ' + actual + ' > 允许 ' + round(allowed))
    }
  }
  return { worse, notes }
}

function printTable(rows) {
  const header = ['case', 'p95(mm)', 'size(mm)', 'vol%', 'surf95(mm)', 'holeØ(mm)', 'holes', 'strategy', 'needsReview']
  const lines = [header]
  for (const row of rows) {
    lines.push([
      row.name,
      row.ok ? row.p95Mm : '-',
      row.ok ? row.sizeMm : '-',
      row.ok ? row.volumePct : '-',
      row.ok ? row.surfaceP95Mm : '-',
      row.ok ? row.holeDiameterMm : '-',
      row.ok ? (row.holeCountModel + '/' + row.holeCountTruth) : '-',
      row.ok ? String(row.strategy) : 'FAIL@' + row.stage,
      row.ok ? String(row.needsReview) : '-',
    ])
  }
  const widths = header.map((_, index) => Math.max(...lines.map((line) => String(line[index]).length)))
  for (const line of lines) {
    console.log('   ' + line.map((cell, index) => String(cell).padEnd(widths[index])).join('  '))
  }
}

function main() {
  const python = resolvePython()
  if (!python) {
    console.error('缺少 Python CAD 依赖（cadquery/OCP/ezdxf/numpy/scipy/PIL），退出码 2')
    process.exit(2)
  }
  if (!JSON_ONLY) {
    console.log('还原精度验收（真值 STEP + 三视图 DXF → 重建 → 解析式度量）')
    console.log('Python: ' + python)
  }
  fs.mkdirSync(BUILD_DIR, { recursive: true })
  const fixtures = ensureFixtures(python)
  const baseline = fs.existsSync(BASELINE_PATH) && !UPDATE_BASELINE
    ? JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'))
    : { cases: {} }
  const selected = CASES.filter((name) => !ONLY_CASE || name === ONLY_CASE)
  for (const name of selected) {
    const fixture = fixtures.get(name)
    if (!fixture) throw new Error('夹具缺少用例：' + name)
    currentGap = KNOWN_GAPS[name] || ''
    if (!JSON_ONLY) {
      console.log('\n[' + name + '] ' + (fixture.features || []).join(', ')
        + (currentGap ? '  · 已知缺口：' + currentGap : ''))
    }
    const evaluated = evaluateCase(python, name, fixture)
    const row = summarize(name, evaluated)
    if (!row.ok) {
      check(name + ' 重建链路', false, 'stage=' + row.stage + ' ' + row.error)
      rows.push(row)
      continue
    }
    check(name + ' 反向尺寸误差 ≤ ' + THRESHOLDS.sizeMm + ' mm', Math.abs(row.sizeMm) <= THRESHOLDS.sizeMm, '实测 ' + row.sizeMm + ' mm')
    check(name + ' 图纸边线覆盖 P95 ≤ ' + THRESHOLDS.p95Mm + ' mm', row.p95Mm <= THRESHOLDS.p95Mm,
      '实测 ' + row.p95Mm + ' mm（模型→图纸 ' + row.p95ModelToDrawingMm + ' mm，仅诊断）')
    check(name + ' 3D 面距离 P95 ≤ ' + THRESHOLDS.surfaceP95Mm + ' mm', row.surfaceP95Mm !== null && row.surfaceP95Mm <= THRESHOLDS.surfaceP95Mm, '实测 ' + row.surfaceP95Mm + ' mm')
    check(name + ' 3D 最大偏差 ≤ ' + THRESHOLDS.hausdorffMm + ' mm', row.surfaceMaxMm !== null && row.surfaceMaxMm <= THRESHOLDS.hausdorffMm, '实测 ' + row.surfaceMaxMm + ' mm')
    check(name + ' 体积误差 ≤ ' + THRESHOLDS.volumePct + ' %', Math.abs(row.volumePct) <= THRESHOLDS.volumePct, '实测 ' + row.volumePct + ' %')
    check(name + ' 孔数与真值一致', row.holeMissing === 0 && row.holeCountModel === row.holeCountTruth,
      '实测 ' + row.holeCountModel + '/' + row.holeCountTruth + ' 缺 ' + row.holeMissing)
    if (row.holeDiameterMm !== null) {
      check(name + ' 孔径误差 ≤ ' + THRESHOLDS.holeDiameterMm + ' mm', Math.abs(row.holeDiameterMm) <= THRESHOLDS.holeDiameterMm, '实测 ' + row.holeDiameterMm + ' mm')
    }
    if (row.holeCountTruth > 0) {
      check(name + ' 孔心误差', row.holeCenterMm !== null && row.holeCenterMm <= THRESHOLDS.holeCenterMm,
        '实测 ' + row.holeCenterMm + ' mm')
    }
    const verified = evaluated.recon.stepVerification
    check(name + ' STEP 实体回读', verified?.valid && verified.solids === evaluated.recon.geometry.solidCount,
      '实体 ' + verified?.solids)
    if (fixture.expectedDepthSource) {
      const bore = evaluated.recon.params.counterbores?.[0]
      check(name + ' 深度来源', bore?.depthSource === fixture.expectedDepthSource, '实测 ' + bore?.depthSource)
      if (fixture.expectedDepthMm) {
        check(name + ' 孔底与标注或虚线一致', Math.abs(bore?.depthMm - fixture.expectedDepthMm) < 0.001 &&
          Math.abs(row.volumePct) < 0.001, '孔深 ' + bore?.depthMm + ' mm，实际体积偏差 ' + row.volumePct + '%')
      }
    }
    // 不变量：偏差明显时必须 needsReview=true，不能把错模型当「无异议」交付
    if (row.p95Mm > 1.0 || Math.abs(row.volumePct) > 5) {
      check(name + ' 明显偏差必须 needsReview', row.needsReview === true,
        'P95=' + row.p95Mm + ' mm，体积=' + row.volumePct + ' %，needsReview=' + row.needsReview)
    }
    // 图纸缺信息时必须人工确认：expected.expectNeedsReview 为 true 的用例强制断言
    const expected = fixture.expectNeedsReview === true
    if (expected) {
      check(name + ' 缺深度信息必须 needsReview', row.needsReview === true,
        'needsReview=' + row.needsReview)
    }
    const comparison = compareBaseline(row, baseline.cases && baseline.cases[name])
    if (baseline.cases && baseline.cases[name]) {
      check(name + ' 不劣于基线', !comparison.worse, comparison.notes.join('；'))
    }
    if (currentGap && checks.filter((item) => item.label.startsWith(name + ' ')).every((item) => item.ok)) {
      if (!JSON_ONLY) console.log('   ⚠ ' + name + ' 已全部达标，请从脚本 KNOWN_GAPS 与基线移除')
    }
    rows.push(row)
  }
  currentGap = ''
  if (!JSON_ONLY) {
    console.log('\n汇总')
    printTable(rows)
  }
  const failed = checks.filter((item) => !item.ok && !item.expected)
  const expectedFails = checks.filter((item) => !item.ok && item.expected)
  const summary = {
    schema: 'cad-fidelity-run/v1',
    cases: rows.map((row) => ({
      name: row.name, ok: row.ok, strategy: row.strategy, needsReview: row.needsReview,
      p95Mm: row.p95Mm, p95ModelToDrawingMm: row.p95ModelToDrawingMm,
      sizeMm: row.sizeMm, volumePct: row.volumePct,
      surfaceP95Mm: row.surfaceP95Mm, surfaceMaxMm: row.surfaceMaxMm,
      holeDiameterMaxMm: row.holeDiameterMaxMm, holeCenterMaxMm: row.holeCenterMaxMm,
      holeCountModel: row.holeCountModel, holeCountTruth: row.holeCountTruth,
    })),
    thresholds: THRESHOLDS,
    knownGaps: KNOWN_GAPS,
    checks: checks.length,
    failed: failed.length,
    expectedFails: expectedFails.length,
  }
  if (UPDATE_BASELINE) {
    const payload = {
      schema: 'cad-recon-fidelity-baseline/v1',
      generatedBy: 'plugins/planb/planb-cadquery/benchmark/verify/verify-recon-fidelity.mjs --update-baseline',
      note: '数值为最近一次实测；回归判据见脚本 compareBaseline（阈值 + 余量，越小越好）',
      thresholds: THRESHOLDS,
      knownGaps: KNOWN_GAPS,
      cases: Object.fromEntries(summary.cases.map((item) => [item.name, item])),
    }
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(payload, null, 1) + '\n')
    if (!JSON_ONLY) console.log('\n基线已更新：' + path.relative(ROOT, BASELINE_PATH))
  }
  fs.writeFileSync(path.join(BUILD_DIR, 'latest.json'), JSON.stringify(summary, null, 1) + '\n')
  if (JSON_ONLY) console.log(JSON.stringify(summary, null, 1))
  else {
    console.log('\n结果：' + (checks.length - failed.length - expectedFails.length) + '/' + checks.length + ' 项通过'
      + (expectedFails.length ? '，' + expectedFails.length + ' 项为已知缺口' : '')
      + (failed.length ? '，失败 ' + failed.length + ' 项' : ''))
  }
  process.exit(failed.length ? 1 : 0)
}

main()
