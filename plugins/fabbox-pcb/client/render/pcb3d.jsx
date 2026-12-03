/**
 * PCB 3D 视图：Three.js 板级 3D。
 *
 * 器件不是简单的"包围盒"：按封装标识分类（电阻/电容/电感/保险丝/LED/二极管/排针/IC/按键），
 * 用程序化几何画出本体、金属端子、引脚、丝印与位号，避免引入体积过大的第三方 3D 查看器依赖；板体按 bbox 挤出，
 * 顶层/底层铜与焊盘、丝印线、钻孔都来自解析后的 KiCad 工程数据。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Icon } from '../icons.jsx'

const COLORS = {
  board: 0x0d5c3a,
  boardEdge: 0x0a3d27,
  copperTop: 0xc83434,
  copperBottom: 0x2f6fb5,
  pad: 0xd8b04a,
  hole: 0x0a0f14,
  silk: 0xe8edf5,
  via: 0xb9c2cf,
  bodyDark: 0x1b1f26,
  bodyGray: 0x2a3039,
  resistor: 0x23272e,
  capacitor: 0x6b4a2f,
  inductor: 0x2e333c,
  fuse: 0xd8d2c4,
  led: 0xc0392b,
  diode: 0x1d2127,
  pin: 0xc9a227,
  housing: 0x171a1f,
  ic: 0x121417,
}

const COMPONENT_HEIGHT = {
  resistor: 0.5,
  capacitor: 0.7,
  inductor: 0.7,
  fuse: 0.7,
  led: 0.8,
  diode: 0.8,
  pinheader: 2.5,
  chip: 1.2,
  button: 1.5,
  unknown: 0.9,
}

/** 走线/焊盘/丝印这类薄片不参与投影，否则阴影贴图精度不足会把铜路糊成宽色带。 */
function markNoShadow(mesh) {
  mesh.userData.noShadow = true
  return mesh
}

function makeMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...options })
}

/** 阻焊层纹理：绿色底 + 轻微噪点，避免大块纯色显得像塑料。 */
function createMaskTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = '#0d5c3a'
  context.fillRect(0, 0, 256, 256)
  for (let index = 0; index < 2600; index += 1) {
    const alpha = 0.02 + Math.random() * 0.05
    context.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(0,0,0,' + alpha + ')'
    context.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(3, 2)
  return texture
}

function disposeGroup(group) {
  if (!group) return
  group.traverse((child) => {
    if (child.geometry) child.geometry.dispose()
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach((item) => item.dispose())
      else child.material.dispose()
      if (child.material.map) child.material.map.dispose()
    }
  })
  group.clear()
}

function classifyFootprint(footprint) {
  const text = String((footprint && footprint.libId) || '').toLowerCase()
  const ref = String((footprint && footprint.ref) || '').toUpperCase()
  if (/pin_?header|pinrow|connector|header/.test(text) || ref.startsWith('J')) return 'pinheader'
  if (/led/.test(text) || ref.startsWith('D')) return 'led'
  if (/diode/.test(text)) return 'diode'
  if (/fuse/.test(text) || ref.startsWith('F')) return 'fuse'
  if (/capacitor|cap_|_cap\b|cap\d/.test(text) || ref.startsWith('C')) return 'capacitor'
  if (/inductor|ind_|_ind\b/.test(text) || ref.startsWith('L')) return 'inductor'
  if (/resistor|res_|_res\b|res\d/.test(text) || ref.startsWith('R')) return 'resistor'
  if (/button|switch|sw_/.test(text) || ref.startsWith('SW') || ref.startsWith('S')) return 'button'
  if (/chip|ic_|soic|qfn|tssop|opamp|mcu|regulator|u\d/.test(text) || ref.startsWith('U')) return 'chip'
  return 'unknown'
}

function spriteLabel(text, widthMm = 3.2) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) return null
  context.clearRect(0, 0, 128, 64)
  context.font = '600 30px -apple-system, BlinkMacSystemFont, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = 'rgba(9,14,20,0.55)'
  context.fillRect(8, 15, 112, 34)
  context.fillStyle = '#eef3fb'
  context.fillText(String(text || '').slice(0, 7), 64, 33)
  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0.92 }))
  sprite.scale.set(widthMm, widthMm / 2, 1)
  return sprite
}

