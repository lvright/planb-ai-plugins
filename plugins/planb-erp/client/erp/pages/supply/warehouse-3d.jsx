/**
 * 库区 3D 数字孪生视图：用等轴透视投影 SVG 绘制仓库地台、货架、货箱、库区标识与库位标签。
 *
 * 每个库位是一组真实货架：立柱、层板、横梁与按物料类别着色的托盘货箱；占用高度、
 * 超容警示、选中高亮、悬停明细与库区指标牌都由实时库存驱动；拖动旋转、按钮缩放与
 * 视角预设全部在本地完成，不依赖 3D 引擎。
 */
import { useMemo, useRef, useState } from 'react'
import { Button } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { qty } from '../../format.js'

const BAY_W = 74
const BAY_D = 52
const BAY_GAP = 12
const ZONE_PAD = 26
const ZONE_GAP = 56
const ROW_GAP = 86
const ROW_LIMIT = 620
const RACK_BASE = 6
const LEVELS = 3
const LEVEL_H = 23
const RACK_H = RACK_BASE + LEVELS * LEVEL_H + 6
const POST_W = 3.6
const VIEW_PRESETS = [
  { key: 'iso', label: '等轴视角', yaw: -0.58, tilt: 0.9 },
  { key: 'bird', label: '鸟瞰', yaw: -0.38, tilt: 1.2 },
  { key: 'front', label: '正视', yaw: 0, tilt: 0.46 },
]
const MATERIAL_COLORS = [
  { test: /(原料|原材料|板材|钢材|五金|电子|芯片|包材)/, color: '#3b82f6' },
  { test: /(半成品|部件|组件|模组)/, color: '#14b8a6' },
  { test: /(成品|整机|设备)/, color: '#22c55e' },
  { test: /(辅料|耗材|易耗|包装)/, color: '#f59e0b' },
  { test: /(不良|待检|退货)/, color: '#ef4444' },
]
const ZONE_COLORS = ['#2f6fed', '#1f7a55', '#d97706', '#7c3aed', '#0f766e', '#be185d']

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function hexToRgb(hex) {
  const value = String(hex || '').replace('#', '')
  const full = value.length === 3 ? value.split('').map((ch) => ch + ch).join('') : value
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 47, g: 111, b: 237 }
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) }
}

/** amount > 0 向白色提亮，< 0 向深色压暗，用于同一颜色的受光面 / 背光面。 */
function shade(hex, amount) {
  const rgb = hexToRgb(hex)
  const target = amount >= 0 ? 255 : 16
  const ratio = Math.min(1, Math.abs(amount))
  const mix = (channel) => Math.round(channel + (target - channel) * ratio)
  return 'rgb(' + mix(rgb.r) + ',' + mix(rgb.g) + ',' + mix(rgb.b) + ')'
}

function shortCode(code) {
  const parts = String(code || '').split('-')
  return parts.length >= 2 ? parts.slice(-2).join('-') : String(code || '—').slice(-6)
}

function materialColor(material, zoneColor) {
  const text = [material.category, material.name, material.code].filter(Boolean).join(' ')
  for (const item of MATERIAL_COLORS) {
    if (item.test.test(text)) return item.color
  }
  return zoneColor || '#64748b'
}

/** 按库位编码（前缀-行-列）或数量推导 3D 网格；编码解析失败时按近似方阵排布。 */
function gridOf(zone) {
  const locations = Array.isArray(zone.locations) ? zone.locations : []
  let maxRow = 0
  let maxCol = 0
  const parsed = []
  for (const location of locations) {
    const matched = /-(\d+)-(\d+)$/.exec(String(location.code || ''))
    if (matched) {
      const row = Number(matched[1])
      const col = Number(matched[2])
      if (row > 0 && col > 0) {
        maxRow = Math.max(maxRow, row)
        maxCol = Math.max(maxCol, col)
        parsed.push({ location, row: row - 1, col: col - 1 })
      }
    }
  }
  if (parsed.length === locations.length && parsed.length > 0) {
    return { cols: Math.max(1, maxCol), rows: Math.max(1, maxRow), cells: parsed }
  }
  const cols = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(Math.max(1, locations.length)))))
  return {
    cols,
    rows: Math.max(1, Math.ceil(locations.length / cols)),
    cells: locations.map((location, index) => ({ location, row: Math.floor(index / cols), col: index % cols })),
  }
}

/** 生成场景：库区落位、货架坐标、主通道位置与地台范围。 */
function buildScene(zones) {
  const placedZones = []
  const cells = []
  const aisles = []
  let cursorX = 0
  let cursorY = 0
  let rowDepth = 0
  let maxX = 0
  let maxY = 0
  let zoneIndex = 0
  for (const zone of zones) {
    const grid = gridOf(zone)
    const hasLocations = (zone.locations || []).length > 0
    const rackWidth = grid.cols * BAY_W + (grid.cols - 1) * BAY_GAP
    const rackDepth = grid.rows * BAY_D + (grid.rows - 1) * BAY_GAP
    const width = hasLocations ? rackWidth : 150
    const depth = hasLocations ? rackDepth : 88
    if (cursorX > 0 && cursorX + ZONE_PAD * 2 + width + 30 > ROW_LIMIT) {
      if (rowDepth > 0) aisles.push({ y: cursorY + rowDepth + ROW_GAP / 2, fromX: -30, toX: 0 })
      cursorX = 0
      cursorY += rowDepth + ZONE_GAP + ROW_GAP
      rowDepth = 0
    }
    const x = cursorX + ZONE_PAD
    const y = cursorY + ZONE_PAD
    const footprintWidth = width + ZONE_PAD * 2
    const footprintDepth = depth + ZONE_PAD * 2
    placedZones.push({ zone, x, y, width, depth, cols: grid.cols, rows: grid.rows, footprintWidth, footprintDepth, color: zone.color || ZONE_COLORS[zoneIndex % ZONE_COLORS.length] })
    for (const cell of grid.cells) {
      const location = cell.location
      cells.push({
        location,
        zone,
        x: x + cell.col * (BAY_W + BAY_GAP),
        y: y + cell.row * (BAY_D + BAY_GAP),
      })
    }
    cursorX += footprintWidth + ZONE_GAP
    rowDepth = Math.max(rowDepth, footprintDepth)
    maxX = Math.max(maxX, x + width + ZONE_PAD)
    maxY = Math.max(maxY, y + depth + ZONE_PAD)
    zoneIndex += 1
  }
  const floor = { minX: -34, minY: -34, maxX: maxX + 34, maxY: maxY + 34 }
  for (const aisle of aisles) aisle.toX = floor.maxX - 12
  return { zones: placedZones, cells, floor, aisles }
}

