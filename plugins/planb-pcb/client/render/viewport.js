/**
 * 画布视口：PCB 与原理图共用的「毫米 ↔ 屏幕像素」变换、适配与指针交互。
 *
 * 画布用 SVG 渲染，但缩放/平移只维护一个仿射参数，图元坐标始终是毫米，
 * 线宽与字号在渲染时按比例换算并在屏幕空间设下限，避免缩小时线条消失。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { clamp } from '../util.js'

const MM_PER_INCH = 25.4
/** 96 dpi 下 1 mm 对应的 CSS 像素，用于「1:1」按钮与缩放百分比。 */
export const ACTUAL_SIZE_SCALE = 96 / MM_PER_INCH

export const MIN_STROKE_PX = 0.6
export const MIN_FONT_PX = 5

export function fitView(bbox, size, padding = 24, minScale = 0.02, maxScale = 200) {
  const width = Number(size && size.width) || 0
  const height = Number(size && size.height) || 0
  if (width <= 0 || height <= 0) return null
  const bw = Math.max(Number(bbox && bbox.w) || 0, 0.01)
  const bh = Math.max(Number(bbox && bbox.h) || 0, 0.01)
  const usableWidth = Math.max(width - padding * 2, 40)
  const usableHeight = Math.max(height - padding * 2, 40)
  const scale = clamp(Math.min(usableWidth / bw, usableHeight / bh), minScale, maxScale)
  const x = Number(bbox && bbox.x) || 0
  const y = Number(bbox && bbox.y) || 0
  return {
    scale,
    tx: (width - bw * scale) / 2 - x * scale,
    ty: (height - bh * scale) / 2 - y * scale
  }
}

function normalizeView(view, minScale, maxScale) {
  return {
    scale: clamp(Number(view && view.scale) || 1, minScale, maxScale),
    tx: Number(view && view.tx) || 0,
    ty: Number(view && view.ty) || 0
  }
}

export function zoomAt(view, factor, px, py, minScale = 0.02, maxScale = 200) {
  const current = normalizeView(view, minScale, maxScale)
  const nextScale = clamp(current.scale * (Number(factor) || 1), minScale, maxScale)
  const ratio = nextScale / current.scale
  return {
    scale: nextScale,
    tx: px - (px - current.tx) * ratio,
    ty: py - (py - current.ty) * ratio
  }
}

export function scaleAt(view, targetScale, px, py, minScale = 0.02, maxScale = 200) {
  const current = normalizeView(view, minScale, maxScale)
  const nextScale = clamp(Number(targetScale) || 1, minScale, maxScale)
  const ratio = nextScale / current.scale
  return {
    scale: nextScale,
    tx: px - (px - current.tx) * ratio,
    ty: py - (py - current.ty) * ratio
  }
}

export function panBy(view, dx, dy) {
  return { scale: view.scale, tx: view.tx + (Number(dx) || 0), ty: view.ty + (Number(dy) || 0) }
}

export function mmAt(view, px, py) {
  const scale = view && view.scale > 0 ? view.scale : 1
  return { x: (px - view.tx) / scale, y: (py - view.ty) / scale }
}

/** 毫米线宽换算成用户坐标，保证屏幕宽度不低于下限（默认 0.6px）。 */
export function strokeWidthFor(widthMm, scale, minPx = MIN_STROKE_PX, maxPx = 24) {
  const safeScale = scale > 0 ? scale : 1
  const px = clamp((Number(widthMm) || 0) * safeScale, minPx, maxPx)
  return px / safeScale
}

/** 毫米字高换算成用户坐标，保证屏幕字高不低于下限。 */
export function fontSizeFor(heightMm, scale, minPx = MIN_FONT_PX, maxPx = 28) {
  const safeScale = scale > 0 ? scale : 1
  const px = clamp((Number(heightMm) || 0) * safeScale, minPx, maxPx)
  return px / safeScale
}

export function zoomPercent(scale) {
  return (Number(scale) || 0) / ACTUAL_SIZE_SCALE * 100
}

/** 比例尺取整：在候选毫米档里找最接近目标像素宽度的一档。 */
export function niceScaleBar(scale, targetPx = 84) {
  const safeScale = scale > 0 ? scale : 1
  const raw = targetPx / safeScale
  const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]
  let chosen = steps[steps.length - 1]
  for (const step of steps) {
    if (step >= raw) {
      chosen = step
      break
    }
  }
  return { mm: chosen, px: chosen * safeScale }
}


/** 覆盖层按钮/输入框上的指针操作不交给画布，避免与拖拽平移冲突。 */
function isInteractiveTarget(target) {
  try {
    if (!target || typeof target.closest !== 'function') return false
    return Boolean(target.closest('button,input,label,select,a,textarea,.fpcb-legend,.fpcb-canvas-foot'))
  } catch (error) {
    return false
  }
}

