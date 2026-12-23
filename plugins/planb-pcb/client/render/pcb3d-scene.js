/**
 * PCB 3D 场景构建：板框、阻焊、全铜层、丝印、器件、图层与网络高亮数据。
 * 成品 / 图层 / 分层三套视图共用同一份几何，图层显隐、炸开与高亮只改材质与分组变换。
 */
import * as THREE from 'three'
import { HIGHLIGHT_COLOR, isCopperLayerName, isSilkLayerName, layerColor, layerDisplayName, sortCopperLayerNames } from './layer-style.js'
import { countLayerItems, copperSpan, mountedFootprints } from './layer-inspector.js'
import {
  TOP,
  BOTTOM,
  clampNumber,
  roundedRectLoop,
  ellipseLoop,
  circleLoop,
  flatShapeGeometry,
  loopArea,
  pointInLoop,
  createGeometryCollector,
  createTextStore,
  flatTextMesh,
  mergeGeometryList,
  layerSignFor,
} from './pcb3d-geometry.js'
import { createComponentMaterials, buildFootprintComponent } from './pcb3d-components.js'

export const PCB_MASK_COLORS = [
  { id: 'green', label: '绿色阻焊', hex: '#0d5a37' },
  { id: 'blue', label: '蓝色阻焊', hex: '#123f7c' },
  { id: 'black', label: '黑色阻焊', hex: '#171b21' },
  { id: 'red', label: '红色阻焊', hex: '#7b1a22' },
  { id: 'white', label: '白色阻焊', hex: '#cfcfc4' },
  { id: 'purple', label: '紫色阻焊', hex: '#3e2a6d' },
]

export const DEFAULT_MASK_COLOR = PCB_MASK_COLORS[0].hex

const TRACK_HEIGHT = 0.035
const PAD_HEIGHT = 0.05
const ZONE_HEIGHT = 0.018
const SILK_HEIGHT = 0.02
const PLATE_THICKNESS = 0.16

export function isOuterCopper(name) {
  return name === 'F.Cu' || name === 'B.Cu'
}

function resolveBbox(board, items) {
  const raw = board && board.bbox
  if (raw && Number(raw.w) > 0 && Number(raw.h) > 0) {
    return { x: Number(raw.x) || 0, y: Number(raw.y) || 0, w: Number(raw.w), h: Number(raw.h) }
  }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const track = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  for (const item of items || []) {
    if (!item) continue
    if (Array.isArray(item.points)) for (const point of item.points) track(Number(point[0]), Number(point[1]))
    if (Number.isFinite(Number(item.x)) && Number.isFinite(Number(item.y))) track(Number(item.x), Number(item.y))
    if (Number.isFinite(Number(item.x1))) track(Number(item.x1), Number(item.y1))
    if (Number.isFinite(Number(item.x2))) track(Number(item.x2), Number(item.y2))
    if (Number.isFinite(Number(item.cx))) track(Number(item.cx), Number(item.cy))
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 40, h: 30 }
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) }
}

/** 3D 图层列表：铜层从顶层到底层，丝印按顶层/底层排列，附各层图元计数。 */
export function listPcb3DLayers(model) {
  const board = (model && model.board) || {}
  const items = model && model.pcb && Array.isArray(model.pcb.items) ? model.pcb.items : []
  const copperPool = []
  const silkPool = []
  for (const layer of Array.isArray(board.layers) ? board.layers : []) {
    if (!layer || !layer.name) continue
    if (isCopperLayerName(layer.name)) copperPool.push(layer.name)
    else if (isSilkLayerName(layer.name)) silkPool.push(layer.name)
  }
  for (const row of Array.isArray(board.stackup) ? board.stackup : []) {
    if (row && row.type === 'copper' && row.name) copperPool.push(row.name)
  }
  for (const item of items) {
    if (!item) continue
    if (isCopperLayerName(item.layer)) copperPool.push(item.layer)
    else if (isSilkLayerName(item.layer)) silkPool.push(item.layer)
  }
  let copper = sortCopperLayerNames(copperPool)
  if (!copper.length) copper = ['F.Cu', 'B.Cu']
  const silk = []
  for (const name of silkPool) if (!silk.includes(name)) silk.push(name)
  silk.sort((left, right) => {
    const leftTop = String(left).startsWith('F.') ? 0 : 1
    const rightTop = String(right).startsWith('F.') ? 0 : 1
    return leftTop - rightTop || String(left).localeCompare(String(right))
  })
  const counts = countLayerItems(items, copper)
  const rows = []
  for (const name of copper) {
    rows.push({ name, kind: 'copper', label: layerDisplayName(name), color: layerColor(name, 'copper'), count: counts.get(name) || 0 })
  }
  for (const name of silk) {
    rows.push({ name, kind: 'silkscreen', label: layerDisplayName(name), color: layerColor(name, 'silkscreen'), count: counts.get(name) || 0 })
  }
  return { rows, copper, silk }
}

function sampleArcPoints(item, segments = 30) {
  const sx = Number(item.sx)
  const sy = Number(item.sy)
  const mx = Number(item.mx)
  const my = Number(item.my)
  const ex = Number(item.ex)
  const ey = Number(item.ey)
  if (![sx, sy, mx, my, ex, ey].every(Number.isFinite)) return []
  const denominator = 2 * (sx * (my - ey) + mx * (ey - sy) + ex * (sy - my))
  if (Math.abs(denominator) < 1e-9) return [[sx, sy], [mx, my], [ex, ey]]
  const s2 = sx * sx + sy * sy
  const m2 = mx * mx + my * my
  const e2 = ex * ex + ey * ey
  const centerX = (s2 * (my - ey) + m2 * (ey - sy) + e2 * (sy - my)) / denominator
  const centerY = (s2 * (ex - mx) + m2 * (sx - ex) + e2 * (mx - sx)) / denominator
  const radius = Math.hypot(sx - centerX, sy - centerY)
  const tau = Math.PI * 2
  const normalize = (angle) => ((angle % tau) + tau) % tau
  const startAngle = Math.atan2(sy - centerY, sx - centerX)
  const midAngle = Math.atan2(my - centerY, mx - centerX)
  const endAngle = Math.atan2(ey - centerY, ex - centerX)
  const midDelta = normalize(midAngle - startAngle)
  const endDelta = normalize(endAngle - startAngle)
  if (endDelta < 1e-9) return [[sx, sy], [mx, my], [ex, ey]]
  let sweep = endDelta
  if (midDelta > endDelta) sweep = endDelta - tau
  const count = Math.max(6, Math.min(48, segments))
  const points = []
  for (let index = 0; index <= count; index += 1) {
    const angle = startAngle + (sweep * index) / count
    points.push([centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius])
  }
  return points
}

