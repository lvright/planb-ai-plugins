/**
 * 3D 折叠视图（three.js）：真实板厚挤出、软阴影、PBR 纸张材质与轨道相机。
 *
 * 折叠树仍由 fold.js 按父子铰链实时计算；这里把每个面板挤出为有厚度的板，
 * 在每帧把 4×4 变换写到 mesh.matrix，形成比 Canvas 平面片更接近实物的折盒预览。
 * 仍是刚体运动学示意，不含纸张回弹、压痕圆角与碰撞。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  buildFoldModel,
  boundsAtProgress,
  FILM_COLORS,
  computeNodeMatrices,
  sceneBounds,
  stageJumpTarget,
  stageStates,
} from './fold.js'
import { formatDimensions, formatMm, formatPercent } from './decode.js'
import { buildPouchMesh } from './pouch-geometry.js'

const PLAY_DURATION_MS = 5200
const PITCH_LIMIT = 1.25
const DEFAULT_VIEW = { yaw: -0.62, pitch: 0.38, zoom: 1 }

const NODE_COLORS = {
  panel: '#b7cae1',
  glue: '#e3c48b',
  dust: '#9dc6b0',
  tuck: '#a8c1e6',
  lip: '#d4b7df',
  major: '#a8c1e6',
  minor: '#b1d2bf',
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function Icon({ name, size = 13 }) {
  const paths = {
    play: <path d="M8 5v14l11-7L8 5Z" />,
    pause: <path d="M9 5v14M15 5v14" />,
    unfold: <path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 12h8" />,
    fold: <path d="M9 4 4 8l5 4M15 4l5 4-5 4M9 20l-5-4 5-4M15 20l5-4-5-4" />,
    fit: <path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4" />,
    cube: <><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="M4 7l8 4 8-4M12 11v10" /></>,
    alert: <><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v5M12 17v.4" /></>,
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] || paths.cube}
    </svg>
  )
}

function EmptyViewer({ title, desc }) {
  return (
    <div className="fpack-empty">
      <div className="fpack-empty-icon" aria-hidden="true"><Icon name="cube" size={18} /></div>
      <div className="fpack-empty-title">{title}</div>
      <div className="fpack-empty-desc">{desc}</div>
    </div>
  )
}

function makePanelGeometry(points, thickness) {
  if (!Array.isArray(points) || points.length < 3) return null
  const shape = new THREE.Shape()
  shape.moveTo(points[0][0], points[0][1])
  for (let index = 1; index < points.length; index += 1) shape.lineTo(points[index][0], points[index][1])
  shape.closePath()
  const depth = clamp(thickness, 0.2, 10)
  const bevel = Math.min(depth * 0.22, 0.16)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    curveSegments: 3,
    steps: 1,
  })
  geometry.translate(0, 0, -depth / 2 + bevel)
  geometry.computeVertexNormals()
  return geometry
}

/** 把 fold.js 的行主序 4×4 矩阵写入 three 的 Matrix4。 */
function toThreeMatrix(values) {
  const matrix = new THREE.Matrix4()
  matrix.set(
    values[0], values[1], values[2], values[3],
    values[4], values[5], values[6], values[7],
    values[8], values[9], values[10], values[11],
    values[12], values[13], values[14], values[15],
  )
  return matrix
}

function lightenColor(color, amount) {
  try {
    const parsed = new THREE.Color(color || '#dbe5f1')
    parsed.lerp(new THREE.Color('#ffffff'), amount)
    return parsed
  } catch {
    return new THREE.Color('#dbe5f1')
  }
}

