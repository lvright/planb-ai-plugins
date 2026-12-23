#!/usr/bin/env node
/**
 * cad-convert 出图验收：STEP → 三视图 SVG/DXF/PDF + 共享排版审计
 *
 * 使用仓库内 phase-d 的 STEP 样例，直接调用 cad-convert 的 Python runner，
 * 校验三种格式齐全、文本 bbox 不越图框，并复用 planb-cadquery 的共享审计入口。
 * 输出写 /tmp/planb-cad-convert-verify，不写仓库；缺 OCP/ezdxf 时退出码 2。
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { auditDrawingFolder, resolveAuditPython } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'
import { apply as applyCadConvert } from '../../host/index.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../../../..')
const runner = path.resolve(here, '../../host/runner.py')
const fixture = path.join(repoRoot, 'docs/验证/samples/phase-d/01-00-core-assembly.step')
const outRoot = path.join('/tmp', 'planb-cad-convert-verify')
const outDir = path.join(outRoot, 'drawings')

function pythonOf() {
  const candidates = [process.env.PLANB_PYTHON, 'python3', '/opt/anaconda3/bin/python3']
  for (const candidate of candidates) {
    if (!candidate) continue
    try {
      const check = spawnSync(candidate, ['-c', 'import OCP, ezdxf'], { encoding: 'utf8', timeout: 30000 })
      if (check.status === 0) return candidate
    } catch {
      // 继续尝试下一个解释器
    }
  }
  return null
}

const python = pythonOf()
if (!python) {
  console.log('cad-convert 出图验收：缺少 OCP/ezdxf 依赖，跳过（EXIT 2）')
  process.exit(2)
}
assert.ok(fs.existsSync(fixture), '缺少 STEP 样例：' + fixture)
assert.ok(fs.existsSync(runner), '缺少 cad-convert runner：' + runner)
fs.rmSync(outRoot, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

const request = {
  op: '3d_to_2d',
  input: fixture,
  outDir,
  name: '三视图验收',
  formats: ['svg', 'dxf', 'pdf'],
  scale: 1,
  includeHidden: true,
  includeDimensions: true,
}
const started = Date.now()
const run = spawnSync(python, [runner], {
  input: JSON.stringify(request) + '\n',
  encoding: 'utf8',
  timeout: 240000,
})
const line = String(run.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
assert.ok(line, 'runner 未输出结果：' + String(run.stderr || '').slice(-800))
const payload = JSON.parse(line.slice(line.indexOf('{')))

const checks = []
function check(name, fn) {
  try {
    const detail = fn()
    checks.push({ name, ok: true })
    console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
  } catch (error) {
    checks.push({ name, ok: false })
    console.error('  ✗ ' + name + '  —  ' + (error && error.message ? error.message : error))
  }
}

check('3d_to_2d 出图成功且三种格式齐全', () => {
  assert.equal(payload.ok, true, payload.error || '')
  const formats = (payload.files || []).map((item) => item.format).sort()
  assert.deepEqual(formats, ['dxf', 'pdf', 'svg'], '格式：' + formats.join(','))
  return formats.join(' / ')
})

check('多视图与 HLR 统计存在', () => {
  const meta = payload.meta || {}
  assert.ok(Number(meta.views && meta.views.length) >= 3, '视图数 ' + (meta.views || []).length)
  assert.ok(Number(meta.visible_edges) > 0, '可见边数缺失')
  assert.ok(Number(meta.hidden_edges) > 0, '隐藏边数缺失')
  assert.ok(meta.page_layouts.every((page) => [5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01].includes(page.ratio)))
  return String(meta.views.length) + ' 视图 · 可见边 ' + meta.visible_edges + ' / 隐藏边 ' + meta.hidden_edges
})

check('SVG/DXF/PDF 产物可读且非空', () => {
  const files = {}
  for (const item of payload.files || []) {
    assert.ok(fs.existsSync(item.path), '缺少产物 ' + item.path)
    const stat = fs.statSync(item.path)
    assert.ok(stat.size > 1024, item.path + ' 过小')
    files[item.format] = stat.size
  }
  return 'SVG ' + Math.round(files.svg / 1024) + ' KB · DXF ' + Math.round(files.dxf / 1024) + ' KB · PDF ' + Math.round(files.pdf / 1024) + ' KB'
})

const auditPython = resolveAuditPython()
if (auditPython) {
  check('共享排版审计：不越图框、文字不互压', () => {
    const target = path.join(outDir, '三视图验收.svg')
    return auditDrawingFolder(auditPython, [target], { requireZero: ['outside-frame'] })
  })
}

const diffScript = path.join(repoRoot, 'plugins/planb/planb-cadquery/benchmark/scripts/layout_output_diff.py')
if (fs.existsSync(diffScript)) {
  check('SVG/DXF/PDF 文本 bbox DIFF：非尺寸文字一致', () => {
    const result = spawnSync(python, [diffScript, outDir, '--json'], { encoding: 'utf8', timeout: 120000 })
    const stdout = String(result.stdout || '').trim()
    const payload = JSON.parse(stdout.slice(stdout.indexOf('{')))
    const totals = payload.totals || {}
    assert.equal(Number(totals.mismatched || 0), 0,
      '文本 bbox 差异 ' + totals.mismatched + ' 处：' + JSON.stringify(payload.files && payload.files[0] && payload.files[0].unmatched))
    const pdf = (payload.files && payload.files[0] && payload.files[0].pdf) || {}
    assert.ok(Number(pdf.words || 0) > 0, 'PDF 未提取到文本')
    assert.equal(Number(totals.pdfMissing || 0), 0, 'PDF 文本在 SVG bbox 位置缺失 ' + totals.pdfMissing + ' 处')
    assert.equal(Number(totals.pdfBboxMismatches || 0), 0, 'PDF 文本 bbox 与 SVG 不一致 ' + totals.pdfBboxMismatches + ' 处')
    return '匹配 ' + totals.matched + ' / bbox 差异 0 / 内容回退 ' + (totals.contentMismatches || 0)
      + ' / PDF 词 ' + pdf.words + '（SVG token 命中 ' + (pdf.svgTokensMatched || 0)
      + '，缺失 ' + (pdf.missing || 0) + '）'
  })
}

check('同参数重跑覆盖旧文件：成功且 SVG 字节一致', () => {
  const firstSvg = path.join(outDir, '三视图验收.svg')
  const digest = () => crypto.createHash('sha256').update(fs.readFileSync(firstSvg)).digest('hex')
  const before = digest()
  const rerun = spawnSync(python, [runner], {
    input: JSON.stringify(request) + '\n',
    encoding: 'utf8',
    timeout: 240000,
  })
  const rerunLine = String(rerun.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
  assert.ok(rerunLine, '重跑未输出结果：' + String(rerun.stderr || '').slice(-800))
  const rerunPayload = JSON.parse(rerunLine.slice(rerunLine.indexOf('{')))
  assert.equal(rerunPayload.ok, true, rerunPayload.error || '')
  assert.equal(digest(), before, '重跑覆盖后 SVG 字节不一致')
  return '覆盖成功 · SVG 哈希一致'
})

const extremeDir = path.join(outRoot, 'extreme')
fs.rmSync(extremeDir, { recursive: true, force: true })
fs.mkdirSync(extremeDir, { recursive: true })
const extremeRequest = {
  ...request,
  outDir: extremeDir,
  name: '长标题验收',
  title: '超长中文标题：汽车空调铝合金支架总成加工图（含热处理、表面处理与检验要求说明）'.repeat(2),
  drawingNumber: 'FBX-EXTREME-2026-0001-REVISION-C-LONG-CODE',
  company: '东莞市诺高汽车空调设备有限公司（超长单位名称测试）',
  formats: ['svg', 'dxf'],
}
const extremeRun = spawnSync(python, [runner], {
  input: JSON.stringify(extremeRequest) + '\n',
  encoding: 'utf8',
  timeout: 240000,
})
const extremeLine = String(extremeRun.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
check('极端长标题/件号出图：审计 0 error', () => {
  assert.ok(extremeLine, 'runner 未输出结果：' + String(extremeRun.stderr || '').slice(-800))
  const extremePayload = JSON.parse(extremeLine.slice(extremeLine.indexOf('{')))
  assert.equal(extremePayload.ok, true, extremePayload.error || '')
  const svg = (extremePayload.files || []).find((item) => item.format === 'svg')
  assert.ok(svg && fs.existsSync(svg.path), '缺少极端用例 SVG')
  return auditDrawingFolder(auditPython || '', [svg.path],
    { requireZero: ['outside-frame', 'text-overlap', 'text-line'] })
})

const a0Dir = path.join(outRoot, 'extreme-a0')
fs.rmSync(a0Dir, { recursive: true, force: true })
fs.mkdirSync(a0Dir, { recursive: true })
const a0Request = {
  ...request,
  outDir: a0Dir,
  name: '大幅面验收',
  paper: 'A0',
  title: 'A0 大幅面极端长标题：汽车空调铝合金支架总成加工图（含热处理、表面处理、检验与包装要求说明）'.repeat(3),
  drawingNumber: 'FBX-A0-EXTREME-2026-0001-REVISION-D-LONG',
  formats: ['svg', 'dxf'],
}
const a0Run = spawnSync(python, [runner], {
  input: JSON.stringify(a0Request) + '\n',
  encoding: 'utf8',
  timeout: 240000,
})
const a0Line = String(a0Run.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
check('A0 大幅面 + 超长标题出图：审计 0 error', () => {
  assert.ok(a0Line, 'runner 未输出结果：' + String(a0Run.stderr || '').slice(-800))
  const payloadA0 = JSON.parse(a0Line.slice(a0Line.indexOf('{')))
  assert.equal(payloadA0.ok, true, payloadA0.error || '')
  const svg = (payloadA0.files || []).find((item) => item.format === 'svg')
  assert.ok(svg && fs.existsSync(svg.path), '缺少 A0 极端用例 SVG')
  return auditDrawingFolder(auditPython || '', [svg.path],
    { requireZero: ['outside-frame', 'text-overlap', 'text-line'] })
})

const processDir = path.join(outRoot, 'process-template')
fs.rmSync(processDir, { recursive: true, force: true })
fs.mkdirSync(processDir, { recursive: true })
const processRequest = {
  ...request,
  outDir: processDir,
  name: '工序指导书验收',
  template: 'process',
  paper: 'A3',
  formats: ['svg', 'pdf'],
  views: ['front', 'top', 'right', 'iso'],
  company: 'iuniva 精密制造',
  material: 'SUS303Cu',
  processFlow: ['来料检验 (000)', '加工 (010)', 'OQC (020)', '包装 (030)', '出货 (040)'],
  title: '工序指导书模板验收',
  drawingNumber: 'FBX-PROCESS-0001',
}
const processRun = spawnSync(python, [runner], {
  input: JSON.stringify(processRequest) + '\n',
  encoding: 'utf8',
  timeout: 240000,
})
const processLine = String(processRun.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
check('工序指导书模板：右侧工序栏/BOM/标题带 + 审计 0 error', () => {
  assert.ok(processLine, 'runner 未输出结果：' + String(processRun.stderr || '').slice(-800))
  const processPayload = JSON.parse(processLine.slice(processLine.indexOf('{')))
  assert.equal(processPayload.ok, true, processPayload.error || '')
  const svg = (processPayload.files || []).find((item) => item.format === 'svg')
  assert.ok(svg && fs.existsSync(svg.path), '缺少 process 模板 SVG')
  const text = fs.readFileSync(svg.path, 'utf8')
  assert.match(text, /工序指导书/)
  assert.match(text, /一般公差/)
  assert.match(text, /技术要求/)
  return auditDrawingFolder(auditPython || '', [processDir],
    { requireZero: ['outside-frame', 'text-overlap', 'text-line'] })
})

const multiFixture = path.join(repoRoot, 'docs/验证/samples/phase-d/00-00-total-assembly.step')
if (fs.existsSync(multiFixture)) {
  const multiDir = path.join(outRoot, 'multi-part')
  fs.rmSync(multiDir, { recursive: true, force: true })
  fs.mkdirSync(multiDir, { recursive: true })
  const multiRequest = {
    ...request,
    outDir: multiDir,
    input: multiFixture,
    name: '多零件总装图',
    sheet: 'combined',
    includeParts: true,
    maxParts: 6,
    formats: ['svg', 'pdf'],
    title: '多零件总装图（分页自动放大）',
    drawingNumber: 'FBX-MULTI-EXTREME-0001',
  }
  const multiRun = spawnSync(python, [runner], {
    input: JSON.stringify(multiRequest) + '\n',
    encoding: 'utf8',
    timeout: 240000,
  })
  const multiLine = String(multiRun.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
  check('多零件分图：分页自动放大且审计 0 error', () => {
    assert.ok(multiLine, 'runner 未输出结果：' + String(multiRun.stderr || '').slice(-800))
    const multiPayload = JSON.parse(multiLine.slice(multiLine.indexOf('{')))
    assert.equal(multiPayload.ok, true, multiPayload.error || '')
    const svgFiles = (multiPayload.files || []).filter((item) => item.format === 'svg')
    assert.ok(svgFiles.length >= 2, '多零件分图应至少两页，实际 ' + svgFiles.length)
    assert.ok(svgFiles.every((item) => /-第\d+页\.svg$/.test(item.path)), '多零件分图页名应为中文页序')
    assert.ok((multiPayload.files || []).every((item) => item.format !== 'json'), '装配信息不应作为交付文件返回')
    return svgFiles.length + ' 页 · ' + auditDrawingFolder(auditPython || '', [multiDir],
      { requireZero: ['outside-frame', 'text-overlap', 'text-line'] })
  })
}

// 精度回归：合成夹具核对 3D→2D 曲线离散 / STL 拓扑清理 / 2D→3D 单位、变换、嵌套、栅格、PDF
const precisionRoot = path.join(outRoot, 'precision')
fs.rmSync(precisionRoot, { recursive: true, force: true })
const fixtureDir = path.join(precisionRoot, 'fixtures')
fs.mkdirSync(fixtureDir, { recursive: true })

function runRunnerRaw(request, timeout = 240000) {
  const res = spawnSync(python, [runner], { input: JSON.stringify(request) + '\n', encoding: 'utf8', timeout })
  const line = String(res.stdout || '').split('\n').find((item) => item.includes('PLANB_CAD_CONVERT_RESULT'))
  if (!line) return { ok: false, error: 'runner 未输出结果：' + String(res.stderr || '').slice(-600) }
  try {
    return JSON.parse(line.slice(line.indexOf('{')))
  } catch (error) {
    return { ok: false, error: '结果解析失败：' + String(error) }
  }
}

function precisionOut(name) {
  const dir = path.join(precisionRoot, 'out-' + name)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

const fixtureScript = path.join(precisionRoot, 'generate-fixtures.py')
fs.writeFileSync(fixtureScript, [
  'import os, sys',
  'import cadquery as cq',
  'from cadquery import exporters',
  'import ezdxf',
  'from PIL import Image, ImageDraw',
  'from reportlab.lib.units import mm',
  'from reportlab.pdfgen import canvas',
  'base = sys.argv[1]',
  'exporters.export(cq.Workplane("XY").circle(50).extrude(20), os.path.join(base, "cylinder.step"))',
  'exporters.export(cq.Workplane("XY").box(40, 30, 10), os.path.join(base, "box.stl"))',
  'sample = cq.Workplane("XY").box(80, 50, 12).edges("|Z").fillet(4)',
  'sample = sample.faces(">Z").workplane().pushPoints([(16, -9)]).hole(8, depth=5)',
  'exporters.export(sample, os.path.join(base, "blind.step"))',
  'sample = cq.Workplane("XY").box(100, 60, 16).edges("|Z").fillet(4)',
  'sample = sample.faces(">Z").workplane().pushPoints([(-25, 0)]).cboreHole(6, 12, 5)',
  'sample = sample.faces(">Z").workplane().pushPoints([(25, 0)]).cskHole(6, 14, 90)',
  'exporters.export(sample, os.path.join(base, "recess.step"))',
  'doc = ezdxf.new("R2010", units=4)',
  'msp = doc.modelspace()',
  'msp.add_lwpolyline([(0,0), (80,0), (80,50), (0,50)], close=True)',
  'msp.add_lwpolyline([(20,17,0), (50,17,1), (50,23,0), (20,23,1)], format="xyb", close=True)',
  'msp.add_circle((60, 35), 4)',
  'doc.saveas(os.path.join(base, "slot.dxf"))',
  'doc = ezdxf.new("R2010", units=5)',
  'msp = doc.modelspace()',
  'msp.add_line((0,0), (4,0))',
  'msp.add_line((4,0), (4,2))',
  'msp.add_open_spline([(0,2), (4/3,2.4), (8/3,2.4), (4,2)])',
  'msp.add_line((0,2), (0,0))',
  'msp.add_ellipse((2,1), (0.4,0.3), 0.5)',
  'doc.saveas(os.path.join(base, "curves.dxf"))',
  'doc = ezdxf.new("R2010"); doc.header["$INSUNITS"] = 4; msp = doc.modelspace()',
  'msp.add_circle((0, 0), 50); msp.add_circle((0, 0), 49.5)',
  'doc.saveas(os.path.join(base, "nested.dxf"))',
  'doc = ezdxf.new("R2010"); doc.header["$INSUNITS"] = 6; msp = doc.modelspace()',
  'msp.add_circle((0, 0), 0.05)',
  'doc.saveas(os.path.join(base, "meter.dxf"))',
  'image = Image.new("L", (400, 400), 255); draw = ImageDraw.Draw(image)',
  'draw.ellipse((100, 100, 300, 300), fill=0)',
  'image.save(os.path.join(base, "circle.png"))',
  'pdf = canvas.Canvas(os.path.join(base, "circle.pdf"), pagesize=(100 * mm, 100 * mm))',
  'pdf.circle(50 * mm, 50 * mm, 25 * mm, stroke=1, fill=0)',
  'pdf.save()',
].join('\n') + '\n')
fs.writeFileSync(path.join(fixtureDir, 'scaled.svg'), [
  '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="60mm" viewBox="0 0 200 120">',
  '  <defs><circle id="hole" cx="35" cy="25" r="5"/></defs>',
  '  <g transform="translate(5 5) scale(2)">',
  '    <rect x="10" y="10" width="50" height="30" fill="none" stroke="black"/>',
  '    <use href="#hole"/>',
  '  </g>',
  '</svg>',
  '',
].join('\n'))
const fixtureRun = spawnSync(python, [fixtureScript, fixtureDir], { encoding: 'utf8', timeout: 180000 })
check('精度回归夹具生成', () => {
  assert.equal(fixtureRun.status, 0, '夹具生成失败：' + String(fixtureRun.stderr || '').slice(-600))
  return 'STEP / STL / DXF / PNG / PDF / SVG'
})

const dxfAnalysisScript = path.join(precisionRoot, 'measure-circle-dxf.py')
fs.writeFileSync(dxfAnalysisScript, [
  'import ezdxf, json, math, sys',
  'doc = ezdxf.readfile(sys.argv[1])',
  'import re, xml.etree.ElementTree as ET',
  'circles = [e for e in doc.modelspace().query("CIRCLE") if e.dxf.layer == "VISIBLE"]',
  'assert len(circles) == 1',
  'radius = circles[0].dxf.radius',
  'cx, cy, z = circles[0].dxf.center',
  'svg = ET.parse(sys.argv[1][:-4] + ".svg").getroot()',
  'cy = float(svg.attrib["viewBox"].split()[-1]) - cy',
  'measured = None',
  'for path in svg.findall("{*}path"):',
  '    points = [(float(x),float(y)) for x,y in re.findall(r"[ML]([-0-9.]+) ([-0-9.]+)", path.attrib["d"])]',
  '    if len(points) < 20 or any(abs(math.hypot(x-cx,y-cy)-radius)>0.001 for x,y in points):',
  '        continue',
  '    angles = sorted(math.atan2(y - cy, x - cx) for x, y in points)',
  '    gaps = [angles[i + 1] - angles[i] for i in range(len(angles) - 1)]',
  '    gaps.append(angles[0] + 2 * math.pi - angles[-1])',
  '    measured = {"points": len(points), "radius": radius, "sagitta": radius * (1 - math.cos(max(gaps) / 2))}',
  'print(json.dumps(measured))',
].join('\n') + '\n')

const cylinderPayload = runRunnerRaw({
  op: '3d_to_2d', input: path.join(fixtureDir, 'cylinder.step'), outDir: precisionOut('cylinder'),
  name: '圆柱精度验收', formats: ['dxf', 'svg'], views: ['top'], sheet: 'views', precisionMm: 0.01,
  includeDimensions: false, includeBalloons: false,
})
check('3D→2D 原生 DXF 圆与 SVG 离散弦高 ≤ 0.01 mm', () => {
  assert.equal(cylinderPayload.ok, true, cylinderPayload.error || '')
  const dxf = (cylinderPayload.files || []).find((item) => item.format === 'dxf')
  assert.ok(dxf, '缺少 DXF 产物')
  const measuredRun = spawnSync(python, [dxfAnalysisScript, dxf.path], { encoding: 'utf8', timeout: 60000 })
  assert.equal(measuredRun.status, 0, 'DXF 解析失败：' + String(measuredRun.stderr || '').slice(-400))
  const measured = JSON.parse(String(measuredRun.stdout || '').trim())
  assert.ok(measured, '未找到圆投影轮廓')
  const ratio = Number(cylinderPayload.meta.drawing_scale_ratio || 1)
  assert.ok(Math.abs(measured.radius / ratio - 50) < 1e-6)
  assert.ok(measured.points >= 100, '采样点过少：' + measured.points)
  const modelSagitta = measured.sagitta / ratio
  assert.ok(modelSagitta <= 0.0105, '模型弦高 ' + modelSagitta.toFixed(5) + ' mm 超过 0.01 mm 的 105%')
  assert.equal(Number(cylinderPayload.meta.precision_mm), 0.01)
  return measured.points + ' 点 · 模型半径 ' + (measured.radius / ratio).toFixed(2) + ' mm · 模型弦高 ' + modelSagitta.toFixed(5) + ' mm'
})

const stlPayload = runRunnerRaw({
  op: '3d_to_2d', input: path.join(fixtureDir, 'box.stl'), outDir: precisionOut('stl'),
  name: '方盒精度验收', formats: ['svg'], views: ['front', 'top', 'right'], sheet: 'views', precisionMm: 0.01,
})
check('3D→2D STL 共面合并：长方体三视图只保留 12 条棱边', () => {
  assert.equal(stlPayload.ok, true, stlPayload.error || '')
  const views = stlPayload.meta.views || []
  const visible = views.reduce((sum, view) => sum + Number(view.visible_edges || 0), 0)
  const hidden = views.reduce((sum, view) => sum + Number(view.hidden_edges || 0), 0)
  assert.equal(visible, 12, '可见边 ' + visible)
  assert.equal(hidden, 0, '隐藏边 ' + hidden)
  assert.ok((stlPayload.warnings || []).some((item) => item.includes('合并共面相邻面')), '缺少网格合并提示')
  return '3 视图 × 4 棱边'
})

const nestedPayload = runRunnerRaw({
  op: '2d_to_3d', input: path.join(fixtureDir, 'nested.dxf'), outDir: precisionOut('nested'),
  name: '嵌套圆环验收', thickness: 2, formats: ['step'], precisionMm: 0.005,
})
check('2D→3D 嵌套轮廓去重：Ø100/Ø99 同心圆环保留内孔', () => {
  assert.equal(nestedPayload.ok, true, nestedPayload.error || '')
  assert.equal(Number(nestedPayload.stats.closed_contours), 2, '闭合轮廓 ' + nestedPayload.stats.closed_contours)
  assert.equal(Number(nestedPayload.stats.hole_contours), 1, '孔 ' + nestedPayload.stats.hole_contours)
  const expected = Math.PI * (50 * 50 - 49.5 * 49.5) * 2
  const volume = Number(nestedPayload.stats.checks.volume)
  assert.ok(Math.abs(volume - expected) / expected < 0.005, '体积 ' + volume + ' vs ' + expected.toFixed(2))
  return '内孔保留 · 体积 ' + volume.toFixed(2) + ' mm³（理论 ' + expected.toFixed(2) + '）'
})

const meterPayload = runRunnerRaw({
  op: '2d_to_3d', input: path.join(fixtureDir, 'meter.dxf'), outDir: precisionOut('meter'),
  name: '米制换算验收', thickness: 2, formats: ['step'], precisionMm: 0.005,
})
check('2D→3D DXF 米制换算与展平：半径 0.05 单位 = Ø100 mm', () => {
  assert.equal(meterPayload.ok, true, meterPayload.error || '')
  assert.equal(Number(meterPayload.stats.unit_scale), 1000)
  const bbox = meterPayload.meta.bbox
  assert.ok(Math.abs(bbox.x - 100) < 0.2 && Math.abs(bbox.y - 100) < 0.2, 'bbox ' + JSON.stringify(bbox))
  const expected = Math.PI * 50 * 50 * 2
  const volume = Number(meterPayload.stats.checks.volume)
  assert.ok(Math.abs(volume - expected) / expected < 0.005, '体积 ' + volume + ' vs ' + expected.toFixed(2))
  return 'bbox ' + bbox.x + '×' + bbox.y + ' mm · 体积 ' + volume.toFixed(1) + ' mm³'
})

const svgPayload = runRunnerRaw({
  op: '2d_to_3d', input: path.join(fixtureDir, 'scaled.svg'), outDir: precisionOut('svg'),
  name: '矢量缩放验收', thickness: 2, formats: ['step'], precisionMm: 0.005,
})
check('2D→3D SVG viewBox/单位/transform：50×30 mm 带 Ø10 孔', () => {
  assert.equal(svgPayload.ok, true, svgPayload.error || '')
  const bbox = svgPayload.meta.bbox
  assert.ok(Math.abs(bbox.x - 50) < 0.05 && Math.abs(bbox.y - 30) < 0.05, 'bbox ' + JSON.stringify(bbox))
  const selection = Array.isArray(svgPayload.meta.selection_bbox) ? svgPayload.meta.selection_bbox : []
  assert.ok(selection.length === 4 && Math.abs(selection[0] - 12.5) < 0.05 && Math.abs(selection[1] - 12.5) < 0.05,
    '选区 ' + JSON.stringify(selection))
  assert.equal(Number(svgPayload.stats.hole_contours), 1, '孔 ' + svgPayload.stats.hole_contours)
  const expected = (50 * 30 - Math.PI * 25) * 2
  const volume = Number(svgPayload.stats.checks.volume)
  assert.ok(Math.abs(volume - expected) / expected < 0.01, '体积 ' + volume + ' vs ' + expected.toFixed(2))
  return 'bbox ' + bbox.x + '×' + bbox.y + ' mm · 孔 1 · 体积 ' + volume.toFixed(1) + ' mm³'
})

const rasterPayload = runRunnerRaw({
  op: '2d_to_3d', input: path.join(fixtureDir, 'circle.png'), outDir: precisionOut('raster'),
  name: '栅格圆验收', thickness: 1, formats: ['step'], pixelSize: 0.1, precisionMm: 0.05,
})
check('2D→3D 栅格圆拟合：Ø20 mm 误差 ≤ 0.1 mm', () => {
  assert.equal(rasterPayload.ok, true, rasterPayload.error || '')
  const bbox = rasterPayload.meta.bbox
  assert.ok(Math.abs(bbox.x - 20) < 0.1 && Math.abs(bbox.y - 20) < 0.1, 'bbox ' + JSON.stringify(bbox))
  const expected = Math.PI * 10 * 10
  const volume = Number(rasterPayload.stats.checks.volume)
  assert.ok(Math.abs(volume - expected) / expected < 0.01, '体积 ' + volume + ' vs ' + expected.toFixed(2))
  return 'bbox ' + bbox.x + '×' + bbox.y + ' mm · 体积 ' + volume.toFixed(1) + ' mm³'
})

const pdfPayload = runRunnerRaw({
  op: '2d_to_3d', input: path.join(fixtureDir, 'circle.pdf'), outDir: precisionOut('pdf'),
  name: '文档圆验收', thickness: 1, formats: ['step'], precisionMm: 0.01,
})
check('2D→3D PDF 矢量圆：Ø50 mm 与体积误差 < 1%', () => {
  assert.equal(pdfPayload.ok, true, pdfPayload.error || '')
  const bbox = pdfPayload.meta.bbox
  assert.ok(Math.abs(bbox.x - 50) < 0.2 && Math.abs(bbox.y - 50) < 0.2, 'bbox ' + JSON.stringify(bbox))
  const expected = Math.PI * 25 * 25
  const volume = Number(pdfPayload.stats.checks.volume)
  assert.ok(Math.abs(volume - expected) / expected < 0.01, '体积 ' + volume + ' vs ' + expected.toFixed(2))
  return 'bbox ' + bbox.x + '×' + bbox.y + ' mm · 体积 ' + volume.toFixed(1) + ' mm³'
})

check('长槽与偏心孔按解析边拉伸，STEP 回读保持三个圆柱面', () => {
  const result = runRunnerRaw({
    op: '2d_to_3d', input: path.join(fixtureDir, 'slot.dxf'), outDir: precisionOut('slot'),
    name: '长槽验收', thickness: 6, formats: ['step'], unitScale: 1.5,
  })
  assert.ok(result.ok, JSON.stringify(result.errors))
  assert.equal(result.meta.checks.exact_circles, 1)
  assert.equal(result.meta.checks.exact_arcs, 2)
  const read = spawnSync(python, ['-c', [
    'import cadquery as cq, sys, math',
    's = cq.importers.importStep(sys.argv[1]).val()',
    'assert s.isValid() and len(s.Solids()) == 1',
    'assert sum(f.geomType() == "CYLINDER" for f in s.Faces()) == 3',
    'assert abs(s.Volume() - (4000 - 180 - 25*math.pi)*1.5**2*6) < 1e-5',
  ].join('\n'), result.files[0].path], { encoding: 'utf8', timeout: 120000 })
  assert.equal(read.status, 0, read.stderr)
})

check('厘米图纸的反向三次样条和旋转椭圆孔经缩放后仍为曲线', () => {
  const result = runRunnerRaw({
    op: '2d_to_3d', input: path.join(fixtureDir, 'curves.dxf'), outDir: precisionOut('curves'),
    name: '曲线验收', thickness: 3, formats: ['step', 'stl'], unitScale: 1.5,
  })
  assert.ok(result.ok, JSON.stringify(result.errors))
  const checks = result.meta.checks
  assert.equal(checks.exact_ellipses, 1)
  assert.equal(checks.exact_splines, 1)
  assert.equal(checks.stepReadback.valid, true)
  assert.ok(Math.abs(checks.stepReadback.volumeMm3 - (8.8 - Math.PI / 8) * 15 ** 2 * 3) < 0.001)
  const read = spawnSync(python, ['-c', [
    'import cadquery as cq, sys',
    'part = cq.importers.importStep(sys.argv[1]).val()',
    'kinds = [e.geomType() for e in part.Edges()]',
    'assert kinds.count("BSPLINE") >= 2 and kinds.count("ELLIPSE") >= 2, kinds',
  ].join('\n'), result.files.find((item) => item.format === 'step').path], { encoding: 'utf8', timeout: 120000 })
  assert.equal(read.status, 0, read.stderr)
})

check('同径沉孔按大端、底面和锥角分类，六视图无重复', () => {
  const folder = precisionOut('recess')
  const result = runRunnerRaw({
    op: '3d_to_2d', input: path.join(fixtureDir, 'recess.step'), outDir: folder,
    name: '沉孔验收', sheet: 'combined', paper: 'A2', drawingScale: '1:1', projection: 'first',
    formats: ['svg', 'dxf', 'png'], views: ['front', 'top', 'right', 'left', 'back', 'bottom'],
  })
  assert.ok(result.ok, JSON.stringify(result.errors))
  const page = result.meta.page_layouts[0]
  assert.equal(page.views.length, 6)
  assert.equal(result.meta.bore_faces_to_review, 0)
  assert.equal(page.holeGroups.length, 2)
  assert.ok(page.holeGroups.every((g) => g.view === 'top' && g.drawn && g.features.length === 1))
  const features = page.holeGroups.flatMap((g) => g.features)
  assert.equal(page.holeTable.drawn, true)
  assert.deepEqual(features.map((h) => h.offsetMm).sort((a, b) => a[0] - b[0]), [[25, 30], [75, 30]])
  assert.ok(features.some((h) => h.recess === 'counterbore' && h.mouthDiameterMm === 12 && h.recessDepthMm === 5))
  assert.ok(features.some((h) => h.recess === 'countersink' && h.mouthDiameterMm === 14 && h.includedAngleDeg === 90))
  const svg = fs.readFileSync(result.files.find((f) => f.format === 'svg').path, 'utf8')
  assert.ok(svg.includes('沉孔 Ø12 深 5') && svg.includes('锥孔 Ø14×90°'))
  return auditDrawingFolder(auditPython || '', [folder], { requireZero: ['text-line', 'text-overlap', 'outside-frame'] })
})

check('图纸单位覆盖英寸、公里、微米和无单位复核', () => {
  const run = spawnSync(python, ['-c', [
    'import sys,ezdxf',
    'sys.path.insert(0,sys.argv[1])',
    'from runner import SheetDrawing, draw_bore_table, dxf_unit_scale, choose_page_setup, STANDARD_RATIOS',
    'assert all(abs((1 / v) - round(1 / v)) < 1e-7 for v in STANDARD_RATIOS if v < 1)',
    'drawing = SheetDrawing(210, 297)',
    'drawing.reserved, drawing.view_boxes = [], []',
    'features = [{"offsetMm": [2 * i, 2], "diameterMm": 1, "through": True} for i in range(60)]',
    'drawing.bore_records = [{"view": "top", "features": features}]',
    'notes = []',
    'draw_bore_table(drawing, {"area": {"left": 20, "right": 200, "top": 10, "bottom": 230}}, notes)',
    'assert not drawing.bore_table["drawn"] and not drawing.texts and len(features) == 60 and notes',
    'assert choose_page_setup([], {"scale": 0.5, "paper": "A3"}, [])[2] == 0.5',
    'doc = ezdxf.new("R2010")',
    'for unit, factor in [(1,25.4),(5,10),(7,1000000),(8,0.0000254),(13,0.001),(21,1200000/3937),(0,1)]:',
    '    doc.units = unit',
    '    notes = []',
    '    assert dxf_unit_scale(doc, notes) == (factor,unit)',
    '    assert bool(notes) == (unit == 0)',
  ].join('\n'), path.dirname(runner)], { encoding: 'utf8', timeout: 60000 })
  assert.equal(run.status, 0, run.stderr)
})

for (const projection of ['first', 'third']) {
  check(projection + ' 六视图对正、偏心盲孔可见性、圆角、真实尺寸与比例一致', () => {
    const result = runRunnerRaw({
      op: '3d_to_2d', input: path.join(fixtureDir, 'blind.step'), outDir: precisionOut(projection),
      name: '盲孔验收', sheet: 'six', paper: 'A3', drawingScale: '1:2', projection,
      dimensions: [{ view: 'top', type: 'horizontal', from: [0, -9], to: [16, -9], offset: 8 }],
      formats: ['dxf', 'svg', 'png', 'pdf'], includeBalloons: false,
    })
    assert.ok(result.ok, JSON.stringify(result.errors))
    const page = result.meta.page_layouts[0]
    assert.equal(page.ratio, 0.5)
    assert.equal(page.holeGroups.length, 1)
    assert.equal(page.holeGroups[0].view, 'top')
    assert.equal(page.holeGroups[0].label, 'Ø8 深 5')
    assert.deepEqual(page.holeGroups[0].features[0].offsetMm, [56, 16])
    assert.equal(page.holeTable.origin, 'view-bounds-lower-left')
    assert.equal(page.holeTable.drawn, true)
    assert.equal(page.holeGroups[0].drawn, true)
    const svg = fs.readFileSync(result.files.find((file) => file.format === 'svg').path, 'utf8')
    assert.ok(svg.includes('Ø8 深 5') && !svg.includes('未注圆角 R1'))
    const pos = Object.fromEntries(page.views.map((item) => [item.name, item.origin_mm]))
    assert.equal(pos.top[0], pos.front[0])
    assert.equal(pos.front[1], pos.right[1])
    const first = projection === 'first'
    assert.equal(pos.top[1] > pos.front[1] && pos.bottom[1] < pos.front[1], first)
    assert.equal(pos.right[0] < pos.front[0] && pos.left[0] > pos.front[0], first)
    const read = spawnSync(python, ['-c', [
      'import ezdxf, sys, math, json',
      'doc = ezdxf.readfile(sys.argv[1])',
      'msp = doc.modelspace()',
      'pos = json.loads(sys.argv[2])',
      'assert not doc.audit().has_errors and doc.units == 4',
      'for name,layer,dy in [("top","VISIBLE",-4.5), ("bottom","HIDDEN",4.5)]:',
      '    x,y = pos[name]',
      '    assert any(e.dxf.layer == layer and math.dist(e.dxf.center, (x+8,297-y+dy,0)) < 1e-5 and abs(e.dxf.radius-2)<1e-6 for e in msp.query("CIRCLE"))',
      'assert len(msp.query("ARC")) >= 4',
      'assert any(e.dxf.layer == "CENTER" for e in msp.query("LINE"))',
      'assert sum(e.dxf.text == "Ø8 深 5" for e in msp.query("TEXT")) == 1',
      'table = [e.dxf.text for e in msp.query("TEXT")]',
      'assert any("孔位表" in t for t in table) and all(t in table for t in ["56", "16", "Ø8", "深 5"])',
      'dims = msp.query("DIMENSION")',
      'assert len(dims) == 4, len(dims)',
      'assert any(abs(d.get_measurement() * 2 - 16) < 1e-6 for d in dims)',
      'for d in dims:',
      '    assert abs(d.override().get("dimlfac")-2) < 1e-6',
      '    text = d.get_geometry_block().query("TEXT")[0].dxf.text',
      '    assert abs(d.get_measurement()*2 - float(text)) < 0.001',
    ].join('\n'), result.files.find((file) => file.format === 'dxf').path, JSON.stringify(pos)],
    { encoding: 'utf8', timeout: 90000 })
    assert.equal(read.status, 0, read.stderr)
  })
}

check('缺页或写入中断时不覆盖原图，栅格 PDF 保持物理图幅', () => {
  const test = spawnSync(python, ['-c', [
    'import sys, pathlib, tempfile, re',
    'sys.path.insert(0, sys.argv[1])',
    'import runner as r',
    'with tempfile.TemporaryDirectory() as folder:',
    '    root = pathlib.Path(folder)',
    '    old = root / "板件-第1页.svg"',
    '    old.write_text("previous")',
    '    block = root / "板件-第2页.svg"',
    '    block.mkdir()',
    '    pages = [r.SheetDrawing(297, 210), r.SheetDrawing(297, 210)]',
    '    try:',
    '        r.write_outputs(pages, folder, "板件", ["svg"], {}, [])',
    '        raise AssertionError("未检测到无效目标")',
    '    except ValueError as error:',
    '        assert "停止替换" in str(error)',
    '    assert old.read_text() == "previous" and block.is_dir()',
    '    block.rmdir()',
    '    original = r.write_svg',
    '    def incomplete(sheet, target):',
    '        if sheet is pages[0]:',
    '            original(sheet, target)',
    '    r.write_svg = incomplete',
    '    try:',
    '        r.write_outputs(pages, folder, "板件", ["svg"], {}, [])',
    '        raise AssertionError("未检测到缺页")',
    '    except RuntimeError as error:',
    '        assert "缺页" in str(error)',
    '    assert old.read_text() == "previous" and list(root.iterdir()) == [old]',
    '    path = root / "打印.pdf"',
    '    r.write_pdf_pillow(pages[:1], str(path))',
    '    size = re.search(rb"/MediaBox\\s*\\[\\s*0\\s+0\\s+([0-9.]+)\\s+([0-9.]+)", path.read_bytes())',
    '    assert size and all(abs(float(x) * 25.4 / 72 - y) < 0.15 for x, y in zip(size.groups(), [297, 210])), size',
  ].join('\n'), path.dirname(runner)], { encoding: 'utf8', timeout: 90000 })
  assert.equal(test.status, 0, test.stderr || test.stdout)
})

const hostWorkspace = path.join(outRoot, 'host-default')
fs.rmSync(hostWorkspace, { recursive: true, force: true })
fs.mkdirSync(hostWorkspace, { recursive: true })
const hostRegistered = new Map()
const hostContext = {
  dir: path.resolve(here, '../..'),
  logger: { info: () => {}, warn: () => {}, error: () => {} },
  tools: {
    register: (tool) => {
      hostRegistered.set(tool.definition.name, tool)
      return () => hostRegistered.delete(tool.definition.name)
    },
  },
}
applyCadConvert(hostContext, {})
const hostResult = await hostRegistered.get('cad_3d_to_2d').run({
  path: fixture,
  formats: ['svg'],
  views: ['front'],
  includeDimensions: false,
}, { workspacePath: hostWorkspace, permission: 'workspace-write' })
check('宿主默认中文命名、工具说明与参考文案自然化', () => {
  assert.equal(hostResult.ok, true, hostResult.error || '')
  const deliverable = hostResult.deliverable || (hostResult.deliverables || [])[0]
  assert.ok(deliverable && fs.existsSync(deliverable.path), '缺少交付物')
  const base = path.basename(deliverable.path, path.extname(deliverable.path))
  assert.match(base, /[\u4e00-\u9fff]/, '默认主名应包含中文：' + base)
  assert.doesNotMatch(base, /[A-Za-z]/, '默认主名不应包含英文：' + base)
  assert.match(hostResult.output, /工程图纸/)
  const visibleText = hostResult.output + (hostResult.error || '')
  assert.doesNotMatch(visibleText, /Python|runner|JSON|schema|bbox|HLR|XCAF|Traceback|stdout|stderr/i)
  assert.doesNotMatch(String(deliverable.description || ''), /SVG|DXF|PDF|PNG|DWG/i, '交付描述不应堆叠格式缩写')
  const threeD = hostRegistered.get('cad_3d_to_2d').definition
  const twoD = hostRegistered.get('cad_2d_to_3d').definition
  assert.match(threeD.parameters.properties.name.description, /中文/)
  assert.match(twoD.parameters.properties.name.description, /中文/)
  const reference = hostRegistered.get('cad_convert_reference').run().output
  assert.match(reference, /中文/)
  assert.doesNotMatch(reference, /Python|runner|JSON|bbox|HLR|XCAF|Traceback|stdout|stderr/i)
  return deliverable.name
})

const failed = checks.filter((item) => !item.ok)
if (failed.length > 0) {
  console.error('cad-convert 出图验收：' + (checks.length - failed.length) + ' 通过 / ' + failed.length + ' 失败')
  process.exit(1)
}
console.log('cad-convert 出图验收：' + checks.length + ' 通过 / 0 失败 · ' + ((Date.now() - started) / 1000).toFixed(1) + ' s')
