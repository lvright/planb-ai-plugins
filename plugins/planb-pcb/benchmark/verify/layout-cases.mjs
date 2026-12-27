import assert from 'node:assert/strict'
import { planCircuitLayout, specToTscircuitCode } from '../../host/tscircuit.js'
import { measureLayout, planPlacement } from '../../host/layout-planner.js'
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

// 固定显示窗，左右接口和八路串阻。只回归布局，不能把此网络样本当作可投板电路。
function verifyPanelLayout() {
  const grid = (n, pitch, side) => Array.from({ length: n * 2 }, (_, i) => {
    const y = (n / 2 - 0.5 - i % n) * pitch
    return i < n ? [-side, y] : [side, -y]
  })
  const part = (name, w, h, pads = [], extra = {}) => {
    const edge = name.startsWith('J')
    const type = name.startsWith('R') ? 'resistor' : name.startsWith('C') ? 'capacitor' : edge ? 'connector' : 'chip'
    const offsets = new Map(pads.map(([x, y], i) => [i + 1, { x, y }]))
    return {
      component: { name, type }, w, h, angle: 0, edge, ic: type === 'chip', clearance: edge ? 2.35 : 0,
      measured: { offsets }, ...extra,
    }
  }
  const usb = part('J1', 10.45, 11.31, [
    [-4.325, 1.575], [4.325, 1.575], ...[-3.2, -2.4, -1.25, 1.75, 2.4, 3.2].map((x) => [x, 2.125]),
  ])
  usb.measured.insertion = { x: 0, y: -5.85 }
  const input = part('J2', 7.08, 3.2, [[-1.98, 0], [1.98, 0]])
  const display = part('D1', 15.4, 9.82, grid(6, 2.54, 3.81).map(([x, y]) => [-y, x]), { x: 0, y: -3 })
  const parts = [
    usb, input, part('R1', 7.6, 5.32, [], { footprint: '2512' }),
    part('U1', 5.03, 4.86, [[-1.1375, 0.95], [-1.1375, 0], [-1.1375, -0.95], [1.1375, -0.95], [1.1375, 0.95]]),
    part('U2', 6.5, 5.75, grid(10, 0.5, 2.225)), part('U3', 5.9, 13.37, grid(10, 1.27, 2.15)), display,
    ...Array.from({ length: 13 }, (_, i) => part(i < 10 ? 'R' + (i + 2) : 'C' + (i - 9), 2.8, 1.96, [], { footprint: '0603' })),
  ]
  const endpoints = (id) => ({ id, ref: id.split('.')[0], pin: Number(id.split('.')[1]) })
  const connections = [], nets = []
  const net = (pairs, ground = false) => {
    const info = { ground }
    for (const pair of pairs) {
      const [a, b] = pair.split(' ').map(endpoints)
      connections.push({ a, b })
      nets.push(info)
    }
  }
  net(['J2.1 R1.1', 'R1.1 U1.3'])
  net(['R1.2 J2.2', 'R1.2 U1.4'])
  net(['U1.1 U2.1'])
  net(['U1.5 C3.1', 'U2.19 C1.1', 'U3.15 C1.1', 'J1.4 C2.1', 'J1.7 C2.1', 'C2.1 U2.19', 'C2.1 U1.5'])
  net(['U1.2 C3.2', 'U2.3 C1.2', 'U3.16 C1.2', 'J1.3 C2.2', 'J1.8 C2.2', 'J1.1 C2.2', 'J1.2 C2.2',
    'C2.2 U2.3', 'C2.2 U1.2', 'R10.2 C2.2', 'R11.2 C2.2'], true)
  for (const pair of ['U2.13 U3.17', 'U2.14 U3.18', 'U3.14 D1.6', 'U3.13 D1.8', 'U3.12 D1.9', 'J1.5 R10.1', 'J1.6 R11.1']) net([pair])
  for (const [i, pin] of [11, 7, 4, 2, 1, 10, 5, 3].entries()) {
    net(['U3.' + (i + 1) + ' R' + (i + 2) + '.1'])
    net(['R' + (i + 2) + '.2 D1.' + pin])
  }
  const limits = { margin: 1, gap: 1.4 }
  const plan = (board) => planPlacement(parts.map((p) => ({ ...p })), connections, nets, board, limits)
  const { width, height, layout, metrics } = plan({ width: 65, height: 32 })
  assert.deepEqual([width, height, layout.size], [65, 32, 20])
  assert.deepEqual([layout.get(display.component).x, layout.get(display.component).y], [0, -3])
  const a = layout.get(usb.component), b = layout.get(input.component)
  assert.ok(Math.abs(a.y + height / 2 - a.h / 2 - limits.margin) < 0.201, '保持实测接口插拔方向')
  assert.ok(a.x * b.x < 0 && Math.abs(a.x - b.x) > 30, '分开电源与采样接口')
  assert.ok(Math.abs(metrics.offsetX) < 2 && Math.abs(metrics.offsetY) < 2, '维持整板平衡')
  assert.ok(metrics.emptyFraction < 0.18, '避免大块空区')
  assert.ok(metrics.crossings < 120 && metrics.length < 620, '限制飞线交叉与绕行')
  const auto = plan({})
  assert.ok(auto.width * auto.height < 1500, '没有板框约束时缩减占板面积')
  // 机械版固定两端插座和显示窗。旋转使用实测的焊盘方向，不能随试排变化。
  const rotateSocket = (socket) => {
    socket.angle = 90
    for (const [pin, offset] of socket.measured.offsets) socket.measured.offsets.set(pin, { x: -offset.y, y: offset.x })
  }
  rotateSocket(usb)
  rotateSocket(input)
  Object.assign(usb, { x: 25.7, y: 0 })
  usb.measured.insertion = { x: 5.85, y: 0 }
  Object.assign(input, { x: -27.5, y: 0, w: 6.06, h: 2.1 })
  Object.assign(display, { y: 3, angle: 90, w: 9.82, h: 15.4 })
  const locked = plan({ width: 65, height: 32 })
  for (const anchor of [usb, input, display]) {
    const pos = locked.layout.get(anchor.component)
    assert.deepEqual([pos.x, pos.y, pos.angle], [anchor.x, anchor.y, 90])
  }
  assert.ok(locked.metrics.emptyFraction < 0.2 && Math.abs(locked.metrics.offsetY) < 2, '三件固定时仍应利用下半板')
  assert.ok(locked.metrics.crossings < 80 && locked.metrics.length < 525, '固定机械位置后仍需比较飞线')
  assert.ok(locked.metrics.pairedLength < 24, '采样电阻应留在采样放大器附近')
  for (const sample of [layout, auto.layout, locked.layout]) {
    const done = []
    for (const p of sample.values()) {
      for (const q of done) {
        const gap = Math.max(limits.gap, p.clearance, q.clearance)
        assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2 + gap - 1e-6 ||
          Math.abs(p.y - q.y) >= (p.h + q.h) / 2 + gap - 1e-6, '优化后仍保留返修空间')
      }
      done.push(p)
    }
  }
  const gap = measureLayout([{ x: -4, y: 0, w: 1, h: 6 }, { x: 4, y: 0, w: 1, h: 6 }], 10, 8)
  assert.equal(gap.empty.area, 56, '最大空白区域也可能位于器件之间')
}

export function verifyLayout() {
  verifyPanelLayout()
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
  assert.equal(specToTscircuitCode(spec), specToTscircuitCode({ ...spec, compactLayout: true }))
  const fixed = structuredClone(spec)
  Object.assign(fixed.components[2], { pcbX: 5, pcbY: 5 })
  Object.assign(fixed.components[3], { pcbX: 6, pcbY: 5 })
  assert.throws(() => specToTscircuitCode(fixed), /R2 与 R1 的封装位置重叠/)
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
  assert.equal(specToTscircuitCode(constrained), specToTscircuitCode({ ...constrained, compactLayout: false }))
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
