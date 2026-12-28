/**
 * PCB 3D 通用几何与文字工具：形状生成、Y 轴挤出朝向、按材质合并与画布文字贴图。
 * 板级几何与器件模型共用，避免在视图组件里堆叠 Three.js 细节。
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const TOP = 1
export const BOTTOM = -1

export function clampNumber(value, min, max, fallback) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

export function layerSignFor(name) {
  return String(name || '').startsWith('B.') ? BOTTOM : TOP
}

export function roundedRectLoop(width, depth, radius, segments = 4) {
  const w = Math.max(0.01, width)
  const d = Math.max(0.01, depth)
  const r = Math.min(Math.max(0, radius), w / 2, d / 2)
  const points = []
  if (r <= 0.0001) {
    points.push([-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2])
    return points
  }
  const corners = [
    { cx: w / 2 - r, cy: d / 2 - r, start: 0, end: Math.PI / 2 },
    { cx: -w / 2 + r, cy: d / 2 - r, start: Math.PI / 2, end: Math.PI },
    { cx: -w / 2 + r, cy: -d / 2 + r, start: Math.PI, end: Math.PI * 1.5 },
    { cx: w / 2 - r, cy: -d / 2 + r, start: Math.PI * 1.5, end: Math.PI * 2 },
  ]
  for (const corner of corners) {
    for (let index = 0; index <= segments; index += 1) {
      const angle = corner.start + ((corner.end - corner.start) * index) / segments
      points.push([corner.cx + Math.cos(angle) * r, corner.cy + Math.sin(angle) * r])
    }
  }
  return points
}

export function ellipseLoop(rx, ry, segments = 28) {
  const points = []
  const count = Math.max(10, segments)
  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / count
    points.push([Math.cos(angle) * rx, Math.sin(angle) * ry])
  }
  return points
}

/** 平铺形状：sign 为 TOP 时几何沿 +Y 生长，BOTTOM 时沿 -Y 生长。 */
export function flatShapeGeometry(loop, height, sign = TOP, holes = []) {
  const shaped = new THREE.Shape()
  const toY = (value) => (sign === TOP ? -value : value)
  loop.forEach((point, index) => {
    const x = Number(point[0])
    const y = toY(Number(point[1]))
    if (index === 0) shaped.moveTo(x, y)
    else shaped.lineTo(x, y)
  })
  shaped.closePath()
  for (const hole of holes) {
    if (!Array.isArray(hole) || hole.length < 3) continue
    const path = new THREE.Path()
    // 投影后的孔轮廓需逆时针，否则单面材质在孔内观察时会漏出背景。
    const inner = sign * loopArea(hole) > 0 ? [...hole].reverse() : hole
    inner.forEach((point, index) => {
      const x = Number(point[0])
      const y = toY(Number(point[1]))
      if (index === 0) path.moveTo(x, y)
      else path.lineTo(x, y)
    })
    path.closePath()
    shaped.holes.push(path)
  }
  const geometry = new THREE.ExtrudeGeometry(shaped, {
    depth: Math.max(0.001, height),
    bevelEnabled: false,
    curveSegments: 1,
    steps: 1,
  })
  geometry.rotateX(sign === TOP ? -Math.PI / 2 : Math.PI / 2)
  return geometry
}

export function circleLoop(radius, segments = 24) {
  return ellipseLoop(radius, radius, segments)
}

/** 2D 点集面积，用于板框外轮廓与孔识别。 */
export function loopArea(loop) {
  let sum = 0
  for (let index = 0; index < loop.length; index += 1) {
    const current = loop[index]
    const next = loop[(index + 1) % loop.length]
    sum += Number(current[0]) * Number(next[1]) - Number(next[0]) * Number(current[1])
  }
  return sum / 2
}

