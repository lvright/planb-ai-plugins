/**
 * PCB 3D 器件建模：按封装标识与焊盘分布程序化生成常见贴片/插件器件。
 * 只做外观近似（本体、端子、引脚、印字），不读取厂商 STEP 模型；目标是让板级预览接近成品板观感。
 */
import * as THREE from 'three'
import {
  TOP,
  applyUvRect,
  clampNumber,
  createGeometryCollector,
  roundedBoxGeometry,
  flatShapeGeometry,
  circleLoop,
  roundedRectLoop,
} from './pcb3d-geometry.js'
import { classifyComponent } from '../../host/package-identity.js'
import { addBentLead, addFillets, addTail, pinOne, preparePads, tabLayout, twoPinFrame, leadRadius } from './pcb3d-leads.js'

export { classifyComponent }

export function createComponentMaterials() {
  const standard = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    ...extra,
  })
  const materials = {
    metal: standard('#c9ccd3', 0.95, 0.28),
    metalDark: standard('#8e949d', 0.92, 0.36),
    gold: standard('#d7ae4f', 1, 0.24),
    tin: standard('#d8dbe0', 0.9, 0.32),
    solder: standard('#c3c7cb', 0.88, 0.21),
    epoxy: standard('#16181c', 0.04, 0.52),
    epoxyGray: standard('#2b3037', 0.08, 0.5),
    resistorBody: standard('#23262b', 0.06, 0.46),
    ceramic: standard('#b98a5c', 0.02, 0.62),
    ceramicLight: standard('#f3eee1', 0.02, 0.52),
    substrate: standard('#16654a', 0.12, 0.45),
    inductorBody: standard('#3c4046', 0.28, 0.5),
    tantalum: standard('#a5732d', 0.05, 0.5),
    ledBody: standard('#ebe4bf', 0.04, 0.38),
    ledLens: standard('#d13122', 0.04, 0.17, { transparent: true, opacity: 0.86 }),
    ledGreen: standard('#28a35a', 0.04, 0.17, { transparent: true, opacity: 0.86 }),
    ledBlue: standard('#235fcf', 0.04, 0.17, { transparent: true, opacity: 0.86 }),
    ledAmber: standard('#edaf18', 0.04, 0.17, { transparent: true, opacity: 0.86 }),
    ledClear: standard('#eeeacf', 0.04, 0.17, { transparent: true, opacity: 0.8 }),
    diodeBody: standard('#1c1e22', 0.04, 0.5),
    fuseBody: standard('#d3d0c4', 0.02, 0.46),
    whitePlastic: standard('#e6e2d7', 0.02, 0.66),
    blackPlastic: standard('#111317', 0.03, 0.72),
    terminalGreen: standard('#1c5a3d', 0.04, 0.62),
    terminalBlue: standard('#1b3f66', 0.04, 0.62),
    brownPlastic: standard('#3b2c21', 0.02, 0.78),
    crystalMetal: standard('#c7cad0', 0.96, 0.22),
    pin1: standard('#e8e6df', 0.05, 0.55),
    belt: standard('#ded9c9', 0.02, 0.5),
    stripeDark: standard('#2c2c2c', 0.05, 0.55),
    sleeveBlue: standard('#1b2b45', 0.08, 0.52),
    sleeveBlack: standard('#17191d', 0.08, 0.5),
    lensCap: standard('#2e3238', 0.05, 0.55),
    labelWhite: standard('#f0ede2', 0.02, 0.55),
    labelDark: standard('#4a3421', 0.02, 0.55),
    inkGray: standard('#8d8f8f', 0.02, 0.55),
  }
  return {
    ...materials,
    dispose() {
      for (const material of Object.values(materials)) material.dispose()
    },
  }
}

const makeBuilder = createGeometryCollector

function addBox(builder, material, width, height, depth, x, baseY, z, radius = 0, matrix = null) {
  const w = Math.max(0.005, Number(width) || 0)
  const h = Math.max(0.005, Number(height) || 0)
  const d = Math.max(0.005, Number(depth) || 0)
  let geometry
  if (radius > 0.001) {
    geometry = roundedBoxGeometry(w, h, d, Math.min(radius, w / 2, d / 2, h / 2), 3)
    geometry.translate(x, baseY, z)
  } else {
    geometry = new THREE.BoxGeometry(w, h, d)
    geometry.translate(x, baseY + h / 2, z)
  }
  builder.add(material, geometry, matrix)
}

