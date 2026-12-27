import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { Readable } from 'node:stream'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { comparePins } from '../../host/schematic-nets.js'
import { checkPcb } from '../../host/pcb-checks.js'
import { pinIntent, verifyPinIntent } from '../../host/pin-intent.js'
import { validateChipPins } from '../../host/device-pins.js'
import { contractToCircuitSpec } from '../../host/zero-contract.js'

function verifyPinChecks(pins) {
  const pads = pins.map((p) => ({ ...p, net: 'unconnected-(J1-Pad' + p.pin + ')' }))
  const run = (extra = {}, items = [], files = 1) => {
    const result = checkPcb({
      project: { schematicFiles: Array(files).fill('demo.kicad_sch') },
      board: { bbox: { x: 0, y: 0, w: 10, h: 10 }, copperLayerCount: 2 },
      schematic: { symbols: [{ ref: 'J1' }], items: pins, noConnects: pins, ...extra },
      pcb: { pins: pads, nets: pads.map((p) => ({ name: p.net, padCount: 1 })), items, footprints: [] },
    })
    return Object.fromEntries(result.items.map((item) => [item.id, item]))
  }
  assert.equal(run()['confirmed-unused'].count, 2)
  assert.equal(run()['single-pin-net'], undefined)
  for (const change of [{ noConnects: [] }, { hasBus: true }, { sheets: [{ file: 'part' }] }]) {
    assert.equal(run(change)['single-pin-net'].count, 2)
  }
  assert.equal(run({}, [], 2)['single-pin-net'].count, 2)
  assert.equal(run({ items: [...pins, { t: 'label', x: 1, y: 1, text: 'IN' }] })['single-pin-net'].count, 1)
  const conflict = run({}, [{ t: 'via', net: pads[0].net, x: 1, y: 1, drill: 0.3, size: 0.6, layers: ['F.Cu', 'B.Cu'] }])
  assert.equal(conflict['unused-copper'].level, 'error')
  assert.equal(conflict['confirmed-unused'].count, 1)
  const make = (noConnect, label = 'GPIO') => pinIntent([
    { component: { name: 'U1', pinLabels: { 1: 'IN', 2: label }, noConnect } },
  ], [{ a: { ref: 'U1', id: 'U1.1', pin: 1 }, b: { ref: 'J1', id: 'J1.1', pin: 1 } }], [{ name: 'IN' }])
  assert.throws(() => make({}), /缺少连接定义/)
  assert.throws(() => make({ 1: '预留' }), /已连接/)
  assert.throws(() => make({ 2: ' ' }), /依据/)
  for (const name of ['GND', 'VDD', 'VSS', 'VBUS']) assert.throws(() => make({ 2: '预留' }, name), /供电或接地脚/)
  const intent = make({ 2: '测试输入未启用' })
  const connected = [{ ref: 'U1', pin: '1', net: 'IN' }, { ref: 'J1', pin: '1', net: 'IN' }]
  const ncPad = { ref: 'U1', pin: '2', net: 'unconnected-(U1-GPIO-Pad2)' }
  verifyPinIntent(intent, { pins: [...connected, ncPad] }, true)
  for (const pins of [connected, [...connected, ncPad, ncPad], [...connected, { ...ncPad, net: 'IN' }],
    [connected[0], { ...connected[1], net: 'OUT' }, ncPad]]) {
    assert.throws(() => verifyPinIntent(intent, { pins }, true), /封装焊盘/)
  }
  const chip = (labels) => validateChipPins('U2', 'CH32V003F4P6', labels)
  assert.throws(() => chip({ 3: 'VSS', 19: 'VDD' }), /3 脚标为 VSS.*19 脚标为 VDD/)
  chip({ 7: 'VSS', 9: 'VDD' })
  for (const compactLayout of [undefined, true, false]) {
    assert.equal(contractToCircuitSpec({ board: {}, compactLayout }).compactLayout, compactLayout)
  }
}