// 只在工艺分区边界拆点，保证弯曲膜面的平滑法线，并让封口保留清晰边界。
function createFilm(mesh) {
  const geometry = new THREE.BufferGeometry()
  const index = []
  const palette = []
  const sources = []
  const groups = new Map()
  mesh.faces.forEach((face, i) => {
    const kind = mesh.faceKinds?.[i] || 'panel'
    if (!groups.has(kind)) groups.set(kind, new Map())
    const points = groups.get(kind)
    const color = new THREE.Color(FILM_COLORS[kind])
    for (const original of face) {
      if (!points.has(original)) {
        points.set(original, sources.length)
        sources.push(original)
        palette.push(color.r, color.g, color.b)
      }
      index.push(points.get(original))
    }
  })
  geometry.setIndex(index)
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sources.length * 3), 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(palette, 3))
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.36, metalness: 0.06, side: THREE.DoubleSide,
  })
  const surface = new THREE.Mesh(geometry, material)
  surface.castShadow = true
  surface.receiveShadow = true
  surface.userData.sources = sources
  return surface
}

function updateFilm(surface, mesh) {
  const geometry = surface.geometry
  const positions = geometry.attributes.position
  surface.userData.sources.forEach((original, index) => positions.setXYZ(index, ...mesh.vertices[original]))
  positions.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}