function makeProjector(yaw, tilt) {
  const cy = Math.cos(yaw)
  const sy = Math.sin(yaw)
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  return function project(x, y, z) {
    const rx = x * cy - y * sy
    const ry = x * sy + y * cy
    // 轻微透视：靠近视点的货架略大，避免纯等轴视图过于扁平
    const persp = clamp(1 + ry * 0.00048, 0.72, 1.32)
    return {
      x: rx * persp,
      y: (ry * ct - z * st) * persp,
      depth: ry,
    }
  }
}

function pointsOf(project, points) {
  return points.map(([x, y, z]) => {
    const p = project(x, y, z)
    return p.x.toFixed(2) + ',' + p.y.toFixed(2)
  }).join(' ')
}

/** 生成一个立方体 / 长方体的可见面并按深度从远到近排序。 */
function cuboidFaces(project, x, y, z, w, d, h, color, options = {}) {
  const opacity = options.opacity === undefined ? 1 : options.opacity
  const stroke = options.stroke || 'rgba(15,23,42,0.24)'
  const base = {
    top: [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]],
    front: [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]],
    back: [[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]],
    left: [[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]],
    right: [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]],
  }
  const colors = {
    top: options.topColor || shade(color, 0.42),
    front: options.frontColor || shade(color, 0.03),
    back: options.backColor || shade(color, -0.32),
    left: options.leftColor || shade(color, -0.18),
    right: options.rightColor || shade(color, -0.24),
  }
  const faces = Object.entries(base).map(([key, points]) => {
    const center = points.reduce((sum, point) => [sum[0] + point[0] / 4, sum[1] + point[1] / 4, sum[2] + point[2] / 4], [0, 0, 0])
    return { key, points, fill: colors[key], stroke, opacity, depth: project(center[0], center[1], center[2]).depth }
  })
  faces.sort((left, right) => left.depth - right.depth)
  return faces
}

function FaceList(props) {
  const { project, faces, strokeWidth = 0.8, selected = false } = props || {}
  return faces.map((face) => (
    <polygon key={face.key} points={pointsOf(project, face.points)} fill={face.fill}
      stroke={selected ? 'var(--accent)' : face.stroke} strokeWidth={selected ? 1.8 : strokeWidth}
      strokeLinejoin="round" opacity={face.opacity === undefined ? 1 : face.opacity} />
  ))
}

/** 为库位分配货箱层：多物料分层，单物料按容量占用决定占 1~3 层。 */
function cargoLevelsOf(location) {
  const materials = Array.isArray(location.materials) ? location.materials : []
  if (!materials.length) return []
  const capacity = Number(location.capacity_qty) || 0
  const used = Number(location.used_qty) || 0
  if (materials.length === 1) {
    const fill = capacity > 0 ? clamp(used / capacity, 0.08, 1.2) : 0.55
    const count = fill > 0.72 ? 3 : (fill > 0.36 ? 2 : 1)
    const perLevel = clamp(fill / count + 0.22, 0.38, 0.96)
    return Array.from({ length: count }, (_, index) => ({ level: index, material: materials[0], fill: perLevel }))
  }
  return materials.slice(0, LEVELS).map((material, index) => {
    const share = used > 0 ? Number(material.qty || 0) / used : 0.5
    return { level: index, material, fill: clamp(0.42 + share * 0.48, 0.42, 0.96) }
  })
}

