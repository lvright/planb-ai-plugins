import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { checkCopper } from '../../host/copper-checks.js'
import { copperDistance, copperGeometry } from '../../host/copper-geometry.js'
import { parseKicadPcb } from '../../host/kicad-pcb.js'
import { checkBoardEdges } from '../../host/edge-checks.js'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { routeCopy } from '../../host/route-copy.js'
import { routingStatus } from '../../client/util.js'

const layers = ['F.Cu', 'B.Cu', 'In2.Cu', 'In1.Cu'].map((name) => ({ name, kind: 'copper' }))
const inspect = (items, options) => checkCopper({ board: { layers }, pcb: { items } }, options)
const line = (net, x1, y1, x2, y2, layer = 'F.Cu') => ({ t: 'line', x1, y1, x2, y2, width: 0.2, cap: 'round', net, layer })
const pad = (net, x, y, layer = 'F.Cu') => ({ t: 'pad', x, y, w: 1, h: 1, shape: 'circle', ref: 'J' + x, pin: '1', net, layer })
const via = { t: 'via', x: 5, y: 0, net: 'A', layer: 'via', size: 0.6, drill: 0.3 }
const rules = (result) => result.items.map((row) => row.rule || row.id)

function verifyPadRecords() {
  const source = [
    '(kicad_pcb (version 20260206) (general (thickness 1.6))',
    ' (layers (0 "F.Cu" signal) (2 "B.Cu" signal) (25 "Edge.Cuts" user))',
    ' (gr_rect (start 0 0) (end 12 8) (layer "Edge.Cuts"))',
    ' (footprint "Device:Test" (layer "F.Cu") (at 0 0) (property "Reference" "U1" (at 1 1) (layer "F.SilkS"))',
    '  (pad "" smd rect (at 2 2) (size 0.8 0.8) (layers "F.Paste"))',
    '  (pad "" smd rect (at 4 2) (size 0.8 0.8) (layers "B.Paste"))',
    '  (pad "1" smd rect (at 2 2) (size 1 1) (layers "F.Cu" "F.Paste") (net "GND"))',
    '  (pad "2" smd rect (at 4 2) (size 1 1) (layers "B.Cu"))',
    '  (pad "" np_thru_hole circle (at 6 2) (size 1 1) (drill 1) (layers "*.Cu" "*.Mask"))',
    '  (pad "M" np_thru_hole circle (at 8 2) (size 1 1) (drill 1) (layers "*.Mask")))',
    ')',
  ].join('\n')
  const { board, pcb, warnings } = parseKicadPcb(source)
  assert.deepEqual(warnings, [])
  assert.equal(board.stats.pads, 2)
  assert.equal(board.stats.drillCount, 2)
  assert.deepEqual(pcb.nets, [{ id: 1, name: 'GND', padCount: 1 }])
  assert.deepEqual(pcb.pins.map((p) => [p.pin, p.net]), [['1', 'GND'], ['2', null]])
  const pads = pcb.items.filter((item) => item.t === 'pad')
  assert.equal(pads.length, 4)
  assert.deepEqual(rules(inspect(pads)), ['copper-unassigned'])
  for (const hole of pads.slice(2)) {
    assert.equal(hole.plated, false)
    assert.equal(hole.through, true)
    assert.equal(hole.drill, 1)
    assert.deepEqual(rules(inspect([hole, line('A', 5, 2, 9, 2, 'In1.Cu')])), ['copper-hole'])
  }
  const malformed = parseKicadPcb(source.replace('(layers "F.Paste")', '(layers "F.Paste") (net "GND")'))
  assert.deepEqual(malformed.pcb.nets, pcb.nets)
  assert.match(malformed.warnings.join(' '), /无铜层/)
  for (const [variant, warning] of [
    [source.replace('20260206', '20240108'), /没有网络表/],
    [source.replace('(footprint', '(net 1 "VDD") (footprint'), /未声明的网络 GND/],
    [source.replace('(footprint', '(net 1 "GND") (net 1 "VDD") (footprint'), /网络记录重复/],
    [source.replace('(net "GND")', '(net 7)'), /编号 7 未声明/],
    [source.replace('(net "GND")', '(net 7 "GND")'), /编号 7 未声明/],
    [source.replace('(net "GND")', '(net 1 "GND")').replace('(footprint', '(net 1 "VDD") (footprint'), /编号与名称不一致/],
  ]) assert.match(parseKicadPcb(variant).warnings.join(' '), warning)
}

