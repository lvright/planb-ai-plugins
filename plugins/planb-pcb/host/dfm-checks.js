// 装配与可制造性检查：在电气 DRC 之外，检查模组下方铜、过孔与焊盘、功率线宽、
// 连接器返修空间和位号丝印位置。判定只使用已解析的板级几何，不推断原理图意图。
import { copperDistance, copperGeometry } from './copper-geometry.js'
import { INDUSTRY_PROFILE } from './design-profile.js'

const EPS = 1e-6
const DEFAULT_MIN_VIA_PAD_CLEARANCE = 0.25
const DEFAULT_MIN_TRACE_PAD_CLEARANCE = 0.2
const DEFAULT_CONNECTOR_REWORK_CLEARANCE = 2
const DEFAULT_REFERENCE_MAX_DISTANCE = 4
const MAX_FINDINGS = 2048
const MAX_CLEARANCE_PAIRS = 2000000

const MODULE_RE = /(?:ESP32(?:-[A-Z0-9]+)?[-_ ]?(?:MINI|WROOM|WROVER|SOLO|WROOM-32|S3-MINI)|ESP8266|ESP32-S3|ESP32-C3|WROOM|WROVER|RAK\d{4}|nRF52|NRF52|SIM7600|SIM800|A7670|EC20|无线模组|WiFi模组|Wi-Fi模组|通信模组)/i
const MODULE_BODY_SPECS = [
  { name: 'ESP32-S3-MINI-1', re: /ESP32-S3-MINI-1/i, w: 15.4, h: 20.5, pins: 65 },
  { name: 'ESP32-S3-WROOM', re: /ESP32-S3-WROOM/i, w: 18, h: 25.5, pins: 41 },
  { name: 'ESP32-WROOM', re: /ESP32(?:-S2)?-WROOM/i, w: 18, h: 25.5, pins: 38 },
  { name: 'ESP32-WROVER', re: /ESP32(?:-S2)?-WROVER/i, w: 18, h: 25.5, pins: 38 },
  { name: 'ESP32-C3-MINI-1', re: /ESP32-C3-MINI/i, w: 13.2, h: 16.6, pins: 53 },
]
const CONNECTOR_RE = /(?:USB|TYPE-?C|MICRO-?USB|MINI-?USB|JST|HEADER|PINROW|CONN|TERMINAL|SMA|RJ45|排针|排母|端子|连接器)/i
const PASSIVE_REF_RE = /^(?:R|C|L|D|FB|F|RV|RT|NTC|PTC)\d/i
const IC_RE = /(?:qfn|dfn|qfp|soic|sop|tssop|bga|lqfp|sot-?223|to-?252)/i
const CRYSTAL_RE = /(?:crystal|resonator|hc-?49|3225|2520|2016)/i
const EXTERNAL_CONNECTOR_RE = /(?:rj45|usb|type-?c|jst|terminal|sma|barrel|dc-?jack)/i
const POWER_NET_RE = /(?:^|[^A-Z0-9])(?:VBUS|VUSB|VIN|VCC|VDD|VDD3P3|VBAT|PWR|V\+|V-|5V|3V3|3\.3V|12V|24V|1V8|1\.8V)(?:$|[^A-Z0-9])/i
const USB_POWER_RE = /(?:VBUS|VUSB|USB.?5V|(?:^|[^0-9])5V(?:$|[^0-9]))/i
const LOW_VOLTAGE_RE = /(?:3V3|3\.3V|VDD3P3|1V8|1\.8V)/i
const GROUND_RE = /(?:GND|AGND|DGND|PGND|VSS|GROUND)/i

function round(value) {
  return Number(Number(value).toFixed(4))
}

