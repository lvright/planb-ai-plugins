// PCB 侧规则检查：板框、铜层、网络、线宽、钻孔、器件位置与层使用统计
// 不依赖 KiCad DRC/ERC；所有判定都是可复跑的规则，阈值集中在 options
import { checkCopper } from './copper-checks.js'
import { checkDfm } from './dfm-checks.js'
import { isolatedPads } from './schematic-nets.js'
import { checkComponentPackages } from './package-identity.js'

const DEFAULT_MIN_TRACE_WIDTH_MM = 0.15
const DEFAULT_MIN_DRILL_MM = 0.2
const DEFAULT_MAX_BOARD_MM = 600
const EPSILON = 1e-6

function roundTo(value, digits) {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

function formatNumber(value, digits) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '-'
  return String(roundTo(parsed, digits === undefined ? 2 : digits))
}

function normalizeThreshold(value, fallback) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return parsed
}

function summarizeNames(names, limit) {
  const max = limit === undefined ? 8 : limit
  const shown = names.slice(0, max).join('、')
  return names.length > max ? shown + ' 等 ' + names.length + ' 个' : shown
}

function uniqueRefs(entries) {
  const refs = []
  for (const entry of entries) {
    const ref = entry && entry.ref ? String(entry.ref) : ''
    if (ref && !refs.includes(ref)) refs.push(ref)
  }
  return refs
}

/**
 * 对 PCB 模型执行规则检查。
 * @param {Record<string, unknown>} model PcbProjectModel（至少含 board 与 pcb）
 * @param {{ minTraceWidthMm?: number, minDrillMm?: number, maxBoardMm?: number, minClearanceMm?: number, minAnnularRingMm?: number }} [options]
 */
