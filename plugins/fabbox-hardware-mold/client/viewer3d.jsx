/**
 * 3D 模具装配视图：把 .hmold 的 parts 量化网格还原成交互式 3D 场景。
 *
 * 坐标系沿用模具行业惯例：下模座底面 Z=0、+Z 向上，模架宽度沿 X、长度沿 Y。
 * 渲染按需触发（invalidate → requestAnimationFrame），卸载时取消帧、断开观察者并
 * 释放 renderer / geometry / material；没有 WebGL 时抛中文错误，由外层显示降级提示。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { boundsFromParts, categoryLabel, formatNumber, formatTonnage, sortParts, stripModeLabel } from './decode.js'

const WEBGL_FALLBACK = '当前环境不支持 3D 预览'
const CAMERA_DIRECTION = new THREE.Vector3(1, -1.18, 0.86).normalize()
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
export class HardwareViewer3D {
  constructor(container, scene, options = {}) {
    if (!container) throw new Error('3D 容器不存在')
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
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(part.color),
        metalness: 0.12,
        roughness: 0.64,
        side: THREE.DoubleSide,
        transparent: part.opacity < 1,
        opacity: part.opacity,
      })
      const mesh = new THREE.Mesh(geometry, material)
      const group = new THREE.Group()
      group.add(mesh)
      this.root.add(group)
      this.parts.push({ part, group, mesh, material, geometry, baseOpacity: part.opacity })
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

  /** 相机自动适配：按零件包围盒半径与视场角算距离，远景按包围盒放大。 */
  fitCamera() {
    const bounds = boundsFromParts(this.parts.map((entry) => entry.part)) || {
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
    const distance = (radius * 1.55) / Math.sin((this.camera.fov * Math.PI) / 360)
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
      const visible = this.visibleMap.get(entry.part.id) !== false
      const isolated = this.isolated === '' || this.isolated === entry.part.id
      entry.group.visible = visible && isolated
    }
  }

  setExplode(factor) {
    const value = Math.max(0, Math.min(1, Number(factor) || 0))
    if (value === this.explode) return
    this.explode = value
    for (const entry of this.parts) {
      entry.group.position.set(entry.part.explode.xMm * value, entry.part.explode.yMm * value, entry.part.explode.zMm * value)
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
      entry.material.depthWrite = !value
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
export function Viewer3D({ scene }) {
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
  const hasProduct = useMemo(() => parts.some((part) => part.category === 'strip' && part.positions), [parts])

  useEffect(() => {
    setVisibleMap(initialVisibility(parts))
    setIsolated('')
    setExplode(0)
    setWireframe(false)
    setTransparent(false)
    setProductFocused(false)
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
    if (viewerRef.current) viewerRef.current.setExplode(explode)
  }, [explode])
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

  const interactive = ready && !failure
  const toggleProductFocus = useCallback(() => {
    setProductFocused((value) => {
      if (!value && viewerRef.current && !viewerRef.current.focusCategory('strip')) return false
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
              onChange={(event) => setExplode(Number(event.target.value))}
              aria-label="分解视图"
              disabled={!interactive}
            />
            <span className="fhmold-field-value">{Math.round(explode * 100)}%</span>
          </label>
          <ToolButton active={wireframe} disabled={!interactive} title="切换线框显示" onClick={() => setWireframe((value) => !value)}>线框</ToolButton>
          <ToolButton active={transparent} disabled={!interactive} title="半透明显示内部结构" onClick={() => setTransparent((value) => !value)}>透明</ToolButton>
          {hasProduct ? (
            <ToolButton active={productFocused} disabled={!interactive} title="相机聚焦条料/落料件位置并高亮实体" onClick={toggleProductFocus}>定位产品</ToolButton>
          ) : null}
          <ToolButton disabled={!interactive} title="相机回到初始视图" onClick={() => viewerRef.current && viewerRef.current.resetView()}>重置视图</ToolButton>
          <ToolButton disabled={!interactive} title="恢复默认显隐、分解与显示模式" onClick={resetDisplay}>重置显示</ToolButton>
          <span className="fhmold-toolbar-spacer" />
          <span className="fhmold-muted" style={{ fontSize: 10.5, whiteSpace: 'nowrap' }}>
            {renderable.length} / {parts.length} 个零件 · 单位 mm
          </span>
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
            {isolated ? <span className="fhmold-canvas-chip">隔离 1 个零件</span> : null}
            {productFocused ? <span className="fhmold-canvas-chip is-accent">已聚焦条料 / 落料件</span> : null}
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
                方案 JSON 的 parts 没有有效网格数据；请确认生成方案时开启了 3D 构建，或查看 2D 图纸页签。
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <aside className="fhmold-parts">
        <div className="fhmold-parts-head">
          <span className="fhmold-parts-title">零件列表</span>
          <span className="fhmold-muted" style={{ fontSize: 10.5 }}>{parts.length}</span>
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
              <div className="fhmold-empty-desc">方案 JSON 的 parts 为空。</div>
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
                    {categoryLabel(part.category)}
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

export default Viewer3D
