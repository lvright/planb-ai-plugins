/**
 * 原理图画布：符号图形、引脚、连线、节点与标签都按毫米坐标绘制。
 *
 * 交互与 PCB 画布一致（滚轮缩放、拖拽平移、双击适配）；配色按图元语义而非图层可见性，
 * 符号填充与引脚线始终绘制，窄缩放下线宽有屏幕下限。
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import { Icon } from '../icons.jsx'
import { bboxOfItems, fmtNumber } from '../util.js'
import { arcPath, withAlpha } from './pcb.jsx'
import { fontSizeFor, mmAt, niceScaleBar, strokeWidthFor, usePanZoom, zoomPercent } from './viewport.js'

const EMPTY = []

export const SCH_COLORS = {
  wire: '#2f8f4e',
  pin: '#aa3333',
  fill: '#f2e6a8',
  outline: '#8a1f1f',
  label: '#2f6fed',
  junction: '#2f8f4e',
  text: '#d8d2c0',
  sheet: '#8a1f1f',
  bus: '#2f6fed',
  sheetPin: '#2f6fed',
  frame: '#8d8a80',
  titleBlock: '#d8d2c0'
}

export function schItemColor(item) {
  if (!item) return SCH_COLORS.outline
  if (item.t === 'pin') return SCH_COLORS.pin
  if (item.t === 'junction') return SCH_COLORS.junction
  if (item.t === 'label') return SCH_COLORS.label
  if (item.t === 'sheet') return SCH_COLORS.sheet
  if (item.t === 'text') return SCH_COLORS.text
  const layer = String(item.layer || '')
  if (layer === 'sch-wire') return SCH_COLORS.wire
  if (layer === 'sch-bus') return SCH_COLORS.bus
  if (layer === 'sch-bus-entry') return SCH_COLORS.bus
  if (layer === 'sch-pin') return SCH_COLORS.pin
  if (layer === 'sch-fill') return SCH_COLORS.outline
  return SCH_COLORS.outline
}

function itemPriority(item) {
  if (!item) return 40
  if (item.t === 'sheet') return 5
  if (item.layer === 'sch-fill' || item.fill === true) return 10
  if (item.t === 'line' || item.t === 'rect' || item.t === 'circle' || item.t === 'arc' || item.t === 'poly') {
    return item.layer === 'sch-wire' || item.layer === 'sch-bus' || item.layer === 'sch-bus-entry' ? 30 : 20
  }
  if (item.t === 'pin') return 40
  if (item.t === 'junction') return 50
  if (item.t === 'label') return 60
  if (item.t === 'text') return 70
  return 25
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

function textAnchorOfDirection(ux) {
  if (ux > 0.35) return 'start'
  if (ux < -0.35) return 'end'
  return 'middle'
}

function renderPin(item, index, scale) {
  const x = Number(item.x)
  const y = Number(item.y)
  const x2 = Number(item.x2)
  const y2 = Number(item.y2)
  if (![x, y, x2, y2].every((value) => Number.isFinite(value))) return null
  const width = strokeWidthFor(item.width || 0.15, scale, 0.6, 2.4)
  const dx = x2 - x
  const dy = y2 - y
  const length = Math.hypot(dx, dy) || 1
  const ux = dx / length
  const uy = dy / length
  const nx = -uy
  const ny = ux
  const numberSize = fontSizeFor(0.85, scale, 5, 12)
  const nameSize = fontSizeFor(1.05, scale, 5.5, 14)
  const number = item.number === undefined || item.number === null ? '' : String(item.number)
  const name = item.name === undefined || item.name === null ? '' : String(item.name)
  return (
    <g key={'pin' + index}>
      <line x1={x} y1={y} x2={x2} y2={y2} stroke={SCH_COLORS.pin} strokeWidth={width} strokeLinecap="round" />
      {number ? (
        <text
          x={x + dx * 0.5 + nx * 0.62}
          y={y + dy * 0.5 + ny * 0.62}
          fill={SCH_COLORS.pin}
          fontSize={numberSize}
          textAnchor="middle"
          dominantBaseline="central"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {number}
        </text>
      ) : null}
      {name ? (
        <text
          x={x2 + ux * 0.72}
          y={y2 + uy * 0.72}
          fill={SCH_COLORS.pin}
          fontSize={nameSize}
          textAnchor={textAnchorOfDirection(ux)}
          dominantBaseline="central"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {name}
        </text>
      ) : null}
    </g>
  )
}

function renderSheetPin(pin, index, scale) {
  const x = Number(pin && pin.x)
  const y = Number(pin && pin.y)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  const angle = ((Number(pin.angle) || 0) % 360 + 360) % 360
  let anchor = 'middle'
  let tx = x
  let ty = y - 0.85
  if (angle === 0) { anchor = 'end'; tx = x - 0.7; ty = y }
  else if (angle === 180) { anchor = 'start'; tx = x + 0.7; ty = y }
  else if (angle === 90) { ty = y + 1.25 }
  return (
    <g key={'sheetpin' + index}>
      <rect x={x - 0.4} y={y - 0.4} width={0.8} height={0.8} fill={SCH_COLORS.sheetPin} fillOpacity="0.85" rx="0.12" />
      <text
        x={tx}
        y={ty}
        fill={SCH_COLORS.sheetPin}
        fontSize={fontSizeFor(0.95, scale, 5, 11)}
        textAnchor={anchor}
        dominantBaseline="central"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {String(pin.name || '')}
      </text>
    </g>
  )
}

export function renderSchItem(item, index, context) {
  if (!item || typeof item !== 'object') return null
  const scale = context.scale
  const key = 's' + index
  const stroke = schItemColor(item)
  const width = strokeWidthFor(item.width || 0.15, scale, 0.6, 2.4)

  if (item.t === 'pin') return renderPin(item, index, scale)

  if (item.t === 'junction') {
    const radius = Math.max(0.36, 2.8 / scale)
    return (
      <circle
        key={key}
        cx={Number(item.x)}
        cy={Number(item.y)}
        r={radius}
        fill={SCH_COLORS.junction}
        stroke={SCH_COLORS.junction}
        strokeWidth={strokeWidthFor(0.08, scale)}
      />
    )
  }

  if (item.t === 'label') {
    const size = fontSizeFor(item.height || 1.15, scale, 5.5, 14)
    const angle = Number(item.angle) || 0
    const kind = String(item.kind || 'local')
    const textValue = String(item.text === undefined || item.text === null ? '' : item.text)
    // 网络标签画成带底色的胶囊：原理图靠同名标签连接，文字压在走线/引脚名上时完全看不清。
    const charWidth = size * 0.62
    const boxWidth = Math.max(size * 1.4, textValue.length * charWidth + size * 0.7)
    const boxHeight = size * 1.45
    // 同一坐标可能叠着电源符号标签与网络标签，按类型错开半行。
    const offsetY = kind === 'global' ? -boxHeight * 0.55 : kind === 'hier' ? boxHeight * 0.55 : 0
    const end = angle === 180 || angle === 90
    const boxX = end ? Number(item.x) - boxWidth : Number(item.x)
    const boxY = Number(item.y) + offsetY - boxHeight / 2
    return (
      <g key={key} transform={angle ? 'rotate(' + angle + ' ' + Number(item.x) + ' ' + Number(item.y) + ')' : undefined}>
        <rect
          x={boxX}
          y={boxY}
          width={boxWidth}
          height={boxHeight}
          rx={boxHeight / 2}
          fill="var(--surface)"
          fillOpacity="0.92"
          stroke={SCH_COLORS.label}
          strokeOpacity="0.45"
          strokeWidth={strokeWidthFor(0.06, scale)}
        />
        <text
          x={end ? Number(item.x) - size * 0.35 : Number(item.x) + size * 0.35}
          y={Number(item.y) + offsetY}
          fill={SCH_COLORS.label}
          fontSize={size}
          textAnchor={end ? 'end' : 'start'}
          dominantBaseline="central"
          style={{ fontFamily: 'var(--font-sans)', fontWeight: kind === 'global' ? 600 : 400 }}
        >
          {textValue}
        </text>
      </g>
    )
  }

  if (item.t === 'sheet') {
    const x = Number(item.x)
    const y = Number(item.y)
    const w = Math.abs(Number(item.w) || 0)
    const h = Math.abs(Number(item.h) || 0)
    return (
      <g key={key}>
        <rect x={x} y={y} width={w} height={h} fill="none" stroke={SCH_COLORS.sheet} strokeWidth={width} strokeDasharray={strokeWidthFor(1.4, scale) + ' ' + strokeWidthFor(0.9, scale)} />
        {item.name ? (
          <text
            x={x + strokeWidthFor(0.4, scale)}
            y={y + fontSizeFor(1.2, scale)}
            fill={SCH_COLORS.label}
            fontSize={fontSizeFor(1.2, scale, 5.5, 14)}
            dominantBaseline="central"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {String(item.name)}
          </text>
        ) : null}
        {(Array.isArray(item.pins) ? item.pins : EMPTY).map((pin, pinIndex) => renderSheetPin(pin, pinIndex, scale))}
      </g>
    )
  }

  if (item.t === 'text') {
    const angle = Number(item.angle) || 0
    return (
      <text
        key={key}
        x={Number(item.x)}
        y={Number(item.y)}
        fill={SCH_COLORS.text}
        fontSize={fontSizeFor(item.height || 1.2, scale, 5.5, 16)}
        textAnchor="middle"
        dominantBaseline="central"
        transform={angle ? 'rotate(' + angle + ' ' + Number(item.x) + ' ' + Number(item.y) + ')' : undefined}
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {String(item.text === undefined || item.text === null ? '' : item.text)}
      </text>
    )
  }

  const fillColor = item.layer === 'sch-fill' || item.fill
    ? withAlpha(SCH_COLORS.fill, 0.5)
    : 'none'

  if (item.t === 'line') {
    return (
      <line
        key={key}
        x1={Number(item.x1)}
        y1={Number(item.y1)}
        x2={Number(item.x2)}
        y2={Number(item.y2)}
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
      />
    )
  }

  if (item.t === 'rect') {
    return (
      <rect
        key={key}
        x={Number(item.x)}
        y={Number(item.y)}
        width={Math.abs(Number(item.w) || 0)}
        height={Math.abs(Number(item.h) || 0)}
        rx={Number(item.rx) || 0}
        fill={fillColor}
        stroke={stroke}
        strokeWidth={width}
      />
    )
  }

  if (item.t === 'circle') {
    return (
      <circle
        key={key}
        cx={Number(item.cx ?? item.x)}
        cy={Number(item.cy ?? item.y)}
        r={Math.abs(Number(item.r) || 0)}
        fill={fillColor}
        stroke={stroke}
        strokeWidth={width}
      />
    )
  }

  if (item.t === 'arc') {
    return <path key={key} d={arcPath(item)} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" />
  }

  if (item.t === 'poly') {
    const points = normalizePoints(item.points)
    if (!points) return null
    if (item.fill) {
      return <polygon key={key} points={points} fill={fillColor} stroke={stroke} strokeWidth={width} strokeLinejoin="round" />
    }
    return <polyline key={key} points={points} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  }

  return null
}

function categoryLegend() {
  return [
    { label: '连线', color: SCH_COLORS.wire },
    { label: '引脚', color: SCH_COLORS.pin },
    { label: '符号', color: SCH_COLORS.outline },
    { label: '填充', color: SCH_COLORS.fill },
    { label: '标签', color: SCH_COLORS.label },
    { label: '节点', color: SCH_COLORS.junction }
  ]
}

function clipText(value, max) {
  const text = String(value || '')
  return text.length > max ? text.slice(0, max - 1) + '…' : text
}

function renderSchematicFrame(schematic, scale) {
  if (!schematic || !schematic.pageFrame || !schematic.paper || !schematic.titleBlock) return null
  const pageW = Number(schematic.paper.widthMm) || 0
  const pageH = Number(schematic.paper.heightMm) || 0
  if (!(pageW > 0) || !(pageH > 0)) return null
  const outer = 5
  const inner = 7
  const columns = 8
  const rows = 4
  const border = (
    <g>
      <rect x={outer} y={outer} width={pageW - outer * 2} height={pageH - outer * 2} fill="none" stroke={SCH_COLORS.frame} strokeWidth={strokeWidthFor(0.25, scale, 0.5, 2)} />
      <rect x={inner} y={inner} width={pageW - inner * 2} height={pageH - inner * 2} fill="none" stroke={SCH_COLORS.frame} strokeWidth={strokeWidthFor(0.15, scale, 0.5, 1.5)} />
    </g>
  )
  const grid = []
  const labelSize = fontSizeFor(0.9, scale, 5, 10)
  for (let index = 1; index < columns; index++) {
    const x = outer + ((pageW - outer * 2) * index) / columns
    grid.push(<line key={'coltop' + index} x1={x} y1={outer} x2={x} y2={inner} stroke={SCH_COLORS.frame} strokeWidth={strokeWidthFor(0.15, scale, 0.4, 1.2)} />)
    grid.push(<line key={'colbot' + index} x1={x} y1={pageH - inner} x2={x} y2={pageH - outer} stroke={SCH_COLORS.frame} strokeWidth={strokeWidthFor(0.15, scale, 0.4, 1.2)} />)
  }
  for (let index = 1; index < rows; index++) {
    const y = outer + ((pageH - outer * 2) * index) / rows
    grid.push(<line key={'rowleft' + index} x1={outer} y1={y} x2={inner} y2={y} stroke={SCH_COLORS.frame} strokeWidth={strokeWidthFor(0.15, scale, 0.4, 1.2)} />)
    grid.push(<line key={'rowright' + index} x1={pageW - inner} y1={y} x2={pageW - outer} y2={y} stroke={SCH_COLORS.frame} strokeWidth={strokeWidthFor(0.15, scale, 0.4, 1.2)} />)
  }
  for (let index = 1; index <= columns; index++) {
    const x = outer + ((pageW - outer * 2) * (index - 0.5)) / columns
    grid.push(<text key={'numtop' + index} x={x} y={(outer + inner) / 2} fill={SCH_COLORS.frame} fontSize={labelSize} textAnchor="middle" dominantBaseline="central">{index}</text>)
    grid.push(<text key={'numbot' + index} x={x} y={pageH - (outer + inner) / 2} fill={SCH_COLORS.frame} fontSize={labelSize} textAnchor="middle" dominantBaseline="central">{index}</text>)
  }
  for (let index = 1; index <= rows; index++) {
    const y = outer + ((pageH - outer * 2) * (index - 0.5)) / rows
    const letter = String.fromCharCode(64 + index)
    grid.push(<text key={'letterleft' + index} x={(outer + inner) / 2} y={y} fill={SCH_COLORS.frame} fontSize={labelSize} textAnchor="middle" dominantBaseline="central">{letter}</text>)
    grid.push(<text key={'letterright' + index} x={pageW - (outer + inner) / 2} y={y} fill={SCH_COLORS.frame} fontSize={labelSize} textAnchor="middle" dominantBaseline="central">{letter}</text>)
  }

  const tb = schematic.titleBlock
  const tbW = Math.min(112, pageW * 0.42)
  const tbH = 30
  const tbX = pageW - inner - tbW
  const tbY = pageH - inner - tbH
  const label = fontSizeFor(0.78, scale, 4.5, 8)
  const value = fontSizeFor(1.4, scale, 5.5, 12)
  const titleSize = fontSizeFor(2.4, scale, 7, 16)
  const line = strokeWidthFor(0.16, scale, 0.5, 1.4)
  const topRow = tbY + 13
  const midRow = tbY + 22
  const split = tbX + tbW * 0.66
  return (
    <g aria-label="原理图图框与标题栏">
      {border}
      {grid}
      <g>
        <rect x={tbX} y={tbY} width={tbW} height={tbH} fill="var(--surface)" fillOpacity="0.94" stroke={SCH_COLORS.frame} strokeWidth={line} />
        <line x1={tbX} y1={topRow} x2={tbX + tbW} y2={topRow} stroke={SCH_COLORS.frame} strokeWidth={line} />
        <line x1={tbX} y1={midRow} x2={tbX + tbW} y2={midRow} stroke={SCH_COLORS.frame} strokeWidth={line} />
        <line x1={split} y1={topRow} x2={split} y2={tbY + tbH} stroke={SCH_COLORS.frame} strokeWidth={line} />
        <text x={tbX + 1.5} y={tbY + 2.2} fill={SCH_COLORS.frame} fontSize={label} dominantBaseline="central">TITLE</text>
        <text x={tbX + 1.5} y={tbY + 7.2} fill={SCH_COLORS.titleBlock} fontSize={titleSize} fontWeight="600" dominantBaseline="central">{clipText(tb.title || '未命名原理图', 30)}</text>
        <text x={tbX + 1.5} y={topRow + 2.2} fill={SCH_COLORS.frame} fontSize={label} dominantBaseline="central">DATE</text>
        <text x={tbX + 1.5} y={topRow + 6.4} fill={SCH_COLORS.titleBlock} fontSize={value} dominantBaseline="central">{clipText(tb.date || '-', 24)}</text>
        <text x={split + 1.5} y={topRow + 2.2} fill={SCH_COLORS.frame} fontSize={label} dominantBaseline="central">REV</text>
        <text x={split + 1.5} y={topRow + 6.4} fill={SCH_COLORS.titleBlock} fontSize={value} dominantBaseline="central">{clipText(tb.rev || '-', 16)}</text>
        <text x={tbX + 1.5} y={midRow + 2.2} fill={SCH_COLORS.frame} fontSize={label} dominantBaseline="central">COMPANY</text>
        <text x={tbX + 1.5} y={midRow + 6.2} fill={SCH_COLORS.titleBlock} fontSize={value} dominantBaseline="central">{clipText(tb.company || '-', 30)}</text>
        <text x={split + 1.5} y={midRow + 4.2} fill={SCH_COLORS.frame} fontSize={label} dominantBaseline="central">{clipText((tb.comments && tb.comments[0]) || 'KiCad', 20)}</text>
      </g>
    </g>
  )
}

export function SchCanvas(props) {
  const model = props && props.model ? props.model : null
  const schematic = model && model.schematic ? model.schematic : {}
  const items = Array.isArray(schematic.items) ? schematic.items : EMPTY
  const symbols = Array.isArray(schematic.symbols) ? schematic.symbols : EMPTY
  const containerRef = useRef(null)
  const [pointer, setPointer] = useState(null)

  const bbox = useMemo(() => {
    if (schematic.bbox && Number(schematic.bbox.w) > 0 && Number(schematic.bbox.h) > 0) return schematic.bbox
    return bboxOfItems(items)
  }, [schematic, items])

  const handleHover = useCallback((px, py) => {
    setPointer(px === null || px === undefined ? null : { px, py })
  }, [])
  const canvas = usePanZoom({ containerRef, bbox, padding: 30, onHover: handleHover })
  const renderScale = Math.max(Math.round(canvas.view.scale * 1000) / 1000, 0.001)

  const elements = useMemo(() => {
    const order = items.map((item, index) => ({ item, index }))
    order.sort((a, b) => itemPriority(a.item) - itemPriority(b.item) || a.index - b.index)
    const out = []
    for (const entry of order) {
      const node = renderSchItem(entry.item, entry.index, { scale: renderScale })
      if (node) out.push(node)
    }
    return out
  }, [items, renderScale])
  const schematicFrame = useMemo(() => renderSchematicFrame(schematic, renderScale), [schematic, renderScale])

  const cursorMm = pointer ? mmAt(canvas.view, pointer.px, pointer.py) : null
  const bar = niceScaleBar(canvas.view.scale)
  const sheetWidth = Number(schematic.bbox && schematic.bbox.w) || 0
  const sheetHeight = Number(schematic.bbox && schematic.bbox.h) || 0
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
        aria-label="原理图预览"
      >
        <g transform={'translate(' + canvas.view.tx + ' ' + canvas.view.ty + ') scale(' + canvas.view.scale + ')'}>
          {schematicFrame}
          {elements}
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
      </div>

      {items.length === 0 ? (
        <div className="fpcb-canvas-empty">
          <Icon name="schematic" size={26} />
          <strong>没有可渲染的原理图图元</strong>
          <span>{symbols.length > 0 ? '工程有符号数据，但解析结果没有图元。' : '该工程没有可解析的 .kicad_sch / .esch2，或原理图为空。'}</span>
        </div>
      ) : null}

      <div className="fpcb-canvas-foot">
        <span className="fpcb-foot-item fpcb-mono" title="光标坐标">
          {cursorMm ? fmtNumber(cursorMm.x, 2) + ', ' + fmtNumber(cursorMm.y, 2) + ' mm' : '— , — mm'}
        </span>
        <span className="fpcb-foot-item" title="原理图用同名网络标签连接（全局标签）">同名标签即相连</span>
        <span className="fpcb-foot-item">图纸 {fmtNumber(sheetWidth, 1)} × {fmtNumber(sheetHeight, 1)} mm</span>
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

export default SchCanvas