export function checkPcb(model, options = {}) {
  const items = []
  const board = model && model.board ? model.board : null
  const pcb = model && model.pcb ? model.pcb : null
  if (!board) return { items: [], summary: { error: 0, warn: 0, info: 0 }, airwires: [], coverage: { complete: false } }

  const stats = board.stats || {}
  const bbox = board.bbox || {}
  const layers = Array.isArray(board.layers) ? board.layers : []
  const copperLayers = layers
    .filter((layer) => layer && (layer.kind === 'copper' || String(layer.name).endsWith('.Cu')))
    .map((layer) => String(layer.name))
  const copperSet = new Set(copperLayers.length ? copperLayers : ['F.Cu', 'B.Cu'])
  const pcbItems = pcb && Array.isArray(pcb.items) ? pcb.items : []
  const nets = pcb && Array.isArray(pcb.nets) ? pcb.nets : []
  const footprints = pcb && Array.isArray(pcb.footprints) ? pcb.footprints : []
  const pins = pcb && Array.isArray(pcb.pins) ? pcb.pins : []
  items.push(...checkComponentPackages(pcb))

  const minTraceWidthMm = normalizeThreshold(options.minTraceWidthMm, DEFAULT_MIN_TRACE_WIDTH_MM)
  const minDrillMm = normalizeThreshold(options.minDrillMm, DEFAULT_MIN_DRILL_MM)
  const maxBoardMm = normalizeThreshold(options.maxBoardMm, DEFAULT_MAX_BOARD_MM)
  const boardWidth = Number(bbox.w) || 0
  const boardHeight = Number(bbox.h) || 0
  const hasOutline = boardWidth > 0 && boardHeight > 0
  const copperLayerCount = Number(board.copperLayerCount) || 0

  if (!hasOutline) {
    items.push({ id: 'outline-missing', level: 'error', title: '缺少板框', detail: '没有可用的 Edge.Cuts 板框图元，无法核对板框尺寸与器件位置。', refs: [] })
  } else if (board.outlineClosed === false) {
    items.push({ id: 'outline-open', level: 'error', title: '板框未闭合', detail: '板框端点未首尾相接（容差 0.01 mm），板厂可能无法识别板框外形。', refs: [] })
  } else {
    items.push({ id: 'outline-closed', level: 'info', title: '板框闭合', detail: '板框首尾相接，闭合判定通过。', refs: [] })
  }

  if (copperLayerCount < 1) {
    items.push({ id: 'no-copper-layer', level: 'error', title: '缺少铜层', detail: '图层表里没有铜层记录，无法安排走线与加工。', refs: [] })
  }

  if (!nets.length) {
    items.push({ id: 'no-net', level: 'error', title: 'PCB 没有网络', detail: 'PCB 没有任何网络记录，无法核对电气连接与铺铜。', refs: [] })
  } else {
    const { confirmed, routed } = isolatedPads(model)
    if (confirmed.size) items.push({
      id: 'confirmed-unused', level: 'info', title: '已核对的未使用脚', count: confirmed.size,
      detail: confirmed.size + ' 个焊盘与原理图留空标记一致，未接入其他铜线。请按器件手册确认允许悬空。',
      refs: [],
    })
    if (routed.size) items.push({
      id: 'unused-copper', level: 'error', title: '未使用脚接入铜线或铜区', count: routed.size,
      detail: summarizeNames([...routed.values()]) + ' 标为留空，但 PCB 上仍有同网走线、过孔或铺铜。请复查网络和铜连接。',
      refs: [...new Set([...routed.values()].map((id) => id.split('.')[0]))].slice(0, 20),
    })
    const suspectNets = nets.filter((net) => net && Number(net.padCount) < 2 &&
      !(Number(net.padCount) === 1 && (confirmed.has(net.name) || routed.has(net.name))))
    if (suspectNets.length) {
      const names = suspectNets.map((net) => String(net.name || '未命名网络'))
      items.push({
        id: 'single-pin-net',
        level: 'warn',
        title: '单端网络',
        detail: suspectNets.length + ' 个网络的焊盘少于 2 个：' + summarizeNames(names) + '。',
        refs: [],
        count: suspectNets.length,
      })
    }
  }

  if (hasOutline) {
    const minX = Number(bbox.x) || 0
    const minY = Number(bbox.y) || 0
    const maxX = minX + boardWidth
    const maxY = minY + boardHeight
    const outside = []
    for (const footprint of footprints) {
      if (!footprint) continue
      const x = Number(footprint.x)
      const y = Number(footprint.y)
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue
      if (x < minX - EPSILON || x > maxX + EPSILON || y < minY - EPSILON || y > maxY + EPSILON) outside.push(footprint)
    }
    if (outside.length) {
      const refs = outside.map((footprint) => String(footprint.ref || '未命名器件'))
      items.push({
        id: 'footprint-outside-board',
        level: 'warn',
        title: '器件越出板框',
        detail: outside.length + ' 个器件中心落在板框外：' + summarizeNames(refs) + '。',
        refs: refs.slice(0, 20),
        count: outside.length,
      })
    }
  }

  const thinTracks = []
  for (const item of pcbItems) {
    if (!item) continue
    if (item.t === 'line') {
      if (item.cap !== 'round') continue
    } else if (item.t !== 'arc') {
      continue
    }
    if (!copperSet.has(item.layer)) continue
    const width = Number(item.width)
    if (!Number.isFinite(width) || width <= 0) continue
    if (width < minTraceWidthMm) thinTracks.push({ width })
  }
  if (thinTracks.length) {
    let minWidth = thinTracks[0].width
    for (const entry of thinTracks) if (entry.width < minWidth) minWidth = entry.width
    items.push({
      id: 'thin-track',
      level: 'warn',
      title: '线宽偏小',
      detail: thinTracks.length + ' 段走线宽度小于阈值 ' + formatNumber(minTraceWidthMm) + ' mm（最窄 ' + formatNumber(minWidth) + ' mm）。',
      refs: [],
      count: thinTracks.length,
    })
  }

  const smallDrills = []
  for (const item of pcbItems) {
    if (!item || item.t !== 'via') continue
    const drill = Number(item.drill)
    if (Number.isFinite(drill) && drill > 0 && drill < minDrillMm) smallDrills.push({ drill, kind: 'via' })
  }
  for (const pin of pins) {
    if (!pin) continue
    const drill = Number(pin.drill)
    if (Number.isFinite(drill) && drill > 0 && drill < minDrillMm) smallDrills.push({ drill, kind: 'pad', ref: pin.ref, pin: pin.pin })
  }
  if (smallDrills.length) {
    let minDrill = smallDrills[0].drill
    let viaCount = 0
    let padCount = 0
    for (const entry of smallDrills) {
      if (entry.drill < minDrill) minDrill = entry.drill
      if (entry.kind === 'via') viaCount += 1
      else padCount += 1
    }
    const padRefs = uniqueRefs(smallDrills.filter((entry) => entry.kind === 'pad'))
    items.push({
      id: 'small-drill',
      level: 'warn',
      title: '钻孔偏小',
      detail: smallDrills.length + ' 个钻孔孔径小于阈值 ' + formatNumber(minDrillMm) + ' mm（最小 ' + formatNumber(minDrill) + ' mm）：过孔 ' + viaCount + ' 个，通孔焊盘 ' + padCount + ' 个。',
      refs: padRefs.slice(0, 20),
      count: smallDrills.length,
    })
  }

  let trackCount = 0
  for (const item of pcbItems) {
    if (!item) continue
    const isTrack = item.t === 'line' ? item.cap === 'round' : item.t === 'arc'
    if (isTrack && copperSet.has(item.layer)) trackCount += 1
  }
  if (nets.length && trackCount === 0) {
    items.push({ id: 'no-track', level: 'warn', title: '没有铜走线', detail: '工程有 ' + nets.length + ' 个网络，但 PCB 没有任何铜层走线（可能只有铺铜或尚未布线）。', refs: [] })
  }

  // 铜越出板框：line/pad/via/zone 的端点落在板框外（焊盘按中心点判断，避免边缘焊盘误报）。
  if (hasOutline && board.bbox) {
    const bx = Number(board.bbox.x)
    const by = Number(board.bbox.y)
    const bw = Number(board.bbox.w)
    const bh = Number(board.bbox.h)
    const tol = 0.05
    const outsideCopper = []
    let farthest = 0
    for (const item of pcbItems) {
      if (!item) continue
      if (item.keepout || !['line', 'arc', 'pad', 'via', 'zone'].includes(item.t)) continue
      if (item.layer && !copperSet.has(item.layer) && item.layer !== '*.Cu') continue
      const points = []
      if (typeof item.x === 'number' && typeof item.y === 'number') points.push([item.x, item.y])
      if (typeof item.x1 === 'number' && typeof item.y1 === 'number') points.push([item.x1, item.y1], [item.x2, item.y2])
      if (Array.isArray(item.points)) for (const point of item.points) points.push(point)
      let worst = 0
      for (const [x, y] of points) {
        const dx = x < bx ? bx - x : x > bx + bw ? x - (bx + bw) : 0
        const dy = y < by ? by - y : y > by + bh ? y - (by + bh) : 0
        worst = Math.max(worst, Math.hypot(dx, dy))
      }
      if (worst > tol) {
        outsideCopper.push(item)
        farthest = Math.max(farthest, worst)
      }
    }
    if (outsideCopper.length) {
      items.push({
        id: 'copper-outside-board',
        level: 'error',
        title: '铜越出板框',
        detail: outsideCopper.length + ' 个铜图元（走线/焊盘/过孔/铺铜）越出板框，最远 ' + formatNumber(farthest) + ' mm；需重布或移动器件，投板前必须修正。',
        refs: [],
        count: outsideCopper.length,
      })
    }
  }

  // 板面利用率：内容明显小于板框时提示（标准外形如 M.2 可忽略）。
  if (hasOutline && board.bbox && boardWidth > 0 && boardHeight > 0) {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const item of pcbItems) {
      if (!item || item.layer === 'Edge.Cuts') continue
      const points = []
      if (typeof item.x === 'number' && typeof item.y === 'number') points.push([item.x, item.y])
      if (typeof item.x1 === 'number' && typeof item.y1 === 'number') points.push([item.x1, item.y1], [item.x2, item.y2])
      if (Array.isArray(item.points)) for (const point of item.points) points.push(point)
      for (const [x, y] of points) {
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
      }
    }
    if (Number.isFinite(minX)) {
      const ratio = ((maxX - minX) * (maxY - minY)) / (boardWidth * boardHeight)
      if (ratio < 0.35) {
        items.push({
          id: 'board-underused',
          level: 'info',
          title: '板面利用率偏低',
          detail: '内容约占板面 ' + formatNumber(ratio * 100, 0) + '%（' + formatNumber(maxX - minX) + ' × ' + formatNumber(maxY - minY) + ' mm 落在 ' + formatNumber(boardWidth) + ' × ' + formatNumber(boardHeight) + ' mm 板框内）；若外形无强制标准（如 M.2），可缩小板框或调整布局。',
          refs: [],
        })
      }
    }
  }

  if (hasOutline && (boardWidth > maxBoardMm + EPSILON || boardHeight > maxBoardMm + EPSILON)) {
    items.push({
      id: 'board-too-large',
      level: 'warn',
      title: '板尺寸超过上限',
      detail: '板框 ' + formatNumber(boardWidth) + ' × ' + formatNumber(boardHeight) + ' mm 超过单板上限 ' + formatNumber(maxBoardMm, 0) + ' mm。',
      refs: [],
    })
  }

  if (hasOutline || copperLayerCount > 0) {
    items.push({
      id: 'layer-stats',
      level: 'info',
      title: '层数与板框',
      detail: '铜层 ' + copperLayerCount + ' 层，板厚 ' + formatNumber(board.thicknessMm) + ' mm，板框 ' + formatNumber(boardWidth) + ' × ' + formatNumber(boardHeight) + ' mm，面积 ' + formatNumber(board.areaMm2) + ' mm²；器件 ' + (Number(stats.componentCount) || 0) + ' 个，网络 ' + (Number(stats.nets) || 0) + ' 个，走线总长 ' + formatNumber(stats.trackLengthMm) + ' mm，过孔 ' + (Number(stats.vias) || 0) + ' 个。',
      refs: [],
    })
  }

  const usedLayers = new Set()
  for (const item of pcbItems) {
    if (item && item.layer) usedLayers.add(item.layer)
  }
  const unusedCopper = copperLayers.filter((name) => !usedLayers.has(name))
  if (unusedCopper.length) {
    items.push({
      id: 'unused-copper-layer',
      level: 'info',
      title: '未使用铜层',
      detail: '铜层 ' + unusedCopper.join('、') + ' 没有任何图元，可考虑减少层数。',
      refs: [],
    })
  }

  const copper = checkCopper(model, options)
  items.push(...copper.items)
  const dfm = checkDfm(model, options)
  items.push(...dfm.items)
  const levelOrder = { error: 0, warn: 1, info: 2 }
  items.sort((first, second) => {
    const left = levelOrder[first.level] === undefined ? 3 : levelOrder[first.level]
    const right = levelOrder[second.level] === undefined ? 3 : levelOrder[second.level]
    return left - right
  })
  const summary = { error: 0, warn: 0, info: 0 }
  for (const item of items) summary[item.level] += 1
  return { items, summary, airwires: copper.airwires, coverage: copper.coverage, dfm: dfm.coverage }
}
