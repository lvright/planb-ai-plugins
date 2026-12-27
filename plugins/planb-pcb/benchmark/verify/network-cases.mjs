import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ercFixture } from './erc-cases.mjs'
import { invoke } from '../../host/fab-kicad.js'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { nativeRevision } from '../../host/native-erc.js'
import { networkSync } from '../../host/network-sync.js'

const r1 = 'unconnected-(R1-Pad2)'
const r2 = 'unconnected-(R2-Pad2)'
const target = { 'R1.1': 'SHARED', 'R1.2': r1, 'R2.1': 'SHARED', 'R2.2': r2 }
const mockNetlist = [
  '(export (design (source "top.kicad_sch") (sheet (number "1")) (sheet (number "2")))',
  '  (components',
  '    (comp (ref "R1") (value "10k") (footprint "Resistor_SMD:R_0603"))',
  '    (comp (ref "R2") (value "10k") (footprint "Resistor_SMD:R_0603")))',
  '  (nets',
  '    (net (code "1") (name "SHARED") (node (ref "R1") (pin "1")) (node (ref "R2") (pin "1")))',
  '    (net (code "2") (name "' + r1 + '") (node (ref "R1") (pin "2")))',
  '    (net (code "3") (name "' + r2 + '") (node (ref "R2") (pin "2")))))',
].join('\n')

function board({ nets, copper, named, missing, plane, extraPads }) {
  const names = [...new Set(nets)]
  const id = (name) => names.indexOf(name) + 1
  const net = (name) => '(net ' + (named ? '' : id(name) + ' ') + JSON.stringify(name) + ')'
  const copperNet = named ? net(nets[0]) : '(net ' + id(nets[0]) + ')'
  const component = (ref, x, a, b) => [
    '  (footprint "Resistor_SMD:R_0603" (layer "F.Cu") (at ' + x + ' 9)',
    '    (property "Reference" "' + ref + '" (at 0 -3) (layer "F.SilkS"))',
    '    (property "Value" "10k" (at 0 6) (layer "F.Fab")) (attr smd)',
    '    (pad "1" smd rect (at 0 0) (size 0.9 0.9) (layers "F.Cu" "F.Paste" "F.Mask") ' + net(a) + ')',
    missing && ref === 'R2' ? '' :
      '    (pad "2" smd rect (at 0 2) (size 0.9 0.9) (layers "F.Cu" "F.Paste" "F.Mask") ' + net(b) + ')',
    ...(ref === 'R1' && extraPads ? extraPads : []),
    '  )',
  ].join('\n')
  return [
    '(kicad_pcb (version ' + (named ? '20260206' : '20240108') + ') (generator "planb-verify")',
    '  (general (thickness 1.6))',
    '  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (34 "B.Paste" user) (35 "F.Paste" user)',
    '    (36 "B.SilkS" user "B.Silkscreen") (37 "F.SilkS" user "F.Silkscreen")',
    '    (38 "B.Mask" user) (39 "F.Mask" user) (44 "Edge.Cuts" user))',
    named ? '' : '  (net 0 "") ' + names.map(net).join(' '),
    '  (gr_rect (start 0 0) (end 42 22) (stroke (width 0.05) (type solid)) (fill none) (layer "Edge.Cuts"))',
    component('R1', 5, nets[0], nets[1]),
    component('R2', 37, nets[2], nets[3]),
    copper ? '  (segment (start 5 9) (end 37 9) (width 0.25) (layer "F.Cu") ' + copperNet + ')' : '',
    ...(plane ? [
      '  (via (at 21 9) (size 0.8) (drill 0.4) (layers "F.Cu" "B.Cu") ' + copperNet + ')',
      '  (zone ' + copperNet + (named ? '' : ' (net_name ' + JSON.stringify(nets[0]) + ')') + ' (layer "B.Cu")',
      '    (hatch edge 0.5) (connect_pads (clearance 0.3)) (min_thickness 0.25)',
      '    (fill yes (thermal_gap 0.3) (thermal_bridge_width 0.4))',
      '    (polygon (pts (xy 2 2) (xy 40 2) (xy 40 20) (xy 2 20))))',
    ] : []),
    ')',
  ].join('\n')
}

