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
  name: 'verify-cad-convert',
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
    const target = path.join(outDir, 'verify-cad-convert.svg')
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
  const firstSvg = path.join(outDir, 'verify-cad-convert.svg')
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
  name: 'verify-cad-convert-extreme',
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
  name: 'verify-cad-convert-extreme-a0',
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
  name: 'verify-process-template',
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
    name: 'verify-cad-convert-multi',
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
  'measured = None',
  'for entity in doc.modelspace():',
  '    if entity.dxftype() != "LWPOLYLINE" or entity.dxf.layer != "VISIBLE":',
  '        continue',
  '    points = [(float(p[0]), float(p[1])) for p in entity.get_points("xy")]',
  '    if len(points) < 20:',
  '        continue',
  '    cx = sum(p[0] for p in points) / len(points)',
  '    cy = sum(p[1] for p in points) / len(points)',
  '    angles = sorted(math.atan2(y - cy, x - cx) for x, y in points)',
  '    gaps = [angles[i + 1] - angles[i] for i in range(len(angles) - 1)]',
  '    gaps.append(angles[0] + 2 * math.pi - angles[-1])',
  '    radius = sum(math.hypot(x - cx, y - cy) for x, y in points) / len(points)',
  '    measured = {"points": len(points), "radius": radius, "sagitta": radius * (1 - math.cos(max(gaps) / 2))}',
  'print(json.dumps(measured))',
].join('\n') + '\n')

const cylinderPayload = runRunnerRaw({
  op: '3d_to_2d', input: path.join(fixtureDir, 'cylinder.step'), outDir: precisionOut('cylinder'),
  name: 'precision-cylinder', formats: ['dxf'], views: ['top'], sheet: 'views', precisionMm: 0.01,
  includeDimensions: false, includeBalloons: false,
})
check('3D→2D 圆弧离散：0.01 mm 弦高容差且采样加密', () => {
  assert.equal(cylinderPayload.ok, true, cylinderPayload.error || '')
  const dxf = (cylinderPayload.files || []).find((item) => item.format === 'dxf')
  assert.ok(dxf, '缺少 DXF 产物')
  const measuredRun = spawnSync(python, [dxfAnalysisScript, dxf.path], { encoding: 'utf8', timeout: 60000 })
  assert.equal(measuredRun.status, 0, 'DXF 解析失败：' + String(measuredRun.stderr || '').slice(-400))
  const measured = JSON.parse(String(measuredRun.stdout || '').trim())
  assert.ok(measured, '未找到圆投影轮廓')
  const ratio = Number(cylinderPayload.meta.drawing_scale_ratio || 1)
  assert.ok(measured.points >= 100, '采样点过少：' + measured.points)
  assert.ok(measured.sagitta <= 0.01 * ratio * 1.05 + 0.001,
    '弦高 ' + measured.sagitta.toFixed(4) + ' mm 超过 0.01 mm × ' + ratio)
  assert.equal(Number(cylinderPayload.meta.precision_mm), 0.01)
  return measured.points + ' 点 · 图纸半径 ' + measured.radius.toFixed(2) + ' mm · 弦高 ' + measured.sagitta.toFixed(4) + ' mm'
})

const stlPayload = runRunnerRaw({
  op: '3d_to_2d', input: path.join(fixtureDir, 'box.stl'), outDir: precisionOut('stl'),
  name: 'precision-box', formats: ['svg'], views: ['front', 'top', 'right'], sheet: 'views', precisionMm: 0.01,
})
check('3D→2D STL 共面合并：长方体三视图只保留 12 条棱边', () => {
  assert.equal(stlPayload.ok, true, stlPayload.error || '')
  const views = stlPayload.meta.views || []
  const visible = views.reduce((sum, view) => sum + Number(view.visible_edges || 0), 0)
  const hidden = views.reduce((sum, view) => sum + Number(view.hidden_edges || 0), 0)
  assert.equal(visible, 12, '可见边 ' + visible)
  assert.equal(hidden, 0, '隐藏边 ' + hidden)
  assert.ok((stlPayload.warnings || []).some((item) => item.includes('合并共面相邻三角面')), '缺少 STL 合并提示')
  return '3 视图 × 4 棱边'
})

const nestedPayload = runRunnerRaw({
  op: '2d_to_3d', input: path.join(fixtureDir, 'nested.dxf'), outDir: precisionOut('nested'),
  name: 'precision-nested', thickness: 2, formats: ['step'], precisionMm: 0.005,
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
  name: 'precision-meter', thickness: 2, formats: ['step'], precisionMm: 0.005,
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
  name: 'precision-svg', thickness: 2, formats: ['step'], precisionMm: 0.005,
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
  name: 'precision-raster', thickness: 1, formats: ['step'], pixelSize: 0.1, precisionMm: 0.05,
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
  name: 'precision-pdf', thickness: 1, formats: ['step'], precisionMm: 0.01,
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

const failed = checks.filter((item) => !item.ok)
if (failed.length > 0) {
  console.error('cad-convert 出图验收：' + (checks.length - failed.length) + ' 通过 / ' + failed.length + ' 失败')
  process.exit(1)
}
console.log('cad-convert 出图验收：' + checks.length + ' 通过 / 0 失败 · ' + ((Date.now() - started) / 1000).toFixed(1) + ' s')
