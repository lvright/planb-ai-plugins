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
} from './pcb3d-geometry.js'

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
    epoxy: standard('#16181c', 0.04, 0.52),
    epoxyGray: standard('#2b3037', 0.08, 0.5),
    resistorBody: standard('#23262b', 0.06, 0.46),
    ceramic: standard('#b98a5c', 0.02, 0.62),
    ceramicLight: standard('#caa374', 0.02, 0.58),
    inductorBody: standard('#3c4046', 0.28, 0.5),
    tantalum: standard('#a5732d', 0.05, 0.5),
    ledBody: standard('#ebe4bf', 0.04, 0.38),
    ledLens: standard('#c43c2e', 0.05, 0.18, { emissive: 0x55120a, emissiveIntensity: 0.55, transparent: true, opacity: 0.94 }),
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

function pickFootprintPads(pads) {
  const usable = (pads || []).filter((pad) => pad && Number.isFinite(Number(pad.x)) && Number.isFinite(Number(pad.z)))
  return usable
}

/** 仅根据封装名/位号/值/焊盘数量给出器件大类，未知的留给通用模型。 */
export function classifyComponent(footprint, pads) {
  const lib = String((footprint && footprint.libId) || '').toLowerCase()
  const ref = String((footprint && footprint.ref) || '').toUpperCase()
  const value = String((footprint && footprint.value) || '').toLowerCase()
  const pins = pickFootprintPads(pads).length
  const has = (pattern) => pattern.test(lib)
  if (has(/mounting_?hole|mounting/)) return 'mounting'
  if (has(/test_?point|testpoint/) || /^TP\d+$/.test(ref)) return 'testpoint'
  if (has(/usb/)) return 'usb'
  if (has(/terminal_?block|terminalblock|screw_?terminal|screwterminal/) || /screw/.test(value)) return 'terminal'
  if (has(/pin_?header|pinheader|pinrow|pin_?socket|header_1x/)) return 'pinheader'
  if (has(/jst|molex|jack|connector|socket|plug|wafer/)) return 'connector'
  if (has(/fuse/) || /^F\d+$/.test(ref)) return 'fuse'
  if (has(/relay/)) return 'relay'
  if (has(/crystal|oscillator|resonator/) || /^[XY]\d+$/.test(ref)) return 'crystal'
  if (has(/button|switch|tact/) || /^(SW|S)\d+$/.test(ref)) return 'switch'
  if (has(/electrolytic|cp_e|cp_|_e_|aluminum|alum/)) return 'electrolytic'
  if (has(/tantalum|tantal/)) return 'tantalum'
  if (has(/inductor|ferrite|choke|coil/) || /^L\d+$/.test(ref)) return 'inductor'
  if (has(/led/) || /^D\d+$/.test(ref) && /led/.test(value)) return 'led'
  if (has(/diode|sod|sma|smb|smc|rectifier|schottky|zener/) || /^D\d+$/.test(ref)) return 'diode'
  if (has(/capacitor|cap_|_cap|^c_\d/) || /^C\d+$/.test(ref)) return 'capacitor'
  if (has(/resistor|res_|_res|^r_\d/) || /^R\d+$/.test(ref)) return 'resistor'
  if (has(/qfn|dfn|wson|son\d|bga|lga/)) return 'qfn'
  if (has(/soic|sop|tssop|ssop|msop|qfp|lqfp|sot|dip|package_/)) return pins >= 3 ? 'ic' : 'unknown'
  if (/^[UQIC]\d+$/.test(ref) && pins >= 3) return 'ic'
  if (has(/connector/) || /^J\d+$/.test(ref)) return 'connector'
  if (pins === 2 && /lead/.test(ref)) return 'diode'
  return 'unknown'
}

function makeBuilder() {
  const collector = createGeometryCollector()
  return {
    add(material, geometry, matrix) {
      collector.add(material, geometry, matrix)
    },
    build() {
      return collector.build()
    },
  }
}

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

function twoFarPads(pads) {
  const list = pickFootprintPads(pads)
  if (list.length === 2) return [list[0], list[1]]
  let first = list[0]
  let second = list[1]
  let best = -1
  for (let a = 0; a < list.length; a += 1) {
    for (let b = a + 1; b < list.length; b += 1) {
      const distance = Math.hypot(Number(list[a].x) - Number(list[b].x), Number(list[a].z) - Number(list[b].z))
      if (distance > best) {
        best = distance
        first = list[a]
        second = list[b]
      }
    }
  }
  return [first, second]
}

