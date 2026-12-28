/** 封装局部坐标下的端子、穿板脚和折弯引线，尺寸单位为毫米。 */
import * as THREE from 'three'
import { clampNumber } from './pcb3d-geometry.js'

export function preparePads(pads) {
  return (pads || []).filter(p => p && Number.isFinite(+p.x) && Number.isFinite(+p.z)
    && !(p.plated === false && (p.through || +p.drill > 0))).map(p => ({
    ...p, x: +p.x, z: +p.z, w: +p.w || 0.4, h: +p.h || 0.4,
    through: Boolean(p.through || +p.drill > 0), pin: String(p.pin ?? '').trim().toUpperCase(),
  }))
}

export function pinOne(pads) {
  return pads.find(p => /^A0*1$/.test(p.pin)) || pads.find(p => /^0*1$/.test(p.pin))
}

export function twoPinFrame(pads, positive = false, cathodeAtTwo = false) {
  if (pads.length !== 2) return null
  const name = positive ? /^(\+|POS|P|PLUS)$/ : /^(K|CATHODE|CATH|KA|-|NEG)$/
  const other = positive ? /^(NEG|N|MINUS|-)$/ : /^(A|ANODE|AN|\+)$/
  const opposite = pads.some(p => other.test(p.pin)) ? pads.find(p => !other.test(p.pin)) : null
  const number = cathodeAtTwo ? pads.find(p => /^0*2$/.test(p.pin)) : pinOne(pads)
  const first = pads.find(p => name.test(p.pin)) || opposite || number
  const [a, b] = first === pads[1] ? [pads[1], pads[0]] : pads
  const dx = b.x - a.x
  const dz = b.z - a.z
  const pitch = Math.hypot(dx, dz)
  if (pitch < 0.01) return null
  const matrix = new THREE.Matrix4().makeRotationY(-Math.atan2(dz, dx))
    .setPosition((a.x + b.x) / 2, 0, (a.z + b.z) / 2)
  return { matrix, pitch, marked: Boolean(first), horizontal: Math.abs(dx) >= Math.abs(dz) }
}

export function leadRadius(pad) {
  return Math.max(0.025, Math.min(0.46, (Number(pad.drill) || Math.min(pad.w, pad.h) * 0.55) * 0.35))
}

export function addTail(builder, context, pad, top, square = false, material = context.materials.tin) {
  if (!pad.through) return
  const r = leadRadius(pad)
  const bottom = -context.thickness - clampNumber(3.2 - context.thickness, 0.5, 1.5, 1)
  const geometry = square
    ? new THREE.BoxGeometry(r * 1.8, top - bottom, r * 1.8)
    : new THREE.CylinderGeometry(r, r, top - bottom, 10)
  builder.add(material, geometry.translate(pad.x, (top + bottom) / 2, pad.z))
  // 锥形焊角在背面焊盘处展开，避开相邻焊盘。
  const solder = new THREE.CylinderGeometry(Math.min(pad.w, pad.h) * 0.43, r, 0.4, 12)
  builder.add(context.materials.tin, solder.translate(pad.x, -context.thickness - 0.24, pad.z))
}