function number(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function threshold(value, fallback) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function bboxCenter(box) {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

function boxOfItem(item) {
  if (!item) return null
  if (item.t === 'line') {
    const half = Math.max(0, Number(item.width) || 0) / 2
    return {
      x: Math.min(item.x1, item.x2) - half,
      y: Math.min(item.y1, item.y2) - half,
      w: Math.abs(item.x2 - item.x1) + half * 2,
      h: Math.abs(item.y2 - item.y1) + half * 2,
    }
  }
  if (item.t === 'arc') {
    const half = Math.max(0, Number(item.width) || 0) / 2
    const xs = [item.sx, item.mx, item.ex]
    const ys = [item.sy, item.my, item.ey]
    return { x: Math.min(...xs) - half, y: Math.min(...ys) - half, w: Math.max(...xs) - Math.min(...xs) + half * 2, h: Math.max(...ys) - Math.min(...ys) + half * 2 }
  }
  if (item.t === 'rect') return { x: item.x, y: item.y, w: item.w, h: item.h }
  if (item.t === 'circle') return { x: item.cx - item.r, y: item.cy - item.r, w: item.r * 2, h: item.r * 2 }
  if (item.t === 'pad') {
    const half = Math.max(item.w, item.h) / 2
    return { x: item.x - half, y: item.y - half, w: half * 2, h: half * 2 }
  }
  if (item.t === 'via') {
    const half = Math.max(item.size, item.drill || 0) / 2
    return { x: item.x - half, y: item.y - half, w: half * 2, h: half * 2 }
  }
  if (item.t === 'poly' && Array.isArray(item.points)) {
    const xs = item.points.map((point) => Number(point[0])).filter(Number.isFinite)
    const ys = item.points.map((point) => Number(point[1])).filter(Number.isFinite)
    if (!xs.length || !ys.length) return null
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
  }
  return null
}

function bodyBoxOf(footprint) {
  if (!footprint) return null
  for (const key of ['courtyardBBox', 'silkBBox', 'bbox']) {
    const box = footprint[key]
    if (box && Number(box.w) > 0 && Number(box.h) > 0) return box
  }
  return null
}

function silkBoxOf(footprint) {
  if (!footprint) return null
  for (const key of ['silkBBox', 'courtyardBBox', 'bbox']) {
    const box = footprint[key]
    if (box && Number(box.w) > 0 && Number(box.h) > 0) return box
  }
  return null
}

function insideBox(point, box, inset = 0) {
  return point.x > box.x + inset && point.x < box.x + box.w - inset &&
    point.y > box.y + inset && point.y < box.y + box.h - inset
}

function pointInBox(point, box) {
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h
}

function segmentHitsBox(a, b, box) {
  if (pointInBox(a, box) || pointInBox(b, box)) return true
  const edges = [
    [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }],
    [{ x: box.x + box.w, y: box.y }, { x: box.x + box.w, y: box.y + box.h }],
    [{ x: box.x + box.w, y: box.y + box.h }, { x: box.x, y: box.y + box.h }],
    [{ x: box.x, y: box.y + box.h }, { x: box.x, y: box.y }],
  ]
  return edges.some(([c, d]) => segmentsIntersect(a, b, c, d))
}

function segmentsIntersect(a, b, c, d) {
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)
  const first = cross(a, b, c)
  const second = cross(a, b, d)
  const third = cross(c, d, a)
  const fourth = cross(c, d, b)
  return ((first > EPS && second < -EPS) || (first < -EPS && second > EPS)) &&
    ((third > EPS && fourth < -EPS) || (third < -EPS && fourth > EPS))
}

function boxDistance(first, second) {
  const dx = Math.max(0, first.x - (second.x + second.w), second.x - (first.x + first.w))
  const dy = Math.max(0, first.y - (second.y + second.h), second.y - (first.y + first.h))
  return Math.hypot(dx, dy)
}

function boxOverlap(first, second) {
  return first.x < second.x + second.w && first.x + first.w > second.x &&
    first.y < second.y + second.h && first.y + first.h > second.y
}

function expandBox(box, amount) {
  return { x: box.x - amount, y: box.y - amount, w: box.w + amount * 2, h: box.h + amount * 2 }
}

function textBoxOf(item) {
  const height = Math.max(0.4, Number(item.height) || 1)
  const width = Math.max(height, String(item.text || '').length * height * 0.56)
  let x = Number(item.x) - width / 2
  if (item.align === 'left') x = Number(item.x)
  else if (item.align === 'right') x = Number(item.x) - width
  return { x, y: Number(item.y) - height * 0.7, w: width, h: height * 1.4 }
}

function sameCopperLayer(item, layer) {
  if (!layer) return true
  if (item.through) return true
  if (item.t === 'via') return !item.layers?.length || item.layers.includes(layer)
  return item.layer === layer
}

function isModule(footprint) {
  const text = [footprint.ref, footprint.value, footprint.libId].filter(Boolean).join(' ')
  return MODULE_RE.test(text)
}

function isConnector(footprint) {
  if (/^(?:U|IC|D|Q|R|C|L|FB|F|TVS)\d/i.test(footprint.ref || '')) return false
  const text = [footprint.ref, footprint.value, footprint.libId].filter(Boolean).join(' ')
  return CONNECTOR_RE.test(text) || /^(?:J|CN|USB|CON)\d/i.test(String(footprint.ref || ''))
}