function buildChipLike(context) {
  const { kind, pads, size, materials, textStore, footprint, kindClass } = context
  const resolved = kindClass || kind
  const builder = makeBuilder()
  const pair = twoFarPads(pads)
  if (!pair || !pair[0] || !pair[1]) return null
  const dx = Number(pair[1].x) - Number(pair[0].x)
  const dz = Number(pair[1].z) - Number(pair[0].z)
  const horizontal = Math.abs(dx) >= Math.abs(dz)
  const totalLen = Math.max(0.3, horizontal ? size.w : size.d)
  const bodyWidth = Math.max(0.18, (horizontal ? size.d : size.w) * 0.88)
  const matrix = horizontal ? null : new THREE.Matrix4().makeRotationY(Math.PI / 2)
  const bodyLen = Math.max(0.2, totalLen * 0.66)
  const terminalLen = Math.max(0.08, totalLen * 0.17)
  const overlap = Math.min(0.04, terminalLen * 0.3)
  const terminalOffset = bodyLen / 2 + terminalLen / 2 - overlap
  const heightTable = {
    resistor: clampNumber(bodyWidth * 0.55, 0.24, 1.0, 0.42),
    capacitor: clampNumber(bodyWidth * 0.58, 0.3, 2.2, 0.66),
    inductor: clampNumber(bodyWidth * 0.62, 0.4, 5.5, 0.9),
    fuse: clampNumber(bodyWidth * 0.45, 0.28, 1.2, 0.5),
    tantalum: clampNumber(bodyWidth * 0.6, 0.4, 2.0, 0.7),
    led: clampNumber(bodyWidth * 0.52, 0.32, 1.2, 0.6),
    diode: clampNumber(bodyWidth * 0.5, 0.28, 1.1, 0.5),
  }
  const bodyHeight = heightTable[resolved] || clampNumber(bodyWidth * 0.5, 0.3, 1.4, 0.5)
  const bodyMaterial = {
    resistor: materials.resistorBody,
    capacitor: materials.ceramic,
    inductor: materials.inductorBody,
    fuse: materials.fuseBody,
    tantalum: materials.tantalum,
    led: materials.ledBody,
    diode: materials.diodeBody,
  }[resolved] || materials.epoxyGray
  const bodyBase = 0.035
  addBox(builder, bodyMaterial, bodyLen, bodyHeight, bodyWidth, 0, bodyBase, 0, Math.min(bodyWidth * 0.18, 0.18), matrix)
  // 两端金属端子包住本体端头
  const terminalHeight = Math.max(0.16, bodyHeight * 0.68)
  addBox(builder, materials.tin, terminalLen, terminalHeight, bodyWidth * 1.03, -terminalOffset, 0, 0, Math.min(0.05, terminalLen * 0.2), matrix)
  addBox(builder, materials.tin, terminalLen, terminalHeight, bodyWidth * 1.03, terminalOffset, 0, 0, Math.min(0.05, terminalLen * 0.2), matrix)
  const topY = bodyBase + bodyHeight + 0.004
  if (resolved === 'led') {
    addBox(builder, materials.ledLens, bodyLen * 0.72, 0.16, bodyWidth * 0.78, 0, topY - 0.02, 0, 0.1, matrix)
  }
  if (resolved === 'diode') {
    addBox(builder, materials.belt, bodyLen * 0.13, bodyHeight * 0.98, bodyWidth * 1.02, -bodyLen * 0.3, bodyBase, 0, 0.02, matrix)
  }
  if (resolved === 'tantalum') {
    addBox(builder, materials.belt, bodyLen * 0.12, bodyHeight * 0.98, bodyWidth * 1.02, bodyLen * 0.3, bodyBase, 0, 0.02, matrix)
  }
  if (resolved === 'capacitor') {
    // 陶瓷电容本体两端略深，近似电极覆盖
    addBox(builder, materials.ceramicLight, bodyLen * 0.86, bodyHeight * 0.5, bodyWidth * 0.86, 0, bodyBase, 0, 0.04, matrix)
  }
  const value = String((footprint && footprint.value) || '').trim()
  const markingColor = resolved === 'capacitor' || resolved === 'fuse' || resolved === 'led' ? '#4a3a26' : '#dcd8cd'
  if (value && resolved !== 'led' && resolved !== 'capacitor' && bodyLen >= 0.8) {
    addMarking(builder, textStore, {
      text: value,
      color: markingColor,
      maxWidth: bodyLen * 0.68,
      maxHeight: Math.max(0.12, bodyWidth * 0.4),
      x: 0,
      y: topY + 0.002,
      z: 0,
      matrix,
    })
  }
  return builder.build()
}

