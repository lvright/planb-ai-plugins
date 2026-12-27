import { Icon } from '../icons.jsx'
import { fmtNumber } from '../util.js'
import { HIGHLIGHT_COLOR } from './layer-style.js'
import { spansLayer } from './route.jsx'

const labels = { pad: '焊盘', via: '过孔', line: '走线', arc: '圆弧', zone: '铺铜' }
const mm = (n) => fmtNumber(n, 3)

export function describeItem(item) {
  if (item.t === 'pad' && item.plated === false) {
    return ['非金属化孔', item.ref, item.drill && (item.drillSlot ? '槽宽 ' : '孔径 ') + mm(item.drill) + ' mm'].filter(Boolean).join(' · ')
  }
  if (item.keepout) {
    const names = { tracks: '走线', vias: '过孔', pads: '焊盘', copperpour: '铺铜', footprints: '封装' }
    const blocked = Object.keys(names).filter((key) => item.keepout[key]).map((key) => names[key])
    return '禁布区 · ' + item.layer + (blocked.length ? ' · 禁止' + blocked.join('、') : ' · 无限制')
  }
  if (item.t === 'zone' && item.fill === false) return '未填充铜区 · ' + item.layer + ' · ' + (item.net || '无网络')
  const parts = [labels[item.t], item.ref && item.ref + (item.pin ? '.' + item.pin : ''), item.net || '无网络']
  if (item.layers?.length) parts.push(item.layers.join(' → '))
  else if (item.through || item.t === 'via') parts.push('贯通')
  else parts.push(item.layer)
  if (item.w && item.h) parts.push(mm(item.w) + ' × ' + mm(item.h) + ' mm')
  if (item.width) parts.push('宽 ' + mm(item.width) + ' mm')
  if (item.t === 'line') parts.push('长 ' + mm(Math.hypot(item.x1 - item.x2, item.y1 - item.y2)) + ' mm')
  if (item.size) parts.push('外径 ' + mm(item.size) + ' mm')
  if (item.drill) parts.push('孔径 ' + mm(item.drill) + ' mm')
  return parts.filter(Boolean).join(' · ')
}

// 贴近细间距焊盘时限制屏幕磁吸半径，优先命中所选层，避免背面同坐标端点截获操作。
export function snapAnchor(point, anchors, scale, layer, copper) {
  if (!point) return null
  let match = null
  let best = Infinity
  for (const item of anchors) {
    const dx = point.x - item.x
    const dy = point.y - item.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) > Math.max(item.w || 0, item.h || 0, item.size || 0, 0.4)) continue
    if (layer && !spansLayer(item, layer, copper)) continue
    const dist = Math.hypot(dx, dy)
    if (dist >= best) continue
    const radius = Math.min(0.4, 6 / scale)
    const angle = (item.angle || 0) * Math.PI / 180
    const x = Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle))
    const y = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle))
    const inside = item.t === 'via' ? dist <= item.size / 2
      : item.shape === 'circle' ? Math.hypot(x / item.w, y / item.h) <= 0.5
      : x <= item.w / 2 && y <= item.h / 2
    if (inside || dist <= radius) {
      best = dist
      match = item
    }
  }
  return match
}

export function BoardToolbar({ route, mode, changeMode, airwires, showWires, toggleWires, legendOpen, toggleLegend, canvas, singleLayer, netColorMode, toggleNetColor }) {
  const tools = [
    ['select', '选择', '选择焊盘、走线或过孔'],
    ['ruler', '测距', '两点测距，自动吸附焊盘与过孔中心'],
    ['route', '布线', '连接同网络的焊盘或过孔，空白处添加折点']
  ]
  return (
    <div className="fpcb-board-row fpcb-board-tools" role="group" aria-label="PCB 工具">
      {tools.map(([id, label, title]) => id === 'route' && !route.available && !route.blockReason ? null : (
        <button key={id} type="button" className="fpcb-board-tool" aria-label={label}
          disabled={id === 'route' && !route.available} title={id === 'route' && route.blockReason ? route.blockReason : title} aria-pressed={mode === id}
          onClick={() => changeMode(id)}>
          <Icon name={id} size={15} /><span>{label}</span>
        </button>
      ))}
      <i />
      <button type="button" className="fpcb-board-tool" title={singleLayer ? '多层视图可显示跨层飞线' : '未连通端点的飞线'} aria-label="飞线" disabled={Boolean(singleLayer)} aria-pressed={!singleLayer && showWires} onClick={toggleWires}>
        <Icon name="waypoints" size={15} />飞线 {airwires.length}
      </button>
      <button type="button" className="fpcb-board-tool" title="按网络给走线、焊盘、过孔和铺铜着色" aria-label="网络着色" aria-pressed={Boolean(netColorMode)} onClick={toggleNetColor}>
        <Icon name="tag" size={15} /><span>网络着色</span>
      </button>
      <button type="button" className="fpcb-board-tool" title="图层显隐" aria-label="图层显隐" aria-pressed={legendOpen} onClick={toggleLegend}>
        <Icon name="layers" size={15} /><span>图层</span>
      </button>
      <div className="fpcb-zoom-tools">
        <button type="button" className="fpcb-board-tool" title="适配画布" aria-label="适配画布" onClick={canvas.fit}><Icon name="fit" size={16} /></button>
        <button type="button" className="fpcb-board-tool" title="放大" aria-label="放大" onClick={canvas.zoomIn}><Icon name="zoom-in" size={15} /></button>
        <button type="button" className="fpcb-board-tool" title="缩小" aria-label="缩小" onClick={canvas.zoomOut}><Icon name="zoom-out" size={15} /></button>
        <button type="button" className="fpcb-board-tool" title="1:1 实际尺寸（96 dpi）" aria-label="1 比 1 实际尺寸" onClick={canvas.actualSize}>1:1</button>
      </div>
    </div>
  )
}

export function measureLabel(a, b) {
  if (!a || !b) return ''
  return '距离 ' + mm(Math.hypot(b.x - a.x, b.y - a.y)) + ' mm · ΔX ' + mm(b.x - a.x) + ' mm · ΔY ' + mm(b.y - a.y) + ' mm'
}

export function MeasureLine({ start, end, scale }) {
  if (!start || !end) return null
  return (
    <g pointerEvents="none" fill={HIGHLIGHT_COLOR} stroke={HIGHLIGHT_COLOR} strokeWidth={1.5 / scale}>
      <path d={'M' + start.x + ',' + start.y + ' H' + end.x + ' V' + end.y} opacity="0.65" strokeDasharray={4 / scale} fill="none" />
      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
      <circle cx={start.x} cy={start.y} r={3 / scale} />
      <circle cx={end.x} cy={end.y} r={3 / scale} />
    </g>
  )
}

export function TargetMarker({ point, scale, issue }) {
  if (!point) return null
  return (
    <g pointerEvents="none" transform={'translate(' + point.x + ' ' + point.y + ') scale(' + 1 / scale + ')'}
      stroke={issue ? 'var(--warning)' : HIGHLIGHT_COLOR} fill="none" strokeWidth="2">
      <circle r={issue ? 16 : 8} />
      {issue && <path d="M0 -23v14M0 23V9M-23 0h14M23 0H9" />}
    </g>
  )
}
