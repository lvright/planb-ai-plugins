import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { matchLibraryModel } from '../../host/assembly-library.js'

const root = process.platform === 'darwin' ? '/Applications/KiCad/KiCad.app/Contents/SharedSupport'
  : process.platform === 'win32' ? 'C:/Program Files/KiCad/10.0/share/kicad' : '/usr/share/kicad'
const dirs = { footprintDir: path.join(root, 'footprints'), modelDir: path.join(root, '3dmodels') }

function localPads(pin, positions) {
  return positions.map(([x, y, w, h, through = false]) => ({
    t: 'pad', pin: String(pin++), x, y, w, h, angle: 0, through, drill: through ? 1 : 0,
  }))
}

export function verifyAssemblyLibraryCases() {
  if (!fs.existsSync(dirs.footprintDir) || !fs.existsSync(dirs.modelDir)) {
    console.log('  - KiCad 标准封装库未安装，跳过实体库匹配回归')
    return
  }
  const smd = { ref: 'R1', libId: 'tscircuit:resistor_res0603', value: '10k', x: 10, y: 10, angle: 0, layer: 'F.Cu' }
  const resistor = matchLibraryModel(smd, localPads(1, [[9.175, 10, 0.8, 0.95], [10.825, 10, 0.8, 0.95]]), dirs)
  assert.deepEqual(resistor?.path, 'Resistor_SMD.3dshapes/R_0603_1608Metric.step')
  assert.deepEqual(resistor?.offset, [0, 0, 0])
  assert.deepEqual(resistor?.rotate, [0, 0, 0])
  const standard = matchLibraryModel({ ...smd, libId: 'Resistor_SMD:R_0603_1608Metric' },
    localPads(1, [[9.175, 10, 0.8, 0.95], [10.825, 10, 0.8, 0.95]]), dirs)
  assert.deepEqual(standard?.path, resistor?.path)

  const led = matchLibraryModel({ ...smd, ref: 'D1', libId: 'tscircuit:led_diode0603_color_blue' },
    localPads(1, [[9.2125, 10, 0.875, 0.95], [10.7875, 10, 0.875, 0.95]]), dirs)
  assert.deepEqual(led?.path, 'LED_SMD.3dshapes/LED_0603_1608Metric.step')
  assert.deepEqual(led?.rotate, [0, 0, -180])

  const header = matchLibraryModel({ ref: 'J1', libId: 'tscircuit:pin_header_pinrow3', x: 10, y: 10, angle: 0, layer: 'F.Cu' },
    localPads(1, [[10, 10, 1.7, 1.7, true], [10, 12.54, 1.7, 1.7, true], [10, 15.08, 1.7, 1.7, true]]), dirs)
  assert.deepEqual(header?.path, 'Connector_PinHeader_2.54mm.3dshapes/PinHeader_1x03_P2.54mm_Vertical.step')
  assert.deepEqual(header?.offset, [0, 0, 0])

  const back = matchLibraryModel({ ...smd, ref: 'R2', layer: 'B.Cu' },
    localPads(1, [[9.175, 10, 0.8, 0.95], [10.825, 10, 0.8, 0.95]]), dirs)
  assert.deepEqual(back?.path, 'Resistor_SMD.3dshapes/R_0603_1608Metric.step')
  assert.ok(back?.rotate.every(Number.isFinite))

  assert.equal(matchLibraryModel({ ...smd, ref: 'R3', libId: 'Resistor_SMD:../../evil' },
    localPads(1, [[9.175, 10, 0.8, 0.95], [10.825, 10, 0.8, 0.95]]), dirs), null)
  assert.equal(matchLibraryModel({ ...smd, ref: 'R4', dnp: true },
    localPads(1, [[9.175, 10, 0.8, 0.95], [10.825, 10, 0.8, 0.95]]), dirs), null)
  assert.equal(matchLibraryModel({ ...smd, ref: 'R5', layer: 'Dwgs.User' },
    localPads(1, [[9.175, 10, 0.8, 0.95], [10.825, 10, 0.8, 0.95]]), dirs), null)
  assert.equal(matchLibraryModel({ ...smd, ref: 'R6' },
    localPads(1, [[9.1, 10, 0.8, 0.95], [10.9, 10, 0.8, 0.95]]), dirs), null)
}