function fixture(root, options) {
  const { dir, schematicRoot, schematicFiles } = ercFixture(root)
  const boardFile = path.join(dir, 'top.kicad_pcb')
  const source = board(options)
  fs.writeFileSync(boardFile, source)
  const model = loadProjectModel(resolveProjectTarget(dir, boardFile))
  const { project } = model
  project.schematicRoot = schematicRoot
  project.nativeRevision = nativeRevision(project)
  const input = { path: boardFile, nativeRevision: project.nativeRevision, boardRevision: project.boardRevision }
  const sync = (preview, override = {}) => networkSync({ ...input, preview, ...override }, model)
  const untouched = () => {
    assert.equal(fs.readFileSync(boardFile, 'utf8'), source)
    assert.equal(nativeRevision(project), input.nativeRevision)
  }
  return { model, sync, untouched, schematicFiles }
}

async function checkCopy(root, options) {
  const { sync, model, schematicFiles, untouched } = fixture(root, options)
  const { report } = await sync(true)
  assert.deepEqual(report.blockers, [])
  assert.match(report.version, /^\d+\./)
  const expected = model.pcb.pins.map(({ ref, pin, net }) => ({ ref, pin, from: net, to: target[ref + '.' + pin] }))
    .filter((change) => change.from !== change.to)
  const order = (a, b) => a.ref.localeCompare(b.ref) || a.pin.localeCompare(b.pin)
  assert.deepEqual(report.changes.map(({ ref, pin, from, to }) => ({ ref, pin, from, to })).sort(order), expected.sort(order))
  untouched()
  assert.deepEqual(fs.readdirSync(model.project.dir).sort(), ['sub', 'top.kicad_pcb', 'top.kicad_sch'])
  const { model: copy } = await sync(false)
  untouched()
  assert.notEqual(copy.project.dir, model.project.dir)
  for (const file of schematicFiles) {
    const dest = path.join(copy.project.dir, path.relative(model.project.dir, file))
    assert.ok(fs.lstatSync(dest).isFile())
    assert.deepEqual(fs.readFileSync(dest), fs.readFileSync(file))
  }
  assert.equal(copy.pcb.pins.length, 4)
  assert.equal(copy.board.stats.pads, 4)
  for (const pad of options.extraPads || []) assert.ok(fs.readFileSync(copy.project.boardFile, 'utf8').includes(pad))
  assert.deepEqual(Object.fromEntries(copy.pcb.pins.map((pin) => [pin.ref + '.' + pin.pin, pin.net])), target)
  const copper = (pcb) => pcb.items.filter((item) => ['via', 'zone'].includes(item.t) || item.t === 'line' && item.layer === 'F.Cu')
  assert.deepEqual(copper(copy.pcb).map((item) => item.t).sort(), options.plane ? ['line', 'via', 'zone'] : options.copper ? ['line'] : [])
  assert.deepEqual(copper(copy.pcb), copper(model.pcb).map((item) => ({ ...item, net: 'SHARED' })))
  if (options.plane && !options.named) assert.match(fs.readFileSync(copy.project.boardFile, 'utf8'), /\(net_name "SHARED"\)/)
  return { version: report.version, changes: report.changes.length, boardFile: copy.project.boardFile }
}