function verifyUnassignedPads() {
  const missing = pad('', 2, 3)
  const mounting = { ...pad('', 8, 3), through: true, plated: false, drill: 0.5 }
  const synced = pad('unconnected-(J5-Pad1)', 5, 3)
  const schematic = { symbols: [{ ref: 'J2' }], items: [{ t: 'pin', ref: 'J2', pin: '1', name: 'NC' }] }
  const board = { layers }
  const pcb = { items: [missing, mounting, synced] }
  const inspect = (extras) => checkCopper({ board, pcb, ...extras })
  assert.equal(inspect({}).items[0].level, 'warn')
  for (const data of [{ schematic }, { schematicPages: [{ schematic }] }, { project: { schematicRoot: 'main.kicad_sch' } }]) {
    const checks = inspect(data)
    assert.deepEqual(checks.airwires, [])
    assert.deepEqual(rules(checks), ['copper-unassigned'])
    assert.equal(checks.items[0].level, 'error')
    assert.match(checks.items[0].detail, /J2\.1/)
    assert.deepEqual(checks.items[0].location, { x: 2, y: 3, layer: 'F.Cu', net: '' })
    assert.equal(routingStatus({ pcb, checks }).blocked, true)
  }
  const special = inspect({ schematic, pcb: { items: [{ ...missing, customStack: true }] } })
  assert.deepEqual(rules(special), ['copper-unassigned', 'copper-incomplete'])
  assert.equal(special.items[0].level, 'error')
  const ordinary = { board, schematic, pcb: { items: [mounting, synced, pad('A', 12, 3), pad('A', 15, 3)] } }
  const checks = checkCopper(ordinary)
  assert.deepEqual(rules(checks), ['net-open'])
  assert.equal(checks.airwires.length, 1)
  const model = { ...ordinary, checks: { ...checks, summary: { error: 1 } } }
  assert.equal(routingStatus(model).blocked, false)
  assert.equal(routingStatus({ ...model, checks: { ...model.checks, summary: { error: 2 } } }).blocked, true)
  assert.equal(routingStatus({ ...model, checks: { drc: { parity: 1 } } }).blocked, true)
  for (const key of ['erc', 'parts', 'nets']) assert.equal(routingStatus(model, { [key]: { loading: true } }).blocked, true)
  for (const native of [true, false]) {
    const status = routingStatus(model, { erc: { report: { native, summary: { error: 27, warn: 35 } } } })
    assert.equal(status.blocked, true)
    assert.equal(status.view, 'erc')
    assert.equal(status.ercCount, 62)
    assert.match(status.text, native ? /ERC 27 错误/ : /内置检查 27 错误/)
  }
  assert.equal(routingStatus(model, { erc: { report: { native: true, summary: { error: 0, warn: 2 } } } }).blocked, false)
  for (const test of [
    { parts: { report: { pins: [{ ref: 'J1', issue: '网络名不一致' }] } } },
    { parts: { report: { rows: [{ ref: 'J1', issue: '封装缺失或不一致' }] } } },
    { nets: { report: { changes: [{ ref: 'J1', from: 'A', to: 'B' }] } } },
    { nets: { report: { blockers: ['已有铜，不能自动拆网。'] } } },
  ]) {
    assert.equal(routingStatus(model, test).blocked, true)
    assert.equal(routingStatus(model, test).view, 'sync')
  }
}