function buildIc(context) {
  const { kind, pads, size, materials, textStore, footprint, pinCount } = context
  const builder = makeBuilder()
  const list = pickFootprintPads(pads)
  const w = Math.max(0.6, size.w)
  const d = Math.max(0.6, size.d)
  const isQfn = kind === 'qfn'
  const lib = String((footprint && footprint.libId) || '').toLowerCase()
  let pinsLeftRight = 0
  let pinsTopBottom = 0
  for (const pad of list) {
    if (Math.abs(Number(pad.x)) >= w * 0.32) pinsLeftRight += 1
    if (Math.abs(Number(pad.z)) >= d * 0.32) pinsTopBottom += 1
  }
  const horizontalPins = pinsLeftRight >= pinsTopBottom
  let bodyW
  let bodyD
  if (isQfn) {
    bodyW = w * 0.84
    bodyD = d * 0.84
  } else if (horizontalPins) {
    bodyW = w * 0.62
    bodyD = d * 0.78
  } else {
    bodyW = w * 0.78
    bodyD = d * 0.62
  }
  let bodyH = 1.15
  if (/tssop|ssop|msop/.test(lib)) bodyH = 0.95
  else if (/qfn|dfn|wson|son/.test(lib)) bodyH = 0.82
  else if (/sot-?23|sot-?323|sot-?363|sot-?563|sot-?89/.test(lib)) bodyH = 0.95
  else if (/sot-?223|to-?252|dpak/.test(lib)) bodyH = 2.0
  else if (/to-?263|d2pak/.test(lib)) bodyH = 2.2
  else if (/dip|pdip/.test(lib)) bodyH = 3.0
  else if (/qfp|lqfp|tqfp/.test(lib)) bodyH = 1.35
  else if (/soic|so-/.test(lib)) bodyH = 1.45
  else if (/bga/.test(lib)) bodyH = 1.1
  bodyH = clampNumber(bodyH, 0.55, 4.0, 1.15)
  const baseY = 0.075
  addBox(builder, materials.epoxy, bodyW, bodyH, bodyD, 0, baseY, 0, Math.min(bodyW, bodyD) * 0.07, null)
  const topY = baseY + bodyH
  // 引脚焊盘上的脚掌与壳体侧引脚
  for (const pad of list) {
    const px = Number(pad.x)
    const pz = Number(pad.z)
    const pw = Number(pad.w) || 0.4
    const ph = Number(pad.h) || 0.4
    const isThrough = Boolean(pad.through) || Number(pad.drill) > 0
    if (!isThrough) {
      addBox(builder, materials.tin, pw * 0.86, 0.12, ph * 0.86, px, 0.015, pz, Math.min(0.03, pw * 0.1), null)
    }
    if (isQfn) continue
    if (Math.abs(px) > bodyW / 2 + 0.01) {
      const edgeX = Math.sign(px) * (bodyW / 2 + 0.02)
      const sideZ = clampNumber(pz, -bodyD / 2 + 0.14, bodyD / 2 - 0.14, 0)
      addBox(builder, materials.tin, 0.16, bodyH * 0.42, clampNumber(ph * 0.62, 0.16, 0.5, 0.25), edgeX, baseY + bodyH * 0.16, sideZ, 0.03, null)
    } else if (Math.abs(pz) > bodyD / 2 + 0.01) {
      const edgeZ = Math.sign(pz) * (bodyD / 2 + 0.02)
      const sideX = clampNumber(px, -bodyW / 2 + 0.14, bodyW / 2 - 0.14, 0)
      addBox(builder, materials.tin, clampNumber(pw * 0.62, 0.16, 0.5, 0.25), bodyH * 0.42, 0.16, sideX, baseY + bodyH * 0.16, edgeZ, 0.03, null)
    }
  }
  // 1 脚标记
  const markerR = clampNumber(Math.min(bodyW, bodyD) * 0.055, 0.05, 0.18, 0.09)
  addCylinder(builder, materials.pin1, markerR, 0.012, -bodyW / 2 + markerR * 2.4, topY, -bodyD / 2 + markerR * 2.4, 16)
  const value = String((footprint && footprint.value) || '').trim()
  const rotateMarking = bodyD > bodyW * 1.18
  const markingWidth = (rotateMarking ? bodyD : bodyW) * 0.72
  const markingHeight = (rotateMarking ? bodyW : bodyD) * 0.28
  if (value) {
    addMarking(builder, textStore, {
      text: value,
      color: '#b9bcc1',
      maxWidth: markingWidth,
      maxHeight: Math.max(0.14, markingHeight),
      x: 0,
      y: topY + 0.004,
      z: 0,
      matrix: rotateMarking ? new THREE.Matrix4().makeRotationY(Math.PI / 2) : null,
    })
  }
  return builder.build()
}