function addCylinder(builder, material, radius, height, x, baseY, z, segments = 20, matrix = null) {
  const geometry = new THREE.CylinderGeometry(Math.max(0.002, radius), Math.max(0.002, radius), Math.max(0.005, height), Math.max(8, segments))
  geometry.translate(x, baseY + height / 2, z)
  builder.add(material, geometry, matrix)
}

function addMarking(builder, textStore, options) {
  if (!textStore) return
  const { text, color, weight = '600', maxWidth, maxHeight, x = 0, y, z = 0, matrix = null } = options || {}
  const entry = textStore.get(text, color, weight)
  if (!entry) return
  let height = Math.max(0.05, maxHeight)
  let width = height * entry.aspect
  if (width > maxWidth) {
    height = maxWidth / entry.aspect
    width = maxWidth
  }
  if (height < 0.06 || width < 0.05) return
  const geometry = new THREE.PlaneGeometry(width, height)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(x, y, z)
  applyUvRect(geometry, entry.uvRect)
  builder.add(entry.material, geometry, matrix)
}

function lensMaterial({ materials, footprint }) {
  const value = String(footprint.value || '') + ' ' + String(footprint.libId || '')
  if (/green|绿/i.test(value)) return materials.ledGreen
  if (/blue|蓝/i.test(value)) return materials.ledBlue
  if (/yellow|amber|orange|黄|橙/i.test(value)) return materials.ledAmber
  if (/red|红/i.test(value)) return materials.ledLens
  return materials.ledClear
}

// 英制规格约束本体外廓，避免把焊盘外伸量算成元件长度。
const chipDimensions = {
  '01005': [0.4, 0.2], '0201': [0.6, 0.3], '0402': [1, 0.5], '0603': [1.6, 0.8],
  '0805': [2, 1.25], '1206': [3.2, 1.6], '1210': [3.2, 2.5], '1812': [4.5, 3.2],
  '2010': [5, 2.5], '2512': [6.3, 3.2],
}

function buildChipLike(context) {
  const { kind, pads, materials, textStore, footprint } = context
  // 生成器的二极管和 LED 用 2 脚作阴极，标准库通常用 1 脚，显式极性名称优先。
  const cathodeAtTwo = /^tscircuit:(?:led_diode|diode_)/i.test(footprint.libId || '')
  const frame = twoPinFrame(pads, kind === 'tantalum', cathodeAtTwo)
  if (!frame) return null
  if (pads.every(p => p.through)) return buildDiscrete(context)
  const { matrix, pitch, horizontal, marked } = frame
  const builder = makeBuilder()
  const code = /(?:^|[_:-])(?:res|cap|diode|led)?(\d{4,5})(?=$|[_-])/i.exec(footprint.libId || '')?.[1]
  const dims = chipDimensions[code]
  const longPad = Math.min(...pads.map(p => horizontal ? p.w : p.h))
  const shortPad = Math.min(...pads.map(p => horizontal ? p.h : p.w))
  const length = clampNumber(dims?.[0], pitch - longPad * 0.56, pitch + longPad * 0.66, pitch + longPad * 0.22)
  const width = clampNumber(dims?.[1], shortPad * 0.55, shortPad * 1.2, shortPad * 0.92)
  const height = kind === 'resistor' ? Math.min(0.6, width * 0.46)
    : kind === 'capacitor' ? Math.min(2.5, width * 0.94) : Math.min(4.2, width * 0.8)
  const bodyMaterial = {
    resistor: materials.ceramicLight, capacitor: materials.ceramic, inductor: materials.inductorBody,
    fuse: materials.fuseBody, tantalum: materials.tantalum, led: materials.ledBody, diode: materials.diodeBody,
  }[kind]
  const end = Math.min(length * 0.175, longPad * 0.6)
  const center = length - 2 * end
  const top = height + 0.03
  const wrapped = ['capacitor', 'resistor', 'inductor', 'fuse'].includes(kind)
  const bodyLen = wrapped ? center + 0.035 : center + end * 0.5
  addBox(builder, bodyMaterial, bodyLen, height, width, 0, 0.03, 0, Math.min(0.12, width * 0.12), matrix)
  for (const sign of [-1, 1]) {
    addBox(builder, materials.tin, end, wrapped ? top + 0.01 : height * 0.32, width * (wrapped ? 1.01 : 0.7),
      sign * (length - end) / 2, 0, 0, end * 0.15, matrix)
  }
  addFillets(builder, materials.solder, frame, longPad, length, width * (wrapped ? 1 : 0.7), wrapped ? top : height * 0.32)
  if (kind === 'resistor') {
    addBox(builder, materials.resistorBody, center + 0.015, 0.035, width * 0.96, 0, top, 0, 0.02, matrix)
  } else if (kind === 'led') {
    addBox(builder, lensMaterial(context), center * 0.82, height * 0.24, width * 0.85, 0, top, 0, 0.08, matrix)
  }
  if (marked && ['diode', 'tantalum', 'led'].includes(kind)) {
    const stripe = kind === 'diode' ? materials.belt : materials.stripeDark
    addBox(builder, stripe, center * 0.11, height + 0.01, width + 0.01, -center * 0.43, 0.03, 0, 0.01, matrix)
  }
  if (footprint.value && ['resistor', 'inductor', 'fuse'].includes(kind) && center > 1.1) {
    addMarking(builder, textStore, {
      text: footprint.value, color: kind === 'fuse' ? '#43372a' : '#dcd8cd',
      maxWidth: center * 0.83, maxHeight: width * 0.5, y: top + 0.04, matrix,
    })
  }
  return builder.build()
}

