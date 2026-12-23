/**
 * 2D 刀模视图：把 .pack 里的 flat.paths/labels/dims 渲染为交互 SVG。
 *
 * 不直接注入宿主生成的 SVG 字符串，避免外部文件携带脚本；这里只根据结构化数值
 * 生成 React 元素。支持刀线/压痕/出血/尺寸/文字图层开关与缩放。
 */
import React, { useMemo, useState } from 'react'
import { Icon } from './icons.jsx'
import { formatMm, kindLabel } from './decode.js'

const LAYER_COLORS = {
  bleed: 'var(--ink-4)', seal: 'var(--warning-strong)', safe: 'var(--success)', crease: 'var(--accent)',
  glue: 'var(--warning-strong)', perf: 'var(--ink-2)', zipper: 'var(--file-code)', notch: 'var(--file-image)',
  cut: 'var(--destructive)', kiss: 'var(--file-code)', other: 'var(--ink-3)',
}

function pointsOf(points) {
  if (!Array.isArray(points)) return []
  return points.filter((point) => Array.isArray(point) && point.length >= 2 && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1]))).map((point) => [Number(point[0]), Number(point[1])])
}

export function DrawingPath({ path, d }) {
  return <path className={'is-' + path.kind} stroke={LAYER_COLORS[path.kind]} d={d}>
    {path.label ? <title>{path.label}</title> : null}
  </path>
}