export function Viewer3D({ scene, onUnavailable }) {
  const fold = scene.box.fold
  const model = useMemo(() => buildFoldModel(fold), [fold])
  const pouch = scene.spec.family === 'flexible'
  const meshMode = !model && scene.box.mesh.vertices.length >= 3
  const [progress, setProgress] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [view, setView] = useState(DEFAULT_VIEW)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [renderError, setRenderError] = useState('')
  const [reducedMotion, setReducedMotion] = useState(false)
  const wrapRef = useRef(null)
  const rendererRef = useRef(null)
  const sceneRef = useRef(null)
  const cameraRef = useRef(null)
  const meshRef = useRef(null)
  const boundsRef = useRef(null)
  const dragRef = useRef(null)
  const progressRef = useRef(1)
  const viewRef = useRef(DEFAULT_VIEW)
  const playingRef = useRef(false)

  const bounds = useMemo(() => {
    if (model) return sceneBounds(model, 8)
    if (meshMode) {
      const vertices = scene.box.mesh.vertices
      const min = [Infinity, Infinity, Infinity]
      const max = [-Infinity, -Infinity, -Infinity]
      for (const vertex of vertices) for (let axis = 0; axis < 3; axis += 1) {
        min[axis] = Math.min(min[axis], vertex[axis])
        max[axis] = Math.max(max[axis], vertex[axis])
      }
      const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
      const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]]
      return { min, max, center, size, radius: Math.max(1, Math.hypot(...size) / 2) }
    }
    return null
  }, [model, meshMode, scene.box.mesh.vertices])

  useEffect(() => { progressRef.current = progress }, [progress])
  useEffect(() => { viewRef.current = view }, [view])
  useEffect(() => { playingRef.current = playing }, [playing])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    let query = null
    try { query = window.matchMedia('(prefers-reduced-motion: reduce)') } catch { return undefined }
    setReducedMotion(Boolean(query.matches))
    const listener = (event) => setReducedMotion(Boolean(event.matches))
    if (typeof query.addEventListener === 'function') query.addEventListener('change', listener)
    return () => { if (typeof query.removeEventListener === 'function') query.removeEventListener('change', listener) }
  }, [])

  useEffect(() => {
    const host = wrapRef.current
    if (!host || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      setSize({ width: Math.max(1, Math.round(entry.contentRect.width)), height: Math.max(1, Math.round(entry.contentRect.height)) })
    })
    observer.observe(host)
    const rect = host.getBoundingClientRect()
    setSize({ width: Math.max(1, Math.round(rect.width)), height: Math.max(1, Math.round(rect.height)) })
    return () => observer.disconnect()
  }, [])

  // 创建 WebGL 场景；只有第一次挂载执行。
  useEffect(() => {
    const host = wrapRef.current
    if (!host || !bounds) return undefined
    let renderer = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch (error) {
      if (typeof console !== 'undefined' && console.warn) console.warn('[planb-pack-print] WebGL 不可用，降级 Canvas 2D：' + String(error && error.message ? error.message : error))
      if (typeof onUnavailable === 'function') onUnavailable()
      return undefined
    }
    renderer.setPixelRatio(Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1))
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.92
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    host.appendChild(renderer.domElement)
    renderer.domElement.className = 'fpack-canvas'
    renderer.domElement.setAttribute('role', 'img')
    renderer.domElement.setAttribute('aria-label', scene.spec.styleName + ' 3D 成型预览，可拖拽旋转、滚轮缩放')
    rendererRef.current = renderer

    const threeScene = new THREE.Scene()
    sceneRef.current = threeScene
    const center = new THREE.Vector3(bounds.center[0], bounds.center[1], bounds.center[2])
    const radius = Math.max(10, bounds.radius)
    boundsRef.current = { center, radius, current: bounds }
    const camera = new THREE.PerspectiveCamera(34, 1, Math.max(0.1, radius / 200), radius * 30)
    cameraRef.current = camera

    threeScene.add(new THREE.AmbientLight(0xffffff, 0.22))
    threeScene.add(new THREE.HemisphereLight(0xffffff, 0xd7e2ee, 0.72))
    const key = new THREE.DirectionalLight(0xffffff, 1.65)
    key.position.set(-radius * 1.6, radius * 2.5, radius * 1.9)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -radius * 1.8
    key.shadow.camera.right = radius * 1.8
    key.shadow.camera.top = radius * 2.2
    key.shadow.camera.bottom = -radius * 1.8
    key.shadow.camera.near = 0.1
    key.shadow.camera.far = radius * 8
    key.shadow.bias = -0.0008
    threeScene.add(key)
    const fill = new THREE.DirectionalLight(0xffffff, 0.42)
    fill.position.set(radius * 2.1, radius * 1.4, -radius * 1.4)
    threeScene.add(fill)

    const group = new THREE.Group()
    group.name = 'box'
    threeScene.add(group)
    meshRef.current = group
    const groundY = bounds.min[1] - Math.max(0.2, radius * 0.006)
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 3.2, 72),
      new THREE.ShadowMaterial({ color: 0x1c2b3a, opacity: 0.16, transparent: true }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.set(center.x, groundY, center.z)
    ground.receiveShadow = true
    ground.name = 'ground'
    threeScene.add(ground)
    const grid = new THREE.GridHelper(radius * 4.2, 18, 0xcbd6e2, 0xe4eaf1)
    grid.name = 'grid'
    grid.position.y = groundY - 0.03
    grid.material.opacity = 0.26
    grid.material.transparent = true
    threeScene.add(grid)

    setView(DEFAULT_VIEW)
    return () => {
      threeScene.traverse((object) => {
        object.geometry?.dispose()
        object.material?.dispose()
      })
      key.shadow.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
      rendererRef.current = null
      sceneRef.current = null
      cameraRef.current = null
      meshRef.current = null
    }
  }, [bounds])

  // 几何只构建一次（progress 变化只更新矩阵）。
  useEffect(() => {
    const group = meshRef.current
    if (!group || !bounds) return
    while (group.children.length > 0) {
      const child = group.children.pop()
      child.traverse?.((item) => {
        if (item.geometry) item.geometry.dispose()
        if (item.material) item.material.dispose()
      })
    }
    if (pouch || meshMode) {
      const mesh = pouch ? buildPouchMesh(scene.spec, 1) : scene.box.mesh
      const surface = createFilm(mesh)
      updateFilm(surface, mesh)
      group.add(surface)
      return
    }
    if (!model && !pouch) return
    const thickness = Number(scene.box.dimensions?.boardThicknessMm || scene.spec.boardThicknessMm) || 0.42
    for (const node of model.nodes) {
      const geometry = makePanelGeometry(node.polygon, thickness)
      if (!geometry) continue
      const color = node.color || NODE_COLORS[node.kind] || NODE_COLORS.panel
      const material = new THREE.MeshStandardMaterial({
        color: lightenColor(color, 0.015),
        roughness: 0.72,
        metalness: 0.01,
        side: THREE.DoubleSide,
        envMapIntensity: 0.45,
      })
      const panel = new THREE.Mesh(geometry, material)
      panel.matrixAutoUpdate = false
      panel.castShadow = true
      panel.receiveShadow = true
      panel.userData.nodeId = node.id
      const edgeGeometry = new THREE.EdgesGeometry(geometry, 28)
      const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x41566b, transparent: true, opacity: 0.82 })
      const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial)
      panel.add(edges)
      group.add(panel)
    }
    setRenderError('')
  }, [model, bounds, pouch, meshMode, scene])

  // 尺寸变化。
  useEffect(() => {
    const renderer = rendererRef.current
    const camera = cameraRef.current
    if (!renderer || !camera) return
    const width = Math.max(1, size.width)
    const height = Math.max(1, size.height)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }, [size, bounds])

  // 每帧：更新相机、矩阵并渲染。
  useEffect(() => {
    let raf = 0
    let last = 0
    let previousProgress = -1
    let previousView = null
    const tick = (now) => {
      const renderer = rendererRef.current
      const threeScene = sceneRef.current
      const camera = cameraRef.current
      const group = meshRef.current
      const info = boundsRef.current
      if (renderer && threeScene && camera && group && info) {
        const delta = last ? Math.min(0.08, (now - last) / 1000) : 0
        last = now
        if (playingRef.current) {
          const next = Math.min(1, progressRef.current + delta / (PLAY_DURATION_MS / 1000))
          progressRef.current = next
          setProgress(next)
          if (next >= 1) {
            playingRef.current = false
            setPlaying(false)
          }
        }
        const t = progressRef.current
        if (t !== previousProgress) {
          previousProgress = t
          previousView = null
          if (pouch) {
            const mesh = buildPouchMesh(scene.spec, t)
            updateFilm(group.children[0], mesh)
            info.current = mesh.bbox
          } else if (model) {
            const matrices = computeNodeMatrices(model, t)
            info.current = boundsAtProgress(model, matrices)
            for (let index = 0; index < model.nodes.length; index += 1) {
              const panel = group.children[index]
              if (!panel) continue
              panel.matrix.copy(toThreeMatrix(matrices[index]))
              panel.matrixWorldNeedsUpdate = true
            }
          }
        }
        const currentView = viewRef.current
        if (currentView !== previousView) {
          previousView = currentView
          const dp = currentView.pitch
          const dy = currentView.yaw
          const { min, max } = info.current
          info.center.set(...min.map((v, i) => (max[i] + v) / 2))
          const baseY = min[1] - Math.max(scene.spec.boardThicknessMm, info.radius * 0.002)
          threeScene.getObjectByName('ground').position.set(info.center.x, baseY, info.center.z)
          threeScene.getObjectByName('grid').position.y = baseY - 0.03
          // 按当帧八个包围盒角点反算取景距离，避免展开、转动、窄窗时裁掉长边。
          const direction = new THREE.Vector3(Math.sin(dy) * Math.cos(dp), Math.sin(dp), Math.cos(dy) * Math.cos(dp))
          const right = new THREE.Vector3(Math.cos(dy), 0, -Math.sin(dy))
          const up = new THREE.Vector3().crossVectors(direction, right)
          const slope = Math.tan(camera.fov * Math.PI / 360) * 0.79
          let distance = 1
          for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
            const offset = new THREE.Vector3(x, y, z).sub(info.center)
            const extent = Math.max(Math.abs(offset.dot(right)) / camera.aspect, Math.abs(offset.dot(up)))
            distance = Math.max(distance, offset.dot(direction) + extent / slope)
          }
          distance /= clamp(currentView.zoom, 0.5, 4)
          camera.far = Math.max(distance + info.radius * 5, 30 * info.radius)
          camera.position.copy(info.center).addScaledVector(direction, distance)
          camera.lookAt(info.center)
          camera.updateProjectionMatrix()
          renderer.render(threeScene, camera)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [model, scene, pouch, size])

  const onPointerDown = useCallback((event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    const canvas = rendererRef.current && rendererRef.current.domElement
    if (!canvas) return
    dragRef.current = { x: event.clientX, y: event.clientY, yaw: viewRef.current.yaw, pitch: viewRef.current.pitch }
    try { canvas.setPointerCapture(event.pointerId) } catch { /* 无捕获仍可拖动 */ }
  }, [])

  const onPointerMove = useCallback((event) => {
    const drag = dragRef.current
    if (!drag) return
    const next = { ...viewRef.current, yaw: drag.yaw + (event.clientX - drag.x) * 0.0085, pitch: clamp(drag.pitch + (event.clientY - drag.y) * 0.006, -PITCH_LIMIT, PITCH_LIMIT) }
    viewRef.current = next
    setView(next)
  }, [])

  const endDrag = useCallback((event) => {
    const canvas = rendererRef.current && rendererRef.current.domElement
    dragRef.current = null
    if (canvas && event && typeof event.pointerId === 'number') {
      try { if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId) } catch { /* 已释放 */ }
    }
  }, [])

  const resetView = useCallback(() => {
    viewRef.current = DEFAULT_VIEW
    setView(DEFAULT_VIEW)
  }, [])

  const togglePlay = useCallback(() => {
    if (!model) return
    if (playingRef.current) {
      playingRef.current = false
      setPlaying(false)
      return
    }
    if (progressRef.current >= 0.999) {
      progressRef.current = 0
      setProgress(0)
    }
    playingRef.current = true
    setPlaying(true)
  }, [model, pouch])

  const jumpStage = useCallback((stageId) => {
    if (!model) return
    playingRef.current = false
    setPlaying(false)
    const target = stageJumpTarget(model, stageId)
    progressRef.current = target
    setProgress(target)
  }, [model])

  // 滚轮缩放。
  useEffect(() => {
    const canvas = rendererRef.current && rendererRef.current.domElement
    if (!canvas) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      const current = viewRef.current
      const next = { ...current, zoom: clamp(current.zoom * Math.exp(-event.deltaY * 0.0014), 0.5, 4) }
      viewRef.current = next
      setView(next)
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  })

  if (!model && !meshMode) {
    return scene.svgAnalysis || (scene.spec && scene.spec.style === 'custom-svg')
      ? <EmptyViewer title="上传 SVG 只有 2D 刀版数据" desc="SVG 未提供折叠树/盒高/拼装关系，无法自动生成 3D 折叠。请切到「2D 刀模」查看刀线与工艺分色图层；需要 3D 请使用参数化盒型。" />
      : <EmptyViewer title="方案没有折叠树或网格数据" desc="这个 .pack 只有刀模/拼版等 2D 数据。用 pack_scheme_generate 或 pack_3d_export 重新生成，即可查看 3D 折叠动画。" />
  }
  const states = model ? stageStates(model, progress) : { rows: [], activeIndex: -1 }
  const activeRow = states.activeIndex >= 0 ? states.rows[states.activeIndex] : null
  const nextRow = activeRow || states.rows.find((row) => row.state === 'pending') || null
  const motion = pouch ? '成型' : '折叠'
  const stepDescription = progress >= 0.999
    ? pouch ? '已成袋。充填外形为几何估算，封口质量须试机验证。' : '全部折叠阶段已完成，盒体处于完全折合状态。'
    : nextRow ? (nextRow.description || '沿压痕把' + nextRow.label + '折到目标角度。') : '拖动进度查看折叠过程。'
  const foldedSize = fold && fold.foldedBBox && Array.isArray(fold.foldedBBox.size) ? fold.foldedBBox.size : null
  const flatSize = scene.box.flat.widthMm > 0 ? [scene.box.flat.widthMm, scene.box.flat.heightMm] : null

  return (
    <div className="fpack-viewer">
      <div className="fpack-viewer-stage">
        <div className="fpack-viewer-toolbar">
          <button type="button" className="fpack-btn is-primary" onClick={togglePlay} aria-label={(playing ? '暂停' : '播放') + motion + '动画'} disabled={!model && !pouch}>
            <Icon name={playing ? 'pause' : 'play'} size={12} /><span>{playing ? '暂停' : '播放'}</span>
          </button>
          <button type="button" className="fpack-btn" onClick={() => { playingRef.current = false; setPlaying(false); progressRef.current = 0; setProgress(0) }} disabled={!model && !pouch}>
            <Icon name="unfold" size={12} /><span>展开</span>
          </button>
          <button type="button" className="fpack-btn" onClick={() => { playingRef.current = false; setPlaying(false); progressRef.current = 1; setProgress(1) }} disabled={!model && !pouch}>
            <Icon name="fold" size={12} /><span>{pouch ? '成袋' : '折合'}</span>
          </button>
          <label className="fpack-field fpack-progress-field">
            <span className="fpack-field-label">{motion}进度</span>
            <input className="fpack-slider" type="range" min="0" max="1000" step="1" value={Math.round(progress * 1000)}
              onChange={(event) => { const next = Number(event.target.value) / 1000; playingRef.current = false; setPlaying(false); progressRef.current = next; setProgress(next) }}
              aria-label={motion + '进度'} disabled={!model && !pouch} />
            <span className="fpack-field-value">{formatPercent(progress * 100, 0)}</span>
          </label>
          <span className="fpack-toolbar-spacer" />
          <button type="button" className="fpack-btn" onClick={resetView} aria-label="适配视图并重置视角">
            <Icon name="fit" size={12} /><span>适配视图</span>
          </button>
        </div>
        <div className="fpack-canvas-wrap" ref={wrapRef}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
          onPointerLeave={(event) => { if (dragRef.current && !event.buttons) endDrag(event) }}
          onDoubleClick={resetView}>
          <div className="fpack-canvas-overlay">
            <span className="fpack-canvas-chip"><Icon name="cube" size={11} />{pouch ? scene.spec.styleName : meshMode ? '静态折合网格' : '标称板厚 · ' + model.nodes.length + ' 面板'}</span>
            {!meshMode ? <span className={'fpack-canvas-chip ' + (activeRow ? 'is-accent' : '')}>{activeRow ? activeRow.label : progress >= 0.999 ? '已成型' : '平面展开'}</span> : null}
            {foldedSize ? <span className="fpack-canvas-chip">{formatDimensions(foldedSize[0], foldedSize[1], foldedSize[2])}</span> : null}
          </div>
          {renderError ? <div className="fpack-canvas-fallback" role="alert"><div className="fpack-empty-title">3D 视图不可用</div><div className="fpack-empty-desc">{renderError}。可切到「2D 刀模」查看结构图。</div></div> : null}
          <span className="fpack-canvas-hint">拖拽旋转 · 滚轮缩放 · 双击复位</span>
        </div>
      </div>
      <aside className="fpack-steps">
        <div className="fpack-steps-head">
          <span className="fpack-steps-title">{motion}步骤</span>
          {model ? <span className="fpack-steps-count">{states.rows.filter((row) => row.state === 'done').length}/{states.rows.length}</span> : <span className="fpack-tag">静态</span>}
        </div>
        {model ? (
          <div className="fpack-step-list">
            {states.rows.map((row, index) => (
              <button type="button" key={row.id} className={'fpack-step is-' + row.state} onClick={() => jumpStage(row.id)} aria-label={'跳到' + row.label} title={row.description || row.label}>
                <span className="fpack-step-index">{index + 1}</span>
                <span className="fpack-step-main"><span className="fpack-step-name">{row.label}</span><span className="fpack-step-bar"><span className="fpack-step-fill" style={{ width: Math.round(row.progress * 100) + '%' }} /></span></span>
                <span className="fpack-step-pct">{Math.round(row.progress * 100)}%</span>
              </button>
            ))}
          </div>
        ) : <div className="fpack-steps-note">方案没有折叠树，按完全折合网格静态显示，不能播放折叠动画。</div>}
        <div className="fpack-step-desc"><Icon name="alert" size={12} /><span>{stepDescription}</span></div>
        <div className="fpack-steps-meta">
          {flatSize ? <span>展开 {formatMm(flatSize[0], 0)} × {formatMm(flatSize[1], 0)}</span> : null}
          <span>{pouch ? '膜面几何估算' : '标称板厚 · 刚体运动学'}</span>
          {reducedMotion ? <span className="fpack-tag">已减少动效</span> : null}
        </div>
      </aside>
    </div>
  )
}

export default Viewer3D
