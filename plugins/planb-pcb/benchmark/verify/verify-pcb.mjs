#!/usr/bin/env node
/**
 * PCB 工程插件验收：解析自造夹具、断言模型与渲染图元，并通过宿主入口跑一遍工具链。
 *
 * 运行：node plugins/planb/planb-pcb/benchmark/verify/verify-pcb.mjs
 * 退出码：0 通过；1 断言失败；2 环境/依赖缺失。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { scanWorkspace, loadProjectModel, resolveProjectTarget, fillFootprintsFromBoard } from '../../host/model.js'
import { buildQuote, quoteInputsFromModel } from '../../host/quote.js'
import { apply, settingsOf } from '../../host/index.js'
import { buildSpiceNetlist, ngspiceInfo, runSimulation, parseSubckts, importModelFile } from '../../host/simulation.js'
import { buildDsn, parseSes } from '../../host/freerouting.js'
import { parseKicadPcb } from '../../host/kicad-pcb.js'
import { checkPcb } from '../../host/pcb-checks.js'
import { inspectLayer } from '../../client/render/layer-inspector.js'
import { buildPcb3DScene } from '../../client/render/pcb3d-scene.js'
import { verifyCopper } from './copper-cases.mjs'
import { verifyFab } from './fab-cases.mjs'
import { verifyNativeZones, verifyPlaneSelection } from './zone-native.mjs'
import { verifyPair, verifyRoute, verifyEprjRouting } from './route-cases.mjs'
import { verifyEprjLayers } from './eprj-layers.mjs'
import { verifySchematic } from './schematic-cases.mjs'
import { verifySync } from './sync-cases.mjs'
import { verifyErc, verifyNativeErc } from './erc-cases.mjs'
import { verifySheets } from './sheet-cases.mjs'
import { verifyElectrical } from './electrical-cases.mjs'
import { verifyGeneratedLibraries } from './generated-library-cases.mjs'
import { verifyLayout, verifyPadAwareLayout } from './layout-cases.mjs'
import { verifyDfm } from './dfm-cases.mjs'
import { buildBom } from '../../host/bom.js'
import { verifyNetworks, verifyNativeNetworks } from './network-cases.mjs'
import { projectSync } from '../../host/project-sync.js'
import { schematicCopy } from '../../host/schematic-copy.js'
import { parsePath } from '../../host/eprj3/records.js'
import { mergeKiCadDrc, parseKiCadDrcReport } from '../../host/drc-report.js'
import { ASSEMBLY_PROFILES, assemblyProfileOf } from '../../host/assembly-profile.js'
import { synthesizePlanes } from '../../host/plane-synthesis.js'
import { stackupChecks } from '../../host/stackup-checks.js'
import { layoutQualityChecks } from '../../host/layout-quality.js'
import { validateZeroContract } from '../../host/zero-contract.js'
import { runContractGenerate } from '../../host/contract-tool.js'
import { buildContractNetlist } from '../../host/netlist-preflight.js'
import { skidlAvailable } from '../../host/skidl-netlist.js'
import { runSkidlContract } from '../../host/skidl-tool.js'
import { parseKicadSchematic } from '../../host/kicad-schematic.js'
import { netColor } from '../../client/render/layer-style.js'
import { runPcbSnapshot } from '../../host/pcb-snapshot.js'
import { verifyPackageIdentityCases } from './package-identity-cases.mjs'
import { verifyAssemblyLibraryCases } from './assembly-library-cases.mjs'
import { verifyAssemblyCases } from './assembly-cases.mjs'
import { verifyBomAuditCases } from './bom-audit-cases.mjs'
import { verifyProductIntentCases } from './product-intent-cases.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '..', '..')
const fixtureRoot = path.join(pluginRoot, 'benchmark', 'fixtures', 'demo-buck')

{
  const model = { project: { boardFile: 'drc-demo.kicad_pcb' }, checks: { items: [], summary: { error: 0, warn: 0, info: 0 } } }
  const report = parseKiCadDrcReport(JSON.stringify({
    source: 'drc-demo.kicad_pcb',
    violations: [{ type: 'shorting_items', severity: 'error', description: '短路了两个不同网络的项目', items: [{ description: 'R1 的焊盘 1', pos: { x: 1, y: 2 } }] }],
    unconnected_items: [],
  }))
  mergeKiCadDrc(model, report)
  assert.equal(model.checks.summary.error, 1, 'KiCad DRC 违规应合并为错误检查项')
  assert.equal(model.checks.drc.violations, 1, '应保留 KiCad DRC 汇总')
  assert.equal(model.checks.items[0].source, 'kicad-drc', '检查项应带 KiCad 来源')
  pass('KiCad DRC JSON：违规合并、来源与汇总字段正确')
  {
    const sample = '(kicad_sch (version 20250114) (generator eeschema) (paper "A4") (title_block (title "Demo") (date "2026-01-01") (rev "B") (company "iUniva") (comment 1 "north")) (sheet (at 10 20) (size 30 20) (property "Sheetname" "USB") (property "Sheetfile" "USB.kicad_sch") (pin "VBUS" input (at 40 30 0)) (pin "GND" input (at 10 25 180))) (bus (pts (xy 1 1) (xy 5 1))) (bus_entry (at 5 1) (size 2.54 2.54)))'
    const parsed = parseKicadSchematic(sample)
    assert.equal(parsed.schematic.titleBlock.title, 'Demo', '应解析原理图标题栏')
    assert.equal(parsed.schematic.titleBlock.rev, 'B', '应解析原理图版本')
    assert.equal(parsed.schematic.paper.name, 'A4', '应解析 A4 图纸')
    assert.equal(parsed.schematic.sheets[0].pins.length, 2, '应解析层次 sheet 的端口')
    assert.equal(parsed.schematic.sheets[0].pins[0].name, 'VBUS', 'sheet 端口名应保留')
    assert.equal(parsed.schematic.items.filter((item) => item.layer === 'sch-bus').length, 1, '应渲染总线')
    assert.equal(parsed.schematic.items.filter((item) => item.layer === 'sch-bus-entry').length, 1, '应渲染总线入口')
    assert.equal(parsed.warnings.some((warning) => warning.includes('总线') && warning.includes('不支持')), false, '总线不应再被提示为不支持')
  }
  assert.equal(assemblyProfileOf('machine').thresholds.minAnnularRingMm, 0.075, '机器装配 profile 应允许 0.075 mm 孔环')
  assert.ok(ASSEMBLY_PROFILES.machine.thresholds.minViaPadClearanceMm < ASSEMBLY_PROFILES.hand.thresholds.minViaPadClearanceMm, '机器装配应比手焊允许更近的过孔到焊盘')
  assert.equal(assemblyProfileOf('unknown').key, 'hand', '未知装配 profile 应回退手焊')
  pass('装配 profile：机器贴装/高密度与手焊/返修阈值分离')
  {
    const handDefaults = { minTraceWidthMm: 0.15, minClearanceMm: 0.15, minViaPadClearanceMm: 0.25, minTracePadClearanceMm: 0.2, connectorReworkClearanceMm: 2, minAnnularRingMm: 0.1, minEdgeClearanceMm: 0.3 }
    const machine = settingsOf({ assemblyProfile: 'machine', ...handDefaults })
    assert.equal(machine.minAnnularRingMm, 0.075, '机器 profile 应替换仍为手焊默认值的孔环')
    assert.equal(machine.minViaPadClearanceMm, 0.1, '机器 profile 应替换仍为手焊默认值的过孔到焊盘')
    const custom = settingsOf({ assemblyProfile: 'machine', ...handDefaults, minViaPadClearanceMm: 0.22 })
    assert.equal(custom.minViaPadClearanceMm, 0.22, '手动覆盖的阈值应优先于 profile')
  }
  {
    const source = fs.readFileSync(new URL('../fixtures/route/pair.kicad_pcb', import.meta.url), 'utf8').replaceAll('USB_P', 'GND')
    const result = synthesizePlanes(source, parseKicadPcb(source), { stitching: false })
    assert.equal(result.added.length, 1, '4 层板应自动生成一个 GND 内电层')
    assert.equal(result.added[0].layer, 'In1.Cu', '4 层板 GND 应放在 In1.Cu')
    assert.ok(result.text.includes('(zone') && result.text.includes('(net 1)'), '应追加 GND zone 记录')
    assert.equal(synthesizePlanes(result.text, parseKicadPcb(result.text)).added.length, 0, '已有铜区时不应重复叠加内电层')
    verifyPlaneSelection(source.replaceAll('USB_N', 'VDD'))
  }
  {
    const baseBoard = {
      copperLayerCount: 4,
      bbox: { x: 0, y: 0, w: 20, h: 20 },
      layers: ['F.Cu', 'In1.Cu', 'In2.Cu', 'B.Cu'].map((name) => ({ name, kind: 'copper' })),
      stackup: [
        { name: 'F.Cu', thicknessMm: 0.035, source: 'file' }, { name: 'D1', thicknessMm: 1, source: 'file' },
        { name: 'In1.Cu', thicknessMm: 0.035, source: 'file' }, { name: 'D2', thicknessMm: 1, source: 'file' },
        { name: 'In2.Cu', thicknessMm: 0.035, source: 'file' }, { name: 'D3', thicknessMm: 1, source: 'file' },
        { name: 'B.Cu', thicknessMm: 0.035, source: 'file' },
      ],
    }
    const bare = stackupChecks({ board: baseBoard, pcb: { items: [{ t: 'line', layer: 'F.Cu', x1: 0, y1: 0, x2: 1, y2: 1, width: 0.2 }] } })
    assert.ok(bare.items.some((item) => item.id === 'reference-plane-missing'), '无内层平面的 4 层板应提示参考平面缺失')
    const planar = stackupChecks({ board: baseBoard, pcb: { items: [
      { t: 'line', layer: 'F.Cu', x1: 0, y1: 0, x2: 1, y2: 1, width: 0.2 },
      { t: 'zone', layer: 'In1.Cu', net: 'GND', fill: true },
      { t: 'zone', layer: 'In2.Cu', net: '+3V3', fill: true },
    ] } })
    assert.equal(planar.items.some((item) => item.id === 'reference-plane-missing'), false, 'GND/PWR 内层应被识别为参考平面')
    const blind = stackupChecks({ board: baseBoard, pcb: { items: [
      { t: 'line', layer: 'F.Cu', x1: 0, y1: 0, x2: 1, y2: 1, width: 0.2 },
      { t: 'via', viaType: 'blind', layers: ['F.Cu', 'In1.Cu'], drill: 0.1, x: 1, y: 1 },
    ] } })
    assert.ok(blind.items.some((item) => item.id === 'blind-via-aspect-ratio-1-1'), '盲孔深径比超过 10:1 应提示')
  }
}

function fail(message) {
  console.error('FAIL ' + message)
  process.exitCode = 1
  throw new Error(message)
}

function pass(message) {
  console.log('  ✓ ' + message)
}

function makeWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-verify-'))
  const target = path.join(dir, 'boards', 'demo-buck')
  fs.mkdirSync(target, { recursive: true })
  for (const file of fs.readdirSync(fixtureRoot)) {
    fs.copyFileSync(path.join(fixtureRoot, file), path.join(target, file))
  }
  return dir
}

async function main() {
  verifyProductIntentCases()
  pass('产品形态门禁：佩戴类板框、开发接口、电池、充电、传感器窗口和医疗宣称约束')
  if (!fs.existsSync(path.join(fixtureRoot, 'demo-buck.kicad_pcb'))) fail('缺少夹具：benchmark/fixtures/demo-buck')
  const workspace = makeWorkspace()
  console.log('PCB 工程插件验收（夹具：' + fixtureRoot + '）')

  // 1. 扫描
  const projects = scanWorkspace(workspace)
  assert.equal(projects.length, 1, '扫描应只找到一个工程')
  assert.equal(projects[0].name, 'demo-buck')
  assert.equal(projects[0].hasBoard, true)
  assert.equal(projects[0].hasSchematic, true)
  pass('工作区扫描：1 个工程，含 PCB 与原理图')

  // 2. 解析整机模型
  const target = resolveProjectTarget(workspace, path.join(workspace, 'boards', 'demo-buck', 'demo-buck.kicad_pro'))
  const model = loadProjectModel(target, { currency: 'CNY', qty: 10, minTraceWidthMm: 0.15, minDrillMm: 0.2, maxBoardMm: 600 })
  assert.equal(model.schema, 'planb-pcb/project@1')
  const board = model.board
  assert.ok(board, '应解析出 board')
  assert.ok(Math.abs(board.bbox.w - 80) < 0.5, '板框宽应约 80mm，实际 ' + board.bbox.w)
  assert.ok(Math.abs(board.bbox.h - 70) < 0.5, '板框高应约 70mm，实际 ' + board.bbox.h)
  assert.equal(board.copperLayerCount, 2, '铜层数应为 2')
  assert.equal(board.outlineClosed, true, '板框应闭合')
  assert.ok(board.thicknessMm > 1 && board.thicknessMm < 2, '板厚应在 1–2mm')
  assert.equal(model.pcb.footprints.length, 4, '器件应为 4 个，实际 ' + model.pcb.footprints.length)
  assert.equal(model.pcb.nets.length, 5, '网络应为 5 个，实际 ' + model.pcb.nets.length)
  assert.ok(model.pcb.items.length >= 30, 'PCB 图元应 >= 30，实际 ' + model.pcb.items.length)
  const layers = new Set(model.pcb.items.map((item) => item.layer))
  for (const layer of ['F.Cu', 'B.Cu', 'Edge.Cuts']) assert.ok(layers.has(layer), '图元应包含层 ' + layer)
  {
    const drawingModel = { ...model, pcb: { ...model.pcb, items: [...model.pcb.items, { t: 'line', layer: 'Dwgs.User', x1: -100, y1: 0, x2: -50, y2: 0, width: 0.1 }] } }
    assert.equal(checkPcb(drawingModel, {}).items.some((item) => item.id === 'copper-outside-board'), false, 'Dwgs.User 图纸线不应被当作铜越出板框')
  }
  const pads = model.pcb.items.filter((item) => item.t === 'pad')
  assert.equal(pads.length, 12, '焊盘应为 12 个，实际 ' + pads.length)
  assert.ok(pads.every((pad) => typeof pad.ref === 'string' && pad.ref), '焊盘应带封装位号，供 3D 器件与焊盘关联')
  const vias = model.pcb.items.filter((item) => item.t === 'via')
  assert.equal(vias.length, 2, '过孔应为 2 个')
  assert.ok(vias.every((via) => Array.isArray(via.layers) && via.layers.length === 2), '过孔应带起止铜层')
  const frontSilk = board.layers.find((layer) => layer.name === 'F.Silkscreen')
  assert.ok(frontSilk && frontSilk.kind === 'silkscreen' && frontSilk.visible === true, 'F.Silkscreen 图层应识别为丝印并默认可见')
  pass('PCB 解析：板框 ' + board.bbox.w.toFixed(1) + '×' + board.bbox.h.toFixed(1) + 'mm，4 器件 / 5 网络 / 12 焊盘 / ' + model.pcb.items.length + ' 图元')

  // 2.1 多层板与 3D 数据：内层走线/弧形走线带网络、盲埋孔起止层、新图层命名
  {
    const multiLayerText = [
      '(kicad_pcb (version 20260206) (generator "planb-verify")',
      '  (general (thickness 1.6))',
      '  (layers (0 "F.Cu" signal) (1 "In1.Cu" signal) (2 "In2.Cu" signal) (31 "B.Cu" signal) (36 "F.Silkscreen" user) (25 "Edge.Cuts" user))',
      '  (net 1 "GND")',
      '  (segment (start 10 10) (end 20 10) (width 0.25) (layer "In1.Cu") (net 1))',
      '  (arc (start 20 10) (mid 25 15) (end 30 10) (width 0.25) (layer "In2.Cu") (net 1))',
      '  (via (at 20 10) (size 0.8) (drill 0.4) (layers "F.Cu" "In1.Cu") (net 1))',
      '  (via (at 25 15) (size 0.8) (drill 0.4) (layers "In2.Cu" "In1.Cu") (net 1))',
      '  (footprint "MountingHole" (layer "F.Cu") (at 5 10) (property "Reference" "H1")',
      '    (pad "" np_thru_hole circle (at 0 0) (size 3 3) (drill 2) (layers "*.Cu" "*.Mask")))',
      '  (gr_line (start 0 0) (end 40 0) (stroke (width 0.1) (type solid)) (layer "Edge.Cuts"))',
      '  (gr_line (start 40 0) (end 40 30) (stroke (width 0.1) (type solid)) (layer "Edge.Cuts"))',
      '  (gr_line (start 40 30) (end 0 30) (stroke (width 0.1) (type solid)) (layer "Edge.Cuts"))',
      '  (gr_line (start 0 30) (end 0 0) (stroke (width 0.1) (type solid)) (layer "Edge.Cuts"))',
      '  (gr_text "TOP" (at 5 5 0) (layer "F.Silkscreen") (effects (font (size 1 1) (thickness 0.15))))',
      ')',
    ].join('\n')
    const parsed = parseKicadPcb(multiLayerText)
    assert.equal(parsed.board.copperLayerCount, 4, '四层板应解析出 4 个铜层')
    assert.ok(parsed.pcb.items.some((item) => item.t === 'line' && item.layer === 'In1.Cu' && item.net === 'GND'), '内层走线应带网络')
    assert.ok(parsed.pcb.items.some((item) => item.t === 'arc' && item.layer === 'In2.Cu' && item.net === 'GND'), '内层弧形走线应带网络')
    const blindVia = parsed.pcb.items.find((item) => item.t === 'via')
    assert.deepEqual(blindVia.layers, ['F.Cu', 'In1.Cu'], '盲埋孔应保留起止铜层')
    assert.ok(parsed.pcb.items.some((item) => item.t === 'text' && item.layer === 'F.Silkscreen' && item.text === 'TOP'), 'F.Silkscreen 文字应归类为丝印')
    const parsedSilk = parsed.board.layers.find((layer) => layer.name === 'F.Silkscreen')
    assert.equal(parsedSilk && parsedSilk.kind, 'silkscreen', 'F.Silkscreen 应识别为丝印层')
    const copper = parsed.board.layers.filter((l) => l.kind === 'copper').map((l) => l.name)
    assert.equal(parsed.board.stats.componentCount, 0)
    assert.equal(parsed.board.stats.pads, 0)
    assert.equal(parsed.board.stats.drillCount, 3)
    assert.equal(inspectLayer(parsed, 'F.Cu', copper).parts.length, 0, '非金属化安装孔不计为安装器件')
    assert.equal(inspectLayer(parsed, 'In1.Cu', copper).vias.length, 2)
    assert.ok(Math.abs(inspectLayer(parsed, 'In2.Cu', copper).length - 5 * Math.PI) < 1e-6)
    const scene = buildPcb3DScene(parsed, { mode: 'exploded' })
    try {
      assert.ok(!scene.copperRecords.some((item) => item.kind === 'pad' && !item.net), '非金属化孔不渲染为铜焊盘')
      const visible = () => scene.barrelRecords.filter((r) => r.mesh.visible && r.mesh.parent.visible).map((r) => r.layers)
      scene.applyVisibility({ hidden: ['F.Cu'] })
      assert.deepEqual(visible(), [['In1.Cu', 'In2.Cu']], '隐藏顶层应保留同网络的埋孔')
      scene.applyVisibility({ hidden: ['In2.Cu'] })
      assert.deepEqual(visible(), [['F.Cu', 'In1.Cu']], '隐藏无关内层应保留盲孔')
      scene.applyVisibility({ hidden: ['F.Cu', 'In2.Cu', 'B.Cu'] })
      assert.deepEqual(visible(), [], '单层查看应保留过孔环，隐藏跨层孔壁')
      assert.equal(scene.applyHighlight('GND'), true)
    } finally {
      scene.dispose()
    }
    pass('四层板单层查看、弧长、同网络盲孔与埋孔显隐、非金属化安装孔')
    pass('多层 3D 数据：内层走线/弧线带网络、过孔起止层与 F.Silkscreen 层名兼容')
  }

  // 3. 原理图与 BOM
  assert.ok(model.schematic.items.length >= 8, '原理图图元应 >= 8，实际 ' + model.schematic.items.length)
  const symbols = model.schematic.symbols.filter((symbol) => symbol.ref && !symbol.ref.startsWith('#'))
  assert.equal(symbols.length, 2, '原理图应识别 R1/C1 两个器件，实际 ' + symbols.length)
  assert.equal(model.bom.rows.length, 2, 'BOM 应为 2 行，实际 ' + model.bom.rows.length)
  assert.equal(model.bom.totals.components, 2, 'BOM 件数应为 2')
  {
    const symbols = [{ ref: 'R1', value: '10k', footprint: '' }]
    fillFootprintsFromBoard(symbols, [{ ref: 'R1', libId: 'test:R0603' }])
    assert.equal(symbols[0].footprint, 'test:R0603', '原理图缺封装时应回退到板上同位号封装')
  }
  const refs = model.bom.rows.flatMap((row) => row.refs).sort()
  assert.deepEqual(refs, ['C1', 'R1'], 'BOM 位号应为 C1/R1')
  pass('原理图与 BOM：' + model.schematic.items.length + ' 图元，2 行 BOM')

  // 4. 检查与报价
  assert.ok(model.checks && Array.isArray(model.checks.items), '应有 checks')
  verifyCopper()
  assert.equal(pads.find((p) => p.ref === 'J1' && p.pin === '1').x, 43.25)
  assert.ok(model.checks.items.some((i) => i.rule === 'copper-short' && i.refs.includes('J1') && i.location.x === 46.75 && i.location.layer === 'F.Cu'))
  assert.equal(model.checks.items.filter((i) => i.rule === 'copper-short').length, 9)
  assert.equal(model.checks.items.filter((i) => i.rule === 'net-open').length, 7)
  assert.equal(model.checks.airwires.length, 7)
  assert.equal(model.checks.coverage.complete, true)
  assert.equal(model.checks.summary.error, 16)
  assert.ok(model.nets.length === 5, '网络表应为 5 个网络')
  assert.ok(model.nets.every((net) => Array.isArray(net.pins)), '每个网络都要带 pins')
  assert.ok(model.quote && model.quote.total > 0, '报价合计应大于 0')
  assert.ok(model.quote.unitPrice > 0 && model.quote.unitPrice < model.quote.total, '单片价应小于合计')
  assert.equal(model.quote.currency, 'CNY')
  const quote = buildQuote({ ...quoteInputsFromModel(model), qty: 100, leadTimeDays: 3 }, { currency: 'CNY' })
  assert.ok(quote.total > model.quote.total, '100 片总价应高于 10 片')
  assert.ok(!model.checks.items.some((item) => item.id === 'copper-outside-board'), '夹具不应有铜越出板框')
  pass('故障样板检出 9 处异网接触和 7 条飞线，报价 ' + model.quote.currency + ' ' + model.quote.total)

  {
    const snapDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-snapshot-'))
    await runPcbSnapshot({ workspace: snapDir, dir: snapDir, model, args: { label: '改前', width: 600 } })
    const compared = await runPcbSnapshot({ workspace: snapDir, dir: snapDir, model, args: { label: '改后', compare: '改前', width: 600 } })
    assert.ok(fs.existsSync(path.join(snapDir, 'snapshots', '改前.svg')), '快照应写出 SVG')
    assert.ok(fs.existsSync(path.join(snapDir, 'snapshots', '改后.json')), '快照应写出指标 JSON')
    const reportFile = path.join(snapDir, 'snapshots', '自检对比-改前-改后.md')
    assert.ok(fs.existsSync(reportFile), '对比应写自检报告')
    assert.ok(fs.readFileSync(reportFile, 'utf8').includes('自检结论'), '对比报告应包含自检结论')
    assert.ok(String(compared.output).includes('自检对比') || String(compared.output).includes('快照对比'), '快照工具输出应说明对比结果')
    if (fs.existsSync(path.join(snapDir, 'snapshots', '改前.png'))) assert.ok(fs.existsSync(path.join(snapDir, 'snapshots', '差异-改前-改后.png')), '有 PNG 时应生成像素差异图')
  }

  // 4.1 布线 DSN/SES 单位：DSN 规则用 0.1 µm 单位，过孔铜环必须是真实 0.8 mm
  {
    const dsn = buildDsn(model)
    assert.match(dsn.text, /\(clearance 200\)/, 'DSN 应写 0.2 mm 间距')
    assert.match(dsn.text, /\(width 250\)/, 'DSN 应写 0.25 mm 线宽')
    assert.match(dsn.text, /shape \(circle F\.Cu 800\)/, 'DSN 过孔铜环直径应为 0.8 mm')
    const ses = parseSes('(session "t" (routes (network_out (net N1 (wire (path F.Cu 2500 1000000 -1000000 2000000 -2000000))))))')
    assert.ok(Math.abs(ses.wires[0].width - 0.25) < 1e-6, 'SES 线宽应换算为 0.25 mm，实际 ' + ses.wires[0].width)
    assert.ok(Math.abs(ses.wires[0].points[0].x - 100) < 1e-6, 'SES 坐标应换算为 100 mm，实际 ' + ses.wires[0].points[0].x)
    pass('布线单位：DSN 规则 0.25/0.2 mm、过孔 0.8 mm，SES 换算正确')
  }

  // 5. 宿主入口：工具链端到端
  const registered = []
  const routes = []
  const ctx = {
    tools: { register: (tool) => { registered.push(tool); return () => undefined } },
    webServer: { register: (route) => { routes.push(route); return () => undefined } },
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
  }
  const dispose = apply(ctx, { currency: 'CNY', defaultQuantity: 10 })
  const names = registered.map((tool) => tool.definition.name).sort()
  assert.deepEqual(names, ['pcb_bom', 'pcb_bom_health', 'pcb_candidate_gate', 'pcb_check', 'pcb_circuit_generate', 'pcb_compiler_capabilities', 'pcb_contract_generate', 'pcb_design_knowledge', 'pcb_drc_repair_loop', 'pcb_eprj3_export', 'pcb_fab_export', 'pcb_netlist', 'pcb_part_export', 'pcb_part_import', 'pcb_part_search', 'pcb_placement_candidate', 'pcb_project_generate', 'pcb_project_inspect', 'pcb_project_scan', 'pcb_quote', 'pcb_route', 'pcb_sim_model_import', 'pcb_simulate', 'pcb_skidl_netlist', 'pcb_snapshot'])
    assert.equal(routes.length, 18, '应注册 18 条页面接口')
    pass('宿主注册：25 个工具 + 18 条 /pcb/api 路由')
  await verifyErc()
  await verifySheets(routes)
  assert.equal(buildBom([{ ref: 'U1' }, { ref: 'D1' }]).rows.length, 2)
  pass('不合并缺值器件，固定位置与封装避让通过，测试板中心曼哈顿距离合计 ' + verifyLayout() + ' mm')
  {
    const fake = { board: { bbox: { x: 0, y: 0, w: 50, h: 40 } }, pcb: {
      footprints: Array.from({ length: 8 }, (_, i) => ({ ref: 'R' + (i + 1), bbox: { x: 4 + i * 1.2, y: 4, w: 1, h: 1 } })),
      items: [],
    } }
    const lq = layoutQualityChecks(fake)
    assert.ok(lq.items.some((item) => item.id === 'layout-sparse'), '板面过空应给出布局质量告警')
    assert.equal(lq.meta.boxes, 8)
  }
  pass('装配与可制造性检查：模组下方铜、过孔焊盘、走线焊盘、电源线宽、连接器返修与位号位置，共 ' + verifyDfm() + ' 项')
  pass('主图和层次子图联合编辑、独立副本、复用子图保护及工程版本核对')
  await verifyNetworks()
  if (process.env.PLANB_KICAD_CLI) {
    await verifyNativeErc()
    await verifyNativeNetworks()
    pass('原生多页 ERC、跨页网络同步和板级一致性检查')
  }
  await verifyRoute(routes)
  await verifyPair(routes)
  if (process.env.PLANB_KICAD_CLI) {
    const { version, zones, drc } = await verifyNativeZones()
    pass('KiCad ' + version + ' 重填四层热焊盘和禁布区，' + zones.filled + ' 个填充多边形，' + drc.warnings + ' 条警告')
  }
  pass('四层板 In1.Cu 差分蛇形补长至 35 mm，长度差不超过 0.01 mm，净距至少 0.3 mm，副本回读通过')
  pass('KiCad 两次换层回读，飞线归零。跨网、端点层错误、孔环不足、过孔重叠、开槽、边距和过期版本均被拦截')
  await verifyFab()
  verifyPackageIdentityCases()
  verifyAssemblyLibraryCases()
  verifyBomAuditCases()
  await import('./package-geometry-cases.mjs')
  if (await verifyAssemblyCases()) pass('原生实体匹配、双面装配与装配 STEP 位号核验，含不贴装、缺模型与源文件保护')
  else console.log('  - 本机未配置完整封装库或未指定原生命令行，跳过原生装配回归')
  pass('原生制造接口夹具验证通过，含未连接、禁用规则、缺失钻孔和中途变更拒绝')
  // 仿真接口处理器必须可执行：防止 import 遗漏导致访问时 ReferenceError。
  {
    const simulateRoute = routes.find((route) => route.path === '/pcb/api/simulate')
    assert.ok(simulateRoute, '应注册 /pcb/api/simulate')
    const req = new Readable({ read() {} })
    req.url = '/pcb/api/simulate'
    req.method = 'POST'
    req.push(JSON.stringify({ path: path.join(fixtureRoot, 'demo-buck') }))
    req.push(null)
    const res = { statusCode: 0, headers: {}, body: '', setHeader(name, value) { this.headers[name] = value }, end(chunk) { this.body += chunk || '' } }
    await simulateRoute.handler(req, res)
    const payload = JSON.parse(res.body || '{}')
    assert.ok(!/is not defined/.test(String(payload.error || '')), '仿真接口不应出现未定义引用：' + payload.error)
    pass('仿真接口：处理器可执行（错误返回为工程缺 circuit.json，而非 ReferenceError）')
  }

  // 客户端 bundle：只注册 pcb 预览 provider，不再注册左侧菜单/整页槽位。
  const bundle = fs.readFileSync(path.join(pluginRoot, 'client', 'index.js'), 'utf8')
  assert.ok(bundle.startsWith('window.__ModuleLoader__.load({'), '客户端 bundle 必须走 __ModuleLoader__')
  assert.ok(bundle.includes('pcb-workbench'), '客户端 bundle 应注册 pcb-workbench 预览 provider')
  assert.ok(/kinds:\s*\[\s*['"]pcb['"]\s*\]/.test(bundle), "预览 provider 的 kinds 应为 ['pcb']")
  assert.ok(!bundle.includes('sidebar.panellist'), '预览模式不应再注册左侧菜单')
  for (const text of ['本地 STEP · 封装库匹配', '定位三维器件', '直流压降', 'SPICE 分析', '请先填写']) assert.ok(bundle.includes(text), '电气测试缺少 ' + text)
  assert.ok(bundle.includes('瞬态分析里直流源是恒定值'), '仿真页应提示直流源 + 瞬态的平直波形')
  assert.ok(bundle.includes('仅此层') && bundle.includes('全部显示'), '3D 图层面板应打包逐层显隐与仅看一层')
  assert.ok(bundle.includes('fpcb-3d-finish-swatch') && bundle.includes('阻焊'), '3D 成品视图应提供阻焊颜色切换')
  assert.ok(bundle.includes('fpcb-3d-net') && bundle.includes('高亮网络'), '3D 视图应主打网络高亮与跨层灯柱')
  assert.ok(bundle.includes('网络着色') && bundle.includes('叠层透明度'), 'PCB 2D 预览应打包网络着色与叠层透明度控件')
  assert.equal(netColor('GND'), netColor('GND'), '同一网络应得到稳定颜色')
  assert.notEqual(netColor('GND'), netColor('VBUS'), '不同网络应得到不同颜色')
  pass('客户端 bundle：pcb 预览 provider、3D 图层/分层/高亮与电气测试已打包')
  {
    const manifest = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'plugin.json'), 'utf8'))
    assert.equal(manifest.permissions.shell, true, '权限清单应声明 shell（会调用 ngspice/布线器/内置构建器）')
    assert.equal(manifest.permissions.network, true, '权限清单应声明 network（立创元件接口）')
    const pkg = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'package.json'), 'utf8'))
    for (const file of ['client/render/layer-style.js', 'client/render/pcb3d-geometry.js', 'client/render/pcb3d-components.js', 'client/render/pcb3d-scene.js']) {
      assert.ok(Array.isArray(pkg.files) && pkg.files.includes(file), 'package.json files 应包含 ' + file)
    }
    pass('权限清单：shell / network 与实际能力一致')
  }

  verifyElectrical()
  await verifyGeneratedLibraries()
  pass('直流压降、铜损、激励和模型完整性检查')
  await verifyPadAwareLayout()
  pass('实际封装、板框和去耦电容焊盘位置')
  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  const byName = new Map(registered.map((tool) => [tool.definition.name, tool]))
  const runTool = async (name, args) => byName.get(name).run(args || {}, runCtx)
  {
    const guardStarted = Date.now()
    let guardError = ''
    try {
      await runTool('pcb_circuit_generate', {
        name: 'connector-guard',
        board: { width: 20, height: 20 },
        components: [{ name: 'J9', type: 'connector', standard: 'usb_c' }],
        connections: [{ from: 'J9.VBUS', to: 'J9.GND' }],
      })
    } catch (error) {
      guardError = String(error && error.message ? error.message : error)
    }
    assert.match(guardError, /没有声明引脚/, '连接器缺引脚应给出可行动报错')
    assert.ok(Date.now() - guardStarted < 2000, '连接器缺引脚应在 2 秒内失败，实际 ' + (Date.now() - guardStarted) + ' ms')
    pass('生成前置校验：连接器缺引脚毫秒级报错')
  }
  const scan = await runTool('pcb_project_scan')
  assert.ok(scan.ok !== false && String(scan.output).includes('demo-buck'), '扫描工具应列出工程')
  const inspect = await runTool('pcb_project_inspect')
  assert.ok(inspect.output.includes('板框'), '解析工具输出应含板框摘要')
  assert.ok(Array.isArray(inspect.deliverables) && inspect.deliverables.length === 1, '解析工具应只交付工程报告')
  assert.equal(inspect.deliverables[0].name, '工程报告.md', '解析工具交付文件名应为中文')
  const projectJson = path.join(workspace, 'pcb', 'demo-buck', 'project.json')
  assert.ok(fs.existsSync(projectJson), '应写 project.json')
  const saved = JSON.parse(fs.readFileSync(projectJson, 'utf8'))
  assert.equal(saved.schema, 'planb-pcb/project@1')
  assert.ok(saved.pcb.items.length >= 30)
  const bom = await runTool('pcb_bom')
  assert.ok(bom.output.includes('BOM'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', '物料清单.csv')), '应写 物料清单.csv')
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', '物料清单.md')), '应写 物料清单.md')
  const checks = await runTool('pcb_check')
  assert.ok(checks.output.includes('设计检查'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', 'checks.json')), '应写 checks.json')
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', '检查报告.md')), '应写 检查报告.md')
  assert.ok(!checks.deliverables.some((item) => item.name === 'checks.json'), '内部检查数据不应作为交付物')
  const netlist = await runTool('pcb_netlist')
  assert.ok(netlist.output.includes('网络表'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', '网络表.md')), '应写 网络表.md')
  const quoteResult = await runTool('pcb_quote', { quantity: 50, layers: 2, leadTimeDays: 7 })
  assert.ok(quoteResult.output.includes('报价'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', '报价单.md')), '应写 报价单.md')
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', '报价明细.csv')), '应写 报价明细.csv')
  const deliverableCount = [inspect, bom, checks, netlist, quoteResult].reduce((sum, item) => sum + (item.deliverables || []).length, 0)
  assert.equal(deliverableCount, 7, '工具应一共交付 7 个文件，实际 ' + deliverableCount)
  const deliverableNames = [inspect, bom, checks, netlist, quoteResult].flatMap((item) => (item.deliverables || []).map((entry) => entry.name)).sort()
  assert.deepEqual(deliverableNames, ['报价单.md', '报价明细.csv', '物料清单.csv', '物料清单.md', '检查报告.md', '网络表.md', '工程报告.md'].sort(), '工具交付文件名应全部为中文')
  if (typeof dispose === 'function') dispose()
  pass('工具链：扫描/解析/BOM/检查/网络表/报价全部通过，产物写入 pcb/demo-buck/')

  // 6. 生成工具：写到工作区 pcb/generated-demo/，并回读校验
  const generated = await runTool('pcb_project_generate', {
    name: 'generated-demo',
    title: 'Generated Demo',
    width: 90,
    height: 60,
    layers: 4,
    blocks: [
      { name: 'POWER', x: 5, y: 5, w: 40, h: 50 },
      { name: 'CONTROL', x: 48, y: 5, w: 37, h: 50 },
    ],
    mountingHoles: [{ ref: 'H1', x: 4, y: 4, drill: 3.2 }, { ref: 'H2', x: 86, y: 56, drill: 3.2 }],
  })
  const generatedDir = path.join(workspace, 'pcb', 'generated-demo')
  for (const file of ['generated-demo.kicad_pro', 'generated-demo.kicad_pcb', 'generated-demo.kicad_sch', '工程说明.md']) {
    assert.ok(fs.existsSync(path.join(generatedDir, file)), '生成工具应写出 ' + file)
  }
  assert.ok(String(generated.output).includes('PCB 布局'), '生成输出应提示 PCB 布局')
  const generatedModel = loadProjectModel(resolveProjectTarget(generatedDir, path.join(generatedDir, 'generated-demo.kicad_pro')), {})
  assert.ok(Math.abs(generatedModel.board.bbox.w - 90) < 0.5 && Math.abs(generatedModel.board.bbox.h - 60) < 0.5, '生成板框应为 90×60')
  assert.equal(generatedModel.board.copperLayerCount, 4, '生成工程应为 4 层铜')
  assert.ok(generatedModel.pcb.footprints.length >= 8, '生成工程应含占位器件与安装孔，实际 ' + generatedModel.pcb.footprints.length)
  assert.ok(generatedModel.bom.rows.length >= 2, '生成工程 BOM 应有行')
  assert.ok(generatedModel.checks.items.length > 0, '生成工程应产出检查项')
  pass('生成工具：三件套 + 工程说明写入并回读通过（' + generatedModel.pcb.footprints.length + ' footprint / ' + generatedModel.bom.rows.length + ' BOM 行）')

  // 7. tscircuit AI 电路生成：真实连接 + 自动布线
  const circuit = await runTool('pcb_circuit_generate', {
    name: 'tscircuit-demo',
    title: 'tscircuit demo',
    exportStep: true,
    board: { width: 40, height: 30, layers: 2 },
    components: [
      { name: 'R1', type: 'resistor', value: '10k', footprint: '0402' },
      { name: 'C1', type: 'capacitor', value: '1uF', footprint: '0603' },
      { name: 'J1', type: 'pinheader', value: '2', footprint: 'pinrow2' },
    ],
    connections: [
      { from: 'J1.pin1', to: 'R1.pin1' },
      { from: 'R1.pin2', to: 'C1.pin1' },
      { from: 'C1.pin2', to: 'J1.pin2' },
    ],
  })
  assert.ok(String(circuit.output).includes('自动布线'), '输出应说明自动布线结果')
  const circuitDir = path.join(workspace, 'pcb', 'tscircuit-demo')
  for (const file of ['tscircuit-demo.kicad_pro', 'tscircuit-demo.kicad_pcb', 'tscircuit-demo.kicad_sch', 'circuit.json', '工程说明.md']) {
    assert.ok(fs.existsSync(path.join(circuitDir, file)), 'tscircuit 生成应写出 ' + file)
  }
  assert.ok(!fs.readFileSync(path.join(circuitDir, '工程说明.md'), 'utf8').includes('~~~'), '工程说明不应包含生成代码')
  assert.ok(Number(circuit.durationMs) < 180000, 'tscircuit 生成应在 180 秒内完成，实际 ' + circuit.durationMs + ' ms')
  pass('生成耗时：' + Math.round(Number(circuit.durationMs) / 1000) + ' 秒（3 器件板，阈值 180 秒）')
  const circuitJson = JSON.parse(fs.readFileSync(path.join(circuitDir, 'circuit.json'), 'utf8'))
  const pcbTraces = circuitJson.filter((element) => element.type === 'pcb_trace').length
  assert.ok(pcbTraces > 0, 'circuit-json 应包含自动布线 pcb_trace')
  const circuitModel = loadProjectModel(resolveProjectTarget(circuitDir, path.join(circuitDir, 'tscircuit-demo.kicad_pro')), {})
  {
    const drc = JSON.parse(fs.readFileSync(path.join(circuitDir, '原生DRC.json'), 'utf8'))
    assert.equal(drc.schematic_parity.length, 0, '生成板原理图标签与 PCB 网络名应一致，不再出现 net_conflict')
    assert.equal(drc.violations.filter((item) => item.severity === 'error').length, 0, '生成板原生 DRC 不应有错误')
    const generatedPro = JSON.parse(fs.readFileSync(path.join(circuitDir, 'tscircuit-demo.kicad_pro'), 'utf8'))
    assert.equal(Number(generatedPro.net_settings.classes[0].clearance), 0.15, '生成工程 netclass 应对齐插件 0.15 间距')
  }
  assert.ok(circuitModel.board.stats.segments > 0, '生成的 PCB 应有真实走线')
  assert.equal(circuitModel.checks.summary.error, 0)
  assert.equal(circuitModel.checks.summary.warn, 0)
  assert.equal(circuitModel.bom.totals.components, 3)
  const { report: parity } = projectSync({ ...circuitModel.project, path: circuitModel.project.boardFile, preview: true }, circuitModel)
  assert.deepEqual(parity.rows.filter((r) => r.issue || r.editable), [])
  assert.deepEqual(parity.pins, [])
  assert.equal(parity.checked, 6)
  assert.equal(circuitModel.schematic.items.filter((i) => i.t === 'label').length, 3)
  const generatedNets = circuitModel.pcb.nets.filter((n) => n.padCount)
  assert.ok(generatedNets.length >= 2 && generatedNets.every((net) => net.name && net.name.startsWith('/')), '生成板网络名应与原理图全局标签一致（本地标签带 / 前缀）')
  for (const row of circuitModel.bom.rows) {
    assert.ok(row.footprint)
    for (const ref of row.refs) {
      assert.equal(row.footprint, circuitModel.pcb.footprints.find((fp) => fp.ref === ref)?.libId, ref + ' 封装应与板上实例一致')
    }
  }
  for (const via of circuitJson.filter((i) => i.type === 'pcb_via')) {
    assert.ok(via.outer_diameter >= 16 * 0.0254)
    assert.ok((via.outer_diameter - via.hole_diameter) / 2 >= 4 * 0.0254 - 1e-6)
  }
  assert.ok(circuitModel.board.stats.nets >= 2, '生成的 PCB 应有网络')
  const schWires = circuitModel.schematic.items.filter((item) => item.layer === 'sch-wire').length
  assert.ok(schWires > 0, '生成的原理图应有连接导线')
  const fabDir = path.join(circuitDir, 'fab')
  assert.ok(fs.existsSync(path.join(fabDir, 'gerber')), '制造包应有 gerber 目录')
  assert.ok(fs.readdirSync(path.join(fabDir, 'gerber')).length >= 4, 'Gerber/Excellon 文件数不足')
  assert.ok(fs.existsSync(path.join(fabDir, 'tscircuit-demo-物料清单.csv')), '制造包应有物料清单')
  assert.ok(fs.existsSync(path.join(fabDir, 'tscircuit-demo-坐标文件.csv')), '制造包应有贴装坐标表')
  assert.ok(fs.existsSync(path.join(fabDir, '制造说明.md')), '制造包应有制造说明')
  const stepPath = path.join(fabDir, 'tscircuit-demo-板级模型.step')
  assert.ok(fs.existsSync(stepPath), '制造包应有板级 STEP')
  assert.ok(fs.readFileSync(stepPath, 'utf8').startsWith('ISO-10303-21;'), 'STEP 文件头应合法')
  const upgradedFormat = fs.readFileSync(path.join(circuitDir, 'tscircuit-demo.kicad_pcb'), 'utf8').includes('(generator "pcbnew")')
  const fabTool = await runTool('pcb_fab_export', { project: 'pcb/tscircuit-demo', step: true, engine: upgradedFormat ? 'kicad' : 'prototype' })
  const changed = fs.mkdtempSync(path.join(workspace, 'changed-'))
  for (const file of ['tscircuit-demo.kicad_pcb', 'circuit.json']) fs.copyFileSync(path.join(circuitDir, file), path.join(changed, file))
  const changedPcb = path.join(changed, 'tscircuit-demo.kicad_pcb')
  fs.writeFileSync(changedPcb, fs.readFileSync(changedPcb, 'utf8').replace(/\(segment\s+\(start [\d.-]+/, '(segment (start 1'))
  await assert.rejects(runTool('pcb_fab_export', { project: changed, engine: 'prototype' }), /回算结果不一致/)
  assert.ok(!fs.existsSync(path.join(changed, 'fab')))
  assert.ok(String(fabTool.output).includes('Gerber'), '制造导出工具应返回 Gerber 摘要')
  const bomCsvHead = fs.readFileSync(path.join(fabDir, 'tscircuit-demo-物料清单.csv'), 'utf8').split('\n')[0]
  assert.ok(/Designator/i.test(bomCsvHead), 'BOM CSV 表头应为 Designator')
  pass('制造导出：Gerber ' + fs.readdirSync(path.join(fabDir, 'gerber')).length + ' 个 / BOM 行 / PnP / 板级 STEP 均生成')
  if (process.env.PLANB_KICAD_CLI) {
    await runTool('pcb_fab_export', { project: circuitDir, engine: 'kicad' })
    const manifest = JSON.parse(fs.readFileSync(path.join(fabDir, '制造清单.json'), 'utf8'))
    assert.equal(manifest.drc.schematicParity, 'checked')
    assert.equal(manifest.drc.errors + manifest.drc.unconnected, 0)
    const erc = JSON.parse(fs.readFileSync(path.join(fabDir, '电气规则检查.json'), 'utf8'))
    assert.equal(manifest.erc.status, 'checked')
    assert.equal(erc.version, manifest.version)
    assert.equal(erc.sheets, 1)
    assert.equal(erc.summary.error + manifest.erc.errors, 0)
    assert.equal(erc.summary.warn, manifest.erc.warnings)
    assert.ok(erc.sources.some((source) => source.path.endsWith('.kicad_pcb') && source.sha256 === manifest.checkedBoardSha256))
    const report = JSON.parse(fs.readFileSync(path.join(fabDir, '设计规则检查.json'), 'utf8'))
    assert.deepEqual(report.schematic_parity, [])
    assert.equal(report.violations.some((v) => v.type === 'text_height'), false)
    pass('三器件板原生制造导出，0 项图板差异，0 错误，0 未连接，DRC 警告 ' + manifest.drc.warnings + ' 条，ERC 警告 ' + manifest.erc.warnings + ' 条')
    const edited = schematicCopy({
      path: circuitModel.project.schematicFiles[0], revision: circuitModel.project.schematicRevision,
      wires: [], labels: [], values: [{ ref: 'R1', value: '12kΩ' }],
    }, circuitModel, {})
    const exportBoard = (model) => runTool('pcb_fab_export', { project: model.project.boardFile, engine: 'kicad' })
    await assert.rejects(exportBoard(edited), /原理图与 PCB 不一致/)
    assert.equal(fs.existsSync(path.join(edited.project.dir, 'fab')), false)
    const synced = projectSync({ ...edited.project, path: edited.project.boardFile, preview: false,
      direction: 'toBoard', refs: ['R1'] }, edited, {})
    await exportBoard(synced.model)
    const rechecked = JSON.parse(fs.readFileSync(path.join(synced.model.project.dir, 'fab', '制造清单.json'), 'utf8'))
    assert.equal(rechecked.drc.schematicParity, 'checked')
    assert.equal(rechecked.drc.errors + rechecked.drc.unconnected, 0)
    pass('R1 改值后阻止制造导出，图板同步到副本后再次通过原生检查')
  }
  pass('tscircuit 生成：pcb_trace ' + pcbTraces + ' 条 / 走线 ' + circuitModel.board.stats.segments + ' 段 / 原理图导线 ' + schWires + ' 段')

  {
    const contractPath = path.join(here, '..', 'contracts', 'ldo-3v3.block.json')
    const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'))
    assert.equal(validateZeroContract(contract).ok, true, '零生成合同应通过校验')
    assert.equal(buildContractNetlist(contract).ok, true, 'LDO 合同应先通过网表预检')
    const shorted = structuredClone(contract)
    shorted.connections.push({ from: 'J1.VIN', to: 'J2.3V3_OUT' })
    assert.equal(buildContractNetlist(shorted).ok, false, '连接跨接两个 expectedNet 时，网表预检必须拒绝')
    const bad = structuredClone(contract)
    bad.sourcePolicy = 'copied-from-original'
    assert.equal(validateZeroContract(bad).ok, false, '引用原版数据的合同必须被拒绝')
    const contractWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-contract-'))
    const contractResult = await runContractGenerate({ contract: contractPath }, { workspacePath: contractWorkspace }, {})
    assert.equal(contractResult.resultMeta.accepted, true, 'LDO 合同块应通过逐网核对与 DRC 门禁')
    assert.equal(contractResult.resultMeta.expectedNets, 3)
    assert.ok(fs.existsSync(path.join(contractWorkspace, 'pcb', contract.name, '合同核对.md')), '应写合同核对报告')
    assert.ok(fs.existsSync(path.join(contractWorkspace, 'pcb', contract.name, '合同核对.json')), '应写合同核对 JSON')
    pass('从零合同生成：LDO 3 网合同逐焊盘通过，0 飞线 0 错误')
  }

  {
    const caps = await runTool('pcb_compiler_capabilities', {})
    assert.match(caps.output, /合同 → 网表预检/, '能力清单应列出合同网表预检层')
    assert.ok(Array.isArray(caps.capabilities.layers) && caps.capabilities.layers.length >= 6)
    pass('编译器能力清单：合同/网表/生成/选型/布局/布线/DRC/SI 分层状态')
  }

  if (skidlAvailable()) {
    const skidlWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-skidl-'))
    const skidlPath = path.join(here, '..', 'contracts', 'ldo-3v3.block.json')
    const skidlResult = await runSkidlContract({ contract: skidlPath }, { workspacePath: skidlWorkspace })
    assert.equal(skidlResult.resultMeta.accepted, true, 'SKiDL 网表应通过 expectedNets 对照')
    assert.equal(skidlResult.resultMeta.ercErrors, 0)
    assert.equal(skidlResult.resultMeta.expectedNets, 3)
    pass('SKiDL 网表后端：合同 → block.py → ERC → KiCad 网表 → 3 网对照通过')
  } else {
    pass('SKiDL 网表后端：本机未安装 skidl（可选），已跳过')
  }

  {
    const contractPath = path.join(here, '..', 'contracts', 'buck-24v-5v.block.json')
    const contract = JSON.parse(fs.readFileSync(contractPath, 'utf8'))
    assert.equal(validateZeroContract(contract).ok, true, '24V→5V BUCK 合同应通过校验')
    const contractWorkspace = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-contract-buck-'))
    const contractResult = await runContractGenerate({ contract: contractPath }, { workspacePath: contractWorkspace }, {})
    assert.equal(contractResult.resultMeta.accepted, true, '24V→5V BUCK 合同块应通过逐网核对与 DRC 门禁')
    assert.equal(contractResult.resultMeta.expectedNets, 4)
    const audit = JSON.parse(fs.readFileSync(path.join(contractWorkspace, 'pcb', contract.name, '合同核对.json'), 'utf8'))
    assert.equal(audit.netChecks.every((check) => check.ok), true)
    assert.equal(audit.parity, 0)
    assert.equal(audit.unconnected, 0)
    pass('从零合同生成：24V→5V BUCK 4 网逐焊盘通过，0 飞线 0 错误')
  }

  // 8. eprj3：circuit.json → 立创EDA 专业版工程，回读与格式校验
  const eprj3Export = await runTool('pcb_eprj3_export', { project: 'pcb/tscircuit-demo' })
  assert.ok(String(eprj3Export.output).includes('立创EDA 专业版工程已生成'), '立创工程导出应给出摘要')
  const eprj3Dir = path.join(workspace, 'pcb', 'eprj3', 'tscircuit-demo')
  const eprj3Index = path.join(eprj3Dir, 'tscircuit-demo.eprj3')
  assert.ok(fs.existsSync(eprj3Index), '应写 .eprj3 索引文件')
  assert.ok(fs.existsSync(path.join(eprj3Dir, 'pcb', 'PCB1.epcb2')), '应写 PCB 源文件')
  assert.ok(fs.existsSync(path.join(eprj3Dir, 'sch', 'Schematic1', 'P1.esch2')), '应写原理图源文件')
  const eprj3Report = fs.readFileSync(path.join(eprj3Dir, 'tscircuit-demo-立创工程说明.md'), 'utf8')
  assert.match(eprj3Report, /格式校验：通过/, '立创工程说明应写明格式校验通过')
  assert.ok(!/"errors"|"schema"|circuit-json|构建日志/.test(eprj3Report), '立创工程说明不应包含内部数据或实现细节')
  const eprj3Target = resolveProjectTarget(workspace, eprj3Index)
  assert.equal(eprj3Target.kind, 'eprj3', '.eprj3 应解析为 eprj3 工程')
  const eprj3Model = loadProjectModel(eprj3Target, { currency: 'CNY' })
  assert.deepEqual(parsePath(['R', -5, 20, 30, 40, 0, 0]), [[-5, 20], [25, 20], [25, -20], [-5, -20], [-5, 20]])
  assert.equal(eprj3Model.board.outlineClosed, true)
  assert.equal(eprj3Model.pcb.items.find((i) => i.layer === 'Edge.Cuts').points.length, 5)
  assert.ok(Math.abs(eprj3Model.board.bbox.w - 40) < 0.5 && Math.abs(eprj3Model.board.bbox.h - 30) < 0.5, 'eprj3 板框应为 40×30mm，实际 ' + eprj3Model.board.bbox.w + '×' + eprj3Model.board.bbox.h)
  assert.equal(eprj3Model.board.copperLayerCount, 2, 'eprj3 应为 2 层铜')
  assert.equal(eprj3Model.pcb.footprints.length, 3, 'eprj3 应有 3 个器件，实际 ' + eprj3Model.pcb.footprints.length)
  assert.ok(eprj3Model.board.stats.segments > 0, '立创工程应带自动布线走线')
  assert.ok(eprj3Model.pcb.nets.length >= 2, 'eprj3 应有网络')
  assert.equal(eprj3Model.bom.totals.components, 3, 'eprj3 BOM 件数应为 3')
  assert.equal(eprj3Model.checks.summary.warn, 0)
  const eprj3Symbols = eprj3Model.schematic.symbols.filter((symbol) => symbol.ref)
  assert.equal(eprj3Symbols.length, 3, 'eprj3 原理图应识别 3 个位号')
  const eprj3Values = new Map(eprj3Symbols.map((symbol) => [symbol.ref, symbol.value]))
  assert.equal(eprj3Values.get('J1'), 'Header 2P')
  assert.equal(eprj3Values.get('R1'), '10kΩ', 'R1 值应写回原理图，实际 ' + eprj3Values.get('R1'))
  assert.equal(eprj3Values.get('C1'), '1uF', 'C1 值应写回原理图，实际 ' + eprj3Values.get('C1'))
  assert.ok(eprj3Values.has('J1'), '原理图应识别连接器 J1')
  assert.equal(eprj3Model.checks.summary.error, 0, 'eprj3 检查不应有 error：' + JSON.stringify(eprj3Model.checks.items.filter((item) => item.level === 'error')))
  await verifyEprjRouting(routes, eprj3Model)
  await verifyEprjLayers(routes, eprj3Model)
  await verifySchematic(routes, model)
  await verifySync(routes, model)
  pass('图板核对、引脚冲突、双向器件值同步与源文件保护')
  pass('立创补线与换层副本回读，飞线归零，源板不变。缺件、重复映射、拼板和未覆盖铜图元只读')
  const scanWithEprj3 = await runTool('pcb_project_scan')
  assert.ok(String(scanWithEprj3.output).includes('立创EDA 专业版工程'), '扫描应列出立创EDA 专业版工程')
  {
    // 预览走 /pcb/api/project：路径是 .eprj3 索引文件，宿主必须把它解析成 eprj3 工程。
    const projectRoute = routes.find((route) => route.path === '/pcb/api/project')
    assert.ok(projectRoute, '应注册 /pcb/api/project')
    const req = new Readable({ read() {} })
    req.url = '/pcb/api/project?path=' + encodeURIComponent(eprj3Index)
    req.method = 'GET'
    req.push(null)
    const res = { statusCode: 0, headers: {}, body: '', setHeader(name, value) { this.headers[name] = value }, end(chunk) { this.body += chunk || '' } }
    await projectRoute.handler(req, res)
    const payload = JSON.parse(res.body || '{}')
    assert.equal(payload.ok, true, '预览接口应返回 ok：' + (payload.error || ''))
    assert.equal(payload.model.project.sourceFormat, 'eprj3', '预览接口应识别 eprj3 来源')
  }
  pass('eprj3：官方格式校验 0 error → 回读单板 / 4 层内层走线 / 3 器件 / ' + eprj3Model.board.stats.segments + ' 段走线 / ' + eprj3Model.pcb.nets.length + ' 网络')
  pass('原理图另存副本回读，源图与 PCB 保持不变')

  // 9. 工程目录整体交给解析器（目录形态）
  const dirTarget = resolveProjectTarget(workspace, path.join(workspace, 'boards', 'demo-buck'))
  const modelFromDir = loadProjectModel(dirTarget, {})
  assert.equal(modelFromDir.project.name, 'demo-buck')
  assert.ok(modelFromDir.pcb.items.length >= 30)
  pass('目录形态解析：' + modelFromDir.project.name)

  fs.rmSync(workspace, { recursive: true, force: true })
  if (process.exitCode) fail('存在失败项')
  // 电路仿真：网表生成 + 内置 ngspice 跑一次工作点（没有 ngspice 的平台跳过）
  {
    const circuit = [
      { type: 'source_component', source_component_id: 'sc-r', name: 'R1', ftype: 'simple_resistor', resistance: 1000 },
      { type: 'source_component', source_component_id: 'sc-c', name: 'C1', ftype: 'simple_capacitor', capacitance: 0.000001 },
      { type: 'source_port', source_port_id: 'p1', name: 'pin1', pin_number: 1, source_component_id: 'sc-r', subcircuit_connectivity_map_key: 'net-a' },
      { type: 'source_port', source_port_id: 'p2', name: 'pin2', pin_number: 2, source_component_id: 'sc-r', subcircuit_connectivity_map_key: 'net-b' },
      { type: 'source_port', source_port_id: 'p3', name: 'pin1', pin_number: 1, source_component_id: 'sc-c', subcircuit_connectivity_map_key: 'net-b' },
      { type: 'source_port', source_port_id: 'p4', name: 'pin2', pin_number: 2, source_component_id: 'sc-c', subcircuit_connectivity_map_key: 'net-0' },
      { type: 'source_trace', source_trace_id: 't1', connected_source_port_ids: ['p1'] },
    ]
    const netlist = buildSpiceNetlist(circuit, { analysis: 'op', sources: [] })
    const vendor = '.subckt DEMO A B\nR1 A B 1k\n.ends DEMO\n'
    assert.equal(parseSubckts(vendor)[0].name, 'DEMO')
    const modelDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-model-'))
    importModelFile(modelDir, 'demo.lib', vendor)
    assert.ok(fs.existsSync(path.join(modelDir, 'sim', 'models.json')))
    pass('仿真模型库：解析 .subckt 并写入 sim/models.json')
    assert.match(netlist.netlist, /^R1 /m, '网表应包含 R1')
    assert.match(netlist.netlist, /^C1 /m, '网表应包含 C1')
    assert.match(netlist.netlist, /\.control/)
    assert.equal(netlist.unsupported.length, 0)
    pass('仿真网表：R/C 器件与 .control 段生成正确，节点 ' + netlist.nodes.length + ' 个')
    const dcTran = buildSpiceNetlist(circuit, { analysis: 'tran', sources: [{ name: 'V1', kind: 'dc', positive: 'R1.pin1', negative: 'R1.pin2', dc: 5 }] })
    assert.ok(dcTran.warnings.some((item) => item.includes('恒定值')), '直流源 + 瞬态应提示波形平直')
    const pulseTran = buildSpiceNetlist(circuit, { analysis: 'tran', sources: [{ name: 'V1', kind: 'pulse', positive: 'R1.pin1', negative: 'R1.pin2', v1: 0, v2: 5 }] })
    assert.ok(!pulseTran.warnings.some((item) => item.includes('恒定值')), '脉冲源不应提示波形平直')
    pass('仿真激励：直流源 + 瞬态给出平直波形提示，脉冲源不提示')
    const info = ngspiceInfo()
    if (!info.available) {
      console.log('  · 跳过 ngspice 运行：当前平台没有可执行文件（可用 PLANB_NGSPICE 指定）')
    } else {
      const simDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-sim-'))
      fs.writeFileSync(path.join(simDir, 'circuit.json'), JSON.stringify(circuit))
      const result = runSimulation(simDir, { analysis: 'op', sources: [{ name: 'V1', kind: 'dc', positive: 'R1.pin1', negative: 'R1.pin2', dc: 5 }], maxPoints: 20 })
      assert.ok(result.plot.points >= 1)
      assert.ok(result.plot.traces.length >= 1)
      pass('仿真运行：ngspice ' + (info.version || '') + ' 工作点出图 ' + result.plot.points + ' 点 / ' + result.plot.traces.length + ' 变量')
    }
  }
  console.log('\n全部通过：' + (process.exitCode ? '有失败' : '夹具解析 / 工具链 / 产物写入 / eprj3 读写 / 目录形态 / 电路仿真 / 模型库'))
}

main().catch((error) => {
  console.error('ERROR ' + (error && error.stack ? error.stack : error))
  process.exitCode = 1
})
