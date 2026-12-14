#!/usr/bin/env node
/**
 * planb-pack-print 端到端验收。
 *
 * 覆盖：数据目录/盒型/材料/开纸；四类盒型的展开图、折叠树、折合网格与包围盒；
 * 拼版边界/ups/张数/利用率/开纸刀数；DXF/SVG/OBJ/STL；八工具注册与全链路生成；
 * .pack schema/体积/价格自洽；拼版/报价/2D/3D 重算；只读与非法参数拒绝；客户端 bundle
 * 标记与体积；宿主 .pack kind 接入。不依赖 Python 或 Electron。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { auditDrawingFolder } from '../../../planb-cadquery/benchmark/verify/layout-audit.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '../..')
const repoRoot = path.resolve(pluginRoot, '../../..')
const outRoot = path.join('/tmp', 'planb-pack-print-verify')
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

async function main() {
  fs.rmSync(outRoot, { recursive: true, force: true })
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
    assert.equal(catalog.BOARDS.length, 13)
    assert.equal(catalog.STYLES.length, 5)
    assert.equal(catalog.STRUCTURES.length, 5)
    assert.ok(catalog.listStructures().every((item) => item.standard && item.features && item.dimensionBasis))
    assert.equal(catalog.getStructure('rsc').knownSample.expected.flatWidthMm, 1425)
    assert.ok(catalog.getStructure('rte').knownSample.expected.lipWidthRatio[0] <= 0.72)
    assert.ok(catalog.SHEET_PARENTS.length >= 5)
    assert.deepEqual(Object.keys(catalog.PRINT_METHODS).sort(), ['digital', 'flexo', 'offset'])
    return '13 纸板 / 5 盒型 / 5 结构模型 / ' + catalog.SHEET_PARENTS.length + ' 全张 / 3 印刷方式'
  })

  await check('数据价格与家族完整性', () => {
    for (const board of catalog.BOARDS) {
      assert.ok(board.priceCnyPerM2 > 0, board.id + ' 缺价格')
      assert.ok(board.caliperMm > 0, board.id + ' 缺厚度')
      assert.ok(['folding-carton', 'corrugated'].includes(board.family))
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
      assert.ok(Array.isArray(box.fold.nodes) && box.fold.nodes.length >= ((spec.style === 'sleeve' || spec.style === 'tray') ? 5 : 10))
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
        assert.ok(box.fold.nodes.filter((node) => node.kind === 'lip').every((node) => Math.abs(node.targetDeg) >= 170), '插舌折入角度不足')
        const glue = box.fold.nodes.find((node) => node.id === 'glue')
        assert.ok(glue && glue.polygon.length === 6, '粘口缺少斜切角')
        assert.ok(box.fold.nodes.filter((node) => node.kind === 'lip').every((node) => node.polygon.length >= 8), '插舌缺少刀口细节')
      }
      if (spec.style === 'rsc') {
        approx(box.structure.params.majorDepthMm, spec.widthMm / 2 - 2, 1e-6, 'RSC 长摇盖深度')
        approx(box.flat.widthMm, 2 * spec.lengthMm + 2 * spec.widthMm + box.structure.params.glueWidthMm, 0.02, 'RSC 展开宽')
        approx(box.flat.heightMm, spec.depthMm + spec.widthMm, 0.02, 'RSC 展开高')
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
    return generated.output.split('\n').slice(0, 5).join(' / ')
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
    finiteAll(scene, 'scene')
    const size = fs.statSync(sceneFile).size
    assert.ok(size < 1.9 * 1024 * 1024, '.pack 超过 1.9 MB：' + size)
    return fileSizeLabel(size) + ' / ' + scene.box.fold.nodes.length + ' 折叠节点 / ' + scene.imposition.ups + ' ups'
  })

  await check('产物文件齐全', () => {
    const required = [
      'report.json', 'scheme.md', 'report.html', 'quote.md', 'quote.csv', 'bom.csv', 'process.csv',
      'input/spec.json',
      'drawings/dieline.svg', 'drawings/dieline.dxf', 'drawings/imposition.svg', 'drawings/imposition.dxf',
      'drawings/cutting.svg', '3d/box.obj', '3d/box.stl',
    ]
    const missing = required.filter((relative) => !fs.existsSync(path.join(folder, relative)))
    assert.deepEqual(missing, [], '缺少产物：' + missing.join('、'))
    assert.ok(fs.statSync(path.join(folder, '3d/box.stl')).size > 1000)
    assert.ok(fs.statSync(path.join(folder, 'drawings/dieline.dxf')).size > 2000)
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
    const markdown = fs.readFileSync(path.join(folder, 'scheme.md'), 'utf8')
    const html = fs.readFileSync(path.join(folder, 'report.html'), 'utf8')
    const bomCsv = fs.readFileSync(path.join(folder, 'bom.csv'), 'utf8')
    const quoteCsv = fs.readFileSync(path.join(folder, 'quote.csv'), 'utf8')
    assert.match(markdown, /刀模|拼版|印刷|报价/)
    assert.match(html, /<html/i)
    assert.ok(bomCsv.split('\n').length >= 3)
    assert.ok(quoteCsv.split('\n').length >= 3)
    assert.ok(!/<script[^>]+src=/i.test(html), '报告 HTML 不应引用外部脚本')
    return 'scheme.md ' + fileSizeLabel(Buffer.byteLength(markdown)) + ' / report.html ' + fileSizeLabel(Buffer.byteLength(html))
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
    assert.match(fs.readFileSync(path.join(folder, 'quote.md'), 'utf8'), /验收备注|12000|12,000/)
    return '单件 ' + before.toFixed(2) + ' → ' + updated.cost.unitCny.toFixed(2)
  })

  await check('重建 2D 图纸', async () => {
    const before = fs.statSync(path.join(folder, 'drawings/dieline.dxf')).mtimeMs
    const result = await tools.pack_2d_export.run({ scheme: 'pack/verify-rte/verify-rte.pack' }, runCtx)
    assert.equal(result.ok, true, result.error)
    const after = fs.statSync(path.join(folder, 'drawings/dieline.dxf')).mtimeMs
    assert.ok(after >= before)
    assert.match(result.output, /2D 图纸已重建/)
    return 'dieline DXF/SVG、拼版 DXF/SVG、开纸图已刷新'
  })

  await check('重建 3D 模型', async () => {
    const result = await tools.pack_3d_export.run({ scheme: 'pack/verify-rte/verify-rte.pack', formats: ['obj', 'stl'] }, runCtx)
    assert.equal(result.ok, true, result.error)
    assert.match(result.output, /三角网格/)
    assert.ok(fs.statSync(path.join(folder, '3d/box.obj')).size > 1000)
    assert.ok(fs.statSync(path.join(folder, '3d/box.stl')).size > 1000)
    return 'OBJ/STL 已重建'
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

  await check('上传 SVG 刀版：工艺预检/分色图/2D 拼版', async () => {
    const result = await tools.pack_svg_import.run({ path: 'sample-dieline.svg', name: 'verify-svg', quantity: 1000, layoutMode: 'nest', overwrite: true }, runCtx)
    assert.equal(result.ok, true, result.error)
    assert.match(result.output, /SVG 刀版已导入/)
    const svgFolder = path.join(workspace, 'pack', 'verify-svg')
    const svgScene = readJson(path.join(svgFolder, 'verify-svg.pack'))
    assert.equal(svgScene.spec.style, 'custom-svg')
    assert.equal(svgScene.box.fold.nodes.length, 0)
    assert.ok(svgScene.box.flat.processLayers.length >= 3)
    assert.ok(svgScene.svgAnalysis && svgScene.svgAnalysis.outerClosed === true)
    assert.ok(svgScene.imposition.layoutValidation && svgScene.imposition.layoutValidation.ok, 'SVG 拼版自检未通过')
    assert.equal(svgScene.imposition.placements.length, svgScene.imposition.ups)
    const files = walkFiles(path.join(svgFolder, 'drawings')).map((file) => path.basename(file))
    assert.ok(files.filter((file) => /^process-.+\.svg$/.test(file)).length >= 3, '缺少特殊工艺 SVG')
    assert.ok(files.filter((file) => /^process-.+\.dxf$/.test(file)).length >= 3, '缺少特殊工艺 DXF')
    assert.ok(fs.existsSync(path.join(svgFolder, 'analysis', 'svg-analysis.json')))
    const processSvg = fs.readFileSync(path.join(svgFolder, 'drawings', files.find((file) => /^process-.+\.svg$/.test(file))), 'utf8')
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