export function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const element = ref && ref.current
    if (!element) return undefined
    const measure = () => {
      const width = element.clientWidth || 0
      const height = element.clientHeight || 0
      setSize((current) => (current.width === width && current.height === height ? current : { width, height }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') {
      if (typeof window !== 'undefined') window.addEventListener('resize', measure)
      return () => {
        if (typeof window !== 'undefined') window.removeEventListener('resize', measure)
      }
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return size
}

/**
 * 视口交互：滚轮以光标为中心缩放、拖拽平移、双击适配。
 * bbox 变化时自动重新适配，用户动过视图后尺寸变化不再抢视角。
 */
export function usePanZoom(options = {}) {
  const containerRef = options.containerRef
  const bbox = options.bbox || null
  const padding = Number.isFinite(options.padding) ? options.padding : 24
  const minScale = Number.isFinite(options.minScale) ? options.minScale : 0.02
  const maxScale = Number.isFinite(options.maxScale) ? options.maxScale : 200
  const onHover = options.onHover

  const size = useElementSize(containerRef)
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 })
  const [dragging, setDragging] = useState(false)
  const viewRef = useRef(view)
  viewRef.current = view
  const hoverRef = useRef(onHover)
  hoverRef.current = onHover
  const tapRef = useRef(options.onTap)
  tapRef.current = options.onTap
  const interacted = useRef(false)
  const dragRef = useRef(null)
  const bboxKey = bbox
    ? [bbox.x, bbox.y, bbox.w, bbox.h].map((value) => Number(value) || 0).join(',')
    : ''

  const fit = useCallback(() => {
    const next = fitView(bbox, size, padding, minScale, maxScale)
    if (!next) return
    interacted.current = false
    setView(next)
  }, [bboxKey, size.width, size.height, padding, minScale, maxScale])

  useEffect(() => {
    interacted.current = false
  }, [bboxKey])

  useEffect(() => {
    if (interacted.current) return
    const next = fitView(bbox, size, padding, minScale, maxScale)
    if (next) setView(next)
  }, [bboxKey, size.width, size.height, padding, minScale, maxScale])

  useEffect(() => {
    const element = containerRef && containerRef.current
    if (!element || typeof element.addEventListener !== 'function') return undefined
    const onWheel = (event) => {
      if (isInteractiveTarget(event.target)) return
      if (typeof event.preventDefault === 'function') event.preventDefault()
      const rect = element.getBoundingClientRect()
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1
      const factor = Math.exp(-Number(event.deltaY || 0) * unit * 0.0015)
      interacted.current = true
      setView((current) => zoomAt(current, factor, px, py, minScale, maxScale))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [containerRef, minScale, maxScale])

  const zoomBy = useCallback((factor) => {
    const element = containerRef && containerRef.current
    const width = element ? element.clientWidth : size.width
    const height = element ? element.clientHeight : size.height
    interacted.current = true
    setView((current) => zoomAt(current, factor, width / 2, height / 2, minScale, maxScale))
  }, [containerRef, size.width, size.height, minScale, maxScale])

  const scaleTo = useCallback((targetScale) => {
    const element = containerRef && containerRef.current
    const width = element ? element.clientWidth : size.width
    const height = element ? element.clientHeight : size.height
    interacted.current = true
    setView((current) => scaleAt(current, targetScale, width / 2, height / 2, minScale, maxScale))
  }, [containerRef, size.width, size.height, minScale, maxScale])

  const centerAt = useCallback((point) => {
    if (!point || !size.width || !size.height) return
    const scale = clamp(Math.min(size.width, size.height) / 14, minScale, maxScale)
    interacted.current = true
    setView({ scale, tx: size.width / 2 - point.x * scale, ty: size.height / 2 - point.y * scale })
  }, [size.width, size.height, minScale, maxScale])

  const onPointerDown = useCallback((event) => {
    if (!event || event.button !== 0 || dragRef.current) return
    if (isInteractiveTarget(event.target)) return
    const element = containerRef && containerRef.current
    if (!element) return
    const current = viewRef.current
    if (tapRef.current) element.focus({ preventScroll: true })
    dragRef.current = {
      target: event.target,
      moved: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      tx: current.tx,
      ty: current.ty
    }
    try {
      element.setPointerCapture(event.pointerId)
    } catch (error) {
      // 某些环境不支持指针捕获，退化为普通拖拽。
    }
    if (typeof event.preventDefault === 'function') event.preventDefault()
  }, [containerRef])

  const onPointerMove = useCallback((event) => {
    const element = containerRef && containerRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    if (hoverRef.current) hoverRef.current(event.clientX - rect.left, event.clientY - rect.top)
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 4) return
    drag.moved = true
    setDragging(true)
    interacted.current = true
    setView({
      scale: viewRef.current.scale,
      tx: drag.tx + (event.clientX - drag.startX),
      ty: drag.ty + (event.clientY - drag.startY)
    })
  }, [containerRef])

  const endDrag = useCallback((event) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(false)
    const element = containerRef && containerRef.current
    if (element) {
      try {
        element.releasePointerCapture(drag.pointerId)
      } catch (error) {
        // 指针已释放时忽略。
      }
    }
    if (element && event.type === 'pointerup') {
      const rect = element.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      hoverRef.current?.(x, y)
      if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 4) {
        tapRef.current?.(mmAt(viewRef.current, x, y), drag.target, event)
      }
    }
  }, [containerRef])

  const onPointerLeave = useCallback(() => {
    if (hoverRef.current) hoverRef.current(null, null)
  }, [])

  const onDoubleClick = useCallback((event) => {
    if (options.disableDoubleClick || isInteractiveTarget(event && event.target)) return
    fit()
  }, [fit, options.disableDoubleClick])

  return {
    view,
    size,
    dragging,
    centerAt,
    fit,
    zoomBy,
    zoomIn: () => zoomBy(1.3),
    zoomOut: () => zoomBy(1 / 1.3),
    actualSize: () => scaleTo(ACTUAL_SIZE_SCALE),
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
      onPointerLeave,
      onDoubleClick
    }
  }
}