export function addBentLead(builder, context, pad, bodyW, bodyD, shoulder, leadWidth) {
  const px = Math.abs(pad.x)
  const pz = Math.abs(pad.z)
  const alongX = px - bodyW / 2 >= pz - bodyD / 2
  const side = (alongX ? px : pz) - (alongX ? bodyW : bodyD) / 2
  const length = alongX ? pad.w : pad.h
  const width = alongX ? pad.h : pad.w
  if (side < 0.01 && !pad.through) {
    // 中央散热焊盘不生成鸥翼脚。
    builder.add(context.materials.tin, new THREE.BoxGeometry(pad.w * 0.92, 0.18, pad.h * 0.92).translate(pad.x, 0.09, pad.z))
    return
  }
  const lip = Math.min(0.14, shoulder * 0.2)
  const start = -Math.max(0.01, side) - 0.1
  const section = new THREE.Shape()
  let stripWidth
  if (pad.through) {
    const r = leadRadius(pad)
    stripWidth = r * 1.7
    section.moveTo(start, shoulder)
    section.lineTo(-r, shoulder)
    section.quadraticCurveTo(r * 0.6, shoulder, r * 0.6, shoulder - lip * 2)
    section.lineTo(r * 0.6, 0)
    section.lineTo(-r * 0.6, 0)
    section.lineTo(-r * 0.6, shoulder - lip)
    section.lineTo(start, shoulder - lip)
    addTail(builder, context, pad, shoulder - lip * 1.5, true)
  } else {
    stripWidth = leadWidth || width * 0.72
    const end = length * 0.35
    const leg = start * 0.46
    const toe = start * 0.2
    section.moveTo(start, shoulder)
    section.lineTo(leg - lip, shoulder)
    section.quadraticCurveTo(leg, shoulder, leg + 0.02, shoulder - lip)
    section.lineTo(toe, 0.02 + 1.4 * lip)
    section.quadraticCurveTo(toe, 0.02 + lip, toe + lip, 0.02 + lip)
    section.lineTo(end, 0.02 + lip)
    section.lineTo(end, 0.02)
    section.lineTo(toe, 0.02)
    section.quadraticCurveTo(toe - lip * 0.8, 0.02, toe - lip * 0.9, 0.02 + lip)
    section.lineTo(leg - lip, shoulder - lip)
    section.lineTo(start, shoulder - lip)
  }
  section.closePath()
  const lead = new THREE.ExtrudeGeometry(section, { depth: stripWidth, bevelEnabled: false, curveSegments: 3 })
  const rotation = alongX ? (pad.x < 0 ? Math.PI : 0) : -Math.sign(pad.z) * Math.PI / 2
  lead.translate(0, 0, -stripWidth / 2).rotateY(rotation).translate(pad.x, 0, pad.z)
  builder.add(context.materials.tin, lead)
}

// 识别单侧三个引脚、对侧一个宽散热片的布局，不能只凭芯片型号推断封装。
export function tabLayout(pads) {
  if (pads.length !== 4 || pads.some(p => p.through)) return null
  const sorted = [...pads].sort((a, b) => b.w * b.h - a.w * a.h)
  const [tab, ...pins] = sorted
  if (tab.w * tab.h < pins[0].w * pins[0].h * 1.5) return null
  const alongX = Math.abs(tab.x) > Math.abs(tab.z)
  const across = alongX ? 'x' : 'z'
  const along = alongX ? 'z' : 'x'
  if (pins.some(p => p[across] * tab[across] >= 0 || Math.abs(p[across] - pins[0][across]) > 0.18)) return null
  pins.sort((a, b) => a[along] - b[along])
  const pitch = (pins[2][along] - pins[0][along]) / 2
  if (pitch < 0.3 || Math.abs(tab[along] - pins[1][along]) > pitch * 0.25) return null
  return { tab, alongX, pitch }
}

// 焊料沿端帽外侧向焊盘过渡，避免占满焊盘或浮在阻焊层上。
export function addFillets(builder, material, frame, padLength, length, width, height) {
  const run = (frame.pitch - length) / 2 + padLength * 0.39
  if (run < 0.035) return
  const rise = Math.min(height * 0.72, run * 0.9)
  const shape = new THREE.Shape()
  shape.moveTo(-0.01, 0)
  shape.lineTo(run, 0)
  shape.lineTo(run, 0.025)
  shape.quadraticCurveTo(run * 0.16, 0.04, -0.01, rise)
  shape.closePath()
  const depth = width * 0.93
  const right = new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 4, bevelEnabled: false })
  right.translate(length / 2, 0.012, -depth / 2)
  const left = right.clone().rotateY(Math.PI)
  builder.add(material, right, frame.matrix)
  builder.add(material, left, frame.matrix)
}