/** 板体：按 bbox 做圆角矩形并挤出板厚。 */
function buildBoard(group, board) {
  const bbox = board.bbox || { w: 40, h: 30 }
  const thickness = Math.max(0.4, Number(board.thicknessMm) || 1.6)
  const radius = Math.min(2.5, Math.min(bbox.w, bbox.h) * 0.06)
  const shape = new THREE.Shape()
  const x = -bbox.w / 2
  const y = -bbox.h / 2
  shape.moveTo(x + radius, y)
  shape.lineTo(x + bbox.w - radius, y)
  shape.quadraticCurveTo(x + bbox.w, y, x + bbox.w, y + radius)
  shape.lineTo(x + bbox.w, y + bbox.h - radius)
  shape.quadraticCurveTo(x + bbox.w, y + bbox.h, x + bbox.w - radius, y + bbox.h)
  shape.lineTo(x + radius, y + bbox.h)
  shape.quadraticCurveTo(x, y + bbox.h, x, y + bbox.h - radius)
  shape.lineTo(x, y + radius)
  shape.quadraticCurveTo(x, y, x + radius, y)
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 })
  const maskTexture = createMaskTexture()
  const mesh = new THREE.Mesh(geometry, makeMaterial(COLORS.board, { roughness: 0.55, metalness: 0.05, map: maskTexture || null }))
  mesh.rotation.x = -Math.PI / 2
  // 板体局部坐标以板中心为原点，此处放回页面坐标，方便与绝对坐标的图元一起被整体平移
  mesh.position.set(bbox.x + bbox.w / 2, -thickness / 2, bbox.y + bbox.h / 2)
  group.add(mesh)
  // 板边高亮
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: COLORS.boardEdge, transparent: true, opacity: 0.9 }),
  )
  edges.rotation.copy(mesh.rotation)
  edges.position.copy(mesh.position)
  group.add(edges)
  return thickness
}

function addTrack(group, track, thickness, mode) {
  const top = !String(track.layer || 'F.Cu').startsWith('B.')
  const dx = track.x2 - track.x1
  const dz = track.y2 - track.y1
  const length = Math.hypot(dx, dz)
  if (length <= 0.01) return
  const width = Math.max(0.08, Number(track.width) || 0.25)
  // 真实外观：铜箔在阻焊层下面，只微微凸起、带一点油墨光泽；线路视图才画红/蓝铜。
  const realistic = mode !== 'copper'
  const height = realistic ? 0.025 : 0.05
  const material = realistic
    ? makeMaterial(0x0f6a41, { metalness: 0.12, roughness: 0.28 })
    : makeMaterial(top ? COLORS.copperTop : COLORS.copperBottom, { metalness: 0.35, roughness: 0.5 })
  const y = top ? thickness / 2 + height / 2 : -thickness / 2 - height / 2
  const mesh = markNoShadow(new THREE.Mesh(new THREE.BoxGeometry(length, height, width), material))
  mesh.position.set((track.x1 + track.x2) / 2, y, (track.y1 + track.y2) / 2)
  mesh.rotation.y = -Math.atan2(dz, dx)
  group.add(mesh)
  // 每段端点补圆形铜盘：折角处两段交接不再出现缺口，线段端头也变成圆角。
  const capGeometry = new THREE.CylinderGeometry(width / 2, width / 2, height, 14)
  for (const point of [{ x: track.x1, y: track.y1 }, { x: track.x2, y: track.y2 }]) {
    const cap = markNoShadow(new THREE.Mesh(capGeometry, material))
    cap.position.set(point.x, y, point.y)
    group.add(cap)
  }
}