function Rack(props) {
  const { project, cell, selected, hovered, onSelect, onHover, onLeave, zoneColor, compact } = props || {}
  const { location, x, y } = cell
  const over = Boolean(location.over_capacity)
  const inactive = location.status !== 'active'
  const zoneTone = zoneColor || '#2f6fed'
  const steel = '#94a3b8'
  const steelLight = '#cbd5e1'
  const frameColor = over ? '#dc2626' : (selected ? 'var(--accent)' : zoneTone)
  const postColor = selected ? 'var(--accent)' : (over ? '#b91c1c' : '#64748b')
  const beacons = over ? '#ef4444' : (location.empty ? '#cbd5e1' : (location.utilization >= 80 ? '#f59e0b' : '#22c55e'))
  const levels = cargoLevelsOf(location)
  const cargoByLevel = new Map(levels.map((item) => [item.level, item]))
  const cargoW = BAY_W * 0.7
  const cargoD = BAY_D * 0.6
  const cargoX = x + (BAY_W - cargoW) / 2
  const cargoY = y + (BAY_D - cargoD) / 2
  const faces = []
  const add = (result) => { for (const face of result) faces.push(face) }
  return (
    <g style={{ cursor: 'pointer', opacity: inactive ? 0.55 : 1 }}
      role="button" tabIndex={0}
      aria-label={'库位 ' + location.code + '，已用 ' + qty(location.used_qty) + '，容量 ' + (location.capacity_qty > 0 ? qty(location.capacity_qty) : '不限')}
      onClick={(event) => { event.stopPropagation(); if (onSelect) onSelect(location, cell.zone) }}
      onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && onSelect) { event.preventDefault(); onSelect(location, cell.zone) } }}
      onMouseEnter={(event) => { if (onHover) onHover(event, location, cell.zone) }}
      onMouseMove={(event) => { if (onHover) onHover(event, location, cell.zone) }}
      onMouseLeave={() => { if (onLeave) onLeave() }}
    >
      <title>{'库位 ' + location.code + ' · ' + cell.zone.name + '\n已用 ' + qty(location.used_qty) + ' / 容量 ' + (location.capacity_qty > 0 ? qty(location.capacity_qty) : '不限') + '\n物料：' + ((location.materials || []).map((item) => item.code + ' ' + qty(item.qty)).join('、') || '空闲库位')}</title>
      {selected ? (
        <polygon points={pointsOf(project, [[x - 7, y - 7, 0.6], [x + BAY_W + 7, y - 7, 0.6], [x + BAY_W + 7, y + BAY_D + 7, 0.6], [x - 7, y + BAY_D + 7, 0.6]])}
          fill="color-mix(in srgb, var(--accent) 16%, transparent)" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="5 3" />
      ) : null}
      {/* 后侧立柱 */}
      {[0, 1].map((side) => (
        <FaceList key={'post-back-' + side} project={project}
          faces={cuboidFaces(project, x + side * (BAY_W - POST_W), y, 0, POST_W, POST_W, RACK_H, postColor, { topColor: selected ? 'var(--accent)' : steelLight, frontColor: shade(postColor, -0.05), backColor: shade(postColor, -0.35), stroke: 'rgba(15,23,42,0.3)' })} />
      ))}
      {/* 背侧 / 侧向交叉拉杆：增加货架框架的工业结构细节；库位很多时自动省略以保证拖拽流畅 */}
      {compact ? null : <g style={{ pointerEvents: 'none' }} opacity={selected ? 0.9 : 0.55}>
        {[
          [[x + 5, y + 1.6, 9], [x + BAY_W - 5, y + 1.6, RACK_H - 8]],
          [[x + BAY_W - 5, y + 1.6, 9], [x + 5, y + 1.6, RACK_H - 8]],
          [[x + 1.6, y + 5, 9], [x + 1.6, y + BAY_D - 5, RACK_H - 8]],
          [[x + 1.6, y + BAY_D - 5, 9], [x + 1.6, y + 5, RACK_H - 8]],
        ].map((points, index) => {
          const a = project(points[0][0], points[0][1], points[0][2])
          const b = project(points[1][0], points[1][1], points[1][2])
          return <line key={'brace-' + index} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={selected ? 'var(--accent)' : frameColor} strokeWidth="1.1" strokeLinecap="round" />
        })}
      </g>}
      {/* 底座 */}
      <FaceList project={project} faces={cuboidFaces(project, x, y, 0, BAY_W, BAY_D, RACK_BASE, over ? '#b91c1c' : '#64748b', { topColor: over ? '#ef4444' : '#cbd5e1', frontColor: over ? '#b91c1c' : '#475569', backColor: '#334155', stroke: 'rgba(15,23,42,0.35)' })} />
      {/* 背板横梁 + 层板 + 货箱 + 前侧横梁 */}
      {Array.from({ length: LEVELS }, (_, level) => {
        const shelfZ = RACK_BASE + level * LEVEL_H
        const cargo = cargoByLevel.get(level)
        const deckColor = over ? '#fca5a5' : '#e2e8f0'
        return (
          <g key={'level-' + level}>
            <FaceList project={project} faces={cuboidFaces(project, x + 2, y + 1.5, shelfZ, BAY_W - 4, 2.6, 2.4, frameColor, { topColor: selected ? 'var(--accent)' : shade(frameColor, 0.35), frontColor: frameColor, backColor: shade(frameColor, -0.25) })} />
            <FaceList project={project} faces={cuboidFaces(project, x + 3, y + 4, shelfZ + 1.8, BAY_W - 6, BAY_D - 8, 1.8, deckColor, { topColor: shade(deckColor, 0.25), frontColor: shade(deckColor, -0.06), backColor: shade(deckColor, -0.22), stroke: 'rgba(15,23,42,0.2)' })} />
            {cargo ? (
              <g>
                {/* 托盘 */}
                <FaceList project={project} faces={cuboidFaces(project, cargoX - 3, cargoY - 2, shelfZ + 3.6, cargoW + 6, cargoD + 4, 2.6, '#b45309', { topColor: '#d97706', frontColor: '#92400e', backColor: '#78350f', stroke: 'rgba(15,23,42,0.3)' })} />
                {/* 货箱 */}
                {(() => {
                  const boxH = 11 + cargo.fill * 7
                  const boxColor = over ? '#ef4444' : materialColor(cargo.material, zoneTone)
                  const boxFaces = cuboidFaces(project, cargoX, cargoY, shelfZ + 6.2, cargoW, cargoD, boxH, boxColor, {
                    topColor: shade(boxColor, 0.38), frontColor: shade(boxColor, 0.02), backColor: shade(boxColor, -0.3), leftColor: shade(boxColor, -0.15), rightColor: shade(boxColor, -0.22), stroke: 'rgba(15,23,42,0.28)',
                  })
                  return (
                    <g>
                      <FaceList project={project} faces={boxFaces} />
                      {/* 打包带 / 货箱签 */}
                      <polygon points={pointsOf(project, [[cargoX + cargoW * 0.46, cargoY + cargoD + 0.6, shelfZ + 6.4], [cargoX + cargoW * 0.54, cargoY + cargoD + 0.6, shelfZ + 6.4], [cargoX + cargoW * 0.54, cargoY + cargoD + 0.6, shelfZ + 6.2 + boxH - 0.8], [cargoX + cargoW * 0.46, cargoY + cargoD + 0.6, shelfZ + 6.2 + boxH - 0.8]])}
                        fill="rgba(15,23,42,0.38)" />
                    </g>
                  )
                })()}
              </g>
            ) : null}
            <FaceList project={project} faces={cuboidFaces(project, x + 2, y + BAY_D - 4, shelfZ, BAY_W - 4, 3, 3.2, frameColor, { topColor: selected ? 'var(--accent)' : shade(frameColor, 0.38), frontColor: frameColor, backColor: shade(frameColor, -0.28) })} />
            <FaceList project={project} faces={cuboidFaces(project, x + 1, y + BAY_D - 3, shelfZ, 3, 3.4, 3.4, frameColor, { topColor: frameColor, frontColor: shade(frameColor, -0.1), backColor: shade(frameColor, -0.3) })} />
            <FaceList project={project} faces={cuboidFaces(project, x + BAY_W - 4, y + BAY_D - 3, shelfZ, 3, 3.4, 3.4, frameColor, { topColor: frameColor, frontColor: shade(frameColor, -0.1), backColor: shade(frameColor, -0.3) })} />
          </g>
        )
      })}
      {/* 前侧立柱 */}
      {[0, 1].map((side) => (
        <FaceList key={'post-front-' + side} project={project}
          faces={cuboidFaces(project, x + side * (BAY_W - POST_W), y + BAY_D - POST_W, 0, POST_W, POST_W, RACK_H, postColor, { topColor: selected ? 'var(--accent)' : steelLight, frontColor: shade(postColor, 0.05), backColor: shade(postColor, -0.3), stroke: 'rgba(15,23,42,0.32)' })} />
      ))}
      {/* 顶部横梁 */}
      <FaceList project={project} faces={cuboidFaces(project, x + 2, y + 3, RACK_H - 4, BAY_W - 4, 3.2, 3.4, frameColor, { topColor: selected ? 'var(--accent)' : shade(frameColor, 0.42), frontColor: frameColor, backColor: shade(frameColor, -0.25) })} />
      {/* 状态灯 */}
      {(() => {
        const p = project(x + BAY_W - 5, y + BAY_D - 4, RACK_H + 5)
        return (
          <g>
            <line x1={p.x} y1={p.y + 3} x2={p.x} y2={p.y - 2} stroke="#475569" strokeWidth="1.2" />
            <circle cx={p.x} cy={p.y - 4} r={over ? 3.4 : 2.8} fill={beacons} stroke="#fff" strokeWidth="0.8" />
            {over ? <circle cx={p.x} cy={p.y - 4} r="6" fill="rgba(239,68,68,0.22)" /> : null}
          </g>
        )
      })()}
      {hovered ? (
        <polygon points={pointsOf(project, [[x - 2, y - 2, RACK_H + 1], [x + BAY_W + 2, y - 2, RACK_H + 1], [x + BAY_W + 2, y + BAY_D + 2, RACK_H + 1], [x - 2, y + BAY_D + 2, RACK_H + 1]])}
          fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1" strokeDasharray="4 2" />
      ) : null}
    </g>
  )
}

