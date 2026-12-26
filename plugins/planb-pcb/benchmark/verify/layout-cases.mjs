import assert from 'node:assert/strict'
import { planCircuitLayout, specToTscircuitCode } from '../../host/tscircuit.js'
import { ensureCopperLayers, stackupFor } from '../../host/layer-stackup.js'

function placement(spec) {
  const code = specToTscircuitCode(spec)
  assert.equal(code, specToTscircuitCode(spec))
  const points = new Map()
  for (const [, name, x, y] of code.matchAll(/name="(\w+)".*?pcbX=\{([\d.-]+)\} pcbY=\{([\d.-]+)\}/g)) {
    points.set(name, { x: Number(x), y: Number(y) })
  }
  assert.equal(points.size, spec.components.length)
  const boxes = []
  for (const part of spec.components) {
    const { x, y } = points.get(part.name)
    const [w, h] = part.footprint === '0603' ? [2.8, 1.96] : part.footprint === '1206' ? [4.4, 3.08] : [12, 12]
    if (part.pcbX !== undefined) assert.equal(x, part.pcbX)
    if (part.pcbY !== undefined) assert.equal(y, part.pcbY)
    assert.ok(Math.abs(x) + w / 2 <= spec.board.width / 2 && Math.abs(y) + h / 2 <= spec.board.height / 2)
    for (const box of boxes) {
      assert.ok(Math.abs(x - box.x) >= (w + box.w) / 2 + 0.8999 ||
        Math.abs(y - box.y) >= (h + box.h) / 2 + 0.8999, part.name + ' 与 ' + box.ref + ' 位置冲突')
    }
    boxes.push({ ref: part.name, x, y, w, h })
  }
  return spec.connections.reduce((sum, { from, to }) => {
    const a = points.get(from.split('.')[0]), b = points.get(to.split('.')[0])
    return sum + Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
  }, 0)
}

