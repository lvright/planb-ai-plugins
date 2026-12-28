// KiCad PCB 解析：把 .kicad_pcb 的 S 表达式转成板框图元、器件、网络与统计
// 坐标沿用 KiCad 页面坐标（mm，y 向下）；封装内图元按封装位姿变换到页面坐标
import fs from 'node:fs'
import path from 'node:path'
import { parseSexpr, child, children, atom, num, nodes, isNode } from './sexpr.js'
import { readPartFields } from './bom.js'

const MAX_WARNINGS = 200
const MAX_FILE_BYTES = 32 * 1024 * 1024
const OUTLINE_TOLERANCE_MM = 0.01
const DEFAULT_THICKNESS_MM = 1.6
const DEFAULT_COPPER_THICKNESS_MM = 0.035
const DEFAULT_GRAPHIC_WIDTH_MM = 0.1
const ARC_SAMPLES = 64

const KIND_COPPER = 'copper'
const KIND_SILKSCREEN = 'silkscreen'
const KIND_MASK = 'mask'
const KIND_EDGE = 'edge'
const KIND_OTHER = 'other'
const LAYER_KIND_ORDER = { copper: 0, silkscreen: 1, mask: 2, edge: 3, other: 4 }
const PAD_SHAPES = ['rect', 'roundrect', 'circle', 'oval', 'trapezoid', 'custom']
const PLACEHOLDER_REFERENCE = '$' + '{REFERENCE}'
const PLACEHOLDER_VALUE = '$' + '{VALUE}'
const PLACEHOLDER_FOOTPRINT = '$' + '{FOOTPRINT}'
const KNOWN_TOP_LEVEL = new Set([
  'version', 'generator', 'generator_version', 'general', 'paper', 'title_block',
  'layers', 'setup', 'net', 'footprint', 'segment', 'arc', 'via', 'zone', 'group',
  'embedded_fonts',
])

function roundTo(value, digits) {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

function roundPoint(point) {
  return [roundTo(point[0], 4), roundTo(point[1], 4)]
}

function roundPoints(points) {
  return points.map((point) => roundPoint(point))
}

// 警告按记录类型与原因聚合，避免同类问题刷满上限
const WARNING_RECORD_LABELS = {
  layers: '图层表',
  net: '网络表',
  zone: '铜区',
  segment: '走线',
  arc: '弧形走线',
  via: '过孔',
  gr_line: '板面线条',
  gr_arc: '板面弧线',
  gr_circle: '板面圆形',
  gr_rect: '板面矩形',
  gr_poly: '板面多边形',
  gr_text: '板面文字',
  gr_curve: '板面曲线',
  dimension: '尺寸标注',
  image: '图片',
  target: '定位标记',
  fp_line: '器件线条',
  fp_arc: '器件弧线',
  fp_circle: '器件圆形',
  fp_rect: '器件矩形',
  fp_poly: '器件多边形',
  fp_text: '器件文字',
  fp_curve: '器件曲线',
  pad: '焊盘',
  footprint: '器件',
  'footprint.zone': '器件内铜区',
  'setup.stackup': '叠层',
  general: '板参数',
  'Edge.Cuts': '板框',
}

function warningRecordLabel(record) {
  const key = String(record || '').replace(/^记录\s*/, '').trim()
  return WARNING_RECORD_LABELS[key] || '工程记录'
}

function createWarningSink(limit) {
  const entries = new Map()
  return {
    add(record, reason) {
      const key = record + '|' + reason
      const existing = entries.get(key)
      if (existing) {
        existing.count += 1
        return
      }
      if (entries.size >= limit) return
      entries.set(key, { record, reason, count: 1 })
    },
    drain() {
      const list = []
      for (const entry of entries.values()) {
        const suffix = entry.count > 1 ? '（共 ' + entry.count + ' 处）' : ''
        const text = 'PCB ' + warningRecordLabel(entry.record) + '：' + entry.reason + suffix
        list.push(text.length > 199 ? text.slice(0, 199) : text)
      }
      return list
    },
  }
}

function normalizeWarningLimit(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 1) return MAX_WARNINGS
  return Math.min(Math.floor(parsed), MAX_WARNINGS)
}

function classifyLayer(name) {
  const text = String(name)
  if (text === 'Edge.Cuts') return KIND_EDGE
  if (text === 'F.SilkS' || text === 'B.SilkS' || text === 'F.Silkscreen' || text === 'B.Silkscreen') return KIND_SILKSCREEN
  if (text === 'F.Mask' || text === 'B.Mask') return KIND_MASK
  if (text.endsWith('.Cu')) return KIND_COPPER
  return KIND_OTHER
}

function copperRank(name) {
  if (name === 'F.Cu') return 0
  if (name === 'B.Cu') return 1000000
  if (name.startsWith('In')) {
    const index = Number.parseInt(name.slice(2), 10)
    if (Number.isFinite(index)) return index
  }
  return 500000
}

function defaultLayerVisible(name, kind) {
  if (kind === KIND_COPPER) return true
  if (kind === KIND_EDGE) return true
  if (kind === KIND_SILKSCREEN) return name === 'F.SilkS' || name === 'F.Silkscreen'
  return false
}

function compareLayerRows(first, second) {
  const rankOf = (row) => {
    if (row.kind === KIND_COPPER) return [0, copperRank(row.name), row.index]
    return [LAYER_KIND_ORDER[row.kind] === undefined ? 9 : LAYER_KIND_ORDER[row.kind], 0, row.index]
  }
  const left = rankOf(first)
  const right = rankOf(second)
  if (left[0] !== right[0]) return left[0] - right[0]
  if (left[1] !== right[1]) return left[1] - right[1]
  return left[2] - right[2]
}

function readLayerName(node) {
  const layer = child(node, 'layer')
  const name = atom(layer, 0)
  return typeof name === 'string' && name ? name : null
}

function readPoint(node) {
  if (!isNode(node)) return null
  const x = num(node, 0)
  const y = num(node, 1)
  if (x === null || y === null) return null
  return [x, y]
}

function readPoints(ptsNode) {
  const points = []
  if (!isNode(ptsNode)) return points
  for (const item of ptsNode.items) {
    if (!isNode(item) || item.name !== 'xy') continue
    const point = readPoint(item)
    if (point) points.push(point)
  }
  return points
}

function readAt(node) {
  const at = child(node, 'at')
  if (!at) return null
  const x = num(at, 0)
  const y = num(at, 1)
  if (x === null || y === null) return null
  return { x, y, angle: num(at, 2) === null ? 0 : num(at, 2) }
}

function isHidden(node) {
  const hide = child(node, 'hide')
  if (!hide) return false
  if (hide.items.length === 0) return true
  const value = atom(hide, 0)
  if (typeof value === 'string') return value === 'yes' || value === 'true'
  if (typeof value === 'number') return value !== 0
  return true
}

