/**
 * 3D 折叠视图：Canvas 2D 软件渲染，不引入 3D 引擎。
 *
 * 每个节点的变换由 fold.js 按父子折叠树实时计算；t=0 是完全展开的刀模，t=1 是折合
 * 盒体。渲染用透视投影 + 画家算法 + 简单漫反射，交互有轨道拖拽、滚轮缩放、适配视图、
 * 播放/暂停、进度滑杆、展开/折合与阶段跳转。折合是刚体运动学示意，没有纸张回弹。
 * 没有折叠树但方案带完全折合网格时，降级为静态网格显示。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildFoldModel,
  FILM_COLORS,
  boundsAtProgress,
  computeNodeMatrices,
  nodeColor,
  sceneBounds,
  stageJumpTarget,
  stageStates,
  transformPoint,
  triangulatePolygon,
} from './fold.js'
import { formatDimensions, formatMm, formatPercent } from './decode.js'
import { buildPouchMesh } from './pouch-geometry.js'

const PLAY_DURATION_MS = 5200
const ZOOM_MIN = 0.35
const ZOOM_MAX = 6
const PITCH_LIMIT = 1.32
const DEFAULT_VIEW = { yaw: -0.62, pitch: 0.42, zoom: 1 }

function clampNumber(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function readTheme(host) {
  const fallback = {
    surface: '#ffffff',
    surfaceMuted: '#f8fafc',
    line: '#e4e9f1',
    ink: '#0b1526',
    ink3: '#7d8b9c',
    accent: '#2f6fed',
    amber: '#d97706',
  }
  if (typeof window === 'undefined' || !window.getComputedStyle || !host) return fallback
  let styles = null
  try {
    styles = window.getComputedStyle(host)
  } catch {
    return fallback
  }
  const read = (name, value) => {
    try {
      const token = styles.getPropertyValue(name).trim()
      return token || value
    } catch {
      return value
    }
  }
  return {
    surface: read('--surface', fallback.surface),
    surfaceMuted: read('--surface-muted', fallback.surfaceMuted),
    line: read('--line', fallback.line),
    ink: read('--ink', fallback.ink),
    ink3: read('--ink-3', fallback.ink3),
    accent: read('--accent', fallback.accent),
    amber: read('--amber', fallback.amber),
  }
}

function parseHexColor(value) {
  const source = typeof value === 'string' ? value.trim() : ''
  if (/^#[0-9a-fA-F]{3}$/.test(source)) {
    return [
      parseInt(source[1] + source[1], 16),
      parseInt(source[2] + source[2], 16),
      parseInt(source[3] + source[3], 16),
    ]
  }
  if (/^#[0-9a-fA-F]{6}$/.test(source)) {
    return [
      parseInt(source.slice(1, 3), 16),
      parseInt(source.slice(3, 5), 16),
      parseInt(source.slice(5, 7), 16),
    ]
  }
  return [201, 215, 232]
}

function shadeColor(rgb, factor, alpha) {
  const r = clampNumber(Math.round(rgb[0] * factor), 0, 255)
  const g = clampNumber(Math.round(rgb[1] * factor), 0, 255)
  const b = clampNumber(Math.round(rgb[2] * factor), 0, 255)
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')'
}

/** 世界坐标 → 视图坐标：先按包围盒中心平移，再绕 Y 偏航、绕 X 俯仰。 */
function makeViewTransform(center, yaw, pitch) {
  const cosYaw = Math.cos(yaw)
  const sinYaw = Math.sin(yaw)
  const cosPitch = Math.cos(pitch)
  const sinPitch = Math.sin(pitch)
  return (point) => {
    const x = point[0] - center[0]
    const y = point[1] - center[1]
    const z = point[2] - center[2]
    const x1 = x * cosYaw + z * sinYaw
    const z1 = -x * sinYaw + z * cosYaw
    const y1 = y * cosPitch - z1 * sinPitch
    const z2 = y * sinPitch + z1 * cosPitch
    return [x1, y1, z2]
  }
}