function addPad(group, pad, thickness) {
  const top = !String(pad.layer || 'F.Cu').startsWith('B.')
  const width = Math.max(0.15, Number(pad.w) || 0.5)
  const depth = Math.max(0.15, Number(pad.h) || 0.5)
  const y = (top ? 1 : -1) * (thickness / 2 + 0.035)
  const material = makeMaterial(COLORS.pad, { metalness: 0.65, roughness: 0.35 })
  let mesh
  if (pad.shape === 'circle' || pad.shape === 'oval') {
    const radius = Math.max(width, depth) / 2
    mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.06, 24), material)
  } else {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), material)
    if (Number(pad.angle)) mesh.rotation.y = -(Number(pad.angle) * Math.PI) / 180
  }
  markNoShadow(mesh)
  mesh.position.set(pad.x, y, pad.y)
  group.add(mesh)
  if (Number(pad.drill) > 0) {
    const drill = Math.max(0.2, Number(pad.drill))
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(drill / 2, drill / 2, thickness + 0.3, 20), makeMaterial(COLORS.hole, { roughness: 1 }))
    hole.position.set(pad.x, 0, pad.y)
    group.add(hole)
  }
}

function addSilkLine(group, item, thickness) {
  const dx = item.x2 - item.x1
  const dz = item.y2 - item.y1
  const length = Math.hypot(dx, dz)
  if (length <= 0.01) return
  const width = Math.max(0.08, Number(item.width) || 0.12)
  const mesh = markNoShadow(new THREE.Mesh(new THREE.BoxGeometry(length, 0.02, width), makeMaterial(COLORS.silk, { roughness: 0.9, metalness: 0 })))
  mesh.position.set((item.x1 + item.x2) / 2, thickness / 2 + 0.015, (item.y1 + item.y2) / 2)
  mesh.rotation.y = -Math.atan2(dz, dx)
  group.add(mesh)
}

function addEndCap(group, x, z, width, depth, height, material, yCenter) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
  mesh.position.set(x, yCenter, z)
  group.add(mesh)
}