export function Drawing2D({ flat, spec }) {
  const [zoom, setZoom] = useState(1)
  const [layers, setLayers] = useState({})
  const flexible = spec.family === 'flexible'
  const flatPrint = spec.family === 'label' || spec.family === 'commercial'
  const processLayers = useMemo(() => (flat && Array.isArray(flat.processLayers) ? flat.processLayers : []), [flat])
  const paths = useMemo(() => (flat && Array.isArray(flat.paths) ? flat.paths : []).filter((path) => pointsOf(path.points).length >= 2), [flat])
  const bounds = useMemo(() => {
    const values = []
    for (const path of paths) for (const point of pointsOf(path.points)) values.push(point)
    for (const layer of processLayers) for (const path of layer.paths || []) for (const point of pointsOf(path.points)) values.push(point)
    for (const label of (flat && flat.labels) || []) values.push([Number(label.x) || 0, Number(label.y) || 0])
    for (const dim of flat?.dims || []) {
      values.push([dim.x1, dim.y1], [dim.x2, dim.y2])
      values.push(dim.orientation === 'v' ? [dim.x1 + dim.offset, dim.y1] : [dim.x1, dim.y1 - dim.offset])
    }
    if (values.length === 0) return { minX: 0, minY: 0, maxX: 100, maxY: 100 }
    const result = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
    for (const [x, y] of values) {
      result.minX = Math.min(result.minX, x)
      result.minY = Math.min(result.minY, y)
      result.maxX = Math.max(result.maxX, x)
      result.maxY = Math.max(result.maxY, y)
    }
    return result
  }, [paths, flat, processLayers])
  if (!flat || paths.length === 0) {
    return (
      <div className="fpack-empty">
        <div className="fpack-empty-icon"><Icon name="sheet" size={18} /></div>
        <div className="fpack-empty-title">没有刀模展开数据</div>
        <div className="fpack-empty-desc">方案 box.flat.paths 为空。请用 pack_2d_export 重新生成图纸数据，或在 3D 页签查看折合结构。</div>
      </div>
    )
  }
  const pad = Math.max(6, Math.min(20, Math.max(flat.widthMm, flat.heightMm) * 0.04))
  const width = bounds.maxX - bounds.minX + pad * 2
  const height = bounds.maxY - bounds.minY + pad * 2
  const fx = (x) => pad + (x - bounds.minX)
  const fy = (y) => pad + (bounds.maxY - y)
  const toPath = (points, close = false) => points.map((point, index) => (index === 0 ? 'M' : 'L') + fx(point[0]).toFixed(2) + ' ' + fy(point[1]).toFixed(2)).join(' ') + (close ? ' Z' : '')
  const isClosed = (points) => points.length > 2 && Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 0.05
  const cutCount = paths.filter((path) => path.kind === 'cut').length
  const creaseCount = paths.filter((path) => path.kind === 'crease').length
  const extraLayers = processLayers.map((layer) => ({ id: 'process:' + layer.id, label: layer.name, color: layer.color, layer }))
  const pathLayers = Object.keys(LAYER_COLORS).filter((id) => paths.some((path) => path.kind === id))
    .map((id) => ({ id, label: flexible && id === 'crease' ? '折线' : kindLabel(id), color: LAYER_COLORS[id] }))
  const layerItems = [...pathLayers, ...extraLayers]
  if (flat.dims.length) layerItems.push({ id: 'dim', label: '尺寸', color: 'var(--ink-3)' })
  if (flat.labels.length) layerItems.push({ id: 'label', label: '标注', color: 'var(--ink)' })
  const isOn = (id) => layers[id] !== false

  return (
    <div className="fpack-drawing">
      <div className="fpack-drawing-bar">
        <div className="fpack-drawing-title">
          <Icon name="ruler" size={14} />
          <span>{flexible ? '制袋展开图' : flatPrint ? '印品裁切图' : '刀模展开图'}</span>
          <span className="fpack-muted">{flat.widthMm} × {flat.heightMm} mm · 1:1 mm</span>
        </div>
        <div className="fpack-chips is-wrap">
          {layerItems.map((item) => (
            <button key={item.id} type="button" className={'fpack-chip' + (isOn(item.id) ? ' is-on' : '')} onClick={() => setLayers((current) => ({ ...current, [item.id]: !isOn(item.id) }))} aria-pressed={isOn(item.id)}>
              <span className="fpack-chip-dot" style={{ background: item.color }} />{item.label}
            </button>
          ))}
        </div>
        <div className="fpack-zoom">
          <button type="button" className="fpack-icon-btn" onClick={() => setZoom((value) => Math.max(0.6, value / 1.25))} aria-label="缩小" title="缩小"><Icon name="zoomOut" /></button>
          <span className="fpack-zoom-value">{Math.round(zoom * 100)}%</span>
          <button type="button" className="fpack-icon-btn" onClick={() => setZoom((value) => Math.min(8, value * 1.25))} aria-label="放大" title="放大"><Icon name="zoomIn" /></button>
          <button type="button" className="fpack-btn is-sm" onClick={() => setZoom(1)}>适配</button>
        </div>
      </div>
      <div className="fpack-drawing-body">
        <div className="fpack-drawing-scroll scroll-thin">
          <div className="fpack-drawing-canvas" style={{ width: Math.round(zoom * 100) + '%' }}>
            <svg className="fpack-svg" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label={'刀模展开图 ' + flat.widthMm + '×' + flat.heightMm + ' 毫米'}>
              <rect x="0" y="0" width={width} height={height} fill="transparent" />
              {pathLayers.map(({ id }) => isOn(id) && paths.filter((path) => path.kind === id).map((path, index) =>
                <DrawingPath key={id + index} path={path} d={toPath(path.points, path.closed || isClosed(path.points))} />
              ))}
              {extraLayers.map((item) => isOn(item.id) ? (item.layer.paths || []).map((path, index) => {
                const pts = pointsOf(path.points)
                if (pts.length < 2) return null
                return <path key={item.id + '-' + index} d={toPath(pts, path.closed || isClosed(pts))} fill={path.filled ? item.color : 'none'} fillOpacity={path.filled ? 0.22 : 0} stroke={item.color} strokeWidth={0.55} />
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
                      <text x={x + 1.5} y={(y1 + y2) / 2} textAnchor="middle" transform={'rotate(-90 ' + (x + 1.5) + ' ' + ((y1 + y2) / 2) + ')'}>{dim.text}</text>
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
            <div><span>刀线路径</span><b>{cutCount}</b></div>
            {spec.family === 'label' && <div><span>半穿路径</span><b>{paths.filter((path) => path.kind === 'kiss').length}</b></div>}
            <div><span>{flexible ? '折线路径' : '压痕路径'}</span><b>{creaseCount}</b></div>
            {flexible ? <div><span>热封路径</span><b>{paths.filter((path) => path.kind === 'seal').length}</b></div> : null}
            <div><span>面板</span><b>{flat.metrics && flat.metrics.panelCount ? flat.metrics.panelCount : '—'}</b></div>
            <div><span>材料面积</span><b>{flat.metrics && flat.metrics.boardAreaMm2 ? (flat.metrics.boardAreaMm2 / 100).toFixed(1) + ' cm²' : '—'}</b></div>
            <div><span>出血</span><b>{spec && spec.bleedMm ? spec.bleedMm + ' mm' : '—'}</b></div>
          </div>
          <div className="fpack-note">
            <Icon name="info" size={13} />
            <span>{flexible ? '制袋前请复核走料方向、热封宽度与套准，试封后检查袋体密封性。' : flatPrint ? '请按实物尺寸核对裁切、出血与图文安全区。' : '刀模桥位、弹片、清废与糊盒机参数需刀模厂复核。'}</span>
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