export function verifyLayout() {
  const spec = {
    board: { width: 90, height: 60, layers: 4 },
    components: [
      { name: 'J1', type: 'connector', standard: 'usb_c', pins: ['VCC', 'GND'], pcbX: -34, pcbY: 0 },
      { name: 'U1', type: 'chip', footprint: 'soic16', pins: ['GND', 'VCC'] },
      ...Array.from({ length: 10 }, (_, i) => ({ name: 'R' + (i + 1), type: 'resistor', footprint: i % 3 ? '0603' : '1206', value: '1k' })),
    ],
    connections: [
      { from: 'J1.pin1', to: 'U1.pin1' },
      ...Array.from({ length: 10 }, (_, i) => ({ from: 'U1.pin2', to: 'R' + (i + 1) + '.pin1' })),
    ],
  }
  // 相同输入在此前最大封装等距网格的器件中心曼哈顿距离总计 546 mm。
  const distance = placement(spec)
  assert.ok(distance < 546 * 0.5)
  assert.ok(placement({ ...spec, compactLayout: true }) < 546 * 0.5)
  const partial = structuredClone(spec)
  partial.components[3].pcbX = -11
  partial.components[4].pcbY = 4.5
  placement(partial)
  const free = structuredClone(spec)
  delete free.components[0].pcbX
  delete free.components[0].pcbY
  placement(free)
  assert.throws(() => placement({ ...spec, board: { width: 10, height: 10 } }), /布局空间/)
  const constrained = { board: { width: 28 }, components: [
    { name: 'J3', type: 'pinheader', value: 6, rotation: 90, pcbX: -11 },
    { name: 'C3', type: 'capacitor', value: '1uF' },
  ], connections: [{ from: 'J3.3', to: 'C3.1' }] }
  const constrainedCode = specToTscircuitCode(constrained, { connectorReworkClearanceMm: 4 })
  const [, boardHeight] = /width="28mm" height="([\d.]+)mm"/.exec(constrainedCode)
  assert.ok(Number(boardHeight) >= 19.24, '旋转排针的纵向尺寸及边距参与板高估算')
  assert.match(constrainedCode, /pcbX=\{-11\} pcbY=\{[\d.-]+\} pcbRotation=\{90\}/)
  const [, capX] = /name="C3".*?pcbX=\{([\d.-]+)\}/.exec(constrainedCode)
  assert.ok(Number(capX) + 11 - 1.5 - 1.4 >= 4, '按装配规则预留返修空间')
  assert.throws(() => specToTscircuitCode({ ...constrained, board: { height: 0 } }), /正数/)
  const mixedPins = {
    components: [
      { name: 'U1', type: 'chip', footprint: 'soic8', pins: ['VDD', 'GND', 'EN'] },
      { name: 'C1', type: 'capacitor', value: '1uF', footprint: '0603' },
      { name: 'J1', type: 'pinheader', value: 2 },
    ],
    connections: [{ from: 'U1.VDD', to: 'J1.1' }, { from: 'U1.pin1', to: 'C1.1' }],
  }
  assert.equal(specToTscircuitCode(mixedPins).match(/trace name="VDD"/g)?.length, 2)
  assert.throws(() => specToTscircuitCode({ ...mixedPins, connections: [{ from: 'U1.pin1', to: 'U1.VDD' }] }), /同一个引脚/)
  const aliasCode = specToTscircuitCode({
    board: { width: 60, height: 40, layers: 2 },
    components: [
      { name: 'J1', type: 'pinheader', value: '4', footprint: 'pinrow4', pins: ['VCC', 'GND', 'SDA', 'SCL'] },
      { name: 'U1', type: 'chip', value: 'MCP', footprint: 'soic8', pins: ['VCC', 'GND', 'SDA'] },
    ],
    connections: [
      { from: 'J1.VCC', to: 'U1.VCC' },
      { from: 'J1.SDA', to: 'U1.SDA' },
      { from: 'J1.2', to: 'U1.GND' },
    ],
  })
  assert.match(aliasCode, /<trace name="[^"]+" from="\.J1 > \.pin1" to="\.U1 > \.VCC"(?: thickness=\{[\d.]+\})? \/>/)
  assert.match(aliasCode, /<trace name="[^"]+" from="\.J1 > \.pin3" to="\.U1 > \.SDA"(?: thickness=\{[\d.]+\})? \/>/)
  assert.match(aliasCode, /<trace name="[^"]+" from="\.J1 > \.pin2" to="\.U1 > \.GND"(?: thickness=\{[\d.]+\})? \/>/)
  const powerCode = specToTscircuitCode({
    board: { width: 70, height: 50, layers: 2 },
    components: [
      { name: 'J1', type: 'connector', standard: 'usb_c', pins: ['VBUS', 'GND', 'CC1', 'CC2'] },
      { name: 'U1', type: 'chip', value: 'ESP32-S3-MINI-1', footprint: 'soic8', pins: ['3V3', 'GND', 'TX', 'RX'] },
      { name: 'C1', type: 'capacitor', value: '1uF', footprint: '0603' },
    ],
    connections: [
      { from: 'J1.VBUS', to: 'U1.3V3' },
      { from: 'J1.GND', to: 'U1.GND' },
      { from: 'U1.TX', to: 'C1.pin1' },
    ],
  })
  assert.match(powerCode, /<keepout shape="rect"/, '射频模组应生成顶层禁布区')
  assert.match(powerCode, /thickness=\{0\.8\}/, 'VBUS 应按 0.8 mm 布线')
  assert.match(powerCode, /minViaEdgeToPadEdgeClearance=\{0\.3\}/, '过孔到焊盘应使用 0.3 mm 约束')
  assert.match(powerCode, /defaultViaTenting="both_sides"/, '生成时应默认过孔盖油')
  const rfCode = specToTscircuitCode({
    board: { width: 60, height: 40, layers: 4 },
    components: [
      { name: 'U1', type: 'chip', manufacturerPartNumber: 'ESP32-S3-MINI-1-N8', footprint: 'ESP32-S3-MINI-1-N8', pins: ['EN', '3V3', 'GND'] },
      { name: 'J1', type: 'connector', standard: 'usb_c', pins: ['VBUS', 'GND'] },
      { name: 'R1', type: 'resistor', value: '10k', footprint: '0402' },
      { name: 'C5', type: 'capacitor', value: '1uF', footprint: '0402' },
      { name: 'U2', type: 'chip', value: 'AMS1117-3.3', footprint: 'SOT-223', pins: ['GND', 'VOUT', 'VIN'] },
    ],
    connections: [
      { from: 'U1.EN', to: 'R1.pin1' }, { from: 'R1.pin2', to: 'U1.GND' },
      { from: 'C5.pin1', to: 'U1.EN' }, { from: 'C5.pin2', to: 'U1.GND' },
      { from: 'J1.VBUS', to: 'U2.VIN' }, { from: 'U2.VOUT', to: 'U1.3V3' },
      { from: 'J1.GND', to: 'U2.GND' }, { from: 'U2.GND', to: 'U1.GND' },
    ],
  })
  const rfPoints = new Map()
  for (const [, name, x, y] of rfCode.matchAll(/name="(\w+)".*?pcbX=\{([\d.-]+)\} pcbY=\{([\d.-]+)\}/g)) rfPoints.set(name, { x: Number(x), y: Number(y) })
  const rfU1 = rfPoints.get('U1'), rfC5 = rfPoints.get('C5')
  assert.ok(Math.abs(rfU1.y) + 10.25 <= 20 && 20 - 10.25 - Math.abs(rfU1.y) <= 4.1, '射频模组应按真实 15.4×20.5 mm 本体靠板边摆放')
  assert.ok(Math.hypot(rfC5.x - rfU1.x, rfC5.y - rfU1.y) < 20, '地网络不应把 EN 去耦电容拉到远端')
  const layer12Code = specToTscircuitCode({
    board: { width: 60, height: 40, layers: 12 },
    components: [
      { name: 'R1', type: 'resistor', value: '10k', footprint: '0603' },
      { name: 'R2', type: 'resistor', value: '10k', footprint: '0603' },
    ],
    connections: [{ from: 'R1.pin1', to: 'R2.pin1' }],
  })
  assert.match(layer12Code, /layers=\{10\}/, '超过 10 层先按 tscircuit 支持的 10 层生成，随后扩展层表')
  assert.equal(stackupFor(12).length, 12, '12 层堆叠应含 12 个铜层')
  const expanded = ensureCopperLayers('(kicad_pcb (layers (0 "F.Cu" signal) (31 "B.Cu" signal)))', 12)
  assert.equal((expanded.text.match(/In\d+\.Cu/g) || []).length, 10, '扩展层表应加入 10 个内层')
  assert.ok(expanded.added.includes('In10.Cu'))
  return Math.round(distance * 100) / 100
}