function buildIc(context) {
  const { kind, pads, size, materials, textStore, footprint } = context
  const builder = makeBuilder()
  const lib = String(footprint.libId || '')
  const bga = kind === 'bga'
  const flat = kind === 'qfn'
  const dip = kind === 'dip'
  const quad = /qfp/i.test(lib)
  const dims = /(?:^|[-_])(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)mm/i.exec(lib)
  const spanX = Math.max(...pads.map(p => Math.abs(p.x) * 2), 0.4)
  const spanZ = Math.max(...pads.map(p => Math.abs(p.z) * 2), 0.4)
  const rowsX = pads.every(p => Math.abs(p.x) >= 0.48 * spanX) || !pads.every(p => Math.abs(p.z) >= 0.48 * spanZ)
  const tab = kind === 'ic' ? tabLayout(pads) : null
  const tabSpan = tab ? tab.pitch * 2.83 : 0
  const tabDepth = tab ? tab.pitch * 1.53 : 0
  const bodyW = (tab && (tab.alongX ? tabDepth : tabSpan)) || Number(dims?.[1]) || (bga ? size.w + 0.65 : flat ? size.w * 0.84
    : quad || rowsX ? spanX * (dip ? 0.82 : 0.71) : size.w * 1.03)
  const bodyD = (tab && (tab.alongX ? tabSpan : tabDepth)) || Number(dims?.[2]) || (bga ? size.d + 0.65 : flat ? size.d * 0.84
    : quad || !rowsX ? spanZ * (dip ? 0.82 : 0.71) : size.d * 1.03)
  const height = dip ? 3.1 : tab ? Math.min(tab.pitch * 0.69, 2.4) : flat || bga ? 0.82 : /sot-?223|to-?252|dpak/i.test(lib) ? 1.85
    : /sot|tssop|msop|ssop/i.test(lib) ? 0.96 : 1.39
  const ball = Math.min(0.42, ...pads.map(p => Math.min(p.w, p.h) * 0.51))
  const base = bga ? ball * 1.66 : dip ? 0.58 : flat ? 0.08 : 0.15
  const top = base + height
  if (bga) {
    addBox(builder, materials.substrate, bodyW, 0.22, bodyD, 0, base, 0, 0.05)
    addBox(builder, materials.epoxy, bodyW * 0.9, height - 0.22, bodyD * 0.9, 0, base + 0.22, 0, 0.09)
  } else {
    const bevel = Math.min(0.14, bodyD * 0.04, bodyW * 0.04)
    const shape = new THREE.Shape(roundedRectLoop(bodyW - 2 * bevel, bodyD - 2 * bevel, bevel, 2)
      .map(([x, y]) => new THREE.Vector2(x, y)))
    const casing = new THREE.ExtrudeGeometry(shape, {
      depth: height - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
    })
    builder.add(materials.epoxy, casing.rotateX(-Math.PI / 2).translate(0, base + bevel, 0))
  }
  for (const pad of pads) {
    if (bga) {
      const solder = new THREE.SphereGeometry(ball, 10, 6)
      builder.add(materials.tin, solder.scale(1, 0.86, 1).translate(pad.x, base / 2, pad.z))
    } else if (flat) {
      addBox(builder, materials.tin, pad.w * 0.83, 0.135, pad.h * 0.83, pad.x, 0, pad.z, 0.02)
    } else {
      const leadWidth = tab && (tab.alongX ? pad.h : pad.w)
      const spreader = tab && pad === tab.tab
      const width = tab ? Math.min(leadWidth * 0.91, tab.pitch * (spreader ? 1.45 : 0.32)) : undefined
      addBentLead(builder, context, pad, bodyW, bodyD, base + height * (spreader ? 0.33 : 0.51), width)
    }
  }
  const first = pinOne(pads)
  if (first) {
    const radius = Math.min(0.19, bodyW * 0.055, bodyD * 0.055)
    const mark = (value, length) => Math.sign(value) * Math.min(Math.abs(value), length * (bga ? 0.44 : 0.5) - radius * 2.3)
    addCylinder(builder, materials.pin1, radius, 0.012, mark(first.x, bodyW), top, mark(first.z, bodyD), 16)
  }
  if (footprint.value) {
    const vertical = bodyD > bodyW * 1.18
    addMarking(builder, textStore, {
      text: footprint.value, color: '#a5a7a8', maxWidth: Math.max(bodyD, bodyW) * 0.72,
      maxHeight: Math.min(bodyD, bodyW) * 0.29, y: top + 0.005,
      matrix: vertical ? new THREE.Matrix4().makeRotationY(Math.PI / 2) : null,
    })
  }
  return builder.build()
}
function buildElectrolytic(context) {
  const { pads, footprint, size, materials } = context
  const builder = makeBuilder()
  const lib = footprint.libId || ''
  const dims = /(?:^|[_-])(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/i.exec(lib)
  const diameter = clampNumber(/D(\d+(?:\.\d+)?)mm/i.exec(lib)?.[1] || dims?.[1], 1.2, 60, Math.max(2, size.w * 0.84))
  const height = clampNumber(dims?.[2], 1.6, 70, diameter * 1.45)
  const radius = diameter / 2
  const frame = twoPinFrame(pads, true)
  const smd = !pads.some(p => p.through)
  const base = smd ? 0.38 : 0.12
  for (const pad of pads) {
    if (pad.through) addTail(builder, context, pad, base + 0.1)
    else addBox(builder, materials.tin, pad.w * 0.92, 0.17, pad.h * 0.8, pad.x, 0, pad.z, 0.04)
  }
  if (smd) addBox(builder, materials.epoxyGray, diameter, base - 0.08, diameter, 0, 0.08, 0, radius * 0.26)
  addCylinder(builder, materials.sleeveBlack, radius, height, 0, base, 0, 40)
  addCylinder(builder, materials.metalDark, radius * 1.005, 0.09, 0, base + height * 0.1, 0, 40)
  addCylinder(builder, materials.metal, radius * 0.93, 0.08, 0, base + height, 0, 40)
  if (frame?.marked) {
    // 铝电解的套管色带标负极，与钽电容正极色带相反。
    const stripe = new THREE.CylinderGeometry(radius + 0.015, radius + 0.015, height, 14, 1, true, Math.PI / 2 - 0.37, 0.74)
    builder.add(materials.belt, stripe.translate(0, base + height / 2, 0), frame.matrix)
    for (let y = 0.25; y < 1; y += 0.28) {
      addBox(builder, materials.stripeDark, 0.04, diameter * 0.13, 0.1, radius + 0.02, base + height * y, 0, 0, frame.matrix)
    }
  }
  for (const theta of [0, 2 * Math.PI / 3, -2 * Math.PI / 3]) {
    addBox(builder, materials.metalDark, radius * 0.7, 0.015, 0.075, radius * 0.35, base + height + 0.08, 0, 0, new THREE.Matrix4().makeRotationY(theta))
  }
  return builder.build()
}

function buildDiscrete(context) {
  const { pads, footprint, materials, kind } = context
  const builder = makeBuilder()
  const lib = footprint.libId || ''
  const frame = twoPinFrame(pads)
  if (!frame) return null
  const { pitch, matrix } = frame
  const led = kind === 'led-tht' || kind === 'led'
  const radius = clampNumber(/D(\d+(?:\.\d+)?)mm/i.exec(lib)?.[1], 0.4, 30, led ? 5 : 2.4) / 2
  const center = radius + 0.28
  for (const pad of pads) addTail(builder, context, pad, center)
  if (led) {
    const lens = lensMaterial(context)
    addCylinder(builder, lens, radius * 1.1, 0.6, 0, 0.25, 0, 32)
    addCylinder(builder, lens, radius, radius * 2, 0, 0.85, 0, 32)
    const dome = new THREE.SphereGeometry(radius, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
    builder.add(lens, dome.translate(0, 0.85 + radius * 2, 0))
    addBox(builder, materials.metal, pitch * 0.65, 0.5, pitch * 0.6, -pitch * 0.36, center, 0, 0.05, matrix)
  } else if (kind === 'radial' || kind === 'capacitor') {
    addBox(builder, materials.ceramic, pitch + 1.6, pitch + 1.2, radius * 2, 0, 0.36, 0, 0.45, matrix)
  } else {
    const length = clampNumber(/L(\d+(?:\.\d+)?)mm/i.exec(lib)?.[1], 0.2, pitch * 0.94, pitch * 0.67)
    const diode = /^D\d/i.test(footprint.ref || '') || /diode/i.test(lib)
    const along = (material, r, len, x) => {
      const part = new THREE.CylinderGeometry(r, r, len, 22)
      builder.add(material, part.rotateZ(Math.PI / 2).translate(x, center, 0), matrix)
    }
    along(materials.tin, leadRadius(pads[0]), pitch, 0)
    along(diode ? materials.diodeBody : materials.ceramic, radius, length, 0)
    if (diode && frame.marked) along(materials.belt, radius * 1.01, length * 0.12, -length * 0.31)
    for (const sign of [-1, 1]) {
      along(diode ? materials.diodeBody : materials.ceramic, radius * 1.05, length * 0.15, sign * length * 0.425)
    }
  }
  return builder.build()
}

function contactPitch({ footprint, pads }, fallback) {
  const named = /[_-]P(\d+(?:\.\d+)?)mm/i.exec(footprint.libId || '')?.[1]
  const first = pads[0]
  const distances = pads.slice(1).map(p => Math.hypot(p.x - first.x, p.z - first.z)).filter(d => d > 0.04)
  return clampNumber(named || (distances.length ? Math.min(...distances) : fallback), 0.4, 20, fallback)
}

function buildPinHeader(context) {
  const { pads, kind, materials } = context
  const builder = makeBuilder()
  const pitch = contactPitch(context, 2.54)
  const socket = kind === 'pinsocket'
  const height = socket ? pitch * 3.25 : pitch
  const elbow = /horizontal|right[_-]?angle/i.test(context.footprint.libId || '')
  const alongX = context.size.d >= context.size.w
  const edge = Math.max(...pads.map(p => alongX ? p.x : p.z)) + pitch * 0.55
  const first = pinOne(pads)
  for (const pad of pads) {
    const { x, z } = pad
    const pin = Math.min(pitch * 0.26, leadRadius(pad) * 1.8)
    const body = roundedRectLoop(pitch * 0.995, pitch * 0.995, pitch * 0.14, 1)
    const holes = socket ? [roundedRectLoop(pitch * 0.54, pitch * 0.54, 0)] : []
    const at = new THREE.Matrix4().makeTranslation(x, 0, z)
    if (elbow) {
      const run = edge - (alongX ? x : z)
      if (alongX) at.makeRotationZ(-Math.PI / 2).setPosition(edge, run, z)
      else at.makeRotationX(Math.PI / 2).setPosition(x, run, edge)
      addBox(builder, materials.gold, pin, run + pin / 2, pin, x, 0, z)
      addBox(builder, materials.gold, pin, run + pin / 2, pin, 0, -run, 0, 0, at)
    }
    builder.add(materials.blackPlastic, flatShapeGeometry(body, height, TOP, holes), at)
    addTail(builder, context, pad, 0.2, true, materials.gold)
    if (socket) {
      addBox(builder, materials.epoxy, pitch * 0.55, height - pitch * 0.66, pitch * 0.55, 0, 0, 0, 0, at)
      const collar = flatShapeGeometry(holes[0], pitch * 0.46, TOP, [roundedRectLoop(pin * 1.6, pin * 1.6, 0)])
      builder.add(materials.gold, collar.translate(0, height - pitch * 0.66, 0), at)
    } else {
      addBox(builder, materials.gold, pin, pitch * 3.35, pin, 0, 0, 0, 0, at)
      const tip = new THREE.CylinderGeometry(pin * 0.36, pin * 0.705, pin * 0.52, 4)
      builder.add(materials.gold, tip.rotateY(Math.PI / 4).translate(0, pitch * 3.35 + pin * 0.26, 0), at)
    }
    if (pad === first) addCylinder(builder, materials.pin1, pitch * 0.055, 0.012, -pitch * 0.36, height, -pitch * 0.36, 12, at)
  }
  return builder.build()
}

function buildTerminal(context) {
  const { pads, materials, size } = context
  const builder = makeBuilder()
  const pitch = contactPitch(context, 5.08)
  const w = pitch * 0.993
  const depth = pitch * 1.48
  const height = pitch * 1.91
  const r = pitch * 0.305
  for (const pad of pads) {
    const { x, z } = pad
    const at = new THREE.Matrix4().makeRotationY(size.d > size.w ? Math.PI / 2 : 0).setPosition(x, 0, z)
    const resin = materials.terminalGreen
    addTail(builder, context, pad, 0.4, true)
    addBox(builder, resin, w, height * 0.63, depth * 0.65, 0, 0, -depth * 0.175, 0.08, at)
    addBox(builder, resin, w, height * 0.16, depth, 0, 0, 0, 0.08, at)
    for (const side of [-1, 1]) {
      addBox(builder, resin, w * 0.16, height * 0.48, depth * 0.37, side * w * 0.42, height * 0.15, depth * 0.315, 0.06, at)
    }
    const rim = flatShapeGeometry(roundedRectLoop(w, depth, 0.12), height * 0.37, TOP, [circleLoop(r, 28)])
    builder.add(resin, rim.translate(0, height * 0.63, 0), at)
    addCylinder(builder, materials.metal, r * 0.93, height * 0.3, 0, height * 0.63, 0, 28, at)
    const slot = at.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI * 0.25))
    addBox(builder, materials.blackPlastic, r * 1.76, 0.02, r * 0.2, 0, height * 0.93, 0, 0, slot)
    const cage = flatShapeGeometry(roundedRectLoop(w * 0.67, height * 0.425, 0.1), depth * 0.21, TOP,
      [roundedRectLoop(w * 0.55, height * 0.32, 0.12)])
    builder.add(materials.metal, cage.rotateX(Math.PI / 2).translate(0, height * 0.39, depth * 0.155), at)
    addBox(builder, materials.blackPlastic, w * 0.57, height * 0.34, 0.06, 0, height * 0.22, depth * 0.15, 0, at)
  }
  return builder.build()
}