function readStrokeWidth(node, fallback) {
  const stroke = child(node, 'stroke')
  if (stroke) {
    const width = num(child(stroke, 'width'), 0)
    if (width !== null) return width
  }
  const width = num(child(node, 'width'), 0)
  return width === null ? fallback : width
}

function readFill(node) {
  const fill = child(node, 'fill')
  if (!fill) return false
  const value = atom(fill, 0)
  if (typeof value === 'string') return value === 'yes' || value === 'solid' || value === 'true'
  if (typeof value === 'number') return value !== 0
  return false
}

function readTextStyle(node) {
  const effects = child(node, 'effects')
  const font = child(effects, 'font')
  const size = child(font, 'size')
  const rawHeight = size ? num(size, 0) : null
  const thickness = num(child(font, 'thickness'), 0)
  const justify = child(effects, 'justify')
  let align = null
  if (justify) {
    for (const item of justify.items) {
      if (item === 'left') align = 'left'
      else if (item === 'right') align = 'right'
    }
  }
  return { height: rawHeight === null ? 1 : rawHeight, thickness, align }
}

function buildTextItem(options) {
  const item = {
    t: 'text',
    layer: options.layer,
    x: roundTo(options.x, 4),
    y: roundTo(options.y, 4),
    text: options.text,
    height: roundTo(options.height, 4),
  }
  if (options.ref) item.ref = options.ref
  if (options.role) item.role = options.role
  if (options.angle) item.angle = roundTo(options.angle, 4)
  if (options.align) item.align = options.align
  if (options.thickness !== null && options.thickness !== undefined) {
    item.thickness = roundTo(options.thickness, 4)
  }
  return item
}

function includeBBox(target, item, key = 'silkBBox') {
  if (!item) return
  const points = []
  if (item.t === 'line') points.push([item.x1, item.y1], [item.x2, item.y2])
  else if (item.t === 'rect') points.push([item.x, item.y], [item.x + item.w, item.y + item.h])
  else if (item.t === 'circle') points.push([item.cx - item.r, item.cy - item.r], [item.cx + item.r, item.cy + item.r])
  else if (item.t === 'arc') points.push([item.sx, item.sy], [item.mx, item.my], [item.ex, item.ey])
  else if (item.t === 'poly') for (const point of item.points || []) points.push(point)
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    if (!target[key]) target[key] = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
    const box = target[key]
    box.minX = Math.min(box.minX, x)
    box.minY = Math.min(box.minY, y)
    box.maxX = Math.max(box.maxX, x)
    box.maxY = Math.max(box.maxY, y)
  }
}

function finalizeBBox(box) {
  if (!box || !Number.isFinite(box.minX) || !Number.isFinite(box.minY)) return null
  const w = box.maxX - box.minX
  const h = box.maxY - box.minY
  if (!(w > 0) || !(h > 0)) return null
  return { x: roundTo(box.minX, 4), y: roundTo(box.minY, 4), w: roundTo(w, 4), h: roundTo(h, 4) }
}

// 圆心与扫掠角：取三点外接圆，按中点确定圆弧走向
function readArcGeometry(start, mid, end) {
  if (!start || !mid || !end) return null
  const ax = start[0]
  const ay = start[1]
  const bx = mid[0]
  const by = mid[1]
  const cx = end[0]
  const cy = end[1]
  const divisor = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
  if (!Number.isFinite(divisor) || Math.abs(divisor) < 1e-12) {
    return { center: null, radius: 0, sweep: 0, startAngle: 0 }
  }
  const a2 = ax * ax + ay * ay
  const b2 = bx * bx + by * by
  const c2 = cx * cx + cy * cy
  const centerX = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / divisor
  const centerY = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / divisor
  const radius = Math.hypot(ax - centerX, ay - centerY)
  const startAngle = Math.atan2(ay - centerY, ax - centerX)
  const midAngle = Math.atan2(by - centerY, bx - centerX)
  const endAngle = Math.atan2(cy - centerY, cx - centerX)
  const twoPi = Math.PI * 2
  const normalize = (angle) => ((angle % twoPi) + twoPi) % twoPi
  const ccwMid = normalize(midAngle - startAngle)
  const ccwEnd = normalize(endAngle - startAngle)
  const sweep = ccwMid <= ccwEnd ? ccwEnd : ccwEnd - twoPi
  return { center: [centerX, centerY], radius, sweep, startAngle }
}

function arcSamplePoints(geometry, count) {
  if (!geometry || !geometry.center) return []
  const steps = count || ARC_SAMPLES
  const points = []
  for (let index = 0; index <= steps; index += 1) {
    const angle = geometry.startAngle + (geometry.sweep * index) / steps
    points.push([
      geometry.center[0] + geometry.radius * Math.cos(angle),
      geometry.center[1] + geometry.radius * Math.sin(angle),
    ])
  }
  return points
}

function arcLengthMm(geometry) {
  if (!geometry || !geometry.center) return 0
  return geometry.radius * Math.abs(geometry.sweep)
}

