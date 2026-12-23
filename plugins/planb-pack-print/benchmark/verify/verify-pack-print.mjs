#!/usr/bin/env node
/**
 * planb-pack-print 端到端验收。
 *
 * 覆盖纸盒、瓦楞、袋型、卷材标签和商业印品的展开、折叠、曲面与工艺层；
 * 拼版边界/ups/张数/利用率/开纸刀数；DXF/SVG/OBJ/STL；八工具注册与全链路生成；
 * .pack schema/体积/价格自洽；拼版/报价/2D/3D 重算；只读与非法参数拒绝；客户端 bundle
 * 标记与体积；宿主 .pack kind 接入。不依赖 Python 或 Electron。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { auditDrawingFolder } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'
import { buildFoldModel, computeNodeMatrices, nodeWorldPolygon } from '../../client/fold.js'
import { buildPouchMesh } from '../../client/pouch-geometry.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const repoRoot = path.resolve(pluginRoot, '../../..')
const outRoot = fs.mkdtempSync(path.join('/tmp', 'planb-pack-print-verify-'))
const workspace = path.join(outRoot, 'workspace')
const results = []
let passed = 0

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true, detail })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false, detail: String(error) })
  console.error('  ✗ ' + name + '  —  ' + String(error && error.stack ? error.stack.split('\n').slice(0, 5).join(' | ') : error))
}

async function check(name, fn) {
  try {
    const detail = await fn()
    pass(name, detail === undefined ? '' : String(detail))
  } catch (error) {
    fail(name, error)
  }
}

const logger = { info() {}, warn() {}, error() {}, debug() {}, audit() {} }

async function loadHost(name) {
  return await import(pathToFileURL(path.join(pluginRoot, 'host', name + '.js')).href)
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8')
}

function fileSizeLabel(bytes) {
  return (bytes / 1024).toFixed(1) + ' KB'
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else out.push(full)
  }
  return out
}

function approx(value, expected, tolerance, label) {
  assert.ok(Math.abs(Number(value) - Number(expected)) <= tolerance, (label || '') + ' 期望 ' + expected + ' ± ' + tolerance + '，实际 ' + value)
}

function finiteAll(value, trail = '') {
  if (typeof value === 'number') assert.ok(Number.isFinite(value), '非有限数值：' + trail)
  else if (Array.isArray(value)) value.forEach((item, index) => finiteAll(item, trail + '[' + index + ']'))
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) finiteAll(item, trail + '.' + key)
  }
}

function triangleArea(mesh) {
  let area = 0
  for (const [i, j, k] of mesh.faces) {
    const origin = mesh.vertices[i]
    const [x, y, z] = mesh.vertices[j].map((p, a) => p - origin[a])
    const [u, v, w] = mesh.vertices[k].map((p, a) => p - origin[a])
    const value = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2
    assert.ok(value > 1e-6, '存在非有限或退化三角面')
    area += value
  }
  return area
}

function verifyPouch(spec, box) {
  const fin = ['pillow', 'side-gusset'].includes(spec.style)
  const w = fin ? 2 * (spec.lengthMm + spec.widthMm + spec.sealMm) : 2 * spec.depthMm + spec.widthMm
  const h = fin ? spec.depthMm : spec.lengthMm
  const flat = box.flat
  approx(flat.widthMm, w, 1e-6, '膜宽')
  approx(flat.heightMm, h, 1e-6, '毛坯走料长度')
  approx(flat.metrics.dielineAreaMm2, w * h, 0.001, '膜面积')
  const byKind = kind => flat.paths.filter(p => p.kind === kind)
  assert.equal(byKind('crease').length, (fin ? 2 : 1) * (spec.widthMm ? 3 : 1))
  assert.equal(byKind('safe').length, fin ? 3 : 2)
  assert.ok(byKind('seal').length > 0)
  assert.equal(byKind('notch').length, spec.tearNotchMm ? 4 : 0)
  assert.deepEqual(byKind('zipper').filter(p => !p.closed).map(p => p.points[0][0]),
    spec.zipperOffsetMm ? [spec.zipperOffsetMm, w - spec.zipperOffsetMm] : [])
  const start = buildPouchMesh(spec, 0)
  approx(triangleArea(start), w * h, 0.001, '平片网格面积')
  approx(start.bbox.size[2], 0, 1e-6, '平片厚向坐标')
  for (let i = 1; i <= 30; i++) {
    const mesh = buildPouchMesh(spec, i / 30)
    assert.equal(mesh.faces.length, start.faces.length)
    assert.equal(mesh.faceKinds.length, mesh.faces.length)
    assert.ok(mesh.faceKinds.includes('seal') && mesh.faceKinds.includes('panel'))
    assert.equal(mesh.faceKinds.includes('zipper'), Boolean(spec.zipperOffsetMm))
    assert.equal(mesh.faceKinds.includes('gusset'), Boolean(spec.widthMm))
    triangleArea(mesh)
  }
  const last = buildPouchMesh(spec, 1)
  assert.deepEqual(last, box.mesh)
  assert.deepEqual(last.bbox, box.fold.foldedBBox)
  assert.ok(last.bbox.size[2] > buildPouchMesh(spec, 0.7).bbox.size[2], '充填后袋体应撑开')
  approx(last.bbox.size[0], spec.lengthMm, 0.05, '袋面宽')
  approx(last.bbox.size[1], spec.depthMm, 0.05, '袋高')
}

function verifyRoll(spec, plan, flat) {
  const r = plan.roll
  assert.equal(plan.layout, 'roll')
  assert.equal(plan.ups, r.lanes * r.rows)
  assert.equal(plan.placements.length, plan.ups)
  assert.ok(plan.placements.every(p => !p.rotated))
  assert.ok(plan.layoutValidation.ok)
  assert.equal(r.netRepeats, Math.ceil(spec.quantity / plan.ups))
  assert.ok(r.runRepeats >= r.netRepeats && r.grossRepeats === r.runRepeats + r.setupRepeats)
  approx(r.repeatMm, r.pitchMm * r.rows, 1e-5, '版周')
  approx(r.grossLengthM, r.repeatMm * r.grossRepeats / 1000, 1e-5, '总备料长度')
  approx(r.webWidthMm, r.trimEachMm * 2 + r.laneWidthMm + (r.lanes - 1) * r.lanePitchMm, 1e-5, '分切宽度闭合')
  assert.ok(r.lanePitchMm + 0.001 >= flat.widthMm + 2 * spec.bleedMm + spec.gapMm)
  assert.ok(r.pitchMm + 0.001 >= flat.heightMm + 2 * spec.bleedMm + spec.gapMm)
  if (spec.webWidthMm) assert.equal(r.webWidthMm, spec.webWidthMm)
  if (spec.repeatMm) assert.equal(r.repeatMm, spec.repeatMm)
}

function verifyLayers(folder, flat) {
  const svg = fs.readFileSync(path.join(folder, 'drawings/刀模展开图.svg'), 'utf8')
  const dxf = fs.readFileSync(path.join(folder, 'drawings/刀模展开图.dxf'), 'utf8').replaceAll('\r', '')
  for (const kind of new Set(flat.paths.map(p => p.kind))) {
    assert.ok(svg.includes('data-layer="' + kind + '"'), 'SVG 缺少 ' + kind)
    assert.ok(dxf.includes('\nLINE\n8\n' + kind.toUpperCase() + '\n'), 'DXF 缺少 ' + kind + ' 实体')
  }
  if (flat.paths.some(p => p.kind === 'kiss')) {
    assert.ok(!dxf.includes('\nLINE\n8\nCUT\n'), '半穿标签不应包含底纸切穿线')
  }
}

async function main() {
  fs.mkdirSync(workspace, { recursive: true })
  fs.copyFileSync(path.join(pluginRoot, 'benchmark', 'fixtures', 'sample-dieline.svg'), path.join(workspace, 'sample-dieline.svg'))
  console.log('planb-pack-print 验收 · 输出目录 ' + outRoot)

  const catalog = await loadHost('catalog')
  const specModule = await loadHost('spec')
  const boxModule = await loadHost('box')
  const impositionModule = await loadHost('imposition')
  const layoutCheck = await loadHost('layout-check')
  const drawingsModule = await loadHost('drawings')
  const meshExport = await loadHost('mesh-export')
  const assembleModule = await loadHost('assemble')
  const previewModule = await loadHost('preview')
  const reportModule = await loadHost('report')
  const host = await loadHost('index')

  await check('插件清单与数据目录', () => {
    const manifest = readJson(path.join(pluginRoot, 'plugin.json'))
    assert.equal(manifest.id, 'planb-pack-print')
    assert.equal(manifest.name, '包装印刷工程')
    assert.ok(manifest.capabilities.includes('tools'))
    assert.ok(manifest.capabilities.includes('client'))
    assert.ok(manifest.client.entry === './client/index.js')
    assert.ok(manifest.host.entry === './host/index.js')
    assert.ok(catalog.BOARDS.length >= 21)
    assert.equal(catalog.STYLES.length, 18)
    assert.deepEqual(catalog.STRUCTURES.map(s => s.id).sort(), catalog.STYLES.map(s => s.id).sort())
    assert.ok(catalog.listStructures().every((item) => item.standard && item.features && item.dimensionBasis))
    assert.equal(catalog.getStructure('rsc').knownSample.expected.flatWidthMm, 1425)
    assert.ok(catalog.getStructure('rte').knownSample.expected.lipWidthRatio[0] <= 0.72)
    assert.ok(catalog.SHEET_PARENTS.length >= 5)
    assert.deepEqual(Object.keys(catalog.PRINT_METHODS).sort(), ['digital', 'flexo', 'gravure', 'offset', 'web-digital', 'web-flexo'])
    return catalog.BOARDS.length + ' 种材料 / 18 种结构 / ' + catalog.SHEET_PARENTS.length + ' 全张 / 6 印刷方式'
  })

  await check('数据价格与家族完整性', () => {
    for (const board of catalog.BOARDS) {
      assert.ok(board.priceCnyPerM2 > 0, board.id + ' 缺价格')
      assert.ok(board.caliperMm > 0, board.id + ' 缺厚度')
      assert.ok(['folding-carton', 'corrugated', 'flexible', 'label', 'commercial'].includes(board.family))
      assert.ok(catalog.boardPricePerM2(board) > 0)
    }
    for (const style of catalog.STYLES) {
      assert.ok(style.ranges.lengthMm[0] < style.ranges.lengthMm[1])
      assert.ok(catalog.boardsForStyle(style).length >= 1)
    }
    for (const parent of catalog.SHEET_PARENTS) {
      for (const split of parent.splits) assert.ok(split.widthMm > 0 && split.heightMm > 0 && split.cols > 0 && split.rows > 0)
    }
    return '纸板价格/厚度/家族，盒型范围，开纸拆分均有效'
  })

  const cases = [
    { style: 'rte', lengthMm: 90, widthMm: 55, depthMm: 130, material: 'SBS-350', quantity: 5000 },
    { style: 'ste', lengthMm: 120, widthMm: 60, depthMm: 160, material: 'FBB-350', quantity: 3000, finishings: ['laminate-matte'] },
    { style: 'sleeve', lengthMm: 160, widthMm: 45, depthMm: 90, material: 'CCNB-350', quantity: 2000 },
    { style: 'rsc', lengthMm: 400, widthMm: 300, depthMm: 300, material: 'CORR-B', quantity: 2000 },
    { style: 'tray', lengthMm: 180, widthMm: 120, depthMm: 50, material: 'SBS-350', quantity: 2000 },
    { style: 'hsc', lengthMm: 400, widthMm: 300, depthMm: 300, material: 'CORR-B', quantity: 2000 },
    { style: 'fol', lengthMm: 360, widthMm: 220, depthMm: 240, material: 'CORR-B', quantity: 2000 },
  ]
  const prepared = []
  for (const item of cases) {
    const spec = specModule.normalizeSpec(item, { defaultStyle: item.style, defaultMaterial: item.material, region: 'shenzhen' })
    const validation = specModule.validateSpec(spec)
    prepared.push({ item, spec, validation })
    await check('规格归一化 · ' + item.style, () => {
      assert.equal(spec.style, item.style)
      assert.equal(spec.boardId, item.material)
      assert.ok(spec.lengthMm > 0 && spec.widthMm > 0 && spec.depthMm > 0)
      assert.equal(validation.ok, true, validation.errors.join('；'))
      return spec.styleName + ' ' + spec.lengthMm + '×' + spec.widthMm + '×' + spec.depthMm + ' / ' + spec.boardName
    })
  }

  const boxes = []
  for (const entry of prepared) {
    const { spec } = entry
    const box = await boxModule.buildBox(spec, catalog)
    boxes.push({ spec, box })
    await check('盒型几何与折叠树 · ' + spec.style, () => {
      assert.equal(box.style, spec.style)
      assert.ok(box.structure && box.structure.id === spec.style, '缺少结构库元数据')
      assert.ok(box.structure.standard && box.structure.params, '结构库没有解析参数')
      assert.ok(box.flat && Array.isArray(box.flat.paths) && box.flat.paths.length >= 6, 'flat.paths 不足')
      assert.ok(box.flat.widthMm > 0 && box.flat.heightMm > 0)
      assert.ok(box.flat.metrics && box.flat.metrics.dielineAreaMm2 > 0)
      assert.ok(Array.isArray(box.fold.nodes) && box.fold.nodes.length === ({ sleeve: 5, tray: 5, hsc: 9 }[spec.style] || 13))
      const roots = box.fold.nodes.filter((node) => !node.parentId)
      assert.equal(roots.length, 1, '折叠树必须有且只有一个根节点')
      const ids = new Set(box.fold.nodes.map((node) => node.id))
      for (const node of box.fold.nodes) {
        assert.ok(Array.isArray(node.polygon) && node.polygon.length >= 3, node.id + ' 多边形不足')
        if (node.parentId) assert.ok(ids.has(node.parentId), node.id + ' 父节点不存在')
        if (node.parentId) assert.ok(node.hinge && Array.isArray(node.hinge.origin) && Array.isArray(node.hinge.axis), node.id + ' 缺少 hinge')
        assert.ok(Number.isFinite(node.targetDeg))
      }
      assert.ok(Array.isArray(box.fold.stages) && box.fold.stages.length >= 1)
      let last = 0
      for (const stage of box.fold.stages) {
        assert.ok(stage.start >= last - 1e-6 && stage.end >= stage.start, 'stage 区间不单调')
        last = stage.end
      }
      approx(box.fold.stages[box.fold.stages.length - 1].end, 1, 1e-6, '最后一个 stage')
      if (spec.style === 'rte' || spec.style === 'ste') {
        assert.ok(box.structure.params.glueWidthMm >= 10 && box.structure.params.glueWidthMm <= 16)
        assert.ok(box.structure.params.lipWidthRatio >= 0.65 && box.structure.params.lipWidthRatio <= 0.8)
        const model = buildFoldModel(box.fold)
        const folded = computeNodeMatrices(model, 1)
        const lips = model.nodes.filter(node => node.kind === 'lip')
        assert.equal(lips.length, 2)
        for (const lip of lips) {
          const top = lip.id === 'top-lip'
          assert.equal(lip.targetDeg, top ? 90 : -90)
          const points = nodeWorldPolygon(lip, folded[lip.index])
          assert.ok(points.every(([x, y, z]) => x > 0 && x < spec.lengthMm && y >= -1e-6 && y <= spec.depthMm + 1e-6 && z > 0 && z < spec.widthMm))
          approx(Math.max(...points.map(([, y]) => top ? spec.depthMm - y : y)), box.structure.params.lipDepthMm, 0.01, '插入深度')
        }
        const glue = box.fold.nodes.find((node) => node.id === 'glue')
        assert.ok(glue && glue.polygon.length === 6, '粘口缺少斜切角')
        assert.ok(box.fold.nodes.filter((node) => node.kind === 'lip').every((node) => node.polygon.length >= 8), '插舌缺少刀口细节')
      }
      if (spec.family === 'corrugated') {
        const flap = spec.style === 'fol' ? spec.widthMm - 2 : spec.widthMm / 2 - 2
        approx(box.structure.params.majorDepthMm, flap, 1e-6, '长摇盖深度')
        approx(box.flat.widthMm, 2 * spec.lengthMm + 2 * spec.widthMm + box.structure.params.glueWidthMm, 0.02, 'RSC 展开宽')
        approx(box.flat.heightMm, spec.depthMm + flap * (spec.style === 'hsc' ? 1 : 2), 0.02, '瓦楞展开高')
        assert.equal(box.fold.nodes.some(node => node.role.startsWith('top-')), spec.style !== 'hsc')
      }
      if (spec.style === 'rte') {
        const sp = box.structure.params
        approx(box.flat.widthMm, 2 * spec.lengthMm + 2 * spec.widthMm + sp.glueWidthMm, 0.02, 'RTE 展开宽')
        approx(box.flat.heightMm, spec.depthMm + 2 * Math.max(sp.dustDepthMm, sp.tuckDepthMm + sp.lipDepthMm), 0.05, 'RTE 展开高')
      }
      const bbox = box.fold.foldedBBox
      assert.ok(bbox && bbox.min.length === 3 && bbox.max.length === 3)
      const size = bbox.size || [bbox.max[0] - bbox.min[0], bbox.max[1] - bbox.min[1], bbox.max[2] - bbox.min[2]]
      const expectedMax = Math.max(spec.lengthMm, spec.widthMm, spec.depthMm)
      const actualMax = Math.max(...size)
      assert.ok(actualMax > expectedMax * 0.8 && actualMax < expectedMax + 30, '折合包围盒异常：' + size.join('×'))
      assert.ok(box.mesh && box.mesh.faces.length > 0 && box.mesh.vertexCount > 0)
      assert.ok(Array.isArray(box.warnings))
      return '展开 ' + box.flat.widthMm.toFixed(1) + '×' + box.flat.heightMm.toFixed(1) + ' mm / ' + box.fold.nodes.length + ' 节点 / ' + box.mesh.triangleCount + ' 三角面 / bbox ' + size.map((value) => value.toFixed(1)).join('×')
    })
  }

  for (const entry of boxes) {
    const { spec, box } = entry
    await check('拼版与开纸 · ' + spec.style, () => {
      const plan = impositionModule.buildImposition(box, spec, catalog)
      assert.ok(plan.printSheet && plan.printSheet.widthMm > 0 && plan.printSheet.heightMm > 0)
      assert.ok(plan.parent && plan.parent.name)
      assert.equal(plan.ups, plan.cols * plan.rows)
      assert.ok(plan.ups >= 1)
      assert.equal(plan.placements.length, plan.ups)
      const maxX = plan.margins.leftMm + plan.cols * plan.pieceWidthMm
      const maxY = plan.margins.gripMm + plan.rows * plan.pieceHeightMm
      assert.ok(maxX <= plan.printSheet.widthMm + 0.01, '拼版越出纸张宽度')
      assert.ok(maxY <= plan.printSheet.heightMm + 0.01, '拼版越出纸张高度')
      for (const placement of plan.placements) {
        assert.ok(placement.xMm >= 0 && placement.yMm >= 0)
        assert.ok(placement.col < plan.cols && placement.row < plan.rows)
      }
      assert.ok(plan.utilizationPct > 0 && plan.utilizationPct < 100)
      assert.ok(plan.sheetsRequired >= 1 && plan.grossSheets >= plan.sheetsRequired)
      assert.ok(plan.cutPlan && Array.isArray(plan.cutPlan.instructions) && plan.cutPlan.instructions.length >= 1)
      assert.ok(plan.layoutValidation && plan.layoutValidation.ok, '拼版轮廓自检未通过')
      return plan.printSheet.name + ' ' + plan.ups + ' ups / 净 ' + plan.sheetsRequired + ' 张 / 利用率 ' + plan.utilizationPct.toFixed(1) + '% / 纹向 ' + (plan.grainOk ? 'OK' : '不满足')
    })
  }

  await check('内尺寸基准换算与外廓', () => {
    const spec = specModule.normalizeSpec({ style: 'rte', lengthMm: 90, widthMm: 55, depthMm: 130, material: 'SBS-350', sizeBasis: 'inside' }, { defaultStyle: 'rte', defaultMaterial: 'SBS-350', region: 'shenzhen' })
    assert.equal(spec.sizeBasis, 'inside')
    assert.equal(spec.inputLengthMm, 90)
    assert.ok(spec.lengthMm > 90 && spec.lengthMm < 92)
    const box = boxModule.buildBox(spec, catalog)
    assert.equal(box.dimensions.sizeBasis, 'inside')
    assert.equal(box.dimensions.inputLengthMm, 90)
    assert.ok(box.dimensions.outerEnvelopeMm && box.dimensions.outerEnvelopeMm.lengthMm > 90)
    assert.ok(box.flat.widthMm > 300)
    return '输入内尺寸 90 → 外尺寸 ' + box.dimensions.lengthMm + ' mm / 外廓 ' + box.dimensions.outerEnvelopeMm.lengthMm + ' mm'
  })

  await check('异形排样（nest）', () => {
    const entry = prepared.find((item) => item.spec.style === 'rte')
    const spec = specModule.normalizeSpec({ ...entry.spec, layoutMode: 'nest', allowRotate: true }, {})
    const box = boxModule.buildBox(spec, catalog)
    const plan = impositionModule.buildImposition(box, spec, catalog)
    assert.equal(plan.layout, 'nest')
    assert.ok(plan.ups >= 1)
    assert.equal(plan.placements.length, plan.ups)
    assert.ok(plan.placements.every((item) => Number.isFinite(item.rotationDeg) && Number.isFinite(item.localMinX) && Number.isFinite(item.localMinY)))
    assert.ok(plan.utilizationPct > 0 && plan.utilizationPct <= 100)
    assert.ok(plan.layoutValidation && plan.layoutValidation.ok, '异形排样轮廓自检未通过')
    return '异形排样 ' + plan.ups + ' 件/张 / 利用率 ' + plan.utilizationPct.toFixed(1) + '% / ' + plan.placements.length + ' 个 placement / 无重叠越界'
  })

  const drawingBox = boxes[0]
  await check('拼版重叠检测器能报错', () => {
    const box = {
      flat: { minX: 0, minY: 0, widthMm: 100, heightMm: 50 },
      nestingPolygons: [[[0, 0], [100, 0], [100, 50], [0, 50]]],
    }
    const plan = {
      printSheet: { widthMm: 300, heightMm: 200 },
      margins: { leftMm: 0, gripMm: 0 },
      placements: [
        { xMm: 10, yMm: 10, rotationDeg: 0, localMinX: 0, localMinY: 0 },
        { xMm: 30, yMm: 10, rotationDeg: 0, localMinX: 0, localMinY: 0 },
      ],
    }
    const result = layoutCheck.validateImposition(box, plan)
    assert.equal(result.ok, false)
    assert.equal(result.overlaps.length >= 1, true)
    return '重叠对 ' + result.overlaps.length + ' / 越界 ' + result.outOfBounds.length
  })

  await check('刀模 SVG/DXF 与拼版/开纸图', () => {
    const dieline = drawingsModule.buildDielineFiles(drawingBox.box, drawingBox.spec)
    const plan = impositionModule.buildImposition(drawingBox.box, drawingBox.spec, catalog)
    const imp = drawingsModule.buildImpositionFiles(drawingBox.box, drawingBox.spec, plan)
    const cutting = drawingsModule.buildCuttingPlanSvg(drawingBox.box, drawingBox.spec, plan)
    assert.match(dieline.svg, /<svg[\s>]/)
    assert.match(dieline.svg, /viewBox=/)
    assert.match(dieline.svg, /mm/)
    assert.match(dieline.dxf, /SECTION/)
    assert.match(dieline.dxf, /LINE/)
    assert.match(dieline.dxf, /CUT/)
    assert.match(dieline.dxf, /CREASE/)
    assert.ok(dieline.metrics.entityCount > 20, 'DXF 实体不足：' + dieline.metrics.entityCount)
    assert.match(imp.svg, /<svg[\s>]/)
    assert.match(imp.dxf, /SECTION/)
    assert.match(cutting, /<svg[\s>]/)
    assert.ok(imp.metrics.entityCount > 20)
    return '刀模 DXF ' + dieline.metrics.entityCount + ' 实体 / 拼版 DXF ' + imp.metrics.entityCount + ' 实体 / SVG 与开纸图可渲染'
  })

  await check('极端长名称刀模图（3 种盒型）：审计 0 error', () => {
    const dir = path.join(outRoot, 'extreme')
    fs.rmSync(dir, { recursive: true, force: true })
    fs.mkdirSync(dir, { recursive: true })
    const samples = boxes.slice(0, 3)
    samples.forEach((entry, index) => {
      const spec = {
        ...entry.spec,
        styleName: '超长包装盒名称测试'.repeat(8),
        boardName: '超长材料名称与结构说明'.repeat(4),
      }
      const extreme = drawingsModule.buildDielineFiles(entry.box, spec)
      fs.writeFileSync(path.join(dir, 'dieline-extreme-' + (index + 1) + '.svg'), extreme.svg)
    })
    // 极端长名称允许文字压示意线（warning），但不允许越框或文字互压
    return samples.length + ' 种盒型 · ' + auditDrawingFolder('', [dir],
      { requireZero: ['outside-frame', 'text-overlap'] })
  })

  await check('OBJ/STL 导出', () => {
    const obj = meshExport.meshToObj(drawingBox.box.mesh, 'verify-box')
    const stl = meshExport.meshToStl(drawingBox.box.mesh, 'verify-box')
    assert.match(obj, /^#/m)
    assert.match(obj, /^v\s/m)
    assert.match(obj, /^f\s/m)
    assert.match(stl, /facet normal/)
    assert.ok((stl.match(/facet normal/g) || []).length === drawingBox.box.mesh.faces.length)
    return 'OBJ ' + fileSizeLabel(Buffer.byteLength(obj)) + ' / STL ' + fileSizeLabel(Buffer.byteLength(stl))
  })

  await check('几何确定性（重复构建一致）', () => {
    const again = boxModule.buildBox(drawingBox.spec, catalog)
    assert.deepEqual(again.fold.nodes.map((node) => node.polygon), drawingBox.box.fold.nodes.map((node) => node.polygon))
    assert.deepEqual(again.fold.foldedBBox, drawingBox.box.fold.foldedBBox)
    assert.deepEqual(again.mesh.faces, drawingBox.box.mesh.faces)
    return '展开坐标/折叠 bbox/面索引一致'
  })

  const tools = {}
  const ctx = {
    dir: pluginRoot,
    logger,
    tools: {
      register: (entry) => {
        tools[entry.definition.name] = entry
        return () => { delete tools[entry.definition.name] }
      },
    },
  }
  const dispose = host.apply(ctx, {
    outputSubdir: 'pack',
    defaultStyle: 'rte',
    defaultMaterial: 'SBS-350',
    region: 'shenzhen',
    defaultQuantity: 5000,
  })
  await check('注册 8 个包装印刷工具', () => {
    const names = Object.keys(tools).sort()
    assert.deepEqual(names, ['pack_2d_export', 'pack_3d_export', 'pack_catalog', 'pack_imposition_replan', 'pack_quote', 'pack_reference', 'pack_scheme_generate', 'pack_svg_import'])
    return names.join('、')
  })

  await check('参考与数据目录工具', async () => {
    const reference = await tools.pack_reference.run({ section: 'overview' }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.equal(reference.ok, true)
    assert.match(reference.output, /包装印刷工程/)
    assert.match(reference.output, /能力边界/)
    const styles = await tools.pack_catalog.run({ category: 'styles' }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.equal(styles.ok, true)
    assert.match(styles.output, /rte/)
    assert.match(styles.output, /rsc/)
    const structures = await tools.pack_catalog.run({ category: 'structures' }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.equal(structures.ok, true)
    assert.match(structures.output, /FEFCO 0211/)
    assert.match(structures.output, /粘口/)
    const boards = await tools.pack_catalog.run({ category: 'boards', family: 'folding-carton' }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.match(boards.output, /SBS-350/)
    const methods = await tools.pack_catalog.run({ category: 'print-methods' }, { workspacePath: workspace, permission: 'workspace-write' })
    assert.match(methods.output, /offset/)
    assert.match(methods.output, /flexo/)
    return 'reference + styles/structures/boards/print-methods'
  })

  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  const generated = await tools.pack_scheme_generate.run({
    name: 'verify-rte',
    style: 'rte',
    lengthMm: 90,
    widthMm: 55,
    depthMm: 130,
    material: 'SBS-350',
    quantity: 5000,
    colors: 4,
    spotColors: ['PANTONE 185 C'],
    finishings: ['laminate-matte', 'foil-stamp'],
    overwrite: true,
  }, runCtx)
  await check('全链路生成 RTE 方案', () => {
    assert.equal(generated.ok, true, generated.error)
    assert.match(generated.output, /包装印刷方案已生成/)
    assert.ok(Array.isArray(generated.deliverables) && generated.deliverables.length >= 8, 'deliverables=' + (generated.deliverables || []).length)
    const names = new Set(generated.deliverables.map((item) => item.name))
    for (const name of ['方案说明书.md', '方案报告.html', '报价单.md', '报价明细.csv', '物料清单.csv', '工艺路线.csv', '刀模展开图.svg', '刀模展开图.dxf', '拼版图.svg', '拼版图.dxf', '开纸图.svg', '包装盒.obj', '包装盒.stl']) {
      assert.ok(names.has(name), '交付物缺少中文文件名：' + name)
    }
    assert.ok(generated.deliverables.every((item) => !/\.json$/i.test(item.name)), '内部计算文件不应作为交付物')
    assert.ok(!/\bJSON\b|schema|report\.json|scheme\.md|dieline\.|box\.(obj|stl)|\bBOM\b|ups/i.test(generated.output), '生成输出仍含技术细节：' + generated.output)
    return generated.output.split('\n').slice(0, 5).join(' / ')
  })

  await check('默认方案名与交付文件名使用中文', async () => {
    const result = await tools.pack_scheme_generate.run({ style: 'rte', lengthMm: 90, widthMm: 55, depthMm: 130, material: 'SBS-350', quantity: 1000, overwrite: true }, runCtx)
    assert.equal(result.ok, true, result.error)
    const sceneName = path.basename(result.scenePath)
    assert.match(sceneName, /^反向插口盒-\d+x\d+x\d+\.pack$/, '默认方案名应为中文：' + sceneName)
    const folderName = path.basename(path.dirname(result.scenePath))
    assert.equal(folderName + '.pack', sceneName)
    const defaultFolder = path.join(workspace, path.dirname(result.scenePath))
    for (const fixed of ['方案说明书.md', '方案报告.html', '报价单.md', '报价明细.csv', '物料清单.csv', '工艺路线.csv', 'drawings/刀模展开图.svg', 'drawings/拼版图.svg', 'drawings/开纸图.svg', '3d/包装盒.stl', '3d/包装盒.obj']) {
      assert.ok(fs.existsSync(path.join(defaultFolder, fixed)), '默认命名缺少：' + fixed)
    }
    assert.ok(result.deliverables.some((item) => item.name === '方案说明书.md'))
    assert.ok(!result.deliverables.some((item) => /\.json$/i.test(item.name)))
    return result.scenePath
  })

  const folder = path.join(workspace, 'pack', 'verify-rte')
  const sceneFile = path.join(folder, 'verify-rte.pack')
  const scene = fs.existsSync(sceneFile) ? readJson(sceneFile) : null
  await check('.pack schema/字段/体积', () => {
    assert.ok(scene, '.pack 未生成')
    assert.equal(scene.schema, 'planb-pack/scene/v1')
    assert.equal(scene.name, 'verify-rte')
    assert.ok(scene.box && scene.box.flat && scene.box.fold)
    assert.ok(scene.imposition && scene.imposition.ups >= 1)
    assert.ok(scene.printing && scene.printing.method)
    assert.ok(Array.isArray(scene.bom) && scene.bom.length >= 2)
    assert.ok(Array.isArray(scene.process) && scene.process.length >= 4)
    assert.ok(scene.cost && scene.cost.totalCny > 0)
    assert.ok(Array.isArray(scene.risks))
    assert.ok(Array.isArray(scene.artifacts) && scene.artifacts.length >= 8)
    assert.ok(scene.artifacts.every((item) => item.format !== 'json'), '内部计算文件不应列入产物清单')
    assert.ok(scene.artifacts.some((item) => item.path.endsWith('方案说明书.md')))
    assert.ok(scene.artifacts.every((item) => !/(^|\/)(scheme\.md|report\.html|report\.json|quote\.md|quote\.csv|bom\.csv|process\.csv|dieline\.|imposition\.|cutting\.svg|box\.(obj|stl))/.test(item.path)), '产物路径含英文交付文件名')
    finiteAll(scene, 'scene')
    const size = fs.statSync(sceneFile).size
    assert.ok(size < 1.9 * 1024 * 1024, '.pack 超过 1.9 MB：' + size)
    return fileSizeLabel(size) + ' / ' + scene.box.fold.nodes.length + ' 折叠节点 / ' + scene.imposition.ups + ' ups'
  })

  await check('产物文件齐全', () => {
    const required = [
      '方案说明书.md', '方案报告.html', '报价单.md', '报价明细.csv', '物料清单.csv', '工艺路线.csv',
      'drawings/刀模展开图.svg', 'drawings/刀模展开图.dxf', 'drawings/拼版图.svg', 'drawings/拼版图.dxf',
      'drawings/开纸图.svg', '3d/包装盒.obj', '3d/包装盒.stl',
    ]
    const missing = required.filter((relative) => !fs.existsSync(path.join(folder, relative)))
    assert.deepEqual(missing, [], '缺少产物：' + missing.join('、'))
    const retired = [
      'scheme.md', 'report.html', 'quote.md', 'quote.csv', 'bom.csv', 'process.csv',
      'drawings/dieline.svg', 'drawings/dieline.dxf', 'drawings/imposition.svg', 'drawings/imposition.dxf',
      'drawings/cutting.svg', '3d/box.obj', '3d/box.stl', 'analysis/svg-analysis.md',
    ]
    const leftover = retired.filter((relative) => fs.existsSync(path.join(folder, relative)))
    assert.deepEqual(leftover, [], '不应再生成英文交付文件名：' + leftover.join('、'))
    assert.ok(fs.statSync(path.join(folder, '3d/包装盒.stl')).size > 1000)
    assert.ok(fs.statSync(path.join(folder, 'drawings/刀模展开图.dxf')).size > 2000)
    return required.length + ' 个关键产物'
  })

  await check('图纸排版审计（P3 门禁）：文本互压/压线/越界 0', () => {
    return auditDrawingFolder('', [workspace], { requireZero: ['outside-frame', 'text-overlap', 'text-line'] })
  })

  await check('报价金额自洽', () => {
    const cost = scene.cost
    const lineSum = cost.lines.reduce((sum, line) => sum + (Number(line.amountCny) || 0), 0)
    approx(lineSum, cost.totalCny, 0.02 * Math.max(1, cost.totalCny), '成本行合计')
    const groupSum = cost.groups.reduce((sum, group) => sum + (Number(group.amountCny) || 0), 0)
    approx(groupSum, cost.totalCny, 0.02 * Math.max(1, cost.totalCny), '分组合计')
    approx(cost.unitCny, cost.totalCny / cost.quantity, Math.max(0.02, cost.totalCny / cost.quantity * 0.001), '单件成本')
    assert.ok(cost.totalCny > 0 && cost.unitCny > 0)
    assert.ok(cost.estimateRange && cost.estimateRange.low <= cost.totalCny && cost.estimateRange.high >= cost.totalCny)
    assert.ok(Array.isArray(cost.assumptions) && cost.assumptions.length >= 2)
    return '合计 ' + cost.totalCny.toFixed(2) + ' / 单件 ' + cost.unitCny.toFixed(2) + ' / 区间 ' + cost.estimateRange.low.toFixed(0) + '–' + cost.estimateRange.high.toFixed(0)
  })

  await check('报告与 CSV 可用', () => {
    const markdown = fs.readFileSync(path.join(folder, '方案说明书.md'), 'utf8')
    const html = fs.readFileSync(path.join(folder, '方案报告.html'), 'utf8')
    const bomCsv = fs.readFileSync(path.join(folder, '物料清单.csv'), 'utf8')
    const processCsv = fs.readFileSync(path.join(folder, '工艺路线.csv'), 'utf8')
    const quoteCsv = fs.readFileSync(path.join(folder, '报价明细.csv'), 'utf8')
    assert.match(markdown, /刀模|拼版|印刷|报价/)
    assert.match(markdown, /物料清单/)
    assert.match(html, /<html/i)
    assert.match(bomCsv.split('\n')[0], /序号,类别,名称,规格,单位,数量,单价,金额/)
    assert.match(processCsv.split('\n')[0], /序号,工序,部门/)
    assert.match(quoteCsv.split('\n')[0], /分组,项目,数量,单位,单价,金额/)
    assert.ok(bomCsv.split('\n').length >= 3)
    assert.ok(processCsv.split('\n').length >= 3)
    assert.ok(quoteCsv.split('\n').length >= 3)
    assert.ok(!/<script[^>]+src=/i.test(html), '报告 HTML 不应引用外部脚本')
    const internal = /scheme\.md|report\.html|report\.json|quote\.md|quote\.csv|bom\.csv|process\.csv|dieline\.|box\.(obj|stl)|svg-analysis\.|spec\.json|data\/structures\.json|JSON|schema|Python|bbox|traceback|stdout|stderr/i
    for (const [label, text] of [['方案说明书', markdown], ['方案报告', html], ['物料清单', bomCsv], ['工艺路线', processCsv], ['报价明细', quoteCsv]]) {
      assert.ok(!internal.test(text), label + ' 仍包含内部实现信息')
    }
    return '方案说明书.md ' + fileSizeLabel(Buffer.byteLength(markdown)) + ' / 方案报告.html ' + fileSizeLabel(Buffer.byteLength(html))
  })

  await check('宿主 .pack 预览接入', () => {
    const shared = fs.readFileSync(path.join(repoRoot, 'packages/shared/src/types.ts'), 'utf8')
    const serverPreview = fs.readFileSync(path.join(repoRoot, 'apps/server/src/preview.ts'), 'utf8')
    const documentPreview = fs.readFileSync(path.join(repoRoot, 'apps/web/src/features/preview/DocumentPreview.tsx'), 'utf8')
    assert.match(shared, /\| 'pack'/i)
    assert.match(serverPreview, /const PACK = new Set\(\['pack'\]\)/)
    assert.match(serverPreview, /kind: 'pack'/)
    assert.match(documentPreview, /pack: '包装印刷方案'/)
    assert.match(documentPreview, /kind === 'pack'/)
    return 'shared/server/web 均已接入 pack kind'
  })

  await check('重算拼版/开纸', async () => {
    const result = await tools.pack_imposition_replan.run({ scheme: 'pack/verify-rte/verify-rte.pack', quantity: 3600, sheetParent: 'zhengdu' }, runCtx)
    assert.equal(result.ok, true, result.error)
    const updated = readJson(sceneFile)
    assert.equal(updated.imposition.parent.id, 'zhengdu')
    assert.ok(updated.imposition.sheetsRequired >= 1)
    assert.equal(updated.spec.quantity, 3600)
    return updated.imposition.parent.name + ' / ' + updated.imposition.printSheet.name + ' / ' + updated.imposition.ups + ' ups / 净 ' + updated.imposition.sheetsRequired + ' 张'
  })

  await check('重算报价', async () => {
    const before = readJson(sceneFile).cost.unitCny
    const result = await tools.pack_quote.run({ scheme: 'pack/verify-rte/verify-rte.pack', quantity: 12000, region: 'dongguan', note: '验收备注' }, runCtx)
    assert.equal(result.ok, true, result.error)
    const updated = readJson(sceneFile)
    assert.equal(updated.spec.quantity, 12000)
    assert.equal(updated.spec.region, 'dongguan')
    assert.ok(updated.cost.unitCny > 0)
    assert.notEqual(updated.cost.unitCny, before)
    assert.match(fs.readFileSync(path.join(folder, '报价单.md'), 'utf8'), /验收备注|12000|12,000/)
    return '单件 ' + before.toFixed(2) + ' → ' + updated.cost.unitCny.toFixed(2)
  })

  await check('重建 2D 图纸', async () => {
    const before = fs.statSync(path.join(folder, 'drawings/刀模展开图.dxf')).mtimeMs
    const result = await tools.pack_2d_export.run({ scheme: 'pack/verify-rte/verify-rte.pack' }, runCtx)
    assert.equal(result.ok, true, result.error)
    const after = fs.statSync(path.join(folder, 'drawings/刀模展开图.dxf')).mtimeMs
    assert.ok(after >= before)
    assert.match(result.output, /二维图纸已重建/)
    assert.ok(!/\b2D\b|SVG|DXF|OBJ|STL|\bBOM\b|ups|实体|pack_3d_export/.test(result.output), '二维图纸输出仍含技术缩写：' + result.output)
    return '刀模展开图、拼版图与开纸图已刷新'
  })

  await check('重建 3D 模型', async () => {
    const result = await tools.pack_3d_export.run({ scheme: 'pack/verify-rte/verify-rte.pack', formats: ['obj', 'stl'] }, runCtx)
    assert.equal(result.ok, true, result.error)
    assert.match(result.output, /三维模型已重建/)
    assert.match(result.output, /外形尺寸/)
    assert.ok(fs.statSync(path.join(folder, '3d/包装盒.obj')).size > 1000)
    assert.ok(fs.statSync(path.join(folder, '3d/包装盒.stl')).size > 1000)
    return '包装盒.obj / 包装盒.stl 已重建'
  })

  await check('瓦楞 RSC 全链路生成', async () => {
    const result = await tools.pack_scheme_generate.run({
      name: 'verify-rsc',
      style: 'rsc',
      lengthMm: 400,
      widthMm: 300,
      depthMm: 300,
      material: 'CORR-B',
      quantity: 2000,
      colors: 1,
      printMethod: 'auto',
      overwrite: true,
    }, runCtx)
    assert.equal(result.ok, true, result.error)
    const rscScene = readJson(path.join(workspace, 'pack', 'verify-rsc', 'verify-rsc.pack'))
    assert.equal(rscScene.spec.family, 'corrugated')
    assert.equal(rscScene.printing.method, 'flexo')
    assert.ok(rscScene.imposition.printSheet.widthMm >= 400)
    return rscScene.printing.methodName + ' / ' + rscScene.imposition.printSheet.name + ' / ' + rscScene.imposition.ups + ' ups'
  })

  const products = [
    { style: 'three-side-seal', sealMm: 9, endSealMm: 12, tearNotchMm: 18 },
    { style: 'pillow', lengthMm: 135, depthMm: 210, sealMm: 11 },
    { style: 'stand-up', widthMm: 68, printMethod: 'web-flexo' },
    { style: 'side-gusset', widthMm: 64 },
    { style: 'zipper-pouch', printMethod: 'gravure', quantity: 50000, webWidthMm: 1100, repeatMm: 600, zipperOffsetMm: 33, tearNotchMm: 19 },
    { style: 'roll-label', printMethod: 'web-digital', webWidthMm: 330, repeatMm: 305, cornerRadiusMm: 4 },
    { style: 'round-label', lengthMm: 80, widthMm: 50 },
    { style: 'flyer', printSides: 2 },
    { style: 'card', cornerRadiusMm: 4 },
    { style: 'bifold', printSides: 2 },
    { style: 'z-fold', printSides: 2 },
  ]
  for (const item of products) {
    const name = 'verify-' + item.style
    const folder = path.join(workspace, 'pack', name)
    const file = path.join(folder, name + '.pack')
    const scheme = 'pack/' + name + '/' + name + '.pack'
    const spec = specModule.normalizeSpec(item)
    const pouch = spec.family === 'flexible'
    const label = spec.family === 'label'
    await check('展开与成形 · ' + item.style, () => {
      const validation = specModule.validateSpec(spec)
      assert.ok(validation.ok, validation.errors.join('，'))
      const box = boxModule.buildBox(spec, catalog)
      const { flat } = box
      if (pouch) verifyPouch(spec, box)
      else {
        const panels = ({ bifold: 2, 'z-fold': 3 })[item.style] || 1
        assert.equal(flat.widthMm, panels * spec.lengthMm)
        assert.equal(flat.heightMm, spec.widthMm)
        assert.equal(flat.paths.filter(p => p.kind === 'safe').length, panels)
        assert.deepEqual(flat.paths.filter(p => p.kind === 'crease').map(p => p.points[0][0]),
          Array.from({ length: panels - 1 }, (_, i) => spec.lengthMm * (i + 1)))
        const outline = flat.paths.find(p => p.kind === (label ? 'kiss' : 'cut'))
        assert.ok(outline.closed)
        const radius = item.cornerRadiusMm || 0
        const area = item.style === 'round-label' ? Math.PI * flat.widthMm * flat.heightMm / 4
          : flat.widthMm * flat.heightMm - (4 - Math.PI) * radius * radius
        approx(flat.metrics.dielineAreaMm2, area, area * 0.001, '轮廓面积')
        assert.equal(box.fold.nodes.length, 0)
        assert.equal(box.mesh.faces.length, 0)
      }
      return flat.widthMm + '×' + flat.heightMm + ' mm / ' + (pouch ? '31 帧膜面' : '平面印品')
    })
    await check('工艺、拼版和产物 · ' + item.style, async () => {
      const result = await tools.pack_scheme_generate.run({ name, quantity: spec.quantity, ...item }, runCtx)
      assert.equal(result.ok, true, result.error)
      const output = readJson(file)
      const { box, imposition, printing, cost, preflight } = output
      assert.ok(fs.statSync(file).size < 1900 * 1024)
      assert.equal(output.spec.style, item.style)
      assert.ok(cost.totalCny > 0)
      assert.ok(imposition.layoutValidation.ok)
      assert.equal(printing.printSides, spec.printSides)
      if (item.printMethod) assert.equal(printing.method, item.printMethod)
      assert.ok(preflight.checks.some(c => c.code === 'sample' && c.level === 'review'))
      if (pouch || label) verifyRoll(spec, imposition, box.flat)
      if (label) {
        assert.ok(output.bom.some(line => line.id === 'core'))
        assert.ok(output.process.some(row => row.name.includes('半穿')))
      }
      if (spec.zipperOffsetMm) assert.ok(output.bom.some(line => line.id === 'zipper'))
      verifyLayers(folder, box.flat)
      for (const ext of ['stl', 'obj']) {
        const model = output.artifacts.find(artifact => artifact.format === ext)
        assert.equal(Boolean(model), pouch)
        if (model) assert.ok(fs.statSync(path.join(workspace, model.path)).size > 1000)
      }
      if (!pouch) {
        const model = await tools.pack_3d_export.run({ scheme }, runCtx)
        assert.equal(model.ok, false, '平面印品不得生成空网格')
      }
      finiteAll(output)
      return printing.method + ' / ' + imposition.ups + ' 拼 / ' + preflight.label
    })
  }

  await check('预检阻断与复核状态同步到方案和报告', async () => {
    const result = await tools.pack_scheme_generate.run({
      name: 'press-limits', style: 'stand-up', pressColors: 2, maxPressWidthMm: 100, minBleedMm: 5,
    }, runCtx)
    assert.equal(result.ok, true, result.error)
    const dir = path.join(workspace, 'pack', 'press-limits')
    const scene = readJson(path.join(dir, 'press-limits.pack'))
    assert.equal(scene.preflight.status, 'blocked')
    assert.deepEqual(readJson(path.join(dir, 'report.json')).preflight, scene.preflight)
    for (const code of ['colors', 'press-width', 'bleed']) {
      assert.ok(scene.preflight.checks.some(check => check.code === code && check.level === 'block'), code)
    }
    for (const id of ['scheme', 'report-html']) {
      const file = scene.artifacts.find(artifact => artifact.id === id)
      const content = fs.readFileSync(path.join(workspace, file.path), 'utf8')
      assert.ok(content.includes(scene.preflight.label))
      assert.ok(content.includes(scene.imposition.roll.grossLengthM + ' m'))
    }
    return '幅宽、色组、出血限制及卷材长度'
  })

  await check('白样与纯专色分开计费', async () => {
    for (const style of ['rte', 'zipper-pouch', 'roll-label', 'flyer']) {
      const name = 'blank-' + style
      const run = await tools.pack_scheme_generate.run({ name, style, colors: 0, quantity: 10000 }, runCtx)
      assert.equal(run.ok, true, run.error)
      const scheme = 'pack/' + name + '/' + name + '.pack'
      const initial = readJson(path.join(workspace, scheme))
      assert.ok(initial.printing.blank)
      assert.equal(initial.printing.ink.grams, 0)
      assert.ok(initial.cost.totalCny > 0)
      const result = await tools.pack_quote.run({ scheme, spotColors: ['专色红'] }, runCtx)
      assert.equal(result.ok, true, result.error)
      const revised = readJson(path.join(workspace, scheme))
      assert.ok(!revised.printing.blank)
      assert.equal(revised.spec.processColors, 0)
      assert.ok(revised.printing.ink.grams > 0)
    }
    return '四类零印色订单与单专色重算'
  })

  await check('重算保留内尺寸、印色和制袋参数', async () => {
    const cases = [
      { style: 'ste', sizeBasis: 'inside', lengthMm: 111, widthMm: 52, depthMm: 147, colors: 2 },
      { style: 'zipper-pouch', tearNotchMm: 21, zipperOffsetMm: 34, sealMm: 11, endSealMm: 12, colors: 3, webWidthMm: 1100, repeatMm: 600 },
    ]
    for (const item of cases) {
      const name = 'replan-' + item.style
      const scheme = 'pack/' + name + '/' + name + '.pack'
      const run = await tools.pack_scheme_generate.run({ name, ...item }, runCtx)
      assert.equal(run.ok, true, run.error)
      const initial = readJson(path.join(workspace, scheme))
      for (const tool of [tools.pack_quote, tools.pack_imposition_replan, tools.pack_2d_export, tools.pack_3d_export]) {
        const result = await tool.run({ scheme }, runCtx)
        assert.equal(result.ok, true, result.error)
        const after = readJson(path.join(workspace, scheme))
        assert.deepEqual(after.box.flat.paths.map(p => ({ kind: p.kind, points: p.points, closed: Boolean(p.closed) })),
          initial.box.flat.paths.map(p => ({ kind: p.kind, points: p.points, closed: Boolean(p.closed) })),
          item.style + ' 重算刀版发生变化，工具 ' + tool.definition.name)
        assert.deepEqual(after.box.fold.foldedBBox, initial.box.fold.foldedBBox)
        assert.equal(after.spec.processColors, item.colors)
        assert.equal(after.spec.webWidthMm, item.webWidthMm)
        assert.equal(after.spec.repeatMm, item.repeatMm)
      }
    }
  })

  await check('未知结构、封边冲突、无效机台和卷料拒绝且不写产物', async () => {
    const cases = [
      { style: 'unregistered' },
      { style: 'rte', material: 'missing-board' },
      { style: 'rte', quantity: 0 },
      { style: 'pillow', widthMm: 21 },
      { style: 'pillow', tearNotchMm: 20 },
      { style: 'pillow', printSides: 2 },
      { style: 'stand-up', sizeBasis: 'inside' },
      { style: 'stand-up', sealMm: 1 },
      { style: 'side-gusset', widthMm: 126, lengthMm: 140 },
      { style: 'zipper-pouch', tearNotchMm: 28, zipperOffsetMm: 30 },
      { style: 'zipper-pouch', zipperOffsetMm: 10 },
      { style: 'zipper-pouch', webWidthMm: 300 },
      { style: 'three-side-seal', repeatMm: 50 },
      { style: 'roll-label', printMethod: 'offset' },
      { style: 'roll-label', printMethod: 'web-digital', spotColors: ['white'] },
      { style: 'flyer', sealMm: 10 },
      { style: 'card', cornerRadiusMm: 32 },
    ]
    for (const [index, item] of cases.entries()) {
      const name = 'invalid-' + index
      const result = await tools.pack_scheme_generate.run({ name, ...item }, runCtx)
      assert.equal(result.ok, false, '应拒绝 ' + JSON.stringify(item))
      assert.ok(!fs.existsSync(path.join(workspace, 'pack', name)), '已写入 ' + JSON.stringify(item))
    }
    return cases.length + ' 个反例'
  })

  await check('上传 SVG 刀版：工艺预检/分色图/2D 拼版', async () => {
    const result = await tools.pack_svg_import.run({ path: 'sample-dieline.svg', name: 'verify-svg', quantity: 1000, layoutMode: 'nest', overwrite: true }, runCtx)
    assert.equal(result.ok, true, result.error)
    assert.match(result.output, /刀版图纸已导入/)
    const svgFolder = path.join(workspace, 'pack', 'verify-svg')
    const svgScene = readJson(path.join(svgFolder, 'verify-svg.pack'))
    assert.equal(svgScene.spec.style, 'custom-svg')
    assert.equal(svgScene.box.fold.nodes.length, 0)
    assert.ok(svgScene.box.flat.processLayers.length >= 3)
    assert.ok(svgScene.svgAnalysis && svgScene.svgAnalysis.outerClosed === true)
    assert.ok(svgScene.imposition.layoutValidation && svgScene.imposition.layoutValidation.ok, 'SVG 拼版自检未通过')
    assert.equal(svgScene.imposition.placements.length, svgScene.imposition.ups)
    const files = walkFiles(path.join(svgFolder, 'drawings')).map((file) => path.basename(file))
    assert.ok(files.filter((file) => /^特殊工艺-.+\.svg$/.test(file)).length >= 3, '缺少特殊工艺矢量分色图')
    assert.ok(files.filter((file) => /^特殊工艺-.+\.dxf$/.test(file)).length >= 3, '缺少特殊工艺交换图纸')
    assert.ok(fs.existsSync(path.join(svgFolder, 'analysis', '刀模预检报告.md')))
    assert.ok(fs.existsSync(path.join(svgFolder, 'analysis', 'svg-analysis.json')))
    assert.ok(!result.deliverables.some((item) => /\.json$/i.test(item.name)), '内部 json 不应作为交付物')
    assert.ok(!svgScene.artifacts.some((item) => item.format === 'json'), '内部 json 不应列入产物清单')
    assert.ok(result.deliverables.some((item) => item.name === '刀模预检报告.md'))
    assert.ok(result.deliverables.some((item) => /^特殊工艺-.+\.svg$/.test(item.name)))
    const preflightReport = fs.readFileSync(path.join(svgFolder, 'analysis', '刀模预检报告.md'), 'utf8')
    assert.match(preflightReport, /刀模预检报告/)
    assert.ok(!/unitScale|verdict|schema|JSON|Python|host\/|data\//.test(preflightReport), '预检报告仍含内部实现信息')
    const processSvg = fs.readFileSync(path.join(svgFolder, 'drawings', files.find((file) => /^特殊工艺-.+\.svg$/.test(file))), 'utf8')
    assert.match(processSvg, /<svg[\s>]/)
    assert.match(processSvg, /工艺分色图/)
    assert.ok(fs.statSync(path.join(svgFolder, 'verify-svg.pack')).size < 1.9 * 1024 * 1024)
    return svgScene.svgAnalysis.processes.map((item) => item.kind).join('、') + ' / ' + svgScene.imposition.ups + ' ups / 拼版自检通过'
  })

  await check('非法尺寸拒绝', async () => {
    const result = await tools.pack_scheme_generate.run({ name: 'bad-size', style: 'rte', lengthMm: 5, widthMm: 5, depthMm: 5, overwrite: true }, runCtx)
    assert.equal(result.ok, false)
    assert.match(result.error, /校验未通过|超出|范围/)
    assert.ok(!fs.existsSync(path.join(workspace, 'pack', 'bad-size')), '拒绝时不应创建输出目录')
    return String(result.error).split('\n')[0]
  })

  await check('材料家族不匹配拒绝', async () => {
    const result = await tools.pack_scheme_generate.run({ name: 'bad-material', style: 'rte', lengthMm: 90, widthMm: 55, depthMm: 130, material: 'CORR-B', overwrite: true }, runCtx)
    assert.equal(result.ok, false)
    assert.match(result.error, /家族不匹配/)
    assert.ok(!fs.existsSync(path.join(workspace, 'pack', 'bad-material')), '材料不匹配时不应创建输出目录')
    return String(result.error).split('\n')[0]
  })

  await check('只读权限拒绝', async () => {
    const result = await tools.pack_scheme_generate.run({ name: 'readonly', style: 'rte' }, { workspacePath: workspace, permission: 'readonly' })
    assert.equal(result.ok, false)
    assert.match(result.error, /只读/)
    return String(result.error)
  })

  await check('不存在的方案报错', async () => {
    const result = await tools.pack_quote.run({ scheme: 'pack/not-exist/not-exist.pack' }, runCtx)
    assert.equal(result.ok, false)
    assert.match(result.error, /不存在/)
    return String(result.error)
  })

  await check('客户端 bundle 标记/体积/语法', () => {
    const bundle = path.join(pluginRoot, 'client/index.js')
    assert.ok(fs.existsSync(bundle), 'client/index.js 未构建')
    const text = fs.readFileSync(bundle, 'utf8')
    assert.match(text, /__ModuleLoader__\.load/)
    assert.match(text, /planb-pack-print/)
    assert.match(text, /pack-preview/)
    assert.match(text, /fpack-root/) 
    const size = Buffer.byteLength(text)
    assert.ok(size < 2 * 1024 * 1024, 'client/index.js 超过 2 MB：' + size)
    return fileSizeLabel(size)
  })

  await check('插件 README 与文档索引', () => {
    const readme = fs.readFileSync(path.join(pluginRoot, 'README.md'), 'utf8')
    assert.match(readme, /包装印刷工程/)
    assert.match(readme, /能力边界/)
    assert.match(readme, /verify:pack-print/)
    return 'README 包含能力/边界/验证'
  })

  dispose()
  console.log('')
  console.log('通过 ' + passed + ' / ' + results.length + ' 项')
  const failed = results.filter((item) => !item.ok)
  if (failed.length > 0) {
    console.error('失败 ' + failed.length + ' 项')
    process.exit(1)
  }
  console.log('planb-pack-print 验收通过')
}

main().catch((error) => {
  console.error('验收脚本崩溃：', error)
  process.exit(1)
})