function closePoint(a, b, tolerance) {
  return Math.hypot(Number(a[0]) - Number(b[0]), Number(a[1]) - Number(b[1])) <= tolerance
}

function cleanLoop(points, tolerance = 0.02) {
  const result = []
  for (const point of points || []) {
    const x = Number(point[0])
    const y = Number(point[1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    if (result.length && closePoint(result[result.length - 1], [x, y], tolerance)) continue
    result.push([x, y])
  }
  if (result.length > 2 && closePoint(result[0], result[result.length - 1], tolerance)) result.pop()
  return result
}

function collectEdgeLoops(items) {
  const loops = []
  const opened = []
  for (const item of items || []) {
    if (!item || item.layer !== 'Edge.Cuts') continue
    if (item.t === 'line') {
      const a = [Number(item.x1), Number(item.y1)]
      const b = [Number(item.x2), Number(item.y2)]
      if (Number.isFinite(a[0]) && Number.isFinite(b[0]) && !closePoint(a, b, 0.0001)) opened.push([a, b])
    } else if (item.t === 'arc') {
      const points = sampleArcPoints(item, 36)
      if (points.length >= 2) opened.push(points)
    } else if (item.t === 'circle') {
      const radius = Math.abs(Number(item.r) || 0)
      if (radius > 0.01) {
        const cx = Number.isFinite(Number(item.cx)) ? Number(item.cx) : Number(item.x)
        const cy = Number.isFinite(Number(item.cy)) ? Number(item.cy) : Number(item.y)
        loops.push(circleLoop(radius, 40).map(([x, y]) => [x + cx, y + cy]))
      }
    } else if (item.t === 'rect') {
      const x = Number(item.x)
      const y = Number(item.y)
      const w = Number(item.w)
      const h = Number(item.h)
      if ([x, y, w, h].every(Number.isFinite) && w > 0 && h > 0) {
        loops.push([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])
      }
    } else if (item.t === 'poly') {
      const points = Array.isArray(item.points) ? item.points.map((point) => [Number(point[0]), Number(point[1])]) : []
      if (points.length < 2) continue
      const first = points[0]
      const last = points[points.length - 1]
      if (points.length >= 3 && (first[0] === last[0] && first[1] === last[1] || closePoint(first, last, 0.05))) {
        loops.push(points)
      } else if (item.fill) {
        loops.push(points)
      } else {
        opened.push(points)
      }
    }
  }
  const tolerance = 0.05
  while (opened.length) {
    let chain = opened.shift().slice()
    let progressed = true
    while (progressed) {
      progressed = false
      if (chain.length >= 4 && closePoint(chain[0], chain[chain.length - 1], tolerance)) {
        loops.push(cleanLoop(chain.slice(0, -1)))
        chain = null
        break
      }
      const head = chain[0]
      const tail = chain[chain.length - 1]
      let matched = -1
      let mode = ''
      for (let index = 0; index < opened.length; index += 1) {
        const segment = opened[index]
        const start = segment[0]
        const end = segment[segment.length - 1]
        if (closePoint(tail, start, tolerance)) { matched = index; mode = 'tailHead'; break }
        if (closePoint(tail, end, tolerance)) { matched = index; mode = 'tailTail'; break }
        if (closePoint(head, end, tolerance)) { matched = index; mode = 'headTail'; break }
        if (closePoint(head, start, tolerance)) { matched = index; mode = 'headHead'; break }
      }
      if (matched < 0) break
      const segment = opened.splice(matched, 1)[0]
      if (mode === 'tailHead') chain = chain.concat(segment.slice(1))
      else if (mode === 'tailTail') chain = chain.concat(segment.slice(0, -1).reverse())
      else if (mode === 'headTail') chain = segment.slice(0, -1).concat(chain)
      else chain = segment.slice(1).reverse().concat(chain)
      progressed = true
    }
    if (chain && chain.length >= 4 && closePoint(chain[0], chain[chain.length - 1], tolerance)) {
      loops.push(cleanLoop(chain.slice(0, -1)))
    }
  }
  return loops.filter((loop) => loop.length >= 3 && Math.abs(loopArea(loop)) > 0.02)
}

function buildBoardShapeData(items, bbox, cx, cz) {
  const loops = collectEdgeLoops(items)
    .map((loop) => cleanLoop(loop.map(([x, y]) => [Number(x) - cx, Number(y) - cz])))
    .filter((loop) => loop.length >= 3 && Math.abs(loopArea(loop)) > 0.02)
  const outers = []
  const sorted = loops.slice().sort((left, right) => Math.abs(loopArea(right)) - Math.abs(loopArea(left)))
  for (const loop of sorted) {
    const area = Math.abs(loopArea(loop))
    let owner = null
    for (const outer of outers) {
      if (area < Math.abs(loopArea(outer.loop)) && pointInLoop(loop[0], outer.loop)) {
        owner = outer
        break
      }
    }
    if (owner) owner.holes.push(loop)
    else outers.push({ loop, holes: [] })
  }
  if (!outers.length) {
    const w = Math.max(1, bbox.w)
    const h = Math.max(1, bbox.h)
    outers.push({ loop: roundedRectLoop(w, h, Math.min(2.5, Math.min(w, h) * 0.06), 6), holes: [] })
  }
  return { outers }
}

function createBoardGeometry(shapeData, height, sign = TOP) {
  const shapes = []
  const toY = (value) => (sign === TOP ? -value : value)
  for (const outer of shapeData.outers) {
    const shape = new THREE.Shape()
    outer.loop.forEach((point, index) => {
      const x = Number(point[0])
      const y = toY(Number(point[1]))
      if (index === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    })
    shape.closePath()
    for (const hole of outer.holes) {
      const path = new THREE.Path()
      hole.forEach((point, index) => {
        const x = Number(point[0])
        const y = toY(Number(point[1]))
        if (index === 0) path.moveTo(x, y)
        else path.lineTo(x, y)
      })
      path.closePath()
      shape.holes.push(path)
    }
    shapes.push(shape)
  }
  if (!shapes.length) return null
  const geometry = new THREE.ExtrudeGeometry(shapes, { depth: height, bevelEnabled: false, curveSegments: 4, steps: 1 })
  geometry.rotateX(sign === TOP ? -Math.PI / 2 : Math.PI / 2)
  return geometry
}

function hexToRgb(hex) {
  const text = String(hex || '').replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(text)) return { r: 13, g: 90, b: 55 }
  return { r: parseInt(text.slice(0, 2), 16), g: parseInt(text.slice(2, 4), 16), b: parseInt(text.slice(4, 6), 16) }
}

function rgbToHsl(r, g, b) {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: lightness }
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let hue = 0
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0)
  else if (max === green) hue = (blue - red) / delta + 2
  else hue = (red - green) / delta + 4
  return { h: hue / 6, s: saturation, l: lightness }
}