function verifyZones() {
  const outline = '(polygon (pts (xy 0 0) (xy 10 0) (xy 10 10) (xy 0 10)))'
  const window = '(polygon (pts (xy 2 2) (xy 8 2) (xy 8 8) (xy 2 8)))'
  const parse = (zones) => parseKicadPcb([
    '(kicad_pcb (version 20240108) (generator "planb-zone-test") (general (thickness 1.6))',
    ' (layers (0 "F.Cu" signal) (1 "In1.Cu" signal) (2 "In2.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))',
    ' (gr_rect (start 0 0) (end 10 10) (layer "Edge.Cuts"))',
    ' (net 0 "") (net 1 "GND")', zones, ')',
  ].join('\n'))
  const area = (layers, flags) => '(zone (net 0) (layers ' + layers + ') (keepout ' + flags + ') ' + outline + window + ')'
  const model = parse(area('"In1.Cu" "In2.Cu"', '(tracks not_allowed) (vias allowed)'))
  assert.equal(checkCopper(model).coverage.complete, true)
  assert.deepEqual(checkBoardEdges(model, 0.3), { items: [], complete: true })
  const zones = model.pcb.items.filter((item) => item.keepout)
  assert.equal(zones.length, 2)
  assert.deepEqual(rules(inspect([...zones, line('A', 1, 5, 9, 5), via])), [])
  assert.deepEqual(rules(inspect([...zones, line('A', 3, 5, 7, 5, 'In1.Cu')])), [])
  const collision = inspect([...zones, line('A', 1, 5, 9, 5, 'In2.Cu')])
  assert.deepEqual(rules(collision), ['keepout-tracks'])
  assert.deepEqual(collision.items[0].itemIndices, [2, 1])
  assert.equal(collision.items[0].location.layer, 'In2.Cu')
  assert.deepEqual(rules(inspect([...zones, line('A', 3, 2.05, 7, 2.05, 'In1.Cu')])), ['keepout-tracks'])
  assert.deepEqual(rules(inspect([...zones, line('A', 3, 2.11, 7, 2.11, 'In1.Cu')])), [])
  const holes = parse(area('"In2.Cu"', '(vias not_allowed) (tracks allowed)')).pcb.items.filter((i) => i.keepout)
  assert.deepEqual(rules(inspect([...holes, line('A', 1, 5, 9, 5, 'In2.Cu')])), [])
  assert.deepEqual(rules(inspect([...holes, via])), ['keepout-vias'])
  assert.deepEqual(rules(inspect([...holes, { ...via, layers: ['F.Cu', 'In1.Cu'] }])), [])
  assert.deepEqual(rules(inspect([...holes, { ...via, y: 5 }])), [])
  const all = parse(area('"*.Cu"', '(pads not_allowed) (copperpour not_allowed)')).pcb.items.filter((i) => i.keepout)
  assert.equal(all.length, 4)
  assert.deepEqual(rules(inspect([...all, pad('A', 1, 1)])), ['keepout-pads'])
  assert.deepEqual(rules(inspect([...all, { t: 'zone', fill: true, layer: 'B.Cu', points: [[0, 0], [1, 0], [1, 1]] }])), ['keepout-copperpour'])
  assert.equal(checkCopper(parse(area('"*.Cu"', '(tracks invalid)'))).coverage.complete, false)
  assert.equal(checkCopper(parse(area('"In3.Cu"', '(vias not_allowed)'))).coverage.complete, false)
  const fill = '(filled_polygon (layer "F.Cu") (pts (xy 0 0) (xy 10 0) (xy 10 10) (xy 0 10) (xy 0 5)' +
    ' (xy 2 5) (xy 2 8) (xy 8 8) (xy 8 2) (xy 2 2) (xy 2 5) (xy 0 5)))'
  const filled = (layers) => parse('(zone (net 1) (layers ' + layers + ') ' + outline + fill + ')')
  const plane = filled('"F.Cu"').pcb.items.find((i) => i.t === 'zone')
  assert.deepEqual(rules(inspect([plane, line('A', 3, 5, 7, 5)])), [])
  assert.deepEqual(rules(inspect([plane, line('A', 1, 5, 7, 5)])), ['copper-short'])
  assert.deepEqual(rules(inspect([plane, line('A', 3, 2.2, 7, 2.2)])), ['copper-clearance'])
  assert.equal(checkCopper(filled('"F.Cu" "In1.Cu"')).coverage.complete, false)
  const groups = new Map()
  checkCopper({ board: { layers }, pcb: { items: [plane, pad('GND', 1, 1), pad('GND', 5, 5), pad('GND', 9, 9)] } }, {},
    (p, group) => groups.set(p.x, group))
  assert.equal(groups.get(1), groups.get(9))
  assert.notEqual(groups.get(1), groups.get(5))
}

