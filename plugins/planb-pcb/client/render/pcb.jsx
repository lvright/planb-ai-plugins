/**
 * PCB 布局画布：毫米坐标的 RenderItem 用 SVG 绘制，滚轮以光标为中心缩放、拖拽平移、双击适配。
 *
 * 图层显隐、光标坐标、比例尺与图例在画布内处理；页面只传入工程模型与高亮目标。
 * 画布是深色 EDA 底色，颜色是绘制语义色（铜层/丝印/板框等），不参与宿主主题令牌。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../icons.jsx'
import { BoardToolbar, describeItem, measureLabel, MeasureLine, snapAnchor, TargetMarker } from './board-tools.jsx'
import { RouteOptions, RouteOverlay, spansLayer } from './route.jsx'
import { LayerStrip, LayerInspector } from './layer-inspector.jsx'
import { countLayerItems, inspectLayer } from './layer-inspector.js'
import { bboxOfItems, fmtNumber } from '../util.js'
import {
  fontSizeFor,
  mmAt,
  niceScaleBar,
  strokeWidthFor,
  usePanZoom,
  zoomPercent
} from './viewport.js'
import {
  CANVAS_BG,
  EDGE_COLOR,
  HIGHLIGHT_COLOR,
  PAD_COLOR,
  SILK_COLOR,
  VIA_COLOR,
  kindOfLayerName,
  layerColor,
  netColor
} from './layer-style.js'

const EMPTY = []

export { CANVAS_BG, kindOfLayerName, layerColor }

export function withAlpha(color, alpha) {
  const text = String(color || '')
  if (!/^#[0-9a-fA-F]{6}$/.test(text)) return text
  const r = parseInt(text.slice(1, 3), 16)
  const g = parseInt(text.slice(3, 5), 16)
  const b = parseInt(text.slice(5, 7), 16)
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')'
}

function buildLayerList(boardLayers, items) {
  if (boardLayers.length > 0) return boardLayers
  const seen = new Map()
  for (const item of items) {
    const name = String((item && item.layer) || '')
    if (!name || seen.has(name)) continue
    seen.set(name, { name, kind: kindOfLayerName(name), visible: true })
  }
  return Array.from(seen.values())
}

function defaultHiddenLayers(layers) {
  const hidden = new Set()
  for (const layer of layers) {
    const name = String((layer && layer.name) || '')
    if (!name) continue
    const kind = layer.kind || kindOfLayerName(name)
    const showByDefault = (kind === 'copper' || kind === 'silkscreen' || kind === 'edge') && layer.visible !== false
    if (!showByDefault) hidden.add(name)
  }
  return hidden
}

function itemLayerOf(item) {
  const layer = String((item && item.layer) || '')
  if (layer) return layer
  return item && item.t === 'via' ? 'via' : ''
}

function normalizePoints(points) {
  if (!Array.isArray(points) || points.length < 2) return ''
  const parts = []
  for (const point of points) {
    if (Array.isArray(point)) parts.push(Number(point[0]) + ',' + Number(point[1]))
    else if (point && typeof point === 'object') parts.push(Number(point.x) + ',' + Number(point.y))
  }
  return parts.join(' ')
}

function textAnchorFor(align) {
  const value = String(align || '').toLowerCase()
  if (value === 'left' || value === 'start') return 'start'
  if (value === 'right' || value === 'end') return 'end'
  return 'middle'
}

/** 三段圆弧：由起点/中点/终点反算圆心与半径，再决定 large-arc 与 sweep。 */
export function arcPath(item) {
  const sx = Number(item && item.sx)
  const sy = Number(item && item.sy)
  const mx = Number(item && item.mx)
  const my = Number(item && item.my)
  const ex = Number(item && item.ex)
  const ey = Number(item && item.ey)
  if (![sx, sy, mx, my, ex, ey].every((value) => Number.isFinite(value))) return ''
  const denominator = 2 * (sx * (my - ey) + mx * (ey - sy) + ex * (sy - my))
  if (Math.abs(denominator) < 1e-9) return 'M ' + sx + ' ' + sy + ' L ' + mx + ' ' + my + ' L ' + ex + ' ' + ey
  const s2 = sx * sx + sy * sy
  const m2 = mx * mx + my * my
  const e2 = ex * ex + ey * ey
  const cx = (s2 * (my - ey) + m2 * (ey - sy) + e2 * (sy - my)) / denominator
  const cy = (s2 * (ex - mx) + m2 * (sx - ex) + e2 * (mx - sx)) / denominator
  const radius = Math.hypot(sx - cx, sy - cy)
  const tau = Math.PI * 2
  const norm = (angle) => ((angle % tau) + tau) % tau
  const startAngle = Math.atan2(sy - cy, sx - cx)
  const midAngle = Math.atan2(my - cy, mx - cx)
  const endAngle = Math.atan2(ey - cy, ex - cx)
  const midDelta = norm(midAngle - startAngle)
  const endDelta = norm(endAngle - startAngle)
  let sweep = 1
  let largeArc = endDelta > Math.PI ? 1 : 0
  if (endDelta < 1e-9) {
    return 'M ' + sx + ' ' + sy + ' L ' + mx + ' ' + my + ' L ' + ex + ' ' + ey
  }
  if (midDelta > endDelta) {
    sweep = 0
    largeArc = tau - endDelta > Math.PI ? 1 : 0
  }
  const round = (value) => Math.round(value * 1000) / 1000
  return 'M ' + round(sx) + ' ' + round(sy)
    + ' A ' + round(radius) + ' ' + round(radius) + ' 0 ' + largeArc + ' ' + sweep
    + ' ' + round(ex) + ' ' + round(ey)
}

