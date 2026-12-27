/**
 * 3D 模具装配视图：把 .hmold 的 parts 量化网格还原成交互式 3D 场景。
 *
 * 坐标系沿用模具行业惯例：下模座底面 Z=0、+Z 向上，模架宽度沿 X、长度沿 Y。
 * 渲染按需触发（invalidate → requestAnimationFrame），卸载时取消帧、断开观察者并
 * 释放 renderer / geometry / material；没有 WebGL 时抛中文错误，由外层显示降级提示。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { matchStepParts, pressMotion, pressPose } from './press-motion.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  CAVITY_HIDDEN_ROLES, alignmentOf, boundsFromParts, categoryLabel, formatNumber, formatTonnage, isProductPart, roleLabel, sortParts, stripModeLabel,
} from './decode.js'

const WEBGL_FALLBACK = '当前环境不支持 3D 预览'

/** 交给宿主右侧 iuniva 3D 查看器的装配 STEP；返回相对工作区路径。 */
export function builtIn3DPath(scene, docPath = '') {
  const artifacts = Array.isArray(scene && scene.artifacts) ? scene.artifacts : []
  const found = artifacts.find((artifact) => artifact && (artifact.id === '3d-step' || /\.(step|stp)$/i.test(String(artifact.path || ''))))
  const artifactPath = found && typeof found.path === 'string' ? found.path.trim() : ''
  if (!artifactPath || artifactPath.startsWith('/') || !docPath || !docPath.includes('/')) return artifactPath
  const documentDir = docPath.slice(0, docPath.lastIndexOf('/'))
  const parts = artifactPath.split('/')
  for (let index = parts.length - 2; index >= 0; index -= 1) {
    if (documentDir.endsWith('/' + parts[index])) return documentDir + '/' + parts.slice(index + 1).join('/')
  }
  return artifactPath
}


/** 按 artifact id 解析仓库内相对路径；与 3d-step 使用同一套文件定位规则。 */
export function artifactPath(scene, id, docPath = '') {
  const artifacts = Array.isArray(scene && scene.artifacts) ? scene.artifacts : []
  const found = artifacts.find((artifact) => artifact && artifact.id === id)
  const artifactFile = found && typeof found.path === 'string' ? found.path.trim() : ''
  if (!artifactFile || artifactFile.startsWith('/') || !docPath || !docPath.includes('/')) return artifactFile
  const documentDir = docPath.slice(0, docPath.lastIndexOf('/'))
  const segments = artifactFile.split('/')
  for (let index = segments.length - 2; index >= 0; index -= 1) {
    if (documentDir.endsWith('/' + segments[index])) return documentDir + '/' + segments.slice(index + 1).join('/')
  }
  return artifactFile
}

function fallbackParts(scene) {
  return (Array.isArray(scene && scene.parts) ? scene.parts : []).map((part) => ({
    id: part.id,
    name: part.name,
    category: part.category,
    color: part.color,
  }))
}

const CAMERA_DIRECTION = new THREE.Vector3(1, -1.18, 0.86).normalize()
// 网格线颜色只作 CSS token 读取失败时的兜底，不参与品牌色定义。
const FALLBACK_PALETTE = { dark: false, grid: '#d2dae6' }

function finitePlane(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function readPalette(element) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return { ...FALLBACK_PALETTE }
  const root = document.documentElement
  const dark = root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark'
  try {
    const styles = window.getComputedStyle(element || root)
    const read = (name, fallback) => {
      const value = styles.getPropertyValue(name).trim()
      return value || fallback
    }
    return {
      dark,
      grid: read('--line', FALLBACK_PALETTE.grid),
    }
  } catch {
    return { ...FALLBACK_PALETTE, dark }
  }
}

/**
 * 把解码后的零件（Float32Array 顶点 + Uint32Array 索引）转成渲染几何。
 * 顶点已是毫米坐标，法线由三角形绕向计算；无效零件返回 null。
 */
export function buildPartGeometry(part) {
  if (!part || !part.positions || !part.indices) return null
  if (part.positions.length < 9 || part.indices.length < 3) return null
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(part.positions, 3))
  geometry.setIndex(new THREE.BufferAttribute(part.indices, 1))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  return geometry
}

