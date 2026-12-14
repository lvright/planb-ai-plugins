/**
 * PCB 布局画布：毫米坐标的 RenderItem 用 SVG 绘制，滚轮以光标为中心缩放、拖拽平移、双击适配。
 *
 * 图层显隐、光标坐标、比例尺与图例在画布内处理；页面只传入工程模型与高亮目标。
 * 画布是深色 EDA 底色，颜色是绘制语义色（铜层/丝印/板框等），不参与宿主主题令牌。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../icons.jsx'
import { bboxOfItems, fmtNumber } from '../util.js'
import {
  fontSizeFor,
  mmAt,
  niceScaleBar,
  strokeWidthFor,
  usePanZoom,
  zoomPercent
} from './viewport.js'

const EMPTY = []

export const CANVAS_BG = '#10151c'
const EDGE_COLOR = '#d6d8d2'
const SILK_COLOR = '#e8dca0'
const PAD_COLOR = '#d4af37'
const VIA_COLOR = '#9aa4b2'
const HIGHLIGHT_COLOR = '#ffcf6b'
const COPPER_COLORS = { 'F.Cu': '#c83434', 'B.Cu': '#4d7fc4' }
const INNER_COPPER = ['#3aa17e', '#b56ec4', '#c79a3a', '#4aa3c8', '#a8a84a', '#c46a9a']

export function kindOfLayerName(name) {
  const text = String(name || '')
  if (!text) return 'other'
  if (text === 'Edge.Cuts') return 'edge'
  if (text === 'F.Cu' || text === 'B.Cu' || /^In\d+\.Cu$/i.test(text)) return 'copper'
  if (text.endsWith('.SilkS')) return 'silkscreen'
  if (text.endsWith('.Mask')) return 'soldermask'
  if (text.endsWith('.Paste')) return 'paste'
  if (text.endsWith('.Fab')) return 'fab'
  if (text.endsWith('.CrtYd')) return 'courtyard'
  if (text.startsWith('Dwgs.') || text.startsWith('Cmts.')) return 'user'
  if (text === 'via') return 'via'
  return 'other'
}

export function withAlpha(color, alpha) {
  const text = String(color || '')
  if (!/^#[0-9a-fA-F]{6}$/.test(text)) return text
  const r = parseInt(text.slice(1, 3), 16)
  const g = parseInt(text.slice(3, 5), 16)
  const b = parseInt(text.slice(5, 7), 16)
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')'
}

export function layerColor(name, kind) {
  const text = String(name || '')
  if (COPPER_COLORS[text]) return COPPER_COLORS[text]
  const inner = /^In(\d+)\.Cu$/i.exec(text)
  if (inner) {
    const index = (Number(inner[1]) - 1) % INNER_COPPER.length
    return INNER_COPPER[index < 0 ? 0 : index]
  }
  if (text === 'Edge.Cuts') return EDGE_COLOR
  if (text === 'F.SilkS' || text === 'B.SilkS') return SILK_COLOR
  if (text === 'F.Mask' || text === 'B.Mask') return '#6f8f5a'
  if (text === 'F.Paste' || text === 'B.Paste') return '#b8a06a'
  if (text === 'F.Fab' || text === 'B.Fab') return '#8c98a8'
  if (text === 'F.CrtYd' || text === 'B.CrtYd') return '#5f6b7c'
  if (text.startsWith('Dwgs.') || text.startsWith('Cmts.') || text.startsWith('User.')) return '#9aa4b2'
  if (kind === 'copper') return COPPER_COLORS['F.Cu']
  if (kind === 'silkscreen') return SILK_COLOR
  if (kind === 'edge') return EDGE_COLOR
  if (kind === 'soldermask') return '#6f8f5a'
  if (kind === 'paste') return '#b8a06a'
  if (kind === 'fab') return '#8c98a8'
  if (kind === 'courtyard') return '#5f6b7c'
  return '#9aa4b2'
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
  if (!item) return false
  if (item.t === 'pad' || item.t === 'via' || item.t === 'zone') return true
  return kindOfLayerName(item.layer) === 'copper'
}

function renderPcbItem(item, index, context) {
  if (!item || typeof item !== 'object') return null
  const key = 'i' + index
  const scale = context.scale
  const strokeFor = (width) => strokeWidthFor(width, scale)
  const color = context.colorOf(item.layer || (item.t === 'via' ? 'via' : ''))
  const net = typeof item.net === 'string' ? item.net : ''
  const match = context.highlightNet !== '' && net !== '' && net === context.highlightNet
  const dim = context.highlightNet !== '' && !match && isCopperItem(item)
  const opacity = dim ? 0.22 : 1
  const stroke = match ? HIGHLIGHT_COLOR : color
  const boost = match ? 1.8 : 1

  if (item.t === 'line') {
    return (
      <line
        key={key}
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
    const zoneColor = match ? HIGHLIGHT_COLOR : color
    return (
      <polygon
        key={key}
        points={points}
        fill={withAlpha(zoneColor, match ? 0.4 : 0.22)}
        stroke={withAlpha(zoneColor, 0.55)}
        strokeWidth={strokeFor(0.05)}
        strokeLinejoin="round"
        opacity={opacity}
      />
    )
  }

  if (item.t === 'pad') return renderPad(item, key, context, match, opacity)

  if (item.t === 'via') {
    const size = Math.abs(Number(item.size) || 0.6)
    const drill = Math.abs(Number(item.drill) || 0)
    const cx = Number(item.x)
    const cy = Number(item.y)
    const ringColor = match ? HIGHLIGHT_COLOR : VIA_COLOR
    return (
      <g key={key} transform={'translate(' + cx + ' ' + cy + ')'} opacity={opacity}>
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
  const w = Math.abs(Number(item.w) || 0)
  const h = Math.abs(Number(item.h) || 0)
  const angle = Number(item.angle) || 0
  const shape = String(item.shape || 'rect').toLowerCase()
  const fill = match ? HIGHLIGHT_COLOR : PAD_COLOR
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
    <g key={key} transform={'translate(' + x + ' ' + y + ')' + (angle ? ' rotate(' + angle + ')' : '')} opacity={opacity}>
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
  const highlightNet = props && props.highlightNet ? props.highlightNet : ''
  const highlightRefs = props && Array.isArray(props.highlightRefs) ? props.highlightRefs : EMPTY

  const board = model && model.board ? model.board : null
  const pcb = model && model.pcb ? model.pcb : {}
  const items = Array.isArray(pcb.items) ? pcb.items : EMPTY
  const boardLayers = Array.isArray(board && board.layers) ? board.layers : EMPTY
  const footprints = Array.isArray(pcb.footprints) ? pcb.footprints : EMPTY

  const layerList = useMemo(() => buildLayerList(boardLayers, items), [boardLayers, items])
  const layerKey = layerList.map((layer) => layer.name).join('|')
  const [hiddenLayers, setHiddenLayers] = useState(() => defaultHiddenLayers(layerList))
  const [legendOpen, setLegendOpen] = useState(true)
  const [pointer, setPointer] = useState(null)

  useEffect(() => {
    setHiddenLayers(defaultHiddenLayers(layerList))
  }, [layerKey])

  const kindByName = useMemo(() => {
    const map = new Map()
    for (const layer of layerList) map.set(layer.name, layer.kind || kindOfLayerName(layer.name))
    return map
  }, [layerKey])

  const colorOf = useCallback((name) => layerColor(name, kindByName.get(name)), [kindByName])

  const layerCounts = useMemo(() => {
    const counts = new Map()
    for (const item of items) counts.set(itemLayerOf(item), (counts.get(itemLayerOf(item)) || 0) + 1)
    return counts
  }, [items])

  const bbox = useMemo(() => {
    if (board && board.bbox && Number(board.bbox.w) > 0 && Number(board.bbox.h) > 0) return board.bbox
    return bboxOfItems(items)
  }, [board, items])

  const containerRef = useRef(null)
  const handleHover = useCallback((px, py) => {
    setPointer(px === null || px === undefined ? null : { px, py })
  }, [])
  const canvas = usePanZoom({ containerRef, bbox, padding: 28, onHover: handleHover })

  const renderScale = Math.max(Math.round(canvas.view.scale * 1000) / 1000, 0.001)

  const visibleCopper = useMemo(() => {
    for (const layer of layerList) {
      const kind = layer.kind || kindOfLayerName(layer.name)
      if (kind === 'copper' && !hiddenLayers.has(layer.name)) return true
    }
    return false
  }, [layerList, hiddenLayers])

  const elements = useMemo(() => {
    const out = []
    const order = []
    for (let index = 0; index < items.length; index++) {
      const item = items[index]
      if (!item || typeof item !== 'object') continue
      if (item.t === 'via') {
        if (!visibleCopper) continue
      } else {
        const layer = itemLayerOf(item)
        if (layer && hiddenLayers.has(layer)) continue
      }
      order.push({ item, index })
    }
    order.sort((a, b) => itemPriority(a.item) - itemPriority(b.item) || a.index - b.index)
    for (const entry of order) {
      const node = renderPcbItem(entry.item, entry.index, { scale: renderScale, colorOf, highlightNet })
      if (node) out.push(node)
    }
    return out
  }, [items, hiddenLayers, visibleCopper, renderScale, highlightNet, colorOf])

  const footprintMarkers = useMemo(() => {
    if (!highlightRefs.length) return EMPTY
    const wanted = new Set(highlightRefs)
    const markers = []
    for (const footprint of footprints) {
      if (!footprint || !wanted.has(footprint.ref)) continue
      const radius = Math.max(2, 20 / renderScale)
      markers.push(
        <g key={'fp-' + footprint.ref}>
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
  }, [footprints, highlightRefs, renderScale])

  const toggleLayer = useCallback((name) => {
    setHiddenLayers((current) => {
      const next = new Set(current)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }, [])

  const showAllLayers = useCallback(() => setHiddenLayers(new Set()), [])
  const resetLayers = useCallback(() => setHiddenLayers(defaultHiddenLayers(layerList)), [layerKey])

  const cursorMm = pointer ? mmAt(canvas.view, pointer.px, pointer.py) : null
  const bar = niceScaleBar(canvas.view.scale)
  const boardWidth = Number(board && board.bbox && board.bbox.w) || 0
  const boardHeight = Number(board && board.bbox && board.bbox.h) || 0
  const hasBoard = Boolean(board && (board.bbox || items.length > 0))
  const viewBoxWidth = Math.max(canvas.size.width, 1)
  const viewBoxHeight = Math.max(canvas.size.height, 1)

  return (
    <div
      className={'fpcb-canvas' + (canvas.dragging ? ' is-dragging' : '')}
      ref={containerRef}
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
          {elements}
          {footprintMarkers}
        </g>
      </svg>

      <div className="fpcb-canvas-tools" role="group" aria-label="视图操作">
        <button type="button" className="fpcb-tool" title="适配（双击画布）" aria-label="适配画布" onClick={canvas.fit}>
          <Icon name="fit" size={15} />
        </button>
        <button type="button" className="fpcb-tool" title="放大" aria-label="放大" onClick={canvas.zoomIn}>
          <Icon name="zoom-in" size={15} />
        </button>
        <button type="button" className="fpcb-tool" title="缩小" aria-label="缩小" onClick={canvas.zoomOut}>
          <Icon name="zoom-out" size={15} />
        </button>
        <button type="button" className="fpcb-tool fpcb-tool--text" title="1:1 实际尺寸（96 dpi）" aria-label="1 比 1 实际尺寸" onClick={canvas.actualSize}>
          1:1
        </button>
        <button
          type="button"
          className={'fpcb-tool' + (legendOpen ? ' is-on' : '')}
          title="图层显隐"
          aria-label="图层显隐"
          aria-pressed={legendOpen}
          onClick={() => setLegendOpen((open) => !open)}
        >
          <Icon name="layers" size={15} />
        </button>
      </div>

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
              const checked = !hiddenLayers.has(name)
              return (
                <label key={name} className="fpcb-legend-item">
                  <input type="checkbox" checked={checked} onChange={() => toggleLayer(name)} />
                  <span className="fpcb-legend-swatch" style={{ background: layerColor(name, kind) }} />
                  <span className="fpcb-legend-name" title={name}>{name}</span>
                  <span className="fpcb-legend-count">{fmtNumber(layerCounts.get(name) || 0, 0)}</span>
                </label>
              )
            })}
            {layerList.length === 0 ? <span className="fpcb-legend-empty">没有图层信息</span> : null}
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
        <span className="fpcb-foot-item fpcb-mono" title="光标坐标">
          {cursorMm ? fmtNumber(cursorMm.x, 2) + ', ' + fmtNumber(cursorMm.y, 2) + ' mm' : '— , — mm'}
        </span>
        <span className="fpcb-foot-item">板框 {fmtNumber(boardWidth, 2)} × {fmtNumber(boardHeight, 2)} mm</span>
        <span className="fpcb-foot-item">缩放 {fmtNumber(zoomPercent(canvas.view.scale), 0)}%</span>
        <span className="fpcb-foot-item fpcb-foot-scale">
          <i style={{ width: Math.max(12, Math.round(bar.px)) + 'px' }} />
          <em>{bar.mm >= 1 ? fmtNumber(bar.mm, 0) : fmtNumber(bar.mm, 2)} mm</em>
        </span>
        <span className="fpcb-foot-item">图元 {fmtNumber(items.length, 0)}</span>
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
  )
}

export default PcbCanvas
