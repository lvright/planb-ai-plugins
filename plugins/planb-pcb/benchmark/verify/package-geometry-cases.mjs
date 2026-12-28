import assert from 'node:assert/strict'
import * as THREE from 'three'
import { TOP, BOTTOM, circleLoop, flatShapeGeometry, roundedRectLoop } from '../../client/render/pcb3d-geometry.js'
import { buildFootprintComponent, createComponentMaterials } from '../../client/render/pcb3d-components.js'

const materials = createComponentMaterials()
const models = []
const bounds = object => new THREE.Box3().setFromObject(object)
const center = object => bounds(object).getCenter(new THREE.Vector3())
const byMaterial = (model, material) => model.children.find(child => child.material === material)
const grid = (nx, nz, dx, dz, w, h, drill = 0) => Array.from({ length: nx * nz }, (_, i) => ({
  pin: String(i + 1), x: (i % nx - (nx - 1) / 2) * dx, z: (Math.floor(i / nx) - (nz - 1) / 2) * dz,
  w, h, drill, through: drill > 0, plated: true,
}))

function build(libId, pads, options = {}) {
  const size = {
    w: Math.max(...pads.map(p => Math.abs(p.x) * 2 + p.w)),
    d: Math.max(...pads.map(p => Math.abs(p.z) * 2 + p.h)),
  }
  const model = buildFootprintComponent({ footprint: { libId, ...options }, size, pads, materials, thickness: 2.4 })
  if (model) {
    assert.ok(model.children.length)
    for (const child of model.children) {
      assert.ok(child.geometry.getAttribute('position').array.every(Number.isFinite), libId)
    }
    models.push(model)
  }
  return model
}

for (const side of [TOP, BOTTOM]) {
  for (const outer of [roundedRectLoop(4, 4, 0), roundedRectLoop(4, 4, 0).reverse()]) {
    for (const hole of [circleLoop(1), circleLoop(1).reverse()]) {
      const geometry = flatShapeGeometry(outer, 1, side, [hole])
      const plate = new THREE.Mesh(geometry, materials.metal)
      const ray = new THREE.Raycaster(new THREE.Vector3(0, side * 0.5, 0), new THREE.Vector3(1, 0, 0))
      assert.ok(ray.intersectObject(plate).some(hit => Math.abs(hit.distance - 1) < 0.01), '正反面的孔壁法线均指向孔内')
      geometry.dispose()
    }
  }
}