function hslToHex(h, s, l) {
  const hue2rgb = (p, q, t) => {
    let value = t
    if (value < 0) value += 1
    if (value > 1) value -= 1
    if (value < 1 / 6) return p + (q - p) * 6 * value
    if (value < 1 / 2) return q
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6
    return p
  }
  let red
  let green
  let blue
  if (s === 0) {
    red = l
    green = l
    blue = l
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    red = hue2rgb(p, q, h + 1 / 3)
    green = hue2rgb(p, q, h)
    blue = hue2rgb(p, q, h - 1 / 3)
  }
  const toHex = (value) => Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, '0')
  return '#' + toHex(red) + toHex(green) + toHex(blue)
}

// 阻焊下的铜箔接近阻焊色、略亮一档；直接与暖铜色混会偏灰，这里在 sRGB 色相上提亮
function maskCopperColor(maskHex) {
  const rgb = hexToRgb(maskHex)
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
  const lightness = Math.min(0.84, hsl.l + 0.045 + hsl.l * 0.15)
  const saturation = Math.min(1, hsl.s * 1.04 + 0.04)
  return new THREE.Color(hslToHex(hsl.h, saturation, lightness))
}

function computeLayerY(copperNames, stackup, thickness) {
  const top = thickness / 2
  const bottom = -thickness / 2
  const result = new Map()
  const rows = Array.isArray(stackup) ? stackup : []
  const copperRows = rows.filter((row) => row && row.type === 'copper' && copperNames.includes(row.name))
  if (copperRows.length === copperNames.length) {
    let cursor = top
    for (const row of rows) {
      const rowThickness = clampNumber(row && row.thicknessMm, 0, 20, 0)
      if (row && row.type === 'copper' && copperNames.includes(row.name)) {
        result.set(row.name, cursor - rowThickness / 2)
      }
      cursor -= rowThickness
    }
  }
  const first = copperNames[0]
  const last = copperNames[copperNames.length - 1]
  for (let index = 0; index < copperNames.length; index += 1) {
    const name = copperNames[index]
    if (name === first) result.set(name, top)
    else if (name === last) result.set(name, bottom)
    else if (!result.has(name)) {
      const fraction = copperNames.length > 1 ? index / (copperNames.length - 1) : 0.5
      result.set(name, top - thickness * (0.15 + fraction * 0.7))
    }
  }
  return result
}

function createMaskTexture(hex) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = hex
  context.fillRect(0, 0, 128, 128)
  for (let index = 0; index < 800; index += 1) {
    const alpha = 0.015 + Math.random() * 0.045
    context.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(0,0,0,' + alpha + ')'
    const size = (1 + Math.random() * 1.8).toFixed(1)
    context.fillRect(Math.random() * 128, Math.random() * 128, Number(size), Number(size))
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(0.28, 0.28)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 2
  return texture
}