function isPassive(footprint) {
  return PASSIVE_REF_RE.test(String(footprint.ref || ''))
}

function isGround(net) {
  return GROUND_RE.test(String(net || ''))
}

export function powerWidthFor(net) {
  const name = String(net || '')
  if (!POWER_NET_RE.test(name) || GROUND_RE.test(name)) return 0
  if (USB_POWER_RE.test(name)) return 0.8
  if (LOW_VOLTAGE_RE.test(name)) return 0.6
  return 0.5
}

function centerOfBox(box) {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

function nearestEdgeDistance(box, boardBox) {
  if (!boardBox || !(Number(boardBox.w) > 0)) return Infinity
  return Math.min(
    box.x - boardBox.x,
    boardBox.x + boardBox.w - (box.x + box.w),
    box.y - boardBox.y,
    boardBox.y + boardBox.h - (box.y + box.h),
  )
}

function polygonArea(points) {
  if (!Array.isArray(points) || points.length < 3) return 0
  let area = 0
  for (let index = 0; index < points.length; index++) {
    const [x1, y1] = points[index]
    const [x2, y2] = points[(index + 1) % points.length]
    area += x1 * y2 - x2 * y1
  }
  return Math.abs(area) / 2
}

function finding(rule, level, title, detail, refs, location, count = 1) {
  return {
    id: rule + (location ? '-' + Math.round(location.x * 100) + '-' + Math.round(location.y * 100) : ''),
    rule,
    level,
    title,
    detail,
    refs: [...new Set(refs.filter(Boolean))],
    count,
    ...location ? { location } : {},
  }
}

function moduleChecks(items, footprints, board) {
  const findings = []
  const modules = footprints.filter(isModule)
  for (const module of modules) {
    const body = bodyBoxOf(module)
    if (!body || body.w < 4 || body.h < 4) continue
    const spec = MODULE_BODY_SPECS.find((item) => item.re.test([module.value, module.libId, module.ref].filter(Boolean).join(' ')))
    if (spec) {
      const padCount = items.filter((item) => item && item.t === 'pad' && item.ref === module.ref).length
      if (body.w < spec.w * 0.65 && body.h < spec.h * 0.65) {
        findings.push(finding(
          'module-footprint-mismatch',
          'error',
          '射频模组封装尺寸异常',
          (module.ref || '模组') + ' 的封装外框只有 ' + round(body.w) + '×' + round(body.h) + ' mm（' + padCount + ' 个焊盘），而 ' + spec.name + ' 应为 ' + spec.w + '×' + spec.h + ' mm（' + spec.pins + ' 脚）。这通常是专用封装缺失后按引脚数生成了通用芯片封装；请换用官方/专用封装后再布局布线。',
          [module.ref],
          { ...bboxCenter(body), layer: module.layer, net: '' },
        ))
      }
    }
    const inset = Math.min(0.5, Math.min(body.w, body.h) / 4)
    const crossing = []
    const underVias = []
    for (const item of items) {
      if (!item) continue
      if (item.t === 'line' || item.t === 'arc') {
        if (item.layer !== module.layer) continue
        if (!item.net || isGround(item.net)) continue
        if (item.t === 'line' && segmentHitsBox(
          { x: item.x1, y: item.y1 }, { x: item.x2, y: item.y2 },
          { x: body.x + inset, y: body.y + inset, w: Math.max(0, body.w - inset * 2), h: Math.max(0, body.h - inset * 2) },
        )) crossing.push(item)
      } else if (item.t === 'via' && insideBox(item, body, inset * 0.5) && !isGround(item.net)) {
        underVias.push(item)
      }
    }
    if (crossing.length || underVias.length) {
      const worst = crossing[0] || underVias[0]
      findings.push(finding(
        'module-copper-under-body',
        'warn',
        '射频模组下方有铜',
        (module.ref || '模组') + ' 的本体投影内发现 ' + crossing.length + ' 段顶层信号走线和 ' + underVias.length + ' 个信号过孔。模组下方应保持完整地平面，信号线从焊盘外侧扇出后换层，避免影响天线与射频性能。',
        [module.ref], { x: worst.x ?? worst.x1, y: worst.y ?? worst.y1, layer: module.layer, net: worst.net || '' },
        crossing.length + underVias.length,
      ))
    }
    if (board && Number(board.bbox?.w) > 0 && Number(board.bbox?.h) > 0) {
      const box = board.bbox
      const distance = Math.min(
        body.x - box.x, box.x + box.w - (body.x + body.w),
        body.y - box.y, box.y + box.h - (body.y + body.h),
      )
      if (distance > 6) {
        const center = bboxCenter(body)
        findings.push(finding(
          'module-antenna-edge',
          'warn',
          '射频模组离板边较远',
          (module.ref || '模组') + ' 的本体距最近板边约 ' + round(distance) + ' mm。带板载天线的模组应把天线端伸出板边或靠近板边，并在天线前方保留至少 15 mm 净空；请按模组 datasheet 确认天线朝向。',
          [module.ref], { x: center.x, y: center.y, layer: module.layer, net: '' },
        ))
      }
    }
  }
  return findings
}

function viaPadChecks(items, pads, layers, minimum) {
  const vias = items.filter((item) => item && item.t === 'via')
  const findings = []
  let pairs = 0
  for (const via of vias) {
    let worst = null
    const viaBox = boxOfItem(via)
    for (const pad of pads) {
      if (!pad || pad.plated === false) continue
      if (!layers.some((layer) => sameCopperLayer(via, layer) && sameCopperLayer(pad, layer))) continue
      const padBox = boxOfItem(pad)
      if (viaBox && padBox && !boxOverlap(expandBox(viaBox, minimum), padBox)) continue
      if (++pairs > MAX_CLEARANCE_PAIRS || findings.length >= MAX_FINDINGS) {
        findings.push(finding('dfm-truncated', 'error', '装配检查不完整', '检查对数或违规项超出上限，请分区检查焊盘净距。', []))
        return findings
      }
      const first = copperGeometry(via)
      const second = copperGeometry(pad)
      if (!first || !second) continue
      const { gap, x, y } = copperDistance(first, second)
      if (!worst || gap < worst.gap) worst = { gap, x, y, pad }
    }
    if (!worst || worst.gap >= minimum - EPS) continue
    const pad = worst.pad
    const ref = pad.ref || ''
    const inside = worst.gap <= 0.02
    findings.push(finding(
      inside ? 'via-in-pad' : 'via-pad-solder-wicking',
      inside ? 'error' : 'warn',
      inside ? '过孔落在焊盘内' : '过孔离焊盘过近',
      '过孔 ' + (via.net || '无网络') + ' 与 ' + (ref ? ref + '.' + (pad.pin || '?') : '焊盘') + ' 边缘净距 ' + round(Math.max(0, worst.gap)) + ' mm，低于 ' + minimum + ' mm。回流或手工焊接时焊锡会沿孔壁流走，建议过孔盖油并移到焊盘外侧，至少留出焊盘边缘到孔环的间距。',
      [ref], { x: worst.x, y: worst.y, layer: pad.layer, net: pad.net || via.net || '' },
    ))
  }
  return findings
}

function tracePadChecks(items, pads, layers, minimum, baseClearance) {
  const traces = items.filter((item) => item && (item.t === 'line' || item.t === 'arc'))
  const findings = []
  let pairs = 0
  for (const trace of traces) {
    let worst = null
    const traceBox = boxOfItem(trace)
    for (const pad of pads) {
      if (!pad || pad.plated === false || !pad.net || pad.net === trace.net) continue
      if (!layers.some((layer) => sameCopperLayer(trace, layer) && sameCopperLayer(pad, layer))) continue
      const padBox = boxOfItem(pad)
      if (traceBox && padBox && !boxOverlap(expandBox(traceBox, minimum), padBox)) continue
      if (++pairs > MAX_CLEARANCE_PAIRS || findings.length >= MAX_FINDINGS) {
        findings.push(finding('dfm-truncated', 'error', '装配检查不完整', '检查对数或违规项超出上限，请分区检查焊盘净距。', []))
        return findings
      }
      const first = copperGeometry(trace)
      const second = copperGeometry(pad)
      if (!first || !second) continue
      const { gap, x, y } = copperDistance(first, second)
      if (gap < baseClearance - EPS) continue
      if (!worst || gap < worst.gap) worst = { gap, x, y, pad }
    }
    if (!worst || worst.gap >= minimum - EPS) continue
    findings.push(finding(
      'trace-pad-solder-clearance',
      'warn',
      '走线离焊盘过近',
      '走线 ' + (trace.net || '无网络') + ' 与 ' + (worst.pad.ref || '') + '.' + (worst.pad.pin || '?') + ' 焊盘边缘净距 ' + round(worst.gap) + ' mm，低于建议的 ' + minimum + ' mm。焊锡或助焊剂残留可能桥连，建议走线外移或缩小焊盘开窗。',
      [worst.pad.ref], { x: worst.x, y: worst.y, layer: trace.layer, net: trace.net || '' },
    ))
  }
  return findings
}

function powerWidthChecks(items) {
  const groups = new Map()
  for (const item of items) {
    if (!item || (item.t !== 'line' && item.t !== 'arc')) continue
    const target = powerWidthFor(item.net)
    if (!target) continue
    const width = Number(item.width)
    if (!Number.isFinite(width) || width <= 0) continue
    if (width >= target - EPS) continue
    const group = groups.get(item.net) || { target, min: width, count: 0, length: 0, item }
    const length = item.t === 'line' ? Math.hypot(item.x2 - item.x1, item.y2 - item.y1) : item.lengthMm
    group.length += length > 0 ? length : NaN
    if (width < group.min) {
      group.min = width
      group.item = item
    }
    group.count += 1
    groups.set(item.net, group)
  }
  const findings = []
  for (const [net, group] of groups) {
    const item = group.item
    const distance = Number.isFinite(group.length) ? '，合计 ' + round(group.length) + ' mm' : ''
    findings.push(finding(
      'power-trace-width',
      'warn',
      '电源线宽不足',
      '电源网络 ' + net + ' 有 ' + group.count + ' 段低于建议线宽 ' + group.target + ' mm' + distance +
        '，最窄处 ' + round(group.min) + ' mm。请按实际电流、铜厚和允许温升核对缩颈，在异网净距允许处加宽。',
      [], { x: item.x1 ?? item.sx, y: item.y1 ?? item.sy, layer: item.layer, net },
      group.count,
    ))
  }
  return findings
}

function connectorChecks(footprints, minimum) {
  const findings = []
  const connectors = footprints.filter(isConnector)
  const passives = footprints.filter(isPassive)
  for (const connector of connectors) {
    const body = bodyBoxOf(connector)
    if (!body) continue
    for (const passive of passives) {
      if (passive === connector || (connector.layer && passive.layer && connector.layer !== passive.layer)) continue
      const other = bodyBoxOf(passive)
      if (!other) continue
      const gap = boxDistance(body, other)
      if (gap >= minimum - EPS) continue
      const point = bboxCenter(other)
      findings.push(finding(
        'connector-rework-clearance',
        gap < 0.5 ? 'error' : 'warn',
        '连接器旁返修空间不足',
        (connector.ref || '连接器') + ' 与 ' + (passive.ref || '器件') + ' 的丝印外框仅相距 ' + round(gap) + ' mm，低于建议的 ' + minimum + ' mm。连接器插拔、返修或更换附近阻容时容易相互干涉，建议把阻容移开或改为连接器背面布局。',
        [connector.ref, passive.ref], { x: point.x, y: point.y, layer: connector.layer, net: '' },
      ))
    }
  }
  return findings
}

// 异层走线从焊盘正下方穿过不一定会短路，但会在二维视图里遮住焊盘，也增加返修时误判。
function oppositeLayerChecks(items, pads) {
  const traces = items.filter((item) => item && (item.t === 'line' || item.t === 'arc'))
  const traceBoxes = traces.map((trace) => ({ trace, box: boxOfItem(trace) }))
  const refs = new Map()
  let pairs = 0
  for (const pad of pads) {
    if (!pad || pad.through || !pad.ref || !pad.layer?.endsWith('.Cu')) continue
    const opposite = pad.layer === 'F.Cu' ? 'B.Cu' : pad.layer === 'B.Cu' ? 'F.Cu' : ''
    if (!opposite) continue
    const box = boxOfItem(pad)
    if (!box) continue
    const inner = { x: box.x + box.w * 0.2, y: box.y + box.h * 0.2, w: box.w * 0.6, h: box.h * 0.6 }
    for (const { trace, box: traceBox } of traceBoxes) {
      if (trace.layer !== opposite) continue
      if (traceBox && !boxOverlap(traceBox, inner)) continue
      if (++pairs > MAX_CLEARANCE_PAIRS) return []
      const hit = trace.t === 'line'
        ? segmentHitsBox({ x: trace.x1, y: trace.y1 }, { x: trace.x2, y: trace.y2 }, inner)
        : pointInBox({ x: trace.mx, y: trace.my }, inner)
      if (!hit) continue
      const entry = refs.get(pad.ref) || { pad, trace, count: 0 }
      entry.count += 1
      refs.set(pad.ref, entry)
      break
    }
  }
  return [...refs.entries()].map(([ref, entry]) => finding(
    'opposite-layer-trace-under-pad',
    'info',
    '异层走线从焊盘下方穿过',
    ref + ' 的焊盘正下方有 ' + entry.trace.layer + ' 走线（' + (entry.trace.net || '无网络') + '）。电气上不一定短路，但二维视图会遮住焊盘，手工返修时容易误判；请确认阻焊与层间绝缘，并在需要时打开单层查看。',
    [ref], { x: entry.pad.x, y: entry.pad.y, layer: entry.trace.layer, net: entry.trace.net || '' },
    entry.count,
  ))
}

function stackupChecks(items, board, footprints) {
  const findings = []
  const copperLayers = Number(board?.copperLayerCount) || (board?.layers || []).filter((layer) => layer && (layer.kind === 'copper' || String(layer.name).endsWith('.Cu'))).length
  const zones = items.filter((item) => item && item.t === 'zone' && !item.keepout)
  const groundZones = zones.filter((item) => item.fill === true && GROUND_RE.test(String(item.net || '')))
  const sensitive = footprints.some((footprint) => {
    const text = [footprint.ref, footprint.value, footprint.libId].filter(Boolean).join(' ')
    return IC_RE.test(text) || CRYSTAL_RE.test(text) || EXTERNAL_CONNECTOR_RE.test(text)
  })
  const complex = footprints.length >= 8
  if ((sensitive || complex) && copperLayers > 0 && copperLayers <= 2 && (!zones.length || !groundZones.length)) {
    findings.push(finding(
      'ground-plane-missing',
      'warn',
      '缺少完整地平面',
      '当前是 ' + copperLayers + ' 层板，但没有识别到 GND 铺铜。QFN、USB、RJ45、晶振和开关电源都依赖连续地回流；参考的 ' + INDUSTRY_PROFILE.sampleCount + ' 块专业样板中有 ' + INDUSTRY_PROFILE.boardsWithGroundZones + ' 块使用 GND 铺铜。建议至少保证 B.Cu 为完整 GND，或改 4 层板（顶层信号、第二层 GND、第三层电源、底层少量信号）。',
      [], { x: board?.bbox?.x || 0, y: board?.bbox?.y || 0, layer: 'B.Cu', net: 'GND' },
    ))
  }
  if (groundZones.length && board?.bbox?.w > 0 && board?.bbox?.h > 0) {
    const covered = groundZones.reduce((sum, zone) => sum + polygonArea(zone.points), 0)
    const ratio = covered / (board.bbox.w * board.bbox.h)
    if (ratio < 0.1) {
      const center = centerOfBox(board.bbox)
      findings.push(finding(
        'ground-zone-coverage-low',
        'warn',
        'GND 铺铜覆盖不足',
        'GND 铺铜面积约占板面 ' + Math.round(ratio * 100) + '%，低于专业样板常见的连续地平面。请检查地平面是否被信号线切碎、是否存在孤岛，并在连接器和 QFN 附近补地过孔。',
        [], { x: center.x, y: center.y, layer: 'B.Cu', net: 'GND' },
      ))
    }
  }
  return findings
}

function qfnThermalChecks(items, footprints) {
  const findings = []
  const vias = items.filter((item) => item && item.t === 'via')
  for (const footprint of footprints) {
    const text = [footprint.ref, footprint.value, footprint.libId].filter(Boolean).join(' ')
    if (!IC_RE.test(text) && !/(?:qfn|dfn|thermalpad|exposed)/i.test(String(footprint.libId || ''))) continue
    const pads = items.filter((item) => item && item.t === 'pad' && item.ref === footprint.ref)
    const thermal = pads.filter((pad) => Math.max(Number(pad.w) || 0, Number(pad.h) || 0) >= 2 && !String(pad.net || '').trim())
    for (const pad of thermal) {
      const box = boxOfItem(pad)
      if (!box) continue
      const count = vias.filter((via) => via.x > box.x && via.x < box.x + box.w && via.y > box.y && via.y < box.y + box.h).length
      if (count > 0) continue
      const center = centerOfBox(box)
      findings.push(finding(
        'qfn-thermal-vias-missing',
        'warn',
        'QFN 散热焊盘缺少地过孔',
        footprint.ref + ' 的 ' + round(Math.max(Number(pad.w) || 0, Number(pad.h) || 0)) + ' mm 散热焊盘内没有过孔。QFN/DFN 的 EPAD 应打 3×3 或 4×4 地过孔并连到完整 GND；否则散热、地回流和焊接强度都不足。',
        [footprint.ref], { x: center.x, y: center.y, layer: pad.layer || 'F.Cu', net: 'GND' },
      ))
    }
  }
  return findings
}

function crystalChecks(items, footprints, board) {
  const findings = []
  const ics = footprints.filter((fp) => IC_RE.test([fp.ref, fp.value, fp.libId].filter(Boolean).join(' ')) && bodyBoxOf(fp))
  for (const crystal of footprints) {
    const text = [crystal.ref, crystal.value, crystal.libId].filter(Boolean).join(' ')
    if (!/^(?:X|Y)\d/i.test(String(crystal.ref || '')) && !CRYSTAL_RE.test(text)) continue
    const body = bodyBoxOf(crystal)
    if (!body) continue
    let nearest = null
    let distance = Infinity
    for (const ic of ics) {
      const icBox = bodyBoxOf(ic)
      if (!icBox) continue
      const gap = boxDistance(body, icBox)
      if (gap < distance) { distance = gap; nearest = ic }
    }
    const center = centerOfBox(body)
    if (nearest && distance > 10) {
      findings.push(finding(
        'crystal-too-far',
        'warn',
        '晶振离主芯片过远',
        crystal.ref + ' 距 ' + nearest.ref + ' 约 ' + round(distance) + ' mm。晶振应尽量贴近主芯片时钟脚，走线短且两侧有地 guard；长走线会增加寄生电容、串扰和起振风险。',
        [crystal.ref, nearest.ref], { x: center.x, y: center.y, layer: crystal.layer, net: '' },
      ))
    }
    const under = items.filter((item) => item && (item.t === 'line' || item.t === 'arc') && item.layer === crystal.layer && item.net && !GROUND_RE.test(String(item.net)) && (item.t === 'line'
      ? segmentHitsBox({ x: item.x1, y: item.y1 }, { x: item.x2, y: item.y2 }, body)
      : pointInBox({ x: item.mx, y: item.my }, body)))
    if (under.length) {
      findings.push(finding(
        'crystal-traces-under-body',
        'warn',
        '晶振下方有信号走线',
        crystal.ref + ' 本体投影下有 ' + under.length + ' 段信号走线。晶振区域应保持干净地平面，不应走高速或开关信号，也不应让时钟线从下方穿过。',
        [crystal.ref], { x: center.x, y: center.y, layer: crystal.layer, net: under[0].net || '' },
        under.length,
      ))
    }
  }
  return findings
}

function connectorEdgeChecks(footprints, board) {
  const findings = []
  const boardBox = board?.bbox
  if (!boardBox) return findings
  for (const footprint of footprints) {
    const text = [footprint.ref, footprint.value, footprint.libId].filter(Boolean).join(' ')
    if (!isConnector(footprint) || !EXTERNAL_CONNECTOR_RE.test(text)) continue
    const body = bodyBoxOf(footprint)
    if (!body) continue
    const distance = nearestEdgeDistance(body, boardBox)
    if (!(distance > 2.5)) continue
    const center = centerOfBox(body)
    findings.push(finding(
      'connector-not-at-edge',
      'warn',
      '外部连接器未靠板边',
      footprint.ref + ' 距最近板边约 ' + round(distance) + ' mm。USB、RJ45、JST 等对外连接器应让开口伸出板边或与板边齐平，否则插头/外壳无法接入；请同时核对连接器朝向和外壳开孔。',
      [footprint.ref], { x: center.x, y: center.y, layer: footprint.layer, net: '' },
    ))
  }
  return findings
}

function referenceChecks(items, footprints, maximum) {
  const findings = []
  const texts = items.filter((item) => item && item.t === 'text' && item.role === 'reference')
  const used = new Set()
  for (const footprint of footprints) {
    const ref = String(footprint.ref || '')
    if (!ref) continue
    const label = texts.find((item) => item.ref === ref) || texts.find((item) => item.text === ref)
    if (!label) continue
    used.add(label)
    const body = silkBoxOf(footprint)
    if (!body) continue
    const box = textBoxOf(label)
    const center = { x: Number(label.x), y: Number(label.y) }
    if (pointInBox(center, body)) {
      findings.push(finding(
        'reference-inside-body',
        'warn',
        '位号在器件外框内',
        ref + ' 的位号落在器件丝印/庭院外框内，贴装后会被器件本体遮住。位号应放到外框外侧的空白丝印区，并避开焊盘和走线。',
        [ref], { x: center.x, y: center.y, layer: label.layer, net: '' },
      ))
      continue
    }
    const distance = boxDistance(box, body)
    if (distance > maximum) {
      findings.push(finding(
        'reference-too-far',
        'warn',
        '位号离器件过远',
        ref + ' 的位号距器件外框约 ' + round(distance) + ' mm，超过 ' + maximum + ' mm。位号应贴近对应器件，避免装配和返修时认错。',
        [ref], { x: center.x, y: center.y, layer: label.layer, net: '' },
      ))
    }
  }
  for (let i = 0; i < texts.length; i++) {
    const first = texts[i]
    if (!used.has(first)) continue
    const box = textBoxOf(first)
    for (const pad of items) {
      if (!pad || pad.t !== 'pad' || pad.ref !== first.ref) continue
      const other = boxOfItem(pad)
      if (other && boxOverlap(box, other)) {
        const point = bboxCenter(other)
        findings.push(finding(
          'reference-over-pad',
          'warn',
          '位号压住焊盘',
          (first.ref || '位号') + ' 的丝印压住同器件焊盘，焊接后会缺字或影响开窗。请把位号移到外框外的空白处。',
          [first.ref], { x: point.x, y: point.y, layer: first.layer, net: '' },
        ))
        break
      }
    }
  }
  return findings
}

/**
 * 在电气铜检查之外补充装配与可制造性检查。
 * @param {Record<string, unknown>} model PcbProjectModel
 * @param {{ minViaPadClearanceMm?: number, minTracePadClearanceMm?: number, minClearanceMm?: number, connectorReworkClearanceMm?: number, maxReferenceDistanceMm?: number }} [options]
 */
export function checkDfm(model, options = {}) {
  const items = Array.isArray(model?.pcb?.items) ? model.pcb.items : []
  const footprints = Array.isArray(model?.pcb?.footprints) ? model.pcb.footprints : []
  const pads = items.filter((item) => item && item.t === 'pad')
  const layers = (model?.board?.layers || [])
    .filter((layer) => layer && (layer.kind === 'copper' || String(layer.name).endsWith('.Cu')))
    .map((layer) => String(layer.name))
  const copperLayers = layers.length ? layers : ['F.Cu', 'B.Cu']
  const minViaPad = threshold(options.minViaPadClearanceMm, DEFAULT_MIN_VIA_PAD_CLEARANCE)
  const minTracePad = threshold(options.minTracePadClearanceMm, DEFAULT_MIN_TRACE_PAD_CLEARANCE)
  const baseClearance = threshold(options.minClearanceMm, 0.15)
  const connectorRework = threshold(options.connectorReworkClearanceMm, DEFAULT_CONNECTOR_REWORK_CLEARANCE)
  const referenceMax = threshold(options.maxReferenceDistanceMm, DEFAULT_REFERENCE_MAX_DISTANCE)

  const findings = []
  findings.push(...moduleChecks(items, footprints, model?.board))
  findings.push(...viaPadChecks(items, pads, copperLayers, minViaPad))
  findings.push(...tracePadChecks(items, pads, copperLayers, minTracePad, baseClearance))
  findings.push(...powerWidthChecks(items))
  findings.push(...connectorChecks(footprints, connectorRework))
  findings.push(...oppositeLayerChecks(items, pads))
  findings.push(...referenceChecks(items, footprints, referenceMax))
  findings.push(...stackupChecks(items, model?.board, footprints))
  findings.push(...qfnThermalChecks(items, footprints))
  findings.push(...crystalChecks(items, footprints, model?.board))
  findings.push(...connectorEdgeChecks(footprints, model?.board))

  const levelOrder = { error: 0, warn: 1, info: 2 }
  findings.sort((first, second) => (levelOrder[first.level] ?? 3) - (levelOrder[second.level] ?? 3))
  if (findings.length > MAX_FINDINGS) {
    const omitted = findings.length - MAX_FINDINGS
    findings.length = MAX_FINDINGS
    findings.unshift(finding('dfm-truncated', 'error', '装配检查不完整', '还有 ' + omitted + ' 项超出上限，请修正后重查。', []))
  }
  return {
    items: findings,
    coverage: {
      checked: items.length,
      footprints: footprints.length,
      profile: {
        sampleCount: INDUSTRY_PROFILE.sampleCount,
        boardsWithGroundZones: INDUSTRY_PROFILE.boardsWithGroundZones,
        medianTraceWidthMm: INDUSTRY_PROFILE.copperTraceWidthMm.medianMedian,
        medianViaDiameterMm: INDUSTRY_PROFILE.viaDiameterMm.median,
      },
    },
  }
}