export async function verifySync(routes, model) {
  const pins = [1, 2].map((n) => ({ t: 'pin', ref: 'J1', pin: String(n), x: n, y: 1 }))
  verifyPinChecks(pins)
  const nc = (connected, short) => comparePins({
    schematic: { symbols: [], items: connected ? [...pins, { t: 'line', layer: 'sch-wire', x1: 1, y1: 1, x2: 2, y2: 1 }] : pins, noConnects: pins },
    pcb: { pins: pins.map((p) => ({ ...p, net: 'unconnected-(J1-Pad' + (short ? '1' : p.pin) + ')' })) },
  }, new Set(['J1']))
  assert.equal(nc(false, false).checked, 2)
  assert.equal(nc(true, false).pins.length, 2)
  assert.equal(nc(false, true).pins.length, 2)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-sync-'))
  try {
    fs.cpSync(model.project.dir, dir, { recursive: true })
    const board = path.join(dir, 'demo-buck.kicad_pcb')
    const schematic = path.join(dir, 'demo-buck.kicad_sch')
    const read = (file) => fs.readFileSync(file, 'utf8')
    const value = JSON.stringify('电阻 "118k" \\ A')
    const sch = '\ufeff' + read(schematic).replace('"100k"', value).replace('"10uF"', '"12uF"')
    const pcb = '\ufeff' + read(board).replace('property "Value" "10uF"', 'fp_text value "10uF"')
    fs.writeFileSync(board, pcb)
    fs.writeFileSync(schematic, sch)
    fs.writeFileSync(path.join(dir, 'demo-buck.kicad_dru'), '(version 1)')
    fs.writeFileSync(path.join(dir, 'old.gbr'), 'obsolete')
    const versions = () => {
      const { project } = loadProjectModel(resolveProjectTarget(dir, board))
      return { boardRevision: project.boardRevision, schematicRevision: project.schematicRevision }
    }
    const body = { path: board, ...versions(), preview: false, direction: 'toBoard', refs: ['R1'] }
    const post = async (changes, edit = true) => {
      const req = Readable.from([Buffer.from(JSON.stringify({ ...body, ...changes }))])
      req.method = 'POST'
      req.headers = edit ? { 'content-type': 'application/json', 'x-pcb-edit': '1' } : {}
      req.url = '/pcb/api/project-sync'
      let result
      await routes.find((route) => route.path === req.url).handler(req, { setHeader() {}, end(data) { result = JSON.parse(data) } })
      return result
    }
    const original = fs.readdirSync(dir).sort()
    const preview = await post({ preview: true })
    assert.equal(preview.ok, true, preview.error)
    assert.equal(preview.report.rows.filter((r) => r.editable).length, 2)
    assert.equal(preview.report.rows.filter((r) => r.issue === '原理图缺少器件').length, 2)
    assert.deepEqual(preview.report.pins.filter((r) => r.issue === '导线标签冲突').map((r) => r.ref).sort(), ['C1', 'R1'])
    assert.equal(preview.report.checked, 1)
    assert.deepEqual(fs.readdirSync(dir).sort(), original)
    const forward = await post({})
    assert.equal(forward.ok, true, forward.error)
    const project = forward.model.project
    assert.equal(read(project.boardFile), pcb.replace('"100k"', value))
    assert.equal(read(project.schematicFiles[0]), sch)
    assert.equal(read(path.join(project.dir, 'demo-buck.kicad_dru')), '(version 1)')
    assert.equal(fs.existsSync(path.join(project.dir, 'old.gbr')), false)
    const legacy = await post({ refs: ['C1'] })
    assert.equal(legacy.ok, true, legacy.error)
    assert.equal(read(legacy.model.project.boardFile), pcb.replace('"10uF"', '"12uF"'))
    const reverse = await post({ direction: 'toSchematic', refs: ['R1', 'C1'] })
    assert.equal(reverse.ok, true, reverse.error)
    assert.equal(read(reverse.model.project.schematicFiles[0]), sch.replace(value, '"100k"').replace('"12uF"', '"10uF"'))
    assert.equal(read(reverse.model.project.boardFile), pcb)
    assert.equal(read(board), pcb)
    assert.equal(read(schematic), sch)
    const baseline = fs.readdirSync(dir).sort()
    assert.equal((await post({}, false)).ok, false)
    for (const invalid of [
      { direction: 'renameNets' }, { refs: [] }, { refs: ['R1', 'R1'] }, { refs: ['J1'] }, { refs: ['#PWR01'] },
      { preview: null }, { boardRevision: 'old' }, { schematicRevision: 'old' }, { path: 'demo-buck.kicad_pcb' },
    ]) assert.equal((await post(invalid)).ok, false)
    for (const invalid of [
      pcb.replace('Resistor_SMD:R_0603', 'Resistor_SMD:R_0805'),
      pcb.replace('(property "Value" "100k"', '(path "/other/b0000000-0000-4000-8000-000000000001") (property "Value" "100k"'),
      pcb.replace('(property "Value" "100k"', '(path "") (property "Value" "100k"'),
      pcb.replace('(property "Value" "100k"', '(path "/foo") (path "/bar") (property "Value" "100k"'),
      pcb.replace('"U1"', '"R1"'),
      pcb.replace('"100k"', '""'),
      pcb.replace('"100k"', '"${VALUE}"'),
      pcb.replace('"100k"', value),
      pcb.replace('(property "Value" "100k"', '(property "Value" "dup") (property "Value" "100k"'),
    ]) {
      fs.writeFileSync(board, invalid)
      assert.equal((await post({})).ok, false)
      assert.equal((await post(versions())).ok, false)
    }
    fs.writeFileSync(board, pcb)
    fs.writeFileSync(schematic, sch + '\n')
    assert.match((await post({})).error, /源文件已变化/)
    fs.writeFileSync(schematic, sch.replace('(label "VOUT"', '(label "VIN"'))
    const split = await post({ ...versions(), preview: true })
    assert.equal(split.report.pins.filter((r) => r.issue === '同一导线分属多个 PCB 网络').length, 2)
    fs.writeFileSync(schematic, sch.replace('(label "VOUT"', '(label "GND" (at 120 70 0)) (label "VOUT"'))
    assert.equal((await post({ ...versions(), preview: true })).report.checked, 1)
    fs.writeFileSync(schematic, sch)
    fs.writeFileSync(path.join(dir, 'child.kicad_sch'), sch)
    assert.equal((await post({})).ok, false)
    fs.unlinkSync(path.join(dir, 'child.kicad_sch'))
    assert.deepEqual(fs.readdirSync(dir).sort(), baseline)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
