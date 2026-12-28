/**
 * PCB 3D 视图：成品外观 / 图层透视 / 分层展开三套查看方式，网络高亮可跨层点亮走线与过孔。
 * 渲染在 WebGL 画布里完成，工具栏与图层面板覆盖在画布上方；本地实体和封装估算分开标注。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { assemblyModels } from '../api.js'
import { loadAssembly } from './assembly-step.js'
import { Icon } from '../icons.jsx'
import { isCopperLayerName } from './layer-style.js'
import { LayerStrip, LayerInspector } from './layer-inspector.jsx'
import { inspectLayer, copperSpan, mountedFootprints } from './layer-inspector.js'
import {
  DEFAULT_MASK_COLOR,
  PCB_MASK_COLORS,
  buildPcb3DScene,
  listPcb3DLayers
} from './pcb3d-scene.js'

const MODES = [
  { id: 'realistic', label: '成品', title: '阻焊与器件成品外观' },
  { id: 'layers', label: '图层', title: '透视显示全部铜层与丝印' },
  { id: 'exploded', label: '分层', title: '铜层垂直展开，过孔与高亮网络跨层连通' },
]

const VIEWS = [
  { id: 'iso', label: '等轴测' },
  { id: 'top', label: '顶视' },
  { id: 'bottom', label: '底视' },
  { id: 'fit', label: '适配' },
]

const VIEW_HINTS = {
  realistic: '单击器件查看详情 · 单击铜箔高亮网络 · 拖动旋转 · 双击复位',
  layers: '全部铜层已透视 · 可逐层显隐与仅看一层 · 点击铜箔高亮网络',
  exploded: '各铜层已拉开 · 选中网络后过孔与走线跨层点亮',
}

function fitSceneCamera(engine, bounds, preset) {
  if (!engine || !bounds) return
  const sphere = new THREE.Sphere()
  bounds.getBoundingSphere(sphere)
  const center = bounds.getCenter(new THREE.Vector3())
  const half = bounds.getSize(new THREE.Vector3()).multiplyScalar(0.5)
  const radius = Math.max(2, sphere.radius)
  const fov = THREE.MathUtils.degToRad(engine.camera.fov)
  const aspect = engine.camera.aspect || 1
  const tangent = Math.max(0.05, Math.tan(fov / 2))
  let distance
  let direction
  if (preset === 'iso') direction = new THREE.Vector3(0.53, 1.34, 1.05).normalize()
  else if (preset === 'top') direction = new THREE.Vector3(0, 1, 0.02).normalize()
  else if (preset === 'bottom') direction = new THREE.Vector3(0, -1, 0.02).normalize()
  else {
    direction = engine.camera.position.clone().sub(engine.controls.target)
    if (direction.lengthSq() < 1e-8) direction.set(0.53, 1.34, 1.05)
    direction.normalize()
  }
  // 投影八个角，包含连接器高度和背面引脚。横竖视窗均按可见范围适配。
  const right = new THREE.Vector3().crossVectors(engine.camera.up, direction).normalize()
  const up = new THREE.Vector3().crossVectors(direction, right).normalize()
  distance = 2
  for (const x of [-half.x, half.x]) for (const y of [-half.y, half.y]) for (const z of [-half.z, half.z]) {
    const point = new THREE.Vector3(x, y, z)
    const max = Math.max(Math.abs(point.dot(right)) / aspect, Math.abs(point.dot(up)))
    distance = Math.max(distance, point.dot(direction) + max * 1.08 / tangent)
  }
  engine.fitTo = bounds
  engine.controls.target.copy(center)
  engine.camera.position.copy(center).addScaledVector(direction, distance)
  engine.camera.near = Math.max(0.05, distance / 250)
  engine.camera.far = Math.max(600, distance * 24)
  engine.camera.updateProjectionMatrix()
  engine.controls.minDistance = Math.max(0.4, radius * 0.12)
  engine.controls.maxDistance = Math.max(80, distance * 9)
  engine.controls.update()
}

function objectVisibleInScene(object) {
  let current = object
  while (current) {
    if (current.visible === false) return false
    current = current.parent
  }
  return true
}

export function Pcb3DCanvas(props) {
  const source = props && typeof props === 'object' ? props : {}
  const model = source.model || null
  const controlled = typeof source.onHighlightNet === 'function'
  const [assembly, setAssembly] = useState(null)
  const [selected, setSelected] = useState(null)
  const [parts, setParts] = useState([])
  const [localNet, setLocalNet] = useState('')
  const activeNet = controlled ? String(source.highlightNet || '') : localNet
  const [display, setMode] = useState('realistic')
  const [located, setLocated] = useState(null)
  const [layerParts, setLayerParts] = useState(true)
  const [maskColor, setMaskColor] = useState(DEFAULT_MASK_COLOR)
  const [hidden, setHiddenLayers] = useState(() => new Set())
  const [components, setShowComponents] = useState(true)
  const [view, setView] = useState('iso')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [sceneError, setSceneError] = useState('')
  const [netMatched, setNetMatched] = useState(true)
  const [retryTick, setRetryTick] = useState(0)
  const layerInfo = useMemo(() => listPcb3DLayers(model), [model])
  const layerRows = layerInfo.rows
  const single = useMemo(() => inspectLayer(model, source.layerFocus, layerInfo.copper), [model, source.layerFocus, layerInfo])
  const focus = single?.name || ''
  const mode = focus && display === 'realistic' ? 'layers' : display
  const hiddenLayers = useMemo(() => focus ? new Set(layerRows.filter((r) => r.name !== focus).map((r) => r.name)) : hidden, [layerRows, focus, hidden])
  const showComponents = single ? layerParts && single.parts.length > 0 : components

  const mountRef = useRef(null)
  const engineRef = useRef(null)
  const sceneDataRef = useRef(null)
  const activeNetRef = useRef(activeNet)
  const hiddenRef = useRef(hiddenLayers)
  const focusRef = useRef(focus)
  const locatedRef = useRef(located)
  const previousFocus = useRef('')
  const savedView = useRef('iso')
  const componentsRef = useRef(showComponents)
  const reduceMotionRef = useRef(false)
  const applyViewRef = useRef(null)
  const pickNetRef = useRef(null)
  const viewRef = useRef(view)
  const prevModelRef = useRef(null)
  const prevModeRef = useRef(null)
  activeNetRef.current = activeNet
  hiddenRef.current = hiddenLayers
  focusRef.current = focus
  locatedRef.current = located
  componentsRef.current = showComponents
  viewRef.current = view

  const current = assembly?.model === model ? assembly : null
  const models = current?.models
  const choices = useMemo(() => {
    const fps = model?.pcb?.footprints || []
    const mounted = new Set(mountedFootprints(fps))
    return fps.map((fp, index) => ({ fp, index })).filter(item => mounted.has(item.fp))
      .sort((a, b) => (a.fp.ref || '').localeCompare(b.fp.ref || '', 'en', { numeric: true }))
  }, [model])
  const componentCount = choices.length
  const part = parts.find(entry => entry.index === selected)
  const fp = selected == null ? null : model.pcb.footprints[selected]
  const coverage = parts.filter(p => p.local).length
  const readyForModels = Boolean(model?.project?.assemblyRevision && componentCount)
  const showAssembly = mode === 'realistic' && !focus
  const pickPartRef = useRef(null)
  const focusPart = useCallback((index) => {
    const entry = sceneDataRef.current?.parts.find(p => p.index === index)
    setSelected(index)
    if (!entry || entry.bounds.isEmpty()) return
    const bounds = entry.bounds.clone().expandByScalar(0.8)
    const preset = entry.footprint.layer === 'B.Cu' ? 'bottom' : 'iso'
    fitSceneCamera(engineRef.current, bounds, preset)
    setView(preset)
  }, [])
  pickPartRef.current = showAssembly ? setSelected : null

  useEffect(() => {
    let stale = false
    setAssembly(null)
    if (readyForModels) {
      assemblyModels(model.project).then(loadAssembly).then(data => {
        if (!stale) setAssembly({ model, ...data })
      }).catch(() => {
        if (!stale) setAssembly({ model, error: '本地实体加载失败，请检查模型库及 KiCad 运行时' })
      })
    }
    return () => { stale = true }
  }, [model, readyForModels, retryTick])

  useEffect(() => { setSelected(null) }, [model, mode, focus])

  const netOptions = useMemo(() => {
    const map = new Map()
    const pcb = model && model.pcb
    for (const net of Array.isArray(pcb && pcb.nets) ? pcb.nets : []) {
      if (net && net.name) map.set(net.name, { name: net.name, padCount: Number(net.padCount) || 0 })
    }
    for (const net of Array.isArray(model && model.nets) ? model.nets : []) {
      if (net && net.name && !map.has(net.name)) {
        map.set(net.name, { name: net.name, padCount: Number(net.pinCount !== undefined ? net.pinCount : net.padCount) || 0 })
      }
    }
    for (const item of Array.isArray(pcb && pcb.items) ? pcb.items : []) {
      if (item && item.net && !map.has(item.net)) map.set(item.net, { name: item.net, padCount: 0 })
    }
    if (activeNet && !map.has(activeNet)) map.set(activeNet, { name: activeNet, padCount: 0 })
    return Array.from(map.values()).sort((left, right) => right.padCount - left.padCount || left.name.localeCompare(right.name))
  }, [model, activeNet])

  const netSummary = useMemo(() => {
    if (!activeNet) return null
    const layers = new Set()
    let vias = 0
    let pads = 0
    let tracks = 0
    let length = 0
    const items = model && model.pcb && Array.isArray(model.pcb.items) ? model.pcb.items : []
    for (const item of items) {
      if (!item || item.net !== activeNet || item.plated === false) continue
      if (item.t === 'via') {
        vias += 1
        for (const layer of copperSpan(item, layerInfo.copper)) layers.add(layer)
        continue
      }
      if (item.t === 'pad') {
        pads += 1
        if (item.through) for (const layer of layerInfo.copper) layers.add(layer)
        else if (isCopperLayerName(item.layer)) layers.add(item.layer)
        continue
      }
      if (isCopperLayerName(item.layer)) layers.add(item.layer)
      if (item.t === 'line') {
        tracks += 1
        length += Math.hypot((Number(item.x2) || 0) - (Number(item.x1) || 0), (Number(item.y2) || 0) - (Number(item.y1) || 0))
      } else if (item.t === 'arc') {
        tracks += 1
      }
    }
    return { layers: Array.from(layers), vias, pads, tracks, length }
  }, [model, activeNet, layerInfo])

  const changeNet = useCallback((name) => {
    const next = String(name || '')
    if (typeof source.onHighlightNet === 'function') source.onHighlightNet(next)
    else setLocalNet(next)
  }, [source.onHighlightNet])

  const pickNet = useCallback((name) => {
    if (!name) return
    setLocated(null)
    changeNet(activeNetRef.current === name ? '' : name)
  }, [changeNet])
  pickNetRef.current = pickNet

  const applyView = useCallback((preset) => {
    const engine = engineRef.current
    const data = sceneDataRef.current
    if (!engine) return
    const bounds = data ? focus ? data.layerBounds(focus) : data.bounds : null
    setLocated(null)
    setSelected(null)
    if (bounds) fitSceneCamera(engine, bounds, preset)
    if (preset !== 'fit') setView(preset)
  }, [focus])
  applyViewRef.current = applyView

  const isolateLayer = (name) => {
    if (!focus && name) savedView.current = viewRef.current
    setLocated(null)
    changeNet('')
    source.onLayerFocus(name)
  }
  const locate = (row) => {
    changeNet(row?.net || '')
    setLocated(row)
    if (row?.fp) setLayerParts(true)
    const data = sceneDataRef.current
    if (data) {
      const preset = focus === 'B.Cu' ? 'bottom' : 'top'
      fitSceneCamera(engineRef.current, data.layerBounds(focus, row?.point), preset)
      setView(preset)
    }
  }

  const changeMode = useCallback((next) => {
    if (next === mode) return
    if (next === 'realistic' && focus) isolateLayer('')
    setMode(next)
    if (next === 'realistic') {
      setShowComponents(true)
      setHiddenLayers(new Set())
    }
    else if (mode === 'realistic') setShowComponents(false)
  }, [mode, focus, source.onLayerFocus, changeNet])

  const toggleLayer = useCallback((name) => {
    setHiddenLayers((current) => {
      const next = new Set(current)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }, [])

  const showAllLayers = useCallback(() => {
    setHiddenLayers(new Set())
  }, [])

  useEffect(() => {
    setHiddenLayers(new Set())
  }, [model])

  // 渲染器与轨道控制只创建一次；切显示模式只重建场景内容
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch (creationError) {
      setError('当前环境不支持 WebGL，3D 视图不可用。')
      return undefined
    }
    setError('')
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(mount.clientWidth || 640, mount.clientHeight || 420)
    renderer.setClearColor(0x000000, 0)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, (mount.clientWidth || 640) / (mount.clientHeight || 420), 0.2, 4000)
    camera.position.set(30, 40, 30)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.screenSpacePanning = true
    controls.minPolarAngle = 0.012
    controls.maxPolarAngle = Math.PI - 0.012
    controls.rotateSpeed = 0.85
    controls.zoomSpeed = 0.9
    controls.panSpeed = 0.85

    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const envTexture = pmrem.fromScene(room, 0.04).texture
    scene.environment = envTexture
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.66
    if (typeof room.dispose === 'function') room.dispose()
    pmrem.dispose()

    scene.add(new THREE.HemisphereLight(0xe8f1ff, 0x0a1118, 0.28))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65)
    keyLight.position.set(80, 160, 60)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(2048, 2048)
    keyLight.shadow.bias = -0.0002
    keyLight.shadow.normalBias = 0.03
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 600
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xb9cff2, 0.48)
    fillLight.position.set(-90, 70, -60)
    scene.add(fillLight)
    const rimLight = new THREE.DirectionalLight(0xffe3bf, 0.5)
    rimLight.position.set(-40, 60, 110)
    scene.add(rimLight)
    const underLight = new THREE.DirectionalLight(0xd7e6ff, 2.1)
    underLight.position.set(30, -120, 50)
    scene.add(underLight)

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.24 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -2
    ground.receiveShadow = true
    ground.userData.noShadow = true
    scene.add(ground)

    const engine = {
      renderer,
      scene,
      camera,
      controls,
      keyLight,
      fillLight,
      rimLight,
      underLight,
      ground,
      envTexture,
      raycaster: new THREE.Raycaster(),
      built: null,
    }
    controls.addEventListener('start', () => { engine.fitTo = null })
    engineRef.current = engine
    const motionQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
    reduceMotionRef.current = Boolean(motionQuery && motionQuery.matches)

    const pointer = { active: false, pointerId: -1, downX: 0, downY: 0 }
    const pickAt = (event) => {
      const data = sceneDataRef.current
      if (!data) return
      const rect = renderer.domElement.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )
      engine.raycaster.setFromCamera(ndc, camera)
      const hits = engine.raycaster.intersectObjects(data.pickables, false)
      const hit = hits.find(entry => objectVisibleInScene(entry.object))
      const info = hit?.object.userData
      if (pickPartRef.current) pickPartRef.current(info?.partIndex ?? null)
      if (info?.net) pickNetRef.current?.(info.net)
    }
    const onPointerDown = (event) => {
      if (event.button !== 0) return
      pointer.active = true
      pointer.pointerId = event.pointerId
      pointer.downX = event.clientX
      pointer.downY = event.clientY
    }
    const onPointerUp = (event) => {
      if (!pointer.active || event.button !== 0) return
      pointer.active = false
      const moved = Math.hypot(event.clientX - pointer.downX, event.clientY - pointer.downY)
      if (moved > 6) return
      pickAt(event)
    }
    const onPointerCancel = () => { pointer.active = false }
    const onDoubleClick = () => {
      if (applyViewRef.current) applyViewRef.current('iso')
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointercancel', onPointerCancel)
    renderer.domElement.addEventListener('dblclick', onDoubleClick)

    const resize = () => {
      const width = mount.clientWidth || 640
      const height = mount.clientHeight || 420
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      if (engine.fitTo) fitSceneCamera(engine, engine.fitTo, 'fit')
      else if (focusRef.current && sceneDataRef.current) {
        fitSceneCamera(engine, sceneDataRef.current.layerBounds(focusRef.current, locatedRef.current?.point), viewRef.current)
      }
    }
    const observer = new ResizeObserver(resize)
    observer.observe(mount)
    resize()

    let frame = 0
    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const animate = () => {
      frame = requestAnimationFrame(animate)
      controls.update()
      const data = sceneDataRef.current
      if (data && !reduceMotionRef.current) {
        const elapsed = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt) / 1000
        const phase = Math.sin(elapsed * 4.2)
        for (const material of data.pulseMaterials || []) {
          if (material && material.emissiveIntensity !== undefined) material.emissiveIntensity = 1.25 + phase * 0.45
        }
      }
      renderer.render(scene, camera)
    }
    animate()
    setReady(true)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel)
      renderer.domElement.removeEventListener('dblclick', onDoubleClick)
      controls.dispose()
      if (sceneDataRef.current) {
        const data = sceneDataRef.current
        scene.remove(data.root)
        data.dispose()
        sceneDataRef.current = null
      }
      if (engine.built) engine.built = null
      scene.environment = null
      envTexture.dispose()
      ground.geometry.dispose()
      ground.material.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
      engineRef.current = null
    }
  }, [])

  // 场景内容：模型、显示模式、阻焊色变化时重建；图层显隐与高亮走增量更新
  useEffect(() => {
    const engine = engineRef.current
    if (!engine || !model) return undefined
    let built = null
    try {
      built = buildPcb3DScene(model, { mode, maskColor, models })
      setParts(built.parts)
    } catch (buildError) {
      setSceneError(String(buildError && buildError.message ? buildError.message : buildError))
      return undefined
    }
    setSceneError('')
    sceneDataRef.current = built
    engine.built = built
    engine.scene.add(built.root)
    built.root.traverse((child) => {
      if (!child.isMesh) return
      const noShadow = Boolean(child.userData && child.userData.noShadow)
      child.castShadow = !noShadow
      child.receiveShadow = !noShadow
    })
    const maxDim = Math.max(built.extent.x, built.extent.z, 12)
    const half = Math.max(14, maxDim * 0.8)
    engine.keyLight.position.set(maxDim * 0.85, maxDim * 1.9 + 25, maxDim * 0.9)
    engine.keyLight.shadow.camera.left = -half
    engine.keyLight.shadow.camera.right = half
    engine.keyLight.shadow.camera.top = half
    engine.keyLight.shadow.camera.bottom = -half
    engine.keyLight.shadow.camera.far = Math.max(400, maxDim * 6)
    engine.keyLight.shadow.camera.updateProjectionMatrix()
    engine.fillLight.position.set(-maxDim * 1.1, maxDim * 1.2, -maxDim * 0.8)
    engine.rimLight.position.set(-maxDim * 0.6, maxDim * 0.9, maxDim * 1.4)
    engine.underLight.position.set(maxDim * 0.5, -maxDim * 1.4, maxDim * 0.8)
    engine.ground.position.y = built.bounds.min.y - 1.4
    built.applyVisibility({ hidden: hiddenRef.current, showComponents: componentsRef.current })
    const matched = built.applyHighlight(activeNetRef.current)
    setNetMatched(Boolean(matched) || !activeNetRef.current)
    const previousModel = prevModelRef.current
    const previousMode = prevModeRef.current
    if (previousModel !== model || !previousMode) {
      fitSceneCamera(engine, built.bounds, 'iso')
      setView('iso')
    } else if (previousMode !== mode) {
      if (mode === 'exploded' && (viewRef.current === 'top' || viewRef.current === 'bottom')) {
        fitSceneCamera(engine, built.bounds, 'iso')
        setView('iso')
      } else {
        fitSceneCamera(engine, built.bounds, 'fit')
      }
    }
    if (previousMode === mode && previousModel === model && engine.fitTo && !focus) {
      if (selected != null) focusPart(selected)
      else fitSceneCamera(engine, built.bounds, 'fit')
    }
    prevModelRef.current = model
    prevModeRef.current = mode
    return () => {
      if (sceneDataRef.current === built) sceneDataRef.current = null
      if (engine.built === built) engine.built = null
      if (engine.scene) engine.scene.remove(built.root)
      built.dispose()
    }
  }, [model, mode, maskColor, retryTick, models])

  useEffect(() => {
    const data = sceneDataRef.current
    if (data) data.applyVisibility({ hidden: hiddenLayers, showComponents })
  }, [hiddenLayers, showComponents, mode, maskColor, retryTick])

  useEffect(() => {
    const data = sceneDataRef.current
    if (!data) return
    const matched = data.applyHighlight(activeNet)
    setNetMatched(Boolean(matched) || !activeNet)
  }, [activeNet, mode, maskColor, retryTick, model, hiddenLayers])

  useEffect(() => {
    const data = sceneDataRef.current
    if (!data) return
    const prior = previousFocus.current
    previousFocus.current = focus
    if (focus) {
      const preset = focus === 'B.Cu' ? 'bottom' : 'top'
      fitSceneCamera(engineRef.current, data.layerBounds(focus, locatedRef.current?.point), preset)
      setView(preset)
    } else if (prior) {
      fitSceneCamera(engineRef.current, data.bounds, savedView.current)
      setView(savedView.current)
    }
  }, [focus, model, mode, retryTick])

  if (error) {
    return (
      <div className="fpcb-3d fpcb-3d--error">
        <Icon name="alert-circle" size={26} />
        <strong>3D 视图不可用</strong>
        <span>{error}</span>
      </div>
    )
  }

  const innerLayers = layerInfo.copper.length > 2
  const netSummaryText = netSummary && netSummary.layers.length
    ? '跨 ' + netSummary.layers.length + ' 层 · ' + netSummary.vias + ' 过孔 · ' + netSummary.pads + ' 焊盘'
    : ''
  const footerHint = !ready ? '正在构建 3D 场景…' : VIEW_HINTS[mode] || VIEW_HINTS.realistic

  return (
    <div className={'fpcb-3d' + (single ? ' fpcb-3d--solo' : showAssembly ? ' fpcb-3d--assembly' : '')}>
      <LayerStrip copper={layerInfo.copper} active={focus} onChange={isolateLayer} />
      {single && <LayerInspector key={focus} data={single} onLocate={locate} selection={located || activeNet} />}
      {showAssembly && <div className="fpcb-assembly-bar">
        <label>器件
          <select className="fpcb-select" aria-label="定位三维器件" value={selected ?? ''} onChange={event => {
            if (event.target.value === '') applyView('iso')
            else focusPart(Number(event.target.value))
          }}>
            <option value="">全板 · {componentCount} 件</option>
            {choices.map(({ fp, index }) => <option key={index} value={index}>
              {fp.ref || '未标注'} · {fp.mpn || fp.value || fp.libId} · {models?.has(index) ? 'STEP' : fp.modelHidden ? '隐藏' : '估算'}
            </option>)}
          </select>
        </label>
        <span role="status">{readyForModels && !current ? '正在匹配本地模型…' :
          current?.error || ('STEP ' + coverage + ' / ' + componentCount + ' · 估算 ' + (parts.length - coverage) +
          (componentCount > parts.length ? ' · 未显示 ' + (componentCount - parts.length) : ''))}</span>
        {current?.error && <button type="button" className="fpcb-board-tool" onClick={() => setRetryTick(n => n + 1)}>重试</button>}
      </div>}
      <div ref={mountRef} className="fpcb-3d-stage" role="img" aria-label="PCB 3D 预览" />
      {sceneError ? (
        <div className="fpcb-3d-fail" role="alert">
          <Icon name="alert-circle" size={26} />
          <strong>3D 场景构建失败</strong>
          <span>{sceneError}</span>
          <button type="button" className="fpcb-3d-retry" onClick={() => setRetryTick((value) => value + 1)}>重试</button>
        </div>
      ) : null}

      {!single && <div className="fpcb-3d-side">
        {mode === 'realistic' ? (
          <div className="fpcb-3d-panel fpcb-3d-panel--finish" role="group" aria-label="阻焊颜色">
            <span className="fpcb-3d-panel-title">阻焊</span>
            {PCB_MASK_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={'fpcb-3d-finish-swatch' + (maskColor === item.hex ? ' is-on' : '')}
                style={{ background: item.hex }}
                aria-label={item.label}
                aria-pressed={maskColor === item.hex}
                title={item.label}
                onClick={() => setMaskColor(item.hex)}
              />
            ))}
          </div>
        ) : (
          <div className="fpcb-3d-panel" role="group" aria-label="图层显隐">
            <div className="fpcb-3d-panel-head">
              <span>图层</span>
              <button type="button" className="fpcb-3d-panel-link" onClick={showAllLayers} disabled={hiddenLayers.size === 0}>全部显示</button>
            </div>
            {layerRows.map((row) => {
              const visible = !hiddenLayers.has(row.name)
              return (
                <div key={row.name} className={'fpcb-3d-layer' + (visible ? '' : ' is-off')}>
                  <button
                    type="button"
                    className="fpcb-3d-eye"
                    aria-label={(visible ? '隐藏 ' : '显示 ') + row.label}
                    aria-pressed={visible}
                    title={(visible ? '隐藏 ' : '显示 ') + row.label}
                    onClick={() => toggleLayer(row.name)}
                  >
                    <Icon name={visible ? 'eye' : 'eye-off'} size={13} />
                  </button>
                  <i className="fpcb-3d-swatch-dot" style={{ background: row.color }} aria-hidden="true" />
                  {row.kind === 'copper' ? (
                    <button type="button" className="fpcb-3d-layer-name fpcb-3d-panel-link" title={'仅显示 ' + row.name} onClick={() => isolateLayer(row.name)}>{row.label}</button>
                  ) : <span className="fpcb-3d-layer-name" title={row.label}>{row.label}</span>}
                  <span className="fpcb-3d-layer-count" title="该层图元数">{row.count}</span>
                  {row.kind === 'copper' ? (
                    <button
                      type="button"
                      className="fpcb-3d-only"
                      title={'仅显示 ' + row.name}
                      onClick={() => isolateLayer(row.name)}
                    >仅此层</button>
                  ) : null}
                </div>
              )
            })}
            <button
              type="button"
              className={'fpcb-3d-layer fpcb-3d-layer--component' + (showComponents ? '' : ' is-off')}
              aria-pressed={showComponents}
              onClick={() => setShowComponents((value) => !value)}
              title={showComponents ? '隐藏器件' : '显示器件'}
            >
              <span className="fpcb-3d-eye"><Icon name={showComponents ? 'eye' : 'eye-off'} size={13} /></span>
              <i className="fpcb-3d-swatch-dot is-part" aria-hidden="true" />
              <span className="fpcb-3d-layer-name">器件</span>
              <span className="fpcb-3d-layer-count">{componentCount}</span>
            </button>
          </div>
        )}
        <div className="fpcb-3d-net" role="group" aria-label="网络高亮">
          <label className="fpcb-3d-net-label">
            <span>网络</span>
            <select
              value={activeNet}
              onChange={(event) => changeNet(event.target.value)}
              aria-label="高亮网络"
            >
              <option value="">不高亮</option>
              {netOptions.map((option) => (
                <option key={option.name} value={option.name}>
                  {option.name}{option.padCount ? ' · ' + option.padCount + ' 焊盘' : ''}
                </option>
              ))}
            </select>
          </label>
          {activeNet ? (
            <button
              type="button"
              className="fpcb-3d-net-clear"
              aria-label="清除网络高亮"
              title="清除网络高亮"
              onClick={() => changeNet('')}
            >
              <Icon name="close" size={12} />
            </button>
          ) : null}
        </div>
        {activeNet && !netMatched ? (
          <div className="fpcb-3d-net-hint">该网络在可显示的铜层里没有铜箔</div>
        ) : null}
        {activeNet && mode === 'realistic' && innerLayers ? (
          <div className="fpcb-3d-net-hint">切到「图层」或「分层」查看内层走线与过孔</div>
        ) : null}
      </div>}

      <div className="fpcb-3d-tools" role="group" aria-label="3D 视图操作">
        {single && single.parts.length > 0 && (
          <button type="button" className={'fpcb-3d-tool' + (layerParts ? ' is-on' : '')} aria-pressed={layerParts}
            title="显示本层安装的器件" onClick={() => setLayerParts(!layerParts)}>器件</button>
        )}
        {VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={'fpcb-3d-tool' + (item.id !== 'fit' && view === item.id ? ' is-on' : '')}
            onClick={() => applyView(item.id)}
          >{item.label}</button>
        ))}
        <span className="fpcb-3d-sep" aria-hidden="true" />
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={'fpcb-3d-tool' + (mode === item.id ? ' is-on' : '')}
            title={item.title}
            aria-pressed={mode === item.id}
            onClick={() => changeMode(item.id)}
          >{item.label}</button>
        ))}
      </div>

      {showAssembly && fp && <div className="fpcb-assembly-detail">
        <div>
          <strong>{fp.ref || '未标注'} · {fp.mpn || (fp.value !== fp.ref && fp.value) || '型号待确认'}</strong>
          <span>{part?.label || '待识别'} · {fp.layer === 'B.Cu' ? '底面' : '顶面'} · {part?.padCount || 0} 个焊盘</span>
          <span>{fp.libId || '封装待确认'}</span>
          <span>{part?.local ? models?.get(selected)?.userData.source === 'library' ? '本地 STEP · 封装库匹配' : '本地 STEP · 工程绑定' :
            (part ? '封装估算' : '未显示') + ' · ' + (current?.reasons?.get(selected) || (readyForModels && !current ? '正在匹配' : '请核对模型绑定与焊盘'))}</span>
          {part?.issues.map(issue => <span className="fpcb-assembly-warning" key={issue}>{issue}</span>)}
        </div>
        {part && <button type="button" className="fpcb-board-tool" onClick={() => focusPart(selected)}>聚焦</button>}
        <button type="button" className="fpcb-board-tool" onClick={() => applyView('iso')}>全板</button>
      </div>}
      <div className="fpcb-3d-foot">
        <span className="fpcb-3d-hint">{footerHint}</span>
        <span className="fpcb-3d-legend">
          {mode === 'realistic' ? (
            <>
              <span><i className="is-board" style={{ background: maskColor }} />阻焊</span>
              <span><i className="is-silk" />丝印</span>
              <span><i className="is-pad" />焊盘</span>
              <span><i className="is-part" />器件</span>
            </>
          ) : (
            <>
              <span><i className="is-top" />F.Cu</span>
              <span><i className="is-bottom" />B.Cu</span>
              <span><i className="is-net" />高亮网络</span>
            </>
          )}
          {activeNet ? (
            <span className="fpcb-3d-net-status">
              {activeNet}{netSummaryText ? ' · ' + netSummaryText : ''}{netMatched ? '' : '（无铜箔）'}
            </span>
          ) : null}
        </span>
      </div>
    </div>
  )
}

export default Pcb3DCanvas