function buildElectrolytic(context) {
  const { sizes, materials, footprint, textStore } = context
  const builder = makeBuilder()
  const lib = String((footprint && footprint.libId) || '')
  const match = /D(\d+(?:\.\d+)?)mm/i.exec(lib)
  const sizeMatch = /(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/i.exec(lib)
  const size = sizes || context.size
  let diameter = match
    ? Number(match[1])
    : sizeMatch
      ? Math.max(Number(sizeMatch[1]), Number(sizeMatch[2]))
      : Math.min(Math.max(0.8, size.w), Math.max(0.8, size.d)) * 0.86
  diameter = clampNumber(diameter, 1.2, 18, 5)
  const height = clampNumber(sizeMatch ? Number(sizeMatch[2]) : diameter * 1.45, 2.0, 22, 6)
  const radius = diameter / 2
  const baseY = 0.06
  addCylinder(builder, materials.sleeveBlack, radius, height, 0, baseY, 0, 28)
  addCylinder(builder, materials.metal, radius * 0.94, 0.12, 0, baseY + height, 0, 28)
  addBox(builder, materials.belt, diameter * 0.16, height * 0.9, 0.06, radius * 0.55, baseY + height * 0.05, radius * 0.84, 0)
  addBox(builder, materials.belt, diameter * 0.18, 0.04, diameter * 0.55, -radius * 0.36, baseY + height + 0.13, 0, 0)
  const value = String((footprint && footprint.value) || '').trim()
  if (value && diameter >= 3) {
    addMarking(builder, textStore, {
      text: value,
      color: '#e7e3d6',
      maxWidth: diameter * 0.6,
      maxHeight: Math.max(0.4, diameter * 0.22),
      x: 0,
      y: baseY + height + 0.14,
      z: 0,
      matrix: new THREE.Matrix4().makeRotationY(Math.PI / 4),
    })
  }
  return builder.build()
}

function buildPinHeader(context) {
  const { pads, size, materials, footprint } = context
  const builder = makeBuilder()
  const hw = Math.max(1.6, size.w + 0.55)
  const hd = Math.max(1.6, size.d + 0.55)
  const housingHeight = 2.5
  addBox(builder, materials.blackPlastic, hw, housingHeight, hd, 0, 0, 0, 0.14, null)
  // 壳体上沿加一圈浅槽，避免纯黑方块
  addBox(builder, materials.epoxyGray, hw * 0.94, 0.08, hd * 0.94, 0, housingHeight, 0, 0.12, null)
  const pinSide = clampNumber(Math.min(hw, hd) * 0.26, 0.36, 0.72, 0.62)
  for (const pad of pickFootprintPads(pads)) {
    addBox(builder, materials.gold, pinSide, housingHeight + 2.7, pinSide, Number(pad.x), 0, Number(pad.z), 0.045, null)
  }
  if (footprint && footprint.ref) {
    // 1 脚三角缺口用浅色小点表示
    addCylinder(builder, materials.pin1, 0.12, 0.03, -hw / 2 + 0.3, housingHeight + 0.09, -hd / 2 + 0.3, 12)
  }
  return builder.build()
}

function buildTerminal(context) {
  const { pads, size, materials } = context
  const builder = makeBuilder()
  const hw = Math.max(3.0, size.w + 1.25)
  const hd = Math.max(3.0, size.d + 1.0)
  const height = clampNumber(Math.max(hd * 1.9, 4.8), 4.8, 11, 6)
  addBox(builder, materials.terminalGreen, hw, height, hd, 0, 0, 0, 0.22, null)
  addBox(builder, materials.terminalBlue, hw * 0.96, 0.16, hd * 0.96, 0, height, 0, 0.2, null)
  for (const pad of pickFootprintPads(pads)) {
    const r = clampNumber(Math.min(Number(pad.w) || 1, Number(pad.h) || 1) * 0.36, 0.34, 1.25, 0.7)
    addCylinder(builder, materials.metal, r, 0.7, Number(pad.x), height + 0.16, Number(pad.z), 24)
    addBox(builder, materials.blackPlastic, r * 1.5, 0.06, r * 0.34, Number(pad.x), height + 0.87, Number(pad.z), 0, new THREE.Matrix4().makeRotationY(Math.PI / 4))
  }
  addBox(builder, materials.blackPlastic, hw * 0.74, 0.16, hd * 0.5, 0, height * 0.55, hd / 2 + 0.005, 0.05, null)
  return builder.build()
}

function buildUsb(context) {
  const { pads, size, materials } = context
  const builder = makeBuilder()
  const hw = Math.max(4.5, size.w + 0.35)
  const hd = Math.max(3.0, size.d + 0.45)
  const height = clampNumber(Math.max(2.6, Math.min(hw, hd) * 0.72), 2.6, 5.2, 3.2)
  addBox(builder, materials.metal, hw, height, hd, 0, 0.03, 0, 0.42, null)
  addBox(builder, materials.blackPlastic, hw * 0.78, height * 0.42, 0.16, 0, height * 0.28, hd / 2 + 0.01, 0.06, null)
  addBox(builder, materials.epoxyGray, hw * 0.62, height * 0.34, hd * 0.76, 0, 0.05, 0, 0.16, null)
  for (const pad of pickFootprintPads(pads)) {
    addBox(builder, materials.gold, 0.32, 0.22, 0.9, Number(pad.x), 0.02, clampNumber(Number(pad.z), -hd * 0.36, hd * 0.36, 0), 0.02, null)
  }
  return builder.build()
}

function buildConnector(context) {
  const { pads, size, materials, footprint } = context
  const builder = makeBuilder()
  const lib = String((footprint && footprint.libId) || '').toLowerCase()
  const white = /jst|molex|wafer|ph|zh|gh|xh/.test(lib)
  const hw = Math.max(2.4, size.w + 0.7)
  const hd = Math.max(2.4, size.d + 0.9)
  const height = clampNumber(Math.max(hd * 0.95, 3.2), 3.2, 9.5, 4.6)
  const housing = white ? materials.whitePlastic : materials.blackPlastic
  addBox(builder, housing, hw, height, hd, 0, 0, 0, 0.18, null)
  addBox(builder, materials.epoxy, hw * 0.72, 0.12, hd * 0.5, 0, height + 0.005, hd * 0.12, 0.04, null)
  for (const pad of pickFootprintPads(pads)) {
    addBox(builder, materials.gold, 0.42, height * 0.55, 0.42, Number(pad.x), height * 0.42, Number(pad.z), 0.03, null)
  }
  return builder.build()
}

function buildSwitch(context) {
  const { size, materials } = context
  const builder = makeBuilder()
  const hw = Math.max(1.2, size.w)
  const hd = Math.max(1.2, size.d)
  const baseHeight = 0.72
  addBox(builder, materials.blackPlastic, hw * 0.78, baseHeight, hd * 0.78, 0, 0, 0, 0.1, null)
  addBox(builder, materials.metalDark, hw * 0.86, 0.16, hd * 0.86, 0, baseHeight, 0, 0.12, null)
  if (hd > hw * 1.5) {
    addBox(builder, materials.epoxyGray, hw * 0.36, 0.9, hd * 0.34, 0, baseHeight + 0.16, 0, 0.1, null)
  } else {
    addCylinder(builder, materials.lensCap, Math.min(hw, hd) * 0.28, 0.85, 0, baseHeight + 0.16, 0, 24)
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
  const pad = pickFootprintPads(pads)[0]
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
  for (const pad of pickFootprintPads(pads)) {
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
  if (kind === 'mounting') return null
  const safeSize = {
    w: Math.max(0.2, Number(size && size.w) || 0.2),
    d: Math.max(0.2, Number(size && size.d) || 0.2),
  }
  const context = {
    kind,
    kindClass: kind,
    pads: pickFootprintPads(pads),
    size: safeSize,
    materials,
    textStore,
    footprint,
    side: side || TOP,
  }
  let group = null
  if (kind === 'pinheader') group = buildPinHeader(context)
  else if (kind === 'terminal') group = buildTerminal(context)
  else if (kind === 'usb') group = buildUsb(context)
  else if (kind === 'connector') group = buildConnector(context)
  else if (kind === 'switch') group = buildSwitch(context)
  else if (kind === 'crystal') group = buildCrystal(context)
  else if (kind === 'electrolytic') group = buildElectrolytic({ ...context, sizes: safeSize })
  else if (kind === 'testpoint') group = buildTestPoint(context)
  else if (kind === 'qfn' || kind === 'ic') group = buildIc({ ...context, pinCount: context.pads.length })
  else if (['resistor', 'capacitor', 'inductor', 'fuse', 'tantalum', 'led', 'diode'].includes(kind)) group = buildChipLike(context)
  else group = buildGeneric(context)
  if (!group) return null
  group.userData.componentKind = kind
  group.userData.ref = String(footprint.ref || '')
  return group
}
