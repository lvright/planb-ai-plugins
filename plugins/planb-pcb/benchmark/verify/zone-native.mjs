import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runFabExport } from '../../host/fab-export.js'
import { parseKicadPcb } from '../../host/kicad-pcb.js'
import { aggregateChecks, loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { runNativeDrc } from '../../host/native-drc.js'
import { synthesizePlanes } from '../../host/plane-synthesis.js'

const hash = (source) => createHash('sha256').update(source).digest('hex')

function makeBoard() {
  const board = fs.readFileSync(new URL('../fixtures/route/pair.kicad_pcb', import.meta.url), 'utf8')
  const plane = (id, net, layers) => [
    '  (zone (net ' + id + ') (net_name "' + net + '") (layers ' + layers + ')',
    '    (hatch edge 0.5) (connect_pads (clearance 0.3)) (min_thickness 0.25)',
    '    (fill yes (thermal_gap 0.3) (thermal_bridge_width 0.4))',
    '    (polygon (pts (xy 2 2) (xy 40 2) (xy 40 20) (xy 2 20))))',
  ].join('\n')
  // 原始两组通孔焊盘之间没有走线，只有重填才能建立连接。
  return [
    board.slice(0, board.lastIndexOf(')')),
    plane(1, 'USB_P', '"F.Cu" "In1.Cu"'),
    plane(2, 'USB_N', '"In2.Cu" "B.Cu"'),
    '  (zone (net 0) (net_name "") (layers "F.Cu" "In1.Cu" "In2.Cu" "B.Cu")',
    '    (hatch edge 0.5) (connect_pads (clearance 0)) (min_thickness 0.25)',
    '    (keepout (tracks not_allowed) (vias not_allowed) (pads not_allowed) (copperpour not_allowed) (footprints allowed))',
    '    (polygon (pts (xy 15 6) (xy 27 6) (xy 27 16) (xy 15 16))))',
    ')',
  ].join('\n')
}

function makeSchematic() {
  const root = 'a0000000-0000-4000-8000-000000000001'
  const connector = (id, x) => [
    '  (symbol (lib_id "TestPoint:Pair") (at ' + x + ' 60 0) (unit 1) (in_bom yes) (on_board yes)',
    '    (uuid "b0000000-0000-4000-8000-00000000000' + id + '")',
    '    (property "Reference" "J' + id + '" (at ' + x + ' 55 0))',
    '    (property "Value" "Test" (at ' + x + ' 65 0))',
    '    (property "Footprint" "TestPoint:Pair" (at ' + x + ' 60 0))',
    '    (instances (project "planes" (path "/' + root + '" (reference "J' + id + '") (unit 1)))))',
  ].join('\n')
  const wire = (name, y) => [
    '  (wire (pts (xy 100 ' + y + ') (xy 120 ' + y + ')) (stroke (width 0) (type default)))',
    '  (global_label "' + name + '" (shape bidirectional) (at 100 ' + y + ' 0) (effects (font (size 1.27 1.27))))',
  ].join('\n')
  return [
    '(kicad_sch (version 20231120) (generator "planb-verify") (uuid "' + root + '") (paper "A4")',
    '  (lib_symbols (symbol "TestPoint:Pair" (in_bom yes) (on_board yes)',
    '    (property "Reference" "J" (at 0 0 0)) (property "Value" "Test" (at 0 0 0))',
    '    (symbol "Pair_1_1"',
    '      (pin passive line (at 0 2.54 270) (length 1.27) (name "~") (number "1"))',
    '      (pin passive line (at 0 -2.54 90) (length 1.27) (name "~") (number "2")))))',
    connector(1, 100), connector(2, 120),
    wire('USB_P', 57.46), wire('USB_N', 62.54),
    '  (sheet_instances (path "/" (page "1"))))',
  ].join('\n')
}

export function verifyPlaneSelection(source) {
  const plan = (text) => synthesizePlanes(text, parseKicadPcb(text))
  assert.match(plan(source).text, /\(net 1\)\s*\(net_name "GND"\)/)
  for (const name of ['AGND', 'GND_SENSE', 'unconnected-(U1-GND-Pad3)']) {
    assert.deepEqual(plan(source.replaceAll('GND', name)).added, [])
  }
  for (const name of ['DGND', 'VSS', 'GND2', 'ANT', 'ISO_5V']) {
    assert.deepEqual(plan(source.replaceAll('VDD', name)).added, [])
  }
  for (const name of ['VDD_EN', 'unconnected-(U1-VDD-Pad4)', 'unconnected-(U1-GND-Pad4)']) {
    assert.deepEqual(plan(source.replaceAll('VDD', name)).added.map((z) => z.net), ['GND'])
  }
  assert.deepEqual(plan(source.replaceAll('TestPoint:Pair', 'ESP32-WROOM')).added, [])
  const old = parseKicadPcb(source)
  assert.deepEqual(plan(source.replace('(version 20240108)', '')).added, [])
  assert.deepEqual(synthesizePlanes(source, { ...old, pcb: { ...old.pcb, truncated: true } }).added, [])
  assert.deepEqual(synthesizePlanes(source, { ...old, pcb: { ...old.pcb, zoneIncomplete: true } }).added, [])
  assert.deepEqual(synthesizePlanes(source, { ...old, checks: { coverage: { complete: false } } }).added, [])
  assert.deepEqual(synthesizePlanes(source.replace('(1 "In1.Cu" signal)', ''), old).added, [])
  assert.deepEqual(synthesizePlanes(source.replace('(net 1 "GND")', '(net 7 "GND")'), old).added, [])
  const model = { ...old, checks: { rules: { minClearanceMm: 0.4, minEdgeClearanceMm: 0.75, minTraceWidthMm: 0.35 } } }
  const custom = synthesizePlanes(source, model)
  assert.match(custom.text, /\(clearance 0\.4\)/)
  assert.match(custom.text, /\(min_thickness 0\.35\)/)
  assert.match(custom.text, /\(xy 0\.750000 0\.750000\)/)
}

async function checkSynthesis(workspace, twoLayer) {
  const boardFile = path.join(workspace, 'planes.kicad_pcb')
  const rename = (text) => text.replaceAll('USB_P', 'GND').replaceAll('USB_N', 'VDD')
  let source = rename(fs.readFileSync(new URL('../fixtures/route/pair.kicad_pcb', import.meta.url), 'utf8'))
  if (twoLayer) {
    source = source.replace('(1 "In1.Cu" signal) (2 "In2.Cu" signal)', '')
    source = source.slice(0, source.lastIndexOf(')')) + '  (segment (start 5 12) (end 36 12) (width 0.5) (layer "F.Cu") (net 2)))'
    const plan = (text) => synthesizePlanes(text, parseKicadPcb(text), { twoLayer })
    assert.deepEqual(synthesizePlanes(source, parseKicadPcb(source)).added, [])
    assert.deepEqual(plan(source.replaceAll('thru_hole', 'smd').replaceAll('*.Cu', 'F.Cu')).added, [])
    assert.deepEqual(plan(source.replace('(gr_rect', '(gr_line')).added, [])
    assert.deepEqual(plan(source.replace('(gr_rect', '(gr_circle (center 10 10) (end 12 10) (layer "Edge.Cuts")) (gr_rect')).added, [])
    assert.deepEqual(plan(source.replace('(gr_rect', '(zone (layer "B.Cu") (keepout (copperpour not_allowed))) (gr_rect')).added, [])
  }
  fs.writeFileSync(boardFile, source)
  fs.writeFileSync(path.join(workspace, 'planes.kicad_sch'), rename(makeSchematic()))
  // 在临时夹具中用原生保存切换到名称格式，特意留出未接网络，以便独立证明填充铜具备电气连通性。
  const before = await runNativeDrc({ workspace, boardFile, refillBoard: true })
  assert.ok(before.refilled, before.error)
  assert.equal(before.summary.unconnected, twoLayer ? 1 : 2)
  const original = fs.readFileSync(boardFile, 'utf8')
  const model = loadProjectModel(resolveProjectTarget(workspace, boardFile))
  const plan = synthesizePlanes(original, model, { twoLayer })
  const expected = twoLayer ? ['B.Cu GND'] : ['In1.Cu GND', 'In2.Cu VDD']
  assert.deepEqual(plan.added.map((z) => z.layer + ' ' + z.net), expected, plan.reason)
  assert.deepEqual(plan.stitching, [])
  assert.match(plan.text, /\(zone\s*\(net "GND"\)/)
  assert.doesNotMatch(plan.text, /\(net_name\s/)
  assert.deepEqual(synthesizePlanes(original.replaceAll('GND', 'GND_EN'), model, { twoLayer }).added, [])
  assert.deepEqual(synthesizePlanes(plan.text, model, { twoLayer }).added, [])
  const filled = await runNativeDrc({ workspace, boardFile, candidate: plan.text })
  assert.equal(fs.readFileSync(boardFile, 'utf8'), original)
  assert.ok(filled.parityChecked && filled.filledText, filled.error)
  assert.equal(filled.summary.errors, 0)
  assert.equal(filled.summary.unconnected, 0)
  assert.equal(filled.summary.parity, 0)
  assert.ok(filled.summary.warnings <= before.summary.warnings)
  const parsed = parseKicadPcb(filled.filledText)
  const zones = parsed.pcb.items.filter((i) => i.t === 'zone' && i.fill && !i.keepout)
  assert.deepEqual(zones.map((z) => z.layer + ' ' + z.net).sort(), expected)
  const checks = aggregateChecks({ ...model, ...parsed }, model.checks.rules)
  assert.equal(checks.coverage.complete, true)
  assert.equal(checks.airwires.length, 0)
  assert.equal(checks.summary.error, 0)
}

// 仅核对该夹具的毫米制直线填充区，排除独立焊盘闪绘，避免把焊盘本体误认为热桥。
function inspectPlane(copper, layer) {
  assert.match(copper, /%MOMM\*%/)
  assert.match(copper, /%FSLAX46Y46\*%/)
  const rings = [...copper.matchAll(/G36\*([\s\S]*?)G37\*/g)].map((region) => {
    const vertices = [...region[1].matchAll(/X(-?\d+)Y(-?\d+)D0[12]\*/g)]
    assert.ok(vertices.length >= 3)
    return vertices.map(([, x, y]) => [Number(x) / 1e6, -Number(y) / 1e6])
  })
  const contains = (x, y) => rings.some((ring) => {
    let inside = false
    let [a, b] = ring.at(-1)
    for (const [u, v] of ring) {
      if ((v > y) !== (b > y) && x < u + (a - u) * (y - v) / (b - v)) inside = !inside
      a = u
      b = v
    }
    return inside
  })
  assert.ok(contains(30, 11), layer + ' 层缺少应有铺铜')
  assert.ok(!contains(21, 11), layer + ' 层的禁布区仍有铜')
  const padY = ['F', 'In1'].includes(layer) ? 9 : 12
  const sample = (y) => Array.from({ length: 72 }, (_, i) => {
    const angle = i * Math.PI / 36
    return contains(5 + Math.cos(angle) * 0.9, y + Math.sin(angle) * 0.9)
  })
  const thermal = sample(padY)
  assert.equal(thermal.filter((filled, i) => filled && !thermal.at(i - 1)).length, 4, layer + ' 层热桥数量不符')
  assert.ok(!sample(21 - padY).some(Boolean), layer + ' 层铺铜未避让异网焊盘')
}

export async function verifyNativeZones() {
  assert.ok(process.env.PLANB_KICAD_CLI, '请指定真实 KiCad 10 或更新版本的命令行工具。')
  const workspacePath = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-native-zones-'))
  try {
    const boardFile = path.join(workspacePath, 'planes.kicad_pcb')
    const source = makeBoard()
    assert.doesNotMatch(source, /\(filled_polygon/)
    fs.writeFileSync(boardFile, source)
    await runFabExport({ project: boardFile, engine: 'kicad' }, { workspacePath })
    const dir = path.join(workspacePath, 'fab')
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, '制造清单.json'), 'utf8'))
    assert.equal(manifest.engine, 'kicad')
    assert.equal(manifest.sources[0].sha256, hash(source))
    assert.equal(hash(fs.readFileSync(boardFile)), hash(source))
    assert.notEqual(manifest.checkedBoardSha256, hash(source))
    assert.equal(manifest.drc.errors, 0)
    assert.equal(manifest.drc.unconnected, 0)
    assert.equal(manifest.drc.schematicParity, 'no-schematic')
    assert.equal(manifest.zones.source, 2)
    assert.ok(manifest.zones.filled >= 4)
    const gerbers = path.join(dir, 'gerber')
    const copperNames = { F: '顶层铜.gbr', In1: '内层1铜.gbr', In2: '内层2铜.gbr', B: '底层铜.gbr' }
    for (const layer of ['F', 'In1', 'In2', 'B']) {
      const copper = fs.readFileSync(path.join(gerbers, copperNames[layer]), 'utf8')
      inspectPlane(copper, layer)
    }
    const schematic = path.join(workspacePath, 'planes.kicad_sch')
    const matched = makeSchematic()
    fs.writeFileSync(schematic, matched)
    const run = () => runFabExport({ project: boardFile, engine: 'kicad' }, { workspacePath })
    await run()
    const manifestFile = path.join(dir, '制造清单.json')
    const checked = fs.readFileSync(manifestFile, 'utf8')
    assert.equal(JSON.parse(checked).drc.schematicParity, 'checked')
    assert.ok(JSON.parse(checked).sources.some((item) => item.path === 'planes.kicad_sch' && item.sha256 === hash(matched)))
    fs.writeFileSync(schematic, matched.replace('USB_P', 'USB_BAD'))
    await assert.rejects(run(), /原理图与 PCB 不一致.*net_conflict/)
    assert.equal(fs.readFileSync(manifestFile, 'utf8'), checked)
    await checkSynthesis(workspacePath, false)
    await checkSynthesis(workspacePath, true)
    return { version: manifest.version, zones: manifest.zones, drc: manifest.drc }
  } finally {
    fs.rmSync(workspacePath, { recursive: true, force: true })
  }
}