const contacts = grid(2, 4, 5.4, 1.27, 1.8, 0.6).reverse().map((p, i) => ({ ...p, pin: String(i + 1) }))
const soic = build('Package_SO:SOIC-8_3.9x4.9mm_P1.27mm', contacts)
const marker = center(byMaterial(soic, materials.pin1))
assert.ok(marker.x > 0 && marker.z > 0, '1 脚标记跟随实际焊盘')
const tin = byMaterial(soic, materials.tin)
assert.ok(bounds(tin).max.y > 0.6 && bounds(tin).min.y < 0.03)
for (const pad of contacts) {
  const ray = new THREE.Raycaster(new THREE.Vector3(pad.x, 3, pad.z), new THREE.Vector3(0, -1, 0))
  assert.ok(ray.intersectObject(tin).length > 0, '鸥翼脚触及每一处焊盘中心')
}
const dip = build('Package_DIP:DIP-8_W7.62mm', grid(2, 4, 7.62, 2.54, 1.6, 1.6, 0.8))
assert.ok(bounds(dip).min.y < -2.4)
const bga = build('Package_BGA:BGA-36_6x6mm_P0.8mm', grid(6, 6, 0.8, 0.8, 0.43, 0.43))
assert.ok(bounds(byMaterial(bga, materials.tin)).max.y > 0.3)
assert.ok(bounds(byMaterial(bga, materials.substrate)).min.y > 0.3)
const pins = grid(3, 1, 2.54, 0, 1.7, 1.7, 1)
const header = build('PinHeader_1x03_P2.54mm_Vertical', pins)
const socket = build('PinSocket_1x03_P2.54mm_Vertical', pins)
assert.ok(bounds(header).min.y < -2.4 && bounds(socket).min.y < -2.4)
assert.ok(bounds(byMaterial(header, materials.gold)).max.y > bounds(byMaterial(header, materials.blackPlastic)).max.y)
assert.ok(bounds(byMaterial(socket, materials.gold)).max.y < bounds(byMaterial(socket, materials.blackPlastic)).max.y)
const unplated = { ...pins[0], x: 28, plated: false }
assert.ok(bounds(build('PinHeader_1x03_P2.54mm_Vertical', [...pins, unplated])).max.x < 4)
assert.equal(build('PinHeader', [unplated]), null)
assert.equal(build('PinHeader', pins, { dnp: true }), null)
const terminal = build('TerminalBlock_1x03_P5.08mm', grid(3, 1, 5.08, 0, 2.2, 2.2, 1.2))
assert.ok(bounds(terminal).max.z < 4 && bounds(terminal).min.z > -4, '螺丝槽不偏离壳体')
const chip = build('Capacitor_SMD:C_0603_1608Metric', grid(2, 1, 1.55, 0, 0.87, 0.95))
assert.ok(Math.abs(bounds(byMaterial(chip, materials.tin)).max.x - 0.8) < 0.01)
const fillet = bounds(byMaterial(chip, materials.solder))
assert.ok(fillet.max.x > 0.8 && fillet.max.x < 1.21 && fillet.max.y > 0.1, '焊角延伸至端帽外且留在焊盘内')
const led = build('tscircuit:led_diode0603_color_blue', grid(2, 1, 1.65, 0, 0.8, 0.95))
assert.ok(byMaterial(led, materials.ledBlue))
assert.ok(Math.abs(bounds(byMaterial(led, materials.tin)).max.x - 0.8) < 0.01)
assert.ok(center(byMaterial(led, materials.stripeDark)).x > 0, 'tscircuit LED 色带在阴极二脚侧')
const standardLed = build('LED_SMD:LED_0603_1608Metric', grid(2, 1, 1.65, 0, 0.8, 0.95))
assert.ok(center(byMaterial(standardLed, materials.stripeDark)).x < 0, '标准 LED 色带在阴极一脚侧')
const generatedDiode = build('tscircuit:diode_sod123', grid(2, 1, 3.2, 0, 1.1, 1.2).reverse())
assert.ok(center(byMaterial(generatedDiode, materials.belt)).x > 0, '生成器二极管色带按脚号朝向二脚')
const angled = build('PinHeader_1x03_P2.54mm_Horizontal', pins)
assert.ok(bounds(angled).max.y < 3 && bounds(angled).max.z > 8)
const key = build('tscircuit:push_button_pushbutton', grid(2, 2, 4.5, 6.5, 1.5, 1.5, 1))
assert.ok(bounds(key).min.y < -2.4 && bounds(key).max.y > 4)
const tabPads = [
  ...grid(1, 3, 0, 2.3, 2, 1.5).map(p => ({ ...p, x: -3.15 })),
  { x: 3.15, z: 0, w: 2, h: 3.8, pin: '4' },
]
const regulator = build('Package_TO_SOT_SMD:SOT-223-3_TabPin2', tabPads, { ref: 'U3', value: 'AMS1117-3.3' })
const regulatorCase = bounds(byMaterial(regulator, materials.epoxy))
assert.ok(Math.abs(regulatorCase.max.x * 2 - 3.5) < 0.1 && Math.abs(regulatorCase.max.z * 2 - 6.5) < 0.1)
const hitsTab = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0))
  .intersectObject(byMaterial(regulator, materials.tin)).length > 0
for (const pad of tabPads) assert.ok(hitsTab(pad.x, pad.z))
assert.ok(hitsTab(3.15, 1.45) && !hitsTab(-3.15, 1.45), '散热片在三脚对侧且宽度独立于信号脚')
const diode = build('Diode_SMD:D_SOD-123', grid(1, 2, 0, 3.2, 1.2, 1.1).map((p, i) => ({ ...p, pin: i ? 'K' : 'A' })))
assert.ok(center(byMaterial(diode, materials.belt)).z > 0)
const cap = build('Capacitor_SMD:CP_Elec_6.3x7.7', grid(2, 1, 6, 0, 3, 1.4))
assert.ok(Math.abs(bounds(byMaterial(cap, materials.sleeveBlack)).max.x - 3.15) < 0.01)
assert.ok(center(byMaterial(cap, materials.belt)).x > 0)
const tht = grid(2, 1, 2.54, 0, 1.6, 1.6, 0.8)
for (const lib of ['LED_THT:LED_D5.0mm', 'Capacitor_THT:C_Radial', 'Resistor_THT:R_Axial']) {
  assert.ok(bounds(build(lib, tht)).min.y < -2.4)
}
for (const sign of [1, -1]) {
  const usb = build('Connector_USB:USB_C_Receptacle', [
    ...grid(12, 1, 0.5, 0, 0.3, 1.1).map(p => ({ ...p, z: -sign * 2.5 })),
    ...grid(2, 2, 8.65, 4.2, 1.2, 1.6, 0.6),
  ])
  const metal = byMaterial(usb, materials.metal)
  assert.ok(center(metal).z * sign > 0.65, '接口朝向贴片排脚对侧')
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 1.5, 9 * sign), new THREE.Vector3(0, 0, -sign))
  assert.equal(ray.intersectObject(metal).length, 0, '金属壳留出插入口')
  const inside = new THREE.Raycaster(new THREE.Vector3(0, 1.5, 2 * sign), new THREE.Vector3(0, -1, 0))
  assert.ok(inside.intersectObject(metal).length, '从插入口可见金属内壁')
}
for (const model of models) for (const child of model.children) child.geometry.dispose()
materials.dispose()
console.log('封装三维几何通过，共 ' + models.length + ' 个器件模型。')