export default function Warehouse3D(props) {
  const { zones = [], selectedLocationId = 0, selectedZoneId = 0, onSelectLocation, onSelectZone, overlay } = props || {}
  const [yaw, setYaw] = useState(VIEW_PRESETS[0].yaw)
  const [tilt, setTilt] = useState(VIEW_PRESETS[0].tilt)
  const [preset, setPreset] = useState('iso')
  const [zoom, setZoom] = useState(1.05)
  const [hover, setHover] = useState(null)
  const stageRef = useRef(null)
  const dragRef = useRef(null)
  const movedRef = useRef(false)

  const scene = useMemo(() => buildScene(zones), [zones])
  const project = useMemo(() => makeProjector(yaw, tilt), [yaw, tilt])

  const sortedCells = useMemo(() => scene.cells.slice().sort((left, right) => {
    const a = project(left.x + BAY_W / 2, left.y + BAY_D / 2, RACK_H / 2)
    const b = project(right.x + BAY_W / 2, right.y + BAY_D / 2, RACK_H / 2)
    return a.depth - b.depth
  }), [scene, project])

  const selectedCell = useMemo(() => scene.cells.find((cell) => Number(cell.location.id) === Number(selectedLocationId)) || null, [scene, selectedLocationId])
  const compact = scene.cells.length > 80

  const view = useMemo(() => {
    const floor = scene.floor
    const samples = []
    for (const x of [floor.minX, floor.maxX]) {
      for (const y of [floor.minY, floor.maxY]) {
        for (const z of [0, 96, RACK_H + 34]) samples.push(project(x, y, z))
      }
    }
    for (const item of scene.zones) {
      samples.push(project(item.x, item.y + item.depth + ZONE_PAD, 0))
      samples.push(project(item.x + item.width, item.y + item.depth + ZONE_PAD, 0))
      samples.push(project(item.x + item.width / 2, item.y, RACK_H + 26))
    }
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const point of samples) {
      minX = Math.min(minX, point.x)
      maxX = Math.max(maxX, point.x)
      minY = Math.min(minY, point.y)
      maxY = Math.max(maxY, point.y)
    }
    const pad = 26
    const width = maxX - minX + pad * 2
    const height = maxY - minY + pad * 2
    const zoomedWidth = width / zoom
    const zoomedHeight = height / zoom
    const centerX = minX + width / 2
    const centerY = minY + height / 2
    return { x: centerX - zoomedWidth / 2, y: centerY - zoomedHeight / 2, w: zoomedWidth, h: zoomedHeight }
  }, [scene, project, zoom])

  if (!scene.cells.length) {
    return (
      <div className="erp-wh3d-empty">
        <Icon name="grid" size={22} />
        <span>当前仓库还没有库位，先生成或新增库位后即可查看 3D 布局。</span>
      </div>
    )
  }

  const applyPreset = (item) => {
    setYaw(item.yaw)
    setTilt(item.tilt)
    setPreset(item.key)
    setZoom(1.05)
  }
  const onPointerDown = (event) => {
    if (event.button !== 0) return
    dragRef.current = { x: event.clientX, y: event.clientY, yaw, tilt }
    movedRef.current = false
    setHover(null)
  }
  const onPointerMove = (event) => {
    if (!dragRef.current) return
    const dx = event.clientX - dragRef.current.x
    const dy = event.clientY - dragRef.current.y
    if (Math.abs(dx) + Math.abs(dy) > 3) movedRef.current = true
    setPreset('custom')
    setYaw(clamp(dragRef.current.yaw + dx * 0.008, -1.25, 1.25))
    setTilt(clamp(dragRef.current.tilt + dy * 0.006, 0.32, 1.32))
  }
  const onPointerUp = () => { dragRef.current = null }
  const handleHover = (event, location, zone) => {
    if (dragRef.current) return
    const rect = stageRef.current ? stageRef.current.getBoundingClientRect() : null
    if (!rect) return
    setHover({
      location, zone,
      x: clamp(event.clientX - rect.left + 16, 8, Math.max(8, rect.width - 268)),
      y: clamp(event.clientY - rect.top + 18, 8, Math.max(8, rect.height - 150)),
    })
  }

  const floor = scene.floor
  const floorTop = [[floor.minX, floor.minY, 0], [floor.maxX, floor.minY, 0], [floor.maxX, floor.maxY, 0], [floor.minX, floor.maxY, 0]]
  const wallHeight = 30
  const backWall = cuboidFaces(project, floor.minX, floor.minY - 8, 0, floor.maxX - floor.minX, 8, wallHeight, '#cbd5e1', { topColor: '#f1f5f9', frontColor: '#e2e8f0', backColor: '#94a3b8', leftColor: '#94a3b8', rightColor: '#94a3b8', stroke: 'rgba(15,23,42,0.18)' })
  const leftWall = cuboidFaces(project, floor.minX - 8, floor.minY, 0, 8, floor.maxY - floor.minY, wallHeight, '#cbd5e1', { topColor: '#f1f5f9', frontColor: '#cbd5e1', backColor: '#94a3b8', leftColor: '#94a3b8', rightColor: '#e2e8f0', stroke: 'rgba(15,23,42,0.18)' })
  return (
    <div className="erp-wh3d">
      <div className="erp-wh3d-bar">
        <div className="erp-row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {VIEW_PRESETS.map((item) => (
            <Button key={item.key} size="xs" variant={preset === item.key ? 'primary' : 'outline'}
              onClick={() => applyPreset(item)}>{item.label}</Button>
          ))}
          <span className="erp-wh3d-divider" />
          <Button size="xs" variant="ghost" icon="x-circle" onClick={() => setZoom((value) => clamp(value - 0.14, 0.8, 1.8))} disabled={zoom <= 0.8}>缩小</Button>
          <span className="erp-wh3d-zoom">{Math.round(zoom * 100)}%</span>
          <Button size="xs" variant="ghost" icon="plus" onClick={() => setZoom((value) => clamp(value + 0.14, 0.8, 1.8))} disabled={zoom >= 1.8}>放大</Button>
          <Button size="xs" variant="ghost" icon="rotate-ccw" onClick={() => { applyPreset(VIEW_PRESETS[0]); setHover(null) }}>重置视角</Button>
        </div>
        <span className="erp-small erp-muted">拖动旋转 · 按钮缩放 · 悬停明细 · 点击库位编辑</span>
      </div>
      <div className="erp-wh3d-stage" ref={stageRef}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={onPointerUp}>
        <svg viewBox={view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h} role="img" aria-label="仓库库区 3D 数字孪生布局"
          style={{ aspectRatio: view.w + ' / ' + view.h }} preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="erpWhFloor" x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="var(--surface)" />
              <stop offset="100%" stopColor="var(--surface-muted)" />
            </linearGradient>
            <linearGradient id="erpWhWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <radialGradient id="erpWhGlow" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="color-mix(in srgb, var(--accent) 14%, transparent)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
          {/* 地台 */}
          <polygon points={pointsOf(project, [[floor.minX, floor.maxY, 0], [floor.maxX, floor.maxY, 0], [floor.maxX, floor.maxY, -10], [floor.minX, floor.maxY, -10]])} fill="#94a3b8" />
          <polygon points={pointsOf(project, [[floor.maxX, floor.minY, 0], [floor.maxX, floor.maxY, 0], [floor.maxX, floor.maxY, -10], [floor.maxX, floor.minY, -10]])} fill="#64748b" />
          <polygon points={pointsOf(project, floorTop)} fill="url(#erpWhFloor)" stroke="var(--line-strong)" strokeWidth="1.2"
            onClick={() => { if (movedRef.current) return; setHover(null); if (onSelectLocation) onSelectLocation(null, null) }} />
          <polygon points={pointsOf(project, floorTop)} fill="url(#erpWhGlow)" pointerEvents="none" />
          {/* 地台网格 */}
          {(() => {
            const lines = []
            const step = 72
            for (let gx = Math.ceil(floor.minX / step) * step; gx <= floor.maxX; gx += step) {
              lines.push(<line key={'gx-' + gx} x1={project(gx, floor.minY, 0).x} y1={project(gx, floor.minY, 0).y} x2={project(gx, floor.maxY, 0).x} y2={project(gx, floor.maxY, 0).y} stroke="var(--line)" strokeWidth="0.7" opacity="0.55" />)
            }
            for (let gy = Math.ceil(floor.minY / step) * step; gy <= floor.maxY; gy += step) {
              lines.push(<line key={'gy-' + gy} x1={project(floor.minX, gy, 0).x} y1={project(floor.minX, gy, 0).y} x2={project(floor.maxX, gy, 0).x} y2={project(floor.maxX, gy, 0).y} stroke="var(--line)" strokeWidth="0.7" opacity="0.55" />)
            }
            return <g style={{ pointerEvents: 'none' }}>{lines}</g>
          })()}
          <polygon points={pointsOf(project, [[floor.minX + 10, floor.minY + 10, 0.5], [floor.maxX - 10, floor.minY + 10, 0.5], [floor.maxX - 10, floor.maxY - 10, 0.5], [floor.minX + 10, floor.maxY - 10, 0.5]])} fill="none" stroke="#eab308" strokeWidth="1.6" strokeDasharray="16 10" opacity="0.55" pointerEvents="none" />
          {/* 后墙 / 侧墙 */}
          <FaceList project={project} faces={leftWall} strokeWidth={0.7} />
          <FaceList project={project} faces={backWall} strokeWidth={0.7} />
          {/* 墙面立柱与顶部压顶：让仓库围护结构更完整 */}
          {(() => {
            const parts = []
            const backCount = Math.max(2, Math.round((floor.maxX - floor.minX) / 190))
            for (let index = 0; index <= backCount; index += 1) {
              const cx = floor.minX + (index / backCount) * (floor.maxX - floor.minX)
              parts.push(<FaceList key={'wall-col-' + index} project={project} faces={cuboidFaces(project, cx - 4, floor.minY - 12, 0, 8, 5, wallHeight + 8, '#94a3b8', { topColor: '#e2e8f0', frontColor: '#cbd5e1', backColor: '#64748b', leftColor: '#64748b', rightColor: '#e2e8f0', stroke: 'rgba(15,23,42,0.2)' })} strokeWidth={0.6} />)
            }
            const leftCount = Math.max(2, Math.round((floor.maxY - floor.minY) / 190))
            for (let index = 0; index <= leftCount; index += 1) {
              const cy = floor.minY + (index / leftCount) * (floor.maxY - floor.minY)
              parts.push(<FaceList key={'wall-col-l-' + index} project={project} faces={cuboidFaces(project, floor.minX - 12, cy - 4, 0, 5, 8, wallHeight + 8, '#94a3b8', { topColor: '#e2e8f0', frontColor: '#cbd5e1', backColor: '#64748b', leftColor: '#64748b', rightColor: '#e2e8f0', stroke: 'rgba(15,23,42,0.2)' })} strokeWidth={0.6} />)
            }
            parts.push(<FaceList key={'wall-rail-back'} project={project} faces={cuboidFaces(project, floor.minX - 8, floor.minY - 13, wallHeight + 2, floor.maxX - floor.minX + 16, 7, 4.5, '#64748b', { topColor: '#cbd5e1', frontColor: '#94a3b8', backColor: '#475569', stroke: 'rgba(15,23,42,0.22)' })} strokeWidth={0.6} />)
            parts.push(<FaceList key={'wall-rail-left'} project={project} faces={cuboidFaces(project, floor.minX - 13, floor.minY - 8, wallHeight + 1, 7, floor.maxY - floor.minY + 16, 4.5, '#64748b', { topColor: '#cbd5e1', frontColor: '#94a3b8', backColor: '#475569', stroke: 'rgba(15,23,42,0.22)' })} strokeWidth={0.6} />)
            return <g>{parts}</g>
          })()}
          {/* 库区地台 */}
          {scene.zones.map((item) => {
            const x2 = item.x + item.width
            const y2 = item.y + item.depth
            const color = item.color
            const stripeCount = Math.max(2, Math.min(14, Math.round((item.width + 24) / 22)))
            return (
              <g key={'pad-' + item.zone.id} style={{ cursor: 'pointer' }}
                onClick={(event) => { event.stopPropagation(); if (movedRef.current) return; if (onSelectZone) onSelectZone(item.zone) }}>
                <polygon points={pointsOf(project, [[item.x - 22, item.y - 20, 0.4], [x2 + 22, item.y - 20, 0.4], [x2 + 22, y2 + 20, 0.4], [item.x - 22, y2 + 20, 0.4]])}
                  fill={shade(color, 0.78)} opacity="0.72" stroke={selectedZoneId === item.zone.id ? 'var(--accent)' : shade(color, 0.05)} strokeWidth={selectedZoneId === item.zone.id ? 2 : 1.2} strokeDasharray="6 4" />
                <polygon points={pointsOf(project, [[item.x - 18, y2 + 12, 2], [x2 + 18, y2 + 12, 2], [x2 + 18, y2 + 19, 2], [item.x - 18, y2 + 19, 2]])}
                  fill={shade(color, 0.55)} stroke={shade(color, -0.05)} strokeWidth="0.7" />
                {Array.from({ length: stripeCount }, (_, index) => {
                  const segW = (item.width + 36) / stripeCount
                  const sx = item.x - 18 + index * segW
                  return (
                    <polygon key={'stripe-' + index} points={pointsOf(project, [[sx, y2 + 12.5, 2.4], [sx + segW * 0.52, y2 + 12.5, 2.4], [sx + segW * 0.52, y2 + 18.5, 2.4], [sx, y2 + 18.5, 2.4]])}
                      fill={index % 2 === 0 ? '#f8fafc' : color} opacity="0.85" />
                  )
                })}
                <text x={project(item.x + item.width / 2, item.y + item.depth / 2, 0.8).x} y={project(item.x + item.width / 2, item.y + item.depth / 2, 0.8).y}
                  textAnchor="middle" fontSize="17" fontWeight="700" fill={shade(color, -0.25)} opacity="0.26" style={{ pointerEvents: 'none', letterSpacing: '0.18em' }}>
                  {item.zone.code}
                </text>
              </g>
            )
          })}
          {/* 主通道 */}
          {scene.aisles.map((aisle, index) => (
            <g key={'aisle-' + index} style={{ pointerEvents: 'none' }}>
              <polygon points={pointsOf(project, [[aisle.fromX + 26, aisle.y - 20, 0.7], [aisle.toX - 26, aisle.y - 20, 0.7], [aisle.toX - 26, aisle.y + 20, 0.7], [aisle.fromX + 26, aisle.y + 20, 0.7]])}
                fill="var(--surface-muted)" stroke="var(--line-strong)" strokeWidth="0.9" opacity="0.92" />
              {[0, 1, 2, 3, 4].map((step) => {
                const cx = aisle.fromX + 70 + step * ((aisle.toX - aisle.fromX - 140) / 4)
                return (
                  <polygon key={'arrow-' + step} points={pointsOf(project, [[cx - 12, aisle.y - 6, 0.9], [cx + 2, aisle.y, 0.9], [cx - 12, aisle.y + 6, 0.9]])}
                    fill="none" stroke="var(--line-strong)" strokeWidth="2" strokeLinejoin="round" />
                )
              })}
              <line x1={project(aisle.fromX + 40, aisle.y, 0.9).x} y1={project(aisle.fromX + 40, aisle.y, 0.9).y}
                x2={project(aisle.toX - 40, aisle.y, 0.9).x} y2={project(aisle.toX - 40, aisle.y, 0.9).y}
                stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="10 8" />
            </g>
          ))}
          {/* 货架投影 */}
          {sortedCells.map((cell) => {
            const over = cell.location.over_capacity
            const selected = Number(selectedLocationId) === Number(cell.location.id)
            const { x, y } = cell
            return (
              <g key={'shadow-' + cell.location.id} style={{ pointerEvents: 'none' }}>
                <polygon points={pointsOf(project, [[x + 8, y + 9, 0.3], [x + BAY_W + 12, y + 10, 0.3], [x + BAY_W + 16, y + BAY_D + 12, 0.3], [x + 10, y + BAY_D + 11, 0.3]])}
                  fill={over ? 'rgba(239,68,68,0.18)' : (selected ? 'color-mix(in srgb, var(--accent) 22%, transparent)' : 'rgba(15,23,42,0.11)')} />
                {selected || over ? (
                  <polygon points={pointsOf(project, [[x - 4, y - 4, 0.5], [x + BAY_W + 6, y - 4, 0.5], [x + BAY_W + 6, y + BAY_D + 6, 0.5], [x - 4, y + BAY_D + 6, 0.5]])}
                    fill="none" stroke={over ? '#ef4444' : 'var(--accent)'} strokeWidth="1.4" strokeDasharray="5 3" opacity="0.8" />
                ) : null}
              </g>
            )
          })}
          {/* 货架组（按深度从远到近） */}
          {sortedCells.map((cell) => (
            <Rack key={'rack-' + cell.location.id} project={project} cell={cell}
              selected={Number(selectedLocationId) === Number(cell.location.id)}
              hovered={hover && Number(hover.location.id) === Number(cell.location.id)}
              onSelect={(location, zone) => { if (movedRef.current) return; setHover(null); if (onSelectLocation) onSelectLocation(location, zone) }}
              onHover={handleHover} onLeave={() => setHover(null)} zoneColor={cell.zone.color} compact={compact} />
          ))}
          {/* 库位标签层：统一绘制在货架之上，后排库位编码也不会被前排遮挡 */}
          {sortedCells.map((cell) => {
            const location = cell.location
            const selected = Number(selectedLocationId) === Number(location.id)
            const over = Boolean(location.over_capacity)
            const hovered = hover && Number(hover.location.id) === Number(location.id)
            if (compact && !selected && !over && !hovered) return null
            const anchor = project(cell.x + BAY_W / 2, cell.y + BAY_D + 1.5, RACK_H - 3)
            const label = shortCode(location.code)
            const width = Math.max(40, label.length * 6.2 + 14)
            return (
              <g key={'bay-label-' + location.id} style={{ cursor: 'pointer' }}
                onClick={(event) => { event.stopPropagation(); if (movedRef.current) return; if (onSelectLocation) onSelectLocation(location, cell.zone) }}>
                <line x1={anchor.x} y1={anchor.y + 7} x2={project(cell.x + BAY_W / 2, cell.y + BAY_D + 1.5, RACK_H - 12).x} y2={project(cell.x + BAY_W / 2, cell.y + BAY_D + 1.5, RACK_H - 12).y}
                  stroke={selected ? 'var(--accent)' : (over ? '#dc2626' : 'rgba(71,85,105,0.55)')} strokeWidth="1" />
                <rect x={anchor.x - width / 2} y={anchor.y - 17} width={width} height="17" rx="4.5"
                  fill={over ? '#dc2626' : (selected ? 'var(--accent)' : 'rgba(15,23,42,0.88)')} stroke={selected ? '#fff' : 'rgba(255,255,255,0.45)'} strokeWidth={selected ? 1.4 : 0.7} />
                <text x={anchor.x} y={anchor.y - 4.6} textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#fff"
                  style={{ fontFamily: 'var(--font-mono)' }}>{label}</text>
              </g>
            )
          })}
          {/* 选中库位浮标 */}
          {selectedCell ? (() => {
            const selectedLocation = selectedCell.location
            const anchor = project(selectedCell.x + BAY_W / 2, selectedCell.y, RACK_H + 12)
            const label = '已选 ' + selectedLocation.code + ' · ' + (selectedLocation.capacity_qty > 0 ? (Number(selectedLocation.utilization) || 0).toFixed(0) + '%' : '不限量')
            const width = Math.max(110, label.length * 8 + 26)
            const top = anchor.y - 38
            return (
              <g style={{ pointerEvents: 'none' }}>
                <line x1={anchor.x} y1={anchor.y} x2={anchor.x} y2={top + 26} stroke={selectedLocation.over_capacity ? '#dc2626' : 'var(--accent)'} strokeWidth="1.4" strokeDasharray="3 2" />
                <circle cx={anchor.x} cy={anchor.y} r="3" fill={selectedLocation.over_capacity ? '#dc2626' : 'var(--accent)'} stroke="#fff" strokeWidth="1" />
                <rect x={anchor.x - width / 2} y={top} width={width} height="26" rx="13" fill={selectedLocation.over_capacity ? '#dc2626' : 'var(--accent)'} stroke="#fff" strokeWidth="1.4" />
                <text x={anchor.x} y={top + 17} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">{label}</text>
              </g>
            )
          })() : null}
          {/* 收货 / 发料口地面标识 */}
          {(() => {
            const point = project((floor.minX + floor.maxX) / 2, floor.maxY - 4, 0.4)
            return (
              <g style={{ pointerEvents: 'none' }}>
                <text x={point.x} y={point.y} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink-3)" letterSpacing="0.12em">▲ 收货 / 发料通道</text>
              </g>
            )
          })()}
        </svg>
        {overlay || null}
        {hover ? (
          <div className="erp-wh3d-tip" style={{ left: hover.x, top: hover.y }}>
            <div className="erp-wh3d-tip-head">
              <b>{hover.location.code}</b>
              <span>{hover.zone.name}</span>
              {hover.location.over_capacity ? <em>超容</em> : null}
            </div>
            <div className="erp-wh3d-tip-row"><span>已用 / 容量</span><b>{qty(hover.location.used_qty)} / {hover.location.capacity_qty > 0 ? qty(hover.location.capacity_qty) : '不限'}</b></div>
            <div className="erp-wh3d-tip-row"><span>利用率</span><b>{hover.location.capacity_qty > 0 ? hover.location.utilization.toFixed(1) + '%' : '—'}</b></div>
            {(hover.location.materials || []).length ? (
              <div className="erp-wh3d-tip-materials">
                {(hover.location.materials || []).slice(0, 4).map((material) => (
                  <div key={material.material_id}><i style={{ background: materialColor(material, hover.zone.color) }} /><span>{material.code} {material.name}</span><b>{qty(material.qty)}</b></div>
                ))}
                {(hover.location.materials || []).length > 4 ? <div className="erp-wh3d-tip-more">另有 {hover.location.materials.length - 4} 种物料</div> : null}
              </div>
            ) : <div className="erp-wh3d-tip-empty">空闲库位 · 点击可上架物料</div>}
            <div className="erp-wh3d-tip-foot">点击进入右侧编辑</div>
          </div>
        ) : null}
        <div className="erp-wh3d-hud">
          <span className="erp-wh3d-hud-chip"><i className="is-live" />实时库存驱动</span>
          <span className="erp-wh3d-hud-chip">{scene.zones.length} 库区 · {scene.cells.length} 库位</span>
        </div>
        <div className="erp-wh3d-compass" title="方向指示">
          <span style={{ transform: 'rotate(' + (-yaw * 57.3) + 'deg)' }}>N</span>
        </div>
      </div>
      <div className="erp-wh-legend">
        <span><i className="is-ok" />货架 / 层板 / 货箱</span>
        <span><i style={{ background: '#3b82f6' }} />原材料</span>
        <span><i style={{ background: '#14b8a6' }} />半成品</span>
        <span><i style={{ background: '#22c55e' }} />成品</span>
        <span><i style={{ background: '#f59e0b' }} />辅料</span>
        <span><i className="is-over" />超容警示</span>
        <span><i style={{ background: 'var(--accent)' }} />当前选中</span>
      </div>
    </div>
  )
}