/** 3D 场景底座的渲染循环、相机、光照与轨道交互。 */
export class HardwareViewer3D {
  constructor(container, scene, options = {}) {
    if (!container) throw new Error('3D 容器不存在')
    if (typeof window === 'undefined' || typeof document === 'undefined') throw new Error(WEBGL_FALLBACK)
    this.container = container
    this.sceneData = scene || {}
    this.options = options
    this.formingConfig = pressMotion(scene)
    this.formingOpen = 0
    this.palette = readPalette(container)
    this.parts = []
    this.visibleMap = new Map()
    this.explode = 0
    this.wireframe = false
    this.transparent = false
    this.isolated = ''
    this.section = 'off'
    this.cavity = false
    this.clippingPlanes = []
    this.productEntries = []
    this.dirty = true
    this.frame = 0
    this.disposed = false
    this.tick = this.tick.bind(this)
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' })
    } catch (error) {
      throw new Error(WEBGL_FALLBACK)
    }
    if (!this.renderer || !this.renderer.getContext()) throw new Error(WEBGL_FALLBACK)
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.localClippingEnabled = true
    this.renderer.setPixelRatio(Math.min(2, Math.max(1, window.devicePixelRatio || 1)))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.className = 'fhmold-canvas'
    this.renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(this.renderer.domElement)
    this.buildScene()
    this.bindResize()
    this.bindTheme()
    this.resize()
    this.fitCamera()
    this.invalidate()
  }

  buildScene() {
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.5, 100000)
    this.camera.up.set(0, 0, 1)
    this.hemisphere = new THREE.HemisphereLight(0xffffff, this.palette.dark ? 0x2a323c : 0xdfe6ef, this.palette.dark ? 1.35 : 1.7)
    this.scene.add(this.hemisphere)
    this.key = new THREE.DirectionalLight(0xffffff, 2.0)
    this.fill = new THREE.DirectionalLight(0xdfe9f7, 0.65)
    this.rim = new THREE.DirectionalLight(0xffffff, 0.45)
    this.scene.add(this.key)
    this.scene.add(this.key.target)
    this.scene.add(this.fill)
    this.scene.add(this.rim)
    this.root = new THREE.Group()
    this.scene.add(this.root)
    const source = Array.isArray(this.sceneData.parts) ? sortParts(this.sceneData.parts) : []
    for (const part of source) {
      const geometry = buildPartGeometry(part)
      if (!geometry) continue
      // 产品 ghost（成形件型腔里的参考产品）用金色半透明，普通条料保持不透明
      const ghost = part.role === 'product'
      const baseOpacity = ghost ? Math.min(0.45, Math.max(0.2, Number(part.opacity) || 0.45)) : part.opacity
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color || (ghost ? '#d9a441' : '#7f8c9b')),
        metalness: ghost ? 0.05 : 0.12,
        roughness: ghost ? 0.5 : 0.64,
        side: THREE.DoubleSide,
        transparent: ghost || part.opacity < 1,
        opacity: baseOpacity,
        depthWrite: !ghost && baseOpacity >= 1,
        polygonOffset: ghost,
        polygonOffsetFactor: ghost ? -2 : 0,
        polygonOffsetUnits: ghost ? -2 : 0,
        clippingPlanes: this.clippingPlanes,
      })
      const mesh = new THREE.Mesh(geometry, material)
      const group = new THREE.Group()
      group.add(mesh)
      const edgeGeometry = new THREE.EdgesGeometry(geometry, 32)
      const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3 })
      const edge = new THREE.LineSegments(edgeGeometry, edgeMaterial)
      group.add(edge)
      this.root.add(group)
      this.parts.push({ part, group, mesh, edge, material, geometry, edgeGeometry, edgeMaterial, baseOpacity })
      this.visibleMap.set(part.id, part.visible !== false)
    }
    this.productEntries = this.parts.filter((entry) => isProductPart(entry.part))
    this.applyVisibility()
  }

  bindResize() {
    this.resize = () => {
      if (this.disposed) return
      const width = Math.max(1, this.container.clientWidth)
      const height = Math.max(1, this.container.clientHeight)
      const resized = this.initialView && Math.abs(this.camera.aspect - width / height) > 0.01
      const atHome = resized && this.camera.position.distanceTo(this.initialView.position) < 0.001
        && this.controls.target.distanceTo(this.initialView.target) < 0.001
      this.renderer.setSize(width, height, false)
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
      if (atHome) this.fitCamera()
      this.invalidate()
    }
    if (typeof ResizeObserver === 'function') {
      this.observer = new ResizeObserver(this.resize)
      this.observer.observe(this.container)
    } else {
      this.onWindowResize = this.resize
      window.addEventListener('resize', this.onWindowResize)
    }
  }

  bindTheme() {
    if (typeof MutationObserver === 'undefined') return
    const root = document.documentElement
    this.themeObserver = new MutationObserver(() => this.setTheme(readPalette(this.container)))
    this.themeObserver.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
  }

  createControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.09
    this.controls.screenSpacePanning = true
    this.controls.zoomSpeed = 0.9
    this.controls.addEventListener('change', () => this.invalidate())
    this.controls.addEventListener('start', () => {
      this.tween = null
    })
  }

  /** 相机自动适配：按零件包围盒半径与视场角算距离，远景按包围盒放大。 */
  fitCamera() {
    const bounds = boundsFromParts(this.parts.filter((entry) => entry.part.visible !== false).map((entry) => entry.part)) || {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 100, y: 100, z: 100 },
      center: { x: 0, y: 0, z: 0 },
      size: { x: 100, y: 100, z: 100 },
      radius: 86,
    }
    this.bounds = bounds
    this.productBounds = boundsFromParts(this.productEntries.map((entry) => entry.part))
    // 全行程使用同一取景范围，避免上止点切掉上模或播放时相机跟随抖动。
    const lift = this.formingConfig.strokeMm || 0
    const center = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z + lift / 2)
    const radius = Math.max(1, Math.hypot(bounds.size.x, bounds.size.y, bounds.size.z + lift) / 2)
    this.camera.near = Math.max(0.1, radius / 400)
    this.camera.far = Math.max(5000, radius * 120)
    this.camera.updateProjectionMatrix()
    if (!this.controls) this.createControls()
    this.controls.target.copy(center)
    this.controls.minDistance = Math.max(0.5, radius * 0.08)
    this.controls.maxDistance = Math.max(radius * 2, radius * 18)
    const halfAngle = Math.atan(Math.tan(this.camera.fov * Math.PI / 360) * Math.min(1, this.camera.aspect))
    const distance = radius * 1.06 / Math.sin(halfAngle)
    this.camera.position.copy(center).add(CAMERA_DIRECTION.clone().multiplyScalar(distance))
    this.camera.lookAt(center)
    this.controls.update()
    this.initialView = {
      position: this.camera.position.clone(),
      target: center.clone(),
    }
    this.buildGround(bounds)
    this.lightScene(bounds)
    this.invalidate()
  }

  buildGround(bounds) {
    if (this.grid) {
      this.scene.remove(this.grid)
      this.grid.geometry.dispose()
      this.grid.material.dispose()
    }
    const span = Math.max(20, bounds.size.x, bounds.size.y) * 2.2
    const divisions = 20
    this.grid = new THREE.GridHelper(span, divisions, new THREE.Color(this.palette.grid), new THREE.Color(this.palette.grid))
    this.grid.rotation.x = Math.PI / 2
    this.grid.position.set(bounds.center.x, bounds.center.y, bounds.min.z - Math.max(0.5, bounds.size.z * 0.03))
    this.grid.material.transparent = true
    this.grid.material.opacity = this.palette.dark ? 0.32 : 0.5
    this.grid.material.depthWrite = false
    this.scene.add(this.grid)
  }

  lightScene(bounds) {
    const center = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z)
    const radius = Math.max(1, bounds.radius)
    this.key.position.set(center.x + radius * 1.4, center.y - radius * 1.8, center.z + radius * 2.2)
    this.key.target.position.copy(center)
    this.fill.position.set(center.x - radius * 2, center.y + radius * 1.2, center.z + radius * 0.6)
    this.rim.position.set(center.x - radius * 1.2, center.y - radius * 1.6, center.z + radius * 0.4)
    this.hemisphere.position.copy(center)
  }

  invalidate() {
    if (this.disposed) return
    this.dirty = true
    if (!this.frame) this.frame = window.requestAnimationFrame(this.tick)
  }

  tick() {
    this.frame = 0
    if (this.disposed) return
    let changed = false
    if (this.controls) {
      try {
        changed = this.controls.update()
      } catch {
        changed = false
      }
    }
    if (this.dirty || changed) {
      this.dirty = false
      this.renderer.render(this.scene, this.camera)
    }
    if (changed) this.invalidate()
  }

  setTheme(palette) {
    this.palette = palette || readPalette(this.container)
    if (this.grid) {
      this.grid.material.color.set(this.palette.grid)
      this.grid.material.opacity = this.palette.dark ? 0.32 : 0.5
    }
    if (this.hemisphere) {
      this.hemisphere.groundColor = new THREE.Color(this.palette.dark ? 0x2a323c : 0xdfe6ef)
    }
    this.invalidate()
  }

  setVisibleMap(map) {
    if (map && typeof map.forEach === 'function') {
      map.forEach((value, key) => this.visibleMap.set(key, value !== false))
    }
    this.applyVisibility()
    this.invalidate()
  }

  setVisible(id, visible) {
    this.visibleMap.set(id, visible !== false)
    this.applyVisibility()
    this.invalidate()
  }

  setIsolate(id) {
    this.isolated = typeof id === 'string' ? id : ''
    this.applyVisibility()
    this.invalidate()
  }

  applyVisibility() {
    for (const entry of this.parts) {
      const hidden = this.visibleMap.get(entry.part.id) === false
      const isolated = this.isolated === '' || this.isolated === entry.part.id
      // 型腔视图：强制显示产品 ghost，隐藏上模/压边/凸模，便于从上方看型腔贴合
      const cavityHidden = this.cavity && CAVITY_HIDDEN_ROLES.includes(entry.part.role)
      const cavityProduct = this.cavity && isProductPart(entry.part)
      entry.group.visible = isolated && !cavityHidden && (cavityProduct || !hidden)
    }
  }

  /** 构建裁剪平面：保留轴向负侧（如 Z 保留平面以下），用 Three.js local clipping 实现真实剖切。 */
  buildClipPlane(axis, position) {
    const value = finitePlane(position)
    if (axis === 'x') return new THREE.Plane(new THREE.Vector3(-1, 0, 0), value)
    if (axis === 'y') return new THREE.Plane(new THREE.Vector3(0, -1, 0), value)
    return new THREE.Plane(new THREE.Vector3(0, 0, -1), value)
  }

  updateClipping() {
    const planes = []
    if (this.cavity) {
      planes.push(this.buildClipPlane('z', this.productTopZ() + 0.4))
    } else if (this.section !== 'off') {
      const bounds = this.bounds
      const center = bounds ? bounds.center : { x: 0, y: 0, z: 0 }
      const position = this.section === 'z' ? center.z : (this.section === 'x' ? center.x : center.y)
      planes.push(this.buildClipPlane(this.section, position))
    }
    this.clippingPlanes = planes
    for (const entry of this.parts) {
      entry.material.clippingPlanes = planes
      entry.material.needsUpdate = true
    }
    this.invalidate()
  }

  /** 剖切模式：off|x|y|z；拖动旋转仍可用，裁剪面固定在整模包围盒中心。 */
  setSection(mode) {
    this.section = ['off', 'x', 'y', 'z'].includes(mode) ? mode : 'off'
    this.updateClipping()
  }

  productTopZ() {
    const bounds = this.productBounds || this.bounds
    if (!bounds) return 0
    return bounds.max.z
  }

  /** 产品高亮：型腔视图里产品/凹模加自发光，其余恢复。 */
  setProductHighlight(enabled) {
    const on = Boolean(enabled)
    for (const entry of this.parts) {
      const product = isProductPart(entry.part)
      const die = entry.part.role === 'die-insert' || entry.part.role === 'die' || entry.part.role === 'draw-punch'
      if (on && (product || die)) {
        entry.material.emissive.copy(entry.material.color)
        entry.material.emissiveIntensity = product ? 0.5 : 0.14
      } else {
        entry.material.emissive.setRGB(0, 0, 0)
        entry.material.emissiveIntensity = 0
      }
    }
    this.invalidate()
  }

  /** 型腔视图：隐藏上模/凸模/压边圈，沿产品顶面 Z 剖切，相机切到近俯视并聚焦产品。 */
  setCavity(enabled) {
    const value = Boolean(enabled)
    if (value && !this.productBounds) return false
    this.cavity = value
    this.applyVisibility()
    this.updateClipping()
    this.setProductHighlight(value)
    if (value) this.setCavityCamera()
    else this.resetView()
    this.invalidate()
    return true
  }

  setCavityCamera() {
    const bounds = this.productBounds || this.bounds
    if (!bounds || !this.controls) return
    const center = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z)
    const radius = Math.max(1, bounds.radius)
    const direction = new THREE.Vector3(0.1, -0.18, 1).normalize()
    // 产品约占画面 45%，保留凹模/压边圈/板叠轮廓作贴合对照
    const distance = radius / (0.45 * Math.sin((this.camera.fov * Math.PI) / 360))
    this.controls.target.copy(center)
    this.camera.position.copy(center).add(direction.multiplyScalar(distance))
    this.camera.lookAt(center)
    this.controls.update()
  }

  setExplode(factor) {
    const value = Math.max(0, Math.min(1, Number(factor) || 0))
    if (value === this.explode && this.formingOpen === 0) return
    this.explode = value
    for (const entry of this.parts) {
      entry.group.scale.z = 1
      entry.group.position.set(entry.part.explode.xMm * value, entry.part.explode.yMm * value, entry.part.explode.zMm * value)
    }
    this.formingOpen = 0
    this.invalidate()
  }

  setForming(openRatio) {
    const { strokeMm, releaseMm, reason } = this.formingConfig
    if (reason) return
    this.formingOpen = Math.max(0, Math.min(1, Number(openRatio) || 0))
    this.explode = 0
    const lift = strokeMm * this.formingOpen
    for (const entry of this.parts) {
      const pose = pressPose(entry.part.motionGroup, lift, releaseMm, entry.geometry.boundingBox)
      entry.group.scale.z = pose.scale
      entry.group.position.set(0, 0, pose.z)
    }
    this.invalidate()
  }

  setWireframe(enabled) {
    const value = Boolean(enabled)
    if (value === this.wireframe) return
    this.wireframe = value
    for (const entry of this.parts) entry.material.wireframe = value
    this.invalidate()
  }

  setTransparent(enabled) {
    const value = Boolean(enabled)
    if (value === this.transparent) return
    this.transparent = value
    for (const entry of this.parts) {
      entry.material.transparent = value || entry.baseOpacity < 1
      entry.material.opacity = value ? Math.min(entry.baseOpacity, 0.32) : entry.baseOpacity
      entry.material.depthWrite = !value && entry.baseOpacity >= 1
      entry.material.needsUpdate = true
    }
    this.invalidate()
  }

  /**
   * 聚焦某类别零件：相机平移到该类包围盒并加自发光强调，让条料/落料件在整副模具里一眼可辨。
   * 没有可渲染网格时返回 false，界面据此不进入定位态。
   */
  focusCategory(category) {
    const bounds = boundsFromParts(this.parts.filter((entry) => entry.part.category === category).map((entry) => entry.part))
    if (!bounds) return false
    const center = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z)
    const radius = Math.max(1, bounds.radius)
    if (!this.controls) this.createControls()
    this.controls.target.copy(center)
    // 局部聚焦不动 near/far 与缩放范围，沿用整副模具适配的相机参数。
    const distance = (radius * 2.6) / Math.sin((this.camera.fov * Math.PI) / 360)
    this.camera.position.copy(center).add(CAMERA_DIRECTION.clone().multiplyScalar(distance))
    this.camera.lookAt(center)
    this.controls.update()
    for (const entry of this.parts) {
      const hit = entry.part.category === category
      entry.material.emissive.copy(hit ? entry.material.color : THREE.Color.BLACK)
      entry.material.emissiveIntensity = hit ? 0.3 : 0
    }
    this.invalidate()
    return true
  }

  clearCategoryFocus() {
    for (const entry of this.parts) entry.material.emissiveIntensity = 0
    this.invalidate()
  }

  resetView() {
    if (!this.initialView) {
      this.fitCamera()
      return
    }
    this.camera.position.copy(this.initialView.position)
    this.controls.target.copy(this.initialView.target)
    this.controls.update()
    this.invalidate()
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    if (this.frame) {
      window.cancelAnimationFrame(this.frame)
      this.frame = 0
    }
    if (this.observer) this.observer.disconnect()
    if (this.onWindowResize) window.removeEventListener('resize', this.onWindowResize)
    if (this.themeObserver) this.themeObserver.disconnect()
    if (this.controls) this.controls.dispose()
    for (const entry of this.parts) {
      entry.geometry.dispose()
      entry.material.dispose()
      entry.edgeGeometry?.dispose()
      entry.edgeMaterial?.dispose()
    }
    if (this.grid) {
      this.grid.geometry.dispose()
      this.grid.material.dispose()
    }
    try {
      this.renderer.dispose()
    } catch {
      // 渲染器可能已随窗口销毁。
    }
    const canvas = this.renderer && this.renderer.domElement
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas)
    this.parts = []
  }
}