function itemPriority(item) {
  if (!item) return 50
  if (item.t === 'zone') return 0
  if (item.t === 'pad') return 30
  if (item.t === 'via') return 40
  if (item.t === 'text') return 70
  const kind = kindOfLayerName(item.layer)
  if (kind === 'edge') return 90
  if (kind === 'silkscreen') return 60
  if (kind === 'soldermask' || kind === 'paste' || kind === 'fab' || kind === 'courtyard' || kind === 'user') return 50
  return 20
}

function isCopperItem(item) {
  if (!item || item.keepout || item.plated === false) return false
  if (item.t === 'pad' || item.t === 'via' || item.t === 'zone') return true
  return kindOfLayerName(item.layer) === 'copper'
}

function renderPcbItem(item, index, context) {
  if (!item || typeof item !== 'object') return null
  const key = 'i' + index
  const scale = context.scale
  const strokeFor = (width) => strokeWidthFor(width, scale)
  const net = typeof item.net === 'string' ? item.net : ''
  const color = context.netColorMode && net && isCopperItem(item) ? netColor(net) : context.colorOf(item.layer || (item.t === 'via' ? 'via' : ''))
  const match = context.highlightNet !== '' && net !== '' && net === context.highlightNet
  const dim = context.highlightNet !== '' && !match && isCopperItem(item)
  const opacity = dim ? 0.22 : 1
  const stroke = match ? HIGHLIGHT_COLOR : color
  const boost = match ? 1.8 : 1

  if (item.t === 'line') {
    return (
      <line
        key={key}
        data-item={isCopperItem(item) ? index : undefined}
        x1={Number(item.x1)}
        y1={Number(item.y1)}
        x2={Number(item.x2)}
        y2={Number(item.y2)}
        stroke={stroke}
        strokeWidth={strokeFor(item.width) * boost}
        strokeLinecap={item.cap === 'round' ? 'round' : 'butt'}
        opacity={opacity}
      />
    )
  }

  if (item.t === 'rect') {
    const fill = item.fill ? (typeof item.fill === 'string' ? item.fill : withAlpha(stroke, 0.28)) : 'none'
    return (
      <rect
        key={key}
        x={Number(item.x)}
        y={Number(item.y)}
        width={Math.abs(Number(item.w) || 0)}
        height={Math.abs(Number(item.h) || 0)}
        rx={Number(item.rx) || 0}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeFor(item.width)}
        opacity={opacity}
      />
    )
  }

  if (item.t === 'circle') {
    const cx = Number(item.cx ?? item.x)
    const cy = Number(item.cy ?? item.y)
    const fill = item.fill ? (typeof item.fill === 'string' ? item.fill : withAlpha(stroke, 0.28)) : 'none'
    return (
      <circle
        key={key}
        cx={cx}
        cy={cy}
        r={Math.abs(Number(item.r) || 0)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeFor(item.width)}
        opacity={opacity}
      />
    )
  }

  if (item.t === 'arc') {
    return (
      <path
        key={key}
        data-item={isCopperItem(item) ? index : undefined}
        d={arcPath(item)}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeFor(item.width) * boost}
        strokeLinecap="round"
        opacity={opacity}
      />
    )
  }

  if (item.t === 'poly') {
    const points = normalizePoints(item.points)
    if (!points) return null
    if (item.fill) {
      return (
        <polygon
          key={key}
          points={points}
          fill={typeof item.fill === 'string' ? item.fill : withAlpha(stroke, 0.28)}
          stroke={stroke}
          strokeWidth={strokeFor(item.width) * boost}
          strokeLinejoin="round"
          opacity={opacity}
        />
      )
    }
    return (
      <polyline
        key={key}
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeFor(item.width) * boost}
        strokeLinecap={item.cap === 'round' ? 'round' : 'butt'}
        strokeLinejoin="round"
        opacity={opacity}
      />
    )
  }

  if (item.t === 'zone') {
    const points = normalizePoints(item.points)
    if (!points) return null
    const zoneColor = match ? HIGHLIGHT_COLOR : (context.netColorMode && net ? netColor(net) : color)
    const contours = [points, ...(item.holes || []).map(normalizePoints)].filter(Boolean)
    const outline = item.keepout || item.fill === false
    return (
      <path
        key={key}
        data-item={index}
        d={contours.map((p) => 'M' + p + 'Z').join(' ')}
        fillRule="evenodd"
        fill={item.keepout ? 'color-mix(in srgb,var(--warning) 12%,transparent)' : outline ? 'none' : withAlpha(zoneColor, match ? 0.4 : 0.22)}
        stroke={item.keepout ? 'var(--warning)' : withAlpha(zoneColor, 0.55)}
        strokeDasharray={outline ? (item.keepout ? '6 3' : '2 3') : undefined}
        vectorEffect={outline ? 'non-scaling-stroke' : undefined}
        strokeWidth={outline ? 1.5 : strokeFor(0.05)}
        strokeLinejoin="round"
        opacity={opacity}
      ><title>{describeItem(item)}</title></path>
    )
  }

  if (item.t === 'pad') return renderPad(item, key, context, match, opacity)

  if (item.t === 'via') {
    const size = Math.abs(Number(item.size) || 0.6)
    const drill = Math.abs(Number(item.drill) || 0)
    const cx = Number(item.x)
    const cy = Number(item.y)
    const ringColor = match ? HIGHLIGHT_COLOR : (context.netColorMode && net ? netColor(net) : VIA_COLOR)
    return (
      <g key={key} data-item={index} transform={'translate(' + cx + ' ' + cy + ')'} opacity={opacity}>
        <circle r={size / 2} fill={ringColor} stroke="#0b1016" strokeWidth={strokeFor(0.06)} />
        {drill > 0 ? <circle r={drill / 2} fill={CANVAS_BG} /> : null}
      </g>
    )
  }

  if (item.t === 'text') {
    const height = fontSizeFor(item.height || 1, scale)
    const angle = Number(item.angle) || 0
    const transform = angle ? 'rotate(' + angle + ' ' + Number(item.x) + ' ' + Number(item.y) + ')' : undefined
    return (
      <text
        key={key}
        x={Number(item.x)}
        y={Number(item.y)}
        fill={color}
        fontSize={height}
        stroke="rgba(8, 12, 18, 0.86)"
        strokeWidth={Math.max(1.2, height * 0.16)}
        strokeLinejoin="round"
        paintOrder="stroke"
        fontWeight={item.role === 'reference' ? 600 : 400}
        textAnchor={textAnchorFor(item.align)}
        dominantBaseline="central"
        transform={transform}
        style={{ fontFamily: 'var(--font-sans)' }}
        opacity={opacity}
      >
        {String(item.text === undefined || item.text === null ? '' : item.text)}
      </text>
    )
  }

  return null
}

