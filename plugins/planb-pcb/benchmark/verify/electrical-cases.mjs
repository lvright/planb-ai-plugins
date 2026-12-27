import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { dcDrop, testNetworks } from '../../client/electrical.js'
import { parseEngineeringValue, pdnSweep, pdnCapacitors, pdnCsv } from '../../client/pdn.js'
import { buildSpiceNetlist, ngspiceInfo, parseSiValue, parseSubckts, runSimulation, simulationInfo } from '../../host/simulation.js'

const net = 'VIN'
const options = { net, from: 0, to: 1, currentA: 2, tempC: 20, limitMv: 12 }
const line = (x1, y1, x2, y2, layer = 'F.Cu') => ({ t: 'line', net, layer, x1, y1, x2, y2, width: 1 })
const pad = (x, y, layer = 'F.Cu') => ({ t: 'pad', net, layer, x, y, ref: 'TP' + x, pin: '1', shape: 'circle', w: 1, h: 1 })
const copper = (name) => ({ type: 'copper', name, thicknessMm: 0.035 })
const dielectric = (thicknessMm) => ({ type: 'dielectric', thicknessMm })
const board = (items) => ({
  pcb: { items },
  board: { stackup: [copper('F.Cu'), dielectric(1.53), copper('B.Cu')] },
  checks: { items: [], coverage: { complete: true } },
})
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' 应接近 ' + expected)
const resistor = (name) => [
  { type: 'source_component', source_component_id: name, name, ftype: 'simple_resistor', resistance: 1000 },
  ...[1, 2].map((id) => ({ type: 'source_port', source_port_id: name + id, name: 'pin' + id, source_component_id: name, pin_number: id })),
]