function verifyZoneRouting() {
  const fixture = fs.readFileSync(new URL('../fixtures/route/pair.kicad_pcb', import.meta.url), 'utf8')
  const source = fixture.slice(0, fixture.lastIndexOf(')')) + [
    '  (zone (net 0) (layer "In1.Cu")',
    '    (keepout (tracks not_allowed) (vias not_allowed) (pads allowed) (copperpour allowed) (footprints allowed))',
    '    (polygon (pts (xy 12 5) (xy 26 5) (xy 26 16) (xy 12 16)))',
    '    (polygon (pts (xy 16 7) (xy 24 7) (xy 24 11) (xy 16 11))))',
    ')',
  ].join('\n')
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-keepout-')))
  try {
    const file = path.join(dir, 'board.kicad_pcb')
    fs.writeFileSync(file, source)
    const model = loadProjectModel(resolveProjectTarget(dir, file))
    assert.equal(model.checks.coverage.complete, true)
    const start = { x: 5, y: 9 }, end = { x: 37, y: 9 }
    const changeLayer = (x) => ({ x, y: 9, via: { size: 0.6, drill: 0.3, layer: 'B.Cu' } })
    const route = (layer, points, preview) => routeCopy({
      path: file, revision: model.project.boardRevision, preview,
      routes: [{ net: 'USB_P', layer, width: 0.2, points }],
    }, model, {})
    for (const [layer, points, rule] of [
      ['In1.Cu', [start, end], 'keepout-tracks'],
      ['F.Cu', [start, changeLayer(13), end], 'keepout-vias'],
    ]) {
      const preview = route(layer, points, true)
      assert.ok(preview.blockers.some((reason) => reason.includes('禁布区')))
      assert.ok(rules(preview.checks).includes(rule))
      assert.throws(() => route(layer, points, false), /禁布区/)
    }
    assert.deepEqual(fs.readdirSync(dir), ['board.kicad_pcb'])
    for (const [layer, points, viaCount] of [
      ['In2.Cu', [start, end], 0],
      ['In1.Cu', [start, { x: 10, y: 4 }, { x: 30, y: 4 }, end], 0],
      ['F.Cu', [start, changeLayer(20), end], 1],
    ]) {
      assert.deepEqual(route(layer, points, true).blockers, [])
      const saved = route(layer, points, false).model
      assert.notEqual(saved.project.boardFile, file)
      assert.equal(saved.board.stats.vias, viaCount)
      assert.equal(saved.board.stats.segments, points.length - 1)
      assert.equal(saved.checks.coverage.complete, true)
      assert.deepEqual(saved.checks.airwires.map((wire) => wire.net), ['USB_N'])
      assert.equal(saved.pcb.items.find((item) => item.keepout).holes.length, 1)
    }
    assert.equal(fs.readFileSync(file, 'utf8'), source)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

export function verifyCopper() {
  verifyPadRecords()
  verifyUnassignedPads()
  verifyZones()
  verifyZoneRouting()
  const multilayer = parseKicadPcb([
    '(kicad_pcb (version 20260206) (generator "planb-copper-test")',
    '  (general (thickness 1.6))',
    '  (layers (0 "F.Cu" signal) (2 "B.Cu" signal) (25 "Edge.Cuts" user))',
    '  (net 1 "GND")',
    '  (zone (net 1) (layers "F.Cu" "B.Cu")',
    '    (polygon (pts (xy 0 0) (xy 10 0) (xy 10 10) (xy 0 10))))',
    ')',
  ].join('\n'))
  assert.deepEqual(multilayer.pcb.items.filter((item) => item.t === 'zone').map((item) => item.layer), ['F.Cu', 'B.Cu'])
  const horizontal = line('A', 0, 0, 10, 0)
  const vertical = line('B', 5, -5, 5, 5)
  const crossed = inspect([horizontal, vertical])
  assert.deepEqual(rules(crossed), ['copper-short'])
  assert.deepEqual(crossed.items[0].itemIndices, [0, 1])
  assert.deepEqual(crossed.items[0].location, { x: 5, y: 0, layer: 'F.Cu', net: 'A' })
  assert.deepEqual(rules(inspect([horizontal, { ...vertical, layer: 'B.Cu' }])), [])
  const parallel = line('B', 1, 0.35, 6, 0.35)
  assert.deepEqual(rules(inspect([horizontal, parallel])), [])
  assert.deepEqual(rules(inspect([horizontal, parallel], { minClearanceMm: 0.16 })), ['copper-clearance'])
  assert.deepEqual(rules(inspect([horizontal, pad('', 4, 0)])).sort(), ['copper-unassigned', 'copper-unassigned-contact'])
  assert.deepEqual(rules(inspect([horizontal, { ...pad('', 4, 0), through: true, plated: false, drill: 0.4 }])), ['copper-hole'])
  assert.deepEqual(rules(inspect([via], { minAnnularRingMm: 0.16 })), ['annular-ring'])
  assert.deepEqual(rules(inspect([{ ...pad('A', 1, 1), through: true, drill: 0.8 }])), [])

  const rotated = { ...pad('B', 0, 0), w: 4, h: 0.5, shape: 'rect', angle: 45 }
  const touching = line('A', 1.2, 1.2, 1.4, 1.4)
  assert.deepEqual(rules(inspect([rotated, touching])), ['copper-short'])
  assert.deepEqual(rules(inspect([{ ...rotated, angle: -45 }, touching])), [])
  const corner = line('B', 0.53, 0.53, 0.6, 0.6)
  const square = { ...pad('A', 0, 0), shape: 'rect' }
  assert.deepEqual(rules(inspect([square, corner])), ['copper-short'])
  const rounded = { ...square, shape: 'roundrect', rx: 0.5 }
  assert.deepEqual(rules(inspect([rounded, corner])), ['copper-clearance'])
  assert.deepEqual(rules(inspect([rounded, { ...corner, x1: 0.54 }])), [])
  assert.deepEqual(rules(inspect([{ ...square, shape: 'oval', w: 2 }, corner])), ['copper-short'])

  const route = [pad('A', 0, 0), line('A', 0, 0, 5, 0), line('A', 5, 0, 8, 0, 'B.Cu'), pad('A', 8, 0, 'B.Cu')]
  const blind = { ...via, layers: ['In2.Cu', 'F.Cu'] }
  const opened = inspect([...route, blind])
  assert.deepEqual(rules(opened), ['net-open'])
  assert.deepEqual(opened.airwires, [{ net: 'A', x1: 0, y1: 0, x2: 8, y2: 0 }])
  assert.deepEqual(rules(inspect([...route, via])), [])
  assert.deepEqual(rules(inspect([...route, { ...pad('A', 5, 0), through: true, drill: 0.5 }])), [])
  assert.deepEqual(rules(inspect([blind, { ...vertical, layer: 'In1.Cu' }])), ['copper-short'])
  assert.deepEqual(rules(inspect([blind, { ...vertical, layer: 'B.Cu' }])), [])
  const tee = [line('A', 5, -2, 5, 0), pad('A', 5, -2), horizontal, pad('A', 10, 0)]
  assert.deepEqual(rules(inspect(tee)), [])
  assert.deepEqual(inspect([...tee, pad('A', 12, 0), pad('A', 14, 0)]).airwires, [
    { net: 'A', x1: 10, y1: 0, x2: 12, y2: 0 },
    { net: 'A', x1: 12, y1: 0, x2: 14, y2: 0 },
  ])

  const arc = { t: 'arc', net: 'A', layer: 'F.Cu', sx: -2, sy: 0, mx: 0, my: 2, ex: 2, ey: 0, width: 0.2 }
  assert.deepEqual(rules(inspect([arc, pad('A', -2, 0), pad('A', 2, 0)])), [])
  assert.deepEqual(rules(inspect([arc, line('B', -3, 2.2, 3, 2.2)])), ['copper-short'])
  assert.deepEqual(rules(inspect([arc, line('B', -3, -2, 3, -2)])), [])
  assert.deepEqual(rules(inspect([arc, { ...arc, net: 'B', sx: -1, mx: 1, ex: 3 }])), ['copper-short'])
  const outsideArc = { ...arc, sx: -2.4, my: 2.4, ex: 2.4 }
  assert.ok(Math.abs(copperDistance(copperGeometry(arc), copperGeometry(outsideArc)).gap - 0.2) < 1e-8)

  const zone = { t: 'zone', net: 'A', layer: 'F.Cu', fill: true, points: [[0, 0], [10, 0], [10, 10], [0, 10]] }
  const islands = [pad('A', 1, 2), pad('A', 9, 2)]
  assert.deepEqual(rules(inspect([zone, ...islands])), [])
  assert.deepEqual(rules(inspect([zone, pad('B', 5, 5)])), ['copper-short'])
  const unfilled = inspect([{ ...zone, fill: false }, ...islands])
  assert.equal(unfilled.coverage.complete, false)
  assert.equal(unfilled.items.find((row) => row.rule === 'net-open').level, 'warn')
  const unsupported = inspect([{ ...square, shape: 'custom' }, { ...arc, my: 0 }, { ...via, layers: ['F.Cu', 'Missing.Cu'] }])
  assert.equal(unsupported.coverage.skipped, 3)
  assert.deepEqual(rules(unsupported), ['copper-incomplete'])
  const holes = inspect([{ ...square, customStack: true }, { ...square, drillSlot: true }, { ...square, drillOffset: true }])
  assert.equal(holes.coverage.skipped, 2)
  assert.match(holes.items[0].detail, /自定义焊盘叠层/)
  const dense = inspect(Array.from({ length: 40 }, (_, i) => pad('N' + i, 1, 1)))
  assert.equal(dense.coverage.complete, false)
  assert.equal(dense.coverage.truncated, true)
  assert.ok(rules(dense).includes('copper-budget'))
  assert.equal(JSON.parse(JSON.stringify(crossed)).coverage.complete, true)
}