function renderPad(item, key, context, match, opacity) {
  const scale = context.scale
  const strokeFor = (width) => strokeWidthFor(width, scale)
  const x = Number(item.x)
  const y = Number(item.y)
  if (item.plated === false) {
    return (
      <circle key={key} data-item={key.slice(1)} cx={x} cy={y} r={Math.abs(Number(item.drill) || 0) / 2}
        fill={CANVAS_BG} stroke={EDGE_COLOR} strokeWidth={strokeFor(0.08)}>
        <title>{describeItem(item)}</title>
      </circle>
    )
  }
  const w = Math.abs(Number(item.w) || 0)
  const h = Math.abs(Number(item.h) || 0)
  const angle = Number(item.angle) || 0
  const shape = String(item.shape || 'rect').toLowerCase()
  const fill = match ? HIGHLIGHT_COLOR : (context.netColorMode && item.net ? netColor(item.net) : PAD_COLOR)
  const stroke = match ? '#fff0c2' : 'rgba(8,12,18,0.55)'
  const strokeWidth = strokeFor(0.06)
  const rx = Number(item.rx)
  let body = null
  if (shape === 'circle') {
    body = <ellipse rx={w / 2} ry={h / 2} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
  } else if (shape === 'oval') {
    const radius = Math.min(w, h) / 2
    body = <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={radius} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
  } else if (shape === 'roundrect') {
    const radius = Number.isFinite(rx) && rx > 0 ? rx : Math.min(w, h) * 0.25
    body = <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={radius} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
  } else if (shape === 'trapezoid') {
    const inset = Math.min(w, h) * 0.22
    const points = (-w / 2 + inset) + ',' + (-h / 2) + ' ' + (w / 2) + ',' + (-h / 2) + ' ' + (w / 2) + ',' + (h / 2) + ' ' + (-w / 2) + ',' + (h / 2)
    body = <polygon points={points} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
  } else if (shape === 'custom') {
    body = <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(w, h) * 0.08} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
  } else {
    body = <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
  }
  const drill = Math.abs(Number(item.drill) || 0)
  return (
    <g key={key} data-item={key.slice(1)} transform={'translate(' + x + ' ' + y + ')' + (angle ? ' rotate(' + angle + ')' : '')} opacity={opacity}>
      {body}
      {drill > 0 ? <circle r={drill / 2} fill={CANVAS_BG} /> : null}
    </g>
  )
}