function buildFoldGeometry(model, progress) {
  const matrices = computeNodeMatrices(model, progress)
  const bounds = boundsAtProgress(model, matrices)
  const groups = []
  for (let index = 0; index < model.nodes.length; index += 1) {
    const node = model.nodes[index]
    const matrix = matrices[index]
    const world = node.polygon.map((point) => transformPoint(matrix, point))
    const triangles = triangulatePolygon(node.polygon)
    const base = parseHexColor(nodeColor(node))
    let depthSum = 0
    const faces = []
    for (const triangle of triangles) {
      const a = world[triangle[0]]
      const b = world[triangle[1]]
      const c = world[triangle[2]]
      if (!a || !b || !c) continue
      faces.push({ points: [a, b, c], base })
      depthSum += (a[1] + b[1] + c[1]) / 3
    }
    groups.push({
      id: node.id,
      name: node.name,
      kind: node.kind,
      opacity: node.opacity,
      faces,
      outline: world,
      depthHint: depthSum,
      stageProgress: node.stageRef
        ? clampNumber((progress - node.stageRef.start) / Math.max(1e-6, node.stageRef.end - node.stageRef.start), 0, 1)
        : progress,
    })
  }
  return { groups, bounds }
}

function buildMeshGeometry(mesh) {
  const vertices = mesh.vertices
  const groups = []
  const faces = []
  const colors = Object.fromEntries(Object.entries(FILM_COLORS).map(([key, value]) => [key, parseHexColor(value)]))
  for (const [faceIndex, face] of mesh.faces.entries()) {
    const first = vertices[face[0]]
    for (let index = 1; index + 1 < face.length; index += 1) {
      const b = vertices[face[index]]
      const c = vertices[face[index + 1]]
      if (!first || !b || !c) continue
      faces.push({ points: [first, b, c], base: colors[mesh.faceKinds?.[faceIndex]] || colors.panel })
    }
  }
  groups.push({ id: 'mesh', name: '折合网格', kind: 'panel', opacity: 1, faces, outline: [], depthHint: 0, stageProgress: 1 })
  let min = [Infinity, Infinity, Infinity]
  let max = [-Infinity, -Infinity, -Infinity]
  for (const vertex of vertices) {
    for (let axis = 0; axis < 3; axis += 1) {
      if (vertex[axis] < min[axis]) min[axis] = vertex[axis]
      if (vertex[axis] > max[axis]) max[axis] = vertex[axis]
    }
  }
  if (min[0] === Infinity) {
    min = [-1, -1, -1]
    max = [1, 1, 1]
  }
  return { groups, bounds: { min, max } }
}

function boundsCenter(bounds) {
  return [
    (bounds.min[0] + bounds.max[0]) / 2,
    (bounds.min[1] + bounds.max[1]) / 2,
    (bounds.min[2] + bounds.max[2]) / 2,
  ]
}

function boundsRadius(bounds) {
  const size = [
    bounds.max[0] - bounds.min[0],
    bounds.max[1] - bounds.min[1],
    bounds.max[2] - bounds.min[2],
  ]
  return Math.max(1, Math.hypot(size[0], size[1], size[2]) / 2)
}

/** 画家算法的深度键：视图空间 z 越大越靠近相机（相机在 +z 方向看向 -z）。 */
function depthOf(viewPoints, cameraDistance) {
  let sum = 0
  for (const point of viewPoints) sum += cameraDistance - point[2]
  return sum / viewPoints.length
}

