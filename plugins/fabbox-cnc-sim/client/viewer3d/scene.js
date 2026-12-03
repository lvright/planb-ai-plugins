/**
 * 3D 视图的渲染底座：WebGL 渲染器、Z 向上相机、环境光、方向光阴影、地面、
 * 轨道交互与预设视角。业务图层只往场景里加对象。
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const VIEW_ANGLES = {
  iso: { az: -52, polar: 62, zoom: 1.0 },
  top: { az: -90, polar: 0.8, zoom: 1.06 },
  front: { az: -90, polar: 88, zoom: 1.02 },
  near: { az: -54, polar: 66, zoom: 0.52 },
}

function easeInOut(value) {
  return value < 0.5 ? 2 * value * value : 1 - (-2 * value + 2) ** 2 / 2
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

export class ViewerScene {
  constructor(container, options = {}) {
    this.container = container
    this.options = options
    this.listeners = { frame: [], resize: [] }
    this.dirty = true
    this.tween = null
    this.viewId = 'iso'
    this.userZoomed = false

    let renderer = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: true })
    } catch (error) {
      throw new Error('当前窗口不支持 WebGL，3D 结果视图不可用。' + (error && error.message ? '（' + error.message + '）' : ''))
    }
    if (!renderer || !renderer.getContext()) throw new Error('当前窗口不支持 WebGL，3D 结果视图不可用。')
    renderer.setPixelRatio(Math.min(2, Math.max(1, window.devicePixelRatio || 1)))
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    // 播放时只有进度 uniform 在变，几何/光源不变；阴影图只在地点/剖切/显示切换时重算。
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    renderer.localClippingEnabled = true
    renderer.domElement.className = 'fcnc-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(renderer.domElement)
    this.renderer = renderer

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50000)
    this.camera.up.set(0, 0, 1)
    this.controls = new OrbitControls(this.camera, renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.screenSpacePanning = true
    this.controls.minDistance = 1
    this.controls.maxDistance = 20000
    this.controls.maxPolarAngle = Math.PI
    this.controls.addEventListener('change', () => { this.userZoomed = true; this.invalidate() })
    this.controls.addEventListener('start', () => { this.tween = null })

    this._initEnvironment()
    this._initLights()
    this._initGround()
    this.bounds = { center: new THREE.Vector3(), radius: 50, size: new THREE.Vector3(100, 100, 10) }
    this.resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null
    if (this.resizeObserver) this.resizeObserver.observe(container)

    this.animate = this.animate.bind(this)
    this.raf = requestAnimationFrame(this.animate)
  }

  _initEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    pmrem.compileEquirectangularShader()
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environment = this.environment
    this.scene.environmentIntensity = 0.55
    pmrem.dispose()
  }

  _initLights() {
    this.hemisphere = new THREE.HemisphereLight(0xf4f8ff, 0x3a4a5a, 0.55)
    this.scene.add(this.hemisphere)

    this.key = new THREE.DirectionalLight(0xffffff, 2.3)
    this.key.castShadow = true
    this.key.shadow.mapSize.set(2048, 2048)
    this.key.shadow.bias = -0.0006
    this.key.shadow.normalBias = 0.4
    this.scene.add(this.key)
    this.scene.add(this.key.target)

    this.fill = new THREE.DirectionalLight(0xdfe9f7, 0.65)
    this.scene.add(this.fill)
    this.rim = new THREE.DirectionalLight(0xffffff, 0.5)
    this.scene.add(this.rim)
  }

  _initGround() {
    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShadowMaterial({ color: 0x22303f, opacity: 0.18, transparent: true, depthWrite: false }),
    )
    this.ground.receiveShadow = true
    this.ground.renderOrder = -1
    this.scene.add(this.ground)

    this.grid = new THREE.GridHelper(100, 20, 0x9aa9b8, 0x9aa9b8)
    this.grid.rotation.x = Math.PI / 2
    this.grid.material.transparent = true
    this.grid.material.opacity = 0.16
    this.grid.material.depthWrite = false
    this.scene.add(this.grid)
  }

  onFrame(listener) {
    this.listeners.frame.push(listener)
    return () => {
      this.listeners.frame = this.listeners.frame.filter((item) => item !== listener)
    }
  }

  onResize(listener) {
    this.listeners.resize.push(listener)
    return () => {
      this.listeners.resize = this.listeners.resize.filter((item) => item !== listener)
    }
  }

  invalidate() {
    this.dirty = true
  }

  updateShadows() {
    if (this.renderer && this.renderer.shadowMap) this.renderer.shadowMap.needsUpdate = true
  }

  setBounds(bbox, stock) {
    const partSize = new THREE.Vector3(bbox.maxX - bbox.minX, bbox.maxY - bbox.minY, bbox.maxZ - bbox.minZ)
    const min = new THREE.Vector3(bbox.minX, bbox.minY, bbox.minZ)
    const max = new THREE.Vector3(bbox.maxX, bbox.maxY, bbox.maxZ)
    if (stock) {
      min.x = Math.min(min.x, -stock.x / 2)
      min.y = Math.min(min.y, -stock.y / 2)
      max.x = Math.max(max.x, stock.x / 2)
      max.y = Math.max(max.y, stock.y / 2)
    }
    const center = min.clone().add(max).multiplyScalar(0.5)
    const size = max.clone().sub(min)
    const partRadius = Math.max(1, partSize.length() / 2)
    const stockRadius = Math.max(1, size.length() / 2)
    this.bounds = {
      min,
      max,
      center,
      size,
      radius: stockRadius,
      focusRadius: Math.max(partRadius * 1.12, stockRadius * 0.78),
    }
    const span = Math.max(size.x, size.y, 1)
    if (!this.axes) {
      this.axes = new THREE.AxesHelper(1)
      this.axes.material.transparent = true
      this.axes.material.opacity = 0.55
      this.axes.material.depthWrite = false
      this.scene.add(this.axes)
    }
    this.axes.scale.setScalar(Math.max(2, Math.max(partSize.x, partSize.y) * 0.22))
    this.axes.position.set(min.x, min.y, min.z - 0.1)
    this.ground.geometry.dispose()
    this.ground.geometry = new THREE.PlaneGeometry(span * 5, span * 5)
    this.ground.position.set(center.x, center.y, min.z - 0.35)
    this.grid.scale.setScalar(Math.max(0.5, span / 100))
    this.grid.position.set(center.x, center.y, min.z - 0.3)
    this.grid.material.opacity = 0.14

    const distance = Math.max(10, this.bounds.radius * 2.8)
    this.key.position.set(center.x + span * 0.9, center.y - span * 1.1, max.z + span * 2.2)
    this.key.target.position.copy(center)
    this.key.shadow.camera.left = -span * 1.8
    this.key.shadow.camera.right = span * 1.8
    this.key.shadow.camera.top = span * 1.8
    this.key.shadow.camera.bottom = -span * 1.8
    this.key.shadow.camera.near = 0.5
    this.key.shadow.camera.far = distance * 6
    this.key.shadow.camera.updateProjectionMatrix()
    this.updateShadows()
    this.fill.position.set(center.x - span * 1.2, center.y + span * 0.8, center.z + span * 1.2)
    this.rim.position.set(center.x + span * 0.2, center.y + span * 1.4, center.z + span * 0.6)
    this.resetView(true)
  }

  _cameraTarget(id, zoom = 1) {
    const angle = VIEW_ANGLES[id] || VIEW_ANGLES.iso
    const polar = (angle.polar * Math.PI) / 180
    const az = (angle.az * Math.PI) / 180
    const radius = this.bounds.focusRadius || this.bounds.radius
    const distance = (radius / Math.sin((this.camera.fov * Math.PI) / 360)) * 1.02 * (angle.zoom || 1) * zoom
    const position = new THREE.Vector3(
      this.bounds.center.x + distance * Math.sin(polar) * Math.cos(az),
      this.bounds.center.y + distance * Math.sin(polar) * Math.sin(az),
      this.bounds.center.z + distance * Math.cos(polar),
    )
    return { position, target: this.bounds.center.clone(), distance }
  }

  setView(id, immediate = false) {
    const preset = this._cameraTarget(id)
    this.viewId = id
    this.userZoomed = false
    if (immediate) {
      this.camera.position.copy(preset.position)
      this.controls.target.copy(preset.target)
      this.camera.lookAt(preset.target)
      this.controls.update()
      this.invalidate()
      return
    }
    this.tween = {
      from: this.camera.position.clone(),
      to: preset.position,
      fromTarget: this.controls.target.clone(),
      toTarget: preset.target,
      start: performance.now(),
      duration: 360,
    }
    this.invalidate()
  }

  resetView(immediate = false) {
    this.setView('iso', immediate)
  }

  zoomBy(factor) {
    const direction = this.camera.position.clone().sub(this.controls.target)
    const distance = clamp(direction.length() / factor, this.controls.minDistance, this.controls.maxDistance)
    direction.setLength(distance)
    this.camera.position.copy(this.controls.target).add(direction)
    this.controls.update()
    this.invalidate()
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    for (const listener of this.listeners.resize) {
      try {
        listener({ width, height })
      } catch (error) {
        // 单个图层尺寸适配失败不影响渲染。
      }
    }
    this.invalidate()
  }

  setTheme(theme) {
    this.ground.material.color.copy(theme.shadow)
    this.ground.material.opacity = theme.shadowOpacity
    this.grid.material.color.copy(theme.grid)
    this.grid.material.opacity = theme.dark ? 0.28 : 0.14
    this.key.intensity = theme.dark ? 1.85 : 2.3
    this.hemisphere.intensity = theme.dark ? 0.42 : 0.55
    this.scene.environmentIntensity = theme.dark ? 0.34 : 0.55
    this.renderer.toneMappingExposure = theme.dark ? 0.95 : 1.05
    if (this.axes) this.axes.material.opacity = theme.dark ? 0.7 : 0.55
    this.invalidate()
  }

  animate() {
    this.raf = requestAnimationFrame(this.animate)
    const now = performance.now()
    if (this.tween) {
      const t = clamp((now - this.tween.start) / this.tween.duration, 0, 1)
      const k = easeInOut(t)
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, k)
      this.controls.target.lerpVectors(this.tween.fromTarget, this.tween.toTarget, k)
      if (t >= 1) this.tween = null
      this.invalidate()
    }
    this.controls.update()
    if (!this.dirty) return
    this.dirty = false
    this.renderer.render(this.scene, this.camera)
    for (const listener of this.listeners.frame) {
      try {
        listener()
      } catch (error) {
        // 覆盖层刷新失败不应中断渲染循环。
      }
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    if (this.resizeObserver) this.resizeObserver.disconnect()
    this.controls.dispose()
    this.scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose()
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose())
        else object.material.dispose()
      }
    })
    if (this.environment) this.environment.dispose()
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode) this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
  }
}