export function pointInLoop(point, loop) {
  const x = Number(point[0])
  const y = Number(point[1])
  let inside = false
  for (let index = 0, previous = loop.length - 1; index < loop.length; previous = index, index += 1) {
    const xi = Number(loop[index][0])
    const yi = Number(loop[index][1])
    const xj = Number(loop[previous][0])
    const yj = Number(loop[previous][1])
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function normalizeGeometry(geometry) {
  if (!geometry || !geometry.getAttribute || !geometry.getAttribute('position')) return null
  let result = geometry.index ? geometry.toNonIndexed() : geometry
  if (result !== geometry) geometry.dispose()
  if (!result.getAttribute('normal')) result.computeVertexNormals()
  if (!result.getAttribute('uv')) {
    const count = result.getAttribute('position').count
    result.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2))
  }
  for (const name of Object.keys(result.attributes)) {
    if (name === 'position' || name === 'normal' || name === 'uv') continue
    result.deleteAttribute(name)
  }
  result.morphAttributes = {}
  return result
}

/** 合并一组几何；尺寸/属性不一致时返回第一块而不是让整个场景失败。 */
export function mergeGeometryList(geometries) {
  const list = []
  for (const geometry of geometries || []) {
    const normalized = normalizeGeometry(geometry)
    if (normalized) list.push(normalized)
  }
  if (!list.length) return null
  if (list.length === 1) return list[0]
  const merged = mergeGeometries(list, false)
  for (const item of list) item.dispose()
  return merged || list[0]
}

/** 按材质收集几何并合并成一个 Mesh，把器件/走线的 Draw Call 压到材质数量级。 */
export function createGeometryCollector() {
  const buckets = new Map()
  let count = 0
  return {
    add(material, geometry, matrix) {
      if (!material || !geometry) return
      const normalized = normalizeGeometry(geometry)
      if (!normalized) return
      if (matrix) normalized.applyMatrix4(matrix)
      const list = buckets.get(material)
      if (list) list.push(normalized)
      else buckets.set(material, [normalized])
      count += 1
    },
    build() {
      const group = new THREE.Group()
      for (const [material, list] of buckets.entries()) {
        if (!list.length) continue
        let geometry = null
        if (list.length === 1) geometry = list[0]
        else {
          geometry = mergeGeometries(list, false)
          if (!geometry) geometry = list[0]
          if (list.length > 1) for (const item of list) item.dispose()
        }
        if (!geometry) continue
        const mesh = new THREE.Mesh(geometry, material)
        group.add(mesh)
      }
      buckets.clear()
      return group
    },
    get size() {
      return count
    },
  }
}

export function roundedBoxGeometry(width, height, depth, radius = 0, segments = 3) {
  const loop = roundedRectLoop(width, depth, radius, segments)
  const geometry = flatShapeGeometry(loop, height, TOP)
  geometry.translate(0, 0, 0)
  return geometry
}

export const TEXT_ATLAS_PAGE_SIZE = 1024
export const TEXT_ATLAS_MAX_PAGES = 48

/** 把平面几何的 0..1 UV 映射到图集中的一块子矩形。 */
export function applyUvRect(geometry, rect) {
  if (!geometry || !rect) return geometry
  const uv = geometry.getAttribute('uv')
  if (!uv) return geometry
  const uSpan = rect.u1 - rect.u0
  const vSpan = rect.v1 - rect.v0
  for (let index = 0; index < uv.count; index += 1) {
    const u = uv.getX(index)
    const v = uv.getY(index)
    uv.setXY(index, rect.u0 + u * uSpan, rect.v0 + v * vSpan)
  }
  uv.needsUpdate = true
  return geometry
}

/**
 * 画布文字图集：丝印文字与器件表面印字共用，按 文本+颜色+字重 缓存。
 * 多张 1024×1024 字图按行装箱，不再按条数硬限制；达到页数预算后新文字跳过而不是拖垮整个场景。
 */
