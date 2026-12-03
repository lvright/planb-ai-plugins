#!/usr/bin/env node
/**
 * CNC v2 端到端验收：品牌后处理、图纸/模板 CAM、三轴仿真、对比、报告产物、宿主工具与客户端注册。
 * 只跑 Node（含 vm 加载构建后的 client bundle），不启动 WebGL。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { listBrands, listTemplates } from '../../host/catalog.js'
import { buildCamPlan } from '../../host/cam.js'
import { simulatePlan } from '../../host/simulate.js'
import { planStats, encodePlanForJob, decodePoints } from '../../host/plan.js'
import { decodeGrid, sampleGrid } from '../../host/grid.js'
import { inspectDrawing } from '../../host/drawing.js'
import { parseIsoProgram, inspectIsoProgram } from '../../host/iso.js'
import { postProcess } from '../../host/posts.js'
import { buildTargetGrid, compareTarget } from '../../host/compare.js'
import { buildReport } from '../../host/report.js'
import { apply as applyHost } from '../../host/index.js'
import { findSiblingVectorDrawing, isSheetDrawing } from '../../host/cad_input.js'
import { decodeReport } from '../../client/decode.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const outDir = path.join('/tmp', 'fabbox-cnc-v2-verify')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

const results = []
function meshEdgeAudit(mesh) {
  const positions = mesh.positions
  const keyOf = (index) => positions[index * 3].toFixed(3) + ',' + positions[index * 3 + 1].toFixed(3) + ',' + positions[index * 3 + 2].toFixed(3)
  const edges = new Map()
  for (let triangle = 0; triangle + 2 < mesh.indices.length; triangle += 3) {
    for (let edge = 0; edge < 3; edge += 1) {
      const a = keyOf(mesh.indices[triangle + edge])
      const b = keyOf(mesh.indices[triangle + ((edge + 1) % 3)])
      const key = a < b ? a + '|' + b : b + '|' + a
      edges.set(key, (edges.get(key) || 0) + 1)
    }
  }
  let bad = 0
  for (const count of edges.values()) if (count !== 2) bad += 1
  return { edges: edges.size, bad }
}

function mainMeshAudit(mesh) {
  const mainNames = new Set(['top', 'floor', 'wall', 'bottom'])
  const indices = []
  for (const group of mesh.groups || []) {
    if (!mainNames.has(group.name)) continue
    for (let index = group.start * 3; index < (group.start + group.count) * 3; index += 1) indices.push(mesh.indices[index])
  }
  return meshEdgeAudit({ positions: mesh.positions, indices })
}

function topCoversPoint(mesh, x, y) {
  const group = mesh.groups.find((entry) => entry.name === 'top')
  if (!group) return false
  const positions = mesh.positions
  for (let triangle = group.start * 3; triangle + 2 < (group.start + group.count) * 3; triangle += 3) {
    const ax = positions[mesh.indices[triangle] * 3]
    const ay = positions[mesh.indices[triangle] * 3 + 1]
    const bx = positions[mesh.indices[triangle + 1] * 3]
    const by = positions[mesh.indices[triangle + 1] * 3 + 1]
    const cx = positions[mesh.indices[triangle + 2] * 3]
    const cy = positions[mesh.indices[triangle + 2] * 3 + 1]
    const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by)
    const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy)
    const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay)
    const negative = d1 < 0 || d2 < 0 || d3 < 0
    const positive = d1 > 0 || d2 > 0 || d3 > 0
    if (!(negative && positive)) return true
  }
  return false
}

function pass(name, detail = '') {
  results.push({ name, detail, ok: true })
  console.log('  ✓ ' + name + (detail ? ' — ' + detail : ''))
}
function fail(name, error) {
  results.push({ name, detail: error, ok: false })
  console.error('  ✗ ' + name + ' — ' + (error && error.stack ? error.stack : error))
}

function writeFixture(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content, 'utf8')
}

function decodeLoop(loop) {
  const buffer = Buffer.from(loop.data, 'base64')
  const points = []
  for (let index = 0; index + 3 < buffer.length; index += 4) {
    points.push({ x: buffer.readInt16LE(index) / loop.scale, y: buffer.readInt16LE(index + 2) / loop.scale })
  }
  return points
}

const workspace = path.join(outDir, 'workspace')
fs.mkdirSync(workspace, { recursive: true })

try {
  // 1. 品牌目录与模板
  const brands = listBrands()
  assert.equal(brands.length, 13, '品牌后处理应为 13 个')
  assert.ok(brands.some((brand) => brand.id === 'fanuc'))
  assert.ok(brands.some((brand) => brand.id === 'heidenhain'))
  assert.ok(brands.some((brand) => brand.id === 'gsk'))
  const templates = listTemplates()
  assert.equal(templates.length, 2)
  pass('品牌与模板目录', brands.map((brand) => brand.id).join('、'))

  // 2. 模板 CAM + 仿真
  for (const template of ['mounting-plate', 'pocket-plate']) {
    const built = buildCamPlan({ template }, {})
    assert.ok(built.plan.operations.length >= 3)
    assert.ok(built.plan.operations.some((operation) => operation.kind === 'drill'))
    assert.ok(built.plan.operations.some((operation) => operation.kind === 'face'))
    assert.ok(built.plan.operations.some((operation) => operation.kind === 'contour'))
    assert.ok(built.plan.operations.some((operation) => operation.kind === 'pocket'))
    const simulation = simulatePlan(built.plan, {})
    assert.equal(simulation.diagnostics.filter((item) => item.severity === 'error').length, 0, '模板仿真不应有错误')
    assert.ok(simulation.stats.removedVolume > 1000)
    assert.ok(simulation.grid.cols > 100 && simulation.grid.rows > 100)
    const holes = built.target.holes
    for (const hole of holes) {
      const height = sampleGrid(simulation.grid, hole.x, hole.y)
      assert.ok(height < -built.stock.z + 0.6, '孔底应接近毛坯底面：' + hole.id + ' ' + height)
    }
    pass(template + ' 模板', built.plan.operations.length + ' 工序 / ' + planStats(built.plan).moves + ' 运动 / 去除 ' + simulation.stats.removedVolume + ' mm³')
  }

  // 3. 13 品牌后处理
  const built = buildCamPlan({ template: 'mounting-plate' }, {})
  const tokenMap = {
    fanuc: [/O0001/, /G43 H\d/, /G81|G83/, /M30/, /G54/],
    siemens: [/;_N_|%_N_/, /T\d+ D\d+ M6/, /CYCLE8[13]/, /M30|M02/],
    haas: [/O00001/, /G43 H\d/, /G81|G83/, /M30/],
    mitsubishi: [/O0001/, /G43 H\d/, /G81|G83/, /M30/],
    mazak: [/O0001/, /G43 H\d/, /G81|G83/, /M30/],
    okuma: [/G15 H1/, /G81|G83/, /M30/],
    brother: [/O0001/, /G81|G83/, /M30/],
    gsk: [/O0001/, /G43 H\d/, /G81|G83/, /M30/],
    hnc: [/O0001/, /G43 H\d/, /G81|G83/, /M30/],
    knd: [/O0001/, /G43 H\d/, /G81|G83/, /M30/],
    linuxcnc: [/O0001|G21/, /G43 H\d/, /G81|G83/, /M30/],
    grbl: [/G21/, /G0/, /G1 /],
    heidenhain: [/BEGIN PGM/, /TOOL CALL \d+ Z S\d+/, /CYCL DEF 20[03]/, /CYCL CALL/, /END PGM/],
  }
  const programTexts = {}
  for (const brand of brands) {
    const posted = postProcess(built.plan, { brand: brand.id, name: 'verify-part', stock: built.stock, faceDepth: built.plan.faceDepth })
    assert.ok(posted.text.length > 400, brand.id + ' 程序过短')
    assert.match(posted.text, /FABBOX-CNC/, brand.id + ' 缺少 FABBOX-CNC 头注释')
    for (const pattern of tokenMap[brand.id] || []) {
      assert.match(posted.text, pattern, brand.id + ' 缺少关键 token：' + pattern)
    }
    if (brand.id === 'grbl') {
      const grblCode = posted.text.replace(/\([^)]*\)/g, ' ').replace(/;.*$/gm, ' ')
      assert.doesNotMatch(grblCode, /G43|G81|G83/, 'GRBL 不应有刀长补偿或固定循环')
    }
    programTexts[brand.id] = posted.text
  }
  pass('13 品牌后处理', Object.keys(programTexts).join('、'))

  // 3.5 密集细特征图纸：自动微径刀 + 高分辨率仿真 + 轮廓必须向外偏置
  const densePoints = []
  const denseCount = 720
  for (let index = 0; index < denseCount; index += 1) {
    const angle = (index / denseCount) * Math.PI * 2
    const radius = 5 + 0.25 * Math.cos(60 * angle)
    densePoints.push({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) })
  }
  const denseDxf = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', '0', 'LWPOLYLINE', '8', '0', '90', String(densePoints.length), '70', '1']
  for (const point of densePoints) denseDxf.push('10', point.x.toFixed(4), '20', point.y.toFixed(4))
  denseDxf.push('0', 'ENDSEC', '0', 'EOF')
  writeFixture(path.join(workspace, 'dense-test.dxf'), denseDxf.join('\n'))
  const denseDrawing = await inspectDrawing(path.join(workspace, 'dense-test.dxf'))
  const denseBuilt = buildCamPlan({ drawing: denseDrawing }, { thickness: 3, material: 'C3604', margin: 3 })
  const denseLoop = denseBuilt.target.outerLoops[0]
  const denseContour = denseBuilt.plan.operations.find((operation) => operation.kind === 'contour')
  assert.ok(denseContour && denseContour.moves.length > 100, '密集细特征轮廓应生成刀路')
  const denseProfileTool = denseBuilt.plan.tools.find((tool) => tool.id === denseContour.tool)
  assert.ok(denseProfileTool, '密集细特征图纸应生成轮廓刀')
  assert.ok(denseProfileTool.diameter <= 2, '密集细特征图纸应自动降级到微径刀：Ø' + denseProfileTool.diameter)
  assert.ok(denseBuilt.plan.warnings.some((message) => /最小可加工特征|无法完整成型/.test(message)), '应提示自动降级刀具的原因')
  let pathInside = 0
  for (const move of denseContour.moves) {
    if (move.type !== 'feed') continue
    let inside = false
    for (let index = 0, previous = denseLoop.length - 1; index < denseLoop.length; previous = index, index += 1) {
      const a = denseLoop[index]
      const b = denseLoop[previous]
      if ((a.y > move.y) !== (b.y > move.y) && move.x < ((b.x - a.x) * (move.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
    }
    if (inside) pathInside += 1
  }
  assert.equal(pathInside, 0, '外轮廓刀路必须全部落在图纸轮廓外侧，不能向内偏置')
  const denseSimulation = simulatePlan(denseBuilt.plan, {})
  assert.ok(denseSimulation.grid.cols >= 350, '小件仿真网格应细化：' + denseSimulation.grid.cols + '×' + denseSimulation.grid.rows)
  pass('密集细特征自动微径刀与分辨率', 'Ø' + denseProfileTool.diameter + ' 刀 / ' + denseSimulation.grid.cols + '×' + denseSimulation.grid.rows + ' 网格')

  // 3.8 PDF/DWG 整张图纸入口：格式识别 + PDF 同目录配套 DWG 匹配
  const sheetDir = path.join(workspace, 'sheet-input')
  fs.mkdirSync(sheetDir, { recursive: true })
  for (const name of ['02-CR003P04-A00 25KG三件301-R003B000013-00冲片.pdf', '25KG三件301-R003B000013-00冲片.dwg', '25KG三件301-R003B000013-00轴件.dwg']) writeFixture(path.join(sheetDir, name), '')
  assert.equal(isSheetDrawing('a.pdf'), true, 'PDF 应识别为整张图纸输入')
  assert.equal(isSheetDrawing('a.dwg'), true, 'DWG 应识别为整张图纸输入')
  assert.equal(isSheetDrawing('a.dxf'), false, 'DXF 按零件几何输入，不做整图提取')
  assert.equal(isSheetDrawing('a.stl'), false, 'STL 不是整张图纸输入')
  const matched = findSiblingVectorDrawing(path.join(sheetDir, '02-CR003P04-A00 25KG三件301-R003B000013-00冲片.pdf'))
  assert.ok(matched && matched.endsWith('冲片.dwg'), 'PDF 应匹配同目录冲片 DWG，而不是轴件 DWG：' + matched)
  pass('PDF/DWG 图纸入口', 'PDF 匹配同目录配套 DWG：' + path.basename(String(matched)))

  // 4. 2D 图纸 CAM
  const dxf = [
    '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    '0', 'LWPOLYLINE', '8', '0', '90', '4', '70', '1',
    '10', '-40', '20', '-25', '10', '40', '20', '-25', '10', '40', '20', '25', '10', '-40', '20', '25',
    '0', 'CIRCLE', '8', '0', '10', '-30', '20', '-17', '40', '4',
    '0', 'CIRCLE', '8', '0', '10', '30', '20', '-17', '40', '4',
    '0', 'CIRCLE', '8', '0', '10', '30', '20', '17', '40', '4',
    '0', 'CIRCLE', '8', '0', '10', '-30', '20', '17', '40', '4',
    '0', 'ENDSEC', '0', 'EOF',
  ].join('\n')
  writeFixture(path.join(workspace, 'part.dxf'), dxf)
  const drawing = await inspectDrawing(path.join(workspace, 'part.dxf'))
  assert.equal(drawing.kind, '2d')
  assert.equal(drawing.counts.outer, 1)
  assert.equal(drawing.counts.holes, 4)
  pass('DXF 解析', drawing.counts.outer + ' 外轮廓 / ' + drawing.counts.holes + ' 孔')

  // 带尖角内轮廓的图纸：CAM 必须提示刀具半径无法清角，而不是静默过切。
  const slotDxf = [
    '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    '0', 'LWPOLYLINE', '8', '0', '90', '4', '70', '1',
    '10', '-40', '20', '-25', '10', '40', '20', '-25', '10', '40', '20', '25', '10', '-40', '20', '25',
    '0', 'LWPOLYLINE', '8', '0', '90', '4', '70', '1',
    '10', '-15', '20', '-6', '10', '15', '20', '-6', '10', '15', '20', '6', '10', '-15', '20', '6',
    '0', 'ENDSEC', '0', 'EOF',
  ].join('\n')
  writeFixture(path.join(workspace, 'slot.dxf'), slotDxf)
  const slotDrawing = await inspectDrawing(path.join(workspace, 'slot.dxf'))
  const slotBuilt = buildCamPlan({ drawing: slotDrawing }, { thickness: 10 })
  assert.ok(slotBuilt.plan.warnings.some((message) => message.includes('尖角')), '内轮廓尖角应给出刀具半径提示')
  const slotSimulation = simulatePlan(slotBuilt.plan, {})
  const slotCompare = compareTarget({ target: slotBuilt.target, targetGrid: buildTargetGrid(slotBuilt.target, slotBuilt.stock, { cellSize: (slotSimulation.cellSize.x + slotSimulation.cellSize.y) / 2 }), resultGrid: slotSimulation.grid, stock: slotBuilt.stock, tolerance: 0.3, plan: slotBuilt.plan })
  assert.notEqual(slotCompare.verdict, 'pass', '尖角槽残留应被如实判定，而不是判合格')
  pass('内轮廓尖角提示', '提示已给出 / 对比结论 ' + slotCompare.verdictLabel)

  // 整张图纸/多视图防呆：两个独立轮廓默认拒绝，避免 3D 成型出现互不相连的“岛”。
  const multiViewDxf = [
    '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    '0', 'LWPOLYLINE', '8', '0', '90', '4', '70', '1',
    '10', '-80', '20', '-20', '10', '-40', '20', '-20', '10', '-40', '20', '20', '10', '-80', '20', '20',
    '0', 'LWPOLYLINE', '8', '0', '90', '4', '70', '1',
    '10', '20', '20', '-20', '10', '60', '20', '-20', '10', '60', '20', '20', '10', '20', '20', '20',
    '0', 'ENDSEC', '0', 'EOF',
  ].join('\n')
  writeFixture(path.join(workspace, 'multi-view.dxf'), multiViewDxf)
  const multiViewDrawing = await inspectDrawing(path.join(workspace, 'multi-view.dxf'))
  assert.equal(multiViewDrawing.counts.outer, 2)
  assert.throws(() => buildCamPlan({ drawing: multiViewDrawing }, { thickness: 5 }), /不是单件轮廓/, '多视图图纸应默认拒绝')
  const multiViewAllowed = buildCamPlan({ drawing: multiViewDrawing }, { thickness: 5, multipleParts: true })
  assert.equal(multiViewAllowed.target.outerLoops.length, 2, '显式 multipleParts 才允许多件同板')
  pass('整张图纸防呆', '默认拒绝 2 个独立外轮廓；multipleParts 显式放行')

  // 5. ISO 解析（用 FANUC 生成的程序回读）
  const fanucText = programTexts.fanuc.replace(/\(FABBOX-CNC[^)]*\)/g, '')
  const parsed = parseIsoProgram(programTexts.fanuc, { name: 'roundtrip' })
  assert.equal(parsed.brandId, 'fanuc')
  assert.ok(parsed.plan.operations.length >= 4)
  assert.ok(parsed.plan.tools.length >= 3)
  assert.ok(parsed.plan.tools.some((tool) => tool.type === 'drill'))
  const roundtripSim = simulatePlan(parsed.plan, {})
  assert.ok(roundtripSim.stats.removedVolume > 1000)
  const inspected = inspectIsoProgram(programTexts.fanuc)
  assert.equal(inspected.diagnostics.filter((item) => item.severity === 'error').length, 0)
  pass('ISO 程序回读', parsed.plan.operations.length + ' 工序 / ' + parsed.plan.tools.length + ' 刀具 / 去除 ' + roundtripSim.stats.removedVolume + ' mm³')

  const badProgram = [
    '%', 'O0002', 'G21 G90', 'T9 M6',
    'G1 X0 Y0 Z-10 F500',
    'G2 X10 Y0 I0 J0 F300',
    'G1 X240 Y0 Z-120',
    'M30', '%',
  ].join('\n')
  writeFixture(path.join(workspace, 'bad.nc'), badProgram)
  const badInspect = inspectIsoProgram(badProgram)
  assert.ok(badInspect.diagnostics.some((item) => item.code === 'arc-center-missing'), '应识别圆弧圆心缺失')
  assert.ok(badInspect.diagnostics.some((item) => item.code === 'cut-without-spindle'), '应识别切削前未启动主轴')
  pass('静态检查坏程序', badInspect.diagnostics.map((item) => item.code).join('、'))

  // 6. 宿主工具：generate → 报告包
  const registered = new Map()
  const mockCtx = {
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
    tools: { register: (tool) => { const name = tool.definition ? tool.definition.name : tool.name; registered.set(name, tool); return () => registered.delete(name) } },
  }
  const disposeHost = applyHost(mockCtx, { defaultBrand: 'fanuc', tolerance: 0.3 })
  for (const tool of ['cnc_program_catalog', 'cnc_program_generate', 'cnc_program_report', 'cnc_program_inspect']) {
    assert.ok(registered.has(tool), '宿主应注册 ' + tool)
  }
  const generate = registered.get('cnc_program_generate')
  const generated = await generate.run({ drawing: 'part.dxf', name: 'report-part', brand: ['fanuc', 'siemens', 'heidenhain'], thickness: 10, material: '6061-T6 铝合金', overwrite: true }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(generated.ok, true, generated.error)
  const multiViewRejected = await generate.run({ drawing: 'multi-view.dxf', name: 'multi-view-part', thickness: 5 }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(multiViewRejected.ok, false, '宿主工具应拒绝整张图纸/多视图输入')
  assert.match(multiViewRejected.error, /不是单件轮廓|multipleParts/, '拒绝原因应可执行')
  const folder = path.join(workspace, 'cnc/report-part')
  const jobPath = path.join(folder, 'report-part.cnc')
  for (const file of [
    jobPath,
    path.join(folder, 'report.md'),
    path.join(folder, 'report.html'),
    path.join(folder, 'artifacts/toolpath.svg'),
    path.join(folder, 'artifacts/result-3d.png'),
    path.join(folder, 'artifacts/compare-2d.svg'),
    path.join(folder, 'artifacts/section.svg'),
    path.join(folder, 'artifacts/result.stl'),
    path.join(folder, 'artifacts/toolpath.csv'),
    path.join(folder, 'artifacts/holes.csv'),
    path.join(folder, 'artifacts/report.json'),
    path.join(folder, 'programs/report-part.fanuc.nc'),
    path.join(folder, 'programs/report-part.siemens.mpf'),
    path.join(folder, 'programs/report-part.heidenhain.h'),
  ]) {
    assert.ok(fs.existsSync(file), '缺少产物：' + path.relative(workspace, file))
  }
  const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'))
  assert.equal(job.schema, 'cnc-report/3')
  assert.equal(job.axes, 3)
  assert.equal(job.brands.length, 3)
  assert.ok(job.program.text.length > 500)
  assert.ok(job.plan.ops.length >= 3)
  assert.ok(job.plan.polylines.length > 0)
  assert.ok(job.plan.drills.length === 4)
  const firstPolyline = job.plan.polylines[0]
  assert.ok(decodePoints({ scale: firstPolyline.scale, data: firstPolyline.data }).length >= 2)
  const decodedJob = decodeReport(fs.readFileSync(jobPath, 'utf8'))
  assert.ok(decodedJob.mesh && decodedJob.mesh.indices.length > 0, 'v3 应携带实体网格')
  assert.ok(decodedJob.field && decodedJob.field.cols >= 100, 'v3 应携带预览场')
  assert.ok(decodedJob.contours.length > 0, 'v3 应携带成型轮廓')
  assert.equal(job.result.grid, undefined, 'v3 不再携带 result.grid')
  assert.ok(fs.statSync(jobPath).size < 2 * 1024 * 1024, '作业 JSON 不应超过 2 MB：' + fs.statSync(jobPath).size)
  const meshAudit = meshEdgeAudit(decodedJob.mesh)
  assert.equal(meshAudit.bad, 0, '实体网格应水密：' + JSON.stringify(meshAudit))
  assert.equal(topCoversPoint(decodedJob.mesh, decodedJob.target.holes[0].x, decodedJob.target.holes[0].y), false, '通孔不应被顶面封住')
  assert.ok(decodedJob.field.time.some((value) => value > 0), '场数据应记录切削时间')
  assert.equal(job.target.kind, '2d')
  assert.equal(job.target.outerLoops.length, 1)
  const loopPoints = decodeLoop(job.target.outerLoops[0])
  assert.ok(loopPoints.length === 4)
  assert.equal(job.compare.available, true)
  assert.notEqual(job.compare.verdict, 'fail', 'CAM 自洽时不应判 fail：' + job.compare.verdictLabel)
  assert.ok(job.compare.summary.comparedArea > 0)
  assert.ok(job.compare.holes.length === 4)
  assert.ok(job.compare.holes.every((hole) => hole.status !== 'fail'), '孔位不应 fail')
  for (const hole of job.compare.holes) {
    assert.ok(Math.abs(hole.actualDiameter - hole.targetDiameter) < 1.2, '孔直径反测误差过大：' + JSON.stringify(hole))
  }
  assert.ok(job.inspection.errors === 0, '生成程序不应有检查错误：' + JSON.stringify(job.inspection.items.slice(0, 3)))
  const markdown = fs.readFileSync(path.join(folder, 'report.md'), 'utf8')
  for (const heading of ['CNC 加工报告', '刀路', '成型', '图纸', '检查', '边界']) {
    assert.ok(markdown.includes(heading), 'report.md 缺少章节：' + heading)
  }
  assert.match(markdown, /data:image\/svg\+xml;base64,/, 'report.md 应内联 SVG 图')
  assert.match(markdown, /data:image\/png;base64,/, 'report.md 应内联 PNG 图')
  const html = fs.readFileSync(path.join(folder, 'report.html'), 'utf8')
  assert.match(html, /<svg|data:image/)
  assert.ok(fs.statSync(path.join(folder, 'artifacts/result-3d.png')).size > 5000)
  const pngHeader = fs.readFileSync(path.join(folder, 'artifacts/result-3d.png')).subarray(0, 8)
  assert.equal(pngHeader.toString('hex'), '89504e470d0a1a0a')
  assert.ok(fs.statSync(path.join(folder, 'artifacts/result.stl')).size > 2000)
  assert.ok(fs.readFileSync(path.join(folder, 'artifacts/toolpath.svg'), 'utf8').includes('<svg'))
  assert.ok(fs.readFileSync(path.join(folder, 'artifacts/holes.csv'), 'utf8').includes('H1'))
  assert.ok(fs.readFileSync(path.join(folder, 'programs/report-part.heidenhain.h'), 'utf8').includes('BEGIN PGM'))
  assert.ok(fs.readFileSync(path.join(folder, 'programs/report-part.siemens.mpf'), 'utf8').includes('CYCLE'))
  pass('cnc_program_generate', '报告包 ' + fs.readdirSync(path.join(folder, 'artifacts')).length + ' 项产物 / 实体 ' + decodedJob.mesh.indices.length / 3 + ' 面 / 结论 ' + job.compare.verdictLabel)

  // 8. 宿主工具：report 导入已有程序 + 图纸
  const reportTool = registered.get('cnc_program_report')
  const reported = await reportTool.run({ program: 'cnc/report-part/programs/report-part.fanuc.nc', drawing: 'part.dxf', name: 'imported-report', thickness: 10, overwrite: true }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(reported.ok, true, reported.error)
  const importedJob = JSON.parse(fs.readFileSync(path.join(workspace, 'cnc/imported-report/imported-report.cnc'), 'utf8'))
  assert.equal(importedJob.source.kind, 'program')
  assert.equal(importedJob.compare.available, true)
  assert.notEqual(importedJob.compare.verdict, 'fail', '导入自洽程序不应 fail：' + importedJob.compare.verdictLabel)
  assert.ok(fs.existsSync(path.join(workspace, 'cnc/imported-report/report.md')))
  pass('cnc_program_report', '导入程序回读 + 图纸对比 ' + importedJob.compare.verdictLabel)

  // 8. 宿主工具：catalog / inspect / 错误分支
  const catalog = await registered.get('cnc_program_catalog').run({})
  assert.match(catalog.output, /13/)
  assert.match(catalog.output, /fanuc/)
  assert.match(catalog.output, /heidenhain/)
  const inspectTool = await registered.get('cnc_program_inspect').run({ program: 'bad.nc' }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(inspectTool.ok, true, inspectTool.error)
  assert.match(inspectTool.output, /错误/)
  const readonly = await generate.run({ template: 'mounting-plate', name: 'readonly' }, { workspacePath: workspace, permission: 'readonly' })
  assert.equal(readonly.ok, false)
  const unknownBrand = await generate.run({ template: 'mounting-plate', brand: 'unknown-brand', name: 'bad-brand' }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(unknownBrand.ok, false)
  const conflict = await generate.run({ drawing: 'part.dxf', name: 'report-part' }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(conflict.ok, false)
  const cncAsProgram = await reportTool.run({ program: 'cnc/report-part/report-part.cnc', name: 'bad-cnc-import' }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(cncAsProgram.ok, false, '.cnc 报告作业不能当作 G 代码程序导入')
  assert.match(cncAsProgram.error, /\.cnc 是 CNC 加工报告作业 JSON/)
  pass('catalog / inspect / 只读与冲突拒绝 / .cnc 不兼容导入')

  // 9. STL 输入：3D 高度场目标
  const stl = [
    'solid cube', 'facet normal 0 0 1', 'outer loop',
    'vertex -10 -10 10', 'vertex 10 -10 10', 'vertex 10 10 10', 'endloop', 'endfacet',
    'facet normal 0 0 1', 'outer loop',
    'vertex -10 -10 10', 'vertex 10 10 10', 'vertex -10 10 10', 'endloop', 'endfacet',
    'endsolid cube',
  ].join('\n')
  writeFixture(path.join(workspace, 'block.stl'), stl)
  const stlGenerated = await generate.run({ drawing: 'block.stl', name: 'stl-part', resolution: 80, overwrite: true }, { workspacePath: workspace, permission: 'workspace-write' })
  assert.equal(stlGenerated.ok, true, stlGenerated.error)
  const stlJob = JSON.parse(fs.readFileSync(path.join(workspace, 'cnc/stl-part/stl-part.cnc'), 'utf8'))
  assert.equal(stlJob.target.kind, '3d')
  assert.ok(stlJob.result.mesh && stlJob.result.mesh.stats.triangles > 0, '3D 目标也应生成实体网格')
  assert.ok(stlJob.result.field.cols >= 60)
  assert.ok(fs.existsSync(path.join(workspace, 'cnc/stl-part/artifacts/result.stl')))
  pass('STL 高度场输入', '目标网格 ' + stlJob.target.grid.cols + '×' + stlJob.target.grid.rows)

  disposeHost()
  assert.equal(registered.size, 0, '释放后工具应注销')

  // 10. 插件清单与客户端 bundle
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'))
  assert.equal(manifest.id, 'fabbox-cnc-sim')
  assert.equal(manifest.version, '3.0.0')
  assert.equal(manifest.host.entry, './host/index.js')
  assert.equal(manifest.client.entry, './client/index.js')
  assert.ok(manifest.capabilities.includes('client'))
  assert.ok(manifest.capabilities.includes('tools'))
  for (const obsolete of ['host/program.js', 'host/import.js', 'client/sim/engine.js', 'client/assets', 'client/viewer3d.js', 'client/viewer2d.js']) {
    assert.equal(fs.existsSync(path.join(root, obsolete)), false, '旧文件未删除：' + obsolete)
  }
  const bundle = fs.statSync(path.join(root, 'client', 'index.js'))
  assert.ok(bundle.size < 2 * 1024 * 1024, '客户端 bundle 超过 2 MB：' + bundle.size)
  let registration = null
  const fakeWindow = { __ModuleLoader__: { load: (value) => { registration = value }, modules: new Map() } }
  const makeElement = () => ({
    id: '',
    textContent: '',
    dataset: {},
    style: {},
    parentNode: null,
    classList: { add: () => undefined, remove: () => undefined, contains: () => false },
    setAttribute: () => undefined,
    appendChild: () => undefined,
    remove: () => undefined,
  })
  const fakeDocument = {
    getElementById: () => null,
    createElement: () => makeElement(),
    head: { appendChild: () => undefined },
    body: { appendChild: () => undefined, removeChild: () => undefined },
    documentElement: { classList: { contains: () => false }, getAttribute: () => '', style: {} },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    fullscreenElement: null,
  }
  const sandbox = {
    window: fakeWindow,
    document: fakeDocument,
    self: fakeWindow,
    console,
    performance,
    navigator: { userAgent: 'node' },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => undefined,
    matchMedia: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }),
  }
  vm.createContext(sandbox)
  vm.runInContext(fs.readFileSync(path.join(root, 'client', 'index.js'), 'utf8'), sandbox, { filename: 'client/index.js' })
  assert.equal(registration.id, 'fabbox-cnc-sim')
  const requireFromRoot = createRequire(path.join(root, 'package.json'))
  const moduleExports = registration.factory((specifier) => requireFromRoot(specifier))
  assert.equal(typeof moduleExports.apply, 'function')
  let provider = null
  const disposePreview = moduleExports.apply({
    preview: { register: (value) => { provider = value; return () => { provider = null } } },
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
  })
  assert.equal(provider.id, 'cnc-simulation')
  assert.deepEqual(Array.from(provider.kinds), ['cnc'])
  assert.equal(typeof provider.render, 'function')
  disposePreview()
  assert.equal(provider, null)
  pass('插件清单与客户端 bundle', (bundle.size / 1024).toFixed(0) + ' KB，provider 注册/释放正常')

  const failed = results.filter((item) => !item.ok)
  console.log('')
  console.log('汇总：' + (results.length - failed.length) + '/' + results.length + ' 项通过；产物在 ' + outDir)
  if (failed.length) process.exit(1)
} catch (error) {
  fail('验收中断', error)
  process.exit(1)
}