function buildUsb(context) {
  const { pads, size, materials, footprint } = context
  const builder = makeBuilder()
  const lib = String(footprint.libId || '') + ' ' + String(footprint.value || '')
  const contacts = pads.filter(p => !p.through && p.w < 1.1)
  const typeA = /usb[ _-]?a(?:\b|_)/i.test(lib)
  const typeC = !typeA && (/(?:type|usb)[ _-]?c(?:\b|_)/i.test(lib) || contacts.length >= 12)
  const w = typeC ? clampNumber(size.w * 0.88, 8.95, 9.4, 8.95) : Math.max(typeA ? 13.7 : 7.4, size.w * 0.94)
  const d = Math.max(typeC ? 7.7 : typeA ? 12 : 5, size.d)
  const h = typeC ? 3.26 : typeA ? 6.4 : 2.74
  const r = typeC ? h * 0.48 : 0.35
  const rowZ = contacts.reduce((sum, pad) => sum + pad.z, 0) / Math.max(1, contacts.length)
  // 屏蔽壳的插入口伸出板边，尾部紧靠贴片排脚。按焊盘包围框居中会将前端缩进板内。
  const offset = typeC && Math.abs(rowZ) > 0.05
    ? Math.sign(-rowZ) * clampNumber(d / 2 - Math.abs(rowZ) - 0.25, 0, d * 0.25, 0) : 0
  const at = new THREE.Matrix4().makeRotationY(rowZ > 0.05 ? Math.PI : 0).setPosition(0, 0, offset)
  const shell = flatShapeGeometry(roundedRectLoop(w, h, r, 8), d, TOP,
    [roundedRectLoop(w - 0.42, h - 0.42, r - 0.21, 8)])
  builder.add(materials.metal, shell.rotateX(Math.PI / 2).translate(0, h / 2 + 0.1, -d / 2), at)
  const back = flatShapeGeometry(roundedRectLoop(w - 0.37, h - 0.37, r - 0.18, 8), d * 0.26)
  builder.add(materials.blackPlastic, back.rotateX(Math.PI / 2).translate(0, h / 2 + 0.1, -d / 2), at)
  const tongueY = h * (typeA ? 0.61 : 0.4)
  const tongueH = h * (typeC ? 0.2 : 0.25)
  const tongueW = w * 0.71
  addBox(builder, materials.blackPlastic, tongueW, tongueH, d * 0.65, 0, tongueY, d * 0.06, 0.12, at)
  const pins = typeC ? 12 : typeA ? 4 : 5
  const spacing = tongueW / (pins + 1)
  for (let i = 0; i < pins; i++) {
    const x = spacing * (i - (pins - 1) / 2)
    if (!typeA) addBox(builder, materials.gold, spacing * 0.52, 0.035, d * 0.44, x, tongueY + tongueH, d * 0.135, 0, at)
    if (typeA || typeC) addBox(builder, materials.gold, spacing * 0.52, 0.035, d * 0.44, x, tongueY - 0.035, d * 0.135, 0, at)
  }
  for (const pad of pads) {
    if (pad.through) addTail(builder, context, pad, h * 0.55, true)
    else addBox(builder, materials.tin, pad.w * 0.8, 0.2, pad.h * 0.9, pad.x, 0, pad.z)
  }
  return builder.build()
}