function categoryLegend() {
  return [
    { label: '铜层', color: '#c83434' },
    { label: '丝印', color: SILK_COLOR },
    { label: '板框', color: EDGE_COLOR },
    { label: '焊盘', color: PAD_COLOR },
    { label: '过孔', color: VIA_COLOR }
  ]
}

export function PcbCanvas(props) {
  const model = props && props.model ? props.model : null
  const { route, issue } = props
  const [mode, setMode] = useState(route.dirty && !issue ? 'route' : 'select')
  const routing = mode === 'route' && route.available
  const highlightNet = (routing && route.current?.net) || props.highlightNet || ''
  const highlightRefs = props && Array.isArray(props.highlightRefs) ? props.highlightRefs : EMPTY

  const board = model && model.board ? model.board : null
  const pcb = model && model.pcb ? model.pcb : {}
  const items = Array.isArray(pcb.items) ? pcb.items : EMPTY
  const boardLayers = Array.isArray(board && board.layers) ? board.layers : EMPTY
  const footprints = Array.isArray(pcb.footprints) ? pcb.footprints : EMPTY

  const layerList = useMemo(() => buildLayerList(boardLayers, items), [boardLayers, items])
  const layerKey = layerList.map((layer) => layer.name).join('|')
  const [hiddenLayers, setHiddenLayers] = useState(() => defaultHiddenLayers(layerList))
  const [legendOpen, setLegendOpen] = useState(false)
  const [showWires, setShowWires] = useState(true)
  const [netColorMode, setNetColorMode] = useState(false)
  const [layerAlpha, setLayerAlpha] = useState(1)
  const [selected, setSelected] = useState(null)
  const [located, setLocated] = useState(null)
  const [measure, setMeasure] = useState([])
  const [pointer, setPointer] = useState(null)
  const airwires = (route.result?.checks || model.checks)?.airwires || EMPTY
  const copper = useMemo(() => layerList.filter((layer) => layer.kind === 'copper' || kindOfLayerName(layer.name) === 'copper').map((layer) => layer.name), [layerList])
  const focus = copper.includes(props.layerFocus) ? props.layerFocus : ''
  const active = routing && focus ? route.layer : focus
  const single = useMemo(() => inspectLayer(model, active, copper), [model, active, copper])
  const hidden = useMemo(() => single
    ? new Set(layerList.filter((l) => l.name !== active && l.name !== 'Edge.Cuts').map((l) => l.name))
    : hiddenLayers, [single, active, layerList, hiddenLayers])

  useEffect(() => {
    setHiddenLayers(defaultHiddenLayers(layerList))
  }, [layerKey])

  const kindByName = useMemo(() => {
    const map = new Map()
    for (const layer of layerList) map.set(layer.name, layer.kind || kindOfLayerName(layer.name))
    return map
  }, [layerKey])

  const colorOf = useCallback((name) => layerColor(name, kindByName.get(name)), [kindByName])

  const layerCounts = useMemo(() => countLayerItems(items, copper), [items, copper])

  const bbox = useMemo(() => {
    if (board && board.bbox && Number(board.bbox.w) > 0 && Number(board.bbox.h) > 0) return board.bbox
    return bboxOfItems(items)
  }, [board, items])

  const containerRef = useRef(null)
  const handleHover = useCallback((px, py) => {
    setPointer(px === null || px === undefined ? null : { px, py })
  }, [])
  const canvas = usePanZoom({ containerRef, bbox, padding: 34, onHover: handleHover, onTap: tap, disableDoubleClick: mode !== 'select' })

  const renderScale = Math.max(Math.round(canvas.view.scale * 1000) / 1000, 0.001)

  const visible = useCallback((item) => {
    if (single) return item.layer === 'Edge.Cuts' || spansLayer(item, active, copper)
    if (item.t === 'via' || item.through) return copper.some((layer) => !hidden.has(layer) && spansLayer(item, layer, copper))
    return !hidden.has(itemLayerOf(item))
  }, [copper, hidden, single, active])

  const anchors = useMemo(() => items.filter((item) => (item?.t === 'pad' || item?.t === 'via') && visible(item)), [items, visible])
  const snap = (point) => snapAnchor(point, anchors, renderScale, routing ? route.layer : null, copper)
  const changeMode = (next) => {
    if (route.via && next !== 'route') route.toggleVia(copper)
    if (next === 'route' && focus && !route.current) route.setLayer(focus)
    setMode(next)
    setLocated(null)
    setSelected(null)
    setMeasure([])
    setPointer(null)
    if (next === 'route') setLegendOpen(false)
  }
  const chooseLayer = (name) => {
    if (routing && name && !route.current) route.setLayer(name)
    setLegendOpen(false)
    setSelected(null)
    setLocated(null)
    setMeasure([])
    props.onClear()
    props.onLayerFocus(name)
    canvas.fit()
  }
  const locate = (row) => {
    setSelected(row?.item ? row : null)
    setLocated(row)
    props.onHighlightNet(row?.net || '')
    if (row) canvas.centerAt(row.point)
    else canvas.fit()
  }

  function tap(point, target, event) {
    const index = target.closest?.('[data-item]')?.dataset.item
    const item = index === undefined ? null : items[index]
    if (routing) {
      const endpoint = item?.t === 'via' || item?.t === 'pad' ? item : null
      route.place(point, snap(point) || endpoint, copper)
    } else if (mode === 'ruler') {
      const anchor = event.altKey ? null : snap(point)
      const next = anchor || point
      setMeasure(measure.length === 1 ? [...measure, next] : [next])
    } else {
      const hit = item || snap(point)
      setLocated(null)
      setSelected(hit ? { item: hit, point: hit.t === 'via' || hit.t === 'pad' ? hit : point } : null)
      props.onHighlightNet(hit?.net || '')
    }
  }

  const reveal = (name) => setHiddenLayers((prev) => {
    if (!prev.has(name)) return prev
    const next = new Set(prev)
    next.delete(name)
    return next
  })
  useEffect(() => {
    if (routing) reveal(route.layer)
    if (routing && focus && route.layer !== focus) props.onLayerFocus(route.layer)
  }, [routing, route.layer, focus, props.onLayerFocus])
  useEffect(() => {
    if (!issue?.location) return
    reveal(issue.location.layer)
    canvas.centerAt(issue.location)
  }, [issue, canvas.centerAt])

  const keyDown = (event) => {
    if (event.target.closest('input,select,textarea')) return
    const key = event.key.toLowerCase()
    if (routing && route.current && key === 'v' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.repeat && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.stopPropagation()
      route.toggleVia(copper)
    } else if (routing && (event.metaKey || event.ctrlKey) && (key === 'z' || key === 'y')) {
      event.preventDefault()
      event.stopPropagation()
      route.move(key === 'z' && !event.shiftKey)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (routing && route.via) return route.toggleVia(copper)
      if (routing && route.current) return route.cancel()
      changeMode('select')
      props.onClear()
    }
  }

  const elements = useMemo(() => {
    const out = []
    const order = []
    for (let index = 0; index < items.length; index++) {
      const item = items[index]
      if (!item || typeof item !== 'object') continue
      if (!visible(item)) continue
      order.push({ item, index })
    }
    order.sort((a, b) => itemPriority(a.item) - itemPriority(b.item) || a.index - b.index)
    for (const entry of order) {
      const node = renderPcbItem(entry.item, entry.index, { scale: renderScale, colorOf, highlightNet, netColorMode })
      if (node) out.push(node)
    }
    return out
  }, [items, visible, renderScale, highlightNet, colorOf, netColorMode])

  const footprintMarkers = useMemo(() => {
    if (!highlightRefs.length && !located?.fp) return EMPTY
    const wanted = new Set(located?.fp ? [located.fp.ref] : highlightRefs)
    const markers = []
    for (const footprint of footprints) {
      if (!footprint || !wanted.has(footprint.ref) || (single && footprint.layer !== active)) continue
      const radius = Math.max(2, 20 / renderScale)
      markers.push(
        <g key={'fp-' + footprint.ref} pointerEvents="none">
          <circle
            cx={Number(footprint.x)}
            cy={Number(footprint.y)}
            r={radius}
            fill="none"
            stroke={HIGHLIGHT_COLOR}
            strokeWidth={strokeWidthFor(0.24, renderScale)}
            strokeDasharray={strokeWidthFor(2.2, renderScale) + ' ' + strokeWidthFor(1.4, renderScale)}
          />
          <text
            x={Number(footprint.x)}
            y={Number(footprint.y) - radius - strokeWidthFor(1.6, renderScale)}
            fill={HIGHLIGHT_COLOR}
            fontSize={fontSizeFor(1.1, renderScale)}
            textAnchor="middle"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {footprint.ref}
          </text>
        </g>
      )
    }
    return markers
  }, [footprints, highlightRefs, renderScale, single, active, located])

  const toggleLayer = (name) => {
    const next = new Set(hidden)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    if (single) chooseLayer('')
    setHiddenLayers(next)
  }

  const showAllLayers = () => { chooseLayer(''); setHiddenLayers(new Set()) }
  const resetLayers = () => {
    chooseLayer('')
    const defaults = defaultHiddenLayers(layerList)
    if (routing) defaults.delete(route.layer)
    setHiddenLayers(defaults)
  }

  const cursorMm = pointer ? mmAt(canvas.view, pointer.px, pointer.py) : null
  const anchor = mode !== 'select' ? snap(cursorMm) : null
  const end = measure[1] || anchor || cursorMm
  const wires = useMemo(() => !showWires || single ? null : airwires.map((wire, index) => (
    <line key={index} x1={wire.x1} y1={wire.y1} x2={wire.x2} y2={wire.y2} vectorEffect="non-scaling-stroke"
      stroke={HIGHLIGHT_COLOR} strokeWidth={1.3} strokeDasharray="5 4" opacity={highlightNet && highlightNet !== wire.net ? 0.14 : 0.9} />
  )), [airwires, highlightNet, showWires, single])
  const bar = niceScaleBar(canvas.view.scale)
  const boardWidth = Number(board && board.bbox && board.bbox.w) || 0
  const boardHeight = Number(board && board.bbox && board.bbox.h) || 0
  const hasBoard = Boolean(board && (board.bbox || items.length > 0))
  const viewBoxWidth = Math.max(canvas.size.width, 1)
  const viewBoxHeight = Math.max(canvas.size.height, 1)

  return (
    <div className="fpcb-board" onKeyDown={keyDown}>
    <BoardToolbar {...{ mode, changeMode, route, airwires, showWires, legendOpen, canvas }}
      singleLayer={active}
      netColorMode={netColorMode} toggleNetColor={() => setNetColorMode(!netColorMode)}
      toggleWires={() => setShowWires(!showWires)} toggleLegend={() => setLegendOpen(!legendOpen)} />
    <LayerStrip copper={copper} active={active} onChange={chooseLayer} locked={routing && route.current ? route.layer : ''} />
    {single && mode === 'select' && <LayerInspector key={active} data={single} onLocate={locate} selection={located || highlightNet} />}
    {routing && <RouteOptions route={route} copper={copper} nets={Array.isArray(pcb.nets) ? pcb.nets : EMPTY} onReview={props.onReview} />}
    {issue && (
      <div className="fpcb-board-detail">
        <button type="button" className="fpcb-btn fpcb-btn--tiny" onClick={props.onReturn}><Icon name="undo" size={13} />{issue.part ? '返回 BOM' : '返回检查'}</button>
        <span title={issue.detail}>{[issue.title, issue.location.layer, issue.location.net, fmtNumber(issue.location.x, 3) + ', ' + fmtNumber(issue.location.y, 3) + ' mm'].filter(Boolean).join(' · ')}</span>
        <button type="button" className="fpcb-board-tool" title="重新定位" aria-label="重新定位" onClick={() => canvas.centerAt(issue.location)}><Icon name="crosshair" size={15} /></button>
        <button type="button" className="fpcb-board-tool" title="清除标记" aria-label="清除标记" onClick={props.onClear}><Icon name="close" size={14} /></button>
      </div>
    )}
    <div
      className={'fpcb-canvas' + (canvas.dragging ? ' is-dragging' : mode !== 'select' ? ' is-drawing' : '')}
      ref={containerRef}
      tabIndex={0}
      aria-label="PCB 画布"
      {...canvas.handlers}
    >
      <svg
        className="fpcb-svg"
        width="100%"
        height="100%"
        viewBox={'0 0 ' + viewBoxWidth + ' ' + viewBoxHeight}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="PCB 布局预览"
      >
        <g transform={'translate(' + canvas.view.tx + ' ' + canvas.view.ty + ') scale(' + canvas.view.scale + ')'}>
          <g opacity={layerAlpha}>{elements}</g>
          {footprintMarkers}
          <g pointerEvents="none">{wires}</g>
          <RouteOverlay route={route} scale={renderScale} target={routing ? anchor || cursorMm : null} hidden={hidden} copper={copper} />
          <TargetMarker point={issue?.location} scale={renderScale} issue={!issue?.part} />
          <TargetMarker point={anchor || located?.point || (selected && visible(selected.item) && selected.point)} scale={renderScale} />
          <MeasureLine start={measure[0]} end={end} scale={renderScale} />
        </g>
      </svg>

      {legendOpen ? (
        <div className="fpcb-legend" role="group" aria-label="图层显隐">
          <div className="fpcb-legend-head">
            <span className="fpcb-legend-title">图层</span>
            <button type="button" className="fpcb-legend-action" onClick={showAllLayers}>全显</button>
            <button type="button" className="fpcb-legend-action" onClick={resetLayers}>默认</button>
          </div>
          <div className="fpcb-legend-list">
            {layerList.map((layer) => {
              const name = String(layer.name || '')
              const kind = layer.kind || kindOfLayerName(name)
              const checked = !hidden.has(name)
              return (
                <label key={name} className="fpcb-legend-item">
                  <input type="checkbox" checked={checked} disabled={routing && route.layer === name} onChange={() => toggleLayer(name)} />
                  <span className="fpcb-legend-swatch" style={{ background: layerColor(name, kind) }} />
                  <span className="fpcb-legend-name" title={name}>{name}</span>
                  <span className="fpcb-legend-count">{fmtNumber(layerCounts.get(name) || 0, 0)}</span>
                </label>
              )
            })}
            {layerList.length === 0 ? <span className="fpcb-legend-empty">没有图层信息</span> : null}
          </div>
          <div className="fpcb-legend-alpha" role="group" aria-label="叠层透明度">
            <span className="fpcb-legend-title">叠层透明度</span>
            {[[ '100%', 1 ], [ '70%', 0.7 ], [ '45%', 0.45 ]].map(([label, value]) => (
              <button key={label} type="button" className="fpcb-legend-action" aria-pressed={Math.abs(layerAlpha - value) < 0.01} onClick={() => setLayerAlpha(value)}>{label}</button>
            ))}
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="fpcb-canvas-empty">
          <Icon name="circuit-board" size={26} />
          <strong>没有可渲染的 PCB 图元</strong>
          <span>{hasBoard ? '工程有板框信息，但解析结果没有图元。' : '该工程没有可解析的 .kicad_pcb / .epcb2，或 PCB 文件为空。'}</span>
        </div>
      ) : null}

      <div className="fpcb-canvas-foot">
        <span className="fpcb-foot-item" title="光标坐标">
          {cursorMm ? fmtNumber(cursorMm.x, 2) + ', ' + fmtNumber(cursorMm.y, 2) + ' mm' : '— , — mm'}
        </span>
        <span className="fpcb-foot-item">板框 {fmtNumber(boardWidth, 2)} × {fmtNumber(boardHeight, 2)} mm</span>
        <span className="fpcb-foot-item">缩放 {fmtNumber(zoomPercent(canvas.view.scale), 0)}%</span>
        <span className="fpcb-foot-item fpcb-foot-scale">
          <i style={{ width: Math.max(12, Math.round(bar.px)) + 'px' }} />
          <em>{bar.mm >= 1 ? fmtNumber(bar.mm, 0) : fmtNumber(bar.mm, 2)} mm</em>
        </span>
        <span className="fpcb-foot-item">图元 {fmtNumber(single ? layerCounts.get(active) || 0 : items.length, 0)}</span>
        <span className="fpcb-foot-legend">
          {categoryLegend().map((entry) => (
            <span key={entry.label} className="fpcb-foot-legend-item">
              <i style={{ background: entry.color }} />
              {entry.label}
            </span>
          ))}
        </span>
      </div>
    </div>
    {(selected || mode === 'ruler' || (highlightNet && !issue && !routing)) && (
      <div className="fpcb-board-detail" role="status">
        <Icon name={mode === 'ruler' ? 'ruler' : 'crosshair'} size={14} />
        <span>{mode === 'ruler' ? measureLabel(measure[0], end) || (measure.length ? '选择终点' : '选择测距起点') : selected ? describeItem(selected.item) : '网络 · ' + highlightNet}</span>
        <button type="button" className="fpcb-board-tool" aria-label="清除选择" title="清除选择" onClick={() => { changeMode('select'); props.onHighlightNet('') }}><Icon name="close" size={14} /></button>
      </div>
    )}
    </div>
  )
}

export default PcbCanvas
