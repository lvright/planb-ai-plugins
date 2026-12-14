/**
 * 2D 刀模视图：把 .pack 里的 flat.paths/labels/dims 渲染为交互 SVG。
 *
 * 不直接注入宿主生成的 SVG 字符串，避免外部文件携带脚本；这里只根据结构化数值
 * 生成 React 元素。支持刀线/压痕/出血/尺寸/文字图层开关与缩放。
 */
import React, { useMemo, useState } from 'react'
import { Icon } from './icons.jsx'
import { formatMm, kindLabel } from './decode.js'

const LAYER_ITEMS = [
  { id: 'cut', label: '刀线', color: '#c0392b' },
  { id: 'crease', label: '压痕', color: '#2f6fed' },
  { id: 'bleed', label: '出血', color: '#9aa7b8' },
  { id: 'dim', label: '尺寸', color: '#5f6f82' },
  { id: 'label', label: '标注', color: '#0b1526' },
]

function pointsOf(points) {
  if (!Array.isArray(points)) return []
  return points.filter((point) => Array.isArray(point) && point.length >= 2 && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1]))).map((point) => [Number(point[0]), Number(point[1])])
}

function pathClass(kind) {
  if (kind === 'crease') return 'is-crease'
  if (kind === 'bleed') return 'is-bleed'
  if (kind === 'perf') return 'is-perf'
  if (kind === 'glue') return 'is-glue'
  return 'is-cut'
}

