/**
 * 3D 模具装配视图：把方案 parts 的量化网格还原成交互式 3D 场景。
 *
 * 坐标系是模具行业惯用的 Z 向上：模架宽度沿 X、长度沿 Y、板厚叠在 Z。
 * 渲染按需触发（invalidate → requestAnimationFrame），卸载时取消帧、断开观察者并
 * 释放 renderer / geometry / material；没有 WebGL 时抛中文错误，由外层显示降级提示。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { boundsFromParts, categoryLabel, roleColor, roleLabel, sortParts } from './decode.js'
import { buildOpeningMotion, openingPosition, applyOpeningAttachments } from './opening-motion.js'

const WEBGL_FALLBACK = '当前环境不支持三维预览'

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
const CAMERA_FOV = 34
const HALF_ANGLE = CAMERA_FOV * Math.PI / 360
// 网格线颜色只作 CSS token 读取失败时的兜底，不参与品牌色定义。
const FALLBACK_PALETTE = { dark: false, grid: '#d2dae6' }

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
export class MoldViewer3D {
  constructor(container, scene, options = {}) {
    if (!container) throw new Error('三维视图容器不存在')
    if (typeof window === 'undefined' || typeof document === 'undefined') throw new Error(WEBGL_FALLBACK)
    this.container = container
    this.sceneData = scene || {}
    this.options = options
    this.palette = readPalette(container)
    this.parts = []
    this.visibleMap = new Map()
    this.explode = 0
    this.wireframe = false
    this.transparent = false
    this.isolated = ''
    this.sectionMode = 'none'
    this.sectionPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)
    this.cavityMode = false
    this.sectionBeforeCavity = 'none'
    this.openingMm = 0
    this.openingMotion = buildOpeningMotion(this.sceneData, this.sceneData.manufacturing && this.sceneData.manufacturing.opening)
    this.animationConfig = (scene && scene.animation) || { durationMs: 5200, holdMs: 600, explodeMax: 1 }
    this.formingConfig = (scene && scene.formingAnimation) || null
    this.productEntries = []
    this.productBase = new Map()
    this.formingOpen = 0
    this.invalidate = this.invalidate.bind(this)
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
    this.renderer.setPixelRatio(Math.min(2, Math.max(1, window.devicePixelRatio || 1)))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.className = 'fmold-canvas'
    this.renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(this.renderer.domElement)
    this.buildScene()
    for (const entry of this.parts) {
      if (entry.part.category === 'product') {
        this.productEntries.push(entry)
        this.productBase.set(entry, {
          color: entry.material.color.clone(),
          emissive: entry.material.emissive.clone(),
          emissiveIntensity: entry.material.emissiveIntensity,
          opacity: entry.material.opacity,
        })
      }
    }
    this.bindResize()
    this.bindTheme()
    this.resize()
    this.fitCamera()
    this.invalidate()
  }

  buildScene() {
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.5, 100000)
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
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(roleColor(part.role, part.category, part.color)),
        metalness: 0.12,
        roughness: 0.64,
        side: THREE.DoubleSide,
        transparent: part.opacity < 1,
        opacity: part.opacity,
        depthWrite: part.opacity >= 1,
      })
      const mesh = new THREE.Mesh(geometry, material)
      const group = new THREE.Group()
      group.add(mesh)
      const edgeGeometry = new THREE.EdgesGeometry(geometry, 32)
      const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3 })
      const edge = new THREE.LineSegments(edgeGeometry, edgeMaterial)
      group.add(edge)
      this.root.add(group)
      this.parts.push({ part, group, mesh, edge, material, geometry, edgeGeometry, edgeMaterial, baseOpacity: part.opacity })
      this.visibleMap.set(part.id, part.visible !== false)
    }
    this.applyVisibility()
  }

  bindResize() {
    this.resize = () => {
      if (this.disposed) return
      const width = Math.max(1, this.container.clientWidth)
      const height = Math.max(1, this.container.clientHeight)
      this.renderer.setSize(width, height, false)
      this.camera.aspect = width / height
      // 让短边保持相同视场，切换窄预览时保留当前观察角度与缩放。
      this.camera.fov = Math.atan(Math.tan(HALF_ANGLE) / Math.min(1, this.camera.aspect)) * 360 / Math.PI
      this.camera.updateProjectionMatrix()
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

  /** 模架通常以分型面为零点，取景中心和剖切面需沿用零件的实际坐标。 */
  fitCamera() {
    const bounds = boundsFromParts(this.parts.filter((entry) => entry.part.visible !== false && !entry.part.shotOnly).map((entry) => entry.part)) || {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 100, y: 100, z: 100 },
      center: { x: 0, y: 0, z: 0 },
      size: { x: 100, y: 100, z: 100 },
      radius: 86,
    }
    this.bounds = bounds
    const center = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z)
    const radius = Math.max(1, bounds.radius)
    this.camera.near = Math.max(0.1, radius / 400)
    this.camera.far = Math.max(5000, radius * 120)
    this.camera.updateProjectionMatrix()
    if (!this.controls) this.createControls()
    this.controls.target.copy(center)
    this.controls.minDistance = Math.max(0.5, radius * 0.08)
    this.controls.maxDistance = Math.max(radius * 2, radius * 18)
    const distance = (radius * 1.06) / Math.sin(HALF_ANGLE)
    this.camera.position.copy(center).add(CAMERA_DIRECTION.clone().multiplyScalar(distance))
    this.camera.lookAt(center)
    this.controls.update()
    this.initialView = {
      position: this.camera.position.clone(),
      target: center.clone(),
      minDistance: this.controls.minDistance,
      maxDistance: this.controls.maxDistance,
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
      const visible = this.visibleMap.get(entry.part.id) !== false
      const isolated = this.isolated === '' || this.isolated === entry.part.id
      entry.group.visible = visible && isolated
    }
  }

  setExplode(factor) {
    const value = Math.max(0, Math.min(1, Number(factor) || 0))
    if (value === this.explode) return
    this.explode = value
    this.applyTransforms()
    this.invalidate()
  }

  applyTransforms() {
    const motion = this.openingMotion || { travel: 0 }
    const sliders = this.sceneData.manufacturing?.opening?.sliders || []
    for (const entry of this.parts) {
      const opening = openingPosition(entry.part.motionAttachment, this.openingMm, sliders)
      entry.group.position.set(
        (Number(entry.part.explode?.xMm) || 0) * this.explode + opening.x,
        (Number(entry.part.explode?.yMm) || 0) * this.explode + opening.y,
        (Number(entry.part.explode?.zMm) || 0) * this.explode + opening.z,
      )
    }
  }

  setOpening(openingMm) {
    if (!this.openingMotion?.available) return false
    const value = Math.max(0, Math.min(this.openingMotion.travel, Number(openingMm) || 0))
    if (Math.abs(value - this.openingMm) < 1e-6) return true
    this.openingMm = value
    this.applyTransforms()
    this.invalidate()
    return true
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

  /** 给全部零件材质应用剖切平面；mode 为 none 时恢复。 */
  applyClipPlane(plane) {
    this.renderer.localClippingEnabled = Boolean(plane)
    for (const entry of this.parts) {
      entry.material.clippingPlanes = plane ? [plane] : []
      entry.edgeMaterial.clippingPlanes = entry.material.clippingPlanes
      entry.material.clipShadows = Boolean(plane)
      entry.material.needsUpdate = true
      entry.edgeMaterial.needsUpdate = true
    }
    this.invalidate()
  }

  /**
   * 剖切模式：none / x / y / z，分别从最大侧剖掉一半，便于看内部型腔与顶出结构。
   */
  setSection(mode) {
    const next = ['none', 'x', 'y', 'z'].includes(String(mode)) ? String(mode) : 'none'
    this.sectionMode = next
    if (this.cavityMode && next !== 'none') {
      this.cavityMode = false
      this.restoreCavityAppearance()
    }
    if (next === 'none') {
      this.applyClipPlane(null)
      return
    }
    const bounds = this.bounds || { center: { x: 0, y: 0, z: 0 }, size: { x: 100, y: 100, z: 100 } }
    const center = bounds.center
    if (next === 'x') this.sectionPlane.set(new THREE.Vector3(-1, 0, 0), center.x)
    else if (next === 'y') this.sectionPlane.set(new THREE.Vector3(0, -1, 0), center.y)
    else this.sectionPlane.set(new THREE.Vector3(0, 0, -1), center.z)
    this.applyClipPlane(this.sectionPlane)
    if (this.initialView) this.resetView()
  }

  restoreCavityAppearance() {
    for (const entry of this.parts) {
      const isProduct = entry.part.role === 'product' || entry.part.category === 'product'
      entry.material.opacity = entry.baseOpacity
      entry.material.transparent = entry.baseOpacity < 1
      entry.material.depthWrite = true
      entry.material.color.set(roleColor(entry.part.role, entry.part.category, entry.part.color))
      if (isProduct) {
        entry.material.emissive.set(0x000000)
        entry.material.emissiveIntensity = 0
      }
    }
    this.invalidate()
  }

  /**
   * 型腔视图：Z 剖切到产品顶面，产品橙色高亮，相机转到俯视/等轴看产品在型腔与型芯之间。
   */
  setCavityView(enabled) {
    const value = Boolean(enabled)
    if (value === this.cavityMode) return
    this.cavityMode = value
    if (!value) {
      this.restoreCavityAppearance()
      this.applyClipPlane(this.sectionMode === 'none' ? null : this.sectionPlane)
      if (this.initialView) this.resetView()
      return
    }
    this.sectionBeforeCavity = this.sectionMode
    const productEntries = this.parts.filter((entry) => entry.part.role === 'product' || entry.part.category === 'product')
    const productBounds = boundsFromParts(productEntries.map((entry) => entry.part)) || this.bounds
    const productTop = productBounds ? productBounds.max.z : 0
    const tolerance = Math.max(0.4, (productBounds ? productBounds.size.z : 10) * 0.04)
    this.sectionPlane.set(new THREE.Vector3(0, 0, -1), productTop + tolerance)
    this.applyClipPlane(this.sectionPlane)
    for (const entry of this.parts) {
      const isProduct = entry.part.role === 'product' || entry.part.category === 'product'
      const isInsert = entry.part.role === 'cavity-insert' || entry.part.role === 'core-insert' || entry.part.category === 'insert'
      if (isProduct) {
        entry.material.opacity = 1
        entry.material.transparent = false
        entry.material.depthWrite = true
        entry.material.depthTest = true
        entry.material.color.set('#f59e0b')
        entry.material.emissive.set('#b45309')
        entry.material.emissiveIntensity = 0.45
        entry.mesh.renderOrder = 3
      } else if (isInsert) {
        entry.material.opacity = 0.16
        entry.material.transparent = true
        entry.material.depthWrite = false
        entry.mesh.renderOrder = 1
      } else {
        entry.material.opacity = 0.09
        entry.material.transparent = true
        entry.material.depthWrite = false
        entry.mesh.renderOrder = 0
      }
      entry.material.needsUpdate = true
    }
    if (!this.controls) this.createControls()
    const center = new THREE.Vector3(productBounds.center.x, productBounds.center.y, productBounds.center.z)
    const radius = Math.max(10, productBounds.radius)
    this.controls.target.copy(center)
    this.camera.position.copy(center).add(new THREE.Vector3(0.75, -0.95, 0.95).normalize().multiplyScalar(radius * 1.06 / Math.sin(HALF_ANGLE)))
    this.camera.lookAt(center)
    this.controls.update()
    this.invalidate()
  }

  // 保留旧宿主调用的兼容入口，实际只允许按已校核的开模行程移动。
  setAnimation(enabled) {
    if (enabled) this.setOpening(this.openingMotion?.travel || 0)
    else this.setOpening(0)
  }

  setForming(openRatio) {
    const value = Math.max(0, Math.min(1, Number(openRatio) || 0))
    this.setOpening(value * (this.openingMotion?.travel || 0))
  }

  stopAllModes() {
    this.cavityMode = false
    this.sectionMode = 'none'
    this.restoreCavityAppearance()
    for (const entry of this.parts) entry.mesh.renderOrder = 0
    this.applyClipPlane(null)
    this.setExplode(0)
    this.setForming(0)
  }

  /** 聚焦成型件及已由浇注方案确定的凝料。 */
  focusParts(ids) {
    const wanted = new Set(Array.isArray(ids) ? ids : [])
    const entries = this.parts.filter((entry) => wanted.has(entry.part.id))
    const bounds = boundsFromParts(entries.map((entry) => entry.part))
    if (!bounds) return false
    const center = new THREE.Vector3(bounds.center.x, bounds.center.y, bounds.center.z)
    const radius = Math.max(1, bounds.radius)
    if (!this.controls) this.createControls()
    this.controls.target.copy(center)
    this.controls.minDistance = Math.max(0.5, radius * 0.05)
    this.controls.maxDistance = Math.max(radius * 2, radius * 18)
    this.camera.position.copy(center).add(CAMERA_DIRECTION.clone().multiplyScalar(radius * 1.06 / Math.sin(HALF_ANGLE)))
    this.camera.lookAt(center)
    this.controls.update()
    this.invalidate()
    return true
  }

  /**
   * 聚焦某类别零件：相机平移到该类包围盒并加自发光强调，让成型产品在整副模具里一眼可辨。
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
    const distance = radius * 2.6 / Math.sin(HALF_ANGLE)
    this.camera.position.copy(center).add(CAMERA_DIRECTION.clone().multiplyScalar(distance))
    this.camera.lookAt(center)
    this.controls.update()
    for (const entry of this.parts) {
      const hit = entry.part.category === category
      entry.material.emissive.set(hit ? entry.material.color : 0x000000)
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
    this.controls.minDistance = this.initialView.minDistance
    this.controls.maxDistance = this.initialView.maxDistance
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
      className={'fmold-chip is-sm' + (active ? ' is-on' : '')}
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
  const preparedScene = useMemo(() => decorateInlineShot(scene), [scene])
  const parts = useMemo(() => sortParts(Array.isArray(preparedScene && preparedScene.parts) ? preparedScene.parts : []), [preparedScene])
  const renderable = useMemo(() => parts.filter((part) => part.positions && part.indices), [parts])
  const [failure, setFailure] = useState('')
  const [ready, setReady] = useState(false)
  const [visibleMap, setVisibleMap] = useState(() => initialVisibility(parts))
  const [isolated, setIsolated] = useState('')
  const [explode, setExplode] = useState(0)
  const [wireframe, setWireframe] = useState(false)
  const [transparent, setTransparent] = useState(false)
  const [productFocused, setProductFocused] = useState(false)
  const [openingMm, setOpeningMm] = useState(0)
  const [section, setSection] = useState('none')
  const [cavityMode, setCavityMode] = useState(false)
  const [shotMode, setShotMode] = useState(false)
  const shotModel = (preparedScene && preparedScene.shotModel) || null
  const viewParts = useMemo(() => {
    if (shotMode && shotModel) return parts.filter((part) => shotModel.partIds.includes(part.id))
    return parts.filter((part) => !part.shotOnly)
  }, [parts, shotMode, shotModel])
  const hasProduct = useMemo(() => parts.some((part) => (part.role === 'product' || part.category === 'product') && part.positions), [parts])

  useEffect(() => {
    setVisibleMap(initialVisibility(parts))
    setIsolated('')
    setExplode(0)
    setWireframe(false)
    setTransparent(false)
    setProductFocused(false)
    setOpeningMm(0)
    setSection('none')
    setCavityMode(false)
    setShotMode(false)
  }, [preparedScene, parts])

  useEffect(() => {
    if (!shotModel || !viewerRef.current || !ready) return
    if (shotMode) {
      const ids = new Set(shotModel.partIds)
      const map = new Map(parts.map((part) => [part.id, ids.has(part.id)]))
      setVisibleMap(map)
      setIsolated('')
      setSection('none')
      setCavityMode(false)
      setOpeningMm(0)
      setExplode(0)
      viewerRef.current.setVisibleMap(map)
      viewerRef.current.setExplode(0)
      viewerRef.current.focusParts(shotModel.partIds)
    } else {
      const map = initialVisibility(parts)
      setVisibleMap(map)
      viewerRef.current.setVisibleMap(map)
      viewerRef.current.resetView()
    }
    // shot 模式只依赖这几项，零件表变化时由 scene 重建兜底。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shotMode, ready, shotModel])

  useEffect(() => {
    const host = hostRef.current
    if (!host || renderable.length === 0) return undefined
    let viewer = null
    setFailure('')
    setReady(false)
    try {
      viewer = new MoldViewer3D(host, preparedScene)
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
  }, [preparedScene, renderable.length])

  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setVisibleMap(visibleMap)
  }, [visibleMap])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setIsolate(isolated)
  }, [isolated])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setExplode(explode)
  }, [explode])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setWireframe(wireframe)
  }, [wireframe])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setTransparent(transparent)
  }, [transparent])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setOpening(openingMm)
  }, [openingMm, ready])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setSection(section)
  }, [section])
  useEffect(() => {
    if (viewerRef.current) viewerRef.current.setCavityView(cavityMode)
  }, [cavityMode])
  useEffect(() => {
    // 定位态进 viewer，退出时清自发光；viewer 重建（scene 变化）由 productFocused 复位兜底。
    if (!viewerRef.current) return
    if (productFocused) viewerRef.current.focusCategory('product')
    else viewerRef.current.clearCategoryFocus()
  }, [productFocused, ready])

  const interactive = ready && !failure
  const toggleProductFocus = useCallback(() => {
    setProductFocused((value) => {
      if (!value && viewerRef.current && !viewerRef.current.focusCategory('product')) return false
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
    setOpeningMm(0)
    setSection('none')
    setCavityMode(false)
    setShotMode(false)
    if (viewerRef.current) {
      viewerRef.current.stopAllModes()
      viewerRef.current.clearCategoryFocus()
      viewerRef.current.resetView()
    }
  }, [parts])
  const design = (preparedScene && preparedScene.design) || {}
  const moldBase = design.moldBase || {}
  const cavity = design.cavity || {}
  const stats = (preparedScene && preparedScene.stats) || {}
  const meshErrors = Math.max(0, Number(stats.meshErrors) || 0)
  const manufacturing = (preparedScene && preparedScene.manufacturing) || {}
  const opening = manufacturing.opening || null
  const openingMotion = useMemo(() => buildOpeningMotion(preparedScene, opening), [preparedScene, opening])
  const detailCheck = manufacturing.detailCheck || (preparedScene && preparedScene.detailCheck) || null
  const detailFeatures = manufacturing.detailFeatureSummary || (preparedScene && preparedScene.detailFeatureSummary) || null
  const detailSummary = detailCheck && detailCheck.summary ? detailCheck.summary : null
  const validation = manufacturing.validation || null
  const alignment = manufacturing.alignment || null
  const validationWarn = (validation && validation.summary ? (Number(validation.summary.warn) || 0) + (Number(validation.summary.fail) || 0) : 0)
    + (alignment && alignment.summary ? (Number(alignment.summary.warn) || 0) + (Number(alignment.summary.fail) || 0) : 0)
  const validationPass = validation && validation.summary ? Number(validation.summary.pass) || 0 : 0
  const alignmentPass = alignment && alignment.summary ? Number(alignment.summary.pass) || 0 : 0
  const moldBaseSize = moldBase.wMm > 0 && moldBase.lMm > 0 && moldBase.heightMm > 0
    ? moldBase.wMm + ' × ' + moldBase.lMm + ' × ' + moldBase.heightMm + ' mm'
    : ''

  return (
    <div className="fmold-viewer">
      <div className="fmold-viewer-stage">
        <div className="fmold-viewer-toolbar">
          <label className="fmold-field">
            <span className="fmold-field-label">分解</span>
            <input
              type="range"
              className="fmold-slider"
              min="0"
              max="1"
              step="0.01"
              value={explode}
              onChange={(event) => setExplode(Number(event.target.value))}
              aria-label="分解视图"
              disabled={!interactive}
            />
            <span className="fmold-field-value">{Math.round(explode * 100)}%</span>
          </label>
          {openingMotion.available ? (
            <label className="fmold-field" title="沿加工级校核的动模与侧芯行程拖动复核">
              <span className="fmold-field-label">开模</span>
              <input
                type="range"
                className="fmold-slider"
                min="0"
                max={openingMotion.travel}
                step="0.01"
                value={openingMm}
                onChange={(event) => setOpeningMm(Number(event.target.value))}
                aria-label="开模行程复核"
                disabled={!interactive || shotMode}
              />
              <span className="fmold-field-value">{openingMm.toFixed(1)} mm</span>
            </label>
          ) : null}
          <ToolButton active={wireframe} disabled={!interactive} title="切换线框显示" onClick={() => setWireframe((value) => !value)}>线框</ToolButton>
          <ToolButton active={transparent} disabled={!interactive} title="半透明显示内部结构" onClick={() => setTransparent((value) => !value)}>透明</ToolButton>
          <ToolButton active={section === 'x'} disabled={!interactive} title="沿 X 方向剖切看内部" onClick={() => setSection(section === 'x' ? 'none' : 'x')}>X 剖</ToolButton>
          <ToolButton active={section === 'y'} disabled={!interactive} title="沿 Y 方向剖切看内部" onClick={() => setSection(section === 'y' ? 'none' : 'y')}>Y 剖</ToolButton>
          <ToolButton active={section === 'z'} disabled={!interactive} title="沿 Z 方向剖切看内部" onClick={() => setSection(section === 'z' ? 'none' : 'z')}>Z 剖</ToolButton>
          <ToolButton active={section === 'none'} disabled={!interactive} title="关闭剖切" onClick={() => setSection('none')}>关</ToolButton>
          <ToolButton active={cavityMode} disabled={!interactive} title="Z 剖切到产品顶面，俯视产品在型腔/型芯之间的贴合" onClick={() => { setCavityMode((value) => { const next = !value; if (next) { setOpeningMm(0); setSection('none'); setShotMode(false) } return next }) }}>型腔视图</ToolButton>
          {shotModel ? (
            <ToolButton active={shotMode} disabled={!interactive} title="展示尚未脱模的制件；只有设计数据明确时才显示直浇口凝料" onClick={() => { setShotMode((value) => { const next = !value; if (next) { setOpeningMm(0); setCavityMode(false); setSection('none') } return next }) }}>成型件</ToolButton>
          ) : null}
          {hasProduct ? (
            <ToolButton active={productFocused} disabled={!interactive} title="相机聚焦产品成型位置并高亮产品实体" onClick={toggleProductFocus}>定位产品</ToolButton>
          ) : null}
          <ToolButton disabled={!interactive} title="相机回到初始视图" onClick={() => viewerRef.current && viewerRef.current.resetView()}>重置视图</ToolButton>
          <ToolButton disabled={!interactive} title="恢复默认显隐、分解与显示模式" onClick={resetDisplay}>重置显示</ToolButton>
          <span className="fmold-toolbar-spacer" />
          <span className="fmold-muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
            {viewParts.filter((part) => part.positions && part.indices).length} / {viewParts.length} 个零件 · 单位 mm
          </span>
        </div>
        {!openingMotion.available && openingMotion.reason ? (
          <div className="fmold-opening-warning" role="status">
            <strong>开模行程不可用</strong>
            {openingMotion.reason}
          </div>
        ) : null}
        <div className="fmold-viewer-host" ref={hostRef}>
          <div className="fmold-canvas-overlay">
            {moldBaseSize ? (
              <span className="fmold-canvas-chip is-accent" title="模架外形尺寸">
                模架 {moldBaseSize}
              </span>
            ) : null}
            {moldBase.seriesName || moldBase.code ? (
              <span className="fmold-canvas-chip">{moldBase.seriesName}{moldBase.code ? ' ' + moldBase.code : ''}</span>
            ) : null}
            {cavity.count > 0 ? <span className="fmold-canvas-chip">{cavity.count} 腔 · {cavity.layout || '1x1'}</span> : null}
            {explode > 0 ? <span className="fmold-canvas-chip">分解 {Math.round(explode * 100)}%</span> : null}
            {section !== 'none' ? <span className="fmold-canvas-chip">剖切 {section.toUpperCase()}</span> : null}
            {cavityMode ? <span className="fmold-canvas-chip is-accent">型腔视图 · Z 剖</span> : null}
          {shotMode ? <span className="fmold-canvas-chip is-accent">{shotModel?.label || '成型件 · 仅制品'}</span> : null}
          {openingMotion.available && openingMotion.warning ? (
            <span className="fmold-canvas-chip is-warn" title="开模过程存在待复核项，拖动仅用于几何复核，不代表可安全开模">
              {openingMotion.trapped > 0 ? `发现 ${openingMotion.trapped} 处脱离受阻 · 仅供复核` : '开模机构须复核 · 仅供几何复核'}
            </span>
          ) : null}
            {validation || alignment ? (
              <span className={'fmold-canvas-chip ' + (validationWarn > 0 ? 'is-warn' : 'is-accent')}
                title="装配校验来自 assembly-check；对齐校验来自模板中心/导柱导套/产品镶件/回针弹簧的中心检查">
                {validationWarn > 0 ? '装配警告 ' + validationWarn + ' 项' : '装配校验通过'}
                {(validationPass + alignmentPass) > 0 ? ' · ' + (validationPass + alignmentPass) + ' 项' : ''}
              </span>
            ) : null}
            {isolated ? <span className="fmold-canvas-chip">隔离 1 个零件</span> : null}
            {productFocused ? <span className="fmold-canvas-chip is-accent">已聚焦产品成型位置</span> : null}
            {detailSummary ? (
              <span className={'fmold-canvas-chip' + (Number(detailSummary.warn) + Number(detailSummary.fail) > 0 ? ' is-warn' : ' is-accent')}
                title={'细节校核：通过 ' + (detailSummary.pass || 0) + ' / 警告 ' + (detailSummary.warn || 0) + ' / 失败 ' + (detailSummary.fail || 0)}>
                {'细节校核 · ' + (Number(detailSummary.warn) + Number(detailSummary.fail) > 0 ? (Number(detailSummary.warn) + Number(detailSummary.fail)) + ' 项待复核' : (detailSummary.pass || 0) + ' 项通过')}
                {detailFeatures && (detailFeatures.featureCount || detailFeatures.total) ? ' · 特征 ' + (detailFeatures.featureCount || detailFeatures.total) : ''}
              </span>
            ) : null}
            {meshErrors > 0 ? <span className="fmold-canvas-chip is-warn">{meshErrors} 个零件缺网格</span> : null}
          </div>
          {!failure ? <div className="fmold-canvas-hint">拖拽旋转 · 滚轮缩放 · 右键平移</div> : null}
          {failure ? (
            <div className="fmold-canvas-fallback" role="alert">
              <div className="fmold-canvas-fallback-title">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3 2.6 20h18.8L12 3Z" />
                  <path d="M12 9v5M12 17v.4" />
                </svg>
                <span>{failure === WEBGL_FALLBACK ? WEBGL_FALLBACK : '三维视图初始化失败'}</span>
              </div>
              <div className="fmold-canvas-fallback-desc">
                {failure === WEBGL_FALLBACK
                  ? '当前窗口或系统没有可用的三维图形环境；概览、二维图纸、物料清单、工艺、报价与风险页签不受影响。'
                  : failure}
              </div>
            </div>
          ) : null}
          {renderable.length === 0 ? (
            <div className="fmold-canvas-fallback" role="status">
              <div className="fmold-canvas-fallback-title">暂无可显示的三维网格</div>
              <div className="fmold-canvas-fallback-desc">
                方案中没有可用的三维网格数据；请确认生成方案时开启了三维装配，或查看二维图纸页签。
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <aside className="fmold-parts">
        <div className="fmold-parts-head">
          <span className="fmold-parts-title">零件列表</span>
          <span className="fmold-muted" style={{ fontSize: 12 }}>{viewParts.length}</span>
          <span className="fmold-parts-actions">
            <button type="button" className="fmold-chip is-sm" onClick={resetDisplay} title="全部显示并恢复默认状态">全部显示</button>
            {isolated ? (
              <button type="button" className="fmold-chip is-sm is-on" onClick={() => setIsolated('')} title="取消隔离">取消隔离</button>
            ) : null}
          </span>
        </div>
        <div className="fmold-parts-list">
          {viewParts.length === 0 ? (
            <div className="fmold-empty" style={{ minHeight: 120 }}>
              <div className="fmold-empty-title">没有零件</div>
              <div className="fmold-empty-desc">方案中没有三维零件数据。</div>
            </div>
          ) : viewParts.map((part) => {
            const hidden = visibleMap.get(part.id) === false
            const isIsolated = isolated === part.id
            const hasMesh = Boolean(part.positions && part.indices)
            const isProduct = part.role === 'product' || part.category === 'product'
            return (
              <div className={'fmold-part-row' + (hidden ? ' is-hidden' : '') + (isIsolated ? ' is-isolated' : '') + (isProduct && productFocused ? ' is-product' : '')} key={part.id}>
                <span className="fmold-part-swatch" style={{ background: part.color }} title={'颜色 ' + part.color} />
                <span className="fmold-part-main">
                  <span className="fmold-part-name" title={part.name}>{part.name}</span>
                  <span className="fmold-part-cat">
                    {part.role ? roleLabel(part.role, part.category) : categoryLabel(part.category)}
                    {isProduct ? ' · 成型位置' : ''}
                    {hasMesh ? '' : ' · 无网格'}
                    {part.explode.xMm || part.explode.yMm || part.explode.zMm ? ' · 可分解' : ''}
                  </span>
                </span>
                <span className="fmold-part-actions">
                  <button
                    type="button"
                    className={'fmold-icon-btn' + (hidden ? '' : ' is-on')}
                    onClick={() => toggleVisible(part.id)}
                    aria-label={hidden ? '显示零件 ' + part.name : '隐藏零件 ' + part.name}
                    title={hidden ? '显示' : '隐藏'}
                  >
                    <EyeGlyph off={hidden} />
                  </button>
                  <button
                    type="button"
                    className={'fmold-icon-btn' + (isIsolated ? ' is-on' : '')}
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
  if (/凹模|型腔镶件|镶块/.test(text)) return mode === 'injection' ? 'insert' : 'die'
  if (/型芯镶件|型芯/.test(text)) return mode === 'injection' ? 'insert' : 'punch'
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

function buildTaperedSprue(rings, cx, cy, segments = 24) {
  const positions = []
  const indices = []
  const ring = (z, radius) => {
    const base = positions.length / 3
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2
      positions.push(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, z)
    }
    return base
  }
  const bases = (Array.isArray(rings) ? rings : [])
    .filter((row) => Array.isArray(row) && row.length >= 2 && Number.isFinite(Number(row[0])) && Number(row[1]) > 0)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map((row) => ring(Number(row[0]), Number(row[1])))
  for (let layer = 1; layer < bases.length; layer += 1) {
    const a = bases[layer - 1]
    const b = bases[layer]
    for (let index = 0; index < segments; index += 1) {
      const next = (index + 1) % segments
      indices.push(a + index, b + index, b + next, a + index, b + next, a + next)
    }
  }
  if (bases.length) {
    const first = bases[0]
    const last = bases[bases.length - 1]
    const capFirst = positions.length / 3
    const firstRow = rings.slice().sort((a, b) => Number(a[0]) - Number(b[0]))[0]
    positions.push(cx, cy, Number(firstRow[0]))
    const lastRow = rings.slice().sort((a, b) => Number(a[0]) - Number(b[0])).at(-1)
    const capLast = positions.length / 3
    positions.push(cx, cy, Number(lastRow[0]))
    for (let index = 0; index < segments; index += 1) {
      const next = (index + 1) % segments
      indices.push(capFirst, first + index, first + next, capLast, last + next, last + index)
    }
  }
  return { positions, indices }
}

function partBounds(part) {
  const positions = part && part.positions
  if (!positions || positions.length < 3) return null
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let index = 0; index + 2 < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(positions[index + axis])
      if (!Number.isFinite(value)) continue
      min[axis] = Math.min(min[axis], value)
      max[axis] = Math.max(max[axis], value)
    }
  }
  return min.every(Number.isFinite) && max.every(Number.isFinite)
    ? { min, max, center: min.map((value, axis) => (value + max[axis]) / 2) }
    : null
}

/** 给内嵌 .mold 网格复用与 STEP 预览一致的成型件筛选。 */
function decorateInlineShot(scene) {
  if (!scene || scene.shotModel || !Array.isArray(scene.parts)) return scene
  const parts = scene.parts.slice()
  const productIndex = parts.findIndex((part) => part && (part.category === 'product' || part.role === 'product') && part.positions)
  if (productIndex < 0) return scene
  const rings = Array.isArray(scene.manufacturing?.opening?.rings) ? scene.manufacturing.opening.rings : null
  const ids = [parts[productIndex].id]
  if (rings && rings.length >= 2) {
    const spruePart = parts.find((part) => part && (part.category === 'sprue' || /浇口套|sprue[-_ ]?bushing/i.test(String(part.name || ''))) && part.positions)
    const box = partBounds(spruePart)
    const origin = box ? box.center : [0, 0, 0]
    const geometry = buildTaperedSprue(rings, origin[0], origin[1])
    if (geometry.positions.length >= 9 && geometry.indices.length >= 3) {
      const id = 'shot-sprue'
      parts.push({
        id,
        name: '直浇口锥形凝料',
        category: 'sprue',
        role: 'sprue',
        color: STEP_COMPONENT_COLORS.sprue,
        visible: false,
        opacity: 1,
        shotOnly: true,
        explode: { xMm: 0, yMm: 0, zMm: 0 },
        positions: new Float32Array(geometry.positions),
        indices: new Uint32Array(geometry.indices),
      })
      ids.push(id)
    }
  }
  return { ...scene, parts, shotModel: { partIds: ids, label: ids.length > 1 ? '成型件（直浇口凝料）' : '成型件（仅制品）' } }
}

function buildStepScene(scene, result, mode = 'injection') {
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
  const parts = source.map((mesh, index) => {
    const category = inferStepCategory(mesh.name, mode)
    const dx = boxes[index].center[0] - globalCenter[0]
    const dy = boxes[index].center[1] - globalCenter[1]
    const dz = boxes[index].center[2] - globalCenter[2]
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
    const amount = maxDim * 0.12
    let motionGroup = 'fixed'
    const name = String(mesh.name || '')
    if (mode === 'hardware') {
      if (category === 'strip' || category === 'product') motionGroup = 'product'
      else if (/导柱/.test(name)) motionGroup = 'fixed'
      else if (boxes[index].center[2] > globalCenter[2]) motionGroup = 'upper'
    } else if (category === 'product') {
      motionGroup = 'product'
    } else if (/顶针|回针|顶杆|弹簧|支撑柱|顶针板/.test(name)) {
      motionGroup = 'ejector'
    } else if (boxes[index].center[2] <= globalCenter[2]) {
      motionGroup = 'moving'
    }
    return {
      id: mesh.id || ('step-part-' + (index + 1)),
      name: mesh.name || ('三维零件 ' + (index + 1)),
      category,
      color: stepColor(mesh.name, category, index),
      visible: true,
      opacity: stepOpacity(category, mode),
      motionGroup,
      explode: { xMm: (dx / length) * amount, yMm: (dy / length) * amount, zMm: (dz / length) * amount },
      positions: mesh.positions instanceof Float32Array ? mesh.positions : new Float32Array(mesh.positions || []),
      indices: mesh.indices instanceof Uint32Array ? mesh.indices : new Uint32Array(mesh.indices || []),
    }
  })
  const opening = scene && scene.manufacturing && scene.manufacturing.opening
  const openingBinding = opening ? applyOpeningAttachments(parts, opening) : { matched: 0, total: 0, complete: false }
  let shotModel = null
  if (mode === 'injection') {
    let productIndex = parts.findIndex((part) => part.category === 'product')
    // 装配 STEP 的产品实体有时没有名称（OCP 只回传几何），用产品包围盒尺寸兜底识别，
    // 否则“成型件”和“定位产品”都不会出现。
    const productBox = Array.isArray(scene && scene.product && scene.product.bboxMm) ? scene.product.bboxMm.map(Number).filter((value) => value > 0) : []
    if (productBox.length === 3) {
      const target = productBox.slice().sort((a, b) => a - b)
      let bestIndex = -1
      let bestScore = Infinity
      boxes.forEach((box, index) => {
        const size = [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]].sort((a, b) => a - b)
        const score = size.reduce((sum, value, axis) => sum + Math.abs(value - target[axis]) / Math.max(1, target[axis]), 0)
        if (score < bestScore) { bestScore = score; bestIndex = index }
      })
      if (bestIndex >= 0 && bestScore < 0.6 && (productIndex < 0 || bestIndex !== productIndex)) {
        productIndex = bestIndex
        parts[bestIndex].category = 'product'
        const productScenePart = Array.isArray(scene && scene.parts) ? scene.parts.find((part) => part && part.category === 'product') : null
        if (productScenePart && productScenePart.name) parts[bestIndex].name = productScenePart.name
      }
    }
    if (productIndex >= 0) {
      const box = boxes[productIndex]
      const addShot = (id, name, geometry, color) => {
        const shotPart = {
          id, name, category: 'sprue', color, visible: false, opacity: 1, shotOnly: true,
          explode: { xMm: 0, yMm: 0, zMm: 0 },
          positions: new Float32Array(geometry.positions),
          indices: new Uint32Array(geometry.indices),
        }
        parts.push(shotPart)
        return shotPart.id
      }
      const opening = scene && scene.manufacturing && scene.manufacturing.opening
      const rings = Array.isArray(opening && opening.rings) ? opening.rings : null
      const ids = [parts[productIndex].id]
      if (rings && rings.length >= 2) {
        // 直浇口轴线以真实浇口套实体中心为基准，不能拿偏置腔位的产品包围盒中心代替。
        const sprueIndex = source.findIndex((mesh) => /浇口套|sprue[-_ ]?bushing/i.test(String(mesh.name || '')))
        const origin = sprueIndex >= 0 ? boxes[sprueIndex].center : [0, 0, 0]
        const sprue = buildTaperedSprue(rings, origin[0], origin[1])
        if (sprue.positions.length >= 9 && sprue.indices.length >= 3) {
          ids.push(addShot('shot-sprue', '直浇口锥形凝料', sprue, STEP_COMPONENT_COLORS.sprue))
        }
      }
      shotModel = {
        partIds: ids,
        label: ids.length > 1 ? '成型件（直浇口凝料）' : '成型件（仅制品）',
      }
    }
  }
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
      ...(opening ? { openingBinding } : {}),
    },
    ...(shotModel ? { shotModel } : {}),
    formingAnimation: mode === 'hardware'
      ? { mode, strokeMm: Math.max(20, Math.min(240, globalSize[2] * 0.45)) }
      : { mode, strokeMm: Math.max(40, Math.min(320, globalSize[2] * 0.5)), ejectMm: Math.max(20, globalSize[2] * 0.12) },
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
      setState({ status: 'fallback', scene, error: '当前环境未提供三维模型读取能力，已回退预览网格' })
      return undefined
    }
    host.readPreviewCadMesh(path).then((result) => {
      if (disposed) return
      if (!result || result.error) throw new Error(result && result.error ? result.error : '无法读取三维装配模型')
      const fullScene = buildStepScene(scene, result, 'injection')
      if (!fullScene) throw new Error('三维装配模型没有可渲染实体')
      setState({ status: 'ready', scene: fullScene, error: '' })
    }).catch((error) => {
      if (disposed) return
      setState({ status: 'fallback', scene, error: error instanceof Error ? error.message : String(error) })
    })
    return () => { disposed = true }
  }, [path, scene])

  if (state.status === 'loading') {
    return (
      <div className="fmold-native3d">
        <div className="fmold-native3d-bar"><span className="fmold-native3d-title">模具三维 · 正在读取完整三维装配模型…</span></div>
        <div className="fmold-loading"><span className="fmold-spinner" />正在加载模具装配三维模型的完整零件网格</div>
      </div>
    )
  }
  if (state.status === 'fallback') {
    return (
      <div className="fmold-native3d">
        <div className="fmold-native3d-bar">
          <span className="fmold-native3d-title">模具三维 · 预览网格</span>
          {state.error ? <span className="fmold-native3d-error">{state.error}</span> : null}
        </div>
        <div className="fmold-native3d-body"><Viewer3D scene={state.scene} docPath={docPath} /></div>
      </div>
    )
  }
  return <Viewer3D scene={state.scene} docPath={docPath} />
}

export default Viewer3D