function createBoardMaterials(mode, maskHex) {
  const texture = createMaskTexture(maskHex)
  const maskCap = new THREE.MeshPhysicalMaterial({
    color: texture ? 0xffffff : new THREE.Color(maskHex),
    map: texture || null,
    roughness: 0.52,
    metalness: 0.03,
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.55,
  })
  const fr4 = new THREE.MeshStandardMaterial({ color: '#6d5a37', roughness: 0.82, metalness: 0.04 })
  const ghost = new THREE.MeshPhysicalMaterial({
    color: '#7fb7cc',
    transparent: true,
    opacity: 0.07,
    roughness: 0.22,
    metalness: 0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const ghostEdge = new THREE.MeshPhysicalMaterial({
    color: '#4f7f92',
    transparent: true,
    opacity: 0.2,
    roughness: 0.35,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const plate = new THREE.MeshStandardMaterial({
    color: '#18333c',
    transparent: true,
    opacity: 0.16,
    roughness: 0.42,
    metalness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const underMask = new THREE.MeshStandardMaterial({
    color: maskCopperColor(maskHex),
    roughness: 0.48,
    metalness: 0.14,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
  })
  const viaBump = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(maskHex),
    roughness: 0.44,
    metalness: 0.06,
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
  })
  const gold = new THREE.MeshStandardMaterial({
    color: '#d8b25b',
    metalness: 0.92,
    roughness: 0.3,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  })
  const silk = new THREE.MeshStandardMaterial({ color: '#e9e6db', roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide })
  const drill = new THREE.MeshStandardMaterial({ color: '#04070a', roughness: 1, metalness: 0 })
  const owned = [maskCap, fr4, ghost, ghostEdge, plate, underMask, viaBump, gold, silk, drill]
  return {
    maskCap,
    fr4,
    ghost,
    ghostEdge,
    plate,
    underMask,
    viaBump,
    gold,
    silk,
    drill,
    dispose() {
      if (texture) texture.dispose()
      for (const material of owned) material.dispose()
    },
  }
}

function createCopperMaterials(mode, boardMaterials) {
  const cache = new Map()
  const highlight = new THREE.MeshStandardMaterial({
    color: '#ffe8bc',
    emissive: new THREE.Color(HIGHLIGHT_COLOR),
    emissiveIntensity: 1.3,
    roughness: 0.28,
    metalness: 0.35,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  const highlightZone = new THREE.MeshStandardMaterial({
    color: '#ffe8bc',
    emissive: new THREE.Color(HIGHLIGHT_COLOR),
    emissiveIntensity: 1.3,
    roughness: 0.36,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  const pulseMaterials = [highlight, highlightZone]
  function baseFor(layer, kind) {
    const key = layer + '|' + kind
    if (cache.has(key)) return cache.get(key)
    let base
    let dim
    if (mode === 'realistic') {
      if (kind === 'pad') base = boardMaterials.gold
      else if (kind === 'via') base = boardMaterials.viaBump
      else base = boardMaterials.underMask
      dim = new THREE.MeshStandardMaterial({
        color: new THREE.Color(layerColor(layer, 'copper')),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        roughness: 0.5,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    } else {
      const color = new THREE.Color(layerColor(layer, 'copper'))
      if (kind === 'zone') {
        base = new THREE.MeshStandardMaterial({
          color,
          metalness: 0.12,
          roughness: 0.5,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      } else if (kind === 'pad') {
        base = new THREE.MeshStandardMaterial({
          color: color.clone().lerp(new THREE.Color('#ffffff'), 0.22),
          metalness: 0.55,
          roughness: 0.28,
          emissive: color.clone().multiplyScalar(0.08),
          emissiveIntensity: 0.5,
          side: THREE.DoubleSide,
        })
      } else {
        base = new THREE.MeshStandardMaterial({
          color,
          metalness: 0.35,
          roughness: 0.36,
          emissive: color.clone().multiplyScalar(0.1),
          emissiveIntensity: 0.5,
          side: THREE.DoubleSide,
        })
      }
      dim = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
      cache.set(key + ':owned', { base, dim })
    }
    const entry = { base, highlight: kind === 'zone' ? highlightZone : highlight, dim }
    cache.set(key, entry)
    return entry
  }
  function dispose() {
    highlight.dispose()
    highlightZone.dispose()
    for (const [key, value] of cache.entries()) {
      if (key.endsWith(':owned')) {
        value.base.dispose()
        value.dim.dispose()
      } else if (mode === 'realistic') {
        value.dim.dispose()
      }
    }
  }
  return { baseFor, pulseMaterials, highlight, dispose }
}

function padLoopFor(pad) {
  const width = Math.max(0.05, Math.abs(Number(pad.w)) || 0.5)
  const height = Math.max(0.05, Math.abs(Number(pad.h)) || width)
  const shape = String(pad.shape || 'rect').toLowerCase()
  if (shape === 'circle') return ellipseLoop(width / 2, height / 2, 24)
  if (shape === 'oval') return roundedRectLoop(width, height, Math.min(width, height) / 2, 5)
  if (shape === 'roundrect') {
    const radius = Math.abs(Number(pad.rx)) > 0 ? Math.abs(Number(pad.rx)) : Math.min(width, height) * 0.25
    return roundedRectLoop(width, height, radius, 4)
  }
  if (shape === 'trapezoid') {
    const inset = Math.min(width, height) * 0.22
    return [[-width / 2 + inset, -height / 2], [width / 2, -height / 2], [width / 2, height / 2], [-width / 2, height / 2]]
  }
  if (shape === 'custom') return roundedRectLoop(width, height, Math.min(width, height) * 0.08, 3)
  return roundedRectLoop(width, height, 0, 1)
}

function placeFlatGeometry(geometry, x, z, angleDeg) {
  const angle = ((Number(angleDeg) || 0) * Math.PI) / 180
  if (angle) geometry.rotateY(-angle)
  geometry.translate(Number(x) || 0, 0, Number(z) || 0)
  return geometry
}

function makeFlatGeometry(loop, holes, height, sign, x, z, angleDeg) {
  const geometry = flatShapeGeometry(loop, height, sign, holes)
  return placeFlatGeometry(geometry, x, z, angleDeg)
}

function appendStroke(addGeometry, material, points, width, height, sign, options = {}) {
  const strokeWidth = Math.max(0.03, Number(width) || 0.12)
  const { closed = false, caps = true } = options
  const list = (points || []).filter((point) => Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1])))
  if (list.length < 2) return
  const y = (sign === TOP ? 1 : -1) * (height / 2)
  const segmentCount = closed ? list.length : list.length - 1
  for (let index = 0; index < segmentCount; index += 1) {
    const start = list[index]
    const end = list[(index + 1) % list.length]
    const x1 = Number(start[0])
    const z1 = Number(start[1])
    const x2 = Number(end[0])
    const z2 = Number(end[1])
    const dx = x2 - x1
    const dz = z2 - z1
    const length = Math.hypot(dx, dz)
    if (length < 0.001) continue
    const geometry = new THREE.BoxGeometry(length, height, strokeWidth)
    geometry.rotateY(-Math.atan2(dz, dx))
    geometry.translate((x1 + x2) / 2, y, (z1 + z2) / 2)
    addGeometry(material, geometry)
  }
  if (caps) {
    for (const point of list) {
      const geometry = new THREE.CylinderGeometry(strokeWidth / 2, strokeWidth / 2, height, 10)
      geometry.translate(Number(point[0]), y, Number(point[1]))
      addGeometry(material, geometry)
    }
  }
}

function graphicLoop(item) {
  if (item.t === 'rect') {
    const x = Number(item.x) || 0
    const y = Number(item.y) || 0
    const w = Number(item.w) || 0
    const h = Number(item.h) || 0
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
  }
  if (item.t === 'circle') {
    const radius = Math.abs(Number(item.r) || 0)
    if (radius <= 0) return []
    const cx = Number.isFinite(Number(item.cx)) ? Number(item.cx) : Number(item.x)
    const cy = Number.isFinite(Number(item.cy)) ? Number(item.cy) : Number(item.y)
    return circleLoop(radius, 32).map(([x, y]) => [x + cx, y + cy])
  }
  if (item.t === 'poly') {
    return Array.isArray(item.points) ? item.points.map((point) => [Number(point[0]), Number(point[1])]) : []
  }
  return []
}

function padCopperPads(pads) {
  return (pads || []).filter((pad) => pad && pad.plated !== false && (pad.through || isCopperLayerName(pad.layer)))
}

function assignFootprintPads(footprints, pads) {
  const copperPads = padCopperPads(pads)
  const byRef = new Map()
  for (const pad of copperPads) {
    if (!pad.ref) continue
    const list = byRef.get(pad.ref)
    if (list) list.push(pad)
    else byRef.set(pad.ref, [pad])
  }
  const assigned = new Map()
  const claimed = new Set()
  for (const footprint of footprints) {
    if (footprint && footprint.ref && byRef.has(footprint.ref)) {
      assigned.set(footprint, byRef.get(footprint.ref))
      for (const pad of byRef.get(footprint.ref)) claimed.add(pad)
    }
  }
  const remainingFootprints = footprints.filter((footprint) => footprint && !assigned.has(footprint))
  if (remainingFootprints.length) {
    for (const footprint of remainingFootprints) {
      const bbox = footprint.bbox
      const list = []
      if (bbox && bbox.w > 0 && bbox.h > 0) {
        for (const pad of copperPads) {
          if (claimed.has(pad) || pad.ref) continue
          const x = Number(pad.x)
          const y = Number(pad.y)
          if (x >= bbox.x - 0.5 && x <= bbox.x + bbox.w + 0.5 && y >= bbox.y - 0.5 && y <= bbox.y + bbox.h + 0.5) {
            list.push(pad)
            claimed.add(pad)
          }
        }
      }
      if (list.length) assigned.set(footprint, list)
    }
    for (const pad of copperPads) {
      if (claimed.has(pad) || pad.ref) continue
      let best = null
      let bestDistance = 12
      for (const footprint of remainingFootprints) {
        if (!footprint || !Number.isFinite(Number(footprint.x))) continue
        const distance = Math.hypot(Number(pad.x) - Number(footprint.x), Number(pad.y) - Number(footprint.y))
        if (distance < bestDistance) {
          bestDistance = distance
          best = footprint
        }
      }
      if (best) {
        const list = assigned.get(best) || []
        list.push(pad)
        assigned.set(best, list)
        claimed.add(pad)
      }
    }
  }
  return assigned
}

function footprintBBox(footprint, pads) {
  const raw = footprint && footprint.bbox
  if (raw && Number(raw.w) > 0 && Number(raw.h) > 0) {
    return { x: Number(raw.x), y: Number(raw.y), w: Number(raw.w), h: Number(raw.h) }
  }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const pad of pads || []) {
    const x = Number(pad.x)
    const y = Number(pad.y)
    const w = Math.abs(Number(pad.w)) || 0.4
    const h = Math.abs(Number(pad.h)) || 0.4
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    minX = Math.min(minX, x - w / 2)
    minY = Math.min(minY, y - h / 2)
    maxX = Math.max(maxX, x + w / 2)
    maxY = Math.max(maxY, y + h / 2)
  }
  if (!Number.isFinite(minX)) return null
  return { x: minX, y: minY, w: Math.max(0.2, maxX - minX), h: Math.max(0.2, maxY - minY) }
}

function createLayerLabel(text, color) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return null
  const fontSize = 42
  context.font = '600 ' + fontSize + 'px -apple-system, "PingFang SC", "Segoe UI", sans-serif'
  const label = String(text || '')
  const measured = Math.ceil(context.measureText(label).width)
  canvas.width = Math.max(96, measured + 68)
  canvas.height = 64
  context.fillStyle = 'rgba(8,14,20,0.82)'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = color
  context.fillRect(0, 0, 10, canvas.height)
  context.font = '600 ' + fontSize + 'px -apple-system, "PingFang SC", "Segoe UI", sans-serif'
  context.fillStyle = '#eef3fb'
  context.textAlign = 'left'
  context.textBaseline = 'middle'
  context.fillText(label, 32, canvas.height / 2 + 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  const sprite = new THREE.Sprite(material)
  const heightWorld = 2.0
  sprite.scale.set(heightWorld * (canvas.width / canvas.height), heightWorld, 1)
  sprite.center.set(1, 0.5)
  sprite.renderOrder = 30
  sprite.userData.labelTexture = texture
  return sprite
}

function disposeObjectMaterials(root) {
  const materials = new Set()
  root.traverse((object) => {
    if (object.geometry) object.geometry.dispose()
    if (object.material) {
      if (Array.isArray(object.material)) for (const material of object.material) materials.add(material)
      else materials.add(object.material)
    }
  })
  for (const material of materials) {
    if (material.map) material.map.dispose()
    if (material.userData && material.userData.labelTexture) material.userData.labelTexture.dispose()
    material.dispose()
  }
}

export function buildPcb3DScene(model, options = {}) {
  const mode = options.mode === 'layers' || options.mode === 'exploded' ? options.mode : 'realistic'
  const maskHex = /^#[0-9a-fA-F]{6}$/.test(String(options.maskColor || '')) ? String(options.maskColor) : DEFAULT_MASK_COLOR
  const board = (model && model.board) || {}
  const items = model && model.pcb && Array.isArray(model.pcb.items) ? model.pcb.items : []
  const footprints = model && model.pcb && Array.isArray(model.pcb.footprints) ? model.pcb.footprints : []
  const layerInfo = listPcb3DLayers(model)
  const copperNames = layerInfo.copper
  const bbox = resolveBbox(board, items)
  const cx = bbox.x + bbox.w / 2
  const cz = bbox.y + bbox.h / 2
  const thickness = clampNumber(board.thicknessMm, 0.4, 8, 1.6)
  const baseLayerY = computeLayerY(copperNames, board.stackup, thickness)
  const gap = Math.max(5, Math.min(8, Math.max(bbox.w, bbox.h) * 0.06 + thickness + 1.2))
  const explodeY = new Map()
  copperNames.forEach((name, index) => {
    explodeY.set(name, ((copperNames.length - 1) / 2 - index) * gap)
  })
  const displayY = (name) => (mode === 'exploded' ? explodeY.get(name) ?? 0 : baseLayerY.get(name) ?? 0)
  const topLayer = copperNames[0]
  const bottomLayer = copperNames[copperNames.length - 1]
  const topY = displayY(topLayer)
  const bottomY = displayY(bottomLayer)
  let builtCopper = mode === 'realistic' ? copperNames.filter(isOuterCopper) : copperNames.slice()
  if (mode === 'realistic' && !builtCopper.length) {
    builtCopper = [topLayer]
    if (bottomLayer !== topLayer) builtCopper.push(bottomLayer)
  }
  const modeOutward = (layer) => {
    if (mode === 'exploded') return TOP
    return layerSignFor(layer)
  }

  const textStore = createTextStore()
  const componentMaterials = createComponentMaterials()
  const boardMaterials = createBoardMaterials(mode, maskHex)
  const copperMaterials = createCopperMaterials(mode, boardMaterials)
  const shapeData = buildBoardShapeData(items, bbox, cx, cz)
  const root = new THREE.Group()
  root.name = 'pcb3d-root'
  const layerGroups = new Map()
  const copperRecords = []
  const barrelRecords = []
  const pickables = []
  const labelTextures = []

  // 板体 / 分层板
  if (mode === 'exploded') {
    const plateGeometry = createBoardGeometry(shapeData, PLATE_THICKNESS, TOP)
    if (plateGeometry) plateGeometry.translate(0, -PLATE_THICKNESS, 0)
    const plateEdges = plateGeometry ? new THREE.EdgesGeometry(plateGeometry, 28) : null
    for (const name of builtCopper) {
      const group = new THREE.Group()
      group.name = 'layer:' + name
      group.position.y = displayY(name)
      root.add(group)
      layerGroups.set(name, group)
      if (plateGeometry) {
        const plate = new THREE.Mesh(plateGeometry, boardMaterials.plate)
        plate.userData.noShadow = true
        group.add(plate)
      }
      if (plateEdges) {
        const edgeMaterial = new THREE.LineBasicMaterial({ color: layerColor(name, 'copper'), transparent: true, opacity: 0.58, depthWrite: false })
        const edges = new THREE.LineSegments(plateEdges, edgeMaterial)
        edges.userData.noShadow = true
        group.add(edges)
      }
      const label = createLayerLabel(layerDisplayName(name), layerColor(name, 'copper'))
      if (label) {
        label.position.set(-bbox.w / 2 - 1.4, 0.4, 0)
        group.add(label)
        labelTextures.push(label)
      }
    }
  } else {
    const boardGeometry = createBoardGeometry(shapeData, thickness, TOP)
    if (boardGeometry) {
      boardGeometry.translate(0, -thickness / 2, 0)
      const boardMesh = new THREE.Mesh(boardGeometry, mode === 'realistic'
        ? [boardMaterials.maskCap, boardMaterials.fr4]
        : [boardMaterials.ghost, boardMaterials.ghostEdge])
      boardMesh.userData.noShadow = mode !== 'realistic'
      if (mode === 'realistic') {
        boardMesh.castShadow = true
        boardMesh.receiveShadow = true
      }
      root.add(boardMesh)
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(boardGeometry, 26),
        new THREE.LineBasicMaterial({
          color: mode === 'realistic' ? 0x0a2016 : 0xa6d6e6,
          transparent: true,
          opacity: mode === 'realistic' ? 0.32 : 0.46,
          depthWrite: false,
        }),
      )
      edges.userData.noShadow = true
      root.add(edges)
    }
    if (mode === 'layers') {
      for (const name of builtCopper) {
        const group = new THREE.Group()
        group.name = 'layer:' + name
        group.position.y = displayY(name)
        root.add(group)
        layerGroups.set(name, group)
      }
    } else {
      for (const name of builtCopper) {
        const group = new THREE.Group()
        group.name = 'layer:' + name
        group.position.y = displayY(name)
        root.add(group)
        layerGroups.set(name, group)
      }
    }
  }

  // 铜层按网络分桶构建
  const copperBuilders = new Map()
  const createCopperBuilder = (layer) => {
    const group = layerGroups.get(layer)
    const buckets = new Map()
    const builder = {
      group,
      layer,
      add(net, kind, geometry) {
        const key = kind + '|' + net
        const bucket = buckets.get(key)
        if (bucket) bucket.geometries.push(geometry)
        else buckets.set(key, { net: String(net || ''), kind, geometries: [geometry] })
      },
      finalize() {
        for (const bucket of buckets.values()) {
          const geometry = mergeGeometryList(bucket.geometries)
          if (!geometry) continue
          const materialSet = copperMaterials.baseFor(layer, bucket.kind)
          const mesh = new THREE.Mesh(geometry, materialSet.base)
          mesh.userData = { net: bucket.net, layer, kind: bucket.kind, noShadow: true }
          mesh.castShadow = false
          mesh.receiveShadow = false
          group.add(mesh)
          copperRecords.push({ mesh, net: bucket.net, layer, kind: bucket.kind, base: materialSet.base, highlight: materialSet.highlight, dim: materialSet.dim })
          pickables.push(mesh)
        }
        buckets.clear()
      },
    }
    copperBuilders.set(layer, builder)
    return builder
  }
  for (const name of builtCopper) {
    if (layerGroups.has(name)) createCopperBuilder(name)
  }

  const drillGroup = new THREE.Group()
  drillGroup.name = 'drills'
  drillGroup.userData.noShadow = true
  if (mode === 'realistic') root.add(drillGroup)

  const silkBuilders = new Map()
  const ensureSilkBuilder = (layer) => {
    if (silkBuilders.has(layer)) return silkBuilders.get(layer)
    const collector = createGeometryCollector()
    const isBottom = String(layer).startsWith('B.')
    const builder = { collector, layer, isBottom, group: null }
    silkBuilders.set(layer, builder)
    return builder
  }

  const pads = []
  const vias = []
  const allFootprints = mountedFootprints(footprints)

  // 主图元：走线、铺铜、丝印、铜图形
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const type = item.t
    if (type === 'pad') { pads.push(item); continue }
    if (type === 'via') { vias.push(item); continue }
    const layer = item.layer
    if (isCopperLayerName(layer)) {
      const builder = copperBuilders.get(layer)
      if (!builder) continue
      const sign = modeOutward(layer)
      const net = item.net || ''
      if (type === 'line') {
        const width = Math.max(0.06, Number(item.width) || 0.25)
        const points = [[Number(item.x1) - cx, Number(item.y1) - cz], [Number(item.x2) - cx, Number(item.y2) - cz]]
        appendStroke((material, geometry) => builder.add(net, 'trace', geometry), boardMaterials.underMask, points, width, TRACK_HEIGHT, sign, { caps: true })
      } else if (type === 'arc') {
        const width = Math.max(0.06, Number(item.width) || 0.25)
        const points = sampleArcPoints(item, 28).map(([x, y]) => [x - cx, y - cz])
        appendStroke((material, geometry) => builder.add(net, 'trace', geometry), boardMaterials.underMask, points, width, TRACK_HEIGHT, sign, { caps: true })
      } else if (type === 'zone') {
        const loop = cleanLoop((item.points || []).map((point) => [Number(point[0]) - cx, Number(point[1]) - cz]))
        if (loop.length >= 3 && !item.keepout && item.fill !== false) {
          const holes = (item.holes || []).map((hole) => cleanLoop(hole.map(([x, y]) => [x - cx, y - cz])))
          const geometry = flatShapeGeometry(loop, ZONE_HEIGHT, sign, holes)
          builder.add(net, mode === 'realistic' ? 'trace' : 'zone', geometry)
        }
      } else if (type === 'poly' || type === 'rect' || type === 'circle') {
        const loop = cleanLoop(graphicLoop(item).map(([x, y]) => [x - cx, y - cz]))
        if (loop.length < 3) continue
        if (item.fill) {
          const geometry = flatShapeGeometry(loop, ZONE_HEIGHT, sign)
          builder.add(net, mode === 'realistic' ? 'trace' : 'zone', geometry)
        } else {
          const width = Math.max(0.06, Number(item.width) || 0.12)
          appendStroke((material, geometry) => builder.add(net, 'trace', geometry), boardMaterials.underMask, loop, width, TRACK_HEIGHT, sign, { closed: true, caps: true })
        }
      }
      continue
    }
    if (isSilkLayerName(layer)) {
      const builder = ensureSilkBuilder(layer)
      const sign = mode === 'exploded' ? TOP : (String(layer).startsWith('B.') ? BOTTOM : TOP)
      const silkMaterial = boardMaterials.silk
      const addGeometry = (material, geometry) => builder.collector.add(material, geometry)
      if (type === 'text') {
        const mesh = flatTextMesh(textStore, {
          text: item.text,
          height: clampNumber(item.height, 0.3, 6, 1),
          color: '#e6e1d3',
          weight: '600',
          angle: item.angle,
          align: item.align,
          position: [Number(item.x) - cx, Number(item.y) - cz],
          sign,
          y: (sign === TOP ? 1 : -1) * 0.022,
        })
        if (mesh) {
          builder.collector.add(mesh.material, mesh.geometry)
        }
        continue
      }
      if (type === 'line') {
        const width = Math.max(0.06, Number(item.width) || 0.12)
        appendStroke(addGeometry, silkMaterial, [[Number(item.x1) - cx, Number(item.y1) - cz], [Number(item.x2) - cx, Number(item.y2) - cz]], width, SILK_HEIGHT, sign, { caps: true })
      } else if (type === 'arc') {
        const width = Math.max(0.06, Number(item.width) || 0.12)
        const points = sampleArcPoints(item, 24).map(([x, y]) => [x - cx, y - cz])
        appendStroke(addGeometry, silkMaterial, points, width, SILK_HEIGHT, sign, { caps: true })
      } else if (type === 'poly' || type === 'rect' || type === 'circle') {
        const loop = cleanLoop(graphicLoop(item).map(([x, y]) => [x - cx, y - cz]))
        if (loop.length < 2) continue
        if (item.fill) {
          addGeometry(silkMaterial, flatShapeGeometry(loop, SILK_HEIGHT, sign))
        } else {
          const width = Math.max(0.06, Number(item.width) || 0.12)
          const closed = type !== 'poly' || (item.points && item.points.length > 2 && closePoint(item.points[0], item.points[item.points.length - 1], 0.05))
          appendStroke(addGeometry, silkMaterial, loop, width, SILK_HEIGHT, sign, { closed, caps: true })
        }
      }
    }
  }

  // 焊盘：通孔焊盘在所有铜层重复，贴片焊盘只落在所在层
  for (const pad of pads) {
    const layers = copperSpan(pad, copperNames).filter((name) => builtCopper.includes(name))
    if (!layers.length) continue
    const drill = Math.abs(Number(pad.drill) || 0)
    if (pad.plated === false) {
      if (drill > 0) {
        const geometry = new THREE.CylinderGeometry(drill / 2, drill / 2, PAD_HEIGHT * 2, 24)
        geometry.translate(Number(pad.x) - cx, 0, Number(pad.y) - cz)
        for (const layer of layers) {
          const mark = new THREE.Mesh(geometry, boardMaterials.drill)
          mark.userData.noShadow = true
          layerGroups.get(layer).add(mark)
        }
      }
      continue
    }
    const loop = padLoopFor(pad)
    const holes = drill > 0 ? [circleLoop(drill / 2, 18)] : []
    for (const layer of layers) {
      const builder = copperBuilders.get(layer)
      if (!builder) continue
      const sign = modeOutward(layer)
      const geometry = makeFlatGeometry(loop, holes, PAD_HEIGHT, sign, Number(pad.x) - cx, Number(pad.y) - cz, pad.angle)
      builder.add(pad.net || '', 'pad', geometry)
    }
    if (mode === 'realistic' && drill > 0) {
      const holeGeometry = new THREE.CylinderGeometry(Math.max(0.04, drill / 2), Math.max(0.04, drill / 2), thickness + 0.25, 18)
      holeGeometry.translate(Number(pad.x) - cx, 0, Number(pad.y) - cz)
      const holeMesh = new THREE.Mesh(holeGeometry, boardMaterials.drill)
      holeMesh.userData.noShadow = true
      drillGroup.add(holeMesh)
    }
  }

  // 过孔：成品显示为阻焊下的圆点，图层/分层显示为每层环与跨层孔壁
  const barrelBuckets = new Map()
  for (const via of vias) {
    const size = Math.max(0.12, Number(via.size) || 0.6)
    const drill = Math.max(0.06, Number(via.drill) || size * 0.5)
    const span = copperSpan(via, copperNames)
    const x = Number(via.x) - cx
    const z = Number(via.y) - cz
    const net = via.net || ''
    if (mode === 'realistic') {
      for (const layer of builtCopper) {
        if (!span.includes(layer)) continue
        const builder = copperBuilders.get(layer)
        if (!builder) continue
        const sign = modeOutward(layer)
        const geometry = new THREE.CylinderGeometry(size / 2, size / 2, 0.02, 18)
        geometry.translate(x, sign * 0.01, z)
        builder.add(net, 'via', geometry)
      }
    } else {
      for (const layer of builtCopper) {
        if (!span.includes(layer)) continue
        const builder = copperBuilders.get(layer)
        if (!builder) continue
        const sign = modeOutward(layer)
        const loop = ellipseLoop(size / 2, size / 2, 18)
        const geometry = makeFlatGeometry(loop, [circleLoop(drill / 2, 16)], PAD_HEIGHT, sign, x, z, 0)
        builder.add(net, 'pad', geometry)
      }
      const displayLayers = span.filter((layer) => copperNames.includes(layer))
      if (displayLayers.length >= 2) {
        const ys = displayLayers.map((layer) => displayY(layer))
        const yTop = Math.max(...ys)
        const yBottom = Math.min(...ys)
        const height = yTop - yBottom
        if (height > 0.05) {
          const radius = Math.max(0.05, Math.min(size * 0.38, drill / 2 + 0.07))
          const geometry = new THREE.CylinderGeometry(radius, radius, height, 12)
          geometry.translate(x, (yTop + yBottom) / 2, z)
          // 同一网络可以同时存在通孔、盲孔和埋孔，跨层范围不同的孔壁不能合并显隐。
          const key = JSON.stringify([net, displayLayers[0], displayLayers.at(-1)])
          const bucket = barrelBuckets.get(key)
          if (bucket) bucket.geometries.push(geometry)
          else barrelBuckets.set(key, { net, layers: displayLayers, geometries: [geometry] })
        }
      }
    }
  }

  // 器件：按封装生成外观，正反面各用一个分组
  const topComponents = new THREE.Group()
  topComponents.name = 'components-top'
  topComponents.position.y = topY
  const bottomComponents = new THREE.Group()
  bottomComponents.name = 'components-bottom'
  bottomComponents.rotation.x = Math.PI
  bottomComponents.position.y = bottomY
  root.add(topComponents)
  root.add(bottomComponents)
  const assignedPads = assignFootprintPads(allFootprints, pads)
  for (const footprint of allFootprints) {
    if (!footprint) continue
    const footprintPads = assignedPads.get(footprint) || []
    if (!footprintPads.length) continue
    const fpBBox = footprintBBox(footprint, footprintPads)
    if (!fpBBox) continue
    const centerX = fpBBox.x + fpBBox.w / 2
    const centerY = fpBBox.y + fpBBox.h / 2
    const side = footprint.layer === 'B.Cu' ? BOTTOM : TOP
    const localPads = footprintPads.map((pad) => ({
      x: Number(pad.x) - centerX,
      z: (Number(pad.y) - centerY) * (side === BOTTOM ? -1 : 1),
      w: pad.w,
      h: pad.h,
      through: Boolean(pad.through),
      drill: pad.drill,
      shape: pad.shape,
      angle: pad.angle,
    }))
    const component = buildFootprintComponent({
      footprint,
      pads: localPads,
      size: { w: fpBBox.w, d: fpBBox.h },
      side,
      materials: componentMaterials,
      textStore,
    })
    if (!component) continue
    if (side === BOTTOM) {
      component.position.set(centerX - cx, 0, -(centerY - cz))
      bottomComponents.add(component)
    } else {
      component.position.set(centerX - cx, 0, centerY - cz)
      topComponents.add(component)
    }
  }

  // 过孔孔壁
  const barrelGroup = new THREE.Group()
  barrelGroup.name = 'via-barrels'
  barrelGroup.userData.noShadow = true
  const barrelBase = new THREE.MeshStandardMaterial({ color: '#c9ad70', metalness: 0.82, roughness: 0.28, side: THREE.DoubleSide })
  const barrelDim = new THREE.MeshBasicMaterial({ color: '#c9ad70', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })
  if (barrelBuckets.size) {
    root.add(barrelGroup)
    for (const { net, layers, geometries } of barrelBuckets.values()) {
      const geometry = mergeGeometryList(geometries)
      if (!geometry) continue
      const mesh = new THREE.Mesh(geometry, barrelBase)
      mesh.userData = { net, layer: 'via', kind: 'via', noShadow: true }
      mesh.castShadow = false
      barrelGroup.add(mesh)
      barrelRecords.push({ mesh, net, layers, layer: 'via', kind: 'via', base: barrelBase, highlight: copperMaterials.highlight, dim: barrelDim })
      pickables.push(mesh)
    }
  }

  // 收尾：合并铜层几何与丝印
  for (const builder of copperBuilders.values()) builder.finalize()
  for (const builder of silkBuilders.values()) {
    const group = builder.collector.build()
    group.name = 'silk:' + builder.layer
    const isBottom = String(builder.layer).startsWith('B.')
    group.position.y = mode === 'exploded' ? (isBottom ? bottomY : topY) : (isBottom ? bottomY : topY)
    group.traverse((object) => { if (object.isMesh) object.userData.noShadow = true })
    root.add(group)
    layerGroups.set(builder.layer, group)
    group.visible = true
  }

  // 高度/边界：用于相机适配
  const bounds = new THREE.Box3().setFromObject(root)
  if (bounds.isEmpty()) {
    bounds.setFromCenterAndSize(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.max(10, bbox.w), Math.max(4, thickness), Math.max(10, bbox.h)))
  }
  const sizeVec = new THREE.Vector3()
  bounds.getSize(sizeVec)

  function applyHighlight(net) {
    const active = String(net || '')
    if (!active) {
      for (const record of copperRecords) record.mesh.material = record.base
      for (const record of barrelRecords) record.mesh.material = record.base
      return false
    }
    const hasMatch = copperRecords.some((record) => record.net === active && record.mesh.parent.visible) ||
      (barrelGroup.visible && barrelRecords.some((record) => record.net === active && record.mesh.visible))
    if (!hasMatch) {
      for (const record of copperRecords) record.mesh.material = record.base
      for (const record of barrelRecords) record.mesh.material = record.base
      return false
    }
    for (const record of copperRecords) record.mesh.material = record.net === active ? record.highlight : record.dim
    for (const record of barrelRecords) record.mesh.material = record.net === active ? record.highlight : record.dim
    return true
  }

  function applyVisibility(state = {}) {
    const hiddenSet = state.hidden instanceof Set ? state.hidden : new Set(state.hidden || [])
    for (const [name, group] of layerGroups.entries()) {
      group.visible = !hiddenSet.has(name)
    }
    const componentsVisible = state.showComponents !== false
    topComponents.visible = componentsVisible && !hiddenSet.has(topLayer)
    bottomComponents.visible = componentsVisible && !hiddenSet.has(bottomLayer)
    if (drillGroup.parent) drillGroup.visible = mode === 'realistic'
    for (const record of barrelRecords) {
      record.mesh.visible = record.layers.every((name) => !hiddenSet.has(name))
    }
  }

  function dispose() {
    disposeObjectMaterials(root)
    for (const sprite of labelTextures) {
      const texture = sprite.userData.labelTexture
      if (texture) texture.dispose()
      if (sprite.material) sprite.material.dispose()
    }
    labelTextures.length = 0
    textStore.dispose()
    componentMaterials.dispose()
    boardMaterials.dispose()
    copperMaterials.dispose()
    barrelBase.dispose()
    barrelDim.dispose()
  }

  return {
    root,
    layerBounds: (layer, point) => {
      const center = new THREE.Vector3(point ? point.x - cx : 0, displayY(layer), point ? point.y - cz : 0)
      const width = point ? Math.min(22, bbox.w) : bbox.w
      const height = point ? Math.min(22, bbox.h) : bbox.h
      return new THREE.Box3().setFromCenterAndSize(center, new THREE.Vector3(width, thickness, height))
    },
    mode,
    layerRows: layerInfo.rows,
    layerGroups,
    copperRecords,
    barrelRecords,
    pickables,
    pulseMaterials: copperMaterials.pulseMaterials,
    bounds,
    extent: sizeVec,
    applyHighlight,
    applyVisibility,
    dispose,
  }
}