// 页面坐标变换：KiCad 角度逆时针为正（页面 y 向下）
function makeTransform(footprint) {
  const radians = (footprint.angle * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const originX = footprint.x
  const originY = footprint.y
  // 已保存的板文件包含翻面后的局部坐标，读取时只应用封装旋转和平移。
  return function transform(x, y) {
    return [originX + x * cos + y * sin, originY - x * sin + y * cos]
  }
}

function readGraphicGeometry(node, kind) {
  if (kind === 'line') {
    const start = readPoint(child(node, 'start'))
    const end = readPoint(child(node, 'end'))
    if (!start || !end) return null
    return { kind: 'line', start, end }
  }
  if (kind === 'rect') {
    const start = readPoint(child(node, 'start'))
    const end = readPoint(child(node, 'end'))
    if (!start || !end) return null
    return { kind: 'rect', start, end }
  }
  if (kind === 'circle') {
    const center = readPoint(child(node, 'center')) || readPoint(child(node, 'start'))
    if (!center) return null
    const radiusNode = child(node, 'radius')
    let radius = radiusNode ? num(radiusNode, 0) : null
    if (radius === null) {
      const edge = readPoint(child(node, 'end'))
      if (edge) radius = Math.hypot(edge[0] - center[0], edge[1] - center[1])
    }
    if (radius === null || radius <= 0) return null
    return { kind: 'circle', center, radius }
  }
  if (kind === 'arc') {
    const start = readPoint(child(node, 'start'))
    const mid = readPoint(child(node, 'mid'))
    const end = readPoint(child(node, 'end'))
    if (!start || !mid || !end) return null
    return { kind: 'arc', start, mid, end }
  }
  if (kind === 'poly') {
    const points = readPoints(child(node, 'pts'))
    if (points.length < 2) return null
    return { kind: 'poly', points }
  }
  return null
}

function renderGraphicItem(geometry, layer, style) {
  const transform = style.transform
  const toPage = (point) => (transform ? transform(point[0], point[1]) : point)
  const width = roundTo(style.width, 4)
  if (geometry.kind === 'line') {
    const start = toPage(geometry.start)
    const end = toPage(geometry.end)
    return { t: 'line', layer, x1: roundTo(start[0], 4), y1: roundTo(start[1], 4), x2: roundTo(end[0], 4), y2: roundTo(end[1], 4), width }
  }
  if (geometry.kind === 'rect') {
    if (style.axisAligned) {
      const first = toPage(geometry.start)
      const second = toPage(geometry.end)
      const minX = Math.min(first[0], second[0])
      const minY = Math.min(first[1], second[1])
      return {
        t: 'rect',
        layer,
        x: roundTo(minX, 4),
        y: roundTo(minY, 4),
        w: roundTo(Math.abs(second[0] - first[0]), 4),
        h: roundTo(Math.abs(second[1] - first[1]), 4),
        width,
        fill: style.fill,
      }
    }
    const start = geometry.start
    const end = geometry.end
    const corners = [toPage([start[0], start[1]]), toPage([end[0], start[1]]), toPage([end[0], end[1]]), toPage([start[0], end[1]])]
    return { t: 'poly', layer, points: roundPoints(corners), width, fill: style.fill }
  }
  if (geometry.kind === 'circle') {
    const center = toPage(geometry.center)
    return { t: 'circle', layer, cx: roundTo(center[0], 4), cy: roundTo(center[1], 4), r: roundTo(geometry.radius, 4), width, fill: style.fill }
  }
  if (geometry.kind === 'arc') {
    const start = toPage(geometry.start)
    const mid = toPage(geometry.mid)
    const end = toPage(geometry.end)
    return {
      t: 'arc',
      layer,
      sx: roundTo(start[0], 4),
      sy: roundTo(start[1], 4),
      mx: roundTo(mid[0], 4),
      my: roundTo(mid[1], 4),
      ex: roundTo(end[0], 4),
      ey: roundTo(end[1], 4),
      width,
    }
  }
  if (geometry.kind === 'poly') {
    return { t: 'poly', layer, points: roundPoints(geometry.points.map(toPage)), width, fill: style.fill }
  }
  return null
}

function addOutlineGeometry(outline, geometry, transform) {
  const toPage = (point) => (transform ? transform(point[0], point[1]) : point)
  if (geometry.kind === 'line') {
    outline.append({ type: 'line', a: toPage(geometry.start), b: toPage(geometry.end) })
    return
  }
  if (geometry.kind === 'arc') {
    outline.append({ type: 'arc', a: toPage(geometry.start), m: toPage(geometry.mid), e: toPage(geometry.end) })
    return
  }
  if (geometry.kind === 'poly') {
    outline.append({ type: 'closed', points: geometry.points.map(toPage) })
    return
  }
  if (geometry.kind === 'rect') {
    const start = geometry.start
    const end = geometry.end
    const corners = [toPage([start[0], start[1]]), toPage([end[0], start[1]]), toPage([end[0], end[1]]), toPage([start[0], end[1]])]
    outline.append({ type: 'closed', points: corners })
    return
  }
  if (geometry.kind === 'circle') {
    outline.append({ type: 'circle', center: toPage(geometry.center), radius: geometry.radius })
  }
}

function createOutlineCollector() {
  const primitives = []
  return {
    append(primitive) {
      primitives.push(primitive)
    },
    finalize() {
      return finalizeOutline(primitives)
    },
  }
}

function finalizeOutline(primitives) {
  if (!primitives.length) {
    return { bbox: { x: 0, y: 0, w: 0, h: 0 }, outlineClosed: false, hasOutline: false }
  }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const addPoint = (point) => {
    if (!point) return
    if (point[0] < minX) minX = point[0]
    if (point[1] < minY) minY = point[1]
    if (point[0] > maxX) maxX = point[0]
    if (point[1] > maxY) maxY = point[1]
  }
  const endpoints = []
  for (const primitive of primitives) {
    if (primitive.type === 'line') {
      addPoint(primitive.a)
      addPoint(primitive.b)
      endpoints.push(primitive.a, primitive.b)
    } else if (primitive.type === 'arc') {
      const geometry = readArcGeometry(primitive.a, primitive.m, primitive.e)
      if (geometry && geometry.center) {
        for (const point of arcSamplePoints(geometry, ARC_SAMPLES)) addPoint(point)
      } else {
        addPoint(primitive.a)
        addPoint(primitive.m)
        addPoint(primitive.e)
      }
      endpoints.push(primitive.a, primitive.e)
    } else if (primitive.type === 'closed') {
      for (const point of primitive.points) addPoint(point)
    } else if (primitive.type === 'circle') {
      addPoint([primitive.center[0] - primitive.radius, primitive.center[1] - primitive.radius])
      addPoint([primitive.center[0] + primitive.radius, primitive.center[1] + primitive.radius])
    }
  }
  if (!Number.isFinite(minX)) {
    return { bbox: { x: 0, y: 0, w: 0, h: 0 }, outlineClosed: false, hasOutline: false }
  }
  const bbox = { x: roundTo(minX, 4), y: roundTo(minY, 4), w: roundTo(maxX - minX, 4), h: roundTo(maxY - minY, 4) }
  let outlineClosed = true
  if (endpoints.length) {
    const clusters = []
    for (const point of endpoints) {
      let cluster = null
      for (const candidate of clusters) {
        if (Math.hypot(candidate.x - point[0], candidate.y - point[1]) <= OUTLINE_TOLERANCE_MM) {
          cluster = candidate
          break
        }
      }
      if (cluster) cluster.count += 1
      else clusters.push({ x: point[0], y: point[1], count: 1 })
    }
    outlineClosed = clusters.every((entry) => entry.count === 2)
  }
  return { bbox, outlineClosed, hasOutline: true }
}

function readLayerTable(root, sink) {
  const layersNode = child(root, 'layers')
  const rows = []
  const seen = new Set()
  if (!layersNode) {
    sink.add('layers', '缺少图层表记录，图层列表将按图元推断')
    return rows
  }
  for (const node of nodes(layersNode)) {
    const name = atom(node, 0)
    if (typeof name !== 'string' || !name) {
      sink.add('layers', '图层记录缺少名称，已跳过')
      continue
    }
    if (seen.has(name)) continue
    seen.add(name)
    const index = Number.parseInt(node.name, 10)
    rows.push({ name, kind: classifyLayer(name), index: Number.isFinite(index) ? index : 999 })
  }
  return rows
}

function finalizeLayers(tableRows, seenLayers) {
  // 图层表里与实际图元无关的其他层（如未用到的 User 层）不输出，减少页面层显隐列表噪音
  const rows = tableRows.filter((row) => row.kind !== KIND_OTHER || seenLayers.has(row.name))
  const known = new Set(rows.map((row) => row.name))
  for (const entry of seenLayers) {
    if (known.has(entry[0])) continue
    rows.push({ name: entry[0], kind: classifyLayer(entry[0]), index: 1000 + entry[1] })
  }
  rows.sort(compareLayerRows)
  return rows.map((row) => ({ name: row.name, kind: row.kind, visible: defaultLayerVisible(row.name, row.kind) }))
}

function readNetTable(root, sink) {
  const nets = []
  const byName = new Map()
  const byId = new Map()
  let nextId = 1
  const declarations = children(root, 'net')
  for (const node of declarations) {
    const id = num(node, 0)
    const name = atom(node, 1)
    if (id === 0 && name === '') continue
    if (id === null || typeof name !== 'string' || !name) {
      sink.add('net', '网络记录缺少编号或名称，已跳过')
      continue
    }
    if (byName.has(name) || byId.has(id)) {
      sink.add('net', '网络记录重复，无法确认编号与名称的映射')
      continue
    }
    const record = { id, name, padCount: 0 }
    nets.push(record)
    byName.set(name, record)
    byId.set(id, name)
    if (id >= nextId) nextId = id + 1
  }
  // 新格式可直接以名称引用网络。只要文件提供了编号表，仍按表核对所有引用。
  const nameOnly = !declarations.length && num(child(root, 'version'), 0) >= 20260000
  return { nets, byName, byId, nextId, nameOnly, implicitNotice: false }
}

function ensureNet(netTable, name, sink) {
  const existing = netTable.byName.get(name)
  if (existing) return existing
  if (!netTable.nameOnly && !netTable.implicitNotice && netTable.nets.length === 0) {
    netTable.implicitNotice = true
    sink.add('net', '文件没有网络表记录，网络按焊盘与过孔的引用建立')
  } else if (!netTable.nameOnly && !netTable.implicitNotice) {
    sink.add('net', '引用了未声明的网络 ' + name + '，已补充网络记录')
  }
  const record = { id: netTable.nextId, name, padCount: 0 }
  netTable.nextId += 1
  netTable.nets.push(record)
  netTable.byName.set(name, record)
  return record
}

function readNetName(netNode, { netTable, sink }) {
  if (!isNode(netNode)) return null
  const [id, label] = netNode.items
  if (typeof id === 'string' && netNode.items.length === 1) return id || null
  if (Number.isSafeInteger(id) && netNode.items.length <= 2) {
    const name = id === 0 ? '' : netTable.byId.get(id)
    if (name === undefined) {
      sink.add('net', '网络编号 ' + id + ' 未声明，已跳过编号映射')
      return typeof label === 'string' && label ? label : null
    }
    if (label === undefined || label === name) return name || null
  }
  sink.add('net', '网络引用格式或编号与名称不一致，已跳过该引用')
  return null
}

function zoneLayersOf(zone, copperLayers) {
  const entries = [...children(zone, 'layer'), ...children(zone, 'layers')]
  if (entries.length !== 1) return []
  const target = new Set()
  for (const value of entries[0].items) {
    if (value === '*.Cu') for (const name of copperLayers) target.add(name)
    else if (value === 'F&B.Cu') {
      target.add('F.Cu')
      target.add('B.Cu')
    } else if (copperLayers.includes(value)) target.add(value)
    else return []
  }
  return [...target].every((name) => copperLayers.includes(name)) ? [...target] : []
}

function zonePath(node) {
  const pts = children(node, 'pts')
  if (pts.length !== 1 || pts[0].items.length < 3) return null
  const points = []
  for (const point of pts[0].items) {
    if (point.name !== 'xy' || point.items.length !== 2 || !point.items.every(Number.isFinite)) return null
    const xy = roundPoint(point.items)
    if (points.at(-1)?.[0] !== xy[0] || points.at(-1)?.[1] !== xy[1]) points.push(xy)
  }
  if (points.length && points[0][0] === points.at(-1)[0] && points[0][1] === points.at(-1)[1]) points.pop()
  return points.length >= 3 ? points : null
}

function keepoutRules(node) {
  const rules = { tracks: false, vias: false, pads: false, copperpour: false, footprints: false }
  const seen = new Set()
  for (const entry of node.items) {
    if (!isNode(entry) || !Object.hasOwn(rules, entry.name) || seen.has(entry.name) ||
        entry.items.length !== 1 || !['allowed', 'not_allowed'].includes(entry.items[0])) return null
    seen.add(entry.name)
    rules[entry.name] = entry.items[0] === 'not_allowed'
  }
  return seen.size ? rules : null
}

function readZones(root, context) {
  const incomplete = () => {
    context.zoneIncomplete = true
    context.sink.add('zone', '铜区或禁布区的边界、图层或限制条件无法完整还原，请在原生工程复核')
  }
  for (const zone of children(root, 'zone')) {
    if (child(zone, 'keepout')) context.stats.keepouts += 1
    else context.stats.zones += 1
    const zoneLayers = zoneLayersOf(zone, context.copperLayerNames)
    const netName = readNetName(child(zone, 'net'), context) || atom(child(zone, 'net_name'), 0)
    const fills = children(zone, 'filled_polygon')
    const keepouts = children(zone, 'keepout')
    const keepout = keepouts.length === 1 ? keepoutRules(keepouts[0]) : null
    if (netName && !keepouts.length) ensureNet(context.netTable, netName, context.sink)
    const contours = children(zone, 'polygon').map(zonePath)
    if (!zoneLayers.length || contours.some((points) => !points) || (!contours.length && !fills.length) ||
        (keepouts.length && (!keepout || fills.length || child(zone, 'placement')))) {
      incomplete()
      continue
    }
    const filled = new Set()
    for (const fill of fills) {
      const layer = readLayerName(fill) || (zoneLayers.length === 1 ? zoneLayers[0] : null)
      const points = zonePath(fill)
      if (!points || !zoneLayers.includes(layer)) {
        incomplete()
        continue
      }
      context.markLayer(layer)
      filled.add(layer)
      const item = { t: 'zone', layer, points, fill: true }
      if (netName) item.net = netName
      context.buckets.zones.push(item)
    }
    // 禁布区没有填充记录；实际铜区则必须逐层核实，不能用一个已填充内层代替其他层。
    for (const layer of zoneLayers) {
      if (filled.has(layer)) continue
      if (!contours.length) {
        incomplete()
        continue
      }
      context.markLayer(layer)
      const item = { t: 'zone', layer, points: contours[0], fill: false }
      if (contours.length > 1) item.holes = contours.slice(1)
      if (keepout) item.keepout = keepout
      else if (netName) item.net = netName
      context.buckets.zones.push(item)
    }
  }
}

function readTracks(root, context) {
  for (const segment of children(root, 'segment')) {
    context.stats.segments += 1
    const layer = readLayerName(segment)
    const start = readPoint(child(segment, 'start'))
    const end = readPoint(child(segment, 'end'))
    const width = num(child(segment, 'width'), 0)
    if (!layer || !start || !end || width === null) {
      context.sink.add('segment', '走线记录缺少图层、端点或线宽，已跳过')
      continue
    }
    context.markLayer(layer)
    const netName = readNetName(child(segment, 'net'), context)
    if (netName) ensureNet(context.netTable, netName, context.sink)
    context.stats.trackLengthMm += Math.hypot(end[0] - start[0], end[1] - start[1])
    context.buckets.tracks.push({
      t: 'line',
      layer,
      x1: roundTo(start[0], 4),
      y1: roundTo(start[1], 4),
      x2: roundTo(end[0], 4),
      y2: roundTo(end[1], 4),
      width: roundTo(width, 4),
      cap: 'round',
      net: netName || '',
    })
  }
  for (const arcNode of children(root, 'arc')) {
    const layer = readLayerName(arcNode)
    const start = readPoint(child(arcNode, 'start'))
    const mid = readPoint(child(arcNode, 'mid'))
    const end = readPoint(child(arcNode, 'end'))
    const width = num(child(arcNode, 'width'), 0)
    if (!layer || !start || !mid || !end || width === null) {
      context.sink.add('arc', '弧形走线缺少图层、端点或线宽，已跳过')
      continue
    }
    context.markLayer(layer)
    const netName = readNetName(child(arcNode, 'net'), context)
    if (netName) ensureNet(context.netTable, netName, context.sink)
    const lengthMm = arcLengthMm(readArcGeometry(start, mid, end))
    context.stats.trackLengthMm += lengthMm
    context.buckets.tracks.push({
      t: 'arc',
      lengthMm,
      layer,
      sx: roundTo(start[0], 4),
      sy: roundTo(start[1], 4),
      mx: roundTo(mid[0], 4),
      my: roundTo(mid[1], 4),
      ex: roundTo(end[0], 4),
      ey: roundTo(end[1], 4),
      width: roundTo(width, 4),
      net: netName || '',
    })
  }
}

function readVias(root, context) {
  for (const viaNode of children(root, 'via')) {
    context.stats.vias += 1
    const at = readAt(viaNode)
    const size = num(child(viaNode, 'size'), 0)
    const drill = num(child(viaNode, 'drill'), 0)
    if (!at || size === null || drill === null) {
      context.sink.add('via', '过孔记录缺少位置、尺寸或孔径，已跳过')
      continue
    }
    if (drill > 0) context.stats.drillCount += 1
    const netName = readNetName(child(viaNode, 'net'), context)
    if (netName) ensureNet(context.netTable, netName, context.sink)
    const item = { t: 'via', layer: 'via', x: roundTo(at.x, 4), y: roundTo(at.y, 4), size: roundTo(size, 4), drill: roundTo(drill, 4) }
    if (netName) item.net = netName
    const viaLayers = readViaLayers(viaNode)
    if (viaLayers) item.layers = viaLayers
    const token = viaNode.items.find((value) => typeof value === 'string' && value !== 'locked')
    const outer = viaLayers?.filter((layer) => layer === 'F.Cu' || layer === 'B.Cu').length
    item.viaType = token === 'micro' ? 'micro' : outer === 0 ? 'buried' : outer === 1 ? 'blind' : 'through'
    // 旧文件的盲孔和埋孔共用 blind 标记，实体跨度始终取层对。
    if ((token && !['blind', 'buried', 'through'].includes(token)) ||
        (token === 'buried' && outer !== 0) || (token === 'blind' && outer === 2) ||
        ((!token || token === 'through') && outer !== 2) ||
        !viaLayers || child(viaNode, 'layers')?.items.length !== 2 || child(viaNode, 'padstack') ||
        atom(child(viaNode, 'remove_unused_layers'), 0) === 'yes') {
      item.customStack = true
      context.sink.add('via', '过孔类型或层对无法完整还原，请在原生编辑器中复核。')
    }
    context.buckets.vias.push(item)
  }
}

// 盲埋孔只写到起止铜层；缺记录时按通孔处理
function readViaLayers(node) {
  const layers = child(node, 'layers')
  if (!layers) return null
  const names = layers.items.filter((item) => typeof item === 'string' && item.endsWith('.Cu'))
  if (!names.length) return null
  return names.length > 1 ? [names[0], names[names.length - 1]] : [names[0], names[0]]
}

function processBoardGraphics(root, context) {
  for (const node of nodes(root)) {
    if (!node.name.startsWith('gr_')) continue
    const kind = node.name.slice(3)
    const layer = readLayerName(node)
    if (!layer) {
      context.sink.add(node.name, '缺少图层记录，已跳过')
      continue
    }
    if (kind === 'curve') {
      context.sink.add(node.name, '曲线图元暂不支持，已跳过')
      continue
    }
    if (kind === 'text') {
      if (isHidden(node)) continue
      const rawText = atom(node, 0)
      if (typeof rawText !== 'string') {
        context.sink.add('gr_text', '缺少文本内容，已跳过')
        continue
      }
      const at = readAt(node)
      if (!at) {
        context.sink.add('gr_text', '缺少位置记录，已跳过')
        continue
      }
      const style = readTextStyle(node)
      context.markLayer(layer)
      context.buckets.texts.push(buildTextItem({ layer, x: at.x, y: at.y, text: rawText, angle: at.angle, height: style.height, thickness: style.thickness, align: style.align }))
      continue
    }
    const geometry = readGraphicGeometry(node, kind)
    if (!geometry) {
      context.sink.add(node.name, '图元几何不完整或类型不支持，已跳过')
      continue
    }
    context.markLayer(layer)
    const item = renderGraphicItem(geometry, layer, {
      width: readStrokeWidth(node, DEFAULT_GRAPHIC_WIDTH_MM),
      fill: readFill(node),
      transform: null,
      axisAligned: true,
    })
    if (item) context.buckets.boardGraphics.push(item)
    if (layer === 'Edge.Cuts') addOutlineGeometry(context.outline, geometry, null)
  }
}

function warnUnknownTopLevel(root, context) {
  for (const node of nodes(root)) {
    if (node.name.startsWith('gr_')) continue
    if (KNOWN_TOP_LEVEL.has(node.name)) continue
    context.sink.add('记录 ' + node.name, '未识别的顶层记录，已跳过')
  }
}

function readFootprintFields(node) {
  let ref = ''
  let value = ''
  const properties = new Map()
  for (const property of children(node, 'property')) {
    const name = atom(property, 0)
    const text = atom(property, 1)
    if (typeof text !== 'string' || !text) continue
    if (name === 'Reference' && !ref) ref = text
    else if (name === 'Value' && !value) value = text
    else properties.set(name, text)
  }
  for (const textNode of children(node, 'fp_text')) {
    const kind = atom(textNode, 0)
    const text = atom(textNode, 1)
    if (typeof text !== 'string' || !text) continue
    if (kind === 'reference' && !ref) ref = text
    else if (kind === 'value' && !value) value = text
  }
  return { ref, value, ...readPartFields(properties) }
}

function readFootprintAttributes(node) {
  const attributes = new Set()
  const attr = child(node, 'attr')
  if (attr) {
    for (const item of attr.items) {
      if (typeof item === 'string') attributes.add(item)
    }
  }
  return attributes
}

function normalizeAngle(angle) {
  const value = ((angle % 360) + 360) % 360
  return value
}

function substituteFootprintText(text, footprint) {
  return String(text)
    .split(PLACEHOLDER_REFERENCE).join(footprint.ref || '')
    .split(PLACEHOLDER_VALUE).join(footprint.value || '')
    .split(PLACEHOLDER_FOOTPRINT).join(footprint.libId || '')
}

function addFootprintTextItem(node, footprint, transform, context, defaultText, role) {
  if (isHidden(node)) return
  const rawText = defaultText === undefined ? atom(node, 1) : defaultText
  if (typeof rawText !== 'string' || !rawText) {
    context.sink.add('fp_text', '缺少文本内容，已跳过')
    return
  }
  const layer = readLayerName(node)
  if (!layer) {
    context.sink.add('fp_text', '缺少图层记录，已跳过')
    return
  }
  const at = readAt(node)
  if (!at) {
    context.sink.add('fp_text', '缺少位置记录，已跳过')
    return
  }
  const [x, y] = transform(at.x, at.y)
  const style = readTextStyle(node)
  context.markLayer(layer)
  context.buckets.texts.push(buildTextItem({
    layer,
    x,
    y,
    text: substituteFootprintText(rawText, footprint),
    ref: footprint.ref,
    role,
    angle: at.angle,
    height: style.height,
    thickness: style.thickness,
    align: style.align,
  }))
}

function processFootprintProperty(node, footprint, transform, context) {
  const name = atom(node, 0)
  if (name !== 'Reference' && name !== 'Value') return
  const text = atom(node, 1)
  if (typeof text !== 'string' || !text) return
  addFootprintTextItem(node, footprint, transform, context, text, name === 'Reference' ? 'reference' : 'value')
}

function processFootprintText(node, footprint, transform, context) {
  const kind = String(atom(node, 0) || '').toLowerCase()
  const role = kind === 'reference' ? 'reference' : kind === 'value' ? 'value' : 'user'
  addFootprintTextItem(node, footprint, transform, context, undefined, role)
}

function processFootprintGraphic(node, footprint, context, transform, axisAligned) {
  const kind = node.name.slice(3)
  if (kind === 'curve') {
    context.sink.add('fp_curve', '封装曲线图元暂不支持，已跳过')
    return
  }
  const layer = readLayerName(node)
  if (!layer) {
    context.sink.add(node.name, '封装图元缺少图层记录，已跳过')
    return
  }
  const geometry = readGraphicGeometry(node, kind)
  if (!geometry) {
    context.sink.add(node.name, '封装图元几何不完整或类型不支持，已跳过')
    return
  }
  context.markLayer(layer)
  const item = renderGraphicItem(geometry, layer, {
    width: readStrokeWidth(node, DEFAULT_GRAPHIC_WIDTH_MM),
    fill: readFill(node),
    transform,
    axisAligned,
  })
  if (item) {
    if (footprint.ref) item.ref = footprint.ref
    context.buckets.footprintGraphics.push(item)
    if (/\.(?:SilkS|Silkscreen)$/.test(layer)) includeBBox(footprint, item)
    else if (/\.CrtYd$/.test(layer)) includeBBox(footprint, item, 'courtyardBBox')
  }
  if (layer === 'Edge.Cuts') addOutlineGeometry(context.outline, geometry, transform)
}

function readPadLayers(node) {
  const layersNode = child(node, 'layers')
  if (!layersNode) return []
  const names = []
  for (const item of layersNode.items) {
    if (typeof item === 'string' && item) names.push(item)
  }
  return names
}

function expandPadCopperLayers(names, context) {
  const result = []
  const add = (name) => {
    if (!result.includes(name)) result.push(name)
  }
  for (const name of names) {
    if (name === '*.Cu') {
      const all = context.copperLayerNames.length ? context.copperLayerNames : ['F.Cu', 'B.Cu']
      for (const copper of all) add(copper)
    } else if (name.endsWith('.Cu')) {
      add(name)
    }
  }
  return result
}

function readDrillMm(node) {
  const drill = child(node, 'drill')
  if (!drill) return null
  const numbers = []
  for (const item of drill.items) {
    if (typeof item === 'number') numbers.push(item)
  }
  if (!numbers.length) return null
  if (atom(drill, 0) === 'oval') {
    const width = numbers[0]
    const height = numbers.length > 1 ? numbers[1] : numbers[0]
    return roundTo(Math.min(width, height), 4)
  }
  return roundTo(numbers[0], 4)
}

function readRoundrectRatio(node) {
  const ratio = num(child(node, 'roundrect_rratio'), 0)
  if (ratio === null) return 0.25
  return Math.min(Math.max(ratio, 0), 0.5)
}

function normalizePadShape(shape, context) {
  if (PAD_SHAPES.includes(shape)) return shape
  context.sink.add('pad', '未识别的焊盘形状 ' + shape + '，按矩形处理')
  return 'rect'
}

function processPad(node, footprint, transform, context) {
  const pinRaw = atom(node, 0)
  const pin = pinRaw === null ? '' : String(pinRaw)
  const padType = String(atom(node, 1) === null ? '' : atom(node, 1))
  const mechanical = padType === 'np_thru_hole'
  const shape = String(atom(node, 2) === null ? 'rect' : atom(node, 2))
  const at = readAt(node)
  if (!at) {
    context.sink.add('pad', '焊盘缺少位置记录，已跳过')
    return
  }
  const size = child(node, 'size')
  const width = num(size, 0)
  const heightNode = num(size, 1)
  const height = heightNode === null ? width : heightNode
  if (width === null || height === null || width <= 0 || height <= 0) {
    context.sink.add('pad', '焊盘尺寸缺失或不合法，已跳过')
    return
  }
  const [x, y] = transform(at.x, at.y)
  // 封装 3D 预览需要每个封装的大致包围盒：用焊盘中心 ± 半对角线近似（旋转/多边形都偏保守）。
  const extent = Math.max(width, height) / 2
  if (!footprint.bbox) footprint.bbox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  footprint.bbox.minX = Math.min(footprint.bbox.minX, x - extent)
  footprint.bbox.minY = Math.min(footprint.bbox.minY, y - extent)
  footprint.bbox.maxX = Math.max(footprint.bbox.maxX, x + extent)
  footprint.bbox.maxY = Math.max(footprint.bbox.maxY, y + extent)
  const netName = readNetName(child(node, 'net'), context)
  const drill = readDrillMm(node)
  if ((padType === 'thru_hole' || padType === 'np_thru_hole') && drill !== null && drill > 0) {
    context.stats.drillCount += 1
  }
  // 钢网开口不参与电气统计，非金属化孔即使没有声明铜层也必须保留为贯穿障碍物。
  const copperLayers = expandPadCopperLayers(mechanical ? ['*.Cu'] : readPadLayers(node), context)
  if (!copperLayers.length) {
    if (pin || netName) context.sink.add('pad', '无铜层的焊盘带有引脚或网络，已跳过该电气记录')
    return
  }
  const normalizedShape = normalizePadShape(shape, context)
  if (!mechanical) {
    context.stats.pads += 1
    if (netName) ensureNet(context.netTable, netName, context.sink).padCount += 1
  }
  if (pin && !mechanical) {
    context.pins.push({
      ref: footprint.ref,
      pin,
      net: netName,
      x: roundTo(x, 4),
      y: roundTo(y, 4),
      layer: copperLayers[0],
      drill: drill === null ? 0 : drill,
    })
  }
  for (const layer of copperLayers) context.markLayer(layer)
  const through = padType === 'thru_hole' || mechanical
  const rx = normalizedShape === 'roundrect' ? roundTo(Math.min(width, height) * readRoundrectRatio(node), 4) : null
  // 通孔焊盘只输出一个图元（避免客户端按层重复绘制），层锚定在 F.Cu，外观由 through 标记贯通
  const primaryLayer = copperLayers.includes('F.Cu') ? 'F.Cu' : copperLayers[0]
  const item = {
    t: 'pad',
    footprintIndex: context.footprints.length - 1,
    layer: primaryLayer,
    x: roundTo(x, 4),
    y: roundTo(y, 4),
    w: roundTo(width, 4),
    h: roundTo(height, 4),
    shape: normalizedShape,
  }
  if (through) item.through = true
  if (mechanical) item.plated = false
  if (atom(child(node, 'drill'), 0) === 'oval') item.drillSlot = true
  if (child(node, 'drill', 'offset')) item.drillOffset = true
  if (child(node, 'padstack')) item.customStack = true
  if (at.angle) item.angle = roundTo(-at.angle, 4)
  if (rx !== null) item.rx = rx
  if (drill !== null) item.drill = drill
  if (netName && !mechanical) item.net = netName
  if (pin && !mechanical) item.pin = pin
  if (footprint.ref) item.ref = footprint.ref
  context.buckets.pads.push(item)
}

function processFootprint(node, context) {
  context.stats.footprints += 1
  const libIdRaw = atom(node, 0)
  const libId = typeof libIdRaw === 'string' ? libIdRaw : ''
  const at = readAt(node)
  if (!at) {
    context.sink.add('footprint', '封装缺少位置记录，已跳过')
    return
  }
  const layer = readLayerName(node) || 'F.Cu'
  const fields = readFootprintFields(node)
  const attributes = readFootprintAttributes(node)
  const footprint = {
    ...fields,
    modelSourceIndex: context.stats.footprints - 1,
    dnp: attributes.has('dnp'),
    boardOnly: attributes.has('board_only'),
    excludeFromBom: attributes.has('exclude_from_bom'),
    libId,
    x: roundTo(at.x, 4),
    y: roundTo(at.y, 4),
    angle: roundTo(at.angle, 4),
    layer,
  }
  const models = children(node, 'model').filter((entry) => !child(entry, 'hide') && atom(entry, 1) !== 'hide')
  if (models.length === 0 && child(node, 'model')) footprint.modelHidden = true
  if (models.length) {
    footprint.hasModel = true
    footprint.hasLocalModel = models.some((entry) => /\.(?:stp|step|wrl)$/i.test(atom(entry, 0)) && !/^[a-z]+:\/\//i.test(atom(entry, 0)))
  }
  context.footprints.push(footprint)
  const pads = children(node, 'pad')
  if (pads.length && pads.every((pad) => atom(pad, 1) === 'np_thru_hole')) footprint.mechanicalOnly = true
  if (fields.ref && !footprint.mechanicalOnly && !attributes.has('board_only') && !fields.ref.startsWith('#')) {
    context.stats.componentCount += 1
  }
  const transform = makeTransform(at)
  const axisAligned = normalizeAngle(at.angle) === 0
  for (const item of node.items) {
    if (!isNode(item)) continue
    const name = item.name
    if (name === 'pad') processPad(item, footprint, transform, context)
    else if (name === 'zone') {
      context.zoneIncomplete = true
      context.sink.add('footprint.zone', '封装内铜区限制请在原生工程复核')
    }
    else if (name === 'property') processFootprintProperty(item, footprint, transform, context)
    else if (name === 'fp_text') processFootprintText(item, footprint, transform, context)
    else if (name.startsWith('fp_')) processFootprintGraphic(item, footprint, context, transform, axisAligned)
  }
  if (footprint.bbox && Number.isFinite(footprint.bbox.minX)) {
    footprint.bbox = {
      x: roundTo(footprint.bbox.minX, 4),
      y: roundTo(footprint.bbox.minY, 4),
      w: roundTo(footprint.bbox.maxX - footprint.bbox.minX, 4),
      h: roundTo(footprint.bbox.maxY - footprint.bbox.minY, 4),
    }
    if (!(footprint.bbox.w > 0) || !(footprint.bbox.h > 0)) delete footprint.bbox
  } else {
    delete footprint.bbox
  }
  for (const key of ['silkBBox', 'courtyardBBox']) {
    const box = finalizeBBox(footprint[key])
    if (box) footprint[key] = box
    else delete footprint[key]
  }
}

function readStackup(root, copperNames, thicknessMm, sink) {
  const stackupNode = child(root, 'setup', 'stackup')
  if (stackupNode) {
    const rows = []
    for (const node of nodes(stackupNode)) {
      if (node.name !== 'layer') continue
      const nameRaw = atom(node, 0)
      if (typeof nameRaw !== 'string' || !nameRaw) continue
      const layerName = nameRaw
      const typeValue = String(atom(child(node, 'type'), 0) === null ? '' : atom(child(node, 'type'), 0)).toLowerCase()
      let layerType = null
      if (typeValue.includes('copper') || layerName.endsWith('.Cu')) layerType = 'copper'
      else if (typeValue.includes('core') || typeValue.includes('prepreg') || layerName.toLowerCase().indexOf('dielectric') === 0) layerType = 'dielectric'
      if (!layerType) continue
      const row = { name: layerName, type: layerType, source: 'file' }
      const thickness = num(child(node, 'thickness'), 0)
      if (thickness !== null) row.thicknessMm = roundTo(thickness, 4)
      const er = num(child(node, 'epsilon_r'), 0)
      if (er !== null && layerType === 'dielectric') row.er = er
      if (children(node, 'thickness').length > 1 || children(node, 'epsilon_r').length > 1 || node.items.includes('addsublayer')) row.composite = true
      rows.push(row)
    }
    const hasCopper = rows.some((row) => row.type === 'copper')
    const hasDielectric = rows.some((row) => row.type === 'dielectric')
    if (hasCopper && hasDielectric) return rows
    if (rows.length) sink.add('setup.stackup', '叠层记录缺少铜层或介质层厚度，已改用默认叠层估算')
  }
  return defaultStackup(copperNames, thicknessMm)
}

function defaultStackup(copperNames, thicknessMm) {
  if (!copperNames.length) return []
  const names = copperNames
  const rows = []
  const gapCount = Math.max(names.length - 1, 0)
  const dielectricTotal = Math.max(thicknessMm - names.length * DEFAULT_COPPER_THICKNESS_MM, 0)
  const dielectricEach = gapCount ? dielectricTotal / gapCount : 0
  for (let index = 0; index < names.length; index += 1) {
    rows.push({ name: names[index], type: 'copper', thicknessMm: roundTo(DEFAULT_COPPER_THICKNESS_MM, 4), source: 'default' })
    if (index < names.length - 1) {
      rows.push({ name: 'Dielectric ' + (index + 1), type: 'dielectric', thicknessMm: roundTo(dielectricEach, 4), source: 'default' })
    }
  }
  return rows
}

function readMeta(root, thicknessMm) {
  const paperNode = child(root, 'paper')
  const paperValue = atom(paperNode, 0)
  const generatorValue = atom(child(root, 'generator'), 0)
  const formatValue = atom(child(root, 'version'), 0)
  const generatorVersionValue = atom(child(root, 'generator_version'), 0)
  const titleValue = atom(child(root, 'title_block', 'title'), 0)
  return {
    formatVersion: formatValue === null ? '' : String(formatValue),
    generator: generatorValue === null ? '' : String(generatorValue),
    generatorVersion: generatorVersionValue === null ? '' : String(generatorVersionValue),
    title: titleValue === null ? '' : String(titleValue),
    paper: paperValue === null ? '' : String(paperValue),
    thicknessMm,
    bboxSource: 'Edge.Cuts 图元几何外接矩形，不含线宽与器件外框',
  }
}

/**
 * 解析 .kicad_pcb 文本。
 * @param {string} text 文件内容
 * @param {{ maxWarnings?: number }} [options]
 * @returns {{ board: Record<string, unknown>, pcb: Record<string, unknown>, warnings: string[], meta: Record<string, unknown> }}
 */
export function parseKicadPcb(text, options = {}) {
  const source = typeof text === 'string' ? text : String(text === null || text === undefined ? '' : text)
  if (!source.trim()) throw new Error('PCB 文件内容为空，无法解析。')
  let root
  try {
    root = parseSexpr(source)
  } catch (error) {
    throw new Error('PCB 文件无法解析，请确认文件完整且为可识别的 KiCad 工程文件。')
  }
  if (root.name !== 'kicad_pcb') {
    throw new Error('不是有效的 KiCad PCB 文件。')
  }

  const sink = createWarningSink(normalizeWarningLimit(options.maxWarnings))
  const layerRows = readLayerTable(root, sink)
  const copperLayerNames = layerRows.filter((row) => row.kind === KIND_COPPER).map((row) => row.name)
  const netTable = readNetTable(root, sink)
  const seenLayers = new Map()
  const context = {
    sink,
    copperLayerNames,
    netTable,
    seenLayers,
    markLayer(name) {
      if (name && !seenLayers.has(name)) seenLayers.set(name, seenLayers.size)
    },
    stats: { footprints: 0, pads: 0, segments: 0, vias: 0, zones: 0, keepouts: 0, drillCount: 0, trackLengthMm: 0, componentCount: 0 },
    outline: createOutlineCollector(),
    footprints: [],
    pins: [],
    buckets: { zones: [], tracks: [], vias: [], pads: [], footprintGraphics: [], boardGraphics: [], texts: [] },
  }

  readZones(root, context)
  readTracks(root, context)
  readVias(root, context)
  for (const footprintNode of children(root, 'footprint')) processFootprint(footprintNode, context)
  processBoardGraphics(root, context)
  warnUnknownTopLevel(root, context)

  const layers = finalizeLayers(layerRows, seenLayers)
  const copperCount = layers.filter((layer) => layer.kind === KIND_COPPER).length
  const thicknessRaw = num(child(root, 'general', 'thickness'), 0)
  const thicknessMm = thicknessRaw === null ? DEFAULT_THICKNESS_MM : roundTo(thicknessRaw, 4)
  if (thicknessRaw === null) sink.add('general', '缺少板厚记录，按 ' + DEFAULT_THICKNESS_MM + ' mm 处理')
  const stackup = readStackup(root, layers.filter((layer) => layer.kind === KIND_COPPER).map((layer) => layer.name), thicknessMm, sink)
  const outline = context.outline.finalize()
  if (!outline.hasOutline) sink.add('Edge.Cuts', '未找到板框图元，板框尺寸与闭合检查不可用')
  const areaMm2 = outline.hasOutline ? roundTo(outline.bbox.w * outline.bbox.h, 2) : 0
  const meta = readMeta(root, thicknessMm)

  const stats = {
    footprints: context.stats.footprints,
    pads: context.stats.pads,
    segments: context.stats.segments,
    vias: context.stats.vias,
    zones: context.stats.zones,
    keepouts: context.stats.keepouts,
    nets: netTable.nets.length,
    trackLengthMm: roundTo(context.stats.trackLengthMm, 3),
    drillCount: context.stats.drillCount,
    componentCount: context.stats.componentCount,
  }

  const board = {
    bbox: outline.bbox,
    areaMm2,
    thicknessMm,
    copperLayerCount: copperCount,
    layers,
    stackup,
    outlineClosed: outline.outlineClosed,
    stats,
    // 兼容字段：model.js 会把生成器与格式版本带到 project 上
    generator: meta.generator,
    formatVersion: meta.formatVersion,
  }

  const pcb = {
    ...(context.zoneIncomplete ? { zoneIncomplete: true } : {}),
    items: []
      .concat(context.buckets.zones)
      .concat(context.buckets.tracks)
      .concat(context.buckets.vias)
      .concat(context.buckets.pads)
      .concat(context.buckets.footprintGraphics)
      .concat(context.buckets.boardGraphics)
      .concat(context.buckets.texts),
    footprints: context.footprints,
    nets: netTable.nets
      .map((record) => ({ id: record.id, name: record.name, padCount: record.padCount }))
      .sort((first, second) => first.id - second.id),
    pins: context.pins,
  }

  return { board, pcb, warnings: sink.drain(), meta }
}

/**
 * 读取并解析 .kicad_pcb 文件。
 * @param {string} filePath 绝对或相对路径
 * @param {{ maxWarnings?: number }} [options]
 */
export async function loadKicadPcb(filePath, options = {}) {
  const target = path.resolve(String(filePath))
  const stat = await fs.promises.stat(target)
  if (!stat.isFile()) throw new Error('PCB 路径不是文件：' + target)
  if (stat.size > MAX_FILE_BYTES) throw new Error('PCB 文件超过 ' + MAX_FILE_BYTES + ' 字节上限，已拒绝读取。')
  return parseKicadPcb(await fs.promises.readFile(target, 'utf8'), options)
}