function buildConnector(context) {
  const { pads, size, materials, footprint } = context
  const builder = makeBuilder()
  const pitch = contactPitch(context, 2.5)
  const housing = /jst|molex|wafer/i.test(footprint.libId || '') ? materials.whitePlastic : materials.blackPlastic
  const w = Math.max(pitch * 1.6, size.w + 1.65)
  const d = Math.max(pitch * 1.8, size.d + 1.6)
  const height = clampNumber(pitch * 2.36, 2.5, 9.5, 4.6)
  const rim = flatShapeGeometry(roundedRectLoop(w, d, 0.16), height, TOP, [roundedRectLoop(w - 1.05, d - 1.05, 0.12)])
  builder.add(housing, rim)
  addBox(builder, housing, w - 0.32, height * 0.25, d - 0.32, 0, 0, 0)
  addBox(builder, housing, w * 0.47, height * 0.17, 0.48, 0, height * 0.65, d / 2, 0.06)
  for (const pad of pads) {
    addTail(builder, context, pad, 0.25, true)
    const side = Math.min(pitch * 0.23, pad.w * 0.6, pad.h * 0.6)
    addBox(builder, materials.gold, side, height * 0.91, side, pad.x, 0, pad.z)
  }
  return builder.build()
}

function buildSwitch(context) {
  const { size, pads, materials } = context
  const builder = makeBuilder()
  const through = pads.some(p => p.through)
  const tactile = pads.length === 4
  const span = Math.min(size.w, size.d)
  const w = tactile ? Math.min(size.w * 0.92, span) : size.w * 0.78
  const d = tactile ? Math.min(size.d * 0.92, span) : size.d * 0.78
  const h = tactile ? clampNumber(span * (through ? 0.53 : 0.33), 0.72, 4.2, 1.2) : 0.72
  addBox(builder, materials.blackPlastic, w, h, d, 0, 0, 0, 0.2)
  for (const pad of pads) addBentLead(builder, context, pad, w, d, h * 0.32)
  addBox(builder, materials.metal, w * 0.98, 0.16, d * 0.98, 0, h, 0, 0.14)
  if (tactile) {
    const radius = span * 0.069
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        addCylinder(builder, materials.blackPlastic, radius, 0.12, side * w * 0.38, h + 0.16, end * d * 0.38, 12)
      }
    }
    addCylinder(builder, materials.metalDark, span * 0.32, 0.14, 0, h + 0.16, 0, 28)
    addCylinder(builder, materials.blackPlastic, span * 0.279, 0.12, 0, h + 0.3, 0, 28)
    addCylinder(builder, materials.epoxyGray, span * 0.245, Math.max(0.44, span * 0.2), 0, h + 0.42, 0, 28)
  } else {
    addBox(builder, materials.epoxyGray, w * 0.45, 0.9, d * 0.36, 0, h + 0.16, 0, 0.1)
  }
  return builder.build()
}