function drawScene(canvas, width, height, options) {
  const context = canvas.getContext('2d')
  if (!context) return false
  const { theme, camera, geometry, staticRadius, meshMode } = options
  context.clearRect(0, 0, width, height)
  const background = context.createRadialGradient(width * 0.45, height * 0.34, Math.min(width, height) * 0.1, width * 0.5, height * 0.5, Math.max(width, height) * 0.78)
  background.addColorStop(0, theme.surface)
  background.addColorStop(1, theme.surfaceMuted)
  context.fillStyle = background
  context.fillRect(0, 0, width, height)

  const center = boundsCenter(geometry.bounds)
  const cameraDistance = staticRadius * 3.2
  const view = makeViewTransform(center, camera.yaw, camera.pitch)

  const projected = []
  const groups = geometry.groups.map((group) => {
    const faces = []
    for (const face of group.faces) {
      const points = face.points.map(view)
      const depths = points.map((point) => cameraDistance - point[2])
      const avgDepth = depths.reduce((sum, value) => sum + value, 0) / depths.length
      faces.push({ points, depths, avgDepth, base: face.base })
      for (const point of points) projected.push(point)
    }
    const outline = group.outline.map(view)
    if (group.id === 'mesh') faces.sort((a, b) => b.avgDepth - a.avgDepth)
    const outlineDepth = outline.length > 0 ? depthOf(outline, cameraDistance) : 0
    return { ...group, faces, outline, depth: faces.length > 0 ? faces.reduce((sum, face) => sum + face.avgDepth, 0) / faces.length : outlineDepth }
  })

  if (projected.length === 0) return false

  // 自动适配：按当前位姿把包围盒投到屏幕，求出焦距与居中偏移；缩放只做乘法，不改变取景中心。
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const point of projected) {
    const denominator = cameraDistance - point[2]
    const nx = point[0] / denominator
    const ny = point[1] / denominator
    if (nx < minX) minX = nx
    if (nx > maxX) maxX = nx
    if (ny < minY) minY = ny
    if (ny > maxY) maxY = ny
  }
  const spanX = Math.max(1e-6, maxX - minX)
  const spanY = Math.max(1e-6, maxY - minY)
  const baseFocal = Math.min((width * 0.86) / spanX, (height * 0.86) / spanY)
  const midX = (minX + maxX) / 2
  const midY = (minY + maxY) / 2

  const project = (point) => {
    const denominator = cameraDistance - point[2]
    const scale = (baseFocal * camera.zoom) / denominator
    return {
      x: width / 2 + scale * (point[0] - midX),
      y: height / 2 - scale * (point[1] - midY),
      depth: denominator,
    }
  }

  const light = (() => {
    const raw = [-0.42, 0.58, 0.7]
    const length = Math.hypot(raw[0], raw[1], raw[2])
    return [raw[0] / length, raw[1] / length, raw[2] / length]
  })()

  groups.sort((left, right) => right.depth - left.depth)

  context.lineJoin = 'round'
  for (const group of groups) {
    const alpha = clampNumber(group.opacity, 0.05, 1)
    for (const face of group.faces) {
      const [a, b, c] = face.points
      // 视图空间法线：两个边向量的叉积，用绝对值做双面漫反射。
      const ux = b[0] - a[0]
      const uy = b[1] - a[1]
      const uz = b[2] - a[2]
      const vx = c[0] - a[0]
      const vy = c[1] - a[1]
      const vz = c[2] - a[2]
      let nx = uy * vz - uz * vy
      let ny = uz * vx - ux * vz
      let nz = ux * vy - uy * vx
      const length = Math.hypot(nx, ny, nz) || 1
      nx /= length
      ny /= length
      nz /= length
      const diffuse = Math.abs(nx * light[0] + ny * light[1] + nz * light[2])
      const factor = 0.52 + 0.62 * diffuse
      const pa = project(a)
      const pb = project(b)
      const pc = project(c)
      if (![pa, pb, pc].every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) continue
      context.beginPath()
      context.moveTo(pa.x, pa.y)
      context.lineTo(pb.x, pb.y)
      context.lineTo(pc.x, pc.y)
      context.closePath()
      context.fillStyle = shadeColor(face.base, factor, alpha)
      context.fill()
      if (group.id === 'mesh') {
        context.strokeStyle = context.fillStyle
        context.lineWidth = 0.65
        context.stroke()
      }
    }
    if (group.outline.length >= 3) {
      context.beginPath()
      let started = false
      for (const point of group.outline) {
        const projectedPoint = project(point)
        if (!Number.isFinite(projectedPoint.x) || !Number.isFinite(projectedPoint.y)) {
          started = false
          continue
        }
        if (!started) {
          context.moveTo(projectedPoint.x, projectedPoint.y)
          started = true
        } else {
          context.lineTo(projectedPoint.x, projectedPoint.y)
        }
      }
      if (started) {
        context.closePath()
        const rgb = group.outline.length > 0 ? parseHexColor(nodeColorPalette(group.kind)) : [128, 128, 128]
        context.strokeStyle = shadeColor(rgb, 0.55, 0.6 * alpha)
        context.lineWidth = 0.8
        context.stroke()
      }
    }
  }

  // 折合尺寸标注点：只为有折叠树的方案画一条轻微的地面基线，帮助建立空间感。
  if (!meshMode) {
    const baseY = geometry.bounds.min[1]
    const corners = [
      [geometry.bounds.min[0], baseY, geometry.bounds.min[2]],
      [geometry.bounds.max[0], baseY, geometry.bounds.min[2]],
      [geometry.bounds.max[0], baseY, geometry.bounds.max[2]],
      [geometry.bounds.min[0], baseY, geometry.bounds.max[2]],
    ]
    const projectedCorners = corners.map((corner) => project(view(corner)))
    context.beginPath()
    projectedCorners.forEach((point, index) => {
      if (index === 0) context.moveTo(point.x, point.y)
      else context.lineTo(point.x, point.y)
    })
    context.closePath()
    context.fillStyle = shadeColor(parseHexColor(theme.ink3), 1, 0.06)
    context.fill()
    context.strokeStyle = shadeColor(parseHexColor(theme.line), 1, 0.55)
    context.lineWidth = 0.7
    context.stroke()
  }
  return true
}