export function createTextStore(options = {}) {
  const cache = new Map()
  const pages = []
  const pageSize = options.pageSize || TEXT_ATLAS_PAGE_SIZE
  const maxPages = options.maxPages || TEXT_ATLAS_MAX_PAGES
  const fontSize = 34
  const cellHeight = 46
  const padding = 5
  const gap = 2
  const fontFamily = '-apple-system, "PingFang SC", "Segoe UI", Arial, sans-serif'

  function createPage() {
    if (typeof document === 'undefined' || pages.length >= maxPages) return null
    const canvas = document.createElement('canvas')
    canvas.width = pageSize
    canvas.height = pageSize
    const context = canvas.getContext('2d')
    if (!context) return null
    context.clearRect(0, 0, pageSize, pageSize)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    texture.generateMipmaps = false
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: false,
      alphaTest: 0.35,
      roughness: 0.72,
      metalness: 0,
      side: THREE.DoubleSide,
      toneMapped: true,
    })
    const page = { canvas, context, texture, material, x: 0, y: 0, rowHeight: 0 }
    pages.push(page)
    return page
  }

  function measure(text, weight, context) {
    context.font = weight + ' ' + fontSize + 'px ' + fontFamily
    return context.measureText(text).width
  }

  function get(text, color = '#e6e1d2', weight = '600') {
    if (typeof document === 'undefined') return null
    const raw = String(text === undefined || text === null ? '' : text).trim()
    if (!raw) return null
    const clipped = raw.length > 48 ? raw.slice(0, 47) + '…' : raw
    const key = weight + '|' + color + '|' + clipped
    if (cache.has(key)) return cache.get(key)
    let page = pages.length ? pages[pages.length - 1] : createPage()
    if (!page) return null
    // 单行文字超出图集宽度时截断，避免一行占满整张图集
    let value = clipped
    let measured = measure(value, weight, page.context)
    while (value.length > 1 && measured + padding * 2 > pageSize) {
      value = value.slice(0, -1)
      measured = measure(value, weight, page.context)
    }
    const cellWidth = Math.min(pageSize, Math.max(12, Math.ceil(measured) + padding * 2))
    if (page.x + cellWidth > pageSize) {
      page.x = 0
      page.y += page.rowHeight
      page.rowHeight = 0
    }
    if (page.y + cellHeight > pageSize) {
      page = createPage()
      if (!page) return null
    }
    const x = page.x
    const y = page.y
    const context = page.context
    context.font = weight + ' ' + fontSize + 'px ' + fontFamily
    context.fillStyle = color
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(value, x + cellWidth / 2, y + cellHeight / 2 + 1)
    page.x += cellWidth + gap
    page.rowHeight = Math.max(page.rowHeight, cellHeight + gap)
    page.texture.needsUpdate = true
    const uvRect = {
      u0: x / pageSize,
      v0: 1 - (y + cellHeight) / pageSize,
      u1: (x + cellWidth) / pageSize,
      v1: 1 - y / pageSize,
    }
    const entry = { texture: page.texture, material: page.material, aspect: cellWidth / cellHeight, color, uvRect }
    cache.set(key, entry)
    return entry
  }

  return {
    get,
    pages,
    dispose() {
      for (const page of pages) {
        if (page.texture) page.texture.dispose()
        if (page.material) page.material.dispose()
      }
      pages.length = 0
      cache.clear()
    },
  }
}

/** 生成一块平躺文字网格；sign 控制朝向（TOP 朝上，BOTTOM 朝下）。 */
export function flatTextMesh(textStore, options) {
  if (!textStore) return null
  const { text, height, color, weight, angle, align, position, sign = TOP, y = 0, scale } = options || {}
  const entry = textStore.get(text, color, weight)
  if (!entry) return null
  const textHeight = Math.max(0.1, Number(height) || 1)
  const geometry = new THREE.PlaneGeometry(textHeight * entry.aspect, textHeight)
  const alignment = String(align || '').toLowerCase()
  if (alignment === 'left' || alignment === 'start') geometry.translate(textHeight * entry.aspect / 2, 0, 0)
  else if (alignment === 'right' || alignment === 'end') geometry.translate(-textHeight * entry.aspect / 2, 0, 0)
  if (scale) geometry.scale(scale, scale, 1)
  geometry.rotateX(sign === TOP ? -Math.PI / 2 : Math.PI / 2)
  const radians = ((Number(angle) || 0) * Math.PI) / 180
  if (radians) geometry.rotateY(-radians)
  geometry.translate(Number(position && position[0]) || 0, y, Number(position && position[1]) || 0)
  applyUvRect(geometry, entry.uvRect)
  return new THREE.Mesh(geometry, entry.material)
}

export { THREE }