export function Drawing2D({ flat, spec }) {
  const [zoom, setZoom] = useState(1)
  const [layers, setLayers] = useState({ cut: true, crease: true, bleed: true, dim: true, label: true })
  const processLayers = useMemo(() => (flat && Array.isArray(flat.processLayers) ? flat.processLayers : []), [flat])
  const paths = useMemo(() => (flat && Array.isArray(flat.paths) ? flat.paths : []).filter((path) => pointsOf(path.points).length >= 2), [flat])
  const bounds = useMemo(() => {
    const values = []
    for (const path of paths) for (const point of pointsOf(path.points)) values.push(point)
    for (const layer of processLayers) for (const path of layer.paths || []) for (const point of pointsOf(path.points)) values.push(point)
    for (const label of (flat && flat.labels) || []) values.push([Number(label.x) || 0, Number(label.y) || 0])
    for (const dim of (flat && flat.dims) || []) values.push([Number(dim.x1) || 0, Number(dim.y1) || 0], [Number(dim.x2) || 0, Number(dim.y2) || 0])
    if (values.length === 0) return { minX: 0, minY: 0, maxX: 100, maxY: 100 }
    return {
      minX: Math.min(...values.map((point) => point[0])),
      minY: Math.min(...values.map((point) => point[1])),
      maxX: Math.max(...values.map((point) => point[0])),
      maxY: Math.max(...values.map((point) => point[1])),
    }
  }, [paths, flat])
  if (!flat || paths.length === 0) {
    return (
      <div className="fpack-empty">
        <div className="fpack-empty-icon"><Icon name="sheet" size={18} /></div>
        <div className="fpack-empty-title">没有刀模展开数据</div>
        <div className="fpack-empty-desc">方案 box.flat.paths 为空。请用 pack_2d_export 重新生成图纸数据，或在 3D 页签查看折合结构。</div>
      </div>
    )
  }
  const pad = 28
  const width = bounds.maxX - bounds.minX + pad * 2
  const height = bounds.maxY - bounds.minY + pad * 2
  const fx = (x) => pad + (x - bounds.minX)
  const fy = (y) => pad + (bounds.maxY - y)
  const toPath = (points, close = false) => points.map((point, index) => (index === 0 ? 'M' : 'L') + fx(point[0]).toFixed(2) + ' ' + fy(point[1]).toFixed(2)).join(' ') + (close ? ' Z' : '')
  const isClosed = (points) => points.length > 2 && Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 0.05
  const cutCount = paths.filter((path) => path.kind === 'cut').length
  const creaseCount = paths.filter((path) => path.kind === 'crease').length
  const extraLayers = processLayers.map((layer) => ({ id: 'process:' + layer.id, label: layer.name, color: layer.color, layer }))
  const layerItems = [...LAYER_ITEMS, ...extraLayers]
  const isOn = (id) => layers[id] !== false

  return (
    <div className="fpack-drawing">
      <div className="fpack-drawing-bar">
        <div className="fpack-drawing-title">
          <Icon name="ruler" size={14} />
          <span>刀模展开图</span>
          <span className="fpack-muted">{flat.widthMm} × {flat.heightMm} mm · 1:1 mm</span>
        </div>
        <div className="fpack-chips">
          {layerItems.map((item) => (
            <button key={item.id} type="button" className={'fpack-chip' + (isOn(item.id) ? ' is-on' : '')} onClick={() => setLayers((current) => ({ ...current, [item.id]: !isOn(item.id) }))} aria-pressed={isOn(item.id)}>
              <span className="fpack-chip-dot" style={{ background: item.color }} />{item.label}
            </button>
          ))}
        </div>
        <div className="fpack-zoom">
          <button type="button" className="fpack-icon-btn" onClick={() => setZoom((value) => Math.max(0.6, value - 0.15))} aria-label="缩小"><Icon name="zoomOut" /></button>
          <span className="fpack-zoom-value">{Math.round(zoom * 100)}%</span>
          <button type="button" className="fpack-icon-btn" onClick={() => setZoom((value) => Math.min(2.4, value + 0.15))} aria-label="放大"><Icon name="zoomIn" /></button>
          <button type="button" className="fpack-btn is-sm" onClick={() => setZoom(1)}>适配</button>
        </div>
      </div>
      <div className="fpack-drawing-body">
        <div className="fpack-drawing-scroll scroll-thin">
          <div className="fpack-drawing-canvas" style={{ width: Math.round(zoom * 100) + '%' }}>
            <svg className="fpack-svg" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label={'刀模展开图 ' + flat.widthMm + '×' + flat.heightMm + ' 毫米'}>
              <rect x="0" y="0" width={width} height={height} fill="transparent" />
              {isOn('bleed') ? paths.filter((path) => path.kind === 'bleed').map((path, index) => <path key={'b' + index} className="is-bleed" d={toPath(pointsOf(path.points), true)} />) : null}
              {isOn('crease') ? paths.filter((path) => path.kind === 'crease').map((path, index) => <path key={'c' + index} className="is-crease" d={toPath(pointsOf(path.points))} />) : null}
              {isOn('cut') ? paths.filter((path) => path.kind === 'cut' || path.kind === 'perf' || path.kind === 'glue').map((path, index) => <path key={'k' + index} className={'is-cut ' + (path.kind !== 'cut' ? pathClass(path.kind) : '')} d={toPath(pointsOf(path.points), isClosed(pointsOf(path.points)))} />) : null}
              {extraLayers.map((item) => isOn(item.id) ? (item.layer.paths || []).map((path, index) => {
                const pts = pointsOf(path.points)
                if (pts.length < 2) return null
                return <path key={item.id + '-' + index} d={toPath(pts, isClosed(pts))} fill={path.filled ? item.color : 'none'} fillOpacity={path.filled ? 0.22 : 0} stroke={item.color} strokeWidth={0.55} />
              }) : null)}
              {isOn('label') ? ((flat.labels || []).map((label, index) => (
                <text key={'l' + index} className="fpack-svg-label" x={fx(Number(label.x) || 0)} y={fy(Number(label.y) || 0)} textAnchor={label.anchor || 'middle'} fontSize={Number(label.size) || 3}>{label.text}</text>
              ))) : null}
              {isOn('dim') ? ((flat.dims || []).map((dim, index) => {
                const x1 = fx(Number(dim.x1) || 0)
                const y1 = fy(Number(dim.y1) || 0)
                const x2 = fx(Number(dim.x2) || 0)
                const y2 = fy(Number(dim.y2) || 0)
                const offset = Number(dim.offset) || 0
                if (dim.orientation === 'v') {
                  const x = x1 + offset
                  return (
                    <g key={'d' + index} className="fpack-svg-dim">
                      <path d={'M' + x + ' ' + y1 + 'L' + x + ' ' + y2} />
                      <path d={'M' + x1 + ' ' + y1 + 'L' + x + ' ' + y1} />
                      <path d={'M' + x2 + ' ' + y2 + 'L' + x + ' ' + y2} />
                      <text x={x + 1.5} y={(y1 + y2) / 2} transform={'rotate(-90 ' + (x + 1.5) + ' ' + ((y1 + y2) / 2) + ')'}>{dim.text}</text>
                    </g>
                  )
                }
                const y = y1 + offset
                return (
                  <g key={'d' + index} className="fpack-svg-dim">
                    <path d={'M' + x1 + ' ' + y + 'L' + x2 + ' ' + y} />
                    <path d={'M' + x1 + ' ' + y1 + 'L' + x1 + ' ' + y} />
                    <path d={'M' + x2 + ' ' + y2 + 'L' + x2 + ' ' + y} />
                    <text x={(x1 + x2) / 2} y={y - 1.2} textAnchor="middle">{dim.text}</text>
                  </g>
                )
              })) : null}
            </svg>
          </div>
        </div>
        <aside className="fpack-drawing-side">
          <div className="fpack-side-title">刀模数据</div>
          <div className="fpack-kv">
            <div><span>展开尺寸</span><b>{formatMm(flat.widthMm)} × {formatMm(flat.heightMm)}</b></div>
            <div><span>刀线段</span><b>{cutCount}</b></div>
            <div><span>压痕段</span><b>{creaseCount}</b></div>
            <div><span>面板</span><b>{flat.metrics && flat.metrics.panelCount ? flat.metrics.panelCount : '—'}</b></div>
            <div><span>纸板面积</span><b>{flat.metrics && flat.metrics.boardAreaMm2 ? (flat.metrics.boardAreaMm2 / 100).toFixed(1) + ' cm²' : '—'}</b></div>
            <div><span>出血</span><b>{spec && spec.bleedMm ? spec.bleedMm + ' mm' : '—'}</b></div>
          </div>
          <div className="fpack-note">
            <Icon name="info" size={13} />
            <span>图为参数化工程示意；刀模桥位、弹片、清废与糊盒机参数需刀模厂复核。</span>
          </div>
          <div className="fpack-side-title">图层说明</div>
          <div className="fpack-legend">
            {layerItems.map((item) => (
              <div key={item.id}><span className="fpack-legend-line" style={{ background: item.color }} />{item.label}</div>
            ))}
          </div>
          <div className="fpack-side-title">面板名称</div>
          <div className="fpack-panel-list">
            {((flat.labels || []).slice(0, 12)).map((label, index) => <span key={index} className="fpack-tag">{label.text}</span>)}
          </div>
        </aside>
      </div>
    </div>
  )
}

export default Drawing2D