export async function verifyPadAwareLayout() {
  const spec = {
    board: { width: 62, height: 34, layers: 2 },
    components: [
      { name: 'J1', type: 'pinheader', value: 4, footprint: 'pinrow4', pins: ['VDD', 'GND', 'EN', 'OUT'], pcbX: -22, pcbY: 0 },
      { name: 'U1', type: 'chip', footprint: 'soic8', pins: ['VDD', 'GND', 'EN', 'NC4', 'NC5', 'NC6', 'OUT', 'NC8'], pcbX: 14, pcbY: 0 },
      ...[1, 2].map((i) => ({ name: 'C' + i, type: 'capacitor', footprint: '0603', value: '100nF' })),
      ...Array.from({ length: 6 }, (_, i) => ({ name: 'R' + (i + 1), type: 'resistor', footprint: '0603', value: '1k' })),
    ],
    connections: [
      ...['VDD', 'GND', 'EN', 'OUT'].map((pin) => ({ from: 'U1.' + pin, to: 'J1.' + pin })),
      { from: 'C1.pin1', to: 'J1.pin1' }, { from: 'C1.pin2', to: 'J1.pin2' },
      { from: 'C2.pin1', to: 'J1.EN' }, { from: 'C2.pin2', to: 'J1.GND' },
      ...Array.from({ length: 6 }, (_, i) => ({ from: 'R' + (i + 1) + '.pin1', to: 'U1.OUT' })),
    ],
  }
  const { board, code } = await planCircuitLayout(spec)
  assert.deepEqual(board, spec.board)
  const distances = []
  // 引擎内置 SOIC8 和 0603 封装的焊盘中心，原布局误将两颗电容放在排针旁，距离均超过 35 mm。
  for (const [, ref, x, y] of code.matchAll(/name="(C[12])".*?pcbX=\{([\d.-]+)\} pcbY=\{([\d.-]+)\}/g)) {
    const distance = Math.hypot(Number(x) - 0.825 - (14 - 2.15), Number(y) - (ref === 'C1' ? 1.905 : -0.635))
    assert.ok(distance < 5, ref + ' 应靠近目标引脚，实测 ' + distance + ' mm')
    distances.push(Number(distance.toFixed(3)))
  }
  assert.equal(distances.length, 2)
  const auto = await planCircuitLayout({
    ...spec, board: { layers: 4 }, components: spec.components.map(({ pcbX, pcbY, ...part }) => part),
  })
  assert.equal(auto.board.layers, 4)
  assert.ok(auto.board.width * auto.board.height < 700, '无机械约束时按封装与走线需求定板框')
  return { distances, board: auto.board }
}
