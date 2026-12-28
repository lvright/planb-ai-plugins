import assert from 'node:assert/strict'
import { classifyComponent, identifyComponent, checkComponentPackages } from '../../host/package-identity.js'
import { footprintFromPackage } from '../../host/parts.js'
import { auditPartEvidence, footprintMatches } from '../../host/part-evidence.js'
import { specToTscircuitCode } from '../../host/tscircuit.js'
import { checkPcb } from '../../host/pcb-checks.js'

function pads(count, through = false, ref = 'U1') {
  return Array.from({ length: count }, (_, i) => ({ t: 'pad', ref, pin: String(i + 1), through, x: i, y: 1, z: 1 }))
}

export function verifyPackageIdentityCases() {
  for (const [ref, libId, count, through, expected] of [
    ['U1', 'tscircuit:USBLC6-2SC6_ESD', 6, false, 'ic'],
    ['U1', 'tscircuit:FT232RNL_USB-UART', 32, false, 'ic'],
    ['U1', 'tscircuit:TUSB8041_USB3_Hub', 64, false, 'ic'],
    ['U1', 'tscircuit:LED_DRIVER', 16, false, 'ic'],
    ['U1', 'LED:driver_QFN-24-1EP', 25, false, 'qfn'],
    ['U2', 'Package_BGA:FBGA-96_9x14mm', 96, false, 'bga'],
    ['U2', 'planb:bga1156', 1156, false, 'bga'],
    ['U2', 'Package_DIP:DIP-8_W7.62mm', 8, true, 'dip'],
    ['Q1', 'package:SOT-23-5', 5, false, 'ic'],
    ['J1', 'Connector_PinSocket_2.54mm:PinSocket_2x03_P2.54mm', 6, true, 'pinsocket'],
    ['J1', 'Connector_PinHeader_2.54mm:PinHeader_1x01_P2.54mm', 1, true, 'pinheader'],
    ['J1', 'tscircuit:TEST_HEADER20', 20, true, 'pinheader'],
    ['J1', 'Connector_USB:USB_C_Receptacle_16P', 16, false, 'usb'],
    ['J2', 'Connector_Coaxial:SMA_Jack', 5, true, 'connector'],
    ['J2', 'TerminalBlock:TerminalBlock_1x02_P3.5mm', 2, true, 'terminal'],
    ['R1', 'Resistor_THT:R_Axial_DIN0207', 2, true, 'axial'],
    ['C1', 'Capacitor_THT:C_Radial', 2, true, 'radial'],
    ['C1', 'Capacitor_SMD:CP_Elec_6.3x7.7', 2, false, 'electrolytic'],
    ['C1', 'Capacitor_SMD:CP_Tantalum_Case-A', 2, false, 'tantalum'],
    ['D1', 'LED_THT:LED_D5.0mm', 2, true, 'led-tht'],
    ['LED1', 'tscircuit:led_diode0603_color_blue', 2, false, 'led'],
    ['D1', 'Diode_SMD:D_SOD-123', 2, false, 'diode'],
    ['R1', 'tscircuit:resistor_res0603', 2, false, 'resistor'],
    ['U1', 'tscircuit:TEST_POINT_platedhole', 1, true, 'testpoint'],
    ['H1', 'MountingHole:MountingHole_2.2mm', 1, true, 'mounting'],
    ['M1', 'custom:unknown', 1, false, 'unknown'],
  ]) {
    const fp = { ref, libId }
    const contacts = pads(count, through, ref)
    assert.equal(classifyComponent(fp, contacts), expected, libId)
    assert.deepEqual(identifyComponent(fp, contacts).issues, [], libId)
  }

  const usb = { ref: 'J1', libId: 'tscircuit:connector', value: 'J1' }
  const nets = ['VBUS_2', 'GND', 'J1_DM1', 'J1_DP1', 'J1_DM2', 'J1_DP2', '/J1_CC1', 'J1_CC2']
  const contacts = pads(nets.length, false, usb.ref).map((pad, i) => ({ ...pad, net: nets[i] }))
  assert.equal(identifyComponent(usb, contacts).kind, 'usb')
  assert.equal(identifyComponent(usb, contacts).confidence, 'inferred')
  assert.equal(identifyComponent(usb, contacts.slice(0, 7)).kind, 'connector')
  assert.equal(identifyComponent({ ...usb, libId: 'JST:Connector_JST_PH' }, contacts).kind, 'connector')
  const board = { footprints: [usb], items: contacts }
  assert.deepEqual(checkComponentPackages(board), [])
  contacts[7].net = contacts[6].net
  assert.equal(identifyComponent(usb, contacts).kind, 'usb')
  const warning = checkComponentPackages(board)
  assert.equal(warning.length, 1)
  assert.equal(warning[0].level, 'warn')
  assert.match(warning[0].detail, /7、8 脚共用/)
  contacts[7].pin = contacts[6].pin
  assert.deepEqual(checkComponentPackages(board), [])

  const mcu = { ref: 'U1', libId: 'tscircuit:CH32V003F4P6', value: 'CH32V003F4P6' }
  const dual = (n, pitch, same = false) => pads(n).map((p, i) => ({
    ...p, x: i < n / 2 ? -2 : 2, y: (i < n / 2 ? i : same ? i - n / 2 : n - i - 1) * pitch,
  }))
  assert.match(identifyComponent(mcu, dual(20, 0.5)).issues.join(), /脚距/)
  assert.deepEqual(identifyComponent(mcu, dual(20, 0.65)).issues, [])
  const ina = { ref: 'U2', libId: 'tscircuit:INA226', value: 'INA226' }
  assert.match(identifyComponent(ina, dual(10, 0.5, true)).issues.join(), /同向/)
  assert.deepEqual(identifyComponent(ina, dual(10, 0.5).map(p => ({ ...p, x: p.y, y: p.x }))).issues, [])
  const truncated = pads(11).concat({ ...pads(1)[0], plated: false, through: true })
  assert.equal(identifyComponent(mcu, truncated).issues.length, 1)
  assert.equal(identifyComponent(mcu, pads(20)).issues.length, 0)
  const pcb = { footprints: [mcu], items: truncated }
  assert.equal(checkPcb({ board: {}, pcb }).items.find((item) => item.rule === 'package-conflict')?.level, 'error')
  assert.deepEqual(checkComponentPackages({ ...pcb, footprints: [{ ...mcu, dnp: true }] }), [])
  assert.equal(identifyComponent({ ref: 'U2', mpn: 'TJA1050T,118', libId: 'Package_SO:SO-8' }, pads(8)).issues.length, 0)
  assert.equal(identifyComponent({ ref: 'U2', value: 'TJA1050', libId: 'Package_SO:TSSOP-8' }, pads(8)).issues.length, 1)
  assert.equal(identifyComponent({ ref: 'U3', value: 'AMS1117-5.0', libId: 'SOT-223' }, [...pads(3), { pin: '2' }]).issues.length, 0)
  assert.equal(identifyComponent({ ref: 'U4', libId: 'QFN-24-1EP' }, [...pads(24), { pin: '24' }]).issues.length, 0)
  assert.equal(identifyComponent({ ref: 'U4', libId: 'QFN-24-1EP' }, pads(8)).issues.length, 1)
  assert.equal(identifyComponent({ ref: 'J4', libId: 'PinHeader_2x10' }, pads(10)).issues.length, 1)
  assert.equal(footprintFromPackage('SOT-23-5'), 'sot23_5')
  assert.equal(footprintFromPackage('SOT-23-6'), 'sot23_6')
  assert.equal(footprintFromPackage('SOT-223'), 'sot223')
  assert.equal(footprintFromPackage('TSSOP-8'), 'tssop8')
  assert.equal(footprintFromPackage('', 'LED'), null)
  assert.equal(footprintMatches('sot23', 'SOT-23-5'), false)
  assert.equal(footprintMatches('soic8', 'TSSOP-8'), false)
  assert.equal(footprintMatches('sot23_5', 'SOT-23-5'), true)
  assert.equal(footprintMatches('Resistor_SMD:R_0603_1608Metric', '0603'), true)
  const mismatch = { name: 'U3', type: 'chip', footprint: 'sot23', lcscId: 'C123456789',
    lcscEvidence: { lcsc: 'C123456789', model: 'U3', package: 'SOT-23-5' } }
  assert.equal(auditPartEvidence({ components: [mismatch] }).ok, false)
  const build = (part) => specToTscircuitCode({ components: [part] })
  assert.throws(() => build({ name: 'U3', type: 'chip', footprint: 'soic8', value: 'AMS1117-5.0' }), /SOT-223/)
  assert.throws(() => build({ name: 'J1', type: 'terminal' }), /接线端子规格/)
  assert.throws(() => build({ name: 'J1', type: 'usb', value: 'USB-A' }), /接口标准/)
  assert.throws(() => build({ name: 'R1', type: 'resistor', footprint: 'pinrow4' }), /封装不符/)
}