function buildCrystal(context) {
  const { size, materials, textStore, footprint } = context
  const builder = makeBuilder()
  const hw = Math.max(0.7, size.w * 0.72)
  const hd = Math.max(0.6, size.d * 0.66)
  const maxSide = Math.max(size.w, size.d)
  const height = clampNumber(maxSide * 0.5, 0.55, 3.4, 1.6)
  addBox(builder, materials.crystalMetal, hw, height, hd, 0, 0.08, 0, Math.min(hw, hd) * 0.16, null)
  addBox(builder, materials.metal, hw * 1.06, 0.1, hd * 1.06, 0, 0.08 + height * 0.55, 0, Math.min(hw, hd) * 0.18, null)
  const value = String((footprint && footprint.value) || '').trim()
  if (value) {
    addMarking(builder, textStore, {
      text: value,
      color: '#4c4f54',
      maxWidth: hw * 0.72,
      maxHeight: Math.max(0.18, hd * 0.5),
      x: 0,
      y: 0.08 + height + 0.005,
      z: 0,
    })
  }
  return builder.build()
}

function buildTestPoint(context) {
  const { size, materials, pads } = context
  const builder = makeBuilder()
  const radius = clampNumber(Math.min(size.w, size.d) * 0.32, 0.35, 1.4, 0.7)
  const pad = pads[0]
  addCylinder(builder, materials.gold, radius, 0.14, pad ? Number(pad.x) : 0, 0.02, pad ? Number(pad.z) : 0, 24)
  addCylinder(builder, materials.metal, radius * 0.46, 0.05, pad ? Number(pad.x) : 0, 0.16, pad ? Number(pad.z) : 0, 18)
  return builder.build()
}