function verifySpice() {
  const circuit = [...resistor('R1'), ...resistor('R2'), { type: 'source_trace', connected_source_port_ids: ['R12', 'R21'] }]
  const source = { name: 'V1', kind: 'dc', positive: 'R1.1', negative: 'R2.2', dc: 4, ac: 1 }
  const sources = [source]
  const built = buildSpiceNetlist(circuit, { sources, analysis: 'dc', dc: { start: 1, stop: 3, step: 0.5 } })
  assert.equal(built.unsupported.length, 0)
  assert.match(built.netlist, /^dc V1 1 3 0.5$/m)
  assert.equal(built.nodes.length, 3)
  assert.equal(circuit[1].groupKey, undefined)
  assert.equal(parseSiValue('1MΩ'), 1e6)
  assert.equal(parseSiValue('1mΩ'), 0.001)
  assert.deepEqual(parseSubckts('.subckt REG A B C params: R=5k')[0].pins, ['A', 'B', 'C'])
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-electrical-'))
  try {
    assert.equal(simulationInfo(dir).hasCircuit, false)
    fs.writeFileSync(path.join(dir, 'circuit.json'), JSON.stringify(circuit))
    assert.throws(() => runSimulation(dir), /填写/)
    assert.throws(() => runSimulation(dir, { sources: [{ ...source, positive: 'U99.3' }] }), /无效激励/)
    assert.throws(() => runSimulation(dir, { sources: [{ ...source, positive: 'R1.2', negative: 'R2.1' }] }), /无效激励/)
    assert.throws(() => runSimulation(dir, { sources: [{ ...source, dc: '', ac: 0 }] }), /指定/)
    assert.throws(() => runSimulation(dir, { sources: [source, source] }), /重复/)
    assert.throws(() => runSimulation(dir, { analysis: 'ac', sources: [{ ...source, ac: 0 }] }), /交流激励/)
    assert.ok(!fs.existsSync(path.join(dir, 'sim')))
    if (!ngspiceInfo().available) return
    const result = runSimulation(dir, { sources, analysis: 'op' })
    const middle = result.nodes.find((entry) => entry.ports.includes('R1.pin2')).node
    near(result.plot.traces.find((trace) => trace.name === 'v(' + middle.toLowerCase() + ')').values[0], 2)
    const sweep = runSimulation(dir, { sources, analysis: 'dc', dc: { start: 1, stop: 3, step: 0.5 } })
    assert.deepEqual(sweep.plot.x, [1, 1.5, 2, 2.5, 3])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

export function verifyElectrical() {
  const a = pad(0, 0), b = pad(10, 0), trace = line(0, 0, 10, 0)
  const simple = board([a, b, trace])
  const pdnModel = board([
    a, b, trace,
    pad(5, 1), { t: 'pad', net: 'GND', layer: 'F.Cu', x: 5, y: 2, ref: 'C1', pin: '2', shape: 'rect', w: 1, h: 1 },
    { t: 'line', net, layer: 'F.Cu', x1: 5, y1: 0, x2: 5, y2: 1, width: 1 },
  ])
  pdnModel.pcb.items[3] = { ...pdnModel.pcb.items[3], ref: 'C1', pin: '1' }
  pdnModel.pcb.footprints = [{ ref: 'C1', value: '100nF' }]
  pdnModel.bom = { rows: [{ refs: ['C1'], value: '100nF' }] }
  near(pdnCapacitors(pdnModel, net)[0].farad, 100e-9)
  near(parseEngineeringValue(100, 'nF'), 100e-9)
  near(parseEngineeringValue('1MEGΩ'), 1e6)
  near(parseEngineeringValue('1mΩ'), 1e-3)
  const pdn = pdnSweep(pdnModel, { net, currentA: 2, rippleMv: 50, tempC: 20, esrOhm: 0.01, eslNh: 0.5, pathLNh: 1, fStart: 10, fStop: 1e6, points: 24 })
  assert.equal(pdn.ok, true, pdn.message)
  assert.equal(pdn.caps.length, 1)
  assert.equal(pdn.rows.length, 24)
  assert.match(pdnCsv(pdn), /频率（Hz）/)
  assert.equal(pdnSweep(pdnModel, { net, currentA: 2, rippleMv: 50, tempC: 20, esrOhm: 0.01, eslNh: 0.5, fStart: 10, fStop: 1e6, points: 24 }).ok, true)
  const noReturn = structuredClone(pdnModel)
  noReturn.pcb.items[4] = { ...noReturn.pcb.items[4], net: 'NC' }
  assert.match(pdnSweep(noReturn, { net, currentA: 2, rippleMv: 50, tempC: 20, esrOhm: 0.01, eslNh: 0.5, platingUm: 20, fStart: 10, fStop: 1e6, points: 24 }).message, /回流网络/)
  assert.equal(testNetworks(simple)[0].pads.length, 2)
  const series = dcDrop(simple, options)
  const r = 17.24 * 10 / 35
  near(series.resistanceMohm, r)
  near(series.dropMv, 2 * r)
  near(series.lossMw, 4 * r)
  assert.equal(series.withinLimit, true)
  assert.equal(dcDrop(simple, { ...options, limitMv: 9 }).withinLimit, false)
  near(dcDrop(simple, { ...options, tempC: 120, copperUm: 70 }).resistanceMohm, 1.393 * r / 2)
  const rect = { ...a, shape: 'rect' }
  near(dcDrop(board([rect, b, trace]), options).resistanceMohm, r)
  near(dcDrop(board([rect, b, line(10, 0, 0, 0)]), options).resistanceMohm, r)
  const branch = board([a, b, trace, line(5, 0, 5, 5), pad(5, 5)])
  near(dcDrop(branch, options).resistanceMohm, r)
  near(dcDrop(branch, { ...options, to: 4 }).resistanceMohm, r)
  const parallel = board([a, b, trace, line(0, 0, 0, 5), line(0, 5, 10, 5), line(10, 5, 10, 0)])
  near(dcDrop(parallel, options).resistanceMohm, r * 2 / 3)

  const via = { t: 'via', x: 5, y: 0, net, layers: ['F.Cu', 'B.Cu'], size: 0.8, drill: 0.4 }
  const multi = board([a, pad(10, 0, 'B.Cu'), via, line(0, 0, 5, 0), line(5, 0, 10, 0, 'B.Cu')])
  assert.match(dcDrop(multi, options).message, /孔壁/)
  const viaTest = { ...options, platingUm: 20 }
  near(dcDrop(multi, viaTest).resistanceMohm, r + 17.24 * 1.565 / (Math.PI * 0.42 * 20))
  multi.board.stackup.splice(1, 1, dielectric(0.3), copper('In1.Cu'), dielectric(1.195))
  via.layers[1] = 'In1.Cu'
  assert.match(dcDrop(multi, viaTest).message, /未连通/)
  multi.pcb.items[1].layer = multi.pcb.items[4].layer = 'In1.Cu'
  near(dcDrop(multi, viaTest).resistanceMohm, r + 17.24 * 0.335 / (Math.PI * 0.42 * 20))

  for (const invalid of [{ to: 0 }, { to: 5 }, { currentA: NaN }, { tempC: -300 }, { limitMv: 0 }, { copperUm: 0 }]) {
    assert.equal(dcDrop(simple, { ...options, ...invalid }).ok, false)
  }
  assert.match(dcDrop(board([a, b]), options).message, /未连通/)
  assert.match(dcDrop(board([a, b, trace, { t: 'zone', net }]), options).message, /铺铜/)
  assert.match(dcDrop(board([a, b, trace, trace]), options).message, /重叠/)
  assert.match(dcDrop(board([a, b, { ...trace, width: 0 }]), options).message, /线宽/)
  simple.checks.items.push({ rule: 'copper-short', location: { net: 'GND' }, itemIndices: [20, 2] })
  assert.match(dcDrop(simple, options).message, /短路/)
  simple.checks.coverage.truncated = true
  assert.match(dcDrop(simple, options).message, /覆盖不完整/)
  verifySpice()
}