/** 轮廓描边用的色板与节点 kind 对应，避免在渲染函数里再读一次节点对象。 */
function nodeColorPalette(kind) {
  const palette = {
    panel: '#c9d7e8',
    glue: '#e4cfa8',
    dust: '#b7d3c4',
    tuck: '#b9c9e8',
    lip: '#d7c3e2',
    major: '#b9c9e8',
    minor: '#c8dccf',
  }
  return palette[kind] || palette.panel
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

/** 3D 折叠页签入口：scene 为 decodeScene 的结果。 */
export function Viewer3D({ scene }) {
  const fold = scene.box.fold
  const model = useMemo(() => buildFoldModel(fold), [fold])
  const meshMode = !model && scene.box.mesh.vertices.length >= 3
  const mesh = scene.box.mesh
  const pouch = scene.spec.family === 'flexible'

  const [progress, setProgress] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [camera, setCamera] = useState(DEFAULT_VIEW)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [renderError, setRenderError] = useState('')
  const [reducedMotion, setReducedMotion] = useState(false)

  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const progressRef = useRef(0)
  const dragRef = useRef(null)

  const geometry = useMemo(() => {
    if (pouch) return buildMeshGeometry(buildPouchMesh(scene.spec, progress))
    if (model) return buildFoldGeometry(model, progress)
    if (meshMode) return buildMeshGeometry(mesh)
    return null
  }, [model, mesh, meshMode, progress, pouch, scene.spec])

  const staticRadius = useMemo(() => {
    if (model) return boundsRadius(sceneBounds(model, 8))
    if (meshMode) {
      const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
      for (const vertex of mesh.vertices) {
        for (let axis = 0; axis < 3; axis += 1) {
          if (vertex[axis] < bounds.min[axis]) bounds.min[axis] = vertex[axis]
          if (vertex[axis] > bounds.max[axis]) bounds.max[axis] = vertex[axis]
        }
      }
      return boundsRadius(bounds)
    }
    return 1
  }, [model, meshMode, mesh])

  const theme = useMemo(() => readTheme(wrapRef.current), [size.width, size.height])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    let query = null
    try {
      query = window.matchMedia('(prefers-reduced-motion: reduce)')
    } catch {
      return undefined
    }
    setReducedMotion(Boolean(query.matches))
    const listener = (event) => setReducedMotion(Boolean(event.matches))
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', listener)
      return () => query.removeEventListener('change', listener)
    }
    return undefined
  }, [])

  useEffect(() => {
    progressRef.current = progress
  }, [progress])

  useEffect(() => {
    const host = wrapRef.current
    if (!host || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const rect = entry.contentRect
      setSize({ width: Math.max(0, Math.round(rect.width)), height: Math.max(0, Math.round(rect.height)) })
    })
    observer.observe(host)
    const rect = host.getBoundingClientRect()
    setSize({ width: Math.max(0, Math.round(rect.width)), height: Math.max(0, Math.round(rect.height)) })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1
    const width = Math.max(1, size.width || 640)
    const height = Math.max(1, size.height || 420)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'
    const context = canvas.getContext('2d')
    if (!context) {
      setRenderError('当前环境不支持 Canvas 2D')
      return
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (!geometry) return
    try {
      const ok = drawScene(canvas, width, height, { theme, camera, geometry, staticRadius, meshMode })
      setRenderError(ok ? '' : '没有可渲染的几何图形')
    } catch (error) {
      setRenderError('3D 预览渲染失败：' + (error instanceof Error ? error.message : String(error)))
    }
  }, [geometry, camera, size, theme, staticRadius, meshMode])

  useEffect(() => {
    if (!playing) return undefined
    let raf = 0
    let last = 0
    const tick = (now) => {
      if (!last) last = now
      const delta = Math.min(0.06, (now - last) / 1000)
      last = now
      const next = progressRef.current + delta / (PLAY_DURATION_MS / 1000)
      if (next >= 1) {
        progressRef.current = 1
        setProgress(1)
        setPlaying(false)
        return
      }
      progressRef.current = next
      setProgress(next)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  // 滚轮缩放挂在原生事件上：React 的 wheel 监听是 passive，无法阻止页面滚动。
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.0014)
      setCamera((current) => ({ ...current, zoom: clampNumber(current.zoom * factor, ZOOM_MIN, ZOOM_MAX) }))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [])

  const onPointerDown = useCallback((event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    const canvas = canvasRef.current
    if (!canvas) return
    dragRef.current = { x: event.clientX, y: event.clientY, yaw: camera.yaw, pitch: camera.pitch }
    try {
      canvas.setPointerCapture(event.pointerId)
    } catch {
      // 指针捕获不可用时仍可拖拽，只是离开画布会中断。
    }
  }, [camera.yaw, camera.pitch])

  const onPointerMove = useCallback((event) => {
    const drag = dragRef.current
    if (!drag) return
    const deltaX = event.clientX - drag.x
    const deltaY = event.clientY - drag.y
    setCamera((current) => ({
      ...current,
      yaw: drag.yaw + deltaX * 0.0085,
      pitch: clampNumber(drag.pitch + deltaY * 0.006, -PITCH_LIMIT, PITCH_LIMIT),
    }))
  }, [])

  const endDrag = useCallback((event) => {
    const canvas = canvasRef.current
    dragRef.current = null
    if (canvas && event && typeof event.pointerId === 'number') {
      try {
        if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      } catch {
        // 指针已释放。
      }
    }
  }, [])

  const resetView = useCallback(() => {
    setCamera(DEFAULT_VIEW)
  }, [])

  const togglePlay = useCallback(() => {
    if (!model && !pouch) return
    if (playing) {
      setPlaying(false)
      return
    }
    if (progressRef.current >= 0.999) {
      progressRef.current = 0
      setProgress(0)
    }
    setPlaying(true)
  }, [model, pouch, playing])

  const jumpStage = useCallback((stageId) => {
    if (!model) return
    setPlaying(false)
    const target = stageJumpTarget(model, stageId)
    progressRef.current = target
    setProgress(target)
  }, [model])

  if (!geometry) {
    return (
      <EmptyViewer
        title={scene.svgAnalysis || (scene.spec && scene.spec.style === 'custom-svg') ? '上传 SVG 只有 2D 刀版数据' : '方案没有折叠树或网格数据'}
        desc={scene.svgAnalysis || (scene.spec && scene.spec.style === 'custom-svg') ? 'SVG 未提供折叠树/盒高/拼装关系，无法自动生成 3D 折叠。请切到「2D 刀模」查看刀线与工艺分色图层；需要 3D 请使用参数化盒型。' : '这个 .pack 只有刀模/拼版等 2D 数据。用 pack_scheme_generate 或 pack_3d_export 重新生成，即可查看 3D 折叠动画。'}
      />
    )
  }

  const states = model ? stageStates(model, progress) : { rows: [], activeIndex: -1 }
  const motion = pouch ? '成型' : '折叠'
  const activeRow = states.activeIndex >= 0 ? states.rows[states.activeIndex] : null
  const nextRow = activeRow || states.rows.find((row) => row.state === 'pending') || null
  const stepDescription = progress >= 0.999
    ? pouch ? '已成袋。充填外形为几何估算，封口质量须试机验证。' : '全部折叠阶段已完成，盒体处于完全折合状态。'
    : nextRow
      ? (nextRow.description || '沿压痕把' + nextRow.label + '折到目标角度。')
      : '拖动进度查看折叠过程。'
  const foldedSize = fold && fold.foldedBBox && Array.isArray(fold.foldedBBox.size) ? fold.foldedBBox.size : null
  const flatSize = scene.box.flat.widthMm > 0 ? [scene.box.flat.widthMm, scene.box.flat.heightMm] : null

  return (
    <div className="fpack-viewer">
      <div className="fpack-viewer-stage">
        <div className="fpack-viewer-toolbar">
          <button
            type="button"
            className="fpack-btn is-primary"
            onClick={togglePlay}
            aria-label={(playing ? '暂停' : '播放') + motion + '动画'}
            title={playing ? '暂停' : '播放'}
            disabled={!model}
          >
            <Icon name={playing ? 'pause' : 'play'} size={12} />
            <span>{playing ? '暂停' : '播放'}</span>
          </button>
          <button type="button" className="fpack-btn" onClick={() => { setPlaying(false); progressRef.current = 0; setProgress(0) }} aria-label={pouch ? '展开到平膜状态' : '展开到平面刀模状态'} disabled={!model}>
            <Icon name="unfold" size={12} /><span>展开</span>
          </button>
          <button type="button" className="fpack-btn" onClick={() => { setPlaying(false); progressRef.current = 1; setProgress(1) }} aria-label={pouch ? '成型到成品袋状态' : '折合到成品盒体状态'} disabled={!model}>
            <Icon name="fold" size={12} /><span>{pouch ? '成袋' : '折合'}</span>
          </button>
          <label className="fpack-field fpack-progress-field">
            <span className="fpack-field-label">{pouch ? '成型进度' : '折叠进度'}</span>
            <input
              className="fpack-slider"
              type="range"
              min="0"
              max="1000"
              step="1"
              value={Math.round(progress * 1000)}
              onChange={(event) => {
                const next = Number(event.target.value) / 1000
                setPlaying(false)
                progressRef.current = next
                setProgress(next)
              }}
              aria-label={motion + '进度'}
              disabled={!model}
            />
            <span className="fpack-field-value">{formatPercent(progress * 100, 0)}</span>
          </label>
          <span className="fpack-toolbar-spacer" />
          <button type="button" className="fpack-btn" onClick={resetView} aria-label="适配视图并重置视角">
            <Icon name="fit" size={12} /><span>适配视图</span>
          </button>
        </div>
        <div
          className="fpack-canvas-wrap"
          ref={wrapRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={(event) => { if (dragRef.current && !event.buttons) endDrag(event) }}
          onDoubleClick={resetView}
        >
          <canvas ref={canvasRef} className="fpack-canvas" role="img" aria-label={pouch ? '软袋 3D 成型预览，可拖拽旋转、滚轮缩放' : '盒型 3D 折叠预览，可拖拽旋转、滚轮缩放'} />
          <div className="fpack-canvas-overlay">
            <span className="fpack-canvas-chip"><Icon name="cube" size={11} />{pouch ? scene.spec.styleName : meshMode ? '静态折合网格' : '折叠树 ' + model.nodes.length + ' 节点'}</span>
            {!meshMode ? <span className={'fpack-canvas-chip ' + (activeRow ? 'is-accent' : '')}>{activeRow ? activeRow.label : progress >= 0.999 ? '已成型' : '平面展开'}</span> : null}
            {foldedSize ? <span className="fpack-canvas-chip">{formatDimensions(foldedSize[0], foldedSize[1], foldedSize[2])}</span> : null}
          </div>
          {renderError ? (
            <div className="fpack-canvas-fallback" role="alert">
              <div className="fpack-empty-title">3D 视图不可用</div>
              <div className="fpack-empty-desc">{renderError}。可切到「2D 刀模」查看结构图。</div>
            </div>
          ) : null}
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
              <button
                type="button"
                key={row.id}
                className={'fpack-step is-' + row.state}
                onClick={() => jumpStage(row.id)}
                aria-label={'跳到' + row.label}
                title={row.description || row.label}
              >
                <span className="fpack-step-index">{index + 1}</span>
                <span className="fpack-step-main">
                  <span className="fpack-step-name">{row.label}</span>
                  <span className="fpack-step-bar"><span className="fpack-step-fill" style={{ width: Math.round(row.progress * 100) + '%' }} /></span>
                </span>
                <span className="fpack-step-pct">{Math.round(row.progress * 100)}%</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="fpack-steps-note">方案没有折叠树，按完全折合网格静态显示，不能播放折叠动画。</div>
        )}
        <div className="fpack-step-desc">
          <Icon name="alert" size={12} />
          <span>{stepDescription}</span>
        </div>
        <div className="fpack-steps-meta">
          {flatSize ? <span>展开 {formatMm(flatSize[0], 0)} × {formatMm(flatSize[1], 0)}</span> : null}
          <span>{pouch ? '膜面几何估算' : '刚体运动学示意'}</span>
          {reducedMotion ? <span className="fpack-tag">已减少动效</span> : null}
        </div>
      </aside>
    </div>
  )
}

export default Viewer3D