function addFootprint(group, footprint, pads, thickness) {
  const bbox = footprint.bbox
  if (!bbox || !(bbox.w > 0) || !(bbox.h > 0)) return
  const kind = classifyFootprint(footprint)
  const height = COMPONENT_HEIGHT[kind] || COMPONENT_HEIGHT.unknown
  const cx = bbox.x + bbox.w / 2
  const cz = bbox.y + bbox.h / 2
  const w = Math.max(0.4, bbox.w)
  const d = Math.max(0.35, bbox.h)
  const baseY = thickness / 2
  // 属于该封装的焊盘（用于引脚/端子位置）
  const nearPads = pads.filter((pad) => Math.abs(pad.x - cx) <= Math.max(1.2, w / 2 + 0.8) && Math.abs(pad.y - cz) <= Math.max(1.2, d / 2 + 0.8))
  if (kind === 'pinheader') {
    const housingHeight = Math.max(2.0, height)
    const housing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, housingHeight, d + 0.5), makeMaterial(COLORS.housing, { roughness: 0.85 }))
    housing.position.set(cx, baseY + housingHeight / 2, cz)
    group.add(housing)
    for (const pad of nearPads) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.4, 12), makeMaterial(COLORS.pin, { metalness: 0.7, roughness: 0.3 }))
      pin.position.set(pad.x, baseY + 2.2, pad.y)
      group.add(pin)
      const pinTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), makeMaterial(COLORS.pin, { metalness: 0.7, roughness: 0.3 }))
      pinTop.position.set(pad.x, baseY + 3.4, pad.y)
      group.add(pinTop)
    }
    return
  }
  if (kind === 'chip') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), makeMaterial(COLORS.ic, { roughness: 0.6 }))
    body.position.set(cx, baseY + height / 2, cz)
    group.add(body)
    const pinMaterial = makeMaterial(COLORS.pin, { metalness: 0.7, roughness: 0.35 })
    for (const pad of nearPads) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.5), pinMaterial)
      pin.position.set(pad.x, baseY + 0.11, pad.y)
      group.add(pin)
    }
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), makeMaterial(COLORS.silk, { roughness: 0.9 }))
    marker.position.set(bbox.x + w * 0.18, baseY + height + 0.02, bbox.y + d * 0.18)
    group.add(marker)
    return
  }
  if (kind === 'button') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), makeMaterial(COLORS.housing, { roughness: 0.85 }))
    body.position.set(cx, baseY + 0.45, cz)
    group.add(body)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.32, Math.min(w, d) * 0.32, 1.1, 20), makeMaterial(COLORS.bodyGray, { roughness: 0.7 }))
    cap.position.set(cx, baseY + 1.35, cz)
    group.add(cap)
    return
  }
  // 两脚贴片器件（电阻/电容/电感/保险丝/LED/二极管）
  const bodyColors = {
    resistor: COLORS.resistor,
    capacitor: COLORS.capacitor,
    inductor: COLORS.inductor,
    fuse: COLORS.fuse,
    led: COLORS.led,
    diode: COLORS.diode,
    unknown: COLORS.bodyGray,
  }
  const bodyHeight = kind === 'capacitor' ? Math.max(0.6, height) : Math.max(0.35, Math.min(1.1, height))
  const bodyMaterial = makeMaterial(bodyColors[kind] || COLORS.bodyGray, {
    roughness: kind === 'led' ? 0.25 : 0.6,
    metalness: 0.05,
    ...(kind === 'led' ? { emissive: 0x5a1210, emissiveIntensity: 0.6, transparent: true, opacity: 0.92 } : {}),
  })
  const bodyWidth = Math.max(0.25, w * 0.62)
  const body = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth, bodyHeight, d * 0.86), bodyMaterial)
  body.position.set(cx, baseY + bodyHeight / 2, cz)
  group.add(body)
  const terminalWidth = Math.max(0.12, w * 0.2)
  const terminalMaterial = makeMaterial(0xc9ccd2, { metalness: 0.75, roughness: 0.3 })
  addEndCap(group, cx - bodyWidth / 2 - terminalWidth / 2 + 0.02, cz, terminalWidth, d * 0.9, Math.max(0.16, bodyHeight * 0.55), terminalMaterial, baseY + Math.max(0.16, bodyHeight * 0.55) / 2)
  addEndCap(group, cx + bodyWidth / 2 + terminalWidth / 2 - 0.02, cz, terminalWidth, d * 0.9, Math.max(0.16, bodyHeight * 0.55), terminalMaterial, baseY + Math.max(0.16, bodyHeight * 0.55) / 2)
  if (kind === 'diode' || kind === 'led') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, bodyHeight * 0.7, d * 0.88), makeMaterial(0xdfe4ec, { roughness: 0.8 }))
    stripe.position.set(cx + bodyWidth / 2 - 0.14, baseY + bodyHeight / 2, cz)
    group.add(stripe)
  }
  const label = spriteLabel(footprint.ref, Math.min(3.2, Math.max(2.0, w * 0.85)))
  if (label) {
    label.position.set(cx, baseY + bodyHeight + 1.2, cz)
    group.add(label)
  }
}

/** 构建整个 3D 场景内容。 */
export function buildBoardGroup(model, mode = 'realistic') {
  const group = new THREE.Group()
  const board = (model && model.board) || {}
  const thickness = buildBoard(group, board)
  const items = (model && model.pcb && model.pcb.items) || []
  const footprints = (model && model.pcb && model.pcb.footprints) || []
  const cx = (board.bbox ? board.bbox.x + board.bbox.w / 2 : 0)
  const cz = (board.bbox ? board.bbox.y + board.bbox.h / 2 : 0)
  // 场景坐标以板中心为原点
  group.position.set(-cx, 0, -cz)
  const pads = []
  for (const item of items) {
    if (item.t === 'line') {
      if (item.layer === 'F.Cu' || item.layer === 'B.Cu') addTrack(group, item, thickness, mode)
      else if (item.layer === 'F.SilkS' || item.layer === 'B.SilkS') addSilkLine(group, item, thickness)
    } else if (item.t === 'pad') pads.push(item)
    else if (item.t === 'via') {
      const radius = Math.max(0.15, (Number(item.size) || 0.6) / 2)
      const via = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness + 0.15, 16), makeMaterial(COLORS.via, { metalness: 0.6, roughness: 0.3 }))
      via.position.set(item.x, 0, item.y)
      group.add(via)
    }
  }
  for (const pad of pads) addPad(group, pad, thickness)
  for (const footprint of footprints) addFootprint(group, footprint, pads, thickness)
  return { group, bbox: board.bbox || { w: 40, h: 30 }, thickness }
}