function buildGeneric(context) {
  const { size, materials, pads, footprint } = context
  const builder = makeBuilder()
  const hw = Math.max(0.4, size.w * 0.58)
  const hd = Math.max(0.4, size.d * 0.58)
  const height = clampNumber(Math.min(hw, hd) * 0.8, 0.5, 2.6, 1.1)
  addBox(builder, materials.epoxyGray, hw, height, hd, 0, 0.04, 0, Math.min(hw, hd) * 0.16, null)
  for (const pad of pads) {
    if (pad.through) {
      addTail(builder, context, pad, 0.32)
      continue
    }
    addBox(builder, materials.tin, Math.min(0.6, Number(pad.w) || 0.4) * 0.9, 0.1, Math.min(0.6, Number(pad.h) || 0.4) * 0.9, Number(pad.x), 0.01, Number(pad.z), 0.02, null)
  }
  return builder.build()
}

/**
 * 构建单个封装外观：局部坐标原点在板面中心，+Y 指向板外；背面器件由调用方镜像。
 * @returns {THREE.Group | null}
 */
export function buildFootprintComponent(options) {
  const { footprint, pads, size, side, materials, textStore } = options || {}
  if (!footprint || !materials) return null
  const kind = classifyComponent(footprint, pads)
  const localPads = preparePads(pads)
  if (kind === 'mounting' || !localPads.length || footprint.dnp) return null
  const safeSize = {
    w: Math.max(0.2, Number(size && size.w) || 0.2),
    d: Math.max(0.2, Number(size && size.d) || 0.2),
  }
  const context = {
    kind,
    pads: localPads,
    thickness: clampNumber(options.thickness, 0.4, 8, 1.6),
    size: safeSize,
    materials,
    textStore,
    footprint,
    side: side || TOP,
  }
  let group = null
  if (kind === 'pinheader' || kind === 'pinsocket') group = buildPinHeader(context)
  else if (kind === 'terminal') group = buildTerminal(context)
  else if (kind === 'usb') group = buildUsb(context)
  else if (kind === 'connector') group = buildConnector(context)
  else if (kind === 'switch') group = buildSwitch(context)
  else if (kind === 'crystal') group = buildCrystal(context)
  else if (kind === 'electrolytic') group = buildElectrolytic(context)
  else if (kind === 'testpoint') group = buildTestPoint(context)
  else if (['qfn', 'ic', 'dip', 'bga'].includes(kind)) group = buildIc(context)
  else if (['led-tht', 'axial', 'radial'].includes(kind)) group = buildDiscrete(context)
  else if (['resistor', 'capacitor', 'inductor', 'fuse', 'tantalum', 'led', 'diode'].includes(kind)) group = buildChipLike(context)
  else group = buildGeneric(context)
  if (!group && context.pads.length) group = buildGeneric(context)
  if (!group) return null
  group.userData.componentKind = kind
  group.userData.ref = String(footprint.ref || '')
  return group
}