function initialVisibility(parts) {
  const map = new Map()
  for (const part of parts) map.set(part.id, part.visible !== false)
  return map
}

function ToolButton({ active, disabled, title, onClick, children }) {
  return (
    <button
      type="button"
      className={'fhmold-chip is-sm' + (active ? ' is-on' : '')}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={active === undefined ? undefined : active}
    >
      {children}
    </button>
  )
}

function EyeGlyph({ off }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.6" />
      {off ? <path d="M4 4l16 16" /> : null}
    </svg>
  )
}

function IsoGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </svg>
  )
}

/** 3D 页签：工具栏 + 画布 + 零件列表；WebGL 不可用时显示降级提示。 */
export function Viewer3D({ scene, docPath = '' }) {
  const hostRef = useRef(null)
  const viewerRef = useRef(null)
  const parts = useMemo(() => sortParts(Array.isArray(scene && scene.parts) ? scene.parts : []), [scene])
  const renderable = useMemo(() => parts.filter((part) => part.positions && part.indices), [parts])
  const [failure, setFailure] = useState('')
  const [ready, setReady] = useState(false)
  const [visibleMap, setVisibleMap] = useState(() => initialVisibility(parts))
  const [isolated, setIsolated] = useState('')
  const [explode, setExplode] = useState(0)
  const [wireframe, setWireframe] = useState(false)
  const [transparent, setTransparent] = useState(false)
  const [productFocused, setProductFocused] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [openRatio, setOpenRatio] = useState(0)
  const motion = useMemo(() => pressMotion(scene), [scene])
  const lift = openRatio * (motion.strokeMm || 0)
  const [section, setSection] = useState('off')
  const [cavity, setCavity] = useState(false)
  const [cavityNote, setCavityNote] = useState('')
  const [reduceMotion, setReduceMotion] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReduceMotion(media.matches)
      if (media.matches) setPlaying(false)
    }
    media?.addEventListener?.('change', update)
    return () => media?.removeEventListener?.('change', update)
  }, [])
  const animation = useMemo(() => {
    const raw = (scene && scene.animation) || {}
    const num = (value, fallback) => (Number.isFinite(Number(value)) ? Math.min(6000, Math.max(0, Number(value))) : fallback)
    return {
      closeMs: Math.max(400, num(raw.closeMs, 1500)),
      holdMs: num(raw.holdMs, 700),
      openMs: Math.max(400, num(raw.openMs, 1500)),
      restMs: num(raw.restMs, 400),
    }
  }, [scene])
  const hasProduct = useMemo(() => parts.some((part) => isProductPart(part) && part.positions), [parts])
  const alignment = useMemo(() => alignmentOf(parts), [parts])
  const manufacturing = (scene && scene.manufacturing) || {}
  const detailCheck = manufacturing.detailCheck || (scene && scene.detailCheck) || null
  const detailFeatures = manufacturing.detailFeatureSummary || (scene && scene.detailFeatureSummary) || null
  const detailSummary = detailCheck && detailCheck.summary ? detailCheck.summary : null
  useEffect(() => {
    setVisibleMap(initialVisibility(parts))
    setIsolated('')
    setExplode(0)
    setWireframe(false)
    setTransparent(false)
    setProductFocused(false)
    setPlaying(false)
    setOpenRatio(0)
    setSection('off')
    setCavity(false)
    setCavityNote('')
  }, [scene, parts])

  useEffect(() => {
    const host = hostRef.current
    if (!host || renderable.length === 0) return undefined
    let viewer = null
    setFailure('')
    setReady(false)
    try {
      viewer = new HardwareViewer3D(host, scene)
      viewerRef.current = viewer
      setReady(true)
    } catch (error) {
      viewerRef.current = null
      setFailure(error instanceof Error ? error.message : String(error))
    }
    return () => {
      viewerRef.current = null
      setReady(false)
      if (viewer) viewer.dispose()
    }
    // renderable.length 作为网格数量变化的触发条件，scene 引用变化时整体重建。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, renderable.length])

  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setVisibleMap(visibleMap)
  }, [visibleMap])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setIsolate(isolated)
  }, [isolated])
  useEffect(() => {
    if (explode > 0) viewerRef.current?.setExplode(explode)
    else if (motion.reason) viewerRef.current?.setExplode(0)
    else viewerRef.current?.setForming(openRatio)
  }, [explode, openRatio, motion])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setWireframe(wireframe)
  }, [wireframe])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setTransparent(transparent)
  }, [transparent])
  useEffect(() => {
    // 定位态进 viewer，退出时清自发光；viewer 重建（scene 变化）由 productFocused 复位兜底。
    if (!viewerRef.current) return
    if (productFocused) viewerRef.current.focusCategory('strip')
    else viewerRef.current.clearCategoryFocus()
  }, [productFocused, ready])

  useEffect(() => {
    if (viewerRef.current && typeof viewerRef.current.setSection === 'function') viewerRef.current.setSection(section)
  }, [section, ready])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || typeof viewer.setCavity !== 'function') return
    if (cavity) {
      const entered = viewer.setCavity(true)
      if (!entered) {
        setCavity(false)
        setCavityNote('当前场景没有产品/条料网格，无法进入型腔视图；请先按加工级重建 3D 或查看 2D 排样图')
      }
    } else if (viewer.cavity) {
      viewer.setCavity(false)
    }
  }, [cavity, ready])

  useEffect(() => {
    if (!playing || !ready || failure || reduceMotion || motion.reason) return undefined
    const { openMs, restMs, closeMs, holdMs } = animation
    const total = openMs + restMs + closeMs + holdMs
    const initial = viewerRef.current?.formingOpen || 0
    const started = performance.now() - Math.acos(1 - 2 * initial) * openMs / Math.PI
    let frame = 0
    const step = () => {
      const elapsed = (performance.now() - started) % total
      const phase = elapsed < openMs ? elapsed / openMs :
        1 - Math.max(0, Math.min(1, (elapsed - openMs - restMs) / closeMs))
      setOpenRatio((1 - Math.cos(phase * Math.PI)) / 2)
      frame = window.requestAnimationFrame(step)
    }
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [playing, ready, failure, reduceMotion, animation, motion])

  const interactive = ready && !failure
  const toggleProductFocus = useCallback(() => {
    setProductFocused((value) => {
      if (!value && viewerRef.current && !viewerRef.current.focusCategory('strip')) return false
      return !value
    })
  }, [])
  const togglePlaying = useCallback(() => {
    setCavity(false)
    setExplode(0)
    if (reduceMotion) setOpenRatio(value => value > 0 ? 0 : 1)
    else setPlaying(value => !value)
  }, [reduceMotion])
  const cycleSection = useCallback(() => {
    setPlaying(false)
    setCavity(false)
    setSection((value) => {
      const order = ['off', 'x', 'y', 'z']
      return order[(order.indexOf(value) + 1) % order.length]
    })
  }, [])
  const toggleCavity = useCallback(() => {
    setPlaying(false)
    setOpenRatio(0)
    setCavity((value) => {
      // 型腔视图按闭合位看产品与凹模/凸模贴合，先回到分解 0，退出时保留用户后续拖动
      if (!value) setExplode(0)
      return !value
    })
  }, [])
  const resetDisplay = useCallback(() => {
    setVisibleMap(initialVisibility(parts))
    setIsolated('')
    setExplode(0)
    setWireframe(false)
    setTransparent(false)
    setProductFocused(false)
    setPlaying(false)
    setOpenRatio(0)
    setSection('off')
    setCavity(false)
    setCavityNote('')
    viewerRef.current?.setForming(0)
    if (viewerRef.current) viewerRef.current.clearCategoryFocus()
  }, [parts])
  const design = (scene && scene.design) || {}
  const dieBase = design.dieBase || {}
  const dieType = design.dieType || {}
  const strip = design.strip || {}
  const press = design.press || {}
  const stats = (scene && scene.stats) || {}
  const meshErrors = Math.max(0, Number(stats.meshErrors) || 0)
  const dieBaseSize = dieBase.wMm > 0 && dieBase.lMm > 0 && dieBase.hMm > 0
    ? dieBase.wMm + ' × ' + dieBase.lMm + ' × ' + dieBase.hMm + ' mm'
    : ''
  const stripText = strip.mode && strip.mode !== 'none' && strip.widthMm > 0
    ? stripModeLabel(strip.mode) + ' 条宽 ' + formatNumber(strip.widthMm, 1) + ' mm'
    : ''

  return (
    <div className="fhmold-viewer">
      <div className="fhmold-viewer-stage">
        <div className="fhmold-viewer-toolbar">
          <label className="fhmold-field">
            <span className="fhmold-field-label">分解</span>
            <input
              type="range"
              className="fhmold-slider"
              min="0"
              max="1"
              step="0.01"
              value={explode}
              onChange={(event) => {
                setPlaying(false)
                setOpenRatio(0)
                setExplode(Number(event.target.value))
              }}
              aria-label="分解视图"
              disabled={!interactive}
            />
            <span className="fhmold-field-value">{Math.round(explode * 100)}%</span>
          </label>
          <ToolButton active={section !== 'off'} disabled={!interactive} title="循环剖切：关 → X → Y → Z（Three.js 局部裁剪平面）" onClick={cycleSection}>
            {'剖切 ' + (section === 'off' ? '关' : section.toUpperCase())}
          </ToolButton>
          <ToolButton active={cavity} disabled={!interactive} title="隐藏上模/凸模/压边圈，沿产品顶面 Z 剖切并俯视型腔，产品高亮" onClick={toggleCavity}>型腔视图</ToolButton>
          <ToolButton active={wireframe} disabled={!interactive} title="切换线框显示" onClick={() => setWireframe((value) => !value)}>线框</ToolButton>
          <ToolButton active={transparent} disabled={!interactive} title="半透明显示内部结构" onClick={() => setTransparent((value) => !value)}>透明</ToolButton>
          {hasProduct ? (
            <ToolButton active={productFocused} disabled={!interactive} title="相机聚焦条料/落料件位置并高亮实体" onClick={toggleProductFocus}>定位产品</ToolButton>
          ) : null}
          <ToolButton disabled={!interactive} title="相机回到初始视图" onClick={() => viewerRef.current && viewerRef.current.resetView()}>重置视图</ToolButton>
          <ToolButton disabled={!interactive} title="恢复默认显隐、分解与显示模式" onClick={resetDisplay}>重置显示</ToolButton>
          <span className="fhmold-toolbar-spacer" />
          <span className="fhmold-muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
            {renderable.length} / {parts.length} 个零件 · 单位 mm
          </span>
        </div>
        <div className="fhmold-motion">
          <ToolButton active={playing || (reduceMotion && openRatio > 0)} disabled={!interactive || Boolean(motion.reason)}
            title={motion.reason || '按装配行程预览上模和卸料或压边机构'} onClick={togglePlaying}>
            {reduceMotion ? (openRatio > 0 ? '闭模' : '开模') : playing ? '暂停开合' : '开合预览'}
          </ToolButton>
          {motion.reason ? <span>{motion.reason}</span> : (
            <>
              <label className="fhmold-field">
                <span>上模</span>
                <input type="range" className="fhmold-slider" min="0" max={motion.strokeMm} step="any"
                  value={lift} disabled={!interactive} aria-label="上模行程" aria-valuetext={formatNumber(lift, 2) + ' mm'}
                  onChange={event => {
                    setPlaying(false)
                    setCavity(false)
                    setExplode(0)
                    setOpenRatio(Number(event.target.value) / motion.strokeMm)
                  }} />
                <span>{formatNumber(lift, 2)} / {formatNumber(motion.strokeMm, 1)} mm</span>
              </label>
              <span>{parts.some(part => part.id === 'blank-holder') ? '压边圈' : '卸料板'} {formatNumber(Math.max(0, lift - motion.releaseMm), 2)} mm</span>
              <span className={motion.warning ? 'is-warn' : ''}>
                {motion.warning ? '开合待复核 · ' : ''}仅轴向预览，未模拟成形或顶出
              </span>
            </>
          )}
        </div>
        <div className="fhmold-viewer-host" ref={hostRef}>
          <div className="fhmold-canvas-overlay">
            {dieBaseSize ? (
              <span className="fhmold-canvas-chip is-accent" title="模架外形尺寸">
                模架 {dieBaseSize}
              </span>
            ) : null}
            {dieType.name ? <span className="fhmold-canvas-chip">{dieType.name}{dieType.stationCount > 1 ? ' · ' + dieType.stationCount + ' 工位' : ''}</span> : null}
            {stripText ? <span className="fhmold-canvas-chip">{stripText}</span> : null}
            {press.tonnageT > 0 ? <span className="fhmold-canvas-chip">{formatTonnage(press.tonnageT)}{press.model ? ' · ' + press.model : ''}</span> : null}
            {explode > 0 ? <span className="fhmold-canvas-chip">分解 {Math.round(explode * 100)}%</span> : null}
            {section !== 'off' ? <span className="fhmold-canvas-chip">{'剖切 ' + section.toUpperCase() + ' 向'}</span> : null}
            {cavity ? <span className="fhmold-canvas-chip is-accent">型腔视图 · 产品对照</span> : null}
            {cavityNote ? <span className="fhmold-canvas-chip is-warn">{cavityNote}</span> : null}
            {isolated ? <span className="fhmold-canvas-chip">隔离 1 个零件</span> : null}
            {productFocused ? <span className="fhmold-canvas-chip is-accent">已聚焦条料 / 落料件</span> : null}
            {alignment.summary.pass + alignment.summary.warn > 0 ? (
              <span className={'fhmold-canvas-chip' + (alignment.summary.warn > 0 ? ' is-warn' : ' is-accent')}
                title={alignment.checks.map((item) => item.label + '：' + item.detail + '（' + item.status + '）').join('\n')}>
                {'装配校验 · ' + (alignment.summary.warn > 0 ? alignment.summary.warn + ' 项警告' : alignment.summary.pass + ' 项通过')}
              </span>
            ) : null}
            {detailSummary ? (
              <span className={'fhmold-canvas-chip' + (Number(detailSummary.warn) + Number(detailSummary.fail) > 0 ? ' is-warn' : ' is-accent')}
                title={'细节校核：通过 ' + (detailSummary.pass || 0) + ' / 警告 ' + (detailSummary.warn || 0) + ' / 失败 ' + (detailSummary.fail || 0)}>
                {'细节校核 · ' + (Number(detailSummary.warn) + Number(detailSummary.fail) > 0 ? (Number(detailSummary.warn) + Number(detailSummary.fail)) + ' 项待复核' : (detailSummary.pass || 0) + ' 项通过')}
                {detailFeatures && (detailFeatures.featureCount || detailFeatures.total) ? ' · 特征 ' + (detailFeatures.featureCount || detailFeatures.total) : ''}
              </span>
            ) : null}
            {meshErrors > 0 ? <span className="fhmold-canvas-chip is-warn">{meshErrors} 个零件缺网格</span> : null}
          </div>
          {interactive ? <div className="fhmold-canvas-hint">拖拽旋转 · 滚轮缩放 · 右键平移</div> : null}
          {!failure && !ready && renderable.length > 0 ? (
            <div className="fhmold-canvas-fallback" role="status">
              <div className="fhmold-spinner" aria-hidden="true" />
              <div className="fhmold-canvas-fallback-desc">正在初始化 3D 视图…</div>
            </div>
          ) : null}
          {failure ? (
            <div className="fhmold-canvas-fallback" role="alert">
              <div className="fhmold-canvas-fallback-title">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3 2.6 20h18.8L12 3Z" />
                  <path d="M12 9v5M12 17v.4" />
                </svg>
                <span>{failure === WEBGL_FALLBACK ? WEBGL_FALLBACK : '3D 视图初始化失败'}</span>
              </div>
              <div className="fhmold-canvas-fallback-desc">
                {failure === WEBGL_FALLBACK
                  ? '当前窗口或系统没有可用的 WebGL 上下文；概览、2D 图纸、BOM、工艺、报价与风险页签不受影响。'
                  : failure}
              </div>
            </div>
          ) : null}
          {renderable.length === 0 ? (
            <div className="fhmold-canvas-fallback" role="status">
              <div className="fhmold-canvas-fallback-title">暂无可显示的 3D 网格</div>
              <div className="fhmold-canvas-fallback-desc">
                方案中没有可显示的三维模型；请确认生成方案时开启了三维构建，或查看二维图纸页签。
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <aside className="fhmold-parts">
        <div className="fhmold-parts-head">
          <span className="fhmold-parts-title">零件列表</span>
          <span className="fhmold-muted" style={{ fontSize: 12 }}>{parts.length}</span>
          <span className="fhmold-parts-actions">
            <button type="button" className="fhmold-chip is-sm" onClick={resetDisplay} title="全部显示并恢复默认状态">全部显示</button>
            {isolated ? (
              <button type="button" className="fhmold-chip is-sm is-on" onClick={() => setIsolated('')} title="取消隔离">取消隔离</button>
            ) : null}
          </span>
        </div>
        <div className="fhmold-parts-list">
          {parts.length === 0 ? (
            <div className="fhmold-empty" style={{ minHeight: 120 }}>
              <div className="fhmold-empty-title">没有零件</div>
              <div className="fhmold-empty-desc">方案中没有三维装配零件。</div>
            </div>
          ) : parts.map((part) => {
            const hidden = visibleMap.get(part.id) === false
            const isIsolated = isolated === part.id
            const hasMesh = Boolean(part.positions && part.indices)
            const isProduct = part.category === 'strip'
            return (
              <div className={'fhmold-part-row' + (hidden ? ' is-hidden' : '') + (isIsolated ? ' is-isolated' : '') + (isProduct && productFocused ? ' is-product' : '')} key={part.id}>
                <span className="fhmold-part-swatch" style={{ background: part.color }} title={'颜色 ' + part.color} />
                <span className="fhmold-part-main">
                  <span className="fhmold-part-name" title={part.name}>{part.name}</span>
                  <span className="fhmold-part-cat">
                    {roleLabel(part.role)} · {categoryLabel(part.category)}
                    {part.role === 'product' ? ' · 产品 ghost' : ''}
                    {part.profilePunch ? ' · 异形冲头' : ''}
                    {isProduct ? ' · 成型位置' : ''}
                    {hasMesh ? '' : ' · 无网格'}
                    {part.explode.xMm || part.explode.yMm || part.explode.zMm ? ' · 可分解' : ''}
                  </span>
                </span>
                <span className="fhmold-part-actions">
                  <button
                    type="button"
                    className={'fhmold-icon-btn' + (hidden ? '' : ' is-on')}
                    onClick={() => toggleVisible(part.id)}
                    aria-label={hidden ? '显示零件 ' + part.name : '隐藏零件 ' + part.name}
                    title={hidden ? '显示' : '隐藏'}
                  >
                    <EyeGlyph off={hidden} />
                  </button>
                  <button
                    type="button"
                    className={'fhmold-icon-btn' + (isIsolated ? ' is-on' : '')}
                    onClick={() => setIsolated(isIsolated ? '' : part.id)}
                    aria-label={isIsolated ? '取消隔离 ' + part.name : '隔离零件 ' + part.name}
                    title={isIsolated ? '取消隔离' : '隔离'}
                    disabled={!hasMesh}
                  >
                    <IsoGlyph />
                  </button>
                </span>
              </div>
            )
          })}
        </div>
      </aside>
    </div>
  )
}

/**
 * 模具 3D 页：左侧原生渲染完整装配 STEP，右侧完整零件列表；开合模、剖切、型腔、线框、透明、
 * 定位产品、分解与零件显隐都直接驱动同一个原生渲染器，不再跳转或切换第二套视图。
 */
function inferStepCategory(name, mode) {
  const text = String(name || '')
  if (/条料|带料|坯料|料带/.test(text)) return 'strip'
  if (/产品|制件|工件/.test(text)) return 'product'
  if (/凸模|冲头|冲孔|落料|冲裁/.test(text)) return mode === 'injection' ? 'insert' : 'punch'
  if (/凹模|镶块/.test(text)) return mode === 'injection' ? 'insert' : 'die'
  if (/导柱|导套|导向/.test(text)) return mode === 'injection' ? 'pin' : 'guide'
  if (/弹簧/.test(text)) return mode === 'injection' ? 'pin' : 'spring'
  if (/顶针|顶杆|回针/.test(text)) return mode === 'injection' ? 'pin' : 'other'
  if (/水嘴|水路|冷却|堵头|隔水片/.test(text)) return mode === 'injection' ? 'cooling' : 'other'
  if (/滑块|斜顶/.test(text)) return mode === 'injection' ? 'slider' : 'other'
  if (/浇口|流道|喷嘴|定位圈/.test(text)) return mode === 'injection' ? 'sprue' : 'other'
  if (/螺钉|螺栓|销|吊环/.test(text)) return mode === 'injection' ? 'screw' : 'fastener'
  if (/模板|模座|板|垫|座/.test(text)) return 'plate'
  return 'other'
}

const STEP_PLATE_PALETTE = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16']
const STEP_COMPONENT_COLORS = {
  insert: '#22c55e', product: '#f59e0b', slider: '#f97316', cooling: '#06b6d4',
  pin: '#facc15', screw: '#64748b', spring: '#a855f7', sprue: '#b45309',
  punch: '#f97316', die: '#14b8a6', guide: '#06b6d4', fastener: '#64748b',
  strip: '#facc15', other: '#8b5cf6',
}

function stepColor(name, category, index) {
  const text = String(name || '')
  if (category === 'insert') {
    if (/型腔|凹模/.test(text)) return '#ef4444'
    if (/型芯|凸模/.test(text)) return '#22c55e'
  }
  if (category === 'plate') {
    let hash = 0
    for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
    return STEP_PLATE_PALETTE[(hash + index) % STEP_PLATE_PALETTE.length]
  }
  return STEP_COMPONENT_COLORS[category] || '#8b5cf6'
}

function stepOpacity(category, mode) {
  if (mode === 'injection') {
    if (category === 'plate') return 0.2
    if (category === 'insert') return 0.55
    if (category === 'product') return 0.9
    if (category === 'sprue') return 0.78
    if (category === 'other') return 0.78
    return 1
  }
  if (category === 'plate') return 0.24
  if (category === 'die') return 0.5
  if (category === 'strip') return 0.85
  if (category === 'other') return 0.78
  return 1
}

const STEP_CATEGORY_COLORS = {
  plate: '#5b6b7c', punch: '#c08a4a', die: '#4f6f7c', guide: '#9aa6b2',
  spring: '#a9b4bf', fastener: '#7d8794', strip: '#d9a441', other: '#8d7cc0',
  insert: '#5a7d8c', product: '#d9a441', pin: '#b9c2cc', screw: '#8f9aa6',
  cooling: '#3f9ed8', slider: '#b06a3b', sprue: '#a9b4bf',
}

function colorFromStep(color, category) {
  if (Array.isArray(color) && color.length >= 3) {
    const toHex = (value) => Math.max(0, Math.min(255, Math.round(Number(value) * 255))).toString(16).padStart(2, '0')
    return '#' + toHex(color[0]) + toHex(color[1]) + toHex(color[2])
  }
  return STEP_CATEGORY_COLORS[category] || '#7f8c9b'
}

function buildStepScene(scene, result, mode = 'hardware') {
  const source = Array.isArray(result && result.meshes) ? result.meshes : []
  if (source.length === 0) return null
  const boxes = source.map((mesh) => {
    const positions = mesh.positions || []
    let min = [Infinity, Infinity, Infinity]
    let max = [-Infinity, -Infinity, -Infinity]
    for (let index = 0; index < positions.length; index += 3) {
      for (let axis = 0; axis < 3; axis += 1) {
        const value = positions[index + axis]
        if (value < min[axis]) min[axis] = value
        if (value > max[axis]) max[axis] = value
      }
    }
    return { min, max, center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2] }
  })
  const globalMin = [Infinity, Infinity, Infinity]
  const globalMax = [-Infinity, -Infinity, -Infinity]
  boxes.forEach((box) => {
    for (let axis = 0; axis < 3; axis += 1) {
      globalMin[axis] = Math.min(globalMin[axis], box.min[axis])
      globalMax[axis] = Math.max(globalMax[axis], box.max[axis])
    }
  })
  const globalCenter = [(globalMin[0] + globalMax[0]) / 2, (globalMin[1] + globalMax[1]) / 2, (globalMin[2] + globalMax[2]) / 2]
  const globalSize = [globalMax[0] - globalMin[0], globalMax[1] - globalMin[1], globalMax[2] - globalMin[2]]
  const maxDim = Math.max(globalSize[0], globalSize[1], globalSize[2]) || 1
  const matched = matchStepParts(scene.parts, source)
  const parts = source.map((mesh, index) => {
    const reference = matched[index]
    const category = reference?.category || inferStepCategory(mesh.name, mode)
    const dx = boxes[index].center[0] - globalCenter[0]
    const dy = boxes[index].center[1] - globalCenter[1]
    const dz = boxes[index].center[2] - globalCenter[2]
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
    const amount = maxDim * 0.12
    return {
      id: reference?.id || 'step-part-' + (index + 1),
      role: reference?.role,
      name: mesh.name || ('STEP 零件 ' + (index + 1)),
      category,
      color: reference?.color || stepColor(mesh.name, category, index),
      visible: true,
      opacity: reference?.opacity ?? stepOpacity(category, mode),
      motionGroup: reference?.motionGroup || '',
      explode: { xMm: (dx / length) * amount, yMm: (dy / length) * amount, zMm: (dz / length) * amount },
      positions: mesh.positions instanceof Float32Array ? mesh.positions : new Float32Array(mesh.positions || []),
      indices: mesh.indices instanceof Uint32Array ? mesh.indices : new Uint32Array(mesh.indices || []),
    }
  })
  return {
    ...scene,
    detail: scene && scene.detail ? scene.detail : 'machining',
    parts,
    stats: {
      ...(scene && scene.stats ? scene.stats : {}),
      renderableParts: parts.length,
      meshErrors: 0,
    },
    manufacturing: {
      ...(scene && scene.manufacturing ? scene.manufacturing : {}),
      partsCount: parts.length,
      solidCount: parts.length,
    },
    expectedParts: scene.manufacturing?.partsCount || 0,
  }
}

/**
 * 模具 3D 页：保留原有 Viewer3D 的全部功能，只把预览网格替换为 3d/模具装配.step 的完整装配网格。
 * 模型来自与右侧 STEP 预览同一个文件，因此零件数、颜色、位置与生成 STEP 一致。
 */
export function Mold3DView({ scene, docPath = '' }) {
  const path = builtIn3DPath(scene, docPath)
  const [state, setState] = useState(path ? { status: 'loading', scene: null, error: '' } : { status: 'fallback', scene, error: '' })

  useEffect(() => {
    if (!path) {
      setState({ status: 'fallback', scene, error: '' })
      return undefined
    }
    let disposed = false
    setState({ status: 'loading', scene: null, error: '' })
    const bridge = typeof window !== 'undefined' ? window.__PLANB__ : null
    const host = bridge && bridge.host
    if (!host || typeof host.readPreviewCadMesh !== 'function') {
      setState({ status: 'fallback', scene, error: '当前宿主未提供 STEP 网格读取接口，已回退预览网格' })
      return undefined
    }
    host.readPreviewCadMesh(path).then((result) => {
      if (disposed) return
      if (!result || result.error) throw new Error(result && result.error ? result.error : '无法读取 STEP 装配')
      const fullScene = buildStepScene(scene, result, 'hardware')
      if (!fullScene) throw new Error('STEP 装配没有可渲染实体')
      setState({ status: 'ready', scene: fullScene, error: '' })
    }).catch((error) => {
      if (disposed) return
      setState({ status: 'fallback', scene, error: error instanceof Error ? error.message : String(error) })
    })
    return () => { disposed = true }
  }, [path, scene])

  if (state.status === 'loading') {
    return (
      <div className="fhmold-native3d">
        <div className="fhmold-native3d-bar"><span className="fhmold-native3d-title">模具 3D · 正在读取完整 STEP 装配…</span></div>
        <div className="fhmold-loading"><span className="fhmold-spinner" />加载完整装配零件模型</div>
      </div>
    )
  }
  if (state.status === 'fallback') {
    return (
      <div className="fhmold-native3d">
        <div className="fhmold-native3d-bar">
          <span className="fhmold-native3d-title">模具 3D · 预览网格</span>
          {state.error ? <span className="fhmold-native3d-error">{state.error}</span> : null}
        </div>
        <div className="fhmold-native3d-body"><Viewer3D scene={state.scene} docPath={docPath} /></div>
      </div>
    )
  }
  return <Viewer3D scene={state.scene} docPath={docPath} />
}

export default Viewer3D