export async function verifyNetworks() {
  if (process.platform === 'win32') return
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-networks-'))
  const original = process.env.PLANB_KICAD_CLI
  try {
    const cli = path.join(root, 'kicad-cli')
    fs.writeFileSync(cli, [
      '#!/usr/bin/env node',
      'const fs = require("node:fs")',
      'const args = process.argv.slice(2)',
      'if (args[0] === "version") console.log("10.0.9")',
      'else if (args.slice(0, 3).join(" ") === "sch export netlist" && args.includes("kicadsexpr")) {',
      '  fs.writeFileSync(args[args.indexOf("--output") + 1], ' + JSON.stringify(mockNetlist) + ')',
      '} else process.exit(2)',
    ].join('\n'), { mode: 0o700 })
    process.env.PLANB_KICAD_CLI = cli
    // 旧名与目标名互换，逐个字符串替换会错误地把两条网络合并。
    await checkCopy(path.join(root, 'swap'), { nets: [r1, 'SHARED', r1, 'OLD'], copper: true, plane: true })
    const front = '(pad "" smd rect (at 0 0) (size 0.5 0.5) (layers "F.Paste"))'
    const back = '(pad "" smd rect (at 0 2) (size 0.5 0.5) (layers "B.Paste"))'
    const named = { nets: ['BUS', r1, 'BUS', r2], copper: true, plane: true, named: true }
    await checkCopy(path.join(root, 'rename'), { ...named, extraPads: [front, back] })
    const split = { nets: ['A', 'A', 'B', 'B'] }
    await checkCopy(path.join(root, 'regroup'), split)
    // 拆网后有焊盘保留旧名，仍须回读其编号以防引用已被删除的声明。
    await checkCopy(path.join(root, 'retain'), { nets: ['SHARED', 'SHARED', 'B', 'B'] })
    for (const [name, options] of [
      ['split', { nets: ['A', 'A', 'A', r2], copper: true }],
      ['merge', { nets: ['A', r1, 'B', r2], copper: true }],
      ['missing', { nets: ['BUS', r1, 'BUS', r2], missing: true }],
      ['unnumbered', { ...named, extraPads: [front.replace('"F.Paste"', '"F.Cu" "F.Paste"')] }],
      ['duplicate', { ...named, extraPads: [front.replace('""', '"1"').replace('"F.Paste"', '"F.Cu"')] }],
      ['paste-net', { ...named, extraPads: [back.replace('(layers', '(net "BUS") (layers')] }],
      ['paste-drill', { ...named, extraPads: [front.replace('(layers', '(drill 0.2) (layers')] }],
      ['no-layers', { ...named, extraPads: [front.replace('(layers "F.Paste")', '')] }],
    ]) {
      const { sync, untouched } = fixture(path.join(root, name), options)
      const { report } = await sync(true)
      assert.ok(report.blockers.length > 0, name + ' 应被阻止')
      await assert.rejects(sync(false), /网络同步已阻止/)
      untouched()
    }
    const { sync, schematicFiles, untouched } = fixture(path.join(root, 'stale'), split)
    for (const arg of [{ path: schematicFiles[0] }, { nativeRevision: '0'.repeat(64) }, { boardRevision: '0'.repeat(64) }]) {
      await assert.rejects(sync(false, arg), /路径或版本已变化/)
    }
    untouched()
    fs.appendFileSync(schematicFiles[1], '\n')
    await assert.rejects(sync(false), /版本已变化/)
  } finally {
    if (original === undefined) delete process.env.PLANB_KICAD_CLI
    else process.env.PLANB_KICAD_CLI = original
    fs.rmSync(root, { recursive: true, force: true })
  }
}

export async function verifyNativeNetworks() {
  assert.ok(process.env.PLANB_KICAD_CLI, '请设置真实 KiCad 命令行程序路径。')
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-real-networks-'))
  try {
    const { version, changes, boardFile } = await checkCopy(root, { nets: [r1, 'SHARED', r1, 'OLD'], copper: true, plane: true })
    const report = path.join(root, 'drc.json')
    await invoke(process.env.PLANB_KICAD_CLI, ['pcb', 'drc', '--format', 'json', '--severity-all', '--schematic-parity',
      '--refill-zones', '--output', report, boardFile], root, root)
    const drc = JSON.parse(fs.readFileSync(report, 'utf8'))
    assert.deepEqual(drc.schematic_parity, [])
    assert.deepEqual(drc.unconnected_items, [])
    assert.ok(drc.violations.every((issue) => issue.severity === 'warning'))
    return { version, changes, warnings: drc.violations.length }
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}