export function Pcb3DCanvas({ model }) {
  const mountRef = useRef(null)
  const stateRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [view, setView] = useState('iso')
  const [mode, setMode] = useState('realistic')

  const applyView = useCallback((next) => {
    const state = stateRef.current
    if (!state) return
    const { camera, target, radius } = state
    const presets = {
      iso: { theta: Math.PI / 4, phi: Math.PI / 3.1, distance: radius * 2.3 },
      top: { theta: 0, phi: 0.02, distance: radius * 2.1 },
      bottom: { theta: 0, phi: Math.PI - 0.02, distance: radius * 2.1 },
    }
    const preset = presets[next] || presets.iso
    state.theta = preset.theta
    state.phi = preset.phi
    state.distance = preset.distance
    const sinPhi = Math.sin(state.phi)
    camera.position.set(
      target.x + state.distance * sinPhi * Math.sin(state.theta),
      target.y + state.distance * Math.cos(state.phi),
      target.z + state.distance * sinPhi * Math.cos(state.theta),
    )
    camera.up.set(0, 0, -1)
    camera.lookAt(target)
    setView(next)
  }, [])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' })
    } catch (creationError) {
      setError('当前环境不支持 WebGL，3D 视图不可用。')
      return undefined
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 420)
    renderer.setClearColor(0x0c1117, 1)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog(0x0c1117, 260, 900)
    const camera = new THREE.PerspectiveCamera(38, (mount.clientWidth || 640) / (mount.clientHeight || 420), 0.1, 5000)
    camera.up.set(0, 0, -1)
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x0a1218, 1.4))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(80, 160, 60)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.near = 10
    key.shadow.camera.far = 500
    key.shadow.camera.left = -80
    key.shadow.camera.right = 80
    key.shadow.camera.top = 80
    key.shadow.camera.bottom = -80
    scene.add(key)
    const tightenShadow = (extent) => {
      const half = Math.max(12, extent * 0.75)
      key.shadow.camera.left = -half
      key.shadow.camera.right = half
      key.shadow.camera.top = half
      key.shadow.camera.bottom = -half
      key.shadow.camera.updateProjectionMatrix()
    }
    const fill = new THREE.DirectionalLight(0xa9c2e8, 0.9)
    fill.position.set(-120, 90, -70)
    scene.add(fill)

    const built = buildBoardGroup(model, mode)
    scene.add(built.group)
    // 地面阴影承接
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.28 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -Math.max(1.2, built.thickness / 2 + 0.6) - 0.4
    ground.receiveShadow = true
    scene.add(ground)
    built.group.traverse((child) => {
      if (!child.isMesh) return
      child.castShadow = !child.userData.noShadow
      child.receiveShadow = !child.userData.noShadow
    })
    tightenShadow(Math.max(built.bbox.w, built.bbox.h))

    const target = new THREE.Vector3(0, 0.4, 0)
    const radius = Math.max(12, (Math.hypot(built.bbox.w, built.bbox.h) / 2) * 1.15)
    const state = { camera, target, radius, theta: Math.PI / 4, phi: Math.PI / 3.1, distance: radius * 2.3, dragging: false, lastX: 0, lastY: 0 }
    stateRef.current = state
    const sinPhi = Math.sin(state.phi)
    camera.position.set(target.x + state.distance * sinPhi * Math.sin(state.theta), target.y + state.distance * Math.cos(state.phi), target.z + state.distance * sinPhi * Math.cos(state.theta))
    camera.lookAt(target)

    const onPointerDown = (event) => {
      state.dragging = true
      state.lastX = event.clientX
      state.lastY = event.clientY
      renderer.domElement.setPointerCapture?.(event.pointerId)
    }
    const onPointerMove = (event) => {
      if (!state.dragging) return
      const dx = event.clientX - state.lastX
      const dy = event.clientY - state.lastY
      state.lastX = event.clientX
      state.lastY = event.clientY
      state.theta -= dx * 0.008
      state.phi = Math.min(Math.PI - 0.02, Math.max(0.02, state.phi - dy * 0.006))
      const sin = Math.sin(state.phi)
      camera.position.set(target.x + state.distance * sin * Math.sin(state.theta), target.y + state.distance * Math.cos(state.phi), target.z + state.distance * sin * Math.cos(state.theta))
      camera.lookAt(target)
    }
    const onPointerUp = () => { state.dragging = false }
    const onWheel = (event) => {
      event.preventDefault()
      state.distance = Math.min(radius * 12, Math.max(radius * 0.35, state.distance * (event.deltaY > 0 ? 1.12 : 0.9)))
      const sin = Math.sin(state.phi)
      camera.position.set(target.x + state.distance * sin * Math.sin(state.theta), target.y + state.distance * Math.cos(state.phi), target.z + state.distance * sin * Math.cos(state.theta))
      camera.lookAt(target)
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointerleave', onPointerUp)
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false })

    const resize = () => {
      const width = mount.clientWidth || 640
      const height = mount.clientHeight || 420
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(mount)
    resize()

    let frame = 0
    const animate = () => {
      frame = requestAnimationFrame(animate)
      renderer.render(scene, camera)
    }
    animate()
    setReady(true)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('pointerleave', onPointerUp)
      renderer.domElement.removeEventListener('wheel', onWheel)
      disposeGroup(built.group)
      ground.geometry.dispose()
      ground.material.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
      stateRef.current = null
    }
  }, [model, mode])

  if (error) {
    return (
      <div className="fpcb-3d fpcb-3d--error">
        <Icon name="alert-circle" size={26} />
        <strong>3D 视图不可用</strong>
        <span>{error}</span>
      </div>
    )
  }

  return (
    <div className="fpcb-3d">
      <div ref={mountRef} className="fpcb-3d-stage" aria-label="PCB 3D 预览" />
      <div className="fpcb-3d-tools" role="group" aria-label="3D 视图操作">
        <button type="button" className={'fpcb-3d-tool' + (view === 'iso' ? ' is-on' : '')} onClick={() => applyView('iso')}>等轴测</button>
        <button type="button" className={'fpcb-3d-tool' + (view === 'top' ? ' is-on' : '')} onClick={() => applyView('top')}>顶视</button>
        <button type="button" className={'fpcb-3d-tool' + (view === 'bottom' ? ' is-on' : '')} onClick={() => applyView('bottom')}>底视</button>
        <button type="button" className="fpcb-3d-tool" onClick={() => applyView('iso')}>适配</button>
        <span className="fpcb-3d-sep" aria-hidden="true" />
        <button type="button" className={'fpcb-3d-tool' + (mode === 'realistic' ? ' is-on' : '')} onClick={() => setMode('realistic')} title="按成品板外观显示：铜箔在阻焊层下">成品外观</button>
        <button type="button" className={'fpcb-3d-tool' + (mode === 'copper' ? ' is-on' : '')} onClick={() => setMode('copper')} title="透出铜层：顶层红 / 底层蓝">铜层视图</button>
      </div>
      <div className="fpcb-3d-foot">
        <span>{ready ? '拖拽旋转 · 滚轮缩放 · 双击复位' : '正在构建 3D 场景…'}</span>
        <span className="fpcb-3d-legend">
          <i className="is-board" />板体
          {mode === 'copper'
            ? <React.Fragment><i className="is-top" />顶层铜<i className="is-bottom" />底层铜</React.Fragment>
            : <React.Fragment><i className="is-top" />铜箔（阻焊下）</React.Fragment>}
          <i className="is-part" />器件
        </span>
      </div>
    </div>
  )
}

export default Pcb3DCanvas
